const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  },
  GameSkillCatalogue: {
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
      classId: "base-creature-test-" + rank,
      className: "Base Creature Test " + rank,
      rank,
      category: "Physical Fighter"
    }]))
  }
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
  assert.equal(templates.human.damage, 8);
  assert.equal(templates.human.speed, 25);
  assert.equal(templates.human.range, 1);
  assert.equal(templates.human.size, 1);

  assert.equal(templates.demon_lord.isBaseCharacterTemplate, true);
  assert.equal(templates.demon_lord.isDemonLord, true);
  assert.equal(templates.demon_lord.summonable, false);
  assert.equal(templates.demon_lord.baseXP, 3000);
  assert.equal(templates.demon_lord.hp, 100);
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
