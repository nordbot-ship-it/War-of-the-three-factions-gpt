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
  assert.equal(templates.human.hp, 45);
  assert.equal(templates.human.baseStats.hp, 45);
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
    assert.equal(definition.baseStats.hp, 100);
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
  assert.equal(state.player.maxHp, 214, "Oni Body scales the 100 HP race base and the level-3 Lord adds four flat HP");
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


test("creature health pools follow the shared rank-specific weapon, staff, skill, size, and resistance model", () => {
  const baseIds = window.GameRaceMonsterCatalog.creatureIds.filter(id => !/_evo[123]$/.test(id));
  assert.equal(baseIds.length, window.GameRaceMonsterCatalog.baseCreatureCount);
  assert.equal(baseIds.length, 140);
  const calibration = window.GameRaceMonsterCatalog.healthCalibration;
  const statRankMultiplier = { F:.75, E:1, D:1.25, C:1.6, B:2.1, A:2.8, S:3.8 };
  const rankIndex = { F:0, E:1, D:2, C:3, B:4, A:5, S:6 };
  const expectedHealth = definition => {
    const rank = String(definition.rank || "E").toUpperCase();
    const rating = calibration.rankEquipmentRatings[rank];
    const overallMultiplier = 1 + ((rankIndex[rank] ?? 1) - 1) * .12;
    const powerStatRank = rank === "S" ? "A" : rank;
    const magicStatRank = rank === "S" ? "S" : rank;
    const powerScale = statRankMultiplier[powerStatRank] * overallMultiplier;
    const magicScale = statRankMultiplier[magicStatRank] * overallMultiplier;
    const physical = Math.round((1 + rating.weapon / 100) * powerScale * calibration.standardPhysicalSkillCoefficient);
    const magical = Math.round(calibration.standardSpellBaseDamage * magicScale * (1 + rating.staff / 10000));
    const physicalResistance = Math.max(0, Math.min(.85, Number(definition.physicalResistance ?? definition.baseStats?.physicalResistance) || 0));
    const magicalResistance = Math.max(0, Math.min(.85, Number(definition.magicalResistance ?? definition.baseStats?.magicalResistance) || 0));
    const reference = Math.max(1, physical * (1 - physicalResistance), magical * (1 - magicalResistance));
    const size = Math.max(.1, Math.min(10, Number(definition.size) || 1));
    const sizeFactor = calibration.sizeFactorBase + Math.min(calibration.sizeFactorMaxBonus, size * calibration.sizeFactorPerSize);
    const defense = Math.max(0, Number(definition.baseStats?.defense ?? definition.defense) || 0);
    const defenseFactor = 1 + Math.min(calibration.defenseFactorMaxBonus, defense * calibration.defenseFactorPerPoint);
    const raceFamily = String(definition.raceFamily || definition.raceSummonRequirement || definition.race || "").toLowerCase();
    const elite = rank === "S" && (raceFamily === "dragon" || /golem/i.test(definition.name)) ? calibration.sRankDragonGolemMultiplier : 1;
    const authoredOverride=Math.max(0,Number(definition.healthCalibrationOverride)||0);
    return { hp: authoredOverride>0?Math.round(authoredOverride):Math.max(1, Math.round(reference * calibration.standardHitBudget * sizeFactor * defenseFactor * elite)), reference };
  };
  const ranks = ["F", "E", "D", "C", "B", "A", "S"];
  const byRank = Object.fromEntries(ranks.map(rank => [rank, []]));
  for (const id of baseIds) {
    const base = units[id];
    assert.ok(base, "missing base summon " + id);
    assert.equal(typeof base.isHumanoid, "boolean", id + " needs explicit humanoid anatomy");
    assert.equal(typeof base.canUseWeapons, "boolean", id + " needs explicit weapon capability");
    assert.equal(base.canUseWeapons, base.isHumanoid, id + " weapon capability must match its anatomy");
    const expected = expectedHealth(base);
    assert.equal(base.hp, expected.hp, id + " calibrated per-individual HP");
    assert.equal(base.baseStats.hp, expected.hp, id + " calibrated baseStats HP");
    const standardHitsToDefeat = base.hp / expected.reference;
    if(!(Number(base.healthCalibrationOverride)>0)){
      assert.ok(standardHitsToDefeat >= 1.5 && standardHitsToDefeat <= 5.5,
        id + " should take multiple same-rank standard attacks, not one hit or 100 hits: " + standardHitsToDefeat);
    }
    byRank[String(base.rank || "E").toUpperCase()].push(base.hp);
    if (base.isHumanoid) {
      assert.equal(base.damage, 1, id + " humanoid base damage");
      assert.equal(base.baseStats.damage, 1, id + " humanoid baseStats damage");
    }
    for (let stage = 1; stage <= 3; stage++) {
      const evolved = units[id + "_evo" + stage];
      assert.ok(evolved, "missing evolution " + id + "_evo" + stage);
      assert.equal(evolved.isHumanoid, base.isHumanoid, id + " evolution anatomy");
      assert.equal(evolved.canUseWeapons, base.canUseWeapons, id + " evolution weapon capability");
      const hpMultiplier = [1, 1.35, 1.8, 2.4][stage];
      assert.equal(evolved.hp, Math.round(base.hp * hpMultiplier), id + " evolution HP multiplier");
      assert.equal(evolved.baseStats.hp, Math.round(base.hp * hpMultiplier), id + " evolution baseStats HP");
      const expectedDamage = base.isHumanoid ? 1 : Math.max(1, Math.round(base.damage * hpMultiplier));
      assert.equal(evolved.damage, expectedDamage, id + " natural damage only follows its existing evolution multiplier");
      assert.equal(evolved.baseStats.damage, expectedDamage, id + " evolved natural damage remains in baseStats");
    }
  }
  const median = values => {
    const sorted = values.slice().sort((a,b) => a-b);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  };
  const medians = ranks.map(rank => median(byRank[rank])).filter(Number.isFinite);
  for (let i = 1; i < medians.length; i++) {
    assert.ok(medians[i] > medians[i - 1], ranks[i] + " median creature health should exceed the previous rank");
  }
  const sRank = baseIds.map(id => units[id]).filter(unit => unit.rank === "S");
  const dragonGolem = sRank.filter(unit => String(unit.raceFamily || "").toLowerCase() === "dragon" || /golem/i.test(unit.name));
  const otherS = sRank.filter(unit => !dragonGolem.includes(unit));
  assert.equal(dragonGolem.length, 3, "the S-rank Dragon and Golem health group includes both Dragons and the Earth Golem");
  assert.ok(Math.min(...dragonGolem.map(unit => unit.hp)) > Math.max(...otherS.map(unit => unit.hp)),
    "S-rank Dragons and Golems should have the largest individual base HP pools");
  assert.equal(units.beast_thunderbird.damage, 37, "non-humanoid authored damage must not be capped by stack size");
  assert.equal(units.beast_chimera.damage, 45);
  assert.equal(units.beast_phoenix.damage, 35);
  assert.equal(units.dragon_primordial.damage, 68);
  assert.ok(units.beast_thunderbird.damage * E.maxStackForSize(units.beast_thunderbird.size) > 68,
    "legal stack output may exceed the old single-Dragon reference cap");
  assert.equal(units.beast_thunderbird_evo1.damage, 50, "evolved natural damage is not recapped");
  assert.equal(units.slime.hp, 10, "ordinary Slime retains its explicitly approved 10 HP base pool");
  assert.equal(units.slime.baseStats.hp, 10, "Slime baseStats retain the same 10 HP override");
  assert.equal(window.GameRaceMonsterCatalog.healthCalibration.standardHitBudget, 2.0,
    "the reduced standard hit budget corrects excessive starting creature health");
  const ordinaryStartingCreatures=baseIds.map(id=>units[id]).filter(unit=>unit.rank==="F"&&Number(unit.size)<=1.5&&unit.id!=="slime");
  assert.ok(ordinaryStartingCreatures.length>0);
  assert.ok(ordinaryStartingCreatures.every(unit=>unit.hp<88),
    "ordinary F-rank starting creatures with size at most 1.5 remain below the reported 88 HP starting value");
  assert.equal(units.slime.damage, 1, "ordinary Slime retains its authored 1 base damage");
  assert.equal(units.wolf.damage, 7, "ordinary Wolf retains its authored 7 base damage");
  assert.equal(units.vampiric_ancient.damage, 1, "humanoid Vampire base damage remains one");
});

test("stack HP is per-individual health multiplied by the actual stack count", () => {
  const state = createState();
  const stack = E.summonUnit(state, "wolf", 4, { x: 2, y: 2 }, true);
  assert.equal(stack.unitMaxHp, units.wolf.hp);
  assert.equal(stack.maxHp, units.wolf.hp * 4);
  assert.equal(stack.hp, units.wolf.hp * 4);
  assert.equal(stack.count, 4);
});

test("Vassal race HP baselines use the calibrated health scale and preserve rank/level progression", () => {
  const races = ["human", "slime", "elf", "dark_elf", "dwarf", "orc", "goblin", "dragon", "vampire", "fairy", "fallen_angel"];
  const baseline = Object.fromEntries(races.map(race => [race, E.vassalCombatStats({ race, level: 1, rank: "E" })]));
  assert.equal(baseline.human.hp, 45, "Human Vassal starts from the canonical 45 HP anchor");
  assert.ok(baseline.slime.hp > 0 && baseline.slime.hp < 150,
    "Slime Vassals use a finite creature-family health baseline rather than an immortal HP override");
  assert.ok(baseline.dragon.hp > baseline.human.hp,
    "Dragon Vassal baseline should exceed Human: " + JSON.stringify(Object.fromEntries(["human","slime","elf","dwarf","orc","goblin","dragon","vampire","fairy","fallen_angel"].map(race => [race, baseline[race].hp]))));
  assert.ok(baseline.fairy.hp < baseline.human.hp,
    "small Fairy Vassals retain a smaller health pool than the Human anchor");
  for (const race of races) {
    assert.ok(Number.isFinite(baseline[race].hp) && baseline[race].hp > 0 && baseline[race].hp < 200,
      race + " Vassal baseline should be a finite race-scaled HP pool");
  }
  const ranked = E.vassalCombatStats({ race: "human", level: 1, rank: "S" });
  const levelled = E.vassalCombatStats({ race: "human", level: 6, rank: "E" });
  assert.equal(ranked.hp, Math.round(45 * 3.8), "Vassal rank scaling remains unchanged");
  assert.equal(levelled.hp, Math.round(45 * 1.3), "Vassal level scaling remains unchanged");
});

test("saved Vassals adopt their calibrated race HP while preserving their current health percentage", () => {
  const state = createState();
  state.vassals = [{
    id: "saved-slime-vassal",
    name: "Saved Slime Vassal",
    race: "slime",
    level: 5,
    rank: "E",
    status: "loyal",
    hp: 60,
    maxHp: 120,
    statRanks: { Magic:"E", Mana:"E", Body:"E", Power:"E", Knowledge:"E" },
    statInvestment: {},
    statProgress: {},
    injuries: [],
    wounds: [],
    statusEffects: []
  }];
  const loaded = E.load(state);
  const vassal = loaded.vassals.find(member => member.id === "saved-slime-vassal");
  const calibrated = E.vassalCombatStats(vassal);
  assert.equal(vassal.maxHp, calibrated.hp, "saved Vassal max HP adopts the current calibrated baseline and rank/level growth");
  assert.ok(Math.abs(vassal.hp / vassal.maxHp - .5) < .001,
    "saved Vassal HP percentage survives the max-HP rebalance");
});

test("save hydration rebases creature HP while preserving each living member's health percentage", () => {
  const state = createState();
  const summonedWolf = E.summonUnit(state, "wolf", 2, { x: 2, y: 2 }, true);
  const stack = state.units.find(unit => unit.id === summonedWolf.id);
  stack.unitMaxHp = 100;
  stack.maxHp = 200;
  stack.hp = 75;
  stack.individualHp = [50, 25];
  stack.level = 30;
  const summonedSlime = E.summonUnit(state, "slime", 1, { x: 3, y: 2 }, true);
  const slime = state.units.find(unit => unit.id === summonedSlime.id);
  slime.unitMaxHp = 10;
  slime.maxHp = 10;
  slime.hp = 5;
  slime.damage = 0;

  const loaded = E.load(state);
  const evolvedWolf = loaded.units.find(unit => unit.id === stack.id);
  const loadedSlime = loaded.units.find(unit => unit.id === slime.id);
  const evolvedDefinition = units.wolf_evo1;
  assert.equal(evolvedWolf.unitKey, "wolf_evo1", "the saved Wolf still follows its normal level-30 evolution");
  assert.equal(evolvedWolf.unitMaxHp, evolvedDefinition.hp);
  assert.equal(evolvedWolf.maxHp, evolvedDefinition.hp * 2);
  assert.equal(evolvedWolf.count, 2);
  assert.ok(Math.abs(evolvedWolf.individualHp[0] / evolvedDefinition.hp - .5) < .001);
  assert.ok(Math.abs(evolvedWolf.individualHp[1] / evolvedDefinition.hp - .25) < .001);
  assert.ok(Math.abs(evolvedWolf.hp / evolvedWolf.maxHp - .375) < .001);
  assert.equal(loadedSlime.unitMaxHp, units.slime.hp, "Slime uses the real catalogue health pool");
  assert.equal(loadedSlime.maxHp, units.slime.hp);
  assert.ok(Math.abs(loadedSlime.hp / loadedSlime.maxHp - .5) < .001);
  assert.equal(loadedSlime.damage, 1, "Slime load hydration must not force zero natural damage");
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
    { id: "test-b-class", class_name: "Veteran Fighter", rank: "B", category: "Physical Fighter" },
    { id: "test-a-class", class_name: "Grand Arcanist", rank: "A", category: "Mage" }
  ]);
  const unit = {
    id: "specialization-test", level: 50, rank: "B", overallRank: "B", classRank: "B",
    classId: "test-b-class", className: "Veteran Fighter",
    statRanks: { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
    statInvestment: { Magic: 7, Mana: 2, Body: 4, Power: 3, Knowledge: 1 },
    equipment: { weapon: window.GameItemCatalog.createInstance("f-bronze-long-sword") },
    classProgression: {
      currentClassId: "test-b-class", currentClassLevel: 50, characterLevel: 50,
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


test("universal starter creatures carry explicit anatomy and authored natural damage", () => {
  const expected = {
    slime: [false, 1],
    rat: [false, 4],
    bat: [false, 5],
    wolf: [false, 7],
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
  }
});

test("Constructs keep Construct race while using the existing humanoid gear path", () => {
  const constructRoots = ["dwarf_titan", "dragon_flameknight"];
  const expectedNames = {
    dwarf_titan: ["Earth Golem", "Granite Titan", "Adamant Colossus", "Worldforge Titan"],
    dragon_flameknight: ["Lava Golem", "Molten Golem", "Volcanic Colossus", "Magma Titan"]
  };
  for (const rootId of constructRoots) {
    const root = units[rootId];
    assert.ok(root, "missing Construct root " + rootId);
    assert.equal(root.race, "construct", rootId + " race");
    assert.equal(root.isHumanoid, true, rootId + " uses existing humanoid anatomy");
    assert.equal(root.canUseWeapons, true, rootId + " can use weapons");
    assert.equal(root.damage, 1, rootId + " follows existing humanoid base-damage rules");
    assert.equal(root.baseStats.damage, 1, rootId + " baseStats follow humanoid damage rules");
    assert.equal(root.raceSummonRequirement, rootId === "dwarf_titan" ? "dwarf" : "dragon",
      rootId + " keeps its existing source summon requirement");
    const chain = [root, ...[1, 2, 3].map(stage => units[rootId + "_evo" + stage])];
    assert.deepEqual(chain.map(unit => unit.name), expectedNames[rootId]);
    for (const form of chain) {
      assert.equal(form.race, "construct", form.name + " race");
      assert.equal(form.isHumanoid, true, form.name + " humanoid flag");
      assert.equal(form.canUseWeapons, true, form.name + " weapon capability");
    }
    const gearUser = { ...JSON.parse(JSON.stringify(root)), id: "gear-test-" + rootId, equipment: {} };
    const weapon = E.createWeapon("Construct Test Weapon", "F", 100);
    const armor = E.createArmor("Construct Test Armor", "F", 100, 50);
    assert.equal(E.unitCanUseWeapons(gearUser), true);
    E.equipGear(gearUser, "weapon", weapon);
    E.equipGear(gearUser, "helmet", armor);
    assert.equal(gearUser.equipment.weapon.kind, "weapon", root.name + " accepts a weapon");
    assert.equal(gearUser.equipment.helmet.kind, "armor", root.name + " accepts armor");
  }
});

test("named Colossus and Titan evolutions use their confirmed race classifications", () => {
  const constructOverrides = [
    { id: "elf_grovewarden_evo3", name: "Verdant Colossus", root: "elf_grovewarden" },
    { id: "elf_stormlord_evo2", name: "Storm Titan", root: "elf_stormlord" },
    { id: "dwarf_ironbreaker_evo3", name: "Forge Colossus", root: "dwarf_ironbreaker" }
  ];
  for (const item of constructOverrides) {
    const root = units[item.root], form = units[item.id];
    assert.ok(root && form, "missing root/evolution " + item.id);
    assert.equal(form.name, item.name);
    assert.equal(form.race, "construct", item.name + " is Construct");
    assert.equal(form.raceFamily, root.raceFamily, item.name + " preserves source raceFamily");
    assert.equal(form.raceSummonRequirement, root.raceSummonRequirement,
      item.name + " preserves source summon requirement");
    assert.equal(form.evolutionRootId, root.id);
    assert.equal(form.evolvesFrom, item.root + (item.id.endsWith("_evo2") ? "_evo1" : "_evo2"));
  }

  assert.equal(units.dwarf_ironbreaker_evo2.name, "Titanbreaker");
  assert.equal(units.dwarf_ironbreaker_evo2.race, "dwarf", "Titanbreaker remains Dwarf");
  for (const [id, name] of [
    ["slime_colossus", "Slime Colossus"],
    ["slime_colossus_evo1", "Slime Titan"],
    ["slime_colossus_evo2", "Primordial Colossus"]
  ]) {
    assert.equal(units[id].name, name);
    assert.equal(units[id].race, "slime", name + " remains Slime");
  }
  assert.equal(units.beast_behemoth_evo3.name, "Titan of the Deep");
  assert.equal(units.beast_behemoth_evo3.race, "beast", "Titan of the Deep remains Beast");
});

test("Draconid-named Dragon-lineage forms remain Draconic humanoids, not animal-bodied Dragons", () => {
  const draconidForms = [
    ["dragon_glider", "Draconid Scout"],
    ["dragon_glider_evo1", "Draconid Stalker"],
    ["dragon_glider_evo2", "Draconid Skyguard"],
    ["dragon_glider_evo3", "Draconic Starcaller"],
    ["dragon_guard", "Draconid Guardian"],
    ["dragon_guard_evo1", "Drake Guardian"],
    ["dragon_guard_evo2", "Wyrm Guardian"],
    ["dragon_guard_evo3", "Ancient Draconic Warden"],
    ["dragon_warden", "Draconic Warden"],
    ["dragon_warden_evo1", "Dragonlord Warden"],
    ["dragon_warden_evo2", "Elder Dragon Sentinel"],
    ["dragon_warden_evo3", "Primordial Dragon Warden"]
  ];
  for (const [id, name] of draconidForms) {
    const form = units[id];
    assert.ok(form, "missing Draconid form " + id);
    assert.equal(form.name, name);
    assert.equal(form.race, "draconic", name + " retains Draconic race");
    assert.equal(form.raceSummonRequirement, "dragon", name + " remains in Dragon summon lineage");
    assert.equal(form.isHumanoid, true, name + " is humanoid");
    assert.equal(form.canUseWeapons, true, name + " can use weapons");
  }
  for (const id of ["dragon_fang", "dragon_spitter", "dragon_frost", "dragon_storm",
    "dragon_eldersage", "dragon_skyterror", "dragon_ancient", "dragon_primordial"]) {
    assert.equal(units[id].isHumanoid, false, id + " keeps its animal-bodied anatomy");
    assert.equal(units[id].canUseWeapons, false, id + " does not gain humanoid weapon permission");
  }
});

test("Primordial Dragon's final evolution is named Creator Dragon", () => {
  const root = units.dragon_primordial;
  const final = units.dragon_primordial_evo3;
  assert.ok(root && final, "Primordial Dragon and its final evolution must exist");
  assert.equal(final.name, "Creator Dragon");
  assert.equal(final.evolution, 3);
  assert.equal(final.evolutionRootId, root.id);
  assert.equal(final.evolvesFrom, "dragon_primordial_evo2");
  assert.equal(final.race, "draconic");
  assert.equal(final.raceSummonRequirement, "dragon");
  assert.equal(final.isHumanoid, false);
  assert.equal(final.canUseWeapons, false);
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
  assert.deepEqual(unit.statRanks, { Magic: "A", Mana: "A", Body: "S", Power: "S", Knowledge: "A" });
});
