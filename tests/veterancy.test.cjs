const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  },
  GameClassCatalog: {
    classes: []
  }
};

require("../class-skill-profiles.js");
require("../skill-system.js");
const encodedClasses = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const classSource = JSON.parse(zlib.gunzipSync(Buffer.from(encodedClasses, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classSource);
window.GameClassCatalog = classSource;
window.GameSkillCatalogue = window.GameSkillSystem.build(classSource);
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function createState() {
  return E.createInitialState({ id: "veterancy-regression", country: "Test", countryId: "test", lat: 0, lng: 0 });
}

function makeHero(overrides = {}) {
  const profile = window.GameSkillCatalogue.classes.footman;
  return {
    id: "career-hero",
    name: "Career Hero",
    displayName: "Career Hero",
    isNamedAdventurer: true,
    isAdventurer: true,
    status: "active",
    level: 7,
    xp: 123,
    totalXP: 123,
    sp: 0,
    hp: 75,
    maxHp: 75,
    rank: "A",
    overallRank: "A",
    className: profile.className,
    classRank: profile.rank,
    statRanks: { ...profile.statRanks },
    statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    classProgression: {
      currentClassId: profile.classId, currentClassLevel: 7, characterLevel: 7,
      previousClasses: [], classUnlocks: [{ classId: profile.classId, level: 1 }],
      unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
    },
    ...overrides
  };
}
function makeMonster(overrides = {}) {
  return {
    id: "career-monster", name: "Career Monster", unitKey: "goblin",
    status: "active", level: 7, rank: "C", overallRank: "C",
    hp: 75, maxHp: 75, sp: 0, ...overrides
  };
}

test("monster stacks continue investing in their strongest stat after all stats reach S", () => {
  const stack = {
    id: "strongest-stack", unitKey: "goblin", level: 20, rank: "A", sp: 1,
    statRanks: { Body: "S", Power: "A", Magic: "D", Mana: "F", Knowledge: "F" },
    statProgress: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    statInvestment: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 }
  };
  const invested = E.autoInvestCharacterSP(stack, 1, { stack: true });
  assert.equal(invested.invested[0].stat, "Power");
  assert.equal(stack.sp, 0);

  const capped = {
    id: "fully-capped-stack", unitKey: "goblin", level: 100, rank: "S", sp: 3,
    statRanks: { Body: "S", Power: "S", Magic: "S", Mana: "S", Knowledge: "S" },
    statProgress: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    statInvestment: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 }
  };
  const preserved = E.autoInvestCharacterSP(capped, 3, { stack: true });
  assert.equal(preserved.spent, 3);
  assert.equal(preserved.remainingSP, 0);
  assert.equal(capped.sp, 0);
  assert.equal(Object.values(capped.statInvestment).reduce((sum, points) => sum + points, 0), 3);
  assert.ok(Object.values(capped.statRanks).every(rank => rank === "S"));
});

test("monster battle participation still earns Veterancy XP and five SP per star", () => {
  const hero = makeMonster();
  const before = { level: hero.level, xp: hero.xp, totalXP: hero.totalXP };
  E.ensureCharacterStats(hero);
  for (let i = 0; i < 3; i++) E.recordVeterancyEvent(null, hero, "battle", { won: true, survived: true, label: "Test battle" });
  const summary = E.getVeterancySummary(hero);
  assert.equal(summary.stars, 1);
  assert.equal(summary.rank, "1 Star");
  assert.equal(summary.xp, 120);
  assert.equal(summary.xpForNextStar, 250);
  assert.equal(summary.career.battles, 3);
  assert.equal(summary.career.battlesSurvived, 3);
  assert.equal(summary.career.battlesWon, 3);
  assert.deepEqual(before, { level: hero.level, xp: hero.xp, totalXP: hero.totalXP });
  assert.equal(hero.veterancySP, 0, "non-Demon-Lord monster characters automatically invest Veterancy SP");
  assert.equal(summary.statPointsPerStar, 5);
});

test("Adventurers earn a star from 30 kills, reset all three tracks, and invest five points by class priority", () => {
  const hero = makeHero();
  const originalLevel = hero.level, originalXP = hero.xp, originalTotalXP = hero.totalXP;
  const expectedPriority = window.GameSkillCatalogue.classes.footman.statInvestmentPriority;
  for (let i = 0; i < 29; i++) {
    E.recordVeterancyEvent(null, hero, "kill", {
      target: { id: "training-target-" + i, name: "Training Target " + i, unitKey: "dummy-" + i, rank: "A" },
      targetId: "training-target-" + i
    });
  }
  let summary = E.getVeterancySummary(hero);
  assert.equal(summary.stars, 0);
  assert.equal(summary.currentProgress.kills, 29);
  E.recordVeterancyEvent(null, hero, "kill", {
    target: { id: "training-target-29", name: "Training Target 29", unitKey: "dummy-29", rank: "A" },
    targetId: "training-target-29"
  });
  summary = E.getVeterancySummary(hero);
  assert.equal(summary.stars, 1);
  assert.deepEqual(summary.currentProgress, { kills: 0, healing: 0, effectTurns: 0 });
  assert.equal(hero.veterancySP, 0, "all five Veterancy SP should be allocated automatically");
  const firstEligible = expectedPriority.find(stat => hero.statRanks[stat] !== "S");
  assert.ok(firstEligible);
  assert.ok((hero.statInvestment[firstEligible] || 0) + (hero.statProgress[firstEligible] || 0) > 0,
    "class priority must receive the first Veterancy investment");
  assert.equal(hero.level, originalLevel);
  assert.equal(hero.xp, originalXP);
  assert.equal(hero.totalXP, originalTotalXP);
  assert.equal(hero.veterancyRecord.behaviorTotals, undefined);
  assert.equal(hero.veterancyRecord.pendingBehaviorScores, undefined);
  assert.equal(hero.veterancyPersonality, undefined);
});

test("Adventurers can earn Veterancy through effective healing equivalents alone", () => {
  const healer = makeHero({ maxHp: 75, hp: 75 });
  const target = makeMonster({ id: "injured-target", hp: 0, maxHp: 75 });
  const referenceDamage = healer.maxHp / 3;
  assert.equal(referenceDamage, 25);
  E.recordVeterancyContribution(null, healer, target, "healing", 2250, null, null, 1);
  const summary = E.getVeterancySummary(healer);
  assert.equal(summary.stars, 1);
  assert.equal(summary.lastStarSource, "healing");
  assert.deepEqual(summary.currentProgress, { kills: 0, healing: 0, effectTurns: 0 });
});

test("Adventurer effect-turn progress counts only useful added duration per target", () => {
  const caster = makeHero({
    statRanks: { Magic: "S", Mana: "F", Body: "A", Power: "A", Knowledge: "D" }
  });
  const skill = { id: "test-rend", actionType: "debuff", isMagical: true };
  const target = { id: "rend-target", statusEffects: [{ id: "existing-root", key: "rooted", remainingTurns: 3 }] };
  const refreshed = E.applySkillStatusEffect(target, { key: "rooted", amount: 30, duration: 4 }, skill, caster, { turn: 1 });
  assert.equal(refreshed.duration, 4);
  assert.equal(refreshed.durationDelta, 1);
  assert.equal(target.statusEffects.find(effect => effect.key === "rooted").remainingTurns, 4);
  let summary = E.getVeterancySummary(caster);
  assert.equal(summary.currentProgress.effectTurns, 1);
  const weakerRefresh = E.applySkillStatusEffect(target, { key: "rooted", amount: 30, duration: 3 }, skill, caster, { turn: 1 });
  assert.equal(weakerRefresh.durationDelta, 0);
  summary = E.getVeterancySummary(caster);
  assert.equal(summary.currentProgress.effectTurns, 1);
});

test("an AoE effect credits each affected target for its actual added turns", () => {
  const caster = makeHero({ statRanks: { Magic: "S", Mana: "F", Body: "A", Power: "A", Knowledge: "D" } });
  const skill = { id: "party-root", actionType: "control", isMagical: true };
  const targets = Array.from({ length: 5 }, (_, index) => ({ id: "aoe-target-" + index, statusEffects: [] }));
  for (const target of targets) {
    const applied = E.applySkillStatusEffect(target, { key: "rooted", duration: 3 }, skill, caster, { turn: 1 });
    assert.equal(applied.durationDelta, 3);
  }
  const summary = E.getVeterancySummary(caster);
  assert.equal(summary.currentProgress.effectTurns, 15,
    "five targets affected for three turns contribute fifteen effect-turns");
});

test("Magic scales Rend intensity and damage vulnerability while Mana scales duration", () => {
  const fCaster = makeHero({ statRanks: { Magic: "F", Mana: "F", Body: "A", Power: "S", Knowledge: "D" } });
  const sCaster = makeHero({
    statRanks: { Magic: "S", Mana: "S", Body: "A", Power: "A", Knowledge: "D" },
    statInvestment: { Magic: 168, Mana: 168, Body: 0, Power: 0, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 }
  });
  const skill = { id: "rend-spell", actionType: "debuff", isMagical: true };
  const fTarget = { id: "f-target", statusEffects: [] };
  const sTarget = { id: "s-target", statusEffects: [] };
  const fApplied = E.applySkillStatusEffect(fTarget, { key: "rended", amount: 30, duration: 1 }, skill, fCaster, { turn: 1 });
  const sApplied = E.applySkillStatusEffect(sTarget, { key: "rended", amount: 30, duration: 1 }, skill, sCaster, { turn: 1 });
  assert.equal(fApplied.amount, 30);
  assert.equal(sApplied.amount, 60,
    "lifetime SP already represented in S rank must not be applied a second time");
  assert.ok(E.spellAttackPower(sCaster, 50) > E.spellAttackPower(fCaster, 50),
    "higher Magic rank and allocated Magic SP increase direct spell damage through the established stat formula");
  assert.equal(E.skillEffectDuration(skill, fCaster, 1), 1);
  assert.equal(E.skillEffectDuration(skill, sCaster, 1), 3,
    "S Mana remains exactly three turns despite 168 lifetime invested SP");
  assert.equal(sTarget.statusEffects.find(effect => effect.key === "rended").remainingTurns, 3);
  const partiallyInvested = { ...fCaster, statProgress: { ...fCaster.statProgress, Magic: 50, Mana: 50 } };
  assert.ok(E.magicStatMultiplier(partiallyInvested) > E.magicStatMultiplier(fCaster),
    "unspent partial Magic investment contributes to spell output");
  assert.ok(E.manaEffectDurationMultiplier(partiallyInvested) > E.manaEffectDurationMultiplier(fCaster),
    "unspent partial Mana investment contributes to applied duration");
  assert.equal(E.statusIncomingDamageMultiplier(fTarget, null, "melee"), 1.3,
    "a 30% Rend increases incoming damage by 30% at F Magic");
  assert.equal(E.statusIncomingDamageMultiplier(sTarget, null, "melee"), 1.6,
    "the same 30% Rend becomes 60% vulnerability at S Magic");
});

test("Knowledge improves stealth strength and observer detection without bypassing stealth rules", () => {
  const stealthLow = { id: "low-knowledge-stealth", stealthActive: true, stealthTier: 2,
    statRanks: { Knowledge: "F", Magic: "F", Mana: "F", Body: "F", Power: "F" } };
  const stealthHigh = { ...stealthLow, id: "high-knowledge-stealth",
    statRanks: { ...stealthLow.statRanks, Knowledge: "S" } };
  assert.ok(E.stealthEffectiveTier(stealthHigh) > E.stealthEffectiveTier(stealthLow));
  const hiddenTarget = { id: "hidden-target", stealthActive: true, stealthTier: 2,
    statRanks: { Knowledge: "B", Magic: "F", Mana: "F", Body: "F", Power: "F" } };
  const weakObserver = { id: "weak-observer", rank: "S",
    statRanks: { Knowledge: "F", Magic: "S", Mana: "S", Body: "S", Power: "S" } };
  const strongObserver = { ...weakObserver, id: "strong-observer",
    statRanks: { ...weakObserver.statRanks, Knowledge: "S" } };
  assert.equal(E.stealthCanDetect(weakObserver, hiddenTarget), false);
  assert.equal(E.stealthCanDetect(strongObserver, hiddenTarget), true);
  const state = createState();
  assert.ok(E.stealthDetectionChance(state, { x: 0, y: 0 }, strongObserver, hiddenTarget) >
    E.stealthDetectionChance(state, { x: 0, y: 0 }, weakObserver, hiddenTarget));
});

test("Demon Lord keeps Veterancy stat points available for manual investment", () => {
  const dl = { id: "player", isDemonLord: true, level: 20, rank: "A", overallRank: "A", sp: 0,
    statRanks: { Body: "A", Power: "A", Magic: "A", Mana: "A", Knowledge: "A" },
    statProgress: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    statInvestment: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 } };
  for (let i = 0; i < 3; i++) E.recordVeterancyEvent(null, dl, "battle", { won: true, survived: true });
  assert.equal(E.getVeterancySummary(dl).stars, 1);
  assert.equal(dl.veterancySP, 5);
  const invested = E.investVeterancyStat(dl, "Power", 3);
  assert.equal(invested.spentVeterancySP, 3);
  assert.equal(invested.remainingVeterancySP, 2);
  assert.equal(dl.statProgress.Power, 3);
});

test("legacy Veterancy records are topped up to five stat points per earned star exactly once", () => {
  const dl = {
    id: "player", isDemonLord: true, level: 20, rank: "A", overallRank: "A", sp: 0,
    statRanks: { Body: "A", Power: "A", Magic: "A", Mana: "A", Knowledge: "A" },
    statProgress: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    statInvestment: { Body: 0, Power: 0, Magic: 0, Mana: 0, Knowledge: 0 },
    veterancyRecord: { stars: 2, xp: 250, veterancySP: 2, spAwardVersion: 1 }
  };
  assert.equal(E.getVeterancySummary(dl).veterancySP, 10);
  assert.equal(E.getVeterancySummary(dl).veterancySP, 10, "the one-time migration must not duplicate points");
});

test("creature Veterancy tiers equip stronger versions of the creature's own skills", () => {
  const state = createState();
  const stack = E.summonUnit(state, "rat", 1, { x: 1, y: 1 }, true);
  stack.level = 40;
  stack.veterancyRecord = { stars: 3, xp: 450, veterancySP: 0, spAwardVersion: 2, career: {} };
  const originalIds = stack.unlockedActiveSkillIds.slice();
  E.getVeterancySummary(stack);
  assert.equal(stack.unlockedActiveSkillIds.length, originalIds.length, "Veterancy replaces skills without adding active slots");
  const unlocked = window.GameSkillSystem.getUnlockedSkills(stack, window.GameSkillCatalogue || {});
  assert.equal(unlocked.length, originalIds.length);
  assert.ok(unlocked.every(skill => skill.veterancyUpgrade && skill.veterancyTier === 1));
  const root = E.catalogs.units.rat;
  for (const upgraded of unlocked) {
    const source = root.skillPools.active.find(skill => skill.id === upgraded.upgradeOfSkillId);
    assert.ok(source, "every veteran action maps to an actual source skill");
    assert.equal(upgraded.actionType, source.actionType);
    assert.equal(upgraded.affinity, source.affinity, "Veterancy cannot change elemental affinity");
    assert.equal(upgraded.range, source.range);
    assert.equal(upgraded.resource, source.resource);
    assert.equal(upgraded.staminaCost, source.staminaCost);
    assert.equal(upgraded.manaCost, source.manaCost);
    assert.equal(upgraded.bpCost, source.bpCost);
    const stronger = upgraded.damageMultiplier > (source.damageMultiplier || 0) ||
      upgraded.baseDamage > (source.baseDamage || 0) ||
      upgraded.baseHealing > (source.baseHealing || 0) ||
      upgraded.baseShield > (source.baseShield || 0);
    assert.ok(stronger, "veteran skill must improve the source skill's relevant output");
  }
  const pools = root.skillPools.veteran;
  for (let tier = 1; tier <= 3; tier++) {
    assert.equal(pools.filter(skill => skill.veterancyTier === tier).length, 10);
  }
});

test("every creature catalog Veteran pool upgrades its matching evolutionary skill without changing affinity or action", () => {
  const units = E.catalogs.units;
  const roots = Object.values(units).filter(unit =>
    unit?.creatureSkillPools && Number(unit.evolution) === 0 && (unit.evolutionRootId || unit.id) === unit.id
  );
  assert.ok(roots.length >= 100, "all race and base creature roots should have Veterancy pools");
  const output = skill => {
    if (skill.actionType === "support") {
      const direct = Math.max(Number(skill.baseHealing) || 0, Number(skill.baseShield) || 0);
      if (direct > 0) return direct;
      return (skill.statusEffects || []).reduce((sum, effect) =>
        sum + (Number(effect.amount) || 0) + (Number(effect.duration) || 0) + (Number(effect.chance) || 0), 0);
    }
    return Math.max(Number(skill.damageMultiplier) || 0, Number(skill.baseDamage) || 0);
  };
  for (const root of roots) {
    let previousTier = null;
    for (let tier = 1; tier <= 3; tier++) {
      const key = "tier" + tier;
      const stage = tier - 1;
      const form = stage === 0 ? root : units[root.id + "_evo" + stage];
      const sourcePool = form?.skillPools?.active || [];
      const veteranPool = (root.skillPools?.veteran || []).filter(skill => skill.veterancyTier === tier);
      assert.equal(sourcePool.length, 10, root.id + " tier " + tier + " source pool");
      assert.equal(veteranPool.length, 10, root.id + " tier " + tier + " veteran pool");
      for (let index = 0; index < 10; index++) {
        const source = sourcePool[index];
        const upgraded = veteranPool[index];
        assert.equal(upgraded.upgradeOfSkillId, source.id);
        const rootSource=root.skillPools.active[index];
        assert.equal(source.actionType, rootSource.actionType,
          "an evolved form must not change the action represented by its root skill");
        assert.deepEqual((source.statusEffects || []).map(effect => effect.key),
          (rootSource.statusEffects || []).map(effect => effect.key),
          "creature titles must not inject unrelated status effects into the same source skill");
        assert.equal(upgraded.actionType, rootSource.actionType,
          "Veterancy must preserve the root ability's action type through every evolution");
        assert.equal(upgraded.affinity, source.affinity, "Veterancy must not change affinity");
        assert.equal(upgraded.range, source.range);
        assert.equal(upgraded.resource, source.resource);
        assert.equal(upgraded.staminaCost, source.staminaCost);
        assert.equal(upgraded.manaCost, source.manaCost);
        assert.equal(upgraded.bpCost, source.bpCost);
        assert.ok(output(upgraded) > output(source), root.id + " " + upgraded.name + " must outperform its source");
        if (previousTier) {
          assert.ok(output(upgraded) > output(previousTier[index]),
            root.id + " " + upgraded.name + " must not regress below the preceding Veteran tier: " +
            JSON.stringify({tier,source:source.name,actionType:source.actionType,baseSkillId:upgraded.baseSkillId,
              current:{damageMultiplier:upgraded.damageMultiplier,baseDamage:upgraded.baseDamage,baseHealing:upgraded.baseHealing,baseShield:upgraded.baseShield,statusEffects:upgraded.statusEffects},
              previous:{actionType:previousTier[index].actionType,damageMultiplier:previousTier[index].damageMultiplier,baseDamage:previousTier[index].baseDamage,baseHealing:previousTier[index].baseHealing,baseShield:previousTier[index].baseShield,statusEffects:previousTier[index].statusEffects}}));
        }
      }
      previousTier = veteranPool;
    }
  }
});

test("evolved creatures retain and equip each Veteran tier on its own evolution slots", () => {
  const state = createState();
  const stack = E.summonUnit(state, "rat", 1, { x: 1, y: 1 }, true);
  const root = E.catalogs.units.rat;
  const evo1 = E.catalogs.units.rat_evo1;
  const evo2 = E.catalogs.units.rat_evo2;
  stack.level = 60;
  stack.veterancyRecord = { stars: 10, xp: 3250, veterancySP: 0, spAwardVersion: 2, career: {} };
  stack.unitKey = evo2.id;
  stack.evolution = 2;
  stack.unlockedActiveSkillIds = [
    ...root.skillPools.active.slice(0, 4).map(skill => skill.id),
    ...evo1.skillPools.active.slice(0, 2).map(skill => skill.id),
    ...evo2.skillPools.active.slice(0, 2).map(skill => skill.id)
  ];
  stack.skillPools.active = [
    ...root.skillPools.active,
    ...evo1.skillPools.active,
    ...evo2.skillPools.active
  ];
  E.applyCreatureVeterancySkillReplacements(stack);
  const equipped = window.GameSkillSystem.getUnlockedSkills(stack, window.GameSkillCatalogue || {});
  assert.equal(equipped.length, 8, "Veterancy must replace existing slots instead of creating new ones");
  assert.equal(equipped.filter(skill => skill.veterancyTier === 1).length, 4);
  assert.equal(equipped.filter(skill => skill.veterancyTier === 2).length, 2);
  assert.equal(equipped.filter(skill => skill.veterancyTier === 3).length, 2);
  const tiers = E.getVeterancySummary(stack).skillTiers;
  assert.ok(tiers.every(tier => tier.status === "ready"), "evolved forms should resolve Veterancy pools through their root catalog entry");
});

test("non-creature skill replacement tiers do not report ready without a Veteran skill pool", () => {
  const hero = makeHero({ level: 60, veterancyRecord: { stars: 10, xp: 3250, veterancySP: 0, spAwardVersion: 2 } });
  const tiers = E.getVeterancySummary(hero).skillTiers;
  assert.ok(tiers.every(tier => tier.status === "unsupported"));
});

test("only the actual killer receives career kill credit and rank alone is not a special kill", () => {
  const killer = makeHero({ id: "killer" });
  const assister = makeHero({ id: "assister" });

  E.recordVeterancyEvent(null, killer, "kill", { target: { id: "high-rank-enemy", rank: "A" }, targetId: "high-rank-enemy" });

  const career = E.getVeterancySummary(killer).career;
  assert.equal(career.kills, 1);
  assert.equal(career.vassalKills, 0);
  assert.equal(career.demonLordKills, 0);
  assert.equal(E.getVeterancySummary(assister).career.kills, 0);
});

test("vassal kills and Demon Lord kills are classified by target identity", () => {
  const hero = makeHero();
  E.recordVeterancyEvent(null, hero, "kill", { target: { id: "vassal", vassal: true, rank: "F" } });
  E.recordVeterancyEvent(null, hero, "kill", { target: { id: "demon-lord", isDemonLord: true, rank: "E" } });

  const career = E.getVeterancySummary(hero).career;
  assert.equal(career.kills, 2);
  assert.equal(career.vassalKills, 1);
  assert.equal(career.demonLordKills, 1);
});

test("career history does not count wounds or deaths", () => {
  const hero = makeHero();
  E.recordVeterancyEvent(null, hero, "battle", { won: true, survived: true, wounds: 99 });
  const deathResult = E.recordVeterancyEvent(null, hero, "death", { label: "Should not be recorded" });
  const summary = E.getVeterancySummary(hero);

  assert.equal(deathResult.reason, "unknown_event");
  assert.equal(summary.career.battles, 1);
  assert.equal(summary.career.woundsReceived, undefined);
  assert.equal(summary.career.deaths, undefined);
  assert.equal(summary.history.some(entry => entry.type === "death"), false);
});

test("class and career personalities are averaged preference by preference", () => {
  const reinforced = {
    classPersonality: { action_preferences: { attack: 70 } },
    veterancyPersonality: { action_preferences: { attack: 70 } }
  };
  const opposed = {
    classPersonality: { action_preferences: { attack: 65 } },
    veterancyPersonality: { action_preferences: { attack: 35 } }
  };

  E.attachClassPlaystyles([reinforced, opposed], { classes: [] });

  assert.equal(reinforced.playstyle.action_preferences.attack, 70);
  assert.equal(opposed.playstyle.action_preferences.attack, 50);
});

test("units with no learned veterancy behavior retain their class playstyle", () => {
  const unit = { unitKey: "slime", name: "Slime", classPersonality: { survival: { self_preservation: 0 }, movement: { disengage: 0, pursue: 100 } } };
  E.getVeterancySummary(unit);
  assert.equal(unit.playstyle.survival.self_preservation, 0);
  assert.equal(unit.playstyle.movement.disengage, 0);
  assert.equal(unit.playstyle.movement.pursue, 100);
});

test("death clears veterancy identity but preserves ordinary level and stat progression", () => {
  const hero = makeHero({ level: 21, xp: 456, sp: 7, veterancyBaseName: "Career Hero", veterancyRank: "Veteran", veterancyTitle: "Veteran", veterancyBadge: "⚜", veterancyRecord: { career: { kills: 25 } }, veterancyPersonality: { action_preferences: { attack: 90 } } });
  assert.equal(E.clearVeterancyOnDeath(hero), true);
  assert.equal(hero.veterancyRecord, undefined);
  assert.equal(hero.veterancyPersonality, undefined);
  assert.equal(hero.veterancyRank, undefined);
  assert.equal(hero.name, "Career Hero");
  assert.equal(hero.level, 21);
  assert.equal(hero.xp, 456);
  assert.equal(hero.sp, 7);
});

test("veterancy promotion does not apply passive perks or flat attribute bonuses", () => {
  const hero = makeHero({
    size: 1, baseSpeed: 20, hp: 100, maxHp: 100, mana: 100, maxMana: 100,
    veterancyPerks: [{ id: "obsolete-perk", modifiers: { accuracy: 50 } }],
    veterancyModifiers: { attributeMultiplier: 2 },
    veterancyRecord: { career: { kills: 10, battlesSurvived: 5, battlesWon: 2 } }
  });
  const baseline = makeHero({ size: 1, baseSpeed: 20, hp: 100, maxHp: 100, mana: 100, maxMana: 100 });
  E.getVeterancySummary(hero);
  assert.equal(hero.veterancyPerks, undefined);
  assert.equal(hero.veterancyModifiers, undefined);
  assert.equal(E.combatAttributes(hero).bodyMultiplier, E.combatAttributes(baseline).bodyMultiplier);
});

test("detached monster stack fragments use the root stack's single veterancy record", () => {
  const state = createState();
  const stack = {
    id: "wolf-root",
    stackRootId: "wolf-root",
    stackGroupId: "wolf-root",
    unitKey: "wolf",
    name: "Wolf",
    status: "active",
    count: 3,
    hp: 100,
    maxHp: 100
  };
  const fragment = {
    ...stack,
    id: "wolf-fragment",
    stackRootId: "wolf-root",
    stackGroupId: "wolf-root",
    count: 1,
    hp: 30,
    maxHp: 30
  };
  state.units = [stack, fragment];

  E.recordVeterancyEvent(state, fragment, "kill", { targetRank: "E", targetId: "enemy" });

  assert.equal(stack.veterancyRecord.career.kills, 1);
  assert.equal(fragment.veterancyRecord.career.kills, 1);
  assert.equal(stack.veterancyRank, fragment.veterancyRank);
  assert.equal(stack.name, fragment.name);
});

test("summoned monster stack veterancy survives save and load", () => {
  const state = createState();
  const candidate = Object.entries(E.catalogs.units).find(([, unit]) =>
    unit.summonable !== false && ["F", "E"].includes(String(unit.rank).toUpperCase()) && Number(unit.size || 1) <= 1
  );
  assert.ok(candidate, "a summonable low-rank monster exists in the unit catalogue");

  const [unitKey] = candidate;
  const stack = E.summonUnit(state, unitKey, 4, { x: 1, y: 1 }, true);
  for (let i = 0; i < 3; i++) E.recordVeterancyEvent(state, stack, "kill", { target: { unitKey: "weak-mob", rank: "F", level: 1 } });
  E.recordVeterancyEvent(state, stack, "battle", { survived: true, won: true });

  const loaded = E.load(E.save(state));
  const restored = loaded.units.find(unit => unit.id === stack.id);
  assert.ok(restored.veterancyRecord);
  assert.equal(restored.veterancyRecord.career.kills, 3);
  assert.equal(restored.veterancyRecord.career.battlesSurvived, 1);
  assert.equal(restored.veterancyStars, 0, "save/load preserves Veterancy XP even before a star is earned");
  assert.ok(restored.veterancyXP > 0);
  assert.equal(restored.veterancyPerks, undefined);
  assert.equal(restored.veterancyModifiers, undefined);
  assert.equal(restored.veterancyRecord.career.deaths, undefined);
  assert.equal(restored.veterancyRecord.career.woundsReceived, undefined);
});

test("lifetime behavior is committed after battle and shapes averaged AI preferences", () => {
  const state = createState();
  const gunner = makeMonster({
    id: "gunner", classPersonality: { movement: { maintain_distance: 50 }, formation: { backline: 50 } },
    rank: "C", level: 10
  });
  state.units = [gunner];
  const mage = { id: "enemy-mage", role: "mage", rank: "B", level: 12, status: "active", hp: 100, maxHp: 100 };
  E.recordVeterancyContribution(state, gunner, mage, "damage", 100, { x: 0, y: 0 }, { x: 5, y: 0 }, 1);
  assert.equal(gunner.veterancyRecord.behaviorTotals.longRange, 0);
  assert.ok(gunner.veterancyRecord.pendingBehaviorScores.longRange > 0);
  E.recordVeterancyEvent(state, gunner, "battle", { won: true, survived: true });
  const summary = E.getVeterancySummary(gunner);
  assert.ok(summary.behaviorTotals.longRange > 0);
  assert.ok(summary.behaviorTotals.precision > 0);
  assert.ok(gunner.veterancyPersonality.movement.maintain_distance > 50);
  assert.ok(gunner.playstyle.movement.maintain_distance >= 50);
});

test("damage contribution also awards Veterancy XP to the unit absorbing the hit", () => {
  const attacker = makeMonster({ id: "attacker" });
  const defender = makeMonster({ id: "defender" });
  E.recordVeterancyContribution(null, attacker, defender, "damage", 80, { x: 0, y: 0 }, { x: 1, y: 0 }, 1);
  assert.ok(E.getVeterancySummary(attacker).xp > 0);
  assert.ok(E.getVeterancySummary(defender).xp > 0);
});

test("national leader deceitfulness and loyalty drive diplomatic deception chance", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "alpha", name: "Alpha", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 20000 },
    { id: "beta", name: "Beta", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const source = registry.countries.alpha;
  const target = registry.countries.beta;
  const leader = registry.governmentHeads[source.leaderId] || registry.adventurers[source.leaderId];
  const targetLeader = registry.governmentHeads[target.leaderId] || registry.adventurers[target.leaderId];
  leader.nationalLeadership = {
    ...(leader.nationalLeadership || {}),
    traits: { ...(leader.nationalLeadership?.traits || {}), deceitfulness: 100, loyalty: 0 }
  };
  E.adjustRelationship(state, leader.id, targetLeader.id, { trust: 20 });
  const highChance = E.diplomacyDeceptionChance(state, leader.id, targetLeader.id);
  leader.nationalLeadership.traits.deceitfulness = 0;
  leader.nationalLeadership.traits.loyalty = 100;
  E.adjustRelationship(state, leader.id, targetLeader.id, { trust: 100 });
  const lowChance = E.diplomacyDeceptionChance(state, leader.id, targetLeader.id);
  assert.ok(highChance > 0 && highChance <= 3.5);
  assert.equal(lowChance, 0);
});

test("world autoresolve records participation to persistent named adventurers", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "source", name: "Source", origin: "Old English", factionAlignment: "order", startingAdventurerPopulation: 20000 },
    { id: "target", name: "Target", origin: "Old English", factionAlignment: "neutral", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const sourceParty = registry.parties[registry.countries.source.partyIds[0]];
  const targetParty = registry.parties[registry.countries.target.partyIds[0]];
  const heroId = sourceParty.memberIds[0];
  const hero = registry.adventurers[heroId];
  const result = E.resolveWorldRaidBattle(state, {
    operation: { id: "career-world-battle", mission: "dungeon_clear" },
    attackerPartyId: sourceParty.id,
    attackerParty: sourceParty,
    attackerMembers: sourceParty.memberIds.map(id => registry.adventurers[id]),
    defenderPartyId: targetParty.id,
    defenderParty: targetParty,
    defenderMembers: targetParty.memberIds.map(id => registry.adventurers[id]),
    targetKind: "party",
    targetSite: { id: "target-party", name: "Target Party", rank: "F" },
    mission: "demon_party_hunt",
    random: () => 0.5
  });

  assert.ok(result.battleReport);
  assert.equal(hero.veterancyRecord.career.battles, 1);
  assert.equal(hero.veterancyRecord.career.battlesSurvived, 1);
});

test("allied monster stacks ignore resource conservation and Veterancy-derived resource preferences", () => {
  const monster = {
    id: "resource-blind-monster",
    unitKey: "rat",
    creatureSkillPools: true,
    isAdventurer: false,
    resourcePersonality: "reservist",
    classPersonality: { survival: { resource_conservation: 100 } },
    veterancyPersonality: { survival: { resource_conservation: 100 } },
    playstyle: { survival: { resource_conservation: 100 } }
  };
  assert.equal(E.resourceConservationScore(monster), 0);
  assert.equal(E.resourceConservationScore({ vassal: true, resourcePersonality: "reservist" }), 0);
});

test("adventurer resource management uses its own temperament or class profile, never Veterancy", () => {
  const hero = makeHero({
    classPersonality: { survival: { resource_conservation: 80 } },
    veterancyPersonality: { survival: { resource_conservation: 0 } },
    playstyle: { survival: { resource_conservation: 40 } }
  });
  E.getVeterancySummary(hero);
  assert.equal(hero.veterancyPersonality, undefined, "Adventurers do not accumulate or retain Veterancy personality state");
  assert.equal(hero.veterancyRecord.behaviorTotals, undefined);
  assert.equal(hero.veterancyRecord.pendingBehaviorScores, undefined);
  assert.equal(E.resourceConservationScore(hero), 80);
  hero.resourcePersonality = "explosive";
  assert.equal(E.resourceConservationScore(hero), 0);
  hero.resourcePersonality = "balanced";
  assert.equal(E.resourceConservationScore(hero), 50);
  hero.resourcePersonality = "reservist";
  assert.equal(E.resourceConservationScore(hero), 100);
});


test("foreign Demon Lord cohort turns refresh Veterancy for monster roots, stack fragments, and vassals", () => {
  const state = createState();
  state.world = { ...(state.world || {}), isRivalDemonLordSimulation: true };
  const rat = E.catalogs.units.rat;
  const root = {
    id: "foreign-rat-root",
    unitKey: "rat",
    name: "Rat",
    status: "active",
    level: 40,
    count: 2,
    hp: 100,
    maxHp: 100,
    stackRootId: "foreign-rat-root",
    stackGroupId: "foreign-rat-root",
    deferRaidProfile: true,
    creatureSkillPools: false,
    skillPools: {},
    unlockedActiveSkillIds: [rat.skillPools.active[0].id],
    statRanks: { Body: "E", Power: "E", Magic: "E", Mana: "E", Knowledge: "E" },
    veterancyRecord: { version: 3, xp: 450, stars: 0, veterancySP: 0, spAwardVersion: 2, career: {} }
  };
  const fragment = {
    ...root,
    id: "foreign-rat-fragment",
    count: 1,
    stackRootId: root.id,
    stackGroupId: root.id,
    unlockedActiveSkillIds: [...root.unlockedActiveSkillIds],
    veterancyRecord: structuredClone(root.veterancyRecord)
  };
  const vassal = {
    id: "foreign-vassal",
    name: "Foreign Vassal",
    vassal: true,
    status: "active",
    level: 8,
    statRanks: { Body: "E", Power: "E", Magic: "E", Mana: "E", Knowledge: "E" },
    veterancyRecord: { version: 3, xp: 250, stars: 0, veterancySP: 0, spAwardVersion: 2, career: {} }
  };
  const proxy = { id: "foreign-vassal-proxy", vassal: true, vassalId: vassal.id, status: "active" };
  state.units = [root, fragment, proxy];
  state.vassals = [vassal];

  const refreshed = E.refreshRivalDemonLordUnitVeterancy(state, 12);

  assert.equal(refreshed.globalTurn, 12);
  assert.equal(refreshed.unitsRefreshed, 1, "a stack is refreshed once through its root");
  assert.equal(refreshed.vassalsRefreshed, 1);
  assert.equal(root.veterancyRecord.xp, 450, "a cohort refresh must not create free Veterancy XP");
  assert.equal(root.veterancyStars, 3);
  assert.equal(root.veterancyRecord.veterancySPAwardedTotal, 15);
  assert.equal(root.veterancyRecord.lastRefreshedTurn, 12);
  assert.equal(root.veterancySkillState.equippedSkillIds.length, 4,
    "deferred monster raid profiles initialize their active slots and receive eligible Veteran upgrades");
  const tierOneSkillIds = new Set(rat.skillPools.veteran.filter(skill => skill.veterancyTier === 1).map(skill => skill.id));
  assert.equal(root.unlockedActiveSkillIds.filter(id => tierOneSkillIds.has(id)).length, 4,
    "all four unlocked active skills must be upgraded at the first Veterancy skill tier");
  assert.equal(fragment.veterancyRecord.stars, 3, "all fragments share their root stack's Veterancy record");
  assert.equal(fragment.veterancyRecord.lastRefreshedTurn, 12);
  assert.equal(vassal.veterancyRecord.xp, 250, "vassals retain earned XP rather than receiving idle-turn XP");
  assert.equal(vassal.veterancyStars, 2);
  assert.equal(vassal.veterancyRecord.veterancySPAwardedTotal, 10);
  assert.equal(vassal.veterancyRecord.lastRefreshedTurn, 12);
  assert.equal(proxy.veterancyRecord.stars, 2, "the deployed vassal proxy mirrors its canonical Veterancy state");
});


test("TEST preset sets named Adventurers to ten stars, awards only missing Veterancy SP, and preserves ordinary progression", () => {
  const state = createState();
  const hero = makeHero();
  const ordinary = { level: hero.level, xp: hero.xp, totalXP: hero.totalXP, classLevel: hero.classProgression.currentClassLevel };
  state.world.order.namedAdventurers = {
    initialized: true,
    adventurers: { [hero.id]: hero },
    governmentHeads: {},
    countries: {},
    parties: {},
    storyCharacters: {}
  };

  const first = E.debugSetAllNamedCharactersMaxVeterancy(state);
  assert.equal(first.updated, 1);
  assert.equal(first.stars, 10);
  assert.equal(first.spAwarded, 50);
  assert.equal(first.spInvested + first.spRemaining, 50);
  assert.equal(hero.veterancyRecord.stars, 10);
  assert.equal(hero.veterancyRecord.veterancySPAwardedTotal, 50);
  assert.equal(hero.veterancyStars, 10);
  assert.equal(hero.veterancyBadge, "★★★★★★★★★★");
  assert.equal(hero.veterancyRecord.veterancySP, hero.veterancySP);
  assert.ok(first.spInvested > 0, "the existing class investment policy should auto-invest available Veterancy SP");

  const second = E.debugSetAllNamedCharactersMaxVeterancy(state);
  assert.equal(second.spAwarded, 0, "repeating the test preset must not award the same SP again");
  assert.equal(second.spInvested, 0);
  assert.equal(hero.veterancyRecord.veterancySPAwardedTotal, 50);
  assert.equal(hero.veterancyRecord.stars, 10);
  assert.deepEqual({
    level: hero.level,
    xp: hero.xp,
    totalXP: hero.totalXP,
    classLevel: hero.classProgression.currentClassLevel
  }, ordinary, "ordinary character level and XP must remain unchanged");
});
