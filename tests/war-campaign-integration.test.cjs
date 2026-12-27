const test = require("node:test");
const assert = require("node:assert/strict");
const War = require("../war-management.js");
const Expeditions = require("../world-expeditions.js");
const Scheduler = require("../world-raid-scheduler.js");

const tiles = [
  { id: "A", neighbors: ["B"], terrain: "plains" },
  { id: "B", neighbors: ["A", "C"], terrain: "plains" },
  { id: "C", neighbors: ["B", "D"], terrain: "plains" },
  { id: "D", neighbors: ["C", "E"], terrain: "plains" },
  { id: "E", neighbors: ["D"], terrain: "plains" }
];

function actor(id, tileId, countryId, vassalCount = 0, territoryIds = [tileId]) {
  const members = [{
    id, name: id, status: "active", hp: 500, maxHp: 500, count: 1,
    isDemonLord: true, isLeader: true, _raidMemberType: "demon_lord",
    rank: "B", level: 10, speed: 10, territoryId: tileId
  }];
  for (let index = 1; index <= vassalCount; index++) {
    const vassalId = id + "-v" + index;
    members.push({
      id: vassalId, name: vassalId, status: "active", hp: 150, maxHp: 150,
      count: 1, isVassal: true, _raidMemberType: "vassal",
      rank: "C", level: 8, speed: 8,
      stationTerritoryId: territoryIds[0], territoryId: territoryIds[0]
    });
    members.push({
      id: id + "-stack" + index, name: "Stack " + index, status: "active",
      hp: 100, maxHp: 100, count: 2, _raidMemberType: "unit",
      attachedVassalId: vassalId, territoryId: territoryIds[0],
      rank: "C", level: 5, speed: 7
    });
  }
  return {
    id, name: id, countryId, faction: "chaos", tileId,
    territoryIds: [...territoryIds], territoryCount: territoryIds.length,
    level: 10, rank: "B", status: "active", members,
    nextDecisionDay: 999, knownDungeonIds: []
  };
}

function makeWorld() {
  const world = {
    seed: 7,
    owners: { A: "chaos", B: "chaos", C: "chaos", D: "chaos", E: "chaos" },
    tileSets: { A: "castle", B: "town", C: "city", D: "castle", E: "town" },
    countries: {
      territoryCountry: { A: "country-a", B: "country-a", C: "country-b", D: "country-b", E: "country-b" },
      countries: [
        { id: "country-a", name: "Country A", territoryIds: ["A", "B"], neighborIds: ["country-b"] },
        { id: "country-b", name: "Country B", territoryIds: ["C", "D", "E"], neighborIds: ["country-a"] }
      ]
    }
  };
  Expeditions.ensure(world, 1);
  const scheduler = Scheduler.ensure(world, 1);
  const countries = {
    "country-a": {
      id: "country-a", name: "Country A", factionAlignment: "neutral",
      territoryIds: ["A", "B"], currentPopulation: 10000, startingPopulation: 10000,
      reservePopulation: 100, activePopulation: 0, activeAdventurerCount: 0,
      partyIds: [], adventurerIds: [], neighborIds: ["country-b"]
    },
    "country-b": {
      id: "country-b", name: "Country B", factionAlignment: "order",
      territoryIds: ["C", "D", "E"], currentPopulation: 12000, startingPopulation: 12000,
      reservePopulation: 100, activePopulation: 0, activeAdventurerCount: 0,
      partyIds: [], adventurerIds: [], neighborIds: ["country-a"]
    }
  };
  const registry = {
    initialized: true, countries, parties: {}, adventurers: {}, governmentHeads: {},
    totalPopulation: 22000, totalReserves: 200
  };
  const engineState = {
    meta: { day: 1, turn: 1 },
    player: { id: "player", status: "active", hp: 100, territoryIds: ["A"] },
    world: { order: { namedAdventurers: registry, countries: {} } }
  };
  return { world, scheduler, engineState, registry, countries };
}

test("rival divine-war campaign deploys up to ten separate parties and never exceeds the cap", () => {
  const { world, scheduler, engineState } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-a", "A", "country-a", 12));
  Scheduler.registerRivalDemonLord(world, actor("dl-b", "E", "country-b", 1));
  const attacker = scheduler.rivalDemonLords.find(item => item.id === "dl-a");
  const defender = scheduler.rivalDemonLords.find(item => item.id === "dl-b");
  const war = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: attacker,
    targetType: "demon_lord", target: { id: defender.id }
  });
  const dispatchNPC = options => Expeditions.dispatchNPC(world, tiles, options);
  const first = Scheduler.processRivalDivineWarCampaigns(world, tiles, engineState, scheduler, 1, {
    globalTurn: 3, dispatchNPC
  });
  assert.equal(first.filter(item => item.side === "attacker").length, War.WAR_PARTY_LIMIT);
  assert.equal(first.filter(item => item.side === "defender").length, 1);
  assert.equal(War.countDeployedWarParties(world, war.id, "attacker", 3), War.WAR_PARTY_LIMIT);
  assert.equal(War.countDeployedWarParties(world, war.id, "defender", 3), 1);
  assert.equal(scheduler.pendingOperations && Object.values(scheduler.pendingOperations)
    .filter(operation => operation.warId === war.id).length, War.WAR_PARTY_LIMIT + 1);

  const expeditions = Object.values(world.expeditions.parties).filter(expedition => expedition.warId === war.id);
  assert.equal(expeditions.length, War.WAR_PARTY_LIMIT + 1);
  assert.equal(expeditions.filter(expedition => expedition.warSide === "attacker").length, War.WAR_PARTY_LIMIT);
  assert.equal(expeditions.filter(expedition => expedition.warSide === "defender").length, 1);
  const memberIds = expeditions.flatMap(expedition => expedition.memberIds);
  assert.equal(new Set(memberIds).size, memberIds.length, "no Lord, Vassal, or troop stack may be assigned to two deployed parties");

  const second = Scheduler.processRivalDivineWarCampaigns(world, tiles, engineState, scheduler, 1, {
    globalTurn: 3, dispatchNPC
  });
  assert.equal(second.length, 0);
  assert.equal(War.countDeployedWarParties(world, war.id, "attacker", 3), 10);
});

test("a rival Lord killed in a divine war is eliminated through the canonical defeat helper", () => {
  const { world, scheduler, engineState } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-winner", "A", "country-a", 1));
  Scheduler.registerRivalDemonLord(world, actor("dl-loser", "E", "country-b", 0, ["E", "D"]));
  const attacker = scheduler.rivalDemonLords.find(item => item.id === "dl-winner");
  const defender = scheduler.rivalDemonLords.find(item => item.id === "dl-loser");
  const warSnapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: attacker,
    targetType: "demon_lord", target: { id: defender.id }
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "defender-core", tileId: "E", ownerDemonLordId: defender.id,
    ownerCountryId: "country-b", ownerFaction: "chaos", rank: "B", name: "Defender Core"
  });
  const expedition = {
    id: "exp-war-kill", kind: "rival_demon_lord", demonLordId: attacker.id,
    partyId: "dl-winner::raid-party-1", memberIds: [attacker.id],
    status: "arrived", missionStatus: "travelling", destinationTileId: "E"
  };
  world.expeditions.parties[expedition.id] = expedition;
  scheduler.pendingOperations["op-war-kill"] = {
    id: "op-war-kill", operationType: "rival_raid", rivalId: attacker.id,
    partyId: expedition.partyId, expeditionId: expedition.id, mission: "rival_attack",
    targetSiteId: "defender-core", targetDemonLordId: defender.id,
    targetCountryId: "country-b", destinationTileId: "E",
    warId: war.id, warSide: "attacker", status: "awaiting_tactical_resolution"
  };

  const resolved = Scheduler.resolveOperation(world, engineState, "op-war-kill", {
    success: true, day: 1, defenderLordKilled: true, defenderDeaths: [defender.id],
    battleReport: { defenderLordKilled: true, defenderDeathIds: [defender.id], attackerDeaths: 0, defenderDeaths: 1 }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(defender.status, "dead");
  assert.deepEqual(defender.territoryIds, []);
  assert.deepEqual(defender.members, []);
  assert.deepEqual(attacker.territoryIds.sort(), ["A", "D", "E"]);
  assert.equal(world.territoryDemonLordOwners.E, attacker.id);
  assert.ok(war.territoryChanges.some(change => change.territoryId === "D"));
  assert.ok(war.territoryChanges.some(change => change.territoryId === "E"));
});

test("a human Vengeance campaign destroys only the captured non-final core and liberates that tile", () => {
  const { world, scheduler, engineState, countries } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-vengeance-target", "E", "country-b", 0, ["D", "E"]));
  const defender = scheduler.rivalDemonLords.find(item => item.id === "dl-vengeance-target");
  const warSnapshot = War.declareHumanWar(world, {
    turn: 3, kind: "human_vengeance", attackingCountry: countries["country-a"],
    defendingTarget: { id: defender.id }
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "non-final-core", tileId: "E", ownerDemonLordId: defender.id,
    ownerCountryId: "country-b", ownerFaction: "chaos", rank: "B", name: "Outpost Core"
  });
  scheduler.pendingOperations["op-vengeance-core"] = {
    id: "op-vengeance-core", operationType: "adventurer_raid",
    partyId: null, countryId: "country-a", mission: "vengeance",
    expeditionId: "exp-vengeance-core", targetSiteId: "non-final-core",
    targetDemonLordId: defender.id, targetCountryId: "country-b",
    destinationTileId: "E", warId: war.id, warSide: "attacker", status: "awaiting_tactical_resolution"
  };
  world.expeditions.parties["exp-vengeance-core"] = {
    id: "exp-vengeance-core", kind: "adventurer", partyId: "human-party",
    status: "arrived", missionStatus: "travelling", memberIds: [], destinationTileId: "E"
  };

  const resolved = Scheduler.resolveOperation(world, engineState, "op-vengeance-core", {
    success: true, day: 1, coreDestroyed: true,
    battleReport: { coreDestroyed: true, attackerDeaths: 0, defenderDeaths: 1 }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(defender.status, "active");
  assert.deepEqual(defender.territoryIds, ["D"]);
  assert.equal(world.countries.territoryCountry.E, "country-a");
  assert.equal(world.owners.E, "neutral");
  assert.equal(scheduler.dungeonSites.find(site => site.id === "non-final-core").ownerDemonLordId, null);
  assert.ok(war.territoryChanges.some(change => change.territoryId === "E"));
});

test("mutual AI white-peace negotiation is connected after ninety days", () => {
  const { world, scheduler, engineState, registry, countries } = makeWorld();
  countries["country-a"].currentPopulation = 1000;
  countries["country-b"].currentPopulation = 100000;
  const warSnapshot = War.declareHumanWar(world, {
    turn: 3, kind: "human_human", attackingCountry: countries["country-a"],
    defendingTarget: countries["country-b"]
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  war.declaredDay = 1;
  war.lastTerritorialBattleDay = 91;
  const result = Scheduler.processHumanHumanWars(world, tiles, engineState, scheduler, 91, {});
  assert.equal(result.length, 1);
  assert.equal(result[0].result, "white_peace");
  assert.equal(war.status, "settled");
  assert.equal(war.offers.length, 1);
  assert.equal(war.offers[0].status, "accepted");
  assert.equal(war.offers[0].concessionsApplied, true);
});
