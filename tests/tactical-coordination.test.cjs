const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
  },
};
require("../data/monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;
const Skills = window.GameSkillSystem;


test("legacy tactical reinforcement preferences are ignored by profiles and raid doctrine", () => {
  const normalized = E.normalizePlaystyle({
    tactical: { reinforcement_preference: 100, objective_priority: 65 },
    reinforcement_preference: 100,
    leadership: { reinforcement_preference: 100 },
    party_leadership: { reinforcement_preference: 100 },
  });
  assert.equal(Object.hasOwn(normalized.tactical, "reinforcement_preference"), false);
  assert.equal(Object.hasOwn(normalized, "reinforcement_preference"), false);
  assert.equal(Object.hasOwn(normalized.party_leadership, "reinforcement_preference"), false);
  assert.equal(normalized.tactical.objective_priority, 65);

  const doctrine = E.raidPartyDoctrine({
    id: "legacy-pref-leader", status: "active", hp: 100, personality: "protective",
    playstyle: normalized,
  }, "dungeon_clear", []);
  assert.equal(Object.hasOwn(doctrine, "reinforcement"), false);
  assert.equal(typeof E.setVengeanceReinforcementDelay, "function",
    "the separate Vengeance strategic replacement-delay API must remain available");
});

test("dungeon UI no longer classifies late troop arrivals or blocked arrivals", () => {
  const source = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  assert.equal(source.includes("reinforcements_arrived"), false);
  assert.equal(source.includes("reinforcements_blocked"), false);
});

function combatState(partySize = 7) {
  const state = E.createInitialState({ id: "tactical-coordination", country: "Test", lat: 0, lng: 0 });
  E.startCombat(state, "Tactical coordination test", { partySize });
  return state;
}

test("combat threat accumulates by source and decays gradually across turns", () => {
  const actor = { id: "defender", combatThreatByTarget: {} };
  const tank = { id: "tank" };
  E.recordCombatThreat(actor, tank, 30, "guardian_intercept", 4);
  assert.equal(E.combatThreatScore(actor, tank.id, 4), 30);
  assert.equal(E.combatThreatScore(actor, tank.id, 5), 30 * .88);
  E.recordCombatThreat(actor, tank, 10, "damage", 5);
  assert.ok(Math.abs(E.combatThreatScore(actor, tank.id, 5) - 36.4) < .001);
});


test("starting combat seeds presence threat toward visible enemies", () => {
  const state = combatState(2);
  const enemy = state.combat.enemies.find(member => member.status === "active");
  assert.ok(E.combatThreatScore(state.player, enemy.id, state.combat.turn) > 0);
  assert.ok(E.combatThreatScore(enemy, state.player.id, state.combat.turn) > 0);
});

test("leaving stealth through a unit order creates high threat for observers", () => {
  const state = combatState(2);
  const enemy = state.combat.enemies.find(member => member.status === "active");
  enemy.position = { ...state.combat.playerPosition };
  enemy.stealthActive = true;
  enemy.stealthTier = 2;
  enemy.stealthEffectiveTier = 2;
  enemy.stealthWasActive = true;
  E.setUnitOrder(state, enemy.id, "guard");
  assert.ok(E.combatThreatScore(state.player, enemy.id, state.combat.turn) >= 50);
});

test("opening combat threat scales sharply with opponent size and rank", () => {
  const dragon = { id: "dragon", size: 12, totalSize: 12, rank: "S", status: "active", hp: 100 };
  const rat = { id: "rat", size: .1, totalSize: .1, rank: "F", status: "active", hp: 100 };
  assert.ok(E.combatInitialThreat(dragon) > E.combatInitialThreat(rat) * 8);

  const player = { id: "player", rank: "E", size: 1, status: "active", hp: 100 };
  const battle = { turn: 1, enemies: [dragon, rat] };
  E.seedCombatThreatLedgers(battle, player, []);
  assert.ok(E.combatThreatScore(player, dragon.id, 1) > E.combatThreatScore(player, rat.id, 1));
});

test("combat actions generate differentiated threat for healing, buffs, control, debuffs, and stealth", () => {
  const healing = E.combatActionThreat("healing", 80);
  const buff = E.combatActionThreat("buff", 15, 2);
  const control = E.combatActionThreat("control", 10, 2);
  const debuff = E.combatActionThreat("debuff", 10, 2);
  const stealth = E.combatActionThreat("stealth", 2);
  assert.ok(healing > buff);
  assert.ok(control > debuff);
  assert.ok(debuff > buff);
  assert.ok(stealth > 40);
});

test("combat action threat is visible to the affected opponent and nearby witnesses", () => {
  const player = { id: "player", position: { x: 0, y: 0 }, status: "active", hp: 100 };
  const affected = { id: "affected", position: { x: 0, y: 1 }, status: "active", hp: 100 };
  const witness = { id: "witness", position: { x: 1, y: 1 }, status: "active", hp: 100 };
  const state = { player, units: [], combat: { turn: 1, enemies: [affected, witness] } };
  E.recordCombatActionWitnessThreat(state, state.combat, player, affected, "control", 10, 2);
  assert.equal(E.combatThreatScore(affected, "player", 1), E.combatActionThreat("control", 10, 2));
  assert.equal(E.combatThreatScore(witness, "player", 1), E.combatActionThreat("control", 10, 2) * .6);
});

test("overmatched enemies only recognize a severe rank and level gap after two distinct combat turns", () => {
  const observer = { id: "guard", rank: "E", level: 10, combatThreatByTarget: {} };
  const boss = { id: "ancient-dragon", rank: "B", level: 50 };
  const first = E.recordCombatDangerObservation(observer, boss, 1);
  const repeated = E.recordCombatDangerObservation(observer, boss, 1);
  assert.equal(first.recognized, false);
  assert.equal(first.observedTurns, 1);
  assert.equal(repeated.observedTurns, 1, "multiple actions in one turn cannot accelerate recognition");
  assert.equal(repeated.newlyRecognized, false);

  const second = E.recordCombatDangerObservation(observer, boss, 2);
  assert.equal(second.recognized, true);
  assert.equal(second.newlyRecognized, true);
  assert.ok(E.combatThreatScore(observer, boss.id, 2) >= 1000);
});


test("a party recognizes a vastly overranked Demon Lord after two combat turns and orders a fear retreat", () => {
  const state = combatState(2);
  const battle = state.combat;
  const enemy = battle.enemies.find(member => member.status === "active");
  for (const member of battle.enemies) {
    if (member.id !== enemy.id) { member.status = "defeated"; member.hp = 0; }
  }
  state.player.rank = "S";
  state.player.level = 100;
  state.player.hp = 10000;
  state.player.maxHp = 10000;
  enemy.rank = "F";
  enemy.level = 1;
  enemy.damage = 1;
  enemy.hp = 100000;
  enemy.maxHp = 100000;
  enemy.stamina = 1000;
  enemy.maxStamina = 1000;
  enemy.mana = 1000;
  enemy.maxMana = 1000;
  enemy.position = { x: battle.playerPosition.x - 1, y: battle.playerPosition.y };
  enemy.range = 1;
  enemy.personality = "brave";
  enemy.playstyle = { survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 0 } };
  enemy.retreating = false;
  battle.partyState.leaderId = enemy.id;
  battle.partyState.retreatReason = null;
  battle.partyState.recentDeaths = [];
  battle.partyState.objective = "vengeance";
  battle.partyState.resourceWithdrawing = false;

  const originalRandom = Math.random;
  try {
    Math.random = () => .99;
    E.nextBattleTurn(state);
    assert.equal(battle.partyState.fearRetreatTriggered, undefined);
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(battle.partyState.fearRetreatTriggered, true);
  assert.match(battle.partyState.retreatReason, /overwhelmingly powerful/);
  assert.ok((enemy.statusEffects || []).some(effect => effect.key === "fearful"));
  assert.ok(enemy.combatDangerIntel?.[state.player.id]?.observedTurns >= 2);
  assert.ok(E.combatThreatScore(enemy, state.player.id, battle.turn) >= 1000);
});

test("moderate overmatch recognition waits for three turns", () => {
  const observer = { id: "scout", rank: "E", level: 10, combatThreatByTarget: {} };
  const target = { id: "veteran", rank: "C", level: 10 };
  assert.equal(E.recordCombatDangerObservation(observer, target, 1).recognized, false);
  assert.equal(E.recordCombatDangerObservation(observer, target, 2).recognized, false);
  const third = E.recordCombatDangerObservation(observer, target, 3);
  assert.equal(third.recognized, true);
  assert.equal(third.newlyRecognized, true);
});

test("taunt locks an enemy to the taunter for exactly the configured number of rounds", () => {
  const enemy = { id: "enemy", status: "active", hp: 100, statusEffects: [], combatThreatByTarget: {} };
  const taunter = { id: "guardian" };
  E.applyCombatTaunt(enemy, taunter, 3, 5);
  assert.equal(E.combatTauntTargetId(enemy, 5), "guardian");
  assert.equal(E.combatTauntTargetId(enemy, 6), "guardian");
  assert.equal(E.combatTauntTargetId(enemy, 7), "guardian");
  assert.equal(E.combatTauntTargetId(enemy, 8), null);
  assert.equal(E.combatThreatScore(enemy, "guardian", 5), E.combatActionThreat("taunt", 0, 3));
});

test("damage dealt by a dedicated tank creates extra combat threat", () => {
  const state = combatState(4);
  const target = state.combat.enemies.find(member => member.role === "melee");
  const tank = {
    id: "defender-tank", name: "Defender Tank", role: "tank", className: "Tank",
    status: "active", hp: 100, maxHp: 100, count: 1,
  };
  const before = target.hp;
  E.resolveHumanDamage(state.combat, target, 8, "blunt", "melee", 100, null, tank, state);
  const threat = E.combatThreatScore(target, tank.id, state.combat.turn);
  assert.ok(target.hp < before);
  assert.ok(threat >= before - target.hp, "tank threat is at least the actual HP damage");
});

test("Guardian Block places threat on the interceptor who protected the target", () => {
  const attacker = { id: "invader", damage: 20, hp: 100, maxHp: 100, stats: {} };
  const target = {
    id: "protected", name: "Protected Healer", role: "healer", position: { x: 3, y: 4 },
    hp: 100, maxHp: 100, stamina: 0, maxStamina: 100, stats: {},
  };
  const guardian = {
    id: "guardian", name: "Guardian", role: "tank", className: "Tank",
    position: { x: 3, y: 4 }, status: "active", hp: 100, maxHp: 100,
    stamina: 100, maxStamina: 100, stats: {},
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 100 } },
  };
  const original = Math.random;
  const rolls = [.5, 0, .99];
  Math.random = () => rolls.shift() ?? .99;
  try {
    const result = E.resolveCombatAttackCheck(attacker, target, {
      category: "melee", distance: 1, range: 1, clearShot: true, light: 1,
      physicalMissPenalty: false, incomingDamage: 40, guardians: [guardian], turn: 7,
    });
    assert.equal(result.guardianBlock, true);
    assert.ok(E.combatThreatScore(attacker, guardian.id, 7) >= 40);
    assert.equal(attacker.combatThreatByTarget[guardian.id].source, "guardian_intercept");
  } finally {
    Math.random = original;
  }
});

test("healer triage prefers a critically injured, threatened member over a healthier member", () => {
  const healthy = {
    id: "healthy", status: "active", hp: 72, maxHp: 100,
    lastDamagedTurn: 1, wounds: [], statusEffects: [],
  };
  const critical = {
    id: "critical", status: "active", hp: 38, maxHp: 100,
    lastDamagedTurn: 4, wounds: [{ severity: 2 }],
    statusEffects: [{ key: "bleeding" }],
  };
  const selected = E.chooseCombatHealerTarget([healthy, critical], member => member.id === "critical" ? 16 : 0, 5);
  assert.equal(selected.id, "critical");
  assert.ok(E.combatHealerPriorityScore(critical, 16, 5) > E.combatHealerPriorityScore(healthy, 0, 5));
});

test("tank, healer, and scout duties transfer to capable active members after incapacitation", () => {
  const state = combatState(7);
  const party = state.combat.partyState;
  const members = state.combat.enemies;
  E.refreshRaidPartyDuties(party, members, 1, Skills, window.GameSkillCatalogue);
  const oldTank = members.find(member => member.id === party.dutyAssignments.tankId);
  const oldHealer = members.find(member => member.id === party.dutyAssignments.healerId);
  const oldScout = members.find(member => member.id === party.dutyAssignments.scoutId);
  assert.equal(oldTank.role, "tank");
  assert.equal(oldHealer.role, "healer");
  assert.equal(oldScout.role, "rogue");

  const frontliner = members.find(member => member.role === "melee");
  frontliner.formation = "frontline";
  frontliner.behaviors = ["frontline", "defensive"];
  const support = members.find(member => member.role === "support");
  support.behaviors = ["healer"];
  const stealthy = members.find(member => member.role === "mage");
  stealthy.stealthTier = 1;
  for (const member of [oldTank, oldHealer, oldScout]) {
    member.status = "downed";
    member.hp = 0;
  }

  const result = E.refreshRaidPartyDuties(party, members, 2, Skills, window.GameSkillCatalogue);
  assert.equal(party.dutyAssignments.tankId, frontliner.id);
  assert.equal(party.dutyAssignments.healerId, support.id);
  assert.equal(party.dutyAssignments.scoutId, stealthy.id);
  assert.equal(frontliner.role, "melee", "the replacement keeps its class identity");
  assert.equal(frontliner.tacticalDuty, "tank");
  assert.equal(support.tacticalDuty, "healer");
  assert.equal(stealthy.tacticalDuty, "scout");
  assert.equal(result.changes.length, 3);
});

test("tactical duty assignments and threat ledgers survive a combat save/load cycle", () => {
  const state = combatState(7);
  const party = state.combat.partyState;
  const tank = state.combat.enemies.find(member => member.role === "tank");
  E.refreshRaidPartyDuties(party, state.combat.enemies, state.combat.turn, Skills, window.GameSkillCatalogue);
  const hostile = state.combat.enemies.find(member => member.id !== tank.id);
  E.recordCombatThreat(hostile, tank, 15, "guardian_intercept", state.combat.turn);
  const loaded = E.load(E.save(state));
  const savedParty = loaded.combat.partyState;
  const savedHostile = loaded.combat.enemies.find(unit => unit.id === hostile.id);
  assert.equal(savedParty.dutyAssignments.tankId, tank.id);
  assert.equal(savedParty.dutyAssignments.healerId, state.combat.enemies.find(member => member.role === "healer").id);
  assert.equal(E.combatThreatScore(savedHostile, tank.id, loaded.combat.turn), 15);
});

test("a downed party leader immediately hands command and squad orders to an active successor", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  const formerLeader = battle.enemies[0];
  const successor = battle.enemies[1];
  party.leaderId = formerLeader.id;
  formerLeader.status = "downed";
  formerLeader.hp = 0;
  formerLeader.downedHp = 1;
  formerLeader.downedAtTurn = battle.turn;
  formerLeader.downedAtRound = battle.round;

  E.nextBattleTurn(state);

  assert.equal(party.leaderId, successor.id);
  assert.equal(party.squadOrderLeaderId, successor.id);
  assert.ok(battle.log.some(line => line.includes(successor.name+" took command") && line.includes(formerLeader.name)));
});

test("the commander assigns distinct tasks to separate four-person stacks", () => {
  const party = {};
  const leader = { id: "commander" };
  const vanguard = { id: "vanguard", stackIndex: 0, role: "tank", status: "active", hp: 100 };
  const healer = { id: "support-healer", stackIndex: 1, role: "healer", status: "active", hp: 100 };
  const flank = { id: "flank", stackIndex: 2, role: "melee", status: "active", hp: 100 };
  const result = E.assignRaidSquadOrders(party, [vanguard, healer, flank], leader, { formation: "balanced" }, "dungeon_clear", 4);
  assert.equal(result.orders["0"].task, "vanguard");
  assert.equal(result.orders["1"].task, "support");
  assert.equal(result.orders["2"].task, "rear_guard");
  assert.equal(vanguard.squadTask, "vanguard");
  assert.equal(healer.squadTask, "support");
  assert.equal(flank.squadTask, "rear_guard");
  assert.equal(party.squadOrderLeaderId, leader.id);
});

test("looting squad orders preserve separate looter and distraction assignments", () => {
  const party = { lootTeamIds: ["looter-a", "looter-b"] };
  const members = [
    { id: "looter-a", stackIndex: 0, status: "active", hp: 10 },
    { id: "looter-b", stackIndex: 0, status: "active", hp: 10 },
    { id: "distraction-a", stackIndex: 1, status: "active", hp: 10 },
  ];
  const result = E.assignRaidSquadOrders(party, members, { id: "leader" }, { formation: "balanced" }, "looting", 2);
  assert.equal(result.orders["0"].task, "loot");
  assert.equal(result.orders["1"].task, "distraction");
  assert.equal(members[0].squadTask, "loot");
  assert.equal(members[2].squadTask, "distraction");
});

test("squad task assignments persist through a combat save/load cycle", () => {
  const state = combatState(7);
  const party = state.combat.partyState;
  const leader = state.combat.enemies[0];
  E.assignRaidSquadOrders(party, state.combat.enemies, leader, { formation: "balanced" }, "dungeon_clear", state.combat.turn);
  const expected = structuredClone(party.squadOrders);
  const loaded = E.load(E.save(state));
  assert.deepEqual(loaded.combat.partyState.squadOrders, expected);
  assert.equal(loaded.combat.partyState.squadOrderLeaderId, leader.id);
});

test("a guarding tank automatically taunts an enemy attacking an ally and pulls it off the Demon Lord", () => {
  const state = combatState(4);
  const battle = state.combat;
  const enemy = battle.enemies[0];
  for (const member of battle.enemies.slice(1)) {
    member.status = "defeated";
    member.hp = 0;
  }
  const x = battle.mapWidth - 3;
  const y = battle.mapHeight - 3;
  battle.playerPosition = { x: x + 1, y: y + 1 };
  state.player.position = { ...battle.playerPosition };
  enemy.position = { x, y };
  enemy.name = "Provoker";
  enemy.role = "melee";
  enemy.className = "Melee Fighter";
  enemy.rank = "E";
  enemy.damage = 2;
  enemy.range = 1;
  enemy.status = "active";
  enemy.hp = 100;
  enemy.maxHp = 100;
  battle.partyState.leaderId = enemy.id;

  const tank = {
    id: "auto-guardian", name: "Auto Guardian", role: "tank", className: "Tank",
    status: "active", hp: 100, maxHp: 100, count: 1, size: 1, totalSize: 1,
    maxStack: 1, poise: 10, battlePoints: 4, damage: 2, range: 1,
    stamina: 0, maxStamina: 100, mana: 100, maxMana: 100,
    floorId: battle.floorId, position: { x, y: y + 1 }, guardPosition: { x, y: y + 1 },
    orders: "guard", facing: "N", equipment: {}, behaviors: ["frontline", "defensive"],
  };
  const healer = {
    id: "threatened-healer", name: "Threatened Healer", role: "healer", className: "Healer",
    status: "active", hp: 100, maxHp: 100, count: 1, size: 1, totalSize: 1,
    maxStack: 1, poise: 10, battlePoints: 4, damage: 1, range: 1,
    stamina: 50, maxStamina: 100, mana: 100, maxMana: 100,
    floorId: battle.floorId, position: { x: x - 1, y: y + 1 }, guardPosition: { x: x - 1, y: y + 1 },
    orders: "guard", facing: "N", equipment: {}, behaviors: ["backline", "healer"],
    lastDamagedById: enemy.id, lastDamagedTurn: battle.turn,
  };
  state.units.push(tank, healer);

  const originalRandom = Math.random;
  Math.random = () => .5;
  try {
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(enemy.tauntTargetId, tank.id);
  assert.ok((enemy.statusEffects || []).some(effect => effect.key === "taunted"));
  assert.ok(E.combatThreatScore(enemy, tank.id, battle.turn) >= 10);
  assert.ok(battle.log.some(line => line.includes("drew Provoker's attention")));
  assert.ok(battle.log.some(line => line.includes("Provoker attacked Auto Guardian")),
    "the invader should attack the taunting guardian rather than the visible Demon Lord");
});

test("support skill scoring includes the healer triage urgency", () => {
  const skill = {
    id: "test-restorative-pulse", kind: "active", actionType: "support",
    range: 4, baseHealing: 30, baseShield: 0, bpCost: 1, manaCost: 1,
  };
  const base = {
    distance: 1, allyNeedsHealing: true, allyHpRatio: .65,
    healingWasteRatio: 0, mana: 100, stamina: 100, bp: 6,
  };
  const ordinary = Skills.tacticalSkillScore(skill, {}, base);
  const urgent = Skills.tacticalSkillScore(skill, {}, { ...base, allyTriagePriority: 90 });
  assert.ok(urgent > ordinary);
});


test("party ambush planning assigns distinct formation-aware strike slots and reuses stealth", () => {
  const party = {};
  const target = { id: "guard", name: "Dungeon Guard", facing: "N", position: { x: 4, y: 4 } };
  const members = [
    { id: "rogue", role: "rogue", formation: "backstab", status: "active", hp: 100, position: { x: 1, y: 4 }, stealthTier: 2, stealthActive: false },
    { id: "flanker", role: "melee", formation: "flanker", status: "active", hp: 100, position: { x: 1, y: 5 }, stealthTier: 0 },
    { id: "ranged", role: "mage", formation: "backline", status: "active", hp: 100, position: { x: 1, y: 6 }, stealthTier: 1 },
  ];
  const walkable = [];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) walkable.push({ x, y });
  const plan = E.createRaidPartyAmbushPlan(party, members, target, 8, walkable);
  assert.equal(plan.status, "preparing");
  assert.equal(party.mode, "ambushing");
  const slots = Object.values(plan.slots);
  assert.equal(new Set(slots.map(p => p.x + "," + p.y)).size, members.length, "each member receives a unique tile");
  assert.ok(slots.every(p => p.x !== target.position.x || p.y !== target.position.y));
  const rogueSlot = plan.slots.rogue;
  assert.deepEqual(rogueSlot, { x: target.position.x, y: target.position.y + 1 }, "backstabber is staged behind a north-facing target");
  assert.equal(members[0].stealthActive, true);
  assert.equal(members[0].stealthSource, "ambush");
  assert.equal(members[0].stealthEffectiveTier, 3);
  assert.equal(members[2].stealthSource, "ambush");
});

test("party ambush waits for every active member and releases together on the following turn", () => {
  const party = {};
  const target = { id: "target", position: { x: 3, y: 3 } };
  const members = [
    { id: "one", status: "active", hp: 100, position: { x: 0, y: 0 }, stealthTier: 1 },
    { id: "two", status: "active", hp: 100, position: { x: 0, y: 1 }, stealthTier: 0 },
    { id: "three", status: "active", hp: 100, position: { x: 0, y: 2 }, stealthTier: 0 },
  ];
  const walkable = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) walkable.push({ x, y });
  E.createRaidPartyAmbushPlan(party, members, target, 2, walkable);
  const plan = party.ambushState;
  members[0].position = { ...plan.slots.one };
  members[1].position = { ...plan.slots.two };
  const partial = E.updateRaidPartyAmbushReadiness(party, members, 3);
  assert.equal(partial.ready, false);
  assert.equal(partial.readyMemberIds.length, 2);
  assert.equal(plan.status, "preparing");

  members[2].status = "downed";
  members[2].hp = 0;
  const ready = E.updateRaidPartyAmbushReadiness(party, members, 4);
  assert.equal(ready.ready, true, "incapacitated members do not block the remaining party");
  assert.deepEqual(ready.readyMemberIds.sort(), ["one", "two"]);
  assert.equal(E.activateRaidPartyAmbush(party, members, 4), false, "release is not immediate on the ready turn");
  assert.equal(E.activateRaidPartyAmbush(party, members, 5), true);
  assert.equal(plan.status, "released");
  assert.equal(party.mode, "combat");
  assert.equal(members[0].cannotAttackUntilStanceEnds, false);
  assert.equal(members[1].cannotAttackUntilStanceEnds, false);
});

test("a detected member compromises the synchronized ambush rather than leaving allies waiting indefinitely", () => {
  const party = {};
  const members = [
    { id: "one", status: "active", hp: 100, position: { x: 0, y: 0 }, stealthTier: 1 },
    { id: "two", status: "active", hp: 100, position: { x: 0, y: 1 }, stealthTier: 1 },
  ];
  E.createRaidPartyAmbushPlan(party, members, { id: "target", position: { x: 3, y: 3 } }, 1);
  members[1].ambushDetected = true;
  const result = E.updateRaidPartyAmbushReadiness(party, members, 2);
  assert.equal(result.ready, false);
  assert.equal(result.status, "compromised");
  assert.equal(party.ambushState.compromisedTurn, 2);
});

test("party retreat issues one persistent plan with a leader, tank rear guard, and all survivors withdrawing", () => {
  const party = { leaderId: "leader", ambushState: { status: "preparing" }, regroupState: { phase: "forming" } };
  const members = [
    { id: "leader", name: "Leader", role: "melee", status: "active", hp: 100 },
    { id: "tank", name: "Tank", role: "tank", status: "active", hp: 100 },
    { id: "healer", name: "Healer", role: "healer", status: "active", hp: 100 },
    { id: "downed", name: "Downed", role: "rogue", status: "downed", hp: 0 },
  ];
  const plan = E.beginRaidPartyRetreat(party, members, "Overwhelming enemy force", 12, { x: 1, y: 1 });
  assert.equal(plan.leaderId, "leader");
  assert.equal(plan.rearGuardId, "tank");
  assert.deepEqual(plan.memberIds.sort(), ["downed", "healer", "leader", "tank"]);
  assert.ok(members.every(member => member.retreating));
  assert.equal(party.mode, "retreating");
  assert.equal(party.ambushState, null);
  assert.equal(party.regroupState, null);
  const again = E.beginRaidPartyRetreat(party, members, "A different reason", 13, { x: 1, y: 1 });
  assert.equal(again.startedTurn, 12);
  assert.equal(party.retreatReason, "Overwhelming enemy force");
});

test("regroup state preserves the engagement rally point and updates only active check-ins", () => {
  const party = {
    leaderId: "leader",
    engagementId: "engagement-7",
    entrance: { x: 0, y: 0 },
    combatFormation: { leader: { position: { x: 4, y: 4 } } },
  };
  const members = [
    { id: "leader", status: "active", hp: 100, position: { x: 4, y: 4 } },
    { id: "healer", status: "active", hp: 50, position: { x: 2, y: 4 } },
    { id: "downed", status: "downed", hp: 0, position: { x: 3, y: 4 } },
  ];
  const first = E.ensureRaidPartyRegroupState(party, members, 9);
  assert.deepEqual(first.rallyPoint, { x: 4, y: 4 });
  assert.deepEqual(first.memberIds.sort(), ["healer", "leader"]);
  members[1].position = { x: 4, y: 4 };
  const second = E.ensureRaidPartyRegroupState(party, members, 10);
  assert.equal(second, first, "the same engagement keeps one rally plan");
  assert.deepEqual(second.memberIds, ["leader", "healer"]);
  assert.equal(second.engagementId, "engagement-7");
  assert.deepEqual(second.rallyPoint, { x: 4, y: 4 });
});


test("an out-of-stack Spy is recalled separately and does not hold the main ambush readiness gate", () => {
  const party = {};
  const members = [
    { id: "front", status: "active", hp: 100, position: { x: 0, y: 0 }, stealthTier: 0 },
    { id: "support", status: "active", hp: 100, position: { x: 0, y: 1 }, stealthTier: 0 },
    { id: "spy", status: "active", hp: 100, position: { x: 0, y: 2 }, stealthTier: 2, spyMission: { state: "returning" } },
  ];
  const plan = E.createRaidPartyAmbushPlan(party, members, { id: "target", position: { x: 3, y: 3 } }, 1);
  assert.deepEqual(plan.memberIds.sort(), ["front", "support"]);
  assert.equal(plan.slots.spy, undefined);
  members[0].position = { ...plan.slots.front };
  members[1].position = { ...plan.slots.support };
  const ready = E.updateRaidPartyAmbushReadiness(party, members, 2);
  assert.equal(ready.ready, true);
  assert.deepEqual(ready.readyMemberIds.sort(), ["front", "support"]);
});


test("next battle turn keeps a staged party in ambush mode and skips normal exploration", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  const members = battle.enemies.filter(member => member.status === "active");
  const target = { id: "ambush-mode-target", name: "Ambush Test Target", position: { x: Math.floor(battle.mapWidth / 2), y: Math.floor(battle.mapHeight / 2) } };
  E.createRaidPartyAmbushPlan(party, members, target, battle.turn);
  const originalPositions = Object.fromEntries(members.map(member => [member.id, { ...member.position }]));
  for (const member of members) {
    party.ambushState.slots[member.id] = { ...member.position };
    member.ambushSlot = { ...member.position };
  }

  const originalRandom = Math.random;
  try {
    Math.random = () => .5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(party.mode, "ambushing", "the exploration phase must not overwrite a coordinated ambush order");
  assert.equal(party.ambushState.status, "release_pending");
  for (const member of members) assert.deepEqual(member.position, originalPositions[member.id], "staged members should not resume exploration movement");
  assert.ok(battle.log.some(line => line.includes("synchronized release")));
});

test("next battle turn preserves party-wide retreat mode while a stunned member holds the rear", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  party.retreatReason = "Integration test retreat";
  const members = battle.enemies.filter(member => ["active", "downed"].includes(member.status));
  const rearMember = members[members.length - 1];
  rearMember.statusEffects = [...(rearMember.statusEffects || []), { id: "retreat-test-stun", key: "stunned", remainingTurns: 2, amount: 1 }];

  const originalRandom = Math.random;
  try {
    Math.random = () => .5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.ok(party.retreatPlan, "the retreat decision should create a persistent party plan");
  assert.equal(party.mode, "retreating", "normal exploration must not overwrite an active extraction order; mode="+party.mode+" reason="+party.retreatReason+" plan="+JSON.stringify(party.retreatPlan)+" logs="+battle.log.slice(0,10).join(" | "));
  assert.equal(rearMember.status, "active", "the delayed member remains part of the retreating party");
  assert.ok(rearMember.retreating, "the delayed member retains the party-wide retreat order");
  assert.deepEqual(party.retreatPlan.memberIds.sort(), members.map(member => member.id).sort());
  assert.notEqual(party.retreatPlan.phase, "complete", "the party cannot complete extraction while a member remains behind");
});


test("ambush, retreat, and regroup coordination state survive save/load without a format migration", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  party.ambushState = {
    status: "preparing", targetId: "target-1", startedTurn: 3,
    memberIds: ["one", "two"], slots: { one: { x: 2, y: 2 }, two: { x: 3, y: 2 } },
    readyMemberIds: ["one"], readyTurn: null,
  };
  party.retreatPlan = {
    status: "rallying", phase: "rallying", startedTurn: 4, leaderId: "one",
    rearGuardId: "two", entrance: { x: 0, y: 0 }, memberIds: ["one", "two"],
    rallyStalledTurns: 1,
  };
  party.regroupState = {
    engagementId: "engagement-save-test", phase: "forming", startedTurn: 5,
    leaderId: "one", rallyPoint: { x: 5, y: 5 }, memberIds: ["one", "two"],
    stalledTurns: 0, fallback: false,
  };

  const saved = JSON.parse(E.save(state));
  const loaded = E.load(saved);
  assert.equal(saved.formatVersion, 2, "coordination fields must not require a save-format bump");
  assert.deepEqual(loaded.combat.partyState.ambushState, party.ambushState);
  assert.deepEqual(loaded.combat.partyState.retreatPlan, party.retreatPlan);
  assert.deepEqual(loaded.combat.partyState.regroupState, party.regroupState);
});

test("a party in regroup mode checks in its active members before exploration resumes", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  battle.playerPosition = { x: battle.mapWidth - 1, y: battle.mapHeight - 1 };
  state.player.position = { ...battle.playerPosition };
  battle.coreUnit.position = { x: battle.mapWidth - 1, y: battle.mapHeight - 2 };
  for (const unit of state.units) { unit.status = "defeated"; unit.hp = 0; }
  const active = battle.enemies.filter(member => member.status === "active" && member.hp > 0);
  party.leaderId = active[0].id;
  party.engagementId = "regroup-flow-test";
  party.mode = "regroup";
  party.combatFormation = Object.fromEntries(active.map(member => [member.id, {
    position: { ...member.position }, facing: member.facing || "S",
  }]));

  const originalRandom = Math.random;
  try {
    Math.random = () => .5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(party.mode, "explore");
  assert.equal(party.regroupState, null, "completed check-in clears the temporary rally state");
  assert.equal(party.engagementId, null, "the previous engagement is closed after regroup");
  assert.ok(battle.log.some(line => line.includes("every active member checked in")));
});


test("cowardly self-preservationists with poor party trust bolt for the entrance and record abandonment", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  const members = state.combat.enemies.filter(member => member.status === "active");
  const coward = members[0];
  coward.personality = "cowardly";
  coward.playstyle = {
    survival: { self_preservation: 100, risk_tolerance: 0, ally_preservation: 0 },
    teamwork: { protect_allies: 0 },
  };
  coward.disloyalty = {
    rotten: false,
    permanent: { betrayal: 0, abandonment: 1, deception: 0 },
    secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0,
  };
  party.leaderId = members[1].id;
  for (const member of members.slice(1)) {
    member.personality = "loyal";
    member.playstyle = { survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 100 }, teamwork: { protect_allies: 100 } };
    state.relationships[coward.id + "::" + member.id] = { trust: 0, bond: 0 };
  }

  const originalRandom = Math.random;
  try {
    Math.random = () => .01;
    E.beginRaidPartyRetreat(party, members, "Test rout", 14, { x: 0, y: 0 }, state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(coward.routBehavior, "bolt");
  assert.ok(party.retreatPlan.bolterIds.includes(coward.id));
  assert.equal(coward.disloyalty.abandonments, 1);
  assert.ok(coward.disloyalty.secrets.some(secret => secret.type === "abandonment"));
  assert.ok(members.slice(1).every(member => E.getRelationship(state, member.id, coward.id).trust < 50));
});

test("loyal protective allies hold together instead of bolting during a rout", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  const members = state.combat.enemies.filter(member => member.status === "active");
  const loyal = members[0];
  for (const member of members) {
    member.disloyalty = {
      rotten: false,
      permanent: { betrayal: 0, abandonment: 0, deception: 0 },
      secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0,
    };
  }
  loyal.personality = "loyal";
  loyal.playstyle = {
    survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 100 },
    teamwork: { protect_allies: 100 },
  };
  party.leaderId = members[1].id;
  for (const member of members.slice(1)) {
    state.relationships[loyal.id + "::" + member.id] = { trust: 90, bond: 80 };
  }

  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    E.beginRaidPartyRetreat(party, members, "Test rout", 15, { x: 0, y: 0 }, state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(loyal.routBehavior, "cohesive");
  assert.ok(!party.retreatPlan.bolterIds.includes(loyal.id));
  assert.equal(loyal.disloyalty.abandonments, 0);
});

test("a malicious rotten ally can deliberately sacrifice a companion to break an escape lane", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  const members = state.combat.enemies.filter(member => member.status === "active");
  const betrayer = members[0];
  const victim = members[1];
  betrayer.damage = 20;
  betrayer.personality = "bloodthirsty";
  betrayer.disloyalty = {
    rotten: true,
    permanent: { betrayal: 1, abandonment: 0, deception: .5 },
    secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0,
  };
  victim.hp = 5;
  victim.maxHp = 100;
  party.leaderId = betrayer.id;

  const originalRandom = Math.random;
  try {
    Math.random = () => .99;
    E.beginRaidPartyRetreat(party, members, "Test rout", 16, { x: 0, y: 0 }, state);
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(betrayer.routBehavior, "ruthless");

  let result;
  try {
    Math.random = () => 0;
    result = E.resolveRaidRoutBetrayal(state, party, betrayer, victim, members, 16);
  } finally {
    Math.random = originalRandom;
  }
  assert.ok(result?.success);
  assert.equal(result.downed, true);
  assert.equal(victim.status, "downed");
  assert.equal(betrayer.disloyalty.betrayals, 1);
  assert.ok(betrayer.disloyalty.secrets.some(secret => secret.type === "betrayal" && secret.style === "murderous_rout"));
});

test("low-trust and cowardly runners are more willing to shove through an ally than protective companions", () => {
  const state = combatState(4);
  const members = state.combat.enemies.filter(member => member.status === "active");
  const mover = members[0];
  const blocker = members[1];
  mover.personality = "cowardly";
  mover.routBehavior = "bolt";
  mover.playstyle = { survival: { self_preservation: 100, ally_preservation: 0 } };
  state.relationships[mover.id + "::" + blocker.id] = { trust: 0, bond: 0 };
  const selfishChance = E.raidRoutShoveChance(state, mover, blocker, members, members[2].id);

  mover.personality = "protective";
  mover.routBehavior = "cohesive";
  mover.playstyle = { survival: { self_preservation: 0, ally_preservation: 100 }, teamwork: { protect_allies: 100 } };
  state.relationships[mover.id + "::" + blocker.id] = { trust: 100, bond: 100 };
  const protectiveChance = E.raidRoutShoveChance(state, mover, blocker, members, members[2].id);
  assert.ok(selfishChance > protectiveChance);
  assert.ok(selfishChance <= .95);
  assert.ok(protectiveChance >= .05);
});

test("the retreat plan persists individual bolt and ruthless behavior assignments", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  const members = state.combat.enemies.filter(member => member.status === "active");
  members[0].personality = "cowardly";
  members[0].playstyle = { survival: { self_preservation: 100, ally_preservation: 0 } };
  members[0].disloyalty = { permanent: { betrayal: 0, abandonment: 1, deception: 0 }, secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0 };
  members[1].disloyalty = { permanent: { betrayal: 1, abandonment: 0, deception: 0 }, secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0 };
  party.leaderId = members[2].id;

  const originalRandom = Math.random;
  try {
    Math.random = () => .01;
    E.beginRaidPartyRetreat(party, members, "Test rout persistence", 17, { x: 0, y: 0 }, state);
  } finally {
    Math.random = originalRandom;
  }
  const loaded = E.load(E.save(state));
  assert.deepEqual(loaded.combat.partyState.retreatPlan.bolterIds, party.retreatPlan.bolterIds);
  assert.deepEqual(loaded.combat.partyState.retreatPlan.ruthlessIds, party.retreatPlan.ruthlessIds);
  assert.deepEqual(loaded.combat.partyState.retreatPlan.routBehaviors, party.retreatPlan.routBehaviors);
});


test("a self-preserving member breaks away during the rally phase instead of waiting for the group", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  const members = battle.enemies.filter(member => member.status === "active");
  const runner = members[0];
  const anchor = members[1];
  const rear = members[2];
  const inactive = members[3];
  inactive.status = "defeated";inactive.hp = 0;
  party.leaderId = anchor.id;
  party.entrance = { x: 0, y: 4 };
  party.retreatReason = "Test rout with a straggler";
  anchor.personality = "loyal";
  anchor.playstyle = { survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 100 }, teamwork: { protect_allies: 100 } };
  rear.personality = "loyal";
  rear.playstyle = { survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 100 }, teamwork: { protect_allies: 100 } };
  runner.personality = "cowardly";
  runner.playstyle = { survival: { self_preservation: 100, risk_tolerance: 0, ally_preservation: 0 }, teamwork: { protect_allies: 0 } };
  runner.disloyalty = { permanent: { betrayal: 0, abandonment: 1, deception: 0 }, secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0 };
  anchor.position = { x: 2, y: 2 };
  runner.position = { x: 6, y: 4 };
  rear.position = { x: 10, y: 2 };
  runner.turnBP = 5;
  anchor.turnBP = 5;
  rear.turnBP = 5;
  state.relationships[runner.id + "::" + anchor.id] = { trust: 0, bond: 0 };
  state.relationships[runner.id + "::" + rear.id] = { trust: 0, bond: 0 };

  const originalRandom = Math.random;
  try {
    Math.random = () => .01;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.ok(party.retreatPlan.bolterIds.includes(runner.id));
  assert.equal(party.mode, "retreating");
  assert.ok(runner.position.x < 6, "the bolter advances toward the entrance during the group's rally phase");
  assert.equal(anchor.position.x, 2, "the cohesive leader holds the rally point instead of chasing the bolter");
  assert.ok(rear.position.x < 10, "the rear member moves toward the rally point while the bolter breaks away");
  assert.equal(runner.status, "active");
});

test("a retreating member can shove a fellow invader out of the route to the entrance", () => {
  const state = combatState(4);
  const battle = state.combat;
  const party = battle.partyState;
  const members = battle.enemies.filter(member => member.status === "active");
  const mover = members[0];
  const blocker = members[1];
  for (const member of members.slice(2)) { member.status = "defeated"; member.hp = 0; }
  party.leaderId = mover.id;
  party.entrance = { x: 0, y: 1 };
  party.retreatReason = "Test rout with a blocked exit";
  mover.personality = "brave";
  mover.playstyle = { survival: { self_preservation: 100, risk_tolerance: 20, ally_preservation: 0 } };
  blocker.personality = "protective";
  blocker.playstyle = { survival: { self_preservation: 0, risk_tolerance: 100, ally_preservation: 100 }, teamwork: { protect_allies: 100 } };
  mover.position = { x: 2, y: 1 };
  blocker.position = { x: 1, y: 1 };
  mover.turnBP = 6;
  blocker.turnBP = 0;
  blocker.statusEffects = [...(blocker.statusEffects || []), { id: "rout-test-stun", key: "stunned", remainingTurns: 2, amount: 1 }];
  state.relationships[mover.id + "::" + blocker.id] = { trust: 50, bond: 20 };

  const originalRandom = Math.random;
  try {
    Math.random = () => .5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  assert.ok(battle.log.some(line => line.includes(mover.name + " shoved past " + blocker.name)), battle.log.slice(0, 10).join(" | "));
  assert.deepEqual(mover.position, { x: 0, y: 1 }, "the mover continues through the cleared lane to the entrance");
  assert.deepEqual(blocker.position, { x: 2, y: 1 }, "the blocker is displaced into the mover's vacated tile");
});


test("a member joining an ongoing retreat receives one rout disposition without rerolling existing members", () => {
  const state = combatState(4);
  const party = state.combat.partyState;
  const members = state.combat.enemies.filter(member => member.status === "active");
  const first = members[0];
  const late = members[1];
  first.disloyalty = { rotten: false, permanent: { betrayal: 0, abandonment: 0, deception: 0 }, secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0 };
  late.disloyalty = { rotten: true, permanent: { betrayal: 1, abandonment: 0, deception: 0 }, secrets: [], betrayals: 0, abandonments: 0, brokenPromises: 0, stolenLoot: 0 };
  party.leaderId = first.id;

  const originalRandom = Math.random;
  try {
    Math.random = () => .99;
    E.beginRaidPartyRetreat(party, [first], "Ongoing retreat", 18, { x: 0, y: 0 }, state);
    const originalBehavior = first.routBehavior;
    E.beginRaidPartyRetreat(party, [first, late], "Ongoing retreat", 19, { x: 0, y: 0 }, state);
    assert.equal(first.routBehavior, originalBehavior);
    assert.equal(late.routBehavior, "ruthless");
    assert.ok(party.retreatPlan.memberIds.includes(late.id));
    assert.equal(party.retreatPlan.startedTurn, 18);
  } finally {
    Math.random = originalRandom;
  }
});
