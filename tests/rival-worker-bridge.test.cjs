const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const transfer = require("../rival-worker-transfer.js");

const html = fs.readFileSync("index.html", "utf8");
const start = html.indexOf("function runRivalTurnsInBackground(job,onProgress,runOnPage,onLifecycle){");
const end = html.indexOf("\nfunction rivalIntelKnowledgeRank", start);
assert.ok(start >= 0 && end > start, "expected the live Worker bridge function in index.html");
const bridgeSource = html.slice(start, end) + "\nglobalThis.__runBridge = runRivalTurnsInBackground;";

function makeHarness(options = {}) {
  const workers = [];
  const timers = new Map();
  let nextTimer = 1;
  class FakeWorker {
    constructor(url) {
      this.url = url;
      this.sent = [];
      this.terminated = false;
      workers.push(this);
    }
    postMessage(message) {
      if (options.throwOnType === message.type) throw new DOMException("synthetic clone failure", "DataCloneError");
      const cloned = structuredClone(message);
      this.sent.push(cloned);
    }
    terminate() { this.terminated = true; }
    emit(data) { this.onmessage?.({ data }); }
  }
  const sandbox = {
    window: { RivalWorkerTransfer: transfer },
    Worker: FakeWorker,
    localStorage: { getItem: () => options.runtimeItems ?? null },
    state: { day: 1 },
    console: { warn() {} },
    setTimeout(callback, delay) {
      const id = nextTimer++;
      timers.set(id, { callback, delay });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    applyRivalDemonLordDiplomacyDelta() {},
    registerWorldRivalDemonLordActors() {},
    Promise, Error, String, Number, Set, Array, Object, Math
  };
  vm.runInNewContext(bridgeSource, sandbox, { timeout: 1000 });
  return {
    bridge: sandbox.__runBridge,
    workers,
    timers,
    fireLatestTimer() {
      const entry = [...timers.entries()].at(-1);
      assert.ok(entry, "expected a live startup watchdog");
      timers.delete(entry[0]);
      entry[1].callback();
    }
  };
}

function makeJob() {
  return {
    index: {
      ready: true, databaseId: "worker-db", schemaVersion: 3,
      lastProcessedGlobalTurn: 0, lastProcessedDay: 0,
      cohortIds: { A: ["A-1"], B: ["B-1"], C: ["C-1"] },
      subCohortIds: { A1: ["A-1"], B1: ["B-1"], C1: ["C-1"] },
      territoryToDemonLordId: Object.fromEntries(Array.from({ length: 5000 }, (_, i) => ["tile-" + i, "lord-" + i]))
    },
    targetGlobalTurn: 1,
    databaseId: "worker-db",
    seed: "seed-1",
    intelligenceTargets: [{ targetType: "country", targetId: "order", facts: [] }],
    diplomacyContext: { namedAdventurers: { countries: { order: { id: "order", name: "Order" } } }, homeCountriesByTerritory: { "tile-1": { id: "country-1" } } },
    warContext: { "A-1": { worldOwnedState: { territoryIds: ["tile-1"], territoryGroups: [], vassals: [], armies: { stacks: [] } } } }
  };
}

test("Worker handshake streams runtime items and context one acknowledged packet at a time", async () => {
  const harness = makeHarness({ runtimeItems: "runtime-item-".repeat(4500) });
  const statuses = [];
  let fallbackCalls = 0;
  const promise = harness.bridge(makeJob(), () => {}, async () => { fallbackCalls++; return {}; }, status => statuses.push(status));
  const worker = harness.workers[0];
  worker.emit({ type: "ready" });

  let message = worker.sent.at(-1);
  assert.equal(message.type, "prepare");
  assert.deepEqual(Object.keys(message.job).sort(), ["databaseId", "seed", "targetGlobalTurn"]);
  assert.equal(Object.hasOwn(message.job, "index"), false);
  assert.equal(Object.hasOwn(message.job, "warContext"), false);

  worker.emit({ type: "request-runtime-items" });
  message = worker.sent.at(-1);
  assert.equal(message.type, "runtime-items-start");
  const runtimeChunkCount = message.chunkCount;
  assert.ok(runtimeChunkCount > 1);
  worker.emit({ type: "runtime-items-ack", sequence: -1 });
  for (let sequence = 0; sequence < runtimeChunkCount; sequence++) {
    message = worker.sent.at(-1);
    assert.equal(message.type, "runtime-items-chunk");
    assert.equal(message.sequence, sequence);
    assert.ok(message.value.length <= 16384);
    worker.emit({ type: "runtime-items-ack", sequence });
  }
  assert.ok(statuses.some(status => status.stage === "runtime-items-transfer-complete"));

  worker.emit({ type: "request-context" });
  assert.equal(worker.sent.at(-1).type, "context-start");
  worker.emit({ type: "context-ack", sequence: -1 });
  let contextPackets = 0;
  while (worker.sent.at(-1).type === "context-chunk") {
    message = worker.sent.at(-1);
    assert.equal(message.packet.sequence, contextPackets);
    assert.ok(message.packet.operations.length <= 24);
    worker.emit({ type: "context-ack", sequence: contextPackets });
    contextPackets++;
  }
  assert.equal(worker.sent.at(-1).type, "context-complete");
  assert.equal(worker.sent.at(-1).packetCount, contextPackets);
  worker.emit({ type: "context-complete-ack", packetCount: contextPackets });
  worker.emit({ type: "lifecycle", status: { stage: "subcohort-start", globalTurn: 1 } });
  worker.emit({ type: "error", message: "synthetic failure after cohort processing began" });

  const error = await promise.then(() => null, value => value);
  assert.ok(error instanceof Error);
  assert.match(error.message, /synthetic failure after cohort processing began/);
  assert.equal(fallbackCalls, 0, "a started Lord cycle must never be duplicated by page fallback");
  assert.equal(worker.terminated, true);
  assert.ok(statuses.some(status => status.stage === "context-transfer-complete"));
});

test("synchronous postMessage clone failure falls back exactly once before cohort processing", async () => {
  const harness = makeHarness({ throwOnType: "prepare" });
  let fallbackCalls = 0;
  const promise = harness.bridge(makeJob(), () => {}, async () => { fallbackCalls++; return { fallback: true }; }, () => {});
  harness.workers[0].emit({ type: "ready" });
  const result = await promise;
  assert.deepEqual(result, { fallback: true });
  assert.equal(fallbackCalls, 1);
  assert.equal(harness.workers[0].terminated, true);
});

test("startup watchdog falls back once if the worker never acknowledges its job", async () => {
  const harness = makeHarness();
  let fallbackCalls = 0;
  const promise = harness.bridge(makeJob(), () => {}, async () => { fallbackCalls++; return { fallback: true }; }, () => {});
  harness.workers[0].emit({ type: "ready" });
  harness.fireLatestTimer();
  const result = await promise;
  assert.deepEqual(result, { fallback: true });
  assert.equal(fallbackCalls, 1);
  assert.equal(harness.workers[0].terminated, true);
});
