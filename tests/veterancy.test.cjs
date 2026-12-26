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
    classes: {}
  },
  GameClassCatalog: {
    classes: []
  }
};

require("../data/monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E = window.GameEngine;

function createState() {
  return E.createInitialState({ id: "veterancy-regression", country: "Test", countryId: "test", lat: 0, lng: 0 });
}

function makeHero(overrides = {}) {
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
    rank: "C",
    overallRank: "C",
    className: "Ranger",
    classProgression: { currentClassId: "ranger" },
    ...overrides
  };
}

test("monster stacks invest into their strongest uncapped stat and keep SP when all stats reach S", () => {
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
  assert.equal(preserved.spent, 0);
  assert.equal(preserved.remainingSP, 3);
  assert.equal(capped.sp, 3);
});

test("career veterancy promotes from visible career criteria without changing character XP or level", () => {
  const hero = makeHero();
  const before = { level: hero.level, xp: hero.xp, totalXP: hero.totalXP };

  for (let i = 0; i < 3; i++) E.recordVeterancyEvent(null, hero, "kill", { targetRank: "F", targetId: "mob-" + i });
  E.recordVeterancyEvent(null, hero, "battle", { won: false, survived: true, label: "Test battle" });

  const summary = E.getVeterancySummary(hero);
  assert.equal(summary.rank, "Blooded");
  assert.equal(summary.nextRank, "Seasoned");
  assert.deepEqual(before, { level: hero.level, xp: hero.xp, totalXP: hero.totalXP });
  assert.equal(summary.career.kills, 3);
  assert.equal(summary.career.battlesSurvived, 1);
  assert.equal(summary.history.filter(entry => entry.type === "promotion" && entry.rank === "Blooded").length, 1);
  assert.ok(summary.criteria.some(item => item.key === "kills" && item.current === 3 && item.required === 10));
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
  for (let i = 0; i < 3; i++) E.recordVeterancyEvent(state, stack, "kill", { targetRank: "F" });
  E.recordVeterancyEvent(state, stack, "battle", { survived: true, won: true });

  const loaded = E.load(E.save(state));
  const restored = loaded.units.find(unit => unit.id === stack.id);
  assert.ok(restored.veterancyRecord);
  assert.equal(restored.veterancyRecord.career.kills, 3);
  assert.equal(restored.veterancyRecord.career.battlesSurvived, 1);
  assert.equal(restored.veterancyRank, "Blooded");
  assert.equal(restored.veterancyPerks, undefined);
  assert.equal(restored.veterancyModifiers, undefined);
  assert.equal(restored.veterancyRecord.career.deaths, undefined);
  assert.equal(restored.veterancyRecord.career.woundsReceived, undefined);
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
