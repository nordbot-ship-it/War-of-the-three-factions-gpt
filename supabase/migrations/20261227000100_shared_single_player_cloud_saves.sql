-- One shared, login-free single-player save. This is intentionally a public,
-- anonymous endpoint: anyone with the public game URL can read or replace this
-- one save. Never store private data here or add a service-role key to the client.

create table if not exists public.game_save_snapshots (
  snapshot_id uuid primary key,
  base_revision bigint not null check (base_revision >= 0),
  revision bigint,
  created_at timestamptz not null default now(),
  metadata jsonb not null default '{}'::jsonb,
  expected_record_count integer not null check (expected_record_count between 1 and 50000),
  is_complete boolean not null default false
);

create table if not exists public.game_save_records (
  snapshot_id uuid not null references public.game_save_snapshots(snapshot_id) on delete cascade,
  record_key text not null check (length(record_key) between 1 and 500),
  payload jsonb not null,
  primary key (snapshot_id, record_key)
);

create table if not exists public.game_save_head (
  id text primary key check (id = 'primary'),
  revision bigint not null default 0 check (revision >= 0),
  snapshot_id uuid references public.game_save_snapshots(snapshot_id)
);

insert into public.game_save_head (id, revision, snapshot_id)
values ('primary', 0, null)
on conflict (id) do nothing;

alter table public.game_save_head enable row level security;
alter table public.game_save_snapshots enable row level security;
alter table public.game_save_records enable row level security;

drop policy if exists "anonymous can read the single save head" on public.game_save_head;
create policy "anonymous can read the single save head"
  on public.game_save_head for select to anon
  using (id = 'primary');

drop policy if exists "anonymous can read completed save snapshots" on public.game_save_snapshots;
create policy "anonymous can read completed save snapshots"
  on public.game_save_snapshots for select to anon
  using (is_complete = true);

drop policy if exists "anonymous can read completed save records" on public.game_save_records;
create policy "anonymous can read completed save records"
  on public.game_save_records for select to anon
  using (
    exists (
      select 1 from public.game_save_snapshots s
      where s.snapshot_id = game_save_records.snapshot_id and s.is_complete = true
    )
  );

grant usage on schema public to anon;

revoke all on table public.game_save_head from anon, authenticated;
revoke all on table public.game_save_snapshots from anon, authenticated;
revoke all on table public.game_save_records from anon, authenticated;
grant select on public.game_save_head to anon;
grant select on public.game_save_snapshots to anon;
grant select on public.game_save_records to anon;

create or replace function public.begin_game_save_snapshot(
  p_expected_revision bigint,
  p_snapshot_id uuid,
  p_expected_record_count integer,
  p_metadata jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision bigint;
begin
  if p_expected_record_count < 1 or p_expected_record_count > 50000 then
    raise exception 'Invalid cloud snapshot record count';
  end if;

  delete from public.game_save_snapshots
  where is_complete = false and created_at < now() - interval '24 hours';

  select revision into v_revision
  from public.game_save_head
  where id = 'primary'
  for update;

  if v_revision is null then
    raise exception 'Cloud save head is not initialized';
  end if;

  if v_revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'current_revision', v_revision);
  end if;

  insert into public.game_save_snapshots (
    snapshot_id, base_revision, metadata, expected_record_count, is_complete
  ) values (
    p_snapshot_id, p_expected_revision, coalesce(p_metadata, '{}'::jsonb), p_expected_record_count, false
  );

  return jsonb_build_object('status', 'started', 'snapshot_id', p_snapshot_id);
end;
$$;

create or replace function public.append_game_save_records(
  p_snapshot_id uuid,
  p_records jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if jsonb_typeof(p_records) <> 'array' then
    raise exception 'Save records must be supplied as an array';
  end if;

  v_count := jsonb_array_length(p_records);
  if v_count < 1 or v_count > 100 then
    raise exception 'Save record batch must contain between 1 and 100 records';
  end if;

  if not exists (
    select 1 from public.game_save_snapshots
    where snapshot_id = p_snapshot_id and is_complete = false
  ) then
    raise exception 'Cloud save snapshot is not open for writes';
  end if;

  insert into public.game_save_records (snapshot_id, record_key, payload)
  select p_snapshot_id, r.record_key, r.payload
  from jsonb_to_recordset(p_records) as r(record_key text, payload jsonb)
  where r.record_key is not null and length(r.record_key) between 1 and 500
  on conflict (snapshot_id, record_key)
  do update set payload = excluded.payload;

  return jsonb_build_object('status', 'appended', 'records', v_count);
end;
$$;

create or replace function public.finalize_game_save_snapshot(
  p_snapshot_id uuid,
  p_expected_revision bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_revision bigint;
  v_base_revision bigint;
  v_expected_count integer;
  v_actual_count bigint;
  v_next_revision bigint;
begin
  select revision into v_revision
  from public.game_save_head
  where id = 'primary'
  for update;

  select base_revision, expected_record_count
    into v_base_revision, v_expected_count
  from public.game_save_snapshots
  where snapshot_id = p_snapshot_id and is_complete = false
  for update;

  if v_base_revision is null then
    raise exception 'Cloud save snapshot is missing or already finalized';
  end if;

  if v_revision <> p_expected_revision or v_base_revision <> p_expected_revision then
    return jsonb_build_object('status', 'conflict', 'current_revision', v_revision);
  end if;

  select count(*) into v_actual_count
  from public.game_save_records
  where snapshot_id = p_snapshot_id;

  if v_actual_count <> v_expected_count then
    raise exception 'Cloud save snapshot is incomplete: expected %, found %', v_expected_count, v_actual_count;
  end if;

  v_next_revision := v_revision + 1;

  update public.game_save_snapshots
  set is_complete = true, revision = v_next_revision
  where snapshot_id = p_snapshot_id;

  update public.game_save_head
  set revision = v_next_revision, snapshot_id = p_snapshot_id
  where id = 'primary';

  delete from public.game_save_snapshots
  where is_complete = true
    and snapshot_id not in (
      select snapshot_id
      from public.game_save_snapshots
      where is_complete = true
      order by revision desc
      limit 3
    );

  return jsonb_build_object('status', 'published', 'revision', v_next_revision);
end;
$$;

revoke all on function public.begin_game_save_snapshot(bigint, uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.append_game_save_records(uuid, jsonb) from public, anon, authenticated;
revoke all on function public.finalize_game_save_snapshot(uuid, bigint) from public, anon, authenticated;
grant execute on function public.begin_game_save_snapshot(bigint, uuid, integer, jsonb) to anon;
grant execute on function public.append_game_save_records(uuid, jsonb) to anon;
grant execute on function public.finalize_game_save_snapshot(uuid, bigint) to anon;
