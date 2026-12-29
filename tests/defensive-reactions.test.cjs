const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../items.js");
require("../data/monster_catalogue.js");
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

test("a same-tile guardian blocks for a teammate and pays the stamina cost", () => {
  const attacker = { id: "attacker", damage: 20, hp: 100, maxHp: 100, stats: {} };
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
      physicalMissPenalty: false, incomingDamage: 40, guardians: [guardian],
    });
    assert.equal(result.reaction, "guardian_block");
    assert.equal(result.guardianBlock, true);
    assert.equal(result.outcome, "perfect_block");
    assert.equal(target.stamina, 0, "the protected character pays no stamina");
    assert.equal(guardian.stamina, 94, "the guardian pays the block stamina");
  } finally { Math.random = original; }
});

test("a guardian on another tile cannot spend stamina to protect this target", () => {
  const target = {
    id: "protected", role: "healer", position: { x: 3, y: 4 },
    hp: 100, maxHp: 100, stamina: 0, maxStamina: 100,
  };
  const guardian = {
    id: "guardian", role: "tank", className: "Tank", status: "active",
    position: { x: 4, y: 4 }, hp: 100, maxHp: 100, stamina: 100, maxStamina: 100,
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 100 } },
  };
  const result = E.resolveDefensiveReaction({ id: "attacker", damage: 10, hp: 100, maxHp: 100 }, target, {
    incomingDamage: 40, guardians: [guardian],
  });
  assert.equal(result.reaction, "none");
  assert.equal(target.stamina, 0);
  assert.equal(guardian.stamina, 100);
});

test("an exhausted guardian cannot block or spend stamina for a teammate", () => {
  const target = { id: "protected", role: "healer", position: { x: 2, y: 2 }, hp: 100, maxHp: 100, stamina: 0, maxStamina: 100 };
  const guardian = {
    id: "guardian", role: "tank", status: "active", position: { x: 2, y: 2 },
    hp: 100, maxHp: 100, stamina: 5, maxStamina: 100,
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 100 } },
  };
  const result = E.resolveDefensiveReaction({ id: "attacker", damage: 10, hp: 100, maxHp: 100 }, target, {
    incomingDamage: 40, guardians: [guardian],
  });
  assert.equal(result.reaction, "none");
  assert.equal(target.stamina, 0);
  assert.equal(guardian.stamina, 5);
});

test("the target keeps its own more favorable evade instead of using a weak guardian block", () => {
  const target = {
    id: "protected", className: "Rogue", role: "rogue", rank: "A", baseSpeed: 100,
    position: { x: 2, y: 2 }, hp: 100, maxHp: 100, stamina: 100, maxStamina: 100,
    statRanks: { Body: "A", Speed: "A", Evasion: "A" },
    stealthTier: 1, stealthActive: true, stealthSource: "skill",
    playstyle: { action_preferences: { dodge: 100, block: 0, parry: 0 } },
    equipment: { weapon: { weaponType: "Dagger", blockValue: 0, parryAgility: 0 } },
  };
  const guardian = {
    id: "guardian", role: "melee", defensiveRole: true, status: "active",
    position: { x: 2, y: 2 }, hp: 100, maxHp: 100, stamina: 100, maxStamina: 100,
    stats: { speed: 0, evasion: 0 },
    playstyle: { action_preferences: { block: 0 } },
    equipment: { weapon: { weaponType: "Dagger", blockValue: 0, parryAgility: 0 } },
  };
  const original = Math.random;
  Math.random = () => 0;
  try {
    const result = E.resolveDefensiveReaction({ id: "attacker", damage: 10, hp: 100, maxHp: 100 }, target, {
      incomingDamage: 40, hitChance: 70, tracking: 100, projectileProfile: { speed: 20 }, guardians: [guardian],
    });
    assert.equal(result.reaction, "dodge");
    assert.equal(target.stamina, 90);
    assert.equal(guardian.stamina, 100);
  } finally { Math.random = original; }
});

test("an assigned frontline defensive role qualifies for guardian defense", () => {
  const state = E.createInitialState({ id: "guardian-role", country: "Test", lat: 0, lng: 0 });
  const unit = { id: "frontliner", status: "active", role: "melee", formation: "frontline", behaviors: [] };
  state.units.push(unit);
  E.setUnitDefensiveRole(state, unit.id, true);
  assert.equal(unit.defensiveRole, true);
  E.setUnitDefensiveRole(state, unit.id, false);
  assert.equal(unit.defensiveRole, false);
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
  const swordItem = window.GameItemCatalog.get("f-bronze-short-sword");
  const daggerItem = window.GameItemCatalog.get("f-bronze-dagger");
  assert.equal(swordItem.name, "Bronze Sword and Shield");
  assert.equal(swordItem.weaponType, "Sword and Shield");
  assert.equal(swordItem.blockValue, 100);
  assert.ok(swordItem.blockValue > daggerItem.blockValue);
  assert.ok(daggerItem.parryAgility > swordItem.parryAgility);
});


test("bilateral arm and hand injuries accumulate to a 50 percent penalty per side", () => {
  const unit = { id: "injured", baseMaxHp: 100, maxHp: 100 };
  E.initializeBodyParts(unit);
  for (const part of ["leftArm", "leftHand"]) {
    unit.bodyParts[part].hp = 0;
    unit.bodyParts[part].obliterated = true;
  }
  let effects = E.localizedInjuryEffects(unit);
  assert.equal(effects.leftArmHand, .5);
  assert.equal(effects.meleeDamageMultiplier, .5,
    "losing one full arm-and-hand pair reduces physical output by only that side's 50 percent");

  for (const part of ["rightArm", "rightHand"]) {
    unit.bodyParts[part].hp = 0;
    unit.bodyParts[part].obliterated = true;
  }
  effects = E.localizedInjuryEffects(unit);
  assert.equal(effects.rightArmHand, .5);
  assert.equal(effects.meleeDamageMultiplier, 0,
    "losing both pairs cumulatively removes all weapon damage output");
  assert.equal(effects.weaponHandlingPenalty, 100);
});

test("bilateral leg and foot injuries accumulate to a 50 percent movement penalty per side", () => {
  const unit = { id: "leg-injured", baseMaxHp: 100, maxHp: 100 };
  E.initializeBodyParts(unit);
  for (const part of ["leftLeg", "leftFoot"]) {
    unit.bodyParts[part].hp = 0;
    unit.bodyParts[part].obliterated = true;
  }
  let effects = E.localizedInjuryEffects(unit);
  assert.equal(effects.leftLegFoot, .5);
  assert.equal(effects.speedMultiplier, .5);
  assert.equal(effects.dodgePenalty, 50);

  for (const part of ["rightLeg", "rightFoot"]) {
    unit.bodyParts[part].hp = 0;
    unit.bodyParts[part].obliterated = true;
  }
  effects = E.localizedInjuryEffects(unit);
  assert.equal(effects.rightLegFoot, .5);
  assert.equal(effects.speedMultiplier, 0);
  assert.equal(effects.dodgePenalty, 100);
});

test("physical block score uses weapon and physical block rating, never speed or evasion", () => {
  const slow = {
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 40 } },
    physicalBlockRating: 25, magicalBlockRating: 10,
    stats: { speed: 1, evasion: 2 }
  };
  const fast = {
    equipment: { weapon: { weaponType: "Sword and Shield", blockValue: 40 } },
    physicalBlockRating: 25, magicalBlockRating: 10,
    stats: { speed: 100, evasion: 100 }
  };
  assert.equal(E.blockScoreBase(slow, "melee"), E.blockScoreBase(fast, "melee"));
  assert.equal(E.blockScoreBase(slow, "melee") - E.blockScoreBase(slow, "magic"), 15,
    "physical attacks use physical block rating, magical attacks use magical block rating");
});

test("flat weapons and staff bonuses use separate damage conversions", () => {
  const unit = { id: "damage-test", rank: "E", statRanks: { Power: "E", Magic: "E" }, equipment: {} };
  const dagger = E.createWeapon("Bronze Dagger", "F", 1000, { weaponType: "Dagger" });
  E.equipGear(unit, "weapon", dagger);
  assert.equal(E.weaponEffectiveRating(dagger), 1000);
  assert.equal(E.weaponFlatDamage(unit), 10);
  assert.equal(E.physicalAttackPower(unit, 1), 11,
    "Human base damage one plus a 1000-rated weapon gives eleven");
  assert.equal(E.physicalAttackPower(unit, 1.2), 13,
    "A 120 percent skill rounds 13.2 to thirteen");
  assert.equal(E.weaponDamageMultiplier(unit, "melee"), 1,
    "physical weapons add flat damage and never multiply it");

  const staff = E.createStaff("Test Staff", "F", 1000);
  E.equipGear(unit, "staff", staff);
  assert.equal(E.staffEffectMultiplierFor(unit), 1.1);
  assert.equal(E.spellAttackPower(unit, 40), 44,
    "E-rank Magic uses the existing stat-rank output formula and a 1000-rated staff adds ten percent");
  assert.equal(E.weaponDamageMultiplier(unit, "magic"), 1.1);
});

test("creatures without humanoid weapon anatomy cannot equip weapons or staffs", () => {
  const slime = { id: "slime-test", unitKey: "slime", isHumanoid: false, canUseWeapons: false, equipment: {} };
  const dagger = E.createWeapon("Bronze Dagger", "F", 1000, { weaponType: "Dagger" });
  const staff = E.createStaff("Test Staff", "F", 1000);
  assert.equal(E.unitCanUseWeapons(slime), false);
  assert.throws(() => E.equipGear(slime, "weapon", dagger), /cannot use humanoid weapons/i);
  assert.throws(() => E.equipGear(slime, "staff", staff), /cannot use humanoid weapons/i);
});

test("martial artists receive a Martial Gauntlet preferred loadout", () => {
  const martialArtist = {
    id: "martial-artist", className: "Martial Artist", classRank: "F",
    isHumanoid: true, canUseWeapons: true, equipment: {}
  };
  const weapon = E.assignPreferredWeaponLoadout(martialArtist);
  assert.ok(weapon);
  assert.equal(weapon.weaponType, "Martial Gauntlet");
  assert.equal(martialArtist.equipment.weapon.weaponType, "Martial Gauntlet");
});


test("Demon Lord Body and Magic investment increase physical and spell damage", () => {
  const lord = {
    id: "player", isDemonLord: true, raceChosen: true, rank: "E", overallRank: "E",
    baseDamage: 5, damage: 5,
    stats: { Body: "E", Magic: "E", Knowledge: "E", Creation: "E", Alchemy: "E" },
    statInvestment: { Body: 0, Magic: 0 },
    equipment: {}
  };
  const physicalBefore = E.physicalAttackPower(lord, 1);
  const spellBefore = E.spellAttackPower(lord, 40);
  lord.statInvestment.Body = 100;
  lord.statInvestment.Magic = 100;
  const physicalAfter = E.physicalAttackPower(lord, 1);
  const spellAfter = E.spellAttackPower(lord, 40);
  assert.ok(physicalAfter > physicalBefore, "Body investment must increase Power damage");
  assert.ok(spellAfter > spellBefore, "Magic investment must increase spell damage");
});


test("Mana controls the duration of applied buffs, debuffs, and control effects without staff duration bonuses", () => {
  const unit = {
    id: "duration-test", rank: "E", overallRank: "E",
    statRanks: { Magic: "E", Mana: "E", Knowledge: "E", Body: "E", Power: "E" },
    equipment: { staff: { kind: "staff", weaponType: "Staff", rank: "F", rating: 1000 } }
  };
  const magicControl = { actionType: "control", durationScalingStat: "mana" };
  const utilityShout = { actionType: "support" };
  assert.equal(E.skillEffectDuration(magicControl, unit, 10), 12,
    "E-rank Mana gives a 1.2 duration multiplier, independently of staff rating");
  assert.equal(E.skillEffectDuration(utilityShout, unit, 10), 12,
    "buff duration is governed by Mana even for a non-magical support technique");
  const declaredUtility = { actionType: "support", utilityScalingStat: "knowledge" };
  assert.equal(E.skillEffectDuration(declaredUtility, unit, 10), 12,
    "legacy per-skill Knowledge duration overrides no longer bypass Mana");
});
