const test = require("node:test");
const assert = require("node:assert/strict");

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
