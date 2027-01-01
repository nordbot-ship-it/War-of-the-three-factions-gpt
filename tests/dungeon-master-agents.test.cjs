"use strict";
require("../dungeon-master-public-text.js");
const test=require("node:test");
const assert=require("node:assert/strict");
require("../dungeon-master-quest-system.js");
require("../dungeon-master-story-system.js");
const Agents=require("../dungeon-master-agent-system.js");

function fixture(){
 const world={
  owners:{"tile-a":"chaos","tile-b":"neutral"},tileSets:{"tile-a":"land","tile-b":"land"},
  expeditions:{scheduler:{dungeonSites:[{id:"site-b",tileId:"tile-b",ownerFaction:"neutral",rank:"B",floorCount:2}]}},
  dungeonMaster:{events:[{id:"event-1",status:"active",startDay:1,endDay:10,category:"supernatural"}],
   interests:[
    {targetType:"character",targetId:"marked",status:"active",expiresDay:10,chainId:"c"},
    {targetType:"party",targetId:"party-1",status:"active",expiresDay:10,chainId:"c"}
   ]}
 };
 const party={id:"party-1",status:"active",memberIds:["marked"]};
 const engineState={player:{id:"player",status:"active",hp:100},world:{order:{namedAdventurers:{storyCharacters:{},adventurers:{
  marked:{id:"marked",status:"active",hp:50,maxHp:50}
 },governmentHeads:{},parties:{"party-1":party}}}}};
 return {world,engineState,party};
}
function registryForTest(engineState){return engineState?.world?.order?.namedAdventurers||{};}
function action(type,idValue,extra={}){
 return {type,idempotencyKey:"idem-"+idValue,reason:"A divine event requires this.",...extra};
}
test("fixed divine profiles apply bounded non-dispellable battle modifiers and enforce stack caps",()=>{
 const {world,engineState}=fixture();
 const result=Agents.applyAction(world,engineState,action("divine_effect_create","effect-1",{
  effectId:"effect-1",sourceEventId:"event-1",profileId:"power_blessing_minor",targetType:"territory",targetId:"tile-a",endDay:4
 }),1,{});
 assert.equal(result.accepted,true,JSON.stringify(result));
 const battle={battleTileId:"tile-a",targetSite:{id:"site-a"},attackerMembers:[],defenderMembers:[]};
 const modifiers=Agents.getBattleModifiers(world,battle,2);
 assert.equal(modifiers.defenderPower,1.1);
 assert.equal(modifiers.attackerPower,1);
 assert.equal(Agents.ensure(world).effects[0].dispellable,false);
 for(let i=2;i<=4;i++){
  const next=Agents.applyAction(world,engineState,action("divine_effect_create","effect-"+i,{
   effectId:"effect-"+i,sourceEventId:"event-1",profileId:"power_blessing_minor",targetType:"territory",targetId:"tile-a",endDay:4
  }),1,{});
  if(i<=3)assert.equal(next.accepted,true);else assert.equal(next.accepted,false);
 }
});
test("divine effect profiles reject custom modifiers, unsupported targets and lifetimes beyond bounds",()=>{
 const {world,engineState}=fixture();
 assert.equal(Agents.applyAction(world,engineState,action("divine_effect_create","custom",{
  effectId:"custom",sourceEventId:"event-1",profileId:"unknown",targetType:"territory",targetId:"tile-a",endDay:3
 }),1,{}).accepted,false);
 assert.equal(Agents.applyAction(world,engineState,action("divine_effect_create","long",{
  effectId:"long",sourceEventId:"event-1",profileId:"power_blessing_major",targetType:"territory",targetId:"tile-a",endDay:200
 }),1,{}).accepted,false);
 assert.equal(Agents.applyAction(world,engineState,action("divine_effect_create","fake",{
  effectId:"fake",sourceEventId:"event-1",profileId:"power_blessing_minor",targetType:"territory",targetId:"missing-tile",endDay:3
 }),1,{}).accepted,false);
});
test("temporary messengers expose only public messages and expire automatically",()=>{
 const {world,engineState}=fixture();
 const result=Agents.applyAction(world,engineState,action("agent_create","messenger",{
  agentId:"messenger-1",agentKind:"messenger",tileId:"tile-a",sourceEventId:"event-1",endDay:3,
  publicTitle:"The Herald",publicDescription:"A cloaked herald waits.",hiddenPurpose:"It is testing the heroes.",
  message:"A storm is gathering."
 }),1,{});
 assert.equal(result.accepted,true);
 const publicAgent=Agents.publicAgents(world,2)[0];
 assert.equal(publicAgent.publicMessage,"A storm is gathering.");
 assert.equal(JSON.stringify(publicAgent).includes("testing the heroes"),false);
 const interaction=Agents.applyAction(world,engineState,action("agent_interact","messenger-read",{
  agentId:"messenger-1",interaction:"receive_message"
 }),2,{});
 assert.equal(interaction.publicMessage,"A storm is gathering.");
 Agents.tick(world,engineState,4,{});
 assert.equal(Agents.ensure(world).records[0].status,"expired");
});
test("temporary merchants sell only real catalogue items and decrement stock after a successful purchase",()=>{
 const {world,engineState}=fixture();
 const items={"sword-1":{id:"sword-1",name:"Test Sword",kind:"weapon"}};
 const result=Agents.applyAction(world,engineState,action("agent_create","merchant",{
  agentId:"merchant-1",agentKind:"merchant",tileId:"tile-a",sourceEventId:"event-1",endDay:5,
  itemOffers:[{itemId:"sword-1",priceCopper:120,stock:2}]
 }),1,{getItem:id=>items[id]||null});
 assert.equal(result.accepted,true);
 let spent=0,added=0;
 const purchase=Agents.purchaseMerchantOffer(world,engineState,"merchant-1","sword-1",2,{
  getItem:id=>items[id]||null,
  spendCopper:amount=>{spent+=amount;return {ok:true};},
  addItem:id=>{added++;return {ok:true,itemId:id};},
  refundCopper:amount=>{spent-=amount;}
 });
 assert.equal(purchase.ok,true);
 assert.equal(spent,120);
 assert.equal(added,1);
 assert.equal(Agents.ensure(world).records[0].itemOffers[0].stock,1);
 const invalid=Agents.applyAction(world,engineState,action("agent_create","fake-merchant",{
  agentId:"merchant-2",agentKind:"merchant",tileId:"tile-a",sourceEventId:"event-1",endDay:4,
  itemOffers:[{itemId:"not-in-catalogue",priceCopper:10,stock:2}]
 }),1,{getItem:()=>null});
 assert.equal(invalid.accepted,false);
});
test("temporary champions use existing character templates and join only the battle at their event tile",()=>{
 const {world,engineState}=fixture();
 const template={id:"soldier-template",name:"Divine Guard",rank:"A",hp:90,maxHp:90,damage:15,role:"tank",size:1,isHumanoid:true,canUseWeapons:true};
 const result=Agents.applyAction(world,engineState,action("agent_create","champion",{
  agentId:"champion-1",agentKind:"champion",templateId:"soldier-template",
  tileId:"tile-a",sourceEventId:"event-1",endDay:4,side:"attacker",
  publicTitle:"The Champion",publicDescription:"A temporary divine champion."
 }),1,{getUnit:id=>id===template.id?template:null});
 assert.equal(result.accepted,true);
 const battle={battleTileId:"tile-a",attackerMembers:[],defenderMembers:[]};
 const combatants=Agents.getCombatants(world,battle,2);
 assert.equal(combatants.attacker.length,1);
 assert.equal(combatants.attacker[0].eventOwned,true);
 assert.equal(combatants.attacker[0].isAdventurer,false);
 assert.equal(combatants.attacker[0].isDemonLord,false);
 assert.equal(Agents.consumeCombatants(world,combatants.attacker,2),1);
 assert.equal(Agents.getCombatants(world,battle,2).attacker.length,0);
});
test("cancelling a source event expires its divine effects agents directives and prophecies",()=>{
 const {world,engineState}=fixture();
 Agents.applyAction(world,engineState,action("divine_effect_create","event-effect",{
  effectId:"event-effect",profileId:"protection_ward_minor",targetType:"territory",targetId:"tile-a",
  sourceEventId:"event-1",endDay:9
 }),1,{});
 Agents.applyAction(world,engineState,action("agent_create","event-messenger",{
  agentId:"event-messenger",agentKind:"messenger",tileId:"tile-a",sourceEventId:"event-1",endDay:9,
  message:"A warning."
 }),1,{});
 Agents.applyAction(world,engineState,action("strategic_direction","event-prophecy",{
  directiveId:"event-prophecy",direction:"prophecy",targetType:"world",targetId:"world",
  sourceEventId:"event-1",publicText:"A storm approaches.",hiddenTruth:"The storm is a test.",endDay:9
 }),1,{});
 world.dungeonMaster.events[0].status="cancelled";
 const result=Agents.tick(world,engineState,2,{});
 assert.equal(result.expiredEffects,1);
 assert.equal(result.expiredAgents,1);
 assert.equal(result.expiredDirectives,1);
 assert.equal(result.expiredProphecies,1);
 assert.equal(Agents.getBattleModifiers(world,{battleTileId:"tile-a"},2).defenderDefense,1);
 assert.equal(Agents.publicAgents(world,2).length,0);
 assert.equal(Agents.getDirectorContext(world,2).prophecies.length,0);
});
test("temporary raiding parties require an existing event, catalogue templates and a scheduler dispatch receipt",()=>{
 const {world,engineState}=fixture();
 const template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 let dispatched=0;
 const result=Agents.applyAction(world,engineState,action("agent_create","raid",{
  agentId:"raid-1",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:8,memberTemplateIds:["soldier-template"],publicTitle:"The Errant Host"
 }),1,{
  getUnit:id=>id===template.id?template:null,
  dispatchRaid:(agent,roster,sourceAction)=>{
   dispatched++;
   assert.equal(sourceAction.targetSiteId,"site-b");
   assert.equal(roster.length,1);
   return {ok:true,expeditionId:"exp-1",operationId:"op-1"};
  }
 });
 assert.equal(result.accepted,true);
 assert.equal(dispatched,1);
 const agent=Agents.ensure(world).records[0];
 assert.equal(agent.status,"deployed");
 assert.equal(agent.expeditionId,"exp-1");
 assert.equal(agent.roster[0].eventOwned,true);
});
test("temporary raiding parties clean up after expiry but defer while an authoritative battle is settling",()=>{
 const {world,engineState}=fixture();
 const template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 Agents.applyAction(world,engineState,action("agent_create","raid",{
  agentId:"raid-1",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:3,memberTemplateIds:["soldier-template"]
 }),1,{getUnit:()=>template,dispatchRaid:()=>({ok:true,expeditionId:"exp-1",operationId:"op-1"})});
 let cancelCalls=0;
 const first=Agents.tick(world,engineState,4,{cancelRaid:()=>{cancelCalls++;return {cancelled:false,deferred:true};}});
 assert.equal(first.expiredAgents,0);
 assert.equal(Agents.ensure(world).records[0].cleanupPending,true);
 assert.equal(Agents.ensure(world).records[0].eventUnavailable,true);
 const second=Agents.tick(world,engineState,5,{cancelRaid:()=>{cancelCalls++;return {cancelled:true};}});
 assert.equal(second.expiredAgents,1);
 assert.equal(Agents.ensure(world).records[0].status,"expired");
 assert.equal(Agents.ensure(world).records[0].eventUnavailable,false);
 assert.equal(cancelCalls,2);
});
test("explicit agent_end cancels an event-owned raid before making the agent terminal",()=>{
 const {world,engineState}=fixture();
 const template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 Agents.applyAction(world,engineState,action("agent_create","raid-explicit",{
  agentId:"raid-explicit",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:8,memberTemplateIds:["soldier-template"]
 }),1,{getUnit:()=>template,dispatchRaid:()=>({ok:true,expeditionId:"raid-explicit-exp",operationId:"raid-explicit-op"})});
 let calls=0,cancelReason="";
 const result=Agents.applyAction(world,engineState,action("agent_end","raid-explicit-end",{agentId:"raid-explicit"}),2,{
  cancelRaid:(agent,reason)=>{calls++;cancelReason=reason;assert.equal(agent.expeditionId,"raid-explicit-exp");
   return {cancelled:true,operationId:"raid-explicit-op"};}
 });
 const agent=Agents.ensure(world).records.find(item=>item.id==="raid-explicit");
 assert.equal(result.accepted,true);assert.equal(result.cleanupPending,false);assert.equal(calls,1);
 assert.match(cancelReason,/requires this/);assert.equal(agent.status,"ended");
 assert.equal(agent.cleanupPending,false);assert.equal(agent.eventUnavailable,false);assert.equal(agent.roster,undefined);
});

test("agent_end defers deployed raid cleanup during battle and daily tick completes it after settlement",()=>{
 const {world,engineState}=fixture(),template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 Agents.applyAction(world,engineState,action("agent_create","raid-deferred",{
  agentId:"raid-deferred",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:8,memberTemplateIds:["soldier-template"]
 }),1,{getUnit:()=>template,dispatchRaid:()=>({ok:true,expeditionId:"raid-deferred-exp",operationId:"raid-deferred-op"})});
 let calls=0;
 const pending=Agents.applyAction(world,engineState,action("agent_end","raid-deferred-end",{agentId:"raid-deferred"}),2,{
  cancelRaid:()=>{calls++;return {cancelled:false,deferred:true,reason:"battle_or_assault_settlement_in_progress"};}
 });
 const agent=Agents.ensure(world).records.find(item=>item.id==="raid-deferred");
 assert.equal(pending.accepted,true);assert.equal(pending.cleanupPending,true);
 assert.equal(agent.status,"deployed");assert.equal(agent.cleanupPending,true);assert.equal(agent.eventUnavailable,true);
 assert.equal(Agents.getDirectorContext(world,2).agents.some(item=>item.id===agent.id),false);
 assert.equal(Agents.applyAction(world,engineState,action("agent_interact","raid-deferred-interact",{
  agentId:agent.id,interaction:"inspect_offers"
 }),2,{}).accepted,false);
 const result=Agents.tick(world,engineState,3,{cancelRaid:()=>{calls++;return {cancelled:true,operationId:"raid-deferred-op"};}});
 assert.equal(result.expiredAgents,1);assert.equal(calls,2);
 assert.equal(agent.status,"ended");assert.equal(agent.cleanupPending,false);
 assert.equal(agent.eventUnavailable,false);assert.equal(agent.roster,undefined);
});

test("agent_update termination uses the same cleanup adapter and rejected updates do not mutate",()=>{
 const {world,engineState}=fixture(),template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 Agents.applyAction(world,engineState,action("agent_create","raid-update",{
  agentId:"raid-update",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:8,memberTemplateIds:["soldier-template"]
 }),1,{getUnit:()=>template,dispatchRaid:()=>({ok:true,expeditionId:"raid-update-exp",operationId:"raid-update-op"})});
 const agent=Agents.ensure(world).records.find(item=>item.id==="raid-update");
 const initialPublicDescription=agent.publicDescription;
 const rejected=Agents.applyAction(world,engineState,action("agent_update","raid-update-invalid",{
  agentId:agent.id,status:"ended",publicDescription:"The entire world is a simulation."
 }),2,{cancelRaid:()=>{throw new Error("must not cancel an invalid update");}});
 assert.equal(rejected.accepted,false);assert.equal(agent.status,"deployed");
 assert.equal(agent.publicDescription,initialPublicDescription);assert.equal(agent.cleanupPending,false);
 let calls=0;
 const updated=Agents.applyAction(world,engineState,action("agent_update","raid-update-valid",{
  agentId:agent.id,status:"ended",publicDescription:"The divine envoy has withdrawn."
 }),2,{cancelRaid:()=>{calls++;return {cancelled:false,deferred:true,reason:"battle_or_assault_settlement_in_progress"};}});
 assert.equal(updated.accepted,true);assert.equal(updated.cleanupPending,true);assert.equal(calls,1);
 assert.equal(agent.status,"deployed");assert.equal(agent.publicDescription,"The divine envoy has withdrawn.");
 assert.equal(agent.eventUnavailable,true);
});

test("explicit raid termination fails closed when the scheduler cleanup adapter is unavailable",()=>{
 const {world,engineState}=fixture(),template={id:"soldier-template",name:"Divine Scout",rank:"B",hp:50,maxHp:50,damage:8,role:"ranged",size:1};
 Agents.applyAction(world,engineState,action("agent_create","raid-no-adapter",{
  agentId:"raid-no-adapter",agentKind:"raiding_party",tileId:"tile-a",targetSiteId:"site-b",
  sourceEventId:"event-1",endDay:8,memberTemplateIds:["soldier-template"]
 }),1,{getUnit:()=>template,dispatchRaid:()=>({ok:true,expeditionId:"raid-no-adapter-exp",operationId:"raid-no-adapter-op"})});
 const agent=Agents.ensure(world).records.find(item=>item.id==="raid-no-adapter");
 const result=Agents.applyAction(world,engineState,action("agent_end","raid-no-adapter-end",{agentId:agent.id}),2,{});
 assert.equal(result.accepted,false);assert.equal(agent.status,"deployed");assert.equal(agent.cleanupPending,false);
});

test("rival objectives and Alchemy opportunities influence existing scheduler decisions",()=>{
 const {world,engineState,party}=fixture();
 world.expeditions.scheduler.rivalDemonLords=[{id:"rival-1",status:"active"}];
 const rival=Agents.applyAction(world,engineState,action("strategic_direction","rival-war",{
  directiveId:"rival-directive",sourceEventId:"event-1",direction:"rival_objective",targetType:"rival",targetId:"rival-1",
  mission:"divine_war",strength:30,endDay:6
 }),1,{});
 assert.equal(rival.accepted,true);
 assert.ok(Agents.getMissionBias(world,"rival","rival-1","divine_war",2)>1);
 const invalid=Agents.applyAction(world,engineState,action("strategic_direction","rival-invalid",{
  directiveId:"rival-invalid",sourceEventId:"event-1",direction:"rival_objective",targetType:"rival",targetId:"rival-1",
  mission:"rewrite_victory_rules",strength:30,endDay:6
 }),1,{});
 assert.equal(invalid.accepted,false);
 const motivation=Agents.applyAction(world,engineState,action("strategic_direction","motivation",{
  directiveId:"motivation-directive",sourceEventId:"event-1",direction:"adventurer_motivation",targetType:"party",targetId:"party-1",
  mission:"looting",strength:20,endDay:6
 }),1,{});
 assert.equal(motivation.accepted,true);
 assert.equal(party.worldGoals.primaryGoal,"looting");
 assert.ok(Agents.getMissionBias(world,"party","party-1","looting",2)>1);
 const alchemy=Agents.applyAction(world,engineState,action("strategic_direction","alchemy",{
  directiveId:"alchemy-directive",sourceEventId:"event-1",direction:"alchemy_opportunity",targetType:"character",targetId:"player",
  recipeId:"existing-recipe",publicText:"A rare recipe has been revealed.",strength:20,endDay:6
 }),1,{getRecipe:id=>id==="existing-recipe"?{id}:null});
 assert.equal(alchemy.accepted,true);
 assert.equal(Agents.publicAlchemyOpportunities(world,2).length,1);
 const religion=Agents.applyAction(world,engineState,action("strategic_direction","religion",{
  directiveId:"religion-directive",sourceEventId:"event-1",direction:"religion",targetType:"world",targetId:"world",
  publicText:"A vision appears above the old temples.",endDay:6
 }),1,{});
 assert.equal(religion.accepted,true);
 assert.equal(Agents.publicReligiousMessages(world,2)[0].publicText,"A vision appears above the old temples.");
 const unsafeReligion=Agents.applyAction(world,engineState,action("strategic_direction","unsafe-religion",{
  directiveId:"unsafe-religion",sourceEventId:"event-1",direction:"religion",targetType:"world",targetId:"world",
  publicText:"The benevolent angel is the evil god.",endDay:6
 }),1,{});
 assert.equal(unsafeReligion.accepted,false);
});
test("prophecies and messenger text cannot disclose protected human lore",()=>{
 const {world,engineState}=fixture();
 const prophecy=Agents.applyAction(world,engineState,action("strategic_direction","secret-prophecy",{
  directiveId:"secret-prophecy",sourceEventId:"event-1",direction:"prophecy",targetType:"world",targetId:"world",
  publicText:"The benevolent angel is actually the evil god.",hiddenTruth:"Private.",endDay:5
 }),1,{});
 assert.equal(prophecy.accepted,false);
 assert.match(prophecy.reason,/protected_human_lore/);
 const messenger=Agents.applyAction(world,engineState,action("agent_create","secret-messenger",{
  agentId:"secret-messenger",agentKind:"messenger",tileId:"tile-a",sourceEventId:"event-1",endDay:5,
  message:"This war is only a game."
 }),1,{});
 assert.equal(messenger.accepted,false);
 assert.match(messenger.reason,/protected_human_lore/);
});
test("world pacing directives influence bounded mission selection globally",()=>{
 const {world,engineState}=fixture();
 const result=Agents.applyAction(world,engineState,action("strategic_direction","pacing",{
  directiveId:"pacing-directive",sourceEventId:"event-1",direction:"world_pacing",
  targetType:"world",targetId:"world",mission:"exploration",strength:20,endDay:6
 }),1,{});
 assert.equal(result.accepted,true);
 assert.ok(Agents.getMissionBias(world,"party","party-1","exploration",2)>1);
 assert.equal(Agents.getMissionBias(world,"party","party-1","looting",2),1);
});
test("same-day event cancellation immediately hides agents and blocks their interactions and effects",()=>{
 const {world,engineState}=fixture();
 Agents.applyAction(world,engineState,action("divine_effect_create","same-day-effect",{
  effectId:"same-day-effect",sourceEventId:"event-1",profileId:"power_blessing_minor",
  targetType:"territory",targetId:"tile-a",endDay:9
 }),1,{});
 Agents.applyAction(world,engineState,action("agent_create","same-day-messenger",{
  agentId:"same-day-messenger",agentKind:"messenger",tileId:"tile-a",sourceEventId:"event-1",
  endDay:9,message:"A warning."
 }),1,{});
 world.dungeonMaster.events[0].status="cancelled";
 assert.equal(Agents.publicAgents(world,1).length,0);
 assert.equal(Agents.getCombatants(world,{battleTileId:"tile-a"},1).attacker.length,0);
 assert.equal(Agents.applyAction(world,engineState,action("agent_interact","same-day-read",{
  agentId:"same-day-messenger",interaction:"receive_message"
 }),1,{}).accepted,false);
 assert.equal(Agents.getBattleModifiers(world,{battleTileId:"tile-a"},1).attackerPower,1);
});
test("strategic direction can influence only bounded existing party goals and rejects arbitrary objectives",()=>{
 const {world,engineState,party}=fixture();
 const result=Agents.applyAction(world,engineState,action("strategic_direction","party-goal",{
  directiveId:"directive-1",sourceEventId:"event-1",direction:"adventurer_motivation",targetType:"party",targetId:"party-1",
  mission:"vengeance",strength:30,endDay:6
 }),1,{});
 assert.equal(result.accepted,true);
 assert.equal(party.worldGoals.primaryGoal,"vengeance");
 assert.ok(Agents.getMissionBias(world,"party","party-1","vengeance",2)>1);
 const invalid=Agents.applyAction(world,engineState,action("strategic_direction","bad-goal",{
  directiveId:"directive-2",direction:"arbitrary_code",targetType:"party",targetId:"party-1",
  mission:"anything",strength:100,endDay:6
 }),1,{});
 assert.equal(invalid.accepted,false);
});


test("targeted Adventurer motivation focuses only on a dungeon already known to its country",()=>{
 const {world,engineState}=fixture();
 world.expeditions.scheduler.dungeonSites[0].ownerDemonLordId="rival-2";
 const result=Agents.applyAction(world,engineState,action("strategic_direction","known-site-focus",{
  directiveId:"known-site-focus",sourceEventId:"event-1",direction:"adventurer_motivation",
  targetType:"party",targetId:"party-1",targetSiteId:"site-b",mission:"dungeon_clear",
  strength:30,endDay:7
 }),1,{
  getKnownDungeon:(siteId,countryId)=>siteId==="site-b"&&countryId==="undefined"
   ?{id:"site-b",ownerDemonLordId:"rival-2"}:{id:"site-b",ownerDemonLordId:"rival-2"}
 });
 assert.equal(result.accepted,true,JSON.stringify(result));
 assert.ok(Agents.getTargetBias(world,"party","party-1","dungeon_clear","site-b","rival-2",2)>0);
 assert.ok(Agents.getTargetBias(world,"party","party-1","dungeon_clear","other-site","other-lord",2)<0);
 const unknown=Agents.applyAction(world,engineState,action("strategic_direction","unknown-site-focus",{
  directiveId:"unknown-site-focus",sourceEventId:"event-1",direction:"adventurer_motivation",
  targetType:"party",targetId:"party-1",targetSiteId:"hidden-site",mission:"dungeon_clear",
  strength:20,endDay:7
 }),1,{getKnownDungeon:()=>null});
 assert.equal(unknown.accepted,false);
});

test("party rivalry creates reciprocal expiring vendettas and changes existing hunt decisions",()=>{
 const {world,engineState,party}=fixture();
 const registry=engineState.world.order.namedAdventurers;
 const rivalParty={id:"party-2",status:"active",memberIds:[]};
 registry.parties["party-2"]=rivalParty;
 world.dungeonMaster.interests.push({targetType:"party",targetId:"party-2",status:"active",expiresDay:10,chainId:"c"});
 const result=Agents.applyAction(world,engineState,action("strategic_direction","party-rivalry",{
  directiveId:"party-rivalry",sourceEventId:"event-1",direction:"party_rivalry",
  targetType:"party",targetId:"party-1",rivalPartyId:"party-2",strength:30,endDay:7
 }),1,{});
 assert.equal(result.accepted,true,JSON.stringify(result));
 assert.ok(party.vendettas.some(item=>item.targetId==="party-2"&&item.directiveId==="party-rivalry"));
 assert.ok(rivalParty.vendettas.some(item=>item.targetId==="party-1"&&item.directiveId==="party-rivalry"));
 assert.ok(Agents.getMissionBias(world,"party","party-1","demon_party_hunt",2)>1);
 assert.ok(Agents.getMissionBias(world,"party","party-2","demon_party_hunt",2)>1);
 Agents.tick(world,engineState,8,{});
 assert.equal(party.vendettas.some(item=>item.directiveId==="party-rivalry"),false);
 assert.equal(rivalParty.vendettas.some(item=>item.directiveId==="party-rivalry"),false);
});

test("rival Demon Lord objectives select a named living opponent and expire cleanly",()=>{
 const {world,engineState}=fixture();
 const first={id:"rival-1",status:"active",hp:100,maxHp:100};
 const second={id:"rival-2",status:"active",hp:100,maxHp:100};
 world.expeditions.scheduler.rivalDemonLords=[first,second];
 const result=Agents.applyAction(world,engineState,action("strategic_direction","rival-target-objective",{
  directiveId:"rival-target-objective",sourceEventId:"event-1",direction:"rival_objective",
  targetType:"rival",targetId:"rival-1",objectiveTargetId:"rival-2",mission:"divine_war",
  strength:30,endDay:7
 }),1,{getDemonLordById:id=>id==="rival-2"?second:null});
 assert.equal(result.accepted,true,JSON.stringify(result));
 assert.equal(first.dungeonMasterObjective.targetDemonLordId,"rival-2");
 assert.ok(Agents.getMissionBias(world,"rival","rival-1","divine_war",2)>1);
 Agents.tick(world,engineState,8,{});
 assert.equal(first.dungeonMasterObjective,undefined);
 const invalid=Agents.applyAction(world,engineState,action("strategic_direction","dead-objective",{
  directiveId:"dead-objective",sourceEventId:"event-1",direction:"rival_objective",
  targetType:"rival",targetId:"rival-1",objectiveTargetId:"rival-dead",mission:"divine_war",endDay:7
 }),1,{getDemonLordById:()=>null});
 assert.equal(invalid.accepted,false);
});

test("political pressure targets an existing country and exposes only live bounded diplomacy directives",()=>{
 const {world,engineState}=fixture();
 const registry=registryForTest(engineState);
 registry.countries=registry.countries||{};
 registry.countries["country-1"]={id:"country-1",name:"Test Country"};
 const valid=Agents.applyAction(world,engineState,action("strategic_direction","pressure-1",{
  directiveId:"pressure-1",direction:"political_pressure",targetType:"country",targetId:"country-1",
  diplomaticAction:"trade_agreement",sourceEventId:"event-1",endDay:8,strength:27
 }),1,{});
 assert.equal(valid.accepted,true);
 assert.deepEqual(Agents.getPoliticalPressureModifiers(world,2),[{
  directiveId:"pressure-1",countryId:"country-1",diplomaticAction:"trade_agreement",
  strength:27,startDay:1,endDay:8
 }]);
 const invalid=Agents.applyAction(world,engineState,action("strategic_direction","pressure-invalid",{
  directiveId:"pressure-invalid",direction:"political_pressure",targetType:"country",targetId:"country-1",
  diplomaticAction:"declare_war",sourceEventId:"event-1",endDay:8,strength:30
 }),1,{});
 assert.equal(invalid.accepted,false);
 assert.match(invalid.reason,/unsupported_political_diplomacy_action/);
 assert.deepEqual(Agents.getPoliticalPressureModifiers(world,9),[]);
 world.dungeonMaster.events[0].status="cancelled";
 assert.deepEqual(Agents.getPoliticalPressureModifiers(world,2),[]);
});
