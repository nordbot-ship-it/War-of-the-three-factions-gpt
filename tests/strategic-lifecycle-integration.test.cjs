const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

global.window = {};
require("../items.js");
window.GameSkillCatalogue = {
  classes: Object.fromEntries(["F", "E", "D", "C", "B", "A", "S"].map(rank => [rank, {
    classId: "strategic-lifecycle-" + rank,
    className: "Strategic Lifecycle " + rank,
    rank,
    category: "Physical Fighter"
  }]))
};
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;
const Simulation = require("../demon-lord-simulation.js");
const {
  runRivalTurns,
  buildRivalDemonLordWorldRaidActor,
  mergeRivalDemonLordWorldRaidActor,
  applyRivalDemonLordRaidRosterToSimulation
} = require("../rival-runner.js");
const Scheduler = require("../world-raid-scheduler.js");
const Expeditions = require("../world-expeditions.js");

class FileBackedIndexedDB {
  constructor(directory) {
    this.directory = directory;
  }
  open(name) {
    const request = {};
    setImmediate(() => {
      request.result = new FileBackedDatabase(path.join(this.directory, String(name) + ".json"));
      if (typeof request.onsuccess === "function") request.onsuccess();
    });
    return request;
  }
}

class FileBackedDatabase {
  constructor(filename) {
    this.filename = filename;
  }
  transaction(storeName, mode) {
    assert.equal(storeName, "saveRecords");
    const operations = [];
    let scheduled = false;
    const transaction = { oncomplete: null, onerror: null, onabort: null, error: null };
    const schedule = () => {
      if (scheduled) return;
      scheduled = true;
      setImmediate(async () => {
        try {
          let data = {};
          try {
            data = require("node:v8").deserialize(await fs.promises.readFile(this.filename));
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
          for (const operation of operations) {
            if (operation.type === "get") {
              operation.request.result = data[operation.key];
              if (typeof operation.request.onsuccess === "function") operation.request.onsuccess();
            } else {
              if (mode !== "readwrite") throw new Error("A readonly IndexedDB transaction cannot write.");
              data[operation.value.id] = operation.value;
            }
          }
          if (mode === "readwrite") {
            await fs.promises.mkdir(path.dirname(this.filename), { recursive: true });
            await fs.promises.writeFile(this.filename, require("node:v8").serialize(data));
          }
          if (typeof transaction.oncomplete === "function") transaction.oncomplete();
        } catch (error) {
          transaction.error = error;
          if (typeof transaction.onerror === "function") transaction.onerror();
          else if (typeof transaction.onabort === "function") transaction.onabort();
        }
      });
    };
    transaction.objectStore = name => {
      assert.equal(name, "saveRecords");
      return {
        get: key => {
          const request = { result: undefined, onsuccess: null, onerror: null };
          operations.push({ type: "get", key: String(key), request });
          schedule();
          return request;
        },
        put: value => {
          operations.push({ type: "put", value });
          schedule();
          return { result: value?.id };
        }
      };
    };
    return transaction;
  }
}

function makeTiles() {
  return [
    { id: "A", neighbors: ["B"], terrain: "plains" },
    { id: "B", neighbors: ["A", "C"], terrain: "plains" },
    { id: "C", neighbors: ["B"], terrain: "plains" }
  ];
}

function makeWorld(site) {
  return {
    seed: 7341,
    owners: { A: "chaos", B: "neutral", C: "order" },
    tileSets: { A: "castle", B: "town", C: "castle" },
    countries: {
      territoryCountry: { A: "chaos-country", B: "neutral-country", C: "order-country" },
      countries: [
        { id: "chaos-country", name: "Chaos", territoryIds: ["A"], neighborIds: ["neutral-country"], capitalId: "A" },
        { id: "neutral-country", name: "Neutral", territoryIds: ["B"], neighborIds: ["chaos-country", "order-country"], capitalId: "B" },
        { id: "order-country", name: "Order", territoryIds: ["C"], neighborIds: ["neutral-country"], capitalId: "C" }
      ]
    },
    dungeonSites: site ? [{ ...site }] : [],
    expeditions: { lastProcessedDay: 1, parties: {}, events: [], encounters: [], notices: [] }
  };
}

function makeEngineState() {
  const state = E.createInitialState({
    id: "strategic-lifecycle-world",
    country: "Chaos",
    countryId: "chaos-country",
    lat: 0,
    lng: 0
  });
  E.initializeAdventurerWorld(state, [
    { id: "chaos-country", name: "Chaos", origin: "Old English", factionAlignment: "chaos", startingAdventurerPopulation: 20000 },
    { id: "neutral-country", name: "Neutral", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 20000 },
    { id: "order-country", name: "Order", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 20000 }
  ]);
  return state;
}

function makeEstablishedVassalAndStack() {
  const vassalId = "rival-field-vassal";
  const stackId = "rival-field-vassal-stack";
  const vassal = {
    id: vassalId,
    name: "Rival Field Scout",
    race: "Human",
    status: "loyal",
    level: 10,
    xp: 0,
    totalXP: 0,
    sp: 0,
    rank: "C",
    overallRank: "C",
    hp: 1200,
    maxHp: 1200,
    damage: 500,
    speed: 25,
    size: 1,
    role: "melee",
    stats: { Body: "C", Power: "C", Magic: "C", Mana: "C", Knowledge: "D" },
    statRanks: { Body: "C", Power: "C", Magic: "C", Mana: "C", Knowledge: "D" },
    statInvestment: { Body: 0, Magic: 0, Knowledge: 0, Creation: 0, Alchemy: 0 },
    statProgress: {},
    equipment: { weapon: { kind: "weapon", name: "Bronze Sword", durability: 100 } },
    baseCombatProfile: { hp: 1200, damage: 500, speed: 25, range: 1, rank: "C", role: "melee" },
    stackUnitId: stackId,
    stackGroupId: stackId,
    leadsStack: true
  };
  const stack = {
    id: stackId,
    name: "Rival Scout Slimes",
    unitKey: "slime",
    species: "slime",
    race: "slime",
    raceFamily: "slime",
    status: "active",
    count: 5,
    size: 1,
    totalSize: 5,
    hp: 5000,
    maxHp: 5000,
    unitMaxHp: 1000,
    level: 1,
    xp: 0,
    totalXP: 0,
    sp: 0,
    baseXP: 10,
    damage: 500,
    speed: 15,
    range: 1,
    rank: "C",
    overallRank: "C",
    role: "melee",
    stackRootId: stackId,
    stackGroupId: stackId,
    stackLeader: true,
    vassalLeaderId: vassalId,
    vassalIds: [vassalId],
    statRanks: { Body: "C", Power: "C", Magic: "E", Mana: "E", Knowledge: "E" },
    stats: { Body: "C", Power: "C", Magic: "E", Mana: "E", Knowledge: "E" },
    statInvestment: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    statProgress: {}
  };
  return { vassal, stack };
}

function snapshotProgress(member) {
  const record = member?.veterancyRecord || {};
  return {
    xp: Number(member?.totalXP) || Number(member?.xp) || 0,
    level: Number(member?.level) || 1,
    sp: Number(member?.sp) || 0,
    statInvestment: { ...(member?.statInvestment || {}) },
    veterancyXP: Number(record.xp ?? member?.veterancyXP) || 0,
    veterancyStars: Number(record.stars ?? member?.veterancyStars) || 0,
    veterancySPAwardedTotal: Number(record.veterancySPAwardedTotal) || 0,
    kills: Number(record.career?.kills) || 0
  };
}

let databaseDirectory = null;
let workerDatabase = null;
let databaseId = "strategic-lifecycle-integration-db";

test("generated rival completes intelligence, autonomous expedition, real battle progression, database reload, and next cohort turn", async () => {
  databaseDirectory = await fs.promises.mkdtemp(path.join(os.tmpdir(), "wotf-lifecycle-idb-"));
  global.indexedDB = new FileBackedIndexedDB(databaseDirectory);
  const workerScope = { postMessage: () => {}, indexedDB: global.indexedDB, DemonLordSimulation: Simulation };
  global.self = workerScope;
  workerDatabase = require("../rival-worker.js");
  const db = await workerDatabase.openDatabase();
  const adapter = workerDatabase.databaseAdapter(db, databaseId);

  const seed = 7341;
  const generated = await Simulation.generateCohorts({
    territoryIds: ["A"],
    seed,
    databaseId,
    batchSize: 1,
    day: 1,
    globalTurn: 1,
    creatureDefinitions: E.catalogs.characterTemplates,
    originByTerritory: { A: "Roman / Latin" },
    characterNameData: {
      "Roman / Latin": {
        maleFirstNames: ["Marcus"],
        femaleFirstNames: ["Julia"],
        lastNames: ["Aurelius"]
      }
    },
    createLeadershipProfile: id => E.createDemonLordLeadershipProfile(seed, id, 1)
  });
  assert.equal(generated.records.length, 1);
  const lord = generated.records[0];
  assert.equal(lord.nameOrigin, "Roman / Latin");
  assert.ok(["Male", "Female"].includes(lord.gender));
  assert.equal(lord.sex, lord.gender);
  assert.equal(lord.name, (lord.gender === "Male" ? "Marcus" : "Julia") + " Aurelius");
  assert.equal(lord.level, 1, "cohort generation should create a genuinely fresh level-1 rival");
  assert.deepEqual(lord.stats, { Body: "E", Magic: "E", Knowledge: "E", Creation: "E", Alchemy: "E" });
  assert.deepEqual(lord.knownDungeonIds || [], []);
  assert.equal(lord.simulationState || null, null);
  const freshGeneratedRecord = JSON.parse(JSON.stringify(lord));

  // This is an established-rival field-mission precondition, not preseeded intelligence:
  // the rival has reached level 3 and D Knowledge and has a loyal, equipped level-10 Vassal.
  // No report, dossier, or known target ID is created here.
  const { vassal, stack } = makeEstablishedVassalAndStack();
  lord.level = 3;
  lord.stats = { ...lord.stats, Knowledge: "D" };
  lord.playstyle = { ...lord.playstyle, id: "intel_broker", preferredActionShare: 0.65, otherActionShare: 0.35 };
  lord.vassals = [vassal];
  lord.armies = { stacks: [stack] };
  lord.resources = { ...(lord.resources || {}), gold: 2500, food: 0 };
  lord.territoryCount = 1;
  lord.scheduler = { ...(lord.scheduler || {}), lastSimulatedGlobalTurn: 0 };
  assert.deepEqual(lord.knownDungeonIds || [], []);
  await adapter.saveRecords([lord]);

  // A fresh level-1/E-Knowledge Lord does not yet know the feature. The level-3
  // disclosure path independently makes the real engine offer a legal mission.
  const freshSim = E.createRivalDemonLordState(freshGeneratedRecord, {
    country: "Chaos", countryId: "chaos-country", lat: 0, lng: 0
  });
  assert.equal(freshSim.player.name, freshGeneratedRecord.name);
  assert.equal(freshSim.player.gender, freshGeneratedRecord.gender);
  assert.equal(freshSim.player.sex, freshGeneratedRecord.gender);
  assert.equal(freshSim.player.nameOrigin, "Roman / Latin",
    "the rival simulation must retain the generated country-origin identity");
  const freshScout = { ...vassal, equipment: { weapon: { kind: "weapon", name: "Bronze Sword", durability: 100 } } };
  freshSim.vassals = [freshScout];
  freshSim.inventory.gold = 1000;
  freshSim.inventory.rations = 4;
  freshSim.player.ap = 100;
  freshSim.world.rivalDemonLordIntelTargets = [{
    targetType: "dungeon", targetId: "reachability-only", targetName: "Reachability Only",
    knowledgeRank: "F", facts: [{ level: 1, key: "dungeon_identity", value: "Reachability Only" }]
  }];
  assert.equal(E.getRivalDemonLordAvailableActions(freshSim, { remainingAP: 100 })
    .some(action => action.type === "intel_operation"), false,
  "the fresh level-1/E-Knowledge Lord cannot field-dispatch before either disclosure condition");
  freshSim.player.level = 3;
  assert.ok(E.getRivalDemonLordAvailableActions(freshSim, { remainingAP: 100 })
    .some(action => action.type === "intel_operation" && action.vassalId === freshScout.id),
  "level 3 independently unlocks the AI field-intelligence action");

  const targetSiteId = "rival-intel-target";
  const targetSnapshot = {
    targetType: "dungeon",
    targetId: targetSiteId,
    targetName: "Report-Discovered Lair",
    tileId: "C",
    knowledgeRank: "F",
    facts: [
      { level: 1, key: "dungeon_identity", value: "Report-Discovered Lair" },
      { level: 2, key: "approach_route", value: "A land route approaches from the west." }
    ]
  };
  const constructionCycle = await runRivalTurns({
    engine: E,
    simulation: Simulation,
    index: generated.index,
    targetGlobalTurn: 1,
    seed,
    io: adapter,
    intelligenceTargets: [targetSnapshot]
  });
  assert.equal(constructionCycle.processed, true);

  const firstReloadDb = await workerDatabase.openDatabase();
  const firstReloadAdapter = workerDatabase.databaseAdapter(firstReloadDb, databaseId);
  let [afterConstructionSkip] = await firstReloadAdapter.loadRecords([lord.id]);
  assert.equal(afterConstructionSkip.dungeon.constructionSkipsConsumed, 1,
    "a fresh rival must consume its initial three-day construction skip");
  assert.equal(afterConstructionSkip.scheduler.lastSimulationActionCount, 0,
    "ordinary actions are suppressed during the initial construction cycle");
  assert.equal(afterConstructionSkip.scheduler.lastSimulationHistory?.[0]?.id, "dungeon_construction_skip");

  const firstTurn = await runRivalTurns({
    engine: E,
    simulation: Simulation,
    index: generated.index,
    targetGlobalTurn: 10,
    seed,
    io: firstReloadAdapter,
    intelligenceTargets: [targetSnapshot]
  });
  assert.equal(firstTurn.processed, true);
  assert.ok(firstTurn.cycles.some(cycle=>Number(cycle.activeProcessed)>0),
    "the due A1 cohort must run an ordinary strategic cycle after construction");

  let [strategicRecord] = await firstReloadAdapter.loadRecords([lord.id]);
  assert.ok(strategicRecord.scheduler.lastSimulationActionCount > 0,
    "the AI must take and persist real strategic actions after the construction skip");
  assert.equal(strategicRecord.dungeon.generated, false,
    "ordinary strategic turns must not generate tactical room geometry");

  let strategicSim = E.load(strategicRecord.simulationState);
  let operations = Object.values(strategicSim.world.intelligence.operations || {});
  const initiallyDispatchedIntelOperation = operations.find(operation =>
    operation.owner === "demonLord" && operation.targetType === "dungeon" && operation.targetId === targetSiteId
  );
  assert.ok(initiallyDispatchedIntelOperation, "the real strategic AI should dispatch a Vassal intelligence operation");
  // A legal strategic choice may use a 2-, 3-, or 5-day mission. If that mission
  // is still underway after its first cohort window, run the rival's next due
  // A1 cohort turn so the real operation completion path returns the Vassal.
  let nextStrategicTurn = 19;
  if (initiallyDispatchedIntelOperation.status === "active") {
    for (const dueTurn of [19,28]) {
      const completionTurn = await runRivalTurns({
        engine: E,
        simulation: Simulation,
        index: generated.index,
        targetGlobalTurn: dueTurn,
        seed,
        io: firstReloadAdapter,
        intelligenceTargets: [targetSnapshot]
      });
      assert.equal(completionTurn.processed, true);
      const [afterCompletionWindow] = await firstReloadAdapter.loadRecords([lord.id]);
      strategicRecord = afterCompletionWindow;
      nextStrategicTurn = dueTurn + 9;
      strategicSim = E.load(strategicRecord.simulationState);
      operations = Object.values(strategicSim.world.intelligence.operations || {});
      const currentOperation=operations.find(operation=>operation.id===initiallyDispatchedIntelOperation.id);
      if(currentOperation?.status==="returned")break;
    }
  }
  const intelOperation = operations.find(operation => operation.id === initiallyDispatchedIntelOperation.id);
  assert.ok(intelOperation);
  assert.equal(intelOperation.status, "returned",
    "the due cohort turn should complete the Vassal operation through the normal report pipeline");
  assert.equal(strategicSim.vassals.find(item => item.id === vassal.id).intelMissionId, undefined);
  const generatedReport = strategicSim.world.intelligence.demonLord.reports.find(report => report.id === intelOperation.reportId);
  const generatedDossier = strategicSim.world.intelligence.demonLord.dossiers.dungeons[targetSiteId];
  assert.ok(generatedReport, "the real engine completion path must create the field report");
  assert.ok(generatedDossier?.facts?.length, "the real engine completion path must create the dungeon dossier");
  assert.ok(generatedReport.confidence >= 35);
  assert.deepEqual(strategicRecord.knownDungeonIds, [targetSiteId],
    "fresh report and dossier are the only source of the rival's target authorization");

  const raidWorld = makeWorld({
    id: targetSiteId,
    tileId: "C",
    name: "Report-Discovered Lair",
    ownerCountryId: "order-country",
    ownerDemonLordId: "different-rival",
    ownerFaction: "order",
    rank: "F",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 80,
    publicKnowledge: false,
    knownToCountryIds: []
  });
  const engineState = makeEngineState();
  const tiles = makeTiles();
  const actor = buildRivalDemonLordWorldRaidActor(strategicRecord, 1);
  actor.nextDecisionDay = 1;
  assert.equal(actor.status, "active");
  assert.deepEqual(actor.knownDungeonIds, [targetSiteId]);
  Scheduler.registerDungeon(raidWorld, raidWorld.dungeonSites[0]);
  Scheduler.registerRivalDemonLord(raidWorld, actor);

  const dispatchResult = await Scheduler.processDay(raidWorld, engineState, tiles, 2, {
    seed,
    tiles,
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    dispatchNPC: options => Expeditions.dispatchNPC(raidWorld, tiles, { ...options, day: 2 })
  });
  const schedulerState = Scheduler.ensure(raidWorld, 2);
  const operation = Object.values(schedulerState.pendingOperations).find(item =>
    item.operationType === "rival_raid" && item.rivalId === strategicRecord.id
  );
  assert.ok(operation, "the scheduler must dispatch the rival to its newly reported dungeon");
  assert.equal(operation.targetSiteId, targetSiteId);
  const expedition = raidWorld.expeditions.parties[operation.expeditionId];
  assert.equal(expedition.kind, "rival_demon_lord");
  assert.equal(expedition.destinationTileId, "C");
  assert.ok(dispatchResult.events.some(event => event.type === "rival_dispatched" || event.type === "rival_party_dispatched") ||
    expedition.status === "in_transit");

  const arrivalDay = expedition.arrivalDay;
  const journey = Expeditions.processDay(raidWorld, tiles, arrivalDay, {});
  assert.ok(journey.processed);
  assert.equal(raidWorld.expeditions.parties[expedition.id].status, "arrived",
    "the real expedition arrival event must complete travel before battle resolution");

  engineState.meta.day = arrivalDay;
  engineState.meta.turn = arrivalDay * 3;
  let actualBattleReport = null;
  const worldBattle = await Scheduler.processDay(raidWorld, engineState, tiles, arrivalDay, {
    seed,
    tiles,
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    dispatchNPC: options => Expeditions.dispatchNPC(raidWorld, tiles, { ...options, day: arrivalDay }),
    resolveBattle: context => {
      const defenders = Array.from({ length: 12 }, (_, index) => ({
        id: "lair-guardian-" + index,
        name: "Lair Guardian " + index,
        status: "active",
        hp: 20,
        maxHp: 20,
        count: 1,
        rank: "F",
        overallRank: "F",
        level: 1,
        baseXP: 20000,
        baseDamage: 1,
        damage: 1,
        speed: 1
      }));
      const result = E.resolveWorldRaidBattle(engineState, {
        ...context,
        targetKind: "dungeon",
        defenderMembers: defenders,
        day: arrivalDay,
        maxCombatTurns: 24,
        random: () => 0.5,
        resolveDemonLordOwner: id => String(id) === String(strategicRecord.id) ? strategicRecord : null
      });
      actualBattleReport = result.battleReport;
      return result;
    },
    onRivalRaidRosterUpdated: (id, roster, role) => {
      if (String(id) !== String(strategicRecord.id) || role !== "attacker") return;
      const authoritative = E.load(strategicRecord.simulationState);
      applyRivalDemonLordRaidRosterToSimulation(authoritative, roster, E);
      strategicRecord.armies = { stacks: authoritative.units };
      strategicRecord.vassals = authoritative.vassals;
      strategicRecord.simulationState = E.save(authoritative);
    }
  });
  assert.ok(actualBattleReport, "the arriving rival expedition must be resolved by the real engine world autoresolver");
  assert.ok(actualBattleReport.progressionAwards?.attacker?.killsAssigned > 0,
    "the real autoresolver must award kill credit");
  assert.ok(actualBattleReport.progressionAwards?.attacker?.xpAssigned > 0,
    "the real autoresolver must award normal battle XP");
  const battleOperationAtArrival = Scheduler.ensure(raidWorld, arrivalDay).pendingOperations[operation.id];
  assert.equal(battleOperationAtArrival.status, "awaiting_assault_completion",
    "a dungeon autobattle result is stored but not settled on arrival");
  assert.equal(battleOperationAtArrival.assaultDurationDays, 7,
    "a one-floor autonomous dungeon assault uses the seven-day minimum");
  assert.equal(battleOperationAtArrival.assaultCompletionDay, arrivalDay + 7);
  assert.ok(battleOperationAtArrival.pendingBattleOutcome,
    "the completed autobattle result is snapshotted before the waiting period");
  assert.ok(worldBattle.events.some(event => event.type === "dungeon_assault_started"));
  assert.equal(raidWorld.expeditions.parties[expedition.id].dungeonAssaultCommitted, true,
    "the attacking party remains committed while the assault is underway");

  const assaultCompletionDay = battleOperationAtArrival.assaultCompletionDay;
  engineState.meta.day = assaultCompletionDay;
  engineState.meta.turn = assaultCompletionDay * 3;
  const completionBattle = await Scheduler.processDay(raidWorld, engineState, tiles, assaultCompletionDay, {
    seed,
    tiles,
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    dispatchNPC: options => Expeditions.dispatchNPC(raidWorld, tiles, { ...options, day: assaultCompletionDay }),
    resolveBattle: () => { throw new Error("the saved dungeon outcome must not be rolled again"); },
    onRivalRaidRosterUpdated: (id, roster, role) => {
      if (String(id) !== String(strategicRecord.id) || role !== "attacker") return;
      const authoritative = E.load(strategicRecord.simulationState);
      applyRivalDemonLordRaidRosterToSimulation(authoritative, roster, E);
      strategicRecord.armies = { stacks: authoritative.units };
      strategicRecord.vassals = authoritative.vassals;
      strategicRecord.simulationState = E.save(authoritative);
    }
  });
  assert.ok(completionBattle.events.some(event => event.type === "battle_autoresolved"),
    "the saved outcome is applied when the seven-day assault completes");
  assert.equal(raidWorld.expeditions.parties[expedition.id].dungeonAssaultCommitted, false);

  const battleOperation = Scheduler.ensure(raidWorld, assaultCompletionDay).pendingOperations[operation.id];
  assert.equal(battleOperation.status, "resolved");
  assert.equal(battleOperation.pendingBattleOutcome, undefined,
    "the stored outcome is removed after its exactly-once application");
  const vassalAfterBattle = strategicRecord.vassals.find(item => item.id === vassal.id);
  const stackAfterBattle = strategicRecord.armies.stacks.find(item => item.id === stack.id);
  assert.ok(vassalAfterBattle || stackAfterBattle);
  const battleProgress = [vassalAfterBattle, stackAfterBattle].filter(Boolean).map(snapshotProgress);
  assert.ok(battleProgress.some(item => item.xp > 0 && item.level > 1),
    "at least one authoritative rival Vassal/stack record must receive normal XP and level progression");
  assert.ok(battleProgress.some(item => item.veterancyXP > 0 && item.kills > 0),
    "at least one authoritative rival Vassal/stack record must receive Veterancy from its actual battle kills");
  assert.ok(battleProgress.some(item => item.sp > 0 ||
    Object.values(item.statInvestment).some(value => Number(value) > 0)),
  "battle progression must result in normal stat-point investment");

  await firstReloadAdapter.saveRecords([strategicRecord]);
  const beforeNextTurn = {
    vassal: snapshotProgress(strategicRecord.vassals.find(item => item.id === vassal.id)),
    stack: snapshotProgress(strategicRecord.armies.stacks.find(item => item.id === stack.id))
  };
  const freshDatabaseHandle = await workerDatabase.openDatabase();
  const freshAdapter = workerDatabase.databaseAdapter(freshDatabaseHandle, databaseId);
  const [reloadedBeforeNextTurn] = await freshAdapter.loadRecords([strategicRecord.id]);
  assert.ok(reloadedBeforeNextTurn.simulationState);
  const reloadedSim = E.load(reloadedBeforeNextTurn.simulationState);
  assert.ok(reloadedSim.world.intelligence.demonLord.reports.some(report => report.targetId === targetSiteId));
  assert.ok(reloadedSim.world.intelligence.demonLord.dossiers.dungeons[targetSiteId]?.facts?.length);
  assert.ok(reloadedBeforeNextTurn.armies.stacks.some(item => item.id === stack.id));

  const nextTurn = await runRivalTurns({
    engine: E,
    simulation: Simulation,
    index: generated.index,
    targetGlobalTurn: nextStrategicTurn,
    seed,
    io: freshAdapter,
    intelligenceTargets: [targetSnapshot]
  });
  assert.equal(nextTurn.processed, true);
  const secondReloadDb = await workerDatabase.openDatabase();
  const secondReloadAdapter = workerDatabase.databaseAdapter(secondReloadDb, databaseId);
  const [afterNextTurn] = await secondReloadAdapter.loadRecords([strategicRecord.id]);
  const afterSim = E.load(afterNextTurn.simulationState);
  assert.ok(afterSim.world.intelligence.demonLord.reports.some(report => report.targetId === targetSiteId));
  assert.ok(afterSim.world.intelligence.demonLord.dossiers.dungeons[targetSiteId]?.facts?.length);
  assert.equal(afterNextTurn.scheduler.lastSimulatedGlobalTurn, nextStrategicTurn);
  const finalVassal = snapshotProgress(afterNextTurn.vassals.find(item => item.id === vassal.id));
  const finalStack = snapshotProgress(afterNextTurn.armies.stacks.find(item => item.id === stack.id));
  assert.equal(finalVassal.xp, beforeNextTurn.vassal.xp, "the next strategic turn must not replay the previous battle XP");
  assert.equal(finalVassal.veterancyXP, beforeNextTurn.vassal.veterancyXP,
    "the next strategic turn must not duplicate the previous battle Veterancy");
  assert.equal(finalStack.xp, beforeNextTurn.stack.xp, "the next strategic turn must not replay the stack's battle XP");
  assert.equal(finalStack.veterancyXP, beforeNextTurn.stack.veterancyXP,
    "the next strategic turn must not duplicate the stack's battle Veterancy");
});

test("ORDER party receives a real dungeon intelligence report before the scheduler makes that target actionable", async () => {
  const engineState = makeEngineState();
  const registry = engineState.world.order.namedAdventurers;
  const country = registry.countries["order-country"];
  const party = registry.parties[country.partyIds[0]];
  assert.ok(party?.memberIds?.length >= 2);
  for (const id of party.memberIds) {
    const member = registry.adventurers[id];
    member.statRanks = { ...(member.statRanks || {}), Knowledge: "A" };
    member.stats = { ...(member.stats || {}), Knowledge: "A" };
    member.availableForAdventure = true;
  }
  country.intelTreasury = 10000;
  party.status = "active";
  party.worldTileId = "A";
  party.nextWorldDecisionDay = 3;

  // Keep this integration case focused on the party whose report unlocks the
  // target. Owner-country parties can legitimately see their own dungeon and
  // otherwise consume the shared daily dispatch quota before ORDER is checked.
  for (const otherParty of Object.values(registry.parties)) {
    if (String(otherParty.id) !== String(party.id)) otherParty.status = "inactive";
  }
  assert.deepEqual(
    Object.values(registry.parties).filter(otherParty => otherParty.status === "active").map(otherParty => otherParty.id),
    [party.id],
    "only the reporting ORDER party should participate in this isolated dispatch scenario"
  );

  const targetSiteId = "order-intel-only-dungeon";
  const hiddenSite = {
    id: targetSiteId,
    tileId: "C",
    name: "Unmapped ORDER Target",
    ownerCountryId: "chaos-country",
    // This case isolates intelligence-gated target visibility, not the
    // independent pre-day-31 restriction on entering Demon Lord-owned tiles.
    ownerFaction: "chaos",
    rank: "E",
    resourceImpact: 0,
    xpZone: false,
    lootPotential: 0,
    quests: [],
    publicKnowledge: false,
    knownToCountryIds: []
  };
  const world = makeWorld(hiddenSite);
  const tiles = makeTiles();
  Scheduler.registerDungeon(world, hiddenSite);
  Scheduler.registerParty(world, party, 1);

  assert.equal(Scheduler.siteKnownToCountry(hiddenSite, country.id, engineState, 1), false,
    "the target must be hidden from ORDER before its own party reports it");
  const otherCountry = registry.countries["neutral-country"];
  assert.equal(Scheduler.siteKnownToCountry(hiddenSite, otherCountry.id, engineState, 1), false);

  const mission = E.startAdventurerIntelOperation(engineState, {
    countryId: country.id,
    partyId: party.id,
    targetType: "dungeon",
    targetId: targetSiteId,
    targetName: hiddenSite.name,
    durationDays: 2,
    cost: 100
  });
  assert.equal(mission.status, "active");
  const beforeReport = await Scheduler.processDay(world, engineState, tiles, 2, {
    seed: 7341,
    tiles,
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    countryAnchor: id => id === "order-country" ? "A" : id === "chaos-country" ? "C" : "B",
    dispatchNPC: options => Expeditions.dispatchNPC(world, tiles, { ...options, day: 2 })
  });
  assert.equal(beforeReport.dispatches.length, 0,
    "the ORDER scheduler must not dispatch the party toward a dungeon it has not yet learned about");

  engineState.meta.turn = mission.dueTurn;
  engineState.meta.day = Math.ceil(mission.dueTurn / 3);
  const completed = E.tickIntelOperations(engineState);
  assert.ok(completed.completed.includes(mission.id));
  const orderIntel = E.getOrderIntelligenceDashboard(engineState, country.id);
  const report = orderIntel.reports.find(item => item.targetId === targetSiteId && item.type === "dungeon_exploration");
  assert.ok(report, "the real ORDER operation completion must produce a country-owned report");
  assert.ok(orderIntel.dossiers.dungeons[targetSiteId]?.facts?.length);
  assert.equal(Scheduler.siteKnownToCountry(hiddenSite, country.id, engineState, engineState.meta.day), true);
  assert.equal(Scheduler.siteKnownToCountry(hiddenSite, otherCountry.id, engineState, engineState.meta.day), false,
    "the report must not reveal the private target to another country's scheduler");

  // World party decisions are evaluated once per in-game day. The intelligence
  // report is recorded after today's scheduler pass, so the next daily pass is
  // the first legal point for this newly informed party to dispatch.
  const dispatchDay = engineState.meta.day + 1;
  party.nextWorldDecisionDay = dispatchDay;
  // The country-level contract scheduler is a separate decision path. Keep it
  // out of this test so the assertion specifically covers this party's own
  // report-unlocked world decision, not an unrelated national contract.
  country.nextRaidDecisionDay = dispatchDay + 100;
  Scheduler.registerParty(world, party, dispatchDay);
  const dispatched = await Scheduler.processDay(world, engineState, tiles, dispatchDay, {
    seed: 7341,
    tiles,
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    countryAnchor: id => id === "order-country" ? "A" : id === "chaos-country" ? "C" : "B",
    dispatchNPC: options => Expeditions.dispatchNPC(world, tiles, { ...options, day: dispatchDay })
  });
  const pending = Object.values(Scheduler.ensure(world, dispatchDay).pendingOperations).find(item =>
    item.partyId === party.id && item.targetSiteId === targetSiteId
  );
  assert.ok(pending,
    "the ORDER scheduler must dispatch a party after its own report makes the dungeon actionable; diagnostics: " +
    JSON.stringify({
      partyStatus: party.status,
      partyMissionId: party.intelMissionId || null,
      partyWorldRaidStatus: party.worldRaidStatus,
      nextWorldDecisionDay: party.nextWorldDecisionDay,
      scheduledDecisionDay: Scheduler.ensure(world, dispatchDay).partyDecisionDayById[party.id] ?? null,
      partyMemberAvailability: party.memberIds.map(id => ({
        id, status: registry.adventurers[id]?.status,
        availableForAdventure: registry.adventurers[id]?.availableForAdventure
      })),
      partyHistory: (party.worldRaidHistory || []).slice(0, 5),
      schedulerHistory: Scheduler.ensure(world, dispatchDay).history.filter(item => item.partyId === party.id).slice(0, 8),
      pendingForParty: Object.values(Scheduler.ensure(world, dispatchDay).pendingOperations).filter(item => item.partyId === party.id),
      dispatchEvents: dispatched.events.filter(item => item.partyId === party.id)
    }));
  const expedition = world.expeditions.parties[pending.expeditionId];
  assert.equal(expedition.destinationTileId, "C");
  assert.equal(expedition.kind, "adventurer");
  assert.ok(dispatched.events.some(event => event.type === "party_dispatched") || expedition.status === "in_transit");
});


test("cohort rehydration restores world-raid location, cooldown, party slots, and war metadata", () => {
  const record = {
    id: "cohort-rehydrate-lord",
    name: "Cohort Rehydrate Lord",
    homeTerritoryId: "A",
    territoryIds: ["A", "B"],
    territoryCount: 2,
    cohortId: "B",
    subCohortId: "B2",
    status: "active",
    level: 1,
    hp: 100,
    maxHp: 100,
    scheduler: { lastSimulatedGlobalTurn: 6 },
    worldRaidState: {
      tileId: "B",
      nextDecisionDay: 19,
      currentExpeditionId: "expedition-live",
      raidPartyMemberIds: { "1": ["vassal-1"] },
      warPartyMemberIds: { "2": ["vassal-2"] },
      lastDivineWarDeclarationTurn: 12
    }
  };
  const hydrated = buildRivalDemonLordWorldRaidActor(record, 7);
  assert.equal(hydrated.tileId, "B");
  assert.equal(hydrated.cohortId, "B");
  assert.equal(hydrated.subCohortId, "B2");
  assert.equal(hydrated.nextDecisionDay, 19);
  assert.equal(hydrated.currentExpeditionId, "expedition-live");
  assert.deepEqual(hydrated.raidPartyMemberIds, { "1": ["vassal-1"] });
  assert.deepEqual(hydrated.warPartyMemberIds, { "2": ["vassal-2"] });
  assert.equal(hydrated.lastDivineWarDeclarationTurn, 12);

  const worldOwnedActor = {
    ...hydrated,
    tileId: "C",
    nextDecisionDay: 23,
    raidPartyMemberIds: { "3": ["vassal-3"] },
    warPartyMemberIds: { "4": ["vassal-4"] }
  };
  const refreshed = mergeRivalDemonLordWorldRaidActor(worldOwnedActor, {
    ...hydrated,
    tileId: "B",
    nextDecisionDay: 8,
    raidPartyMemberIds: {},
    warPartyMemberIds: {}
  });
  assert.equal(refreshed.tileId, "C", "the current scheduler location wins over a stale cohort snapshot");
  assert.equal(refreshed.nextDecisionDay, 23);
  assert.deepEqual(refreshed.raidPartyMemberIds, { "3": ["vassal-3"] });
  assert.deepEqual(refreshed.warPartyMemberIds, { "4": ["vassal-4"] });
});

test.after(async () => {
  if (databaseDirectory) await fs.promises.rm(databaseDirectory, { recursive: true, force: true });
});
