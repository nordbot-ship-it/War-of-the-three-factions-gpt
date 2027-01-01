const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../items.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
const encodedClasses = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const classSource = JSON.parse(zlib.gunzipSync(Buffer.from(encodedClasses, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classSource);
window.GameClassCatalog = classSource;
window.GameSkillCatalogue = window.GameSkillSystem.build(classSource);

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../data/demon_lord_race_skills.js");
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

test("fixed Dungeon Master divine modifiers influence world-battle power without bypassing autoresolve outcomes",()=>{
  const baseline=createWorldState(),blessed=createWorldState();
  const buildOptions=game=>({
    operation:{id:"divine-modifier-test",mission:"dungeon_clear"},
    attackerPartyId:game.sourceParty.id,
    attackerParty:game.sourceParty,
    attackerMembers:game.sourceParty.memberIds.map(id=>game.registry.adventurers[id]),
    defenderPartyId:game.targetParty.id,
    defenderParty:game.targetParty,
    defenderMembers:game.targetParty.memberIds.map(id=>game.registry.adventurers[id]),
    targetSite:{id:"divine-modifier-site",tileId:"target-dungeon",name:"Remote Dungeon",rank:"F"},
    targetKind:"dungeon",mission:"dungeon_clear",random:()=>0.5
  });
  const ordinary=E.resolveWorldRaidBattle(baseline.state,buildOptions(baseline));
  const divinelyFavored=E.resolveWorldRaidBattle(blessed.state,{
    ...buildOptions(blessed),
    dungeonMasterModifiers:{attackerPower:1.2,attackerDefense:1,defenderPower:1,defenderDefense:1}
  });
  assert.equal(divinelyFavored.battleReport.powerBreakdown.attacker.divinePowerMultiplier,1.2);
  assert.ok(divinelyFavored.battleReport.attackerPower>ordinary.battleReport.attackerPower,
    "the bounded divine power profile must affect actual world-autoresolve strength");
  assert.ok(["Domination","Decisive","Pyrrhic Victory","Draw","Defeat","Crushing Defeat","Wipe"].includes(divinelyFavored.battleReport.outcome),
    "the existing seven-outcome resolver remains authoritative");
  assert.equal(divinelyFavored.combatRecordsApplied,false);
  assert.equal(blessed.state.meta.turn,1);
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

test("world autoresolve attributes DPS, healer, and support contribution for both 12-member sides", () => {
  const game = createWorldState();
  const catalogue = window.GameSkillCatalogue;
  function roleMember(id, classId, role, selectSkill) {
    const roster = catalogue.classes[classId];
    assert.ok(roster, classId + " class is available in the live catalogue");
    const skill = selectSkill(roster);
    assert.ok(skill, classId + " has an appropriate first contribution skill");
    return simpleCombatant(id, {
      name: id,
      isAdventurer: true,
      isNamedAdventurer: true,
      role,
      className: roster.className,
      classCategory: roster.category,
      category: roster.category,
      status: "active",
      level: 30,
      rank: "A",
      overallRank: "A",
      hp: 500,
      maxHp: 1000,
      baseDamage: role === "dps" ? 40 : 8,
      statRanks: { ...roster.statRanks },
      statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
      statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
      activeSkills: [skill],
      classProgression: {
        currentClassId: classId,
        currentClassLevel: 30,
        characterLevel: 30,
        previousClasses: [],
        unlockedSkills: [skill.id],
        unlockedPassives: [],
        unlockedUltimates: [],
        replacedSkillIds: [],
        unlockedMilestones: [{ key: classId + ":1:active", classId, kind: "active", skillId: skill.id }]
      }
    });
  }
  const makeSide = prefix => [
    ...Array.from({ length: 8 }, (_, index) => roleMember(prefix + "-dps-" + index, "swordsman", "dps",
      roster => roster.active[0])),
    ...Array.from({ length: 2 }, (_, index) => roleMember(prefix + "-healer-" + index, "medic", "healer",
      roster => roster.active.find(skill => Number(skill.baseHealing) > 0))),
    ...Array.from({ length: 2 }, (_, index) => roleMember(prefix + "-support-" + index, "tactician", "support",
      roster => roster.active.find(skill => Array.isArray(skill.statusEffects) && skill.statusEffects.length > 0)))
  ];
  const attackerMembers = makeSide("attacker");
  const defenderMembers = makeSide("defender");
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "role-contribution-12-v-12", mission: "demon_party_hunt" },
    attackerMembers,
    defenderMembers,
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  const report = result.battleReport.roleContributions;
  assert.ok(report?.attacker && report?.defender, "both sides receive aggregate role attribution");
  for (const [sideName, side] of [["attacker", attackerMembers], ["defender", defenderMembers]]) {
    const contribution = report[sideName];
    assert.equal(contribution.dpsMemberCount, 8);
    assert.ok(contribution.damageDealt > 0);
    assert.ok(contribution.averageDpsOutput > 0);
    assert.ok(contribution.healerHealing > 0, sideName + " healers receive effective healing credit");
    assert.ok(contribution.supportEffectTurns > 0, sideName + " supports receive useful effect-turn credit");
    const healers = side.filter(member => member.role === "healer");
    const supports = side.filter(member => member.role === "support");
    for (const healer of healers) {
      const item = contribution.perAdventurer[healer.id];
      assert.equal(item.role, "healer");
      assert.equal(item.expectedHealing, contribution.averageDpsOutput,
        "each healer's expected contribution is the average damage of one DPS member");
      assert.ok(item.healing <= item.expectedHealing);
    }
    for (const support of supports) {
      const item = contribution.perAdventurer[support.id];
      assert.equal(item.role, "support");
      assert.ok(item.effectTurns > 0);
      assert.ok(item.perCast > 0);
    }
    for (const member of side.filter(member => member.role === "dps")) {
      const item = contribution.perAdventurer[member.id];
      assert.equal(item.role, "dps");
      assert.ok(item.expectedDamage > 0);
    }
  }
  assert.equal(result.battleReport.tacticalTurnsSimulated || 0, 0,
    "world autoresolve remains an aggregate result and does not simulate tactical turns");
});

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
    equipment: { weapon: { kind: "weapon", weaponType: "Sword", rank: "F", rating: 1800 } }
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
  assert.ok(member.effectiveAttackPower > 20, "flat weapon rating contributes to the attack power");
  assert.equal(member.equipmentMultiplier, 1, "weapons are flat damage and are not counted a second time as a general equipment multiplier");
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

test("world battle kill and XP pools favor power, Vassals, and the Demon Lord and persist progression", () => {
  const game = createWorldState();
  const beforeLordXP = Number(game.state.player.xp) || 0;
  const lord = {
    ...game.state.player,
    id: "player",
    name: "Reward Demon Lord",
    _raidMemberType: "player",
    isDemonLord: true,
    race: "Demon Lord",
    isLeader: true,
    status: "active",
    hp: 1000,
    maxHp: 1000,
    damage: 3000,
    baseDamage: 3000,
    raceChosen: false,
    demonLordRace: "human",
    stats: { ...(game.state.player.stats || {}), Body: "S", Magic: "S" },
    statRanks: { ...(game.state.player.statRanks || {}), Body: "S", Magic: "S" },
    level: 1,
    xp: beforeLordXP,
    totalXP: Number(game.state.player.totalXP) || beforeLordXP,
    rank: "S",
    overallRank: "S",
  };

  const vassalState = {
    id: "reward-vassal", name: "Reward Vassal", status: "loyal",
    hp: 100, maxHp: 100, unitMaxHp: 100, damage: 10,
    level: 1, xp: 0, totalXP: 0, sp: 0, rank: "F", overallRank: "F"
  };
  game.state.vassals = [...(game.state.vassals || []), vassalState];
  const vassal = {
    ...vassalState, vassal: true, vassalId: vassalState.id,
    _raidMemberType: "vassal"
  };

  const ordinary = simpleCombatant("weak-stack", {
    unitKey: "slime", stackRootId: "weak-stack", stackGroupId: "weak-stack"
  });
  const stronger = simpleCombatant("strong-stack", {
    unitKey: "slime", stackRootId: "strong-stack", stackGroupId: "strong-stack",
    count: 2, totalSize: 2, hp: 200, maxHp: 200, unitMaxHp: 100
  });
  game.state.units = [{ ...ordinary }, { ...stronger }];

  const defeatedPack = simpleCombatant("defeated-mob-pack", {
    count: 15, totalSize: 15, hp: 1500, maxHp: 1500, unitMaxHp: 100,
    damage: 1, baseXP: 4000, rank: "F", overallRank: "F"
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "weighted-world-kill-credit", mission: "demon_party_hunt" },
    attackerMembers: [lord, vassal, ordinary, stronger],
    defenderMembers: [defeatedPack],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });

  assert.equal(result.battleReport.winner, "attacker");
  assert.equal(result.battleReport.defenderDeaths, 15);
  const awards = result.battleReport.progressionAwards.attacker;
  assert.equal(awards.killsAvailable, 15);
  assert.equal(awards.killsAssigned, 15);
  assert.equal(awards.unassignedKills, 0);
  assert.equal(awards.xpAvailable, 3000);
  assert.ok(Math.abs(awards.xpAssigned - awards.xpAvailable) < 1e-8);

  const lordAward = awards.recipients.find(item => item.memberId === "player");
  const vassalAward = awards.recipients.find(item => item.memberId === vassalState.id);
  const ordinaryAward = awards.recipients.find(item => item.memberId === ordinary.id);
  const strongerAward = awards.recipients.find(item => item.memberId === stronger.id);
  assert.equal(lordAward.kills, 9, "the Demon Lord receives 60% of the 15 kill credits");
  assert.equal(lordAward.xp, 1800, "the Demon Lord receives 60% of the XP pool");
  assert.equal(vassalAward.xp, 480);
  assert.equal(strongerAward.xp, 480);
  assert.equal(ordinaryAward.xp, 240);
  assert.ok(vassalAward.kills > ordinaryAward.kills, "a Vassal's 2x role weight beats an equal-power ordinary stack");
  assert.ok(strongerAward.kills > ordinaryAward.kills, "higher pre-battle combat power receives more kills");
  assert.ok(lordAward.kills > vassalAward.kills && lordAward.xp > vassalAward.xp,
    "the surviving Demon Lord receives the lion's share");

  assert.equal(game.state.player.xp - beforeLordXP, lordAward.xp);
  assert.equal(awards.demonLordPassiveXP, 0, "the participating Demon Lord receives the 60% battle share, not an additional passive percentage");
  assert.equal(awards.demonLordPassiveKillCount, 0);
  assert.equal(game.state.vassals.find(item => item.id === vassalState.id).xp, vassalAward.totalOwnerXP);
  assert.equal(game.state.units.find(item => item.id === ordinary.id).xp, ordinaryAward.totalOwnerXP);
  assert.equal(game.state.units.find(item => item.id === stronger.id).xp, strongerAward.totalOwnerXP);
  for (const award of [lordAward, vassalAward, ordinaryAward, strongerAward]) {
    assert.ok(award.levelAfter > award.levelBefore, "world kill XP must use normal level progression");
    assert.ok(award.levelsGained > 0);
  }
  assert.equal(game.state.player.veterancyRecord.career.kills, lordAward.kills);
  assert.equal(game.state.vassals.find(item => item.id === vassalState.id).veterancyRecord.career.kills, vassalAward.kills);
  assert.equal(game.state.units.find(item => item.id === ordinary.id).veterancyRecord.career.kills, ordinaryAward.kills);
});

test("both sides credit the enemy losses they inflicted, including the losing side's survivors", () => {
  const game = createWorldState();
  let roll = 0;
  const random = () => {
    roll++;
    return roll === 3 || roll === 25 ? 0.01 : 0.5;
  };
  const attacker = simpleCombatant("winning-stack", {
    unitKey: "slime", stackRootId: "winning-stack", count: 20, totalSize: 20,
    hp: 2000, maxHp: 2000, unitMaxHp: 100, damage: 30, baseXP: 1000
  });
  const defender = simpleCombatant("losing-stack", {
    unitKey: "slime", stackRootId: "losing-stack", count: 20, totalSize: 20,
    hp: 2000, maxHp: 2000, unitMaxHp: 100, damage: 10, baseXP: 1000
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "two-sided-kill-credit", mission: "demon_party_hunt" },
    attackerMembers: [attacker],
    defenderMembers: [defender],
    targetKind: "party",
    mission: "demon_party_hunt",
    random
  });

  assert.equal(result.battleReport.winner, "attacker");
  assert.equal(result.battleReport.attackerDeaths, 1);
  assert.equal(result.battleReport.defenderDeaths, 1);
  assert.equal(result.battleReport.progressionAwards.attacker.killsAssigned, 1);
  assert.equal(result.battleReport.progressionAwards.defender.killsAssigned, 1);
  assert.ok(result.attackerRoster[0].xp > 0);
  assert.ok(result.defenderRoster[0].xp > 0,
    "the losing side's surviving stack still receives XP for the enemy unit it eliminated");
  assert.equal(result.attackerRoster[0].veterancyRecord.career.kills, 1);
  assert.equal(result.defenderRoster[0].veterancyRecord.career.kills, 1);
});

test("world battle XP advances creature evolution and mirrors one shared stack progression record", () => {
  const game = createWorldState();
  const root = simpleCombatant("world-slime-root", {
    unitKey: "slime", stackRootId: "world-slime-root", stackGroupId: "world-slime-root",
    count: 2, totalSize: 2, hp: 200, maxHp: 200, unitMaxHp: 100,
    damage: 500, level: 29, xp: 0, totalXP: 0, sp: 0
  });
  const fragment = {
    ...root, id: "world-slime-fragment", count: 1, totalSize: 1,
    hp: 100, maxHp: 100
  };
  game.state.units = [root, fragment];
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "world-slime-evolution", mission: "demon_party_hunt" },
    attackerMembers: [{ ...fragment }],
    defenderMembers: [simpleCombatant("evolution-xp-victim", { baseXP: 200000, damage: 1 })],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });

  assert.equal(result.battleReport.winner, "attacker");
  const savedRoot = game.state.units.find(unit => unit.id === root.id);
  const savedFragment = game.state.units.find(unit => unit.id === fragment.id);
  assert.ok(savedRoot.level >= 30);
  assert.equal(savedRoot.evolution, 1);
  assert.equal(savedRoot.unitKey, "slime_evo1");
  assert.ok(savedRoot.evolutionMilestones.includes(30));
  assert.ok(savedRoot.sp > 0 || Object.values(savedRoot.statInvestment || {}).some(value => Number(value) > 0));
  assert.equal(savedFragment.level, savedRoot.level);
  assert.equal(savedFragment.xp, savedRoot.xp);
  assert.equal(savedFragment.unitKey, savedRoot.unitKey);
  assert.equal(savedFragment.evolution, savedRoot.evolution);
  assert.equal(savedFragment.veterancyRecord.xp, savedRoot.veterancyRecord.xp);
});

test("world battle progression persists named adventurer levels and class skill unlocks", () => {
  const game = createWorldState();
  const previousCatalogue = window.GameSkillCatalogue;
  const catalogue = window.GameSkillSystem.build([
    { id: "world-reward-fighter", name: "World Reward Fighter", rank: "B", category: "Physical Fighter" }
  ]);
  window.GameSkillCatalogue = catalogue;

  try {
    const memberId = game.sourceParty.memberIds[0];
    const adventurer = game.registry.adventurers[memberId];
    adventurer.isAdventurer = true;
    adventurer.level = 1;
    adventurer.xp = 0;
    adventurer.totalXP = 0;
    adventurer.sp = 0;
    adventurer.hp = 100;
    adventurer.maxHp = 100;
    adventurer.damage = 1;
    adventurer.baseDamage = 1;
    adventurer.equipment = { weapon: { kind: "weapon", weaponType: "Martial Gauntlet", rating: 50000, rank: "S" } };
    adventurer.classProgression = {
      currentClassId: "world-reward-fighter", currentClassLevel: 1, characterLevel: 1,
      previousClasses: [], classUnlocks: [{ classId: "world-reward-fighter", level: 1 }],
      unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
    };
    const result = E.resolveWorldRaidBattle(game.state, {
      operation: { id: "world-adventurer-xp", mission: "demon_party_hunt" },
      attackerMembers: [{ ...adventurer }],
      defenderMembers: [simpleCombatant("adventurer-xp-victim", { baseXP: 20000, damage: 1 })],
      targetKind: "party",
      mission: "demon_party_hunt",
      random: () => 0.5
    });

    assert.equal(result.battleReport.winner, "attacker");
    const saved = game.registry.adventurers[memberId];
    assert.ok(saved.level > 1);
    assert.ok(saved.sp > 0 || Object.values(saved.statInvestment || {}).some(value => Number(value) > 0));
    assert.ok(saved.classProgression.unlockedSkills.length > 0);
    assert.equal(saved.xp, result.attackerRoster[0].xp);
    assert.equal(saved.totalXP, result.attackerRoster[0].totalXP);
    assert.equal(result.battleReport.progressionAwards.attacker.recipients[0].progressionType, "adventurer");
  } finally {
    window.GameSkillCatalogue = previousCatalogue;
  }
});

test("dead world-battle members receive no kill or XP credit when no survivor remains", () => {
  const game = createWorldState();
  let roll = 0;
  const random = () => {
    roll++;
    return roll >= 3 && roll <= 4 ? 0.01 : 0.5;
  };
  const attacker = simpleCombatant("dead-attacker", {
    unitKey: "slime", stackRootId: "dead-attacker"
  });
  const defender = simpleCombatant("dead-defender", {
    unitKey: "slime", stackRootId: "dead-defender"
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "world-no-survivors", mission: "demon_party_hunt" },
    attackerMembers: [attacker],
    defenderMembers: [defender],
    targetKind: "party",
    mission: "demon_party_hunt",
    random
  });

  assert.equal(result.battleReport.winner, null);
  assert.equal(result.attackerRoster[0].status, "dead");
  assert.equal(result.defenderRoster[0].status, "dead");
  for (const side of [result.battleReport.progressionAwards.attacker, result.battleReport.progressionAwards.defender]) {
    assert.equal(side.killsAvailable, 1);
    assert.equal(side.killsAssigned, 0);
    assert.equal(side.unassignedKills, 1);
    assert.equal(side.xpAssigned, 0);
    assert.equal(side.recipients.length, 0);
  }
  assert.equal(Number(result.attackerRoster[0].xp) || 0, 0);
  assert.equal(Number(result.defenderRoster[0].xp) || 0, 0);
});

test("an absent Demon Lord receives additive 2% passive XP for owned unit kills in his territory", () => {
  const game = createWorldState();
  game.state.player.xp = 0;
  game.state.player.totalXP = 0;
  const ownUnit = simpleCombatant("passive-home-stack", {
    unitKey: "slime", stackRootId: "passive-home-stack", stackGroupId: "passive-home-stack",
    count: 1, damage: 5000, hp: 100, maxHp: 100, unitMaxHp: 100,
    xp: 0, totalXP: 0
  });
  game.state.units = [{ ...ownUnit }];
  const beforeLordXP = game.state.player.xp;
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "passive-home-kills", mission: "demon_party_hunt" },
    attackerMembers: [{ ...ownUnit, _raidMemberType: "unit" }],
    defenderMembers: [simpleCombatant("passive-home-victims", {
      count: 3, totalSize: 3, hp: 300, maxHp: 300, unitMaxHp: 100,
      baseXP: 4000, damage: 1, rank: "F", overallRank: "F"
    })],
    targetKind: "party",
    mission: "demon_party_hunt",
    targetSite: {
      id: "lord-home", tileId: "lord-home-territory",
      ownerDemonLordId: game.state.player.id, name: "Lord Home"
    },
    random: () => 0.5
  });

  const awards = result.battleReport.progressionAwards.attacker;
  assert.equal(result.battleReport.defenderDeaths, 3);
  assert.equal(awards.killsAssigned, 3);
  assert.equal(awards.demonLordPassiveRate, 0.02);
  assert.equal(awards.demonLordPassiveKillCount, 3);
  assert.equal(awards.demonLordPassiveXP, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 3 * 0.02);
  assert.equal(game.state.player.xp - beforeLordXP, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 3 * 0.02);
  assert.equal(awards.recipients[0].kills, 3);
  assert.equal(game.state.units[0].veterancyRecord.career.kills, 3);
  assert.equal(game.state.player.veterancyRecord?.career?.kills || 0, 0,
    "the passive share must not generate Lord Veterancy");
  assert.ok(awards.recipients[0].xp > 0,
    "the unit keeps its full allocated kill XP; the Lord share is additive");
});

test("an absent Demon Lord receives 1% passive XP for owned unit kills outside his territory", () => {
  const game = createWorldState();
  game.state.player.xp = 0;
  game.state.player.totalXP = 0;
  const ownUnit = simpleCombatant("passive-field-stack", {
    unitKey: "slime", stackRootId: "passive-field-stack", stackGroupId: "passive-field-stack",
    damage: 5000, xp: 0, totalXP: 0
  });
  game.state.units = [{ ...ownUnit }];
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "passive-field-kills", mission: "demon_party_hunt" },
    attackerMembers: [{ ...ownUnit, _raidMemberType: "unit" }],
    defenderMembers: [simpleCombatant("passive-field-victim", {
      count: 2, totalSize: 2, hp: 200, maxHp: 200, unitMaxHp: 100,
      baseXP: 4000, damage: 1, rank: "F", overallRank: "F"
    })],
    targetKind: "party",
    mission: "demon_party_hunt",
    battleTileId: "foreign-world-territory",
    targetSite: {
      id: "foreign-dungeon", tileId: "foreign-world-territory",
      ownerDemonLordId: "another-demon-lord"
    },
    random: () => 0.5
  });

  const awards = result.battleReport.progressionAwards.attacker;
  assert.equal(awards.killsAssigned, 2);
  assert.equal(awards.demonLordPassiveRate, 0.01);
  assert.equal(awards.demonLordPassiveKillCount, 2);
  assert.equal(awards.demonLordPassiveXP, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 2 * 0.01);
  assert.equal(game.state.player.xp, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 2 * 0.01);
  assert.equal(game.state.player.veterancyRecord?.career?.kills || 0, 0);
});

test("an absent Demon Lord receives the same passive share from owned Vassal kills", () => {
  const game = createWorldState();
  game.state.player.xp = 0;
  game.state.player.totalXP = 0;
  const vassalRecord = {
    id: "passive-killer-vassal", name: "Passive Killer Vassal",
    status: "loyal", hp: 100, maxHp: 100, xp: 0, totalXP: 0,
    level: 1, rank: "F", overallRank: "F", sp: 0
  };
  game.state.vassals = [vassalRecord];
  const vassal = {
    ...vassalRecord, vassal: true, isVassal: true,
    vassalId: vassalRecord.id, _raidMemberType: "vassal",
    damage: 5000
  };
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "passive-vassal-kills", mission: "demon_party_hunt" },
    attackerMembers: [vassal],
    defenderMembers: [simpleCombatant("passive-vassal-victim", {
      count: 2, totalSize: 2, hp: 200, maxHp: 200, unitMaxHp: 100,
      baseXP: 4000, damage: 1, rank: "F", overallRank: "F"
    })],
    targetKind: "party",
    mission: "demon_party_hunt",
    targetSite: {
      id: "lord-vassal-home", tileId: "lord-vassal-home-territory",
      ownerDemonLordId: game.state.player.id
    },
    random: () => 0.5
  });

  const awards = result.battleReport.progressionAwards.attacker;
  assert.equal(awards.killsAssigned, 2);
  assert.equal(awards.demonLordPassiveRate, 0.02);
  assert.equal(awards.demonLordPassiveKillCount, 2);
  assert.equal(awards.demonLordPassiveXP, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 2 * 0.02);
  assert.equal(game.state.player.xp, E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 2 * 0.02);
  assert.equal(game.state.vassals[0].veterancyRecord.career.kills, 2);
});

test("external adventurer kills do not pay passive XP to the Demon Lord", () => {
  const game = createWorldState();
  game.state.player.xp = 0;
  game.state.player.totalXP = 0;
  const external = simpleCombatant("external-adventurer", {
    isAdventurer: true, isNamedAdventurer: true, faction: "order", damage: 5000
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "external-no-royalty", mission: "demon_party_hunt" },
    attackerMembers: [external],
    defenderMembers: [simpleCombatant("external-victim", {
      baseXP: 4000, damage: 1, rank: "F", overallRank: "F"
    })],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });

  assert.equal(result.battleReport.progressionAwards.attacker.killsAssigned, 1);
  assert.equal(result.battleReport.progressionAwards.attacker.demonLordPassiveXP, 0);
  assert.equal(game.state.player.xp, 0);
});
test("an explicit foreign Demon Lord ledger owner overrides generic Chaos territory flags", () => {
  const game = createWorldState();
  game.state.player.xp = 0;
  game.state.player.totalXP = 0;
  const ownUnit = simpleCombatant("passive-explicit-foreign-ledger", {
    unitKey: "slime", stackRootId: "passive-explicit-foreign-ledger",
    damage: 5000
  });
  game.state.units = [{ ...ownUnit }];
  game.state.world.territoryLedger.push({
    id: "foreign-chaos-holding", owner: "player", faction: "Chaos",
    demonLordOwned: true, ownerDemonLordId: "another-demon-lord"
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "passive-explicit-foreign-ledger", mission: "demon_party_hunt" },
    attackerMembers: [{ ...ownUnit, _raidMemberType: "unit" }],
    defenderMembers: [simpleCombatant("foreign-ledger-victim", {
      baseXP: 4000, rank: "F", overallRank: "F", damage: 1
    })],
    targetKind: "party", mission: "demon_party_hunt",
    battleTileId: "foreign-chaos-holding",
    random: () => 0.5
  });
  const awards = result.battleReport.progressionAwards.attacker;
  assert.equal(awards.demonLordPassiveRate, 0.01);
  assert.equal(awards.demonLordPassiveXP,
    E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" }) * 0.01);
});



test("default world dungeon guards use Human base damage and preferred weapons", () => {
  const game = createWorldState();
  const attacker = [{
    id: "baseline-attacker", name: "Baseline Adventurer", isAdventurer: true,
    race: "Human", species: "human", isHumanoid: true, canUseWeapons: true,
    baseDamage: 1, damage: 1, baseXP: 50,
    rank: "E", overallRank: "E", level: 1, hp: 65, maxHp: 65,
    role: "melee", className: "Swordsman", classRank: "F",
    equipment: { weapon: { kind: "weapon", weaponType: "Long Sword", rank: "F", rating: 1000 } }
  }];
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "human-template-guard-test", mission: "dungeon_clear" },
    attackerMembers: attacker,
    targetSite: { id: "default-garrison", tileId: "garrison", name: "Default Garrison", rank: "F" },
    targetKind: "dungeon",
    mission: "dungeon_clear",
    random: () => 0.5
  });
  const guardian = result.battleReport.powerBreakdown.defender.unitBreakdown[0];
  const expectedTank = {
    id: "expected-default-tank", className: "Tank", classRank: "F", rank: "F",
    overallRank: "F", role: "tank", isHumanoid: true, canUseWeapons: true,
    baseDamage: 1, damage: 1, equipment: {}
  };
  const preferredWeapon = E.assignPreferredWeaponLoadout(expectedTank);
  assert.ok(preferredWeapon, "the catalogue must assign a preferred F-rank Tank weapon");
  const expectedPower = (1 + E.weaponEffectiveRating(preferredWeapon) / 100);
  assert.equal(guardian.effectiveAttackPower, expectedPower,
    "default Tank garrison uses Human base 1 plus its actual preferred weapon as flat damage");
  assert.equal(guardian.equipmentMultiplier, 1,
    "the weapon is not counted a second time as generic equipment");
  assert.equal(guardian.equipmentMultiplier, 1,
    "the weapon is not counted a second time as generic equipment");
});

test("world autobattler preserves composite power and floors attack at universal Basic Attack", () => {
  const game = createWorldState();
  const lord = {
    id: "player", name: "Demon Lord", isDemonLord: true,
    race: "Demon Lord", raceChosen: false,
    baseDamage: 5, damage: 5, rank: "E", overallRank: "E", level: 3,
    isHumanoid: true, canUseWeapons: true, hp: 100, maxHp: 100,
    stats: { Body: "E", Magic: "E", Knowledge: "E", Creation: "E", Alchemy: "E" },
    statInvestment: { Body: 10, Magic: 10 }, activeSkills: [],
    equipment: {}
  };
  const noSkill = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "lord-basic-floor", mission: "dungeon_clear" },
    attackerMembers: [lord],
    defenderMembers: [{ id: "target-guard", name: "Target Guard", baseDamage: 1, damage: 1, hp: 65, maxHp: 65, rank: "E", overallRank: "E", level: 1 }],
    targetSite: { id: "target", tileId: "target", name: "Target", rank: "E" },
    targetKind: "party", mission: "dungeon_clear", random: () => 0.5
  });
  const floorBreakdown = noSkill.battleReport.powerBreakdown.attacker.unitBreakdown[0];
  assert.ok(floorBreakdown.basicAttackFloor > 0,
    "a skill-less E-rank Demon Lord contributes its base-damage Basic Attack");
  assert.equal(floorBreakdown.effectiveAttackPower, floorBreakdown.basicAttackFloor,
    "without an offensive skill, attack contribution equals the basic floor");
  assert.ok(floorBreakdown.levelMultiplier >= 1 && floorBreakdown.rankMultiplier >= 1,
    "character-level and overall-rank multipliers remain in the composite power formula");
  assert.ok(floorBreakdown.statPowerMultiplier >= 1 && floorBreakdown.skillMultiplier >= 1,
    "stat and skill multipliers remain in the composite power formula");

  lord.race = "human";
  lord.demonLordRace = "human";
  lord.raceChosen = true;
  lord.stats.Body = "D";
  lord.stats.Magic = "D";
  lord.equipment = { staff: { kind: "staff", weaponType: "Staff", rank: "F", rating: 1000 } };
  const withRacialSkills = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "lord-racial-unlocks", mission: "dungeon_clear" },
    attackerMembers: [lord],
    defenderMembers: [{ id: "target-guard-2", name: "Target Guard", baseDamage: 1, damage: 1, hp: 65, maxHp: 65, rank: "E", overallRank: "E", level: 1 }],
    targetSite: { id: "target-2", tileId: "target-2", name: "Target", rank: "E" },
    targetKind: "party", mission: "dungeon_clear", random: () => 0.5
  });
  const unlocked = withRacialSkills.battleReport.powerBreakdown.attacker.unitBreakdown[0];
  assert.ok(unlocked.effectiveAttackPower > floorBreakdown.effectiveAttackPower,
    "Body-rank-unlocked Demon Lord physical skills can exceed the basic floor");
  assert.ok(unlocked.effectiveAttackPower >= unlocked.basicAttackFloor,
    "skill-derived attack never falls below the Basic Attack floor");
  assert.ok(unlocked.basicAttackFloor > 0,
    "the floor remains present after racial skill unlocks");

  const staffLord = {
    ...lord, race: "human", raceChosen: true, isDemonLord: true, role: "mage",
    stats: { Body: "E", Magic: "D", Knowledge: "E", Creation: "E", Alchemy: "E" },
    baseDamage: 1, damage: 1, baseSpellDamage: 5, activeSkills: [],
    equipment: { staff: { kind: "staff", weaponType: "Staff", rank: "F", rating: 0 } }
  };
  const staffLow = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "staff-basic-low", mission: "dungeon_clear" },
    attackerMembers: [staffLord],
    defenderMembers: [{ id: "staff-target-1", name: "Target Guard", baseDamage: 1, damage: 1, hp: 65, maxHp: 65, rank: "E", overallRank: "E", level: 1 }],
    targetSite: { id: "staff-target-a", tileId: "staff-target-a", name: "Target", rank: "E" },
    targetKind: "party", mission: "dungeon_clear", random: () => 0.5
  });
  staffLord.equipment = { staff: { kind: "staff", weaponType: "Staff", rank: "F", rating: 1000 } };
  const staffHigh = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "staff-basic-high", mission: "dungeon_clear" },
    attackerMembers: [staffLord],
    defenderMembers: [{ id: "staff-target-2", name: "Target Guard", baseDamage: 1, damage: 1, hp: 65, maxHp: 65, rank: "E", overallRank: "E", level: 1 }],
    targetSite: { id: "staff-target-b", tileId: "staff-target-b", name: "Target", rank: "E" },
    targetKind: "party", mission: "dungeon_clear", random: () => 0.5
  });
  const staffLowBreakdown = staffLow.battleReport.powerBreakdown.attacker.unitBreakdown[0];
  const staffHighBreakdown = staffHigh.battleReport.powerBreakdown.attacker.unitBreakdown[0];
  assert.equal(staffLowBreakdown.effectiveAttackPower, staffHighBreakdown.effectiveAttackPower,
    "staff rating does not add flat weapon damage or a Basic Attack damage multiplier");
  assert.equal(staffLowBreakdown.basicAttackFloor, staffHighBreakdown.basicAttackFloor);
});

test("world raid power calculation uses each rival combatant's own stat and equipment profile", () => {
  const game = createWorldState();
  const highInvestment = simpleCombatant("high-investment-creature", {
    unitKey: "slime", _raidMemberType: "unit",
    stats: { Power: "A", Magic: "C" },
    statRanks: { Power: "A", Magic: "C" },
    statInvestment: { Power: 45, Magic: 12 },
    statProgress: { Power: 7 }, statPoints: { Power: 45 },
    allocatedStats: { Power: 45 }, attributes: { Magic: 12 },
    baseStats: { Power: 25, Magic: 18 },
    baseDamage: 30, baseSpellDamage: 16, defense: 24,
    equipment: { weapon: { kind: "weapon", weaponType: "Sword", rating: 400 } }
  });
  const lowInvestment = simpleCombatant("low-investment-creature", {
    unitKey: "rat", _raidMemberType: "unit",
    stats: { Power: "F", Magic: "F" },
    statRanks: { Power: "F", Magic: "F" },
    statInvestment: { Power: 0, Magic: 0 },
    statProgress: { Power: 0 }, statPoints: { Power: 0 },
    allocatedStats: { Power: 0 }, attributes: { Magic: 0 },
    baseStats: { Power: 8, Magic: 6 },
    baseDamage: 4, baseSpellDamage: 0, defense: 1,
    equipment: {}
  });
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "per-member-stat-profile", mission: "demon_party_hunt" },
    attackerMembers: [highInvestment, lowInvestment],
    defenderMembers: [simpleCombatant("profile-test-defender", { damage: 1 })],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  const entries = result.battleReport.powerBreakdown.attacker.unitBreakdown;
  assert.equal(entries.length, 2);
  const high = entries.find(entry => entry.id === highInvestment.id);
  const low = entries.find(entry => entry.id === lowInvestment.id);
  assert.ok(high && low);
  const highPowerStat = high.statBreakdown.find(item => item.stat === "Power");
  const lowPowerStat = low.statBreakdown.find(item => item.stat === "Power");
  assert.equal(highPowerStat.statRank, "A");
  assert.equal(highPowerStat.investedPoints, 45);
  assert.equal(lowPowerStat.statRank, "F");
  assert.equal(lowPowerStat.investedPoints, 0);
  assert.ok(high.effectiveAttackPower > low.effectiveAttackPower);
  assert.ok(high.power > low.power);

  const savedHigh = result.attackerRoster.find(member => member.id === highInvestment.id);
  assert.deepEqual(savedHigh.statRanks, highInvestment.statRanks);
  assert.deepEqual(savedHigh.statInvestment, highInvestment.statInvestment);
  assert.deepEqual(savedHigh.statProgress, highInvestment.statProgress);
  assert.deepEqual(savedHigh.baseStats, highInvestment.baseStats);
  assert.deepEqual(savedHigh.equipment, highInvestment.equipment);
});

test("rival-owned unit and Vassal passive kill XP is credited to the exact absent Lord", () => {
  const game = createWorldState();
  const rival = {
    id: "rival-demon-lord:passive-owner", name: "Rival Owner",
    status: "active", hp: 500, maxHp: 500, xp: 0, totalXP: 0,
    homeTerritoryId: "rival-home"
  };
  const ownUnit = simpleCombatant("rival-passive-unit", {
    unitKey: "slime", _raidMemberType: "unit", ownerDemonLordId: rival.id,
    stackRootId: "rival-passive-unit", stackGroupId: "rival-passive-unit",
    damage: 5000, xp: 0, totalXP: 0
  });
  const ownVassal = simpleCombatant("rival-passive-vassal", {
    _raidMemberType: "vassal", vassal: true, isVassal: true,
    vassalId: "rival-passive-vassal", ownerDemonLordId: rival.id,
    damage: 5000, xp: 0, totalXP: 0
  });
  const victims = [
    simpleCombatant("rival-passive-victim-1", { baseXP: 4000, rank: "F", overallRank: "F", damage: 1 }),
    simpleCombatant("rival-passive-victim-2", { baseXP: 4000, rank: "F", overallRank: "F", damage: 1 })
  ];
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "rival-passive-kill-credit", mission: "demon_party_hunt" },
    attackerMembers: [ownUnit, ownVassal],
    defenderMembers: victims,
    targetKind: "party",
    mission: "demon_party_hunt",
    targetSite: { id: "rival-home-site", tileId: "rival-home", ownerDemonLordId: rival.id },
    resolveDemonLordOwner: id => id === rival.id ? rival : null,
    random: () => 0.5
  });
  const awards = result.battleReport.progressionAwards.attacker;
  const killXP = E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" });
  const expected = killXP * 2 * 0.02;

  assert.equal(awards.demonLordPassiveRate, 0.02);
  assert.equal(awards.demonLordPassiveKillCount, 2);
  assert.equal(awards.demonLordPassiveXP, expected);
  assert.deepEqual(awards.demonLordPassiveAwards.map(item => ({
    ownerId: item.ownerId, xp: item.xp, kills: item.kills, rate: item.rate
  })), [{ ownerId: rival.id, xp: expected, kills: 2, rate: 0.02 }]);
  assert.equal(rival.xp, expected);
  assert.equal(rival.totalXP, expected);
  assert.equal(game.state.player.xp, 0,
    "an absent rival owner must not have passive XP redirected to the player");
  assert.equal(rival.veterancyRecord?.career?.kills || 0, 0,
    "passive XP must not create Demon Lord Veterancy events");
  assert.equal(result.attackerRoster.find(member => member.id === ownUnit.id).veterancyRecord.career.kills > 0, true,
    "the participating units still receive their ordinary Veterancy kill credit");
});

test("rival passive XP is 1% outside home territory and is suppressed when that Lord participates", () => {
  const game = createWorldState();
  const rivalId = "rival-demon-lord:passive-rate";
  const rival = {
    id: rivalId, status: "active", hp: 500, maxHp: 500,
    xp: 0, totalXP: 0, homeTerritoryId: "rival-home"
  };
  const unit = simpleCombatant("rival-rate-unit", {
    _raidMemberType: "unit", ownerDemonLordId: rivalId,
    stackRootId: "rival-rate-unit", damage: 5000
  });
  const victim = () => simpleCombatant("rival-rate-victim", {
    baseXP: 4000, rank: "F", overallRank: "F", damage: 1
  });
  const outside = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "rival-passive-outside", mission: "demon_party_hunt" },
    attackerMembers: [unit], defenderMembers: [victim()],
    targetKind: "party", mission: "demon_party_hunt",
    targetSite: { id: "foreign-site", tileId: "foreign-territory", ownerDemonLordId: "another-lord" },
    resolveDemonLordOwner: id => id === rivalId ? rival : null,
    random: () => 0.5
  });
  const baseKillXP = E.calculateKillXP({ baseXP: 4000, rank: "F", overallRank: "F" });
  assert.equal(outside.battleReport.progressionAwards.attacker.demonLordPassiveRate, 0.01);
  assert.equal(rival.xp, baseKillXP * 0.01);

  const beforeParticipationXP = rival.xp;
  const participatingLeader = simpleCombatant(rivalId, {
    isDemonLord: true, _raidMemberType: "demon_lord",
    role: "demon_lord", damage: 5000, rank: "B", overallRank: "B",
    xp: rival.xp, totalXP: rival.totalXP
  });
  const participating = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "rival-owner-participates", mission: "demon_party_hunt" },
    attackerMembers: [participatingLeader, unit], defenderMembers: [victim()],
    targetKind: "party", mission: "demon_party_hunt",
    targetSite: { id: "rival-home-site", tileId: "rival-home", ownerDemonLordId: rivalId },
    resolveDemonLordOwner: id => id === rivalId ? rival : null,
    random: () => 0.5
  });
  assert.equal(participating.battleReport.progressionAwards.attacker.demonLordPassiveXP, 0);
  assert.equal(participating.battleReport.progressionAwards.attacker.demonLordPassiveKillCount, 0);
  assert.equal(rival.xp, beforeParticipationXP,
    "a participating Lord must not receive a second, passive share");
});

test("rival creature evolution is deferred until its owning simulation turn", () => {
  const game = createWorldState();
  const rivalId = "rival-demon-lord:evolution-owner";
  const unit = simpleCombatant("rival-evolving-slime", {
    unitKey: "slime", _raidMemberType: "unit", ownerDemonLordId: rivalId,
    deferCreatureEvolution: true,
    stackRootId: "rival-evolving-slime", stackGroupId: "rival-evolving-slime",
    count: 1, totalSize: 1, hp: 100, maxHp: 100, unitMaxHp: 100,
    damage: 500, level: 29, xp: 0, totalXP: 0, sp: 0
  });
  game.state.units = [{ ...unit, deferCreatureEvolution: undefined }];
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "rival-deferred-evolution", mission: "demon_party_hunt" },
    attackerMembers: [unit],
    defenderMembers: [simpleCombatant("rival-evolution-xp-victim", { baseXP: 200000, damage: 1 })],
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => 0.5
  });
  const afterBattle = result.attackerRoster[0];
  assert.ok(afterBattle.level >= 30);
  assert.equal(afterBattle.unitKey, "slime",
    "the world battle retains the actual current creature form until the owner's normal turn");
  assert.equal(afterBattle.evolution, 0);
  assert.equal(afterBattle.evolutionMilestones, undefined);

  const savedXP = afterBattle.xp;
  const savedTotalXP = afterBattle.totalXP;
  const savedSP = afterBattle.sp;
  const savedVeterancy = structuredClone(afterBattle.veterancyRecord);
  game.state.world.isRivalDemonLordSimulation = true;
  game.state.units = [{ ...afterBattle, deferCreatureEvolution: undefined }];
  E.prepareRivalDemonLordSimulationState(game.state, "oni");
  const evolved = E.advanceRivalDemonLordUnitEvolutions(game.state);
  assert.equal(evolved.groupsEvolved, 1);
  assert.equal(game.state.units[0].unitKey, "slime_evo1");
  assert.equal(game.state.units[0].level, afterBattle.level);
  assert.equal(game.state.units[0].xp, savedXP);
  assert.equal(game.state.units[0].totalXP, savedTotalXP);
  assert.equal(game.state.units[0].sp, savedSP);
  assert.deepEqual(game.state.units[0].veterancyRecord, savedVeterancy);

  E.hydrateRivalDemonLordRaidProfiles(game.state);
  assert.equal(game.state.units[0].name, "Gelatinous Mass");
  assert.notEqual(game.state.units[0].deferRaidProfile, true);
});

function registerTestStoryAdventurer(game, damage = 0) {
  const characterId = game.sourceParty.memberIds[0];
  const character = game.registry.adventurers[characterId];
  character.storyCharacterKey = "test_story_character";
  character.status = "active";
  character.availableForAdventure = true;
  game.registry.storyCharacters = game.registry.storyCharacters || {};
  game.registry.storyCharacters.test_story_character = characterId;
  return simpleCombatant(characterId, {
    name: "Test Story Character",
    damage,
    isAdventurer: true,
    isNamedAdventurer: true,
    storyCharacterKey: "test_story_character",
    partyId: game.sourceParty.id,
    countryId: "source"
  });
}

function registerTestPartyCompanion(game, damage = 0) {
  const characterId = game.sourceParty.memberIds[1];
  const character = game.registry.adventurers[characterId];
  character.status = "active";
  character.availableForAdventure = true;
  return simpleCombatant(characterId, {
    name: "Ordinary Named Adventurer",
    damage,
    isAdventurer: true,
    isNamedAdventurer: true,
    partyId: game.sourceParty.id,
    countryId: "source"
  });
}

function resolveStoryAutobattle({ turn = 1, storySide = "defender", storyDamage = 0,
  opponentDamage = 80, includeCompanion = false, randomRolls = null } = {}) {
  const game = createWorldState();
  game.state.meta.turn = turn;
  const story = registerTestStoryAdventurer(game, storyDamage);
  const companion = includeCompanion ? registerTestPartyCompanion(game, 0) : null;
  const storySideMembers = companion ? [story, companion] : [story];
  const opponent = simpleCombatant("story-protection-opponent", { damage: opponentDamage });
  const attackerMembers = storySide === "attacker" ? storySideMembers : [opponent];
  const defenderMembers = storySide === "defender" ? storySideMembers : [opponent];
  let randomIndex = 0;
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "story-protection-" + turn + "-" + storySide + "-" + opponentDamage, mission: "demon_party_hunt" },
    attackerMembers,
    defenderMembers,
    targetKind: "party",
    mission: "demon_party_hunt",
    random: () => {
      if (randomRolls && randomIndex < randomRolls.length) return randomRolls[randomIndex++];
      randomIndex++;
      return randomIndex <= 2 ? 0.5 : 0;
    }
  });
  return { game, story, companion, result };
}

test("first-year autobattles protect registered story characters in victory, draw, and serious defeat without forcing escape", () => {
  const victory = resolveStoryAutobattle({
    storySide: "attacker", storyDamage: 15, opponentDamage: 10
  });
  assert.equal(victory.result.battleReport.winner, "attacker");
  assert.equal(victory.result.attackerRoster[0].status, "active");
  assert.ok(victory.result.attackerRoster[0].hp < victory.result.attackerRoster[0].maxHp,
    "ordinary world-autobattle HP loss still applies");
  assert.ok(!victory.result.attackerDeaths.includes(victory.story.id));

  const draw = resolveStoryAutobattle({
    storySide: "attacker", storyDamage: 10, opponentDamage: 10
  });
  assert.equal(draw.result.battleReport.outcome, "Draw");
  assert.equal(draw.result.attackerRoster[0].status, "active");
  assert.ok(draw.result.attackerRoster[0].hp < draw.result.attackerRoster[0].maxHp);
  assert.ok(!draw.result.attackerDeaths.includes(draw.story.id));

  const seriousDefeat = resolveStoryAutobattle({
    storySide: "defender", storyDamage: 5, opponentDamage: 30, includeCompanion: true,
    randomRolls: [0.5, 0.5, 0.5, 0.5, 0.99, 0, 0.5, 0, 0, 0]
  });
  assert.equal(seriousDefeat.result.battleReport.defenderOutcome, "Defeat");
  const savedStory = seriousDefeat.result.defenderRoster.find(member => member.id === seriousDefeat.story.id);
  const ordinary = seriousDefeat.result.defenderRoster.find(member => member.id === seriousDefeat.companion.id);
  assert.equal(savedStory.status, "active", "serious defeat uses the ordinary damage calculation but cannot kill the story character");
  assert.ok(savedStory.hp > savedStory.maxHp * 0.05, "serious defeat does not force the story character to flee at 5% HP");
  assert.ok(savedStory.injuries.length > 0, "the ordinary injury chance remains active");
  assert.ok(!seriousDefeat.result.defenderDeaths.includes(seriousDefeat.story.id));
  assert.equal(ordinary.status, "dead", "a non-story named Adventurer still follows normal casualty calculations");
  assert.ok(seriousDefeat.result.defenderDeaths.includes(seriousDefeat.companion.id));
});

test("Crushing Defeat and Wipe force registered story characters on either side to escape with severe injuries", () => {
  for (const storySide of ["attacker", "defender"]) {
    for (const severity of ["Crushing Defeat", "Wipe"]) {
      const opponentDamage = severity === "Wipe" ? 80 : 40;
      const battle = resolveStoryAutobattle({
        storySide, storyDamage: 0, opponentDamage, includeCompanion: true
      });
      const sideRoster = storySide === "attacker" ? battle.result.attackerRoster : battle.result.defenderRoster;
      const sideDeaths = storySide === "attacker" ? battle.result.attackerDeaths : battle.result.defenderDeaths;
      const storyResult = sideRoster.find(member => member.id === battle.story.id);
      const ordinaryResult = sideRoster.find(member => member.id === battle.companion.id);
      const sideOutcome = storySide === "attacker"
        ? battle.result.battleReport.attackerOutcome
        : battle.result.battleReport.defenderOutcome;
      assert.equal(sideOutcome, severity, storySide + " side should receive the expected defeat tier");
      assert.equal(storyResult.status, "escaped");
      assert.ok(storyResult.hp > 0 && storyResult.hp <= storyResult.maxHp * 0.05,
        "the fleeing story character must have no more than 5% HP");
      assert.ok(storyResult.injuries.some(injury => /severe/i.test(injury.description)));
      assert.ok(storyResult.wounds.some(wound => wound.size === "severe"));
      assert.ok(!sideDeaths.includes(battle.story.id));
      assert.equal(ordinaryResult.status, "dead", "the ordinary party member still receives the wipe/defeat casualty");
      assert.ok(sideDeaths.includes(battle.companion.id));
      const canonicalStory = battle.game.registry.adventurers[battle.story.id];
      assert.equal(canonicalStory.status, "active");
      assert.equal(canonicalStory.availableForAdventure, true);
    }
  }
});

test("all nine canonical registered story Adventurers receive first-year world-autobattle protection", () => {
  const expectedStoryKeys = [
    "vlad_soara", "holo_william", "sung_jin_woo", "cellinia_texas",
    "long_haochen", "tang_san", "ryomen_sukuna", "lappland_saluzzo", "leon_kennedy"
  ];
  for (let index = 0; index < expectedStoryKeys.length; index++) {
    const key = expectedStoryKeys[index];
    const state = E.createInitialState({
      id: "all-story-protection-" + key, country: "Story Test", countryId: "story-test", lat: 0, lng: 0
    });
    E.initializeAdventurerWorld(state, [
      { id: "story-russia", name: "Russian Realm", origin: "Russian", startingAdventurerPopulation: 200000 },
      { id: "story-japan", name: "Japanese Realm", origin: "Japanese", startingAdventurerPopulation: 200000 },
      { id: "story-korea", name: "Korean Realm", origin: "Korean", startingAdventurerPopulation: 200000 },
      { id: "story-italy", name: "Italian Realm", origin: "Italian", startingAdventurerPopulation: 200000 },
      { id: "story-old-english", name: "Old English Realm", origin: "Old English", startingAdventurerPopulation: 200000 }
    ]);
    state.meta.turn = 1095;
    const registry = state.world.order.namedAdventurers;
    assert.deepEqual(Object.keys(registry.storyCharacters).sort(), expectedStoryKeys.slice().sort(),
      "the canonical registry contains the complete nine-character story roster");
    const storyId = registry.storyCharacters[key];
    const canonical = registry.adventurers[storyId];
    assert.ok(canonical, key + " resolves to its canonical persistent Adventurer");
    assert.equal(canonical.storyCharacterKey, key);
    canonical.status = "active";
    canonical.availableForAdventure = true;
    canonical.hp = Math.max(1, Number(canonical.maxHp) || Number(canonical.hp) || 30);
    canonical.maxHp = Math.max(1, Number(canonical.maxHp) || canonical.hp);

    const storyMember = { ...canonical, count: 1 };
    const opponent = simpleCombatant("story-protection-boss-" + key, {
      name: "Overwhelming Test Opponent", damage: 100000, baseDamage: 100000,
      level: 100, rank: "SSR", overallRank: "SSR", hp: 100000, maxHp: 100000
    });
    const storyIsAttacker = index % 2 === 0;
    const attackerMembers = storyIsAttacker ? [storyMember] : [opponent];
    const defenderMembers = storyIsAttacker ? [opponent] : [storyMember];
    const result = E.resolveWorldRaidBattle(state, {
      operation: { id: "all-story-protection-" + key, mission: "demon_party_hunt" },
      attackerMembers, defenderMembers,
      targetKind: "party", mission: "demon_party_hunt",
      random: () => 0
    });
    const storyRoster = storyIsAttacker ? result.attackerRoster : result.defenderRoster;
    const storyDeaths = storyIsAttacker ? result.attackerDeaths : result.defenderDeaths;
    const storyOutcome = storyIsAttacker
      ? result.battleReport.attackerOutcome
      : result.battleReport.defenderOutcome;
    const saved = storyRoster.find(member => member.id === storyId);
    assert.equal(storyOutcome, "Wipe", key + " test battle should be a full wipe");
    assert.ok(saved, key + " is present in the resolved roster");
    assert.equal(saved.status, "escaped", key + " escapes rather than dying in a first-year wipe");
    assert.ok(saved.hp > 0 && saved.hp <= saved.maxHp * 0.05,
      key + " retains positive HP at no more than five percent maximum HP");
    assert.ok(saved.injuries.some(injury => /severe/i.test(injury.description)),
      key + " receives the required severe escape injury");
    assert.ok(!storyDeaths.includes(storyId), key + " is excluded from the death settlement");
    assert.equal(registry.adventurers[storyId].status, "active",
      key + " remains alive in the canonical registry after escape");
    assert.equal(registry.adventurers[storyId].availableForAdventure, true,
      key + " becomes available after escaping");
  }
});

test("first-year protection ends after turn 1,095 and does not protect ordinary named Adventurers", () => {
  const lastProtectedTurn = resolveStoryAutobattle({
    turn: 1095, storySide: "defender", storyDamage: 0, opponentDamage: 80, includeCompanion: true
  });
  assert.equal(lastProtectedTurn.result.battleReport.defenderOutcome, "Wipe");
  assert.equal(lastProtectedTurn.result.defenderRoster.find(member => member.id === lastProtectedTurn.story.id).status, "escaped");
  assert.equal(lastProtectedTurn.result.defenderRoster.find(member => member.id === lastProtectedTurn.companion.id).status, "dead");

  const firstUnprotectedTurn = resolveStoryAutobattle({
    turn: 1096, storySide: "defender", storyDamage: 0, opponentDamage: 80, includeCompanion: true
  });
  assert.equal(firstUnprotectedTurn.result.battleReport.defenderOutcome, "Wipe");
  assert.equal(firstUnprotectedTurn.result.defenderRoster.find(member => member.id === firstUnprotectedTurn.story.id).status, "dead");
  assert.ok(firstUnprotectedTurn.result.defenderDeaths.includes(firstUnprotectedTurn.story.id));
});

test("a player-controlled dungeon combat can still kill a registered story character during the first year", () => {
  const game = createWorldState();
  game.state.meta.turn = 1095;
  const storyCharacterId = game.sourceParty.memberIds[0];
  const story = game.registry.adventurers[storyCharacterId];
  story.storyCharacterKey = "test_story_character";
  game.registry.storyCharacters = game.registry.storyCharacters || {};
  game.registry.storyCharacters.test_story_character = storyCharacterId;

  E.startCombat(game.state, "Player-controlled story character death test", {
    adventurers: [story],
    partySize: 1
  });
  const target = game.state.combat.enemies.find(member => member.id === storyCharacterId);
  assert.ok(target, "the registered story character must be present as a tactical dungeon combatant");
  for (const enemy of game.state.combat.enemies) {
    enemy.status = "escaped";
    enemy.hp = Math.max(1, enemy.hp);
  }
  target.status = "defeated";
  target.hp = 0;
  E.endBattle(game.state);

  assert.equal(game.registry.adventurers[storyCharacterId].status, "dead",
    "the first-year autobattle protection must not intercept player-controlled dungeon death settlement");
});
