"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");

global.window={
  GameItemCatalog:{get:()=>null,list:()=>[],register:()=>null,createInstance:()=>null,recipes:{}}
};
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E=window.GameEngine;
const RANKS=["F","E","D","C","B","A","S"];

function stateFor(race="slime"){
  const state=E.createInitialState({id:"shared-creature-hp-test",country:"Test",lat:0,lng:0});
  state.player.stats.Creation="S";
  state.player.race=race;
  return state;
}
function expectedHp(unit,baseHp){
  const bodyRank=String(unit.statRanks?.Body||unit.BodyRank||"E").toUpperCase();
  const rankMultipliers={F:.75,E:1,D:1.25,C:1.6,B:2.1,A:2.8,S:3.8};
  const bodyMultiplier=(rankMultipliers[bodyRank]||1)*(1+(Number(unit.statInvestment?.Body)||0)*.003);
  const level=Math.max(1,Math.min(100,Math.floor(Number(unit.level)||1)));
  const stars=Math.max(0,Math.min(10,Math.floor(Number(unit.veterancyRecord?.stars??unit.veterancyStars??unit.veterancyLevel)||0)));
  return Math.max(1,Math.round(baseHp*bodyMultiplier+2*(level-1)+10*stars));
}

test("shared formula covers every F-S creature root and evolved form without changing catalogue BaseHP",()=>{
  const definitions=Object.values(E.catalogs.units).filter(def=>Number(def.hp)>0);
  assert.ok(definitions.length>=500,"all 140 root chains and their evolved forms are present");
  for(const definition of definitions){
    for(const bodyRank of RANKS){
      const unit={id:"hp-formula",unitKey:definition.id,race:definition.race||definition.raceFamily||"creature",level:37,
        statRanks:{Body:bodyRank,Power:"E",Magic:"E",Mana:"E",Knowledge:"E"},statInvestment:{Body:17},
        veterancyRecord:{stars:4}};
      const before=definition.hp;
      assert.equal(E.characterBaseHpFor(unit),before,definition.id+" keeps catalogue BaseHP");
      assert.equal(E.characterMaxHpFor(unit,before),expectedHp(unit,before),definition.id+" Body "+bodyRank);
      assert.equal(definition.hp,before,"formula must not rewrite catalogue hit calibration");
    }
  }
});

test("canonical Human and Slime BaseHP remain 45 and 10, and new Demon Lords retain their 100 HP baseline",()=>{
  assert.equal(E.characterBaseHpFor({race:"Human",isNamedAdventurer:true}),45);
  assert.equal(E.characterBaseHpFor({unitKey:"slime",race:"slime"}),10);
  const state=stateFor("human");
  assert.equal(state.player.baseMaxHp,100);
  assert.equal(state.player.maxHp,100);
});

test("the shared resolver also recalculates Demon Lord and Human HP with their canonical BaseHP",()=>{
  const state=stateFor("human"),player=state.player;
  player.stats.Body="C";
  player.level=12;
  player.veterancyRecord={stars:2};
  const playerExpected=expectedHp({statRanks:{Body:"C"},statInvestment:player.statInvestment,level:12,veterancyRecord:{stars:2}},100);
  E.refreshDerivedCharacterHp(player);
  assert.equal(player.baseMaxHp,playerExpected);
  const human={id:"named-human-test",name:"Named Human",race:"human",isNamedAdventurer:true,level:8,
    statRanks:{Body:"B",Power:"E",Magic:"E",Mana:"E",Knowledge:"E"},statInvestment:{Body:5},
    veterancyRecord:{stars:1},hp:45,maxHp:45,baseMaxHp:45,status:"active"};
  assert.equal(E.humanMaxHpFor(human),expectedHp(human,45));
  E.refreshHumanDerivedHp(human);
  assert.equal(human.baseMaxHp,expectedHp(human,45));
});

test("summon, Body investment, level and Veterancy progression recalculate each stack member",()=>{
  const state=stateFor("slime");
  const summoned=E.summonUnit(state,"slime",3,{x:1,y:1},true);
  const unit=state.units.find(item=>item.id===summoned.id);
  const base=E.characterBaseHpFor(unit);
  assert.equal(base,10);
  unit.level=7;
  unit.statRanks.Body="C";
  unit.statInvestment.Body=12;
  unit.veterancyRecord={stars:3,xp:0,veterancySP:0};
  E.refreshDerivedCharacterHp(unit);
  const perMember=expectedHp(unit,base);
  assert.equal(unit.unitMaxHp,perMember);
  assert.equal(unit.baseMaxHp,perMember*3);
  assert.equal(unit.maxHp,perMember*3);
  assert.equal(unit.hp,perMember*3);
  assert.equal(unit.individualHp.length,3);
});

test("evolution uses the evolved form BaseHP and preserves absolute per-member missing HP",()=>{
  const state=stateFor("dragon");
  E.summonUnit(state,"dragon_ancient",1,{x:1,y:1},true);
  const unit=state.units[0];
  unit.level=29;
  const oldMax=unit.maxHp;
  unit.individualHp=[oldMax-9];
  unit.hp=oldMax-9;
  unit.count=1;
  E.levelUpCharacter(unit,{stack:true,type:"alliedStack"});
  assert.equal(unit.level,30);
  assert.equal(unit.unitKey,"dragon_ancient_evo1");
  const evolvedBase=E.catalogs.units.dragon_ancient_evo1.hp;
  const nextMax=expectedHp(unit,evolvedBase);
  assert.equal(unit.unitMaxHp,nextMax);
  assert.equal(unit.maxHp,nextMax);
  assert.equal(unit.hp,Math.max(0,nextMax-9));
});

test("creature size changes never scale the per-individual HP formula",()=>{
  const small={id:"small-creature",unitKey:"slime",race:"slime",size:.1,level:15,
    statRanks:{Body:"C"},statInvestment:{Body:8},veterancyRecord:{stars:2}};
  const large={...small,id:"large-creature",size:10};
  assert.equal(E.characterBaseHpFor(small),10);
  assert.equal(E.characterBaseHpFor(large),10);
  assert.equal(E.characterMaxHpFor(small),E.characterMaxHpFor(large));
});

test("localized body-part damage ratios survive creature HP progression",()=>{
  const unit={id:"slime-anatomy-test",unitKey:"slime",race:"slime",level:1,status:"active",
    hp:10,maxHp:10,baseMaxHp:10,statRanks:{Body:"E"},statInvestment:{Body:0},
    bodyParts:{torso:{hp:5,maxHp:10,obliterated:false}}};
  const before=unit.bodyParts.torso.hp/unit.bodyParts.torso.maxHp;
  unit.level=18;
  unit.statRanks.Body="B";
  E.refreshDerivedCharacterHp(unit);
  assert.ok(unit.bodyParts.torso.maxHp>10);
  assert.ok(Math.abs(unit.bodyParts.torso.hp/unit.bodyParts.torso.maxHp-before)<.01);
});

test("stack split and merge preserve individual injury instead of healing members",()=>{
  const state=stateFor("slime");
  const summoned=E.summonUnit(state,"slime",3,{x:1,y:1},true);
  const unit=state.units.find(item=>item.id===summoned.id);
  const perMember=unit.unitMaxHp;
  unit.individualHp=[perMember,perMember-2,perMember-5];
  unit.hp=unit.individualHp.reduce((sum,value)=>sum+value,0);
  unit.maxHp=perMember*3;
  unit.worldBP=100;
  const originalMissing=unit.maxHp-unit.hp;
  const split=E.splitUnitStack(state,unit.id,1);
  assert.equal(split.count,1);
  const combined=E.combineUnitStacks(state,unit.id,split.id);
  assert.equal(combined.count,3);
  assert.equal(combined.maxHp-combined.hp,originalMissing);
  assert.equal(combined.individualHp.length,3);
});

test("Vassal records and deployed proxies use shared HP formula and remain compatible with save format v2",()=>{
  const state=stateFor("human");
  state.player.level=3;
  E.changeDemonLordRace(state,"human");
  E.summonUnit(state,"slime",1,{x:1,y:1},true);
  const source=state.units[0];
  E.adjustRelationship(state,source.id,"player",{bond:70});
  const vassal=E.completeVassalRecruitment(state,source.id);
  assert.equal(E.characterBaseHpFor(vassal),10);
  const stats=E.vassalCombatStats(vassal);
  assert.equal(stats.hp,expectedHp(vassal,10));
  let proxy=state.units.find(unit=>unit.vassalId===vassal.id);
  assert.equal(proxy.maxHp,stats.hp);
  vassal.maxHpMultiplier=.85;
  vassal.veterancyRecord={stars:2};
  vassal.veterancyStars=2;
  E.refreshDerivedCharacterHp(vassal);
  assert.equal(vassal.maxHp,Math.round(expectedHp(vassal,10)*.85));
  proxy.veterancyRecord={stars:2};
  proxy.veterancyStars=2;
  E.refreshDerivedCharacterHp(proxy,{baseHp:E.characterBaseHpFor(vassal),maxHpMultiplier:vassal.maxHpMultiplier});
  assert.equal(proxy.maxHp,vassal.maxHp);
  assert.equal(proxy.maxHp,E.vassalCombatStats(vassal).hp);
  const legacy=E.save(state);
  const parsed=JSON.parse(legacy);
  assert.equal(parsed.formatVersion,2);
  const savedState=parsed.state||parsed;
  const savedVassal=(savedState.vassals||[]).find(record=>record.id===vassal.id);
  assert.equal(Object.hasOwn(savedVassal,"baseHp"),false);
  const savedProxy=(savedState.units||[]).find(record=>record.vassalId===vassal.id);
  assert.equal(Object.hasOwn(savedProxy,"baseHp"),false);
  assert.equal(Object.hasOwn(savedProxy,"maxHpMultiplier"),false);
  const loaded=E.load(parsed);
  assert.equal(loaded.vassals[0].maxHp,E.vassalCombatStats(loaded.vassals[0]).hp);
  proxy=loaded.units.find(unit=>unit.vassalId===vassal.id);
  assert.equal(proxy.maxHp,loaded.vassals[0].maxHp);
  assert.equal(JSON.parse(E.save(loaded)).formatVersion,2);
});

test("broken-Will prisoners remain recruitable through the same engine route while Will and duplicate guards stay authoritative",()=>{
  const state=stateFor("human");
  state.player.level=3;
  E.changeDemonLordRace(state,"human");
  const prisoner={id:"permanent-prisoner-target",name:"Permanent Prisoner",race:"Human",species:"human",creatureDefinitionId:"human",
    isAdventurer:true,isHumanoid:true,rank:"F",overallRank:"F",level:1,status:"captured",hp:45,maxHp:45,
    statRanks:{Body:"F",Power:"F",Magic:"F",Mana:"F",Knowledge:"F"},statInvestment:{Body:0,Power:0,Magic:0,Mana:0,Knowledge:0},
    statProgress:{Body:0,Power:0,Magic:0,Mana:0,Knowledge:0},skills:[],equipment:{}};
  state.prisoners=[{id:"prisoner-record",capturedFromId:prisoner.id,character:prisoner,will:40,hunger:3}];
  E.adjustRelationship(state,prisoner.id,"player",{bond:70});
  assert.throws(()=>E.completeVassalRecruitment(state,prisoner.id),/Will must be completely broken/i);
  state.prisoners[0].will=0;
  const made=E.completeVassalRecruitment(state,prisoner.id);
  assert.equal(made.method,"human_bond");
  assert.equal(E.characterBaseHpFor(made),45);
  assert.throws(()=>E.completeVassalRecruitment(state,prisoner.id),/no longer available/i);
});

test("creature damage still resolves through the existing tactical damage path after HP recalculation",()=>{
  const state=stateFor("slime");
  E.summonUnit(state,"slime",1,{x:1,y:1},true);
  const unit=state.units[0],before=unit.hp,battle={turn:1,round:1,log:[]};
  E.resolveHumanDamage(battle,unit,3,"blunt","melee",null,null,null,state);
  assert.ok(unit.hp<before);
  assert.ok(unit.maxHp>=unit.hp);
});

test("format-v2 hydration recalculates creature max HP without erasing saved per-member damage",()=>{
  const state=stateFor("slime");
  E.summonUnit(state,"slime",2,{x:1,y:1},true);
  const unit=state.units[0],perMember=unit.unitMaxHp;
  unit.individualHp=[perMember-4,perMember];
  unit.hp=unit.individualHp.reduce((sum,value)=>sum+value,0);
  unit.maxHp=perMember*2;
  const parsed=JSON.parse(E.save(state));
  assert.equal(parsed.formatVersion,2);
  const loaded=E.load(parsed),restored=loaded.units.find(item=>item.unitKey==="slime");
  assert.equal(restored.unitMaxHp,perMember);
  assert.equal(restored.maxHp-restored.hp,4);
  assert.deepEqual(restored.individualHp,[perMember,perMember-4]);
  assert.equal(JSON.parse(E.save(loaded)).formatVersion,2);
});
