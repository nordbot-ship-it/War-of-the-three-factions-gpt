(function(root){
 "use strict";
 const RACE_GESTATION_MODIFIERS=Object.freeze({
  human:0,slime:-30,fairy:-15,elf:15,dwarf:15,beast:45,vampiric:45,
  oni:30,demonic:30,fallen_angel:80,dragon:120
 });
 const NORMAL_OFFSPRING_RANGES=Object.freeze({slime:Object.freeze({min:1,max:4})});
 const NORMAL_RACE_INTERVAL_MODIFIERS=Object.freeze({
  human:0,slime:0,fairy:0,elf:3,dwarf:3,beast:12,vampiric:15,
  oni:12,demonic:12,fallen_angel:24,dragon:90
 });
 const MAX_CREATURE_SIZE=10;
 const MONSTER_DEN_CAPACITY=20;
 const MAX_HYBRID_GESTATIONS=5;
 const HYBRID_BASE_GESTATION_TURNS=270;
 const HYBRID_SIZE_TURNS_PER_SIZE=20;
 const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
 const normalizeRace=value=>String(value||"human").toLowerCase().replace(/[ -]/g,"_");
 function normalizeSize(value){return clamp(Number(value)||1,.1,MAX_CREATURE_SIZE);}
 function monsterDenHousingUsed(size){return normalizeSize(size);}
 function monsterDenCapacity(roomsOrCount=1){const count=Array.isArray(roomsOrCount)?roomsOrCount.length:Math.max(0,Math.floor(Number(roomsOrCount)||0));return count*MONSTER_DEN_CAPACITY;}
 function calculateHybridGestationTurns(mother,father){
  const motherSize=normalizeSize(mother?.size),fatherSize=normalizeSize(father?.size);
  const sizeBasis=Math.max(motherSize,fatherSize,1);
  const modifiers=RACE_GESTATION_MODIFIERS;
  const raceBonus=(modifiers[normalizeRace(mother?.race)]??0)+(modifiers[normalizeRace(father?.race)]??0);
  return Math.max(1,Math.ceil(HYBRID_BASE_GESTATION_TURNS+HYBRID_SIZE_TURNS_PER_SIZE*(sizeBasis-1)+raceBonus));
 }
 function calculateNormalBreedingInterval(creature){
  const size=normalizeSize(creature?.size);
  const race=normalizeRace(creature?.race||creature?.raceFamily);
  return Math.max(1,Math.ceil(size*size*2.7+(NORMAL_RACE_INTERVAL_MODIFIERS[race]??0)));
 }
 function rollNormalOffspring(creature,random=Math.random){
  const race=normalizeRace(creature?.race||creature?.raceFamily),defaults=NORMAL_OFFSPRING_RANGES[race]||{min:1,max:1};
  const min=Math.max(1,Math.floor(Number(creature?.offspringMin??creature?.breeding?.offspringMin??defaults.min)));
  const max=Math.max(min,Math.floor(Number(creature?.offspringMax??creature?.breeding?.offspringMax??defaults.max)));
  return min+Math.floor(clamp(Number(random())||0,0,.999999999)* (max-min+1));
 }
 function normalBreedingFoodCost(size,offspringCount){
  return Math.max(1,Math.ceil(normalizeSize(size)*Math.max(1,Math.floor(Number(offspringCount)||1))/10));
 }
 function hybridBreedingFoodCost(motherSize,fatherSize){
  return Math.max(1,Math.ceil((normalizeSize(motherSize)+normalizeSize(fatherSize))*2));
 }
 function hybridApCommitmentRate(demonLordIsParent){
  return demonLordIsParent?.2:.1;
 }
 function calculateHybridApCommitment(maxAp,activeGestations){
  const active=(Array.isArray(activeGestations)?activeGestations:[]).slice(0,MAX_HYBRID_GESTATIONS);
  const rate=active.reduce((sum,gestation)=>sum+hybridApCommitmentRate(gestation?.demonLordIsParent===true),0);
  const maximum=Math.max(0,Number(maxAp)||0);
  return {rate:Math.min(1,rate),ap:Math.min(maximum,Math.ceil(maximum*rate-1e-9)),gestationCount:active.length,canStartAnother:active.length<MAX_HYBRID_GESTATIONS};
 }
 function formatHybridRace(motherRace,fatherRace){
  const label=value=>String(value||"Unknown").replace(/_/g," ").replace(/\b\w/g,char=>char.toUpperCase());
  return label(motherRace)+" • "+label(fatherRace);
 }

 function ensureBreedingState(state){
  if(!state||typeof state!=="object")throw new Error("A game state is required for creature breeding.");
  state.world=state.world&&typeof state.world==="object"?state.world:{};
  const breeding=state.world.creatureBreeding||(state.world.creatureBreeding={version:1,nextId:1,lastProcessedTurn:0,gestations:[],incidents:[]});
  breeding.version=1;
  breeding.nextId=Math.max(1,Math.floor(Number(breeding.nextId)||1));
  breeding.lastProcessedTurn=Math.max(0,Math.floor(Number(breeding.lastProcessedTurn)||0));
  breeding.gestations=Array.isArray(breeding.gestations)?breeding.gestations:[];
  breeding.incidents=Array.isArray(breeding.incidents)?breeding.incidents:[];
  return breeding;
 }
 function breedingId(state,prefix){const data=ensureBreedingState(state);return String(prefix||"breeding")+"-"+data.nextId++;}
 function normalizedGender(value){
  const gender=String(value||"").trim().toLowerCase();
  if(["male","m","man"].includes(gender))return "Male";
  if(["female","f","woman"].includes(gender))return "Female";
  return "";
 }
 function parentSkills(parent){
  const result={};
  const pools=parent?.skillPools&&typeof parent.skillPools==="object"?parent.skillPools:{};
  for(const [category,values] of Object.entries(pools)){
   const list=(Array.isArray(values)?values:[]).map(value=>typeof value==="string"?value:value?.id).filter(Boolean).map(String);
   if(list.length)result[category]=[...new Set(list)];
  }
  if(!Object.keys(result).length&&Array.isArray(parent?.skills)){
   const list=parent.skills.map(value=>typeof value==="string"?value:value?.id).filter(Boolean).map(String);
   if(list.length)result.active=[...new Set(list)];
  }
  return result;
 }
 function rankIndex(engine,value){
  const ranks=engine?.CHARACTER_STAT_RANKS||["F","E","D","C","B","A","S"];
  const index=ranks.indexOf(String(value||"F").toUpperCase());
  return index<0?0:index;
 }
 function maxParentStatRanks(engine,mother,father){
  const names=engine?.CHARACTER_STAT_NAMES||["Power","Body","Magic","Mana","Knowledge","Creation","Alchemy"];
  const ranks=engine?.CHARACTER_STAT_RANKS||["F","E","D","C","B","A","S"];
  const result={};
  for(const name of names){
   const a=mother.statRanks?.[name]||mother.stats?.[name]||mother.rank||"F";
   const b=father.statRanks?.[name]||father.stats?.[name]||father.rank||"F";
   result[name]=ranks[Math.max(rankIndex(engine,a),rankIndex(engine,b))]||"F";
  }
  return result;
 }
 function stableSkillSelection(values,count,seed){
  const list=[...new Set((values||[]).map(String).filter(Boolean))];
  let hash=2166136261;
  for(const char of String(seed||"")){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
  for(let i=list.length-1;i>0;i--){
   hash^=hash<<13;hash^=hash>>>17;hash^=hash<<5;
   const j=(hash>>>0)%(i+1);[list[i],list[j]]=[list[j],list[i]];
  }
  return list.slice(0,Math.min(list.length,Math.max(0,count))).sort();
 }
 function inheritSkillPools(mother,father,seed){
  const a=parentSkills(mother),b=parentSkills(father),result={};
  for(const category of new Set([...Object.keys(a),...Object.keys(b)])){
   const left=a[category]||[],right=b[category]||[];
   const inherited=[...stableSkillSelection(left,Math.ceil(left.length/2),seed+"|mother|"+category),
                    ...stableSkillSelection(right,Math.ceil(right.length/2),seed+"|father|"+category)];
   const unique=[...new Set(inherited)];
   if(unique.length)result[category]=unique;
  }
  return result;
 }
 function resolveHybridParent(state,reference,engine){
  const ref=typeof reference==="string"?(()=>{const [type,id]=reference.split(":",2);return {type,id};})():reference||{};
  const type=String(ref.type||"").toLowerCase(),id=String(ref.id||"");
  let source=null,parentType=type;
  if(type==="player"||type==="demon_lord")source=state.player;
  else if(type==="vassal")source=(state.vassals||[]).find(value=>String(value.id)===id&&value.status==="loyal");
  else if(type==="prisoner"){
   const prisoner=(state.prisoners||[]).find(value=>String(value.id)===id||String(value.capturedFromId)===id);
   source=prisoner?.character||prisoner?.snapshot||null;
   if(source)source={...source,__prisoner:prisoner};
  }else if(type==="unit"){
   source=(state.units||[]).find(value=>String(value.id)===id&&value.status==="captured");
   if(!source)source=(state.combat?.enemies||[]).find(value=>String(value.id)===id&&value.status==="captured");
  }
  if(!source)throw new Error("The selected hybrid parent is unavailable or is not in eligible custody.");
  if(type==="vassal"&&(source.gestationId||source.intelMissionId||source.expeditionId))throw new Error("A Vassal who is gestating or away on a mission cannot begin another breeding operation.");
  if(type==="unit"&&Number(source.count||1)!==1)throw new Error("Hybrid breeding requires an individual creature, not a multi-creature stack.");
  if(type==="unit"&&source.status!=="captured")throw new Error("Only an individually captured creature can be used as a hybrid parent.");
  const gender=normalizedGender(source.gender||source.sex);
  const race=normalizeRace(source.race||source.raceFamily||source.species||"human");
  let combatProfile=source.baseCombatProfile?JSON.parse(JSON.stringify(source.baseCombatProfile)):{};
  if(type==="vassal"&&engine?.vassalCombatStats){
   const stats=engine.vassalCombatStats(source),base=source.baseCombatProfile||{};
   combatProfile={hp:Number(base.hp||stats.hp),damage:Number(base.damage||stats.damage),
    speed:Number(base.speed||stats.speed),range:Number(base.range||stats.range),
    size:normalizeSize(base.size??stats.size),role:base.role||stats.role};
  }
  if(type==="player"){
   combatProfile={hp:Number(source.maxHp||source.hp)||100,damage:Number(source.damage)||5,speed:Number(source.baseSpeed||source.speed)||10,range:Number(source.range)||1,size:Number(source.size)||1,role:source.role||"melee"};
  }else{
   combatProfile={
    hp:Number(combatProfile.hp||source.maxHp||source.hp)||100,
    damage:Number(combatProfile.damage||source.damage)||5,
    speed:Number(combatProfile.speed||source.speed||source.baseSpeed)||10,
    range:Number(combatProfile.range||source.range)||1,
    size:normalizeSize(combatProfile.size??source.size),
    role:combatProfile.role||source.role||"melee"
   };
  }
  const prisoner=source.__prisoner||null;
  const sourceIdentityId=String(type==="prisoner"?(prisoner?.capturedFromId||source.id||id):(source.id||id));
  if(type==="demon_lord")parentType="player";
  return {
   type:parentType,identityKey:"character:"+sourceIdentityId,id:type==="prisoner"?(prisoner?.id||id):String(source.id||id),
   name:String(source.name||"Unknown parent"),gender,race,size:normalizeSize(combatProfile.size??source.size),
   speed:Number(combatProfile.speed||source.speed||source.baseSpeed)||10,
   rank:String(source.rank||"F"),level:Math.max(1,Math.floor(Number(source.level)||1)),
   statRanks:JSON.parse(JSON.stringify(source.statRanks||source.stats||{})),
   stats:JSON.parse(JSON.stringify(source.stats||{})),skillPools:parentSkills(source),
   equipment:JSON.parse(JSON.stringify(source.equipment||{})),
   baseCombatProfile:combatProfile,damage:Number(combatProfile.damage)||1,
   maxHp:Number(combatProfile.hp)||Number(source.maxHp||source.hp)||100,
   elementalAffinity:source.elementalAffinity||null,
   originalOwnerType:String(prisoner?.originalOwnerType||prisoner?.ownerType||source.originalOwnerType||source.ownerType||
     (prisoner?.ownerDemonLordId||prisoner?.originalOwnerDemonLordId||source.ownerDemonLordId||source.originalOwnerDemonLordId?"demonLord":prisoner?.countryId?"country":"")).trim(),
   originalOwnerId:String(prisoner?.originalOwnerId||prisoner?.ownerDemonLordId||prisoner?.originalOwnerDemonLordId||
     source.originalOwnerId||source.ownerId||source.ownerDemonLordId||source.originalOwnerDemonLordId||prisoner?.countryId||"")||null,
   originalOwnerName:prisoner?.originalOwnerName||prisoner?.ownerName||source.originalOwnerName||source.ownerName||prisoner?.countryName||null,
   prisonerId:prisoner?.id||null,
   capturedFromId:prisoner?.capturedFromId||source.capturedFromId||null,
   isCaptured:!!prisoner||type==="unit",
   displayRace:String(source.displayRace||source.title||source.characterTitle||race.replace(/_/g," ")),
   sourceSnapshot:JSON.parse(JSON.stringify(source))
  };
 }
 function activeGestations(state){
  return ensureBreedingState(state).gestations.filter(value=>value&&value.status==="gestating");
 }
 function gestatingParent(state,type,id){
  return activeGestations(state).some(item=>(item.motherRef?.type===type&&String(item.motherRef.id)===String(id))||(item.fatherRef?.type===type&&String(item.fatherRef.id)===String(id)));
 }
 function startHybridGestation(state,motherReference,fatherReference,engine){
  if(Number(state.player?.level||1)<3||state.player?.raceChosen!==true||normalizeRace(state.player?.race)==="demon_lord")throw new Error("Choose a qualifying Demon Lord race at level 3 before creating hybrid Vassals.");
  const data=ensureBreedingState(state),mother=resolveHybridParent(state,motherReference,engine),father=resolveHybridParent(state,fatherReference,engine);
  if(mother.identityKey===father.identityKey||mother.type===father.type&&mother.id===father.id)
   throw new Error("A creature cannot be paired with itself.");
  if(!mother.gender||!father.gender||mother.gender===father.gender)throw new Error("Hybrid parents must be one Male and one Female.");
  if(activeGestations(state).length>=MAX_HYBRID_GESTATIONS)throw new Error("A Demon Lord may maintain no more than five concurrent hybrid gestations.");
  for(const parent of [mother,father])if(gestatingParent(state,parent.type,parent.id))throw new Error(parent.name+" is already committed to a hybrid gestation.");
  const motherIsCarrying=mother.gender==="Female";
  const maternal=motherIsCarrying?mother:father, paternal=motherIsCarrying?father:mother;
  const gestationTurns=calculateHybridGestationTurns(maternal,paternal);
  const gestation={
   id:breedingId(state,"gestation"),status:"gestating",
   motherRef:{type:maternal.type,id:maternal.id},fatherRef:{type:paternal.type,id:paternal.id},
   motherSnapshot:maternal,fatherSnapshot:paternal,
   totalTurns:gestationTurns,remainingTurns:gestationTurns,progressTurns:0,
   foodPerTurn:hybridBreedingFoodCost(maternal.size,paternal.size),
   demonLordIsParent:[maternal,paternal].some(parent=>["player","demon_lord"].includes(parent.type)),
   ownerDemonLordId:String(state.player?.id||"player"),
   startedTurn:Math.max(1,Number(state.meta?.turn)||1),startedDay:Math.max(1,Number(state.meta?.day)||1),
   inheritedStatRanks:maxParentStatRanks(engine,maternal,paternal),
   inheritedSkillPools:inheritSkillPools(maternal,paternal,String(data.nextId)+"|"+maternal.id+"|"+paternal.id),
   originalOwner:{type:maternal.isCaptured?maternal.originalOwnerType:null,id:maternal.isCaptured?maternal.originalOwnerId:null,name:maternal.isCaptured?maternal.originalOwnerName:null},
   incidentId:null
  };
  const capturedParent=[maternal,paternal].find(parent=>parent.isCaptured&&parent.prisonerId);
  if(capturedParent){
   const incident={id:breedingId(state,"forced-breeding"),gestationId:gestation.id,
    captivePrisonerId:capturedParent.prisonerId,capturedFromId:capturedParent.capturedFromId,
    captiveName:capturedParent.name,captiveRace:capturedParent.race,
    originalOwnerType:capturedParent.originalOwnerType,originalOwnerId:capturedParent.originalOwnerId,
    originalOwnerName:capturedParent.originalOwnerName,responsibleDemonLordId:gestation.ownerDemonLordId,
    discoveredByOwners:{},createdTurn:state.meta?.turn||1,createdDay:state.meta?.day||1,status:"hidden"};
   gestation.incidentId=incident.id;data.incidents.push(incident);
   const prisoner=(state.prisoners||[]).find(value=>value.id===capturedParent.prisonerId);
   if(prisoner){prisoner.forcedBreedingIncidentId=incident.id;prisoner.activeGestationId=gestation.id;}
  }
  for(const parent of [maternal,paternal]){
   if(parent.type==="vassal"){const v=(state.vassals||[]).find(value=>value.id===parent.id);if(v)v.gestationId=gestation.id;}
  }
  data.gestations.push(gestation);
  if(engine?.addEvent)engine.addEvent(state,"breeding",maternal.name+" and "+paternal.name+" began a "+gestationTurns+"-turn hybrid gestation.");
  return JSON.parse(JSON.stringify(gestation));
 }
 function parentStillAvailable(state,reference){
  if(reference?.type==="player"||reference?.type==="demon_lord")return !!state.player;
  if(reference?.type==="vassal")return (state.vassals||[]).some(value=>value.id===reference.id&&value.status==="loyal");
  if(reference?.type==="prisoner")return (state.prisoners||[]).some(value=>value.id===reference.id||value.capturedFromId===reference.id);
  if(reference?.type==="unit")return (state.units||[]).some(value=>value.id===reference.id&&value.status==="captured")||(state.combat?.enemies||[]).some(value=>value.id===reference.id&&value.status==="captured");
  return false;
 }
 function clearGestationLocks(state,gestation){
  for(const reference of [gestation.motherRef,gestation.fatherRef]){
   if(reference?.type==="vassal"){const v=(state.vassals||[]).find(value=>value.id===reference.id);if(v&&v.gestationId===gestation.id)delete v.gestationId;}
   if(reference?.type==="prisoner"){const p=(state.prisoners||[]).find(value=>value.id===reference.id);if(p&&p.activeGestationId===gestation.id)delete p.activeGestationId;}
  }
 }
 function cancelHybridGestation(state,gestationId,reason,engine){
  const gestation=activeGestations(state).find(value=>value.id===String(gestationId));
  if(!gestation)return false;
  gestation.status="cancelled";gestation.cancelledTurn=state.meta?.turn||1;gestation.cancelReason=String(reason||"cancelled");
  clearGestationLocks(state,gestation);
  if(engine?.addEvent)engine.addEvent(state,"breeding","Hybrid gestation "+gestation.id+" was cancelled: "+gestation.cancelReason);
  return true;
 }
 function cancelGestationsForPrisoner(state,prisoner,reason,engine){
  const id=String(prisoner?.id||prisoner?.capturedFromId||prisoner||"");
  let cancelled=0;
  for(const gestation of activeGestations(state)){
   if([gestation.motherRef,gestation.fatherRef].some(ref=>ref?.type==="prisoner"&&(String(ref.id)===id||String(gestation.motherSnapshot.capturedFromId)===id||String(gestation.fatherSnapshot.capturedFromId)===id))){
    if(cancelHybridGestation(state,gestation.id,reason||"The captive was rescued or released.",engine))cancelled++;
   }
  }
  return cancelled;
 }
 function availableFoodCount(state,engine){
  if(typeof engine?.availableFoodItems==="function")return engine.availableFoodItems(state);
  return (state.inventory?.items||[]).reduce((sum,item)=>{
   const def=globalThis.GameItemCatalog?.get?.(item.catalogId||item.key||item.id)||{};
   return sum+(String(item.category||def.category||"").toLowerCase()==="food"?Math.max(0,Math.floor(Number(item.count??1)||0)):0);
  },0);
 }
 function consumeFood(state,count,engine){
  if(typeof engine?.consumeFoodItems==="function")return engine.consumeFoodItems(state,count);
  if(count>availableFoodCount(state,engine))return false;
  let remaining=count;
  for(let i=0;i<(state.inventory?.items||[]).length&&remaining>0;){
   const item=state.inventory.items[i],def=globalThis.GameItemCatalog?.get?.(item.catalogId||item.key||item.id)||{};
   if(String(item.category||def.category||"").toLowerCase()!=="food"){i++;continue;}
   const available=Math.max(0,Math.floor(Number(item.count??1)||0)),used=Math.min(available,remaining);
   item.count=available-used;remaining-=used;
   if(item.count<=0)state.inventory.items.splice(i,1);else i++;
  }
  return remaining===0;
 }
 function denHousingUsed(state,denId){
  return (state.units||[]).filter(unit=>unit.status==="active"&&!unit.vassalId&&String(unit.housingDenId||"")===String(denId))
   .reduce((sum,unit)=>sum+normalizeSize(unit.size||unit.totalSize/Math.max(1,Number(unit.count)||1))*Math.max(1,Number(unit.count)||1),0);
 }
 function availableDen(state,size){
  const rooms=(state.dungeon?.rooms||[]).filter(room=>room.template==="monster_den");
  return rooms.find(room=>denHousingUsed(state,room.id)+Math.max(0,Number(size)||0)<=MONSTER_DEN_CAPACITY+1e-9)||null;
 }
 function freeOffspringTile(state,floorId){
  const f=(state.dungeon?.floors||[]).find(value=>value.id===(floorId||"floor-1"));
  if(!f)return null;
  const occupied=new Set((state.units||[]).filter(unit=>unit.status==="active"&&unit.floorId===f.id&&unit.position).map(unit=>unit.position.x+","+unit.position.y));
  const rooms=new Set((state.dungeon?.rooms||[]).filter(room=>room.floorId===f.id).map(room=>room.x+","+room.y));
  const tile=(f.cells||[]).find(cell=>cell?.type==="empty"&&!cell.room&&!occupied.has(cell.x+","+cell.y)&&!rooms.has(cell.x+","+cell.y));
  return tile?{x:tile.x,y:tile.y}:null;
 }
 function assignToBreedingChamber(state,unitId,roomId){
  const unit=(state.units||[]).find(value=>value.id===String(unitId)&&value.status==="active"&&!value.vassalId);
  if(!unit||!unit.unitKey)throw new Error("Select an active creature stack for normal breeding.");
  const room=(state.dungeon?.rooms||[]).find(value=>value.id===String(roomId)&&value.template==="breeding_chamber");
  if(!room)throw new Error("Select an existing Breeding Chamber.");
  unit.breedingChamberId=room.id;unit.breedingElapsedTurns=0;
  unit.breedingIntervalTurns=calculateNormalBreedingInterval(unit);
  unit.pendingOffspringCount=null;
  room.breedingUnitIds=Array.isArray(room.breedingUnitIds)?room.breedingUnitIds:[];
  if(!room.breedingUnitIds.includes(unit.id))room.breedingUnitIds.push(unit.id);
  return {unitId:unit.id,roomId:room.id,intervalTurns:unit.breedingIntervalTurns};
 }
 function assignCreatureHousing(state,unitId,denId){
  const unit=(state.units||[]).find(value=>value.id===String(unitId)&&value.status==="active"&&!value.vassalId);
  if(!unit||!unit.unitKey)throw new Error("Select an active creature stack for housing.");
  const room=(state.dungeon?.rooms||[]).find(value=>value.id===String(denId)&&value.template==="monster_den");
  if(!room)throw new Error("Select an existing Monster Den.");
  const previous=unit.housingDenId;unit.housingDenId=null;
  if(denHousingUsed(state,room.id)+normalizeSize(unit.size||1)*Math.max(1,Number(unit.count)||1)>MONSTER_DEN_CAPACITY+1e-9){unit.housingDenId=previous||null;throw new Error("That Monster Den does not have enough size-capacity.");}
  unit.housingDenId=room.id;
  return {unitId:unit.id,denId:room.id,used:denHousingUsed(state,room.id),capacity:MONSTER_DEN_CAPACITY};
 }
 function createHybridOffspring(state,gestation,engine){
  const mother=gestation.motherSnapshot,father=gestation.fatherSnapshot;
  const physical=mother.baseCombatProfile||{};
  const baseCombatProfile={
   hp:Number(physical.hp||mother.maxHp)||100,damage:Number(physical.damage||mother.damage)||1,
   speed:Number(physical.speed||mother.speed)||10,range:Number(physical.range||1)||1,
   size:normalizeSize(physical.size??mother.size),role:physical.role||"melee"
  };
  const display=String(mother.race).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase())+" • "+String(father.displayRace||father.race).replace(/_/g," ").replace(/\b\w/g,c=>c.toUpperCase());
  const character={
   name:mother.name+" × "+father.name+" Hybrid",race:mother.race,hybridBaseRace:father.race,
   hybridDisplayName:display,method:"hybrid_breeding",level:1,rank:"F",gender:Math.random()<.5?"Male":"Female",
   size:baseCombatProfile.size,speed:baseCombatProfile.speed,baseCombatProfile,
   statRanks:JSON.parse(JSON.stringify(gestation.inheritedStatRanks||{})),
   skills:[],skillPools:JSON.parse(JSON.stringify(gestation.inheritedSkillPools||{})),
   inheritedSkillPool:JSON.parse(JSON.stringify(gestation.inheritedSkillPools||{})),
   hybridParents:{motherId:mother.id,motherType:mother.type,fatherId:father.id,fatherType:father.type},
   hybridMotherRace:mother.race,hybridFatherRace:father.race
  };
  const child=engine.createVassal(state,character,{allowOverCap:true});
  const canonical=(state.vassals||[]).find(value=>value.id===child.id)||child;
  canonical.isHybridVassal=true;canonical.gender=character.gender;
  canonical.hybridMotherRace=mother.race;canonical.hybridFatherRace=father.race;
  canonical.hybridParents=character.hybridParents;canonical.inheritedSkillPool=character.inheritedSkillPool;
  canonical.hybridDisplayName=display;canonical.hybridBaseRace=father.race;canonical.level=1;canonical.xp=0;
  gestation.status="completed";gestation.completedTurn=state.meta?.turn||1;gestation.offspringVassalId=canonical.id;
  clearGestationLocks(state,gestation);
  if(engine?.addEvent)engine.addEvent(state,"breeding",canonical.name+" was born as a level-1 hybrid Vassal ("+display+").",{vassalId:canonical.id,gestationId:gestation.id});
  return JSON.parse(JSON.stringify(canonical));
 }
 function processNormalBreeding(state,engine,turn){
  const result={processed:0,births:0,starved:0,waitingForHousing:0};
  for(const unit of [...(state.units||[])]){
   if(unit.status!=="active"||unit.vassalId||!unit.unitKey||!unit.breedingChamberId)continue;
   const chamber=(state.dungeon?.rooms||[]).find(room=>room.id===unit.breedingChamberId&&room.template==="breeding_chamber");
   if(!chamber){delete unit.breedingChamberId;delete unit.breedingElapsedTurns;continue;}
   const def=engine?.catalogs?.units?.[unit.unitKey]||{};
   const interval=Math.max(1,Math.floor(Number(unit.breedingIntervalTurns)||calculateNormalBreedingInterval({...def,...unit})));
   unit.breedingIntervalTurns=interval;
   unit.breedingElapsedTurns=Math.max(0,Math.floor(Number(unit.breedingElapsedTurns)||0))+1;
   if(unit.breedingElapsedTurns<interval){result.processed++;continue;}
   if(!Number.isFinite(Number(unit.pendingOffspringCount))||Number(unit.pendingOffspringCount)<1)
    unit.pendingOffspringCount=rollNormalOffspring({...def,...unit});
   const offspring=Math.max(1,Math.floor(Number(unit.pendingOffspringCount)||1));
   const childSize=normalizeSize(def.size||unit.size||1),den=availableDen(state,childSize*offspring);
   if(!den){result.waitingForHousing++;continue;}
   const position=freeOffspringTile(state,unit.floorId||"floor-1");
   if(!position){result.waitingForHousing++;continue;}
   const food=normalBreedingFoodCost(childSize,offspring);
   if(!consumeFood(state,food,engine)){
    unit.breedingElapsedTurns=0;unit.pendingOffspringCount=null;result.starved++;continue;
   }
   const summoned=engine.summonUnit(state,unit.unitKey,offspring,position,true);
   // summonUnit returns a defensive clone; mutate the authoritative stored stack.
   const child=(state.units||[]).find(value=>value.id===summoned.id)||summoned;
   child.housingDenId=den.id;child.bredFromUnitId=unit.id;
   child.level=1;child.xp=0;child.skills=[];child.equipment={};
   unit.breedingElapsedTurns=0;unit.pendingOffspringCount=null;result.births+=offspring;result.processed++;
   if(engine?.addEvent)engine.addEvent(state,"breeding",offspring+" level-1 "+(def.name||unit.name)+" offspring were born and housed in "+den.name+".",{parentUnitId:unit.id,offspringUnitId:child.id,roomId:den.id});
  }
  return result;
 }
 function addPrisonerIntelFacts(state,operation){
  const id=String(operation?.targetId||"");
  const prisoner=(state.prisoners||[]).find(value=>value.id===id||value.capturedFromId===id);
  if(!prisoner?.forcedBreedingIncidentId)return [];
  const incident=ensureBreedingState(state).incidents.find(value=>value.id===prisoner.forcedBreedingIncidentId);
  if(!incident||incident.status!=="hidden")return [];
  return [{key:"forced_breeding_incident",value:incident.captiveName+" is being held for forced hybrid breeding by a Demon Lord.",observations:{incidentId:incident.id,gestationId:incident.gestationId,captivePrisonerId:incident.captivePrisonerId,responsibleDemonLordId:incident.responsibleDemonLordId},turn:state.meta?.turn||1,confidence:75,verified:false}];
 }
 function discoverForcedBreedingForDemonLord(state,ownerId,prisonerId,engine){
  const data=ensureBreedingState(state),id=String(prisonerId||"");
  const prisoner=(state.prisoners||[]).find(value=>value.id===id||value.capturedFromId===id);
  const incident=data.incidents.find(value=>value.captivePrisonerId===prisoner?.id||value.capturedFromId===id);
  if(!incident)return null;
  const ownerType=String(incident.originalOwnerType||"").toLowerCase().replace(/[_ -]/g,"");
  if(!["demonlord","demon"].includes(ownerType)||String(incident.originalOwnerId||"")!==String(ownerId))return null;
  incident.discoveredByOwners=incident.discoveredByOwners||{};
  const key="demonlord:"+String(ownerId);
  if(incident.discoveredByOwners[key])return null;
  incident.discoveredByOwners[key]={turn:state.meta?.turn||1,day:state.meta?.day||1};
  incident.status="discovered";
  const root=engine?.ensureIntelligenceSystems?.(state);
  if(root){
   const owner=root.demonLord;
   owner.dossiers=owner.dossiers&&typeof owner.dossiers==="object"?owner.dossiers:{};
   owner.dossiers.prisoners=owner.dossiers.prisoners&&typeof owner.dossiers.prisoners==="object"?owner.dossiers.prisoners:{};
   const dossier=owner.dossiers.prisoners[String(prisoner?.id||id)]||(owner.dossiers.prisoners[String(prisoner?.id||id)]={id:String(prisoner?.id||id),name:incident.captiveName,level:0,facts:[]});
   dossier.level=Math.max(1,Number(dossier.level)||0);dossier.lastUpdatedTurn=state.meta?.turn||1;
   dossier.facts.push({key:"forced_breeding_incident",value:incident.captiveName+" is being held for forced hybrid breeding by "+incident.responsibleDemonLordId+".",
    source:"Vassal field intelligence",turn:state.meta?.turn||1,confidence:75,verified:false,incidentId:incident.id});
   if(dossier.facts.length>30)dossier.facts.splice(0,dossier.facts.length-30);
   if(engine?.addDemonLordIntelReport)engine.addDemonLordIntelReport(state,{type:"forced_breeding_discovery",title:"Forced breeding discovered: "+incident.captiveName,
    summary:"A Vassal field expedition confirmed that "+incident.captiveName+" is being forcibly bred by a rival Demon Lord.",
    source:"Vassal field intelligence",sourceType:"vassal expedition",confidence:75,verified:false,intelligenceLevel:1,
    targetType:"prisoner",targetId:String(prisoner?.id||id),facts:[{key:"forced_breeding_incident",value:"Confirmed forced hybrid breeding.",source:"Vassal field intelligence",turn:state.meta?.turn||1,confidence:75,verified:false,incidentId:incident.id}]});
  }
  if(incident.responsibleDemonLordId&&String(incident.responsibleDemonLordId)!==String(ownerId)){
   try{engine?.adjustRelationship?.(state,String(ownerId),incident.responsibleDemonLordId,{trust:-50,bond:-30},"The Demon Lord discovered that its captive was being forcibly bred.");}catch(error){}
   try{engine?.adjustDiplomacyFear?.(state,String(ownerId),incident.responsibleDemonLordId,25);}catch(error){}
  }
  if(engine?.addEvent)engine.addEvent(state,"intelligence","A Demon Lord discovered forced breeding of "+incident.captiveName+". A severe relationship penalty was recorded.",{ownerId,incidentId:incident.id});
  return incident;
 }
 function discoverForcedBreeding(state,countryId,prisonerId,engine){
  const data=ensureBreedingState(state),id=String(prisonerId||"");
  const prisoner=(state.prisoners||[]).find(value=>value.id===id||value.capturedFromId===id);
  const incident=data.incidents.find(value=>value.captivePrisonerId===prisoner?.id||value.capturedFromId===id);
  if(!incident||incident.discoveredByOwners?.["country:"+countryId])return null;
  if(String(incident.originalOwnerId||"")!==String(countryId)||incident.originalOwnerType!=="country")return null;
  incident.discoveredByOwners=incident.discoveredByOwners||{};
  incident.discoveredByOwners["country:"+countryId]={turn:state.meta?.turn||1,day:state.meta?.day||1};
  incident.status="discovered";
  if(engine?.recordOrderThreat)try{engine.recordOrderThreat(state,"dungeon_killings",{country:incident.originalOwnerName||countryId,character:incident.captiveName,multiplier:5,forcedBreeding:true,responsibleDemonLordId:incident.responsibleDemonLordId});}catch(error){}
  if(engine?.adjustRelationship){
   const registry=state.world?.order?.namedAdventurers,country=registry?.countries?.[countryId];
   const leader=registry?.governmentHeads?.[country?.leaderId]||registry?.adventurers?.[country?.leaderId];
   if(leader?.id)try{engine.adjustRelationship(state,leader.id,incident.responsibleDemonLordId,{trust:-50,bond:-30},"The country discovered that its captive was being forcibly bred.");}catch(error){}
  }
  // The urgent quest is attached to the authoritative country record and is
  // executed by the existing rescue_captive objective and prisoner-cell rescue.
  if(incident.captiveRace==="human"&&prisoner){
   const registry=state.world?.order?.namedAdventurers,country=registry?.countries?.[countryId];
   if(country){
    const existing=country.urgentRescueQuest;
    if(!existing||existing.incidentId!==incident.id||["completed","cancelled"].includes(String(existing.status||""))){
     country.urgentRescueQuest={id:incident.id,incidentId:incident.id,questType:"urgent_forced_breeding_rescue",
      title:"URGENT: Rescue "+incident.captiveName,priority:"urgent",objective:"rescue_captive",
      targetType:"prisoner",targetId:prisoner.id,targetName:incident.captiveName,
      countryId,requiredRank:"B",minimumLevel:30,rewardAmount:25000,rewardCurrency:"gold",
      fundingCountryId:countryId,status:"pending",autoAssignAfterDay:(state.meta?.day||1)+1,
      createdTurn:state.meta?.turn||1,createdDay:state.meta?.day||1};
    }
   }
  }
  if(engine?.addEvent)engine.addEvent(state,"intelligence","A country discovered forced breeding of "+incident.captiveName+". A severe threat increase and urgent rescue quest were recorded.",{countryId,incidentId:incident.id});
  return incident;
 }
 function processUrgentRescueAssignments(state,engine){
  const registry=engine?.ensureOrderSystems?.(state)?.namedAdventurers||state.world?.order?.namedAdventurers;
  if(!registry?.countries)return [];
  const day=Math.max(1,Number(state.meta?.day)||1),turn=Math.max(1,Number(state.meta?.turn)||1),assigned=[];
  const rankOrder=engine?.CHARACTER_STAT_RANKS||["F","E","D","C","B","A","S"];
  const rankScore=value=>Math.max(0,rankOrder.indexOf(String(value||"F").toUpperCase()));
  for(const country of Object.values(registry.countries)){
   const quest=country?.urgentRescueQuest;
   if(!quest)continue;
   if(quest.status==="assigned"){
    const party=registry.parties?.[String(quest.assignedPartyId||"")];
    if(!party||state.combat?.active||quest.lastAutoDispatchAttemptTurn===turn||typeof engine?.startOrderExplorationRaid!=="function")continue;
    quest.lastAutoDispatchAttemptTurn=turn;
    try{
     engine.startOrderExplorationRaid(state,{countryId:country.id,partyId:party.id,objective:"rescue_captive",
      dungeonRank:quest.requiredRank||"B",distance:0,quest});
     assigned.push({countryId:country.id,partyId:party.id,questId:quest.id,dispatched:true});
    }catch(error){
     quest.lastAutoDispatchError=String(error?.message||error);
    }
    continue;
   }
   if(quest.status!=="pending"||day<Number(quest.autoAssignAfterDay||Infinity))continue;
   const parties=(country.partyIds||[]).map(id=>registry.parties?.[String(id)]).filter(party=>{
    if(!party||party.status!=="active"||party.intelMissionId||party.raidMissionId||party.worldRaidExpeditionId)return false;
    const members=(party.memberIds||[]).map(id=>registry.adventurers?.[String(id)]).filter(member=>
     member&&member.status==="active"&&member.availableForAdventure!==false);
    const bestRank=Math.max(-1,...members.map(member=>rankScore(member.overallRank||member.rank)));
    const bestLevel=Math.max(0,...members.map(member=>Number(member.level)||0));
    return bestRank>=rankScore(quest.requiredRank||"B")&&bestLevel>=Math.max(1,Number(quest.minimumLevel)||30);
   }).map(party=>{
    const members=(party.memberIds||[]).map(id=>registry.adventurers?.[String(id)]).filter(member=>
     member&&member.status==="active"&&member.availableForAdventure!==false);
    return {party,bestRank:Math.max(0,...members.map(member=>rankScore(member.overallRank||member.rank))),
     bestLevel:Math.max(0,...members.map(member=>Number(member.level)||0)),roster:members.length};
   }).sort((a,b)=>b.bestRank-a.bestRank||b.bestLevel-a.bestLevel||b.roster-a.roster||String(a.party.id).localeCompare(String(b.party.id)));
   const selected=parties[0]?.party;
   if(!selected)continue;
   quest.assignedPartyId=String(selected.id);quest.assignedDay=day;quest.assignmentType="automatic";
   quest.status="assigned";selected.urgentRescueQuestId=quest.id;
   assigned.push({countryId:country.id,partyId:selected.id,questId:quest.id,dispatched:false});
   if(engine?.addEvent)engine.addEvent(state,"intelligence","A high-ranking Adventurer party was automatically assigned to the urgent rescue of "+quest.targetName+".",{countryId:country.id,partyId:selected.id,questId:quest.id});
  }
  // Assignment and dispatch are separate phases so an existing active battle cannot
  // block the country's urgent quest. The next safe world turn retries automatically.
  return assigned;
 }
 function processTurn(state,engine,options={}){
  const data=ensureBreedingState(state),turn=Math.max(1,Math.floor(Number(options.turn??state.meta?.turn)||1));
  if(data.lastProcessedTurn>=turn)return {processed:false,turn};
  data.lastProcessedTurn=turn;
  const normal=processNormalBreeding(state,engine,turn);
  const rescueAssignments=processUrgentRescueAssignments(state,engine);
  const active=activeGestations(state),ap=calculateHybridApCommitment(Number(state.player?.apMax)||100,active);
  let progressed=0,pausedForFood=0,cancelled=0,births=0;
  for(const gestation of [...active]){
   if(!parentStillAvailable(state,gestation.motherRef)||!parentStillAvailable(state,gestation.fatherRef)){
    if(cancelHybridGestation(state,gestation.id,"A parent was rescued, released, or is no longer available.",engine))cancelled++;
    continue;
   }
   if(!consumeFood(state,Math.max(1,Number(gestation.foodPerTurn)||1),engine)){pausedForFood++;continue;}
   gestation.progressTurns=Math.min(gestation.totalTurns,Number(gestation.progressTurns||0)+1);
   gestation.remainingTurns=Math.max(0,gestation.totalTurns-gestation.progressTurns);progressed++;
   if(gestation.remainingTurns<=0){createHybridOffspring(state,gestation,engine);births++;}
  }
  if(options.chargeAP!==false)state.player.ap=Math.max(0,(Number(state.player.ap)||0)-ap.ap);
  return {processed:true,turn,normal,rescueAssignments,gestationsProgressed:progressed,gestationsPausedForFood:pausedForFood,cancelled,births,apCommitted:options.chargeAP===false?0:ap.ap,activeGestations:activeGestations(state).length};
 }
 function isVassalGestating(state,vassalId){return (state.vassals||[]).some(value=>value.id===String(vassalId)&&!!value.gestationId&&activeGestations(state).some(item=>item.id===value.gestationId));}
 function forecastFood(state,engine,turns=9){
  const horizon=Math.max(1,Math.floor(Number(turns)||9)),current=availableFoodCount(state,engine);
  const gestationFood=activeGestations(state).reduce((sum,item)=>sum+Math.max(1,Number(item.foodPerTurn)||1)*horizon,0);
  let normalFood=0;
  for(const unit of state.units||[]){
   if(unit.status!=="active"||!unit.breedingChamberId)continue;
   const interval=Math.max(1,Math.floor(Number(unit.breedingIntervalTurns)||calculateNormalBreedingInterval(unit)));
   const due=Math.floor((Math.max(0,Number(unit.breedingElapsedTurns)||0)+horizon)/interval);
   if(due<=0)continue;
   const definition=engine?.catalogs?.units?.[unit.unitKey]||{};
   const race=normalizeRace(definition.race||unit.race||"human");
   const range=NORMAL_OFFSPRING_RANGES[race]||{min:1,max:1};
   const minimum=Math.max(1,Math.floor(Number(unit.offspringMin??definition.offspringMin??range.min)));
   const maximum=Math.max(minimum,Math.floor(Number(unit.offspringMax??definition.offspringMax??range.max)));
   const expected=(minimum+maximum)/2;
   normalFood+=due*normalBreedingFoodCost(unit.size||definition.size,expected);
  }
  return {current,gestationFood,normalFood,forecast:gestationFood+normalFood,shortfall:Math.max(0,gestationFood+normalFood-current),horizonTurns:horizon};
 }
 function findEliteHybridPair(state,engine){
  if(activeGestations(state).length>=MAX_HYBRID_GESTATIONS)return null;
  const candidates=[];
  const add=(type,id)=>{
   try{
    const parent=resolveHybridParent(state,{type,id},engine);
    if(!parent.gender||gestatingParent(state,parent.type,parent.id))return;
    const rank=Math.max(rankIndex(engine,parent.rank),...Object.values(parent.statRanks||{}).map(value=>rankIndex(engine,value)));
    const score=rank*100+Math.max(1,Number(parent.level)||1);
    candidates.push({parent,reference:{type,id:String(id)},score,rank});
   }catch(error){}
  };
  const player=state.player||{};
  if(player.id&&normalizedGender(player.gender||player.sex))add("player","player");
  for(const vassal of state.vassals||[])if(vassal.status==="loyal"&&!vassal.intelMissionId&&!vassal.expeditionId&&!vassal.gestationId)add("vassal",vassal.id);
  for(const prisoner of state.prisoners||[])add("prisoner",prisoner.id);
  for(const unit of [...(state.units||[]),...(state.combat?.enemies||[])])if(unit.status==="captured"&&Number(unit.count||1)===1)add("unit",unit.id);
  let best=null;
  for(const first of candidates)for(const second of candidates){
   if(first===second||first.reference.type===second.reference.type&&first.reference.id===second.reference.id)continue;
   if(first.parent.gender===second.parent.gender)continue;
   if(Math.max(first.rank,second.rank)<5&&Math.max(Number(first.parent.level)||1,Number(second.parent.level)||1)<10)continue;
   const mother=first.parent.gender==="Female"?first:second,father=first.parent.gender==="Male"?first:second;
   const score=mother.score+father.score;
   if(!best||score>best.score)best={motherRef:mother.reference,fatherRef:father.reference,score,mother:mother.parent,father:father.parent};
  }
  return best?{motherRef:best.motherRef,fatherRef:best.fatherRef,score:best.score,motherName:best.mother.name,fatherName:best.father.name}:null;
 }
 const api=Object.freeze({
  RACE_GESTATION_MODIFIERS,NORMAL_RACE_INTERVAL_MODIFIERS,NORMAL_OFFSPRING_RANGES,MAX_CREATURE_SIZE,MONSTER_DEN_CAPACITY,
  MAX_HYBRID_GESTATIONS,HYBRID_BASE_GESTATION_TURNS,HYBRID_SIZE_TURNS_PER_SIZE,
  normalizeSize,monsterDenHousingUsed,monsterDenCapacity,calculateHybridGestationTurns,
  calculateNormalBreedingInterval,rollNormalOffspring,normalBreedingFoodCost,hybridBreedingFoodCost,
  hybridApCommitmentRate,calculateHybridApCommitment,formatHybridRace,
  ensureBreedingState,startHybridGestation,cancelHybridGestation,cancelGestationsForPrisoner,
  assignToBreedingChamber,assignCreatureHousing,denHousingUsed,processTurn,isVassalGestating,
  addPrisonerIntelFacts,discoverForcedBreeding,discoverForcedBreedingForDemonLord,processUrgentRescueAssignments,forecastFood,findEliteHybridPair,availableFoodCount
 });
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.GameBreedingSystem=api;
})(typeof window!=="undefined"?window:globalThis);
