const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
require("../items.js");
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function combatState() {
  const state = E.createInitialState({ lat: 34.5794, lng: -118.1165 });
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
  assert.equal(state.prisoners[0].capturedInEngagementId, state.combat.partyState.engagementId);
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
  assert.ok(state.prisoners.some(p => p.capturedFromId === captive.id));
  assert.ok(rescuer.turnBP >= 0);
});
