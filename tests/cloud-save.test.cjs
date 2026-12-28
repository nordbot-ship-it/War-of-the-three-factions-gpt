"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const CloudSave = require("../cloud-save.js");

function makeFixture() {
  const saveKey = "threefactions_save_1";
  const mainSave = {
    seed: 77,
    day: 12,
    globalTurn: 35,
    adventurerChunks: { countries: "chunk-countries", parties: "chunk-parties" },
    world: {
      demonLordCohorts: {
        ready: true,
        databaseId: "world-set-77",
        cohortIds: { A: ["lord-a"], B: ["lord-b"], C: ["lord-c"] }
      }
    }
  };
  const linkedRows = [
    { id: "savechunk:chunk-countries", value: "packed-countries" },
    { id: "savechunk:chunk-parties", value: "packed-parties" },
    { id: "demonlord_record:world-set-77:lord-a", value: { id: "lord-a", xp: 120 } },
    { id: "demonlord_record:world-set-77:lord-b", value: { id: "lord-b", xp: 240 } },
    { id: "demonlord_record:world-set-77:lord-c", value: { id: "lord-c", xp: 360 } },
    { id: "demonlord_record:unrelated-set:other", value: { id: "other" } },
    { id: "unrelated", value: "not part of this save" }
  ];
  return { saveKey, mainSave, linkedRows };
}

test("snapshot packaging includes the main save, every linked Adventurer chunk, and all saved Demon Lords only", () => {
  const fixture = makeFixture();
  const rows = CloudSave.buildSnapshotRecords(fixture.saveKey, fixture.mainSave, fixture.linkedRows);
  const keys = rows.map(row => row.record_key);
  assert.deepEqual(keys, [
    "threefactions_save_1",
    "demonlord_record:world-set-77:lord-a",
    "demonlord_record:world-set-77:lord-b",
    "demonlord_record:world-set-77:lord-c",
    "savechunk:chunk-countries",
    "savechunk:chunk-parties",
    "savechunk_refs"
  ]);
  assert.equal(keys.includes("unrelated"), false);
  assert.equal(keys.includes("demonlord_record:unrelated-set:other"), false);
  assert.deepEqual(rows.find(row => row.record_key === "savechunk_refs").payload, {
    "threefactions_save_1": ["savechunk:chunk-countries", "savechunk:chunk-parties"]
  });
});

test("snapshot packaging rejects missing Adventurer chunks or Demon Lord records", () => {
  const fixture = makeFixture();
  assert.throws(() => CloudSave.buildSnapshotRecords(
    fixture.saveKey, fixture.mainSave, fixture.linkedRows.filter(row => row.id !== "savechunk:chunk-parties")
  ), /missing linked save data/);
  assert.throws(() => CloudSave.buildSnapshotRecords(
    fixture.saveKey, fixture.mainSave, fixture.linkedRows.filter(row => row.id !== "demonlord_record:world-set-77:lord-b")
  ), /missing one or more rival Demon Lord records/);
});

test("cross-device snapshot restore writes every linked record and returns the main save", async () => {
  const fixture = makeFixture();
  const sourceRows = CloudSave.buildSnapshotRecords(fixture.saveKey, fixture.mainSave, fixture.linkedRows);
  const cloudRows = JSON.parse(JSON.stringify(sourceRows));
  const destination = new Map();
  const main = await CloudSave.restoreSnapshotRecords(cloudRows, fixture.saveKey, async (key, value) => {
    destination.set(key, value);
  });
  assert.deepEqual(main, fixture.mainSave);
  assert.equal(destination.get("savechunk:chunk-countries"), "packed-countries");
  assert.deepEqual(destination.get("demonlord_record:world-set-77:lord-c"), fixture.linkedRows[4].value);
  assert.deepEqual(destination.get("savechunk_refs"), {
    "threefactions_save_1": ["savechunk:chunk-countries", "savechunk:chunk-parties"]
  });
  assert.equal(destination.size, sourceRows.length);
});

test("record helpers reject unsupported storage keys and incomplete downloads", async () => {
  assert.throws(() => CloudSave.buildSnapshotRecords("arbitrary-key", {}, []), /not a supported/);
  await assert.rejects(
    CloudSave.restoreSnapshotRecords([{ record_key: "threefactions_save_1", payload: {} }], "threefactions_save_1", async () => {}),
    /chunk index is missing/
  );
});

function mockResponse(body, ok = true, status = 200) {
  return {
    ok,
    status,
    statusText: ok ? "OK" : "Error",
    async text() { return JSON.stringify(body); }
  };
}

test("cloud publish batches all records and advances revision only after finalize succeeds", async () => {
  const calls = [];
  let appended = 0;
  const client = CloudSave.createClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    batchSize: 2,
    fetch: async (url, options = {}) => {
      const path = new URL(url).pathname;
      const body = options.body ? JSON.parse(options.body) : null;
      calls.push({ path, body, headers: options.headers });
      if (path.endsWith("/begin_game_save_snapshot")) return mockResponse({ status: "started" });
      if (path.endsWith("/append_game_save_records")) {
        appended += body.p_records.length;
        return mockResponse({ status: "appended" });
      }
      if (path.endsWith("/finalize_game_save_snapshot")) return mockResponse({ status: "published", revision: 9 });
      return mockResponse({}, false, 404);
    }
  });
  const result = await client.publish(
    Array.from({ length: 5 }, (_, i) => ({ record_key: "key-" + i, payload: { value: i } })),
    { seed: 77 }, 8
  );
  assert.equal(result.revision, 9);
  assert.equal(appended, 5);
  assert.equal(calls.filter(call => call.path.endsWith("/append_game_save_records")).length, 3);
  assert.equal(calls[0].headers.apikey, "sb_publishable_test");
  assert.equal("Authorization" in calls[0].headers, false);
});

test("stale cloud writer is rejected at snapshot start", async () => {
  const client = CloudSave.createClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetch: async () => mockResponse({ status: "conflict", current_revision: 11 })
  });
  await assert.rejects(
    client.publish([{ record_key: "threefactions_save_1", payload: {} }], {}, 10),
    error => error instanceof CloudSave.CloudSaveConflictError && error.currentRevision === 11
  );
});

test("stale cloud writer is rejected at finalization if another device publishes during upload", async () => {
  let appendCalls = 0;
  const client = CloudSave.createClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetch: async url => {
      const path = new URL(url).pathname;
      if (path.endsWith("/begin_game_save_snapshot")) return mockResponse({ status: "started" });
      if (path.endsWith("/append_game_save_records")) { appendCalls++; return mockResponse({ status: "appended" }); }
      if (path.endsWith("/finalize_game_save_snapshot")) return mockResponse({ status: "conflict", current_revision: 4 });
      return mockResponse({}, false, 404);
    }
  });
  await assert.rejects(
    client.publish([{ record_key: "threefactions_save_1", payload: {} }], {}, 3),
    error => error instanceof CloudSave.CloudSaveConflictError && error.currentRevision === 4
  );
  assert.equal(appendCalls, 1);
});

test("latest snapshot can be read back with paginated complete record data", async () => {
  let requests = 0;
  const client = CloudSave.createClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetch: async url => {
      requests++;
      const parsed = new URL(url);
      if (parsed.pathname.endsWith("/game_save_head")) {
        return mockResponse([{ id: "primary", revision: 3, snapshot_id: "snapshot-3" }]);
      }
      if (parsed.pathname.endsWith("/game_save_snapshots")) {
        return mockResponse([{ snapshot_id: "snapshot-3", revision: 3, metadata: { saveKey: "threefactions_save_1" } }]);
      }
      if (parsed.pathname.endsWith("/game_save_records")) {
        return mockResponse([{ record_key: "threefactions_save_1", payload: { day: 3 } }]);
      }
      return mockResponse({}, false, 404);
    }
  });
  const latest = await client.readLatest();
  assert.equal(latest.head.revision, 3);
  assert.equal(latest.snapshot.metadata.saveKey, "threefactions_save_1");
  assert.deepEqual(latest.records[0].payload, { day: 3 });
  assert.equal(requests, 3);
});


test("cloud save history exposes only the three most recent completed snapshots", async () => {
  const client = CloudSave.createClient({
    supabaseUrl: "https://example.supabase.co",
    publishableKey: "sb_publishable_test",
    fetch: async url => {
      const parsed = new URL(url);
      assert.ok(parsed.pathname.endsWith("/game_save_snapshots"));
      assert.match(parsed.search, /is_complete=eq\.true/);
      assert.match(parsed.search, /order=revision\.desc/);
      assert.match(parsed.search, /limit=3/);
      return mockResponse([
        { snapshot_id: "snapshot-9", revision: 9, metadata: { day: 9 } },
        { snapshot_id: "snapshot-8", revision: 8, metadata: { day: 8 } },
        { snapshot_id: "snapshot-7", revision: 7, metadata: { day: 7 } }
      ]);
    }
  });
  const history = await client.readHistory();
  assert.equal(history.length, 3);
  assert.deepEqual(history.map(item => item.revision), [9, 8, 7]);
});

test("startup protects a newer local world even when it has the same seed as the cloud world", () => {
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 77, globalTurn: 46 },
    { seed: 77, globalTurn: 45 }
  ), true);
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 77, globalTurn: 45 },
    { seed: 77, globalTurn: 45 }
  ), false);
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 88, globalTurn: 1 },
    { seed: 77, globalTurn: 100 }
  ), true);
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 77, globalTurn: 20 },
    { seed: 77, globalTurn: 21 }
  ), false);
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 77, globalTurn: 45, cloudLocalSavedAt: "2026-12-27T16:31:00.000Z" },
    { seed: 77, globalTurn: 45, savedAt: "2026-12-27T16:30:00.000Z" }
  ), true);
  assert.equal(CloudSave.localSaveNeedsConflict(
    { seed: 77, globalTurn: 45, cloudLocalSavedAt: "2026-12-27T16:30:00.000Z" },
    { seed: 77, globalTurn: 45, savedAt: "2026-12-27T16:30:00.000Z" }
  ), false);
});
