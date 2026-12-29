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
const S = window.GameSkillSystem;
const classDataPath = path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64");
const encodedCatalogue = fs.readFileSync(classDataPath, "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encodedCatalogue, "base64")).toString("utf8"));
const catalogue = S.build(classDefinitions);
window.GameClassCatalog = classDefinitions;
window.GameSkillCatalogue = catalogue;
const swordsmanClass = Object.values(catalogue.classes).find(entry =>
  String(entry.className || "").trim().toLowerCase() === "swordsman" &&
  String(entry.rank || "").toUpperCase() === "E"
);
const auraKnightClass = Object.values(catalogue.classes).find(entry =>
  String(entry.className || "").trim().toLowerCase() === "aura knight" &&
  String(entry.rank || "").toUpperCase() === "S"
);
assert.ok(swordsmanClass, "the shipped class catalogue must include E-rank Swordsman");
assert.ok(auraKnightClass, "the shipped class catalogue must include S-rank Aura Knight");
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
  assert.deepEqual(vlad.statRanks, swordsmanClass.statRanks,
    "Vlad begins with his individually authored E-rank Swordsman stat identity");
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
  // Isolate the class baseline in this test; no earned Magic investment is present.
  vlad.statInvestment.Magic = 0;
  vlad.statProgress.Magic = 0;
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
  assert.equal(vlad.statRanks.Power, "S", "Aura Knight supplies its S-rank Power baseline");
  assert.equal(vlad.statRanks.Body, "S", "Aura Knight supplies its S-rank Body baseline");
  assert.equal(vlad.statRanks.Magic, "C", "Aura Knight supplies its C-rank Magic baseline");
  assert.equal(vlad.statRanks.Mana, "A", "Aura Knight grants Vlad an A-rank Mana starting point");
  assert.equal(vlad.statInvestment.Mana, 0, "the class-granted Mana rank does not fabricate SP investment");
  assert.equal(vlad.statProgress.Mana, 0);
  assert.equal(vlad.statRanks.Knowledge, "D", "Aura Knight supplies its D-rank Knowledge baseline");
  assert.equal(vlad.statInvestment.Power, 34, "the normal level-50 SP goes to Power first");
  assert.equal(vlad.statInvestment.Body, 19);
  assert.equal(vlad.statProgress.Power, 5);
  assert.equal(vlad.statProgress.Body, 7);

  const restored = E.load(E.save(state));
  E.initializeAdventurerWorld(restored, countries);
  const restoredVlad = restored.world.order.namedAdventurers.adventurers[vlad.id];
  assert.equal(restoredVlad.statProgress.Power, 5,
    "the partial Power progress survives save/load after the class grants S rank");
  assert.equal(restoredVlad.statProgress.Body, 7,
    "the partial Body progress survives save/load after the class grants S rank");

  const ordinary = {
    id: "ordinary-e-rank-swordsman",
    classProgression: {
      currentClassId: swordsmanClass.classId,
      previousClasses: [],
      classUnlocks: [],
      unlockedSkills: [],
      unlockedPassives: [],
      unlockedUltimates: [],
      unlockedMilestones: []
    }
  };
  assert.throws(() => S.specialize(ordinary, auraKnightClass, catalogue, 50),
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
  vlad.classProgression.currentClassId = auraKnightClass.classId;
  vlad.classProgression.previousClasses = [{ classId: swordsmanClass.classId, className: "Swordsman", rank: "E", level: 50 }];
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
  vlad.classId = auraKnightClass.classId;
  vlad.classRank = "S";
  vlad.classProgression.currentClassId = auraKnightClass.classId;
  vlad.classProgression.previousClasses = [
    { classId: swordsmanClass.classId, className: "Swordsman", rank: "E", level: 50 }
  ];
  vlad.storyProgression.postManaCycle = { nextStat: "Body", investedInBlock: 4 };

  E.startCombat(state, "Vlad story progression persistence test", {
    adventurers: members,
    partySize: members.length
  });
  const copy = state.combat.enemies.find(enemy => enemy.id === vlad.id);
  assert.ok(copy);
  copy.className = "Aura Knight";
  copy.classId = auraKnightClass.classId;
  copy.classRank = "S";
  copy.storyProgression.postManaCycle = { nextStat: "Power", investedInBlock: 7 };
  for (const enemy of state.combat.enemies) enemy.status = "escaped";

  E.endBattle(state);
  const persisted = registry.adventurers[vlad.id];
  assert.equal(persisted.className, "Aura Knight");
  assert.equal(persisted.classId, auraKnightClass.classId);
  assert.equal(persisted.classRank, "S");
  assert.deepEqual(persisted.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 7 });

  const restored = E.load(E.save(state));
  const restoredVlad = restored.world.order.namedAdventurers.adventurers[vlad.id];
  assert.equal(restoredVlad.className, "Aura Knight");
  assert.deepEqual(restoredVlad.storyProgression.postManaCycle, { nextStat: "Power", investedInBlock: 7 });
});


test("Vlad completes the full level 1 to 100 story progression with correct SP, stats, specialization, and all unlock milestones", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const registry = state.world.order.namedAdventurers;
  const vladId = registry.storyCharacters.vlad_soara;
  const vlad = registry.adventurers[vladId];
  assert.ok(vlad, "Vlad must spawn during world initialization");
  assert.equal(vlad.classId, swordsmanClass.classId);
  assert.equal(vlad.className, "Swordsman");
  assert.equal(vlad.level, 1);
  assert.equal(vlad.sp, 0);

  const lifetimeTotal = () => Object.values(vlad.statInvestment).reduce((sum, points) => sum + Number(points || 0), 0);
  const classKeys = () => vlad.classProgression.unlockedMilestones.map(milestone => milestone.key).filter(Boolean);
  const assertPowerBodyGap = level => {
    const power = ["F", "E", "D", "C", "B", "A", "S"].indexOf(vlad.statRanks.Power);
    const body = ["F", "E", "D", "C", "B", "A", "S"].indexOf(vlad.statRanks.Body);
    assert.ok(Math.abs(power - body) <= 1, "Power/Body rank gap must remain <=1 at character level " + level);
  };
  const levelTo = (target, expectedSpPerLevel, afterEachLevel) => {
    const awards = [];
    while (vlad.level < target) {
      const nextLevel = vlad.level + 1;
      const result = E.levelUpCharacter(vlad);
      awards.push(result.spGained);
      assert.equal(result.spGained, expectedSpPerLevel(nextLevel),
        "expected story SP award at character level " + nextLevel);
      assert.equal(vlad.sp, 0, "automatic SP should be fully invested at character level " + nextLevel);
      if (nextLevel <= 50) assertPowerBodyGap(nextLevel);
      if (afterEachLevel) afterEachLevel(nextLevel, result);
    }
    return awards;
  };

  const initialSkills = S.getUnlockedSkills(vlad, catalogue);
  assert.equal(initialSkills.filter(skill => skill.kind === "active" && skill.classId === swordsmanClass.classId).length, 1,
    "Swordsman grants its first active skill at level 1");
  assert.equal(vlad.classProgression.unlockedPassives.length, 0);

  levelTo(10, () => 1);
  assert.equal(vlad.level, 10);
  assert.equal(lifetimeTotal(), 9);
  assert.equal(vlad.statInvestment.Power + vlad.statInvestment.Body, 9);
  assert.equal(vlad.classProgression.unlockedPassives.length, 1,
    "Swordsman grants its first passive at level 10");
  assertPowerBodyGap(10);

  levelTo(50, () => 1);
  assert.equal(vlad.level, 50);
  assert.equal(vlad.className, "Aura Knight");
  assert.equal(vlad.classId, auraKnightClass.classId);
  assert.equal(vlad.classRank, "S");
  assert.equal(vlad.classProgression.previousClasses.length, 1);
  assert.equal(vlad.classProgression.previousClasses[0].classId, swordsmanClass.classId);
  assert.equal(vlad.sp, 0);
  assert.equal(lifetimeTotal(), 49, "the first 49 level-ups award and invest one SP each");
  assert.equal(vlad.statInvestment.Mana, 0, "the class-granted Mana rank does not fabricate SP investment");
  assert.equal(vlad.statRanks.Mana, "A");
  assert.equal(vlad.statProgress.Mana, 0);
  assert.equal(vlad.statRanks.Power, "S", "Aura Knight's authored Power baseline is S");
  assert.equal(vlad.statRanks.Body, "S", "Aura Knight's authored Body baseline is S");
  assertPowerBodyGap(50);
  const earnedPowerAt50 = vlad.statInvestment.Power;
  const earnedBodyAt50 = vlad.statInvestment.Body;
  const powerProgressAt50 = vlad.statProgress.Power;
  const bodyProgressAt50 = vlad.statProgress.Body;
  assert.equal(earnedPowerAt50 + earnedBodyAt50, 49,
    "all pre-specialization SP remains recorded in Power/Body lifetime investments");

  const oldMilestones = classKeys();
  for (const [level, kind] of [[1, "active"], [10, "passive"], [20, "active"], [30, "active"], [40, "active"]]) {
    assert.ok(oldMilestones.includes(swordsmanClass.classId + ":" + level + ":" + kind),
      "Swordsman " + kind + " milestone at class level " + level + " must be retained");
  }
  assert.ok(S.getUnlockedSkills(vlad, catalogue).some(skill => skill.classId === auraKnightClass.classId),
    "Aura Knight's first active skill is granted immediately on specialization");

  let manaReachedSAt = null;
  const postSpecializationAwards = levelTo(100, level => 3, currentLevel => {
    if (currentLevel === 83) {
      assert.equal(vlad.statRanks.Mana, "A");
      assert.equal(vlad.statProgress.Mana, 99,
        "Mana has exactly 99 of the 100 points needed for A→S at level 83");
    }
    if (currentLevel === 84) {
      assert.equal(vlad.statRanks.Mana, "S",
        "Mana must become S as the first SP is invested at level 84");
      assert.equal(vlad.statInvestment.Mana, 100);
    }
    if (manaReachedSAt === null && vlad.statRanks.Mana === "S") manaReachedSAt = vlad.level;
  });
  assert.equal(postSpecializationAwards.length, 50);
  assert.equal(postSpecializationAwards.reduce((sum, award) => sum + award, 0), 150);
  assert.equal(vlad.level, 100);
  assert.equal(vlad.className, "Aura Knight");
  assert.equal(vlad.classRank, "S");
  assert.equal(vlad.sp, 0);
  assert.equal(vlad.statRanks.Mana, "S");
  assert.equal(vlad.statInvestment.Mana, 100);
  assert.equal(vlad.statProgress.Mana, 0);
  assert.equal(manaReachedSAt, 84, "Mana reaches S on the first SP awarded at character level 84");
  assert.equal(vlad.statInvestment.Power, earnedPowerAt50 + 30,
    "three full 10-point Power blocks are invested after Mana reaches S");
  assert.equal(vlad.statInvestment.Body, earnedBodyAt50 + 20,
    "two full 10-point Body blocks are invested after Mana reaches S");
  assert.equal(vlad.statInvestment.Power + vlad.statInvestment.Body, 99,
    "49 pre-specialization points and 50 post-Mana points remain cumulatively invested in Power/Body");
  assert.equal(lifetimeTotal(), 199, "49 ordinary SP plus 150 story SP are all recorded");
  assert.equal(vlad.statRanks.Power, "S",
    "Aura Knight's authored S-rank Power baseline remains S through level 100");
  assert.equal(vlad.statRanks.Body, "S",
    "Aura Knight's authored S-rank Body baseline remains S through level 100");
  assert.equal(vlad.statProgress.Power, 0,
    "Power has no next-rank progress after further SP investment at S rank");
  assert.equal(vlad.statProgress.Body, 0,
    "Body has no next-rank progress after further SP investment at S rank");
  assert.ok(vlad.storyProgression.postManaCycle, "the post-Mana allocation cycle must be initialized");
  assert.deepEqual(vlad.storyProgression.postManaCycle, { nextStat: "Body", investedInBlock: 0 },
    "50 post-Mana points complete Power/Body blocks of 10/10/10/10/10");

  const milestones = classKeys();
  for (const [level, kind] of [[1, "active"], [10, "passive"], [20, "active"], [30, "active"], [40, "active"]]) {
    assert.ok(milestones.includes(auraKnightClass.classId + ":" + level + ":" + kind),
      "Aura Knight " + kind + " milestone at class level " + level + " must be unlocked");
  }
  assert.equal(vlad.classProgression.unlockedSkills.length, 8,
    "four Swordsman actives and four Aura Knight actives are unlocked by their level milestones");
  assert.equal(vlad.classProgression.unlockedPassives.length, 2,
    "the Swordsman and Aura Knight level-10 passives are both unlocked");
  assert.equal(vlad.classProgression.unlockedUltimates.length, 1,
    "character level 100 grants the Aura Knight ultimate skill");
  assert.equal(new Set(vlad.classProgression.unlockedSkills).size, vlad.classProgression.unlockedSkills.length,
    "no active skill can be duplicated");
  assert.equal(new Set(vlad.classProgression.unlockedPassives).size, vlad.classProgression.unlockedPassives.length,
    "no passive skill can be duplicated");
  assert.equal(new Set(vlad.classProgression.unlockedUltimates).size, vlad.classProgression.unlockedUltimates.length,
    "no ultimate skill can be duplicated");

  const findSkill = id => {
    for (const definition of Object.values(catalogue.classes)) {
      const skill = [...(definition.active || []), ...(definition.passive || []), ...(definition.ultimates || [])].find(entry => entry.id === id);
      if (skill) return skill;
    }
    for (const pool of Object.values(catalogue.ultimates || {})) {
      const skill = pool.find(entry => entry.id === id);
      if (skill) return skill;
    }
    return null;
  };
  const activeAndUltimate = S.getUnlockedSkills(vlad, catalogue);
  assert.equal(activeAndUltimate.length, vlad.classProgression.unlockedSkills.length + vlad.classProgression.unlockedUltimates.length);
  assert.ok(activeAndUltimate.every(skill => skill && ["active", "ultimate"].includes(skill.kind)),
    "every unlocked active/ultimate ID resolves to a real skill in the shipped catalogue");
  assert.ok(vlad.classProgression.unlockedPassives.every(id => {
    const skill = findSkill(id);
    return skill && skill.kind === "passive";
  }), "every unlocked passive ID resolves to a real passive skill in the shipped catalogue");
  assert.ok(activeAndUltimate.some(skill => skill.classId === swordsmanClass.classId),
    "his Swordsman skills remain available after specialization");
  assert.ok(activeAndUltimate.some(skill => skill.classId === auraKnightClass.classId),
    "his Aura Knight skills are available by level 100");
  assert.ok(activeAndUltimate.some(skill => skill.kind === "ultimate"),
    "his Aura Knight ultimate resolves to the shipped catalogue");

  const restored = E.load(E.save(state));
  const restoredVlad = restored.world.order.namedAdventurers.adventurers[vladId];
  assert.equal(restoredVlad.level, 100);
  assert.equal(restoredVlad.className, "Aura Knight");
  assert.equal(restoredVlad.statInvestment.Mana, 100);
  assert.equal(restoredVlad.statInvestment.Power + restoredVlad.statInvestment.Body, 99);
  assert.deepEqual(restoredVlad.storyProgression.postManaCycle, { nextStat: "Body", investedInBlock: 0 });
  assert.deepEqual(restoredVlad.classProgression.unlockedSkills, vlad.classProgression.unlockedSkills);
  assert.deepEqual(restoredVlad.classProgression.unlockedPassives, vlad.classProgression.unlockedPassives);
  assert.deepEqual(restoredVlad.classProgression.unlockedUltimates, vlad.classProgression.unlockedUltimates);
});
