const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const vm = require("node:vm");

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
require("../data/demon_lord_race_skills.js");
require("../class-skill-profiles.js");
require("../skill-system.js");

const classDataPath = path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64");
const encodedCatalogue = fs.readFileSync(classDataPath, "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encodedCatalogue, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classDefinitions);
window.GameSkillCatalogue = window.GameSkillSystem.build(classDefinitions);
require("../engine.js");

const E = window.GameEngine;
const classes = Object.values(window.GameSkillCatalogue.classes || {});
const auraKnightClasses = classes.filter(entry =>
  String(entry.className || "").trim().toLowerCase() === "aura knight" &&
  String(entry.rank || "").toUpperCase() === "S+"
);
assert.equal(auraKnightClasses.length, 1, "the shipped catalogue must contain one S+-rank Aura Knight");
const auraKnight = auraKnightClasses[0];
const startingSkills = auraKnight.active;

const classCatalogueLoaderSource = fs.readFileSync(path.join(__dirname, "..", "class-catalogue.js"), "utf8");

function runClassCatalogueLoader(fetchImpl) {
  const browserWindow = {
    GameClassSkillProfiles: window.GameClassSkillProfiles,
    GameClassCatalogueExtension: window.GameClassCatalogueExtension,
    GameSkillSystem: window.GameSkillSystem
  };
  vm.runInNewContext(classCatalogueLoaderSource, {
    window: browserWindow,
    fetch: fetchImpl,
    atob: value => Buffer.from(value, "base64").toString("binary"),
    Uint8Array,
    Blob,
    DecompressionStream,
    Response,
    setTimeout,
    console
  }, { filename: "class-catalogue.js" });
  return { browserWindow, ready: browserWindow.GameClassCatalogReady };
}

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

test("Aura Knight remains in the class catalogue but is not a new-game starting-skill choice", () => {
  assert.ok(Array.isArray(startingSkills));
  assert.equal(startingSkills.length, 10, "the class catalogue remains available to Adventurers");
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.doesNotMatch(parent, /Choose one starting skill|startingSkillChoices|Aura Knight/i);
});

test("class catalogue retries HTTP 503 and supplies all starting skills from its bundled fallback", async () => {
  let requests = 0;
  const { browserWindow, ready } = runClassCatalogueLoader(async () => {
    requests += 1;
    return { ok: false, status: 503 };
  });

  const catalogue = await ready;
  assert.equal(requests, 3, "the remote catalogue request should use the bounded retry policy");
  assert.equal(catalogue.classes.length, 272);
  assert.equal(browserWindow.GameClassCatalogLoaded, true);
  assert.equal(browserWindow.GameClassCatalogSource, "bundled-fallback");
  assert.match(browserWindow.GameClassCatalogFallbackReason, /503/);

  const matches = Object.values(browserWindow.GameSkillCatalogue.classes).filter(entry =>
    String(entry.className || "").trim().toLowerCase() === "aura knight" &&
    String(entry.rank || "").toUpperCase() === "S+"
  );
  assert.equal(matches.length, 1);
  assert.equal(matches[0].active.length, 10);
  assert.ok(matches[0].active.every(skill => skill.kind === "active" && skill.classId === matches[0].classId));
});

test("class catalogue continues to prefer a valid remote response", async () => {
  let requests = 0;
  const { browserWindow, ready } = runClassCatalogueLoader(async () => {
    requests += 1;
    return { ok: true, status: 200, text: async () => encodedCatalogue };
  });

  const catalogue = await ready;
  assert.equal(requests, 1);
  assert.equal(catalogue.classes.length, 272);
  assert.equal(browserWindow.GameClassCatalogLoaded, true);
  assert.equal(browserWindow.GameClassCatalogSource, "remote");
  assert.equal(browserWindow.GameClassCatalogFallbackReason, null);
});

test("new Demon Lord initialization stores name and gender only", () => {
  const state = createState({ name: "  Vexa Storm  ", gender: "Female" });
  assert.equal(state.player.name, "Vexa Storm");
  assert.equal(state.player.gender, "Female");
  assert.equal(state.player.sex, "Female");
  assert.deepEqual(state.player.activeSkills, []);
  assert.equal(Object.hasOwn(state.player, "startingSkillId"), false);
  assert.equal(Object.hasOwn(state.player, "startingSkill"), false);
  assert.deepEqual(E.demonLordRaceSkillsFor(state.player), [], "E-rank Lords have no unlocked racial skills");
  assert.equal(E.basicAttackSkillFor(state.player).id, "basic_attack");
});

test("name, gender, and empty initial skill roster survive save/load", () => {
  const original = createState({ name: "Mordane", gender: "Male" });
  const restored = E.load(E.save(original));
  assert.equal(restored.player.name, "Mordane");
  assert.equal(restored.player.gender, "Male");
  assert.equal(restored.player.sex, "Male");
  assert.deepEqual(restored.player.activeSkills, []);
  assert.equal(Object.hasOwn(restored.player, "startingSkill"), false);
});

test("legacy Adventurer class skills are not treated as Demon Lord racial abilities", () => {
  const state = createState({ name: "Legacy Class Holder", gender: "Male" });
  state.player.activeSkills = [startingSkills[0]];
  E.startCombat(state, "Legacy class skill isolation", { partySize: 1 });
  const target = state.combat.enemies.find(enemy => enemy.status === "active");
  assert.ok(target);
  assert.deepEqual(E.demonLordRaceSkillsFor(state.player), []);
  assert.throws(() => E.combatAttack(state, target.id, startingSkills[0].id), /not currently unlocked/);
});

test("player Basic Attack costs exactly 1 BP and 3 stamina without skill-only effects", () => {
  const state = createState({ name: "Basic Tester", gender: "Male" });
  E.startCombat(state, "Basic Attack Resource Test", { partySize: 1 });
  const battle = state.combat;
  const target = battle.enemies.find(enemy => enemy.status === "active");
  assert.ok(target);
  for (const enemy of battle.enemies) if (enemy !== target) enemy.status = "defeated";
  target.position = { x: battle.playerPosition.x + 1, y: battle.playerPosition.y };
  battle.playerFacing = "E";
  battle.bp = 5;
  state.player.stamina = 80;
  const staminaBefore = state.player.stamina;
  const manaBefore = state.player.mana;
  const statusBefore = structuredClone(target.statusEffects || []);
  const result = E.combatAttack(state, target.id, "basic_attack");
  assert.equal(result.skillId, "basic_attack");
  assert.equal(result.bpCost, 1);
  assert.equal(battle.bp, 4);
  assert.equal(state.player.stamina, staminaBefore - 3);
  assert.equal(state.player.mana, manaBefore);
  assert.deepEqual(target.statusEffects || [], statusBefore);

  const mage = {
    ...state.player, role: "mage", baseSpellDamage: 5,
    stats: { ...state.player.stats, Magic: "D" },
    equipment: { staff: { kind: "staff", weaponType: "Staff", rating: 0 } }
  };
  const staffBaseDamage = E.basicAttackSkillFor(mage).baseDamage;
  mage.equipment.staff.rating = 1000;
  assert.equal(E.basicAttackSkillFor(mage).baseDamage, staffBaseDamage,
    "staff rating must not multiply Basic Attack damage for Mage/staff users");

  const retainedPassive = window.GameSkillCatalogue.classes.assassin.passive[2];
  state.player.classProgression = { currentClassId: "assassin", unlockedPassives: [retainedPassive.id] };
  const fixedCosts = E.combatSkillCostsFor(state.player, E.basicAttackSkillFor(state.player), 5);
  assert.equal(fixedCosts.costs.bp, 1);
  assert.equal(fixedCosts.costs.stamina, 3,
    "Basic Attack remains exactly three stamina even if an old saved class passive reduces skill costs");
});

test("legacy full skill definitions refresh from the stable class catalogue ID without losing player data", () => {
  const selected = startingSkills[1];
  const state = createState({
    name: "Legacy Skill Holder",
    gender: "Male",
    startingSkillId: selected.id
  });
  const legacyDefinition = {
    ...selected,
    description: "Old saved skill description",
    manaCost: 999,
    obsoleteMetadata: "preserve unrelated legacy fields"
  };
  state.player.activeSkills = [{ ...legacyDefinition }];
  state.player.startingSkill = { ...legacyDefinition };
  state.player.customPersistentValue = "must survive refresh";

  const restored = E.load(E.save(state));

  assert.equal(restored.player.activeSkills[0].description, selected.description);
  assert.equal(restored.player.activeSkills[0].manaCost, selected.manaCost);
  assert.equal(restored.player.activeSkills[0].obsoleteMetadata, "preserve unrelated legacy fields");
  assert.equal(restored.player.startingSkill.description, selected.description);
  assert.equal(restored.player.customPersistentValue, "must survive refresh");
  assert.equal(restored.player.name, "Legacy Skill Holder");
});

test("passive cost modifiers from a specialized former class remain active", () => {
  const state = createState();
  const previousClass = window.GameSkillCatalogue.classes.assassin;
  const retainedPassive = previousClass.passive[2];
  assert.equal(retainedPassive.modifiers.staminaCostMultiplier, -0.04);
  const currentSkill = auraKnight.active[2];
  assert.equal(currentSkill.staminaCost, 26);
  state.player.classProgression = {
    currentClassId: auraKnight.classId,
    unlockedPassives: [retainedPassive.id]
  };

  const resolved = E.combatSkillCostsFor(state.player, currentSkill, 10);
  assert.equal(resolved.costs.stamina, 25,
    "the former class's unlocked stamina-efficiency passive still applies after specialization");
});

test("combat UI shows every declared skill resource and disables skills the caster cannot afford", () => {
  const dungeon = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  assert.match(dungeon, /E\.combatSkillCostsFor\?\.\(state\.player,skill/);
  assert.match(dungeon, /hpCost>0\?"HP "\+hpCost/);
  assert.match(dungeon, /staminaCost>0\?"STA "\+staminaCost/);
  assert.match(dungeon, /manaCost>0\?"MANA "\+manaCost/);

  const mixed = auraKnight.active.find(skill =>
    Number(skill.staminaCost) > 0 && Number(skill.manaCost) > 0
  );
  assert.ok(mixed, "Aura Knight exposes a mixed-resource active skill");
  const state = createState();
  const resolved = E.combatSkillCostsFor(state.player, mixed, 10);
  assert.ok(resolved.costs.stamina > 0);
  assert.ok(resolved.costs.mana > 0);
  assert.equal(resolved.costs.hp, 0);
});

test("new player creation requires only a non-empty name and Male/Female gender", () => {
  assert.throws(() => createState({ name: "   ", gender: "Male" }), /non-empty character name/);
  assert.throws(() => createState({ name: "Valid Name", gender: "Other" }), /Male or Female/);
  const state = createState({ name: "Valid Name", gender: "Male", startingSkillId: "ignored-legacy-selection" });
  assert.equal(state.player.name, "Valid Name");
  assert.equal(state.player.gender, "Male");
  assert.equal(state.player.startingSkillId, undefined);
  assert.deepEqual(state.player.activeSkills, []);
});

test("legacy and direct engine initialization without a profile keeps its safe defaults", () => {
  const state = createState();
  assert.equal(state.player.name, "Demon Lord");
  assert.equal(state.player.gender, "");
  assert.equal(state.player.sex, "");
  assert.equal(Object.hasOwn(state.player, "startingSkillId"), false);
  assert.equal(Object.hasOwn(state.player, "startingSkill"), false);
  assert.deepEqual(state.player.activeSkills, []);
});

test("the main flow gates Chaos behind character creation and the dungeon Stats page reads saved player fields", () => {
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const dungeon = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");

  assert.match(parent, /<section id="character" class="screen">/);
  assert.match(parent, /\$\('chooseChaos'\)\.onclick=\(\)=>beginCharacterCreation\(\)/);
  assert.match(parent, /name="characterGender" value="Male"/);
  assert.match(parent, /name="characterGender" value="Female"/);
  assert.doesNotMatch(parent, /loadAuraKnightStartingSkillPool|startingSkillChoices|Aura Knight/i);
  assert.match(parent, /playerProfile:state\.playerProfile\|\|null/);
  assert.match(dungeon, /Character name/);
  assert.match(dungeon, /p\.gender\|\|p\.sex/);
  assert.match(dungeon, /getUnlockSummary/);
  assert.match(dungeon, /Basic Attack/);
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

  assert.match(parent, /dev\.html\?v=combat-turn-portrait-fallback-20270101-1/);
  assert.match(dungeon, /class-catalogue\.js\?v=story-roster-catalogue-20261229-1/);
});

test("allied human Adventurers can execute unlocked class skills without creature skill pools", () => {
  const state = createState();
  const roster = window.GameSkillCatalogue.classes.assassin;
  const skill = roster.active.filter(entry => entry.actionType === "physical")
    .sort((left, right) => Number(right.damageMultiplier || 1) - Number(left.damageMultiplier || 1))[0];
  assert.ok(skill);
  skill.damageMultiplier = Math.max(5, Number(skill.damageMultiplier) || 1);
  skill.bpCost = 1;
  skill.costs = { hp: 0, stamina: 0, mana: 0 };
  skill.range = 5;

  const ally = {
    id: "class-skill-adventurer", name: "Class Skill Adventurer", status: "active",
    hp: 100, maxHp: 100, baseMaxHp: 100, stamina: 100, maxStamina: 100,
    mana: 100, maxMana: 100, size: 1, count: 1, battlePoints: 24, attackBP: 2,
    damage: 12, baseDamage: 12, speed: 10, role: "assassin", className: "Assassin",
    weaponType: "sword", floorId: "floor-1", position: { x: 2, y: 2 }, facing: "E",
    equipment: {}, statusEffects: [], behaviors: [],
    playstyle: {
      formation: "frontline",
      action_preferences: { use_skill: 100 },
      skill_preferences: { physical: 100, offensive: 100, support: 0 }
    },
    classProgression: {
      currentClassId: roster.classId, currentClassLevel: 20, characterLevel: 20,
      previousClasses: [], classUnlocks: [{ classId: roster.classId, level: 1 }],
      unlockedSkills: [skill.id], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
    }
  };
  assert.equal(ally.creatureSkillPools, undefined);
  state.units.push(ally);

  E.startCombat(state, "Allied Class Skill Test", { partySize: 1 });
  const target = state.combat.enemies.find(enemy => enemy.status === "active");
  assert.ok(target);
  for (const enemy of state.combat.enemies) if (enemy !== target) enemy.status = "defeated";
  ally.position = { x: 2, y: 2 };
  target.position = { x: 3, y: 2 };
  target.statusEffects = [];
  target.hp = Math.max(100, Number(target.hp) || 0);
  target.maxHp = Math.max(100, Number(target.maxHp) || 0);

  E.nextBattleTurn(state);

  assert.ok(state.combat.log.some(line => line.includes(ally.name + " used " + skill.name)),
    "the ally should select and execute its unlocked class skill");
  assert.ok(ally.stamina < 100, "the ally should pay the class skill's stamina cost");
});
