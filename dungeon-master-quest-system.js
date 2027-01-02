(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DungeonMasterQuestSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const MAX_QUESTS=120,MAX_STAGES=8,MAX_PARTICIPANTS=6,MAX_DAYS=730;
  const QUEST_STATUSES=new Set(["active","completed","failed","cancelled"]);
  const CONDITION_TYPES=new Set(["party_arrived","event_resolved","objective_completed","character_level","day_reached"]);
  const REWARD_TYPES=new Set(["currency","item","xp"]);
  const RESOLVABLE_EVENT_EFFECTS=new Set(["population_disaster","population_migration","treasure_discovery"]);
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const arr=value=>Array.isArray(value)?value:[];
  const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const text=(value,max=240)=>String(value??"").replace(/[\x00-\x1f\x7f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const id=(value,max=120)=>/^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/.test(String(value??""))?String(value):"";
  const int=(value,fallback=0)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const publicSafe=value=>!!root.DungeonMasterPublicText?.isSafe?.(value);
  function ensure(world){
    if(!world||typeof world!=="object")throw new TypeError("A world object is required for Dungeon Master quests.");
    const dm=obj(world.dungeonMaster);
    if(!world.dungeonMaster||typeof world.dungeonMaster!=="object"||Array.isArray(world.dungeonMaster))world.dungeonMaster=dm;
    const root=obj(dm.quests);
    root.version=1;
    root.nextId=Math.max(1,int(root.nextId,1));
    root.records=arr(root.records).filter(q=>q&&typeof q==="object").slice(-MAX_QUESTS);
    root.idempotency=obj(root.idempotency);
    root.rewardReceipts=obj(root.rewardReceipts);
    root.history=arr(root.history).slice(-240);
    dm.quests=root;
    return root;
  }
  function registry(engineState){return engineState?.world?.order?.namedAdventurers||engineState?.world?.order?.namedAdventurers||{};}
  function resolveCharacter(engineState,world,characterId){
    const idValue=String(characterId||"");
    if(idValue==="player")return engineState?.player||null;
    const local=[...(engineState?.units||[]),...(engineState?.vassals||[])].find(v=>String(v?.id||"")===idValue);
    if(local)return local;
    const r=registry(engineState);
    return r.adventurers?.[idValue]||r.governmentHeads?.[idValue]||
      (world?.expeditions?.scheduler?.rivalDemonLords||[]).find(v=>String(v?.id||"")===idValue)||null;
  }
  function isLive(record){
    if(!record)return false;
    const status=String(record.status||"active").toLowerCase();
    return !["dead","defeated","captured","retired","absorbed","surrendered","inactive","disbanded","dissolved"].includes(status)&&
      Number(record.hp??1)>0;
  }
  function allowedParticipants(world,engineState,day){
    const characters=new Set(["player"]),parties=new Set();
    const r=registry(engineState);
    for(const [storyKey,characterId] of Object.entries(r.storyCharacters||{})){
      const c=r.adventurers?.[String(characterId)]||r.governmentHeads?.[String(characterId)];
      if(c&&String(c.storyCharacterKey||"")===storyKey&&isLive(c))characters.add(String(characterId));
    }
    for(const interest of arr(world?.dungeonMaster?.interests)){
      if(interest.status!=="active"||(interest.expiresDay!=null&&day>Number(interest.expiresDay)))continue;
      const targetType=interest.targetType==="party"?"party":"character",targetId=id(interest.targetId);
      if(!targetId)continue;
      if(targetType==="party"){
        const p=r.parties?.[targetId];
        if(p&&isLive(p))parties.add(targetId);
      }else if(isLive(resolveCharacter(engineState,world,targetId)))characters.add(targetId);
    }
    if(!isLive(engineState?.player))characters.delete("player");
    return {characters,parties};
  }
  function validateParticipants(world,engineState,participants,day){
    if(!Array.isArray(participants)||!participants.length||participants.length>MAX_PARTICIPANTS)return {ok:false,reason:"invalid_participants"};
    const allowed=allowedParticipants(world,engineState,day),clean=[],seen=new Set();
    for(const participant of participants){
      const type=participant?.type==="party"?"party":"character",targetId=id(participant?.id);
      if(!targetId||seen.has(type+":"+targetId))return {ok:false,reason:"invalid_or_duplicate_participant"};
      const record=type==="party"?registry(engineState).parties?.[targetId]:resolveCharacter(engineState,world,targetId);
      if(!isLive(record)||(type==="party"?!allowed.parties.has(targetId):!allowed.characters.has(targetId)))
        return {ok:false,reason:"participant_not_eligible_or_not_alive"};
      seen.add(type+":"+targetId);clean.push({type,id:targetId});
    }
    return {ok:true,participants:clean};
  }
  function validateCondition(condition,questParticipants,world,day){
    const c=obj(condition),type=text(c.type,40),now=Math.max(1,int(day,1));
    if(!CONDITION_TYPES.has(type))return {ok:false,reason:"unsupported_stage_condition"};
    if(type==="party_arrived"){
      const partyId=id(c.partyId),tileId=id(c.tileId);
      if(!partyId||!tileId||!questParticipants.some(p=>p.type==="party"&&p.id===partyId))return {ok:false,reason:"invalid_arrival_condition"};
      return {ok:true,value:{type,partyId,tileId}};
    }
    if(type==="event_resolved"){
      const eventId=id(c.eventId);
      if(!eventId)return {ok:false,reason:"invalid_event_condition"};
      const event=arr(world?.dungeonMaster?.events).find(item=>item&&String(item.id||"")===eventId);
      if(!event)return {ok:false,reason:"event_condition_reference_not_found"};
      if(!RESOLVABLE_EVENT_EFFECTS.has(String(event.effects?.type||"")))
        return {ok:false,reason:"event_condition_reference_not_resolvable"};
      const status=String(event.status||"");
      if(status==="resolved"){
        if(event.effectResolved!==true)return {ok:false,reason:"event_condition_reference_stale"};
      }else if(status==="pending_resolution"){
        if(now>int(event.endDay,0))return {ok:false,reason:"event_condition_reference_stale"};
      }else return {ok:false,reason:"event_condition_reference_stale"};
      return {ok:true,value:{type,eventId}};
    }
    if(type==="objective_completed"){
      const objectiveId=id(c.objectiveId);
      if(!objectiveId)return {ok:false,reason:"invalid_objective_condition"};
      const objective=arr(world?.dungeonMaster?.objectives).find(item=>item&&String(item.id||"")===objectiveId);
      if(!objective)return {ok:false,reason:"objective_condition_reference_not_found"};
      const status=String(objective.status||"");
      if(status==="active"){
        if(objective.expiresDay!=null&&now>int(objective.expiresDay,0))
          return {ok:false,reason:"objective_condition_reference_stale"};
      }else if(status!=="completed")return {ok:false,reason:"objective_condition_reference_stale"};
      return {ok:true,value:{type,objectiveId}};
    }
    if(type==="character_level"){
      const characterId=id(c.characterId),minimumLevel=int(c.minimumLevel,0);
      if(!characterId||minimumLevel<1||minimumLevel>100||!questParticipants.some(p=>p.type==="character"&&p.id===characterId))
        return {ok:false,reason:"invalid_character_level_condition"};
      return {ok:true,value:{type,characterId,minimumLevel}};
    }
    const targetDay=int(c.day,0);
    return targetDay>0?{ok:true,value:{type,day:targetDay}}:{ok:false,reason:"invalid_day_condition"};
  }
  function validateQuestConditions(world,quest,day,stageIds=null){
    const allowed=stageIds?new Set(stageIds.map(String)):null;
    for(const stage of arr(quest?.stages)){
      if(allowed&&!allowed.has(String(stage?.id||"")))continue;
      const result=validateCondition(stage?.condition,arr(quest?.participants),world,day);
      if(!result.ok)return {ok:false,reason:result.reason,stageId:stage?.id||null};
    }
    return {ok:true};
  }
  function validateReward(reward,participants,options={}){
    if(reward==null)return {ok:true,value:null};
    const r=obj(reward),type=text(r.type,24);
    if(!REWARD_TYPES.has(type))return {ok:false,reason:"unsupported_reward_type"};
    if(type==="currency"){
      const recipientType="player",recipientId="player";
      const gold=int(r.gold,0),silver=int(r.silver,0),copper=int(r.copper,0);
      if(r.recipientType&&r.recipientType!=="player"||r.recipientId&&r.recipientId!=="player"||
        gold<0||gold>1000||silver<0||silver>99999||copper<0||copper>999999)
        return {ok:false,reason:"invalid_currency_reward"};
      return {ok:true,value:{type,recipientType,recipientId,gold,silver,copper}};
    }
    if(type==="item"){
      const itemId=id(r.itemId),count=int(r.count,1);
      if(!itemId||count<1||count>10||r.recipientType&&r.recipientType!=="player"||
        typeof options.getItem!=="function"||!options.getItem(itemId))
        return {ok:false,reason:"invalid_item_reward_or_missing_catalogue_item"};
      return {ok:true,value:{type,itemId,count,recipientType:"player",recipientId:"player"}};
    }
    const targetId=id(r.targetId),amount=int(r.amount,0);
    if(!targetId||amount<1||amount>100000||!participants.some(p=>p.type==="character"&&p.id===targetId))
      return {ok:false,reason:"invalid_xp_reward"};
    return {ok:true,value:{type,targetId,amount}};
  }
  function applyAction(world,engineState,action,day,options={}){
    const root=ensure(world),now=Math.max(1,int(day,1)),type=text(action?.type,40),reason=text(action?.reason||action?.summary,240);
    const actionKey=id(action?.idempotencyKey,180);
    if(!actionKey)return {accepted:false,reason:"idempotency_key_required"};
    if(root.idempotency[actionKey])return {accepted:false,reason:"duplicate_idempotency_key"};
    const commit=(record)=>{
      root.idempotency[actionKey]={day:now,questId:record?.id||null,type};
      const entry={day:now,type,questId:record?.id||null,reason:reason||type};
      root.history.push(entry);if(root.history.length>240)root.history.splice(0,root.history.length-240);
      return {accepted:true,type,questId:record?.id||null};
    };
    if(type==="quest_create"){
      const questId=id(action.questId,140),title=text(action.title,100),publicBrief=text(action.publicBrief,500),
        hiddenTruth=text(action.hiddenTruth,700),startDay=int(action.startDay,now),deadlineDay=int(action.deadlineDay,now+90);
      if(!questId||!title||!publicBrief||!hiddenTruth||startDay<now||deadlineDay<startDay||deadlineDay>now+MAX_DAYS)
        return {accepted:false,reason:"invalid_quest_identity_or_lifetime"};
      if(root.records.some(q=>q.id===questId))return {accepted:false,reason:"quest_id_already_exists"};
      if(root.records.filter(q=>q.status==="active").length>=MAX_QUESTS)return {accepted:false,reason:"quest_capacity_reached"};
      const participantResult=validateParticipants(world,engineState,action.participants,now);
      if(!participantResult.ok)return {accepted:false,reason:participantResult.reason};
      const stages=arr(action.stages);
      if(stages.length<1||stages.length>MAX_STAGES)return {accepted:false,reason:"quest_stage_count_out_of_range"};
      const stageIds=new Set(),normalized=[];
      for(let index=0;index<stages.length;index++){
        const source=obj(stages[index]),stageId=id(source.id,80),stageTitle=text(source.title,90),
          publicObjective=text(source.publicObjective,360),hiddenObjective=text(source.hiddenObjective,360);
        if(!stageId||stageIds.has(stageId)||!stageTitle||!publicObjective||!hiddenObjective)
          return {accepted:false,reason:"invalid_quest_stage"};
        if(!publicSafe(title)||!publicSafe(publicBrief)||!publicSafe(stageTitle)||!publicSafe(publicObjective)||
          !publicSafe(action.delivery?.publicText||publicBrief))
          return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_quest_text"};
        const condition=validateCondition(source.condition,participantResult.participants,world,now);
        if(!condition.ok)return {accepted:false,reason:condition.reason};
        const nextStageId=Object.prototype.hasOwnProperty.call(source,"nextStageId")
          ?(source.nextStageId===null?null:id(source.nextStageId,80))
          :(stages[index+1]?.id||null);
        stageIds.add(stageId);
        normalized.push({id:stageId,title:stageTitle,publicObjective,hiddenObjective,condition:condition.value,
          nextStageId:nextStageId||null,status:index===0?"active":"locked",startedDay:index===0?now:null,completedDay:null});
      }
      if(normalized.some(stage=>stage.nextStageId&&!stages.some(candidate=>String(candidate.id)===stage.nextStageId)))
        return {accepted:false,reason:"quest_stage_transition_target_missing"};
      const reached=new Set();let cursor=normalized[0]?.id||null;
      while(cursor){
        if(reached.has(cursor))return {accepted:false,reason:"quest_stage_cycle_detected"};
        reached.add(cursor);cursor=normalized.find(stage=>stage.id===cursor)?.nextStageId||null;
      }
      if(reached.size!==normalized.length)return {accepted:false,reason:"quest_contains_unreachable_stage"};
      const reward=validateReward(action.reward,participantResult.participants,options);
      if(!reward.ok)return {accepted:false,reason:reward.reason};
      const quest={id:questId,title,publicBrief,hiddenTruth,participants:participantResult.participants,
        startDay,deadlineDay,status:"active",stages:normalized,activeStageId:normalized[0].id,
        reward:reward.value,rewardStatus:"none",createdDay:now,updatedDay:now,source:"world_director",
        delivery:{method:text(action.delivery?.method||"divine_sign",32),publicText:text(action.delivery?.publicText||publicBrief,360)},
        branchHistory:[],resolution:null};
      root.records.push(quest);
      return commit(quest);
    }
    if(type==="quest_update"){
      const questId=id(action.questId,140),quest=root.records.find(q=>q.id===questId&&q.status==="active");
      if(!quest)return {accepted:false,reason:"active_quest_not_found"};
      const prerequisites=validateQuestConditions(world,quest,now);
      if(!prerequisites.ok)return {accepted:false,reason:prerequisites.reason,stageId:prerequisites.stageId};
      const updates=obj(action.updates);
      if(updates.publicBrief!==undefined){const value=text(updates.publicBrief,500);if(!value)return {accepted:false,reason:"empty_public_brief"};if(!publicSafe(value))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_quest_text"};quest.publicBrief=value;}
      if(updates.deadlineDay!==undefined){
        const deadline=int(updates.deadlineDay,0);
        if(deadline<now||deadline>quest.startDay+MAX_DAYS)return {accepted:false,reason:"invalid_quest_deadline"};
        quest.deadlineDay=deadline;
      }
      if(updates.deliveryText!==undefined){const value=text(updates.deliveryText,360);if(!value)return {accepted:false,reason:"empty_delivery_text"};if(!publicSafe(value))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_quest_text"};quest.delivery.publicText=value;}
      quest.updatedDay=now;
      return commit(quest);
    }
    if(type==="quest_branch"){
      const questId=id(action.questId,140),quest=root.records.find(q=>q.id===questId&&q.status==="active");
      if(!quest)return {accepted:false,reason:"active_quest_not_found"};
      const stage=quest.stages.find(s=>s.id===quest.activeStageId),nextStageId=id(action.nextStageId,80);
      if(!stage||!nextStageId||!quest.stages.some(s=>s.id===nextStageId&&s.status==="locked"))
        return {accepted:false,reason:"invalid_branch_target"};
      let cursor=nextStageId,seen=new Set();
      while(cursor){
        if(cursor===stage.id||seen.has(cursor))return {accepted:false,reason:"quest_branch_would_create_cycle"};
        seen.add(cursor);
        cursor=quest.stages.find(candidate=>candidate.id===cursor)?.nextStageId||null;
      }
      const branchPath=[];
      let pathCursor=nextStageId,pathSeen=new Set();
      while(pathCursor){
        if(pathSeen.has(pathCursor))return {accepted:false,reason:"quest_branch_would_create_cycle"};
        pathSeen.add(pathCursor);
        const pathStage=quest.stages.find(candidate=>candidate.id===pathCursor);
        if(!pathStage)return {accepted:false,reason:"quest_branch_target_missing"};
        branchPath.push(pathStage.id);
        pathCursor=pathStage.nextStageId||null;
      }
      const currentCondition=validateCondition(stage.condition,quest.participants,world,now);
      if(!currentCondition.ok)return {accepted:false,reason:currentCondition.reason,stageId:stage.id};
      const branchConditions=validateQuestConditions(world,quest,now,branchPath);
      if(!branchConditions.ok)return {accepted:false,reason:branchConditions.reason,stageId:branchConditions.stageId};
      const prior=stage.nextStageId;
      stage.nextStageId=nextStageId;
      quest.branchHistory.push({day:now,fromStageId:stage.id,oldNextStageId:prior,newNextStageId:nextStageId,reason});
      quest.updatedDay=now;
      return commit(quest);
    }
    if(type==="quest_cancel"){
      const questId=id(action.questId,140),quest=root.records.find(q=>q.id===questId&&q.status==="active");
      if(!quest||!reason)return {accepted:false,reason:"active_quest_not_found_or_missing_reason"};
      quest.status="cancelled";quest.resolution={day:now,reason};quest.updatedDay=now;
      return commit(quest);
    }
    return {accepted:false,reason:"unsupported_quest_action"};
  }
  function evaluateCondition(world,engineState,condition,day){
    const c=condition||{};
    if(c.type==="party_arrived"){
      const expedition=Object.values(obj(world?.expeditions?.parties)).find(p=>
        String(p?.partyId||"")===String(c.partyId)&&p.status==="arrived"&&
        String(p.currentTileId||"")===String(c.tileId)&&String(p.missionStatus||"")!=="returned");
      return !!expedition;
    }
    if(c.type==="event_resolved"){
      return arr(world?.dungeonMaster?.events).some(e=>e.id===c.eventId&&e.status==="resolved"&&e.effectResolved===true);
    }
    if(c.type==="objective_completed"){
      return arr(world?.dungeonMaster?.objectives).some(o=>o.id===c.objectiveId&&o.status==="completed");
    }
    if(c.type==="character_level"){
      const character=resolveCharacter(engineState,world,c.characterId);
      return isLive(character)&&int(character.level,1)>=int(c.minimumLevel,1);
    }
    if(c.type==="day_reached")return day>=int(c.day,Infinity);
    return false;
  }
  function publicQuest(quest){
    return {id:quest.id,title:quest.title,publicBrief:quest.publicBrief,startDay:quest.startDay,deadlineDay:quest.deadlineDay,
      status:quest.status,activeStageId:quest.activeStageId,participants:clone(quest.participants),
      stages:quest.stages.map(stage=>({id:stage.id,title:stage.title,publicObjective:stage.publicObjective,status:stage.status})),
      delivery:clone(quest.delivery),resolution:clone(quest.resolution)};
  }
  function tick(world,engineState,day,options={}){
    const root=ensure(world),now=Math.max(1,int(day,1)),results=[];
    for(const quest of root.records){
      if(quest.status!=="active")continue;
      if(now>quest.deadlineDay){
        quest.status="failed";quest.resolution={day:now,reason:"deadline_expired"};quest.updatedDay=now;
        results.push({questId:quest.id,status:"failed"});continue;
      }
      const stage=quest.stages.find(s=>s.id===quest.activeStageId);
      if(!stage||stage.status!=="active")continue;
      if(!evaluateCondition(world,engineState,stage.condition,now))continue;
      stage.status="completed";stage.completedDay=now;
      const nextId=stage.nextStageId, next=nextId?quest.stages.find(s=>s.id===nextId):null;
      if(next){
        if(next.status!=="locked"){quest.status="failed";quest.resolution={day:now,reason:"invalid_stage_transition"};}
        else{next.status="active";next.startedDay=now;quest.activeStageId=next.id;}
      }else{
        quest.status="completed";quest.resolution={day:now,reason:"all_stages_verified"};
        if(quest.reward){quest.rewardStatus="pending";}
      }
      quest.updatedDay=now;results.push({questId:quest.id,status:quest.status,completedStageId:stage.id});
      if(quest.status==="completed"){
        const playerParticipated=arr(quest.participants).some(participant=>
          participant?.type==="character"&&String(participant.id||"")==="player"
        );
        const favorReceiptKey=quest.id+":player-favor";
        const chat=globalThis.DungeonMasterPlayerChatSystem;
        chat?.appendEvent?.(world,{kind:"quest_completion",actor:"Dungeon Master",status:"success",
          message:"The Dungeon Master Quest \""+text(quest.title,100)+"\" Was Completed And Verified."},now);
        if(playerParticipated&&!root.rewardReceipts[favorReceiptKey]){
          const favorResult=globalThis.DungeonMasterSystem?.adjustFavor?.(
            world,"character","player",10,now,
            "The Player Completed A Verified Dungeon Master Quest.",
            favorReceiptKey
          );
          if(favorResult?.ok){
            root.rewardReceipts[favorReceiptKey]={day:now,type:"player_favor",delta:favorResult.receipt?.delta||10,receipt:clone(favorResult.receipt||{})};
            results.push({questId:quest.id,status:"player_favor_rewarded",favorDelta:favorResult.receipt?.delta||10});
          }
        }
      }
    }
    for(const quest of root.records.filter(q=>q.status==="completed"&&q.rewardStatus==="pending")){
      if(typeof options.grantReward!=="function")continue;
      const receiptKey=quest.id+":reward";
      if(root.rewardReceipts[receiptKey]){quest.rewardStatus="granted";continue;}
      try{
        const granted=options.grantReward(clone(quest.reward),receiptKey,quest);
        if(granted?.ok===true){
          root.rewardReceipts[receiptKey]={day:now,receipt:clone(granted.receipt||{})};
          quest.rewardStatus="granted";quest.rewardGrantedDay=now;
          results.push({questId:quest.id,status:"reward_granted"});
        }
      }catch(_){/* A later deterministic tick retries the same idempotency key. */}
    }
    root.records=root.records.slice(-MAX_QUESTS);
    return {processed:true,day:now,results};
  }
  function getQuest(world,questId){return clone(ensure(world).records.find(q=>q.id===String(questId||""))||null);}
  function getPublicQuests(world){return ensure(world).records.filter(q=>q.status==="active"||q.status==="completed"||q.status==="failed").map(publicQuest);}
  function getDirectorContext(world,day){return ensure(world).records.filter(q=>q.status==="active").map(q=>clone(q));}
  return Object.freeze({VERSION:1,MAX_STAGES,ensure,applyAction,tick,evaluateCondition,publicQuest,getQuest,getPublicQuests,getDirectorContext,allowedParticipants});
});
