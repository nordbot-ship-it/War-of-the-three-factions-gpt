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
  assert.equal(E.catalogs.rooms.monster_den.hostile, false, "Monster Den is housing, not a hostile kill room");
  assert.equal(E.catalogs.rooms.monster_den.housingCapacity, 20, "Monster Den provides 20 size-capacity");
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
  assert.equal(E.catalogs.getDungeonTileset(state), "forest", "unknown terrain must use the valid display fallback atlas");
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
  assert.equal(E.catalogs.getDungeonTileset(loaded), "forest", "legacy saves with no terrain still display a valid fallback atlas");
});


test("every selectable manual dungeon theme has a checked-in atlas file", () => {
  const catalog = E.catalogs.dungeonTilesetCatalog;
  const ids = E.catalogs.dungeonTilesetIds;
  assert.equal(ids.length, 15);
  assert.deepEqual(Object.keys(catalog).sort(), [...ids].sort());
  for (const id of ids) {
    const asset = path.join(__dirname, "..", "assets", "dungeon", id + "_all_tiles.webp");
    assert.ok(fs.existsSync(asset), "selectable atlas file must exist: " + asset);
  }
});

test("a manual dungeon theme overrides terrain and is saved across reloads", () => {
  const state = newState("plains");
  state.meta.seed = 0;
  assert.equal(E.catalogs.getDungeonTileset(state), "forest", "automatic mode initially follows Plains seed choice");
  state.dungeon.tilesetId = "desert";
  assert.equal(E.catalogs.getDungeonTileset(state), "desert", "manual Desert theme overrides Plains restrictions");
  assert.equal(state.player.territory.terrain, "plains", "manual presentation choice must not change territory terrain");

  const restored = E.load(E.save(state));
  assert.equal(restored.dungeon.tilesetId, "desert");
  assert.equal(E.catalogs.getDungeonTileset(restored), "desert", "manual theme survives the existing save format");

  delete restored.dungeon.tilesetId;
  assert.equal(E.catalogs.getDungeonTileset(restored), "forest", "clearing the manual override restores automatic terrain selection");
});

test("legacy or incomplete player states without terrain metadata still render a valid atlas", () => {
  const state = newState();
  delete state.player.territory.terrain;
  assert.equal(E.catalogs.getDungeonTileset(state), "forest");
  state.player.territory.terrain = "unknown-terrain";
  assert.equal(E.catalogs.getDungeonTileset(state), "forest");
  state.player.territory.terrain = "ocean";
  assert.equal(E.catalogs.getDungeonTileset(state), null, "Ocean remains invalid and is not assigned a tileset");
});

test("the dungeon screen exposes the full manual theme list and resolves cache-busted asset URLs from its own document", () => {
  const dev = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

  assert.match(dev, /id="dungeonThemeSelect"/);
  assert.match(dev, /Automatic \(terrain\)/);
  assert.match(dev, /Object\.entries\(TILE_SETS\)/);
  assert.match(dev, /state\.dungeon\.tilesetId=chosen/);
  assert.match(dev, /delete state\.dungeon\.tilesetId/);
  assert.match(dev, /new URL\('assets\/dungeon\//);
  assert.match(dev, /dungeon-atlas-20261226-1/);
  assert.match(dev, /ensureDungeonAtlasLoaded/);
  assert.match(dev, /atlas could not be loaded/);
  const summonStart=dev.indexOf("function units(){");
  const summonEnd=dev.indexOf("\\nfunction unitTrainingPanel",summonStart);
  assert.ok(summonStart>=0&&summonEnd>summonStart,"the Summon screen renderer is present");
  const summonSource=dev.slice(summonStart,summonEnd);
  assert.match(summonSource,/ensureDungeonAtlasLoaded\\(tileSet\\)/,
    "the Summon screen loads the selected dungeon atlas");
  assert.match(summonSource,/tileArtStyle\\(f,x,y,r,c,tileSet\\)/,
    "the Summon grid uses the same atlas tile-art renderer as the Dungeon page");
  assert.match(summonSource,/data-summon-tile=/,
    "atlas rendering retains existing tile selection controls");
  assert.match(dev,/Choose a parent/,
    "hybrid breeding starts with unselected parent controls");
  assert.match(parent, /dev\.html\?v=[^\"']+/);
});
