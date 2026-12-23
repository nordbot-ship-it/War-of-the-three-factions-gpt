const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function scenario() {
  const s = E.createInitialState({ id: "disloyalty-test", country: "Test", lat: 0, lng: 0 });
  s.player.level = 3;
  E.summonUnit(s, "wolf", 1, { x: 2, y: 2 });
  const a = s.units[0];
  const v = E.createVassal(s, { name: "Test Vassal", race: "Demon", method: "oath" });
  return { s, a, v };
}

test("disloyalty profiles are hidden, persisted, and support permanent rotten traits", () => {
  const { s, a } = scenario();
  const profile = E.ensureDisloyaltyProfile(a);
  assert.equal(typeof profile.rotten, "boolean");
  assert.ok(profile.permanent.betrayal >= 0 && profile.permanent.betrayal <= 1);
  assert.ok(Array.isArray(profile.secrets));
  const loaded = E.load(E.save(s));
  assert.deepEqual({ ...loaded.units[0].disloyalty }, { ...a.disloyalty });
});

test("low Trust and Bond increase dynamic disloyalty propensity", () => {
  const { s, a, v } = scenario();
  a.disloyalty = { rotten: false, permanent: { betrayal: 0, abandonment: 0, deception: 0 }, secrets: [] };
  E.adjustRelationship(s, a.id, v.id, { trust: -50, bond: -20 });
  const low = E.disloyaltyChance(s, a.id, v.id, "betrayal");
  E.adjustRelationship(s, a.id, v.id, { trust: 50, bond: 20 });
  const high = E.disloyaltyChance(s, a.id, v.id, "betrayal");
  assert.ok(low > high);
});

test("betrayal, abandonment, and broken promises damage the victim's trust in the actor", () => {
  const { s, a, v } = scenario();
  E.recordBetrayal(s, a.id, v.id);
  assert.equal(E.getRelationship(s, v.id, a.id).trust, 32);
  assert.equal(E.getRelationship(s, v.id, a.id).bond, 12);
  E.recordAbandonment(s, a.id, [v.id]);
  assert.equal(E.getRelationship(s, v.id, a.id).trust, 20);
  E.recordBrokenPromise(s, a.id, [v.id], "false_detection");
  assert.equal(E.getRelationship(s, v.id, a.id).trust, 10);
  assert.equal(a.disloyalty.betrayals, 1);
  assert.equal(a.disloyalty.abandonments, 1);
  assert.equal(a.disloyalty.brokenPromises, 1);
  assert.equal(a.disloyalty.secrets.length, 3);
});

test("loot theft is recorded as a broken promise and increases Demon Lord offer acceptance", () => {
  const { s, a, v } = scenario();
  a.disloyalty = { rotten: false, permanent: { betrayal: 0, abandonment: 0, deception: 0 }, secrets: [], brokenPromises: 0, betrayals: 0, abandonments: 0, stolenLoot: 0 };
  const before = E.demonLordOfferAcceptanceChance(s, a.id, 20);
  E.recordLootTheft(s, a.id, [v.id], 3);
  const after = E.demonLordOfferAcceptanceChance(s, a.id, 20);
  assert.equal(a.disloyalty.stolenLoot, 3);
  assert.ok(after > before);
});
