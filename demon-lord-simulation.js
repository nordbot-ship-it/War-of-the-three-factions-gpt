/* Persistent rival Demon Lord database, race quotas, cohort scheduling and AP-batched strategy. */
(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DemonLordSimulation=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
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
  const SIMULATED_TURNS_PER_COHORT_CYCLE=9;
  const PLAYSTYLES=Object.freeze([
    Object.freeze({id:"fighter",name:"Fighter",preferredActions:Object.freeze(["personal_combat","frontline_deployment","lair_defense","personal_training"])}),
    Object.freeze({id:"trickster",name:"Trickster",preferredActions:Object.freeze(["trap_construction","kill_room_design","loot_bait","dungeon_misdirection"])}),
    Object.freeze({id:"zerger",name:"Zerger",preferredActions:Object.freeze(["cheap_unit_summon","mass_summon","elite_backline_equipment","swarm_deployment","resource_acquisition"])}),
    Object.freeze({id:"crafter",name:"Crafter",preferredActions:Object.freeze(["equipment_crafting","elite_vassal_equipment","gear_quality_upgrade","equipment_trade","resource_acquisition"])}),
    Object.freeze({id:"ambusher",name:"Ambusher",preferredActions:Object.freeze(["stealth_deployment","ambush_setup","travel_party_hunt","hidden_garrison"])}),
    Object.freeze({id:"head_on",name:"Head-on",preferredActions:Object.freeze(["open_army_deployment","direct_attack","strong_frontline","visible_force_projection"])}),
    Object.freeze({id:"general",name:"General",preferredActions:Object.freeze(["balanced_recruitment","formation_planning","army_composition","tactical_reinforcement"])}),
    Object.freeze({id:"mage",name:"Mage",preferredActions:Object.freeze(["mage_recruitment","frontline_protection","spellcaster_equipment","magical_support"])}),
    Object.freeze({id:"mastermind",name:"Mastermind",preferredActions:Object.freeze(["loot_bait","weak_entry_defense","deep_dungeon_elites","dungeon_deception"])}),
    Object.freeze({id:"intel_broker",name:"Intel Broker",preferredActions:Object.freeze(["intel_operation","intel_trade","diplomatic_intel_deal","opportunistic_expansion","war_opportunity_analysis","resource_acquisition"])})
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
  function getMaximumAP(level,totalTerritories){
    const safeLevel=Math.max(1,Math.floor(Number(level)||1));
    const territoryCount=Math.max(1,Math.floor(Number(totalTerritories)||1));
    return 100*(safeLevel+Math.max(0,territoryCount-1));
  }
  function getSimulationAPBudget(level,totalTerritories){
    return getMaximumAP(level,totalTerritories)*SIMULATED_TURNS_PER_COHORT_CYCLE;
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
  function defaultLeadershipProfile(seed,id,day){
    const traits={};for(const key of PERSONALITY_TRAITS)traits[key]=20+Math.floor(randomUnit(seed,String(id)+"|personality|"+key)*61);
    const goals=["strengthen_chaos","undermine_order","secure_resources","expand_influence","maintain_autonomy","protect_subjects"];
    const primary=goals[Math.floor(randomUnit(seed,String(id)+"|primary-goal")*goals.length)];
    let secondary=goals[Math.floor(randomUnit(seed,String(id)+"|secondary-goal")*goals.length)];
    if(secondary===primary)secondary=goals[(goals.indexOf(primary)+1)%goals.length];
    return {traits,primaryGoal:primary,secondaryGoals:[secondary],assignedDay:Math.max(1,Number(day)||1),goalVersion:1};
  }
  function createRivalRecord(tileId,cohortId,seed,options={}){
    const id="rival-demon-lord:"+String(tileId);
    const raceId=options.raceByTerritory?.[String(tileId)]||options.raceId;
    const race=RACE_DISTRIBUTION.find(item=>item.id===raceId);
    if(!race)throw new Error("A guaranteed race assignment is required for "+id+".");
    const creatureDefinitionId="demon_lord_"+race.id;
    const definition=options.creatureDefinitions?.[creatureDefinitionId]||null;
    if(!definition?.isDemonLordRaceTemplate)throw new Error("The canonical creature profile is missing for "+creatureDefinitionId+".");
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
      elementalAffinity:definition.elementalAffinity||race.elementalAffinity,
      attackElement:definition.attackElement||definition.elementalAffinity||race.elementalAffinity
    };
    return {
      schemaVersion:1,id,name:"Demon Lord "+String(tileId),
      identity:{race:race.id,elementalAffinity:creatureBaseData.elementalAffinity,
        creatureDefinitionId,raceSpawnWeight:race.weight,assignmentType:"guaranteed_quota"},
      race:race.id,elementalAffinity:creatureBaseData.elementalAffinity,species:definition.species||race.id,
      creatureDefinitionId,raceChosen:true,creatureBaseData,
      level:1,xp:0,totalXP:0,rank:definition.rank||"E",stats:statRanks,
      statInvestments:Object.fromEntries(STAT_NAMES.map(name=>[name,0])),
      hp:maxHP,maxHp:maxHP,stamina:maxStamina,maxStamina,mana:maxMana,maxMana,
      injuries:[],skills:[],equipment:{},nationalLeadership:leadership,personality:leadership,
      playstyle:{id:style.id,name:style.name,preferredActions:[...style.preferredActions],preferredActionShare:.65,otherActionShare:.35},
      worldSeed:Math.max(1,Math.floor(Number(seed)||1)),homeTerritoryId:String(tileId),territoryIds,territoryCount:1,
      dungeon:{templateId:"demon-lord-starter-dungeon-v1",generated:false,revision:0},
      armies:{stacks:[]},vassals:[],
      resources:{gold:0,silver:0,copper:0,food:0,weapons:[],armor:[]},
      ap:{maxPerTurn:maxAP,simulationBudgetPerCycle:getSimulationAPBudget(1,territoryIds.length),remainingSimulationAP:0},
      threat:0,infamy:0,averageIntelLevel:0,intelligence:{knownTargets:[],reports:[]},
      relationships:[],territorialClaims:[],activeExpeditionId:null,cohortId,status:"active",
      scheduler:{lastSimulatedGlobalTurn:0,lastSimulatedDay:0,nextSimulationGlobalTurn:null,pendingEvents:[]}
    };
  }
  function yieldToEventLoop(){return new Promise(resolve=>setTimeout(resolve,0));}
  async function generateCohorts(options={}){
    const territoryIds=[...new Set((options.territoryIds||[]).map(String).filter(Boolean))];
    const seed=Math.max(1,Math.floor(Number(options.seed)||1));
    const databaseId=String(options.databaseId||options.setId||("runtime_"+seed+"_"+Date.now()));
    const batchSize=Math.max(1,Math.floor(Number(options.batchSize)||50));
    const sorted=[...territoryIds].sort((a,b)=>{
      const left=stableHash(seed+"|cohort-order|"+a),right=stableHash(seed+"|cohort-order|"+b);
      return left-right||a.localeCompare(b);
    });
    const raceAssignments=assignGuaranteedRaces(sorted,seed);
    const cohortIds={A:[],B:[],C:[]},records=[],territoryToDemonLordId={};
    let processed=0;
    for(let i=0;i<sorted.length;i++){
      const tileId=sorted[i],cohortId=COHORT_IDS[i%COHORT_IDS.length];
      const record=createRivalRecord(tileId,cohortId,seed,{...options,raceByTerritory:raceAssignments.raceByTerritory});
      records.push(record);cohortIds[cohortId].push(record.id);territoryToDemonLordId[tileId]=record.id;
      processed++;
      if(typeof options.onProgress==="function"&&(processed===territoryIds.length||processed%batchSize===0))
        options.onProgress({processed,total:territoryIds.length,cohortId});
      if(processed%batchSize===0)await yieldToEventLoop();
    }
    const counts=Object.fromEntries(RACE_DISTRIBUTION.map(race=>[race.id,0]));
    for(const record of records)counts[record.race]++;
    return {databaseId,records,index:{
      schemaVersion:2,ready:true,status:"ready",databaseId,storageSetId:databaseId,
      activeDemonLordCount:processed,cohortCounts:Object.fromEntries(COHORT_IDS.map(id=>[id,cohortIds[id].length])),
      cohortIds,territoryToDemonLordId,raceCounts:counts,
      raceDistribution:RACE_DISTRIBUTION.map(race=>({id:race.id,weight:race.weight})),
      lastProcessedDay:Math.max(0,Math.floor(Number(options.day)||1)-1),lastProcessedCohort:null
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
  async function runLordStrategicCycle(lord,options={}){
    if(!lord||!lord.id)throw new Error("A persistent Demon Lord record is required.");
    const getAvailableActions=options.getAvailableActions||(()=>[]);
    const executeAction=options.executeAction||(()=>null);
    const maxActions=Math.max(1,Math.floor(Number(options.maxActions)||1000));
    let maximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1);
    const initialBudget=getSimulationAPBudget(lord.level,lord.territoryCount||lord.territoryIds?.length||1);
    let remainingAP=initialBudget,actionsTaken=0,guard=0;
    const history=[];
    while(remainingAP>0&&guard++<maxActions){
      const available=await getAvailableActions(lord,{day:options.day,remainingAP,maximumAP,actionsTaken});
      const legal=(Array.isArray(available)?available:[]).filter(action=>{
        const cost=Number(action?.apCost??action?.cost??0);
        return action?.id&&(!Number.isFinite(cost)||cost<=0||cost<=remainingAP);
      });
      if(!legal.length)break;
      const selected=chooseStrategicAction(legal,lord.playstyle?.id,lord.nationalLeadership||lord.personality,
        options.seed||1,String(lord.id)+"|"+String(options.day||1)+"|"+actionsTaken);
      if(!selected)break;
      const result=await executeAction(lord,selected,{day:options.day,remainingAP,maximumAP,actionsTaken});
      if(!result||result.success===false)break;
      const cost=Number(result.apCost??selected.apCost??selected.cost);
      if(!Number.isFinite(cost)||cost<=0)break;
      if(cost>remainingAP+1e-9)throw new Error("Rival Demon Lord action exceeded its remaining AP budget: "+selected.id+".");
      remainingAP=Math.max(0,remainingAP-cost);actionsTaken++;
      history.push({id:String(selected.id),apCost:cost,result:result.event||null});
      const nextMaximumAP=getMaximumAP(lord.level,lord.territoryCount||lord.territoryIds?.length||1);
      if(nextMaximumAP!==maximumAP){
        const oldCycleBudget=maximumAP*SIMULATED_TURNS_PER_COHORT_CYCLE;
        const remainingFraction=oldCycleBudget>0?remainingAP/oldCycleBudget:0;
        remainingAP=adjustRemainingSimulationAP(remainingAP,maximumAP,nextMaximumAP,remainingFraction);
        maximumAP=nextMaximumAP;
      }
    }
    if(guard>=maxActions&&remainingAP>0)history.push({id:"simulation_action_limit",apCost:0,result:"Action limit reached; remaining AP discarded."});
    lord.ap=lord.ap&&typeof lord.ap==="object"?lord.ap:{};
    lord.ap.maxPerTurn=maximumAP;
    lord.ap.simulationBudgetPerCycle=maximumAP*SIMULATED_TURNS_PER_COHORT_CYCLE;
    lord.ap.lastUnusedAP=remainingAP;
    lord.ap.remainingSimulationAP=0;
    lord.scheduler=lord.scheduler&&typeof lord.scheduler==="object"?lord.scheduler:{};
    lord.scheduler.lastSimulatedDay=Math.max(0,Math.floor(Number(options.day)||0));
    lord.scheduler.lastSimulationActionCount=actionsTaken;
    lord.scheduler.lastSimulationProgressFraction=initialBudget>0?Math.max(0,Math.min(1,1-remainingAP/initialBudget)):1;
    lord.scheduler.lastSimulationHistory=history.slice(-25);
    return {lordId:lord.id,actionsTaken,remainingAPDiscarded:remainingAP,maximumAP,history};
  }
  async function processDueCohorts(index,targetDay,io={},strategy={}){
    if(!index||!index.ready)throw new Error("The unified Demon Lord database index is not ready.");
    if(typeof io.loadRecords!=="function"||typeof io.saveRecords!=="function")
      throw new Error("Cohort processing requires loadRecords and saveRecords database adapters.");
    const endDay=Math.max(0,Math.floor(Number(targetDay)||0));
    let nextDay=Math.max(1,Math.floor(Number(index.lastProcessedDay)||0)+1);
    const cycles=[];
    const batchSize=Math.max(1,Math.floor(Number(strategy.batchSize)||25));
    while(nextDay<=endDay){
      const cohortId=getScheduledCohortForDay(nextDay),ids=index.cohortIds?.[cohortId]||[];
      const lordResults=[];let recordsProcessed=0,activeProcessed=0;
      for(let start=0;start<ids.length;start+=batchSize){
        const records=await io.loadRecords(ids.slice(start,start+batchSize));
        recordsProcessed+=records.length;
        let processedInBatch=0;
        for(const lord of records){
          processedInBatch++;
          if(lord&&lord.status!=="dead"&&lord.status!=="absorbed"&&Math.max(0,Math.floor(Number(lord.scheduler?.lastSimulatedDay)||0))<nextDay){
            const outcome=await runLordStrategicCycle(lord,{...strategy,day:nextDay,seed:strategy.seed});
            lordResults.push({lordId:outcome.lordId,actionsTaken:outcome.actionsTaken,remainingAPDiscarded:outcome.remainingAPDiscarded,maximumAP:outcome.maximumAP});
            activeProcessed++;
          }
          if(processedInBatch%5===0){
            if(typeof strategy.onBatchProgress==="function")
              strategy.onBatchProgress({day:nextDay,cohortId,processed:Math.min(start+processedInBatch,ids.length),total:ids.length});
            await yieldToEventLoop();
          }
        }
        if(records.length)await io.saveRecords(records);
        if(typeof strategy.onBatchSaved==="function")strategy.onBatchSaved(records);
        if(typeof strategy.onBatchProgress==="function")strategy.onBatchProgress({day:nextDay,cohortId,processed:Math.min(start+batchSize,ids.length),total:ids.length});
      }
      index.lastProcessedDay=nextDay;index.lastProcessedCohort=cohortId;
      cycles.push({day:nextDay,cohortId,recordCount:recordsProcessed,activeProcessed,results:lordResults});
      nextDay++;
    }
    return {processed:cycles.length>0,targetDay:endDay,cycles,lastProcessedDay:index.lastProcessedDay};
  }
  return Object.freeze({
    VERSION:2,RACE_DISTRIBUTION,RACE_WEIGHT_TOTAL,PERSONALITY_TRAITS,STAT_NAMES,COHORT_IDS,
    SIMULATED_TURNS_PER_COHORT_CYCLE,PLAYSTYLES,stableHash,randomUnit,calculateRaceQuotas,
    assignGuaranteedRaces,choosePlaystyle,getMaximumAP,getSimulationAPBudget,
    adjustRemainingSimulationAP,getPlaystyleActionShare,chooseStrategicAction,getScheduledCohortForDay,
    createRivalRecord,generateCohorts,recordKey,legacyCohortKey,runLordStrategicCycle,processDueCohorts
  });
});
