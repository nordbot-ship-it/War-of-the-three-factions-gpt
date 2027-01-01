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
require("../engine.js");
const Engine = window.GameEngine;
const DungeonMaster = require("../dungeon-master-system.js");

function createBattleState() {
  const state = Engine.createInitialState({
    id: "dungeon-master-battle-intervention-test",
    country: "Source",
    countryId: "source",
    lat: 0,
    lng: 0
  });
  Engine.initializeAdventurerWorld(state, [
    { id: "source", name: "Source", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 200000 },
    { id: "target", name: "Target", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 200000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const attackerParty = registry.parties[registry.countries.source.partyIds[0]];
  const defenderParty = registry.parties[registry.countries.target.partyIds[0]];
  for (const party of [attackerParty, defenderParty]) {
    party.status = "active";
    for (const memberId of party.memberIds) {
      const member = registry.adventurers[memberId];
      member.status = "active";
      member.availableForAdventure = true;
      member.hp = Math.max(1, Number(member.hp) || Number(member.maxHp) || 30);
      member.maxHp = Math.max(1, Number(member.maxHp) || member.hp);
    }
  }
  const battle = {
    operation: { id: "eligible-story-battle", mission: "dungeon_clear" },
    attackerPartyId: attackerParty.id,
    attackerParty,
    attackerName: attackerParty.name,
    attackerCountryId: "source",
    attackerCountryName: "Source",
    attackerMembers: [state.player, ...attackerParty.memberIds.map(id => registry.adventurers[id])],
    defenderPartyId: defenderParty.id,
    defenderParty,
    defenderName: defenderParty.name,
    defenderCountryId: "target",
    defenderCountryName: "Target",
    defenderMembers: defenderParty.memberIds.map(id => registry.adventurers[id]),
    targetSite: { id: "remote-site", tileId: "target-dungeon", name: "Remote Dungeon", rank: "F" },
    targetKind: "dungeon",
    mission: "dungeon_clear",
    day: 31,
    random: () => 0.5
  };
  return { state, registry, attackerParty, defenderParty, battle };
}

test("eligible battle review validates one of the seven existing outcomes while the engine retains casualties and progression", () => {
  const game = createBattleState();
  const { state, battle } = game;
  DungeonMaster.ensure(state.world, { day: 31 });
  const eligibility = DungeonMaster.buildBattleEligibility(state.world, state, battle, 31);
  assert.equal(eligibility.eligible, true);
  assert.ok(eligibility.reasons.includes("player_demon_lord"));
  assert.deepEqual(DungeonMaster.BATTLE_OUTCOMES, [
    "Domination", "Decisive", "Pyrrhic Victory", "Draw", "Defeat", "Crushing Defeat", "Wipe"
  ]);

  const hpBefore = [
    ...battle.attackerMembers.map(member => Number(member.hp) || 0),
    ...battle.defenderMembers.map(member => Number(member.hp) || 0)
  ];
  const preview = Engine.previewWorldRaidBattle(state, battle);
  assert.equal(preview.previewOnly, true);
  assert.ok(DungeonMaster.BATTLE_OUTCOMES.includes(preview.baselineOutcome));
  const hpAfterPreview = [
    ...battle.attackerMembers.map(member => Number(member.hp) || 0),
    ...battle.defenderMembers.map(member => Number(member.hp) || 0)
  ];
  assert.deepEqual(hpAfterPreview, hpBefore, "preview runs on a clone and must not mutate the saved roster");

  const requestId = "battle-review-31-eligible-story-battle";
  const started = DungeonMaster.beginBattleReview(state.world, state, battle, 31, requestId);
  assert.equal(started.started, true);
  const proposal = DungeonMaster.validateBattleIntervention(
    state.world, state, battle,
    { targetOutcome: "Draw", reason: "The god preserves a narrow escape." },
    31, requestId
  );
  assert.equal(proposal.accepted, true);
  assert.equal(proposal.targetOutcome, "Draw");

  const result = Engine.resolveWorldRaidBattle(state, {
    ...battle,
    dungeonMasterEligibility: eligibility,
    dungeonMasterIntervention: {
      validated: true,
      targetOutcome: proposal.targetOutcome,
      reason: proposal.reason,
      requestId
    }
  });
  assert.equal(result.battleReport.outcome, "Draw");
  assert.equal(result.battleReport.divineIntervention.targetOutcome, "Draw");
  assert.equal(result.battleReport.baselineOutcome, preview.baselineOutcome);
  assert.equal(result.combatRecordsApplied, false,
    "the world scheduler, not the battle predictor, owns applying records to the canonical roster");
  assert.ok(result.battleReport.attackerPower > 0);
  assert.ok(result.battleReport.defenderPower > 0);

  const finished = DungeonMaster.finishBattleReview(state.world, requestId, "intervention", {
    targetOutcome: proposal.targetOutcome,
    reason: proposal.reason
  }, 31);
  assert.equal(finished.updated, true);
  assert.equal(finished.record.status, "completed");
  assert.equal(finished.record.decision, "intervention");
  assert.equal(DungeonMaster.beginBattleReview(state.world, state, battle, 31, requestId).duplicate, true);
});

test("ordinary untracked battles cannot be monitored or directly overridden by a forged intervention option", () => {
  const game = createBattleState();
  const ordinary = {
    id: "ordinary-untracked-hunter",
    name: "Ordinary Hunter",
    status: "active",
    hp: 35,
    maxHp: 35,
    rank: "F",
    overallRank: "F",
    level: 1,
    availableForAdventure: true
  };
  const battle = {
    ...game.battle,
    attackerMembers: [ordinary]
  };
  const eligibility = DungeonMaster.buildBattleEligibility(game.state.world, game.state, battle, 31);
  assert.equal(eligibility.eligible, false);
  assert.equal(DungeonMaster.beginBattleReview(game.state.world, game.state, battle, 31, "ordinary-battle").started, false);
  assert.equal(DungeonMaster.validateBattleIntervention(
    game.state.world, game.state, battle, { targetOutcome: "Wipe" }, 31, "ordinary-battle"
  ).accepted, false);

  const result = Engine.resolveWorldRaidBattle(game.state, {
    ...game.battle,
    dungeonMasterIntervention: {
      validated: true,
      targetOutcome: "Wipe",
      requestId: "forged-ordinary-battle"
    }
  });
  assert.equal(result.battleReport.divineIntervention, null);
  assert.equal(result.battleReport.outcome, result.battleReport.baselineOutcome,
    "the engine independently refuses an intervention without current battle eligibility");
});


test("only a live source-event-owned temporary divine agent assignment makes its battle eligible", () => {
  const game = createBattleState();
  const { state } = game;
  const day = 31;
  const agentEventId = "temporary-agent-event";
  const agentId = "temporary-champion-31";
  const temporaryChampion = {
    id: agentId, name: "Divine Champion", status: "active",
    hp: 80, maxHp: 80, rank: "S", overallRank: "S",
    temporaryDivineAgent: true, eventOwned: true
  };
  const ordinaryDefender = {
    id: "untracked-defender-31", name: "Ordinary Defender", status: "active",
    hp: 35, maxHp: 35, rank: "F", overallRank: "F"
  };
  state.world.dungeonMaster = state.world.dungeonMaster || {};
  state.world.dungeonMaster.events = [{
    id: agentEventId, status: "active", startDay: 20, endDay: 40
  }];
  state.world.dungeonMaster.agents = {
    records: [{
      id: agentId, kind: "champion", status: "active",
      startDay: 20, endDay: 35, sourceEventId: agentEventId,
      combatant: temporaryChampion
    }]
  };
  const battle = {
    operation: { id: "temporary-agent-battle-31", mission: "dungeon_clear" },
    attackerPartyId: "temporary-agent-party",
    attackerMembers: [temporaryChampion],
    defenderMembers: [ordinaryDefender],
    targetSite: { id: "temporary-agent-site", tileId: "temporary-agent-tile", name: "Temporary Agent Site", rank: "F" },
    targetKind: "dungeon", mission: "dungeon_clear", day
  };

  const eligibility = DungeonMaster.buildBattleEligibility(state.world, state, battle, day);
  assert.equal(eligibility.eligible, true);
  assert.ok(eligibility.reasons.includes("temporary_divine_agent_assignment"));
  assert.deepEqual(eligibility.agentIds, [agentId]);
  const started = DungeonMaster.beginBattleReview(state.world, state, battle, day, "temporary-agent-review-31");
  assert.equal(started.started, true);
  assert.deepEqual(started.record.agentIds, [agentId]);

  state.world.dungeonMaster.agents.records[0].status = "completed";
  const expired = DungeonMaster.buildBattleEligibility(state.world, state, battle, day);
  assert.equal(expired.eligible, false,
    "a finished temporary assignment no longer keeps its old combatant eligible");
});
