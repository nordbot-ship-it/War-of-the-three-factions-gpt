const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");

function sectionById(id) {
  const start = html.indexOf('<section id="' + id + '"');
  assert.notEqual(start, -1, "Expected section #" + id + " in index.html");
  const endMarker = id === "game" ? '<section id="diplomacy"' : "</section>";
  const end = html.indexOf(endMarker, start);
  assert.ok(end > start, "Expected closing boundary for #" + id);
  return html.slice(start, end);
}

function blockBetween(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  assert.notEqual(start, -1, "Expected source marker: " + startMarker);
  const end = html.indexOf(endMarker, start);
  assert.ok(end > start, "Expected closing source marker: " + endMarker);
  return html.slice(start, end);
}

test("mobile landscape uses a compact portrait-independent viewport fit for the full world map", () => {
  const css = blockBetween(
    "@media screen and (orientation:landscape)",
    "\n\n.character-creation"
  );
  assert.match(css, /hover:none/);
  assert.match(css, /pointer:coarse/);
  assert.match(css, /max-width:1024px/);
  assert.match(css, /max-height:600px/);
  assert.match(css, /#game\.active\{display:flex;flex-direction:column/);
  assert.match(css, /overflow-y:auto/);
  assert.match(css, /width:min\(100%,calc\(177\.79dvh - 131\.57px\)\)/);
  assert.match(css, /aspect-ratio:3344\s*\/\s*1882/);
  assert.match(css, /touch-action:pan-y/);
});

test("world navigation remains outside the scrollable world content and above the map", () => {
  const navStart = html.indexOf('<nav id="mainInterfaceNav"');
  const mainStart = html.indexOf("<main>", navStart);
  assert.ok(navStart >= 0 && mainStart > navStart);
  const nav = html.slice(navStart, mainStart);
  for (const label of ["World", "Dungeon", "Diplomacy"]) {
    assert.ok(nav.includes(">" + label + "</button>"), "navigation must retain " + label);
  }
  assert.match(nav, /id="gameMenu"/);
  const css = html.slice(html.indexOf("body.in-game>header{display:none}"), html.indexOf(".character-creation"));
  assert.match(css, /body\.in-game>#mainInterfaceNav\{[^}]*height:28px/);
  assert.match(css, /position:relative;z-index:100/);
});

test("world map controls remain in the scrollable section and End Turn stays under global Day/Turn status", () => {
  const world = sectionById("game");
  assert.ok(world.indexOf('id="gameMapWrap"') < world.indexOf('class="panel world-map-info"'));
  for (const marker of [
    'data-map-mode="default"',
    'data-map-mode="factions"',
    'data-map-mode="naked"',
    'data-map-zoom="out" data-map="game"',
    'id="saveGame"'
  ]) {
    assert.ok(world.includes(marker), "world screen must preserve " + marker);
  }
  assert.ok(!world.includes('id="endTurn"'), "End Turn is no longer part of the scrollable World section");
  const headerStart = html.indexOf("<header>");
  const headerEnd = html.indexOf("</header>", headerStart);
  const header = html.slice(headerStart, headerEnd);
  assert.ok(header.indexOf('id="topStatus"') < header.indexOf('id="endTurn"'),
    "End Turn appears immediately after the global Day/Turn status in the header");
});

test("touch map gestures allow vertical scrolling while retaining horizontal panning and tap selection", () => {
  const handlers = blockBetween("function attachMapControls(){", "\nfunction selectedRivalDungeonTarget()");
  assert.match(handlers, /nativeVerticalScroll=e\.pointerType!=='mouse'/);
  assert.match(handlers, /if\(drag\.nativeVerticalScroll&&!drag\.captured\)\{/);
  assert.match(handlers, /if\(Math\.max\(absX,absY\)>6\)\{/);
  assert.match(handlers, /if\(absY>=absX\)\{/);
  assert.match(handlers, /if\(!drag\.captured\)return;/, "small touch movement must wait for a clear gesture direction");
  assert.match(handlers, /drag\.captured=true;canvas\.setPointerCapture\(e\.pointerId\)/);
  assert.match(handlers, /v\.ox=d\.ox\+dx;v\.oy=d\.oy\+dy/);
  assert.match(handlers, /selectTileAt\(x,y,d\.which\)/);
  assert.match(handlers, /canvas\.onwheel=e=>\{\s*e\.preventDefault\(\)/);
  assert.match(handlers, /canvas\.onpointercancel=/);
});

test("mobile landscape changes do not replace portrait or desktop responsive rules", () => {
  assert.match(html, /@media\(max-width:760px\)/);
  assert.match(html, /@media\(min-width:761px\)/);
  assert.match(html, /\.mapwrap\{[^}]*touch-action:none/);
  assert.match(html, /@media screen and \(orientation:landscape\)[\s\S]*?touch-action:pan-y/);
});


test("starting-territory demon marker keeps its face and has a centered bottom point", () => {
  const markerMatch = html.match(
    /<button type="button" id="claimTerritoryBtn"[^>]*>([\s\S]*?)<\/button>/
  );
  assert.ok(markerMatch, "the starting-territory marker must remain in the setup map");
  const svg = markerMatch[1];
  assert.match(svg, /viewBox="0 0 68 76"/);
  assert.match(svg, /fill="#c9a4ff"/, "the purple outer marker must remain");
  assert.match(svg, /fill="#57377e"/, "the dark-purple demon face must remain");
  assert.match(
    svg,
    /L34 73l11\.3-12C57\.2 56\.3 65 45\.5 65 32\.6/,
    "the marker outline must converge symmetrically on its centered bottom tip"
  );
  assert.doesNotMatch(svg, /L27 73/, "the old left-offset point must be removed");
  assert.match(svg, /M30 45q4 4 8 0/, "the existing demon face details must remain");
});
