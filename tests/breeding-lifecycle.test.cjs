const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("../items.js");
require("../data/monster_catalogue.js");
require("../breeding-system.js");
require("../engine.js");
const E=window.GameEngine;
const B=window.GameBreedingSystem;

function makeState(){
 const state=E.createInitialState({id:"breeding-lifecycle-test",country:"Test Country",lat:0,lng:0});
 state.player.level=3;
 state.player.race="human";
 state.player.raceChosen=true;
 state.player.gender="Male";
 state.player.sex="Male";
 state.player.apMax=100;
 state.player.ap=100;
 return state;
}
function addFood(state,count){
 state.inventory.items=state.inventory.items||[];
 state.inventory.items.push({id:"test-rations-"+state.inventory.items.length,key:"ration_pack",catalogId:"ration_pack",category:"Food",count});
}
function addVassal(state,options={}){
 return E.createVassal(state,{
  name:options.name||"Test Vassal",
  race:options.race||"human",
  gender:options.gender||"Female",
  method:"test_breeding",
  level:options.level||1,
  rank:options.rank||"F",
  statRanks:options.statRanks||{Power:"E",Body:"E",Magic:"E",Mana:"E",Knowledge:"E"},
  baseCombatProfile:options.baseCombatProfile||{hp:40,damage:4,speed:24,range:1,size:1,role:"melee"}
 });
}

test("the normal Demon Lord end-turn path advances gestation and deducts maximum-AP commitment",()=>{
 const state=makeState(),mother=addVassal(state,{name:"End-turn Mother",gender:"Female"}),father=addVassal(state,{name:"End-turn Father",gender:"Male"});
 addFood(state,4);
 const gestation=B.startHybridGestation(state,{type:"vassal",id:mother.id},{type:"vassal",id:father.id},E);
 const beforeTurn=state.meta.turn;
 const result=E.endTurn(state);
 assert.equal(result.turn,beforeTurn+1);
 assert.equal(B.ensureBreedingState(state).gestations.find(g=>g.id===gestation.id).progressTurns,1);
 assert.equal(state.player.ap,90,"two Vassal parents commit ten percent of maximum AP");
 assert.equal(B.availableFoodCount(state,E),0);
});

test("normal stack breeding ignores gender, consumes shared Food items, and creates level-1 housed offspring",()=>{
 const state=makeState();
 const chamber=E.placeRoom(state,"floor-1","breeding_chamber",2,0);
 const den=E.placeRoom(state,"floor-1","monster_den",3,0);
 const stack=E.summonUnit(state,"slime",1,{x:1,y:1},true);
 stack.gender=undefined;
 addFood(state,5);
 B.assignToBreedingChamber(state,stack.id,chamber.id);
 const assignment=B.assignCreatureHousing(state,stack.id,den.id);
 assert.equal(assignment.denId,den.id);
 const originalRandom=Math.random;Math.random=()=>0;
 let result;
 try{result=B.processTurn(state,E,{turn:1});}finally{Math.random=originalRandom;}
 assert.equal(result.normal.births,1);
 const child=state.units.find(unit=>unit.bredFromUnitId===stack.id);
 assert.ok(child,"a new offspring stack should be created");
 assert.equal(child.level,1);
 assert.equal(child.xp,0);
 assert.deepEqual(child.equipment,{});
 assert.equal(child.housingDenId,den.id);
 assert.equal(B.denHousingUsed(state,den.id),0.4);
 assert.equal(B.availableFoodCount(state,E),4);
});

test("normal breeding resets its due timer when no Food is available and never banks missed offspring",()=>{
 const state=makeState();
 const chamber=E.placeRoom(state,"floor-1","breeding_chamber",2,0);
 E.placeRoom(state,"floor-1","monster_den",3,0);
 const stack=E.summonUnit(state,"slime",1,{x:1,y:1},true);
 B.assignToBreedingChamber(state,stack.id,chamber.id);
 const originalRandom=Math.random;Math.random=()=>0;
 let result;
 try{result=B.processTurn(state,E,{turn:1});}finally{Math.random=originalRandom;}
 assert.equal(result.normal.starved,1);
 const storedStack=state.units.find(unit=>unit.id===stack.id);
 assert.equal(storedStack.breedingElapsedTurns,0);
 assert.equal(storedStack.pendingOffspringCount,null);
 assert.equal(state.units.filter(unit=>unit.bredFromUnitId===stack.id).length,0);
 addFood(state,3);
 const next=Math.random;Math.random=()=>0;
 try{result=B.processTurn(state,E,{turn:2});}finally{Math.random=next;}
 assert.equal(result.normal.births,1,"the missed birth is not banked; a new interval completes first");
});

test("hybrid parents require opposite genders and the gestation charges the Demon Lord's AP pool",()=>{
 const state=makeState();
 const mother=addVassal(state,{name:"Female Parent",gender:"Male"});
 assert.throws(()=>B.startHybridGestation(state,{type:"player",id:"player"},{type:"demon_lord",id:"player"},E),/paired with itself/,
  "the same player character must not bypass self-pair validation through a Demon Lord alias");
 assert.throws(()=>B.startHybridGestation(state,{type:"player",id:"player"},{type:"vassal",id:mother.id},E),/Male and one Female/);
 state.vassals.find(value=>value.id===mother.id).gender="Female";
 state.player.gender="Male";
 const gestation=B.startHybridGestation(state,{type:"vassal",id:mother.id},{type:"player",id:"player"},E);
 assert.equal(gestation.totalTurns,270);
 addFood(state,4);
 const result=B.processTurn(state,E,{turn:1});
 assert.equal(result.gestationsProgressed,1);
 assert.equal(result.apCommitted,20);
 assert.equal(state.player.ap,80);
 assert.equal(state.vassals.find(value=>value.id===mother.id).gestationId,gestation.id);
 assert.throws(()=>E.startDemonLordIntelOperation(state,{vassalId:mother.id,targetType:"world"}),/gestating Vassal/);
 assert.throws(()=>E.releaseVassal(state,mother.id),/hybrid gestation/);
});

test("hybrid rescue cancellation prevents offspring and uses no separate prisoner-release state",()=>{
 const state=makeState();
 const prisoner={
  id:"captured-mother",capturedFromId:"captured-human-1",name:"Captured Human",
  status:"prisoner",cellId:"cell-1",countryId:"test-country",countryName:"Test Country",
  character:{id:"captured-human-1",name:"Captured Human",race:"human",gender:"Female",size:1,speed:10,rank:"E",statRanks:{Power:"E",Magic:"E"}}
 };
 state.prisoners.push(prisoner);
 addFood(state,8);
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 assert.equal(prisoner.activeGestationId,gestation.id);
 const cancelled=B.cancelGestationsForPrisoner(state,prisoner,"The captive was rescued.",E);
 assert.equal(cancelled,1);
 assert.equal(B.ensureBreedingState(state).gestations[0].status,"cancelled");
 assert.equal(prisoner.activeGestationId,undefined);
 state.player.ap=100;
 const result=B.processTurn(state,E,{turn:1});
 assert.equal(result.births,0);
 assert.equal(state.vassals.length,0);
});

test("Vassal-to-Vassal gestation uses ten percent AP and the five-gestation cap",()=>{
 const state=makeState();
 state.player.level=7;
 const parents=[];
 for(let i=0;i<12;i++)parents.push(addVassal(state,{name:"Parent "+i,gender:i%2===0?"Female":"Male"}));
 for(let i=0;i<5;i++){
  const gestation=B.startHybridGestation(state,{type:"vassal",id:parents[i*2].id},{type:"vassal",id:parents[i*2+1].id},E);
  assert.equal(gestation.demonLordIsParent,false);
 }
 assert.throws(()=>B.startHybridGestation(state,{type:"vassal",id:parents[10].id},{type:"vassal",id:parents[11].id},E),/five concurrent/);
 addFood(state,50);
 const result=B.processTurn(state,E,{turn:1});
 assert.equal(result.apCommitted,50);
 assert.equal(state.player.ap,50);
});

test("hybrid births bypass the normal Vassal cap without changing ordinary Vassal recruitment",()=>{
 const state=makeState();
 const parents=[];
 for(let i=0;i<5;i++)parents.push(addVassal(state,{name:"At-cap parent "+i,gender:i===0?"Female":i===1?"Male":i%2?"Male":"Female"}));
 assert.equal(state.vassals.length,E.vassalCapacityForLevel(state.player.level));
 assert.throws(()=>E.createVassal(state,{name:"Ordinary extra",race:"human",method:"test",gender:"Male"}),/Vassal capacity reached/);
 const gestation=B.startHybridGestation(state,{type:"vassal",id:parents[0].id},{type:"vassal",id:parents[1].id},E);
 addFood(state,gestation.totalTurns*gestation.foodPerTurn);
 for(let turn=1;turn<=gestation.totalTurns;turn++){
  state.meta.turn=turn;state.player.ap=state.player.apMax;
  B.processTurn(state,E,{turn});
 }
 assert.equal(state.vassals.length,E.vassalCapacityForLevel(state.player.level)+1);
 assert.equal(state.vassals.filter(vassal=>vassal.isHybridVassal).length,1);
});

test("hybrid pregnancy progress and parent locks persist through the existing save/load format",()=>{
 const state=makeState(),mother=addVassal(state,{name:"Saved Mother",gender:"Female"}),father=addVassal(state,{name:"Saved Father",gender:"Male"});
 addFood(state,10);
 const gestation=B.startHybridGestation(state,{type:"vassal",id:mother.id},{type:"vassal",id:father.id},E);
 B.processTurn(state,E,{turn:1});
 const saved=E.save(state),loaded=E.load(saved),loadedBreeding=B.ensureBreedingState(loaded);
 assert.equal(loaded.schemaVersion,state.schemaVersion,"save schema version must not be migrated");
 assert.equal(loadedBreeding.gestations[0].id,gestation.id);
 assert.equal(loadedBreeding.gestations[0].progressTurns,1);
 assert.equal(loaded.vassals.find(v=>v.id===mother.id).gestationId,gestation.id);
 assert.equal(loaded.vassals.find(v=>v.id===father.id).gestationId,gestation.id);
});

test("rival AI Food procurement uses existing Ration Pack catalogue inventory and AP",()=>{
 const state=makeState(),before=state.player.ap;
 const item=E.purchaseFoodItems(state,3);
 assert.equal(item.key,"ration_pack");
 assert.equal(B.availableFoodCount(state,E),3);
 assert.equal(state.player.ap,before-3);
 assert.equal(state.inventory.items.filter(value=>value.key==="ration_pack").reduce((sum,value)=>sum+value.count,0),3);
});

test("a newborn hybrid inherits maternal physical baseline, better stat ranks, and both skill pools",()=>{
 const state=makeState();
 const mother=addVassal(state,{name:"Maternal Parent",gender:"Female",race:"elf",
  baseCombatProfile:{hp:80,damage:7,speed:42,range:2,size:2,role:"ranged"},
  statRanks:{Power:"C",Body:"C",Magic:"E",Mana:"E",Knowledge:"B"},
 });
 state.vassals.find(value=>value.id===mother.id).skillPools={active:["a1","a2","a3","a4"],passive:["p1","p2"]};
 state.vassals.find(value=>value.id===mother.id).skills=[];
 const father=addVassal(state,{name:"Paternal Parent",gender:"Male",race:"vampiric",
  baseCombatProfile:{hp:25,damage:3,speed:12,range:1,size:1,role:"melee"},
  statRanks:{Power:"A",Body:"E",Magic:"A",Mana:"C",Knowledge:"C"}
 });
 state.vassals.find(value=>value.id===father.id).skillPools={active:["a5","a6"],passive:["p3","p4"]};
 const gestation=B.startHybridGestation(state,{type:"vassal",id:mother.id},{type:"vassal",id:father.id},E);
 assert.equal(gestation.totalTurns,350);
 addFood(state,gestation.totalTurns*gestation.foodPerTurn);
 for(let turn=1;turn<=gestation.totalTurns;turn++){
  state.meta.turn=turn;state.player.ap=state.player.apMax;
  B.processTurn(state,E,{turn});
 }
 const child=state.vassals.find(value=>value.isHybridVassal);
 assert.ok(child);
 assert.equal(child.level,1);
 assert.equal(child.race,"elf");
 assert.equal(child.hybridBaseRace,"vampiric");
 assert.equal(child.hybridDisplayName,"Elf • Vampiric");
 assert.equal(child.baseCombatProfile.size,2);
 assert.equal(child.baseCombatProfile.speed,42);
 assert.equal(child.statRanks.Power,"A");
 assert.equal(child.statRanks.Magic,"A");
 assert.equal(child.inheritedSkillPool.active.length,3);
 assert.ok(child.inheritedSkillPool.active.every(id=>["a1","a2","a3","a4","a5","a6"].includes(id)));
 assert.equal(child.skills.length,0,"the inherited pool is potential, not a list of already learned skills");
});
