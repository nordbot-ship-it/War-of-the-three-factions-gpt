const test = require("node:test");
const assert = require("node:assert/strict");
const WorldExpeditions = require("../world-expeditions.js");

function tile(id, neighbors, terrain = "plains") {
  return { id, neighbors, terrain };
}

const territories = [
  tile("A", ["B", "C"]),
  tile("B", ["A", "D"], "mountains"),
  tile("C", ["A", "D"]),
  tile("D", ["B", "C", "E"]),
  tile("E", ["D", "F"]),
  tile("F", ["E"])
];

test("weighted route prefers the lower-cost terrain path", () => {
  const route = WorldExpeditions.findRoute(territories, {}, "A", "D");
  assert.deepEqual(route.path, ["A", "C", "D"]);
  assert.equal(route.cost, 2);
});

test("NPC expeditions stay at origin until their scheduled arrival", () => {
  const world = {};
  const expedition = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "adventurers-1", name: "Wayfarers",
    originTileId: "A", destinationTileId: "F", members: [{ speed: 10 }]
  });

  assert.equal(WorldExpeditions.getVisibleMarkers(world, 1).find(x => x.id === expedition.id).tileId, "A");
  for (let day = 2; day < expedition.arrivalDay; day++) {
    WorldExpeditions.processDay(world, territories, day, {});
    assert.equal(world.expeditions.parties[expedition.id].currentTileId, "A");
    assert.equal(WorldExpeditions.getVisibleMarkers(world, day).find(x => x.id === expedition.id).tileId, "A");
  }
  WorldExpeditions.processDay(world, territories, expedition.arrivalDay, {});
  const arrived = world.expeditions.parties[expedition.id];
  assert.equal(arrived.status, "arrived");
  assert.equal(arrived.currentTileId, "F");
  assert.equal(arrived.orderLockUntilDay, arrived.arrivedDay + arrived.cooldownDays);
});

test("NPC arrival cooldown lasts a deterministic three to seven full days", () => {
  const world = {};
  const expedition = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "adventurers-2", originTileId: "A",
    destinationTileId: "C", members: [{ speed: 10 }]
  });
  WorldExpeditions.processDay(world, territories, expedition.arrivalDay, {});
  const arrived = world.expeditions.parties[expedition.id];
  assert.ok(arrived.cooldownDays >= 3 && arrived.cooldownDays <= 7);
  assert.equal(WorldExpeditions.canReceiveNewDestination(arrived, arrived.arrivedDay + arrived.cooldownDays), false);
  assert.equal(WorldExpeditions.canReceiveNewDestination(arrived, arrived.arrivedDay + arrived.cooldownDays + 1), true);
  assert.throws(() => WorldExpeditions.dispatchNPC(world, territories, {
    day: arrived.orderLockUntilDay, partyId: "adventurers-2",
    originTileId: "C", destinationTileId: "D", members: [{ speed: 10 }]
  }), /recovering/);
  const next = WorldExpeditions.dispatchNPC(world, territories, {
    day: arrived.orderLockUntilDay + 1, partyId: "adventurers-2",
    originTileId: "C", destinationTileId: "D", members: [{ speed: 10 }]
  });
  assert.equal(next.originTileId, "C");
});

test("player movement advances by completed legs and redirects from the actual tile", () => {
  const world = {};
  WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "F",
    homeTileId: "A", members: [{ speed: 10 }]
  });

  const firstDay = WorldExpeditions.processDay(world, territories, 2, { playerMembers: [{ speed: 10 }] });
  assert.equal(firstDay.playerMovement[0].currentTileId, "C");
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 2).currentTileId, "C");

  WorldExpeditions.processDay(world, territories, 3, { playerMembers: [{ speed: 10 }] });
  const current = WorldExpeditions.getPlayerExpedition(world, 3).currentTileId;
  assert.equal(current, "D");

  const redirected = WorldExpeditions.redirectPlayer(world, territories, "A", 3, [{ speed: 10 }]);
  assert.equal(redirected.currentTileId, "D");
  assert.deepEqual(redirected.route, ["D", "C", "A"]);

  const returnDayOne = WorldExpeditions.processDay(world, territories, 4, { playerMembers: [{ speed: 10 }] });
  assert.equal(returnDayOne.playerMovement[0].currentTileId, "C");
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 4).currentTileId, "C");
  WorldExpeditions.processDay(world, territories, 5, { playerMembers: [{ speed: 10 }] });
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 5).currentTileId, "A");
});

test("a scheduled hostile route intersection creates an encounter", () => {
  const world = {};
  WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "rival-party", name: "Rival Adventurers",
    originTileId: "A", destinationTileId: "D",
    members: [{ speed: 10 }], faction: "order"
  });
  WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ speed: 10 }],
    hostileToFactionIds: ["order"]
  });
  const result = WorldExpeditions.processDay(world, territories, 2, { playerMembers: [{ speed: 10 }] });
  assert.ok(result.events.some(item => item.type === "encounter"));
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 2).status, "encounter");
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 2).currentTileId, "C");
});

test("crossing routes do not create encounters without explicit hostility", () => {
  const world = { unrelatedField: { preserved: true } };
  WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "friendly-party", originTileId: "A",
    destinationTileId: "D", members: [{ speed: 10 }], faction: "order"
  });
  WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ speed: 10 }]
  });
  const result = WorldExpeditions.processDay(world, territories, 2, { playerMembers: [{ speed: 10 }] });
  assert.equal(result.events.some(item => item.type === "encounter"), false);
  assert.equal(world.expeditions.encounters.length, 0);
  assert.equal(world.unrelatedField.preserved, true);
});

test("ensure adds expedition state without replacing existing world-save data", () => {
  const world = {
    mapId: "existing-map",
    owners: { A: "you" },
    countries: { marker: "keep" },
    unrelatedSaveData: { counter: 42 }
  };
  WorldExpeditions.ensure(world, 17);
  assert.equal(world.mapId, "existing-map");
  assert.deepEqual(world.owners, { A: "you" });
  assert.deepEqual(world.countries, { marker: "keep" });
  assert.deepEqual(world.unrelatedSaveData, { counter: 42 });
  assert.equal(world.expeditions.lastProcessedDay, 17);
});


test("wounds and low health reduce a group's daily March Points", () => {
  const healthy = WorldExpeditions.calculateMarchPoints([{ speed: 20, hp: 100, maxHp: 100 }]);
  const wounded = WorldExpeditions.calculateMarchPoints([{
    speed: 20, hp: 35, maxHp: 100, wounds: [{ size: "large", bandaged: false, healedPct: 0 }]
  }]);
  assert.equal(healthy, 2);
  assert.ok(wounded < healthy);
});

test("active journey events and partial player movement survive save serialization", () => {
  const world = {};
  const npc = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "saved-party", originTileId: "A",
    destinationTileId: "F", members: [{ speed: 10 }]
  });
  const player = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "F",
    homeTileId: "A", members: [{ speed: 5 }]
  });
  WorldExpeditions.processDay(world, territories, 2, { playerMembers: [{ speed: 5 }] });
  const loadedWorld = JSON.parse(JSON.stringify(world));
  WorldExpeditions.ensure(loadedWorld, 2);
  const loadedPlayer = WorldExpeditions.getPlayerExpedition(loadedWorld, 2);
  assert.equal(loadedWorld.expeditions.parties[npc.id].status, "in_transit");
  assert.equal(WorldExpeditions.getVisibleMarkers(loadedWorld, 2).find(x => x.id === npc.id).tileId, "A");
  assert.equal(loadedPlayer.currentTileId, "A");
  assert.ok(loadedPlayer.edgeProgress > 0);
  WorldExpeditions.processDay(loadedWorld, territories, 3, { playerMembers: [{ speed: 5 }] });
  assert.equal(WorldExpeditions.getPlayerExpedition(loadedWorld, 3).currentTileId, "C");
});


test("same-day arrival and departure on a shared territory are predicted as an encounter", () => {
  const world = {};
  const incoming = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "incoming", originTileId: "A", destinationTileId: "C",
    members: [{ speed: 10 }], hostilePartyIds: ["departing"]
  });
  const departing = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "departing", originTileId: "C", destinationTileId: "D",
    members: [{ speed: 10 }]
  });
  const result = WorldExpeditions.processDay(world, territories, 2, {});
  assert.ok(result.events.some(item => item.type === "encounter"));
  assert.equal(world.expeditions.parties[incoming.id].status, "encounter");
  assert.equal(world.expeditions.parties[departing.id].status, "encounter");
});


test("a party's previous arrival marker is archived when it receives a new order", () => {
  const world = {};
  const first = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, partyId: "repeat-party", originTileId: "A",
    destinationTileId: "C", members: [{ speed: 10 }]
  });
  WorldExpeditions.processDay(world, territories, first.arrivalDay, {});
  const arrivedDay = world.expeditions.parties[first.id].arrivedDay;
  const second = WorldExpeditions.dispatchNPC(world, territories, {
    day: arrivedDay + world.expeditions.parties[first.id].cooldownDays + 1,
    partyId: "repeat-party", originTileId: "C",
    destinationTileId: "D", members: [{ speed: 10 }]
  });
  assert.equal(world.expeditions.parties[first.id].status, "archived");
  const markers = WorldExpeditions.getVisibleMarkers(world, second.departureDay);
  assert.equal(markers.some(marker => marker.id === first.id), false);
  assert.equal(markers.some(marker => marker.id === second.id), true);
});


test("player dispatch persists only the selected member identities", () => {
  const world = {};
  const expedition = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1,
    originTileId: "A",
    destinationTileId: "D",
    homeTileId: "A",
    members: [
      { id: "player", name: "Demon Lord", speed: 10 },
      { id: "unit-2", name: "Selected Slime Stack", speed: 5, count: 9 }
    ]
  });
  assert.deepEqual(expedition.memberIds, ["player", "unit-2"]);
  assert.deepEqual(expedition.memberSnapshot.map(member => member.id), ["player", "unit-2"]);
});

test("legacy player expedition already stationed at home is treated as returned", () => {
  const world = {};
  const expedition = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "C",
    homeTileId: "A", members: [{ id: "legacy-returned-vassal", speed: 10 }]
  });
  const record = world.expeditions.parties[expedition.id];
  record.status = "arrived";
  record.currentTileId = "A";
  record.missionStatus = "arrived";
  record.arrivedDay = 1;
  record.arrivalDay = 1;
  delete record.returnedDay;
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", 1), 0);
  assert.equal(record.missionStatus, "returned");
  assert.equal(record.returnedDay, 1);
});

test("one Demon Lord may deploy three independent player parties but not a fourth", () => {
  const world = {};
  const parties = ["raid-a", "raid-b", "raid-c"].map((raidPartyId, index) =>
    WorldExpeditions.dispatchPlayer(world, territories, {
      day: 1,
      raidPartyId,
      originTileId: "A",
      destinationTileId: index === 0 ? "D" : index === 1 ? "E" : "F",
      homeTileId: "A",
      members: [{ id: raidPartyId + "-vassal", speed: 10 }]
    })
  );
  assert.equal(WorldExpeditions.MAX_DEMON_LORD_PARTIES, 3);
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", 1), 3);
  assert.deepEqual(
    WorldExpeditions.getPlayerExpeditions(world, 1).map(expedition => expedition.raidPartyId).sort(),
    ["raid-a", "raid-b", "raid-c"]
  );
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 1, "raid-b").id, parties[1].id);
  assert.throws(() => WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "raid-d", originTileId: "A", destinationTileId: "F",
    homeTileId: "A", members: [{ id: "raid-d-vassal", speed: 10 }]
  }), /three parties deployed/i);
});

test("the same player character or Vassal cannot be deployed in two parties", () => {
  const world = {};
  WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "overlap-a", originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ id: "shared-vassal", speed: 10 }]
  });
  assert.throws(() => WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "overlap-b", originTileId: "A", destinationTileId: "F",
    homeTileId: "A", members: [{ id: "shared-vassal", speed: 10 }]
  }), /same member in more than one party/i);
});

test("NPC Demon Lord parties have the same three-slot cap and cannot share members", () => {
  const world = {};
  for (let slot = 1; slot <= 3; slot++) {
    WorldExpeditions.dispatchNPC(world, territories, {
      day: 1, kind: "rival_demon_lord", demonLordId: "rival-cap",
      partyId: "rival-cap::raid-party-" + slot, raidPartySlot: slot,
      originTileId: "A", destinationTileId: ["B", "C", "D"][slot - 1],
      members: [{ id: "rival-vassal-" + slot, speed: 10 }]
    });
  }
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "rival-cap", 1), 3);
  assert.throws(() => WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "rival-cap",
    partyId: "rival-cap::raid-party-4", raidPartySlot: 4,
    originTileId: "A", destinationTileId: "F",
    members: [{ id: "rival-vassal-4", speed: 10 }]
  }), /three parties deployed/i);
  assert.throws(() => WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "rival-cap",
    partyId: "rival-cap::raid-party-5", raidPartySlot: 5,
    originTileId: "A", destinationTileId: "F",
    members: [{ id: "rival-vassal-1", speed: 10 }]
  }), /three parties deployed/i);
});

test("NPC Demon Lord parties reject the same Vassal in more than one deployed group", () => {
  const world = {};
  WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "rival-overlap",
    partyId: "rival-overlap::raid-party-1", raidPartySlot: 1,
    originTileId: "A", destinationTileId: "B",
    members: [{ id: "shared-rival-vassal", speed: 10 }]
  });
  assert.throws(() => WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "rival-overlap",
    partyId: "rival-overlap::raid-party-2", raidPartySlot: 2,
    originTileId: "A", destinationTileId: "C",
    members: [{ id: "shared-rival-vassal", speed: 10 }]
  }), /same member in more than one party/i);
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "rival-overlap", 1), 1);
});

test("a rival reuses an arrived slot after cooldown without increasing its deployment count", () => {
  const world = {};
  const first = WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "rival-reuse",
    partyId: "rival-reuse::raid-party-1", raidPartySlot: 1,
    originTileId: "A", destinationTileId: "C",
    members: [{ id: "first-vassal", speed: 10 }]
  });
  WorldExpeditions.processDay(world, territories, first.arrivalDay, {});
  const arrived = world.expeditions.parties[first.id];
  const nextDay = arrived.orderLockUntilDay + 1;
  const second = WorldExpeditions.dispatchNPC(world, territories, {
    day: nextDay, kind: "rival_demon_lord", demonLordId: "rival-reuse",
    partyId: "rival-reuse::raid-party-1", raidPartySlot: 1,
    originTileId: "C", destinationTileId: "D",
    members: [{ id: "replacement-vassal", speed: 10 }]
  });
  assert.equal(world.expeditions.parties[first.id].status, "archived");
  assert.deepEqual(second.memberIds, ["replacement-vassal"]);
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "rival-reuse", nextDay), 1);
});

test("a legacy player expedition is reused as the selected party instead of duplicated", () => {
  const world = {};
  const legacy = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ id: "legacy-vassal", speed: 10 }]
  });
  delete world.expeditions.parties[legacy.id].raidPartyId;
  world.raidPartyId = "custom-selected-party";
  const selected = WorldExpeditions.getPlayerExpedition(world, 1, "custom-selected-party");
  assert.equal(selected.id, legacy.id);
  assert.throws(() => WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "custom-selected-party", originTileId: "A", destinationTileId: "F",
    homeTileId: "A", members: [{ id: "new-vassal", speed: 10 }]
  }), /already travelling or engaged/i);
  assert.equal(WorldExpeditions.getPlayerExpeditions(world, 1).length, 1);
});

test("each player party moves using its own expedition member roster", () => {
  const world = {};
  const expeditions = ["march-a", "march-b", "march-c"].map(raidPartyId =>
    WorldExpeditions.dispatchPlayer(world, territories, {
      day: 1, raidPartyId, originTileId: "A", destinationTileId: "F",
      homeTileId: "A", members: [{ id: raidPartyId + "-member", speed: 10 }]
    })
  );
  const seen = [];
  const result = WorldExpeditions.processDay(world, territories, 2, {
    getPlayerMembers: (day, expedition) => {
      seen.push(expedition.raidPartyId);
      return [{ id: expedition.memberIds[0], speed: expedition.raidPartyId === "march-a" ? 10 : 5 }];
    }
  });
  assert.equal(result.playerMovement.length, 3);
  assert.deepEqual(seen.sort(), ["march-a", "march-b", "march-c"]);
  for (const expedition of expeditions) {
    assert.equal(world.expeditions.parties[expedition.id].status, "in_transit");
  }
});

test("recalling a player party home frees exactly one deployment slot", () => {
  const world = {};
  const first = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "returning-party", originTileId: "A",
    destinationTileId: "C", homeTileId: "A", members: [{ id: "returning-vassal", speed: 10 }]
  });
  for (const id of ["other-a", "other-b"]) {
    WorldExpeditions.dispatchPlayer(world, territories, {
      day: 1, raidPartyId: id, originTileId: "A", destinationTileId: "F",
      homeTileId: "A", members: [{ id: id + "-vassal", speed: 10 }]
    });
  }
  WorldExpeditions.processDay(world, territories, first.arrivalDay, {
    getPlayerMembers: (day, expedition) => [{ id: expedition.memberIds[0], speed: 10 }]
  });
  const arrived = WorldExpeditions.getPlayerExpedition(world, first.arrivalDay, "returning-party");
  assert.equal(arrived.status, "arrived");
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", first.arrivalDay), 3);

  const returning = WorldExpeditions.recallPlayer(
    world, territories, first.arrivalDay, [{ id: "returning-vassal", speed: 10 }], "returning-party"
  );
  assert.equal(returning.missionStatus, "returning");
  const returnedDay = first.arrivalDay + 1;
  WorldExpeditions.processDay(world, territories, returnedDay, {
    getPlayerMembers: (day, expedition) => [{ id: expedition.memberIds[0], speed: 10 }]
  });
  const returned = WorldExpeditions.getPlayerExpedition(world, returnedDay, "returning-party");
  assert.equal(returned.missionStatus, "returned");
  assert.equal(returned.currentTileId, "A");
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", returnedDay), 2);

  const fourth = WorldExpeditions.dispatchPlayer(world, territories, {
    day: returnedDay, raidPartyId: "fourth-party", originTileId: "A",
    destinationTileId: "D", homeTileId: "A", members: [{ id: "fourth-vassal", speed: 10 }]
  });
  assert.ok(fourth.id);
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", returnedDay), 3);
});

test("redirecting a stationed player party home also releases its deployment slot", () => {
  const world = {};
  const expedition = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "direct-return", originTileId: "A", destinationTileId: "C",
    homeTileId: "A", members: [{ id: "direct-return-vassal", speed: 10 }]
  });
  WorldExpeditions.processDay(world, territories, expedition.arrivalDay, {
    getPlayerMembers: (day, record) => [{ id: record.memberIds[0], speed: 10 }]
  });
  const arrivalDay = expedition.arrivalDay;
  const redirected = WorldExpeditions.redirectPlayer(
    world, territories, "A", arrivalDay, [{ id: "direct-return-vassal", speed: 10 }], "direct-return"
  );
  assert.equal(redirected.missionStatus, "returning");
  const returnedDay = arrivalDay + 1;
  WorldExpeditions.processDay(world, territories, returnedDay, {
    getPlayerMembers: (day, record) => [{ id: record.memberIds[0], speed: 10 }]
  });
  const returned = WorldExpeditions.getPlayerExpedition(world, returnedDay, "direct-return");
  assert.equal(returned.missionStatus, "returned");
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", returnedDay), 0);
});

test("a legacy player expedition without a raid-party key remains the default active expedition", () => {
  const world = {};
  const legacy = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ id: "legacy-player", speed: 10 }]
  });
  delete world.expeditions.parties[legacy.id].raidPartyId;
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 1).id, legacy.id);
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "player", 1), 1);
});

test("player dispatch rejects an empty selection instead of sending automatically", () => {
  const world = {};
  assert.throws(() => WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, originTileId: "A", destinationTileId: "D", members: []
  }), /Select at least one member/);
});

test("player redirects retain the selected party roster", () => {
  const world = {};
  const initial = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1,
    originTileId: "A",
    destinationTileId: "F",
    members: [{ id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }]
  });
  const redirected = WorldExpeditions.redirectPlayer(world, territories, "D", 2, [
    { id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }
  ]);
  assert.deepEqual(redirected.memberIds, initial.memberIds);
});


test("a newly dispatched player expedition can join a divine war and is registered on its side", () => {
  const WarManagement = require("../war-management.js");
  const world = {};
  const war = WarManagement.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-a", level: 10 },
    targetType: "demon_lord", target: { id: "dl-b" }
  });
  const expedition = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "player-party", originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }],
    warId: war.id, warSide: "attacker"
  });
  assert.equal(expedition.warId, war.id);
  assert.equal(expedition.warSide, "attacker");
  assert.equal(WarManagement.countDeployedWarParties(world, war.id, "attacker", 3), 1);
  assert.deepEqual(WarManagement.getWar(world, war.id, 3).partyIdsBySide.attacker, [expedition.id]);
});

test("redirecting a deployed player party joins and leaves a divine-war deployment slot", () => {
  const WarManagement = require("../war-management.js");
  const world = {};
  const war = WarManagement.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-a", level: 10 },
    targetType: "demon_lord", target: { id: "dl-b" }
  });
  const initial = WorldExpeditions.dispatchPlayer(world, territories, {
    day: 1, raidPartyId: "player-party", originTileId: "A", destinationTileId: "D",
    homeTileId: "A", members: [{ id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }]
  });
  const joined = WorldExpeditions.redirectPlayer(world, territories, "C", 1,
    [{ id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }],
    "player-party", { warId: war.id, warSide: "attacker" });
  assert.equal(joined.id, initial.id);
  assert.equal(joined.warId, war.id);
  assert.equal(joined.warSide, "attacker");
  assert.deepEqual(WarManagement.getWar(world, war.id, 3).partyIdsBySide.attacker, [initial.id]);
  assert.equal(WarManagement.countDeployedWarParties(world, war.id, "attacker", 3), 1);

  const left = WorldExpeditions.redirectPlayer(world, territories, "D", 1,
    [{ id: "player", speed: 10 }, { id: "vassal-1", speed: 5 }],
    "player-party", null);
  assert.equal(left.warId, null);
  assert.equal(left.warSide, null);
  assert.deepEqual(WarManagement.getWar(world, war.id, 3).partyIdsBySide.attacker, []);
  assert.equal(WarManagement.countDeployedWarParties(world, war.id, "attacker", 3), 0);
});

test("war sides deploy ten outgoing parties with uncapped party rosters without changing ordinary limits", () => {
  const WarManagement = require("../war-management.js");
  const world = {};
  const war = WarManagement.declareDemonLordWar(world, {
    turn: 1, declaringLord: { id: "dl-a", level: 10 },
    targetType: "demon_lord", target: { id: "dl-b" }
  });
  for (let partyIndex = 0; partyIndex < 10; partyIndex++) {
    const members = Array.from({ length: 150 }, (_, memberIndex) => ({
      id: "war-" + partyIndex + "-" + memberIndex, speed: 10
    }));
    const expedition = WorldExpeditions.dispatchNPC(world, territories, {
      day: 1, kind: "rival_demon_lord", demonLordId: "dl-a",
      partyId: "war-party-" + partyIndex, warId: war.id, warSide: "attacker",
      originTileId: "A", destinationTileId: "C", members
    });
    assert.equal(expedition.memberIds.length, 150);
    assert.equal(expedition.warId, war.id);
    assert.equal(expedition.warSide, "attacker");
  }
  assert.equal(WarManagement.countDeployedWarParties(world, war.id, "attacker", 3), 10);
  assert.throws(() => WorldExpeditions.dispatchNPC(world, territories, {
    day: 1, kind: "rival_demon_lord", demonLordId: "dl-a",
    partyId: "war-party-overflow", warId: war.id, warSide: "attacker",
    originTileId: "A", destinationTileId: "C", members: [{ id: "extra", speed: 10 }]
  }), /ten outgoing parties/);
  // War parties do not consume the ordinary three-party deployment quota.
  for (let partyIndex = 0; partyIndex < 3; partyIndex++) {
    WorldExpeditions.dispatchNPC(world, territories, {
      day: 1, kind: "rival_demon_lord", demonLordId: "dl-a",
      partyId: "ordinary-party-" + partyIndex,
      originTileId: "A", destinationTileId: "C", members: [{ id: "ordinary-" + partyIndex, speed: 10 }]
    });
  }
  assert.equal(WorldExpeditions.countDeployedExpeditions(world, "dl-a", 1), 13);
});

test("ORDER NPC expeditions cannot enter Demon Lord-owned territory before Day 31",()=>{
 const world={
  owners:{},tileSets:{},
  expeditions:{scheduler:{dungeonSites:[{
   id:"demon-lord-home",tileId:"D",isDemonLordLair:true,ownerDemonLordId:"rival-lord"
  }]}}
 };
 assert.throws(()=>WorldExpeditions.dispatchNPC(world,territories,{
  day:30,kind:"adventurer",partyId:"order-party",countryId:"order-country",faction:"ORDER",
  originTileId:"A",destinationTileId:"D",members:[{id:"order-hero",speed:10}]
 }),/ORDER travel cannot enter Demon Lord-owned territory before day 31/);
 const permitted=WorldExpeditions.dispatchNPC(world,territories,{
  day:31,kind:"adventurer",partyId:"order-party",countryId:"order-country",faction:"ORDER",
  originTileId:"A",destinationTileId:"D",members:[{id:"order-hero",speed:10}]
 });
 assert.equal(permitted.destinationTileId,"D");
 assert.equal(permitted.departureDay,31);
});
