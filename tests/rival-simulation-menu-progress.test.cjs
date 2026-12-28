const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("rival-worker.js", "utf8");
const runner = fs.readFileSync("rival-runner.js", "utf8");
const simulation = fs.readFileSync("demon-lord-simulation.js", "utf8");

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


test("worker startup, dependencies, database readiness, simulation start, and fallback are visible", () => {
  for (const stage of ["worker-created", "worker-ready", "job-received", "dependencies-ready",
    "database-ready", "simulation-starting", "page-fallback"]) {
    assert.ok(html.includes('progress.stage==="' + stage + '"') ||
      html.includes('status.stage==="' + stage + '"') || html.includes('stage:"' + stage + '"'),
      "menu must handle lifecycle stage " + stage);
  }
  for (const stage of ["job-received", "dependencies-ready", "database-ready", "simulation-starting"]) {
    assert.ok(worker.includes('stage:"' + stage + '"'), "worker must report " + stage);
  }
  assert.ok(html.includes("runOnPage(onLifecycle)"), "fallback must forward lifecycle callbacks");
  assert.ok(html.includes("onLifecycle=>runRivalTurns("), "page simulation must receive lifecycle callback");
});

test("the live page passes the lifecycle handler as the worker bridge fourth argument", () => {
  const start = html.indexOf("const result=await runRivalTurnsInBackground");
  assert.notEqual(start, -1, "the world initialization path must invoke the Worker bridge");
  const end = html.indexOf("index.processing=false", start);
  assert.ok(end > start, "the Worker bridge call must close before processing is marked complete");
  const call = html.slice(start, end);
  assert.ok(call.includes("onLifecycle=>runRivalTurns("), "the page fallback must forward lifecycle callbacks into the shared runner");
  assert.ok(call.includes("}),showLifecycle);"),
    "the Worker bridge must receive showLifecycle as its fourth argument");
  assert.ok(html.includes('if(data.type==="lifecycle"){onLifecycle?.(data.status);return;}'),
    "the Worker message handler must forward worker lifecycle events");
});

test("per-Lord activity, elapsed time, heartbeat, and stale warning are exposed in the menu", () => {
  for (const marker of ["stage===\"subcohort-start\"", "stage===\"batch-start\"", "currentLordId",
    "currentLordStartedAt", "lastActivityAt", "inactiveSeconds>=30", "no activity update for"]) {
    assert.ok(html.includes(marker), "menu must show " + marker);
  }
  for (const callback of ["onSubCohortStart", "onBatchStart", "onBatchLoaded", "onLordStart",
    "onLordActionProgress", "onLordHeartbeat", "onLordComplete", "onBatchPersisted", "onSubCohortComplete"]) {
    assert.ok(runner.includes(callback), "runner must bridge " + callback);
    assert.ok(simulation.includes(callback), "simulation must emit " + callback);
  }
  assert.ok(simulation.includes("actionCount-lastReportedActionCount<25"));
  assert.ok(html.includes("Saving is unavailable until rival Demon Lord simulation is complete."));
  assert.ok(html.includes("The world cannot advance until rival Demon Lord processing is complete."));
});
