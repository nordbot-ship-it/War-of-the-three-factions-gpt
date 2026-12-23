const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

function createEngineContext(storage = new Map()) {
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, String(value)); }
  };
  const context = { window: {}, localStorage, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
  return context;
}

test("central catalogue exposes stable equipment, materials, and recipes", () => {
  const E = createEngineContext().window.GameEngine;
  const weapon = E.getCatalogItem("c-blacksteel-long-sword");
  assert.equal(weapon.kind, "weapon");
  assert.equal(weapon.material, "Blacksteel");
  assert.equal(weapon.weaponType, "Long Sword");
  assert.ok(weapon.rating > 0);
  assert.equal(E.getCatalogItem("c-blacksteel-helmet").slot, "Helmet");
  assert.equal(E.getCatalogItem("c-blacksteel-armor-set").kind, "armor-set");
  assert.equal(E.getCatalogItem("f-bronze-staff").kind, "staff");
  assert.ok(E.listCatalogItems({ rank: "C" }).length > 0);
  assert.equal(E.catalogs.recipes.bandage.name, "Bandage");
});

test("catalogue item IDs can be equipped through the current engine", () => {
  const E = createEngineContext().window.GameEngine;
  const unit = { equipment: {} };
  const equipped = E.equipGear(unit, "weapon", "c-blacksteel-long-sword");
  assert.equal(equipped.name, "Blacksteel Long Sword");
  assert.equal(unit.equipment.weapon.kind, "weapon");
  assert.throws(() => E.equipGear(unit, "weapon", "missing-catalogue-item"), /Unknown catalogue item/);
});

test("runtime-created catalogue items persist in browser local storage", () => {
  const storage = new Map();
  const first = createEngineContext(storage).window.GameEngine;
  first.registerCatalogItem({
    id: "runtime-test-spear",
    name: "Runtime Test Spear",
    kind: "weapon",
    rank: "C",
    material: "Test Alloy",
    weaponType: "Spear",
    rating: 7000,
    apCost: 120
  });
  const reloaded = createEngineContext(storage).window.GameEngine;
  assert.equal(reloaded.getCatalogItem("runtime-test-spear").name, "Runtime Test Spear");
});
