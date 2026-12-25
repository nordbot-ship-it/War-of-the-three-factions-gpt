const test=require("node:test");
const assert=require("node:assert/strict");
const Simulation=require("../demon-lord-simulation.js");
const CREATURE_DEFINITIONS=Object.fromEntries(Simulation.RACE_DISTRIBUTION.map(race=>[
  "demon_lord_"+race.id,{
    id:"demon_lord_"+race.id,isDemonLordRaceTemplate:true,race:race.id,species:race.id,
    rank:"E",baseXP:3000,hp:100,damage:8,speed:10,range:1,size:1,maxStack:1,
    elementalAffinity:race.elementalAffinity,baseResources:{hp:100,stamina:100,mana:100},
    baseStatRanks:{Body:"E",Magic:"E",Knowledge:"E",Creation:"E",Alchemy:"E"},
    humanStatEquivalencies:{Body:["Body","Power"],Magic:["Magic","Mana"],Knowledge:["Knowledge"]},
    demonLordStatBonuses:{}
  }
]));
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
    assert.equal(record.creatureDefinitionId,"demon_lord_"+record.race);
    assert.equal(record.creatureBaseData.baseXP,3000);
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
test("cohort scheduler loads and saves only the cohort due on each scheduled day",async()=>{
  const loaded=[],saved=[];
  const lord={id:"lord-b",status:"active",level:1,territoryIds:["B"],territoryCount:1,ap:{},
    playstyle:{id:"general"},nationalLeadership:{traits:{ambition:50,pragmatism:50}},scheduler:{}};
  const index={ready:true,lastProcessedDay:1,cohortIds:{A:["lord-a"],B:["lord-b"],C:["lord-c"]}};
  const batchSaved=[];
  const result=await Simulation.processDueCohorts(index,2,{
    loadRecords:async ids=>{loaded.push([...ids]);return [lord]},
    saveRecords:async records=>saved.push(records.map(item=>item.id))
  },{getAvailableActions:()=>[],onBatchSaved:records=>batchSaved.push(records.map(item=>item.id))});
  assert.deepEqual(loaded,[["lord-b"]]);
  assert.deepEqual(saved,[["lord-b"]]);
  assert.deepEqual(batchSaved,[["lord-b"]]);
  assert.equal(result.cycles[0].cohortId,"B");
  assert.equal(index.lastProcessedDay,2);
  assert.equal(lord.scheduler.lastSimulatedDay,2);
});
