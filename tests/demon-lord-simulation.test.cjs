const test = require("node:test");
const assert = require("node:assert/strict");
const Simulation = require("../demon-lord-simulation.js");

test("rival race distribution preserves the approved eleven weights and totals 100 percent", () => {
  const weights = Object.fromEntries(Simulation.RACE_DISTRIBUTION.map(race => [race.id, race.weight]));
  assert.deepEqual(weights, {human:5,oni:15,demonic:15,elf:14,dwarf:14,slime:9,beast:10,fairy:10,vampiric:6,dragon:1,fallen_angel:1});
  assert.equal(Simulation.RACE_WEIGHT_TOTAL,100);
  assert.equal(Simulation.RACE_DISTRIBUTION.length,11);
});

test("weighted race and playstyle assignments are deterministic per Lord identity", () => {
  assert.deepEqual(Simulation.chooseWeightedRace(7351,"rival-demon-lord:FR-00002"),Simulation.chooseWeightedRace(7351,"rival-demon-lord:FR-00002"));
  assert.equal(Simulation.choosePlaystyle(7351,"same-lord").id,Simulation.choosePlaystyle(7351,"same-lord").id);
});

test("all ten playstyles exist, including Intel Broker with information and opportunistic expansion", () => {
  const styles=Object.fromEntries(Simulation.PLAYSTYLES.map(style=>[style.id,style]));
  assert.equal(Simulation.PLAYSTYLES.length,10);
  assert.ok(styles.intel_broker.preferredActions.includes("intel_operation"));
  assert.ok(styles.intel_broker.preferredActions.includes("intel_trade"));
  assert.ok(styles.intel_broker.preferredActions.includes("opportunistic_expansion"));
  assert.ok(styles.trickster.preferredActions.includes("trap_construction"));
  assert.ok(styles.mastermind.preferredActions.includes("deep_dungeon_elites"));
  assert.ok(styles.fighter.preferredActions.includes("personal_combat"));
});

test("Demon Lord AP maximum excludes the starting territory and simulation budget represents nine turns", () => {
  assert.equal(Simulation.getMaximumAP(3,1),300);
  assert.equal(Simulation.getMaximumAP(5,3),700);
  assert.equal(Simulation.getSimulationAPBudget(3,1),2700);
  assert.equal(Simulation.getSimulationAPBudget(5,3),6300);
});

test("level and territory changes adjust only the remaining simulation AP", () => {
  assert.equal(Simulation.adjustRemainingSimulationAP(2100,300,400,.5),2550);
  assert.equal(Simulation.adjustRemainingSimulationAP(2100,400,300,.5),1650);
});

test("Playstyle has a 60–70 percent action preference envelope with 65 percent neutral default", () => {
  assert.equal(Simulation.getPlaystyleActionShare({ambition:50,pragmatism:50}),.65);
  assert.equal(Simulation.getPlaystyleActionShare({ambition:100,pragmatism:100}),.70);
  assert.equal(Simulation.getPlaystyleActionShare({ambition:0,pragmatism:0}),.60);
});

test("cohort generation creates balanced persistent cohort records for the 4,999 rivals", async () => {
  const ids=Array.from({length:4999},(_,index)=>"FR-"+String(index+1).padStart(5,"0"));
  const result=await Simulation.generateCohorts({
    territoryIds:ids,seed:12345,setId:"test-set",batchSize:500,
    createLeadershipProfile:()=>({
      traits:Object.fromEntries(Simulation.PERSONALITY_TRAITS.map(key=>[key,50])),
      primaryGoal:"strengthen_chaos",secondaryGoals:["secure_resources"],assignedDay:1,goalVersion:1
    })
  });
  assert.deepEqual(result.index.cohortCounts,{A:1667,B:1666,C:1666});
  assert.equal(result.index.activeDemonLordCount,4999);
  assert.equal(Object.keys(result.index.territoryToDemonLordId).length,4999);
  for(const cohortId of Simulation.COHORT_IDS){
    const file=result.files[cohortId];
    assert.equal(file.cohortId,cohortId);
    assert.equal(file.recordCount,file.records.length);
    for(const record of file.records){
      assert.equal(record.cohortId,cohortId);
      assert.ok(record.identity.race);
      assert.ok(record.identity.elementalAffinity);
      assert.ok(record.nationalLeadership.traits.aggression>=20);
      assert.ok(Simulation.PLAYSTYLES.some(style=>style.id===record.playstyle.id));
      assert.deepEqual(record.relationships,[]);
      assert.deepEqual(record.intelligence.knownTargets,[]);
    }
  }
  const raceCount=Object.values(result.files).flatMap(file=>file.records).reduce((counts,record)=>{
    counts[record.race]=(counts[record.race]||0)+1;return counts;
  },{});
  assert.equal(Object.values(raceCount).reduce((sum,count)=>sum+count,0),4999);
});

test("strategic action selection uses available actions and permits non-Playstyle actions", () => {
  const actions=[{id:"personal_combat"},{id:"trap_construction"},{id:"trade"},{id:"recruit"}];
  const chosen=Simulation.chooseStrategicAction(actions,"fighter",{ambition:50,pragmatism:50},5,"same");
  assert.ok(actions.some(action=>action.id===chosen?.id));
  assert.equal(Simulation.chooseStrategicAction([{id:"trade"}],"fighter",{ambition:50,pragmatism:50},5,"other").id,"trade");
});
