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
      classId: "debug-test-" + rank,
      className: "Debug Test " + rank,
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
const devSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");
const worldSource = fs.readFileSync(require.resolve("../index.html"), "utf8");

function createState() {
  return E.createInitialState({
    id: "dungeon-debug-test",
    country: "Debug Test Country",
    countryId: "debug-test-country",
    lat: 0,
    lng: 0
  });
}

function initializeCountries(state) {
  E.initializeAdventurerWorld(state, [
    {
      id: "debug-country-one",
      name: "Debug Country One",
      origin: "Northern March",
      factionAlignment: "order",
      startingAdventurerPopulation: 4000,
      territoryCount: 12,
      capitalName: "Firsthold"
    },
    {
      id: "debug-country-two",
      name: "Debug Country Two",
      origin: "Southern Reach",
      factionAlignment: "neutral",
      startingAdventurerPopulation: 4000,
      territoryCount: 9,
      capitalName: "Secondhold"
    }
  ]);
  return state.world.order.namedAdventurers;
}

test("Dungeon TEST menu renders and wires all five development controls", () => {
  for (const id of [
    "debugLevel10",
    "debugLevel1",
    "debugRevealIntel",
    "debugWipeIntel",
    "debugInfiniteAP"
  ]) {
    assert.match(devSource, new RegExp('id="' + id + '"'));
  }
  assert.match(devSource, /id="debugNamedVeterancy"/);
  assert.match(devSource, /on\('debugNamedVeterancy',[\s\S]*?debugSetAllNamedCharactersMaxVeterancy\(state\)/);
  assert.match(devSource, /Ultimate Skills \(/);
  assert.match(devSource, /on\('debugLevel10',[\s\S]*?debugSetPlayerLevel\(state,10\)/);
  assert.match(devSource, /on\('debugLevel1',[\s\S]*?debugSetPlayerLevel\(state,1\)/);
  assert.match(devSource, /on\('debugRevealIntel',[\s\S]*?dungeon-debug-reveal-world-intel-request/);
  assert.match(devSource, /on\('debugWipeIntel',[\s\S]*?debugWipePlayerIntel\(state\)/);
  assert.match(devSource, /on\('debugInfiniteAP',[\s\S]*?debugSetInfiniteAP\(state,next\)/);
  assert.match(worldSource, /dungeon-debug-reveal-world-intel-request/);
  assert.match(worldSource, /loadDemonLordCohort\(databaseId,index,cohortId\)/);
  assert.match(worldSource, /debugRevealAllWorldIntel\(engineState,summaries\)/);
});

test("TEST level controls set exactly level 10 or level 1 without granting level-up rewards", () => {
  const state = createState();
  const original = {
    sp: state.player.sp,
    apMax: state.player.apMax,
    dpCapacity: state.player.dpCapacity,
    kills: JSON.stringify(state.player.kills),
    territoryCount: state.player.territoryCount
  };

  state.player.xp = 999999;
  const levelTen = E.debugSetPlayerLevel(state, 10);
  assert.equal(levelTen.level, 10);
  assert.equal(state.player.level, 10);
  assert.equal(state.player.xp, 0);
  assert.equal(state.player.xpNext, E.xpThresholdForLevel(11, "demonLord"));
  assert.equal(state.player.sp, original.sp);
  assert.equal(state.player.apMax, original.apMax);
  assert.equal(state.player.dpCapacity, original.dpCapacity);
  assert.equal(JSON.stringify(state.player.kills), original.kills);
  assert.equal(state.player.territoryCount, original.territoryCount);

  state.player.xp = 12345;
  const levelOne = E.debugSetPlayerLevel(state, 1);
  assert.equal(levelOne.level, 1);
  assert.equal(state.player.level, 1);
  assert.equal(state.player.xp, 0);
  assert.equal(state.player.xpNext, E.xpThresholdForLevel(2, "demonLord"));
  assert.equal(state.player.sp, original.sp);
  assert.equal(state.player.apMax, original.apMax);
  assert.equal(state.player.dpCapacity, original.dpCapacity);
});

test("Infinite AP toggle grants one million AP and OFF restores the current normal AP maximum", () => {
  const state = createState();
  state.player.apMax = 725;
  state.player.ap = 14;

  const enabled = E.debugSetInfiniteAP(state, true);
  assert.equal(enabled.enabled, true);
  assert.equal(state.player.ap, 1000000);
  assert.equal(state.player.apMax, 725);

  E.spendAP(state, 250);
  assert.equal(state.player.ap, 999750);

  const disabled = E.debugSetInfiniteAP(state, false);
  assert.equal(disabled.enabled, false);
  assert.equal(state.player.ap, 725);
  assert.equal(state.player.apMax, 725);
});

test("Reveal All World Intel creates complete player dossiers for countries, rulers, parties, members and rival Lords", () => {
  const state = createState();
  const registry = initializeCountries(state);
  const firstCountry = registry.countries["debug-country-one"];
  const firstParty = registry.parties[firstCountry.partyIds[0]];
  assert.ok(firstCountry.governmentHeadId);
  assert.ok(firstParty);
  assert.ok(firstParty.memberIds.length > 0);

  const root = E.ensureIntelligenceSystems(state);
  root.order.countries["debug-country-one"] = {
    countryId: "debug-country-one",
    reports: [{ id: "order-report-kept", title: "ORDER intelligence" }],
    dossiers: { countries: { preserved: { id: "preserved" } } }
  };
  const rivalRecords = [
    {
      id: "rival-debug-one",
      name: "Rival Debug One",
      facts: [
        { key: "demon_lord_race", value: "Dragon" },
        { key: "demon_lord_level", value: "27" },
        { key: "demon_lord_territories", value: "4" }
      ]
    },
    {
      id: "rival-debug-two",
      name: "Rival Debug Two",
      facts: [{ key: "demon_lord_race", value: "Slime" }]
    }
  ];

  const result = E.debugRevealAllWorldIntel(state, rivalRecords);
  assert.equal(result.countryCount, 2);
  assert.equal(result.partyCount, Object.keys(registry.parties).length);
  assert.equal(result.rivalDemonLordCount, 2);

  const playerDossiers = state.world.intelligence.demonLord.dossiers;
  assert.equal(playerDossiers.countries["debug-country-one"].level, 5);
  assert.equal(playerDossiers.countries["debug-country-one"].confidence, 100);
  assert.ok(playerDossiers.countries["debug-country-one"].facts.some(fact => fact.key === "government_head"));
  assert.equal(playerDossiers.parties[firstParty.id].level, 5);
  assert.ok(playerDossiers.parties[firstParty.id].facts.some(fact => fact.key.startsWith("member_")));
  assert.equal(playerDossiers.demonLords["rival-debug-one"].level, 5);
  assert.ok(playerDossiers.demonLords["rival-debug-one"].facts.some(fact => fact.key === "demon_lord_race"));

  assert.equal(state.world.intelligence.order.countries["debug-country-one"].reports[0].id, "order-report-kept");
  assert.equal(state.world.intelligence.order.countries["debug-country-one"].dossiers.countries.preserved.id, "preserved");
  const dashboard = E.getIntelligenceDashboard(state);
  assert.equal(dashboard.dossierCounts.countries, 2);
  assert.equal(dashboard.dossierCounts.parties, result.partyCount);
  assert.equal(dashboard.dossierCounts.demonLords, 2);
});

test("Wipe Player Intel removes acquired player records but preserves ORDER intelligence, active operations and learned Knowledge", () => {
  const state = createState();
  initializeCountries(state);
  const root = E.ensureIntelligenceSystems(state);
  root.demonLord.reports.push({ id: "player-report" });
  root.demonLord.dossiers.countries["player-country"] = {
    id: "player-country", level: 5, confidence: 100, facts: [{ key: "identity", value: "Known" }]
  };
  root.demonLord.dossiers.demonLords["player-lord"] = {
    id: "player-lord", level: 5, confidence: 100, facts: [{ key: "identity", value: "Known" }]
  };
  root.demonLord.codex.lore.push({ id: "learned-lore" });
  root.demonLord.codex.mechanics.push({ id: "learned-mechanic" });
  root.demonLord.codex.bestiary.push({ id: "known-creature" });
  root.order.countries["debug-country-one"] = {
    countryId: "debug-country-one",
    reports: [{ id: "order-report" }],
    dossiers: { countries: { "order-target": { id: "order-target" } } }
  };
  root.operations["active-operation"] = { id: "active-operation", status: "active" };
  root.hiddenSignals.push({
    id: "signal",
    discoveredByOwners: { demonLord: { turn: 4 }, "country:debug-country-one": { turn: 3 } }
  });
  root.market = { deliveryLedger: { "player|old-copy": "1", "country:debug-country-one|copy": "2" } };

  const removed = E.debugWipePlayerIntel(state);
  assert.equal(removed.reports, 1);
  assert.equal(removed.dossiers, 2);
  assert.equal(removed.bestiary, 1);
  assert.deepEqual(state.world.intelligence.demonLord.reports, []);
  assert.deepEqual(state.world.intelligence.demonLord.dossiers.countries, {});
  assert.deepEqual(state.world.intelligence.demonLord.dossiers.demonLords, {});
  assert.deepEqual(state.world.intelligence.demonLord.codex.bestiary, []);
  assert.deepEqual(state.world.intelligence.demonLord.codex.lore, [{ id: "learned-lore" }]);
  assert.deepEqual(state.world.intelligence.demonLord.codex.mechanics, [{ id: "learned-mechanic" }]);
  assert.equal(state.world.intelligence.operations["active-operation"].status, "active");
  assert.equal(state.world.intelligence.order.countries["debug-country-one"].reports[0].id, "order-report");
  assert.equal(state.world.intelligence.order.countries["debug-country-one"].dossiers.countries["order-target"].id, "order-target");
  assert.equal(state.world.intelligence.hiddenSignals[0].discoveredByOwners.demonLord, undefined);
  assert.ok(state.world.intelligence.hiddenSignals[0].discoveredByOwners["country:debug-country-one"]);
  assert.equal(state.world.intelligence.market.deliveryLedger["player|old-copy"], undefined);
  assert.equal(state.world.intelligence.market.deliveryLedger["country:debug-country-one|copy"], "2");
});


test("Units screen exposes player-only unit training and wires start/stop actions", () => {
  assert.match(devSource, /function unitTrainingPanel\(/);
  assert.match(devSource, /data-unit-training-start/);
  assert.match(devSource, /data-unit-training-stop/);
  assert.match(devSource, /E\.assignUnitTraining\(state/);
  assert.match(devSource, /E\.stopUnitTraining\(state/);
  assert.match(devSource, /getPlayerUnitTrainingPairs\(state\)/);
  assert.match(devSource, /getPlayerUnitTrainingMemberIds\(state\)/);
  assert.match(devSource, /2 XP per member\/day/);
  assert.match(devSource, /5% max HP strain per member\/day/);
  assert.match(devSource, /15 AP per pair\/day/);
  assert.match(worldSource, /getPlayerUnitTrainingMemberIds\?\.\(source\)/);
  assert.match(worldSource, /deployedMemberIds:\[\.\.\.new Set\(getPlayerDeployedExpeditions\(\)/);
});


test("player expedition dispatch and recall immediately refresh training availability in the embedded Units screen", () => {
  assert.match(worldSource, /function dispatchSelectedExpedition\(\)[\s\S]*?syncWorldRaidStateToDungeon\(\)/);
  assert.match(worldSource, /function recallPlayerExpedition\(\)[\s\S]*?syncWorldRaidStateToDungeon\(\)/);
  assert.match(worldSource, /payload\.playerDeployedMemberIds=\[\.\.\.new Set\(getPlayerDeployedExpeditions\(\)/);
});
