const test = require("node:test");
const assert = require("node:assert/strict");
const War = require("../war-management.js");
const Expeditions = require("../world-expeditions.js");
const Scheduler = require("../world-raid-scheduler.js");
const fs = require("node:fs");
const path = require("node:path");


test("Vengeance retains strategic reserve replacement and travel-sustainability rules", () => {
  const engine = fs.readFileSync(path.join(__dirname, "..", "engine.js"), "utf8");
  const scheduler = fs.readFileSync(path.join(__dirname, "..", "world-raid-scheduler.js"), "utf8");
  assert.ok(engine.includes("p.reinforcementDelay=local<o.vengeance.thresholds.minimumLocalAdventurers"));
  assert.ok(engine.includes("participant.reinforcementDelay>=v.thresholds.localReplacementDelay"));
  assert.ok(engine.includes("function setVengeanceReinforcementDelay("));
  assert.ok(scheduler.includes("reinforcementDistance>30"));
  assert.ok(scheduler.includes("reinforcement_impractical"));
});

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

test("active ten-party war deployments and rival roster slots survive save reload without duplicate dispatch", () => {
  const { world, scheduler, engineState } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-save-a", "A", "country-a", 12));
  Scheduler.registerRivalDemonLord(world, actor("dl-save-b", "E", "country-b", 0));
  const attacker = scheduler.rivalDemonLords.find(item => item.id === "dl-save-a");
  const defender = scheduler.rivalDemonLords.find(item => item.id === "dl-save-b");
  const warSnapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: attacker,
    targetType: "demon_lord", target: { id: defender.id }
  });
  const dispatchNPC = options => Expeditions.dispatchNPC(world, tiles, options);
  const first = Scheduler.processRivalDivineWarCampaigns(world, tiles, engineState, scheduler, 1, {
    globalTurn: 3, dispatchNPC
  });
  assert.equal(first.filter(item => item.side === "attacker").length, 10);
  const saved = JSON.parse(JSON.stringify(world));
  const loadedScheduler = Scheduler.ensure(saved, 2);
  const loadedWar = War.getWar(saved, warSnapshot.id, 6);
  assert.equal(loadedWar.status, "active");
  assert.equal(War.countDeployedWarParties(saved, loadedWar.id, "attacker", 6), 10);
  assert.equal(Object.keys(loadedScheduler.rivalDemonLords.find(item => item.id === attacker.id).warPartyMemberIds).length, 10);
  const repeated = Scheduler.processRivalDivineWarCampaigns(saved, tiles, engineState, loadedScheduler, 2, {
    globalTurn: 6,
    dispatchNPC: options => Expeditions.dispatchNPC(saved, tiles, options)
  });
  assert.equal(repeated.filter(item => item.side === "attacker").length, 0);
  assert.equal(War.countDeployedWarParties(saved, loadedWar.id, "attacker", 6), 10);
  const reloadedOperations = Object.values(loadedScheduler.pendingOperations)
    .filter(operation => operation.warId === loadedWar.id);
  assert.equal(reloadedOperations.filter(operation => operation.warSide === "attacker").length, 10);
  assert.equal(reloadedOperations.filter(operation => operation.warSide === "defender").length, 1);
  assert.equal(reloadedOperations.length, 11);
});

test("human-country defenders deploy war-tagged parties against a Demon Lord divine-war attacker", () => {
  const { world, scheduler, engineState, registry, countries } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-attacker-country-war", "A", "country-a", 0, ["A", "B"]));
  const attacker = scheduler.rivalDemonLords.find(item => item.id === "dl-attacker-country-war");
  const warSnapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: attacker,
    targetType: "human_country", target: { id: "country-b" }
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  countries["country-b"].forcedConscription = true;

  for (let index = 1; index <= 2; index++) {
    const memberIds = ["defender-" + index + "-a", "defender-" + index + "-b"];
    for (const memberId of memberIds) {
      registry.adventurers[memberId] = {
        id: memberId, name: memberId, status: "active", hp: 100, maxHp: 100,
        availableForAdventure: true, countryId: "country-b", rank: "C",
        overallRank: "C", level: 5, speed: 8, morality: 60
      };
    }
    const partyId = "defender-party-" + index;
    registry.parties[partyId] = {
      id: partyId, name: partyId, countryId: "country-b", status: "active",
      memberIds, worldTileId: "E", lastWorldTileId: "E", worldRaidStatus: "idle"
    };
    countries["country-b"].partyIds.push(partyId);
  }

  const dispatchNPC = options => Expeditions.dispatchNPC(world, tiles, options);
  const deployed = Scheduler.processRivalDivineWarCampaigns(world, tiles, engineState, scheduler, 1, {
    globalTurn: 3, dispatchNPC
  });
  const defending = deployed.filter(item => item.side === "defender");
  assert.equal(defending.length, 2);
  assert.equal(War.countDeployedWarParties(world, war.id, "defender", 3), 2);
  assert.equal(scheduler.pendingOperations &&
    Object.values(scheduler.pendingOperations).filter(operation =>
      operation.warId === war.id && operation.warSide === "defender"
    ).length, 2);
  assert.ok(defending.every(item => item.targetTileId === "A" || item.targetTileId === "B"));
  assert.ok(Object.values(world.expeditions.parties).filter(expedition =>
    expedition.warId === war.id && expedition.warSide === "defender"
  ).every(expedition => expedition.kind === "adventurer"));
});

test("player direct Lord kill persists an absorb/divide choice and accepts only a valid Vassal overseer", () => {
  const { world, scheduler, engineState } = makeWorld();
  engineState.player.level = 5;
  engineState.player.countryId = "country-a";
  engineState.player.territoryIds = ["A"];
  engineState.player.territoryCount = 1;
  engineState.player.territoryGroups = [{
    id: "main", territoryIds: ["A"], vassalIds: ["player-v-main"], unsupervisedSinceDay: null
  }];
  engineState.vassals = [
    { id: "player-v-main", name: "Main Overseer", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "A", territoryId: "A" },
    { id: "player-v-split", name: "Conquest Overseer", status: "loyal", hp: 100, maxHp: 100, stationTerritoryId: "B", territoryId: "B" }
  ];
  Scheduler.registerRivalDemonLord(world, actor("dl-killed-by-player", "C", "country-b", 1, ["C", "D"]));
  const invader = scheduler.rivalDemonLords.find(item => item.id === "dl-killed-by-player");
  const warSnapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: invader,
    targetType: "demon_lord", target: { id: "player" }
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "player-home-site", tileId: "A", ownerDemonLordId: "player",
    ownerCountryId: "country-a", ownerFaction: "chaos", name: "Player Home"
  });
  world.expeditions.parties["exp-player-defence"] = {
    id: "exp-player-defence", kind: "rival_demon_lord", demonLordId: invader.id,
    partyId: invader.id + "::raid-party-1", memberIds: [invader.id],
    status: "arrived", missionStatus: "travelling", destinationTileId: "A"
  };
  scheduler.pendingOperations["op-player-conquest"] = {
    id: "op-player-conquest", operationType: "rival_raid", rivalId: invader.id,
    partyId: invader.id + "::raid-party-1", expeditionId: "exp-player-defence",
    mission: "rival_attack", targetSiteId: "player-home-site",
    targetDemonLordId: "player", targetCountryId: "country-a",
    destinationTileId: "A", warId: war.id, warSide: "attacker",
    status: "awaiting_tactical_resolution"
  };

  const pendingOperation = Scheduler.resolveOperation(world, engineState, "op-player-conquest", {
    success: false, day: 1, attackerDeaths: [invader.id],
    battleReport: { winner: "defender", attackerDeaths: 1, attackerDeathIds: [invader.id] }
  });
  assert.equal(pendingOperation.status, "awaiting_player_conquest_choice");
  const pending = Object.values(scheduler.pendingConquestChoices);
  assert.equal(pending.length, 1);
  assert.deepEqual(pending[0].territoryIds.sort(), ["C", "D"]);
  assert.equal(invader.status, "active", "the Lord must not be eliminated before the player chooses");
  assert.deepEqual(engineState.player.territoryIds, ["A"]);

  // Pending conquest choices are part of the existing world/engine save payload.
  const savedWorld = JSON.parse(JSON.stringify(world));
  const savedEngineState = JSON.parse(JSON.stringify(engineState));
  const loadedScheduler = Scheduler.ensure(savedWorld, 1);
  const loadedChoice = Object.values(loadedScheduler.pendingConquestChoices)[0];
  const loadedInvader = loadedScheduler.rivalDemonLords.find(item => item.id === invader.id);
  assert.ok(loadedChoice);
  assert.equal(loadedScheduler.pendingOperations["op-player-conquest"].status, "awaiting_player_conquest_choice");
  assert.equal(loadedInvader.status, "active");
  assert.deepEqual(savedEngineState.player.territoryIds, ["A"]);

  assert.throws(() => Scheduler.resolvePendingConquestChoice(
    savedWorld, savedEngineState, loadedChoice.id, "divided", "player-v-main", 1
  ), /separate living available Vassal/);
  assert.equal(Object.values(loadedScheduler.pendingConquestChoices).length, 1);
  assert.equal(loadedScheduler.pendingOperations["op-player-conquest"].status, "awaiting_player_conquest_choice");

  const settled = Scheduler.resolvePendingConquestChoice(
    savedWorld, savedEngineState, loadedChoice.id, "divided", "player-v-split", 1
  );
  assert.equal(settled.status, "resolved");
  assert.equal(loadedInvader.status, "dead");
  assert.deepEqual(loadedInvader.territoryIds, []);
  assert.deepEqual(savedEngineState.player.territoryIds.sort(), ["A", "C", "D"]);
  assert.deepEqual(savedEngineState.player.territoryGroups.map(group => ({
    id: group.id, territoryIds: group.territoryIds
  })), [
    { id: "main", territoryIds: ["A"] },
    { id: "conquered-2", territoryIds: ["C", "D"] }
  ]);
  assert.equal(savedEngineState.vassals.find(vassal => vassal.id === "player-v-split").stationTerritoryId, "C");
  assert.equal(savedEngineState.units.length, 1);
  assert.equal(savedEngineState.units[0].territoryGroupId, "conquered-2");
  assert.equal(savedWorld.territoryDemonLordOwners.C, "player");
  assert.equal(savedWorld.territoryDemonLordOwners.D, "player");
  assert.equal(Object.values(loadedScheduler.pendingConquestChoices).length, 0);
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

test("a defending Demon Lord can kill the invading Lord and inherit every holding", () => {
  const { world, scheduler, engineState } = makeWorld();
  Scheduler.registerRivalDemonLord(world, actor("dl-invader", "A", "country-a", 1, ["A", "B"]));
  Scheduler.registerRivalDemonLord(world, actor("dl-defender", "E", "country-b", 0, ["E"]));
  const invader = scheduler.rivalDemonLords.find(item => item.id === "dl-invader");
  const defender = scheduler.rivalDemonLords.find(item => item.id === "dl-defender");
  const snapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: invader,
    targetType: "demon_lord", target: { id: defender.id }
  });
  const war = War.getWar(world, snapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "defender-home-core", tileId: "E", ownerDemonLordId: defender.id,
    ownerCountryId: "country-b", ownerFaction: "chaos", name: "Defender Core"
  });
  const expedition = {
    id: "exp-invading-lord", kind: "rival_demon_lord",
    demonLordId: invader.id, partyId: "dl-invader::raid-party-1",
    memberIds: [invader.id], status: "arrived", missionStatus: "travelling",
    destinationTileId: "E"
  };
  world.expeditions.parties[expedition.id] = expedition;
  scheduler.pendingOperations["op-invading-lord"] = {
    id: "op-invading-lord", operationType: "rival_raid",
    rivalId: invader.id, partyId: expedition.partyId,
    expeditionId: expedition.id, mission: "rival_attack",
    targetSiteId: "defender-home-core", targetDemonLordId: defender.id,
    targetCountryId: "country-b", destinationTileId: "E",
    warId: war.id, warSide: "attacker", status: "awaiting_tactical_resolution"
  };

  const resolved = Scheduler.resolveOperation(world, engineState, "op-invading-lord", {
    success: false, day: 1, attackerLordKilled: true,
    attackerDeathIds: [invader.id],
    battleReport: { winner: "defender", attackerLordKilled: true, attackerDeathIds: [invader.id] }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(invader.status, "dead");
  assert.deepEqual(invader.territoryIds, []);
  assert.deepEqual(invader.members, []);
  assert.deepEqual(defender.territoryIds.sort(), ["A", "B", "E"]);
  assert.equal(world.territoryDemonLordOwners.A, defender.id);
  assert.equal(world.territoryDemonLordOwners.B, defender.id);
  assert.ok(war.territoryChanges.some(change => change.territoryId === "A"));
  assert.ok(war.territoryChanges.some(change => change.territoryId === "B"));
  assert.equal(war.attackerEliminated, true);
  assert.notEqual(war.defenderEliminated, true);
  const processed = War.processTurn(world, 4, {
    getLord: id => id === invader.id ? invader : defender
  });
  assert.equal(processed.settled.length, 1);
  assert.equal(processed.settled[0].result, "attacker_eliminated");
  assert.equal(War.isBilateralTruced(world, { id: invader.id }, { id: defender.id }, 5), false);
});

test("a non-final human core loss kills only its ordinary garrison and retreats the Lord and Vassals", () => {
  const { world, scheduler, engineState, countries } = makeWorld();
  const target = actor("dl-core-retreat", "E", "country-b", 1, ["D", "E"]);
  target.members.find(member => member._raidMemberType === "unit").territoryId = "E";
  target.members.find(member => member._raidMemberType === "demon_lord").territoryId = "E";
  Scheduler.registerRivalDemonLord(world, target);
  const lord = scheduler.rivalDemonLords.find(item => item.id === target.id);
  const vassal = lord.members.find(member => member._raidMemberType === "vassal");
  const stack = lord.members.find(member => member._raidMemberType === "unit");
  const snapshot = War.declareHumanWar(world, {
    turn: 3, kind: "human_vengeance",
    attackingCountry: countries["country-a"], defendingTarget: { id: lord.id }
  });
  const war = War.getWar(world, snapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "retreat-core", tileId: "E", ownerDemonLordId: lord.id,
    ownerCountryId: "country-b", ownerFaction: "chaos", name: "Outer Core"
  });
  scheduler.pendingOperations["op-retreat-core"] = {
    id: "op-retreat-core", operationType: "adventurer_raid",
    countryId: "country-a", mission: "vengeance", expeditionId: "exp-retreat-core",
    targetSiteId: "retreat-core", targetDemonLordId: lord.id,
    targetCountryId: "country-b", destinationTileId: "E",
    warId: war.id, warSide: "attacker", status: "awaiting_tactical_resolution"
  };
  world.expeditions.parties["exp-retreat-core"] = {
    id: "exp-retreat-core", kind: "adventurer", partyId: "human-party",
    status: "arrived", missionStatus: "travelling", memberIds: [], destinationTileId: "E"
  };

  const resolved = Scheduler.resolveOperation(world, engineState, "op-retreat-core", {
    success: true, day: 1, coreDestroyed: true,
    battleReport: { coreDestroyed: true, attackerDeaths: 0, defenderDeaths: 1 }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(lord.status, "active");
  assert.deepEqual(lord.territoryIds, ["D"]);
  assert.equal(lord.tileId, "D");
  assert.equal(vassal.status, "active");
  assert.equal(vassal.stationTerritoryId, "D");
  assert.equal(vassal.territoryId, "D");
  assert.equal(stack.status, "dead");
  assert.equal(stack.hp, 0);
  assert.equal(world.countries.territoryCountry.E, "country-a");
  assert.equal(world.owners.E, "neutral");
  assert.equal(world.territoryDemonLordOwners.E, undefined);
});

test("a successful human-human war attack transfers country sovereignty without changing tile alignment", () => {
  const { world, scheduler, engineState, countries } = makeWorld();
  world.owners.C = "neutral";
  const snapshot = War.declareHumanWar(world, {
    turn: 3, kind: "human_human",
    attackingCountry: countries["country-a"], defendingTarget: countries["country-b"]
  });
  const war = War.getWar(world, snapshot.id, 3);
  scheduler.dungeonSites.push({
    id: "human-war-tile-C", tileId: "C", ownerCountryId: "country-b",
    ownerFaction: "neutral", name: "Border Town"
  });
  scheduler.pendingOperations["op-human-war-capture"] = {
    id: "op-human-war-capture", operationType: "adventurer_raid",
    countryId: "country-a", mission: "war_attack", expeditionId: "exp-human-war-capture",
    targetSiteId: "human-war-tile-C", targetCountryId: "country-b",
    destinationTileId: "C", warId: war.id, warSide: "attacker",
    status: "awaiting_tactical_resolution"
  };
  world.expeditions.parties["exp-human-war-capture"] = {
    id: "exp-human-war-capture", kind: "adventurer", partyId: "party-a",
    countryId: "country-a", status: "arrived", missionStatus: "travelling",
    memberIds: [], destinationTileId: "C"
  };

  const resolved = Scheduler.resolveOperation(world, engineState, "op-human-war-capture", {
    success: true, day: 1, battleReport: { winner: "attacker", attackerDeaths: 0, defenderDeaths: 0 }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(world.countries.territoryCountry.C, "country-a");
  assert.equal(world.owners.C, "neutral");
  assert.ok(countries["country-a"].territoryIds.includes("C"));
  assert.ok(!countries["country-b"].territoryIds.includes("C"));
  assert.ok(war.territoryChanges.some(change =>
    change.territoryId === "C" && change.fromOwnerId === "country-b" && change.toOwnerId === "country-a"));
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


function configureDivisionVictor(victor) {
  const mainVassal = {
    id: victor.id + "-main-vassal", name: "Main Territory Overseer",
    status: "loyal", hp: 200, maxHp: 200, level: 12, rank: "C", overallRank: "C",
    _raidMemberType: "vassal", isVassal: true, stationTerritoryId: "A", territoryId: "A",
    loyalty: 80
  };
  const conqueror = {
    id: victor.id + "-conquest-overseer", name: "Conquest Territory Overseer",
    status: "loyal", hp: 250, maxHp: 250, level: 30, rank: "A", overallRank: "A",
    _raidMemberType: "vassal", isVassal: true, stationTerritoryId: "B", territoryId: "B",
    loyalty: 95, nationalLeadership: { traits: { independence: 85, pragmatism: 85 } }
  };
  victor.vassals = [mainVassal, conqueror];
  victor.members = [
    ...victor.members,
    { ...mainVassal }, { ...conqueror }
  ];
  victor.territoryGroups = [{
    id: "main", territoryIds: ["A", "B"],
    vassalIds: [mainVassal.id, conqueror.id], unsupervisedSinceDay: null
  }];
  victor.nationalLeadership = { traits: { ambition: 20, caution: 20, aggression: 75, pragmatism: 80 } };
  return { mainVassal, conqueror };
}

function configureDefeatedRoster(defeated) {
  const garrisonVassal = {
    id: defeated.id + "-garrison-vassal", name: "Garrison Vassal",
    status: "loyal", hp: 120, maxHp: 120, level: 10, rank: "C", overallRank: "C",
    _raidMemberType: "vassal", isVassal: true,
    stationTerritoryId: "D", territoryId: "D", count: 1
  };
  const stackD = {
    id: defeated.id + "-stack-D", name: "West Garrison",
    status: "active", hp: 400, maxHp: 400, count: 12,
    rank: "C", overallRank: "C", level: 10, _raidMemberType: "unit",
    attachedVassalId: garrisonVassal.id, territoryId: "D"
  };
  const stackE = {
    id: defeated.id + "-stack-E", name: "Core Garrison",
    status: "active", hp: 500, maxHp: 500, count: 16,
    rank: "B", overallRank: "B", level: 12, _raidMemberType: "unit",
    attachedVassalId: garrisonVassal.id, territoryId: "E"
  };
  defeated.members.push({ ...garrisonVassal }, stackD, stackE);
  defeated.vassals = [garrisonVassal];
  defeated.armies = { stacks: [stackD, stackE] };
  return { garrisonVassal, stackD, stackE };
}

function declareAndDispatchRivalWar(world, scheduler, engineState, attacker, defender, siteRecords) {
  const warSnapshot = War.declareDemonLordWar(world, {
    turn: 3, declaringLord: attacker,
    targetType: "demon_lord", target: { id: defender.id }
  });
  const war = War.getWar(world, warSnapshot.id, 3);
  scheduler.dungeonSites.push(...siteRecords);
  const dispatchNPC = options => Expeditions.dispatchNPC(world, tiles, options);
  const deployed = Scheduler.processRivalDivineWarCampaigns(world, tiles, engineState, scheduler, 1, {
    globalTurn: 3, dispatchNPC
  });
  assert.ok(deployed.some(item => item.side === "attacker"), "the attacker must dispatch a real war party");
  assert.ok(deployed.some(item => item.side === "defender"), "the defender must dispatch a real defensive war party");
  const operation = Object.values(scheduler.pendingOperations).find(item =>
    item.warId === war.id && item.warSide === "attacker" && item.targetSiteId === siteRecords[siteRecords.length - 1].id);
  assert.ok(operation, "the dispatched attacker must have an operation against the target Lord's core");
  operation.status = "awaiting_tactical_resolution";
  const expedition = world.expeditions.parties[operation.expeditionId];
  expedition.status = "arrived";
  expedition.missionStatus = "awaiting_battle";
  return { war, operation, expedition, deployed };
}

test("rival-vs-rival campaign dispatches both sides, directly kills the defending Lord, divides holdings, inherits forces, and survives reload", () => {
  const { world, scheduler, engineState } = makeWorld();
  const victorInput = actor("dl-integrated-victor", "A", "country-a", 0, ["A", "B"]);
  const { mainVassal, conqueror } = configureDivisionVictor(victorInput);
  const defeatedInput = actor("dl-integrated-defeated", "D", "country-b", 0, ["D", "E"]);
  const { garrisonVassal, stackD, stackE } = configureDefeatedRoster(defeatedInput);

  Scheduler.registerRivalDemonLord(world, victorInput);
  Scheduler.registerRivalDemonLord(world, defeatedInput);
  const victor = scheduler.rivalDemonLords.find(item => item.id === victorInput.id);
  const defeated = scheduler.rivalDemonLords.find(item => item.id === defeatedInput.id);
  const layouts = {
    D: { rooms: [{ id: "dungeon-D-core", template: "core" }] },
    E: { rooms: [{ id: "dungeon-E-core", template: "core" }, { id: "vault-E", template: "vault" }] }
  };
  const siteRecords = [
    { id: "integrated-defender-core", tileId: "E", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos", dungeon: layouts.E },
    { id: "integrated-defender-west", tileId: "D", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos", dungeon: layouts.D }
  ];
  const { war, operation, expedition, deployed } = declareAndDispatchRivalWar(
    world, scheduler, engineState, victor, defeated, siteRecords
  );
  assert.equal(War.countDeployedWarParties(world, war.id, "attacker", 3), deployed.filter(item => item.side === "attacker").length);
  assert.ok(War.countDeployedWarParties(world, war.id, "defender", 3) >= 1);
  assert.equal(expedition.kind, "rival_demon_lord");

  const resolved = Scheduler.resolveOperation(world, engineState, operation.id, {
    success: true, day: 1, defenderLordKilled: true,
    defenderDeathIds: [defeated.id],
    battleReport: {
      winner: "attacker", attackerOutcome: "Victory", defenderOutcome: "Crushing Defeat",
      attackerDeaths: 0, defenderDeaths: 1, defenderLordKilled: true,
      defenderDeathIds: [defeated.id]
    }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(defeated.status, "dead");
  assert.deepEqual(defeated.territoryIds, []);
  assert.deepEqual(victor.territoryIds.sort(), ["A", "B", "D", "E"]);
  assert.equal(victor.territoryGroups.length, 2,
    "the existing autonomous territory-group decision should create a satellite group when it values the retained garrison");
  const newGroup = victor.territoryGroups.find(group => group.id !== "main");
  assert.ok(newGroup);
  assert.deepEqual(newGroup.territoryIds.sort(), ["D", "E"]);
  assert.equal(newGroup.overseerVassalId, conqueror.id);
  assert.equal(victor.territoryGroups.find(group => group.id === "main").territoryIds.length, 2);
  assert.equal(victor.vassals.find(item => item.id === mainVassal.id).stationTerritoryId, "A");
  assert.equal(victor.vassals.find(item => item.id === conqueror.id).stationTerritoryId, "D");
  assert.ok(victor.vassals.some(item => item.id === garrisonVassal.id),
    "the defeated Lord's surviving Vassal should be inherited into the new group");
  assert.ok(victor.armies.stacks.some(item => item.id === stackD.id));
  assert.ok(victor.armies.stacks.some(item => item.id === stackE.id));
  assert.equal(victor.armies.stacks.find(item => item.id === stackD.id).territoryGroupId, newGroup.id);
  assert.equal(victor.armies.stacks.find(item => item.id === stackE.id).territoryGroupId, newGroup.id);
  assert.equal(world.territoryDemonLordOwners.D, victor.id);
  assert.equal(world.territoryDemonLordOwners.E, victor.id);
  assert.deepEqual(victor.territoryGroups.find(group => group.id !== "main").dungeonLayouts, layouts);

  const savedWorld = JSON.parse(JSON.stringify(world));
  const loadedScheduler = Scheduler.ensure(savedWorld, 2);
  const loadedVictor = loadedScheduler.rivalDemonLords.find(item => item.id === victor.id);
  const loadedDefeated = loadedScheduler.rivalDemonLords.find(item => item.id === defeated.id);
  assert.equal(loadedDefeated.status, "dead");
  assert.deepEqual(loadedVictor.territoryIds.sort(), ["A", "B", "D", "E"]);
  assert.deepEqual(loadedVictor.territoryGroups, victor.territoryGroups);
  assert.ok(loadedVictor.armies.stacks.some(item => item.id === stackE.id));
  assert.equal(War.getWar(savedWorld, war.id, 6).status, "active");
  const settled = War.processTurn(savedWorld, 4, {
    getLord: id => id === victor.id ? loadedVictor : loadedDefeated
  });
  assert.equal(settled.settled.length, 1);
  assert.equal(settled.settled[0].result, "defender_eliminated");
  assert.equal(War.getWar(savedWorld, war.id, 12).status, "settled");
});

test("rival direct-kill absorption deletes surviving conquered garrisons when no overseer is eligible", () => {
  const { world, scheduler, engineState } = makeWorld();
  const victorInput = actor("dl-absorb-victor", "A", "country-a", 0, ["A", "B"]);
  const defeatedInput = actor("dl-absorb-defeated", "D", "country-b", 0, ["D", "E"]);
  const { stackD, stackE } = configureDefeatedRoster(defeatedInput);
  Scheduler.registerRivalDemonLord(world, victorInput);
  Scheduler.registerRivalDemonLord(world, defeatedInput);
  const victor = scheduler.rivalDemonLords.find(item => item.id === victorInput.id);
  const defeated = scheduler.rivalDemonLords.find(item => item.id === defeatedInput.id);
  const siteRecords = [
    { id: "absorb-defender-core", tileId: "E", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos", dungeon: { rooms: [{ template: "core" }] } },
    { id: "absorb-defender-west", tileId: "D", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos", dungeon: { rooms: [{ template: "core" }] } }
  ];
  const { war, operation } = declareAndDispatchRivalWar(
    world, scheduler, engineState, victor, defeated, siteRecords
  );
  Scheduler.resolveOperation(world, engineState, operation.id, {
    success: true, day: 1, defenderLordKilled: true,
    defenderDeathIds: [defeated.id],
    battleReport: { winner: "attacker", defenderOutcome: "Crushing Defeat",
      defenderLordKilled: true, defenderDeathIds: [defeated.id], attackerDeaths: 0, defenderDeaths: 1 }
  });
  assert.equal(defeated.status, "dead");
  assert.deepEqual(victor.territoryIds.sort(), ["A", "B", "D", "E"]);
  assert.equal(victor.territoryGroups.length, 1, "without a spare overseer, the holdings must be absorbed into the main group");
  assert.deepEqual(victor.territoryGroups[0].territoryIds.sort(), ["A", "B", "D", "E"]);
  assert.equal(defeated.members.length, 0);
  assert.equal(defeated.armies.stacks.length, 0);
  assert.equal(victor.armies.stacks.some(item => [stackD.id, stackE.id].includes(item.id)), false,
    "absorbed garrison units must not be inherited by the victor");
  assert.equal(world.territoryDemonLordOwners.D, victor.id);
  assert.equal(world.territoryDemonLordOwners.E, victor.id);
  assert.equal(War.getWar(world, war.id, 3).status, "active");
});

test("rival-vs-rival non-final core capture destroys only the captured tile garrison while the defending Lord survives", () => {
  const { world, scheduler, engineState } = makeWorld();
  world.territoryDemonLordOwners = { D: "dl-core-capture-defender", E: "dl-core-capture-defender" };
  const victorInput = actor("dl-core-capture-victor", "A", "country-a", 0, ["A"]);
  const defeatedInput = actor("dl-core-capture-defender", "E", "country-b", 0, ["D", "E"]);
  defeatedInput.members[0].territoryId = "E";
  const { stackD, stackE } = configureDefeatedRoster(defeatedInput);
  Scheduler.registerRivalDemonLord(world, victorInput);
  Scheduler.registerRivalDemonLord(world, defeatedInput);
  const victor = scheduler.rivalDemonLords.find(item => item.id === victorInput.id);
  const defeated = scheduler.rivalDemonLords.find(item => item.id === defeatedInput.id);
  const defeatedStackD = defeated.members.find(item => item.id === stackD.id);
  const defeatedStackE = defeated.members.find(item => item.id === stackE.id);
  const siteRecords = [
    { id: "partial-defender-core", tileId: "E", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos" },
    { id: "partial-defender-west", tileId: "D", ownerDemonLordId: defeated.id,
      ownerCountryId: "country-b", ownerFaction: "chaos" }
  ];
  const { operation } = declareAndDispatchRivalWar(
    world, scheduler, engineState, victor, defeated, siteRecords
  );
  const resolved = Scheduler.resolveOperation(world, engineState, operation.id, {
    success: true, day: 1, coreDestroyed: true,
    battleReport: { winner: "attacker", coreDestroyed: true, attackerDeaths: 0, defenderDeaths: 0 }
  });
  assert.equal(resolved.status, "resolved");
  assert.equal(defeated.status, "active");
  assert.deepEqual(defeated.territoryIds, ["E"]);
  assert.equal(defeated.tileId, "E");
  assert.equal(defeatedStackD.status, "dead");
  assert.equal(defeatedStackD.hp, 0);
  assert.equal(defeatedStackE.status, "active");
  assert.ok(victor.territoryIds.includes("D"));
  assert.equal(world.territoryDemonLordOwners.D, victor.id);
  assert.equal(world.territoryDemonLordOwners.E, defeated.id);
});
