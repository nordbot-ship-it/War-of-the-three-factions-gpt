const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../items.js");
window.GameSkillCatalogue = {
  classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
    classId: "base-creature-test-" + rank,
    className: "Base Creature Test " + rank,
    rank,
    category: "Physical Fighter"
  }]))
};

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;
const units = E.catalogs.units;
const templates = E.catalogs.characterTemplates;

function createState() {
  return E.createInitialState({
    id: "base-creature-test",
    country: "Test Country",
    countryId: "base-creature-test-country",
    lat: 0,
    lng: 0
  });
}

test("Human and Demon Lord canonical base profiles live in the creature catalogue", () => {
  assert.equal(templates.human.isBaseCharacterTemplate, true);
  assert.equal(templates.human.summonable, false);
  assert.equal(templates.human.baseXP, 50);
  assert.equal(templates.human.hp, 65);
  assert.equal(templates.human.damage, 1);
  assert.equal(templates.human.isHumanoid, true);
  assert.equal(templates.human.canUseWeapons, true);
  assert.equal(templates.human.speed, 25);
  assert.equal(templates.human.range, 1);
  assert.equal(templates.human.size, 1);

  assert.equal(templates.demon_lord.isBaseCharacterTemplate, true);
  assert.equal(templates.demon_lord.isDemonLord, true);
  assert.equal(templates.demon_lord.summonable, false);
  assert.equal(templates.demon_lord.baseXP, 3000);
  assert.equal(templates.demon_lord.hp, 100);
  assert.equal(templates.demon_lord.damage, 5);
  assert.equal(templates.demon_lord.isHumanoid, true);
  assert.equal(templates.demon_lord.canUseWeapons, true);
  assert.equal(templates.demon_lord.size, 1);
  assert.deepEqual(templates.demon_lord.baseResources, { hp: 100, stamina: 100, mana: 100 });

  const races = ["human", "oni", "demonic", "elf", "dwarf", "slime", "beast", "fairy", "vampiric", "dragon", "fallen_angel"];
  assert.equal(window.GameRaceMonsterCatalog.characterTemplateCount, 13);
  for (const race of races) {
    const definition = templates["demon_lord_" + race];
    assert.ok(definition, race + " must have a creature definition");
    assert.equal(definition.isBaseCharacterTemplate, true);
    assert.equal(definition.isDemonLord, true);
    assert.equal(definition.isDemonLordRaceTemplate, true);
    assert.equal(definition.summonable, false);
    assert.equal(definition.demonLordRace, race);
    assert.equal(definition.baseXP, 3000);
    assert.equal(definition.hp, 100);
    assert.equal(definition.damage, 5);
    assert.equal(definition.isHumanoid, true);
    assert.equal(definition.canUseWeapons, true);
    assert.equal(definition.baseResources.hp, 100);
  }
});

test("new Demon Lords initialize all base data and resources from the catalogue", () => {
  const state = createState();
  const player = state.player;
  assert.equal(player.creatureDefinitionId, "demon_lord");
  assert.equal(player.isDemonLord, true);
  assert.equal(player.baseXP, templates.demon_lord.baseXP);
  assert.equal(player.species, templates.demon_lord.species);
  assert.equal(player.size, templates.demon_lord.size);
  assert.equal(player.damage, templates.demon_lord.damage);
  assert.equal(player.range, templates.demon_lord.range);
  assert.equal(player.elementalAffinity, templates.demon_lord.elementalAffinity);
  assert.equal(player.hp, templates.demon_lord.baseResources.hp);
  assert.deepEqual(player.stats, { Body:"E", Magic:"E", Knowledge:"E", Creation:"E", Alchemy:"E" });
  assert.equal(player.baseMaxStamina, 115, "100 base stamina receives the existing 1.15 Demon Lord race multiplier");
  assert.equal(player.baseMaxMana, 115, "100 base mana receives the existing 1.15 Demon Lord race multiplier");
  assert.equal(player.maxHp, templates.demon_lord.baseResources.hp);
  assert.equal(player.maxStamina, 115);
  assert.equal(player.maxMana, 115);
});

test("selecting a Demon Lord race switches to its creature profile for identity, size, and resources", () => {
  const state = createState();
  state.player.level = 3;
  state.player.stats.Body = "C";

  const selected = E.changeDemonLordRace(state, "oni");
  const definition = templates.demon_lord_oni;
  assert.equal(selected.race, "oni");
  assert.equal(state.player.creatureDefinitionId, definition.id);
  assert.equal(state.player.species, definition.species);
  assert.equal(state.player.size, definition.size);
  assert.equal(state.player.baseSpeed, definition.speed);
  assert.equal(state.player.damage, definition.damage);
  assert.equal(state.player.range, definition.range);
  assert.equal(state.player.elementalAffinity, definition.elementalAffinity);
  assert.equal(state.player.baseXP, definition.baseXP);
  assert.equal(state.player.maxHp, 210, "Oni's Body bonus should be applied to its 100 HP base");
  assert.equal(state.player.maxStamina, 252, "Oni species stamina multiplier and racial Body bonus should be applied to the 100-point base");
  assert.equal(state.player.maxMana, 85, "Oni species mana multiplier should be applied to the 100-point base");
});

test("Human and Demon Lord kill XP are read from creature definitions", () => {
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "human", race: "Human", isAdventurer: true, rank: "E" }), 3.75);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "human", race: "Human", isAdventurer: true, rank: "D" }), 5);
  assert.equal(E.calculateKillXP({ unitKey: "human_footman", race: "Human", isAdventurer: true, rank: "D" }), 13.4);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "demon_lord", isDemonLord: true, rank: "E" }), 225);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "demon_lord_oni", isDemonLord: true, rank: "E" }), 225);
  assert.equal(E.calculateKillXP({ isDemonLord: true, race: "Demon Lord", rank: "E" }), 225);
});

test("Human and Demon Lord base-character templates cannot be summoned as dungeon monsters", () => {
  const state = createState();
  for (const key of ["human", "demon_lord", "demon_lord_human", "demon_lord_oni", "demon_lord_dragon"]) {
    assert.equal(units[key], undefined, key + " must not be part of the summonable unit list");
    assert.ok(templates[key], key + " must remain available in the base-character catalogue");
    assert.throws(() => E.summonUnit(state, key, 1, { x: 2, y: 2 }), /Unknown unit type/i, key);
  }
});


test("race summon base forms explicitly carry anatomy and compatible evolutions", () => {
  const baseIds = window.GameRaceMonsterCatalog.creatureIds.filter(id => !/_evo[123]$/.test(id));
  assert.equal(baseIds.length, window.GameRaceMonsterCatalog.baseCreatureCount);
  assert.equal(baseIds.length, 132);
  for (const id of baseIds) {
    const base = units[id];
    assert.ok(base, "missing base summon " + id);
    assert.equal(typeof base.isHumanoid, "boolean", id + " needs explicit humanoid anatomy");
    assert.equal(typeof base.canUseWeapons, "boolean", id + " needs explicit weapon capability");
    assert.equal(base.canUseWeapons, base.isHumanoid, id + " weapon capability must match its anatomy");
    if (base.isHumanoid) {
      assert.equal(base.damage, 1, id + " humanoid base damage");
      assert.equal(base.baseStats.damage, 1, id + " humanoid baseStats damage");
    }
    for (let stage = 1; stage <= 3; stage++) {
      const evolved = units[id + "_evo" + stage];
      assert.ok(evolved, "missing evolution " + id + "_evo" + stage);
      assert.equal(evolved.isHumanoid, base.isHumanoid, id + " evolution anatomy");
      assert.equal(evolved.canUseWeapons, base.canUseWeapons, id + " evolution weapon capability");
      if (base.isHumanoid) {
        assert.equal(evolved.damage, 1, id + " evolved humanoid damage");
        assert.equal(evolved.baseStats.damage, 1, id + " evolved humanoid baseStats damage");
      }
      assert.ok(evolved.damage * E.maxStackForSize(evolved.size) <= 68,
        id + " evolved natural stack output must not exceed the single Primordial Dragon reference");
    }
    assert.ok(base.damage * E.maxStackForSize(base.size) <= 68,
      id + " base natural stack output must not exceed the single Primordial Dragon reference");
  }
  assert.equal(units.slime.damage, 1, "ordinary Slime natural damage must be one");
  assert.equal(units.dragon_primordial.damage, 68, "single-stack Primordial Dragon keeps its high natural damage");
  assert.equal(units.vampiric_ancient.damage, 1, "humanoid Vampire base damage remains one");
});

test("Martial Gauntlets exist across every catalogue material and rank", () => {
  const items = window.GameItemCatalog.list({ kind: "weapon" })
    .filter(item => item.weaponType === "Martial Gauntlet");
  const expected = Object.values(window.GameItemCatalog.rankMaterials)
    .reduce((sum, materials) => sum + materials.length, 0);
  assert.equal(items.length, expected);
  for (const [rank, materials] of Object.entries(window.GameItemCatalog.rankMaterials)) {
    for (const material of materials) {
      assert.ok(items.some(item => item.rank === rank && item.material === material),
        rank + " " + material + " Martial Gauntlet missing");
    }
  }
});

test("class skill profiles provide preferred weapon types for common combat roles", () => {
  const system = window.GameSkillSystem;
  const make = (name, category) => system.makeClassRoster({ class_name: name, rank: "C", category });
  assert.deepEqual(make("Ironwall Tank", "Tank").preferredWeaponTypes.slice(0, 1), ["Sword and Shield"]);
  assert.deepEqual(make("Arcane Mage", "Mage").preferredWeaponTypes, ["Staff", "Wand"]);
  assert.deepEqual(make("Longbow Bowman", "Ranged Fighter").preferredWeaponTypes.slice(0, 3), ["Great Bow", "Recurve Bow", "Short Bow"]);
  assert.deepEqual(make("Adept Martial Artist", "Melee Fighter").preferredWeaponTypes, ["Martial Gauntlet"]);
});


test("class specialization raises the stat profile and changes preferred equipment", () => {
  const system = window.GameSkillSystem;
  const catalogue = system.build([
    { id: "test-f-class", class_name: "Fatebound Fighter", rank: "F", category: "Physical Fighter" },
    { id: "test-a-class", class_name: "Grand Arcanist", rank: "A", category: "Mage" }
  ]);
  const unit = {
    id: "specialization-test", level: 50, rank: "F", overallRank: "F", classRank: "F",
    classId: "test-f-class", className: "Fatebound Fighter",
    statRanks: { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
    statInvestment: { Magic: 7, Mana: 2, Body: 4, Power: 3, Knowledge: 1 },
    equipment: { weapon: window.GameItemCatalog.createInstance("f-bronze-long-sword") },
    classProgression: {
      currentClassId: "test-f-class", currentClassLevel: 50, characterLevel: 50,
      previousClasses: [], classUnlocks: [], unlockedSkills: [], unlockedPassives: [],
      unlockedUltimates: [], unlockedMilestones: []
    }
  };
  system.specialize(unit, catalogue.classes["test-a-class"], catalogue, 50);
  assert.equal(unit.classRank, "A");
  assert.equal(unit.className, "Grand Arcanist");
  for (const stat of ["Magic", "Mana", "Body", "Power", "Knowledge"]) {
    assert.equal(unit.statRanks[stat], "A", stat + " should inherit the A-rank specialization profile");
  }
  assert.equal(unit.statInvestment.Magic, 7, "existing stat investments must be preserved");
  assert.deepEqual(unit.preferredWeaponTypes, ["Staff", "Wand"]);
  const loadout = E.assignPreferredWeaponLoadout(unit, true);
  assert.equal(loadout.kind, "staff");
  assert.equal(unit.equipment.staff.weaponType, "Staff");
  assert.equal(unit.equipment.weapon, null);
});


test("universal starter creatures carry explicit anatomy and humanoid base damage", () => {
  const expected = {
    slime: [false, 1],
    rat: [false, 4],
    bat: [false, 5],
    wolf: [false, 1],
    goblin: [true, 1],
    kobold: [true, 1],
    orc: [true, 1],
    dark_elf: [true, 1]
  };
  for (const [id, [humanoid, damage]] of Object.entries(expected)) {
    const unit = units[id];
    assert.ok(unit, "missing universal base creature " + id);
    assert.equal(unit.isHumanoid, humanoid, id + " humanoid flag");
    assert.equal(unit.canUseWeapons, humanoid, id + " weapon capability");
    assert.equal(unit.damage, damage, id + " base damage");
    assert.equal(unit.baseStats.damage, damage, id + " baseStats damage");
    assert.ok(unit.damage * E.maxStackForSize(unit.size) <= 68,
      id + " natural stack output must remain within the large-single-creature reference");
  }
});

test("S-rank class specialization begins with two S attributes and other A attributes", () => {
  const system = window.GameSkillSystem;
  const catalogue = system.build([
    { id: "test-a-class", class_name: "A Veteran", rank: "A", category: "Physical Fighter" },
    { id: "test-s-class", class_name: "S Grandmaster", rank: "S", category: "Melee Fighter" }
  ]);
  const unit = {
    id: "s-specialization-test", level: 50, rank: "A", overallRank: "A", classRank: "A",
    statRanks: { Magic: "A", Mana: "A", Body: "A", Power: "A", Knowledge: "A" },
    classProgression: {
      currentClassId: "test-a-class", currentClassLevel: 50, characterLevel: 50,
      previousClasses: [], classUnlocks: [], unlockedSkills: [], unlockedPassives: [],
      unlockedUltimates: [], unlockedMilestones: []
    }
  };
  system.specialize(unit, catalogue.classes["test-s-class"], catalogue, 50);
  assert.equal(unit.rank, "S");
  assert.deepEqual(unit.statRanks, { Magic: "S", Mana: "S", Body: "A", Power: "A", Knowledge: "A" });
});
