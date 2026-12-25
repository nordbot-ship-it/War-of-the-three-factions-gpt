const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("../items.js");
require("../data/monster_catalogue.js");
require("../engine.js");
const E=window.GameEngine;
function stateFor(race){
 const state=E.createInitialState({id:"vassal-recruitment-test",country:"Test",lat:0,lng:0});
 state.player.level=3;
 const key=String(race||"human").toLowerCase().replace(/[ -]/g,"_");
 const stats={oni:{Body:"C"},demonic:{Magic:"C"},elf:{Knowledge:"C"},dwarf:{Alchemy:"C"},dragon:{Body:"C",Magic:"C"},fallen_angel:{Magic:"B",Knowledge:"B"}};
 Object.assign(state.player.stats,stats[key]||{});
 if(key==="slime")state.player.raceSummonCounts.slime=250;
 if(key==="beast")state.player.raceSummonCounts.beast=50;
 if(key==="fairy")state.player.raceSummonCounts.fairy=50;
 if(key==="vampiric")state.player.vampiricDarknessTurns=90;
 if(key==="dragon"){state.player.raceProgress.personalAdventurerKills=20;state.player.raceProgress.personalAdventurerCPlusKills=5;}
 if(key==="fallen_angel")state.player.raceProgress.fallenAngelBetrayal=true;
 E.changeDemonLordRace(state,race);return state;
}
function allied(state,{rank="F",count=1,skills=[],equipment={},statRanks={Power:"F",Magic:"F",Knowledge:"F"}}={}){
 const stack=E.summonUnit(state,"slime",count,{x:1,y:1},true);
 const unit=state.units.find(u=>u.id===stack.id);
 unit.rank=rank;unit.skills=[...skills];unit.equipment={...equipment};unit.statRanks={...statRanks};
 return unit;
}
function captured(state,{race="human",rank="F",name="Captured Target",equipment={},statRanks={Power:"F",Magic:"F",Knowledge:"F"},downedBy=null,unitMaxHp=100,damage=8,speed=25,range=1,size=1,role="melee"}={}){
 const target={id:"captured-target",name,race,rank,level:12,status:"captured",hp:0,maxHp:unitMaxHp,unitMaxHp,damage,speed,range,size,role,position:{x:1,y:1},equipment:{...equipment},skills:[],statRanks:{...statRanks},demonLordDownedById:downedBy};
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
test("Hell's Pact uses the sacrificed item's own rank threshold, not the target's rank",()=>{
 const thresholds={F:20,E:40,D:80,C:200,B:500,A:1200,S:3000};
 for(const [itemRank,requiredAp] of Object.entries(thresholds)){
  const state=stateFor("demonic"),target=allied(state,{rank:"S",equipment:{Weapon:{id:"rank-item-"+itemRank,name:itemRank+" Relic",rank:itemRank,apCost:requiredAp}}});
  const status=E.vassalRecruitmentStatus(state,target);
  assert.equal(status.allowed,true,itemRank+" rank item should qualify");
  assert.equal(status.itemRank,itemRank);assert.equal(status.requiredAp,requiredAp);
  const v=E.completeVassalRecruitment(state,target.id);
  assert.equal(v.sacrificedItem.rank,itemRank);
  assert.ok(state.inventory.items.some(item=>item.name===itemRank+" Relic"&&item.rank===itemRank));
  assert.equal(v.equipment.Weapon,undefined);
 }
});
test("Hell's Pact always selects the highest-AP item and fails if that item's own rank threshold is missed",()=>{
 const state=stateFor("demonic"),target=allied(state,{rank:"F",equipment:{
  Weapon:{id:"s-relic",name:"S Relic",rank:"S",apCost:2999},
  Helmet:{id:"f-relic",name:"F Relic",rank:"F",apCost:100}
 }});
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.sacrifice.name,"S Relic");assert.equal(status.requiredAp,3000);
 assert.equal(status.allowed,false);
 assert.throws(()=>E.completeVassalRecruitment(state,target.id),/highest-AP equipped item/i);
});
test("Hell's Pact fails when the target has no equipped items",()=>{
 const state=stateFor("demonic"),target=allied(state);
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.allowed,false);assert.equal(status.sacrifice,null);
 assert.match(status.reason,/no equipped item/i);
});
test("Elf Covenant costs 2% of base AP per Elf, removes three of eight skills, and restores AP on release",()=>{
 const state=stateFor("elf"),skills=Array.from({length:8},(_,i)=>"skill-"+i),target=allied(state,{rank:"S",skills});
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.apPenaltyRate,.02);assert.equal(status.apPenalty,2);assert.equal(status.apBase,100);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.apCapacityRate,.02);assert.equal(v.apCapacityPenalty,2);assert.equal(state.player.baseApMax,100);assert.equal(state.player.apMax,98);
 assert.equal(v.lostSkills.length,3);assert.equal(v.skills.length,5);assert.equal(v.statRanks.Power,"E");
 E.releaseVassal(state,v.id);
 assert.equal(state.player.apMax,100);assert.equal(state.player.ap,98);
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
test("Fairy Trust scales its rank cost against total maximum AP and still requires 85 Trust",()=>{
 const state=stateFor("fairy"),target=allied(state,{rank:"B"});
 state.player.apMax=32000;state.player.ap=32000;
 E.adjustRelationship(state,target.id,"player",{trust:35});
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.trust,85);assert.equal(status.apCostRate,.04);assert.equal(status.apMax,32000);assert.equal(status.apCost,1280);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(state.player.ap,30720);assert.equal(v.method,"fairy_trust");assert.equal(v.statRanks.Power,"E");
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
test("Fallen Angel converts a Dragon into a Light-affinity hybrid while preserving its combat profile and upgrading Magic",()=>{
 const state=stateFor("fallen_angel");state.player.stats.Knowledge="C";state.player.apMax=32000;state.player.ap=32000;
 const target=captured(state,{race:"dragon",rank:"A",unitMaxHp:190,damage:15,speed:35,range:2,size:2,role:"mage",statRanks:{Power:"F",Magic:"C",Knowledge:"F"}});
 E.adjustRelationship(state,target.id,"player",{trust:20});
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.allowed,true);assert.equal(status.apCostRate,.06);assert.equal(status.apCost,1920);
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["question","acknowledge","reframe","offer_choice","accept"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0],proxy=state.units.find(unit=>unit.vassalId===v.id),stats=E.vassalCombatStats(v);
 assert.equal(v.race,"fallen_angel");assert.equal(v.originalRace,"dragon");
 assert.equal(v.hybridBaseRace,"dragon");assert.equal(v.hybridDisplayName,"Fallen Angel × Dragon");
 assert.equal(v.elementalAffinity,"light");assert.equal(proxy.elementalAffinity,"light");
 assert.equal(v.baseCombatProfile.hp,190);assert.equal(v.baseCombatProfile.damage,15);assert.equal(stats.size,2);assert.equal(stats.damage,Math.round(15*(1+(v.level-1)*.06)*2.8));
 assert.equal(v.statRanks.Magic,"B");assert.equal(v.fallenAngelRewardStat,"Magic");assert.equal(state.player.ap,30080);
});
test("Fallen Angel uses Knowledge as the reward stat only when the target's Magic is already S",()=>{
 const state=stateFor("fallen_angel");state.player.stats.Knowledge="C";state.player.apMax=32000;state.player.ap=32000;
 const target=captured(state,{race:"human",rank:"B",statRanks:{Power:"F",Magic:"S",Knowledge:"F"}});
 E.adjustRelationship(state,target.id,"player",{trust:20});
 E.startVassalChallenge(state,target.id);
 const result=playChallenge(state,target.id,["question","acknowledge","reframe","offer_choice","accept"]);
 assert.equal(result.status,"won");
 const v=state.vassals[0];assert.equal(v.statRanks.Magic,"S");assert.equal(v.statRanks.Knowledge,"E");assert.equal(v.fallenAngelRewardStat,"Knowledge");
});
test("Dragon Domination consumes full AP and shows six choices using Demon Lord stat mappings",()=>{
 const state=stateFor("dragon"),target=captured(state,{race:"human",rank:"A",name:"Human Champion",statRanks:{Power:"F",Body:"E",Magic:"F",Mana:"F",Knowledge:"F"}});
 state.player.stats={Body:"S",Magic:"A",Knowledge:"B",Creation:"E",Alchemy:"E"};delete state.player.statRanks;
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.allowed,true);assert.equal(status.method,"dragon_domination");
 const prompt=E.startVassalChallenge(state,target.id);
 assert.equal(prompt.title,"Domination");assert.equal(prompt.race,"dragon");assert.equal(prompt.system,"domination");
 assert.equal(state.player.ap,0);assert.equal(state.vassalChallenge.apPaid,state.player.apMax);
 assert.equal(prompt.resolve,100);assert.equal(prompt.strain,0);
 assert.equal(prompt.testStat,"Power");assert.equal(prompt.targetTestRank,"F");assert.equal(prompt.advantageTier,"DOMINATING");
 assert.deepEqual(prompt.actions.map(action=>action.id),["physical_overwhelm","body_guard","overawe","mana_surge","feint","random"]);
 assert.deepEqual(prompt.actions.map(action=>action.name),["Dominate","Endure","Overwhelm","Mana Surge","Feint","Unpredictable"]);
 assert.deepEqual(prompt.actions.map(action=>action.playerRank),["S","S","A","A","B","RANDOM"]);
 assert.equal(state.vassalChallenge.guaranteedCounter,"physical_overwhelm");
 assert.notEqual(state.vassalChallenge.guaranteedCounter,state.vassalChallenge.randomCounter);
 assert.ok(prompt.actions.some(action=>action.id===state.vassalChallenge.randomCounter));
 assert.equal(prompt.stance,undefined);
});
test("Each Dragon Domination choice advances one real world turn and changes the tested target stat",()=>{
 const state=stateFor("dragon"),target=captured(state,{race:"human",rank:"F",statRanks:{Power:"F",Body:"F",Magic:"F",Mana:"F",Knowledge:"F"}});
 const prompt=E.startVassalChallenge(state,target.id),before=state.meta.turn;
 const result=E.advanceVassalChallenge(state,target.id,state.vassalChallenge.guaranteedCounter);
 assert.equal(state.meta.turn,before+1);
 assert.equal(state.player.ap,state.player.apMax);
 assert.equal(state.vassalChallenge.worldTurnsPassed,1);
 assert.equal(result.round,2);assert.equal(result.testStat,"Body");
 assert.equal(result.targetTestRank,"F");
});
test("Dragon Domination pause and resume preserve progress across existing version-2 saves",()=>{
 const state=stateFor("dragon"),target=captured(state,{race:"human",rank:"F",statRanks:{Power:"F",Body:"F",Magic:"F",Mana:"F",Knowledge:"F"}});
 E.startVassalChallenge(state,target.id);
 E.advanceVassalChallenge(state,target.id,state.vassalChallenge.guaranteedCounter);
 const pausedRound=state.vassalChallenge.round,pausedResolve=state.vassalChallenge.resolve,pausedHistory=state.vassalChallenge.history.length;
 assert.equal(E.cancelVassalChallenge(state),true);
 assert.equal(state.vassalChallenge.status,"paused");
 const saved=E.save(state),loaded=E.load(saved);
 assert.equal(loaded.vassalChallenge.status,"paused");
 assert.equal(loaded.vassalChallenge.round,pausedRound);
 assert.equal(loaded.vassalChallenge.resolve,pausedResolve);
 assert.equal(loaded.vassalChallenge.history.length,pausedHistory);
 const resumed=E.resumeVassalChallenge(loaded);
 assert.equal(loaded.vassalChallenge.status,"playing");
 assert.equal(resumed.round,pausedRound);
 assert.equal(resumed.resolve,pausedResolve);
 assert.equal(resumed.worldTurnsPassed,1);
 assert.equal(JSON.parse(saved).formatVersion,2);
});
test("Dragon Domination Random action resolves against one of the Demon Lord's tested stats",()=>{
 const state=stateFor("dragon"),target=captured(state,{race:"human",rank:"F",statRanks:{Power:"F",Body:"F",Magic:"F",Mana:"F",Knowledge:"F"}});
 E.startVassalChallenge(state,target.id);
 const result=E.advanceVassalChallenge(state,target.id,"random");
 assert.ok(["Power","Body","Magic","Mana","Knowledge"].includes(result.history[0].stat));
 assert.equal(result.history[0].choice,"random");
});
test("Elf Covenant switches to a flat 200 AP cost after the combined percentage penalty reaches 60%",()=>{
 const state=stateFor("elf");state.player.level=20;state.player.baseApMax=32000;state.player.apMax=32000;state.player.ap=32000;
 state.vassals=Array.from({length:30},(_,i)=>({id:"elf-"+i,method:"elven_covenant",status:"active",apCapacityRate:.02,apCapacityFlat:0,apCapacityPenalty:640}));
 E.syncVassalApCapacity(state);
 assert.equal(state.player.apMax,12800);
 const target=allied(state);
 const status=E.vassalRecruitmentStatus(state,target);
 assert.equal(status.apPenaltyRate,0);assert.equal(status.apPenaltyFlat,200);assert.equal(status.apPenalty,200);
 const v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.apCapacityRate,0);assert.equal(v.apCapacityFlat,200);assert.equal(state.player.apMax,12600);
 state.player.baseApMax=40000;E.syncVassalApCapacity(state);
 assert.equal(state.player.apMax,15800);
});
test("Vassal capacity grants five slots every two levels after level three",()=>{
 assert.equal(E.vassalCapacityForLevel(3),5);
 assert.equal(E.vassalCapacityForLevel(4),5);
 assert.equal(E.vassalCapacityForLevel(5),10);
 assert.equal(E.vassalCapacityForLevel(20),45);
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
test("Elven percentage AP capacity restores when the bonded vassal dies",()=>{
 const state=stateFor("elf"),target=allied(state,{rank:"A"}),v=E.completeVassalRecruitment(state,target.id);
 assert.equal(v.apCapacityRate,.02);assert.equal(state.player.apMax,98);
 state.vassals.find(record=>record.id===v.id).status="dead";E.syncVassalApCapacity(state);
 assert.equal(state.player.apMax,100);
});
