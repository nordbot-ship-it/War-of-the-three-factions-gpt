(function(root,factory){
  const api=factory(root);
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.WorldExpeditions=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";
  const warManagement=root?.WarManagement||(typeof require==="function"?require("./war-management.js"):null);
  const VERSION=1;
  const TERRAIN_COST=Object.freeze({
    plains:1,forest:1.3,riverland:1.25,desert:1.4,mountains:2,hills:1.25,
    coastland:1.15,volcano:2.1,arcane_rift:1.6,tundra:1.6,lakeland:1.6,mesa:1.8,ocean:Infinity
  });
  const RACE_SPEED=Object.freeze({
    human:10,slime:5,rat:30,bat:45,wolf:25,goblin:12,kobold:18,orc:8,
    dark_elf:14,dragon:6,fairy:28,vampire:12,fallen_angel:16
  });
  const list=value=>Array.isArray(value)?value:[];
  const tileMapCache=new WeakMap();
  let heapSequence=0;

  function ensure(world,day){
    if(!world||typeof world!=="object")throw new Error("A world state is required for expeditions.");
    let e=world.expeditions;
    if(!e||typeof e!=="object")e=world.expeditions={};
    e.version=VERSION;
    e.nextId=Math.max(1,Math.floor(Number(e.nextId)||1));
    e.parties=e.parties&&typeof e.parties==="object"?e.parties:{};
    e.playerActiveId=e.playerActiveId||null;
    e.events=Array.isArray(e.events)?e.events:[];
    e.encounters=Array.isArray(e.encounters)?e.encounters:[];
    e.notices=Array.isArray(e.notices)?e.notices:[];
    e.lastProcessedDay=Number.isFinite(Number(e.lastProcessedDay))?Number(e.lastProcessedDay):Math.max(1,Number(day)||1);
    // Older player saves could leave an expedition marked arrived at home
    // without the newer explicit returned mission state. Treat that as a freed slot.
    for(const expedition of Object.values(e.parties)){
      if(expedition?.kind==="player"&&expedition.status==="arrived"&&
        expedition.homeTileId&&String(expedition.currentTileId||"")===String(expedition.homeTileId)&&
        String(expedition.missionStatus||"")!=="returned"){
        expedition.missionStatus="returned";
        expedition.returnedDay=Number(expedition.returnedDay||expedition.arrivedDay||expedition.arrivalDay||day)||1;
      }
    }
    return e;
  }
  const MAX_DEMON_LORD_PARTIES=3;
  const DEPLOYED_EXPEDITION_STATUSES=new Set(["in_transit","encounter","arrived"]);
  function expeditionDemonLordId(expedition){
    if(!expedition)return null;
    if(expedition.demonLordId)return String(expedition.demonLordId);
    if(expedition.kind==="player")return "player";
    if(expedition.kind==="rival_demon_lord")return String(expedition.partyId||"");
    return null;
  }
  function isDeployedExpedition(expedition){
    return !!expedition&&DEPLOYED_EXPEDITION_STATUSES.has(String(expedition.status||""))&&
      String(expedition.missionStatus||"")!=="returned";
  }
  function getDeployedExpeditions(world,demonLordId,day){
    const e=ensure(world,day),owner=String(demonLordId||"");
    if(!owner)return [];
    return Object.values(e.parties).filter(expedition=>
      isDeployedExpedition(expedition)&&expeditionDemonLordId(expedition)===owner
    );
  }
  function countDeployedExpeditions(world,demonLordId,day){
    return getDeployedExpeditions(world,demonLordId,day).length;
  }
  function countOrdinaryDeployedExpeditions(world,demonLordId,day){
    return getDeployedExpeditions(world,demonLordId,day).filter(expedition=>!expedition.warId).length;
  }
  function deployedMemberIds(expedition){
    if(Array.isArray(expedition?.memberIds))return expedition.memberIds.map(String);
    return Array.isArray(expedition?.membersSnapshot)
      ?expedition.membersSnapshot.map(member=>String(member?.id||"")).filter(Boolean):[];
  }
  function assertNoDeployedMemberOverlap(world,demonLordId,members,exceptExpeditionId,day){
    const requested=new Set((members||[]).map(member=>String(member?.id||"")).filter(Boolean));
    if(!requested.size)return;
    for(const expedition of getDeployedExpeditions(world,demonLordId,day)){
      if(String(expedition.id)===String(exceptExpeditionId||""))continue;
      const overlap=deployedMemberIds(expedition).find(id=>requested.has(id));
      if(overlap)throw new Error("A Demon Lord cannot deploy the same member in more than one party at a time: "+overlap);
    }
  }
  function idFor(e,prefix){
    const id=prefix+"-"+e.nextId;
    e.nextId++;
    return id;
  }
  function getTileMap(tiles){
    if(!Array.isArray(tiles))throw new Error("World territories are required.");
    let map=tileMapCache.get(tiles);
    if(!map){map=new Map(tiles.map(tile=>[String(tile.id),tile]));tileMapCache.set(tiles,map);}
    return map;
  }
  function terrainCost(tile){
    const value=TERRAIN_COST[String(tile?.terrain||"plains").toLowerCase()];
    return value===Infinity?Infinity:(Number.isFinite(value)?value:1.25);
  }
  function activeTerritoryRouteState(world,tileId){
    const state=world?.dungeonMaster,current=Math.max(1,Math.floor(Number(state?.currentDay||state?.review?.lastTickDay)||1));
    let multiplier=1,blocked=false;
    for(const event of state?.events||[]){
      if(!["active","scheduled"].includes(event?.status)||current<Number(event.startDay||1)||current>Number(event.endDay||current))continue;
      if(event.effects?.type==="territory_state"){
        for(const effect of event.effects.states||[]){
          if(String(effect.tileId)!==String(tileId))continue;
          if(effect.impassable===true){blocked=true;continue;}
          const value=Number(effect.costMultiplier);
          if(!Number.isFinite(value))continue;
          if(value>=1)multiplier=Math.max(multiplier,value);
          else if(multiplier<=1)multiplier=Math.min(multiplier,value);
        }
      }else if(event.effects?.type==="divine_field"&&
        Array.isArray(event.effects.tileIds)&&event.effects.tileIds.map(String).includes(String(tileId))){
        if(event.effects.access==="inaccessible"){blocked=true;continue;}
        const value=Number(event.effects.routeMultiplier);
        if(Number.isFinite(value)&&value>=1)multiplier=Math.max(multiplier,Math.min(5,value));
      }
    }
    return {multiplier:Math.max(0.5,Math.min(5,multiplier)),blocked};
  }
  function edgeCost(world,from,to){
    if(!from||!to)return Infinity;
    const routeState=activeTerritoryRouteState(world,to.id);
    if(routeState.blocked)return Infinity;
    const cost=Math.max(0.25,terrainCost(to));
    if(!Number.isFinite(cost))return Infinity;
    const roads=world?.tileSets||{};
    const fromRoad=roads[from.id]==="road",toRoad=roads[to.id]==="road";
    return cost*(fromRoad&&toRoad?0.68:(fromRoad||toRoad?0.82:1))*routeState.multiplier;
  }
  class MinHeap{
    constructor(){this.items=[];}
    push(item){
      const a=this.items;a.push(item);let i=a.length-1;
      while(i>0){const p=(i-1)>>1;if(a[p].priority<=item.priority)break;a[i]=a[p];i=p;}
      a[i]=item;
    }
    pop(){
      const a=this.items;if(!a.length)return null;
      const root=a[0],last=a.pop();
      if(a.length){let i=0;while(true){const l=i*2+1,r=l+1;if(l>=a.length)break;let c=l;if(r<a.length&&a[r].priority<a[l].priority)c=r;if(a[c].priority>=last.priority)break;a[i]=a[c];i=c;}a[i]=last;}
      return root;
    }
    get size(){return this.items.length;}
  }
  function findRoute(tiles,world,originId,destinationId){
    const map=getTileMap(tiles),origin=String(originId||""),destination=String(destinationId||"");
    if(!map.has(origin)||!map.has(destination))throw new Error("The origin or destination territory does not exist.");
    if(origin===destination)return {path:[origin],cost:0,legCosts:[]};
    const distances=new Map([[origin,0]]),previous=new Map(),queue=new MinHeap();
    queue.push({id:origin,priority:0,sequence:heapSequence++});
    while(queue.size){
      const current=queue.pop(),known=distances.get(current.id);
      if(current.priority>known+1e-9)continue;
      if(current.id===destination)break;
      const tile=map.get(current.id);
      for(const neighborId of tile.neighbors||[]){
        const nextId=String(neighborId),next=map.get(nextId);
        if(!next)continue;
        const step=edgeCost(world,tile,next);
        if(!Number.isFinite(step))continue;
        const candidate=known+step;
        if(candidate+1e-9>=(distances.get(nextId)??Infinity))continue;
        distances.set(nextId,candidate);previous.set(nextId,{id:current.id,cost:step});
        queue.push({id:nextId,priority:candidate,sequence:heapSequence++});
      }
    }
    if(!distances.has(destination))throw new Error("No passable land route connects those territories.");
    const path=[destination],legCosts=[];
    let cursor=destination;
    while(cursor!==origin){
      const p=previous.get(cursor);
      if(!p)throw new Error("The route could not be reconstructed.");
      legCosts.unshift(p.cost);cursor=p.id;path.unshift(cursor);
    }
    return {path,cost:distances.get(destination),legCosts};
  }
  function speedForMember(member){
    if(!member||typeof member!=="object")return 10;
    const race=String(member.race||member.unitKey||"human").toLowerCase().replace(/[ -]/g,"_");
    let speed=Number(member.speed??member.baseSpeed??member.speedStat??RACE_SPEED[race]??10);
    if(!Number.isFinite(speed)||speed<=0)speed=RACE_SPEED[race]||10;
    const hp=Number(member.hp),maxHp=Number(member.maxHp??member.unitMaxHp);
    if(maxHp>0&&hp/maxHp<0.5)speed*=0.85;
    const mana=Number(member.mana),maxMana=Number(member.baseMaxMana??member.maxMana);
    if(maxMana>0&&Number.isFinite(mana)&&mana/maxMana<=0.5)speed*=0.65;
    const wounds=Array.isArray(member.wounds)?member.wounds:[];
    let woundPenalty=0;
    for(const wound of wounds){
      const size={small:0.5,medium:1,large:1.5,critical:2,obliterated:2}[String(wound.size||"small")]||0.5;
      const treated=wound.bandaged?0.5:1,unhealed=1-Math.max(0,Math.min(1,Number(wound.healedPct)||0));
      woundPenalty+=0.12*size*treated*unhealed;
    }
    speed*=Math.max(0.35,1-Math.min(0.75,woundPenalty));
    const body=member.bodyParts||{};
    const loss=part=>{
      const p=body[part];if(!p)return 0;if(p.obliterated)return 1;
      return Math.max(0,Math.min(1,1-(Number(p.hp)||0)/Math.max(1,Number(p.maxHp)||1)));
    };
    const leg=Math.max(loss("leftLeg"),loss("rightLeg")),foot=Math.max(loss("leftFoot"),loss("rightFoot"));
    speed*=Math.max(0.35,1-leg*0.35-foot*0.2);
    speed*=Math.max(0.5,1-Math.max(0,Math.min(100,Number(member.pain)||0))*0.003);
    const effects=new Set((member.statusEffects||[]).map(x=>typeof x==="string"?x:x?.key));
    if(effects.has("slowed"))speed*=0.5;
    if(effects.has("hastened"))speed*=1.25;
    if(effects.has("crippled"))speed*=0.4;
    if(effects.has("disoriented"))speed*=0.5;
    if(effects.has("fracture"))speed*=0.5;
    if(effects.has("petrified"))speed*=0.1;
    return Math.max(1,Math.min(100,speed));
  }
  function calculateMarchPoints(members,options={}){
    if(Number.isFinite(Number(options.fixedMarchPoints)))return Math.max(0.25,Math.min(8,Number(options.fixedMarchPoints)));
    const roster=Array.isArray(members)?members.filter(Boolean):[];
    if(!roster.length)return Math.max(0.25,Math.min(8,Number(options.defaultMarchPoints)||1));
    let weighted=0,totalWeight=0,slowest=100;
    for(const member of roster){
      const speed=speedForMember(member),count=Math.max(1,Number(member.count)||1),weight=Math.sqrt(count);
      weighted+=speed*weight;totalWeight+=weight;slowest=Math.min(slowest,speed);
    }
    const average=weighted/Math.max(1,totalWeight);
    const bottleneck=average*0.85+slowest*0.15;
    return Math.max(0.25,Math.min(8,bottleneck/10));
  }
  function buildItinerary(route,marchPoints,departureDay){
    const points=Math.max(0.25,Number(marchPoints)||1),startDay=Math.max(1,Math.floor(Number(departureDay)||1));
    let cumulative=0;
    const steps=[];
    for(let i=1;i<route.path.length;i++){
      cumulative+=Number(route.legCosts[i-1])||1;
      const day=startDay+Math.max(1,Math.ceil(cumulative/points-1e-9));
      steps.push({tileId:route.path[i],fromId:route.path[i-1],toId:route.path[i],day});
    }
    return {steps,arrivalDay:startDay+Math.max(1,Math.ceil(route.cost/points-1e-9))};
  }
  function deterministicCooldown(id,day){
    let hash=2166136261;const value=String(id)+"|"+String(day);
    for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619);}
    return 3+(hash>>>0)%5;
  }
  function sameParty(a,b){return !!(a.partyId&&b.partyId&&String(a.partyId)===String(b.partyId));}
  function explicitlyHostile(a,b){
    if(!a||!b||a.id===b.id||sameParty(a,b))return false;
    const has=(arr,value)=>Array.isArray(arr)&&arr.some(item=>String(item).trim().toLowerCase()===String(value??"").trim().toLowerCase());
    return has(a.hostileExpeditionIds,b.id)||has(b.hostileExpeditionIds,a.id)||
      has(a.hostilePartyIds,b.partyId)||has(b.hostilePartyIds,a.partyId)||
      has(a.hostileToCountryIds,b.countryId)||has(b.hostileToCountryIds,a.countryId)||
      has(a.hostileToFactionIds,b.faction)||has(b.hostileToFactionIds,a.faction);
  }
  function itineraryFor(expedition){
    if(Array.isArray(expedition.itinerary))return expedition.itinerary;
    return [];
  }
  function conflictBetween(a,b){
    const rightTiles=new Map(),rightEdges=new Map();
    for(const step of itineraryFor(b)){
      const day=Number(step.day),occupied=b.kind==="player"?[step.toId]:[step.fromId,step.toId];
      for(const tileId of occupied){
        const tileKey=String(tileId)+"|"+day;
        if(!rightTiles.has(tileKey))rightTiles.set(tileKey,step);
      }
      const edgeKey=String(step.fromId)+"|"+String(step.toId)+"|"+day;
      rightEdges.set(edgeKey,step);
    }
    let best=null;
    for(const step of itineraryFor(a)){
      const day=Number(step.day),occupied=a.kind==="player"?[step.toId]:[step.fromId,step.toId];
      for(const tileId of occupied){
        const same=rightTiles.get(String(tileId)+"|"+day);
        if(same&&(!best||day<best.day))best={tileId,day,kind:"shared-territory"};
      }
      const reverse=rightEdges.get(String(step.toId)+"|"+String(step.fromId)+"|"+day);
      if(reverse&&(!best||day<best.day)){
        const meetingTile=a.kind==="player"?step.toId:(b.kind==="player"?reverse.toId:step.toId);
        best={tileId:meetingTile,day,kind:"opposing-march"};
      }
    }
    return best;
  }
  function queueEvent(e,event){
    e.events.push(event);
    e.events.sort((a,b)=>Number(a.day)-Number(b.day)||(Number(a.priority)||0)-(Number(b.priority)||0)||String(a.id).localeCompare(String(b.id)));
  }
  function purgeExpeditionEvents(e,expeditionId){
    const id=String(expeditionId);
    e.events=e.events.filter(event=>event.expeditionId!==id&&!(Array.isArray(event.expeditionIds)&&event.expeditionIds.map(String).includes(id)));
  }
  function scheduleConflicts(world,tiles,expedition,day){
    const e=ensure(world,day),existing=Object.values(e.parties).filter(other=>
      other.id!==expedition.id&&other.status==="in_transit"&&other.routeVersion>0&&explicitlyHostile(expedition,other));
    for(const other of existing){
      const conflict=conflictBetween(expedition,other);
      if(!conflict||conflict.day<=day)continue;
      const key=[expedition.id,other.id].sort().join("|")+"|"+conflict.tileId+"|"+conflict.day;
      if(e.events.some(item=>item.type==="encounter"&&item.key===key&&item.day>=day))continue;
      queueEvent(e,{
        id:idFor(e,"event"),type:"encounter",priority:0,day:conflict.day,key,
        tileId:conflict.tileId,kind:conflict.kind,expeditionIds:[expedition.id,other.id],
        routeVersions:{[expedition.id]:expedition.routeVersion,[other.id]:other.routeVersion}
      });
    }
  }
  function playerPartyRecord(e,raidPartyId,world){
    const key=String(raidPartyId||"legacy");
    const matched=Object.values(e.parties).filter(expedition=>
      expedition?.kind==="player"&&String(expedition.raidPartyId||"legacy")===key
    ).sort((a,b)=>Number(b.createdDay)-Number(a.createdDay)||
      (Number(String(b.id).split("-").pop())||0)-(Number(String(a.id).split("-").pop())||0)
    )[0]||null;
    if(matched)return matched;
    const legacy=e.parties[e.playerActiveId];
    return legacy?.kind==="player"&&!legacy.raidPartyId&&
      (key==="legacy"||String(world?.raidPartyId||"")===key)?legacy:null;
  }
  function partyRecord(e,partyId){
    return Object.values(e.parties).filter(p=>p.kind!=="player"&&String(p.partyId||"")===String(partyId||"")&&["in_transit","arrived","encounter"].includes(p.status)).sort((a,b)=>Number(b.createdDay)-Number(a.createdDay)||(Number(String(b.id).split("-").pop())||0)-(Number(String(a.id).split("-").pop())||0))[0]||null;
  }
  function prepareRoute(world,tiles,origin,destination,day,marchPoints){
    const route=findRoute(tiles,world,origin,destination);
    if(route.path.length<2)throw new Error("Choose a destination different from the current territory.");
    const timing=buildItinerary(route,marchPoints,day);
    return {route,timing};
  }
  function dispatchNPC(world,tiles,options={}){
    const day=Math.max(1,Math.floor(Number(options.day)||1)),e=ensure(world,day);
    const partyId=String(options.partyId||"");
    const demonLordId=String(options.demonLordId||(String(options.kind||"")==="rival_demon_lord"?partyId:"")||"");
    let previousExpedition=null;
    if(partyId){
      const previous=partyRecord(e,partyId);previousExpedition=previous;
      if(previous&&["in_transit","encounter"].includes(previous.status))throw new Error("This party is already travelling or engaged.");
      if(previous&&day<=Number(previous.orderLockUntilDay||0))throw new Error("This party is recovering from its last expedition and cannot be redirected yet.");
    }
    const warId=options.warId?String(options.warId):null;
    const warSide=options.warSide?String(options.warSide):null;
    if(warId){
      if(!warManagement)throw new Error("War management is not loaded.");
      const war=warManagement.getWar(world,warId,day*3);
      if(!war||war.status!=="active")throw new Error("The requested war is not active.");
      if(!["attacker","defender"].includes(warSide))throw new Error("A war expedition must identify its side.");
      if(!warManagement.canDeployWarParty(world,warId,warSide,day*3))throw new Error("This war side already has ten outgoing parties deployed.");
    } else if(demonLordId){
      const deployed=countOrdinaryDeployedExpeditions(world,demonLordId,day)-(isDeployedExpedition(previousExpedition)&&!previousExpedition?.warId?1:0);
      if(deployed>=MAX_DEMON_LORD_PARTIES)throw new Error("This Demon Lord already has three parties deployed.");
    }
    if(demonLordId)assertNoDeployedMemberOverlap(world,demonLordId,Array.isArray(options.members)?options.members:[],previousExpedition?.id,day);
    const origin=String(options.originTileId||""),destination=String(options.destinationTileId||"");
    if(!warId&&warManagement){
      const protectedSite=world?.expeditions?.scheduler?.dungeonSites?.find(site=>String(site.tileId)===destination);
      if(protectedSite?.ownerDemonLordId&&warManagement.isProtectedFromOutside(world,
        {type:"demon_lord",id:String(protectedSite.ownerDemonLordId)},day*3))
        throw new Error("That Demon Lord is protected by an active divine war.");
    }
    const members=Array.isArray(options.members)?options.members:[];
    const marchPoints=calculateMarchPoints(members,{fixedMarchPoints:options.marchPoints});
    const prepared=prepareRoute(world,tiles,origin,destination,day,marchPoints);
    const dispatchFaction=String(options.faction||"").toLowerCase().replace(/[ _-]/g,"");
    const orderRestricted=(options.forbidDemonLordOwnedTilesBeforeDay31===true||dispatchFaction==="order")&&day<=30;
    if(orderRestricted){
      const ownerByTile=world?.territoryDemonLordOwners||{};
      const siteOwners=new Map(list(world?.expeditions?.scheduler?.dungeonSites)
        .filter(site=>site?.ownerDemonLordId).map(site=>[String(site.tileId),String(site.ownerDemonLordId)]));
      const tileById=new Map(list(tiles).map(tile=>[String(tile?.id||""),tile]));
      const blockedTile=prepared.route.path.find(tileId=>{
        const key=String(tileId),raw=world?.owners?.[key],tile=tileById.get(key);
        const owner=String(ownerByTile[key]||raw?.demonLordId||raw?.ownerDemonLordId||
          raw?.ownerId&&raw?.ownerType==="demon_lord"&&raw.ownerId||
          tile?.demonLordId||tile?.ownerDemonLordId||siteOwners.get(key)||"");
        const ownerFaction=String(raw?.ownerFaction||tile?.ownerFaction||"").toLowerCase();
        return !!owner||ownerFaction==="demon_lord"||ownerFaction==="chaos"&&!!(tile?.demonLordOwned||raw?.demonLordOwned);
      });
      if(blockedTile)throw new Error("ORDER travel cannot enter Demon Lord-owned territory before day 31.");
    }
    const id=idFor(e,"expedition"),expedition={
      id,kind:String(options.kind||"npc"),partyId:partyId||null,demonLordId:demonLordId||null,
      warId,warSide,warParty:!!warId,
      raidPartySlot:Number.isInteger(Number(options.raidPartySlot))?Number(options.raidPartySlot):null,
      name:String(options.name||"Unknown Expedition"),
      countryId:options.countryId||null,faction:options.faction||null,
      originTileId:origin,destinationTileId:destination,currentTileId:origin,visibleTileId:origin,
      route:prepared.route.path,legCosts:prepared.route.legCosts,totalRouteCost:prepared.route.cost,
      marchPoints,departureDay:day,arrivalDay:prepared.timing.arrivalDay,
      itinerary:prepared.timing.steps,routeVersion:1,status:"in_transit",
      mission:options.mission||"travel",missionStatus:"travelling",
      hostileExpeditionIds:(options.hostileExpeditionIds||[]).map(String),
      hostilePartyIds:(options.hostilePartyIds||[]).map(String),
      hostileToCountryIds:(options.hostileToCountryIds||[]).map(String),
      hostileToFactionIds:(options.hostileToFactionIds||[]).map(String),
      orderLockUntilDay:0,memberIds:[...new Set(members.map(member=>String(member?.id||"")).filter(Boolean))],
      membersSnapshot:options.eventOwned===true
        ?members.map(member=>cloneRecord(member))
        :members.map(m=>({id:m.id||null,speed:speedForMember(m)})),
      eventOwned:options.eventOwned===true,sourceEventId:options.sourceEventId||null,
      createdDay:day
    };
    if(previousExpedition){previousExpedition.status="archived";previousExpedition.missionStatus="superseded";previousExpedition.archivedDay=day;}
    e.parties[id]=expedition;
    queueEvent(e,{id:idFor(e,"event"),type:"arrival",priority:1,day:expedition.arrivalDay,expeditionId:id,routeVersion:1});
    scheduleConflicts(world,tiles,expedition,day);
    return cloneRecord(expedition);
  }
  function cloneRecord(record){
    return JSON.parse(JSON.stringify(record));
  }
  function getPlayerExpedition(world,day,raidPartyId){
    const e=ensure(world,day);
    if(raidPartyId!==undefined&&raidPartyId!==null)return playerPartyRecord(e,raidPartyId,world);
    const id=e.playerActiveId;
    return id?e.parties[id]||null:null;
  }
  function getPlayerExpeditions(world,day){
    return Object.values(ensure(world,day).parties).filter(expedition=>
      expedition?.kind==="player"&&isDeployedExpedition(expedition)
    ).sort((a,b)=>Number(a.createdDay)-Number(b.createdDay)||String(a.id).localeCompare(String(b.id)));
  }
  function createPlayerRecord(world,tiles,options={}){
    const day=Math.max(1,Math.floor(Number(options.day)||1)),e=ensure(world,day);
    const origin=String(options.originTileId||""),destination=String(options.destinationTileId||"");
    const members=Array.isArray(options.members)?options.members:[];
    const marchPoints=calculateMarchPoints(members,{fixedMarchPoints:options.marchPoints});
    const prepared=prepareRoute(world,tiles,origin,destination,day,marchPoints);
    const id=idFor(e,"player-expedition"),expedition={
      id,kind:"player",partyId:"player",demonLordId:"player",
      raidPartyId:String(options.raidPartyId||"legacy"),name:String(options.name||"Your Raiding Party"),
      originTileId:origin,homeTileId:String(options.homeTileId||origin),destinationTileId:destination,currentTileId:origin,visibleTileId:origin,
      countryId:options.countryId||null,faction:String(options.faction||"chaos").toLowerCase(),
      route:prepared.route.path,legCosts:prepared.route.legCosts,totalRouteCost:prepared.route.cost,
      marchPoints,departureDay:day,arrivalDay:prepared.timing.arrivalDay,
      itinerary:prepared.timing.steps,routeVersion:1,status:"in_transit",
      mission:options.mission||"player_raid",missionStatus:"travelling",
      routeIndex:0,edgeProgress:0,orderLockUntilDay:0,
      hostileExpeditionIds:(options.hostileExpeditionIds||[]).map(String),
      hostilePartyIds:(options.hostilePartyIds||[]).map(String),
      hostileToCountryIds:(options.hostileToCountryIds||[]).map(String),
      hostileToFactionIds:(options.hostileToFactionIds||[]).map(String),
      memberIds:[...new Set(members.map(member=>String(member?.id||"")).filter(Boolean))],
      memberSnapshot:members.map(member=>({id:String(member?.id||""),name:String(member?.name||member?.unitKey||"Member"),count:Math.max(1,Number(member?.count)||1)})),
      createdDay:day
    };
    e.parties[id]=expedition;e.playerActiveId=id;
    scheduleConflicts(world,tiles,expedition,day);
    return cloneRecord(expedition);
  }
  function dispatchPlayer(world,tiles,options={}){
    const e=ensure(world,options.day),raidPartyId=String(options.raidPartyId||"legacy");
    const existing=getPlayerExpedition(world,options.day,raidPartyId);
    if(!Array.isArray(options.members)||!options.members.length)throw new Error("Select at least one member for your raiding party before dispatching.");
    const protectedSite=world?.expeditions?.scheduler?.dungeonSites?.find(site=>String(site.tileId)===String(options.destinationTileId));
    if(!options.warId&&protectedSite?.ownerDemonLordId&&warManagement?.isProtectedFromOutside(world,
      {type:"demon_lord",id:String(protectedSite.ownerDemonLordId)},Math.max(1,Math.floor(Number(options.day)||1))*3))
      throw new Error("That Demon Lord is protected by an active divine war.");
    if(!options.warId&&warManagement?.isTerritoryProtected(world,options.destinationTileId,options.day))
      throw new Error("That recently absorbed territory is protected from raids for one game day.");
    if(existing&&["in_transit","encounter"].includes(existing.status))throw new Error("This raiding party is already travelling or engaged. Redirect it or resolve the encounter first.");
    const warId=options.warId?String(options.warId):null,warSide=options.warSide?String(options.warSide):null;
    if(warId){
      if(!warManagement)throw new Error("War management is not loaded.");
      const currentTurn=Math.max(1,Math.floor(Number(options.day)||1))*3;
      const war=warManagement.getWar(world,warId,currentTurn);
      if(!war||war.status!=="active"||!["attacker","defender"].includes(warSide)||
        !warManagement.canDeployWarParty(world,warId,warSide,currentTurn))
        throw new Error("This war side cannot deploy another party.");
    }else{
      const deployed=countOrdinaryDeployedExpeditions(world,"player",options.day)-(isDeployedExpedition(existing)&&!existing?.warId?1:0);
      if(deployed>=MAX_DEMON_LORD_PARTIES)throw new Error("Your Demon Lord already has three parties deployed. Recall a party home before sending another.");
    }
    assertNoDeployedMemberOverlap(world,"player",options.members,existing?.id,options.day);
    if(existing){
      purgeExpeditionEvents(e,existing.id);
      existing.status="archived";existing.missionStatus="superseded";existing.archivedDay=Number(options.day)||1;
    }
    const expedition=createPlayerRecord(world,tiles,{...options,raidPartyId,warId,warSide,warParty:!!warId});
    if(warId){
      const persisted=e.parties[String(expedition.id)];
      if(persisted){
        persisted.warId=warId;persisted.warSide=warSide;persisted.warParty=true;
      }
      const war=warManagement.getWar(world,warId,Math.max(1,Math.floor(Number(options.day)||1))*3);
      war.partyIdsBySide[warSide]=list(war.partyIdsBySide?.[warSide]);
      if(!war.partyIdsBySide[warSide].includes(String(expedition.id)))war.partyIdsBySide[warSide].push(String(expedition.id));
    }
    return cloneRecord(e.parties[String(expedition.id)]||expedition);
  }
  function redirectPlayer(world,tiles,destinationTileId,day,members,raidPartyId,warAssignment=null){
    const e=ensure(world,day),expedition=getPlayerExpedition(world,day,raidPartyId);
    if(!expedition)throw new Error("You do not have an active raiding expedition.");
    if(expedition.status==="encounter")throw new Error("Your party is engaged in an encounter and cannot change its destination.");
    const origin=String(expedition.currentTileId||expedition.originTileId),destination=String(destinationTileId||"");
    const roster=Array.isArray(members)?members:[];
    const marchPoints=calculateMarchPoints(roster);
    const persistedExpedition=e.parties[String(expedition.id)]||expedition;
    const requestedWarId=warAssignment?.warId?String(warAssignment.warId):null;
    const requestedWarSide=warAssignment?.warSide?String(warAssignment.warSide):null;
    const currentTurn=Math.max(1,Math.floor(Number(day)||1))*3;
    let requestedWar=null;
    if(requestedWarId){
      if(!warManagement)throw new Error("War management is not loaded.");
      requestedWar=warManagement.getWar(world,requestedWarId,currentTurn);
      if(!requestedWar||requestedWar.status!=="active"||!["attacker","defender"].includes(requestedWarSide))
        throw new Error("The selected divine war or war side is no longer active.");
      const alreadyInSameSlot=String(expedition.warId||"")===requestedWarId&&String(expedition.warSide||"")===requestedWarSide;
      if(!alreadyInSameSlot&&!warManagement.canDeployWarParty(world,requestedWarId,requestedWarSide,currentTurn))
        throw new Error("This war side already has ten outgoing parties deployed.");
    }
    // Route validation precedes the slot mutation, so an impassable destination
    // cannot strand the party in a war assignment it never reached.
    const prepared=origin===destination?null:prepareRoute(world,tiles,origin,destination,day,marchPoints);
    const previousWarId=String(persistedExpedition.warId||""),previousWarSide=String(persistedExpedition.warSide||"");
    if(previousWarId&&previousWarSide&&warManagement){
      const previousWar=warManagement.getWar(world,previousWarId,currentTurn);
      if(previousWar?.partyIdsBySide?.[previousWarSide]){
        previousWar.partyIdsBySide[previousWarSide]=list(previousWar.partyIdsBySide[previousWarSide])
          .filter(id=>String(id)!==String(expedition.id));
      }
    }
    persistedExpedition.warId=requestedWarId;
    persistedExpedition.warSide=requestedWarId?requestedWarSide:null;
    persistedExpedition.warParty=!!requestedWarId;
    if(requestedWar){
      requestedWar.partyIdsBySide=requestedWar.partyIdsBySide||{attacker:[],defender:[]};
      requestedWar.partyIdsBySide[requestedWarSide]=list(requestedWar.partyIdsBySide[requestedWarSide]);
      if(!requestedWar.partyIdsBySide[requestedWarSide].includes(String(expedition.id))){
        requestedWar.partyIdsBySide[requestedWarSide].push(String(expedition.id));
      }
    }
    if(origin===destination){
      purgeExpeditionEvents(e,expedition.id);persistedExpedition.routeVersion++;persistedExpedition.destinationTileId=destination;persistedExpedition.route=[origin];persistedExpedition.legCosts=[];persistedExpedition.routeIndex=0;persistedExpedition.edgeProgress=0;persistedExpedition.status="arrived";persistedExpedition.visibleTileId=origin;persistedExpedition.itinerary=[];persistedExpedition.arrivalDay=day;
      persistedExpedition.returningHome=String(destination)===String(persistedExpedition.homeTileId);
      if(persistedExpedition.returningHome){persistedExpedition.missionStatus="returned";persistedExpedition.returningHome=false;persistedExpedition.returnedDay=day;}
      else persistedExpedition.missionStatus="stopped";
      return cloneRecord(persistedExpedition);
    }
    purgeExpeditionEvents(e,expedition.id);persistedExpedition.routeVersion++;
    persistedExpedition.originTileId=origin;persistedExpedition.destinationTileId=destination;persistedExpedition.visibleTileId=origin;
    persistedExpedition.route=prepared.route.path;persistedExpedition.legCosts=prepared.route.legCosts;
    persistedExpedition.totalRouteCost=prepared.route.cost;persistedExpedition.marchPoints=marchPoints;
    persistedExpedition.departureDay=day;persistedExpedition.arrivalDay=prepared.timing.arrivalDay;
    persistedExpedition.itinerary=prepared.timing.steps;persistedExpedition.routeIndex=0;persistedExpedition.edgeProgress=0;
    persistedExpedition.status="in_transit";
    persistedExpedition.returningHome=String(destination)===String(persistedExpedition.homeTileId);
    persistedExpedition.missionStatus=persistedExpedition.returningHome?"returning":"travelling";
    persistedExpedition.redirectedDay=day;
    scheduleConflicts(world,tiles,persistedExpedition,day);
    return cloneRecord(persistedExpedition);
  }
  function recallPlayer(world,tiles,day,members,raidPartyId){
    const expedition=getPlayerExpedition(world,day,raidPartyId);
    if(!expedition)throw new Error("You do not have an active raiding expedition.");
    if(expedition.currentTileId===expedition.homeTileId){
      purgeExpeditionEvents(ensure(world,day),expedition.id);
      expedition.destinationTileId=expedition.homeTileId;expedition.status="arrived";expedition.missionStatus="returned";
      expedition.returningHome=false;expedition.returnedDay=day;
      expedition.arrivalDay=day;expedition.itinerary=[];expedition.route=[expedition.currentTileId];expedition.legCosts=[];
      return cloneRecord(expedition);
    }
    redirectPlayer(world,tiles,expedition.homeTileId,day,members,raidPartyId);
    expedition.returningHome=true;expedition.missionStatus="returning";
    return cloneRecord(expedition);
  }
  function movePlayerOneDay(world,tiles,expedition,day,members){
    if(!expedition||expedition.status!=="in_transit")return null;
    const points=calculateMarchPoints(members,{defaultMarchPoints:expedition.marchPoints||1});
    expedition.marchPoints=points;
    let remaining=points,moved=0;
    while(remaining>1e-9&&expedition.routeIndex<expedition.route.length-1){
      const legIndex=expedition.routeIndex,cost=Math.max(0.01,Number(expedition.legCosts[legIndex])||1);
      const needed=Math.max(0,cost-(Number(expedition.edgeProgress)||0));
      if(remaining+1e-9>=needed){
        remaining-=needed;expedition.edgeProgress=0;
        expedition.routeIndex++;expedition.currentTileId=expedition.route[expedition.routeIndex];
        moved++;
      }else{
        expedition.edgeProgress=(Number(expedition.edgeProgress)||0)+remaining;
        remaining=0;
      }
    }
    expedition.visibleTileId=expedition.currentTileId;
    if(expedition.routeIndex>=expedition.route.length-1){
      purgeExpeditionEvents(ensure(world,day),expedition.id);
      expedition.status="arrived";
      if(expedition.returningHome&&String(expedition.currentTileId)===String(expedition.homeTileId)){
        expedition.missionStatus="returned";expedition.returningHome=false;expedition.returnedDay=day;
      }else expedition.missionStatus="arrived";
      expedition.arrivalDay=day;expedition.itinerary=[];
      expedition.totalTravelDays=Math.max(1,day-expedition.departureDay);
    }
    return {moved,currentTileId:expedition.currentTileId,status:expedition.status,marchPoints:points};
  }
  function processEncounter(world,event,day){
    const e=ensure(world,day),groups=(event.expeditionIds||[]).map(id=>e.parties[id]).filter(Boolean);
    if(groups.length!==2)return null;
    for(const group of groups){
      if(group.routeVersion!==event.routeVersions?.[group.id]||group.status!=="in_transit")return null;
      if(group.kind==="player"&&group.currentTileId!==event.tileId)return null;
    }
    if(!explicitlyHostile(groups[0],groups[1]))return null;
    const encounter={
      id:idFor(e,"encounter"),day,tileId:event.tileId,kind:event.kind||"shared-territory",
      expeditionIds:groups.map(group=>group.id),status:"pending",createdDay:day
    };
    e.encounters.push(encounter);if(e.encounters.length>100)e.encounters.splice(0,e.encounters.length-100);
    for(const group of groups){
      purgeExpeditionEvents(e,group.id);
      group.status="encounter";group.missionStatus="encounter";
      group.currentTileId=event.tileId;group.visibleTileId=event.tileId;
      group.encounterId=encounter.id;group.encounterDay=day;
    }
    const includesPlayer=groups.some(group=>group.kind==="player");
    e.notices.unshift({id:idFor(e,"notice"),day,type:"encounter",text:includesPlayer?"A hostile expedition intercepted your raiding party at "+event.tileId+".":"Two hostile expeditions encountered one another at "+event.tileId+"."});
    if(e.notices.length>40)e.notices.length=40;
    return encounter;
  }
  function processArrival(world,event,day){
    const e=ensure(world,day),expedition=e.parties[event.expeditionId];
    if(!expedition||expedition.kind==="player"||expedition.status!=="in_transit"||expedition.routeVersion!==event.routeVersion)return null;
    if(Number(expedition.arrivalDay)>day)return null;
    expedition.currentTileId=expedition.destinationTileId;
    expedition.visibleTileId=expedition.destinationTileId;
    expedition.status="arrived";expedition.missionStatus="ready";
    expedition.arrivedDay=day;
    const cooldown=deterministicCooldown(expedition.id,day);
    expedition.cooldownDays=cooldown;
    expedition.orderLockUntilDay=day+cooldown;
    purgeExpeditionEvents(e,expedition.id);
    return expedition;
  }
  function cancelExpedition(world,expeditionId,day=1,reason="cancelled"){
    const state=ensure(world,day),expedition=state.parties[String(expeditionId||"")];
    if(!expedition)return null;
    if(["encounter","arrived"].includes(String(expedition.status||""))&&expedition.dungeonAssaultCommitted!==true)
      return {cancelled:false,reason:"expedition_already_arrived_or_engaged"};
    purgeExpeditionEvents(state,expedition.id);
    expedition.status="archived";expedition.missionStatus="cancelled";
    expedition.cancelledDay=Math.max(1,Math.floor(Number(day)||1));
    expedition.cancelReason=String(reason||"cancelled").slice(0,240);
    expedition.route=[];expedition.itinerary=[];
    return cloneRecord(expedition);
  }
  function processDay(world,tiles,day,options={}){
    const e=ensure(world,day),target=Math.max(1,Math.floor(Number(day)||1));
    if(target<=e.lastProcessedDay)return {processed:false,day:target,playerMovement:null,events:[]};
    const results=[];
    for(let current=e.lastProcessedDay+1;current<=target;current++){
      const playerMovements=[];
      const players=Object.values(e.parties).filter(expedition=>
        expedition?.kind==="player"&&expedition.status==="in_transit"&&isDeployedExpedition(expedition)
      );
      for(const player of players){
        const members=typeof options.getPlayerMembers==="function"
          ?options.getPlayerMembers(current,cloneRecord(player))
          :options.playerMembers;
        const movement=movePlayerOneDay(world,tiles,player,current,members);
        if(movement)playerMovements.push({expeditionId:player.id,raidPartyId:player.raidPartyId||"legacy",...movement});
      }
      const due=[];
      while(e.events.length&&Number(e.events[0].day)<=current){
        const event=e.events.shift();
        let result=null;
        if(event.type==="encounter")result=processEncounter(world,event,current);
        else if(event.type==="arrival")result=processArrival(world,event,current);
        if(result)due.push({type:event.type,result});
      }
      e.lastProcessedDay=current;
      if(playerMovements.length||due.length)results.push({day:current,playerMovements,events:due});
    }
    return {processed:true,day:target,
      playerMovement:results.flatMap(r=>(r.playerMovements||[]).map(movement=>({day:r.day,...movement}))),
      events:results.flatMap(r=>r.events||[])};
  }
  function canReceiveNewDestination(expedition,day){
    if(!expedition||expedition.kind==="player"||expedition.status==="in_transit"||expedition.status==="encounter")return false;
    return Number(day)>Number(expedition.orderLockUntilDay||0);
  }
  function getVisibleMarkers(world,day){
    const e=ensure(world,day);
    return Object.values(e.parties).filter(p=>["in_transit","arrived","encounter"].includes(p.status)).map(p=>({
      id:p.id,kind:p.kind,name:p.name,tileId:p.status==="in_transit"&&p.kind==="npc"?p.originTileId:(p.visibleTileId||p.currentTileId||p.originTileId),
      status:p.status,destinationTileId:p.destinationTileId,partyId:p.partyId,encounterId:p.encounterId||null
    })).filter(marker=>!!marker.tileId);
  }
  function getDispatchSummary(world,tiles,originId,destinationId,members){
    const route=findRoute(tiles,world,originId,destinationId),marchPoints=calculateMarchPoints(members);
    const travelDays=Math.max(1,Math.ceil(route.cost/marchPoints-1e-9));
    return {path:route.path,totalRouteCost:route.cost,marchPoints,travelDays,arrivalDay:null};
  }
  function completeEncounter(world,encounterId,options={}){
    const e=ensure(world,options.day),encounter=e.encounters.find(item=>item.id===String(encounterId));
    if(!encounter)return null;
    encounter.status=options.outcome||"resolved";encounter.resolvedDay=Math.max(1,Number(options.day)||1);
    for(const id of encounter.expeditionIds){
      const group=e.parties[id];if(!group)continue;
      group.encounterId=null;group.status=options.statusByExpedition?.[id]||"arrived";
      group.missionStatus=options.missionStatusByExpedition?.[id]||"ready";
      group.currentTileId=options.positionByExpedition?.[id]||encounter.tileId;
      group.visibleTileId=group.currentTileId;
      purgeExpeditionEvents(e,group.id);
      if(group.kind!=="player"){group.cooldownDays=deterministicCooldown(group.id,encounter.resolvedDay);group.orderLockUntilDay=encounter.resolvedDay+group.cooldownDays;}
    }
    return cloneRecord(encounter);
  }
  return Object.freeze({
    VERSION,MAX_DEMON_LORD_PARTIES,ensure,findRoute,edgeCost,calculateMarchPoints,buildItinerary,dispatchNPC,dispatchPlayer,
    redirectPlayer,recallPlayer,processDay,getPlayerExpedition,getPlayerExpeditions,getDeployedExpeditions,countDeployedExpeditions,isDeployedExpedition,
    getVisibleMarkers,getDispatchSummary,cancelExpedition,
    canReceiveNewDestination,completeEncounter,deterministicCooldown,explicitlyHostile,
    purgeExpeditionEvents:(world,expeditionId,day=1)=>{
      const state=ensure(world,day),before=state.events.length;
      purgeExpeditionEvents(state,expeditionId);
      return before-state.events.length;
    }
  });
});