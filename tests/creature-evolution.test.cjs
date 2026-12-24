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
  const poolIds = new Set(Object.values(unit.skillPools || {}).flat().map(skill => skill.id));
  return [...(unit.unlockedPassiveSkillIds || []), ...(unit.unlockedActiveSkillIds || []),
    ...(unit.unlockedUltimateSkillIds || [])].every(id => poolIds.has(id));
}

test("S-rank creature evolves into S+, SS, and SSR at levels 30, 60, and 100", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const expected = [
    { level: 30, name: "Elder Dragon", rank: "S+", stage: 1, sRanks: 3 },
    { level: 60, name: "Dragon Sovereign", rank: "SS", stage: 2, sRanks: 4 },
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
