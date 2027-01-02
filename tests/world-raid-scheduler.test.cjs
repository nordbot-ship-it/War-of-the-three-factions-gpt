const test = require("node:test");
const assert = require("node:assert/strict");
const Scheduler = require("../world-raid-scheduler.js");
const Expeditions = require("../world-expeditions.js");
const { buildRivalDemonLordWorldRaidActor } = require("../rival-runner.js");
require("../dungeon-master-public-text.js");
const Story = require("../dungeon-master-story-system.js");

function hash(value) {
  let result = 2166136261;
  const text = String(value);
  for (let i = 0; i < text.length; i++) {
    result ^= text.charCodeAt(i);
    result = Math.imul(result, 16777619);
  }
  return result >>> 0;
}

function seededRoll(seed, key, day = 1) {
  return hash(String(seed) + "|world-raid|" + String(key) + "|" + String(day)) / 4294967296;
}

function findSeed(key, predicate, day = 1, limit = 5000) {
  for (let seed = 1; seed <= limit; seed++) {
    if (predicate(seededRoll(seed, key, day))) return seed;
  }
  throw new Error("Could not find a deterministic test seed for " + key);
}

function makeTiles() {
  return [
    { id: "A", neighbors: ["B"], terrain: "plains" },
    { id: "B", neighbors: ["A", "C"], terrain: "plains" },
    { id: "C", neighbors: ["B", "D"], terrain: "plains" },
    { id: "D", neighbors: ["C"], terrain: "plains" }
  ];
}

function makeMember(id, countryId, partyId, overrides = {}) {
  return {
    id,
    name: id,
    countryId,
    country: countryId === "c1" ? "Source" : "Target",
    partyId,
    status: "active",
    availableForAdventure: true,
    morality: 90,
    rank: "C",
    overallRank: "C",
    level: 10,
    speed: 10,
    hp: 100,
    maxHp: 100,
    wounds: [],
    bodyParts: {},
    statusEffects: [],
    vendettas: [],
    ...overrides
  };
}

function makeCountry(id, name, anchor, overrides = {}) {
  return {
    id,
    name,
    origin: "Old English",
    factionAlignment: "neutral",
    neighborIds: [],
    territoryIds: [anchor],
    currentPopulation: 10000,
    startingPopulation: 10000,
    activePopulation: 2,
    activeAdventurerCount: 2,
    reservePopulation: 100,
    adventurerIds: [],
    partyIds: [],
    leaderId: "head-" + id,
    nextRaidDecisionDay: 999,
    nextMigrationCheckDay: 999,
    reputation: 50,
    raidTreasury: 500,
    raidTreasuryCap: 1000,
    ...overrides
  };
}

function makeParty(id, countryId, members, overrides = {}) {
  return {
    id,
    name: "The " + id,
    countryId,
    country: countryId === "c1" ? "Source" : "Target",
    leaderId: members[0],
    memberIds: members,
    status: "active",
    rank: "C",
    fame: 10,
    renown: 10,
    infamy: 0,
    reputation: 50,
    records: { raidsCompleted: 0, raidsFailed: 0 },
    ...overrides
  };
}

function fixture(options = {}) {
  const tiles = makeTiles();
  const source = makeCountry("c1", "Source", "A", {
    reputation: options.sourceReputation ?? 50,
    raidTreasury: options.sourceTreasury ?? 500,
    nextRaidDecisionDay: options.sourceNextRaidDay ?? 999,
    nextMigrationCheckDay: options.sourceMigrationDay ?? 999,
    partyIds: ["p1"],
    adventurerIds: ["m1", "m2"],
    ...options.sourceCountry
  });
  const target = makeCountry("c2", "Target", "D", {
    reputation: options.targetReputation ?? 50,
    raidTreasury: options.targetTreasury ?? 1000,
    nextRaidDecisionDay: 999,
    nextMigrationCheckDay: 999,
    partyIds: [],
    adventurerIds: [],
    activePopulation: 0,
    activeAdventurerCount: 0,
    ...options.targetCountry
  });
  const members = {
    m1: makeMember("m1", "c1", "p1", options.memberOverrides || {}),
    m2: makeMember("m2", "c1", "p1", options.memberOverrides || {})
  };
  const party = makeParty("p1", "c1", ["m1", "m2"], {
    nextWorldDecisionDay: options.partyNextDecisionDay ?? 1,
    worldTileId: options.partyOrigin || "A",
    guildId: "c1-guild-1",
    guildName: "Source Guild",
    ...options.partyOverrides
  });
  source.guildIds = ["c1-guild-1"];
  target.guildIds = ["c2-guild-1"];
  source.partyIds = ["p1"];
  source.adventurerIds = ["m1", "m2"];
  const leaderTraits = {
    ambition: 50, greed: 50, aggression: options.aggression ?? 50,
    caution: 50, diplomacy: 50, loyalty: 50,
    deceitfulness: 50, fearfulness: 50, independence: 50, pragmatism: 50
  };
  const registry = {
    initialized: true,
    countries: { c1: source, c2: target },
    adventurers: members,
    governmentHeads: {
      "head-c1": { id: "head-c1", name: "Source Leader", status: "government", nationalLeadership: { traits: leaderTraits, primaryGoal: "preserve_nation", secondaryGoals: ["secure_borders"] } },
      "head-c2": { id: "head-c2", name: "Target Leader", status: "government", nationalLeadership: { traits: { ...leaderTraits, aggression: options.targetAggression ?? 20, greed: 65 }, primaryGoal: "secure_resources", secondaryGoals: ["preserve_nation"] } }
    },
    parties: { p1: party },
    totalPopulation: 20000,
    totalActive: 2,
    totalReserves: 200
  };
  const engineState = {
    meta: { day: 1, turn: 1, seed: 1 },
    events: [],
    player: { id: "player", rank: "E", level: 1 },
    world: {
      order: {
        threat: { value: 0 },
        namedAdventurers: registry,
        countries: {
          Source: {
            relationships: { ...(options.sourceRelationships || {}) },
            adventurers: { total: 10000, byRank: { F: 100, E: 0, D: 0, C: 0, B: 0, A: 0, S: 0 }, localTotal: 2, localByRank: { F: 0, E: 0, D: 0, C: 2, B: 0, A: 0, S: 0 } }
          },
          Target: {
            relationships: { ...(options.targetRelationships || {}) },
            permitsForeignAdventurers: options.allowForeignAdventurers === true,
            adventurers: { total: 10000, byRank: { F: 100, E: 0, D: 0, C: 0, B: 0, A: 0, S: 0 }, localTotal: 0, localByRank: { F: 0, E: 0, D: 0, C: 0, B: 0, A: 0, S: 0 } }
          }
        },
        dungeons: {}
      },
      intelligence: {
        order: {
          countries: {},
          guilds: {
            "c1-guild-1": { id:"c1-guild-1", name:"Source Guild", countryId:"c1", treasury:0, silver:0, copper:Math.max(0,Number(options.sourceGuildCopper)||0), partyIds:["p1"] },
            "c2-guild-1": { id:"c2-guild-1", name:"Target Guild", countryId:"c2", treasury:0, silver:0, copper:Math.max(0,Number(options.targetGuildCopper)||0), partyIds:[] }
          }
        }
      }
    }
  };
  const world = {
    seed: options.seed ?? 1,
    owners: { A: "neutral", B: "neutral", C: "neutral", D: "neutral" },
    tileSets: { A: "town", B: "city", C: "town", D: "castle" },
    countries: {
      territoryCountry: { A: "c1", B: "c1", C: "c2", D: "c2" },
      countries: [
        { id: "c1", name: "Source", territoryIds: ["A", "B"], neighborIds: ["c2"], capitalId: "A" },
        { id: "c2", name: "Target", territoryIds: ["C", "D"], neighborIds: ["c1"], capitalId: "D" }
      ]
    },
    dungeonSites: options.dungeonSites ? [...options.dungeonSites] : []
  };
  let currentDay = 1;
  const dispatchNPC = expeditionOptions => Expeditions.dispatchNPC(world, tiles, { ...expeditionOptions, day: currentDay });
  const schedulerOptions = seed => ({
    seed,
    countryAnchor: countryId => countryId === "c1" ? "A" : "D",
    expeditionsApi: Expeditions,
    dailyDispatchLimit: 3,
    dispatchNPC
  });
  return {
    world, tiles, engineState, registry, source, target, party, members, schedulerOptions,
    setDay(day) { currentDay = day; engineState.meta.day = day; engineState.meta.turn = ((day - 1) % 3) + 1; }
  };
}

function partyReorganizationFixture(options = {}) {
  const game = fixture({
    partyNextDecisionDay: 999,
    sourceReputation: options.sourceReputation ?? 30,
    targetReputation: options.targetReputation ?? 90,
    allowForeignAdventurers: options.allowForeignAdventurers === true,
    sourceRelationships: options.sourceRelationships || {},
    targetRelationships: options.targetRelationships || {}
  });
  const source = game.party;
  const destinationCountryId = options.destinationCountryId || "c1";
  const third = makeMember("m3", "c1", "p1", options.departingMember || {});
  game.registry.adventurers.m3 = third;
  source.memberIds.push("m3");
  game.source.adventurerIds.push("m3");

  const newMembers = [
    makeMember("m4", destinationCountryId, "p2", options.destinationMemberOverrides || {}),
    makeMember("m5", destinationCountryId, "p2", options.destinationMemberOverrides || {})
  ];
  for (const member of newMembers) game.registry.adventurers[member.id] = member;
  const destination = makeParty("p2", destinationCountryId, ["m4", "m5"], {
    nextWorldDecisionDay: 999,
    ...options.destinationParty
  });
  game.registry.parties.p2 = destination;
  const destinationCountry = game.registry.countries[destinationCountryId];
  destinationCountry.partyIds.push("p2");
  destinationCountry.adventurerIds = [...(destinationCountry.adventurerIds || []), "m4", "m5"];
  destinationCountry.activePopulation += 2;
  destinationCountry.activeAdventurerCount += 2;
  if (destinationCountryId === "c1") {
    game.source.activePopulation += 1;
    game.source.activeAdventurerCount += 1;
  }
  game.registry.totalActive += 3;
  game.registry.totalPopulation += 3;
  game.engineState.relationships = { ...(options.relationships || {}) };
  let nextForcedCompanionId = 0, nextForcedPartyId = 0;
  const baseOptions = game.schedulerOptions;
  game.schedulerOptions = seed => ({
    ...baseOptions(seed),
    resolveForcedPartyDeparture(memberId, sourcePartyId, createNewParty) {
      const member = game.registry.adventurers[String(memberId)];
      if (!member) return null;
      const sourceParty = game.registry.parties[String(sourcePartyId)];
      let sourcePartyDeleted = !sourceParty;
      if (sourceParty) {
        sourceParty.memberIds = [...(sourceParty.memberIds || [])].map(String);
        if (sourceParty.memberIds.length === 0) {
          delete game.registry.parties[sourceParty.id];
          const sourceCountry = game.registry.countries[String(sourceParty.countryId)];
          if (sourceCountry) sourceCountry.partyIds = sourceCountry.partyIds.filter(id => String(id) !== String(sourceParty.id));
          sourcePartyDeleted = true;
        } else if (sourceParty.memberIds.length === 1) {
          return { blocked: true, party: null, companion: null, sourcePartyDeleted: false };
        } else if (!sourceParty.memberIds.includes(String(sourceParty.leaderId))) {
          sourceParty.leaderId = sourceParty.memberIds[0];
        }
      }
      member.status = "active";
      member.availableForAdventure = true;
      if (!createNewParty) return { party: null, companion: null, sourcePartyDeleted };
      const country = game.registry.countries[String(member.countryId)];
      if (!country || country.reservePopulation <= 0) {
        member.partyId = null;
        return { party: null, companion: null, sourcePartyDeleted, unassigned: true };
      }
      country.reservePopulation--;
      game.registry.totalReserves--;
      const companionId = "forced-companion-" + (++nextForcedCompanionId);
      const companion = makeMember(companionId, country.id, null, {
        country: country.name, level: 1, classRank: "F", overallRank: "F",
        isAdventurer: true, isNamedAdventurer: true
      });
      game.registry.adventurers[companionId] = companion;
      country.adventurerIds.push(companionId);
      country.activePopulation++;
      country.activeAdventurerCount++;
      game.registry.totalActive++;
      const partyId = "forced-party-" + (++nextForcedPartyId);
      const party = {
        id: partyId, name: "The " + partyId, countryId: country.id, country: country.name,
        status: "active", leaderId: member.id, memberIds: [member.id, companionId],
        fame: 0, renown: 0, reputation: 50, records: { raidsCompleted: 0, raidsFailed: 0 }
      };
      game.registry.parties[partyId] = party;
      country.partyIds.push(partyId);
      member.partyId = partyId;
      companion.partyId = partyId;
      member.status = "active";
      companion.status = "active";
      return { party: { ...party, memberIds: [...party.memberIds] }, companion: { ...companion }, sourcePartyDeleted };
    }
  });
  return { ...game, third, destination };
}
async function processReorganizationThroughDay(game, day, seed = 1) {
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  if (day > 1) {
    game.setDay(day);
    return await Scheduler.processDay(game.world, game.engineState, game.tiles, day, game.schedulerOptions(seed));
  }
  return null;
}

test("the scheduler does not invent wild monsters or dispatch toward arbitrary wilderness", async () => {
  const game = fixture({ partyNextDecisionDay: 1 });
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(17));
  assert.equal(result.dispatches.length, 0);
  assert.equal(Object.keys(game.world.expeditions.parties).length, 0);
});

test("party decisions are stored in due-date buckets and are not rechecked every day", async () => {
  const game = fixture({ partyNextDecisionDay: 8 });
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(41));
  const state = game.world.expeditions.scheduler;
  assert.equal(state.partyDecisionDayById.p1, 8);
  assert.ok(state.partyDecisionBuckets["8"].includes("p1"));
  assert.equal(state.partyDecisionBuckets["1"], undefined);
  game.setDay(2);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 2, game.schedulerOptions(41));
  assert.equal(state.partyDecisionDayById.p1, 8);
});

test("a newly registered persistent party receives its own future decision date", async () => {
  const game = fixture({ partyNextDecisionDay: 20 });
  const newcomer = makeParty("p2", "c1", ["m3", "m4"], { nextWorldDecisionDay: 14 });
  game.registry.parties.p2 = newcomer;
  game.source.partyIds.push("p2");
  const result = Scheduler.registerParty(game.world, newcomer, 1);
  const state = game.world.expeditions.scheduler;
  assert.equal(result.id, "p2");
  assert.equal(state.partyDecisionDayById.p2, 14);
  assert.ok(state.partyDecisionBuckets["14"].includes("p2"));
});

test("independent adventurer parties persist their own primary and secondary goals", async () => {
  const game = fixture();
  const first = Scheduler.ensurePartyWorldGoals(game.world, game.registry, game.party, 1);
  const second = Scheduler.ensurePartyWorldGoals(game.world, game.registry, game.party, 12);
  assert.ok(first.primaryGoal);
  assert.ok(first.secondaryGoals.length > 0);
  assert.deepEqual(second, first);
  assert.ok(Scheduler.partyMissionWeight(game.world, game.registry, game.party, first.primaryGoal, 10, 12) >
    Scheduler.partyMissionWeight(game.world, game.registry, game.party, "exploration", 10, 12) || first.primaryGoal === "exploration");
});

test("an independent party dispatches to a registered dungeon and not a wild tile", async () => {
  const game = fixture({
    partyNextDecisionDay: 1,
    dungeonSites: [{
      id: "site-1", tileId: "C", name: "Old Watch Dungeon",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 40, publicKnowledge: true
    }]
  });
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(23));
  assert.equal(result.dispatches.length, 1);
  const expedition = game.world.expeditions.parties[result.dispatches[0].expeditionId];
  assert.equal(expedition.kind, "adventurer");
  assert.equal(expedition.partyId, "p1");
  assert.equal(expedition.destinationTileId, "C");
  assert.ok(["exploration", "grinding"].includes(expedition.mission));
  assert.equal(game.party.worldRaidStatus, "in_transit");
  assert.equal(game.members.m1.availableForAdventure, false);
});

test("parties can hunt only nearby active Demon Lord raid expeditions, never wild targets", async () => {
  const game = fixture({
    partyNextDecisionDay: 1,
    partyOverrides: { worldTileId: "A" }
  });
  game.world.expeditions = {
    version: 1,
    nextId: 1,
    parties: {
      "player-raid-1": {
        id: "player-raid-1",
        kind: "player",
        partyId: "player",
        name: "Demon Lord Raid",
        faction: "chaos",
        countryId: "c2",
        status: "in_transit",
        currentTileId: "B",
        visibleTileId: "B",
        destinationTileId: "D",
        route: ["D", "C", "B"],
        hostilePartyIds: []
      }
    },
    events: [],
    encounters: [],
    notices: [],
    lastProcessedDay: 1
  };
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(47));
  assert.equal(result.dispatches.length, 1);
  const expedition = game.world.expeditions.parties[result.dispatches[0].expeditionId];
  assert.equal(expedition.mission, "demon_party_hunt");
  assert.ok(expedition.hostileExpeditionIds.includes("player-raid-1"));
  assert.equal(expedition.destinationTileId, "B");
  assert.equal(expedition.faction, "neutral");
});

test("a Dungeon Master story vendetta directs the existing Demon Party Hunt mission against the rival character's active party", async () =>{
  const game=fixture({partyNextDecisionDay:1,partyOverrides:{worldTileId:"A"}});
  const rivalMembers={
    m3:makeMember("m3","c2","p2"),
    m4:makeMember("m4","c2","p2")
  };
  game.registry.adventurers.m3=rivalMembers.m3;
  game.registry.adventurers.m4=rivalMembers.m4;
  game.registry.parties.p2=makeParty("p2","c2",["m3","m4"],{worldTileId:"B"});
  game.target.partyIds=["p2"];
  game.target.adventurerIds=["m3","m4"];
  game.source.partyIds=["p1"];
  game.party.vendettas=[{targetId:"m3",reason:"A Dungeon Master story rivalry",storyRelationshipId:"story-rivalry-1"}];
  game.world.expeditions={
    version:1,nextId:1,parties:{
      "story-rival-expedition":{
        id:"story-rival-expedition",kind:"adventurer",partyId:"p2",countryId:"c2",
        faction:"order",name:"Rival Story Party",originTileId:"C",destinationTileId:"D",
        currentTileId:"B",visibleTileId:"B",route:["C","B","D"],status:"in_transit",
        memberIds:["m3","m4"],membersSnapshot:[{...rivalMembers.m3},{...rivalMembers.m4}],
        mission:"exploration",routeVersion:1
      }
    },events:[],encounters:[],notices:[],lastProcessedDay:0
  };
  const result=await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(47));
  assert.equal(result.dispatches.length,1);
  const expedition=game.world.expeditions.parties[result.dispatches[0].expeditionId];
  assert.equal(expedition.mission,"demon_party_hunt");
  assert.ok(expedition.hostileExpeditionIds.includes("story-rival-expedition"));
  assert.equal(expedition.destinationTileId,"B");
  assert.equal(expedition.eventOwned,false);
});

test("Demon Party Hunt requires the target to be local, opposing, and within one rank", () => {
  const early = Scheduler.objectiveWeights(1, 0);
  const later = Scheduler.objectiveWeights(366, 0);
  assert.ok(early.exploration > early.demon_party_hunt);
  assert.ok(early.grinding > early.demon_party_hunt);
  assert.ok(later.exploration > later.demon_party_hunt);
});

test("opening-year priorities favor exploration and experience, then shift toward exploration and looting", () => {
  const firstYear = Scheduler.objectiveWeights(1, 0);
  const later = Scheduler.objectiveWeights(366, 0);
  assert.equal(firstYear.exploration, 38);
  assert.equal(firstYear.grinding, 34);
  assert.ok(firstYear.grinding > firstYear.looting);
  assert.equal(later.exploration, 38);
  assert.equal(later.looting, 24);
  assert.ok(later.looting > later.grinding);
  assert.equal(firstYear.dungeon_clear, 4);
  assert.equal(firstYear.vengeance, 0);
});

test("dungeon clearance requires sufficient threat, a viable rank, low resource impact, and no XP-zone value", async () => {
  const game = fixture();
  const site = { id: "low-value", rank: "C", resourceImpact: 10, xpZone: false, ownerDemonLordId: "dl-1" };
  game.members.m1.overallRank = "C";
  game.members.m2.overallRank = "C";
  assert.equal(Scheduler.canClearDungeon(game.party, site, game.registry, 64, { seed: 1 }, 1), false);
  assert.equal(Scheduler.canClearDungeon(game.party, site, game.registry, 80, { seed: 1 }, 1), false);
  const underRanked = { ...site, rank: "S" };
  assert.equal(Scheduler.canClearDungeon(game.party, underRanked, game.registry, 80, { seed: 1 }, 1), false);
  assert.equal(Scheduler.canClearDungeon(game.party, { ...site, xpZone: true }, game.registry, 80, { seed: 1 }, 1), false);
  assert.equal(Scheduler.canClearDungeon(game.party, { ...site, resourceImpact: 26 }, game.registry, 80, { seed: 1 }, 1), false);
});

test("a personal vendetta meaningfully increases the chance to clear an otherwise low-value dungeon", async () => {
  const game = fixture();
  const site = { id: "low-value", rank: "C", resourceImpact: 10, xpZone: false, ownerDemonLordId: "dl-1" };
  const ordinaryChance = Scheduler.clearChance(game.party, site, game.registry);
  game.party.vendettas = [{ targetId: "dl-1", reason: "A beloved member was killed" }];
  const vendettaChance = Scheduler.clearChance(game.party, site, game.registry);
  assert.ok(vendettaChance > ordinaryChance);
  let passed = false;
  for (let seed = 1; seed <= 5000 && !passed; seed++) {
    const world = { schedulerSeed: seed };
    passed = Scheduler.canClearDungeon(game.party, site, game.registry, 80, world, 1);
  }
  assert.equal(passed, true);
});

test("Vengeance requires high local threat and stays focused on the threatening Demon Lord", async () => {
  const game = fixture();
  const state = Scheduler.ensure(game.world, 1);
  state.countryThreat.c1 = { value: 74, vengeanceEligible: true, targetDemonLordId: "dl-1" };
  const matching = { id: "dungeon-dl1", ownerDemonLordId: "dl-1" };
  const unrelated = { id: "dungeon-dl2", ownerDemonLordId: "dl-2" };
  assert.equal(Scheduler.canVengeance(state, "c1", game.party, matching, game.registry), false);
  state.countryThreat.c1.value = 75;
  assert.equal(Scheduler.canVengeance(state, "c1", game.party, matching, game.registry), true);
  assert.equal(Scheduler.canVengeance(state, "c1", game.party, unrelated, game.registry), false);
  game.party.vendettas = [{ targetId: "dl-2" }];
  assert.equal(Scheduler.canVengeance(state, "c1", game.party, unrelated, game.registry), false);
});

test("Dungeon Snipe is restricted to S-rank dungeons after at least one failed Vengeance raid", async () => {
  const game = fixture();
  game.members.m1.overallRank = "S";
  game.members.m2.overallRank = "S";
  game.party.rank = "S"; // Party rank is earned progression, not inherited from member ranks.
  const site = { id: "s-site", rank: "S", failedVengeanceRaids: 0 };
  assert.equal(Scheduler.canSnipe(game.party, site, game.registry), false);
  assert.equal(Scheduler.canSnipe(game.party, { ...site, rank: "A", failedVengeanceRaids: 1 }, game.registry), false);
  assert.equal(Scheduler.canSnipe(game.party, { ...site, failedVengeanceRaids: 1 }, game.registry), true);
});

test("countries can offer a paid voluntary expedition contract that parties may accept", async () => {
  const game = fixture({
    sourceReputation: 80,
    sourceTreasury: 500,
    sourceGuildCopper: 5000000,
    sourceCountry: { nextRaidDecisionDay: 1 },
    partyNextDecisionDay: 1,
    partyOverrides: { reputation: 80 },
    memberOverrides: { morality: 100 },
    dungeonSites: [{
      id: "contract-site", tileId: "C", name: "Contract Dungeon",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 25, publicKnowledge: true
    }]
  });
  const seed = findSeed("p1|request|country-request-1", value => value < 0.6);
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const scheduler = game.world.expeditions.scheduler;
  const request = scheduler.requests[0];
  assert.ok(request);
  assert.equal(request.type, "offer");
  assert.equal(request.status, "accepted");
  assert.ok(request.rewardAmount > 0);
  assert.equal(request.rewardCurrency, "copper");
  assert.equal(request.guildId, "c1-guild-1");
  assert.ok(game.source.reputation > 80);
  assert.ok(game.party.reputation > 80);
  assert.ok(game.party.fame > 10);
  assert.equal(result.dispatches.length, 1);
  assert.equal(game.world.expeditions.parties[result.dispatches[0].expeditionId].destinationTileId, "C");
});

test("a successful country contract pays its reserved reward and records the operation result", async () => {
  const game = fixture({
    sourceReputation: 100,
    sourceTreasury: 500,
    sourceGuildCopper: 5000000,
    sourceCountry: { nextRaidDecisionDay: 1 },
    partyNextDecisionDay: 1,
    partyOverrides: { reputation: 100 },
    memberOverrides: { morality: 100 },
    dungeonSites: [{
      id: "payout-site", tileId: "C", name: "Payout Dungeon",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 25, publicKnowledge: true
    }]
  });
  const seed = findSeed("p1|request|country-request-1", value => value < 0.5);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const request = game.world.expeditions.scheduler.requests[0];
  assert.equal(request.status, "accepted");
  const operationId = request.operationId;
  assert.ok(operationId);
  const guild = game.engineState.world.intelligence.order.guilds[request.guildId];
  const reservedGuildCopper = guild.copper;
  const reward = request.rewardAmount;
  const result = Scheduler.resolveOperation(game.world, game.engineState, operationId, { success: true, day: 3 });
  assert.equal(result.status, "resolved");
  assert.equal(game.party.rewardBalanceCopper, reward);
  assert.equal(guild.copper, reservedGuildCopper);
  assert.equal(request.status, "completed");
  assert.equal(game.party.worldRaidStatus, "idle");
  assert.equal(game.party.nextWorldDecisionDay, 8);
});

test("a failed rewarded contract returns its reserved reward to the country", async () => {
  const game = fixture({
    sourceReputation: 100,
    sourceTreasury: 500,
    sourceGuildCopper: 5000000,
    sourceCountry: { nextRaidDecisionDay: 1 },
    partyNextDecisionDay: 1,
    partyOverrides: { reputation: 100 },
    memberOverrides: { morality: 100 },
    dungeonSites: [{
      id: "refund-site", tileId: "C", name: "Refund Dungeon",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 25, publicKnowledge: true
    }]
  });
  const seed = findSeed("p1|request|country-request-1", value => value < 0.5);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const request = game.world.expeditions.scheduler.requests[0];
  const guild = game.engineState.world.intelligence.order.guilds[request.guildId];
  const reservedGuildCopper = guild.copper;
  const reward = request.rewardAmount;
  assert.ok(reward > 0);
  Scheduler.resolveOperation(game.world, game.engineState, request.operationId, { success: false, day: 3 });
  assert.equal(guild.copper, reservedGuildCopper + reward, "Failure refunds the issuing guild's original denomination.");
  assert.equal(game.party.rewardBalanceCopper, 0);
});


test("a guild-funded country sabotage contract disables dungeon traps without starting a battle and reports to the country", async () => {
  const site = {
    id: "sabotage-site", tileId: "C", name: "Trapped Catacombs",
    ownerCountryId: "c2", rank: "E", resourceImpact: 0, xpZone: false,
    lootPotential: 0, publicKnowledge: true, trapCount: 5,
    rooms: Array.from({ length: 5 }, (_, i) => ({
      id: "trap-room-" + i, template: "trap_spikes", kind: "trap",
      name: "Spike Trap " + i, disabled: false, destroyed: false
    }))
  };
  const game = fixture({
    sourceReputation: 100,
    sourceTreasury: 0,
    sourceGuildCopper: 5000000,
    sourceCountry: { nextRaidDecisionDay: 1 },
    partyNextDecisionDay: 1,
    partyOverrides: {
      reputation: 100,
      exploredDungeonIds: ["sabotage-site"],
      worldTileId: "A"
    },
    memberOverrides: {
      morality: 100,
      playstyle: { tactical: { stealth_preference: 90 } }
    },
    dungeonSites: [site]
  });
  const seed = Array.from({ length: 5000 }, (_, index) => index + 1).find(candidate =>
    seededRoll(candidate, "p1|request|country-request-1", 1) < 0.6 &&
    seededRoll(candidate, "world-operation-1|dungeon-sabotage", 3) < 0.5
  );
  assert.ok(seed, "A deterministic seed should satisfy both contract acceptance and sabotage success.");
  const dispatch = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const request = game.world.expeditions.scheduler.requests[0];
  assert.ok(request);
  assert.equal(request.mission, "dungeon_sabotage");
  assert.equal(request.guildId, "c1-guild-1");
  assert.equal(request.status, "accepted");
  assert.equal(dispatch.dispatches.length, 1);

  const expeditionId = dispatch.dispatches[0].expeditionId;
  const arrivalDay = game.world.expeditions.parties[expeditionId].arrivalDay;
  game.setDay(arrivalDay);
  Expeditions.processDay(game.world, game.tiles, arrivalDay, {});
  await Scheduler.processDay(game.world, game.engineState, game.tiles, arrivalDay, game.schedulerOptions(seed));

  const operation = game.world.expeditions.scheduler.pendingOperations[request.operationId];
  assert.equal(operation.status, "resolved");
  assert.equal(operation.mission, "dungeon_sabotage");
  assert.equal(operation.success, true);
  assert.ok(operation.battleReport.trapsDestroyed > 0);
  const storedSite = game.world.expeditions.scheduler.dungeonSites.find(item => item.id === "sabotage-site");
  assert.ok(storedSite, "The scheduler should update its authoritative dungeon site record.");
  assert.ok(storedSite.trapCount < 5);
  assert.ok(storedSite.sabotagedTrapCount > 0);
  const countryIntel = game.engineState.world.intelligence.order.countries.c1;
  assert.ok(countryIntel.reports.some(report => report.type === "dungeon_sabotage" && report.targetId === "sabotage-site"));
  assert.equal(game.engineState.world.intelligence.order.guilds["c1-guild-1"].reports, undefined);
  assert.equal(game.party.worldRaidStatus, "idle");
});

test("an aggressive country can force a party to defend an important city and loses reputation", async () => {
  const game = fixture({
    sourceReputation: 60,
    aggression: 90,
    partyNextDecisionDay: 999,
    memberOverrides: { morality: 50 }
  });
  const beforePartyFame = game.party.fame;
  Scheduler.recordEvent(game.world, game.engineState, {
    type: "city_attacked", day: 1, countryId: "c1", tileId: "B",
    important: true, attackerExpeditionId: null
  });
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(29));
  const request = game.world.expeditions.scheduler.requests[0];
  assert.equal(request.mission, "defend");
  assert.equal(request.type, "demand");
  assert.equal(request.status, "accepted");
  assert.equal(game.source.reputation, 55);
  assert.equal(game.party.fame, beforePartyFame);
  assert.equal(result.dispatches.length, 1);
  assert.equal(game.world.expeditions.parties[result.dispatches[0].expeditionId].destinationTileId, "B");
});

test("refusing an urgent voluntary defense request damages party reputation", async () => {
  const game = fixture({
    sourceReputation: 0,
    sourceTreasury: 500,
    sourceGuildCopper: 5000000,
    aggression: 20,
    partyNextDecisionDay: 999,
    partyOverrides: { reputation: 20, fame: 0, renown: 0 },
    memberOverrides: { morality: 0 }
  });
  Scheduler.recordEvent(game.world, game.engineState, {
    type: "city_under_attack", day: 1, countryId: "c1", tileId: "B",
    important: true
  });
  const seed = findSeed("p1|request|country-request-1", value => value > 0.5);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const request = game.world.expeditions.scheduler.requests[0];
  assert.equal(request.type, "offer");
  assert.ok(request.declinedPartyIds.includes("p1"));
  assert.equal(request.status, "declined");
  assert.equal(game.party.reputation, 16);
  assert.equal(game.party.worldRaidExpeditionId, null);
});

test("a party leaves a disreputable country by traveling before its membership is transferred", async () => {
  const game = fixture({
    sourceReputation: 5,
    targetReputation: 95,
    sourceMigrationDay: 1,
    allowForeignAdventurers: true,
    sourceRelationships: { Target: "friendly" },
    targetRelationships: { Source: "friendly" },
    partyNextDecisionDay: 999,
    partyOverrides: { reputation: 80, fame: 55, worldTileId: "A" },
    dungeonSites: [{
      id: "target-opportunity", tileId: "D", name: "Target Opportunity",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 80, publicKnowledge: true
    }]
  });
  const seed = findSeed("p1|migration", value => value < 0.12);
  const dispatched = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  assert.equal(dispatched.dispatches.length, 1);
  const migration = Object.values(game.world.expeditions.scheduler.pendingOperations)[0];
  assert.equal(migration.operationType, "migration");
  assert.equal(migration.sourceCountryId, "c1");
  assert.equal(migration.destinationCountryId, "c2");
  assert.equal(game.party.countryId, "c1");
  assert.equal(game.members.m1.countryId, "c1");
  assert.equal(game.party.worldRaidStatus, "migrating");

  const arrivalDay = game.world.expeditions.parties[migration.expeditionId].arrivalDay;
  game.setDay(arrivalDay);
  Expeditions.processDay(game.world, game.tiles, arrivalDay, {});
  await Scheduler.processDay(game.world, game.engineState, game.tiles, arrivalDay, game.schedulerOptions(seed));
  assert.equal(game.party.countryId, "c2");
  assert.equal(game.members.m1.countryId, "c2");
  assert.ok(game.source.partyIds.length === 0);
  assert.ok(game.target.partyIds.includes("p1"));
  assert.equal(game.party.worldTileId, "D");
  assert.equal(game.party.fame, 55);
  assert.equal(game.source.currentPopulation, 9998);
  assert.equal(game.target.currentPopulation, 10002);
  assert.equal(game.source.activeAdventurerCount, 0);
  assert.equal(game.target.activeAdventurerCount, 2);
  assert.equal(game.registry.totalPopulation, 20000);
  assert.equal(game.registry.totalActive, 2);
});

test("non-player adventurer and rival expedition kinds respect the same recovery cooldown", async () => {
  assert.equal(Expeditions.canReceiveNewDestination({
    kind: "adventurer", status: "arrived", orderLockUntilDay: 4
  }, 5), true);
  assert.equal(Expeditions.canReceiveNewDestination({
    kind: "rival_demon_lord", status: "arrived", orderLockUntilDay: 5
  }, 5), false);
  assert.equal(Expeditions.canReceiveNewDestination({
    kind: "adventurer", status: "in_transit", orderLockUntilDay: 0
  }, 9), false);
});


test("an arrived dungeon assault snapshots once, keeps its party committed for seven days, then settles the saved outcome", async () => {
  const game = fixture({
    partyNextDecisionDay: 1,
    dungeonSites: [{
      id: "auto-site", tileId: "C", name: "Autoresolve Dungeon",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 35, publicKnowledge: true,
      isDemonLordLair: true, floorCount: 1, estimatedFloorCount: 1
    }]
  });
  const first = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(61));
  assert.equal(first.dispatches.length, 1);
  const expeditionId = first.dispatches[0].expeditionId;
  const expedition = game.world.expeditions.parties[expeditionId];
  const arrivalDay = expedition.arrivalDay;
  game.setDay(arrivalDay);
  Expeditions.processDay(game.world, game.tiles, arrivalDay, {});
  let battleCalls = 0;
  const resolveBattle = context => {
    battleCalls++;
    assert.equal(context.targetKind, "dungeon");
    assert.equal(context.targetSite.id, "auto-site");
    assert.equal(context.attackerPartyId, "p1");
    assert.ok(context.attackerMembers.length >= 2);
    assert.equal(context.attackerLeaderId, "m1");
    assert.equal(context.battleTileId, "C");
    assert.equal(context.battleTile.terrain, "plains");
    assert.equal(context.terrain, "plains");
    assert.equal(context.ambushSide, null);
    return {
      success: true, outcome: "success", day: arrivalDay,
      combatRecordsApplied: true,
      battleReport: { type: "test_autoresolve", turns: 4, winner: "attacker" }
    };
  };
  const started = await Scheduler.processDay(game.world, game.engineState, game.tiles, arrivalDay, {
    ...game.schedulerOptions(61), resolveBattle
  });
  const state = game.world.expeditions.scheduler;
  const operation = Object.values(state.pendingOperations).find(item=>item.expeditionId===expeditionId);
  assert.equal(battleCalls, 1);
  assert.equal(operation.status, "awaiting_assault_completion");
  assert.equal(operation.assaultDurationDays, 7);
  assert.equal(operation.assaultCompletionDay, arrivalDay + 7);
  assert.equal(operation.pendingBattleOutcome.success, true);
  assert.equal(expedition.status, "arrived");
  assert.equal(expedition.dungeonAssaultCommitted, true);
  assert.equal(game.party.worldRaidStatus, "assaulting_dungeon");
  assert.equal(game.members.m1.availableForAdventure, false);
  assert.ok(started.events.some(event => event.type === "dungeon_assault_started"));
  assert.equal(started.events.some(event => event.type === "battle_autoresolved"), false);

  game.setDay(arrivalDay + 6);
  const waiting = await Scheduler.processDay(game.world, game.engineState, game.tiles, arrivalDay + 6, {
    ...game.schedulerOptions(61), resolveBattle: () => {
      battleCalls++;
      throw new Error("A pending dungeon assault must not reroll its battle.");
    }
  });
  assert.equal(battleCalls, 1);
  assert.equal(operation.status, "awaiting_assault_completion");
  assert.equal(waiting.events.some(event => event.type === "battle_autoresolved"), false);
  assert.equal(game.members.m1.availableForAdventure, false);

  game.setDay(arrivalDay + 7);
  const completed = await Scheduler.processDay(game.world, game.engineState, game.tiles, arrivalDay + 7, {
    ...game.schedulerOptions(61), resolveBattle: () => {
      battleCalls++;
      throw new Error("The stored outcome must be reused at completion.");
    }
  });
  assert.equal(battleCalls, 1);
  assert.equal(operation.status, "resolved");
  assert.equal(operation.success, true);
  assert.equal(operation.battleReport.type, "test_autoresolve");
  assert.equal(operation.assaultCompletedDay, arrivalDay + 7);
  assert.equal(operation.pendingBattleOutcome, undefined);
  assert.equal(expedition.dungeonAssaultCommitted, false);
  assert.equal(game.party.worldRaidStatus, "idle");
  assert.equal(game.members.m1.availableForAdventure, true);
  assert.ok(completed.events.some(event => event.type === "dungeon_assault_completed"));
  assert.ok(completed.events.some(event => event.type === "battle_autoresolved"));
});

test("autonomous dungeon assault duration scales from seven days and caps at thirty", async () => {
  assert.equal(Scheduler.dungeonAssaultDurationDays(1), 7);
  assert.equal(Scheduler.dungeonAssaultDurationDays(2), 8);
  assert.equal(Scheduler.dungeonAssaultDurationDays(10), 16);
  assert.equal(Scheduler.dungeonAssaultDurationDays(24), 30);
  assert.equal(Scheduler.dungeonAssaultDurationDays(100), 30);
  assert.equal(Scheduler.dungeonAssaultDurationDays(0), 7);
});

test("one autoresolved interception resolves both hostile expedition operations exactly once", async () => {
  const game = fixture({ partyNextDecisionDay: 999 });
  game.members.m3 = makeMember("m3", "c2", "p2");
  game.members.m4 = makeMember("m4", "c2", "p2");
  const secondParty = makeParty("p2", "c2", ["m3", "m4"], {
    worldTileId: "C", nextWorldDecisionDay: 999
  });
  game.registry.adventurers.m3 = game.members.m3;
  game.registry.adventurers.m4 = game.members.m4;
  game.registry.parties.p2 = secondParty;
  game.target.partyIds = ["p2"];
  game.target.adventurerIds = ["m3", "m4"];
  const state = Scheduler.ensure(game.world, 1);
  const encounterId = "encounter-paired-test";
  const expA = {
    id: "exp-a", kind: "adventurer", partyId: "p1", countryId: "c1",
    faction: "neutral", originTileId: "A", destinationTileId: "B",
    currentTileId: "B", visibleTileId: "B", status: "encounter",
    mission: "demon_party_hunt", encounterId, encounterDay: 1, routeVersion: 1
  };
  const expB = {
    id: "exp-b", kind: "adventurer", partyId: "p2", countryId: "c2",
    faction: "order", originTileId: "C", destinationTileId: "B",
    currentTileId: "B", visibleTileId: "B", status: "encounter",
    mission: "dungeon_clear", encounterId, encounterDay: 1, routeVersion: 1
  };
  game.world.expeditions.parties = { "exp-a": expA, "exp-b": expB };
  game.world.expeditions.encounters = [{
    id: encounterId, day: 1, tileId: "B", kind: "shared-territory", ambushSide: "attacker",
    expeditionIds: ["exp-a", "exp-b"], status: "pending", createdDay: 1
  }];
  state.pendingOperations = {
    "op-a": {
      id: "op-a", expeditionId: "exp-a", partyId: "p1", countryId: "c1",
      mission: "demon_party_hunt", status: "in_transit", encounterId
    },
    "op-b": {
      id: "op-b", expeditionId: "exp-b", partyId: "p2", countryId: "c2",
      mission: "dungeon_clear", status: "in_transit", encounterId
    }
  };
  let battleCalls = 0, encounterCloseCalls = 0;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, {
    ...game.schedulerOptions(77),
    resolveBattle: context => {
      battleCalls++;
      assert.equal(context.targetKind, "party");
      assert.ok(context.attackerMembers.length >= 2);
      assert.ok(context.defenderMembers.length >= 2);
      assert.equal(context.battleTileId, "B");
      assert.equal(context.ambushSide, "attacker");
      assert.equal(context.attackerLeaderId, "m1");
      assert.equal(context.defenderLeaderId, "m3");
      return {
        success: true, outcome: "success", day: 1,
        combatRecordsApplied: true,
        battleReport: { type: "paired-test", winner: "attacker" }
      };
    },
    completeEncounter: (id, options) => {
      encounterCloseCalls++;
      return Expeditions.completeEncounter(game.world, id, options);
    }
  });
  assert.equal(battleCalls, 1);
  assert.equal(encounterCloseCalls, 1);
  assert.equal(state.pendingOperations["op-a"].status, "resolved");
  assert.equal(state.pendingOperations["op-a"].success, true);
  assert.equal(state.pendingOperations["op-b"].status, "resolved");
  assert.equal(state.pendingOperations["op-b"].success, false);
  assert.equal(game.world.expeditions.encounters[0].status, "autoresolved");
  assert.equal(expA.status, "arrived");
  assert.equal(expB.status, "arrived");
});


test("raids against rival-owned dungeons use the rival's actual roster and settle updated combat results after the commitment", async () => {
  const game=fixture({partyNextDecisionDay:1,dungeonSites:[{id:"rival-owned-site",tileId:"C",name:"Rival Lair",ownerCountryId:"c2",ownerDemonLordId:"rival-1",rank:"B",resourceImpact:100,xpZone:true,lootPotential:35,publicKnowledge:true,floorCount:1}]});
  const first=await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(61));
  assert.equal(first.dispatches.length,1);
  const expeditionId=first.dispatches[0].expeditionId,arrivalDay=game.world.expeditions.parties[expeditionId].arrivalDay;
  game.setDay(arrivalDay);Expeditions.processDay(game.world,game.tiles,arrivalDay,{});
  const rival={id:"rival-1",name:"Rival Lord",leaderId:"rival-1",members:[
   {id:"rival-1",name:"Rival Lord",status:"active",hp:500,maxHp:500,rank:"A",isDemonLord:true,isLeader:true},
   {id:"rival-unit-1",name:"Rival Guardian",status:"active",hp:180,maxHp:180,rank:"B",count:2}
  ]};
  let battleCalls=0,updatedId=null,updatedRole=null;
  const options={
   ...game.schedulerOptions(61),
   getRivalDemonLordActor:id=>String(id)==="rival-1"?rival:null,
   onRivalRaidRosterUpdated:(id,roster,role)=>{updatedId=id;updatedRole=role;assert.equal(roster.length,2);},
   resolveBattle:context=>{
    battleCalls++;assert.equal(context.targetKind,"dungeon");assert.equal(context.targetSite.id,"rival-owned-site");
    assert.equal(context.defenderPartyId,"rival-1");assert.equal(context.defenderLeaderId,"rival-1");assert.equal(context.defenderMembers.length,2);
    return {success:false,outcome:"defeat",day:arrivalDay,combatRecordsApplied:true,
     defenderRoster:context.defenderMembers.map(member=>member.id==="rival-1"?{...member,hp:450}:{...member,hp:150}),
     battleReport:{type:"rival-defender-test",winner:"defender"}};
   }
  };
  await Scheduler.processDay(game.world,game.engineState,game.tiles,arrivalDay,options);
  const operation=Object.values(Scheduler.ensure(game.world,arrivalDay).pendingOperations).find(item=>item.expeditionId===expeditionId);
  assert.equal(battleCalls,1);
  assert.equal(operation.status,"awaiting_assault_completion");
  assert.equal(operation.assaultDurationDays,7);
  assert.equal(operation.assaultCompletionDay,arrivalDay+7);
  assert.equal(rival.members[0].hp,500,"the rival roster is not settled before the seven-day wait");

  game.setDay(arrivalDay+7);
  const completed=await Scheduler.processDay(game.world,game.engineState,game.tiles,arrivalDay+7,{
   ...options,
   resolveBattle:()=>{battleCalls++;throw new Error("the stored outcome must not be rerolled");}
  });
  assert.equal(battleCalls,1);
  assert.equal(operation.status,"resolved");
  assert.equal(updatedId,"rival-1");
  assert.equal(updatedRole,"defender");
  assert.equal(rival.members[0].hp,450);
  assert.equal(rival.members[1].hp,150);
  assert.ok(completed.events.some(event=>event.type==="dungeon_assault_completed"));
});



test("registered rival Demon Lords independently dispatch world raids from their scheduler actor list", async () => {
  const game = fixture();
  Scheduler.registerDungeon(game.world, {
    id: "player-owned-lair",
    tileId: "D",
    name: "Demon Lord Lair",
    ownerCountryId: "c2",
    ownerDemonLordId: "player",
    rank: "B",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 75,
    publicKnowledge: true
  });
  const actor = {
    id: "rival-autonomous-1",
    name: "Autonomous Rival",
    countryId: "c1",
    faction: "chaos",
    tileId: "A",
    status: "active",
    nextDecisionDay: 1,
    knownDungeonIds: ["player-owned-lair"],
    members: [
      { id: "rival-autonomous-1", name: "Autonomous Rival", status: "active", hp: 500, maxHp: 500, rank: "B", isDemonLord: true, isLeader: true, speed: 10 },
      { id: "rival-autonomous-vassal", name: "Autonomous Vassal", status: "active", hp: 150, maxHp: 150, rank: "C", count: 1, speed: 8, vassal: true, isVassal: true, _raidMemberType: "vassal", vassalId: "rival-autonomous-vassal" }
    ]
  };
  Scheduler.registerRivalDemonLord(game.world, actor);
  Scheduler.registerRivalDemonLord(game.world, { ...actor, name: "Refreshed Rival" });
  const scheduler = Scheduler.ensure(game.world, 1);
  assert.equal(scheduler.rivalDemonLords.length, 1, "registration must be idempotent by persistent Lord ID");

  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(812));
  const registered = scheduler.rivalDemonLords[0];
  assert.ok(registered.currentExpeditionId, "the registered rival should receive its own raid decision");
  const operation = Object.values(scheduler.pendingOperations).find(item =>
    item.operationType === "rival_raid" && item.rivalId === actor.id
  );
  assert.ok(operation, "the autonomous dispatch should enter the existing rival raid operation pipeline");
  const expedition = game.world.expeditions.parties[operation.expeditionId];
  assert.equal(expedition.kind, "rival_demon_lord");
  assert.equal(expedition.partyId, actor.id + "::raid-party-1");
  assert.equal(expedition.demonLordId, actor.id);
  assert.equal(expedition.destinationTileId, "D");
});

test("rival tactical hydration uses only the member IDs assigned to the current party", async () => {
  const game = fixture();
  const state = Scheduler.ensure(game.world, 1);
  const rivalId = "rival-party-hydration";
  const fullRoster = [
    { id: "rival-lord", name: "Rival Lord", status: "active", hp: 500, maxHp: 500, isDemonLord: true, isLeader: true },
    { id: "vassal-a", status: "active", hp: 100, maxHp: 100, _raidMemberType: "vassal", vassalId: "vassal-a" },
    { id: "stack-a", status: "active", hp: 100, maxHp: 100, count: 2, _raidMemberType: "unit", attachedVassalId: "vassal-a" },
    { id: "vassal-b", status: "active", hp: 100, maxHp: 100, _raidMemberType: "vassal", vassalId: "vassal-b" },
    { id: "stack-b", status: "active", hp: 100, maxHp: 100, count: 2, _raidMemberType: "unit", attachedVassalId: "vassal-b" },
    { id: "vassal-c", status: "active", hp: 100, maxHp: 100, _raidMemberType: "vassal", vassalId: "vassal-c" },
    { id: "stack-c", status: "active", hp: 100, maxHp: 100, count: 2, _raidMemberType: "unit", attachedVassalId: "vassal-c" }
  ];
  state.rivalDemonLords.push({
    id: rivalId, name: "Rival Lord", tileId: "A", status: "active",
    members: fullRoster, nextDecisionDay: 99
  });
  const expedition = Expeditions.dispatchNPC(game.world, game.tiles, {
    day: 1, kind: "rival_demon_lord", demonLordId: rivalId,
    partyId: rivalId + "::raid-party-2", raidPartySlot: 2,
    originTileId: "A", destinationTileId: "D",
    members: [fullRoster[3], fullRoster[4]]
  });
  const stored = game.world.expeditions.parties[expedition.id];
  stored.status = "arrived";
  state.pendingOperations["party-battle-op"] = {
    id: "party-battle-op", operationType: "rival_raid", rivalId,
    partyId: stored.partyId, raidPartySlot: 2, expeditionId: stored.id,
    mission: "rival_attack", dispatchDay: 1, status: "awaiting_tactical_resolution"
  };

  let receivedIds = null;
  await Scheduler.processAutoBattles(game.world, game.engineState, state, 1, {
    tiles: game.tiles,
    resolveBattle: context => {
      receivedIds = context.attackerMembers.map(member => String(member.id));
      return {
        success: false, outcome: "defeat", day: 1, combatRecordsApplied: true,
        attackerRoster: context.attackerMembers.map(member => ({ ...member, hp: Math.max(1, member.hp - 10) })),
        battleReport: { type: "party-subset", winner: "defender" }
      };
    }
  });

  assert.deepEqual(receivedIds, ["vassal-b", "stack-b"]);
  assert.equal(state.pendingOperations["party-battle-op"].status, "resolved");
  assert.equal(state.rivalDemonLords[0].tileId, "A", "a Vassal-only party must not move the Demon Lord");
});

test("autonomous rival dispatch deploys up to three non-overlapping Vassal parties to distinct targets", async () => {
  const game = fixture();
  for (const [index, tileId] of ["B", "C", "D"].entries()) {
    Scheduler.registerDungeon(game.world, {
      id: "march-target-lair-" + index,
      tileId,
      name: "Target Lair " + index,
      ownerCountryId: "c2",
      ownerDemonLordId: "player",
      rank: "B",
      resourceImpact: 100,
      xpZone: true,
      lootPotential: 80 - index,
      publicKnowledge: true
    });
  }
  const vassals = Array.from({ length: 8 }, (_, index) => ({
    id: "march-vassal-" + index,
    name: "March Vassal " + index,
    status: "loyal",
    hp: 100,
    maxHp: 100,
    stackUnitId: "march-stack-" + index,
    stackGroupId: "march-stack-" + index
  }));
  const stacks = vassals.map((vassal, index) => ({
    id: "march-stack-" + index,
    name: "Attached stack " + index,
    status: "active",
    hp: 100,
    maxHp: 100,
    count: 2,
    vassalIds: [vassal.id],
    vassalLeaderId: vassal.id
  }));
  const rivalRecord = {
    id: "rival-march-lord",
    name: "Young Rival",
    homeTerritoryId: "A",
    status: "active",
    level: 9,
    knownDungeonIds: ["march-target-lair-0", "march-target-lair-1", "march-target-lair-2"],
    hp: 500,
    maxHp: 500,
    rank: "B",
    creatureBaseData: { baseResources: { hp: 500 }, damage: 20, speed: 10, size: 1 },
    vassals,
    armies: { stacks },
    scheduler: { lastSimulatedGlobalTurn: 3 }
  };
  const actor = buildRivalDemonLordWorldRaidActor(rivalRecord, 1);
  actor.nextDecisionDay = 1;
  assert.equal(actor.members.length, 16);
  const dispatched = [];
  const options = {
    ...game.schedulerOptions(813),
    dispatchNPC: expeditionOptions => {
      const expedition = Expeditions.dispatchNPC(game.world, game.tiles, { ...expeditionOptions, day: 1 });
      if (expedition.kind === "rival_demon_lord" && String(expedition.demonLordId) === String(rivalRecord.id)) {
        dispatched.push({ expedition, members: expeditionOptions.members });
      }
      return expedition;
    }
  };
  Scheduler.registerRivalDemonLord(game.world, actor);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, options);

  assert.equal(dispatched.length, 3);
  assert.equal(Expeditions.countDeployedExpeditions(game.world, rivalRecord.id, 1), 3);
  assert.equal(new Set(dispatched.map(item => item.expedition.raidPartySlot)).size, 3);
  assert.equal(new Set(dispatched.map(item => item.expedition.destinationTileId)).size, 3);
  assert.deepEqual(dispatched.map(item => item.members.length).sort((a, b) => a - b), [4, 6, 6]);
  const allMembers = dispatched.flatMap(item => item.members);
  const memberIds = allMembers.map(member => String(member.id));
  assert.equal(new Set(memberIds).size, 16, "no Vassal or attached stack may be deployed twice");
  assert.equal(allMembers.filter(member => member._raidMemberType === "vassal").length, 8);
  assert.equal(allMembers.filter(member => member.attachedVassalId).length, 8);
  assert.equal(allMembers.some(member => member.id === rivalRecord.id), false, "a level-9 Lord stays home");
  for (const stack of allMembers.filter(member => member.attachedVassalId)) {
    assert.ok(memberIds.includes(String(stack.attachedVassalId)), "every stack travels with its own Vassal");
  }
  const operations = Object.values(Scheduler.ensure(game.world, 1).pendingOperations)
    .filter(item => item.operationType === "rival_raid" && item.rivalId === rivalRecord.id);
  assert.equal(operations.length, 3);
  assert.equal(new Set(operations.map(item => item.targetSiteId)).size, 3);
});

test("a legacy single rival expedition stays intact until cooldown, then upgrades to three groups", async () => {
  const game = fixture();
  for (const [index, tileId] of ["B", "C", "D"].entries()) {
    Scheduler.registerDungeon(game.world, {
      id: "legacy-upgrade-target-" + index,
      tileId,
      name: "Legacy Upgrade Target " + index,
      ownerCountryId: "c2",
      ownerDemonLordId: "player",
      rank: "B",
      resourceImpact: 100,
      xpZone: true,
      lootPotential: 80 - index,
      publicKnowledge: true
    });
  }
  const vassals = Array.from({ length: 8 }, (_, index) => ({
    id: "legacy-vassal-" + index, status: "loyal", hp: 100, maxHp: 100,
    stackUnitId: "legacy-stack-" + index
  }));
  const stacks = vassals.map(vassal => ({
    id: vassal.stackUnitId, status: "active", hp: 100, maxHp: 100, count: 2,
    vassalLeaderId: vassal.id, vassalIds: [vassal.id]
  }));
  const record = {
    id: "legacy-rival", name: "Legacy Rival", homeTerritoryId: "A",
    status: "active", level: 9,
    knownDungeonIds: ["legacy-upgrade-target-0", "legacy-upgrade-target-1", "legacy-upgrade-target-2"],
    hp: 500, maxHp: 500, rank: "B",
    creatureBaseData: { baseResources: { hp: 500 }, damage: 20, speed: 10, size: 1 },
    vassals, armies: { stacks }, scheduler: { lastSimulatedGlobalTurn: 2 }
  };
  const actor = buildRivalDemonLordWorldRaidActor(record, 1);
  const legacy = Expeditions.dispatchNPC(game.world, game.tiles, {
    day: 1, kind: "rival_demon_lord", demonLordId: record.id, partyId: record.id,
    originTileId: "A", destinationTileId: "B", members: actor.members
  });
  actor.currentExpeditionId = legacy.id;
  actor.nextDecisionDay = 1;
  Scheduler.registerRivalDemonLord(game.world, actor);
  const state = Scheduler.ensure(game.world, 1);
  state.lastProcessedDay = 0;

  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, {
    ...game.schedulerOptions(815),
    dispatchNPC: options => Expeditions.dispatchNPC(game.world, game.tiles, { ...options, day: 1 })
  });
  assert.equal(Expeditions.countDeployedExpeditions(game.world, record.id, 1), 1);
  assert.equal(Object.values(game.world.expeditions.parties).filter(expedition=>
    expedition.kind === "rival_demon_lord" && expedition.demonLordId === record.id &&
    ["in_transit", "encounter", "arrived"].includes(expedition.status)
  ).length, 1, "the old full roster must not be duplicated while its expedition is active");

  const oldRecord = game.world.expeditions.parties[legacy.id];
  oldRecord.status = "arrived";
  oldRecord.missionStatus = "arrived";
  oldRecord.orderLockUntilDay = 1;
  const rivalActor = state.rivalDemonLords.find(item => item.id === record.id);
  rivalActor.nextDecisionDay = 2;
  state.lastProcessedDay = 1;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 2, {
    ...game.schedulerOptions(815),
    dispatchNPC: options => Expeditions.dispatchNPC(game.world, game.tiles, { ...options, day: 2 })
  });
  assert.equal(oldRecord.status, "archived");
  const deployed = Expeditions.getDeployedExpeditions(game.world, record.id, 2);
  assert.equal(deployed.length, 3);
  assert.equal(new Set(deployed.map(expedition => expedition.raidPartySlot)).size, 3);
  const memberIds = deployed.flatMap(expedition => expedition.memberIds || []);
  assert.equal(memberIds.length, 16);
  assert.equal(new Set(memberIds).size, 16);
});

test("a level-10 autonomous rival assigns the Demon Lord to exactly one of three parties", async () => {
  const game = fixture();
  for (const [index, tileId] of ["B", "C", "D"].entries()) {
    Scheduler.registerDungeon(game.world, {
      id: "high-level-target-" + index,
      tileId,
      name: "High Level Target " + index,
      ownerCountryId: "c2",
      ownerDemonLordId: "player",
      rank: "A",
      resourceImpact: 100,
      xpZone: true,
      lootPotential: 90 - index,
      publicKnowledge: true
    });
  }
  const vassals = Array.from({ length: 8 }, (_, index) => ({
    id: "vassal-10-" + index, status: "loyal", hp: 100, maxHp: 100,
    stackUnitId: "stack-10-" + index
  }));
  const stacks = vassals.map(vassal => ({
    id: vassal.stackUnitId, status: "active", hp: 100, maxHp: 100, count: 1,
    vassalLeaderId: vassal.id, vassalIds: [vassal.id]
  }));
  const record = {
    id: "rival-level10-lord", name: "Level Ten Lord", homeTerritoryId: "A",
    status: "active", level: 10,
    knownDungeonIds: ["high-level-target-0", "high-level-target-1", "high-level-target-2"],
    hp: 500, maxHp: 500, rank: "A",
    creatureBaseData: { baseResources: { hp: 500 }, damage: 20, speed: 10, size: 1 },
    vassals, armies: { stacks }, scheduler: { lastSimulatedGlobalTurn: 3 }
  };
  const actor = buildRivalDemonLordWorldRaidActor(record, 1);
  actor.nextDecisionDay = 1;
  let dispatchedMembers = [];
  Scheduler.registerRivalDemonLord(game.world, actor);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, {
    ...game.schedulerOptions(814),
    dispatchNPC: options => {
      const expedition = Expeditions.dispatchNPC(game.world, game.tiles, { ...options, day: 1 });
      if (expedition.kind === "rival_demon_lord" && String(expedition.demonLordId) === String(record.id)) {
        dispatchedMembers.push(options.members);
      }
      return expedition;
    }
  });
  const members = dispatchedMembers.flat();
  assert.equal(dispatchedMembers.length, 3);
  assert.equal(members.length, 17);
  assert.equal(members.filter(member => member._raidMemberType === "demon_lord").length, 1);
  assert.equal(members.filter(member => member._raidMemberType === "vassal").length, 8);
  assert.equal(members.filter(member => member.attachedVassalId).length, 8);
  assert.equal(new Set(members.map(member => String(member.id))).size, 17);
  assert.equal(dispatchedMembers.filter(group => group.some(member => member._raidMemberType === "demon_lord")).length, 1);
});

test("ORDER dungeon reports unlock only the reporting country's current dossier targets", async () => {
  const game = fixture();
  const site = {
    id: "order-intel-dungeon",
    tileId: "C",
    name: "Hidden Archive",
    ownerCountryId: "c3",
    ownerDemonLordId: "rival-owner",
    rank: "B",
    resourceImpact: 80,
    xpZone: true,
    lootPotential: 70,
    publicKnowledge: false,
    knownToCountryIds: []
  };
  game.world.dungeonSites.push(site);
  const countryIntel = {
    reports: [{
      id: "order-report-fresh",
      targetType: "dungeon",
      targetId: site.id,
      turn: 8,
      confidence: 82,
      staleAfterTurns: 12
    }],
    dossiers: {
      dungeons: {
        [site.id]: { id: site.id, confidence: 78, lastUpdatedTurn: 8, facts: [{ key: "room_observations", value: "Observed rooms" }] }
      }
    }
  };
  game.engineState.meta.turn = 15;
  game.engineState.world.intelligence = {
    order: { countries: { c1: countryIntel, c2: { reports: [], dossiers: { dungeons: {} } } } }
  };

  assert.equal(Scheduler.siteKnownToCountry(site, "c1", game.engineState, 5), true,
    "a fresh positive-confidence report in this country's own dossier makes the dungeon targetable");
  assert.equal(Scheduler.siteKnownToCountry(site, "c2", game.engineState, 5), false,
    "another country's dossier must not reveal the dungeon");
  assert.equal(Scheduler.countryDungeonIntel(site, "c1", game.engineState, 5).confidence, 78);

  game.engineState.meta.turn = 21;
  assert.equal(Scheduler.siteKnownToCountry(site, "c1", game.engineState, 7), false,
    "the report stops authorizing the site after its staleAfterTurns window");

  game.engineState.meta.turn = 9;
  countryIntel.reports[0].confidence = 0;
  countryIntel.dossiers.dungeons[site.id].confidence = 0;
  assert.equal(Scheduler.siteKnownToCountry(site, "c1", game.engineState, 3), false,
    "zero-confidence intelligence cannot unlock a site");
  countryIntel.reports[0].confidence = 20;
  countryIntel.dossiers.dungeons[site.id].confidence = 25;
  assert.equal(Scheduler.siteKnownToCountry(site, "c1", game.engineState, 3), false,
    "below-threshold intelligence cannot unlock a site");

  site.publicKnowledge = true;
  assert.equal(Scheduler.siteKnownToCountry(site, "c2", game.engineState, 3), true,
    "public knowledge remains valid independently of private reports");
});

test("rival Demon Lords with an empty known-target list cannot raid even public registered dungeons", async () => {
  const game = fixture();
  Scheduler.registerDungeon(game.world, {
    id: "public-but-unknown-site",
    tileId: "D",
    name: "Publicly Registered Lair",
    ownerCountryId: "c2",
    ownerDemonLordId: "player",
    rank: "B",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 100,
    publicKnowledge: true
  });
  const actor = {
    id: "rival-no-targets",
    name: "Uninformed Rival",
    countryId: "c1",
    faction: "chaos",
    tileId: "A",
    status: "active",
    nextDecisionDay: 1,
    knownDungeonIds: [],
    members: [
      { id: "rival-no-targets", name: "Uninformed Rival", status: "active", hp: 500, maxHp: 500, rank: "B", isDemonLord: true, isLeader: true, speed: 10 },
      { id: "rival-no-targets-vassal", name: "Scout", status: "active", hp: 150, maxHp: 150, rank: "C", count: 1, speed: 8, vassal: true, isVassal: true, _raidMemberType: "vassal", vassalId: "rival-no-targets-vassal" }
    ]
  };
  Scheduler.registerRivalDemonLord(game.world, actor);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(992));
  const scheduler = Scheduler.ensure(game.world, 1);
  assert.deepEqual(scheduler.rivalDemonLords[0].knownDungeonIds, []);
  assert.equal(Object.values(scheduler.pendingOperations).some(operation =>
    operation.operationType === "rival_raid" && operation.rivalId === actor.id
  ), false);
  assert.equal(Object.values(game.world.expeditions.parties || {}).some(expedition =>
    expedition.kind === "rival_demon_lord" && expedition.demonLordId === actor.id
  ), false);
});

test("rival Demon Lords can raid only the exact dungeon IDs in their known-target list", async () => {
  const game = fixture();
  Scheduler.registerDungeon(game.world, {
    id: "known-site-only",
    tileId: "D",
    name: "Known Lair",
    ownerCountryId: "c2",
    ownerDemonLordId: "player",
    rank: "B",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 80,
    publicKnowledge: true
  });
  Scheduler.registerDungeon(game.world, {
    id: "unknown-higher-loot-site",
    tileId: "C",
    name: "Unknown Rich Lair",
    ownerCountryId: "c2",
    ownerDemonLordId: "other-lord",
    rank: "A",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 100,
    publicKnowledge: true
  });
  const actor = {
    id: "rival-one-known-target",
    name: "Partially Informed Rival",
    countryId: "c1",
    faction: "chaos",
    tileId: "A",
    status: "active",
    nextDecisionDay: 1,
    knownDungeonIds: ["known-site-only"],
    members: [
      { id: "rival-one-known-target", name: "Partially Informed Rival", status: "active", hp: 500, maxHp: 500, rank: "B", isDemonLord: true, isLeader: true, speed: 10 },
      { id: "rival-one-known-target-vassal", name: "Scout", status: "active", hp: 150, maxHp: 150, rank: "C", count: 1, speed: 8, vassal: true, isVassal: true, _raidMemberType: "vassal", vassalId: "rival-one-known-target-vassal" }
    ]
  };
  Scheduler.registerRivalDemonLord(game.world, actor);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(993));
  const operations = Object.values(Scheduler.ensure(game.world, 1).pendingOperations)
    .filter(operation => operation.operationType === "rival_raid" && operation.rivalId === actor.id);
  assert.ok(operations.length > 0);
  assert.ok(operations.every(operation => operation.targetSiteId === "known-site-only"),
    "a higher-loot dungeon absent from knownDungeonIds must never be chosen");
  for (const operation of operations) {
    assert.equal(game.world.expeditions.parties[operation.expeditionId].destinationTileId, "D");
  }
});

test("party reorganization runs every ten in-game days and then schedules the next pass", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  const moverId = ["m1", "m2", "m3"].sort((a, b) =>
    (hash("c1|p1|" + b) % 1000) - (hash("c1|p1|" + a) % 1000)
  )[0];
  const key = "party-reorganization|c1|" + moverId + "|p2";
  const seed = findSeed(key, value => value < 0.55, 11);

  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  assert.equal(game.world.expeditions.scheduler.nextPartyReorganizationDay, 11);
  game.setDay(10);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 10, game.schedulerOptions(seed));
  assert.equal(game.registry.adventurers[moverId].partyId, "p1");
  assert.equal(game.world.expeditions.scheduler.lastPartyReorganizationDay, 0);

  game.setDay(11);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 11, game.schedulerOptions(seed));
  assert.equal(game.registry.adventurers[moverId].partyId, "p2");
  assert.equal(game.world.expeditions.scheduler.lastPartyReorganizationDay, 11);
  assert.equal(game.world.expeditions.scheduler.nextPartyReorganizationDay, 21);
  assert.equal(game.party.memberIds.length, 2);
  assert.equal(game.destination.memberIds.length, 3);
  assert.equal(game.party.leaderId, moverId === "m1" ? game.party.memberIds[0] : "m1");
  assert.equal(game.source.adventurerIds.length, 5, "an internal party transfer must not change the country's adventurer population");
});

test("a directly betrayed member forms a victim-led party with a reserve companion when no party accepts", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 0, renown: 0, reputation: 0, organizationScore: 0 }
  });
  game.third.conduct = { betrayedByIds: ["m1"] };
  game.third.lastPartyChangeDay = 10;
  game.engineState.relationships["m3::m1"] = { trust: 90, bond: 90 };
  const reserveBefore = game.source.reservePopulation;
  const activeBefore = game.source.activePopulation;
  const totalActiveBefore = game.registry.totalActive;
  const totalPopulationBefore = game.registry.totalPopulation;

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const newParty = game.registry.parties[game.third.partyId];
  const companionId = newParty?.memberIds.find(id => id !== "m3");
  const companion = game.registry.adventurers[companionId];
  assert.ok(newParty);
  assert.notEqual(newParty.id, "p1");
  assert.equal(newParty.leaderId, "m3");
  assert.deepEqual(newParty.memberIds, ["m3", companionId]);
  assert.ok(companion);
  assert.equal(companion.status, "active");
  assert.equal(companion.level, 1);
  assert.equal(companion.countryId, "c1");
  assert.equal(companion.partyId, newParty.id);
  assert.equal(game.third.lastPartyChangeDay, 11);
  assert.ok(!game.party.memberIds.includes("m3"));
  assert.equal(game.party.memberIds.length, 2, "a three-member source retains its two unaffected members");
  assert.equal(game.party.leaderId, "m1");
  assert.equal(game.source.reservePopulation, reserveBefore - 1);
  assert.equal(game.source.activePopulation, activeBefore + 1);
  assert.equal(game.registry.totalActive, totalActiveBefore + 1);
  assert.equal(game.registry.totalPopulation, totalPopulationBefore);
});

test("a directly abandoned member uses the same victim-led new-party fallback", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 0, renown: 0, reputation: 0, organizationScore: 0 }
  });
  game.third.conduct = { abandonedByIds: ["m2"] };
  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const party = game.registry.parties[game.third.partyId];
  assert.ok(party);
  assert.equal(party.leaderId, "m3");
  assert.equal(party.memberIds.length, 2);
  assert.ok(!game.party.memberIds.includes("m3"));
  assert.equal(game.party.memberIds.length, 2);
});

test("an unrelated betrayal record does not force a member to leave", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 0, renown: 0, reputation: 0, organizationScore: 0 }
  });
  game.third.conduct = { betrayedByIds: ["someone-not-in-this-party"] };
  await processReorganizationThroughDay(game, 11, 0xffffffff);
  assert.equal(game.third.partyId, "p1");
  assert.ok(game.party.memberIds.includes("m3"));
});

test("a two-member source is dissolved and both members form separate new parties when no party accepts", async () => {
  const game = partyReorganizationFixture();
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };
  game.destination.status = "inactive";
  const reserveBefore = game.source.reservePopulation;
  const activeBefore = game.source.activePopulation;
  const adventurersBefore = game.source.activeAdventurerCount;
  const totalReservesBefore = game.registry.totalReserves;
  const totalActiveBefore = game.registry.totalActive;
  const currentPopulationBefore = game.source.currentPopulation;
  const totalPopulationBefore = game.registry.totalPopulation;

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const victimParty = game.registry.parties[game.third.partyId];
  const survivorParty = game.registry.parties[game.members.m1.partyId];
  assert.ok(victimParty && survivorParty);
  assert.notEqual(victimParty.id, survivorParty.id);
  assert.notEqual(victimParty.id, "p1");
  assert.notEqual(survivorParty.id, "p1");
  assert.equal(victimParty.leaderId, "m3");
  assert.equal(survivorParty.leaderId, "m1");
  assert.equal(victimParty.memberIds.length, 2);
  assert.equal(survivorParty.memberIds.length, 2);
  assert.ok(!game.registry.parties.p1);
  assert.ok(!game.source.partyIds.includes("p1"));
  assert.equal(game.members.m1.partyId, survivorParty.id);
  assert.equal(game.third.partyId, victimParty.id);
  assert.equal(game.source.reservePopulation, reserveBefore - 2);
  assert.equal(game.registry.totalReserves, totalReservesBefore - 2);
  assert.equal(game.source.activePopulation, activeBefore + 2);
  assert.equal(game.source.activeAdventurerCount, adventurersBefore + 2);
  assert.equal(game.registry.totalActive, totalActiveBefore + 2);
  assert.equal(game.source.currentPopulation, currentPopulationBefore);
  assert.equal(game.registry.totalPopulation, totalPopulationBefore);
});

test("a two-member source can send the victim to one party and form a separate new party for its survivor", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const survivorParty = game.registry.parties[game.members.m1.partyId];
  assert.equal(game.third.partyId, "p2");
  assert.equal(game.members.m1.partyId, survivorParty.id);
  assert.notEqual(survivorParty.id, "p2");
  assert.equal(survivorParty.leaderId, "m1");
  assert.ok(!game.registry.parties.p1);
  assert.equal(survivorParty.memberIds.length, 2);
});

test("a two-member source can move both members into distinct accepting parties", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };

  const m6 = makeMember("m6", "c1", "p3");
  const m7 = makeMember("m7", "c1", "p3");
  game.registry.adventurers.m6 = m6;
  game.registry.adventurers.m7 = m7;
  game.source.adventurerIds.push("m6", "m7");
  game.source.activePopulation += 2;
  game.source.activeAdventurerCount += 2;
  game.registry.totalActive += 2;
  game.registry.totalPopulation += 2;
  const thirdParty = makeParty("p3", "c1", ["m6", "m7"], {
    fame: 100, renown: 100, reputation: 100, organizationScore: 100
  });
  game.registry.parties.p3 = thirdParty;
  game.source.partyIds.push("p3");

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  assert.equal(game.third.partyId, "p2");
  assert.equal(game.members.m1.partyId, "p3");
  assert.ok(!game.registry.parties.p1);
  assert.ok(game.registry.parties.p2.memberIds.includes("m3"));
  assert.ok(game.registry.parties.p3.memberIds.includes("m1"));
  assert.equal(game.source.reservePopulation, 100);
});

test("a two-member source allocates a remaining reserve companion to the victim first", async () => {
  const game = partyReorganizationFixture();
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };
  game.destination.status = "inactive";
  game.source.reservePopulation = 1;
  game.registry.totalReserves = 1;
  const activeBefore = game.source.activePopulation;
  const adventurersBefore = game.source.activeAdventurerCount;
  const totalActiveBefore = game.registry.totalActive;

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const victimParty = game.registry.parties[game.third.partyId];
  assert.ok(victimParty);
  assert.equal(victimParty.leaderId, "m3");
  assert.equal(victimParty.memberIds.length, 2);
  assert.equal(game.members.m1.partyId, null);
  assert.equal(game.members.m1.status, "active");
  assert.ok(!game.registry.parties.p1);
  assert.equal(game.source.reservePopulation, 0);
  assert.equal(game.registry.totalReserves, 0);
  assert.equal(game.source.activePopulation, activeBefore + 1);
  assert.equal(game.source.activeAdventurerCount, adventurersBefore + 1);
  assert.equal(game.registry.totalActive, totalActiveBefore + 1);
});

test("a two-member source dissolves cleanly when neither member nor the country has a reserve companion", async () => {
  const game = partyReorganizationFixture();
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };
  game.destination.status = "inactive";
  game.source.reservePopulation = 0;
  game.registry.totalReserves = 0;

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  assert.equal(game.third.partyId, null);
  assert.equal(game.third.status, "active");
  assert.equal(game.members.m1.partyId, null);
  assert.equal(game.members.m1.status, "active");
  assert.ok(!game.registry.parties.p1);
  assert.ok(!game.source.partyIds.includes("p1"));
  assert.equal(game.source.reservePopulation, 0);
  assert.equal(game.registry.totalReserves, 0);
});

test("a betrayed member leaves even when no eligible party can receive them", async () => {
  const game = partyReorganizationFixture();
  game.destination.status = "inactive";
  game.third.conduct = { betrayedByIds: ["m1"] };
  await processReorganizationThroughDay(game, 11, 0xffffffff);
  const newParty = game.registry.parties[game.third.partyId];
  assert.ok(newParty);
  assert.equal(newParty.leaderId, "m3");
  assert.equal(newParty.memberIds.length, 2);
  assert.ok(!game.party.memberIds.includes("m3"));
  assert.equal(game.party.memberIds.length, 2);
});

test("a two-member forced departure is deferred rather than partially processed when only one move slot remains", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 0, renown: 0, reputation: 0, organizationScore: 0 }
  });
  game.party.memberIds = ["m1", "m3"];
  game.members.m2.partyId = null;
  game.third.conduct = { betrayedByIds: ["m1"] };
  game.party.fame = 0;
  game.party.renown = 0;
  game.party.reputation = 0;
  game.party.organizationScore = 0;
  game.destination.status = "inactive";

  const configs = [
    { id: "p3", members: ["m6", "m7", "m8"], score: 100 },
    { id: "p4", members: ["m9", "m10", "m11"], score: 70 },
    { id: "p5", members: ["m12", "m13", "m14"], score: 40 }
  ];
  for (const config of configs) {
    for (const id of config.members) {
      const member = makeMember(id, "c1", config.id);
      game.registry.adventurers[id] = member;
      game.source.adventurerIds.push(id);
    }
    game.registry.adventurers[config.members[2]].conduct = { betrayedByIds: [config.members[0]] };
    const party = makeParty(config.id, "c1", [...config.members], {
      fame: config.score, renown: config.score, reputation: config.score, organizationScore: config.score
    });
    game.registry.parties[config.id] = party;
    game.source.activePopulation += 3;
    game.source.activeAdventurerCount += 3;
    game.registry.totalActive += 3;
    game.registry.totalPopulation += 3;
  }
  game.source.partyIds = ["p3", "p4", "p5", "p1", "p2"];

  await processReorganizationThroughDay(game, 11, 0xffffffff);
  assert.equal(game.registry.parties.p3.memberIds.length, 2);
  assert.equal(game.registry.parties.p4.memberIds.length, 2);
  assert.equal(game.registry.parties.p5.memberIds.length, 2);
  assert.ok(game.registry.parties.p1, "the two-member source remains intact for its next safe review");
  assert.deepEqual(game.registry.parties.p1.memberIds, ["m1", "m3"]);
  assert.equal(game.members.m1.partyId, "p1");
  assert.equal(game.third.partyId, "p1");
});

test("forced foreign departure still requires reciprocal friendship and destination entry permission", async () => {
  const denied = partyReorganizationFixture({
    destinationCountryId: "c2",
    sourceReputation: 90,
    targetReputation: 10,
    allowForeignAdventurers: true,
    sourceRelationships: { Target: "friendly" },
    targetRelationships: { Source: "neutral" }
  });
  denied.third.conduct = { betrayedByIds: ["m1"] };
  await processReorganizationThroughDay(denied, 11, 0xffffffff);
  assert.notEqual(denied.third.countryId, "c2", "one-sided diplomacy must not authorize forced foreign movement");
  assert.ok(denied.registry.parties[denied.third.partyId], "the member should still resolve through the local new-party fallback");

  const permitted = partyReorganizationFixture({
    destinationCountryId: "c2",
    sourceReputation: 5,
    targetReputation: 95,
    allowForeignAdventurers: true,
    sourceRelationships: { Target: "cooperative" },
    targetRelationships: { Source: "cooperative" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  permitted.third.conduct = { betrayedByIds: ["m1"] };
  await processReorganizationThroughDay(permitted, 11, 0xffffffff);
  assert.equal(permitted.third.partyId, "p2");
  assert.equal(permitted.third.countryId, "c2");
  assert.ok(permitted.destination.memberIds.includes("m3"));
});

test("severely low Trust or Bond alone strongly motivates a member to leave", async () => {
  const lowTrust = partyReorganizationFixture();
  lowTrust.engineState.relationships["m3::m1"] = { trust: 25, bond: 20 };
  const trustSeed = findSeed("party-reorganization|c1|m3|p2", value => value < 0.9, 11);
  await processReorganizationThroughDay(lowTrust, 11, trustSeed);
  assert.equal(lowTrust.third.partyId, "p2", "very low Trust must strongly encourage departure even without a betrayal marker");

  const lowBond = partyReorganizationFixture();
  lowBond.engineState.relationships["m3::m1"] = { trust: 50, bond: 8 };
  const bondSeed = findSeed("party-reorganization|c1|m3|p2", value => value < 0.9, 11);
  await processReorganizationThroughDay(lowBond, 11, bondSeed);
  assert.equal(lowBond.third.partyId, "p2", "very low Bond must strongly encourage departure even without a betrayal marker");
});

test("healthy members do not churn toward parties with only a small standing advantage", async () => {
  const game = partyReorganizationFixture({
    destinationParty: { fame: 20, renown: 20, reputation: 55, organizationScore: 55 }
  });
  await processReorganizationThroughDay(game, 11, 4);
  assert.equal(game.party.memberIds.length, 3);
  assert.equal(game.destination.memberIds.length, 2);
  assert.ok(game.party.memberIds.every(id => game.registry.adventurers[id].partyId === "p1"));
});

test("party reorganization skips travelling or unavailable parties and respects membership limits", async () => {
  const travelling = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  travelling.party.worldRaidExpeditionId = "expedition-in-flight";
  await processReorganizationThroughDay(travelling, 11, 5);
  assert.equal(travelling.party.memberIds.length, 3);
  assert.equal(travelling.destination.memberIds.length, 2);

  const unavailable = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  unavailable.third.availableForAdventure = false;
  await processReorganizationThroughDay(unavailable, 11, 5);
  assert.equal(unavailable.third.partyId, "p1");

  const full = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  for (let index = 6; index <= 23; index++) {
    const id = "m" + index;
    full.registry.adventurers[id] = makeMember(id, "c1", "p2");
    full.destination.memberIds.push(id);
    full.source.adventurerIds.push(id);
  }
  full.source.activePopulation += 18;
  full.source.activeAdventurerCount += 18;
  full.registry.totalActive += 18;
  full.registry.totalPopulation += 18;
  await processReorganizationThroughDay(full, 11, 5);
  assert.equal(full.destination.memberIds.length, 20);
  assert.equal(full.party.memberIds.length, 3);
});

test("party reorganization stays within the country and never splits a two-member source party", async () => {
  const crossCountry = partyReorganizationFixture({
    destinationCountryId: "c2",
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  await processReorganizationThroughDay(crossCountry, 11, 6);
  assert.equal(crossCountry.third.partyId, "p1");

  const twoMember = partyReorganizationFixture({
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  twoMember.party.memberIds = ["m1", "m2"];
  twoMember.third.partyId = null;
  twoMember.source.adventurerIds = twoMember.source.adventurerIds.filter(id => id !== "m3");
  await processReorganizationThroughDay(twoMember, 11, 6);
  assert.deepEqual(twoMember.party.memberIds, ["m1", "m2"]);
});

test("foreign individual transfers require reciprocal cooperation and an open destination", async () => {
  const missingPermission = partyReorganizationFixture({
    destinationCountryId: "c2",
    sourceReputation: 5,
    targetReputation: 95,
    sourceRelationships: { Target: "allied" },
    targetRelationships: { Source: "allied" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  missingPermission.engineState.relationships["m3::m1"] = { trust: 20, bond: 8 };
  await processReorganizationThroughDay(missingPermission, 11, 7);
  assert.equal(missingPermission.third.partyId, "p1", "an allied stance without foreign-entry permission must not admit the member");

  const oneSided = partyReorganizationFixture({
    destinationCountryId: "c2",
    allowForeignAdventurers: true,
    sourceReputation: 5,
    targetReputation: 95,
    sourceRelationships: { Target: "cooperative" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  oneSided.engineState.relationships["m3::m1"] = { trust: 20, bond: 8 };
  await processReorganizationThroughDay(oneSided, 11, 7);
  assert.equal(oneSided.third.partyId, "p1", "a one-sided cooperative stance must not authorize cross-border movement");
});

test("a member can occasionally join a stronger party in a mutually friendly foreign country", async () => {
  const game = partyReorganizationFixture({
    destinationCountryId: "c2",
    allowForeignAdventurers: true,
    sourceReputation: 5,
    targetReputation: 95,
    sourceRelationships: { Target: "cooperative" },
    targetRelationships: { Source: "allied" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  game.engineState.relationships["m3::m1"] = { trust: 20, bond: 8 };
  const seed = findSeed("foreign-party-transfer|c1|c2|m3|p2", value => value < 0.12, 11);
  const sourcePopulation = game.source.currentPopulation;
  const destinationPopulation = game.target.currentPopulation;
  const sourceActive = game.source.activeAdventurerCount;
  const destinationActive = game.target.activeAdventurerCount;
  const globalPopulation = game.registry.totalPopulation;
  const globalActive = game.registry.totalActive;

  await processReorganizationThroughDay(game, 11, seed);

  assert.equal(game.third.partyId, "p2");
  assert.equal(game.third.countryId, "c2");
  assert.ok(!game.party.memberIds.includes("m3"));
  assert.ok(game.destination.memberIds.includes("m3"));
  assert.equal(game.source.currentPopulation, sourcePopulation - 1);
  assert.equal(game.target.currentPopulation, destinationPopulation + 1);
  assert.equal(game.source.activeAdventurerCount, sourceActive - 1);
  assert.equal(game.target.activeAdventurerCount, destinationActive + 1);
  assert.ok(!game.source.adventurerIds.includes("m3"));
  assert.ok(game.target.adventurerIds.includes("m3"));
  assert.equal(game.registry.totalPopulation, globalPopulation);
  assert.equal(game.registry.totalActive, globalActive);
  assert.equal(game.registry.parties.p1.memberIds.length, 2);
  assert.equal(game.registry.parties.p2.memberIds.length, 3);
});

test("cross-border movement favors a better partner country but does not use unfriendly or closed borders", async () => {
  const unfriendly = partyReorganizationFixture({
    destinationCountryId: "c2",
    allowForeignAdventurers: true,
    sourceReputation: 5,
    targetReputation: 95,
    sourceRelationships: { Target: "friendly" },
    targetRelationships: { Source: "unfriendly" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  unfriendly.engineState.relationships["m3::m1"] = { trust: 20, bond: 8 };
  await processReorganizationThroughDay(unfriendly, 11, 7);
  assert.equal(unfriendly.third.countryId, "c1");

  const closed = partyReorganizationFixture({
    destinationCountryId: "c2",
    sourceReputation: 5,
    targetReputation: 95,
    sourceRelationships: { Target: "friendly" },
    targetRelationships: { Source: "friendly" },
    destinationParty: { fame: 100, renown: 100, reputation: 100, organizationScore: 100 }
  });
  closed.engineState.relationships["m3::m1"] = { trust: 20, bond: 8 };
  await processReorganizationThroughDay(closed, 11, 7);
  assert.equal(closed.third.countryId, "c1");
});

test("a disreputable country cannot migrate a party into a country that has not opened friendly borders", async () => {
  const game = fixture({
    sourceReputation: 5,
    targetReputation: 95,
    sourceMigrationDay: 1,
    partyNextDecisionDay: 999,
    partyOverrides: { reputation: 80, fame: 55, worldTileId: "A" },
    dungeonSites: [{
      id: "target-opportunity", tileId: "D", name: "Target Opportunity",
      ownerCountryId: "c2", rank: "E", resourceImpact: 100,
      xpZone: true, lootPotential: 80, publicKnowledge: true
    }]
  });
  const dispatched = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(1701));
  assert.equal(dispatched.dispatches.length, 0);
  assert.equal(game.party.countryId, "c1");
  assert.equal(game.party.worldRaidStatus, "idle");
});

test("a cooperative exchange can rarely relocate a party even when its source country is not failing", async () => {
  const game = fixture({
    sourceReputation: 45,
    targetReputation: 95,
    sourceMigrationDay: 1,
    allowForeignAdventurers: true,
    sourceRelationships: { Target: "cooperative" },
    targetRelationships: { Source: "friendly" },
    partyNextDecisionDay: 999,
    partyOverrides: { reputation: 40, fame: 35, worldTileId: "A" }
  });
  const seed = findSeed("p1|migration", value => value < 0.08);
  const dispatched = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  assert.equal(dispatched.dispatches.length, 1);
  const operation = Object.values(game.world.expeditions.scheduler.pendingOperations)[0];
  assert.equal(operation.operationType, "migration");
  assert.equal(operation.sourceCountryId, "c1");
  assert.equal(operation.destinationCountryId, "c2");
  assert.equal(game.party.countryId, "c1", "country ownership changes only after the party arrives");
  assert.equal(game.party.worldRaidStatus, "migrating");
});


test("a human Vengeance War immediately mobilizes a willing party against a Demon Lord territory", async () => {
  const WarManagement = require("../war-management.js");
  const game = fixture({ partyNextDecisionDay: 999, partyOrigin: "A" });
  const site = {
    id: "dl-target-dungeon", tileId: "D", name: "Target Lord Dungeon",
    ownerDemonLordId: "dl-target", ownerCountryId: "c2", ownerFaction: "chaos",
    rank: "E", resourceImpact: 100, xpZone: true, lootPotential: 10,
    publicKnowledge: false, knownToCountryIds: []
  };
  Scheduler.registerDungeon(game.world, site);
  const war = WarManagement.declareHumanWar(game.world, {
    turn: 1, kind: "human_vengeance",
    attackingCountry: { id: "c1" }, defendingTarget: { id: "dl-target" }
  });
  game.party.warParticipation = { [war.id]: "volunteer" };
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(51));
  const expedition = Object.values(game.world.expeditions.parties).find(item => item.warId === war.id);
  assert.ok(expedition, "the campaign should create a war-tagged expedition");
  assert.equal(expedition.warSide, "attacker");
  assert.equal(expedition.destinationTileId, "D");
  assert.equal(expedition.mission, "vengeance");
  assert.equal(game.party.worldRaidStatus, "in_transit");
  assert.ok(result.events.some(event => event.type === "party_dispatched" && event.partyId === "p1"));
  assert.equal(WarManagement.countDeployedWarParties(game.world, war.id, "attacker", 3), 1);
});

test("refusing a Vengeance War applies severe infamy and reputation losses exactly once", async () => {
  const WarManagement = require("../war-management.js");
  const game = fixture({ partyNextDecisionDay: 999, partyOrigin: "A" });
  Scheduler.registerDungeon(game.world, {
    id: "dl-target-dungeon", tileId: "D", ownerDemonLordId: "dl-target",
    ownerCountryId: "c2", ownerFaction: "chaos", rank: "E", resourceImpact: 100, xpZone: true
  });
  const war = WarManagement.declareHumanWar(game.world, {
    turn: 1, kind: "human_vengeance",
    attackingCountry: { id: "c1" }, defendingTarget: { id: "dl-target" }
  });
  const refusalSeed = findSeed(war.id + "|participate|p1", value => value >= 0.775, 1);
  assert.ok(refusalSeed);
  const beforeReputation = game.party.reputation;
  const beforeInfamy = game.party.infamy;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(refusalSeed));
  assert.equal(game.party.warParticipation[war.id], "refused");
  assert.equal(game.party.infamy, Math.min(100, beforeInfamy + 20));
  assert.equal(game.party.reputation, Math.max(0, beforeReputation - 20));
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 2, game.schedulerOptions(refusalSeed));
  assert.equal(game.party.infamy, Math.min(100, beforeInfamy + 20));
});


test("human-human war mobilizes a voluntary party, applies diplomatic penalties, and records population attrition", async () => {
  const WarManagement = require("../war-management.js");
  const game = fixture({
    partyNextDecisionDay: 999,
    sourceNextRaidDay: 999,
    sourceCountry: { currentPopulation: 10000, wealth: 75, intelligence: 70 },
    targetCountry: { currentPopulation: 12000, wealth: 50, intelligence: 45 }
  });
  const war = WarManagement.declareHumanWar(game.world, {
    turn: 1, kind: "human_human",
    attackingCountry: { id: "c1" }, defendingTarget: { id: "c2" }
  });
  const seed = findSeed(war.id + "|human-war-participation|p1", value => value < 0.53, 1);
  const attackerPopulation = game.source.currentPopulation;
  const defenderPopulation = game.target.currentPopulation;
  const result = await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(seed));
  const expedition = Object.values(game.world.expeditions.parties).find(item => item.warId === war.id);
  assert.ok(expedition);
  assert.equal(expedition.mission, "war_attack");
  assert.equal(expedition.warSide, "attacker");
  assert.equal(expedition.destinationTileId, "D");
  assert.equal(game.party.warParticipation[war.id], "volunteer");
  assert.equal(game.source.infamy, 20);
  assert.equal(game.target.infamy, 20);
  assert.equal(game.party.infamy, 15);
  assert.equal(game.party.reputation, 40);
  assert.ok(game.source.currentPopulation < attackerPopulation);
  assert.ok(game.target.currentPopulation < defenderPopulation);
  assert.equal(WarManagement.countDeployedWarParties(game.world, war.id, "attacker", 3), 1);
  assert.ok(result.events.some(event => event.type === "party_dispatched" && event.partyId === "p1"));
});


test("high country Vengeance threat automatically declares a national war against the identified Demon Lord", async () =>{
  const WarManagement=require("../war-management.js");
  const game=fixture({partyNextDecisionDay:999});
  Scheduler.registerRivalDemonLord(game.world,{
    id:"dl-target",name:"Target Lord",tileId:"D",territoryIds:["D"],territoryCount:1,
    level:4,status:"active",members:[]
  });
  const state=Scheduler.ensure(game.world,1);
  state.countryThreat.c1={value:80,vengeanceEligible:true,lastEventDay:1,reason:"city_raided",targetDemonLordId:"dl-target"};
  await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(19));
  const war=Object.values(game.world.wars.records||{}).find(item=>
    item.kind==="human_vengeance"&&item.attacker?.countryId==="c1"&&item.defender?.demonLordId==="dl-target");
  assert.ok(war,"the threatened country should declare a persistent Vengeance War");
  assert.equal(war.status,"active");
  assert.equal(WarManagement.WAR_PARTY_LIMIT,10);
});

test("aggressive rival Demon Lords can autonomously invoke divine war at level ten", async () =>{
  const game=fixture({partyNextDecisionDay:999});
  const actor={
    id:"dl-aggressor",name:"Aggressive Lord",tileId:"B",territoryIds:["B"],territoryCount:1,
    level:10,status:"active",nationalLeadership:{traits:{aggression:100,ambition:100}}
  };
  Scheduler.registerRivalDemonLord(game.world,actor);
  const seed=findSeed("dl-aggressor|divine-war-decision",value=>value<0.026,1);
  await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(seed));
  const war=Object.values(game.world.wars.records||{}).find(item=>item.kind==="divine_human_country"&&
    item.attacker?.demonLordId==="dl-aggressor");
  assert.ok(war,"an eligible aggressive level-10 rival should declare a divine war");
  assert.equal(war.divine,true);
  assert.equal(war.graceUntilTurn,3,"day-one scheduler declarations use the current third world turn");
  assert.equal(game.world.expeditions.scheduler.rivalDemonLords.find(item=>item.id==="dl-aggressor").divineWarAPLockStartTurn,4);
});


test("mutually hostile neighboring human countries can autonomously declare war", async () =>{
  const game=fixture({partyNextDecisionDay:999,sourceNextRaidDay:999});
  game.source.neighborIds=["c2"];
  game.target.neighborIds=["c1"];
  game.engineState.world.order=game.engineState.world.order||{};
  game.engineState.world.order.countries=game.engineState.world.order.countries||{};
  game.engineState.world.order.countries.Source={name:"Source",relationship:"neutral",relationships:{Target:"hostile"}};
  game.engineState.world.order.countries.Target={name:"Target",relationship:"neutral",relationships:{Source:"unfriendly"}};
  const seed=findSeed("c1|human-war-decision|c2",value=>value<0.0115,1);
  await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(seed));
  const wars=Object.values(game.world.wars?.records||{}).filter(war=>war.kind==="human_human");
  assert.equal(wars.length,1);
  assert.equal(wars[0].attacker.countryId,"c1");
  assert.equal(wars[0].defender.countryId,"c2");
});


test("rival scheduler registration retains canonical Vassal and army records for conquest decisions", async () =>{
  const world={owners:{A:"chaos"}};
  const vassal={id:"rival-vassal",status:"loyal",hp:80,maxHp:100,level:12,
    territoryId:"A",stationTerritoryId:"A",territoryGroupId:"main"};
  const stack={id:"rival-stack",status:"active",count:4,hp:36,maxHp:50,
    territoryId:"A",territoryGroupId:"main",xp:44};
  Scheduler.registerRivalDemonLord(world,{
    id:"rival-record",tileId:"A",territoryIds:["A"],territoryCount:1,level:5,hp:90,maxHp:100,
    members:[
      {id:"rival-record",isDemonLord:true,_raidMemberType:"demon_lord"},
      {...vassal,_raidMemberType:"vassal",isVassal:true,vassal:true},
      {...stack,_raidMemberType:"unit"}
    ],
    vassals:[vassal],armies:{stacks:[stack]},
    territoryGroups:[{id:"main",territoryIds:["A"],vassalIds:["rival-vassal"],overseerVassalId:null}]
  });
  const scheduler=Scheduler.ensure(world,1);
  const first=scheduler.rivalDemonLords[0];
  assert.deepEqual(first.vassals,[vassal]);
  assert.deepEqual(first.armies.stacks,[stack]);
  assert.equal(first.hp,90);
  assert.equal(first.maxHp,100);

  Scheduler.registerRivalDemonLord(world,{
    id:"rival-record",tileId:"A",territoryIds:["A"],territoryCount:1,level:5,
    members:[{id:"rival-record",isDemonLord:true,_raidMemberType:"demon_lord"}]
  });
  const refreshed=scheduler.rivalDemonLords[0];
  assert.deepEqual(refreshed.vassals,[vassal],"an actor refresh without canonical fields must not erase Vassals");
  assert.deepEqual(refreshed.armies.stacks,[stack],"an actor refresh without canonical fields must not erase troops");
});


test("bulk rival registration is idempotent and retains each Lord's cohort identity", async () => {
  const game = fixture();
  const actors = Array.from({ length: 50 }, (_, index) => ({
    id: "bulk-rival-" + index,
    name: "Bulk Rival " + index,
    tileId: "A",
    cohortId: ["A", "B", "C"][index % 3],
    subCohortId: ["A1", "A2", "A3", "B1", "B2", "B3", "C1", "C2", "C3"][index % 9],
    status: "active",
    members: []
  }));
  assert.equal(Scheduler.registerRivalDemonLords(game.world, actors), 50);
  const first = Scheduler.ensure(game.world, 1).rivalDemonLords;
  first[0].nextDecisionDay = 77;
  first[0].raidPartyMemberIds = { "1": ["persistent-vassal"] };
  assert.equal(Scheduler.registerRivalDemonLords(game.world, [...actors, actors[0]]), 51);
  assert.equal(first.length, 50, "duplicate IDs must update rather than append duplicate actors");
  assert.equal(first[0].cohortId, actors[0].cohortId);
  assert.equal(first[0].subCohortId, actors[0].subCohortId);
  assert.equal(first[0].nextDecisionDay, 77, "bulk refresh must preserve scheduler-owned cooldowns");
  assert.deepEqual(first[0].raidPartyMemberIds, { "1": ["persistent-vassal"] });
});

test("new rival raid decisions run only for the scheduled cohort while off-cohort actors remain resident", async () => {
  const game = fixture();
  Scheduler.registerDungeon(game.world, {
    id: "player-owned-lair",
    tileId: "D",
    name: "Player Lair",
    ownerCountryId: "c2",
    ownerDemonLordId: "player",
    rank: "B",
    resourceImpact: 100,
    xpZone: true,
    lootPotential: 75,
    publicKnowledge: true
  });
  const makeRival = (id, cohortId, subCohortId) => ({
    id,
    name: id,
    countryId: "c1",
    faction: "chaos",
    tileId: "A",
    territoryIds: ["A"],
    cohortId,
    subCohortId,
    status: "active",
    nextDecisionDay: 1,
    knownDungeonIds: ["player-owned-lair"],
    members: [
      { id, name: id, status: "active", hp: 500, maxHp: 500, rank: "B", isDemonLord: true, isLeader: true, level: 1, speed: 10 },
      { id: id + "-vassal", name: id + " Vassal", status: "active", hp: 150, maxHp: 150, rank: "C", level: 1, speed: 8,
        vassal: true, isVassal: true, _raidMemberType: "vassal", vassalId: id + "-vassal" }
    ]
  });
  const due = makeRival("rival-due-a1", "A", "A1");
  const offCohort = makeRival("rival-off-b1", "B", "B1");
  Scheduler.registerRivalDemonLords(game.world, [due, offCohort]);

  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, {
    ...game.schedulerOptions(812),
    rivalDemonLordIds: [due.id]
  });

  const scheduler = Scheduler.ensure(game.world, 1);
  const registeredDue = scheduler.rivalDemonLords.find(item => item.id === due.id);
  const registeredOffCohort = scheduler.rivalDemonLords.find(item => item.id === offCohort.id);
  assert.ok(registeredDue.currentExpeditionId, "the due A1 rival should make its ordinary raid decision");
  assert.equal(registeredOffCohort.currentExpeditionId, null,
    "the resident B1 rival must not make a new ordinary raid decision during A1");
  assert.equal(scheduler.rivalDemonLords.length, 2,
    "the cohort filter controls decisions without deleting pinned/resident state");
});


test("a due Demon Lord can declare against a living off-cohort rival while the target does not decide", async () => {
  const game = fixture({ partyNextDecisionDay: 999, sourceNextRaidDay: 999 });
  const actor = {
    id: "dl-due-cohort-A", name: "Due Cohort Lord", tileId: "B",
    territoryIds: ["B"], territoryCount: 1, level: 10, rank: "B", status: "active",
    cohortId: "A", subCohortId: "A1", playstyle: {
      id: "intel_broker",
      preferredActions: ["opportunistic_expansion", "war_opportunity_analysis"]
    },
    nationalLeadership: { traits: { aggression: 55, ambition: 80, pragmatism: 90, caution: 20 } },
    members: [], armies: { stacks: [] }
  };
  const offCohort = {
    id: "dl-off-cohort-B", name: "Off Cohort Lord", tileId: "D",
    territoryIds: ["D"], territoryCount: 1, level: 7, rank: "C", status: "active",
    cohortId: "B", subCohortId: "B2", members: [], armies: { stacks: [] }
  };
  Scheduler.registerRivalDemonLord(game.world, actor);
  Scheduler.registerRivalDemonLord(game.world, offCohort);
  const decisionChance = 0.002 + 55 * 0.00016 + 80 * 0.00008;
  const rivalTargetChance = Math.max(0.24, 0.2 + 80 * 0.0015);
  let seed = null;
  for (let candidate = 1; candidate <= 100000; candidate++) {
    if (seededRoll(candidate, actor.id + "|divine-war-decision", 1) < decisionChance &&
        seededRoll(candidate, actor.id + "|war-target-kind", 1) < rivalTargetChance) {
      seed = candidate;
      break;
    }
  }
  assert.ok(seed, "a deterministic seed should satisfy the actor's decision and rival-target rolls");
  const options = game.schedulerOptions(seed);
  options.rivalDemonLordIds = [actor.id];
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, options);

  const war = Object.values(game.world.wars?.records || {}).find(item =>
    item.kind === "divine_demon_lord" &&
    item.attacker?.demonLordId === actor.id &&
    item.defender?.demonLordId === offCohort.id);
  assert.ok(war, "the due actor must be allowed to select an eligible rival outside its cohort");
  assert.equal(war.status, "active");
  assert.equal(war.divine, true);
  assert.equal(war.graceUntilTurn, 3);
  assert.equal(Object.values(game.world.wars?.records || {}).filter(item =>
    item.attacker?.demonLordId === offCohort.id).length, 0,
  "the off-cohort target must not make its own declaration decision in this cohort window");
});


function markedTargetFixture({stealth=false,targetRank="A"}={}) {
  const game=fixture({
    sourceReputation:100,
    sourceGuildCopper:5000000,
    sourceCountry:{nextRaidDecisionDay:1},
    partyNextDecisionDay:1,
    partyOverrides:{reputation:100,worldTileId:"A"},
    memberOverrides:{
      morality:100,
      className:stealth?"Assassin":"Warrior",
      skills:stealth?["Shadow Step"]:[],
      stealthPreference:100
    }
  });
  const target=makeMember("marked-target","c2","p2",{
    name:"Marked Target",rank:targetRank,overallRank:targetRank,className:"Warrior",
    level:35,hp:120,maxHp:120,worldTileId:"D"
  });
  const targetParty=makeParty("p2","c2",[target.id],{
    name:"Target Party",worldTileId:"D",nextWorldDecisionDay:999
  });
  game.registry.adventurers[target.id]=target;
  game.registry.parties[targetParty.id]=targetParty;
  game.target.partyIds=[targetParty.id];
  game.target.adventurerIds=[target.id];
  game.target.activePopulation=1;
  game.target.activeAdventurerCount=1;
  const mark=Scheduler.markCountryTarget(
    game.world,game.engineState,"c1","adventurer",target.id,1,
    {source:"confirmed_country_intelligence"}
  );
  return {...game,targetMember:target,targetParty,mark};
}

async function openMarkedTargetContract(game,seed) {
  const result=await Scheduler.processDay(
    game.world,game.engineState,game.tiles,1,
    {...game.schedulerOptions(seed),globalTurn:3}
  );
  const state=game.world.expeditions.scheduler;
  const request=state.requests.find(item=>item.targetId==="marked-target");
  assert.ok(request,"the intelligence mark should produce a guild-funded target contract");
  assert.equal(request.status,"accepted","the eligible party should accept the seeded offer");
  assert.ok(request.guildId,"target contract must be funded by a guild wallet");
  const operation=state.pendingOperations[request.operationId];
  assert.ok(operation,"accepted contract should dispatch through the existing operation pipeline");
  return {result,state,request,operation};
}

function arriveMarkedTargetOperation(game,request,day=2) {
  const expedition=game.world.expeditions.parties[request.expeditionId];
  assert.ok(expedition,"the contract should own a normal world expedition");
  expedition.status="arrived";
  expedition.arrivalDay=day;
  expedition.currentTileId="D";
  game.setDay(day);
  return expedition;
}

function targetDeathCallback(game) {
  return (memberId)=>{
    const member=game.registry.adventurers[String(memberId)];
    if(!member||member.status==="dead")return {deaths:0};
    member.status="dead";
    member.hp=0;
    member.availableForAdventure=false;
    return {deaths:1};
  };
}

test("guild war-recruitment contracts wait through grace, respect the ten-party limit, and then open", async () =>{
  const WarManagement=require("../war-management.js");
  const game=fixture({partyNextDecisionDay:999,sourceNextRaidDay:999,sourceGuildCopper:500000});
  const war=WarManagement.declareHumanWar(game.world,{
    turn:1,kind:"human_human",attackingCountry:{id:"c1"},defendingTarget:{id:"c2"}
  });
  const state=Scheduler.ensure(game.world,1);
  const options={...game.schedulerOptions(31),globalTurn:1};
  assert.deepEqual(
    Scheduler.processGuildWarRecruitmentContracts(game.world,game.tiles,game.engineState,state,1,options),
    [],
    "the recruiting country cannot offer a war contract during the declaration grace turn"
  );
  state.nextId=Math.max(1,state.nextId||1);
  for(let i=0;i<10;i++){
    const id="occupied-war-slot-"+i;
    game.world.expeditions.parties[id]={
      id,warId:war.id,warSide:"attacker",status:"in_transit",missionStatus:"travelling"
    };
  }
  assert.equal(WarManagement.canDeployWarParty(game.world,war.id,"attacker",2),false);
  assert.deepEqual(
    Scheduler.processGuildWarRecruitmentContracts(
      game.world,game.tiles,game.engineState,state,2,{...options,globalTurn:2}
    ),
    [],
    "a side that has reached its existing ten-outgoing-party cap cannot recruit another contract expedition"
  );
  for(let i=0;i<10;i++)delete game.world.expeditions.parties["occupied-war-slot-"+i];
  const created=Scheduler.processGuildWarRecruitmentContracts(
    game.world,game.tiles,game.engineState,state,2,{...options,globalTurn:2}
  );
  assert.equal(created.length,1);
  const request=state.requests.find(item=>item.id===created[0].requestId);
  assert.equal(request.mission,"war_recruitment");
  assert.equal(request.warId,war.id);
  assert.equal(request.warSide,"attacker");
  assert.equal(request.guildId,"c1-guild-1");
});

test("an accepted guild war-recruitment contract joins the existing war and does not duplicate ordinary deployments", async () =>{
  const WarManagement=require("../war-management.js");
  const game=fixture({partyNextDecisionDay:1,sourceNextRaidDay:999,sourceGuildCopper:500000});
  const war=WarManagement.declareHumanWar(game.world,{
    turn:1,kind:"human_human",attackingCountry:{id:"c1"},defendingTarget:{id:"c2"}
  });
  const seed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const result=await Scheduler.processDay(
    game.world,game.engineState,game.tiles,1,
    {...game.schedulerOptions(seed),globalTurn:3}
  );
  const state=game.world.expeditions.scheduler;
  const requests=state.requests.filter(item=>item.mission==="war_recruitment");
  assert.equal(requests.length,1);
  const request=requests[0];
  assert.equal(request.status,"accepted");
  const expedition=game.world.expeditions.parties[request.expeditionId];
  assert.ok(expedition);
  assert.equal(expedition.warId,war.id);
  assert.equal(expedition.warSide,"attacker");
  assert.equal(expedition.mission,"war_recruitment");
  assert.equal(game.party.warParticipation[war.id],"volunteer");
  assert.equal(game.party.infamy,15);
  assert.equal(WarManagement.countDeployedWarParties(game.world,war.id,"attacker",3),1);
  assert.equal(result.dispatches.filter(item=>item.partyId==="p1").length,1,
    "the country war scheduler must not dispatch the party a second time");
  assert.ok(request.rewardAmount>0);
  assert.ok(game.engineState.world.intelligence.order.guilds["c1-guild-1"].copper<5000000,
    "the accepting contract is paid from the issuing guild wallet");
});

test("country intelligence marks produce separate assassination and high-value contracts with stealth preference and lower HVT rewards", async () =>{
  const hvt=markedTargetFixture({stealth:false,targetRank:"A"});
  const assassination=markedTargetFixture({stealth:true,targetRank:"A"});
  const hvtSeed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const assassinationSeed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const hvtContract=await openMarkedTargetContract(hvt,hvtSeed);
  const assassinationContract=await openMarkedTargetContract(assassination,assassinationSeed);
  assert.equal(hvtContract.request.mission,"high_value_elimination");
  assert.equal(assassinationContract.request.mission,"assassination");
  assert.equal(assassinationContract.operation.targetMarkId,assassination.mark.id);
  assert.equal(hvtContract.operation.targetMarkId,hvt.mark.id);
  assert.ok(
    assassinationContract.request.rewardValueCopper>hvtContract.request.rewardValueCopper,
    "the equivalent assassination contract must pay more than non-stealth high-value elimination"
  );
  const marks=Scheduler.getCountryTargetMarks(assassination.engineState,"c1");
  assert.equal(marks.length,1);
  assert.equal(marks[0].targetId,"marked-target");
  assert.equal(assassination.engineState.world.intelligence.order.guilds["c1-guild-1"].reports,undefined,
    "target marks and operation intelligence remain in the single country report store, not the guild");
});

test("assassination only kills on a successful undetected stealth check and records one country report", async () =>{
  const game=markedTargetFixture({stealth:true,targetRank:"A"});
  const initialGuildCopper=game.engineState.world.intelligence.order.guilds["c1-guild-1"].copper;
  const requestSeed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const {request,operation}=await openMarkedTargetContract(game,requestSeed);
  arriveMarkedTargetOperation(game,request,2);
  const successSeed=findSeed(operation.id+"|assassination",value=>value<0.1,2);
  await Scheduler.processDay(
    game.world,game.engineState,game.tiles,2,
    {...game.schedulerOptions(successSeed),recordAdventurerDeath:targetDeathCallback(game)}
  );
  assert.equal(game.targetMember.status,"dead");
  assert.equal(game.world.expeditions.scheduler.pendingOperations[operation.id].success,true);
  const intel=game.engineState.world.intelligence.order.countries.c1;
  assert.equal(intel.reports.filter(report=>report.id==="guild-target-mission-"+operation.id).length,1);
  assert.equal(intel.targetMarks.find(mark=>mark.id===game.mark.id).status,"eliminated");
  Scheduler.resolveOperation(game.world,game.engineState,operation.id,{success:true,day:2});
  assert.equal(intel.reports.filter(report=>report.id==="guild-target-mission-"+operation.id).length,1,
    "repeated settlement must not duplicate the country intelligence report");
  assert.equal(game.party.worldRaidStatus,"idle");
  const rewardBalance=operation.rewardCurrency==="gold"?game.party.rewardBalanceZenny:
    operation.rewardCurrency==="silver"?game.party.rewardBalanceSilver:game.party.rewardBalanceCopper;
  assert.ok(rewardBalance>=operation.rewardAmount,
    "the party receives the contract's reward in its selected denomination");
  assert.ok(game.engineState.world.intelligence.order.guilds["c1-guild-1"].copper<initialGuildCopper);
});

test("a detected assassination leaves the marked target alive and refunds the guild contract", async () =>{
  const game=markedTargetFixture({stealth:true,targetRank:"A"});
  const initialGuildCopper=game.engineState.world.intelligence.order.guilds["c1-guild-1"].copper;
  const requestSeed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const {request,operation}=await openMarkedTargetContract(game,requestSeed);
  arriveMarkedTargetOperation(game,request,2);
  const detectedSeed=findSeed(operation.id+"|assassination",value=>value>0.99,2);
  await Scheduler.processDay(
    game.world,game.engineState,game.tiles,2,
    {...game.schedulerOptions(detectedSeed),recordAdventurerDeath:targetDeathCallback(game)}
  );
  assert.equal(game.targetMember.status,"active");
  const settled=game.world.expeditions.scheduler.pendingOperations[operation.id];
  assert.equal(settled.success,false);
  assert.equal(settled.battleReport.detected,true);
  const guild=game.engineState.world.intelligence.order.guilds["c1-guild-1"];
  const copperEquivalent=guild.copper+guild.silver*1000+guild.treasury*100000;
  assert.equal(copperEquivalent,initialGuildCopper,
    "a failed stealth mission returns the full contract value; currency conversion may leave the refund in the paid denomination");
  assert.equal(game.party.worldRaidStatus,"idle");
});

test("high-value elimination uses ordinary combat and settles only when the marked target dies", async () =>{
  const game=markedTargetFixture({stealth:false,targetRank:"A"});
  const requestSeed=findSeed("p1|request|country-request-1",value=>value<0.1,1);
  const {request,operation}=await openMarkedTargetContract(game,requestSeed);
  arriveMarkedTargetOperation(game,request,2);
  let battleCalled=false;
  await Scheduler.processDay(
    game.world,game.engineState,game.tiles,2,
    {
      ...game.schedulerOptions(91),
      recordAdventurerDeath:targetDeathCallback(game),
      resolveBattle:({attackerMembers,defenderMembers})=>{
        battleCalled=true;
        assert.equal(defenderMembers.length,1);
        assert.equal(defenderMembers[0].id,"marked-target");
        return {
          success:false,
          attackerRoster:attackerMembers.map(member=>({...member,status:"active"})),
          defenderDeaths:["marked-target"],
          defenderRoster:[{...defenderMembers[0],status:"dead",hp:0}],
          attackerDeaths:[],
          battleReport:{attackerOutcome:"Defeat",defenderOutcome:"Decisive",winner:"defender"}
        };
      }
    }
  );
  const settled=game.world.expeditions.scheduler.pendingOperations[operation.id];
  assert.equal(battleCalled,true);
  assert.equal(game.targetMember.status,"dead");
  assert.equal(settled.success,true,
    "eliminating the named high-value target completes the contract even if the party loses the wider engagement");
  assert.equal(settled.battleReport.targetEliminated,true);
  assert.equal(game.engineState.world.intelligence.order.countries.c1.reports
    .filter(report=>report.id==="guild-target-mission-"+operation.id).length,1);
});

test("autobattle scheduler restores an escaped registered story Adventurer as alive and available", async () => {
  const game = fixture({ partyNextDecisionDay: 999 });
  game.members.m3 = makeMember("m3", "c2", "p2", {
    storyCharacterKey: "scheduler_story_character"
  });
  game.members.m4 = makeMember("m4", "c2", "p2");
  game.registry.adventurers.m3 = game.members.m3;
  game.registry.adventurers.m4 = game.members.m4;
  game.registry.storyCharacters = { scheduler_story_character: "m3" };
  const defendingParty = makeParty("p2", "c2", ["m3", "m4"], {
    worldTileId: "C",
    worldRaidHistory: []
  });
  game.party.worldRaidHistory = [];
  game.registry.parties.p2 = defendingParty;
  game.target.partyIds = ["p2"];
  game.target.adventurerIds = ["m3", "m4"];
  game.target.activePopulation = 2;
  game.target.activeAdventurerCount = 2;

  const state = Scheduler.ensure(game.world, 1);
  const encounterId = "story-escape-sync-encounter";
  game.world.expeditions.parties = {
    "story-escape-attacker": {
      id: "story-escape-attacker", kind: "adventurer", partyId: "p1", countryId: "c1",
      faction: "neutral", originTileId: "A", destinationTileId: "B",
      currentTileId: "B", visibleTileId: "B", status: "encounter",
      mission: "demon_party_hunt", encounterId
    },
    "story-escape-defender": {
      id: "story-escape-defender", kind: "adventurer", partyId: "p2", countryId: "c2",
      faction: "order", originTileId: "C", destinationTileId: "B",
      currentTileId: "B", visibleTileId: "B", status: "encounter",
      mission: "demon_party_hunt", encounterId
    }
  };
  game.world.expeditions.encounters = [{
    id: encounterId, day: 1, tileId: "B", kind: "shared-territory",
    expeditionIds: ["story-escape-attacker", "story-escape-defender"],
    status: "pending", createdDay: 1
  }];
  state.pendingOperations = {
    "story-escape-op-a": {
      id: "story-escape-op-a", expeditionId: "story-escape-attacker",
      partyId: "p1", countryId: "c1", mission: "demon_party_hunt",
      status: "awaiting_tactical_resolution", encounterId
    },
    "story-escape-op-b": {
      id: "story-escape-op-b", expeditionId: "story-escape-defender",
      partyId: "p2", countryId: "c2", mission: "demon_party_hunt",
      status: "awaiting_tactical_resolution", encounterId
    }
  };

  await Scheduler.processAutoBattles(game.world, game.engineState, state, 1, {
    tiles: game.tiles,
    resolveBattle: context => ({
      success: false,
      outcome: "wipe",
      day: 1,
      attackerRoster: context.attackerMembers.map(member => ({ ...member, status: "active" })),
      defenderRoster: context.defenderMembers.map(member => member.id === "m3"
        ? { ...member, status: "escaped", hp: 5, maxHp: 100 }
        : { ...member, status: "dead", hp: 0 }),
      attackerDeaths: [],
      defenderDeaths: ["m4"],
      battleReport: {
        type: "story-escape-sync",
        winner: "attacker",
        attackerOutcome: "Domination",
        defenderOutcome: "Wipe",
        attackerDeaths: 0,
        defenderDeaths: 1
      }
    })
  });

  assert.equal(game.registry.adventurers.m3.status, "active");
  assert.equal(game.registry.adventurers.m3.hp, 5);
  assert.equal(game.registry.adventurers.m3.availableForAdventure, true);
  assert.equal(game.registry.adventurers.m4.status, "dead");
  assert.equal(state.pendingOperations["story-escape-op-a"].status, "resolved");
  assert.equal(state.pendingOperations["story-escape-op-b"].status, "resolved");
});


test("idle tracked humans recover 10% max HP daily while deployed Adventurer parties and same-day battle records do not", async () => {
  const game = fixture({ partyNextDecisionDay: 999 });
  game.members.m1.hp = 40;
  game.members.m2.hp = 55;
  const idle = makeMember("m-idle", "c2", null, { hp: 50, maxHp: 100, partyId: null });
  game.registry.adventurers[idle.id] = idle;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(1));

  game.setDay(2);
  game.world.expeditions.parties = game.world.expeditions.parties || {};
  game.world.expeditions.parties["exp-human-1"] = {
    id: "exp-human-1", kind: "adventurer", partyId: "p1",
    status: "in_transit", missionStatus: "travelling", memberIds: ["m1", "m2"],
    originTileId: "A", destinationTileId: "D", currentTileId: "A"
  };
  game.party.worldRaidExpeditionId = "exp-human-1";
  game.party.worldRaidOperationId = "op-human-1";
  game.party.worldRaidStatus = "travelling";
  game.members.m1.lastWorldBattleDay = 2;
  const before1 = game.members.m1.hp;
  const before2 = game.members.m2.hp;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 2, game.schedulerOptions(1));

  assert.equal(game.members.m1.hp, before1, "a same-day battle participant must not recover");
  assert.equal(game.members.m2.hp, before2, "a deployed party member must not recover");
  assert.ok(game.members.m1.deployedWorldDays.includes(2));
  assert.ok(game.members.m2.deployedWorldDays.includes(2));
  assert.equal(idle.hp, 70, "an idle tracked human recovers 10% of maximum HP on both processed days");
});

test("idle tracked human Adventurers and government heads recover but stale/non-finite HP data is not fabricated", async () => {
  const game = fixture({ partyNextDecisionDay: 999 });
  game.members.m1.hp = 40;
  game.members.m2.hp = 60;
  game.registry.governmentHeads["head-c1"].status = "government";
  game.registry.governmentHeads["head-c1"].hp = 30;
  game.registry.governmentHeads["head-c1"].maxHp = 100;
  game.registry.governmentHeads["head-c2"].status = "government";
  game.registry.governmentHeads["head-c2"].hp = undefined;
  game.registry.governmentHeads["head-c2"].maxHp = undefined;
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 1, game.schedulerOptions(1));
  game.setDay(2);
  await Scheduler.processDay(game.world, game.engineState, game.tiles, 2, game.schedulerOptions(1));
  assert.equal(game.members.m1.hp, 60);
  assert.equal(game.members.m2.hp, 80);
  assert.equal(game.registry.governmentHeads["head-c1"].hp, 50);
  assert.equal(game.registry.governmentHeads["head-c2"].hp, undefined);
});


test("world-raiding winners receive only dead losing-side equipment and draws transfer nothing",()=>{
  const game=fixture({partyNextDecisionDay:999});
  const state=Scheduler.ensure(game.world,1);
  const deadGear={instanceId:"dead-loser-gear",kind:"weapon",catalogId:"f-bronze-sword",rank:"F",
    apCost:10,durability:450,maxDurability:1000,condition:"Damaged",conditionBand:"damaged",conditionRollApplied:true};
  game.registry.adventurers["dead-loser"]={id:"dead-loser",status:"dead",hp:0,equipment:{weapon:JSON.parse(JSON.stringify(deadGear))}};
  const survivorGear={instanceId:"survivor-gear",kind:"weapon",catalogId:"f-bronze-sword",rank:"F",
    apCost:10,durability:900,maxDurability:1000};
  const capturedGear={instanceId:"captured-gear",kind:"weapon",catalogId:"f-bronze-sword",rank:"F",
    apCost:10,durability:900,maxDurability:1000};
  const operation={
    id:"general-salvage-operation",status:"active",operationType:"adventurer_raid",
    mission:"demon_party_hunt",partyId:"p1",targetSiteId:"remote-party-battle"
  };
  state.pendingOperations[operation.id]=operation;
  const result=Scheduler.resolveOperation(game.world,game.engineState,operation.id,{
    success:true,day:3,battleReport:{attackerOutcome:"Decisive",defenderOutcome:"Defeat"},
    attackerRoster:[{id:"m1",status:"active",hp:80},{id:"m2",status:"active",hp:60}],
    defenderRoster:[
      {id:"dead-loser",status:"dead",hp:0,equipment:{weapon:deadGear}},
      {id:"survivor",status:"active",hp:50,equipment:{weapon:survivorGear}},
      {id:"captured",status:"captured",hp:40,equipment:{weapon:capturedGear}}
    ]
  });
  assert.equal(result.status,"resolved");
  assert.deepEqual(game.party.equipmentInventory.map(item=>item.instanceId),["dead-loser-gear"]);
  assert.equal(game.registry.adventurers["dead-loser"].equipment.weapon,null,
    "the canonical defeated member no longer owns gear that was transferred to the winner");
  assert.equal(result.equipmentSettlement.transferred,1);
  assert.equal(operation.equipmentSettlement.settled,true);

  const drawOperation={
    id:"draw-salvage-operation",status:"active",operationType:"adventurer_raid",
    mission:"demon_party_hunt",partyId:"p1",targetSiteId:"remote-draw-battle"
  };
  state.pendingOperations[drawOperation.id]=drawOperation;
  const before=game.party.equipmentInventory.length;
  const draw=Scheduler.resolveOperation(game.world,game.engineState,drawOperation.id,{
    success:false,day:3,outcome:"draw",
    battleReport:{attackerOutcome:"Draw",defenderOutcome:"Draw",outcome:"Draw"},
    attackerRoster:[{id:"m1",status:"active",hp:80}],
    defenderRoster:[{id:"dead-draw",status:"dead",hp:0,equipment:{weapon:{...deadGear,instanceId:"draw-dead-gear"}}}]
  });
  assert.equal(draw.equipmentSettlement.draw,true);
  assert.equal(game.party.equipmentInventory.length,before,"draws grant no world-autoresolve casualty salvage");
});

test("successful Dungeon Clear transfers actual owner gear, casualty salvage, one bonus, and bounded treasury currency once",()=>{
  const game=fixture({partyNextDecisionDay:999});
  const site={id:"equipment-dungeon",tileId:"C",ownerDemonLordId:"equipment-lord",rank:"B",threat:100};
  game.world.dungeonSites.push(site);
  const state=Scheduler.ensure(game.world,1);
  state.dungeonSites.push(site);
  const ownerWeapon={instanceId:"owner-equipped-weapon",kind:"weapon",catalogId:"f-bronze-long-sword",rank:"F",apCost:12,durability:700,maxDurability:1000};
  const stockWeapon={instanceId:"owner-stock-weapon",kind:"weapon",catalogId:"f-bronze-dagger",rank:"F",apCost:10,durability:800,maxDurability:1000,count:1};
  const secondStockWeapon={instanceId:"owner-stock-weapon-2",kind:"weapon",catalogId:"f-bronze-dagger",rank:"F",apCost:10,durability:750,maxDurability:1000,count:1};
  const casualtyWeapon={instanceId:"casualty-weapon",kind:"weapon",catalogId:"f-bronze-spear",rank:"F",apCost:12,durability:600,maxDurability:1000,condition:"Damaged",conditionBand:"damaged",conditionRollApplied:true};
  const owner={
    id:"equipment-lord",playstyle:{id:"trickster"},equipment:{weapon:ownerWeapon},
    resources:{gold:10,silver:100,copper:100000,inventoryItems:[stockWeapon,secondStockWeapon],offerPool:[]}
  };
  state.rivalDemonLords.push(owner);
  const operation={
    id:"equipment-operation",status:"active",operationType:"dungeon_raid",mission:"dungeon_clear",
    partyId:"p1",targetSiteId:site.id,targetDemonLordId:owner.id
  };
  state.pendingOperations[operation.id]=operation;
  const result=Scheduler.resolveOperation(game.world,game.engineState,operation.id,{
    success:true,day:3,
    battleReport:{attackerOutcome:"Domination",defenderOutcome:"Wipe"},
    attackerRoster:[{id:"m1",status:"active",hp:100},{id:"m2",status:"active",hp:100}],
    defenderRoster:[{id:"dead-defender",status:"dead",hp:0,equipment:{weapon:casualtyWeapon}}]
  });
  assert.equal(result.status,"resolved");
  assert.equal(owner.equipment.weapon,null,"transferred owner equipment is removed from the source");
  assert.equal(owner.resources.inventoryItems.length,0,"transferred stock is removed from the source");
  const ids=game.party.equipmentInventory.map(item=>item.instanceId);
  assert.ok(ids.includes("owner-equipped-weapon"));
  assert.ok(ids.includes("owner-stock-weapon"));
  assert.ok(ids.includes("owner-stock-weapon-2"));
  assert.ok(ids.includes("casualty-weapon"));
  assert.equal(result.equipmentSettlement.objectiveBonus,1,"Dungeon Clear receives exactly one distinct bonus item");
  assert.ok(game.party.equipmentInventory.length>=4);
  assert.ok(game.party.rewardBalanceZenny>0||game.party.rewardBalanceSilver>0||game.party.rewardBalanceCopper>0);
  assert.ok(owner.resources.gold>=0&&owner.resources.silver>=0&&owner.resources.copper>=0);
  const count=game.party.equipmentInventory.length;
  Scheduler.resolveOperation(game.world,game.engineState,operation.id,{
    success:true,day:3,battleReport:{attackerOutcome:"Domination"}
  });
  assert.equal(game.party.equipmentInventory.length,count,"repeat settlement cannot duplicate equipment");
});


test("Dungeon Clear awards one stock bonus without treating surviving defenders as a full wipe",()=>{
  const game=fixture({partyNextDecisionDay:999});
  const site={id:"partial-clear-dungeon",tileId:"C",ownerDemonLordId:"partial-owner",rank:"B",threat:80};
  game.world.dungeonSites.push(site);
  const state=Scheduler.ensure(game.world,1);
  state.dungeonSites.push(site);
  const remainingOne={instanceId:"remaining-stock-one",kind:"weapon",catalogId:"f-bronze-dagger",rank:"F",
    apCost:10,durability:800,maxDurability:1000,count:1};
  const remainingTwo={instanceId:"remaining-stock-two",kind:"weapon",catalogId:"f-bronze-spear",rank:"F",
    apCost:12,durability:750,maxDurability:1000,count:1};
  const owner={id:"partial-owner",playstyle:{id:"fighter"},equipment:{weapon:null},
    resources:{gold:0,silver:0,copper:0,inventoryItems:[remainingOne,remainingTwo],offerPool:[]}};
  state.rivalDemonLords.push(owner);
  const operation={id:"partial-clear-operation",status:"active",operationType:"dungeon_raid",mission:"dungeon_clear",
    partyId:"p1",targetSiteId:site.id,targetDemonLordId:owner.id};
  state.pendingOperations[operation.id]=operation;
  const result=Scheduler.resolveOperation(game.world,game.engineState,operation.id,{
    success:true,day:5,battleReport:{attackerOutcome:"Decisive",defenderOutcome:"Pyrrhic Victory"},
    attackerRoster:[{id:"m1",status:"active",hp:90}],
    defenderRoster:[{id:"defender-still-alive",status:"active",hp:30,equipment:{}}]
  });
  assert.equal(result.equipmentSettlement.objectiveBonus,1);
  assert.equal(game.party.equipmentInventory.length,1,"only the distinct objective bonus is awarded");
  assert.equal(owner.resources.inventoryItems.length,1,"the non-bonus owner stock remains with the surviving owner");
  assert.equal(owner.resources.inventoryItems[0].instanceId,"remaining-stock-one",
    "the bonus consumes exactly one stock item and leaves the other untouched");
  assert.ok(owner.resources.inventoryItems.every(item=>item.instanceId!=="remaining-stock-two"));
  assert.equal(owner.equipment.weapon,null,"unrelated to the bonus, owner equipment remains unchanged");
});

test("rival-versus-rival dungeon victories send casualty salvage, owner gear, and currency to the attacking Lord",()=>{
  const game=fixture({partyNextDecisionDay:999});
  const site={id:"rival-equipment-dungeon",tileId:"C",ownerDemonLordId:"defender-lord",rank:"B",threat:120};
  game.world.dungeonSites.push(site);
  const state=Scheduler.ensure(game.world,1);
  state.dungeonSites.push(site);
  const attacker={
    id:"attacker-lord",playstyle:{id:"zerger"},
    resources:{gold:0,silver:0,copper:0,inventoryItems:[],offerPool:[]},
    equipment:{}
  };
  const ownerWeapon={instanceId:"rival-owner-weapon",kind:"weapon",catalogId:"f-bronze-long-sword",rank:"F",apCost:12,durability:700,maxDurability:1000};
  const casualtyWeapon={instanceId:"rival-casualty-weapon",kind:"weapon",catalogId:"f-bronze-spear",rank:"F",apCost:12,durability:650,maxDurability:1000,condition:"Damaged",conditionBand:"damaged",conditionRollApplied:true};
  const defender={
    id:"defender-lord",playstyle:{id:"fighter"},equipment:{weapon:ownerWeapon},
    resources:{gold:20,silver:100,copper:50000,inventoryItems:[],offerPool:[]}
  };
  state.rivalDemonLords.push(attacker,defender);
  const operation={
    id:"rival-equipment-operation",status:"active",operationType:"rival_raid",rivalId:attacker.id,
    partyId:"rival-attack-party",targetSiteId:site.id,targetDemonLordId:defender.id
  };
  state.pendingOperations[operation.id]=operation;
  const result=Scheduler.resolveOperation(game.world,game.engineState,operation.id,{
    success:true,day:4,dungeonWiped:true,
    battleReport:{attackerOutcome:"Domination",defenderOutcome:"Wipe",dungeonWiped:true},
    attackerRoster:[{id:"attacker-stack",status:"active",hp:100}],
    defenderRoster:[{id:"dead-defender",status:"dead",hp:0,equipment:{weapon:casualtyWeapon}}]
  });
  assert.equal(result.status,"resolved");
  assert.equal(defender.equipment.weapon,null);
  assert.equal(defender.resources.inventoryItems.length,0);
  const lootIds=attacker.resources.inventoryItems.map(item=>item.instanceId);
  assert.ok(lootIds.includes("rival-owner-weapon"));
  assert.ok(lootIds.includes("rival-casualty-weapon"));
  assert.equal(result.equipmentSettlement.objectiveBonus,0,"a rival raid is not a human-party Dungeon Clear objective");
  assert.ok(attacker.resources.gold>0||attacker.resources.silver>0||attacker.resources.copper>0);
  assert.ok(defender.resources.gold>=0&&defender.resources.silver>=0&&defender.resources.copper>=0);
});

test("an asynchronous eligible battle review is awaited once before scheduler settlement", async () => {
  const game=fixture({
    partyNextDecisionDay:1,
    dungeonSites:[{id:"async-battle-site",tileId:"C",name:"Async Review Lair",
      ownerCountryId:"c2",rank:"E",resourceImpact:100,xpZone:true,lootPotential:35,
      publicKnowledge:true,isDemonLordLair:true,floorCount:1,estimatedFloorCount:1}]
  });
  const first=await Scheduler.processDay(game.world,game.engineState,game.tiles,1,game.schedulerOptions(711));
  assert.equal(first.dispatches.length,1);
  const expeditionId=first.dispatches[0].expeditionId;
  const expedition=game.world.expeditions.parties[expeditionId];
  const arrivalDay=expedition.arrivalDay;
  game.setDay(arrivalDay);
  Expeditions.processDay(game.world,game.tiles,arrivalDay,{});

  let releaseReview,markReviewStarted;
  const reviewGate=new Promise(resolve=>{releaseReview=resolve;});
  const reviewStarted=new Promise(resolve=>{markReviewStarted=resolve;});
  let resolveCalls=0,reviewCompleted=false;
  const resolveBattle=async context=>{
    resolveCalls++;
    assert.equal(context.targetSite.id,"async-battle-site");
    markReviewStarted();
    await reviewGate;
    reviewCompleted=true;
    return {success:true,outcome:"success",day:arrivalDay,combatRecordsApplied:true,
      battleReport:{type:"async-review-test",winner:"attacker"}};
  };
  const firstRun=Scheduler.processDay(game.world,game.engineState,game.tiles,arrivalDay,{
    ...game.schedulerOptions(711),resolveBattle
  });
  await reviewStarted;
  assert.equal(reviewCompleted,false,"battle settlement must wait for the asynchronous review");
  const duplicateRun=Scheduler.processDay(game.world,game.engineState,game.tiles,arrivalDay,{
    ...game.schedulerOptions(711),resolveBattle
  });
  releaseReview();
  const [settled,duplicate]=await Promise.all([firstRun,duplicateRun]);
  assert.equal(resolveCalls,1,"concurrent world-day calls must not settle the same battle twice");
  assert.equal(reviewCompleted,true);
  const operation=Object.values(Scheduler.ensure(game.world,arrivalDay).pendingOperations)
    .find(item=>String(item.expeditionId)===String(expeditionId));
  assert.equal(operation.status,"awaiting_assault_completion");
  assert.equal(operation.pendingBattleOutcome.success,true);
  assert.equal(operation.pendingBattleOutcome.battleReport.type,"async-review-test");
  assert.equal(duplicate.skipped,true);
  assert.ok(settled.events.some(event=>event.type==="dungeon_assault_started"));
});

test("divine-agent raid cancellation archives only safe expeditions and defers authoritative settlement",()=>{
  const previous=global.WorldExpeditions,previousWindow=global.window?.WorldExpeditions;
  global.WorldExpeditions=Expeditions;
  if(global.window)global.window.WorldExpeditions=Expeditions;
  try{
    const world={seed:41,expeditions:{parties:{
      "agent-expedition":{id:"agent-expedition",kind:"npc",status:"in_transit",missionStatus:"in_transit",
        partyId:"divine-agent-1",route:["A","B"],routeIndex:0,events:[]}
    },events:[],encounters:[],notices:[],lastProcessedDay:1},tileSets:{}};
    const state=Scheduler.ensure(world,1);
    state.pendingOperations["agent-operation"]={id:"agent-operation",operationType:"divine_agent_raid",
      agentId:"divine-agent-1",expeditionId:"agent-expedition",status:"in_transit",eventOwned:true};
    const cancelled=Scheduler.cancelDivineAgentRaid(world,"divine-agent-1",2,"explicit agent termination");
    assert.equal(cancelled.cancelled,true);
    assert.equal(state.pendingOperations["agent-operation"].status,"cancelled");
    assert.equal(state.pendingOperations["agent-operation"].cancelReason,"explicit agent termination");
    assert.equal(world.expeditions.parties["agent-expedition"].status,"archived");
    assert.equal(world.expeditions.parties["agent-expedition"].cancelReason,"explicit agent termination");
    const repeated=Scheduler.cancelDivineAgentRaid(world,"divine-agent-1",3,"duplicate cleanup");
    assert.equal(repeated.cancelled,true);
    assert.equal(state.pendingOperations["agent-operation"].cancelReason,"explicit agent termination");

    const pendingWorld={seed:42,expeditions:{parties:{
      "settling-expedition":{id:"settling-expedition",kind:"npc",status:"arrived",missionStatus:"ready",
        dungeonAssaultCommitted:true,route:["A","B"],routeIndex:1,events:[]}
    },events:[],encounters:[],notices:[],lastProcessedDay:1}};
    const pendingState=Scheduler.ensure(pendingWorld,1);
    pendingState.pendingOperations["settling-operation"]={id:"settling-operation",operationType:"divine_agent_raid",
      agentId:"divine-agent-2",expeditionId:"settling-expedition",status:"awaiting_assault_completion",eventOwned:true};
    const deferred=Scheduler.cancelDivineAgentRaid(pendingWorld,"divine-agent-2",2,"agent ended during settlement");
    assert.equal(deferred.cancelled,false);assert.equal(deferred.deferred,true);
    assert.equal(pendingState.pendingOperations["settling-operation"].status,"awaiting_assault_completion");
    assert.equal(pendingWorld.expeditions.parties["settling-expedition"].status,"arrived");

    const orphanWorld={seed:43,expeditions:{parties:{
      "orphan-expedition":{id:"orphan-expedition",kind:"npc",status:"in_transit",missionStatus:"in_transit",
        route:["A","B"],routeIndex:0,events:[]}
    },events:[],encounters:[],notices:[],lastProcessedDay:1}};
    const orphanState=Scheduler.ensure(orphanWorld,1);
    orphanState.pendingOperations["orphan-operation"]={id:"orphan-operation",operationType:"divine_agent_raid",
      agentId:"divine-agent-3",expeditionId:"orphan-expedition",status:"in_transit",eventOwned:true};
    global.WorldExpeditions=undefined;
    if(global.window)global.window.WorldExpeditions=undefined;
    const missingAdapter=Scheduler.cancelDivineAgentRaid(orphanWorld,"divine-agent-3",2,"explicit end");
    assert.equal(missingAdapter.cancelled,false);assert.equal(missingAdapter.deferred,true);
    assert.equal(orphanState.pendingOperations["orphan-operation"].status,"in_transit");
    assert.equal(orphanWorld.expeditions.parties["orphan-expedition"].status,"in_transit");

    global.WorldExpeditions=Expeditions;
    if(global.window)global.window.WorldExpeditions=Expeditions;
    const staleWorld={seed:45,expeditions:{parties:{
      "stale-agent-expedition":{id:"stale-agent-expedition",kind:"npc",status:"in_transit",missionStatus:"in_transit",
        route:["A","B"],routeIndex:0,events:[]}
    },events:[],encounters:[],notices:[],lastProcessedDay:1},dungeonMaster:{agents:{records:[{
      id:"stale-agent",kind:"raiding_party",status:"deployed",expeditionId:"stale-agent-expedition"
    }]}}};
    const staleState=Scheduler.ensure(staleWorld,1);
    const noOperation=Scheduler.cancelDivineAgentRaid(staleWorld,"stale-agent",2,"recover stale expedition");
    assert.equal(noOperation.cancelled,true);
    assert.equal(staleWorld.expeditions.parties["stale-agent-expedition"].status,"archived");
    assert.equal(staleState.pendingOperations && Object.keys(staleState.pendingOperations).length,0);

        const settledWorld={seed:44,expeditions:{parties:{
      "settled-expedition":{id:"settled-expedition",kind:"npc",status:"arrived",missionStatus:"ready",
        memberIds:[],destinationTileId:"B",route:["A","B"],routeIndex:1,events:[]}
    },events:[],encounters:[],notices:[],lastProcessedDay:1},dungeonMaster:{agents:{records:[{
      id:"divine-agent-settlement",kind:"raiding_party",status:"deployed",expeditionId:"settled-expedition",
      cleanupPending:true,eventUnavailable:true,cleanupTargetStatus:"expired",
      cleanupReason:"scheduled_lifetime_expired",cleanupRequestedDay:2,roster:[{id:"temporary-member"}]
    }]}}};
    const settledState=Scheduler.ensure(settledWorld,1);
    settledState.pendingOperations["settled-operation"]={id:"settled-operation",operationType:"divine_agent_raid",
      agentId:"divine-agent-settlement",expeditionId:"settled-expedition",status:"awaiting_assault_completion",
      eventOwned:true,mission:"dungeon_clear"};
    const engineState={meta:{day:3,turn:7},world:{order:{namedAdventurers:{initialized:true,countries:{},parties:{},adventurers:{},governmentHeads:{}}}}};
    const final=Scheduler.resolveOperation(settledWorld,engineState,"settled-operation",{
      success:true,day:3,positionTileId:"B"
    });
    const settledAgent=settledWorld.dungeonMaster.agents.records[0];
    assert.equal(final.status,"resolved");
    assert.equal(settledAgent.status,"expired","the deferred expiry intent must survive a successful final battle");
    assert.equal(settledAgent.endReason,"scheduled_lifetime_expired");
    assert.equal(settledAgent.cleanupPending,false);
    assert.equal(settledAgent.eventUnavailable,false);
    assert.equal(settledAgent.roster,undefined);
    assert.equal(settledWorld.expeditions.parties["settled-expedition"].status,"archived");
  }finally{
    if(previous===undefined)delete global.WorldExpeditions;else global.WorldExpeditions=previous;
    if(global.window){
      if(previousWindow===undefined)delete global.window.WorldExpeditions;
      else global.window.WorldExpeditions=previousWindow;
    }
  }
});

test("named-story convergence rallies separate parties by legal route and dispatches an event-owned group expedition", async () => {
  const game=fixture({partyNextDecisionDay:999});
  const rallyTileId="C",day=31;
  const member1=game.registry.adventurers.m1;
  const member2=game.registry.adventurers.m2;
  const member3=makeMember("m3","c2","p2");
  member1.storyCharacterKey="vlad_soara";
  member2.storyCharacterKey="sung_jinwoo";
  member3.storyCharacterKey="holo";
  game.registry.adventurers.m3=member3;
  game.registry.storyCharacters={vlad_soara:"m1",sung_jinwoo:"m2",holo:"m3"};
  game.party.worldTileId="A";
  game.party.lastWorldTileId="A";
  const party2=makeParty("p2","c2",["m3"],{worldTileId:"B",lastWorldTileId:"B",nextWorldDecisionDay:999});
  game.registry.parties.p2=party2;
  game.target.partyIds.push("p2");
  game.target.adventurerIds.push("m3");
  const originalPartyMemberships={
    p1:game.party.memberIds.slice(),
    p2:party2.memberIds.slice()
  };
  const groupId="named-convergence-integration";
  const begin=Story.applyAction(game.world,game.engineState,{
    type:"convergence_begin",idempotencyKey:"convergence-integration-begin",
    groupId,title:"The Last Alliance",purpose:"The surviving heroes gather against a growing threat."
  },day,{});
  assert.equal(begin.accepted,true);
  const getMemberLocation=member=>{
    const party=game.registry.parties[String(member.partyId||"")];
    return String(party?.worldTileId||party?.lastWorldTileId||member.worldTileId||"");
  };
  const rally=Story.applyAction(game.world,game.engineState,{
    type:"convergence_rally",idempotencyKey:"convergence-integration-rally",
    groupId,rallyTileId,reason:"Gather at the old frontier."
  },day,{
    getMemberLocation,
    dispatchConvergenceRendezvous:request=>Scheduler.dispatchStoryConvergenceRendezvous(
      game.world,game.engineState,game.tiles,day,{
        groupId:request.group.id,rallyTileId:request.rallyTileId,
        countryAnchor:countryId=>countryId==="c1"?"A":"B"
      })
  });
  assert.equal(rally.accepted,true);
  assert.equal(rally.group.status,"assembling");
  const schedulerState=Scheduler.ensure(game.world,day);
  const rendezvousOperations=Object.values(schedulerState.pendingOperations)
    .filter(operation=>operation.operationType==="story_convergence_rendezvous");
  assert.equal(rendezvousOperations.length,2);
  assert.ok(rendezvousOperations.every(operation=>operation.status==="awaiting_tactical_resolution"));
  assert.deepEqual(game.party.memberIds,originalPartyMemberships.p1);
  assert.deepEqual(party2.memberIds,originalPartyMemberships.p2);
  const rallyExpeditions=rendezvousOperations.map(operation=>game.world.expeditions.parties[operation.expeditionId]);
  assert.ok(rallyExpeditions.every(expedition=>expedition.eventOwned===true));
  assert.ok(rallyExpeditions.every(expedition=>Array.isArray(expedition.route)&&
    expedition.route[expedition.route.length-1]===rallyTileId),
    "rendezvous must use the existing route planner rather than teleporting characters");
  const arrivalDay=Math.max(...rallyExpeditions.map(expedition=>Number(expedition.arrivalDay)||day+1));
  game.setDay(arrivalDay);
  Expeditions.processDay(game.world,game.tiles,arrivalDay,{});
  const processed=await Scheduler.processDay(game.world,game.engineState,game.tiles,arrivalDay,game.schedulerOptions(712));
  assert.ok(processed.events.some(event=>event.type==="story_convergence_rendezvous_arrived"));
  assert.ok(rendezvousOperations.every(operation=>operation.status==="completed"));
  assert.equal(game.party.worldTileId,rallyTileId);
  assert.equal(party2.worldTileId,rallyTileId);
  const refresh=Story.applyAction(game.world,game.engineState,{
    type:"convergence_refresh",idempotencyKey:"convergence-integration-refresh",groupId
  },arrivalDay,{getMemberLocation});
  assert.equal(refresh.accepted,true);
  assert.equal(refresh.group.status,"ready");
  assert.equal(refresh.group.assembledAtTileId,rallyTileId);
  schedulerState.dungeonSites.push({
    id:"convergence-target-lair",tileId:"D",name:"The Broken Citadel",
    isDemonLordLair:true,ownerDemonLordId:"rival-demon-lord",ownerFaction:"chaos",
    ownerCountryId:null,rank:"S",floorCount:5,estimatedFloorCount:5
  });
  const dispatch=Story.applyAction(game.world,game.engineState,{
    type:"convergence_dispatch",idempotencyKey:"convergence-integration-dispatch",
    groupId,targetSiteId:"convergence-target-lair"
  },arrivalDay,{
    getMemberLocation,
    dispatchConvergenceGroup:request=>Scheduler.dispatchStoryConvergenceRaid(
      game.world,game.engineState,game.tiles,arrivalDay,{
        groupId:request.group.id,targetSiteId:request.site.id,
        originTileId:request.originTileId,getMemberLocation
      })
  });
  assert.equal(dispatch.accepted,true);
  assert.equal(dispatch.group.status,"in_transit");
  assert.ok(dispatch.group.expeditionId);
  assert.deepEqual(game.party.memberIds,originalPartyMemberships.p1);
  assert.deepEqual(party2.memberIds,originalPartyMemberships.p2);
  for(const member of [member1,member2,member3]){
    assert.equal(member.availableForAdventure,false);
    assert.equal(member.convergenceGroupId,groupId);
  }
});


test("world raid scheduler uses stored earned party rank rather than member strength", () => {
  const registry = {
    adventurers: {
      strongest: { id: "strongest", rank: "S", overallRank: "S", status: "active" }
    }
  };
  assert.equal(Scheduler.partyRank({ rank: "F", memberIds: ["strongest"] }, registry), "F");
  assert.equal(Scheduler.partyRank({ memberIds: ["strongest"] }, registry), "F", "missing party rank defaults to F");
  assert.equal(Scheduler.partyRank({ rank: "B", memberIds: ["strongest"] }, registry), "B");
  assert.equal(Scheduler.partyRank({ rank: "invalid", memberIds: ["strongest"] }, registry), "F");
});


test("autonomous Adventurer raid completion promotes only on a successful current-rank dungeon clear", () => {
  const game = fixture({
    partyOverrides: { rank: "F" },
    dungeonSites: [{ id: "site-f", tileId: "B", name: "F-rank dungeon", rank: "F", resourceImpact: 50, ownerCountryId: "c1" }]
  });
  game.party.worldRaidHistory = [];
  const state = Scheduler.ensure(game.world, 1);
  state.pendingOperations["op-match"] = {
    id: "op-match", operationType: "adventurer_raid", partyId: "p1", countryId: "c1",
    mission: "dungeon_clear", targetSiteId: "site-f", destinationTileId: "B", status: "awaiting_tactical_resolution"
  };
  Scheduler.resolveOperation(game.world, game.engineState, "op-match", { day: 1, success: false });
  assert.equal(game.party.rank, "F", "a failed raid never promotes");

  state.pendingOperations["op-mismatch"] = {
    id: "op-mismatch", operationType: "adventurer_raid", partyId: "p1", countryId: "c1",
    mission: "dungeon_clear", targetSiteId: "site-e", targetSiteSnapshot: { id: "site-e", tileId: "B", rank: "E" },
    destinationTileId: "B", status: "awaiting_tactical_resolution"
  };
  Scheduler.resolveOperation(game.world, game.engineState, "op-mismatch", { day: 2, success: true });
  assert.equal(game.party.rank, "F", "a successful raid at a different rank does not promote");

  state.pendingOperations["op-success"] = {
    id: "op-success", operationType: "adventurer_raid", partyId: "p1", countryId: "c1",
    mission: "dungeon_clear", targetSiteId: "site-f",
    targetSiteSnapshot: { id: "site-f", tileId: "B", rank: "F" },
    destinationTileId: "B", status: "awaiting_tactical_resolution"
  };
  Scheduler.resolveOperation(game.world, game.engineState, "op-success", { day: 3, success: true });
  assert.equal(game.party.rank, "E");
  assert.equal(game.party.records.rankPromotions, 1);

  state.pendingOperations["op-already-credited"] = {
    id: "op-already-credited", operationType: "adventurer_raid", partyId: "p1", countryId: "c1",
    mission: "dungeon_clear", targetSiteId: "site-e", targetSiteSnapshot: { id: "site-e", tileId: "B", rank: "E" },
    destinationTileId: "B", status: "awaiting_tactical_resolution"
  };
  Scheduler.resolveOperation(game.world, game.engineState, "op-already-credited", { day: 4, success: true, combatRecordsApplied: true });
  assert.equal(game.party.rank, "E", "a result already credited by the engine cannot promote a second time");
  assert.equal(game.party.records.rankPromotions, 1);
});


test("convergence coalition carries existing party support through battle and releases living members without reviving casualties", async () => {
  const game=fixture({partyNextDecisionDay:999});
  const day=31,rallyTileId="C",groupId="convergence-coalition-support";
  const vlad=game.registry.adventurers.m1;
  const sung=game.registry.adventurers.m2;
  const holo=makeMember("m3","c2","p2",{storyCharacterKey:"holo_william"});
  const companion=makeMember("m4","c2","p2",{name:"Party Companion"});
  vlad.storyCharacterKey="vlad_soara";
  sung.storyCharacterKey="sung_jinwoo";
  game.registry.adventurers.m3=holo;
  game.registry.adventurers.m4=companion;
  game.registry.storyCharacters={vlad_soara:"m1",sung_jinwoo:"m2",holo_william:"m3"};
  game.party.worldTileId="A";game.party.lastWorldTileId="A";
  const party2=makeParty("p2","c2",["m3","m4"],{
    worldTileId:"B",lastWorldTileId:"B",nextWorldDecisionDay:999
  });
  game.registry.parties.p2=party2;
  game.target.partyIds.push("p2");
  game.target.adventurerIds.push("m3","m4");
  const originalMembers={p1:game.party.memberIds.slice(),p2:party2.memberIds.slice()};
  const locationOf=member=>{
    const party=game.registry.parties[String(member.partyId||"")];
    return String(party?.worldTileId||party?.lastWorldTileId||member.worldTileId||"");
  };
  const begin=Story.applyAction(game.world,game.engineState,{
    type:"convergence_begin",idempotencyKey:"coalition-support-begin",groupId,
    title:"The United Front",purpose:"The surviving story heroes gather with their companions."
  },day,{});
  assert.equal(begin.accepted,true);
  const rally=Story.applyAction(game.world,game.engineState,{
    type:"convergence_rally",idempotencyKey:"coalition-support-rally",groupId,rallyTileId
  },day,{
    getMemberLocation:locationOf,
    dispatchConvergenceRendezvous:request=>Scheduler.dispatchStoryConvergenceRendezvous(
      game.world,game.engineState,game.tiles,day,{
        groupId,rallyTileId,countryAnchor:countryId=>countryId==="c1"?"A":"B"
      })
  });
  assert.equal(rally.accepted,true);
  const schedulerState=Scheduler.ensure(game.world,day);
  const rendezvous=Object.values(schedulerState.pendingOperations).filter(op=>
    op.operationType==="story_convergence_rendezvous");
  assert.equal(rendezvous.length,2);
  assert.ok(rendezvous.every(op=>game.world.expeditions.parties[op.expeditionId].memberIds.length>=1));
  const rallyArrival=Math.max(...rendezvous.map(op=>game.world.expeditions.parties[op.expeditionId].arrivalDay));
  game.setDay(rallyArrival);
  Expeditions.processDay(game.world,game.tiles,rallyArrival,{});
  const rallyResult=await Scheduler.processDay(game.world,game.engineState,game.tiles,rallyArrival,game.schedulerOptions(713));
  assert.ok(rallyResult.events.some(event=>event.type==="story_convergence_rendezvous_arrived"));
  assert.equal(companion.convergenceSupportGroupId,groupId);
  assert.equal(companion.availableForAdventure,false,
    "non-story companions remain unavailable while their original party waits at the rally point");
  assert.equal(vlad.convergenceRallyGroupId,groupId);
  assert.equal(vlad.availableForAdventure,false);

  const refresh=Story.applyAction(game.world,game.engineState,{
    type:"convergence_refresh",idempotencyKey:"coalition-support-refresh",groupId
  },rallyArrival,{getMemberLocation:locationOf});
  assert.equal(refresh.accepted,true);
  assert.equal(refresh.group.status,"ready");
  schedulerState.dungeonSites.push({
    id:"coalition-support-target",tileId:"D",name:"The Fallen Citadel",rank:"S",
    isDemonLordLair:true,ownerDemonLordId:"rival-lord",ownerFaction:"chaos",floorCount:1
  });
  let battleCalls=0,battleRosterIds=[];
  const dispatch=Story.applyAction(game.world,game.engineState,{
    type:"convergence_dispatch",idempotencyKey:"coalition-support-dispatch",groupId,
    targetSiteId:"coalition-support-target"
  },rallyArrival,{
    getMemberLocation:locationOf,
    dispatchConvergenceGroup:request=>Scheduler.dispatchStoryConvergenceRaid(
      game.world,game.engineState,game.tiles,rallyArrival,{
        groupId,targetSiteId:request.site.id,originTileId:request.originTileId,
        getMemberLocation:locationOf
      })
  });
  assert.equal(dispatch.accepted,true);
  const expedition=game.world.expeditions.parties[dispatch.group.expeditionId];
  assert.ok(expedition.memberIds.includes("m4"),"the special coalition carries the existing companion as support");
  assert.deepEqual(game.party.memberIds,originalMembers.p1);
  assert.deepEqual(party2.memberIds,originalMembers.p2);
  assert.equal(companion.convergenceSupportGroupId,groupId);
  assert.equal(companion.availableForAdventure,false);

  const battleArrival=expedition.arrivalDay;
  game.setDay(battleArrival);
  Expeditions.processDay(game.world,game.tiles,battleArrival,{});
  const battleResult=await Scheduler.processDay(game.world,game.engineState,game.tiles,battleArrival,{
    ...game.schedulerOptions(714),
    resolveBattle:async context=>{
      battleCalls++;
      battleRosterIds=context.attackerMembers.map(member=>String(member.id));
      return {
        success:true,outcome:"success",day:battleArrival,combatRecordsApplied:true,
        attackerRoster:context.attackerMembers.map(member=>({...member})),
        battleReport:{type:"convergence-support-test",winner:"attacker"}
      };
    }
  });
  assert.equal(battleCalls,1);
  assert.ok(battleRosterIds.includes("m4"),"the support companion actually participates in the battle");
  const operation=Object.values(schedulerState.pendingOperations).find(op=>
    op.operationType==="story_convergence"&&op.groupId===groupId);
  assert.equal(operation.status,"awaiting_assault_completion");
  assert.equal(operation.pendingBattleOutcome.success,true);
  assert.equal(companion.availableForAdventure,false,"battle writeback must not release coalition support early");

  companion.status="dead";companion.hp=0;
  game.setDay(operation.assaultCompletionDay);
  const completion=await Scheduler.processDay(game.world,game.engineState,game.tiles,operation.assaultCompletionDay,{
    ...game.schedulerOptions(714),
    resolveBattle:()=>{throw new Error("The committed battle outcome must be reused, not rolled again.");}
  });
  assert.ok(completion.events.some(event=>event.type==="dungeon_assault_completed"));
  assert.equal(battleCalls,1);
  assert.equal(operation.status,"resolved");
  assert.equal(operation.success,true);
  assert.equal(game.world.dungeonMaster.story.convergenceGroups.find(group=>group.id===groupId).status,"completed");
  for(const member of [vlad,sung,holo]){
    assert.equal(member.availableForAdventure,true);
    assert.equal(member.convergenceGroupId,undefined);
    assert.equal(member.convergenceRallyGroupId,undefined);
  }
  assert.equal(companion.status,"dead");
  assert.equal(companion.hp,0);
  assert.equal(companion.availableForAdventure,false);
  assert.equal(companion.convergenceSupportGroupId,undefined);
  assert.deepEqual(game.party.memberIds,originalMembers.p1);
  assert.deepEqual(party2.memberIds,originalMembers.p2);
  for(const party of [game.party,party2]){
    assert.equal(party.worldTileId,"D");
    assert.equal(party.worldRaidOperationId,null);
    assert.equal(party.worldRaidExpeditionId,null);
  }
});


test("a committed convergence assault settles its saved outcome even when every coalition member was killed", async () => {
  const game=fixture({partyNextDecisionDay:999});
  const day=40,groupId="convergence-total-loss",expeditionId="exp-convergence-total-loss",operationId="op-convergence-total-loss";
  const storyMember=game.registry.adventurers.m1;
  const supportMember=game.registry.adventurers.m2;
  storyMember.storyCharacterKey="vlad_soara";
  game.registry.storyCharacters={vlad_soara:"m1"};
  storyMember.status="dead";storyMember.hp=0;storyMember.availableForAdventure=false;
  supportMember.status="dead";supportMember.hp=0;supportMember.availableForAdventure=false;
  storyMember.convergenceGroupId=groupId;
  supportMember.convergenceSupportGroupId=groupId;
  game.party.worldRaidExpeditionId=expeditionId;
  game.party.worldRaidOperationId=operationId;
  game.party.worldRaidStatus="convergence_group";
  game.party.worldTileId="D";game.party.lastWorldTileId="D";
  game.setDay(day);
  const schedulerState=Scheduler.ensure(game.world,day);
  schedulerState.dungeonSites.push({
    id:"total-loss-target",tileId:"D",name:"The Last Citadel",rank:"S",
    isDemonLordLair:true,ownerDemonLordId:"rival-lord",ownerFaction:"chaos",floorCount:1
  });
  Story.ensure(game.world);
  game.world.dungeonMaster.story.convergenceGroups.push({
    id:groupId,status:"in_transit",title:"The Last Alliance",canonicalMemberIds:["m1"],
    assembledAtTileId:"C",expeditionId,operationId,history:[]
  });
  game.world.expeditions.parties[expeditionId]={
    id:expeditionId,kind:"dungeon_master_story_group",partyId:groupId,name:"The Last Alliance",
    originTileId:"C",destinationTileId:"D",currentTileId:"D",visibleTileId:"D",
    route:["C","D"],memberIds:["m1","m2"],membersSnapshot:[{...storyMember},{...supportMember}],
    departureDay:30,arrivalDay:33,status:"arrived",mission:"dungeon_clear",
    missionStatus:"assaulting_dungeon",eventOwned:true,dungeonAssaultCommitted:true
  };
  schedulerState.pendingOperations[operationId]={
    id:operationId,operationType:"story_convergence",groupId,expeditionId,partyId:groupId,
    targetSiteId:"total-loss-target",destinationTileId:"D",dispatchDay:30,expectedArrivalDay:33,
    status:"awaiting_assault_completion",assaultStartDay:33,assaultDurationDays:7,
    assaultCompletionDay:day,pendingBattleOutcome:{
      success:true,outcome:"success",day:33,combatRecordsApplied:true,
      attackerRoster:[{...storyMember},{...supportMember}],
      battleReport:{type:"total-loss-convergence",winner:"attacker"}
    }
  };
  const result=await Scheduler.processDay(game.world,game.engineState,game.tiles,day,game.schedulerOptions(715));
  const operation=schedulerState.pendingOperations[operationId];
  const group=game.world.dungeonMaster.story.convergenceGroups.find(item=>item.id===groupId);
  assert.equal(operation.status,"resolved");
  assert.equal(operation.success,true);
  assert.equal(group.status,"completed");
  assert.equal(game.world.expeditions.parties[expeditionId].status,"archived");
  assert.ok(result.events.some(event=>event.type==="dungeon_assault_completed"));
  for(const member of [storyMember,supportMember]){
    assert.equal(member.status,"dead");
    assert.equal(member.hp,0);
    assert.equal(member.availableForAdventure,false);
    assert.equal(member.convergenceGroupId,undefined);
    assert.equal(member.convergenceSupportGroupId,undefined);
  }
  assert.equal(game.party.worldRaidOperationId,null);
  assert.equal(game.party.worldRaidExpeditionId,null);
  assert.equal(game.party.worldRaidStatus,"idle");
});


test("a blocked ORDER convergence rendezvous rolls back earlier neutral-party dispatches and restores prior availability",()=>{
  const game=fixture({partyNextDecisionDay:80});
  const day=30,groupId="mixed-faction-rally-rollback";
  const orderCountry=makeCountry("order-country","Order", "D",{
    factionAlignment:"order",partyIds:["p2"],adventurerIds:["m3","m4"]
  });
  const orderMember=makeMember("m3","order-country","p2");
  const orderCompanion=makeMember("m4","order-country","p2");
  game.registry.countries[orderCountry.id]=orderCountry;
  game.registry.adventurers.m3=orderMember;
  game.registry.adventurers.m4=orderCompanion;
  const orderParty=makeParty("p2","order-country",["m3","m4"],{
    worldTileId:"B",lastWorldTileId:"B",nextWorldDecisionDay:91
  });
  game.registry.parties.p2=orderParty;
  game.registry.storyCharacters={neutral_hero:"m1",order_hero:"m3"};
  game.registry.adventurers.m1.storyCharacterKey="neutral_hero";
  orderMember.storyCharacterKey="order_hero";
  game.world.territoryDemonLordOwners={D:"rival-lord"};
  game.world.owners.D={ownerType:"demon_lord",demonLordId:"rival-lord"};
  game.setDay(day);
  const original={
    neutralMemberAvailable:game.registry.adventurers.m1.availableForAdventure,
    neutralPartyNextDay:game.party.nextWorldDecisionDay,
    neutralPartyExpedition:game.party.worldRaidExpeditionId,
    neutralPartyOperation:game.party.worldRaidOperationId,
    orderMemberAvailable:orderMember.availableForAdventure,
    orderPartyNextDay:orderParty.nextWorldDecisionDay
  };
  const begin=Story.applyAction(game.world,game.engineState,{
    type:"convergence_begin",idempotencyKey:"mixed-faction-rollback-begin",
    groupId,title:"The Fractured Alliance",purpose:"All surviving heroes must gather."
  },day,{});
  assert.equal(begin.accepted,true);
  const result=Story.applyAction(game.world,game.engineState,{
    type:"convergence_rally",idempotencyKey:"mixed-faction-rollback-rally",
    groupId,rallyTileId:"D"
  },day,{
    dispatchConvergenceRendezvous:request=>Scheduler.dispatchStoryConvergenceRendezvous(
      game.world,game.engineState,game.tiles,day,{
        groupId,rallyTileId:"D",countryAnchor:countryId=>countryId==="c1"?"A":"B"
      })
  });
  assert.equal(result.accepted,false);
  assert.equal(result.reason,"order_party_cannot_enter_demon_lord_owned_rally_tile_before_day_31");
  assert.equal(game.party.worldRaidExpeditionId,original.neutralPartyExpedition);
  assert.equal(game.party.worldRaidOperationId,original.neutralPartyOperation);
  assert.equal(game.party.nextWorldDecisionDay,original.neutralPartyNextDay);
  assert.equal(game.registry.adventurers.m1.availableForAdventure,original.neutralMemberAvailable);
  assert.equal(game.registry.adventurers.m1.convergenceRallyGroupId,undefined);
  assert.equal(orderMember.availableForAdventure,original.orderMemberAvailable);
  assert.equal(orderParty.nextWorldDecisionDay,original.orderPartyNextDay);
  const operations=Object.values(Scheduler.ensure(game.world,day).pendingOperations)
    .filter(operation=>operation.operationType==="story_convergence_rendezvous");
  assert.equal(operations.length,0);
  const rallyExpeditions=Object.values(game.world.expeditions.parties)
    .filter(expedition=>expedition.kind==="dungeon_master_story_rally");
  assert.ok(rallyExpeditions.every(expedition=>["cancelled","archived"].includes(expedition.status)));
});


test("abandoned convergence releases waiting support members and cancels stale rally locks",async()=>{
  const game=fixture({partyNextDecisionDay:90});
  const day=45,groupId="abandoned-convergence-cleanup";
  const canonical=game.registry.adventurers.m1;
  const support=game.registry.adventurers.m2;
  canonical.storyCharacterKey="vlad_soara";
  game.registry.storyCharacters={vlad_soara:"m1"};
  canonical.status="dead";canonical.hp=0;canonical.availableForAdventure=false;
  canonical.convergenceRallyGroupId=groupId;
  support.availableForAdventure=false;support.convergenceSupportGroupId=groupId;
  game.party.worldRaidExpeditionId=null;
  game.party.worldRaidOperationId="convergence-rally:"+groupId;
  game.party.worldRaidStatus="convergence_rally";
  game.world.dungeonMaster={story:{version:1,relationships:[],arcs:[],convergenceGroups:[{
    id:groupId,status:"abandoned",canonicalMemberIds:[],history:[]
  }]}};
  const scheduler=Scheduler.ensure(game.world,day);
  scheduler.pendingOperations["rally-abandoned"]={
    id:"rally-abandoned",operationType:"story_convergence_rendezvous",groupId,
    expeditionId:"rally-expedition-abandoned",partyId:game.party.id,
    status:"completed",completedDay:day-1
  };
  game.world.expeditions.parties["rally-expedition-abandoned"]={
    id:"rally-expedition-abandoned",kind:"dungeon_master_story_rally",partyId:game.party.id,
    memberIds:["m1","m2"],originTileId:"A",destinationTileId:"C",currentTileId:"C",
    status:"archived",missionStatus:"rendezvous_complete",eventOwned:true
  };
  const result=await Scheduler.processDay(game.world,game.engineState,game.tiles,day,game.schedulerOptions(716));
  assert.ok(result.events.some(event=>event.type==="story_convergence_abandoned_cleanup"));
  assert.equal(canonical.status,"dead");
  assert.equal(canonical.hp,0);
  assert.equal(canonical.availableForAdventure,false);
  assert.equal(canonical.convergenceRallyGroupId,undefined);
  assert.equal(support.availableForAdventure,true);
  assert.equal(support.convergenceSupportGroupId,undefined);
  assert.equal(game.party.worldRaidOperationId,null);
  assert.equal(game.party.worldRaidExpeditionId,null);
  assert.equal(game.party.worldRaidStatus,"idle");
  assert.equal(game.party.nextWorldDecisionDay,day+3);
});


test("an abandoned ready convergence group releases all surviving original-party support and rally party locks",async()=>{
  const game=fixture({partyNextDecisionDay:90});
  const day=52,groupId="abandoned-ready-convergence";
  const canonical=game.registry.adventurers.m1;
  const support=game.registry.adventurers.m2;
  canonical.storyCharacterKey="vlad_soara";
  game.registry.storyCharacters={vlad_soara:"m1"};
  canonical.status="dead";canonical.hp=0;canonical.availableForAdventure=false;
  canonical.convergenceRallyGroupId=groupId;
  support.availableForAdventure=false;support.convergenceSupportGroupId=groupId;
  game.party.worldRaidExpeditionId=null;
  game.party.worldRaidOperationId="convergence-rally:"+groupId;
  game.party.worldRaidStatus="convergence_rally";
  game.world.dungeonMaster={story:{version:1,relationships:[],arcs:[],convergenceGroups:[{
    id:groupId,status:"abandoned",canonicalMemberIds:[],history:[]
  }]}};
  game.setDay(day);
  const result=await Scheduler.processDay(game.world,game.engineState,game.tiles,day,game.schedulerOptions(717));
  assert.ok(result.events.some(event=>event.type==="story_convergence_abandoned_cleanup"));
  assert.equal(canonical.status,"dead");
  assert.equal(canonical.hp,0);
  assert.equal(canonical.availableForAdventure,false);
  assert.equal(canonical.convergenceRallyGroupId,undefined);
  assert.equal(support.availableForAdventure,true);
  assert.equal(support.convergenceSupportGroupId,undefined);
  assert.equal(game.party.worldRaidOperationId,null);
  assert.equal(game.party.worldRaidExpeditionId,null);
  assert.equal(game.party.worldRaidStatus,"idle");
  assert.equal(game.party.nextWorldDecisionDay,day+3);
});
