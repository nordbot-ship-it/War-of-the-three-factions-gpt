const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  }
};

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;

function summon(rootId, race, creationRank = "S") {
  const state = E.createInitialState({ id: "evolution-test", country: "Test", lat: 0, lng: 0 });
  state.player.race = race;
  state.player.stats.Creation = creationRank;
  E.summonUnit(state, rootId, 1, { x: 1, y: 1 }, true);
  return { state, unit: state.units.find(unit => unit.unitKey === rootId) };
}

function rankCount(unit) {
  return Object.values(unit.statRanks || {}).filter(rank => rank === "S").length;
}

function expectedBattlePointsForSize(size) {
  const value = Math.min(10, Math.max(0.1, Number(size) || 1));
  if (value <= 0.2) return 8;
  if (value <= 0.4) return 7;
  if (value <= 0.6) return 6;
  if (value <= 0.8) return 5;
  if (value <= 2) return 4;
  if (value <= 5) return 3;
  return 2;
}

function skillIdsExist(unit) {
  const rootId = unit.evolutionRootId || unit.unitKey.replace(/_evo[123]$/, "");
  const units = E.catalogs.units;
  const poolIds = new Set();
  for (const id of [rootId, rootId + "_evo1", rootId + "_evo2", rootId + "_evo3"]) {
    const pools = units[id]?.skillPools || {};
    for (const list of Object.values(pools)) {
      for (const skill of list || []) poolIds.add(skill.id);
    }
  }
  return [...(unit.unlockedPassiveSkillIds || []), ...(unit.unlockedActiveSkillIds || []),
    ...(unit.unlockedUltimateSkillIds || [])].every(id => poolIds.has(id));
}

test("rival simulation units auto-evolve on XP while deferring raid profiles until hydration",()=>{
  const state=E.createInitialState({id:"rival-evolution-test",country:"Test",lat:0,lng:0});
  state.player.race="dragon";
  state.player.stats.Creation="S";
  state.world=state.world||{};
  state.world.isRivalDemonLordSimulation=true;
  E.summonUnit(state,"dragon_ancient",1,{x:1,y:1},true);
  const unit=state.units[0];
  assert.equal(unit.deferRaidProfile,true);
  assert.equal(unit.raidProfilePending,true);
  assert.deepEqual(unit.skillPools,{});
  assert.deepEqual(unit.unlockedPassiveSkillIds,[]);
  assert.deepEqual(unit.unlockedActiveSkillIds,[]);
  assert.equal(unit.playstyle,undefined);
  assert.equal(unit.personality,undefined);

  unit.level=29;
  E.grantCharacterXP(unit,0,{type:"alliedStack",stack:true});
  unit.xp=Math.max(0,Number(unit.xpNext)-1);
  unit.totalXP=unit.xp;
  const gain=E.grantCharacterXP(unit,1,{type:"alliedStack",stack:true});
  assert.equal(gain.level,30);
  assert.equal(unit.unitKey,"dragon_ancient_evo1");
  assert.equal(unit.evolution,1);
  assert.equal(unit.deferRaidProfile,true);
  assert.equal(unit.playstyle,undefined);
  assert.deepEqual(unit.skillPools,{});
  assert.deepEqual(unit.unlockedActiveSkillIds,[]);

  const hydrated=E.hydrateRivalDemonLordRaidProfiles(state);
  assert.equal(hydrated.hydrated,1);
  assert.equal(unit.deferRaidProfile,false);
  assert.equal(unit.raidProfilePending,undefined);
  assert.ok(unit.playstyle&&typeof unit.playstyle==="object");
  assert.ok(unit.personality);
  assert.equal(unit.creatureSkillPools,true);
  assert.ok(unit.skillPools.active.length>0);
  assert.ok(unit.unlockedActiveSkillIds.length>0);
  assert.equal(state.world.isRivalDemonLordSimulation,false);
});
test("S-rank creature evolves into S+, SS, and SSR at levels 30, 60, and 100", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const expected = [
    { level: 30, name: "Dragon Monarch", rank: "S+", stage: 1, sRanks: 3 },
    { level: 60, name: "Dragon Emperor", rank: "SS", stage: 2, sRanks: 4 },
    { level: 100, name: "World Dragon", rank: "SSR", stage: 3, sRanks: 5 }
  ];

  for (const form of expected) {
    unit.level = form.level - 1;
    const result = E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
    assert.equal(unit.level, form.level);
    assert.equal(unit.name, form.name);
    assert.equal(unit.rank, form.rank);
    assert.equal(unit.evolution, form.stage);
    assert.equal(unit.battlePoints, expectedBattlePointsForSize(unit.size), "evolution refreshes size-based BP");
    assert.equal(rankCount(unit), form.sRanks);
    assert.equal(result.evolvedForms.length, 1);
    assert.equal(result.evolvedForms[0].level, form.level);
    assert.equal(unit.evolvesTo, form.stage === 3 ? null : `dragon_ancient_evo${form.stage + 1}`);
    assert.ok(skillIdsExist(unit), "unlocked skill IDs must match the evolved form's skill pools");
  }
});

test("A- and B-rank roots progress into the same in-game S, S+, and SS rank definitions", () => {
  const { unit: aUnit } = summon("human_warcaptain", "human");
  const { unit: bUnit } = summon("dragon_warden", "dragon");

  aUnit.level = 29;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "S");
  assert.equal(rankCount(aUnit), 2);

  aUnit.level = 59;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "S+");
  assert.equal(rankCount(aUnit), 3);

  aUnit.level = 99;
  E.levelUpCharacter(aUnit, { stack: true, type: "alliedStack" });
  assert.equal(aUnit.rank, "SS");
  assert.equal(rankCount(aUnit), 4);

  bUnit.level = 29;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "A");
  assert.equal(rankCount(bUnit), 0);

  bUnit.level = 59;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "S");
  assert.equal(rankCount(bUnit), 2);

  bUnit.level = 99;
  E.levelUpCharacter(bUnit, { stack: true, type: "alliedStack" });
  assert.equal(bUnit.rank, "S+");
  assert.equal(rankCount(bUnit), 3);
});

test("a creature below rank S still evolves at each level threshold", () => {
  const { unit } = summon("slime", "slime");
  for (const [level, stage, name] of [
    [30, 1, "Gelatinous Mass"],
    [60, 2, "Gluttonous Ooze"],
    [100, 3, "Apex Ooze"]
  ]) {
    unit.level = level - 1;
    E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
    assert.equal(unit.level, level);
    assert.equal(unit.evolution, stage);
    assert.equal(unit.name, name);
    assert.equal(unit.evolvesTo, stage === 3 ? null : `slime_evo${stage + 1}`);
  }
});

test("old saves migrate milestone objects and catch up to the correct evolved form", () => {
  const { state, unit } = summon("dragon_ancient", "dragon");
  unit.level = 60;
  unit.evolution = { unlockedMilestones: [30, 60] };
  unit.statRanks = { Magic: "S", Mana: "S", Body: "S", Power: "S", Knowledge: "S" };

  const loaded = E.load(state);
  const migrated = loaded.units.find(entry => entry.id === unit.id);
  assert.equal(migrated.unitKey, "dragon_ancient_evo2");
  assert.equal(migrated.name, "Dragon Emperor");
  assert.equal(migrated.evolution, 2);
  assert.equal(migrated.rank, "SS");
  assert.equal(rankCount(migrated), 4);
  assert.deepEqual(migrated.evolutionMilestones, [30, 60]);
  assert.ok(skillIdsExist(migrated));
});

test("creature spawn grants four base actives and one base passive, with no ultimate", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const base = E.catalogs.units.dragon_ancient;
  const baseActive = new Set(base.skillPools.active.map(skill => skill.id));
  const basePassive = new Set(base.skillPools.passive.map(skill => skill.id));

  assert.equal(base.skillPools.passive.length, 10);
  assert.equal(base.skillPools.active.length, 10);
  assert.equal(unit.unlockedActiveSkillIds.length, 4);
  assert.equal(unit.unlockedPassiveSkillIds.length, 1);
  assert.equal(unit.unlockedUltimateSkillIds.length, 0);
  assert.ok(unit.unlockedActiveSkillIds.every(id => baseActive.has(id)));
  assert.ok(unit.unlockedPassiveSkillIds.every(id => basePassive.has(id)));
  assert.equal(new Set(unit.unlockedActiveSkillIds).size, 4);
});

test("each evolution rolls two actives from its own ten-skill pool and one passive from E0", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  const root = E.catalogs.units.dragon_ancient;

  unit.level = 29;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e1 = E.catalogs.units.dragon_ancient_evo1;
  assert.equal(unit.unlockedActiveSkillIds.length, 6);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedPassiveSkillIds.length, 2);
  assert.ok(unit.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));

  unit.level = 59;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e2 = E.catalogs.units.dragon_ancient_evo2;
  assert.equal(unit.unlockedActiveSkillIds.length, 8);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedActiveSkillIds.filter(id => e2.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(unit.unlockedPassiveSkillIds.length, 3);
  assert.equal(new Set(unit.unlockedPassiveSkillIds).size, 3);
  assert.ok(unit.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));

  unit.level = 99;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const e3 = E.catalogs.units.dragon_ancient_evo3;
  assert.equal(e3.skillPools.active.length, 10, "final forms still have ten possible active skills");
  assert.equal(unit.unlockedActiveSkillIds.length, 8, "final evolution does not grant two more active skills");
  assert.equal(unit.unlockedPassiveSkillIds.length, 3, "final evolution does not grant a fourth passive");
  assert.equal(unit.unlockedUltimateSkillIds.length, 1);
  assert.ok(root.skillPools.ultimate.some(skill => skill.id === unit.unlockedUltimateSkillIds[0]));
  assert.ok(skillIdsExist(unit));
});

test("all 560 creature forms have ten active and passive options and retain their E0 ultimate pool", () => {
  const units = E.catalogs.units;
  const all = Object.values(units);
  assert.equal(all.length, 560);

  for (const form of all) {
    const root = units[form.evolutionRootId];
    assert.ok(root, form.id + " has a base root");
    assert.equal(form.skillPools.passive.length, 10, form.id + " passive options");
    assert.equal(form.skillPools.active.length, 10, form.id + " active options");
    assert.ok(form.skillPools.ultimate.length > 0, form.id + " ultimate options");
    assert.deepEqual(
      form.skillPools.passive.map(skill => skill.id),
      root.skillPools.passive.map(skill => skill.id),
      form.id + " uses only its E0 passive pool"
    );
    assert.deepEqual(
      form.skillPools.ultimate.map(skill => skill.id),
      root.skillPools.ultimate.map(skill => skill.id),
      form.id + " uses only its E0 ultimate pool"
    );
    assert.equal(new Set(form.skillPools.active.map(skill => skill.id)).size, 10);
  }
});

test("default creatures inherit an existing lineage ultimate pool", () => {
  for (const id of ["slime", "rat", "bat", "wolf", "goblin", "kobold", "orc", "dark_elf"]) {
    const root = E.catalogs.units[id];
    const source = E.catalogs.units[root.ultimateSkillSourceId];
    assert.ok(source, id + " has a source lineage");
    assert.deepEqual(
      root.skillPools.ultimate.map(skill => skill.id),
      source.skillPools.ultimate.map(skill => skill.id),
      id + " uses the existing lineage ultimate skills"
    );
  }
});

test("old stage-prefixed skill IDs migrate to E0 IDs and receive missing evolution unlocks", () => {
  const { state, unit } = summon("dragon_ancient", "dragon");
  unit.unitKey = "dragon_ancient_evo2";
  unit.name = "Dragon Emperor";
  unit.level = 60;
  unit.evolution = 2;
  unit.evolutionRootId = "dragon_ancient";
  unit.unlockedPassiveSkillIds = ["dragon_ancient_evo2_passive_4"];
  unit.unlockedActiveSkillIds = [
    "dragon_ancient_evo2_active_1",
    "dragon_ancient_evo2_active_2",
    "dragon_ancient_evo2_active_3",
    "dragon_ancient_evo2_active_4"
  ];
  unit.unlockedUltimateSkillIds = [];

  const loaded = E.load(state);
  const migrated = loaded.units.find(entry => entry.id === unit.id);
  const root = E.catalogs.units.dragon_ancient;
  const e1 = E.catalogs.units.dragon_ancient_evo1;
  const e2 = E.catalogs.units.dragon_ancient_evo2;

  assert.equal(migrated.unitKey, "dragon_ancient_evo2");
  assert.equal(migrated.unlockedActiveSkillIds.length, 8);
  assert.equal(migrated.unlockedPassiveSkillIds.length, 3);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => root.skillPools.active.some(skill => skill.id === id)).length, 4);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => e1.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.equal(migrated.unlockedActiveSkillIds.filter(id => e2.skillPools.active.some(skill => skill.id === id)).length, 2);
  assert.ok(migrated.unlockedPassiveSkillIds.every(id => root.skillPools.passive.some(skill => skill.id === id)));
  assert.equal(migrated.unlockedUltimateSkillIds.length, 0);
});

test("evolved forms cannot be summoned directly", () => {
  const { state } = summon("dragon_ancient", "dragon");
  assert.throws(
    () => E.summonUnit(state, "dragon_ancient_evo1", 1, { x: 2, y: 2 }, true),
    /can only be obtained by evolving/
  );
});

test("all catalogue evolution chains contain exactly stages 0 through 3", () => {
  const units = E.catalogs.units;
  const roots = Object.values(units).filter(unit => unit.evolution === 0);
  assert.equal(roots.length, 140);

  for (const root of roots) {
    assert.equal(root.evolvesFrom, null);
    assert.equal(root.evolutionRootId, root.id);
    let previousId = root.id;
    for (let stage = 1; stage <= 3; stage++) {
      const form = units[`${root.id}_evo${stage}`];
      assert.ok(form, `missing ${root.id} evolution stage ${stage}`);
      assert.equal(form.evolution, stage);
      assert.equal(form.evolvesFrom, previousId);
      assert.equal(form.evolutionRootId, root.id);
      assert.equal(form.evolvesTo, stage === 3 ? null : `${root.id}_evo${stage + 1}`);
      previousId = form.id;
    }
  }
});


const PERSONALITIES = new Set([
  "brave","cowardly","greedy","smart","dumb","graceful","clumsy","loyal",
  "bloodthirsty","cautious","protective","proud","curious","explosive",
  "reservist","simple","uncaring"
]);
const PLAYSTYLE_GROUPS = {
  formation:["frontline","midline","backline","flanker","backstab"],
  movement:["close_distance","maintain_distance","create_distance","split_from_stack","flank","backstab","pursue","disengage","return_to_formation","protect_position"],
  action_preferences:["attack","use_skill","use_spell","dodge","block","parry","counterattack","shove","charge","guard","intercept","retreat","recover"],
  target_preferences:["nearest_enemy","lowest_health","highest_threat","enemy_healer","enemy_mage","enemy_ranged","enemy_leader","enemy_support","isolated_enemy","attacking_ally","vulnerable_enemy"],
  survival:["risk_tolerance","self_preservation","ally_preservation","resource_conservation","critical_health_retreat","fight_to_death","protect_leader","protect_healer"],
  teamwork:["stay_with_stack","assist_ally","protect_allies","heal_ally","revive_ally","follow_leader","coordinate_attacks","surround_enemy","avoid_friendly_fire"],
  tactical:["stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"],
  skill_preferences:["tank","physical_fighter","ranged_fighter","physical","ranged","spell","support","offensive","defensive","control","healing","shielding","buff"],
  party_leadership:["raid_leadership","aggressiveness","caution","tactical_intelligence","recklessness","formation_adaptation","stealth_preference","ambush_preference","enemy_formation_disruption","prisoner_protection_no_capture","prisoner_rescue","objective_priority","reinforcement_preference"]
};

test("every base creature and evolution has a complete playstyle and personality profile", () => {
  const units = Object.values(E.catalogs.units);
  assert.equal(units.length, 560);

  for (const form of units) {
    assert.ok(PERSONALITIES.has(form.personality), form.id + " personality archetype");
    assert.equal(Object.prototype.hasOwnProperty.call(form,"resourcePersonality"), false, form.id + " creatures must not define resource-conservation personalities");
    assert.equal(form.personalityProfileVersion, 1, form.id + " profile version");
    for (const [group, keys] of Object.entries(PLAYSTYLE_GROUPS)) {
      const values = form.playstyle?.[group];
      assert.ok(values, form.id + " missing " + group);
      for (const key of keys) {
        assert.ok(Number.isFinite(values[key]), form.id + " missing " + group + "." + key);
        assert.ok(values[key] >= 0 && values[key] <= 100, form.id + " invalid " + group + "." + key);
      }
    }
  }

  for (const root of units.filter(unit => unit.evolution === 0)) {
    const form1 = units.find(unit => unit.id === root.id + "_evo1");
    const form2 = units.find(unit => unit.id === root.id + "_evo2");
    const form3 = units.find(unit => unit.id === root.id + "_evo3");
    assert.notDeepEqual(form1.playstyle, root.playstyle, root.id + " E1 personality profile should develop");
    assert.notDeepEqual(form2.playstyle, form1.playstyle, root.id + " E2 personality profile should develop");
    assert.notDeepEqual(form3.playstyle, form2.playstyle, root.id + " E3 personality profile should develop");
  }
});

test("the Slime evolution family is consistently uncaring and food-seeking", () => {
  const slimeForms = Object.values(E.catalogs.units).filter(form => form.race === "slime" || form.evolutionRootId === "slime");
  assert.ok(slimeForms.length >= 40, "the full Slime race and its evolutions should be covered");
  assert.ok(slimeForms.every(form => form.personality === "uncaring"));
  const slime = E.catalogs.units.slime;
  assert.equal(slime.playstyle.movement.pursue, 100);
  assert.equal(slime.playstyle.movement.disengage, 0);
  assert.equal(slime.playstyle.target_preferences.nearest_enemy, 100);
  assert.equal(slime.playstyle.survival.risk_tolerance, 100);
  assert.equal(slime.playstyle.survival.critical_health_retreat, 0);
  assert.equal(slime.playstyle.survival.fight_to_death, 100);
  assert.equal(slime.playstyle.teamwork.protect_allies, 0);
  assert.equal(slime.playstyle.skill_preferences.support, 0);
});

test("summoned and hydrated creature stacks use the size-based BP rule", () => {
  const { state, unit } = summon("slime", "slime");
  assert.equal(unit.battlePoints, 8);
  delete unit.battlePoints; // Simulate a legacy v2 save created before this derived field was restored.
  const loaded = E.load(state);
  const restored = loaded.units.find(member => member.id === unit.id);
  assert.equal(restored.battlePoints, 8);
});

test("Uncaring Slimes ignore fear, low-health retreat, distrust, and resource withdrawal", () => {
  const { state, unit } = summon("slime", "slime");
  assert.equal(unit.personality, "uncaring");
  E.startCombat(state, "Uncaring Slime Test", { partySize: 2 });
  unit.hp = Math.max(1, Math.floor(unit.maxHp * 0.1));
  unit.stackTrust = 0;
  unit.stamina = 0;
  unit.mana = 0;
  unit.retreating = true;
  E.applyStatusEffect(unit, "fearful", { duration: 3, source: "test" });

  E.nextBattleTurn(state);

  assert.equal(unit.retreating, false);
  assert.equal(unit.statusEffects.some(effect => effect.key === "fearful"), false);
  assert.notEqual(unit.retreatedFromBattle, true);
  assert.equal(state.combat.log.some(line => line.includes(unit.name) && /retreat|withdrew|conserve resources|safe route/i.test(line)), false);
});

test("Uncaring Slimes prefer Devour and do not spend turns on support skills", () => {
  const { state, unit } = summon("slime", "slime");
  assert.equal(unit.personality, "uncaring");
  const devour = unit.skillPools.active.find(skill => skill.name === "Devour");
  const regenerate = unit.skillPools.active.find(skill => skill.name === "Regenerate");
  assert.ok(devour);
  assert.ok(regenerate);
  unit.unlockedActiveSkillIds = [devour.id, regenerate.id];
  unit.playstyle.action_preferences.use_skill = 100;
  unit.playstyle.skill_preferences.physical = 100;
  unit.playstyle.skill_preferences.offensive = 100;
  unit.playstyle.skill_preferences.support = 0;
  unit.stamina = 100;
  unit.mana = 100;

  E.startCombat(state, "Slime Devour Preference Test", { partySize: 2 });
  const target = state.combat.enemies[0];
  target.position = { x: unit.position.x + 1, y: unit.position.y };
  for (const enemy of state.combat.enemies) if (enemy !== target) enemy.status = "defeated";
  unit.turnBP = 10;
  E.nextBattleTurn(state);

  assert.ok(state.combat.log.some(line => line.includes(unit.name + " used Devour")),
    "Devour should be selected when unlocked and prey is in range");
  assert.equal(state.combat.log.some(line => line.includes(unit.name + " used Regenerate")), false);
});

test("every creature skill has executable effect metadata and valid combat categories", () => {
  const validActions = new Set(["physical","ranged","spell","control","support"]);
  for (const form of Object.values(E.catalogs.units)) {
    for (const skill of form.skillPools.active) {
      assert.equal(skill.kind, "active", form.id + " active kind");
      assert.equal(skill.effectSchemaVersion, 1, skill.id + " effect schema");
      assert.ok(validActions.has(skill.actionType), skill.id + " action type");
      assert.ok(skill.range >= 1 && skill.range <= 4, skill.id + " range");
      assert.ok(skill.bpCost >= 1, skill.id + " BP cost");
      if (skill.actionType === "support") {
        assert.ok(skill.baseHealing > 0 || skill.baseShield > 0 || skill.statusEffects.length > 0, skill.id + " support effect");
      } else {
        assert.ok(skill.damageMultiplier > 0 || skill.baseDamage > 0, skill.id + " damage effect");
      }
      for (const effect of skill.statusEffects) {
        assert.ok(typeof effect.key === "string" && effect.key.length > 0, skill.id + " status key");
        assert.ok(effect.chance >= 0 && effect.chance <= 1, skill.id + " status chance");
      }
    }
    for (const skill of form.skillPools.passive) {
      assert.equal(skill.kind, "passive", skill.id + " passive kind");
      assert.equal(skill.effectSchemaVersion, 1, skill.id + " passive schema");
      assert.ok(skill.modifiers && Object.values(skill.modifiers).some(value => Number(value) !== 0), skill.id + " passive modifiers");
    }
    for (const skill of form.skillPools.ultimate) {
      assert.equal(skill.kind, "ultimate", skill.id + " ultimate kind");
      assert.equal(skill.effectSchemaVersion, 1, skill.id + " ultimate schema");
      assert.ok(skill.actionType && skill.range >= 1, skill.id + " ultimate combat metadata");
    }
  }
});

test("every status effect granted by creature skills exists in the combat status catalogue", () => {
  const keys = new Set(Object.values(E.catalogs.units).flatMap(form =>
    ["active","ultimate"].flatMap(kind => form.skillPools[kind].flatMap(skill =>
      (skill.statusEffects || []).map(effect => effect.key)
    ))
  ));
  for (const key of keys) {
    const target = { id: "status-test", hp: 100, maxHp: 100, statusEffects: [] };
    assert.doesNotThrow(() => E.applyStatusEffect(target, key, { amount: 20, duration: 2 }), key);
    assert.ok(target.statusEffects.some(effect => effect.key === key), key + " should be attached");
  }
});

test("shared tactical skill resolver returns a creature's unlocked active and ultimate skills", () => {
  const { unit } = summon("dragon_ancient", "dragon");
  unit.level = 99;
  E.levelUpCharacter(unit, { stack: true, type: "alliedStack" });
  const resolved = window.GameSkillSystem.getUnlockedSkills(unit, { classes: {}, ultimates: {} });
  assert.equal(resolved.length, 9);
  assert.ok(resolved.every(skill => ["active","ultimate"].includes(skill.kind)));
  assert.ok(resolved.some(skill => skill.kind === "ultimate"));
  assert.ok(resolved.every(skill => unit.unlockedActiveSkillIds.includes(skill.id) || unit.unlockedUltimateSkillIds.includes(skill.id)));
});

test("creature active skill executes in combat and applies damage", () => {
  const { state, unit } = summon("rat", "rat");
  const skill = unit.skillPools.active.filter(entry => entry.actionType === "physical")
    .sort((left, right) => Number(right.damageMultiplier || 1) - Number(left.damageMultiplier || 1))[0];
  assert.ok(skill);
  skill.damageMultiplier = Math.max(5, Number(skill.damageMultiplier) || 1);
  skill.bpCost = 1;
  skill.costs = { hp: 0, stamina: 0, mana: 0 };
  skill.range = 5;
  unit.unlockedActiveSkillIds = [skill.id];
  unit.playstyle.action_preferences.use_skill = 100;
  unit.playstyle.action_preferences.attack = 0;
  unit.playstyle.skill_preferences.physical = 100;
  unit.stamina = 2; // Below Basic Attack's 3 stamina cost; the skill costs none.
  unit.mana = 100;
  // This regression isolates skill execution; keep the actor alive despite
  // the corrected low starting HP pool used by ordinary summoned creatures.
  unit.baseMaxHp = 1000;
  unit.maxHp = 1000;
  unit.hp = 1000;

  E.startCombat(state, "Creature Skill Test", { partySize: 2 });
  // Isolate execution of the unlocked skill from the AI's weighted choice
  // by excluding Basic Attack with zero stamina; the active skill itself has
  // explicit zero stamina cost and remains affordable.
  unit.stackOrders = "chase";
  unit.orders = "chase";
  unit.battlePoints = skill.bpCost;
  unit.turnBP = skill.bpCost;
  unit.playstyle.action_preferences.use_skill = 100;
  unit.playstyle.action_preferences.attack = 0;
  unit.playstyle.skill_preferences.physical = 100;
  assert.ok(window.GameSkillSystem.getUnlockedSkills(unit, {}).some(entry => entry.id === skill.id),
    "the explicitly unlocked creature skill must be present in the combat action pool");
  const enemies = state.combat.enemies;
  const target = enemies[0];
  target.position = { x: unit.position.x + 1, y: unit.position.y };
  target.stamina = 0; // Prevent random dodge, block, or parry reactions.
  target.evasion = 0;
  skill.accuracy = 100;
  for (const enemy of enemies) if (enemy !== target) enemy.status = "defeated";
  unit.turnBP = 10;
  const hpBefore = target.hp;
  const originalRandom = Math.random;
  let hpAfter;
  try {
    // Fix the combat roll so this test covers skill execution, not hit-roll variance.
    Math.random = () => 0.5;
    E.nextBattleTurn(state);
    hpAfter = target.hp;
  } finally {
    Math.random = originalRandom;
  }

  assert.ok(state.combat.log.some(line => line.includes("used " + skill.name)), "creature should execute its unlocked skill");
  assert.ok(hpAfter < hpBefore, "creature skill should damage an invader");
});

test("Uncaring Slimes ignore unlocked self-support skills", () => {
  const { state, unit } = summon("slime", "slime");
  const skill = unit.skillPools.active.find(entry => entry.name === "Regenerate");
  assert.ok(skill);
  unit.unlockedActiveSkillIds = [skill.id];
  unit.playstyle.action_preferences.use_skill = 100;
  unit.hp = Math.floor(unit.maxHp * .5);
  unit.stamina = 100;
  unit.mana = 100;

  E.startCombat(state, "Uncaring Slime Support Test", { partySize: 2 });
  E.nextBattleTurn(state);

  assert.equal(state.combat.log.some(line => line.includes("used " + skill.name)), false,
    "an uncaring Slime should ignore support skills, even when only one is unlocked");
});

test("legacy Slime saves migrate to the uncaring personality and prey-seeking profile", () => {
  const { state, unit } = summon("slime", "slime");
  unit.personality = "cautious";
  unit.playstyle.survival.self_preservation = 95;
  unit.playstyle.movement.disengage = 95;

  const loaded = E.load(E.save(state));
  const restored = loaded.units.find(entry => entry.id === unit.id);
  assert.equal(restored.personality, "uncaring");
  assert.equal(restored.playstyle.survival.self_preservation, 0);
  assert.equal(restored.playstyle.movement.disengage, 0);
  assert.equal(restored.playstyle.movement.pursue, 100);
});

test("creature personality and skill pools rehydrate on save load", () => {
  const { state, unit } = summon("wolf", "wolf");
  const savedProfile = JSON.parse(JSON.stringify(unit.playstyle));
  const savedPersonality = unit.personality;
  const savedSkills = [...unit.unlockedActiveSkillIds];
  const loaded = E.load(E.save(state));
  const restored = loaded.units.find(entry => entry.id === unit.id);
  assert.deepEqual(restored.playstyle, savedProfile);
  assert.equal(restored.personality, savedPersonality);
  assert.deepEqual(restored.unlockedActiveSkillIds, savedSkills);
  assert.equal(restored.creatureSkillPools, true);
  assert.equal(restored.skillPools.active.length, 10);
});


test("selected creature skills stay fixed across rival raid-profile deferral and hydration", () => {
  const state=E.createInitialState({id:"rival-hydration-stability",country:"Test",lat:0,lng:0});
  state.player.race="dragon";state.player.stats.Creation="S";state.world=state.world||{};state.world.isRivalDemonLordSimulation=true;
  E.summonUnit(state,"dragon_ancient",1,{x:1,y:1},true);
  const unit=state.units[0];assert.equal(unit.deferRaidProfile,true);
  E.hydrateRivalDemonLordRaidProfiles(state);
  E.recordVeterancyEvent(state,unit,"kill",{targetRank:"F",targetId:"raid-kill"});
  const career=JSON.parse(JSON.stringify(unit.veterancyRecord));
  const active=[...unit.unlockedActiveSkillIds],passive=[...unit.unlockedPassiveSkillIds];
  assert.equal(active.length,4);assert.equal(passive.length,1);
  E.prepareRivalDemonLordSimulationState(state,"dragon");
  assert.equal(unit.deferRaidProfile,true);assert.deepEqual(unit.skillPools,{});
  assert.equal(unit.classPersonality,undefined);assert.equal(unit.veterancyPersonality,undefined);assert.equal(unit.veterancyPerks,undefined);
  assert.deepEqual(unit.veterancyRecord,career);
  assert.deepEqual(unit.unlockedActiveSkillIds,active);assert.deepEqual(unit.unlockedPassiveSkillIds,passive);
  E.hydrateRivalDemonLordRaidProfiles(state);
  assert.deepEqual(unit.unlockedActiveSkillIds,active);assert.deepEqual(unit.unlockedPassiveSkillIds,passive);
  assert.deepEqual(unit.veterancyRecord,career);assert.ok(unit.veterancyPersonality&&unit.classPersonality);
});

