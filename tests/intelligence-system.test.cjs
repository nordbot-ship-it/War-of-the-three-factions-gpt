const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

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
      classId: "intel-test-" + rank,
      className: "Intel Test " + rank,
      rank,
      category: "Physical Fighter"
    }]))
  }
};

require("../items.js");
require("../data/monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;
const dungeonUiSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");

test("Demon Lord level-up requirements stay visible while the XP threshold is gated at C Knowledge", () => {
  const statsStart = dungeonUiSource.indexOf("function stats(){");
  const statsEnd = dungeonUiSource.indexOf("\nfunction isDwarfDemonLord", statsStart);
  assert.ok(statsStart >= 0 && statsEnd > statsStart, "Stats UI should be present.");
  const statsSource = dungeonUiSource.slice(statsStart, statsEnd);
  assert.match(statsSource, /<h3>Level Up Requirements<\/h3>/);
  assert.match(statsSource, /stats-summary-row stats-summary-territory/);
  assert.match(statsSource, /stats-lower-panels/);
  assert.ok(statsSource.lastIndexOf("levelUpSection") > statsSource.indexOf("stats-lower-panels"), "Level Up Requirements and progression counters remain below the skill and equipment panels.");
  assert.doesNotMatch(statsSource, /knowledgeRank>=6/);
  assert.match(statsSource, /knowledgeRank>=3\?'<div class="label">Experience points:/);
  assert.match(statsSource, /<button id="levelUp"/);
  assert.match(dungeonUiSource, /on\('levelUp',\(\)=>act\(\(\)=>E\.levelUp\(state\)\)\)/);
});
test("Demon Lord can level up once current XP and kill requirements are satisfied", () => {
  const state = createState();
  state.player.xp = state.player.xpNext;
  const ready = E.checkLevelRequirements(state);
  assert.equal(ready.canLevel, true);
  const result = E.levelUp(state);
  assert.equal(result.level, 2);
  assert.equal(state.player.level, 2);
  assert.equal(state.player.sp, 15);
});

function createState() {
  return E.createInitialState({ id: "intelligence-test", country: "Test", countryId: "test-country", lat: 0, lng: 0 });
}

function setKnowledge(character, rank) {
  character.statRanks = character.statRanks || {};
  character.statRanks.Knowledge = rank;
}

function addFieldVassal(state, options = {}) {
  const vassal = {
    id: options.id || "intel-vassal",
    name: options.name || "Riven Ash",
    race: options.race || "Dark Elf",
    level: options.level ?? 10,
    rank: "A",
    status: "loyal",
    equipment: { ...(options.equipment || {}) },
    statRanks: { Body: "C", Power: "C", Magic: "C", Mana: "C", Knowledge: options.knowledge || "C" }
  };
  state.vassals.push(vassal);
  return vassal;
}

function initializeCountry(state, population = 100000) {
  E.initializeAdventurerWorld(state, [{
    id: "test-country",
    name: "Test Country",
    origin: "Test",
    startingAdventurerPopulation: population
  }]);
  return state.world.order.namedAdventurers.countries["test-country"];
}

test("Demon Lord Knowledge reveals lore and mechanics by rank, while adventurers never receive world-lord lore", () => {
  const state = createState();
  const base = E.demonLordKnowledgeCodex(state);
  assert.equal(base.rank, "E");
  assert.deepEqual(base.lore.map(item => item.id), ["manufactured_war"]);
  assert.equal(base.mechanics.length, 0);

  setKnowledge(state.player, "D");
  const dRankKnowledge = E.demonLordKnowledgeCodex(state);
  assert.ok(!dRankKnowledge.mechanics.some(item => item.id === "progression_requirements"));
  assert.ok(dRankKnowledge.mechanics.some(item => item.id === "vassal_expeditions"),
    "D-rank Knowledge should reveal Vassal field-intelligence expeditions");
  setKnowledge(state.player, "C");
  const cRankKnowledge = E.demonLordKnowledgeCodex(state);
  const progressionInsight = cRankKnowledge.mechanics.find(item => item.id === "progression_requirements");
  assert.ok(progressionInsight, "C-rank Knowledge should reveal the next-level XP threshold.");
  assert.match(progressionInsight.text, /C-rank Knowledge reveals the exact experience threshold/i);
  setKnowledge(state.player, "S");
  const deep = E.demonLordKnowledgeCodex(state);
  assert.ok(deep.lore.some(item => item.id === "half_world_goal"));
  assert.ok(deep.lore.some(item => item.id === "faction_test_outcomes"));
  assert.ok(deep.lore.some(item => item.id === "erased_memories"));
  assert.ok(deep.mechanics.some(item => item.id === "vassal_expeditions"));
  assert.ok(deep.mechanics.some(item => item.id === "progression_requirements"));
  assert.match(deep.mechanics.find(item => item.id === "progression_requirements").text, /C-rank Knowledge reveals the exact experience threshold/i);

  const earlyUnlock = createState();
  earlyUnlock.player.level = 3;
  setKnowledge(earlyUnlock.player, "E");
  assert.ok(E.demonLordKnowledgeCodex(earlyUnlock).mechanics.some(item => item.id === "vassal_expeditions"),
    "Demon Lord level 3 independently reveals Vassal field-intelligence expeditions");

  const country = initializeCountry(state, 30000);
  const party = E.getAdventurerParties(state, country.id)[0];
  const adventurer = state.world.order.namedAdventurers.adventurers[party.memberIds[0]];
  const humanKnowledge = E.getAdventurerKnowledge(state, adventurer.id);
  assert.deepEqual(humanKnowledge.lore, []);
  assert.equal(humanKnowledge.rank, adventurer.statRanks.Knowledge);
});

test("vassal field missions require Knowledge, a valid disguise, weapon, food, Zenny, and one-time AP", () => {
  const state = createState();
  const vassal = addFieldVassal(state);
  setKnowledge(state.player, "E");
  state.inventory.gold = 1000;
  state.player.ap = 100;
  E.buyTravelRations(state, 6);

  assert.throws(() => E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "world", durationDays: 2,
    disguiseAsHuman: true, combatReady: true
  }), /D-rank Knowledge or Demon Lord level 3/i);

  setKnowledge(state.player, "D");
  vassal.level = 9;
  assert.throws(() => E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "world", durationDays: 2,
    disguiseAsHuman: false, combatReady: false
  }), /not yet capable of undertaking an expedition/i,
  "D-rank Knowledge reveals the feature, but the Vassal still must meet the level-10 field-readiness requirement");
  vassal.level = 10;
  assert.throws(() => E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "world", durationDays: 2,
    disguiseAsHuman: true, combatReady: true
  }), /helmet or head covering/i);

  vassal.equipment.helmet = { kind: "armor", name: "Bronze Helmet", durability: 100 };
  assert.throws(() => E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "world", durationDays: 2,
    disguiseAsHuman: true, combatReady: true
  }), /weapon or staff/i);

  vassal.equipment.weapon = { kind: "weapon", name: "Bronze Sword", durability: 100 };
  const apBefore = state.player.ap;
  const zennyAfterRations = state.inventory.gold;
  const mission = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id,
    targetType: "world",
    targetId: "world",
    targetName: "The wider world",
    durationDays: 2,
    method: "infiltration",
    disguiseAsHuman: true,
    combatReady: true
  });

  assert.equal(mission.status, "active");
  assert.equal(mission.apPaid, 9);
  assert.equal(mission.zennyPaid, 55);
  assert.equal(mission.rationsSpent, 4);
  assert.equal(state.player.ap, apBefore - 9);
  assert.equal(state.inventory.gold, zennyAfterRations - 55);
  assert.equal(state.inventory.rations, 2);
  assert.equal(vassal.intelMissionId, mission.id);
  assert.equal(vassal.fieldLocation.type, "outside_territory");
  assert.throws(() => E.startDemonLordIntelOperation(state, { vassalId: vassal.id }), /already away/i);
  assert.throws(() => E.deployVassal(state, vassal.id, { x: 2, y: 2 }), /away on an intelligence expedition/i);
  assert.throws(() => E.releaseVassal(state, vassal.id), /cannot be released while away/i);
  assert.equal(E.getIntelligenceDashboard(state).reports.length, 0, "dispatch must not reveal information immediately");

  state.meta.turn = mission.dueTurn - 1;
  state.meta.day = 2;
  E.tickIntelOperations(state);
  assert.equal(mission.status, "active");
  assert.equal(E.getIntelligenceDashboard(state).reports.length, 0);

  state.meta.turn = mission.dueTurn;
  state.meta.day = 3;
  E.tickIntelOperations(state);
  assert.equal(state.world.intelligence.operations[mission.id].status, "returned");
  assert.equal(vassal.intelMissionId, undefined);
  assert.equal(vassal.fieldLocation.type, "home");
  assert.ok(E.getIntelligenceDashboard(state).reports.some(report => report.type === "field_survey"));
});

test("Demon Lord level 3 unlocks Vassal field intelligence without D-rank Knowledge", () => {
  const state = createState();
  state.player.level = 3;
  setKnowledge(state.player, "E");
  state.player.ap = 100;
  state.inventory.gold = 1000;
  state.inventory.rations = 4;
  const vassal = addFieldVassal(state, {
    id: "level-three-intel-vassal",
    equipment: { weapon: { kind: "weapon", name: "Bronze Sword", durability: 100 } }
  });

  const mission = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id,
    targetType: "world",
    targetId: "world",
    targetName: "The wider world",
    durationDays: 2,
    method: "scouting",
    disguiseAsHuman: false,
    combatReady: true
  });
  assert.equal(mission.status, "active");
  assert.equal(vassal.intelMissionId, mission.id);
});

test("hidden future world events remain hidden until an intelligence operation discovers a warning", () => {
  const state = createState();
  setKnowledge(state.player, "A");
  state.inventory.gold = 1000;
  state.player.ap = 100;
  E.buyTravelRations(state, 10);
  const vassal = addFieldVassal(state, {
    equipment: {
      weapon: { kind: "weapon", name: "Sword", durability: 100 }
    }
  });
  E.addHiddenWorldEventSignal(state, {
    id: "world-magic-weakening",
    targetType: "world",
    startsOnDay: 8,
    durationDays: 30,
    publicTitle: "Anomalous magic readings",
    clue: "Several sources report that the world's magic may weaken soon."
  });

  const before = E.getIntelligenceDashboard(state);
  assert.equal(before.reports.length, 0);
  assert.equal(JSON.stringify(before).includes("world-magic-weakening"), false);
  assert.equal(JSON.stringify(before).includes("world's magic may weaken"), false);

  const mission = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "world", targetId: "world",
    targetName: "Cross-border routes", durationDays: 2, combatReady: true
  });
  state.meta.turn = mission.dueTurn;
  state.meta.day = 3;
  E.tickIntelOperations(state);

  const warning = E.getIntelligenceDashboard(state).reports.find(report => report.type === "world_event_warning");
  assert.ok(warning);
  assert.equal(warning.eventWindow.startsInDays, 5);
  assert.equal(warning.eventWindow.durationDays, 30);
  assert.match(warning.summary, /magic may weaken/i);

  const country = initializeCountry(state, 30000);
  country.intelCopper = 1000;
  const party = E.getAdventurerParties(state, country.id)[0];
  const humanMission = E.startAdventurerIntelOperation(state, {
    countryId: country.id, partyId: party.id, targetType: "world",
    targetId: "world", targetName: "Regional observers", durationDays: 1
  });
  state.meta.turn = humanMission.dueTurn;
  state.meta.day = 7;
  E.tickIntelOperations(state);
  const orderDashboard = E.getOrderIntelligenceDashboard(state, country.id);
  assert.ok(orderDashboard.reports.some(report => report.type === "world_event_warning"), "a separate country should discover the same hidden signal through its own operation");
});

test("country scouting consumes country funds, ties up a real adventurer party, and returns an ORDER-only report", () => {
  const state = createState();
  const country = initializeCountry(state, 30000);
  country.intelCopper = 1000;
  const party = E.getAdventurerParties(state, country.id)[0];
  const originalCopper = country.intelCopper;
  const mission = E.startAdventurerIntelOperation(state, {
    countryId: country.id,
    partyId: party.id,
    targetType: "dungeon",
    targetId: "demon-dungeon",
    targetName: "Frontier Dungeon",
    durationDays: 2
  });

  assert.equal(mission.status, "active");
  assert.equal(mission.costCurrency, "copper");
  assert.equal(mission.costAmount, 130);
  assert.equal(state.world.order.namedAdventurers.parties[party.id].status, "intel_mission");
  assert.ok(party.memberIds.every(id => state.world.order.namedAdventurers.adventurers[id].availableForAdventure === false));
  assert.equal(country.intelCopper, originalCopper - 130);
  assert.equal(E.getIntelligenceDashboard(state).reports.length, 0, "human reports must not leak into the Demon Lord dossier");

  state.meta.turn = mission.dueTurn;
  state.meta.day = 3;
  E.tickIntelOperations(state);
  assert.equal(state.world.intelligence.operations[mission.id].status, "returned");
  assert.equal(state.world.order.namedAdventurers.parties[party.id].status, "active");
  assert.ok(party.memberIds.every(id => state.world.order.namedAdventurers.adventurers[id].availableForAdventure === true));
  const countryIntel = state.world.intelligence.order.countries[country.id];
  assert.ok(countryIntel.reports.some(report => report.partyId === party.id));
  assert.equal(E.getIntelligenceDashboard(state).reports.length, 0);
});

test("a country party can investigate a witnessed missing adventurer and update only its country's prisoner dossier", () => {
  const state = createState();
  const country = initializeCountry(state, 30000);
  country.intelCopper = 1000;
  const party = E.getAdventurerParties(state, country.id)[0];
  const captive = {
    id: "missing-lead-1",
    capturedFromId: "missing-adventurer-1",
    name: "Missing Adventurer",
    countryId: country.id,
    witnessCountryIds: [country.id],
    captureWitnessed: true,
    capturedDay: state.meta.day,
    actualStatus: "held",
    status: "prisoner",
    cellId: "prison-cell-1"
  };
  state.prisonerHistory.push(captive);

  const leads = E.getMissingAdventurerIntelTargets(state, country.id);
  assert.equal(leads.length, 1);
  assert.equal(leads[0].id, captive.id);
  const mission = E.startAdventurerIntelOperation(state, {
    countryId: country.id,
    partyId: party.id,
    targetType: "missing_adventurer",
    targetId: captive.id,
    targetName: captive.name,
    durationDays: 2
  });

  state.meta.turn = mission.dueTurn;
  state.meta.day = mission.startDay + mission.durationDays;
  E.tickIntelOperations(state);

  const countryIntel = state.world.intelligence.order.countries[country.id];
  assert.equal(state.prisonerHistory[0].statusIntelByCountries[country.id].status, "held");
  assert.ok(countryIntel.dossiers.prisoners[captive.id].facts.some(fact => fact.key === "prisoner_current_status"));
  assert.equal(E.getIntelligenceDashboard(state).reports.length, 0, "country prisoner intelligence must not leak to the Demon Lord");
  assert.equal(E.getMissingAdventurerIntelTargets(state, country.id).length, 0, "confirmed missing-adventurer leads disappear from the unresolved list");
});

test("guild guest Explore spends its guild wallet and writes intelligence only to its home country", () => {
  const state = createState();
  const country = initializeCountry(state, 30000);
  const party = E.getAdventurerParties(state, country.id)[0];
  const guild = E.registerIntelligenceGuild(state, {
    id: country.guildIds[0],
    name: "Wayfarers Guild",
    partyId: party.id,
    copper: 1000
  });
  const mission = E.startGuildGuestExplore(state, {
    countryId: country.id,
    partyId: party.id,
    guildId: guild.id,
    targetType: "dungeon",
    targetId: "old-crypt",
    targetName: "Old Crypt",
    durationDays: 1
  });
  assert.equal(mission.objective, "exploration");
  assert.equal(mission.costCurrency, "copper");
  assert.equal(mission.costAmount, 105);
  assert.equal(guild.copper, 1000, "registration returns a copy; the persisted guild owns the debit");
  assert.equal(state.world.intelligence.order.guilds[guild.id].copper, 895);

  state.meta.turn = mission.dueTurn;
  state.meta.day = 2;
  E.tickIntelOperations(state);
  assert.equal(state.world.intelligence.operations[mission.id].status, "returned");
  assert.equal(state.world.intelligence.order.guilds[guild.id].reports, undefined, "Guilds must not own duplicate intelligence reports.");
  assert.ok(state.world.intelligence.order.countries[country.id].reports.some(report => report.guildId === guild.id && report.targetId === "old-crypt"));
  assert.equal(party.status, "active");
});

test("ORDER is blocked from dungeon raids during its opening disorganization, then exploration raids use combat and return reports", () => {
  const state = createState();
  const country = initializeCountry(state, 100000);
  country.intelCopper = 100000;
  const parties = E.getAdventurerParties(state, country.id).filter(party => party.memberIds.length >= 4);
  assert.ok(parties.length > 0);
  const party = parties.sort((a, b) => b.memberIds.length - a.memberIds.length)[0];

  state.meta.day = 1;
  assert.throws(() => E.startOrderExplorationRaid(state, {
    countryId: country.id, partyId: party.id, dungeonRank: "F", distance: 0
  }), /not yet organized/i);

  state.meta.day = 31;
  const combat = E.startOrderExplorationRaid(state, {
    countryId: country.id, partyId: party.id, dungeonRank: "F", distance: 0
  });
  assert.equal(state.combat.partyState.orderRaid, true);
  assert.equal(state.combat.partyState.objective, "exploration");
  assert.ok(state.combat.active);
  assert.equal(state.world.order.namedAdventurers.parties[party.id].status, "on_raid");

  state.combat.partyState.visited.push("0,0", "1,0", "1,1", "2,1");
  state.combat.partyState.discoveries.push("entrance", "guard-room");
  state.combat.partyState.trapsAttempted.push("trap-observed");
  state.combat.playerPosition = { x: 9, y: 9 };
  state.player.position = { x: 9, y: 9 };
  for (const enemy of state.combat.enemies) enemy.position = { x: 0, y: 0 };

  const retreat = E.combatRetreat(state);
  assert.equal(retreat.success, true);
  assert.equal(state.combat.active, false);
  const countryReports = state.world.intelligence.order.countries[country.id].reports;
  const report = countryReports.find(item => item.objective === "exploration" && item.targetType === "dungeon");
  assert.ok(report, "a surviving exploration party should report after returning");
  assert.ok(report.facts.some(fact => fact.key === "floor_coverage"));
  assert.equal(state.world.order.namedAdventurers.parties[party.id].status, "active");
  assert.ok(party.memberIds.every(id => state.world.order.namedAdventurers.adventurers[id].availableForAdventure !== false));
});

test("Demon Lord knowledge can be shared as an unverified human rumor without automatic disclosure", () => {
  const state = createState();
  setKnowledge(state.player, "S");
  const report = E.shareDemonLordKnowledge(state, "erased_memories", { countryId: "human-country" });
  assert.equal(report.verified, false);
  assert.equal(report.sourceType, "deliberately shared claim");
  assert.equal(report.confidence, 25);
  const humanReports = state.world.intelligence.order.countries["human-country"].reports;
  assert.ok(humanReports.some(item => item.claimId === "erased_memories"));
  assert.equal(E.getIntelligenceDashboard(state).reports.some(item => item.claimId === "erased_memories"), false);
});


test("guild guest Explore can pay for a real dungeon raid and writes one report to its country", () => {
  const state = createState();
  const country = initializeCountry(state, 100000);
  const party = E.getAdventurerParties(state, country.id).find(item => item.memberIds.length >= 4);
  assert.ok(party);
  const guild = E.registerIntelligenceGuild(state, {
    id: country.guildIds[0], name: "Surveyors' Guild", partyId: party.id, copper: 5000
  });
  state.meta.day = 31;
  const beforeFunds = state.world.intelligence.order.guilds[guild.id].copper;
  E.startGuildGuestExplorationRaid(state, {
    countryId: country.id, partyId: party.id, guildId: guild.id, dungeonRank: "F", distance: 0,
    costCurrency: "copper", costAmount: 100
  });
  assert.equal(state.combat.partyState.missionSource, "guild_guest");
  assert.equal(state.combat.partyState.guildId, guild.id);
  assert.equal(state.world.intelligence.order.guilds[guild.id].copper, beforeFunds - 100);
  state.combat.partyState.visited.push("0,0", "1,0", "1,1");
  state.combat.playerPosition = { x: 9, y: 9 };
  state.player.position = { x: 9, y: 9 };
  for (const enemy of state.combat.enemies) enemy.position = { x: 0, y: 0 };
  const result = E.combatRetreat(state);
  assert.equal(result.success, true);
  assert.equal(state.world.intelligence.order.guilds[guild.id].reports, undefined, "The guild must not get a duplicate report copy.");
  assert.ok(state.world.intelligence.order.countries[country.id].reports.some(report => report.guildId === guild.id && report.objective === "exploration"));
  assert.equal(state.world.order.namedAdventurers.parties[party.id].status, "active");
});

test("dungeon exploration reports do not reveal hidden rooms that the party did not find", () => {
  const state = createState();
  const country = initializeCountry(state, 100000);
  country.intelCopper = 100000;
  const party = E.getAdventurerParties(state, country.id).find(item => item.memberIds.length >= 4);
  assert.ok(party);
  state.meta.day = 31;
  E.startOrderExplorationRaid(state, { countryId: country.id, partyId: party.id, dungeonRank: "F", distance: 0 });
  const floorId = state.combat.floorId;
  const ordinary = { id: "intel-visible-room", floorId, template: "corridor", name: "Stone Hall", x: 1, y: 1, hidden: false };
  const hidden = { id: "intel-hidden-room", floorId, template: "secret_room", name: "Sealed Treasury", x: 2, y: 2, hidden: true };
  const trap = { id: "intel-trap-room", floorId, template: "trap_spikes", name: "Spike Floor", x: 3, y: 3, hidden: false };
  state.dungeon.rooms.push(ordinary, hidden, trap);
  state.combat.partyState.visited.push("1,1", "3,3");
  state.combat.partyState.discoveries.push(ordinary.id);
  state.combat.partyState.trapsAttempted.push(trap.id);
  state.combat.playerPosition = { x: 9, y: 9 };
  state.player.position = { x: 9, y: 9 };
  for (const enemy of state.combat.enemies) enemy.position = { x: 0, y: 0 };
  assert.equal(E.combatRetreat(state).success, true);
  const report = state.world.intelligence.order.countries[country.id].reports.find(item => item.title === (state.combat.partyState.dungeonId || "player-dungeon") + " floor survey") || state.world.intelligence.order.countries[country.id].reports.find(item => item.type === "dungeon_exploration");
  assert.ok(report);
  const roomFact = report.facts.find(fact => fact.key === "room_observations");
  const trapFact = report.facts.find(fact => fact.key === "trap_observations");
  assert.ok(roomFact?.value.includes("Stone Hall"));
  assert.ok(!roomFact?.value.includes("Sealed Treasury"));
  assert.ok(trapFact?.value.includes("Spike Floor"));
});


test("Vassal field intelligence uses Vassal and Demon Lord Knowledge against target Knowledge", () => {
  const state = createState();
  const vassal = addFieldVassal(state, {
    id: "knowledge-contest-vassal",
    knowledge: "S",
    equipment: { weapon: { kind: "weapon", name: "Sword", durability: 100 } }
  });
  setKnowledge(state.player, "A");
  state.player.ap = 100;
  state.inventory.gold = 1000;
  E.buyTravelRations(state, 6);

  const mission = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id,
    targetType: "country",
    targetId: "ranked-country",
    targetName: "Ranked Country",
    targetSnapshot: {
      targetType: "country",
      targetId: "ranked-country",
      targetName: "Ranked Country",
      knowledgeRank: "C",
      facts: [
        { level: 1, key: "public_identity", value: "Public identity" },
        { level: 5, key: "deep_secret", value: "Deep secret" }
      ]
    },
    durationDays: 2,
    method: "spy",
    combatReady: true
  });
  assert.equal(mission.method, "scouting", "Spy is an alias for the existing Scouting mission");

  state.meta.turn = mission.dueTurn;
  E.tickIntelOperations(state);
  const reportId = state.world.intelligence.operations[mission.id].reportId;
  const report = E.getIntelligenceDashboard(state).reports.find(item => item.id === reportId);
  assert.ok(report);
  assert.equal(report.intelligenceLevel, 4, "average of A/S observer Knowledge minus C target Knowledge gives depth four");
  assert.equal(report.knowledgeAdvantage, 3);
  assert.equal(report.targetKnowledgeRank, "C");
  assert.ok(report.facts.some(fact => fact.key === "public_identity"));
  assert.equal(report.facts.some(fact => fact.key === "deep_secret"), false, "facts above the earned depth stay hidden");
});

test("high target Knowledge reduces Vassal field intelligence depth", () => {
  const state = createState();
  const vassal = addFieldVassal(state, {
    id: "protected-target-vassal",
    knowledge: "B",
    equipment: { weapon: { kind: "weapon", name: "Sword", durability: 100 } }
  });
  setKnowledge(state.player, "A");
  state.player.ap = 100;
  state.inventory.gold = 1000;
  E.buyTravelRations(state, 6);
  const mission = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id, targetType: "party", targetId: "high-knowledge-party",
    targetName: "High Knowledge Party",
    targetSnapshot: { targetType: "party", targetId: "high-knowledge-party", targetName: "High Knowledge Party",
      knowledgeRank: "S", facts: [{ level: 1, key: "basic", value: "Basic" }, { level: 2, key: "secret", value: "Secret" }] },
    durationDays: 2, method: "scouting", combatReady: true
  });
  state.meta.turn = mission.dueTurn;
  E.tickIntelOperations(state);
  const reportId = state.world.intelligence.operations[mission.id].reportId;
  const report = E.getIntelligenceDashboard(state).reports.find(item => item.id === reportId);
  assert.equal(report.intelligenceLevel, 1, "the target's S Knowledge defeats the lower observer average");
  assert.equal(report.knowledgeAdvantage, -1);
  assert.deepEqual(report.facts.map(fact => fact.key), ["basic"]);
});

test("the Demon Lord can interrogate a prisoner once, with Knowledge determining report depth", () => {
  const state = createState();
  state.player.stats.Knowledge = "S";
  state.player.ap = 100;
  state.player.apMax = 100;
  const captive = {
    id: "interrogation-captive",
    capturedFromId: "interrogation-adventurer",
    name: "Captured Scout",
    role: "Scout",
    level: 14,
    rank: "B",
    overallRank: "A",
    countryId: "test-country",
    countryName: "Test Country",
    partyId: "test-party",
    status: "prisoner",
    will: 73,
    character: {
      id: "interrogation-adventurer",
      name: "Captured Scout",
      className: "Ranger",
      rank: "B",
      overallRank: "A",
      level: 14,
      statRanks: { Knowledge: "C" },
      knownTargets: ["Old Crypt", "Northern Pass"]
    }
  };
  state.prisoners.push(captive);
  state.prisonerHistory.push({ id: captive.id, capturedFromId: captive.capturedFromId, name: captive.name, actualStatus: "held" });

  const result = E.interrogatePrisoner(state, captive.id);
  assert.equal(result.apCost, 20);
  assert.equal(state.player.ap, 80);
  assert.equal(captive.status, "prisoner");
  assert.equal(captive.will, 73, "interrogation does not break Will");
  assert.equal(result.intelligenceLevel, 4, "S Demon Lord Knowledge versus C captive Knowledge yields depth four");
  assert.equal(result.knowledgeAdvantage, 3);
  assert.ok(result.report.facts.some(fact => fact.key === "prisoner_identity"));
  assert.ok(result.report.facts.some(fact => fact.key === "prisoner_known_targets"));
  assert.equal(result.report.facts.some(fact => fact.key === "prisoner_disclosed_reports"), false);
  assert.throws(() => E.interrogatePrisoner(state, captive.id), /already been interrogated/i);

  const restored = E.load(E.save(state));
  assert.equal(restored.prisoners[0].interrogationReportId, result.report.id);
  assert.ok(restored.world.intelligence.demonLord.reports.some(report => report.id === result.report.id));
  assert.throws(() => E.interrogatePrisoner(restored, captive.id), /already been interrogated/i);
});

test("rival AI selects a Vassal, operation, target and AP cost, buying only the missing travel rations", () => {
  const state = createState();
  setKnowledge(state.player, "D");
  state.player.ap = 100;
  state.player.apMax = 100;
  state.inventory.gold = 1000;
  const vassal = addFieldVassal(state, {
    id: "ai-intel-vassal",
    knowledge: "B",
    equipment: { weapon: { kind: "weapon", name: "Bronze Sword", durability: 100 } }
  });
  state.world.rivalDemonLordIntelTargets = [{
    targetType: "country",
    targetId: "ai-target-country",
    targetName: "AI Target Country",
    knowledgeRank: "F",
    facts: [{ level: 1, key: "country_identity", value: "AI Target Country" }]
  }];

  const actions = E.getRivalDemonLordAvailableActions(state, { remainingAP: 100, playstyleId: "intel_broker" });
  const action = actions.find(item => item.type === "intel_operation" && item.vassalId === vassal.id &&
    item.targetId === "ai-target-country" && item.method === "scouting" && item.durationDays === 2);
  assert.ok(action, "AI action list should include a legal Scout/Investigation alias operation");
  assert.equal(action.strategicObjective, "gather_intelligence",
    "a rival with no known raid targets should treat available field intelligence as its objective");
  assert.equal(action.apCost, 9);
  assert.equal(action.zennyCost, 55);
  assert.equal(action.rationsPurchaseCount, 4);

  const executed = E.executeRivalDemonLordAction(state, action);
  assert.equal(executed.apCost, 9);
  assert.equal(state.player.ap, 91);
  assert.equal(state.inventory.rations, 0, "the four purchased rations are consumed by the two-day mission");
  assert.equal(state.inventory.gold, 925, "Zenny is charged for rations and the operation");
  const operation = state.world.intelligence.operations[Object.keys(state.world.intelligence.operations)[0]];
  assert.equal(operation.actorId, vassal.id);
  assert.equal(operation.method, "scouting");
  assert.equal(operation.targetId, "ai-target-country");
  assert.equal(vassal.intelMissionId, operation.id);

  delete state.world.rivalDemonLordIntelTargets;
  const restored = E.load(E.save(state));
  const restoredOperation = restored.world.intelligence.operations[operation.id];
  assert.equal(restoredOperation.targetSnapshot.knowledgeRank, "F");
  assert.equal(restored.vassals[0].intelMissionId, operation.id);
  restored.meta.turn = restoredOperation.dueTurn;
  E.tickIntelOperations(restored);
  const reportId = restored.world.intelligence.operations[operation.id].reportId;
  assert.ok(restored.world.intelligence.demonLord.reports.some(report => report.id === reportId));
  assert.equal(restored.vassals[0].intelMissionId, undefined);
});

test("rival AI marks real dungeon scouting as the highest-priority way to acquire a raid target", () => {
  const state = createState();
  setKnowledge(state.player, "A");
  state.player.ap = 100;
  state.player.apMax = 100;
  state.inventory.gold = 1000;
  const vassal = addFieldVassal(state, {
    id: "ai-dungeon-scout",
    knowledge: "B",
    equipment: { weapon: { kind: "weapon", name: "Bronze Sword", durability: 100 } }
  });
  state.world.rivalDemonLordKnownDungeonIds = [];
  state.world.rivalDemonLordIntelTargets = [{
    targetType: "dungeon",
    targetId: "registered-world-lair",
    targetName: "Registered World Lair",
    tileId: "T-17",
    knowledgeRank: "F",
    facts: [{ level: 1, key: "dungeon_identity", value: "Registered World Lair" }]
  }];

  const action = E.getRivalDemonLordAvailableActions(state, { remainingAP: 100, playstyleId: "fighter" })
    .find(item => item.type === "intel_operation" && item.vassalId === vassal.id &&
      item.targetType === "dungeon" && item.targetId === "registered-world-lair" && item.method === "scouting");
  assert.ok(action);
  assert.equal(action.strategicObjective, "discover_raid_targets");

  state.world.rivalDemonLordKnownDungeonIds = ["registered-world-lair"];
  const afterDiscovery = E.getRivalDemonLordAvailableActions(state, { remainingAP: 100, playstyleId: "fighter" })
    .find(item => item.type === "intel_operation" && item.targetId === "registered-world-lair" && item.method === "scouting");
  assert.ok(afterDiscovery);
  assert.equal(afterDiscovery.strategicObjective, null,
    "once a target is known, ordinary playstyle weighting resumes");
});

test("rival AI exposes prisoner interrogation as an AP-costed strategic action", () => {
  const state = createState();
  state.player.ap = 100;
  state.player.apMax = 100;
  state.prisoners.push({
    id: "ai-prisoner",
    name: "Captured Mage",
    status: "prisoner",
    will: 100,
    character: { id: "ai-captured-mage", statRanks: { Knowledge: "B" } }
  });
  const action = E.getRivalDemonLordAvailableActions(state, { remainingAP: 100, playstyleId: "intel_broker" })
    .find(item => item.type === "interrogate_prisoner");
  assert.ok(action);
  assert.equal(action.apCost, 20);
  const result = E.executeRivalDemonLordAction(state, action);
  assert.equal(result.apCost, 20);
  assert.equal(state.prisoners[0].will, 100);
  assert.equal(state.prisoners[0].status, "prisoner");
});


function initializeMarketWorld(state) {
  E.initializeAdventurerWorld(state, [
    { id: "market-supplier", name: "Supplier Realm", startingAdventurerPopulation: 100000 },
    { id: "market-target", name: "Target Realm", origin: "Japanese", startingAdventurerPopulation: 100000 },
    { id: "market-third", name: "Third Realm", startingAdventurerPopulation: 100000 }
  ]);
  return state.world.order.namedAdventurers.countries;
}

function setBondScore(state, fromId, toId, value) {
  const current = E.getRelationship(state, fromId, toId);
  E.adjustRelationship(state, fromId, toId, { bond: Number(value) - Number(current.bond) });
  assert.equal(E.getRelationship(state, fromId, toId).bond, value);
}

function setStrongDiplomaticAcceptance(state, country) {
  const leader = state.world.order.namedAdventurers.governmentHeads[country.leaderId];
  leader.nationalLeadership = leader.nationalLeadership || { traits: {} };
  leader.nationalLeadership.traits = {
    ...(leader.nationalLeadership.traits || {}),
    diplomacy: 100,
    pragmatism: 100,
    greed: 100,
    independence: 0
  };
  const relation = E.getRelationship(state, leader.id, "player");
  E.adjustRelationship(state, leader.id, "player", {
    trust: 100 - relation.trust,
    bond: 100 - relation.bond
  });
  const reverse = E.getRelationship(state, "player", leader.id);
  E.adjustRelationship(state, "player", leader.id, {
    trust: 100 - reverse.trust,
    bond: 100 - reverse.bond
  });
  return leader;
}

function createCountryIntelReport(state, sourceCountryId, targetType, targetId, targetName) {
  const sourceCountry = state.world.order.namedAdventurers.countries[sourceCountryId];
  sourceCountry.intelCopper = Math.max(10000, Number(sourceCountry.intelCopper) || 0);
  const party = E.getAdventurerParties(state, sourceCountryId)[0];
  assert.ok(party, "The source country should have an adventurer party for field intelligence.");
  const ownerBefore = E.getOrderIntelligenceDashboard(state, sourceCountryId);
  const oldReportIds = new Set(ownerBefore.reports.map(item => item.id));
  const operation = E.startAdventurerIntelOperation(state, {
    countryId: sourceCountryId,
    partyId: party.id,
    targetType,
    targetId,
    targetName,
    durationDays: 1
  });
  state.meta.turn = operation.dueTurn;
  state.meta.day = operation.startDay + 1;
  E.tickIntelOperations(state);
  const ownerAfter = E.getOrderIntelligenceDashboard(state, sourceCountryId);
  const report = ownerAfter.reports.find(item => !oldReportIds.has(item.id) && item.targetType === targetType && String(item.targetId) === String(targetId));
  assert.ok(report, "The completed country mission should create its persistent report.");
  return report;
}

function createDemonLordIntelReport(state, targetCountryId, targetName) {
  setKnowledge(state.player, "A");
  state.player.ap = 100;
  state.player.apMax = 100;
  state.inventory.gold = Math.max(1000, Number(state.inventory.gold) || 0);
  state.inventory.rations = Math.max(2, Number(state.inventory.rations) || 0);
  const vassal = addFieldVassal(state, {
    id: "market-vassal-" + state.meta.turn,
    level: 10,
    knowledge: "C",
    equipment: { weapon: { kind: "weapon", name: "Field Sword", durability: 100 } }
  });
  const oldReportIds = new Set(E.getIntelligenceDashboard(state).reports.map(item => item.id));
  const operation = E.startDemonLordIntelOperation(state, {
    vassalId: vassal.id,
    targetType: "country",
    targetId: targetCountryId,
    targetName,
    durationDays: 1,
    combatReady: true
  });
  state.meta.turn = operation.dueTurn;
  state.meta.day = operation.startDay + 1;
  E.tickIntelOperations(state);
  const report = E.getIntelligenceDashboard(state).reports.find(item => !oldReportIds.has(item.id) &&
    item.targetType === "country" && String(item.targetId) === String(targetCountryId));
  assert.ok(report, "The completed Vassal mission should create its persistent Demon Lord report.");
  return report;
}

test("confirmed country intelligence reports include the country's origin", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const target = countries["market-target"];

  const adventurerReport = createCountryIntelReport(state, countries["market-supplier"].id,
    "country", target.id, target.name);
  assert.equal(adventurerReport.facts.find(fact => fact.key === "country_origin")?.value, "Japanese");

  const demonLordState = createState();
  const demonLordCountries = initializeMarketWorld(demonLordState);
  const demonLordTarget = demonLordCountries["market-target"];
  const vassalReport = createDemonLordIntelReport(demonLordState, demonLordTarget.id, demonLordTarget.name);
  assert.equal(vassalReport.facts.find(fact => fact.key === "country_origin")?.value, "Japanese");
});

test("Intelligence Sharing Agreement requires mutual Close-or-higher Bond and shares new reports in both directions", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  state.player.ap = 100;
  state.player.apMax = 100;
  const supplier = countries["market-supplier"];
  const leader = state.world.order.namedAdventurers.governmentHeads[supplier.leaderId];

  // Older country intelligence exists before the agreement; it must not be copied retroactively.
  const oldReport = createCountryIntelReport(state, supplier.id, "country", "market-target", "Target Realm");
  assert.equal(state.world.intelligence.demonLord.reports.some(item => item.originalReportId === oldReport.id), false);

  // A one-way Bond of 60 is not sufficient; both directions must qualify.
  setBondScore(state, leader.id, "player", 60);
  setBondScore(state, "player", leader.id, 59);
  assert.equal(E.diplomacyOfferChance(state, supplier.id, "intelligence_sharing"), 0);
  const rejected = E.applyDiplomacyAction(state, {
    type: "propose_treaty",
    countryId: supplier.id,
    treatyType: "intelligence_sharing"
  });
  assert.equal(rejected.accepted, false);
  assert.equal(state.world.diplomacy.treaties.some(item => item.type === "intelligence_sharing"), false);

  setBondScore(state, "player", leader.id, 60);
  assert.equal(E.diplomacyOfferChance(state, supplier.id, "intelligence_sharing"), 100);
  const beforeCountryReports = state.world.intelligence.order.countries[supplier.id]?.reports?.length || 0;
  const accepted = E.applyDiplomacyAction(state, {
    type: "propose_treaty",
    countryId: supplier.id,
    treatyType: "intelligence_sharing"
  });
  assert.equal(accepted.accepted, true);
  const treaty = state.world.diplomacy.treaties.find(item => item.id === accepted.treaty.id);
  assert.equal(treaty.terms.expiresDay, state.meta.day + 90);
  assert.deepEqual(treaty.terms.participants.map(item => item.type).sort(), ["country", "player"]);
  assert.equal(state.world.intelligence.order.countries[supplier.id].reports.length, beforeCountryReports,
    "The agreement does not retroactively copy the country's older reports.");

  const countryReport = createCountryIntelReport(state, supplier.id, "country", "market-third", "Third Realm");
  const playerCopy = state.world.intelligence.demonLord.reports.find(item => item.originalReportId === countryReport.id);
  assert.ok(playerCopy, "New country reports should be shared with the Demon Lord.");
  assert.equal(playerCopy.originalSourceOwner, "country:market-supplier");
  assert.equal(playerCopy.confidence, countryReport.confidence);

  const lordReport = createDemonLordIntelReport(state, "market-target", "Target Realm");
  const countryCopy = state.world.intelligence.order.countries[supplier.id].reports.find(item => item.originalReportId === lordReport.id);
  assert.ok(countryCopy, "New Demon Lord reports should be shared with the country.");
  assert.equal(countryCopy.originalSourceOwner, "player");
  assert.equal(countryCopy.confidence, lordReport.confidence);

  // Overlapping delivery paths must not duplicate a report for the same recipient.
  const recipientCopies = state.world.intelligence.demonLord.reports.filter(item => item.originalReportId === countryReport.id);
  assert.equal(recipientCopies.length, 1);
});

test("Intelligence Supplier Agreement bills a weekly Knowledge-scaled fee and delivers only while paid", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  state.player.ap = 100;
  state.player.apMax = 100;
  state.inventory.silver = 1000;
  const supplier = countries["market-supplier"];
  const leader = setStrongDiplomaticAcceptance(state, supplier);
  leader.stats = { ...(leader.stats || {}), Knowledge: "S" };
  leader.statRanks = { ...(leader.statRanks || {}), Knowledge: "S" };

  const beforeBalance = state.inventory.silver;
  const result = E.applyDiplomacyAction(state, {
    type: "propose_treaty",
    countryId: supplier.id,
    treatyType: "intelligence_supplier",
    supplierOwnerType: "country",
    currency: "silver"
  });
  assert.equal(result.accepted, true);
  const treaty = state.world.diplomacy.treaties.find(item => item.id === result.treaty.id);
  assert.equal(treaty.terms.supplier.type, "country");
  assert.equal(treaty.terms.buyer.type, "player");
  assert.equal(treaty.terms.supplierKnowledgeRank, "S");
  assert.equal(treaty.terms.weeklyRate, 70, "The supplier fee is billed in the selected Silver denomination.");
  assert.equal(treaty.terms.weeklyValueCopper, 70000);
  assert.equal(treaty.terms.expiresDay, state.meta.day + 90);
  assert.equal(state.inventory.silver, beforeBalance - 70, "The first weekly fee is prepaid in Silver.");

  const report = createCountryIntelReport(state, supplier.id, "country", "market-target", "Target Realm");
  const delivered = state.world.intelligence.demonLord.reports.find(item => item.originalReportId === report.id);
  assert.ok(delivered, "The paid supplier should deliver the seller's new report.");

  const nextInvoiceDay = treaty.terms.nextPaymentDay;
  state.meta.day = nextInvoiceDay - 1;
  // Finishing a report on the invoice day first settles the invoice, then checks delivery eligibility.
  state.meta.turn += 1;
  state.inventory.silver = Math.max(0, state.inventory.silver);
  const reportAtRenewal = createCountryIntelReport(state, supplier.id, "country", "market-third", "Third Realm");
  assert.ok(treaty.terms.paymentHistory.length >= 2);
  assert.equal(treaty.terms.lastPaymentDay, nextInvoiceDay);
  assert.ok(state.world.intelligence.demonLord.reports.some(item => item.originalReportId === reportAtRenewal.id));

  // Payment default ends delivery without creating debt or transferring the next report.
  const unpaidDay = treaty.terms.nextPaymentDay;
  state.meta.day = unpaidDay - 1;
  state.meta.turn += 1;
  state.inventory.silver = 0;
  const beforeCopies = state.world.intelligence.demonLord.reports.length;
  const defaultReport = createCountryIntelReport(state, supplier.id, "country", "market-target", "Target Realm");
  assert.equal(treaty.status, "payment_defaulted");
  assert.equal(state.world.intelligence.demonLord.reports.length, beforeCopies);
  assert.ok(!state.world.intelligence.demonLord.reports.some(item => item.originalReportId === defaultReport.id));
});

test("one-off intel purchase and sale use separate target selection, preserve provenance, and transfer the selected currency", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const supplier = countries["market-supplier"];
  const target = countries["market-target"];
  state.inventory.silver = 500000;
  state.player.ap = 100;
  state.player.apMax = 100;

  const sellerReport = createCountryIntelReport(state, supplier.id, "country", target.id, target.name);
  const quoteResult = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade",
    countryId: supplier.id,
    direction: "buy",
    targetType: "country",
    targetId: target.id,
    currency: "silver"
  });
  assert.ok(quoteResult.quote.amount > 0);
  assert.equal(quoteResult.quote.targetId, target.id);
  assert.equal(quoteResult.quote.seller.id, supplier.id);
  const buyerBalance = state.inventory.silver;
  const sellerBalance = Number(supplier.intelSilver) || 0;
  const purchase = E.applyDiplomacyAction(state, {
    type: "complete_intel_trade",
    countryId: supplier.id,
    quoteId: quoteResult.quote.id
  });
  assert.equal(purchase.transaction.amount, quoteResult.quote.amount);
  assert.equal(state.inventory.silver, buyerBalance - quoteResult.quote.amount);
  assert.equal(supplier.intelSilver, sellerBalance + quoteResult.quote.amount);
  const purchasedCopy = state.world.intelligence.demonLord.reports.find(item => item.originalReportId === sellerReport.id);
  assert.ok(purchasedCopy);
  assert.equal(purchasedCopy.originalSourceOwner, "country:" + supplier.id);
  assert.equal(purchasedCopy.acquiredAsCopy, true);
  assert.ok(state.world.intelligence.demonLord.dossiers.countries[target.id].marketProvenance.length > 0);
  const playerSilverAfterPurchase = state.inventory.silver;
  assert.throws(() => E.applyDiplomacyAction(state, {
    type: "quote_intel_trade",
    countryId: supplier.id,
    direction: "buy",
    targetType: "country",
    targetId: target.id,
    currency: "silver"
  }), /already has this intelligence/i);
  assert.equal(state.inventory.silver, playerSilverAfterPurchase, "Already-owned information cannot be purchased twice.");

  const lordReport = createDemonLordIntelReport(state, "market-third", "Third Realm");
  const countryGoldBalance = supplier.intelTreasury;
  const sellQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade",
    countryId: supplier.id,
    direction: "sell",
    targetType: "country",
    targetId: "market-third",
    currency: "silver"
  });
  supplier.intelSilver = 500;
  const countrySilver = supplier.intelSilver;
  const playerSilver = Number(state.inventory.silver) || 0;
  const sale = E.applyDiplomacyAction(state, {
    type: "complete_intel_trade",
    countryId: supplier.id,
    quoteId: sellQuote.quote.id
  });
  assert.equal(supplier.intelSilver, countrySilver - sellQuote.quote.amount,
    "The country buying the player's report pays from its selected silver balance.");
  assert.equal(state.inventory.silver, playerSilver + sellQuote.quote.amount,
    "The player selling the report receives the same silver denomination.");
  assert.ok(state.world.intelligence.order.countries[supplier.id].reports.some(item => item.originalReportId === lordReport.id));
  assert.equal(supplier.intelTreasury, countryGoldBalance, "Gold is not converted when a sale uses Silver.");
  const restored = E.load(E.save(state));
  assert.ok(restored.world.intelligence.market.transactions.some(item => item.id === sale.transaction.id));
  assert.ok(restored.world.intelligence.order.countries[supplier.id].dossiers.countries["market-third"].marketProvenance.length > 0);
});

test("intel market prices increase with supplier Knowledge, dossier confidence, party notoriety, and ruler morality extremes", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const supplier = countries["market-supplier"];
  const target = countries["market-target"];
  const supplierLeader = state.world.order.namedAdventurers.governmentHeads[supplier.leaderId];
  state.inventory.silver = 5000;

  createCountryIntelReport(state, supplier.id, "country", target.id, target.name);
  supplierLeader.stats = { ...(supplierLeader.stats || {}), Knowledge: "E" };
  supplierLeader.statRanks = { ...(supplierLeader.statRanks || {}), Knowledge: "E" };
  const mediumMoralityQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "country", targetId: target.id, currency: "silver"
  });
  supplierLeader.stats.Knowledge = "S";
  const highKnowledgeQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "country", targetId: target.id, currency: "silver"
  });
  assert.ok(highKnowledgeQuote.quote.amount > mediumMoralityQuote.quote.amount);

  supplierLeader.stats.Knowledge = "E";
  const neutralMoralityQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "country", targetId: target.id, currency: "silver"
  });
  const targetLeader = state.world.order.namedAdventurers.governmentHeads[target.governmentHeadId];
  targetLeader.morality = 0;
  const extremeMoralityQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "country", targetId: target.id, currency: "silver"
  });
  assert.ok(extremeMoralityQuote.quote.amount > neutralMoralityQuote.quote.amount);

  const targetParty = E.getAdventurerParties(state, target.id)[0];
  const targetPartyRecord = state.world.order.namedAdventurers.parties[targetParty.id];
  const partyReport = createCountryIntelReport(state, supplier.id, "party", targetPartyRecord.id, targetPartyRecord.name);
  const obscureQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "party", targetId: targetParty.id, currency: "silver"
  });
  targetPartyRecord.renown = 2000;
  targetPartyRecord.infamy = -2000;
  const notoriousQuote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade", countryId: supplier.id, direction: "buy",
    targetType: "party", targetId: targetParty.id, currency: "silver"
  });
  assert.ok(notoriousQuote.quote.amount > obscureQuote.quote.amount);
  assert.ok(partyReport.facts.some(fact => fact.key === "party_identity"));
});


test("intelligence agreements stop sharing at their 90-day expiry and do not auto-renew", () => {
  const sharingState = createState();
  const sharingCountries = initializeMarketWorld(sharingState);
  const shareCountry = sharingCountries["market-supplier"];
  const shareLeader = sharingState.world.order.namedAdventurers.governmentHeads[shareCountry.leaderId];
  setBondScore(sharingState, shareLeader.id, "player", 80);
  setBondScore(sharingState, "player", shareLeader.id, 80);
  sharingState.player.ap = 100;
  sharingState.player.apMax = 100;
  const sharingResult = E.applyDiplomacyAction(sharingState, {
    type: "propose_treaty",
    countryId: shareCountry.id,
    treatyType: "intelligence_sharing"
  });
  assert.equal(sharingResult.accepted, true);
  const sharingTreaty = sharingState.world.diplomacy.treaties.find(item => item.id === sharingResult.treaty.id);
  sharingState.meta.day = sharingTreaty.expiresDay - 1;
  const atExpiry = createCountryIntelReport(sharingState, shareCountry.id, "country", "market-third", "Third Realm");
  assert.equal(sharingState.world.intelligence.demonLord.reports.some(item => item.originalReportId === atExpiry.id), false);
  E.processDiplomacyTurn(sharingState);
  assert.equal(sharingTreaty.status, "expired");
  const renewed = E.applyDiplomacyAction(sharingState, {
    type: "propose_treaty",
    countryId: shareCountry.id,
    treatyType: "intelligence_sharing"
  });
  assert.equal(renewed.accepted, true);
  assert.notEqual(renewed.treaty.id, sharingTreaty.id);
  assert.equal(sharingTreaty.status, "expired", "Renewal preserves the prior expired contract record.");

  const supplierState = createState();
  const supplierCountries = initializeMarketWorld(supplierState);
  const supplier = supplierCountries["market-supplier"];
  const supplierLeader = setStrongDiplomaticAcceptance(supplierState, supplier);
  supplierLeader.stats = { ...(supplierLeader.stats || {}), Knowledge: "B" };
  supplierLeader.statRanks = { ...(supplierLeader.statRanks || {}), Knowledge: "B" };
  supplierState.player.ap = 100;
  supplierState.player.apMax = 100;
  supplierState.inventory.silver = 1000;
  const supplierResult = E.applyDiplomacyAction(supplierState, {
    type: "propose_treaty",
    countryId: supplier.id,
    treatyType: "intelligence_supplier",
    supplierOwnerType: "country",
    currency: "silver"
  });
  assert.equal(supplierResult.accepted, true);
  const supplierTreaty = supplierState.world.diplomacy.treaties.find(item => item.id === supplierResult.treaty.id);
  supplierState.meta.day = supplierTreaty.terms.expiresDay - 1;
  const finalDayReport = createCountryIntelReport(supplierState, supplier.id, "country", "market-target", "Target Realm");
  assert.equal(supplierState.world.intelligence.demonLord.reports.some(item => item.originalReportId === finalDayReport.id), false);
  E.processDiplomacyTurn(supplierState);
  assert.equal(supplierTreaty.status, "expired");
});


test("one-off intel quotes fail safely when the seller dossier changes before confirmation", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const supplier = countries["market-supplier"];
  state.inventory.silver = 5000;
  createCountryIntelReport(state, supplier.id, "country", "market-target", "Target Realm");
  const quote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade",
    countryId: supplier.id,
    direction: "buy",
    targetType: "country",
    targetId: "market-target",
    currency: "silver"
  });
  const beforeSilver = state.inventory.silver;
  // Change the seller's dossier in-place without advancing the world day;
  // expiry is tested separately and retains its beginning-of-next-day rule.
  const sellerDossier = state.world.intelligence.order.countries[supplier.id].dossiers.countries["market-target"];
  assert.ok(sellerDossier);
  sellerDossier.lastUpdatedTurn = Number(sellerDossier.lastUpdatedTurn || 0) + 1;
  assert.throws(() => E.applyDiplomacyAction(state, {
    type: "complete_intel_trade",
    countryId: supplier.id,
    quoteId: quote.quote.id
  }), /dossier|Knowledge rank|report list changed/i);
  assert.equal(state.inventory.silver, beforeSilver);
  assert.equal(state.world.intelligence.market.transactions.length, 0);
});


test("one-day intelligence quotes expire at the beginning of the next world day", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const supplier = countries["market-supplier"];
  state.inventory.silver = 5000;
  createCountryIntelReport(state, supplier.id, "country", "market-target", "Target Realm");
  const quote = E.applyDiplomacyAction(state, {
    type: "quote_intel_trade",
    countryId: supplier.id,
    direction: "buy",
    targetType: "country",
    targetId: "market-target",
    currency: "silver"
  });
  const beforeSilver = state.inventory.silver;
  state.meta.day = quote.quote.expiresDay;
  assert.throws(() => E.applyDiplomacyAction(state, {
    type: "complete_intel_trade",
    countryId: supplier.id,
    quoteId: quote.quote.id
  }), /quote has expired/i);
  assert.equal(state.inventory.silver, beforeSilver);
  assert.equal(state.world.intelligence.market.transactions.length, 0);
});


test("Intelligence Supplier Agreement supports the Demon Lord as supplier and a country buyer", () => {
  const state = createState();
  const countries = initializeMarketWorld(state);
  const buyer = countries["market-supplier"];
  const buyerLeader = setStrongDiplomaticAcceptance(state, buyer);
  buyerLeader.stats = { ...(buyerLeader.stats || {}), Knowledge: "B" };
  buyerLeader.statRanks = { ...(buyerLeader.statRanks || {}), Knowledge: "B" };
  setKnowledge(state.player, "S");
  state.player.ap = 100;
  state.player.apMax = 100;
  state.inventory.silver = 500;
  buyer.intelSilver = 500;

  const result = E.applyDiplomacyAction(state, {
    type: "propose_treaty",
    countryId: buyer.id,
    treatyType: "intelligence_supplier",
    supplierOwnerType: "player",
    currency: "silver"
  });
  assert.equal(result.accepted, true);
  const treaty = state.world.diplomacy.treaties.find(item => item.id === result.treaty.id);
  assert.equal(treaty.terms.supplier.type, "player");
  assert.equal(treaty.terms.buyer.type, "country");
  assert.equal(treaty.terms.supplierKnowledgeRank, "S");
  assert.equal(treaty.terms.weeklyRate, 70);
  assert.equal(state.inventory.silver, 570, "The player receives the first supplier payment.");
  assert.equal(buyer.intelSilver, 430, "The country buyer pays the selected denomination.");

  const report = createDemonLordIntelReport(state, "market-third", "Third Realm");
  assert.ok(state.world.intelligence.order.countries[buyer.id].reports.some(item => item.originalReportId === report.id),
    "The supplier delivers newly acquired Demon Lord reports to the country buyer.");
});
