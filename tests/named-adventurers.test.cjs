const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {};
require("../items.js");

require("../data/monster_catalogue.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
const encodedClasses = fs.readFileSync(path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64"), "utf8").trim();
const classSource = JSON.parse(zlib.gunzipSync(Buffer.from(encodedClasses, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classSource);
window.GameClassCatalog = classSource;
window.GameSkillCatalogue = window.GameSkillSystem.build(classSource);
require("../engine.js");
const E = window.GameEngine;

function createState() {
  return E.createInitialState({ id: "named-adventurer-test", country: "Test", countryId: "test-country", lat: 0, lng: 0 });
}


test("the 31 S-rank classes attach their authored personality playstyle and weapon preferences to Adventurer AI", () => {
  const ids = [
    "titan_bastion","beskar_duelguard","dragon_guard","spartan_centurion","oni_ironwall",
    "demon_breath_swordsman","dragon_fist_adept","moonlit_ronin","titan_breaker","phantom_thief",
    "deadeye_gunslinger","spirit_bow_sniper","quickdraw_outlaw","explosive_marksman","pirate_sharpshooter",
    "alchemy_savant","psychic_prodigy","cursed_sorcerer","solar_magus","blood_rune_witch",
    "chakra_physician","white_mage","jade_physician","shrine_purifier","combat_chirurgeon",
    "geass_strategist","puppetmaster_tactician","conqueror_marshal","hex_general","battlefield_oracle","shadow_broker"
  ];
  const rows = new Map(classSource.classes.map(row => [row.id,row]));
  for (const id of ids) {
    const row = rows.get(id);
    assert.ok(row,id+" has a source class row");
    const unit = {
      id:"playstyle-"+id,classId:id,className:row.class_name,
      classProgression:{currentClassId:id},role:"support"
    };
    E.attachClassPlaystyles([unit],classSource);
    const roster = window.GameSkillCatalogue.classes[id];
    assert.ok(unit.classPersonality?.formation,id+" attaches a class personality profile");
    assert.ok(unit.playstyle?.action_preferences,id+" contributes to the active AI playstyle");
    assert.equal(unit.classPersonality.formation.frontline,row.playstyle.formation.frontline,id+" preserves authored formation preference");
    assert.equal(unit.classPersonality.action_preferences.use_spell,row.playstyle.action_preferences.use_spell,id+" preserves authored action preferences");
    assert.deepEqual(E.preferredWeaponTypesForUnit(unit),roster.preferredWeaponTypes,id+" exposes the class's preferred existing weapons");
    assert.equal(row.personalityType,profilesPersonalityType(row),"the catalogue preserves the authored class temperament");
  }
  function profilesPersonalityType(row) {
    return window.GameClassSkillProfiles[row.id]?.personalityType;
  }
});

test("country rosters use the 0.05% field-population test setting and one year-one government head", () => {
  const state = createState();
  const result = E.initializeAdventurerWorld(state, [
    { id: "test-country", name: "Test Country", origin: "Old English", startingAdventurerPopulation: 20000 },
    { id: "small-country", name: "Small Country", origin: "Old English", startingAdventurerPopulation: 2000 }
  ]);

  assert.equal(result.initialized, true);
  assert.equal(result.activePopulationFraction, 0.0005);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  assert.equal(country.activeAdventurerCount, 10);
  assert.equal(country.reservePopulation, 20000 - 10 - 1);
  assert.equal(registry.totalPopulation, 22000);
  const orderPool = state.world.order.countries["Test Country"].adventurers;
  assert.equal(orderPool.total, 20000);
  assert.equal(orderPool.localTotal, 10);

  const fieldMembers = country.adventurerIds.map(id => registry.adventurers[id]);
  const rankBucket = rank => ["S", "S+", "SS", "SSR"].includes(String(rank).toUpperCase()) ? "S" : String(rank).toUpperCase();
  const expectedRankCounts = { F: 19999, E: 0, D: 0, C: 0, B: 0, A: 0, S: 1 };
  for (const member of fieldMembers) {
    const bucket = rankBucket(member.overallRank);
    if (bucket !== "F") {
      expectedRankCounts.F--;
      expectedRankCounts[bucket]++;
    }
  }
  assert.deepEqual(orderPool.byRank, expectedRankCounts,
    "national rank estimates move materialized field members from the F reserve baseline into their calculated overall-rank buckets");
  const expectedLocalCounts = { F: 0, E: 0, D: 0, C: 0, B: 0, A: 0, S: 0 };
  for (const member of fieldMembers) expectedLocalCounts[rankBucket(member.overallRank)]++;
  assert.deepEqual(orderPool.localByRank, expectedLocalCounts);
  assert.equal(fieldMembers.length, 10);
  assert.ok(fieldMembers.every(member => member.level === 1));
  assert.ok(fieldMembers.every(member => member.classRank !== "S"));
  assert.ok(fieldMembers.every(member => member.overallRank === E.calculateCharacterOverallRank(member)));
  assert.ok(fieldMembers.every(member => {
    const roster = window.GameSkillCatalogue.classes[member.classProgression.currentClassId];
    const expected = roster?.statRanks || { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" };
    return JSON.stringify(member.statRanks) === JSON.stringify(expected);
  }), "canonical classes use their authored stats and the non-catalogue F fallback uses all F stats");
  assert.ok(fieldMembers.every(member => !("personality" in member)));
  assert.ok(fieldMembers.every(member => !("disloyalty" in member)));

  const head = registry.governmentHeads[country.governmentHeadId];
  assert.ok(head, "each populated country should have one designated head of government");
  assert.equal(head.classRank, "S");
  const headClass = window.GameSkillCatalogue.classes[head.classProgression.currentClassId];
  assert.equal(headClass?.rank, "S", "the government's actual catalogue class is S-rank");
  assert.equal(Object.values(registry.governmentHeads).filter(person => person.countryId === country.id).length, 1,
    "each country has exactly one S-class government head");
  assert.ok(Object.values(registry.governmentHeads).every(person =>
    window.GameSkillCatalogue.classes[person.classProgression.currentClassId]?.rank === "S" && person.classRank === "S"),
    "all country heads use an actual S-rank class");
  assert.ok(fieldMembers.every(member => {
    const definition = window.GameSkillCatalogue.classes[member.classProgression.currentClassId];
    const allowedRank = ["F", "E", "D", "C", "B", "A"].includes(member.classRank);
    return allowedRank && (definition ? definition.rank === member.classRank : member.classRank === "F");
  }), "ordinary field Adventurers must use matching F–A catalogue classes; only the documented catalogue-less F fallback is exempt");
  assert.equal(head.overallRank, E.calculateCharacterOverallRank(head));
  assert.equal(head.overallRank, "S", "the country head's initial overall rank is S, not S+/SS/SSR");
  assert.equal(head.rank, head.overallRank);
  assert.deepEqual(head.statRanks, { Magic: "S", Mana: "S", Body: "A", Power: "A", Knowledge: "A" },
    "the government-head role keeps its separately defined S/S/A/A/A baseline");
  assert.equal(head.level, 1);
  assert.equal(head.status, "government");
  assert.equal(head.partyId, null);
  assert.equal(E.calculateCharacterOverallRank(head), head.overallRank);

  const small = registry.countries["small-country"];
  assert.equal(small.activeAdventurerCount, 0, "the roster must not exceed 0.05% just to force a party");
  assert.equal(small.partyIds.length, 0);
  assert.equal(Object.values(registry.governmentHeads).filter(person => person.countryId === small.id).length, 1);
});

test("all materialized field adventurers are assigned to parties of 2–20", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 1000000 }]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const parties = E.getAdventurerParties(state, country.id);

  assert.ok(parties.length > 0);
  assert.ok(parties.every(party => party.rank === "F"), "every newly generated Adventurer party starts at earned rank F");
  assert.ok(parties.every(party => party.memberIds.length >= 2 && party.memberIds.length <= 20));
  const memberIds = parties.flatMap(party => party.memberIds);
  assert.equal(new Set(memberIds).size, memberIds.length);
  assert.deepEqual(new Set(memberIds), new Set(country.adventurerIds));
  assert.ok(memberIds.every(id => registry.adventurers[id].partyId));
  assert.equal(Object.keys(registry.adventurers).length, country.adventurerIds.length + 1, "the country government head is stored separately from the field-party member list");
});

test("overall rank is governed by the two highest stat ranks, not class rank", () => {
  const oneS = { statRanks: { Body: "S", Power: "A", Magic: "F", Mana: "F", Knowledge: "F" } };
  const twoS = { statRanks: { Body: "S", Power: "S", Magic: "F", Mana: "F", Knowledge: "F" } };
  assert.equal(E.calculateCharacterOverallRank(oneS), "A");
  assert.equal(E.calculateCharacterOverallRank(twoS), "S");

  const classSOnly = [
    { id: "class-s-1", partyId: "class-s-party", classRank: "S", rank: "F", overallRank: "F", status: "active" },
    { id: "class-s-2", partyId: "class-s-party", classRank: "A", rank: "F", overallRank: "F", status: "active" }
  ];
  const blocked = E.evaluateOrderRaidQuota("S", classSOnly);
  assert.equal(blocked.allowed, false, "an S-rank class cannot qualify a party for an S-rank dungeon");

  const actualS = [
    { id: "actual-s-1", partyId: "actual-s-party", classRank: "F", rank: "S", overallRank: "S", status: "active" },
    { id: "actual-s-2", partyId: "actual-s-party", classRank: "A", rank: "F", overallRank: "F", status: "active" }
  ];
  assert.equal(E.evaluateOrderRaidQuota("S", actualS).allowed, true);
});

test("Trust and Bond remain saved across repeated interactions without an all-pairs matrix", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 4000 }]);
  const registry = state.world.order.namedAdventurers;
  const party = E.getAdventurerParties(state, "test-country")[0];
  const [a, b] = party.memberIds;

  E.ensureRelationships(state);
  assert.equal(Object.keys(state.relationships).length, 0, "initialization must not create a world-wide relationship matrix");
  assert.deepEqual(E.getRelationship(state, a, b), { trust: 50, bond: 20 });
  E.adjustRelationship(state, a, b, { trust: 17, bond: 26 });
  const stored = E.getRelationship(state, a, b);
  assert.deepEqual(stored, { trust: 67, bond: 46 });

  registry.adventurers[b].partyId = "some-other-party";
  E.ensureRelationships(state);
  assert.deepEqual(E.getRelationship(state, a, b), stored, "a returning party member must keep the original values");
  assert.equal(Object.keys(state.relationships).length, 1);
});

test("overall ranks at or above S qualify as S-strength", () => {
  const state = createState();
  const roster = [
    { id: "splus-1", partyId: "splus-party", overallRank: "S+", rank: "S+", status: "active" },
    { id: "splus-2", partyId: "splus-party", overallRank: "A", rank: "A", status: "active" }
  ];
  assert.equal(E.evaluateOrderRaidQuota("S", roster).allowed, true);
  assert.equal(E.orderRaidRoster(roster, "S", 20).length, 2);
});

test("death promotes a random F–A reserve member and preserves party-size and population invariants", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 20000 }]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const party = E.getAdventurerParties(state, country.id)[0];
  const leaderId = party.leaderId;
  const originalMemberIds = new Set(party.memberIds);
  const populationBefore = registry.totalPopulation;
  const activeBefore = registry.totalActive;
  const reservesBefore = registry.totalReserves;
  const rankCountsBefore = { ...state.world.order.countries[country.name].adventurers.byRank };
  const rankBucket = rank => ["S", "S+", "SS", "SSR"].includes(String(rank).toUpperCase()) ? "S" : String(rank).toUpperCase();
  const deadRankBucket = rankBucket(registry.adventurers[leaderId].overallRank);

  const result = E.recordAdventurerDeath(state, leaderId);
  const updated = registry.parties[party.id];
  assert.equal(result.deaths, 1);
  assert.equal(result.replacements, 1);
  assert.equal(registry.totalPopulation, populationBefore - 1);
  assert.equal(registry.totalActive, activeBefore);
  assert.equal(registry.totalReserves, reservesBefore - 1);
  assert.equal(state.world.order.countries[country.name].adventurers.total, populationBefore - 1);
  const replacement = updated.memberIds.map(id => registry.adventurers[id]).find(member => !originalMemberIds.has(member.id));
  const expectedRankCountsAfterDeath = { ...rankCountsBefore };
  expectedRankCountsAfterDeath[deadRankBucket]--;
  const replacementRankBucket = rankBucket(replacement.overallRank);
  if (replacementRankBucket !== "F") {
    expectedRankCountsAfterDeath.F--;
    expectedRankCountsAfterDeath[replacementRankBucket]++;
  }
  assert.deepEqual(state.world.order.countries[country.name].adventurers.byRank, expectedRankCountsAfterDeath,
    "death removes the dead adventurer's overall-rank bucket and reserve promotion materializes the replacement's authored overall rank");
  assert.equal(state.world.order.countries[country.name].adventurers.localTotal, 10);
  assert.equal(new Set(country.adventurerIds).size, country.adventurerIds.length);
  assert.deepEqual(new Set(country.adventurerIds), new Set(Object.values(registry.parties).flatMap(item => item.memberIds)));
  assert.equal(country.activeAdventurerCount, country.adventurerIds.length);
  assert.equal(updated.memberIds.length, party.memberIds.length);
  assert.notEqual(updated.leaderId, leaderId, "the next living member should assume leadership");
  assert.ok(replacement);
  assert.ok(["F", "E", "D", "C", "B", "A"].includes(replacement.classRank));
  assert.equal(replacement.overallRank, E.calculateCharacterOverallRank(replacement));
  const replacementRoster = window.GameSkillCatalogue.classes[replacement.classProgression.currentClassId];
  assert.deepEqual(replacement.statRanks, replacementRoster?.statRanks ||
    { Magic: "F", Mana: "F", Body: "F", Power: "F", Knowledge: "F" });
  assert.ok(!("personality" in replacement));
  assert.ok(!("disloyalty" in replacement));
  assert.equal(result.replacements, 1);
});

test("fully wiped parties are deleted and not kept as legacy entities", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 4000 }]);
  const registry = state.world.order.namedAdventurers;
  const party = E.getAdventurerParties(state, "test-country")[0];
  const partyId = party.id;
  // This regression covers the ordinary low-rank wipe rule. Authored individual
  // class stat profiles can make overall ranks vary even within the same class rank,
  // so set the fixture explicitly instead of relying on random roster composition.
  for (const memberId of party.memberIds) {
    const member = registry.adventurers[memberId] || registry.governmentHeads[memberId];
    if (member) {
      member.rank = "E";
      member.overallRank = "E";
    }
  }

  const result = E.recordAdventurerDeaths(state, [...party.memberIds], { dungeonId: "test-dungeon" });
  assert.deepEqual(result.wipedParties, [partyId]);
  assert.equal(registry.parties[partyId], undefined);
  assert.ok(!registry.countries["test-country"].partyIds.includes(partyId));
  assert.equal(result.replacements, 2, "each death should recruit a reserve member into a newly formed replacement party when possible");
  const replacements = E.getAdventurerParties(state, "test-country");
  assert.ok(replacements.length > 0);
  assert.ok(replacements.every(item => item.id !== partyId && item.memberIds.length >= 2));
  assert.equal(state.world.order.dungeons["test-dungeon"].estimatedRank, "S", "losing the country’s only/top party makes the dungeon S-rank even if the party was low-rank");
  assert.equal(state.world.order.dungeons["test-dungeon"].intelligence, 15);
});

test("important adventurer deaths increase dungeon danger even when their party survives", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 4000 }]);
  const registry = state.world.order.namedAdventurers;
  const party = E.getAdventurerParties(state, "test-country")[0];
  const importantId = party.leaderId;
  const important = registry.adventurers[importantId];
  important.rank = "A";
  important.overallRank = "A";
  state.world.order.dungeons["test-dungeon"] = { estimatedRank: "E", intelligence: 0, knownFacts: [], lastUpdatedTurn: 1 };

  const result = E.recordAdventurerDeath(state, importantId, { dungeonId: "test-dungeon" });
  assert.equal(result.deaths, 1);
  assert.equal(result.wipedParties.length, 0);
  assert.equal(registry.parties[party.id].memberIds.length, 2, "a reserve should replace the deceased member");
  assert.equal(state.world.order.dungeons["test-dungeon"].estimatedRank, "D");
  assert.equal(state.world.order.dungeons["test-dungeon"].intelligence, 10);
});

test("government S-rank heads join a field party only on day 366", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 4000 }]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const headId = country.governmentHeadId;

  state.meta.day = 365;
  assert.equal(E.activateGovernmentHeadsAtYearTwo(state).activated, 0);
  assert.equal(registry.governmentHeads[headId].status, "government");
  state.meta.day = 366;
  assert.equal(E.activateGovernmentHeadsAtYearTwo(state).activated, 1);
  const head = registry.adventurers[headId];
  assert.equal(head.status, "active");
  assert.ok(head.partyId);
  assert.equal(registry.governmentHeads[headId], undefined);
  assert.equal(country.activeAdventurerCount, 3);
  assert.equal(state.world.order.countries[country.name].adventurers.localTotal, 3);
  const activeMembers = country.adventurerIds.map(id => registry.adventurers[id]);
  const localByRank = state.world.order.countries[country.name].adventurers.localByRank;
  const rankBucket = rank => ["S", "S+", "SS", "SSR"].includes(String(rank).toUpperCase()) ? "S" : String(rank).toUpperCase();
  for (const rank of E.ADVENTURER_OVERALL_RANKS || ["F", "E", "D", "C", "B", "A", "S"]) {
    assert.equal(Number(localByRank[rank] || 0), activeMembers.filter(member => rankBucket(member.overallRank) === rank).length,
      "local population rank counts use the current F-through-S rank buckets (" + rank + ")");
  }
  assert.equal(head.overallRank, "S", "the government head keeps its individual S overall rank");
  assert.equal(registry.parties[head.partyId].rank, "F");
  assert.equal(E.partyOverallRank(state, head.partyId), "F", "adding a powerful member does not promote the party");
});

test("raid selection keeps complete parties intact and only selects S parties for S dungeons", () => {
  const state = createState();
  const available = [
    { id: "a1", partyId: "party-a", rank: "F", overallRank: "F", status: "active" },
    { id: "a2", partyId: "party-a", rank: "F", overallRank: "F", status: "active" },
    { id: "a3", partyId: "party-a", rank: "F", overallRank: "F", status: "active" },
    { id: "b1", partyId: "party-b", rank: "A", overallRank: "A", status: "active" },
    { id: "b2", partyId: "party-b", rank: "F", overallRank: "F", status: "active" },
    { id: "s1", partyId: "party-s", rank: "S", overallRank: "S", status: "active" },
    { id: "s2", partyId: "party-s", rank: "F", overallRank: "F", status: "active" }
  ];

  const rankA = E.orderRaidRoster(available.slice(0, 5), "A", 4, 0);
  assert.deepEqual(new Set(rankA.map(member => member.partyId)), new Set(["party-b"]));
  assert.equal(rankA.length, 2, "the selector must not split a three-member party to fill the remaining capacity");

  const rankS = E.orderRaidRoster(available, "S", 100, 0);
  assert.equal(rankS.length, 2);
  assert.ok(rankS.every(member => member.partyId === "party-s"));
  assert.equal(E.evaluateOrderRaidQuota("S", rankS).allowed, true);

  const limited = E.evaluateOrderRaidSelection(state, {
    dungeonRank: "S",
    availableAdventurers: available,
    specialConditions: [{ key: "invader_limit_12" }]
  });
  assert.equal(limited.maximumPartySize, 12);
  assert.equal(limited.allowed, true);
  assert.ok(limited.partySize <= 12);
  assert.ok(limited.roster.every(member => member.partyId === "party-s"));
});

test("a deployment containing multiple persistent parties preserves separate combat groups", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "first-country", name: "First Country", startingAdventurerPopulation: 4000 },
    { id: "second-country", name: "Second Country", startingAdventurerPopulation: 4000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const parties = Object.values(registry.parties);
  assert.equal(parties.length, 2);
  const roster = parties.flatMap(party => party.memberIds.map(id => registry.adventurers[id]));
  const combat = E.startCombat(state, "Multi-party deployment test", { adventurers: roster, partySize: roster.length });

  const groupStates = combat.partyState.partyLeaderStates;
  assert.equal(Object.keys(groupStates).length, 2);
  assert.ok(parties.every(party => groupStates[party.id].leaderId === party.leaderId));
  const stacks = new Map();
  for (const member of combat.enemies) {
    if (!stacks.has(member.stackIndex)) stacks.set(member.stackIndex, new Set());
    stacks.get(member.stackIndex).add(member.partyId);
  }
  assert.ok([...stacks.values()].every(partyIds => partyIds.size === 1), "separate parties must not be mixed into the same combat stack");
});

test("active roster adventurers retain SP, stat investment, and partial rank progress after a raid", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 20000 }]);
  const registry = state.world.order.namedAdventurers;
  const party = E.getAdventurerParties(state, "test-country")[0];
  const members = party.memberIds.slice(0, 2).map(id => registry.adventurers[id]);
  const tracked = members[0];
  members.forEach((member, index) => {
    member.role = index === 0 ? "tank" : "melee";
    member.formation = "frontline";
    member.behaviors = ["frontline", "defensive"];
  });
  tracked.sp = 5;
  tracked.statInvestment = { Magic: 0, Mana: 0, Body: 0, Power: 17, Knowledge: 0 };
  tracked.statProgress = { Magic: 0, Mana: 0, Body: 0, Power: 17, Knowledge: 0 };
  tracked.resourcePersonality = "reservist";
  E.startCombat(state, "Roster Stat Persistence Test", { adventurers: members, partySize: members.length });
  const combatCopy = state.combat.enemies.find(enemy => enemy.id === tracked.id);
  assert.ok(combatCopy);
  combatCopy.sp = 4;
  combatCopy.statInvestment.Power = 23;
  combatCopy.statProgress.Power = 23;
  combatCopy.resourcePersonality = "explosive";
  combatCopy.status = "escaped";
  for (const enemy of state.combat.enemies) enemy.status = "escaped";
  E.endBattle(state);
  assert.equal(registry.adventurers[tracked.id].sp, 4);
  assert.equal(registry.adventurers[tracked.id].statInvestment.Power, 23);
  assert.equal(registry.adventurers[tracked.id].statProgress.Power, 23);
  assert.equal(registry.adventurers[tracked.id].resourcePersonality, "explosive");
  const restored = E.load(E.save(state));
  const restoredMember = restored.world.order.namedAdventurers.adventurers[tracked.id];
  assert.equal(restoredMember.statInvestment.Power, 23);
  assert.equal(restoredMember.statProgress.Power, 23);
  assert.equal(restoredMember.resourcePersonality, "explosive");
});


test("betrayal and abandonment records identify the exact Adventurer offender on each victim", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "test-country", name: "Test Country", origin: "Old English", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const party = registry.parties[country.partyIds[0]];
  const [offenderId, victimId] = party.memberIds;
  assert.ok(offenderId && victimId);

  E.recordBetrayal(state, offenderId, victimId);
  E.recordAbandonment(state, offenderId, [victimId]);

  const victim = registry.adventurers[victimId];
  assert.deepEqual(victim.conduct.betrayedByIds, [offenderId]);
  assert.deepEqual(victim.conduct.abandonedByIds, [offenderId]);
  assert.equal(registry.adventurers[offenderId].conduct.betrayals, 1);
  assert.equal(registry.adventurers[offenderId].conduct.abandonments, 1);
});

test("forced departure creates a fresh victim-led party and converts one country reserve resident", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "test-country", name: "Test Country", origin: "Old English", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const sourceParty = registry.parties[country.partyIds[0]];
  const victimId = sourceParty.memberIds[0];
  for (const id of sourceParty.memberIds) registry.adventurers[id].partyId = null;
  sourceParty.memberIds = [];

  const reserveBefore = country.reservePopulation;
  const activeBefore = country.activePopulation;
  const adventurersBefore = country.activeAdventurerCount;
  const totalReservesBefore = registry.totalReserves;
  const totalActiveBefore = registry.totalActive;
  const currentPopulationBefore = country.currentPopulation;
  const totalPopulationBefore = registry.totalPopulation;
  const orderPoolBefore = { ...state.world.order.countries[country.name].adventurers };

  const result = E.resolveForcedPartyDeparture(state, victimId, sourceParty.id, true);
  assert.ok(result);
  assert.ok(result.party);
  assert.ok(result.companion);
  const party = registry.parties[result.party.id];
  const companion = registry.adventurers[result.companion.id];
  const victim = registry.adventurers[victimId];
  assert.ok(party);
  assert.notEqual(party.id, sourceParty.id);
  assert.equal(party.leaderId, victimId);
  assert.deepEqual(party.memberIds, [victimId, companion.id]);
  assert.equal(victim.partyId, party.id);
  assert.equal(victim.status, "active");
  assert.equal(companion.id, result.companion.id);
  assert.equal(companion.isNamedAdventurer, true);
  assert.equal(companion.isAdventurer, true);
  assert.equal(companion.race, "Human");
  assert.equal(companion.level, 1);
  assert.equal(companion.characterLevel, 1);
  assert.equal(companion.status, "active");
  assert.equal(companion.countryId, country.id);
  assert.equal(companion.partyId, party.id);
  assert.ok(country.adventurerIds.includes(companion.id));
  assert.ok(!country.partyIds.includes(sourceParty.id));
  assert.ok(!registry.parties[sourceParty.id]);
  assert.ok(country.partyIds.includes(party.id));
  assert.equal(country.reservePopulation, reserveBefore - 1);
  assert.equal(registry.totalReserves, totalReservesBefore - 1);
  assert.equal(country.activePopulation, activeBefore + 1);
  assert.equal(country.activeAdventurerCount, adventurersBefore + 1);
  assert.equal(registry.totalActive, totalActiveBefore + 1);
  assert.equal(country.currentPopulation, currentPopulationBefore);
  assert.equal(registry.totalPopulation, totalPopulationBefore);
  const orderPoolAfter = state.world.order.countries[country.name].adventurers;
  assert.equal(orderPoolAfter.localTotal, orderPoolBefore.localTotal + 1);
  const companionPoolRank = ["S", "S+", "SS", "SSR"].includes(String(companion.overallRank).toUpperCase())
    ? "S" : companion.overallRank;
  assert.equal(orderPoolAfter.localByRank[companionPoolRank], (orderPoolBefore.localByRank?.[companionPoolRank] || 0) + 1);

  const restored = E.load(E.save(state));
  const restoredRegistry = restored.world.order.namedAdventurers;
  const restoredParty = restoredRegistry.parties[party.id];
  assert.deepEqual(restoredParty.memberIds, [victimId, companion.id]);
  assert.equal(restoredParty.leaderId, victimId);
  assert.equal(restoredRegistry.adventurers[companion.id].level, 1);
  assert.equal(restoredRegistry.countries[country.id].reservePopulation, reserveBefore - 1);
});

test("forced departure with no country reserves dissolves the old source and leaves the member active but unassigned", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "test-country", name: "Test Country", origin: "Old English", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const sourceParty = registry.parties[country.partyIds[0]];
  const victimId = sourceParty.memberIds[0];
  for (const id of sourceParty.memberIds) registry.adventurers[id].partyId = null;
  sourceParty.memberIds = [];
  country.reservePopulation = 0;
  registry.totalReserves = 0;
  const activeBefore = country.activePopulation;
  const adventurersBefore = country.activeAdventurerCount;
  const totalActiveBefore = registry.totalActive;
  const currentPopulationBefore = country.currentPopulation;
  const totalPopulationBefore = registry.totalPopulation;

  const result = E.resolveForcedPartyDeparture(state, victimId, sourceParty.id, true);
  assert.ok(result);
  assert.equal(result.party, null);
  assert.equal(result.companion, null);
  assert.equal(result.unassigned, true);
  assert.equal(registry.adventurers[victimId].status, "active");
  assert.equal(registry.adventurers[victimId].partyId, null);
  assert.ok(!registry.parties[sourceParty.id]);
  assert.ok(!country.partyIds.includes(sourceParty.id));
  assert.equal(country.reservePopulation, 0);
  assert.equal(registry.totalReserves, 0);
  assert.equal(country.activePopulation, activeBefore);
  assert.equal(country.activeAdventurerCount, adventurersBefore);
  assert.equal(registry.totalActive, totalActiveBefore);
  assert.equal(country.currentPopulation, currentPopulationBefore);
  assert.equal(registry.totalPopulation, totalPopulationBefore);
});

test("combat-copy betrayal and abandonment events write offender IDs to the canonical victim record", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "test-country", name: "Test Country", origin: "Old English", startingAdventurerPopulation: 20000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const party = registry.parties[registry.countries["test-country"].partyIds[0]];
  const [offenderId, victimId] = party.memberIds;
  const combatActor = { ...registry.adventurers[offenderId], conduct: { betrayals: 0, abandonments: 0 } };
  const combatVictim = { ...registry.adventurers[victimId], conduct: {} };
  state.combat = { enemies: [combatActor, combatVictim] };

  E.recordBetrayal(state, offenderId, victimId);
  E.recordAbandonment(state, offenderId, [victimId]);

  assert.ok(combatVictim.conduct.betrayedByIds.includes(offenderId));
  assert.ok(combatVictim.conduct.abandonedByIds.includes(offenderId));
  assert.ok(registry.adventurers[victimId].conduct.betrayedByIds.includes(offenderId));
  assert.ok(registry.adventurers[victimId].conduct.abandonedByIds.includes(offenderId));
});


test("party banner assets include 50 matching desktop and mobile variants for list and expanded party views", () => {
  const root = path.join(__dirname, "..", "assets", "party banners");
  const categories = [
    ["desktop_known_list", "_2836x176.png"],
    ["desktop_opened_party", "_1462x192.png"],
    ["mobile_known_list", "_680x136.png"],
    ["mobile_opened_party", "_224x156.png"]
  ];
  const stems = categories.map(([folder, suffix]) => {
    const rows = fs.readdirSync(path.join(root, folder)).filter(file => file.endsWith(suffix)).sort();
    assert.equal(rows.length, 50, folder + " has 50 assigned images");
    return rows.map(file => file.slice(0, -suffix.length));
  });
  assert.deepEqual(stems[1], stems[0]);
  assert.deepEqual(stems[2], stems[0]);
  assert.deepEqual(stems[3], stems[0]);
});

test("new parties randomly select across the 50-banner pool and existing valid assignments remain stable", () => {
  const originalRandom = Math.random;
  try {
    Math.random = () => 0;
    const firstState = createState();
    E.initializeAdventurerWorld(firstState, [{ id: "banner-test-first", name: "Banner Test First", startingAdventurerPopulation: 4000 }]);
    const firstParty = E.getAdventurerParties(firstState, "banner-test-first")[0];
    assert.equal(firstParty.bannerId, "banner_01_lantern.png");

    Math.random = () => 0.999999;
    const secondState = createState();
    E.initializeAdventurerWorld(secondState, [{ id: "banner-test-second", name: "Banner Test Second", startingAdventurerPopulation: 4000 }]);
    const secondParty = E.getAdventurerParties(secondState, "banner-test-second")[0];
    assert.equal(secondParty.bannerId, "banner_50_grandcrest.png");

    const storedParty = secondState.world.order.namedAdventurers.parties[secondParty.id];
    storedParty.bannerId = "banner_23_compass_gold.png";
    E.getAdventurerParties(secondState, "banner-test-second");
    assert.equal(storedParty.bannerId, "banner_23_compass_gold.png", "valid existing identities are never reassigned");

    storedParty.bannerId = "invalid-banner.png";
    Math.random = () => 0.999999;
    E.getAdventurerParties(secondState, "banner-test-second");
    assert.equal(storedParty.bannerId, "banner_50_grandcrest.png", "a missing/invalid assignment is randomly filled from all 50");
    Math.random = () => 0;
    E.getAdventurerParties(secondState, "banner-test-second");
    assert.equal(storedParty.bannerId, "banner_50_grandcrest.png", "the replacement is persisted and not rerolled");
  } finally {
    Math.random = originalRandom;
  }
});


test("new persistent Adventurers start with F-rank Bronze weapons and combat playstyle refresh preserves them", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 200000 }]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const fieldMembers = country.adventurerIds.map(id => registry.adventurers[id]);
  const governmentHead = registry.governmentHeads[country.governmentHeadId];
  const characters = [...fieldMembers, governmentHead];

  assert.ok(characters.length >= 2);
  for (const character of characters) {
    const main = E.rightHandItem(character);
    assert.ok(main, character.name + " receives a starting weapon or staff");
    assert.equal(main.material, "Bronze", character.name + " starts with Bronze as the weapon material");
    assert.equal(main.rank, "F", character.name + " starts with F-rank gear");
    const offHand = E.leftHandItem(character);
    if (offHand) {
      assert.equal(offHand.material, "Bronze", character.name + " has Bronze in the off-hand slot");
      assert.equal(offHand.rank, "F", character.name + " has F-rank off-hand gear");
    }
  }

  const combatCopy = JSON.parse(JSON.stringify(fieldMembers.find(member => E.rightHandItem(member))));
  const startingWeapon = E.rightHandItem(combatCopy);
  E.attachClassPlaystyles([combatCopy], classSource);
  assert.equal(E.rightHandItem(combatCopy).instanceId, startingWeapon.instanceId,
    "combat-time class/playstyle attachment must not replace a character's existing Bronze starter weapon");
  assert.equal(E.rightHandItem(combatCopy).material, "Bronze");

  const explicitlyUpgraded = JSON.parse(JSON.stringify(combatCopy));
  explicitlyUpgraded.classRank = "A";
  E.assignPreferredWeaponLoadout(explicitlyUpgraded, true);
  assert.equal(E.rightHandItem(explicitlyUpgraded).rank, "A",
    "an explicit later loadout refresh may still select equipment matching the character's higher class rank");
});

test("party rank is independent progression and only a matching-rank success promotes it", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [{ id: "test-country", name: "Test Country", startingAdventurerPopulation: 20000 }]);
  const registry = state.world.order.namedAdventurers;
  const country = registry.countries["test-country"];
  const party = registry.parties[country.partyIds[0]];
  assert.equal(party.rank, "F");

  const strongest = registry.adventurers[party.memberIds[0]];
  strongest.rank = "S";
  strongest.overallRank = "S";
  assert.equal(E.partyOverallRank(state, party), "F", "a high-rank member does not raise the earned party rank");

  E.recordAdventurerRaidResult(state, party.id, { success: true, completedRank: "E", participantIds: [] });
  assert.equal(party.rank, "F", "clearing a rank different from the party's current rank does not promote it");
  assert.equal(party.records.raidsFailed, 0, "a successful but mismatched clear is not recorded as a failed raid");
  E.recordAdventurerRaidResult(state, party.id, { success: false, completedRank: "F", participantIds: [] });
  assert.equal(party.rank, "F", "a failed same-rank raid does not promote the party");
  assert.equal(party.records.raidsFailed, 1);
  E.recordAdventurerRaidResult(state, party.id, { success: true, participantIds: [] });
  assert.equal(party.rank, "F", "success without a recorded target rank is not enough to promote");
  assert.equal(party.records.raidsFailed, 1, "a successful result without target-rank evidence is not counted as a failure");

  E.recordAdventurerRaidResult(state, party.id, { success: true, completedRank: "F", participantIds: [] });
  assert.equal(party.rank, "E");
  assert.equal(E.partyOverallRank(state, party), "E");
  E.recordAdventurerRaidResult(state, party.id, { success: true, completedRank: "E", participantIds: [] });
  assert.equal(party.rank, "D");
  assert.equal(party.records.rankPromotions, 2);

  party.rank = "S";
  E.recordAdventurerRaidResult(state, party.id, { success: true, completedRank: "S", participantIds: [] });
  assert.equal(party.rank, "S", "S rank is the party progression cap");
  assert.equal(party.records.rankPromotions, 2);
});


test("named story Adventurers retain Bronze starter weapons through their story-specific weapon policy", () => {
  const state = createState();
  E.initializeAdventurerWorld(state, [
    { id: "russia", name: "Russia", origin: "Russian", startingAdventurerPopulation: 200000 },
    { id: "japan", name: "Japan", origin: "Japanese", startingAdventurerPopulation: 200000 },
    { id: "korea", name: "Korea", origin: "Korean", startingAdventurerPopulation: 200000 },
    { id: "italy", name: "Italy", origin: "Italian", startingAdventurerPopulation: 200000 },
    { id: "old-english", name: "Old English Realm", origin: "Old English", startingAdventurerPopulation: 200000 }
  ]);
  const registry = state.world.order.namedAdventurers;
  const storyMembers = Object.values(registry.storyCharacters)
    .map(id => registry.adventurers[id])
    .filter(Boolean);
  assert.ok(storyMembers.length >= 8, "the complete named-story roster is initialized from its required country origins");

  for (const character of storyMembers) {
    const main = E.rightHandItem(character);
    assert.ok(main, character.name + " receives the story class's preferred starter weapon or staff");
    assert.equal(main.material, "Bronze", character.name + " keeps Bronze after the story weapon policy is applied");
    assert.equal(main.rank, "F", character.name + " story starter gear remains F rank");
  }

  const dualWielders = storyMembers.filter(character =>
    Array.isArray(character.storyDualWieldWeaponTypes) && character.storyDualWieldWeaponTypes.length > 1
  );
  assert.ok(dualWielders.length > 0, "the named-story roster includes its authored dual-wield starters");
  for (const character of dualWielders) {
    const offHand = E.leftHandItem(character);
    assert.ok(offHand, character.name + " receives both authored starter hands");
    assert.equal(offHand.material, "Bronze", character.name + " off-hand remains Bronze");
    assert.equal(offHand.rank, "F", character.name + " off-hand remains F rank");
  }
});
