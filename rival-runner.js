// Rival Demon Lord turn logic, shared by the game page and rival-worker.js.
// Compact projection from the authoritative unified Demon Lord record to the
// world scheduler's operational actor snapshot. Tactical battles still hydrate
// the full simulation from the unified database when a raid is ready to resolve.
const WORLD_RAID_MEMBER_FIELDS = Object.freeze([
 "id","name","status","hp","maxHp","count","unitMaxHp","size","totalSize","maxStack","poise",
 "rank","overallRank","level","xp","totalXP","baseXP","unitKey","species","race","raceFamily",
 "elementalAffinity","attackElement","damage","speed","range","role","vassalId","vassal",
 "isDemonLord","isLeader","kills","veterancy","veterancyRecord","veterancyBaseName",
 "veterancyRank","veterancyLevel","veterancyTitle","veterancyBadge","equipment","position","floorId",
 "stats","statRanks","statInvestment","statProgress","sp","skills"
]);
function snapshotWorldRaidMember(member, raidType) {
 const snapshot = {};
 for (const key of WORLD_RAID_MEMBER_FIELDS) {
  if (member?.[key] !== undefined) snapshot[key] = JSON.parse(JSON.stringify(member[key]));
 }
 if (raidType) snapshot._raidMemberType = raidType;
 return snapshot;
}
function worldRaidDecisionOffset(id) {
 let hash = 2166136261;
 for (const character of String(id)) {
  hash ^= character.charCodeAt(0);
  hash = Math.imul(hash, 16777619);
 }
 return (hash >>> 0) % 5;
}
function mergeRivalDemonLordWorldRaidActor(existing, incoming) {
 const actor = { ...(incoming || {}) };
 if (!existing) return actor;
 // Cooldowns, discoveries, and live expedition locks belong to the scheduler,
 // not to the derived record projection. Never reset them during roster refresh.
 actor.nextDecisionDay = existing.nextDecisionDay;
 actor.knownDungeonIds = Array.isArray(existing.knownDungeonIds)
  ? [...existing.knownDungeonIds] : (Array.isArray(actor.knownDungeonIds) ? actor.knownDungeonIds : []);
 actor.currentExpeditionId = existing.currentExpeditionId || null;
 return actor;
}
function getMissingRivalDemonLordIds(index, registeredActors = []) {
 const indexedIds = [
  ...Object.values(index?.cohortIds || {}).flat(),
  ...Object.values(index?.subCohortIds || {}).flat(),
  ...Object.values(index?.territoryToDemonLordId || {})
 ].map(value => String(value || "")).filter(Boolean);
 const registeredIds = new Set((registeredActors || []).map(actor => String(actor?.id || "")).filter(Boolean));
 return [...new Set(indexedIds)].filter(id => !registeredIds.has(id));
}
function buildRivalDemonLordWorldRaidActor(lord, day = 1) {
 if (!lord?.id) throw new Error("A persistent rival Demon Lord record with an ID is required.");
 const id = String(lord.id);
 const territoryId = String(lord.homeTerritoryId || lord.territoryIds?.[0] || "");
 if (!territoryId) throw new Error("A rival Demon Lord record must have a home territory before world-raid registration.");
 const definition = lord.creatureBaseData || {};
 const leaderHp = Math.max(0, Number(lord.hp ?? lord.maxHp ?? definition.hp) || 0);
 const leaderMaxHp = Math.max(1, Number(lord.maxHp ?? definition.baseResources?.hp ?? definition.hp) || 1);
 const leader = snapshotWorldRaidMember({
  id, name: String(lord.name || "Rival Demon Lord"),
  status: leaderHp > 0 && String(lord.status || "active") === "active" ? "active" : String(lord.status || "dead"),
  hp: leaderHp, maxHp: leaderMaxHp, count: 1, size: Number(definition.size) || 1,
  totalSize: Number(definition.size) || 1, maxStack: 1,
  rank: String(lord.rank || "E"), overallRank: String(lord.overallRank || lord.rank || "E"),
  level: Math.max(1, Math.floor(Number(lord.level) || 1)),
  xp: Math.max(0, Number(lord.xp) || 0), totalXP: Math.max(0, Number(lord.totalXP) || 0),
  baseXP: Math.max(0, Number(definition.baseXP) || 0), unitKey: "demon_lord",
  species: String(lord.species || "demon_lord"), race: String(lord.activeRace || lord.race || "Demon Lord"),
  raceFamily: String(lord.assignedRace || lord.race || "demon_lord"),
  elementalAffinity: String(lord.activeElementalAffinity || lord.elementalAffinity || "dark"),
  attackElement: String(lord.activeElementalAffinity || lord.elementalAffinity || "dark"),
  damage: Number(definition.damage) || 8, speed: Number(definition.speed) || 10,
  range: Number(definition.range) || 1, role: "demon_lord", isDemonLord: true,
  isLeader: true, equipment: lord.equipment || {}, skills: lord.skills || [],
  stats: lord.stats || {}, statRanks: lord.stats || {}, statInvestment: lord.statInvestments || {},
  veterancy: lord.veterancy, veterancyRecord: lord.veterancyRecord,
  veterancyRank: lord.veterancyRank, veterancyLevel: lord.veterancyLevel,
  veterancyTitle: lord.veterancyTitle, veterancyBadge: lord.veterancyBadge
 }, "demon_lord");
 const stacks = Array.isArray(lord.armies?.stacks) ? lord.armies.stacks :
  (Array.isArray(lord.army) ? lord.army : []);
 const livingUnits = stacks.filter(unit => unit &&
  !["dead","defeated","captured","absorbed"].includes(String(unit.status || "active").toLowerCase()) &&
  Number(unit.hp ?? 1) > 0 && Number(unit.count ?? 1) > 0)
  .map(unit => snapshotWorldRaidMember(unit, unit.vassalId || unit.vassal ? "vassal" : "unit"));
 const recordStatus = String(lord.status || "active").toLowerCase();
 const simulated = Math.max(0, Math.floor(Number(lord.scheduler?.lastSimulatedGlobalTurn) || 0)) > 0;
 const isDead = recordStatus === "dead" || leaderHp <= 0;
 // Newly generated Lords are registered immediately but stay out of the raid
 // queue until their first cohort pass has produced a living unit roster.
 const isEligible = !isDead && recordStatus === "active" && simulated;
 const safeDay = Math.max(1, Math.floor(Number(day) || 1));
 return {
  id, name: leader.name, countryId: lord.countryId || null, faction: "chaos",
  tileId: territoryId, members: [leader, ...livingUnits],
  knownDungeonIds: Array.isArray(lord.knownDungeonIds) ? [...lord.knownDungeonIds].map(String) : [],
  status: isDead ? "dead" : isEligible ? "active" : "inactive",
  nextDecisionDay: Math.max(safeDay + 1,
   Math.floor(Number(lord.worldRaidNextDecisionDay) || 0) || safeDay + 1 + worldRaidDecisionOffset(id)),
  currentExpeditionId: lord.activeExpeditionId || null
 };
}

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

async function runRivalTurns({engine,simulation,index,targetGlobalTurn,seed,io,onProgress,intelligenceTargets,onRecordsSaved}){
 const runtimeStates=new Map();
  const strategy={
   seed,batchSize:50,maxActions:1000,
   onBatchProgress:onProgress,
   onBatchSaved:records=>{
    for(const lord of records||[])runtimeStates.delete(lord?.id);
    if(typeof onRecordsSaved==="function"){
     const savedActors=(records||[]).filter(Boolean).map(lord=>buildRivalDemonLordWorldRaidActor(lord,Math.ceil(Math.max(1,Number(targetGlobalTurn)||1)/3)));
     if(savedActors.length)onRecordsSaved(savedActors);
    }
   },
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

if(typeof module!=="undefined"&&module.exports)module.exports={runRivalTurns,buildRivalDemonLordWorldRaidActor,mergeRivalDemonLordWorldRaidActor,getMissingRivalDemonLordIds};
