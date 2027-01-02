"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const Chat=require("../dungeon-master-player-chat-system.js");

function initialization(name="N'Zoryth",thresholds={}){
  return {
    godName:name,
    favorThresholds:{
      ordinaryQuestions:27,
      favoredOne:58,
      specificActions:72,
      ultimateChaosChampion:94,
      ...thresholds
    }
  };
}

test("new game initialization persists an AI-selected name and four in-range favor gates",()=>{
  const world={};
  const applied=Chat.applyInitialization(world,initialization(),1,"init-request-1");
  assert.equal(applied.ok,true);
  assert.equal(applied.existing,false);
  assert.equal(world.dungeonMaster.godName,"N'Zoryth");
  assert.deepEqual(world.dungeonMaster.playerChat.favorThresholds,{
    ordinaryQuestions:27,favoredOne:58,specificActions:72,ultimateChaosChampion:94
  });
  assert.equal(world.dungeonMaster.playerChat.initialized,true);
  assert.match(world.dungeonMaster.playerChat.eventLog[0].message,/AI Agent Connected And Initialized/);
});

test("save reload reuses the saved name and thresholds while a different game can choose another set",()=>{
  const first={};
  Chat.applyInitialization(first,initialization("Vael'Mora"),1,"init-one");
  const restored=JSON.parse(JSON.stringify(first));
  const existing=Chat.ensure(restored);
  assert.equal(existing.initialized,true);
  const repeated=Chat.applyInitialization(restored,initialization("Different Name",{
    ordinaryQuestions:33,favoredOne:64,specificActions:80,ultimateChaosChampion:99
  }),10,"init-two");
  assert.equal(repeated.existing,true);
  assert.equal(restored.dungeonMaster.godName,"Vael'Mora");
  assert.deepEqual(restored.dungeonMaster.playerChat.favorThresholds,first.dungeonMaster.playerChat.favorThresholds);

  const otherGame={};
  Chat.applyInitialization(otherGame,initialization("Ash'Kar"),1,"init-three");
  assert.equal(otherGame.dungeonMaster.godName,"Ash'Kar");
  assert.notEqual(otherGame.dungeonMaster.godName,first.dungeonMaster.godName);
});

test("invalid names and out-of-range, non-integer or missing favor gates cannot initialize a save",()=>{
  for(const result of [
    initialization("X"),
    initialization("No Name", {ordinaryQuestions:19}),
    initialization("No Name", {favoredOne:66}),
    initialization("No Name", {specificActions:60.5}),
    initialization("No Name", {ultimateChaosChampion:101}),
    {godName:"No Gates",favorThresholds:{ordinaryQuestions:30}}
  ]){
    const world={};
    const applied=Chat.applyInitialization(world,result,1,"invalid-init");
    assert.equal(applied.ok,false);
    assert.equal(Chat.ensure(world).initialized,false);
  }
});

test("Title Case preserves contractions and capitalizes every word",()=>{
  assert.equal(Chat.titleCase("hmm why don't you find out for yourself"),"Hmm Why Don't You Find Out For Yourself");
  assert.equal(Chat.titleCase("the evil god's favor"),"The Evil God's Favor");
  assert.equal(Chat.titleCase("élan vital and chaos"),"Élan Vital And Chaos");
});

test("first successfully answered gameplay question grants exactly ten SP once",()=>{
  const world={};
  const player={sp:4};
  Chat.applyInitialization(world,initialization(),1,"init");
  const first=Chat.commitFirstGameplayGift(world,player,1,"free-question-1");
  assert.deepEqual({granted:first.granted,amount:first.amount},{granted:true,amount:10});
  assert.equal(player.sp,14);
  assert.equal(Chat.ensure(world).freeQuestion.used,true);
  const repeat=Chat.commitFirstGameplayGift(world,player,2,"free-question-1");
  assert.equal(repeat.granted,false);
  assert.equal(repeat.duplicate,true);
  assert.equal(player.sp,14);
});

test("saved thresholds independently gate later questions, specific actions and champion requests",()=>{
  const world={};
  Chat.applyInitialization(world,initialization(),1,"init");
  const gates=Chat.ensure(world).favorThresholds;
  assert.equal(Chat.canAskMore(world,gates.ordinaryQuestions-1),false);
  assert.equal(Chat.canAskMore(world,gates.ordinaryQuestions),true);
  assert.equal(Chat.canRequestSpecificAction(world,gates.specificActions-1),false);
  assert.equal(Chat.canRequestSpecificAction(world,gates.specificActions),true);
  assert.equal(Chat.canRequestUltimateChaosChampion(world,gates.ultimateChaosChampion-1),false);
  assert.equal(Chat.canRequestUltimateChaosChampion(world,gates.ultimateChaosChampion),true);
  assert.equal(Chat.updateMilestones(world,gates.favoredOne,4).favoredOneUnlocked,true);
  assert.equal(Chat.snapshot(world).favoredOne.unlocked,true);
});

test("provider unavailability is visible as the first exact event-log entry",()=>{
  const world={};
  Chat.ensure(world);
  Chat.markUnavailable(world,1,"Provider did not respond.","init-failed");
  assert.equal(Chat.ensure(world).eventLog[0].message,"AI Agent Unreachable");
});

test("chat history and behavior observations are bounded and persisted with the world",()=>{
  const world={};
  Chat.applyInitialization(world,initialization(),1,"init");
  for(let day=1;day<=150;day++){
    Chat.appendChatMessage(world,{speaker:"god",text:"the god remembers you"},day);
    Chat.recordBehavior(world,{kind:"player_action",source:"gameplay",summary:"The Player Completed An Action "+day},day);
  }
  const snapshot=Chat.snapshot(world);
  assert.equal(snapshot.chatHistory.length,100);
  assert.equal(snapshot.behaviorSignals.length,120);
  assert.equal(snapshot.chatHistory.at(-1).text,"The God Remembers You");
  const restored=JSON.parse(JSON.stringify(world));
  assert.equal(Chat.ensure(restored).chatHistory.length,100);
  assert.equal(Chat.ensure(restored).behaviorSignals.length,120);
});
