const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");

function sectionById(id) {
  const start = html.indexOf('<section id="' + id + '"');
  assert.notEqual(start, -1, "Expected section #" + id + " in index.html");
  const end = html.indexOf("</section>", start);
  assert.notEqual(end, -1, "Expected closing section for #" + id);
  return html.slice(start, end + "</section>".length);
}

test("rival simulation progress panel is contained in the three-line Game Menu, not the World screen", () => {
  const menu = sectionById("menu");
  const world = sectionById("game");
  assert.match(menu, /id="rivalSimulationMenuPanel"/);
  assert.match(menu, /id="rivalSimulationMenuPhase"/);
  assert.match(menu, /id="rivalSimulationMenuDetails"/);
  assert.doesNotMatch(world, /rivalSimulationMenuPanel|Rival Demon Lord Simulation/);
  assert.match(html, /if\(id==='menu'\)renderRivalDemonLordMenuProgress\(\)/,
    "opening the three-line menu must refresh the latest progress");
});

test("generation progress and strategic sub-cohort progress are labelled as separate phases", () => {
  assert.match(html, /phase:"generating"/);
  assert.match(html, /Lords generated\./);
  assert.match(html, /phase:"persisting"/);
  assert.match(html, /phase:"simulating"/);
  assert.match(html, /Strategic simulation in progress/);
  assert.match(html, /Sub-cohort/);
  assert.match(html, /progress\.processed/);
  assert.match(html, /progress\.total/);
  assert.match(html, /This is a sub-cohort, not all 4,999 Lords at once\./);
});

test("simulation completion and failure are reflected in the menu without changing the existing lock", () => {
  assert.match(html, /phase:"completed"/);
  assert.match(html, /phase:"failed"/);
  assert.match(html, /index\.processingFailed/);
  assert.match(html, /Saving is unavailable until rival Demon Lord simulation is complete\./);
  assert.match(html, /The world cannot advance until rival Demon Lord processing is complete\./);
});
