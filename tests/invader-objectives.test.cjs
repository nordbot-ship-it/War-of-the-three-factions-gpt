const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function scenario(objective = "dungeon_clear", quest = null) {
  const s = E.createInitialState({ id: "objective-test", country: "Test", lat: 0, lng: 0 });
  s.dungeon.rooms.push(
    { id: "test-chest", floorId: "floor-1", x: 7, y: 1, template: "chest", name: "Test Treasure Chest", blocking: false },
    { id: "test-den", floorId: "floor-1", x: 6, y: 6, template: "monster_den", name: "Test Monster Den", blocking: false }
  );
  s.units.push({
    id: "test-mob", unitKey: "slime", name: "Test Mob", status: "active", floorId: "floor-1",
    position: { x: 6, y: 6 }, count: 1, hp: 1000000, maxHp: 1000000, size: .3, totalSize: .3,
    maxStack: 16, poise: 3, damage: 0, role: "support", actionPoints: 8, orders: "guard",
    stamina: 100, maxStamina: 100, mana: 100, maxMana: 100, wounds: [], statusEffects: []
  });
  if (objective === "dungeon_snipe") s.meta.lastVengeanceFailed = true;
  E.startCombat(s, "Objective behavior test", { objective, quest });
  return s;
}

test("all invading objectives are selectable and Dungeon Clear remains the default", () => {
  const s = E.createInitialState({ id: "default-objective", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s);
  assert.equal(s.combat.partyState.objective, "dungeon_clear");
  for (const key of ["dungeon_clear", "grinding", "vengeance", "looting", "exploration", "questing"]) {
    const scenarioState = scenario(key);
    assert.equal(scenarioState.combat.partyState.objective, key);
    assert.ok(E.catalogs.invaderObjectives[key]);
  }
});

test("party resource and party health summaries aggregate the full invading party", () => {
  const s = scenario("exploration");
  const summary = E.getInvaderPartyStatus(s);
  assert.equal(summary.resources.mana, s.combat.enemies.reduce((n, e) => n + e.mana, 0));
  assert.equal(summary.resources.stamina, s.combat.enemies.reduce((n, e) => n + e.stamina, 0));
  assert.equal(summary.health.membersRemaining, 12);
  assert.ok(summary.health.hpRemaining > 0);
  assert.ok(summary.health.hasHealer);
  assert.ok(summary.resources.totalPotions > 0);
});

test("Grinding prioritizes monster dens and executes its exploration turn", () => {
  const s = scenario("grinding");
  E.nextBattleTurn(s);
  console.log("GRIND DEBUG", JSON.stringify({ mode:s.combat.partyState.mode,target:s.combat.partyState.target,player:s.combat.playerPosition,positions:s.combat.enemies.slice(0,3).map(e=>e.position),visible:s.combat.partyState.visibleTiles?.length,log:s.combat.log.slice(0,5) }));
  assert.deepEqual({ x: s.combat.partyState.target.x, y: s.combat.partyState.target.y }, { x: 6, y: 6 });
  assert.ok(s.combat.partyState.visited.length > 0);
});

test("Vengeance actively seeks hostile monster positions", () => {
  const s = scenario("vengeance");
  E.nextBattleTurn(s);
  console.log("OBJECTIVE DEBUG", JSON.stringify({objective:s.combat.partyState.objective,mode:s.combat.partyState.mode,target:s.combat.partyState.target,player:s.combat.playerPosition,positions:s.combat.enemies.slice(0,3).map(e=>e.position),visible:s.combat.partyState.visibleTiles?.length,log:s.combat.log.slice(0,5) }));
  assert.deepEqual({ x: s.combat.partyState.target.x, y: s.combat.partyState.target.y }, { x: 6, y: 6 });
});

test("Looting prioritizes chests and forms separate looting and distraction teams", () => {
  const s = scenario("looting");
  E.nextBattleTurn(s);
  assert.deepEqual({ x: s.combat.partyState.target.x, y: s.combat.partyState.target.y }, { x: 7, y: 1 });
  assert.equal(s.combat.partyState.lootTeamIds.length, 6);
  assert.equal(s.combat.partyState.distractionTeamIds.length, 6);
});

test("Exploration records visited tiles and continues its floor sweep", () => {
  const s = scenario("exploration");
  E.nextBattleTurn(s);
  assert.ok(s.combat.partyState.visited.length > 0);
  assert.notEqual(s.combat.partyState.mode, "returned");
});

test("Questing navigates directly toward the selected quest target", () => {
  const s = scenario("questing", { targetType: "core", action: "destroy" });
  E.nextBattleTurn(s);
  assert.deepEqual(
    { x: s.combat.partyState.target.x, y: s.combat.partyState.target.y },
    { x: s.combat.coreUnit.position.x, y: s.combat.coreUnit.position.y }
  );
});

test("Dungeon Snipe is locked behind failed Vengeance and uses a small elite team", () => {
  const locked = E.createInitialState({ id: "snipe-locked", country: "Test", lat: 0, lng: 0 });
  assert.throws(() => E.startCombat(locked, "Locked snipe", { objective: "dungeon_snipe" }), /failed Vengeance/);
  const s = scenario("dungeon_snipe");
  assert.equal(s.combat.enemies.length, 4);
  assert.ok(s.combat.enemies.every(e => e.maxHp >= 19));
  E.nextBattleTurn(s);
  assert.deepEqual(
    { x: s.combat.partyState.target.x, y: s.combat.partyState.target.y },
    { x: s.combat.coreUnit.position.x, y: s.combat.coreUnit.position.y }
  );
  assert.equal(s.combat.partyState.snipeAssignments.filter(a => a.role === "core").length, 3);
});

test("Looting parties actually collect a chest when their looting team reaches it", () => {
  const s = scenario("looting");
  for (let turn = 0; turn < 16 && s.combat.active && !s.combat.partyState.lootCollected.length; turn++) {
    E.nextBattleTurn(s);
  }
  assert.ok(s.combat.partyState.lootCollected.some(item => item.roomId === "test-chest"),
    "the looting team should physically reach and collect the placed chest");
});

test("objective trap risk follows the requested relative priorities", () => {
  const expected = { exploration: .1, grinding: .35, vengeance: .35, questing: .35, dungeon_clear: .35, looting: .65, dungeon_snipe: .35 };
  for (const [key, chance] of Object.entries(expected)) {
    assert.equal(E.catalogs.invaderObjectives[key].trapChance, chance);
  }
});

test("Vengeance failure unlocks Dungeon Snipe", () => {
  const s = scenario("vengeance");
  s.combat.partyState.retreatReason = "The Vengeance party failed its raid.";
  for (const member of s.combat.enemies) member.status = "escaped";
  E.endBattle(s);
  const next = E.createInitialState({ id: "unlocked-snipe", country: "Test", lat: 0, lng: 0 });
  next.meta.lastVengeanceFailed = s.meta.lastVengeanceFailed;
  E.startCombat(next, "Unlocked snipe", { objective: "dungeon_snipe" });
  assert.equal(next.combat.enemies.length, 4);
});
