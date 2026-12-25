/* Persistent rival Demon Lord generation and strategic simulation primitives. */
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
    Object.freeze({id:"zerger",name:"Zerger",preferredActions:Object.freeze(["cheap_unit_summon","mass_summon","elite_backline_equipment","swarm_deployment"])}),
    Object.freeze({id:"crafter",name:"Crafter",preferredActions:Object.freeze(["equipment_crafting","elite_vassal_equipment","gear_quality_upgrade","equipment_trade"])}),
    Object.freeze({id:"ambusher",name:"Ambusher",preferredActions:Object.freeze(["stealth_deployment","ambush_setup","travel_party_hunt","hidden_garrison"])}),
    Object.freeze({id:"head_on",name:"Head-on",preferredActions:Object.freeze(["open_army_deployment","direct_attack","strong_frontline","visible_force_projection"])}),
    Object.freeze({id:"general",name:"General",preferredActions:Object.freeze(["balanced_recruitment","formation_planning","army_composition","tactical_reinforcement"])}),
    Object.freeze({id:"mage",name:"Mage",preferredActions:Object.freeze(["mage_recruitment","frontline_protection","spellcaster_equipment","magical_support"])}),
    Object.freeze({id:"mastermind",name:"Mastermind",preferredActions:Object.freeze(["loot_bait","weak_entry_defense","deep_dungeon_elites","dungeon_deception"])}),
    Object.freeze({id:"intel_broker",name:"Intel Broker",preferredActions:Object.freeze(["intel_operation","intel_trade","diplomatic_intel_deal","opportunistic_expansion","war_opportunity_analysis"])})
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
  function chooseWeightedRace(seed,key){
    const roll=randomUnit(seed,key)*RACE_WEIGHT_TOTAL;let cursor=0;
    for(const race of RACE_DISTRIBUTION){cursor+=race.weight;if(roll<cursor)return race;}
    return RACE_DISTRIBUTION[RACE_DISTRIBUTION.length-1];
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
    return Math.max(0,(Number(remainingAP)||0)+((Number(newMaximumAP)||0)-(Number(oldMaximumAP)||0))*SIMULATED_TURNS_PER_COHORT_CYCLE*fraction);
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
    const playstyle=PLAYSTYLE_BY_ID[String(playstyleId||"")],preferredIds=new Set(playstyle?.preferredActions||[]);
    const preferred=available.filter(action=>preferredIds.has(String(action.id))||(Array.isArray(action.preferredFor)&&action.preferredFor.includes(playstyleId)));
    const other=available.filter(action=>!preferred.includes(action));
    if(!preferred.length)return weightedPick(available,seed,String(key)+"|all");
    if(!other.length)return weightedPick(preferred,seed,String(key)+"|preferred");
    return weightedPick(randomUnit(seed,String(key)+"|pool")<getPlaystyleActionShare(personality)?preferred:other,seed,String(key)+"|action");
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
    const id="rival-demon-lord:"+String(tileId),race=chooseWeightedRace(seed,id),style=choosePlaystyle(seed,id);
    const leadership=typeof options.createLeadershipProfile==="function"?options.createLeadershipProfile(id,tileId):defaultLeadershipProfile(seed,id,options.day);
    const statRanks=Object.fromEntries(STAT_NAMES.map(name=>[name,"E"])),territoryIds=[String(tileId)];
    const maxAP=getMaximumAP(1,territoryIds.length);
    return {
      schemaVersion:1,id,name:"Demon Lord "+String(tileId),
      identity:{race:race.id,elementalAffinity:race.elementalAffinity,creatureDefinitionId:"demon_lord_"+race.id,raceSpawnWeight:race.weight},
      race:race.id,elementalAffinity:race.elementalAffinity,creatureDefinitionId:"demon_lord_"+race.id,raceChosen:true,
      level:1,xp:0,totalXP:0,rank:"E",stats:statRanks,
      statInvestments:Object.fromEntries(STAT_NAMES.map(name=>[name,0])),
      hp:100,maxHp:100,stamina:100,maxStamina:100,mana:100,maxMana:100,
      injuries:[],skills:[],equipment:{},nationalLeadership:leadership,
      playstyle:{id:style.id,name:style.name,preferredActions:[...style.preferredActions],preferredActionShare:.65,otherActionShare:.35},
      homeTerritoryId:String(tileId),territoryIds,territoryCount:1,
      dungeon:{templateId:"demon-lord-starter-dungeon-v1",generated:false,revision:0},
      armies:{stacks:[]},vassals:[],
      resources:{gold:0,silver:0,copper:0,food:0,weapons:[],armor:[]},
      ap:{maxPerTurn:maxAP,simulationBudgetPerCycle:getSimulationAPBudget(1,territoryIds.length)},
      threat:0,infamy:0,averageIntelLevel:0,intelligence:{knownTargets:[],reports:[]},
      relationships:[],territorialClaims:[],activeExpeditionId:null,cohortId,
      scheduler:{lastSimulatedGlobalTurn:0,nextSimulationGlobalTurn:null,pendingEvents:[]}
    };
  }
  function yieldToEventLoop(){return new Promise(resolve=>setTimeout(resolve,0));}
  async function generateCohorts(options={}){
    const territoryIds=[...new Set((options.territoryIds||[]).map(String).filter(Boolean))];
    const seed=Math.max(1,Math.floor(Number(options.seed)||1));
    const setId=String(options.setId||("runtime_"+seed+"_"+Date.now()));
    const batchSize=Math.max(1,Math.floor(Number(options.batchSize)||50));
    const sorted=[...territoryIds].sort((a,b)=>{
      const left=stableHash(seed+"|cohort-order|"+a),right=stableHash(seed+"|cohort-order|"+b);
      return left-right||a.localeCompare(b);
    });
    const cohortRecords={A:[],B:[],C:[]},cohortIds={A:[],B:[],C:[]},territoryToDemonLordId={};
    let processed=0;
    for(let i=0;i<sorted.length;i++){
      const tileId=sorted[i],cohortId=COHORT_IDS[i%COHORT_IDS.length],record=createRivalRecord(tileId,cohortId,seed,options);
      cohortRecords[cohortId].push(record);cohortIds[cohortId].push(record.id);territoryToDemonLordId[tileId]=record.id;processed++;
      if(typeof options.onProgress==="function"&&(processed===territoryIds.length||processed%batchSize===0))
        options.onProgress({processed,total:territoryIds.length,cohortId});
      if(processed%batchSize===0)await yieldToEventLoop();
    }
    const files={};
    for(const cohortId of COHORT_IDS)files[cohortId]={schemaVersion:1,setId,cohortId,recordCount:cohortRecords[cohortId].length,records:cohortRecords[cohortId]};
    return {setId,files,index:{
      schemaVersion:1,ready:true,status:"ready",storageSetId:setId,activeDemonLordCount:processed,
      cohortCounts:Object.fromEntries(COHORT_IDS.map(id=>[id,cohortRecords[id].length])),
      cohortIds,territoryToDemonLordId,lastProcessedCohort:null
    }};
  }
  function cohortRecordKey(setId,cohortId){
    if(!setId||!COHORT_IDS.includes(String(cohortId)))throw new Error("A valid Demon Lord cohort storage key is required.");
    return "demonlord_cohort:"+String(setId)+":"+String(cohortId);
  }
  return Object.freeze({
    VERSION:1,RACE_DISTRIBUTION,RACE_WEIGHT_TOTAL,PERSONALITY_TRAITS,STAT_NAMES,COHORT_IDS,
    SIMULATED_TURNS_PER_COHORT_CYCLE,PLAYSTYLES,stableHash,randomUnit,chooseWeightedRace,
    choosePlaystyle,getMaximumAP,getSimulationAPBudget,adjustRemainingSimulationAP,
    getPlaystyleActionShare,chooseStrategicAction,createRivalRecord,generateCohorts,cohortRecordKey
  });
});
