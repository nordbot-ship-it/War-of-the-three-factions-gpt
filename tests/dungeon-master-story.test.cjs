"use strict";
require("../dungeon-master-public-text.js");
const test=require("node:test");
const assert=require("node:assert/strict");
const Quests=require("../dungeon-master-quest-system.js");
const Story=require("../dungeon-master-story-system.js");

function fixture(){
 const named=[
  {id:"vlad",storyCharacterKey:"vlad_soara",name:"Vlad",status:"active",availableForAdventure:true,hp:100,maxHp:100,partyId:"party-a"},
  {id:"holo",storyCharacterKey:"holo_william",name:"Holo",status:"active",availableForAdventure:true,hp:100,maxHp:100,partyId:"party-a"},
  {id:"sung",storyCharacterKey:"sung_jin_woo",name:"Sung",status:"active",availableForAdventure:true,hp:100,maxHp:100,partyId:"party-b"},
  {id:"leon",storyCharacterKey:"leon_kennedy",name:"Leon",status:"dead",availableForAdventure:false,hp:0,maxHp:100,partyId:"party-b"}
 ];
 const parties={
  "party-a":{id:"party-a",status:"active",memberIds:["vlad","holo"],vendettas:[{targetId:"legacy",reason:"existing vendetta"}]},
  "party-b":{id:"party-b",status:"active",memberIds:["sung","leon"],vendettas:[]}
 };
 const engineState={player:{id:"player",status:"active",hp:100,maxHp:100},world:{order:{namedAdventurers:{
  storyCharacters:Object.fromEntries(named.map(c=>[c.storyCharacterKey,c.id])),
  adventurers:Object.fromEntries(named.map(c=>[c.id,c])),governmentHeads:{},parties
 }}}};
 const world={dungeonMaster:{interests:[{id:"character:marked:chain",targetType:"character",targetId:"marked",chainId:"chain",status:"active",expiresDay:20}]},order:{},tileSets:{}};
 engineState.world.order.namedAdventurers.adventurers.marked={id:"marked",status:"active",hp:50,maxHp:50,partyId:"party-a"};
 parties["party-a"].memberIds.push("marked");
 return {world,engineState,named,parties};
}
function relationshipAction(type,extra={}){
 return {type:"story_relationship_create",idempotencyKey:"rel-"+type,sourceId:"vlad",targetId:"holo",
  relationshipType:type,direction:"mutual",intensity:90,expiresDay:8,reason:"The god shaped their destiny.",...extra};
}
test("canonical participant resolver accepts only the player, exact registered story identities and active interests",()=>{
 const {world,engineState}=fixture();
 const allowed=Story.allowedParticipants(world,engineState,1);
 assert.deepEqual([...allowed.characters].sort(),["holo","marked","player","sung","vlad"].sort());
 assert.equal(allowed.characters.has("leon"),false);
 assert.equal(allowed.characters.has("random-character"),false);
});
test("friendship and protection change canonical Trust/Bond and lock protected party departure",()=>{
 const {world,engineState,parties}=fixture(),calls=[];
 const result=Story.applyAction(world,engineState,relationshipAction("protection"),1,{
  adjustRelationship:(from,to,changes,reason)=>calls.push({from,to,changes,reason})
 });
 assert.equal(result.accepted,true);
 assert.equal(calls.length,2);
 assert.ok(calls.some(call=>call.from==="vlad"&&call.to==="holo"&&call.changes.trust>0&&call.changes.bond>0));
 assert.ok(calls.some(call=>call.from==="holo"&&call.to==="vlad"));
 assert.equal(Story.wouldBreakProtectedPair(world,parties["party-a"],"vlad",2),true);
 assert.equal(Story.getModifiers(world,"vlad","holo",2).protect,true);
 assert.equal(parties["party-a"].memberIds.includes("holo"),true);
});
test("rivalry and obsession create real existing-party vendetta goals and ending the arc removes only its own mark",()=>{
 const {world,engineState,parties}=fixture();
 const result=Story.applyAction(world,engineState,relationshipAction("rivalry"),1,{adjustRelationship:()=>({})});
 assert.equal(result.accepted,true);
 assert.ok(parties["party-a"].vendettas.some(v=>v.targetId==="holo"&&v.storyRelationshipId===result.recordId));
 assert.ok(parties["party-a"].vendettas.some(v=>v.targetId==="legacy"),"pre-existing party vendettas are preserved");
 const ended=Story.applyAction(world,engineState,{type:"story_relationship_end",idempotencyKey:"rel-end",
  relationshipId:result.recordId,reason:"The rivalry was resolved."},2,{});
 assert.equal(ended.accepted,true);
 assert.equal(parties["party-a"].vendettas.some(v=>v.storyRelationshipId===result.recordId),false);
 assert.equal(parties["party-a"].vendettas.some(v=>v.targetId==="legacy"),true);
});
test("relationship actions reject untracked, dead and expired-interest characters",()=>{
 const {world,engineState}=fixture();
 const opts={adjustRelationship:()=>({})};
 const untracked=Story.applyAction(world,engineState,{...relationshipAction("friendship"),idempotencyKey:"untracked",
  sourceId:"random-character"},1,opts);
 assert.equal(untracked.accepted,false);
 const dead=Story.applyAction(world,engineState,{...relationshipAction("friendship"),idempotencyKey:"dead",
  targetId:"leon"},1,opts);
 assert.equal(dead.accepted,false);
 world.dungeonMaster.interests[0].expiresDay=1;
 const expired=Story.applyAction(world,engineState,{...relationshipAction("friendship"),idempotencyKey:"expired",
  sourceId:"marked"},2,opts);
 assert.equal(expired.accepted,false);
});
test("failed canonical Trust/Bond update rejects the story relationship instead of recording a decorative bond",()=>{
 const {world,engineState}=fixture();
 const result=Story.applyAction(world,engineState,relationshipAction("friendship"),1,{
  adjustRelationship:()=>{throw new Error("adapter failure");}
 });
 assert.equal(result.accepted,false);
 assert.equal(Story.getRelationship(world,"vlad","holo",1),null);
});
test("story arcs reject protected lore in public summaries",()=>{
 const {world,engineState}=fixture();
 const rejected=Story.applyAction(world,engineState,{type:"story_arc_create",idempotencyKey:"secret-arc",
  arcId:"secret-arc",title:"The Truth",summary:"The Demon Lords were once human.",
  participantIds:["vlad"],status:"active",expiresDay:4},1,{});
 assert.equal(rejected.accepted,false);
 assert.match(rejected.reason,/protected_human_lore/);
});
test("one-way story rivalry influences only its authored direction",()=>{
 const {world,engineState,parties}=fixture();
 const roster=engineState.world.order.namedAdventurers;
 roster.adventurers.holo.partyId="party-b";
 parties["party-b"].memberIds.push("holo");
 const result=Story.applyAction(world,engineState,{
  type:"story_relationship_create",idempotencyKey:"one-way-rivalry",sourceId:"vlad",targetId:"holo",
  relationshipType:"rivalry",direction:"one_way",intensity:80,reason:"Vlad pursues Holo."
 },1,{adjustRelationship:()=>({})});
 assert.equal(result.accepted,true);
 assert.ok(parties["party-a"].vendettas.some(v=>v.targetId==="holo"));
 assert.equal(parties["party-b"].vendettas.some(v=>v.targetId==="vlad"),false);
 assert.ok(Story.getModifiers(world,"vlad","holo",2)?.pursue);
 assert.equal(Story.getModifiers(world,"holo","vlad",2),null);
});
test("story relationships end when a participant dies and release their party protections",()=>{
 const {world,engineState,parties,named}=fixture();
 const result=Story.applyAction(world,engineState,{
  type:"story_relationship_create",idempotencyKey:"death-protection",sourceId:"vlad",targetId:"holo",
  relationshipType:"protection",direction:"mutual",intensity:90,reason:"They protect one another."
 },1,{adjustRelationship:()=>({})});
 assert.equal(result.accepted,true);
 assert.equal(Story.wouldBreakProtectedPair(world,parties["party-a"],"vlad",2),true);
 const holo=engineState.world.order.namedAdventurers.adventurers.holo;
 holo.status="dead";holo.hp=0;
 Story.tick(world,engineState,2);
 const record=Story.ensure(world).relationships.find(r=>r.id===result.recordId);
 assert.equal(record.status,"ended");
 assert.equal(record.endReason,"participant_death");
 assert.equal(Story.wouldBreakProtectedPair(world,parties["party-a"],"vlad",2),false);
});
test("expired protection relationships clean their party locks while preserving ordinary history",()=>{
 const {world,engineState,parties}=fixture();
 const created=Story.applyAction(world,engineState,relationshipAction("protection"),1,{adjustRelationship:()=>({})});
 assert.equal(created.accepted,true);
 assert.equal(Story.wouldBreakProtectedPair(world,parties["party-a"],"vlad",2),true);
 const tick=Story.tick(world,engineState,9);
 assert.equal(tick.expiredRelationships,1);
 assert.equal(Story.wouldBreakProtectedPair(world,parties["party-a"],"vlad",9),false);
});
test("story arcs are restricted to eligible living identities and expire",()=>{
 const {world,engineState}=fixture();
 const created=Story.applyAction(world,engineState,{type:"story_arc_create",idempotencyKey:"arc-create",
  arcId:"arc-1",title:"The Last Dawn",summary:"A hidden threat grows.",participantIds:["vlad","holo"],
  status:"active",expiresDay:4,progress:"The heroes have received the first sign."},1,{});
 assert.equal(created.accepted,true);
 const invalid=Story.applyAction(world,engineState,{type:"story_arc_create",idempotencyKey:"arc-dead",
  arcId:"arc-2",title:"Wrong",summary:"Wrong",participantIds:["leon"],status:"active"},1,{});
 assert.equal(invalid.accepted,false);
 Story.tick(world,engineState,5);
 assert.equal(Story.getDirectorContext(world,5).arcs.length,0);
});
test("convergence groups contain only living canonical identities without changing normal party membership",()=>{
 const {world,engineState,parties}=fixture();
 const beforeA=parties["party-a"].memberIds.slice(),beforeB=parties["party-b"].memberIds.slice();
 const begin=Story.applyAction(world,engineState,{type:"convergence_begin",idempotencyKey:"convergence-begin",
  groupId:"named-convergence",title:"The Final Covenant",purpose:"Unite the surviving heroes."},1,{});
 assert.equal(begin.accepted,true);
 const group=Story.getDirectorContext(world,1).convergenceGroups[0];
 assert.deepEqual(group.canonicalMemberIds.sort(),["holo","sung","vlad"].sort());
 assert.equal(group.ordinaryPartySizeLimitUnchanged,true);
 assert.deepEqual(parties["party-a"].memberIds,beforeA);
 assert.deepEqual(parties["party-b"].memberIds,beforeB);
 engineState.world.order.namedAdventurers.adventurers.sung.status="dead";
 engineState.world.order.namedAdventurers.adventurers.sung.hp=0;
 Story.tick(world,engineState,2);
 const roster=Story.getConvergenceRoster(world,engineState,"named-convergence");
 assert.equal(roster.some(c=>c.id==="sung"),false);
 assert.equal(roster.some(c=>c.id==="leon"),false,"dead characters are never restored into the group");
});

test("a convergence storyline can operate with the remaining living canonical character without resurrection",()=>{
 const {world,engineState}=fixture();
 const registry=engineState.world.order.namedAdventurers;
 registry.adventurers.vlad.status="active";registry.adventurers.vlad.hp=80;
 registry.adventurers.holo.status="dead";registry.adventurers.holo.hp=0;
 registry.adventurers.sung.status="dead";registry.adventurers.sung.hp=0;
 const begin=Story.applyAction(world,engineState,{type:"convergence_begin",
  idempotencyKey:"one-survivor-convergence",groupId:"last-survivor-convergence",
  title:"The Last Light",purpose:"One hero remains to confront the final threat."},8,{});
 assert.equal(begin.accepted,true);
 assert.deepEqual(begin.group.canonicalMemberIds,["vlad"]);
 const refresh=Story.applyAction(world,engineState,{type:"convergence_refresh",
  idempotencyKey:"one-survivor-refresh",groupId:"last-survivor-convergence"},8,{
   getMemberLocation:()=> "tile-rally"
  });
 assert.equal(refresh.accepted,true);
 assert.equal(refresh.group.status,"ready");
 const roster=Story.getConvergenceRoster(world,engineState,"last-survivor-convergence");
 assert.deepEqual(roster.map(member=>member.id),["vlad"]);
 assert.equal(registry.adventurers.holo.status,"dead");
 assert.equal(registry.adventurers.sung.status,"dead");
});
