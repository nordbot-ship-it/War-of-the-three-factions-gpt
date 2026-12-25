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
