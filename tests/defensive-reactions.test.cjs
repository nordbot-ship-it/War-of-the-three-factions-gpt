const test = require("node:test");
const assert = require("node:assert/strict");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../engine.js");
const E = window.GameEngine;

test("block score bands use the agreed damage and durability percentages", () => {
  const expected = [
    [0, "block_failed", 1, 150],
    [20, "block_failed", 1, 150],
    [21, "blocked", .8, 80],
    [40, "blocked", .8, 80],
    [41, "blocked", .5, 50],
    [60, "blocked", .5, 50],
    [61, "blocked", .3, 30],
    [80, "blocked", .3, 30],
    [81, "perfect_block", 0, 5],
    [100, "perfect_block", 0, 5],
  ];
  for (const [score, outcome, damage, durability] of expected) {
    const result = E.blockResolutionForScore(score, 100);
    assert.equal(result.outcome, outcome, "score " + score);
    assert.equal(result.damageMultiplier, damage, "damage at score " + score);
    assert.equal(result.durabilityDamageBase, durability, "durability at score " + score);
  }
});

test("tank-style sword-and-shield users can choose block and spend block stamina", () => {
  const target = {
    id: "defender", className: "Tank", stamina: 100, maxStamina: 100,
    playstyle: { action_preferences: { dodge: 0, block: 100, parry: 0 } },
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 100 } },
  };
  const original = Math.random;
  const rolls = [.5, .99];
  Math.random = () => rolls.shift() ?? .99;
  try {
    const result = E.resolveDefensiveReaction({ id: "attacker", damage: 10, hp: 100, maxHp: 100 }, target, { incomingDamage: 100, hitChance: 70, tracking: 20, projectileProfile: { speed: 20 } });
    assert.equal(result.outcome, "perfect_block");
    assert.equal(result.damageMultiplier, 0);
    assert.equal(result.durabilityDamageBase, 5);
    assert.equal(target.stamina, 94);
  } finally { Math.random = original; }
});

test("a failed dodge attempt still consumes stamina", () => {
  const target = {
    id: "defender", className: "Rogue", stamina: 100, maxStamina: 100,
    playstyle: { action_preferences: { dodge: 100, block: 0, parry: 0 } },
    equipment: { weapon: { weaponType: "Dagger", blockValue: 22 } },
  };
  const original = Math.random;
  const rolls = [0, .99];
  Math.random = () => rolls.shift() ?? .99;
  try {
    const result = E.resolveDefensiveReaction({ id: "attacker", damage: 10, hp: 100, maxHp: 100 }, target, { incomingDamage: 100, hitChance: 70, tracking: 20, projectileProfile: { speed: 20 } });
    assert.equal(result.outcome, "dodge_failed");
    assert.equal(target.stamina, 90);
    assert.equal(result.damageMultiplier, 1);
  } finally { Math.random = original; }
});

test("a successful dagger parry counters and pays the dodge-equivalent stamina cost", () => {
  const attacker = { id: "attacker", damage: 20, hp: 100, maxHp: 100, equipment: {} };
  const target = {
    id: "defender", className: "Duelist", damage: 20, hp: 100, maxHp: 100,
    stamina: 100, maxStamina: 100,
    playstyle: { action_preferences: { dodge: 0, block: 0, parry: 100 } },
    equipment: { weapon: { weaponType: "Dagger", blockValue: 22, parryAgility: 24 } },
  };
  const original = Math.random;
  const rolls = [.99, 0, .5];
  Math.random = () => rolls.shift() ?? .5;
  try {
    const result = E.resolveDefensiveReaction(attacker, target, { incomingDamage: 100, hitChance: 70, tracking: 20, projectileProfile: { speed: 20 } });
    assert.equal(result.outcome, "parried");
    assert.ok(result.counterDamage > 0);
    assert.ok(attacker.hp < 100);
    assert.equal(target.stamina, 90);
  } finally { Math.random = original; }
});

test("weapon catalogue renames short swords to sword and shield and exposes block values", () => {
  global.window.GameItemCatalog = {
    get: id => ({ id, kind: "weapon", weaponType: "Sword and Shield" }),
    list: () => [{ id: "test", kind: "weapon", weaponType: "Sword and Shield" }],
    register: () => null, createInstance: () => null,
  };
  const sword = E.defensiveWeaponProfile({ equipment: { weapon: { weaponType: "Sword and Shield" } } });
  const dagger = E.defensiveWeaponProfile({ equipment: { weapon: { weaponType: "Dagger" } } });
  assert.equal(sword.blockValue, 100);
  assert.ok(sword.blockValue > dagger.blockValue);
  assert.ok(dagger.agility > sword.agility);
});
