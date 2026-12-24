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
  const hostile = state.units[0] || { id: "hostile-test" };
  E.recordCombatThreat(hostile, tank, 15, "guardian_intercept", state.combat.turn);
  if (!state.units.length) state.units.push(hostile);
  const loaded = E.load(E.save(state));
  const savedParty = loaded.combat.partyState;
  const savedHostile = loaded.units.find(unit => unit.id === hostile.id);
  assert.equal(savedParty.dutyAssignments.tankId, tank.id);
  assert.equal(savedParty.dutyAssignments.healerId, state.combat.enemies.find(member => member.role === "healer").id);
  assert.equal(E.combatThreatScore(savedHostile, tank.id, loaded.combat.turn), 15);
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
