const test = require("node:test");
const assert = require("node:assert/strict");
const {
  runRivalTurns,
  buildRivalDemonLordWorldRaidActor,
  mergeRivalDemonLordWorldRaidActor
} = require("../rival-runner.js");

function makeLord(overrides = {}) {
  return {
    id: "rival-demon-lord:T-17",
    name: "The Ashen Sovereign",
    homeTerritoryId: "T-17",
    status: "active",
    assignedRace: "oni",
    activeRace: "oni",
    rank: "B",
    level: 12,
    xp: 250,
    totalXP: 250,
    hp: 480,
    maxHp: 500,
    creatureBaseData: {
      baseXP: 3000,
      baseResources: { hp: 500 },
      damage: 20,
      speed: 12,
      range: 1,
      size: 1
    },
    equipment: { weapon: { id: "fang" } },
    skills: ["flame_burst"],
    stats: { Body: "B", Knowledge: "C" },
    statInvestments: { Body: 10 },
    armies: {
      stacks: [
        { id: "unit-living", name: "Living Guard", unitKey: "oni_guard", status: "active", hp: 90, maxHp: 100, count: 3, speed: 8 },
        { id: "unit-dead", name: "Fallen Guard", unitKey: "oni_guard", status: "dead", hp: 0, maxHp: 100, count: 0 },
        { id: "unit-captured", name: "Captured Guard", unitKey: "oni_guard", status: "captured", hp: 70, maxHp: 100, count: 1 },
        { id: "unit-zero", name: "Broken Guard", unitKey: "oni_guard", status: "active", hp: 0, maxHp: 100, count: 1 }
      ]
    },
    vassals: [],
    scheduler: { lastSimulatedGlobalTurn: 0 },
    ...overrides
  };
}

test("new rival Lords are registered inactive, then become raid-eligible with their first saved living roster", () => {
  const lord = makeLord();
  const uninitialized = buildRivalDemonLordWorldRaidActor(lord, 4);
  assert.equal(uninitialized.id, lord.id);
  assert.equal(uninitialized.tileId, "T-17");
  assert.equal(uninitialized.status, "inactive", "a newly generated record must not raid before its first cohort pass");
  assert.deepEqual(uninitialized.members.map(member => member.id), [lord.id, "unit-living"]);
  assert.equal(uninitialized.members[0].isDemonLord, true);
  assert.equal(uninitialized.members[1]._raidMemberType, "unit");
  assert.ok(uninitialized.nextDecisionDay >= 5);

  lord.scheduler.lastSimulatedGlobalTurn = 1;
  lord.armies.stacks.push({
    id: "vassal-stack", name: "Loyal Vassal", status: "active", hp: 120, count: 1,
    vassal: true, vassalId: "vassal-1"
  });
  const initialized = buildRivalDemonLordWorldRaidActor(lord, 4);
  assert.equal(initialized.status, "active");
  assert.deepEqual(initialized.members.map(member => member.id), [lord.id, "unit-living", "vassal-stack"]);
  assert.equal(initialized.members[2]._raidMemberType, "vassal");
});

test("a living initialized Demon Lord can raid even before it has recruited a unit stack", () => {
  const actor = buildRivalDemonLordWorldRaidActor(makeLord({
    armies: { stacks: [] },
    scheduler: { lastSimulatedGlobalTurn: 1 }
  }), 3);
  assert.equal(actor.status, "active");
  assert.deepEqual(actor.members.map(member => member.id), ["rival-demon-lord:T-17"]);
});

test("dead or captured rival Lords never become autonomous world raid attackers", () => {
  const dead = buildRivalDemonLordWorldRaidActor(makeLord({
    status: "dead",
    hp: 0,
    scheduler: { lastSimulatedGlobalTurn: 9 }
  }), 10);
  assert.equal(dead.status, "dead");

  const captured = buildRivalDemonLordWorldRaidActor(makeLord({
    status: "captured",
    scheduler: { lastSimulatedGlobalTurn: 9 }
  }), 10);
  assert.equal(captured.status, "inactive");
});

test("legacy-save repair selects only missing persistent IDs and deduplicates index sources", () => {
  const missing = require("../rival-runner.js").getMissingRivalDemonLordIds({
    cohortIds: { A: ["rival-a", "rival-b"], B: ["rival-c"], C: [] },
    subCohortIds: { A1: ["rival-a"], B1: ["rival-c", "rival-b"] },
    territoryToDemonLordId: { T1: "rival-a", T2: "rival-b", T3: "rival-c" }
  }, [{ id: "rival-a" }, { id: "rival-c" }]);
  assert.deepEqual(missing, ["rival-b"]);
  assert.deepEqual(require("../rival-runner.js").getMissingRivalDemonLordIds({
    cohortIds: { A: ["rival-a"] }
  }, [{ id: "rival-a" }]), []);
});

test("derived actor refreshes preserve scheduler cooldown, dungeon knowledge, and in-flight expedition", () => {
  const incoming = buildRivalDemonLordWorldRaidActor(makeLord({
    scheduler: { lastSimulatedGlobalTurn: 3 }
  }), 8);
  const existing = {
    id: incoming.id,
    nextDecisionDay: 27,
    knownDungeonIds: ["dungeon-known-1", "dungeon-known-2"],
    currentExpeditionId: "expedition-55"
  };
  const refreshed = mergeRivalDemonLordWorldRaidActor(existing, incoming);
  assert.equal(refreshed.nextDecisionDay, 27);
  assert.deepEqual(refreshed.knownDungeonIds, existing.knownDungeonIds);
  assert.equal(refreshed.currentExpeditionId, "expedition-55");
  assert.equal(refreshed.members.length, 2);
  assert.equal(mergeRivalDemonLordWorldRaidActor(null, incoming).id, incoming.id);
});

test("cohort batch saves publish only compact scheduler actor projections", async () => {
  const lord = makeLord({ scheduler: { lastSimulatedGlobalTurn: 5 } });
  let savedRecords = null;
  let publishedActors = null;
  const simulation = {
    async processDueCohorts(index, targetGlobalTurn, io, strategy) {
      await io.saveRecords([lord]);
      savedRecords = [lord];
      strategy.onBatchSaved([lord]);
      return { processed: true, targetGlobalTurn };
    }
  };

  const result = await runRivalTurns({
    engine: {},
    simulation,
    index: {},
    targetGlobalTurn: 5,
    seed: 1,
    io: {
      loadRecords: async () => [],
      saveRecords: async records => { savedRecords = records; }
    },
    onRecordsSaved: actors => { publishedActors = actors; }
  });

  assert.equal(result.processed, true);
  assert.equal(savedRecords[0].id, lord.id);
  assert.equal(publishedActors.length, 1);
  assert.equal(publishedActors[0].id, lord.id);
  assert.equal(publishedActors[0].status, "active");
  assert.deepEqual(publishedActors[0].members.map(member => member.id), [lord.id, "unit-living"]);
  assert.equal(Object.hasOwn(publishedActors[0], "simulationState"), false);
});
