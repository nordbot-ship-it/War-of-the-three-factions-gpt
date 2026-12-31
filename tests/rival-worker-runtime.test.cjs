const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const transfer = require("../rival-worker-transfer.js");

const workerSource = fs.readFileSync("rival-worker.js", "utf8");

function makeWorkerRuntime() {
  const messages = [];
  const imports = [];
  let runtimeItemsAtImport = undefined;
  let simulationOptions = null;
  const sandbox = {
    console: { warn() {}, error() {} },
    setTimeout, clearTimeout, queueMicrotask,
    importScripts(...scripts) {
      imports.push(...scripts);
      if (scripts.some(path => path.startsWith("items.js"))) {
        runtimeItemsAtImport = sandbox.localStorage.getItem("wotf.runtimeItems.v1");
      }
      if (scripts.some(path => path.startsWith("class-catalogue.js"))) {
        sandbox.GameClassCatalogReady = Promise.resolve();
      }
      if (scripts.some(path => path.startsWith("character-names.js"))) {
        sandbox.GameCharacterNameDataReady = Promise.resolve();
      }
      if (scripts.some(path => path.startsWith("breeding-system.js"))) {
        sandbox.GameBreedingSystem = { name: "stub-breeding-rules" };
      }
      if (scripts.some(path => path.startsWith("engine.js"))) {
        sandbox.GameEngine = { name: "stub-engine", breedingRules: sandbox.GameBreedingSystem };
      }
      if (scripts.some(path => path.startsWith("demon-lord-simulation.js"))) {
        sandbox.DemonLordSimulation = { recordKey: (databaseId, lordId) => databaseId + ":" + lordId };
      }
      if (scripts.some(path => path.startsWith("rival-runner.js"))) {
        sandbox.runRivalTurns = async options => {
          simulationOptions = options;
          return { simulated: true, turn: options.targetGlobalTurn };
        };
      }
    },
    indexedDB: {
      open() {
        const request = { result: {} };
        queueMicrotask(() => request.onsuccess?.());
        return request;
      }
    },
    Promise, Map, Set, Array, Object, String, Number, Math, Error, TypeError, WeakSet
  };
  sandbox.self = sandbox;
  sandbox.RivalWorkerTransfer = transfer;
  sandbox.postMessage = message => messages.push(structuredClone(message));
  vm.runInNewContext(workerSource, sandbox, { timeout: 1500 });
  return {
    sandbox,
    messages,
    imports,
    get runtimeItemsAtImport() { return runtimeItemsAtImport; },
    get simulationOptions() { return simulationOptions; },
    send(data) { sandbox.onmessage({ data: structuredClone(data) }); }
  };
}

test("Worker restores chunked runtime items before importing items.js and waits for complete context", async () => {
  const runtime = makeWorkerRuntime();
  assert.deepEqual(runtime.messages[0], { type: "ready" });

  runtime.send({ type: "prepare", job: { targetGlobalTurn: 9, databaseId: "runtime-db", seed: "seed" } });
  assert.ok(runtime.messages.some(message => message.type === "request-runtime-items"));

  const runtimeItems = JSON.stringify({ customWeapons: Array.from({ length: 3000 }, (_, i) => ({ id: "custom-" + i })) });
  const runtimeChunks = transfer.chunkString(runtimeItems);
  runtime.send({ type: "runtime-items-start", present: true, chunkCount: runtimeChunks.length });
  for (let sequence = 0; sequence < runtimeChunks.length; sequence++) {
    runtime.send({ type: "runtime-items-chunk", sequence, value: runtimeChunks[sequence] });
  }
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.equal(runtime.runtimeItemsAtImport, runtimeItems,
    "items.js must see the fully reassembled registered-item value at import time");
  assert.ok(runtime.imports.findIndex(path => path.startsWith("items.js")) <
    runtime.imports.findIndex(path => path.startsWith("class-skill-profiles.js")));
  const breedingImportIndex = runtime.imports.findIndex(path => path.startsWith("breeding-system.js"));
  const engineImportIndex = runtime.imports.findIndex(path => path.startsWith("engine.js"));
  assert.ok(breedingImportIndex >= 0 && breedingImportIndex < engineImportIndex,
    "the Worker must load breeding rules before engine.js so GameEngine exposes breedingRules");
  assert.ok(runtime.messages.some(message => message.type === "request-context"));
  assert.equal(runtime.messages.some(message => message.status?.stage === "simulation-starting"), false);

  const payload = {
    index: transfer.projectIndex({
      ready: true, databaseId: "runtime-db", schemaVersion: 3,
      lastProcessedGlobalTurn: 8, lastProcessedDay: 2,
      cohortIds: { A: ["A-1"], B: ["B-1"], C: ["C-1"] },
      subCohortIds: { A1: ["A-1"], B1: ["B-1"], C1: ["C-1"] },
      territoryToDemonLordId: { "unused-full-map": "A-1" }
    }),
    intelligenceTargets: [{ id: "target-1", targetType: "country" }],
    diplomacyContext: { namedAdventurers: { countries: { order: { id: "order" } } } },
    warContext: { "A-1": { divineWarCooldownUntilTurn: 12, worldOwnedState: { territoryIds: ["territory-1"] } } }
  };
  const packets = [...transfer.createContextPackets(payload, { maxOperations: 4 })];
  runtime.send({ type: "context-start" });
  assert.equal(runtime.messages.at(-1).sequence, -1);
  for (const packet of packets) {
    runtime.send({ type: "context-chunk", packet });
    assert.equal(runtime.messages.at(-1).sequence, packet.sequence);
  }
  assert.equal(runtime.simulationOptions, null, "the Worker must not run before context completion");
  runtime.send({ type: "context-complete", packetCount: packets.length });
  await new Promise(resolve => setTimeout(resolve, 0));

  assert.ok(runtime.simulationOptions, "the Worker should start after the final transfer marker");
  assert.equal(runtime.simulationOptions.engine.breedingRules.name, "stub-breeding-rules",
    "the rival simulation must receive an engine with breeding rules loaded");
  assert.equal(runtime.simulationOptions.index.databaseId, "runtime-db");
  assert.equal(Object.hasOwn(runtime.simulationOptions.index, "territoryToDemonLordId"), false);
  assert.deepEqual(runtime.simulationOptions.intelligenceTargets, payload.intelligenceTargets);
  assert.deepEqual(runtime.simulationOptions.diplomacyContext, payload.diplomacyContext);
  assert.deepEqual(runtime.simulationOptions.warContext, payload.warContext);

  const completeAck = runtime.messages.findIndex(message => message.type === "context-complete-ack");
  const simulationStart = runtime.messages.findIndex(message => message.status?.stage === "simulation-starting");
  const done = runtime.messages.findIndex(message => message.type === "done");
  assert.ok(completeAck >= 0 && simulationStart > completeAck && done > simulationStart,
    "the Worker must acknowledge the complete context before starting simulation");
});
