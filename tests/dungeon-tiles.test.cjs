const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../terrain_data.js");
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

test("every playable terrain selects only its approved atlas choices from the world seed", () => {
  const expected = {
    plains: ["forest", "castle", "town", "factory", "riverland"],
    forest: ["forest", "castle", "town", "factory"],
    desert: ["castle", "factory", "town", "desert"],
    mountains: ["cave", "estate", "castle", "mountain"],
    // Hills has no dedicated atlas asset in this repository yet.
    hills: ["cave", "estate", "castle"],
    volcano: ["volcano", "estate"],
    arcane_rift: ["snow", "arcane_rift", "castle"],
    tundra: ["snow"],
    mesa: ["mesa", "castle"],
    lakeland: ["lakeland", "town"],
    riverland: ["riverland", "castle", "town"],
    coastland: ["coastline", "town"]
  };
  const state = newState("plains");

  for (const [terrain, choices] of Object.entries(expected)) {
    state.player.territory.terrain = terrain;
    for (let seed = 0; seed < choices.length; seed++) {
      state.meta.seed = seed;
      const selected = E.catalogs.getDungeonTileset(state);
      assert.equal(selected, choices[seed], terrain + " seed " + seed);
      const asset = path.join(__dirname, "..", "assets", "dungeon", selected + "_all_tiles.webp");
      assert.ok(fs.existsSync(asset), terrain + " selected missing atlas asset: " + asset);
    }
  }

  state.player.territory.terrain = "plains";
  state.meta.seed = 4;
  assert.equal(E.catalogs.getDungeonTileset(state), "riverland", "Riverland is an additional Plains-only choice");

  state.player.territory.terrain = "forest";
  state.meta.seed = 4;
  assert.equal(E.catalogs.getDungeonTileset(state), "forest", "Forest must not inherit Plains' Riverland choice");

  state.player.territory.terrain = "desert";
  state.meta.seed = 3;
  assert.equal(E.catalogs.getDungeonTileset(state), "desert", "Desert atlas must replace Mines");
  assert.notEqual(E.catalogs.getDungeonTileset({ ...state, player: { ...state.player, territory: { terrain: "desert" } }, meta: { seed: 2 } }), "cave");

  state.player.territory.terrain = "arcane_rift";
  state.meta.seed = 1;
  assert.equal(E.catalogs.getDungeonTileset(state), "arcane_rift", "Arcane Rift atlas must replace Village and Mines");

  state.player.territory.terrain = "volcano";
  state.meta.seed = 1;
  assert.equal(E.catalogs.getDungeonTileset(state), "estate", "Volcano must also allow Vampire Estate");

  state.player.territory.terrain = "ocean";
  assert.equal(E.catalogs.getDungeonTileset(state), null, "Ocean must not receive a dungeon atlas");
  assert.equal(Object.values(window.TERRAIN_DATA.codes).includes("ocean"), false, "Ocean must not be encoded as a playable world-territory terrain");

  state.player.territory.terrain = "unrecognized";
  assert.equal(E.catalogs.getDungeonTileset(state), null, "unknown terrain must not silently use an unrelated atlas");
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
