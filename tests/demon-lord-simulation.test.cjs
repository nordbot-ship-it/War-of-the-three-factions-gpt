const test=require("node:test");
const assert=require("node:assert/strict");
const Simulation=require("../demon-lord-simulation.js");
const CREATURE_DEFINITIONS={
  demon_lord:{
    id:"demon_lord",isDemonLord:true,isBaseCharacterTemplate:true,race:"demon_lord",species:"demon_lord",
    rank:"E",baseXP:3000,hp:100,damage:8,speed:10,range:1,size:1,maxStack:1,
    elementalAffinity:"dark",attackElement:"dark",baseResources:{hp:100,stamina:100,mana:100},
    baseStatRanks:{Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"},
    humanStatEquivalencies:{Body:["Body","Power"],Magic:["Magic","Mana"],Knowledge:["Knowledge"]},
    demonLordStatBonuses:{}
  },
  ...Object.fromEntries(Simulation.RACE_DISTRIBUTION.map(race=>[
    "demon_lord_"+race.id,{
      id:"demon_lord_"+race.id,isDemonLordRaceTemplate:true,race:race.id,species:race.id,
      rank:"E",baseXP:3000,hp:100,damage:8,speed:10,range:1,size:1,maxStack:1,
      elementalAffinity:race.elementalAffinity,baseResources:{hp:100,stamina:100,mana:100},
      baseStatRanks:{Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"},
      humanStatEquivalencies:{Body:["Body","Power"],Magic:["Magic","Mana"],Knowledge:["Knowledge"]},
      demonLordStatBonuses:{}
    }
  ]))
};
const TEST_CHARACTER_NAME_DATA={
  "Roman / Latin":{
    maleFirstNames:["Marcus","Gaius"],femaleFirstNames:["Julia","Aurelia"],
    lastNames:["Aurelius","Julius"]
  },
  Italian:{
    maleFirstNames:["Marco","Lorenzo"],femaleFirstNames:["Giulia","Lucia"],
    lastNames:["Rossi","Bianchi"]
  }
};
function namingOptions(territoryIds,originOverrides={}){
  return {
    characterNameData:TEST_CHARACTER_NAME_DATA,
    originByTerritory:Object.fromEntries(territoryIds.map(id=>[String(id),originOverrides[String(id)]||"Roman / Latin"]))
  };
}
test("guaranteed race quotas total exactly 100 percent and produce exact counts for 4,999 rivals",()=>{
  assert.equal(Simulation.RACE_WEIGHT_TOTAL,100);
  assert.equal(Simulation.RACE_DISTRIBUTION.length,11);
  assert.deepEqual(Simulation.calculateRaceQuotas(4999),{
    human:250,oni:750,demonic:749,elf:700,dwarf:700,slime:450,beast:500,fairy:500,vampiric:300,dragon:50,fallen_angel:50
  });
});
test("race assignment guarantees quotas and is reproducible for a world seed",()=>{
  const ids=Array.from({length:4999},(_,index)=>"FR-"+String(index+1).padStart(5,"0"));
  const a=Simulation.assignGuaranteedRaces(ids,12345),b=Simulation.assignGuaranteedRaces(ids,12345);
  assert.deepEqual(a,b);
  assert.equal(Object.keys(a.raceByTerritory).length,4999);
  assert.deepEqual(a.counts,Simulation.calculateRaceQuotas(4999));
  for(const [race,count] of Object.entries(a.counts))
    assert.equal(Object.values(a.raceByTerritory).filter(value=>value===race).length,count);
});
test("all ten playstyles exist, including Intel Broker's intelligence and opportunistic expansion focus",()=>{
  const styles=Object.fromEntries(Simulation.PLAYSTYLES.map(style=>[style.id,style]));
  assert.equal(Simulation.PLAYSTYLES.length,10);
  assert.ok(styles.intel_broker.preferredActions.includes("intel_operation"));
  assert.ok(styles.intel_broker.preferredActions.includes("intel_trade"));
  assert.ok(styles.intel_broker.preferredActions.includes("opportunistic_expansion"));
  assert.ok(styles.trickster.preferredActions.includes("trap_construction"));
  assert.ok(styles.mastermind.preferredActions.includes("deep_dungeon_elites"));
  assert.ok(styles.fighter.preferredActions.includes("personal_combat"));
  assert.equal(styles.general.preferredActions.includes("tactical_reinforcement"), false);
});
test("Demon Lord AP maximum excludes the starting territory and nine-turn budget is aggregated",()=>{
  assert.equal(Simulation.getMaximumAP(3,1),300);
  assert.equal(Simulation.getMaximumAP(5,3),700);
  assert.equal(Simulation.getSimulationAPBudget(3,1),2700);
  assert.equal(Simulation.getSimulationAPBudget(5,3),6300);
  assert.equal(Simulation.getScheduledCohortForDay(1),"A");
  assert.equal(Simulation.getScheduledCohortForDay(2),"B");
  assert.equal(Simulation.getScheduledCohortForDay(3),"C");
  assert.equal(Simulation.getScheduledCohortForDay(4),"A");
  assert.deepEqual(Array.from({length:9},(_,i)=>Simulation.getScheduledCohortForTurn(i+1)),
    ["A1","A2","A3","B1","B2","B3","C1","C2","C3"]);
  assert.equal(Simulation.getScheduledCohortForTurn(10),"A1");
});
test("a construction skip consumes one nine-global-turn cohort opportunity without spending or banking strategic AP",async()=>{
  const lord={id:"dl-construction-skip",level:1,territoryCount:1,territoryIds:["A"],territoryGroups:[{id:"main",territoryIds:["A"]}],
    ap:{},scheduler:{},dungeon:{constructionSkipsPending:1,constructionSkipsConsumed:0,constructionAPCredit:0},
    playstyle:{id:"fighter"},nationalLeadership:{traits:{ambition:50,pragmatism:50}}};
  let availableCalls=0,executeCalls=0;
  const result=await Simulation.runLordStrategicCycle(lord,{
    day:1,globalTurn:1,subCohortId:"A1",
    getAvailableActions:()=>{availableCalls++;return [{id:"ordinary",apCost:1}];},
    executeAction:()=>{executeCalls++;return {success:true,apCost:1};}
  });
  assert.equal(result.constructionSkip,true);
  assert.equal(result.constructionAPAdded,900);
  assert.equal(result.actionsTaken,0);
  assert.equal(lord.dungeon.constructionSkipsPending,0);
  assert.equal(lord.dungeon.constructionSkipsConsumed,1);
  assert.equal(lord.dungeon.constructionAPCredit,900);
  assert.equal(lord.scheduler.lastSimulatedGlobalTurn,1);
  assert.equal(lord.scheduler.lastSimulatedDay,1);
  assert.equal(lord.ap.lastUnusedAP,0);
  assert.equal(lord.ap.remainingSimulationAP,0);
  assert.equal(availableCalls,0);
  assert.equal(executeCalls,0);
});

test("hybrid gestation reserves AP from a rival's nine-turn strategic cycle",async()=>{
 const lord={id:"dl-breeding-ap",level:1,territoryCount:1,territoryIds:["FR-1"],
  territoryGroups:[{id:"main",territoryIds:["FR-1"],vassalIds:[]}],
  ap:{},scheduler:{},dungeon:{constructionSkipsPending:0,constructionSkipsConsumed:0,constructionAPCredit:0},
  playstyle:{id:"fighter"},nationalLeadership:{traits:{ambition:50,pragmatism:50}}};
 let providerRemainingAP=null,breedingCalls=0;
 const result=await Simulation.runLordStrategicCycle(lord,{
  day:1,globalTurn:1,subCohortId:"A1",
  processBreedingCycle:async(record,cycle)=>{
   breedingCalls++;assert.equal(cycle.cycleEndTurn-cycle.cycleStartTurn+1,9);
   assert.equal(cycle.maximumAP,100);
   return {apReserved:100};
  },
  getAvailableActions:(record,context)=>{
   providerRemainingAP=context.remainingAP;
   return [{id:"consume-rest",apCost:800}];
  },
  executeAction:(record,action)=>({success:true,apCost:action.apCost,event:"spent remaining AP"})
 });
 assert.equal(breedingCalls,1);
 assert.equal(providerRemainingAP,800);
 assert.equal(result.actionsTaken,1);
 assert.ok(result.history.some(item=>item.id==="hybrid_breeding_ap_reservation"&&item.apCost===100));
 assert.equal(result.remainingAPDiscarded,0);
});

test("hybrid gestation also reserves AP during rival construction-skip cycles",async()=>{
 const lord={id:"dl-breeding-construction-skip",level:1,territoryCount:1,territoryIds:["FR-2"],
  territoryGroups:[{id:"main",territoryIds:["FR-2"],vassalIds:[]}],
  ap:{},scheduler:{},dungeon:{constructionSkipsPending:1,constructionSkipsConsumed:0,constructionAPCredit:0},
  playstyle:{id:"zerger"},nationalLeadership:{traits:{ambition:50,pragmatism:50}}};
 let calls=0;
 const result=await Simulation.runLordStrategicCycle(lord,{
  day:1,globalTurn:1,subCohortId:"A1",
  processBreedingCycle:async()=>{calls++;return {apReserved:100};}
 });
 assert.equal(calls,1);
 assert.equal(result.constructionSkip,true);
 assert.equal(result.breedingAPReserved,100);
 assert.equal(result.constructionAPAdded,800);
 assert.equal(lord.dungeon.constructionAPCredit,800);
 assert.ok(lord.scheduler.lastSimulationHistory.some(item=>item.id==="hybrid_breeding_ap_reservation"));
});

test("territory-group AP efficiency halves the full nominal pool for each separated group",()=>{
  assert.equal(Simulation.territoryGroupAPMultiplier(1),1);
  assert.equal(Simulation.territoryGroupAPMultiplier(2),0.5);
  assert.equal(Simulation.territoryGroupAPMultiplier(3),0.25);
  assert.equal(Simulation.getMaximumAP(1,10,3),250);
  assert.equal(Simulation.getSimulationAPBudget(1,10,3),2250);
});
test("level and territory changes adjust the remaining equivalent nine-turn budget",()=>{
  assert.equal(Simulation.adjustRemainingSimulationAP(2100,300,400,.5),2550);
  assert.equal(Simulation.adjustRemainingSimulationAP(2100,400,300,.5),1650);
});
test("playstyle receives 60–70 percent preference share with 65 percent neutral default",()=>{
  assert.equal(Simulation.getPlaystyleActionShare({ambition:50,pragmatism:50}),.65);
  assert.equal(Simulation.getPlaystyleActionShare({ambition:100,pragmatism:100}),.70);
  assert.equal(Simulation.getPlaystyleActionShare({ambition:0,pragmatism:0}),.60);
});
test("cohort generation stores 4,999 records in one unified database index with balanced scheduling assignments",async()=>{
  const ids=Array.from({length:4999},(_,index)=>"FR-"+String(index+1).padStart(5,"0"));
  const result=await Simulation.generateCohorts({
    territoryIds:ids,seed:12345,databaseId:"test-db",batchSize:500,creatureDefinitions:CREATURE_DEFINITIONS,
    ...namingOptions(ids),
    createLeadershipProfile:()=>({
      traits:Object.fromEntries(Simulation.PERSONALITY_TRAITS.map(key=>[key,50])),
      primaryGoal:"strengthen_chaos",secondaryGoals:["secure_resources"],assignedDay:1,goalVersion:1
    })
  });
  assert.deepEqual(result.index.cohortCounts,{A:1667,B:1666,C:1666});
  assert.equal(Object.keys(result.index.subCohortIds).length,9);
  assert.equal(Object.values(result.index.subCohortIds).reduce((sum,ids)=>sum+ids.length,0),4999);
  for(const ids of Object.values(result.index.subCohortIds))assert.ok(ids.length>=555&&ids.length<=556);
  assert.equal(result.index.databaseId,"test-db");
  assert.equal(result.index.activeDemonLordCount,4999);
  assert.equal(result.records.length,4999);
  assert.equal(Object.keys(result.index.territoryToDemonLordId).length,4999);
  assert.deepEqual(result.index.raceCounts,Simulation.calculateRaceQuotas(4999));
  for(const record of result.records){
    assert.ok(record.identity.race);
    assert.ok(record.identity.elementalAffinity);
    assert.ok(record.name&&record.name.trim(),"every rival must receive a non-empty personal name");
    assert.ok(["Male","Female"].includes(record.gender));
    assert.equal(record.sex,record.gender);
    assert.equal(record.nameOrigin,"Roman / Latin");
    assert.ok((record.gender==="Male"?TEST_CHARACTER_NAME_DATA["Roman / Latin"].maleFirstNames:TEST_CHARACTER_NAME_DATA["Roman / Latin"].femaleFirstNames).includes(record.firstName));
    assert.ok(TEST_CHARACTER_NAME_DATA["Roman / Latin"].lastNames.includes(record.lastName));
    assert.equal(record.name,record.firstName+" "+record.lastName);
    assert.equal(record.identity.gender,record.gender);
    assert.equal(record.identity.nameOrigin,record.nameOrigin);
    assert.equal(record.nationalLeadership.traits.aggression,50);
    assert.ok(Simulation.PLAYSTYLES.some(style=>style.id===record.playstyle.id));
    assert.deepEqual(record.relationships,[]);
    assert.deepEqual(record.intelligence.knownTargets,[]);
    assert.equal(record.assignedRace,record.race);
    assert.equal(record.activeRace,"demon_lord");
    assert.equal(record.raceChosen,false);
    assert.equal(record.assignedRacePending,true);
    assert.equal(record.creatureDefinitionId,"demon_lord");
    assert.equal(record.assignedRaceDefinitionId,"demon_lord_"+record.race);
    assert.equal(record.elementalAffinity,"dark");
    assert.equal(record.creatureBaseData.baseXP,3000);
    assert.ok(["A1","A2","A3","B1","B2","B3","C1","C2","C3"].includes(record.subCohortId));
  }
});
test("strategic action selection prefers playstyle actions without excluding valid alternatives",()=>{
  const actions=[{id:"personal_combat"},{id:"trap_construction"},{id:"trade"},{id:"recruit"}];
  const chosen=Simulation.chooseStrategicAction(actions,"fighter",{ambition:50,pragmatism:50},5,"same");
  assert.ok(actions.some(action=>action.id===chosen?.id));
  assert.equal(Simulation.chooseStrategicAction([{id:"trade"}],"fighter",{ambition:50,pragmatism:50},5,"other").id,"trade");
});

test("rivals without raid targets prioritize dungeon intelligence regardless of playstyle", () => {
  const actions = [
    { id: "personal_combat", weight: 100, preferredFor: ["fighter", "zerger", "trickster"] },
    { id: "room_expansion", weight: 100, preferredFor: ["general", "mastermind"] },
    { id: "dungeon_scout", type: "intel_operation", weight: 1, strategicObjective: "discover_raid_targets" },
    { id: "country_survey", type: "intel_operation", weight: 1, strategicObjective: "gather_intelligence" }
  ];
  for (const style of Simulation.PLAYSTYLES) {
    const chosen = Simulation.chooseStrategicAction(actions, style.id,
      { ambition: 50, pragmatism: 50 }, 42, "no-targets|" + style.id);
    assert.equal(chosen.id, "dungeon_scout",
      style.id + " must gather a dungeon target before returning to ordinary objectives");
  }
  const fallback = Simulation.chooseStrategicAction([
    { id: "room_expansion", weight: 100 },
    { id: "country_survey", strategicObjective: "gather_intelligence", weight: 1 }
  ], "fighter", {}, 42, "fallback-intel");
  assert.equal(fallback.id, "country_survey",
    "when no dungeon candidate is available, other legal intelligence remains ahead of ordinary actions");
});

test("one aggregated strategic cycle spends AP and adjusts remaining AP when territory increases",async()=>{
  const lord={id:"rival-test",level:1,territoryIds:["FR-1"],territoryCount:1,ap:{maxPerTurn:100,simulationBudgetPerCycle:900},
    playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},scheduler:{}};
  let providerCalls=0,executorCalls=0;
  const result=await Simulation.runLordStrategicCycle(lord,{
    day:1,seed:7,
    getAvailableActions:()=>{providerCalls++;return [{id:"expand",apCost:100},{id:"recruit",apCost:200}]},
    executeAction:(record,action)=>{executorCalls++;record.territoryIds.push("FR-2");record.territoryCount=2;return {success:true,apCost:action.apCost,event:"territory gained"};},
    maxActions:1
  });
  assert.equal(result.actionsTaken,1);
  assert.equal(providerCalls,1);
  assert.equal(executorCalls,1);
  assert.equal(result.maximumAP,200);
  assert.equal(lord.ap.simulationBudgetPerCycle,1800);
  assert.ok(lord.ap.lastUnusedAP>0);
  assert.equal(lord.scheduler.lastSimulatedDay,1);
});
test("global-turn scheduler loads and saves only the due sub-cohort",async()=>{
  const loaded=[],saved=[],batchSaved=[];
  const lord={id:"lord-a2",status:"active",level:1,territoryIds:["A2"],territoryCount:1,ap:{},cohortId:"A",subCohortId:"A2",playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},scheduler:{}};
  const index={ready:true,lastProcessedGlobalTurn:1,subCohortIds:{A1:["lord-a1"],A2:["lord-a2"],A3:["lord-a3"],B1:["lord-b1"],B2:["lord-b2"],B3:["lord-b3"],C1:["lord-c1"],C2:["lord-c2"],C3:["lord-c3"]}};
  const result=await Simulation.processDueCohorts(index,2,{loadRecords:async ids=>{loaded.push([...ids]);return [lord]},saveRecords:async records=>saved.push(records.map(item=>item.id))},{getAvailableActions:()=>[],onBatchSaved:records=>batchSaved.push(records.map(item=>item.id))});
  assert.deepEqual(loaded,[["lord-a2"]]);assert.deepEqual(saved,[["lord-a2"]]);assert.deepEqual(batchSaved,[["lord-a2"]]);
  assert.equal(result.cycles[0].globalTurn,2);assert.equal(result.cycles[0].day,1);assert.equal(result.cycles[0].cohortId,"A");assert.equal(result.cycles[0].subCohortId,"A2");
  assert.equal(index.lastProcessedGlobalTurn,2);assert.equal(index.lastProcessedDay,1);assert.equal(lord.scheduler.lastSimulatedGlobalTurn,2);assert.equal(lord.scheduler.lastSimulatedSubCohort,"A2");
});
test("legacy day-based indexes continue from the next main cohort",async()=>{
  const loaded=[];const lord={id:"lord-b",status:"active",level:1,territoryIds:["B"],territoryCount:1,ap:{},cohortId:"B",playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},scheduler:{}};
  const index={ready:true,lastProcessedDay:1,cohortIds:{A:["lord-a"],B:["lord-b"],C:["lord-c"]}};
  const result=await Simulation.processDueCohorts(index,4,{loadRecords:async ids=>{loaded.push([...ids]);return [lord]},saveRecords:async()=>{}},{getAvailableActions:()=>[]});
  assert.deepEqual(loaded,[["lord-b"]]);assert.equal(result.cycles[0].globalTurn,4);assert.equal(result.cycles[0].cohortId,"B");assert.equal(result.cycles[0].subCohortId,"B1");assert.equal(lord.scheduler.lastSimulatedGlobalTurn,4);
});


test("foreign Demon Lord Veterancy refresh runs after each due cohort cycle and before saving",async()=>{
  const order=[];
  const lord={id:"lord-veterancy",status:"active",level:1,territoryIds:["A2"],territoryCount:1,ap:{},
    cohortId:"A",subCohortId:"A2",playstyle:{id:"general"},
    nationalLeadership:{traits:{ambition:50,pragmatism:50}},scheduler:{}};
  const index={ready:true,lastProcessedGlobalTurn:1,subCohortIds:{
    A1:["lord-a1"],A2:["lord-veterancy"],A3:["lord-a3"],B1:[],B2:[],B3:[],C1:[],C2:[],C3:[]
  }};
  const result=await Simulation.processDueCohorts(index,2,{
    loadRecords:async ids=>[lord],
    saveRecords:async records=>{
      order.push("save");
      assert.equal(records[0].lastVeterancyRefreshTurn,2,"refreshed state must be set before persistent save");
    }
  },{
    getAvailableActions:()=>[],
    onLordTurnEnd:async(record,context)=>{
      order.push("refresh");
      assert.equal(context.globalTurn,2);
      assert.equal(context.subCohortId,"A2");
      record.lastVeterancyRefreshTurn=context.globalTurn;
    }
  });
  assert.deepEqual(order,["refresh","save"]);
  assert.equal(result.cycles[0].activeProcessed,1);
  assert.equal(lord.scheduler.lastSimulatedGlobalTurn,2);
});


test("strategic action callbacks receive the cohort's global-turn window", async () => {
  const lord = {
    id: "intel-cycle-context", level: 1, territoryIds: ["T-1"], territoryCount: 1,
    playstyle: { id: "intel_broker" },
    nationalLeadership: { traits: { ambition: 50, pragmatism: 50 } },
    scheduler: {}
  };
  let seen = null;
  await Simulation.runLordStrategicCycle(lord, {
    globalTurn: 10,
    day: 4,
    getAvailableActions: (_record, context) => { seen = context; return []; }
  });
  assert.equal(seen.globalTurn, 10);
  assert.equal(seen.cycleEndTurn, 18);
});


test("rival Demon Lord divine-war AP lock suppresses only the overlapping world turns", async()=>{
  const run=async(globalTurn,lockStart,lockEnd)=>{
    const lord={id:"dl-war-budget",level:1,territoryCount:1,territoryIds:["A"],
      divineWarAPLockStartTurn:lockStart,divineWarAPLockUntilTurn:lockEnd,ap:{},scheduler:{}};
    let observedBudget=null;
    const result=await Simulation.runLordStrategicCycle(lord,{
      globalTurn,day:Math.ceil(globalTurn/3),subCohortId:"A1",
      getAvailableActions:async(_lord,context)=>{observedBudget=context.remainingAP;return [];},
      executeAction:async()=>({success:false})
    });
    return {result,observedBudget,lord};
  };
  const first=await run(1,2,90);
  assert.equal(first.observedBudget,100,"only the declaration grace turn regenerates AP in the first cycle");
  const locked=await run(2,2,90);
  assert.equal(locked.observedBudget,null,"the next cycle is completely inside the AP lock");
  assert.equal(locked.result.remainingAPDiscarded,0);
  const after=await run(91,2,90);
  assert.equal(after.observedBudget,900,"AP regeneration resumes after the 90-turn divine war");
});


test("territory overseer dungeon decisions spend only from the parent's group-adjusted AP pool",async()=>{
  const lord={
    id:"dl-shared-ap",level:5,territoryIds:["A","B"],territoryCount:2,worldSeed:71,
    playstyle:{id:"trickster"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},
    territoryGroups:[
      {id:"main",territoryIds:["A"],vassalIds:["v-main"]},
      {id:"east",territoryIds:["B"],vassalIds:["v-east"],overseerVassalId:"v-east"}
    ],
    vassals:[
      {id:"v-main",status:"loyal",hp:100,stationTerritoryId:"A",territoryGroupId:"main"},
      {id:"v-east",status:"loyal",hp:100,stationTerritoryId:"B",territoryGroupId:"east",
        nationalLeadership:{traits:{independence:80,pragmatism:70}}}
    ],
    armies:{stacks:[{id:"east-stack",territoryId:"B",territoryGroupId:"east",count:4,hp:40}]},
    scheduler:{}
  };
  let groupOffers=0,parentOffers=0,groupSpent=0,parentSpent=0,groupBudgetSeen=null,parentBudgetSeen=null;
  const result=await Simulation.runLordStrategicCycle(lord,{
    day:5,globalTurn:13,seed:71,maxActions:5,maxGroupActionsPerGroup:2,
    getAvailableGroupActions:async(_lord,group,context)=>{
      assert.equal(group.id,"east");
      if(groupBudgetSeen===null)groupBudgetSeen=context.remainingAP;
      return groupOffers++===0?[{id:"group-place-room",type:"place_room",apCost:50,weight:1}]:[];
    },
    executeGroupAction:async(_lord,group,overseer,action,context)=>{
      assert.equal(overseer.id,"v-east");
      assert.equal(action.type,"place_room");
      groupSpent=action.apCost;
      return {success:true,apCost:50,event:"managed satellite layout"};
    },
    getAvailableActions:async(_lord,context)=>{
      if(parentBudgetSeen===null)parentBudgetSeen=context.remainingAP;
      return parentOffers++===0?[{id:"parent-build-room",type:"place_room",apCost:75}]:[];
    },
    executeAction:async(_lord,action,context)=>{
      parentSpent=action.apCost;
      return {success:true,apCost:75,event:"parent dungeon action"};
    }
  });
  const nominal=Simulation.getMaximumAP(5,2,2);
  assert.equal(nominal,300,"the separate group halves the Lord's existing nominal AP pool");
  assert.equal(groupBudgetSeen,nominal*9);
  assert.equal(parentBudgetSeen,nominal*9-50,"the parent receives only the AP remaining after the overseer's action");
  assert.equal(groupSpent,50);
  assert.equal(parentSpent,75);
  assert.equal(result.maximumAP,300);
  assert.equal(result.groupActionsTaken,1);
  assert.equal(result.parentActionsTaken,1);
  assert.equal(result.actionsTaken,2);
  assert.equal(result.remainingAPDiscarded,nominal*9-125);
  assert.equal(lord.ap.maxPerTurn,300);
  assert.equal(lord.ap.simulationBudgetPerCycle,2700);
  assert.equal(result.troopCommand.commandedGroups,1);
  assert.equal(lord.armies.stacks[0].assignedGroupCommanderId,"v-east");
});

test("territory-group retention review waits thirty days, survives save reload, then consolidates low-value groups",async()=>{
  const lord={
    id:"dl-group-review",level:5,territoryIds:["A","B"],territoryCount:2,
    territoryGroups:[
      {id:"main",territoryIds:["A"],vassalIds:["v-main"],dungeonLayouts:{}},
      {id:"east",territoryIds:["B"],vassalIds:["v-east"],overseerVassalId:"v-east",dungeonLayouts:{}}
    ],
    vassals:[
      {id:"v-main",status:"loyal",hp:100,stationTerritoryId:"A",territoryGroupId:"main"},
      {id:"v-east",status:"loyal",hp:100,stationTerritoryId:"B",territoryGroupId:"east"}
    ],
    armies:{stacks:[{id:"east-unit",territoryId:"B",territoryGroupId:"east",count:2,hp:20,xp:19}]},
    scheduler:{}
  };
  const first=await Simulation.runLordStrategicCycle(lord,{day:5,globalTurn:13,getAvailableActions:()=>[]});
  assert.equal(first.groupReview.reviewed,false);
  assert.equal(lord.scheduler.lastTerritoryGroupReviewDay,5);
  const reloaded=JSON.parse(JSON.stringify(lord));
  const beforeReview=await Simulation.runLordStrategicCycle(reloaded,{day:34,globalTurn:100,getAvailableActions:()=>[]});
  assert.equal(beforeReview.groupReview.reviewed,false,"29 days is too early for the review");
  assert.equal(reloaded.territoryGroups.length,2);
  const due=await Simulation.runLordStrategicCycle(reloaded,{day:35,globalTurn:103,getAvailableActions:()=>[]});
  assert.equal(due.groupReview.reviewed,true);
  assert.deepEqual(due.groupReview.consolidated.map(item=>item.groupId),["east"]);
  assert.equal(reloaded.territoryGroups.length,1);
  assert.deepEqual(reloaded.territoryGroups[0].territoryIds.sort(),["A","B"]);
  assert.equal(reloaded.armies.stacks[0].territoryGroupId,"main");
  assert.equal(reloaded.armies.stacks[0].xp,19);
  assert.equal(reloaded.territoryGroups[0].vassalIds.includes("v-east"),true);
  assert.equal(reloaded.ap.maxPerTurn,600,"absorbing one division restores the group's AP efficiency");
  assert.equal(reloaded.scheduler.lastTerritoryGroupReviewDay,35);
});


test("sub-cohort lifecycle callbacks report zero progress and each Lord record", async () => {
  const active = { id: "lifecycle-active", level: 1, territoryCount: 1, territoryIds: ["A"], scheduler: {} };
  const dead = { id: "lifecycle-dead", status: "dead", level: 1, territoryCount: 1, territoryIds: ["B"], scheduler: {} };
  const index = { ready: true, lastProcessedGlobalTurn: 0, subCohortIds: { A1: [active.id, dead.id] } };
  const events = [];
  await Simulation.processDueCohorts(index, 1, {
    loadRecords: async ids => ids.map(id => id === active.id ? active : dead),
    saveRecords: async () => { events.push({ type: "records-saved" }); }
  }, {
    batchSize: 2,
    getAvailableActions: () => [],
    onSubCohortStart: event => events.push({ type: "subcohort-start", ...event }),
    onBatchStart: event => events.push({ type: "batch-start", ...event }),
    onBatchLoaded: event => events.push({ type: "batch-loaded", ...event }),
    onLordStart: event => events.push({ type: "lord-start", ...event }),
    onLordComplete: event => events.push({ type: "lord-complete", ...event }),
    onBatchPersisted: event => events.push({ type: "batch-persisted", ...event }),
    onSubCohortComplete: event => events.push({ type: "subcohort-complete", ...event })
  });
  assert.equal(events[0].type, "subcohort-start");
  assert.equal(events[0].processed, 0);
  assert.equal(events[0].total, 2);
  assert.equal(events[1].type, "batch-start");
  assert.equal(events[1].batchStart, 1);
  assert.equal(events[1].batchEnd, 2);
  assert.equal(events[2].type, "batch-loaded");
  const starts = events.filter(event => event.type === "lord-start");
  const finishes = events.filter(event => event.type === "lord-complete");
  assert.deepEqual(starts.map(event => [event.lordId, event.position]), [
    ["lifecycle-active", 1], ["lifecycle-dead", 2]
  ]);
  assert.deepEqual(finishes.map(event => [event.lordId, event.processed, event.recordStatus]), [
    ["lifecycle-active", 1, "processed"], ["lifecycle-dead", 2, "skipped"]
  ]);
  assert.ok(events.some(event => event.type === "batch-persisted" && event.processed === 2));
  assert.ok(events.some(event => event.type === "subcohort-complete" && event.processed === 2));
});

test("long strategic cycles emit low-frequency activity heartbeats without changing action results", async () => {
  const lord = { id: "lifecycle-heartbeat", level: 1, territoryCount: 1, territoryIds: ["A"], scheduler: {} };
  const heartbeats = [];
  const result = await Simulation.runLordStrategicCycle(lord, {
    day: 1,
    globalTurn: 1,
    maxActions: 25,
    getAvailableActions: () => [{ id: "heartbeat-action", apCost: 1 }],
    executeAction: () => ({ success: true, apCost: 1 }),
    onLordActionProgress: event => heartbeats.push(event)
  });
  assert.equal(result.actionsTaken, 25);
  assert.equal(heartbeats.length, 1);
  assert.equal(heartbeats[0].lordId, lord.id);
  assert.equal(heartbeats[0].actionCount, 25);
  assert.equal(heartbeats[0].parentActionsTaken, 25);
});


test("an awaited rival Lord cycle emits timed activity heartbeats and clears them on completion", async () => {
  const lord = { id: "lifecycle-timed-heartbeat", level: 1, territoryCount: 1, territoryIds: ["A"], scheduler: {} };
  const index = { ready: true, lastProcessedGlobalTurn: 0, subCohortIds: { A1: [lord.id] } };
  const heartbeats = [];
  let firstAction = true;
  await Simulation.processDueCohorts(index, 1, {
    loadRecords: async () => [lord],
    saveRecords: async () => {}
  }, {
    batchSize: 1,
    lordHeartbeatIntervalMs: 1000,
    getAvailableActions: () => {
      if (!firstAction) return [];
      firstAction = false;
      return new Promise(resolve => setTimeout(() => resolve([]), 1150));
    },
    onLordHeartbeat: event => heartbeats.push(event)
  });
  assert.ok(heartbeats.length >= 1);
  assert.equal(heartbeats[0].lordId, lord.id);
  assert.equal(heartbeats[0].position, 1);
  assert.ok(heartbeats[0].elapsedMs >= 1000);
});

test("country-origin names and gender are deterministic and use only their home country's pool",async()=>{
  const territoryIds=["ROM-1","ITA-1","ROM-2","ITA-2"];
  const origins={"ROM-1":"Roman / Latin","ROM-2":"Roman / Latin","ITA-1":"Italian","ITA-2":"Italian"};
  const options={
    territoryIds,seed:998812,databaseId:"naming-determinism-a",batchSize:10,
    creatureDefinitions:CREATURE_DEFINITIONS,...namingOptions(territoryIds,origins)
  };
  const first=await Simulation.generateCohorts(options);
  const second=await Simulation.generateCohorts({...options,databaseId:"naming-determinism-b"});
  const byHome=records=>Object.fromEntries(records.map(record=>[record.homeTerritoryId,record]));
  const a=byHome(first.records),b=byHome(second.records);
  for(const territoryId of territoryIds){
    assert.equal(a[territoryId].id,"rival-demon-lord:"+territoryId);
    assert.equal(a[territoryId].nameOrigin,origins[territoryId]);
    assert.ok(["Male","Female"].includes(a[territoryId].gender));
    assert.equal(a[territoryId].name,b[territoryId].name);
    assert.equal(a[territoryId].gender,b[territoryId].gender);
    assert.equal(a[territoryId].firstName,b[territoryId].firstName);
    assert.equal(a[territoryId].lastName,b[territoryId].lastName);
    const pool=TEST_CHARACTER_NAME_DATA[origins[territoryId]];
    assert.ok((a[territoryId].gender==="Male"?pool.maleFirstNames:pool.femaleFirstNames).includes(a[territoryId].firstName));
    assert.ok(pool.lastNames.includes(a[territoryId].lastName));
    assert.equal(a[territoryId].name,a[territoryId].firstName+" "+a[territoryId].lastName);
  }
  assert.ok(a["ROM-1"].firstName!=="Marco"&&a["ROM-1"].firstName!=="Lorenzo");
  assert.ok(a["ITA-1"].firstName!=="Marcus"&&a["ITA-1"].firstName!=="Gaius");
});

test("rival generation fails clearly when a home territory has no country-origin mapping",async()=>{
  await assert.rejects(
    Simulation.generateCohorts({
      territoryIds:["NO-ORIGIN"],seed:12,databaseId:"missing-origin-db",
      creatureDefinitions:CREATURE_DEFINITIONS,
      characterNameData:TEST_CHARACTER_NAME_DATA,originByTerritory:{}
    }),
    /home territory has no country-origin mapping/
  );
});

test("the deterministic rival gender roll remains approximately balanced over a full rival cohort",async()=>{
  const territoryIds=Array.from({length:1000},(_,index)=>"GENDER-"+index);
  const generated=await Simulation.generateCohorts({
    territoryIds,seed:18273,databaseId:"gender-balance-db",batchSize:1000,
    creatureDefinitions:CREATURE_DEFINITIONS,...namingOptions(territoryIds)
  });
  const male=generated.records.filter(record=>record.gender==="Male").length;
  const female=generated.records.filter(record=>record.gender==="Female").length;
  assert.equal(male+female,territoryIds.length);
  assert.ok(male>=450&&male<=550,"male gender share should stay near 50 percent (got "+male+")");
  assert.ok(female>=450&&female<=550,"female gender share should stay near 50 percent (got "+female+")");
});
