const test = require("node:test");
const assert = require("node:assert/strict");

global.window = {};
const raceSkills = require("../data/demon_lord_race_skills.js");

const raceKeys = [
  "human", "oni", "demonic", "elf", "dwarf", "slime",
  "beast", "fairy", "vampiric", "dragon", "fallen_angel"
];
const rankIndices = { E: 0, D: 1, C: 2, B: 3, A: 4, S: 5 };

test("every Demon Lord race has exactly twenty tailored active skills and at least five in each category", () => {
  assert.deepEqual(raceSkills.raceKeys, raceKeys);
  let total = 0;
  const allIds = new Set();
  for (const race of raceKeys) {
    const pool = raceSkills.catalogues[race];
    assert.ok(pool, race + " catalogue exists");
    assert.equal(pool.all.length, 20, race + " has twenty skills");
    assert.ok(pool.physical.length >= 5, race + " has at least five physical skills");
    assert.ok(pool.magical.length >= 5, race + " has at least five magical skills");
    assert.equal(pool.physical.length + pool.magical.length, 20);
    for (const skill of pool.all) {
      assert.equal(skill.kind, "active");
      assert.equal(skill.raceKey, race);
      assert.ok(skill.name && skill.description);
      assert.ok(skill.id.startsWith("demon_lord_" + race + "_"));
      assert.equal(allIds.has(skill.id), false, "skill IDs are globally unique: " + skill.id);
      allIds.add(skill.id);
      for (const resource of ["hp", "stamina", "mana"]) {
        assert.ok(Number.isFinite(Number(skill.costs?.[resource] ?? 0)));
        assert.ok(Number(skill.costs?.[resource] ?? 0) >= 0);
      }
    }
    total += pool.all.length;
  }
  assert.equal(total, 220);
});

test("race skill category splits are race-specific while Human uses the default ten-ten split", () => {
  const expected = {
    human: [10, 10], oni: [12, 8], demonic: [8, 12], elf: [8, 12],
    dwarf: [12, 8], slime: [8, 12], beast: [12, 8], fairy: [8, 12],
    vampiric: [10, 10], dragon: [12, 8], fallen_angel: [8, 12]
  };
  for (const race of raceKeys) {
    assert.deepEqual(
      [raceSkills.catalogues[race].physical.length, raceSkills.catalogues[race].magical.length],
      expected[race],
      race + " category split"
    );
  }
  assert.notDeepEqual(
    raceSkills.catalogues.human.all.map(skill => skill.name),
    raceSkills.catalogues.oni.all.map(skill => skill.name),
    "race-specific names are tailored rather than shared generically"
  );
});

test("generic/base Demon Lord and Human resolve to the exact same skill pool and definitions", () => {
  assert.equal(raceSkills.catalogues.base, raceSkills.catalogues.human);
  assert.equal(raceSkills.catalogues.generic, raceSkills.catalogues.human);
  assert.equal(raceSkills.getRaceSkills("Demon Lord"), raceSkills.catalogues.human.all);
  assert.equal(raceSkills.getRaceSkills("demon_lord_human"), raceSkills.catalogues.human.all);
});

test("rank unlock distribution follows floor(N/5) and assigns remainder from S backward", () => {
  assert.deepEqual(raceSkills.distributeUnlocks(5).gains, [1, 1, 1, 1, 1]);
  assert.deepEqual(raceSkills.distributeUnlocks(10).gains, [2, 2, 2, 2, 2]);
  assert.deepEqual(raceSkills.distributeUnlocks(11).gains, [2, 2, 2, 2, 3]);
  assert.deepEqual(raceSkills.distributeUnlocks(14).gains, [2, 3, 3, 3, 3]);
  assert.deepEqual(raceSkills.distributeUnlocks(15).gains, [3, 3, 3, 3, 3]);
  for (const count of [5, 10, 11, 14, 15]) {
    assert.equal(raceSkills.distributeUnlocks(count).cumulative[4], count);
  }
});

test("E rank unlocks zero skills and D through S unlock progressively in the proper category", () => {
  const lord = {
    id: "player", isDemonLord: true, level: 1, race: "Demon Lord", raceChosen: false,
    stats: { Body: "E", Magic: "E", Power: "S" }
  };
  assert.deepEqual(raceSkills.getUnlockedSkills(lord), []);
  const eSummary = raceSkills.getUnlockSummary(lord);
  assert.equal(eSummary.physicalUnlocked, 0);
  assert.equal(eSummary.magicalUnlocked, 0);

  lord.stats.Body = "D";
  lord.stats.Magic = "C";
  const unlocked = raceSkills.getUnlockedSkills(lord);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "physical").length, 2);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "magical").length, 4);
  assert.ok(unlocked.filter(skill => skill.raceSkillCategory === "physical").every(skill => skill.unlockRank === "D"));
  assert.ok(unlocked.filter(skill => skill.raceSkillCategory === "magical").every(skill => ["D", "C"].includes(skill.unlockRank)));
  assert.equal(raceSkills.getUnlockSummary(lord).physicalUnlocked, 2);
  assert.equal(raceSkills.getUnlockSummary(lord).magicalUnlocked, 4);
});

test("Body, not Power, controls physical unlocks; Magic independently controls magical unlocks", () => {
  const lord = {
    id: "player", isDemonLord: true, level: 1, raceChosen: false,
    stats: { Body: "E", Power: "S", Magic: "D" }
  };
  const unlocked = raceSkills.getUnlockedSkills(lord);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "physical").length, 0);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "magical").length, 2);
  lord.stats.Body = "B";
  lord.stats.Magic = "E";
  const bodyOnly = raceSkills.getUnlockedSkills(lord);
  assert.equal(bodyOnly.filter(skill => skill.raceSkillCategory === "physical").length, 6);
  assert.equal(bodyOnly.filter(skill => skill.raceSkillCategory === "magical").length, 0);
});

test("assigned race stays dormant before level three and specializes to its tailored pool at level three", () => {
  const rival = {
    id: "rival-dragon", isDemonLord: true, level: 1, race: "Demon Lord",
    assignedRace: "dragon", assignedRacePending: true, raceChosen: false,
    stats: { Body: "D", Magic: "D" }
  };
  assert.equal(raceSkills.raceFor(rival), "human");
  const preSpecialization = raceSkills.getUnlockedSkills(rival);
  assert.ok(preSpecialization.every(skill => skill.raceKey === "human"));
  rival.level = 3;
  rival.race = "dragon";
  rival.raceChosen = true;
  rival.assignedRacePending = false;
  assert.equal(raceSkills.raceFor(rival), "dragon");
  assert.ok(raceSkills.getUnlockedSkills(rival).every(skill => skill.raceKey === "dragon"));
});

test("race unlocks use effective racial Body/Magic ranks and cap SS at S", () => {
  const priorEngine = global.window.GameEngine;
  global.window.GameEngine = {
    effectiveDemonLordStatRank(member, stat) {
      return member.effectiveRanks?.[stat] || member.stats?.[stat] || "E";
    }
  };
  const lord = {
    id: "player", isDemonLord: true, level: 3, raceChosen: true, race: "human",
    stats: { Body: "E", Magic: "E" },
    effectiveRanks: { Body: "D", Magic: "C" }
  };
  const unlocked = raceSkills.getUnlockedSkills(lord);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "physical").length, 2);
  assert.equal(unlocked.filter(skill => skill.raceSkillCategory === "magical").length, 4);
  lord.effectiveRanks = { Body: "SS", Magic: "SS" };
  const capped = raceSkills.getUnlockSummary(lord);
  assert.equal(capped.bodyRank, "S");
  assert.equal(capped.magicRank, "S");
  assert.equal(capped.physicalUnlocked, capped.physicalTotal);
  assert.equal(capped.magicalUnlocked, capped.magicalTotal);
  global.window.GameEngine = priorEngine;
});

test("D-rank skills are usable with level-one Demon Lord resource pools", () => {
  for (const race of raceKeys) {
    const pool = raceSkills.catalogues[race];
    const firstDPhysical = pool.physical.filter(skill => skill.unlockIndex === 1);
    const firstDMagical = pool.magical.filter(skill => skill.unlockIndex === 1);
    assert.ok(firstDPhysical.length > 0 && firstDMagical.length > 0, race + " has D-rank skills in both categories");
    for (const skill of [...firstDPhysical, ...firstDMagical]) {
      assert.ok(skill.costs.hp < 100, skill.id + " HP cost is below level-one maximum HP");
      assert.ok(skill.costs.stamina < 100, skill.id + " stamina cost is below level-one stamina");
      assert.ok(skill.costs.mana < 100, skill.id + " mana cost is below level-one mana");
      assert.ok(skill.bpCost >= 1 && skill.bpCost <= 3, skill.id + " BP cost remains usable at D rank");
    }
  }
});

test("skill output scales upward after the corresponding Body or Magic unlock rank", () => {
  const lord = {
    id: "player", isDemonLord: true, level: 1, raceChosen: false,
    stats: { Body: "D", Magic: "D" }
  };
  const atD = raceSkills.getUnlockedSkills(lord);
  const physicalD = atD.find(skill => skill.raceSkillCategory === "physical");
  const magicalD = atD.find(skill => skill.raceSkillCategory === "magical");
  lord.stats.Body = "S";
  lord.stats.Magic = "S";
  const atS = raceSkills.getUnlockedSkills(lord);
  const physicalS = atS.find(skill => skill.id === physicalD.id);
  const magicalS = atS.find(skill => skill.id === magicalD.id);
  assert.ok(physicalS.damageMultiplier > physicalD.damageMultiplier);
  assert.ok(magicalS.baseDamage >= magicalD.baseDamage);
});
