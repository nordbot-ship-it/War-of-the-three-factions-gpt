const test = require("node:test");
const assert = require("node:assert/strict");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function spyCombat() {
  const state = E.createInitialState({ id: "spy-recon-test", country: "Test", lat: 0, lng: 0 });
  E.startCombat(state, "Rogue spy reconnaissance", { partySize: 4 });
  const battle = state.combat;
  battle.playerPosition = { x: battle.mapWidth - 1, y: battle.mapHeight - 1 };
  state.player.position = { ...battle.playerPosition };
  battle.coreUnit.position = { x: battle.mapWidth - 1, y: battle.mapHeight - 2 };
  battle.partyState.leaderId = null;
  const scout = battle.enemies.find(member => member.role === "rogue");
  assert.ok(scout, "the four-person invading stack contains a rogue");
  for (const unit of state.units) {
    unit.status = "defeated";
    unit.hp = 0;
  }
  return { state, battle, scout, home: { ...scout.position } };
}

test("an invading rogue splits from its stack, enters Spy mode, and shares room intelligence on return", () => {
  const { state, battle, scout, home } = spyCombat();
  state.dungeon.rooms.push(
    { id: "spy-trap-test", floorId: battle.floorId, template: "trap_spikes", name: "Tripwire Trap", x: home.x, y: home.y, blocking: false },
    { id: "spy-hidden-loot-test", floorId: battle.floorId, template: "secret_loot", name: "Hidden Cache", x: home.x, y: home.y, hidden: true, blocking: false }
  );
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }

  const mission = scout.spyMission;
  assert.ok(mission, "the AI assigned an autonomous Spy mission; mode="+battle.partyState.mode+" retreat="+battle.partyState.retreatReason+" logs="+battle.log.slice(0,8).join(" | ")+" rogue="+JSON.stringify({status:scout.status,retreating:scout.retreating,role:scout.role,stackIndex:scout.stackIndex,position:scout.position})+" rooms="+state.dungeon.rooms.filter(room=>room.floorId===battle.floorId).length);
  assert.equal(scout.orders, "spy");
  assert.equal(scout.stealthActive, true);
  assert.equal(scout.stealthSource, "recon");
  assert.equal(scout.cannotAttackUntilStanceEnds, true);
  assert.ok(mission.reports.some(report => report.type === "trap" && report.id === "spy-trap-test"));
  assert.ok(mission.reports.some(report => report.type === "loot" && report.id === "spy-hidden-loot-test"));
  assert.ok(mission.reports.some(report => report.type === "hidden_room" && report.id === "spy-hidden-loot-test"));

  // Put the scout at the current stack location to isolate the return/share
  // transition from pathfinding, which is covered by the live movement loop.
  const peers = battle.enemies.filter(member => mission.homeMemberIds.includes(member.id) && member.status === "active");
  assert.ok(peers.length > 0, "the original stack members remain available");
  scout.position = { ...peers[0].position };
  mission.state = "returning";
  E.nextBattleTurn(state);

  assert.equal(mission.state, "returned");
  assert.equal(scout.stealthActive, false);
  assert.equal(scout.stealthSource, null);
  assert.equal(scout.cannotAttackUntilStanceEnds, false);
  assert.equal(scout.orders, "guard");
  assert.ok(battle.partyState.knownTraps.some(report => report.id === "spy-trap-test"));
  assert.ok(battle.partyState.knownLoot.some(report => report.id === "spy-hidden-loot-test"));
  assert.ok(battle.partyState.knownHiddenRooms.some(report => report.id === "spy-hidden-loot-test"));
  assert.ok(battle.partyState.sharedIntel.some(report => report.id === "spy-trap-test"));
  assert.ok(peers.some(member => (member.sharedIntel || []).some(report => report.id === "spy-hidden-loot-test")));
});

test("a Spy can detect a stealthed enemy using the existing rank and stat detection rules", () => {
  const { state, battle, scout } = spyCombat();
  const originalRandom = Math.random;
  try {
    Math.random = () => 0.5;
    E.nextBattleTurn(state);
  } finally {
    Math.random = originalRandom;
  }
  assert.ok(scout.spyMission, "Spy mission should be active before introducing the hidden target");
  scout.spyMission.state = "scouting";
  scout.spyMission.shared = false;
  scout.orders = "spy";
  scout.stealthActive = true;
  scout.stealthSource = "recon";
  scout.stealthWasActive = true;
  scout.cannotAttackUntilStanceEnds = true;
  scout.rank = "D";
  scout.statRanks = { Body: "D", Mana: "D", Magic: "D", Knowledge: "D" };
  const hidden = {
    id: "spy-hidden-enemy", name: "Hidden Enemy", role: "melee", className: "Rogue",
    status: "active", hp: 20, maxHp: 20, count: 0, size: 1, totalSize: 1,
    floorId: battle.floorId, position: { ...scout.position },
    rank: "D", stealthTier: 1, stealthActive: true, stealthSource: "skill",
    statRanks: { Body: "D", Mana: "D", Magic: "D", Knowledge: "D" },
  };
  state.units.push(hidden);
  assert.equal(E.stealthEffectiveTier(hidden), 1);
  assert.equal(E.stealthCanDetect(scout, hidden), true);
  const detectionRandom = Math.random;
  try {
    Math.random = () => 0;
    E.nextBattleTurn(state);
  } finally {
    Math.random = detectionRandom;
  }
  assert.ok(scout.spyMission.reports.some(report => report.type === "stealthed_enemy" && report.targetId === hidden.id),
    "Spy scan did not report hidden target: "+JSON.stringify({
      missionState:scout.spyMission.state,scoutStatus:scout.status,scoutPosition:scout.position,
      hiddenPosition:hidden.position,targetStatus:hidden.status,targetFloor:hidden.floorId,battleFloor:battle.floorId,
      effectiveTier:E.stealthEffectiveTier(hidden),canDetect:E.stealthCanDetect(scout,hidden),
      sightContainsCurrent:(scout.sightTiles||[]).some(tile=>tile.x===hidden.position.x&&tile.y===hidden.position.y),
      sightCount:(scout.sightTiles||[]).length,reports:scout.spyMission.reports
    }));
});
