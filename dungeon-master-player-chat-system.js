(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DungeonMasterPlayerChatSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const VERSION=1,MAX_CHAT=100,MAX_EVENTS=240,MAX_REQUESTS=240;
  const FAVOR_RANGES=Object.freeze({
    ordinaryQuestions:Object.freeze([20,35]),
    favoredOne:Object.freeze([45,65]),
    specificActions:Object.freeze([60,85]),
    ultimateChaosChampion:Object.freeze([85,100])
  });
  const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const arr=value=>Array.isArray(value)?value:[];
  const int=(value,fallback=0)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback;
  const text=(value,max=2000)=>String(value??"").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const safeId=value=>/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,159}$/.test(String(value??""))?String(value):"";
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  function makeState(){
    return {
      version:VERSION,initialized:false,initializationStatus:"pending",
      favorThresholds:null,freeQuestion:{used:false,usedAtDay:null,requestId:null},
      firstGift:{granted:false,receiptKey:null,grantedAtDay:null},
      favoredOne:{unlocked:false,unlockedAtDay:null},
      ultimateChaosChampion:{requested:false,granted:false,grantedAtDay:null,requestId:null},
      chatHistory:[],eventLog:[],behaviorSignals:[],requests:{},lastRequestId:null
    };
  }
  function ensure(world){
    if(!world||typeof world!=="object")throw new TypeError("A saved world is required for the Evil God conversation.");
    const dm=obj(world.dungeonMaster);
    if(!world.dungeonMaster||typeof world.dungeonMaster!=="object"||Array.isArray(world.dungeonMaster))world.dungeonMaster=dm;
    dm.playerChat=obj(dm.playerChat);
    const state=dm.playerChat;
    state.version=VERSION;
    state.initialized=state.initialized===true&&isValidGodName(dm.godName)&&isValidFavorThresholds(state.favorThresholds);
    state.initializationStatus=["pending","unreachable","initialized"].includes(state.initializationStatus)?state.initializationStatus:(state.initialized?"initialized":"pending");
    state.freeQuestion=obj(state.freeQuestion);
    state.freeQuestion.used=state.freeQuestion.used===true;
    state.freeQuestion.usedAtDay=state.freeQuestion.usedAtDay==null?null:Math.max(1,int(state.freeQuestion.usedAtDay,1));
    state.freeQuestion.requestId=safeId(state.freeQuestion.requestId)||null;
    state.firstGift=obj(state.firstGift);
    state.firstGift.granted=state.firstGift.granted===true;
    state.firstGift.receiptKey=safeId(state.firstGift.receiptKey)||null;
    state.firstGift.grantedAtDay=state.firstGift.grantedAtDay==null?null:Math.max(1,int(state.firstGift.grantedAtDay,1));
    state.favoredOne=obj(state.favoredOne);
    state.favoredOne.unlocked=state.favoredOne.unlocked===true;
    state.favoredOne.unlockedAtDay=state.favoredOne.unlockedAtDay==null?null:Math.max(1,int(state.favoredOne.unlockedAtDay,1));
    state.ultimateChaosChampion=obj(state.ultimateChaosChampion);
    state.ultimateChaosChampion.requested=state.ultimateChaosChampion.requested===true;
    state.ultimateChaosChampion.granted=state.ultimateChaosChampion.granted===true;
    state.ultimateChaosChampion.grantedAtDay=state.ultimateChaosChampion.grantedAtDay==null?null:Math.max(1,int(state.ultimateChaosChampion.grantedAtDay,1));
    state.ultimateChaosChampion.requestId=safeId(state.ultimateChaosChampion.requestId)||null;
    state.chatHistory=arr(state.chatHistory).filter(item=>item&&typeof item==="object").slice(-MAX_CHAT);
    state.behaviorSignals=arr(state.behaviorSignals).filter(item=>item&&typeof item==="object").slice(-120);
    state.eventLog=arr(state.eventLog).filter(item=>item&&typeof item==="object").slice(-MAX_EVENTS);
    state.requests=obj(state.requests);
    for(const key of Object.keys(state.requests))if(!safeId(key))delete state.requests[key];
    const requestEntries=Object.entries(state.requests);
    if(requestEntries.length>MAX_REQUESTS){
      for(const [key] of requestEntries.slice(0,requestEntries.length-MAX_REQUESTS))delete state.requests[key];
    }
    state.lastRequestId=safeId(state.lastRequestId)||null;
    dm.playerChat=state;
    if(dm.godName!=null)dm.godName=text(dm.godName,48);
    return state;
  }
  function isValidGodName(value){
    const name=text(value,48);
    return name.length>=2&&name.length<=48&&/^[\p{L}][\p{L} '’-]*[\p{L}]$/u.test(name);
  }
  function isValidFavorThresholds(value){
    const gates=obj(value);
    return Object.entries(FAVOR_RANGES).every(([key,[min,max]])=>Number.isInteger(gates[key])&&gates[key]>=min&&gates[key]<=max);
  }
  function validateInitialization(result){
    const name=text(result?.godName,48),gates=obj(result?.favorThresholds);
    if(!isValidGodName(name)||!isValidFavorThresholds(gates))return {ok:false,reason:"invalid_initialization_contract"};
    return {ok:true,godName:name,favorThresholds:{
      ordinaryQuestions:gates.ordinaryQuestions,favoredOne:gates.favoredOne,
      specificActions:gates.specificActions,ultimateChaosChampion:gates.ultimateChaosChampion
    }};
  }
  function appendEvent(world,event,day=1){
    const state=ensure(world),kind=text(event?.kind||"event",48),message=text(event?.message||event?.text||kind,800);
    const requestId=safeId(event?.requestId)||null;
    const record={id:safeId(event?.id)||("dm-chat-event-"+(state.eventLog.length+1)+"-"+Math.max(1,int(day,1))),
      day:Math.max(1,int(day,1)),kind,message,requestId,actor:text(event?.actor||"Dungeon Master",40),
      status:text(event?.status||"info",32)};
    state.eventLog.push(record);
    if(state.eventLog.length>MAX_EVENTS)state.eventLog.splice(0,state.eventLog.length-MAX_EVENTS);
    return clone(record);
  }
  function applyInitialization(world,result,day=1,requestId=""){
    const state=ensure(world),validated=validateInitialization(result);
    if(!validated.ok)return validated;
    if(state.initialized&&isValidGodName(world.dungeonMaster.godName)&&isValidFavorThresholds(state.favorThresholds))
      return {ok:true,existing:true,godName:world.dungeonMaster.godName,favorThresholds:clone(state.favorThresholds)};
    world.dungeonMaster.godName=validated.godName;
    state.favorThresholds=validated.favorThresholds;
    state.initialized=true;state.initializationStatus="initialized";
    appendEvent(world,{kind:"initialization",actor:"AI Agent",status:"success",requestId,
      message:"AI Agent Connected And Initialized"},day);
    appendEvent(world,{kind:"god_identity_initialized",actor:"Dungeon Master",status:"info",requestId,
      message:"The God Has Chosen The Name "+validated.godName+" And Set This World's Favor Gates."},day);
    return {ok:true,existing:false,godName:validated.godName,favorThresholds:clone(validated.favorThresholds)};
  }
  function markUnavailable(world,day=1,reason="The World Dungeon Master Could Not Be Reached.",requestId=""){
    const state=ensure(world);
    state.initializationStatus=state.initialized?"initialized":"unreachable";
    appendEvent(world,{kind:"initialization",actor:"AI Agent",status:"error",requestId,
      message:state.eventLog.length===0?"AI Agent Unreachable":"AI Agent Unreachable. "+text(reason,500)},day);
    return {ok:false,reason:"world_director_unreachable"};
  }
  function titleCase(value){
    return text(value,2000).replace(/(^|[\s-])(\p{L})/gu,(_,boundary,letter)=>boundary+letter.toUpperCase());
  }
  function recordBehavior(world,signal,day=1){
    const state=ensure(world),kind=text(signal?.kind||signal?.type||"player_activity",48);
    const description=text(signal?.summary||signal?.description||signal?.reason||"",360);
    if(!description)return {recorded:false,reason:"behavior_summary_required"};
    const record={
      id:safeId(signal?.id)||("dm-behavior-"+(state.behaviorSignals.length+1)+"-"+Math.max(1,int(day,1))),
      day:Math.max(1,int(day,1)),kind,summary:description,
      source:text(signal?.source||"player_gameplay",48),
      targetId:safeId(signal?.targetId)||null,
      significance:Math.max(1,Math.min(5,int(signal?.significance,1)))
    };
    state.behaviorSignals.push(record);
    if(state.behaviorSignals.length>120)state.behaviorSignals.splice(0,state.behaviorSignals.length-120);
    return {recorded:true,record:clone(record)};
  }
  function appendChatMessage(world,message,day=1){
    const state=ensure(world),speaker=message?.speaker==="player"?"player":"god";
    const record={id:safeId(message?.id)||("dm-chat-"+(state.chatHistory.length+1)+"-"+Math.max(1,int(day,1))),
      day:Math.max(1,int(day,1)),speaker,
      text:speaker==="god"?titleCase(message?.text):text(message?.text,1200),
      kind:text(message?.kind||"conversation",40),requestId:safeId(message?.requestId)||null};
    state.chatHistory.push(record);
    if(state.chatHistory.length>MAX_CHAT)state.chatHistory.splice(0,state.chatHistory.length-MAX_CHAT);
    return clone(record);
  }
  function appendPlayerMessage(world,message,day=1,requestId=""){
    const state=ensure(world);
    const existing=state.chatHistory.find(item=>item.speaker==="player"&&item.requestId===requestId);
    if(existing)return clone(existing);
    return appendChatMessage(world,{speaker:"player",text:message,kind:"question",requestId},day);
  }
  function recordRequest(world,requestId,day,message){
    const state=ensure(world),key=safeId(requestId);
    if(!key)return {ok:false,reason:"invalid_request_id"};
    if(state.requests[key])return {ok:false,duplicate:true,record:clone(state.requests[key])};
    state.requests[key]={day:Math.max(1,int(day,1)),message:text(message,1200),status:"pending"};
    state.lastRequestId=key;
    return {ok:true};
  }
  function finishRequest(world,requestId,details={}){
    const state=ensure(world),key=safeId(requestId),record=state.requests[key];
    if(!record)return {ok:false,reason:"request_not_found"};
    if(record.status!=="pending")return {ok:false,duplicate:true,record:clone(record)};
    record.status=text(details.status||"completed",32);
    record.classification=text(details.classification||"other",40);
    record.reply=text(details.reply||"",2000);
    record.completedAtDay=Math.max(1,int(details.day,record.day));
    record.actionStatus=text(details.actionStatus||"",40)||null;
    return {ok:true,record:clone(record)};
  }
  function getThreshold(world,key){
    const state=ensure(world);
    return state.favorThresholds?.[key]??null;
  }
  function getFavor(world,dmSystem,engineState){
    try{return Math.max(0,Math.min(100,Math.floor(Number(dmSystem?.getFavor?.(world,"character","player")??50))));}
    catch(_){return 50;}
  }
  function updateMilestones(world,favor,day=1){
    const state=ensure(world),value=Math.max(0,Math.min(100,int(favor)));
    if(!state.favoredOne.unlocked&&state.favorThresholds&&value>=state.favorThresholds.favoredOne){
      state.favoredOne.unlocked=true;state.favoredOne.unlockedAtDay=Math.max(1,int(day,1));
      appendEvent(world,{kind:"favor_milestone",status:"success",message:"The God Recognizes You As His Favored One."},day);
      return {favoredOneUnlocked:true};
    }
    return {favoredOneUnlocked:false};
  }
  function canAskMore(world,favor){
    const state=ensure(world),threshold=state.favorThresholds?.ordinaryQuestions;
    return Number.isInteger(threshold)&&Number(favor)>=threshold;
  }
  function canRequestSpecificAction(world,favor){
    const state=ensure(world),threshold=state.favorThresholds?.specificActions;
    return Number.isInteger(threshold)&&Number(favor)>=threshold;
  }
  function canRequestUltimateChaosChampion(world,favor){
    const state=ensure(world),threshold=state.favorThresholds?.ultimateChaosChampion;
    return Number.isInteger(threshold)&&Number(favor)>=threshold;
  }
  function commitFirstGameplayGift(world,player,day=1,requestId=""){
    const state=ensure(world);
    if(state.firstGift.granted)return {granted:false,duplicate:true,amount:0};
    if(!player||typeof player!=="object")return {granted:false,reason:"player_wallet_unavailable",amount:0};
    const receiptKey="evil-god-first-gameplay-answer";
    player.sp=Math.max(0,int(player.sp))+10;
    state.firstGift={granted:true,receiptKey,grantedAtDay:Math.max(1,int(day,1))};
    state.freeQuestion={used:true,usedAtDay:Math.max(1,int(day,1)),requestId:safeId(requestId)||null};
    appendEvent(world,{kind:"reward",status:"success",requestId,
      message:"The God Granted The Player 10 SP For Their First Answered Gameplay Question."},day);
    return {granted:true,amount:10,receiptKey};
  }
  function markFreeQuestionUsed(world,day=1,requestId=""){
    const state=ensure(world);
    if(state.freeQuestion.used)return {used:false,duplicate:true};
    state.freeQuestion={used:true,usedAtDay:Math.max(1,int(day,1)),requestId:safeId(requestId)||null};
    return {used:true};
  }
  function grantUltimateChaosChampion(world,day=1,requestId=""){
    const state=ensure(world);
    if(state.ultimateChaosChampion.granted)return {granted:false,duplicate:true};
    state.ultimateChaosChampion={requested:true,granted:true,grantedAtDay:Math.max(1,int(day,1)),requestId:safeId(requestId)||null};
    appendEvent(world,{kind:"champion",status:"success",requestId,
      message:"The God Recognized The Player As His Ultimate Chaos Champion."},day);
    return {granted:true};
  }
  function snapshot(world){
    const state=ensure(world);
    return {
      godName:text(world.dungeonMaster?.godName,48)||null,
      initialized:state.initialized,initializationStatus:state.initializationStatus,
      favorThresholds:clone(state.favorThresholds),freeQuestion:clone(state.freeQuestion),
      firstGift:clone(state.firstGift),favoredOne:clone(state.favoredOne),
      ultimateChaosChampion:clone(state.ultimateChaosChampion),
      chatHistory:clone(state.chatHistory),eventLog:clone(state.eventLog)
    };
  }
  return Object.freeze({
    VERSION,FAVOR_RANGES,ensure,isValidGodName,isValidFavorThresholds,validateInitialization,
    appendEvent,applyInitialization,markUnavailable,titleCase,appendChatMessage,appendPlayerMessage,recordBehavior,
    recordRequest,finishRequest,getThreshold,getFavor,updateMilestones,canAskMore,
    canRequestSpecificAction,canRequestUltimateChaosChampion,commitFirstGameplayGift,
    markFreeQuestionUsed,grantUltimateChaosChampion,snapshot
  });
});
