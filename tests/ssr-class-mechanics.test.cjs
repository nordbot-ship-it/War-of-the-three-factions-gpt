const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../items.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
const encoded = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const classSource = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
window.GameSkillCatalogue = window.GameSkillSystem.build(classSource);
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");

const E = window.GameEngine;
const S = window.GameSkillSystem;
const C = window.GameSkillCatalogue;

function combatUnit(id, classId, extra = {}) {
  return {
    id, name: id, classId, status: "active", rank: "SSR", overallRank: "SSR",
    hp: 100, maxHp: 100, mana: 100, maxMana: 100, stamina: 100, maxStamina: 100,
    baseDamage: 10, damage: 10, baseSpeed: 20, size: 1, count: 1,
    statRanks: { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
    statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    statusEffects: [], equipment: {}, ...extra,
  };
}

function battle(owner) {
  return {
    turn: 1, round: 1, active: true, enemies: [], log: [],
    playerPosition: { x: 1, y: 1 }, bp: 10, bpMax: 10,
    partyState: { mode: "explore", lootCollected: [] },
  };
}

test("SSR combat start deploys active Shadows, excludes unsummoned Shadows, and restores Divine Wolf equipment", () => {
  const owner = combatUnit("player", "shadow_monarch", {
    isDemonLord: true, classRank: "SSR", rank: "SSR", mana: 100, maxMana: 100,
    position: { x: 1, y: 1 },
    activeShadows: [{
      id: "shadow-active", shadowId: "shadow-active", originalName: "Fallen Griffin",
      name: "Fallen Griffin", rank: "A", status: "active", hp: 70, maxHp: 100,
      damage: 20, baseDamage: 20, size: 2, count: 1,
    }],
    unsummonedShadows: [{
      id: "shadow-unsummoned", shadowId: "shadow-unsummoned", originalName: "Fallen Wolf",
      name: "Fallen Wolf", rank: "B", status: "unsummoned", hp: 40, maxHp: 40,
    }],
  });
  const wolf = combatUnit("divine-beast", "divine_sacred_beast", {
    equipment: {
      weapon: { id: "beast-sword", kind: "weapon", weaponType: "Long Sword", rating: 500 },
      offHand: { id: "beast-offhand", kind: "weapon", weaponType: "Long Sword", rating: 300 },
      helmet: { id: "beast-helm", kind: "armor", durability: 100 },
    },
  });
  const savedEquipment = structuredClone(wolf.equipment);
  const state = { player: owner, units: [wolf], vassals: [] };
  const b = battle(owner);

  E.applySSRCombatStart(state, b);

  assert.equal(wolf.divineWolfForm, true);
  assert.equal(wolf.divineWolfDamageReduction, 0.6);
  assert.equal(wolf.equipment.weapon, null);
  assert.equal(wolf.equipment.offHand, null);
  const deployed = state.units.filter(unit => unit.isShadow === true);
  assert.deepEqual(deployed.map(unit => unit.id), ["shadow-active"]);
  assert.equal(deployed[0].shadowOwnerId, owner.id);

  E.restoreSSRCombatForms(state, b);
  assert.deepEqual(wolf.equipment, savedEquipment);
  assert.equal(wolf.divineWolfForm, undefined);
  assert.equal(owner.activeShadows[0].status, "active");
  assert.equal(owner.unsummonedShadows.length, 1,
    "the unsummoned pool is not deployed automatically at battle start");
});

test("Shadow Extraction preserves the defeated creature and full summon is more expensive than restoration", () => {
  const owner = combatUnit("shadow-owner", "shadow_monarch", {
    classRank: "SSR", rank: "SSR", mana: 100,
    activeShadows: [], unsummonedShadows: [],
  });
  const target = {
    id: "fallen-griffin", name: "Fallen Griffin", unitKey: "griffin",
    status: "defeated", hp: 0, maxHp: 100, rank: "S", size: 2, count: 1,
    creatureSkillPools: true, skillPools: { active: [{ id: "griffin-claw" }] },
    equipment: { weapon: { id: "claw", kind: "weapon", rating: 120 } },
    isAdventurer: false,
  };
  const state = { player: owner, units: [], vassals: [] };
  const b = battle(owner);
  const entry = E.captureShadowFromTarget(state, b, owner, target);

  assert.ok(entry);
  assert.equal(entry.sourceId, target.id);
  assert.equal(entry.unitKey, "griffin");
  assert.deepEqual(entry.skillPools, target.skillPools);
  assert.deepEqual(entry.equipment, target.equipment);
  assert.equal(entry.status, "unsummoned");
  assert.equal(E.captureShadowFromTarget(state, b, owner, { ...target, id: "adventurer", isAdventurer: true }), null);

  const result = E.summonShadowFromPool(state, b, owner, { name: "Army of Shadows" });
  assert.equal(result.summoned, 1);
  assert.ok(result.manaSpent > 0);
  assert.equal(owner.unsummonedShadows.length, 0);
  assert.equal(state.units.filter(unit => unit.isShadow === true).length, 1);
  assert.equal(state.units[0].status, "active");
  assert.equal(owner.mana, 100 - result.manaSpent);
});

test("a fallen Shadow is restored for the lower Mana cost when the Monarch can afford it", () => {
  const owner = combatUnit("shadow-owner-cheap", "shadow_monarch", {
    classRank: "SSR", rank: "SSR", mana: 100, activeShadows: [], unsummonedShadows: [],
  });
  const target = {
    id: "fallen-wraith", name: "Fallen Wraith", unitKey: "wraith",
    status: "defeated", hp: 0, maxHp: 100, rank: "S", count: 1,
  };
  const state = { player: owner, units: [], vassals: [] };
  const b = battle(owner);
  E.captureShadowFromTarget(state, b, owner, target);
  E.summonShadowFromPool(state, b, owner, { name: "Army of Shadows" });
  const shadow = state.units.find(unit => unit.isShadow === true);
  owner.mana = 20;
  shadow.hp = 1;
  shadow.maxHp = 100;
  const originalRandom = Math.random;
  Math.random = () => 0.99;
  try {
    E.resolveHumanDamage(b, shadow, 10, "test hit", "melee", 100, null,
      { id: "attacker", status: "active" }, state);
  } finally {
    Math.random = originalRandom;
  }

  assert.equal(shadow.status, "active");
  assert.equal(shadow.hp, 35);
  assert.equal(owner.activeShadows.length, 1);
  assert.equal(owner.unsummonedShadows.length, 0);
  assert.ok(owner.mana < 20, "the cheaper restoration consumes Mana");
});

test("a fallen Shadow returns to the unsummoned pool if restoration Mana is unavailable", () => {
  const owner = combatUnit("shadow-owner-empty", "shadow_monarch", {
    classRank: "SSR", rank: "SSR", mana: 100, activeShadows: [], unsummonedShadows: [],
  });
  const target = {
    id: "fallen-ogre", name: "Fallen Ogre", unitKey: "ogre",
    status: "defeated", hp: 0, maxHp: 100, rank: "A", count: 1,
  };
  const state = { player: owner, units: [], vassals: [] };
  const b = battle(owner);
  E.captureShadowFromTarget(state, b, owner, target);
  E.summonShadowFromPool(state, b, owner, { name: "Army of Shadows" });
  const shadow = state.units.find(unit => unit.isShadow === true);
  owner.mana = 0;
  shadow.hp = 1;
  shadow.maxHp = 100;
  const originalRandom = Math.random;
  Math.random = () => 0.99;
  try {
    E.resolveHumanDamage(b, shadow, 10, "test hit", "melee", 100, null,
      { id: "attacker", status: "active" }, state);
  } finally {
    Math.random = originalRandom;
  }

  assert.notEqual(shadow.status, "active");
  assert.equal(owner.activeShadows.length, 0);
  assert.equal(owner.unsummonedShadows.length, 1);
  assert.equal(owner.unsummonedShadows[0].status, "unsummoned");
});

test("world autoresolve counts the Monarch's active Shadows but not its unsummoned pool", () => {
  function makeState(activeShadows) {
    const state = E.createInitialState({
      id: "shadow-world-power-" + activeShadows.length, country: "Source", lat: 0, lng: 0,
    });
    E.initializeAdventurerWorld(state, [
      { id: "source", name: "Source", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 200000 },
      { id: "target", name: "Target", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 200000 },
    ]);
    Object.assign(state.player, {
      classId: "shadow_monarch", classRank: "SSR", rank: "SSR", overallRank: "SSR",
      isDemonLord: true, status: "active", hp: 500, maxHp: 500, mana: 500,
      activeShadows: structuredClone(activeShadows),
      unsummonedShadows: [{
        id: "world-unsummoned", shadowId: "world-unsummoned", name: "Uncalled Shadow",
        originalName: "Uncalled Shadow", status: "unsummoned", rank: "A", hp: 100, maxHp: 100,
        damage: 40, baseDamage: 40, count: 1,
      }],
    });
    return state;
  }
  const shadow = {
    id: "world-active-shadow", shadowId: "world-active-shadow",
    name: "Active Shadow", originalName: "Active Shadow", status: "active",
    rank: "A", hp: 100, maxHp: 100, damage: 40, baseDamage: 40, count: 1, size: 1,
  };
  const defender = {
    id: "world-defender", name: "World Defender", status: "active", rank: "B", overallRank: "B",
    role: "tank", hp: 300, maxHp: 300, baseDamage: 15, damage: 15, count: 1, size: 1,
  };
  const options = state => ({
    operation: { id: "shadow-world-test", mission: "demon_party_hunt" },
    attackerMembers: [{ ...state.player, _raidMemberType: "demon_lord", isDemonLord: true }],
    defenderMembers: [structuredClone(defender)],
    targetKind: "party",
    targetSite: { id: "world-defender-site", tileId: "world-defender-tile", name: "Defender", rank: "B" },
    mission: "demon_party_hunt",
    random: () => 0.5,
  });

  const noActive = makeState([]);
  const withActive = makeState([shadow]);
  const emptyResult = E.resolveWorldRaidBattle(noActive, options(noActive));
  const activeResult = E.resolveWorldRaidBattle(withActive, options(withActive));

  assert.equal(emptyResult.battleReport.attackerCount, 1);
  assert.equal(activeResult.battleReport.attackerCount, 2);
  assert.ok(activeResult.battleReport.attackerPower > emptyResult.battleReport.attackerPower);
  assert.equal(withActive.player.activeShadows.length, 1);
  assert.equal(withActive.player.unsummonedShadows.length, 1);
});

test("Seal Knight's Revival restores downed allies but never resurrects true-dead allies", () => {
  const seal = combatUnit("seal", "seal_knight_of_the_throne", { hp: 20, maxHp: 100, mana: 5, maxMana: 80 });
  const downed = combatUnit("downed-ally", "soldier", { status: "downed", hp: 0, maxHp: 120 });
  const dead = combatUnit("dead-ally", "soldier", { status: "dead", hp: 0, maxHp: 90 });
  const b = battle(seal);
  const state = { player: seal, units: [downed, dead], combat: b };
  const skill = C.classes.seal_knight_of_the_throne.ultimates.find(entry => entry.ultimateEffect?.kind === "seal_throne_revival");

  assert.ok(skill);
  E.executeClassUltimate(state, b, seal, seal, skill, {
    hostiles: [], friends: [seal, downed], allFriends: [seal, downed, dead],
  });

  assert.equal(downed.status, "active");
  assert.equal(downed.hp, 60);
  assert.equal(dead.status, "dead");
  assert.equal(dead.hp, 0);
});

test("Divine Sacred Beast is the SSR exception that can truly resurrect dead allies", () => {
  const beast = combatUnit("beast", "divine_sacred_beast");
  const dead = combatUnit("dead-ally", "soldier", { status: "dead", hp: 0, maxHp: 90 });
  const b = battle(beast);
  const state = { player: beast, units: [dead], combat: b };
  const skill = C.classes.divine_sacred_beast.ultimates.find(entry => entry.ultimateEffect?.kind === "divine_beast_resurrection");

  assert.ok(skill);
  assert.equal(skill.ultimateEffect.resurrectDead, true);
  E.executeClassUltimate(state, b, beast, beast, skill, {
    hostiles: [], friends: [beast], allFriends: [beast, dead],
  });

  assert.equal(dead.status, "active");
  assert.equal(dead.hp, 90);
});

test("Divine Sacred Beast can banish an undead target without a secondary-effect list", () => {
  const beast = combatUnit("beast", "divine_sacred_beast");
  const undead = { id: "skeleton", name: "Skeleton Warrior", species: "undead", status: "active", hp: 100, maxHp: 100 };
  const b = battle(beast);
  const skill = C.classes.divine_sacred_beast.active.find(entry => entry.name === "Banish Undead");

  assert.ok(skill?.banishUndead);
  assert.equal(Array.isArray(skill.secondaryEffects), false);
  const applied = E.applySkillSecondaryEffects(undead, skill, beast, b, null);
  assert.ok(applied.includes("banished an undead target"));
  assert.equal(undead.status, "defeated");
  assert.equal(undead.hp, 0);
});

test("Divine Sacred Beast Aegis skills carry one-turn shielding and one-turn invulnerability", () => {
  const beast = C.classes.divine_sacred_beast;
  const one = beast.active.find(skill => skill.name === "One-Turn Aegis");
  const pack = beast.active.find(skill => skill.name === "Packwide Aegis");

  assert.equal(one.shieldDuration, 1);
  assert.equal(one.invulnerableDuration, 1);
  assert.equal(one.targetLimit, 1);
  assert.equal(pack.shieldDuration, 1);
  assert.equal(pack.invulnerableDuration, 1);
  assert.equal(pack.targetLimit, 3);
});

test("Tang Sect's one free revival triggers once and restores 35 percent HP", () => {
  const tang = combatUnit("tang", "tang_sect", {
    hp: 1, maxHp: 100, tangSectFreeRevivalUsed: false,
    bodyParts: undefined,
  });
  const b = battle(tang);
  const state = { player: tang, units: [tang], vassals: [], combat: b };
  const originalRandom = Math.random;
  Math.random = () => 0.99;
  try {
    E.resolveHumanDamage(b, tang, 10, "test lethal strike", "melee", 100, null,
      { id: "attacker", status: "active" }, state);
  } finally {
    Math.random = originalRandom;
  }
  assert.equal(tang.tangSectFreeRevivalUsed, true);
  assert.equal(tang.status, "active");
  assert.equal(tang.hp, 35);
});

test("Tang Sect Blue Grass control scales status intensity and duration, capped at fifty percent", () => {
  const tang = combatUnit("tang", "tang_sect", { className: "Tang Sect" });
  const marked = Array.from({ length: 6 }, (_, i) => ({
    id: "blue-grass-" + i, status: "active",
    tangSectBlueGrassOwnerId: tang.id, tangSectBlueGrassUntilTurn: 4,
  }));
  const target = { id: "new-blue-grass-target", status: "active", hp: 100, maxHp: 100, statusEffects: [] };
  const state = { player: tang, units: [...marked, target], vassals: [] };
  const b = battle(tang);
  const skill = { id: "blue-grass-test", name: "Blue Grass Bind", actionType: "physical", blueGrassControl: true };
  const result = E.applySkillStatusEffect(target, { key: "rooted", amount: 20, duration: 2 }, skill, tang, b, state);

  assert.equal(result.blueGrassMultiplier, 1.5);
  assert.equal(result.amount, 30);
  assert.equal(result.duration, 3);
  assert.equal(target.tangSectBlueGrassAffectedCount, 7);
});

test("Arbiter's five domains are distinct, guarantee allied hits, and apply their unique conditions", () => {
  const arbiter = C.classes.arbiter_of_the_covenant;
  const ultimates = arbiter.ultimates;
  const domainTypes = ultimates.map(skill => skill.ultimateEffect?.domainType);
  assert.deepEqual(domainTypes, ["certain_verdict", "stillness", "exposure", "unbroken", "equal_sacrifice"]);

  for (const skill of ultimates) {
    const actor = combatUnit("arbiter", "arbiter_of_the_covenant");
    const ally = combatUnit("ally", "soldier");
    const foe = combatUnit("foe", "soldier");
    const b = battle(actor);
    b.enemies = [foe];
    const state = { player: actor, units: [ally], combat: b };
    E.executeClassUltimate(state, b, actor, actor, skill, {
      hostiles: [foe], friends: [actor, ally], allFriends: [actor, ally],
    });
    assert.equal(ally.arbiterGuaranteedHitUntilTurn, b.turn + 3, skill.name);
    const hit = E.combatHitChance(ally, foe, { category: "melee", turn: b.turn + 1 });
    assert.equal(hit.alwaysHit, true, skill.name);
    if (skill.ultimateEffect.domainType === "stillness") assert.ok(foe.statusEffects.some(effect => effect.key === "rooted"));
    if (skill.ultimateEffect.domainType === "exposure") {
      for (const key of ["marked", "rended", "weakened"]) assert.ok(foe.statusEffects.some(effect => effect.key === key));
    }
    if (skill.ultimateEffect.domainType === "unbroken") {
      assert.equal(ally.arbiterControlImmuneUntilTurn, b.turn + 3);
      assert.ok(ally.statusEffects.some(effect => effect.key === "fortified"));
    }
    if (skill.ultimateEffect.domainType === "equal_sacrifice") {
      assert.equal(actor.arbiterCannotAttackUntilTurn, b.turn + 3);
      assert.equal(ally.arbiterEqualSacrificeUntilTurn, b.turn + 3);
    }
  }
});

test("Arbiter Absolute Focus locks the next attack to one target; Equal Sacrifice prevents attacking", () => {
  const arbiterClass = C.classes.arbiter_of_the_covenant;
  const focus = arbiterClass.active.find(skill => skill.name === "Absolute Focus");
  assert.equal(focus?.allyRestriction?.targetLock, true, "Absolute Focus carries its authored target-lock restriction");

  const actor = combatUnit("arbiter", "arbiter_of_the_covenant");
  const ally = combatUnit("ally", "soldier");
  const first = combatUnit("first-target", "soldier");
  const second = combatUnit("second-target", "soldier");
  const b = battle(actor);
  const state = { player: actor, units: [ally], combat: b };

  E.applyArbiterSkillTerms(ally, focus, actor, b);
  assert.equal(ally.arbiterTargetLockUntilTurn, b.turn + 3);
  assert.equal(E.arbiterAttackAllowed(ally, first, b.turn, true), true);
  assert.equal(ally.arbiterTargetLockTargetId, first.id);
  assert.equal(E.arbiterAttackAllowed(ally, first, b.turn + 1, false), true);
  assert.equal(E.arbiterAttackAllowed(ally, second, b.turn + 1, true), false,
    "the locked ally cannot switch to a different target");
  assert.equal(E.arbiterAttackAllowed(ally, second, b.turn + 4, false), true,
    "the lock expires after its authored duration");

  const equalSacrifice = arbiterClass.ultimates.find(skill => skill.ultimateEffect?.domainType === "equal_sacrifice");
  E.executeClassUltimate(state, b, actor, actor, equalSacrifice, {
    hostiles: [first, second], friends: [actor, ally], allFriends: [actor, ally],
  });
  assert.equal(E.arbiterAttackAllowed(actor, first, b.turn + 1, false), false,
    "Equal Sacrifice prevents the Arbiter from attacking throughout the domain");
  assert.equal(E.arbiterAttackAllowed(actor, first, b.turn + 5, false), true,
    "the attack restriction clears when the domain expires");
});

test("Seal Knight's Doom execution cannot execute an allied unit", () => {
  const seal = combatUnit("seal", "seal_knight_of_the_throne");
  const ally = combatUnit("ally", "soldier");
  const foe = combatUnit("foe", "soldier");
  const b = battle(seal);
  const state = { player: seal, units: [ally], combat: b };
  const execution = C.classes.seal_knight_of_the_throne.ultimates
    .find(skill => skill.ultimateEffect?.kind === "seal_throne_execution");

  assert.ok(execution);
  const result = E.executeClassUltimate(state, b, seal, ally, execution, {
    hostiles: [foe], friends: [seal, ally], allFriends: [seal, ally],
  });
  assert.equal(result.damage, 0);
  assert.equal(ally.status, "active");
  assert.equal(ally.hp, 100);
});

test("Sword God consecutive-hit bonuses build on one target and reset on target change or two idle turns", () => {
  const swordGod = combatUnit("sword-god", "sword_god", { stamina: 0 });
  const firstTarget = { id: "first-target", status: "active", hp: 100, maxHp: 100, size: 1, stamina: 0, maxStamina: 100 };
  const secondTarget = { ...firstTarget, id: "second-target" };
  const originalRandom = Math.random;
  Math.random = () => 0.5;
  try {
    E.resolveCombatAttackCheck(swordGod, firstTarget, { category: "melee", distance: 1, range: 1, turn: 1 });
    assert.equal(swordGod.swordGodHitCount, 1);
    E.resolveCombatAttackCheck(swordGod, firstTarget, { category: "melee", distance: 1, range: 1, turn: 2 });
    assert.equal(swordGod.swordGodHitCount, 2);
    E.resolveCombatAttackCheck(swordGod, secondTarget, { category: "melee", distance: 1, range: 1, turn: 3 });
    assert.equal(swordGod.swordGodHitCount, 1);
    const b = battle(swordGod); b.turn = 5;
    E.tickSSRClassCombatEffects({ player: swordGod, units: [] }, b);
    assert.equal(swordGod.swordGodHitCount, 0);
    assert.equal(swordGod.swordGodTargetId, null);
  } finally {
    Math.random = originalRandom;
  }
});

test("Menace has a fifteen-point dodge-success bonus without becoming invulnerable", () => {
  function defender(classId) {
    return combatUnit("defender-" + classId, classId, {
      role: "rogue", baseSpeed: 10, stamina: 100, maxStamina: 100,
      playstyle: { action_preferences: { dodge: 100, block: 0, parry: 0 } },
      equipment: { weapon: { kind: "weapon", weaponType: "Dagger", rating: 100, blockValue: 0, parryAgility: 0 } },
    });
  }
  const attacker = { id: "attacker", status: "active", hp: 100, maxHp: 100 };
  const originalRandom = Math.random;
  const run = classId => {
    const target = defender(classId);
    const rolls = [0, 0.1];
    Math.random = () => rolls.shift() ?? 0.99;
    return E.resolveDefensiveReaction(attacker, target, {
      category: "ranged", incomingDamage: 20, hitChance: 50, tracking: 100,
      projectileProfile: { speed: 100 },
    });
  };
  try {
    const ordinary = run("ordinary_rogue");
    const menace = run("menace");
    assert.equal(ordinary.outcome, "dodge_failed");
    assert.equal(menace.outcome, "dodged");
  } finally {
    Math.random = originalRandom;
  }
});
