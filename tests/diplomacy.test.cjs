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
      classId: "test-" + rank,
      className: "Test " + rank + " Class",
      rank,
      category: "Physical Fighter"
    }]))
  }
};

require("../data/monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;

function createState() {
  return E.createInitialState({ id: "diplomacy-test", country: "Test", countryId: "test-country", lat: 0, lng: 0 });
}

function initialize(state, overrides = []) {
  const countries = [
    {
      id: "chaos-country", name: "Chaos Country", startingAdventurerPopulation: 20000,
      factionAlignment: "chaos", neighborIds: ["neutral-country"], territoryCount: 80,
      polityTitle: "Kingdom", capitalName: "Ashen Keep"
    },
    {
      id: "order-country", name: "Order Country", startingAdventurerPopulation: 30000,
      factionAlignment: "order", neighborIds: ["neutral-country"], territoryCount: 140,
      polityTitle: "Empire", capitalName: "Crown City"
    },
    {
      id: "neutral-country", name: "Neutral Country", startingAdventurerPopulation: 18000,
      factionAlignment: "neutral", neighborIds: ["chaos-country", "order-country"], territoryCount: 90,
      polityTitle: "Principality", capitalName: "Rivergate"
    },
    ...overrides
  ];
  E.initializeAdventurerWorld(state, countries);
  return state.world.order.namedAdventurers;
}

test("each generated country receives exactly one persistent S-rank national leader", () => {
  const state = createState();
  const registry = initialize(state, [
    { id: "empty-country", name: "Empty Country", startingAdventurerPopulation: 0, factionAlignment: "neutral" }
  ]);

  for (const country of Object.values(registry.countries)) {
    const leader = registry.governmentHeads[country.leaderId] || registry.adventurers[country.leaderId];
    assert.ok(leader, country.name + " should have a persistent leader");
    assert.equal(leader.classRank, "S");
    assert.equal(leader.overallRank, "S");
    assert.equal(country.governmentHeadId, country.leaderId);
    assert.equal(Object.values(registry.governmentHeads).filter(head => head.countryId === country.id).length, 1);
  }

  assert.equal(registry.countries["empty-country"].startingPopulation, 0);
  assert.ok(registry.countries["empty-country"].leaderId);
  assert.equal(state.world.diplomacy.initialized, true);
});

test("national leadership traits and goals are assigned deterministically and respect faction identity", () => {
  const state = createState();
  const registry = initialize(state);
  for (const country of Object.values(registry.countries)) {
    const leader = registry.governmentHeads[country.leaderId];
    const profile = leader.nationalLeadership;
    assert.ok(profile);
    assert.equal(Object.keys(profile.traits).length, 10);
    assert.ok(Object.values(profile.traits).every(value => Number.isInteger(value) && value >= 20 && value <= 80));
    assert.ok(profile.primaryGoal);
    assert.equal(profile.secondaryGoals.length, 1);
  }
  assert.ok(["preserve_nation", "seek_chaos_protection", "secure_trade", "balance_powers", "protect_independence", "strengthen_defenses"].includes(
    registry.governmentHeads[registry.countries["neutral-country"].leaderId].nationalLeadership.primaryGoal
  ));
});

test("national Trust and Bond use sparse directional character relationships while Fear is tracked separately", () => {
  const state = createState();
  const registry = initialize(state);
  const neutral = registry.countries["neutral-country"];
  const order = registry.countries["order-country"];
  const neutralLeader = neutral.leaderId;
  const orderLeader = order.leaderId;

  assert.equal(Object.keys(state.relationships).length, 0, "initialization must not materialize an all-pairs Trust/Bond matrix");
  const neutralToOrder = E.getDiplomacyRelation(state, neutralLeader, orderLeader);
  assert.ok(neutralToOrder.trust >= 31 && neutralToOrder.trust <= 37);
  assert.equal(neutralToOrder.bond, 5);
  assert.ok(neutralToOrder.fear >= 45, "a bordering Neutral leader should be wary of an Order neighbor");
  const orderToNeutral = E.getDiplomacyRelation(state, orderLeader, neutralLeader);
  assert.ok(orderToNeutral.trust >= 31 && orderToNeutral.trust <= 37);
  assert.equal(orderToNeutral.bond, 5);

  const neutralToPlayer = E.getDiplomacyRelation(state, neutralLeader, "player");
  const playerToNeutral = E.getDiplomacyRelation(state, "player", neutralLeader);
  assert.ok(neutralToPlayer.trust >= 48 && neutralToPlayer.trust <= 52);
  assert.equal(neutralToPlayer.bond, 10);
  assert.ok(playerToNeutral.trust >= 53 && playerToNeutral.trust <= 57);
  assert.equal(playerToNeutral.bond, 10);
  assert.notEqual(neutralToPlayer.fear, playerToNeutral.fear);
  assert.ok(Object.keys(state.relationships).length <= 4, "only accessed directed character pairs should be materialized");
  assert.ok(Object.keys(state.world.diplomacy.fearRelations).length > 0);
});

test("resource aid uses existing inventory and AP, then improves the correct directional relations", () => {
  const state = createState();
  const registry = initialize(state);
  const country = registry.countries["neutral-country"];
  state.inventory.gold = 250;
  const before = E.getDiplomacyRelation(state, country.leaderId, "player");

  const result = E.applyDiplomacyAction(state, {
    type: "send_resource", countryId: country.id, resource: "gold", amount: 100
  });

  assert.match(result.message, /Sent 100 gold/);
  assert.equal(state.inventory.gold, 150);
  assert.equal(state.player.ap, 95);
  assert.equal(state.world.diplomacy.countries[country.id].aidReceived.gold, 100);
  const after = E.getDiplomacyRelation(state, country.leaderId, "player");
  const reciprocal = E.getDiplomacyRelation(state, "player", country.leaderId);
  assert.ok(after.trust > before.trust);
  assert.ok(reciprocal.trust > 55);
});

test("embassies and treaties are persistent and treaty processing is daily-guarded", () => {
  const state = createState();
  const registry = initialize(state);
  const country = registry.countries["neutral-country"];
  state.inventory.gold = 150;

  const embassy = E.applyDiplomacyAction(state, { type: "establish_embassy", countryId: country.id });
  assert.match(embassy.message, /Embassy established/);
  assert.equal(state.inventory.gold, 50);
  assert.equal(state.player.ap, 90);
  assert.equal(state.world.diplomacy.countries[country.id].embassy, true);

  const leader = registry.governmentHeads[country.leaderId];
  E.adjustRelationship(state, leader.id, "player", { trust: 50, bond: 35 });
  for (const trait of ["diplomacy", "pragmatism", "greed"]) leader.nationalLeadership.traits[trait] = 100;
  leader.nationalLeadership.traits.independence = 20;
  const treaty = E.applyDiplomacyAction(state, {
    type: "propose_treaty", countryId: country.id, treatyType: "trade_agreement"
  });
  assert.equal(treaty.accepted, true);
  assert.ok(state.world.diplomacy.treaties.some(item => item.countryId === country.id && item.type === "trade_agreement" && item.status === "active"));

  const borders = E.applyDiplomacyAction(state, {
    type: "propose_treaty", countryId: country.id, treatyType: "open_borders"
  });
  assert.equal(borders.accepted, true);
  assert.equal(state.world.order.countries[country.name].permitsForeignAdventurers, true);
  assert.equal(E.canAdventurersEnterCountry(state, "Test", country.name), true,
    "Open Borders must connect to the existing bilateral foreign-adventurer access check");

  const bondBefore = E.getRelationship(state, leader.id, "player").bond;
  state.meta.day += 1;
  const tick = E.processDiplomacyTurn(state);
  assert.equal(tick.processed, true);
  const bondAfter = E.getRelationship(state, leader.id, "player").bond;
  assert.ok(bondAfter > bondBefore);
  assert.equal(E.processDiplomacyTurn(state).processed, false, "diplomacy cannot process twice on one day");
});

test("accepted Neutral vassalage changes political alignment to Chaos; a protection pact alone does not", () => {
  const state = createState();
  const registry = initialize(state);
  const neutral = registry.countries["neutral-country"];
  const leader = registry.governmentHeads[neutral.leaderId];
  E.adjustRelationship(state, leader.id, "player", { trust: 100, bond: 100 });
  for (const trait of ["diplomacy", "pragmatism", "fearfulness"]) leader.nationalLeadership.traits[trait] = 100;
  leader.nationalLeadership.traits.independence = 20;
  E.adjustDiplomacyFear(state, leader.id, "player", 100);

  const result = E.applyDiplomacyAction(state, { type: "offer_vassalage", countryId: neutral.id });
  assert.equal(result.accepted, true);
  assert.equal(neutral.factionAlignment, "chaos");
  assert.equal(state.world.diplomacy.countries[neutral.id].factionAlignment, "chaos");
  assert.equal(state.world.diplomacy.countries[neutral.id].subjectStatus, "vassal");
  assert.equal(state.world.diplomacy.countries[neutral.id].protectionFaction, "chaos");
  assert.ok(state.world.diplomacy.treaties.some(item => item.countryId === neutral.id && item.type === "vassalage" && item.status === "active"));

  const other = registry.countries["chaos-country"];
  E.applyDiplomacyAction(state, { type: "propose_treaty", countryId: other.id, treatyType: "protection_pact" });
  assert.equal(other.factionAlignment, "chaos", "a protection pact does not rewrite faction alignment");
});

test("an Order leader can privately cooperate with Chaos when a much larger neighboring kingdom is the greater fear", () => {
  const state = createState();
  const registry = initialize(state, [
    {
      id: "order-rival", name: "Great Order Rival", startingAdventurerPopulation: 50000,
      factionAlignment: "order", neighborIds: ["order-country"], territoryCount: 900
    }
  ]);
  const order = registry.countries["order-country"];
  const rival = registry.countries["order-rival"];
  order.neighborIds = [...new Set([...(order.neighborIds || []), rival.id])];
  const leader = registry.governmentHeads[order.leaderId];
  leader.nationalLeadership.traits.pragmatism = 100;
  leader.nationalLeadership.traits.deceitfulness = 100;

  const fearKey = order.leaderId + "::" + rival.leaderId;
  delete state.world.diplomacy.fearRelations[fearKey];
  const rivalFear = E.getDiplomacyRelation(state, order.leaderId, rival.leaderId).fear;
  const chaosFear = E.getDiplomacyRelation(state, order.leaderId, "player").fear;
  assert.ok(rivalFear > chaosFear, "a sufficiently stronger neighbor can be more frightening than Chaos");
  E.adjustDiplomacyFear(state, order.leaderId, rival.leaderId, 100);

  let secretOffer = null;
  for (let attempt = 0; attempt < 16 && !secretOffer; attempt++) {
    state.meta.day = 1 + attempt * 12;
    E.processDiplomacyTurn(state);
    secretOffer = state.world.diplomacy.proposals.find(proposal =>
      proposal.countryId === order.id && proposal.type === "covert_trade" && proposal.status === "pending"
    ) || null;
  }
  assert.ok(secretOffer, "a pragmatic and deceitful Order ruler should eventually seek covert cooperation");
  assert.equal(secretOffer.secret, true);
  assert.equal(secretOffer.toCountryId, "player");
});

test("diplomacy state and country leader identities survive save/load", () => {
  const state = createState();
  const registry = initialize(state);
  const country = registry.countries["neutral-country"];
  state.inventory.gold = 100;
  E.applyDiplomacyAction(state, { type: "establish_embassy", countryId: country.id });
  const leaderId = country.leaderId;
  const loaded = E.load(E.save(state));
  const reloaded = loaded.world.order.namedAdventurers.countries[country.id];
  assert.equal(reloaded.leaderId, leaderId);
  assert.equal(loaded.world.diplomacy.countries[country.id].embassy, true);
  assert.equal(loaded.world.diplomacy.rules.minimumDeathsPercent, 50);
  assert.equal(loaded.world.diplomacy.rules.protectionPactsDoNotReclassify, true);
});

test("diplomacy does not create any war declarations or start combat", () => {
  const state = createState();
  const registry = initialize(state);
  const country = registry.countries["neutral-country"];
  assert.equal(state.combat?.active??false, false);
  assert.ok(!("wars" in state.world.diplomacy));
  assert.throws(() => E.applyDiplomacyAction(state, { type: "declare_war", countryId: country.id }), /Unknown diplomatic action/);
  assert.equal(state.combat?.active??false, false);
});
