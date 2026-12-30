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
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A", "S"].map(rank => [rank, {
      classId: "counter-intel-test-" + rank,
      className: "Counter Intel Test " + rank,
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

function createState(day = 1) {
  const state = E.createInitialState({
    id: "counter-intelligence-test",
    country: "Test Country",
    countryId: "test-country",
    lat: 0,
    lng: 0
  });
  state.meta.day = day;
  state.player.ap = 1000;
  state.player.apMax = 1000;
  state.inventory.gold = 5000;
  state.inventory.silver = 5000;
  state.inventory.copper = 50000;
  state.inventory.rations = 100;
  return state;
}

function initializeCountry(state, population = 30000) {
  E.initializeAdventurerWorld(state, [{
    id: "test-country",
    name: "Test Country",
    origin: "Test",
    startingAdventurerPopulation: population
  }]);
  return state.world.order.namedAdventurers.countries["test-country"];
}

function selectParty(state, country) {
  const parties = E.getAdventurerParties(state, country.id);
  assert.ok(parties.length, "The test country should have at least one Adventurer party.");
  const party = parties[0];
  const persistent = state.world.order.namedAdventurers.parties[party.id];
  assert.ok(persistent.guildId, "The party should be assigned to its home-country guild.");
  const guild = state.world.intelligence.order.guilds[persistent.guildId];
  assert.ok(guild, "The home-country guild should exist.");
  guild.copper = 100000;
  guild.silver = 1000;
  guild.treasury = 100;
  return persistent;
}

function addVassal(state, options = {}) {
  const vassal = {
    id: options.id || "test-vassal",
    name: options.name || "Riven Ash",
    race: options.race || "Dark Elf",
    level: options.level ?? 10,
    rank: options.rank || "C",
    status: "loyal",
    equipment: { ...(options.equipment || {}) },
    statRanks: {
      Body: options.body || "C",
      Power: options.body || "C",
      Magic: "C",
      Mana: "C",
      Knowledge: options.knowledge || "C"
    },
    veterancyStars: options.veterancyStars || 0
  };
  state.vassals.push(vassal);
  state.player.vassalIds.push(vassal.id);
  return vassal;
}

function guildWalletValue(guild) {
  return (Number(guild.treasury) || 0) * 100000
    + (Number(guild.silver) || 0) * 1000
    + (Number(guild.copper) || 0);
}

function setDemonLordKnowledge(state, rank) {
  state.player.stats.Knowledge = rank;
  state.player.statRanks = state.player.statRanks || {};
  state.player.statRanks.Knowledge = rank;
}

function completeOperation(state, operation) {
  state.meta.turn = operation.dueTurn;
  state.meta.day = operation.startDay + operation.durationDays;
  return E.tickIntelOperations(state);
}

test("ordinary human Adventurer scouting of dungeons and Demon Lords remains available on Days 1 and 60", () => {
  for (const day of [1, 60]) {
    const state = createState(day);
    const country = initializeCountry(state);
    const party = selectParty(state, country);
    country.intelCopper = 5000;

    const operation = E.startAdventurerIntelOperation(state, {
      countryId: country.id,
      partyId: party.id,
      targetType: "demonLord",
      targetId: "rival-demon-lord:test",
      targetName: "The Ashen Lord",
      targetSnapshot: { isDemonLord: true, knowledgeRank: "E", facts: [] },
      method: "scouting",
      durationDays: 2
    });

    assert.equal(operation.status, "active");
    assert.equal(operation.objective, "exploration");
    assert.equal(operation.targetType, "demonLord");
    assert.equal(party.status, "intel_mission");
  }
});

test("human counter-intelligence and misinformation are blocked through Day 60 and unlock on Day 61", () => {
  for (const day of [1, 60]) {
    const state = createState(day);
    const country = initializeCountry(state);
    const party = selectParty(state, country);

    assert.throws(() => E.startOrderCounterIntelligenceMission(state, {
      countryId: country.id, partyId: party.id, missionType: "identify_spies"
    }), /unlock on Day 61/i);
    assert.throws(() => E.startOrderMisinformationOperation(state, {
      countryId: country.id, partyId: party.id, claimValue: "The Demon Lord is weak"
    }), /unlock on Day 61/i);
    assert.equal(party.status, "active", "A rejected opening-period mission must not lock the party.");
  }

  const state = createState(61);
  const country = initializeCountry(state);
  const party = selectParty(state, country);
  const guild = state.world.intelligence.order.guilds[party.guildId];
  const beforeWallet = guildWalletValue(guild);

  const operation = E.startOrderCounterIntelligenceMission(state, {
    countryId: country.id,
    partyId: party.id,
    missionType: "identify_spies",
    durationDays: 3
  });

  assert.equal(operation.status, "active");
  assert.equal(operation.objective, "counter_intelligence");
  assert.equal(party.status, "counter_intel_mission");
  assert.ok(guildWalletValue(guild) < beforeWallet, "The guild, not the country treasury, funds the operation.");
  assert.equal(E.getCountryCounterIntelligenceProfile(state, country.id).activePartyCount, 1);

  completeOperation(state, operation);
  const dashboard = E.getCounterIntelligenceDashboard(state, country.id);
  assert.ok(dashboard.experience > 0);
  assert.equal(dashboard.missionsCompleted, 1);
  assert.equal(party.status, "active");
  assert.ok(state.world.intelligence.order.countries[country.id].reports.some(report => report.type === "counter_intelligence_mission"));
});

test("Demon Lords may run counter-intelligence from Day 1 and use AP, currency, rations, and a loyal Vassal", () => {
  const state = createState(1);
  const vassal = addVassal(state);
  const apBefore = state.player.ap;
  const goldBefore = state.inventory.gold;
  const rationsBefore = state.inventory.rations;

  const operation = E.startDemonLordCounterIntelligenceMission(state, {
    vassalId: vassal.id,
    missionType: "protect_intelligence",
    durationDays: 3
  });

  assert.equal(operation.status, "active");
  assert.equal(operation.objective, "counter_intelligence");
  assert.equal(state.player.ap, apBefore - operation.apPaid);
  assert.equal(state.inventory.gold, goldBefore - operation.zennyPaid);
  assert.equal(state.inventory.rations, rationsBefore - operation.rationsSpent);
  assert.equal(vassal.intelMissionId, operation.id);

  completeOperation(state, operation);
  assert.equal(state.world.intelligence.operations[operation.id].status, "returned");
  assert.ok(E.getCounterIntelligenceDashboard(state).experience > 0);
  assert.equal(vassal.intelMissionId, undefined);
});

test("human-disguise infiltration requires both canonical humanoid and weapon-capable anatomy flags", () => {
  const state = createState();
  setDemonLordKnowledge(state, "D");
  const country = initializeCountry(state);
  const equipment = {
    helmet: { kind: "armor", name: "Disguise Helmet", rank: "C", durability: 100 },
    weapon: { kind: "weapon", name: "Short Sword", rank: "C", durability: 100 }
  };
  const slime = addVassal(state, { id: "slime-vassal", race: "Slime", equipment });

  assert.equal(E.vassalCanPassAsHuman(slime), false);
  assert.throws(() => E.startDemonLordIntelOperation(state, {
    vassalId: slime.id,
    targetType: "country",
    targetId: country.id,
    method: "infiltration",
    disguiseAsHuman: true,
    durationDays: 2
  }), /requires a humanoid Vassal/i);

  const darkElf = addVassal(state, { id: "dark-elf-vassal", race: "Dark Elf", equipment });
  assert.equal(E.vassalCanPassAsHuman(darkElf), true, "Dark Elf is the existing universally available humanoid fallback.");
  const operation = E.startDemonLordIntelOperation(state, {
    vassalId: darkElf.id,
    targetType: "country",
    targetId: country.id,
    targetName: country.name,
    method: "infiltration",
    disguiseAsHuman: true,
    durationDays: 2
  });
  assert.equal(operation.status, "active");
  assert.equal(operation.disguiseAsHuman, true);
});

test("detection is one opposed roll with extreme agent/defender probability curves and Day-60 suppression", () => {
  const state = createState(60);
  const country = initializeCountry(state);
  const vassal = addVassal(state, { knowledge: "S", body: "S" });

  const suppressed = E.resolveCounterIntelligenceDetection(state, {
    attackerType: "demonLord",
    defenderType: "country",
    defenderId: country.id,
    agent: vassal,
    operation: { id: "early-spy", owner: "demonLord", method: "infiltration", disguiseAsHuman: true },
    random: () => 0.999999
  });
  assert.equal(suppressed.suppressed, true);
  assert.equal(suppressed.outcome, "Unknown");
  assert.equal(E.getCounterIntelligenceDashboard(state, country.id).exposures.length, 0);

  state.meta.day = 61;
  const strongAgent = E.resolveCounterIntelligenceDetection(state, {
    attackerType: "demonLord",
    defenderType: "country",
    defenderId: country.id,
    agent: vassal,
    operation: { id: "strong-spy", owner: "demonLord", method: "infiltration", disguiseAsHuman: true },
    random: () => 0
  });
  assert.ok(strongAgent.probabilities[0] > 0.9, "An overwhelmingly superior agent should almost always remain Unknown.");
  assert.equal(strongAgent.outcome, "Unknown");

  E.getCountryCounterIntelligenceProfile(state, country.id);
  const owner = state.world.intelligence.order.countries[country.id];
  const ci = owner.counterIntelligence;
  Object.assign(ci, { experience: 100, investigationBonus: 100, surveillanceBonus: 100, localSecurityBonus: 100 });
  const weakAgent = E.resolveCounterIntelligenceDetection(state, {
    attackerType: "demonLord",
    defenderType: "country",
    defenderId: country.id,
    agent: { ...vassal, statRanks: { Body: "F", Power: "F", Knowledge: "F" }, level: 1, equipment: {} },
    operation: { id: "weak-spy", owner: "demonLord", method: "scouting", disguiseQuality: 0, stealthCapability: 0, agentExperience: 0 },
    random: () => 0.999999
  });
  assert.ok(weakAgent.probabilities[4] > 0.85, "An overwhelmingly superior defense should almost always expose the network.");
  assert.equal(weakAgent.outcome, "Network Exposed");
  assert.equal(weakAgent.exposure.identified, true);
  assert.ok(!("exposureHistory" in ci), "No progressive exposure meter/history is stored.");
});

test("a country cannot turn a Demon Lord Vassal, but can attempt capture and interrogation", () => {
  const state = createState(61);
  const country = initializeCountry(state);
  selectParty(state, country);
  const vassal = addVassal(state, { id: "exposed-vassal", knowledge: "B", body: "S" });
  E.getCountryCounterIntelligenceProfile(state, country.id);
  Object.assign(state.world.intelligence.order.countries[country.id].counterIntelligence, {
    experience: 100, investigationBonus: 100, surveillanceBonus: 100, localSecurityBonus: 100
  });
  const detection = E.resolveCounterIntelligenceDetection(state, {
    attackerType: "demonLord",
    defenderType: "country",
    defenderId: country.id,
    agent: vassal,
    operation: { id: "network-exposed-vassal", owner: "demonLord", ownerFaction: "Chaos", method: "infiltration", disguiseAsHuman: true },
    random: () => 0.999999
  });
  assert.equal(detection.outcome, "Network Exposed");
  assert.throws(() => E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: detection.exposure.id, action: "turn", random: () => 0
  }), /can never turn a Demon Lord Vassal/i);

  const capture = E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: detection.exposure.id, action: "capture", random: () => 0
  });
  assert.equal(capture.success, true);
  assert.equal(vassal.status, "captured_by_country");

  const interrogation = E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: detection.exposure.id, action: "interrogate", random: () => 0
  });
  assert.ok(interrogation.intelligenceLevel >= 1);
  assert.ok(state.world.intelligence.order.countries[country.id].reports.some(report => report.type === "counter_intelligence_interrogation"));

  const release = E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: detection.exposure.id, action: "release"
  });
  assert.equal(release.success, true);
  assert.equal(vassal.status, "loyal");
});

test("Demon Lord misinformation requires an available Vassal and reaches the target country's existing report store", () => {
  const state = createState(1);
  const country = initializeCountry(state);
  const vassal = addVassal(state, { id: "misinformation-vassal" });

  const operation = E.startDemonLordMisinformationOperation(state, {
    vassalId: vassal.id,
    countryId: country.id,
    claimKey: "military_strength",
    claimDirection: "strength",
    claimValue: "The country believes the Demon Lord has a full army and large reserves.",
    durationDays: 2
  });
  assert.equal(operation.objective, "misinformation");
  assert.equal(vassal.intelMissionId, operation.id);

  completeOperation(state, operation);
  const completed = state.world.intelligence.operations[operation.id];
  const received = state.world.intelligence.order.countries[country.id].reports.find(report => report.id === completed.reportId);
  assert.ok(received);
  assert.equal(received.verified, false);
  assert.equal(received.misinformation, true);
  assert.equal(received.facts[0].falseClaim, true);
  assert.equal(received.facts[0].claimDirection, "strength");
  assert.equal(vassal.intelMissionId, undefined);
});

test("human misinformation unlocks on Day 61 and is funded by the party's guild", () => {
  const state = createState(61);
  const country = initializeCountry(state);
  const party = selectParty(state, country);
  const guild = state.world.intelligence.order.guilds[party.guildId];
  const beforeSilver = guild.silver;

  const operation = E.startOrderMisinformationOperation(state, {
    countryId: country.id,
    partyId: party.id,
    claimKey: "dungeon_defenses",
    claimDirection: "weakness",
    claimValue: "The northern entrance has no guards.",
    durationDays: 3
  });

  assert.equal(operation.objective, "misinformation");
  assert.equal(party.status, "misinformation_mission");
  assert.ok(guild.silver < beforeSilver);

  completeOperation(state, operation);
  const completed = state.world.intelligence.operations[operation.id];
  const report = state.world.intelligence.demonLord.reports.find(item => item.id === completed.reportId);
  assert.ok(report);
  assert.equal(report.misinformation, true);
  assert.equal(report.verified, false);
  assert.equal(party.status, "active");
});

test("interrogation is a Knowledge-based attempt and can fail without creating a report", () => {
  const state = createState(61);
  const country = initializeCountry(state);
  E.getCountryCounterIntelligenceProfile(state, country.id);
  const vassal = addVassal(state, { id: "interrogation-target", knowledge: "S", body: "F" });
  const defender = state.world.intelligence.order.countries[country.id].counterIntelligence;
  Object.assign(defender, { experience: 100, investigationBonus: 100, surveillanceBonus: 100, localSecurityBonus: 100 });
  const exposed = E.resolveCounterIntelligenceDetection(state, {
    attackerType: "demonLord", defenderType: "country", defenderId: country.id, agent: vassal,
    operation: { id: "interrogation-attempt", owner: "demonLord", ownerFaction: "Chaos", method: "infiltration" },
    random: () => 0.999999
  }).exposure;
  assert.ok(exposed);
  const failed = E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: exposed.id, action: "interrogate", random: () => 0.999999
  });
  assert.equal(failed.success, false);
  assert.equal(failed.intelligenceLevel, 0);
  assert.equal(exposed.interrogationReportId, undefined);
  const succeeded = E.resolveCounterIntelAgentAction(state, {
    defenderType: "country", defenderId: country.id, exposureId: exposed.id, action: "interrogate", random: () => 0
  });
  assert.equal(succeeded.success, true);
  assert.ok(succeeded.intelligenceLevel >= 1);
  assert.ok(exposed.interrogationReportId);
});

test("Vampiric Demon Lord has the strongest Knowledge racial adjustment without losing existing Body/Magic conditions", () => {
  const state = createState();
  state.player.raceChosen = true;
  state.player.race = "vampiric";
  state.player.currentLightLevel = 4;
  state.player.stats = { ...state.player.stats, Knowledge: "E", Body: "E", Magic: "E" };

  assert.equal(E.effectiveDemonLordStatRank(state.player, "Knowledge"), "C");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Body"), "D");
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Magic"), "D");

  state.player.race = "elf";
  assert.equal(E.effectiveDemonLordStatRank(state.player, "Knowledge"), "D",
    "The Vampiric +2 Knowledge adjustment remains stronger than the Elf +1 racial Knowledge bonus.");
});
