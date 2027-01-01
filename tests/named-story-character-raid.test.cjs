const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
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

const encoded = fs.readFileSync(require.resolve("../data/class_catalogue.json.gz.b64"), "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classDefinitions);
window.GameClassCatalog = classDefinitions;
window.GameSkillCatalogue = window.GameSkillSystem.build(classDefinitions);

const rosterResolver = require("../named-story-character-roster.js");
require("../engine.js");

const E = window.GameEngine;
const countries = [
  { id: "story-russia", name: "Russian Realm", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "story-japan", name: "Japanese Realm", origin: "Japanese", startingAdventurerPopulation: 20000 },
  { id: "story-korea", name: "Korean Realm", origin: "Korean", startingAdventurerPopulation: 20000 },
  { id: "story-italy", name: "Italian Realm", origin: "Italian", startingAdventurerPopulation: 20000 },
  { id: "story-old-english", name: "Old English Realm", origin: "Old English", startingAdventurerPopulation: 20000 }
];

const expectedStoryKeys = [
  "cellinia_texas",
  "holo_william",
  "lappland_saluzzo",
  "leon_kennedy",
  "long_haochen",
  "ryomen_sukuna",
  "sung_jin_woo",
  "tang_san",
  "vlad_soara"
];

function createState() {
  return E.createInitialState({
    id: "story-only-raid-test",
    country: "Test",
    countryId: "story-test",
    lat: 0,
    lng: 0
  });
}

function initializeWorld() {
  const state = createState();
  const result = E.initializeAdventurerWorld(state, countries);
  assert.equal(result.initialized, true);
  return state;
}

function storyKeys(characters) {
  return characters.map(character => character.storyCharacterKey).sort();
}

test("the authoritative story-character mapping resolves the nine canonical story characters only", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const roster = rosterResolver.getStoryCharacterRoster(registry);

  assert.deepEqual(Object.keys(registry.storyCharacters).sort(), expectedStoryKeys);
  assert.deepEqual(storyKeys(roster), expectedStoryKeys);
  assert.equal(new Set(roster.map(character => character.id)).size, 9);

  const rosterIds = new Set(roster.map(character => character.id));
  const ordinaryNamed = Object.values(registry.adventurers).filter(character =>
    character.isNamedAdventurer && !character.storyCharacterKey
  );
  assert.ok(ordinaryNamed.length > 0, "the world fixture must include ordinary named Adventurers");
  assert.ok(ordinaryNamed.every(character => !rosterIds.has(character.id)),
    "ordinary generated named Adventurers must not enter the test raid");

  const ordinaryGovernmentHeads = Object.values(registry.governmentHeads).filter(character =>
    !character.storyCharacterKey
  );
  assert.ok(ordinaryGovernmentHeads.every(character => !rosterIds.has(character.id)),
    "ordinary country government heads must not enter the test raid");
});

test("raid snapshots preserve stable story identity, use the selected level, and never mutate source records", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const tangSan = registry.adventurers[registry.storyCharacters.tang_san];
  tangSan.status = "dead";
  tangSan.level = 7;
  tangSan.characterLevel = 7;

  const sourceBefore = JSON.stringify(Object.values(registry.adventurers));
  const snapshots = rosterResolver.createRaidSnapshots(registry, 100);

  assert.deepEqual(storyKeys(snapshots), expectedStoryKeys);
  for (const character of snapshots) {
    assert.equal(character.status, "active");
    assert.equal(character.level, 100);
    assert.equal(character.characterLevel, 100);
    assert.ok(character.storyCharacterKey);
  }

  const tangSnapshot = snapshots.find(character => character.storyCharacterKey === "tang_san");
  assert.equal(tangSnapshot.status, "active");
  assert.equal(tangSnapshot.level, 100);
  assert.equal(tangSan.status, "dead", "the source story character remains dead");
  assert.equal(tangSan.level, 7, "the source story character's level remains unchanged");
  assert.equal(tangSan.characterLevel, 7);
  assert.equal(JSON.stringify(Object.values(registry.adventurers)), sourceBefore,
    "building battle snapshots must not mutate any source Adventurer record");
});

test("missing or mismatched story mappings are rejected, IDs are deduplicated, and mapped government-head identities can resolve", () => {
  const mapped = {
    id: "story-vlad",
    name: "Vlad Soara",
    storyCharacterKey: "vlad_soara",
    isNamedAdventurer: true
  };
  const governmentStory = {
    id: "story-head",
    name: "Story Government Head",
    storyCharacterKey: "story_head_identity",
    isNamedAdventurer: true
  };
  const registry = {
    storyCharacters: {
      vlad_soara: "story-vlad",
      legacy_alias: "story-vlad",
      tang_san: "wrong-story-key",
      holo_william: "missing-character",
      story_head_identity: "story-head"
    },
    adventurers: {
      "story-vlad": mapped,
      "wrong-story-key": {
        id: "wrong-story-key",
        name: "Tang San",
        storyCharacterKey: "sung_jin_woo"
      },
      "unmapped-story": {
        id: "unmapped-story",
        name: "Unmapped Story Character",
        storyCharacterKey: "unmapped_story"
      },
      "ordinary-name": {
        id: "ordinary-name",
        name: "Vlad Soara",
        isNamedAdventurer: true
      }
    },
    governmentHeads: {
      "story-head": governmentStory,
      "ordinary-head": {
        id: "ordinary-head",
        name: "Country Leader",
        isNamedAdventurer: true
      }
    }
  };

  const roster = rosterResolver.getStoryCharacterRoster(registry);
  assert.deepEqual(storyKeys(roster), ["story_head_identity", "vlad_soara"]);
  assert.deepEqual(roster.map(character => character.id).sort(), ["story-head", "story-vlad"]);
});

test("the hostile test raid enters combat with only the nine story-character snapshots", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const snapshots = rosterResolver.createRaidSnapshots(registry, 50);

  E.startCombat(state, "Named Story Character Test Raid", {
    adventurers: snapshots,
    partySize: snapshots.length,
  });

  assert.equal(state.combat.active, true);
  assert.equal(state.combat.name, "Named Story Character Test Raid");
  assert.equal(state.combat.enemies.length, 9);
  assert.deepEqual(storyKeys(state.combat.enemies), expectedStoryKeys);
  assert.equal(new Set(state.combat.enemies.map(character => character.id)).size, 9);
  assert.ok(state.combat.enemies.every(character => character.level === 50));
});

test("TEST-tab raid uses story snapshots while the existing level presets retain their named-registry scope", () => {
  const devSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");
  const engineSource = fs.readFileSync(require.resolve("../engine.js"), "utf8");
  const indexSource = fs.readFileSync(require.resolve("../index.html"), "utf8");

  assert.match(devSource, /named-story-character-roster\.js\?v=ultimate-party-registry-20261230-1/);
  assert.match(devSource, /GameNamedStoryCharacterRoster\?\.createRaidSnapshots\(registry,null\)/);
  assert.doesNotMatch(devSource, /debugNamedCharacterLevel/);
  assert.match(devSource, /Summon All Story Characters as Hostile Raid/);
  assert.match(devSource, /getAllNamedTestCharacters\(\)/);
  assert.match(devSource, /setAllNamedTestCharacterLevels/);
  assert.match(devSource, /const applyTestLevel=window\.GameNamedStoryCharacterRoster\?\.applyTestLevel/);
  assert.match(devSource, /applyTestLevel\(character,level\)/);
  assert.match(devSource, /Class: '\+esc\(className\)/);
  assert.match(devSource, /ordinary generated named Adventurers and non-story government heads are excluded/i);
  assert.match(engineSource, /if\(!hasProvidedRoster\)\{/);
  assert.match(engineSource, /const configuredPartyLimit=hasTwelveInvaderLimit\?12:100/);
  assert.doesNotMatch(devSource, /ignoreDungeonInvaderRestrictions/);
  assert.match(indexSource, /dev\.html\?v=combat-turn-portrait-fallback-20270101-1/);
});




test("TEST level presets synchronize class progression, milestones, and story specialization", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];
  const progression = { skillSystem: window.GameSkillSystem, catalogue: window.GameSkillCatalogue };

  rosterResolver.applyTestLevel(vlad, 50, progression);
  assert.equal(vlad.level, 50);
  assert.equal(vlad.characterLevel, 50);
  assert.equal(vlad.classProgression.characterLevel, 50);
  assert.equal(vlad.classProgression.currentClassId, "aura_knight",
    "Vlad's normal level-50 story promotion should execute through the existing skill progression system");
  assert.equal(vlad.className, "Aura Knight");
  assert.ok(vlad.classProgression.unlockedSkills.length > 0);
  assert.ok(vlad.classProgression.unlockedPassives.length > 0);

  rosterResolver.applyTestLevel(vlad, 100, progression);
  assert.equal(vlad.level, 100);
  assert.equal(vlad.characterLevel, 100);
  assert.equal(vlad.classProgression.characterLevel, 100);
  assert.equal(vlad.classProgression.currentClassLevel, 50,
    "a specialized class uses its post-specialization class-level track");
  assert.ok(vlad.classProgression.unlockedSkills.length >= 1);

  rosterResolver.applyTestLevel(vlad, 1, progression);
  assert.equal(vlad.level, 1);
  assert.equal(vlad.characterLevel, 1);
  assert.equal(vlad.classProgression.characterLevel, 1);
  assert.equal(vlad.classProgression.currentClassLevel, 1);
});

test("TEST level preset initializes progression from the actual class when a registered Adventurer has no progression object", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const member = registry.adventurers[registry.storyCharacters.vlad_soara];
  const classId = member.classId;
  member.classProgression = null;
  rosterResolver.applyTestLevel(member, 20, {
    skillSystem: window.GameSkillSystem,
    catalogue: window.GameSkillCatalogue
  });
  assert.equal(member.level, 20);
  assert.equal(member.characterLevel, 20);
  assert.equal(member.classProgression.currentClassId, classId);
  assert.equal(member.classProgression.characterLevel, 20);
  assert.ok(member.classProgression.unlockedSkills.length > 0);
  assert.ok(member.classProgression.unlockedPassives.length > 0);
});

test("XP-level-up initializes missing progression for a registered Adventurer", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const member = registry.adventurers[registry.storyCharacters.vlad_soara];
  member.classProgression = null;
  const earned = E.grantCharacterXP(member, 1000000, { type: "adventurer" });
  assert.ok(earned.levelsGained > 0);
  assert.equal(member.classProgression.characterLevel, member.level);
  assert.ok(window.GameSkillCatalogue.classes[member.classProgression.currentClassId]);
  assert.ok(member.classProgression.unlockedSkills.length > 0);
  assert.ok(member.classProgression.unlockedPassives.length > 0);
});

test("XP-levelled story characters keep their earned level in the next combat snapshot", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];

  const earned = E.grantCharacterXP(vlad, 1000000, { type: "adventurer" });
  assert.ok(earned.level > 1, "the XP award should actually level the persistent character");

  const snapshots = rosterResolver.createRaidSnapshots(registry, null, {
    skillSystem: window.GameSkillSystem,
    catalogue: window.GameSkillCatalogue
  });
  const snapshot = snapshots.find(character => character.storyCharacterKey === "vlad_soara");
  assert.ok(snapshot);
  assert.equal(snapshot.level, vlad.level);
  assert.equal(snapshot.characterLevel, vlad.level);
  assert.equal(snapshot.classProgression.characterLevel, vlad.level);
  assert.equal(snapshot.classProgression.currentClassId, vlad.classProgression.currentClassId);
});

test("TEST level presets immediately sync active combat Inspect progression by exact ID and retain it across a world-turn tick", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const progression = { skillSystem: window.GameSkillSystem, catalogue: window.GameSkillCatalogue };
  const snapshots = rosterResolver.createRaidSnapshots(registry, null, progression);

  E.startCombat(state, "Active Inspect Progression Sync Test", {
    adventurers: snapshots,
    partySize: snapshots.length
  });

  const holo = registry.adventurers[registry.storyCharacters.holo_william];
  const combatant = state.combat.enemies.find(member => member.id === holo.id);
  assert.ok(combatant, "Holo William should be present in the active combat roster");
  assert.equal(combatant.level, holo.level, "the battle starts from the registered character's current level");

  const sentinel = {
    ...JSON.parse(JSON.stringify(combatant)),
    id: "unregistered-same-name-combatant",
    level: 7,
    characterLevel: 7,
    classProgression: { currentClassId: "must-not-be-replaced", unlockedSkills: [], unlockedPassives: [] }
  };
  state.combat.enemies.push(sentinel);

  combatant.hp = 37;
  combatant.mana = 41;
  combatant.stamina = 23;
  const combatResources = { hp: combatant.hp, mana: combatant.mana, stamina: combatant.stamina };

  rosterResolver.applyTestLevel(holo, 100, progression);
  const result = rosterResolver.syncActiveCombatProgression(registry, state.combat);

  assert.equal(result.updated, snapshots.length,
    "only the registered characters in the active combat roster should be synchronized");
  assert.equal(combatant.level, 100);
  assert.equal(combatant.characterLevel, 100);
  assert.equal(combatant.classId, holo.classId);
  assert.equal(combatant.className, holo.className);
  assert.deepEqual(combatant.classProgression, holo.classProgression);
  assert.deepEqual(combatant.classProgression.unlockedSkills, holo.classProgression.unlockedSkills);
  assert.deepEqual(combatant.classProgression.unlockedPassives, holo.classProgression.unlockedPassives);
  assert.ok(combatant.classProgression.unlockedSkills.length > 0,
    "the combat Inspect Skills panel should receive unlocked active skills");
  assert.ok(combatant.classProgression.unlockedPassives.length > 0,
    "the combat Inspect Skills panel should receive unlocked passive skills");
  assert.equal(combatant.hp, combatResources.hp, "combat HP must remain snapshot-owned");
  assert.equal(combatant.mana, combatResources.mana, "combat Mana must remain snapshot-owned");
  assert.equal(combatant.stamina, combatResources.stamina, "combat Stamina must remain snapshot-owned");

  assert.equal(sentinel.level, 7, "a same-name character with a different ID must not be synchronized");
  assert.equal(sentinel.classProgression.currentClassId, "must-not-be-replaced");

  const devSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");
  assert.match(devSource, /syncActiveCombatProgression\(registry,state\?\.combat\)/);
  assert.match(devSource, /inspectLevel=Math\.max\(1,Math\.floor\(Number\(inspectEnemy\.level\?\?inspectEnemy\.characterLevel\?\?inspectEnemy\.classProgression\?\.characterLevel\)/);
  assert.match(devSource, /Level '\+esc\(inspectLevel\)/,
    "both the Inspect header and Skills panel should render the resolved total level");

  const turnBefore = state.meta.turn;
  state.combat.turn = 8;
  E.nextBattleTurn(state);
  assert.equal(state.meta.turn, turnBefore + 1,
    "the combat turn should advance the global world turn in this fixture");
  const afterWorldTurn = state.combat.enemies.find(member => member.id === holo.id);
  assert.equal(afterWorldTurn.level, 100);
  assert.equal(afterWorldTurn.characterLevel, 100);
  assert.deepEqual(afterWorldTurn.classProgression, holo.classProgression,
    "the synchronized class and skill progression must remain intact after a world-turn tick");
});

test("Limited Incursion caps ordinary and explicitly supplied hostile raids at twelve", () => {
  const state = createState();
  state.dungeon.conditions = [{ id: "limited-incursion", key: "invader_limit_12" }];
  E.startCombat(state, "Limited Incursion Generic Raid");
  assert.equal(state.combat.enemies.length, 12);

  const namedState = initializeWorld();
  namedState.dungeon.conditions = [{ id: "limited-incursion", key: "invader_limit_12" }];
  const registry = namedState.world.order.namedAdventurers;
  const snapshots = rosterResolver.createRaidSnapshots(registry, 50);
  const oversizedRoster = [...snapshots, ...snapshots.map((character, index) => ({ ...character, id: character.id + "-extra-" + index }))];
  E.startCombat(namedState, "Limited Incursion Custom Raid", {
    adventurers: oversizedRoster,
    partySize: oversizedRoster.length,
    divineWar: true,
    ignoreDungeonInvaderRestrictions: true
  });
  assert.equal(namedState.combat.enemies.length, 12);
  assert.equal(namedState.combat.enemies.filter(character => character.storyCharacterKey).length, 12);
});

test("an explicitly supplied empty story roster fails instead of silently creating generic enemies", () => {
  const state = createState();
  assert.throws(() => E.startCombat(state, "Empty Story Raid", { adventurers: [], partySize: 8 }), /roster is empty/i);
  assert.equal(state.combat?.active, undefined);
});


test("Veterancy preset progression syncs by exact ID into active combat without overwriting combat resources", () => {
  const state = initializeWorld();
  const registry = state.world.order.namedAdventurers;
  const source = registry.adventurers[registry.storyCharacters.vlad_soara];
  source.veterancyRecord = {
    version: 3, stars: 10, xp: 0, veterancySP: 0, veterancySPAwardedTotal: 50,
    spAwardVersion: 2, career: {}, history: []
  };
  source.veterancyStars = 10;
  source.veterancyLevel = 10;
  source.veterancyRank = "10 Stars";
  source.veterancyBadge = "★★★★★★★★★★";
  source.veterancySP = 0;
  source.statRanks = { Magic: "B", Mana: "C", Body: "A", Power: "S", Knowledge: "B" };
  source.statInvestment = { Magic: 1, Mana: 2, Body: 3, Power: 4, Knowledge: 5 };
  source.statProgress = { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 };
  source.classProgression = {
    ...(source.classProgression || {}),
    unlockedUltimates: ["test-ultimate"],
    unlockedSkills: ["test-active"],
    unlockedPassives: ["test-passive"]
  };

  const combatant = {
    id: source.id, name: source.name, hp: 27, mana: 11, stamina: 13,
    classProgression: {}, statRanks: { Body: "F" }, veterancyStars: 0
  };
  const sameNameDifferentId = {
    id: "not-" + source.id, name: source.name, hp: 44, mana: 22, stamina: 18,
    veterancyStars: 2, classProgression: { currentClassId: "preserve-this" }
  };
  const combat = { active: true, enemies: [combatant, sameNameDifferentId] };

  const result = rosterResolver.syncActiveCombatProgression(registry, combat);
  assert.equal(result.updated, 1);
  assert.equal(combatant.veterancyStars, 10);
  assert.equal(combatant.veterancyBadge, "★★★★★★★★★★");
  assert.deepEqual(combatant.veterancyRecord, source.veterancyRecord);
  assert.deepEqual(combatant.statRanks, source.statRanks);
  assert.deepEqual(combatant.statInvestment, source.statInvestment);
  assert.deepEqual(combatant.classProgression, source.classProgression);
  assert.equal(combatant.hp, 27);
  assert.equal(combatant.mana, 11);
  assert.equal(combatant.stamina, 13);
  assert.equal(sameNameDifferentId.veterancyStars, 2);
  assert.equal(sameNameDifferentId.classProgression.currentClassId, "preserve-this");
});
