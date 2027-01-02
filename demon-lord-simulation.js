/* Persistent rival Demon Lord database, race quotas, cohort scheduling and AP-batched strategy. */
(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DemonLordSimulation=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const warManagement=root?.WarManagement||(typeof require==="function"?require("./war-management.js"):null);
  const RACE_DISTRIBUTION=Object.freeze([
    Object.freeze({id:"human",weight:5,elementalAffinity:"earth"}),
    Object.freeze({id:"oni",weight:15,elementalAffinity:"fire"}),
    Object.freeze({id:"demonic",weight:15,elementalAffinity:"dark"}),
    Object.freeze({id:"elf",weight:14,elementalAffinity:"air"}),
    Object.freeze({id:"dwarf",weight:14,elementalAffinity:"earth"}),
    Object.freeze({id:"slime",weight:9,elementalAffinity:"water"}),
    Object.freeze({id:"beast",weight:10,elementalAffinity:"earth"}),
    Object.freeze({id:"fairy",weight:10,elementalAffinity:"air"}),
    Object.freeze({id:"vampiric",weight:6,elementalAffinity:"dark"}),
    Object.freeze({id:"dragon",weight:1,elementalAffinity:"fire"}),
    Object.freeze({id:"fallen_angel",weight:1,elementalAffinity:"light"})
  ]);
  const RACE_WEIGHT_TOTAL=RACE_DISTRIBUTION.reduce((sum,item)=>sum+item.weight,0);
  const PERSONALITY_TRAITS=Object.freeze(["ambition","greed","aggression","caution","diplomacy","loyalty","deceitfulness","fearfulness","independence","pragmatism"]);
  const STAT_NAMES=Object.freeze(["Body","Magic","Knowledge","Creation","Alchemy"]);
  const COHORT_IDS=Object.freeze(["A","B","C"]);
  const SUB_COHORT_IDS=Object.freeze(["A1","A2","A3","B1","B2","B3","C1","C2","C3"]);
  const SIMULATED_TURNS_PER_COHORT_CYCLE=9;
  const PLAYSTYLES=Object.freeze([
    Object.freeze({id:"fighter",name:"Fighter",preferredActions:Object.freeze(["personal_combat","frontline_deployment","lair_defense","personal_training"])}),
    Object.freeze({id:"trickster",name:"Trickster",preferredActions:Object.freeze(["trap_construction","kill_room_design","loot_bait","dungeon_misdirection"])}),
    Object.freeze({id:"zerger",name:"Zerger",preferredActions:Object.freeze(["cheap_unit_summon","mass_summon","elite_backline_equipment","swarm_deployment","resource_acquisition","food_procurement","population_housing","creature_breeding"])}),
    Object.freeze({id:"crafter",name:"Crafter",preferredActions:Object.freeze(["equipment_crafting","elite_vassal_equipment","gear_quality_upgrade","equipment_trade","resource_acquisition"])}),
    Object.freeze({id:"ambusher",name:"Ambusher",preferredActions:Object.freeze(["stealth_deployment","ambush_setup","travel_party_hunt","hidden_garrison"])}),
    Object.freeze({id:"head_on",name:"Head-on",preferredActions:Object.freeze(["open_army_deployment","direct_attack","strong_frontline","visible_force_projection"])}),
    Object.freeze({id:"general",name:"General",preferredActions:Object.freeze(["balanced_recruitment","formation_planning","army_composition"])}),
    Object.freeze({id:"mage",name:"Mage",preferredActions:Object.freeze(["mage_recruitment","frontline_protection","spellcaster_equipment","magical_support"])}),
    Object.freeze({id:"mastermind",name:"Mastermind",preferredActions:Object.freeze(["loot_bait","weak_entry_defense","deep_dungeon_elites","dungeon_deception"])}),
    Object.freeze({id:"intel_broker",name:"Intel Broker",preferredActions:Object.freeze(["intel_operation","prisoner_interrogation","intel_trade","diplomatic_intel_deal","opportunistic_expansion","war_opportunity_analysis","resource_acquisition"])})
  ]);
  const PLAYSTYLE_BY_ID=Object.freeze(Object.fromEntries(PLAYSTYLES.map(item=>[item.id,item])));
  function stableHash(value){
    const text=String(value??"");let hash=2166136261;
    for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return hash>>>0;
  }
  function randomUnit(seed,key){
    let value=(stableHash(String(seed)+"|"+String(key))||0x6d2b79f5)>>>0;
    value^=value<<13;value^=value>>>17;value^=value<<5;
    return (value>>>0)/4294967296;
  }
  // Hamilton's largest-remainder method converts the race percentages into exact integer quotas.
  // Equal remainders are resolved by canonical race order, never by a random roll.
  function calculateRaceQuotas(total){
    const count=Math.max(0,Math.floor(Number(total)||0));
    const entries=RACE_DISTRIBUTION.map((race,index)=>{
      const exact=count*race.weight/RACE_WEIGHT_TOTAL;
      const floor=Math.floor(exact);
      return {id:race.id,index,count:floor,remainder:exact-floor};
    });
    let remaining=count-entries.reduce((sum,item)=>sum+item.count,0);
    const ranked=[...entries].sort((a,b)=>b.remainder-a.remainder||a.index-b.index);
    for(let i=0;i<remaining;i++)ranked[i%ranked.length].count++;
    return Object.fromEntries(entries.map(item=>[item.id,item.count]));
  }
  function assignGuaranteedRaces(territoryIds,seed=1){
    const ids=[...new Set((territoryIds||[]).map(String).filter(Boolean))];
    const quotas=calculateRaceQuotas(ids.length);
    const ordered=[...ids].sort((a,b)=>{
      const left=stableHash(String(seed)+"|guaranteed-race-slot|"+a);
      const right=stableHash(String(seed)+"|guaranteed-race-slot|"+b);
      return left-right||a.localeCompare(b);
    });
    const raceByTerritory={};let cursor=0;
    for(const race of RACE_DISTRIBUTION){
      const quota=quotas[race.id]||0;
      for(let i=0;i<quota;i++)raceByTerritory[ordered[cursor++]]=race.id;
    }
    if(cursor!==ordered.length)throw new Error("Guaranteed Demon Lord race allocation did not fill every territory.");
    return {raceByTerritory,counts:quotas,total:ids.length};
  }
  function choosePlaystyle(seed,key){
    const index=Math.floor(randomUnit(seed,String(key)+"|playstyle")*PLAYSTYLES.length);
    return PLAYSTYLES[Math.min(PLAYSTYLES.length-1,index)];
  }
  function territoryGroupAPMultiplier(territoryGroupCount=1){
    const count=Math.max(1,Math.floor(Number(territoryGroupCount)||1));
    return Math.pow(0.5,count-1);
  }
  function getMaximumAP(level,totalTerritories,territoryGroupCount=1,surrenderBonus=0){
    const safeLevel=Math.max(1,Math.floor(Number(level)||1));
    const territoryCount=Math.max(1,Math.floor(Number(totalTerritories)||1));
    const nominal=100*(safeLevel+Math.max(0,territoryCount-1));
    return Math.floor(nominal*territoryGroupAPMultiplier(territoryGroupCount))+Math.max(0,Math.floor(Number(surrenderBonus)||0));
  }
  function getSimulationAPBudget(level,totalTerritories,territoryGroupCount=1,surrenderBonus=0){
    return getMaximumAP(level,totalTerritories,territoryGroupCount,surrenderBonus)*SIMULATED_TURNS_PER_COHORT_CYCLE;
  }
  function adjustRemainingSimulationAP(remainingAP,oldMaximumAP,newMaximumAP,remainingFraction){
    const fraction=Math.max(0,Math.min(1,Number(remainingFraction)||0));
    const delta=(Number(newMaximumAP)||0)-(Number(oldMaximumAP)||0);
    return Math.max(0,(Number(remainingAP)||0)+delta*SIMULATED_TURNS_PER_COHORT_CYCLE*fraction);
  }
  function getPlaystyleActionShare(personality){
    const traits=personality?.traits||personality||{};
    const ambition=Math.max(0,Math.min(100,Number(traits.ambition??50)));
    const pragmatism=Math.max(0,Math.min(100,Number(traits.pragmatism??50)));
    return Math.max(.60,Math.min(.70,.65+((ambition-50)+(pragmatism-50))*.0005));
  }
  function weightedPick(items,seed,key){
    if(!items.length)return null;
    const total=items.reduce((sum,item)=>sum+Math.max(0,Number(item.weight??1)),0);
    if(total<=0)return items[Math.floor(randomUnit(seed,key)*items.length)]||null;
    let cursor=randomUnit(seed,key)*total;
    for(const item of items){cursor-=Math.max(0,Number(item.weight??1));if(cursor<0)return item;}
    return items[items.length-1];
  }
  function chooseStrategicAction(actions,playstyleId,personality,seed,key){
    const available=Array.isArray(actions)?actions.filter(action=>action&&action.id):[];
    if(!available.length)return null;
    const targetDiscovery=available.filter(action=>action.strategicObjective==="discover_raid_targets");
    if(targetDiscovery.length)return weightedPick(targetDiscovery,seed,String(key)+"|discover-raid-intel");
    const intelligence=available.filter(action=>action.strategicObjective==="gather_intelligence");
    if(intelligence.length)return weightedPick(intelligence,seed,String(key)+"|gather-intel");
    const style=PLAYSTYLE_BY_ID[String(playstyleId||"")],preferredIds=new Set(style?.preferredActions||[]);
    const preferred=available.filter(action=>preferredIds.has(String(action.id))||(Array.isArray(action.preferredFor)&&action.preferredFor.includes(playstyleId)));
    const other=available.filter(action=>!preferred.includes(action));
    if(!preferred.length)return weightedPick(available,seed,String(key)+"|all");
    if(!other.length)return weightedPick(preferred,seed,String(key)+"|preferred");
    return weightedPick(randomUnit(seed,String(key)+"|pool")<getPlaystyleActionShare(personality)?preferred:other,seed,String(key)+"|action");
  }
  function getScheduledCohortForDay(day){
    const safeDay=Math.max(1,Math.floor(Number(day)||1));
    return COHORT_IDS[(safeDay-1)%COHORT_IDS.length];
  }
  function getScheduledCohortForTurn(globalTurn){
    const turn=Math.max(1,Math.floor(Number(globalTurn)||1));
    return SUB_COHORT_IDS[(turn-1)%SUB_COHORT_IDS.length];
  }
  function getMainCohortForSubCohort(subCohortId){
    const value=String(subCohortId||"");
    return COHORT_IDS.includes(value)?value:(COHORT_IDS.includes(value.charAt(0))?value.charAt(0):null);
  }
  function defaultLeadershipProfile(seed,id,day){
    const traits={};for(const key of PERSONALITY_TRAITS)traits[key]=20+Math.floor(randomUnit(seed,String(id)+"|personality|"+key)*61);
    const goals=["strengthen_chaos","undermine_order","secure_resources","expand_influence","maintain_autonomy","protect_subjects"];
    const primary=goals[Math.floor(randomUnit(seed,String(id)+"|primary-goal")*goals.length)];
    let secondary=goals[Math.floor(randomUnit(seed,String(id)+"|secondary-goal")*goals.length)];
    if(secondary===primary)secondary=goals[(goals.indexOf(primary)+1)%goals.length];
    return {traits,primaryGoal:primary,secondaryGoals:[secondary],assignedDay:Math.max(1,Number(day)||1),goalVersion:1};
  }
  function integerLevel(value){return Math.max(1,Math.floor(Number(value)||1));}
  const TERRITORY_GROUP_LEVEL=5;
  function createRivalPersonalIdentity(tileId,seed,options={}){
    const territoryId=String(tileId);
    const origin=String(options.originByTerritory?.[territoryId]||"").trim();
    if(!origin)throw new Error("Cannot name rival Demon Lord "+territoryId+": its home territory has no country-origin mapping.");
    const pool=options.characterNameData?.[origin];
    if(!pool)throw new Error("Cannot name rival Demon Lord "+territoryId+": the character-name dataset is missing origin \""+origin+"\".");
    const maleNames=Array.isArray(pool.maleFirstNames)?pool.maleFirstNames:[];
    const femaleNames=Array.isArray(pool.femaleFirstNames)?pool.femaleFirstNames:[];
    const lastNames=Array.isArray(pool.lastNames)?pool.lastNames:[];
    if(!maleNames.length||!femaleNames.length||!lastNames.length)
      throw new Error("Cannot name rival Demon Lord "+territoryId+": origin \""+origin+"\" is missing male, female, or surname entries.");
    const gender=randomUnit(seed,"rival-demon-lord-gender|"+territoryId)<0.5?"Male":"Female";
    const firstNames=gender==="Male"?maleNames:femaleNames;
    const firstIndex=Math.floor(randomUnit(seed,"rival-demon-lord-first|"+territoryId)*firstNames.length);
    const lastIndex=Math.floor(randomUnit(seed,"rival-demon-lord-last|"+territoryId)*lastNames.length);
    const firstName=String(firstNames[Math.min(firstNames.length-1,firstIndex)]||"").trim();
    const lastName=String(lastNames[Math.min(lastNames.length-1,lastIndex)]||"").trim();
    if(!firstName||!lastName)throw new Error("Cannot name rival Demon Lord "+territoryId+": origin \""+origin+"\" produced an empty name.");
    return {name:firstName+" "+lastName,firstName,lastName,gender,sex:gender,nameOrigin:origin};
  }
  function createRivalRecord(tileId,cohortId,seed,options={}){
    const id="rival-demon-lord:"+String(tileId);
    const raceId=options.raceByTerritory?.[String(tileId)]||options.raceId;
    const race=RACE_DISTRIBUTION.find(item=>item.id===raceId);
    if(!race)throw new Error("A guaranteed race assignment is required for "+id+".");
    const assignedRaceDefinitionId="demon_lord_"+race.id;
    const assignedRaceDefinition=options.creatureDefinitions?.[assignedRaceDefinitionId]||null;
    if(!assignedRaceDefinition?.isDemonLordRaceTemplate)throw new Error("The canonical assigned-race profile is missing for "+assignedRaceDefinitionId+".");
    const definition=options.creatureDefinitions?.demon_lord||null;
    if(!definition?.isDemonLord)throw new Error("The canonical unselected Demon Lord profile is missing.");
    const personalIdentity=createRivalPersonalIdentity(tileId,seed,options);
    const style=choosePlaystyle(seed,id);
    const leadership=typeof options.createLeadershipProfile==="function"
      ?options.createLeadershipProfile(id,tileId)
      :defaultLeadershipProfile(seed,id,options.day);
    const baseResources=definition.baseResources||{hp:definition.hp||100,stamina:100,mana:100};
    const statRanks={...(definition.baseStatRanks||Object.fromEntries(STAT_NAMES.map(name=>[name,"E"])))};
    const maxHP=Math.max(1,Number(baseResources.hp)||100);
    const maxStamina=Math.max(1,Number(baseResources.stamina)||100);
    const maxMana=Math.max(1,Number(baseResources.mana)||100);
    const territoryIds=[String(tileId)];
    const maxAP=getMaximumAP(1,territoryIds.length);
    const creatureBaseData={
      baseXP:Number(definition.baseXP)||3000,baseResources:{hp:maxHP,stamina:maxStamina,mana:maxMana},
      baseStatRanks:statRanks,humanStatEquivalencies:definition.humanStatEquivalencies||{},
      demonLordStatBonuses:definition.demonLordStatBonuses||{},
      hp:Number(definition.hp)||maxHP,damage:Number(definition.damage)||8,
      speed:Number(definition.speed)||10,range:Number(definition.range)||1,
      size:Number(definition.size)||1,maxStack:Number(definition.maxStack)||1,
      elementalAffinity:definition.elementalAffinity||"dark",
      attackElement:definition.attackElement||definition.elementalAffinity||"dark"
    };
    const mainCohort=String(cohortId||"A");
    const subCohort=String(options.subCohortId||mainCohort+"1");
    return {
      schemaVersion:2,id,name:personalIdentity.name,
      gender:personalIdentity.gender,sex:personalIdentity.sex,nameOrigin:personalIdentity.nameOrigin,
      firstName:personalIdentity.firstName,lastName:personalIdentity.lastName,
      identity:{race:race.id,assignedRace:race.id,elementalAffinity:assignedRaceDefinition.elementalAffinity||race.elementalAffinity,
        gender:personalIdentity.gender,nameOrigin:personalIdentity.nameOrigin,
        creatureDefinitionId:"demon_lord",assignedRaceDefinitionId,raceSpawnWeight:race.weight,
        assignmentType:"guaranteed_quota",activationLevel:3},
      race:race.id,assignedRace:race.id,activeRace:"demon_lord",
      elementalAffinity:creatureBaseData.elementalAffinity,
      assignedElementalAffinity:assignedRaceDefinition.elementalAffinity||race.elementalAffinity,
      species:definition.species||"demon_lord",creatureDefinitionId:"demon_lord",
      assignedRaceDefinitionId,raceChosen:false,assignedRacePending:true,creatureBaseData,
      level:1,xp:0,totalXP:0,rank:definition.rank||"E",stats:statRanks,
      statInvestments:Object.fromEntries(STAT_NAMES.map(name=>[name,0])),
      hp:maxHP,maxHp:maxHP,stamina:maxStamina,maxStamina,mana:maxMana,maxMana,
      injuries:[],skills:[],equipment:{},nationalLeadership:leadership,personality:leadership,
      playstyle:{id:style.id,name:style.name,preferredActions:[...style.preferredActions],preferredActionShare:.65,otherActionShare:.35},
      worldSeed:Math.max(1,Math.floor(Number(seed)||1)),homeTerritoryId:String(tileId),territoryIds,territoryCount:1,
      territoryGroups:[{id:"main",territoryIds:[String(tileId)],vassalIds:[],unsupervisedSinceDay:null}],
      territoryGroupsUnlocked:false,
      initialSpGiftApplied:false,initialNeighborIntelApplied:false,initialNeighborIntel:null,
      dungeon:{templateId:"demon-lord-starter-dungeon-v1",generated:false,layoutGenerated:false,revision:0,terrain:String(options.terrainByTerritory?.[String(tileId)]||"plains"),floorCount:1,estimatedFloorCount:1,trapCount:1,constructionSkipsPending:1,constructionSkipsConsumed:0,constructionAPCredit:0,pendingFloorCount:0,levelsGainedSinceGeneration:0,generatedThroughLevel:1},
      armies:{stacks:[]},vassals:[],prisoners:[],prisonerHistory:[],prisonerSystem:{lastProcessedDay:1,lastWillActionDay:0},
      resources:{gold:0,silver:0,copper:0,food:0,inventoryItems:[],offerPool:[]},
      ap:{maxPerTurn:maxAP,simulationBudgetPerCycle:getSimulationAPBudget(1,territoryIds.length),remainingSimulationAP:0,surrenderBonus:0,surrenderBonusOfferIds:[]},
      threat:0,infamy:0,averageIntelLevel:0,intelligence:{knownTargets:[],reports:[]},
      relationships:[],territorialClaims:[],activeExpeditionId:null,cohortId:mainCohort,subCohortId:subCohort,status:"active",
      scheduler:{lastSimulatedGlobalTurn:0,lastVassalRecruitmentGlobalTurn:Math.max(0,Math.floor(Number(options.globalTurn)||((Math.max(1,Math.floor(Number(options.day)||1))-1)*3))),lastSimulatedDay:0,lastSimulatedSubCohort:null,nextSimulationGlobalTurn:null,pendingEvents:[]}
    };
  }
  function yieldToEventLoop(){return new Promise(resolve=>setTimeout(resolve,0));}
  // Cohort turns hand control back after a short slice so clicks and drawing can run.
  // MessageChannel is used because hidden tabs heavily throttle timers.
  const SLICE_MS=12;
  let sliceStart=Date.now();
  async function yieldIfSliceUsed(){
    if(Date.now()-sliceStart<SLICE_MS)return;
    if(typeof MessageChannel==="function")await new Promise(resolve=>{
      const channel=new MessageChannel();
      channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};
      channel.port2.postMessage(0);
    });
    else await yieldToEventLoop();
    sliceStart=Date.now();
  }
  async function generateCohorts(options={}){
    const territoryIds=[...new Set((options.territoryIds||[]).map(String).filter(Boolean))];
    const seed=Math.max(1,Math.floor(Number(options.seed)||1));
    const databaseId=String(options.databaseId||options.setId||("runtime_"+seed+"_"+Date.now()));
    const batchSize=Math.max(1,Math.floor(Number(options.batchSize)||50));
    const globalTurn=Math.max(1,Math.floor(Number(options.globalTurn)||((Math.max(1,Math.floor(Number(options.day)||1))-1)*3+1)));
    const sorted=[...territoryIds].sort((a,b)=>{
      const left=stableHash(seed+"|cohort-order|"+a),right=stableHash(seed+"|cohort-order|"+b);
      return left-right||a.localeCompare(b);
    });
    const raceAssignments=assignGuaranteedRaces(sorted,seed);
    const cohortIds={A:[],B:[],C:[]};
    const subCohortIds=Object.fromEntries(SUB_COHORT_IDS.map(id=>[id,[]]));
    const records=[],territoryToDemonLordId={};
    let processed=0;
    for(let i=0;i<sorted.length;i++){
      const tileId=sorted[i],cohortId=COHORT_IDS[i%COHORT_IDS.length];
      const cohortLocalIndex=Math.floor(i/COHORT_IDS.length);
      const subCohortId=cohortId+String((cohortLocalIndex%3)+1);
      const record=createRivalRecord(tileId,cohortId,seed,{...options,subCohortId,raceByTerritory:raceAssignments.raceByTerritory});
      records.push(record);cohortIds[cohortId].push(record.id);subCohortIds[subCohortId].push(record.id);
      territoryToDemonLordId[tileId]=record.id;
      processed++;
      if(typeof options.onProgress==="function"&&(processed===territoryIds.length||processed%batchSize===0))
        options.onProgress({processed,total:territoryIds.length,cohortId,subCohortId});
      if(processed%batchSize===0)await yieldToEventLoop();
    }
    const recordByTerritory=new Map(records.map(record=>[String(record.homeTerritoryId),record]));
    for(const record of records){
      const candidates=[...new Set((options.neighborDemonLordTerritoriesByTerritory?.[String(record.homeTerritoryId)]||[]).map(String))]
        .filter(tileId=>tileId!==String(record.homeTerritoryId)&&recordByTerritory.has(tileId))
        .sort((a,b)=>a.localeCompare(b));
      if(!candidates.length)continue;
      const hash=stableHash(seed+"|starting-neighbor-intel|"+record.id);
      const neighborTileId=candidates[hash%candidates.length];
      const neighbor=recordByTerritory.get(neighborTileId);
      record.initialNeighborIntel={
        receiptKey:"starting-neighbor-intel-v1",neighborDemonLordId:String(neighbor.id),
        neighborName:String(neighbor.name||neighbor.id),neighborTileId,
        dungeonSiteId:"war-dungeon-"+String(neighbor.id)+"-"+neighborTileId,terrain:String(options.terrainByTerritory?.[neighborTileId]||"plains")
      };
    }
    const counts=Object.fromEntries(RACE_DISTRIBUTION.map(race=>[race.id,0]));
    for(const record of records)counts[record.race]++;
    return {databaseId,records,index:{
      schemaVersion:3,ready:true,status:"ready",databaseId,storageSetId:databaseId,
      activeDemonLordCount:processed,
      cohortCounts:Object.fromEntries(COHORT_IDS.map(id=>[id,cohortIds[id].length])),
      subCohortCounts:Object.fromEntries(SUB_COHORT_IDS.map(id=>[id,subCohortIds[id].length])),
      cohortIds,subCohortIds,territoryToDemonLordId,raceCounts:counts,
      raceDistribution:RACE_DISTRIBUTION.map(race=>({id:race.id,weight:race.weight})),
      lastProcessedGlobalTurn:globalTurn-1,lastProcessedDay:Math.floor((globalTurn-1)/3),
      lastProcessedCohort:null,lastProcessedSubCohort:null
    }};
  }
  function recordKey(databaseId,lordId){
    if(!databaseId||!lordId)throw new Error("A Demon Lord database ID and Lord ID are required.");
    return "demonlord_record:"+String(databaseId)+":"+String(lordId);
  }
  function legacyCohortKey(databaseId,cohortId){
    if(!databaseId||!COHORT_IDS.includes(String(cohortId)))throw new Error("A valid legacy Demon Lord cohort key is required.");
    return "demonlord_cohort:"+String(databaseId)+":"+String(cohortId);
  }
  function reviewTerritoryGroups(lord, currentDay) {
    const result = { reviewed: false, consolidated: [], retained: [], skipped: [] };
    if (!warManagement?.ensureTerritoryGroups || !warManagement?.evaluateTerritoryGroupRetention ||
        !warManagement?.consolidateTerritoryGroup) return result;
    const day = Math.max(1, Math.floor(Number(currentDay) || 1));
    lord.scheduler = lord.scheduler && typeof lord.scheduler === "object" ? lord.scheduler : {};
    const cadence = Math.max(1, Math.floor(Number(warManagement.TERRITORY_GROUP_REVIEW_DAYS) || 30));
    const lastReviewDay = Math.max(0, Math.floor(Number(lord.scheduler.lastTerritoryGroupReviewDay) || 0));
    if (lastReviewDay === 0) {
      // Seed old saves with a review baseline instead of immediately restructuring
      // an existing group as soon as its first new strategic cycle is processed.
      lord.scheduler.lastTerritoryGroupReviewDay = day;
      return result;
    }
    if (day - lastReviewDay < cadence) return result;
    const groups = warManagement.ensureTerritoryGroups(lord).filter(group => group.id !== "main");
    for (const group of groups) {
      const overseerId = String(group.overseerVassalId || group.vassalIds?.[0] || "");
      const overseer = (Array.isArray(lord.vassals) ? lord.vassals : []).find(vassal => String(vassal?.id || "") === overseerId);
      // Missing/invalid oversight remains under the established seven-day forced
      // unstaffed-collapse rule; it is not a voluntary AP-efficiency consolidation.
      const status = String(overseer?.status || "loyal").toLowerCase();
      if (!overseer || ["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(status) ||
          Number(overseer.hp ?? overseer.maxHp ?? 1) <= 0 || overseer.expeditionId || overseer.intelMissionId) {
        result.skipped.push({ groupId: group.id, reason: "no_available_overseer" });
        continue;
      }
      const decision = warManagement.evaluateTerritoryGroupRetention(lord, group.id, { day });
      if (decision.keep) {
        group.lastRetentionReviewDay = day;
        group.lastRetentionScore = decision.score;
        result.retained.push({ groupId: group.id, score: decision.score });
      } else {
        const consolidation = warManagement.consolidateTerritoryGroup(lord, group.id);
        result.consolidated.push({ ...consolidation, score: decision.score });
      }
    }
    lord.scheduler.lastTerritoryGroupReviewDay = day;
    result.reviewed = true;
    return result;
  }

  async function runLordStrategicCycle(lord,options={}){
    if(!lord||!lord.id)throw new Error("A persistent Demon Lord record is required.");
    const getAvailableActions=options.getAvailableActions||(()=>[]);
    const executeAction=options.executeAction||(()=>null);
    const getAvailableGroupActions=options.getAvailableGroupActions||(()=>[]);
    const executeGroupAction=options.executeGroupAction||(()=>null);
    const maxActions=Math.max(1,Math.floor(Number(options.maxActions)||1000));
    const maxGroupActionsPerGroup=Math.max(0,Math.floor(Number(options.maxGroupActionsPerGroup??2)));
    const day=Math.max(1,Math.floor(Number(options.day)||1));
    const dungeonProgress=lord.dungeon&&typeof lord.dungeon==="object"?lord.dungeon:(lord.dungeon={});
    const skipsPending=Math.max(0,Math.floor(Number(dungeonProgress.constructionSkipsPending)||0));

    const recruitmentGlobalTurn=Math.max(1,Math.floor(Number(options.globalTurn)||((day-1)*3+1)));
    const recruitmentCycleEndTurn=recruitmentGlobalTurn+SIMULATED_TURNS_PER_COHORT_CYCLE-1;
    const recruitmentGroups=Math.max(1,Array.isArray(lord.territoryGroups)?lord.territoryGroups.length:1);
    const recruitmentMaximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1,recruitmentGroups,lord.ap?.surrenderBonus);
    const recruitmentLockStart=Math.max(0,Math.floor(Number(lord.divineWarAPLockStartTurn)||0));
    const recruitmentLockEnd=Math.max(0,Math.floor(Number(lord.divineWarAPLockUntilTurn)||0));
    const recruitmentSuppressedTurns=recruitmentLockStart>0&&recruitmentLockEnd>=recruitmentLockStart
      ?Math.max(0,Math.min(recruitmentCycleEndTurn,recruitmentLockEnd)-Math.max(recruitmentGlobalTurn,recruitmentLockStart)+1):0;
    const recruitmentAvailableTurns=Math.max(0,SIMULATED_TURNS_PER_COHORT_CYCLE-recruitmentSuppressedTurns);
    // This cycle handles one persistent Lord only. A successful recruitment below
    // exhausts this Lord's personal AP budget; other Lords in the same batch are
    // processed independently by processDueCohorts and retain their own AP.
    const vassalRecruitment=typeof options.processVassalRecruitment==="function"
      ?await options.processVassalRecruitment(lord,{day,globalTurn:recruitmentGlobalTurn,cycleStartTurn:recruitmentGlobalTurn,
        cycleEndTurn:recruitmentCycleEndTurn,maximumAP:recruitmentMaximumAP,availableTurns:recruitmentAvailableTurns})
      :null;
    const recruitedVassalCount=Math.max(0,Math.floor(Number(vassalRecruitment?.recruitedCount??vassalRecruitment?.recruited?.length)||0));
    if(recruitedVassalCount>0){
      const apSpent=recruitmentMaximumAP*recruitmentAvailableTurns;
      const recruitmentHistory=[{id:"vassal_recruitment",apCost:apSpent,
        result:recruitedVassalCount+" Vassal(s) were recruited; this Demon Lord committed their own full nine-turn AP budget to recruitment. Other Lords in the same cohort batch keep their own AP and continue processing."}];
      lord.ap=lord.ap&&typeof lord.ap==="object"?lord.ap:{};
      lord.ap.maxPerTurn=recruitmentMaximumAP;
      lord.ap.simulationBudgetPerCycle=recruitmentMaximumAP*SIMULATED_TURNS_PER_COHORT_CYCLE;
      lord.ap.lastUnusedAP=0;
      lord.ap.remainingSimulationAP=0;
      lord.scheduler=lord.scheduler&&typeof lord.scheduler==="object"?lord.scheduler:{};
      lord.scheduler.lastSimulatedGlobalTurn=recruitmentGlobalTurn;
      lord.scheduler.lastSimulatedDay=Math.ceil(recruitmentGlobalTurn/3);
      lord.scheduler.lastSimulatedSubCohort=options.subCohortId||getScheduledCohortForTurn(recruitmentGlobalTurn);
      lord.scheduler.lastSimulationActionCount=0;
      lord.scheduler.lastSimulationProgressFraction=1;
      lord.scheduler.lastSimulationHistory=recruitmentHistory;
      return {lordId:lord.id,globalTurn:recruitmentGlobalTurn,cycleEndTurn:recruitmentCycleEndTurn,
        actionsTaken:0,parentActionsTaken:0,groupActionsTaken:0,remainingAPDiscarded:apSpent,
        maximumAP:recruitmentMaximumAP,recruitmentConsumedCycle:true,vassalRecruitment,
        constructionSkip:false,breedingAPReserved:0,
        groupReview:{reviewed:false,retained:[],consolidated:[]},
        troopCommand:{commands:[],commandedGroups:0},history:recruitmentHistory};
    }
    if(skipsPending>0){
      const groups=Math.max(1,Array.isArray(lord.territoryGroups)?lord.territoryGroups.length:1);
      const constructionAllowance=getSimulationAPBudget(lord.level,lord.territoryCount||lord.territoryIds?.length||1,groups,lord.ap?.surrenderBonus);
      const globalTurn=Math.max(1,Math.floor(Number(options.globalTurn)||((day-1)*3+1)));
      const maximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1,groups,lord.ap?.surrenderBonus);
      const breedingCycle=typeof options.processBreedingCycle==="function"
        ?await options.processBreedingCycle(lord,{day,globalTurn,cycleStartTurn:globalTurn,cycleEndTurn:globalTurn+8,maximumAP,availableTurns:SIMULATED_TURNS_PER_COHORT_CYCLE})
        :null;
      const breedingAPReserved=Math.max(0,Math.floor(Number(breedingCycle?.apReserved??breedingCycle)||0));
      const constructionAPAdded=Math.max(0,constructionAllowance-breedingAPReserved);
      dungeonProgress.constructionSkipsPending=skipsPending-1;
      dungeonProgress.constructionSkipsConsumed=Math.max(0,Math.floor(Number(dungeonProgress.constructionSkipsConsumed)||0))+1;
      dungeonProgress.constructionAPCredit=Math.max(0,Number(dungeonProgress.constructionAPCredit)||0)+constructionAPAdded;
      dungeonProgress.lastConstructionSkipGlobalTurn=globalTurn;
      dungeonProgress.lastConstructionSkipDay=Math.ceil(globalTurn/3);
      lord.scheduler=lord.scheduler&&typeof lord.scheduler==="object"?lord.scheduler:{};
      lord.scheduler.lastSimulatedGlobalTurn=globalTurn;
      lord.scheduler.lastSimulatedDay=Math.ceil(globalTurn/3);
      lord.scheduler.lastSimulatedSubCohort=options.subCohortId||getScheduledCohortForTurn(globalTurn);
      lord.scheduler.lastSimulationActionCount=0;
      lord.scheduler.lastSimulationProgressFraction=1;
      lord.scheduler.lastSimulationHistory=[{id:"dungeon_construction_skip",apCost:0,
        result:"This Demon Lord used the entire nine-global-turn cohort opportunity to construct or reorganize the lair."}];
      lord.ap=lord.ap&&typeof lord.ap==="object"?lord.ap:{};
      lord.ap.maxPerTurn=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1,groups,lord.ap?.surrenderBonus);
      lord.ap.simulationBudgetPerCycle=constructionAllowance;
      lord.ap.lastUnusedAP=0;
      lord.ap.remainingSimulationAP=0;
      lord.ap.constructionAPCredit=Math.max(0,Number(dungeonProgress.constructionAPCredit)||0);
      const constructionHistory=[{id:"dungeon_construction_skip",apCost:0,
        result:"This Demon Lord used the entire nine-global-turn cohort opportunity to construct or reorganize the lair."}];
      if(breedingAPReserved>0)constructionHistory.push({id:"hybrid_breeding_ap_reservation",apCost:breedingAPReserved,
        result:"Hybrid gestation reserved AP before construction credit was allocated."});
      lord.scheduler.lastSimulationHistory=constructionHistory;
      return {lordId:lord.id,globalTurn,actionsTaken:0,parentActionsTaken:0,groupActionsTaken:0,
        remainingAPDiscarded:0,maximumAP:lord.ap.maxPerTurn,constructionSkip:true,constructionAPAdded,
        breedingAPReserved,
        groupReview:{reviewed:false,retained:[],consolidated:[]},
        troopCommand:{commands:[],commandedGroups:0},history:[...lord.scheduler.lastSimulationHistory]};
    }
    if(integerLevel(lord.level)>=TERRITORY_GROUP_LEVEL)lord.territoryGroupsUnlocked=true;
    if(warManagement?.processTerritoryGroups)warManagement.processTerritoryGroups(lord,day);
    const groupReview=reviewTerritoryGroups(lord,day);
    const groupCount=Math.max(1,Array.isArray(lord.territoryGroups)?lord.territoryGroups.length:1);
    let maximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1,groupCount,lord.ap?.surrenderBonus);
    const simulationGlobalTurn=Math.max(1,Math.floor(Number(options.globalTurn)||((day-1)*3+1)));
    const cycleStartTurn=simulationGlobalTurn,cycleEndTurn=simulationGlobalTurn+SIMULATED_TURNS_PER_COHORT_CYCLE-1;
    const lockStart=Math.max(0,Math.floor(Number(lord.divineWarAPLockStartTurn)||0));
    const lockEnd=Math.max(0,Math.floor(Number(lord.divineWarAPLockUntilTurn)||0));
    const suppressedTurns=lockStart>0&&lockEnd>=lockStart
      ?Math.max(0,Math.min(cycleEndTurn,lockEnd)-Math.max(cycleStartTurn,lockStart)+1):0;
    const availableTurns=Math.max(0,SIMULATED_TURNS_PER_COHORT_CYCLE-suppressedTurns);
    const breedingCycle=typeof options.processBreedingCycle==="function"
      ?await options.processBreedingCycle(lord,{day,globalTurn:simulationGlobalTurn,cycleStartTurn,cycleEndTurn,maximumAP,availableTurns})
      :null;
    const breedingAPReserved=Math.max(0,Math.floor(Number(breedingCycle?.apReserved??breedingCycle)||0));
    const initialBudget=Math.max(0,maximumAP*availableTurns-breedingAPReserved);
    let remainingAP=initialBudget,actionsTaken=0,groupActionsTaken=0,guard=0;
    const history=[];
    if(breedingAPReserved>0)history.push({id:"hybrid_breeding_ap_reservation",apCost:breedingAPReserved,
      result:"Hybrid gestation reserved AP across this nine-turn cohort cycle."});
    let lastReportedActionCount=0,lastReportedActionAt=Date.now();
    const reportLordActionProgress=()=>{
      const actionCount=actionsTaken+groupActionsTaken,now=Date.now();
      if(actionCount-lastReportedActionCount<25&&now-lastReportedActionAt<5000)return;
      lastReportedActionCount=actionCount;lastReportedActionAt=now;
      if(typeof options.onLordActionProgress==="function")
        options.onLordActionProgress({lordId:String(lord.id),actionCount,parentActionsTaken:actionsTaken,groupActionsTaken});
    };
    if(suppressedTurns>0)history.push({id:"divine_war_ap_lock",apCost:0,result:suppressedTurns+" world turns of this cohort cycle cannot regenerate AP."});

    // Overseer decisions use the same group-adjusted AP pool as the Demon Lord.
    // They receive no personal AP allowance, do not regenerate AP, and cannot
    // create AP. Only local dungeon-management actions are offered to them.
    const troopCommand = warManagement?.commandTerritoryGroups
      ? warManagement.commandTerritoryGroups(lord,day) : { commands: [], commandedGroups: 0 };
    if(typeof options.onTerritoryGroupCommand==="function")
      await options.onTerritoryGroupCommand(lord,troopCommand,{day,globalTurn:simulationGlobalTurn,maximumAP,remainingAP});
    const delegatedGroups=(warManagement?.ensureTerritoryGroups
      ? warManagement.ensureTerritoryGroups(lord).filter(group=>group.id!=="main") : []);
    for(const group of delegatedGroups){
      if(remainingAP<=0||maxGroupActionsPerGroup<=0)break;
      const overseerId=String(group.overseerVassalId||group.vassalIds?.[0]||"");
      const overseer=(Array.isArray(lord.vassals)?lord.vassals:[]).find(vassal=>String(vassal?.id||"")===overseerId);
      if(!overseer||!troopCommand.commands?.some(command=>command.groupId===group.id&&command.status!=="uncommanded"||command.groupId===group.id&&command.overseerVassalId))continue;
      let groupGuard=0;
      while(remainingAP>0&&groupGuard++<maxGroupActionsPerGroup){
        await yieldIfSliceUsed();
        const context={day,globalTurn:simulationGlobalTurn,cycleEndTurn,remainingAP,maximumAP,
          actionsTaken,groupActionsTaken,groupId:group.id,overseerId};
        const available=await getAvailableGroupActions(lord,group,context);
        const legal=(Array.isArray(available)?available:[]).filter(action=>{
          const cost=Number(action?.apCost??action?.cost??0);
          return action?.id&&Number.isFinite(cost)&&cost>0&&cost<=remainingAP;
        });
        if(!legal.length)break;
        let overseerStyle=overseer.playstyle;
        if(!overseerStyle?.id){
          const chosenStyle=choosePlaystyle(options.seed||lord.worldSeed||1,String(lord.id)+"|territory-overseer|"+String(overseer.id));
          overseerStyle={id:chosenStyle.id,name:chosenStyle.name,preferredActions:[...chosenStyle.preferredActions]};
          overseer.playstyle=overseerStyle;
        }
        const personality=overseer.nationalLeadership||overseer.personality||lord.nationalLeadership||lord.personality||{};
        const selected=chooseStrategicAction(legal,overseerStyle.id||group.playstyleId,
          personality,options.seed||1,String(lord.id)+"|"+group.id+"|"+overseer.id+"|"+simulationGlobalTurn+"|"+groupActionsTaken);
        if(!selected)break;
        const result=await executeGroupAction(lord,group,overseer,selected,context);
        if(!result||result.success===false)break;
        const cost=Number(result.apCost??selected.apCost??selected.cost);
        if(!Number.isFinite(cost)||cost<=0)break;
        if(cost>remainingAP+1e-9)throw new Error("Territory overseer exceeded the shared Demon Lord AP budget: "+selected.id+".");
        remainingAP=Math.max(0,remainingAP-cost);
        groupActionsTaken++;
        history.push({id:"group:"+group.id+":"+String(selected.id),apCost:cost,result:result.event||null});
        reportLordActionProgress();
      }
    }

    while(remainingAP>0&&guard++<maxActions){
      await yieldIfSliceUsed();
      const available=await getAvailableActions(lord,{day,globalTurn:simulationGlobalTurn,cycleEndTurn,remainingAP,maximumAP,actionsTaken,groupActionsTaken});
      const legal=(Array.isArray(available)?available:[]).filter(action=>{
        const cost=Number(action?.apCost??action?.cost??0);
        return action?.id&&(!Number.isFinite(cost)||cost<=0||cost<=remainingAP);
      });
      if(!legal.length)break;
      const selected=chooseStrategicAction(legal,lord.playstyle?.id,lord.nationalLeadership||lord.personality,
        options.seed||1,String(lord.id)+"|"+String(simulationGlobalTurn)+"|"+actionsTaken);
      if(!selected)break;
      const result=await executeAction(lord,selected,{day,globalTurn:simulationGlobalTurn,cycleEndTurn,remainingAP,maximumAP,actionsTaken,groupActionsTaken});
      if(!result||result.success===false)break;
      const cost=Number(result.apCost??selected.apCost??selected.cost);
      if(!Number.isFinite(cost)||cost<=0)break;
      if(cost>remainingAP+1e-9)throw new Error("Rival Demon Lord action exceeded its remaining AP budget: "+selected.id+".");
      remainingAP=Math.max(0,remainingAP-cost);actionsTaken++;
      history.push({id:String(selected.id),apCost:cost,result:result.event||null});
      reportLordActionProgress();
      const nextGroupCount=Math.max(1,Array.isArray(lord.territoryGroups)?lord.territoryGroups.length:1);
      const nextMaximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1,nextGroupCount,lord.ap?.surrenderBonus);
      if(nextMaximumAP!==maximumAP){
        const oldCycleBudget=maximumAP*Math.max(1,availableTurns);
        const remainingFraction=oldCycleBudget>0?remainingAP/oldCycleBudget:0;
        remainingAP=oldCycleBudget>0?Math.max(0,remainingAP+(nextMaximumAP-maximumAP)*availableTurns*remainingFraction):0;
        maximumAP=nextMaximumAP;
      }
    }
    if(guard>=maxActions&&remainingAP>0)history.push({id:"simulation_action_limit",apCost:0,result:"Action limit reached; remaining AP discarded."});
    lord.ap=lord.ap&&typeof lord.ap==="object"?lord.ap:{};
    lord.ap.maxPerTurn=maximumAP;
    lord.ap.simulationBudgetPerCycle=maximumAP*SIMULATED_TURNS_PER_COHORT_CYCLE;
    lord.ap.lastUnusedAP=remainingAP;
    lord.ap.remainingSimulationAP=0;
    lord.ap.divineWarLockedTurns=suppressedTurns;
    lord.ap.divineWarAvailableTurns=availableTurns;
    lord.scheduler=lord.scheduler&&typeof lord.scheduler==="object"?lord.scheduler:{};
    lord.scheduler.lastSimulatedGlobalTurn=simulationGlobalTurn;
    lord.scheduler.lastSimulatedDay=Math.ceil(simulationGlobalTurn/3);
    lord.scheduler.lastSimulatedSubCohort=options.subCohortId||getScheduledCohortForTurn(simulationGlobalTurn);
    lord.scheduler.lastSimulationActionCount=actionsTaken+groupActionsTaken;
    lord.scheduler.lastSimulationProgressFraction=initialBudget>0?Math.max(0,Math.min(1,1-remainingAP/initialBudget)):1;
    lord.scheduler.lastSimulationHistory=history.slice(-25);
    return {lordId:lord.id,globalTurn:simulationGlobalTurn,actionsTaken:actionsTaken+groupActionsTaken,
      parentActionsTaken:actionsTaken,groupActionsTaken,remainingAPDiscarded:remainingAP,maximumAP,groupReview,troopCommand,history};
  }
  async function processDueCohorts(index,targetGlobalTurn,io={},strategy={}){
    if(!index||!index.ready)throw new Error("The unified Demon Lord database index is not ready.");
    if(typeof io.loadRecords!=="function"||typeof io.saveRecords!=="function")
      throw new Error("Cohort processing requires loadRecords and saveRecords database adapters.");
    const endTurn=Math.max(0,Math.floor(Number(targetGlobalTurn)||0));
    const legacyLastTurn=Math.max(0,Math.floor(Number(index.lastProcessedDay)||0)*3);
    let nextTurn=Math.max(1,Math.floor(Number(index.lastProcessedGlobalTurn??legacyLastTurn)||0)+1);
    if(!index.subCohortIds&&index.cohortIds){
      index.subCohortIds=Object.fromEntries(SUB_COHORT_IDS.map(id=>[id,[]]));
      for(const cohortId of COHORT_IDS){
        const ids=Array.isArray(index.cohortIds[cohortId])?index.cohortIds[cohortId]:[];
        ids.forEach((lordId,i)=>index.subCohortIds[cohortId+String((i%3)+1)].push(lordId));
      }
      index.subCohortCounts=Object.fromEntries(SUB_COHORT_IDS.map(id=>[id,index.subCohortIds[id].length]));
      index.schemaVersion=Math.max(3,Math.floor(Number(index.schemaVersion)||0));
    }
    const cycles=[];
    const batchSize=Math.max(1,Math.floor(Number(strategy.batchSize)||25));
    while(nextTurn<=endTurn){
      const subCohortId=getScheduledCohortForTurn(nextTurn);
      const cohortId=getMainCohortForSubCohort(subCohortId);
      const ids=Array.isArray(index.subCohortIds?.[subCohortId])?index.subCohortIds[subCohortId]:[];
      const day=Math.ceil(nextTurn/3);
      const lordResults=[];let recordsProcessed=0,activeProcessed=0;
      if(typeof strategy.onSubCohortStart==="function")
        strategy.onSubCohortStart({day,globalTurn:nextTurn,cohortId,subCohortId,processed:0,total:ids.length,batchSize});
      for(let start=0;start<ids.length;start+=batchSize){
        const batchIds=ids.slice(start,start+batchSize);
        const batchNumber=Math.floor(start/batchSize)+1;
        const batchEnd=Math.min(start+batchSize,ids.length);
        if(typeof strategy.onBatchStart==="function")
          strategy.onBatchStart({day,globalTurn:nextTurn,cohortId,subCohortId,batchNumber,batchStart:start+1,batchEnd,processed:start,total:ids.length});
        const records=await io.loadRecords(batchIds);
        if(typeof strategy.onBatchLoaded==="function")
          strategy.onBatchLoaded({day,globalTurn:nextTurn,cohortId,subCohortId,batchNumber,batchStart:start+1,batchEnd,loaded:records.length,processed:start,total:ids.length});
        recordsProcessed+=records.length;
        let processedInBatch=0;
        for(const lord of records){
          processedInBatch++;
          const position=Math.min(start+processedInBatch,ids.length);
          const lordId=String(lord?.id||batchIds[processedInBatch-1]||"");
          const lordContext={day,globalTurn:nextTurn,cohortId,subCohortId,lordId,position,total:ids.length,
            processed:position-1,batchNumber,batchStart:start+1,batchEnd};
          if(typeof strategy.onLordStart==="function")strategy.onLordStart(lordContext);
          if(lord){lord.cohortId=lord.cohortId||cohortId;lord.subCohortId=lord.subCohortId||subCohortId;}
          const previousGlobalTurn=Math.max(0,Math.floor(Number(lord?.scheduler?.lastSimulatedGlobalTurn)||0));
          const previousDay=Math.max(0,Math.floor(Number(lord?.scheduler?.lastSimulatedDay)||0));
          const lastSimulatedTurn=previousGlobalTurn>0?previousGlobalTurn:previousDay*3;
          let recordStatus="skipped",heartbeatTimer=null;
          if(lord&&!["dead","absorbed","vassalized","surrendered"].includes(String(lord.status||"active").toLowerCase())&&lastSimulatedTurn<nextTurn){
            const lordStartedAt=Date.now();
            if(typeof strategy.onLordHeartbeat==="function"){
              const heartbeatInterval=Math.max(1000,Math.floor(Number(strategy.lordHeartbeatIntervalMs)||5000));
              heartbeatTimer=setInterval(()=>strategy.onLordHeartbeat({...lordContext,elapsedMs:Date.now()-lordStartedAt}),heartbeatInterval);
            }
            try{
              const outcome=await runLordStrategicCycle(lord,{...strategy,day,globalTurn:nextTurn,subCohortId,seed:strategy.seed,
                onLordActionProgress:typeof strategy.onLordActionProgress==="function"
                  ?progress=>strategy.onLordActionProgress({...lordContext,...progress}):undefined});
              if(typeof strategy.onLordTurnEnd==="function")
                await strategy.onLordTurnEnd(lord,{day,globalTurn:nextTurn,cohortId,subCohortId,outcome});
              lordResults.push({lordId:outcome.lordId,actionsTaken:outcome.actionsTaken,
                remainingAPDiscarded:outcome.remainingAPDiscarded,maximumAP:outcome.maximumAP});
              activeProcessed++;
              recordStatus="processed";
            }finally{
              if(heartbeatTimer!==null)clearInterval(heartbeatTimer);
            }
          }
          if(typeof strategy.onLordComplete==="function")
            strategy.onLordComplete({...lordContext,processed:position,recordStatus});
          if(processedInBatch%5===0){
            if(typeof strategy.onBatchProgress==="function")
              strategy.onBatchProgress({day,globalTurn:nextTurn,cohortId,subCohortId,
                processed:Math.min(start+processedInBatch,ids.length),total:ids.length});
          }
          await yieldIfSliceUsed();
        }
        if(records.length)await io.saveRecords(records);
        if(typeof strategy.onBatchSaved==="function")strategy.onBatchSaved(records);
        if(typeof strategy.onBatchPersisted==="function")
          strategy.onBatchPersisted({day,globalTurn:nextTurn,cohortId,subCohortId,batchNumber,batchStart:start+1,batchEnd,
            processed:Math.min(start+records.length,ids.length),total:ids.length});
        if(typeof strategy.onBatchProgress==="function")strategy.onBatchProgress({day,globalTurn:nextTurn,cohortId,subCohortId,
          processed:Math.min(start+batchSize,ids.length),total:ids.length});
      }
      index.lastProcessedGlobalTurn=nextTurn;
      index.lastProcessedDay=day;
      index.lastProcessedCohort=cohortId;
      index.lastProcessedSubCohort=subCohortId;
      cycles.push({day,globalTurn:nextTurn,cohortId,subCohortId,recordCount:recordsProcessed,activeProcessed,results:lordResults});
      if(typeof strategy.onSubCohortComplete==="function")
        strategy.onSubCohortComplete({day,globalTurn:nextTurn,cohortId,subCohortId,processed:ids.length,total:ids.length,recordCount:recordsProcessed,activeProcessed});
      nextTurn++;
    }
    return {processed:cycles.length>0,targetGlobalTurn:endTurn,cycles,
      lastProcessedGlobalTurn:index.lastProcessedGlobalTurn,lastProcessedDay:index.lastProcessedDay};
  }
  return Object.freeze({
    VERSION:3,RACE_DISTRIBUTION,RACE_WEIGHT_TOTAL,PERSONALITY_TRAITS,STAT_NAMES,COHORT_IDS,SUB_COHORT_IDS,
    SIMULATED_TURNS_PER_COHORT_CYCLE,PLAYSTYLES,stableHash,randomUnit,calculateRaceQuotas,
    territoryGroupAPMultiplier,
    assignGuaranteedRaces,choosePlaystyle,getMaximumAP,getSimulationAPBudget,
    adjustRemainingSimulationAP,getPlaystyleActionShare,chooseStrategicAction,getScheduledCohortForDay,getScheduledCohortForTurn,getMainCohortForSubCohort,
    createRivalRecord,generateCohorts,recordKey,legacyCohortKey,runLordStrategicCycle,processDueCohorts
  });
});
