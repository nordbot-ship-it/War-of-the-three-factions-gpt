const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../skill-system.js");
const S = window.GameSkillSystem;

const catalogue = S.build([
  { id: "fighter", name: "Fighter", rank: "B", category: "Physical Fighter" },
  { id: "healer", name: "Healer", rank: "B", category: "Healer" },
  { id: "support", name: "Support", rank: "B", category: "Support" },
]);

const fighter = catalogue.classes.fighter;
const healer = catalogue.classes.healer;
const support = catalogue.classes.support;
const healingWave = {
  id: "test-healing-wave", name: "Test Healing Wave", kind: "active", actionType: "support",
  baseHealing: 50, baseShield: 0, range: 3, bpCost: 1, manaCost: 10, staminaCost: 0,
  costs: { hp: 0, stamina: 0, mana: 10 }, statusEffects: [],
};
const haste = {
  id: "test-haste", name: "Test Haste", kind: "active", actionType: "support",
  baseHealing: 0, baseShield: 0, range: 3, bpCost: 1, manaCost: 10, staminaCost: 0,
  costs: { hp: 0, stamina: 0, mana: 10 }, statusEffects: [{ key: "hastened", duration: 2 }],
};
const purge = {
  id: "test-purge", name: "Test Purge", kind: "active", actionType: "support",
  baseHealing: 0, baseShield: 0, range: 3, bpCost: 1, manaCost: 10, staminaCost: 0,
  costs: { hp: 0, stamina: 0, mana: 10 }, statusEffects: [{ key: "cleansed", duration: 1 }],
};
const strike = fighter.active.find(skill => skill.actionType === "physical");

test("action-type preferences apply when a skill omits its category tag", () => {
  const untaggedPhysical = {
    id: "untagged-physical-skill",
    name: "Untagged Physical Skill",
    kind: "active",
    actionType: "physical",
    tags: ["assassin", "single_target"]
  };
  assert.equal(S.preferenceScore(untaggedPhysical, { physical: 100 }), 100,
    "physical skill preference must apply even when the skill has no physical tag");
  assert.equal(S.preferenceScore(untaggedPhysical, { physical: 0 }), 0);
});
test("healing skills are only eligible when the selected ally actually needs healing", () => {
  const urgent = {
    distance: 1, allyNeedsHealing: true, allyHpRatio: 0.35, allyCritical: false,
    mana: 100, stamina: 100, bp: 8, bpReserve: 0,
  };
  const healthy = { ...urgent, allyHpRatio: 0.98, allyNeedsHealing: false };
  assert.ok(Number.isFinite(S.tacticalSkillScore(healingWave, healer.skillPreferences, urgent)));
  assert.equal(S.tacticalSkillScore(healingWave, healer.skillPreferences, healthy), -Infinity);
});

test("buff skills require the exact missing effect on the chosen recipient", () => {
  const base = {
    distance: 1, hasUsefulBuffTarget: true, allyNeedsBuff: true,
    mana: 100, stamina: 100, bp: 8, bpReserve: 0,
  };
  assert.ok(Number.isFinite(S.tacticalSkillScore(haste, support.skillPreferences, { ...base, targetStatuses: [] })));
  assert.equal(S.tacticalSkillScore(haste, support.skillPreferences, { ...base, targetStatuses: ["hastened"] }), -Infinity);
});

test("cleanse skills are rejected when the chosen ally has no removable negative effect", () => {
  const base = { distance: 1, mana: 100, stamina: 100, bp: 8, bpReserve: 0 };
  assert.ok(Number.isFinite(S.tacticalSkillScore(purge, support.skillPreferences, { ...base, allyHasNegativeStatus: true })));
  assert.equal(S.tacticalSkillScore(purge, support.skillPreferences, { ...base, allyHasNegativeStatus: false }), -Infinity);
});

test("BP reserves prevent a skill from consuming points needed for another action", () => {
  const skill = { ...strike, bpCost: 2, manaCost: 0, staminaCost: 0 };
  const base = { distance: 1, targetPresent: true, targetMaxHp: 100, weaponDamage: 20, mana: 100, stamina: 100, bp: 3, bpReserve: 2 };
  assert.equal(S.tacticalSkillScore(skill, fighter.skillPreferences, base), -Infinity);
  assert.ok(Number.isFinite(S.tacticalSkillScore({ ...skill, bpCost: 1 }, fighter.skillPreferences, base)));
});

test("mana reserves are checked before selecting a spell", () => {
  const spell = { ...healer.active.find(skill => skill.actionType === "spell"), manaCost: 20, staminaCost: 0, bpCost: 1 };
  const situation = { distance: 1, targetPresent: true, targetMaxHp: 100, staffRating: 100, mana: 30, manaReserve: 15, stamina: 100, bp: 8, bpReserve: 1 };
  assert.equal(S.tacticalSkillScore(spell, healer.skillPreferences, situation), -Infinity);
});

test("stamina reserves are checked before selecting physical skills", () => {
  const physical = {
    ...strike, staminaCost: 20, manaCost: 0, bpCost: 1,
    costs: { hp: 0, stamina: 20, mana: 0 },
  };
  const situation = { distance: 1, targetPresent: true, targetMaxHp: 100, weaponDamage: 20, mana: 100, stamina: 30, staminaReserve: 15, bp: 8, bpReserve: 1 };
  assert.equal(S.tacticalSkillScore(physical, fighter.skillPreferences, situation), -Infinity);
});

test("leader caution and aggression influence tactical action selection", () => {
  const supportSituation = {
    distance: 1, allyNeedsHealing: true, allyHpRatio: 0.7, allyCritical: false,
    mana: 100, stamina: 100, bp: 8, bpReserve: 0,
  };
  const attackSituation = {
    distance: 1, targetPresent: true, targetMaxHp: 100, targetDangerous: true,
    targetPriority: 1, targetRankScore: 0, weaponDamage: 20,
    mana: 100, stamina: 100, bp: 8, bpReserve: 0,
  };
  const actions = [
    { skill: healingWave, target: { id: "wounded" }, situation: supportSituation },
    { skill: strike, target: { id: "threat" }, situation: attackSituation },
  ];
  const individualPreferences = { physical_fighter: 100, physical: 100, offensive: 100, support: 0, defensive: 0, healing: 0 };
  const attackScore = S.tacticalSkillScore(strike, individualPreferences, attackSituation);
  const healScore = S.tacticalSkillScore(healingWave, individualPreferences, supportSituation);
  assert.ok(attackScore > healScore, "the member's own physical-fighter preferences should favor attacking in this non-emergency situation");
  const cautiousOrders = { aggressiveness: 0, caution: 100, tacticalIntelligence: 50, objectivePriority: 50 };
  const aggressiveOrders = { aggressiveness: 100, caution: 0, tacticalIntelligence: 100, objectivePriority: 50 };
  const cautiousAttackCount = Array.from({ length: 300 }, (_, seed) =>
    S.chooseTacticalAction(actions, individualPreferences, cautiousOrders, 0.95, seed)
  ).filter(action => action?.skill.id === strike.id).length;
  const aggressiveAttackCount = Array.from({ length: 300 }, (_, seed) =>
    S.chooseTacticalAction(actions, individualPreferences, aggressiveOrders, 0.95, seed)
  ).filter(action => action?.skill.id === strike.id).length;
  const independentAttackCount = Array.from({ length: 100 }, (_, seed) =>
    S.chooseTacticalAction(actions, individualPreferences, cautiousOrders, 0, seed)
  ).filter(action => action?.skill.id === strike.id).length;
  assert.ok(aggressiveAttackCount > cautiousAttackCount,
    "aggressive leadership should increase attack selection frequency relative to cautious leadership");
  assert.ok(independentAttackCount >= 80, "with no leader influence, the member's own class preference should dominate most decisions");
});

test("Basic Attack is a selectable action costing 1 BP and 3 stamina", () => {
  const basicAttack = {
    id: "basic_attack", name: "Basic Attack", kind: "active", isBasicAttack: true,
    actionType: "physical", range: 1, accuracy: 100, damageMultiplier: 1,
    bpCost: 1, costs: { hp: 0, stamina: 3, mana: 0 }, baseDamage: 5
  };
  const situation = {
    distance: 1, canUse: true, targetPresent: true, targetMaxHp: 100,
    targetHealthRatio: 1, weaponDamage: 20, baseDamage: 20,
    hp: 100, maxHp: 100, mana: 100, stamina: 3, bp: 1,
    bpReserve: 0, staminaReserve: 0, resourceConservation: 50
  };
  const score = S.tacticalSkillScore(basicAttack, fighter.skillPreferences, situation);
  assert.ok(Number.isFinite(score), "Basic Attack is eligible with exactly its required resources");
  assert.equal(S.tacticalSkillScore(basicAttack, fighter.skillPreferences, { ...situation, stamina: 2 }), -Infinity);
  assert.equal(S.tacticalSkillScore(basicAttack, fighter.skillPreferences, { ...situation, bp: 0 }), -Infinity);
  const chosen = S.chooseTacticalAction(
    [{ skill: basicAttack, target: { id: "basic-target" }, situation }],
    fighter.skillPreferences, { aggressiveness: 50, caution: 50 }, 0, 17
  );
  assert.equal(chosen?.skill.id, "basic_attack");
});

