const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");

const root=path.join(__dirname,"..");
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
const engine=fs.readFileSync(path.join(root,"engine.js"),"utf8");
const DMConstants=require("../dungeon-master-system.js");

test("read-only country income summaries remain aligned with the authoritative engine constants",()=>{
  assert.match(engine,/const COUNTRY_GUILD_INCOME_PER_POPULATION=0\.75;/);
  assert.match(engine,/const COUNTRY_GUILD_INCOME_SHARE=0\.05;/);
  assert.match(engine,/const COUNTRY_GUILD_INCOME_INTERVAL_DAYS=30;/);
  assert.equal(DMConstants.COUNTRY_GUILD_INCOME_PER_POPULATION_COPPER,0.75);
  assert.equal(DMConstants.COUNTRY_GUILD_INCOME_SHARE,0.05);
  assert.equal(DMConstants.COUNTRY_GUILD_INCOME_INTERVAL_DAYS,30);
});

test("the deterministic Dungeon Master module loads after the world schedulers and before runtime use",()=>{
  const expedition=html.indexOf("world-expeditions.js");
  const raid=html.indexOf("world-raid-scheduler.js");
  const director=html.indexOf("dungeon-master-system.js");
  assert.ok(expedition>=0,"the shared expedition layer remains loaded");
  assert.ok(raid>expedition,"the autonomous raid scheduler loads after expeditions");
  assert.ok(director>raid,"the Dungeon Master module loads after both world schedulers");
  assert.match(html,/<script src="dungeon-master-system\.js\?v=[^"]+"?><\/script>/);
});

test("the 30-day world review follows expeditions, raid scheduling, and the due rival cohort cycle",()=>{
  const dayUpdate=html.indexOf("const reportedDay=Math.max(previousDay");
  assert.ok(dayUpdate>=0,"the outer day-update handler is present");
  const expedition=html.indexOf("window.WorldExpeditions.processDay",dayUpdate);
  const raids=html.indexOf("window.WorldRaidScheduler.processDay",dayUpdate);
  const cohort=html.indexOf("processRivalDemonLordCohorts(state.globalTurn)",dayUpdate);
  const review=html.indexOf("await runDungeonMasterWorldReview(reportedDay,state.globalTurn)",dayUpdate);
  const due=html.indexOf("window.DungeonMasterSystem?.dueReviewDay(reportedDay)",dayUpdate);
  assert.ok(expedition>dayUpdate);
  assert.ok(raids>expedition);
  assert.ok(cohort>raids);
  assert.ok(due>cohort);
  assert.ok(review>due);
  assert.match(html,/await cohortCyclePromise/);
});

test("a save loaded on a 30-day boundary resumes its unresolved review after engine hydration",()=>{
  const initialized=html.indexOf("data.type==='dungeon-initialized'");
  const debug=html.indexOf("data.type==='dungeon-debug-reveal-world-intel-request'",initialized);
  const block=html.slice(initialized,debug);
  assert.match(block,/DungeonMasterSystem\?\.dueReviewDay\(Number\(state\.day\)\|\|1\)/);
  assert.match(block,/runDungeonMasterWorldReview\(loadedDay,loadedTurn\)/);
  assert.match(block,/rivalDemonLordProcessingPromise/);
});

test("eligible battle reviews preview before the asynchronous world director and still settle through the authoritative resolver",()=>{
  const callback=html.indexOf("resolveBattle:async context=>");
  const surrender=html.indexOf("onDemonLordSurrenderOffer:offer=>",callback);
  assert.ok(callback>=0&&surrender>callback);
  const resolverBlock=html.slice(callback,surrender);
  const preview=resolverBlock.indexOf("previewWorldRaidBattle");
  const request=resolverBlock.indexOf('fetch("/api/world-director"');
  const settlement=resolverBlock.indexOf("resolveWorldRaidBattle(state.dungeonState");
  assert.ok(preview>=0&&request>preview&&settlement>request,
    "baseline preview and filtered review must finish before authoritative settlement");
  assert.match(resolverBlock,/buildBattleEligibility\(state\.world,state\.dungeonState,battleContext,reportedDay\)/);
  assert.match(resolverBlock,/getCombatants\?\.\(state\.world,context,reportedDay\)/);
  assert.match(resolverBlock,/dungeonMasterModifiers:modifiers/);
  assert.match(resolverBlock,/dungeonMasterIntervention:intervention/);
  assert.match(resolverBlock,/settlementRandom/);
  assert.match(resolverBlock,/dungeonMasterEligibility:eligibility/);
  assert.match(resolverBlock,/consumeCombatants/);
  assert.match(resolverBlock,/id:String\(member\.id\|\|""\)/);
  assert.match(resolverBlock,/storyCharacterKey:String\(member\.storyCharacterKey\|\|""\)/);
  assert.match(resolverBlock,/partyId:String\(member\.partyId\|\|""\)/);
  assert.match(resolverBlock,/eligibleTargets:/);
  assert.match(resolverBlock,/activeInterests:/);
  assert.match(resolverBlock,/favorSnapshot:started\.record\.favorSnapshot/);
  assert.match(resolverBlock,/storyContext/);
  assert.doesNotMatch(resolverBlock,/hiddenTruth|compactMemory|activeQuestChains/,
    "battle review receives only relationship/event identity metadata, not hidden narrative text or private memories");
});

test("quest story and divine agent modules load after the DMS foundation",()=>{
  const foundation=html.indexOf("dungeon-master-system.js");
  const quests=html.indexOf("dungeon-master-quest-system.js");
  const stories=html.indexOf("dungeon-master-story-system.js");
  const agents=html.indexOf("dungeon-master-agent-system.js");
  assert.ok(foundation>=0&&quests>foundation&&stories>quests&&agents>stories);
});
test("quest story and divine-agent state lifecycles tick once on an outer world-day transition",()=>{
  const dayUpdate=html.indexOf("const reportedDay=Math.max(previousDay");
  const next=html.indexOf("let cohortCyclePromise=null",dayUpdate);
  const block=html.slice(dayUpdate,next);
  assert.match(block,/DungeonMasterQuestSystem.*tick/);
  assert.match(block,/DungeonMasterStorySystem.*tick/);
  assert.match(block,/DungeonMasterAgentSystem.*tick/);
  assert.match(block,/grantDungeonMasterQuestReward/);
});
test("the separate world-director endpoint is used by the world review helper, not the tactical dialogue flow",()=>{
  const helper=html.indexOf("async function runDungeonMasterWorldReview");
  const ready=html.indexOf("function requestDungeonReady",helper);
  const block=html.slice(helper,ready);
  assert.match(block,/fetch\("\/api\/world-director"/);
  assert.match(block,/system\.applyReview/);
  assert.match(block,/system\.fallbackReview/);
  const tactical=fs.readFileSync(path.join(root,"api","dungeon-master.js"),"utf8");
  assert.match(tactical,/eventType === "battle_start"/);
  assert.match(tactical,/goal_understood/);
});
