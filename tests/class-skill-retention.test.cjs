const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

global.window = {};
require("../skill-system.js");
const S = window.GameSkillSystem;

const catalogue = S.build([
  { id: "fighter", name: "Fighter", rank: "B", category: "Physical Fighter" },
  { id: "mage", name: "Mage", rank: "A", category: "Mage" },
  { id: "s-mage", name: "S Mage", rank: "S", category: "Mage" },
]);

test("skills learned before specialization remain available afterward", () => {
  const unit = { id: "retention-test", classProgression: {
    currentClassId: "fighter", currentClassLevel: 1, characterLevel: 1,
    previousClasses: [], classUnlocks: [{ classId: "fighter", level: 1 }],
    unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: [],
  }};
  S.advance(unit, 20, catalogue);
  const oldSkillIds = [...unit.classProgression.unlockedSkills];
  assert.ok(oldSkillIds.length > 0, "the original class should grant active skills");
  S.specialize(unit, catalogue.classes.mage, catalogue, 50);
  const afterSpecialization = S.getUnlockedSkills(unit, catalogue);
  assert.ok(oldSkillIds.every(id => afterSpecialization.some(skill => skill.id === id)),
    "previous-class active skills must remain executable");
  S.advance(unit, 60, catalogue);
  const afterLevelUp = S.getUnlockedSkills(unit, catalogue);
  assert.ok(afterLevelUp.some(skill => skill.classId === "fighter"));
  assert.ok(afterLevelUp.some(skill => skill.classId === "mage"));
});

test("unlocked ultimate skills are included alongside retained class skills", () => {
  const unit = { classProgression: {
    unlockedSkills: [catalogue.classes.fighter.active[0].id],
    unlockedUltimates: [catalogue.ultimates["Physical Fighter"][0].id],
  }};
  const skills = S.getUnlockedSkills(unit, catalogue);
  assert.deepEqual(skills.map(skill => skill.id), [
    catalogue.classes.fighter.active[0].id,
    catalogue.ultimates["Physical Fighter"][0].id,
  ]);
});


function character(id, currentClassId) {
  return { id, classProgression: {
    currentClassId, currentClassLevel: 1, characterLevel: 1,
    previousClasses: [], classUnlocks: [{ classId: currentClassId, level: 1 }],
    unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: [],
  }};
}

test("the first class active skill unlocks at level 1 and the first passive at level 10", () => {
  const unit = character("level-gates", "fighter");

  const level1 = S.advance(unit, 1, catalogue);
  assert.equal(level1.newSkills.length, 1, "level 1 grants the first active skill");
  assert.equal(level1.newPassives.length, 0, "level 1 grants no passive");

  const level9 = S.advance(unit, 9, catalogue);
  assert.equal(level9.newSkills.length, 0);
  assert.equal(level9.newPassives.length, 0, "no passive is granted before level 10");

  const level10 = S.advance(unit, 10, catalogue);
  assert.equal(level10.newSkills.length, 0, "level 10 no longer grants an active skill");
  assert.equal(level10.newPassives.length, 1, "level 10 grants the first passive");

  const level20 = S.advance(unit, 20, catalogue);
  assert.equal(level20.newSkills.length, 1, "the next active skill remains at level 20");
  assert.equal(unit.classProgression.unlockedSkills.length, 2);
  assert.equal(unit.classProgression.unlockedPassives.length, 1);
});

test("S-rank classes use the same opening unlock levels and retain later milestones", () => {
  const unit = character("s-rank-level-gates", "s-mage");

  S.advance(unit, 1, catalogue);
  assert.equal(unit.classProgression.unlockedSkills.length, 1);
  assert.equal(unit.classProgression.unlockedPassives.length, 0);

  S.advance(unit, 5, catalogue);
  assert.equal(unit.classProgression.unlockedPassives.length, 0);

  S.advance(unit, 10, catalogue);
  assert.equal(unit.classProgression.unlockedPassives.length, 1);
  assert.equal(unit.classProgression.unlockedSkills.length, 1);

  S.advance(unit, 50, catalogue);
  assert.equal(unit.classProgression.unlockedPassives.length, 2, "the later S-rank passive remains at level 50");
  S.advance(unit, 55, catalogue);
  assert.equal(unit.classProgression.unlockedPassives.length, 3, "the later S-rank passive remains at level 55");
});

test("specialization grants the new class active at class level 1 and its passive at class level 10", () => {
  const unit = character("specialization-level-gates", "fighter");
  S.advance(unit, 20, catalogue);

  const oldActiveIds = [...unit.classProgression.unlockedSkills];
  const result = S.specialize(unit, catalogue.classes.mage, catalogue, 50);
  assert.ok(result.active, "specialization grants the new class's first active skill");
  assert.equal(result.passive, undefined, "specialization no longer grants a passive immediately");
  assert.equal(unit.classProgression.unlockedPassives.some(id =>
    S.findSkill(catalogue, id)?.classId === "mage"), false);

  S.advance(unit, 59, catalogue);
  assert.equal(unit.classProgression.unlockedPassives.some(id =>
    S.findSkill(catalogue, id)?.classId === "mage"), false, "new-class level 9 has no passive yet");

  const level60 = S.advance(unit, 60, catalogue);
  assert.equal(level60.newPassives.length, 1);
  assert.equal(level60.newPassives[0].classId, "mage");
  assert.ok(oldActiveIds.every(id => unit.classProgression.unlockedSkills.includes(id)),
    "previous-class active skills remain available");
});

test("legacy characters keep their already-unlocked first skills without duplicate grants", () => {
  const active = catalogue.classes.fighter.active[0];
  const passive = catalogue.classes.fighter.passive[0];
  const unit = { id: "legacy-skill-save", classProgression: {
    currentClassId: "fighter", currentClassLevel: 10, characterLevel: 10,
    previousClasses: [], classUnlocks: [{ classId: "fighter", level: 1 }],
    unlockedSkills: [active.id], unlockedPassives: [passive.id],
    unlockedUltimates: [],
    unlockedMilestones: [
      { level: 5, kind: "passive", skillId: passive.id, classId: "fighter", key: "fighter:5:passive" },
      { level: 10, kind: "active", skillId: active.id, classId: "fighter", key: "fighter:10:active" },
    ],
  }};

  S.advance(unit, 10, catalogue);
  assert.equal(unit.classProgression.unlockedSkills.length, 1);
  assert.equal(unit.classProgression.unlockedPassives.length, 1);
});


test("Veterancy-replaced class skills remain historical but are excluded from usable lists and Inspect", () => {
  const oldActive = catalogue.classes.fighter.active[0];
  const currentActive = catalogue.classes.mage.active[0];
  const oldPassive = catalogue.classes.fighter.passive[0];
  const unit = character("veterancy-replaced-skill-ids", "mage");
  unit.isAdventurer = true;
  unit.classProgression.unlockedSkills = [oldActive.id, currentActive.id];
  unit.classProgression.unlockedPassives = [oldPassive.id];
  unit.classProgression.unlockedUltimates = [];
  unit.classProgression.replacedSkillIds = [oldActive.id, oldPassive.id];

  const usableActivesAndUltimates = S.getUnlockedSkills(unit, catalogue);
  const usablePassives = S.getUnlockedPassives(unit, catalogue);
  assert.ok(unit.classProgression.unlockedSkills.includes(oldActive.id),
    "the old active skill ID remains in career history");
  assert.ok(unit.classProgression.unlockedPassives.includes(oldPassive.id),
    "the old passive skill ID remains in career history");
  assert.ok(unit.classProgression.replacedSkillIds.includes(oldActive.id));
  assert.ok(unit.classProgression.replacedSkillIds.includes(oldPassive.id));
  assert.equal(usableActivesAndUltimates.some(skill => skill.id === oldActive.id), false,
    "a replaced active skill must not be considered usable");
  assert.equal(usablePassives.some(skill => skill.id === oldPassive.id), false,
    "a replaced passive skill must not be considered usable");
  assert.ok(usableActivesAndUltimates.some(skill => skill.id === currentActive.id),
    "the current class skill remains usable");

  const devHtml = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  const inspectSkills = devHtml.slice(devHtml.indexOf("inspectDetailTab==='skills'"));
  assert.match(inspectSkills, /getUnlockedSkills\(inspectEnemy,catalogue\)/,
    "Inspect Active and Ultimate lists must use the canonical usable-skill resolver");
  assert.match(inspectSkills, /getUnlockedPassives\(inspectEnemy,catalogue\)/,
    "Inspect Passive list must use the canonical usable-passive resolver");
  assert.doesNotMatch(inspectSkills, /active=\(progression\.unlockedSkills\|\|\[\]\)\.map\(find\)/,
    "Inspect must not render the raw historical active-skill array");
  assert.doesNotMatch(inspectSkills, /passive=\(progression\.unlockedPassives\|\|\[\]\)\.map\(find\)/,
    "Inspect must not render the raw historical passive-skill array");
});
