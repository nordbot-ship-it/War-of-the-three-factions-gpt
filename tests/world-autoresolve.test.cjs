const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  },
  GameSkillCatalogue: {
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
      classId: "world-test-" + rank,
      className: "World Test " + rank + " Class",
      rank,
      category: "Physical Fighter"
    }]))
  }
};

require("../data/monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;

function createWorldState() {
  const state = E.createInitialState({ id: "world-autoresolve-test", country: "Source", countryId: "source", lat: 0, lng: 0 });
  E.initializeAdventurerWorld(state, [
    { id: "source", name: "Source", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 200000 },
    { id: "target", name: "Target", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 200000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const sourceParty = registry.parties[registry.countries.source.partyIds[0]];
  const targetParty = registry.parties[registry.countries.target.partyIds[0]];
  for (const party of [sourceParty, targetParty]) {
    party.status = "active";
    for (const id of party.memberIds) {
      const member = registry.adventurers[id];
      member.status = "active";
      member.availableForAdventure = true;
      member.hp = Math.max(1, Number(member.hp) || Number(member.maxHp) || 30);
      member.maxHp = Math.max(1, Number(member.maxHp) || member.hp);
    }
  }
  return { state, registry, sourceParty, targetParty };
}

test("world autoresolve compares power rankings without advancing the global clock", () => {
  const game = createWorldState();
  const beforeTurn = game.state.meta.turn;
  const beforeDay = game.state.meta.day;
  const attackerMembers = game.sourceParty.memberIds.map(id => game.registry.adventurers[id]);
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "test-operation", mission: "dungeon_clear" },
    attackerPartyId: game.sourceParty.id,
    attackerParty: game.sourceParty,
    attackerName: game.sourceParty.name,
    attackerCountryId: "source",
    attackerCountryName: "Source",
    attackerMembers,
    targetSite: { id: "remote-site", tileId: "target-dungeon", name: "Remote Dungeon", rank: "F" },
    targetKind: "dungeon",
    mission: "dungeon_clear",
    random: () => 0.5
  });

  assert.equal(result.battleReport.type, "world_autoresolve");
  assert.equal(result.battleReport.method, "power_roll");
  assert.equal(result.battleReport.mission, "dungeon_clear");
  assert.ok(result.battleReport.attackerPower > 0);
  assert.ok(result.battleReport.defenderPower > 0);
  assert.ok(["Domination", "Decisive", "Pyrrhic Victory", "Draw", "Defeat", "Crushing Defeat", "Wipe"].includes(result.battleReport.outcome));
  assert.ok(["attacker", "defender", null].includes(result.battleReport.winner));
  assert.equal(result.combatRecordsApplied, false);
  assert.equal(game.state.meta.turn, beforeTurn);
  assert.equal(game.state.meta.day, beforeDay);
  assert.ok(!game.state.combat?.active, "the power-roll battle must not leave a tactical combat in the saved game");
  assert.equal(Object.hasOwn(result.battleReport.powerBreakdown.attacker, "members"), false, "reports must not store full party objects");
});

test("a remote party defense uses real defender members and returns their updated combat state", () => {
  const game = createWorldState();
  const attackerMembers = game.sourceParty.memberIds.map(id => game.registry.adventurers[id]);
  const defenderMembers = game.targetParty.memberIds.map(id => game.registry.adventurers[id]);
  const defenderHpBefore = defenderMembers.reduce((sum, member) => sum + Number(member.hp || 0), 0);
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "party-attack", mission: "demon_party_hunt" },
    attackerPartyId: game.sourceParty.id,
    attackerMembers,
    defenderPartyId: game.targetParty.id,
    defenderMembers,
    targetKind: "party",
    targetSite: { id: "party-target", tileId: "target-tile", name: "Target Party", rank: "F" },
    mission: "demon_party_hunt",
    maxCombatTurns: 8
  });

  assert.equal(result.battleReport.type, "world_autoresolve");
  assert.equal(result.defenderRoster.length, defenderMembers.length);
  assert.ok(result.defenderRoster.every(member => !!member.id));
  assert.equal(game.state.meta.turn, 1);
  assert.ok(!game.state.combat?.active);
  assert.ok(Number.isFinite(defenderHpBefore));
});

test("a monster-only player expedition applies party injuries without replacing the Demon Lord", () => {
  const game = createWorldState();
  const originalPlayer = { id: game.state.player.id, name: game.state.player.name, hp: game.state.player.hp, maxHp: game.state.player.maxHp };
  const localUnits = [
    {
      id: "player-monster-one", name: "Player Monster One", unitKey: "wolf", status: "active",
      hp: 80, maxHp: 80, damage: 12, count: 1, size: 1, totalSize: 1,
      stamina: 0, mana: 0, statusEffects: [{ id: "slow", stacks: 3 }],
      maxStack: 4, poise: 10, role: "melee", rank: "C", overallRank: "C",
      speed: 20, baseSpeed: 20, position: { x: 3, y: 3 }, floorId: "floor-1"
    },
    {
      id: "player-monster-two", name: "Player Monster Two", unitKey: "wolf", status: "active",
      hp: 80, maxHp: 80, damage: 10, count: 1, size: 1, totalSize: 1,
      stamina: 7, mana: 0, statusEffects: [{ id: "poison", stacks: 1 }],
      maxStack: 4, poise: 10, role: "ranged", rank: "C", overallRank: "C",
      speed: 20, baseSpeed: 20, position: { x: 4, y: 3 }, floorId: "floor-1"
    }
  ];
  const reserveUnit = {
    id: "reserve-monster", name: "Reserve Monster", unitKey: "wolf", status: "active",
    hp: 55, maxHp: 55, damage: 8, count: 1, size: 1, totalSize: 1,
    maxStack: 4, poise: 10, role: "tank", rank: "C", overallRank: "C",
    speed: 20, baseSpeed: 20, position: { x: 2, y: 2 }, floorId: "floor-1"
  };
  game.state.units = [...localUnits.map(unit => ({ ...unit })), reserveUnit];
  game.state.prisoners = [{ id: "saved-prisoner", name: "Saved Prisoner", status: "captured" }];
  const attackerMembers = game.sourceParty.memberIds.map(id => game.registry.adventurers[id]);
  const defenderMembers = localUnits.map(unit => ({ ...unit, _raidMemberType: "unit" }));
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "intercept-monster-party", mission: "demon_party_hunt" },
    attackerPartyId: game.sourceParty.id,
    attackerMembers,
    defenderMembers,
    targetKind: "player_party",
    targetSite: { id: "player-expedition", tileId: "player-route-tile", name: "Player Expedition", rank: "C" },
    mission: "demon_party_hunt",
    maxCombatTurns: 8
  });

  assert.equal(result.battleReport.type, "world_autoresolve");
  assert.equal(game.state.player.id, originalPlayer.id);
  assert.equal(game.state.player.name, originalPlayer.name);
  assert.equal(game.state.player.hp, originalPlayer.hp, "a Demon Lord not travelling with the party must not take the party's damage");
  assert.ok(game.state.units.some(unit => unit.id === "player-monster-one"));
  assert.ok(game.state.units.some(unit => unit.id === "player-monster-two"));
  assert.equal(game.state.units.find(unit => unit.id === "player-monster-one").stamina, 0);
  assert.equal(game.state.units.find(unit => unit.id === "player-monster-one").mana, 0);
  assert.deepEqual(game.state.units.find(unit => unit.id === "player-monster-one").statusEffects, [{ id: "slow", stacks: 3 }]);
  assert.equal(game.state.units.find(unit => unit.id === "player-monster-two").stamina, 7);
  assert.deepEqual(game.state.units.find(unit => unit.id === "player-monster-two").statusEffects, [{ id: "poison", stacks: 1 }]);
  assert.ok(game.state.units.some(unit => unit.id === "reserve-monster"), "units left at home must remain in the saved dungeon roster");
  assert.equal(game.state.prisoners[0].id, "saved-prisoner", "a travelling-party battle must not clear dungeon prisoners");
  assert.ok(!game.state.combat?.active);
});


function simpleCombatant(id, overrides = {}) {
  return {
    id, name: id, status: "active", hp: 100, maxHp: 100, damage: 10,
    level: 1, rank: "F", overallRank: "F", size: 1, totalSize: 1,
    count: 1, role: "melee", equipment: {}, injuries: [], wounds: [],
    ...overrides
  };
}

function worldPowerFor(member) {
  const game = createWorldState();
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "power-" + String(member.id), mission: "demon_party_hunt" },
    attackerMembers: [member],
    defenderMembers: [simpleCombatant("power-opponent")],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  return result.battleReport.powerBreakdown.attacker.unitBreakdown[0];
}

test("equal power and a neutral roll produce a draw", () => {
  const game = createWorldState();
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "equal-power", mission: "demon_party_hunt" },
    attackerMembers: [simpleCombatant("attacker")],
    defenderMembers: [simpleCombatant("defender")],
    targetKind: "party",
    mission: "demon_party_hunt",
    battleTile: { id: "plain-tile", terrain: "plains" },
    random: () => 0.5
  });
  assert.equal(result.battleReport.winner, null);
  assert.equal(result.battleReport.outcome, "Draw");
  assert.equal(result.battleReport.attackerPower, result.battleReport.defenderPower);
});

test("rank, level, equipment, HP, and injuries affect member power without a flat veterancy bonus", () => {
  const game = createWorldState();
  const experienced = simpleCombatant("experienced", {
    veterancy: 50, level: 8, rank: "C", overallRank: "C",
    equipment: { weapon: { damage: 18, attack: 12, rarity: "legendary" } }
  });
  const healthyBaseline = simpleCombatant("healthy-baseline");
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "quality-power", mission: "demon_party_hunt" },
    attackerMembers: [experienced],
    defenderMembers: [healthyBaseline],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  const member = result.battleReport.powerBreakdown.attacker.unitBreakdown[0];
  assert.equal(member.veterancyMultiplier, 1);
  assert.equal(member.veterancyEligible, false, "ordinary units do not receive the special Veterancy power multiplier");
  assert.equal(member.statPowerMultiplier, 1, "combatants without stat data use a neutral stat multiplier");
  assert.ok(member.levelMultiplier > 1);
  assert.ok(member.rankMultiplier > 1);
  assert.ok(member.equipmentMultiplier > 1);
  assert.ok(result.battleReport.attackerPower > result.battleReport.defenderPower);

  const injured = simpleCombatant("injured", {
    hp: 35, injuries: [{ id: "i1" }, { id: "i2" }],
    wounds: [{ id: "w1", size: "large" }]
  });
  const conditionResult = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "condition-power", mission: "demon_party_hunt" },
    attackerMembers: [healthyBaseline],
    defenderMembers: [injured],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  assert.ok(conditionResult.battleReport.attackerPower > conditionResult.battleReport.defenderPower);
  assert.ok(conditionResult.battleReport.powerBreakdown.defender.unitBreakdown[0].injuryMultiplier < 1);
});

test("every combatant category receives the same Veterancy power multiplier for earned stars", () => {
  const regularStack = worldPowerFor(simpleCombatant("regular-monster-stack", {
    unitKey: "rat", stackRootId: "regular-monster-stack", veterancyRecord: { stars: 3 }
  }));
  const regularUnit = worldPowerFor(simpleCombatant("regular-unit-veteran", {
    unitKey: "wolf", veterancyStars: 3
  }));
  const adventurer = worldPowerFor(simpleCombatant("regular-adventurer-veteran", {
    isAdventurer: true, veterancyLevel: 3
  }));
  const vassal = worldPowerFor(simpleCombatant("veteran-vassal", {
    vassal: true, vassalId: "vassal-veteran", veterancyRecord: { stars: 3 }
  }));
  const demonLord = worldPowerFor(simpleCombatant("veteran-demon-lord", {
    isDemonLord: true, race: "Demon Lord", veterancyStars: 3
  }));
  const zeroStar = worldPowerFor(simpleCombatant("zero-star-monster", {
    unitKey: "rat", veterancyRecord: { stars: 0, xp: 99 }
  }));
  const noProgress = worldPowerFor(simpleCombatant("no-veterancy-monster", {
    unitKey: "rat", veterancy: 50
  }));
  const curve = stars => Math.round((1 + Math.min(1.4, Math.log1p(stars) * 0.42)) * 100) / 100;

  for (const member of [regularStack, regularUnit, adventurer, vassal, demonLord]) {
    assert.equal(member.veterancyEligible, true);
    assert.equal(member.veterancyStars, 3);
    assert.equal(member.veterancyMultiplier, curve(3));
  }
  assert.equal(zeroStar.veterancyEligible, false);
  assert.equal(zeroStar.veterancyMultiplier, 1);
  assert.equal(noProgress.veterancyEligible, false);
  assert.equal(noProgress.veterancyMultiplier, 1);
});

test("ordinary split creature stacks earn world-battle Veterancy on their shared root record", () => {
  const game = createWorldState();
  const root = simpleCombatant("world-rat-root", {
    unitKey: "rat", stackRootId: "world-rat-root", stackGroupId: "world-rat-root",
    count: 2, totalSize: 2, hp: 200, maxHp: 200, unitMaxHp: 100, damage: 80
  });
  const fragment = {
    ...root, id: "world-rat-fragment", stackRootId: root.id, stackGroupId: root.id,
    count: 1, totalSize: 1, hp: 100, maxHp: 100
  };
  game.state.units = [root, fragment];

  for (let battle = 1; battle <= 3; battle++) {
    const currentFragment = game.state.units.find(unit => unit.id === fragment.id);
    E.resolveWorldRaidBattle(game.state, {
      operation: { id: "ordinary-stack-veterancy-" + battle, mission: "demon_party_hunt" },
      attackerMembers: [{ ...currentFragment }],
      defenderMembers: [simpleCombatant("weak-defender-" + battle)],
      targetKind: "party",
      mission: "demon_party_hunt",
      random: () => 0.5
    });
  }

  const savedRoot = game.state.units.find(unit => unit.id === root.id);
  const savedFragment = game.state.units.find(unit => unit.id === fragment.id);
  assert.equal(savedRoot.veterancyRecord.career.battles, 3);
  assert.equal(savedFragment.veterancyRecord.career.battles, 3);
  assert.ok(savedRoot.veterancyRecord.xp >= 100);
  assert.ok(savedRoot.veterancyRecord.stars >= 1);
  assert.equal(savedFragment.veterancyRecord.stars, savedRoot.veterancyRecord.stars);
  assert.equal(savedFragment.veterancyRecord.xp, savedRoot.veterancyRecord.xp);

  const calculated = worldPowerFor({ ...savedFragment });
  const expected = Math.round((1 + Math.min(1.4, Math.log1p(savedRoot.veterancyRecord.stars) * 0.42)) * 100) / 100;
  assert.equal(calculated.veterancyMultiplier, expected);
  assert.equal(calculated.veterancyEligible, true);
});

test("stat ranks and partial SP investments increase world power for units, Vassals and Demon Lords", () => {
  const ranks = { Body: "F", Power: "F", Magic: "F", Mana: "F", Knowledge: "F" };
  const points = { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 };
  const base = simpleCombatant("stat-base", {
    statRanks: { ...ranks }, statInvestment: { ...points }
  });
  const baseline = worldPowerFor(base);
  const invested = worldPowerFor(simpleCombatant("stat-invested", {
    statRanks: { ...ranks }, statInvestment: { ...points, Power: 20 }
  }));
  const progressOnly = worldPowerFor(simpleCombatant("stat-progress-only", {
    statRanks: { ...ranks }, statProgress: { Power: 20 }
  }));
  const investmentAheadOfStaleProgress = worldPowerFor(simpleCombatant("stat-investment-ahead", {
    statRanks: { ...ranks }, statInvestment: { Power: 20 }, statProgress: { Power: 0 }
  }));
  const progressAfterRankUp = worldPowerFor(simpleCombatant("stat-progress-after-rank-up", {
    statRanks: { ...ranks }, statInvestment: { ...points, Power: 0 },
    statProgress: { ...points, Power: 20 }
  }));
  const ranked = worldPowerFor(simpleCombatant("stat-ranked", {
    statRanks: { ...ranks, Power: "D" }, statInvestment: { ...points }
  }));

  assert.equal(baseline.statPowerMultiplier, 1);
  assert.ok(invested.statPowerMultiplier > baseline.statPowerMultiplier);
  assert.ok(progressOnly.statPowerMultiplier > baseline.statPowerMultiplier,
    "partial investment is read when statInvestment is absent");
  assert.ok(investmentAheadOfStaleProgress.statPowerMultiplier > baseline.statPowerMultiplier,
    "a stale zero statProgress must not hide a higher saved statInvestment value");
  assert.ok(progressAfterRankUp.statPowerMultiplier > baseline.statPowerMultiplier,
    "partial progress left after a rank advancement is not lost when statInvestment is zero");
  assert.ok(ranked.statPowerMultiplier > baseline.statPowerMultiplier,
    "stat-rank advancements affect world power");
  assert.equal(invested.statBreakdown.find(item => item.stat === "Power").investedPoints, 20);

  for (const identity of [{}, { vassal: true, vassalId: "stat-vassal" }, { isDemonLord: true, race: "Demon Lord" }]) {
    const lower = worldPowerFor(simpleCombatant("stat-lower-" + Object.keys(identity).join("-"), {
      ...identity, statRanks: { ...ranks }, statInvestment: { ...points }
    }));
    const higher = worldPowerFor(simpleCombatant("stat-higher-" + Object.keys(identity).join("-"), {
      ...identity, statRanks: { ...ranks, Power: "D" }, statInvestment: { ...points, Power: 10 }
    }));
    assert.ok(higher.statPowerMultiplier > lower.statPowerMultiplier,
      "stat progression must be counted for every combatant category");
  }
});

test("five level-10 Slimes include their level-earned stat progression in world power", () => {
  const ranks = { Body: "F", Power: "F", Magic: "F", Mana: "F", Knowledge: "F" };
  const low = worldPowerFor(simpleCombatant("slime-stack-level-5", {
    unitKey: "slime", level: 5, count: 5, size: 1, totalSize: 5,
    unitMaxHp: 200, maxHp: 1000, hp: 1000, damage: 15,
    statRanks: { ...ranks }, statInvestment: { Body: 0, Power: 5, Magic: 0, Mana: 0, Knowledge: 0 }
  }));
  const high = worldPowerFor(simpleCombatant("slime-stack-level-10", {
    unitKey: "slime", level: 10, count: 5, size: 1, totalSize: 5,
    unitMaxHp: 200, maxHp: 1000, hp: 1000, damage: 15,
    statRanks: { ...ranks, Power: "E" }, statInvestment: { Body: 0, Power: 10, Magic: 0, Mana: 0, Knowledge: 0 }
  }));
  assert.ok(high.statPowerMultiplier > low.statPowerMultiplier);
  assert.ok(high.power > low.power);
});

test("defender terrain bonus follows the ambush side", () => {
  const game = createWorldState();
  const attacker = simpleCombatant("terrain-attacker");
  const defender = simpleCombatant("terrain-defender");
  const normal = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "mountain-defense", mission: "demon_party_hunt" },
    attackerMembers: [attacker], defenderMembers: [defender],
    targetKind: "party", mission: "demon_party_hunt",
    battleTile: { id: "mountain-tile", terrain: "mountains" },
    random: () => 0.5
  });
  assert.equal(normal.battleReport.terrainAdvantageSide, "defender");
  assert.equal(normal.battleReport.winner, "defender");
  assert.equal(normal.battleReport.powerBreakdown.defender.terrainMultiplier, 1.2);

  const ambush = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "mountain-ambush", mission: "demon_party_hunt" },
    attackerMembers: [attacker], defenderMembers: [defender],
    targetKind: "party", mission: "demon_party_hunt",
    battleTile: { id: "mountain-tile", terrain: "mountains" },
    ambushSide: "attacker", random: () => 0.5
  });
  assert.equal(ambush.battleReport.terrainAdvantageSide, "attacker");
  assert.equal(ambush.battleReport.battleRoles.attacker, "defender");
  assert.equal(ambush.battleReport.winner, "attacker");
  assert.equal(ambush.battleReport.powerBreakdown.attacker.terrainMultiplier, 1.2);
});

test("a Demon Lord leader gains a large command bonus and lair traps reinforce defense", () => {
  const game = createWorldState();
  const lord = simpleCombatant("defender-lord", {
    name: "Lair Demon Lord", isDemonLord: true, race: "Demon Lord",
    isLeader: true, hp: 200, maxHp: 200, damage: 25, rank: "A", overallRank: "A"
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "lair-defense", mission: "dungeon_clear" },
    attackerMembers: [simpleCombatant("raider")],
    defenderMembers: [lord],
    defenderLeaderId: "defender-lord",
    targetKind: "dungeon",
    targetSite: {
      id: "lord-lair", name: "Demon Lord's Lair",
      isDemonLordLair: true, ownerDemonLordId: "defender-lord",
      traps: [{ id: "trap-one" }, { id: "trap-two" }, { id: "trap-three" }]
    },
    mission: "dungeon_clear",
    random: () => 0.5
  });
  const defenderPower = result.battleReport.powerBreakdown.defender;
  assert.equal(defenderPower.demonLordLeaderBonus, 1.65);
  assert.equal(defenderPower.homeCourtMultiplier, 1.25);
  assert.equal(defenderPower.trapMultiplier, 1.15);
  assert.equal(result.battleReport.trapCount, 3);
});
