const test=require("node:test");
const assert=require("node:assert/strict");
require("../dungeon-master-public-text.js");
const DM=require("../dungeon-master-system.js");

function fixture(){
  const engineState={
    player:{id:"player",name:"The Demon Lord",status:"active",hp:100,level:1},
    vassals:[{id:"vassal-guard",name:"Vassal Guard",status:"loyal",hp:70,maxHp:70,level:8,race:"Oni"}],
    world:{order:{namedAdventurers:{
      storyCharacters:{vlad_soara:"story-vlad-soara",leon_kennedy:"story-leon-kennedy"},
      adventurers:{
        "story-vlad-soara":{id:"story-vlad-soara",name:"Vlad Soara",storyCharacterKey:"vlad_soara",status:"active",hp:100,level:1,overallRank:"F"},
        "story-leon-kennedy":{id:"story-leon-kennedy",name:"Leon Kennedy",storyCharacterKey:"leon_kennedy",status:"active",hp:100,level:1,overallRank:"F"},
        "ordinary-hunter":{id:"ordinary-hunter",name:"Ordinary Hunter",status:"active",hp:80,level:12,overallRank:"C",fame:20,partyId:"party-blue"}
      },
      governmentHeads:{},
      parties:{
        "party-blue":{id:"party-blue",name:"Blue Party",status:"active",countryId:"order-country",memberIds:["ordinary-hunter"],fame:10,renown:5,reputation:55}
      },
      countries:{
        "order-country":{id:"order-country",name:"Order Country",factionAlignment:"order",currentPopulation:500000,territoryCount:100,intelTreasury:4,intelSilver:25,intelCopper:800,guildCount:2,lastGuildIncomeDay:30,leaderId:null}
      }
    }}}
  };
  const world={
    seed:123,
    expeditions:{
      parties:{"expedition-1":{id:"expedition-1",kind:"npc",name:"A travelling party",status:"in_transit",mission:"exploration",partyId:"party-blue",destinationTileId:"tile-2"}},
      events:[{id:"route-event-1",type:"arrival",day:31,expeditionId:"expedition-1"}],
      scheduler:{
        rivalDemonLords:[{id:"rival-lord-1",name:"Rival Lord",status:"active",hp:100,level:25,overallRank:"A"}],
        dungeonSites:[{id:"site-1",tileId:"tile-1",name:"Old Keep",rank:"C",terrain:"forest",ownerCountryId:"order-country",ownerFaction:"order",resourceImpact:20,xpZone:false,lootPotential:60,publicKnowledge:true,knownToCountryIds:["order-country"],floorCount:3,trapCount:2}],
        pendingOperations:{"raid-operation-1":{id:"raid-operation-1",type:"dungeon_raid",mission:"dungeon_clear",status:"in_transit",partyId:"party-blue",targetSiteId:"site-1"}},
        history:[{id:"raid-history-1",type:"party_dispatched",day:29,summary:"A party left for a known dungeon."}]
      }
    },
    wars:{records:{"war-1":{id:"war-1",kind:"human_human",status:"active",declaredDay:12,attacker:{countryId:"order-country"},defender:{countryId:"neutral-country"}}}}
  };
  return {world,engineState};
}
function action(type,fields={}){return {type,...fields};}

test("ensure adds one namespaced state to an old world and initializes faction-neutral defaults",()=>{
  const world={seed:1,territories:20};
  const state=DM.ensure(world,{day:1});
  assert.equal(world.dungeonMaster,state);
  assert.equal(state.version,DM.VERSION);
  assert.equal(state.lore.primerVersion,DM.LORE_PRIMER_VERSION);
  assert.equal(state.lore.initializationStatus,"pending");
  assert.equal(state.lore.initializedAtDay,null);
  assert.equal(DM.getFavor(world,"character","story-vlad-soara"),50);
  assert.equal(DM.getFavor(world,"party","party-blue"),50);
  assert.ok(state.personality.sadistic>0);
  assert.ok(state.personality.manipulative>0);
  assert.equal(state.review.lastTickDay,1);
  assert.equal(world.territories,20);
});

test("the day-30 review is due only at 30-day boundaries and candidates stay bounded",()=>{
  const {world,engineState}=fixture();
  assert.equal(DM.dueReviewDay(29),false);
  assert.equal(DM.dueReviewDay(30),true);
  assert.equal(DM.dueReviewDay(31),false);
  const context=DM.buildReviewContext(world,engineState,30,88,"review-30");
  assert.equal(context.event,"world_review");
  assert.equal(context.firstReview,true);
  assert.equal(context.lorePrimerVersion,DM.LORE_PRIMER_VERSION);
  assert.ok(context.allowedTargets.characters.includes("player"));
  assert.ok(context.allowedTargets.characters.includes("story-vlad-soara"));
  assert.ok(context.allowedTargets.characters.includes("story-leon-kennedy"));
  assert.equal(context.allowedTargets.characters.includes("ordinary-hunter"),false,
    "a generated Adventurer is only a candidate until the god explicitly marks an interest");
  assert.equal(context.allowedTargets.characters.includes("rival-lord-1"),false);
  assert.equal(context.allowedTargets.parties.includes("party-blue"),false);
  assert.ok(context.world.eligibleCharacters.some(member=>member.id==="player"));
  assert.ok(context.world.eligibleCharacters.some(member=>member.id==="story-vlad-soara"));
  assert.ok(context.world.eligibleCharacters.some(member=>member.id==="story-leon-kennedy"));
  assert.equal(context.world.eligibleCharacters.some(member=>member.id==="ordinary-hunter"),false);
  assert.ok(context.world.characterCandidates.some(member=>member.id==="ordinary-hunter"));
  assert.ok(context.world.characterCandidates.some(member=>member.id==="rival-lord-1"));
  assert.ok(context.world.characterCandidates.some(member=>member.id==="vassal-guard"));
  assert.ok(context.world.partyCandidates.some(party=>party.id==="party-blue"));
  assert.equal(context.allowedTargets.characters.includes("vassal-guard"),false);
  assert.ok(context.interestCandidates.characters.includes("ordinary-hunter"));
  assert.ok(context.interestCandidates.characters.includes("rival-lord-1"));
  assert.ok(context.interestCandidates.characters.includes("vassal-guard"));
  assert.equal(context.world.dungeonSites.length,1);
  assert.equal(context.world.dungeonSites[0].rank,"C");
  assert.equal(context.world.dungeonSites[0].tileId,"tile-1");
  assert.ok(context.interestCandidates.parties.includes("party-blue"));
  assert.equal(context.world.canonicalStoryCharacters.length,2);
  assert.equal(context.world.countries[0].population,500000);
  assert.equal(context.world.countries[0].monthlyIncomeCopperValue,375000);
  assert.equal(context.world.countries[0].monthlyIncomeGoldEquivalent,3.75);
  assert.equal(context.world.countries[0].guildIncomeShareCopper,18750);
  assert.equal(context.world.countries[0].countryIncomeShareCopper,356250);
  assert.equal(context.world.countries[0].incomeIntervalDays,30);
  assert.deepEqual(context.world.countries[0].treasury,{gold:4,silver:25,copper:800});
  assert.equal(context.world.countries[0].guildCount,2);
  assert.equal(context.world.countries[0].lastGuildIncomeDay,30);
  assert.equal(context.world.totalPopulation,500000);
  assert.equal(context.world.factionPopulation.order,500000);
  assert.equal(context.world.activeExpeditions[0].id,"expedition-1");
  assert.equal(context.world.pendingOperations[0].id,"raid-operation-1");
  assert.equal(context.world.activeWars[0].id,"war-1");
  assert.ok(context.world.recentWorldActivity.length>0);
  assert.ok(context.world.characterCandidates.length<=DM.CONFIG.maxCharacterCandidates+2+DM.CONFIG.maxCountryCandidates+1+DM.CONFIG.maxVassalCandidates);
  assert.ok(context.world.partyCandidates.length<=DM.CONFIG.maxPartyCandidates);
});

test("one logical review request is created per due day and fallback does not mark AI success",()=>{
  const {world,engineState}=fixture();
  assert.equal(DM.beginReview(world,engineState,29,85).status,"not_due");
  const started=DM.beginReview(world,engineState,30,88);
  assert.equal(started.status,"ready");
  assert.equal(started.requestId,"dungeon-master-world-review-day-30");
  assert.equal(DM.beginReview(world,engineState,30,88).status,"in_flight");
  const completed=DM.fallbackReview(world,engineState,started.requestId,30,"Provider offline.");
  assert.equal(completed.status,"completed_fallback");
  assert.equal(completed.accepted,1,"the scripted fallback must pass its safe observation through the normal action validator");
  assert.equal(world.dungeonMaster.memory.length,1);
  assert.equal(world.dungeonMaster.memory[0].kind,"observation");
  assert.equal(world.dungeonMaster.memory[0].importance,1);
  assert.match(world.dungeonMaster.memory[0].text,/Day 30: the god observed/);
  assert.equal(world.dungeonMaster.review.requests[started.requestId].fallback,true);
  assert.equal(world.dungeonMaster.review.lastAttemptedDay,30);
  assert.equal(world.dungeonMaster.review.lastResolvedDay,30);
  assert.equal(world.dungeonMaster.review.lastSuccessfulDay,0);
  assert.equal(world.dungeonMaster.lore.initializationStatus,"pending");
  assert.equal(DM.beginReview(world,engineState,30,88).status,"already_resolved");
  assert.equal(world.dungeonMaster.review.history.length,1);
  DM._resetInFlightForTests();
});

test("an interrupted pending review recovers through fallback instead of resubmitting the provider request",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,60,178);
  assert.equal(started.status,"ready");
  DM._resetInFlightForTests();
  const recovery=DM.beginReview(world,engineState,60,178);
  assert.equal(recovery.status,"recovery_required");
  const result=DM.fallbackReview(world,engineState,recovery.requestId,60,"Recovered pending request.");
  assert.equal(result.status,"completed_fallback");
  assert.equal(result.accepted,1);
  assert.equal(world.dungeonMaster.review.lastSuccessfulDay,0);
  assert.equal(DM.beginReview(world,engineState,60,178).status,"already_resolved");
});

test("scripted fallback remains deterministic and uses the memory action when no safe event target exists",()=>{
  const {world,engineState}=fixture();
  const first=DM.scriptedFallbackActions(world,30,engineState);
  const second=DM.scriptedFallbackActions(world,30,engineState);
  assert.deepEqual(first,second);
  assert.equal(first.length,1);
  assert.equal(first[0].type,"memory_add");
  assert.equal(first[0].kind,"observation");
  assert.equal(first[0].provenance.source,"scripted_fallback");
  assert.ok(first[0].text.length<=DM.CONFIG.maxMemoryTextLength);
  assert.match(first[0].text,/the god observed/i);
});

test("scripted fallback occasionally creates only a small validator-routed Neutral prosperity event",()=>{
  const {world,engineState}=fixture();
  world.seed=14;
  world.countries={countries:[
    {id:"neutral-safe-country",name:"Neutral Safe Country",factionAlignment:"neutral",population:{neutral:1000}}
  ]};
  engineState.world.order.namedAdventurers.countries["neutral-safe-country"]={
    id:"neutral-safe-country",name:"Neutral Safe Country",currentPopulation:1000
  };
  const first=DM.scriptedFallbackActions(world,30,engineState);
  const second=DM.scriptedFallbackActions(world,30,engineState);
  assert.deepEqual(first,second);
  assert.equal(first.length,2);
  assert.equal(first[1].type,"event_create");
  assert.equal(first[1].category,"prosperity");
  assert.equal(first[1].provenance.source,"scripted_fallback");
  assert.equal(first[1].effects.type,"income_modifier");
  assert.equal(first[1].effects.modifiers[0].countryId,"neutral-safe-country");
  assert.equal(first[1].effects.modifiers[0].modifierPercent,5);
  assert.equal(first[1].endDay,59);

  const started=DM.beginReview(world,engineState,30,88);
  const completed=DM.fallbackReview(world,engineState,started.requestId,30,"Provider offline.");
  assert.equal(completed.status,"completed_fallback");
  assert.equal(completed.accepted,2);
  const event=world.dungeonMaster.events.find(item=>item.id==="dm-fallback-prosperity-day-30");
  assert.equal(event.provenance.source,"scripted_fallback");
  assert.equal(event.effects.modifiers[0].modifierPercent,5);
  assert.equal(world.dungeonMaster.review.lastSuccessfulDay,0);
});

test("scripted fallback proposals still pass the ordinary event validator and reject invalid targets",()=>{
  const {world,engineState}=fixture();
  world.seed=14;
  world.countries={countries:[
    {id:"neutral-safe-country",name:"Neutral Safe Country",factionAlignment:"neutral"}
  ]};
  engineState.world.order.namedAdventurers.countries["neutral-safe-country"]={
    id:"neutral-safe-country",name:"Neutral Safe Country",currentPopulation:1000
  };
  const started=DM.beginReview(world,engineState,30,88);
  const actions=DM.scriptedFallbackActions(world,30,engineState);
  const invalidEvent=actions.find(action=>action.type==="event_create");
  assert.ok(invalidEvent);
  invalidEvent.targetCountryIds=["country-that-does-not-exist"];
  const rejected=DM.applyReview(world,engineState,started.requestId,{actions:[invalidEvent]},{
    fallback:true,day:30,fallbackReason:"Provider unavailable."
  });
  assert.equal(rejected.status,"completed_fallback");
  assert.equal(rejected.accepted,0);
  assert.equal(rejected.rejected,1);
  assert.equal(world.dungeonMaster.events.some(event=>event.id===invalidEvent.eventId),false);
  assert.ok(world.dungeonMaster.audit.some(entry=>
    entry.requestId===started.requestId&&entry.status==="rejected"&&entry.reason==="invalid_event_targets"));
});

test("scripted fallback low-risk events and provenance survive save/load without duplicate application",()=>{
  const {world,engineState}=fixture();
  world.seed=14;
  world.countries={countries:[
    {id:"neutral-safe-country",name:"Neutral Safe Country",factionAlignment:"neutral"}
  ]};
  engineState.world.order.namedAdventurers.countries["neutral-safe-country"]={
    id:"neutral-safe-country",name:"Neutral Safe Country",currentPopulation:1000
  };
  const started=DM.beginReview(world,engineState,30,88);
  const completed=DM.fallbackReview(world,engineState,started.requestId,30,"Provider offline.");
  assert.equal(completed.accepted,2);
  const restored=JSON.parse(JSON.stringify(world));
  const persistedEvent=restored.dungeonMaster.events.find(event=>event.id==="dm-fallback-prosperity-day-30");
  assert.ok(persistedEvent);
  assert.equal(persistedEvent.provenance.source,"scripted_fallback");
  assert.equal(restored.dungeonMaster.memory[0].source,"scripted_fallback");
  assert.equal(DM.getIncomeModifiers(restored,30).find(item=>item.countryId==="neutral-safe-country")?.modifierPercent,5);
  const retry=DM.fallbackReview(restored,engineState,started.requestId,30,"Duplicate recovery attempt.");
  assert.equal(retry.applied,false);
  assert.equal(restored.dungeonMaster.events.filter(event=>event.id==="dm-fallback-prosperity-day-30").length,1);
});

test("scripted fallback never targets ORDER or Chaos and suppresses overlapping income templates",()=>{
  const {world,engineState}=fixture();
  world.seed=14;
  world.countries={countries:[
    {id:"order-safe-country",name:"Order Country",factionAlignment:"order"},
    {id:"chaos-safe-country",name:"Chaos Country",factionAlignment:"chaos"}
  ]};
  engineState.world.order.namedAdventurers.countries["order-safe-country"]={id:"order-safe-country"};
  engineState.world.order.namedAdventurers.countries["chaos-safe-country"]={id:"chaos-safe-country"};
  const actions=DM.scriptedFallbackActions(world,30,engineState);
  assert.equal(actions.length,1);
  assert.equal(actions.some(action=>action.type==="event_create"),false);

  world.countries.countries.push({id:"neutral-safe-country",name:"Neutral Country",factionAlignment:"neutral"});
  engineState.world.order.namedAdventurers.countries["neutral-safe-country"]={id:"neutral-safe-country"};
  world.dungeonMaster.events=[{
    id:"existing-income-event",status:"active",startDay:1,endDay:60,
    effects:{type:"income_modifier",modifiers:[{countryId:"neutral-safe-country",modifierPercent:8}]}
  }];
  const suppressed=DM.scriptedFallbackActions(world,30,engineState);
  assert.equal(suppressed.length,1);
  assert.equal(suppressed.some(action=>action.type==="event_create"),false);
});

test("valid review actions update individual favor, explicit interests, objectives, memory and story records",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,30,88);
  const result=DM.applyReview(world,engineState,started.requestId,{
    summary:"The god has found several interesting individuals.",
    actions:[
      action("favor_adjust",{targetType:"character",targetId:"story-vlad-soara",delta:12,reason:"Displayed unexpected courage.",sourceEventId:"world-event-17"}),
      action("interest_add",{targetType:"party",targetId:"party-blue",chainId:"blue-rivalry",reason:"Watch the party's rivalry.",expiresDay:90}),
      action("objective_add",{title:"Follow the blue party",summary:"Observe its next major expedition.",targetIds:["party-blue"],expiresDay:120}),
      action("memory_add",{text:"The blue party values difficult challenges.",kind:"insight",importance:2,targetType:"party",targetId:"party-blue"}),
      action("story_record",{title:"A promising rivalry",summary:"The blue party may become a useful rival.",status:"active",targetIds:["party-blue"]})
    ]
  },{day:30});
  assert.equal(result.status,"completed_ai");
  assert.equal(result.accepted,5);
  assert.equal(result.rejected,0);
  assert.equal(DM.getFavor(world,"character","story-vlad-soara"),62);
  assert.equal(world.dungeonMaster.favor.targets["character:story-vlad-soara"].sourceEventId,"world-event-17");
  assert.equal(DM.getFavor(world,"character","story-leon-kennedy"),50);
  assert.equal(DM.getFavor(world,"party","party-blue"),50);
  assert.equal(world.dungeonMaster.interests[0].expiresDay,90);
  assert.equal(world.dungeonMaster.objectives[0].status,"active");
  assert.equal(world.dungeonMaster.memory.length,1);
  assert.equal(world.dungeonMaster.storyRecords.length,1);
  assert.equal(world.dungeonMaster.lore.initializationStatus,"installed");
  assert.equal(world.dungeonMaster.lore.initializedAtDay,30);
  assert.equal(world.dungeonMaster.review.lastSuccessfulDay,30);
});

test("the validator rejects unknown targets, unbounded values, unsupported actions and malformed target kinds",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,30,88);
  const result=DM.applyReview(world,engineState,started.requestId,{
    summary:"Invalid proposals.",
    actions:[
      action("favor_adjust",{targetType:"faction",targetId:"order",delta:15,reason:"Faction preference is forbidden."}),
      action("favor_adjust",{targetType:"character",targetId:"story-vlad-soara",delta:90,reason:"Too much."}),
      action("favor_adjust",{targetType:"character",targetId:"ordinary-hunter",delta:5,reason:"A candidate is not yet eligible."}),
      action("objective_add",{title:"Unmarked candidate",summary:"This must be rejected.",targetIds:["ordinary-hunter"]}),
      action("interest_add",{targetType:"character",targetId:"unknown-id",chainId:"x",reason:"Unknown.",expiresDay:40}),
      action("interest_add",{targetType:"character",targetId:"ordinary-hunter",chainId:"no-expiry",reason:"No lifecycle."}),
      action("create_disaster",{targetId:"order-city",severity:100}),
      action("memory_add",{text:"Long memory is allowed to be truncated.",kind:"insight",importance:4}),
      action("memory_add",{text:"An unauthorized target reference must be rejected.",kind:"insight",importance:2,targetType:"character",targetId:"ordinary-hunter"})
    ]
  },{day:30});
  assert.equal(result.accepted,0);
  assert.equal(result.rejected,9);
  assert.equal(DM.getFavor(world,"character","story-vlad-soara"),50);
  assert.equal(world.dungeonMaster.interests.length,0);
  assert.equal(world.dungeonMaster.memory.length,0);
  assert.ok(world.dungeonMaster.audit.some(entry=>entry.status==="rejected"));
});

test("interest and objective expiry is deterministic and does not issue additional reviews",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,30,88);
  const created=DM.applyReview(world,engineState,started.requestId,{actions:[
    action("interest_add",{targetType:"character",targetId:"ordinary-hunter",chainId:"short",reason:"Short watch.",expiresDay:31}),
    action("objective_add",{title:"Short objective",summary:"End soon.",targetIds:["ordinary-hunter"],expiresDay:31})
  ]},{day:30});
  assert.equal(created.accepted,2,JSON.stringify(created.results));
  const day31=DM.tick(world,31);
  assert.equal(day31.expiredInterests,0);
  assert.equal(day31.expiredObjectives,0);
  const day32=DM.tick(world,32);
  assert.equal(day32.expiredInterests,1);
  assert.equal(day32.expiredObjectives,1);
  assert.equal(world.dungeonMaster.interests[0].status,"expired");
  assert.equal(world.dungeonMaster.objectives[0].status,"expired");
  assert.equal(DM.dueReviewDay(32),false);
});

test("battle eligibility includes the player, matching canonical story identity, and active explicit interests only",()=>{
  const {world,engineState}=fixture();
  DM.ensure(world,{day:30});
  const story=engineState.world.order.namedAdventurers.adventurers["story-vlad-soara"];
  const impostor={id:"ordinary-hunter",name:"Vlad Soara",storyCharacterKey:"vlad_soara",status:"active",hp:100};
  assert.equal(DM.isCanonicalStoryCharacter(engineState,story),true);
  assert.equal(DM.isCanonicalStoryCharacter(engineState,impostor),false);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{id:"player"}]},30).eligible,true);
  assert.equal(DM.buildBattleEligibility(world,engineState,{defenderMembers:[story]},30).eligible,true);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{...story,hp:0}]},30).eligible,false);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[impostor]},30).eligible,false);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{id:"ordinary-hunter"}]},30).eligible,false);

  let started=DM.beginReview(world,engineState,30,88);
  DM.applyReview(world,engineState,started.requestId,{actions:[
    action("interest_add",{targetType:"character",targetId:"ordinary-hunter",chainId:"obsession",reason:"Track this hunter.",expiresDay:40}),
    action("interest_add",{targetType:"character",targetId:"vassal-guard",chainId:"vassal-mission",reason:"Track this Vassal.",expiresDay:40}),
    action("interest_add",{targetType:"party",targetId:"party-blue",chainId:"contract",reason:"Track this party.",expiresDay:40})
  ]},{day:30});
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{id:"ordinary-hunter"}]},31).eligible,true);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{id:"vassal-proxy",vassalId:"vassal-guard",status:"active",hp:70}]},31).eligible,true);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerPartyId:"party-blue",attackerMembers:[]},31).eligible,true);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerMembers:[{id:"ordinary-hunter"}]},41).eligible,false);
  assert.equal(DM.buildBattleEligibility(world,engineState,{attackerPartyId:"party-blue",attackerMembers:[]},41).eligible,false);
});

test("faction-only participation does not create battle eligibility and canonical matching is registry-based",()=>{
  const {world,engineState}=fixture();
  const neutralParty={id:"party-blue",faction:"order"};
  assert.equal(DM.buildBattleEligibility(world,engineState,{
    attackerPartyId:neutralParty.id,attackerParty:neutralParty,attackerMembers:[{id:"ordinary-hunter",faction:"order",partyId:"party-blue"}]
  },20).eligible,false);
  const staleIdentity={id:"story-vlad-soara",name:"Vlad Soara",storyCharacterKey:"leon_kennedy",status:"active",hp:100};
  assert.equal(DM.isCanonicalStoryCharacter(engineState,staleIdentity),false);
});

test("save/load JSON round-trips the namespaced state and old state receives only additive defaults",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,30,88);
  DM.applyReview(world,engineState,started.requestId,{actions:[
    action("favor_adjust",{targetType:"character",targetId:"story-leon-kennedy",delta:5,reason:"A brave choice."})
  ]},{day:30});
  const restored=JSON.parse(JSON.stringify(world));
  assert.equal(restored.dungeonMaster.lore.primerVersion,DM.LORE_PRIMER_VERSION);
  assert.equal(DM.getFavor(restored,"character","story-leon-kennedy"),55);
  assert.equal(restored.seed,123);
  const oldSave={expeditions:{},seed:7};
  DM.ensure(oldSave,{day:7});
  assert.equal(oldSave.dungeonMaster.review.lastTickDay,7);
  assert.equal(oldSave.seed,7);
});

test("action IDs make a repeated review settlement idempotent and review histories stay bounded",()=>{
  const {world,engineState}=fixture();
  const started=DM.beginReview(world,engineState,30,88);
  const applied=DM.applyReview(world,engineState,started.requestId,{actions:[
    action("favor_adjust",{targetType:"character",targetId:"story-vlad-soara",delta:5,reason:"Courage."})
  ]},{day:30});
  assert.equal(applied.accepted,1);
  const duplicate=DM.applyReview(world,engineState,started.requestId,{actions:[
    action("favor_adjust",{targetType:"character",targetId:"story-vlad-soara",delta:5,reason:"Courage."})
  ]},{day:30});
  assert.equal(duplicate.applied,false);
  assert.equal(DM.getFavor(world,"character","story-vlad-soara"),55);
});


test("player-directed favor rewards are bounded, auditable and idempotent across save/load",()=>{
 const world={};
 const first=DM.adjustFavor(world,"character","player",10,30,
  "The Player Completed A Verified Dungeon Master Quest.","quest-17:player-favor");
 assert.equal(first.ok,true);
 assert.equal(first.duplicate,false);
 assert.equal(first.value,60);
 assert.equal(DM.getFavor(world,"character","player"),60);
 const duplicate=DM.adjustFavor(world,"character","player",10,31,
  "Duplicate quest completion.","quest-17:player-favor");
 assert.equal(duplicate.ok,true);
 assert.equal(duplicate.duplicate,true);
 assert.equal(DM.getFavor(world,"character","player"),60);
 const restored=JSON.parse(JSON.stringify(world));
 assert.equal(DM.getFavor(restored,"character","player"),60);
 const repeated=DM.adjustFavor(restored,"character","player",10,32,
  "Repeated after reload.","quest-17:player-favor");
 assert.equal(repeated.duplicate,true);
 assert.equal(DM.getFavor(restored,"character","player"),60);
 assert.ok(restored.dungeonMaster.favor.rewardReceipts["quest-17:player-favor"]);
});
