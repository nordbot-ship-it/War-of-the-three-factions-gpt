const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../skill-system.js");
const S = window.GameSkillSystem;

const catalogue = S.build([
  { id: "fighter", name: "Fighter", rank: "B", category: "Physical Fighter" },
  { id: "mage", name: "Mage", rank: "A", category: "Mage" },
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
