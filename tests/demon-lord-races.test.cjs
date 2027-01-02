const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

global.window = {
  GameItemCatalog: {
    get: id => id === "iron_blade"
      ? {id:"iron_blade",kind:"weapon",name:"Iron Blade",rank:"E",weaponType:"Long Sword",rating:1000,apCost:20}
      : id === "leather_armor"
        ? {id:"leather_armor",kind:"armor",name:"Leather Armor",rank:"E",slot:"Cuirass",physicalRating:100,magicRating:50,apCost:18}
        : null,
    list: filters => ["iron_blade","leather_armor"].map(id=>({
      id,kind:id==="iron_blade"?"weapon":"armor",name:id==="iron_blade"?"Iron Blade":"Leather Armor",
      rank:"E",weaponType:"Long Sword",slot:"Cuirass",rating:1000,physicalRating:100,magicRating:50,
      apCost:id==="iron_blade"?20:18
    })).filter(item=>(!filters?.kind||item.kind===filters.kind)&&(!filters?.rank||item.rank===filters.rank)),
    register: () => null,
    createInstance: id => id === "iron_blade"
      ? {id:"test-iron-blade",catalogId:"iron_blade",kind:"weapon",name:"Iron Blade",rank:"E",weaponType:"Long Sword",rating:1000,apCost:20,durability:100,maxDurability:100}
      : id === "leather_armor"
        ? {id:"test-leather-armor",catalogId:"leather_armor",kind:"armor",name:"Leather Armor",rank:"E",physicalRating:100,magicRating:50,apCost:18,durability:100,maxDurability:100}
        : null,
    recipes: {
      iron_blade:{name:"Iron Blade",ap:20,materials:{},kind:"weapon",rank:"E"},
      leather_armor:{name:"Leather Armor",ap:18,materials:{},kind:"armor",rank:"E"},
      gold_bundle:{name:"Zenny",ap:25,materials:{},kind:"currency",amount:100},
      gold_bundle_200:{name:"Zenny (200)",ap:35,materials:{},kind:"currency",amount:200}
    }
  },
  GameSkillCatalogue: {
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
      classId: "race-test-" + rank,
      className: "Race Test " + rank,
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
const ui = fs.readFileSync(require.resolve("../dev.html"), "utf8");

function createState() {
  return E.createInitialState({
    id: "race-test",
    country: "Test Country",
    countryId: "race-test-country",
    lat: 0,
    lng: 0
  });
}

function setStat(state, stat, rank) {
  state.player.stats[stat] = rank;
  state.player.statRanks = state.player.statRanks || {};
  state.player.statRanks[stat] = rank;
}

test("starter creatures are part of the unified race catalogue with inherited evolutions and skills", () => {
  const families = {
    slime: "slime",
    wolf: "beast",
    bat: "beast",
    dark_elf: "elf",
    rat: "beast",
    goblin: "fairy",
    kobold: "beast",
    orc: "oni"
  };
  const units = E.catalogs.units;
  const exported = window.GameRaceMonsterCatalog.creatureIds;

  assert.equal(new Set(exported).size, exported.length, "race catalogue IDs must not contain duplicates");
  for (const [id, family] of Object.entries(families)) {
    const root = units[id];
    assert.ok(root, id + " should exist in the engine unit catalogue");
    assert.equal(root.raceFamily, family);
    assert.equal(root.raceSummonRequirement, "always");
    assert.equal(root.species, id);
    assert.equal(root.race, family);
    assert.ok(exported.includes(id), id + " should be exported in the race catalogue");
    assert.ok(root.playstyle && typeof root.playstyle === "object", id + " should retain its generated personality/playstyle");
    assert.ok(root.skillPools && Object.keys(root.skillPools).length > 0, id + " should retain its skill pools");

    for (let stage = 1; stage <= 3; stage++) {
      const evolved = units[id + "_evo" + stage];
      assert.ok(evolved, id + " evolution " + stage + " should exist");
      assert.equal(evolved.evolutionRootId, id);
      assert.equal(evolved.raceFamily, family);
      assert.equal(evolved.raceSummonRequirement, "always");
      assert.equal(evolved.race, family);
      assert.ok(exported.includes(evolved.id));
      assert.ok(evolved.playstyle && evolved.skillPools);
    }
  }
  assert.equal(window.GameRaceMonsterCatalog.count, exported.length);
});

test("summoning counts individual creatures by assigned family, not summon actions", () => {
  const state = createState();
  state.player.race = "human";
  state.player.raceChosen = true;
  state.player.stats.Creation = "S";

  const wolf = E.summonUnit(state, "wolf", 3, { x: 2, y: 2 }, true);
  E.summonUnit(state, "rat", 2, { x: 3, y: 2 }, true);
  E.summonUnit(state, "bat", 4, { x: 4, y: 2 }, true);

  assert.equal(wolf.race, "beast");
  assert.equal(wolf.raceFamily, "beast");
  assert.equal(wolf.species, "wolf");
  const reloaded = E.load(E.save(state));
  const restoredWolf = reloaded.units.find(unit => unit.id === wolf.id);
  assert.equal(restoredWolf.race, "beast");
  assert.equal(restoredWolf.raceFamily, "beast");
  assert.equal(restoredWolf.species, "wolf");
  assert.equal(state.player.raceSummonCounts.beast, 9);
  assert.equal(state.player.raceSummonCounts.slime, 0);
  assert.equal(state.player.raceSummonCounts.fairy, 0);
});

test("race eligibility is checked independently of Knowledge; D and C reveal only their assigned details", () => {
  const state = createState();
  state.player.level = 3;

  setStat(state, "Knowledge", "E");
  const hiddenStandard = E.getDemonLordRaceEligibility(state, "oni");
  const hiddenAdvanced = E.getDemonLordRaceEligibility(state, "dragon");
  assert.equal(hiddenStandard.requirementsRevealed, false);
  assert.deepEqual(hiddenStandard.requirements, []);
  assert.equal(hiddenAdvanced.requirementsRevealed, false);
  assert.deepEqual(hiddenAdvanced.requirements, []);
  assert.equal(hiddenAdvanced.eligible, false);

  setStat(state, "Knowledge", "D");
  assert.equal(E.getDemonLordRaceEligibility(state, "oni").requirementsRevealed, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").requirementsRevealed, false);
  assert.equal(E.getDemonLordRaceEligibility(state, "vampiric").requirementsRevealed, false);
  assert.equal(E.getDemonLordRaceEligibility(state, "fallen_angel").requirementsRevealed, false);

  setStat(state, "Knowledge", "C");
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").requirementsRevealed, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "vampiric").requirementsRevealed, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "fallen_angel").requirementsRevealed, true);
});

test("Demon Lord race disclosures follow current Knowledge rank after rank-ups and on saves with stale stat caches", () => {
  const state = createState();
  state.player.level = 3;
  state.player.sp = 100;

  // Trigger the generic cache before ranking up, matching normal engine/UI access.
  assert.equal(E.characterStatRank(state.player, "Knowledge"), "E");
  E.investDemonLordStat(state, "Knowledge", 2);
  assert.equal(state.player.stats.Knowledge, "D");
  assert.equal(state.player.statRanks.Knowledge, "D");
  assert.equal(E.getDemonLordRaceEligibility(state, "oni").requirementsRevealed, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").requirementsRevealed, false);

  E.investDemonLordStat(state, "Knowledge", 5);
  assert.equal(state.player.stats.Knowledge, "C");
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").requirementsRevealed, true);

  E.investDemonLordStat(state, "Knowledge", 10);
  assert.equal(state.player.stats.Knowledge, "B");
  for (const race of ["human", "oni", "demonic", "elf", "dwarf", "slime", "beast", "fairy", "vampiric", "dragon", "fallen_angel"]) {
    assert.equal(E.getDemonLordRaceEligibility(state, race).requirementsRevealed, true, race + " requirements should be visible at B Knowledge");
  }

  // Older saves may retain a stale generic cache even though the canonical stat is B.
  state.player.statRanks.Knowledge = "E";
  const reloaded = E.load(E.save(state));
  assert.equal(E.demonLordKnowledgeCodex(reloaded).rank, "B");
  assert.equal(E.getDemonLordRaceEligibility(reloaded, "fallen_angel").requirementsRevealed, true);
});

test("every new Demon Lord starts at 100 HP and Body/Magic rank-ups expand resource pools immediately", () => {
  const state = createState();
  assert.equal(state.player.hp, 100);
  assert.equal(state.player.maxHp, 100);
  assert.equal(state.player.baseMaxHp, 100);

  const originalStamina = state.player.maxStamina;
  const originalMana = state.player.maxMana;
  state.player.hp = 80;
  state.player.stamina = 30;
  state.player.mana = 30;

  state.player.sp = 4;
  E.investDemonLordStat(state, "Body", 1);
  E.investDemonLordStat(state, "Body", 1);
  assert.equal(state.player.stats.Body, "D");
  assert.equal(state.player.maxHp, 126,
    "D Body with two lifetime Body SP applies the rank multiplier and 0.6% investment bonus before rounding");
  assert.equal(state.player.hp, 106, "Body rank-up should preserve absolute missing HP while adding the cap increase");
  assert.ok(state.player.maxStamina > originalStamina);
  assert.equal(state.player.stamina, 30 + (state.player.maxStamina - originalStamina));

  E.investDemonLordStat(state, "Magic", 1);
  E.investDemonLordStat(state, "Magic", 1);
  assert.equal(state.player.stats.Magic, "D");
  assert.ok(state.player.maxMana > originalMana);
  assert.equal(state.player.mana, 30 + (state.player.maxMana - originalMana));
});

test("legacy Demon Lord saves migrate to 100 base HP while preserving health ratio and recalculating stat-derived pools", () => {
  const state = createState();
  setStat(state, "Body", "C");
  setStat(state, "Magic", "B");
  state.player.baseMaxHp = 1000;
  state.player.maxHp = 1000;
  state.player.hp = 500;
  state.player.bodyParts = {
    head:{maxHp:700,hp:700}, neck:{maxHp:500,hp:500}, torso:{maxHp:1000,hp:1000},
    leftArm:{maxHp:600,hp:600}, rightArm:{maxHp:600,hp:600},
    leftHand:{maxHp:300,hp:300}, rightHand:{maxHp:300,hp:300},
    leftLeg:{maxHp:700,hp:700}, rightLeg:{maxHp:700,hp:700},
    leftFoot:{maxHp:350,hp:350}, rightFoot:{maxHp:350,hp:350}
  };
  state.player.baseMaxStamina = 58;
  state.player.maxStamina = 58;
  state.player.stamina = 58;
  state.player.baseMaxMana = 58;
  state.player.maxMana = 58;
  state.player.mana = 58;

  const loaded = E.load(E.save(state));
  assert.equal(loaded.player.baseMaxHp, 160);
  assert.equal(loaded.player.maxHp, 160);
  assert.equal(loaded.player.hp, 80);
  assert.equal(loaded.player.maxStamina, 184);
  assert.equal(loaded.player.stamina, 184);
  assert.equal(loaded.player.maxMana, 242);
  assert.equal(loaded.player.mana, 242);
});

test("standard races enforce their attribute requirements and race acceptance cannot bypass them", () => {
  const state = createState();
  state.player.level = 3;

  assert.equal(E.getDemonLordRaceEligibility(state, "human").eligible, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "oni").requirementsMet, false);
  assert.throws(() => E.changeDemonLordRace(state, "oni"), /You do not meet the requirements/);
  assert.equal(state.player.race, "Demon Lord");
  assert.equal(state.player.raceChosen, false);

  setStat(state, "Body", "C");
  setStat(state, "Knowledge", "D");
  assert.equal(E.getDemonLordRaceEligibility(state, "oni").eligible, true);
  const result = E.changeDemonLordRace(state, "oni");
  assert.equal(result.race, "oni");
  assert.equal(state.player.raceChosen, true);
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Body"), "B");
  assert.equal(state.player.maxHp, 214, "the Oni Body bonus scales race HP and the level-3 Lord receives four additive level HP");
  assert.equal(state.player.maxStamina, 252, "the Oni Body bonus should immediately raise maximum stamina using its Orc species multiplier");
});

test("Dragon requires 20 personal adventurer kills and five C-rank-or-higher kills within that total", () => {
  const state = createState();
  state.player.level = 3;
  setStat(state, "Body", "C");
  setStat(state, "Magic", "C");
  setStat(state, "Knowledge", "C");

  const progress = state.player.raceProgress;
  progress.personalAdventurerKills = 19;
  progress.personalAdventurerCPlusKills = 4;
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").eligible, false);

  progress.personalAdventurerKills = 20;
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").eligible, false);
  progress.personalAdventurerCPlusKills = 5;
  assert.equal(E.getDemonLordRaceEligibility(state, "dragon").eligible, true);

  const target = { id: "named-c-rank", name: "Test Adventurer", isAdventurer: true, classRank: "C" };
  assert.equal(E.recordDemonLordPersonalAdventurerKill(state, target, { id: "ally-unit" }), false);
  assert.equal(E.recordDemonLordPersonalAdventurerKill(state, target, { id: "player" }), true);
  assert.equal(E.recordDemonLordPersonalAdventurerKill(state, target, { id: "player" }), false);
  assert.equal(progress.personalAdventurerKills, 21);
  assert.equal(progress.personalAdventurerCPlusKills, 6);
});

test("Dragon and Fallen Angel receive environmental racial ranks, including multiple SS stats", () => {
  const state = createState();
  state.player.raceChosen = true;
  state.player.race = "dragon";
  setStat(state, "Body", "S");
  setStat(state, "Magic", "S");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Body"), "SS");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Magic"), "SS");

  E.applyStatusEffect(state.player, "drenched", { duration: 2 });
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Body"), "A");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Magic"), "A");
  state.player.statusEffects = [];

  state.player.race = "fallen_angel";
  setStat(state, "Magic", "S");
  setStat(state, "Knowledge", "S");
  state.player.currentLightLevel = 3;
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Magic"), "SS");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Knowledge"), "SS");
  state.player.currentLightLevel = 2;
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Magic"), "A");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Knowledge"), "A");

  assert.equal(E.demonLordStatRankMultiplier(state.player, "Body", "SS"), 5.2);
  assert.equal(E.demonLordStatRankMultiplier({ id: "ordinary-unit" }, "Body", "SS"), 3.8);
});

test("Vampiric transformation requires 90 consecutive turns at light level four or lower", () => {
  const state = createState();
  state.player.level = 3;
  setStat(state, "Knowledge", "C");
  const floor = state.dungeon.floors.find(entry => entry.id === "floor-1");
  state.player.position = { x: 5, y: 5 };
  state.player.currentFloorId = floor.id;
  state.dungeon.lights = [];
  floor.lightLevel = 4;

  for (let turn = 0; turn < 89; turn++) E.updateVampiricDarknessProgress(state);
  assert.equal(state.player.vampiricDarknessTurns, 89);
  assert.equal(E.getDemonLordRaceEligibility(state, "vampiric").eligible, false);
  E.updateVampiricDarknessProgress(state);
  assert.equal(state.player.vampiricDarknessTurns, 90);
  assert.equal(E.getDemonLordRaceEligibility(state, "vampiric").eligible, true);

  floor.lightLevel = 5;
  E.updateVampiricDarknessProgress(state);
  assert.equal(state.player.vampiricDarknessTurns, 0);
});

test("personally executing a trusted ally unlocks the Fallen Angel betrayal condition", () => {
  const state = createState();
  state.player.level = 3;
  setStat(state, "Magic", "B");
  setStat(state, "Knowledge", "B");
  state.units.push({
    id: "trusted-ally",
    name: "Trusted Ally",
    status: "active",
    count: 1,
    hp: 20,
    maxHp: 20
  });
  state.relationships = {
    "trusted-ally::player": { trust: 70, bond: 20 }
  };

  const result = E.executeAlly(state, "trusted-ally");
  assert.equal(result.betrayalQualifies, true);
  assert.equal(state.units[0].status, "dead");
  assert.equal(state.player.raceProgress.fallenAngelBetrayal, true);
  assert.equal(E.getDemonLordRaceEligibility(state, "fallen_angel").eligible, true);
});

test("race picker previews all options without committing and requires explicit acceptance", () => {
  const statsStart = ui.indexOf("function raceSelectionCard(p)");
  const statsEnd = ui.indexOf("function stats()", statsStart);
  assert.ok(statsStart >= 0 && statsEnd > statsStart);
  const picker = ui.slice(statsStart, statsEnd);
  for (const race of ["human","oni","demonic","elf","dwarf","slime","beast","fairy","vampiric","dragon","fallen_angel"]) {
    assert.ok(picker.includes('["' + race + '"'));
  }
  assert.match(picker, /id="acceptDemonLordRace"/);
  assert.match(picker, /E\.getDemonLordRaceEligibility\(state,selectedKey\)/);
  assert.match(ui, /raceSelect\.onchange=\(\)=>\{selectedDemonLordRace=raceSelect\.value;render\(\)\}/);
  assert.match(ui, /E\.changeDemonLordRace\(state,selectedDemonLordRace\)/);
  assert.match(picker, /You do not meet the requirements/);
});

test("legacy saves without race progression fields receive safe defaults without changing base stats", () => {
  const state = createState();
  delete state.player.raceSummonCounts;
  delete state.player.raceProgress;
  delete state.player.vampiricDarknessTurns;
  const before = { ...state.player.stats };

  E.ensureDemonLordRaceProgress(state.player);
  assert.deepEqual(state.player.raceSummonCounts, { slime: 0, beast: 0, fairy: 0 });
  assert.equal(state.player.raceProgress.personalAdventurerKills, 0);
  assert.equal(state.player.raceProgress.personalAdventurerCPlusKills, 0);
  assert.equal(state.player.raceProgress.fallenAngelBetrayal, false);
  assert.equal(state.player.vampiricDarknessTurns, 0);
  assert.deepEqual(state.player.stats, before);
});


test("canonical creature profiles define Human, Slime, and every Demon Lord baseline", () => {
  const templates = E.catalogs.characterTemplates;
  const human = templates.human;
  const demonLord = templates.demon_lord;
  const slime = E.catalogs.units.slime;
  assert.equal(human.baseXP, 50);
  assert.equal(human.hp, 45);
  assert.equal(human.baseStats.hp, 45);
  assert.equal(human.size, 1);
  assert.ok(slime.hp >= 45 && slime.hp < 200,
    "the universal Slime uses a finite HP pool calibrated to same-rank weapon and spell damage");
  assert.equal(slime.baseStats.hp, slime.hp);
  assert.equal(demonLord.baseXP, 3000);
  assert.deepEqual(demonLord.baseResources, { hp:100, stamina:100, mana:100 });
  assert.deepEqual(demonLord.baseStatRanks, { Body:"E", Magic:"E", Knowledge:"E", Creation:"E", Alchemy:"E" });
  assert.deepEqual(demonLord.humanStatEquivalencies, { Body:["Body","Power"], Magic:["Magic","Mana"], Knowledge:["Knowledge"] });
  const raceProfiles = Object.values(templates).filter(profile => profile.isDemonLordRaceTemplate);
  assert.equal(raceProfiles.length, 11);
  for (const profile of raceProfiles) {
    assert.equal(profile.baseXP, 3000, profile.id + " XP");
    assert.deepEqual(profile.baseResources, { hp:100, stamina:100, mana:100 });
    assert.deepEqual(profile.baseStatRanks, demonLord.baseStatRanks);
  }
  assert.deepEqual(createState().player.stats, demonLord.baseStatRanks);
});

test("Demon Lord Body and Magic ranks supply both equivalent Human stat ranks", () => {
  const state = createState();
  state.player.race = "human";
  state.player.raceChosen = true;
  assert.equal(E.combatStatRank(state.player, "Body"), "E");
  assert.equal(E.combatStatRank(state.player, "Power"), "E");
  assert.equal(E.combatStatRank(state.player, "Magic"), "E");
  assert.equal(E.combatStatRank(state.player, "Mana"), "E");
  setStat(state, "Body", "D");
  setStat(state, "Magic", "C");
  assert.equal(E.combatStatRank(state.player, "Body"), "D");
  assert.equal(E.combatStatRank(state.player, "Power"), "D");
  assert.equal(E.combatStatRank(state.player, "Magic"), "C");
  assert.equal(E.combatStatRank(state.player, "Mana"), "C");
  assert.equal(E.combatStatRank(state.player, "Knowledge"), "E");
});

test("kill XP reads canonical Human and Demon Lord base XP from creature definitions", () => {
  assert.equal(E.calculateKillXP({ creatureDefinitionId:"human", baseXP:1, rank:"F" }), 2.5);
  assert.equal(E.calculateKillXP({ creatureDefinitionId:"demon_lord", baseXP:1, rank:"E" }), 225);
  assert.equal(E.calculateKillXP({ creatureDefinitionId:"demon_lord_dragon", baseXP:1, rank:"E" }), 225);
  assert.equal(E.calculateKillXP({ isAdventurer:true, race:"Human", rank:"F" }), 2.5);
});


test("rival Demon Lords keep their assigned race dormant until level 3",()=>{
  const record={
    id:"rival-race-test",name:"Rival Dragon",worldSeed:81,homeTerritoryId:"FR-00002",
    race:"dragon",assignedRace:"dragon",level:1,xp:0,totalXP:0,rank:"E",
    stats:{Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"},
    territoryCount:1,territoryIds:["FR-00002"],ap:{maxPerTurn:100}
  };
  const state=E.createRivalDemonLordState(record,{country:"Test",countryId:"test",lat:0,lng:0});
  assert.equal(state.player.id,record.id);
  assert.equal(state.player.assignedRace,"dragon");
  assert.equal(state.player.race,"Demon Lord");
  assert.equal(state.player.raceChosen,false);
  assert.equal(state.player.assignedRacePending,true);
  assert.equal(state.player.creatureDefinitionId,"demon_lord");
  assert.equal(state.player.elementalAffinity,"dark");
  assert.equal(state.player.baseXP,3000);
  const preUnlockActions=E.getRivalDemonLordAvailableActions(state);
  assert.ok(preUnlockActions.every(action=>!action.raceRequirement||action.raceRequirement==="always"),
    "racially gated actions must stay unavailable before level 3");

  state.player.level=3;
  const activation=E.activateRivalAssignedDemonLordRace(state);
  assert.equal(activation.activated,true);
  assert.equal(state.player.race,"dragon");
  assert.equal(state.player.raceChosen,true);
  assert.equal(state.player.assignedRacePending,false);
  assert.equal(state.player.creatureDefinitionId,"demon_lord_dragon");
  assert.equal(state.player.elementalAffinity,"fire");
});

test("rival ordinary strategic actions exclude dungeon construction while summoning and crafting still use real AP costs",()=>{
  const record={
    id:"rival-actions-test",name:"Rival Slime",worldSeed:82,homeTerritoryId:"FR-00003",
    race:"slime",level:1,xp:0,totalXP:0,rank:"E",
    stats:{Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"},
    territoryCount:1,territoryIds:["FR-00003"],ap:{maxPerTurn:100}
  };
  const state=E.createRivalDemonLordState(record,{country:"Test",countryId:"test",lat:0,lng:0});
  const actions=E.getRivalDemonLordAvailableActions(state);
  const prohibited=new Set(["place_room","add_floor","add_condition","configure_lighting"]);
  assert.equal(actions.some(action=>prohibited.has(action.type)),false,
    "normal rival strategic cycles must not construct or edit player-facing dungeon geometry");
  assert.throws(()=>E.executeRivalDemonLordAction(state,{type:"place_room",roomKey:"barracks"}),
    /cannot construct their player-facing dungeon/,
    "direct execution cannot bypass the normal-turn construction restriction");

  const summonAction=actions.find(action=>action.type==="summon_unit");
  assert.ok(summonAction,"a race-eligible summon should still be offered");
  const beforeSummonAP=state.player.ap;
  const summoned=E.executeRivalDemonLordAction(state,summonAction);
  assert.equal(beforeSummonAP-state.player.ap,summoned.apCost);
  assert.ok(state.units.some(unit=>unit.unitKey===summonAction.unitKey&&unit.status==="active"));

  // Give the crafting assertion its own AP budget; the summon above may consume
  // the entire previous budget and should not make equipment crafting free.
  state.player.ap=1000;
  const gearAction=E.getRivalDemonLordAvailableActions(state).find(action=>action.type==="craft_equipment");
  assert.ok(gearAction,"an eligible recipient or the equipment stock should offer a real Alchemy-funded crafting action");
  const beforeGearAP=state.player.ap;
  const crafted=E.executeRivalDemonLordAction(state,gearAction);
  assert.equal(beforeGearAP-state.player.ap,crafted.apCost);
  if(crafted.result.stored){
    assert.ok(state.inventory.items.some(item=>item.instanceId===crafted.result.item.instanceId),
      "equipment without an upgrade recipient is stored as a real instance");
  }else{
    const target=gearAction.targetType==="demon_lord"?state.player:
      gearAction.targetType==="unit"?state.units.find(unit=>String(unit.id)===String(gearAction.targetId)):
      state.vassals.find(vassal=>String(vassal.id)===String(gearAction.targetId));
    assert.ok(target?.equipment?.[gearAction.slot]||target?.equipment?.weapon||target?.equipment?.staff,
      "crafted equipment should be installed on its selected recipient");
  }
  assert.equal((state.inventory.items||[]).filter(item=>item.key===gearAction.itemId).length,0,
    "equipped gear must not remain duplicated in the inventory");

  const currencyAction=E.getRivalDemonLordAvailableActions(state).find(action=>action.type==="craft_currency");
  assert.ok(currencyAction,"a low-treasury rival should have a Zenny production action");
  const beforeGold=state.inventory.gold,beforeCurrencyAP=state.player.ap;
  const currency=E.executeRivalDemonLordAction(state,currencyAction);
  assert.equal(beforeCurrencyAP-state.player.ap,currency.apCost);
  assert.ok(state.inventory.gold>beforeGold,"currency crafting should increase the rival treasury");
});

test("Demon Lord attribute investment spends one SP per click, affects pending stats, and auto-ranks at thresholds", () => {
  const state = createState();
  state.player.sp = 2;
  const before = E.combatAttributes(state.player).bodyMultiplier;
  const first = E.investDemonLordStat(state, "Body", 1);
  assert.equal(state.player.sp, 1);
  assert.equal(state.player.stats.Body, "E");
  assert.equal(first.investment, 1);
  assert.equal(E.demonLordStatInvestment(state, "Body").required, 2);
  assert.ok(E.combatAttributes(state.player).bodyMultiplier > before);
  const second = E.investDemonLordStat(state, "Body", 1);
  assert.equal(state.player.sp, 0);
  assert.equal(state.player.stats.Body, "D");
  assert.equal(second.investment, 2, "both SP remain in the lifetime investment total after the rank-up");
  assert.deepEqual(second.advancements.map(item => [item.from, item.to]), [["E", "D"]]);

  const partial = createState();
  partial.player.sp = 1;
  E.investDemonLordStat(partial, "Magic", 1);
  const loaded = E.load(E.save(partial));
  assert.equal(E.demonLordStatInvestment(loaded, "Magic").invested, 1);
});

test("Demon Lord investment UI shows non-XP requirements at all Knowledge ranks", () => {
  assert.ok(ui.includes("data-invest-stat="));
  assert.ok(ui.includes("Invest +1 SP"));
  assert.ok(ui.includes("SP invested"));
  const allocationStart = ui.indexOf('<h3>Stats Allocation</h3>');
  const allocationEnd = ui.indexOf("stats-lower-panels", allocationStart);
  const allocation = ui.slice(allocationStart, allocationEnd);
  const requirementsStart = ui.indexOf("const levelRequirements=");
  const requirementsEnd = ui.indexOf("const skillRows=", requirementsStart);
  const requirements = ui.slice(requirementsStart, requirementsEnd);
  assert.ok(ui.includes("toward next rank"), "current-rank progress must remain visible below S");
  assert.ok(ui.includes("no investment cap"), "S-rank investments must remain available");
  assert.ok(allocation.includes("+statRows+"), "the allocation card should render every attribute row");
  assert.ok(allocation.indexOf("stats-points-balance") < allocation.indexOf("+statRows+"), "available SP should sit at the top of the allocation card");
  assert.ok(requirements.includes("Player kills:"));
  assert.ok(requirements.includes("Monster kills:"));
  assert.ok(requirements.includes("knowledgeRank>=3?"));
  assert.ok(requirements.includes("Experience points:"));
  assert.ok(!requirements.includes("undisclosed"));
  assert.ok(requirements.indexOf("Player kills:") < requirements.indexOf("knowledgeRank>=3?"), "only XP should be behind the Knowledge gate");
  assert.ok(ui.includes("u.isNamedAdventurer===true||u.isAdventurer===true"), "resource temperament is an adventurer-only control");
});
test("Demon Lord HP scales with Body rank and lifetime investment while level and Veterancy bonuses stay flat",()=>{
  const state=createState();
  state.player.hp=80;
  const levelOneMax=state.player.maxHp;
  state.player.xp=state.player.xpNext;
  E.levelUp(state);
  assert.equal(state.player.level,2);
  assert.equal(state.player.baseMaxHp,levelOneMax+2,"each level above one adds exactly two base HP");
  assert.equal(state.player.hp,state.player.maxHp-20,"leveling preserves the absolute missing HP amount");

  state.player.sp=2;
  E.investDemonLordStat(state,"Body",2);
  assert.equal(state.player.stats.Body,"D");
  assert.equal(state.player.baseMaxHp,Math.round(levelOneMax*1.25*(1+2*.003)+2),
    "Body rank and lifetime Body SP scale race-base HP while the level bonus remains flat");
  assert.equal(state.player.hp,state.player.maxHp-20,"Body investment preserves absolute missing HP");

  state.player.veterancyRecord={stars:0,xp:70,veterancySP:0,spAwardVersion:2};
  const beforeStar=state.player.maxHp;
  E.recordVeterancyEvent(state,state.player,"battle",{won:true,survived:true});
  assert.equal(state.player.veterancyStars,1);
  assert.equal(state.player.baseMaxHp,beforeStar+10,"a Veterancy star adds ten flat HP");
  assert.equal(state.player.hp,state.player.maxHp-20,"Veterancy growth preserves absolute missing HP");

  state.player.level=100;
  state.player.veterancyRecord.stars=10;
  const loaded=E.load(E.save(state));
  assert.equal(loaded.player.baseMaxHp,Math.round(levelOneMax*1.25*(1+2*.003)+198+100),
    "level 100 adds 198 HP and ten stars add 100 HP after the Body rank-and-investment-scaled base");
  assert.equal(loaded.player.hp,Math.round(loaded.player.maxHp*(state.player.hp/state.player.maxHp)),
    "save hydration preserves the existing health-percentage behavior while rebuilding derived maxima");
});

test("lifetime Body investment continues increasing Demon Lord HP after rank S",()=>{
  const state=createState();
  const rankUpCost=2+5+10+50+100;
  state.player.sp=rankUpCost+5;

  E.investDemonLordStat(state,"Body",rankUpCost);
  assert.equal(state.player.stats.Body,"S");
  assert.equal(E.demonLordStatInvestment(state,"Body").invested,rankUpCost);
  const maxAtS=state.player.baseMaxHp;

  E.investDemonLordStat(state,"Body",5);
  const lifetimeInvestment=rankUpCost+5;
  assert.equal(E.demonLordStatInvestment(state,"Body").invested,lifetimeInvestment);
  const raceBaseHp=Number(E.catalogs.characterTemplates.demon_lord.baseResources.hp);
  const bodyRankMultiplier=E.demonLordStatRankMultiplier(state.player,"Body","S");
  const expected=Math.round(raceBaseHp*bodyRankMultiplier*(1+lifetimeInvestment*.003));
  assert.equal(state.player.baseMaxHp,expected,
    "post-S Body SP continues scaling race-base HP using the full lifetime investment total");
  assert.ok(state.player.baseMaxHp>maxAtS,"additional Body SP after rank S must increase maximum HP");
});
