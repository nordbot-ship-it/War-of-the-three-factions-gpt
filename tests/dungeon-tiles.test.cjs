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


test("the Throne Room sprite rotates in 90-degree steps and persists through save/reload", () => {
  const state = newState();
  const throne = state.dungeon.rooms.find(room => room.template === "throne_room");
  assert.ok(throne);
  assert.equal(throne.artRotation, 0);
  const initialPosition = { x: throne.x, y: throne.y };
  const initialVariant = throne.artVariant;
  const initialAP = state.player.ap;
  assert.equal(E.rotateDungeonRoom(state, throne.id).artRotation, 90);
  assert.equal(E.rotateDungeonRoom(state, throne.id).artRotation, 180);
  assert.equal(throne.artRotation, 180);
  assert.deepEqual({ x: throne.x, y: throne.y }, initialPosition);
  assert.equal(throne.artVariant, initialVariant);
  assert.equal(state.player.ap, initialAP);
  const restored = E.load(E.save(state));
  const restoredThrone = restored.dungeon.rooms.find(room => room.template === "throne_room");
  assert.equal(restoredThrone.artRotation, 180, "rotation persists with the existing room record");
  assert.equal(E.rotateDungeonRoom(restored, restoredThrone.id).artRotation, 270);
  assert.equal(E.rotateDungeonRoom(restored, restoredThrone.id).artRotation, 0, "rotation cycles back to the original orientation");
  const otherRoom = { id: "not-a-throne", template: "chamber", artRotation: 0 };
  restored.dungeon.rooms.push(otherRoom);
  assert.throws(() => E.rotateDungeonRoom(restored, otherRoom.id), /Only the Throne Room can be rotated/);
});

test("legacy saves without art-variant fields still load without a save migration", () => {
  const state = newState();
  state.dungeon.floors[0].cells.forEach(cell => { delete cell.artVariant; });
  state.dungeon.rooms.forEach(room => { delete room.artVariant; delete room.artRotation; });
  delete state.player.territory.terrain;

  const loaded = E.load(state);
  assert.equal(loaded.dungeon.floors[0].cells[0].artVariant, undefined);
  assert.equal(loaded.dungeon.rooms[0].artVariant, undefined);
  const legacyThrone = loaded.dungeon.rooms.find(room => room.template === "throne_room");
  assert.equal(legacyThrone.artRotation, undefined, "legacy saves do not require an artRotation migration");
  assert.equal(E.rotateDungeonRoom(loaded, legacyThrone.id).artRotation, 90, "a legacy throne defaults to 0 degrees before its first rotation");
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


test("the Dungeon page uses the compact map/settings layout, floating light tools, and sprite-only throne rotation", () => {
  const dev = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  const parent = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const newline = String.fromCharCode(10);
  const dungeonStart = dev.indexOf("function dungeon(){");
  const dungeonEnd = dev.indexOf("function units(){", dungeonStart + 1);
  assert.ok(dungeonStart >= 0 && dungeonEnd > dungeonStart, "the Dungeon renderer is present");
  const dungeonSource = dev.slice(dungeonStart, dungeonEnd);
  const resourceHeaderStart = dev.indexOf("function header(){");
  const resourceHeaderEnd = dev.indexOf(newline + "const pages=", resourceHeaderStart);
  const resourceHeader = dev.slice(resourceHeaderStart, resourceHeaderEnd);
  assert.ok(resourceHeader.includes("Lv "));
  assert.ok(resourceHeader.includes(" HP "));
  assert.ok(resourceHeader.includes(" AP "));
  assert.ok(!resourceHeader.includes("XP ") && !resourceHeader.includes("Day "));
  assert.ok(dungeonSource.includes('<div class="card dungeon-map-card"><div class="roomgrid">'));
  assert.ok(!dungeonSource.includes("<h3>Dungeon floor</h3>") && !dungeonSource.includes("Selected tile:") && !dungeonSource.includes("Current atlas:"));
  assert.ok(dungeonSource.includes('for="dungeonFloorSelect">Dungeon floor'), "the floor selector remains in Dungeon Settings");
  assert.ok(dungeonSource.includes("<h3>Dungeon Settings</h3>"));
  assert.ok(dungeonSource.indexOf('id="dungeonFloorSelect"') > dungeonSource.indexOf("<h3>Dungeon Settings</h3>"));
  assert.ok(dungeonSource.indexOf('id="dungeonThemeSelect"') > dungeonSource.indexOf("<h3>Dungeon Settings</h3>"));
  for (const removed of ["First configuration costs", "Pitch Darkness", "Light sources", "Place units on dungeon tiles", "Placed rooms"]) {
    assert.ok(!dungeonSource.includes(removed), removed + " should not be rendered on the Dungeon page");
  }
  assert.ok(dungeonSource.includes('id="floorLightLevel"') && dungeonSource.includes('id="setFloorLighting"'));
  const padStart = dungeonSource.indexOf('<div class="dungeon-pad"');
  const padSource = dungeonSource.slice(padStart);
  const candleAt = padSource.indexOf('id="placeCandle"'), torchAt = padSource.indexOf('id="placeTorch"'), removeLightAt = padSource.indexOf('id="removeCandle"');
  assert.ok(padStart >= 0 && candleAt >= 0 && torchAt > candleAt && removeLightAt > torchAt, "all light actions live in the floating placement bar");
  assert.ok(dungeonSource.includes('id="rotateThroneRoom"') && dungeonSource.includes('<span class="tile-sprite"'));
  assert.ok(dungeonSource.includes("transform:rotate(") && dungeonSource.includes('<span class="tile-label">'));
  assert.ok(dev.includes("grid-template-columns:repeat(10,minmax(0,1fr));gap:3px;width:100%;max-width:none;margin:0"));
  assert.ok(dev.includes(".roomgrid .tile-sprite{") && dev.includes("transform-origin:center center"));
  assert.ok(dev.includes(".roomgrid .tile-label{") && dev.includes("z-index:1"));
  assert.ok(dev.includes("max-height:min(62dvh,520px);overflow-y:auto"));
  assert.equal((parent.match(/id="endTurn"/g) || []).length, 1, "there is only one End Turn button");
  const headerStart = parent.indexOf("<header>"), headerEnd = parent.indexOf("</header>", headerStart), parentHeader = parent.slice(headerStart, headerEnd);
  assert.ok(parentHeader.indexOf('id="topStatus"') < parentHeader.indexOf('id="endTurn"'), "End Turn follows Day/Turn status in the header");
  const territoryStart = parent.indexOf('<div class="panel"><h2>Your Territory</h2>'), territoryEnd = parent.indexOf("</section>", territoryStart);
  assert.ok(territoryStart >= 0 && territoryEnd > territoryStart);
  assert.ok(!parent.slice(territoryStart, territoryEnd).includes('id="endTurn"'), "End Turn is no longer in Your Territory");
  assert.ok(parent.includes("$('endTurn').onclick=()=>advanceTurn()"), "the existing turn handler is preserved");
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
  const summonEnd=dev.indexOf("function unitTrainingPanel",summonStart);
  assert.ok(summonStart>=0&&summonEnd>summonStart,"the Summon screen renderer is present");
  const summonSource=dev.slice(summonStart,summonEnd);
  assert.match(summonSource,/ensureDungeonAtlasLoaded\(tileSet\)/,
    "the Summon screen loads the selected dungeon atlas");
  assert.match(summonSource,/tileArtStyle\(f,x,y,r,c,tileSet\)/,
    "the Summon grid uses the same atlas tile-art renderer as the Dungeon page");
  assert.match(summonSource,/data-summon-tile=/,
    "atlas rendering retains existing tile selection controls");
  assert.match(dev,/Choose a parent/,
    "hybrid breeding starts with unselected parent controls");
  assert.match(parent, /dev\.html\?v=[^\"']+/);
  assert.ok(parent.includes("dev.html?v=vassal-subtabs-equipment-20270101-1"),"the embedded Dungeon page uses a fresh cache key");
  assert.ok(dev.includes("engine.js?v=adventurer-bronze-starters-f-rank-20270101-1"),"the updated Throne Room engine API is not served from the old engine cache");
});


test("Dungeon battle formations use four large portraits in a 2x2 tile layout without square token framing", () => {
  const dev = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
  assert.ok(dev.includes("grid-template-columns:repeat(2,minmax(0,1fr));grid-template-rows:repeat(2,minmax(0,1fr))"));
  assert.ok(dev.includes(".formation-stack.ally{border:0;border-radius:0;box-shadow:none}"));
  assert.ok(dev.includes(".battlecell.player{outline:0;outline-offset:0}"));
  assert.ok(dev.includes("max-width:none;max-height:none;min-width:0;min-height:0;object-fit:cover"));
  assert.ok(dev.includes("border-radius:50%"), "character portraits should fill the larger token cells as circular faces");
  assert.ok(dev.includes("width:18px;height:18px;padding:2px;border-radius:50%"), "the facing arrow remains as a small circular marker rather than a square frame");

  const slotStart = dev.indexOf("function slot(role,index,face){");
  const slotEnd = dev.indexOf("\nfunction stackGroup", slotStart);
  assert.ok(slotStart >= 0 && slotEnd > slotStart, "formation slot resolver is present");
  const slot = new Function(dev.slice(slotStart, slotEnd) + "; return slot;")();
  for (const face of ["N", "E", "S", "W"]) {
    const points = [
      slot("frontline", 0, face), slot("frontline", 1, face),
      slot("backline", 0, face), slot("backline", 1, face)
    ];
    assert.equal(new Set(points.map(point => point.r + "," + point.c)).size, 4, face + " facing places all four members in distinct cells");
    for (const point of points) {
      assert.ok(point.r >= 1 && point.r <= 2, face + " row must fit the 2x2 tile");
      assert.ok(point.c >= 1 && point.c <= 2, face + " column must fit the 2x2 tile");
    }
  }
});
