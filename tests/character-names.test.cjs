const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const origins = ["Japanese", "Korean", "Old English", "Old German", "Italian", "Roman / Latin", "Old Greek", "Russian"];
const nameData = Object.fromEntries(origins.map((origin, index) => [origin, {
  firstNames: ["Given" + index],
  lastNames: ["Family" + index]
}]));
const context = { window: { GameCharacterNameData: nameData }, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

test("invaders receive generated names and an independently randomized name origin", () => {
  const state = E.createInitialState({ id: "name-test", country: "Unassigned", lat: 0, lng: 0 });
  E.startCombat(state, "Name generation test", { partySize: 8 });
  assert.equal(state.combat.enemies.length, 8);
  for (const enemy of state.combat.enemies) {
    assert.ok(origins.includes(enemy.origin));
    assert.equal(enemy.countryOfOrigin, null);
    assert.ok(enemy.firstName && enemy.lastName);
    const expected = ["Japanese", "Korean"].includes(enemy.origin)
      ? enemy.lastName + " " + enemy.firstName
      : enemy.firstName + " " + enemy.lastName;
    assert.equal(enemy.name, expected);
    assert.notEqual(enemy.name, "Human Tank");
  }
});

test("new vassals are assigned generated Japanese names while country remains unset", () => {
  const state = E.createInitialState({ id: "vassal-name-test", country: "Unassigned", lat: 0, lng: 0 });
  state.player.level = 3;
  const vassal = E.createVassal(state, { name: "Candidate Name", race: "Human", method: "loyalty" });
  assert.equal(vassal.origin, "Japanese");
  assert.equal(vassal.countryOfOrigin, null);
  assert.equal(vassal.name, "Family0 Given0");
  assert.equal(vassal.firstName, "Given0");
  assert.equal(vassal.lastName, "Family0");
  const linkedUnit = state.units.find(unit => unit.vassalId === vassal.id);
  assert.equal(linkedUnit.origin, "Japanese");
  assert.equal(linkedUnit.countryOfOrigin, null);
});

test("Japanese and Korean generated names put given name before family name",()=>{
 for(const origin of ["Japanese","Korean"]){
  const generated=E.generateCharacterName(origin);
  assert.ok(generated.firstName);assert.ok(generated.lastName);
  assert.equal(generated.name,generated.firstName+" "+generated.lastName);
 }
});
