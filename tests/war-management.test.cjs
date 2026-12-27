const test = require("node:test");
const assert = require("node:assert/strict");
const War = require("../war-management.js");
const Expeditions = require("../world-expeditions.js");
const Simulation = require("../demon-lord-simulation.js");

const map = [
  { id: "A", neighbors: ["B"], terrain: "plains" },
  { id: "B", neighbors: ["A", "C"], terrain: "plains" },
  { id: "C", neighbors: ["B"], terrain: "plains" }
];

function divineWar(world = {}, turn = 1, targetType = "demon_lord") {
  return War.declareDemonLordWar(world, {
    turn,
    declaringLord: { id: "dl-a", level: 10 },
    targetType,
    target: { id: targetType === "demon_lord" ? "dl-b" : "country-b" }
  });
}

test("divine war requires level 10 and records a single grace turn", () => {
  const world = {};
  assert.throws(() => War.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-a", level: 9 },
    targetType: "demon_lord", target: { id: "dl-b" }
  }), /level 10/);
  const war = divineWar(world);
  assert.equal(war.kind, "divine_demon_lord");
  assert.equal(war.graceUntilTurn, 1);
  assert.equal(war.startsAttackTurn, 2);
  assert.equal(war.endsTurn, 90);
  assert.equal(War.isWarOpponent(world, war.id,
    { type: "demon_lord", id: "dl-a" }, { type: "demon_lord", id: "dl-b" }, 1), false);
  assert.equal(War.isWarOpponent(world, war.id,
    { type: "demon_lord", id: "dl-a" }, { type: "demon_lord", id: "dl-b" }, 2), true);
});

test("Demon Lord divine war protects both Demon Lords from outsiders", () => {
  const world = {}, war = divineWar(world);
  assert.equal(War.isProtectedFromOutside(world, { type: "demon_lord", id: "dl-a" }, 3), true);
  assert.equal(War.isProtectedFromOutside(world, { type: "demon_lord", id: "dl-b" }, 3), true);
  assert.equal(War.canAttack(world, {
    turn: 3, attacker: { type: "human_country", id: "country-x" },
    target: { type: "demon_lord", id: "dl-b" }
  }), false);
  assert.equal(War.canAttack(world, {
    turn: 3, warId: war.id, attacker: { type: "demon_lord", id: "dl-a" },
    target: { type: "demon_lord", id: "dl-b" }
  }), true);
});

test("Demon Lord vs human divine war protects only the declaring Demon Lord", () => {
  const world = {}, war = divineWar(world, 1, "human_country");
  assert.equal(war.kind, "divine_human_country");
  assert.equal(War.isProtectedFromOutside(world, { type: "demon_lord", id: "dl-a" }, 3), true);
  assert.equal(War.isProtectedFromOutside(world, { type: "human_country", id: "country-b" }, 3), false);
  assert.equal(War.canAttack(world, {
    turn: 3, attacker: { type: "demon_lord", id: "dl-x" },
    target: { type: "human_country", id: "country-b" }
  }), true);
});

test("divine AP lock starts after grace, lasts through turn 90, and declaration cooldown follows settlement", () => {
  const world = {}, lord = { id: "dl-a", level: 10 };
  const war = War.declareDemonLordWar(world, {
    turn: 1, declaringLord: lord, targetType: "demon_lord", target: { id: "dl-b" }
  });
  assert.equal(War.canRegenerateAP(world, "dl-a", 1), true);
  assert.equal(War.canRegenerateAP(world, "dl-a", 2), false);
  assert.equal(War.canRegenerateAP(world, "dl-a", 90), false);
  assert.equal(War.canRegenerateAP(world, "dl-a", 91), true);
  const settled = War.settleWar(world, War.getWar(world, war.id), 90, { declaringLord: lord });
  assert.equal(settled.status, "settled");
  assert.equal(lord.divineWarCooldownUntilTurn, 180);
  assert.throws(() => War.declareDemonLordWar(world, {
    turn: 150, declaringLord: lord, targetType: "demon_lord", target: { id: "dl-c" }
  }), /cooldown/);
  assert.doesNotThrow(() => War.declareDemonLordWar(world, {
    turn: 181, declaringLord: lord, targetType: "demon_lord", target: { id: "dl-c" }
  }));
});

test("divine wars settle immediately when either Demon Lord is eliminated", () => {
  const world = {}, war = divineWar(world, 1, "demon_lord");
  const result = War.processTurn(world, 3, {
    getLord: id => id === "dl-a"
      ? { id, status: "active", territoryCount: 1, territoryIds: ["A"] }
      : { id, status: "dead", territoryCount: 0, territoryIds: [] }
  });
  assert.equal(result.settled.length, 1);
  assert.equal(result.settled[0].status, "settled");
  assert.equal(result.settled[0].result, "defender_eliminated");
  assert.equal(War.isBilateralTruced(world, { id: "dl-a" }, { id: "dl-b" }, 4), false);
});

test("surviving Demon Lords receive a bilateral truce after their divine war", () => {
  const world = {}, war = divineWar(world);
  War.settleWar(world, War.getWar(world, war.id), 90, { attackerAlive: true, defenderAlive: true });
  assert.equal(War.isBilateralTruced(world,
    { id: "dl-a" }, { id: "dl-b" }, 91), true);
  assert.equal(War.isBilateralTruced(world,
    { id: "dl-a" }, { id: "dl-c" }, 91), false);
});

test("two different Demon Lords can independently declare war on the same human country", () => {
  const world = {};
  const a = War.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-a", level: 10 },
    targetType: "human_country", target: { id: "country-b" }
  });
  const b = War.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-c", level: 10 },
    targetType: "human_country", target: { id: "country-b" }
  });
  assert.notEqual(a.id, b.id);
  assert.equal(Object.values(world.wars.records).filter(item => item.status === "active").length, 2);
});

test("human-human wars require ninety days before mutually accepted white peace", () => {
  const world = {};
  const war = War.declareHumanWar(world, {
    turn: 1, kind: "human_human", attackingCountry: { id: "country-a" },
    defendingTarget: { id: "country-b" }
  });
  assert.throws(() => War.offerWhitePeace(world, war.id, "attacker",
    { borderSettlement: "restore_original" }, 270), /ninety days/);
  const offer = War.offerWhitePeace(world, war.id, "attacker", {
    borderSettlement: "restore_original", gold: 100, intelligence: 10, partyIds: ["party-1"]
  }, 271);
  assert.equal(offer.status, "pending");
  const registry = {
    countries: {
      "country-a": { id: "country-a", gold: 500, intelligence: 30, partyIds: ["party-1"], adventurerIds: ["member-1"], currentPopulation: 100, activePopulation: 1, activeAdventurerCount: 1 },
      "country-b": { id: "country-b", gold: 100, intelligence: 10, partyIds: [], adventurerIds: [], currentPopulation: 100, activePopulation: 0, activeAdventurerCount: 0 }
    },
    parties: { "party-1": { id: "party-1", countryId: "country-a", status: "active", memberIds: ["member-1"] } },
    adventurers: { "member-1": { id: "member-1", countryId: "country-a", country: "A", partyId: "party-1", status: "active" } },
    governmentHeads: {}
  };
  const settled = War.respondWhitePeace(world, war.id, offer.id, "defender", true, 271, { registry });
  assert.equal(settled.result, "white_peace");
  assert.equal(registry.countries["country-a"].gold, 400);
  assert.equal(registry.countries["country-b"].gold, 200);
  assert.equal(registry.countries["country-a"].intelligence, 20);
  assert.equal(registry.countries["country-b"].intelligence, 20);
  assert.deepEqual(registry.countries["country-a"].partyIds, []);
  assert.deepEqual(registry.countries["country-b"].partyIds, ["party-1"]);
  assert.equal(registry.parties["party-1"].countryId, "country-b");
  assert.equal(registry.adventurers["member-1"].countryId, "country-b");
});

test("human-human wars become peace-eligible after ninety days but do not auto-settle", () => {
  const world = {};
  const war = War.declareHumanWar(world, {
    turn: 1, kind: "human_human", attackingCountry: { id: "country-a" },
    defendingTarget: { id: "country-b" }
  });
  const result = War.resolveHumanHumanWar(world, war.id, {
    attackerStrength: 100, defenderStrength: 100,
    attackerLosses: 10, defenderLosses: 10
  }, 271);
  assert.equal(result.status, "active");
  assert.equal(result.result, null);
  assert.equal(result.peaceEligible, true);
  assert.equal(War.getWar(world, war.id, 271).status, "active");
});

test("failed peace concessions leave the offer pending and do not partially transfer resources", () => {
  const world = {};
  const war = War.declareHumanWar(world, {
    turn: 1, kind: "human_human", attackingCountry: { id: "country-a" },
    defendingTarget: { id: "country-b" }
  });
  const offer = War.offerWhitePeace(world, war.id, "attacker", {
    borderSettlement: "restore_original", gold: 100, intelligence: 5, partyIds: ["party-1"]
  }, 271);
  const registry = {
    countries: {
      "country-a": { id: "country-a", gold: 250, intelligence: 20 },
      "country-b": { id: "country-b", gold: 50, intelligence: 5 }
    },
    parties: { "party-1": { id: "party-1", countryId: "country-a", status: "active", worldRaidOperationId: "pending", memberIds: [] } },
    adventurers: {}, governmentHeads: {}
  };
  assert.throws(() => War.respondWhitePeace(world, war.id, offer.id, "defender", true, 271, { registry }), /mission party cannot be transferred/);
  assert.equal(registry.countries["country-a"].gold, 250);
  assert.equal(registry.countries["country-a"].intelligence, 20);
  assert.equal(War.getWar(world, war.id, 271).status, "active");
  assert.equal(War.getWar(world, war.id, 271).offers[0].status, "pending");
});

test("country casualties reduce population, reserve and world totals without going negative", () => {
  const country = { currentPopulation: 100, reservePopulation: 60, populationLost: 0 };
  const registry = { totalPopulation: 100, totalReserves: 60 };
  assert.deepEqual(War.recordPopulationCasualties(country, 35, registry), {
    requested: 35, applied: 35, reserveLost: 35, remainingPopulation: 65
  });
  assert.equal(registry.totalPopulation, 65);
  assert.equal(registry.totalReserves, 25);
  assert.equal(War.recordPopulationCasualties(country, 1000, registry).applied, 65);
  assert.equal(country.currentPopulation, 0);
  assert.equal(country.reservePopulation, 0);
  assert.equal(country.populationLost, 100);
  assert.equal(registry.totalPopulation, 0);
  assert.equal(registry.totalReserves, 0);
});

test("territory grouping unlocks at level five, requires a stationed Vassal, and applies halved AP", () => {
  const lord = {
    id: "dl-a", level: 5, territoryIds: ["A", "B", "C"],
    vassals: [
      { id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" },
      { id: "v1", status: "loyal", hp: 100, maxHp: 100 }
    ],
    armies: { stacks: [] }
  };
  assert.throws(() => War.createTerritoryGroup({ ...lord, level: 4 }, ["B"], { vassalId: "v1" }), /level 5/);
  const group = War.createTerritoryGroup(lord, ["B", "C"], { id: "east", vassalId: "v1", day: 1 });
  assert.deepEqual(group.territoryIds, ["B", "C"]);
  assert.deepEqual(lord.territoryGroups[0].territoryIds, ["A"]);
  assert.equal(War.territoryGroupAPMultiplier(lord), 0.5);
  assert.equal(Simulation.getMaximumAP(5, 3, 2), 350);
  assert.equal(Simulation.getMaximumAP(5, 3, 3), 175);
});

test("an unsupervised group collapses after seven days and destroys its stationed troops", () => {
  const lord = {
    id: "dl-a", level: 5, territoryIds: ["A", "B"],
    vassals: [
      { id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" },
      { id: "v1", status: "loyal", hp: 100, maxHp: 100 }
    ],
    armies: { stacks: [{ id: "troop-1", territoryGroupId: "east" }] }
  };
  War.createTerritoryGroup(lord, ["B"], { id: "east", vassalId: "v1", day: 1 });
  lord.vassals.find(vassal => vassal.id === "v1").status = "dead";
  assert.deepEqual(War.processTerritoryGroups(lord, 2).collapsed, []);
  assert.deepEqual(War.processTerritoryGroups(lord, 8).collapsed, []);
  const result = War.processTerritoryGroups(lord, 9);
  assert.equal(result.collapsed.length, 1);
  assert.deepEqual(lord.territoryGroups.map(group => group.id), ["main"]);
  assert.equal(lord.armies.stacks.length, 0);
  assert.equal(War.territoryGroupAPMultiplier(lord), 1);
});

test("direct Demon Lord kill defaults to absorption unless divided retention is explicitly valid", () => {
  const world = { countries: { territoryCountry: { B: "old-country" } }, owners: { B: "chaos" } };
  const defeated = { id: "dl-b", territoryIds: ["B"], territoryCount: 1, armies: { stacks: [{ id: "old" }] } };
  const victor = { id: "dl-a", level: 4, territoryIds: ["A"], territoryCount: 1, armies: { stacks: [] } };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, victoriousDemonLord: victor, reason: "direct_kill",
    killerType: "demon_lord_or_vassal", unitsByTerritory: { B: [{ id: "survivor", territoryId: "B" }] }
  });
  assert.deepEqual(result.transferredTerritories, ["B"]);
  assert.equal(result.inheritedUnits.length, 0);
  assert.equal(result.deletedUnits.length, 1);
  assert.deepEqual(victor.territoryIds, ["A", "B"]);
  assert.equal(world.countries.territoryCountry.B, "dl-a");
  assert.equal(world.owners.B, "chaos");
  assert.equal(defeated.status, "dead");
});

test("divided direct-kill retention is atomic when the only Vassal would abandon the main group", () => {
  const victor = {
    id: "dl-a", level: 5, territoryIds: ["A"], territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["A"], vassalIds: ["v-main"] }],
    vassals: [{ id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" }],
    armies: { stacks: [] }
  };
  const before = JSON.stringify(victor);
  assert.equal(War.canRetainDividedTerritories(victor, ["B"], { vassalId: "v-main" }), false);
  assert.equal(JSON.stringify(victor), before);
  const defeated = { id: "dl-b", territoryIds: ["B"], territoryCount: 1, armies: { stacks: [] } };
  const result = War.resolveDemonLordDefeat({}, {
    defeatedLord: defeated, victoriousDemonLord: victor, reason: "direct_kill",
    killerType: "demon_lord_or_vassal", territoryChoice: "divided", vassalId: "v-main",
    unitsByTerritory: { B: [{ id: "survivor" }] }
  });
  assert.equal(result.inheritedUnits.length, 0);
  assert.equal(result.deletedUnits.length, 1);
});

test("explicit valid divided direct-kill retention creates a staffed group and preserves its garrison", () => {
  const world = { countries: { territoryCountry: { B: "old-country" } }, owners: { B: "chaos" } };
  const victor = {
    id: "dl-a", level: 5, countryId: "victor-country",
    territoryIds: ["A"], territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["A"], vassalIds: ["v-main"] }],
    vassals: [
      { id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" },
      { id: "v-east", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" }
    ],
    armies: { stacks: [] }
  };
  const defeated = {
    id: "dl-b", territoryIds: ["B"], territoryCount: 1,
    armies: { stacks: [{ id: "old" }] }
  };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, victoriousDemonLord: victor,
    reason: "direct_kill", killerType: "demon_lord_or_vassal",
    territoryChoice: "divided", vassalId: "v-east",
    unitsByTerritory: { B: [{ id: "survivor", territoryId: "B", hp: 40, count: 1 }] }
  });
  assert.deepEqual(victor.territoryIds.sort(), ["A", "B"]);
  assert.equal(victor.territoryCount, 2);
  assert.deepEqual(victor.territoryGroups.map(group => ({
    id: group.id, territories: group.territoryIds
  })), [
    { id: "main", territories: ["A"] },
    { id: "conquered-2", territories: ["B"] }
  ]);
  assert.equal(victor.vassals.find(vassal => vassal.id === "v-east").stationTerritoryId, "B");
  assert.equal(victor.armies.stacks.length, 1);
  assert.equal(victor.armies.stacks[0].id, "survivor");
  assert.equal(victor.armies.stacks[0].territoryGroupId, "conquered-2");
  assert.equal(result.inheritedUnits[0].territoryGroupId, "conquered-2");
  assert.equal(world.countries.territoryCountry.B, "victor-country");
  assert.equal(world.territoryDemonLordOwners.B, "dl-a");
  assert.equal(result.deletedUnits.length, 0);
});

test("destroying every Demon Lord core transfers territory but wipes every remaining unit", () => {
  const world = {};
  const defeated = { id: "dl-b", territoryIds: ["B", "C"], territoryCount: 2, armies: { stacks: [] } };
  const victor = { id: "dl-a", territoryIds: ["A"], armies: { stacks: [] } };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, victoriousDemonLord: victor, reason: "all_cores_destroyed",
    killerType: "demon_lord_or_vassal",
    unitsByTerritory: { B: [{ id: "unit-b" }], C: [{ id: "unit-c" }] }
  });
  assert.deepEqual(victor.territoryIds, ["A", "B", "C"]);
  assert.equal(result.inheritedUnits.length, 0);
  assert.equal(result.deletedUnits.length, 2);
  assert.equal(defeated.armies.stacks.length, 0);
});

test("human destruction of the last core releases every territory as neutral to its country", () => {
  const world = { countries: { territoryCountry: { B: "old-country", C: "old-country" } }, owners: { B: "chaos", C: "chaos" } };
  const defeated = { id: "dl-b", territoryIds: ["B", "C"], territoryCount: 2, armies: { stacks: [] } };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, reason: "human_last_core", killerType: "human_party",
    liberatingCountryId: "order-country",
    unitsByTerritory: { B: [{ id: "unit-b" }], C: [{ id: "unit-c" }] }
  });
  assert.equal(result.deletedUnits.length, 2);
  assert.equal(world.countries.territoryCountry.B, "order-country");
  assert.equal(world.countries.territoryCountry.C, "order-country");
  assert.equal(world.owners.B, "neutral");
  assert.equal(world.owners.C, "neutral");
});


test("the main territory group must be overseen and its absence collapses every satellite group", () => {
  const lord = {
    id: "dl-a", level: 5, territoryIds: ["A", "B", "C"],
    vassals: [
      { id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" },
      { id: "v-east", status: "loyal", hp: 100, maxHp: 100 }
    ],
    armies: { stacks: [{ id: "east-troop", territoryGroupId: "east" }] }
  };
  const group = War.createTerritoryGroup(lord, ["B", "C"], { id: "east", vassalId: "v-east", day: 1 });
  assert.ok(group);
  lord.vassals.find(vassal => vassal.id === "v-main").status = "dead";
  assert.deepEqual(War.processTerritoryGroups(lord, 2).collapsed, []);
  assert.deepEqual(War.processTerritoryGroups(lord, 8).collapsed, []);
  const result = War.processTerritoryGroups(lord, 9);
  assert.equal(result.collapsed.length, 1);
  assert.equal(result.collapsed[0].reason, "main_group_unstaffed");
  assert.deepEqual(lord.territoryGroups.map(item => item.id), ["main"]);
  assert.deepEqual(lord.territoryGroups[0].territoryIds.sort(), ["A", "B", "C"]);
  assert.equal(lord.armies.stacks.length, 0);
});

test("a divided direct Demon Lord kill inherits each survivor exactly once", () => {
  const world = {};
  const defeated = {
    id: "dl-b", territoryIds: ["B"], territoryCount: 1,
    armies: { stacks: [{ id: "old-survivor" }] }
  };
  const victor = {
    id: "dl-a", level: 5, territoryIds: ["A"], territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["A"], vassalIds: ["v-main"] }],
    vassals: [
      { id: "v-main", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A" },
      { id: "v-new", status: "loyal", hp: 100, maxHp: 100 }
    ],
    armies: { stacks: [] }
  };
  const survivor = { id: "survivor", territoryId: "B" };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, victoriousDemonLord: victor, reason: "direct_kill",
    killerType: "demon_lord_or_vassal", territoryChoice: "divided", groupId: "annex",
    vassalId: "v-new", unitsByTerritory: { B: [survivor] }
  });
  assert.equal(result.inheritedUnits.length, 1);
  assert.equal(victor.armies.stacks.filter(unit => unit.id === "survivor").length, 1);
  assert.equal(victor.territoryGroups.find(group => group.id === "annex").territoryIds[0], "B");
});

test("absorbing after a direct Demon Lord kill deletes surviving units rather than inheriting them", () => {
  const world = {};
  const defeated = { id: "dl-b", territoryIds: ["B"], territoryCount: 1, armies: { stacks: [] } };
  const victor = { id: "dl-a", level: 5, territoryIds: ["A"], territoryCount: 1,
    territoryGroups: [{ id: "main", territoryIds: ["A"], vassalIds: [] }], armies: { stacks: [] } };
  const result = War.resolveDemonLordDefeat(world, {
    defeatedLord: defeated, victoriousDemonLord: victor, reason: "direct_kill",
    killerType: "demon_lord_or_vassal", territoryChoice: "absorb",
    unitsByTerritory: { B: [{ id: "absorbed-survivor" }] }
  });
  assert.equal(result.inheritedUnits.length, 0);
  assert.equal(result.deletedUnits.length, 1);
  assert.equal(victor.armies.stacks.length, 0);
});

test("urban assault destroys settlement population only after attacker victory and an explicit casualty rate", () => {
  const world = { countries: { territoryCountry: { T: "c1" }, countries: [{ id: "c1", territoryIds: ["T"] }] }, owners: { T: "neutral" } };
  const country = { id: "c1", currentPopulation: 1000 };
  const site = { id: "city", tileId: "T", feature: "city", population: 200, resourceImpact: 100, xpZone: true };
  assert.equal(War.resolveUrbanAssault(world, { site, ownerCountry: country, attackerWon: false, choice: "destroy", casualtyFraction: 0.5 }).populationCasualties, 0);
  assert.throws(() => War.resolveUrbanAssault(world, { site, ownerCountry: country, attackerWon: true, choice: "destroy" }), /casualty fraction/);
  const result = War.resolveUrbanAssault(world, { site, ownerCountry: country, attackerWon: true, choice: "destroy", casualtyFraction: 0.25 });
  assert.equal(result.populationCasualties, 50);
  assert.equal(country.currentPopulation, 950);
  assert.equal(site.population, 150);
  assert.equal(site.destroyed, true);
});

test("successful urban occupation and leaving apply battle casualties exactly once", () => {
  const world = {};
  const countryA = { id: "c1", currentPopulation: 1000, reservePopulation: 500 };
  const occupySite = { id: "town-1", tileId: "T1", feature: "town", population: 100 };
  const occupy = War.resolveUrbanAssault(world, {
    site: occupySite, ownerCountry: countryA, attackerWon: true, choice: "occupy",
    battlePopulationCasualties: 7
  });
  assert.equal(occupy.populationCasualties, 7);
  assert.equal(occupySite.population, 93);
  assert.equal(countryA.currentPopulation, 993);

  const countryB = { id: "c2", currentPopulation: 1000 };
  const leaveSite = { id: "town-2", tileId: "T2", feature: "town", population: 100 };
  const leave = War.resolveUrbanAssault(world, {
    site: leaveSite, ownerCountry: countryB, attackerWon: true, choice: "leave",
    battlePopulationCasualties: 5
  });
  assert.equal(leave.status, "won_left");
  assert.equal(leave.populationCasualties, 5);
  assert.equal(leaveSite.population, 95);
  assert.equal(countryB.currentPopulation, 995);
});

test("urban destruction applies battle garrison losses before the additional destruction fraction", () => {
  const world = {};
  const country = { id: "urban-country", currentPopulation: 1000, reservePopulation: 100 };
  const site = { id: "urban-city", tileId: "CITY-1", feature: "city", population: 100 };
  const result = War.resolveUrbanAssault(world, {
    site, ownerCountry: country, attackerWon: true, choice: "destroy", claimTerritory: false,
    battlePopulationCasualties: 10, casualtyFraction: 0.25
  });
  assert.equal(result.populationCasualties, 33);
  assert.equal(result.remainingPopulation, 67);
  assert.equal(site.population, 67);
  assert.equal(country.currentPopulation, 967);
  assert.equal(country.reservePopulation, 67);
});

test("urban occupation changes country sovereignty but preserves the tile alignment", () => {
  const world = { countries: { territoryCountry: { T: "c1" }, countries: [
    { id: "c1", territoryIds: ["T"] }, { id: "c2", territoryIds: [] }
  ] }, owners: { T: "order" } };
  const country = { id: "c2", currentPopulation: 1000 };
  const site = { id: "castle", tileId: "T", feature: "castle", population: 50 };
  const result = War.resolveUrbanAssault(world, { site, ownerCountry: country, attackerWon: true, choice: "occupy" });
  assert.equal(result.status, "occupied");
  assert.equal(world.countries.territoryCountry.T, "c2");
  assert.equal(world.owners.T, "order");
  assert.deepEqual(world.countries.countries.find(item => item.id === "c1").territoryIds, []);
  assert.deepEqual(world.countries.countries.find(item => item.id === "c2").territoryIds, ["T"]);
});


test("Order homeland modifier doubles a transient combat copy without mutating the saved character",()=>{
  const defender={
    id:"order-guard",level:12,hp:80,maxHp:100,damage:15,speed:20,
    baseStats:{Power:10,Body:20},stats:{Magic:5},statInvestment:{Power:3},
    equipment:{weapon:{rating:400}}
  };
  const boosted=War.applyOrderHomelandDefense(defender,"order");
  assert.equal(boosted.level,24);
  assert.equal(boosted.hp,160);
  assert.equal(boosted.maxHp,200);
  assert.equal(boosted.damage,30);
  assert.equal(boosted.baseStats.Power,20);
  assert.equal(boosted.stats.Magic,10);
  assert.equal(boosted.statInvestment.Power,6);
  assert.equal(boosted.homelandDefenseMultiplier,2);
  assert.equal(defender.level,12);
  assert.equal(defender.hp,80);
  assert.equal(defender.baseStats.Power,10);
});

test("a Demon Lord claiming an urban settlement changes tile alignment while retaining country sovereignty",()=>{
  const world={
    countries:{territoryCountry:{T:"country-a"},countries:[{id:"country-a",territoryIds:["T"]}]},
    owners:{T:"neutral"}
  };
  const country={id:"country-a",currentPopulation:1000};
  const lord={id:"dl-a",level:10,baseApMax:100,territoryIds:["A"],territoryCount:1,
    territoryGroups:[{id:"main",territoryIds:["A"],vassalIds:[],unsupervisedSinceDay:null}]};
  const site={id:"city-T",tileId:"T",feature:"city",population:500};
  const result=War.resolveUrbanAssault(world,{
    site,ownerCountry:country,attackerWon:true,choice:"occupy",claimTerritory:true,
    claimingDemonLordId:"dl-a",demonLordRecord:lord
  });
  assert.equal(result.toAlignment,"chaos");
  assert.equal(world.countries.territoryCountry.T,"country-a");
  assert.equal(world.owners.T,"chaos");
  assert.equal(world.territoryDemonLordOwners.T,"dl-a");
  assert.deepEqual(world.countries.countries[0].territoryIds,["T"]);
  assert.deepEqual(lord.territoryIds,["A","T"]);
  assert.equal(lord.territoryCount,2);
  assert.equal(lord.baseApMax,100,"urban conquest must not add a duplicate flat AP award");
});
