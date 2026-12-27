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
  const beforeLordGold = sim.inventory.gold;
  const beforeCountryGold = neighbor.intelTreasury;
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
  assert.ok(sim.inventory.gold < beforeLordGold, "the rival buyer pays from its own treasury");
  assert.ok(neighbor.intelTreasury > beforeCountryGold, "the country seller receives the agreed payment");
  assert.equal(sim.world.intelligence.demonLord.dossiers.countries.target.name, "Target Realm");
  assert.equal(sim.world.intelligence.demonLord.dossiers.countries.target.facts[0].id, "neighbor-fact-1");
  const later = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  assert.equal(later.some(action => action.type === "rival_intel_trade" && action.countryId === "neighbor"), false,
    "a completed trade must respect its in-game cooldown");
});

test("rival intelligence sale transfers only its own acquired dossier and pays the rival", () => {
  const { sim, neighbor } = makeRival({ id: "rival-demon-lord:T-18" });
  addRivalSourceBundle(sim);
  const beforeLordGold = sim.inventory.gold;
  const beforeCountryGold = neighbor.intelTreasury;
  const actions = E.getRivalDemonLordAvailableActions(sim, { remainingAP: 100 });
  const sell = actions.find(action => action.type === "rival_intel_trade" && action.direction === "sell");
  assert.ok(sell, "an acquired rival dossier should be offered for sale");
  const result = E.executeRivalDemonLordAction(sim, sell);
  assert.equal(result.success, true);
  assert.equal(result.result.transaction.direction, "sell");
  assert.equal(result.result.transaction.seller.id, sim.player.id);
  assert.ok(sim.inventory.gold > beforeLordGold, "the rival seller receives payment");
  assert.ok(neighbor.intelTreasury < beforeCountryGold, "the country buyer pays from its own treasury");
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
      treaty.terms?.supplier?.id === sim.player.id));
  } else {
    assert.equal(neighbor.intelTreasury, beforeCountryGold, "a rejected offer must not collect supplier fees");
  }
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
