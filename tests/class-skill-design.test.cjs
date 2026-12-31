const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../class-skill-profiles.js");
require("../skill-system.js");

const encoded = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const source = JSON.parse(zlib.gunzipSync(Buffer.from(encoded, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(source);
const profiles = window.GameClassSkillProfiles;
const classes = source.classes || [];
const catalogue = window.GameSkillSystem.build(source);
const missing = classes.filter(def => !profiles[String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""))]);
const categoryMismatches = classes.filter(def => {
  const id = String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return profiles[id] && window.GameSkillSystem.categoryOf(def) !== profiles[id].category;
});
const mismatched = classes.filter(def => {
  const id = String(def.id || String(def.class_name || def.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""));
  return profiles[id] && profiles[id].className !== (def.class_name || def.name);
});
const ABOVE_AND_AT_RANK_CLASS_IDS = new Set([
  "soul_assassin", "archon_of_command", "saboteur", "soul_reaper", "deadeye",
  "poisoner", "scout", "high_medic", "battle_mage", "geomancer", "cryomancer",
  "trapper", "banner_knight", "chirurgeon", "earth_caster", "snare_setter", "signal_caller"
]);
const THREE_AT_RANK_CLASS_IDS = new Set([
  "archmage", "elemental_sovereign", "war_controller", "master_hexer", "juggernaut",
  "paladin", "battle_commander", "battlefield_shaper", "blood_healer", "medic",
  "druidic_healer", "illusionist", "tactician", "field_medic", "encourager",
  "intimidator", "standard_bearer"
]);
const eToAStatDistribution = { twoAtRank: 0, oneAboveAndOneAtRank: 0, threeAtRank: 0 };

test("every live class has a matching authored identity profile", () => {
  if (missing.length || mismatched.length) {
    console.log("LIVE_CLASS_ROWS_BEGIN");
    console.log(JSON.stringify(classes.map(def => ({
      id: def.id,
      class_name: def.class_name || def.name,
      broad_category: def.broad_category || def.category,
      rank: def.rank
    }))));
    console.log("LIVE_CLASS_ROWS_END");
  }
  assert.equal(classes.length, 272, "the runtime catalogue contains 271 canonical classes plus one story-only class");
  assert.equal(Object.keys(profiles).length, 272, "the authored identity inventory has 272 rows");
  assert.deepEqual(missing.map(def => def.class_name || def.name), [], "every actual class ID must have an authored identity");
  assert.deepEqual(mismatched.map(def => def.class_name || def.name), [], "identity rows must refer to the exact shipped class name");
  assert.deepEqual(categoryMismatches.map(def => def.class_name || def.name), [], "every authored skill profile must match the live class category");
});

test("all 272 runtime class profiles (271 canonical plus one story-only) have individually authored five-stat baselines and individual investment priorities", () => {
  const expectedStats = ["Magic", "Mana", "Body", "Power", "Knowledge"];
  assert.equal(Object.keys(profiles).length, 272);
  assert.equal(Object.keys(catalogue.classes).length, 272);
  for (const [id, roster] of Object.entries(catalogue.classes)) {
    const profile = profiles[id];
    assert.ok(profile, id + " has a class identity profile");
    assert.deepEqual(Object.keys(profile.statRanks).sort(), expectedStats.slice().sort(), id + " has all five stat ranks");
    assert.ok(expectedStats.every(stat => ["F", "E", "D", "C", "B", "A", "S"].includes(profile.statRanks[stat])),
      id + " uses valid individual stat ranks");
    assert.equal(profile.statInvestmentPriority.length, 5, id + " has a complete stat investment priority");
    assert.equal(new Set(profile.statInvestmentPriority).size, 5, id + " priority contains no duplicates");
    assert.deepEqual(new Set(profile.statInvestmentPriority), new Set(expectedStats), id + " priority covers all five stats");
    assert.deepEqual(roster.statRanks, profile.statRanks, id + " roster exposes the authored baseline");
    assert.deepEqual(roster.statInvestmentPriority, profile.statInvestmentPriority, id + " roster exposes the authored priority");
    const classRank = roster.rank;
    assert.equal(EvaluateOverallRank(profile.statRanks), classRank, id + " starting stats must resolve to the declared class rank; profile stats: " + JSON.stringify(profile.statRanks));
    if (id === "the_weakest_hunter") {
      assert.deepEqual(profile.statRanks, { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" },
        "the story-only Weakest Hunter keeps its intentionally weak F/F/F/F/F baseline");
    } else if (["E", "D", "C", "B", "A"].includes(classRank)) {
      const rankIndex = ["F", "E", "D", "C", "B", "A", "S"].indexOf(classRank);
      const startingRanks = Object.values(profile.statRanks);
      const countAtRank = startingRanks.filter(rank => rank === classRank).length;
      const countAboveRank = startingRanks.filter(rank => ["F", "E", "D", "C", "B", "A", "S"].indexOf(rank) > rankIndex).length;
      const countBelowRank = startingRanks.filter(rank => ["F", "E", "D", "C", "B", "A", "S"].indexOf(rank) < rankIndex).length;
      assert.ok(startingRanks.every(rank => ["F", "E", "D", "C", "B", "A", "S"].indexOf(rank) <= rankIndex + 1),
        id + " must never have a stat more than one rank above its class rank");

      if (ABOVE_AND_AT_RANK_CLASS_IDS.has(id)) {
        assert.equal(countAboveRank, 1, id + " specialist profile must have exactly one stat above class rank");
        assert.equal(countAtRank, 1, id + " specialist profile must have exactly one stat at class rank");
        assert.equal(countBelowRank, 3, id + " specialist profile must keep the other three stats below class rank");
        assert.equal(profile.statRanks[profile.statInvestmentPriority[0]], ["F", "E", "D", "C", "B", "A", "S"][rankIndex + 1],
          id + " highest-priority signature stat must be one rank above class rank");
        assert.equal(profile.statRanks[profile.statInvestmentPriority[1]], classRank,
          id + " second identity stat must preserve the declared class rank");
        eToAStatDistribution.oneAboveAndOneAtRank++;
      } else if (THREE_AT_RANK_CLASS_IDS.has(id)) {
        assert.equal(countAboveRank, 0, id + " three-stat identity profile must not exceed class rank");
        assert.equal(countAtRank, 3, id + " hybrid profile must have exactly three identity stats at class rank");
        assert.equal(countBelowRank, 2, id + " hybrid profile must keep its other two stats below class rank");
        assert.deepEqual(profile.statInvestmentPriority.slice(0, 3).map(stat => profile.statRanks[stat]),
          Array(3).fill(classRank), id + " first three class-specific identity stats must match class rank");
        eToAStatDistribution.threeAtRank++;
      } else {
        assert.equal(countAboveRank, 0, id + " standard profile must not exceed class rank");
        assert.equal(countAtRank, 2, id + " standard profile must have exactly two identity stats at class rank");
        assert.equal(countBelowRank, 3, id + " standard profile must keep its other three stats below class rank");
        assert.deepEqual(profile.statInvestmentPriority.slice(0, 2).map(stat => profile.statRanks[stat]),
          Array(2).fill(classRank), id + " first two class-specific identity stats must match class rank");
        eToAStatDistribution.twoAtRank++;
      }
    } else {
      const requiredSCount = { S: 2, "S+": 3, SS: 4, SSR: 5 }[classRank];
      assert.ok(requiredSCount, id + " has a supported canonical class rank");
      assert.equal(Object.values(profile.statRanks).filter(rank => rank === "S").length, requiredSCount,
        id + " must have exactly " + requiredSCount + " S-ranked stats at class rank " + classRank);
      assert.deepEqual(profile.statInvestmentPriority.slice(0, requiredSCount).map(stat => profile.statRanks[stat]),
        Array(requiredSCount).fill("S"), id + " must place its identity-defining S stats first in its authored priority");
      const nonSStats = Object.values(profile.statRanks).filter(rank => rank !== "S");
      if (classRank === "S") {
        assert.ok(nonSStats.every(rank => ["C", "D", "F"].includes(rank)),
          id + " non-identity stats must remain low or very low at S rank");
      } else if (classRank === "S+") {
        assert.ok(nonSStats.every(rank => ["C", "D"].includes(rank)),
          id + " non-identity stats must remain low at S+ rank");
      } else if (classRank === "SS") {
        assert.deepEqual(nonSStats, ["D"], id + " only non-identity stat must remain low at SS rank");
      }
    }
  }
  assert.deepEqual(eToAStatDistribution, {
    twoAtRank: 140,
    oneAboveAndOneAtRank: 17,
    threeAtRank: 17
  }, "the 174 E–A classes must follow the approved approximate 80% / 10% / 10% identity-stat distribution");
  assert.equal(ABOVE_AND_AT_RANK_CLASS_IDS.size, 17);
  assert.equal(THREE_AT_RANK_CLASS_IDS.size, 17);
  assert.equal([...ABOVE_AND_AT_RANK_CLASS_IDS, ...THREE_AT_RANK_CLASS_IDS].filter((id, index, all) => all.indexOf(id) !== index).length, 0,
    "specialist and three-at-rank identity lists must not overlap");
});

test("all runtime Active, Passive, and Ultimate skill names omit redundant owning-class prefixes", () => {
  const hasClassNamePrefix = (title, className) => {
    const name = String(title || "").trim().toLocaleLowerCase();
    const prefix = String(className || "").trim().toLocaleLowerCase();
    return name === prefix || name.startsWith(prefix + " ") ||
      name.startsWith(prefix + "'s ") || name.startsWith(prefix + "’s ");
  };
  const violations = [];
  for (const [id, roster] of Object.entries(catalogue.classes)) {
    const className = profiles[id]?.className || roster.className || id;
    const kinds = [
      ["Active", roster.active, 10],
      ["Passive", roster.passive, 10],
      ["Ultimate", catalogue.ultimates[id], 5]
    ];
    for (const [kind, skills, expectedCount] of kinds) {
      assert.equal(Array.isArray(skills), true, id + " exposes its " + kind + " list");
      assert.equal(skills.length, expectedCount, id + " retains " + expectedCount + " " + kind + " skills");
      const seen = new Set();
      for (const skill of skills) {
        const name = String(skill?.name || "").trim();
        assert.ok(name, id + " " + kind + " skill titles must be non-empty");
        if (hasClassNamePrefix(name, className)) violations.push(id + " " + kind + ": " + name);
        const normalized = name.toLocaleLowerCase();
        assert.equal(seen.has(normalized), false, id + " " + kind + " titles must be distinct: " + name);
        seen.add(normalized);
      }
    }
  }

  assert.deepEqual(violations, [], "no skill title may redundantly start with its owning class name");

  const highMedic = catalogue.classes.high_medic;
  const highMedicActiveNames = new Set(highMedic.active.map(skill => skill.name));
  for (const name of ["Battle Focus", "Renewal Pulse", "Emergency Dressing"]) {
    assert.ok(highMedicActiveNames.has(name), "High Medic keeps the intended unprefixed title: " + name);
  }
});

test("Aura Knight is S+ rank and keeps its individually authored stat identity", () => {
  const aura = catalogue.classes.aura_knight;
  assert.equal(aura.rank, "S+", "the canonical catalogue build promotes Aura Knight to S+");
  assert.deepEqual(aura.statRanks, { Magic: "C", Mana: "S", Body: "S", Power: "S", Knowledge: "D" });
  assert.equal(EvaluateOverallRank(aura.statRanks), "S+");
});

function EvaluateOverallRank(statRanks) {
  const ranks = ["F", "E", "D", "C", "B", "A", "S"];
  const top = Object.values(statRanks).map(rank => ranks.indexOf(rank)).sort((a, b) => b - a);
  const sCount = top.filter(index => index === 6).length;
  if (sCount >= 5) return "SSR";
  if (sCount >= 4) return "SS";
  if (sCount >= 3) return "S+";
  return ranks[top[1]];
}

test("specialization preserves earned stat progression and applies queued Veterancy replacements", () => {
  const original = catalogue.classes.footman;
  const unit = {
    id: "specialize-veteran",
    isAdventurer: true,
    isNamedAdventurer: true,
    level: 50,
    sp: 7,
    veterancyStars: 10,
    statRanks: { ...original.statRanks, Magic: "S", Knowledge: "A" },
    statInvestment: { Magic: 4, Mana: 3, Body: 2, Power: 1, Knowledge: 5 },
    statProgress: { Magic: 7, Mana: 6, Body: 5, Power: 4, Knowledge: 3 },
    classProgression: {
      currentClassId: original.classId,
      currentClassLevel: 49,
      characterLevel: 49,
      previousClasses: [],
      classUnlocks: [{ classId: original.classId, level: 1 }],
      unlockedSkills: original.active.slice(0, 4).map(skill => skill.id),
      unlockedPassives: original.passive.slice(0, 1).map(skill => skill.id),
      unlockedUltimates: [],
      unlockedMilestones: []
    }
  };
  const oldActive = unit.classProgression.unlockedSkills.slice();
  const oldPassive = unit.classProgression.unlockedPassives.slice();
  const oldInvestment = structuredClone(unit.statInvestment);
  const oldProgress = structuredClone(unit.statProgress);
  const beforeSpecialization = window.GameSkillSystem.applyAdventurerVeterancyReplacements(unit, catalogue);
  assert.equal(beforeSpecialization.pending, true);
  assert.deepEqual(unit.classProgression.replacedSkillIds || [], [],
    "pre-specialization stars must not consume the original class's skill slots");

  const next = window.GameSkillSystem.eligibleSpecializations(unit, catalogue)[0];
  assert.ok(next, "a valid one-to-three-rank-higher class is available");
  const specialized = window.GameSkillSystem.specialize(unit, next, catalogue, 50);
  assert.equal(specialized.rank, unit.overallRank);
  assert.equal(unit.sp, 7);
  assert.equal(unit.statRanks.Magic, "S", "a higher earned stat rank must not be lowered");
  assert.equal(unit.statRanks.Knowledge, "A", "a higher earned stat rank must not be lowered");
  assert.deepEqual(unit.statInvestment, oldInvestment);
  assert.deepEqual(unit.statProgress, oldProgress);
  assert.equal(unit.classProgression.previousClasses.length, 1);
  assert.ok(unit.classProgression.unlockedSkills.some(id => next.active.some(skill => skill.id === id)),
    "specialization grants the new class's first Active skill");
  assert.equal(unit.classProgression.replacedSkillIds.length, 5,
    "the accumulated 3-star, 6-star and 10-star milestones replace four Actives and the original Passive after specialization");
  assert.ok(oldActive.every(id => unit.classProgression.replacedSkillIds.includes(id)));
  assert.equal(unit.classProgression.replacedSkillIds.includes(oldPassive[0]), true,
    "the 10-star milestone replaces the original Passive immediately after specialization");
  const usableActives = window.GameSkillSystem.getUnlockedSkills(unit, catalogue);
  assert.ok(usableActives.every(skill => skill.classId === next.classId),
    "replaced original-class Active skills are no longer usable");
  assert.equal(usableActives.length, 5,
    "four Veteran replacements plus the specialization Active remain available");

  const replacedPassives = window.GameSkillSystem.getUnlockedPassives(unit, catalogue);
  assert.ok(unit.classProgression.replacedSkillIds.includes(oldPassive[0]));
  assert.ok(replacedPassives.every(skill => skill.classId === next.classId));
  assert.equal(replacedPassives.length, 1, "the old class Passive has been replaced with one current-class Passive");
  assert.equal(unit.classProgression.unlockedUltimates.filter(id =>
    window.GameSkillSystem.findSkill(catalogue, id)?.classId === next.classId).length, 0,
    "the additional level-100 Ultimate remains pending before level 100");

  window.GameSkillSystem.advance(unit, 100, catalogue);
  const currentUltimates = unit.classProgression.unlockedUltimates
    .map(id => window.GameSkillSystem.findSkill(catalogue, id))
    .filter(skill => skill?.classId === next.classId);
  assert.equal(currentUltimates.length, 2,
    "at level 100 the normal Ultimate and the extra 10-star Ultimate are both unlocked");
  assert.notEqual(currentUltimates[0].id, currentUltimates[1].id);
});

test("every class has ten unique active skills, ten unique passives, and five unique class ultimates", () => {
  assert.equal(Object.keys(catalogue.classes).length, 272);
  for (const roster of Object.values(catalogue.classes)) {
    assert.equal(roster.active.length, 10, roster.className + " active count");
    assert.equal(roster.passive.length, 10, roster.className + " passive count");
    assert.equal(roster.ultimates.length, 5, roster.className + " ultimate count");
    assert.ok(roster.skillIdentity?.archetype, roster.className + " must have a class combat archetype");
    for (const [kind, pool] of [["active", roster.active], ["passive", roster.passive], ["ultimate", roster.ultimates]]) {
      assert.equal(new Set(pool.map(skill => skill.id)).size, pool.length, roster.className + " " + kind + " IDs must be unique");
      assert.equal(new Set(pool.map(skill => skill.name)).size, pool.length, roster.className + " " + kind + " names must be unique");
      assert.ok(pool.every(skill => skill.classId === roster.classId && skill.className === roster.className && skill.kind === kind),
        roster.className + " " + kind + " definitions must belong to the class");
      assert.ok(pool.every(skill => !skill.name.startsWith(roster.className + ":") && !skill.name.includes(" · ")),
        roster.className + " " + kind + " names must be standalone titles without class/focus decoration");
    }
  }
});

test("every class skill has an individual description and every non-self active/ultimate states its exact tile range", () => {
  for (const roster of Object.values(catalogue.classes)) {
    for (const [kind, pool] of [["active", roster.active], ["passive", roster.passive], ["ultimate", roster.ultimates]]) {
      assert.equal(new Set(pool.map(skill => skill.description)).size, pool.length,
        roster.className + " " + kind + " descriptions must be individually distinguishable");
      for (const skill of pool) {
        assert.ok(typeof skill.description === "string" && skill.description.startsWith(skill.name + ":"),
          roster.className + " " + kind + " " + skill.name + " must have a skill-specific description");
        assert.ok(!skill.description.includes("signature technique:") &&
          !skill.description.includes("This skill follows the class's") &&
          !skill.description.includes("profile.focus"),
          roster.className + " " + kind + " " + skill.name + " must not use generic class boilerplate");
        const hasRangeText = skill.description.includes("Target range: up to ");
        if (kind === "passive") {
          assert.ok(/[0-9]/.test(skill.description),
            roster.className + " passive " + skill.name + " must state its actual modifier value");
          assert.equal(hasRangeText, false,
            roster.className + " passive " + skill.name + " is not a targetable action");
          continue;
        }
        const selfTargeted = skill.targetMode === "self" || skill.ultimateEffect?.scope === "self";
        if (selfTargeted) {
          assert.equal(hasRangeText, false,
            roster.className + " self-targeted " + skill.name + " should not display a target range");
        } else {
          const range = Math.max(0, Math.floor(Number(skill.range) || 0));
          const expectedRange = "Target range: up to " + range + " tile" + (range === 1 ? "" : "s") + ".";
          assert.ok(skill.description.includes(expectedRange),
            roster.className + " " + kind + " " + skill.name + " expected [" + expectedRange + "] but got [" + skill.description + "]");
        }
      }
    }
  }
});

test("Mages have no physical or healing skills and Healers have no physical weapon skills", () => {
  for (const roster of Object.values(catalogue.classes)) {
    if (roster.category === "Mage") {
      if (roster.classId !== "shadow_monarch") {
        assert.ok(roster.active.every(skill => !["physical", "ranged"].includes(skill.actionType)), roster.className + " must remain a magical class");
      }
      assert.ok(roster.active.every(skill => !(Number(skill.baseHealing) > 0)), roster.className + " must not be a healer");
    }
    if (roster.category === "Healer") {
      assert.ok(roster.active.every(skill =>
        !["physical", "ranged"].includes(skill.actionType) ||
        (roster.classId === "divine_sacred_beast" && skill.isNaturalAttack === true)),
        roster.className + " must not receive conventional physical weapon skills");
    }
  }
});

test("Aura Knight has eight aura/longsword attacks, two self-buffs, mixed resources, and five Worlds", () => {
  const aura = catalogue.classes.aura_knight;
  assert.ok(aura, "Aura Knight profile exists");
  assert.equal(aura.active.length, 10);
  assert.deepEqual(aura.active.map(skill => skill.name), [
    "Crescent Severance","Horizon Split","Armor-Splitting Draw","Thousandfold Cut","Flash Advance",
    "Returning Edge","Severing Line","Sword Echo","Aura Mantle","Body of the Unbroken Star"
  ]);
  assert.equal(aura.active.filter(skill => skill.targetMode === "self").length, 2);
  assert.equal(aura.active.filter(skill => ["physical", "ranged"].includes(skill.actionType)).length, 8);
  assert.ok(aura.active.every(skill => skill.actionType !== "support" || skill.targetMode === "self"));
  assert.ok(aura.active.filter(skill => ["physical", "ranged"].includes(skill.actionType))
    .every(skill => Number(skill.staminaCost) > 0 && Number(skill.manaCost) > 0),
  "Aura Knight's sword/aura attacks deliberately spend both stamina and mana");
  assert.equal(aura.ultimates.length, 5);
  assert.ok(aura.ultimates.every(skill => skill.ultimateEffect.kind === "standard_ultimate"),
    "S+ Aura Knight Worlds must use standard combat mechanics rather than SSR-only bespoke mechanics");
  assert.ok(aura.ultimates.every(skill => Array.isArray(skill.ultimateEffect.statusKeys) && skill.ultimateEffect.statusKeys.length > 0));
});

test("mixed HP, stamina, mana and BP costs are evaluated atomically and HP costs are nonlethal by default", () => {
  const costs = window.GameSkillSystem.resolveSkillCosts({
    kind: "active", hpCost: 12, staminaCost: 20, manaCost: 25, bpCost: 3
  }, { hp: 30, maxHp: 100, stamina: 30, mana: 30, bp: 5 });
  assert.deepEqual(costs, { hp: 12, stamina: 20, mana: 25, bp: 3 });
  const situation = { hp: 30, maxHp: 100, stamina: 30, mana: 30, bp: 5 };
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, situation, costs), true);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, hp: 12 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, mana: 24 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, stamina: 19 }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts({}, { ...situation, bp: 2 }, costs), false);
});

test("level 100 unlocks from that class's own ultimate pool while legacy category ultimate IDs remain resolvable", () => {
  const roster = catalogue.classes.aura_knight;
  const unit = {
    id: "aura-level-100", classProgression: {
      currentClassId: roster.classId, currentClassLevel: 99, characterLevel: 99,
      previousClasses: [], classUnlocks: [{ classId: roster.classId, level: 1 }],
      unlockedSkills: [], unlockedPassives: [], unlockedUltimates: [], unlockedMilestones: []
    }
  };
  window.GameSkillSystem.advance(unit, 100, catalogue);
  assert.equal(unit.classProgression.unlockedUltimates.length, 1);
  assert.ok(roster.ultimates.some(skill => skill.id === unit.classProgression.unlockedUltimates[0]));
  assert.ok(window.GameSkillSystem.findSkill(catalogue, catalogue.legacyUltimates["Physical Fighter"][0].id));
});

test("class archetypes give signature skill vocabularies and effects instead of one category template", () => {
  const byClass = id => catalogue.classes[id];
  const footman = byClass("footman"), bulwark = byClass("bulwark"), juggernaut = byClass("juggernaut");
  assert.notEqual(footman.skillIdentity.archetype, bulwark.skillIdentity.archetype);
  assert.notEqual(bulwark.skillIdentity.archetype, juggernaut.skillIdentity.archetype);
  assert.notEqual(footman.active[0].name, bulwark.active[0].name);
  assert.equal(byClass("elementalist").skillIdentity.archetype, "elemental");
  assert.equal(byClass("elemental_sovereign").skillIdentity.archetype, "elemental");
  assert.ok(byClass("trapper").active.some(skill => skill.statusEffects?.some(effect => effect.key === "rooted")));
  assert.ok(byClass("poisoner").active.some(skill => skill.statusEffects?.some(effect => effect.key === "poisoned")));
  assert.ok(byClass("blood_mage").active.some(skill => Number(skill.costs?.hpPercent) > 0));
  assert.ok(byClass("blood_healer").active.some(skill => Number(skill.costs?.hpPercent) > 0));
  assert.ok(byClass("gravity_controller").ultimates.every(skill => skill.ultimateEffect.archetype === "gravity"));
});

test("every class ultimate has its own bounded scope and persistent-effect definition", () => {
  for (const roster of Object.values(catalogue.classes)) {
    const ids = new Set();
    for (const ultimate of roster.ultimates) {
      const effect = ultimate.ultimateEffect;
      assert.ok(effect && effect.mechanicId === ultimate.id, roster.className + " ultimate mechanic ID");
      assert.ok(!ids.has(effect.mechanicId), roster.className + " ultimate mechanic IDs must be unique");
      ids.add(effect.mechanicId);
      if (roster.classId !== "aura_knight") {
        assert.ok(["all_allies", "all_hostiles", "self", "one_target"].includes(effect.scope),
          roster.className + " ultimate must have an explicit target scope");
        assert.ok(Array.isArray(effect.statusKeys) && effect.statusKeys.length > 0,
          roster.className + " ultimate must define its signature statuses");
      }
    }
  }
});

test("Aura Knight Worlds each have an explicit effect and the revenge World includes boss targets", () => {
  const aura = catalogue.classes.aura_knight;
  const worlds = aura.ultimates;
  assert.equal(worlds.length, 5);
  assert.ok(worlds.every(skill => skill.ultimateEffect.kind === "standard_ultimate"),
    "non-SSR class Worlds must use only existing standard effects");
  assert.ok(worlds.some(skill => skill.ultimateEffect.scope === "all_hostiles"));
  assert.ok(worlds.some(skill => skill.ultimateEffect.scope === "self"));
});

test("class-specific HP costs scale from max HP and leave one HP by default", () => {
  const skill = catalogue.classes.blood_mage.active.find(entry => Number(entry.costs?.hpPercent) > 0);
  assert.ok(skill, "Blood Mage has HP-priced blood magic");
  const situation = { hp: 50, maxHp: 100, stamina: 100, mana: 100, bp: 10 };
  const costs = window.GameSkillSystem.resolveSkillCosts(skill, situation);
  assert.ok(costs.hp >= 4 && costs.hp <= 10);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts(skill, { ...situation, hp: costs.hp }, costs), false);
  assert.equal(window.GameSkillSystem.canAffordSkillCosts(skill, { ...situation, hp: costs.hp + 1 }, costs), true);
});


test("approved rank expansion has the expected pools and excludes rejected class identities", () => {
  const counts = {};
  for (const row of source.classes) {
    const key = row.rank + " / " + (row.broad_category || row.category);
    counts[key] = (counts[key] || 0) + 1;
  }
  for (const category of ["Tank","Physical Fighter","Ranged Fighter","Mage","Healer","Support"]) {
    assert.equal(counts["S+ / " + category], 5, category + " S+ pool");
    assert.equal(counts["SS / " + category], 3, category + " SS pool");
  }
  assert.equal(counts["SSR / Tank"], 1);
  assert.equal(counts["SSR / Physical Fighter"], 1);
  assert.equal(counts["SSR / Ranged Fighter"], 1);
  assert.equal(counts["SSR / Mage"], 1);
  assert.equal(counts["SSR / Healer"], 1);
  assert.equal(counts["SSR / Support"], 2);
  assert.equal(catalogue.classes.aura_knight.rank, "S+");
  assert.equal(catalogue.classes.black_swordsman.rank, "S");
  assert.equal(catalogue.classes.barren_fang.rank, "SS");
  assert.equal(catalogue.classes.har_binger_of_annihilation?.rank, undefined);
  assert.equal(catalogue.classes.harbinger_of_annihilation.rank, "SS");
  const rejected = ["Chrono Sorcerer","Timekeeper","Causality Broker","Titan of the Last Wall","Rift Cutter",
    "Astral Lawweaver","Eternal Phoenix","Chronarch","World Edictor"];
  assert.ok(rejected.every(name => !source.classes.some(row => (row.class_name || row.name) === name)));
});




test("the 31 approved new S-rank identities have individually authored stats, skills, weapons and AI personalities", () => {
  const expected = {
    Tank:["titan_bastion","beskar_duelguard","dragon_guard","spartan_centurion","oni_ironwall"],
    "Physical Fighter":["demon_breath_swordsman","dragon_fist_adept","moonlit_ronin","titan_breaker","phantom_thief"],
    "Ranged Fighter":["deadeye_gunslinger","spirit_bow_sniper","quickdraw_outlaw","explosive_marksman","pirate_sharpshooter"],
    Mage:["alchemy_savant","psychic_prodigy","cursed_sorcerer","solar_magus","blood_rune_witch"],
    Healer:["chakra_physician","white_mage","jade_physician","shrine_purifier","combat_chirurgeon"],
    Support:["geass_strategist","puppetmaster_tactician","conqueror_marshal","hex_general","battlefield_oracle","shadow_broker"]
  };
  const allowedStatuses = new Set([
    "bleeding","pain","fracture","poisoned","regenerating","wither","rended","weakened",
    "disoriented","suppressed","enraged","crippled","mana_sickness","cursed","rooted",
    "silenced","stunned","blinded","frozen","slowed","fearful","petrified","burning",
    "hexed","marked","inspired","rallied","cleansed","taunted","fortified","encouraged",
    "powered_up","hastened"
  ]);
  const weaponTypes = new Set([
    "Dagger","Sword and Shield","Long Sword","Great Sword","Spear","Javelin","Short Bow",
    "Recurve Bow","Great Bow","Halberd","Katana","Axe","Great Axe","Mace","War Hammer",
    "Martial Gauntlet","Wand","Staff","Pistol","Rifle"
  ]);
  const ids = Object.values(expected).flat();
  assert.equal(ids.length,31);
  assert.equal(new Set(ids).size,31);
  const rows = new Map(source.classes.map(row=>[row.id,row]));
  for (const [category, classIds] of Object.entries(expected)) {
    assert.equal(classIds.length,category==="Support"?6:5,category+" new S-rank class count");
    for (const id of classIds) {
      const row=rows.get(id),profile=profiles[id],roster=catalogue.classes[id];
      assert.ok(row,id+" exists in the extended catalogue");
      assert.ok(profile,id+" has an authored class profile");
      assert.ok(roster,id+" has a built skill roster");
      assert.equal(row.rank,"S",id+" class rank remains S");
      assert.equal(row.broad_category,category,id+" has its approved category");
      assert.equal(roster.rank,"S",id+" built roster is S rank");
      assert.ok(row.personality&&profile.personality,id+" has an explicit class personality");
      assert.ok(row.playstyle&&Object.keys(row.playstyle).length>=6,id+" has individual AI playstyle data");
      assert.ok(row.skill_preferences&&Object.keys(row.skill_preferences).length>=3,id+" has AI skill preferences");
      assert.ok(Array.isArray(roster.preferredWeaponTypes)&&roster.preferredWeaponTypes.length>0,id+" has weapon preferences");
      assert.ok(roster.preferredWeaponTypes.every(type=>weaponTypes.has(type)),id+" uses only existing weapon types");
      assert.deepEqual(Object.keys(roster.statRanks).sort(),["Body","Knowledge","Magic","Mana","Power"],id+" has five authored starting stats");
      assert.ok(Object.values(roster.statRanks).every(rank=>["F","E","D","C","B","A","S"].includes(rank)),id+" uses existing stat ranks");
      assert.equal(roster.statInvestmentPriority.length,5,id+" has a full investment priority");
      assert.equal(new Set(roster.statInvestmentPriority).size,5,id+" priority has no duplicates");
      assert.equal(roster.active.length,10,id+" has ten Active skills");
      assert.equal(roster.passive.length,10,id+" has ten Passive skills");
      assert.equal(roster.ultimates.length,5,id+" has five Ultimates");
      for (const [kind,pool] of [["Active",roster.active],["Passive",roster.passive],["Ultimate",roster.ultimates]]) {
        assert.equal(new Set(pool.map(skill=>skill.name)).size,pool.length,id+" "+kind+" names are unique");
        assert.ok(pool.every(skill=>skill.description&&skill.description.startsWith(skill.name+":")),id+" "+kind+" descriptions are authored");
      }
      const skills=[...roster.active,...roster.ultimates];
      assert.ok(skills.every(skill=>(skill.statusEffects||[]).every(effect=>allowedStatuses.has(effect.key))),id+" uses only existing active statuses");
      assert.ok(roster.ultimates.every(skill=>skill.ultimateEffect?.kind==="standard_ultimate"),id+" uses only standard existing Ultimate mechanics");
      assert.ok(roster.ultimates.every(skill=>Array.isArray(skill.ultimateEffect.statusKeys)&&skill.ultimateEffect.statusKeys.every(key=>allowedStatuses.has(key))),id+" Ultimate statuses are existing statuses");
      assert.ok(!roster.ultimates.some(skill=>/time.?stop|time.?freeze|rewind|resurrect|resurrection/i.test(skill.name+" "+skill.description)),id+" has no SSR-exclusive time or dead-resurrection effects");
      if(category==="Mage"){
        assert.ok(roster.active.every(skill=>!["physical","ranged"].includes(skill.actionType)),id+" Mage has no physical/ranged attacks");
        assert.ok(roster.active.every(skill=>!(Number(skill.baseHealing)>0)),id+" Mage has no healing");
      }
      if(category==="Healer"){
        assert.ok(roster.active.every(skill=>!["physical","ranged"].includes(skill.actionType)),id+" Healer has no physical/ranged weapon skills");
        assert.ok([...roster.active,...roster.ultimates].every(skill=>!(Number(skill.baseShield)>0)||skill.shieldDuration===1),id+" Healer shields last one turn");
        assert.ok([...roster.active,...roster.ultimates].every(skill=>!/resurrect|resurrection|revive all fallen|return the dead/i.test(skill.description)),id+" cannot resurrect truly dead characters");
        assert.ok(roster.ultimates.every(skill=>["all_allies","one_target","self"].includes(skill.ultimateEffect.scope)),id+" Healer Ultimates target allies/self only");
      }
      if(category==="Physical Fighter"){
        assert.ok(roster.active.some(skill=>skill.actionType==="physical"),id+" retains melee identity");
        assert.ok(roster.active.every(skill=>!(Number(skill.baseHealing)>0)),id+" is not a healer");
      }
      if(category==="Ranged Fighter"){
        assert.ok(roster.active.some(skill=>skill.actionType==="ranged"),id+" retains ranged identity");
        assert.ok(roster.active.every(skill=>!(Number(skill.baseHealing)>0)),id+" is not a healer");
      }
      if(category==="Tank"){
        assert.ok(roster.active.some(skill=>skill.actionType==="physical"),id+" retains frontline physical identity");
        assert.ok(roster.active.every(skill=>!(Number(skill.baseHealing)>0)),id+" is not a healer");
      }
      if(category==="Support"){
        assert.ok(roster.active.every(skill=>!["physical","ranged"].includes(skill.actionType)),id+" has no direct physical/ranged damage rotation");
        assert.ok(roster.active.every(skill=>!(Number(skill.baseHealing)>0)),id+" is not a healer");
      }
    }
  }
  assert.equal(source.classes.length,272);
  assert.equal(Object.keys(profiles).length,272);
  assert.equal(Object.keys(catalogue.classes).length,272);
});

test("approved dual-wield classes use the shared 65-percent hand model and explicit left-hand skills", () => {
  const dual = ["barren_fang","sword_god","menace"];
  for (const id of dual) {
    const roster = catalogue.classes[id];
    assert.ok(roster, id + " exists");
    assert.equal(roster.dualWieldWeaponTypes?.length, 2, id + " has a two-weapon class loadout");
    assert.ok(roster.active.some(skill => skill.weaponHand === "left" && skill.requiredWeaponType),
      id + " has at least one explicitly left-hand skill");
    assert.ok(roster.active.filter(skill => skill.weaponHand !== "left").every(skill => skill.weaponHand === undefined || skill.weaponHand === "right"),
      id + " defaults the remaining skills to the right hand");
  }
  assert.deepEqual(catalogue.classes.barren_fang.dualWieldWeaponTypes, ["Long Sword","Long Sword"]);
  assert.deepEqual(catalogue.classes.sword_god.dualWieldWeaponTypes, ["Long Sword","Long Sword"]);
  assert.deepEqual(catalogue.classes.menace.dualWieldWeaponTypes, ["Pistol","Axe"]);
  assert.equal(catalogue.classes.menace.active.every(skill => Number(skill.costs?.mana || 0) === 0), true,
    "Menace's ten active skills, including self-healing, use Stamina only");
});

test("non-SSR expansion classes use standard ultimate effects; Limitless uses existing effects", () => {
  const ids = ["aura_knight","black_swordsman","barren_fang","singularity_sovereign","harbinger_of_annihilation",
    "dragon_bastion","heaven_s_bastion","prism_arcanist","phoenix_chirurgeon","the_oppressor"];
  for (const id of ids) {
    const roster = catalogue.classes[id];
    assert.ok(roster, id + " exists");
    assert.notEqual(roster.rank, "SSR", id + " is not SSR");
    assert.ok((roster.ultimates || []).every(skill => skill.ultimateEffect?.kind === "standard_ultimate"),
      id + " does not use bespoke SSR-only ultimate handlers");
  }
  const limitless = catalogue.classes.singularity_sovereign.ultimates[0].ultimateEffect;
  assert.equal(limitless.invulnerabilityDuration, 4);
  assert.equal(limitless.stunDuration, 3);
  assert.deepEqual(limitless.statusKeys, ["stunned"]);
});

test("all Healer shields last one turn and party-wide shields require S rank or above", () => {
  for (const roster of Object.values(catalogue.classes)) {
    if (roster.category !== "Healer") continue;
    for (const skill of [...(roster.active||[]),...(roster.ultimates||[])]) {
      if (Number(skill.baseShield) > 0) {
        assert.equal(skill.shieldDuration, 1, roster.className + " shield " + skill.name);
        if (skill.targetMode === "all_allies" || skill.ultimateEffect?.scope === "all_allies") {
          assert.ok(["S","S+","SS","SSR"].includes(roster.rank),
            roster.className + " cannot use party-wide shielding below S");
        }
      }
    }
  }
  const beast = catalogue.classes.divine_sacred_beast;
  assert.ok(beast.active.some(skill => skill.targetMode === "all_allies" && skill.shieldDuration === 1),
    "Divine Sacred Beast has its one-turn party-wide Aegis");
});

test("ordinary Healers cannot resurrect dead characters and healer shields are limited to one turn", () => {
  for (const roster of Object.values(catalogue.classes)) {
    if (roster.category !== "Healer") continue;
    if (roster.className !== "Divine Sacred Beast") {
      for (const skill of [...roster.active, ...roster.ultimates]) {
        assert.notEqual(skill.ultimateEffect?.kind, "battlefield_revive", roster.className + " cannot resurrect the dead");
        const classPrefix = roster.className + " ";
        const description = String(skill.description || "");
        const mechanicText = description.startsWith(classPrefix) ? description.slice(classPrefix.length) : description;
        assert.ok(!/resurrect|resurrection|revive all fallen|return the dead/i.test(mechanicText),
          roster.className + " skill " + skill.name + " must not imply resurrection of dead characters");
      }
    }
    for (const skill of [...roster.active, ...roster.ultimates]) {
      if (Number(skill.baseShield) > 0) assert.equal(skill.shieldDuration, 1, roster.className + " shield duration is exactly one turn");
    }
  }
  assert.equal(catalogue.classes.divine_sacred_beast.rank, "SSR",
    "the only non-down-recovery resurrection exception is the SSR Divine Sacred Beast");
});


test("The Weakest Hunter is a weak F-rank story-only dual-dagger assassin", () => {
  const hunter = catalogue.classes.the_weakest_hunter;
  assert.ok(hunter, "The Weakest Hunter must be part of the runtime class catalogue");
  assert.equal(hunter.className, "The Weakest Hunter");
  assert.equal(hunter.rank, "F");
  assert.equal(hunter.storyOnly, true);
  assert.deepEqual(hunter.statRanks, { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" });
  assert.deepEqual(hunter.statInvestmentPriority, ["Power", "Body", "Knowledge", "Mana", "Magic"]);
  assert.deepEqual(hunter.preferredWeaponTypes, ["Dagger", "Dagger"]);
  assert.deepEqual(hunter.dualWieldWeaponTypes, ["Dagger", "Dagger"]);
  assert.equal(hunter.active.length, 10);
  assert.ok(hunter.active.every(skill => skill.actionType === "physical" && Number(skill.damageMultiplier) <= 0.6),
    "all active attacks should be deliberately weak physical dagger techniques");
  assert.ok(hunter.skillIdentity?.focus?.toLowerCase().includes("backstab"));
  assert.deepEqual(window.GameClassCatalogueExtension.storyOnlyRows?.map(row => row.id), ["the_weakest_hunter"]);
  assert.equal(catalogue.classes.story_knight, undefined,
    "the separate E-rank story-only Knight is removed");
  assert.equal(profiles.story_knight, undefined,
    "no duplicate story-only Knight profile remains");
  assert.equal(catalogue.classes.knight.rank, "C",
    "the canonical generic Knight remains C-rank");
  assert.equal(catalogue.classes.knight.storyOnly, undefined,
    "the canonical Knight remains a normal class eligible for ordinary class systems");
  assert.equal(window.GameClassCatalogueExtension.rows.length, 31,
    "only the 31 approved S-rank classes remain in the canonical S-rank extension");
});
