const test = require("node:test");
const assert = require("node:assert/strict");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

const SUPPORTED_ROOM_KEYS = [
  "armory",
  "barracks",
  "breeding_chamber",
  "chamber",
  "chest",
  "corridor_horizontal",
  "corridor_vertical",
  "monster_den",
  "prison_cell",
  "safe_room",
  "trap_corridor_horizontal",
  "trap_corridor_vertical",
  "throne_room",
  "vault",
  "wall"
];

const NEW_ONE_AP_DP_ROOMS = [
  "breeding_chamber",
  "vault",
  "barracks",
  "armory",
  "prison_cell",
  "monster_den"
];

function newState(terrain = "plains") {
  return E.createInitialState({
    id: "tile-art-test",
    country: "Tile Art Test",
    lat: 0,
    lng: 0,
    terrain
  });
}

function assertVariant(value, context) {
  assert.ok(Number.isInteger(value), context + " must be an integer");
  assert.ok(value >= 0 && value <= 7, context + " must be in the eight-variant range");
}

test("the room catalog contains only the supported dungeon room and tile templates", () => {
  assert.deepEqual(Object.keys(E.catalogs.rooms).sort(), [...SUPPORTED_ROOM_KEYS].sort());

  for (const removed of [
    "trap_room",
    "guard_room",
    "secret_loot",
    "mud",
    "swamp",
    "water",
    "deep_water",
    "rubble",
    "rough_terrain",
    "forest",
    "sand"
  ]) {
    assert.equal(Object.hasOwn(E.catalogs.rooms, removed), false, removed + " must not be placeable");
  }
});

test("the six requested room types each cost exactly one AP and one DP", () => {
  for (const key of NEW_ONE_AP_DP_ROOMS) {
    const room = E.catalogs.rooms[key];
    assert.ok(room, key + " must exist");
    assert.equal(room.ap, 1, key + " AP cost");
    assert.equal(room.dp, 1, key + " DP cost");
  }
  assert.equal(E.catalogs.rooms.prison_cell.prisonerCapacity, 8);
});

test("territory terrain and the world seed select a supported atlas theme automatically", () => {
  const state = newState("plains");
  state.meta.seed = 0;
  assert.equal(state.player.territory.terrain, "plains");
  assert.equal(E.catalogs.getDungeonTileset(state), "forest");

  state.player.territory.terrain = "desert";
  assert.equal(E.catalogs.getDungeonTileset(state), "castle");

  state.player.territory.terrain = "mountains";
  assert.equal(E.catalogs.getDungeonTileset(state), "cave");

  state.player.territory.terrain = "volcano";
  assert.equal(E.catalogs.getDungeonTileset(state), "volcano");

  state.player.territory.terrain = "arcane_rift";
  assert.equal(E.catalogs.getDungeonTileset(state), "snow");

  state.player.territory.terrain = "tundra";
  assert.equal(E.catalogs.getDungeonTileset(state), null, "unmapped terrain must not silently use an unrelated atlas");
});

test("new floor cells and the starting throne tile receive persistent eight-way art variants", () => {
  const state = newState();
  const floor = state.dungeon.floors[0];
  assert.equal(floor.cells.length, 100);
  for (const cell of floor.cells) assertVariant(cell.artVariant, "initial floor cell artVariant");

  const throne = state.dungeon.rooms.find(room => room.template === "throne_room");
  assert.ok(throne);
  assertVariant(throne.artVariant, "starting throne artVariant");

  state.player.level = 2;
  state.player.ap = 1000;
  const addedFloor = E.addFloor(state, "Upper Floor");
  assert.equal(addedFloor.cells.length, 100);
  for (const cell of addedFloor.cells) assertVariant(cell.artVariant, "new floor cell artVariant");
  assert.equal(addedFloor.cells.find(cell => cell.x === 0 && cell.y === 0).type, "entrance");
  assert.equal(addedFloor.cells.find(cell => cell.x === 9 && cell.y === 9).type, "core");
});

test("new room placement, room movement, and marker movement assign valid variants", () => {
  const state = newState();
  const positions = [
    { x: 1, y: 1 },
    { x: 2, y: 1 },
    { x: 3, y: 1 },
    { x: 4, y: 1 },
    { x: 5, y: 1 },
    { x: 6, y: 1 }
  ];
  const placed = NEW_ONE_AP_DP_ROOMS.map((key, index) => {
    const position = positions[index];
    const room = E.placeRoom(state, "floor-1", key, position.x, position.y);
    assertVariant(room.artVariant, key + " placement artVariant");
    return room;
  });

  assert.equal(state.player.ap, 94);
  assert.equal(state.player.dpUsed, 6);

  const moved = E.moveDungeonRoom(state, placed[0].id, 2, 2, "floor-1");
  assertVariant(moved.artVariant, "moved room artVariant");

  E.moveDungeonMarker(state, "entrance", 0, 1, "floor-1");
  const entranceCell = state.dungeon.floors[0].cells.find(cell => cell.x === 0 && cell.y === 1);
  assert.equal(entranceCell.type, "entrance");
  assertVariant(entranceCell.artVariant, "moved entrance artVariant");
});

test("legacy saves without art-variant fields still load without a save migration", () => {
  const state = newState();
  state.dungeon.floors[0].cells.forEach(cell => { delete cell.artVariant; });
  state.dungeon.rooms.forEach(room => { delete room.artVariant; });
  delete state.player.territory.terrain;

  const loaded = E.load(state);
  assert.equal(loaded.dungeon.floors[0].cells[0].artVariant, undefined);
  assert.equal(loaded.dungeon.rooms[0].artVariant, undefined);
  assert.equal(E.catalogs.getDungeonTileset(loaded), null, "legacy saves with no territory terrain remain loadable");
});
