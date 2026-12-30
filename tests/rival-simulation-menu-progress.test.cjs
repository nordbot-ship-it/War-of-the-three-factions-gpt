const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

const html = fs.readFileSync("index.html", "utf8");
const worker = fs.readFileSync("rival-worker.js", "utf8");
const runner = fs.readFileSync("rival-runner.js", "utf8");
const simulation = fs.readFileSync("demon-lord-simulation.js", "utf8");
const scheduler = fs.readFileSync("world-raid-scheduler.js", "utf8");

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
  assert.ok(html.includes('if(data.type==="lifecycle"){'),
    "the Worker message handler must receive lifecycle events");
  assert.ok(html.includes("onLifecycle?.(status);return;"),
    "the Worker message handler must forward the normalized lifecycle status");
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
  assert.match(html, /lifecycleActive=state\?\.world\?\.demonLordCohorts\?\.processing===true/);
  assert.match(html, /batchStartedAt/);
  assert.match(html, /this batch has not reported back for/);
  assert.match(html, /no new simulation progress event for/);
});

test("new-world initialization does not construct and register all 4,999 world actors before simulation", () => {
  const start = html.indexOf("async function initializeRivalDemonLordCohorts()");
  const end = html.indexOf("function startGame()", start);
  assert.notEqual(start, -1);
  assert.ok(end > start);
  const initialize = html.slice(start, end);
  assert.doesNotMatch(initialize, /registerWorldRivalDemonLordActors\s*\(\s*generated\.records/);
  assert.match(initialize, /await processRivalDemonLordCohorts/);
});

test("world actor residency is limited to the scheduled sub-cohort and explicitly pinned participants", () => {
  assert.match(html, /function getRivalDemonLordDueSubCohort/);
  assert.match(html, /getScheduledCohortForTurn\?\./);
  assert.match(html, /function collectPinnedRivalDemonLordIds/);
  assert.match(html, /function pruneRivalDemonLordWorldActors/);
  const start = html.indexOf("async function ensureWorldRivalDemonLordActors");
  const end = html.indexOf("function expeditionNpcDispatch", start);
  assert.ok(start >= 0 && end > start);
  const cache = html.slice(start, end);
  assert.match(cache, /getRivalDemonLordDueSubCohort\(globalTurn\)/);
  assert.match(cache, /collectPinnedRivalDemonLordIds\(\)/);
  assert.match(cache, /missingIds\.slice\(start,start\+50\)/);
  assert.match(cache, /await yieldRivalSchedulerToBrowser\(\)/);
  assert.match(cache, /pruneRivalDemonLordWorldActors/);
  const pruneStart = html.indexOf("async function pruneRivalDemonLordWorldActors");
  const pruneEnd = html.indexOf("async function pruneRivalDemonLordActorsForTurn", pruneStart);
  const prune = html.slice(pruneStart, pruneEnd);
  assert.match(prune, /staleIds=/, "eviction should retain lightweight IDs, not a second copy of every actor payload");
  assert.match(prune, /await saveDemonLordCohort\(databaseId,updates\)/);
  const persist = prune.indexOf("await saveDemonLordCohort(databaseId,updates)");
  const remove = prune.indexOf("scheduler.rivalDemonLords=(scheduler.rivalDemonLords||[]).filter");
  const yieldAt = prune.indexOf("await yieldRivalSchedulerToBrowser()");
  assert.ok(persist >= 0 && remove > persist && yieldAt > remove,
    "each 50-record actor batch must be persisted and removed before the next batch yields");
});

test("only due rival IDs make new ordinary raid and divine-war decisions", () => {
  assert.match(scheduler, /rivalDemonLordIds/);
  assert.match(scheduler, /if\(dueRivalIds&&!dueRivalIds\.has\(String\(rival\?\.id\|\|""\)\)\)continue/);
  assert.match(scheduler, /processRivalDivineWarDeclarations\(world,engineState,state,current,runtimeOptions\.rivalDemonLordIds,tiles\)/);
  assert.match(scheduler, /registerRivalDemonLords/);
});

test("active world pins are prepared before strategic context and actor state is persisted before eviction", () => {
  const start = html.indexOf("function processRivalDemonLordCohorts(targetGlobalTurn)");
  const end = html.indexOf("async function migrateLegacyDemonLordCohortSet", start);
  assert.ok(start >= 0 && end > start);
  const process = html.slice(start, end);
  const ensure = process.indexOf("await ensureWorldRivalDemonLordActors(state.day||1,targetGlobalTurn)");
  const intelligence = process.indexOf("buildRivalDemonLordIntelTargets()");
  const worker = process.indexOf("runRivalTurnsInBackground(");
  const prune = process.indexOf("await pruneRivalDemonLordActorsForTurn(targetGlobalTurn)");
  const unlock = process.indexOf("index.processing=false");
  assert.ok(ensure >= 0 && intelligence > ensure && worker > intelligence);
  assert.ok(prune > worker && unlock > prune,
    "off-cohort records must be flushed and evicted before processing unlocks");
  assert.match(html, /mergeWorldRaidActorIntoDemonLordRecord/);
  assert.match(html, /record\.worldRaidState=\{/);
  assert.match(runner, /worldRaidState\.nextDecisionDay/);
  assert.match(runner, /worldRaidState\.currentExpeditionId/);
});

test("rival diplomacy context carries canonical ORDER country state and applies returned deltas", () => {
  assert.match(html, /const orderCountries=rivalJsonClone\(world\.order\?\.countries\|\|\{\}\)/);
  assert.match(html, /const worldOrder=world\.order\|\|\(world\.order=\{\}\)/);
  assert.match(html, /for\(const update of delta\.orderCountries\|\|\[\]\)/);
  assert.match(html, /const orderCountries=worldOrder\.countries/);
  assert.match(html, /for\(const update of delta\.namedCountries\|\|\[\]\)/);
  assert.match(runner, /world\.order\.countries=cloneRivalData\(context\.orderCountries\|\|world\.order\.countries\|\|\{\}\)/);
  assert.match(runner, /mergeRivalOrderCountryStateIntoContext\(context,simWorld,baseline\)/);
  assert.match(runner, /mergeRivalDiplomacyStateIntoContext\(context,simWorld\.diplomacy,lordId,baseline\?\.diplomacyCountries\|\|\{\}\)/);
});

test("daily world scheduler receives only due cohort IDs while off-cohort active participants are pinned", () => {
  assert.match(html, /rivalActorCache=await ensureWorldRivalDemonLordActors\(reportedDay,state\.globalTurn/);
  assert.match(html, /rivalDemonLordIds:rivalActorCache\.rivalDemonLordIds/);
  assert.match(html, /for\(const war of Object\.values\(world\.wars\?\.records\|\|\{\}\)\)/);
  assert.match(html, /pendingConquestChoices/);
});

test("worker startup watchdog is bounded and stops only after actual cohort processing begins", () => {
  assert.match(html, /startupWatchdog=setTimeout/);
  assert.match(html, /\},30000\)/);
  assert.match(html, /firstCohortStarted/);
  assert.match(html, /if\(firstCohortStarted\|\|completed\|\|fallbackStarted\)return/);
  assert.match(html, /firstCohortStarted=true;clearStartupWatchdog\(\)/);
  assert.match(html, /subcohort-start/);
  assert.match(html, /page-fallback/);
});
