(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.DungeonMasterStorySystem=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const MAX_RELATIONSHIPS=180,MAX_ARCS=60,MAX_CONVERGENCE=3,MAX_HISTORY=240;
  const TYPES=new Set(["friendship","alliance","rivalry","obsession","protection","betrayal","hatred","admiration","debt"]);
  const DEAD=new Set(["dead","defeated","captured","retired","absorbed","surrendered","inactive","disbanded","dissolved"]);
  const clone=value=>value==null?value:JSON.parse(JSON.stringify(value));
  const arr=value=>Array.isArray(value)?value:[];
  const obj=value=>value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  const txt=(value,max=240)=>String(value??"").replace(/[\x00-\x1f\x7f]/g," ").replace(/\s+/g," ").trim().slice(0,max);
  const id=value=>/^[A-Za-z0-9][A-Za-z0-9:._-]{0,119}$/.test(String(value??""))?String(value):"";
  const int=(value,fallback=0)=>Number.isFinite(Number(value))?Math.floor(Number(value)):fallback;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const publicSafe=value=>!!root.DungeonMasterPublicText?.isSafe?.(value);
  function registry(engineState){return engineState?.world?.order?.namedAdventurers||{};}
  function resolveCharacter(engineState,idValue){
    const key=String(idValue||"");
    if(key==="player")return engineState?.player||null;
    const r=registry(engineState);
    return engineState?.units?.find(c=>String(c.id)===key)||engineState?.vassals?.find(c=>String(c.id)===key)||
      r.adventurers?.[key]||r.governmentHeads?.[key]||
      (engineState?.world?.expeditions?.scheduler?.rivalDemonLords||[]).find(c=>String(c.id)===key)||null;
  }
  function live(record){return !!record&&!DEAD.has(String(record.status||"active").toLowerCase())&&Number(record.hp??1)>0;}
  function ensure(world){
    if(!world||typeof world!=="object")throw new TypeError("A world object is required for Dungeon Master stories.");
    const dm=obj(world.dungeonMaster);
    if(!world.dungeonMaster||typeof world.dungeonMaster!=="object"||Array.isArray(world.dungeonMaster))world.dungeonMaster=dm;
    const state=obj(dm.story);
    state.version=1;
    state.relationships=arr(state.relationships).filter(x=>x&&typeof x==="object").slice(-MAX_RELATIONSHIPS);
    state.arcs=arr(state.arcs).filter(x=>x&&typeof x==="object").slice(-MAX_ARCS);
    state.convergenceGroups=arr(state.convergenceGroups).filter(x=>x&&typeof x==="object").slice(-MAX_CONVERGENCE);
    state.idempotency=obj(state.idempotency);
    state.history=arr(state.history).slice(-MAX_HISTORY);
    dm.story=state;
    return state;
  }
  function allowedParticipants(world,engineState,day){
    const characters=new Set(),parties=new Set(),r=registry(engineState);
    if(live(engineState?.player))characters.add(String(engineState.player.id||"player"));
    for(const [storyKey,characterId] of Object.entries(r.storyCharacters||{})){
      const c=r.adventurers?.[String(characterId)]||r.governmentHeads?.[String(characterId)];
      if(c&&String(c.id)===String(characterId)&&String(c.storyCharacterKey||"")===storyKey&&live(c))characters.add(String(characterId));
    }
    for(const interest of arr(world?.dungeonMaster?.interests)){
      if(interest.status!=="active"||(interest.expiresDay!=null&&day>Number(interest.expiresDay)))continue;
      if(interest.targetType==="party"){
        const p=r.parties?.[String(interest.targetId)];
        if(p&&live(p))parties.add(String(p.id));
      }else{
        const c=resolveCharacter(engineState,interest.targetId);
        if(c&&live(c))characters.add(String(c.id));
      }
    }
    return {characters,parties};
  }
  function participant(world,engineState,targetType,targetId,day){
    const targetTypeClean=targetType==="party"?"party":"character",key=id(targetId);
    if(!key)return false;
    const allowed=allowedParticipants(world,engineState,day);
    if(targetTypeClean==="party"){
      const p=registry(engineState).parties?.[key];
      return allowed.parties.has(key)&&!!p&&live(p);
    }
    return allowed.characters.has(key)&&live(resolveCharacter(engineState,key));
  }
  function canonicalStoryRoster(engineState){
    const r=registry(engineState),seen=new Set(),out=[];
    for(const [storyKey,characterId] of Object.entries(r.storyCharacters||{})){
      const key=String(characterId||""),c=r.adventurers?.[key]||r.governmentHeads?.[key];
      if(!c||String(c.id)!==key||String(c.storyCharacterKey||"")!==storyKey||seen.has(key))continue;
      seen.add(key);out.push(c);
    }
    return out;
  }
  function pairKey(a,b){return [String(a),String(b)].sort().join("::");}
  function getRelationship(world,a,b,day){
    const state=ensure(world),key=pairKey(a,b);
    return clone(state.relationships.find(r=>r.key===key&&r.status==="active"&&
      (r.expiresDay==null||day<=r.expiresDay))||null);
  }
  function applyAction(world,engineState,action,day,options={}){
    const state=ensure(world),now=Math.max(1,int(day,1)),type=txt(action?.type,48),
      key=id(action?.idempotencyKey,180),reason=txt(action?.reason,240);
    if(!key)return {accepted:false,reason:"idempotency_key_required"};
    if(state.idempotency[key])return {accepted:false,reason:"duplicate_idempotency_key"};
    const finish=(record)=>{
      state.idempotency[key]={day:now,type,recordId:record?.id||record?.key||null};
      state.history.push({day:now,type,recordId:record?.id||record?.key||null,reason:reason||type});
      if(state.history.length>MAX_HISTORY)state.history.splice(0,state.history.length-MAX_HISTORY);
      const result={accepted:true,type,recordId:record?.id||record?.key||null,record:clone(record)};
      if(String(type).startsWith("convergence_"))result.group=clone(record);
      return result;
    };
    if(type==="story_relationship_create"){
      const sourceType=action.sourceType==="party"?"party":"character",targetType=action.targetType==="party"?"party":"character";
      const sourceId=id(action.sourceId),targetId=id(action.targetId),relationType=txt(action.relationshipType,30);
      const intensity=int(action.intensity,50),expiresDay=action.expiresDay==null?null:int(action.expiresDay,-1);
      if(!sourceId||!targetId||sourceType!== "character"||targetType!=="character"||sourceId===targetId||
        !TYPES.has(relationType)||intensity<1||intensity>100||!reason||
        !participant(world,engineState,"character",sourceId,now)||!participant(world,engineState,"character",targetId,now)||
        (expiresDay!==null&&(expiresDay<now||expiresDay>now+730)))
        return {accepted:false,reason:"invalid_or_ineligible_story_relationship"};
      const keyPair=pairKey(sourceId,targetId),existing=state.relationships.find(r=>r.key===keyPair&&r.status==="active");
      if(existing)return {accepted:false,reason:"story_relationship_already_active"};
      if(state.relationships.filter(r=>r.status==="active").length>=MAX_RELATIONSHIPS)return {accepted:false,reason:"story_relationship_capacity_reached"};
      const record={id:"dm-story-relationship-"+key,key:keyPair,sourceId,targetId,relationshipType:relationType,
        intensity,direction:action.direction==="one_way"?"one_way":"mutual",reason,createdDay:now,
        expiresDay,linkedQuestId:id(action.linkedQuestId)||null,linkedEventId:id(action.linkedEventId)||null,
        status:"active",history:[{day:now,intensity,reason}]};
      if(typeof options.adjustRelationship!=="function")return {accepted:false,reason:"canonical_relationship_adapter_unavailable"};
      const delta=relationDeltas(relationType,intensity);
      try{
        options.adjustRelationship(sourceId,targetId,delta.forward,reason);
        if(record.direction==="mutual")options.adjustRelationship(targetId,sourceId,delta.reverse,reason);
      }catch(_){return {accepted:false,reason:"canonical_relationship_update_failed"};}
      state.relationships.push(record);
      applyPartyConsequences(world,engineState,record,now);
      return finish(record);
    }
    if(type==="story_relationship_adjust"){
      const recordId=id(action.relationshipId,160),record=state.relationships.find(r=>r.id===recordId&&r.status==="active");
      const delta=int(action.intensityDelta,0);
      if(!record||!delta||Math.abs(delta)>25||!reason)return {accepted:false,reason:"invalid_story_relationship_adjustment"};
      if(typeof options.adjustRelationship!=="function")return {accepted:false,reason:"canonical_relationship_adapter_unavailable"};
      const previous=record.intensity,nextIntensity=clamp(previous+delta,0,100);
      const change=relationDeltas(record.relationshipType,Math.abs(delta));
      const forward={trust:Math.sign(delta)*change.forward.trust,bond:Math.sign(delta)*change.forward.bond};
      try{
        options.adjustRelationship(record.sourceId,record.targetId,forward,reason);
        if(record.direction==="mutual")options.adjustRelationship(record.targetId,record.sourceId,
          {trust:Math.sign(delta)*change.reverse.trust,bond:Math.sign(delta)*change.reverse.bond},reason);
      }catch(_){return {accepted:false,reason:"canonical_relationship_update_failed"};}
      record.intensity=nextIntensity;
      record.history.push({day:now,intensity:record.intensity,reason});
      if(record.history.length>40)record.history.splice(0,record.history.length-40);
      record.updatedDay=now;
      if(record.intensity===0)record.status="ended";
      applyPartyConsequences(world,engineState,record,now);
      return finish(record);
    }
    if(type==="story_relationship_end"){
      const recordId=id(action.relationshipId,160),record=state.relationships.find(r=>r.id===recordId&&r.status==="active");
      if(!record||!reason)return {accepted:false,reason:"active_story_relationship_not_found"};
      record.status="ended";record.endedDay=now;record.endReason=reason;
      removePartyConsequences(world,record,engineState);
      return finish(record);
    }
    if(type==="story_arc_create"){
      const arcId=id(action.arcId,140),title=txt(action.title,100),summary=txt(action.summary,500);
      const status=txt(action.status||"planning",20),expiresDay=action.expiresDay==null?null:int(action.expiresDay,-1);
      const participantIds=arr(action.participantIds).map(id);
      if(!arcId||!title||!summary||!["planning","active"].includes(status)||participantIds.length<1||
        participantIds.length>9||participantIds.some(characterId=>!participant(world,engineState,"character",characterId,now))||
        (expiresDay!==null&&(expiresDay<now||expiresDay>now+730))||state.arcs.some(a=>a.id===arcId))
        return {accepted:false,reason:"invalid_story_arc"};
      const progress=txt(action.progress||"Not yet begun.",240);
      if(!publicSafe(title)||!publicSafe(summary)||!publicSafe(progress))
        return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_story_text"};
      const arc={id:arcId,title,summary,status,participantIds:[...new Set(participantIds)],
        createdDay:now,expiresDay,progress,history:[],reason};
      state.arcs.push(arc);return finish(arc);
    }
    if(type==="story_arc_update"){
      const arcId=id(action.arcId,140),arc=state.arcs.find(a=>a.id===arcId&&["planning","active","paused"].includes(a.status));
      const status=txt(action.status||arc?.status,20);
      if(!arc||!["planning","active","paused","completed","abandoned"].includes(status))return {accepted:false,reason:"story_arc_not_found_or_invalid_status"};
      if(action.progress!==undefined){const progress=txt(action.progress,240);if(!publicSafe(progress))return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_story_text"};arc.progress=progress;}
      arc.status=status;arc.updatedDay=now;arc.history.push({day:now,status,reason});
      if(arc.history.length>40)arc.history.splice(0,arc.history.length-40);
      return finish(arc);
    }
    if(type==="convergence_begin"){
      const groupId=id(action.groupId,140),canonical=canonicalStoryRoster(engineState);
      if(!groupId||state.convergenceGroups.some(g=>g.id===groupId)||canonical.length<1||
        state.convergenceGroups.filter(g=>g.status==="assembling"||g.status==="ready").length>=MAX_CONVERGENCE)
        return {accepted:false,reason:"convergence_group_not_available"};
      const available=canonical.filter(c=>live(c)&&c.availableForAdventure!==false&&c.status==="active");
      if(available.length<1)return {accepted:false,reason:"too_few_living_available_story_characters"};
      const publicTitle=txt(action.title||"The Convergence",100);
      const publicPurpose=txt(action.purpose||"A threat has drawn the world's surviving heroes together.",360);
      if(!publicSafe(publicTitle)||!publicSafe(publicPurpose))
        return {accepted:false,reason:"protected_human_lore_cannot_appear_in_public_story_text"};
      const group={id:groupId,status:"assembling",title:publicTitle,
        purpose:publicPurpose,
        canonicalMemberIds:available.map(c=>String(c.id)),createdDay:now,updatedDay:now,
        linkedQuestId:id(action.linkedQuestId)||null,ordinaryPartySizeLimitUnchanged:true,history:[]};
      state.convergenceGroups.push(group);return finish(group);
    }
    if(type==="convergence_refresh"){
      const group=state.convergenceGroups.find(g=>g.id===id(action.groupId,140)&&
        ["assembling","ready"].includes(g.status));
      if(!group)return {accepted:false,reason:"assembling_convergence_group_not_found"};
      const current=canonicalStoryRoster(engineState),available=current.filter(c=>live(c)&&
        (c.availableForAdventure!==false||String(c.convergenceRallyGroupId||"")===String(group.id))&&
        String(c.status||"active")==="active");
      group.canonicalMemberIds=available.map(c=>String(c.id));
      const locations=available.map(member=>{
        if(typeof options.getMemberLocation==="function")return String(options.getMemberLocation(member)||"");
        const party=registry(engineState).parties?.[String(member.partyId||"")];
        return String(party?.worldTileId||party?.lastWorldTileId||member.worldTileId||member.tileId||
          member.territoryId||member.homeTerritoryId||"");
      });
      const first=locations[0]||"";
      const allCoLocated=available.length>=1&&!!first&&locations.every(tileId=>tileId===first);
      group.status=allCoLocated?"ready":"assembling";
      group.assembledAtTileId=allCoLocated?first:null;
      group.updatedDay=now;
      group.assemblyReason=allCoLocated?"All living and available canonical story characters are at the same world tile.":
        "The living and available canonical story characters must legally rendezvous at one world tile.";
      group.history.push({day:now,status:group.status,memberCount:group.canonicalMemberIds.length,
        assembledAtTileId:group.assembledAtTileId});
      if(group.history.length>MAX_HISTORY)group.history.splice(0,group.history.length-MAX_HISTORY);
      return finish(group);
    }
    if(type==="convergence_rally"){
      const group=state.convergenceGroups.find(g=>g.id===id(action.groupId,140)&&g.status==="assembling");
      const rallyTileId=id(action.rallyTileId,80);
      if(!group||!rallyTileId||typeof options.dispatchConvergenceRendezvous!=="function")
        return {accepted:false,reason:"convergence_rally_request_invalid"};
      const roster=canonicalStoryRoster(engineState).filter(c=>live(c)&&
        (c.availableForAdventure!==false||String(c.convergenceRallyGroupId||"")===String(group.id))&&
        String(c.status||"active")==="active");
      if(roster.length<1)return {accepted:false,reason:"too_few_living_available_story_characters"};
      group.canonicalMemberIds=roster.map(c=>String(c.id));
      const moved=options.dispatchConvergenceRendezvous({group:clone(group),roster:roster.map(clone),rallyTileId,day:now});
      if(!moved?.ok)return {accepted:false,reason:moved?.reason||"convergence_rally_rejected"};
      group.rallyTileId=rallyTileId;group.rallyOrders=arr(group.rallyOrders);
      group.rallyOrders.push({day:now,rallyTileId,operationIds:arr(moved.operationIds).slice(0,40),movedPartyCount:int(moved.movedPartyCount)});
      if(group.rallyOrders.length>40)group.rallyOrders.splice(0,group.rallyOrders.length-40);
      group.updatedDay=now;
      group.assemblyReason=moved.movedPartyCount
        ?"Existing parties have received lawful travel orders to the rally point."
        :"All available story characters are already at the rally point; refresh the assembly.";
      return finish(group);
    }
    if(type==="convergence_dispatch"){
      const group=state.convergenceGroups.find(g=>g.id===id(action.groupId,140)&&g.status==="ready");
      if(!group)return {accepted:false,reason:"ready_convergence_group_not_found"};
      if(now<Math.max(1,int(group.nextDispatchDay,1)))return {accepted:false,reason:"convergence_group_is_recovering"};
      const current=canonicalStoryRoster(engineState),byId=new Map(current.map(c=>[String(c.id),c]));
      const roster=group.canonicalMemberIds.map(memberId=>byId.get(String(memberId))).filter(c=>
        !!c&&live(c)&&(c.availableForAdventure!==false||String(c.convergenceRallyGroupId||"")===String(group.id))&&
        String(c.status||"active")==="active");
      if(roster.length<1||roster.length!==group.canonicalMemberIds.length)
        return {accepted:false,reason:"convergence_roster_changed_or_too_small"};
      const origin=String(group.assembledAtTileId||"");
      const locations=roster.map(member=>typeof options.getMemberLocation==="function"
        ?String(options.getMemberLocation(member)||""):"");
      if(!origin||locations.some(tileId=>tileId!==origin))
        return {accepted:false,reason:"convergence_members_are_not_physically_assembled"};
      const targetSiteId=id(action.targetSiteId,140);
      const site=arr(world?.expeditions?.scheduler?.dungeonSites).find(item=>String(item.id)===targetSiteId);
      if(!site||!site.tileId||site.isDemonLordLair!==true||!site.ownerDemonLordId)
        return {accepted:false,reason:"convergence_target_must_be_an_existing_demon_lord_lair"};
      if(String(site.tileId)===origin)return {accepted:false,reason:"convergence_target_must_be_a_distinct_tile"};
      if(typeof options.dispatchConvergenceGroup!=="function")
        return {accepted:false,reason:"convergence_dispatch_adapter_unavailable"};
      const dispatched=options.dispatchConvergenceGroup({group:clone(group),site:clone(site),
        roster:roster.map(clone),originTileId:origin,day:now});
      if(!dispatched?.ok)return {accepted:false,reason:dispatched?.reason||"convergence_dispatch_rejected"};
      group.status="in_transit";group.expeditionId=String(dispatched.expeditionId||"");
      group.operationId=String(dispatched.operationId||"");group.targetSiteId=targetSiteId;
      group.dispatchedDay=now;group.updatedDay=now;
      group.history.push({day:now,status:"in_transit",targetSiteId,operationId:group.operationId});
      return finish(group);
    }
    return {accepted:false,reason:"unsupported_story_action"};
  }
  function relationDeltas(type,intensity){
    const scale=clamp(intensity/100,0,1);
    if(type==="friendship"||type==="alliance"||type==="protection"||type==="admiration")
      return {forward:{trust:Math.round(3+9*scale),bond:Math.round(2+8*scale)},reverse:{trust:Math.round(2+6*scale),bond:Math.round(2+6*scale)}};
    if(type==="rivalry"||type==="obsession"||type==="betrayal"||type==="hatred")
      return {forward:{trust:-Math.round(3+9*scale),bond:-Math.round(2+8*scale)},reverse:{trust:-Math.round(2+6*scale),bond:-Math.round(2+6*scale)}};
    return {forward:{trust:0,bond:Math.round(2+4*scale)},reverse:{trust:0,bond:Math.round(1+3*scale)}};
  }
  function applyPartyConsequences(world,engineState,record,day){
    const r=registry(engineState);
    const source=resolveCharacter(engineState,record.sourceId),target=resolveCharacter(engineState,record.targetId);
    if(["rivalry","obsession","hatred","betrayal"].includes(record.relationshipType)){
      const pursuers=record.direction==="one_way"?[source]:[source,target];
      for(const character of pursuers){
        const party=character?.partyId?r.parties?.[String(character.partyId)]:null;
        if(!party)continue;
        party.vendettas=arr(party.vendettas);
        const targetId=character===source?record.targetId:record.sourceId;
        const existing=party.vendettas.find(v=>String(typeof v==="string"?v:v?.targetId||"")===targetId);
        if(existing&&typeof existing==="object"){existing.reason="A Dungeon Master story rivalry";existing.createdDay=record.createdDay;}
        else if(!existing)party.vendettas.push({targetId,reason:"A Dungeon Master story rivalry",createdDay:record.createdDay,storyRelationshipId:record.id});
      }
    }
    if(["friendship","alliance","protection"].includes(record.relationshipType)){
      world.dungeonMaster.story.protectedPairs=arr(world.dungeonMaster.story.protectedPairs);
      if(!world.dungeonMaster.story.protectedPairs.some(p=>p.relationshipId===record.id))
        world.dungeonMaster.story.protectedPairs.push({relationshipId:record.id,a:record.sourceId,b:record.targetId,
          expiresDay:record.expiresDay,intensity:record.intensity,createdDay:day});
    }
  }
  function removePartyConsequences(world,record,engineState){
    const protectedPairs=arr(world?.dungeonMaster?.story?.protectedPairs);
    world.dungeonMaster.story.protectedPairs=protectedPairs.filter(p=>p.relationshipId!==record.id);
    const r=registry(engineState);
    for(const party of Object.values(r?.parties||{})){
      party.vendettas=arr(party.vendettas).filter(v=>String(v?.storyRelationshipId||"")!==String(record.id));
    }
  }
  function tick(world,engineState,day){
    const state=ensure(world),now=Math.max(1,int(day,1));
    let expired=0;
    for(const record of state.relationships){
      if(record.status!=="active")continue;
      const source=resolveCharacter(engineState,record.sourceId),target=resolveCharacter(engineState,record.targetId);
      const participantsRemainEligible=participant(world,engineState,"character",record.sourceId,now)&&
        participant(world,engineState,"character",record.targetId,now);
      if(!live(source)||!live(target)||!participantsRemainEligible||
        (record.expiresDay!=null&&now>record.expiresDay)){
        record.status="ended";record.endedDay=now;
        record.endReason=!live(source)||!live(target)?"participant_death":
          !participantsRemainEligible?"interest_released_or_expired":"scheduled_lifetime_expired";
        removePartyConsequences(world,record,engineState);expired++;
      }
    }
    for(const arc of state.arcs)if(["planning","active","paused"].includes(arc.status)&&arc.expiresDay!=null&&now>arc.expiresDay){arc.status="abandoned";arc.updatedDay=now;}
    for(const group of state.convergenceGroups)if(["assembling","ready"].includes(group.status)){
      const roster=canonicalStoryRoster(engineState),byId=new Map(roster.map(c=>[String(c.id),c]));
      const beforeCount=group.canonicalMemberIds.length;
      const liveIds=group.canonicalMemberIds.filter(memberId=>{const c=byId.get(memberId);return c&&live(c);});
      group.canonicalMemberIds=liveIds;
      if(!liveIds.length)group.status="abandoned";
      else if(liveIds.length<beforeCount){group.status="assembling";group.updatedDay=now;}
    }
    return {processed:true,expiredRelationships:expired};
  }
  function getModifiers(world,actorId,targetId,day){
    const state=ensure(world),key=pairKey(actorId,targetId);
    const record=state.relationships.find(r=>r.key===key&&r.status==="active"&&(r.expiresDay==null||day<=r.expiresDay)&&
      (r.direction!=="one_way"||String(r.sourceId)===String(actorId)));
    if(!record)return null;
    const intensity=clamp(record.intensity,0,100),type=record.relationshipType;
    return {relationshipId:record.id,type,intensity,
      pursue:["rivalry","obsession","hatred","betrayal"].includes(type),
      protect:["friendship","alliance","protection"].includes(type)&&intensity>=65,
      avoid:["hatred","betrayal"].includes(type)&&intensity>=75};
  }
  function wouldBreakProtectedPair(world,party,memberId,day){
    const state=ensure(world),dm=world?.dungeonMaster?.story;
    const memberIds=new Set(arr(party?.memberIds).map(String));
    return arr(dm?.protectedPairs).some(pair=>{
      if(pair.expiresDay!=null&&day>pair.expiresDay)return false;
      const isMember=String(pair.a)===String(memberId)||String(pair.b)===String(memberId);
      const other=String(pair.a)===String(memberId)?String(pair.b):String(pair.a);
      if(!isMember||!memberIds.has(other))return false;
      const relation=state.relationships.find(r=>r.id===pair.relationshipId&&r.status==="active");
      return !!relation&&relation.intensity>=65;
    });
  }
  function getConvergenceRoster(world,engineState,groupId){
    const group=ensure(world).convergenceGroups.find(g=>g.id===String(groupId));
    if(!group||!["assembling","ready","in_transit"].includes(group.status))return [];
    const map=new Map(canonicalStoryRoster(engineState).map(c=>[String(c.id),c]));
    return group.canonicalMemberIds.map(idValue=>map.get(idValue)).filter(c=>live(c)&&
      (c.availableForAdventure!==false||
       ["assembling","ready"].includes(group.status)&&String(c.convergenceRallyGroupId||"")===String(group.id)||
       group.status==="in_transit"&&String(c.convergenceGroupId||"")===String(group.id))).map(clone);
  }
  function getConvergenceGroup(world,groupId){
    const group=ensure(world).convergenceGroups.find(g=>g.id===String(groupId));
    return group?clone(group):null;
  }
  function getDirectorContext(world,day){
    const state=ensure(world),now=Math.max(1,int(day,1));
    return {relationships:state.relationships.filter(r=>r.status==="active"&&(r.expiresDay==null||now<=r.expiresDay)).map(clone),
      arcs:state.arcs.filter(a=>["planning","active","paused"].includes(a.status)).map(clone),
      convergenceGroups:state.convergenceGroups.filter(g=>["assembling","ready"].includes(g.status)).map(clone)};
  }
  return Object.freeze({VERSION:1,ensure,allowedParticipants,canonicalStoryRoster,applyAction,tick,getRelationship,getModifiers,
    wouldBreakProtectedPair,getConvergenceRoster,getConvergenceGroup,getDirectorContext,relationDeltas});
});
