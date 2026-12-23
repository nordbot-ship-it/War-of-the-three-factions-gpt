const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function makeBattle() {
  const s = E.createInitialState({ id: "dialogue-test", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s, "Dialogue validation test");
  return s;
}
function addAlly(s, id = "test-ally", role = "melee") {
  const p = { ...s.combat.playerPosition };
  const ally = {
    id, name: "Test Ally", unitKey: "rat", role, rank: "A", status: "active",
    floorId: s.combat.floorId, position: p, guardPosition: p, count: 1,
    hp: 20, maxHp: 20, stamina: 20, maxStamina: 20, mana: 20, maxMana: 20,
    orders: "guard", actionPoints: 4, equipment: {}
  };
  s.units.push(ally);
  return ally;
}

test("enemy flee proposal is applied only to an audible enemy", () => {
  const s = makeBattle(), target = s.combat.enemies[0];
  const result = E.resolveDialogueProposal(s, { type: "enemy_flee", targetIds: [target.id], args: {} }, { allies: [], enemies: [target.id] });
  assert.equal(result.applied, true);
  assert.equal(target.retreating, true);
  assert.throws(() => E.resolveDialogueProposal(s, { type: "enemy_flee", targetIds: [target.id], args: {} }, { allies: [], enemies: [] }), /could not hear/);
});

test("enemy surrender disarms, captures, and records a prisoner", () => {
  const s = makeBattle(), target = s.combat.enemies[0];
  target.equipment = { weapon: { name: "Test Sword" }, armor: { name: "Test Armor" } };
  const result = E.resolveDialogueProposal(s, { type: "enemy_surrender", targetIds: [target.id], args: {} }, { allies: [], enemies: [target.id] });
  assert.equal(result.applied, true);
  assert.equal(target.status, "captured");
  assert.equal(Object.keys(target.equipment).length, 0);
  assert.equal(s.prisoners.length, 1);
  assert.equal(s.prisoners[0].surrendered, true);
});

test("ally rally, inspire, hold-fire, and retreat orders apply only to audible allied units", () => {
  const s = makeBattle(), ally = addAlly(s);
  const heard = { allies: [ally.id], enemies: [] };
  E.resolveDialogueProposal(s, { type: "ally_rally", targetIds: [ally.id], args: {} }, heard);
  assert.ok(ally.statusEffects.some(x => x.key === "rallied"));
  E.resolveDialogueProposal(s, { type: "ally_inspire", targetIds: [ally.id], args: {} }, heard);
  assert.ok(ally.statusEffects.some(x => x.key === "inspired"));
  E.resolveDialogueProposal(s, { type: "ally_hold_fire", targetIds: [ally.id], args: {} }, heard);
  assert.equal(ally.holdFire, true);
  E.resolveDialogueProposal(s, { type: "ally_retreat", targetIds: [ally.id], args: {} }, heard);
  assert.equal(ally.retreating, true);
});

test("dialogue validation rejects wrong-side, unknown, and mismatched targets", () => {
  const s = makeBattle(), enemy = s.combat.enemies[0], ally = addAlly(s);
  assert.throws(() => E.resolveDialogueProposal(s, { type: "enemy_fear", targetIds: [ally.id], args: {} }, { allies: [ally.id], enemies: [] }), /correct side/);
  assert.throws(() => E.resolveDialogueProposal(s, { type: "execute_everything", targetIds: [enemy.id], args: {} }, { allies: [], enemies: [enemy.id] }), /not an approved/);
  assert.throws(() => E.resolveDialogueProposal(s, { type: "ally_move", targetIds: [ally.id], args: { order: "attack_all" } }, { allies: [ally.id], enemies: [] }), /only use chase, guard, or wait/);
});

test("dialogue validation rejects proposals for a target that cannot hear the message", () => {
  const s = makeBattle(), target = s.combat.enemies[0];
  assert.throws(() => E.resolveDialogueProposal(s, { type: "enemy_taunt", targetIds: [target.id], args: {} }, { allies: [], enemies: [] }), /could not hear/);
});

test("ally movement requires a valid destination and stores the destination order", () => {
  const s = makeBattle(), ally = addAlly(s);
  const destination = { x: Math.min(s.combat.mapWidth - 1, ally.position.x + 1), y: ally.position.y };
  const result = E.resolveDialogueProposal(s, { type: "ally_move", targetIds: [ally.id], args: { order: "guard", destination } }, { allies: [ally.id], enemies: [] });
  assert.equal(result.applied, true);
  assert.equal(ally.moveGoal.x, destination.x);
  assert.equal(ally.moveGoal.y, destination.y);
  assert.throws(() => E.resolveDialogueProposal(s, { type: "ally_move", targetIds: [ally.id], args: { order: "guard", destination: { x: -1, y: 0 } } }, { allies: [ally.id], enemies: [] }), /valid destination tile/);
});

test("accepted trade, vassalage, and duel proposals are queued, not falsely executed", () => {
  const s = makeBattle(), target = s.combat.enemies[0];
  const result = E.resolveDialogueProposal(s, { type: "enemy_duel", targetIds: [target.id], args: { accepted: true, terms: "single combat" } }, { allies: [], enemies: [target.id] });
  assert.equal(result.pending, true);
  assert.equal(result.applied, false);
  assert.equal(s.combat.dialogueNegotiations.length, 1);
  assert.equal(s.combat.dialogueNegotiations[0].status, "accepted_pending_resolution");
  assert.throws(() => E.resolveDialogueProposal(s, { type: "enemy_trade", targetIds: [target.id], args: { accepted: false } }, { allies: [], enemies: [target.id] }), /has not accepted/);
});
