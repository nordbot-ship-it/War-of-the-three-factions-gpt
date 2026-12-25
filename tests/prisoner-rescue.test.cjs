const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../items.js");
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function combatState(withCell = true) {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  state.player.ap = 100;
  if (withCell) E.placeRoom(state, "floor-1", "prison_cell", 2, 0);
  E.startCombat(state);
  state.combat.bp = 100;
  state.player.ap = 100;
  return state;
}

function captureInvader(state, target = state.combat.enemies[0]) {
  const b = state.combat;
  target.status = "downed";
  target.hp = 0;
  target.downedHp = Math.max(1, Math.ceil(target.maxHp * .2));
  target.position = { x: 2, y: 2 };
  b.playerPosition = { x: 2, y: 2 };
  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    const result = E.combatCapture(state, target.id);
    assert.equal(result.success, true);
  } finally {
    Math.random = originalRandom;
  }
  return target;
}

function disengageParty(state, captive) {
  const b = state.combat;
  b.playerPosition = { x: b.mapWidth - 1, y: b.mapHeight - 1 };
  state.player.position = { ...b.playerPosition };
  b.coreUnit.position = { x: b.mapWidth - 1, y: b.mapHeight - 2 };
  for (const unit of state.units) unit.status = "defeated";
  const rescuer = b.enemies.find(e => e.status === "active");
  rescuer.position = { x: captive.position.x - 1, y: captive.position.y };
  let offset = 0;
  for (const member of b.enemies.filter(e => e.status === "active" && e.id !== rescuer.id)) {
    member.position = { x: 4 + (offset % 2), y: 4 + Math.floor(offset / 2) % 2 };
    offset++;
  }
  return rescuer;
}

test("only a downed invader can be captured and the prisoner is tagged to the current engagement", () => {
  const state = combatState();
  const target = state.combat.enemies[0];
  target.position = { ...state.combat.playerPosition };
  assert.throws(() => E.combatCapture(state, target.id), /Only a downed invading party member/);
  target.status = "downed";
  target.hp = 0;
  const result = captureInvader(state, target);
  assert.equal(result.status, "captured");
  assert.ok(state.combat.partyState.engagementId);
  assert.equal(state.prisoners.length, 0, "battlefield captives are not yet permanent prisoners");
  assert.equal(state.combat.temporaryCaptives[0].capturedInEngagementId, state.combat.partyState.engagementId);
});

test("a disengaged invading party rescues its current-engagement captive on the same tile, spending all BP", () => {
  const state = combatState();
  const captive = captureInvader(state);
  captive.wounds = [{ id: "old-injury", name: "Deep cut", severity: 2 }];
  captive.statusEffects = [{ id: "old-effect", type: "poisoned", remainingTurns: 4, amount: 5 }];
  const woundsBefore = structuredClone(captive.wounds);
  const effectsBefore = structuredClone(captive.statusEffects);
  const rescuer = disengageParty(state, captive);

  E.nextBattleTurn(state);

  assert.equal(captive.status, "active");
  assert.equal(captive.hp, Math.ceil(captive.maxHp * .1));
  assert.deepEqual(captive.wounds, woundsBefore);
  assert.equal(captive.statusEffects.length, effectsBefore.length);
  assert.equal(captive.statusEffects[0].id, effectsBefore[0].id);
  assert.equal(captive.statusEffects[0].type, effectsBefore[0].type);
  assert.ok(captive.statusEffects[0].remainingTurns > 0, "the existing status effect remains applied");
  assert.equal(state.prisoners.some(p => p.capturedFromId === captive.id), false);
  assert.equal(state.combat.temporaryCaptives.some(p => p.capturedFromId === captive.id), false, "the current-engagement rescue removes the temporary captive record");
  assert.equal(rescuer.turnBP, 0, "rescuer spends all remaining BP after reaching the captive's tile");
  assert.ok(state.combat.log.some(line => line.includes("rescued") && line.includes("10% HP")));
});

test("a captive from a previous engagement is not eligible for rescue", () => {
  const state = combatState();
  const captive = captureInvader(state);
  state.combat.partyState.engagementId = "a-later-engagement";
  const rescuer = disengageParty(state, captive);

  E.nextBattleTurn(state);

  assert.equal(captive.status, "captured");
  assert.ok(state.combat.temporaryCaptives.some(p => p.capturedFromId === captive.id));
  assert.equal(state.prisoners.some(p => p.capturedFromId === captive.id), false, "a captive is not permanent until the battle is cleared");
  assert.ok(rescuer.turnBP >= 0);
});

test("capture fails without a Prison Cell and does not spend Battle Points", () => {
  const state = combatState(false);
  const target = state.combat.enemies[0];
  target.status = "downed";
  target.hp = 0;
  target.position = { x: 2, y: 2 };
  state.combat.playerPosition = { x: 2, y: 2 };
  const before = state.combat.bp;
  assert.throws(() => E.combatCapture(state, target.id), /No Prison Cell has available capacity/);
  assert.equal(state.combat.bp, before);
  assert.equal(target.status, "downed");
  assert.equal(state.prisoners.length, 0);
  assert.equal(state.combat.temporaryCaptives, undefined);
});

test("each Prison Cell reserves at most eight captives and rejects the ninth before spending BP", () => {
  const state = combatState();
  const targets = state.combat.enemies.slice(0, 9);
  for (const target of targets.slice(0, 8)) captureInvader(state, target);
  assert.equal(state.combat.temporaryCaptives.length, 8);
  const before = state.combat.bp;
  const ninth = targets[8];
  ninth.status = "downed";
  ninth.hp = 0;
  ninth.position = { x: 2, y: 2 };
  state.combat.playerPosition = { x: 2, y: 2 };
  assert.throws(() => E.combatCapture(state, ninth.id), /No Prison Cell has available capacity/);
  assert.equal(state.combat.bp, before);
  assert.equal(ninth.status, "downed");
});

test("temporary captives enter permanent custody only after every surviving enemy has fled", () => {
  const state = combatState();
  const captive = captureInvader(state);
  const cell = state.dungeon.rooms.find(room => room.template === "prison_cell");
  for (const member of state.combat.enemies) if (member.id !== captive.id) member.status = "escaped";

  E.endBattle(state);

  assert.equal(state.combat.active, false);
  assert.equal(state.combat.temporaryCaptives.length, 0);
  assert.equal(state.prisoners.length, 1);
  assert.equal(state.prisoners[0].capturedFromId, captive.id);
  assert.equal(state.prisoners[0].cellId, cell.id);
  assert.equal(state.prisoners[0].will, 100);
  assert.equal(state.prisoners[0].hunger, 3);
});

test("a captive is automatically executed if their reserved Prison Cell no longer exists at transfer", () => {
  const state = combatState();
  const captive = captureInvader(state);
  state.dungeon.rooms = state.dungeon.rooms.filter(room => room.template !== "prison_cell");
  for (const member of state.combat.enemies) if (member.id !== captive.id) member.status = "escaped";

  E.endBattle(state);

  assert.equal(state.prisoners.length, 0);
  assert.equal(captive.status, "dead");
  assert.equal(captive.executed, true);
  assert.equal(state.prisonerHistory[0].actualStatus, "executed");
});

test("Break Will costs 20% max AP and is global once per in-game day", () => {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  const prisoner = id => ({id, capturedFromId:id, name:id, status:"prisoner", will:100, hunger:3, cellId:"test-cell", character:{id, status:"captured", stats:{Knowledge:"F"}, maxHp:50}});
  state.prisoners.push(prisoner("p1"),prisoner("p2"));
  state.player.ap = 100;
  state.player.apMax = 100;
  state.player.stats.Knowledge = "F";
  const originalRandom = Math.random;
  Math.random = () => .5;
  try {
    const result = E.breakPrisonerWill(state, "p1");
    assert.equal(result.apCost, 20);
    assert.equal(result.willLoss, 10);
    assert.equal(state.player.ap, 80);
    assert.throws(() => E.breakPrisonerWill(state, "p2"), /only once per in-game day/);
  } finally {
    Math.random = originalRandom;
  }
});

test("prisoners consume Food-category Vault items, and die after three missed meals", () => {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  const prisoner = {id:"prisoner-food",capturedFromId:"food-target",name:"Food Test",status:"prisoner",cellId:"cell",will:100,hunger:3,character:{id:"food-target",status:"captured",maxHp:50,hp:0}};
  state.prisoners.push(prisoner);
  state.inventory.items.push({id:"beer",catalogId:"beer",category:"Food",count:1});
  for (let i=0;i<3;i++) E.endTurn(state);
  assert.equal(prisoner.hunger,3,"a Food-category item restores/maintains Hunger");
  assert.equal(state.inventory.items.some(item=>item.catalogId==="beer"),false);
  for (let i=0;i<9;i++) E.endTurn(state);
  assert.equal(state.prisoners.some(item=>item.id===prisoner.id),false);
  assert.equal(state.prisonerHistory.some(item=>item.capturedFromId==="food-target"&&item.actualStatus==="starved"),true);
});

function addRansomCountry(state) {
  const systems = E.ensureOrderSystems(state);
  const registry = systems.namedAdventurers;
  registry.countries.test_country = {
    id: "test_country",
    name: "Test Country",
    currentPopulation: 10000,
    activePopulation: 5000,
    partyIds: [],
    ransomTreasury: 10000
  };
  state.world.intelligence = state.world.intelligence || {};
  state.world.intelligence.demonLord = state.world.intelligence.demonLord || {};
  state.world.intelligence.demonLord.dossiers = state.world.intelligence.demonLord.dossiers || {};
  state.world.intelligence.demonLord.dossiers.countries = {
    test_country: { level: 1, facts: [{ key: "capital", value: "Known" }] }
  };
  return registry.countries.test_country;
}

function addPermanentPrisoner(state, id = "prisoner-test") {
  const prisoner = {
    id, capturedFromId: id + "-target", name: "Test Captive",
    status: "prisoner", countryId: "test_country", countryName: "Test Country",
    cellId: "test-cell", will: 100, hunger: 3, rank: "F", level: 1,
    character: { id: id + "-target", status: "captured", maxHp: 50, hp: 0, stats: { Knowledge: "F" } }
  };
  state.prisoners.push(prisoner);
  return prisoner;
}

test("ransom access requires country intelligence AND a vassal or level 10", () => {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  addRansomCountry(state);
  const prisoner = addPermanentPrisoner(state);
  state.player.level = 1;
  assert.equal(E.canNegotiatePrisonerRansom(state, prisoner.id).allowed, false);
  state.vassals.push({ id: "vassal-test", status: "active" });
  assert.equal(E.canNegotiatePrisonerRansom(state, prisoner.id).allowed, true);
  state.vassals = [];
  state.player.level = 10;
  assert.equal(E.canNegotiatePrisonerRansom(state, prisoner.id).allowed, true);
  state.world.intelligence.demonLord.dossiers.countries = {};
  assert.equal(E.canNegotiatePrisonerRansom(state, prisoner.id).allowed, false, "level 10 does not bypass the country-intelligence requirement");
});

test("rejecting ransom leaves the prisoner held; an accepted counteroffer pays and releases them", () => {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  const country = addRansomCountry(state);
  state.player.level = 10;
  const prisoner = addPermanentPrisoner(state);
  const first = E.requestPrisonerRansom(state, prisoner.id);
  assert.ok(first.amount > 0);
  E.rejectPrisonerRansom(state, prisoner.id);
  assert.ok(state.prisoners.some(p => p.id === prisoner.id));
  assert.equal(prisoner.ransomOffer.status, "rejected");

  state.meta.day += 3;
  const second = E.requestPrisonerRansom(state, prisoner.id);
  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    const counter = E.counterPrisonerRansom(state, prisoner.id, "10");
    assert.equal(counter.accepted, true);
    assert.equal(prisoner.ransomOffer.amount, Math.round(second.amount * 1.1));
  } finally {
    Math.random = originalRandom;
  }
  const beforeGold = state.inventory.gold;
  const result = E.acceptPrisonerRansom(state, prisoner.id);
  assert.equal(result.amount, prisoner.ransomOffer.amount);
  assert.equal(state.inventory.gold, beforeGold + result.amount);
  assert.equal(state.prisoners.some(p => p.id === prisoner.id), false);
  assert.equal(country.ransomTreasury < 10000, true);
  assert.equal(state.prisonerHistory.find(p => p.id === prisoner.id).actualStatus, "ransomed");
});

test("an accepted ten-day truce frees the captive and blocks new raids from that country", () => {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
  addRansomCountry(state);
  state.player.level = 10;
  const prisoner = addPermanentPrisoner(state, "truce-prisoner");
  E.requestPrisonerRansom(state, prisoner.id);
  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    const result = E.counterPrisonerRansom(state, prisoner.id, "truce");
    assert.equal(result.accepted, true);
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(state.prisoners.some(p => p.id === prisoner.id), false);
  assert.equal(state.world.prisonerTruces[0].expiresDay, state.meta.day + 10);
  assert.throws(() => E.startOrderExplorationRaid(state, { countryId: "test_country" }), /ten-day prisoner truce/);
});
