"use strict";
require("../dungeon-master-public-text.js");
const test=require("node:test");
const assert=require("node:assert/strict");
const Quests=require("../dungeon-master-quest-system.js");

function fixture(){
 const world={dungeonMaster:{interests:[
  {id:"character:marked:chain",targetType:"character",targetId:"marked",chainId:"chain",status:"active",expiresDay:20},
  {id:"party:party-1:chain",targetType:"party",targetId:"party-1",chainId:"chain",status:"active",expiresDay:20}
 ]},expeditions:{parties:{}}};
 const story={id:"story-1",name:"Story Hero",storyCharacterKey:"vlad_soara",status:"active",availableForAdventure:true,hp:100,maxHp:100,level:1};
 const marked={id:"marked",name:"Marked Hero",status:"active",availableForAdventure:true,hp:80,maxHp:80,level:4};
 const party={id:"party-1",status:"active",memberIds:[story.id,marked.id],hp:1};
 const engineState={player:{id:"player",status:"active",hp:100,maxHp:100,level:1},world:{order:{namedAdventurers:{
  storyCharacters:{vlad_soara:story.id},adventurers:{[story.id]:story,marked},governmentHeads:{},parties:{[party.id]:party}
 }}}};
 return {world,engineState,story,marked,party};
}
function createQuest(world,engineState,extra={}){
 return Quests.applyAction(world,engineState,{
  type:"quest_create",idempotencyKey:"quest-create-1",questId:"quest-1",
  title:"The Lost Bell",publicBrief:"Recover a bell from a distant shrine.",
  hiddenTruth:"The bell is a seal that keeps a dormant threat contained.",
  participants:[{type:"character",id:"marked"},{type:"party",id:"party-1"}],
  startDay:1,deadlineDay:12,
  stages:[
   {id:"travel",title:"Reach the shrine",publicObjective:"Find the shrine.",hiddenObjective:"The seal is weakening.",
    condition:{type:"party_arrived",partyId:"party-1",tileId:"tile-9"}},
   {id:"return",title:"Wait for the signal",publicObjective:"Return with the bell.",hiddenObjective:"Do not ring it.",
    condition:{type:"day_reached",day:3}}
  ],
  reward:{type:"currency",gold:1,silver:2,copper:30},
  ...extra
 },1);
}
test("quest creation validates canonical living participants, bounded stages and stable IDs",()=>{
 const {world,engineState}=fixture();
 const result=createQuest(world,engineState);
 assert.equal(result.accepted,true,JSON.stringify(result));
 assert.equal(result.questId,"quest-1");
 assert.equal(Quests.getQuest(world,"quest-1").stages.length,2);
 assert.equal(createQuest(world,engineState).reason,"duplicate_idempotency_key");
});
test("ordinary untracked characters and dead story characters cannot receive destiny quests",()=>{
 const {world,engineState,story}=fixture();
 engineState.world.order.namedAdventurers.adventurers.untracked={id:"untracked",status:"active",hp:10};
 const invalid=createQuest(world,engineState,{idempotencyKey:"quest-create-bad",participants:[{type:"character",id:"untracked"}]});
 assert.equal(invalid.accepted,false);
 story.status="dead";story.hp=0;
 const invalidStory=createQuest(world,engineState,{idempotencyKey:"quest-create-dead",participants:[{type:"character",id:story.id}]});
 assert.equal(invalidStory.accepted,false);
});
test("public quest projections never expose actual hidden truth or hidden stage objectives",()=>{
 const {world,engineState}=fixture();
 assert.equal(createQuest(world,engineState).accepted,true);
 const publicQuest=Quests.getPublicQuests(world)[0];
 assert.equal(Object.hasOwn(publicQuest,"hiddenTruth"),false);
 assert.equal(Object.hasOwn(publicQuest.stages[0],"hiddenObjective"),false);
 assert.equal(JSON.stringify(publicQuest).includes("dormant threat"),false);
 assert.equal(JSON.stringify(Quests.getDirectorContext(world,1)[0]).includes("dormant threat"),true,
  "only the trusted world-director context retains actual truth");
});
test("quest stages advance only after the exact party arrival is verified",()=>{
 const {world,engineState}=fixture();
 assert.equal(createQuest(world,engineState).accepted,true);
 assert.equal(Quests.tick(world,engineState,2).results.length,0);
 world.expeditions.parties.expedition1={id:"expedition1",partyId:"party-1",status:"arrived",missionStatus:"arrived",currentTileId:"wrong-tile"};
 assert.equal(Quests.tick(world,engineState,2).results.length,0);
 world.expeditions.parties.expedition1.currentTileId="tile-9";
 const advanced=Quests.tick(world,engineState,2);
 assert.equal(advanced.results[0].completedStageId,"travel");
 assert.equal(Quests.getQuest(world,"quest-1").activeStageId,"return");
});
test("quest completion and rewards are verified and exactly once across repeated ticks and save/load",()=>{
 const {world,engineState}=fixture();
 assert.equal(createQuest(world,engineState).accepted,true);
 world.expeditions.parties.expedition1={id:"expedition1",partyId:"party-1",status:"arrived",missionStatus:"arrived",currentTileId:"tile-9"};
 let grants=0;
 const options={grantReward:(reward,key)=>{grants++;return {ok:true,receipt:{key,gold:reward.gold}};}};
 Quests.tick(world,engineState,2,options);
 const complete=Quests.tick(world,engineState,3,options);
 assert.ok(complete.results.some(x=>x.status==="reward_granted"));
 Quests.tick(world,engineState,4,options);
 const restored=JSON.parse(JSON.stringify(world));
 Quests.ensure(restored);
 Quests.tick(restored,engineState,5,options);
 assert.equal(grants,1);
 assert.equal(Quests.getQuest(restored,"quest-1").rewardStatus,"granted");
});
test("expired quests fail deterministically and never grant their reward",()=>{
 const {world,engineState}=fixture();
 assert.equal(Quests.applyAction(world,engineState,{
  type:"quest_create",idempotencyKey:"expire-create",questId:"expires",title:"Timed",publicBrief:"Short task",
  hiddenTruth:"Hidden",participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:1,
  stages:[{id:"one",title:"One",publicObjective:"Do it",hiddenObjective:"Truth",condition:{type:"day_reached",day:99}}]
 },1).accepted,true);
 let granted=0;
 Quests.tick(world,engineState,2,{grantReward:()=>{granted++;return {ok:true};}});
 assert.equal(Quests.getQuest(world,"expires").status,"failed");
 assert.equal(granted,0);
});
test("quests reject protected truths in any human-facing title or description",()=>{
 const {world,engineState}=fixture();
 const rejected=Quests.applyAction(world,engineState,{
  type:"quest_create",idempotencyKey:"secret-quest",questId:"secret-quest",title:"A Secret",
  publicBrief:"The entire world is a simulation.",hiddenTruth:"A private truth.",
  participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:4,
  stages:[{id:"stage",title:"Stage",publicObjective:"Find the ruin.",hiddenObjective:"Protect the seal.",
   condition:{type:"day_reached",day:2}}]
 },1);
 assert.equal(rejected.accepted,false);
 assert.match(rejected.reason,/protected_human_lore/);
});
test("quest graphs reject missing, cyclic and unreachable transitions",()=>{
 const {world,engineState}=fixture();
 const base={type:"quest_create",questId:"bad-graph",title:"Graph",publicBrief:"Find it",hiddenTruth:"Secret",
  participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:5};
 const cyclic=Quests.applyAction(world,engineState,{...base,idempotencyKey:"cycle",
  stages:[{id:"a",title:"A",publicObjective:"A",hiddenObjective:"a",condition:{type:"day_reached",day:2},nextStageId:"b"},
   {id:"b",title:"B",publicObjective:"B",hiddenObjective:"b",condition:{type:"day_reached",day:3},nextStageId:"a"}]},1);
 assert.equal(cyclic.accepted,false);
 const unreachable=Quests.applyAction(world,engineState,{...base,questId:"bad-unreachable",idempotencyKey:"unreachable",
  stages:[{id:"a2",title:"A",publicObjective:"A",hiddenObjective:"a",condition:{type:"day_reached",day:2},nextStageId:null},
   {id:"b2",title:"B",publicObjective:"B",hiddenObjective:"b",condition:{type:"day_reached",day:3}}]},1);
 assert.equal(unreachable.accepted,false);
});
test("quest item rewards require an existing catalogue item and bounded quantity",()=>{
 const {world,engineState}=fixture();
 const action={type:"quest_create",idempotencyKey:"item-bad",questId:"item-quest",title:"Item",publicBrief:"Item task",
  hiddenTruth:"Hidden",participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:5,
  stages:[{id:"a",title:"A",publicObjective:"A",hiddenObjective:"H",condition:{type:"day_reached",day:2}}],
  reward:{type:"item",itemId:"unknown-item",count:1}};
 assert.equal(Quests.applyAction(world,engineState,action,1,{getItem:()=>null}).accepted,false);
 assert.equal(Quests.applyAction(world,engineState,{...action,idempotencyKey:"item-ok",questId:"item-ok",
  reward:{type:"item",itemId:"real-item",count:2}},1,{getItem:id=>id==="real-item"?{id}:null}).accepted,true);
});

test("event_resolved and objective_completed stages require existing supported authoritative records",()=>{
 const eventFixture=fixture();
 eventFixture.world.dungeonMaster.events=[{
  id:"resolvable-event",status:"pending_resolution",startDay:1,endDay:8,effectResolved:false,
  effects:{type:"treasure_discovery"}
 }];
 eventFixture.world.dungeonMaster.objectives=[{id:"active-objective",status:"active",expiresDay:8}];
 const base={
  type:"quest_create",title:"Verified prerequisites",publicBrief:"Complete the verified task.",
  hiddenTruth:"The actual objective is concealed.",participants:[{type:"character",id:"marked"}],
  startDay:1,deadlineDay:10,stages:[]
 };
 const valid=Quests.applyAction(eventFixture.world,eventFixture.engineState,{
  ...base,idempotencyKey:"existing-prerequisites",questId:"existing-prerequisites",
  stages:[
   {id:"event-stage",title:"Resolve the event",publicObjective:"Resolve the event.",hiddenObjective:"Private event objective.",
    condition:{type:"event_resolved",eventId:"resolvable-event"},nextStageId:"objective-stage"},
   {id:"objective-stage",title:"Complete the objective",publicObjective:"Complete the objective.",
    hiddenObjective:"Private objective truth.",condition:{type:"objective_completed",objectiveId:"active-objective"}}
  ]
 },1);
 assert.equal(valid.accepted,true,JSON.stringify(valid));

 const missingEvent=Quests.applyAction(eventFixture.world,eventFixture.engineState,{
  ...base,idempotencyKey:"missing-event-prerequisite",questId:"missing-event-prerequisite",
  stages:[{id:"stage",title:"Resolve",publicObjective:"Resolve it.",hiddenObjective:"Hidden.",
    condition:{type:"event_resolved",eventId:"missing-event"}}]
 },1);
 assert.equal(missingEvent.accepted,false);
 assert.match(missingEvent.reason,/event_condition_reference_not_found/);

 const missingObjective=Quests.applyAction(eventFixture.world,eventFixture.engineState,{
  ...base,idempotencyKey:"missing-objective-prerequisite",questId:"missing-objective-prerequisite",
  stages:[{id:"stage",title:"Complete",publicObjective:"Complete it.",hiddenObjective:"Hidden.",
    condition:{type:"objective_completed",objectiveId:"missing-objective"}}]
 },1);
 assert.equal(missingObjective.accepted,false);
 assert.match(missingObjective.reason,/objective_condition_reference_not_found/);
});

test("event_resolved rejects general and expired events and accepts only resolved effect receipts or pending one-time events",()=>{
 const {world,engineState}=fixture();
 world.dungeonMaster.events=[
  {id:"general-event",status:"active",startDay:1,endDay:9,effects:{type:"income_modifier"}},
  {id:"expired-event",status:"expired",startDay:1,endDay:2,effects:{type:"treasure_discovery"}},
  {id:"bad-resolved-event",status:"resolved",effectResolved:false,startDay:1,endDay:2,effects:{type:"population_migration"}},
  {id:"done-event",status:"resolved",effectResolved:true,startDay:1,endDay:2,effects:{type:"treasure_discovery"}}
 ];
 const base={type:"quest_create",title:"Event receipt",publicBrief:"Wait for a real event receipt.",
  hiddenTruth:"Private truth.",participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:10};
 const attempt=(questId,idempotencyKey,eventId)=>Quests.applyAction(world,engineState,{
  ...base,questId,idempotencyKey,stages:[{id:"stage",title:"Resolve",publicObjective:"Resolve it.",
   hiddenObjective:"Hidden.",condition:{type:"event_resolved",eventId}}]
 },1);
 assert.match(attempt("bad-general","bad-general-key","general-event").reason,/event_condition_reference_not_resolvable/);
 assert.match(attempt("bad-expired","bad-expired-key","expired-event").reason,/event_condition_reference_stale/);
 assert.match(attempt("bad-inconsistent","bad-inconsistent-key","bad-resolved-event").reason,/event_condition_reference_stale/);
 assert.equal(attempt("good-resolved","good-resolved-key","done-event").accepted,true);
 const resolved=Quests.getQuest(world,"good-resolved");
 assert.equal(Quests.tick(world,engineState,2).results.some(item=>item.questId===resolved.id),true,
  "the authoritative resolved event receipt completes the stage");
});

test("objective_completed rejects cancelled and expired records but accepts live/completed objectives",()=>{
 const {world,engineState}=fixture();
 world.dungeonMaster.objectives=[
  {id:"live-objective",status:"active",expiresDay:5},
  {id:"done-objective",status:"completed",expiresDay:1},
  {id:"cancelled-objective",status:"cancelled"},
  {id:"expired-objective",status:"expired"}
 ];
 const base={type:"quest_create",title:"Objective receipt",publicBrief:"Complete a verified objective.",
  hiddenTruth:"Private truth.",participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:10};
 const attempt=(questId,idempotencyKey,objectiveId)=>Quests.applyAction(world,engineState,{
  ...base,questId,idempotencyKey,stages:[{id:"stage",title:"Complete",publicObjective:"Complete it.",
   hiddenObjective:"Hidden.",condition:{type:"objective_completed",objectiveId}}]
 },1);
 assert.equal(attempt("live-objective-quest","live-objective-key","live-objective").accepted,true);
 assert.equal(attempt("done-objective-quest","done-objective-key","done-objective").accepted,true);
 assert.match(attempt("cancelled-objective-quest","cancelled-objective-key","cancelled-objective").reason,/objective_condition_reference_stale/);
 assert.match(attempt("expired-objective-quest","expired-objective-key","expired-objective").reason,/objective_condition_reference_stale/);
 world.dungeonMaster.objectives.find(item=>item.id==="live-objective").status="completed";
 const completed=Quests.tick(world,engineState,2);
 assert.ok(completed.results.some(item=>item.questId==="live-objective-quest"));
});

test("quest_update and quest_branch revalidate referenced event/objective records before changing a quest",()=>{
 const {world,engineState}=fixture();
 world.dungeonMaster.events=[{id:"update-event",status:"pending_resolution",startDay:1,endDay:8,effectResolved:false,
  effects:{type:"population_disaster"}}];
 world.dungeonMaster.objectives=[{id:"update-objective",status:"active",expiresDay:8}];
 const create=(questId,key,condition)=>Quests.applyAction(world,engineState,{
  type:"quest_create",idempotencyKey:key,questId,title:"Stable reference",publicBrief:"A public task.",
  hiddenTruth:"Private truth.",participants:[{type:"character",id:"marked"}],startDay:1,deadlineDay:10,
  stages:[{id:"active-stage",title:"First",publicObjective:"First step.",hiddenObjective:"Hidden one.",
    condition:{type:"day_reached",day:5},nextStageId:"reference-stage"},
   {id:"reference-stage",title:"Reference",publicObjective:"Reference step.",hiddenObjective:"Hidden two.",
    condition}]
 },1);
 assert.equal(create("update-event-quest","update-event-create",{type:"event_resolved",eventId:"update-event"}).accepted,true);
 world.dungeonMaster.events[0].status="cancelled";
 const beforeBrief=Quests.getQuest(world,"update-event-quest").publicBrief;
 const update=Quests.applyAction(world,engineState,{
  type:"quest_update",idempotencyKey:"stale-event-update",questId:"update-event-quest",
  updates:{publicBrief:"Changed after cancellation."}
 },2);
 assert.equal(update.accepted,false);
 assert.match(update.reason,/event_condition_reference_stale/);
 assert.equal(Quests.getQuest(world,"update-event-quest").publicBrief,beforeBrief);

 assert.equal(create("branch-objective-quest","branch-objective-create",
  {type:"objective_completed",objectiveId:"update-objective"}).accepted,true);
 world.dungeonMaster.objectives[0].status="expired";
 const branch=Quests.applyAction(world,engineState,{
  type:"quest_branch",idempotencyKey:"stale-objective-branch",questId:"branch-objective-quest",
  nextStageId:"reference-stage",reason:"Select the objective branch."
 },2);
 assert.equal(branch.accepted,false);
 assert.match(branch.reason,/objective_condition_reference_stale/);
 assert.equal(Quests.getQuest(world,"branch-objective-quest").stages[0].nextStageId,"reference-stage",
  "the already selected branch path stays unchanged on rejected revalidation");
});


test("a verified completed quest with the player awards ten favor exactly once",()=>{
 const {world,engineState}=fixture();
 const created=Quests.applyAction(world,engineState,{
  type:"quest_create",idempotencyKey:"player-favor-create",questId:"player-favor-quest",
  title:"The God Watches",publicBrief:"Complete a task under the god's gaze.",hiddenTruth:"A private trial.",
  participants:[{type:"character",id:"player"}],startDay:1,deadlineDay:5,
  stages:[{id:"finish",title:"Complete The Trial",publicObjective:"Complete the trial.",
   hiddenObjective:"Prove your resolve.",condition:{type:"day_reached",day:2}}]
 },1);
 assert.equal(created.accepted,true,JSON.stringify(created));
 const oldSystem=globalThis.DungeonMasterSystem;
 const DM=require("../dungeon-master-system.js");
 globalThis.DungeonMasterSystem=DM;
 try{
  const initial=DM.getFavor(world,"character","player");
  const completed=Quests.tick(world,engineState,2);
  assert.ok(completed.results.some(result=>result.status==="player_favor_rewarded"));
  assert.equal(DM.getFavor(world,"character","player"),Math.min(100,initial+10));
  Quests.tick(world,engineState,3);
  const restored=JSON.parse(JSON.stringify(world));
  Quests.ensure(restored);
  Quests.tick(restored,engineState,4);
  assert.equal(DM.getFavor(restored,"character","player"),Math.min(100,initial+10));
  assert.ok(restored.dungeonMaster.quests.rewardReceipts["player-favor-quest:player-favor"]);
 }finally{
  if(oldSystem===undefined)delete globalThis.DungeonMasterSystem;else globalThis.DungeonMasterSystem=oldSystem;
 }
});
