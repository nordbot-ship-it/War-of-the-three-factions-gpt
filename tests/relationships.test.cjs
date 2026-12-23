const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function makeState() {
  const s = E.createInitialState({ id: "relationship-test", country: "Test", lat: 0, lng: 0 });
  s.player.level = 3;
  E.summonUnit(s, "slime", 1, { x: 2, y: 2 });
  const ally = s.units[0];
  const vassal = E.createVassal(s, { name: "Test Vassal", race: "Demon", method: "oath" });
  return { s, ally, vassal };
}

test("new allied monsters and vassals receive directional Trust and Bond values", () => {
  const { s, ally, vassal } = makeState();
  assert.deepEqual({ ...E.getRelationship(s, ally.id, "player") }, { trust: 50, bond: 10 });
  assert.deepEqual({ ...E.getRelationship(s, vassal.id, "player") }, { trust: 60, bond: 15 });
  assert.equal(E.getRelationship(s, "player", vassal.id).trust, 50);
});

test("Trust and Bond tiers use the requested names and order", () => {
  const { s } = makeState();
  assert.equal(E.relationshipTier(5, "trust"), "Hostile");
  assert.equal(E.relationshipTier(15, "trust"), "Disobedient");
  assert.equal(E.relationshipTier(30, "trust"), "Unreliable");
  assert.equal(E.relationshipTier(47, "trust"), "Neutral");
  assert.equal(E.relationshipTier(60, "trust"), "Reliable");
  assert.equal(E.relationshipTier(75, "trust"), "Loyal");
  assert.equal(E.relationshipTier(90, "trust"), "Devoted");
  assert.equal(E.relationshipTier(10, "bond"), "Acquaintance");
  assert.equal(E.relationshipTier(90, "bond"), "Soul Bound");
});

test("rally, revival, rescue, and shared-raid events change relationships", () => {
  const { s, ally, vassal } = makeState();
  E.recordCharacterRallied(s, ally.id);
  assert.equal(E.getRelationship(s, ally.id, "player").trust, 53);
  E.recordCharacterRevived(s, vassal.id, ally.id);
  assert.equal(E.getRelationship(s, ally.id, vassal.id).trust, 58);
  assert.equal(E.getRelationship(s, ally.id, vassal.id).bond, 15);
  E.recordCharacterSavedFromCapture(s, ally.id, vassal.id);
  assert.equal(E.getRelationship(s, vassal.id, ally.id).trust, 63);
  assert.equal(E.getRelationship(s, vassal.id, ally.id).bond, 19);
  E.recordSuccessfulRaid(s, [ally.id, vassal.id]);
  assert.equal(E.getRelationship(s, ally.id, vassal.id).trust, 61);
  assert.equal(E.getRelationship(s, vassal.id, ally.id).trust, 66);
  assert.equal(E.getRelationship(s, ally.id, vassal.id).bond, 17);
  assert.equal(E.getRelationship(s, vassal.id, ally.id).bond, 21);
});

test("bond passively increases Trust and survives save/load", () => {
  const { s, ally } = makeState();
  E.adjustRelationship(s, ally.id, "player", { bond: 80 });
  const before = E.getRelationship(s, ally.id, "player").trust;
  E.endTurn(s);
  assert.ok(E.getRelationship(s, ally.id, "player").trust > before);
  const loaded = E.load(E.save(s));
  assert.deepEqual({ ...E.getRelationship(loaded, ally.id, "player") }, { ...E.getRelationship(s, ally.id, "player") });
});


test("Soul Bound party relationships cap the experience bonus at 20 percent", () => {
  const { s, ally, vassal } = makeState();
  E.adjustRelationship(s, ally.id, vassal.id, { bond: 100 });
  const reward = E.bondAdjustedExperience(s, ally.id, 100, [vassal.id]);
  assert.equal(reward.multiplier, 1.2);
  assert.equal(reward.awardedXP, 120);
});
