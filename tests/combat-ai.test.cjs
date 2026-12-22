const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function makeScenario() {
  const s = E.createInitialState({ id: "test-territory", country: "Test", lat: 0, lng: 0 });
  s.units.push({
    id: "test-slime", unitKey: "slime", name: "Test Slime", status: "active",
    floorId: "floor-1", position: { x: 4, y: 0 }, count: 1,
    hp: 1000000, maxHp: 1000000, size: 0.3, totalSize: 0.3,
    maxStack: 16, poise: 3, damage: 0, role: "support", actionPoints: 8,
    orders: "guard", facing: "N"
  });
  E.startCombat(s, "Support regroup regression test");
  return s;
}

test("trace generated healer/support movement across combat turns", () => {
  const s = makeScenario();
  const members = () => s.combat.enemies
    .filter(e => ["healer", "support"].includes(e.role))
    .map(e => ({ name: e.name, role: e.role, color: e.color, id: e.id,
      pos: { ...e.position }, behavior: e.behaviors.join("+"), status: e.status }));
  console.log("INITIAL", JSON.stringify({ mode: s.combat.partyState.mode, members: members() }));
  let home = {};
  for (let i = 0; i < 8 && s.combat.active; i++) {
    E.nextBattleTurn(s);
    if (i === 0) home = JSON.parse(JSON.stringify(s.combat.partyState.combatFormation || {}));
    if (i === 2) {
      // Simulate the encountered monster leaving the party's sight.
      s.units[0].status = "defeated";
      s.units[0].hp = 0;
    }
    console.log("TURN", s.combat.turn, JSON.stringify({
      mode: s.combat.partyState.mode,
      target: s.combat.partyState.target,
      members: members().map(m => ({ ...m, home: home[m.id]?.position || null })),
      logs: s.combat.log.slice(0, 8)
    }));
  }
  assert.equal(s.combat.enemies.length, 12);
  assert.equal(s.combat.partyState.mode, "explore", "party should resume exploration after target disappears");
  for (const member of s.combat.enemies.filter(e => e.status === "active")) {
    const original = home[member.id]?.position;
    assert.ok(original, "every active member should have a combat-entry position");
    assert.deepEqual({ x: member.position.x, y: member.position.y }, original, member.name + " should rejoin its original stack");
  }
  assert.ok(!s.combat.log.some(line => line.includes("Test Slime dealt 1 damage")), "zero-damage slime must not damage the party");
});
