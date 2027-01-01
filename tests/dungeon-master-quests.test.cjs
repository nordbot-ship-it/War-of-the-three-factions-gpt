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
