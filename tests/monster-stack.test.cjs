const test = require("node:test");
const assert = require("node:assert/strict");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function stateWithStack() {
  const state = E.createInitialState({ id: "test-start", country: "Test", lat: 0, lng: 0 });
  const entry = Object.entries(E.catalogs.units).find(([, unit]) => ["F", "E"].includes(unit.rank) && Number(unit.size || 1) <= 1);
  assert.ok(entry, "a summonable low-rank monster exists in the unit catalogue");
  const [key] = entry;
  const summoned = E.summonUnit(state, key, 4, { x: 1, y: 1 }, true);
  const stack = state.units.find(unit => unit.id === summoned.id);
  return { state, stack };
}

test("a summoned monster stack has one shared identity, Trust, and order record", () => {
  const { state, stack } = stateWithStack();
  assert.equal(stack.stackRootId, stack.id);
  assert.equal(stack.stackGroupId, stack.id);
  assert.equal(stack.stackTrust, 50);
  E.setUnitOrder(state, stack.id, "chase");
  assert.equal(state.units[0].stackOrders, "chase");
});

test("splitting preserves the original stack identity, Trust, orders, and goal", () => {
  const { state, stack } = stateWithStack();
  E.setUnitOrder(state, stack.id, "chase");
  stack.stackGoal = { type: "defend", targetId: "throne" };
  E.adjustRelationship(state, stack.id, "player", { trust: -32 });
  const detached = E.splitUnitStack(state, stack.id, 1);
  const child = state.units.find(unit => unit.id === detached.id);
  assert.equal(child.stackRootId, stack.id);
  assert.equal(child.stackGroupId, stack.id);
  assert.equal(child.stackTrust, 18);
  assert.equal(child.stackOrders, "chase");
  assert.deepEqual(child.stackGoal, { type: "defend", targetId: "throne" });
  assert.equal(stack.stackTrust, 18);
});

test("changing stack orders updates every detached fragment as one command group", () => {
  const { state, stack } = stateWithStack();
  const detached = E.splitUnitStack(state, stack.id, 1);
  E.setUnitOrder(state, detached.id, "ambush");
  const members = state.units.filter(unit => unit.stackGroupId === stack.id);
  assert.equal(members.length, 2);
  assert.ok(members.every(unit => unit.orders === "ambush" && unit.stackOrders === "ambush"));
});

test("relationship Trust changes propagate to the whole monster stack group", () => {
  const { state, stack } = stateWithStack();
  const detached = E.splitUnitStack(state, stack.id, 1);
  E.adjustRelationship(state, detached.id, "player", { trust: -15 });
  assert.ok(state.units.filter(unit => unit.stackGroupId === stack.id).every(unit => unit.stackTrust === 35));
  assert.ok(state.units.filter(unit => unit.stackGroupId === stack.id).every(unit => E.getRelationship(state, unit.id, "player").trust === 35));
});

test("individually summoned monsters spawn on the selected tile", () => {
  const { stack } = stateWithStack();
  assert.deepEqual(stack.position, { x: 1, y: 1 });
});

test("legacy saves receive stable stack identity and shared command defaults", () => {
  const { state, stack } = stateWithStack();
  delete stack.stackRootId;
  delete stack.stackGroupId;
  delete stack.stackTrust;
  delete stack.stackOrders;
  const loaded = E.load(state);
  const migrated = loaded.units.find(unit => unit.id === stack.id);
  assert.equal(migrated.stackRootId, migrated.id);
  assert.equal(migrated.stackGroupId, migrated.id);
  assert.equal(migrated.stackTrust, 50);
  assert.equal(migrated.stackOrders, "guard");
});

test("surviving split fragments rejoin the original stack after combat when capacity allows", () => {
  const { state, stack } = stateWithStack();
  E.startCombat(state, "Stack regroup test", { partySize: 2 });
  const detached = E.splitUnitStack(state, stack.id, 1);
  const child = state.units.find(unit => unit.id === detached.id);
  state.combat.enemies.forEach(enemy => { enemy.status = "defeated"; enemy.hp = 0; });
  E.endBattle(state);
  assert.equal(child.status, "combined");
  assert.equal(stack.count, 4);
  assert.equal(stack.stackTrust, child.stackTrust);
  assert.equal(stack.stackOrders, child.stackOrders);
});

test("new unassigned vassals spawn in the Throne Room rather than with monsters", () => {
  const state = E.createInitialState({ id: "test-start", country: "Test", lat: 0, lng: 0 });
  state.player.level = 3;
  state.player.race = "dwarf";
  state.player.raceChosen = true;
  const vassal = E.createVassal(state, { name: "Test Vassal", race: "human", method: "recruitment", level: 1, rank: "E" });
  const proxy = state.units.find(unit => unit.vassalId === vassal.id);
  const throne = state.dungeon.rooms.find(room => room.template === "throne_room");
  assert.deepEqual(proxy.position, { x: throne.x, y: throne.y });
  assert.equal(proxy.battlePoints, E.battlePointsForSize(proxy.size));
  assert.equal(vassal.deployment.mode, "throne");
});

test("size-based Battle Points follow the creature size scale", () => {
  assert.equal(E.battlePointsForSize(0.1), 8);
  assert.equal(E.battlePointsForSize(0.2), 8);
  assert.equal(E.battlePointsForSize(0.3), 7);
  assert.equal(E.battlePointsForSize(0.5), 6);
  assert.equal(E.battlePointsForSize(0.7), 5);
  assert.equal(E.battlePointsForSize(1), 4);
  assert.equal(E.battlePointsForSize(2.5), 3);
  assert.equal(E.battlePointsForSize(5), 3);
  assert.equal(E.battlePointsForSize(6), 2);
  assert.equal(E.battlePointsForSize(10), 2);
});

test("Spy order detaches one scout from its stack and enters non-attacking Recon stealth", () => {
  const { state, stack } = stateWithStack();
  const originalCount = stack.count;
  const spy = E.setUnitOrder(state, stack.id, "spy");
  const scout = state.units.find(unit => unit.id === spy.id);
  const parent = state.units.find(unit => unit.id === stack.id);
  assert.ok(scout, "the detached scout remains in the unit list");
  assert.equal(scout.count, 1);
  assert.equal(parent.count, originalCount - 1);
  assert.equal(scout.stackGroupId, scout.id);
  assert.notEqual(scout.stackGroupId, parent.stackGroupId);
  assert.equal(scout.orders, "spy");
  assert.equal(scout.stealthSource, "recon");
  assert.equal(scout.cannotAttackUntilStanceEnds, true);
  assert.equal(scout.spyMission.homeStackId, parent.id);
  assert.notEqual(parent.orders, "spy");
});

test("combat summoning spends BP, not the world AP pool", () => {
  const state = E.createInitialState({ id: "test-start", country: "Test", lat: 0, lng: 0 });
  state.player.ap = 0;
  E.startCombat(state, "BP summon test", { partySize: 2 });
  state.combat.bp = 5;
  const beforeBP = state.combat.bp;
  E.combatSummon(state, "slime", 1, { x: 1, y: 1 });
  assert.equal(state.player.ap, 0);
  assert.equal(state.combat.bp, beforeBP - 5);
});



test("monster stacks automatically invest in their strongest non-maxed combat attribute", () => {
  const stack = {
    rank: "C",
    sp: 1,
    statRanks: { Magic: "C", Mana: "D", Body: "B", Power: "A", Knowledge: "E" },
    statInvestment: {},
    statProgress: {}
  };

  const result = E.autoInvestCharacterSP(stack, 1, { stack: true });
  assert.equal(result.spent, 1);
  assert.deepEqual(result.invested.map(item => item.stat), ["Power"]);
  assert.equal(stack.statProgress.Power, 1);
  assert.equal(stack.statProgress.Body, 0);
});

test("monster stacks skip their strongest attribute at S and invest in the next strongest", () => {
  const stack = {
    rank: "S",
    sp: 1,
    statRanks: { Magic: "C", Mana: "D", Body: "A", Power: "S", Knowledge: "B" },
    statInvestment: {},
    statProgress: {}
  };

  const result = E.autoInvestCharacterSP(stack, 1, { stack: true });
  assert.equal(result.spent, 1);
  assert.deepEqual(result.invested.map(item => item.stat), ["Body"]);
  assert.equal(stack.statProgress.Power, 0, "an S-rank stat must not receive more SP");
  assert.equal(stack.statProgress.Body, 1);
});

test("a stack moves to its next strongest stat immediately after its strongest stat reaches S", () => {
  const stack = {
    rank: "A",
    sp: 2,
    statRanks: { Magic: "C", Mana: "D", Body: "A", Power: "A", Knowledge: "B" },
    statInvestment: { Power: 99 },
    statProgress: { Power: 99 }
  };

  const result = E.autoInvestCharacterSP(stack, 2, { stack: true });
  assert.equal(result.spent, 2);
  assert.deepEqual(result.invested.map(item => item.stat), ["Power", "Body"]);
  assert.equal(stack.statRanks.Power, "S");
  assert.equal(stack.statProgress.Body, 1);
});

test("a monster stack with every attribute at S keeps unspent SP instead of wasting it", () => {
  const stack = {
    rank: "S",
    sp: 1,
    statRanks: { Magic: "S", Mana: "S", Body: "S", Power: "S", Knowledge: "S" },
    statInvestment: {},
    statProgress: {}
  };

  const result = E.autoInvestCharacterSP(stack, 1, { stack: true });
  assert.equal(result.spent, 0);
  assert.equal(result.remainingSP, 1);
  assert.equal(stack.sp, 1);
});
