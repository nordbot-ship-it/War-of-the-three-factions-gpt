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

const encoded = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classDefinitions);
window.GameClassCatalog = classDefinitions;
window.GameSkillCatalogue = window.GameSkillSystem.build(classDefinitions);
require("../engine.js");

const E = window.GameEngine;
const S = window.GameSkillSystem;
const countries = [
  { id: "story-russia", name: "Russian Realm", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "story-japan", name: "Japanese Realm", origin: "Japanese", startingAdventurerPopulation: 20000 },
  { id: "story-korea", name: "Korean Realm", origin: "Korean", startingAdventurerPopulation: 20000 },
  { id: "story-italy", name: "Italian Realm", origin: "Italian", startingAdventurerPopulation: 20000 },
  { id: "story-old-english", name: "Old English Realm", origin: "Old English", startingAdventurerPopulation: 20000 }
];

function createState() {
  return E.createInitialState({
    id: "nine-story-adventurers",
    country: "Test",
    countryId: "story-test",
    lat: 0,
    lng: 0
  });
}

function storyRoster(state) {
  const registry = state.world.order.namedAdventurers;
  return Object.fromEntries(Object.entries(registry.storyCharacters || {}).map(([key, id]) => [
    key,
    registry.adventurers[id]
  ]));
}

function countBy(values, predicate) {
  return values.filter(predicate).length;
}

function makePolicyCharacter(key, promoted = false) {
  const progression = {
    currentClassId: "the_weakest_hunter",
    currentClassLevel: promoted ? 1 : 25,
    characterLevel: promoted ? 50 : 25,
    previousClasses: promoted ? [{ classId: "starting", className: "Starting Class", rank: "F" }] : []
  };
  return {
    id: "policy-" + key,
    name: key,
    storyCharacterKey: key,
    isAdventurer: true,
    isNamedAdventurer: true,
    status: "active",
    level: promoted ? 50 : 25,
    rank: "F",
    classProgression: progression,
    storyProgression: {},
    sp: 0,
    statRanks: { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
    statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 }
  };
}

test("the live class catalogue contains the seven SSR/SS promotion identities and story-only F-rank Hunter", () => {
  assert.equal(classDefinitions.classes.length, 272);
  assert.equal(window.GameClassCatalogueExtension.rows.length, 31);
  assert.equal(window.GameClassCatalogueExtension.storyOnlyRows.length, 1);
  assert.deepEqual(window.GameClassCatalogueExtension.storyOnlyRows.map(row => row.id), ["the_weakest_hunter"]);
  assert.equal(window.GameSkillCatalogue.classes.story_knight, undefined);
  assert.equal(window.GameClassSkillProfiles.story_knight, undefined);
  assert.equal(window.GameSkillCatalogue.classes.knight.rank, "C");
  assert.equal(window.GameSkillCatalogue.classes.knight.storyOnly, undefined);

  const hunter = window.GameSkillCatalogue.classes.the_weakest_hunter;
  assert.ok(hunter);
  assert.equal(hunter.rank, "F");
  assert.equal(hunter.storyOnly, true);
  assert.deepEqual(hunter.statRanks, { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" });
  assert.deepEqual(hunter.preferredWeaponTypes, ["Dagger", "Dagger"]);
  assert.deepEqual(hunter.dualWieldWeaponTypes, ["Dagger", "Dagger"]);
  assert.equal(hunter.active.length, 10);
  assert.ok(hunter.active.every(skill =>
    skill.actionType === "physical" && Number(skill.damageMultiplier) <= 0.6
  ));
  assert.ok(hunter.skillIdentity.focus.toLowerCase().includes("backstab"));

  const expected = {
    divine_sacred_beast: "SSR",
    shadow_monarch: "SSR",
    sword_god: "SSR",
    seal_knight_of_the_throne: "SSR",
    tang_sect: "SSR",
    arbiter_of_the_covenant: "SSR",
    barren_fang: "SS"
  };
  for (const [id, rank] of Object.entries(expected)) {
    assert.ok(window.GameSkillCatalogue.classes[id], id + " should be in the live catalogue");
    assert.equal(window.GameSkillCatalogue.classes[id].rank, rank, id + " promotion rank");
  }
});

test("a fresh world registers exactly nine unique story characters with the requested countries, classes and identities", () => {
  const state = createState();
  const result = E.initializeAdventurerWorld(state, countries);
  assert.equal(result.initialized, true);

  const registry = state.world.order.namedAdventurers;
  const story = storyRoster(state);
  assert.deepEqual(Object.keys(story).sort(), [
    "cellinia_texas", "holo_william", "lappland_saluzzo", "leon_kennedy",
    "long_haochen", "ryomen_sukuna", "sung_jin_woo", "tang_san", "vlad_soara"
  ]);
  assert.equal(countBy(Object.values(registry.adventurers), member => !!member.storyCharacterKey), 9);

  const expected = {
    vlad_soara: ["Vlad Soara", "Russian", "Swordsman", "E", 90],
    holo_william: ["Holo William", "Japanese", "High Medic", "C", 90],
    sung_jin_woo: ["Sung Jin-Woo", "Korean", "The Weakest Hunter", "F", 60],
    cellinia_texas: ["Cellinia Texas", "Italian", "Swordsman", "E", 50],
    long_haochen: ["Long Haochen", "Japanese", "Knight", "C", 90],
    tang_san: ["Tang San", "Korean", null, "C", 90],
    ryomen_sukuna: ["Ryomen Sukuna", "Japanese", null, "B", 10],
    lappland_saluzzo: ["Lappland Saluzzo", "Italian", "Swordsman", "E", 40],
    leon_kennedy: ["Leon Kennedy", "Old English", "Sharpshooter", null, 90]
  };
  for (const [key, [name, origin, className, rank, morality]] of Object.entries(expected)) {
    const member = story[key];
    assert.ok(member, key + " should spawn");
    assert.equal(member.name, name);
    assert.equal(member.origin, origin);
    if(rank)assert.equal(member.classRank, rank);
    assert.equal(member.morality, morality);
    if (className) assert.equal(member.className, className);
    assert.equal(member.storyCharacterKey, key);
    assert.equal(registry.storyCharacters[key], member.id);
  }
  assert.equal(story.long_haochen.classId, "knight");
  assert.equal(story.long_haochen.className, "Knight");
  assert.equal(story.long_haochen.classRank, "C");
  const leonClass=window.GameSkillCatalogue.classes.sharpshooter;
  assert.ok(leonClass,"the canonical Sharpshooter class must exist");
  assert.ok(["C","D"].includes(leonClass.rank),"Sharpshooter must have its authored C/D class rank");
  assert.equal(story.leon_kennedy.id,"story-leon-kennedy");
  assert.equal(story.leon_kennedy.classId,"sharpshooter");
  assert.equal(story.leon_kennedy.className,"Sharpshooter");
  assert.equal(story.leon_kennedy.classRank,leonClass.rank);
  assert.equal(story.leon_kennedy.sex,"Male");
  assert.deepEqual(story.leon_kennedy.behaviors,["flanker"]);

  assert.equal(story.sung_jin_woo.sex, "Male");
  assert.equal(story.tang_san.sex, "Male");
  assert.equal(story.ryomen_sukuna.sex, "Male");
  assert.equal(story.cellinia_texas.sex, "Female");
  assert.equal(story.lappland_saluzzo.sex, "Female");
  assert.equal(story.leon_kennedy.sex,"Male");

  assert.deepEqual(story.holo_william.preferredWeaponTypes, ["Staff"]);
  assert.deepEqual(story.sung_jin_woo.preferredWeaponTypes, ["Dagger"]);
  assert.deepEqual(story.sung_jin_woo.storyDualWieldWeaponTypes, ["Dagger", "Dagger"]);
  assert.deepEqual(story.cellinia_texas.storyDualWieldWeaponTypes, ["Long Sword", "Long Sword"]);
  assert.deepEqual(story.long_haochen.preferredWeaponTypes, ["Sword and Shield"]);
  assert.deepEqual(story.tang_san.preferredWeaponTypes, ["War Hammer"]);
  assert.deepEqual(story.ryomen_sukuna.preferredWeaponTypes, ["Wand"]);
  assert.deepEqual(story.lappland_saluzzo.storyDualWieldWeaponTypes, ["Long Sword", "Long Sword"]);
  assert.deepEqual(story.leon_kennedy.preferredWeaponTypes,["Pistol"]);
  assert.equal(story.leon_kennedy.storyDualWieldWeaponTypes,undefined,
    "Leon starts with one Pistol before level 50");

  const tangClass = window.GameSkillCatalogue.classes[story.tang_san.classProgression.currentClassId];
  const sukunaClass = window.GameSkillCatalogue.classes[story.ryomen_sukuna.classProgression.currentClassId];
  assert.equal(tangClass.rank, "C");
  assert.ok(tangClass.active.filter(skill => skill.actionType === "control").length >= 2,
    "Tang San's randomly selected C-rank class must be control-focused");
  assert.equal(sukunaClass.rank, "B");
  assert.ok(sukunaClass.active.filter(skill => skill.actionType === "debuff").length >= 2,
    "Ryomen Sukuna's randomly selected B-rank class must be debuffer-focused");

  const cellinia = story.cellinia_texas;
  const lappland = story.lappland_saluzzo;
  assert.equal(lappland.countryId, cellinia.countryId);
  assert.equal(lappland.partyId, cellinia.partyId);
  assert.ok(registry.parties[cellinia.partyId].memberIds.includes(lappland.id));
  assert.ok(E.getRelationship(state, lappland.id, cellinia.id).bond >= 60);
  assert.ok(E.getRelationship(state, cellinia.id, lappland.id).bond >= 60);
  E.adjustRelationship(state, lappland.id, cellinia.id, { bond: -100 });
  E.adjustRelationship(state, cellinia.id, lappland.id, { bond: -100 });
  assert.ok(E.getRelationship(state, lappland.id, cellinia.id).bond >= 60);
  assert.ok(E.getRelationship(state, cellinia.id, lappland.id).bond >= 60);

  const genericAdventurers = Object.values(registry.adventurers).filter(member => !member.storyCharacterKey);
  assert.ok(genericAdventurers.length > 0);
  assert.equal(genericAdventurers.some(member => member.className === "The Weakest Hunter"), false,
    "ordinary class rolls must not select the story-only class");
});

test("story identities, random starting classes, party links and death state persist across save/load and reinitialization", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const initial = storyRoster(state);
  const tangClassId = initial.tang_san.classProgression.currentClassId;
  const sukunaClassId = initial.ryomen_sukuna.classProgression.currentClassId;
  const leonClassId=initial.leon_kennedy.classProgression.currentClassId;
  const leonId=initial.leon_kennedy.id;
  const saved = E.save(state);
  const restored = E.load(saved);
  E.initializeAdventurerWorld(restored, countries);

  const afterLoad = storyRoster(restored);
  assert.equal(countBy(Object.values(restored.world.order.namedAdventurers.adventurers), member => !!member.storyCharacterKey), 9);
  assert.equal(afterLoad.leon_kennedy.id,leonId);
  assert.equal(afterLoad.leon_kennedy.classProgression.currentClassId,leonClassId);
  assert.equal(afterLoad.leon_kennedy.origin,"Old English");
  assert.equal(afterLoad.tang_san.classProgression.currentClassId, tangClassId);
  assert.equal(afterLoad.ryomen_sukuna.classProgression.currentClassId, sukunaClassId);
  assert.equal(afterLoad.lappland_saluzzo.partyId, afterLoad.cellinia_texas.partyId);

  const deadId = afterLoad.tang_san.id;
  afterLoad.tang_san.status = "dead";
  afterLoad.tang_san.availableForAdventure = false;
  E.initializeAdventurerWorld(restored, countries);
  const finalStory = storyRoster(restored);
  assert.equal(finalStory.tang_san.id, deadId);
  assert.equal(finalStory.tang_san.status, "dead");
  assert.equal(countBy(Object.values(restored.world.order.namedAdventurers.adventurers),
    member => member.storyCharacterKey === "tang_san"), 1);
});

test("the eight additional characters promote at level 50 to their exact authored SSR/SS classes and preserve investments", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const story = storyRoster(state);
  const targets = {
    holo_william: ["divine_sacred_beast", "SSR"],
    sung_jin_woo: ["shadow_monarch", "SSR"],
    cellinia_texas: ["sword_god", "SSR"],
    long_haochen: ["seal_knight_of_the_throne", "SSR"],
    tang_san: ["tang_sect", "SSR"],
    ryomen_sukuna: ["arbiter_of_the_covenant", "SSR"],
    lappland_saluzzo: ["barren_fang", "SS"],
    leon_kennedy: ["menace", "SSR"]
  };

  for (const [key, [targetId, targetRank]] of Object.entries(targets)) {
    const member = story[key];
    while (member.level < 49) E.levelUpCharacter(member);
    member.statInvestment.Power += 7;
    member.statProgress.Power += 1;
    const beforePromotion = structuredClone(member.statInvestment);
    const result = E.levelUpCharacter(member);
    assert.equal(result.level, 50);
    assert.equal(member.classProgression.currentClassId, targetId, key + " promotion target");
    assert.equal(member.classRank, targetRank, key + " promotion rank");
    assert.equal(member.classProgression.previousClasses.length, 1);
    for (const stat of ["Magic", "Mana", "Body", "Power", "Knowledge"]) {
      assert.ok(member.statInvestment[stat] >= beforePromotion[stat],
        key + " must preserve " + stat + " investment totals");
    }
  }

  const preservationState = createState();
  E.initializeAdventurerWorld(preservationState, countries);
  const preservationTarget = storyRoster(preservationState).sung_jin_woo;
  preservationTarget.statRanks.Power = "B";
  preservationTarget.statInvestment.Power = 23;
  preservationTarget.statProgress.Power = 3;
  S.specialize(
    preservationTarget,
    window.GameSkillCatalogue.classes.shadow_monarch,
    window.GameSkillCatalogue,
    50,
    { storyException: true, storyPromotionKey: "sung_jin_woo", preserveStatRanks: true }
  );
  assert.equal(preservationTarget.statInvestment.Power, 23,
    "promotion must preserve lifetime Power investment");
  assert.equal(preservationTarget.statProgress.Power, 3,
    "promotion must preserve partial Power progress");
  assert.equal(preservationTarget.classProgression.previousClasses[0].statRanks.Power, "B",
    "the promotion history must preserve the earned pre-promotion Power rank");

  assert.deepEqual(story.holo_william.preferredWeaponTypes, ["Staff"]);
  assert.deepEqual(story.sung_jin_woo.storyDualWieldWeaponTypes, ["Dagger", "Dagger"]);
  assert.deepEqual(story.cellinia_texas.storyDualWieldWeaponTypes, ["Long Sword", "Long Sword"]);
  assert.deepEqual(story.long_haochen.preferredWeaponTypes, ["Long Sword"]);
  assert.deepEqual(story.long_haochen.storyDualWieldWeaponTypes, ["Long Sword", "Long Sword"]);
  assert.deepEqual(story.tang_san.preferredWeaponTypes, ["War Hammer"]);
  assert.deepEqual(story.ryomen_sukuna.preferredWeaponTypes, ["Wand"]);
  assert.deepEqual(story.lappland_saluzzo.storyDualWieldWeaponTypes, ["Long Sword", "Long Sword"]);
  assert.deepEqual(story.leon_kennedy.preferredWeaponTypes,["Pistol"]);
  assert.deepEqual(story.leon_kennedy.storyDualWieldWeaponTypes,["Pistol","Axe"]);
  assert.equal(story.leon_kennedy.className,"Menace");
});

test("pre-level-50 SP follows the primary-rank-then-secondary-catch-up rule", () => {
  const cases = [
    ["holo_william", ["Magic", "Magic", "Magic"]],
    ["sung_jin_woo", ["Power", "Body", "Power"]],
    ["cellinia_texas", ["Power", "Body", "Power"]],
    ["long_haochen", ["Body", "Power", "Body"]],
    ["tang_san", ["Power", "Body", "Power"]],
    ["ryomen_sukuna", ["Mana", "Magic", "Mana"]],
    ["lappland_saluzzo", ["Magic", "Body", "Magic"]],
    ["leon_kennedy", ["Body", "Power", "Body"]]
  ];
  for (const [key, expected] of cases) {
    const character = makePolicyCharacter(key);
    character.sp = expected.length;
    const result = E.autoInvestCharacterSP(character, expected.length);
    assert.deepEqual(result.invested.map(entry => entry.stat), expected, key + " pre-50 investment order");
    assert.equal(character.sp, 0);
  }
});

test("post-level-50 SP block rotations persist and are shared with Veterancy SP", () => {
  const cases = [
    ["holo_william", 5, ["Mana", "Mana", "Mana", "Mana", "Mana"]],
    ["sung_jin_woo", 5, ["Mana", "Mana", "Mana", "Mana", "Mana"]],
    ["tang_san", 5, ["Mana", "Mana", "Mana", "Mana", "Mana"]],
    ["cellinia_texas", 31, [...Array(20).fill("Body"), ...Array(10).fill("Power"), "Body"]],
    ["long_haochen", 21, [...Array(10).fill("Body"), ...Array(5).fill("Mana"), ...Array(5).fill("Magic"), "Body"]],
    ["ryomen_sukuna", 21, [...Array(10).fill("Magic"), ...Array(10).fill("Mana"), "Magic"]],
    ["lappland_saluzzo", 31, [...Array(10).fill("Magic"), ...Array(10).fill("Body"), ...Array(10).fill("Mana"), "Magic"]],
    ["leon_kennedy",21,[...Array(10).fill("Body"),...Array(10).fill("Power"),"Body"]]
  ];
  for (const [key, count, expected] of cases) {
    const character = makePolicyCharacter(key, true);
    character.sp = count;
    const result = E.autoInvestCharacterSP(character, count);
    assert.deepEqual(result.invested.map(entry => entry.stat), expected, key + " post-50 SP sequence");
    assert.equal(character.storyProgression.post50SPCycle?.investedInBlock || 0,
      key === "cellinia_texas" || key === "long_haochen" || key === "ryomen_sukuna" || key === "lappland_saluzzo" || key === "leon_kennedy" ? 1 : 0);
  }

  const state = createState();
  E.initializeAdventurerWorld(state, countries);
  const holo = storyRoster(state).holo_william;
  holo.classProgression.previousClasses.push({ classId: "high_medic", className: "High Medic", rank: "C" });
  const record = E.ensureVeterancyRecord(holo);
  record.veterancySP = 1;
  holo.veterancySP = 1;
  const veterancy = E.autoInvestVeterancySP(holo);
  assert.deepEqual(veterancy.invested.map(entry => entry.stat), ["Mana"]);
  assert.equal(record.veterancySP, 0);
  const leon=storyRoster(state).leon_kennedy;
  leon.classProgression.previousClasses.push({classId:"sharpshooter",className:"Sharpshooter",rank:leon.classRank,level:50});
  const leonRecord=E.ensureVeterancyRecord(leon);
  leonRecord.veterancySP=11;
  leon.veterancySP=11;
  const leonVeterancy=E.autoInvestVeterancySP(leon);
  assert.deepEqual(leonVeterancy.invested.map(entry=>entry.stat),[...Array(10).fill("Body"),"Power"]);
  assert.equal(leonRecord.veterancySP,0);

  const lappland = storyRoster(state).lappland_saluzzo;
  lappland.classProgression.previousClasses.push({ classId: "swordsman", className: "Swordsman", rank: "E" });
  lappland.sp = 3;
  E.autoInvestCharacterSP(lappland, 3);
  const restored = E.load(E.save(state));
  const savedLappland = restored.world.order.namedAdventurers.adventurers[lappland.id];
  assert.deepEqual(savedLappland.storyProgression.post50SPCycle, {
    blockIndex: 0,
    investedInBlock: 3
  });
});

test("world-battle progression copies retain story-specific weapon and SP-rotation fields", () => {
  const source = {
    storyCharacterKey: "lappland_saluzzo",
    storyProgression: { post50SPCycle: { blockIndex: 2, investedInBlock: 4 } },
    preferredWeaponTypes: ["Long Sword"],
    storyDualWieldWeaponTypes: ["Long Sword", "Long Sword"],
    behaviors:["flanker"]
  };
  const target = {};
  E.copyWorldBattleProgression(target, source);
  assert.deepEqual(target.storyProgression, source.storyProgression);
  assert.deepEqual(target.preferredWeaponTypes, source.preferredWeaponTypes);
  assert.deepEqual(target.storyDualWieldWeaponTypes, source.storyDualWieldWeaponTypes);
  assert.deepEqual(target.behaviors,source.behaviors);
});

test("generated country naming guarantees five required origins without overwriting existing assignments", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const match = html.match(/function assignCountryNames\(countries,seed\)\{[\s\S]*?\n\}\nfunction assignCountrySettlementNames/);
  assert.ok(match, "index.html must expose the real country naming function");
  const source = match[0].replace(/\nfunction assignCountrySettlementNames$/, "");
  const build = new Function("window", "hash", source + "\nreturn assignCountryNames;");
  const names = {
    Russian: { country: ["Rus"] },
    Japanese: { country: ["Nihon"] },
    Korean: { country: ["Joseon"] },
    Italian: { country: ["Italia"] },
    "Old English": { country: ["Alder"] }
  };
  const windowStub = { GameCountryNameData: names, GameCountryNaming: { selectNames: pool => pool.slice() } };
  const assign = build(windowStub, () => 0);
  const generated = [
    { origin: "Russian" },
    { origin: "French" },
    { origin: "Old German" },
    { origin: "Old Greek" },
    { origin: "Italian" }
  ];
  assign(generated, 1234);
  assert.deepEqual(new Set(generated.map(country => country.origin)),
    new Set(["Russian", "Japanese", "Korean", "Italian", "Old English"]));
});
