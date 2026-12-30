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
      classId: "rival-diplomacy-" + rank,
      className: "Rival Diplomacy " + rank,
      rank,
      category: "Physical Fighter"
    }]))
  }
};

require("../items.js");
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;
const RivalRunner = require("../rival-runner.js");

const COUNTRIES = [
  { id: "neighbor", name: "Neighbor Realm", origin: "Neighbor", startingAdventurerPopulation: 50000,
    factionAlignment: "order", neighborIds: ["rival-home"] },
  { id: "target", name: "Target Realm", origin: "Target", startingAdventurerPopulation: 50000,
    factionAlignment: "order", neighborIds: ["neighbor"] }
];

function makeRival({ id = "rival-demon-lord:T-17", playstyle = "intel_broker", traits = {} } = {}) {
  const record = {
    id, name: "The Ashen Sovereign", homeTerritoryId: "T-17", territoryIds: ["T-17"],
    status: "active", assignedRace: "oni", activeRace: "oni", race: "oni",
    level: 10, xp: 0, totalXP: 0, rank: "B", hp: 500, maxHp: 500,
    stamina: 100, maxStamina: 100, mana: 100, maxMana: 100, sp: 0,
    stats: { Body: "E", Magic: "E", Knowledge: "C", Creation: "C", Alchemy: "E" },
    nationalLeadership: { traits: { diplomacy: 80, greed: 70, pragmatism: 75, caution: 65, deceitfulness: 60, ...traits } },
    personality: { traits: { diplomacy: 80, greed: 70, pragmatism: 75, caution: 65, deceitfulness: 60, ...traits } },
    playstyle: { id: playstyle, preferredActions: playstyle === "intel_broker"
      ? ["intel_operation", "prisoner_interrogation", "intel_trade", "diplomatic_intel_deal"]
      : [] },
    resources: { gold: 5000, silver: 5000, copper: 5000, food: 20 },
    armies: { stacks: [] }, vassals: [], prisoners: [], relationships: {}
  };
  const sim = E.createRivalDemonLordState(record, { country: "Chaos", countryId: "chaos", lat: 0, lng: 0 });
  E.initializeAdventurerWorld(sim, COUNTRIES);
  const registry = sim.world.order.namedAdventurers;
  const neighbor = registry.countries.neighbor;
  const target = registry.countries.target;
  neighbor.intelTreasury = 5000;
  neighbor.intelSilver = 5000;
  neighbor.intelCopper = 5000;
  target.intelTreasury = 5000;
  target.intelSilver = 5000;
  target.intelCopper = 5000;
  sim.world.rivalDemonLordHomeCountry = {
    id: "rival-home", name: "Chaos", factionAlignment: "chaos",
    neighborIds: ["neighbor"], territoryCount: 1
  };
  sim.world.rivalDemonLordDiplomacyContacts = ["neighbor"];
  sim.meta.day = 5;
  sim.meta.turn = 15;
  sim.player.ap = 100;
  sim.player.apMax = 100;
  sim.player.nationalLeadership = record.nationalLeadership;
  sim.player.personality = record.personality;
  sim.player.playstyle = record.playstyle;
  E.ensureDiplomacy(sim);
  const leaderId = neighbor.leaderId;
  sim.relationships[leaderId + "::" + id] = { trust: 90, bond: 80 };
  sim.relationships[id + "::" + leaderId] = { trust: 90, bond: 80 };
  const intelligence = E.ensureIntelligenceSystems(sim);
  sim.world.intelligence.order = sim.world.intelligence.order || { countries: {}, guilds: {} };
  sim.world.intelligence.order.countries = sim.world.intelligence.order.countries || {};
  sim.world.intelligence.order.countries.neighbor = {
    countryId: "neighbor", reports: [],
    dossiers: { countries: {}, parties: {}, dungeons: {}, prisoners: {}, guilds: {} }
  };
  intelligence.demonLord.reports = intelligence.demonLord.reports || [];
  intelligence.demonLord.dossiers.countries = intelligence.demonLord.dossiers.countries || {};
  intelligence.demonLord.dossiers.parties = intelligence.demonLord.dossiers.parties || {};
  sim.world.intelligence.market = { quotes: {}, transactions: [], deliveryLedger: {}, nextTransaction: 1 };
  return { sim, neighbor, target, leaderId };
}

function addCountrySourceBundle(sim) {
  const ledger = sim.world.intelligence.order.countries.neighbor;
  ledger.reports.push({
    id: "neighbor-report-target", targetType: "country", targetId: "target",
    title: "Target realm intelligence", summary: "A previously acquired dossier.",
    confidence: 85, level: 3, facts: [{ id: "neighbor-fact-1", key: "garrison", value: "A guarded pass", confidence: 85 }]
  });
  ledger.dossiers.countries.target = {
    targetType: "country", targetId: "target", name: "Target Realm",
    level: 3, confidence: 85, lastUpdatedTurn: 9,
    facts: [{ id: "neighbor-fact-1", key: "garrison", value: "A guarded pass", confidence: 85 }]
  };
}

function addRivalSourceBundle(sim) {
  const intelligence = sim.world.intelligence.demonLord;
  intelligence.reports.push({
    id: "rival-report-target", targetType: "country", targetId: "target",
    title: "Rival acquired intelligence", summary: "A dossier acquired by this Lord.",
    confidence: 90, level: 4, facts: [{ id: "rival-fact-1", key: "route", value: "A mountain route", confidence: 90 }]
  });
  intelligence.dossiers.countries.target = {
    targetType: "country", targetId: "target", name: "Target Realm",
    level: 4, confidence: 90, lastUpdatedTurn: 10,
    facts: [{ id: "rival-fact-1", key: "route", value: "A mountain route", confidence: 90 }]
  };
}

test("Intel Broker rival AI buys an actual neighbor-owned dossier through the existing quote and completion pipeline", () => {
  const { sim, neighbor } = makeRival();
  addCountrySourceBundle(sim);
  const beforeLordValue = (Number(sim.inventory.gold)||0)*100000+(Number(sim.inventory.silver)||0)*1000+(Number(sim.inventory.copper)||0);
  const beforeCountryValue = (Number(neighbor.intelTreasury)||0)*100000+(Number(neighbor.intelSilver)||0)*1000+(Number(neighbor.intelCopper)||0);
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const buy = actions.find(action => action.type === "rival_intel_trade" && action.direction === "buy");
  assert.ok(buy, "a known neighbor-owned dossier should be available to buy");
  assert.ok(buy.preferredFor.includes("intel_broker"));
  const result = E.executeRivalDemonLordAction(sim, buy);
  assert.equal(result.success, true);
  assert.equal(result.actionId, "intel_trade");
  assert.equal(result.result.transaction.direction, "buy");
  assert.equal(result.result.transaction.buyer.id, sim.player.id);
  assert.match(result.result.transaction.id, new RegExp("^intel-transaction:" + sim.player.id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ":"));
  const afterLordValue = (Number(sim.inventory.gold)||0)*100000+(Number(sim.inventory.silver)||0)*1000+(Number(sim.inventory.copper)||0);
  const afterCountryValue = (Number(neighbor.intelTreasury)||0)*100000+(Number(neighbor.intelSilver)||0)*1000+(Number(neighbor.intelCopper)||0);
  assert.ok(afterLordValue < beforeLordValue, "the rival buyer pays from its own wallet regardless of denomination");
  assert.ok(afterCountryValue > beforeCountryValue, "the country seller receives the agreed value in the selected denomination");
  assert.equal(sim.world.intelligence.demonLord.dossiers.countries.target.name, "Target Realm");
  assert.equal(sim.world.intelligence.demonLord.dossiers.countries.target.facts[0].id, "neighbor-fact-1");
  const later = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  assert.equal(later.some(action => action.type === "rival_intel_trade" && action.countryId === "neighbor"), false,
    "a completed trade must respect its in-game cooldown");
});

test("rival intelligence sale transfers only its own acquired dossier and pays the rival", () => {
  const { sim, neighbor } = makeRival({ id: "rival-demon-lord:T-18" });
  addRivalSourceBundle(sim);
  const beforeLordValue = (Number(sim.inventory.gold)||0)*100000+(Number(sim.inventory.silver)||0)*1000+(Number(sim.inventory.copper)||0);
  const beforeCountryValue = (Number(neighbor.intelTreasury)||0)*100000+(Number(neighbor.intelSilver)||0)*1000+(Number(neighbor.intelCopper)||0);
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const sell = actions.find(action => action.type === "rival_intel_trade" && action.direction === "sell");
  assert.ok(sell, "an acquired rival dossier should be offered for sale");
  const result = E.executeRivalDemonLordAction(sim, sell);
  assert.equal(result.success, true);
  assert.equal(result.result.transaction.direction, "sell");
  assert.equal(result.result.transaction.seller.id, sim.player.id);
  const afterLordValue = (Number(sim.inventory.gold)||0)*100000+(Number(sim.inventory.silver)||0)*1000+(Number(sim.inventory.copper)||0);
  const afterCountryValue = (Number(neighbor.intelTreasury)||0)*100000+(Number(neighbor.intelSilver)||0)*1000+(Number(neighbor.intelCopper)||0);
  assert.ok(afterLordValue > beforeLordValue, "the rival seller receives the agreed value in the selected denomination");
  assert.ok(afterCountryValue < beforeCountryValue, "the country buyer pays from its wallet regardless of denomination");
  const boughtCopy = sim.world.intelligence.order.countries.neighbor.dossiers.countries.target;
  assert.equal(boughtCopy.facts[0].id, "rival-fact-1");
  assert.equal(boughtCopy.facts[0].originalSourceOwner, "demonlord:" + sim.player.id);
  assert.ok(boughtCopy.marketProvenance.some(item => item.sourceOwner === "demonlord:" + sim.player.id));
});

test("rival market owner identities are independent between Demon Lords", () => {
  const first = makeRival({ id: "rival-demon-lord:T-19" });
  const second = makeRival({ id: "rival-demon-lord:T-20" });
  addCountrySourceBundle(first.sim);
  addCountrySourceBundle(second.sim);
  const firstBuy = E.getRivalDemonLordAvailableActions(first.sim, { remainingAP: 100 })
    .find(action => action.type === "rival_intel_trade" && action.direction === "buy");
  const secondBuy = E.getRivalDemonLordAvailableActions(second.sim, { remainingAP: 100 })
    .find(action => action.type === "rival_intel_trade" && action.direction === "buy");
  assert.ok(firstBuy && secondBuy);
  const firstResult = E.executeRivalDemonLordAction(first.sim, firstBuy);
  const secondResult = E.executeRivalDemonLordAction(second.sim, secondBuy);
  assert.notEqual(firstResult.result.transaction.id, secondResult.result.transaction.id);
  assert.equal(firstResult.result.transaction.buyer.id, first.sim.player.id);
  assert.equal(secondResult.result.transaction.buyer.id, second.sim.player.id);
});

test("Intelligence Sharing proposals use the rival's own bilateral Bond and cannot be repeated during cooldown", () => {
  const { sim, leaderId } = makeRival();
  sim.relationships[leaderId + "::" + sim.player.id] = { trust: 85, bond: 75 };
  sim.relationships[sim.player.id + "::" + leaderId] = { trust: 85, bond: 75 };
  let actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  let sharing = actions.find(action => action.type === "rival_intel_treaty" && action.treatyType === "intelligence_sharing");
  assert.ok(sharing, "bilateral Bond >= 60 should unlock a sharing proposal");
  assert.ok(sharing.preferredFor.includes("intel_broker"));
  const result = E.executeRivalDemonLordAction(sim, sharing);
  assert.equal(result.success, true);
  assert.equal(typeof result.result.accepted, "boolean", "the normal diplomacy acceptance roll must be used");
  const proposal = sim.world.diplomacy.proposals.find(item => item.id === result.result.proposalId);
  assert.ok(proposal);
  assert.equal(proposal.actorId, sim.player.id, "the proposal must identify its actual rival owner");
  if (result.result.accepted) {
    const treaty = sim.world.diplomacy.treaties.find(item => item.id === result.result.treaty?.id ||
      (item.type === "intelligence_sharing" && item.countryId === "neighbor" && item.status === "active"));
    assert.ok(treaty);
    assert.equal(treaty.actorId, sim.player.id);
  }
  actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  assert.equal(actions.some(action => action.type === "rival_intel_treaty" &&
    action.countryId === "neighbor" && action.treatyType === "intelligence_sharing"), false,
    "an accepted or rejected proposal must not be duplicated every cohort action");
  const lowBond = makeRival({ id: "rival-demon-lord:T-21" });
  lowBond.sim.relationships[lowBond.leaderId + "::" + lowBond.sim.player.id] = { trust: 80, bond: 59 };
  lowBond.sim.relationships[lowBond.sim.player.id + "::" + lowBond.leaderId] = { trust: 80, bond: 80 };
  assert.equal(E.getRivalDemonLordAvailableActions(lowBond.sim, { remainingAP: 100 })
    .some(action => action.type === "rival_intel_treaty" && action.treatyType === "intelligence_sharing"), false);
});

test("rival AI offers a legal one-way Intelligence Supplier Agreement using its own dossier and neighbor payment", () => {
  const { sim, neighbor } = makeRival({ id: "rival-demon-lord:T-24" });
  addRivalSourceBundle(sim);
  const beforeCountryGold = neighbor.intelTreasury;
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const supplier = actions.find(action => action.type === "rival_intel_treaty" &&
    action.treatyType === "intelligence_supplier" && action.supplierOwnerType === "player");
  assert.ok(supplier, "a rival that owns a dossier and has a solvent neighbor should be able to offer its intelligence supply");
  assert.ok(supplier.preferredFor.includes("intel_broker"));
  const result = E.executeRivalDemonLordAction(sim, supplier);
  assert.equal(result.success, true);
  assert.equal(typeof result.result.accepted, "boolean");
  if (result.result.accepted) {
    const terms = result.result.treaty.terms;
    assert.equal(terms.supplier.id, sim.player.id);
    assert.equal(terms.buyer.id, "neighbor");
    assert.equal(terms.currency, supplier.currency);
    assert.equal(terms.expiresDay, sim.meta.day + 90);
    assert.ok(terms.paidThroughDay > sim.meta.day);
    assert.ok(neighbor.intelTreasury < beforeCountryGold, "the country prepays the supplier's first period");
    assert.ok(sim.world.diplomacy.treaties.some(treaty =>
      treaty.type === "intelligence_supplier" && treaty.status === "active" &&
      treaty.actorId === sim.player.id && treaty.terms?.supplier?.id === sim.player.id));
  } else {
    assert.equal(neighbor.intelTreasury, beforeCountryGold, "a rejected offer must not collect supplier fees");
  }
});

test("rival contract processing never bills or expires a different Lord's supplier agreement", () => {
  const { sim, neighbor } = makeRival({ id: "rival-demon-lord:T-25" });
  sim.meta.day = 30;
  const beforeGold = neighbor.intelTreasury;
  const foreignTreaty = {
    id: "foreign-supplier-contract",
    actorId: "rival-demon-lord:OTHER",
    fromCountryId: "rival-demon-lord:OTHER",
    type: "intelligence_supplier",
    countryId: "neighbor",
    countryName: "Neighbor Realm",
    status: "active",
    createdDay: 1,
    expiresDay: 10,
    terms: {
      supplier: { type: "player", id: "rival-demon-lord:OTHER" },
      buyer: { type: "country", id: "neighbor" },
      currency: "gold",
      weeklyRate: 100,
      expiresDay: 10,
      nextPaymentDay: 2,
      paidThroughDay: 7
    }
  };
  const foreignProposal = {
    id: "foreign-expired-proposal",
    actorId: "rival-demon-lord:OTHER",
    fromCountryId: "rival-demon-lord:OTHER",
    toCountryId: "neighbor",
    countryId: "neighbor",
    type: "intelligence_supplier",
    status: "pending",
    expiresDay: 5
  };
  sim.world.diplomacy.treaties.push(foreignTreaty);
  sim.world.diplomacy.proposals.push(foreignProposal);
  const result = E.processDiplomacyTurn(sim);
  assert.equal(result.processed, true);
  assert.equal(foreignTreaty.status, "active", "a different Lord's treaty must not be expired by this cohort");
  assert.equal(foreignProposal.status, "pending", "a different Lord's proposal must not be expired by this cohort");
  assert.equal(neighbor.intelTreasury, beforeGold, "a different Lord's supplier contract must not debit its buyer");
});

test("neighbor proposal cooldowns are independent for each rival Demon Lord", () => {
  const { sim, neighbor, target, leaderId } = makeRival({ id: "rival-demon-lord:T-26" });
  const dc = sim.world.diplomacy.countries.neighbor;
  const otherLeaderId = target.leaderId;
  neighbor.factionAlignment = "neutral";
  neighbor.neighborIds = ["target"];
  dc.factionAlignment = "neutral";
  const leader = sim.world.order.namedAdventurers.governmentHeads[leaderId] ||
    sim.world.order.namedAdventurers.adventurers[leaderId];
  leader.nationalLeadership = {
    primaryGoal: "seek_chaos_protection",
    secondaryGoals: [],
    traits: { diplomacy: 90, pragmatism: 90, fearfulness: 100, deceitfulness: 20, independence: 10, loyalty: 80 }
  };
  sim.world.diplomacy.fearRelations[leaderId + "::" + otherLeaderId] = 100;
  sim.world.diplomacy.fearRelations[leaderId + "::" + sim.player.id] = 0;
  sim.relationships[leaderId + "::" + sim.player.id] = { trust: 90, bond: 80 };
  dc.lastAiProposalDay = 100; // legacy player-only cooldown must not block this rival.
  dc.lastAiProposalDayByActor = { "rival-demon-lord:OTHER": 19 };
  sim.meta.day = 20;
  sim.meta.turn = 60;
  sim.world.diplomacy.lastProcessedDay = 0;
  E.processDiplomacyTurn(sim);
  assert.equal(dc.lastAiProposalDay, 100, "the rival must not change the player's legacy cooldown");
  assert.equal(dc.lastAiProposalDayByActor[sim.player.id], 20,
    "the country should maintain a distinct proposal cooldown for this rival");
  assert.equal(dc.lastAiProposalDayByActor["rival-demon-lord:OTHER"], 19,
    "another rival's proposal cooldown must remain independent");
});

test("rival shared-world deltas publish contracts, wallets and intelligence once while private saves omit shared contracts", () => {
  const { sim, leaderId } = makeRival({ id: "rival-demon-lord:T-27" });
  const lord = {
    id: sim.player.id,
    homeTerritoryId: "T-17",
    territoryIds: ["T-17"],
    nationalLeadership: sim.player.nationalLeadership,
    personality: sim.player.personality,
    playstyle: sim.player.playstyle
  };
  const clone = value => JSON.parse(JSON.stringify(value));
  sim.world.intelligence.market.deliveryLedger["existing-shared-delivery"] = { delivered: false, version: 1 };
  const context = {
    namedAdventurers: clone(sim.world.order.namedAdventurers),
    orderIntelCountries: clone(sim.world.intelligence.order.countries),
    market: clone(sim.world.intelligence.market),
    diplomacy: clone(sim.world.diplomacy),
    homeCountriesByTerritory: {
      "T-17": { id: "rival-home", name: "Chaos", neighborIds: ["neighbor"], territoryCount: 1 }
    }
  };
  RivalRunner.attachRivalDemonLordDiplomacyContext(sim, lord, context);
  const attachedWorldObjects = {
    namedAdventurers: sim.world.order.namedAdventurers,
    countryIntel: sim.world.intelligence.order.countries.neighbor,
    market: sim.world.intelligence.market,
    diplomacy: sim.world.diplomacy
  };
  const ownerId = sim.player.id;
  const initialCountryGold = context.namedAdventurers.countries.neighbor.intelTreasury;
  sim.world.order.namedAdventurers.countries.neighbor.intelTreasury -= 125;
  const report = {
    id: "rival-returned-report",
    targetType: "country",
    targetId: "target",
    title: "Fresh Neighbor Report",
    confidence: 92,
    level: 4,
    facts: [{ id: "rival-returned-fact", key: "fortification", value: "A newly observed bastion", confidence: 92 }]
  };
  const countryLedger = sim.world.intelligence.order.countries.neighbor;
  countryLedger.reports.push(report);
  countryLedger.dossiers.countries.target = {
    targetType: "country",
    targetId: "target",
    name: "Target Realm",
    level: 4,
    confidence: 92,
    lastUpdatedTurn: 18,
    facts: clone(report.facts)
  };
  const transaction = {
    id: "intel-transaction:" + ownerId + ":1",
    direction: "sell",
    targetType: "country",
    targetId: "target",
    buyer: { type: "country", id: "neighbor" },
    seller: { type: "player", id: ownerId },
    currency: "gold",
    amount: 125
  };
  sim.world.intelligence.market.transactions.unshift(transaction);
  sim.world.intelligence.market.deliveryLedger["rival-delivery-1"] = { delivered: true, transactionId: transaction.id };
  sim.world.intelligence.market.deliveryLedger["existing-shared-delivery"] = { delivered: true, version: 2 };
  const treaty = {
    id: "rival-shared-supplier",
    actorId: ownerId,
    fromCountryId: ownerId,
    type: "intelligence_supplier",
    countryId: "neighbor",
    status: "active",
    createdDay: 20,
    expiresDay: 110,
    terms: { supplier: { type: "player", id: ownerId }, buyer: { type: "country", id: "neighbor" }, currency: "gold" }
  };
  const proposal = {
    id: "rival-shared-proposal",
    actorId: ownerId,
    fromCountryId: ownerId,
    toCountryId: "neighbor",
    countryId: "neighbor",
    type: "intelligence_supplier",
    status: "pending",
    createdDay: 20,
    expiresDay: 50
  };
  sim.world.diplomacy.treaties.unshift(treaty);
  sim.world.diplomacy.proposals.unshift(proposal);
  sim.world.diplomacy.history.unshift({ id: "rival-shared-history", actorId: ownerId, countryId: "neighbor", action: "agreement_created" });
  sim.world.diplomacy.countries.neighbor.treatyIds.push(treaty.id);
  sim.world.diplomacy.lastProcessedDay = 20;
  sim.world.diplomacy.resolutionSequence = 14;
  sim.world.diplomacy.fearRelations[leaderId + "::" + ownerId] = 41;

  // The same Lord asks for available actions and executes multiple actions in
  // one cycle. Re-attaching the identical canonical context must not replace
  // its live copies or discard changes made since the first attachment.
  RivalRunner.attachRivalDemonLordDiplomacyContext(sim, lord, context);
  assert.strictEqual(sim.world.order.namedAdventurers, attachedWorldObjects.namedAdventurers,
    "the shared Adventurer registry must be attached only once per Lord simulation");
  assert.strictEqual(sim.world.intelligence.order.countries.neighbor, attachedWorldObjects.countryIntel,
    "the Lord's in-progress country intelligence must not be overwritten");
  assert.strictEqual(sim.world.intelligence.market, attachedWorldObjects.market,
    "the Lord's in-progress market transactions and delivery ledger must not be overwritten");
  assert.strictEqual(sim.world.diplomacy, attachedWorldObjects.diplomacy,
    "the Lord's in-progress treaties and proposals must not be overwritten");

  RivalRunner.mergeRivalDemonLordSimulationWorldIntoContext(context, sim.world, ownerId);
  assert.equal(context.namedAdventurers.countries.neighbor.intelTreasury, initialCountryGold - 125);
  assert.ok(context.orderIntelCountries.neighbor.reports.some(item => item.id === report.id));
  assert.equal(context.orderIntelCountries.neighbor.dossiers.countries.target.facts[0].id, "rival-returned-fact");
  assert.ok(context.market.transactions.some(item => item.id === transaction.id));
  assert.ok(context.market.deliveryLedger["rival-delivery-1"]);
  assert.deepEqual(context.market.deliveryLedger["existing-shared-delivery"], { delivered: true, version: 2 });
  assert.ok(context.diplomacy.treaties.some(item => item.id === treaty.id && item.actorId === ownerId));
  assert.ok(context.diplomacy.proposals.some(item => item.id === proposal.id && item.actorId === ownerId));
  assert.ok(context.diplomacy.history.some(item => item.id === "rival-shared-history" && item.actorId === ownerId));
  assert.ok(context.diplomacy.countries.neighbor.treatyIds.includes(treaty.id));

  const second = makeRival({ id: "rival-demon-lord:T-28" });
  addRivalSourceBundle(second.sim);
  const secondLord = {
    id: second.sim.player.id,
    homeTerritoryId: "T-17",
    territoryIds: ["T-17"],
    nationalLeadership: second.sim.player.nationalLeadership,
    personality: second.sim.player.personality,
    playstyle: second.sim.player.playstyle
  };
  RivalRunner.attachRivalDemonLordDiplomacyContext(second.sim, secondLord, context);
  const secondActions = E.getRivalDemonLordAvailableActions(second.sim, { remainingAP: 100 });
  assert.equal(secondActions.some(action => action.type === "rival_intel_treaty" &&
    action.countryId === "neighbor" && action.treatyType === "intelligence_supplier"), false,
    "a canonical intelligence-supplier contract remains unique across all Lords");

  const relationshipKey = leaderId + "::" + ownerId;
  const expectedRelationship = clone(sim.relationships[relationshipKey]);
  const saved = RivalRunner.saveRivalSimulationWithoutSharedDiplomacyContext(E, sim);
  const loaded = E.load(saved);
  assert.equal(loaded.world.diplomacy, undefined, "the per-Lord save must not retain an authoritative copy of shared contracts");
  assert.notEqual(loaded.world.order?.namedAdventurers?.initialized, true,
    "the private save may recreate an empty registry shell, but not the canonical shared registry");
  assert.deepEqual(Object.keys(loaded.world.order?.namedAdventurers?.countries||{}), [],
    "shared country and living leader records must not be copied into every Lord save");
  assert.equal(loaded.world.intelligence?.order?.countries?.neighbor, undefined,
    "country-owned dossiers and report ledgers remain in the canonical world");
  assert.equal((loaded.world.intelligence?.market?.transactions||[]).some(item => item.id === transaction.id), false,
    "the canonical market transaction ledger is not copied into a Lord save");
  assert.equal(loaded.world.rivalDemonLordDiplomacyPrivate.lastProcessedDay, 20);
  assert.equal(loaded.world.rivalDemonLordDiplomacyPrivate.resolutionSequence, 14);
  assert.deepEqual(loaded.relationships[relationshipKey], expectedRelationship,
    "the rival's own relationship values must remain in its private save");
});

test("Intel Broker weighting exceeds Fighter weighting for equivalent eligible market opportunities", () => {
  const broker = makeRival({ id: "rival-demon-lord:T-22", playstyle: "intel_broker" });
  const fighter = makeRival({ id: "rival-demon-lord:T-23", playstyle: "fighter" });
  addCountrySourceBundle(broker.sim);
  addCountrySourceBundle(fighter.sim);
  const brokerAction = E.getRivalDemonLordAvailableActions(broker.sim, { remainingAP: 100 })
    .find(action => action.type === "rival_intel_trade" && action.direction === "buy");
  const fighterAction = E.getRivalDemonLordAvailableActions(fighter.sim, { remainingAP: 100 })
    .find(action => action.type === "rival_intel_trade" && action.direction === "buy");
  assert.ok(brokerAction && fighterAction);
  assert.ok(brokerAction.weight > fighterAction.weight);
});


test("rival political diplomacy offers resource aid and its own embassy without changing player relations", () => {
  const { sim, neighbor, leaderId } = makeRival({ id: "rival-demon-lord:politics-aid" });
  const playerFacingTrust = sim.relationships[leaderId + "::player"];
  const beforeGold = sim.inventory.gold;
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const aid = actions.find(action => action.type === "rival_diplomacy_action" &&
    action.diplomacyAction?.type === "send_resource");
  const embassy = actions.find(action => action.type === "rival_diplomacy_action" &&
    action.diplomacyAction?.type === "establish_embassy");
  assert.ok(aid, "a solvent rival should offer measured resource aid to a real neighbor");
  assert.ok(embassy, "a rival with 100 gold and sufficient AP should be able to establish an embassy");
  assert.ok(["gold", "silver", "copper", "herb", "iron", "hide", "wood"].includes(aid.diplomacyAction.resource));
  assert.ok(aid.diplomacyAction.amount > 0);
  const giftResource = aid.diplomacyAction.resource;
  const beforeResource = ["gold", "silver", "copper"].includes(giftResource)
    ? sim.inventory[giftResource]
    : sim.inventory.materials[giftResource];
  const aidResult = E.executeRivalDemonLordAction(sim, aid);
  assert.equal(aidResult.success, true);
  assert.equal(aidResult.apCost, 5);
  const afterResource = ["gold", "silver", "copper"].includes(giftResource)
    ? sim.inventory[giftResource]
    : sim.inventory.materials[giftResource];
  assert.equal(afterResource, beforeResource - aid.diplomacyAction.amount);
  assert.equal(sim.world.diplomacy.countries.neighbor.aidReceived[giftResource], aid.diplomacyAction.amount);
  assert.ok(sim.relationships[leaderId + "::" + sim.player.id].trust > 90,
    "aid should improve the relationship with the acting Demon Lord");
  assert.equal(sim.relationships[leaderId + "::player"], playerFacingTrust,
    "aid must not create or modify the player's relationship record");

  const embassyResult = E.executeRivalDemonLordAction(sim, embassy);
  assert.equal(embassyResult.success, true);
  const dc = sim.world.diplomacy.countries.neighbor;
  assert.equal(dc.embassy, false, "a rival embassy must not appear as the player's embassy flag");
  assert.equal(dc.embassyActors[sim.player.id], true);
  assert.equal(sim.relationships[leaderId + "::player"], playerFacingTrust);
});

test("rival diplomacy proposes political treaties, handles incoming proposals, and never revokes another actor's treaty", () => {
  const { sim, leaderId } = makeRival({ id: "rival-demon-lord:politics-owner" });
  const d = sim.world.diplomacy;
  d.treaties.push({
    id: "other-rival-trade", type: "trade_agreement", countryId: "neighbor",
    status: "active", actorId: "another-rival"
  });
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const proposedTypes = new Set(actions
    .filter(action => action.type === "rival_diplomacy_action" &&
      action.diplomacyAction?.type === "propose_treaty")
    .map(action => action.diplomacyAction.treatyType));
  for (const treatyType of ["trade_agreement", "open_borders", "cultural_exchange", "mutual_assistance", "protection_pact"]) {
    assert.ok(proposedTypes.has(treatyType), "rival AI should consider " + treatyType);
  }
  const tradeOffer = actions.find(action => action.type === "rival_diplomacy_action" &&
    action.diplomacyAction?.type === "propose_treaty" &&
    action.diplomacyAction.treatyType === "trade_agreement");
  assert.ok(tradeOffer,
    "another Lord's active trade agreement must not block this Lord's own offer");
  const tradeResult = E.executeRivalDemonLordAction(sim, tradeOffer);
  assert.equal(tradeResult.success, true);
  assert.ok(d.proposals.some(item => item.countryId === "neighbor" &&
    item.type === "trade_agreement" && item.fromCountryId === sim.player.id &&
    item.actorId === sim.player.id),
  "the rival's non-intelligence offer must flow through canonical actor-owned proposals");

  const incoming = {
    id: "neighbor-request-protection", type: "request_protection", countryId: "neighbor",
    fromCountryId: "neighbor", toCountryId: sim.player.id, actorId: sim.player.id,
    status: "pending", expiresDay: sim.meta.day + 20
  };
  d.proposals.push(incoming);
  const response = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 })
    .find(action => action.type === "rival_diplomacy_action" &&
      action.diplomacyAction?.type === "respond_proposal" &&
      action.diplomacyAction.proposalId === incoming.id);
  assert.ok(response, "the rival should evaluate a supported incoming proposal addressed to itself");
  assert.equal(response.diplomacyAction.accept, true);
  const responseResult = E.executeRivalDemonLordAction(sim, response);
  assert.equal(responseResult.success, true);
  assert.equal(incoming.status, "accepted");
  assert.equal(d.proposals.find(item => item.id === incoming.id).actorId, sim.player.id);
  assert.equal(d.countries.neighbor.protectionPactsByActor[sim.player.id], true);
  assert.notEqual(d.countries.neighbor.protectionPact, true,
    "a rival's political protection pact must not set the player's country-level flag");

  d.treaties.push(
    { id: "another-owned-treaty", type: "cultural_exchange", countryId: "neighbor", status: "active", actorId: "another-rival" },
    { id: "this-lords-treaty", type: "cultural_exchange", countryId: "neighbor", status: "active", actorId: sim.player.id }
  );
  assert.throws(() => E.applyDiplomacyAction(sim, {
    type: "revoke_treaty", countryId: "neighbor", treatyId: "another-owned-treaty"
  }), /not active for this Demon Lord/);
  E.applyDiplomacyAction(sim, {
    type: "revoke_treaty", countryId: "neighbor", treatyId: "this-lords-treaty"
  });
  assert.equal(d.treaties.find(item => item.id === "this-lords-treaty").status, "terminated");
  assert.equal(d.treaties.find(item => item.id === "another-owned-treaty").status, "active");
  assert.ok(sim.relationships[leaderId + "::" + sim.player.id]);
});

test("rival Open Borders uses its own home country rather than the player's home country", () => {
  const { sim, neighbor, leaderId } = makeRival({ id: "rival-demon-lord:open-borders-home" });
  sim.player.territory = { country: "Player's March" };
  neighbor.factionAlignment = "neutral";
  sim.world.rivalDemonLordHomeCountry = {
    id: "rival-home", name: "Rival Marches", factionAlignment: "chaos", neighborIds: ["neighbor"]
  };
  const leader = sim.world.order.namedAdventurers.governmentHeads[neighbor.leaderId];
  sim.relationships[leaderId + "::" + sim.player.id] = { trust: 100, bond: 100 };
  sim.relationships[sim.player.id + "::" + leaderId] = { trust: 100, bond: 100 };
  leader.nationalLeadership.traits.diplomacy = 100;
  leader.nationalLeadership.traits.pragmatism = 100;
  leader.nationalLeadership.traits.greed = 100;
  leader.nationalLeadership.traits.independence = 0;
  const result = E.applyDiplomacyAction(sim, {
    type: "propose_treaty", countryId: "neighbor", treatyType: "open_borders"
  });
  assert.equal(result.accepted, true, "the seeded offer is guaranteed accepted at 100% offer chance");
  const countries = sim.world.order.countries;
  assert.equal(countries["Neighbor Realm"].relationships["Rival Marches"], "friendly");
  assert.equal(countries["Rival Marches"].relationships["Neighbor Realm"], "friendly");
  assert.equal(countries["Neighbor Realm"].relationships["Player's March"], undefined,
    "Open Borders must not rewrite the player's diplomatic home-country relationship");
});


test("rival diplomatic country deltas preserve aid, actor-owned embassy/pacts, Open Borders and vassalage across Lord simulations", () => {
  const first = makeRival({ id: "rival-demon-lord:shared-country-one" });
  first.neighbor.factionAlignment = "neutral";
  const firstLeader = first.sim.world.order.namedAdventurers.governmentHeads[first.leaderId];
  firstLeader.nationalLeadership.traits.diplomacy = 100;
  firstLeader.nationalLeadership.traits.pragmatism = 100;
  firstLeader.nationalLeadership.traits.greed = 100;
  firstLeader.nationalLeadership.traits.independence = 0;
  firstLeader.nationalLeadership.traits.fearfulness = 100;
  first.sim.relationships[first.leaderId + "::" + first.sim.player.id] = { trust: 100, bond: 100 };
  first.sim.relationships[first.sim.player.id + "::" + first.leaderId] = { trust: 100, bond: 100 };
  first.sim.world.diplomacy.fearRelations[first.leaderId + "::" + first.sim.player.id] = 100;
  const clone = value => JSON.parse(JSON.stringify(value));
  const context = {
    namedAdventurers: clone(first.sim.world.order.namedAdventurers),
    orderCountries: clone(first.sim.world.order.countries || {}),
    orderIntelCountries: clone(first.sim.world.intelligence.order.countries),
    market: clone(first.sim.world.intelligence.market),
    diplomacy: clone(first.sim.world.diplomacy),
    homeCountriesByTerritory: {
      "T-17": { id: "rival-home", name: "Rival Marches", neighborIds: ["neighbor"], territoryCount: 1 }
    }
  };
  const firstLord = {
    id: first.sim.player.id, homeTerritoryId: "T-17", territoryIds: ["T-17"],
    nationalLeadership: first.sim.player.nationalLeadership,
    personality: first.sim.player.personality, playstyle: first.sim.player.playstyle
  };
  RivalRunner.attachRivalDemonLordDiplomacyContext(first.sim, firstLord, context);
  const aidBefore = Number(context.diplomacy.countries.neighbor.aidReceived?.gold) || 0;
  E.applyDiplomacyAction(first.sim, {
    type: "send_resource", countryId: "neighbor", resource: "gold", amount: 100
  });
  E.applyDiplomacyAction(first.sim, {
    type: "establish_embassy", countryId: "neighbor"
  });
  first.sim.world.diplomacy.countries.neighbor.protectionPactsByActor =
    first.sim.world.diplomacy.countries.neighbor.protectionPactsByActor || {};
  first.sim.world.diplomacy.countries.neighbor.protectionPactsByActor[first.sim.player.id] = true;
  const openBorders = E.applyDiplomacyAction(first.sim, {
    type: "propose_treaty", countryId: "neighbor", treatyType: "open_borders"
  });
  assert.equal(openBorders.accepted, true);
  E.applyDiplomacyAction(first.sim, {
    type: "offer_vassalage", countryId: "neighbor"
  });

  RivalRunner.mergeRivalDemonLordSimulationWorldIntoContext(context, first.sim.world, first.sim.player.id);
  const canonical = context.diplomacy.countries.neighbor;
  assert.equal(canonical.aidReceived.gold, aidBefore + 100);
  assert.equal(canonical.embassyActors[first.sim.player.id], true);
  assert.equal(canonical.protectionPactsByActor[first.sim.player.id], true);
  assert.equal(context.orderCountries["Neighbor Realm"].permitsForeignAdventurers, true);
  assert.equal(context.orderCountries["Neighbor Realm"].relationships["Rival Marches"], "friendly");
  assert.equal(context.orderCountries["Rival Marches"].relationships["Neighbor Realm"], "friendly");
  assert.equal(context.namedAdventurers.countries.neighbor.subjectStatus, "vassal");
  assert.equal(context.namedAdventurers.countries.neighbor.factionAlignment, "chaos");

  const second = makeRival({ id: "rival-demon-lord:shared-country-two" });
  const secondLord = {
    id: second.sim.player.id, homeTerritoryId: "T-17", territoryIds: ["T-17"],
    nationalLeadership: second.sim.player.nationalLeadership,
    personality: second.sim.player.personality, playstyle: second.sim.player.playstyle
  };
  RivalRunner.attachRivalDemonLordDiplomacyContext(second.sim, secondLord, context);
  second.sim.world.diplomacy.countries.neighbor.embassyActors[second.sim.player.id] = true;
  second.sim.world.diplomacy.countries.neighbor.protectionPactsByActor[second.sim.player.id] = true;
  second.sim.world.diplomacy.countries.neighbor.aidReceived.gold += 50;
  RivalRunner.mergeRivalDemonLordSimulationWorldIntoContext(context, second.sim.world, second.sim.player.id);
  assert.equal(context.diplomacy.countries.neighbor.aidReceived.gold, aidBefore + 150,
    "aid received must accumulate rather than being copied only from the first Lord");
  assert.equal(context.diplomacy.countries.neighbor.embassyActors[first.sim.player.id], true);
  assert.equal(context.diplomacy.countries.neighbor.embassyActors[second.sim.player.id], true);
  assert.equal(context.diplomacy.countries.neighbor.protectionPactsByActor[first.sim.player.id], true);
  assert.equal(context.diplomacy.countries.neighbor.protectionPactsByActor[second.sim.player.id], true);
});

test("rival shared-world delta persists country counter-intelligence exposures and Demon Lord dossiers", () => {
  const report = { id: "rival-ci-report", type: "counter_intelligence_detection", title: "Foreign Vassal detected" };
  const exposure = { id: "rival-ci-exposure", operationId: "spy-operation", outcome: "Network Exposed", day: 67, status: "exposed" };
  const context = {
    namedAdventurers: { countries: { neighbor: { intelTreasury: 10, intelSilver: 20, intelCopper: 30 } } },
    orderIntelCountries: {
      neighbor: {
        countryId: "neighbor",
        reports: [report],
        dossiers: {
          countries: {}, parties: {}, dungeons: {}, prisoners: {}, guilds: {},
          demonLords: { "rival-demon-lord:T-17": { id: "rival-demon-lord:T-17", facts: [{ key: "misinformation", value: "false" }] } }
        },
        counterIntelligence: {
          experience: 12,
          investigationBonus: 5,
          surveillanceBonus: 7,
          localSecurityBonus: 2,
          informationProtection: 10,
          missionsCompleted: 1,
          exposures: [exposure]
        }
      }
    },
    orderCountries: {},
    market: { transactions: [], deliveryLedger: {}, nextTransaction: 1 },
    diplomacy: {}
  };
  const baseline = {
    balances: { neighbor: { gold: 10, silver: 20, copper: 30 } },
    countryIntel: {
      neighbor: {
        countryId: "neighbor", reports: [],
        dossiers: { countries: {}, parties: {}, dungeons: {}, prisoners: {}, guilds: {}, demonLords: {} },
        counterIntelligence: { experience: 0, missionsCompleted: 0, exposures: [] }
      }
    },
    transactionIds: new Set(),
    deliveryLedger: {},
    nextTransaction: 1,
    orderCountries: {},
    diplomacy: {}
  };
  const delta = RivalRunner.buildRivalDiplomacyDelta(context, baseline, "rival-ci-delta");
  const country = delta.countryIntel.find(item => item.countryId === "neighbor");
  assert.ok(country);
  assert.equal(country.counterIntelligence.experience, 12);
  assert.equal(country.counterIntelligence.exposures[0].id, exposure.id);
  assert.equal(country.dossiers.demonLords["rival-demon-lord:T-17"].facts[0].key, "misinformation");
});
