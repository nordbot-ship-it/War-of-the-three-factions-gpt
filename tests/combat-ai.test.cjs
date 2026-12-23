const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../skill-system.js"), "utf8"), context);
const testClasses=["Tank","Physical Fighter","Ranged Fighter","Mage","Healer","Support"].map(name=>({name,className:name,rank:"F"}));
context.window.GameClassCatalog={classes:testClasses};
context.window.GameSkillCatalogue=context.window.GameSkillSystem.build(testClasses);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function makeScenario() {
  const s = E.createInitialState({ id: "test-territory", country: "Test", lat: 0, lng: 0 });
  s.units.push({
    id: "test-slime", unitKey: "slime", name: "Test Slime", status: "active",
    floorId: "floor-1", position: { x: 4, y: 0 }, count: 1,
    hp: 1000000, maxHp: 1000000, size: 0.3, totalSize: 0.3,
    maxStack: 16, poise: 3, damage: 0, role: "support",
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

test("allied units use one shared BP pool for movement and combat", () => {
  const legacy = makeScenario();
  const legacyAlly = legacy.units.find(unit => unit.id === "test-slime");
  legacyAlly.actionPoints = 8;
  legacyAlly.turnAP = 3;
  const s = E.load(E.save(legacy));
  E.nextBattleTurn(s);
  const ally = s.units.find(unit => unit.id === "test-slime");
  assert.ok(ally.turnBPMax > 0, "allied units should receive a BP budget at the start of their turn");
  assert.ok(ally.turnBP >= 0 && ally.turnBP <= ally.turnBPMax, "allied BP should remain within its turn budget");
  assert.equal(ally.turnAP, undefined, "allied units should not receive a separate AP combat pool");
  assert.equal(ally.actionPoints, undefined, "legacy allied AP budgets should be removed when loading a save");
  const target=s.combat.enemies[0];
  target.position={x:5,y:5};
  ally.position={x:5,y:6};
  ally.guardPosition={...ally.position};
  E.nextBattleTurn(s);
  assert.ok(ally.turnBP < ally.turnBPMax, "an allied basic attack should spend from the same BP pool used for movement");
  assert.equal(ally.turnAP, undefined, "allied combat must not recreate a separate AP pool");
});

test("tactical shields absorb damage before HP and wounds", () => {
  const target = {
    id: "shield-test", name: "Shielded Ally", status: "active", hp: 100, maxHp: 100,
    skillShield: 40, stamina: 100, maxStamina: 100, wounds: [], equipment: {}
  };
  const battle = { log: [], enemies: [], relationships: {} };
  E.resolveHumanDamage(battle, target, 30, "blunt", "melee", 100);
  assert.equal(target.skillShield, 10, "the shield pool should be reduced by the absorbed damage");
  assert.equal(target.hp, 100, "a shield should fully absorb damage before HP and wounds are affected");
  assert.ok(battle.log.some(line => line.includes("absorbed 30 damage")), "shield absorption should be visible in combat logs");
});

test("default invading test party starts at level 20 with two active skills and one passive", () => {
  const s = E.createInitialState({ id: "level-20-invaders", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s, "Level 20 invader test");
  assert.equal(s.combat.enemies.length, 100);
  for (const member of s.combat.enemies) {
    assert.equal(member.level, 20, member.name + " should start at level 20");
    assert.equal(member.classProgression.characterLevel, 20);
    assert.equal(member.classProgression.unlockedSkills.length, 2, member.name + " should have two active skills");
    assert.equal(member.classProgression.unlockedPassives.length, 1, member.name + " should have one passive");
  }
});

test("invading party uses unlocked class skills during combat", () => {
  const s = E.createInitialState({ id: "invader-skill-use", country: "Test", lat: 0, lng: 0 });
  s.units.push({
    id: "skill-target", unitKey: "slime", name: "Skill Target", status: "active",
    floorId: "floor-1", position: { x: 4, y: 0 }, count: 1,
    hp: 1000000, maxHp: 1000000, size: 0.3, totalSize: 0.3,
    maxStack: 16, poise: 3, damage: 0, role: "support", orders: "guard", facing: "N"
  });
  E.startCombat(s, "Invader skill use regression test");
  const invader = s.combat.enemies[0];
  const roster = Object.values(context.window.GameSkillCatalogue.classes).find(item => item.category === "Physical Fighter");
  invader.role = "melee";
  invader.position = { x: 4, y: 1 };
  invader.range = 1;
  invader.behaviors = ["frontline", "balanced", "offensive"];
  invader.classProgression = {
    currentClassId: roster.classId, currentClassLevel: 20, characterLevel: 20,
    previousClasses: [], classUnlocks: [{ classId: roster.classId, level: 1 }],
    unlockedSkills: roster.active.slice(0, 2).map(skill => skill.id),
    unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
  };
  const before = s.units[0].hp;
  E.nextBattleTurn(s);
  assert.ok(s.combat.log.some(line => line.includes(" used ") && roster.active.slice(0, 2).some(skill => line.includes(skill.name))),
    "an invading member should execute an unlocked class skill instead of only using basic attacks");
  assert.ok(s.units[0].hp < before, "an offensive skill should resolve damage against a visible hostile");
  assert.equal(invader.actionPoints, undefined, "invading humans should not retain an AP combat budget");
  assert.equal(invader.turnAP, undefined, "invading humans should not receive a separate AP turn pool");
  assert.equal(invader.battlePoints, undefined, "invading humans should not have a separate fixed combat-action budget");
  assert.ok(invader.turnBPMax > 0 && Number.isFinite(invader.turnBP) && invader.turnBP >= 0 && invader.turnBP <= invader.turnBPMax,
    "invading skills, attacks, and movement should spend from the same speed-based BP pool");
  assert.ok(s.combat.log.some(line => line.includes("BP.")), "invading skill and combat logs should report BP costs");
  assert.ok(!s.combat.log.some(line => line.includes(" AP.")), "invading human actions should not report AP costs");
});

test("invading party is organized into four-member stacks before combat appears", () => {
  const s = E.createInitialState({ id: "organization-test", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s, "Pre-combat organization test");
  const groups = new Map();
  for (const member of s.combat.enemies) {
    const key = member.stackIndex;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(member);
  }
  const stacks = [...groups.values()];
  assert.equal(stacks.length, 3);
  for (const [index, stack] of stacks.entries()) {
    assert.equal(stack.length, 4, "stack " + index + " should contain four members");
    assert.equal(stack.filter(u => u.stackPosition === "frontline").length, 2,
      "stack " + index + " should fill both frontline positions");
    assert.equal(stack.filter(u => u.stackPosition === "backline").length, 2,
      "stack " + index + " should fill both backline positions");
    assert.ok(stack.some(u => ["tank", "melee"].includes(u.role)),
      "stack " + index + " must contain at least one actual frontline unit");
  }
});

test("only the final invading stack may be partial when party limit is not divisible by four", () => {
  const s = E.createInitialState({ id: "partial-organization-test", country: "Test", lat: 0, lng: 0 });
  s.meta.humanPartyLimit = 10;
  E.startCombat(s, "Partial stack organization test");
  const groups = new Map();
  for (const member of s.combat.enemies) {
    const key = member.stackIndex;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(member);
  }
  const sizes = [...groups.values()].map(group => group.length);
  assert.deepEqual(sizes, [4, 4, 2]);
  for (const group of groups.values()) {
    assert.ok(group.some(u => ["tank", "melee"].includes(u.role)),
      "every stack, including the partial final stack, needs a frontline");
  }
});

test("combat attributes scale with body SP, rank, and creature size", () => {
  const human = { race: "Human", size: 1, rank: "E", bodyStatRank: "E" };
  const baseline = E.combatAttributes(human);
  assert.equal(baseline.speed, 10);
  assert.equal(baseline.evasion, 10);
  const trained = E.combatAttributes({ ...human, bodySPLevel: 10 });
  assert.ok(trained.speed > baseline.speed);
  assert.ok(trained.evasion > baseline.evasion);
  const smaller = E.combatAttributes({ race: "Rat", size: 0.2, rank: "E", bodyStatRank: "E" });
  assert.ok(smaller.evasion > E.combatAttributes({ race: "Rat", size: 1, rank: "E", bodyStatRank: "E" }).evasion);
  const higherRank = E.combatAttributes({ ...human, bodyStatRank: "D", rank: "D" });
  assert.ok(higherRank.speed > baseline.speed);
  assert.ok(higherRank.evasion > baseline.evasion);
});

test("combat hit chance uses the requested default attack categories", () => {
  const attacker = { hp: 100, maxHp: 100, stamina: 100, maxStamina: 100, mana: 100, maxMana: 100, level: 1, rank: "E", bodyStatRank: "E" };
  const target = { hp: 100, maxHp: 100, size: 1, rank: "E", bodyStatRank: "E" };
  assert.equal(E.combatHitChance(attacker, target, { category: "melee" }).chance, 100);
  assert.equal(E.combatHitChance(attacker, target, { category: "ranged" }).chance, 90);
  assert.equal(E.combatHitChance(attacker, target, { category: "magic" }).chance, 80);
  assert.equal(E.combatHitChance(attacker, target, { category: "debuff" }).chance, 70);
  assert.equal(E.combatHitChance(attacker, target, { category: "control" }).chance, 70);
  assert.equal(E.combatHitChance(attacker, target, { category: "heal" }).chance, 100);
  assert.equal(E.combatHitChance(attacker, target, { category: "buff" }).chance, 100);
  const injured = E.combatHitChance({ ...attacker, hp: 25 }, target, { category: "ranged" });
  assert.ok(injured.chance < 90);
  const exhausted = E.combatHitChance({ ...attacker, stamina: 0 }, target, { category: "ranged" });
  assert.ok(exhausted.chance < 90);
  const obstructed = E.combatHitChance(attacker, target, { category: "ranged", clearShot: false });
  assert.ok(obstructed.chance < 90);
  const distant = E.combatHitChance(attacker, target, { category: "ranged", distance: 4, range: 4 });
  assert.ok(distant.chance < 90);
});

test("Power and Magic investments use their own stat ranks and overall rank", () => {
  const target = { race: "Human", size: 1, rank: "E", stats: { Body: "E", Power: "E", Magic: "E" } };
  const base = { race: "Human", size: 1, rank: "E", hp: 100, maxHp: 100, stamina: 100, maxStamina: 100, mana: 100, maxMana: 100, stats: { Body: "E", Power: "E", Magic: "E" }, statPoints: { Power: 0, Magic: 0 } };
  const baseMelee = E.combatHitChance(base, target, { category: "melee", clearShot: false }).chance;
  const basePhysical = E.combatHitChance(base, target, { category: "ranged" }).chance;
  const baseMagic = E.combatHitChance(base, target, { category: "magic" }).chance;
  const powerInvested = { ...base, statPoints: { Power: 10, Magic: 0 } };
  assert.ok(E.combatHitChance(powerInvested, target, { category: "melee", clearShot: false }).chance > baseMelee);
  assert.ok(E.combatHitChance(powerInvested, target, { category: "ranged" }).chance > basePhysical);
  assert.equal(E.combatHitChance(powerInvested, target, { category: "magic" }).chance, baseMagic);
  const magicInvested = { ...base, statPoints: { Power: 0, Magic: 10 } };
  assert.equal(E.combatHitChance(magicInvested, target, { category: "melee", clearShot: false }).chance, baseMelee);
  assert.ok(E.combatHitChance(magicInvested, target, { category: "magic" }).chance > baseMagic);
  const powerRanked = { ...base, stats: { ...base.stats, Power: "D" } };
  const overallRanked = { ...base, rank: "D" };
  assert.ok(E.combatHitChance(powerRanked, target, { category: "melee", clearShot: false }).chance > baseMelee);
  assert.ok(E.combatHitChance(overallRanked, target, { category: "melee", clearShot: false }).chance > baseMelee);
  const bodyRanked = { ...base, stats: { ...base.stats, Body: "D" } };
  const bodyOverallRanked = { ...base, rank: "D" };
  assert.ok(E.combatAttributes(bodyRanked).evasion > E.combatAttributes(base).evasion);
  assert.ok(E.combatAttributes(bodyOverallRanked).evasion > E.combatAttributes(base).evasion);
  assert.ok(E.combatAttributes({ ...base, stats: { ...base.stats, Power: "D" } }).trackingPhysical > E.combatAttributes(base).trackingPhysical);
  assert.ok(E.combatAttributes({ ...base, stats: { ...base.stats, Magic: "D" } }).trackingMagic > E.combatAttributes(base).trackingMagic);
  assert.ok(E.combatAttributes(overallRanked).trackingPhysical > E.combatAttributes(base).trackingPhysical);
  assert.ok(E.combatAttributes(overallRanked).trackingMagic > E.combatAttributes(base).trackingMagic);
});
