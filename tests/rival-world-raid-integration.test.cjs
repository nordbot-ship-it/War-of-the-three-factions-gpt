const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
global.window = {};
require("../items.js");
window.GameSkillCatalogue = {
  classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
    classId: "rival-world-test-" + rank,
    className: "Rival World Test " + rank,
    rank,
    category: "Physical Fighter"
  }]))
};
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;


const path = require("node:path");
const gameShellHtml=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");

const {
  runRivalTurns,
  buildRivalDemonLordWorldRaidActor,
  buildRivalDemonLordRaidMembers,
  filterRivalDemonLordMarchPartyMembers,
  filterRivalDemonLordHomeDefenseMembers,
  getActiveRivalDemonLordTravellingMemberIdsByLord,
  buildRivalDemonLordRaidProfileSchedulerAdapters,
  applyRivalDemonLordRaidRosterToSimulation,
  mergeRivalDemonLordWorldRaidActor,
  freshRivalReportedDungeonIds,
  deriveRivalKnownDungeonIds
} = require("../rival-runner.js");

test("rival world actors preserve salvaged gear stock and deception intel across stale refreshes",()=>{
  const sourceRecord=makeLord({
    scheduler:{lastSimulatedGlobalTurn:20},
    resources:{
      gold:5,silver:25,copper:500,
      inventoryItems:[{instanceId:"persisted-salvage",catalogId:"f-bronze-spear",kind:"weapon",durability:450,maxDurability:1000,condition:"Damaged"}],
      offerPool:[{id:"curated-item",count:2,weight:5}]
    },
    worldRaidState:{
      dungeonIntelligence:{
        "site-1":{id:"site-1",rank:"B",confidence:90,facts:[{key:"dungeon_identity",value:"Known Lair"}],perceivedRank:"C",perceivedThreat:72,deceptionAppliedDay:19}
      }
    },
    simulationState:{
      meta:{turn:60},
      world:{intelligence:{demonLord:{reports:[],dossiers:{dungeons:{
        "site-1":{id:"site-1",rank:"B",confidence:90,facts:[{key:"dungeon_identity",value:"Known Lair"}]}
      }}}}}
    }
  });
  const incoming=buildRivalDemonLordWorldRaidActor(sourceRecord,21);
  assert.equal(incoming.lastSimulatedGlobalTurn,20);
  assert.equal(incoming.resources.inventoryItems[0].instanceId,"persisted-salvage");
  assert.equal(incoming.dungeonIntelligence["site-1"].rank,"B");
  assert.equal(incoming.dungeonIntelligence["site-1"].perceivedRank,"C");
  assert.equal(incoming.dungeonIntelligence["site-1"].perceivedThreat,72);

  const settled={...incoming,
    resources:{
      ...incoming.resources,
      copper:375,
      inventoryItems:[...incoming.resources.inventoryItems,
        {instanceId:"new-battle-salvage",catalogId:"f-bronze-dagger",kind:"weapon",durability:600,maxDurability:1000}]
    },
    equipment:{weapon:null},
    dungeonIntelligence:{
      ...incoming.dungeonIntelligence,
      "site-1":{...incoming.dungeonIntelligence["site-1"],perceivedRank:"C",perceivedThreat:58,deceptionAppliedDay:21}
    }
  };
  const staleRefresh=buildRivalDemonLordWorldRaidActor(sourceRecord,22);
  const retained=mergeRivalDemonLordWorldRaidActor(settled,staleRefresh);
  assert.deepEqual(retained.resources.inventoryItems.map(item=>item.instanceId),["persisted-salvage","new-battle-salvage"],
    "a stale cohort refresh cannot resurrect a consumed/removed stock snapshot or erase newly recovered gear");
  assert.equal(retained.resources.copper,375);
  assert.equal(retained.dungeonIntelligence["site-1"].perceivedThreat,58);
  assert.equal(retained.dungeonIntelligence["site-1"].deceptionAppliedDay,21);

  const nextRecord=makeLord({
    scheduler:{lastSimulatedGlobalTurn:21},
    resources:{
      gold:5,silver:25,copper:300,
      inventoryItems:[...retained.resources.inventoryItems,
        {instanceId:"newly-crafted-stock",catalogId:"f-bronze-long-sword",kind:"weapon",durability:1000,maxDurability:1000}],
      offerPool:[{id:"curated-item",count:1,weight:5}]
    },
    worldRaidState:{dungeonIntelligence:retained.dungeonIntelligence},
    simulationState:sourceRecord.simulationState
  });
  const advanced=mergeRivalDemonLordWorldRaidActor(retained,buildRivalDemonLordWorldRaidActor(nextRecord,23));
  assert.equal(advanced.lastSimulatedGlobalTurn,21);
  assert.ok(advanced.resources.inventoryItems.some(item=>item.instanceId==="newly-crafted-stock"),
    "a completed newer strategic turn can add freshly crafted gear to persistent stock");
  assert.equal(advanced.resources.copper,300);
  assert.equal(advanced.resources.offerPool[0].count,1);
  assert.equal(advanced.dungeonIntelligence["site-1"].perceivedThreat,58,
    "newer cohort hydration retains the existing world-owned deception modifier");
});

const applyRivalRoster = (sim, members) => applyRivalDemonLordRaidRosterToSimulation(sim, members, E);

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
  assert.deepEqual(uninitialized.members.map(member => member.id), [lord.id]);
  assert.equal(uninitialized.members[0].isDemonLord, true);
  assert.ok(uninitialized.nextDecisionDay >= 5);

  lord.scheduler.lastSimulatedGlobalTurn = 1;
  lord.vassals = [{
    id: "vassal-1", name: "Loyal Vassal", status: "loyal", hp: 120, maxHp: 120,
    level: 8, rank: "C", stackUnitId: "unit-living", stackGroupId: "unit-living"
  }];
  lord.armies.stacks.find(unit => unit.id === "unit-living").vassalIds = ["vassal-1"];
  lord.armies.stacks.find(unit => unit.id === "unit-living").vassalLeaderId = "vassal-1";
  lord.armies.stacks.push({
    id: "vassal-unit-vassal-1", name: "Vassal Proxy", status: "active", hp: 120, count: 1,
    vassal: true, isVassal: true, vassalId: "vassal-1"
  });
  const initialized = buildRivalDemonLordWorldRaidActor(lord, 4);
  assert.equal(initialized.status, "active");
  assert.deepEqual(initialized.members.map(member => member.id), [lord.id, "vassal-1", "unit-living"]);
  assert.equal(initialized.members[1]._raidMemberType, "vassal");
  assert.equal(initialized.members[2]._raidMemberType, "unit");
});

test("rival raid knowledge is reconstructed only from fresh, positive-confidence dungeon reports", () => {
  const simulationState = {
    meta: { turn: 50 },
    world: {
      intelligence: {
        demonLord: {
          reports: [
            { id: "report-fresh", targetType: "dungeon", targetId: "site-fresh", turn: 45, confidence: 85, staleAfterTurns: 10 },
            { id: "report-stale", targetType: "dungeon", targetId: "site-stale", turn: 10, confidence: 95, staleAfterTurns: 10 },
            { id: "report-zero", targetType: "dungeon", targetId: "site-zero", turn: 48, confidence: 0, staleAfterTurns: 10 },
            { id: "report-low", targetType: "dungeon", targetId: "site-low", turn: 48, confidence: 20, staleAfterTurns: 10 },
            { id: "report-no-dossier", targetType: "dungeon", targetId: "site-no-dossier", turn: 49, confidence: 90, staleAfterTurns: 10 }
          ],
          dossiers: {
            dungeons: {
              "site-fresh": { id: "site-fresh", confidence: 80, lastUpdatedTurn: 47, facts: [{ key: "dungeon_identity", value: "Fresh" }] },
              "site-stale": { id: "site-stale", confidence: 95, lastUpdatedTurn: 10, facts: [{ key: "dungeon_identity", value: "Stale" }] },
              "site-zero": { id: "site-zero", confidence: 80, lastUpdatedTurn: 48, facts: [{ key: "dungeon_identity", value: "Zero confidence report" }] },
              "site-low": { id: "site-low", confidence: 25, lastUpdatedTurn: 48, facts: [{ key: "dungeon_identity", value: "Low confidence report" }] }
            }
          }
        }
      }
    }
  };
  assert.deepEqual(freshRivalReportedDungeonIds(simulationState), ["site-fresh"]);
  const lord = makeLord({
    knownDungeonIds: ["stale-legacy-cache"],
    simulationState
  });
  assert.deepEqual(deriveRivalKnownDungeonIds(lord), ["site-fresh"]);
  assert.deepEqual(buildRivalDemonLordWorldRaidActor(lord, 12).knownDungeonIds, ["site-fresh"],
    "a persisted simulation report/dossier is authoritative over an old scheduler cache");
  const refreshed = mergeRivalDemonLordWorldRaidActor(
    { id: lord.id, nextDecisionDay: 20, knownDungeonIds: ["site-fresh"] },
    { id: lord.id, nextDecisionDay: 12, knownDungeonIds: [] }
  );
  assert.deepEqual(refreshed.knownDungeonIds, [],
    "an explicit empty report-derived refresh clears targets that are no longer fresh");
  assert.equal(refreshed.nextDecisionDay, 20, "scheduler decision cadence remains scheduler-owned");
});

test("returned rival Vassal intelligence and equipment stock persist across simulation turns", async () => {
  const lord = makeLord({
    resources: {
      gold: 100, silver: 25, copper: 900,
      inventoryItems: [{ instanceId: "stock-sword", catalogId: "f-bronze-long-sword", kind: "weapon", durability: 500, maxDurability: 1000, condition: "Damaged" }],
      offerPool: [{ id: "curated-offer", count: 3, weight: 5 }],
      weapons: [], armor: []
    },
    simulationState: {
      meta: { turn: 9, day: 3 },
      player: { id: "rival-demon-lord:T-17", level: 12, hp: 480, maxHp: 500, stamina: 90, maxStamina: 100, mana: 80, maxMana: 100, sp: 0, stats: {}, equipment: {}, injuries: [], skills: [], rank: "B", territoryCount: 1 },
      world: { intelligence: { demonLord: { reports: [], dossiers: { dungeons: {} } } } },
      inventory: { gold: 100, silver: 25, copper: 900, rations: 0, materials: {}, items: [], offerPool: [] },
      units: [],
      vassals: [],
      prisoners: [],
      prisonerHistory: [],
      dungeon: { floors: [{ id: "floor-1" }], rooms: [], conditions: [] }
    }
  });
  let levelChecks = 0;
  const progressionOrder = [];
  let turnEndResult = null;
  const engine = {
    load: state => JSON.parse(JSON.stringify(state)),
    prepareRivalDemonLordSimulationState: sim => {
      sim.world.isRivalDemonLordSimulation = true;
    },
    checkLevelRequirements: () => ({ canLevel: levelChecks++ < 2 }),
    levelUp: sim => { sim.player.level += 1; },
    advanceRivalDemonLordUnitEvolutions: () => {
      progressionOrder.push("creature-evolution");
      return { unitsEvolved: 1, groupsEvolved: 1, evolved: [{ rootId: "turn-stack" }] };
    },
    processDiplomacyTurn: () => {},
    tickIntelOperations: sim => {
      assert.deepEqual(sim.inventory.items.map(item => item.instanceId), ["stock-sword"],
        "the rival's canonical equipment stock must hydrate before each strategic turn");
      assert.deepEqual(sim.inventory.offerPool.map(item => item.id), ["curated-offer"],
        "the separate curated chest offer pool must hydrate independently from equipment stock");
      sim.inventory.items.push({
        instanceId: "newly-crafted-spear", catalogId: "f-bronze-spear", kind: "weapon",
        durability: 1000, maxDurability: 1000
      });
      sim.inventory.offerPool[0].count = 1;
      const intel = sim.world.intelligence.demonLord;
      intel.reports.push({
        id: "returned-vassal-report",
        targetType: "dungeon",
        targetId: "scouted-world-dungeon",
        turn: sim.meta.turn,
        confidence: 88,
        staleAfterTurns: 36
      });
      intel.dossiers.dungeons["scouted-world-dungeon"] = {
        id: "scouted-world-dungeon",
        confidence: 84,
        lastUpdatedTurn: sim.meta.turn,
        facts: [{ key: "dungeon_identity", value: "Scouted World Dungeon" }]
      };
      return { returned: 1 };
    },
    refreshRivalDemonLordUnitVeterancy: () => {
      progressionOrder.push("veterancy");
      return { refreshed: 0 };
    },
    save: sim => JSON.parse(JSON.stringify(sim))
  };
  const simulation = {
    async processDueCohorts(_index, _target, _io, strategy) {
      turnEndResult = await strategy.onLordTurnEnd(lord, { globalTurn: 10, day: 4 });
      return { processed: true };
    }
  };

  const result = await runRivalTurns({
    engine,
    simulation,
    index: { databaseId: "rival-test-db" },
    targetGlobalTurn: 10,
    seed: 1,
    io: { loadRecords: async () => [lord], saveRecords: async () => {} }
  });

  assert.equal(result.processed, true);
  assert.equal(turnEndResult.demonLordLevelsGained, 2,
    "the rival's saved Demon Lord XP is processed through standard level-up on its own turn");
  assert.equal(lord.level, 14);
  assert.equal(lord.simulationState.player.level, 14);
  assert.deepEqual(turnEndResult.evolutions, {
    unitsEvolved: 1, groupsEvolved: 1, evolved: [{ rootId: "turn-stack" }]
  });
  assert.deepEqual(progressionOrder, ["creature-evolution", "veterancy"],
    "creature form progression is processed before the existing Veterancy refresh");
  assert.deepEqual(lord.knownDungeonIds, ["scouted-world-dungeon"]);
  assert.deepEqual(lord.resources.inventoryItems.map(item => item.instanceId), ["stock-sword", "newly-crafted-spear"],
    "canonical rival gear stock must persist and retain item instance identity after the strategic turn");
  assert.equal(lord.resources.inventoryItems[0].condition, "Damaged");
  assert.deepEqual(lord.resources.offerPool, [{ id: "curated-offer", count: 1, weight: 5 }],
    "offer-pool consumption must persist without being merged into equipment stock");
  assert.equal(lord.resources.weapons, undefined);
  assert.equal(lord.resources.armor, undefined);
  assert.deepEqual(lord.simulationState.inventory.items.map(item => item.instanceId), ["stock-sword", "newly-crafted-spear"]);
  assert.deepEqual(lord.simulationState.inventory.offerPool, [{ id: "curated-offer", count: 1, weight: 5 }]);
  assert.ok(lord.simulationState.world.intelligence.demonLord.reports.some(
    report => report.id === "returned-vassal-report"
  ));
  assert.deepEqual(buildRivalDemonLordWorldRaidActor(lord, 5).knownDungeonIds, ["scouted-world-dungeon"]);

  lord.simulationState.meta.turn += 100;
  assert.deepEqual(buildRivalDemonLordWorldRaidActor(lord, 5).knownDungeonIds, [],
    "the scheduler projection removes the discovery after its report expires");
});

test("the player-controlled world march uses the same level-10 and Vassal roster rules", () => {
  const player = {
    id: "player", name: "Player Demon Lord", status: "active", level: 9,
    hp: 500, maxHp: 500, rank: "B", isDemonLord: true, isLeader: true
  };
  const vassals = Array.from({ length: 5 }, (_, index) => ({
    id: "player-vassal-" + index, name: "Player Vassal " + index,
    status: "loyal", hp: 100, maxHp: 100,
    stackUnitId: "player-stack-" + index, stackGroupId: "player-stack-" + index
  }));
  const units = [];
  for (let index = 0; index < 5; index++) {
    const vassalId = "player-vassal-" + index;
    units.push({
      id: "vassal-unit-" + vassalId, vassal: true, vassalId,
      status: "active", hp: 100, maxHp: 100, count: 1
    });
    units.push({
      id: "player-stack-" + index, status: "active", hp: 180, maxHp: 180, count: 2,
      vassalIds: [vassalId], vassalLeaderId: vassalId
    });
  }
  units.push({ id: "player-unassigned-guard", status: "active", hp: 500, maxHp: 500, count: 20 });
  const makeMarch = level => buildRivalDemonLordRaidMembers({
    id: "player", name: "Player Demon Lord", status: "active", level,
    hp: player.hp, maxHp: player.maxHp, rank: player.rank,
    creatureBaseData: { baseResources: { hp: 500 }, damage: 20, speed: 10, size: 1 }
  }, {
    units, vassals, marching: true,
    includeDemonLord: level >= 10,
    includeUnattachedUnits: false,
    leaderSource: { ...player, level }
  });

  const level9 = makeMarch(9);
  assert.equal(level9.length, 10);
  assert.equal(level9.some(member => member.id === "player"), false);
  assert.equal(level9.filter(member => member._raidMemberType === "vassal").length, 5);
  assert.equal(level9.filter(member => member.attachedVassalId).length, 5);
  assert.equal(level9.some(member => member.id === "player-unassigned-guard"), false);

  const level10 = makeMarch(10);
  assert.equal(level10.length, 11);
  assert.equal(level10.filter(member => member.id === "player").length, 1);
  assert.equal(level10.filter(member => member._raidMemberType === "vassal").length, 5);
  assert.equal(level10.filter(member => member.attachedVassalId).length, 5);
});

test("outgoing march rosters have no fixed five-Vassal cap", () => {
  const vassals = Array.from({ length: 8 }, (_, index) => ({
    id: "uncapped-vassal-" + index,
    status: "loyal",
    hp: 100,
    maxHp: 100,
    stackUnitId: "uncapped-stack-" + index,
    stackGroupId: "uncapped-stack-" + index
  }));
  const stacks = vassals.map((vassal, index) => ({
    id: "uncapped-stack-" + index,
    status: "active",
    hp: 100,
    maxHp: 100,
    count: 2,
    vassalIds: [vassal.id],
    vassalLeaderId: vassal.id
  }));
  const makeActor = level => buildRivalDemonLordWorldRaidActor(makeLord({
    level, vassals, armies: { stacks }, scheduler: { lastSimulatedGlobalTurn: 10 }
  }), 12);

  const level9 = makeActor(9);
  assert.equal(level9.members.length, 16);
  assert.equal(level9.members.filter(member => member._raidMemberType === "vassal").length, 8);
  assert.equal(level9.members.filter(member => member.attachedVassalId).length, 8);
  assert.equal(level9.members.some(member => member.id === "rival-demon-lord:T-17"), false);
  assert.equal(level9.members.some(member => member.isDemonLord), false);

  const level10 = makeActor(10);
  assert.equal(level10.members.length, 17);
  assert.equal(level10.members.filter(member => member._raidMemberType === "demon_lord").length, 1);
  assert.equal(level10.members.filter(member => member._raidMemberType === "vassal").length, 8);
  assert.equal(level10.members.filter(member => member.attachedVassalId).length, 8);
});

test("an attached regular stack requires its own Vassal in the same selected party", () => {
  const vassals = ["a", "b", "c"].map(id => ({
    id: "escort-vassal-" + id,
    status: "loyal",
    hp: 100,
    maxHp: 100,
    stackUnitId: "escort-stack-" + id
  }));
  const stacks = vassals.map(vassal => ({
    id: vassal.stackUnitId,
    status: "active",
    hp: 100,
    maxHp: 100,
    count: 1
  }));
  const lord = makeLord({
    id: "escort-lord",
    level: 10,
    vassals,
    armies: { stacks }
  });
  const roster = buildRivalDemonLordRaidMembers(lord, { marching: true });

  // The Lord and two Vassals are selected, but all three regular stacks are
  // requested. Only the two Vassals' own attached stacks remain.
  const selected = filterRivalDemonLordMarchPartyMembers(roster, [
    lord.id,
    "escort-vassal-a", "escort-vassal-b",
    "escort-stack-a", "escort-stack-b", "escort-stack-c"
  ]);
  assert.deepEqual(selected.map(member => member.id), [
    lord.id,
    "escort-vassal-a", "escort-stack-a",
    "escort-vassal-b", "escort-stack-b"
  ]);
  assert.equal(selected.filter(member => member._raidMemberType === "vassal").length, 2);
  assert.equal(selected.filter(member => member._raidMemberType === "unit").length, 2);
  assert.equal(selected.some(member => member.attachedVassalId === lord.id), false);

  // A Demon Lord cannot substitute for a Vassal escort.
  const lordOnlyEscort = filterRivalDemonLordMarchPartyMembers(roster, [
    lord.id, "escort-stack-a"
  ]);
  assert.deepEqual(lordOnlyEscort.map(member => member.id), [lord.id]);

  // A Vassal may march with its own stack, or without it.
  const vassalPair = filterRivalDemonLordMarchPartyMembers(roster, [
    "escort-vassal-a", "escort-stack-a"
  ]);
  assert.deepEqual(vassalPair.map(member => member.id), ["escort-vassal-a", "escort-stack-a"]);
  const vassalAlone = filterRivalDemonLordMarchPartyMembers(roster, ["escort-vassal-a"]);
  assert.deepEqual(vassalAlone.map(member => member.id), ["escort-vassal-a"]);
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
    currentExpeditionId: "expedition-55",
    raidPartyMemberIds: {
      "1": ["rival-demon-lord:T-17", "vassal-1", "stack-1"],
      "2": ["vassal-2", "stack-2"],
      "3": ["vassal-3", "stack-3"]
    }
  };
  const refreshed = mergeRivalDemonLordWorldRaidActor(existing, incoming);
  assert.equal(refreshed.nextDecisionDay, 27);
  assert.deepEqual(refreshed.knownDungeonIds, existing.knownDungeonIds);
  assert.equal(refreshed.currentExpeditionId, "expedition-55");
  assert.deepEqual(refreshed.raidPartyMemberIds, existing.raidPartyMemberIds);
  assert.notEqual(refreshed.raidPartyMemberIds, existing.raidPartyMemberIds);
  assert.equal(refreshed.members.length, 1);
  assert.equal(mergeRivalDemonLordWorldRaidActor(null, incoming).id, incoming.id);
});


test("five Vassals are an illustrative roster size; a level-9 Demon Lord stays home", () => {
  const vassals = Array.from({ length: 5 }, (_, index) => ({
    id: "vassal-" + (index + 1),
    name: "Vassal " + (index + 1),
    status: "loyal",
    hp: 100,
    maxHp: 100,
    level: 10,
    rank: "C",
    stackUnitId: "attached-stack-" + (index + 1),
    stackGroupId: "attached-stack-" + (index + 1)
  }));
  const stacks = [];
  for (let index = 0; index < 5; index++) {
    const id = "vassal-" + (index + 1);
    const stackId = "attached-stack-" + (index + 1);
    stacks.push({
      id: "vassal-unit-" + id, name: "Vassal proxy " + (index + 1),
      status: "active", hp: 100, maxHp: 100, count: 1, vassal: true, vassalId: id
    });
    stacks.push({
      id: stackId, name: "Attached monster stack " + (index + 1),
      status: "active", hp: 180, maxHp: 180, count: 3, stackGroupId: stackId,
      vassalIds: [id], vassalLeaderId: id
    });
  }
  stacks.push({
    id: "unassigned-home-guard", name: "Unassigned Home Guard",
    status: "active", hp: 500, maxHp: 500, count: 20
  });
  const lord = makeLord({
    level: 9,
    vassals,
    armies: { stacks },
    scheduler: { lastSimulatedGlobalTurn: 10 }
  });
  const actor = buildRivalDemonLordWorldRaidActor(lord, 12);
  assert.equal(actor.status, "active");
  assert.equal(actor.members.length, 10);
  assert.equal(actor.members.some(member => member.id === lord.id), false);
  assert.equal(actor.members.filter(member => member._raidMemberType === "vassal").length, 5);
  assert.equal(actor.members.filter(member => member.attachedVassalId).length, 5);
  assert.equal(actor.members.some(member => member.id.startsWith("vassal-unit-")), false);
  assert.equal(actor.members.some(member => member.id === "unassigned-home-guard"), false);
  assert.deepEqual(actor.members.map(member => member.id), [
    "vassal-1", "attached-stack-1",
    "vassal-2", "attached-stack-2",
    "vassal-3", "attached-stack-3",
    "vassal-4", "attached-stack-4",
    "vassal-5", "attached-stack-5"
  ]);
});

test("a level-10 Demon Lord joins the same five-Vassal march as exactly one additional member", () => {
  const vassals = Array.from({ length: 5 }, (_, index) => ({
    id: "vassal-" + (index + 1), status: "loyal", hp: 100, maxHp: 100,
    stackUnitId: "stack-" + (index + 1), stackGroupId: "stack-" + (index + 1)
  }));
  const units = vassals.map((vassal, index) => ({
    id: "stack-" + (index + 1), status: "active", hp: 100, maxHp: 100, count: 1,
    vassalIds: [vassal.id], vassalLeaderId: vassal.id
  }));
  const actor = buildRivalDemonLordWorldRaidActor(makeLord({
    level: 10, vassals, armies: { stacks: units }, scheduler: { lastSimulatedGlobalTurn: 10 }
  }), 12);
  assert.equal(actor.members.length, 11);
  assert.equal(actor.members.filter(member => member._raidMemberType === "demon_lord").length, 1);
  assert.equal(actor.members.filter(member => member._raidMemberType === "vassal").length, 5);
  assert.equal(actor.members.filter(member => member.attachedVassalId).length, 5);
});

test("a Vassal without an attached stack can march, but dead Vassals and their stacks cannot", () => {
  const lord = makeLord({
    level: 9,
    scheduler: { lastSimulatedGlobalTurn: 10 },
    vassals: [
      { id: "vassal-free", status: "loyal", hp: 90, maxHp: 90 },
      { id: "vassal-dead", status: "dead", hp: 0, maxHp: 90, stackUnitId: "dead-stack" },
      { id: "vassal-away", status: "loyal", hp: 90, maxHp: 90, intelMissionId: "intel-1", stackUnitId: "away-stack" }
    ],
    armies: { stacks: [
      { id: "dead-stack", status: "active", hp: 90, maxHp: 90, count: 1, vassalLeaderId: "vassal-dead" },
      { id: "away-stack", status: "active", hp: 90, maxHp: 90, count: 1, vassalLeaderId: "vassal-away" },
      { id: "ordinary-stack", status: "active", hp: 90, maxHp: 90, count: 1 }
    ] }
  });
  const actor = buildRivalDemonLordWorldRaidActor(lord, 12);
  assert.deepEqual(actor.members.map(member => member.id), ["vassal-free"]);
});

test("a Vassal contributes only its exact attached stack; shared references never duplicate a stack", () => {
  const lord = makeLord({
    level: 9,
    scheduler: { lastSimulatedGlobalTurn: 10 },
    vassals: [
      { id: "vassal-a", status: "loyal", hp: 100, stackUnitId: "shared-stack", stackGroupId: "group-a" },
      { id: "vassal-b", status: "loyal", hp: 100, stackUnitId: "shared-stack", stackGroupId: "group-a" }
    ],
    armies: { stacks: [
      { id: "shared-stack", status: "active", hp: 100, count: 2 },
      { id: "other-stack-same-group", status: "active", hp: 100, count: 2, stackGroupId: "group-a", vassalIds: ["vassal-a"] }
    ] }
  });
  const actor = buildRivalDemonLordWorldRaidActor(lord, 12);
  assert.equal(actor.members.filter(member => member._raidMemberType === "vassal").length, 2);
  assert.deepEqual(actor.members.filter(member => member._raidMemberType === "unit").map(member => member.id), ["shared-stack"]);
  assert.equal(actor.members.filter(member => member.attachedVassalId).length, 1);
});

test("home defenders keep the Demon Lord and local garrison while outgoing marches remain restricted", () => {
  const lord = makeLord({
    level: 4,
    vassals: [{ id: "vassal-home", status: "loyal", hp: 100, maxHp: 100 }],
    armies: { stacks: [
      { id: "vassal-unit-vassal-home", status: "active", hp: 100, maxHp: 100, count: 1, vassal: true, vassalId: "vassal-home" },
      { id: "ordinary-home-stack", status: "active", hp: 100, maxHp: 100, count: 2 }
    ] }
  });
  const marching = buildRivalDemonLordRaidMembers(lord, {
    marching: true, units: lord.armies.stacks, vassals: lord.vassals
  });
  const defenders = buildRivalDemonLordRaidMembers(lord, {
    marching: false, units: lord.armies.stacks, vassals: lord.vassals
  });
  assert.deepEqual(marching.map(member => member.id), ["vassal-home"]);
  assert.deepEqual(defenders.map(member => member.id), [lord.id, "vassal-home", "ordinary-home-stack"]);
});

test("home defense excludes only members physically listed on an active travelling expedition", () => {
  const lord = makeLord({
    level: 4,
    vassals: [
      { id: "home-vassal", status: "loyal", hp: 100, maxHp: 100, stackUnitId: "home-stack" },
      { id: "march-vassal", status: "loyal", hp: 100, maxHp: 100, stackUnitId: "march-stack" }
    ],
    armies: { stacks: [
      { id: "home-stack", status: "active", hp: 100, maxHp: 100, count: 2, vassalIds: ["home-vassal"], vassalLeaderId: "home-vassal" },
      { id: "march-stack", status: "active", hp: 100, maxHp: 100, count: 2, vassalIds: ["march-vassal"], vassalLeaderId: "march-vassal" },
      { id: "unattached-home-guard", status: "active", hp: 500, maxHp: 500, count: 10 }
    ] }
  });
  const fullHomeRoster = buildRivalDemonLordRaidMembers(lord, { marching: false });
  const travellingIds = [
    "march-vassal",
    "march-stack"
  ];
  const home = filterRivalDemonLordHomeDefenseMembers(fullHomeRoster, travellingIds);
  assert.deepEqual(home.map(member => member.id), [
    lord.id,
    "home-vassal",
    "home-stack",
    "unattached-home-guard"
  ]);

  // When the Lord is actually included in the expedition's member IDs, he is
  // removed from home defense. Merely creating a marching roster is not enough.
  const lordTravelled = filterRivalDemonLordHomeDefenseMembers(fullHomeRoster, [
    lord.id,
    ...travellingIds
  ]);
  assert.deepEqual(lordTravelled.map(member => member.id), [
    "home-vassal",
    "home-stack",
    "unattached-home-guard"
  ]);
});

test("returned rival expeditions do not remove the Lord or returned members from home defense", () => {
  const lordId = "rival-demon-lord:T-17";
  const travel = getActiveRivalDemonLordTravellingMemberIdsByLord({
    returnedLord: {
      kind: "rival_demon_lord", demonLordId: lordId, status: "arrived",
      missionStatus: "returned", memberIds: [lordId, "returned-vassal"]
    },
    returnedParty: {
      kind: "rival_demon_lord", demonLordId: lordId, status: "arrived",
      missionStatus: "returned", membersSnapshot: [{ id: "returned-stack" }]
    },
    activeMarch: {
      kind: "rival_demon_lord", demonLordId: lordId, status: "in_transit",
      missionStatus: "marching", memberIds: ["marching-vassal", "marching-stack"]
    },
    activeEncounter: {
      kind: "rival_demon_lord", demonLordId: lordId, status: "encounter",
      missionStatus: "engaged", membersSnapshot: [{ id: "encounter-vassal" }]
    }
  });
  assert.deepEqual([...travel.keys()], [lordId]);
  assert.deepEqual([...travel.get(lordId)].sort(), [
    "encounter-vassal", "marching-stack", "marching-vassal"
  ]);
  const lord = makeLord();
  const fullHomeRoster = buildRivalDemonLordRaidMembers(lord, { marching: false });
  const home = filterRivalDemonLordHomeDefenseMembers(fullHomeRoster, [...travel.get(lordId)]);
  assert.ok(home.some(member => member.id === lordId),
    "the Lord remains available to defend once the only expedition listing him has returned");
  const indexHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(indexHtml.includes("getActiveRivalDemonLordTravellingMemberIdsByLord(expeditions)"),
    "the live home-defense projection must use the returned-aware member extractor");
});

test("the live page wires separate marching/defender actors and forwards roster update roles", () => {
  const lordId = "rival-demon-lord:T-17";
  const marchingActor = { id: lordId, kind: "marching", members: [{ id: "march-vassal" }] };
  const defenderActor = { id: lordId, kind: "home-defender", members: [{ id: lordId }, { id: "home-garrison" }] };
  const calls = [];
  const adapters = buildRivalDemonLordRaidProfileSchedulerAdapters({
    getRivalDemonLordActor: id => id === lordId ? marchingActor : null,
    getRivalDemonLordDefenderActor: id => id === lordId ? defenderActor : null,
    onRivalRaidRosterUpdated: (...args) => calls.push(args)
  });

  assert.strictEqual(adapters.getRivalDemonLordActor(lordId), marchingActor);
  assert.strictEqual(adapters.getRivalDemonLordDefenderActor(lordId), defenderActor,
    "home defense must use the full defender projection rather than the marching projection");
  const updatedRoster = [{ id: lordId, hp: 410, status: "active" }];
  adapters.onRivalRaidRosterUpdated(lordId, updatedRoster, "defender");
  assert.deepEqual(calls, [[lordId, updatedRoster, "defender"]],
    "the attacker/defender role must survive the page adapter");

  const indexHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const workerJs = fs.readFileSync(path.join(__dirname, "..", "rival-worker.js"), "utf8");
  assert.ok(indexHtml.includes("...buildRivalDemonLordRaidProfileSchedulerAdapters(raidProfiles)"),
    "the live WorldRaidScheduler.processDay options must spread the tested adapters");
  assert.ok(!indexHtml.includes("getRivalDemonLordActor:id=>raidProfiles.getRivalDemonLordActor(id)"),
    "the live page must not leave the old marching-only adapter in place");
  const runnerCacheKey = indexHtml.split('"rival-runner.js?v=')[1]?.split('"')[0];
  const workerCacheKey = indexHtml.split('new Worker("rival-worker.js?v=')[1]?.split('"')[0];
  const workerRunnerCacheKey = workerJs.split("'rival-runner.js?v=")[1]?.split("'")[0];
  assert.ok(runnerCacheKey && workerCacheKey && workerRunnerCacheKey,
    "page and Worker script URLs must keep explicit cache versions");
  assert.equal(runnerCacheKey, workerRunnerCacheKey,
    "page and Worker must load the same rival-runner implementation");
  assert.equal(workerCacheKey, runnerCacheKey,
    "the page must refresh the Worker and shared runner together");
});

test("battle results update the Vassal record, its proxy unit, and its attached stack independently", () => {
  const sim = {
    player: { id: "rival-demon-lord:T-17", hp: 500, status: "active" },
    vassals: [{ id: "vassal-1", status: "loyal", hp: 100, maxHp: 100, level: 8 }],
    units: [
      { id: "vassal-unit-vassal-1", vassal: true, vassalId: "vassal-1", status: "active", hp: 100, maxHp: 100 },
      { id: "attached-stack-1", status: "active", hp: 300, maxHp: 300, count: 3 }
    ]
  };
  applyRivalRoster(sim, [
    { id: "rival-demon-lord:T-17", _raidMemberType: "demon_lord", hp: 450, maxHp: 500, status: "active" },
    { id: "vassal-1", vassalId: "vassal-1", _raidMemberType: "vassal", hp: 60, maxHp: 100, status: "loyal" },
    { id: "attached-stack-1", _raidMemberType: "unit", attachedVassalId: "vassal-1", hp: 210, maxHp: 300, count: 3, status: "active" }
  ]);
  assert.equal(sim.player.hp, 450);
  assert.equal(sim.vassals[0].hp, 60);
  assert.equal(sim.vassals[0].status, "loyal");
  assert.equal(sim.units.find(unit => unit.vassalId === "vassal-1").hp, 60);
  assert.equal(sim.units.find(unit => unit.vassalId === "vassal-1").status, "active");
  assert.equal(sim.units.find(unit => unit.id === "attached-stack-1").hp, 210);

  applyRivalRoster(sim, [
    { id: "rival-demon-lord:T-17", _raidMemberType: "demon_lord", hp: 450, maxHp: 500, status: "captured" }
  ]);
  assert.equal(sim.player.status, "captured", "a captured Demon Lord must not be restored as active on save");

  applyRivalRoster(sim, [
    { id: "vassal-1", vassalId: "vassal-1", _raidMemberType: "vassal", hp: 0, maxHp: 100, status: "defeated" },
    { id: "attached-stack-1", _raidMemberType: "unit", hp: 0, maxHp: 300, count: 0, status: "defeated" }
  ]);
  assert.equal(sim.vassals[0].status, "dead");
  assert.equal(sim.vassals[0].hp, 0);
  assert.equal(sim.units.find(unit => unit.vassalId === "vassal-1").status, "defeated");
  assert.equal(sim.units.find(unit => unit.id === "attached-stack-1").status, "defeated");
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
  assert.deepEqual(publishedActors[0].members.map(member => member.id), [lord.id]);
  assert.equal(Object.hasOwn(publishedActors[0], "simulationState"), false);
});

test("rival roster snapshots preserve each actual combatant's stats and mark transient ownership", () => {
  const lord = makeLord({
    vassals: [{
      id: "vassal-stat-owner", vassalId: "vassal-stat-owner", status: "loyal",
      hp: 100, maxHp: 100, level: 9, rank: "B", sp: 3,
      stats: { Body: "B" }, statRanks: { Body: "B" },
      statInvestment: { Body: 12 }, veterancyRecord: { stars: 2, xp: 50 }
    }],
    armies: { stacks: [{
      id: "stat-rich-stack", status: "active", unitKey: "slime", count: 2,
      hp: 180, maxHp: 200, unitMaxHp: 100, level: 21, rank: "C", overallRank: "C",
      xp: 110, totalXP: 310, sp: 4,
      stats: { Power: "A", Magic: "C" },
      statRanks: { Power: "A", Magic: "C" },
      statInvestment: { Power: 35, Magic: 8 },
      statProgress: { Power: 4 }, statPoints: { Power: 35 },
      allocatedStats: { Power: 35 }, attributes: { Magic: 8 },
      baseStats: { Power: 24, Magic: 15 },
      baseDamage: 31, baseSpellDamage: 17, defense: 22,
      physicalResistance: 0.2, magicalResistance: 0.35,
      equipment: { weapon: { kind: "weapon", weaponType: "Sword", rating: 360 } },
      skills: ["catalogued-skill"], activeSkills: [{ actionType: "physical", damageMultiplier: 1.5 }],
      veterancyRecord: { stars: 4, xp: 240, career: { kills: 8 } }
    }] }
  });
  const roster = buildRivalDemonLordRaidMembers(lord, { marching: false });
  const stack = roster.find(member => member.id === "stat-rich-stack");
  const vassal = roster.find(member => member.id === "vassal-stat-owner");

  assert.equal(stack.ownerDemonLordId, lord.id);
  assert.equal(vassal.ownerDemonLordId, lord.id);
  assert.equal(stack.deferCreatureEvolution, true);
  assert.equal(vassal.deferCreatureEvolution, undefined,
    "Vassal character progression remains in its normal progression path");
  assert.equal(lord.armies.stacks[0].deferCreatureEvolution, undefined,
    "the evolution deferral flag is transient battle context, not saved unit state");
  assert.deepEqual(stack.statRanks, { Power: "A", Magic: "C" });
  assert.deepEqual(stack.statInvestment, { Power: 35, Magic: 8 });
  assert.deepEqual(stack.statProgress, { Power: 4 });
  assert.deepEqual(stack.baseStats, { Power: 24, Magic: 15 });
  assert.deepEqual(stack.equipment, { weapon: { kind: "weapon", weaponType: "Sword", rating: 360 } });
  assert.deepEqual(stack.veterancyRecord, { stars: 4, xp: 240, career: { kills: 8 } });
});

test("rival battle write-back uses the canonical progression copier for units, Vassals and proxies", () => {
  const lordId = "rival-demon-lord:T-17";
  const originalUnit = {
    id: "catalogue-stack", unitKey: "slime", status: "active", hp: 100, maxHp: 120,
    count: 1, unitMaxHp: 120, level: 29, rank: "C", overallRank: "C",
    xp: 80, totalXP: 280, xpNext: 500, sp: 2,
    stats: { Power: "A" }, statRanks: { Power: "A" },
    statInvestment: { Power: 25 }, statProgress: { Power: 5 },
    statPoints: { Power: 25 }, allocatedStats: { Power: 25 },
    attributes: { Power: 25 }, baseStats: { Power: 22 },
    baseDamage: 27, baseSpellDamage: 11, defense: 19,
    physicalResistance: 0.2, magicalResistance: 0.3,
    equipment: { weapon: { kind: "weapon", rating: 420 } },
    skills: ["old-skill"], activeSkills: [{ id: "old-active" }],
    veterancyRecord: { stars: 3, xp: 150, career: { kills: 4 } }
  };
  const originalVassal = {
    id: "vassal-persist", status: "loyal", hp: 100, maxHp: 100,
    level: 8, xp: 25, totalXP: 125, sp: 1, rank: "C",
    stats: { Body: "B" }, statRanks: { Body: "B" },
    statInvestment: { Body: 15 }, statProgress: { Body: 3 },
    veterancyRecord: { stars: 2, xp: 80, career: { kills: 3 } }
  };
  const sim = {
    player: { id: lordId, status: "active", hp: 400, maxHp: 500 },
    units: [
      { ...originalUnit, statRanks: { ...originalUnit.statRanks } },
      { id: "vassal-unit-vassal-persist", vassal: true, vassalId: "vassal-persist",
        status: "active", hp: 100, maxHp: 100 },
      { id: "vassal-stack-persist", status: "active", hp: 100, maxHp: 100, count: 1 }
    ],
    vassals: [{ ...originalVassal }]
  };
  const unitResult = {
    ...originalUnit,
    unitKey: "slime_evo1", status: "active", hp: 92, maxHp: 140,
    level: 30, rank: "B", overallRank: "B",
    xp: 12, totalXP: 312, xpNext: 900, sp: 5,
    stats: { Power: "S" }, statRanks: { Power: "S" },
    statInvestment: { Power: 31 }, statProgress: { Power: 6 },
    statPoints: { Power: 31 }, allocatedStats: { Power: 31 },
    attributes: { Power: 31 }, baseStats: { Power: 31 },
    baseDamage: 44, baseSpellDamage: 16, defense: 28,
    skills: ["evolved-skill"], activeSkills: [{ id: "evolved-active" }],
    veterancyRecord: { stars: 4, xp: 260, career: { kills: 7 } },
    evolution: 1, evolutionHistory: [{ from: "slime", to: "slime_evo1", stage: 1, level: 30 }]
  };
  const vassalResult = {
    ...originalVassal, hp: 76, level: 9, xp: 55, totalXP: 155, sp: 3, rank: "B",
    stats: { Body: "A" }, statRanks: { Body: "A" },
    statInvestment: { Body: 25 }, statProgress: { Body: 4 },
    veterancyRecord: { stars: 3, xp: 130, career: { kills: 6 } }
  };
  applyRivalRoster(sim, [
    { id: lordId, _raidMemberType: "demon_lord", status: "active", hp: 380, maxHp: 500 },
    unitResult,
    { ...vassalResult, vassalId: "vassal-persist", _raidMemberType: "vassal" },
    { id: "vassal-stack-persist", _raidMemberType: "unit", hp: 75, maxHp: 100, count: 1 }
  ]);

  const unit = sim.units.find(member => member.id === "catalogue-stack");
  const vassal = sim.vassals[0];
  const proxy = sim.units.find(member => member.vassalId === "vassal-persist");
  assert.equal(unit.unitKey, "slime_evo1",
    "unitKey retains the current evolved catalogue identity, not a duplicate stat set");
  assert.equal(unit.level, 30);
  assert.equal(unit.xp, 12);
  assert.equal(unit.totalXP, 312);
  assert.equal(unit.sp, 5);
  assert.deepEqual(unit.statRanks, { Power: "S" });
  assert.deepEqual(unit.statInvestment, { Power: 31 });
  assert.deepEqual(unit.statProgress, { Power: 6 });
  assert.deepEqual(unit.baseStats, { Power: 31 });
  assert.equal(unit.baseDamage, 44);
  assert.equal(unit.defense, 28);
  assert.deepEqual(unit.equipment, { weapon: { kind: "weapon", rating: 420 } });
  assert.deepEqual(unit.veterancyRecord, { stars: 4, xp: 260, career: { kills: 7 } });
  assert.equal(unit.ownerDemonLordId, undefined);
  assert.equal(unit.deferCreatureEvolution, undefined);

  assert.equal(vassal.level, 9);
  assert.equal(vassal.xp, 55);
  assert.equal(vassal.sp, 3);
  assert.deepEqual(vassal.statRanks, { Body: "A" });
  assert.deepEqual(vassal.statInvestment, { Body: 25 });
  assert.deepEqual(vassal.veterancyRecord, { stars: 3, xp: 130, career: { kills: 6 } });
  assert.equal(proxy.level, vassal.level);
  assert.deepEqual(proxy.statRanks, vassal.statRanks);
  assert.deepEqual(proxy.veterancyRecord, vassal.veterancyRecord);
  assert.equal(proxy.hp, vassal.hp);
});

test("rival roster snapshots preserve each actual combatant's stats and mark transient ownership", () => {
  const lord = makeLord({
    vassals: [{
      id: "vassal-stat-owner", vassalId: "vassal-stat-owner", status: "loyal",
      hp: 100, maxHp: 100, level: 9, rank: "B", sp: 3,
      stats: { Body: "B" }, statRanks: { Body: "B" },
      statInvestment: { Body: 12 }, veterancyRecord: { stars: 2, xp: 50 }
    }],
    armies: { stacks: [{
      id: "stat-rich-stack", status: "active", unitKey: "slime", count: 2,
      hp: 180, maxHp: 200, unitMaxHp: 100, level: 21, rank: "C", overallRank: "C",
      xp: 110, totalXP: 310, sp: 4,
      stats: { Power: "A", Magic: "C" },
      statRanks: { Power: "A", Magic: "C" },
      statInvestment: { Power: 35, Magic: 8 },
      statProgress: { Power: 4 }, statPoints: { Power: 35 },
      allocatedStats: { Power: 35 }, attributes: { Magic: 8 },
      baseStats: { Power: 24, Magic: 15 },
      baseDamage: 31, baseSpellDamage: 17, defense: 22,
      physicalResistance: 0.2, magicalResistance: 0.35,
      equipment: { weapon: { kind: "weapon", weaponType: "Sword", rating: 360 } },
      skills: ["catalogued-skill"], activeSkills: [{ actionType: "physical", damageMultiplier: 1.5 }],
      veterancyRecord: { stars: 4, xp: 240, career: { kills: 8 } }
    }] }
  });
  const roster = buildRivalDemonLordRaidMembers(lord, { marching: false });
  const stack = roster.find(member => member.id === "stat-rich-stack");
  const vassal = roster.find(member => member.id === "vassal-stat-owner");

  assert.equal(stack.ownerDemonLordId, lord.id);
  assert.equal(vassal.ownerDemonLordId, lord.id);
  assert.equal(stack.deferCreatureEvolution, true);
  assert.equal(vassal.deferCreatureEvolution, undefined,
    "Vassal character progression remains in its normal progression path");
  assert.equal(lord.armies.stacks[0].deferCreatureEvolution, undefined,
    "the evolution deferral flag is transient battle context, not saved unit state");
  assert.deepEqual(stack.statRanks, { Power: "A", Magic: "C" });
  assert.deepEqual(stack.statInvestment, { Power: 35, Magic: 8 });
  assert.deepEqual(stack.statProgress, { Power: 4 });
  assert.deepEqual(stack.baseStats, { Power: 24, Magic: 15 });
  assert.deepEqual(stack.equipment, { weapon: { kind: "weapon", weaponType: "Sword", rating: 360 } });
  assert.deepEqual(stack.veterancyRecord, { stars: 4, xp: 240, career: { kills: 8 } });
});

test("rival battle write-back uses the canonical progression copier for units, Vassals and proxies", () => {
  const lordId = "rival-demon-lord:T-17";
  const originalUnit = {
    id: "catalogue-stack", unitKey: "slime", status: "active", hp: 100, maxHp: 120,
    count: 1, unitMaxHp: 120, level: 29, rank: "C", overallRank: "C",
    xp: 80, totalXP: 280, xpNext: 500, sp: 2,
    stats: { Power: "A" }, statRanks: { Power: "A" },
    statInvestment: { Power: 25 }, statProgress: { Power: 5 },
    statPoints: { Power: 25 }, allocatedStats: { Power: 25 },
    attributes: { Power: 25 }, baseStats: { Power: 22 },
    baseDamage: 27, baseSpellDamage: 11, defense: 19,
    physicalResistance: 0.2, magicalResistance: 0.3,
    equipment: { weapon: { kind: "weapon", rating: 420 } },
    skills: ["old-skill"], activeSkills: [{ id: "old-active" }],
    veterancyRecord: { stars: 3, xp: 150, career: { kills: 4 } }
  };
  const originalVassal = {
    id: "vassal-persist", status: "loyal", hp: 100, maxHp: 100,
    level: 8, xp: 25, totalXP: 125, sp: 1, rank: "C",
    stats: { Body: "B" }, statRanks: { Body: "B" },
    statInvestment: { Body: 15 }, statProgress: { Body: 3 },
    veterancyRecord: { stars: 2, xp: 80, career: { kills: 3 } }
  };
  const sim = {
    player: { id: lordId, status: "active", hp: 400, maxHp: 500 },
    units: [
      { ...originalUnit, statRanks: { ...originalUnit.statRanks } },
      { id: "vassal-unit-vassal-persist", vassal: true, vassalId: "vassal-persist",
        status: "active", hp: 100, maxHp: 100 },
      { id: "vassal-stack-persist", status: "active", hp: 100, maxHp: 100, count: 1 }
    ],
    vassals: [{ ...originalVassal }]
  };
  const unitResult = {
    ...originalUnit,
    unitKey: "slime_evo1", status: "active", hp: 92, maxHp: 140,
    level: 30, rank: "B", overallRank: "B",
    xp: 12, totalXP: 312, xpNext: 900, sp: 5,
    stats: { Power: "S" }, statRanks: { Power: "S" },
    statInvestment: { Power: 31 }, statProgress: { Power: 6 },
    statPoints: { Power: 31 }, allocatedStats: { Power: 31 },
    attributes: { Power: 31 }, baseStats: { Power: 31 },
    baseDamage: 44, baseSpellDamage: 16, defense: 28,
    skills: ["evolved-skill"], activeSkills: [{ id: "evolved-active" }],
    veterancyRecord: { stars: 4, xp: 260, career: { kills: 7 } },
    evolution: 1, evolutionHistory: [{ from: "slime", to: "slime_evo1", stage: 1, level: 30 }]
  };
  const vassalResult = {
    ...originalVassal, hp: 76, level: 9, xp: 55, totalXP: 155, sp: 3, rank: "B",
    stats: { Body: "A" }, statRanks: { Body: "A" },
    statInvestment: { Body: 25 }, statProgress: { Body: 4 },
    veterancyRecord: { stars: 3, xp: 130, career: { kills: 6 } }
  };
  applyRivalRoster(sim, [
    { id: lordId, _raidMemberType: "demon_lord", status: "active", hp: 380, maxHp: 500 },
    unitResult,
    { ...vassalResult, vassalId: "vassal-persist", _raidMemberType: "vassal" },
    { id: "vassal-stack-persist", _raidMemberType: "unit", hp: 75, maxHp: 100, count: 1 }
  ]);

  const unit = sim.units.find(member => member.id === "catalogue-stack");
  const vassal = sim.vassals[0];
  const proxy = sim.units.find(member => member.vassalId === "vassal-persist");
  assert.equal(unit.unitKey, "slime_evo1",
    "unitKey retains the current evolved catalogue identity, not a duplicate stat set");
  assert.equal(unit.level, 30);
  assert.equal(unit.xp, 12);
  assert.equal(unit.totalXP, 312);
  assert.equal(unit.sp, 5);
  assert.deepEqual(unit.statRanks, { Power: "S" });
  assert.deepEqual(unit.statInvestment, { Power: 31 });
  assert.deepEqual(unit.statProgress, { Power: 6 });
  assert.deepEqual(unit.baseStats, { Power: 31 });
  assert.equal(unit.baseDamage, 44);
  assert.equal(unit.defense, 28);
  assert.deepEqual(unit.equipment, { weapon: { kind: "weapon", rating: 420 } });
  assert.deepEqual(unit.veterancyRecord, { stars: 4, xp: 260, career: { kills: 7 } });
  assert.equal(unit.ownerDemonLordId, undefined);
  assert.equal(unit.deferCreatureEvolution, undefined);

  assert.equal(vassal.level, 9);
  assert.equal(vassal.xp, 55);
  assert.equal(vassal.sp, 3);
  assert.deepEqual(vassal.statRanks, { Body: "A" });
  assert.deepEqual(vassal.statInvestment, { Body: 25 });
  assert.deepEqual(vassal.veterancyRecord, { stars: 3, xp: 130, career: { kills: 6 } });
  assert.equal(proxy.level, vassal.level);
  assert.deepEqual(proxy.statRanks, vassal.statRanks);
  assert.deepEqual(proxy.veterancyRecord, vassal.veterancyRecord);
  assert.equal(proxy.hp, vassal.hp);
});


test("rival world roster assigns each troop and Vassal to its territory group and preserves group dungeon plans",()=>{
  const layoutA={floors:[{id:"floor-1",width:10,height:10}],rooms:[{id:"main-room",template:"barracks",x:1,y:1}],conditions:[]};
  const layoutB={floors:[{id:"floor-1",width:10,height:10}],rooms:[{id:"satellite-trap",template:"trap_corridor_horizontal",x:2,y:2}],conditions:[]};
  const lord=makeLord({
    homeTerritoryId:"A",territoryIds:["A","B","C"],territoryCount:3,
    territoryGroups:[
      {id:"main",territoryIds:["A"],vassalIds:["v-main"],overseerVassalId:"v-main",dungeonLayouts:{A:layoutA}},
      {id:"east",territoryIds:["B","C"],vassalIds:["v-east"],overseerVassalId:"v-east",dungeonLayouts:{B:layoutB}}
    ],
    vassals:[
      {id:"v-main",status:"loyal",hp:100,maxHp:100,stationTerritoryId:"A",territoryGroupId:"main"},
      {id:"v-east",status:"loyal",hp:100,maxHp:100,stationTerritoryId:"B",territoryGroupId:"east",isTerritoryOverseer:true}
    ],
    armies:{stacks:[
      {id:"troop-main",status:"active",hp:50,maxHp:50,count:2,territoryId:"A",territoryGroupId:"main"},
      {id:"troop-east-b",status:"active",hp:60,maxHp:60,count:3,territoryId:"B",territoryGroupId:"east"},
      {id:"troop-east-c",status:"active",hp:70,maxHp:70,count:4,territoryId:"C",territoryGroupId:"east"}
    ]}
  });
  const members=buildRivalDemonLordRaidMembers(lord,{marching:false});
  const byId=Object.fromEntries(members.map(member=>[member.id,member]));
  assert.equal(byId[lord.id].territoryGroupId,"main");
  assert.equal(byId["v-main"].territoryGroupId,"main");
  assert.equal(byId["v-east"].territoryGroupId,"east");
  assert.equal(byId["troop-main"].territoryGroupId,"main");
  assert.equal(byId["troop-east-b"].territoryGroupId,"east");
  assert.equal(byId["troop-east-c"].territoryGroupId,"east");
  const actor=buildRivalDemonLordWorldRaidActor(lord,9);
  assert.deepEqual(actor.territoryGroups.find(group=>group.id==="east").dungeonLayouts.B,layoutB);
  assert.equal(actor.territoryGroups.find(group=>group.id==="east").overseerVassalId,"v-east");
});


test("rival cohort loading hydrates world-owned territory groups, Vassals and troops over a stale simulation save",async()=>{
  const lord=makeLord({
    id:"rival-world-state-sync",homeTerritoryId:"A",territoryIds:["A"],territoryCount:1,
    territoryGroups:[{id:"main",territoryIds:["A"],vassalIds:["v-main"]}],
    vassals:[{id:"v-main",status:"loyal",hp:100,maxHp:100,stationTerritoryId:"A"}],
    armies:{stacks:[]}
  });
  const stale=E.createRivalDemonLordState(lord,{country:"Chaos",countryId:"chaos",lat:0,lng:0});
  stale.player.territoryGroups=[{id:"main",territoryIds:["A"],vassalIds:[]}];
  stale.units=[];
  stale.vassals=[];
  lord.simulationState=E.save(stale);
  const worldOwnedState={
    territoryIds:["A","B"],territoryCount:2,
    hp:280,maxHp:480,
    territoryGroups:[
      {id:"main",territoryIds:["A"],vassalIds:["v-main"],dungeonLayouts:{}},
      {id:"east",territoryIds:["B"],vassalIds:["v-east"],overseerVassalId:"v-east",
        dungeonLayouts:{B:{floors:[{id:"floor-1"}],rooms:[{id:"satellite-room",template:"barracks"}],conditions:[]}}}
    ],
    vassals:[
      {id:"v-main",status:"loyal",hp:100,maxHp:100,stationTerritoryId:"A",territoryGroupId:"main"},
      {id:"v-east",status:"loyal",hp:80,maxHp:100,stationTerritoryId:"B",territoryGroupId:"east",isTerritoryOverseer:true}
    ],
    armies:{stacks:[{id:"inherited-east-troop",status:"active",hp:40,maxHp:50,count:3,territoryId:"B",territoryGroupId:"east"}]}
  };
  let observed=null;
  const engineProxy={...E,getRivalDemonLordAvailableActions:(sim)=>{
    observed={
      territoryIds:[...sim.player.territoryIds],
      groups:sim.player.territoryGroups.map(group=>group.id),
      vassals:sim.vassals.map(vassal=>vassal.id),
      units:sim.units.map(unit=>unit.id),
      overseer:sim.player.territoryGroups.find(group=>group.id==="east")?.overseerVassalId,
      layout:sim.player.territoryGroups.find(group=>group.id==="east")?.dungeonLayouts?.B?.rooms?.[0]?.id,
      hp:sim.player.hp,maxHp:sim.player.maxHp
    };
    return [];
  }};
  await runRivalTurns({
    engine:engineProxy,
    simulation:{async processDueCohorts(_index,_target,io,strategy){
      const [loaded]=await io.loadRecords([lord.id]);
      await strategy.getAvailableActions(loaded,{day:1,globalTurn:1,remainingAP:10,maximumAP:100});
      return {processed:true};
    }},
    index:{databaseId:"rival-group-state-sync"},targetGlobalTurn:1,seed:1,
    io:{loadRecords:async()=>[lord],saveRecords:async()=>{}},
    warContext:{[lord.id]:{worldOwnedState}}
  });
  assert.deepEqual(observed.territoryIds,["A","B"]);
  assert.deepEqual(observed.groups,["main","east"]);
  assert.deepEqual(observed.vassals,["v-main","v-east"]);
  assert.deepEqual(observed.units,["inherited-east-troop"]);
  assert.equal(observed.overseer,"v-east");
  assert.equal(observed.layout,"satellite-room");
  assert.equal(observed.hp,280);
  assert.equal(observed.maxHp,480);
});


test("rival actor-cache eviction writes equipment, resources, and deception intelligence to the canonical record",()=>{
  assert.match(gameShellHtml,/record\.equipment=JSON\.parse\(JSON\.stringify\(actor\.equipment\)\)/);
  assert.match(gameShellHtml,/record\.resources=\{/);
  assert.match(gameShellHtml,/inventoryItems:JSON\.parse\(JSON\.stringify\(actor\.resources\.inventoryItems\|\|\[\]\)\)/);
  assert.match(gameShellHtml,/offerPool:JSON\.parse\(JSON\.stringify\(actor\.resources\.offerPool\|\|\[\]\)\)/);
  assert.match(gameShellHtml,/dungeonIntelligence:JSON\.parse\(JSON\.stringify\(actor\.dungeonIntelligence\)\)/);
  assert.match(gameShellHtml,/record\.scheduler\.lastSimulatedGlobalTurn=Math\.max/);
});

test("rival world-raid actor snapshots preserve daily battle and deployment markers across refresh", () => {
  const lord = makeLord({
    lastWorldBattleDay: 41,
    deployedWorldDays: [38, 39, 40, 41]
  });
  const actor = buildRivalDemonLordWorldRaidActor(lord, 42);
  assert.equal(actor.lastWorldBattleDay, 41);
  assert.deepEqual(actor.deployedWorldDays, [38, 39, 40, 41]);
});
