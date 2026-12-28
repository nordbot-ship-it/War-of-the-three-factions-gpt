const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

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
require("../class-skill-profiles.js");
require("../skill-system.js");

const classDataPath = path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64");
const encodedCatalogue = fs.readFileSync(classDataPath, "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encodedCatalogue, "base64")).toString("utf8"));
window.GameSkillCatalogue = window.GameSkillSystem.build(classDefinitions);
require("../engine.js");

const E = window.GameEngine;
const classes = Object.values(window.GameSkillCatalogue.classes || {});
const auraKnightClasses = classes.filter(entry =>
  String(entry.className || "").trim().toLowerCase() === "aura knight" &&
  String(entry.rank || "").toUpperCase() === "S"
);
assert.equal(auraKnightClasses.length, 1, "the shipped catalogue must contain one S-rank Aura Knight");
const auraKnight = auraKnightClasses[0];
const startingSkills = auraKnight.active;

function createState(playerProfile) {
  return E.createInitialState({
    id: "player-creation-test-territory",
    country: "Test Country",
    countryId: "test-country",
    lat: 1,
    lng: 2,
    ...(playerProfile ? { playerProfile } : {})
  });
}

test("S-rank Aura Knight provides exactly ten unique active starting-skill choices", () => {
  assert.ok(Array.isArray(startingSkills));
  assert.equal(startingSkills.length, 10);
  assert.equal(new Set(startingSkills.map(skill => skill.id)).size, 10);
  for (const skill of startingSkills) {
    assert.equal(skill.kind, "active");
    assert.equal(skill.classId, auraKnight.classId);
    assert.equal(skill.className, "Aura Knight");
    assert.ok(skill.name);
    assert.ok(skill.description);
  }
});

test("new player initialization stores the trimmed name, gender, and one full starting active skill", () => {
  const selected = startingSkills[4];
  const state = createState({
    name: "  Vexa Storm  ",
    gender: "Female",
    startingSkillId: selected.id
  });

  assert.equal(state.player.name, "Vexa Storm");
  assert.equal(state.player.gender, "Female");
  assert.equal(state.player.sex, "Female");
  assert.equal(state.player.startingSkillId, selected.id);
  assert.deepEqual(state.player.startingSkill, selected);
  assert.equal(state.player.activeSkills.length, 1);
  assert.deepEqual(state.player.activeSkills[0], selected);
  assert.equal(state.player.activeSkills[0].kind, "active");
});

test("the selected skill and player identity survive the existing save/load round trip", () => {
  const selected = startingSkills[2];
  const original = createState({
    name: "Mordane",
    gender: "Male",
    startingSkillId: selected.id
  });
  const restored = E.load(E.save(original));

  assert.equal(restored.player.name, "Mordane");
  assert.equal(restored.player.gender, "Male");
  assert.equal(restored.player.sex, "Male");
  assert.equal(restored.player.startingSkillId, selected.id);
  assert.deepEqual(restored.player.startingSkill, selected);
  assert.equal(restored.player.activeSkills.length, 1);
  assert.equal(restored.player.activeSkills[0].id, selected.id);
});

test("player initialization rejects blank names, invalid genders, and skills outside the Aura Knight active pool", () => {
  const selected = startingSkills[0];
  assert.throws(() => createState({
    name: "   ",
    gender: "Male",
    startingSkillId: selected.id
  }), /non-empty character name/);
  assert.throws(() => createState({
    name: "Valid Name",
    gender: "Other",
    startingSkillId: selected.id
  }), /Male or Female/);
  assert.throws(() => createState({
    name: "Valid Name",
    gender: "Male",
    startingSkillId: "not-an-aura-knight-active-skill"
  }), /not in the S-rank Aura Knight active-skill pool/);
});

test("legacy and direct engine initialization without a profile keeps its safe defaults", () => {
  const state = createState();
  assert.equal(state.player.name, "Demon Lord");
  assert.equal(state.player.gender, "");
  assert.equal(state.player.sex, "");
  assert.equal(state.player.startingSkillId, null);
  assert.equal(state.player.startingSkill, null);
  assert.deepEqual(state.player.activeSkills, []);
});

test("the main flow gates Chaos behind character creation and the dungeon Stats page reads saved player fields", () => {
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dungeon = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");

  assert.match(parent, /<section id="character" class="screen">/);
  assert.match(parent, /\$\('chooseChaos'\)\.onclick=\(\)=>beginCharacterCreation\(\)/);
  assert.match(parent, /name="characterGender" value="Male"/);
  assert.match(parent, /name="characterGender" value="Female"/);
  assert.match(parent, /function loadAuraKnightStartingSkillPool\(\)/);
  assert.match(parent, /child\.GameSkillCatalogue\?\.classes/);
  assert.match(parent, /playerProfile:state\.playerProfile\|\|null/);
  assert.match(dungeon, /Character name/);
  assert.match(dungeon, /p\.gender\|\|p\.sex/);
  assert.match(dungeon, /startingSkill\?\.name/);
});

test("Stats page uses compact ordered summary rows and places level requirements and SP in their new locations", () => {
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dungeon = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  const start = dungeon.indexOf("function stats(){");
  const end = dungeon.indexOf("function isDwarfDemonLord()", start);
  assert.ok(start >= 0 && end > start, "Stats renderer should remain a distinct function");
  const stats = dungeon.slice(start, end);

  const primaryStart = stats.indexOf('class="stats-summary-row stats-summary-primary"');
  const secondaryStart = stats.indexOf('class="stats-summary-row stats-summary-secondary"');
  const requirementsStart = stats.indexOf("${levelRequirements}", secondaryStart);
  assert.ok(primaryStart >= 0 && secondaryStart > primaryStart && requirementsStart > secondaryStart);

  const primary = stats.slice(primaryStart, secondaryStart);
  const primaryLabels = [
    "Demon Lord Level",
    "Territories Owned",
    "XP",
    "Stamina",
    "Mana"
  ];
  let lastIndex = -1;
  for (const label of primaryLabels) {
    const index = primary.indexOf(label);
    assert.ok(index > lastIndex, label + " should appear in the required first-row order");
    lastIndex = index;
  }

  const secondary = stats.slice(secondaryStart, requirementsStart);
  const secondaryLabels = ["Player Kills", "Monster Kills", "Total Vassals"];
  lastIndex = -1;
  for (const label of secondaryLabels) {
    const index = secondary.indexOf(label);
    assert.ok(index > lastIndex, label + " should appear in the required second-row order");
    lastIndex = index;
  }
  assert.match(secondary, /\$\{\(state\.vassals\|\|\[\]\)\.length\}/);

  assert.doesNotMatch(stats, /Mana Transfer|Stamina, Mana & Rest/);
  assert.ok(stats.indexOf("stats-level-requirements") < stats.indexOf("raceSelectionCard"));
  assert.match(stats, /Stats Allocation<\/h3><div class="stats-points-balance">[\s\S]*?\$\{p\.sp\}/);
  assert.doesNotMatch(primary, /Stat points/);
  assert.match(stats, /data-invest-stat=/, "per-attribute investment controls remain");

  assert.match(dungeon, /\.stats-summary-primary\{grid-template-columns:repeat\(5,minmax\(0,1fr\)\)\}/);
  assert.match(dungeon, /\.stats-summary-secondary\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(parent, /dev\.html\?v=[^"']+/, "the refreshed dungeon UI should use a cache-busting version token");
});
