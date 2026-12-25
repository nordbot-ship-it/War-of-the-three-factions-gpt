(function(root,factory){
  const api=factory();
  if(typeof module!=="undefined"&&module.exports)module.exports=api;
  if(root)root.WorldTileCombat=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const RANK_WEIGHT=Object.freeze({F:1,E:1.18,D:1.42,C:1.72,B:2.12,A:2.65,S:3.35});
  function hash(value){
    let h=2166136261;const text=String(value??"");
    for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
    return h>>>0;
  }
  function clamp(n,min,max){return Math.max(min,Math.min(max,n))}
  function clone(value){return JSON.parse(JSON.stringify(value))}
  function rankWeight(rank){return RANK_WEIGHT[String(rank||"F").toUpperCase()]||1}
  function population(member){return Math.max(1,Math.floor(Number(member?.count)||1))}
  function memberPower(member){
    const level=Math.max(1,Number(member?.level)||1);
    const rank=Math.max(rankWeight(member?.overallRank),rankWeight(member?.classRank));
    const stats=Object.values(member?.statRanks||{}).reduce((sum,rankName)=>sum+rankWeight(rankName),0);
    const numericStats=Object.values(member?.stats||{}).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0);
    const weapon=Math.max(0,Number(member?.weaponRating)||0),armor=Math.max(0,Number(member?.armorRating)||0);
    const speed=Math.max(1,Number(member?.speed)||10);
    const maxHp=Math.max(1,Number(member?.maxHp)||1),hp=clamp(Number(member?.hp)||maxHp,0,maxHp);
    const vitality=.35+.65*(hp/maxHp);
    const perUnit=(12+rank*14+level*1.4+stats*1.2+Math.min(30,numericStats*.08)+weapon*.35+armor*.22+speed*.25)*vitality;
    return Math.max(.1,perUnit*Math.sqrt(population(member)));
  }
  function totalPopulation(members){return members.reduce((sum,member)=>sum+population(member),0)}
  function sideStrength(members){return members.reduce((sum,member)=>sum+memberPower(member),0)}
  function casualtyAllocation(members,target,seed,sideId){
    let remaining=Math.max(0,Math.floor(target)),updates=[],casualties=0,survivors=0;
    const ordered=members.map((member,index)=>({
      member,index,pop:population(member),power:memberPower(member),
      tie:hash(seed+"|"+sideId+"|"+String(member.id||index))
    })).sort((a,b)=>(a.power/a.pop)-(b.power/b.pop)||a.tie-b.tie);
    const byIndex=new Map();
    for(const entry of ordered){
      const member=entry.member,pop=entry.pop;
      let loss=Math.min(pop,remaining);
      if(member.memberType==="player"){
        loss=0;
        const maxHp=Math.max(1,Number(member.maxHp)||1);
        byIndex.set(entry.index,{memberId:member.id,dead:false,hpRemaining:Math.max(1,Math.round(maxHp*.42)),maxHp});
        survivors+=pop;
        continue;
      }
      if(pop===1&&loss>0){
        byIndex.set(entry.index,{memberId:member.id,dead:true,countRemaining:0,hpRemaining:0,maxHp:Math.max(1,Number(member.maxHp)||1)});
      }else{
        const countRemaining=pop-loss,maxHp=Math.max(1,Number(member.maxHp)||1);
        const hpLoss=loss>0?Math.round(maxHp*clamp(.16+loss/pop*.38,.16,.62)):0;
        byIndex.set(entry.index,{memberId:member.id,dead:false,countRemaining,hpRemaining:Math.max(1,Math.round((Number(member.hp)||maxHp)-hpLoss)),maxHp});
      }
      remaining-=loss;casualties+=loss;survivors+=pop-loss;
    }
    for(let i=0;i<members.length;i++){
      if(!byIndex.has(i)){
        const member=members[i],maxHp=Math.max(1,Number(member.maxHp)||1);
        byIndex.set(i,{memberId:member.id,dead:false,countRemaining:population(member),hpRemaining:Math.max(1,Number(member.hp)||maxHp),maxHp});
        survivors+=population(member);
      }
    }
    updates=members.map((member,index)=>byIndex.get(index));
    return {memberUpdates:updates,casualties,survivors};
  }
  function resolveEncounter(world,encounterId,options={}){
    if(!world||typeof world!=="object")throw new Error("A world state is required for tile combat.");
    const expeditions=world.expeditions;
    if(!expeditions||typeof expeditions!=="object")throw new Error("The world expedition registry is not initialized.");
    expeditions.battles=Array.isArray(expeditions.battles)?expeditions.battles:[];
    const encounter=expeditions.encounters?.find(item=>item.id===String(encounterId));
    if(!encounter)throw new Error("The world encounter no longer exists.");
    if(encounter.battleId){
      const existing=expeditions.battles.find(item=>item.id===encounter.battleId);
      if(existing)return clone(existing);
    }
    if(encounter.status!=="pending")throw new Error("This world encounter has already been resolved or cancelled.");
    const groups=(encounter.expeditionIds||[]).map(id=>expeditions.parties?.[id]).filter(Boolean);
    if(groups.length!==2||groups.some(group=>group.status!=="encounter"||group.encounterId!==encounter.id))throw new Error("Both expedition parties must be present at the encounter tile.");
    const members=groups.map(group=>Array.isArray(group.membersSnapshot)?group.membersSnapshot:[]);
    if(members.some(roster=>!roster.length))throw new Error("Both expeditions need stored member snapshots before a battle can resolve.");
    const strengths=members.map(sideStrength);
    if(strengths.some(value=>!Number.isFinite(value)||value<=0))throw new Error("The expedition combat strengths are invalid.");
    const seed=String(encounter.id)+"|"+String(encounter.day)+"|"+String(encounter.tileId);
    const roll=(hash(seed+"|initiative")%10000)/10000;
    const scores=strengths.map((strength,index)=>strength*(.94+roll*.12+(hash(seed+"|side|"+index)%1000)/10000));
    const winnerIndex=scores[0]===scores[1]?(hash(seed+"|tie")%2):(scores[0]>scores[1]?0:1);
    const loserIndex=1-winnerIndex,winnerId=groups[winnerIndex].id,loserId=groups[loserIndex].id;
    const margin=Math.abs(scores[winnerIndex]-scores[loserIndex])/Math.max(1,scores[winnerIndex]+scores[loserIndex]);
    const winnerPopulation=totalPopulation(members[winnerIndex]),loserPopulation=totalPopulation(members[loserIndex]);
    const winnerLossRatio=clamp(.035+margin*.22,.04,.17);
    const loserLossRatio=clamp(.22+margin*.65,.22,.68);
    const winnerLosses=winnerPopulation>1?Math.min(winnerPopulation-1,Math.max(0,Math.round(winnerPopulation*winnerLossRatio))):0;
    const loserLosses=Math.min(loserPopulation,Math.max(1,Math.round(loserPopulation*loserLossRatio)));
    const allocated=[];
    for(let i=0;i<2;i++){
      const isWinner=i===winnerIndex,target=isWinner?winnerLosses:loserLosses;
      allocated[i]=casualtyAllocation(members[i],target,seed,groups[i].id);
    }
    const rounds=2+(hash(seed+"|rounds")%5);
    const battleId="world-battle-"+hash(seed+"|"+groups.map(group=>group.id).sort().join("|")).toString(16);
    const sides=groups.map((group,index)=>({
      expeditionId:group.id,kind:group.kind,countryId:group.countryId||null,partyId:group.partyId||null,
      name:group.name||"Expedition",winner:index===winnerIndex,casualties:allocated[index].casualties,
      survivors:allocated[index].survivors,initialMembers:members[index].length,initialPopulation:totalPopulation(members[index]),
      strength:Math.round(strengths[index]*100)/100,memberUpdates:allocated[index].memberUpdates
    }));
    const battle={
      id:battleId,encounterId:encounter.id,tileId:encounter.tileId,kind:encounter.kind||"route-intersection",
      day:Number(encounter.day)||Number(options.day)||1,rounds,winnerExpeditionId:winnerId,loserExpeditionId:loserId,
      sides,createdDay:Number(options.day)||Number(encounter.day)||1,
      summary:groups[winnerIndex].name+" defeated "+groups[loserIndex].name+" at territory "+encounter.tileId+"."
    };
    const statusByExpedition={},missionStatusByExpedition={},positionByExpedition={};
    for(let i=0;i<2;i++){
      const group=groups[i],isWinner=i===winnerIndex,result=allocated[i];
      statusByExpedition[group.id]=result.survivors>0?"arrived":"wiped";
      missionStatusByExpedition[group.id]=isWinner?"victorious":(result.survivors>0?"retreated":"wiped");
      positionByExpedition[group.id]=encounter.tileId;
    }
    battle.completionOptions={outcome:"resolved",day:Number(options.day)||Number(encounter.day)||1,battleId,statusByExpedition,missionStatusByExpedition,positionByExpedition};
    encounter.battleId=battleId;encounter.battleWinnerExpeditionId=winnerId;encounter.battleResolved=true;
    expeditions.battles.unshift(clone(battle));if(expeditions.battles.length>100)expeditions.battles.length=100;
    return clone(battle);
  }
  return Object.freeze({resolveEncounter,memberPower,sideStrength});
});
