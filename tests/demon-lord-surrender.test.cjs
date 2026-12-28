const test = require("node:test");
const assert = require("node:assert/strict");
const War = require("../war-management.js");
const DemonLordSimulation = require("../demon-lord-simulation.js");

function surrenderFixture(race = "vampiric") {
  const victor = {
    id: "lord-victor", name: "Victor", status: "active", level: 10,
    countryId: "chaos", territoryIds: ["A", "B"], territoryCount: 2,
    territoryGroups: [{ id: "main", territoryIds: ["A", "B"], vassalIds: ["main-vassal"] }],
    vassals: [{
      id: "main-vassal", name: "Main Overseer", status: "loyal", hp: 100, maxHp: 100,
      level: 20, rank: "B", stationTerritoryId: "A", assignedTerritoryId: "A", territoryGroupId: "main"
    }],
    armies: { stacks: [] },
    ap: { maxPerTurn: 1200, surrenderBonus: 0, surrenderBonusOfferIds: [] },
    members: []
  };
  const formerVassal = {
    id: "former-vassal", name: "Former Vassal", race: "elf", status: "loyal",
    level: 16, rank: "B", xp: 1200, sp: 17,
    hp: 84, maxHp: 100, statRanks: { Magic: "B", Knowledge: "C" },
    statInvestment: { Magic: 4 }, equipment: { staff: { id: "staff-1" } },
    stationTerritoryId: "C", territoryGroupId: "main"
  };
  const surrendered = {
    id: "lord-surrendering", name: "Surrendering Lord", status: "active",
    isDemonLord: true, race: "Demon Lord", activeRace: race, assignedRace: race,
    level: 28, rank: "S", hp: 127, maxHp: 150, xp: 9000, totalXP: 12000, sp: 55,
    stats: { Magic: "A", Mana: "B", Body: "C", Power: "B", Knowledge: "C" },
    statInvestment: { Magic: 10, Power: 5 }, equipment: { weapon: { id: "sword-1" } },
    injuries: [{ id: "injury-1", part: "arm" }],
    territoryIds: ["C", "D"], territoryCount: 2, homeTerritoryId: "C", tileId: "C",
    territoryGroups: [{
      id: "main", territoryIds: ["C", "D"], vassalIds: ["former-vassal"],
      dungeonLayouts: { C: { rooms: [{ id: "room-c" }] }, D: { rooms: [{ id: "room-d" }] } }
    }],
    vassals: [formerVassal],
    armies: { stacks: [
      { id: "army-stack", unitKey: "orc", name: "Orc Stack", status: "active", count: 7,
        hp: 220, maxHp: 250, xp: 500, sp: 3, territoryId: "C", stackRootId: "army-stack" },
      { id: "former-vassal-proxy", vassalId: "former-vassal", isVassal: true,
        name: "Former Vassal", status: "active", count: 1, hp: 84, maxHp: 100,
        unitKey: "vassal:former-vassal", territoryId: "C", rank: "B", xp: 1200, sp: 17 }
    ]},
    members: []
  };
  return { victor, surrendered, formerVassal };
}

test("accepting surrender converts the Lord to an A-rank race Vassal and forces a divided group", () => {
  for (const [race, expected] of [["vampiric", "vampiric"], ["fairy", "fairy"], ["dragon", "dragon"]]) {
    const { victor, surrendered } = surrenderFixture(race);
    const result = War.resolveDemonLordSurrender({}, {
      surrenderingLord: surrendered, receivingDemonLord: victor,
      offerId: "offer-" + race, groupId: "surrender-" + surrendered.id, day: 12
    });

    const newVassal = victor.vassals.find(item => item.id === surrendered.id);
    assert.ok(newVassal, "the surrendered Demon Lord is registered as the recipient's Vassal");
    assert.equal(newVassal.race, expected);
    assert.equal(newVassal.rank, "A");
    assert.equal(newVassal.overallRank, "A");
    assert.equal(newVassal.isVassal, true);
    assert.equal(newVassal.isDemonLord, false);
    assert.equal(newVassal.level, 28);
    assert.equal(newVassal.xp, 9000);
    assert.equal(newVassal.sp, 55);
    assert.deepEqual(newVassal.equipment, { weapon: { id: "sword-1" } });

    assert.equal(result.group.id, "surrender-" + surrendered.id);
    assert.deepEqual(result.group.territoryIds, ["C", "D"]);
    assert.equal(result.group.overseerVassalId, surrendered.id);
    assert.equal(victor.territoryGroups.find(group => group.id === "main").territoryIds.includes("C"), false);
    assert.deepEqual(result.group.dungeonLayouts.C.rooms.map(room => room.id), ["room-c"]);
    assert.deepEqual(result.group.dungeonLayouts.D.rooms.map(room => room.id), ["room-d"]);
  }
});

test("surrender transfers ordinary troops and demotes former Vassals to ordinary units", () => {
  const { victor, surrendered } = surrenderFixture("fairy");
  const result = War.resolveDemonLordSurrender({}, {
    surrenderingLord: surrendered, receivingDemonLord: victor,
    offerId: "offer-demotion", day: 12
  });

  const army = victor.armies.stacks.find(unit => unit.id === "army-stack");
  const formerVassal = victor.armies.stacks.find(unit => unit.id === "former-vassal-proxy");
  assert.ok(army);
  assert.equal(army.count, 7);
  assert.equal(army.xp, 500);
  assert.equal(army.ownerDemonLordId, victor.id);
  assert.equal(army.territoryGroupId, result.group.id);

  assert.ok(formerVassal);
  assert.equal(formerVassal.isVassal, false);
  assert.equal(formerVassal.vassal, false);
  assert.equal(formerVassal.vassalId, undefined);
  assert.equal(formerVassal.ownerDemonLordId, victor.id);
  assert.equal(formerVassal.territoryGroupId, result.group.id);
  assert.equal(formerVassal.level, 16);
  assert.equal(formerVassal.xp, 1200);
  assert.equal(formerVassal.sp, 17);
  assert.equal(formerVassal.hp, 84);
  assert.equal(victor.vassals.some(item => item.id === "former-vassal"), false);
  assert.equal(result.inheritedUnits.filter(unit => unit.id === "former-vassal-proxy").length, 1);
  assert.equal(surrendered.status, "vassalized");
  assert.deepEqual(surrendered.territoryIds, []);
  assert.deepEqual(surrendered.vassals, []);
  assert.deepEqual(surrendered.armies.stacks, []);
});

test("accepted surrender grants exactly 100 permanent maximum AP once per offer", () => {
  const { victor, surrendered } = surrenderFixture("dragon");
  const first = War.resolveDemonLordSurrender({}, {
    surrenderingLord: surrendered, receivingDemonLord: victor,
    offerId: "offer-ap", day: 12
  });
  assert.equal(first.maximumAPBonus, 100);
  assert.equal(victor.surrenderAPBonus, 100);
  assert.equal(victor.ap.surrenderBonus, 100);
  assert.deepEqual(victor.surrenderAPBonusOfferIds, ["offer-ap"]);
  assert.throws(() => War.resolveDemonLordSurrender({}, {
    surrenderingLord: surrendered, receivingDemonLord: victor,
    offerId: "offer-ap", day: 13
  }), /already been settled/);
  assert.equal(victor.surrenderAPBonus, 100);
  assert.equal(DemonLordSimulation.getMaximumAP(3, 2, 2, victor.ap.surrenderBonus), 300);
});

test("surrender acceptance fails without a separate living Vassal in the main group and changes nothing", () => {
  const { victor, surrendered } = surrenderFixture("vampiric");
  victor.vassals[0].status = "dead";
  victor.vassals[0].hp = 0;
  const beforeVictor = JSON.parse(JSON.stringify(victor));
  const beforeSurrendered = JSON.parse(JSON.stringify(surrendered));
  assert.equal(War.canAcceptDemonLordSurrender(victor, surrendered), false);
  assert.throws(() => War.resolveDemonLordSurrender({}, {
    surrenderingLord: surrendered, receivingDemonLord: victor,
    offerId: "offer-no-overseer", day: 12
  }), /level 5|living Vassal/);
  assert.deepEqual(victor, beforeVictor);
  assert.deepEqual(surrendered, beforeSurrendered);
});


test("scheduler persists a surrender offer and player acceptance transfers the surrendered rival into the live Vassal roster", () => {
  const Scheduler = require("../world-raid-scheduler.js");
  const { victor, surrendered } = surrenderFixture("dragon");
  victor.id = "player";
  victor.name = "Player Demon Lord";
  victor.apMax = 1200;
  const engineState = {
    player: victor,
    vassals: victor.vassals,
    units: [],
    meta: { day: 12, turn: 34 },
    world: {}
  };
  const world = {
    owners: { C: "chaos", D: "chaos" },
    territoryDemonLordOwners: { C: surrendered.id, D: surrendered.id },
    expeditions: {
      version: 1,
      nextId: 1,
      parties: {},
      scheduler: {
        rivalDemonLords: [surrendered],
        pendingOperations: {},
        pendingConquestChoices: {}
      }
    }
  };

  const offer = Scheduler.offerDemonLordSurrender(world, engineState, surrendered.id, "player", {
    source: "combat", day: 12, warId: "war-test"
  });
  assert.equal(offer.status, "pending");
  assert.equal(offer.source, "combat");
  assert.equal(Scheduler.getPendingDemonLordSurrenders(world, 12).length, 1);

  const result = Scheduler.resolveDemonLordSurrenderOffer(world, engineState, offer.id, true, 12);
  assert.equal(result.accepted, true);
  assert.equal(result.offer.status, "accepted");
  assert.equal(result.settlement.maximumAPBonus, 100);
  assert.equal(engineState.player.surrenderAPBonus, 100);
  assert.equal(engineState.player.apMax, 1300);
  assert.ok(engineState.vassals.some(item => item.id === surrendered.id && item.rank === "A" && item.race === "dragon"));
  assert.equal(surrendered.status, "vassalized");
  assert.deepEqual(surrendered.territoryIds, []);
  assert.equal(Scheduler.getPendingDemonLordSurrenders(world, 12).length, 0);
  assert.throws(() => Scheduler.resolveDemonLordSurrenderOffer(world, engineState, offer.id, true, 12), /no longer pending/);
});

test("declining a diplomacy surrender offer executes the Lord through ordinary conquest settlement", () => {
  const Scheduler = require("../world-raid-scheduler.js");
  const { victor, surrendered } = surrenderFixture("vampiric");
  victor.id = "player";
  const engineState = { player: victor, vassals: victor.vassals, units: [], meta: { day: 12, turn: 34 }, world: {} };
  const world = {
    owners: { C: "chaos", D: "chaos" },
    territoryDemonLordOwners: { C: surrendered.id, D: surrendered.id },
    expeditions: {
      version: 1, nextId: 1, parties: {},
      scheduler: { rivalDemonLords: [surrendered], pendingOperations: {}, pendingConquestChoices: {} }
    }
  };
  const offer = Scheduler.offerDemonLordSurrender(world, engineState, surrendered.id, "player", {
    source: "diplomacy", day: 12
  });
  const result = Scheduler.resolveDemonLordSurrenderOffer(world, engineState, offer.id, false, 12);
  assert.equal(result.accepted, false);
  assert.equal(result.offer.status, "declined");
  assert.equal(surrendered.status, "dead");
  assert.deepEqual(surrendered.territoryIds, []);
  assert.equal(world.territoryDemonLordOwners.C, "player");
  assert.equal(victor.surrenderAPBonus, undefined);
});
