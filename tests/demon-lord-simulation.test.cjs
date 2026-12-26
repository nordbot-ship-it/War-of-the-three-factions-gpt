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

test("terrain pools match the approved world-terrain to existing-artwork assignments",()=>{
  const expected={
    plains:["forest","castle","town","factory"],forest:["forest"],
    desert:["desert"],mountains:["mountain"],hills:["mountain"],
    volcano:["volcano"],arcane_rift:["arcane_rift"],tundra:["snow"],mesa:["mesa"],
    lakeland:["lakeland"],riverland:["riverland"],coastland:["coastline"]
  };
  assert.deepEqual(JSON.parse(JSON.stringify(Simulation.DUNGEON_TILESET_POOLS)),expected);
  assert.deepEqual(JSON.parse(JSON.stringify(Simulation.DUNGEON_TILESET_IDS)).sort(),
    ["arcane_rift","castle","cave","coastline","desert","estate","factory","forest","lakeland","mesa","mountain","riverland","snow","town","volcano"].sort());
  for(const [terrain,pool] of Object.entries(expected)){
    const chosen=Simulation.chooseDungeonTileset(terrain,7721,"lord-1","floor-1");
    assert.ok(pool.includes(chosen));
    assert.equal(chosen,Simulation.chooseDungeonTileset(terrain,7721,"lord-1","floor-1"));
  }
  assert.equal(Simulation.normalizeDungeonTerrain("arcane rift"),"arcane_rift");
  assert.equal(Simulation.normalizeDungeonTerrain("unknown"),"plains");
});
test("rival records persist their home-terrain dungeon tileset choice",()=>{
  const record=Simulation.createRivalRecord("FR-00001","A",7721,{
    raceByTerritory:{"FR-00001":"human"},terrainByTerritory:{"FR-00001":"desert"},creatureDefinitions:CREATURE_DEFINITIONS
  });
  assert.equal(record.dungeon.terrainType,"desert");
  assert.equal(record.dungeon.tileSetId,"desert");
  assert.equal(record.dungeon.generated,false);
  assert.equal(record.dungeon.activeInvasionId,null);
});
test("an invaded Demon Lord is skipped by its ordinary nine-turn cohort cycle",async()=>{
  const lord={id:"lord-a2",status:"active",level:1,territoryIds:["A2"],territoryCount:1,ap:{},cohortId:"A",subCohortId:"A2",
    playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},dungeon:{activeInvasionId:"raid-7"},
    scheduler:{lastSimulatedGlobalTurn:1}};
  const index={ready:true,lastProcessedGlobalTurn:1,subCohortIds:{A1:[],A2:["lord-a2"],A3:[],B1:[],B2:[],B3:[],C1:[],C2:[],C3:[]}};
  let actions=0;
  const result=await Simulation.processDueCohorts(index,2,{loadRecords:async()=>[lord],saveRecords:async()=>{}},{
    getAvailableActions:()=>{actions++;return [];}
  });
  assert.equal(actions,0);
  assert.equal(result.cycles[0].activeProcessed,0);
  assert.deepEqual(result.cycles[0].results,[{lordId:"lord-a2",skipped:true,reason:"active_invasion"}]);
  assert.equal(lord.scheduler.lastSimulatedGlobalTurn,1);
});
test("an invaded Lord gets one fresh AP budget per world turn and adjusts remaining AP when maximum AP changes",async()=>{
  const lord={id:"defender-1",status:"active",level:1,territoryIds:["A"],territoryCount:1,ap:{},playstyle:{id:"general"},
    nationalLeadership:{traits:{ambition:50,pragmatism:50}},dungeon:{activeInvasionId:"raid-1"}};
  const executions=[];
  const first=await Simulation.runLordDefenseTurn(lord,{
    invasionId:"raid-1",globalTurn:12,seed:7,
    getAvailableActions:(record,context)=>context.remainingAP>=50?[{id:"defend",apCost:50}]:[],
    executeAction:(record,action,context)=>{
      executions.push({turn:context.globalTurn,remaining:context.remainingAP});
      if(executions.length===1){record.territoryIds.push("B");record.territoryCount=2;}
      return {success:true,apCost:50};
    }
  });
  assert.equal(first.actionsTaken,3);
  assert.equal(first.initialAP,100);
  assert.equal(first.maximumAP,200);
  assert.equal(lord.ap.lastDefenseAPSpent,150);
  assert.equal(lord.ap.defenseAPSpentSinceCohort,150);
  assert.equal(executions.length,3);
  const duplicate=await Simulation.runLordDefenseTurn(lord,{
    invasionId:"raid-1",globalTurn:12,seed:7,
    getAvailableActions:()=>[{id:"defend",apCost:50}],executeAction:()=>({success:true,apCost:50})
  });
  assert.equal(duplicate.skipped,true);
  assert.equal(executions.length,3);
  const next=await Simulation.runLordDefenseTurn(lord,{
    invasionId:"raid-1",globalTurn:13,seed:7,
    getAvailableActions:(record,context)=>context.remainingAP>=100?[{id:"defend",apCost:100}]:[],
    executeAction:()=>({success:true,apCost:100})
  });
  assert.equal(next.initialAP,200);
  assert.equal(next.actionsTaken,2);
  assert.equal(lord.ap.defenseAPSpentSinceCohort,350);
});
test("the next normal cohort budget deducts AP already spent during invasion defense",async()=>{
  const lord={id:"cohort-debt-1",status:"active",level:1,territoryIds:["A"],territoryCount:1,ap:{defenseAPSpentSinceCohort:250},
    playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},dungeon:{}};
  let firstAvailableAP=null;
  const result=await Simulation.runLordStrategicCycle(lord,{
    day:10,globalTurn:28,seed:7,
    getAvailableActions:(record,context)=>{
      if(firstAvailableAP===null)firstAvailableAP=context.remainingAP;
      return context.remainingAP>=600?[{id:"single_action",apCost:600}]:[];
    },
    executeAction:()=>({success:true,apCost:600})
  });
  assert.equal(firstAvailableAP,650);
  assert.equal(result.initialAPBudget,650);
  assert.equal(result.defenseAPDebtApplied,250);
  assert.equal(lord.ap.defenseAPSpentSinceCohort,0);
  assert.equal(lord.ap.lastSimulationDefenseAPDebtApplied,250);
});
test("invasion lifecycle locks and unlocks only the selected Lord",()=>{
  const lord={id:"lord-9",dungeon:{}};
  assert.equal(Simulation.beginLordInvasion(lord,"raid-9",20).geometryLocked,true);
  assert.throws(()=>Simulation.beginLordInvasion(lord,"other-raid",21),/already defending/);
  assert.equal(Simulation.endLordInvasion(lord,"raid-9",24),true);
  assert.equal(lord.dungeon.activeInvasionId,null);
  assert.equal(lord.dungeon.geometryLocked,false);
});

test("dungeon intelligence remembers mapped tiles and discovered traps without exposing new unseen data",()=>{
  const dossier={id:"rival-1",floors:{"floor-1":{
    mappedTiles:["0,0","1,0"],discoveredTrapRoomIds:["trap-old"],width:10,height:10,lastObservedGlobalTurn:4
  }}};
  const updated=Simulation.mergeDungeonIntelFloor(dossier,"floor-1",{
    mappedTiles:["1,0","2,0"],discoveredTrapRoomIds:["trap-new"],width:10,height:10,globalTurn:8
  });
  assert.deepEqual(updated.floors["floor-1"].mappedTiles,["0,0","1,0","2,0"]);
  assert.deepEqual(updated.floors["floor-1"].discoveredTrapRoomIds,["trap-old","trap-new"]);
  assert.equal(updated.floors["floor-1"].lastObservedGlobalTurn,8);
  const later=Simulation.mergeDungeonIntelFloor(updated,"floor-1",{
    mappedTiles:["3,0"],discoveredTrapRoomIds:[],width:10,height:10,globalTurn:9
  });
  assert.deepEqual(later.floors["floor-1"].mappedTiles,["0,0","1,0","2,0","3,0"]);
  assert.deepEqual(later.floors["floor-1"].discoveredTrapRoomIds,["trap-old","trap-new"]);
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
