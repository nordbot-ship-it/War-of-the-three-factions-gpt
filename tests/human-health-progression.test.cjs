"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("../items.js");
window.GameSkillCatalogue={classes:{}};
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../engine.js");
require("../named-story-character-roster.js");
const E=window.GameEngine,R=window.GameNamedStoryCharacterRoster;
function human(overrides={}){return {id:"named-human",creatureDefinitionId:"human",race:"Human",species:"human",isAdventurer:true,isNamedAdventurer:true,level:1,className:"Mage",classRank:"F",rank:"F",overallRank:"F",statRanks:{Magic:"F",Mana:"F",Body:"F",Power:"F",Knowledge:"F"},statInvestment:{Magic:0,Mana:0,Body:0,Power:0,Knowledge:0},statProgress:{Magic:0,Mana:0,Body:0,Power:0,Knowledge:0},sp:0,baseMaxHp:45,maxHp:45,hp:45,status:"active",...overrides};}
test("human HP uses the approved Body, level, and Veterancy formula",()=>{const c=human({level:100});E.refreshHumanDerivedHp(c);assert.equal(E.humanMaxHpFor(c),232);assert.equal(c.baseMaxHp,232);assert.equal(c.maxHp,232);assert.equal(c.hp,232);c.statRanks.Body="E";c.veterancyRecord={stars:10};E.refreshHumanDerivedHp(c);assert.equal(c.maxHp,343);});
test("body-part absolute damage is preserved when human base HP grows",()=>{const c=human();E.refreshHumanDerivedHp(c);const torso=c.bodyParts.torso;torso.hp-=3;const missing=torso.maxHp-torso.hp;c.sp=1;E.investCharacterStat(c,"Body",1);assert.equal(c.bodyParts.torso.maxHp-c.bodyParts.torso.hp,missing);});
test("human HP recalculates after Body stat advancement and level-up",()=>{const c=human();E.refreshHumanDerivedHp(c);assert.equal(c.maxHp,34);c.sp=1;E.investCharacterStat(c,"Body",1);assert.equal(c.statRanks.Body,"E");assert.equal(c.maxHp,45);const l=human();E.refreshHumanDerivedHp(l);const before=l.maxHp;E.levelUpCharacter(l,{type:"adventurer"});assert.equal(l.level,2);assert.equal(l.maxHp,before+2);});
test("human HP recalculation preserves absolute missing HP and does not revive a defeated human",()=>{const c=human({level:100,maxHp:45,hp:30});E.refreshHumanDerivedHp(c);assert.equal(c.maxHp,232);assert.equal(c.hp,217);const dead=human({level:100,maxHp:45,hp:0,status:"defeated"});E.refreshHumanDerivedHp(dead);assert.equal(dead.hp,0);assert.equal(dead.status,"defeated");});
test("named level-100 raid snapshots use recalculated HP for actual damage resolution",()=>{const source=human({id:"vlad-test",storyCharacterKey:"vlad_soara",statRanks:{Magic:"F",Mana:"F",Body:"E",Power:"F",Knowledge:"F"},maxHp:45,hp:45});const registry={storyCharacters:{vlad_soara:"vlad-test"},adventurers:{"vlad-test":source},governmentHeads:{}};const [snapshot]=R.createRaidSnapshots(registry,100);assert.equal(snapshot.level,100);assert.equal(snapshot.maxHp,243);assert.equal(snapshot.hp,243);const battle={turn:1,round:1,log:[]};const before=snapshot.hp;E.resolveHumanDamage(battle,snapshot,10,"blunt","melee",0,0,null,null);assert.ok(snapshot.hp<before);assert.ok(snapshot.hp<=before-10);});
test("active combat progression sync carries recalculated human HP from the persistent named record",()=>{const bodyE={Magic:"F",Mana:"F",Body:"E",Power:"F",Knowledge:"F"};const source=human({id:"story-sync",storyCharacterKey:"vlad_soara",level:100,statRanks:bodyE,maxHp:243,baseMaxHp:243,hp:243});const combatant=human({id:"story-sync",level:1,statRanks:bodyE,maxHp:45,baseMaxHp:45,hp:37});const result=R.syncActiveCombatProgression({storyCharacters:{vlad_soara:"story-sync"},adventurers:{"story-sync":source},governmentHeads:{}},{active:true,enemies:[combatant]});assert.equal(result.updated,1);assert.equal(combatant.level,100);assert.equal(source.maxHp,243);assert.equal(combatant.maxHp,45,"active combat snapshot keeps its own max HP");assert.equal(combatant.hp,37,"active combat snapshot keeps its own current HP");});
test("normal save hydration recalculates existing named human HP without a save migration",()=>{const state=E.createInitialState({id:"human-hp-hydration-test",country:"Chaos",lat:0,lng:0});const source=human({id:"saved-named-human",storyCharacterKey:"vlad_soara",level:100,statRanks:{Magic:"F",Mana:"F",Body:"E",Power:"F",Knowledge:"F"},maxHp:45,baseMaxHp:45,hp:45});state.world=state.world||{};state.world.order=state.world.order||{};state.world.order.namedAdventurers=state.world.order.namedAdventurers||{};Object.assign(state.world.order.namedAdventurers,{initialized:true,storyCharacters:{vlad_soara:source.id},adventurers:{[source.id]:source},governmentHeads:{}});const loaded=E.load(state);const restored=loaded.world.order.namedAdventurers.adventurers[source.id];assert.equal(restored.maxHp,243);assert.equal(restored.hp,243);});

test("human HP recalculation preserves localized body-part injury ratios instead of inventing new injuries",()=>{
  const character=human();
  E.refreshHumanDerivedHp(character);
  const parts=E.initializeBodyParts(character);
  parts.torso.hp=Math.round(parts.torso.maxHp*.5);
  const beforeRatio=parts.torso.hp/parts.torso.maxHp;
  character.level=100;
  E.refreshHumanDerivedHp(character);
  const after=character.bodyParts.torso.hp/character.bodyParts.torso.maxHp;
  assert.ok(Math.abs(after-beforeRatio)<.02,"torso damage ratio remains stable when the HP pool scales");
  assert.ok(character.maxHp<character.baseMaxHp,"existing localized torso damage continues to reduce effective maximum HP");
});
