const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../class-skill-profiles.js");
require("../skill-system.js");

const encoded = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const source = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
const profiles = window.GameClassSkillProfiles;
const classes = source.classes || [];
const catalogue = window.GameSkillSystem.build(source);
const missing = classes.filter(def => !profiles[String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""))]);
const categoryMismatches = classes.filter(def => {
  const id = String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return profiles[id] && window.GameSkillSystem.categoryOf(def) !== profiles[id].category;
});
const mismatched = classes.filter(def => {
  const id = String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return profiles[id] && profiles[id].className !== (def.class_name || def.name);
});

test("every live class has a matching authored identity profile", () => {
  if (missing.length || mismatched.length) {
    console.log("LIVE_CLASS_ROWS_BEGIN");
    console.log(JSON.stringify(classes.map(def => ({
      id: def.id,
      class_name: def.class_name || def.name,
      broad_category: def.broad_category || def.category,
      rank: def.rank
    }))));
    console.log("LIVE_CLASS_ROWS_END");
  }
  assert.equal(classes.length, 185, "the shipped class catalogue remains 185 entries");
  assert.equal(Object.keys(profiles).length, 185, "the authored identity inventory has 185 rows");
  assert.deepEqual(missing.map(def => def.class_name || def.name), [], "every actual class ID must have an authored identity");
  assert.deepEqual(mismatched.map(def => def.class_name || def.name), [], "identity rows must refer to the exact shipped class name");
  assert.deepEqual(categoryMismatches.map(def => def.class_name || def.name), [], "every authored skill profile must match the live class category");
});

test("every class has ten unique active skills, ten unique passives, and five unique class ultimates", () => {
  assert.equal(Object.keys(catalogue.classes).length, 185);
  for (const roster of Object.values(catalogue.classes)) {
    assert.equal(roster.active.length, 10, roster.className + " active count");
    assert.equal(roster.passive.length, 10, roster.className + " passive count");
    assert.equal(roster.ultimates.length, 5, roster.className + " ultimate count");
    for (const [kind, pool] of [["active", roster.active], ["passive", roster.passive], ["ultimate", roster.ultimates]]) {
      assert.equal(new Set(pool.map(skill => skill.id)).size, pool.length, roster.className + " " + kind + " IDs must be unique");
      assert.equal(new Set(pool.map(skill => skill.name)).size, pool.length, roster.className + " " + kind + " names must be unique");
      assert.ok(pool.every(skill => skill.classId === roster.classId && skill.className === roster.className && skill.kind === kind),
        roster.className + " " + kind + " definitions must belong to the class");
    }
  }
});

test("Mages have no physical or healing skills and Healers have no physical weapon skills", () => {
  for (const roster of Object.values(catalogue.classes)) {
    if (roster.category === "Mage") {
      assert.ok(roster.active.every(skill => !["physical", "ranged"].includes(skill.actionType)), roster.className + " must remain a magical class");
      assert.ok(roster.active.every(skill => !(Number(skill.baseHealing) > 0)), roster.className + " must not be a healer");
    }
    if (roster.category === "Healer") {
      assert.ok(roster.active.every(skill => !["physical", "ranged"].includes(skill.actionType)), roster.className + " must not receive physical weapon skills");
    }
  }
});

test("Aura Knight has eight aura/longsword attacks, two self-buffs, mixed resources, and five Worlds", () => {
  const aura = catalogue.classes.aura_knight;
  assert.ok(aura, "Aura Knight profile exists");
  assert.equal(aura.active.length, 10);
  assert.equal(aura.active.filter(skill => skill.targetMode === "self").length, 2);
  assert.equal(aura.active.filter(skill => ["physical", "ranged"].includes(skill.actionType)).length, 8);
  assert.ok(aura.active.every(skill => skill.actionType !== "support" || skill.targetMode === "self"));
  assert.ok(aura.active.filter(skill => ["physical", "ranged"].includes(skill.actionType))
    .every(skill => Number(skill.staminaCost) > 0 && Number(skill.manaCost) > 0),
  "Aura Knight's sword/aura attacks deliberately spend both stamina and mana");
  assert.equal(aura.ultimates.length, 5);
  assert.deepEqual(aura.ultimates.map(skill => skill.ultimateEffect.kind), [
    "flame_world", "revenge_execution", "absolute_edge_world", "thousand_steps_world", "horizon_blade_world"
  ]);
  assert.equal(aura.ultimates.find(skill => skill.ultimateEffect.kind === "revenge_execution").ultimateEffect.guaranteedKill, true);
});

test("mixed HP, stamina, mana and BP costs are evaluated atomically and HP costs are nonlethal by default", () => {
  const costs = window.GameSkillSystem.resolveSkillCosts({
    kind: "active", hpCost: 12, staminaCost: 20, manaCost: 25, bpCost: 3
  }, { hp: 30, maxHp: 100, stamina: 30, mana: 30, bp: 5 });
  assert.deepEqual(costs, { hp: 12, stamina: 20, mana: 25, bp: 3 });
  const situation = { hp: 30, maxHp: 100, stamina: 30, mana: 30, bp: 5 };
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, situation, costs), true);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, hp: 12 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, mana: 24 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, stamina: 19 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, bp: 2 }, costs), false);
});

test("level 100 unlocks from that class's own ultimate pool while legacy category ultimate IDs remain resolvable", () => {
  const roster = catalogue.classes.aura_knight;
  const unit = {
    id: "aura-level-100", classProgression: {
      currentClassId: roster.classId, currentClassLevel: 99, characterLevel: 99,
      previousClasses: [], classUnlocks: [{ classId: roster.classId, level: 1 }],
      unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
    }
  };
  window.GameSkillSystem.advance(unit, 100, catalogue);
  assert.equal(unit.classProgression.unlockedUltimates.length, 1);
  assert.ok(roster.ultimates.some(skill => skill.id === unit.classProgression.unlockedUltimates[0]));
  assert.ok(window.GameSkillSystem.findSkill(catalogue, catalogue.legacyUltimates["Physical Fighter"][0].id));
});
