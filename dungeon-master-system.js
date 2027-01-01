(function(root,factory){
  const api=factory();
  if(root)root.DungeonMasterSystem=api;
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  const VERSION=1;
  const LORE_PRIMER_VERSION="2026-12-31-v1";
  // Read-only mirror of the current engine economy constants; a regression test keeps these aligned.
  const COUNTRY_GUILD_INCOME_PER_POPULATION_COPPER=0.75;
  const COUNTRY_GUILD_INCOME_SHARE=0.05;
  const COUNTRY_GUILD_INCOME_INTERVAL_DAYS=30;
  const CONFIG=Object.freeze({
    favorMinimum:0,favorMaximum:100,neutralFavor:50,maxFavorDeltaPerAction:15,
    maxActionsPerReview:30,maxActiveInterests:100,maxInterestDurationDays:365,
    maxActiveObjectives:100,maxMemoryEntries:60,maxMemoryTextLength:500,
    maxReviewHistory:60,maxRequests:90,maxAuditEntries:200,
    maxAppliedActionIds:600,maxStoryRecords:100,maxEventRecords:100,
    maxCharacterCandidates:36,maxPartyCandidates:24,maxCountryCandidates:30,maxVassalCandidates:18,maxDungeonSiteCandidates:40,
    maxSummaryLength:1200,
    personality:Object.freeze({
      sadistic:70,manipulative:82,chaotic:55,strategic:65,greedy:45,
      favoritist:72,vengeful:68,theatrical:70,indifferent:35
    })
  });
  const ACTIVE_STATUS=new Set(["active","available","loyal","ready","arrived","in_transit"]);
  const DEAD_STATUS=new Set(["dead","defeated","captured","retired","absorbed","surrendered","inactive","disbanded","dissolved"]);
  const activeRequestIds=new Set();

  function clamp(value,min,max){return Math.max(min,Math.min(max,Number(value)||0));}
  function integer(value,fallback=0){const n=Number(value);return Number.isFinite(n)?Math.floor(n):fallback;}
  function cleanText(value,max=240){
    return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  }
  function object(value){return value&&typeof value==="object"&&!Array.isArray(value)?value:{};}
  function array(value){return Array.isArray(value)?value:[];}
  function clone(value){return value==null?value:JSON.parse(JSON.stringify(value));}
  function safeId(value,max=120){
    const id=cleanText(value,max);
    return /^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(id)?id:"";
  }
  function listPushBounded(list,value,max){
    list.push(value);
    if(list.length>max)list.splice(0,list.length-max);
  }
  function makeEmptyState(){
    return {
      version:VERSION,
      lore:{primerVersion:LORE_PRIMER_VERSION,initializationStatus:"pending",initializedAtDay:null,lastSentVersion:null},
      personality:{...CONFIG.personality},
      favor:{neutralValue:CONFIG.neutralFavor,targets:{}},
      memory:[],
      interests:[],
      objectives:[],
      eventRecords:[],
      storyRecords:[],
      review:{
        lastTickDay:0,lastAttemptedDay:0,lastResolvedDay:0,lastSuccessfulDay:0,
        pendingRequest:null,requests:{},history:[]
      },
      appliedActionIds:[],
      audit:[]
    };
  }
  function ensure(world,options={}){
    if(!world||typeof world!=="object")throw new TypeError("A persistent world object is required.");
    if(typeof options==="number")options={day:options};
    let state=object(world.dungeonMaster);
    if(!world.dungeonMaster||typeof world.dungeonMaster!=="object"||Array.isArray(world.dungeonMaster)){
      state=makeEmptyState();
      world.dungeonMaster=state;
    }
    state.version=VERSION;
    state.lore=object(state.lore);
    state.lore.primerVersion=LORE_PRIMER_VERSION;
    state.lore.initializationStatus=["pending","installed"].includes(state.lore.initializationStatus)?state.lore.initializationStatus:"pending";
    state.lore.initializedAtDay=state.lore.initializedAtDay==null||state.lore.initializedAtDay===""?null:(Number.isFinite(Number(state.lore.initializedAtDay))?Math.max(1,integer(state.lore.initializedAtDay)):null);
    state.lore.lastSentVersion=cleanText(state.lore.lastSentVersion,80)||null;
    state.personality=object(state.personality);
    for(const [key,initial] of Object.entries(CONFIG.personality))state.personality[key]=Math.round(clamp(state.personality[key]??initial,0,100));
    for(const key of Object.keys(state.personality))if(!Object.prototype.hasOwnProperty.call(CONFIG.personality,key))delete state.personality[key];
    state.favor=object(state.favor);state.favor.neutralValue=CONFIG.neutralFavor;state.favor.targets=object(state.favor.targets);
    for(const [key,record] of Object.entries(state.favor.targets)){
      const item=object(record);
      item.targetType=item.targetType==="party"?"party":"character";
      item.targetId=safeId(item.targetId||key.split(":").slice(1).join(":"));
      item.value=clamp(item.value,CONFIG.favorMinimum,CONFIG.favorMaximum);
      item.updatedDay=Math.max(0,integer(item.updatedDay));
      item.reason=cleanText(item.reason,240);
      if(!item.targetId)delete state.favor.targets[key];else state.favor.targets[key]=item;
    }
    state.memory=array(state.memory).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxMemoryEntries);
    state.interests=array(state.interests).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxActiveInterests*2);
    state.objectives=array(state.objectives).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxActiveObjectives*2);
    state.eventRecords=array(state.eventRecords).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxEventRecords);
    state.storyRecords=array(state.storyRecords).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxStoryRecords);
    state.review=object(state.review);
    for(const field of ["lastTickDay","lastAttemptedDay","lastResolvedDay","lastSuccessfulDay"])
      state.review[field]=Math.max(0,integer(state.review[field]));
    state.review.pendingRequest=state.review.pendingRequest&&typeof state.review.pendingRequest==="object"?state.review.pendingRequest:null;
    state.review.requests=object(state.review.requests);
    const requestEntries=Object.entries(state.review.requests).slice(-CONFIG.maxRequests);
    state.review.requests=Object.fromEntries(requestEntries);
    state.review.history=array(state.review.history).slice(-CONFIG.maxReviewHistory);
    state.appliedActionIds=array(state.appliedActionIds).map(value=>cleanText(value,180)).filter(Boolean).slice(-CONFIG.maxAppliedActionIds);
    state.audit=array(state.audit).slice(-CONFIG.maxAuditEntries);
    world.dungeonMaster=state;
    tick(world,Math.max(1,integer(options.day,1)));
    return state;
  }
  function registryOf(engineState){
    return object(engineState?.world?.order?.namedAdventurers||engineState?.world?.namedAdventurers);
  }
  function canonicalStoryEntries(registry){
    const ids=object(registry?.storyCharacters),adventurers=object(registry?.adventurers),heads=object(registry?.governmentHeads),out=[];
    for(const [key,idValue] of Object.entries(ids)){
      const id=String(idValue||"");
      const member=adventurers[id]||heads[id];
      if(!member||String(member.storyCharacterKey||"")!==key||String(member.id||"")!==id||!isLiveRecord(member))continue;
      out.push({key,id,member});
    }
    return out.sort((a,b)=>a.key.localeCompare(b.key));
  }
  function characterRecord(engineState,id,world=null){
    const key=String(id||"");
    if(!key)return null;
    if(String(engineState?.player?.id||"player")===key)return engineState.player||{id:"player",name:"Demon Lord",status:"active"};
    const registry=registryOf(engineState);
    return registry.adventurers?.[key]||registry.governmentHeads?.[key]||
      array(engineState?.vassals).find(vassal=>String(vassal?.id||"")===key)||
      array(world?.expeditions?.scheduler?.rivalDemonLords).find(lord=>String(lord?.id||"")===key)||null;
  }
  function partyRecord(engineState,id){return registryOf(engineState).parties?.[String(id||"")]||null;}
  function isLiveRecord(record){
    if(!record)return false;
    const status=String(record.status||"active").toLowerCase();
    return !DEAD_STATUS.has(status)&&Number(record.hp??1)>0;
  }
  function isCanonicalStoryCharacter(engineState,memberOrId){
    const id=typeof memberOrId==="object"?String(memberOrId?.id||""):String(memberOrId||"");
    const member=typeof memberOrId==="object"?memberOrId:characterRecord(engineState,id);
    if(!id||!member||!isLiveRecord(member))return false;
    return canonicalStoryEntries(registryOf(engineState)).some(entry=>
      entry.id===id&&String(member.storyCharacterKey||"")===entry.key
    );
  }
  function interestIsActive(interest,day){
    return interest&&interest.status==="active"&&
      (interest.expiresDay==null||integer(day,1)<=integer(interest.expiresDay));
  }
  function allowedTargetSets(engineState,world,day){
    const characters=new Set(),parties=new Set(),registry=registryOf(engineState);
    const addCharacter=id=>{const record=characterRecord(engineState,id,world);if(record&&isLiveRecord(record))characters.add(String(id));};
    const addParty=id=>{const record=partyRecord(engineState,id);if(record&&isLiveRecord(record))parties.add(String(id));};
    addCharacter(engineState?.player?.id||"player");
    for(const entry of canonicalStoryEntries(registry))addCharacter(entry.id);
    for(const interest of array(world?.dungeonMaster?.interests)){
      if(!interestIsActive(interest,day))continue;
      if(interest.targetType==="party")addParty(interest.targetId);else addCharacter(interest.targetId);
    }
    return {characters:[...characters].sort(),parties:[...parties].sort()};
  }
  function interestCandidateSets(engineState,world,day,allowed){
    const registry=registryOf(engineState),characters=new Map(),parties=new Map();
    const addCharacter=member=>{
      if(!isLiveRecord(member))return;
      const id=String(member.id||"");
      if(!id||allowed.characters.includes(id))return;
      characters.set(id,publicCharacter(member,registry));
    };
    const addParty=party=>{
      if(!isLiveRecord(party))return;
      const id=String(party.id||"");
      if(!id||allowed.parties.includes(id))return;
      parties.set(id,{
        id,name:cleanText(party.name||id,100),countryId:cleanText(party.countryId,100)||null,
        memberCount:array(party.memberIds).length,fame:Math.max(0,integer(party.fame)),
        renown:Math.max(0,integer(party.renown)),status:cleanText(party.status||"active",24)
      });
    };
    const humanCandidates=Object.values(registry.adventurers||{}).filter(isLiveRecord)
      .sort((a,b)=>(Number(b.fame)||0)-(Number(a.fame)||0)||(Number(b.renown)||0)-(Number(a.renown)||0)||
        String(a.id).localeCompare(String(b.id)));
    for(const member of humanCandidates.slice(0,CONFIG.maxCharacterCandidates))addCharacter(member);
    const leaders=Object.values(registry.governmentHeads||{}).filter(isLiveRecord)
      .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    for(const member of leaders.slice(0,CONFIG.maxCountryCandidates))addCharacter(member);
    const rivalLords=array(world?.expeditions?.scheduler?.rivalDemonLords).slice()
      .sort((a,b)=>(Number(b.level)||0)-(Number(a.level)||0)||String(a.id).localeCompare(String(b.id)));
    for(const lord of rivalLords.slice(0,12))addCharacter(lord);
    const vassals=array(engineState?.vassals).filter(isLiveRecord)
      .sort((a,b)=>(Number(b.level)||0)-(Number(a.level)||0)||String(a.id).localeCompare(String(b.id)));
    for(const vassal of vassals.slice(0,CONFIG.maxVassalCandidates))addCharacter(vassal);
    const partiesList=Object.values(registry.parties||{}).filter(isLiveRecord)
      .sort((a,b)=>(Number(b.fame)||0)-(Number(a.fame)||0)||(Number(b.renown)||0)-(Number(a.renown)||0)||
        String(a.id).localeCompare(String(b.id)));
    for(const party of partiesList.slice(0,CONFIG.maxPartyCandidates))addParty(party);
    return {characters:[...characters.values()],parties:[...parties.values()]};
  }
  function isEligibleTarget(state,pending,type,id,day){
    if(!id)return false;
    if(allowedTarget(pending,type,id))return true;
    return array(state?.interests).some(item=>item.targetType===type&&item.targetId===String(id)&&interestIsActive(item,day));
  }
  function isInterestCandidate(pending,type,id){
    const key=type==="party"?"parties":"characters";
    return array(pending?.interestCandidates?.[key]).some(item=>String(typeof item==="object"?item.id:item)===String(id));
  }
  function isLiveEligibleTarget(state,pending,engineState,world,type,id,day){
    return isEligibleTarget(state,pending,type,id,day)&&isLiveRecord(targetExists(engineState,type,id,world));
  }
  function publicCharacter(member,registry={}){
    const country=object(registry.countries)[String(member.countryId||"")];
    return {
      id:String(member.id),name:cleanText(member.name||member.displayName||member.id,100),
      race:cleanText(member.race||member.species||"",40)||null,
      className:cleanText(member.className||member.class||"",60)||null,
      rank:cleanText(member.overallRank||member.rank||"",8)||null,
      level:Math.max(1,integer(member.level,1)),
      faction:cleanText(member.factionAlignment||member.faction||country?.factionAlignment||"unknown",24),
      countryId:cleanText(member.countryId,100)||null,
      partyId:cleanText(member.partyId,100)||null,
      territoryId:safeId(member.territoryId||member.currentTileId||member.tileId,120)||null,
      storyCharacterKey:cleanText(member.storyCharacterKey,80)||null,
      fame:Math.max(0,integer(member.fame)),renown:Math.max(0,integer(member.renown)),
      status:cleanText(member.status||"active",24)
    };
  }
  function buildReviewContext(world,engineState,day,globalTurn,requestId){
    const state=ensure(world,{day}),registry=registryOf(engineState),allowed=allowedTargetSets(engineState,world,day);
    const candidates=interestCandidateSets(engineState,world,day,allowed);
    const characters=candidates.characters;
    const parties=candidates.parties;
    const eligibleCharacters=allowed.characters.map(id=>characterRecord(engineState,id,world))
      .filter(isLiveRecord).map(member=>publicCharacter(member,registry));
    const eligibleParties=allowed.parties.map(id=>partyRecord(engineState,id)).filter(isLiveRecord).map(party=>({
      id:String(party.id),name:cleanText(party.name||party.id,100),countryId:cleanText(party.countryId,100)||null,
      faction:cleanText(registry.countries?.[String(party.countryId||"")]?.factionAlignment||"unknown",24),
      memberCount:array(party.memberIds).length,fame:Math.max(0,integer(party.fame)),renown:Math.max(0,integer(party.renown)),
      reputation:Math.round(clamp(party.reputation??50,0,100)),morality:Math.round(clamp(party.morality??50,0,100)),
      status:cleanText(party.status||"active",24)
    }));
    const countryRecords=Object.values(registry.countries||{}).slice().sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const countries=countryRecords.slice(0,CONFIG.maxCountryCandidates).map(country=>{
      const population=Math.max(0,integer(country.currentPopulation??country.population));
      const incomeCopperValue=Math.floor(population*COUNTRY_GUILD_INCOME_PER_POPULATION_COPPER);
      const guildShareCopper=Math.floor(incomeCopperValue*COUNTRY_GUILD_INCOME_SHARE);
      return {
        id:String(country.id),name:cleanText(country.name||country.id,100),
        faction:cleanText(country.factionAlignment||country.faction||"unknown",24),
        population,
        territoryCount:Math.max(0,integer(country.territoryCount)),
        monthlyIncomeCopperValue:incomeCopperValue,
        monthlyIncomeGoldEquivalent:Math.round(incomeCopperValue/100000*100)/100,
        guildIncomeShareCopper:guildShareCopper,
        countryIncomeShareCopper:incomeCopperValue-guildShareCopper,
        incomeIntervalDays:COUNTRY_GUILD_INCOME_INTERVAL_DAYS,
        treasury:{
          gold:Math.max(0,integer(country.intelTreasury)),
          silver:Math.max(0,integer(country.intelSilver)),
          copper:Math.max(0,integer(country.intelCopper))
        },
        guildCount:Math.max(0,integer(country.guildCount||array(country.guildIds).length)),
        lastGuildIncomeDay:Math.max(0,integer(country.lastGuildIncomeDay)),
        leaderId:cleanText(country.leaderId,100)||null
      };
    });
    const factionPopulation={order:0,neutral:0,chaos:0,other:0};
    let totalPopulation=0;
    for(const country of countryRecords){
      const population=Math.max(0,integer(country.currentPopulation??country.population));
      totalPopulation+=population;
      const faction=String(country.factionAlignment||country.faction||"").toLowerCase();
      factionPopulation[Object.prototype.hasOwnProperty.call(factionPopulation,faction)?faction:"other"]+=population;
    }
    const expeditions=object(world.expeditions),scheduler=object(expeditions.scheduler);
    const compactRecord=item=>({
      id:safeId(item?.id||item?.operationId||item?.eventId,140)||null,
      type:cleanText(item?.type||item?.kind||item?.mission||"world_event",40),
      title:cleanText(item?.title||item?.name||item?.label||item?.type||item?.mission||"World activity",100),
      summary:cleanText(item?.summary||item?.text||item?.message||item?.reason||item?.description||"",240),
      status:cleanText(item?.status||item?.outcome||"",28)||null,
      day:Math.max(0,integer(item?.day??item?.createdDay??item?.declaredDay)),
      targetId:safeId(item?.targetId||item?.targetSiteId||item?.targetDemonLordId||item?.countryId,120)||null
    });
    const activeExpeditions=Object.values(object(expeditions.parties))
      .filter(item=>["in_transit","encounter","arrived"].includes(String(item?.status||""))&&String(item?.missionStatus||"")!=="returned")
      .slice(0,40).map(item=>({
        id:String(item.id),kind:cleanText(item.kind,32),name:cleanText(item.name||item.id,100),
        partyId:safeId(item.partyId,120)||null,demonLordId:safeId(item.demonLordId,120)||null,
        status:cleanText(item.status,24),mission:cleanText(item.mission||item.objective||"",40)||null,
        currentTileId:safeId(item.currentTileId||item.visibleTileId,120)||null,
        destinationTileId:safeId(item.destinationTileId,120)||null,
        arrivalDay:Math.max(0,integer(item.arrivalDay))
      }));
    const pendingOperations=Object.values(object(scheduler.pendingOperations))
      .filter(item=>item&&!["resolved","completed","cancelled","failed","expired"].includes(String(item.status||"").toLowerCase()))
      .slice(0,40).map(item=>compactRecord(item));
    const siteMap=new Map();
    for(const site of [...array(scheduler.dungeonSites),...array(world.dungeonSites)]){
      if(site?.id)siteMap.set(String(site.id),site);
    }
    const dungeonSites=[...siteMap.values()].sort((a,b)=>
      Number(!!b.publicKnowledge)-Number(!!a.publicKnowledge)||
      integer(b.updatedDay)-integer(a.updatedDay)||String(a.id).localeCompare(String(b.id))
    ).slice(0,CONFIG.maxDungeonSiteCandidates).map(site=>({
      id:String(site.id),tileId:safeId(site.tileId||site.territoryId,120)||null,
      name:cleanText(site.name||site.id,100),rank:cleanText(site.rank||site.estimatedRank||"E",8),
      terrain:cleanText(site.terrain||"plains",32),ownerCountryId:safeId(site.ownerCountryId,120)||null,
      ownerFaction:cleanText(site.ownerFaction||"unknown",24),ownerDemonLordId:safeId(site.ownerDemonLordId,120)||null,
      isDemonLordLair:site.isDemonLordLair===true,resourceImpact:Math.round(clamp(site.resourceImpact??100,0,100)),
      xpZone:site.xpZone===true,lootPotential:Math.round(clamp(site.lootPotential??20,0,100)),
      publicKnowledge:site.publicKnowledge===true,knownToCountryIds:array(site.knownToCountryIds).slice(0,20).map(String),
      floorCount:Math.max(1,integer(site.floorCount||site.estimatedFloorCount,1)),trapCount:Math.max(0,integer(site.trapCount))
    }));
    const activeWars=Object.values(object(world.wars?.records))
      .filter(item=>item&&item.status==="active").slice(0,30).map(item=>({
        id:String(item.id),kind:cleanText(item.kind,32),declaredDay:Math.max(0,integer(item.declaredDay)),
        endsTurn:Number.isFinite(Number(item.endsTurn))?integer(item.endsTurn):null,
        attackerCountryId:safeId(item.attacker?.countryId,120)||null,
        attackerDemonLordId:safeId(item.attacker?.demonLordId,120)||null,
        defenderCountryId:safeId(item.defender?.countryId,120)||null,
        defenderDemonLordId:safeId(item.defender?.demonLordId,120)||null
      }));
    const recentWorldActivity=[
      ...array(expeditions.events).slice(-15),
      ...array(expeditions.notices).slice(-10),
      ...array(scheduler.events).slice(-15),
      ...array(scheduler.history).slice(-20)
    ].slice(-40).map(compactRecord);
    const review=state.review;
    const interests=state.interests.filter(item=>interestIsActive(item,day)).map(item=>clone(item));
    const activeObjectives=state.objectives.filter(item=>item.status==="active"&&
      (item.expiresDay==null||day<=item.expiresDay)).slice(-50).map(item=>clone(item));
    const request={
      schemaVersion:1,event:"world_review",requestId,day:Math.max(1,integer(day,1)),
      globalTurn:Math.max(1,integer(globalTurn,((day-1)*3)+1)),
      firstReview:review.lastSuccessfulDay===0,
      lorePrimerVersion:LORE_PRIMER_VERSION,
      world:{
        countryCount:Object.keys(registry.countries||{}).length,
        partyCount:Object.keys(registry.parties||{}).length,
        adventurerCount:Object.keys(registry.adventurers||{}).length,
        totalPopulation,factionPopulation,
        countries,eligibleCharacters,eligibleParties,
        characterCandidates:characters,partyCandidates:parties,
        dungeonSiteCount:siteMap.size,dungeonSites,
        activeExpeditions,pendingOperations,activeWars,recentWorldActivity,
        canonicalStoryCharacters:canonicalStoryEntries(registry).map(entry=>({
          id:entry.id,key:entry.key,name:cleanText(entry.member.name||entry.key,100),
          countryId:cleanText(entry.member.countryId,100)||null,
          partyId:cleanText(entry.member.partyId,100)||null,
          status:cleanText(entry.member.status||"active",24)
        })),
        activeEventRecords:state.eventRecords.slice(-40).map(item=>clone(item)),
        storyRecords:state.storyRecords.slice(-40).map(item=>clone(item)),
        activeObjectives,activeInterests:interests
      },
      dungeonMaster:{
        personality:{...state.personality},
        neutralFavor:CONFIG.neutralFavor,
        favor:Object.values(state.favor.targets).slice(0,100).map(item=>clone(item)),
        compactMemory:state.memory.slice(-30).map(item=>clone(item)),
        recentReviewHistory:review.history.slice(-6).map(item=>clone(item))
      },
      allowedTargets:allowed,
      interestCandidates:{characters:characters.map(item=>item.id),parties:parties.map(item=>item.id)}
    };
    return request;
  }
  function dueReviewDay(day){const n=Math.max(1,integer(day,1));return n%30===0;}
  function beginReview(world,engineState,day,globalTurn){
    const state=ensure(world,{day}),d=Math.max(1,integer(day,1));
    if(!dueReviewDay(d))return {status:"not_due",day:d};
    const requestId="dungeon-master-world-review-day-"+d;
    const previous=state.review.requests[requestId];
    if(previous&&["completed_ai","completed_fallback"].includes(previous.status))return {status:"already_resolved",day:d,requestId};
    if(previous?.status==="pending"){
      if(activeRequestIds.has(requestId))return {status:"in_flight",day:d,requestId};
      state.review.pendingRequest=previous;
      return {status:"recovery_required",day:d,requestId};
    }
    if(state.review.pendingRequest?.status==="pending"){
      const old=state.review.pendingRequest;
      if(old.requestId!==requestId){
        old.status="abandoned";
        old.resolvedDay=d;
      }
    }
    if(state.review.lastResolvedDay>=d)return {status:"already_resolved",day:d,requestId};
    const context=buildReviewContext(world,engineState,d,globalTurn,requestId);
    const pending={
      requestId,day:d,globalTurn:Math.max(1,integer(globalTurn,((d-1)*3)+1)),
      status:"pending",allowedTargets:clone(context.allowedTargets),interestCandidates:clone(context.interestCandidates),
      startedDay:d,firstReview:context.firstReview===true,primerVersion:LORE_PRIMER_VERSION
    };
    state.review.pendingRequest=pending;
    state.review.requests[requestId]=pending;
    state.review.lastAttemptedDay=d;
    activeRequestIds.add(requestId);
    return {status:"ready",day:d,requestId,context};
  }
  function finishInFlight(requestId){activeRequestIds.delete(String(requestId||""));}
  function audit(state,entry){
    listPushBounded(state.audit,{
      day:Math.max(1,integer(entry.day,1)),requestId:cleanText(entry.requestId,160)||null,
      type:cleanText(entry.type,60),status:cleanText(entry.status,24),
      targetType:cleanText(entry.targetType,20)||null,targetId:cleanText(entry.targetId,120)||null,
      reason:cleanText(entry.reason,240)||null
    },CONFIG.maxAuditEntries);
  }
  function allowedTarget(pending,type,id){
    const key=type==="party"?"parties":"characters";
    return array(pending?.allowedTargets?.[key]).includes(String(id));
  }
  function targetExists(engineState,type,id,world){
    if(type==="party")return partyRecord(engineState,id);
    if(type==="character")return characterRecord(engineState,id,world);
    return null;
  }
  function favorKey(type,id){return type+":"+id;}
  function currentFavor(state,type,id){
    const entry=state.favor.targets[favorKey(type,id)];
    return entry?clamp(entry.value,0,100):CONFIG.neutralFavor;
  }
  function getFavor(world,type,id){
    const state=ensure(world);
    if(!["character","party"].includes(type)||!safeId(id))return CONFIG.neutralFavor;
    return currentFavor(state,type,String(id));
  }
  function applyAction(state,engineState,pending,action,index,day,requestId,world){
    if(!action||typeof action!=="object"||Array.isArray(action))return {accepted:false,reason:"action_not_object"};
    const actionId=requestId+":"+index;
    if(state.appliedActionIds.includes(actionId))return {accepted:false,reason:"duplicate_action"};
    const type=cleanText(action.type,48),reason=cleanText(action.reason||action.summary,240);
    const targetType=["character","party"].includes(action.targetType)?action.targetType:null;
    const targetId=safeId(action.targetId);
    const markApplied=()=>listPushBounded(state.appliedActionIds,actionId,CONFIG.maxAppliedActionIds);
    if(type==="favor_adjust"){
      if(!targetType||!targetId||!isEligibleTarget(state,pending,targetType,targetId,day)||!isLiveRecord(targetExists(engineState,targetType,targetId,world)))
        return {accepted:false,reason:"target_not_allowed"};
      const delta=Number(action.delta);
      if(!Number.isInteger(delta)||Math.abs(delta)>CONFIG.maxFavorDeltaPerAction||delta===0||!reason)
        return {accepted:false,reason:"invalid_favor_adjustment"};
      const key=favorKey(targetType,targetId),existing=state.favor.targets[key]||{
        targetType,targetId,value:CONFIG.neutralFavor,updatedDay:0,reason:"Neutral starting favor."
      };
      const before=currentFavor(state,targetType,targetId);
      if(!isLiveRecord(targetExists(engineState,targetType,targetId,world)))
        return {accepted:false,reason:"target_not_live"};
      existing.value=clamp(before+delta,CONFIG.favorMinimum,CONFIG.favorMaximum);
      existing.updatedDay=day;existing.reason=reason;
      existing.sourceEventId=safeId(action.sourceEventId||action.linkedEventId,140)||null;
      existing.sourceRequestId=requestId;
      state.favor.targets[key]=existing;
      markApplied();audit(state,{day,requestId,type,status:"applied",targetType,targetId,reason});
      return {accepted:true,type,targetType,targetId,value:existing.value};
    }
    if(type==="interest_add"){
      if(!targetType||!targetId||(!allowedTarget(pending,targetType,targetId)&&!isInterestCandidate(pending,targetType,targetId))||!isLiveRecord(targetExists(engineState,targetType,targetId,world)))
        return {accepted:false,reason:"target_not_allowed"};
      const chainId=safeId(action.chainId,100),expires=action.expiresDay==null?null:integer(action.expiresDay,-1);
      const releaseCondition=cleanText(action.releaseCondition,180);
      if(!chainId||!reason||(!releaseCondition&&(expires===null||expires<day||expires>day+CONFIG.maxInterestDurationDays))||
        (expires!==null&&(expires<day||expires>day+CONFIG.maxInterestDurationDays)))
        return {accepted:false,reason:"invalid_interest_lifecycle"};
      const key=targetType+":"+targetId+":"+chainId;
      const existing=state.interests.find(item=>item.id===key&&item.status==="active");
      if(existing)return {accepted:false,reason:"interest_already_active"};
      if(state.interests.filter(item=>item.status==="active"&&interestIsActive(item,day)).length>=CONFIG.maxActiveInterests)
        return {accepted:false,reason:"interest_limit_reached"};
      const interest={id:key,targetType,targetId,chainId,reason,startedDay:day,expiresDay:expires,
        releaseCondition:releaseCondition||null,status:"active",sourceRequestId:requestId,linkedEventId:safeId(action.linkedEventId)||null};
      listPushBounded(state.interests,interest,CONFIG.maxActiveInterests*2);
      markApplied();audit(state,{day,requestId,type,status:"applied",targetType,targetId,reason});
      return {accepted:true,type,interestId:key};
    }
    if(type==="interest_release"){
      const interestId=safeId(action.interestId,240);
      const interest=state.interests.find(item=>item.status==="active"&&(
        interestId?item.id===interestId:
        targetType&&item.targetType===targetType&&item.targetId===targetId&&item.chainId===safeId(action.chainId,100)
      ));
      if(!interest||!reason)return {accepted:false,reason:"active_interest_not_found"};
      interest.status="released";interest.endedDay=day;interest.endReason=reason;
      markApplied();audit(state,{day,requestId,type,status:"applied",targetType:interest.targetType,targetId:interest.targetId,reason});
      return {accepted:true,type,interestId:interest.id};
    }
    if(type==="objective_add"){
      if(state.objectives.filter(item=>item.status==="active").length>=CONFIG.maxActiveObjectives)
        return {accepted:false,reason:"objective_limit_reached"};
      const title=cleanText(action.title,100),summary=cleanText(action.summary,360);
      const expires=action.expiresDay==null?null:integer(action.expiresDay,-1);
      const targetIds=array(action.targetIds).map(value=>safeId(value)).filter(Boolean);
      if(!title||!summary||!Array.isArray(action.targetIds)||targetIds.length!==action.targetIds.length||
        targetIds.some(id=>!isLiveEligibleTarget(state,pending,engineState,world,"character",id,day)&&!isLiveEligibleTarget(state,pending,engineState,world,"party",id,day))||
        (expires!==null&&(expires<day||expires>day+730)))
        return {accepted:false,reason:"invalid_objective"};
      const objectiveId="dm-objective-"+requestId.replace(/[^A-Za-z0-9-]/g,"-")+"-"+index;
      const objective={id:objectiveId,title,summary,targetIds,status:"active",createdDay:day,expiresDay:expires,
        progress:cleanText(action.progress,180)||"Not started.",sourceRequestId:requestId};
      listPushBounded(state.objectives,objective,CONFIG.maxActiveObjectives*2);
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:title});
      return {accepted:true,type,objectiveId};
    }
    if(type==="objective_update"){
      const id=safeId(action.objectiveId,180),objective=state.objectives.find(item=>item.id===id&&item.status==="active");
      const status=cleanText(action.status,20);
      if(!objective||!["active","completed","cancelled"].includes(status))
        return {accepted:false,reason:"objective_not_found_or_invalid_status"};
      const progress=cleanText(action.progress,180);
      if(!progress&&!reason)return {accepted:false,reason:"objective_update_requires_progress_or_reason"};
      objective.status=status;objective.updatedDay=day;
      if(progress)objective.progress=progress;
      if(status!=="active"){objective.endedDay=day;objective.endReason=reason||progress;}
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||progress});
      return {accepted:true,type,objectiveId:id,status};
    }
    if(type==="memory_add"){
      const text=cleanText(action.text,CONFIG.maxMemoryTextLength),kind=cleanText(action.kind||"observation",30);
      const importance=integer(action.importance,2);
      const hasMemoryTarget=action.targetType!==undefined||action.targetId!==undefined;
      if(!text||!["observation","promise","grievance","insight","secret","preference"].includes(kind)||importance<1||importance>3)
        return {accepted:false,reason:"invalid_memory_entry"};
      if(hasMemoryTarget&&(!targetType||!targetId||!isLiveEligibleTarget(state,pending,engineState,world,targetType,targetId,day)))
        return {accepted:false,reason:"memory_target_not_eligible"};
      const memory={id:"dm-memory-"+requestId+"-"+index,kind,text,importance,createdDay:day,
        targetType:hasMemoryTarget?targetType:null,targetId:hasMemoryTarget?targetId:null,sourceRequestId:requestId};
      listPushBounded(state.memory,memory,CONFIG.maxMemoryEntries);
      markApplied();audit(state,{day,requestId,type,status:"applied",targetType:memory.targetType,targetId:memory.targetId,reason:text});
      return {accepted:true,type,memoryId:memory.id};
    }
    if(type==="story_record"){
      const title=cleanText(action.title,100),summary=cleanText(action.summary,360);
      const status=cleanText(action.status||"active",20);
      const targetIds=array(action.targetIds).map(value=>safeId(value));
      if(!title||!summary||!["planning","active","paused","completed","abandoned"].includes(status)||
        targetIds.some(id=>!id||(!isLiveEligibleTarget(state,pending,engineState,world,"character",id,day)&&!isLiveEligibleTarget(state,pending,engineState,world,"party",id,day))))
        return {accepted:false,reason:"invalid_story_record"};
      const entry={id:"dm-story-"+requestId+"-"+index,title,summary,status,targetIds,createdDay:day,
        linkedObjectiveId:safeId(action.objectiveId,180)||null,sourceRequestId:requestId};
      listPushBounded(state.storyRecords,entry,CONFIG.maxStoryRecords);
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:title});
      return {accepted:true,type,storyRecordId:entry.id};
    }
    return {accepted:false,reason:"unsupported_action"};
  }
  function applyReview(world,engineState,requestId,response,options={}){
    const state=ensure(world,{day:options.day||1}),request=state.review.requests[String(requestId||"")];
    const fallback=options.fallback===true,day=Math.max(1,integer(options.day,request?.day||1));
    if(!request||request.status!=="pending")return {applied:false,reason:"request_not_pending",accepted:0,rejected:0};
    if(!fallback&&(!response||typeof response!=="object"||Array.isArray(response)||!Array.isArray(response.actions)))
      throw new TypeError("A world-director response must contain an actions array.");
    const actions=Array.isArray(response?.actions)?response.actions:[];
    let accepted=0,rejected=0;const results=[];
    for(let index=0;index<Math.min(actions.length,CONFIG.maxActionsPerReview);index++){
      const result=applyAction(state,engineState,request,actions[index],index,day,requestId,world);
      if(result.accepted)accepted++;else rejected++;
      results.push(result);
      if(!result.accepted)audit(state,{day,requestId,type:cleanText(actions[index]?.type,48)||"invalid_action",status:"rejected",
        targetType:actions[index]?.targetType,targetId:actions[index]?.targetId,reason:result.reason});
    }
    if(actions.length>CONFIG.maxActionsPerReview){
      rejected+=actions.length-CONFIG.maxActionsPerReview;
      audit(state,{day,requestId,type:"action_limit",status:"rejected",reason:"Actions beyond the per-review limit were discarded."});
    }
    const summary=cleanText(fallback?options.fallbackReason||"The world director was unavailable; the god observed the world without issuing new commands.":response.summary,CONFIG.maxSummaryLength);
    request.status=fallback?"completed_fallback":"completed_ai";
    request.resolvedDay=day;request.acceptedActions=accepted;request.rejectedActions=rejected;
    request.summary=summary;request.fallback=fallback;
    state.review.requests[requestId]=request;
    state.review.pendingRequest=null;
    state.review.lastResolvedDay=Math.max(state.review.lastResolvedDay,day);
    if(!fallback){
      state.review.lastSuccessfulDay=Math.max(state.review.lastSuccessfulDay,day);
      state.lore.initializationStatus="installed";
      state.lore.initializedAtDay=state.lore.initializedAtDay||day;
      state.lore.lastSentVersion=LORE_PRIMER_VERSION;
    }
    listPushBounded(state.review.history,{requestId,day,status:request.status,summary,
      acceptedActions:accepted,rejectedActions:rejected,firstReview:request.firstReview===true},CONFIG.maxReviewHistory);
    audit(state,{day,requestId,type:"world_review",status:fallback?"fallback":"completed",reason:summary});
    finishInFlight(requestId);
    return {applied:true,requestId,status:request.status,accepted,rejected,results,summary};
  }
  function scriptedFallbackActions(world,day){
    const state=ensure(world,{day}),expeditions=object(world.expeditions),scheduler=object(expeditions.scheduler);
    const currentDay=Math.max(1,integer(day,1));
    const recent=[
      ...array(state.eventRecords),
      ...array(expeditions.events),
      ...array(expeditions.notices),
      ...array(scheduler.events),
      ...array(scheduler.history)
    ].filter(item=>item&&typeof item==="object"&&integer(item.day??item.createdDay??item.turn,0)<=currentDay)
      .sort((a,b)=>integer(b.day??b.createdDay??b.turn)-integer(a.day??a.createdDay??a.turn));
    const latest=recent[0]||null;
    const trait=Object.entries(state.personality).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))[0]?.[0]||"indifferent";
    const flavor={
      sadistic:"The god quietly considers which future trials might expose weakness.",
      manipulative:"The god notes an opportunity to let competing ambitions develop.",
      chaotic:"The god watches for an unexpected turn worth encouraging later.",
      strategic:"The god continues observing the balance of long-running conflicts.",
      greedy:"The god notes where ambition and rare treasures may become tempting.",
      favoritist:"The god considers which already-marked individuals deserve more attention.",
      vengeful:"The god remembers old insults and watches for a fitting future consequence.",
      theatrical:"The god waits for a more spectacular moment.",
      indifferent:"The god is bored and allows the world to continue without interference."
    };
    const observation=latest
      ?("Day "+Math.max(1,integer(day,1))+": the god observed "+cleanText(latest.title||latest.name||latest.type||"a world event",100)+". "+(flavor[trait]||flavor.indifferent))
      :("Day "+Math.max(1,integer(day,1))+": no suitable new spectacle required intervention. "+(flavor[trait]||flavor.indifferent));
    return [{type:"memory_add",kind:"observation",importance:1,text:observation.slice(0,CONFIG.maxMemoryTextLength)}];
  }
  function fallbackReview(world,engineState,requestId,day,reason){
    const actions=scriptedFallbackActions(world,day);
    return applyReview(world,engineState,requestId,{actions},{fallback:true,day,fallbackReason:reason});
  }
  function tick(world,day){
    const state=world?.dungeonMaster;
    if(!state||typeof state!=="object")return {processed:false,day:Math.max(1,integer(day,1))};
    const current=Math.max(1,integer(day,1));
    if(current<=integer(state.review?.lastTickDay,0))return {processed:false,day:current};
    let expiredInterests=0,expiredObjectives=0;
    for(const interest of array(state.interests)){
      if(interest.status==="active"&&interest.expiresDay!=null&&current>integer(interest.expiresDay)){
        interest.status="expired";interest.endedDay=current;interest.endReason="Scheduled expiry";expiredInterests++;
      }
    }
    for(const objective of array(state.objectives)){
      if(objective.status==="active"&&objective.expiresDay!=null&&current>integer(objective.expiresDay)){
        objective.status="expired";objective.endedDay=current;objective.endReason="Scheduled expiry";expiredObjectives++;
      }
    }
    state.review=object(state.review);state.review.lastTickDay=current;
    if(expiredInterests||expiredObjectives)audit(state,{day:current,type:"expiry_tick",status:"completed",
      reason:expiredInterests+" interest(s) and "+expiredObjectives+" objective(s) expired."});
    return {processed:true,day:current,expiredInterests,expiredObjectives};
  }
  function buildBattleEligibility(world,engineState,battle,day){
    const state=ensure(world,{day}),d=Math.max(1,integer(day,1)),registry=registryOf(engineState);
    const members=[...array(battle?.attackerMembers),...array(battle?.defenderMembers),
      ...array(battle?.attackerRoster),...array(battle?.defenderRoster)];
    const partyIds=new Set([
      battle?.attackerPartyId,battle?.defenderPartyId,battle?.attackerParty?.id,battle?.defenderParty?.id,
      battle?.operation?.partyId,battle?.operation?.attackerPartyId,battle?.operation?.defenderPartyId
    ].filter(Boolean).map(String));
    for(const member of members)if(member?.partyId)partyIds.add(String(member.partyId));
    const reasons=[],eligibleCharacterIds=[],eligiblePartyIds=[];
    const playerId=String(engineState?.player?.id||"player");
    for(const member of members){
      if(!isLiveRecord(member))continue;
      const id=String(member?.id||"");
      if(!id)continue;
      if(id===playerId&&!eligibleCharacterIds.includes(id)){eligibleCharacterIds.push(id);reasons.push("player_demon_lord");}
      if(isCanonicalStoryCharacter(engineState,member)&&!eligibleCharacterIds.includes(id)){
        eligibleCharacterIds.push(id);reasons.push("canonical_story_character");
      }
      const linkedCharacterIds=[id,safeId(member.vassalId)].filter(Boolean);
      for(const linkedId of linkedCharacterIds){
        const interest=state.interests.find(item=>item.status==="active"&&interestIsActive(item,d)&&
          item.targetType==="character"&&item.targetId===linkedId);
        if(interest&&!eligibleCharacterIds.includes(linkedId)){
          eligibleCharacterIds.push(linkedId);reasons.push("marked_character_interest");
        }
      }
    }
    for(const partyId of partyIds){
      const interest=state.interests.find(item=>item.status==="active"&&interestIsActive(item,d)&&
        item.targetType==="party"&&item.targetId===partyId);
      if(interest&&isLiveRecord(partyRecord(engineState,partyId))){eligiblePartyIds.push(partyId);reasons.push("marked_party_interest");}
    }
    return {eligible:eligibleCharacterIds.length>0||eligiblePartyIds.length>0,
      reasons:[...new Set(reasons)],characterIds:eligibleCharacterIds,partyIds:eligiblePartyIds,day:d};
  }
  function describe(world){
    const state=ensure(world);
    return {
      version:state.version,lore:clone(state.lore),personality:clone(state.personality),
      interests:state.interests.map(item=>clone(item)),objectives:state.objectives.map(item=>clone(item)),
      review:clone(state.review),memoryCount:state.memory.length,auditCount:state.audit.length
    };
  }
  return Object.freeze({
    VERSION,LORE_PRIMER_VERSION,COUNTRY_GUILD_INCOME_PER_POPULATION_COPPER,COUNTRY_GUILD_INCOME_SHARE,COUNTRY_GUILD_INCOME_INTERVAL_DAYS,CONFIG,ensure,tick,dueReviewDay,beginReview,applyReview,fallbackReview,
    buildReviewContext,buildBattleEligibility,isCanonicalStoryCharacter,getFavor,describe,scriptedFallbackActions,
    _resetInFlightForTests:()=>activeRequestIds.clear()
  });
});
