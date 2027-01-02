(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DungeonMasterAgentSystem=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const MAX_EFFECTS=120,MAX_AGENTS=80,MAX_DIRECTIVES=80,MAX_DURATION=90;
  const PROFILES=Object.freeze({
    power_blessing_minor:{power:1.10,defense:1,description:"A modest divine increase to world-battle power."},
    power_blessing_major:{power:1.20,defense:1,description:"A major temporary increase to world-battle power."},
    protection_ward_minor:{power:1,defense:1.12,description:"A modest protective ward for world battles."},
    protection_ward_major:{power:1,defense:1.22,description:"A major protective ward for world battles."},
    battle_curse_minor:{power:.90,defense:1,description:"A modest temporary weakening in world battles."},
    battle_curse_major:{power:.80,defense:1,description:"A major temporary weakening in world battles."},
    vulnerability_curse_minor:{power:1,defense:.90,description:"A temporary reduction to defensive world-battle strength."},
    vulnerability_curse_major:{power:1,defense:.80,description:"A major temporary reduction to defensive world-battle strength."}
  });
  const AGENT_KINDS=new Set(["messenger","merchant","champion","avatar","raiding_party"]);
  const POLITICAL_ACTIONS=new Set(["request_protection","covert_trade","trade_agreement","open_borders","cultural_exchange","mutual_assistance","protection_pact","intelligence_supplier","vassalage"]);
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const arr=value=>Array.isArray(value)?value:[];
  const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const txt=(value,max=240)=>String(value??"").replace(/[\x00-\x1f\x7f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const id=value=>/^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/.test(String(value??""))?String(value):"";
  const int=(value,fallback=0)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const publicSafe=value=>!!root.DungeonMasterPublicText?.isSafe?.(value);
  function ensure(world){
    if(!world||typeof world!=="object")throw new TypeError("A world object is required for divine agents.");
    const dm=obj(world.dungeonMaster);
    if(!world.dungeonMaster||typeof world.dungeonMaster!=="object"||Array.isArray(world.dungeonMaster))world.dungeonMaster=dm;
    const state=obj(dm.agents);
    state.version=1;
    state.effects=arr(state.effects).filter(e=>e&&typeof e==="object").slice(-MAX_EFFECTS);
    state.records=arr(state.records).filter(a=>a&&typeof a==="object").slice(-MAX_AGENTS);
    state.directives=arr(state.directives).filter(d=>d&&typeof d==="object").slice(-MAX_DIRECTIVES);
    state.prophecies=arr(state.prophecies).filter(p=>p&&typeof p==="object").slice(-80);
    state.idempotency=obj(state.idempotency);
    state.history=arr(state.history).slice(-240);
    dm.agents=state;
    return state;
  }
  function tileExists(world,tileId){
    const key=String(tileId||"");
    return !!key&&(Object.prototype.hasOwnProperty.call(obj(world?.tileSets),key)||
      Object.prototype.hasOwnProperty.call(obj(world?.owners),key)||
      Object.prototype.hasOwnProperty.call(obj(world?.countries?.territoryCountry),key));
  }
  function activeEvent(world,eventId,day){
    return arr(world?.dungeonMaster?.events).find(e=>e.id===String(eventId||"")&&
      ["active","scheduled"].includes(e.status)&&day>=Number(e.startDay||1)&&day<=Number(e.endDay||day))||null;
  }
  function eligible(world,engineState,targetType,targetId,day){
    const Quest=root.DungeonMasterQuestSystem,Story=root.DungeonMasterStorySystem;
    if(targetType==="territory")return tileExists(world,targetId);
    if(targetType==="character")return !!(Quest?.allowedParticipants(world,engineState,day).characters.has(String(targetId)));
    if(targetType==="party")return !!(Story?.allowedParticipants(world,engineState,day).parties.has(String(targetId)));
    if(targetType==="dungeon")return arr(world?.expeditions?.scheduler?.dungeonSites).some(s=>String(s.id)===String(targetId));
    return false;
  }
  function validateDuration(day,endDay){
    const end=int(endDay,0);
    return end>=day&&end<=day+MAX_DURATION?end:null;
  }
  function finalizeAgentTermination(agent,day,status,reason){
    agent.status=status==="expired"?"expired":"ended";agent.endedDay=day;
    agent.endReason=txt(reason,240)||"The divine agent's assignment ended.";
    agent.cleanupPending=false;agent.eventUnavailable=false;
    delete agent.cleanupTargetStatus;delete agent.cleanupRequestedDay;
    delete agent.cleanupReason;delete agent.cleanupAdapterReason;
    if(agent.kind==="raiding_party")delete agent.roster;
    return {accepted:true,cancelled:true,deferred:false,status:agent.status};
  }
  function requestAgentTermination(agent,day,status,reason,options={},deferWithoutAdapter=false){
    const targetStatus=status==="expired"?"expired":"ended";
    const safeReason=txt(reason,240)||"The divine agent's assignment ended.";
    if(agent.kind!=="raiding_party"||!agent.expeditionId)
      return finalizeAgentTermination(agent,day,targetStatus,safeReason);
    let result=null;
    if(typeof options.cancelRaid==="function"){
      try{result=options.cancelRaid(agent,safeReason);}
      catch(error){result={cancelled:false,deferred:true,reason:txt(error?.message||error,180)};}
    }else if(!deferWithoutAdapter){
      return {accepted:false,cancelled:false,deferred:false,reason:"temporary_raid_cleanup_adapter_unavailable"};
    }
    if(result?.cancelled===true)return finalizeAgentTermination(agent,day,targetStatus,safeReason);
    if(result?.deferred===true||result?.cancelled===false||deferWithoutAdapter){
      agent.cleanupPending=true;agent.eventUnavailable=true;agent.cleanupTargetStatus=targetStatus;
      agent.cleanupRequestedDay=Number(agent.cleanupRequestedDay)||day;
      agent.cleanupReason=safeReason;agent.cleanupAdapterReason=txt(result?.reason,180)||null;
      return {accepted:true,cancelled:false,deferred:true,status:agent.status,
        reason:agent.cleanupAdapterReason||"temporary_raid_cleanup_deferred"};
    }
    return {accepted:false,cancelled:false,deferred:false,reason:"temporary_raid_cleanup_not_confirmed"};
  }
  function applyAction(world,engineState,action,day,options={}){
    const state=ensure(world),now=Math.max(1,int(day,1)),type=txt(action?.type,48),
      actionKey=id(action?.idempotencyKey,180),reason=txt(action?.reason,240);
    if(!actionKey)return {accepted:false,reason:"idempotency_key_required"};
    if(state.idempotency[actionKey])return {accepted:false,reason:"duplicate_idempotency_key"};
    const commit=(record)=>{
      state.idempotency[actionKey]={day:now,type,recordId:record?.id||null};
      state.history.push({day:now,type,recordId:record?.id||null,reason:reason||type});
      if(state.history.length>240)state.history.splice(0,state.history.length-240);
      return {accepted:true,type,recordId:record?.id||null};
    };
    if(type==="divine_effect_create"){
      const effectId=id(action.effectId,140),profileId=txt(action.profileId,60),targetType=txt(action.targetType,20),
        targetId=id(action.targetId),sourceEventId=id(action.sourceEventId,140),
        event=activeEvent(world,sourceEventId,now),endDay=validateDuration(now,action.endDay);
      if(!effectId||!PROFILES[profileId]||!["character","party","territory","dungeon"].includes(targetType)||
        !targetId||!eligible(world,engineState,targetType,targetId,now)||!event||endDay===null||endDay>Number(event.endDay)||!reason||
        state.effects.some(e=>e.id===effectId)||state.effects.filter(e=>e.status==="active").length>=MAX_EFFECTS)
        return {accepted:false,reason:"divine_effect_requires_active_source_event_and_bounded_lifetime"};
      const stack=state.effects.filter(e=>e.status==="active"&&e.targetType===targetType&&e.targetId===targetId&&
        now<=e.endDay&&e.profileId.startsWith("power_"));
      if(stack.length>=3)return {accepted:false,reason:"divine_effect_stack_limit_reached"};
      const record={id:effectId,profileId,targetType,targetId,sourceEventId,
        createdDay:now,startDay:now,endDay,owner:"dungeon_master",dispellable:false,status:"active",reason};
      state.effects.push(record);return commit(record);
    }
    if(type==="agent_create"){
      const agentId=id(action.agentId,140),kind=txt(action.agentKind,30),tileId=id(action.tileId),
        sourceEventId=id(action.sourceEventId,140),endDay=validateDuration(now,action.endDay);
      const event=activeEvent(world,sourceEventId,now);
      if(!agentId||!AGENT_KINDS.has(kind)||!tileId||!tileExists(world,tileId)||!event||endDay===null||
        endDay>Number(event.endDay)||!reason||state.records.some(a=>a.id===agentId)||
        state.records.filter(a=>["active","deployed","arrived"].includes(a.status)).length>=MAX_AGENTS)
        return {accepted:false,reason:"invalid_agent_identity_location_or_lifetime"};
      const publicTitle=txt(action.publicTitle||kind.replace(/_/g," "),100);
      const publicDescription=txt(action.publicDescription,360);
      if(!publicSafe(publicTitle)||action.publicDescription!=null&&!publicSafe(publicDescription))
        return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_agent_text"};
      const record={id:agentId,kind,tileId,sourceEventId,createdDay:now,startDay:now,endDay,
        status:"active",owner:"dungeon_master",reason,publicTitle,
        publicDescription,hiddenPurpose:txt(action.hiddenPurpose,500),
        combatant:null,memberTemplates:[],itemOffers:[],side:action.side==="attacker"?"attacker":"defender",
        targetSiteId:id(action.targetSiteId)||null,expeditionId:null,operationId:null,interactions:[],cleanupPending:false};
      if(["champion","avatar"].includes(kind)||kind==="raiding_party"){
        const templateIds=kind==="raiding_party"?arr(action.memberTemplateIds).map(id):[id(action.templateId)];
        const limit=kind==="raiding_party"?5:1;
        if(!templateIds.length||templateIds.length>limit||templateIds.some(x=>!x))return {accepted:false,reason:"invalid_agent_templates"};
        const templates=templateIds.map(templateId=>options.getUnit?.(templateId)).filter(Boolean);
        if(templates.length!==templateIds.length)return {accepted:false,reason:"agent_template_not_in_existing_catalogue"};
        record.memberTemplates=templateIds;
        if(kind!=="raiding_party"){
          const template=templates[0];
          record.combatant=makeTemporaryCombatant(template,agentId,kind,record.side);
          if(!record.combatant)return {accepted:false,reason:"invalid_temporary_combatant_template"};
        }else{
          record.roster=templates.map((template,index)=>makeTemporaryCombatant(template,agentId+"-member-"+(index+1),"raiding_party","attacker"));
          if(record.roster.some(member=>!member))return {accepted:false,reason:"invalid_temporary_raid_roster"};
          if(typeof options.dispatchRaid!=="function")return {accepted:false,reason:"temporary_raid_dispatch_adapter_unavailable"};
          if(!record.targetSiteId||!arr(world?.expeditions?.scheduler?.dungeonSites).some(site=>String(site.id)===record.targetSiteId))
            return {accepted:false,reason:"divine_raid_requires_registered_target_dungeon"};
          const dispatched=options.dispatchRaid(record,clone(record.roster),action);
          if(!dispatched?.ok||!dispatched.expeditionId||!dispatched.operationId)
            return {accepted:false,reason:dispatched?.reason||"temporary_raid_dispatch_failed"};
          record.expeditionId=String(dispatched.expeditionId);record.operationId=String(dispatched.operationId);record.status="deployed";
        }
      }
      if(kind==="messenger"){
        record.message=txt(action.message,500);
        if(!record.message)return {accepted:false,reason:"messenger_public_message_required"};
        if(!publicSafe(record.message))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_agent_text"};
      }
      if(kind==="merchant"){
        const offers=arr(action.itemOffers);
        if(!offers.length||offers.length>5)return {accepted:false,reason:"invalid_merchant_offers"};
        for(const offer of offers){
          const itemId=id(offer?.itemId),priceCopper=int(offer?.priceCopper,-1),stock=int(offer?.stock,0),
            item=itemId?options.getItem?.(itemId):null;
          if(!item||priceCopper<1||priceCopper>10000000||stock<1||stock>20)
            return {accepted:false,reason:"merchant_offer_must_use_catalogue_item_and_bounded_currency"};
        }
        record.itemOffers=offers.map(offer=>({itemId:String(offer.itemId),priceCopper:int(offer.priceCopper),stock:int(offer.stock)}));
      }
      state.records.push(record);return commit(record);
    }
    if(type==="agent_interact"){
      const agentId=id(action.agentId,140),agent=state.records.find(item=>item.id===agentId&&
        ["active","deployed","arrived"].includes(item.status)&&now<=item.endDay);
      const interaction=txt(action.interaction,32);
      if(!agent||agent.eventUnavailable===true||agent.cleanupPending===true||
        !activeEvent(world,agent.sourceEventId,now))
        return {accepted:false,reason:"active_agent_not_found_or_source_event_ended"};
      if(agent.kind==="messenger"&&interaction==="receive_message"){
        agent.interactions.push({day:now,kind:"message_received"});
        return {...commit(agent),publicMessage:agent.message||agent.publicDescription};
      }
      if(agent.kind==="merchant"&&interaction==="inspect_offers"){
        agent.interactions.push({day:now,kind:"offers_inspected"});
        return {...commit(agent),offers:clone(agent.itemOffers)};
      }
      return {accepted:false,reason:"agent_interaction_not_supported"};
    }
    if(type==="agent_update"){
      const agentId=id(action.agentId,140),agent=state.records.find(a=>a.id===agentId&&
        ["active","deployed","arrived"].includes(a.status));
      if(!agent||agent.eventUnavailable===true)return {accepted:false,reason:"active_agent_not_found"};
      let nextPublicDescription,hasPublicDescription=false,nextEndDay,hasEndDay=false;
      if(action.publicDescription!==undefined){
        nextPublicDescription=txt(action.publicDescription,360);hasPublicDescription=true;
        if(!publicSafe(nextPublicDescription))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_agent_text"};
      }
      if(action.endDay!==undefined){
        nextEndDay=validateDuration(now,action.endDay);hasEndDay=true;
        if(nextEndDay===null||nextEndDay>agent.endDay)return {accepted:false,reason:"agent_lifetime_can_only_be_shortened"};
      }
      if(action.status==="ended"){
        const terminated=requestAgentTermination(agent,now,"ended",reason||"Ended by world director.",options,false);
        if(!terminated.accepted)return {accepted:false,reason:terminated.reason||"temporary_raid_cleanup_failed"};
      }
      if(hasPublicDescription)agent.publicDescription=nextPublicDescription;
      if(hasEndDay)agent.endDay=nextEndDay;
      const committed=commit(agent);
      return {...committed,cleanupPending:agent.cleanupPending===true};
    }
    if(type==="agent_end"){
      const agentId=id(action.agentId,140),agent=state.records.find(a=>a.id===agentId&&
        ["active","deployed","arrived"].includes(a.status));
      if(!agent||agent.eventUnavailable===true||!reason)return {accepted:false,reason:"active_agent_not_found_or_missing_reason"};
      const terminated=requestAgentTermination(agent,now,"ended",reason,options,false);
      if(!terminated.accepted)return {accepted:false,reason:terminated.reason||"temporary_raid_cleanup_failed"};
      const committed=commit(agent);
      return {...committed,cleanupPending:agent.cleanupPending===true};
    }
    if(type==="strategic_direction"){
      const directiveId=id(action.directiveId,140),direction=txt(action.direction,40),
        targetType=txt(action.targetType,20),targetId=id(action.targetId),endDay=validateDuration(now,action.endDay);
      const validDirections=new Set(["adventurer_motivation","party_rivalry","political_pressure","rival_objective","prophecy","religion","world_pacing","alchemy_opportunity"]);
      if(!directiveId||!validDirections.has(direction)||!targetId||endDay===null||!reason||
        state.directives.some(d=>d.id===directiveId))return {accepted:false,reason:"invalid_strategic_direction"};
      const validMissions=new Set(["exploration","grinding","looting","questing","dungeon_clear","dungeon_sabotage","demon_party_hunt","vengeance","dungeon_snipe"]);
      if((direction==="adventurer_motivation"||direction==="alchemy_opportunity"||direction==="political_pressure"||direction==="world_pacing")&&
        action.mission!=null&&!validMissions.has(txt(action.mission,40)))
        return {accepted:false,reason:"unsupported_existing_mission"};
      if(direction==="prophecy"&&(targetType!=="world"||targetId!=="world"))
        return {accepted:false,reason:"prophecy_requires_world_target"};
      if(direction==="religion"&&
        !((targetType==="world"&&targetId==="world")||
          (targetType==="country"&&!!obj(registryFor(engineState).countries)[targetId])))
        return {accepted:false,reason:"religion_requires_world_or_existing_country_target"};
      if(direction==="religion"&&
        (!txt(action.publicText,360)||!publicSafe(txt(action.publicText,360))))
        return {accepted:false,reason:"religion_requires_safe_public_text_only"};

      let focusedSiteId=null,focusedDemonLordId=null,rivalPartyId=null,objectiveTargetId=null;
      if(direction==="adventurer_motivation"){
        if(targetType!=="party"||!eligible(world,engineState,"party",targetId,now))
          return {accepted:false,reason:"adventurer_direction_requires_marked_party"};
        const party=registryFor(engineState).parties?.[targetId],countryId=String(party?.countryId||"");
        if(action.targetSiteId!=null){
          const requestedSiteId=id(action.targetSiteId);
          const site=typeof options.getKnownDungeon==="function"
            ?options.getKnownDungeon(requestedSiteId,countryId,party)
            :arr(world?.expeditions?.scheduler?.dungeonSites).find(item=>String(item.id)===requestedSiteId&&
              (item.publicKnowledge===true||String(item.ownerCountryId||"")===countryId));
          if(!requestedSiteId||!site||String(site.id)!==requestedSiteId)
            return {accepted:false,reason:"party_focus_requires_a_dungeon_known_to_its_country"};
          focusedSiteId=requestedSiteId;
          focusedDemonLordId=id(site.ownerDemonLordId)||null;
        }
        if(action.targetDemonLordId!=null){
          const requestedLordId=id(action.targetDemonLordId);
          const knownLord=typeof options.getKnownDemonLord==="function"
            ?options.getKnownDemonLord(requestedLordId,countryId,party)
            :null;
          if(!requestedLordId||!knownLord||String(knownLord.id||"")!==requestedLordId)
            return {accepted:false,reason:"party_focus_requires_a_known_demon_lord"};
          if(focusedDemonLordId&&focusedDemonLordId!==requestedLordId)
            return {accepted:false,reason:"dungeon_and_demon_lord_focus_do_not_match"};
          focusedDemonLordId=requestedLordId;
        }
      }
      if(direction==="party_rivalry"){
        rivalPartyId=id(action.rivalPartyId||action.relatedPartyId);
        if(targetType!=="party"||!rivalPartyId||rivalPartyId===targetId||
          !eligible(world,engineState,"party",targetId,now)||
          !eligible(world,engineState,"party",rivalPartyId,now)||
          !registryFor(engineState).parties?.[targetId]||!registryFor(engineState).parties?.[rivalPartyId])
          return {accepted:false,reason:"party_rivalry_requires_two_distinct_marked_parties"};
      }
      if(direction==="political_pressure"&&(targetType!=="country"||!obj(registryFor(engineState).countries)[targetId]))
        return {accepted:false,reason:"political_target_country_not_found"};
      if(action.diplomaticAction!=null&&
        (direction!=="political_pressure"||!POLITICAL_ACTIONS.has(txt(action.diplomaticAction,40))))
        return {accepted:false,reason:"unsupported_political_diplomacy_action"};
      if(direction==="rival_objective"){
        const lord=arr(world?.expeditions?.scheduler?.rivalDemonLords).find(l=>String(l.id)===targetId&&l.status==="active");
        if(!lord)return {accepted:false,reason:"rival_demon_lord_target_not_found"};
        if(!new Set(["divine_war"]).has(txt(action.mission,40)))
          return {accepted:false,reason:"unsupported_rival_objective"};
        if(action.objectiveTargetId!=null){
          objectiveTargetId=id(action.objectiveTargetId);
          const player=String(objectiveTargetId)==="player"?engineState?.player:null;
          const targetLord=typeof options.getDemonLordById==="function"
            ?options.getDemonLordById(objectiveTargetId)
            :player||arr(world?.expeditions?.scheduler?.rivalDemonLords).find(item=>String(item.id)===objectiveTargetId);
          if(!objectiveTargetId||objectiveTargetId===targetId||!targetLord||
            ["dead","inactive","vassalized","surrendered"].includes(String(targetLord.status||"active").toLowerCase())||
            Number(targetLord.hp??targetLord.maxHp??1)<=0)
            return {accepted:false,reason:"rival_objective_target_must_be_another_living_demon_lord"};
        }
      }
      if(direction==="world_pacing"&&(targetType!=="world"||targetId!=="world"))
        return {accepted:false,reason:"world_pacing_requires_world_target"};
      let alchemyRecipeId=null;
      if(direction==="alchemy_opportunity"){
        alchemyRecipeId=id(action.recipeId,120);
        if(targetType!=="character"||targetId!=="player"||!alchemyRecipeId||
          typeof options.getRecipe!=="function"||!options.getRecipe(alchemyRecipeId))
          return {accepted:false,reason:"alchemy_opportunity_requires_player_and_existing_recipe"};
      }
      const sourceEventId=id(action.sourceEventId,140),sourceEvent=activeEvent(world,sourceEventId,now);
      if(!sourceEvent||endDay===null||endDay>Number(sourceEvent.endDay))
        return {accepted:false,reason:"strategic_direction_requires_active_source_event_and_bounded_lifetime"};
      if(direction==="prophecy"){
        const publicText=txt(action.publicText,360);
        if(!publicText)return {accepted:false,reason:"prophecy_requires_public_text"};
        if(!publicSafe(publicText))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_prophecy"};
        const prophecy={id:directiveId,publicText,hiddenTruth:txt(action.hiddenTruth,500),createdDay:now,endDay,status:"active",sourceEventId};
        state.prophecies.push(prophecy);if(state.prophecies.length>80)state.prophecies.splice(0,state.prophecies.length-80);
      }
      const publicText=txt(action.publicText,360);
      if(action.publicText!=null&&!publicSafe(publicText))
        return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_agent_text"};
      const targetName=direction==="religion"&&targetType==="country"
        ?String(registryFor(engineState).countries?.[targetId]?.name||targetId):targetType==="world"?"The world":targetId;
      const directive={id:directiveId,direction,targetType,targetId,targetName,sourceEventId,
        recipeId:alchemyRecipeId,targetSiteId:focusedSiteId,targetDemonLordId:focusedDemonLordId,
        rivalPartyId,objectiveTargetId,
        createdDay:now,startDay:now,endDay,status:"active",
        strength:clamp(int(action.strength,20),1,30),
        mission:direction==="party_rivalry"?"demon_party_hunt":txt(action.mission,40),
        diplomaticAction:direction==="political_pressure"?(txt(action.diplomaticAction,40)||null):null,
        reason,publicText};
      state.directives.push(directive);
      if(direction==="adventurer_motivation"){
        const party=registryFor(engineState).parties?.[targetId];
        const allowedMissions=new Set(["exploration","grinding","looting","questing","dungeon_clear","dungeon_sabotage","demon_party_hunt","vengeance","dungeon_snipe"]);
        if(party&&allowedMissions.has(directive.mission)){
          party.worldGoals={version:1,primaryGoal:directive.mission,secondaryGoals:[],preferenceWeights:{},assignedDay:now,dungeonMasterDirectiveId:directiveId};
          party.dungeonMasterDirectiveId=directiveId;
        }
      }
      if(direction==="party_rivalry"){
        const registry=registryFor(engineState),sourceParty=registry.parties[targetId],otherParty=registry.parties[rivalPartyId];
        for(const [party,otherId] of [[sourceParty,rivalPartyId],[otherParty,targetId]]){
          party.vendettas=arr(party.vendettas).filter(item=>String(item?.directiveId||"")!==directiveId);
          party.vendettas.push({targetId:otherId,source:"dungeon_master",directiveId,endDay,reason});
          if(party.vendettas.length>60)party.vendettas.splice(0,party.vendettas.length-60);
        }
      }
      if(direction==="rival_objective"){
        const lord=arr(world?.expeditions?.scheduler?.rivalDemonLords).find(l=>String(l.id)===targetId);
        if(lord){
          lord.dungeonMasterObjective={id:directiveId,mission:txt(action.mission,40),
            targetId:objectiveTargetId||null,targetDemonLordId:objectiveTargetId||null,
            source:"dungeon_master",startDay:now,endDay,reason};
        }
      }
      return commit(directive);
    }
    return {accepted:false,reason:"unsupported_agent_action"};
  }
  function makeTemporaryCombatant(template,combatantId,kind,side){
    if(!template||!template.id)return null;
    const hp=Math.max(1,int(template.hp??template.maxHp,30)),rank=txt(template.rank||template.overallRank||"E",8).toUpperCase();
    return {id:combatantId,name:txt(template.name||template.id,80),unitKey:String(template.id),
      creatureDefinitionId:String(template.id),rank,overallRank:rank,level:Math.max(1,int(template.level,1)),
      hp,maxHp:Math.max(hp,int(template.maxHp,hp)),baseDamage:Math.max(1,int(template.damage??template.baseDamage,1)),
      damage:Math.max(1,int(template.damage??template.baseDamage,1)),role:txt(template.role||"melee",30),
      race:template.race||template.raceFamily||"unknown",raceFamily:template.raceFamily||template.race||"unknown",
      size:Math.max(.1,Number(template.size)||1),totalSize:Math.max(.1,Number(template.size)||1),
      count:1,status:"active",eventOwned:true,divineAgent:true,temporaryDivineAgent:true,agentKind:kind,agentSide:side,
      isDemonLord:false,isAdventurer:false,isNamedAdventurer:false,canUseWeapons:template.canUseWeapons===true,
      isHumanoid:template.isHumanoid===true,baseXP:Math.max(0,int(template.baseXP,10))};
  }
  function getCombatants(world,battle,day){
    const state=ensure(world),tileId=String(battle?.battleTileId||battle?.battleTile?.id||battle?.targetSite?.tileId||"");
    const result={attacker:[],defender:[]};
    for(const agent of state.records){
      if(!["active","arrived"].includes(agent.status)||agent.eventUnavailable===true||agent.cleanupPending===true||
        day>agent.endDay||!activeEvent(world,agent.sourceEventId,day)||
        String(agent.tileId)!==tileId||!agent.combatant)continue;
      result[agent.side==="attacker"?"attacker":"defender"].push(clone(agent.combatant));
    }
    return result;
  }
  function consumeCombatants(world,combatants,day){
    const state=ensure(world),ids=new Set(arr(combatants).map(c=>String(c?.id||"")));
    for(const agent of state.records){
      if(agent.combatant&&ids.has(String(agent.combatant.id))){agent.status="consumed";agent.consumedDay=day;}
    }
    return ids.size;
  }
  function getBattleModifiers(world,battle,day){
    const state=ensure(world),tileId=String(battle?.battleTileId||battle?.battleTile?.id||battle?.targetSite?.tileId||"");
    const partyIds=new Set([battle?.attackerPartyId,battle?.defenderPartyId,battle?.attackerParty?.id,battle?.defenderParty?.id].filter(Boolean).map(String));
    const characterIds=new Set([...arr(battle?.attackerMembers),...arr(battle?.defenderMembers)].map(m=>String(m?.id||"")));
    const siteId=String(battle?.targetSite?.id||"");
    let attackerPower=1,defenderPower=1,attackerDefense=1,defenderDefense=1;
    for(const effect of state.effects){
      if(effect.status!=="active"||day<effect.startDay||day>effect.endDay||!activeEvent(world,effect.sourceEventId,day))continue;
      const profile=PROFILES[effect.profileId];if(!profile)continue;
      const matches=effect.targetType==="character"?characterIds.has(effect.targetId):
        effect.targetType==="party"?partyIds.has(effect.targetId):
        effect.targetType==="territory"?tileId===effect.targetId:effect.targetType==="dungeon"&&siteId===effect.targetId;
      if(!matches)continue;
      const targetSide=effect.targetType==="party"?(String(battle?.attackerPartyId||battle?.attackerParty?.id)===effect.targetId?"attacker":"defender"):
        effect.targetType==="character"?(arr(battle?.attackerMembers).some(m=>String(m?.id)===effect.targetId)?"attacker":"defender"):
        effect.targetType==="territory"||effect.targetType==="dungeon"?"defender":"defender";
      if(targetSide==="attacker"){attackerPower*=profile.power;attackerDefense*=profile.defense;}
      else{defenderPower*=profile.power;defenderDefense*=profile.defense;}
    }
    return {attackerPower:clamp(attackerPower,.6,1.5),defenderPower:clamp(defenderPower,.6,1.5),
      attackerDefense:clamp(attackerDefense,.6,1.5),defenderDefense:clamp(defenderDefense,.6,1.5)};
  }
  function tick(world,engineState,day,options={}){
    const state=ensure(world),now=Math.max(1,int(day,1));
    let expiredEffects=0,expiredAgents=0,expiredDirectives=0,expiredProphecies=0;
    const expiredEffectRecords=[],expiredAgentRecords=[],expiredDirectiveRecords=[],expiredProphecyRecords=[];
    const sourceIsActive=eventId=>!eventId||!!activeEvent(world,eventId,now);
    for(const effect of state.effects)if(effect.status==="active"&&
      (now>effect.endDay||!sourceIsActive(effect.sourceEventId))){
      effect.status="expired";effect.endedDay=now;
      effect.endReason=now>effect.endDay?"scheduled_lifetime_expired":"source_event_ended";expiredEffects++;expiredEffectRecords.push(effect);
    }
    for(const directive of state.directives)if(directive.status==="active"&&
      (now>directive.endDay||!sourceIsActive(directive.sourceEventId))){
      directive.status="expired";directive.endedDay=now;expiredDirectives++;expiredDirectiveRecords.push(directive);
    }
    for(const prophecy of state.prophecies)if(prophecy.status==="active"&&
      (now>prophecy.endDay||!sourceIsActive(prophecy.sourceEventId))){
      prophecy.status="expired";prophecy.endedDay=now;expiredProphecies++;expiredProphecyRecords.push(prophecy);
    }
    const activeDirectiveIds=new Set(state.directives.filter(d=>d.status==="active"&&now>=d.startDay&&now<=d.endDay&&sourceIsActive(d.sourceEventId)).map(d=>String(d.id)));
    const registry=registryFor(engineState);
    for(const party of Object.values(registry.parties||{})){
      party.vendettas=arr(party.vendettas).filter(item=>
        item?.source!=="dungeon_master"||activeDirectiveIds.has(String(item.directiveId||"")));
    }
    for(const lord of arr(world?.expeditions?.scheduler?.rivalDemonLords)){
      if(lord?.dungeonMasterObjective?.source==="dungeon_master"&&
        !activeDirectiveIds.has(String(lord.dungeonMasterObjective.id||"")))
        delete lord.dungeonMasterObjective;
    }
    for(const agent of state.records){
      const lifetimeExpired=now>agent.endDay,sourceEnded=!sourceIsActive(agent.sourceEventId);
      const cleanupDue=agent.cleanupPending===true;
      if(!["active","arrived","deployed"].includes(agent.status)||(!cleanupDue&&!lifetimeExpired&&!sourceEnded))continue;
      const targetStatus=cleanupDue?(agent.cleanupTargetStatus==="expired"?"expired":"ended")
        :(lifetimeExpired?"expired":"ended");
      const reason=cleanupDue?(agent.cleanupReason||"Deferred divine-agent cleanup completed.")
        :(lifetimeExpired?"scheduled_lifetime_expired":"source_event_ended");
      const terminated=requestAgentTermination(agent,now,targetStatus,reason,options,true);
      if(terminated.accepted&&!terminated.deferred){expiredAgents++;expiredAgentRecords.push({agent,reason});}
    }
    const chat=globalThis.DungeonMasterPlayerChatSystem;
    for(const effect of expiredEffectRecords)chat?.appendEvent?.(world,{kind:"divine_effect_expired",actor:"Dungeon Master",status:"info",
      message:"A Divine Effect Has Ended: "+String(effect.profileId||effect.id||"Divine Power")+"."},now);
    for(const item of expiredDirectiveRecords)chat?.appendEvent?.(world,{kind:"divine_directive_expired",actor:"Dungeon Master",status:"info",
      message:"A Divine Directive Has Ended: "+String(item.title||item.id||item.direction||"World Directive")+"."},now);
    for(const item of expiredProphecyRecords)chat?.appendEvent?.(world,{kind:"divine_prophecy_expired",actor:"Dungeon Master",status:"info",
      message:"A Divine Prophecy Has Ended: "+String(item.title||item.id||"Prophecy")+"."},now);
    for(const item of expiredAgentRecords)chat?.appendEvent?.(world,{kind:"divine_agent_ended",actor:"Dungeon Master",status:"info",
      message:"A Temporary Divine Agent Has Departed: "+String(item.agent.publicTitle||item.agent.kind||item.agent.id)+". Reason: "+String(item.reason||"Event ended")+"."},now);
    return {processed:true,day:now,expiredEffects,expiredAgents,expiredDirectives,expiredProphecies};
  }
  function purchaseMerchantOffer(world,engineState,agentId,itemId,day,options={}){
    const agent=ensure(world).records.find(a=>a.id===String(agentId)&&a.kind==="merchant"&&a.status==="active"&&
      a.eventUnavailable!==true&&a.cleanupPending!==true&&day<=a.endDay&&activeEvent(world,a.sourceEventId,day));
    const offer=agent?.itemOffers?.find(o=>o.itemId===String(itemId)&&o.stock>0);
    if(!offer||!options.getItem||!options.addItem||!options.spendCopper)return {ok:false,reason:"merchant_offer_unavailable"};
    const item=options.getItem(itemId);if(!item)return {ok:false,reason:"catalogue_item_missing"};
    const spent=options.spendCopper(offer.priceCopper);
    if(!spent?.ok)return {ok:false,reason:"insufficient_currency"};
    const added=options.addItem(itemId,1);
    if(!added?.ok){options.refundCopper?.(offer.priceCopper);return {ok:false,reason:"inventory_grant_failed"};}
    offer.stock--;agent.interactions.push({day,kind:"purchase",itemId:String(itemId),priceCopper:offer.priceCopper});
    return {ok:true,itemId:String(itemId),remainingStock:offer.stock};
  }
  function registryFor(engineState){return engineState?.world?.order?.namedAdventurers||{};}
  function getMissionBias(world,targetType,targetId,mission,day){
    const now=Math.max(1,int(day,1)),state=ensure(world);
    let multiplier=1;
    for(const directive of state.directives){
      if(directive.status!=="active"||now<directive.startDay||now>directive.endDay)continue;
      const addressed=String(directive.targetId)===String(targetId)||
        (directive.direction==="party_rivalry"&&String(directive.rivalPartyId)===String(targetId));
      if(directive.direction!=="world_pacing"&&targetType!=="world"&&!addressed)continue;
      const strength=clamp(Number(directive.strength)||20,1,30)/100;
      if(directive.direction==="adventurer_motivation"&&targetType==="party"&&directive.mission===mission)multiplier*=1+strength;
      else if(directive.direction==="party_rivalry"&&targetType==="party"&&mission==="demon_party_hunt")multiplier*=1+strength*1.75;
      else if(directive.direction==="political_pressure"&&targetType==="country"){
        if(directive.mission===mission)multiplier*=1+strength;
        else if(!directive.mission&&["vengeance","dungeon_clear","dungeon_snipe"].includes(mission))multiplier*=1+strength*.45;
      }else if(directive.direction==="rival_objective"&&targetType==="rival"&&directive.mission===mission)multiplier*=1+strength;
      else if(directive.direction==="alchemy_opportunity"&&["looting","questing","dungeon_clear"].includes(mission))multiplier*=1+strength*.6;
      else if(directive.direction==="world_pacing"){
        if(directive.mission===mission)multiplier*=1+strength;
      }
    }
    return clamp(multiplier,.65,1.8);
  }
  function getTargetBias(world,targetType,targetId,mission,siteId,demonLordId,day){
    const now=Math.max(1,int(day,1)),state=ensure(world);
    let bias=0;
    for(const directive of state.directives){
      if(directive.status!=="active"||now<directive.startDay||now>directive.endDay||
        directive.direction!=="adventurer_motivation"||targetType!=="party"||
        String(directive.targetId)!==String(targetId)||directive.mission&&directive.mission!==mission||
        (!directive.targetSiteId&&!directive.targetDemonLordId))continue;
      const matched=(directive.targetSiteId&&String(directive.targetSiteId)===String(siteId))||
        (directive.targetDemonLordId&&String(directive.targetDemonLordId)===String(demonLordId));
      const strength=clamp(Number(directive.strength)||20,1,30)/100;
      bias+=matched?strength*2.25:-strength*.35;
    }
    return clamp(bias,-.5,.9);
  }
  function completeAlchemyOpportunity(world,directiveId,day){
    const state=ensure(world),now=Math.max(1,int(day,1));
    const directive=state.directives.find(item=>item.id===String(directiveId)&&
      item.direction==="alchemy_opportunity"&&item.status==="active"&&now<=item.endDay);
    if(!directive||!activeEvent(world,directive.sourceEventId,now))
      return {ok:false,reason:"alchemy_opportunity_not_active"};
    directive.status="completed";directive.completedDay=now;
    return {ok:true,directiveId:directive.id,recipeId:directive.recipeId};
  }
  function getDirectorContext(world,day){
    const state=ensure(world),now=Math.max(1,int(day,1));
    return {effects:state.effects.filter(e=>e.status==="active"&&now<=e.endDay).map(clone),
      agents:state.records.filter(a=>["active","deployed","arrived"].includes(a.status)&&
        a.eventUnavailable!==true&&a.cleanupPending!==true&&now<=a.endDay&&activeEvent(world,a.sourceEventId,now)).map(a=>({
        id:a.id,kind:a.kind,tileId:a.tileId,startDay:a.startDay,endDay:a.endDay,status:a.status,
        publicTitle:a.publicTitle,publicDescription:a.publicDescription,publicMessage:a.kind==="messenger"?a.message:null,
        sourceEventId:a.sourceEventId,
        itemOffers:arr(a.itemOffers).map(o=>({itemId:o.itemId,priceCopper:o.priceCopper,stock:o.stock}))
      })),
      directives:state.directives.filter(d=>d.status==="active"&&now<=d.endDay&&activeEvent(world,d.sourceEventId,now)).map(d=>clone(d)),
      prophecies:state.prophecies.filter(p=>p.status==="active"&&now<=p.endDay&&activeEvent(world,p.sourceEventId,now)).map(p=>({id:p.id,publicText:p.publicText,createdDay:p.createdDay,endDay:p.endDay}))};
  }
  function getPoliticalPressureModifiers(world,day){
    const now=Math.max(1,int(day,1)),state=ensure(world);
    return state.directives.filter(directive=>directive&&directive.direction==="political_pressure"&&
      directive.targetType==="country"&&directive.status==="active"&&now>=int(directive.startDay,1)&&
      now<=int(directive.endDay,0)&&activeEvent(world,directive.sourceEventId,now))
      .map(directive=>({
        directiveId:String(directive.id),countryId:String(directive.targetId),
        diplomaticAction:directive.diplomaticAction||null,
        strength:clamp(int(directive.strength,20),1,30),
        startDay:int(directive.startDay,1),endDay:int(directive.endDay,now)
      }))
      .sort((a,b)=>a.countryId.localeCompare(b.countryId)||
        String(a.diplomaticAction||"").localeCompare(String(b.diplomaticAction||""))||
        a.directiveId.localeCompare(b.directiveId)).slice(0,MAX_DIRECTIVES);
  }
  function publicReligiousMessages(world,day){
    return getDirectorContext(world,day).directives.filter(d=>d.direction==="religion").map(d=>({
      id:d.id,targetName:d.targetName||d.targetId,publicText:d.publicText,
      startDay:d.startDay,endDay:d.endDay
    }));
  }
  function publicAgents(world,day){
    return getDirectorContext(world,day).agents;
  }
  function publicAlchemyOpportunities(world,day){
    const state=ensure(world),now=Math.max(1,int(day,1));
    return state.directives.filter(d=>d.direction==="alchemy_opportunity"&&d.status==="active"&&
      now<=d.endDay&&activeEvent(world,d.sourceEventId,now)).map(d=>({
        id:d.id,recipeId:d.recipeId,endDay:d.endDay,publicText:d.publicText||"A rare Alchemy opportunity is available."
      }));
  }
  function applyActionWithEventLog(world,engineState,action,day,options={}){
    const result=applyAction(world,engineState,action,day,options);
    const type=String(action?.type||"divine_agent_action");
    globalThis.DungeonMasterPlayerChatSystem?.appendEvent?.(world,{
      kind:"divine_agent_action",actor:"Dungeon Master",
      status:result?.accepted?"success":"rejected",
      requestId:String(action?.idempotencyKey||action?.requestId||"").slice(0,160)||null,
      message:(result?.accepted?"Applied ":"Rejected ")+type+" — "+String(result?.reason||result?.eventId||result?.agentId||"Divine action").slice(0,420)
    },day);
    return result;
  }
  return Object.freeze({VERSION:1,PROFILES,AGENT_KINDS,ensure,applyAction:applyActionWithEventLog,tick,getCombatants,consumeCombatants,getBattleModifiers,
    purchaseMerchantOffer,getMissionBias,getTargetBias,completeAlchemyOpportunity,getDirectorContext,publicAgents,publicAlchemyOpportunities,publicReligiousMessages,getPoliticalPressureModifiers});
});
