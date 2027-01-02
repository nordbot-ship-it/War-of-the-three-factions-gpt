const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const devHtml = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
const indexHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

global.window = {};
require("../items.js");
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;

function createBattle() {
  const state = E.createInitialState({
    id: "combat-turn-regression",
    country: "Combat Turn Test",
    countryId: "combat-turn-test",
    lat: 0,
    lng: 0
  });
  state.dungeon.conditions = [{ id: "test-invader-limit", key: "invader_limit_12" }];
  E.startCombat(state, "Combat Turn Regression", { partySize: 2 });
  assert.equal(state.combat?.active, true);
  assert.equal(state.combat.enemies.length, 2);
  return state;
}

test("Next Battle Turn advances tactical combat without a ReferenceError", () => {
  const state = createBattle();
  const previousBattleTurn = state.combat.turn;
  assert.doesNotThrow(() => E.nextBattleTurn(state));
  assert.equal(state.combat.turn, previousBattleTurn + 1);
});

test("End Turn resolves the active battle and advances the global turn", () => {
  const state = createBattle();
  const previousGlobalTurn = state.meta.turn;
  const result = E.endTurn(state);
  assert.equal(result.turn, previousGlobalTurn + 1);
  assert.equal(state.meta.turn, previousGlobalTurn + 1);
  assert.equal(result.combatTurns, 8);
});

test("the eighth tactical Battle Turn runs global-turn processing without a ReferenceError", () => {
  const state = createBattle();
  state.meta.turn = 3;
  state.meta.day = 1;
  const previousGlobalTurn = state.meta.turn;
  for (const enemy of state.combat.enemies) {
    enemy.maxHp = 1000000;
    enemy.hp = 1000000;
    enemy.damage = 0;
  }
  state.player.maxHp = Math.max(Number(state.player.maxHp) || 1, 1000000);
  state.player.hp = state.player.maxHp;
  for (let index = 0; index < 8; index++) {
    assert.doesNotThrow(() => E.nextBattleTurn(state), "tactical turn " + (index + 1));
  }
  assert.equal(state.combat.turn, 9);
  assert.equal(state.meta.turn, previousGlobalTurn + 1);
  assert.equal(state.meta.day, 2);
});

test("combat and world End Turn controls retain their single current engine paths and fresh asset caches", () => {
  assert.match(devHtml, /on\('battleNext',[\s\S]{0,250}E\.nextBattleTurn\(state\)/);
  assert.match(devHtml, /on\('endTurn',[\s\S]{0,180}E\.endTurn\(state\)/);
  assert.match(devHtml, /engine\.js\?v=dungeon-master-convergence-20270101-1/);
  assert.match(indexHtml, /dev\.html\?v=vassal-subtabs-equipment-20270101-1/);
  assert.match(indexHtml, /\$\('endTurn'\)\.onclick=\(\)=>advanceTurn\(\)/);
  assert.match(indexHtml, /type:'dungeon-world-turn'/);
  assert.match(devHtml, /type:'dungeon-world-turn-error'/);
  assert.match(devHtml, /parent\.postMessage\(/);
  assert.match(indexHtml, /data\.type==='dungeon-world-turn-error'/);
  assert.match(indexHtml, /World End Turn failed:/);
  assert.match(devHtml, /Dungeon action failed:/);
});

test("world End Turn crossing the three-turn day boundary resolves an active battle", () => {
  const state = createBattle();
  state.meta.turn = 3;
  state.meta.day = 1;
  const previousGlobalTurn = state.meta.turn;
  const result = E.endTurn(state);
  assert.equal(result.turn, previousGlobalTurn + 1);
  assert.equal(result.day, 2);
  assert.equal(state.meta.turn, 4);
  assert.equal(state.meta.day, 2);
  assert.equal(result.combatTurns, 8);
});
