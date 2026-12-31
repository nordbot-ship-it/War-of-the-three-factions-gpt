const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../items.js");
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;
const Simulation = require("../demon-lord-simulation.js");
const { runRivalTurns, buildRivalDemonLordWorldRaidActor } = require("../rival-runner.js");

function makeState({
  id = "rival-demon-lord:test",
  race = "oni",
  playstyle = "general",
  level = 3,
  seed = 81273,
  traits = {}
} = {}) {
  const state = E.createInitialState({ id: "rival-vassal-test", country: "Chaos", lat: 0, lng: 0 });
  state.meta.seed = seed;
  state.player.id = id;
  state.player.isRivalDemonLord = true;
  state.player.assignedRace = race;
  state.player.race = race;
  state.player.raceChosen = true;
  state.player.level = level;
  state.player.playstyle = { id: playstyle };
  state.player.nationalLeadership = { traits: { deceitfulness: 0, pragmatism: 0, ...traits } };
  state.player.personality = state.player.nationalLeadership;
  state.player.vassalIds = Array.isArray(state.player.vassalIds) ? state.player.vassalIds : [];
  return state;
}

function addSlimeStack(state, id, {
  rank = "F",
  level = 1,
  count = 1,
  role = "melee",
  healthRatio = 1
} = {}) {
  const existing = state.units.find(member => !member.vassal && !member.vassalId && member.unitKey === "slime");
  let unit;
  if (existing) {
    unit = structuredClone(existing);
    state.units.push(unit);
  } else {
    const spawned = E.summonUnit(state, "slime", count, { x: 1, y: 1 }, true);
    unit = state.units.find(member => member.id === spawned.id);
  }
  unit.id = id;
  unit.stackRootId = id;
  unit.stackGroupId = id;
  unit.rank = rank;
  unit.overallRank = rank;
  unit.level = level;
  unit.role = role;
  unit.className = role;
  unit.unitMaxHp = 100;
  unit.maxHp = count * 100;
  unit.hp = Math.round(unit.maxHp * healthRatio);
  unit.xp = E.xpThresholdForLevel(level, "alliedStack");
  unit.totalXP = unit.xp;
  unit.xpProgressionType = "alliedStack";
  unit.baseXP = 50;
  unit.sp = 7;
  unit.statRanks = { Power: "C", Magic: "B", Knowledge: "D" };
  unit.statInvestment = { Power: 4, Magic: 2 };
  unit.statProgress = { Power: 3, Magic: 1 };
  unit.skills = ["slime_guard", "slime_burst"];
  unit.activeSkills = ["slime_burst"];
  unit.equipment = { armor: { name: "Reinforced Hide", rank: "D" } };
  unit.veterancyRecord = {
    stars: 2,
    xp: 250,
    veterancySP: 3,
    spAwardVersion: 2,
    veterancySPAwardedTotal: 10,
    career: { battles: 8 }
  };
  unit.veterancyStars = 2;
  unit.veterancyLevel = 2;
  unit.veterancyXP = 250;
  unit.veterancySP = 3;
  unit.evolution = { unlockedMilestones: [30], pathId: "slime_elite" };
  return unit;
}

function addHumanUnit(state, id = "humanoid-scout") {
  const unit = {
    id,
    name: "Human Scout",
    race: "human",
    species: "human",
    unitKey: "human",
    creatureDefinitionId: "human",
    status: "active",
    count: 1,
    maxStack: 1,
    size: 1,
    totalSize: 1,
    unitMaxHp: 45,
    hp: 45,
    maxHp: 45,
    damage: 1,
    speed: 25,
    range: 1,
    role: "ranged",
    rank: "F",
    overallRank: "F",
    level: 2,
    isHumanoid: true,
    canUseWeapons: true,
    equipment: {},
    skills: [],
    statRanks: { Power: "F", Magic: "F", Knowledge: "E" }
  };
  state.units.push(unit);
  return unit;
}

function addHumanPrisoner(state, id = "captured-human") {
  const target = {
    id,
    name: "Captured Human Agent",
    race: "human",
    species: "human",
    unitKey: "human",
    creatureDefinitionId: "human",
    status: "captured",
    hp: 45,
    maxHp: 45,
    unitMaxHp: 45,
    damage: 1,
    speed: 25,
    range: 1,
    size: 1,
    role: "ranged",
    rank: "C",
    overallRank: "C",
    level: 18,
    isHumanoid: true,
    canUseWeapons: true,
    equipment: { weapon: { name: "Iron Bow", kind: "weapon", rank: "D" } },
    skills: ["aimed_shot"],
    activeSkills: ["aimed_shot"],
    statRanks: { Power: "C", Magic: "F", Knowledge: "B" },
    statInvestment: { Power: 4 },
    statProgress: { Power: 2 }
  };
  const prisoner = {
    id: "prisoner-record-" + id,
    capturedFromId: id,
    name: target.name,
    race: "human",
    status: "prisoner",
    actualStatus: "held",
    will: 100,
    hunger: 0,
    character: target
  };
  state.prisoners = [prisoner];
  state.prisonerHistory = [];
  return { target, prisoner };
}

function seedForSlots(lordId, turn, chance, slots, predicate) {
  for (let seed = 1; seed <= 10000; seed++) {
    const rolls = Array.from({ length: slots }, (_, slot) =>
      E.rivalVassalRecruitmentRandom(seed, lordId + "|vassal-slot|" + turn + "|" + slot) * 100
    );
    if (predicate(rolls)) return seed;
  }
  throw new Error("Could not find a deterministic recruitment test seed.");
}

function recruit(state, seed, globalTurn = 54, lordStatus = "active") {
  return E.recruitRivalDemonLordVassals(state, { seed, globalTurn, lordStatus });
}

test("rival recruitment rolls each eligible open slot independently and deterministically", () => {
  const id = "rival-demon-lord:slot-rolls";
  const chance = E.rivalVassalRecruitmentChance("oni");
  const seed = seedForSlots(id, 54, chance, 4,
    rolls => rolls.some(value => value < chance) && rolls.some(value => value >= chance));

  function run() {
    const state = makeState({ id, playstyle: "general", seed });
    for (let index = 0; index < 4; index++) {
      addSlimeStack(state, "stack-" + index, { rank: ["B", "A", "C", "D"][index] });
    }
    return recruit(state, seed);
  }

  const first = run();
  const second = run();
  assert.equal(first.eligible, true);
  assert.equal(first.chance, chance);
  assert.equal(first.openSlots, 5);
  assert.equal(first.rolls.length, 4,
    "the fifth slot remains reserved while no weapon-capable humanoid Vassal exists");
  assert.deepEqual(first.rolls, second.rolls);
  assert.ok(first.rolls.some(roll => roll.passed));
  assert.ok(first.rolls.some(roll => !roll.passed));
  assert.equal(first.recruitedCount, first.rolls.filter(roll => roll.passed).length);
  assert.equal(first.humanoidRequirementMet, false);
});

test("overall rank dominates level, Veterancy and playstyle; Zerger prefers backline mages", () => {
  const mage = { rank: "A", overallRank: "A", level: 20, role: "mage" };
  const tank = { rank: "A", overallRank: "A", level: 20, role: "tank" };
  const vastlyStronger = { rank: "S", overallRank: "S", level: 1, role: "tank" };
  const maxedLowerRank = {
    rank: "A", overallRank: "A", level: 100, role: "mage",
    veterancyStars: 10, veterancyXP: 999999
  };
  assert.ok(
    E.rivalVassalRecruitmentCandidateScore(mage, "zerger") >
    E.rivalVassalRecruitmentCandidateScore(tank, "zerger")
  );
  assert.ok(
    E.rivalVassalRecruitmentCandidateScore(vastlyStronger, "zerger") >
    E.rivalVassalRecruitmentCandidateScore(maxedLowerRank, "zerger")
  );
});

test("all eleven races use the NPC shortcut without invoking player rituals", () => {
  const races = Object.keys(E.RIVAL_VASSAL_RECRUITMENT_RACE_RULES);
  for (const race of races) {
    const state = makeState({ id: "rival-race-" + race, race });
    const stack = addSlimeStack(state, "npc-race-stack-" + race);
    const vassal = E.completeVassalRecruitment(state, stack.id, { rivalRecruitment: true });
    assert.equal(vassal.method, "rival_recruitment", race);
  }

  const player = E.createInitialState({ id: "player-dwarf-ritual", country: "Test", lat: 0, lng: 0 });
  player.player.level = 3;
  player.player.race = "dwarf";
  player.player.raceChosen = true;
  const stack = E.summonUnit(player, "slime", 1, { x: 1, y: 1 }, true);
  assert.throws(() => E.completeVassalRecruitment(player, stack.id), /Drinking Bout/i);
});

test("a failed slot can be attempted again at the next 18-day recruitment check", () => {
  const id = "rival-demon-lord:retry";
  const state = makeState({ id });
  addSlimeStack(state, "retry-stack", { rank: "B" });
  const chance = E.rivalVassalRecruitmentChance("oni");
  const failedSeed = seedForSlots(id, 54, chance, 1, rolls => rolls[0] >= chance);
  const passedSeed = seedForSlots(id, 108, chance, 1, rolls => rolls[0] < chance);
  const first = recruit(state, failedSeed, 54);
  assert.equal(first.recruitedCount, 0);
  assert.equal(state.units.some(unit => unit.id === "retry-stack"), true);
  const second = recruit(state, passedSeed, 108);
  assert.equal(second.recruitedCount, 1);
  assert.equal(state.units.some(unit => unit.id === "retry-stack"), false);
});

test("all eleven Demon Lord races use the approved NPC recruitment modifiers and slot chances", () => {
  assert.equal(Object.keys(E.RIVAL_VASSAL_RECRUITMENT_RACE_RULES).length, 11);
  assert.equal(E.RIVAL_VASSAL_RECRUITMENT_BASE_CHANCE, 50);
  const expectedModifiers = {
    human: -5,
    oni: 10,
    demonic: 8,
    elf: -10,
    dwarf: 0,
    slime: 8,
    beast: 5,
    fairy: 5,
    vampiric: -10,
    dragon: 10,
    fallen_angel: -15
  };
  const expectedSlotChances = {
    human: 45,
    oni: 60,
    demonic: 58,
    elf: 40,
    dwarf: 50,
    slime: 58,
    beast: 55,
    fairy: 55,
    vampiric: 40,
    dragon: 60,
    fallen_angel: 35
  };
  for (const [race, modifier] of Object.entries(expectedModifiers)) {
    assert.equal(E.RIVAL_VASSAL_RECRUITMENT_RACE_RULES[race].chanceModifier, modifier, race);
    assert.equal(E.rivalVassalRecruitmentChance(race), expectedSlotChances[race], race);
  }
  for (const [race, rule] of Object.entries(E.RIVAL_VASSAL_RECRUITMENT_RACE_RULES)) {
    assert.ok(rule.flavor.length > 0, race);
    assert.ok(E.rivalVassalRecruitmentChance(race) >= 5, race);
    assert.ok(E.rivalVassalRecruitmentChance(race) <= 95, race);
  }
});

test("a weapon-capable humanoid candidate is promoted before stronger non-humanoids", () => {
  const id = "rival-demon-lord:humanoid-first";
  const state = makeState({ id });
  const human = addHumanUnit(state);
  const strongerSlime = addSlimeStack(state, "strong-slime", { rank: "S", level: 50 });
  const seed = seedForSlots(id, 54, E.rivalVassalRecruitmentChance("oni"), 2,
    rolls => rolls[0] < E.rivalVassalRecruitmentChance("oni") && rolls[1] >= E.rivalVassalRecruitmentChance("oni"));
  const result = recruit(state, seed);
  assert.ok(result.recruitedCount >= 1);
  assert.equal(result.rolls[0].candidateId, human.id);
  const vassal = state.vassals.find(member => member.sourceCharacterId === human.id);
  assert.ok(vassal);
  assert.equal(vassal.isHumanoid, true);
  assert.equal(vassal.canUseWeapons, true);
  assert.equal(state.units.some(unit => unit.id === strongerSlime.id), true,
    "the stronger non-humanoid stack remains available after the humanoid promotion");
});

test("a failed humanoid roll prevents non-humanoids from becoming the first Vassal", () => {
  const id = "rival-demon-lord:humanoid-first-roll-fails";
  const state = makeState({ id });
  const human = addHumanUnit(state);
  const nonHumanoid = addSlimeStack(state, "backline-slime", { rank: "S", level: 50 });
  const chance = E.rivalVassalRecruitmentChance("oni");
  const seed = seedForSlots(id, 54, chance, 1, rolls => rolls[0] >= chance);

  const result = recruit(state, seed);
  assert.equal(result.recruitedCount, 0);
  assert.equal(result.rolls.length, 1);
  assert.equal(result.rolls[0].candidateId, human.id);
  assert.equal(result.rolls[0].passed, false);
  assert.equal(state.units.some(unit => unit.id === nonHumanoid.id), true);
  assert.equal(state.vassals.length, 0);
});

test("a Demon Lord reserves its final open Vassal slot until it can recruit an infiltrator", () => {
  const id = "rival-demon-lord:humanoid-reserve";
  const state = makeState({ id });
  for (let index = 0; index < 5; index++) {
    addSlimeStack(state, "reserve-stack-" + index, { rank: "C" });
  }
  for (let index = 0; index < 4; index++) {
    state.vassals.push({
      id: "existing-" + index,
      name: "Existing Creature Vassal",
      status: "loyal",
      hp: 100,
      maxHp: 100,
      isHumanoid: false,
      canUseWeapons: false
    });
  }
  const result = recruit(state, 4);
  assert.equal(result.openSlots, 1);
  assert.equal(result.rolls.length, 0);
  assert.equal(result.recruitedCount, 0);
  assert.equal(result.humanoidRequirementMet, false);
});

test("Intel Broker can NPC-recruit a human prisoner with full Will and records vassalization", () => {
  const id = "rival-demon-lord:prisoner-shortcut";
  const state = makeState({ id, playstyle: "intel_broker" });
  const { target, prisoner } = addHumanPrisoner(state);
  const seed = seedForSlots(id, 54, E.rivalVassalRecruitmentChance("oni"), 1,
    rolls => rolls[0] < E.rivalVassalRecruitmentChance("oni"));
  const result = recruit(state, seed);
  assert.equal(result.recruitedCount, 1);
  assert.equal(state.prisoners.length, 0);
  assert.equal(prisoner.will, 100, "NPC recruitment bypasses Will-breaking rather than reducing Will");
  const history = state.prisonerHistory.find(item => item.capturedFromId === target.id);
  assert.equal(history.actualStatus, "vassalized");
  assert.equal(history.history[0].status, "vassalized");
  const vassal = state.vassals.find(item => item.sourceCharacterId === target.id);
  assert.equal(vassal.method, "rival_recruitment");
  assert.equal(vassal.isHumanoid, true);
  assert.equal(vassal.canUseWeapons, true);
  assert.equal(vassal.equipment.weapon.name, "Iron Bow");
  assert.equal(vassal.statInvestment.Power, 4);
  assert.equal(vassal.statProgress.Power, 2);
});

test("ordinary personalities only consider prisoners when Deceitfulness or Pragmatism reaches 60", () => {
  const low = makeState({ id: "rival-demon-lord:no-prisoner", playstyle: "general" });
  addHumanPrisoner(low);
  assert.equal(recruit(low, 20).rolls.length, 0);

  const high = makeState({
    id: "rival-demon-lord:pragmatic-prisoner",
    playstyle: "general",
    traits: { pragmatism: 60 }
  });
  addHumanPrisoner(high);
  const id = high.player.id;
  const seed = seedForSlots(id, 54, E.rivalVassalRecruitmentChance("oni"), 1,
    rolls => rolls[0] < E.rivalVassalRecruitmentChance("oni"));
  assert.equal(recruit(high, seed).recruitedCount, 1);
});

test("NPC promotion splits one creature, keeps the stack's proportional HP and preserves progression", () => {
  const state = makeState({ id: "rival-demon-lord:stack-preservation" });
  const stack = addSlimeStack(state, "preserved-stack", {
    rank: "C",
    level: 12,
    count: 3,
    healthRatio: 0.6
  });
  stack.damage = 30;
  stack.speed = 45;
  stack.range = 2;
  const sourceXP = E.xpThresholdForLevel(12, "alliedStack");
  stack.xp = sourceXP;
  stack.totalXP = sourceXP;
  const originalEquipment = structuredClone(stack.equipment);
  const originalSkills = [...stack.skills];
  const vassal = E.completeVassalRecruitment(state, stack.id, {
    rivalRecruitment: true,
    recruitmentFlavor: "absorption"
  });

  assert.equal(stack.count, 2);
  assert.equal(stack.maxHp, 200);
  assert.equal(stack.hp, 120);
  assert.equal(vassal.method, "rival_recruitment");
  assert.equal(vassal.recruitmentFlavor, "absorption");
  assert.equal(vassal.rank, "C");
  assert.equal(vassal.overallRank, "C");
  assert.equal(vassal.level, 12);
  assert.equal(vassal.xp, sourceXP);
  assert.equal(vassal.xpProgressionType, "alliedStack");
  assert.equal(vassal.totalXP, sourceXP);
  assert.equal(vassal.sp, 7);
  assert.deepEqual(vassal.statRanks, stack.statRanks);
  assert.deepEqual(vassal.statInvestment, stack.statInvestment);
  assert.deepEqual(vassal.statProgress, stack.statProgress);
  assert.deepEqual(vassal.skills, originalSkills);
  assert.deepEqual(vassal.equipment, originalEquipment);
  assert.equal(vassal.veterancyRecord.stars, 2);
  assert.equal(vassal.veterancyStars, 2);
  assert.equal(vassal.veterancyXP, 250);
  assert.equal(vassal.maxHp, 100);
  assert.equal(vassal.hp, 60);
  assert.ok(Math.abs(vassal.baseCombatProfile.damage * 2.656 - 30) < 0.001);
  assert.equal(vassal.baseCombatProfile.speed, 35.15);

  const loaded = E.load(E.save(state));
  const savedVassal = loaded.vassals.find(item => item.id === vassal.id);
  const proxy = loaded.units.find(item => item.vassalId === vassal.id);
  assert.equal(savedVassal.method, "rival_recruitment");
  assert.equal(savedVassal.level, 12);
  assert.equal(savedVassal.xp, sourceXP);
  assert.equal(savedVassal.xpProgressionType, "alliedStack");
  assert.equal(savedVassal.xpNext, E.xpThresholdForLevel(13, "alliedStack"));
  E.grantCharacterXP(savedVassal, 1, { type: "vassal" });
  assert.equal(savedVassal.level, 12);
  assert.equal(savedVassal.xpProgressionType, "alliedStack",
    "future Vassal XP awards preserve the recruited creature's progression curve");
  assert.equal(savedVassal.veterancyRecord.stars, 2);
  assert.equal(proxy.veterancyRecord.stars, 2);
  assert.deepEqual(savedVassal.statInvestment, {
    Power: 4,
    Magic: 2,
    Mana: 0,
    Body: 0,
    Knowledge: 0
  });
});

test("recruited Vassals persist into the existing rival world-raid roster", () => {
  const state = makeState({ id: "rival-demon-lord:raid-roster" });
  const stack = addSlimeStack(state, "raid-source-stack", { rank: "A", level: 8, count: 2 });
  const vassal = E.completeVassalRecruitment(state, stack.id, { rivalRecruitment: true });
  const loaded = E.load(E.save(state));
  const lord = {
    id: state.player.id,
    name: "Raid Roster Lord",
    status: "active",
    level: 3,
    rank: "E",
    homeTerritoryId: "RAID-HOME",
    territoryIds: ["RAID-HOME"],
    territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["RAID-HOME"], vassalIds: [] }],
    scheduler: { lastSimulatedGlobalTurn: 9 },
    hp: 100,
    maxHp: 100,
    vassals: loaded.vassals,
    armies: { stacks: loaded.units }
  };
  const actor = buildRivalDemonLordWorldRaidActor(lord, 4);
  assert.ok(actor.members.some(member => member.id === vassal.id));
  assert.equal(actor.vassals[0].method, "rival_recruitment");
});

test("rival runner checks recruitment every 54 global turns, with no extra check between periods", async () => {
  const lord = {
    id: "rival-demon-lord:cadence",
    name: "Cadence Lord",
    status: "active",
    level: 3,
    rank: "E",
    race: "oni",
    assignedRace: "oni",
    activeRace: "demon_lord",
    worldSeed: 12345,
    homeTerritoryId: "CADENCE-HOME",
    territoryIds: ["CADENCE-HOME"],
    territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["CADENCE-HOME"], vassalIds: [] }],
    armies: { stacks: [] },
    vassals: [],
    prisoners: [],
    prisonerHistory: [],
    ap: { maxPerTurn: 300 },
    scheduler: { lastSimulatedGlobalTurn: 0, lastVassalRecruitmentGlobalTurn: 0 },
    dungeon: { constructionSkipsPending: 0 }
  };
  const checks = [];
  const simulation = {
    async processDueCohorts(_index, _target, _io, strategy) {
      for (const cycleEndTurn of [45, 54, 99, 108]) {
        checks.push(await strategy.processVassalRecruitment(lord, {
          cycleStartTurn: cycleEndTurn - 8,
          cycleEndTurn,
          globalTurn: cycleEndTurn - 8,
          day: Math.ceil(cycleEndTurn / 3),
          maximumAP: 300,
          availableTurns: 9
        }));
      }
      return { processed: true };
    }
  };
  await runRivalTurns({
    engine: E,
    simulation,
    index: { databaseId: "rival-vassal-cadence" },
    targetGlobalTurn: 108,
    seed: 12,
    io: { loadRecords: async () => [lord], saveRecords: async () => {} }
  });
  assert.deepEqual(checks.map(result => result.due), [false, true, false, true]);
  assert.deepEqual(checks.map(result => result.globalTurn || null), [null, 54, null, 108]);
  assert.equal(lord.scheduler.lastVassalRecruitmentGlobalTurn, 108);
});

test("a successful recruitment consumes only the recruiting Lord's own AP budget", async () => {
  const lord = {
    id: "rival-demon-lord:ap-lock",
    level: 3,
    territoryCount: 1,
    territoryIds: ["AP-HOME"],
    territoryGroups: [{ id: "main", territoryIds: ["AP-HOME"], vassalIds: [] }],
    ap: {},
    scheduler: {},
    dungeon: { constructionSkipsPending: 1, constructionSkipsConsumed: 0, constructionAPCredit: 0 }
  };
  let breedingCalls = 0;
  let actionCalls = 0;
  let groupActionCalls = 0;
  const expectedAP = Simulation.getMaximumAP(3, 1, 1) * 9;
  const result = await Simulation.runLordStrategicCycle(lord, {
    day: 1,
    globalTurn: 1,
    processVassalRecruitment: async () => ({ eligible: true, recruitedCount: 1 }),
    processBreedingCycle: async () => { breedingCalls++; return { apReserved: 100 }; },
    getAvailableActions: () => { actionCalls++; return [{ id: "ordinary", apCost: 1 }]; },
    executeAction: () => ({ success: true, apCost: 1 }),
    getAvailableGroupActions: () => { groupActionCalls++; return [{ id: "group", apCost: 1 }]; },
    executeGroupAction: () => ({ success: true, apCost: 1 })
  });
  assert.equal(result.recruitmentConsumedCycle, true);
  assert.equal(result.vassalRecruitment.recruitedCount, 1);
  assert.equal(result.remainingAPDiscarded, expectedAP);
  assert.equal(lord.ap.lastUnusedAP, 0);
  assert.equal(lord.ap.remainingSimulationAP, 0);
  assert.equal(lord.dungeon.constructionSkipsPending, 1,
    "a pending construction skip remains pending when recruitment consumes the cycle");
  assert.equal(breedingCalls, 0);
  assert.equal(actionCalls, 0);
  assert.equal(groupActionCalls, 0);
});

test("recruiting one Lord consumes only that Lord's AP when multiple Lords share a cohort batch", async () => {
  const makeLord = id => ({
    id,
    status: "active",
    level: 3,
    rank: "E",
    territoryIds: [id + "-HOME"],
    territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: [id + "-HOME"], vassalIds: [] }],
    ap: {},
    scheduler: {},
    dungeon: { constructionSkipsPending: 0 },
    playstyle: { id: "general" },
    nationalLeadership: { traits: { ambition: 50, pragmatism: 50 } }
  });
  const recruitingLord = makeLord("rival-demon-lord:recruits");
  const unaffectedLord = makeLord("rival-demon-lord:unaffected");
  const records = new Map([
    [recruitingLord.id, recruitingLord],
    [unaffectedLord.id, unaffectedLord]
  ]);
  const index = {
    ready: true,
    lastProcessedGlobalTurn: 0,
    subCohortIds: {
      A1: [recruitingLord.id, unaffectedLord.id],
      A2: [], A3: [], B1: [], B2: [], B3: [], C1: [], C2: [], C3: []
    }
  };

  const result = await Simulation.processDueCohorts(index, 1, {
    loadRecords: async ids => ids.map(id => records.get(id)).filter(Boolean),
    saveRecords: async () => {}
  }, {
    processVassalRecruitment: async lord => ({
      eligible: true,
      recruitedCount: lord.id === recruitingLord.id ? 1 : 0
    }),
    getAvailableActions: () => [{ id: "routine", apCost: 10 }],
    executeAction: (_lord, action) => ({ success: true, apCost: action.apCost, event: "routine action" }),
    maxActions: 1
  });

  assert.equal(result.cycles[0].activeProcessed, 2);
  assert.equal(recruitingLord.ap.lastUnusedAP, 0);
  assert.equal(recruitingLord.ap.remainingSimulationAP, 0);
  assert.equal(recruitingLord.scheduler.lastSimulationHistory[0].id, "vassal_recruitment");
  const unaffectedLordFullBudget = Simulation.getMaximumAP(3, 1, 1) * 9;
  assert.equal(unaffectedLord.ap.lastUnusedAP, unaffectedLordFullBudget - 10,
    "the other Lord executes its own action and keeps the rest of its own AP budget");
  assert.equal(unaffectedLord.ap.remainingSimulationAP, 0,
    "the normal scheduler clears the transient remainingSimulationAP field for every Lord");
  assert.equal(unaffectedLord.scheduler.lastSimulationActionCount, 1);
  assert.equal(unaffectedLord.scheduler.lastSimulationHistory.some(item => item.id === "vassal_recruitment"), false);
  assert.equal(unaffectedLord.scheduler.lastSimulationHistory.some(item => item.id === "routine"), true);
  assert.deepEqual(result.cycles[0].results.map(item => item.lordId), [recruitingLord.id, unaffectedLord.id]);
});

test("low-level rival Lords still check only once per 54-turn cadence until race activation", async () => {
  const lord = {
    id: "rival-demon-lord:low-level-cadence",
    name: "Low Level Lord",
    status: "active",
    level: 2,
    rank: "E",
    race: "oni",
    assignedRace: "oni",
    activeRace: "demon_lord",
    worldSeed: 12345,
    homeTerritoryId: "LOW-HOME",
    territoryIds: ["LOW-HOME"],
    territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["LOW-HOME"], vassalIds: [] }],
    armies: { stacks: [] },
    vassals: [],
    prisoners: [],
    prisonerHistory: [],
    ap: { maxPerTurn: 300 },
    scheduler: { lastSimulatedGlobalTurn: 0, lastVassalRecruitmentGlobalTurn: 0 },
    dungeon: { constructionSkipsPending: 0 }
  };
  const checks = [];
  const simulation = {
    async processDueCohorts(_index, _target, _io, strategy) {
      for (const cycleEndTurn of [54, 99, 108]) {
        checks.push(await strategy.processVassalRecruitment(lord, {
          cycleStartTurn: cycleEndTurn - 8,
          cycleEndTurn,
          globalTurn: cycleEndTurn - 8,
          day: Math.ceil(cycleEndTurn / 3),
          maximumAP: 300,
          availableTurns: 9
        }));
      }
      return { processed: true };
    }
  };
  await runRivalTurns({
    engine: E,
    simulation,
    index: { databaseId: "rival-vassal-low-level-cadence" },
    targetGlobalTurn: 108,
    seed: 12,
    io: { loadRecords: async () => [lord], saveRecords: async () => {} }
  });
  assert.deepEqual(checks.map(result => result.due), [true, false, true]);
  assert.deepEqual(checks.map(result => result.eligible), [false, false, false]);
  assert.equal(lord.scheduler.lastVassalRecruitmentGlobalTurn, 108);
});

test("inactive, dead, low-level and unactivated rival Demon Lords cannot recruit", () => {
  const inactive = makeState({ id: "rival-demon-lord:inactive" });
  addSlimeStack(inactive, "inactive-stack");
  assert.equal(recruit(inactive, 12, 54, "surrendered").eligible, false);

  const lowLevel = makeState({ id: "rival-demon-lord:low-level", level: 2 });
  addSlimeStack(lowLevel, "low-level-stack");
  assert.equal(recruit(lowLevel, 12).eligible, false);

  const unactivated = makeState({ id: "rival-demon-lord:unactivated" });
  unactivated.player.raceChosen = false;
  addSlimeStack(unactivated, "unactivated-stack");
  assert.equal(recruit(unactivated, 12).eligible, false);

  const dead = makeState({ id: "rival-demon-lord:dead" });
  dead.player.hp = 0;
  addSlimeStack(dead, "dead-stack");
  assert.equal(recruit(dead, 12, 54, "dead").eligible, false);

  const deadState = makeState({ id: "rival-demon-lord:dead-state" });
  deadState.player.hp = 0;
  deadState.player.status = "dead";
  addSlimeStack(deadState, "dead-state-stack");
  assert.equal(recruit(deadState, 12, 54, "active").eligible, false,
    "the engine rejects a defeated simulation state even if its record status is stale");
});
