(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CloudSave = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const CHUNK_PREFIX = "savechunk:";
  const COHORT_PREFIX = "demonlord_record:";
  const CHUNK_REFS_KEY = "savechunk_refs";
  const ALLOWED_SAVE_KEY = /^threefactions_(?:save|autosave)_[1-3]$/;

  class CloudSaveConflictError extends Error {
    constructor(currentRevision) {
      super("A newer cloud save already exists. Your local save was kept.");
      this.name = "CloudSaveConflictError";
      this.currentRevision = Number(currentRevision) || 0;
    }
  }

  function assertSaveKey(key) {
    if (!ALLOWED_SAVE_KEY.test(String(key || ""))) {
      throw new Error("The cloud save key is not a supported manual or autosave slot.");
    }
    return String(key);
  }

  function localSaveNeedsConflict(localSave, remoteMetadata) {
    if (!localSave || typeof localSave !== "object") return false;
    const metadata = remoteMetadata || {};
    if (metadata.seed !== undefined && metadata.seed !== null &&
        String(localSave.seed) !== String(metadata.seed)) return true;
    if ((Number(localSave.globalTurn) || 0) > (Number(metadata.globalTurn) || 0)) return true;
    const localSavedAt = Date.parse(localSave.cloudLocalSavedAt || "");
    const remoteSavedAt = Date.parse(metadata.savedAt || "");
    return Number.isFinite(localSavedAt) && Number.isFinite(remoteSavedAt) && localSavedAt > remoteSavedAt;
  }


  function buildSnapshotRecords(saveKey, mainSave, linkedRows) {
    assertSaveKey(saveKey);
    if (!mainSave || typeof mainSave !== "object") throw new Error("The main save record is missing.");

    const linked = new Map();
    for (const row of linkedRows || []) {
      if (!row || typeof row.id !== "string") continue;
      linked.set(row.id, row.value);
    }

    const required = new Set();
    const chunks = mainSave.adventurerChunks;
    if (chunks && typeof chunks === "object") {
      for (const id of Object.values(chunks)) {
        if (typeof id !== "string" || !id) throw new Error("The Adventurer chunk reference is invalid.");
        required.add(CHUNK_PREFIX + id);
      }
    }

    const cohortIndex = mainSave.world && mainSave.world.demonLordCohorts;
    const databaseId = cohortIndex && (cohortIndex.databaseId || cohortIndex.storageSetId);
    if (cohortIndex && cohortIndex.ready === true && databaseId) {
      const prefix = COHORT_PREFIX + String(databaseId) + ":";
      const expectedIds = Object.values(cohortIndex.cohortIds || {}).flat();
      for (const id of expectedIds) required.add(prefix + String(id));
      for (const key of linked.keys()) if (key.startsWith(prefix)) required.add(key);
      if (expectedIds.length && expectedIds.some(id => !linked.has(prefix + String(id)))) {
        throw new Error("The cloud snapshot is missing one or more rival Demon Lord records.");
      }
    }

    for (const key of required) {
      if (!linked.has(key)) throw new Error("The cloud snapshot is missing linked save data: " + key);
    }

    const rows = [{ record_key: saveKey, payload: mainSave }];
    for (const key of Array.from(required).sort()) rows.push({ record_key: key, payload: linked.get(key) });
    rows.push({
      record_key: CHUNK_REFS_KEY,
      payload: { [saveKey]: Array.from(required).filter(key => key.startsWith(CHUNK_PREFIX)) }
    });
    return rows;
  }

  async function restoreSnapshotRecords(records, saveKey, writeRecord) {
    assertSaveKey(saveKey);
    if (typeof writeRecord !== "function") throw new TypeError("A local record writer is required.");
    const map = new Map((records || []).map(row => [row.record_key, row.payload]));
    if (!map.has(saveKey)) throw new Error("The cloud snapshot does not contain its main save record.");
    const refs = map.get(CHUNK_REFS_KEY);
    if (!refs || !Array.isArray(refs[saveKey])) throw new Error("The cloud snapshot's Adventurer chunk index is missing.");
    for (const chunkKey of refs[saveKey]) {
      if (!map.has(chunkKey)) throw new Error("The cloud snapshot is missing an Adventurer chunk: " + chunkKey);
    }
    for (const row of records || []) {
      if (!row || typeof row.record_key !== "string") continue;
      const result = writeRecord(row.record_key, row.payload);
      if (result && typeof result.then === "function") await result;
    }
    return map.get(saveKey);
  }

  const toBase64 = bytes => {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  };

  // Demon Lord records and any other record over about 1 MB are sent gzipped.
  async function compressRow(row) {
    const lord = String(row.record_key).startsWith(COHORT_PREFIX);
    if (lord && row.payload && row.payload.lordGzip) {
      return { record_key: row.record_key, payload: { lordGzip64: toBase64(row.payload.lordGzip) } };
    }
    if (typeof CompressionStream !== "function") return row;
    const text = JSON.stringify(row.payload);
    if (!lord && text.length < 1024 * 1024) return row;
    const stream = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));
    const data = toBase64(new Uint8Array(await new Response(stream).arrayBuffer()));
    return { record_key: row.record_key, payload: lord ? { lordGzip64: data } : { gzip64: data } };
  }

  async function expandPayload(payload) {
    if (!payload || typeof payload.gzip64 !== "string") return payload;
    const bytes = Uint8Array.from(atob(payload.gzip64), ch => ch.charCodeAt(0));
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }

  function createClient(config) {
    const baseUrl = String(config && config.supabaseUrl || "").replace(/\/+$/, "");
    const publishableKey = String(config && (config.publishableKey || config.anonKey) || "").trim();
    const fetchImpl = config && config.fetch || (typeof fetch === "function" ? fetch.bind(globalThis) : null);
    const batchSize = Math.max(1, Math.min(100, Number(config && config.batchSize) || 60));
    if (!/^https?:\/\/[^/]+/i.test(baseUrl) || !publishableKey) {
      throw new Error("Cloud saves are not configured. Add the Supabase project URL and publishable key to cloud-save-config.js.");
    }
    if (!fetchImpl) throw new Error("This browser does not support cloud-save network requests.");

    async function request(path, options) {
      let response;
      try { response = await fetchImpl(baseUrl + path, {
        ...(options || {}),
        headers: {
          apikey: publishableKey,
          "Content-Type": "application/json",
          ...(options && options.headers || {})
        }
      }); } catch (error) {
        const size = options && options.body ? " (sending " + Math.ceil(options.body.length / 1024) + " KB)" : "";
        throw new Error("Could not reach " + path.split("?")[0] + size + ": " + error.message);
      }
      const raw = await response.text();
      let body = null;
      if (raw) {
        try { body = JSON.parse(raw); }
        catch { body = raw; }
      }
      if (!response.ok) {
        const detail = body && (body.message || body.error || body.hint || body.details) || raw || response.statusText;
        throw new Error("Cloud save request failed (" + response.status + "): " + String(detail));
      }
      return body;
    }

    async function rpc(name, args) {
      const value = await request("/rest/v1/rpc/" + name, {
        method: "POST",
        body: JSON.stringify(args || {})
      });
      return Array.isArray(value) && value.length === 1 ? value[0] : value;
    }

    async function readHead() {
      const rows = await request("/rest/v1/game_save_head?id=eq.primary&select=id,revision,snapshot_id&limit=1");
      return Array.isArray(rows) && rows.length ? rows[0] : { revision: 0, snapshot_id: null };
    }

    async function readSnapshotRecords(snapshotId) {
      const records = [];
      const pageSize = 100;
      for (let offset = 0; ; offset += pageSize) {
        const query = "/rest/v1/game_save_records?select=record_key,payload&snapshot_id=eq." +
          encodeURIComponent(snapshotId) + "&order=record_key.asc&limit=" + pageSize + "&offset=" + offset;
        const page = await request(query);
        if (!Array.isArray(page)) throw new Error("The cloud save records response is malformed.");
        records.push(...page);
        if (page.length < pageSize) break;
      }
      return records;
    }

    async function readSnapshot(snapshotId) {
      const snapshots = await request("/rest/v1/game_save_snapshots?snapshot_id=eq." +
        encodeURIComponent(snapshotId) + "&select=snapshot_id,revision,created_at,metadata&limit=1");
      if (!Array.isArray(snapshots) || !snapshots.length) throw new Error("The requested cloud snapshot is missing.");
      const records = await readSnapshotRecords(snapshotId);
      if (!records.length) throw new Error("The cloud snapshot is empty.");
      return { snapshot: snapshots[0], records };
    }

    async function readHistory() {
      const rows = await request("/rest/v1/game_save_snapshots?is_complete=eq.true&select=snapshot_id,revision,created_at,metadata&order=revision.desc&limit=3");
      return Array.isArray(rows) ? rows : [];
    }

    async function readLatest() {
      const head = await readHead();
      if (!head.snapshot_id) return { head, snapshot: null, records: [] };
      const loaded = await readSnapshot(head.snapshot_id);
      return { head, snapshot: loaded.snapshot, records: loaded.records };
    }

    async function readLatestInfo() {
      const head = await readHead();
      if (!head.snapshot_id) return { head, snapshot: null };
      const rows = await request("/rest/v1/game_save_snapshots?snapshot_id=eq." +
        encodeURIComponent(head.snapshot_id) + "&select=snapshot_id,revision,created_at,metadata&limit=1");
      if (!Array.isArray(rows) || !rows.length) throw new Error("The requested cloud snapshot is missing.");
      return { head, snapshot: rows[0] };
    }

    async function publish(records, metadata, expectedRevision) {
      if (!Array.isArray(records) || !records.length) throw new Error("There is no save data to upload.");
      const revision = Math.max(0, Math.floor(Number(expectedRevision) || 0));
      const snapshotId = typeof crypto !== "undefined" && crypto.randomUUID
        ? crypto.randomUUID()
        : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
            const r = Math.random() * 16 | 0;
            return (c === "x" ? r : (r & 3 | 8)).toString(16);
          });

      const begun = await rpc("begin_game_save_snapshot", {
        p_expected_revision: revision,
        p_snapshot_id: snapshotId,
        p_expected_record_count: records.length,
        p_metadata: metadata || {}
      });
      if (!begun || begun.status !== "started") {
        if (begun && begun.status === "conflict") throw new CloudSaveConflictError(begun.current_revision);
        throw new Error("The cloud database refused to start a save snapshot.");
      }

      // Lord records are sent gzipped, and each request is kept to a few MB.
      const maxChars = 3 * 1024 * 1024;
      let batch = [], chars = 0;
      const flush = async () => {
        if (!batch.length) return;
        try {
          await rpc("append_game_save_records", { p_snapshot_id: snapshotId, p_records: batch });
        } catch (error) {
          throw new Error(error.message + " [v5, " + batch.length + " records, first " + batch[0].record_key.slice(0, 40) + "]");
        }
        batch = []; chars = 0;
      };
      for (const record of records) {
        const row = await compressRow(record);
        const size = JSON.stringify(row).length;
        if (batch.length >= batchSize || chars + size > maxChars) await flush();
        batch.push(row); chars += size;
      }
      await flush();

      const finished = await rpc("finalize_game_save_snapshot", {
        p_snapshot_id: snapshotId,
        p_expected_revision: revision
      });
      if (!finished || finished.status !== "published") {
        if (finished && finished.status === "conflict") throw new CloudSaveConflictError(finished.current_revision);
        throw new Error("The cloud database did not publish the completed save snapshot.");
      }
      return { snapshotId, revision: Number(finished.revision) || revision + 1 };
    }

    return Object.freeze({ readHead, readLatest, readLatestInfo, readSnapshot, readHistory, publish });
  }

  return Object.freeze({
    CHUNK_PREFIX,
    COHORT_PREFIX,
    CHUNK_REFS_KEY,
    CloudSaveConflictError,
    expandPayload,
    buildSnapshotRecords,
    restoreSnapshotRecords,
    localSaveNeedsConflict,
    createClient
  });
});