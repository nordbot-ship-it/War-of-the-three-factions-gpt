const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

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
require("../skill-system.js");
const S = window.GameSkillSystem;
const catalogue = S.build([
  { id: "swordsman", name: "Swordsman", rank: "E", category: "Physical Fighter" },
  { id: "d-class", name: "D Class", rank: "D", category: "Physical Fighter" },
  { id: "aura-knight", name: "Aura Knight", rank: "S", category: "Physical Fighter" }
]);
window.GameSkillCatalogue = catalogue;
require("../engine.js");
const E = window.GameEngine;

function createState() {
  return E.createInitialState({
    id: "vlad-soara-test",
    country: "Test",
    countryId: "test-country",
    lat: 0,
    lng: 0
  });
}

const countries = [
  { id: "russian-a", name: "Russian Realm A", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "russian-b", name: "Russian Realm B", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "italian-c", name: "Italian Realm", origin: "Italian", startingAdventurerPopulation: 20000 }
];

test("new generated worlds receive a Russian origin if none exists", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  const match = html.match(/function assignCountryNames\(countries,seed\)\{[\s\S]*?\n\}\nfunction assignCountrySettlementNames/);
  assert.ok(match, "the real country naming function should be present in index.html");
  const source = match[0].replace(/\nfunction assignCountrySettlementNames$/, "");
  const makeAssigner = new Function("window", "hash", source + "\nreturn assignCountryNames;");
  const windowStub = {
    GameCountryNameData: {
      Italian: { country: ["Italia"] },
      "Old English": { country: ["Alder"] },
      Russian: { country: ["Vezdara"] }
    },
    GameCountryNaming: { selectNames: pool => pool.slice() }
  };
  const assign = makeAssigner(windowStub, () => 0);
  const generated = [{ origin: "Old English" }, { origin: "Italian" }, { origin: null }];
  assign(generated, 12345);
  assert.equal(generated.filter(country => country.origin === "Russian").length, 1);
  assert.equal(generated.find(country => country.origin === "Russian").name, "Vezdara");
});

test("Vlad Soara spawns exactly once in one random Russian country and joins a valid party", () => {
  const state = createState();
  const result = E.initializeAdventurerWorld(state, countries);
  assert.equal(result.initialized, true);
  const registry = state.world.order.namedAdventurers;
  const storyCharacters = Object.values(registry.adventurers).filter(member => member.storyCharacterKey === "vlad_soara");
  assert.equal(storyCharacters.length, 1);

  const vlad = storyCharacters[0];
  assert.equal(vlad.id, "story-vlad-soara");
  assert.equal(vlad.name, "Vlad Soara");
  assert.equal(vlad.firstName, "Vlad");
  assert.equal(vlad.lastName, "Soara");
  assert.equal(vlad.sex, "Male");
  assert.equal(vlad.className, "Swordsman");
  assert.equal(vlad.classRank, "E");
  assert.equal(vlad.level, 1);
  assert.deepEqual(vlad.statRanks, { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" });
  assert.ok(["russian-a", "russian-b"].includes(vlad.countryId));
  assert.equal(vlad.origin, "Russian");
  assert.equal(registry.storyCharacters.vlad_soara, vlad.id);

  const country = registry.countries[vlad.countryId];
  const party = registry.parties[vlad.partyId];
  assert.ok(party, "Vlad must be assigned to a persistent party");
  assert.ok(party.memberIds.includes(vlad.id));
  assert.ok(party.memberIds.length >= 2 && party.memberIds.length <= 20);
  assert.ok(country.adventurerIds.includes(vlad.id));
  assert.equal(country.activeAdventurerCount, 11);
  assert.equal(country.activePopulation, 12);
  assert.equal(registry.totalActive, 34);
  assert.equal(registry.totalReserves, countries.reduce((sum, source) => {
    return sum + registry.countries[source.id].reservePopulation;
  }, 0));

  const chosenCountryId = vlad.countryId;
  E.initializeAdventurerWorld(state, countries);
  assert.equal(Object.values(registry.adventurers).filter(member => member.storyCharacterKey === "vlad_soara").length, 1);
  assert.equal(registry.storyCharacters.vlad_soara, vlad.id);
  assert.equal(registry.adventurers[vlad.id].countryId, chosenCountryId);

  const restored = E.load(E.save(state));
  E.initializeAdventurerWorld(restored, countries);
  const restoredRegistry = restored.world.order.namedAdventurers;
  assert.equal(Object.values(restoredRegistry.adventurers).filter(member => member.storyCharacterKey === "vlad_soara").length, 1);
  assert.equal(restoredRegistry.storyCharacters.vlad_soara, vlad.id);
});

test("Vlad specializes to Aura Knight at level 50 without changing earned stat ranks", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];

  vlad.level = 49;
  vlad.characterLevel = 49;
  vlad.statRanks.Power = "C";
  vlad.statRanks.Body = "B";
  vlad.statRanks.Magic = "F";
  vlad.statRanks.Mana = "F";
  vlad.statRanks.Knowledge = "F";
  vlad.statInvestment.Power = 33;
  vlad.statInvestment.Body = 19;
  vlad.statProgress.Power = 4;
  vlad.statProgress.Body = 7;
  vlad.sp = 0;

  const levelUp = E.levelUpCharacter(vlad);
  assert.equal(levelUp.level, 50);
  assert.equal(levelUp.spGained, 1);
  assert.equal(vlad.className, "Aura Knight");
  assert.equal(vlad.classRank, "S");
  assert.equal(vlad.classProgression.previousClasses.length, 1);
  assert.equal(vlad.classProgression.previousClasses[0].className, "Swordsman");
  assert.equal(vlad.statRanks.Power, "C");
  assert.equal(vlad.statRanks.Body, "B");
  assert.equal(vlad.statRanks.Magic, "F");
  assert.equal(vlad.statRanks.Mana, "A", "Aura Knight grants Vlad an A-rank Mana starting point");
  assert.equal(vlad.statInvestment.Mana, 0, "the class-granted Mana rank does not fabricate SP investment");
  assert.equal(vlad.statProgress.Mana, 0);
  assert.equal(vlad.statRanks.Knowledge, "F");
  assert.equal(vlad.statInvestment.Power, 34, "the normal level-50 SP goes to Power first");
  assert.equal(vlad.statInvestment.Body, 19);
  assert.equal(vlad.statProgress.Power, 5);
  assert.equal(vlad.statProgress.Body, 7);

  const ordinary = {
    id: "ordinary-e-rank-swordsman",
    classProgression: {
      currentClassId: catalogue.classes.swordsman.classId,
      previousClasses: [],
      classUnlocks: [],
      unlockedSkills: [],
      unlockedPassives: [],
      unlockedUltimates: [],
      unlockedMilestones: []
    }
  };
  assert.throws(() => S.specialize(ordinary, catalogue.classes["aura-knight"], catalogue, 50),
    /one to three class ranks/,
    "the Swordsman-to-Aura Knight rank-gap exception must remain exclusive to Vlad");
});

test("Vlad prioritizes Mana to S, then follows exact ten-point Power/Body blocks", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];

  vlad.className = "Aura Knight";
  vlad.classRank = "S";
  vlad.classProgression.currentClassId = catalogue.classes["aura-knight"].classId;
  vlad.classProgression.previousClasses = [{ classId: catalogue.classes.swordsman.classId, className: "Swordsman", rank: "E", level: 50 }];
  vlad.statRanks.Mana = "A";
  vlad.statProgress.Mana = 97;
  vlad.statInvestment.Mana = 165;
  vlad.statRanks.Power = "C";
  vlad.statRanks.Body = "B";
  vlad.statInvestment.Power = 33;
  vlad.statInvestment.Body = 20;
  vlad.sp = 5;

  const toManaS = E.autoInvestCharacterSP(vlad, 5);
  assert.deepEqual(toManaS.invested.map(entry => entry.stat), ["Mana", "Mana", "Mana", "Power", "Power"]);
  assert.equal(vlad.statRanks.Mana, "S");
  assert.equal(vlad.statInvestment.Mana, 168);
  assert.deepEqual(vlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 2 });

  vlad.statRanks.Power = "S";
  vlad.statRanks.Body = "S";
  vlad.sp = 8;
  const finishPowerBlock = E.autoInvestCharacterSP(vlad, 8);
  assert.deepEqual(finishPowerBlock.invested.map(entry => entry.stat), Array(8).fill("Power"));
  assert.deepEqual(vlad.storyProgression.postManaCycle, { nextStat: "Body", investedInBlock: 0 });

  vlad.sp = 10;
  const bodyBlock = E.autoInvestCharacterSP(vlad, 10);
  assert.deepEqual(bodyBlock.invested.map(entry => entry.stat), Array(10).fill("Body"));
  assert.deepEqual(vlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 0 });

  vlad.sp = 3;
  E.autoInvestCharacterSP(vlad, 3);
  assert.deepEqual(vlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 3 });
  const restored = E.load(E.save(state));
  const restoredVlad = restored.world.order.namedAdventurers.adventurers["story-vlad-soara"];
  assert.deepEqual(restoredVlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 3 });
  assert.equal(restoredVlad.statInvestment.Power, vlad.statInvestment.Power);
  assert.equal(restoredVlad.statInvestment.Body, vlad.statInvestment.Body);
});

test("Vlad's Aura Knight identity and 10-point rotation persist through tactical combat", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];
  const party = registry.parties[vlad.partyId];
  const memberIds = [vlad.id, party.memberIds.find(id => id !== vlad.id)];
  const members = memberIds.map(id => registry.adventurers[id]);

  vlad.className = "Aura Knight";
  vlad.classId = catalogue.classes["aura-knight"].classId;
  vlad.classRank = "S";
  vlad.classProgression.currentClassId = catalogue.classes["aura-knight"].classId;
  vlad.classProgression.previousClasses = [
    { classId: catalogue.classes.swordsman.classId, className: "Swordsman", rank: "E", level: 50 }
  ];
  vlad.storyProgression.postManaCycle = { nextStat: "Body", investedInBlock: 4 };

  E.startCombat(state, "Vlad story progression persistence test", {
    adventurers: members,
    partySize: members.length
  });
  const copy = state.combat.enemies.find(enemy => enemy.id === vlad.id);
  assert.ok(copy);
  copy.className = "Aura Knight";
  copy.classId = catalogue.classes["aura-knight"].classId;
  copy.classRank = "S";
  copy.storyProgression.postManaCycle = { nextStat: "Power", investedInBlock: 7 };
  for (const enemy of state.combat.enemies) enemy.status = "escaped";

  E.endBattle(state);
  const persisted = registry.adventurers[vlad.id];
  assert.equal(persisted.className, "Aura Knight");
  assert.equal(persisted.classId, catalogue.classes["aura-knight"].classId);
  assert.equal(persisted.classRank, "S");
  assert.deepEqual(persisted.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 7 });

  const restored = E.load(E.save(state));
  const restoredVlad = restored.world.order.namedAdventurers.adventurers[vlad.id];
  assert.equal(restoredVlad.className, "Aura Knight");
  assert.deepEqual(restoredVlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 7 });
});
