(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.WorldRaidScheduler=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const warManagement=root?.WarManagement||(typeof require==="function"?require("./war-management.js"):null);

  const VERSION=1;
  const MIN_RAID_INTEL_CONFIDENCE=35;
  const PARTY_REORGANIZATION_INTERVAL_DAYS=10;
  const MAX_PARTY_REORGANIZATION_PARTIES_PER_COUNTRY=48;
  const MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY=4;
  const MAX_FOREIGN_PARTY_CANDIDATES_PER_COUNTRY=12;
  const RANKS=["F","E","D","C","B","A","S"];
  const RANK_SCORE=Object.freeze({F:0,E:1,D:2,C:3,B:4,A:5,S:6,"S+":6,SS:6,SSR:6});
  const ACTIVE_PARTY_STATUSES=new Set(["active"]);
  const OPEN_REQUEST_STATUSES=new Set(["open","offered"]);
  const HOSTILE_OBJECTIVES=new Set(["dungeon_clear","vengeance","dungeon_snipe","rival_attack","demon_party_hunt","war_attack","war_recruitment","assassination","high_value_elimination"]);
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const clone=value=>JSON.parse(JSON.stringify(value));
  const number=(value,fallback=0)=>Number.isFinite(Number(value))?Number(value):fallback;
  const list=value=>Array.isArray(value)?value:[];
  const object=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};

  function hash(value){
    const text=String(value??"");
    let h=2166136261;
    for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
    return h>>>0;
  }
  function roll(world,key,day){
    return hash(String(world?.schedulerSeed||world?.seed||1)+"|world-raid|"+String(key)+"|"+String(day)) / 4294967296;
  }
  function nextId(state,prefix){
    const id=String(prefix||"raid")+"-"+Math.max(1,Math.floor(number(state.nextId,1)));
    state.nextId=Math.max(1,Math.floor(number(state.nextId,1)))+1;
    return id;
  }
  function ensure(world,day=1){
    if(!world||typeof world!=="object")throw new Error("A world state is required for the raid scheduler.");
    const expeditions=world.expeditions||(world.expeditions={version:1,nextId:1,parties:{},events:[],encounters:[],notices:[],lastProcessedDay:Math.max(1,Math.floor(number(day,1)))});
    expeditions.parties=object(expeditions.parties);
    const state=expeditions.scheduler||(expeditions.scheduler={});
    state.version=VERSION;
    state.nextId=Math.max(1,Math.floor(number(state.nextId,1)));
    state.lastProcessedDay=Number.isFinite(Number(state.lastProcessedDay))?Math.max(0,Math.floor(Number(state.lastProcessedDay))):Math.max(0,Math.floor(number(day,1))-1);
    state.requests=list(state.requests);
    state.pendingOperations=object(state.pendingOperations);
    state.pendingConquestChoices=object(state.pendingConquestChoices);
    state.pendingDemonLordSurrenders=object(state.pendingDemonLordSurrenders);
    state.surrenderHistory=list(state.surrenderHistory);
    state.history=list(state.history);
    state.events=list(state.events);
    state.dungeonSites=list(state.dungeonSites);
    state.countryThreat=object(state.countryThreat);
    state.rivalDemonLords=list(state.rivalDemonLords);
    state.dailyDispatchCount=Math.max(0,Math.floor(number(state.dailyDispatchCount)));
    state.dailyDispatchDay=Math.max(0,Math.floor(number(state.dailyDispatchDay)));
    state.partyDecisionBuckets=object(state.partyDecisionBuckets);
    state.partyDecisionDayById=object(state.partyDecisionDayById);
    state.partyScheduleInitialized=!!state.partyScheduleInitialized;
    state.nextPartyReorganizationDay=Number.isFinite(Number(state.nextPartyReorganizationDay))&&Number(state.nextPartyReorganizationDay)>=1
      ?Math.max(1,Math.floor(Number(state.nextPartyReorganizationDay)))
      :Math.max(1,Math.floor(number(day,1))+PARTY_REORGANIZATION_INTERVAL_DAYS);
    state.lastPartyReorganizationDay=Math.max(0,Math.floor(number(state.lastPartyReorganizationDay)));
    state.partyReorganizationCursorByCountry=object(state.partyReorganizationCursorByCountry);
    return state;
  }
  function registryOf(engineState){
    return engineState?.world?.order?.namedAdventurers||null;
  }
  function ensureCountry(country,day=1){
    if(!country||typeof country!=="object")return null;
    country.reputation=clamp(number(country.reputation,50),0,100);
    // Legacy raidTreasury balances are preserved for old saves but no longer
    // generate new money. Guild operations use each country's actual guild wallets.
    country.raidTreasuryCap=Math.max(0,number(country.raidTreasuryCap,number(country.raidTreasury)));
    country.raidTreasury=Math.max(0,number(country.raidTreasury));
    country.nextRaidDecisionDay=Math.max(0,Math.floor(number(country.nextRaidDecisionDay,day+1+(hash(country.id||country.name)%4))));
    country.nextMigrationCheckDay=Math.max(0,Math.floor(number(country.nextMigrationCheckDay,day+10+(hash(country.id||country.name)%10))));
    country.lastMigrationDay=Math.max(0,Math.floor(number(country.lastMigrationDay)));
    country.raidRequestsIssued=Math.max(0,Math.floor(number(country.raidRequestsIssued)));
    country.forcedConscriptionCount=Math.max(0,Math.floor(number(country.forcedConscriptionCount)));
    return country;
  }
  function ensureParty(party,day=1){
    if(!party||typeof party!=="object")return null;
    party.reputation=clamp(number(party.reputation,50),0,100);
    party.fame=clamp(number(party.fame),0,100);
    party.renown=clamp(number(party.renown),0,100);
    party.infamy=clamp(number(party.infamy),0,100);
    party.rewardBalanceZenny=Math.max(0,number(party.rewardBalanceZenny));
    party.rewardBalanceSilver=Math.max(0,number(party.rewardBalanceSilver));
    party.rewardBalanceCopper=Math.max(0,number(party.rewardBalanceCopper));
    party.vendettas=list(party.vendettas);
    party.worldRaidHistory=list(party.worldRaidHistory);
    party.exploredDungeonIds=list(party.exploredDungeonIds);
    party.worldRaidExpeditionId=party.worldRaidExpeditionId||null;
    party.worldRaidOperationId=party.worldRaidOperationId||null;
    party.worldRaidStatus=party.worldRaidStatus||"idle";
    party.nextWorldDecisionDay=Math.max(0,Math.floor(number(party.nextWorldDecisionDay,day+1+(hash(party.id)%5))));
    party.nextWorldGoalCheckDay=Math.max(0,Math.floor(number(party.nextWorldGoalCheckDay,day+1)));
    party.worldGoal=party.worldGoal||null;
    party.worldTileId=party.worldTileId||party.lastWorldTileId||null;
    party.lastWorldTileId=party.lastWorldTileId||party.worldTileId||null;
    party.worldRequestsAccepted=Math.max(0,Math.floor(number(party.worldRequestsAccepted)));
    party.worldRequestsRefused=Math.max(0,Math.floor(number(party.worldRequestsRefused)));
    return party;
  }
  const CURRENCY_VALUE_COPPER={gold:100000,silver:1000,copper:1};
  function guildCurrencyBalance(guild,currency){
    if(!Object.prototype.hasOwnProperty.call(CURRENCY_VALUE_COPPER,currency))return 0;
    const key=currency==="gold"?"treasury":currency;
    return Math.max(0,Math.floor(number(guild?.[key])));
  }
  function setGuildCurrency(guild,currency,value){
    const key=currency==="gold"?"treasury":currency;
    guild[key]=Math.max(0,Math.floor(number(value)));
    return guild[key];
  }
  function guildValueCopper(guild){
    return ["gold","silver","copper"].reduce((sum,currency)=>sum+guildCurrencyBalance(guild,currency)*CURRENCY_VALUE_COPPER[currency],0);
  }
  function convertGuildWallet(guild,from,to,amount){
    const fromValue=CURRENCY_VALUE_COPPER[from],toValue=CURRENCY_VALUE_COPPER[to];
    if(!fromValue||!toValue||from===to)throw new Error("Choose two different supported currencies.");
    const requested=Math.max(0,Math.floor(number(amount)));
    if(requested<1||requested>guildCurrencyBalance(guild,from))throw new Error("The guild cannot afford that currency conversion.");
    const targetAmount=Math.floor(requested*fromValue/toValue);
    if(targetAmount<1)throw new Error("There is not enough source currency to convert.");
    const sourceUsed=targetAmount*toValue/fromValue;
    if(!Number.isInteger(sourceUsed))throw new Error("The conversion requires whole coins.");
    setGuildCurrency(guild,from,guildCurrencyBalance(guild,from)-sourceUsed);
    setGuildCurrency(guild,to,guildCurrencyBalance(guild,to)+targetAmount);
    return targetAmount;
  }
  function ensureGuildCurrency(guild,currency,amount){
    const required=Math.max(0,Math.floor(number(amount)));
    if(guildCurrencyBalance(guild,currency)>=required)return true;
    if(guildValueCopper(guild)<required*CURRENCY_VALUE_COPPER[currency])return false;
    let deficit=required-guildCurrencyBalance(guild,currency);
    if(currency==="gold"){
      const silverNeeded=deficit*100;
      const fromCopper=Math.min(Math.max(0,silverNeeded-guildCurrencyBalance(guild,"silver")),Math.floor(guildCurrencyBalance(guild,"copper")/1000));
      if(fromCopper>0)convertGuildWallet(guild,"copper","silver",fromCopper*1000);
      if(guildCurrencyBalance(guild,"silver")<silverNeeded)return false;
      convertGuildWallet(guild,"silver","gold",silverNeeded);
    }else if(currency==="silver"){
      const fromCopper=Math.min(deficit,Math.floor(guildCurrencyBalance(guild,"copper")/1000));
      if(fromCopper){convertGuildWallet(guild,"copper","silver",fromCopper*1000);deficit-=fromCopper;}
      if(deficit>0){
        const goldNeeded=Math.ceil(deficit/100);
        if(guildCurrencyBalance(guild,"gold")<goldNeeded)return false;
        convertGuildWallet(guild,"gold","silver",goldNeeded);
      }
    }else{
      const fromSilver=Math.min(deficit,guildCurrencyBalance(guild,"silver")*1000);
      if(fromSilver){const used=Math.ceil(fromSilver/1000);convertGuildWallet(guild,"silver","copper",used);deficit-=used*1000;}
      if(deficit>0){
        const goldNeeded=Math.ceil(deficit/100000);
        if(guildCurrencyBalance(guild,"gold")<goldNeeded)return false;
        convertGuildWallet(guild,"gold","copper",goldNeeded);
      }
    }
    return guildCurrencyBalance(guild,currency)>=required;
  }
  function spendGuildCurrency(guild,currency,amount){
    const cost=Math.max(0,Math.floor(number(amount)));
    if(cost<1||!ensureGuildCurrency(guild,currency,cost))return false;
    setGuildCurrency(guild,currency,guildCurrencyBalance(guild,currency)-cost);
    return true;
  }
  function refundGuildCurrency(guild,currency,amount){
    if(!guild||!Object.prototype.hasOwnProperty.call(CURRENCY_VALUE_COPPER,currency))return;
    setGuildCurrency(guild,currency,guildCurrencyBalance(guild,currency)+Math.max(0,Math.floor(number(amount))));
  }
  function countryGuilds(engineState,country){
    const guilds=engineState?.world?.intelligence?.order?.guilds||{};
    const ids=list(country?.guildIds).map(String);
    return (ids.length?ids.map(id=>guilds[id]):Object.values(guilds).filter(guild=>String(guild.countryId)===String(country?.id)))
      .filter(guild=>guild&&String(guild.countryId)===String(country?.id));
  }
  function assignPartyGuild(engineState,party,country){
    if(!party||!country)return null;
    const guilds=countryGuilds(engineState,country);
    if(!guilds.length)return null;
    const all=engineState?.world?.intelligence?.order?.guilds||{};
    const old=party.guildId?all[String(party.guildId)]:null;
    if(old&&String(old.countryId)===String(country.id)&&list(country.guildIds).map(String).includes(String(old.id))){
      old.partyIds=list(old.partyIds);if(!old.partyIds.includes(String(party.id)))old.partyIds.push(String(party.id));
      party.guildName=old.name;return old;
    }
    if(old?.partyIds)old.partyIds=list(old.partyIds).filter(id=>String(id)!==String(party.id));
    const chosen=guilds.slice().sort((a,b)=>list(a.partyIds).length-list(b.partyIds).length||String(a.id).localeCompare(String(b.id)))[0];
    chosen.partyIds=list(chosen.partyIds);if(!chosen.partyIds.includes(String(party.id)))chosen.partyIds.push(String(party.id));
    party.guildId=chosen.id;party.guildName=chosen.name;party.guildJoinedTurn=party.guildJoinedTurn||engineState?.meta?.turn||1;
    return chosen;
  }
  function chooseGuildForQuest(engineState,country){
    return countryGuilds(engineState,country).slice().sort((a,b)=>guildValueCopper(b)-guildValueCopper(a)||String(a.id).localeCompare(String(b.id)))[0]||null;
  }
  function schedulePartyDecision(state,party,day){
    if(!state||!party?.id)return false;
    const id=String(party.id),due=Math.max(1,Math.floor(number(day,1)));
    if(number(state.partyDecisionDayById[id],-1)===due)return false;
    state.partyDecisionDayById[id]=due;
    const key=String(due),bucket=state.partyDecisionBuckets[key]||(state.partyDecisionBuckets[key]=[]);
    if(!bucket.includes(id))bucket.push(id);
    return true;
  }
  function initializePartyDecisionSchedule(state,registry,day){
    if(state.partyScheduleInitialized)return;
    for(const party of Object.values(registry?.parties||{})){
      ensureParty(party,day);
      schedulePartyDecision(state,party,Math.max(day,number(party.nextWorldDecisionDay,day)));
    }
    state.partyScheduleInitialized=true;
    state.partyScheduleInitializedDay=day;
    state.partyScheduleKnownCount=Object.keys(registry?.parties||{}).length;
  }
  function takeDuePartyIds(state,day,registry){
    const key=String(day),ids=list(state.partyDecisionBuckets[key]);
    delete state.partyDecisionBuckets[key];
    const due=ids.filter(id=>number(state.partyDecisionDayById[id],-1)===day);
    for(const id of due)delete state.partyDecisionDayById[id];
    return due.sort((a,b)=>{
      const pa=registry?.parties?.[a],pb=registry?.parties?.[b];
      const ra=pa?requestForCountry(state,pa.countryId,a,day):null;
      const rb=pb?requestForCountry(state,pb.countryId,b,day):null;
      const ap=ra?.preferredPartyId===a?1:0,bp=rb?.preferredPartyId===b?1:0;
      return bp-ap||a.localeCompare(b);
    });
  }
  function adjustReputation(record,field,delta){
    if(!record)return 0;
    record[field]=clamp(number(record[field],50)+number(delta),0,100);
    return record[field];
  }
  function appendHistory(state,entry){
    const record={id:nextId(state,"raid-history"),...entry};
    state.history.unshift(record);
    if(state.history.length>150)state.history.length=150;
    return record;
  }
  function logEvent(state,engineState,day,type,text,details={}){
    appendHistory(state,{day,type,text,...clone(details)});
    if(!engineState)return;
    engineState.events=list(engineState.events);
    engineState.events.unshift({
      id:nextId(state,"raid-event"),
      turn:number(engineState.meta?.turn,Math.max(1,(day-1)*3+1)),
      day,
      type:"world_raid",
      text,
      ...clone(details)
    });
    if(engineState.events.length>100)engineState.events.length=100;
  }
  function countryForTile(world,tileId){
    const atlas=world?.countries;
    const id=atlas?.territoryCountry?.[String(tileId)];
    return atlas?.countries?.find(country=>String(country.id)===String(id))||null;
  }
  function mapCountry(registry,countryId){
    return registry?.countries?.[String(countryId)]||null;
  }
  function countryLeader(registry,country){
    const id=country?.leaderId||country?.governmentHeadId;
    return id?(registry?.governmentHeads?.[id]||registry?.adventurers?.[id]||null):null;
  }
  function leaderTraits(registry,country){
    const traits=object(countryLeader(registry,country)?.nationalLeadership?.traits);
    const keys=["ambition","greed","aggression","caution","diplomacy","loyalty","deceitfulness","fearfulness","independence","pragmatism"];
    const result={};
    for(const key of keys)result[key]=clamp(number(traits[key],50),0,100);
    return result;
  }
  function memberById(registry,id){
    return registry?.adventurers?.[String(id)]||registry?.governmentHeads?.[String(id)]||null;
  }
  function partyMembers(registry,party){
    return list(party?.memberIds).map(id=>memberById(registry,id)).filter(Boolean);
  }

  function relationshipRecord(engineState,fromId,toId,sameParty=false){
    const saved=engineState?.relationships?.[String(fromId)+"::"+String(toId)];
    if(saved&&typeof saved==="object")return {
      trust:clamp(number(saved.trust,50),0,100),
      bond:clamp(number(saved.bond,sameParty?20:10),0,100)
    };
    return {trust:50,bond:sameParty?20:10};
  }
  function relationshipQuality(relationship){
    return clamp(50+(number(relationship?.trust,50)-50)*0.72+(number(relationship?.bond,20)-20)*0.55,0,100);
  }
  function memberPartyRelationshipProfile(engineState,registry,member,party){
    const peers=list(party?.memberIds).map(id=>memberById(registry,id)).filter(peer=>peer&&peer.id!==member?.id);
    if(!peers.length)return {score:50,lowCount:0,severeCount:0,betrayalCount:0,abandonmentCount:0,forcedDeparture:false,directOffenderIds:[],tier:"healthy"};
    const betrayedBy=new Set(list(member?.conduct?.betrayedByIds).map(String));
    const abandonedBy=new Set(list(member?.conduct?.abandonedByIds).map(String));
    let weighted=0,totalWeight=0,lowCount=0,severeCount=0,betrayalCount=0,abandonmentCount=0;
    const directOffenderIds=[];
    for(const peer of peers){
      const sameParty=String(member?.partyId||"")===String(party?.id||"");
      const towardPeer=relationshipRecord(engineState,member.id,peer.id,sameParty);
      const towardMember=relationshipRecord(engineState,peer.id,member.id,sameParty);
      const combined={
        trust:towardPeer.trust*0.75+towardMember.trust*0.25,
        bond:towardPeer.bond*0.75+towardMember.bond*0.25
      };
      const weight=String(peer.id)===String(party.leaderId)?1.7:1;
      weighted+=relationshipQuality(combined)*weight;
      totalWeight+=weight;
      const low=towardPeer.trust<40||towardPeer.bond<15;
      const severe=towardPeer.trust<=32||towardPeer.bond<=12;
      const directlyBetrayed=betrayedBy.has(String(peer.id));
      const directlyAbandoned=abandonedBy.has(String(peer.id));
      if(low)lowCount++;
      if(severe)severeCount++;
      if(directlyBetrayed){betrayalCount++;directOffenderIds.push(String(peer.id));}
      if(directlyAbandoned){abandonmentCount++;directOffenderIds.push(String(peer.id));}
    }
    const forcedDeparture=betrayalCount+abandonmentCount>0;
    return {
      score:totalWeight?weighted/totalWeight:50,
      lowCount,severeCount,betrayalCount,abandonmentCount,forcedDeparture,
      directOffenderIds:[...new Set(directOffenderIds)],
      tier:betrayalCount?"betrayal":abandonmentCount?"abandonment":severeCount?"severe":lowCount?"strained":"healthy"
    };
  }
  function partyOrganizationScore(engineState,party,members){
    const explicit=[];
    for(const key of ["organizationScore","organization","cohesion","morale"]){
      const raw=party?.[key];
      if(Number.isFinite(Number(raw))&&raw!==null&&raw!==""&&typeof raw!=="object")explicit.push(clamp(Number(raw),0,100));
      else if(raw&&typeof raw==="object"){
        const value=raw.score??raw.value??raw.rating;
        if(Number.isFinite(Number(value)))explicit.push(clamp(Number(value),0,100));
      }
    }
    if(explicit.length)return explicit.reduce((sum,value)=>sum+value,0)/explicit.length;
    const leaderId=String(party?.leaderId||members[0]?.id||"");
    const peers=members.filter(member=>String(member.id)!==leaderId);
    if(!peers.length)return 50;
    let total=0;
    for(const peer of peers){
      const forward=relationshipRecord(engineState,leaderId,peer.id,true);
      const reverse=relationshipRecord(engineState,peer.id,leaderId,true);
      total+=(relationshipQuality(forward)+relationshipQuality(reverse))/2;
    }
    return total/peers.length;
  }
  function partyAppealScore(engineState,member,party,partyData){
    const fit=memberPartyRelationshipProfile(engineState,partyData.registry,member,party);
    const members=partyData.members;
    const average=(field)=>members.length?members.reduce((sum,item)=>sum+clamp(number(item?.[field]),0,100),0)/members.length:0;
    const fame=clamp(number(party.fame)*0.65+average("fame")*0.35,0,100);
    const renown=clamp(number(party.renown)*0.65+average("renown")*0.35,0,100);
    const reputation=clamp(number(party.reputation,50),0,100);
    const appeal=fit.score*0.58+fame*0.15+renown*0.10+reputation*0.09+partyData.organization*0.08;
    return {score:appeal,fit};
  }
  function partyAvailableForReorganization(registry,party,minMembers=2){
    if(!party||String(party.status||"active")!=="active")return null;
    if(party.intelMissionId||party.raidMissionId||party.worldRaidExpeditionId||party.worldRaidOperationId)return null;
    const worldStatus=String(party.worldRaidStatus||"idle").toLowerCase();
    if(!["idle","returned","completed","resolved"].includes(worldStatus))return null;
    const ids=list(party.memberIds).map(String);
    if(ids.length<minMembers||new Set(ids).size!==ids.length)return null;
    const members=ids.map(id=>registry?.adventurers?.[id]||null);
    if(members.some(member=>!member||member.status!=="active"||member.availableForAdventure===false||number(member.hp,1)<=0||
      member.intelMissionId||member.raidMissionId||member.worldRaidExpeditionId||member.worldRaidOperationId||member.expeditionId))return null;
    return members;
  }
  function countryOrderRecord(engineState,country){
    const countries=engineState?.world?.order?.countries||{};
    return countries[String(country?.name||"")]||countries[String(country?.id||"")]||null;
  }
  function countryAllowsForeignAdventurers(engineState,source,target){
    if(!source||!target||String(source.id)===String(target.id)||target.migrationPolicy==="closed")return false;
    const sourceRecord=countryOrderRecord(engineState,source),targetRecord=countryOrderRecord(engineState,target);
    if(!sourceRecord||!targetRecord||targetRecord.permitsForeignAdventurers!==true)return false;
    const sourceName=String(source.name||source.id),targetName=String(target.name||target.id);
    const forward=String(sourceRecord.relationships?.[targetName]||sourceRecord.relationship||"").toLowerCase();
    const reverse=String(targetRecord.relationships?.[sourceName]||targetRecord.relationship||"").toLowerCase();
    const cooperative=new Set(["friendly","cooperative","allied"]);
    return cooperative.has(forward)&&cooperative.has(reverse);
  }
  function moveAdventurerCountryAccounting(engineState,member,source,target){
    if(!member||!source||!target||String(member.countryId)!==String(source.id))return false;
    if(!list(source.adventurerIds).map(String).includes(String(member.id)))return false;
    if(list(target.adventurerIds).map(String).includes(String(member.id)))return false;
    source.adventurerIds=list(source.adventurerIds).filter(id=>String(id)!==String(member.id));
    target.adventurerIds=list(target.adventurerIds);
    target.adventurerIds.push(member.id);
    source.currentPopulation=Math.max(0,number(source.currentPopulation)-1);
    source.activePopulation=Math.max(0,number(source.activePopulation)-1);
    source.activeAdventurerCount=Math.max(0,number(source.activeAdventurerCount)-1);
    target.currentPopulation=Math.max(0,number(target.currentPopulation)+1);
    target.activePopulation=Math.max(0,number(target.activePopulation)+1);
    target.activeAdventurerCount=Math.max(0,number(target.activeAdventurerCount)+1);
    member.countryId=target.id;member.country=target.name;
    rebuildCountryAdventurerPool(engineState,source);
    rebuildCountryAdventurerPool(engineState,target);
    return true;
  }
  function foreignDestinationForCountry(world,engineState,state,registry,source,day,options,allowAnyStanding=false){
    const sourceScore=countryAttractiveness(world,engineState,state,source,options,day);
    const candidates=Object.values(registry?.countries||{})
      .filter(country=>country&&countryAllowsForeignAdventurers(engineState,source,country))
      .map(country=>{
        ensureCountry(country,day);
        return {country,score:countryAttractiveness(world,engineState,state,country,options,day)};
      })
      .filter(item=>allowAnyStanding||item.score>=sourceScore+6||number(item.country.reputation)>=number(source.reputation)+8)
      .sort((a,b)=>b.score-a.score||String(a.country.id).localeCompare(String(b.country.id)));
    for(const selected of candidates){
      const partyIds=list(selected.country.partyIds).map(String).slice(0,MAX_FOREIGN_PARTY_CANDIDATES_PER_COUNTRY);
      const parties=[];
      for(const id of partyIds){
        const party=registry.parties?.[id];
        if(String(party?.countryId)!==String(selected.country.id)||list(party?.memberIds).length>=20)continue;
        const members=partyAvailableForReorganization(registry,party,2);
        if(!members)continue;
        parties.push({party,members,registry,organization:partyOrganizationScore(engineState,party,members)});
      }
      if(parties.length||!allowAnyStanding)return {country:selected.country,score:selected.score,sourceScore,parties};
    }
    return null;
  }
  function processPartyReorganization(world,engineState,state,day,options={}){
    const registry=registryOf(engineState);
    if(!registry?.initialized)return 0;
    const rosterCounts=new Map();
    for(const party of Object.values(registry.parties||{})){
      for(const id of list(party?.memberIds)){
        const key=String(id);
        rosterCounts.set(key,(rosterCounts.get(key)||0)+1);
      }
    }
    let totalMoves=0;
    const countries=Object.values(registry.countries||{}).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    for(const country of countries){
      const allIds=[...new Set(list(country.partyIds).map(String).filter(id=>registry.parties?.[id]?.countryId===country.id))];
      if(!allIds.length)continue;
      const limit=MAX_PARTY_REORGANIZATION_PARTIES_PER_COUNTRY;
      const start=allIds.length>limit?(Math.max(0,Math.floor(number(state.partyReorganizationCursorByCountry[country.id])))%allIds.length):0;
      const partyIds=allIds.length>limit
        ?Array.from({length:limit},(_,index)=>allIds[(start+index)%allIds.length])
        :allIds;
      state.partyReorganizationCursorByCountry[country.id]=allIds.length>limit?(start+partyIds.length)%allIds.length:0;
      const partyData=[];
      for(const id of partyIds){
        const party=registry.parties[id];
        const members=partyAvailableForReorganization(registry,party,2);
        if(!members)continue;
        partyData.push({party,members,registry,organization:partyOrganizationScore(engineState,party,members)});
      }
      if(!partyData.length)continue;
      const touched=new Set();
      let countryMoves=0;
      // Directly betrayed or abandoned members leave deterministically at the first safe review.
      for(const sourceData of partyData){
        const source=sourceData.party,sourceId=String(source.id);
        if(countryMoves>=MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY||touched.has(sourceId)||sourceData.members.length<2)continue;
        let mover=null,moverProfile=null,moverPriority=-Infinity;
        for(const member of sourceData.members){
          if(String(member.partyId||"")!==sourceId||rosterCounts.get(String(member.id))!==1)continue;
          const profile=memberPartyRelationshipProfile(engineState,registry,member,source);
          if(!profile.forcedDeparture)continue;
          if(root.DungeonMasterStorySystem?.wouldBreakProtectedPair?.(world,source,member.id,day))continue;
          const priority=profile.betrayalCount*100+profile.abandonmentCount*95+
            (100-profile.score)*0.25+(hash(String(country.id)+"|forced|"+sourceId+"|"+String(member.id))%1000)/100000;
          if(priority>moverPriority){mover=member;moverProfile=profile;moverPriority=priority;}
        }
        if(!mover||!moverProfile)continue;

        const sourceMemberIds=list(source.memberIds).map(String);
        const isTwoMemberSource=sourceMemberIds.length===2;
        const departureMembers=[mover];
        if(isTwoMemberSource){
          // Pair resolution is atomic: the sole survivor receives the same destination-or-new-party process.
          const survivor=sourceData.members.find(member=>String(member.id)!==String(mover.id)&&
            String(member.partyId||"")===sourceId&&rosterCounts.get(String(member.id))===1);
          if(!survivor)continue;
          departureMembers.push(survivor);
        }
        if(countryMoves+departureMembers.length>MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY)continue;

        const moveOutcomes=[];
        for(let departureIndex=0;departureIndex<departureMembers.length;departureIndex++){
          const member=departureMembers[departureIndex];
          const primary=departureIndex===0;
          const profile=primary?moverProfile:memberPartyRelationshipProfile(engineState,registry,member,source);
          const sourceAppeal=partyAppealScore(engineState,member,source,sourceData).score;
          let best=null;
          const consider=(destinationData,isForeign=false,countryBonus=0)=>{
            const destination=destinationData?.party;
            if(root.DungeonMasterStorySystem?.wouldBreakProtectedPair?.(world,source,member.id,day))return;
            if(!destination||destination===source||touched.has(String(destination.id))||
              destinationData.members.length>=20||list(destination.memberIds).length>=20||
              list(destination.memberIds).some(id=>String(id)===String(member.id)))return;
            const appeal=partyAppealScore(engineState,member,destination,destinationData).score;
            const capacityHelp=Math.min(5,Math.max(0,8-destinationData.members.length)*0.6);
            const score=appeal+countryBonus+capacityHelp;
            // An existing party only accepts when it is no more than eight points below the source appeal.
            if(score-sourceAppeal< -8)return;
            if(!best||score>best.score||(score===best.score&&String(destination.id).localeCompare(String(best.destination.id))<0)){
              best={destinationData,destination,score,isForeign};
            }
          };
          for(const destinationData of partyData)consider(destinationData,false,0);
          const foreign=foreignDestinationForCountry(world,engineState,state,registry,country,day,options,true);
          if(foreign?.parties?.length){
            const countryBonus=(number(foreign.country.reputation)-number(country.reputation))*0.18+
              clamp(foreign.score-foreign.sourceScore,-40,40)*0.12;
            for(const destinationData of foreign.parties)consider(destinationData,true,countryBonus);
          }
          if(best&&best.isForeign&&!moveAdventurerCountryAccounting(engineState,member,country,
            best.destinationData.party.countryId?registry.countries[String(best.destinationData.party.countryId)]:best.destinationData.party.country)){
            best=null;
          }

          source.memberIds=list(source.memberIds).filter(id=>String(id)!==String(member.id));
          let destinationId=null;
          if(best){
            best.destination.memberIds=list(best.destination.memberIds);
            best.destination.memberIds.push(member.id);
            member.partyId=best.destination.id;
            member.status="active";
            member.availableForAdventure=true;
            destinationId=best.destination.id;
            if(best.isForeign)member.lastCountryChangeDay=day;
            best.destination.lastMemberReorganizationDay=day;
            touched.add(String(best.destination.id));
          }else{
            member.partyId=null;
            member.status="active";
            member.availableForAdventure=true;
          }
          member.lastPartyChangeDay=day;
          const reasonText=primary
            ?(moverProfile.betrayalCount?"betrayal":"abandonment")
            :"source-party-singleton-resolution";
          moveOutcomes.push({member,profile,reasonText,best,destinationId,isSingletonSurvivor:!primary&&isTwoMemberSource});
        }

        if(source.memberIds.length>=2){
          if(!source.leaderId||!source.memberIds.map(String).includes(String(source.leaderId)))source.leaderId=source.memberIds[0]||null;
        }else source.leaderId=null;
        source.lastMemberReorganizationDay=day;
        touched.add(sourceId);

        // The engine deletes the emptied source record and creates a distinct two-person party
        // only for each mover that did not find an accepting existing party.
        if(typeof options.resolveForcedPartyDeparture!=="function"&&source.memberIds.length===0){
          delete registry.parties[source.id];
          country.partyIds=list(country.partyIds).filter(id=>String(id)!==sourceId);
        }
        for(const outcome of moveOutcomes){
          const resolution=typeof options.resolveForcedPartyDeparture==="function"
            ?(options.resolveForcedPartyDeparture(outcome.member.id,source.id,!outcome.destinationId)||null)
            :null;
          const createdParty=resolution?.party||null;
          const companion=resolution?.companion||null;
          const moved=!!outcome.destinationId;
          const eventType=moved
            ?"party_member_transferred"
            :createdParty
              ?"party_new_party_formed_after_betrayal_or_abandonment"
              :"party_member_unassigned_after_betrayal_or_abandonment";
          const displayName=outcome.member.name||outcome.member.id;
          const detail=moved
            ?displayName+" left "+(source.name||source.id)+" after a recorded "+outcome.reasonText+" and joined "+(outcome.best.destination.name||outcome.best.destination.id)+"."
            :createdParty
              ?displayName+" left "+(source.name||source.id)+" and formed "+(createdParty.name||createdParty.id)+" with a new country-reserve Adventurer."
              :displayName+" left "+(source.name||source.id)+" and remains active but unassigned because no accepting party or reserve companion was available.";
          logEvent(state,engineState,day,eventType,detail,{
            countryId:outcome.member.countryId||country.id,memberId:outcome.member.id,fromPartyId:source.id,
            toPartyId:outcome.destinationId||createdParty?.id||null,newPartyId:createdParty?.id||null,
            companionId:companion?.id||null,sourcePartyDissolved:!!resolution?.sourcePartyDeleted,
            reason:outcome.reasonText,directOffenderIds:outcome.isSingletonSurvivor?[]:moverProfile.directOffenderIds,
            singletonSurvivor:outcome.isSingletonSurvivor===true,deterministic:true
          });
        }
        countryMoves+=moveOutcomes.length;
        totalMoves+=moveOutcomes.length;
      }
      if(partyData.length>=2){
        for(const sourceData of partyData){
          const source=sourceData.party;
          if(countryMoves>=MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY)break;
          if(touched.has(String(source.id))||sourceData.members.length<3)continue;
          let mover=null,moverProfile=null,moverPriority=-Infinity;
          for(const member of sourceData.members){
            if(String(member.partyId||"")!==String(source.id)||rosterCounts.get(String(member.id))!==1)continue;
            const lastChange=Number(member.lastPartyChangeDay);
            if(Number.isFinite(lastChange)&&day-lastChange<20)continue;
            const profile=memberPartyRelationshipProfile(engineState,registry,member,source);
            if(profile.forcedDeparture||root.DungeonMasterStorySystem?.wouldBreakProtectedPair?.(world,source,member.id,day))continue;
            const priority=profile.betrayalCount*100+profile.severeCount*55+profile.lowCount*16+
              (100-profile.score)*0.25+(hash(String(country.id)+"|"+String(source.id)+"|"+String(member.id))%1000)/100000;
            if(priority>moverPriority){mover=member;moverProfile=profile;moverPriority=priority;}
          }
          if(!mover||!moverProfile)continue;
          const currentAppeal=partyAppealScore(engineState,mover,source,sourceData).score;
          let best=null;
          for(const destinationData of partyData){
            const destination=destinationData.party;
            if(destination===source||touched.has(String(destination.id))||destinationData.members.length>=20||
              list(destination.memberIds).some(id=>String(id)===String(mover.id)))continue;
            const destinationAppeal=partyAppealScore(engineState,mover,destination,destinationData).score;
            const improvement=destinationAppeal-currentAppeal;
            const stronglyMotivated=moverProfile.tier==="betrayal"||moverProfile.tier==="severe";
            const moderatelyMotivated=moverProfile.tier==="strained";
            if(stronglyMotivated&&improvement< -8)continue;
            if(moderatelyMotivated&&improvement<6)continue;
            if(!stronglyMotivated&&!moderatelyMotivated&&improvement<15)continue;
            const chance=moverProfile.tier==="betrayal"
              ?clamp(90+Math.min(6,moverProfile.betrayalCount*2),90,96)
              :moverProfile.tier==="severe"
                ?86
                :moderatelyMotivated
                  ?clamp(55+Math.max(0,improvement)*1.2,55,80)
                  :clamp(20+Math.max(0,improvement)*1.15,20,55);
            if(!best||improvement>best.improvement||
              (improvement===best.improvement&&String(destination.id).localeCompare(String(best.destination.id))<0)){
              best={destinationData,improvement,chance};
            }
          }
          if(!best)continue;
          const destination=best.destinationData.party;
          const rollKey="party-reorganization|"+String(country.id)+"|"+String(mover.id)+"|"+String(destination.id);
          if(roll(world,rollKey,day)*100>=best.chance)continue;
          source.memberIds=list(source.memberIds).filter(id=>String(id)!==String(mover.id));
          destination.memberIds=list(destination.memberIds);
          if(source.memberIds.length<2||destination.memberIds.length>=20)continue;
          destination.memberIds.push(mover.id);
          mover.partyId=destination.id;
          mover.lastPartyChangeDay=day;
          if(String(source.leaderId||"")===String(mover.id))source.leaderId=source.memberIds[0];
          source.lastMemberReorganizationDay=day;
          destination.lastMemberReorganizationDay=day;
          touched.add(String(source.id));touched.add(String(destination.id));
          countryMoves++;totalMoves++;
          logEvent(state,engineState,day,"party_member_transferred",
            (mover.name||mover.id)+" left "+(source.name||source.id)+" to join "+(destination.name||destination.id)+
            (moverProfile.tier==="betrayal"?" after a betrayal and broken trust":moverProfile.tier==="severe"?" because trust or bonds had badly deteriorated":" for better party relationships, standing, or organization")+".",
            {countryId:country.id,memberId:mover.id,fromPartyId:source.id,toPartyId:destination.id,
              reason:moverProfile.tier,relationshipScore:moverProfile.score,appealImprovement:Math.round(best.improvement*100)/100});
        }
      }
      if(countryMoves>=MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY)continue;
      const foreign=foreignDestinationForCountry(world,engineState,state,registry,country,day,options);
      if(!foreign?.parties?.length)continue;
      const countryAttractionBonus=(number(foreign.country.reputation)-number(country.reputation))*0.18+
        clamp(foreign.score-foreign.sourceScore,-40,40)*0.12;
      for(const sourceData of partyData){
        if(countryMoves>=MAX_PARTY_REORGANIZATION_MOVES_PER_COUNTRY)break;
        const source=sourceData.party;
        if(touched.has(String(source.id)))continue;
        const currentMembers=partyAvailableForReorganization(registry,source,3);
        if(!currentMembers)continue;
        let mover=null,moverProfile=null,moverPriority=-Infinity;
        for(const member of currentMembers){
          if(String(member.partyId||"")!==String(source.id)||String(member.countryId||"")!==String(country.id)||
            rosterCounts.get(String(member.id))!==1)continue;
          const lastChange=Number(member.lastPartyChangeDay);
          if(Number.isFinite(lastChange)&&day-lastChange<20)continue;
          const lastCountryChange=Number(member.lastCountryChangeDay);
          if(Number.isFinite(lastCountryChange)&&day-lastCountryChange<30)continue;
          const profile=memberPartyRelationshipProfile(engineState,registry,member,source);
          if(profile.forcedDeparture)continue;
          const priority=profile.betrayalCount*100+profile.severeCount*55+profile.lowCount*16+
            (100-profile.score)*0.25+(hash(String(country.id)+"|foreign|"+String(member.id))%1000)/100000;
          if(priority>moverPriority){mover=member;moverProfile=profile;moverPriority=priority;}
        }
        if(!mover||!moverProfile)continue;
        const currentAppeal=partyAppealScore(engineState,mover,source,sourceData).score;
        let best=null;
        for(const destinationData of foreign.parties){
          const destination=destinationData.party;
          if(touched.has(String(destination.id))||destinationData.members.length>=20||
            list(destination.memberIds).some(id=>String(id)===String(mover.id)))continue;
          const destinationAppeal=partyAppealScore(engineState,mover,destination,destinationData).score;
          const capacityHelp=Math.min(5,Math.max(0,8-destinationData.members.length)*0.6);
          const improvement=destinationAppeal+countryAttractionBonus+capacityHelp-currentAppeal;
          const stronglyMotivated=moverProfile.tier==="betrayal"||moverProfile.tier==="severe";
          const moderatelyMotivated=moverProfile.tier==="strained";
          if(stronglyMotivated&&improvement< -8)continue;
          if(moderatelyMotivated&&improvement<8)continue;
          if(!stronglyMotivated&&!moderatelyMotivated&&improvement<18)continue;
          const chance=stronglyMotivated
            ?clamp(7+Math.max(0,improvement)*0.12,7,12)
            :moderatelyMotivated
              ?clamp(4+Math.max(0,improvement)*0.08,4,8)
              :clamp(1.5+Math.max(0,improvement)*0.06,1.5,5);
          if(!best||improvement>best.improvement||
            (improvement===best.improvement&&String(destination.id).localeCompare(String(best.destination.id))<0)){
            best={destinationData,improvement,chance};
          }
        }
        if(!best)continue;
        const destination=best.destinationData.party;
        const rollKey="foreign-party-transfer|"+String(country.id)+"|"+String(foreign.country.id)+"|"+String(mover.id)+"|"+String(destination.id);
        if(roll(world,rollKey,day)*100>=best.chance)continue;
        if(source.memberIds.length<=2||destination.memberIds.length>=20||
          !list(source.memberIds).some(id=>String(id)===String(mover.id))||
          list(destination.memberIds).some(id=>String(id)===String(mover.id)))continue;
        if(!moveAdventurerCountryAccounting(engineState,mover,country,foreign.country))continue;
        source.memberIds=list(source.memberIds).filter(id=>String(id)!==String(mover.id));
        destination.memberIds=list(destination.memberIds);
        destination.memberIds.push(mover.id);
        mover.partyId=destination.id;
        mover.lastPartyChangeDay=day;
        mover.lastCountryChangeDay=day;
        if(String(source.leaderId||"")===String(mover.id))source.leaderId=source.memberIds[0];
        source.lastMemberReorganizationDay=day;destination.lastMemberReorganizationDay=day;
        touched.add(String(source.id));touched.add(String(destination.id));
        countryMoves++;totalMoves++;
        logEvent(state,engineState,day,"foreign_party_member_transferred",
          (mover.name||mover.id)+" left "+(source.name||source.id)+" in "+country.name+" to join "+
          (destination.name||destination.id)+" in "+foreign.country.name+" under their countries' friendly or cooperative relations.",
          {memberId:mover.id,fromPartyId:source.id,toPartyId:destination.id,fromCountryId:country.id,toCountryId:foreign.country.id,
            reason:moverProfile.tier,relationshipScore:moverProfile.score,appealImprovement:Math.round(best.improvement*100)/100});
      }
    }
    return totalMoves;
  }

  function partyMorality(registry,party){
    const members=partyMembers(registry,party);
    return members.length?members.reduce((sum,member)=>sum+clamp(number(member.morality,50),0,100),0)/members.length:50;
  }
  function partyRank(party,registry){
    const rank=String(party?.rank||"F").toUpperCase();
    return RANKS.includes(rank)?rank:"F";
  }
  function partyRankScore(party,registry){
    return number(RANK_SCORE[partyRank(party,registry)],0);
  }
  function ensurePartyWorldGoals(world,registry,party,day){
    const saved=party.worldGoals;
    if(saved&&saved.version===1&&saved.primaryGoal)return saved;
    const morality=partyMorality(registry,party);
    const records=object(party.records),traits=object(party.leadershipTraits);
    const goals={
      exploration:30+Math.max(0,55-number(morality))*0.18,
      grinding:27+Math.max(0,15-partyMembers(registry,party).reduce((n,m)=>n+number(m.level,1),0)/Math.max(1,partyMembers(registry,party).length))*0.35,
      looting:12+Math.max(0,50-morality)*0.45+Math.max(0,number(traits.greed,50)-50)*0.45,
      questing:12+Math.max(0,morality-50)*0.28,
      dungeon_clear:5+number(party.fame)*0.12+number(party.renown)*0.08,
      vengeance:list(party.vendettas).length?Math.min(80,32+list(party.vendettas).length*12):1,
      dungeon_snipe:0.5
    };
    if(number(records.raidsCompleted)>0)goals.exploration+=Math.min(8,number(records.raidsCompleted));
    if(number(records.raidsFailed)>0)goals.grinding+=Math.min(8,number(records.raidsFailed)*1.5);
    if(number(party.infamy)>50)goals.looting+=Math.min(12,(number(party.infamy)-50)*0.25);
    if(number(party.fame)>50){goals.dungeon_clear+=Math.min(15,(number(party.fame)-50)*0.25);goals.vengeance+=Math.min(8,(number(party.fame)-50)*0.12);}
    const eligible=Object.entries(goals).map(([goal,weight])=>({goal,weight}));
    const primary=weightedChoice(world,eligible,party.id+"|independent-world-goal",day)?.goal||"exploration";
    const secondary=eligible.filter(item=>item.goal!==primary).sort((a,b)=>b.weight-a.weight||a.goal.localeCompare(b.goal)).slice(0,2).map(item=>item.goal);
    party.worldGoals={version:1,primaryGoal:primary,secondaryGoals:secondary,preferenceWeights:goals,assignedDay:day};
    return party.worldGoals;
  }
  function partyMissionWeight(world,registry,party,mission,weight,day){
    const goals=ensurePartyWorldGoals(world,registry,party,day);
    let result=number(weight);
    if(goals.primaryGoal===mission)result*=1.75;
    else if(list(goals.secondaryGoals).includes(mission))result*=1.3;
    const morality=partyMorality(registry,party);
    if(mission==="looting"&&morality<35)result*=1.25;
    if(["exploration","questing"].includes(mission)&&morality>70)result*=1.15;
    if(mission==="vengeance"&&list(party.vendettas).length)result*=1.35;
    if(mission==="demon_party_hunt"&&list(party.vendettas).length)result*=1.7;
    if(mission==="dungeon_clear"&&number(party.fame)>=60)result*=1.2;
    result*=root.DungeonMasterAgentSystem?.getMissionBias?.(world,"party",party.id,mission,day)||1;
    return result;
  }
  function countryMissionWeight(world,engineState,country,mission,weight,day){
    const registry=registryOf(engineState),leader=countryLeader(registry,country),traits=leaderTraits(registry,country);
    const goals=[leader?.nationalLeadership?.primaryGoal,...list(leader?.nationalLeadership?.secondaryGoals)];
    let result=number(weight);
    const boosts={
      preserve_order:{vengeance:1.25,dungeon_clear:1.18,dungeon_snipe:1.3},
      contain_chaos:{vengeance:1.4,dungeon_clear:1.25,dungeon_snipe:1.35},
      secure_borders:{vengeance:1.25,exploration:1.1,dungeon_clear:1.12},
      strengthen_chaos:{exploration:1.2,looting:1.08,dungeon_clear:1.15},
      expand_influence:{exploration:1.25,questing:1.12,looting:1.08},
      secure_resources:{looting:1.35,grinding:1.12},
      preserve_nation:{exploration:1.12,grinding:1.1,questing:1.1},
      seek_chaos_protection:{exploration:1.15,dungeon_clear:1.1},
      protect_subjects:{exploration:1.08,questing:1.15}
    };
    for(const goal of goals){const value=boosts[goal]?.[mission];if(value)result*=value;}
    if(["vengeance","dungeon_clear","dungeon_snipe"].includes(mission))result*=0.75+traits.aggression/200;
    if(mission==="looting")result*=0.8+traits.greed/250;
    if(["exploration","grinding"].includes(mission))result*=0.85+traits.caution/300;
    result*=root.DungeonMasterAgentSystem?.getMissionBias?.(world,"country",country.id,mission,day)||1;
    return result;
  }
  function siteRankScore(site){
    return number(RANK_SCORE[String(site?.rank||site?.estimatedRank||"E").toUpperCase()],1);
  }
  function partyAvailable(registry,party){
    if(!party||!ACTIVE_PARTY_STATUSES.has(String(party.status||"active")))return false;
    if(party.intelMissionId||party.raidMissionId||party.worldRaidExpeditionId)return false;
    const members=partyMembers(registry,party);
    return members.length>=2&&members.every(member=>member.status==="active"&&member.availableForAdventure!==false);
  }
  function availableParties(registry,country){
    return list(country?.partyIds).map(id=>registry?.parties?.[id]).filter(party=>partyAvailable(registry,party));
  }
  function countryFaction(country){
    const value=String(country?.factionAlignment||"neutral").toLowerCase().replace(/[ _-]/g,"");
    if(value==="chaos"||value==="demonlord"||value==="you")return "chaos";
    return value==="order"?"order":"neutral";
  }
  function activeExpeditions(world){
    return Object.values(world?.expeditions?.parties||{}).filter(item=>item&&["in_transit","encounter"].includes(item.status));
  }
  function registerDungeon(world,site){
    if(!site||typeof site!=="object")throw new Error("A dungeon site record is required.");
    const tileId=String(site.tileId||site.territoryId||"");
    const id=String(site.id||("dungeon-"+tileId));
    if(!tileId)throw new Error("A registered dungeon must have a real world territory.");
    const state=ensure(world,1),existing=state.dungeonSites.find(item=>String(item.id)===id);
    const incoming={
      id,tileId,name:String(site.name||"Unknown Dungeon"),
      ownerCountryId:site.ownerCountryId?String(site.ownerCountryId):null,
      ownerFaction:site.ownerFaction?String(site.ownerFaction).toLowerCase():null,
      ownerDemonLordId:site.ownerDemonLordId||site.demonLordId||null,
      territoryGroupId:site.territoryGroupId?String(site.territoryGroupId):null,
      groupOverseerVassalId:site.groupOverseerVassalId?String(site.groupOverseerVassalId):null,
      rooms:list(site.rooms||site.dungeon?.rooms).map(room=>clone(room)).slice(0,200),
      floorIds:[...new Set(list(site.floorIds||site.dungeon?.floors?.map(floor=>floor?.id)).map(String).filter(Boolean))].slice(0,30),
      hiddenFloorIds:[...new Set(list(site.hiddenFloorIds||site.dungeon?.hiddenFloors?.map(floor=>floor?.id)).map(String).filter(Boolean))].slice(0,30),
      hiddenEntranceCandidates:list(site.hiddenEntranceCandidates||site.dungeon?.hiddenEntrances).slice(0,30).map(entry=>clone(entry)),
      dungeon:site.dungeon&&typeof site.dungeon==="object"?clone(site.dungeon):null,
      rank:String(site.rank||site.estimatedRank||"E").toUpperCase(),
      resourceImpact:clamp(number(site.resourceImpact,100),0,100),
      xpZone:site.xpZone===undefined?number(site.resourceImpact,100)>25:!!site.xpZone,
      lootPotential:clamp(number(site.lootPotential,20),0,100),
      knownToCountryIds:[...new Set(list(site.knownToCountryIds||site.knownCountryIds).map(String))],
      publicKnowledge:!!site.publicKnowledge,
      failedVengeanceRaids:Math.max(0,Math.floor(number(site.failedVengeanceRaids))),
      quests:list(site.quests),
      updatedDay:Math.max(1,Math.floor(number(site.updatedDay,1))),
      isDemonLordLair:site.isDemonLordLair===true,
      dungeonLayoutGenerated:site.dungeonLayoutGenerated===true,
      floorCount:Math.max(1,Math.floor(number(site.floorCount||site.estimatedFloorCount,1))),
      estimatedFloorCount:Math.max(1,Math.floor(number(site.estimatedFloorCount||site.floorCount,1))),
      trapCount:Math.max(0,Math.floor(number(site.trapCount))),
      lairDefensePercent:clamp(number(site.lairDefensePercent),0,30),
      terrain:String(site.terrain||"plains")
    };
    if(!RANKS.includes(incoming.rank))incoming.rank="E";
    if(existing)Object.assign(existing,incoming);
    else state.dungeonSites.push(incoming);
    if(state.dungeonSites.length>1000)state.dungeonSites.splice(0,state.dungeonSites.length-1000);
    return clone(existing||incoming);
  }
  function importDungeonSites(world,engineState,options,day,tiles){
    const state=ensure(world,day),tileIds=new Set(list(tiles).map(tile=>String(tile.id)));
    const external=list(world.dungeonSites);
    for(const site of external)if(site?.tileId||site?.territoryId)registerDungeon(world,site);
    const intelDungeons=object(engineState?.world?.order?.dungeons);
    for(const [id,site] of Object.entries(intelDungeons)){
      const tileId=site?.tileId||site?.territoryId;
      if(tileId)registerDungeon(world,{...site,id,tileId});
    }
    if(options?.startTerritoryId&&tileIds.has(String(options.startTerritoryId))){
      const tileId=String(options.startTerritoryId),ownerCountry=options.startCountryId||world.countries?.territoryCountry?.[tileId]||null;
      const owner=mapCountry({countries:world.countries},ownerCountry);
      const known=[ownerCountry,...list(owner?.neighborIds)].filter(Boolean).map(String);
      if(!state.dungeonSites.some(site=>site.tileId===tileId&&site.id==="player-dungeon")){
        registerDungeon(world,{
          id:"player-dungeon",tileId,name:"Demon Lord Dungeon",ownerCountryId:ownerCountry,
          ownerFaction:"chaos",ownerDemonLordId:"player",
          rank:String(engineState?.player?.rank||engineState?.player?.overallRank||"E").toUpperCase(),
          resourceImpact:number(options.playerDungeonResourceImpact,100),
          xpZone:options.playerDungeonXpZone!==false,
          lootPotential:number(options.playerDungeonLootPotential,55),
          knownToCountryIds:known,updatedDay:day
        });
      }else{
        const site=state.dungeonSites.find(item=>item.id==="player-dungeon");
        site.knownToCountryIds=[...new Set([...list(site.knownToCountryIds),...known])];
        site.rank=String(engineState?.player?.rank||site.rank||"E").toUpperCase();
      }
    }
    return state.dungeonSites.filter(site=>tileIds.size===0||tileIds.has(String(site.tileId)));
  }
  function countryDungeonIntel(site,countryId,engineState,day=1){
    const id=String(site?.id||""),owner=engineState?.world?.intelligence?.order?.countries?.[String(countryId||"")];
    const dossier=owner?.dossiers?.dungeons?.[id];
    if(!id||!owner||!dossier||!Array.isArray(dossier.facts)||!dossier.facts.length)return null;
    const currentTurn=Math.max(1,Math.floor(number(engineState?.meta?.turn,Math.max(1,Math.floor(number(day,1))))));
    const reports=list(owner.reports).filter(report=>
      report&&String(report.targetType||"")==="dungeon"&&String(report.targetId||"")===id
    ).map(report=>{
      const reportTurn=Math.max(1,Math.floor(number(report.turn,number(report.day,currentTurn))));
      return {
        report,reportTurn,
        confidence:clamp(number(report.confidence),0,100),
        staleAfterTurns:Math.max(1,Math.floor(number(report.staleAfterTurns,24)))
      };
    }).filter(item=>item.confidence>=MIN_RAID_INTEL_CONFIDENCE)
      .sort((a,b)=>b.reportTurn-a.reportTurn||b.confidence-a.confidence);
    const latest=reports[0];
    if(!latest)return null;
    const dossierTurn=Math.max(1,Math.floor(number(dossier.lastUpdatedTurn,latest.reportTurn)));
    const ageTurns=Math.max(0,currentTurn-latest.reportTurn,currentTurn-dossierTurn);
    const dossierConfidence=clamp(number(dossier.confidence,latest.confidence),0,100);
    if(ageTurns>latest.staleAfterTurns||dossierConfidence<MIN_RAID_INTEL_CONFIDENCE)return null;
    const dossierLevel=clamp(Math.floor(number(dossier.level)),0,5);
    const factCount=list(dossier.facts).length;
    return {
      confidence:Math.min(latest.confidence,dossierConfidence),
      ageTurns,staleAfterTurns:latest.staleAfterTurns,reportId:latest.report.id||null,
      level:dossierLevel,factCount,thoroughCurrent:dossierLevel>=5
    };
  }
  function siteKnownToCountry(site,countryId,engineState=null,day=1){
    if(!site)return false;
    if(site.publicKnowledge||String(site.ownerCountryId||"")===String(countryId||"")||
      list(site.knownToCountryIds).map(String).includes(String(countryId)))return true;
    return !!countryDungeonIntel(site,countryId,engineState,day);
  }
  function partyHasVendetta(party,site,registry){
    const targetIds=new Set([site?.id,site?.ownerDemonLordId,site?.targetPartyId,
      ...list(site?.targetCharacterIds)].filter(Boolean).map(String));
    return list(party?.vendettas).some(item=>{
      const target=typeof item==="string"?item:(item?.targetId||item?.demonLordId||item?.siteId);
      return target&&targetIds.has(String(target));
    })||partyMembers(registry,party).some(member=>list(member.vendettas).some(item=>targetIds.has(String(item?.targetId||item))));
  }
  function countryThreatState(state,countryId){
    return state.countryThreat[String(countryId)]||(state.countryThreat[String(countryId)]={value:0,vengeanceEligible:false,lastEventDay:0,reason:null,targetDemonLordId:null});
  }
  function overallThreat(engineState,state,countryId){
    const global=clamp(number(engineState?.world?.order?.threat?.value),0,100);
    const local=clamp(number(countryThreatState(state,countryId).value),0,100);
    return Math.max(global,local);
  }
  function vengeanceAllowed(state,countryId){
    const local=countryThreatState(state,countryId);
    return local.vengeanceEligible===true&&number(local.value)>=75;
  }
  function clearChance(party,site,registry){
    const vendetta=partyHasVendetta(party,site,registry);
    return clamp((vendetta?0.12:0.035)+(number(party?.fame)*0.0005),0,0.25);
  }
  function canClearDungeon(party,site,registry,threat,world,day){
    if(!party||!site||number(threat)<65)return false;
    if(partyRankScore(party,registry)<siteRankScore(site)-1)return false;
    if(site.xpZone||number(site.resourceImpact,100)>25)return false;
    return roll(world,String(party.id)+"|clear|"+site.id,day)<clearChance(party,site,registry);
  }
  function canVengeance(state,countryId,party,site,registry){
    if(!site||!vengeanceAllowed(state,countryId))return false;
    const target=String(countryThreatState(state,countryId).targetDemonLordId||"");
    if(!target||target==="any")return true;
    if(target===String(site.ownerDemonLordId||site.id))return true;
    return list(party?.vendettas).some(item=>String(typeof item==="string"?item:(item?.targetId||item?.demonLordId||item?.siteId)||"")===target)||
      partyMembers(registry,party).some(member=>list(member.vendettas).some(item=>String(typeof item==="string"?item:(item?.targetId||item?.demonLordId||item?.siteId)||"")===target));
  }
  function canSnipe(party,site,registry){
    return !!site&&String(site.rank||site.estimatedRank||"").toUpperCase()==="S"&&number(site.failedVengeanceRaids)>=1&&partyRankScore(party,registry)>=6;
  }
  function objectiveWeights(day,threat=0){
    const early=number(day,1)<=365;
    const weights=early
      ?{exploration:38,grinding:34,looting:6,questing:12,demon_party_hunt:8,dungeon_clear:4,dungeon_sabotage:5,vengeance:3,dungeon_snipe:0}
      :{exploration:38,looting:24,grinding:12,questing:8,demon_party_hunt:10,dungeon_clear:8,dungeon_sabotage:4,vengeance:10,dungeon_snipe:2};
    if(number(threat)<75)weights.vengeance=0;
    return {...weights};
  }
  function siteMatchesMission(site,mission,party,registry,state,countryId,threat,world,day){
    if(!site||!site.tileId)return false;
    if(mission==="exploration")return !list(party.exploredDungeonIds).map(String).includes(String(site.id));
    if(mission==="grinding")return !!site.xpZone;
    if(mission==="looting")return number(site.lootPotential)>0;
    if(mission==="questing")return list(site.quests).some(q=>!q.completed);
    if(mission==="dungeon_clear")return canClearDungeon(party,site,registry,threat,world,day);
    if(mission==="dungeon_sabotage"){
      const rooms=list(site.rooms||site.dungeon?.rooms);
      const trapCount=Math.max(0,number(site.trapCount),rooms.filter(room=>room&&!room.disabled&&!room.destroyed&&
        (String(room.template||"").startsWith("trap_")||room.kind==="trap")).length);
      return trapCount>0;
    }
    if(mission==="vengeance")return canVengeance(state,countryId,party,site,registry);
    if(mission==="dungeon_snipe")return canSnipe(party,site,registry);
    return false;
  }
  function estimateDistance(world,tiles,origin,destination,options){
    if(!origin||!destination)return Infinity;
    if(String(origin)===String(destination))return 0;
    const api=options?.expeditionsApi||(typeof root!=="undefined"?root.WorldExpeditions:null);
    if(api?.findRoute){
      try{return number(api.findRoute(tiles,world,origin,destination).cost,Infinity);}catch(error){return Infinity;}
    }
    const a=list(tiles).find(tile=>String(tile.id)===String(origin));
    const b=list(tiles).find(tile=>String(tile.id)===String(destination));
    if(a&&b&&Number.isFinite(Number(a.x))&&Number.isFinite(Number(a.y))&&Number.isFinite(Number(b.x))&&Number.isFinite(Number(b.y)))return Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
    return 1;
  }
  function countryAnchor(country,options){
    const direct=options?.countryAnchor?.(country?.id);
    return direct||country?.capitalTerritoryId||country?.capitalTileId||country?.capitalId||list(country?.territoryIds)[0]||null;
  }
  function partyOrigin(world,party,country,options){
    const active=Object.values(world?.expeditions?.parties||{}).find(item=>item?.partyId===party?.id&&["in_transit","encounter"].includes(item.status));
    if(active)return null;
    return party?.worldTileId||party?.lastWorldTileId||countryAnchor(country,options);
  }
  function siteTarget(world,tiles,registry,state,country,party,mission,options,day){
    const threat=overallThreat(options.engineState||{},state,country.id);
    const origin=partyOrigin(world,party,country,options);
    const candidates=state.dungeonSites.filter(site=>siteKnownToCountry(site,country.id,options.engineState||null,day)&&siteMatchesMission(site,mission,party,registry,state,country.id,threat,world,day));
    if(mission==="demon_party_hunt"){
      const ownFaction=countryFaction(country);
      for(const expedition of activeExpeditions(world)){
        const expeditionKind=String(expedition.kind||"");
        const demonLordTarget=["player","rival_demon_lord"].includes(expeditionKind);
        const targetPartyId=String(expedition.partyId||"");
        const targetParty=targetPartyId?registry?.parties?.[targetPartyId]:null;
        const targetCharacterIds=partyMembers(registry,targetParty).map(member=>String(member.id));
        const vendettaTargetIds=new Set(list(party?.vendettas).map(item=>
          String(typeof item==="string"?item:(item?.targetId||item?.demonLordId||item?.siteId)||"")).filter(Boolean));
        const personalVendetta=demonLordTarget||vendettaTargetIds.has(targetPartyId)||
          targetCharacterIds.some(memberId=>vendettaTargetIds.has(memberId));
        if(!personalVendetta)continue;
        const targetFaction=String(expedition.faction||"chaos").toLowerCase();
        if(targetFaction===ownFaction&&!personalVendetta)continue;
        const tileId=expeditionKind==="player"
          ?(expedition.currentTileId||expedition.visibleTileId||expedition.destinationTileId)
          :(expedition.currentTileId||expedition.originTileId||expedition.destinationTileId);
        if(!tileId)continue;
        const enemyRank=expedition.rank||(expeditionKind==="player"
          ?(options.engineState?.player?.overallRank||options.engineState?.player?.rank)
          :targetParty?partyRank(targetParty,registry):null)||"E";
        if(partyRankScore(party,registry)<number(RANK_SCORE[String(enemyRank).toUpperCase()],1)-1)continue;
        const distance=estimateDistance(world,tiles,origin,tileId,options);
        if(!Number.isFinite(distance)||distance>12)continue;
        candidates.push({
          id:targetPartyId||"demon-party-target-"+expedition.id,expeditionId:expedition.id,
          targetPartyId:targetPartyId||null,targetCharacterIds,tileId:String(tileId),
          name:expedition.name||targetParty?.name||(demonLordTarget?"Demon Lord Raiding Party":"Rival Adventurer Party"),
          ownerCountryId:expedition.countryId||targetParty?.countryId||null,
          ownerFaction:targetFaction,ownerDemonLordId:expeditionKind==="player"?"player":
            expeditionKind==="rival_demon_lord"?String(expedition.partyId||expedition.id):null,
          rank:enemyRank,resourceImpact:0,xpZone:false,lootPotential:10,
          knownToCountryIds:[country.id],localDistance:distance
        });
      }
    }
    if(mission==="vengeance"&&vengeanceAllowed(state,country.id)){
      const targetThreat=countryThreatState(state,country.id);
      for(const expedition of activeExpeditions(world)){
        if(!["player","rival_demon_lord"].includes(String(expedition.kind)))continue;
        const demonLordId=expedition.kind==="player"?"player":String(expedition.partyId||expedition.id);
        const matches=!targetThreat.targetDemonLordId||targetThreat.targetDemonLordId==="any"||String(targetThreat.targetDemonLordId)===demonLordId||String(targetThreat.targetDemonLordId)===String(expedition.id);
        const tileId=expedition.kind==="player"?(expedition.currentTileId||expedition.visibleTileId||expedition.destinationTileId):(expedition.currentTileId||expedition.originTileId||expedition.destinationTileId);
        if(!matches||!tileId)continue;
        candidates.push({
          id:"expedition-target-"+expedition.id,expeditionId:expedition.id,tileId:String(tileId),
          name:expedition.name||"Demon Lord Raiding Party",ownerCountryId:expedition.countryId||null,
          ownerFaction:expedition.faction||"chaos",ownerDemonLordId:demonLordId,
          rank:expedition.rank||"E",resourceImpact:0,xpZone:false,lootPotential:0,knownToCountryIds:[country.id]
        });
      }
    }
    let best=null,bestScore=-Infinity;
    for(const site of candidates){
      if(warManagement?.isTerritoryProtected(world,site.tileId,day))continue;
      if(site.ownerDemonLordId&&warManagement?.isProtectedFromOutside(world,{type:"demon_lord",id:String(site.ownerDemonLordId)},day*3))continue;
      if(HOSTILE_OBJECTIVES.has(mission)&&String(site.ownerCountryId||"")===String(country.id)&&!partyHasVendetta(party,site,registry))continue;
      const distance=estimateDistance(world,tiles,origin,site.tileId,options);
      if(!Number.isFinite(distance))continue;
      const rank=siteRankScore(site);
      let score=Number(site.lootPotential||0)*0.15+Number(site.resourceImpact||0)*0.05-rank*1.5-distance*0.7;
      const dossierIntel=countryDungeonIntel(site,country.id,options.engineState||null,day);
      if(dossierIntel)score+=dossierIntel.confidence*0.06+Math.max(0,3-dossierIntel.ageTurns/8);
      if(mission==="grinding"&&site.xpZone)score+=35;
      if(mission==="demon_party_hunt")score+=45-number(site.localDistance||0)*2+number(site.rank?RANK_SCORE[String(site.rank).toUpperCase()]:1)*1.5;
      if(mission==="looting")score+=Number(site.lootPotential||0)*0.6;
      if(mission==="exploration")score+=list(party.exploredDungeonIds).includes(site.id)?-100:12;
      if(mission==="vengeance"&&partyHasVendetta(party,site,registry))score+=40;
      score+=Number(root.DungeonMasterAgentSystem?.getTargetBias?.(
        world,"party",party.id,mission,site.id,site.ownerDemonLordId,day
      )||0)*48;
      score+=roll(world,party.id+"|"+mission+"|"+site.id,day)*2;
      if(score>bestScore){bestScore=score;best=site;}
    }
    return best;
  }
  function chooseMission(world,tiles,engineState,state,country,party,options,day){
    const threat=overallThreat(engineState,state,country.id),registry=registryOf(engineState);
    const weights=objectiveWeights(day,threat),choices=[];
    for(const [mission,baseWeight] of Object.entries(weights)){
      if(baseWeight<=0)continue;
      const site=siteTarget(world,tiles,registry,state,country,party,mission,{...options,engineState},day);
      if(site)choices.push({mission,site,weight:partyMissionWeight(world,registry,party,mission,baseWeight,day)});
    }
    const chosen=weightedChoice(world,choices,party.id+"|independent",day);
    return chosen?{mission:chosen.mission,site:chosen.site,targetExpeditionId:chosen.site.expeditionId||null}:null;
  }
  function weightedChoice(world,choices,key,day){
    const total=choices.reduce((sum,item)=>sum+Math.max(0,number(item.weight)),0);
    if(total<=0)return null;
    let value=roll(world,key,day)*total;
    for(const item of choices){value-=Math.max(0,number(item.weight));if(value<0)return item;}
    return choices[choices.length-1]||null;
  }
  function countryIntelRecord(engineState,countryId){
    const world=engineState?.world||(engineState.world={});
    const root=world.intelligence||(world.intelligence={});
    root.order=root.order||{};
    root.order.countries=object(root.order.countries);
    const id=String(countryId||"").trim();
    if(!id)return null;
    const intel=root.order.countries[id]||(root.order.countries[id]={countryId:id,reports:[],dossiers:{},targetMarks:[],codex:{bestiary:[],mechanics:[]},lastReportTurn:0});
    intel.reports=list(intel.reports);
    intel.dossiers=object(intel.dossiers);
    for(const bucket of ["dungeons","countries","parties","demonLords","vassals","prisoners"])
      intel.dossiers[bucket]=object(intel.dossiers[bucket]);
    intel.targetMarks=list(intel.targetMarks);
    intel.codex=object(intel.codex);
    intel.lastReportTurn=Math.max(0,Math.floor(number(intel.lastReportTurn)));
    return intel;
  }
  function livingTargetRecord(record){
    const status=String(record?.status||"active").toLowerCase();
    return !!record&&!["dead","defeated","captured","imprisoned","released","retired","inactive","destroyed"].includes(status)&&
      number(record.hp,number(record.maxHp,1))>0;
  }
  function targetRank(record){return String(record?.overallRank||record?.rank||record?.classRank||"F").toUpperCase();}
  function targetIsHighValue(record,type){
    if(["demon_lord","vassal"].includes(type))return true;
    const rankIndex=RANKS.indexOf(targetRank(record));
    return rankIndex>=4||number(record?.level,number(record?.characterLevel,1))>=30||
      number(record?.fame)>=60||number(record?.renown)>=60||record?.famous===true||
      record?.legendary===true||record?.governmentHead===true||record?.isGovernmentHead===true;
  }
  function resolveCountryTargetRecord(world,engineState,state,targetType,targetId,day,options={},allowDead=false){
    const id=String(targetId||"").trim(),type=String(targetType||"").toLowerCase(),registry=registryOf(engineState);
    if(!id||!["demon_lord","adventurer","vassal"].includes(type))return null;
    let actor=null,owner=null,party=null,tileId="",countryId=null,ownerId=null;
    if(type==="adventurer"){
      actor=registry?.adventurers?.[id]||registry?.governmentHeads?.[id]||null;
      if(!actor)return null;
      countryId=String(actor.countryId||"");
      party=registry?.parties?.[String(actor.partyId||"")]||null;
      const expedition=party?.worldRaidExpeditionId?world?.expeditions?.parties?.[String(party.worldRaidExpeditionId)]:null;
      tileId=String(expedition?.currentTileId||expedition?.visibleTileId||expedition?.destinationTileId||
        party?.worldTileId||party?.lastWorldTileId||actor.worldTileId||actor.tileId||"");
    }else if(type==="demon_lord"){
      actor=typeof options.getDemonLordOwner==="function"?options.getDemonLordOwner(id):null;
      actor=actor||state.rivalDemonLords.find(item=>String(item.id)===id)||(id==="player"?engineState?.player:null);
      if(!actor)return null;
      owner=actor;ownerId=id;
      tileId=String(actor.tileId||actor.homeTerritoryId||list(actor.territoryIds)[0]||"");
      if(!tileId&&world?.territoryDemonLordOwners){
        tileId=String(Object.keys(world.territoryDemonLordOwners).find(key=>String(world.territoryDemonLordOwners[key])===id)||"");
      }
    }else{
      owner=state.rivalDemonLords.find(item=>list(item.vassals).some(v=>String(v?.id||"")===id))||null;
      if(owner){
        ownerId=String(owner.id);
        const liveOwner=typeof options.getDemonLordOwner==="function"?options.getDemonLordOwner(ownerId):null;
        const ownerActor=liveOwner||owner;
        actor=list(ownerActor.vassals).find(v=>String(v?.id||"")===id)||
          list(owner.vassals).find(v=>String(v?.id||"")===id)||null;
        owner=ownerActor;
      }else{
        actor=list(engineState?.vassals).find(v=>String(v?.id||"")===id)||null;
        if(actor){owner=engineState?.player||null;ownerId=String(owner?.id||"player");}
      }
      if(!actor)return null;
      tileId=String(actor.stationTerritoryId||actor.territoryId||actor.assignedTerritoryId||
        actor.homeTerritoryId||owner?.tileId||list(owner?.territoryIds)[0]||"");
      countryId=String(owner?.countryId||"");
    }
    if(!allowDead&&!livingTargetRecord(actor))return null;
    if(allowDead&&!actor)return null;
    if(!tileId||!world?.tileSets?.[tileId]&&!Object.prototype.hasOwnProperty.call(world?.owners||{},tileId)&&
      !Object.prototype.hasOwnProperty.call(world?.countries?.territoryCountry||{},tileId))return null;
    if(countryId&&registry?.countries?.[countryId]?.id===countryId&&String(countryId)===String(options.hostCountryId||""))return null;
    if(warManagement?.isTerritoryProtected(world,tileId,day))return null;
    const protectedLordId=type==="demon_lord"?id:(type==="vassal"?ownerId:"");
    if(protectedLordId&&warManagement?.isProtectedFromOutside(world,{type:"demon_lord",id:String(protectedLordId)},day*3))return null;
    const rank=targetRank(actor),level=Math.max(1,number(actor.level,number(actor.characterLevel,1)));
    const name=String(actor.name||actor.displayName||id);
    const maxHp=Math.max(1,number(actor.maxHp,number(actor.hp,50))),hp=Math.max(0,number(actor.hp,maxHp));
    const combatant={
      ...clone(actor),id,name,status:actor.status||"active",rank,overallRank:rank,level,
      hp:Math.max(1,hp),maxHp,unitMaxHp:maxHp,count:1,isLeader:true,
      ...(type==="adventurer"?{isAdventurer:true}:type==="demon_lord"?{isDemonLord:true}:{isVassal:true})
    };
    const targetCountry=countryId?registry?.countries?.[countryId]||null:null;
    const site={
      id:"country-target-"+type+"-"+id,tileId:String(tileId),name,rank,
      ownerCountryId:countryId||null,ownerDemonLordId:type==="demon_lord"?id:(type==="vassal"?ownerId:null),
      ownerFaction:targetCountry?countryFaction(targetCountry):(actor.faction||"chaos"),
      resourceImpact:0,xpZone:false,lootPotential:0,publicKnowledge:true,
      defenders:[combatant],markedTargetType:type,markedTargetId:id
    };
    return {type,id,actor,owner,ownerId,party,countryId,name,rank,level,hp,maxHp,tileId,
      highValue:targetIsHighValue(actor,type),combatant,site,security:clamp(30+RANKS.indexOf(rank)*7+level*.18+
        number(actor.knowledgeRankIndex)*3+(actor.stealthDefense||0),20,90)};
  }
  function partyStealthProfile(registry,party){
    const members=partyMembers(registry,party),scores=[];
    let specialist=false;
    for(const member of members){
      const className=String(member.className||member.class||member.role||"");
      const archetype=/assassin|rogue|ninja|thief|shadow|infiltrat|spy|stalker/i.test(className);
      const skills=[...list(member.skills),...list(member.activeSkills),...list(member.unlockedActiveSkillIds),
        ...list(member.unlockedPassiveSkillIds)].map(skill=>String(skill?.name||skill?.id||skill||""));
      const hasStealthSkill=skills.some(skill=>/stealth|shadow|assassin|infiltrat|sneak|silent|conceal|disguise/i.test(skill));
      const tactical=member.playstyle?.tactical||member.veterancyPersonality?.tactical||{};
      const preference=clamp(number(member.stealthPreference,number(tactical.stealth_preference,
        number(member.classPersonality?.stealthPreference,50))),0,100);
      const score=clamp(preference*.45+(archetype?38:0)+(hasStealthSkill?22:0)+(member.covert?5:0),0,100);
      if(archetype||hasStealthSkill)specialist=true;
      scores.push(score);
    }
    return {score:scores.length?scores.reduce((sum,value)=>sum+value,0)/scores.length:0,
      specialist:specialist&&scores.length>0};
  }
  function markCountryTarget(world,engineState,countryId,targetType,targetId,day=1,options={}){
    const intel=countryIntelRecord(engineState,countryId);
    if(!intel)throw new Error("A host country intelligence record is required.");
    const state=ensure(world,day),target=resolveCountryTargetRecord(world,engineState,state,targetType,targetId,day,{...options,hostCountryId:String(countryId)});
    if(!target)throw new Error("The target is not a living, located, eligible world character.");
    const key=String(targetType)+"::"+String(targetId);
    let mark=intel.targetMarks.find(item=>String(item.key||"")===key);
    if(mark&&mark.status==="eliminated")return clone(mark);
    if(!mark){
      mark={id:"target-mark-"+hash(String(countryId)+"|"+key).toString(36),key,
        targetType:String(targetType),targetId:String(targetId),markedDay:day,status:"active",attempts:0};
      intel.targetMarks.push(mark);
    }
    Object.assign(mark,{targetType:String(targetType),targetId:String(targetId),targetName:target.name,
      targetRank:target.rank,targetCountryId:target.countryId||null,targetOwnerId:target.ownerId||null,
      source:String(options.source||"country_intelligence"),sourceReportId:options.sourceReportId||null,
      markedDay:Math.max(1,Math.floor(number(mark.markedDay,day))),status:"active"});
    return clone(mark);
  }
  function unmarkCountryTarget(engineState,countryId,targetType,targetId){
    const intel=countryIntelRecord(engineState,countryId);
    const key=String(targetType)+"::"+String(targetId);
    const mark=intel?.targetMarks.find(item=>String(item.key||"")===key);
    if(!mark||mark.status!=="active")return false;
    mark.status="revoked";return true;
  }
  function syncCountryTargetMarks(world,engineState,state,country,day,options={}){
    const intel=countryIntelRecord(engineState,country.id),dossiers=intel?.dossiers||{};
    const hasFact=(dossier,keys)=>list(dossier?.facts).some(fact=>keys.includes(String(fact?.key||"")));
    const add=(type,id,source)=>{try{return markCountryTarget(world,engineState,country.id,type,id,day,{...options,source});}catch(_){return null;}};
    for(const [id,dossier] of Object.entries(dossiers.demonLords||{}))
      if(hasFact(dossier,["demon_lord_identity"]))add("demon_lord",id,"confirmed_country_dossier");
    for(const [id,dossier] of Object.entries(dossiers.vassals||{}))
      if(hasFact(dossier,["vassal_identity","identity"]))add("vassal",id,"confirmed_country_dossier");
    for(const dossier of Object.values(dossiers.parties||{})){
      for(const fact of list(dossier?.facts)){
        const match=/^member_(.+)_identity$/.exec(String(fact?.key||""));
        if(match)add("adventurer",match[1],"confirmed_party_dossier");
      }
    }
    return intel.targetMarks;
  }
  function findCountryTargetMark(engineState,countryId,markId,targetType,targetId){
    const marks=countryIntelRecord(engineState,countryId)?.targetMarks||[];
    return marks.find(mark=>mark.status==="active"&&(
      markId&&String(mark.id)===String(markId)||
      !markId&&String(mark.targetType)===String(targetType)&&String(mark.targetId)===String(targetId)
    ))||null;
  }
  function recordCountryTargetMissionResult(engineState,country,operation,success,day,outcome={}){
    const intel=countryIntelRecord(engineState,country?.id);
    if(!intel||!operation?.id)return null;
    const reportId="guild-target-mission-"+String(operation.id);
    const existing=intel.reports.find(report=>String(report.id)===reportId);
    const mark=findCountryTargetMark(engineState,country.id,operation.targetMarkId,operation.targetType,operation.targetId)||
      intel.targetMarks.find(item=>String(item.id)===String(operation.targetMarkId));
    if(mark){
      mark.attempts=Math.max(0,Math.floor(number(mark.attempts)))+(existing?0:1);
      mark.lastAttemptDay=day;mark.lastResult=success?"eliminated":String(outcome.outcome||"failed");
      if(success)mark.status="eliminated";
    }
    if(existing)return existing;
    const report={
      id:reportId,turn:Math.max(1,Math.floor(number(engineState?.meta?.turn,day*3))),day,
      confidence:success?100:Math.round(clamp(number(outcome.successChance,50),5,95)),verified:!!success,
      type:String(operation.mission),title:String(operation.targetName||operation.targetId)+" target-operation report",
      summary:success
        ?String(operation.targetName||operation.targetId)+" was eliminated by "+String(operation.mission).replace(/_/g," ")+"."
        :String(operation.targetName||operation.targetId)+" survived the "+String(operation.mission).replace(/_/g," ")+" operation.",
      source:String(registryOf(engineState)?.parties?.[String(operation.partyId)]?.name||"Guild adventurer party"),
      sourceType:"guild mission",targetType:String(operation.targetType||""),targetId:String(operation.targetId||""),
      partyId:operation.partyId||null,guildId:operation.guildId||null,objective:String(operation.mission),
      facts:[{key:"target_operation_result",value:success?"Target eliminated":String(outcome.outcome||"Operation failed"),
        turn:Math.max(1,Math.floor(number(engineState?.meta?.turn,day*3))),confidence:success?100:Math.round(clamp(number(outcome.successChance,50),5,95)),verified:!!success}],
      staleAfterTurns:36
    };
    intel.reports.unshift(report);if(intel.reports.length>100)intel.reports.length=100;
    intel.lastReportTurn=report.turn;
    return report;
  }
  function chooseMarkedTargetMission(world,tiles,engineState,state,country,party,options,day){
    const registry=registryOf(engineState),profile=partyStealthProfile(registry,party),origin=partyOrigin(world,party,country,options);
    if(!origin)return null;
    const intel=countryIntelRecord(engineState,country.id);
    const candidates=[];
    for(const mark of list(intel?.targetMarks)){
      if(mark.status!=="active"||(number(mark.lastAttemptDay)>0&&day-number(mark.lastAttemptDay)<14))continue;
      const target=resolveCountryTargetRecord(world,engineState,state,mark.targetType,mark.targetId,day,{...options,hostCountryId:String(country.id)});
      if(!target||String(target.countryId||"")===String(country.id))continue;
      const distance=estimateDistance(world,tiles,origin,target.tileId,options);
      if(!Number.isFinite(distance)||distance>12||String(origin)===String(target.tileId))continue;
      let mission=null;
      if(profile.specialist&&profile.score>=55)mission="assassination";
      else if(target.highValue)mission="high_value_elimination";
      if(!mission)continue;
      const score=(target.highValue?35:0)+RANKS.indexOf(target.rank)*5+Math.min(15,target.level*.25)-distance+profile.score*.08;
      candidates.push({mission,mark,target,distance,score});
    }
    candidates.sort((a,b)=>b.score-a.score||String(a.mark.id).localeCompare(String(b.mark.id)));
    return candidates[0]||null;
  }
  function settleMarkedTargetDeath(world,engineState,state,country,operation,target,day,options={}){
    if(!target)return false;
    if(target.type==="adventurer"){
      if(String(target.actor.status||"").toLowerCase()==="dead")return true;
      const record=options.recordAdventurerDeath||root.GameEngine?.recordAdventurerDeath;
      if(typeof record!=="function")return false;
      const result=options.recordAdventurerDeath
        ?record(target.id,{witnessedByPartyMembers:true})
        :record(engineState,target.id,{witnessedByPartyMembers:true});
      return String(target.actor.status||"").toLowerCase()==="dead"||number(result?.deaths)>0;
    }
    if(target.type==="demon_lord"){
      if(String(target.actor.status||"").toLowerCase()==="dead")return true;
      if(!warManagement?.resolveDemonLordDefeat)return false;
      warManagement.resolveDemonLordDefeat(world,{
        defeatedLord:target.actor,reason:String(operation?.mission||"human_last_core"),
        killerType:"human_party",liberatingCountryId:String(country?.id||""),registry:registryOf(engineState)
      });
      if(target.actor===engineState?.player||String(target.id)==="player"){
        engineState.gameOver={reason:"The Demon Lord was assassinated or eliminated by a guild expedition.",day,turn:engineState.meta?.turn||day*3};
      }else if(typeof options.onRivalRaidRosterUpdated==="function"){
        options.onRivalRaidRosterUpdated(String(target.id),[{
          ...clone(target.actor),id:String(target.id),status:"dead",hp:0,isDemonLord:true,_raidMemberType:"demon_lord"
        }],"defender");
      }
      return String(target.actor.status||"").toLowerCase()==="dead";
    }
    if(target.type==="vassal"){
      if(String(target.actor.status||"").toLowerCase()==="dead")return true;
      if(String(target.ownerId||"")==="player"&&typeof options.recordVassalDeath==="function"){
        const result=options.recordVassalDeath(target.id,{reason:String(operation?.mission||"eliminated")});
        return String(target.actor.status||"").toLowerCase()==="dead"||result===true;
      }
      target.actor.status="dead";target.actor.hp=0;target.actor.diedTurn=day;
      target.actor.deathReason=String(operation?.mission||"eliminated");
      const matching=[];
      for(const bucket of [target.owner?.members,target.owner?.units,target.owner?.armies?.stacks]){
        for(const member of list(bucket)){
          if(String(member?.id||"")===target.id||String(member?.vassalId||"")===target.id){
            member.status="dead";member.hp=0;matching.push(member);
          }
        }
      }
      const proxy=matching.find(member=>member._raidMemberType==="vassal"||member.isVassal===true)||{
        ...clone(target.actor),id:target.id,isVassal:true,_raidMemberType:"vassal",status:"dead",hp:0
      };
      if(target.ownerId&&typeof options.onRivalRaidRosterUpdated==="function"){
        const canonicalVassal={
          ...clone(target.actor),id:target.id,isVassal:true,vassal:true,_raidMemberType:"vassal",
          status:"dead",hp:0
        };
        options.onRivalRaidRosterUpdated(target.ownerId,[canonicalVassal,proxy],"defender");
      }
      return true;
    }
    return false;
  }
  function rewardFor(country,site,mission,day){
    const rank=site?siteRankScore(site):1;
    const rankValues=[0,100,500,2000,5000,20000,50000,200000];
    const missionMultiplier=mission==="vengeance"?1.75:mission==="assassination"?2.0:mission==="high_value_elimination"?1.2:mission==="war_recruitment"?1.45:mission==="dungeon_clear"?1.35:mission==="defend"?1.5:mission==="dungeon_sabotage"?.85:mission==="exploration"?1.1:1;
    const poorRep=1+Math.max(0,50-number(country.reputation,50))/200;
    const valueCopper=Math.max(100,Math.ceil((rankValues[clamp(rank,1,7)]||500)*missionMultiplier*poorRep));
    const currency=valueCopper>=100000?"gold":valueCopper>=1000?"silver":"copper";
    return {currency,amount:Math.max(1,Math.ceil(valueCopper/CURRENCY_VALUE_COPPER[currency])),valueCopper};
  }
  function addRequest(world,engineState,state,country,mission,target,day,options={}){
    const leader=countryLeader(registryOf(engineState),country),traits=leaderTraits(registryOf(engineState),country);
    const threat=overallThreat(engineState,state,country.id);
    const urgent=!!options.urgent||mission==="defend"||mission==="vengeance"||mission==="dungeon_snipe";
    const type=options.type||(traits.aggression>=75&&(urgent||threat>=70)?"demand":"offer");
    const site=target?.site||null,guild=type==="offer"?chooseGuildForQuest(engineState,country):null;
    const reward=type==="offer"?rewardFor(country,site,mission,day):{currency:"copper",amount:0,valueCopper:0};
    if(type==="offer"&&(!guild||guildValueCopper(guild)<reward.valueCopper))return null;
    const available=availableParties(registryOf(engineState),country).map(party=>party.id);
    const requestedEligible=list(options.eligiblePartyIds).map(String);
    const eligible=requestedEligible.length?available.filter(id=>requestedEligible.includes(String(id))):available;
    if(!eligible.length)return null;
    const request={
      id:nextId(state,"country-request"),countryId:country.id,countryName:country.name,
      type,mission,urgent,createdDay:day,expiresDay:day+(urgent?3:6),status:"open",
      targetSiteId:site?.id||null,targetSiteSnapshot:site&&!state.dungeonSites.some(item=>item.id===site.id)?clone(site):null,destinationTileId:target?.tileId||site?.tileId||null,
      targetExpeditionId:target?.expeditionId||site?.expeditionId||null,targetCountryId:target?.countryId||site?.ownerCountryId||null,
      targetDemonLordId:target?.demonLordId||site?.ownerDemonLordId||null,
      targetType:target?.targetType||options.targetType||null,targetId:target?.targetId||options.targetId||null,
      targetMarkId:target?.targetMarkId||options.targetMarkId||null,targetName:target?.targetName||options.targetName||null,
      targetOwnerId:target?.targetOwnerId||options.targetOwnerId||null,
      warId:target?.warId||options.warId||null,warSide:target?.warSide||options.warSide||null,
      guildId:guild?.id||null,rewardCurrency:reward.currency,rewardAmount:reward.amount,rewardValueCopper:reward.valueCopper,
      rewardZenny:reward.currency==="gold"?reward.amount:reward.valueCopper/100000,eligiblePartyIds:eligible,declinedPartyIds:[],acceptedPartyId:null,
      reason:String(options.reason||"Guild-funded national contract"),
      preferredPartyId:options.preferredPartyId?String(options.preferredPartyId):null,
      createdByLeaderId:leader?.id||country.leaderId||null
    };
    state.requests.unshift(request);
    if(state.requests.length>200)state.requests.length=200;
    if(urgent)for(const partyId of eligible){
      const party=registryOf(engineState)?.parties?.[partyId];
      if(party)schedulePartyDecision(state,party,day);
    }
    country.raidRequestsIssued++;
    if(type==="offer"){
      adjustReputation(country,"reputation",1);
      logEvent(state,engineState,day,"country_offer",country.name+" politely offered its adventurers a reward to undertake "+mission.replace(/_/g," ")+".",{countryId:country.id,requestId:request.id,rewardZenny:reward});
    }else{
      adjustReputation(country,"reputation",-5);
      country.forcedConscriptionCount++;
      logEvent(state,engineState,day,"forced_conscription",country.name+" forcefully conscripted an adventurer party for "+mission.replace(/_/g," ")+".",{countryId:country.id,requestId:request.id});
    }
    return request;
  }
  function requestForCountry(state,countryId,partyId,day){
    return state.requests.find(request=>OPEN_REQUEST_STATUSES.has(request.status)&&request.countryId===String(countryId)&&day<=request.expiresDay&&
      request.eligiblePartyIds.includes(String(partyId))&&!request.declinedPartyIds.includes(String(partyId)))||null;
  }
  function acceptanceChance(country,party,registry,request,site){
    const morality=partyMorality(registry,party),traits=leaderTraits(registry,country);
    const risk=site?siteRankScore(site)*6:10;
    let chance=48+(number(country.reputation,50)-50)*0.42+(number(party.reputation,50)-50)*0.25+
      (morality-50)*0.18+Math.min(25,number(request.rewardValueCopper)/100000*0.35)-risk;
    if(request.urgent)chance+=8+(morality-50)*0.12;
    if(request.mission==="defend")chance+=(morality-50)*0.3+12;
    if(request.mission==="looting")chance+=(50-morality)*0.25;
    if(request.mission==="vengeance"&&partyHasVendetta(party,site,registry))chance+=18;
    chance+=Math.max(0,traits.diplomacy-50)*0.08;
    return clamp(chance,5,95);
  }
  function acceptPartyRequest(world,engineState,state,country,party,request,day,options){
    const registry=registryOf(engineState),site=request.targetSiteId?(state.dungeonSites.find(item=>item.id===request.targetSiteId)||request.targetSiteSnapshot||null):null;
    const isWarRecruitment=request.mission==="war_recruitment";
    if(!isWarRecruitment&&state.dailyDispatchCount>=Math.max(1,Math.floor(number(options.dailyDispatchLimit,3))))return null;
    if(isWarRecruitment){
      const turn=Math.max(1,Math.floor(number(options.globalTurn,day*3)));
      const war=request.warId&&warManagement?.getWar(world,request.warId,turn);
      const side=war&&warManagement.sideForParticipant(war,{type:"human_country",id:String(country.id)});
      const enemySide=side==="attacker"?"defender":side==="defender"?"attacker":null;
      const enemySeat=enemySide?war?.[enemySide]:null;
      const enemyMatches=request.targetDemonLordId
        ?enemySeat?.type==="demon_lord"&&String(enemySeat.demonLordId)===String(request.targetDemonLordId)
        :String(enemySeat?.countryId||"")===String(request.targetCountryId||site?.ownerCountryId||"");
      if(!war||war.status!=="active"||!side||side!==request.warSide||turn<=number(war.graceUntilTurn)||
        !enemyMatches||!warManagement.canDeployWarParty(world,war.id,side,turn)){
        request.status="cancelled";request.cancelReason="The active war, opposing target, or outgoing war-party slot is no longer eligible.";
        return null;
      }
    }
    if(request.mission==="assassination"||request.mission==="high_value_elimination"){
      const mark=findCountryTargetMark(engineState,country.id,request.targetMarkId,request.targetType,request.targetId);
      const target=mark&&resolveCountryTargetRecord(world,engineState,state,request.targetType,request.targetId,day,{...options,hostCountryId:String(country.id)});
      if(!target||String(target.tileId)!==String(request.destinationTileId)){
        request.status="cancelled";request.cancelReason="The marked target is no longer at the contracted location.";
        return null;
      }
      if(request.mission==="assassination"){
        const stealth=partyStealthProfile(registry,party);
        if(!stealth.specialist||stealth.score<55)return null;
      }else if(!target.highValue){
        request.status="cancelled";request.cancelReason="The marked target no longer qualifies as a high-value target.";
        return null;
      }
    }
    if(HOSTILE_OBJECTIVES.has(request.mission)){
      const threat=overallThreat(engineState,state,country.id);
      if(request.mission==="dungeon_clear"&&!canClearDungeon(party,site,registry,threat,world,day))return null;
      if(request.mission==="vengeance"&&!canVengeance(state,country.id,party,site,registry))return null;
      if(request.mission==="dungeon_snipe"&&!canSnipe(party,site,registry))return null;
    }
    const forced=request.type==="demand";
    if(!forced){
      const chance=acceptanceChance(country,party,registry,request,site);
      if(roll(world,party.id+"|request|"+request.id,day)*100>=chance){
        request.declinedPartyIds.push(party.id);
        if(request.preferredPartyId===party.id)request.preferredPartyId=null;
        party.worldRequestsRefused++;
        if(request.urgent){
          adjustReputation(party,"reputation",-4);
          logEvent(state,engineState,day,"urgent_request_refused",party.name+" refused an urgent request to "+request.mission.replace(/_/g," ")+". Its reputation suffered.",{countryId:country.id,partyId:party.id,requestId:request.id});
        }
        return false;
      }
    }
    const target=request.targetSiteId?(state.dungeonSites.find(item=>item.id===request.targetSiteId)||request.targetSiteSnapshot||null):null;
    const guild=request.guildId?engineState?.world?.intelligence?.order?.guilds?.[String(request.guildId)]:null;
    if(!forced&&(!guild||String(guild.countryId)!==String(country.id)||guildValueCopper(guild)<number(request.rewardValueCopper)))return null;
    const paid=!forced&&request.rewardAmount>0?spendGuildCurrency(guild,request.rewardCurrency,request.rewardAmount):true;
    if(!paid)return null;
    const expedition=dispatchParty(world,engineState,state,country,party,{
      mission:request.mission,targetSite:target,destinationTileId:request.destinationTileId,
      targetExpeditionId:request.targetExpeditionId,targetCountryId:request.targetCountryId,
      targetDemonLordId:request.targetDemonLordId,requestId:request.id,forced,rewardZenny:request.rewardZenny,
      rewardCurrency:request.rewardCurrency,rewardAmount:request.rewardAmount,rewardValueCopper:request.rewardValueCopper,guildId:request.guildId,
      warId:request.warId,warSide:request.warSide,targetType:request.targetType,targetId:request.targetId,
      targetMarkId:request.targetMarkId,targetName:request.targetName,targetOwnerId:request.targetOwnerId
    },day,options);
    if(!expedition){
      if(!forced&&request.rewardAmount>0)refundGuildCurrency(guild,request.rewardCurrency,request.rewardAmount);
      return null;
    }
    if(isWarRecruitment){
      const war=warManagement?.getWar(world,request.warId,Math.max(1,Math.floor(number(options.globalTurn,day*3))));
      party.warParticipation=object(party.warParticipation);
      party.warInfamyAppliedTo=list(party.warInfamyAppliedTo);
      if(war){
        if(!party.warParticipation[war.id])party.warParticipation[war.id]="volunteer";
        if(!party.warInfamyAppliedTo.includes(String(war.id))){
          party.infamy=clamp(number(party.infamy)+15,0,100);
          adjustReputation(party,"reputation",-10);
          party.warInfamyAppliedTo.push(String(war.id));
        }
      }
    }
    request.status="accepted";request.acceptedPartyId=party.id;request.acceptedDay=day;
    request.expeditionId=expedition.id;
    party.worldRequestsAccepted++;
    if(!forced){

      adjustReputation(country,"reputation",1);
      adjustReputation(party,"reputation",2);
      party.fame=clamp(number(party.fame)+0.6,0,100);
      party.renown=clamp(number(party.renown)+0.35,0,100);
      for(const member of partyMembers(registry,party)){
        member.fame=clamp(number(member.fame)+0.25,0,100);
        member.renown=clamp(number(member.renown)+0.15,0,100);
        if(request.mission==="defend"||request.mission==="rescue")member.morality=clamp(number(member.morality,50)+0.5,0,100);
      }
      logEvent(state,engineState,day,"party_contract_accepted",party.name+" accepted "+country.name+"'s voluntary "+request.mission.replace(/_/g," ")+" contract.",{countryId:country.id,partyId:party.id,requestId:request.id,rewardZenny:request.rewardZenny});
    }else{
      logEvent(state,engineState,day,"party_conscripted",party.name+" was conscripted by "+country.name+" for "+request.mission.replace(/_/g," ")+".",{countryId:country.id,partyId:party.id,requestId:request.id});
    }
    return true;
  }
  function activePrisonerTruceUntil(engineState,countryId,day){
    return Math.max(0,...(engineState?.world?.prisonerTruces||[]).filter(truce=>truce.status==="active"&&String(truce.countryId)===String(countryId)&&day<Number(truce.expiresDay)).map(truce=>Number(truce.expiresDay)||0));
  }
  function dispatchParty(world,engineState,state,country,party,missionInfo,day,options={}){
    if(activePrisonerTruceUntil(engineState,country.id,day))return null;
    if(!missionInfo.warId&&state.dailyDispatchCount>=Math.max(1,Math.floor(number(options.dailyDispatchLimit,3))))return null;
    const registry=registryOf(engineState),origin=partyOrigin(world,party,country,options);
    const destination=missionInfo.destinationTileId||missionInfo.targetSite?.tileId;
    if(!origin||!destination||String(origin)===String(destination))return null;
    const members=partyMembers(registry,party);
    if(members.length<2)return null;
    const hostile=HOSTILE_OBJECTIVES.has(missionInfo.mission);
    const targetSite=missionInfo.targetSite;
    const expeditionOptions={
      kind:"adventurer",partyId:party.id,countryId:country.id,faction:countryFaction(country),
      name:party.name||"Adventurer Party",originTileId:String(origin),destinationTileId:String(destination),
      members,mission:missionInfo.mission,warId:missionInfo.warId||null,warSide:missionInfo.warSide||null,
      hostileExpeditionIds:missionInfo.targetExpeditionId?[String(missionInfo.targetExpeditionId)]:[],
      hostilePartyIds:missionInfo.targetExpeditionId?[String(missionInfo.targetExpeditionId)]:[],
      hostileToCountryIds:hostile&&missionInfo.targetCountryId&&String(missionInfo.targetCountryId)!==String(country.id)?[String(missionInfo.targetCountryId)]:[],
      hostileToFactionIds:hostile&&targetSite?.ownerFaction&&targetSite.ownerFaction!==countryFaction(country)?[String(targetSite.ownerFaction)]:[]
    };
    const dispatch=options.dispatchNPC||(root.FantasyWorldExpeditions?.dispatchNpcExpedition);
    if(typeof dispatch!=="function")return null;
    let expedition;
    try{expedition=dispatch(expeditionOptions);}catch(error){
      appendHistory(state,{day,type:"dispatch_failed",partyId:party.id,countryId:country.id,mission:missionInfo.mission,error:String(error?.message||error)});
      return null;
    }
    if(!expedition?.id)return null;
    const operationId=nextId(state,"world-operation");
    const operation={
      id:operationId,expeditionId:expedition.id,partyId:party.id,countryId:country.id,
      requestId:missionInfo.requestId||null,mission:missionInfo.mission,targetSiteId:targetSite?.id||null,targetSiteSnapshot:targetSite&&!state.dungeonSites.some(item=>item.id===targetSite.id)?clone(targetSite):null,
      targetExpeditionId:missionInfo.targetExpeditionId||targetSite?.expeditionId||null,targetCountryId:missionInfo.targetCountryId||targetSite?.ownerCountryId||null,
      targetDemonLordId:missionInfo.targetDemonLordId||targetSite?.ownerDemonLordId||null,destinationTileId:String(destination),
      targetType:missionInfo.targetType||targetSite?.markedTargetType||null,targetId:missionInfo.targetId||targetSite?.markedTargetId||null,
      targetMarkId:missionInfo.targetMarkId||null,targetName:missionInfo.targetName||targetSite?.name||null,targetOwnerId:missionInfo.targetOwnerId||null,
      warId:missionInfo.warId||null,warSide:missionInfo.warSide||null,
      forced:!!missionInfo.forced,guildId:missionInfo.guildId||null,rewardZenny:Math.max(0,number(missionInfo.rewardZenny)),
      rewardCurrency:missionInfo.rewardCurrency||"copper",rewardAmount:Math.max(0,number(missionInfo.rewardAmount)),
      rewardValueCopper:Math.max(0,number(missionInfo.rewardValueCopper)),
      dispatchDay:day,expectedArrivalDay:number(expedition.arrivalDay,day+1),status:"in_transit",
      operationType:"adventurer_raid"
    };
    state.pendingOperations[operationId]=operation;
    state.dailyDispatchCount++;
    party.worldRaidExpeditionId=expedition.id;party.worldRaidOperationId=operationId;party.worldRaidStatus="in_transit";
    party.worldTileId=String(origin);party.lastWorldTileId=String(origin);
    party.lastWorldDecisionDay=day;
    for(const member of members)member.availableForAdventure=false;
    if(missionInfo.requestId){
      const request=state.requests.find(item=>item.id===missionInfo.requestId);
      if(request){request.expeditionId=expedition.id;request.operationId=operationId;}
    }
    if(missionInfo.targetSite)missionInfo.targetSite.lastRaidDispatchDay=day;
    party.worldGoal=missionInfo.mission;
    party.worldRaidHistory=list(party.worldRaidHistory);
    party.worldRaidHistory.unshift({day,mission:missionInfo.mission,requestId:missionInfo.requestId||null,targetSiteId:targetSite?.id||null,expeditionId:expedition.id,status:"in_transit"});
    if(party.worldRaidHistory.length>50)party.worldRaidHistory.length=50;
    appendHistory(state,{day,type:"party_dispatched",partyId:party.id,countryId:country.id,mission:missionInfo.mission,expeditionId:expedition.id,targetTileId:String(destination),forced:!!missionInfo.forced});
    return expedition;
  }
  function eligibleSiteForParty(world,tiles,engineState,state,country,party,mission,options,day){
    return siteTarget(world,tiles,registryOf(engineState),state,country,party,mission,{...options,engineState},day);
  }
  function chooseCountryMission(world,tiles,engineState,state,country,party,options,day){
    const threat=overallThreat(engineState,state,country.id);
    const choices=[];
    const weights=objectiveWeights(day,threat);
    for(const [mission,baseWeight] of Object.entries(weights)){
      if(baseWeight<=0)continue;
      const site=eligibleSiteForParty(world,tiles,engineState,state,country,party,mission,options,day);
      const weight=countryMissionWeight(world,engineState,country,mission,baseWeight,day);
      if(site)choices.push({mission,site,weight});
    }
    const pick=weightedChoice(world,choices,country.id+"|national-request",day);
    return pick?{mission:pick.mission,site:pick.site}:null;
  }
  function processCountryDecisions(world,tiles,engineState,state,day,options){
    const registry=registryOf(engineState);
    for(const country of Object.values(registry?.countries||{})){
      ensureCountry(country,day);
      const truceUntil=activePrisonerTruceUntil(engineState,country.id,day);if(truceUntil){country.nextRaidDecisionDay=Math.max(number(country.nextRaidDecisionDay,day),truceUntil);continue;}
      if(day<country.nextRaidDecisionDay)continue;
      const activeRequest=state.requests.some(request=>request.countryId===country.id&&OPEN_REQUEST_STATUSES.has(request.status)&&day<=request.expiresDay);
      const parties=availableParties(registry,country).sort((a,b)=>partyRankScore(b,registry)-partyRankScore(a,registry)||partyMorality(registry,b)-partyMorality(registry,a));
      for(const party of parties){
        ensureParty(party,day);
        const partyRequest=requestForCountry(state,country.id,party.id,day);
        schedulePartyDecision(state,party,partyRequest?.urgent?day:Math.max(day,number(party.nextWorldDecisionDay,day)));
      }
      for(const partyId of list(country.partyIds)){
        const party=registry?.parties?.[String(partyId)];
        if(party&&String(party.countryId)===String(country.id))assignPartyGuild(engineState,party,country);
      }
      if(activeRequest||!parties.length){country.nextRaidDecisionDay=day+3;continue;}
      syncCountryTargetMarks(world,engineState,state,country,day,options);
      const targetCandidates=parties.map(party=>{
        const candidate=chooseMarkedTargetMission(world,tiles,engineState,state,country,party,options,day);
        return candidate?{...candidate,party}:null;
      }).filter(Boolean).sort((a,b)=>
        (a.mission==="assassination"?0:1)-(b.mission==="assassination"?0:1)||
        b.score-a.score||String(a.party.id).localeCompare(String(b.party.id)));
      const targetContract=targetCandidates[0]||null;
      if(targetContract){
        const request=addRequest(world,engineState,state,country,targetContract.mission,{
          site:targetContract.target.site,tileId:targetContract.target.tileId,
          countryId:targetContract.target.countryId,targetType:targetContract.target.type,
          targetId:targetContract.target.id,targetMarkId:targetContract.mark.id,
          targetName:targetContract.target.name,targetOwnerId:targetContract.target.ownerId
        },day,{
          type:"offer",eligiblePartyIds:[targetContract.party.id],preferredPartyId:targetContract.party.id,
          targetType:targetContract.target.type,targetId:targetContract.target.id,targetMarkId:targetContract.mark.id,
          targetName:targetContract.target.name,targetOwnerId:targetContract.target.ownerId,
          reason:targetContract.mission==="assassination"?"Guild-funded stealth assassination of an intelligence-marked target":
            "Guild-funded high-value target elimination contract"
        });
        if(request){
          targetContract.party.nextWorldDecisionDay=day;schedulePartyDecision(state,targetContract.party,day);
          country.nextRaidDecisionDay=day+3;continue;
        }
      }
      const leader=countryLeader(registry,country),traits=leaderTraits(registry,country);
      const local=countryThreatState(state,country.id);
      let selected=null,chosenParty=null;
      for(const party of parties){
        const candidate=chooseCountryMission(world,tiles,engineState,state,country,party,options,day);
        if(candidate){selected=candidate;chosenParty=party;break;}
      }
      if(selected){
        const urgent=selected.mission==="vengeance"||selected.mission==="dungeon_snipe"||number(local.value)>=75;
        const type=traits.aggression>=75&&(urgent||number(local.value)>=70)?"demand":"offer";
        const request=addRequest(world,engineState,state,country,selected.mission,{site:selected.site},day,{
          urgent,type,reason:urgent?"National threat response":"National expedition programme"
        });
        if(request){
          request.preferredPartyId=chosenParty?.id||null;
          if(!request.urgent&&chosenParty)schedulePartyDecision(state,chosenParty,Math.max(day,number(chosenParty.nextWorldDecisionDay,day)));
        }
      }
      country.nextRaidDecisionDay=day+4+(hash(country.id+"|raid-schedule|"+day)%5);
    }
  }
  function processUrgentSignals(world,tiles,engineState,state,day,options){
    const registry=registryOf(engineState);
    for(const signal of state.events){
      if(signal.processed||number(signal.day)>day)continue;
      if(!["city_attacked","city_under_attack","settlement_attacked"].includes(signal.type))continue;
      const tileId=signal.tileId?String(signal.tileId):null;
      const mappedCountry=tileId?countryForTile(world,tileId):null;
      const countryId=String(signal.countryId||mappedCountry?.id||"");
      const country=registry?.countries?.[countryId];
      if(!country){signal.processed=true;continue;}
      const tileType=world?.tileSets?.[tileId];
      const important=signal.important===true||signal.isCapital===true||["city","castle","fort"].includes(String(tileType||""));
      if(!important||!tileId){signal.processed=true;continue;}
      const candidates=availableParties(registry,country).sort((a,b)=>partyRankScore(b,registry)-partyRankScore(a,registry));
      if(!candidates.length){signal.processed=true;continue;}
      const traits=leaderTraits(registry,country),type=traits.aggression>=65?"demand":"offer";
      const request=addRequest(world,engineState,state,country,"defend",{
        tileId,expeditionId:signal.attackerExpeditionId||signal.expeditionId||null,
        countryId:signal.attackerCountryId||null,demonLordId:signal.demonLordId||null
      },day,{urgent:true,type,reason:"Emergency defence of an important settlement"});
      if(request)request.preferredPartyId=candidates[0].id;
      signal.processed=true;
    }
  }
  function processPartyRequests(world,tiles,engineState,state,country,party,day,options){
    const request=requestForCountry(state,country.id,party.id,day);
    if(!request)return false;
    if(request.preferredPartyId&&request.preferredPartyId!==party.id)return false;
    const result=acceptPartyRequest(world,engineState,state,country,party,request,day,options);
    if(result===true)return true;
    if(result===false){
      if(!request.declinedPartyIds.includes(party.id))request.declinedPartyIds.push(party.id);
      if(request.preferredPartyId===party.id)request.preferredPartyId=null;
      if(request.declinedPartyIds.length>=request.eligiblePartyIds.length)request.status="declined";
    }else if(result===null&&request.preferredPartyId===party.id){
      request.preferredPartyId=null;
    }
    return false;
  }
  function countryAttractiveness(world,engineState,state,country,options,day){
    const registry=registryOf(engineState),traits=leaderTraits(registry,country);
    const knownSites=state.dungeonSites.filter(site=>siteKnownToCountry(site,country.id,engineState,day)).length;
    const growthSites=state.dungeonSites.filter(site=>siteKnownToCountry(site,country.id,engineState,day)&&site.xpZone).length;
    const countryWalletValue=(Math.max(0,number(country.intelTreasury))*CURRENCY_VALUE_COPPER.gold+
      Math.max(0,number(country.intelSilver))*CURRENCY_VALUE_COPPER.silver+
      Math.max(0,number(country.intelCopper)))/100000;
    // A legacy raidTreasury is retained as an attractiveness hint only; it no
    // longer generates income, funds offers, or participates in spending.
    const treasuryGoldValue=Math.max(0,number(country.raidTreasury))/100+countryWalletValue+
      countryGuilds(engineState,country).reduce((sum,guild)=>sum+guildValueCopper(guild)/100000,0);
    return number(country.reputation,50)*0.55+(100-traits.aggression)*0.18+traits.diplomacy*0.07+
      Math.min(20,treasuryGoldValue)*0.6+knownSites*3+growthSites*2;
  }
  function rebuildCountryAdventurerPool(engineState,country){
    const registry=registryOf(engineState);
    const orderCountry=engineState?.world?.order?.countries?.[country.name];
    if(!orderCountry)return;
    const pool=orderCountry.adventurers=object(orderCountry.adventurers);
    const rankCounts={F:Math.max(0,Math.floor(number(country.reservePopulation))),E:0,D:0,C:0,B:0,A:0,S:0};
    const localCounts={F:0,E:0,D:0,C:0,B:0,A:0,S:0};
    let localTotal=0;
    for(const id of list(country.adventurerIds)){
      const member=memberById(registry,id);
      if(!member)continue;
      const rank=String(member.overallRank||member.rank||"F").toUpperCase();
      const key=Object.prototype.hasOwnProperty.call(rankCounts,rank)?rank:["S+","SS","SSR"].includes(rank)?"S":"F";
      rankCounts[key]++;localCounts[key]++;localTotal++;
    }
    const head=registry?.governmentHeads?.[country.governmentHeadId];
    if(head){rankCounts.S++;}
    pool.total=Math.max(0,Math.floor(number(country.currentPopulation)));
    pool.byRank=rankCounts;pool.localTotal=localTotal;pool.localByRank=localCounts;
  }
  function completeMigration(world,engineState,state,operation,party,source,target,day){
    const registry=registryOf(engineState);
    if(!party||!source||!target)return false;
    const memberIds=list(party.memberIds).filter(id=>registry?.adventurers?.[id]);
    if(!memberIds.length)return false;
    source.partyIds=list(source.partyIds).filter(id=>id!==party.id);
    target.partyIds=list(target.partyIds);if(!target.partyIds.includes(party.id))target.partyIds.push(party.id);
    source.adventurerIds=list(source.adventurerIds).filter(id=>!memberIds.includes(id));
    target.adventurerIds=list(target.adventurerIds);
    for(const id of memberIds)if(!target.adventurerIds.includes(id))target.adventurerIds.push(id);
    const count=memberIds.length;
    source.currentPopulation=Math.max(0,number(source.currentPopulation)-count);
    source.activePopulation=Math.max(0,number(source.activePopulation)-count);
    source.activeAdventurerCount=Math.max(0,number(source.activeAdventurerCount)-count);
    target.currentPopulation=Math.max(0,number(target.currentPopulation)+count);
    target.activePopulation=Math.max(0,number(target.activePopulation)+count);
    target.activeAdventurerCount=Math.max(0,number(target.activeAdventurerCount)+count);
    party.countryId=target.id;party.country=target.name;
    assignPartyGuild(engineState,party,target);
    party.worldTileId=operation.destinationTileId;party.lastWorldTileId=operation.destinationTileId;
    party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
    party.nextWorldDecisionDay=day+7;
    schedulePartyDecision(state,party,party.nextWorldDecisionDay);
    party.migrationHistory=list(party.migrationHistory);
    party.migrationHistory.unshift({day,fromCountryId:source.id,toCountryId:target.id,reason:"low_country_reputation"});
    if(party.migrationHistory.length>20)party.migrationHistory.length=20;
    for(const id of memberIds){
      const member=registry.adventurers[id];
      member.countryId=target.id;member.country=target.name;member.availableForAdventure=true;
    }
    rebuildCountryAdventurerPool(engineState,source);rebuildCountryAdventurerPool(engineState,target);
    adjustReputation(target,"reputation",1);
    operation.status="completed";operation.completedDay=day;operation.operationType="migration";
    logEvent(state,engineState,day,"party_migrated",party.name+" left "+source.name+" for "+target.name+", seeking better rewards, opportunities, and treatment.",{partyId:party.id,fromCountryId:source.id,toCountryId:target.id});
    return true;
  }
  function processMigrations(world,tiles,engineState,state,day,options){
    const registry=registryOf(engineState);
    for(const source of Object.values(registry?.countries||{})){
      ensureCountry(source,day);
      if(day<source.nextMigrationCheckDay)continue;
      const parties=availableParties(registry,source);
      if(!parties.length){source.nextMigrationCheckDay=day+20;continue;}
      const sourceScore=countryAttractiveness(world,engineState,state,source,options,day);
      const candidates=Object.values(registry.countries||{}).filter(country=>
        country.id!==source.id&&countryAllowsForeignAdventurers(engineState,source,country));
      let best=null,bestScore=-Infinity;
      for(const candidate of candidates){
        ensureCountry(candidate,day);
        const score=countryAttractiveness(world,engineState,state,candidate,options,day);
        if(score>bestScore){bestScore=score;best=candidate;}
      }
      const scoreDifference=bestScore-sourceScore;
      const reputationDifference=number(best?.reputation)-number(source.reputation);
      const severeExodus=number(source.reputation)<=25;
      const cooperativeExchange=scoreDifference>=25&&reputationDifference>=8;
      source.nextMigrationCheckDay=day+20+(hash(source.id+"|migration|"+day)%15);
      source.lastMigrationDay=day;
      if(!best||scoreDifference<12||reputationDifference<5||(!severeExodus&&!cooperativeExchange))continue;
      const party=parties.slice().sort((a,b)=>
        number(a.reputation,50)-number(b.reputation,50)||number(a.fame)-number(b.fame)||String(a.id).localeCompare(String(b.id))
      )[0];
      if(!party)continue;
      const morality=partyMorality(registry,party);
      const chance=clamp(2+Math.max(0,25-number(source.reputation))*0.17+
        Math.max(0,scoreDifference)*0.06+Math.max(0,reputationDifference)*0.035+
        Math.max(0,50-morality)*0.015,2,12);
      if(roll(world,party.id+"|migration",day)*100>=chance)continue;
      const origin=partyOrigin(world,party,source,options),destination=countryAnchor(best,options);
      if(!origin||!destination||String(origin)===String(destination))continue;
      if(state.dailyDispatchCount>=Math.max(1,Math.floor(number(options.dailyDispatchLimit,3))))continue;
      const dispatch=options.dispatchNPC||(root.FantasyWorldExpeditions?.dispatchNpcExpedition);
      if(typeof dispatch!=="function")continue;
      let expedition;
      try{
        expedition=dispatch({
          kind:"adventurer_migration",partyId:party.id,countryId:source.id,faction:countryFaction(source),
          name:party.name+" Migration",originTileId:String(origin),destinationTileId:String(destination),
          members:partyMembers(registry,party),mission:"migration"
        });
      }catch(error){appendHistory(state,{day,type:"migration_dispatch_failed",partyId:party.id,error:String(error?.message||error)});continue;}
      if(!expedition?.id)continue;
      const opId=nextId(state,"world-operation");
      state.pendingOperations[opId]={
        id:opId,operationType:"migration",expeditionId:expedition.id,partyId:party.id,
        sourceCountryId:source.id,destinationCountryId:best.id,destinationTileId:String(destination),
        dispatchDay:day,expectedArrivalDay:number(expedition.arrivalDay,day+1),status:"in_transit"
      };
      state.dailyDispatchCount++;
      party.worldRaidExpeditionId=expedition.id;party.worldRaidOperationId=opId;party.worldRaidStatus="migrating";
      delete state.partyDecisionDayById[party.id];
      party.worldTileId=String(origin);party.lastWorldTileId=String(origin);
      for(const member of partyMembers(registry,party))member.availableForAdventure=false;
      appendHistory(state,{day,type:"migration_dispatched",partyId:party.id,fromCountryId:source.id,toCountryId:best.id,expeditionId:expedition.id,chance});
      break;
    }
  }
  function releaseParty(registry,party,operationId,position){
    if(!party)return;
    party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
    if(position){party.worldTileId=String(position);party.lastWorldTileId=String(position);}
    for(const member of partyMembers(registry,party)){
      member.availableForAdventure=member.status==="active"&&number(member.hp,1)>0;
      if(member.worldRaidOperationId===operationId)delete member.worldRaidOperationId;
    }
  }
  function processArrivals(world,engineState,state,day){
    const registry=registryOf(engineState);
    for(const operation of Object.values(state.pendingOperations)){
      if(!operation||operation.status!=="in_transit")continue;
      const expedition=world?.expeditions?.parties?.[operation.expeditionId];
      if(!expedition)continue;
      if(expedition.status==="encounter"){
        if(number(expedition.encounterDay,day)>day)continue;
        operation.status="awaiting_tactical_resolution";operation.encounterId=expedition.encounterId||null;operation.encounterDay=day;
        const engagedParty=registry?.parties?.[operation.partyId];
        if(engagedParty){engagedParty.worldRaidStatus="awaiting_tactical_resolution";engagedParty.worldTileId=String(expedition.currentTileId||expedition.visibleTileId||expedition.destinationTileId);engagedParty.lastWorldTileId=engagedParty.worldTileId;}
      }else if(expedition.status==="arrived"){
        if(number(expedition.arrivalDay,day)>day)continue;
        if(operation.operationType==="migration"){
          const party=registry?.parties?.[operation.partyId];
          completeMigration(world,engineState,state,operation,party,registry?.countries?.[operation.sourceCountryId],registry?.countries?.[operation.destinationCountryId],day);
          continue;
        }
        operation.status="awaiting_tactical_resolution";operation.arrivedDay=day;
        const party=registry?.parties?.[operation.partyId];
        if(party){party.worldRaidStatus="awaiting_tactical_resolution";party.worldTileId=String(expedition.currentTileId||expedition.destinationTileId);party.lastWorldTileId=party.worldTileId;}
        logEvent(state,engineState,day,"party_arrived",((party?.name)||"An adventurer party")+" reached its dungeon or raid target and is awaiting tactical resolution.",{partyId:operation.partyId,operationId:operation.id,expeditionId:operation.expeditionId,mission:operation.mission});
      }else if(["archived","cancelled","failed"].includes(expedition.status)){
        const party=registry?.parties?.[operation.partyId];
        releaseParty(registry,party,operation.id,expedition.currentTileId||expedition.originTileId);
        if(party){
          party.nextWorldDecisionDay=day+4;
          schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        }
        operation.status="cancelled";operation.completedDay=day;
      }
    }
  }
  function actorForExpedition(registry,state,expedition,operation,world,engineState){
    if(!expedition)return {kind:"unknown",members:[]};
    if(expedition.kind==="player")return {kind:"player_party",members:[],partyId:"player"};
    if(expedition.kind==="dungeon_master_story_group"){
      const groupId=String(expedition.partyId||operation?.groupId||"");
      const members=list(expedition.memberIds).map(memberId=>
        registry?.adventurers?.[String(memberId)]||registry?.governmentHeads?.[String(memberId)]).filter(member=>
          member&&number(member.hp,0)>0&&!["dead","defeated","captured","retired"].includes(String(member.status||"active").toLowerCase())&&
          (String(member.convergenceGroupId||"")===groupId||String(member.convergenceSupportGroupId||"")===groupId)
        ).map(clone);
      const fallback=root.DungeonMasterStorySystem?.getConvergenceRoster?.(world,engineState,groupId)||
        list(expedition.membersSnapshot).filter(member=>member&&member.id&&
          !["dead","defeated","captured","retired"].includes(String(member.status||"active").toLowerCase())&&number(member.hp,1)>0).map(clone);
      const roster=members.length?members:fallback;
      return {kind:"party",members:roster.filter(member=>member&&member.id&&number(member.hp,0)>0&&
        !["dead","defeated","captured","retired"].includes(String(member.status||"active").toLowerCase())),
        partyId:groupId,party:{id:groupId,name:String(expedition.name||"The Convergence"),
          countryId:null,faction:"story",morality:50,isDungeonMasterStoryGroup:true},temporary:true};
    }
    if(expedition.kind==="dungeon_master_agent"){
      const members=list(expedition.membersSnapshot).filter(member=>member&&member.id&&
        !["dead","defeated","captured","retired"].includes(String(member.status||"active").toLowerCase())&&number(member.hp,1)>0)
        .map(member=>({...clone(member),status:"active"}));
      return {kind:"party",members,partyId:String(expedition.partyId||operation?.agentId||""),
        party:{id:String(expedition.partyId||operation?.agentId||""),name:String(expedition.name||"Divine Raiding Party"),
          countryId:null,faction:"divine",morality:50,isDungeonMasterTemporary:true},temporary:true};
    }
    if(expedition.kind==="rival_demon_lord"){
      const demonLordId=String(expedition.demonLordId||operation?.rivalId||expedition.partyId||"");
      const rival=state.rivalDemonLords.find(item=>String(item.id)===demonLordId);
      const assignedIds=Array.isArray(expedition.memberIds)?new Set(expedition.memberIds.map(String)):
        (Array.isArray(expedition.membersSnapshot)?new Set(expedition.membersSnapshot.map(member=>String(member?.id||"")).filter(Boolean)):null);
      const members=list(rival?.members).filter(member=>
        member&&(!assignedIds||assignedIds.has(String(member.id)))&&
        member.status!=="dead"&&member.status!=="captured"&&number(member.hp,1)>0
      );
      return {kind:"party",members,partyId:expedition.partyId||demonLordId,rival,demonLordId};
    }
    const party=registry?.parties?.[String(expedition.partyId||operation?.partyId||"")];
    return {kind:"party",members:partyMembers(registry,party).filter(member=>member&&member.status==="active"&&number(member.hp,1)>0),partyId:party?.id||expedition.partyId||null,party};
  }
  function playerDungeonTarget(site,options){
    if(!site)return false;
    return site.id==="player-dungeon"||String(site.ownerDemonLordId||"")==="player"||
      (options?.startTerritoryId&&String(site.tileId)===String(options.startTerritoryId));
  }
  function dungeonAssaultDurationDays(floorCount){
    const floors=Math.max(1,Math.floor(number(floorCount,1)));
    return Math.min(30,7+Math.max(0,floors-1));
  }
  function isAutonomousDungeonBattle(operation,targetKind,site,options){
    if(targetKind!=="dungeon"||!site)return false;
    // A start-tile match does not make an NPC-owned dungeon the player's dungeon.
    // Exclude only sites explicitly identified as player-owned.
    if(String(site.id||"")==="player-dungeon"||String(site.ownerDemonLordId||"")==="player"||
       String(site.ownerId||"")==="player"||String(site.ownerFaction||"").toLowerCase()==="player")return false;
    const mission=String(operation?.mission||"");
    return operation?.operationType==="rival_raid"||
      ["dungeon_clear","grinding","vengeance","looting","exploration","questing","dungeon_snipe",
       "rival_attack","war_attack","war_recruitment"].includes(mission);
  }
  async function processAutoBattles(world,engineState,state,day,options){
    const registry=registryOf(engineState),completed=[];
    const pending=Object.values(state.pendingOperations).filter(operation=>operation&&["awaiting_tactical_resolution","awaiting_assault_completion"].includes(operation.status));
    for(const operation of pending){
      if(!["awaiting_tactical_resolution","awaiting_assault_completion"].includes(operation.status)||operation.operationType==="migration")continue;
      const resumingDungeonAssault=operation.status==="awaiting_assault_completion";
      if(resumingDungeonAssault&&day<Math.max(1,Math.floor(number(operation.assaultCompletionDay,day+1))))continue;
      if(!resumingDungeonAssault&&operation.autoResolveAttemptDay===day)continue;
      const expedition=world?.expeditions?.parties?.[operation.expeditionId];
      if(!expedition)continue;
      if(operation.operationType==="story_convergence_rendezvous"){
        const position=String(expedition.currentTileId||expedition.visibleTileId||expedition.destinationTileId||operation.destinationTileId||"");
        const group=root.DungeonMasterStorySystem?.getConvergenceGroup?.(world,String(operation.groupId||""));
        const canonicalIds=new Set(list(group?.canonicalMemberIds).map(String));
        const memberIds=list(expedition.memberIds).map(String);
        if(!group||group.status==="abandoned"){
          try{root.WorldExpeditions?.cancelExpedition?.(world,expedition.id,day,
            "The convergence group was abandoned because no living canonical story characters remain.");}catch(_){}
          for(const memberId of memberIds){
            const member=registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId];
            if(!member)continue;
            for(const marker of ["convergenceGroupId","convergenceRallyGroupId","convergenceSupportGroupId"])
              if(String(member[marker]||"")===String(operation.groupId||""))delete member[marker];
            member.availableForAdventure=livingTargetRecord(member);
          }
          const party=registry?.parties?.[String(operation.partyId||"")];
          if(party){
            party.worldTileId=position||party.worldTileId||party.lastWorldTileId;
            party.lastWorldTileId=party.worldTileId;
            party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
            party.nextWorldDecisionDay=day+3;schedulePartyDecision(state,party,party.nextWorldDecisionDay);
          }
          operation.status="cancelled";operation.completedDay=day;
          operation.cancelReason="The convergence group has no living canonical participants.";
          completed.push({operationId:operation.id,success:false,mission:"convergence_rendezvous"});
          continue;
        }
        if(expedition.status==="arrived"&&position===String(operation.destinationTileId||"")){
          const party=registry?.parties?.[String(operation.partyId||"")];
          const partyHasLivingCanonical=!!party&&memberIds.some(memberId=>{
            if(!canonicalIds.has(memberId))return false;
            const member=registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId];
            return livingTargetRecord(member);
          });
          if(party){
            party.worldTileId=position;party.lastWorldTileId=position;
            party.worldRaidExpeditionId=null;
            if(partyHasLivingCanonical){
              party.nextWorldDecisionDay=day+3;
              party.worldRaidOperationId="convergence-rally:"+String(operation.groupId||"");
              party.worldRaidStatus="convergence_rally";
            }else{
              party.worldRaidOperationId=null;party.worldRaidStatus="idle";
              party.nextWorldDecisionDay=day+3;schedulePartyDecision(state,party,party.nextWorldDecisionDay);
            }
          }
          for(const memberId of memberIds){
            const member=registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId];
            if(!member)continue;
            member.worldTileId=position;
            const alive=livingTargetRecord(member);
            if(canonicalIds.has(memberId)&&alive){
              member.convergenceRallyGroupId=String(operation.groupId||"");
              member.availableForAdventure=false;
            }else if(partyHasLivingCanonical&&operation.partyId&&String(member.partyId||"")===String(operation.partyId)&&alive){
              // The whole original party remains reserved at the rally point so its
              // support members cannot dispatch through normal party scheduling.
              member.convergenceSupportGroupId=String(operation.groupId||"");
              member.availableForAdventure=false;
            }else{
              if(String(member.convergenceRallyGroupId||"")===String(operation.groupId||""))delete member.convergenceRallyGroupId;
              if(String(member.convergenceSupportGroupId||"")===String(operation.groupId||""))delete member.convergenceSupportGroupId;
              member.availableForAdventure=alive;
            }
          }
          operation.status="completed";operation.completedDay=day;operation.outcome="convergence_rendezvous_arrived";
          expedition.status="archived";expedition.missionStatus="rendezvous_complete";
          expedition.resolvedDay=day;expedition.cleanupDay=day;delete expedition.membersSnapshot;
          appendHistory(state,{day,type:"story_convergence_rendezvous_arrived",groupId:operation.groupId,
            operationId:operation.id,partyId:operation.partyId||null,memberId:operation.memberId||null,tileId:position});
          completed.push({operationId:operation.id,success:true,mission:"convergence_rendezvous"});
        }else if(["archived","cancelled","failed"].includes(String(expedition.status||""))){
          for(const memberId of memberIds){
            const member=registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId];
            if(!member)continue;
            if(String(member.convergenceRallyGroupId||"")===String(operation.groupId||""))delete member.convergenceRallyGroupId;
            member.availableForAdventure=livingTargetRecord(member);
          }
          const party=registry?.parties?.[String(operation.partyId||"")];
          if(party){
            party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
            party.nextWorldDecisionDay=day+3;schedulePartyDecision(state,party,party.nextWorldDecisionDay);
          }
          operation.status="cancelled";operation.completedDay=day;operation.cancelReason="Rendezvous expedition did not complete.";
          completed.push({operationId:operation.id,success:false,mission:"convergence_rendezvous"});
        }
        continue;
      }
      const isRivalRaid=operation.operationType==="rival_raid";
      const isDivineAgentRaid=operation.operationType==="divine_agent_raid";
      const isStoryConvergenceRaid=operation.operationType==="story_convergence";
      const attacker=(isRivalRaid||isDivineAgentRaid||isStoryConvergenceRaid)
        ?actorForExpedition(registry,state,expedition,operation,world,engineState)
        :{kind:"party",members:partyMembers(registry,registry?.parties?.[String(operation.partyId)]),partyId:operation.partyId,party:registry?.parties?.[String(operation.partyId)]};
      if(!resumingDungeonAssault&&attacker.members.length<(isStoryConvergenceRaid?1:(isRivalRaid||isDivineAgentRaid?1:2))){
        operation.autoResolveAttemptDay=day;
        operation.autoResolveError="The expedition has fewer than two active combatants.";
        appendHistory(state,{day,type:"battle_waiting",operationId:operation.id,reason:operation.autoResolveError});
        continue;
      }
      let targetExpeditionId=operation.targetExpeditionId||null;
      let encounter=null;
      if(operation.encounterId){
        encounter=world?.expeditions?.encounters?.find(item=>String(item.id)===String(operation.encounterId))||null;
        if(encounter)targetExpeditionId=list(encounter.expeditionIds).find(id=>String(id)!==String(operation.expeditionId))||targetExpeditionId;
      }
      const targetExpedition=targetExpeditionId?world?.expeditions?.parties?.[String(targetExpeditionId)]:null;
      const targetOperation=targetExpeditionId?Object.values(state.pendingOperations).find(item=>item&&item.id!==operation.id&&item.expeditionId===String(targetExpeditionId)&&!["resolved","completed","cancelled"].includes(item.status)):null;
      if(targetExpedition&&targetExpedition.status==="in_transit"&&!encounter){
        operation.autoResolveAttemptDay=day;
        operation.autoResolveError="The hostile expedition has not yet been intercepted; waiting for a scheduled route encounter.";
        continue;
      }
      const site=operation.targetSiteId
        ?(state.dungeonSites.find(item=>item.id===operation.targetSiteId)||operation.targetSiteSnapshot||null)
        :null;
      if(!resumingDungeonAssault&&site){
        const occupied=Object.values(state.pendingOperations).find(other=>other&&String(other.id)!==String(operation.id)&&
          String(other.targetSiteId||"")===String(site.id)&&other.status==="awaiting_assault_completion");
        if(occupied){
          operation.autoResolveAttemptDay=day;
          operation.waitingForDungeonAssaultOperationId=String(occupied.id);
          operation.autoResolveError="Another party is already committed to this dungeon assault.";
          appendHistory(state,{day,type:"dungeon_assault_queued",operationId:operation.id,targetSiteId:String(site.id),
            waitingForOperationId:String(occupied.id)});
          continue;
        }
      }
      const currentTurn=Math.max(1,Math.floor(number(options.globalTurn,day*3)));
      const targetLordId=String(site?.ownerDemonLordId||operation.targetDemonLordId||"");
      if(!operation.warId&&targetLordId&&warManagement?.isProtectedFromOutside(world,{type:"demon_lord",id:targetLordId},currentTurn)){
        operation.autoResolveAttemptDay=day;
        operation.autoResolveError="Attack suspended: the target Demon Lord is protected by an active divine war.";
        appendHistory(state,{day,type:"battle_waiting",operationId:operation.id,reason:operation.autoResolveError});
        continue;
      }
      if(operation.mission==="assassination"){
        operation.autoResolveAttemptDay=day;
        const mark=findCountryTargetMark(engineState,operation.countryId,operation.targetMarkId,operation.targetType,operation.targetId);
        const target=mark&&resolveCountryTargetRecord(world,engineState,state,operation.targetType,operation.targetId,day,
          {...options,hostCountryId:String(operation.countryId||"")});
        if(!mark||!target||String(target.tileId)!==String(operation.destinationTileId)){
          const result=resolveOperation(world,engineState,operation.id,{
            success:false,day,outcome:"marked_target_unavailable",
            battleReport:{mission:"assassination",targetId:operation.targetId,success:false,reason:"target_unavailable"}
          });
          completed.push({operationId:operation.id,success:false,mission:"assassination",result});
          continue;
        }
        const stealth=partyStealthProfile(registry,attacker.party||registry?.parties?.[String(operation.partyId)]);
        const successChance=clamp(52+(stealth.score-target.security)*.68,5,92);
        const undetected=stealth.specialist&&stealth.score>=55&&roll(world,String(operation.id)+"|assassination",day)*100<successChance;
        const eliminated=undetected&&settleMarkedTargetDeath(world,engineState,state,registry?.countries?.[String(operation.countryId)]||null,
          operation,target,day,options);
        const success=!!eliminated;
        const battleReport={
          mission:"assassination",success,targetId:target.id,targetType:target.type,
          targetName:target.name,stealthScore:Math.round(stealth.score),targetSecurity:target.security,
          successChance:Math.round(successChance),detected:!success,
          outcome:success?"undetected_elimination":"detected_or_failed"
        };
        const result=resolveOperation(world,engineState,operation.id,{
          success,day,outcome:success?"assassination_complete":"assassination_failed",
          targetEliminated:success,successChance,battleReport,
          fame:success?4:0,renown:success?3:0
        });
        completed.push({operationId:operation.id,success,mission:"assassination",result});
        continue;
      }
      if(operation.mission==="dungeon_sabotage"){
        const party=registry?.parties?.[String(operation.partyId)]||attacker.party||null;
        operation.autoResolveAttemptDay=day;
        const rooms=list(site?.rooms||site?.dungeon?.rooms);
        const trapRooms=rooms.filter(room=>room&&!room.disabled&&!room.destroyed&&
          (String(room.template||"").startsWith("trap_")||room.kind==="trap"));
        const trapCount=Math.max(0,number(site?.trapCount),trapRooms.length);
        const members=attacker.members;
        const partyStealth=members.length?members.reduce((sum,member)=>{
          const tactical=member.playstyle?.tactical||member.veterancyPersonality?.tactical||{};
          const className=String(member.className||member.class||"");
          const archetypeBonus=/(assassin|rogue|ninja|thief|shadow|infiltrat)/i.test(className)?25:0;
          return sum+clamp(number(member.stealthPreference,number(tactical.stealth_preference,50))+archetypeBonus,0,100);
        },0)/members.length:0;
        const partyRank=partyRankScore(attacker.party||registry?.parties?.[String(operation.partyId)],registry);
        const targetRank=siteRankScore(site);
        const successChance=clamp(72+(partyRank-targetRank)*5+(partyStealth-50)*.25-targetRank*2,10,95);
        const succeeded=trapCount>0&&roll(world,String(operation.id)+"|dungeon-sabotage",day)*100<successChance;
        const trapsDestroyed=succeeded?Math.min(trapCount,Math.max(1,Math.floor(1+members.length/3+partyStealth/25+partyRank/2))):0;
        if(trapsDestroyed>0){
          let remainingToDisable=trapsDestroyed;
          for(const room of trapRooms){
            if(remainingToDisable<=0)break;
            room.disabled=true;room.destroyed=true;room.disarmed=true;room.trapActive=false;
            remainingToDisable--;
          }
          site.trapCount=Math.max(0,trapCount-trapsDestroyed);
          site.sabotagedTrapCount=Math.max(0,number(site.sabotagedTrapCount))+trapsDestroyed;
          site.lastSabotageDay=day;
          if(site.dungeon?.rooms)site.dungeon.rooms=list(site.dungeon.rooms).map(room=>{
            const updated=trapRooms.find(item=>String(item.id)===String(room.id));
            return updated?clone(updated):room;
          });
        }
        const intelRoot=engineState?.world?.intelligence||(engineState.world.intelligence={});
        intelRoot.order=intelRoot.order||{countries:{}};
        intelRoot.order.countries=intelRoot.order.countries||{};
        const intel=intelRoot.order.countries[String(operation.countryId)]||(intelRoot.order.countries[String(operation.countryId)]={
          countryId:String(operation.countryId),reports:[],dossiers:{dungeons:{},countries:{},parties:{},prisoners:{}},
          codex:{bestiary:[],mechanics:[]},lastReportTurn:0
        });
        intel.reports=list(intel.reports);
        const reportId="guild-sabotage-"+String(operation.id);
        if(!intel.reports.some(report=>String(report.id)===reportId)){
          const report={id:reportId,turn:number(engineState.meta?.turn,day*3),day,confidence:Math.round(successChance),verified:false,
            type:"dungeon_sabotage",title:String(site?.name||"Dungeon")+" sabotage report",
            summary:succeeded?party.name+" sabotaged "+trapsDestroyed+" trap(s) and returned. "+Math.max(0,number(site.trapCount))+" trap(s) remain active.":
              party.name+" withdrew without disabling traps in "+String(site?.name||"the assigned dungeon")+".",
            source:party.name,sourceType:"guild mission",targetType:"dungeon",targetId:String(site?.id||operation.targetSiteId),
            partyId:party.id,guildId:operation.guildId||party.guildId||null,objective:"dungeon_sabotage",
            facts:[{key:"trap_sabotage",value:succeeded?"Disabled "+trapsDestroyed+" trap(s); "+Math.max(0,number(site.trapCount))+" remain.":"The party withdrew without disabling traps.",turn:number(engineState.meta?.turn,day*3),confidence:Math.round(successChance),verified:false}],
            staleAfterTurns:36};
          intel.reports.unshift(report);if(intel.reports.length>100)intel.reports.length=100;
          const dossier=intel.dossiers.dungeons[String(site?.id||operation.targetSiteId)]||(intel.dossiers.dungeons[String(site?.id||operation.targetSiteId)]={id:String(site?.id||operation.targetSiteId),name:site?.name||"Unknown dungeon",level:0,facts:[]});
          dossier.facts=list(dossier.facts);
          dossier.facts.push({key:"trap_sabotage",value:report.facts[0].value,turn:report.turn,confidence:report.confidence,verified:false});
          if(dossier.facts.length>30)dossier.facts.splice(0,dossier.facts.length-30);
          dossier.lastUpdatedTurn=report.turn;dossier.confidence=report.confidence;dossier.level=Math.min(5,Math.max(1,number(dossier.level)));
          intel.lastReportTurn=report.turn;
        }
        const resolved=resolveOperation(world,engineState,operation.id,{
          success:succeeded,day,outcome:succeeded?"sabotage_complete":"sabotage_retreat",trapsDestroyed,
          reputationLoss:0,battleReport:{mission:"dungeon_sabotage",success:succeeded,retreated:!succeeded,
            trapsDestroyed,remainingTraps:Math.max(0,number(site?.trapCount)),successChance}
        });
        completed.push({operationId:operation.id,success:succeeded,mission:"dungeon_sabotage",trapsDestroyed,result:resolved});
        continue;
      }
      let operationWar=null;
      if(operation.warId&&warManagement){
        operationWar=warManagement.getWar(world,operation.warId,currentTurn);
        if(!operationWar||operationWar.status!=="active"){
          if(operation.mission==="war_recruitment"){
            const result=resolveOperation(world,engineState,operation.id,{
              success:false,day,outcome:"war_ended_before_contract_arrival",
              battleReport:{mission:"war_recruitment",success:false,reason:"war_ended"}
            });
            completed.push({operationId:operation.id,success:false,mission:"war_recruitment",result});
          }else{
            operation.status="cancelled";operation.cancelledDay=day;operation.cancelReason="The associated war has ended.";
            expedition.status="arrived";expedition.missionStatus="returned";expedition.returnedDay=day;
            appendHistory(state,{day,type:"war_expedition_cancelled",operationId:operation.id,warId:operation.warId,reason:operation.cancelReason});
          }
          continue;
        }
        if(currentTurn<=Number(operationWar.graceUntilTurn||0)){
          operation.autoResolveAttemptDay=day;
          operation.autoResolveError="War grace period: no attacks are permitted until the following turn.";
          continue;
        }
        const side=String(operation.warSide||"");
        const attackerSeat=operationWar[side];
        const targetParticipant=site?.ownerDemonLordId
          ?{type:"demon_lord",id:String(site.ownerDemonLordId)}
          :{type:"human_country",id:String(operation.targetCountryId||site?.ownerCountryId||"")};
        const defenderSide=warManagement.sideForParticipant(operationWar,targetParticipant);
        if(!attackerSeat||!defenderSide||defenderSide===side){
          operation.autoResolveAttemptDay=day;
          operation.autoResolveError="This target is not an opposing participant in the assigned war.";
          continue;
        }
      }
      let targetKind=playerDungeonTarget(site,options)?"player_dungeon":"dungeon";
      let defenderMembers=[];
      let defenderActor=null;
      if(targetExpedition){
        defenderActor=actorForExpedition(registry,state,targetExpedition,targetOperation);
        if(defenderActor.kind==="player_party"){
          targetKind="player_party";
          defenderMembers=typeof options.getPlayerMembers==="function"?list(options.getPlayerMembers()):[];
        }else{
          targetKind="party";
          defenderMembers=defenderActor.members;
        }
      }
      // Rival-owned dungeons defend with the owner's hydrated roster, not a rank-only placeholder.
      if(!targetExpedition&&targetKind!=="player_dungeon"&&site?.ownerDemonLordId&&
        (typeof options.getRivalDemonLordDefenderActor==="function"||typeof options.getRivalDemonLordActor==="function")){
        const getDefender=options.getRivalDemonLordDefenderActor||options.getRivalDemonLordActor;
        const rival=getDefender(String(site.ownerDemonLordId));
        if(rival&&Array.isArray(rival.members)&&rival.members.length){
           const hasGroupMetadata=Array.isArray(rival.territoryGroups)&&rival.territoryGroups.length>0;
           const groupId=String(site.territoryGroupId||(hasGroupMetadata?rival.territoryGroups.find(group=>
             (group.territoryIds||[]).map(String).includes(String(site.tileId)))?.id:"")||"main");
           const group=(rival.territoryGroups||[]).find(item=>String(item.id)===groupId)||null;
           const groupTerritories=new Set((group?.territoryIds||[]).map(String));
           const livingRoster=rival.members.filter(member=>member&&member.status!=="dead"&&member.status!=="captured"&&number(member.hp,1)>0);
           // Legacy actors without territory-group metadata retain their whole home roster.
           const groupMembers=!hasGroupMetadata?livingRoster:rival.members.filter(member=>{
             const memberGroup=String(member.territoryGroupId||"");
             const memberTerritory=String(member.territoryId||member.stationTerritoryId||member.homeTerritoryId||"");
             if(groupId==="main")return memberGroup==="main"||(!memberGroup&&groupTerritories.has(memberTerritory))||
               (member.isDemonLord===true&&String(member.id)===String(rival.id));
             return memberGroup===groupId||(!memberGroup&&groupTerritories.has(memberTerritory));
           }).filter(member=>member&&member.status!=="dead"&&member.status!=="captured"&&number(member.hp,1)>0);
          const overseerId=String(group?.overseerVassalId||site.groupOverseerVassalId||"");
          const groupRival={...rival,activeTerritoryGroupId:groupId,
            leaderId:groupId==="main"?String(rival.id):overseerId,members:groupMembers};
          // The battle receives only this group, while results merge back into the
          // original full roster so other territory groups retain their members.
          Object.defineProperty(groupRival,"_parentRival",{value:rival,enumerable:false});
          defenderActor={kind:"party",members:groupMembers,partyId:String(rival.id||site.ownerDemonLordId),rival:groupRival};
          defenderMembers=groupMembers;
        }
      }
      if(targetKind==="player_dungeon")defenderMembers=[];
      if(targetKind==="player_party"&&defenderMembers.length<1){
        operation.autoResolveAttemptDay=day;
        operation.autoResolveError="The player raid roster could not be recovered for the interception.";
        appendHistory(state,{day,type:"battle_waiting",operationId:operation.id,reason:operation.autoResolveError});
        continue;
      }
      const minimumPartyDefenders=defenderActor?.rival?1:2;
      if(targetKind==="party"&&defenderMembers.length<minimumPartyDefenders){
        // A site can have an active nearby party but that party is never
        // fabricated into the defender role unless its real roster is present.
        defenderMembers=[];
        targetKind="dungeon";
        defenderActor=null;
      }
      let markedHighValueTarget=null;
      if(operation.mission==="high_value_elimination"){
        const mark=findCountryTargetMark(engineState,operation.countryId,operation.targetMarkId,operation.targetType,operation.targetId);
        markedHighValueTarget=mark&&resolveCountryTargetRecord(world,engineState,state,operation.targetType,operation.targetId,day,
          {...options,hostCountryId:String(operation.countryId||"")});
        if(!mark||!markedHighValueTarget||!markedHighValueTarget.highValue||
          String(markedHighValueTarget.tileId)!==String(operation.destinationTileId)){
          const result=resolveOperation(world,engineState,operation.id,{
            success:false,day,outcome:"marked_high_value_target_unavailable",
            battleReport:{mission:"high_value_elimination",targetId:operation.targetId,success:false,reason:"target_unavailable"}
          });
          completed.push({operationId:operation.id,success:false,mission:"high_value_elimination",result});
          continue;
        }
        targetKind="marked_target";
        defenderMembers=[markedHighValueTarget.combatant];
        defenderActor={kind:"marked_target",members:defenderMembers,partyId:String(markedHighValueTarget.id),markedTarget:markedHighValueTarget};
      }
      const battleTileId=String(encounter?.tileId||expedition.currentTileId||expedition.destinationTileId||site?.tileId||operation.destinationTileId||"");
      const battleTile=Array.isArray(options.tiles)?options.tiles.find(tile=>String(tile.id)===battleTileId):null;
      let ambushSide=String(operation.ambushSide||targetOperation?.ambushSide||encounter?.ambushSide||"").toLowerCase();
      if(!["attacker","defender"].includes(ambushSide))ambushSide="";
      if(!ambushSide&&encounter?.kind==="ambush"){
        const ambusherId=String(encounter.ambusherExpeditionId||encounter.attackerExpeditionId||encounter.expeditionId||"");
        ambushSide=ambusherId?(ambusherId===String(operation.expeditionId)?"attacker":"defender"):"attacker";
      }
      if(!ambushSide&&operation.ambush===true)ambushSide="attacker";
      if(!ambushSide&&targetOperation?.ambush===true)ambushSide="defender";
      const attackerLeaderId=attacker.party?.leaderId||attacker.rival?.leaderId||
        attacker.members.find(member=>member?.isLeader===true||member?.isDemonLord===true)?.id||null;
      const defenderLeaderId=targetKind==="player_dungeon"?"player":
        defenderActor?.party?.leaderId||defenderActor?.rival?.leaderId||
        (defenderMembers.find(member=>String(member?.id)==="player")?.id)||
        defenderMembers.find(member=>member?.isLeader===true||member?.isDemonLord===true)?.id||site?.guardianId||null;
      let outcome;
      if(resumingDungeonAssault){
        outcome=clone(operation.pendingBattleOutcome);
      }else{
        if(typeof options.resolveBattle!=="function"){
          operation.autoResolveAttemptDay=day;
          operation.autoResolveError="The tactical autoresolve bridge is not connected.";
          appendHistory(state,{day,type:"battle_waiting",operationId:operation.id,reason:operation.autoResolveError});
          continue;
        }
        operation.autoResolveAttemptDay=day;
      try{
        outcome=await options.resolveBattle({
          operation:clone(operation),targetOperation:targetOperation?clone(targetOperation):null,
          targetExpedition:targetExpedition?clone(targetExpedition):null,
          targetSite:site?clone(site):null,targetKind,
          attackerMembers:attacker.members.map(clone),defenderMembers:defenderMembers.map(clone),
          attackerPartyId:attacker.partyId||null,defenderPartyId:defenderActor?.partyId||null,
          attackerParty:attacker.party||attacker.rival||null,defenderParty:defenderActor?.party||defenderActor?.rival||null,
          attackerDungeonIntel:countryDungeonIntel(site,attacker.party?.countryId||attacker.rival?.countryId||operation.countryId||"",engineState,day)||
            attacker.party?.dungeonIntelligence?.[String(site?.id||"")]||attacker.rival?.dungeonIntelligence?.[String(site?.id||"")]||null,
          attackerLeaderId,defenderLeaderId,battleTile:battleTile?{id:battleTile.id,terrain:battleTile.terrain}:null,
          battleTileId,terrain:battleTile?.terrain||site?.terrain||"plains",ambushSide:ambushSide||null,
          attackerName:operation.operationType==="rival_raid"?(state.rivalDemonLords.find(item=>item.id===operation.rivalId)?.name||"Rival Demon Lord"):(attacker.party?.name||"Adventurer Party"),
          attackerCountryId:operation.countryId||attacker.party?.countryId||null,
          attackerCountryName:registry?.countries?.[String(operation.countryId||attacker.party?.countryId||"")]?.name||null,
          targetExpeditionId:targetExpeditionId?String(targetExpeditionId):null,
          destinationTileId:expedition.currentTileId||expedition.destinationTileId||operation.destinationTileId||null,
          mission:operation.mission,day,
          warId:operation.warId||null,warSide:operation.warSide||null,
          divineWar:!!operationWar?.divine,
          uncappedWarTroops:!!operationWar?.divine,
          ignoreDungeonInvaderRestrictions:!!operationWar?.divine,
          ignoreVassalUnitCaps:!!operationWar?.divine
        });
      }catch(error){
        operation.autoResolveError=String(error?.message||error);
        appendHistory(state,{day,type:"battle_resolve_failed",operationId:operation.id,error:operation.autoResolveError});
        logEvent(state,engineState,day,"battle_resolve_failed","The world battle power roll could not be completed: "+operation.autoResolveError,{operationId:operation.id,expeditionId:operation.expeditionId});
        continue;
      }
      }
      if(!outcome||typeof outcome!=="object"||typeof outcome.success!=="boolean"){
        operation.autoResolveError="The tactical autoresolver returned no valid outcome.";
        appendHistory(state,{day,type:"battle_resolve_failed",operationId:operation.id,error:operation.autoResolveError});
        continue;
      }
      if(!resumingDungeonAssault&&isAutonomousDungeonBattle(operation,targetKind,site,options)){
        const floors=Math.max(1,Math.floor(number(site.floorCount||site.estimatedFloorCount,number(site.ownerDemonLordLevel,1))));
        const durationDays=dungeonAssaultDurationDays(floors);
        operation.status="awaiting_assault_completion";
        operation.pendingBattleOutcome={
          ...clone(outcome),
          success:outcome.success===true,
          battleReport:outcome.battleReport?clone(outcome.battleReport):null
        };
        operation.assaultStartDay=day;
        operation.assaultDurationDays=durationDays;
        operation.assaultCompletionDay=day+durationDays;
        operation.assaultFloorCount=floors;
        operation.autoResolveError=null;
        expedition.status="arrived";
        expedition.missionStatus="assaulting_dungeon";
        expedition.dungeonAssaultCommitted=true;
        expedition.dungeonAssaultStartDay=day;
        expedition.dungeonAssaultCompletionDay=operation.assaultCompletionDay;
        const committedParty=operation.partyId?registry?.parties?.[String(operation.partyId)]:null;
        if(committedParty){
          committedParty.worldRaidStatus="assaulting_dungeon";
          committedParty.dungeonAssaultCommitted=true;
          committedParty.dungeonAssaultCompletionDay=operation.assaultCompletionDay;
        }
        appendHistory(state,{day,type:"dungeon_assault_started",operationId:operation.id,targetSiteId:String(site.id),
          durationDays,completionDay:operation.assaultCompletionDay,floorCount:floors,battleOutcomeSaved:true});
        continue;
      }
      if(resumingDungeonAssault){
        operation.assaultCompletedDay=day;
        delete operation.pendingBattleOutcome;
        delete operation.waitingForDungeonAssaultOperationId;
        expedition.dungeonAssaultCommitted=false;
        delete expedition.dungeonAssaultStartDay;
        delete expedition.dungeonAssaultCompletionDay;
        const committedParty=operation.partyId?registry?.parties?.[String(operation.partyId)]:null;
        if(committedParty){
          committedParty.dungeonAssaultCommitted=false;
          delete committedParty.dungeonAssaultCompletionDay;
        }
        appendHistory(state,{day,type:"dungeon_assault_completed",operationId:operation.id,targetSiteId:String(site?.id||operation.targetSiteId||""),
          durationDays:operation.assaultDurationDays,battleOutcomeReused:true});
      }
      // Every world autoresolve participant is unavailable for recovery for this entire in-game day.
      const battleRosters=[
        ...list(attacker?.members),...list(defenderMembers),
        ...list(outcome.attackerRoster),...list(outcome.defenderRoster)
      ];
      markBattleRosterDay(engineState,state,battleRosters,day);
      if(targetKind==="player_dungeon"){
        for(const member of [engineState?.player,...list(engineState?.units),...list(engineState?.vassals)])
          if(member)member.lastWorldBattleDay=day;
      }
      if(outcome.battleReport)operation.battleReport=clone(outcome.battleReport);
      if(outcome.attackerRoster&&operation.operationType==="rival_raid"){
        const attackerRival=state.rivalDemonLords.find(item=>String(item.id)===String(operation.rivalId));
        if(attackerRival){
          const updated=new Map(list(outcome.attackerRoster).map(member=>[String(member.id),member]));
          attackerRival.members=list(attackerRival.members).map(member=>updated.get(String(member.id))||member);
          if(attackerRival.members.length&&attackerRival.members.every(member=>member.status!=="active"||number(member.hp,0)<=0))attackerRival.status="inactive";
          if(typeof options.onRivalRaidRosterUpdated==="function")options.onRivalRaidRosterUpdated(String(attackerRival.id),outcome.attackerRoster,"attacker");
        }
      }
       if(outcome.defenderRoster&&defenderActor?.rival){
         const updated=new Map(list(outcome.defenderRoster).map(member=>[String(member.id),member]));
         const rosterOwner=defenderActor.rival._parentRival||defenderActor.rival;
         rosterOwner.members=list(rosterOwner.members).map(member=>updated.get(String(member.id))||member);
         defenderActor.rival.members=rosterOwner.members;
         rosterOwner.vassals=list(rosterOwner.vassals);
         rosterOwner.armies=rosterOwner.armies&&typeof rosterOwner.armies==="object"?rosterOwner.armies:{stacks:[]};
         rosterOwner.armies.stacks=list(rosterOwner.armies.stacks);
         for(const member of list(outcome.defenderRoster)){
           const isVassal=member?._raidMemberType==="vassal"||member?.isVassal===true||member?.vassal===true;
           const memberId=String(isVassal?(member?.vassalId||member?.id||""):(member?.id||""));
           if(!memberId)continue;
           const target=isVassal
             ?rosterOwner.vassals.find(item=>String(item.id)===memberId)
             :rosterOwner.armies.stacks.find(item=>String(item.id)===memberId);
           if(!target)continue;
           for(const [key,value] of Object.entries(member)){
             if(key==="_raidMemberType"||key==="ownerDemonLordId")continue;
             target[key]=clone(value);
           }
         }
         const lordSnapshot=list(outcome.defenderRoster).find(member=>
           member?.isDemonLord===true||String(member?.id||"")===String(rosterOwner.id));
         if(lordSnapshot){
           rosterOwner.hp=Math.max(0,number(lordSnapshot.hp,rosterOwner.hp));
           rosterOwner.maxHp=Math.max(1,number(lordSnapshot.maxHp,rosterOwner.maxHp||rosterOwner.hp));
           if(rosterOwner.hp<=0)rosterOwner.status="dead";
         }

         if(rosterOwner.members.length&&rosterOwner.members.every(member=>member.status!=="active"||number(member.hp,0)<=0))rosterOwner.status="inactive";
         if(typeof options.onRivalRaidRosterUpdated==="function")options.onRivalRaidRosterUpdated(String(rosterOwner.id),outcome.defenderRoster,"defender");
       }
      if(outcome.defenderRoster&&defenderActor?.party){
        const updated=new Map(list(outcome.defenderRoster).map(member=>[String(member.id),member]));
        for(const id of defenderActor.party.memberIds||[]){
          const member=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
          const result=updated.get(String(id));
          if(member&&result){
            for(const key of ["status","hp","maxHp","count","unitMaxHp","level","rank","overallRank","morality","records","injuries","injuryCount","permanentlyInjured","wounds","bodyParts","equipment"]){
              if(result[key]!==undefined)member[key]=clone(result[key]);
            }
            const storyKey=String(result.storyCharacterKey||"");
            const registeredStoryEscape=result.status==="escaped"&&!!storyKey&&
              String(registry?.storyCharacters?.[storyKey]||"")===String(id);
            if(registeredStoryEscape)member.status="active";
            member.availableForAdventure=(member.status==="active"||registeredStoryEscape)&&number(member.hp,1)>0;
          }
        }
      }
      const encounterId=operation.encounterId||targetExpedition?.encounterId||null;
      if(encounterId&&typeof options.completeEncounter==="function"){
        const statuses={};
        const missionStatuses={};
        statuses[operation.expeditionId]="arrived";missionStatuses[operation.expeditionId]="resolved";
        if(targetExpeditionId){
          if(targetKind==="player_party"&&!outcome.success){
            statuses[targetExpeditionId]="in_transit";missionStatuses[targetExpeditionId]="travelling";
          }else{
            statuses[targetExpeditionId]="arrived";missionStatuses[targetExpeditionId]="resolved";
          }
        }
        try{
          options.completeEncounter(encounterId,{
            day,outcome:"autoresolved",
            statusByExpedition:statuses,missionStatusByExpedition:missionStatuses,
            positionByExpedition:{
              [operation.expeditionId]:expedition.currentTileId||expedition.destinationTileId,
              ...(targetExpeditionId?{[targetExpeditionId]:targetExpedition?.currentTileId||encounter?.tileId||expedition.currentTileId}: {})
            }
          });
        }catch(error){
          operation.autoResolveError="Battle finished, but the expedition encounter could not be closed: "+String(error?.message||error);
          appendHistory(state,{day,type:"encounter_close_failed",operationId:operation.id,error:operation.autoResolveError});
        }
      }
      let settledBattleOutcome=outcome;
      if(operation.mission==="high_value_elimination"){
        const targetId=String(operation.targetId||"");
        const defenderTargetDied=list(outcome.defenderDeaths).map(String).includes(targetId)||
          list(outcome.defenderRoster).some(member=>String(member?.id||"")===targetId&&
            (["dead","defeated"].includes(String(member.status||"").toLowerCase())||number(member.hp,1)<=0));
        const canonicalTarget=resolveCountryTargetRecord(world,engineState,state,operation.targetType,operation.targetId,day,
          {...options,hostCountryId:String(operation.countryId||"")},true);
        const eliminated=defenderTargetDied&&settleMarkedTargetDeath(world,engineState,state,
          registry?.countries?.[String(operation.countryId)]||null,operation,canonicalTarget,day,options);
        settledBattleOutcome={
          ...outcome,success:!!eliminated,targetEliminated:!!eliminated,
          outcome:eliminated?"high_value_target_eliminated":"high_value_target_survived",
          battleReport:{...(outcome.battleReport||{}),mission:"high_value_elimination",
            targetId,targetEliminated:!!eliminated,contractSuccess:!!eliminated}
        };
      }
      const attackerOutcome={
        ...settledBattleOutcome,day,combatRecordsApplied:settledBattleOutcome.combatRecordsApplied===true,
        battleReport:settledBattleOutcome.battleReport||null,
        positionTileId:expedition.currentTileId||expedition.destinationTileId||operation.destinationTileId,
        onDemonLordSurrenderOffer:options.onDemonLordSurrenderOffer,
        onDemonLordSurrenderResolved:options.onDemonLordSurrenderResolved
      };
      resolveOperation(world,engineState,operation.id,attackerOutcome);
      if(targetOperation){
        const battleWinner=outcome.battleReport?.winner||(outcome.success?"attacker":"defender");
      const defenderOutcome={
          success:battleWinner==="defender",day,
          outcome:battleWinner==="draw"?"draw":battleWinner==="defender"?"defender_victory":"defender_defeated",
          combatRecordsApplied:false,
          battleReport:outcome.battleReport?{
            ...clone(outcome.battleReport),side:"defender",
            winner:outcome.battleReport.winner==="attacker"?"defender":
              outcome.battleReport.winner==="defender"?"attacker":outcome.battleReport.winner,
            attackerDeaths:outcome.battleReport.defenderDeaths,
            defenderDeaths:outcome.battleReport.attackerDeaths,
            attackerDeathIds:clone(outcome.battleReport.defenderDeathIds||[]),
            defenderDeathIds:clone(outcome.battleReport.attackerDeathIds||[]),
            attackerLordKilled:outcome.battleReport.defenderLordKilled===true,
            defenderLordKilled:outcome.battleReport.attackerLordKilled===true,
            coreDestroyed:outcome.battleReport.coreDestroyed===true,
            lastCoreDestroyed:outcome.battleReport.lastCoreDestroyed===true
          }:null,
          warMetricsApplied:true,
          positionTileId:targetExpedition?.currentTileId||targetExpedition?.destinationTileId
        };
        resolveOperation(world,engineState,targetOperation.id,defenderOutcome);
      }
      appendHistory(state,{
        day,type:"battle_autoresolved",operationId:operation.id,
        targetOperationId:targetOperation?.id||null,targetExpeditionId:targetExpeditionId||null,
        success:!!outcome.success,battleReport:outcome.battleReport||null
      });
      completed.push({operationId:operation.id,targetOperationId:targetOperation?.id||null,success:!!outcome.success});
    }
    return completed;
  }
  const RIVAL_DEMON_LORD_PARTY_LIMIT=3;
  function rivalPartySlotId(rivalId,slot){
    return String(rivalId)+"::raid-party-"+String(slot);
  }
  function isDeployedRivalExpedition(expedition,rivalId){
    return !!expedition&&String(expedition.kind||"")==="rival_demon_lord"&&
      String(expedition.demonLordId||expedition.partyId||"")===String(rivalId)&&
      ["in_transit","encounter","arrived"].includes(String(expedition.status||""))&&
      String(expedition.missionStatus||"")!=="returned";
  }
  function rivalExpeditions(world,rivalId){
    return Object.values(world?.expeditions?.parties||{}).filter(expedition=>isDeployedRivalExpedition(expedition,rivalId));
  }
  function latestRivalSlotExpedition(world,rivalId,slot){
    const slotId=rivalPartySlotId(rivalId,slot);
    return rivalExpeditions(world,rivalId).filter(expedition=>
      String(expedition.partyId||"")===slotId||
      (slot===1&&String(expedition.partyId||"")===String(rivalId))
    ).sort((a,b)=>number(b.createdDay)-number(a.createdDay)||String(b.id).localeCompare(String(a.id)))[0]||null;
  }
  function assignRivalDemonLordPartyMembers(world,rival,partyLimit=RIVAL_DEMON_LORD_PARTY_LIMIT){
    const all=list(rival.members||rival.army),byId=new Map(all.map(member=>[String(member?.id||""),member]));
    const assignmentField=partyLimit>RIVAL_DEMON_LORD_PARTY_LIMIT?"warPartyMemberIds":"raidPartyMemberIds";
    const prior=rival[assignmentField]&&typeof rival[assignmentField]==="object"
      ?rival[assignmentField]:{};
    const rawGroups=Object.fromEntries(Array.from({length:partyLimit},(_,index)=>[String(index+1),list(prior[String(index+1)]).map(String)]));
    const anyAssigned=Object.values(rawGroups).some(ids=>ids.length);
    if(!anyAssigned){
      const legacy=partyLimit===RIVAL_DEMON_LORD_PARTY_LIMIT
        ?(world?.expeditions?.parties?.[String(rival.currentExpeditionId||"")]||
          (world?.expeditions?.parties?Object.values(world.expeditions.parties).find(expedition=>
            isDeployedRivalExpedition(expedition,rival.id)&&String(expedition.partyId||"")===String(rival.id)
          ):null))
        :null;
      if(legacy){
        const legacyIds=Array.isArray(legacy.memberIds)?legacy.memberIds:
          (Array.isArray(legacy.membersSnapshot)?legacy.membersSnapshot.map(member=>member.id).filter(Boolean):[]);
        rawGroups["1"]=[...new Set(legacyIds.map(String))];
      }
    }
    const groups=Object.fromEntries(Array.from({length:partyLimit},(_,index)=>[String(index+1),[]])),assignedVassals=new Set();
    let assignedLord=false;
    const availableVassal=member=>member&&member._raidMemberType==="vassal"&&
      !["dead","defeated","captured","inactive","released","absorbed","imprisoned"].includes(String(member.status||"active"))&&
      number(member.hp,1)>0;
    const availableLord=member=>member&&
      (member.isDemonLord||member._raidMemberType==="demon_lord")&&
      !["dead","defeated","captured","inactive","absorbed"].includes(String(member.status||"active"))&&
      number(member.hp,1)>0;
    // Preserve persisted Vassal-to-slot assignments, but strip duplicate Vassals,
    // proxy units, unattached units, and any invalid old assignment entries.
    for(let slot=1;slot<=partyLimit;slot++){
      const key=String(slot);
      for(const id of rawGroups[key]){
        const member=byId.get(id);
        if(availableVassal(member)){
          if(assignedVassals.has(id))continue;
          assignedVassals.add(id);groups[key].push(id);
        }else if(slot===1&&!assignedLord&&availableLord(member)){
          assignedLord=true;groups[key].push(id);
        }
      }
    }
    const eligibleVassals=all.filter(availableVassal).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    for(const vassal of eligibleVassals){
      const id=String(vassal.id);
      if(assignedVassals.has(id))continue;
      const counts=Array.from({length:partyLimit},(_,index)=>index+1).map(slot=>({
        slot,count:groups[String(slot)].filter(memberId=>
          byId.get(memberId)?._raidMemberType==="vassal"
        ).length
      })).sort((a,b)=>a.count-b.count||a.slot-b.slot);
      const slot=String(counts[0].slot);
      groups[slot].push(id);assignedVassals.add(id);
    }
    // Attached stacks are projected from their Vassal association only. A stack
    // is never carried over from a stale party assignment or sent without its owner.
    const assignedStacks=new Set();
    for(let slot=1;slot<=partyLimit;slot++){
      const key=String(slot);
      for(const vassalId of groups[key].slice()){
        const stack=all.find(member=>member&&member._raidMemberType==="unit"&&
          String(member.attachedVassalId||"")===vassalId&&
          !["dead","defeated","captured","inactive","released","absorbed"].includes(String(member.status||"active"))&&
          number(member.hp,1)>0&&number(member.count,1)>0
        );
        if(stack&&!assignedStacks.has(String(stack.id))){
          groups[key].push(String(stack.id));assignedStacks.add(String(stack.id));
        }
      }
    }
    const lord=all.find(availableLord);
    if(lord&&!assignedLord)groups["1"].unshift(String(lord.id));
    rival[assignmentField]=groups;
    return groups;
  }
  function rivalPartyMembers(rival,slot,assignments){
    const ids=new Set(list(assignments[String(slot)]).map(String));
    const available=list(rival.members||rival.army).filter(member=>
      ids.has(String(member?.id||""))&&member&&
      !["dead","defeated","captured","inactive","released","absorbed","imprisoned"].includes(String(member.status||"active"))&&
      number(member.hp,1)>0&&number(member.count,1)>0
    );
    const includedVassals=new Set(available
      .filter(member=>member._raidMemberType==="vassal")
      .map(member=>String(member.id)));
    return available.filter(member=>{
      if(member._raidMemberType==="unit"){
        const owner=String(member.attachedVassalId||"");
        return !!owner&&includedVassals.has(owner);
      }
      return member._raidMemberType==="vassal"||
        member._raidMemberType==="demon_lord"||member.isDemonLord===true;
    });
  }
  function processRivalDemonLords(world,tiles,engineState,state,day,options){
    const registry=registryOf(engineState);
    const dueRivalIds=Array.isArray(options?.rivalDemonLordIds)
      ?new Set(options.rivalDemonLordIds.map(String)):null;
    for(const rival of state.rivalDemonLords){
      if(dueRivalIds&&!dueRivalIds.has(String(rival?.id||"")))continue;
      if(!rival||["dead","inactive","vassalized","surrendered"].includes(String(rival.status||"active").toLowerCase()))continue;
      rival.nextDecisionDay=Math.max(0,Math.floor(number(rival.nextDecisionDay,day+1+(hash(rival.id)%5))));
      if(warManagement?.activeWarsForLord(world,rival.id,day*3).length){
        rival.nextDecisionDay=Math.max(number(rival.nextDecisionDay,day+1),day+1);
        continue;
      }
      if(day<rival.nextDecisionDay||!rival.tileId||!list(rival.members||rival.army).length)continue;
      // A legacy single-party expedition is kept intact while it is travelling,
      // engaged, awaiting a battle, or cooling down. Once its slot is reusable,
      // archive that legacy record and partition the full roster into three groups.
      const legacyExpedition=Object.values(world?.expeditions?.parties||{}).find(expedition=>
        String(expedition.kind||"")==="rival_demon_lord"&&
        String(expedition.demonLordId||expedition.partyId||"")===String(rival.id)&&
        String(expedition.partyId||"")===String(rival.id)&&
        (expedition.raidPartySlot===undefined||expedition.raidPartySlot===null)&&
        String(expedition.status||"")==="arrived"
      );
      const legacyOperation=legacyExpedition&&Object.values(state.pendingOperations||{}).find(operation=>
        operation&&String(operation.expeditionId)===String(legacyExpedition.id)&&
        !["resolved","completed","cancelled"].includes(String(operation.status||""))
      );
      if(legacyExpedition&&!legacyOperation&&day>number(legacyExpedition.orderLockUntilDay,0)){
        legacyExpedition.status="archived";
        legacyExpedition.missionStatus="superseded";
        legacyExpedition.archivedDay=day;
        if(String(rival.currentExpeditionId||"")===String(legacyExpedition.id))rival.currentExpeditionId=null;
        rival.raidPartyMemberIds={};
      }
      const assignments=assignRivalDemonLordPartyMembers(world,rival);
      const active=rivalExpeditions(world,rival.id);
      const reservedTargets=new Set(active.filter(expedition=>
        expedition.targetSiteId||expedition.destinationTileId
      ).map(expedition=>String(expedition.targetSiteId||expedition.destinationTileId)));
      const dispatch=options.dispatchNPC||(root.FantasyWorldExpeditions?.dispatchNpcExpedition);
      if(typeof dispatch!=="function")continue;
      let dispatched=0,earliestRetry=day+8;
      for(let slot=1;slot<=RIVAL_DEMON_LORD_PARTY_LIMIT;slot++){
        const partyId=rivalPartySlotId(rival.id,slot);
        let previous=latestRivalSlotExpedition(world,rival.id,slot);
        if(previous&&["in_transit","encounter"].includes(String(previous.status||""))){
          earliestRetry=Math.min(earliestRetry,day+1);continue;
        }
        const pending=previous&&Object.values(state.pendingOperations||{}).find(operation=>
          operation&&String(operation.expeditionId)===String(previous.id)&&
          !["resolved","completed","cancelled"].includes(String(operation.status||""))
        );
        if(pending){earliestRetry=Math.min(earliestRetry,day+1);continue;}
        if(previous&&day<=number(previous.orderLockUntilDay,0)){
          earliestRetry=Math.min(earliestRetry,number(previous.orderLockUntilDay,day)+1);continue;
        }
        const members=rivalPartyMembers(rival,slot,assignments);
        if(!members.length)continue;
        const excludedTargets=new Set([...reservedTargets]);
        if(previous){
          const ownTarget=String(previous.targetSiteId||previous.destinationTileId||"");
          excludedTargets.delete(ownTarget);
        }
        const knownDungeonIds=new Set(list(rival.knownDungeonIds).map(String));
        const objective=rival.dungeonMasterObjective;
        const objectiveTargetLordId=objective&&objective.source==="dungeon_master"&&
          objective.mission==="divine_war"&&day>=number(objective.startDay,1)&&day<=number(objective.endDay,0)
          ?String(objective.targetDemonLordId||objective.targetId||""):"";
        const targets=knownDungeonIds.size?state.dungeonSites.filter(site=>
          String(site.ownerDemonLordId||"")!==String(rival.id)&&site.tileId&&
          knownDungeonIds.has(String(site.id))&&
          (!objectiveTargetLordId||String(site.ownerDemonLordId||"")===objectiveTargetLordId)&&
          !excludedTargets.has(String(site.id))&&!excludedTargets.has(String(site.tileId))
        ).sort((a,b)=>number(b.lootPotential)-number(a.lootPotential)):[];
        const target=targets[0];
        if(!target)continue;
        let expedition;
        const dispatchPartyId=previous&&String(previous.partyId||"")===String(rival.id)?String(rival.id):partyId;
        const origin=String(previous?.currentTileId||rival.tileId);
        try{
          expedition=dispatch({
            kind:"rival_demon_lord",partyId:dispatchPartyId,demonLordId:String(rival.id),raidPartySlot:slot,
            countryId:rival.countryId||null,faction:rival.faction||"chaos",
            name:(rival.name||"Rival Demon Lord")+" — Party "+slot,
            originTileId:origin,destinationTileId:String(target.tileId),members,
            day,mission:"rival_attack",
            hostileToCountryIds:target.ownerCountryId?[String(target.ownerCountryId)]:[]
          });
        }catch(error){
          appendHistory(state,{day,type:"rival_dispatch_failed",rivalId:rival.id,partyId,raidPartySlot:slot,error:String(error?.message||error)});
          earliestRetry=Math.min(earliestRetry,day+1);continue;
        }
        if(expedition?.id){
          const opId=nextId(state,"world-operation");
          state.pendingOperations[opId]={
            id:opId,operationType:"rival_raid",rivalId:rival.id,partyId:dispatchPartyId,
            raidPartySlot:slot,expeditionId:expedition.id,mission:"rival_attack",
            targetSiteId:target.id,dispatchDay:day,status:"in_transit"
          };
          state.dailyDispatchCount++;
          rival.currentExpeditionId=expedition.id;
          rival.nextDecisionDay=day+8;
          reservedTargets.add(String(target.id));reservedTargets.add(String(target.tileId));
          dispatched++;
        }
      }
      if(!dispatched)rival.nextDecisionDay=Math.max(day+1,earliestRetry);
    }
  }
  function processPartyDecisions(world,tiles,engineState,state,day,options){
    const registry=registryOf(engineState);
    if(!registry?.initialized)return;
    const dueIds=takeDuePartyIds(state,day,registry);
    for(const partyId of dueIds){
      const party=registry.parties?.[partyId];
      if(!party)continue;
      const country=registry.countries?.[String(party.countryId)];
      if(!country)continue;
      ensureCountry(country,day);ensureParty(party,day);
      const truceUntil=activePrisonerTruceUntil(engineState,country.id,day);if(truceUntil){party.nextWorldDecisionDay=Math.max(number(party.nextWorldDecisionDay,day),truceUntil);schedulePartyDecision(state,party,party.nextWorldDecisionDay);continue;}
      if(!partyAvailable(registry,party)){
        if(!party.worldRaidExpeditionId){
          party.nextWorldDecisionDay=day+3;
          schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        }
        continue;
      }
      const request=requestForCountry(state,country.id,party.id,day);
      if(request&&(party.nextWorldDecisionDay<=day||request.urgent)){
        const handled=processPartyRequests(world,tiles,engineState,state,country,party,day,options);
        if(handled)continue;
        if(request.urgent){
          party.nextWorldDecisionDay=day+3+(hash(party.id+"|urgent-refusal|"+day)%3);
          schedulePartyDecision(state,party,party.nextWorldDecisionDay);
          continue;
        }
      }
      if(day<party.nextWorldDecisionDay){
        schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        continue;
      }
      party.nextWorldDecisionDay=day+3+(hash(party.id+"|party-decision|"+day)%5);
      schedulePartyDecision(state,party,party.nextWorldDecisionDay);
      const choice=chooseMission(world,tiles,engineState,state,country,party,options,day);
      if(!choice)continue;
      dispatchParty(world,engineState,state,country,party,{
        mission:choice.mission,targetSite:choice.site,targetCountryId:choice.site.ownerCountryId,
        targetDemonLordId:choice.site.ownerDemonLordId,targetExpeditionId:choice.targetExpeditionId,forced:false,rewardZenny:0
      },day,options);
    }
  }
  function registerParty(world,party,day=1){
    const state=ensure(world,day);
    if(!party?.id)throw new Error("A persistent adventurer party with an ID is required.");
    ensureParty(party,day);
    schedulePartyDecision(state,party,Math.max(day,number(party.nextWorldDecisionDay,day)));
    return clone(party);
  }
  function makeRivalDemonLordSchedulerRecord(actor,existing=null){
    const surrendered=["vassalized","surrendered"].includes(String(actor?.status||existing?.status||"").toLowerCase());
    if(!actor||!actor.id||(!actor.tileId&&!surrendered))throw new Error("A rival Demon Lord needs an ID and a real world territory.");
    return {
      id:String(actor.id),name:String(actor.name||"Rival Demon Lord"),countryId:actor.countryId||null,
      faction:String(actor.faction||"chaos").toLowerCase(),tileId:surrendered?"":String(actor.tileId||""),
      cohortId:actor.cohortId||existing?.cohortId||null,subCohortId:actor.subCohortId||existing?.subCohortId||null,
      territoryIds:surrendered?[]:[...new Set((list(actor.territoryIds).length?actor.territoryIds:[actor.tileId]).map(String))],
      territoryCount:surrendered?0:Math.max(1,number(actor.territoryCount,list(actor.territoryIds).length||1)),
      level:Math.max(1,Math.floor(number(actor.level,1))),rank:String(actor.rank||"E"),
      divineWarCooldownUntilTurn:Math.max(Number(existing?.divineWarCooldownUntilTurn)||0,Number(actor.divineWarCooldownUntilTurn)||0),
      divineWarAPLockStartTurn:Math.max(Number(existing?.divineWarAPLockStartTurn)||0,Number(actor.divineWarAPLockStartTurn)||0),
      divineWarAPLockUntilTurn:Math.max(Number(existing?.divineWarAPLockUntilTurn)||0,Number(actor.divineWarAPLockUntilTurn)||0),
      nationalLeadership:clone(actor.nationalLeadership||existing?.nationalLeadership||{}),
      playstyle:clone(actor.playstyle||existing?.playstyle||{}),
      hp:Math.max(0,number(actor.hp,number(existing?.hp,actor.maxHp||1))),
      maxHp:Math.max(1,number(actor.maxHp,number(existing?.maxHp,actor.hp||1))),
      members:surrendered?[]:list(actor.members||actor.army).map(member=>clone(member)),
      // Keep authoritative canonical records as well as snapshots: direct-kill
      // conquest needs actual eligible Vassals and full surviving troop state.
      vassals:surrendered?[]:clone(Array.isArray(actor.vassals)?actor.vassals:
        (existing?.vassals||list(actor.members).filter(member=>member?._raidMemberType==="vassal"))),
      armies:{...(surrendered?{}:clone(actor.armies||existing?.armies||{})),
        stacks:surrendered?[]:clone(Array.isArray(actor.armies?.stacks)?actor.armies.stacks:
          (existing?.armies?.stacks||list(actor.members).filter(member=>member?._raidMemberType==="unit")))},
      territoryGroups:surrendered?[]:clone(actor.territoryGroups||existing?.territoryGroups||[{id:"main",territoryIds:list(actor.territoryIds).map(String),vassalIds:[],unsupervisedSinceDay:null}]),
      ap:{...(existing?.ap||{}),...(actor.ap||{}),surrenderBonus:Math.max(Number(existing?.ap?.surrenderBonus)||0,Number(actor.ap?.surrenderBonus)||0)},
      surrenderAPBonus:Math.max(Number(existing?.surrenderAPBonus)||0,Number(actor.surrenderAPBonus)||Number(actor.ap?.surrenderBonus)||0),
      knownDungeonIds:list(actor.knownDungeonIds).map(String),status:surrendered?"vassalized":(actor.status||existing?.status||"active"),
      nextDecisionDay:Math.max(1,Math.floor(number(actor.nextDecisionDay,number(existing?.nextDecisionDay,2)))),
      currentExpeditionId:actor.currentExpeditionId||existing?.currentExpeditionId||null,
      raidPartyMemberIds:clone(actor.raidPartyMemberIds||existing?.raidPartyMemberIds||{}),
      warPartyMemberIds:clone(actor.warPartyMemberIds||existing?.warPartyMemberIds||{}),
      lastDivineWarDeclarationTurn:Math.max(Number(existing?.lastDivineWarDeclarationTurn)||0,Number(actor.lastDivineWarDeclarationTurn)||0)
    };
  }
  function registerRivalDemonLords(world,actors){
    const state=ensure(world,1),byId=new Map(state.rivalDemonLords.map(item=>[String(item?.id||""),item]));
    let registered=0;
    for(const actor of list(actors)){
      if(!actor?.id||(!actor?.tileId&&! ["vassalized","surrendered"].includes(String(actor?.status||"").toLowerCase())))continue;
      const id=String(actor.id),existing=byId.get(id),record=makeRivalDemonLordSchedulerRecord(actor,existing);
      if(existing)Object.assign(existing,record);
      else {state.rivalDemonLords.push(record);byId.set(id,record);}
      registered++;
    }
    return registered;
  }
  function registerRivalDemonLord(world,actor){
    if(!actor||!actor.id||(!actor.tileId&&! ["vassalized","surrendered"].includes(String(actor.status||"").toLowerCase())))throw new Error("A rival Demon Lord needs an ID and a real world territory.");
    registerRivalDemonLords(world,[actor]);
    const found=ensure(world,1).rivalDemonLords.find(item=>String(item.id)===String(actor.id));
    return clone(found||null);
  }
  function recordEvent(world,engineState,event={}){
    const day=Math.max(1,Math.floor(number(event.day,engineState?.meta?.day||1)));
    const state=ensure(world,day),countryId=String(event.countryId||"");
    const kind=String(event.type||event.kind||"").toLowerCase();
    const current=countryId?countryThreatState(state,countryId):null;
    let delta=0,reason=kind;
    if(["settlement_raided","city_raided","city_destroyed","settlement_destroyed"].includes(kind))delta=90;
    else if(["city_attacked","city_under_attack","settlement_attacked"].includes(kind))delta=70;
    else if(kind==="town_raided")delta=90;
    else if(["beloved_party_lost","party_wiped","renowned_party_killed","famous_adventurer_killed"].includes(kind)){
      const fame=number(event.fame,event.partyFame||0),rank=number(RANK_SCORE[String(event.rank||"F").toUpperCase()]);
      delta=fame>=60||rank>=5?85:45;
    }else if(kind==="vengeance_failed"){
      const site=state.dungeonSites.find(item=>item.id===String(event.siteId||event.targetSiteId||""));
      if(site)site.failedVengeanceRaids=Math.max(0,Math.floor(number(site.failedVengeanceRaids)))+1;
      delta=75;
    }
    if(current&&delta>0){
      current.value=clamp(number(current.value)+delta,0,100);
      current.lastEventDay=day;current.reason=reason;current.vengeanceEligible=current.value>=75;
      const attacker=event.attackerExpeditionId||event.expeditionId?world?.expeditions?.parties?.[event.attackerExpeditionId||event.expeditionId]:null;
      current.targetDemonLordId=event.demonLordId||event.targetDemonLordId||event.ownerDemonLordId||(attacker?.kind==="player"?"player":attacker?.partyId)||"any";
    }
    const inferredAttacker=event.attackerExpeditionId||event.expeditionId?world?.expeditions?.parties?.[event.attackerExpeditionId||event.expeditionId]:null;
    const inferredDemonLord=event.demonLordId||event.targetDemonLordId||(inferredAttacker?.kind==="player"?"player":inferredAttacker?.partyId)||null;
    const record={id:nextId(state,"world-event"),day,type:kind,countryId:countryId||null,
      tileId:event.tileId?String(event.tileId):null,siteId:event.siteId||event.targetSiteId||null,
      expeditionId:event.attackerExpeditionId||event.expeditionId||null,attackerExpeditionId:event.attackerExpeditionId||event.expeditionId||null,
      attackerCountryId:event.attackerCountryId||event.sourceCountryId||null,
      demonLordId:inferredDemonLord,important:event.important===true,isCapital:event.isCapital===true,
      partyId:event.partyId||null,delta,processed:false};
    state.events.unshift(record);if(state.events.length>100)state.events.length=100;
    if(["beloved_party_lost","party_wiped","renowned_party_killed","famous_adventurer_killed"].includes(kind)&&record.demonLordId){
      for(const party of Object.values(registryOf(engineState)?.parties||{})){
        if(party.countryId!==countryId||party.id===record.partyId)continue;
        party.vendettas=list(party.vendettas);
        if(!party.vendettas.some(item=>String(item?.targetId||item)===String(record.demonLordId))){
          party.vendettas.push({targetId:String(record.demonLordId),reason:"A beloved or famous party was lost",createdDay:day});
        }
      }
    }
    if(engineState)logEvent(state,engineState,day,"threat_event","The world registered "+kind.replace(/_/g," ")+".",{countryId:countryId||null,tileId:record.tileId,delta});
    return clone(record);
  }
  function resolvePendingConquestChoice(world,engineState,choiceId,territoryChoice="absorb",vassalId=null,day){
    const currentDay=Math.max(1,Math.floor(number(day,engineState?.meta?.day||1)));
    const state=ensure(world,currentDay),choice=state.pendingConquestChoices[String(choiceId)];
    if(!choice)throw new Error("This conquest decision is no longer pending.");
    if(!["absorb","divided"].includes(String(territoryChoice)))throw new Error("Choose whether to absorb the defeated Lord's territories or keep them divided.");
    const operation=state.pendingOperations[String(choice.operationId)];
    if(!operation||operation.status!=="awaiting_player_conquest_choice")throw new Error("The battle operation is no longer awaiting a conquest decision.");
    const victor=String(choice.victoriousDemonLordId)==="player"?(engineState?.player||null):
      state.rivalDemonLords.find(item=>String(item.id)===String(choice.victoriousDemonLordId));
    if(!victor||victor.status==="dead")throw new Error("The victorious Demon Lord is no longer available.");
    if(territoryChoice==="divided"){
      if(!warManagement?.canRetainDividedTerritories||
        !warManagement.canRetainDividedTerritories(victor,choice.territoryIds,{vassalId:String(vassalId||""),day:currentDay})){
        throw new Error("Divided retention requires level 5, a staffed main group, and a separate living available Vassal to oversee the conquered group.");
      }
    }
    operation.territoryChoice=String(territoryChoice);
    operation.territoryOverseerVassalId=territoryChoice==="divided"?String(vassalId):null;
    const battleOutcome={
      ...clone(choice.battleOutcome||{}),
      day:currentDay,warMetricsApplied:true,resolveConquestChoice:true,
      territoryChoice:String(territoryChoice),
      territoryOverseerVassalId:territoryChoice==="divided"?String(vassalId):null
    };
    const result=resolveOperation(world,engineState,operation.id,battleOutcome);
    if(result?.status==="resolved"){
      delete state.pendingConquestChoices[String(choiceId)];
      delete operation.pendingConquestChoiceId;
      delete operation.pendingConquestChoice;
    }
    return result;
  }

  function demonLordRecord(state,engineState,lordId) {
    const key = String(lordId || "");
    return key === "player" ? (engineState?.player || null) :
      list(state?.rivalDemonLords).find(lord => String(lord?.id || "") === key) || null;
  }
  function demonLordIsAvailable(lord) {
    const status = String(lord?.status || "active").toLowerCase();
    return !!lord && !!lord.id &&
      !["dead","defeated","captured","absorbed","retired","inactive","vassalized","surrendered"].includes(status) &&
      number(lord.hp, lord.maxHp ?? 1) > 0;
  }
  function surrenderRoster(lord,engineState) {
    if (!lord) return;
    if (String(lord.id) === "player") {
      lord.vassals = list(engineState?.vassals);
      lord.units = list(engineState?.units);
      lord.armies = { ...(lord.armies || {}), stacks: list(engineState?.units) };
    } else {
      lord.vassals = list(lord.vassals);
      lord.armies = { ...(lord.armies || {}), stacks: list(lord.armies?.stacks || lord.units || []) };
    }
  }
  function createDemonLordSurrenderOffer(world,engineState,surrenderingLordId,receivingDemonLordId,options={}) {
    const day = Math.max(1,Math.floor(number(options.day,engineState?.meta?.day||1)));
    const state = ensure(world,day);
    const surrendering = demonLordRecord(state,engineState,surrenderingLordId);
    const receiving = demonLordRecord(state,engineState,receivingDemonLordId);
    if (!demonLordIsAvailable(surrendering) || !demonLordIsAvailable(receiving) ||
        String(surrendering.id) === String(receiving.id)) {
      throw new Error("Both Demon Lords must be alive, independent, and on opposing sides to create a surrender offer.");
    }
    const existing = Object.values(state.pendingDemonLordSurrenders).find(offer =>
      offer && offer.status === "pending" &&
      String(offer.surrenderingDemonLordId) === String(surrendering.id) &&
      String(offer.receivingDemonLordId) === String(receiving.id));
    if (existing) return clone(existing);
    const id = nextId(state,"demon-lord-surrender");
    const offer = {
      id,
      status: "pending",
      source: options.source === "combat" ? "combat" : "diplomacy",
      surrenderingDemonLordId: String(surrendering.id),
      surrenderingDemonLordName: String(surrendering.name || "Demon Lord"),
      receivingDemonLordId: String(receiving.id),
      receivingDemonLordName: String(receiving.name || "Demon Lord"),
      createdDay: day,
      warId: options.warId ? String(options.warId) : null,
      operationId: options.operationId ? String(options.operationId) : null,
      losingSide: options.losingSide === "attacker" || options.losingSide === "defender" ? options.losingSide : null,
      battleOutcome: options.battleOutcome ? clone(options.battleOutcome) : null,
      resolvedDay: null,
      accepted: null
    };
    state.pendingDemonLordSurrenders[id] = offer;
    state.surrenderHistory.unshift({
      id: nextId(state,"surrender-history"),offerId:id,day,type:"offered",
      surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id),source:offer.source
    });
    appendHistory(state,{
      day,type:"demon_lord_surrender_offered",offerId:id,
      surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id),source:offer.source
    });
    logEvent(state,engineState,day,"demon_lord_surrender_offered",
      offer.surrenderingDemonLordName+" has offered to surrender to "+offer.receivingDemonLordName+".",
      {offerId:id,surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id),source:offer.source});
    if (typeof options.onOffer === "function") options.onOffer(clone(offer));
    return clone(offer);
  }
  function rivalAcceptsDemonLordSurrender(receiving,surrendering,options={}) {
    if (!warManagement?.canAcceptDemonLordSurrender ||
        !warManagement.canAcceptDemonLordSurrender(receiving,surrendering,{
          day:options.day,groupId:"surrender-"+String(surrendering?.id||"")
        })) return false;
    const traits = object(receiving?.nationalLeadership?.traits || receiving?.personality?.traits || receiving?.personality);
    const diplomacy = number(traits.diplomacy,50);
    const pragmatism = number(traits.pragmatism,50);
    const caution = number(traits.caution,50);
    const greed = number(traits.greed,50);
    const aggression = number(traits.aggression,50);
    const ambition = number(traits.ambition,50);
    const score = 50 + (diplomacy-50)*0.15 + (pragmatism-50)*0.3 +
      (caution-50)*0.2 + (greed-50)*0.1 - (aggression-50)*0.25 - (ambition-50)*0.1;
    return score >= 50;
  }
  function surrenderUnitsByTerritory(lord,territories) {
    const selected = new Set(territories.map(String));
    const result = Object.fromEntries(territories.map(tile => [String(tile),[]]));
    const roster = [
      ...list(lord?.vassals),
      ...list(lord?.units),
      ...list(lord?.members),
      ...list(lord?.armies?.stacks)
    ];
    const seen = new Set();
    for (const unit of roster) {
      const id = String(unit?.id || "");
      if (!id || id === String(lord?.id) || seen.has(id) ||
          unit?.isDemonLord === true || unit?._raidMemberType === "demon_lord") continue;
      seen.add(id);
      const requested = String(unit.territoryId || unit.stationTerritoryId ||
        unit.assignedTerritoryId || unit.homeTerritoryId || lord?.tileId || territories[0] || "");
      const tile = selected.has(requested) ? requested : String(territories[0] || "");
      if (tile && result[tile]) result[tile].push(unit);
    }
    return result;
  }
  function settleDiplomaticSurrenderExecution(world,engineState,state,offer,surrendering,receiving,day) {
    surrenderRoster(surrendering,engineState);
    surrenderRoster(receiving,engineState);
    const territories = [...new Set(list(surrendering.territoryIds || [surrendering.homeTerritoryId]).map(String).filter(Boolean))];
    if (!territories.length) throw new Error("The surrendering Demon Lord no longer has any holdings to settle.");
    const unitsByTerritory = surrenderUnitsByTerritory(surrendering,territories);
    const wasPlayerVictor = String(receiving.id) === "player";
    const wasPlayerDefeated = String(surrendering.id) === "player";
    const result = warManagement.resolveDemonLordDefeat(world,{
      defeatedLord:surrendering,
      victoriousDemonLord:receiving,
      reason:"direct_kill",
      killerType:"demon_lord_or_vassal",
      victorCountryId:receiving.countryId||receiving.id,
      remainingTerritories:territories,
      unitsByTerritory,
      territoryChoice:"absorb",
      absorb:true,
      registry:registryOf(engineState),
      world,
      day,
      turn:day*3
    });
    if (wasPlayerDefeated) {
      engineState.vassals = [];
      engineState.units = [];
    }
    if (wasPlayerVictor) {
      engineState.vassals = list(receiving.vassals);
      engineState.units = list(receiving.armies?.stacks);
      delete receiving.armies;
    }
    return result;
  }
  function cancelOperationsAfterDemonLordSurrender(world,state,surrenderingLordId,offer,day) {
    const lordId = String(surrenderingLordId || "");
    const affected = [];
    for (const operation of Object.values(state.pendingOperations || {})) {
      if (!operation || String(operation.id) === String(offer.operationId || "")) continue;
      const sameWar = !!offer.warId && String(operation.warId || "") === String(offer.warId);
      const ownedBySurrenderingLord = [
        operation.rivalId, operation.demonLordId, operation.ownerDemonLordId,
        operation.surrenderingDemonLordId
      ].some(value => String(value || "") === lordId);
      if (!sameWar && !ownedBySurrenderingLord) continue;
      if (["resolved","completed","cancelled"].includes(String(operation.status || "").toLowerCase())) continue;
      operation.status = "resolved";
      operation.result = "demon_lord_surrendered";
      operation.resolvedDay = day;
      operation.surrenderedLordId = lordId;
      const expedition = world?.expeditions?.parties?.[String(operation.expeditionId || "")];
      if (expedition) {
        expedition.status = "returned";
        expedition.missionStatus = "surrendered";
        expedition.returnedDay = day;
        expedition.resolvedDay = day;
        expedition.currentTileId = String(expedition.currentTileId || expedition.destinationTileId || expedition.originTileId || "");
      }
      affected.push(String(operation.id));
    }
    if (affected.length) appendHistory(state,{
      day,type:"surrendered_demon_lord_operations_recalled",surrenderingDemonLordId:lordId,
      offerId:String(offer.id),operationIds:affected
    });
    return affected;
  }
  function resolveDemonLordSurrenderOffer(world,engineState,offerId,accept,day,options={}) {
    const currentDay = Math.max(1,Math.floor(number(day,engineState?.meta?.day||1)));
    const state = ensure(world,currentDay);
    const offer = state.pendingDemonLordSurrenders[String(offerId)];
    if (!offer || offer.status !== "pending") throw new Error("This Demon Lord surrender offer is no longer pending.");
    const surrendering = demonLordRecord(state,engineState,offer.surrenderingDemonLordId);
    const receiving = demonLordRecord(state,engineState,offer.receivingDemonLordId);
    if (!demonLordIsAvailable(surrendering) || !demonLordIsAvailable(receiving)) {
      offer.status = "invalidated";
      offer.resolvedDay = currentDay;
      throw new Error("The surrender offer is no longer valid because one of the Demon Lords is no longer alive and independent.");
    }
    if (accept === true) {
      // Player Vassals are canonical in the engine-level array; expose that same
      // roster before eligibility is checked so the staffed-main-group rule is
      // identical for player and rival recipients.
      surrenderRoster(surrendering,engineState);
      surrenderRoster(receiving,engineState);
      if (!warManagement?.resolveDemonLordSurrender ||
          !warManagement.canAcceptDemonLordSurrender(receiving,surrendering,{
            day:currentDay,groupId:"surrender-"+String(surrendering.id)
          })) {
        throw new Error("Accepting surrender requires level 5, an eligible new overseer, and a separate living Vassal remaining in the main group.");
      }
      const wasPlayerVictor = String(receiving.id) === "player";
      const wasPlayerDefeated = String(surrendering.id) === "player";
      const territories = [...new Set(list(surrendering.territoryIds || [surrendering.homeTerritoryId]).map(String).filter(Boolean))];
      const groupId = "surrender-"+String(surrendering.id);
      const settlement = warManagement.resolveDemonLordSurrender(world,{
        surrenderingLord:surrendering,
        receivingDemonLord:receiving,
        offerId:String(offer.id),
        groupId,
        victorCountryId:receiving.countryId||receiving.id,
        registry:registryOf(engineState),
        world,
        day:currentDay,
        dungeonSites:state.dungeonSites
      });
      if (wasPlayerDefeated) {
        engineState.vassals = [];
        engineState.units = [];
        engineState.player.status = "vassalized";
      }
      if (wasPlayerVictor) {
        engineState.vassals = list(receiving.vassals);
        engineState.units = list(receiving.armies?.stacks);
        delete receiving.armies;
      }
      if (offer.operationId) {
        const operation = state.pendingOperations[String(offer.operationId)];
        if (operation) {
          operation.status = "resolved";
          operation.resolvedDay = currentDay;
          operation.success = true;
          operation.result = "demon_lord_surrender_accepted";
          delete operation.pendingDemonLordSurrenderId;
          const expedition = world?.expeditions?.parties?.[String(operation.expeditionId)];
          if (expedition) {
            expedition.status = "arrived";
            expedition.missionStatus = "surrendered";
            expedition.returnedDay = currentDay;
            expedition.resolvedDay = currentDay;
          }
        }
      }
      if (offer.warId && warManagement) {
        const war = warManagement.getWar(world,offer.warId,currentDay*3);
        if (war && war.status === "active") {
          for (const territoryId of territories) {
            if (war.territoryChanges.some(change => String(change.territoryId) === String(territoryId))) continue;
            warManagement.recordTerritoryChange(world,war.id,{
              territoryId,
              fromOwnerId:null,
              toOwnerId:receiving.countryId||receiving.id,
              fromAlignment:"chaos",
              toAlignment:"chaos"
            },currentDay*3);
          }
          war.status = "settled";
          war.settledTurn = currentDay*3;
          war.result = "demon_lord_surrender";
          war.events = list(war.events);
          war.events.push({turn:currentDay*3,type:"demon_lord_surrender_accepted",offerId:String(offer.id)});
        }
      }
      cancelOperationsAfterDemonLordSurrender(world,state,surrendering.id,offer,currentDay);
      offer.status = "accepted";
      offer.accepted = true;
      offer.resolvedDay = currentDay;
      offer.settlement = {
        surrenderedDemonLordId:settlement.surrenderedLordId,
        receivingDemonLordId:settlement.victorId,
        territories:settlement.transferredTerritories,
        vassalId:settlement.vassal.id,
        groupId:settlement.group.id,
        maximumAPBonus:settlement.maximumAPBonus
      };
      state.surrenderHistory.unshift({
        id:nextId(state,"surrender-history"),offerId:String(offer.id),day:currentDay,type:"accepted",
        surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id),
        vassalId:settlement.vassal.id,groupId:settlement.group.id,maximumAPBonus:100
      });
      appendHistory(state,{day:currentDay,type:"demon_lord_surrender_accepted",offerId:String(offer.id),
        surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id),
        vassalId:settlement.vassal.id,groupId:settlement.group.id,territories:settlement.transferredTerritories});
      logEvent(state,engineState,currentDay,"demon_lord_surrender_accepted",
        surrendering.name+" surrendered and became an A-rank "+settlement.vassal.race+" Vassal of "+receiving.name+".",
        {offerId:String(offer.id),surrenderingDemonLordId:String(surrendering.id),
         receivingDemonLordId:String(receiving.id),vassalId:settlement.vassal.id,groupId:settlement.group.id,
         territories:settlement.transferredTerritories,maximumAPBonus:100});
      if (typeof options.onResolved === "function") options.onResolved(clone(offer));
      return {accepted:true,offer:clone(offer),settlement};
    }

    const operation = offer.operationId ? state.pendingOperations[String(offer.operationId)] : null;
    if (operation && offer.battleOutcome) {
      const battleOutcome = clone(offer.battleOutcome);
      battleOutcome.day = currentDay;
      battleOutcome.warMetricsApplied = true;
      battleOutcome.surrenderResolvedOfferId = String(offer.id);
      if (offer.losingSide === "attacker") battleOutcome.attackerLordKilled = true;
      else battleOutcome.defenderLordKilled = true;
      operation.status = "awaiting_tactical_resolution";
      operation.surrenderResolvedOfferId = String(offer.id);
      delete operation.pendingDemonLordSurrenderId;
      offer.status = "declined";
      offer.accepted = false;
      offer.resolvedDay = currentDay;
      const result = resolveOperation(world,engineState,operation.id,battleOutcome);
      state.surrenderHistory.unshift({
        id:nextId(state,"surrender-history"),offerId:String(offer.id),day:currentDay,type:"declined",
        surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)
      });
      appendHistory(state,{day:currentDay,type:"demon_lord_surrender_declined",offerId:String(offer.id),
        surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)});
      logEvent(state,engineState,currentDay,"demon_lord_surrender_declined",
        receiving.name+" declined "+surrendering.name+"'s surrender and ordered his execution.",
        {offerId:String(offer.id),surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)});
      if (typeof options.onResolved === "function") options.onResolved(clone(offer));
      return {accepted:false,offer:clone(offer),result};
    }

    const execution = settleDiplomaticSurrenderExecution(world,engineState,state,offer,surrendering,receiving,currentDay);
    offer.status = "declined";
    offer.accepted = false;
    offer.resolvedDay = currentDay;
    offer.execution = { defeatedLordId:String(execution.defeatedLordId),victorId:String(execution.victorId) };
    state.surrenderHistory.unshift({
      id:nextId(state,"surrender-history"),offerId:String(offer.id),day:currentDay,type:"declined",
      surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)
    });
    appendHistory(state,{day:currentDay,type:"demon_lord_surrender_declined",offerId:String(offer.id),
      surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)});
    logEvent(state,engineState,currentDay,"demon_lord_surrender_declined",
      receiving.name+" declined "+surrendering.name+"'s surrender and executed him.",
      {offerId:String(offer.id),surrenderingDemonLordId:String(surrendering.id),receivingDemonLordId:String(receiving.id)});
    if (typeof options.onResolved === "function") options.onResolved(clone(offer));
    return {accepted:false,offer:clone(offer),execution};
  }
  function equipmentLootItem(item){
    if(!item||typeof item!=="object")return false;
    const id=String(item.catalogId||item.key||item.id||"");
    const catalog=root?.GameItemCatalog||root?.window?.GameItemCatalog;
    const definition=id?catalog?.get?.(id):null;
    const kind=String(item.kind||definition?.kind||"").toLowerCase();
    return ["weapon","staff","armor","armor-set"].includes(kind);
  }
  function equipmentInstance(item){
    let copy=clone(item);
    const id=String(item?.catalogId||item?.key||item?.id||"");
    const catalog=root?.GameItemCatalog||root?.window?.GameItemCatalog;
    if(!item?.instanceId&&id&&catalog?.createInstance){
      const created=catalog.createInstance(id);
      copy={...created,...copy};
    }
    if(!copy.instanceId)copy.instanceId="world-loot-"+hash(JSON.stringify(copy)).toString(36)+"-"+Math.floor(Math.random()*1e8).toString(36);
    copy.count=1;
    return copy;
  }
  function appendEquipmentOnce(party,item){
    party.equipmentInventory=list(party.equipmentInventory);
    const instance=equipmentInstance(item),id=String(instance.instanceId);
    if(party.equipmentInventory.some(existing=>String(existing?.instanceId||"")===id))return false;
    party.equipmentInventory.push(instance);return true;
  }
  function conditionWorldLoot(item,world,key,day){
    if(item.conditionRollApplied===true||item.condition)return item.conditionBand!=="broken"&&number(item.durability,1)>0?item:null;
    const chance=roll(world,"gear-condition|"+key,day);
    item.conditionRollApplied=true;item.conditionRoll=chance;
    const max=Math.max(1,number(item.maxDurability,number(item.durability,1000)));
    item.maxDurability=max;
    if(chance<.40){item.condition="Broken";item.conditionBand="broken";item.durability=0;return null;}
    const min=chance<.70?10:chance<.95?31:61,maxPct=chance<.70?30:chance<.95?60:85;
    const pct=min+(maxPct-min)*roll(world,"gear-condition-percent|"+key,day);
    item.condition=chance<.70?"Heavily damaged":chance<.95?"Damaged":"Worn";
    item.conditionBand=item.condition.toLowerCase().replace(/[^a-z]+/g,"_");
    item.durability=Math.max(1,Math.min(max,Math.round(max*pct/100)));
    return item;
  }
  function settleWorldOperationEquipment(world,state,engineState,operation,outcome,party,day){
    if(operation.equipmentSettlement?.settled)return operation.equipmentSettlement||{settled:false};
    const report=object(outcome.battleReport||operation.battleReport||{});
    const attackerOutcome=String(report.attackerOutcome||outcome.attackerOutcome||"").toLowerCase();
    const defenderOutcome=String(report.defenderOutcome||outcome.defenderOutcome||"").toLowerCase();
    if(attackerOutcome==="draw"||defenderOutcome==="draw"||String(outcome.outcome||"").toLowerCase()==="draw")
      return operation.equipmentSettlement={settled:true,day,draw:true,transferred:0,destroyed:0,objectiveBonus:0};
    const winningRoster=outcome.success?list(outcome.attackerRoster):list(outcome.defenderRoster);
    const losingRoster=outcome.success?list(outcome.defenderRoster):list(outcome.attackerRoster);
    const ids=new Set(),transferred=[],destroyed=[];
    const site=state.dungeonSites.find(item=>String(item.id)===String(operation.targetSiteId))||operation.targetSiteSnapshot||null;
    const defenderPartyId=String(operation.targetPartyId||operation.defenderPartyId||site?.ownerPartyId||"");
    const defenderParty=defenderPartyId?registryOf(engineState)?.parties?.[defenderPartyId]:null;
    const defenderOwnerId=String(operation.targetDemonLordId||operation.ownerDemonLordId||site?.ownerDemonLordId||"");
    const defenderOwner=defenderOwnerId==="player"?engineState?.player:state.rivalDemonLords.find(item=>String(item.id)===defenderOwnerId);
    const attackerRival=state.rivalDemonLords.find(item=>String(item.id)===String(operation.rivalId||""))||null;
    const recipient=outcome.success?party:(defenderParty||null);
    const recipientOwner=outcome.success?attackerRival:defenderOwner;
    const winningParty=outcome.success?party:defenderParty;
    const winningOwner=outcome.success?attackerRival:defenderOwner;
    const canonicalWinnerMembers=winningParty?partyMembers(registryOf(engineState),winningParty):[];
    const ownerWinnerMembers=list(winningOwner?.members||winningOwner?.armies?.stacks);
    const winnerHasSurvivor=[...winningRoster,...canonicalWinnerMembers,...ownerWinnerMembers]
      .some(member=>!["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(String(member?.status||"active").toLowerCase())&&number(member?.hp,1)>0);
    const winnerLordAlive=!!winningOwner&&!["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(String(winningOwner.status||"active").toLowerCase())&&number(winningOwner.hp,1)>0;
    if(!winnerHasSurvivor&&!winnerLordAlive){
      operation.equipmentSettlement={settled:true,day,transferred:0,destroyed:0,objectiveBonus:0,noSurvivingRecipient:true};
      return operation.equipmentSettlement;
    }
    const appendOwnerStock=(owner,item)=>{
      if(!owner)return false;
      if(String(owner.id||"")==="player"){
        const inventory=engineState?.inventory;
        if(!inventory)return false;
        inventory.items=list(inventory.items);
        const id=String(item.instanceId||"");
        if(inventory.items.some(existing=>String(existing?.instanceId||"")===id))return false;
        inventory.items.push(item);return true;
      }
      owner.resources=object(owner.resources);
      owner.resources.inventoryItems=list(owner.resources.inventoryItems);
      const id=String(item.instanceId||"");
      if(owner.resources.inventoryItems.some(existing=>String(existing?.instanceId||"")===id))return false;
      owner.resources.inventoryItems.push(item);return true;
    };
    const transfer=(item,key,rollCondition=false)=>{
      if(!equipmentLootItem(item))return false;
      const copy=equipmentInstance(item),id=String(copy.instanceId);
      if(ids.has(id))return false;
      const condition=rollCondition
        ?conditionWorldLoot(copy,world,String(operation.id)+"|"+key,day)
        :(String(copy.conditionBand||"").toLowerCase()==="broken"||number(copy.durability,1)<=0?null:copy);
      if(!condition){ids.add(id);destroyed.push(id);return false;}
      ids.add(id);
      if(recipient&&appendEquipmentOnce(recipient,copy)){transferred.push(id);return true;}
      if(recipientOwner&&appendOwnerStock(recipientOwner,copy)){transferred.push(id);return true;}
      return false;
    };
    const clearCanonicalEquipment=(memberId,slot,item)=>{
      const id=String(memberId||"");
      if(!id||!item)return;
      const sameItem=current=>{
        if(!current||typeof current!=="object")return false;
        const originalInstance=String(item.instanceId||"");
        if(originalInstance)return String(current.instanceId||"")===originalInstance;
        const originalId=String(item.catalogId||item.key||item.id||"");
        return !!originalId&&String(current.catalogId||current.key||current.id||"")===originalId&&
          Number(current.durability??0)===Number(item.durability??0);
      };
      const candidates=[
        registryOf(engineState)?.adventurers?.[id],
        registryOf(engineState)?.governmentHeads?.[id],
        ...(engineState?.units||[]).filter(record=>String(record?.id||"")===id),
        ...(engineState?.vassals||[]).filter(record=>String(record?.id||"")===id),
        ...state.rivalDemonLords.flatMap(actor=>[
          ...list(actor?.members),...list(actor?.vassals),...list(actor?.armies?.stacks)
        ]).filter(record=>String(record?.id||"")===id)
      ].filter(Boolean);
      for(const canonical of candidates){
        if(canonical.equipment&&sameItem(canonical.equipment[slot]))canonical.equipment[slot]=null;
      }
    };
    // Only actual losing-side deaths yield casualty salvage. Remove each source
    // from the canonical dead record as well as its battle snapshot, preventing
    // the same item instance from remaining equipped and also entering winner stock.
    for(const member of losingRoster){
      if(!["dead","defeated"].includes(String(member?.status||"").toLowerCase())||number(member?.hp,0)>0)continue;
      member.equipment=object(member.equipment);
      for(const [slot,item] of Object.entries(member.equipment)){
        if(!equipmentLootItem(item))continue;
        transfer(item,"casualty|"+String(member.id)+"|"+String(item.instanceId||item.id||item.name),true);
        member.equipment[slot]=null;
        clearCanonicalEquipment(member.id,slot,item);
      }
    }
    const ownerId=String(operation.targetDemonLordId||operation.ownerDemonLordId||site?.ownerDemonLordId||"");
    const owner=ownerId==="player"?engineState?.player:state.rivalDemonLords.find(item=>String(item.id)===ownerId);
    const ownerInventory=ownerId==="player"?engineState?.inventory:(owner?(owner.resources||(owner.resources={})):null);
    const lordDeath=outcome.demonLordKilled===true||report.defenderLordKilled===true||
      losingRoster.some(member=>(member?.isDemonLord===true||String(member?.id||"")===ownerId)&&
        ["dead","defeated"].includes(String(member?.status||"").toLowerCase())&&number(member?.hp,0)<=0);
    const defendersWiped=losingRoster.length>0&&losingRoster.every(member=>
      ["dead","defeated"].includes(String(member?.status||"").toLowerCase())&&number(member?.hp,0)<=0);
    const dungeonWiped=outcome.dungeonWiped===true||report.dungeonWiped===true||report.dungeonCoreDestroyed===true||
      report.coreDestroyed===true||report.lastCoreDestroyed===true||defendersWiped;
    const stockKey=ownerId==="player"?"items":"inventoryItems";
    const ownerStock=list(ownerInventory?.[stockKey]||ownerInventory?.items||ownerInventory?.inventoryItems);
    let objectiveBonus=0;
    if(outcome.success===true&&String(operation.mission||"")==="dungeon_clear"&&(recipient||recipientOwner)&&ownerStock.length){
      const eligible=ownerStock.filter(equipmentLootItem);
      if(eligible.length){
        const selected=eligible[Math.floor(roll(world,"dungeon-clear-bonus|"+operation.id,day)*eligible.length)];
        const sourceIndex=ownerStock.indexOf(selected);
        const hadInstance=!!selected.instanceId;
        const bonus=equipmentInstance(selected);
        const sourceCount=Math.max(1,Math.floor(number(selected.count,1)));
        if(hadInstance){
          if(sourceCount>1){selected.count=sourceCount-1;delete selected.instanceId;}
          else ownerStock.splice(sourceIndex,1);
        }else if(sourceCount>1)selected.count=sourceCount-1;
        else ownerStock.splice(sourceIndex,1);
        if(!hadInstance&&!bonus.conditionRollApplied&&!bonus.condition)
          conditionWorldLoot(bonus,world,"objective-bonus|"+operation.id,day);
        const usable=bonus.conditionBand!=="broken"&&number(bonus.durability,1)>0;
        const received=usable&&(recipient
          ?appendEquipmentOnce(recipient,bonus)
          :appendOwnerStock(recipientOwner,bonus));
        if(received)objectiveBonus=1;
        else if(!usable)destroyed.push(String(bonus.instanceId||selected.catalogId||selected.key||selected.id));
      }
      ownerInventory[stockKey]=ownerStock;
    }
    if(outcome.success===true&&owner&&(lordDeath||dungeonWiped)){
      owner.equipment=object(owner.equipment);
      for(const [slot,item] of Object.entries(owner.equipment)){
        if(!equipmentLootItem(item))continue;
        transfer(item,"owner-equipped|"+String(item.instanceId||item.id||item.name));
        owner.equipment[slot]=null;
      }
      const stock=list(ownerInventory?.[stockKey]);
      const kept=[];
      for(const entry of stock){
        if(!equipmentLootItem(entry)){kept.push(entry);continue;}
        const count=Math.max(1,Math.floor(number(entry.count,1)));
        if(entry.instanceId){
          transfer(entry,"owner-stock|"+entry.instanceId);
          for(let n=1;n<count;n++){
            const extra=(root?.GameItemCatalog||root?.window?.GameItemCatalog)?.createInstance?.(entry.catalogId||entry.key||entry.id)||clone(entry);
            extra.instanceId="world-loot-"+hash(operation.id+"|"+entry.instanceId+"|"+n).toString(36);
            transfer(extra,"owner-stock|"+entry.instanceId+"|"+n,true);
          }
        }else{
          for(let n=0;n<count;n++){
            const extra=(root?.GameItemCatalog||root?.window?.GameItemCatalog)?.createInstance?.(entry.catalogId||entry.key||entry.id)||clone(entry);
            extra.instanceId="world-loot-"+hash(operation.id+"|"+(entry.catalogId||entry.key||entry.id)+"|"+n).toString(36);
            transfer(extra,"owner-stock|"+(entry.catalogId||entry.key||entry.id)+"|"+n,true);
          }
        }
      }
      ownerInventory[stockKey]=kept;
    }
    // The one objective bonus is a distinct item instance, separate from casualty salvage.
    operation.equipmentSettlement={settled:true,day,transferred:transferred.length,destroyed:destroyed.length,objectiveBonus};
    return operation.equipmentSettlement;
  }
  function settleDungeonCurrencyReward(world,state,engineState,operation,outcome,party,day){
    if(operation.currencyRewardSettlement?.settled)return operation.currencyRewardSettlement||{settled:false};
    const attackerRival=state.rivalDemonLords.find(item=>String(item.id)===String(operation.rivalId||""))||null;
    if(!party&&!attackerRival)return {settled:false};
    const site=state.dungeonSites.find(item=>String(item.id)===String(operation.targetSiteId))||operation.targetSiteSnapshot||null;
    const ownerId=String(operation.targetDemonLordId||operation.ownerDemonLordId||site?.ownerDemonLordId||"");
    const owner=ownerId==="player"?engineState?.player:state.rivalDemonLords.find(item=>String(item.id)===ownerId);
    const resources=ownerId==="player"?engineState?.inventory:(owner?(owner.resources||(owner.resources={})):null);
    if(!site||!owner||!resources)return {settled:false};
    const report=object(outcome.battleReport||operation.battleReport||{});
    const receivingMembers=[
      ...list(report.attackerRoster||outcome.attackerRoster),
      ...(party?partyMembers(registryOf(engineState),party):[]),
      ...list(attackerRival?.members)
    ];
    const hasLivingRecipient=receivingMembers.some(member=>!["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(String(member?.status||"active").toLowerCase())&&number(member?.hp,1)>0)||
      (!!attackerRival&&!["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(String(attackerRival.status||"active").toLowerCase())&&number(attackerRival.hp,1)>0);
    if(!hasLivingRecipient){
      operation.currencyRewardSettlement={settled:true,day,amounts:{gold:0,silver:0,copper:0},reason:"no_surviving_recipient"};
      return operation.currencyRewardSettlement;
    }
    const label=String(report.attackerOutcome||outcome.attackerOutcome||report.outcome||outcome.outcome||"").toLowerCase().replace(/[_-]+/g," ").trim();
    const appeases=[owner.playstyle?.id,owner.playstyle?.name,owner.personality?.id,owner.personality?.name,owner.personality,owner.aiPersonality]
      .some(value=>["trickster","mastermind"].includes(String(value||"").toLowerCase().replace(/[^a-z]/g,"")));
    let low=0,high=0;
    if(label==="domination"){low=.30;high=.40;}
    else if(label==="decisive"||label==="decisive victory"){low=.20;high=.30;}
    else if(label==="pyrrhic victory"){low=.10;high=.20;}
    else if(label==="draw"&&appeases){low=0;high=.05;}
    else if(["defeat","crushing defeat"].includes(label)&&appeases&&
      (outcome.peacefulWithdrawal===true||report.peacefulWithdrawal===true||outcome.withdrawalDisposition==="peaceful")&&
      list(outcome.attackerRoster||report.attackerRoster).some(member=>!["dead","defeated","captured"].includes(String(member?.status||"").toLowerCase())&&number(member?.hp,0)>0)){
      low=0;high=.05;
    }else{
      operation.currencyRewardSettlement={settled:true,day,amounts:{gold:0,silver:0,copper:0},reason:label||"no_reward"};
      return operation.currencyRewardSettlement;
    }
    const fraction=low+(high-low)*roll(world,"dungeon-currency-reward|"+operation.id,day);
    const amounts={gold:0,silver:0,copper:0};
    for(const currency of ["gold","silver","copper"]){
      const available=Math.max(0,Math.floor(number(resources[currency])));
      const amount=Math.min(available,Math.floor(available*fraction));
      resources[currency]=available-amount;amounts[currency]=amount;
    }
    if(party){
      party.rewardBalanceZenny=Math.max(0,number(party.rewardBalanceZenny))+amounts.gold;
      party.rewardBalanceSilver=Math.max(0,number(party.rewardBalanceSilver))+amounts.silver;
      party.rewardBalanceCopper=Math.max(0,number(party.rewardBalanceCopper))+amounts.copper;
    }else{
      attackerRival.resources=object(attackerRival.resources);
      for(const currency of ["gold","silver","copper"])
        attackerRival.resources[currency]=Math.max(0,number(attackerRival.resources[currency]))+amounts[currency];
    }
    if(appeases&&fraction>0){
      const perception=party?(party.dungeonIntelligence=object(party.dungeonIntelligence),party.dungeonIntelligence):
        (attackerRival.dungeonIntelligence=object(attackerRival.dungeonIntelligence),attackerRival.dungeonIntelligence);
      const key=String(site.id||operation.targetSiteId);
      const intel=perception[key]=object(perception[key]);
      const rank=String(intel.perceivedRank||intel.rank||site.rank||"F").toUpperCase();
      const rankIndex=RANKS.indexOf(rank);
      if(rankIndex>0)intel.perceivedRank=RANKS[rankIndex-1];
      const threat=Math.max(0,number(intel.perceivedThreat,number(site.threat)));
      intel.perceivedThreat=threat*.8;
      intel.deceptionAppliedDay=day;
    }
    operation.currencyRewardSettlement={settled:true,day,fraction,amounts,appeasement:appeases};
    return operation.currencyRewardSettlement;
  }
  function resolveOperation(world,engineState,operationIdOrExpeditionId,outcome={}){
    const day=Math.max(1,Math.floor(number(outcome.day,engineState?.meta?.day||1))),state=ensure(world,day),registry=registryOf(engineState);
    const operation=Object.values(state.pendingOperations).find(item=>item.id===String(operationIdOrExpeditionId)||item.expeditionId===String(operationIdOrExpeditionId));
    if(!operation)return null;
    if(operation.status==="resolved"||operation.status==="completed")return clone(operation);
    const success=!!outcome.success,party=operation.partyId?registry?.parties?.[operation.partyId]:null,country=operation.countryId?registry?.countries?.[operation.countryId]:null;
    if(operation.operationType==="rival_raid"){
      const rival=state.rivalDemonLords.find(item=>item.id===operation.rivalId);
      const completedExpedition=world?.expeditions?.parties?.[operation.expeditionId];
      if(rival){
        const leaderTravelled=Array.isArray(completedExpedition?.memberIds)
          ?completedExpedition.memberIds.map(String).includes(String(rival.id))
          :Array.isArray(completedExpedition?.membersSnapshot)
            ?completedExpedition.membersSnapshot.some(member=>String(member?.id||"")===String(rival.id))
            :String(completedExpedition?.partyId||"")===String(rival.id);
        if(leaderTravelled)rival.tileId=String(outcome.positionTileId||completedExpedition?.destinationTileId||rival.tileId);
        const remaining=rivalExpeditions(world,rival.id).filter(expedition=>String(expedition.id)!==String(operation.expeditionId));
        rival.currentExpeditionId=remaining.find(expedition=>["in_transit","encounter"].includes(String(expedition.status||"")))?.id||null;
        rival.nextDecisionDay=Math.max(number(rival.nextDecisionDay,0),day+8);
      }
    }
    const site=operation.targetSiteId?(state.dungeonSites.find(item=>item.id===operation.targetSiteId)||operation.targetSiteSnapshot||null):null;
    if(["assassination","high_value_elimination"].includes(String(operation.mission)))
      recordCountryTargetMissionResult(engineState,country,operation,!!outcome.success,day,outcome);
    if(operation.warId&&warManagement){
      const war=warManagement.getWar(world,operation.warId,day*3);
      if(war){
        const report=outcome.battleReport||{};
        const attackingSide=operation.warSide==="defender"?"defender":"attacker";
        const defendingSide=attackingSide==="attacker"?"defender":"attacker";
        const targetCountryId=String(operation.targetCountryId||site?.ownerCountryId||"");
        const targetCountry=targetCountryId?registry?.countries?.[targetCountryId]:null;
        if(outcome.warMetricsApplied!==true){
          const battleAttackerDeaths=Math.max(0,number(outcome.attackerDeaths,number(report.attackerDeaths)));
          const battleDefenderDeaths=Math.max(0,number(outcome.defenderDeaths,number(report.defenderDeaths)));
          war.metrics[attackingSide+"Losses"]+=battleAttackerDeaths;
          war.metrics[defendingSide+"Losses"]+=battleDefenderDeaths;
          const popLoss=Math.max(0,number(outcome.populationCasualties,number(report.populationCasualties)));
          if(popLoss&&targetCountry){
            const applied=warManagement.recordPopulationCasualties(targetCountry,popLoss,registry).applied;
            war.metrics[defendingSide+"PopulationLosses"]+=applied;
          }

        }
        const targetLordId=String(site?.ownerDemonLordId||operation.targetDemonLordId||"");
        const targetLord=state.rivalDemonLords.find(item=>String(item.id)===targetLordId)||
          (targetLordId==="player"?(engineState?.player||null):null);
        const resolveLordForSeat=seat=>seat?.type==="demon_lord"
          ?(String(seat.demonLordId)==="player"?(engineState?.player||null):
            state.rivalDemonLords.find(item=>String(item.id)===String(seat.demonLordId))||null)
          :null;
        const attackerSeat=war[attackingSide],defenderSeat=war[defendingSide];
        const attackerDemonLord=resolveLordForSeat(attackerSeat);
        const defenderDemonLord=resolveLordForSeat(defenderSeat);
        const victoriousDemonLord=success?attackerDemonLord:defenderDemonLord;
        const victoriousCountryId=String(success
          ?(attackerSeat?.countryId||operation.countryId||"")
          :(defenderSeat?.countryId||""));
        const attackerDeathIds=[...list(outcome.attackerDeathIds),...list(report.attackerDeathIds),
          ...list(outcome.attackerDeaths),...list(report.attackerDeaths),
          ...list(outcome.attackerRoster).filter(member=>
            ["dead","defeated"].includes(String(member?.status||"").toLowerCase())).map(member=>String(member?.id||""))]
          .map(String);
        const defenderDeathIds=[...list(outcome.defenderDeathIds),...list(report.defenderDeathIds),
          ...list(outcome.defenderDeaths),...list(report.defenderDeaths),
          ...list(outcome.defenderRoster).filter(member=>
            ["dead","defeated"].includes(String(member?.status||"").toLowerCase())).map(member=>String(member?.id||""))]
          .map(String);
        const losingDemonLord=success?defenderDemonLord:attackerDemonLord;
        const losingLordDeathIds=success?defenderDeathIds:attackerDeathIds;
        const explicitLosingLordDeath=success
          ?(outcome.defenderLordKilled===true||report.defenderLordKilled===true)
          :(outcome.attackerLordKilled===true||report.attackerLordKilled===true);
        const directLordKill=!!losingDemonLord&&
          (explicitLosingLordDeath||losingLordDeathIds.includes(String(losingDemonLord.id)));
        const losingSide=success?defendingSide:attackingSide;
        const losingBattleOutcome=success?String(report.defenderOutcome||""):String(report.attackerOutcome||"");
        const surrenderSnapshot=(success?list(outcome.defenderRoster):list(outcome.attackerRoster))
          .find(member=>String(member?.id||"")===String(losingDemonLord?.id||""));
        const lordSurvivedBattle=surrenderSnapshot
          ? !["dead","defeated","captured"].includes(String(surrenderSnapshot.status||"").toLowerCase())&&number(surrenderSnapshot.hp,1)>0
          : number(losingDemonLord?.hp,number(losingDemonLord?.maxHp,1))>0;
        if(war.kind==="divine_demon_lord"&&victoriousDemonLord&&losingDemonLord&&
          !directLordKill&&!outcome.surrenderResolvedOfferId&&!operation.surrenderResolvedOfferId&&
          ["Defeat","Crushing Defeat"].includes(losingBattleOutcome)&&lordSurvivedBattle){
          const surrenderOffer=createDemonLordSurrenderOffer(world,engineState,losingDemonLord.id,victoriousDemonLord.id,{
            source:"combat",day,warId:war.id,operationId:operation.id,losingSide,
            battleOutcome:{
              ...clone(outcome),day,warMetricsApplied:true,
              positionTileId:String(outcome.positionTileId||operation.destinationTileId||"")
            },
            onOffer:outcome.onDemonLordSurrenderOffer
          });
          operation.pendingDemonLordSurrenderId=surrenderOffer.id;
          operation.status="awaiting_demon_lord_surrender";
          operation.success=success;
          operation.battleReport=clone(report);
          const completedExpedition=world?.expeditions?.parties?.[String(operation.expeditionId)];
          if(completedExpedition){
            completedExpedition.status="arrived";
            completedExpedition.missionStatus="awaiting_demon_lord_surrender";
            completedExpedition.resolvedDay=day;
          }
          appendHistory(state,{day,type:"demon_lord_surrender_pending",offerId:surrenderOffer.id,
            warId:war.id,operationId:operation.id,surrenderingDemonLordId:String(losingDemonLord.id),
            receivingDemonLordId:String(victoriousDemonLord.id)});
          if(String(victoriousDemonLord.id)==="player")return clone(operation);
          const accept=rivalAcceptsDemonLordSurrender(victoriousDemonLord,losingDemonLord,{day});
          resolveDemonLordSurrenderOffer(world,engineState,surrenderOffer.id,accept,day,{
            onResolved:outcome.onDemonLordSurrenderResolved
          });
          return clone(operation);
        }
        const defeatedLord=directLordKill?losingDemonLord:targetLord;
        const defeatedLordId=String(defeatedLord?.id||targetLordId);
        if(defeatedLord===engineState?.player){
          // Share the engine's authoritative human-Vassal and unit arrays with the
          // canonical conquest helper so non-final-core casualties and retreats
          // are reflected in the live player roster, not only in a temporary copy.
          defeatedLord.vassals=list(engineState?.vassals);
          defeatedLord.units=list(engineState?.units);
        }
        if(victoriousDemonLord===engineState?.player){
          // Player Vassals live in the engine's canonical top-level array. Refresh
          // the convenience reference on every settlement so availability and
          // overseer checks never read an old saved copy.
          victoriousDemonLord.vassals=list(engineState?.vassals);
        }else if(victoriousDemonLord&&!Array.isArray(victoriousDemonLord.vassals)){
          victoriousDemonLord.vassals=list(victoriousDemonLord.members).filter(member=>
            member?._raidMemberType==="vassal"||member?.isVassal===true||member?.vassal===true);
        }
        const explicitCoreDestroyed=outcome.coreDestroyed===true||report.coreDestroyed===true||
          outcome.lastCoreDestroyed===true||report.lastCoreDestroyed===true;
        // A victorious war assault on a Demon Lord's territory destroys that
        // territory's core; ordinary non-war dungeon raids remain simple raids.
        const coreDestroyed=!!defeatedLord&&success&&(
          explicitCoreDestroyed||
          (war.divine&&["rival_attack","vengeance","war_attack","war_recruitment"].includes(String(operation.mission)))||
          (war.kind==="human_vengeance"&&operation.mission==="vengeance")
        );
        const territoryCaptured=outcome.territoryCaptured===true||report.territoryCaptured===true||
          coreDestroyed||
          (success&&war.kind==="divine_human_country"&&!!site?.ownerCountryId)||
          (success&&war.kind==="human_human"&&["war_attack","war_recruitment"].includes(String(operation.mission))&&!!site?.ownerCountryId);
        if(defeatedLord&&defeatedLord.status!=="dead"&&(directLordKill||coreDestroyed)){
          const holdings=[...new Set(list(defeatedLord.territoryIds).map(String))];
          if(site?.tileId&&!directLordKill&&!holdings.includes(String(site.tileId)))holdings.push(String(site.tileId));
          const unitsByTerritory=Object.fromEntries(holdings.map(tileId=>[tileId,[]]));
          const roster=[...list(defeatedLord.members),...list(defeatedLord.vassals),
            ...list(defeatedLord.units),...list(defeatedLord.armies?.stacks),
            ...(defeatedLord===engineState?.player?[...list(engineState?.vassals),...list(engineState?.units)]:[])];
          const seenUnits=new Set();
          for(const member of roster){
            if(!member||!member.id||seenUnits.has(String(member.id)))continue;
            seenUnits.add(String(member.id));
            const memberTile=String(member.territoryId||member.stationTerritoryId||member.assignedTerritoryId||
              member.homeTerritoryId||defeatedLord.tileId||holdings[0]||"");
            const targetTile=holdings.includes(memberTile)?memberTile:(holdings.length===1?holdings[0]:String(defeatedLord.tileId||holdings[0]||""));
            if(targetTile&&unitsByTerritory[targetTile])unitsByTerritory[targetTile].push(member);
          }
          const defeatedUnitsAtSite=unitsByTerritory[String(site?.tileId||"")]||[];
          if(directLordKill&&victoriousDemonLord===engineState?.player&&
            !operation.territoryChoice&&outcome.resolveConquestChoice!==true){
            const choiceId=nextId(state,"conquest-choice");
            const pending={
              id:choiceId,operationId:String(operation.id),warId:String(war.id),
              victoriousDemonLordId:String(victoriousDemonLord.id||"player"),
              defeatedLordId:String(defeatedLord.id),defeatedLordName:String(defeatedLord.name||defeatedLord.id),
              territoryIds:holdings.map(String),battleTileId:String(site?.tileId||operation.destinationTileId||""),
              createdDay:day,
              battleOutcome:{
                success, outcome:String(outcome.outcome||""),
                battleReport:clone(report),
                attackerDeaths:clone(outcome.attackerDeaths||[]),
                defenderDeaths:clone(outcome.defenderDeaths||[]),
                attackerDeathIds:clone(outcome.attackerDeathIds||[]),
                defenderDeathIds:clone(outcome.defenderDeathIds||[]),
                attackerLordKilled:outcome.attackerLordKilled===true,
                defenderLordKilled:outcome.defenderLordKilled===true,
                positionTileId:String(outcome.positionTileId||operation.destinationTileId||""),
                combatRecordsApplied:outcome.combatRecordsApplied===true,
                warMetricsApplied:true
              }
            };
            state.pendingConquestChoices[choiceId]=pending;
            operation.status="awaiting_player_conquest_choice";
            operation.pendingConquestChoiceId=choiceId;
            operation.success=success;
            operation.battleReport=clone(report);
            const completedExpedition=world?.expeditions?.parties?.[String(operation.expeditionId)];
            if(completedExpedition){
              completedExpedition.status="arrived";
              completedExpedition.missionStatus="awaiting_conquest_choice";
              completedExpedition.resolvedDay=day;
            }
            appendHistory(state,{day,type:"player_conquest_choice_pending",warId:war.id,
              operationId:operation.id,choiceId,defeatedLordId:pending.defeatedLordId,
              territoryIds:pending.territoryIds});
            logEvent(state,engineState,day,"player_conquest_choice_pending",
              "Your Demon Lord defeated "+pending.defeatedLordName+". Choose whether to absorb the territories or keep them divided.",
              {warId:war.id,operationId:operation.id,choiceId,defeatedLordId:pending.defeatedLordId,territoryIds:pending.territoryIds});
            return clone(operation);
          }
          let territoryChoice=outcome.territoryChoice||operation.territoryChoice||"absorb",
            vassalId=outcome.territoryOverseerVassalId||operation.territoryOverseerVassalId||null;
          if(directLordKill&&victoriousDemonLord&&victoriousDemonLord!==engineState?.player&&!operation.territoryChoice){
            const candidates=list(victoriousDemonLord.vassals).filter(vassal=>{
              const status=String(vassal.status||"loyal").toLowerCase();
              return !["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(status)&&
                number(vassal.hp,1)>0&&!vassal.expeditionId&&!vassal.intelMissionId;
            });
            const valid=candidates.find(vassal=>warManagement.canRetainDividedTerritories(victoriousDemonLord,holdings,{
              vassalId:String(vassal.id),day
            }));
            if(valid){
           const decision=warManagement.evaluateTerritoryDivision(victoriousDemonLord,holdings,{
             day,unitsByTerritory,survivingUnits:holdings.flatMap(tileId=>unitsByTerritory[tileId]||[])
           });
           if(decision.shouldDivide){
             territoryChoice="divided";vassalId=String(decision.overseerId||valid.id);
             operation.territoryGroupDecision={score:decision.score,threshold:decision.threshold,
               overseerVassalId:vassalId,reasons:clone(decision.reasons||[]),day};
           }else{
             territoryChoice="absorb";
             operation.territoryGroupDecision={score:decision.score,threshold:decision.threshold,
               overseerVassalId:null,reasons:clone(decision.reasons||[]),day};
           }
         }
          }
          let settlement;
          if(directLordKill){
            const inheritedDungeonLayouts={};
            if(victoriousDemonLord&&territoryChoice==="divided"){
              for(const territoryId of holdings){
                const siteRecord=state.dungeonSites.find(item=>String(item.tileId)===String(territoryId)&&
                  String(item.ownerDemonLordId||"")===String(defeatedLord.id));
                if(!siteRecord)continue;
                const savedLayout=siteRecord.dungeon&&typeof siteRecord.dungeon==="object"
                  ?siteRecord.dungeon
                  :(Array.isArray(siteRecord.rooms)?{rooms:siteRecord.rooms}:null);
                if(savedLayout)inheritedDungeonLayouts[String(territoryId)]=clone(savedLayout);
              }
            }
            settlement=warManagement.resolveDemonLordDefeat(world,{
              defeatedLord,victoriousDemonLord,
              reason:victoriousDemonLord?"direct_kill":"human_last_core",
              killerType:victoriousDemonLord?"demon_lord_or_vassal":"human_party",
              liberatingCountryId:victoriousCountryId||country?.id||null,victorCountryId:victoriousDemonLord?.countryId||victoriousCountryId||null,
              remainingTerritories:holdings,unitsByTerritory,territoryChoice,vassalId,dungeonLayouts:inheritedDungeonLayouts,
              registry,world,day,turn:day*3
            });
          }else{
            settlement=warManagement.resolveTerritoryCoreDestruction(world,{
              defendingLord:defeatedLord,territoryId:String(site.tileId),
              killerType:victoriousDemonLord?"demon_lord_or_vassal":"human_party",
              victoriousDemonLord,
              victorCountryId:victoriousDemonLord?.countryId||victoriousCountryId||null,
              liberatingCountryId:victoriousCountryId||country?.id||null,
              unitsByTerritory,unitsAtTerritory:defeatedUnitsAtSite,
              territoryChoice,vassalId,
              allCoresDestroyed:outcome.lastCoreDestroyed===true||report.lastCoreDestroyed===true||
                outcome.allCoresDestroyed===true||report.allCoresDestroyed===true,
              registry,world,day,turn:day*3
            });
          }
          if(settlement?.defeatedLordId){
            defeatedLord.status="dead";defeatedLord.territoryIds=[];defeatedLord.territoryCount=0;
            defeatedLord.tileId="";defeatedLord.currentExpeditionId=null;
            defeatedLord.members=[];defeatedLord.vassals=[];defeatedLord.units=[];
            defeatedLord.armies=object(defeatedLord.armies);defeatedLord.armies.stacks=[];
            if(defeatedLord===engineState?.player){
              // The player Lord's live rosters sit beside the player record rather
              // than inside it. Clear those authoritative arrays after defeat too.
              engineState.vassals=[];
              engineState.units=[];
            }
            for(const unit of list(settlement.deletedUnits)){
              if(unit&&typeof unit==="object"){
                unit.status="dead";unit.hp=0;unit.count=0;
              }
            }
            const defeatedLordSide=directLordKill
              ?(success?defendingSide:attackingSide)
              :warManagement.sideForParticipant(world,war.id,{type:"demon_lord",id:String(defeatedLord.id)},day*3);
            if(defeatedLordSide){
              war[defeatedLordSide+"Eliminated"]=true;
              war[defeatedLordSide+"EliminatedTurn"]=day*3;
            }
            if(victoriousDemonLord&&settlement.inheritedUnits?.length){
              if(victoriousDemonLord===engineState?.player){
                const playerVassals=list(engineState?.vassals),playerUnits=list(engineState?.units);
                for(const unit of settlement.inheritedUnits){
                  if(!unit?.id)continue;
                  if(unit._raidMemberType==="vassal"||unit.isVassal===true||unit.vassal===true){
                    if(!playerVassals.some(member=>String(member.id)===String(unit.id)))playerVassals.push(unit);
                  }else if(!playerUnits.some(member=>String(member.id)===String(unit.id)))playerUnits.push(unit);
                }
                engineState.vassals=playerVassals;engineState.units=playerUnits;
              }else{
                const known=new Set(list(victoriousDemonLord.members).map(member=>String(member?.id||"")));
                victoriousDemonLord.members=list(victoriousDemonLord.members);
                for(const unit of settlement.inheritedUnits)if(unit?.id&&!known.has(String(unit.id)))victoriousDemonLord.members.push(clone(unit));
              }
            }
             if(victoriousDemonLord&&victoriousDemonLord!==engineState?.player){
               const vassalsById=new Map(list(victoriousDemonLord.vassals).map(item=>[String(item.id),item]));
               const troopsById=new Map(list(victoriousDemonLord.armies?.stacks).map(item=>[String(item.id),item]));
               victoriousDemonLord.members=list(victoriousDemonLord.members).map(member=>{
                 const isVassal=member?._raidMemberType==="vassal"||member?.isVassal===true||member?.vassal===true;
                 const idValue=String(isVassal?(member?.vassalId||member?.id||""):(member?.id||""));
                 const canonical=isVassal?vassalsById.get(idValue):troopsById.get(idValue);
                 return canonical?{...member,...clone(canonical)}:member;
               });
             }

            for(const tileId of holdings){
              if(!war.territoryChanges.some(change=>String(change.territoryId)===tileId)){
                warManagement.recordTerritoryChange(world,war.id,{
                  territoryId:tileId,
                  fromOwnerId:String(world?.countries?.territoryCountry?.[tileId]||null),
                  toOwnerId:victoriousDemonLord?.id||victoriousCountryId||country?.id||null,
                  fromAlignment:"chaos",toAlignment:victoriousDemonLord?"chaos":"neutral"
                },day*3);
              }
            }
          }
          if(defeatedLord&&!settlement?.defeatedLordId){
            defeatedLord.tileId=String(settlement?.returnedDemonLordTo||
              defeatedLord.territoryIds?.[0]||"");
          }
          if(victoriousDemonLord){
            const affected=directLordKill?holdings:[String(site.tileId)];
            world.owners=object(world.owners);world.territoryDemonLordOwners=object(world.territoryDemonLordOwners);
            for(const tileId of affected){
              world.owners[tileId]="chaos";world.territoryDemonLordOwners[tileId]=String(victoriousDemonLord.id);
              for(const changedSite of state.dungeonSites.filter(item=>String(item.tileId)===tileId&&
                String(item.ownerDemonLordId||"")===defeatedLordId)){
                changedSite.ownerDemonLordId=String(victoriousDemonLord.id);
                changedSite.ownerFaction="chaos";
              }
            }
          }else{
            const affected=directLordKill?holdings:[String(site.tileId)];
            for(const tileId of affected){
              for(const changedSite of state.dungeonSites.filter(item=>String(item.tileId)===tileId&&
                String(item.ownerDemonLordId||"")===defeatedLordId)){
                changedSite.ownerDemonLordId=null;changedSite.ownerCountryId=country?.id||null;changedSite.ownerFaction="neutral";
              }
            }
          }
          if(territoryCaptured&&site?.tileId&&!directLordKill){
            const tileId=String(site.tileId);
            if(!war.territoryChanges.some(change=>String(change.territoryId)===tileId)){
              warManagement.recordTerritoryChange(world,war.id,{
                territoryId:tileId,
                fromOwnerId:targetCountry?.id||defeatedLordId||null,
                toOwnerId:victoriousDemonLord?.id||victoriousCountryId||country?.id||null,
                fromAlignment:world?.owners?.[tileId]||"chaos",
                toAlignment:victoriousDemonLord?"chaos":"neutral"
              },day*3);
            }
          }
        }else if(territoryCaptured&&site?.tileId&&targetCountry&&victoriousDemonLord){
          const tileId=String(site.tileId);
          victoriousDemonLord.territoryIds=[...new Set([...list(victoriousDemonLord.territoryIds).map(String),tileId])];
          victoriousDemonLord.territoryCount=victoriousDemonLord.territoryIds.length;
          world.owners=object(world.owners);world.owners[tileId]="chaos";
          world.territoryDemonLordOwners=object(world.territoryDemonLordOwners);
          world.territoryDemonLordOwners[tileId]=String(victoriousDemonLord.id);
          if(site){site.ownerDemonLordId=String(victoriousDemonLord.id);site.ownerFaction="chaos";}
          if(!war.territoryChanges.some(change=>String(change.territoryId)===tileId)){
            // A Demon Lord's occupation changes alignment, not the country's
            // underlying sovereignty/economic ownership.
            warManagement.recordTerritoryChange(world,war.id,{
              territoryId:tileId,fromOwnerId:targetCountry.id,toOwnerId:targetCountry.id,
              fromAlignment:world?.owners?.[tileId]||"neutral",toAlignment:"chaos"
            },day*3);
          }
         }else if(territoryCaptured&&site?.tileId&&targetCountry&&victoriousCountryId){
          const tileId=String(site.tileId);
          const alignment=String(world?.owners?.[tileId]||"neutral");
          warManagement.setTerritoryCountryOwner(world,tileId,victoriousCountryId,alignment,registry);
          if(site){
            site.ownerCountryId=String(victoriousCountryId);
            site.ownerDemonLordId=null;
            site.ownerFaction=alignment;
          }
          if(!war.territoryChanges.some(change=>String(change.territoryId)===tileId)){
            warManagement.recordTerritoryChange(world,war.id,{
              territoryId:tileId,fromOwnerId:targetCountry.id,toOwnerId:victoriousCountryId,
              fromAlignment:alignment,toAlignment:alignment
            },day*3);
          }
        }
      }
    }
    if(party)ensureParty(party,day);
    if(party||operation.operationType==="rival_raid"){
      settleWorldOperationEquipment(world,state,engineState,operation,outcome,party,day);
      settleDungeonCurrencyReward(world,state,engineState,operation,outcome,party,day);
    }
    if(party){
      party.rank=partyRank(party,registry);
      party.records=object(party.records);
      party.records.rankPromotions=Math.max(0,Math.floor(number(party.records.rankPromotions)));
      if(outcome.combatRecordsApplied!==true){
        const field=success?"raidsCompleted":"raidsFailed";
        party.records[field]=Math.max(0,Math.floor(number(party.records[field])))+1;
        const completedRank=String(site?.rank||site?.estimatedRank||"").toUpperCase();
        if(success&&operation.operationType==="adventurer_raid"&&completedRank===party.rank){
          const currentIndex=RANKS.indexOf(party.rank);
          if(currentIndex>=0&&currentIndex<RANKS.length-1){
            party.rank=RANKS[currentIndex+1];
            party.records.rankPromotions++;
          }
        }
      }
      if(success){
        const fame=number(outcome.fame,1.5),renown=number(outcome.renown,1);
        party.fame=clamp(number(party.fame)+fame,0,100);party.renown=clamp(number(party.renown)+renown,0,100);
        adjustReputation(party,"reputation",number(outcome.reputationGain,2));
        for(const member of partyMembers(registry,party)){
          member.fame=clamp(number(member.fame)+fame*0.5,0,100);
          member.renown=clamp(number(member.renown)+renown*0.5,0,100);
          if(["defend","rescue"].includes(operation.mission))member.morality=clamp(number(member.morality,50)+1,0,100);
        }
        if(operation.rewardAmount>0){
          if(operation.rewardCurrency==="gold")party.rewardBalanceZenny+=operation.rewardAmount;
          else if(operation.rewardCurrency==="silver")party.rewardBalanceSilver+=operation.rewardAmount;
          else party.rewardBalanceCopper+=operation.rewardAmount;
        }
        if(country)adjustReputation(country,"reputation",number(outcome.countryReputationGain,2));
        if(site&&operation.mission==="exploration"){
          site.exploredByPartyIds=list(site.exploredByPartyIds);
          if(!site.exploredByPartyIds.includes(party.id))site.exploredByPartyIds.push(party.id);
          party.exploredDungeonIds=list(party.exploredDungeonIds);
          if(!party.exploredDungeonIds.includes(site.id))party.exploredDungeonIds.push(site.id);
        }
      }else{
        adjustReputation(party,"reputation",number(outcome.reputationLoss,-3));
        const refundGuild=operation.guildId?engineState?.world?.intelligence?.order?.guilds?.[String(operation.guildId)]:null;
        if(refundGuild&&operation.rewardAmount>0)refundGuildCurrency(refundGuild,operation.rewardCurrency||"copper",operation.rewardAmount);
        if(country&&operation.forced)adjustReputation(country,"reputation",-1);
        if(operation.mission==="vengeance"&&site)site.failedVengeanceRaids=Math.max(0,Math.floor(number(site.failedVengeanceRaids)))+1;
      }
      releaseParty(registry,party,operation.id,outcome.positionTileId||operation.destinationTileId||site?.tileId);
      party.nextWorldDecisionDay=day+5;
      schedulePartyDecision(state,party,party.nextWorldDecisionDay);
      party.worldGoal=null;
      party.worldRaidHistory.unshift({day,mission:operation.mission,operationId:operation.id,status:success?"success":"failure"});
      if(party.worldRaidHistory.length>50)party.worldRaidHistory.length=50;
    }
    const request=operation.requestId?state.requests.find(item=>item.id===operation.requestId):null;
    if(request){request.status=success?"completed":"failed";request.resolvedDay=day;}
    const expedition=world?.expeditions?.parties?.[operation.expeditionId];
    if(operation.operationType==="story_convergence"){
      const group=world?.dungeonMaster?.story?.convergenceGroups?.find(item=>String(item.id)===String(operation.groupId||""));
      const finalTile=String(outcome.positionTileId||expedition?.currentTileId||expedition?.destinationTileId||operation.destinationTileId||"");
      const memberIds=list(expedition?.memberIds).map(String);
      for(const memberId of memberIds){
        const member=registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId];
        if(!member||(String(member.convergenceGroupId||"")!==String(operation.groupId||"")&&
          String(member.convergenceSupportGroupId||"")!==String(operation.groupId||"")))continue;
        delete member.convergenceGroupId;
        delete member.convergenceSupportGroupId;
        delete member.convergenceRallyGroupId;
        const alive=livingTargetRecord(member);
        member.availableForAdventure=alive;
        const party=registry?.parties?.[String(member.partyId||"")];
        if(party){
          if(finalTile){party.worldTileId=finalTile;party.lastWorldTileId=finalTile;}
          if(party.worldRaidOperationId===String(operation.id)||
            String(party.worldRaidOperationId||"").startsWith("convergence-rally:")){
            party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
          }
          party.nextWorldDecisionDay=day+7;
          schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        }
        if(finalTile)member.worldTileId=finalTile;
      }
      if(group){
        group.status=success?"completed":"ready";group.expeditionId=null;group.operationId=null;
        group.lastOperationId=String(operation.id);group.lastOutcome=String(outcome.outcome||"");
        group.lastBattleDay=day;group.updatedDay=day;group.assembledAtTileId=finalTile||group.assembledAtTileId;
        group.nextDispatchDay=success?0:day+14;
        group.history=Array.isArray(group.history)?group.history:[];
        group.history.push({day,status:group.status,outcome:group.lastOutcome,success,finalTileId:finalTile});
        if(group.history.length>120)group.history.splice(0,group.history.length-120);
      }
      if(expedition){
        root.WorldExpeditions?.purgeExpeditionEvents?.(world,expedition.id,day);
        expedition.status="archived";expedition.missionStatus=success?"succeeded":"failed";
        expedition.resolvedDay=day;expedition.cleanupDay=day;delete expedition.membersSnapshot;
      }
    }else if(operation.operationType==="divine_agent_raid"){
      const agent=world?.dungeonMaster?.agents?.records?.find(record=>
        record&&String(record.id)===String(operation.agentId||"")&&String(record.expeditionId||"")===String(operation.expeditionId));
      if(agent){
        const deferredTermination=agent.cleanupPending===true||agent.eventUnavailable===true;
        agent.status=deferredTermination?(agent.cleanupTargetStatus==="expired"?"expired":"ended"):(success?"completed":"ended");
        agent.endedDay=day;
        agent.endReason=deferredTermination?(agent.cleanupReason||"Termination completed after authoritative world-battle settlement.")
          :"temporary_world_battle_settled";
        agent.cleanupPending=false;agent.eventUnavailable=false;
        delete agent.cleanupTargetStatus;delete agent.cleanupRequestedDay;
        delete agent.cleanupReason;delete agent.cleanupAdapterReason;delete agent.roster;
      }
      if(expedition){
        root.WorldExpeditions?.purgeExpeditionEvents?.(world,expedition.id,day);
        expedition.status="archived";expedition.missionStatus=success?"succeeded":"failed";
        expedition.resolvedDay=day;expedition.cleanupDay=day;
        delete expedition.membersSnapshot;
      }
    }else if(expedition){
      expedition.status="arrived";expedition.missionStatus=operation.warId?"returned":(success?"succeeded":"failed");expedition.resolvedDay=day;
    }
    if(outcome.battleReport)operation.battleReport=clone(outcome.battleReport);
    operation.status="resolved";operation.success=success;operation.resolvedDay=day;operation.outcome=String(outcome.outcome|| (success?"success":"failure"));
    logEvent(state,engineState,day,"operation_resolved",(party?.name||"An expedition")+" "+(success?"completed":"failed")+" its "+String(operation.mission||"world")+" operation.",{partyId:party?.id||null,operationId:operation.id,mission:operation.mission,success,battleReport:outcome.battleReport||null});
    return clone(operation);
  }
  function countryWantsToJoinVengeance(engineState,host,candidate){
    if(!host||!candidate||String(host.id)===String(candidate.id))return false;
    if(!list(host.neighborIds).map(String).includes(String(candidate.id)))return false;
    const hostRecord=countryOrderRecord(engineState,host),candidateRecord=countryOrderRecord(engineState,candidate);
    const hostRelation=String(hostRecord?.relationships?.[String(candidate.name||candidate.id)]||"").toLowerCase();
    const candidateRelation=String(candidateRecord?.relationships?.[String(host.name||host.id)]||"").toLowerCase();
    const allied=new Set(["friendly","cooperative","allied"]);
    if(!allied.has(hostRelation)||!allied.has(candidateRelation))return false;
    const leader=candidateRecord?.leaderId?memberById(registryOf(engineState),candidateRecord.leaderId):countryLeader(registryOf(engineState),candidate);
    const goals=[leader?.nationalLeadership?.primaryGoal,...list(leader?.nationalLeadership?.secondaryGoals)];
    return number(leader?.nationalLeadership?.traits?.aggression,50)>=55||
      goals.some(goal=>["contain_chaos","preserve_order","secure_borders"].includes(goal))||
      number(candidate.reputation,50)>=75;
  }
  function rivalDemonLordMilitaryPower(lord){
    const rankValue={F:1,E:2,D:3,C:5,B:8,A:13,S:21};
    // March snapshots may project the same stack in both members and armies.stacks.
    // Score each canonical member once so an actor does not appear stronger merely
    // because its scheduler snapshot contains both representations.
    const roster=new Map();
    for(const unit of [...list(lord?.members||lord?.army),...list(lord?.vassals),...list(lord?.armies?.stacks||lord?.stacks)]){
      if(!unit)continue;
      const id=String(unit.id||"");
      if(id)roster.set(id,unit);
      else roster.set("anonymous:"+roster.size,unit);
    }
    const memberPower=[...roster.values()].filter(unit=>
      !["dead","defeated","captured","inactive","released","absorbed","imprisoned"].includes(String(unit.status||"active").toLowerCase())&&
      number(unit.hp,1)>0&&number(unit.count,1)>0
    ).reduce((sum,unit)=>{
      const rank=rankValue[String(unit.overallRank||unit.rank||"F").toUpperCase()]||1;
      const level=Math.max(1,number(unit.level,1));
      const count=Math.max(1,number(unit.count,1));
      const isDemonLord=unit.isDemonLord===true||unit._raidMemberType==="demon_lord";
      const isVassal=unit.isVassal===true||unit._raidMemberType==="vassal";
      const base=4+rank*3+level*.35;
      return sum+(!isDemonLord&&!isVassal?base*Math.sqrt(count):base);
    },0);
    const rank=rankValue[String(lord?.rank||"E").toUpperCase()]||2;
    return Math.max(1,memberPower+rank*4+Math.max(1,number(lord?.level,1))*.75);
  }
  function rivalDemonLordWarOpportunityScore(world,tiles,attacker,target,day=1){
    const targetTerritories=[...new Set(list(target?.territoryIds).map(String).concat(target?.tileId?[String(target.tileId)]:[]))];
    const origin=String(attacker?.tileId||list(attacker?.territoryIds)[0]||"");
    const destination=String(target?.tileId||targetTerritories[0]||"");
    const measuredDistance=estimateDistance(world,tiles,origin,destination,{});
    const distance=Number.isFinite(measuredDistance)?Math.max(0,measuredDistance):1;
    const attackerPower=rivalDemonLordMilitaryPower(attacker),targetPower=rivalDemonLordMilitaryPower(target);
    const strengthRatio=attackerPower/Math.max(1,targetPower);
    const vulnerability=clamp(.45+strengthRatio*.42,.25,2.4);
    const criticalTiles=targetTerritories.filter(tileId=>
      ["city","port","castle","capital"].includes(String(world?.tileSets?.[tileId]||"").toLowerCase())).length;
    const holdingValue=1+Math.log2(1+targetTerritories.length)*.16+criticalTiles*.12+
      Math.max(0,number(target?.level,1)-number(attacker?.level,1))*.012;
    const actorTargetKey=String(attacker?.id||"")+"::"+String(target?.id||"");
    const targetActorKey=String(target?.id||"")+"::"+String(attacker?.id||"");
    const relation=attacker?.relationships?.[actorTargetKey]||
      attacker?.relationships?.[targetActorKey]||
      attacker?.relationships?.[String(target?.id)]||
      attacker?.relationships?.[String(target?.name)]||
      attacker?.diplomacy?.relationships?.[actorTargetKey]||
      attacker?.diplomacy?.relationships?.[String(target?.id)]||{};
    const fearMap=world?.diplomacy?.fearRelations||world?.dungeonState?.world?.diplomacy?.fearRelations||{};
    const trust=clamp(number(relation.trust??relation.Trust,50),0,100);
    const fear=clamp(number(relation.fear??relation.Fear??
      attacker?.fearRelations?.[actorTargetKey]??fearMap[actorTargetKey]??fearMap[targetActorKey],0),0,100);
    const hostility=clamp(1+(fear-trust)*.002,.72,1.28);
    const style=String(attacker?.playstyle?.id||attacker?.playstyleId||"");
    const preferred=list(attacker?.playstyle?.preferredActions).map(String);
    const analysesOpportunity=style==="intel_broker"||preferred.includes("war_opportunity_analysis");
    const seeksExpansion=style==="intel_broker"||preferred.includes("opportunistic_expansion");
    const preference=(analysesOpportunity?1.12:1)*(seeksExpansion?1.12+.12*Math.min(1,strengthRatio/2):1);
    const proximity=1/(1+distance*.055);
    const divineObjectiveBias=root.DungeonMasterAgentSystem?.getMissionBias?.(
      world,"rival",String(attacker?.id||""),"divine_war",day
    )||1;
    return Math.max(.01,vulnerability*holdingValue*hostility*preference*proximity*divineObjectiveBias);
  }
  function processRivalDivineWarDeclarations(world,engineState,state,day,rivalDemonLordIds=null,tiles=null){
    if(!warManagement)return [];
    const currentTurn=Math.max(1,Math.floor(number(day,1)*3));
    const dueRivalIds=Array.isArray(rivalDemonLordIds)?new Set(rivalDemonLordIds.map(String)):null;
    const allRivals=list(state.rivalDemonLords).filter(Boolean);
    const decisionRivals=dueRivalIds
      ?allRivals.filter(lord=>dueRivalIds.has(String(lord.id||"")))
      :allRivals;
    const countries=Object.values(registryOf(engineState)?.countries||{}),declared=[];
    const activeRival=(lord)=>lord&&
      !["dead","inactive","vassalized","surrendered"].includes(String(lord.status||"active").toLowerCase())&&
      number(lord.hp,number(lord.maxHp,1))>0&&
      [...new Set(list(lord.territoryIds).map(String).concat(lord.tileId?[String(lord.tileId)]:[]))].length>0;
    const eligibleActors=decisionRivals.filter(lord=>activeRival(lord)&&Number(lord.level)>=10&&
      !warManagement.activeWarsForLord(world,lord.id,currentTurn).length&&
      currentTurn>Math.max(Number(lord.divineWarCooldownUntilTurn)||0,Number(world?.wars?.declarationCooldowns?.[String(lord.id)])||0));
    for(const lord of eligibleActors){
      if(warManagement.activeWarsForLord(world,lord.id,currentTurn).length)continue;
      const aggression=clamp(number(lord.nationalLeadership?.traits?.aggression,50),0,100);
      const ambition=clamp(number(lord.nationalLeadership?.traits?.ambition,50),0,100);
      const chance=.002+aggression*.00016+ambition*.00008;
      if(roll(world,String(lord.id)+"|divine-war-decision",day)>=chance)continue;
      const humanTargets=countries.filter(country=>country&&String(country.factionAlignment||"").toLowerCase()!=="chaos"&&
        list(country.territoryIds).length>0);
      // The actor must be due for its own decision, but valid targets come from the
      // complete registered world population, including other cohorts.
      const rivalTargets=allRivals.filter(other=>activeRival(other)&&String(other.id)!==String(lord.id)&&
        !warManagement.activeWarsForLord(world,other.id,currentTurn).length&&
        !warManagement.isProtectedFromOutside(world,{type:"demon_lord",id:String(other.id)},currentTurn))
        .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
      const style=String(lord.playstyle?.id||lord.playstyleId||"");
      const preferred=list(lord.playstyle?.preferredActions).map(String);
      const opportunityFocused=style==="intel_broker"||
        preferred.includes("opportunistic_expansion")||preferred.includes("war_opportunity_analysis");
      const rivalTargetChance=opportunityFocused?Math.max(.24,.2+ambition*.0015):
        (aggression>=82?.35:ambition>=85?.12:.06);
      const objective=lord.dungeonMasterObjective;
      const objectiveTargetId=objective&&objective.source==="dungeon_master"&&objective.mission==="divine_war"&&
        day>=number(objective.startDay,1)&&day<=number(objective.endDay,0)
        ?String(objective.targetDemonLordId||objective.targetId||""):"";
      const playerTarget=objectiveTargetId==="player"?engineState?.player:null;
      const playerTargetLiving=!!playerTarget&&
        !["dead","inactive","surrendered"].includes(String(playerTarget.status||"active").toLowerCase())&&
        number(playerTarget.hp,number(playerTarget.maxHp,1))>0&&
        !warManagement.activeWarsForLord(world,"player",currentTurn).length&&
        !warManagement.isProtectedFromOutside(world,{type:"demon_lord",id:"player"},currentTurn);
      const objectiveTarget=objectiveTargetId==="player"
        ?(playerTargetLiving?{...playerTarget,id:"player"}:null)
        :objectiveTargetId?rivalTargets.find(target=>String(target.id)===objectiveTargetId):null;
      if(objectiveTargetId&&!objectiveTarget)continue;
      const preferDemonLord=!!objectiveTarget||(rivalTargets.length>0&&
        (humanTargets.length===0||roll(world,String(lord.id)+"|war-target-kind",day)<rivalTargetChance));
      let selected=null,targetType=null;
      if(objectiveTarget){
        selected=objectiveTarget;targetType="demon_lord";
      }else if(preferDemonLord){
        const scored=rivalTargets.map(target=>({target,score:rivalDemonLordWarOpportunityScore(world,tiles,lord,target,day)}));
        const total=scored.reduce((sum,item)=>sum+item.score,0);
        let pick=roll(world,String(lord.id)+"|war-target",day)*total;
        selected=scored.find(item=>(pick-=item.score)<=0)?.target||scored[scored.length-1]?.target||null;
        targetType="demon_lord";
      }else if(humanTargets.length){
        selected=humanTargets[Math.floor(roll(world,String(lord.id)+"|war-target",day)*humanTargets.length)]||null;
        targetType="human_country";
      }else if(rivalTargets.length){
        selected=rivalTargets[Math.floor(roll(world,String(lord.id)+"|war-target",day)*rivalTargets.length)]||null;
        targetType="demon_lord";
      }
      if(!selected||!targetType)continue;
      try{
        const record=warManagement.declareDemonLordWar(world,{
          turn:currentTurn,declaringLord:lord,targetType,target:{id:selected.id}
        });
        lord.lastDivineWarDeclarationTurn=currentTurn;
        declared.push({warId:record.id,lordId:String(lord.id),targetType,targetId:String(selected.id)});
        logEvent(world.expeditions?.scheduler,engineState,day,"divine_war_declared",
          lord.name+" invoked the Evil God's divine war against "+(selected.name||selected.id)+".",
          {warId:record.id,demonLordId:lord.id,targetId:selected.id,targetType});
      }catch(error){
        appendHistory(ensure(world,currentTurn),{day,type:"divine_war_declaration_failed",lordId:lord.id,error:String(error?.message||error)});
      }
    }
    return declared;
  }

  function processRivalDivineWarCampaigns(world,tiles,engineState,state,day,options={}){
    if(!warManagement)return [];
    const registry=registryOf(engineState),currentTurn=Math.max(1,Math.floor(number(options.globalTurn,day*3)));
    const deployed=[];
    const wars=Object.values(warManagement.ensure(world,currentTurn).records).filter(war=>
      war&&war.status==="active"&&war.divine&&
      (war.kind==="divine_demon_lord"||war.kind==="divine_human_country"));
    const dispatch=options.dispatchNPC||(root.FantasyWorldExpeditions?.dispatchNpcExpedition);
    if(typeof dispatch!=="function")return deployed;
    for(const war of wars){
      for(const side of ["attacker","defender"]){
        const seat=war[side];
        if(seat?.type==="human_country"&&war.kind==="divine_human_country"){
          const country=registry?.countries?.[String(seat.countryId)];
          const enemySeat=war[side==="attacker"?"defender":"attacker"];
          const targetLordId=String(enemySeat?.demonLordId||"");
          const targetLord=targetLordId==="player"?(engineState?.player||null):
            state.rivalDemonLords.find(item=>String(item.id)===targetLordId&&
              !["dead","vassalized","surrendered"].includes(String(item.status||"active").toLowerCase()));
          if(!country||!targetLord)continue;
          const territories=[...new Set(list(targetLord.territoryIds).map(String).concat(
            targetLord.tileId?[String(targetLord.tileId)]:[]))];
          const targets=[];
          for(const tileId of territories){
            const existing=state.dungeonSites.find(site=>String(site.tileId)===tileId&&
              String(site.ownerDemonLordId||"")===targetLordId);
            targets.push(existing||{
              id:"divine-war-defence-site-"+targetLordId+"-"+tileId,
              tileId,name:(targetLord.name||"Demon Lord")+" Territory",
              ownerDemonLordId:targetLordId,ownerCountryId:targetLord.countryId||null,
              ownerFaction:"chaos",rank:targetLord.rank||"E",resourceImpact:100,
              xpZone:false,lootPotential:20,publicKnowledge:true
            });
          }
          if(!targets.length)continue;
          const activeTargets=new Set(Object.values(state.pendingOperations||{})
            .filter(operation=>operation?.warId===war.id&&operation.warSide===side&&operation.status==="in_transit")
            .map(operation=>String(operation.destinationTileId||"")));
          const parties=availableParties(registry,country).sort((a,b)=>
            partyRankScore(b,registry)-partyRankScore(a,registry)||warPartyPower(registry,b)-warPartyPower(registry,a));
          for(const party of parties){
            const guildReserved=state.requests.some(request=>request.mission==="war_recruitment"&&
              String(request.warId)===String(war.id)&&String(request.warSide)===String(side)&&
              ["open","offered","accepted"].includes(String(request.status))&&day<=number(request.expiresDay)&&
              list(request.eligiblePartyIds).map(String).includes(String(party.id)));
            if(guildReserved)continue;
            if(!warManagement.canDeployWarParty(world,war.id,side,currentTurn))break;
            if(!partyAvailable(registry,party))continue;
            ensureParty(party,day);
            const participation=countryWarParticipation(country,party,war,day,world,engineState);
            if(participation==="refused"||participation==="fled")continue;
            const origin=partyOrigin(world,party,country,options);
            if(!origin)continue;
            const ranked=targets.map(site=>({
              site,load:activeTargets.has(String(site.tileId))?1:0,
              distance:estimateDistance(world,tiles,origin,site.tileId,options)
            })).filter(item=>Number.isFinite(item.distance))
              .sort((a,b)=>a.load-b.load||a.distance-b.distance||String(a.site.tileId).localeCompare(String(b.site.tileId)));
            const target=ranked[0]?.site;
            if(!target)continue;
            const expedition=dispatchParty(world,engineState,state,country,party,{
              mission:"war_attack",targetSite:target,targetCountryId:target.ownerCountryId||null,
              targetDemonLordId:targetLordId
                ?targetLordId:null,warId:war.id,warSide:side
            },day,options);
            if(!expedition?.id)continue;
            war.partyIdsBySide[side]=list(war.partyIdsBySide?.[side]);
            if(!war.partyIdsBySide[side].includes(String(expedition.id)))war.partyIdsBySide[side].push(String(expedition.id));
            activeTargets.add(String(target.tileId));
            deployed.push({warId:war.id,countryId:String(country.id),side,partyId:String(party.id),
              expeditionId:expedition.id,targetTileId:String(target.tileId)});
            logEvent(state,engineState,day,"divine_war_defence_dispatched",
              (party.name||"A defending adventurer party")+" deployed to defend "+country.name+" from the divine war.",
              {warId:war.id,countryId:country.id,side,partyId:party.id,
                targetDemonLordId:targetLordId,targetTileId:target.tileId,expeditionId:expedition.id});
          }
          continue;
        }
        if(seat?.type!=="demon_lord")continue;
        const rival=state.rivalDemonLords.find(item=>String(item.id)===String(seat.demonLordId)&&
          !["dead","vassalized","surrendered"].includes(String(item.status||"active").toLowerCase()));
        if(!rival||!list(rival.members||rival.army).length)continue;
        const opponentSide=side==="attacker"?"defender":"attacker";
        const opponent=war[opponentSide];
        let targets=[];
        if(opponent?.type==="demon_lord"){
          const opponentLord=String(opponent.demonLordId)==="player"
            ?(engineState?.player||engineState?.demonLord||null)
            :state.rivalDemonLords.find(item=>String(item.id)===String(opponent.demonLordId));
          const territories=[...new Set(list(opponentLord?.territoryIds).map(String).concat(
            opponentLord?.tileId?[String(opponentLord.tileId)]:[]))];
          for(const tileId of territories){
            const existing=state.dungeonSites.find(site=>String(site.tileId)===tileId&&
              String(site.ownerDemonLordId||"")===String(opponent.demonLordId));
            targets.push(existing||{
              id:"divine-war-site-"+String(opponent.demonLordId)+"-"+tileId,
              tileId,name:(opponentLord?.name||"Demon Lord")+" Territory",
              ownerDemonLordId:String(opponent.demonLordId),ownerCountryId:opponentLord?.countryId||null,
              ownerFaction:"chaos",rank:opponentLord?.rank||"E",resourceImpact:100,
              xpZone:false,lootPotential:25,publicKnowledge:true
            });
          }
        }else if(opponent?.type==="human_country"){
          const country=registry?.countries?.[String(opponent.countryId)];
          if(country){
            targets=countryWarTargetTiles(world,country).map(tileId=>({
              id:"divine-war-country-site-"+String(country.id)+"-"+String(tileId),
              tileId:String(tileId),name:String(world?.tileSets?.[tileId]||"Settlement").replace(/_/g," "),
              ownerCountryId:String(country.id),ownerFaction:countryFaction(country),
              rank:"E",resourceImpact:100,xpZone:false,lootPotential:20,publicKnowledge:true
            }));
          }
        }
        if(!targets.length)continue;
        const assignments=assignRivalDemonLordPartyMembers(world,rival,10);
        const activeMemberIds=new Set(rivalExpeditions(world,rival.id)
          .filter(expedition=>String(expedition.warId||"")!==String(war.id)&&
            ["in_transit","encounter","arrived"].includes(String(expedition.status||""))&&
            String(expedition.missionStatus||"")!=="returned")
          .flatMap(expedition=>list(expedition.memberIds).map(String)));
        const activeTargets=new Set(Object.values(state.pendingOperations||{})
          .filter(operation=>operation?.warId===war.id&&operation.status==="in_transit")
          .map(operation=>String(operation.destinationTileId||"")));
        for(let slot=1;slot<=10;slot++){
          if(!warManagement.canDeployWarParty(world,war.id,side,currentTurn))break;
          const members=rivalPartyMembers(rival,slot,assignments)
            .filter(member=>!activeMemberIds.has(String(member?.id||"")));
          if(!members.length)continue;
          const prior=Object.values(world?.expeditions?.parties||{}).filter(expedition=>
            String(expedition.warId||"")===String(war.id)&&
            String(expedition.demonLordId||"")===String(rival.id)&&
            Number(expedition.raidPartySlot)===slot&&
            ["in_transit","encounter","arrived"].includes(String(expedition.status||""))&&
            String(expedition.missionStatus||"")!=="returned"
          );
          if(prior.length)continue;
          const partyId=rivalPartySlotId(rival.id,slot);
          const previous=Object.values(world?.expeditions?.parties||{}).filter(expedition=>
            String(expedition.partyId||"")===partyId
          ).sort((a,b)=>number(b.createdDay)-number(a.createdDay))[0];
          if(previous&&day<=number(previous.orderLockUntilDay,0))continue;
          const origin=String(previous?.currentTileId||rival.tileId);
          const ranked=targets.map(site=>({
            site,
            load:activeTargets.has(String(site.tileId))?1:0,
            distance:estimateDistance(world,tiles,origin,site.tileId,options)
          })).filter(item=>Number.isFinite(item.distance))
            .sort((a,b)=>a.load-b.load||a.distance-b.distance||String(a.site.tileId).localeCompare(String(b.site.tileId)));
          const target=ranked[0]?.site;
          if(!target)continue;
          try{
            const expedition=dispatch({
              kind:"rival_demon_lord",partyId,demonLordId:String(rival.id),
              raidPartySlot:slot,countryId:rival.countryId||null,faction:rival.faction||"chaos",
              name:(rival.name||"Rival Demon Lord")+" — War Party "+slot,
              originTileId:origin,destinationTileId:String(target.tileId),members,
              day,mission:"rival_attack",warId:war.id,warSide:side,
              hostileToCountryIds:target.ownerCountryId?[String(target.ownerCountryId)]:[]
            });
            if(!expedition?.id)continue;
            const operationId=nextId(state,"world-operation");
            state.pendingOperations[operationId]={
              id:operationId,operationType:"rival_raid",rivalId:String(rival.id),
              partyId,raidPartySlot:slot,expeditionId:expedition.id,mission:"rival_attack",
              targetSiteId:target.id,targetSiteSnapshot:state.dungeonSites.some(site=>String(site.id)===String(target.id))?null:clone(target),
              targetDemonLordId:target.ownerDemonLordId||null,targetCountryId:target.ownerCountryId||null,
              destinationTileId:String(target.tileId),warId:war.id,warSide:side,
              dispatchDay:day,status:"in_transit"
            };
            war.partyIdsBySide[side]=list(war.partyIdsBySide?.[side]);
            if(!war.partyIdsBySide[side].includes(String(expedition.id)))war.partyIdsBySide[side].push(String(expedition.id));
            activeTargets.add(String(target.tileId));
            deployed.push({warId:war.id,lordId:String(rival.id),side,slot,expeditionId:expedition.id,targetTileId:String(target.tileId)});
            logEvent(state,engineState,day,"divine_war_party_dispatched",
              (rival.name||"A rival Demon Lord")+" deployed a war party against "+(target.name||target.tileId)+".",
              {warId:war.id,lordId:rival.id,side,slot,expeditionId:expedition.id,targetTileId:target.tileId});
          }catch(error){
            appendHistory(state,{day,type:"divine_war_dispatch_failed",warId:war.id,lordId:rival.id,side,slot,error:String(error?.message||error)});
          }
        }
      }
    }
    return deployed;
  }

  function declareEligibleVengeanceWars(world,engineState,state,day){
    if(!warManagement||!registryOf(engineState)?.initialized)return [];
    const registry=registryOf(engineState),turn=Math.max(1,Math.floor(Number(day)*3)),declared=[];
    for(const country of Object.values(registry.countries||{})){
      const threat=countryThreatState(ensure(world,turn),country.id);
      const targetId=String(threat.targetDemonLordId||"");
      if(!threat.vengeanceEligible||number(threat.value)<75||!targetId||targetId==="any")continue;
      const target=state.rivalDemonLords.find(lord=>String(lord.id)===targetId&&
        !["dead","vassalized","surrendered"].includes(String(lord.status||"active").toLowerCase())&&list(lord.territoryIds).length>0);
      if(!target)continue;
      const active=Object.values(warManagement.ensure(world,turn).records).some(war=>
        war&&war.status==="active"&&war.kind==="human_vengeance"&&
        String(war.attacker?.countryId)===String(country.id)&&String(war.defender?.demonLordId)===targetId);
      if(active)continue;
      try{
        const record=warManagement.declareHumanWar(world,{
          turn,kind:"human_vengeance",attackingCountry:country,defendingTarget:{id:targetId}
        });
        declared.push({warId:record.id,countryId:String(country.id),targetDemonLordId:targetId});
        logEvent(ensure(world,turn),engineState,day,"vengeance_war_declared",
          country.name+" declared a national Vengeance War against "+target.name+".",
          {warId:record.id,countryId:country.id,targetDemonLordId:targetId});
      }catch(error){
        appendHistory(ensure(world,turn),{day,type:"vengeance_war_declaration_failed",countryId:country.id,targetDemonLordId:targetId,error:String(error?.message||error)});
      }
    }
    return declared;
  }

  function processVengeanceCampaigns(world,tiles,engineState,state,day,options={}){
    if(!warManagement||!registryOf(engineState)?.initialized)return [];
    const registry=registryOf(engineState),dispatched=[];
    const currentTurn=Math.max(1,Math.floor(number(options.globalTurn,day*3)));
    declareEligibleVengeanceWars(world,engineState,state,day);
    const wars=Object.values(warManagement.ensure(world,currentTurn).records).filter(war=>
      war&&war.status==="active"&&war.kind==="human_vengeance");
    for(const war of wars){
      const hostId=String(war.attacker?.countryId||""),targetLordId=String(war.defender?.demonLordId||"");
      const host=registry.countries?.[hostId];
      if(!host||!targetLordId)continue;
      // Invite neighboring countries that have reciprocal friendly/cooperative/allied relations
      // and an independent national reason to eliminate this Demon Lord.
      for(const neighbourId of list(host.neighborIds).map(String)){
        const neighbour=registry.countries?.[neighbourId];
        if(neighbour&&countryWantsToJoinVengeance(engineState,host,neighbour))
          warManagement.addCoalitionCountry(world,war.id,"attacker",neighbourId,currentTurn);
      }
      const alliedCountryIds=list(war.coalition?.attackerCountryIds).map(String);
      const countries=[...new Set([hostId,...alliedCountryIds])].map(countryId=>registry.countries?.[countryId]).filter(Boolean);
      const targetLord=state.rivalDemonLords.find(item=>String(item.id)===targetLordId);
      if(targetLord&&targetLord.status!=="dead"){
        const holdings=[...new Set((list(targetLord.territoryIds).length?targetLord.territoryIds:[targetLord.tileId]).map(String))];
        for(const territoryId of holdings){
          if(!state.dungeonSites.some(site=>String(site.tileId)===territoryId&&String(site.ownerDemonLordId||"")===targetLordId)){
            registerDungeon(world,{
              id:"war-dungeon-"+targetLordId+"-"+territoryId,tileId:territoryId,
              name:targetLord.name+" Territory",ownerCountryId:targetLord.countryId||null,
              ownerFaction:"chaos",ownerDemonLordId:targetLordId,rank:targetLord.rank||"E",
              resourceImpact:100,xpZone:false,lootPotential:25,publicKnowledge:true
            });
          }
        }
      }
      const targetSites=state.dungeonSites.filter(site=>String(site.ownerDemonLordId||"")===targetLordId&&site.tileId);
      const targetTerritoryCount=Math.max(1,number(targetLord?.territoryCount,targetLord?.territoryIds?.length||targetSites.length||1));
      if(war.initialTargetTerritoryCount==null)war.initialTargetTerritoryCount=targetTerritoryCount;
      if(war.initialHostPopulation==null)war.initialHostPopulation=Math.max(1,number(host.startingPopulation,number(host.currentPopulation,1)));
      if(war.initialHostActiveAdventurers==null)war.initialHostActiveAdventurers=Math.max(1,number(host.activeAdventurerCount,0));
      const initialHostPartyCount=Math.max(0,list(host.partyIds).length);
      if(war.initialHostPartyCount==null)war.initialHostPartyCount=initialHostPartyCount;
      let termination=null;
      if(war.defenderEliminated||targetLord?.status==="dead"||number(targetLord?.territoryCount,targetLord?.territoryIds?.length??1)<=0){
        termination="demon_lord_eliminated";
      }else if(war.metrics.territoriesCaptured>=Math.max(1,Math.ceil(war.initialTargetTerritoryCount*0.5))&&
        war.metrics.attackerLosses>=Math.max(5,Math.ceil(war.initialHostActiveAdventurers*0.25))){
        termination="pyrrhic_withdrawal";
      }else if(war.hostForcesWiped===true||
        (war.initialHostPartyCount>0&&number(host.activeAdventurerCount)<=0&&
         !Object.values(world?.expeditions?.parties||{}).some(expedition=>expedition.warId===war.id&&expedition.warSide==="attacker"&&ACTIVE_EXPEDITION_STATUSES.has(String(expedition.status))))){
        termination="national_force_wiped";
      }else if(war.metrics.attackerPopulationLosses>=war.initialHostPopulation*0.25){
        termination="national_casualty_tolerance";
      }else{
        const available=availableParties(registry,host);
        const origin=available.length?partyOrigin(world,available[0],host,options):countryAnchor(host,options);
        const reinforcementDistance=origin&&targetSites.length
          ?Math.min(...targetSites.map(site=>estimateDistance(world,tiles,origin,site.tileId,options)).filter(Number.isFinite))
          :Infinity;
        if(war.metrics.attackerLosses>0&&reinforcementDistance>30)termination="reinforcement_impractical";
        const threat=countryThreatState(state,hostId);
        const greaterThreat=number(threat.value)>=85&&String(threat.targetDemonLordId||"")!==targetLordId;
        const overlappingWar=Object.values(warManagement.ensure(world,day*3).records).some(other=>
          other&&other.id!==war.id&&other.status==="active"&&(
            String(other.attacker?.countryId||"")===hostId||String(other.defender?.countryId||"")===hostId));
        if(greaterThreat||overlappingWar)termination="reprioritized_greater_threat";
      }
      if(termination){
        if(termination==="national_casualty_tolerance"){
          for(const allyId of list(war.coalition?.attackerCountryIds).map(String)){
            if(allyId===hostId)continue;
            const ally=registry.countries?.[allyId];if(ally)adjustReputation(ally,"reputation",5);
          }
        }
        war.terminationReason=termination;
        warManagement.settleWar(world,war,currentTurn,{result:termination,force:true});
        logEvent(state,engineState,day,"vengeance_war_ended","The Vengeance campaign ended: "+termination.replace(/_/g," ")+".",{warId:war.id,countryId:hostId,targetDemonLordId:targetLordId});
        continue;
      }
      if(!targetSites.length){
        if(targetLord&&targetLord.status!=="dead")continue;
        warManagement.settleWar(world,war,currentTurn,{result:"demon_lord_eliminated",force:true});
        continue;
      }
      const targetLoad=new Map();
      for(const operation of Object.values(state.pendingOperations||{})){
        if(operation?.warId!==war.id||operation.status!=="in_transit")continue;
        const key=String(operation.targetSiteId||"");
        if(key)targetLoad.set(key,(targetLoad.get(key)||0)+1);
      }
      for(const country of countries){
        const parties=availableParties(registry,country).sort((a,b)=>
          partyRankScore(b,registry)-partyRankScore(a,registry)||partyMorality(registry,b)-partyMorality(registry,a));
        for(const party of parties){
          const guildReserved=state.requests.some(request=>request.mission==="war_recruitment"&&
            String(request.warId)===String(war.id)&&String(request.warSide)==="attacker"&&
            ["open","offered","accepted"].includes(String(request.status))&&day<=number(request.expiresDay)&&
            list(request.eligiblePartyIds).map(String).includes(String(party.id)));
          if(guildReserved)continue;
          if(!warManagement.canDeployWarParty(world,war.id,"attacker",currentTurn))break;
          ensureParty(party,day);
          party.warParticipation=object(party.warParticipation);
          const participation=party.warParticipation[war.id];
          if(participation==="refused")continue;
          if(!participation){
            const morality=partyMorality(registry,party),traits=leaderTraits(registry,country);
            const willingness=country.id===host.id?0.72:0.58;
            const chance=clamp(willingness+(morality-50)*0.002+(traits.loyalty-50)*0.0015-
              Math.max(0,50-number(party.infamy))*0.0005,0.15,0.92);
            if(roll(world,war.id+"|participate|"+party.id,day)>=chance){
              party.warParticipation[war.id]="refused";
              party.infamy=clamp(number(party.infamy)+20,0,100);
              adjustReputation(party,"reputation",-20);
              logEvent(state,engineState,day,"war_participation_refused",party.name+" refused "+country.name+"'s Vengeance War and suffered severe infamy and reputation penalties.",
                {warId:war.id,countryId:country.id,partyId:party.id});
              continue;
            }
            party.warParticipation[war.id]="volunteer";
          }
          const origin=partyOrigin(world,party,country,options);
          if(!origin)continue;
          const ranked=targetSites.map(site=>({site,distance:estimateDistance(world,tiles,origin,site.tileId,options),
            load:targetLoad.get(String(site.id))||0})).filter(item=>Number.isFinite(item.distance))
            .sort((a,b)=>a.load-b.load||a.distance-b.distance||String(a.site.id).localeCompare(String(b.site.id)));
          const target=ranked[0]?.site;
          if(!target)continue;
          const expedition=dispatchParty(world,engineState,state,country,party,{
            mission:"vengeance",targetSite:target,targetDemonLordId:targetLordId,
            targetCountryId:target.ownerCountryId||null,warId:war.id,warSide:"attacker"
          },day,{...options,warDispatch:true});
          if(!expedition)continue;
          if(!list(war.partyIdsBySide?.attacker).includes(String(expedition.id)))war.partyIdsBySide.attacker.push(String(expedition.id));
          targetLoad.set(String(target.id),(targetLoad.get(String(target.id))||0)+1);
          dispatched.push({warId:war.id,expeditionId:expedition.id,partyId:party.id,countryId:country.id,targetSiteId:target.id});
        }
      }
    }
    return dispatched;
  }
  function countryWarTargetTiles(world, country) {
    const atlas=world?.countries?.territoryCountry||{};
    const owned=list(country?.territoryIds).map(String);
    const critical=new Set(["city","town","port","castle","capital"]);
    const targets=owned.filter(tileId=>critical.has(String(world?.tileSets?.[tileId]||"").toLowerCase())&&
      String(atlas[tileId]||country?.id)===String(country?.id));
    const capital=String(country?.capitalTerritoryId||country?.capitalTileId||country?.capitalId||"");
    if(capital&&owned.includes(capital)&&!targets.includes(capital))targets.unshift(capital);
    return targets.length?targets:owned;
  }
  function warPartyPower(registry,party){
    const members=partyMembers(registry,party);
    return members.reduce((sum,member)=>sum+
      4+partyRankScore({rank:member.overallRank||member.rank},registry)*3+
      Math.max(1,number(member.level,1))*0.35,0);
  }
  function countryWarParticipation(country,party,war,day,world,engineState){
    party.warParticipation=object(party.warParticipation);
    const existing=party.warParticipation[war.id];
    if(existing==="refused"||existing==="fled")return existing;
    if(existing==="volunteer"||existing==="conscripted")return existing;
    const force=country.forcedConscription===true||number(country.infamy)>=60||number(country.reputation,50)<=20;
    if(force){
      party.warParticipation[war.id]="conscripted";
      country.forcedConscriptionCount=Math.max(0,Math.floor(number(country.forcedConscriptionCount)))+1;
      logEvent(world.expeditions.scheduler,engineState,day,"war_party_conscripted",party.name+" was forcibly conscripted by "+country.name+".",{warId:war.id,countryId:country.id,partyId:party.id});
      return "conscripted";
    }
    const morality=partyMorality(registryOf(engineState),party),traits=leaderTraits(registryOf(engineState),country);
    const chance=clamp(0.48+(number(country.reputation,50)-50)*0.002+
      (morality-50)*0.002+(number(traits.loyalty,50)-50)*0.001,0.1,0.9);
    if(roll(world,war.id+"|human-war-participation|"+party.id,day)>=chance){
      party.warParticipation[war.id]="refused";
      return "refused";
    }
    party.warParticipation[war.id]="volunteer";
    if(!list(party.warInfamyAppliedTo).includes(war.id)){
      party.infamy=clamp(number(party.infamy)+15,0,100);
      adjustReputation(party,"reputation",-10);
      party.warInfamyAppliedTo=list(party.warInfamyAppliedTo);
      party.warInfamyAppliedTo.push(war.id);
    }
    return "volunteer";
  }
  function applyHumanWarCountryPenalties(war,engineState,state,day){
    if(war.diplomacyPenaltiesApplied)return;
    const registry=registryOf(engineState);
    for(const countryId of [war.attacker?.countryId,war.defender?.countryId].filter(Boolean)){
      const country=registry?.countries?.[String(countryId)];
      if(!country)continue;
      country.infamy=clamp(number(country.infamy)+20,0,100);
      adjustReputation(country,"reputation",-15);
      country.lastHumanWarDeclarationDay=day;
      for(const other of Object.values(registry.countries||{})){
        if(!other||String(other.id)===String(country.id))continue;
        const otherRecord=countryOrderRecord(engineState,other);
        if(otherRecord){
          otherRecord.relationships=object(otherRecord.relationships);
          const name=String(country.name||country.id);
          const current=String(otherRecord.relationships[name]||otherRecord.relationship||"neutral").toLowerCase();
          if(current==="allied"||current==="friendly"||current==="cooperative")otherRecord.relationships[name]="neutral";
          else if(current==="neutral")otherRecord.relationships[name]="unfriendly";
        }
      }
      logEvent(state,engineState,day,"human_country_war_penalty",country.name+" suffered major diplomatic infamy for participating in a human war.",{warId:war.id,countryId:country.id});
    }
    war.diplomacyPenaltiesApplied=true;
  }
  function processHumanHumanWarDeclarations(world,engineState,state,day){
    if(!warManagement||!registryOf(engineState)?.initialized)return [];
    const registry=registryOf(engineState),turn=Math.max(1,Math.floor(Number(day)*3)),declared=[];
    const activeWars=Object.values(warManagement.ensure(world,turn).records).filter(war=>
      war&&war.status==="active"&&war.kind==="human_human");
    const countries=Object.values(registry.countries||{}).filter(Boolean)
      .sort((a,b)=>String(a.id).localeCompare(String(b.id)));
    const activeCountryIds=new Set(activeWars.flatMap(war=>[String(war.attacker?.countryId||""),String(war.defender?.countryId||"")]));
    for(const country of countries){
      if(activeCountryIds.has(String(country.id)))continue;
      const leader=countryLeader(registry,country),traits=leaderTraits(registry,country);
      const neighbours=list(country.neighborIds).map(String).sort();
      for(const neighbourId of neighbours){
        if(String(country.id).localeCompare(neighbourId)>=0)continue;
        const target=registry.countries?.[neighbourId];
        if(!target)continue;
        if(activeWars.some(war=>
          [String(war.attacker?.countryId||""),String(war.defender?.countryId||"")].includes(String(country.id))&&
          [String(war.attacker?.countryId||""),String(war.defender?.countryId||"")].includes(neighbourId)))continue;
        const sourceRecord=countryOrderRecord(engineState,country),targetRecord=countryOrderRecord(engineState,target);
        const forward=String(sourceRecord?.relationships?.[String(target.name||target.id)]||sourceRecord?.relationship||"neutral").toLowerCase();
        const reverse=String(targetRecord?.relationships?.[String(country.name||country.id)]||targetRecord?.relationship||"neutral").toLowerCase();
        const hostile=new Set(["hostile","at_war"]).has(forward)||new Set(["hostile","at_war"]).has(reverse);
        const unfriendly=forward==="unfriendly"||reverse==="unfriendly";
        const targetAlreadyBusy=activeWars.some(war=>
          String(war.attacker?.countryId||"")===neighbourId||String(war.defender?.countryId||"")===neighbourId);
        const populationRatio=number(target.currentPopulation,1)/Math.max(1,number(country.currentPopulation,1));
        const opportunistic=(populationRatio<=0.62||targetAlreadyBusy)&&traits.aggression>=72&&traits.ambition>=65;
        if(!hostile&&!unfriendly&&!opportunistic)continue;
        const base=hostile?0.002:unfriendly?0.001:0.0005;
        const chance=clamp(base+traits.aggression*0.00011+traits.ambition*0.00008,0.001,0.024);
        if(roll(world,String(country.id)+"|human-war-decision|"+neighbourId,day)>=chance)continue;
        try{
          const record=warManagement.declareHumanWar(world,{
            turn,kind:"human_human",attackingCountry:country,defendingTarget:target
          });
          declared.push({warId:record.id,attackingCountryId:String(country.id),defendingCountryId:neighbourId});
          logEvent(state,engineState,day,"human_war_declared",
            country.name+" declared war on "+target.name+".",
            {warId:record.id,attackingCountryId:country.id,defendingCountryId:target.id,reason:hostile?"hostile_relations":unfriendly?"unfriendly_relations":"opportunistic_expansion"});
          activeCountryIds.add(String(country.id));activeCountryIds.add(neighbourId);
          break;
        }catch(error){
          appendHistory(state,{day,type:"human_war_declaration_failed",countryId:country.id,targetCountryId:neighbourId,error:String(error?.message||error)});
        }
      }
    }
    return declared;
  }

  function processGuildWarRecruitmentContracts(world,tiles,engineState,state,day,options={}){
    if(!warManagement||!registryOf(engineState)?.initialized)return [];
    const registry=registryOf(engineState),turn=Math.max(1,Math.floor(number(options.globalTurn,day*3))),created=[];
    const wars=Object.values(warManagement.ensure(world,turn).records||{}).filter(war=>
      war&&war.status==="active"&&turn>number(war.graceUntilTurn));
    for(const war of wars){
      for(const country of Object.values(registry.countries||{})){
        if(!country)continue;
        const side=warManagement.sideForParticipant(war,{type:"human_country",id:String(country.id)});
        if(!side||!warManagement.canDeployWarParty(world,war.id,side,turn))continue;
        const hasContract=state.requests.some(request=>String(request.countryId)===String(country.id)&&
          String(request.warId)===String(war.id)&&request.mission==="war_recruitment"&&
          ["open","offered","accepted","declined"].includes(String(request.status)));
        if(hasContract)continue;
        const enemySide=side==="attacker"?"defender":"attacker",enemySeat=war[enemySide];
        let enemyCountry=null,enemyLord=null,targetTiles=[];
        if(enemySeat?.type==="human_country"){
          enemyCountry=registry.countries?.[String(enemySeat.countryId)]||null;
          if(enemyCountry)targetTiles=countryWarTargetTiles(world,enemyCountry);
        }else if(enemySeat?.type==="demon_lord"){
          const lordId=String(enemySeat.demonLordId||"");
          enemyLord=state.rivalDemonLords.find(item=>String(item.id)===lordId)||(lordId==="player"?engineState.player:null);
          targetTiles=[...new Set(list(enemyLord?.territoryIds).map(String).concat(
            enemyLord?.tileId?[String(enemyLord.tileId)]:enemyLord?.homeTerritoryId?[String(enemyLord.homeTerritoryId)]:[]
          ))];
        }else{
          const coalitionIds=list(war.coalition?.[enemySide+"CountryIds"]).map(String);
          enemyCountry=coalitionIds.map(id=>registry.countries?.[id]).find(Boolean)||null;
          if(enemyCountry)targetTiles=countryWarTargetTiles(world,enemyCountry);
        }
        targetTiles=targetTiles.filter(tileId=>world?.tileSets?.[String(tileId)]||
          Object.prototype.hasOwnProperty.call(world?.owners||{},String(tileId))||
          Object.prototype.hasOwnProperty.call(world?.countries?.territoryCountry||{},String(tileId)));
        if(!targetTiles.length)continue;
        const parties=availableParties(registry,country)
          .filter(party=>!["refused","fled"].includes(String(party.warParticipation?.[war.id]||""))&&
            !state.requests.some(request=>request.mission==="war_recruitment"&&
              String(request.warId)===String(war.id)&&String(request.countryId)===String(country.id)&&
              ["open","offered","accepted","declined"].includes(String(request.status))&&
              list(request.eligiblePartyIds).map(String).includes(String(party.id))))
          .sort((a,b)=>partyRankScore(b,registry)-partyRankScore(a,registry)||warPartyPower(registry,b)-warPartyPower(registry,a));
        let posted=false;
        for(const party of parties){
          const origin=partyOrigin(world,party,country,options);
          if(!origin)continue;
          const targets=targetTiles.map(tileId=>({tileId:String(tileId),distance:estimateDistance(world,tiles,origin,tileId,options)}))
            .filter(item=>Number.isFinite(item.distance)&&item.distance>0)
            .sort((a,b)=>a.distance-b.distance||a.tileId.localeCompare(b.tileId));
          const selected=targets[0];if(!selected)continue;
          const targetSite={
            id:"guild-war-target-"+war.id+"-"+selected.tileId,tileId:selected.tileId,
            name:String(world?.tileSets?.[selected.tileId]||"War Territory").replace(/_/g," "),
            ownerCountryId:enemyCountry?.id||enemySeat?.countryId||null,
            ownerDemonLordId:enemyLord?.id||enemySeat?.demonLordId||null,
            ownerFaction:enemyCountry?countryFaction(enemyCountry):(enemyLord?.faction||"chaos"),
            rank:enemyLord?.rank||"E",resourceImpact:100,xpZone:false,lootPotential:0,publicKnowledge:true
          };
          const request=addRequest(world,engineState,state,country,"war_recruitment",{
            site:targetSite,tileId:selected.tileId,countryId:targetSite.ownerCountryId,
            demonLordId:targetSite.ownerDemonLordId,warId:war.id,warSide:side
          },day,{
            type:"offer",urgent:false,warId:war.id,warSide:side,
            eligiblePartyIds:[party.id],preferredPartyId:party.id,
            reason:"Guild-funded recruitment contract for active war "+String(war.id)
          });
          if(!request)continue;
          party.nextWorldDecisionDay=day;schedulePartyDecision(state,party,day);
          created.push({countryId:String(country.id),warId:String(war.id),side,requestId:request.id,partyId:String(party.id)});
          posted=true;break;
        }
        if(posted)continue;
      }
    }
    return created;
  }
  function processHumanHumanWars(world,tiles,engineState,state,day,options={}){
    if(!warManagement||!registryOf(engineState)?.initialized)return [];
    const registry=registryOf(engineState),processed=[];
    const wars=Object.values(warManagement.ensure(world,day*3).records).filter(war=>
      war&&war.status==="active"&&war.kind==="human_human");
    for(const war of wars){
      applyHumanWarCountryPenalties(war,engineState,state,day);
      const sides={
        attacker:{countryId:String(war.attacker?.countryId||""),opponentId:String(war.defender?.countryId||"")},
        defender:{countryId:String(war.defender?.countryId||""),opponentId:String(war.attacker?.countryId||"")}
      };
      const deployed={attacker:[],defender:[]},sideCountries={};
      war.initialTerritoriesBySide=war.initialTerritoriesBySide||{};
      for(const [side,info] of Object.entries(sides)){
        const country=registry.countries?.[info.countryId],enemy=registry.countries?.[info.opponentId];
        if(!country||!enemy)continue;
        sideCountries[side]=country;
        war.initialTerritoriesBySide[side]=war.initialTerritoriesBySide[side]||[...list(country.territoryIds).map(String)];
        const targetTiles=countryWarTargetTiles(world,enemy);
        const parties=list(country.partyIds).map(id=>registry.parties?.[String(id)]).filter(party=>party&&String(party.countryId)===String(country.id))
          .sort((a,b)=>partyRankScore(b,registry)-partyRankScore(a,registry)||warPartyPower(registry,b)-warPartyPower(registry,a));
        for(const party of parties){
          const guildContractReserved=state.requests.some(request=>request.mission==="war_recruitment"&&
            String(request.warId)===String(war.id)&&String(request.warSide)===String(side)&&
            OPEN_REQUEST_STATUSES.has(request.status)&&day<=number(request.expiresDay)&&
            list(request.eligiblePartyIds).map(String).includes(String(party.id)));
          if(guildContractReserved)continue;
          if(!warManagement.canDeployWarParty(world,war.id,side,day*3))break;
          const participation=countryWarParticipation(country,party,war,day,world,engineState);
          if(participation==="refused"||participation==="fled")continue;
          if(!partyAvailable(registry,party))continue;
          const origin=partyOrigin(world,party,country,options);
          if(!origin||!targetTiles.length)continue;
          const loads=targetTiles.map(tileId=>({
            tileId,
            load:Object.values(state.pendingOperations||{}).filter(op=>op?.warId===war.id&&op.warSide===side&&op.status==="in_transit"&&
              String(op.destinationTileId)===String(tileId)).length,
            distance:estimateDistance(world,tiles,origin,tileId,options)
          })).filter(item=>Number.isFinite(item.distance)).sort((a,b)=>a.load-b.load||a.distance-b.distance||a.tileId.localeCompare(b.tileId));
          const target=loads[0];
          if(!target)continue;
          const targetSite={
            id:"human-war-territory-"+target.tileId,tileId:target.tileId,
            name:String(world?.tileSets?.[target.tileId]||"Strategic Territory").replace(/_/g," "),
            ownerCountryId:enemy.id,ownerFaction:countryFaction(enemy),rank:"E",
            resourceImpact:100,xpZone:false,lootPotential:0,publicKnowledge:true
          };
          const expedition=dispatchParty(world,engineState,state,country,party,{
            mission:"war_attack",targetSite,targetCountryId:enemy.id,warId:war.id,warSide:side
          },day,options);
          if(!expedition)continue;
          deployed[side].push({party,power:warPartyPower(registry,party),expedition});
        }
      }
      // Include parties already travelling or engaged in this war, not just parties
      // dispatched during today's scheduling pass.
      for(const side of ["attacker","defender"]){
        for(const expedition of Object.values(world?.expeditions?.parties||{})){
          if(!expedition||String(expedition.warId)!==String(war.id)||String(expedition.warSide)!==side)continue;
          if(!["in_transit","encounter","arrived"].includes(String(expedition.status||""))||String(expedition.missionStatus)==="returned")continue;
          const party=registry.parties?.[String(expedition.partyId||"")];
          if(!party||deployed[side].some(item=>String(item.party.id)===String(party.id)))continue;
          deployed[side].push({party,power:warPartyPower(registry,party),expedition});
        }
      }
      const partiesBySide={attacker:deployed.attacker.map(item=>({power:item.power})),
        defender:deployed.defender.map(item=>({power:item.power}))};
      const scores={};
      for(const side of ["attacker","defender"]){
        const country=sideCountries[side];
        if(!country){scores[side]=0;continue;}
        scores[side]=warManagement.calculateWarSideStrength(country,partiesBySide[side],{});
        war.metrics["strategicScore"+side[0].toUpperCase()+side.slice(1)]=scores[side];
      }
      const sideA=sideCountries.attacker,sideD=sideCountries.defender;
      if(sideA&&sideD&&scores.attacker>0&&scores.defender>0){
        const casualtyA=Math.max(1,Math.floor(Math.min(scores.attacker,scores.defender)*0.001));
        const casualtyD=Math.max(1,Math.floor(Math.min(scores.attacker,scores.defender)*0.001));
        const lossA=warManagement.recordPopulationCasualties(sideA,casualtyA,registry).applied;
        const lossD=warManagement.recordPopulationCasualties(sideD,casualtyD,registry).applied;
        war.metrics.attackerLosses+=lossA;war.metrics.defenderLosses+=lossD;
        war.metrics.attackerPopulationLosses+=lossA;war.metrics.defenderPopulationLosses+=lossD;
        // Periodic territorial engagements happen only at strategic settlements.
        if(day-number(war.lastTerritorialBattleDay,war.declaredDay)>=10){
          const stronger=scores.attacker>=scores.defender?"attacker":"defender";
          const ratio=Math.max(scores.attacker,scores.defender)/Math.max(1,Math.min(scores.attacker,scores.defender));
          if(ratio>=1.12){
            const winner=sideCountries[stronger],loser=stronger==="attacker"?sideD:sideA;
            const targetTiles=countryWarTargetTiles(world,loser).filter(tileId=>
              !war.territoryChanges.some(change=>String(change.territoryId)===String(tileId)&&String(change.toOwnerId)===String(winner.id)));
            const tileId=targetTiles[0];
            if(tileId){
              const fromAlignment=world?.owners?.[tileId]||"neutral";
              warManagement.recordTerritoryChange(world,war.id,{territoryId:tileId,fromOwnerId:loser.id,
                toOwnerId:winner.id,fromAlignment,toAlignment:fromAlignment},day*3);
              war.lastTerritorialBattleDay=day;
              if(stronger==="defender")war.metrics.territoriesLost+=1;
              else war.metrics.territoriesCaptured+=1;
            }
          }
        }
        const eliminatedSide=number(sideA.currentPopulation)<=0?"attacker":number(sideD.currentPopulation)<=0?"defender":null;
        if(eliminatedSide){
          const result=warManagement.resolveHumanHumanWar(world,war.id,{
            attackerStrength:scores.attacker,defenderStrength:scores.defender,
            attackerLosses:war.metrics.attackerLosses,defenderLosses:war.metrics.defenderLosses,
            eliminatedSide,registry
          },day*3);
          processed.push({warId:war.id,result:result?.result||null});
          continue;
        }
        const capturedByAttacker=war.territoryChanges.filter(change=>String(change.toOwnerId)===String(sideA.id)&&
          String(change.fromOwnerId)===String(sideD.id)).map(change=>String(change.territoryId));
        const capturedByDefender=war.territoryChanges.filter(change=>String(change.toOwnerId)===String(sideD.id)&&
          String(change.fromOwnerId)===String(sideA.id)).map(change=>String(change.territoryId));
        const attackerCapital=String(sideD.capitalTerritoryId||sideD.capitalTileId||sideD.capitalId||"");
        const defenderCapital=String(sideA.capitalTerritoryId||sideA.capitalTileId||sideA.capitalId||"");
        const defenderInitialCount=Math.max(1,war.initialTerritoriesBySide.defender.length);
        const attackerInitialCount=Math.max(1,war.initialTerritoriesBySide.attacker.length);
        const attackerCapturedCapital=!!attackerCapital&&capturedByAttacker.includes(attackerCapital);
        const defenderCapturedCapital=!!defenderCapital&&capturedByDefender.includes(defenderCapital);
        let decisiveWinner=null;
        if(attackerCapturedCapital||capturedByAttacker.length/defenderInitialCount>=0.5)decisiveWinner="attacker";
        if(defenderCapturedCapital||capturedByDefender.length/attackerInitialCount>=0.5)decisiveWinner="defender";
        if(decisiveWinner){
          const result=warManagement.resolveHumanHumanWar(world,war.id,{
            attackerStrength:scores.attacker,defenderStrength:scores.defender,
            attackerLosses:war.metrics.attackerLosses,defenderLosses:war.metrics.defenderLosses,
            decisiveWinner,registry
          },day*3);
          if(result?.status==="settled")processed.push({warId:war.id,result:result.result});
        }else if(day-war.declaredDay+1>=90){
          const peaceScore=(side,offer)=>{
            const own=sideCountries[side],opponent=side==="attacker"?sideD:sideA;
            const traits=leaderTraits(registry,own);
            const threat=countryThreatState(state,own?.id);
            const thirdPartyThreat=number(threat.value)>=80&&
              String(threat.targetDemonLordId||"")!==String(opponent?.id||"");
            const personality=(number(traits.caution,50)*0.12+number(traits.diplomacy,50)*0.12-
              number(traits.aggression,50)*0.12-number(traits.ambition,50)*0.06);
            const threatBonus=thirdPartyThreat?Math.min(18,8+(number(threat.value)-80)*0.5):0;
            const remainingLand=number(war.initialTerritoriesBySide?.[side]?.length,0);
            const capturedAgainst=war.territoryChanges.filter(change=>
              String(change.fromOwnerId)===String(own?.id)&&String(change.toOwnerId)===String(opponent?.id)).length;
            const territorialCrisis=capturedAgainst>0&&remainingLand>0&&capturedAgainst/remainingLand>=0.35?7:0;
            return clamp(warManagement.whitePeaceAcceptanceScore(war,side,offer)+personality+threatBonus+territorialCrisis,0,100);
          };
          const pending=war.offers.find(offer=>offer.status==="pending");
          if(pending){
            const recipient=pending.toSide;
            const score=peaceScore(recipient,pending);
            const accept=score>=62;
            const result=warManagement.respondWhitePeace(world,war.id,pending.id,recipient,accept,day*3,{registry,onPartyTransferred:party=>assignPartyGuild(engineState,party,registry?.countries?.[party.countryId])});
            if(result?.status==="settled")processed.push({warId:war.id,result:result.result});
            war.lastPeaceResponseDay=day;
            logEvent(state,engineState,day,accept?"white_peace_accepted":"white_peace_rejected",
              (accept?"The opposing country accepted":"The opposing country rejected")+" a mutual white-peace proposal.",
              {warId:war.id,offerId:pending.id,recipient,acceptanceScore:score,personalityAdjusted:true});
          }else if(day-number(war.lastAIPeaceOfferDay,war.declaredDay)>=30){
            const attackerAhead=scores.attacker>=scores.defender*1.08&&war.metrics.attackerLosses<=war.metrics.defenderLosses;
            const defenderAhead=scores.defender>=scores.attacker*1.08&&war.metrics.defenderLosses<=war.metrics.attackerLosses;
            const attackerThreat=countryThreatState(state,sideA.id);
            const defenderThreat=countryThreatState(state,sideD.id);
            const attackerTraits=leaderTraits(registry,sideA),defenderTraits=leaderTraits(registry,sideD);
            const peacePreference=traits=>number(traits.caution,50)*0.22+number(traits.diplomacy,50)*0.2-
              number(traits.aggression,50)*0.14-number(traits.ambition,50)*0.1;
            const urgentAttackerThreat=number(attackerThreat.value)>=85&&
              String(attackerThreat.targetDemonLordId||"")!==String(sideD.id);
            const urgentDefenderThreat=number(defenderThreat.value)>=85&&
              String(defenderThreat.targetDemonLordId||"")!==String(sideA.id);
            const proposer=urgentAttackerThreat&&!urgentDefenderThreat?"attacker":
              urgentDefenderThreat&&!urgentAttackerThreat?"defender":
              attackerAhead?"attacker":defenderAhead?"defender":
              peacePreference(attackerTraits)>=peacePreference(defenderTraits)?"attacker":"defender";
            const proposerIsAhead=proposer==="attacker"?attackerAhead:defenderAhead;
            const hasCapturedLand=war.territoryChanges.some(change=>change.settled!==true);
            const borderSettlement=proposerIsAhead&&hasCapturedLand?"retain_captured":"restore_original";
            const offer=warManagement.offerWhitePeace(world,war.id,proposer,{
              borderSettlement,gold:0,intelligence:0,partyIds:[]
            },day*3);
            war.lastAIPeaceOfferDay=day;
            const recipient=offer.toSide;
            const score=peaceScore(recipient,offer);
            const accept=score>=62;
            const result=warManagement.respondWhitePeace(world,war.id,offer.id,recipient,accept,day*3,{registry,onPartyTransferred:party=>assignPartyGuild(engineState,party,registry?.countries?.[party.countryId])});
            if(result?.status==="settled")processed.push({warId:war.id,result:result.result});
            logEvent(state,engineState,day,accept?"white_peace_accepted":"white_peace_rejected",
              (accept?"The opposing country accepted":"The opposing country rejected")+" a mutual white-peace proposal.",
              {warId:war.id,offerId:offer.id,proposer,recipient,acceptanceScore:score,
                borderSettlement,urgentAttackerThreat,urgentDefenderThreat,personalityAdjusted:true});
          }
        }
      }
    }
    return processed;
  }
  const RIVAL_DUNGEON_DEFENSE_BALANCE=Object.freeze({
    baseTrapsPerFloor:1,tricksterTrapWeight:1.5,mastermindTrapWeight:1.5,
    ambusherTrapWeight:1.25,lairDefensePerExtraFloor:.03,lairDefenseCap:.30,maxCountedTraps:7
  });
  function syncRivalTerritoryGroupDungeons(world,state,day,tiles=[]){
    const tileById=new Map(list(tiles).map(tile=>[String(tile.id),tile]));
    for(const rival of list(state.rivalDemonLords)){
      if(!rival||["dead","vassalized","surrendered","inactive"].includes(String(rival.status||"active").toLowerCase()))continue;
      const ownedTerritories=new Set(list(rival.territoryIds).map(String));
      const groups=list(rival.territoryGroups);
      const groupFor=id=>groups.find(group=>list(group.territoryIds).map(String).includes(String(id)))||groups.find(group=>String(group.id)==="main")||null;
      for(const territoryId of ownedTerritories){
        const group=groupFor(territoryId);
        const tile=tileById.get(territoryId)||null;
        let site=state.dungeonSites.find(item=>String(item.tileId)===territoryId);
        if(site&&site.ownerDemonLordId&&String(site.ownerDemonLordId)!==String(rival.id))continue;
        const floors=Math.max(1,Math.floor(number(rival.dungeonFloorCount||rival.dungeon?.estimatedFloorCount||rival.level,1)));
        const style=String(rival.playstyle?.id||"").toLowerCase();
        const trapWeight=style==="trickster"?RIVAL_DUNGEON_DEFENSE_BALANCE.tricksterTrapWeight:
          style==="mastermind"?RIVAL_DUNGEON_DEFENSE_BALANCE.mastermindTrapWeight:
          style==="ambusher"?RIVAL_DUNGEON_DEFENSE_BALANCE.ambusherTrapWeight:1;
        const abstractTrapCount=Math.min(RIVAL_DUNGEON_DEFENSE_BALANCE.maxCountedTraps,
          Math.max(1,Math.ceil(floors*RIVAL_DUNGEON_DEFENSE_BALANCE.baseTrapsPerFloor*trapWeight)));
        const generated=rival.dungeonLayoutGenerated===true;
        const trapCount=generated?Math.max(abstractTrapCount,Math.floor(number(rival.dungeonTrapCount))):abstractTrapCount;
        const metadata={
          id:site?.id||"dungeon-"+territoryId,tileId:territoryId,name:(rival.name||"Demon Lord")+" Dungeon",
          ownerDemonLordId:String(rival.id),ownerFaction:"chaos",territoryGroupId:String(group?.id||"main"),
          groupOverseerVassalId:group?.id==="main"?null:String(group?.overseerVassalId||""),
          rank:String(rival.rank||"E"),resourceImpact:100,xpZone:true,lootPotential:20,
          isDemonLordLair:true,dungeonLayoutGenerated:generated,
          floorCount:Math.max(1,Math.floor(number(rival.dungeonFloorCount||rival.level,1))),
          estimatedFloorCount:floors,trapCount,
          lairDefensePercent:Math.min(30,Math.max(0,floors-1)*RIVAL_DUNGEON_DEFENSE_BALANCE.lairDefensePerExtraFloor*100),
          terrain:String(rival.dungeonTerrain||tile?.terrain||"plains"),
          updatedDay:Math.max(1,Math.floor(number(day,1)))
        };
        if(!site){
          site=registerDungeon(world,{...metadata,rooms:[],dungeon:null});
          site=state.dungeonSites.find(item=>String(item.tileId)===territoryId&&String(item.ownerDemonLordId||"")===String(rival.id))||site;
        }else{
          site.ownerDemonLordId=metadata.ownerDemonLordId;
          site.ownerFaction=metadata.ownerFaction;
          site.territoryGroupId=metadata.territoryGroupId;
          site.groupOverseerVassalId=metadata.groupOverseerVassalId;
          site.rank=metadata.rank;
          site.isDemonLordLair=true;
          site.dungeonLayoutGenerated=metadata.dungeonLayoutGenerated;
          site.floorCount=metadata.floorCount;
          site.estimatedFloorCount=metadata.estimatedFloorCount;
          site.trapCount=metadata.trapCount;
          site.lairDefensePercent=metadata.lairDefensePercent;
          site.terrain=metadata.terrain;
          site.updatedDay=metadata.updatedDay;
        }
      }
    }
  }

  function addWorldDayMarker(member,field,day){
    if(!member||typeof member!=="object")return false;
    const target=Math.max(1,Math.floor(number(day,1))),values=list(member[field]).map(value=>Math.floor(number(value))).filter(value=>value>0);
    if(values.includes(target))return false;
    values.push(target);values.sort((a,b)=>a-b);
    member[field]=values.slice(-45);
    return true;
  }
  function markCanonicalBattleDay(engineState,state,member,day){
    if(!member||typeof member!=="object")return 0;
    const target=Math.max(1,Math.floor(number(day,1))),id=String(member.id||""),vassalId=String(member.vassalId||"");
    member.lastWorldBattleDay=target;
    const registry=registryOf(engineState);
    const human=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
    if(human)human.lastWorldBattleDay=target;
    let updated=human?1:0;
    const player=engineState?.player;
    if(id==="player"||member.isDemonLord===true&&String(member.ownerDemonLordId||"")==="player"){
      if(player){player.lastWorldBattleDay=target;updated++;}
    }
    const unit=(engineState?.units||[]).find(item=>String(item.id||"")===id||
      (vassalId&&String(item.vassalId||"")===vassalId));
    if(unit){unit.lastWorldBattleDay=target;updated++;}
    const vassal=(engineState?.vassals||[]).find(item=>String(item.id||"")===vassalId||String(item.id||"")===id);
    if(vassal){vassal.lastWorldBattleDay=target;updated++;}
    const ownerId=String(member.ownerDemonLordId||member.demonLordId||"");
    const rivals=list(state?.rivalDemonLords);
    const owners=ownerId?rivals.filter(item=>String(item.id)===ownerId):
      rivals.filter(item=>list(item.members).some(candidate=>String(candidate?.id||"")===id||
        String(candidate?.vassalId||"")===vassalId));
    for(const owner of owners){
      if(String(owner.id)===id)owner.lastWorldBattleDay=target;
      for(const candidate of list(owner.members))if(String(candidate?.id||"")===id||
        (vassalId&&String(candidate?.vassalId||"")===vassalId))candidate.lastWorldBattleDay=target;
      for(const candidate of list(owner.vassals))if(String(candidate?.id||"")===vassalId||String(candidate?.id||"")===id)candidate.lastWorldBattleDay=target;
      const stacks=list(owner.armies?.stacks);
      for(const candidate of stacks)if(String(candidate?.id||"")===id||
        (vassalId&&String(candidate?.vassalId||"")===vassalId))candidate.lastWorldBattleDay=target;
      updated++;
    }
    return updated;
  }
  function markBattleRosterDay(engineState,state,roster,day){
    const unique=new Set();
    for(const member of list(roster)){
      const key=String(member?.id||"")+"|"+String(member?.vassalId||"");
      if(!key||key==="| "||unique.has(key))continue;
      unique.add(key);markCanonicalBattleDay(engineState,state,member,day);
    }
    return unique.size;
  }
  function isWorldExpeditionDeployed(expedition){
    return !!expedition&&["in_transit","encounter","arrived"].includes(String(expedition.status||""))&&
      String(expedition.missionStatus||"")!=="returned";
  }
  function markRivalMemberDeployed(owner,memberId,day){
    if(!owner||!memberId)return false;
    const id=String(memberId),target=Math.max(1,Math.floor(number(day,1)));
    let marked=false;
    if(String(owner.id||"")===id){marked=addWorldDayMarker(owner,"deployedWorldDays",target)||marked;}
    for(const member of list(owner.members))if(String(member?.id||"")===id){
      marked=addWorldDayMarker(member,"deployedWorldDays",target)||marked;
      if(String(owner.id||"")===id)owner.lastWorldDeploymentDay=target;
    }
    for(const member of list(owner.vassals))if(String(member?.id||"")===id)
      marked=addWorldDayMarker(member,"deployedWorldDays",target)||marked;
    for(const member of list(owner.armies?.stacks))if(String(member?.id||"")===id)
      marked=addWorldDayMarker(member,"deployedWorldDays",target)||marked;
    return marked;
  }
  function markWorldDeploymentForDay(world,engineState,state,day){
    const target=Math.max(1,Math.floor(number(day,1))),registry=registryOf(engineState);
    const deployedPlayerIds=new Set(),deployedHumanIds=new Set();
    for(const expedition of Object.values(world?.expeditions?.parties||{})){
      if(!isWorldExpeditionDeployed(expedition))continue;
      const ids=(Array.isArray(expedition.memberIds)?expedition.memberIds:
        (Array.isArray(expedition.membersSnapshot)?expedition.membersSnapshot.map(member=>member?.id):[]))
        .map(String).filter(Boolean);
      if(String(expedition.kind||"")==="player"){
        for(const id of ids)deployedPlayerIds.add(id);
      }else if(String(expedition.kind||"")==="rival_demon_lord"){
        const lordId=String(expedition.demonLordId||expedition.partyId||"");
        const owner=list(state.rivalDemonLords).find(item=>String(item.id)===lordId);
        for(const id of ids)if(owner)markRivalMemberDeployed(owner,id,target);
      }else{
        const party=registry?.parties?.[String(expedition.partyId||"")];
        for(const id of ids){
          deployedHumanIds.add(id);
          const member=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
          if(member)addWorldDayMarker(member,"deployedWorldDays",target);
        }
        if(party)addWorldDayMarker(party,"deployedWorldDays",target);
      }
    }
    if(deployedPlayerIds.size){
      engineState.meta=engineState.meta||{};
      engineState.meta.deployedMemberIdsByDay=object(engineState.meta.deployedMemberIdsByDay);
      const key=String(target),ids=new Set(list(engineState.meta.deployedMemberIdsByDay[key]).map(String));
      for(const id of deployedPlayerIds)ids.add(id);
      engineState.meta.deployedMemberIdsByDay[key]=[...ids];
      for(const id of deployedPlayerIds){
        const member=(engineState.units||[]).find(item=>String(item.id)===id)||
          (engineState.vassals||[]).find(item=>String(item.id)===id);
        if(member)addWorldDayMarker(member,"deployedWorldDays",target);
      }
    }
    for(const id of deployedHumanIds){
      const member=registry?.adventurers?.[id]||registry?.governmentHeads?.[id];
      if(member&&member.partyId){
        const party=registry?.parties?.[String(member.partyId)];
        if(party)party.lastWorldDeploymentDay=target;
      }
    }
    return {player:deployedPlayerIds.size,humans:deployedHumanIds.size};
  }
  function humanMemberHasActiveOperation(world,state,registry,member){
    const party=registry?.parties?.[String(member?.partyId||"")];
    if(member?.worldRaidOperationId||member?.worldRaidExpeditionId||member?.expeditionId)return true;
    if(party?.worldRaidOperationId||party?.worldRaidExpeditionId||
      ["travelling","migrating","awaiting_tactical_resolution","awaiting_assault_completion","assaulting_dungeon"].includes(String(party?.worldRaidStatus||"")))return true;
    const partyId=String(party?.id||member?.partyId||"");
    for(const operation of Object.values(state?.pendingOperations||{})){
      if(!operation||String(operation.partyId||"")!==partyId||
        !["in_transit","awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||"")))continue;
      const expedition=world?.expeditions?.parties?.[String(operation.expeditionId||"")];
      if(!expedition||isWorldExpeditionDeployed(expedition)||operation.status!=="in_transit")return true;
      if(operation.status==="in_transit")return true;
    }
    return false;
  }
  function processHumanDailyHPRecovery(world,engineState,state,day){
    const registry=registryOf(engineState);if(!registry?.initialized)return {recovered:0,skipped:0};
    const current=Math.max(1,Math.floor(number(day,1))),unique=new Map();
    for(const member of Object.values(registry.adventurers||{}))if(member?.id)unique.set(String(member.id),member);
    for(const member of Object.values(registry.governmentHeads||{}))if(member?.id)unique.set(String(member.id),member);
    let recovered=0,skipped=0;
    for(const member of unique.values()){
      if(!["active","alive","government"].includes(String(member.status||"active").toLowerCase())||
        !Number.isFinite(Number(member.hp))||!Number.isFinite(Number(member.maxHp))||
        Number(member.hp)<=0||Number(member.maxHp)<=0){skipped++;continue;}
      const deployed=(list(member.deployedWorldDays).map(Number).includes(current)||
        Number(member.lastWorldDeploymentDay)===current);
      const inBattle=Number(member.lastWorldBattleDay)===current;
      if(deployed||inBattle||humanMemberHasActiveOperation(world,state,registry,member)){skipped++;continue;}
      const maxHp=Math.max(1,Number(member.maxHp)),before=Number(member.hp);
      const gain=Math.min(maxHp-before,maxHp*.10);
      if(gain>0){member.hp=before+gain;recovered++;}
    }
    return {recovered,skipped};
  }

  function cleanupAbandonedConvergenceGroups(world,engineState,state,day){
    const groups=list(world?.dungeonMaster?.story?.convergenceGroups).filter(group=>group&&group.status==="abandoned");
    if(!groups.length)return {groups:0,operations:0,members:0};
    const registry=registryOf(engineState),adventurers=registry?.adventurers||{},heads=registry?.governmentHeads||{};
    let operationsCancelled=0,membersReleased=0;
    for(const group of groups){
      const groupId=String(group.id||"");if(!groupId)continue;
      const related=list(Object.values(state.pendingOperations||{})).filter(operation=>
        operation&&operation.operationType==="story_convergence_rendezvous"&&String(operation.groupId||"")===groupId);
      let groupMembersReleased=0,groupOperationsCancelled=0,groupPartiesReleased=0;
      for(const operation of related){
        if(["completed","resolved","cancelled"].includes(String(operation.status||"")))continue;
        const expedition=world?.expeditions?.parties?.[String(operation.expeditionId||"")];
        if(expedition){
          try{root.WorldExpeditions?.cancelExpedition?.(world,expedition.id,day,
            "The convergence group was abandoned because no living canonical story characters remain.");}catch(_){}
        }
        operation.status="cancelled";operation.completedDay=day;
        operation.cancelReason="The convergence group has no living canonical participants.";
        operationsCancelled++;groupOperationsCancelled++;
      }
      const operationIds=new Set(related.map(operation=>String(operation.id)));
      const expeditionIds=new Set(related.map(operation=>String(operation.expeditionId)));
      const partyIds=new Set(related.map(operation=>String(operation.partyId||"")).filter(Boolean));
      for(const party of Object.values(registry?.parties||{})){
        const operationId=String(party?.worldRaidOperationId||"");
        const expeditionId=String(party?.worldRaidExpeditionId||"");
        const isRallyLocked=operationIds.has(operationId)||
          operationId.startsWith("convergence-rally:"+groupId)||expeditionIds.has(expeditionId)||
          partyIds.has(String(party?.id||""))&&String(party.worldRaidStatus||"")==="convergence_rally";
        if(!isRallyLocked)continue;
        party.worldRaidExpeditionId=null;party.worldRaidOperationId=null;party.worldRaidStatus="idle";
        party.dungeonAssaultCommitted=false;delete party.dungeonAssaultCompletionDay;
        party.nextWorldDecisionDay=day+3;schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        groupPartiesReleased++;
      }
      for(const member of [...Object.values(adventurers),...Object.values(heads)]){
        if(!member)continue;
        let changed=false;
        for(const marker of ["convergenceGroupId","convergenceRallyGroupId","convergenceSupportGroupId"]){
          if(String(member[marker]||"")===groupId){delete member[marker];changed=true;}
        }
        if(changed){member.availableForAdventure=livingTargetRecord(member);membersReleased++;groupMembersReleased++;}
      }
      if(groupOperationsCancelled||groupPartiesReleased||groupMembersReleased)
        appendHistory(state,{day,type:"story_convergence_abandoned_cleanup",groupId,
          cancelledOperations:groupOperationsCancelled,membersReleased:groupMembersReleased,
          partiesReleased:groupPartiesReleased});
    }
    return {groups:groups.length,operations:operationsCancelled,members:membersReleased};
  }

  async function processDayInternal(world,engineState,tiles,day,options={}){
    const target=Math.max(1,Math.floor(number(day,1))),state=ensure(world,target);
    world.schedulerSeed=Math.max(1,Math.floor(number(options.seed,number(world.seed,1))));
    if(target<=state.lastProcessedDay)return {processed:false,skipped:true,day:target,dispatches:[],events:[]};
    const registry=registryOf(engineState);
    if(!registry?.initialized){state.lastProcessedDay=target;return {processed:false,day:target,reason:"The persistent adventurer registry is not initialized.",dispatches:[],events:[]};}
    initializePartyDecisionSchedule(state,registry,state.lastProcessedDay+1);
    const startIndex=state.history.length;
    const runtimeOptions={...options,engineState,tiles};
    if(Array.isArray(options.rivalDemonLordIds))
      runtimeOptions.rivalDemonLordIds=[...new Set(options.rivalDemonLordIds.map(String))];
    importDungeonSites(world,engineState,runtimeOptions,target,tiles);
     syncRivalTerritoryGroupDungeons(world,state,target,tiles);
    const dispatches=[];
    for(let current=state.lastProcessedDay+1;current<=target;current++){
      if(state.dailyDispatchDay!==current){state.dailyDispatchDay=current;state.dailyDispatchCount=0;}
      cleanupAbandonedConvergenceGroups(world,engineState,state,current);
      markWorldDeploymentForDay(world,engineState,state,current);
      processArrivals(world,engineState,state,current);
      await processAutoBattles(world,engineState,state,current,runtimeOptions);
      processRivalDivineWarDeclarations(world,engineState,state,current,runtimeOptions.rivalDemonLordIds,tiles);
      processRivalDivineWarCampaigns(world,tiles,engineState,state,current,runtimeOptions);
      processHumanHumanWarDeclarations(world,engineState,state,current);
      processGuildWarRecruitmentContracts(world,tiles,engineState,state,current,{...runtimeOptions,globalTurn:Math.max(1,Math.floor(number(options.globalTurn,current*3)))});
      processHumanHumanWars(world,tiles,engineState,state,current,runtimeOptions);
      processUrgentSignals(world,tiles,engineState,state,current,runtimeOptions);
      const globalTurn=Math.max(1,Math.floor(number(options.globalTurn,current*3)));
      processVengeanceCampaigns(world,tiles,engineState,state,current,{...runtimeOptions,globalTurn});
      processCountryDecisions(world,tiles,engineState,state,current,runtimeOptions);
      processPartyDecisions(world,tiles,engineState,state,current,runtimeOptions);
      processMigrations(world,tiles,engineState,state,current,runtimeOptions);
      if(current>=state.nextPartyReorganizationDay){
        processPartyReorganization(world,engineState,state,current,runtimeOptions);
        state.lastPartyReorganizationDay=current;
        state.nextPartyReorganizationDay=current+PARTY_REORGANIZATION_INTERVAL_DAYS;
      }
      processRivalDemonLords(world,tiles,engineState,state,current,runtimeOptions);
      // Dispatches and completed autoresolves are both reflected before idle recovery.
      markWorldDeploymentForDay(world,engineState,state,current);
      processHumanDailyHPRecovery(world,engineState,state,current);
      for(const request of state.requests){
        if(OPEN_REQUEST_STATUSES.has(request.status)&&current>request.expiresDay)request.status="expired";
      }
      state.lastProcessedDay=current;
    }
    for(const item of state.history.slice(0,Math.min(40,state.history.length-startIndex)))if(item.type==="party_dispatched"||item.type==="migration_dispatched")dispatches.push(clone(item));
    return {processed:true,day:target,dispatches,events:state.history.slice(0,Math.max(0,state.history.length-startIndex)).map(clone)};
  }
  const processDayQueueByWorld=new WeakMap();
  function processDay(world,engineState,tiles,day,options={}){
    if(!world||typeof world!=="object")return Promise.reject(new Error("A world state is required for the raid scheduler."));
    const previous=processDayQueueByWorld.get(world)||Promise.resolve();
    const current=previous.catch(()=>{}).then(()=>processDayInternal(world,engineState,tiles,day,options));
    let tracked;
    tracked=current.finally(()=>{
      if(processDayQueueByWorld.get(world)===tracked)processDayQueueByWorld.delete(world);
    });
    processDayQueueByWorld.set(world,tracked);
    return tracked;
  }
  function dispatchStoryConvergenceRendezvous(world,engineState,tiles,day,options={}){
    const currentDay=Math.max(1,Math.floor(number(day,1))),state=ensure(world,currentDay);
    const groupId=String(options.groupId||options.group?.id||"");
    const group=root.DungeonMasterStorySystem?.getConvergenceGroup?.(world,groupId);
    const roster=root.DungeonMasterStorySystem?.getConvergenceRoster?.(world,engineState,groupId)||[];
    const rallyTileId=String(options.rallyTileId||"");
    const validTiles=new Set(list(tiles).map(tile=>String(tile?.id||"")).filter(Boolean));
    if(!group||group.status!=="assembling"||!rallyTileId||!validTiles.has(rallyTileId)||roster.length<1)
      return {ok:false,reason:"convergence_rally_requires_assembling_group_and_existing_tile"};
    if(Object.values(state.pendingOperations||{}).some(operation=>operation&&
      operation.operationType==="story_convergence_rendezvous"&&String(operation.groupId||"")===groupId&&
      ["in_transit","awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||""))))
      return {ok:false,reason:"convergence_rendezvous_already_in_progress"};
    const registry=registryOf(engineState),destinationTile=list(tiles).find(tile=>String(tile.id)===rallyTileId);
    const rallyLair=state.dungeonSites.find(site=>String(site.tileId)===rallyTileId&&site.ownerDemonLordId);
    const ownerId=String(world?.territoryDemonLordOwners?.[rallyTileId]||
      world?.owners?.[rallyTileId]?.demonLordId||world?.owners?.[rallyTileId]?.ownerDemonLordId||
      destinationTile?.ownerDemonLordId||rallyLair?.ownerDemonLordId||"");
    if(ownerId&&warManagement?.isProtectedFromOutside(world,{type:"demon_lord",id:ownerId},currentDay*3))
      return {ok:false,reason:"rally_tile_is_protected_demon_lord_territory"};
    const groups=new Map(),unassigned=[];
    for(const member of roster){
      const partyId=String(member.partyId||"");
      const party=partyId?registry?.parties?.[partyId]:null;
      if(party){
        if(!groups.has(partyId))groups.set(partyId,{party,members:partyMembers(registry,party),characterIds:[]});
        groups.get(partyId).characterIds.push(String(member.id));
      }else unassigned.push(member);
    }
    const activePending=Object.values(state.pendingOperations||{}).filter(operation=>
      operation&&["in_transit","awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||"")));
    const active=Object.values(world?.expeditions?.parties||{}).filter(expedition=>
      ["in_transit","encounter"].includes(String(expedition?.status||""))||
      activePending.some(operation=>String(operation.expeditionId||"")===String(expedition.id)));
    const moveRequests=[];
    for(const [partyId,entry] of groups){
      const party=entry.party,memberList=entry.members;
      if(!memberList.length||entry.characterIds.some(memberId=>!memberList.some(m=>String(m.id)===memberId)))
        return {ok:false,reason:"a_convergence_character_is_not_in_their_canonical_party_roster"};
      if(active.some(expedition=>String(expedition.partyId||"")===partyId||
        list(expedition.memberIds).some(memberId=>entry.characterIds.includes(String(memberId)))))
        return {ok:false,reason:"a_story_party_member_is_already_deployed"};
      const source=String(party.worldTileId||party.lastWorldTileId||
        countryAnchor(registry?.countries?.[String(party.countryId||"")],options)||"");
      if(!source||!validTiles.has(source))return {ok:false,reason:"a_story_party_has_no_verified_world_origin"};
      if(source===rallyTileId)continue;
      moveRequests.push({partyId,party,memberList,source,memberId:null,
        country:registry?.countries?.[String(party.countryId||"")]||null});
    }
    for(const member of unassigned){
      const memberId=String(member.id||"");
      if(!memberId)return {ok:false,reason:"unassigned_story_character_has_no_id"};
      if(active.some(expedition=>list(expedition.memberIds).map(String).includes(memberId)))
        return {ok:false,reason:"a_story_character_is_already_deployed"};
      const country=registry?.countries?.[String(member.countryId||"")]||null;
      const source=String(member.worldTileId||member.tileId||member.territoryId||member.homeTerritoryId||
        countryAnchor(country,options)||"");
      if(!source||!validTiles.has(source))return {ok:false,reason:"an_unassigned_story_character_has_no_verified_world_origin"};
      if(source===rallyTileId)continue;
      moveRequests.push({partyId:"dm-convergence-rally-"+groupId+"-"+memberId,
        party:null,memberList:[member],source,memberId,country});
    }
    const expeditions=root.WorldExpeditions;
    if(typeof expeditions?.findRoute==="function"){
      for(const request of moveRequests){
        try{expeditions.findRoute(tiles,world,request.source,rallyTileId);}
        catch(error){return {ok:false,reason:"convergence_rendezvous_route_unavailable:"+String(error?.message||error)};}
      }
    }
    const movedOperationIds=[],createdRendezvous=[];
    const rollbackRendezvous=(reason)=>{
      for(const item of createdRendezvous){
        try{expeditions.cancelExpedition?.(world,item.expeditionId,currentDay,reason);}
        catch(_){}
        delete state.pendingOperations[item.operationId];
        for(const saved of item.memberStates||[]){
          const member=saved.member;if(!member)continue;
          for(const key of ["convergenceRallyGroupId","convergenceSupportGroupId","availableForAdventure"]){
            if(saved[key]===undefined)delete member[key];else member[key]=saved[key];
          }
        }
        const party=item.party;
        if(party&&item.partyState){
          for(const [key,value] of Object.entries(item.partyState)){
            if(value===undefined)delete party[key];else party[key]=value;
          }
          const previousDay=Number(item.partyState.nextWorldDecisionDay);
          party.nextWorldDecisionDay=Number.isFinite(previousDay)&&previousDay>0?previousDay:currentDay+3;
          schedulePartyDecision(state,party,party.nextWorldDecisionDay);
        }
      }
      createdRendezvous.length=0;
    };
    for(const request of moveRequests){
      const isOrder=String(countryFaction(request.country)||request.memberList[0]?.faction||"").toLowerCase()==="order";
      if(isOrder&&currentDay<=30&&ownerId){
        rollbackRendezvous("ORDER story parties cannot enter Demon Lord-owned territory before Day 31.");
        return {ok:false,reason:"order_party_cannot_enter_demon_lord_owned_rally_tile_before_day_31"};
      }
      const expeditions=root.WorldExpeditions;
      if(!expeditions?.dispatchNPC){
        rollbackRendezvous("The world expedition dispatcher is unavailable.");
        return {ok:false,reason:"world_expedition_dispatch_adapter_unavailable"};
      }
      let expedition;
      try{
        expedition=expeditions.dispatchNPC(world,tiles,{
          kind:"dungeon_master_story_rally",partyId:request.partyId,day:currentDay,
          name:String(request.party?.name||request.memberList[0]?.name||"Story Character"),
          originTileId:request.source,destinationTileId:rallyTileId,members:request.memberList,
          mission:"convergence_rendezvous",countryId:request.country?.id||null,
          faction:countryFaction(request.country)||request.memberList[0]?.faction||"neutral",
          eventOwned:true,sourceEventId:"dungeon-master-convergence-rally-"+groupId,
          forbidDemonLordOwnedTilesBeforeDay31:isOrder
        });
      }catch(error){rollbackRendezvous("A convergence rendezvous route could not be dispatched.");return {ok:false,reason:String(error?.message||error)};}
      if(!expedition?.id){rollbackRendezvous("A convergence rendezvous expedition could not be created.");return {ok:false,reason:"convergence_rendezvous_expedition_not_created"};}
      const operationId=nextId(state,"world-operation");
      state.pendingOperations[operationId]={
        id:operationId,operationType:"story_convergence_rendezvous",groupId,
        expeditionId:String(expedition.id),partyId:request.party?request.partyId:null,
        memberId:request.memberId||null,destinationTileId:rallyTileId,
        dispatchDay:currentDay,expectedArrivalDay:number(expedition.arrivalDay,currentDay+1),
        status:"awaiting_tactical_resolution",eventOwned:true
      };
      movedOperationIds.push(operationId);
      createdRendezvous.push({
        operationId,expeditionId:String(expedition.id),party:request.party||null,
        memberStates:request.memberList.map(member=>({
          member,availableForAdventure:member.availableForAdventure,
          convergenceRallyGroupId:member.convergenceRallyGroupId,
          convergenceSupportGroupId:member.convergenceSupportGroupId
        })),
        partyState:request.party?{
          worldRaidExpeditionId:request.party.worldRaidExpeditionId,
          worldRaidOperationId:request.party.worldRaidOperationId,
          worldRaidStatus:request.party.worldRaidStatus,
          worldTileId:request.party.worldTileId,lastWorldTileId:request.party.lastWorldTileId,
          nextWorldDecisionDay:request.party.nextWorldDecisionDay
        }:null
      });
      if(request.party){
        request.party.worldRaidExpeditionId=String(expedition.id);
        request.party.worldRaidOperationId=operationId;
        request.party.worldRaidStatus="convergence_rally";
        request.party.worldTileId=request.source;request.party.lastWorldTileId=request.source;
      }
      for(const member of request.memberList){
        member.availableForAdventure=false;
        if(roster.some(candidate=>String(candidate.id)===String(member.id)))
          member.convergenceRallyGroupId=groupId;
      }
      appendHistory(state,{day:currentDay,type:"story_convergence_rendezvous_dispatched",
        groupId,operationId,expeditionId:expedition.id,partyId:request.party?request.partyId:null,
        memberId:request.memberId||null,originTileId:request.source,rallyTileId});
    }
    // Characters already standing at the rally point also need to be protected from
    // ordinary party scheduling while the full canonical roster assembles.
    for(const member of roster){
      member.convergenceRallyGroupId=groupId;
      member.availableForAdventure=false;
    }
    return {ok:true,movedPartyCount:moveRequests.length,operationIds:movedOperationIds,rallyTileId};
  }
  function dispatchStoryConvergenceRaid(world,engineState,tiles,day,options={}){
    const currentDay=Math.max(1,Math.floor(number(day,1))),state=ensure(world,currentDay);
    const groupId=String(options.groupId||options.group?.id||"");
    const group=root.DungeonMasterStorySystem?.getConvergenceGroup?.(world,groupId);
    const rosterSnapshots=root.DungeonMasterStorySystem?.getConvergenceRoster?.(world,engineState,groupId)||[];
    const registry=registryOf(engineState);
    // The story module returns safe snapshots. Resolve those IDs back to the
    // canonical registry so locks, marker changes and battle writeback affect
    // the real saved characters rather than detached clones.
    const roster=rosterSnapshots.map(snapshot=>{
      const memberId=String(snapshot?.id||"");
      return registry?.adventurers?.[memberId]||registry?.governmentHeads?.[memberId]||null;
    });
    const site=state.dungeonSites.find(item=>String(item.id)===String(options.targetSiteId||options.site?.id||""));
    const origin=String(options.originTileId||group?.assembledAtTileId||"");
    if(!group||group.status!=="ready"||!site?.tileId||site.isDemonLordLair!==true||
      !site.ownerDemonLordId||!origin||origin===String(site.tileId)||roster.length<1)
      return {ok:false,reason:"convergence_requires_ready_group_and_existing_demon_lord_lair"};
    if(Object.values(state.pendingOperations||{}).some(operation=>operation&&
      operation.operationType==="story_convergence"&&String(operation.groupId||"")===groupId&&
      ["in_transit","awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||""))))
      return {ok:false,reason:"convergence_group_already_deployed"};
    const canonicalIds=new Set(roster.map(member=>String(member.id)));
    if(canonicalIds.size!==roster.length||roster.some(member=>!member||!member.id||number(member.hp,0)<=0||
      member.availableForAdventure===false&&String(member.convergenceRallyGroupId||"")!==groupId&&
        String(member.convergenceGroupId||"")!==groupId||String(member.status||"active")!=="active"))
      return {ok:false,reason:"convergence_roster_contains_unavailable_member"};
    if(typeof options.getMemberLocation==="function"&&roster.some(member=>
      String(options.getMemberLocation(member)||"")!==origin))
      return {ok:false,reason:"convergence_members_are_not_physically_assembled"};

    // Move each named character's entire existing party as event-owned support.
    // This preserves physical party co-location without changing ordinary party slots.
    const travelRosterById=new Map(roster.map(member=>[String(member.id),member]));
    const representedParties=new Map();
    for(const canonical of roster){
      const party=registry?.parties?.[String(canonical.partyId||"")];
      if(!party)continue;
      representedParties.set(String(party.id),party);
      const partyRoster=partyMembers(registry,party).filter(member=>
        livingTargetRecord(member)&&String(member.status||"active")==="active");
      if(!partyRoster.some(member=>String(member.id)===String(canonical.id)))
        return {ok:false,reason:"convergence_character_missing_from_original_party"};
      for(const support of partyRoster){
        const supportId=String(support.id||"");
        if(!supportId||canonicalIds.has(supportId))continue;
        if(support.availableForAdventure===false&&String(support.convergenceSupportGroupId||"")!==groupId)
          return {ok:false,reason:"convergence_original_party_contains_an_unavailable_support_member"};
        if(typeof options.getMemberLocation==="function"&&String(options.getMemberLocation(support)||"")!==origin)
          return {ok:false,reason:"convergence_support_party_is_not_physically_assembled"};
        travelRosterById.set(supportId,support);
      }
    }
    const travelRoster=[...travelRosterById.values()],travelIds=new Set(travelRoster.map(member=>String(member.id)));
    const activeRaidOperations=Object.values(state.pendingOperations||{}).filter(operation=>
      operation&&["in_transit","awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||"")));
    const activeExpeditions=Object.values(world?.expeditions?.parties||{}).filter(expedition=>
      ["in_transit","encounter"].includes(String(expedition?.status||""))||
      activeRaidOperations.some(operation=>String(operation.expeditionId||"")===String(expedition.id)));
    if(activeExpeditions.some(expedition=>(expedition.memberIds||[]).some(idValue=>travelIds.has(String(idValue)))))
      return {ok:false,reason:"convergence_member_already_deployed"};
    const containsOrderMember=travelRoster.some(member=>{
      const country=registry?.countries?.[String(member.countryId||"")];
      return String(countryFaction(country)||member.faction||"").toLowerCase()==="order";
    });
    if(containsOrderMember&&currentDay<=30&&site.ownerDemonLordId)
      return {ok:false,reason:"order_cannot_enter_demon_lord_territory_before_day_31"};
    if(warManagement?.isProtectedFromOutside(world,{type:"demon_lord",id:String(site.ownerDemonLordId)},currentDay*3))
      return {ok:false,reason:"target_demon_lord_is_protected_from_outside"};
    const expeditions=root.WorldExpeditions;
    if(!expeditions?.dispatchNPC)return {ok:false,reason:"world_expedition_dispatch_adapter_unavailable"};
    let expedition;
    try{
      expedition=expeditions.dispatchNPC(world,tiles,{
        kind:"dungeon_master_story_group",partyId:groupId,day:currentDay,name:String(group.title||"The Convergence"),
        originTileId:origin,destinationTileId:String(site.tileId),
        members:travelRoster.map(member=>({...clone(member),_raidMemberType:"adventurer"})),
        mission:"dungeon_clear",faction:"story",eventOwned:true,sourceEventId:"dungeon-master-convergence-"+groupId,
        forbidDemonLordOwnedTilesBeforeDay31:containsOrderMember
      });
    }catch(error){return {ok:false,reason:String(error?.message||error)};}
    if(!expedition?.id)return {ok:false,reason:"convergence_expedition_not_created"};
    const operationId=nextId(state,"world-operation");
    const operation={
      id:operationId,operationType:"story_convergence",groupId,
      expeditionId:String(expedition.id),partyId:groupId,mission:"dungeon_clear",
      targetSiteId:String(site.id),targetSiteSnapshot:clone(site),destinationTileId:String(site.tileId),
      targetDemonLordId:String(site.ownerDemonLordId),targetCountryId:site.ownerCountryId||null,
      dispatchDay:currentDay,expectedArrivalDay:number(expedition.arrivalDay,currentDay+1),
      status:"in_transit",eventOwned:true,canonicalMemberIds:[...canonicalIds],
      supportMemberIds:travelRoster.filter(member=>!canonicalIds.has(String(member.id))).map(member=>String(member.id))
    };
    state.pendingOperations[operationId]=operation;
    for(const member of travelRoster){
      if(canonicalIds.has(String(member.id))){
        member.convergenceGroupId=groupId;delete member.convergenceRallyGroupId;
      }else member.convergenceSupportGroupId=groupId;
      member.availableForAdventure=false;
    }
    for(const party of representedParties.values()){
      party.worldRaidExpeditionId=String(expedition.id);
      party.worldRaidOperationId=operationId;party.worldRaidStatus="convergence_group";
    }
    appendHistory(state,{day:currentDay,type:"story_convergence_dispatched",groupId,operationId,
      expeditionId:expedition.id,targetSiteId:site.id,memberCount:roster.length,
      supportCount:travelRoster.length-roster.length});
    return {ok:true,operationId,expeditionId:String(expedition.id),arrivalDay:expedition.arrivalDay};
  }
  function dispatchDivineAgentRaid(world,engineState,tiles,day,options={}){
    const currentDay=Math.max(1,Math.floor(number(day,1))),state=ensure(world,currentDay);
    const agentId=String(options.agentId||"");
    const site=state.dungeonSites.find(item=>String(item.id)===String(options.targetSiteId||""));
    const members=list(options.members).filter(member=>member&&member.id&&number(member.hp,0)>0);
    const origin=String(options.originTileId||"");
    if(!agentId||!site?.tileId||!origin||origin===String(site.tileId)||members.length<1||members.length>5)
      return {ok:false,reason:"temporary_raid_requires_origin_site_and_one_to_five_valid_members"};
    if(String(site.ownerFaction||"").toLowerCase()==="order"||String(site.ownerCountryId||"").toLowerCase().startsWith("order"))
      return {ok:false,reason:"divine_temporary_raid_cannot_target_order_territory"};
    const expeditions=root.WorldExpeditions;
    if(!expeditions?.dispatchNPC)return {ok:false,reason:"world_expedition_dispatch_adapter_unavailable"};
    let expedition;
    try{
      expedition=expeditions.dispatchNPC(world,tiles,{
        kind:"dungeon_master_agent",partyId:agentId,name:String(options.name||"Divine Raiding Party"),
        originTileId:origin,destinationTileId:String(site.tileId),members,mission:"dungeon_clear",
        faction:"divine",eventOwned:true,sourceEventId:options.sourceEventId||null
      });
    }catch(error){return {ok:false,reason:String(error?.message||error)};}
    if(!expedition?.id)return {ok:false,reason:"temporary_raid_expedition_not_created"};
    const operationId=nextId(state,"world-operation");
    const operation={
      id:operationId,operationType:"divine_agent_raid",agentId,sourceEventId:options.sourceEventId||null,
      expeditionId:String(expedition.id),partyId:agentId,mission:"dungeon_clear",
      targetSiteId:String(site.id),targetSiteSnapshot:null,destinationTileId:String(site.tileId),
      targetDemonLordId:site.ownerDemonLordId||null,targetCountryId:site.ownerCountryId||null,
      dispatchDay:currentDay,expectedArrivalDay:number(expedition.arrivalDay,currentDay+1),
      status:"in_transit",eventOwned:true
    };
    state.pendingOperations[operationId]=operation;
    appendHistory(state,{day:currentDay,type:"divine_agent_party_dispatched",agentId,operationId,expeditionId:expedition.id,targetSiteId:site.id});
    return {ok:true,operationId,expeditionId:String(expedition.id),arrivalDay:expedition.arrivalDay};
  }
  function cancelDivineAgentRaid(world,agentId,day=1,reason="temporary_divine_agent_expired"){
    const currentDay=Math.max(1,Math.floor(number(day,1))),state=ensure(world,currentDay),key=String(agentId||"");
    const cancelReason=String(reason||"temporary_divine_agent_expired").slice(0,240);
    const operation=Object.values(state.pendingOperations).find(item=>item&&item.operationType==="divine_agent_raid"&&
      String(item.agentId)===key&&!["resolved","completed","cancelled"].includes(String(item.status||"")));
    const agent=world?.dungeonMaster?.agents?.records?.find(item=>item&&String(item.id)===key);
    const expeditionId=String(operation?.expeditionId||agent?.expeditionId||"");
    const expedition=expeditionId?world?.expeditions?.parties?.[expeditionId]:null;
    if(!operation){
      if(!expedition||["archived","cancelled","failed","returned"].includes(String(expedition.status||"")))
        return {cancelled:true,reason:"no_pending_operation_or_live_expedition"};
      if(["arrived","encounter"].includes(String(expedition.status||""))||expedition.dungeonAssaultCommitted===true)
        return {cancelled:false,deferred:true,reason:"expedition_already_arrived_or_committed"};
    }else if(["awaiting_tactical_resolution","awaiting_assault_completion"].includes(String(operation.status||""))){
      return {cancelled:false,deferred:true,reason:"battle_or_assault_settlement_in_progress"};
    }
    const cancelExpedition=root.WorldExpeditions?.cancelExpedition;
    if(typeof cancelExpedition!=="function")
      return {cancelled:false,deferred:true,reason:"world_expedition_cancel_adapter_unavailable"};
    const result=expeditionId?cancelExpedition(world,expeditionId,currentDay,cancelReason):null;
    if(result?.cancelled===false)return {cancelled:false,deferred:true,reason:result.reason||"expedition_cannot_be_cancelled"};
    if(!result||String(result.status||"")!=="archived")
      return {cancelled:false,deferred:true,reason:"expedition_archive_not_confirmed"};
    if(operation){
      operation.status="cancelled";operation.completedDay=currentDay;operation.cancelReason=cancelReason;
    }
    appendHistory(state,{day:currentDay,type:"divine_agent_party_cancelled",agentId:key,
      operationId:operation?.id||null,expeditionId,reason:cancelReason});
    return {cancelled:true,operationId:operation?.id||null,expeditionId};
  }
  return Object.freeze({
    VERSION,ensure,registerDungeon,registerParty,registerRivalDemonLord,registerRivalDemonLords,recordEvent,processDay,resolveOperation,resolvePendingConquestChoice,processAutoBattles,
    offerDemonLordSurrender:createDemonLordSurrenderOffer,resolveDemonLordSurrenderOffer,
    getPendingDemonLordSurrenders:(world,day=1)=>Object.values(ensure(world,day).pendingDemonLordSurrenders).filter(offer=>offer&&offer.status==="pending").map(clone),
    rivalAcceptsDemonLordSurrender,
    processVengeanceCampaigns,processHumanHumanWars,processRivalDivineWarDeclarations,processRivalDivineWarCampaigns,processHumanHumanWarDeclarations,declareEligibleVengeanceWars,
    PARTY_REORGANIZATION_INTERVAL_DAYS,processPartyReorganization,
    objectiveWeights,partyRank,partyMorality,ensurePartyWorldGoals,partyMissionWeight,clearChance,canClearDungeon,canVengeance,canSnipe,dungeonAssaultDurationDays,RIVAL_DUNGEON_DEFENSE_BALANCE,
    countryAttractiveness,acceptanceChance,siteKnownToCountry,countryDungeonIntel,
    markCountryTarget,unmarkCountryTarget,getCountryTargetMarks:(engineState,countryId)=>clone(countryIntelRecord(engineState,countryId)?.targetMarks||[]),
    processGuildWarRecruitmentContracts,dispatchDivineAgentRaid,dispatchStoryConvergenceRendezvous,dispatchStoryConvergenceRaid,cancelDivineAgentRaid
  });
});
