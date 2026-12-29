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
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
      classId: "guild-test-" + rank,
      className: "Guild Test " + rank,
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

function createState() {
  return E.createInitialState({ id: "guild-economy-test", country: "Test", countryId: "test-country", lat: 0, lng: 0 });
}

function initializeCountries(state, countries) {
  E.initializeAdventurerWorld(state, countries.map(country => ({
    id: country.id,
    name: country.name || country.id,
    startingAdventurerPopulation: country.population,
    factionAlignment: "order"
  })));
  return state.world.order.namedAdventurers.countries;
}

test("country population determines one to three home-country guilds and assigns existing parties", () => {
  const state = createState();
  const countries = initializeCountries(state, [
    { id: "small", population: 500000 },
    { id: "medium", population: 900000 },
    { id: "large", population: 1200000 }
  ]);
  assert.equal(countries.small.guildIds.length, 1);
  assert.equal(countries.medium.guildIds.length, 2);
  assert.equal(countries.large.guildIds.length, 3);

  const guilds = state.world.intelligence.order.guilds;
  for (const country of Object.values(countries)) {
    assert.equal(country.guildIds.length, country.guildCount);
    assert.equal(country.guildIds.length, E.desiredCountryGuildCount(country.currentPopulation));
    for (const partyId of country.partyIds) {
      const party = state.world.order.namedAdventurers.parties[partyId];
      const guild = guilds[party.guildId];
      assert.ok(guild, "Every persistent party should be assigned to an existing guild.");
      assert.equal(guild.countryId, country.id, "A party may only use a guild in its home country.");
      assert.ok(guild.partyIds.includes(party.id));
    }
  }
});

test("a two-million-population country receives 15 Gold-equivalent every 30 days and allocates exactly five percent to guilds", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "large-country", population: 2000000 }]);
  const country = countries["large-country"];
  const guilds = country.guildIds.map(id => state.world.intelligence.order.guilds[id]);

  const first = E.processCountryEconomy(state, 30);
  assert.equal(first.processed, true);
  assert.equal(first.countries[0].incomeCopperValue, 1500000, "2,000,000 population × 0.75 Gold-equivalent per 100,000 = 15 Gold-equivalent.");
  assert.equal(country.intelTreasury, 3);
  assert.equal(country.intelSilver, 450);
  assert.equal(country.intelCopper, 675000, "Country retains the 95% allocation after the copper guild grant.");
  assert.deepEqual(guilds.map(guild => guild.treasury), [0, 0, 0]);
  assert.deepEqual(guilds.map(guild => guild.silver), [0, 0, 0]);
  assert.deepEqual(guilds.map(guild => guild.copper), [25000, 25000, 25000]);

  E.processCountryEconomy(state, 30);
  assert.equal(country.intelTreasury, 3, "A repeated call on the same 30-day boundary must not double-pay income.");
  assert.deepEqual(guilds.map(guild => guild.copper), [25000, 25000, 25000]);

  E.processCountryEconomy(state, 60);
  assert.equal(country.intelTreasury, 6);
  assert.equal(country.intelSilver, 900);
  assert.equal(country.intelCopper, 1350000);
  assert.deepEqual(guilds.map(guild => guild.copper), [50000, 50000, 50000]);
});

test("guild currency conversion preserves value and country guilds can consolidate copper before a Gold payment", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "coin-country", population: 100000 }]);
  const country = countries["coin-country"];
  const guild = state.world.intelligence.order.guilds[country.guildIds[0]];
  guild.copper = 3000000;
  const valueBefore = guild.copper;

  const conversion = E.convertGuildCurrency(state, guild.id, "copper", "gold", 250000);
  assert.equal(conversion.targetAmount, 2);
  assert.equal(guild.treasury, 2);
  assert.equal(guild.copper, 2800000);
  assert.equal(guild.treasury * 100000 + guild.copper, valueBefore, "Conversion must neither create nor destroy coin value.");

  E.convertGuildCurrency(state, guild.id, "gold", "silver", 1);
  assert.equal(guild.treasury, 1);
  assert.equal(guild.silver, 100);
  assert.equal(guild.treasury * 100000 + guild.silver * 1000 + guild.copper, valueBefore);
});

test("a guild with only Copper can automatically convert the exact amount needed for a Gold-denominated operation", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "conversion-country", population: 100000 }]);
  const country = countries["conversion-country"];
  const party = E.getAdventurerParties(state, country.id)[0];
  const guild = state.world.intelligence.order.guilds[country.guildIds[0]];
  guild.copper = 3000000;

  const operation = E.startGuildGuestExplore(state, {
    countryId: country.id,
    partyId: party.id,
    guildId: guild.id,
    targetType: "dungeon",
    targetId: "conversion-dungeon",
    durationDays: 1,
    costCurrency: "gold",
    costAmount: 2
  });
  assert.equal(operation.costCurrency, "gold");
  assert.equal(operation.costAmount, 2);
  assert.equal(guild.treasury, 0);
  assert.equal(guild.silver, 0);
  assert.equal(guild.copper, 2800000, "Only the exact 200,000 copper needed for two Gold is converted and spent.");
});


test("high-rank guild scouting missions can cost Gold while low-rank scouting remains cheap Copper", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "rank-cost-country", population: 100000 }]);
  const country = countries["rank-cost-country"];
  const party = E.getAdventurerParties(state, country.id)[0];
  const guild = state.world.intelligence.order.guilds[party.guildId];
  guild.copper = 300000;

  const operation = E.startGuildGuestExplore(state, {
    countryId: country.id,
    partyId: party.id,
    guildId: guild.id,
    targetType: "dungeon",
    targetId: "s-rank-vault",
    targetRank: "S",
    durationDays: 3
  });
  assert.equal(operation.costCurrency, "gold");
  assert.equal(operation.costAmount, 2);
  assert.equal(guild.treasury, 0);
  assert.equal(guild.silver, 0);
  assert.equal(guild.copper, 100000);
});

test("successful dungeon loot settlement pays each guild five percent per denomination exactly once", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "loot-country", population: 100000 }]);
  const country = countries["loot-country"];
  const party = E.getAdventurerParties(state, country.id)[0];
  const guild = state.world.intelligence.order.guilds[party.guildId];

  const battle = {
    defeat: false,
    partyState: {
      orderRaid: true,
      raidPartyIds: [party.id],
      lootStatus: "retained_by_party",
      lootCollected: [
        { reward: { type: "gold", amount: 1001 } },
        { reward: { type: "silver", amount: 111 } },
        { reward: { type: "copper", amount: 99 } }
      ]
    }
  };
  const result = E.settleGuildDungeonEarnings(state, battle);
  assert.equal(result.settled, true);
  assert.deepEqual(result.guildShare, { gold: 50, silver: 5, copper: 4 });
  assert.equal(guild.treasury, 50);
  assert.equal(guild.silver, 5);
  assert.equal(guild.copper, 4);
  const settledParty = state.world.order.namedAdventurers.parties[party.id];
  assert.equal(settledParty.rewardBalanceZenny, 951);
  assert.equal(settledParty.rewardBalanceSilver, 106);
  assert.equal(settledParty.rewardBalanceCopper, 95);

  const repeated = E.settleGuildDungeonEarnings(state, battle);
  assert.equal(repeated.settled, false);
  assert.equal(guild.treasury, 50);
  assert.equal(guild.silver, 5);
  assert.equal(guild.copper, 4);
});



test("guilds can fund dungeon sabotage as a distinct trap-focused raid objective", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "sabotage-country", population: 100000 }]);
  const country = countries["sabotage-country"];
  const party = E.getAdventurerParties(state, country.id).find(item => item.memberIds.length >= 4);
  assert.ok(party);
  const guild = state.world.intelligence.order.guilds[country.guildIds[0]];
  guild.copper = 5000;
  state.meta.day = 31;

  E.startGuildGuestExplorationRaid(state, {
    countryId: country.id,
    partyId: party.id,
    guildId: guild.id,
    dungeonRank: "F",
    distance: 0,
    objective: "dungeon_sabotage",
    costCurrency: "copper",
    costAmount: 250
  });

  assert.equal(state.combat.partyState.objective, "dungeon_sabotage");
  assert.equal(state.combat.partyState.guildId, guild.id);
  assert.equal(guild.copper, 4750);
  assert.ok(Array.isArray(state.combat.partyState.trapsSabotagedIds));
});

test("guilds can directly fund a captured-adventurer rescue using the existing dungeon combat objective", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "rescue-country", population: 100000 }]);
  const country = countries["rescue-country"];
  const party = E.getAdventurerParties(state, country.id).find(item => item.memberIds.length >= 4);
  assert.ok(party);
  const guild = state.world.intelligence.order.guilds[country.guildIds[0]];
  guild.copper = 1000;
  state.prisoners = [{
    id: "captured-adventurer-lead",
    capturedFromId: "captured-adventurer",
    name: "Captured Scout",
    countryId: country.id,
    status: "prisoner",
    cellId: "guild-rescue-cell",
    position: { x: 5, y: 5 },
    character: { id: "captured-adventurer", name: "Captured Scout" }
  }];
  state.meta.day = 31;

  E.startGuildGuestExplorationRaid(state, {
    countryId: country.id,
    partyId: party.id,
    guildId: guild.id,
    dungeonRank: "F",
    distance: 0,
    objective: "rescue_captive",
    quest: { targetId: "captured-adventurer-lead" },
    costCurrency: "copper",
    costAmount: 100
  });

  assert.equal(state.combat.partyState.objective, "rescue_captive");
  assert.equal(state.combat.partyState.rescueTargetId, "captured-adventurer-lead");
  assert.equal(guild.copper, 900);
  assert.equal(state.combat.partyState.missionSource, "guild_guest");
});


test("dungeon chest loot preserves the actual Gold, Silver, or Copper denomination", () => {
  const state = createState();
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    for (const currency of ["gold", "silver", "copper"]) {
      state.inventory.gold = 0;
      state.inventory.silver = 0;
      state.inventory.copper = 0;
      state.inventory[currency] = 10000;
      const before = state.inventory[currency];
      const reward = E.rollDungeonChestLoot(state);
      assert.equal(reward.type, currency);
      assert.ok(reward.amount > 0);
      assert.ok(reward.amount < before);
      assert.equal(state.inventory[currency], before - reward.amount);
    }
  } finally {
    Math.random = originalRandom;
  }
});

test("failed or abandoned dungeon expeditions do not pay the guild loot share", () => {
  const state = createState();
  const countries = initializeCountries(state, [{ id: "failed-loot-country", population: 100000 }]);
  const party = E.getAdventurerParties(state, countries["failed-loot-country"].id)[0];
  const guild = state.world.intelligence.order.guilds[party.guildId];
  const result = E.settleGuildDungeonEarnings(state, {
    partyState: {
      orderRaid: true,
      raidPartyIds: [party.id],
      lootStatus: "lost_on_party_wipe",
      lootCollected: [{ reward: { type: "gold", amount: 1000 } }]
    }
  });
  assert.equal(result.settled, false);
  assert.equal(guild.treasury, 0);
});
