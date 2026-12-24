const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("../items.js");
require("../data/monster_catalogue.js");
require("../engine.js");
const E=window.GameEngine;
function stateFor(race){
 const state=E.createInitialState({id:"vassal-recruitment-test",country:"Test",lat:0,lng:0});
 state.player.level=3;E.changeDemonLordRace(state,race);return state;
}
function allied(state,{rank="F",count=1,skills=[],equipment={},statRanks={Power:"F",Knowledge:"F"}}={}){
 const stack=E.summonUnit(state,"slime",count,{x:1,y:1},true);
 const unit=state.units.find(u=>u.id===stack.id);
 unit.rank=rank;unit.skills=[...skills];unit.equipment={...equipment};unit.statRanks={...statRanks};
 return unit;
}
function captured(state,{race="human",rank="F",name="Captured Target",equipment={},statRanks={Power:"F",Knowledge:"F"},downedBy=null}={}){
 const target={id:"captured-target",name,race,rank,level:12,status:"captured",hp:0,maxHp:100,unitMaxHp:100,position:{x:1,y:1},equipment:{...equipment},skills:[],statRanks:{...statRanks},demonLordDownedById:downedBy};
 state.combat={active:false,enemies:[target],log:[],infiniteBP:true,turn:1,round:1};
 state.prisoners=[{id:"prisoner-target",capturedFromId:target.id,name,rank,status:"prisoner"}];
 return target;
}
function playChallenge(state,targetId,answers){
 let result;
 for(const answer of answers)result=E.advanceVassalChallenge(state,targetId,answer);
 return result;
}
test("Human Bonds uses the live Bond relationship and grants a permanent Power-rank increase",()=>{
 const state=stateFor("human"),target=allied(state);
 assert.equal(E.vassalRecruitmentStatus(state,target).allowed,false);
 E.adjustRelationship(state,target.id,"player",{bond:70});
 assert.equal(E.vassalRecruitmentStatus(state,target).bond,80);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.method,"human_bond");assert.equal(v.race,"slime");assert.equal(v.statRanks.Power,"E");
});
test("Demonic Hell's Pact sacrifices the highest-AP equipped item only when its rank threshold is met",()=>{
 const state=stateFor("demonic"),target=allied(state,{rank:"D",equipment:{Weapon:{id:"best-blade",name:"Best Blade",apCost:35},Helmet:{id:"cap",name:"Cap",apCost:11}}});
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.sacrifice.name,"Best Blade");assert.equal(status.requiredAp,20);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.method,"hells_pact");assert.equal(v.race,"slime");assert.equal(v.equipment.Weapon,undefined);
 assert.ok(state.inventory.items.some(item=>item.name==="Best Blade"&&item.count===1));
});
test("Elf Covenant applies rank-scaled AP capacity loss, removes three of eight skills, and restores AP on release",()=>{
 const state=stateFor("elf"),skills=Array.from({length:8},(_,i)=>"skill-"+i),target=allied(state,{rank:"S",skills});
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.apCapacityPenalty,40);assert.equal(state.player.baseApMax,100);assert.equal(state.player.apMax,60);
 assert.equal(v.lostSkills.length,3);assert.equal(v.skills.length,5);assert.equal(v.statRanks.Power,"E");
 E.releaseVassal(state,v.id);
 assert.equal(state.player.apMax,100);assert.equal(state.player.ap,60);
});
test("Slime Absorption challenge creates a provenance-tracked clone retaining the target race",()=>{
 const state=stateFor("slime"),target=allied(state,{rank:"C"});
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["envelop","separate","isolate","mimic","anchor"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0];assert.equal(v.method,"slime_absorption");assert.equal(v.race,"slime");
 assert.equal(v.absorptionClone.sourceCharacterId,target.id);assert.equal(v.statRanks.Power,"E");
});
test("Beast Sympathy requires the minigame and sacrifices exactly 15% maximum HP",()=>{
 const state=stateFor("beast"),target=allied(state,{rank:"D"});
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["listen","validate","share","respect","reassure"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0],proxy=state.units.find(unit=>unit.vassalId===v.id);
 assert.equal(v.maxHpSacrifice,.15);assert.equal(v.maxHpMultiplier,.85);
 assert.equal(proxy.maxHp,Math.floor(E.vassalCombatStats({...v,maxHpMultiplier:1}).hp*.85));
 assert.equal(v.statRanks.Power,"E");
 assert.ok(E.getRelationship(state,target.id,"player").bond>10);
});
test("Oni Submission only starts for a captured target personally downed by the Demon Lord",()=>{
 const state=stateFor("oni"),wrong=captured(state,{downedBy:null});
 assert.throws(()=>E.startVassalChallenge(state,wrong.id),/personally downed/i);
 const target=captured(state,{downedBy:"player"});
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["feint","overpower","restrain","pressure","disarm"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0];assert.equal(v.method,"oni_submission");assert.equal(target.status,"captured");assert.equal(target.vassalizedById,v.id);
});
test("Fairy Trust requires Devoted trust and spends AP according to target rank",()=>{
 const state=stateFor("fairy"),target=allied(state,{rank:"B"});
 E.adjustRelationship(state,target.id,"player",{trust:35});
 const status=E.vassalRecruitmentStatus(state,target);assert.equal(status.trust,85);assert.equal(status.apCost,90);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(state.player.ap,10);assert.equal(v.method,"fairy_trust");assert.equal(v.statRanks.Power,"E");
});
test("Vampiric Bloodoath consumes one stored Blood Chalice per vassal",()=>{
 const state=stateFor("vampiric"),target=allied(state);
 state.inventory.items.push({id:"blood_chalice",key:"blood_chalice",catalogId:"blood_chalice",name:"Blood Chalice",kind:"misc",rank:"F",count:2});
 assert.equal(E.bloodChaliceCount(state),2);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.method,"vampiric_bloodoath");assert.equal(E.bloodChaliceCount(state),1);
 const recipe=window.GameItemCatalog.get("blood_chalice");
 assert.equal(recipe.rank,"F");assert.equal(recipe.category,"Potion");
});
test("Fallen Angel conversion requires Knowledge, Trust, AP, and converts affinity to Light",()=>{
 const state=stateFor("fallen_angel");state.player.stats.Knowledge="C";
 const target=captured(state,{race:"human",rank:"A",statRanks:{Power:"F",Knowledge:"F"}});
 E.adjustRelationship(state,target.id,"player",{trust:20});
 assert.equal(E.vassalRecruitmentStatus(state,target).allowed,true);
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["question","acknowledge","reframe","offer_choice","accept"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0],proxy=state.units.find(unit=>unit.vassalId===v.id);
 assert.equal(v.race,"fallen_angel");assert.equal(v.originalRace,"human");assert.equal(v.elementalAffinity,"light");
 assert.equal(proxy.elementalAffinity,"light");assert.equal(v.statRanks.Knowledge,"E");assert.equal(state.player.ap,20);
});
test("vassal challenge state persists in existing version-2 saves",()=>{
 const state=stateFor("slime"),target=allied(state);
 E.startVassalChallenge(state,target.id);
 const saved=E.save(state),loaded=E.load(saved);
 assert.equal(loaded.vassalChallenge.status,"playing");
 assert.equal(E.getVassalChallengePrompt(loaded).round,1);
 assert.equal(JSON.parse(saved).formatVersion,2);
});
test("Dwarven completion still uses its existing ceremony flag and leaves the drinking bout implementation intact",()=>{
 const state=stateFor("dwarf"),target=allied(state);
 assert.throws(()=>E.makeUnitVassal(state,target.id),/Drinking Bout/i);
 const v=E.makeUnitVassal(state,target.id,{dwarvenCeremonyComplete:true});
 assert.equal(v.method,"dwarven_drinking_bout");assert.equal(v.statRanks.Power,"E");
});
test("Elven AP penalty capacity restores when the bonded vassal dies",()=>{
 const state=stateFor("elf"),target=allied(state,{rank:"A"}),v=E.completeVassalRecruitment(state,target.id);
 assert.ok(state.player.apMax<100);
 state.vassals.find(record=>record.id===v.id).status="dead";E.syncVassalApCapacity(state);
 assert.equal(state.player.apMax,100);
});
