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
require("../engine.js");
const E = window.GameEngine;

test("ordinary character investment is cumulative across rank advances and remains uncapped at S", () => {
  const character = {
    id: "cumulative-human",
    race: "Human",
    rank: "F",
    level: 1,
    sp: 173,
    statRanks: { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
    statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 }
  };

  const toA = E.investCharacterStat(character, "Power", 99);
  assert.equal(toA.statRank, "A");
  assert.equal(toA.investment, 99, "all 99 invested points remain recorded");
  assert.equal(toA.statProgress, 31, "only 31 points are currently toward A→S");

  const toS = E.investCharacterStat(character, "Power", 69);
  assert.equal(toS.statRank, "S");
  assert.equal(toS.investment, 168, "the 168 points used to reach S remain cumulative");
  assert.equal(toS.statProgress, 0);

  const beyondS = E.investCharacterStat(character, "Power", 5);
  assert.equal(beyondS.statRank, "S");
  assert.equal(beyondS.investment, 173);
  assert.equal(beyondS.statProgress, 0);
  assert.equal(character.sp, 0);
});

test("lifetime investment continues to affect the tactical stat multiplier after S", () => {
  const make = (powerRank, invested, overallRank, otherRanks) => ({
    id: "power-scaling-" + powerRank + "-" + invested,
    race: "Human",
    rank: overallRank,
    size: 1,
    statRanks: { Magic: otherRanks, Mana: otherRanks, Body: otherRanks, Power: powerRank, Knowledge: otherRanks },
    statInvestment: { Magic: 0, Mana: 0, Body: 0, Power: invested, Knowledge: 0 },
    statProgress: { Magic: 0, Mana: 0, Body: 0, Power: 0, Knowledge: 0 }
  });
  const highInvestmentA = E.combatAttributes(make("A", 99, "A", "A")).powerMultiplier;
  const zeroInvestmentS = E.combatAttributes(make("S", 0, "F", "F")).powerMultiplier;
  assert.ok(highInvestmentA > zeroInvestmentS,
    "a heavily invested A-rank stat can exceed an uninvested S-rank stat when the S-ranker has a much lower overall rank");
  const sBefore = E.combatAttributes(make("S", 0, "S", "S")).powerMultiplier;
  const sAfter = E.combatAttributes(make("S", 100, "S", "S")).powerMultiplier;
  assert.ok(sAfter > sBefore, "points invested beyond S still contribute to tactical stat strength");
});

test("Demon Lord rank progress is separate from lifetime SP and S-rank investment is unlimited", () => {
  const state = E.createInitialState({
    id: "cumulative-demon-lord-test",
    country: "Test",
    countryId: "test-country",
    lat: 0,
    lng: 0
  });
  state.player.stats.Body = "A";
  state.player.statInvestment = { Body: 162 };
  state.player.statProgress = { Body: 95 };
  state.player.sp = 9;

  const before = E.demonLordStatInvestment(state, "Body");
  assert.equal(before.rank, "A");
  assert.equal(before.invested, 162);
  assert.equal(before.progress, 95);
  assert.equal(before.remaining, 5);

  const result = E.investDemonLordStat(state, "Body", 9);
  assert.equal(result.rank, "S");
  assert.equal(result.investment, 171);
  assert.equal(result.progress, 0);
  assert.equal(result.spent, 9);
  assert.equal(result.remainingSP, 0);

  const after = E.demonLordStatInvestment(state, "Body");
  assert.equal(after.rank, "S");
  assert.equal(after.invested, 171);
  assert.equal(after.progress, 0);
  assert.equal(after.maxed, true);
  assert.equal(after.remaining, 0);

  state.player.sp = 4;
  const overcap = E.investDemonLordStat(state, "Body", 4);
  assert.equal(overcap.rank, "S");
  assert.equal(overcap.investment, 175);
  assert.equal(overcap.spent, 4);
});
