// Rival Demon Lord turn logic, shared by the game page and rival-worker.js.
function syncRivalDemonLordRecordFromState(lord,sim){
 const p=sim.player;
 lord.assignedRace=String(p.assignedRace||lord.assignedRace||lord.race||"");
 lord.activeRace=String(p.race||"Demon Lord");
 lord.raceChosen=p.raceChosen===true;
 lord.assignedRacePending=p.assignedRacePending===true;
 lord.activeCreatureDefinitionId=String(p.creatureDefinitionId||"demon_lord");
 lord.activeElementalAffinity=String(p.elementalAffinity||"dark");
 lord.level=Math.max(1,Math.floor(Number(p.level)||1));
 lord.xp=Math.max(0,Number(p.xp)||0);lord.totalXP=Math.max(lord.xp,Number(p.totalXP)||0);
 lord.rank=String(p.rank||lord.rank||"E");lord.stats={...(p.stats||lord.stats||{})};
 lord.hp=Math.max(0,Number(p.hp)||0);lord.maxHp=Math.max(1,Number(p.maxHp)||1);
 lord.stamina=Math.max(0,Number(p.stamina)||0);lord.maxStamina=Math.max(1,Number(p.maxStamina)||1);
 lord.mana=Math.max(0,Number(p.mana)||0);lord.maxMana=Math.max(1,Number(p.maxMana)||1);
 lord.sp=Math.max(0,Number(p.sp)||0);
 lord.equipment=JSON.parse(JSON.stringify(p.equipment||{}));
 lord.injuries=JSON.parse(JSON.stringify(p.injuries||[]));
 lord.skills=JSON.parse(JSON.stringify(p.skills||[]));
 lord.relationships=JSON.parse(JSON.stringify(sim.relationships||{}));
 lord.intelligence=JSON.parse(JSON.stringify(sim.world?.intelligence?.demonLord||lord.intelligence||{knownTargets:[],reports:[]}));
 lord.resources={
  ...(lord.resources||{}),
  gold:Math.max(0,Number(sim.inventory?.gold)||0),
  silver:Math.max(0,Number(sim.inventory?.silver)||0),
  copper:Math.max(0,Number(sim.inventory?.copper)||0),
  food:Math.max(0,Math.floor(Number(sim.inventory?.rations)||0)),
  materials:JSON.parse(JSON.stringify(sim.inventory?.materials||{})),
  inventoryItems:JSON.parse(JSON.stringify(sim.inventory?.items||[]))
 };
 lord.armies={stacks:JSON.parse(JSON.stringify(sim.units||[]))};
 lord.vassals=JSON.parse(JSON.stringify(sim.vassals||[]));
 lord.prisoners=JSON.parse(JSON.stringify(sim.prisoners||[]));
 lord.prisonerHistory=JSON.parse(JSON.stringify(sim.prisonerHistory||[]));
 lord.prisonerSystem=JSON.parse(JSON.stringify(sim.prisonerSystem||{}));
 lord.territoryCount=Math.max(1,Math.floor(Number(p.territoryCount)||lord.territoryIds?.length||1));
 lord.dungeon={...(lord.dungeon||{}),generated:true,revision:Math.max(1,Number(lord.dungeon?.revision)||0)+1,
  floorCount:sim.dungeon?.floors?.length||1,roomCount:sim.dungeon?.rooms?.length||0,
  conditionCount:sim.dungeon?.conditions?.length||0};
 lord.simulationState=sim.contentSavedByEngine||null;
}

async function runRivalTurns({engine,simulation,index,targetGlobalTurn,seed,io,onProgress,intelligenceTargets}){
 const runtimeStates=new Map();
  const strategy={
   seed,batchSize:50,maxActions:1000,
   onBatchProgress:onProgress,
   onBatchSaved:records=>{for(const lord of records||[])runtimeStates.delete(lord?.id);},
   getAvailableActions:(lord,context)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     runtimeStates.set(lord.id,sim);
    }
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(1,Number(context.globalTurn)||Number(sim.meta.turn)||1);
    sim.meta.day=Math.max(1,Number(context.day)||Number(sim.meta.day)||1);
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    sim.player.apMax=Math.max(1,Number(context.maximumAP)||100);
    sim.player.ap=Math.max(0,Number(context.remainingAP)||0);
    const actions=engine.getRivalDemonLordAvailableActions(sim,{
     remainingAP:context.remainingAP,playstyleId:lord.playstyle?.id
    });
    return actions;
   },
   executeAction:(lord,action,context)=>{
    const sim=runtimeStates.get(lord.id);
    if(!sim)throw new Error("Rival Demon Lord simulation state was not initialized for "+lord.id+".");
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(1,Number(context.globalTurn)||Number(sim.meta.turn)||1);
    sim.meta.day=Math.max(1,Number(context.day)||Number(sim.meta.day)||1);
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    sim.player.apMax=Math.max(1,Number(context.maximumAP)||100);
    sim.player.ap=Math.max(0,Number(context.remainingAP)||0);
    const result=engine.executeRivalDemonLordAction(sim,action);
    syncRivalDemonLordRecordFromState(lord,sim);
    return result;
   },
   onLordTurnEnd:(lord,turn)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     runtimeStates.set(lord.id,sim);
    }
    const cycleEndTurn=Math.max(1,Math.floor(Number(turn.globalTurn)||1)+8);
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(Number(sim.meta.turn)||1,cycleEndTurn);
    sim.meta.day=Math.max(Number(sim.meta.day)||1,Math.ceil(sim.meta.turn/3));
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    const intelResults=engine.tickIntelOperations(sim);
    const refreshed=engine.refreshRivalDemonLordUnitVeterancy(sim,turn.globalTurn);
    syncRivalDemonLordRecordFromState(lord,sim);
    delete sim.world.rivalDemonLordIntelTargets;
    lord.simulationState=engine.save(sim);
    return {refreshed,intelResults};
   }
  };
 return simulation.processDueCohorts(index,targetGlobalTurn,io,strategy);
}
