const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

test("playstyle preferences default to neutral and clamp to the 0-100 scale", () => {
  const style = E.normalizePlaystyle({ formation: { frontline: 140, backline: -10 } });
  assert.equal(style.formation.frontline, 100);
  assert.equal(style.formation.backline, 0);
  assert.equal(style.formation.midline, 50);
  assert.deepEqual(Object.keys(style.skill_preferences), []);
});

test("raid leader doctrine combines leader temperament with party composition", () => {
  const leader = {
    id: "leader", status: "active", hp: 100, className: "Tactician",
    playstyle: { party_leadership: { aggressiveness: 90, caution: 20, tactical_intelligence: 95, ambush_preference: 80 } }
  };
  const members = [
    { id: "front", status: "active", className: "Guard", playstyle: { formation: { frontline: 100 } } },
    { id: "range", status: "active", className: "Archer", playstyle: { formation: { backline: 100 } } }
  ];
  const doctrine = E.raidPartyDoctrine(leader, "dungeon_clear", members);
  assert.equal(doctrine.activeLeader, true);
  assert.equal(doctrine.aggressiveness, 90);
  assert.equal(doctrine.caution, 20);
  assert.ok(["frontline", "backline", "midline", "flanker", "backstab"].includes(doctrine.formation));
});

test("raid obedience uses directional Trust and Bond and allows preference conflict to reduce compliance", () => {
  const s = E.createInitialState({ id: "playstyle-obedience", country: "Test", lat: 0, lng: 0 });
  const member = { id: "member", status: "active", playstyle: { formation: { backstab: 100 } } };
  const leader = { id: "leader", status: "active" };
  s.units.push(member);
  s.vassals.push(leader);
  E.adjustRelationship(s, "member", "leader", { trust: 10, bond: 0 });
  const lowTrust = E.raidOrderFollowChance(s, member, leader, { behavior: "backstab", preferenceValue: 0 });
  E.adjustRelationship(s, "member", "leader", { trust: 80, bond: 80 });
  const highTrust = E.raidOrderFollowChance(s, member, leader, { behavior: "backstab", preferenceValue: 0 });
  assert.ok(highTrust > lowTrust);
  assert.ok(lowTrust < 0.5, "strong personal preference conflict can cause disobedience");
});

test("raid party engagement is group-wide once any active non-retreating member can engage", () => {
  const members = [
    { id: "scout", status: "active" },
    { id: "fighter", status: "active" },
    { id: "retreating", status: "active", retreating: true },
    { id: "downed", status: "downed" }
  ];
  const check = E.raidPartyEngagementCheck(members, member => member.id === "scout");
  assert.equal(check.engaged, true);
  assert.deepEqual(Array.from(check.engagedMemberIds), ["scout"]);
  assert.deepEqual(Array.from(check.engagedIds), ["scout", "fighter"]);
});
