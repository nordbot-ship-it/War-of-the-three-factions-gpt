const test = require("node:test");
const assert = require("node:assert/strict");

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
