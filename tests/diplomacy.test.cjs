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
require("../dungeon-master-public-text.js");
const Agents=require("../dungeon-master-agent-system.js");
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

test("leader Trust and Bond are personality/goal-driven across faction lines and remain sparse", () => {
  const state = createState();
  const registry = initialize(state);
  const neutral = registry.countries["neutral-country"];
  const order = registry.countries["order-country"];
  const neutralLeader = registry.governmentHeads[neutral.leaderId];
  const orderLeader = registry.governmentHeads[order.leaderId];

  assert.equal(Object.keys(state.relationships).length, 0, "initialization must not materialize an all-pairs Trust/Bond matrix");
  for (const leader of [neutralLeader, orderLeader]) {
    leader.nationalLeadership.primaryGoal = "secure_shared_border";
    leader.nationalLeadership.secondaryGoals = ["maintain_regional_peace"];
    for (const trait of ["diplomacy", "pragmatism", "loyalty"]) leader.nationalLeadership.traits[trait] = 80;
    for (const trait of ["deceitfulness", "aggression"]) leader.nationalLeadership.traits[trait] = 20;
  }

  const neutralToOrder = E.getDiplomacyRelation(state, neutralLeader.id, orderLeader.id);
  assert.ok(neutralToOrder.trust > 60, "shared leadership goals can create trust across Neutral/Order alignment");
  assert.ok(neutralToOrder.bond > 25, "shared goals and compatible leadership can build personal bond across faction lines");
  assert.ok(neutralToOrder.fear >= 0 && neutralToOrder.fear <= 100);
  const orderToNeutral = E.getDiplomacyRelation(state, orderLeader.id, neutralLeader.id);
  assert.ok(orderToNeutral.trust >= 0 && orderToNeutral.trust <= 100);
  assert.ok(orderToNeutral.bond >= 0 && orderToNeutral.bond <= 100);

  neutralLeader.nationalLeadership.primaryGoal = "seek_chaos_protection";
  neutralLeader.nationalLeadership.secondaryGoals = ["secure_trade"];
  const neutralToPlayer = E.getDiplomacyRelation(state, neutralLeader.id, "player");
  const playerToNeutral = E.getDiplomacyRelation(state, "player", neutralLeader.id);
  assert.ok(neutralToPlayer.trust > 65, "a Neutral ruler whose goals favor Chaos protection can trust the Demon Lord");
  assert.ok(neutralToPlayer.bond >= 0 && neutralToPlayer.bond <= 100);
  assert.ok(playerToNeutral.trust > 55, "the Demon Lord's relationship toward the ruler is separately tracked");
  assert.notEqual(neutralToPlayer.trust, playerToNeutral.trust, "Trust is directional");
  assert.equal(playerToNeutral.fear, 0, "the Demon Lord does not store fear toward a foreign ruler");
  assert.ok(Object.keys(state.relationships).length <= 4, "only accessed directed character pairs should be materialized");
  assert.ok(Object.keys(state.world.diplomacy.fearRelations).length > 0);
});

test("resource aid uses existing inventory and AP, then improves the correct directional relations", () => {
  const state = createState();
  const registry = initialize(state);
  const country = registry.countries["neutral-country"];
  state.inventory.gold = 250;
  const before = E.getDiplomacyRelation(state, country.leaderId, "player");
  const reciprocalBefore = E.getDiplomacyRelation(state, "player", country.leaderId);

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
  assert.ok(reciprocal.trust > reciprocalBefore.trust, "aid improves the reciprocal leader relationship without forcing the two directions to match");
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
  assert.deepEqual(state.world.diplomacy.countries[neutral.id].victoryProtection, {
    faction: "chaos", reason: "political_vassalage", originalFactionAlignment: "neutral", appliedDay: 1
  });
  assert.deepEqual(state.world.diplomacy.rules.victoryOutcomes, {
    chaos: { eliminates: ["order", "neutral"] },
    order: { eliminates: ["chaos"] },
    neutral: { eliminates: [] }
  });
  assert.equal(state.world.diplomacy.rules.minimumDeathsPercent, 50);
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

test("Dungeon Master political pressure biases only its selected existing diplomacy decision through the normal resolver",()=>{
  const state=createState(),registry=initialize(state),country=registry.countries["neutral-country"];
  const leader=registry.governmentHeads[country.leaderId];
  leader.nationalLeadership.traits.diplomacy=80;
  leader.nationalLeadership.traits.pragmatism=75;
  leader.nationalLeadership.traits.independence=20;
  E.adjustRelationship(state,leader.id,"player",{trust:35,bond:15});
  E.adjustDiplomacyFear(state,leader.id,"player",20);
  const baselineTrade=E.diplomacyOfferChance(state,country.id,"trade_agreement");
  const baselineBorders=E.diplomacyOfferChance(state,country.id,"open_borders");
  const directorWorld={dungeonMaster:{events:[{
    id:"political-event",status:"active",startDay:1,endDay:30
  }]}};
  const directive=Agents.applyAction(directorWorld,state,{
    type:"strategic_direction",idempotencyKey:"political-pressure-key",directiveId:"political-pressure-1",
    direction:"political_pressure",targetType:"country",targetId:country.id,
    diplomaticAction:"trade_agreement",sourceEventId:"political-event",endDay:20,strength:30,
    reason:"Encourage a diplomatic opening without dictating the ruler's decision."
  },1,{});
  assert.equal(directive.accepted,true);
  const pressure=Agents.getPoliticalPressureModifiers(directorWorld,1);
  assert.equal(pressure.length,1);
  E.processDiplomacyTurn(state,{dungeonMasterPoliticalPressureModifiers:pressure});
  const pressuredTrade=E.diplomacyOfferChance(state,country.id,"trade_agreement");
  assert.ok(pressuredTrade>baselineTrade);
  assert.equal(E.diplomacyOfferChance(state,country.id,"open_borders"),baselineBorders,
    "an action-specific directive must not bias unrelated treaty decisions");
  assert.equal(state.world.diplomacy.treaties.some(item=>item.countryId===country.id&&item.type==="trade_agreement"),false,
    "the directive itself cannot create a treaty");
  const result=E.applyDiplomacyAction(state,{type:"propose_treaty",countryId:country.id,treatyType:"trade_agreement"});
  assert.equal(result.chance,pressuredTrade);
  assert.equal(result.accepted,result.roll<pressuredTrade,
    "the existing deterministic roll, not the directive, decides acceptance");
  assert.equal(state.world.diplomacy.treaties.some(item=>item.countryId===country.id&&item.type==="trade_agreement"),result.accepted);
});

test("political pressure cannot bypass normal leader prerequisites for a country-generated protection proposal",()=>{
  const state=createState(),registry=initialize(state),country=registry.countries["neutral-country"];
  const leader=registry.governmentHeads[country.leaderId];
  leader.nationalLeadership.primaryGoal="preserve_nation";
  leader.nationalLeadership.secondaryGoals=[];
  leader.nationalLeadership.traits.fearfulness=20;
  const rival=registry.countries["order-country"];
  state.relationships[leader.id+"::player"]={trust:0,bond:0};
  state.world.diplomacy.fearRelations[leader.id+"::player"]=0;
  state.world.diplomacy.fearRelations[leader.id+"::"+rival.leaderId]=100;
  const directorWorld={dungeonMaster:{events:[{
    id:"political-prerequisite-event",status:"active",startDay:1,endDay:30
  }]}};
  const directive=Agents.applyAction(directorWorld,state,{
    type:"strategic_direction",idempotencyKey:"political-prerequisite-key",directiveId:"political-pressure-prerequisite",
    direction:"political_pressure",targetType:"country",targetId:country.id,
    diplomaticAction:"request_protection",sourceEventId:"political-prerequisite-event",endDay:20,strength:30,
    reason:"Create an opportunity only if the ruler's ordinary prerequisites are met."
  },1,{});
  assert.equal(directive.accepted,true);
  E.processDiplomacyTurn(state,{
    dungeonMasterPoliticalPressureModifiers:Agents.getPoliticalPressureModifiers(directorWorld,1)
  });
  assert.equal(state.world.diplomacy.proposals.some(item=>
    item.countryId===country.id&&item.type==="request_protection"),false,
    "low Trust and absent leadership goals still block a protection request despite maximum pressure");
});
