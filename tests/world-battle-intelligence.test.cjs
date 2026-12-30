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
require("../engine.js");
const E = window.GameEngine;

function createState() {
  const state = E.createInitialState({ id: "world-battle-intel-test", country: "Test", countryId: "test-country", lat: 0, lng: 0 });
  E.initializeAdventurerWorld(state, [
    { id: "source", name: "Source Realm", origin: "Test", factionAlignment: "order", startingAdventurerPopulation: 200000 },
    { id: "target", name: "Target Realm", origin: "Test", factionAlignment: "neutral", startingAdventurerPopulation: 200000 }
  ]);
  return { state, registry: state.world.order.namedAdventurers };
}

function worldBattleReport(registry, overrides = {}) {
  const source = registry.countries.source;
  const target = registry.countries.target;
  return {
    worldBattleId: "world-battle-intel-test-1",
    attackerCountryId: source.id,
    attackerCountryName: source.name,
    attackerPartyId: source.partyIds[0],
    attackerPartyName: "Source Expedition",
    attackerName: "Source Expedition",
    attackerLeaderId: source.leaderId,
    attackerWitnesses: 5,
    attackerCount: 5,
    attackerDeaths: 0,
    attackerDeathIds: [],
    attackerOutcome: "Domination",
    attackerMemberIdentities: [],
    defenderCountryId: target.id,
    defenderCountryName: target.name,
    defenderPartyId: target.partyIds[0],
    defenderPartyName: "Target Expedition",
    defenderName: "Target Expedition",
    defenderLeaderId: target.leaderId,
    defenderWitnesses: 4,
    defenderCount: 5,
    defenderDeaths: 1,
    defenderDeathIds: [],
    defenderOutcome: "Defeat",
    defenderMemberIdentities: [],
    winner: "attacker",
    terrain: "forest",
    battleTileId: "forest-12",
    targetSiteId: "forest-12",
    targetName: "Forest Border",
    attackerPower: 150,
    defenderPower: 100,
    ...overrides
  };
}

test("a country that wins after seeing a Demon Lord still gains Fear and a usable identity dossier", () => {
  const { state, registry } = createState();
  const leaderId = registry.countries.source.leaderId;
  const before = E.getDiplomacyRelation(state, leaderId, "player");
  const report = worldBattleReport(registry, {
    defenderCountryId: null,
    defenderCountryName: null,
    defenderPartyId: null,
    defenderPartyName: null,
    defenderName: "The Unseen Lord",
    defenderDemonLordId: "player",
    defenderDemonLordName: "The Unseen Lord",
    defenderWitnesses: 1,
    defenderMemberIdentities: [{ id: "player", name: "The Unseen Lord", rank: "E" }],
    winner: "attacker",
    defenderOutcome: "Defeat"
  });

  const recorded = E.recordWorldBattleIntelForPerspective(state, report, {
    ownerType: "country", ownerId: "source", side: "attacker"
  });
  const after = E.getDiplomacyRelation(state, leaderId, "player");
  const countryIntel = state.world.intelligence.order.countries.source;
  const dossier = countryIntel.dossiers.demonLords.player;

  assert.ok(recorded?.report, "the surviving country party should deliver its report");
  assert.equal(recorded.report.type, "world_battle");
  assert.equal(recorded.report.targetType, "demon_lord");
  assert.equal(recorded.report.targetId, "player");
  assert.ok(after.fear > before.fear, "seeing the Demon Lord must increase Fear even after a country victory");
  assert.ok(after.trust < before.trust, "a hostile battle should reduce Trust toward the Demon Lord");
  assert.equal(after.bond, before.bond, "a routine victory should not change Bond");
  assert.ok(dossier.facts.some(fact => fact.key === "demon_lord_identity"), "the witnessed identity should enter the existing country dossier");
  assert.ok(dossier.facts.some(fact => fact.key === "demon_lord_battle_presence"));
  assert.equal(countryIntel.reports.filter(item => item.worldBattleId === report.worldBattleId).length, 1);
});

test("reprocessing one witnessed battle for the same country perspective is idempotent", () => {
  const { state, registry } = createState();
  const leaderId = registry.countries.source.leaderId;
  const report = worldBattleReport(registry, {
    defenderCountryId: null,
    defenderPartyId: null,
    defenderPartyName: null,
    defenderName: "The Unseen Lord",
    defenderDemonLordId: "player",
    defenderDemonLordName: "The Unseen Lord",
    defenderMemberIdentities: [{ id: "player", name: "The Unseen Lord", rank: "E" }]
  });

  E.recordWorldBattleIntelForPerspective(state, report, { ownerType: "country", ownerId: "source", side: "attacker" });
  const afterFirst = E.getDiplomacyRelation(state, leaderId, "player");
  const firstCount = state.world.intelligence.order.countries.source.reports.length;
  const duplicate = E.recordWorldBattleIntelForPerspective(state, report, { ownerType: "country", ownerId: "source", side: "attacker" });
  const afterSecond = E.getDiplomacyRelation(state, leaderId, "player");

  assert.equal(duplicate.duplicate, true);
  assert.equal(state.world.intelligence.order.countries.source.reports.length, firstCount);
  assert.equal(afterSecond.fear, afterFirst.fear);
  assert.equal(afterSecond.trust, afterFirst.trust);
});

test("a side with no surviving witnesses receives no report or relationship reaction", () => {
  const { state, registry } = createState();
  const leaderId = registry.countries.source.leaderId;
  const before = E.getDiplomacyRelation(state, leaderId, "player");
  const report = worldBattleReport(registry, {
    attackerWitnesses: 0,
    defenderCountryId: null,
    defenderPartyId: null,
    defenderDemonLordId: "player",
    defenderDemonLordName: "The Unseen Lord"
  });

  const result = E.recordWorldBattleIntelForPerspective(state, report, {
    ownerType: "country", ownerId: "source", side: "attacker"
  });

  assert.equal(result, null);
  const countryIntel = state.world.intelligence?.order?.countries?.source;
  assert.ok(!countryIntel || countryIntel.reports.length === 0, "no report owner should be created when no witnesses survive");
  assert.deepEqual(E.getDiplomacyRelation(state, leaderId, "player"), before);
});

test("country leaders react directionally to country battles without routine Bond loss", () => {
  const { state, registry } = createState();
  const sourceLeader = registry.countries.source.leaderId;
  const targetLeader = registry.countries.target.leaderId;
  const sourceBefore = E.getDiplomacyRelation(state, sourceLeader, targetLeader);
  const targetBefore = E.getDiplomacyRelation(state, targetLeader, sourceLeader);
  const report = worldBattleReport(registry, {
    defenderDeaths: 2,
    defenderWitnesses: 3,
    defenderOutcome: "Defeat",
    defenderCount: 5,
    attackerOutcome: "Domination"
  });

  E.recordWorldBattleIntelForPerspective(state, report, { ownerType: "country", ownerId: "source", side: "attacker" });
  E.recordWorldBattleIntelForPerspective(state, report, { ownerType: "country", ownerId: "target", side: "defender" });
  const sourceAfter = E.getDiplomacyRelation(state, sourceLeader, targetLeader);
  const targetAfter = E.getDiplomacyRelation(state, targetLeader, sourceLeader);

  assert.ok(sourceAfter.trust < sourceBefore.trust);
  assert.ok(targetAfter.trust < targetBefore.trust);
  assert.equal(sourceAfter.bond, sourceBefore.bond);
  assert.equal(targetAfter.bond, targetBefore.bond);
  assert.ok(targetAfter.fear > targetBefore.fear, "the defeated country should fear the victorious country more");
  assert.equal(state.world.intelligence.order.countries.source.reports[0].observerSide, "attacker");
  assert.equal(state.world.intelligence.order.countries.target.reports[0].observerSide, "defender");
});

test("a Demon Lord stores the opposing country's witnessed battle report in its own intelligence system", () => {
  const { state, registry } = createState();
  const enemyLeader = registry.countries.source.leaderId;
  const before = E.getRelationship(state, "player", enemyLeader);
  const report = worldBattleReport(registry, {
    attackerDemonLordId: null,
    attackerCountryId: "source",
    attackerPartyId: registry.countries.source.partyIds[0],
    attackerName: "Source Expedition",
    defenderCountryId: null,
    defenderPartyId: null,
    defenderDemonLordId: "player",
    defenderDemonLordName: "The Unseen Lord",
    defenderName: "The Unseen Lord",
    defenderWitnesses: 1,
    defenderMemberIdentities: [{ id: "player", name: "The Unseen Lord", rank: "E" }],
    winner: "defender",
    defenderOutcome: "Domination"
  });

  const result = E.recordWorldBattleIntelForPerspective(state, report, {
    ownerType: "demon_lord", ownerId: "player", side: "defender"
  });
  const after = E.getRelationship(state, "player", enemyLeader);
  const stored = state.world.intelligence.demonLord.reports.find(item => item.worldBattleId === report.worldBattleId);

  assert.ok(result?.report);
  assert.ok(stored);
  assert.equal(stored.observerOwnerType, "demon_lord");
  assert.equal(stored.targetType, "party");
  assert.equal(stored.targetId, registry.countries.source.partyIds[0]);
  assert.ok(state.world.intelligence.demonLord.dossiers.parties[stored.targetId].facts.some(fact => fact.key === "country_identity"));
  assert.ok(after.trust < before.trust);
});


test("the main world autoresolver automatically delivers a surviving country's Demon Lord encounter", () => {
  const { state, registry } = createState();
  const country = registry.countries.source;
  const party = registry.parties[country.partyIds[0]];
  const leaderId = country.leaderId;
  const beforeFear = E.getDiplomacyRelation(state, leaderId, "player").fear;
  const attackerMembers = Array.from({ length: 12 }, (_, index) => ({
    id: "world-witness-" + index,
    name: "Border Guard " + index,
    isAdventurer: true,
    isNamedAdventurer: true,
    faction: "order",
    countryId: "source",
    rank: "S",
    overallRank: "S",
    classRank: "S",
    level: 100,
    count: 100,
    hp: 100000,
    maxHp: 100000,
    baseDamage: 5000,
    damage: 5000,
    statRanks: { Body: "S", Power: "S", Magic: "S", Mana: "S", Knowledge: "S" },
    stats: { Body: "S", Power: "S", Magic: "S", Mana: "S", Knowledge: "S" },
    status: "active"
  }));
  const demonLord = {
    ...state.player,
    id: "player",
    name: "The Unseen Lord",
    isDemonLord: true,
    isLeader: true,
    rank: "E",
    overallRank: "E",
    level: 1,
    hp: 100,
    maxHp: 100,
    baseDamage: 5,
    damage: 5,
    status: "active"
  };

  const result = E.resolveWorldRaidBattle(state, {
    operation: { id: "auto-witnessed-demon-lord-battle", mission: "demon_party_hunt" },
    attackerPartyId: party.id,
    attackerParty: party,
    attackerName: party.name,
    attackerCountryId: country.id,
    attackerCountryName: country.name,
    attackerLeaderId: attackerMembers[0].id,
    attackerMembers,
    defenderParty: { id: "player", name: demonLord.name },
    defenderLeaderId: "player",
    defenderMembers: [demonLord],
    targetKind: "party",
    targetSite: { id: "demon-lord-front", tileId: "demon-lord-front", name: "Demon Lord's Front" },
    targetName: "Demon Lord's Front",
    mission: "demon_party_hunt",
    random: () => 0.5
  });

  const afterFear = E.getDiplomacyRelation(state, leaderId, "player").fear;
  const stored = state.world.intelligence.order.countries.source.reports.find(
    item => item.worldBattleId === result.battleReport.worldBattleId
  );

  assert.ok(result.battleReport.attackerWitnesses > 0, "the overpowering force should leave witnesses");
  assert.equal(result.battleReport.defenderDemonLordId, "player");
  assert.ok(stored, "the autoresolver should deliver the report without a separate caller");
  assert.equal(stored.targetType, "demon_lord");
  assert.ok(afterFear > beforeFear, "the report should increase Fear even when the country wins");
});


test("faction labels without a registered human country do not create a duplicate country intel owner", () => {
  const { state } = createState();
  const report = {
    worldBattleId: "unowned-faction-report",
    attackerCountryId: "chaos",
    attackerWitnesses: 3,
    attackerCount: 3,
    attackerDeaths: 0,
    attackerOutcome: "Domination",
    attackerDeathIds: [],
    attackerMemberIdentities: [],
    defenderName: "Unidentified rival",
    defenderWitnesses: 1,
    defenderCount: 1,
    defenderDeaths: 0,
    defenderOutcome: "Defeat",
    defenderDeathIds: [],
    defenderMemberIdentities: [],
    winner: "attacker"
  };

  const result = E.recordWorldBattleIntelForPerspective(state, report, {
    ownerType: "country", ownerId: "chaos", side: "attacker"
  });

  assert.equal(result, null);
  assert.equal(state.world.intelligence.order.countries.chaos, undefined);
});

test("thorough current dungeon intelligence removes only generic home-court familiarity",()=>{
  const makeBattle=(attackerDungeonIntel)=>{
    const {state,registry}=createState();
    const country=registry.countries.source;
    const attackerMembers=[
      {id:"scout-1",name:"Scout One",isAdventurer:true,countryId:country.id,rank:"A",overallRank:"A",
       level:30,count:1,hp:1000,maxHp:1000,damage:20,baseDamage:20,status:"active",
       stats:{Body:"A",Power:"A",Magic:"A",Mana:"A",Knowledge:"A"},statRanks:{Body:"A",Power:"A",Magic:"A",Mana:"A",Knowledge:"A"}},
      {id:"scout-2",name:"Scout Two",isAdventurer:true,countryId:country.id,rank:"A",overallRank:"A",
       level:30,count:1,hp:1000,maxHp:1000,damage:20,baseDamage:20,status:"active",
       stats:{Body:"A",Power:"A",Magic:"A",Mana:"A",Knowledge:"A"},statRanks:{Body:"A",Power:"A",Magic:"A",Mana:"A",Knowledge:"A"}}
    ];
    const defender={
      id:"rival-dl",name:"Rival Demon Lord",isDemonLord:true,isLeader:true,
      rank:"E",overallRank:"E",level:4,hp:1000,maxHp:1000,damage:10,baseDamage:10,status:"active",
      stats:{Body:"E",Power:"E",Magic:"E",Mana:"E",Knowledge:"E"},
      statRanks:{Body:"E",Power:"E",Magic:"E",Mana:"E",Knowledge:"E"}
    };
    const result=E.resolveWorldRaidBattle(state,{
      operation:{id:"lair-defense-factor-test",mission:"dungeon_clear"},
      attackerParty:{id:country.partyIds[0],name:"Scout Party",countryId:country.id,leaderId:"scout-1"},
      attackerPartyId:country.partyIds[0],attackerCountryId:country.id,
      attackerLeaderId:"scout-1",attackerMembers,
      defenderParty:{id:"rival-dl",name:"Rival Demon Lord's Party",leaderId:"rival-dl"},
      defenderLeaderId:"rival-dl",defenderMembers:[defender],
      targetKind:"dungeon",
      targetSite:{id:"rival-dl-lair",tileId:"lair-tile",name:"Rival Lair",isDemonLordLair:true,
        ownerDemonLordId:"rival-dl",floorCount:4,estimatedFloorCount:4,trapCount:3,terrain:"plains"},
      attackerDungeonIntel,random:()=>0.5
    });
    return result.battleReport.powerBreakdown.defender;
  };
  const uninformed=makeBattle(null);
  const informed=makeBattle({thoroughCurrent:true,level:5,confidence:95,ageTurns:1,staleAfterTurns:24});
  assert.equal(uninformed.homeCourtMultiplier,1.25);
  assert.equal(informed.homeCourtMultiplier,1);
  assert.equal(uninformed.trapMultiplier,1.15);
  assert.equal(informed.trapMultiplier,1.15,"good intelligence does not remove real trap defense");
  assert.equal(uninformed.lairDefenseMultiplier,1.09);
  assert.equal(informed.lairDefenseMultiplier,1.09,"good intelligence does not remove floor-scaled lair defense");
});
