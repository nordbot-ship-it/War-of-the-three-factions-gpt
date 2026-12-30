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
 const api=Object.freeze({
  RACE_GESTATION_MODIFIERS,NORMAL_RACE_INTERVAL_MODIFIERS,NORMAL_OFFSPRING_RANGES,MAX_CREATURE_SIZE,MONSTER_DEN_CAPACITY,
  MAX_HYBRID_GESTATIONS,HYBRID_BASE_GESTATION_TURNS,HYBRID_SIZE_TURNS_PER_SIZE,
  normalizeSize,monsterDenHousingUsed,monsterDenCapacity,calculateHybridGestationTurns,
  calculateNormalBreedingInterval,rollNormalOffspring,normalBreedingFoodCost,hybridBreedingFoodCost,
  hybridApCommitmentRate,calculateHybridApCommitment,formatHybridRace
 });
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
 if(root)root.GameBreedingSystem=api;
})(typeof window!=="undefined"?window:globalThis);
