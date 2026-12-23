const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function runTurn(s) {
  const original = Math.random;
  Math.random = () => .5; // Keep simulations deterministic while allowing ordinary attacks to connect.
  try { return E.nextBattleTurn(s); }
  finally { Math.random = original; }
}

function scenario(objective = "dungeon_clear", quest = null) {
  const s = E.createInitialState({ id: "objective-test", country: "Test", lat: 0, lng: 0 });
  s.dungeon.rooms.push(
    { id: "test-chest", floorId: "floor-1", x: 7, y: 1, template: "chest", name: "Test Treasure Chest", blocking: false },
    { id: "test-den", floorId: "floor-1", x: 6, y: 6, template: "monster_den", name: "Test Monster Den", blocking: false }
  );
  s.units.push({
    id: "test-mob", unitKey: "slime", name: "Test Mob", status: "active", floorId: "floor-1",
    position: { x: 6, y: 6 }, count: 1, hp: 20, maxHp: 20, size: .3, totalSize: .3,
    maxStack: 16, poise: 3, damage: 0, role: "support", actionPoints: 8, orders: "guard",
    stamina: 100, maxStamina: 100, mana: 100, maxMana: 100, wounds: [], statusEffects: []
  });
  if (objective === "dungeon_snipe") s.meta.lastVengeanceFailed = true;
  E.startCombat(s, "Objective behavior test", { objective, quest });
  return s;
}

test("stealth tiers use fixed detection ranks while Invisible scales with the user's rank", () => {
  const target = { id: "hidden", rank: "A", stealthTier: 5, stealthActive: true, stealthSource: "skill" };
  assert.equal(E.stealthCanDetect({ rank: "F", statRanks: { Mana: "S", Body: "S" } }, target), false,
    "overall ranks below D cannot use passive detection even with high stat ranks");
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "A", Body: "F" } }, target), true);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "B", Body: "B" } }, target), false);
  target.rank = "S";
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "A", Body: "A" } }, target), false);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "S", Body: "F" } }, target), true);
  target.stealthTier = 1;
  target.rank = "S";
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "D", Body: "F" } }, target), true);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "C", Body: "F" } }, { ...target, stealthTier: 2 }), true);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "B", Body: "F" } }, { ...target, stealthTier: 3 }), true);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "A", Body: "F" } }, { ...target, stealthTier: 4 }), true);
  target.stealthActive = true;
  target.stealthSource = "recon";
  target.orders = "recon";
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "B", Body: "F" } }, target), true);
  assert.equal(E.stealthCanDetect({ rank: "D", statRanks: { Mana: "C", Body: "F" } }, target), false);
});

test("Ambush and Recon stances add one and two stealth tiers, including for low-rank units", () => {
  const s = scenario();
  const original = Math.random;
  Math.random = () => .5;
  try {
    E.setUnitOrder(s, "test-mob", "ambush");
    assert.equal(E.stealthTierName(s.units[0]), "none");
    assert.equal(E.stealthEffectiveTier(s.units[0]), 1);
    E.setUnitOrder(s, "test-mob", "recon");
    assert.equal(s.units[0].orders, "recon");
    assert.equal(E.stealthEffectiveTier(s.units[0]), 2);
    assert.equal(s.units[0].cannotAttackUntilStanceEnds, true);
    E.setUnitOrder(s, s.combat.enemies[0].id, "ambush");
    assert.equal(E.stealthEffectiveTier(s.combat.enemies[0]), 1);
  } finally { Math.random = original; }
});

test("stealth awareness is personal and aware attackers suffer the flat hit penalty", () => {
  const target = { id: "hidden-target", stealthTier: 2, stealthActive: true, stealthSource: "skill" };
  const observer = { id: "observer", stats: { Power: 10, Body: 10, Magic: 10 } };
  assert.equal(E.stealthTargetHidden(observer, target), true);
  observer.stealthAwareIds = ["hidden-target"];
  assert.equal(E.stealthTargetHidden(observer, target), false);
  const hit = E.combatHitChance(observer, target, { category: "melee", distance: 1, range: 1, clearShot: true, light: 1 });
  assert.equal(hit.modifiers.stealthAware, -20);
  const original = Math.random;
  Math.random = () => .5;
  try {
    const attack = E.resolveCombatAttackCheck(observer, target, { category: "melee", distance: 1, range: 1, clearShot: true, light: 1 });
    assert.ok(attack.dodgeChance >= 35, "stealth should significantly increase evasion");
  } finally { Math.random = original; }
});

test("stealth skills require D rank and Invisible requires A rank", () => {
  const s = scenario();
  s.player.rank = "C";
  assert.throws(() => E.setCombatStealth(s, "demon-lord", "invisible"), /Invisible requires A rank/);
  assert.equal(E.stealthTierName(E.setCombatStealth(s, "demon-lord", "camo_1")), "camo_1");
  s.player.rank = "F";
  assert.throws(() => E.setCombatStealth(s, "demon-lord", "camo_1"), /D rank or higher/);
  s.player.rank = "A";
  assert.equal(E.stealthTierName(E.setCombatStealth(s, "demon-lord", "invisible")), "invisible");
});

test("leaving Demon Lord stealth halves current BP", () => {
  const s = scenario();
  s.player.rank = "A";
  const before = s.combat.bp;
  E.setCombatStealth(s, "demon-lord", "camo_1");
  E.setCombatStealth(s, "demon-lord", "none");
  assert.equal(s.combat.bp, Math.floor(before / 2));
  assert.equal(E.stealthTierName(s.player), "camo_1", "deactivating stealth should preserve the learned skill tier");
  assert.equal(E.stealthEffectiveTier(s.player), 0);
});

test("floor lighting costs 100 AP initially and 1,000 AP for later changes", () => {
  const s = E.createInitialState({ id: "floor-light-cost", country: "Test", lat: 0, lng: 0 });
  const first = E.configureFloorLighting(s, "floor-1", 0);
  assert.equal(first.cost, 100);
  assert.equal(s.player.ap, 0);
  s.player.ap = 1000;
  const second = E.configureFloorLighting(s, "floor-1", 7);
  assert.equal(second.cost, 1000);
  assert.equal(s.player.ap, 0);
  assert.equal(E.lightLevelAt(s, { x: 4, y: 4 }), 7);
});

test("candles illuminate their tile at level 4 and fall off by two per tile", () => {
  const s = E.createInitialState({ id: "candle-falloff", country: "Test", lat: 0, lng: 0 });
  E.configureFloorLighting(s, "floor-1", 0);
  s.player.ap = 100;
  E.placeCandle(s, "floor-1", 4, 4);
  assert.equal(E.lightLevelAt(s, { x: 4, y: 4 }), 4);
  assert.equal(E.lightLevelAt(s, { x: 5, y: 4 }), 2);
  assert.equal(E.lightLevelAt(s, { x: 6, y: 4 }), 0);
  assert.throws(() => E.placeCandle(s, "floor-1", 4, 4), /Only one light source/);
  assert.equal(s.dungeon.lights.length, 1);
});

test("entrance lighting is bright for the first two turns and faint on the last", () => {
  const s = E.createInitialState({ id: "entrance-light-cycle", country: "Test", lat: 0, lng: 0 });
  E.configureFloorLighting(s, "floor-1", 0);
  assert.equal(E.lightLevelAt(s, { x: 0, y: 0 }), 5);
  s.meta.turn = 2;
  assert.equal(E.lightLevelAt(s, { x: 0, y: 0 }), 5);
  s.meta.turn = 3;
  assert.equal(E.lightLevelAt(s, { x: 0, y: 0 }), 3);
});

test("pitch darkness applies fear and blinding applies stun to combatants", () => {
  const s = scenario();
  s.dungeon.floors[0].lightLevel = 0;
  s.player.position = { x: 4, y: 4 };
  s.combat.playerPosition = { x: 4, y: 4 };
  E.nextBattleTurn(s);
  assert.ok((s.player.statusEffects || []).some(v => v.key === "fearful"));
  s.dungeon.floors[0].lightLevel = 7;
  E.applyStatusEffect(s.player, "stunned", { duration: 0 });
  E.nextBattleTurn(s);
  assert.ok((s.player.statusEffects || []).some(v => v.key === "stunned"));
});

test("pitch darkness and blinding light reduce accuracy and evasion to near zero", () => {
  const attacker = { id: "attacker", rank: "A", stats: { Power: "A", Body: "A", Magic: "A" }, stamina: 100, maxStamina: 100 };
  const target = { id: "target", rank: "A", stats: { Body: "A" }, stamina: 100, maxStamina: 100 };
  assert.equal(E.combatHitChance(attacker, target, { category: "melee", light: 0 }).chance, 0);
  target.currentLightLevel = 7;
  const hit = E.combatHitChance(attacker, target, { category: "melee", light: 1.4 });
  assert.ok(hit.chance <= 10);
  const original = Math.random; Math.random = () => .5;
  try {
    const attack = E.resolveCombatAttackCheck(attacker, target, { category: "melee", light: 1.4 });
    assert.equal(attack.dodgeChance, 1);
  } finally { Math.random = original; }
});

test("blinding light stuns the Demon Lord, defenders, and invaders for their turn", () => {
  const s = E.createInitialState({ id: "blinding-turn", country: "Test", lat: 0, lng: 0 });
  s.dungeon.floors[0].lightLevel = 7;
  E.startCombat(s);
  assert.ok(s.player.statusEffects.some(v => v.key === "stunned"));
  assert.ok(s.combat.enemies.every(v => v.statusEffects.some(x => x.key === "stunned")));
  assert.ok(s.combat.enemies.every(v => v.actionPoints === undefined), "invading humans should not receive a separate AP action pool");
  const positions = s.combat.enemies.map(v => ({ id: v.id, x: v.position.x, y: v.position.y }));
  E.nextBattleTurn(s);
  assert.equal(s.combat.enemies.some(v => v.turnBP > 0), false, "stunned invaders should receive no BP for their turn");
  assert.ok(s.combat.enemies.every(v => v.turnAP === undefined && v.turnBPMax > 0), "invaders should have a BP pool, not a separate AP pool");
  assert.deepEqual(s.combat.enemies.map(v => ({ id: v.id, x: v.position.x, y: v.position.y })), positions,
    "stunned invaders should not move or act");
});

test("enemy parties include individually stealthed rogue backstabbers", () => {
  const s = scenario();
  const rogue = s.combat.enemies.find(e => e.role === "rogue");
  assert.ok(rogue);
  assert.equal(rogue.formation, "backstab");
  assert.equal(rogue.stealthActive, true);
  assert.equal(E.stealthEffectiveTier(rogue), 1);
  assert.equal(E.stealthTargetHidden(s.player, rogue), true, "unaware defenders should not see the invading rogue");
});

test("defender rogue stacks split off a solo backstabber when enemies approach", () => {
  const s = scenario();
  const enemy = s.combat.enemies[0];
  enemy.position = { x: 4, y: 4 };
  enemy.hp = 1000;
  enemy.maxHp = 1000;
  enemy.facing = "N";
  const rogue = {
    id: "rogue-stack", name: "Defender Rogue", role: "rogue", className: "rogue",
    formation: "backstab", behaviors: ["backstab"], orders: "guard",
    unitKey: "wolf", rank: "D", status: "active", floorId: "floor-1",
    position: { x: 4, y: 5 },
    count: 3, hp: 300, maxHp: 300, unitMaxHp: 100, size: .8, totalSize: 2.4,
    maxStack: 6, worldBP: 8, stamina: 100, maxStamina: 100, mana: 50, maxMana: 50,
    damage: 7, actionPoints: 3, wounds: [], statusEffects: []
  };
  s.units.push(rogue);
  const original = Math.random; Math.random = () => .5;
  try { E.nextBattleTurn(s); } finally { Math.random = original; }
  assert.equal(rogue.count, 2, "one rogue should be detached from the original stack");
  const scout = s.units.find(u => u.id !== rogue.id && u.backstabScoutAssigned);
  assert.ok(scout, "a dedicated backstab scout should be created");
  assert.equal(scout.count, 1);
  assert.equal(scout.formation, "backstab");
  assert.ok(s.combat.log.some(line => line.includes("split off") || line.includes("maneuvered behind")),
    "the rogue AI should announce its split or ambush approach");
  assert.ok(s.combat.log.some(line => line.includes("backstabbed")),
    "the detached rogue should reach the rear arc and execute a backstab");
});

test("passive stealth detection chance follows darkness, normal light, and bright light", () => {
  const s = scenario();
  s.dungeon.floors[0].lightLevel = 1;
  assert.equal(E.stealthDetectionChance(s, { x: 2, y: 2 }), 1);
  s.dungeon.floors[0].lightLevel = 3;
  assert.equal(E.stealthDetectionChance(s, { x: 2, y: 2 }), 5);
  s.dungeon.floors[0].lightLevel = 5;
  assert.equal(E.stealthDetectionChance(s, { x: 2, y: 2 }), 10);
});

test("Recon stance prevents the Demon Lord from attacking until the stance is left", () => {
  const s = scenario();
  const original = Math.random;
  Math.random = () => .5;
  try {
    E.setUnitOrder(s, "demon-lord", "recon");
    assert.throws(() => E.combatAttack(s, s.combat.enemies[0].id, "slash"), /Recon stance/);
    E.setUnitOrder(s, "demon-lord", "wait");
    assert.equal(s.player.cannotAttackUntilStanceEnds, false);
    const bpAfterExit = s.combat.bp;
    E.setUnitOrder(s, "demon-lord", "wait");
    assert.equal(s.combat.bp, bpAfterExit, "reselecting Wait must not repeatedly halve BP");
  } finally { Math.random = original; }
});

test("all invading objectives are selectable and Dungeon Clear remains the default", () => {
  const s = E.createInitialState({ id: "default-objective", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s);
  assert.equal(s.combat.partyState.objective, "dungeon_clear");
  for (const key of ["dungeon_clear", "grinding", "vengeance", "looting", "exploration", "questing"]) {
    const scenarioState = scenario(key);
    assert.equal(scenarioState.combat.partyState.objective, key);
    assert.ok(E.catalogs.invaderObjectives[key]);
  }
});

test("party resource and party health summaries aggregate the full invading party", () => {
  const s = scenario("exploration");
  const summary = E.getInvaderPartyStatus(s);
  assert.equal(summary.resources.mana, s.combat.enemies.reduce((n, e) => n + e.mana, 0));
  assert.equal(summary.resources.stamina, s.combat.enemies.reduce((n, e) => n + e.stamina, 0));
  assert.equal(summary.health.membersRemaining, 12);
  assert.ok(summary.health.hpRemaining > 0);
  assert.ok(summary.health.hasHealer);
  assert.ok(summary.resources.totalPotions > 0);
  s.combat.enemies[0].wounds = [{ type: "slash", size: "large" }];
  s.combat.enemies[0].statusEffects = [{ key: "bleeding", amount: 20 }];
  const detailed = E.getInvaderPartyStatus(s);
  assert.equal(detailed.health.injuryCount, 1);
  assert.equal(detailed.health.statusEffectCount, 1);
  assert.equal(detailed.health.injuries[0].memberId, s.combat.enemies[0].id);
  assert.equal(detailed.health.statusEffects[0].key, "bleeding");
});

test("Grinding prioritizes monster dens and executes its exploration turn", () => {
  const s = scenario("grinding");
  s.units[0].hp = 1;
  s.units[0].maxHp = 1;
  runTurn(s);
  assert.ok(s.combat.log.some(line => line.includes("Test Mob")), "Grinding should engage the visible low-level mob");
  assert.ok(s.combat.partyState.visited.length > 0);
  assert.ok(s.combat.partyState.experienceGained > 0, "Grinding should award shared experience for kills");
});

test("Vengeance actively seeks hostile monster positions", () => {
  const s = scenario("vengeance");
  runTurn(s);
  assert.ok(s.combat.log.some(line => line.includes("Test Mob")), "Vengeance should actively engage the visible mob");
});

test("Looting prioritizes chests and forms separate looting and distraction teams", () => {
  const s = scenario("looting");
  runTurn(s);
  assert.equal(s.combat.partyState.lootTeamIds.length, 6);
  assert.equal(s.combat.partyState.distractionTeamIds.length, 6);
});

test("Exploration records visited tiles and continues its floor sweep", () => {
  const s = scenario("exploration");
  runTurn(s);
  assert.ok(s.combat.partyState.visited.length > 0);
  assert.notEqual(s.combat.partyState.mode, "returned");
});

test("Exploration eventually visits the complete walkable floor before returning", () => {
  const s = scenario("exploration");
  s.units = [];
  s.combat.playerPosition = { x: -5, y: -5 }; // Keep the Demon Lord out of this survey-only scenario.
  s.combat.cores.push({ id: "secondary-core", hp: 1, maxHp: 1, status: "active", position: { x: 9, y: 8 } });
  for (let turn = 0; turn < 150 && s.combat.active && s.combat.partyState.mode !== "returned"; turn++) runTurn(s);
  assert.ok(s.combat.partyState.visited.length >= 90,
    "Exploration should survey nearly every walkable tile on the 10x10 floor");
  assert.ok(["returning", "returned"].includes(s.combat.partyState.mode));
});

test("an active party can change its objective through the engine API", () => {
  const s = scenario("dungeon_clear");
  E.setInvaderObjective(s, "vengeance");
  assert.equal(s.combat.partyState.objective, "vengeance");
  assert.throws(() => E.setInvaderObjective(s, "unknown_objective"), /Unknown invading-party objective/);
});

test("Questing navigates directly toward the selected quest target", () => {
  const s = scenario("questing", { targetType: "core", action: "destroy" });
  runTurn(s);
  assert.deepEqual(
    { x: s.combat.partyState.target.x, y: s.combat.partyState.target.y },
    { x: s.combat.coreUnit.position.x, y: s.combat.coreUnit.position.y }
  );
});

test("Dungeon Snipe is locked behind failed Vengeance and uses a small elite team", () => {
  const locked = E.createInitialState({ id: "snipe-locked", country: "Test", lat: 0, lng: 0 });
  assert.throws(() => E.startCombat(locked, "Locked snipe", { objective: "dungeon_snipe" }), /failed Vengeance/);
  const s = scenario("dungeon_snipe");
  assert.equal(s.combat.enemies.length, 4);
  assert.ok(s.combat.enemies.every(e => e.maxHp >= 19));
  runTurn(s);
  assert.deepEqual(
    { x: s.combat.partyState.target.x, y: s.combat.partyState.target.y },
    { x: s.combat.coreUnit.position.x, y: s.combat.coreUnit.position.y }
  );
  assert.equal(s.combat.partyState.snipeAssignments.filter(a => a.role === "core").length, 3);
});

test("Dungeon Snipe shoves a blocking dungeon unit aside while advancing", () => {
  const s = scenario("dungeon_snipe");
  s.units[0].position = { x: 1, y: 1 };
  runTurn(s);
  assert.ok(s.combat.log.some(line => line.includes("shoved past")),
    "the elite raiders should push a dungeon defender out of their route");
});

test("Looting parties actually collect a chest when their looting team reaches it", () => {
  const s = scenario("looting");
  for (let turn = 0; turn < 16 && s.combat.active && !s.combat.partyState.lootCollected.length; turn++) {
    runTurn(s);
  }
  assert.ok(s.combat.partyState.lootCollected.some(item => item.roomId === "test-chest"),
    "the looting team should physically reach and collect the placed chest");
});

test("a party entering a trap room records and resolves the trap", () => {
  const s = scenario("exploration");
  s.units = [];
  const trap = { id: "forced-trap", floorId: "floor-1", x: 0, y: 1, template: "trap_room", name: "Test Trap Room", blocking: false };
  s.dungeon.rooms.push(trap);
  s.combat.partyState.target = { x: 0, y: 1 };
  s.combat.partyState.visited = [];
  const original = Math.random;
  let calls = 0;
  Math.random = () => (++calls <= 12 ? .99 : 0);
  try { E.nextBattleTurn(s); }
  finally { Math.random = original; }
  assert.ok(s.combat.partyState.trapsAttempted.includes("forced-trap"));
  assert.ok(s.combat.partyState.trapsTriggered.includes("forced-trap"));
});

test("weapon ranks multiply ratings and armor slots protect their assigned body regions", () => {
  const b = E.createWeapon("Black Steel Spear", "B", 500);
  const a = E.createWeapon("Mithril Spear", "A", 500);
  assert.equal(E.weaponEffectiveRating(b), 1000);
  assert.equal(E.weaponEffectiveRating(a), 1250);
  assert.equal(E.weaponDamageMultiplier({ equipment: { weapon: b } }, "melee"), 10);
  const staff = E.createStaff("Sagewood Staff", "A", 200);
  assert.equal(E.weaponEffectiveRating(staff), 500);
  assert.equal(E.weaponDamageMultiplier({ equipment: { staff } }, "magic"), 5);
  assert.equal(E.weaponDamageMultiplier({}, "magic"), 1);
  assert.equal(E.armorSlotForPart("head"), "helmet");
  assert.equal(E.armorSlotForPart("neck"), "helmet");
  assert.equal(E.armorSlotForPart("torso"), "cuirass");
  assert.equal(E.armorSlotForPart("leftHand"), "cuirass");
  assert.equal(E.armorSlotForPart("rightFoot"), "greaves");
});

test("armor uses physical and magic ratings, penetration bands, dice outcomes, and durability", () => {
  const armor = E.createArmor("Test Cuirass", "B", 100, 40);
  const target = { equipment: { cuirass: armor } };
  assert.equal(E.armorRatingForPart(target, "torso", "melee").rating, 200);
  assert.equal(E.armorRatingForPart(target, "torso", "magic").rating, 80);

  const closeLow = E.resolveArmorDamage(target, 20, 190, "melee", "torso", 1);
  assert.equal(closeLow.damage, 8);
  assert.equal(closeLow.multiplier, .4);
  assert.equal(closeLow.roll, 1);
  assert.equal(closeLow.durabilityDamage, 30);

  const closeHigh = E.resolveArmorDamage(target, 20, 190, "melee", "torso", 6);
  assert.equal(closeHigh.damage, 18);
  assert.equal(closeHigh.multiplier, .9);

  const lowerBand = E.resolveArmorDamage(target, 20, 170, "melee", "torso", 2);
  assert.equal(lowerBand.damage, 4);
  assert.equal(lowerBand.multiplier, .2);

  const noDamage = E.resolveArmorDamage(target, 20, 159, "melee", "torso", 6);
  assert.equal(noDamage.damage, 0);

  const pierced = E.resolveArmorDamage(target, 20, 221, "melee", "torso", 1);
  assert.equal(pierced.damage, 20);
  assert.equal(pierced.pierced, true);
  assert.equal(pierced.durabilityDamage, 50);
});

test("wall torches illuminate farther than candles and respect the one-source-per-tile rule", () => {
  const s = E.createInitialState({ id: "torch-light", country: "Test", lat: 0, lng: 0 });
  const floor = s.dungeon.floors[0];
  s.player.ap = 2000;
  floor.lightLevel = 0;
  const candle = E.placeCandle(s, floor.id, 2, 2);
  assert.equal(candle.lightLevel, 4);
  assert.equal(E.lightLevelAt(s, { x: 2, y: 2 }, floor.id), 4);
  assert.equal(E.lightLevelAt(s, { x: 3, y: 2 }, floor.id), 2);
  assert.equal(E.lightLevelAt(s, { x: 4, y: 2 }, floor.id), 0);
  assert.throws(() => E.placeTorch(s, floor.id, 2, 2), /Only one light source/);
  const torch = E.placeTorch(s, floor.id, 4, 4);
  assert.equal(torch.lightLevel, 6);
  assert.equal(E.lightLevelAt(s, { x: 4, y: 4 }, floor.id), 6);
  assert.equal(E.lightLevelAt(s, { x: 5, y: 4 }, floor.id), 4);
  assert.equal(E.lightLevelAt(s, { x: 6, y: 4 }, floor.id), 2);
  assert.equal(E.visibilityRangeAt(s, { x: 4, y: 4 }, floor.id), 1);
  assert.equal(E.visibilityRangeAt(s, { x: 2, y: 2 }, floor.id), 2);
  const expectedSight = [0, 1, 1, 2, 2, 3, 1, 0];
  for (let level = 0; level <= 7; level++) {
    E.configureFloorLighting(s, floor.id, level);
    assert.equal(E.visibilityRangeAt(s, { x: 8, y: 8 }, floor.id), expectedSight[level],
      "unexpected sight range at light level " + level);
  }
});

test("objective trap risk follows the requested relative priorities", () => {
  const expected = { exploration: .1, grinding: .35, vengeance: .35, questing: .35, dungeon_clear: .35, looting: .65, dungeon_snipe: .35 };
  for (const [key, chance] of Object.entries(expected)) {
    assert.equal(E.catalogs.invaderObjectives[key].trapChance, chance);
  }
});

test("Vengeance failure unlocks Dungeon Snipe", () => {
  const s = scenario("vengeance");
  s.combat.partyState.retreatReason = "The Vengeance party failed its raid.";
  for (const member of s.combat.enemies) member.status = "escaped";
  E.endBattle(s);
  const next = E.createInitialState({ id: "unlocked-snipe", country: "Test", lat: 0, lng: 0 });
  next.meta.lastVengeanceFailed = s.meta.lastVengeanceFailed;
  E.startCombat(next, "Unlocked snipe", { objective: "dungeon_snipe" });
  assert.equal(next.combat.enemies.length, 4);
});


test("Rescue Captive raid frees its target and immediately orders an extraction", () => {
  const s = E.createInitialState({ id: "rescue-test", country: "Test", lat: 0, lng: 0 });
  s.prisoners.push({
    id: "test-prisoner", capturedFromId: "captured-companion", name: "Captured Companion",
    status: "prisoner", floorId: "floor-1", position: { x: 1, y: 0 }
  });
  E.startCombat(s, "Rescue Captive test", { objective: "rescue_captive", partySize: 2 });
  runTurn(s);
  assert.equal(s.prisoners.some(p => p.id === "test-prisoner"), false, "the captive should be released");
  assert.match(s.combat.partyState.retreatReason || "", /released/i, "the raid should immediately switch to extraction");
  assert.ok(s.combat.enemies.every(e => e.retreating), "the entire rescue party should retreat after the release");
  assert.ok(s.relationships["captured-companion::" + s.combat.enemies[0].id], "the rescued character should gain a relationship with the rescuer");
});
