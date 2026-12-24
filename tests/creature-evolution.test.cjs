const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  }
};

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");

const E = window.GameEngine;

function summon(rootId, race, creationRank = "S") {
  const state = E.createInitialState({ id: "evolution-test", country: "Test", lat: 0, lng: 0 });
  state.player.race = race;
  state.player.stats.Creation = creationRank;
  E.summonUnit(state, rootId, 1, { x: 1, y: 1 }, true);
  return { state, unit: state.units.find(unit => unit.unitKey === rootId) };
}

function rankCount(unit) {
  return Object.values(unit.statRanks || {}).filter(rank => rank === "S").length;
}

function skillIdsExist(unit) {
  const rootId = unit.evolutionRootId || unit.unitKey.replace(/_evo[123]$/, "");
  const units = E.catalogs.units;
  const poolIds = new Set();
  for (const id of [rootId, rootId + "_evo1", rootId + "_evo2", rootId + "_evo3"]) {
    const pools = units[id]?.skillPools || {};
    for (const list of Object.values(pools)) {
      for (const skill of list || []) poolIds.add(skill.id);
    }
  }
  return [...(unit.unlockedPassiveSkillIds || []), ...(unit.unlockedActiveSkillIds || []),
    ...(unit.unlockedUltimateSkillIds || [])].every(id => poolIds.has(id));
}

test("S-rank creature evolves into S+, SS, and SSR at levels 30, 60, and 100", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const expected = [
    { level: 30, name: "Dragon Monarch", rank: "S+", stage: 1, sRanks: 3 },
    { level: 60, name: "Dragon Emperor", rank: "SS", stage: 2, sRanks: 4 },
    { level: 100, name: "World Dragon", rank: "SSR", stage: 3, sRanks: 5 }
  ];

  for (const form of expected) {
    unit.level = form.level - 1;
    const result = E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
    assert.equal(unit.level, form.level);
    assert.equal(unit.name, form.name);
    assert.equal(unit.rank, form.rank);
    assert.equal(unit.evolution, form.stage);
    assert.equal(rankCount(unit), form.sRanks);
    assert.equal(result.evolvedForms.length, 1);
    assert.equal(result.evolvedForms[0].level, form.level);
    assert.equal(unit.evolvesTo, form.stage === 3 ? null : `dragon_ancient_evo${form.stage + 1}`);
    assert.ok(skillIdsExist(unit), "unlocked skill IDs must match the evolved form's skill pools");
  }
});

test("A- and B-rank roots progress into the same in-game S, S+, and SS rank definitions", () => {
  const { unit: aUnit } = summon("human_warcaptain", "human");
  const { unit: bUnit } = summon("dragon_warden", "dragon");

  aUnit.level = 29;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "S");
  assert.equal(rankCount(aUnit), 2);

  aUnit.level = 59;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "S+");
  assert.equal(rankCount(aUnit), 3);

  aUnit.level = 99;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "SS");
  assert.equal(rankCount(aUnit), 4);

  bUnit.level = 29;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "A");
  assert.equal(rankCount(bUnit), 0);

  bUnit.level = 59;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "S");
  assert.equal(rankCount(bUnit), 2);

  bUnit.level = 99;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "S+");
  assert.equal(rankCount(bUnit), 3);
});

test("a creature below rank S still evolves at each level threshold", () => {
  const { unit } = summon("slime", "slime");
  for (const [level, stage, name] of [
    [30, 1, "Gelatinous Mass"],
    [60, 2, "Gluttonous Ooze"],
    [100, 3, "Apex Ooze"]
  ]) {
    unit.level = level - 1;
    E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
    assert.equal(unit.level, level);
    assert.equal(unit.evolution, stage);
    assert.equal(unit.name, name);
    assert.equal(unit.evolvesTo, stage === 3 ? null : `slime_evo${stage + 1}`);
  }
});

test("old saves migrate milestone objects and catch up to the correct evolved form", () => {
  const { state, unit } = summon("dragon_ancient", "dragon");
  unit.level = 60;
  unit.evolution = { unlockedMilestones: [30, 60] };
  unit.statRanks = { Magic: "S", Mana: "S", Body: "S", Power: "S", Knowledge: "S" };

  const loaded = E.load(state);
  const migrated = loaded.units.find(entry => entry.id === unit.id);
  assert.equal(migrated.unitKey, "dragon_ancient_evo2");
  assert.equal(migrated.name, "Dragon Sovereign");
  assert.equal(migrated.evolution, 2);
  assert.equal(migrated.rank, "SS");
  assert.equal(rankCount(migrated), 4);
  assert.deepEqual(migrated.evolutionMilestones, [30, 60]);
  assert.ok(skillIdsExist(migrated));
});

test("creature spawn grants four base actives and one base passive, with no ultimate", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const base = E.catalogs.units.dragon_ancient;
  const baseActive = new Set(base.skillPools.active.map(skill => skill.id));
  const basePassive = new Set(base.skillPools.passive.map(skill => skill.id));

  assert.equal(base.skillPools.passive.length, 10);
  assert.equal(base.skillPools.active.length, 10);
  assert.equal(unit.unlockedActiveSkillIds.length, 4);
  assert.equal(unit.unlockedPassiveSkillIds.length, 1);
  assert.equal(unit.unlockedUltimateSkillIds.length, 0);
  assert.ok(unit.unlockedActiveSkillIds.every(id => baseActive.has(id)));
  assert.ok(unit.unlockedPassiveSkillIds.every(id => basePassive.has(id)));
  assert.equal(new Set(unit.unlockedActiveSkillIds).size, 4);
});

test("each evolution rolls two actives from its own ten-skill pool and one passive from E0", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const root = E.catalogs.units.dragon_ancient;

  unit.level = 29;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e1 = E.catalogs.units.dragon_ancient_evo1;
  assert.equal(unit.unlockedActiveSkillIds.length, 6);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedPassiveSkillIds.length, 2);
  assert.ok(unit.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));

  unit.level = 59;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e2 = E.catalogs.units.dragon_ancient_evo2;
  assert.equal(unit.unlockedActiveSkillIds.length, 8);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e2.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedPassiveSkillIds.length, 3);
  assert.equal(new Set(unit.unlockedPassiveSkillIds).size, 3);
  assert.ok(unit.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));

  unit.level = 99;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e3 = E.catalogs.units.dragon_ancient_evo3;
  assert.equal(e3.skillPools.active.length, 10, "final forms still have ten possible active skills");
  assert.equal(unit.unlockedActiveSkillIds.length, 8, "final evolution does not grant two more active skills");
  assert.equal(unit.unlockedPassiveSkillIds.length, 3, "final evolution does not grant a fourth passive");
  assert.equal(unit.unlockedUltimateSkillIds.length, 1);
  assert.ok(root.skillPools.ultimate.some(skill => skill.id === unit.unlockedUltimateSkillIds[0]));
  assert.ok(skillIdsExist(unit));
});

test("all 560 creature forms have ten active and passive options and retain their E0 ultimate pool", () => {
  const units = E.catalogs.units;
  const all = Object.values(units);
  assert.equal(all.length, 560);

  for (const form of all) {
    const root = units[form.evolutionRootId];
    assert.ok(root, form.id + " has a base root");
    assert.equal(form.skillPools.passive.length, 10, form.id + " passive options");
    assert.equal(form.skillPools.active.length, 10, form.id + " active options");
    assert.ok(form.skillPools.ultimate.length > 0, form.id + " ultimate options");
    assert.deepEqual(
      form.skillPools.passive.map(skill => skill.id),
      root.skillPools.passive.map(skill => skill.id),
      form.id + " uses only its E0 passive pool"
    );
    assert.deepEqual(
      form.skillPools.ultimate.map(skill => skill.id),
      root.skillPools.ultimate.map(skill => skill.id),
      form.id + " uses only its E0 ultimate pool"
    );
    assert.equal(new Set(form.skillPools.active.map(skill => skill.id)).size, 10);
  }
});

test("default creatures inherit an existing lineage ultimate pool", () => {
  for (const id of ["slime", "rat", "bat", "wolf", "goblin", "kobold", "orc", "dark_elf"]) {
    const root = E.catalogs.units[id];
    const source = E.catalogs.units[root.ultimateSkillSourceId];
    assert.ok(source, id + " has a source lineage");
    assert.deepEqual(
      root.skillPools.ultimate.map(skill => skill.id),
      source.skillPools.ultimate.map(skill => skill.id),
      id + " uses the existing lineage ultimate skills"
    );
  }
});

test("old stage-prefixed skill IDs migrate to E0 IDs and receive missing evolution unlocks", () => {
  const { state, unit } = summon("dragon_ancient", "dragon");
  unit.unitKey = "dragon_ancient_evo2";
  unit.name = "Dragon Emperor";
  unit.level = 60;
  unit.evolution = 2;
  unit.evolutionRootId = "dragon_ancient";
  unit.unlockedPassiveSkillIds = ["dragon_ancient_evo2_passive_4"];
  unit.unlockedActiveSkillIds = [
    "dragon_ancient_evo2_active_1",
    "dragon_ancient_evo2_active_2",
    "dragon_ancient_evo2_active_3",
    "dragon_ancient_evo2_active_4"
  ];
  unit.unlockedUltimateSkillIds = [];

  const loaded = E.load(state);
  const migrated = loaded.units.find(entry => entry.id === unit.id);
  const root = E.catalogs.units.dragon_ancient;
  const e1 = E.catalogs.units.dragon_ancient_evo1;
  const e2 = E.catalogs.units.dragon_ancient_evo2;

  assert.equal(migrated.unitKey, "dragon_ancient_evo2");
  assert.equal(migrated.unlockedActiveSkillIds.length, 8);
  assert.equal(migrated.unlockedPassiveSkillIds.length, 3);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => e2.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.ok(migrated.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));
  assert.equal(migrated.unlockedUltimateSkillIds.length, 0);
});

test("evolved forms cannot be summoned directly", () => {
  const { state } = summon("dragon_ancient", "dragon");
  assert.throws(
    () => E.summonUnit(state, "dragon_ancient_evo1", 1, { x: 2, y: 2 }, true),
    /can only be obtained by evolving/
  );
});

test("all catalogue evolution chains contain exactly stages 0 through 3", () => {
  const units = E.catalogs.units;
  const roots = Object.values(units).filter(unit => unit.evolution === 0);
  assert.equal(roots.length, 140);

  for (const root of roots) {
    assert.equal(root.evolvesFrom, null);
    assert.equal(root.evolutionRootId, root.id);
    let previousId = root.id;
    for (let stage = 1; stage <= 3; stage++) {
      const form = units[`${root.id}_evo${stage}`];
      assert.ok(form, `missing ${root.id} evolution stage ${stage}`);
      assert.equal(form.evolution, stage);
      assert.equal(form.evolvesFrom, previousId);
      assert.equal(form.evolutionRootId, root.id);
      assert.equal(form.evolvesTo, stage === 3 ? null : `${root.id}_evo${stage + 1}`);
      previousId = form.id;
    }
  }
});
