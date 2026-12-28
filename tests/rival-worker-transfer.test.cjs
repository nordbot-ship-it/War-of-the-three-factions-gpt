const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const transfer = require("../rival-worker-transfer.js");

const html = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("rival-worker.js", "utf8");

test("Worker index projection preserves scheduler metadata but omits the full territory map", () => {
  const original = {
    ready: true,
    databaseId: "rival-db-1",
    schemaVersion: 3,
    lastProcessedGlobalTurn: 7,
    lastProcessedDay: 2,
    lastProcessedCohort: "B",
    lastProcessedSubCohort: "B2",
    cohortIds: { A: ["a1"], B: ["b1"], C: ["c1"] },
    subCohortIds: { A1: ["a1"], B2: ["b1"], C3: ["c1"] },
    cohortCounts: { A: 1, B: 1, C: 1 },
    subCohortCounts: { A1: 1, B2: 1, C3: 1 },
    territoryToDemonLordId: { t1: "a1", t2: "b1" }
  };
  const before = JSON.stringify(original);
  const projected = transfer.projectIndex(original);

  assert.equal(projected.ready, true);
  assert.equal(projected.databaseId, "rival-db-1");
  assert.equal(projected.lastProcessedGlobalTurn, 7);
  assert.equal(projected.lastProcessedSubCohort, "B2");
  assert.deepEqual(projected.cohortIds, original.cohortIds);
  assert.deepEqual(projected.subCohortIds, original.subCohortIds);
  assert.equal(Object.hasOwn(projected, "territoryToDemonLordId"), false);
  assert.equal(JSON.stringify(original), before, "projection must not mutate the canonical saved index");
  assert.notEqual(projected.subCohortIds, original.subCohortIds);
});

test("legacy cohort indexes keep the cohort IDs needed by the simulation fallback", () => {
  const projected = transfer.projectIndex({
    ready: true,
    storageSetId: "legacy-db",
    lastProcessedDay: 4,
    cohortIds: { A: ["a1", "a2"], B: ["b1"], C: [] },
    territoryToDemonLordId: { one: "a1" }
  });
  assert.equal(projected.databaseId, "legacy-db");
  assert.deepEqual(projected.cohortIds, { A: ["a1", "a2"], B: ["b1"], C: [] });
  assert.equal(Object.hasOwn(projected, "subCohortIds"), false);
  assert.equal(Object.hasOwn(projected, "territoryToDemonLordId"), false);
});

test("runtime-item strings are split at bounded Unicode-safe boundaries and reassemble exactly", () => {
  const value = ("Common sword · 🧙🏽‍♂️ · dragon 🐉 · " + "x".repeat(37)).repeat(250);
  const chunks = transfer.chunkString(value, 127);
  assert.ok(chunks.length > 1);
  assert.ok(chunks.every(chunk => chunk.length <= 127));
  assert.equal(chunks.join(""), value);
  for (const chunk of chunks) {
    const first = chunk.charCodeAt(0);
    const last = chunk.charCodeAt(chunk.length - 1);
    assert.ok(!(first >= 0xDC00 && first <= 0xDFFF), "chunk must not begin with a detached low surrogate");
    assert.ok(!(last >= 0xD800 && last <= 0xDBFF), "chunk must not end with a detached high surrogate");
  }
});

test("nested context packets stay bounded and reconstruct objects, arrays, and large strings exactly", () => {
  const input = {
    index: {
      ready: true,
      databaseId: "world-db",
      schemaVersion: 3,
      lastProcessedGlobalTurn: 11,
      cohortIds: { A: ["A-1", "A-2"], B: ["B-1"], C: [] },
      subCohortIds: { A1: ["A-1"], A2: ["A-2"], B1: ["B-1"] }
    },
    diplomacy: {
      countries: Array.from({ length: 43 }, (_, i) => ({
        id: "country-" + i,
        neighbors: ["country-" + ((i + 1) % 43), "country-" + ((i + 2) % 43)],
        notes: "realm-" + i + "-" + "lore📜".repeat(12)
      })),
      treaties: [{ id: "treaty-1", parties: ["A", "B"], active: true }]
    },
    runtimeText: "Long string 🐉 ".repeat(5000),
    flags: [true, false, null, 0, "done"]
  };
  const packets = [...transfer.createContextPackets(input, { maxOperations: 5, maxStringChars: 19 })];
  assert.ok(packets.length > 10);
  const output = {};
  const pendingStrings = new Map();
  for (const packet of packets) {
    assert.ok(packet.operations.length <= 5, "packet exceeded its operation bound");
    assert.doesNotThrow(() => structuredClone(packet), "every packet must be structured-cloneable");
    for (const operation of packet.operations) {
      if (operation.kind === "string-part") assert.ok(operation.value.length <= 19);
    }
    transfer.applyContextPacket(output, packet, pendingStrings);
  }
  assert.equal(pendingStrings.size, 0);
  assert.deepEqual(output, input);
});

test("worker handoff source no longer posts one giant job or an async war-context Promise", () => {
  assert.match(html, /function buildRivalDivineWarContext\(/);
  assert.doesNotMatch(html, /async function buildRivalDivineWarContext\(/);
  assert.match(html, /projectIndex\(job\.index,job\.databaseId\)/);
  assert.doesNotMatch(html, /worker\.postMessage\(\{\.\.\.job,runtimeItems\}\)/);
  assert.match(html, /type:"runtime-items-chunk"/);
  assert.match(html, /type:"context-chunk"/);
  assert.match(worker, /request-runtime-items/);
  assert.match(worker, /runtime-items-start/);
  assert.match(worker, /request-context/);
  assert.match(worker, /context-complete/);
  assert.match(worker, /context-ack/);
});
