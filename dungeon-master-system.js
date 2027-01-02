(function(root,factory){
  const api=factory(root);
  if(root)root.DungeonMasterSystem=api;
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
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
    maxSummaryLength:1200,maxEventDurationDays:365,maxEventTargetCount:40,maxEventStateCount:20,
    maxTreasureItemCount:10,maxTreasureCurrency:1000000,
    fallbackEventCategoryWeights:Object.freeze({prosperity:1}),
    disasterSeverityRates:Object.freeze({minor:Object.freeze([0.005,0.01]),moderate:Object.freeze([0.01,0.03]),severe:Object.freeze([0.03,0.06]),catastrophic:Object.freeze([0.06,0.10])}),
    personality:Object.freeze({
      sadistic:70,manipulative:82,chaotic:55,strategic:65,greedy:45,
      favoritist:72,vengeful:68,theatrical:70,indifferent:35
    })
  });
  // Fixed supernatural profiles are engine-owned; AI selects a profile ID only.
  const DIVINE_FIELD_PROFILES=Object.freeze({
    mana_surge:Object.freeze({magicMultiplier:1.1,manaRegenMultiplier:1.5,manaCostMultiplier:0.9,routeMultiplier:1,description:"A localized rise in magical energy."}),
    cursed_land:Object.freeze({magicMultiplier:0.85,manaRegenMultiplier:0.75,manaCostMultiplier:1.15,routeMultiplier:1.75,description:"A hostile spiritual field that impedes travel and weakens magic."}),
    demonic_corruption:Object.freeze({magicMultiplier:0.9,manaRegenMultiplier:0.8,manaCostMultiplier:1.1,routeMultiplier:1.35,description:"A corrupting field that makes travel harder and magic less stable."}),
    magical_anomaly:Object.freeze({magicMultiplier:1.25,manaRegenMultiplier:1.2,manaCostMultiplier:0.85,routeMultiplier:1,description:"A localized distortion that changes magical output and Mana efficiency."})
  });
  const DIVINE_DUNGEON_MUTATION_TYPES=new Set(["add_room","remove_room","move_room","set_lighting","add_hidden_floor","hide_floor","reveal_floor","add_hidden_entrance","hide_entrance","reveal_entrance"]);
  const DIVINE_MANIFESTATION_TEMPLATES=new Set(["demonic_pitlord","oni_calamity","slime_primordial","beast_behemoth","fairy_highqueen"]);
  const ACTIVE_STATUS=new Set(["active","available","loyal","ready","arrived","in_transit"]);
  const DEAD_STATUS=new Set(["dead","defeated","captured","retired","absorbed","surrendered","inactive","disbanded","dissolved"]);
  const activeRequestIds=new Set();

  function clamp(value,min,max){return Math.max(min,Math.min(max,Number(value)||0));}
  function integer(value,fallback=0){const n=Number(value);return Number.isFinite(n)?Math.floor(n):fallback;}
  function cleanText(value,max=240){
    return String(value??"").replace(/[\u0000-\u001f\u007f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  }
  function publicTextSafe(value){return !!root.DungeonMasterPublicText?.isSafe?.(value);}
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
      eventRecords:[],events:[],treasureClaims:[],population:{orderStartingCap:null,lastOrderPopulation:null},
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
    state.favor=object(state.favor);state.favor.neutralValue=CONFIG.neutralFavor;state.favor.targets=object(state.favor.targets);state.favor.rewardReceipts=object(state.favor.rewardReceipts);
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
    state.events=array(state.events).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxEventRecords);
    state.cleanedDivineEventIds=array(state.cleanedDivineEventIds).map(value=>safeId(value,140)).filter(Boolean).slice(-CONFIG.maxEventRecords);
    state.treasureClaims=array(state.treasureClaims).map(value=>safeId(value,140)).filter(Boolean).slice(-CONFIG.maxEventRecords);
    state.population=object(state.population);
    if(state.population.orderStartingCap==null){const initialOrderPopulation=currentFactionPopulation(world,"order");if(initialOrderPopulation!==null)state.population.orderStartingCap=initialOrderPopulation;}
    if(state.population.orderStartingCap!=null)state.population.orderStartingCap=Math.max(0,integer(state.population.orderStartingCap));
    state.storyRecords=array(state.storyRecords).filter(entry=>entry&&typeof entry==="object").slice(-CONFIG.maxStoryRecords);
    state.review=object(state.review);
    for(const field of ["lastTickDay","lastAttemptedDay","lastResolvedDay","lastSuccessfulDay"])
      state.review[field]=Math.max(0,integer(state.review[field]));
    state.review.pendingRequest=state.review.pendingRequest&&typeof state.review.pendingRequest==="object"?state.review.pendingRequest:null;
    state.review.requests=object(state.review.requests);
    state.review.battleReviews=object(state.review.battleReviews);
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
      targetId:safeId(item?.targetId||item?.targetSiteId||item?.targetDemonLordId||item?.countryId,120)||null,
      source:cleanText(item?.source||item?.actorName||"",64)||null,
      sourceType:cleanText(item?.sourceType||item?.kind||"",48)||null,
      actorId:safeId(item?.actorId||item?.demonLordId||item?.ownerDemonLordId,120)||null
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
    const sortedDungeonSites=[...siteMap.values()].sort((a,b)=>
      Number(!!b.publicKnowledge)-Number(!!a.publicKnowledge)||
      integer(b.updatedDay)-integer(a.updatedDay)||String(a.id).localeCompare(String(b.id))
    );
    const playerLair=sortedDungeonSites.find(site=>String(site.ownerDemonLordId||"")==="player"&&site.isDemonLordLair===true);
    const selectedDungeonSites=[
      ...(playerLair?[playerLair]:[]),
      ...sortedDungeonSites.filter(site=>site!==playerLair).slice(0,Math.max(0,CONFIG.maxDungeonSiteCandidates-(playerLair?1:0)))
    ];
    const dungeonSites=selectedDungeonSites.map(site=>({
      id:String(site.id),tileId:safeId(site.tileId||site.territoryId,120)||null,
      name:cleanText(site.name||site.id,100),rank:cleanText(site.rank||site.estimatedRank||"E",8),
      terrain:cleanText(site.terrain||"plains",32),ownerCountryId:safeId(site.ownerCountryId,120)||null,
      ownerFaction:cleanText(site.ownerFaction||"unknown",24),ownerDemonLordId:safeId(site.ownerDemonLordId,120)||null,
      isDemonLordLair:site.isDemonLordLair===true,resourceImpact:Math.round(clamp(site.resourceImpact??100,0,100)),
      xpZone:site.xpZone===true,lootPotential:Math.round(clamp(site.lootPotential??20,0,100)),
      publicKnowledge:site.publicKnowledge===true,knownToCountryIds:array(site.knownToCountryIds).slice(0,20).map(String),
      floorCount:Math.max(1,integer(site.floorCount||site.estimatedFloorCount,1)),trapCount:Math.max(0,integer(site.trapCount)),
      territoryGroupId:safeId(site.territoryGroupId,100)||"main",dungeonLayoutGenerated:site.dungeonLayoutGenerated===true,
      floorIds:array(site.floorIds).slice(0,30).map(String),
      hiddenFloorIds:array(site.hiddenFloorIds).slice(0,30).map(String),
      hiddenEntranceCandidates:array(site.hiddenEntranceCandidates).slice(0,30).map(entry=>({
        id:safeId(entry?.id,140),floorId:safeId(entry?.floorId,120),x:integer(entry?.x,-1),y:integer(entry?.y,-1),
        discovered:entry?.discovered===true
      })).filter(entry=>entry.id),
      roomCandidates:array(site.rooms||site.dungeon?.rooms).slice(0,40).map(room=>({
        id:safeId(room?.id,140),floorId:safeId(room?.floorId,120)||"floor-1",template:cleanText(room?.template||"",80),
        name:cleanText(room?.name||room?.template||"Room",80),x:integer(room?.x,-1),y:integer(room?.y,-1)
      })).filter(room=>room.id&&room.x>=0&&room.y>=0)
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
    const savedPlayerBehaviorSignals=array(world?.dungeonMaster?.playerChat?.behaviorSignals)
      .filter(item=>item&&integer(day)-integer(item.day)<=30).slice(-40).map(item=>clone(item));
    const observedPlayerBehaviorSignals=recentWorldActivity
      .filter(item=>String(item.actorId||"")==="player"||/^(player|demon lord player)$/i.test(String(item.source||"")))
      .slice(-20).map(item=>({
        id:"observed-"+String(item.id||item.day||day),day:Math.max(1,integer(item.day,day)),
        kind:cleanText(item.type||item.sourceType||"world_activity",48),
        summary:cleanText(item.summary||item.title||"The Player Took A World Action.",360),
        source:cleanText(item.sourceType||item.source||"world_activity",48),
        targetId:safeId(item.targetId,120)||null,significance:2
      }));
    const playerBehaviorSignals=[...savedPlayerBehaviorSignals,...observedPlayerBehaviorSignals].slice(-40);
    const playerChatState=object(world?.dungeonMaster?.playerChat);
    const playerChatContext={
      godName:cleanText(world?.dungeonMaster?.godName,48)||null,
      favorThresholds:playerChatState.favorThresholds&&typeof playerChatState.favorThresholds==="object"&&!Array.isArray(playerChatState.favorThresholds)?clone(playerChatState.favorThresholds):null,
      favoredOneUnlocked:playerChatState.favoredOne?.unlocked===true,
      freeQuestionUsed:playerChatState.freeQuestion?.used===true,
      ultimateChaosChampion:playerChatState.ultimateChaosChampion?.granted===true
    };
    const review=state.review;
    const interests=state.interests.filter(item=>interestIsActive(item,day)).map(item=>clone(item));
    const questDirectorContext=globalThis.DungeonMasterQuestSystem?.getDirectorContext?.(world,day)||[];
    const storyDirectorContext=globalThis.DungeonMasterStorySystem?.getDirectorContext?.(world,day)||null;
    const agentDirectorContext=globalThis.DungeonMasterAgentSystem?.getDirectorContext?.(world,day)||null;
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
        activeEvents:state.events.filter(item=>["active","scheduled","pending_resolution"].includes(item.status)).slice(-40).map(item=>clone(item)),
        orderPopulationCap:state.population.orderStartingCap,
        currentOrderPopulation:currentFactionPopulation(world,"order"),
        cityTerritoryCandidates:Object.entries(object(world.tileSets)).filter(([tileId,type])=>type==="city").slice(0,80).map(([tileId])=>{const info=territoryInfo(world,tileId);return info?{tileId:info.tileId,countryId:info.countryId,owner:info.owner,population:info.population}:null;}).filter(Boolean),
        storyRecords:state.storyRecords.slice(-40).map(item=>clone(item)),
        activeObjectives,activeInterests:interests
      },
      dungeonMaster:{
        personality:{...state.personality},
        neutralFavor:CONFIG.neutralFavor,
        favor:Object.values(state.favor.targets).slice(0,100).map(item=>clone(item)),
        compactMemory:state.memory.slice(-30).map(item=>clone(item)),
        recentReviewHistory:review.history.slice(-6).map(item=>clone(item)),
        activeQuestChains:questDirectorContext.slice(-30),
        storyDirection:storyDirectorContext,
        temporaryDivineAgents:agentDirectorContext,
        playerBehaviorSignals
      },
      playerChat:playerChatContext,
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

  function adjustFavor(world,type,id,delta,day=1,reason="A favor reward was granted.",receiptKey=""){
    const state=ensure(world),targetType=["character","party"].includes(type)?type:null,targetId=safeId(id);
    const amount=Number(delta),now=Math.max(1,integer(day,1)),key=safeId(receiptKey,180);
    if(!targetType||!targetId||!Number.isInteger(amount)||amount===0||Math.abs(amount)>CONFIG.maxFavorDeltaPerAction)
      return {ok:false,reason:"invalid_favor_reward"};
    if(key&&state.favor.rewardReceipts[key])return {ok:true,duplicate:true,value:currentFavor(state,targetType,targetId),receipt:clone(state.favor.rewardReceipts[key])};
    const before=currentFavor(state,targetType,targetId),next=clamp(before+amount,CONFIG.favorMinimum,CONFIG.favorMaximum);
    const targetKey=favorKey(targetType,targetId),record=state.favor.targets[targetKey]||{
      targetType,targetId,value:CONFIG.neutralFavor,updatedDay:0,reason:"Neutral starting favor."
    };
    record.value=next;record.updatedDay=now;record.reason=cleanText(reason,240);
    state.favor.targets[targetKey]=record;
    const receipt={targetType,targetId,delta:next-before,before,after:next,day:now,reason:record.reason};
    if(key)state.favor.rewardReceipts[key]=receipt;
    audit(state,{day:now,type:"favor_reward",status:"applied",targetType,targetId,reason:record.reason});
    const chat=globalThis.DungeonMasterPlayerChatSystem;
    chat?.appendEvent?.(world,{kind:"favor_reward",status:"success",actor:"Dungeon Master",
      message:"Favor Increased For "+targetId+" By "+String(next-before)+". "+record.reason,id:key||undefined},now);
    return {ok:true,duplicate:false,value:next,receipt:clone(receipt)};
  }
  function factionForOwner(owner){
    const value=String(owner||"neutral");
    return value==="order"?"order":(["you","chaos"].includes(value)?"demonLord":"neutral");
  }
  function currentFactionPopulation(world,faction){
    const population=object(world?.population),ledger=object(population.populationByTile);
    if(Object.keys(ledger).length){
      let total=0;
      for(const [tileId,value] of Object.entries(ledger)){
        const owner=world?.owners?.[tileId]||(tileId===world?.startTerritoryId?"you":"neutral");
        if(factionForOwner(owner)===faction)total+=Math.max(0,Math.floor(Number(value)||0));
      }
      return total;
    }
    const value=Number(population.byFaction?.[faction==="demonLord"?"demonLord":faction]);
    return Number.isFinite(value)?Math.max(0,Math.floor(value)):null;
  }
  function outerCountry(world,countryId){
    return array(world?.countries?.countries).find(country=>String(country?.id||"")===String(countryId||""))||null;
  }
  function innerCountry(engineState,countryId){
    return engineState?.world?.order?.namedAdventurers?.countries?.[String(countryId||"")]||null;
  }
  function countryHasOrderResidents(world,countryId){
    const ownership=object(world?.countries?.territoryCountry),ledger=object(world?.population?.populationByTile);
    return Object.entries(ownership).some(([tileId,id])=>String(id)===String(countryId)&&
      String(world?.owners?.[tileId]||"") === "order" && Math.max(0,Math.floor(Number(ledger[tileId])||0))>0);
  }
  function territoryInfo(world,tileId){
    const id=safeId(tileId);
    if(!id||!Object.prototype.hasOwnProperty.call(object(world?.tileSets),id))return null;
    const owner=String(world.owners?.[id]||(id===world.startTerritoryId?"you":"neutral"));
    return {tileId:id,type:String(world.tileSets[id]||""),owner,faction:factionForOwner(owner),
      countryId:safeId(world.countries?.territoryCountry?.[id]),
      population:Math.max(0,Math.floor(Number(world.population?.populationByTile?.[id])||0))};
  }
  function reconcileOuterPopulation(world){
    const population=object(world?.population),ledger=object(population.populationByTile);
    if(!world||!population.populationByTile||!world.countries?.territoryCountry||!Array.isArray(world.countries.countries))
      return {ok:false,reason:"outer_population_ledger_unavailable"};
    const factionTotals={order:0,neutral:0,demonLord:0},byType={};
    for(const key of Object.keys(object(population.byType)))byType[key]=0;
    const byCountry=new Map();
    for(const country of world.countries.countries){
      country.population={order:0,neutral:0,chaos:0,total:0,adventurers:0};
      byCountry.set(String(country.id),country);
    }
    let total=0;
    for(const [tileId,raw] of Object.entries(ledger)){
      const count=Math.max(0,Math.floor(Number(raw)||0)),info=territoryInfo(world,tileId);
      const faction=info?.faction||"neutral";
      total+=count;
      if(faction==="demonLord")factionTotals.demonLord+=count;else factionTotals[faction]+=count;
      const type=String(world.tileSets?.[tileId]||"other");
      byType[type]=(Number(byType[type])||0)+count;
      const country=byCountry.get(String(world.countries.territoryCountry[tileId]||""));
      if(country)country.population[faction==="demonLord"?"chaos":faction]+=count;
    }
    for(const country of world.countries.countries){
      const p=country.population;p.total=p.order+p.neutral+p.chaos;p.adventurers=p.order+p.neutral;
    }
    population.total=total;
    population.byFaction={...object(population.byFaction),...factionTotals};
    population.byType=byType;
    return {ok:true,total,byFaction:factionTotals};
  }
  function stableUnit(value){
    const textValue=String(value||"");let hash=2166136261;
    for(let i=0;i<textValue.length;i++){hash^=textValue.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return (hash>>>0)/4294967296;
  }
  function validateEventEffect(world,engineState,category,effect,day,options={}){
    const source=object(effect),type=cleanText(source.type,48);
    const requiredType={natural_disaster:"population_disaster",economic_disruption:"income_modifier",
      prosperity:"income_modifier",population_migration:"population_migration",
      treasure_discovery:"treasure_discovery",territorial_condition:"territory_state",
      mana_surge:"divine_field",cursed_land:"divine_field",demonic_corruption:"divine_field",
      magical_anomaly:"divine_field",dungeon_mutation:"dungeon_mutation",divine_manifestation:"divine_manifestation"}[String(category||"")];
    if(!requiredType||type!==requiredType)return {ok:false,reason:"event_category_effect_mismatch"};
    if(type==="population_disaster"){
      const tile=territoryInfo(world,source.tileId),severity=cleanText(source.severity,24).toLowerCase();
      if(!tile||tile.type!=="city"||tile.owner!=="order"||!tile.countryId||tile.population<1||
        !outerCountry(world,tile.countryId)||!innerCountry(engineState,tile.countryId)||
        !Object.prototype.hasOwnProperty.call(CONFIG.disasterSeverityRates,severity))
        return {ok:false,reason:"disaster_requires_a_live_order_city"};
      return {ok:true,effect:{type,tileId:tile.tileId,countryId:tile.countryId,severity}};
    }
    if(type==="income_modifier"){
      const modifiers=array(source.modifiers),seen=new Set(),clean=[];
      if(!modifiers.length||modifiers.length>12)return {ok:false,reason:"income_modifier_requires_bounded_country_targets"};
      for(const item of modifiers){
        const countryId=safeId(item?.countryId),modifierPercent=Number(item?.modifierPercent);
        if(!countryId||seen.has(countryId)||!outerCountry(world,countryId)||!innerCountry(engineState,countryId)||
          !Number.isInteger(modifierPercent)||modifierPercent< -75||modifierPercent>100)
          return {ok:false,reason:"invalid_income_modifier_target_or_value"};
        seen.add(countryId);clean.push({countryId,modifierPercent});
      }
      return {ok:true,effect:{type,modifiers:clean}};
    }
    if(type==="population_migration"){
      const sourceCountryId=safeId(source.sourceCountryId),destinationCountryId=safeId(source.destinationCountryId);
      const sourceTile=territoryInfo(world,source.sourceTileId),destinationTile=territoryInfo(world,source.destinationTileId);
      const amount=integer(source.amount,0),sourceRecord=innerCountry(engineState,sourceCountryId);
      const destinationRecord=innerCountry(engineState,destinationCountryId),destinationOuter=outerCountry(world,destinationCountryId);
      const orderCap=world.dungeonMaster?.population?.orderStartingCap;
      const orderPopulation=currentFactionPopulation(world,"order");
      if(!sourceCountryId||!destinationCountryId||sourceCountryId===destinationCountryId||!sourceRecord||
        !destinationRecord||!outerCountry(world,sourceCountryId)||!destinationOuter||
        !sourceTile||!destinationTile||sourceTile.countryId!==sourceCountryId||
        destinationTile.countryId!==destinationCountryId||!["order","neutral"].includes(sourceTile.owner)||
        destinationTile.owner!=="neutral"||String(destinationOuter.factionAlignment||"").toLowerCase()==="order"||
        Math.max(0,integer(destinationOuter.population?.order))>0||countryHasOrderResidents(world,destinationCountryId)||
        amount<1||amount>1000000||amount>sourceTile.population||
        Math.floor(Number(sourceRecord.currentPopulation)||0)<amount||
        (orderCap!==null&&orderCap!==undefined&&orderPopulation!==null&&orderPopulation>orderCap))
        return {ok:false,reason:"migration_requires_valid_non_order_destination_and_available_source_population"};
      return {ok:true,effect:{type,sourceCountryId,destinationCountryId,sourceTileId:sourceTile.tileId,
        destinationTileId:destinationTile.tileId,amount}};
    }
    if(type==="treasure_discovery"){
      const tile=territoryInfo(world,source.tileId),partyId=safeId(source.partyId);
      const reward=object(source.reward),recipientType=cleanText(reward.recipientType,20);
      const recipientId=safeId(reward.recipientId||(recipientType==="player"?"player":""));
      const gold=integer(reward.gold,0),silver=integer(reward.silver,0),copper=integer(reward.copper,0);
      const itemId=safeId(reward.itemId,96),itemCount=integer(reward.itemCount,1);
      if(!tile||!partyId||!["player","country"].includes(recipientType)||
        (recipientType==="player"&&recipientId!=="player")||
        (recipientType==="country"&&(!recipientId||!outerCountry(world,recipientId)||!innerCountry(engineState,recipientId)))||
        [gold,silver,copper].some(value=>value<0||value>CONFIG.maxTreasureCurrency)||
        itemCount<1||itemCount>CONFIG.maxTreasureItemCount||
        (gold+silver+copper===0&&!itemId)||(recipientType==="country"&&itemId)||
        (itemId&&(!options.itemCatalog||typeof options.itemCatalog.get!=="function"||!options.itemCatalog.get(itemId))))
        return {ok:false,reason:"invalid_treasure_reward_or_recipient"};
      if(partyId!=="player"&&!engineState?.world?.order?.namedAdventurers?.parties?.[partyId])
        return {ok:false,reason:"treasure_party_not_found"};
      return {ok:true,effect:{type,tileId:tile.tileId,partyId,reward:{
        recipientType,recipientId,gold,silver,copper,itemId:itemId||null,itemCount}}};
    }
    if(type==="territory_state"){
      const states=array(source.states),seen=new Set(),clean=[];
      const defaults={dangerous:1.75,blessed:0.8,corrupted:1.5,cursed:2.0,inaccessible:1};
      if(!states.length||states.length>CONFIG.maxEventStateCount)return {ok:false,reason:"territory_state_requires_bounded_tiles"};
      for(const entry of states){
        const tile=territoryInfo(world,entry?.tileId),name=cleanText(entry?.state,24).toLowerCase();
        const impassable=entry?.impassable===true,multiplier=Number(entry?.costMultiplier??defaults[name]);
        if(!tile||tile.type==="road"||tile.type==="ocean"||seen.has(tile.tileId)||
          !Object.prototype.hasOwnProperty.call(defaults,name)||!Number.isFinite(multiplier)||
          multiplier<0.5||multiplier>5||(impassable&&name!=="inaccessible"))
          return {ok:false,reason:"invalid_temporary_territory_state"};
        seen.add(tile.tileId);clean.push({tileId:tile.tileId,state:name,costMultiplier:multiplier,impassable});
      }
      return {ok:true,effect:{type,states:clean}};
    }
    if(type==="divine_field"){
      const profileId=cleanText(source.profile,40).toLowerCase(),profile=DIVINE_FIELD_PROFILES[profileId];
      const tileIds=array(source.tileIds).map(value=>safeId(value));
      const access=cleanText(source.access||"hazard",20).toLowerCase();
      if(profileId!==category||!profile||!tileIds.length||tileIds.length>8||
        tileIds.some(id=>!id||!territoryInfo(world,id)||["road","ocean"].includes(String(world.tileSets?.[id]||"")))||
        new Set(tileIds).size!==tileIds.length||!["hazard","inaccessible"].includes(access)||
        (access==="inaccessible"&&!["cursed_land","demonic_corruption"].includes(profileId)))
        return {ok:false,reason:"invalid_supernatural_field_profile_or_location"};
      const siteId=safeId(source.dungeonSiteId,140)||null;
      if(siteId){
        const sites=[...array(world?.expeditions?.scheduler?.dungeonSites),...array(world?.dungeonSites)];
        const site=sites.find(item=>String(item?.id||"")===siteId);
        if(!site||!site.tileId||!tileIds.includes(String(site.tileId)))return {ok:false,reason:"supernatural_field_dungeon_site_not_registered"};
      }
      return {ok:true,effect:{type,profile:profileId,tileIds:[...new Set(tileIds)],access,dungeonSiteId:siteId,
        routeMultiplier:profile.routeMultiplier,magicMultiplier:profile.magicMultiplier,
        manaRegenMultiplier:profile.manaRegenMultiplier,manaCostMultiplier:profile.manaCostMultiplier}};
    }
    if(type==="divine_manifestation"){
      const tileId=safeId(source.tileId,120),templateId=safeId(source.monsterTemplateId,100);
      const tile=territoryInfo(world,tileId);
      if(!tile||!tileId||!DIVINE_MANIFESTATION_TEMPLATES.has(templateId))
        return {ok:false,reason:"divine_manifestation_requires_an_existing_land_tile_and_approved_s_rank_template"};
      if(tile.owner==="order"||tile.faction==="order")
        return {ok:false,reason:"divine_manifestation_cannot_target_order_territory"};
      const occupied=array(world?.dungeonMaster?.events).some(event=>
        ["active","scheduled"].includes(String(event?.status||""))&&event.effects?.type==="divine_manifestation"&&
        String(event.effects.tileId)===tileId&&event.manifestationConsumed!==true&&integer(event.endDay,0)>=day
      );
      if(occupied)return {ok:false,reason:"a_divine_manifestation_already_occupies_that_tile"};
      return {ok:true,effect:{type,tileId,monsterTemplateId:templateId}};
    }
    if(type==="dungeon_mutation"){
      const siteId=safeId(source.dungeonSiteId,140),ownerId=safeId(source.ownerDemonLordId,140);
      const sites=[...array(world?.expeditions?.scheduler?.dungeonSites),...array(world?.dungeonSites)];
      const site=sites.find(item=>String(item?.id||"")===siteId);
      const mutations=array(source.mutations);
      if(!siteId||!ownerId||!site||String(site.ownerDemonLordId||"")!==ownerId||
        site.isDemonLordLair!==true||site.dungeonLayoutGenerated!==true||
        String(site.territoryGroupId||"main")!=="main"||mutations.length<1||mutations.length>6)
        return {ok:false,reason:"dungeon_mutation_requires_a_registered_owned_demon_lord_lair"};
      const clean=[];
      for(const mutation of mutations){
        const op=cleanText(mutation?.type,32).toLowerCase();
        if(!DIVINE_DUNGEON_MUTATION_TYPES.has(op))return {ok:false,reason:"unsupported_divine_dungeon_mutation"};
        const item={type:op};
        if(["add_room","move_room","add_hidden_entrance"].includes(op)){
          item.floorId=safeId(mutation.floorId,120)||"floor-1";
          item.x=integer(mutation.x,-1);item.y=integer(mutation.y,-1);
          if(item.x<0||item.x>9||item.y<0||item.y>9)return {ok:false,reason:"divine_dungeon_position_out_of_bounds"};
        }
        if(op==="add_room"){
          item.templateId=safeId(mutation.templateId,80);
          if(!item.templateId||item.templateId==="throne_room")return {ok:false,reason:"divine_room_template_not_allowed"};
          item.temporary=mutation.temporary!==false;
        }
        if(["remove_room","move_room"].includes(op)){
          item.roomId=safeId(mutation.roomId,140);
          if(!item.roomId||item.roomId==="throne-room-default")return {ok:false,reason:"divine_room_target_not_allowed"};
        }
        if(op==="set_lighting"){
          item.floorId=safeId(mutation.floorId,120)||"floor-1";
          item.level=integer(mutation.level,-1);
          if(item.level<0||item.level>7)return {ok:false,reason:"divine_lighting_level_out_of_range"};
          item.temporary=mutation.temporary!==false;
        }
        if(op==="add_hidden_floor"){item.name=cleanText(mutation.name||"Hidden Floor",60);item.temporary=true;}
        if(["hide_floor","reveal_floor","hide_entrance","reveal_entrance"].includes(op)){
          item.floorId=safeId(mutation.floorId,120)||"floor-1";
          if(!item.floorId)return {ok:false,reason:"divine_dungeon_floor_required"};
          item.temporary=mutation.temporary!==false;
        }
        if(op==="add_hidden_entrance")item.temporary=true;
        clean.push(item);
      }
      return {ok:true,effect:{type,dungeonSiteId:siteId,ownerDemonLordId:ownerId,tileId:String(site.tileId),
        territoryGroupId:String(site.territoryGroupId||"main"),mutations:clean}};
    }
    return {ok:false,reason:"unsupported_event_effect"};
  }
  function activeDivineManifestation(world,tileId,day){
    const state=ensure(world,{day}),target=String(tileId||""),currentDay=Math.max(1,integer(day,state.currentDay||1));
    if(!target)return null;
    const event=array(state.events).find(item=>item?.status==="active"&&item.manifestationConsumed!==true&&
      item.effects?.type==="divine_manifestation"&&String(item.effects.tileId)===target&&
      integer(item.startDay,0)<=currentDay&&integer(item.endDay,0)>=currentDay);
    return event?{eventId:String(event.id),title:String(event.title||"Divine Manifestation"),
      tileId:target,monsterTemplateId:String(event.effects.monsterTemplateId),startDay:event.startDay,endDay:event.endDay}:null;
  }

  function consumeDivineManifestation(world,eventId,day){
    const state=ensure(world,{day}),event=array(state.events).find(item=>
      String(item?.id||"")===String(eventId||"")&&item.effects?.type==="divine_manifestation"
    );
    if(!event||event.manifestationConsumed===true)return false;
    event.manifestationConsumed=true;event.manifestationConsumedDay=Math.max(1,integer(day,state.currentDay||1));
    event.updatedDay=event.manifestationConsumedDay;
    return true;
  }

  function buildDivineManifestationCombatant(world,tileId,day,unitCatalog){
    const manifestation=activeDivineManifestation(world,tileId,day);
    if(!manifestation)return null;
    const definition=unitCatalog?.[manifestation.monsterTemplateId];
    if(!definition||String(definition.rank||"").toUpperCase()!=="S")return null;
    const maxHp=Math.max(1,Number(definition.hp)||1),size=Math.max(.1,Number(definition.size)||1);
    return {
      id:"divine-manifestation:"+manifestation.eventId,name:String(definition.name||"Divine Monster")+" (Divine Manifestation)",
      eventOwned:true,eventId:manifestation.eventId,divineManifestation:true,canMigrate:false,
      rank:"S",overallRank:"S",level:100,role:definition.role,className:definition.role,
      hp:maxHp,maxHp,unitMaxHp:maxHp,baseDamage:Math.max(1,Number(definition.damage)||1),
      damage:Math.max(1,Number(definition.damage)||1),baseXP:Math.max(0,Number(definition.baseXP)||10),
      size,totalSize:size,count:1,baseStats:clone(definition.baseStats||{}),
      statRanks:{Magic:"S",Mana:"S",Body:"S",Power:"S",Knowledge:"S"},
      unlockedActiveSkillIds:array(definition.skillPools?.active).map(skill=>String(skill?.id||"")).filter(Boolean),
      unlockedPassiveSkillIds:array(definition.skillPools?.passive).map(skill=>String(skill?.id||"")).filter(Boolean),
      unlockedUltimateSkillIds:[],status:"active",isHumanoid:definition.isHumanoid===true,
      canUseWeapons:definition.canUseWeapons===true,elementalAffinity:definition.elementalAffinity||null,
      attackElement:definition.attackElement||definition.elementalAffinity||null,
      physicalResistance:definition.physicalResistance,magicalResistance:definition.magicalResistance,
      magicAttackMultiplier:definition.magicAttackMultiplier
    };
  }

  function validateEventAction(action,world,engineState,day,options={}){
    const eventId=safeId(action.eventId,140),idempotencyKey=safeId(action.idempotencyKey,180);
    const category=cleanText(action.category,40).toLowerCase(),title=cleanText(action.title,100);
    const summary=cleanText(action.summary,360),hiddenTruth=cleanText(action.hiddenTruth,500);
    const startDay=integer(action.startDay,day),endDay=integer(action.endDay,day+30);
    const categories=new Set(["natural_disaster","economic_disruption","prosperity","population_migration","treasure_discovery","territorial_condition","mana_surge","cursed_land","demonic_corruption","magical_anomaly","dungeon_mutation","divine_manifestation"]);
    const publicDescription=cleanText(action.publicDescription,360),rumorDescription=cleanText(action.rumorDescription,360);
    if(!eventId||!idempotencyKey||!categories.has(category)||!title||!summary||!hiddenTruth||
      startDay<day||endDay<startDay||endDay>day+CONFIG.maxEventDurationDays)
      return {ok:false,reason:"invalid_event_identity_or_lifecycle"};
    if(!publicTextSafe(title)||!publicTextSafe(summary)||
      action.publicDescription!=null&&!publicTextSafe(publicDescription)||
      action.rumorDescription!=null&&!publicTextSafe(rumorDescription))
      return {ok:false,reason:"protected_human_lore_cannot_appear_in_public_event_text"};
    const effectResult=validateEventEffect(world,engineState,category,action.effects,day,options);
    if(!effectResult.ok)return effectResult;
    if(["dungeon_mutation","divine_manifestation"].includes(effectResult.effect.type)&&startDay!==day)
      return {ok:false,reason:"divine_dungeon_mutations_and_manifestations_must_start_on_the_current_review_day"};
    if(effectResult.effect.type==="divine_manifestation"&&endDay-startDay>14)
      return {ok:false,reason:"divine_manifestation_lifetime_cannot_exceed_14_days"};
    const targetCountryIds=array(action.targetCountryIds).map(value=>safeId(value)).filter(Boolean);
    const targetTileIds=array(action.targetTileIds).map(value=>safeId(value)).filter(Boolean);
    if(targetCountryIds.length!==array(action.targetCountryIds).length||targetTileIds.length!==array(action.targetTileIds).length||
      targetCountryIds.length>CONFIG.maxEventTargetCount||targetTileIds.length>CONFIG.maxEventTargetCount||
      targetCountryIds.some(id=>!outerCountry(world,id))||targetTileIds.some(id=>!territoryInfo(world,id)))
      return {ok:false,reason:"invalid_event_targets"};
    if(effectResult.effect.countryId&&!targetCountryIds.includes(effectResult.effect.countryId))targetCountryIds.push(effectResult.effect.countryId);
    for(const item of effectResult.effect.modifiers||[])if(!targetCountryIds.includes(item.countryId))targetCountryIds.push(item.countryId);
    for(const key of ["sourceCountryId","destinationCountryId"])if(effectResult.effect[key]&&!targetCountryIds.includes(effectResult.effect[key]))targetCountryIds.push(effectResult.effect[key]);
    if(effectResult.effect.tileId&&!targetTileIds.includes(effectResult.effect.tileId))targetTileIds.push(effectResult.effect.tileId);
    for(const key of ["sourceTileId","destinationTileId"])if(effectResult.effect[key]&&!targetTileIds.includes(effectResult.effect[key]))targetTileIds.push(effectResult.effect[key]);
    for(const item of effectResult.effect.states||[])if(!targetTileIds.includes(item.tileId))targetTileIds.push(item.tileId);
    for(const tileId of effectResult.effect.tileIds||[])if(!targetTileIds.includes(tileId))targetTileIds.push(tileId);
    if(effectResult.effect.dungeonSiteId&&effectResult.effect.tileId&&!targetTileIds.includes(effectResult.effect.tileId))targetTileIds.push(effectResult.effect.tileId);
    if(targetCountryIds.length>CONFIG.maxEventTargetCount||targetTileIds.length>CONFIG.maxEventTargetCount)
      return {ok:false,reason:"event_target_limit_exceeded"};
    const discovery=object(action.discoveryRules),visibility=cleanText(discovery.visibility||"hidden",16).toLowerCase();
    const visibleToCountryIds=array(discovery.visibleToCountryIds).map(value=>safeId(value)).filter(Boolean);
    if(!["hidden","rumor","public"].includes(visibility)||visibleToCountryIds.length!==array(discovery.visibleToCountryIds).length||
      visibleToCountryIds.some(id=>!outerCountry(world,id)))
      return {ok:false,reason:"invalid_event_discovery_rules"};
    const oneTime=["population_disaster","population_migration","treasure_discovery"].includes(effectResult.effect.type);
    return {ok:true,event:{id:eventId,idempotencyKey,category,title,summary,hiddenTruth,
      publicDescription:publicDescription||null,rumorDescription:rumorDescription||null,
      targetCountryIds:[...new Set(targetCountryIds)],targetTileIds:[...new Set(targetTileIds)],
      startDay,endDay,severity:cleanText(action.severity||effectResult.effect.severity||"ordinary",24).toLowerCase(),
      effects:effectResult.effect,discoveryRules:{visibility,visibleToCountryIds:[...new Set(visibleToCountryIds)],
        revealOnArrival:discovery.revealOnArrival!==false,requiredPartyId:safeId(discovery.requiredPartyId||effectResult.effect.partyId)||null},
      discoveredToCountryIds:[],discoveredToDemonLord:false,
      provenance:{source:cleanText(action.provenance?.source||"world_director",32),requestId:null,actionIndex:null},
      status:oneTime?"pending_resolution":(startDay>day?"scheduled":"active"),
      createdDay:day,updatedDay:day,effectResolved:false,resolution:null,changeHistory:[]}};
  }
  function expeditionAtTreasure(world,partyId,tileId){
    return Object.values(object(world?.expeditions?.parties)).find(expedition=>{
      const partyMatches=partyId==="player"?expedition?.kind==="player":String(expedition?.partyId||"")===partyId;
      return partyMatches&&expedition.status==="arrived"&&String(expedition.currentTileId||"")===tileId&&
        String(expedition.missionStatus||"")!=="returned";
    })||null;
  }
  function applyResolvedEvent(state,world,engineState,event,day,options={}){
    const effect=event.effects;
    if(effect.type==="population_disaster"){
      const tile=territoryInfo(world,effect.tileId),country=innerCountry(engineState,effect.countryId);
      const registry=engineState?.world?.order?.namedAdventurers,countryPopulation=Math.max(0,integer(country?.currentPopulation));
      if(!tile||tile.type!=="city"||tile.owner!=="order"||tile.countryId!==effect.countryId||tile.population<1||!country||!registry)
        return {accepted:false,reason:"disaster_target_is_no_longer_an_order_city"};
      const range=CONFIG.disasterSeverityRates[effect.severity];
      if(!range)return {accepted:false,reason:"invalid_disaster_severity"};
      const ratio=range[0]+stableUnit(event.id+"|"+day+"|disaster")*(range[1]-range[0]);
      const deaths=Math.min(tile.population,Math.max(1,Math.floor(tile.population*ratio)));
      if(countryPopulation<deaths)return {accepted:false,reason:"country_population_no_longer_covers_city_loss"};
      const beforeTotal=Math.max(0,integer(world.population.total)),beforeRegistry=Math.max(0,integer(registry.totalPopulation));
      world.population.populationByTile[tile.tileId]=tile.population-deaths;
      country.currentPopulation=countryPopulation-deaths;registry.totalPopulation=Math.max(0,beforeRegistry-deaths);
      const reconciled=reconcileOuterPopulation(world);
      if(!reconciled.ok||reconciled.total!==beforeTotal-deaths){
        world.population.populationByTile[tile.tileId]=tile.population;
        country.currentPopulation=countryPopulation;registry.totalPopulation=beforeRegistry;
        reconcileOuterPopulation(world);
        return {accepted:false,reason:"population_death_reconciliation_failed"};
      }
      state.population.lastOrderPopulation=reconciled.byFaction.order;
      return {accepted:true,resolution:{effectType:effect.type,tileId:tile.tileId,countryId:effect.countryId,
        populationLost:deaths,remainingTilePopulation:world.population.populationByTile[tile.tileId],severity:effect.severity}};
    }
    if(effect.type==="population_migration"){
      const source=territoryInfo(world,effect.sourceTileId),destination=territoryInfo(world,effect.destinationTileId);
      const sourceCountry=innerCountry(engineState,effect.sourceCountryId),destinationCountry=innerCountry(engineState,effect.destinationCountryId);
      const registry=engineState?.world?.order?.namedAdventurers,amount=integer(effect.amount,0);
      const sourceBefore=Math.max(0,integer(sourceCountry?.currentPopulation)),destinationBefore=Math.max(0,integer(destinationCountry?.currentPopulation));
      const totalBefore=Math.max(0,integer(world.population.total)),registryBefore=Math.max(0,integer(registry?.totalPopulation));
      const destinationOuter=outerCountry(world,effect.destinationCountryId);
      const orderCap=state.population.orderStartingCap,orderBefore=currentFactionPopulation(world,"order");
      if(!source||!destination||source.countryId!==effect.sourceCountryId||destination.countryId!==effect.destinationCountryId||
        !["order","neutral"].includes(source.owner)||destination.owner!=="neutral"||
        String(destinationOuter?.factionAlignment||"").toLowerCase()==="order"||
        Math.max(0,integer(destinationOuter?.population?.order))>0||countryHasOrderResidents(world,effect.destinationCountryId)||
        source.population<amount||!sourceCountry||!destinationCountry||!registry||sourceBefore<amount)
        return {accepted:false,reason:"migration_conditions_changed_before_resolution"};
      world.population.populationByTile[source.tileId]=source.population-amount;
      world.population.populationByTile[destination.tileId]=destination.population+amount;
      sourceCountry.currentPopulation=sourceBefore-amount;destinationCountry.currentPopulation=destinationBefore+amount;
      const reconciled=reconcileOuterPopulation(world),orderAfter=currentFactionPopulation(world,"order");
      if(!reconciled.ok||reconciled.total!==totalBefore||orderAfter>orderBefore||
        (orderCap!==null&&orderCap!==undefined&&orderAfter>orderCap)){
        world.population.populationByTile[source.tileId]=source.population;
        world.population.populationByTile[destination.tileId]=destination.population;
        sourceCountry.currentPopulation=sourceBefore;destinationCountry.currentPopulation=destinationBefore;
        registry.totalPopulation=registryBefore;reconcileOuterPopulation(world);
        return {accepted:false,reason:"migration_population_conservation_failed"};
      }
      state.population.lastOrderPopulation=orderAfter;
      return {accepted:true,resolution:{effectType:effect.type,sourceCountryId:effect.sourceCountryId,
        destinationCountryId:effect.destinationCountryId,sourceTileId:source.tileId,
        destinationTileId:destination.tileId,amount,worldPopulationPreserved:true,orderPopulationUnchanged:true}};
    }
    if(effect.type==="treasure_discovery"){
      if(state.treasureClaims.includes(event.id))return {accepted:false,reason:"treasure_already_claimed"};
      const expedition=expeditionAtTreasure(world,effect.partyId,effect.tileId);
      if(!expedition)return {accepted:false,reason:"treasure_requires_party_arrival_at_exact_tile"};
      const reward=effect.reward||{},catalog=options.itemCatalog;
      const instance=reward.itemId?catalog?.create?.(reward.itemId):null;
      if(reward.itemId&&(!instance||String(instance.id||instance.catalogId||"")!==reward.itemId))
        return {accepted:false,reason:"catalogue_item_instance_unavailable"};
      if(reward.recipientType==="country"){
        const country=innerCountry(engineState,reward.recipientId);
        if(!country)return {accepted:false,reason:"treasure_country_recipient_missing"};
        country.intelTreasury=Math.max(0,integer(country.intelTreasury))+reward.gold;
        country.intelSilver=Math.max(0,integer(country.intelSilver))+reward.silver;
        country.intelCopper=Math.max(0,integer(country.intelCopper))+reward.copper;
      }else{
        const inventory=engineState.inventory=object(engineState.inventory);
        inventory.items=array(inventory.items);inventory.gold=Math.max(0,integer(inventory.gold))+reward.gold;
        inventory.silver=Math.max(0,integer(inventory.silver))+reward.silver;
        inventory.copper=Math.max(0,integer(inventory.copper))+reward.copper;
        if(reward.itemId){
          const existing=inventory.items.find(item=>String(item.catalogId||item.key||item.id)===reward.itemId);
          if(existing)existing.count=Math.max(0,integer(existing.count))+reward.itemCount;
          else inventory.items.push({...clone(instance),key:reward.itemId,catalogId:reward.itemId,count:reward.itemCount});
        }
      }
      listPushBounded(state.treasureClaims,event.id,CONFIG.maxEventRecords);
      const discoveredCountryId=safeId(expedition.countryId||engineState?.world?.order?.namedAdventurers?.parties?.[effect.partyId]?.countryId);
      if(discoveredCountryId&&!event.discoveredToCountryIds.includes(discoveredCountryId))event.discoveredToCountryIds.push(discoveredCountryId);
      return {accepted:true,resolution:{effectType:effect.type,tileId:effect.tileId,partyId:effect.partyId,
        recipientType:reward.recipientType,recipientId:reward.recipientId,gold:reward.gold,silver:reward.silver,
        copper:reward.copper,itemId:reward.itemId,itemCount:reward.itemId?reward.itemCount:0}};
    }
    return {accepted:false,reason:"event_effect_does_not_have_a_one_time_resolution"};
  }

  function applyAction(state,engineState,pending,action,index,day,requestId,world,effectOptions={}){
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
        targetType:hasMemoryTarget?targetType:null,targetId:hasMemoryTarget?targetId:null,
        source:cleanText(action.provenance?.source||"world_director",32),sourceRequestId:requestId};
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

    if(type==="event_create"){
      const validated=validateEventAction(action,world,engineState,day,effectOptions);
      if(!validated.ok)return {accepted:false,reason:validated.reason};
      const event=validated.event;
      if(state.events.some(item=>item.id===event.id||item.idempotencyKey===event.idempotencyKey))
        return {accepted:false,reason:"event_id_or_idempotency_key_already_exists"};
      if(state.events.filter(item=>["active","scheduled","pending_resolution"].includes(item.status)).length>=CONFIG.maxEventRecords)
        return {accepted:false,reason:"event_capacity_reached"};
      if(event.effects.type==="dungeon_mutation"){
        if(typeof effectOptions.applyDungeonMutation!=="function")return {accepted:false,reason:"dungeon_mutation_adapter_unavailable"};
        let mutationResult;
        try{mutationResult=effectOptions.applyDungeonMutation(clone(event.effects),event.id,event.endDay);}
        catch(error){return {accepted:false,reason:"dungeon_mutation_failed:"+cleanText(error?.message||error,120)};}
        if(!mutationResult||mutationResult.ok!==true)return {accepted:false,reason:cleanText(mutationResult?.reason||"dungeon_mutation_rejected",180)};
        event.effects.mutationReceipt=clone(mutationResult.receipt||{});
      }
      event.provenance.requestId=requestId;event.provenance.actionIndex=index;
      listPushBounded(state.events,event,CONFIG.maxEventRecords);
      if(event.discoveryRules.visibility!=="public"&&typeof effectOptions.addHiddenEventSignal==="function"){
        const isRumor=event.discoveryRules.visibility==="rumor";
        effectOptions.addHiddenEventSignal({
          id:"dungeon-master:"+event.id,eventId:event.id,targetType:"world",
          targetId:event.targetTileIds[0]||event.targetCountryIds[0]||null,
          regionId:event.targetCountryIds[0]||null,startsOnDay:event.startDay,
          durationDays:Math.max(1,event.endDay-event.startDay+1),
          clue:isRumor?(event.rumorDescription||"Rumors suggest unusual conditions in the affected area."):"Scouts may detect unusual world conditions in the affected area.",
          publicTitle:isRumor?(event.title||"Unusual world conditions reported"):"Unusual world conditions reported",
        });
      }
      listPushBounded(state.eventRecords,{id:event.id,category:event.category,title:event.title,summary:event.summary,
        day,status:"created",requestId},CONFIG.maxEventRecords);
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:event.title});
      return {accepted:true,type,eventId:event.id,status:event.status};
    }
    if(type==="event_update"){
      const eventId=safeId(action.eventId,140),event=state.events.find(item=>item.id===eventId),updates=object(action.updates);
      if(!event||!["active","scheduled","pending_resolution"].includes(event.status)||event.effectResolved)
        return {accepted:false,reason:"event_not_modifiable"};
      if(["dungeon_mutation","divine_manifestation"].includes(String(event.effects?.type||""))||
        ["dungeon_mutation","divine_manifestation"].includes(String(object(action.updates).effects?.type||"")))
        return {accepted:false,reason:"divine_dungeon_mutations_and_manifestations_cannot_be_retargeted_after_application"};
      const next={...event};
      for(const field of ["title","summary","hiddenTruth","publicDescription","rumorDescription"]){
        if(updates[field]!==undefined){
          const value=cleanText(updates[field],field==="hiddenTruth"?500:(field==="title"?100:360));
          if(!value&&["title","summary","hiddenTruth"].includes(field))return {accepted:false,reason:"event_core_text_cannot_be_empty"};
          if(field!=="hiddenTruth"&&!publicTextSafe(value))
            return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_event_text"};
          next[field]=value||null;
        }
      }
      if(updates.startDay!==undefined)next.startDay=integer(updates.startDay,-1);
      if(updates.endDay!==undefined)next.endDay=integer(updates.endDay,-1);
      if((updates.startDay!==undefined&&next.startDay<day)||next.endDay<Math.max(day,next.startDay)||next.endDay>day+CONFIG.maxEventDurationDays)
        return {accepted:false,reason:"invalid_updated_event_lifecycle"};
      if(updates.targetCountryIds!==undefined){
        const ids=array(updates.targetCountryIds).map(value=>safeId(value)).filter(Boolean);
        if(ids.length!==array(updates.targetCountryIds).length||ids.length>CONFIG.maxEventTargetCount||ids.some(id=>!outerCountry(world,id)))
          return {accepted:false,reason:"invalid_updated_country_targets"};
        next.targetCountryIds=ids;
      }
      if(updates.targetTileIds!==undefined){
        const ids=array(updates.targetTileIds).map(value=>safeId(value)).filter(Boolean);
        if(ids.length!==array(updates.targetTileIds).length||ids.length>CONFIG.maxEventTargetCount||ids.some(id=>!territoryInfo(world,id)))
          return {accepted:false,reason:"invalid_updated_tile_targets"};
        next.targetTileIds=ids;
      }
      if(updates.effects!==undefined){
        const validated=validateEventEffect(world,engineState,event.category,updates.effects,day,effectOptions);
        if(!validated.ok)return {accepted:false,reason:validated.reason};
        next.effects=validated.effect;
        const countryIds=[...array(next.targetCountryIds)];
        const tileIds=[...array(next.targetTileIds)];
        if(validated.effect.countryId&&!countryIds.includes(validated.effect.countryId))countryIds.push(validated.effect.countryId);
        for(const item of validated.effect.modifiers||[])if(!countryIds.includes(item.countryId))countryIds.push(item.countryId);
        for(const key of ["sourceCountryId","destinationCountryId"])if(validated.effect[key]&&!countryIds.includes(validated.effect[key]))countryIds.push(validated.effect[key]);
        if(validated.effect.tileId&&!tileIds.includes(validated.effect.tileId))tileIds.push(validated.effect.tileId);
        for(const key of ["sourceTileId","destinationTileId"])if(validated.effect[key]&&!tileIds.includes(validated.effect[key]))tileIds.push(validated.effect[key]);
        for(const item of validated.effect.states||[])if(!tileIds.includes(item.tileId))tileIds.push(item.tileId);
        if(countryIds.length>CONFIG.maxEventTargetCount||tileIds.length>CONFIG.maxEventTargetCount)
          return {accepted:false,reason:"event_target_limit_exceeded"};
        next.targetCountryIds=[...new Set(countryIds)];next.targetTileIds=[...new Set(tileIds)];
      }
      if(updates.discoveryRules!==undefined){
        const rules=object(updates.discoveryRules),visibility=cleanText(rules.visibility||event.discoveryRules.visibility,16).toLowerCase();
        const rawIds=rules.visibleToCountryIds??event.discoveryRules.visibleToCountryIds;
        const ids=array(rawIds).map(value=>safeId(value)).filter(Boolean);
        if(!["hidden","rumor","public"].includes(visibility)||ids.length!==array(rawIds).length||ids.some(id=>!outerCountry(world,id)))
          return {accepted:false,reason:"invalid_updated_discovery_rules"};
        next.discoveryRules={...event.discoveryRules,...rules,visibility,visibleToCountryIds:[...new Set(ids)]};
      }
      // Effect targets are mandatory even when a later update tries to remove them
      // from the discovery/filter lists.
      const requiredCountryIds=[...array(next.targetCountryIds)];
      const requiredTileIds=[...array(next.targetTileIds)];
      if(next.effects?.countryId&&!requiredCountryIds.includes(next.effects.countryId))requiredCountryIds.push(next.effects.countryId);
      for(const item of next.effects?.modifiers||[])if(!requiredCountryIds.includes(item.countryId))requiredCountryIds.push(item.countryId);
      for(const key of ["sourceCountryId","destinationCountryId"])if(next.effects?.[key]&&!requiredCountryIds.includes(next.effects[key]))requiredCountryIds.push(next.effects[key]);
      if(next.effects?.tileId&&!requiredTileIds.includes(next.effects.tileId))requiredTileIds.push(next.effects.tileId);
      for(const key of ["sourceTileId","destinationTileId"])if(next.effects?.[key]&&!requiredTileIds.includes(next.effects[key]))requiredTileIds.push(next.effects[key]);
      for(const item of next.effects?.states||[])if(!requiredTileIds.includes(item.tileId))requiredTileIds.push(item.tileId);
      if(requiredCountryIds.length>CONFIG.maxEventTargetCount||requiredTileIds.length>CONFIG.maxEventTargetCount)
        return {accepted:false,reason:"event_target_limit_exceeded"};
      next.targetCountryIds=[...new Set(requiredCountryIds)];
      next.targetTileIds=[...new Set(requiredTileIds)];
      event.changeHistory=array(event.changeHistory);
      listPushBounded(event.changeHistory,{day,requestId,summary:reason||"Event details updated."},20);
      Object.assign(event,next,{updatedDay:day});
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||"Event details updated."});
      return {accepted:true,type,eventId,status:event.status};
    }
    if(type==="event_end"||type==="event_cancel"){
      const eventId=safeId(action.eventId,140),event=state.events.find(item=>item.id===eventId);
      if(!event||!["active","scheduled","pending_resolution"].includes(event.status))
        return {accepted:false,reason:"event_not_open"};
      event.status=type==="event_cancel"?"cancelled":"ended";
      event.endDay=Math.min(integer(event.endDay,day),day);event.endedDay=day;
      if(event.effects?.type==="dungeon_mutation"&&typeof effectOptions.cleanupDungeonMutation==="function"){
        const cleaned=effectOptions.cleanupDungeonMutation(clone(event.effects),event.id);
        if(cleaned?.ok===true){event.mutationsCleaned=true;listPushBounded(state.cleanedDivineEventIds,event.id,CONFIG.maxEventRecords);}
      }
      event.endReason=reason||(type==="event_cancel"?"Cancelled by world director.":"Ended by world director.");
      event.updatedDay=day;markApplied();audit(state,{day,requestId,type,status:"applied",reason:event.endReason});
      return {accepted:true,type,eventId,status:event.status};
    }
    if(type==="event_resolve"){
      const eventId=safeId(action.eventId,140),event=state.events.find(item=>item.id===eventId);
      if(!event||event.status!=="pending_resolution"||event.effectResolved)
        return {accepted:false,reason:"event_not_pending_resolution"};
      if(day<event.startDay||day>event.endDay)return {accepted:false,reason:"event_outside_resolution_window"};
      const applied=applyResolvedEvent(state,world,engineState,event,day,effectOptions);
      if(!applied.accepted)return applied;
      event.status="resolved";event.effectResolved=true;event.resolvedDay=day;
      event.resolutionIdempotencyKey=event.idempotencyKey+":resolve";event.resolution=applied.resolution;
      event.updatedDay=day;markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||event.title});
      return {accepted:true,type,eventId,status:event.status,resolution:applied.resolution};
    }

    if(type.startsWith("quest_")){
      if(typeof effectOptions.applyQuestAction!=="function")return {accepted:false,reason:"quest_adapter_unavailable"};
      const applied=effectOptions.applyQuestAction(clone(action),{requestId,index,day,reason});
      if(!applied?.accepted)return applied||{accepted:false,reason:"quest_action_rejected"};
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||"Quest lifecycle action."});
      return {...applied,accepted:true,type};
    }
    if(type.startsWith("story_")||type.startsWith("convergence_")){
      if(typeof effectOptions.applyStoryAction!=="function")return {accepted:false,reason:"story_adapter_unavailable"};
      const applied=effectOptions.applyStoryAction(clone(action),{requestId,index,day,reason});
      if(!applied?.accepted)return applied||{accepted:false,reason:"story_action_rejected"};
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||"Story direction action."});
      return {...applied,accepted:true,type};
    }
    if(type.startsWith("agent_")||type.startsWith("divine_effect_")||type==="strategic_direction"){
      if(typeof effectOptions.applyAgentAction!=="function")return {accepted:false,reason:"agent_adapter_unavailable"};
      const applied=effectOptions.applyAgentAction(clone(action),{requestId,index,day,reason});
      if(!applied?.accepted)return applied||{accepted:false,reason:"agent_action_rejected"};
      markApplied();audit(state,{day,requestId,type,status:"applied",reason:reason||"Divine agent action."});
      return {...applied,accepted:true,type};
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
      const result=applyAction(state,engineState,request,actions[index],index,day,requestId,world,options);
      if(result.accepted)accepted++;else rejected++;
      results.push(result);
      globalThis.DungeonMasterPlayerChatSystem?.appendEvent?.(world,{
        kind:"world_director_action",requestId,actor:"Dungeon Master",
        status:result.accepted?"success":"rejected",
        message:(result.accepted?"Applied ":"Rejected ")+cleanText(actions[index]?.type,48)+" — "+cleanText(result.reason||actions[index]?.reason||result.recordId||"World action",500)
      },day);
      if(!result.accepted)audit(state,{day,requestId,type:cleanText(actions[index]?.type,48)||"invalid_action",status:"rejected",
        targetType:actions[index]?.targetType,targetId:actions[index]?.targetId,reason:result.reason});
    }
    if(actions.length>CONFIG.maxActionsPerReview){
      rejected+=actions.length-CONFIG.maxActionsPerReview;
      audit(state,{day,requestId,type:"action_limit",status:"rejected",reason:"Actions beyond the per-review limit were discarded."});
    }
    const divineEffects=syncDivineFieldEffects(world,engineState,day);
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
    globalThis.DungeonMasterPlayerChatSystem?.appendEvent?.(world,{kind:"world_review",requestId,actor:"Dungeon Master",status:fallback?"warning":"success",message:summary||"The World Dungeon Master Completed A Review."},day);
    finishInFlight(requestId);
    return {applied:true,requestId,status:request.status,accepted,rejected,results,summary,divineEffects};
  }
  function applyPlayerAction(world,engineState,requestId,actions,options={}){
    const day=Math.max(1,integer(options.day,1)),key=safeId(requestId,160);
    const proposals=Array.isArray(actions)?actions:[actions];
    if(!key||!proposals.length||proposals.length>3||proposals.some(action=>!action||typeof action!=="object"||Array.isArray(action)))
      return {accepted:false,reason:"invalid_player_action_request",results:[]};
    const state=ensure(world,{day});
    const allowed=allowedTargetSets(engineState,world,day);
    const candidates=interestCandidateSets(engineState,world,day,allowed);
    const pending={requestId:key,day,status:"pending",allowedTargets:clone(allowed),
      interestCandidates:{characters:candidates.characters.map(item=>item.id),parties:candidates.parties.map(item=>item.id)}};
    const results=[];
    for(let index=0;index<proposals.length;index++){
      const action=proposals[index];
      const result=applyAction(state,engineState,pending,action,index,day,key,world,options);
      results.push(result);
      globalThis.DungeonMasterPlayerChatSystem?.appendEvent?.(world,{
        kind:"player_requested_action",requestId:key+":"+index,actor:"Dungeon Master",
        status:result.accepted?"success":"rejected",
        message:(result.accepted?"Applied ":"Rejected ")+cleanText(action.type,48)+" — "+cleanText(result.reason||action.reason||result.eventId||"World Action",500)
      },day);
      if(!result.accepted){
        audit(state,{day,requestId:key,type:cleanText(action.type,48)||"player_action",status:"rejected",
          targetType:action.targetType,targetId:action.targetId,reason:result.reason});
        break;
      }
      audit(state,{day,requestId:key,type:cleanText(action.type,48)||"player_action",status:"applied",
        targetType:action.targetType,targetId:action.targetId,reason:cleanText(action.reason||action.summary,240)});
    }
    syncDivineFieldEffects(world,engineState,day);
    return {accepted:results.length===proposals.length&&results.every(item=>item.accepted),results};
  }
  function scriptedFallbackActions(world,day,engineState=null){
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
      ?("Day "+currentDay+": the god observed "+cleanText(latest.title||latest.name||latest.type||"a world event",100)+". "+(flavor[trait]||flavor.indifferent))
      :("Day "+currentDay+": no suitable new spectacle required intervention. "+(flavor[trait]||flavor.indifferent));
    const actions=[{
      type:"memory_add",kind:"observation",importance:1,
      text:observation.slice(0,CONFIG.maxMemoryTextLength),
      provenance:{source:"scripted_fallback"}
    }];

    // One conservative authored event template: a modest, temporary prosperity bonus
    // for an existing Neutral country. It uses the normal event validator and remains
    // ineligible for ORDER or Chaos recipients. No state is changed here.
    const categoryWeight=Number(CONFIG.fallbackEventCategoryWeights.prosperity)||0;
    const personalityScore=clamp(
      (Number(state.personality.greedy||0)*0.30+
       Number(state.personality.strategic||0)*0.30+
       Number(state.personality.favoritist||0)*0.20+
       Number(state.personality.theatrical||0)*0.10+
       Number(state.personality.manipulative||0)*0.10)/100,0,1);
    const selectionChance=clamp((0.06+personalityScore*0.22)*categoryWeight,0,0.28);
    const selectionRoll=stableUnit(String(world.seed||1)+"|dungeon-master-fallback|"+currentDay);
    const innerCountries=engineState?.world?.order?.namedAdventurers?.countries||{};
    const neutralCountries=array(world?.countries?.countries).filter(country=>
      country&&String(country.factionAlignment||"").toLowerCase()==="neutral"&&
      !!innerCountries[String(country.id||"")]&&safeId(country.id)
    ).filter(country=>!array(state.events).some(event=>
      ["active","scheduled","pending_resolution"].includes(String(event?.status||""))&&
      ["income_modifier"].includes(String(event?.effects?.type||""))&&
      array(event.effects?.modifiers).some(modifier=>String(modifier?.countryId||"")===String(country.id))
    )).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    if(selectionRoll<selectionChance&&neutralCountries.length){
      const target=neutralCountries[stableIndex(neutralCountries.length,
        String(world.seed||1)+"|dungeon-master-fallback-country|"+currentDay)];
      const targetId=String(target.id);
      const eventId="dm-fallback-prosperity-day-"+currentDay;
      actions.push({
        type:"event_create",eventId,idempotencyKey:"dm-fallback-prosperity-"+currentDay,
        category:"prosperity",title:"A modest turn of fortune",
        summary:"A small wave of prosperity reaches a Neutral country.",
        publicDescription:"Trade and harvests improve modestly for a short time.",
        hiddenTruth:"A limited scripted fallback blessing was selected because the world director provider was unavailable.",
        targetCountryIds:[targetId],targetTileIds:[],startDay:currentDay,endDay:currentDay+29,
        discoveryRules:{visibility:"public",visibleToCountryIds:[]},
        effects:{type:"income_modifier",modifiers:[{countryId:targetId,modifierPercent:5}]},
        provenance:{source:"scripted_fallback"},
        reason:"Deterministic low-risk prosperity template selected by scripted fallback."
      });
    }
    return actions;
  }
  function stableIndex(length,key){
    const count=Math.max(0,Math.floor(Number(length)||0));
    if(!count)return 0;
    const value=stableUnit(key);
    return Math.min(count-1,Math.floor(value*count));
  }
  function fallbackReview(world,engineState,requestId,day,reason){
    const actions=scriptedFallbackActions(world,day,engineState);
    return applyReview(world,engineState,requestId,{actions},{fallback:true,day,fallbackReason:reason});
  }

  function recordEventDiscoveries(world,day,engineState=null){
    const state=world?.dungeonMaster;if(!state||typeof state!=="object")return {discovered:0,records:[]};
    const expeditions=Object.values(object(world?.expeditions?.parties)),records=[];
    let discovered=0;
    const safeEvent=event=>({
      id:event.id,title:event.title,category:event.category,summary:event.summary,
      publicDescription:event.publicDescription||null,rumorDescription:event.rumorDescription||null,
      targetTileIds:array(event.targetTileIds),startDay:event.startDay,endDay:event.endDay,
      discoveryRules:clone(event.discoveryRules||{})
    });
    const record=(event,ownerType,ownerId,method)=>{
      const discovery={event:safeEvent(event),ownerType,ownerId:String(ownerId||"player"),method,day};
      records.push(discovery);discovered++;
      if(ownerType==="country"&&event.discoveryRules?.visibility==="rumor"){
        const signal=array(engineState?.world?.intelligence?.hiddenSignals).find(item=>String(item.eventId||"")===String(event.id));
        if(signal){
          signal.discoveredByOwners=object(signal.discoveredByOwners);
          signal.discoveredByOwners["order:"+String(ownerId)]={turn:engineState?.meta?.turn||1,operationId:"dungeon_master_rumor_notice"};
        }
      }
      listPushBounded(state.eventRecords,{id:event.id,category:event.category,title:event.title,
        day,status:"discovered",ownerType,ownerId:String(ownerId||"player"),method},CONFIG.maxEventRecords);
    };
    // Existing intelligence-operation ownership records hidden event discoveries
    // separately for the Demon Lord and each country/guild reporting channel.
    const signals=array(engineState?.world?.intelligence?.hiddenSignals);
    for(const signal of signals.filter(item=>item?.eventId&&item?.discoveredByOwners)){
      const event=state.events.find(item=>item.id===String(signal.eventId));
      if(!event)continue;
      event.discoveredToCountryIds=array(event.discoveredToCountryIds);
      event.discoveredToDemonLord=event.discoveredToDemonLord===true;
      for(const ownerKey of Object.keys(signal.discoveredByOwners)){
        if(ownerKey==="demonLord")event.discoveredToDemonLord=true;
        else if(ownerKey.startsWith("order:")){
          const countryId=safeId(ownerKey.slice(6));
          if(countryId&&!event.discoveredToCountryIds.includes(countryId))event.discoveredToCountryIds.push(countryId);
        }
      }
    }
    for(const event of array(state.events)){
      if(!["active","scheduled","pending_resolution"].includes(event.status)||day<integer(event.startDay)||day>integer(event.endDay))continue;
      event.discoveredToCountryIds=array(event.discoveredToCountryIds);
      event.discoveredToDemonLord=event.discoveredToDemonLord===true;
      const rules=object(event.discoveryRules),countryIds=[];
      if(rules.visibility==="public")countryIds.push(...array(event.targetCountryIds),...array(rules.visibleToCountryIds));
      if(rules.visibility==="rumor")countryIds.push(...array(rules.visibleToCountryIds));
      for(const countryId of [...new Set(countryIds.map(value=>safeId(value)).filter(Boolean))]){
        if(!event.discoveredToCountryIds.includes(countryId)){
          event.discoveredToCountryIds.push(countryId);record(event,"country",countryId,rules.visibility);
        }
      }
      if(rules.visibility==="public"&&!event.discoveredToDemonLord){
        event.discoveredToDemonLord=true;record(event,"demonLord","player","public");
      }
      if(rules.revealOnArrival===false)continue;
      for(const expedition of expeditions){
        if(expedition?.status!=="arrived"||String(expedition.missionStatus||"")==="returned")continue;
        const tileId=String(expedition.currentTileId||"");
        if(!array(event.targetTileIds).includes(tileId))continue;
        const partyId=expedition.kind==="player"?"player":String(expedition.partyId||"");
        if(rules.requiredPartyId&&rules.requiredPartyId!==partyId)continue;
        if(expedition.kind==="player"){
          if(!event.discoveredToDemonLord){
            event.discoveredToDemonLord=true;record(event,"demonLord","player","arrival");
          }
          continue;
        }
        const countryId=safeId(expedition.countryId||territoryInfo(world,tileId)?.countryId||
          world?.dungeonMaster?.interestCountryByParty?.[partyId]||
          engineState?.world?.order?.namedAdventurers?.parties?.[partyId]?.countryId);
        if(countryId&&!event.discoveredToCountryIds.includes(countryId)){
          event.discoveredToCountryIds.push(countryId);record(event,"country",countryId,"arrival");
        }
      }
    }
    return {discovered,records};
  }

  function syncDivineFieldEffects(world,engineState,day){
    const state=world?.dungeonMaster;
    if(!state||typeof state!=="object"||!engineState)return {updated:0,day:Math.max(1,integer(day,1))};
    const current=Math.max(1,integer(day,1)),turn=Math.max(1,(current-1)*3+1);
    const active=array(state.events).filter(event=>["active","scheduled"].includes(event.status)&&
      current>=integer(event.startDay,1)&&current<=integer(event.endDay,current)&&event.effects?.type==="divine_field");
    const actors=new Map(),add=(record,fallbackTile=null,fallbackId=null)=>{
      if(!record||typeof record!=="object")return;
      const id=String(record.id||fallbackId||"");if(!id)return;
      if(!actors.has(id))actors.set(id,{record,fallbackTile,id});
    };
    const ownerTile=engineState.player?.territory?.id||world.startTerritoryId;
    add(engineState.player,ownerTile,"player");
    for(const unit of array(engineState.units))add(unit,ownerTile);
    for(const vassal of array(engineState.vassals))add(vassal,ownerTile);
    const registry=registryOf(engineState);
    for(const bucket of ["adventurers","governmentHeads","parties"])
      for(const record of Object.values(object(registry[bucket])))add(record,record?.currentTileId||record?.territoryId||record?.tileId||null);
    for(const actor of Object.values(object(world?.expeditions?.scheduler?.rivalDemonLords)))add(actor,actor?.tileId||actor?.homeTerritoryId||null);
    let updated=0;
    for(const {record,fallbackTile,id} of actors.values()){
      const tileId=String(record.currentTileId||record.territoryId||record.tileId||record.worldTileId||fallbackTile||"");
      const retained=array(record.divineEffects).filter(effect=>effect?.source!=="dungeon_master");
      for(const event of active){
        if(!array(event.effects.tileIds).includes(tileId))continue;
        const profile=DIVINE_FIELD_PROFILES[event.effects.profile];if(!profile)continue;
        retained.push({id:event.id+":divine:"+id,eventId:event.id,source:"dungeon_master",
          profile:event.effects.profile,magicMultiplier:profile.magicMultiplier,
          manaRegenMultiplier:profile.manaRegenMultiplier,manaCostMultiplier:profile.manaCostMultiplier,
          startTurn:Math.max(1,(integer(event.startDay,1)-1)*3+1),expiresAtTurn:Math.max(turn,integer(event.endDay,current)*3)});
      }
      const next=retained.slice(-12);
      if(JSON.stringify(record.divineEffects||[])!==JSON.stringify(next)){record.divineEffects=next;updated++;}
    }
    return {updated,day:current,activeEvents:active.length};
  }
  function cleanupExpiredDungeonMutations(world,engineState,day,options={}){
    const state=world?.dungeonMaster;if(!state||typeof state!=="object")return {cleaned:0};
    let cleaned=0;
    for(const event of array(state.events)){
      if(event.effects?.type!=="dungeon_mutation"||!["expired","ended","cancelled"].includes(event.status)||
        event.mutationsCleaned===true||array(state.cleanedDivineEventIds).includes(event.id))continue;
      if(typeof options.cleanupDungeonMutation!=="function")continue;
      const result=options.cleanupDungeonMutation(clone(event.effects),event.id);
      if(result?.ok===true){
        event.mutationsCleaned=true;event.mutationsCleanedDay=Math.max(1,integer(day,1));
        listPushBounded(state.cleanedDivineEventIds,event.id,CONFIG.maxEventRecords);cleaned++;
      }
    }
    return {cleaned};
  }
  function getActiveDivineFieldEffects(world,day){
    const state=world?.dungeonMaster,current=Math.max(1,integer(day,state?.currentDay||1));
    return array(state?.events).filter(event=>["active","scheduled"].includes(event.status)&&
      current>=integer(event.startDay,1)&&current<=integer(event.endDay,current)&&event.effects?.type==="divine_field")
      .map(event=>({eventId:event.id,profile:event.effects.profile,tileIds:array(event.effects.tileIds).slice(),
        access:event.effects.access,routeMultiplier:event.effects.routeMultiplier,dungeonSiteId:event.effects.dungeonSiteId||null}));
  }
  function getDivineFieldProfile(profileId){
    const profile=DIVINE_FIELD_PROFILES[String(profileId||"").toLowerCase()];
    return profile?clone(profile):null;
  }
  function tick(world,day){
    const state=world?.dungeonMaster;
    if(!state||typeof state!=="object")return {processed:false,day:Math.max(1,integer(day,1))};
    const current=Math.max(1,integer(day,1));
    if(current<=integer(state.review?.lastTickDay,0))return {processed:false,day:current};
    let expiredInterests=0,expiredObjectives=0,expiredEvents=0;
    const expiredEventRecords=[],activatedEventRecords=[],expiredInterestRecords=[],expiredObjectiveRecords=[];
    for(const interest of array(state.interests)){
      if(interest.status==="active"&&interest.expiresDay!=null&&current>integer(interest.expiresDay)){
        interest.status="expired";interest.endedDay=current;interest.endReason="Scheduled expiry";expiredInterests++;
        expiredInterestRecords.push(interest);
      }
    }
    for(const objective of array(state.objectives)){
      if(objective.status==="active"&&objective.expiresDay!=null&&current>integer(objective.expiresDay)){
        objective.status="expired";objective.endedDay=current;objective.endReason="Scheduled expiry";expiredObjectives++;
        expiredObjectiveRecords.push(objective);
      }
    }
    for(const event of array(state.events)){
      if(["active","scheduled","pending_resolution"].includes(event.status)&&current>integer(event.endDay)){
        event.status="expired";event.endedDay=current;event.endReason="Scheduled expiry";event.updatedDay=current;expiredEvents++;
        expiredEventRecords.push(event);
      }else if(event.status==="scheduled"&&current>=integer(event.startDay)){
        event.status="active";event.updatedDay=current;activatedEventRecords.push(event);
      }
    }
    state.review=object(state.review);state.review.lastTickDay=current;state.currentDay=current;
    if(expiredInterests||expiredObjectives||expiredEvents)audit(state,{day:current,type:"expiry_tick",status:"completed",
      reason:expiredInterests+" interest(s), "+expiredObjectives+" objective(s), and "+expiredEvents+" event(s) expired."});
    const chat=globalThis.DungeonMasterPlayerChatSystem;
    for(const event of activatedEventRecords)chat?.appendEvent?.(world,{kind:"world_event_activated",actor:"Dungeon Master",status:"success",
      message:"The God’s Event Is Now Active: "+cleanText(event.title||event.id,140)+"."},current);
    for(const event of expiredEventRecords)chat?.appendEvent?.(world,{kind:"world_event_expired",actor:"Dungeon Master",status:"info",
      message:"The God’s Event Has Ended: "+cleanText(event.title||event.id,140)+"."},current);
    for(const interest of expiredInterestRecords)chat?.appendEvent?.(world,{kind:"interest_expired",actor:"Dungeon Master",status:"info",
      message:"The God’s Watch Over "+cleanText(interest.targetId||interest.id,100)+" Has Ended."},current);
    for(const objective of expiredObjectiveRecords)chat?.appendEvent?.(world,{kind:"objective_expired",actor:"Dungeon Master",status:"info",
      message:"The God’s Objective Has Ended: "+cleanText(objective.title||objective.id,140)+"."},current);
    return {processed:true,day:current,expiredInterests,expiredObjectives,expiredEvents,activatedEvents:activatedEventRecords.length};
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
    const reasons=[],eligibleCharacterIds=[],eligiblePartyIds=[],eligibleAgentIds=[];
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
    // Event-owned champions, avatars and temporary raiding parties are watched only
    // while their source event/assignment is active; they are not ordinary party records.
    for(const agent of array(world?.dungeonMaster?.agents?.records)){
      if(!agent||!["active","deployed","arrived"].includes(String(agent.status||""))||
        d<integer(agent.startDay,1)||d>integer(agent.endDay,0))continue;
      const sourceEvent=array(state.events).find(event=>event&&String(event.id)===String(agent.sourceEventId||"")&&
        ["active","scheduled"].includes(String(event.status||""))&&d>=integer(event.startDay,1)&&d<=integer(event.endDay,d));
      if(!sourceEvent)continue;
      const assignedIds=new Set([
        agent.combatant?.id,
        ...array(agent.roster).map(member=>member?.id),
        ...array(agent.memberIds)
      ].filter(Boolean).map(String));
      const represented=members.filter(member=>isLiveRecord(member)&&
        (assignedIds.has(String(member.id||""))||String(member.partyId||"")===String(agent.id)));
      const present=partyIds.has(String(agent.id||""))||represented.length>0;
      if(!present)continue;
      const agentId=String(agent.id||"");
      if(agentId&&!eligibleAgentIds.includes(agentId))eligibleAgentIds.push(agentId);
      if(agentId&&!eligiblePartyIds.includes(agentId))eligiblePartyIds.push(agentId);
      for(const member of represented){
        const memberId=String(member.id||"");
        if(memberId&&!eligibleCharacterIds.includes(memberId))eligibleCharacterIds.push(memberId);
      }
      reasons.push("temporary_divine_agent_assignment");
    }
    return {eligible:eligibleCharacterIds.length>0||eligiblePartyIds.length>0,
      reasons:[...new Set(reasons)],characterIds:eligibleCharacterIds,partyIds:eligiblePartyIds,
      agentIds:eligibleAgentIds,day:d};
  }
  const BATTLE_OUTCOMES=Object.freeze(["Domination","Decisive","Pyrrhic Victory","Draw","Defeat","Crushing Defeat","Wipe"]);
  function beginBattleReview(world,engineState,battle,day,requestId){
    const state=ensure(world,{day}),eligibility=buildBattleEligibility(world,engineState,battle,day);
    const id=safeId(requestId,160);
    if(!eligibility.eligible)return {started:false,reason:"battle_not_eligible",eligibility};
    if(!id)return {started:false,reason:"battle_review_request_id_invalid",eligibility};
    const existing=state.review.battleReviews[id];
    if(existing)return {started:false,duplicate:true,record:clone(existing),eligibility};
    const interestRefs=state.interests.filter(item=>item.status==="active"&&interestIsActive(item,Math.max(1,integer(day,1)))&&
      (eligibility.characterIds.includes(String(item.targetId))||eligibility.partyIds.includes(String(item.targetId))))
      .slice(0,40).map(item=>({id:item.id,chainId:item.chainId,targetType:item.targetType,targetId:item.targetId,
        linkedEventId:item.linkedEventId||null,startedDay:item.startedDay,expiresDay:item.expiresDay??null}));
    const favorSnapshot={
      characters:Object.fromEntries(eligibility.characterIds.slice(0,20).map(targetId=>[targetId,currentFavor(state,"character",targetId)])),
      parties:Object.fromEntries(eligibility.partyIds.slice(0,20).map(targetId=>[targetId,currentFavor(state,"party",targetId)]))
    };
    const baselineOutcome=BATTLE_OUTCOMES.includes(String(battle?.baselineOutcome||""))?String(battle.baselineOutcome):null;
    const record={requestId:id,day:Math.max(1,integer(day,1)),status:"pending",baselineOutcome,finalOutcome:baselineOutcome,
      characterIds:eligibility.characterIds.slice(0,20),partyIds:eligibility.partyIds.slice(0,20),
      agentIds:array(eligibility.agentIds).slice(0,20),interestRefs,favorSnapshot};
    state.review.battleReviews[id]=record;
    const keys=Object.keys(state.review.battleReviews);
    if(keys.length>240)for(const key of keys.slice(0,keys.length-240))delete state.review.battleReviews[key];
    return {started:true,record:clone(record),eligibility};
  }
  function finishBattleReview(world,requestId,decision,details={},day=1){
    const state=ensure(world,{day}),id=safeId(requestId,160),record=state.review.battleReviews[id];
    if(!record)return {updated:false,reason:"battle_review_not_found"};
    if(record.status!=="pending")return {updated:false,duplicate:true,status:record.status};
    record.status="completed";record.decision=["no_intervention","intervention","unavailable","invalid"].includes(String(decision))?String(decision):"invalid";
    record.finishedDay=Math.max(1,integer(day,record.day||1));
    if(details.targetOutcome&&BATTLE_OUTCOMES.includes(String(details.targetOutcome)))record.targetOutcome=String(details.targetOutcome);
    if(details.baselineOutcome&&BATTLE_OUTCOMES.includes(String(details.baselineOutcome)))record.baselineOutcome=String(details.baselineOutcome);
    record.finalOutcome=record.targetOutcome||record.baselineOutcome||null;
    record.reason=cleanText(details.reason||"",240);
    return {updated:true,record:clone(record)};
  }
  function validateBattleIntervention(world,engineState,battle,proposal,day,requestId){
    const state=ensure(world,{day}),eligibility=buildBattleEligibility(world,engineState,battle,day);
    const id=safeId(requestId,160),targetOutcome=String(proposal?.targetOutcome||"");
    if(!eligibility.eligible)return {accepted:false,reason:"battle_not_eligible",eligibility};
    if(!id)return {accepted:false,reason:"battle_review_request_id_invalid",eligibility};
    const pendingReview=state.review.battleReviews[id];
    if(!pendingReview||pendingReview.status!=="pending")
      return {accepted:false,reason:"battle_review_not_pending",eligibility};
    state.review.battleInterventions=Array.isArray(state.review.battleInterventions)?state.review.battleInterventions:[];
    if(state.review.battleInterventions.some(item=>item&&item.requestId===id))
      return {accepted:false,duplicate:true,reason:"battle_review_already_applied",eligibility};
    if(!BATTLE_OUTCOMES.includes(targetOutcome))
      return {accepted:false,reason:"battle_outcome_not_allowed",eligibility};
    const reason=cleanText(proposal?.reason||"",240);
    const record={requestId:id,day:Math.max(1,integer(day,1)),targetOutcome,reason,
      baselineOutcome:BATTLE_OUTCOMES.includes(String(battle?.baselineOutcome||""))?String(battle.baselineOutcome):pendingReview.baselineOutcome||null,
      finalOutcome:targetOutcome,characterIds:eligibility.characterIds.slice(0,20),
      partyIds:eligibility.partyIds.slice(0,20),agentIds:array(eligibility.agentIds).slice(0,20),
      interestRefs:clone(pendingReview.interestRefs||[]),favorSnapshot:clone(pendingReview.favorSnapshot||{})};
    state.review.battleInterventions.push(record);
    if(state.review.battleInterventions.length>240)state.review.battleInterventions.splice(0,state.review.battleInterventions.length-240);
    return {accepted:true,validated:true,...clone(record),eligibility};
  }

  function getIncomeModifiers(world,day){
    const state=world?.dungeonMaster;if(!state||typeof state!=="object")return [];
    const current=Math.max(1,integer(day,state.currentDay||1)),result=[];
    for(const event of array(state.events)){
      if(!["active","scheduled"].includes(event.status)||current<integer(event.startDay)||current>integer(event.endDay))continue;
      if(event.effects?.type!=="income_modifier")continue;
      for(const item of array(event.effects.modifiers)){
        const countryId=safeId(item?.countryId),modifierPercent=Number(item?.modifierPercent);
        if(countryId&&Number.isInteger(modifierPercent)&&modifierPercent>=-75&&modifierPercent<=100)
          result.push({eventId:event.id,countryId,modifierPercent});
      }
    }
    return result.slice(0,CONFIG.maxEventRecords*12);
  }

  function describe(world){
    const state=ensure(world);
    return {
      version:state.version,lore:clone(state.lore),personality:clone(state.personality),
      interests:state.interests.map(item=>clone(item)),objectives:state.objectives.map(item=>clone(item)),
      review:clone(state.review),events:state.events.map(item=>clone(item)),population:clone(state.population),memoryCount:state.memory.length,auditCount:state.audit.length
    };
  }
  return Object.freeze({
    VERSION,LORE_PRIMER_VERSION,COUNTRY_GUILD_INCOME_PER_POPULATION_COPPER,COUNTRY_GUILD_INCOME_SHARE,COUNTRY_GUILD_INCOME_INTERVAL_DAYS,CONFIG,DIVINE_FIELD_PROFILES,ensure,tick,dueReviewDay,beginReview,applyReview,fallbackReview,
    buildReviewContext,buildBattleEligibility,beginBattleReview,finishBattleReview,validateBattleIntervention,BATTLE_OUTCOMES,isCanonicalStoryCharacter,getFavor,adjustFavor,applyPlayerAction,getIncomeModifiers,getDivineFieldProfile,getActiveDivineFieldEffects,activeDivineManifestation,buildDivineManifestationCombatant,consumeDivineManifestation,
    syncDivineFieldEffects,cleanupExpiredDungeonMutations,recordEventDiscoveries,describe,scriptedFallbackActions,
    _resetInFlightForTests:()=>activeRequestIds.clear()
  });
});
