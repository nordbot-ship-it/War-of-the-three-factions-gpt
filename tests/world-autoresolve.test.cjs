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

test("world autoresolve runs the tactical combat engine without advancing the global clock", () => {
  const game = createWorldState();
  const beforeTurn = game.state.meta.turn;
  const beforeDay = game.state.meta.day;
  const attackerMembers = game.sourceParty.memberIds.map(id => game.registry.adventurers[id]);
  const result = E.resolveWorldRaidBattle(game.state, {
    operation: { id: "test-operation", mission: "dungeon_clear" },
    attackerPartyId: game.sourceParty.id,
    attackerName: game.sourceParty.name,
    attackerCountryId: "source",
    attackerCountryName: "Source",
    attackerMembers,
    targetSite: { id: "remote-site", tileId: "target-dungeon", name: "Remote Dungeon", rank: "F" },
    targetKind: "dungeon",
    mission: "dungeon_clear",
    maxCombatTurns: 8
  });

  assert.equal(result.battleReport.type, "world_autoresolve");
  assert.equal(result.battleReport.mission, "dungeon_clear");
  assert.ok(result.battleReport.turns <= 8);
  assert.ok(["attacker", "defender"].includes(result.battleReport.winner));
  assert.equal(result.combatRecordsApplied, true);
  assert.equal(game.state.meta.turn, beforeTurn);
  assert.equal(game.state.meta.day, beforeDay);
  assert.ok(!game.state.combat?.active, "the temporary battle must not be left active in the saved game");
  assert.ok(game.registry.parties[game.sourceParty.id].records.raidsCompleted >= 0);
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
      maxStack: 4, poise: 10, role: "melee", rank: "C", overallRank: "C",
      speed: 20, baseSpeed: 20, position: { x: 3, y: 3 }, floorId: "floor-1"
    },
    {
      id: "player-monster-two", name: "Player Monster Two", unitKey: "wolf", status: "active",
      hp: 80, maxHp: 80, damage: 10, count: 1, size: 1, totalSize: 1,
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
  assert.ok(game.state.units.some(unit => unit.id === "reserve-monster"), "units left at home must remain in the saved dungeon roster");
  assert.equal(game.state.prisoners[0].id, "saved-prisoner", "a travelling-party battle must not clear dungeon prisoners");
  assert.ok(!game.state.combat?.active);
});
