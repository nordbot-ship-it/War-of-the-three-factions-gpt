"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");

const parent=fs.readFileSync(require.resolve("../index.html"),"utf8");
const dungeon=fs.readFileSync(require.resolve("../dev.html"),"utf8");
const api=fs.readFileSync(require.resolve("../api/world-director.js"),"utf8");

test("Talk To The Evil God tab follows TEST and has a persistent chat/event-log view",()=>{
  const testTab=dungeon.indexOf('data-tab="test"');
  const godTab=dungeon.indexOf('data-tab="evilGod"');
  assert.ok(testTab>=0&&godTab>testTab);
  assert.match(dungeon,/evilGod:\['Talk To The Evil God'/);
  assert.match(dungeon,/function evilGod\(\)/);
  assert.match(dungeon,/id="evilGodChatHistory"/);
  assert.match(dungeon,/id="evilGodEventLog"/);
  assert.match(dungeon,/function titleCaseGodText/);
});

test("player messages use the world Dungeon Master endpoint and never the combat endpoint",()=>{
  const start=parent.indexOf("async function handleDungeonPlayerChatRequest");
  const end=parent.indexOf("function requestDungeonReady()",start);
  assert.ok(start>=0&&end>start);
  const handler=parent.slice(start,end);
  assert.match(handler,/fetch\('\/api\/world-director'/);
  assert.doesNotMatch(handler,/\/api\/dungeon-master/);
  assert.match(parent,/type:'dungeon-player-chat-request'/);
  assert.match(dungeon,/type:'dungeon-player-chat-request'/);
});

test("per-game god identity and all four gates are initialized and included in later world-DM contexts",()=>{
  assert.match(parent,/event:'player_chat_init'/);
  assert.match(parent,/applyInitialization\(state\.world,result/);
  assert.match(parent,/godName:state\.world\.dungeonMaster\.godName/);
  assert.match(parent,/favorThresholds:\.\.\.thresholds/);
  assert.match(parent,/ordinaryQuestions/);
  assert.match(parent,/favoredOne/);
  assert.match(parent,/specificActions/);
  assert.match(parent,/ultimateChaosChampion/);
  assert.match(api,/Never change or reselect them/);
  assert.match(parent,/playerChat:\{/);
  assert.match(parent,/world\.dungeonMaster\.playerChat\.favorThresholds/);
});

test("existing save snapshot includes world-owned god identity, gates, chat and event log",()=>{
  const start=parent.indexOf("function createSaveSnapshot()");
  const end=parent.indexOf("function requestSaveGame()",start);
  const save=parent.slice(start,end);
  assert.match(save,/world:state\.world\?JSON\.parse\(JSON\.stringify\(state\.world\)\)/);
  assert.match(dungeon,/type==='dungeon-player-chat-sync'/);
  assert.match(dungeon,/type==='dungeon-player-chat-response'/);
});
