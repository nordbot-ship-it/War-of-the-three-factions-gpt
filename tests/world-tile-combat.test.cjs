const test = require("node:test");
const assert = require("node:assert/strict");
const WorldExpeditions = require("../world-expeditions.js");
const WorldTileCombat = require("../world-tile-combat.js");

const tiles = [
  { id: "A", neighbors: ["B"], terrain: "plains" },
  { id: "B", neighbors: ["A", "C"], terrain: "plains" },
  { id: "C", neighbors: ["B"], terrain: "plains" }
];

function relation(status) {
  return { "human-country::player": { status, updatedDay: 1 } };
}

function setup(status) {
  const world = {};
  WorldExpeditions.dispatchNPC(world, tiles, {
    day: 1,
    partyId: "human-party",
    countryId: "human-country",
    faction: "order",
    name: "ORDER Wayfarers",
    originTileId: "C",
    destinationTileId: "A",
    members: [
      { id: "human-1", name: "Human One", level: 8, overallRank: "C", classRank: "B", hp: 80, maxHp: 100, speed: 10 },
      { id: "human-2", name: "Human Two", level: 6, overallRank: "D", classRank: "C", hp: 70, maxHp: 100, speed: 10 }
    ],
    diplomacyRelations: relation(status)
  });
  WorldExpeditions.dispatchPlayer(world, tiles, {
    day: 1,
    countryId: "player",
    faction: "chaos",
    originTileId: "A",
    destinationTileId: "C",
    homeTileId: "A",
    members: [
      { id: "player", name: "Demon Lord", level: 10, overallRank: "A", hp: 100, maxHp: 100, speed: 10 },
      { id: "vassal-1", name: "Vassal One", level: 9, overallRank: "B", classRank: "A", hp: 90, maxHp: 100, speed: 10 },
      { id: "vassal-2", name: "Vassal Two", level: 7, overallRank: "C", classRank: "B", hp: 80, maxHp: 100, speed: 10 }
    ],
    diplomacyRelations: relation(status)
  });
  return world;
}

test("different faction alignments do not create hostility without an explicit world war", () => {
  const world = setup("peace");
  const result = WorldExpeditions.processDay(world, tiles, 2, {
    playerMembers: [{ id: "player", speed: 10 }],
    diplomacyRelations: relation("peace")
  });
  assert.equal(result.events.some(event => event.type === "encounter"), false);
  assert.equal(world.expeditions.encounters.length, 0);
});

test("an explicit bilateral war schedules a route-intersection encounter", () => {
  const world = setup("war");
  const result = WorldExpeditions.processDay(world, tiles, 2, {
    playerMembers: [{ id: "player", speed: 10 }],
    diplomacyRelations: relation("war")
  });
  const event = result.events.find(item => item.type === "encounter");
  assert.ok(event);
  assert.equal(event.result.tileId, "B");
  assert.equal(event.result.status, "pending");
  assert.equal(WorldExpeditions.getPlayerExpedition(world, 2).status, "encounter");
});

test("world tile battle resolution is deterministic, records casualties, and can only be applied once", () => {
  const world = setup("war");
  const daily = WorldExpeditions.processDay(world, tiles, 2, {
    playerMembers: [{ id: "player", speed: 10 }],
    diplomacyRelations: relation("war")
  });
  const encounter = daily.events.find(item => item.type === "encounter").result;
  const first = WorldTileCombat.resolveEncounter(world, encounter.id, { day: 2 });
  const second = WorldTileCombat.resolveEncounter(world, encounter.id, { day: 2 });
  assert.deepEqual(second, first);
  assert.equal(first.sides.length, 2);
  assert.ok(first.winnerExpeditionId);
  assert.ok(first.sides.every(side => side.casualties >= 0 && side.survivors >= 0));
  assert.ok(first.sides.some(side => side.casualties > 0));
  assert.ok(first.sides.every(side => side.memberUpdates.length > 0));

  const completed = WorldExpeditions.completeEncounter(world, encounter.id, first.completionOptions);
  assert.equal(completed.status, "resolved");
  assert.equal(world.expeditions.battles.length, 1);
  assert.equal(world.expeditions.parties[first.winnerExpeditionId].missionStatus, "victorious");
  const loser = first.sides.find(side => side.expeditionId !== first.winnerExpeditionId);
  assert.equal(world.expeditions.parties[loser.expeditionId].missionStatus, loser.survivors > 0 ? "retreated" : "wiped");
  assert.equal(WorldTileCombat.resolveEncounter(world, encounter.id, { day: 2 }).id, first.id);
});
