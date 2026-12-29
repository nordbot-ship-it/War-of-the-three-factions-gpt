const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../items.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
const encoded = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const source = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
window.GameSkillCatalogue = window.GameSkillSystem.build(source);
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");

const E = window.GameEngine;
const S = window.GameSkillSystem;

function combatant(equipment = {}) {
  return {
    id: "dual-wield-test",
    name: "Dual Wield Test",
    status: "active",
    role: "fighter",
    className: "Fighter",
    rank: "A",
    overallRank: "A",
    hp: 100,
    maxHp: 100,
    stamina: 100,
    maxStamina: 100,
    mana: 100,
    maxMana: 100,
    baseSpeed: 20,
    baseDamage: 10,
    equipment,
    statRanks: { Magic: "A", Mana: "A", Body: "A", Power: "A", Knowledge: "A" },
    statInvestment: { Magic: 10, Mana: 10, Body: 10, Power: 10, Knowledge: 10 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
  };
}

test("each equipped hand uses its own 65-percent rating and never adds the two ratings together", () => {
  const right = { id: "right-long-sword", kind: "weapon", weaponType: "Long Sword", rating: 1000 };
  const left = { id: "left-long-sword", kind: "weapon", weaponType: "Long Sword", rating: 400 };
  const unit = combatant({ weapon: right, offHand: left });

  assert.equal(E.isDualWielding(unit), true);
  assert.equal(E.effectiveHandRating(unit, right), 650);
  assert.equal(E.effectiveHandRating(unit, left), 260);
  assert.equal(E.weaponFlatDamage(unit), 6.5, "ordinary attacks use the right hand only");
  assert.equal(E.staffRatingFor(unit), 0);
  assert.equal(E.weaponFlatDamage(unit, "left"), 2.6, "an explicit left-hand attack uses only the left rating");
  assert.equal(E.physicalAttackPower(unit, 1, 1), 16.5,
    "ordinary attacks add only the right-hand weapon contribution to base damage");
});

test("the right hand is the default and the left hand is usable only by an explicit compatible skill", () => {
  const right = { id: "right-pistol", kind: "weapon", weaponType: "Pistol", rating: 500 };
  const left = { id: "left-axe", kind: "weapon", weaponType: "Axe", rating: 300 };
  const unit = combatant({ weapon: right, offHand: left });
  const menace = window.GameSkillCatalogue.classes.menace;
  const leftSkill = menace.active.find(skill => skill.weaponHand === "left");

  assert.ok(leftSkill, "Menace has explicitly authored off-hand actions");
  assert.equal(E.skillWeaponForHand(unit).id, right.id);
  assert.equal(E.skillWeaponForHand(unit, "left").id, left.id);
  assert.equal(E.skillWeaponAvailable(unit, leftSkill), true);

  const noOffHand = combatant({ weapon: right });
  assert.equal(E.skillWeaponAvailable(noOffHand, leftSkill), false);
  const wrongType = combatant({ weapon: right, offHand: { ...left, weaponType: "Long Sword" } });
  assert.equal(E.skillWeaponAvailable(wrongType, leftSkill), false);

  const progression = {
    currentClassId: "menace",
    unlockedSkills: [leftSkill.id, menace.active.find(skill => !skill.weaponHand || skill.weaponHand === "right").id],
    unlockedUltimates: [],
    replacedSkillIds: [],
  };
  noOffHand.classProgression = progression;
  const usable = S.getUnlockedSkills(noOffHand, window.GameSkillCatalogue);
  assert.equal(usable.some(skill => skill.id === leftSkill.id), false,
    "an off-hand skill is not offered when there is no compatible left-hand item");
});

test("dual wield applies the ten-point accuracy penalty to melee, ranged, and magical attacks", () => {
  const target = { id: "target", status: "active", hp: 100, maxHp: 100, size: 1, role: "fighter" };
  const single = combatant({ weapon: { kind: "weapon", weaponType: "Long Sword", rating: 500 } });
  const dual = combatant({
    weapon: { kind: "weapon", weaponType: "Long Sword", rating: 500 },
    offHand: { kind: "weapon", weaponType: "Long Sword", rating: 400 },
  });

  for (const category of ["melee", "ranged", "magic", "control", "debuff"]) {
    const oneHanded = E.combatHitChance(single, target, { category, distance: 2, range: 8, light: 1 });
    const twoHanded = E.combatHitChance(dual, target, { category, distance: 2, range: 8, light: 1 });
    assert.equal(oneHanded.modifiers.dualWield, 0, category + " single-hand baseline");
    assert.equal(twoHanded.modifiers.dualWield, -10, category + " dual-wield penalty");
  }
});

test("dual wield reduces both physical and magical tracking by twenty percent", () => {
  const single = combatant({ weapon: { kind: "weapon", weaponType: "Long Sword", rating: 500 } });
  const dual = combatant({
    weapon: { kind: "weapon", weaponType: "Long Sword", rating: 500 },
    offHand: { kind: "weapon", weaponType: "Long Sword", rating: 400 },
  });
  single.statRanks.Magic = "F";single.statInvestment.Magic = 0;
  dual.statRanks.Magic = "F";dual.statInvestment.Magic = 0;
  const oneHanded = E.combatAttributes(single);
  const twoHanded = E.combatAttributes(dual);

  assert.ok(Math.abs(twoHanded.trackingPhysical / oneHanded.trackingPhysical - 0.8) < 0.000001);
  assert.ok(Math.abs(twoHanded.trackingMagic / oneHanded.trackingMagic - 0.8) < 0.000001);
});

test("dual staff ratings apply to the selected hand only, including healing and shielding", () => {
  const right = { id: "right-staff", kind: "staff", weaponType: "Staff", rating: 1000 };
  const left = { id: "left-staff", kind: "staff", weaponType: "Staff", rating: 400 };
  const unit = combatant({ staff: right, offHand: left });
  const healingSkill = { actionType: "support", baseHealing: 100, baseShield: 80 };

  assert.equal(E.staffRatingFor(unit), 650);
  assert.equal(E.staffRatingFor(unit, "right"), 650);
  assert.equal(E.staffRatingFor(unit, "left"), 260);
  assert.equal(E.staffEffectMultiplierFor(unit), 1.065);
  assert.equal(E.staffEffectMultiplierFor(unit, "left"), 1.026);

  const rightValues = S.resolveValues(healingSkill, E.staffRatingFor(unit, "right"), { magicMultiplier: 1 });
  const leftValues = S.resolveValues(healingSkill, E.staffRatingFor(unit, "left"), { magicMultiplier: 1 });
  assert.equal(rightValues.healing, 107);
  assert.equal(rightValues.shield, 85);
  assert.equal(leftValues.healing, 103);
  assert.equal(leftValues.shield, 82);
  assert.ok(rightValues.healing < S.resolveValues(healingSkill, 1000, { magicMultiplier: 1 }).healing,
    "equipping a second staff reduces the right-hand staff contribution rather than stacking both staffs");
});

test("single-hand weapons and staffs retain their full rating", () => {
  const weapon = { id: "one-hand-weapon", kind: "weapon", weaponType: "Long Sword", rating: 777 };
  const staff = { id: "one-hand-staff", kind: "staff", weaponType: "Staff", rating: 900 };
  const weaponUser = combatant({ weapon });
  const staffUser = combatant({ staff });

  assert.equal(E.isDualWielding(weaponUser), false);
  assert.equal(E.effectiveHandRating(weaponUser, weapon), 777);
  assert.equal(E.weaponFlatDamage(weaponUser), 7.77);
  assert.equal(E.isDualWielding(staffUser), false);
  assert.equal(E.staffRatingFor(staffUser), 900);
  assert.equal(E.staffEffectMultiplierFor(staffUser), 1.09);
  assert.equal(E.combatHitChance(weaponUser, { id: "target", hp: 100, maxHp: 100 }, { category: "melee" }).modifiers.dualWield, 0);
});
