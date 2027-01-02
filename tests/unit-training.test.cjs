const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../items.js");
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;

function setup() {
  const state = E.createInitialState({ id: "unit-training-test", country: "Training Test", lat: 0, lng: 0 });
  state.player.level = 3;
  state.player.race = "elf";
  state.player.raceChosen = true;
  state.player.ap = 100;
  state.player.apMax = 100;
  const [unitKey] = Object.entries(E.catalogs.units).find(([, definition]) =>
    definition.summonable !== false && definition.isBaseCharacterTemplate !== true &&
    !Number(definition.evolution || 0) && Number(definition.hp)>10 && definition.id!=="slime" && ["F", "E"].includes(definition.rank)
  );
  const summoned = E.summonUnit(state, unitKey, 2, { x: 1, y: 1 }, true);
  const vassalCopy = E.createVassal(state, {
    name: "Training Vassal", race: "elf", method: "recruitment", level: 2, rank: "E"
  });
  return {
    state,
    unit: state.units.find(member => member.id === summoned.id),
    vassal: state.vassals.find(member => member.id === vassalCopy.id)
  };
}


test("Units screen loads the current engine build and embedded Dungeon page cache keys", () => {
  const devHtml = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  const indexHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  assert.ok(devHtml.includes("engine.js?v=equipment-durability-loot-20270102-1"));
  assert.ok(indexHtml.includes("dev.html?v=equipment-durability-loot-20270102-1"));
  assert.equal(typeof E.getPlayerUnitTrainingPairs, "function");
  assert.equal(typeof E.getPlayerUnitTrainingMemberIds, "function");
});

test("training pairs persist and award 2 XP plus 5% nonlethal HP strain to each member for 15 AP", () => {
  const { state, unit, vassal } = setup();
  const unitHp = unit.hp, vassalHp = vassal.hp;
  const unitCount = unit.count;
  const pair = E.assignUnitTraining(state, unit.id, vassal.id);

  assert.deepEqual(pair.memberIds, [unit.id, vassal.id]);
  assert.deepEqual(E.getPlayerUnitTrainingMemberIds(state).sort(), [unit.id, vassal.id].sort());
  assert.throws(() => E.assignUnitTraining(state, unit.id, vassal.id), /one training pair/i);
  assert.throws(() => E.assignUnitTraining(state, vassal.id, unit.id), /one training pair/i,
    "duplicate membership is rejected regardless of selected-pair order");

  const serialized = JSON.parse(E.save(state));
  assert.deepEqual(serialized.state.unitTraining.pairs[0].memberIds, [unit.id, vassal.id],
    "the existing Unit Training runtime state must be included in the version-2 save payload");
  const saved = E.load(serialized);
  const loadedUnit = saved.units.find(member => member.id === unit.id);
  const loadedVassal = saved.vassals.find(member => member.id === vassal.id);
  assert.equal(E.getPlayerUnitTrainingPairs(saved).length, 1);

  saved.player.ap = 100;
  const result = E.processPlayerUnitTrainingDay(saved, { day: 2, previousDay: 1 });
  assert.equal(result.apSpent, 15);
  assert.equal(saved.player.ap, 85);
  assert.equal(loadedUnit.totalXP, 2);
  assert.equal(loadedVassal.totalXP, 2);
  assert.equal(loadedUnit.count, unitCount);
  assert.ok(loadedUnit.hp < unitHp);
  assert.ok(loadedVassal.hp < vassalHp);
  assert.ok(loadedUnit.individualHp.every(hp => hp >= 1), "training cannot kill an individual stack member");
  assert.ok(loadedVassal.hp >= 1, "training cannot kill a Vassal");
  assert.equal((loadedUnit.wounds || []).length, 0);
  assert.equal((loadedVassal.wounds || []).length, 0);
  const proxy = saved.units.find(member => member.vassalId === vassal.id);
  assert.equal(proxy.totalXP, loadedVassal.totalXP, "the Vassal proxy mirrors trained progression");
  assert.equal(proxy.hp, loadedVassal.hp, "the Vassal proxy mirrors trained HP");
});

test("training pauses completely for insufficient AP, a deployment, or active tactical combat", () => {
  const insufficient = setup();
  E.assignUnitTraining(insufficient.state, insufficient.unit.id, insufficient.vassal.id);
  insufficient.state.player.ap = 14;
  const before = {
    unitXP: insufficient.unit.totalXP || 0,
    vassalXP: insufficient.vassal.totalXP || 0,
    unitHP: insufficient.unit.hp,
    vassalHP: insufficient.vassal.hp
  };
  const noAp = E.processPlayerUnitTrainingDay(insufficient.state, { day: 2, previousDay: 1 });
  assert.equal(noAp.apSpent, 0);
  assert.equal(insufficient.state.player.ap, 14);
  assert.equal(insufficient.unit.totalXP || 0, before.unitXP);
  assert.equal(insufficient.vassal.totalXP || 0, before.vassalXP);
  assert.equal(insufficient.unit.hp, before.unitHP);
  assert.equal(insufficient.vassal.hp, before.vassalHP);

  const deployed = setup();
  E.assignUnitTraining(deployed.state, deployed.unit.id, deployed.vassal.id);
  deployed.state.meta.deployedMemberIdsByDay = { "1": [deployed.unit.id] };
  const paused = E.processPlayerUnitTrainingDay(deployed.state, { day: 2, previousDay: 1 });
  assert.equal(paused.apSpent, 0);
  assert.equal(deployed.unit.totalXP || 0, 0);
  assert.equal(deployed.vassal.totalXP || 0, 0);

  const combat = setup();
  combat.state.combat = { active: true };
  assert.throws(() => E.assignUnitTraining(combat.state, combat.unit.id, combat.vassal.id), /active battle/i);
});

test("idle player Demon Lord, summoned units, and Vassals recover 10% max HP once per day", () => {
  const { state, unit, vassal } = setup();
  state.player.hp = state.player.maxHp - 10;
  unit.hp = unit.maxHp - 10;
  vassal.hp = vassal.maxHp - 10;
  const priorPlayer = state.player.hp, priorUnit = unit.hp, priorVassal = vassal.hp;
  const result = E.processPlayerDailyHPRecovery(state, { day: 2, previousDay: 1 });
  assert.ok(result.recovered > 0);
  assert.ok(Math.abs(state.player.hp - Math.min(state.player.maxHp, priorPlayer + state.player.maxHp * .10)) < 1e-6);
  assert.ok(unit.hp > priorUnit);
  assert.ok(vassal.hp > priorVassal);
  assert.equal(state.units.find(member => member.vassalId === vassal.id).hp, vassal.hp);
});

test("training members, deployed members, world-battle participants, and all members during tactical combat do not recover", () => {
  const { state, unit, vassal } = setup();
  const pair = E.assignUnitTraining(state, unit.id, vassal.id);
  const pairHp = unit.hp;
  const pairVassalHp = vassal.hp;
  E.processPlayerDailyHPRecovery(state, { day: 2, previousDay: 1 });
  assert.equal(unit.hp, pairHp);
  assert.equal(vassal.hp, pairVassalHp);

  E.stopUnitTraining(state, pair.id);
  state.meta.deployedMemberIdsByDay = { "1": [unit.id] };
  unit.hp = Math.max(1, unit.maxHp - 20);
  vassal.hp = Math.max(1, vassal.maxHp - 20);
  vassal.lastWorldBattleDay = 1;
  const deployedHp = unit.hp, battledHp = vassal.hp;
  E.processPlayerDailyHPRecovery(state, { day: 2, previousDay: 1 });
  assert.equal(unit.hp, deployedHp);
  assert.equal(vassal.hp, battledHp);

  delete state.meta.deployedMemberIdsByDay;
  delete vassal.lastWorldBattleDay;
  state.player.hp = Math.max(1, state.player.maxHp - 20);
  unit.hp = Math.max(1, unit.maxHp - 20);
  const playerHp = state.player.hp, idleUnitHp = unit.hp;
  E.processPlayerDailyHPRecovery(state, { day: 2, previousDay: 1, combatBlocked: true });
  assert.equal(state.player.hp, playerHp);
  assert.equal(unit.hp, idleUnitHp);
});

test("the full player turn lifecycle applies daily healing only at the three-turn day boundary", () => {
  const { state } = setup();
  state.player.hp = Math.max(1, state.player.maxHp - 20);
  const before = state.player.hp;
  E.endTurn(state);
  E.endTurn(state);
  assert.equal(state.meta.day, 1);
  assert.equal(state.player.hp, before);
  E.endTurn(state);
  assert.equal(state.meta.day, 2);
  assert.ok(state.player.hp > before);
});


test("the same daily recovery lifecycle applies to rival Demon Lord simulations and their stored forces", () => {
  const rival = E.createRivalDemonLordState({
    id: "rival-training-recovery",
    name: "Rival Recovery Lord",
    assignedRace: "human",
    level: 3,
    territoryIds: ["rival-home"],
    territoryCount: 1
  }, { country: "Chaos", countryId: "chaos" });
  rival.player.level = 3;
  rival.player.raceChosen = true;
  rival.player.race = "human";
  const [unitKey] = Object.entries(E.catalogs.units).find(([, definition]) =>
    definition.summonable !== false && definition.isBaseCharacterTemplate !== true &&
    !Number(definition.evolution || 0) && Number(definition.hp)>10 && definition.id!=="slime" && definition.raceSummonRequirement === "always" &&
    ["F", "E"].includes(definition.rank)
  );
  const summoned = E.summonUnit(rival, unitKey, 2, { x: 1, y: 1 }, true);
  const unit = rival.units.find(member => member.id === summoned.id);
  const createdVassal = E.createVassal(rival, {
    name: "Rival Home Vassal", race: "human", method: "test", level: 2, rank: "E"
  });
  const vassal = rival.vassals.find(member => member.id === createdVassal.id);
  rival.player.hp = rival.player.maxHp - 10;
  unit.hp = unit.maxHp - 10;
  vassal.hp = vassal.maxHp - 10;
  const before = { lord: rival.player.hp, unit: unit.hp, vassal: vassal.hp };
  E.endTurn(rival);
  E.endTurn(rival);
  E.endTurn(rival);

  assert.ok(rival.player.hp > before.lord);
  assert.ok(unit.hp > before.unit);
  assert.ok(vassal.hp > before.vassal);
  assert.equal(rival.units.find(member => member.vassalId === vassal.id).hp, vassal.hp);
});


test("training assignments cannot be escaped by splitting, combining, converting, or releasing a member", () => {
  const { state, unit, vassal } = setup();
  E.assignUnitTraining(state, unit.id, vassal.id);
  assert.throws(() => E.splitUnitStack(state, unit.id, 1), /assigned to training/i);
  assert.throws(() => E.splitUnitStackToTile(state, unit.id, 1, 2, 2), /assigned to training/i);
  assert.throws(() => E.combineUnitStacks(state, unit.id, "another-stack"), /assigned to training/i);
  assert.throws(() => E.makeUnitVassal(state, unit.id), /assigned to training/i);
  assert.throws(() => E.completeVassalRecruitment(state, unit.id), /assigned to training/i);
  assert.throws(() => E.releaseVassal(state, vassal.id), /assigned to training/i);
  assert.equal(E.getPlayerUnitTrainingPairs(state).length, 1);
});
