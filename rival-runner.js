// Rival Demon Lord turn logic, shared by the game page and rival-worker.js.
// Compact projection from the authoritative unified Demon Lord record to the
// world scheduler's operational actor snapshot. Tactical battles still hydrate
// the full simulation from the unified database when a raid is ready to resolve.
const WORLD_RAID_MEMBER_FIELDS = Object.freeze([
 "id","name","status","hp","maxHp","count","unitMaxHp","size","totalSize","maxStack","poise",
 "rank","overallRank","level","xp","totalXP","baseXP","unitKey","species","race","raceFamily",
 "elementalAffinity","attackElement","damage","baseDamage","baseSpellDamage","defense","defence","armor",
 "physicalResistance","magicalResistance","magicAttackMultiplier","lifestealPercent","baseStats","speed","range","role",
 "vassalId","vassal","isVassal","isDemonLord","isLeader","isAdventurer","isNamedAdventurer","adventurer",
 "kills","veterancy","veterancyRecord","veterancyXP","veterancySP","veterancyStars","veterancyBaseName",
 "veterancyRank","veterancyLevel","veterancyTitle","veterancyBadge","veterancyPersonality","veterancySkillState",
 "veterancyPerks","veterancyModifiers","equipment","position","floorId","canUseWeapons","isHumanoid",
 "stats","statRanks","statInvestment","statProgress","statPoints","allocatedStats","attributes","sp",
 "skills","activeSkills","passiveSkills","startingSkill","unlockedSkills","unlockedSkillIds",
 "unlockedActiveSkillIds","unlockedPassiveSkillIds","unlockedUltimateSkillIds","classProgression","classPersonality",
 "creatureSkillPools","skillPools","evolution","evolutionMilestones","evolutionHistory","evolutionRootId",
 "stackUnitId","stackGroupId","stackLeader","stackRootId","vassalLeaderId","vassalIds","attachedVassalId",
  "territoryId","stationTerritoryId","assignedTerritoryId","homeTerritoryId","territoryGroupId","assignedGroupCommanderId","groupCommandPosture","isTerritoryOverseer",
 "injuries","wounds","statusEffects","divineEffects","availableForAdventure"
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
const MIN_RIVAL_RAID_INTEL_CONFIDENCE=35;
function freshRivalReportedDungeonIds(simulationState,currentTurnOverride=null) {
 const world=simulationState?.world||{},intel=world.intelligence?.demonLord||{};
 const reports=Array.isArray(intel.reports)?intel.reports:[];
 const dossiers=intel.dossiers?.dungeons||{};
 const currentTurn=Math.max(1,Math.floor(Number(currentTurnOverride??simulationState?.meta?.turn)||1));
 const byId=new Map();
 for(const report of reports){
  if(!report||String(report.targetType||"")!=="dungeon")continue;
  const id=String(report.targetId||"");if(!id)continue;
  const dossier=dossiers[id];
  if(!dossier||!Array.isArray(dossier.facts)||!dossier.facts.length)continue;
  const confidence=Math.max(0,Math.min(100,Number(report.confidence)||0));
  const dossierConfidence=Math.max(0,Math.min(100,Number(dossier.confidence??confidence)||0));
  if(confidence<MIN_RIVAL_RAID_INTEL_CONFIDENCE||dossierConfidence<MIN_RIVAL_RAID_INTEL_CONFIDENCE)continue;
  const reportTurn=Math.max(1,Math.floor(Number(report.turn||report.day)||currentTurn));
  const dossierTurn=Math.max(1,Math.floor(Number(dossier.lastUpdatedTurn)||reportTurn));
  const ageTurns=Math.max(0,currentTurn-reportTurn,currentTurn-dossierTurn);
  const staleAfterTurns=Math.max(1,Math.floor(Number(report.staleAfterTurns)||24));
  if(ageTurns>staleAfterTurns)continue;
  const prior=byId.get(id);
  const candidate={id,confidence:Math.min(confidence,dossierConfidence),ageTurns,reportTurn};
  if(!prior||candidate.reportTurn>prior.reportTurn||
    candidate.reportTurn===prior.reportTurn&&candidate.confidence>prior.confidence)byId.set(id,candidate);
 }
 return [...byId.values()].sort((a,b)=>a.id.localeCompare(b.id)).map(item=>item.id);
}
function rivalSimulationStateFromRecord(lord) {
 let saved=lord?.simulationState;
 if(typeof saved==="string"){try{saved=JSON.parse(saved);}catch(_){return null;}}
 return saved?.world?saved:(saved?.state?.world?saved.state:null);
}
function deriveRivalKnownDungeonIds(lord,sim=null,currentTurn=null) {
 const state=sim||rivalSimulationStateFromRecord(lord);
 const intel=state?.world?.intelligence?.demonLord||{};
 const reports=Array.isArray(intel.reports)?intel.reports:[];
 const dossierCount=Object.keys(intel.dossiers?.dungeons||{}).length;
 // Once any dungeon report/dossier exists, fresh report-backed discoveries are
 // authoritative, including an empty result after reports become stale.
 if(reports.length||dossierCount)return freshRivalReportedDungeonIds(state,currentTurn);
 return Array.isArray(lord?.knownDungeonIds)
  ?[...new Set(lord.knownDungeonIds.map(String))]:[];
}
function mergeRivalDemonLordWorldRaidActor(existing, incoming) {
 const actor = { ...(incoming || {}) };
 if (!existing) return actor;
 // Cooldowns and live expedition locks belong to the scheduler. Target knowledge
 // is report-derived and must be refreshed, including an explicitly empty result.
 actor.nextDecisionDay = existing.nextDecisionDay??actor.nextDecisionDay;
 actor.cohortId = actor.cohortId||existing.cohortId||null;
 actor.subCohortId = actor.subCohortId||existing.subCohortId||null;
 actor.lastDivineWarDeclarationTurn=Math.max(Number(actor.lastDivineWarDeclarationTurn)||0,Number(existing.lastDivineWarDeclarationTurn)||0);
 actor.lastWorldBattleDay=Math.max(Number(actor.lastWorldBattleDay)||0,Number(existing.lastWorldBattleDay)||0);
 actor.deployedWorldDays=[...new Set([
  ...(Array.isArray(actor.deployedWorldDays)?actor.deployedWorldDays:[]),
  ...(Array.isArray(existing.deployedWorldDays)?existing.deployedWorldDays:[])
 ].map(value=>Math.max(0,Math.floor(Number(value)||0))).filter(value=>value>0))].sort((a,b)=>a-b).slice(-45);
 if (Array.isArray(actor.knownDungeonIds))
  actor.knownDungeonIds = [...new Set(actor.knownDungeonIds.map(String))];
 else if (Array.isArray(existing.knownDungeonIds))
  actor.knownDungeonIds = [...existing.knownDungeonIds];
 actor.currentExpeditionId = existing.currentExpeditionId || actor.currentExpeditionId || null;
 const incomingSimulationTurn=Math.max(0,Math.floor(Number(actor.lastSimulatedGlobalTurn)||0));
 const existingSimulationTurn=Math.max(0,Math.floor(Number(existing.lastSimulatedGlobalTurn)||0));
 const incomingWorldStateIsNewer=incomingSimulationTurn>existingSimulationTurn;
 if(existing.resources&&!incomingWorldStateIsNewer)
  actor.resources=JSON.parse(JSON.stringify(existing.resources));
 else if(actor.resources)
  actor.resources=JSON.parse(JSON.stringify(actor.resources));
 if(existing.equipment&&!incomingWorldStateIsNewer)
  actor.equipment=JSON.parse(JSON.stringify(existing.equipment));
 else if(actor.equipment)
  actor.equipment=JSON.parse(JSON.stringify(actor.equipment));
 if(existing.dungeonIntelligence){
  const incomingIntel=actor.dungeonIntelligence&&typeof actor.dungeonIntelligence==="object"?actor.dungeonIntelligence:{};
  const priorIntel=existing.dungeonIntelligence&&typeof existing.dungeonIntelligence==="object"?existing.dungeonIntelligence:{};
  const mergedIntel={...incomingIntel};
  for(const [siteId,prior] of Object.entries(priorIntel)){
   const fresh=mergedIntel[siteId]&&typeof mergedIntel[siteId]==="object"?mergedIntel[siteId]:{};
   const mergedSite={...prior,...fresh};
   for(const key of ["perceivedRank","perceivedThreat","deceptionAppliedDay"])
    if(Object.prototype.hasOwnProperty.call(prior,key))mergedSite[key]=prior[key];
   mergedIntel[siteId]=mergedSite;
  }
  actor.dungeonIntelligence=mergedIntel;
 }
 actor.lastSimulatedGlobalTurn=Math.max(incomingSimulationTurn,existingSimulationTurn);
 actor.divineWarCooldownUntilTurn=Math.max(Number(actor.divineWarCooldownUntilTurn)||0,Number(existing.divineWarCooldownUntilTurn)||0);
 actor.divineWarAPLockStartTurn=Math.max(Number(actor.divineWarAPLockStartTurn)||0,Number(existing.divineWarAPLockStartTurn)||0);
 actor.divineWarAPLockUntilTurn=Math.max(Number(actor.divineWarAPLockUntilTurn)||0,Number(existing.divineWarAPLockUntilTurn)||0);
 // Territorial battle results are world-owned. Worker refreshes must not
 // restore a dead Lord or territories already liberated/conquered.
 if (["dead","vassalized","surrendered"].includes(String(existing.status||"").toLowerCase())) actor.status = String(existing.status).toLowerCase();
 if (Array.isArray(existing.territoryIds)) {
  actor.territoryIds = [...existing.territoryIds];
  actor.territoryCount = actor.territoryIds.length;
  // The scheduler owns the current location; the first owned territory is not
  // necessarily where a travelling or recently returned Lord is stationed.
  actor.tileId = String(existing.tileId || actor.tileId || actor.territoryIds[0] || "");
 }
 const mergeById=(incoming,prior)=>{
  const records=new Map((Array.isArray(prior)?prior:[]).map(item=>[String(item?.id||""),JSON.parse(JSON.stringify(item))]));
  for(const item of Array.isArray(incoming)?incoming:[])if(item?.id)records.set(String(item.id),JSON.parse(JSON.stringify(item)));
  return [...records.values()];
 };
 if (["vassalized","surrendered"].includes(String(existing.status||"").toLowerCase())) {
  actor.vassals=[];actor.members=[];actor.units=[];actor.armies={...(actor.armies||{}),stacks:[]};
  actor.territoryIds=[];actor.territoryCount=0;actor.tileId="";actor.currentExpeditionId=null;
 } else {
  actor.vassals=mergeById(actor.vassals,existing.vassals);
  actor.armies={...(existing.armies||{}),...(actor.armies||{}),
   stacks:mergeById(actor.armies?.stacks,existing.armies?.stacks)};
 }
 actor.ap={...(actor.ap||{}),...(existing.ap||{}),
  surrenderBonus:Math.max(Number(actor.ap?.surrenderBonus)||0,Number(existing.ap?.surrenderBonus)||0)};
 actor.surrenderAPBonus=Math.max(Number(actor.surrenderAPBonus)||0,Number(existing.surrenderAPBonus)||0,Number(actor.ap.surrenderBonus)||0);
 // Merge persistent group layouts while keeping world-owned territory membership.
 // A prior satellite disappears only when its territories are now explicitly
 // included in an incoming group (the voluntary-consolidation signal).
 const incomingGroups=Array.isArray(actor.territoryGroups)?actor.territoryGroups:[];
 const priorGroups=Array.isArray(existing.territoryGroups)?existing.territoryGroups:[];
 if(incomingGroups.length||priorGroups.length){
  const incomingTerritories=new Set(incomingGroups.flatMap(group=>(group.territoryIds||[]).map(String)));
  const priorOnly=priorGroups.filter(group=>group.id!=="main"&&!incomingGroups.some(item=>String(item.id)===String(group.id))&&
    !(group.territoryIds||[]).every(tile=>incomingTerritories.has(String(tile))));
  const merged=new Map(priorOnly.map(group=>[String(group.id),JSON.parse(JSON.stringify(group))]));
  for(const group of incomingGroups){
   const previous=priorGroups.find(item=>String(item.id)===String(group.id));
   merged.set(String(group.id),previous?{
    ...JSON.parse(JSON.stringify(previous)),...JSON.parse(JSON.stringify(group)),
    dungeonLayouts:{...(previous.dungeonLayouts||{}),...(group.dungeonLayouts||{})}
   }:JSON.parse(JSON.stringify(group)));
  }
  actor.territoryGroups=[...merged.values()];
 }
 if (["vassalized","surrendered"].includes(String(existing.status||"").toLowerCase())) actor.territoryGroups=[];
 // Party-slot rosters are scheduler-owned deployment state. Cohort actor
 // refreshes must not reassign Vassals that are already deployed in another group.
 actor.raidPartyMemberIds = {
  ...(actor.raidPartyMemberIds ? JSON.parse(JSON.stringify(actor.raidPartyMemberIds)) : {}),
  ...(existing.raidPartyMemberIds ? JSON.parse(JSON.stringify(existing.raidPartyMemberIds)) : {})
 };
 actor.warPartyMemberIds = {
  ...(actor.warPartyMemberIds ? JSON.parse(JSON.stringify(actor.warPartyMemberIds)) : {}),
  ...(existing.warPartyMemberIds ? JSON.parse(JSON.stringify(existing.warPartyMemberIds)) : {})
 };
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
function isLivingWorldRaidMember(member) {
 return !!member &&
  !["dead","defeated","captured","absorbed","retired","released","inactive","vassalized","surrendered"].includes(String(member.status || "active").toLowerCase()) &&
  Number(member.hp ?? member.maxHp ?? 1) > 0 &&
  Number(member.count ?? 1) > 0;
}
function isAvailableRivalVassal(vassal) {
 const status = String(vassal?.status || "loyal").toLowerCase();
 return !!vassal &&
  !["dead","defeated","captured","retired","released","absorbed","imprisoned","inactive"].includes(status) &&
  !vassal.intelMissionId && Number(vassal.hp ?? vassal.maxHp ?? 1) > 0;
}
function rivalVassalWorldRaidMember(vassal) {
 const id = String(vassal.id);
 const maxHp = Math.max(1, Number(vassal.maxHp) || Number(vassal.hp) || 1);
 return snapshotWorldRaidMember({
  ...vassal,
  id,
  name: String(vassal.name || "Vassal"),
  status: "active",
  hp: Math.max(0, Number(vassal.hp ?? maxHp) || 0),
  maxHp,
  count: 1,
  size: Math.max(0.1, Number(vassal.size ?? vassal.baseCombatProfile?.size) || 1),
  totalSize: Math.max(0.1, Number(vassal.size ?? vassal.baseCombatProfile?.size) || 1),
  unitMaxHp: maxHp,
  rank: String(vassal.rank || "F"),
  overallRank: String(vassal.overallRank || vassal.rank || "F"),
  level: Math.max(1, Math.floor(Number(vassal.level) || 1)),
  unitKey: String(vassal.unitKey || ("vassal:" + id)),
  role: String(vassal.role || vassal.className || vassal.baseCombatProfile?.role || "vassal"),
  damage: Number(vassal.damage ?? vassal.baseCombatProfile?.damage) || 1,
  speed: Number(vassal.speed ?? vassal.baseCombatProfile?.speed) || 1,
  range: Number(vassal.range ?? vassal.baseCombatProfile?.range) || 1,
  vassalId: id,
  vassal: true,
  isVassal: true,
  stackUnitId: vassal.stackUnitId || null,
  stackGroupId: vassal.stackGroupId || null
 }, "vassal");
}
function attachedStackForRivalVassal(vassal, units, claimedStackIds) {
 const vassalId = String(vassal?.id || "");
 if (!vassalId) return null;
 const available = (units || []).filter(unit =>
  unit && !unit.vassal && !unit.vassalId && isLivingWorldRaidMember(unit)
 );
 const explicitId = String(vassal.stackUnitId || "");
 let stack = explicitId ? available.find(unit => String(unit.id) === explicitId) : null;
 // If the Vassal explicitly names a stack, a dead/missing stack does not grant
 // permission to substitute another stack from its group.
 if (explicitId && !stack) return null;
 if (!stack) {
  const owned = available.filter(unit => {
   const ids = Array.isArray(unit.vassalIds) ? unit.vassalIds.map(String) : [];
   const directOwner = String(unit.vassalLeaderId || "") === vassalId || ids.includes(vassalId);
   const sameGroup = vassal.stackGroupId &&
    String(unit.stackGroupId || unit.stackRootId || unit.id) === String(vassal.stackGroupId);
   return directOwner && (!vassal.stackGroupId || sameGroup);
  });
  if (owned.length === 1) stack = owned[0];
 }
 if (!stack || claimedStackIds.has(String(stack.id))) return null;
 claimedStackIds.add(String(stack.id));
 return snapshotWorldRaidMember({...stack, attachedVassalId: vassalId}, "unit");
}
// The same roster builder serves the world scheduler and the tactical raid bridge.
// Marching rosters are restricted; home defenders retain their full local garrison.
function buildRivalDemonLordRaidMembers(lord, options = {}) {
 if (!lord?.id) throw new Error("A persistent rival Demon Lord record is required to build a raid roster.");
 const units = Array.isArray(options.units) ? options.units :
  (Array.isArray(lord.armies?.stacks) ? lord.armies.stacks : (Array.isArray(lord.army) ? lord.army : []));
 const vassals = Array.isArray(options.vassals) ? options.vassals : (Array.isArray(lord.vassals) ? lord.vassals : []);
 const marching = options.marching === true;
 const includeDemonLord = options.includeDemonLord === undefined
  ? (!marching || Math.max(1, Math.floor(Number(lord.level) || 1)) >= 10)
  : options.includeDemonLord === true;
 const includeUnattachedUnits = options.includeUnattachedUnits === undefined ? !marching : options.includeUnattachedUnits === true;
 const leaderSource = options.leaderSource || lord;
 const definition = lord.creatureBaseData || {};
 const members = [];
 const territoryGroups=Array.isArray(lord.territoryGroups)&&lord.territoryGroups.length
  ?lord.territoryGroups:[{id:"main",territoryIds:lord.territoryIds||[lord.homeTerritoryId].filter(Boolean),vassalIds:[]}];
 const groupForTerritory=territoryId=>territoryGroups.find(group=>
  (group.territoryIds||[]).map(String).includes(String(territoryId||"")))?.id||"main";
 const groupForVassal=vassal=>{
  if(vassal?.territoryGroupId)return String(vassal.territoryGroupId);
  const assigned=territoryGroups.find(group=>String(group.overseerVassalId||"")===String(vassal?.id||"")||
   (group.vassalIds||[]).map(String).includes(String(vassal?.id||"")));
  return assigned?.id||groupForTerritory(vassal?.stationTerritoryId||vassal?.territoryId||vassal?.assignedTerritoryId);
 };
 const lordTerritoryGroupId=groupForTerritory(lord.homeTerritoryId||lord.territoryIds?.[0]);
 const lordStatus = String(lord.status || leaderSource.status || "active").toLowerCase();
 const leaderHp = Math.max(0, Number(leaderSource.hp ?? lord.hp ?? leaderSource.maxHp ?? lord.maxHp ?? definition.hp) || 0);
 if (includeDemonLord && !["dead","defeated","captured","absorbed","retired"].includes(lordStatus) && leaderHp > 0) {
  const leaderMaxHp = Math.max(1, Number(leaderSource.maxHp ?? lord.maxHp ?? definition.baseResources?.hp ?? definition.hp) || 1);
  members.push(snapshotWorldRaidMember({
   ...leaderSource,
   id: String(lord.id),
   name: String(lord.name || leaderSource.name || "Rival Demon Lord"),
   status: "active",
   hp: leaderHp,
   maxHp: leaderMaxHp,
   count: 1,
   size: Number(definition.size) || Number(leaderSource.size) || 1,
   totalSize: Number(definition.size) || Number(leaderSource.size) || 1,
   maxStack: 1,
   rank: String(leaderSource.rank || lord.rank || "E"),
   overallRank: String(leaderSource.overallRank || leaderSource.rank || lord.rank || "E"),
   level: Math.max(1, Math.floor(Number(lord.level ?? leaderSource.level) || 1)),
   xp: Math.max(0, Number(lord.xp ?? leaderSource.xp) || 0),
   totalXP: Math.max(0, Number(lord.totalXP ?? leaderSource.totalXP) || 0),
   baseXP: Math.max(0, Number(definition.baseXP) || Number(leaderSource.baseXP) || 0),
   unitKey: "demon_lord",
   species: String(lord.species || "demon_lord"),
   race: String(lord.activeRace || lord.race || leaderSource.race || "Demon Lord"),
   raceFamily: String(lord.assignedRace || lord.race || "demon_lord"),
   elementalAffinity: String(lord.activeElementalAffinity || lord.elementalAffinity || leaderSource.elementalAffinity || "dark"),
   attackElement: String(lord.activeElementalAffinity || lord.elementalAffinity || leaderSource.attackElement || "dark"),
   damage: Number(leaderSource.damage ?? definition.damage) || 8,
   speed: Number(leaderSource.speed ?? definition.speed) || 10,
   range: Number(leaderSource.range ?? definition.range) || 1,
   role: "demon_lord",
   isDemonLord: true,
   isLeader: true,
   territoryGroupId: lordTerritoryGroupId,
   equipment: leaderSource.equipment || lord.equipment || {},
   skills: leaderSource.skills || lord.skills || [],
   stats: leaderSource.stats || lord.stats || {},
   statRanks: leaderSource.statRanks || leaderSource.stats || lord.stats || {},
   statInvestment: leaderSource.statInvestment || lord.statInvestments || {},
   veterancyRecord: leaderSource.veterancyRecord || lord.veterancyRecord,
   veterancyRank: leaderSource.veterancyRank || lord.veterancyRank,
   veterancyLevel: leaderSource.veterancyLevel || lord.veterancyLevel,
   veterancyTitle: leaderSource.veterancyTitle || lord.veterancyTitle,
   veterancyBadge: leaderSource.veterancyBadge || lord.veterancyBadge
  }, "demon_lord"));
 }
 const claimedStackIds = new Set();
 const attachedStackIds = new Set();
 for (const vassal of vassals) {
  if (!isAvailableRivalVassal(vassal)) continue;
  const groupId=groupForVassal(vassal);
  members.push(rivalVassalWorldRaidMember({...vassal,territoryGroupId:groupId,
   isTerritoryOverseer:vassal.isTerritoryOverseer===true||
    territoryGroups.some(group=>String(group.overseerVassalId||"")===String(vassal.id))}));
  const stack = attachedStackForRivalVassal(vassal, units, claimedStackIds);
  if (stack) {
   attachedStackIds.add(String(stack.id));
   stack.territoryGroupId=stack.territoryGroupId||groupId;
   members.push(stack);
  }
 }
 if (includeUnattachedUnits) {
  for (const unit of units) {
   if (!unit || unit.vassal || unit.vassalId || attachedStackIds.has(String(unit.id)) ||
    !isLivingWorldRaidMember(unit)) continue;
   members.push(snapshotWorldRaidMember({...unit,territoryGroupId:unit.territoryGroupId||
    groupForTerritory(unit.territoryId||unit.stationTerritoryId||unit.homeTerritoryId)}, "unit"));
  }
 }
 for(const member of members){
  member.ownerDemonLordId=String(lord.id);
  if(member._raidMemberType==="unit")member.deferCreatureEvolution=true;
 }
 return members;
}
function filterRivalDemonLordHomeDefenseMembers(members,travellingMemberIds){
 const travelling=new Set((travellingMemberIds||[]).map(value=>String(value)));
 return (Array.isArray(members)?members:[]).filter(member=>member&& !travelling.has(String(member.id||"")));
}
function getActiveRivalDemonLordTravellingMemberIdsByLord(expeditions){
 const byLord=new Map();
 for(const expedition of Object.values(expeditions||{})){
  if(String(expedition?.kind||"")!=="rival_demon_lord"||
    !["in_transit","encounter","arrived"].includes(String(expedition.status||""))||
    String(expedition?.missionStatus||"")==="returned")continue;
  const lordId=String(expedition.demonLordId||expedition.partyId||"");
  if(!lordId)continue;
  let ids=byLord.get(lordId);if(!ids){ids=new Set();byLord.set(lordId,ids);}
  const memberIds=Array.isArray(expedition.memberIds)?expedition.memberIds:
   (Array.isArray(expedition.membersSnapshot)?expedition.membersSnapshot.map(member=>member?.id).filter(Boolean):[]);
  for(const memberId of memberIds){const id=String(memberId||"");if(id)ids.add(id);}
 }
 return byLord;
}
// Keep the live page's scheduler adapters in one testable place. In particular,
 // defender lookup must never silently reuse the restricted marching actor, and
 // roster-update role must survive the page-to-profile callback boundary.
function buildRivalDemonLordRaidProfileSchedulerAdapters(raidProfiles) {
 const profiles = raidProfiles || {};
 return {
  getRivalDemonLordActor: id => typeof profiles.getRivalDemonLordActor === "function"
   ? profiles.getRivalDemonLordActor(id) : null,
  getRivalDemonLordDefenderActor: id => typeof profiles.getRivalDemonLordDefenderActor === "function"
   ? profiles.getRivalDemonLordDefenderActor(id) : null,
  onRivalRaidRosterUpdated: (id, roster, role) => {
   if (typeof profiles.onRivalRaidRosterUpdated === "function")
    return profiles.onRivalRaidRosterUpdated(id, roster, role);
   return undefined;
  }
 };
}
// Keep a selected attached monster stack only when its owning Vassal is
// selected in the same party. The Demon Lord is never a valid escort.
function filterRivalDemonLordMarchPartyMembers(members, selectedMemberIds) {
 const roster = Array.isArray(members) ? members : [];
 const selectedIds = new Set((Array.isArray(selectedMemberIds) ? selectedMemberIds : [])
  .map(id => String(id)));
 const selectedVassalIds = new Set(roster
  .filter(member => selectedIds.has(String(member?.id || "")) && member?._raidMemberType === "vassal")
  .map(member => String(member.vassalId || member.id || ""))
  .filter(Boolean));
 return roster.filter(member => {
  if (!selectedIds.has(String(member?.id || ""))) return false;
  if (member?._raidMemberType !== "unit") return !member?.attachedVassalId ||
   selectedVassalIds.has(String(member.attachedVassalId));
  const escortId = String(member.attachedVassalId || "");
  return !!escortId && selectedVassalIds.has(escortId);
 });
}
function applyRivalDemonLordRaidRosterToSimulation(sim, members, engine) {
 const copyProgression=engine?.copyWorldBattleProgression;
 if(typeof copyProgression!=="function")
  throw new Error("The canonical world-battle progression copier is required for rival roster write-back.");
 const byId = new Map((members || []).map(member => [String(member.id), member]));
 const byVassalId = new Map((members || []).filter(member => member?.vassalId)
  .map(member => [String(member.vassalId), member]));
 const combatConditionFields = [
  "hp","maxHp","count","unitMaxHp","kills","injuries","wounds","injuryCount","statusEffects",
  "equipment","records","availableForAdventure","lastWorldBattleDay","deployedWorldDays"
 ];
 const applyFields = (target, source) => {
  if (!target || !source) return;
  copyProgression(target,source);
  for (const key of combatConditionFields)
   if (source[key] !== undefined) target[key] = JSON.parse(JSON.stringify(source[key]));
 };
 const defeated = source => !source ||
  ["dead","defeated","captured"].includes(String(source.status || "").toLowerCase()) ||
  Number(source.hp) <= 0;
 const playerSource = byId.get(String(sim?.player?.id));
 applyFields(sim?.player, playerSource);
 if (playerSource?.status !== undefined) sim.player.status = String(playerSource.status);
 if (Number(sim?.player?.hp) <= 0 && ["active","alive"].includes(String(sim?.player?.status || "active").toLowerCase()))
  sim.player.status = "dead";
 for (const unit of sim?.units || []) {
  if (unit.vassal || unit.vassalId) {
   const source = byVassalId.get(String(unit.vassalId || ""));
   if (!source) continue;
   applyFields(unit, source);
   unit.status = defeated(source) ? "defeated" : "active";
  } else {
   const source = byId.get(String(unit.id));
   if (!source) continue;
   applyFields(unit, source);
   unit.status = defeated(source) ? "defeated" : "active";
  }
  if (Number(unit.hp) <= 0 && unit.status === "active") unit.status = "defeated";
 }
 for (const vassal of sim?.vassals || []) {
  const source = byVassalId.get(String(vassal.id)) || byId.get(String(vassal.id));
  if (!source) continue;
  applyFields(vassal, source);
  vassal.status = defeated(source)
   ? (String(source.status || "").toLowerCase() === "captured" ? "captured" : "dead")
   : "loyal";
 }
 return {updatedVassals: (sim?.vassals || []).filter(v => byVassalId.has(String(v.id))).length};
}
function ensureRivalStartingBonuses(lord,sim,engine){
 if(!lord||!sim?.player||!engine)throw new Error("Rival starting bonus context is incomplete.");
 sim.world=sim.world||{};
 const receipts=sim.world.rivalInitialBonusReceipts&&typeof sim.world.rivalInitialBonusReceipts==="object"
  ?sim.world.rivalInitialBonusReceipts:(sim.world.rivalInitialBonusReceipts={});
 if(lord.initialSpGiftApplied===true||receipts.startingSpGift){
  lord.initialSpGiftApplied=true;
 }else{
  sim.player.sp=Math.max(0,Math.floor(Number(sim.player.sp)||0))+10;
  receipts.startingSpGift={version:1,amount:10,appliedDay:1};
  lord.initialSpGiftApplied=true;
 }
 const intelSeed=lord.initialNeighborIntel&&typeof lord.initialNeighborIntel==="object"?lord.initialNeighborIntel:null;
 if(receipts.neighborDungeonIntel)lord.initialNeighborIntelApplied=true;
 if(!intelSeed||lord.initialNeighborIntelApplied===true)return {spGiftApplied:true,neighborIntelApplied:lord.initialNeighborIntelApplied===true};
 const neighborLordId=String(intelSeed.neighborDemonLordId||"");
 const siteId=String(intelSeed.dungeonSiteId||"");
 const tileId=String(intelSeed.neighborTileId||"");
 if(!neighborLordId||!siteId||!tileId)return {spGiftApplied:true,neighborIntelApplied:false,reason:"neighbor_intel_target_missing"};
 const root=engine.ensureIntelligenceSystems?.(sim);
 if(!root?.demonLord)throw new Error("Rival Demon Lord intelligence owner is unavailable.");
 const reports=Array.isArray(root.demonLord.reports)?root.demonLord.reports:[];
 const existing=reports.find(report=>report&&report.sourceType==="initial neighboring dungeon intelligence"&&String(report.targetId||"")===siteId);
 if(existing){
  lord.initialNeighborIntelApplied=true;
  receipts.neighborDungeonIntel={version:1,reportId:String(existing.id||""),siteId,day:1};
  return {spGiftApplied:true,neighborIntelApplied:true,duplicate:true};
 }
 const turn=Math.max(1,Math.floor(Number(sim.meta?.turn)||1));
 const day=Math.max(1,Math.floor(Number(sim.meta?.day)||Math.ceil(turn/3)));
 const neighborName=String(intelSeed.neighborName||"Neighboring Demon Lord");
 const fact={
  key:"neighboring_demon_lord_dungeon_location",
  value:neighborName+"'s Demon Lord Dungeon Is Located On Adjacent Territory "+tileId+".",
  source:"World Initialization",turn,day,confidence:100,verified:true
 };
 const report=engine.addDemonLordIntelReport?.(sim,{
  type:"starting_neighbor_dungeon_intel",
  title:"Neighboring Demon Lord Dungeon Located",
  summary:"Initial local intelligence accurately identifies the adjacent dungeon of "+neighborName+" at territory "+tileId+".",
  source:"World Initialization",sourceType:"initial neighboring dungeon intelligence",
  confidence:100,verified:true,intelligenceLevel:1,turn,day,
  targetType:"dungeon",targetId:siteId,targetName:neighborName+" Dungeon",
  facts:[fact],staleAfterTurns:9000
 });
 if(!report?.id)throw new Error("Canonical rival intelligence report writer is unavailable.");
 root.demonLord.dossiers=root.demonLord.dossiers&&typeof root.demonLord.dossiers==="object"?root.demonLord.dossiers:{};
 root.demonLord.dossiers.dungeons=root.demonLord.dossiers.dungeons&&typeof root.demonLord.dossiers.dungeons==="object"?root.demonLord.dossiers.dungeons:{};
 const dossier=root.demonLord.dossiers.dungeons[siteId]||
  (root.demonLord.dossiers.dungeons[siteId]={id:siteId,name:neighborName+" Dungeon",level:1,confidence:100,facts:[]});
 dossier.name=neighborName+" Dungeon";
 dossier.level=Math.max(1,Number(dossier.level)||0);
 dossier.confidence=100;
 dossier.lastUpdatedTurn=turn;
 dossier.lastUpdatedDay=day;
 dossier.facts=Array.isArray(dossier.facts)?dossier.facts:[];
 if(!dossier.facts.some(item=>item.key===fact.key&&String(item.value)===fact.value))dossier.facts.push(fact);
 if(dossier.facts.length>30)dossier.facts.splice(0,dossier.facts.length-30);
 dossier.reports=Array.isArray(dossier.reports)?dossier.reports:[];
 if(!dossier.reports.includes(report.id))dossier.reports.push(report.id);
 lord.initialNeighborIntelApplied=true;
 receipts.neighborDungeonIntel={version:1,reportId:report.id,siteId,day};
 return {spGiftApplied:true,neighborIntelApplied:true,reportId:report.id};
}
function buildRivalDemonLordWorldRaidActor(lord, day = 1) {
 if (!lord?.id) throw new Error("A persistent rival Demon Lord record with an ID is required.");
 const id = String(lord.id);
 const worldRaidState=lord.worldRaidState&&typeof lord.worldRaidState==="object"?lord.worldRaidState:{};
 const recordStatus=String(lord.status||"active").toLowerCase();
 const surrendered=["vassalized","surrendered"].includes(recordStatus);
 const territoryId = String(worldRaidState.tileId || lord.homeTerritoryId || lord.territoryIds?.[0] || "");
 if (!territoryId&&!surrendered) throw new Error("A rival Demon Lord record must have a home territory before world-raid registration.");
 const leaderHp = Math.max(0, Number(lord.hp ?? lord.maxHp ?? lord.creatureBaseData?.hp) || 0);
 const members = buildRivalDemonLordRaidMembers(lord, { marching: true });
 const simulated = Math.max(0, Math.floor(Number(lord.scheduler?.lastSimulatedGlobalTurn) || 0)) > 0;
 const isDead = recordStatus === "dead" || leaderHp <= 0;
 // New records wait for a strategic turn; after that only eligible march members
 // are projected. Ordinary home-garrison stacks remain in the unified database.
 const isEligible = !surrendered && !isDead && recordStatus === "active" && simulated && members.length > 0;
 const safeDay = Math.max(1, Math.floor(Number(day) || 1));
 const persistedSimulationState=rivalSimulationStateFromRecord(lord);
 const hasReportHistory=!!(persistedSimulationState&&(
  (persistedSimulationState.world?.intelligence?.demonLord?.reports||[]).length||
  Object.keys(persistedSimulationState.world?.intelligence?.demonLord?.dossiers?.dungeons||{}).length
 ));
 const hasLegacyTargets=Array.isArray(lord.knownDungeonIds);
 const knownDungeonIds=hasReportHistory
  ? deriveRivalKnownDungeonIds(lord,persistedSimulationState)
  : (hasLegacyTargets?[...new Set(lord.knownDungeonIds.map(String))]:null);
 const territoryIds=surrendered?[]:[...new Set((Array.isArray(lord.territoryIds)&&lord.territoryIds.length?lord.territoryIds:[territoryId]).map(String))];
 const actor={
  id, name: String(lord.name || "Rival Demon Lord"), countryId: lord.countryId || null, faction: "chaos",
  tileId: territoryId, territoryIds, territoryCount:territoryIds.length,
  cohortId:lord.cohortId||null,subCohortId:lord.subCohortId||null,
  level:Math.max(1,Math.floor(Number(lord.level)||1)),rank:String(lord.rank||"E"),
  dungeonLayoutGenerated:lord.playerRaidDungeon?.generated===true,
  dungeonFloorCount:Math.max(1,Math.floor(Number(lord.playerRaidDungeon?.floorCount||lord.dungeon?.floorCount||1)||1)),
  dungeonTrapCount:Math.max(0,Math.floor(Number(lord.playerRaidDungeon?.trapCount||lord.dungeon?.trapCount)||0)),
  dungeonTerrain:String(lord.playerRaidDungeon?.terrain||lord.dungeon?.terrain||"plains"),
  dungeonIntelligence:(()=>{
   const dossiers=cloneRivalData(persistedSimulationState?.world?.intelligence?.demonLord?.dossiers?.dungeons||{});
   const saved=cloneRivalData(worldRaidState.dungeonIntelligence||{});
   const merged={...dossiers,...saved};
   for(const [siteId,prior] of Object.entries(saved)){
    if(!prior||typeof prior!=="object")continue;
    const target=merged[siteId]&&typeof merged[siteId]==="object"?merged[siteId]:{};
    for(const key of ["perceivedRank","perceivedThreat","deceptionAppliedDay"])
     if(Object.prototype.hasOwnProperty.call(prior,key))target[key]=prior[key];
    merged[siteId]=target;
   }
   return merged;
  })(),
  resources:cloneRivalData(lord.resources||{gold:0,silver:0,copper:0,inventoryItems:[],offerPool:[]}),
  equipment:cloneRivalData(lord.equipment||{}),
  lastSimulatedGlobalTurn:Math.max(0,Math.floor(Number(lord.scheduler?.lastSimulatedGlobalTurn)||0)),
  ap:JSON.parse(JSON.stringify(lord.ap||{})),surrenderAPBonus:Math.max(0,Number(lord.surrenderAPBonus)||Number(lord.ap?.surrenderBonus)||0),
  divineWarCooldownUntilTurn:Math.max(0,Number(lord.divineWarCooldownUntilTurn)||0),
  divineWarAPLockStartTurn:Math.max(0,Number(lord.divineWarAPLockStartTurn)||0),
  divineWarAPLockUntilTurn:Math.max(0,Number(lord.divineWarAPLockUntilTurn)||0),
  nationalLeadership:JSON.parse(JSON.stringify(lord.nationalLeadership||lord.personality||{})),
  playstyle:JSON.parse(JSON.stringify(lord.playstyle||{})),
  members:surrendered?[]:members,
  // Keep canonical troop/Vassal records on the world actor as well as the raid
  // snapshot. Conquest and territory-group management operate on these records.
  vassals:JSON.parse(JSON.stringify(lord.vassals||[])),
  armies:{stacks:JSON.parse(JSON.stringify(lord.armies?.stacks||[]))},
  hp:Math.max(0,Number(lord.hp)||0),maxHp:Math.max(1,Number(lord.maxHp)||Number(lord.hp)||1),
  lastWorldBattleDay:Math.max(0,Math.floor(Number(lord.lastWorldBattleDay)||0)),
  deployedWorldDays:Array.isArray(lord.deployedWorldDays)?[...new Set(lord.deployedWorldDays.map(value=>Math.max(0,Math.floor(Number(value)||0))).filter(value=>value>0))].sort((a,b)=>a-b).slice(-45):[],
  status: surrendered ? "vassalized" : isDead ? "dead" : isEligible ? "active" : "inactive",
  nextDecisionDay: Math.max(1,Math.floor(Number(worldRaidState.nextDecisionDay??lord.worldRaidNextDecisionDay)||
   (safeDay + 1 + worldRaidDecisionOffset(id)))),
  currentExpeditionId: worldRaidState.currentExpeditionId || lord.activeExpeditionId || null,
  raidPartyMemberIds:JSON.parse(JSON.stringify(worldRaidState.raidPartyMemberIds||{})),
  warPartyMemberIds:JSON.parse(JSON.stringify(worldRaidState.warPartyMemberIds||{})),
  lastDivineWarDeclarationTurn:Math.max(0,Number(worldRaidState.lastDivineWarDeclarationTurn)||0),
  territoryGroups:JSON.parse(JSON.stringify(lord.territoryGroups||[{id:"main",territoryIds,vassalIds:[],unsupervisedSinceDay:null}]))
 };
 if(knownDungeonIds!==null)actor.knownDungeonIds=knownDungeonIds;
 return actor;
}

// live=true shares objects instead of copying them; onLordTurnEnd makes the real copy before saving.
function syncRivalDemonLordRecordFromState(lord,sim,live=false){
 const p=sim.player;
 const copy=value=>live?value:JSON.parse(JSON.stringify(value));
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
 if(Number.isFinite(Number(p.lastWorldBattleDay)))lord.lastWorldBattleDay=Number(p.lastWorldBattleDay);
 if(Array.isArray(p.deployedWorldDays))lord.deployedWorldDays=copy(p.deployedWorldDays);
 lord.stamina=Math.max(0,Number(p.stamina)||0);lord.maxStamina=Math.max(1,Number(p.maxStamina)||1);
 lord.mana=Math.max(0,Number(p.mana)||0);lord.maxMana=Math.max(1,Number(p.maxMana)||1);
 lord.sp=Math.max(0,Number(p.sp)||0);
 lord.equipment=copy((p.equipment||{}));
 lord.injuries=copy((p.injuries||[]));
 lord.skills=copy((p.skills||[]));
 lord.relationships=copy((sim.relationships||{}));
 lord.intelligence=copy((sim.world?.intelligence?.demonLord||lord.intelligence||{knownTargets:[],reports:[]}));
 lord.resources={
  ...(lord.resources||{}),
  // Equipment is authoritative only in owner.equipment, army/Vassal equipment,
  // and inventoryItems. The old weapons/armor arrays were empty placeholders.
  gold:Math.max(0,Number(sim.inventory?.gold)||0),
  silver:Math.max(0,Number(sim.inventory?.silver)||0),
  copper:Math.max(0,Number(sim.inventory?.copper)||0),
  food:Math.max(0,Math.floor(Number(sim.inventory?.rations)||0)),
  materials:copy((sim.inventory?.materials||{})),
  inventoryItems:copy((sim.inventory?.items||[])),
  offerPool:copy((sim.inventory?.offerPool||[]))
 };
 delete lord.resources.weapons;
 delete lord.resources.armor;
 lord.armies={stacks:copy((sim.units||[]))};
 lord.vassals=copy((sim.vassals||[]));
 lord.prisoners=copy((sim.prisoners||[]));
 lord.prisonerHistory=copy((sim.prisonerHistory||[]));
 lord.prisonerSystem=copy((sim.prisonerSystem||{}));
 lord.territoryCount=Math.max(1,Math.floor(Number(p.territoryCount)||lord.territoryIds?.length||1));
 lord.territoryIds=Array.isArray(p.territoryIds)?copy((p.territoryIds)):(lord.territoryIds||[]);
 lord.territoryGroups=copy((p.territoryGroups||lord.territoryGroups||[{id:"main",territoryIds:lord.territoryIds,vassalIds:[],unsupervisedSinceDay:null}]));
 lord.territoryGroupsUnlocked=p.territoryGroupsUnlocked===true||Number(p.level)>=5;
 lord.divineWarCooldownUntilTurn=Math.max(0,Number(p.divineWarCooldownUntilTurn)||Number(lord.divineWarCooldownUntilTurn)||0);
 lord.divineWarAPLockStartTurn=Math.max(0,Number(p.divineWarAPLockStartTurn)||Number(lord.divineWarAPLockStartTurn)||0);
 lord.divineWarAPLockUntilTurn=Math.max(0,Number(p.divineWarAPLockUntilTurn)||Number(lord.divineWarAPLockUntilTurn)||0);
 const dungeonProgression=copy(p.dungeonProgression||lord.dungeon||{});
 const raidDungeon=copy(p.playerRaidDungeon||lord.playerRaidDungeon||null);
 const layoutGenerated=raidDungeon?.generated===true&&!!raidDungeon.layout;
 const generatedLayout=layoutGenerated?raidDungeon.layout:null;
 lord.dungeon={...(lord.dungeon||{}),...dungeonProgression,
  generated:layoutGenerated,layoutGenerated,
  revision:layoutGenerated?Math.max(1,Number(lord.dungeon?.revision)||0)+1:Math.max(0,Number(lord.dungeon?.revision)||0),
  floorCount:layoutGenerated?(generatedLayout.floors?.length||1):Math.max(1,Math.floor(Number(dungeonProgression.floorCount)||1)),
  estimatedFloorCount:Math.max(1,Number(p.level)||1),
  roomCount:layoutGenerated?(generatedLayout.rooms?.length||0):0,
  conditionCount:layoutGenerated?(generatedLayout.conditions?.length||0):0,
  terrain:String(dungeonProgression.terrain||lord.dungeon?.terrain||"plains")};
 if(layoutGenerated)lord.playerRaidDungeon=raidDungeon;
 lord.simulationState=sim.contentSavedByEngine||null;
}

function cloneRivalData(value){return value==null?value:JSON.parse(JSON.stringify(value));}
function captureRivalSharedWorldContextBaseline(context){
 if(!context)return null;
 const balances={};
 for(const [id,country] of Object.entries(context.namedAdventurers?.countries||{}))
  balances[id]={gold:Number(country.intelTreasury)||0,silver:Number(country.intelSilver)||0,copper:Number(country.intelCopper)||0};
 const market=context.market||{};
 const politicalFields=["factionAlignment","subjectStatus","status","protectionFaction","autonomy","loyalty","victoryProtection","originalFactionAlignment"];
 const namedCountryState={};
 for(const [id,country] of Object.entries(context.namedAdventurers?.countries||{})){
  namedCountryState[id]={};
  for(const field of politicalFields)if(country?.[field]!==undefined)namedCountryState[id][field]=cloneRivalData(country[field]);
 }
 return {balances,countryIntel:cloneRivalData(context.orderIntelCountries||{}),
  orderCountries:cloneRivalData(context.orderCountries||{}),
  diplomacyCountries:cloneRivalData(context.diplomacy?.countries||{}),
  namedCountryState,
  transactionIds:new Set((market.transactions||[]).map(item=>String(item.id))),
  deliveryLedger:cloneRivalData(market.deliveryLedger||{}),
  nextTransaction:Math.max(1,Number(market.nextTransaction)||1)};
}
function mergeRivalCountryDossier(target,incoming){
 const prior=target&&typeof target==="object"?target:{},next=cloneRivalData(incoming)||{},facts=new Map();
 for(const fact of [...(prior.facts||[]),...(next.facts||[])]){
  const key=String(fact.id||((fact.key||"")+"|"+(fact.value||"")+"|"+(fact.sourceReportId||fact.reportId||"")));
  const old=facts.get(key);
  if(!old||Number(fact.confidence||0)>=Number(old.confidence||0))facts.set(key,cloneRivalData(fact));
 }
 const provenance=[...(prior.marketProvenance||[]),...(next.marketProvenance||[])],seen=new Set();
 return {...prior,...next,facts:[...facts.values()],
  level:Math.max(Number(prior.level)||0,Number(next.level)||0),
  confidence:Math.max(Number(prior.confidence)||0,Number(next.confidence)||0),
  lastUpdatedTurn:Math.max(Number(prior.lastUpdatedTurn)||0,Number(next.lastUpdatedTurn)||0),
  marketProvenance:provenance.filter(item=>{const key=JSON.stringify(item);if(seen.has(key))return false;seen.add(key);return true;})};
}
function mergeRivalOrderCountryStateIntoContext(context,simWorld,baseline){
 if(!context||!simWorld)return;
 const sourceCountries=simWorld.order?.countries||{};
 const sharedCountries=context.orderCountries||(context.orderCountries={});
 for(const [countryId,source] of Object.entries(sourceCountries)){
  if(!source||typeof source!=="object")continue;
  const before=baseline?.orderCountries?.[countryId]||{};
  const target=sharedCountries[countryId]||(sharedCountries[countryId]=cloneRivalData(source));
  for(const field of ["relationship","permitsForeignAdventurers"]){
   if(source[field]===before[field])continue;
   if(target[field]===before[field]||target[field]===undefined)target[field]=cloneRivalData(source[field]);
  }
  const sourceRelations=source.relationships||{},beforeRelations=before.relationships||{};
  target.relationships=target.relationships&&typeof target.relationships==="object"?target.relationships:{};
  for(const [otherCountry,value] of Object.entries(sourceRelations)){
   if(value===beforeRelations[otherCountry])continue;
   if(target.relationships[otherCountry]===beforeRelations[otherCountry]||target.relationships[otherCountry]===undefined)
    target.relationships[otherCountry]=cloneRivalData(value);
  }
 }
}
function mergeRivalNamedCountryStateIntoContext(context,simWorld,baseline){
 if(!context||!simWorld)return;
 const sourceCountries=simWorld.order?.namedAdventurers?.countries||{};
 const sharedCountries=context.namedAdventurers?.countries||{};
 const fields=["factionAlignment","subjectStatus","status","protectionFaction","autonomy","loyalty","victoryProtection","originalFactionAlignment"];
 for(const [countryId,source] of Object.entries(sourceCountries)){
  const target=sharedCountries[countryId];if(!source||!target)continue;
  const before=baseline?.namedCountryState?.[countryId]||{};
  for(const field of fields){
   if(source[field]===undefined||JSON.stringify(source[field])===JSON.stringify(before[field]))continue;
   if(target[field]===undefined||JSON.stringify(target[field])===JSON.stringify(before[field]))
    target[field]=cloneRivalData(source[field]);
  }
 }
}
function mergeRivalDemonLordSimulationWorldIntoContext(context,simWorld,lordId){
 if(!context||!simWorld)return;
 const baseline=simWorld.rivalDemonLordSharedContextBaseline||captureRivalSharedWorldContextBaseline(context);
 const registry=simWorld.order?.namedAdventurers||{},sharedCountries=context.namedAdventurers?.countries||{};
 for(const [id,country] of Object.entries(registry.countries||{})){
  const shared=sharedCountries[id];if(!shared)continue;
  const before=baseline?.balances?.[id]||{gold:Number(shared.intelTreasury)||0,silver:Number(shared.intelSilver)||0,copper:Number(shared.intelCopper)||0};
  for(const [field,key] of [["intelTreasury","gold"],["intelSilver","silver"],["intelCopper","copper"]]){
   const change=(Number(country[field])||0)-Number(before[key]||0);
   if(change)shared[field]=Math.max(0,(Number(shared[field])||0)+change);
  }
 }
 const currentIntel=simWorld.intelligence?.order?.countries||{},sharedIntel=context.orderIntelCountries||(context.orderIntelCountries={});
 for(const [countryId,current] of Object.entries(currentIntel)){
  const before=baseline?.countryIntel?.[countryId]||{reports:[],dossiers:{}};
  const shared=sharedIntel[countryId]||(sharedIntel[countryId]={countryId,reports:[],dossiers:{}});
  shared.reports=Array.isArray(shared.reports)?shared.reports:[];
  const reportIds=new Set(shared.reports.map(item=>String(item.id||"")));
  for(const report of current.reports||[]){
   const old=(before.reports||[]).some(item=>String(item.id||"")===String(report.id||""));
   if(!old&&report?.id&&!reportIds.has(String(report.id))){shared.reports.unshift(cloneRivalData(report));reportIds.add(String(report.id));}
  }
  shared.dossiers=shared.dossiers||{};
  for(const [bucket,entries] of Object.entries(current.dossiers||{})){
   shared.dossiers[bucket]=shared.dossiers[bucket]||{};
   for(const [targetId,dossier] of Object.entries(entries||{})){
    if(JSON.stringify(dossier)===JSON.stringify(before.dossiers?.[bucket]?.[targetId]))continue;
    shared.dossiers[bucket][targetId]=mergeRivalCountryDossier(shared.dossiers[bucket][targetId],dossier);
   }
  }
 }
 const currentMarket=simWorld.intelligence?.market||{},sharedMarket=context.market||(context.market={quotes:{},transactions:[],deliveryLedger:{},nextTransaction:1});
 sharedMarket.transactions=Array.isArray(sharedMarket.transactions)?sharedMarket.transactions:[];
 const transactionIds=new Set(sharedMarket.transactions.map(item=>String(item.id)));
 for(const item of currentMarket.transactions||[]){
  if(baseline?.transactionIds?.has(String(item.id))||transactionIds.has(String(item.id)))continue;
  sharedMarket.transactions.unshift(cloneRivalData(item));transactionIds.add(String(item.id));
 }
 if(sharedMarket.transactions.length>250)sharedMarket.transactions.length=250;
 sharedMarket.deliveryLedger=sharedMarket.deliveryLedger||{};
 for(const [key,value] of Object.entries(currentMarket.deliveryLedger||{}))
  if(JSON.stringify(value)!==JSON.stringify(baseline?.deliveryLedger?.[key]))sharedMarket.deliveryLedger[key]=cloneRivalData(value);
 sharedMarket.nextTransaction=Math.max(Number(sharedMarket.nextTransaction)||1,Number(currentMarket.nextTransaction)||1);
 mergeRivalOrderCountryStateIntoContext(context,simWorld,baseline);
 mergeRivalNamedCountryStateIntoContext(context,simWorld,baseline);
 mergeRivalDiplomacyStateIntoContext(context,simWorld.diplomacy,lordId,baseline?.diplomacyCountries||{});
 delete simWorld.rivalDemonLordSharedContextBaseline;
}

function upsertRivalDiplomacyRecord(records,incoming,replace=true){
 const list=Array.isArray(records)?records:([]);
 const id=String(incoming?.id||"");if(!id)return list;
 const index=list.findIndex(item=>String(item?.id||"")===id);
 if(index<0)list.unshift(cloneRivalData(incoming));
 else if(replace)list[index]=cloneRivalData(incoming);
 return list;
}
function mergeLegacyRivalDiplomacy(context,legacy,lordId){
 if(!context||!legacy)return;
 const shared=context.diplomacy||(context.diplomacy={schemaVersion:1,initialized:false,countries:{},fearRelations:{},treaties:[],proposals:[],history:[],secrets:[],lastProcessedDay:0,resolutionSequence:0});
 shared.treaties=Array.isArray(shared.treaties)?shared.treaties:[];
 shared.proposals=Array.isArray(shared.proposals)?shared.proposals:[];
 shared.history=Array.isArray(shared.history)?shared.history:[];
 for(const item of legacy.treaties||[]){
  const copy=cloneRivalData(item);copy.actorId=String(copy.actorId||lordId);
  copy.fromCountryId=copy.fromCountryId||copy.actorId;
  upsertRivalDiplomacyRecord(shared.treaties,copy,false);
 }
 for(const item of legacy.proposals||[]){
  const copy=cloneRivalData(item);
  copy.actorId=String(copy.actorId||lordId);
  upsertRivalDiplomacyRecord(shared.proposals,copy,false);
 }
 for(const item of legacy.history||[]){
  const copy=cloneRivalData(item);copy.actorId=String(copy.actorId||lordId);
  upsertRivalDiplomacyRecord(shared.history,copy,false);
 }
}
function mergeRivalDiplomacyStateIntoContext(context,simDiplomacy,lordId,baselineCountries={}){
 if(!context||!simDiplomacy)return;
 const actorId=String(lordId),shared=context.diplomacy||(context.diplomacy={schemaVersion:1,initialized:false,countries:{},fearRelations:{},treaties:[],proposals:[],history:[],secrets:[],lastProcessedDay:0,resolutionSequence:0});
 shared.countries=shared.countries&&typeof shared.countries==="object"?shared.countries:{};
 shared.treaties=Array.isArray(shared.treaties)?shared.treaties:[];
 shared.proposals=Array.isArray(shared.proposals)?shared.proposals:[];
 shared.history=Array.isArray(shared.history)?shared.history:[];
 for(const treaty of simDiplomacy.treaties||[]){
  if(String(treaty.actorId||treaty.fromCountryId||"player")===actorId)upsertRivalDiplomacyRecord(shared.treaties,treaty,true);
 }
 for(const proposal of simDiplomacy.proposals||[]){
  const owner=String(proposal.actorId||
   (proposal.fromCountryId===actorId||proposal.toCountryId===actorId?actorId:
    proposal.fromCountryId==="player"||proposal.toCountryId==="player"?"player":proposal.fromCountryId||"player"));
  if(owner===actorId)upsertRivalDiplomacyRecord(shared.proposals,proposal,true);
 }
 for(const entry of simDiplomacy.history||[]){
  if(String(entry.actorId||"player")===actorId)upsertRivalDiplomacyRecord(shared.history,entry,true);
 }
 for(const [countryId,source] of Object.entries(simDiplomacy.countries||{})){
  if(!source)continue;
  const target=shared.countries[countryId]||(shared.countries[countryId]=cloneRivalData(source));
  if(target!==source){
   target.treatyIds=[...new Set([...(target.treatyIds||[]),...(source.treatyIds||[])].map(String))];
   target.lastAiProposalDayByActor=target.lastAiProposalDayByActor&&typeof target.lastAiProposalDayByActor==="object"?target.lastAiProposalDayByActor:{};
   for(const [actorId,day] of Object.entries(source.lastAiProposalDayByActor||{}))
    target.lastAiProposalDayByActor[actorId]=Math.max(Number(target.lastAiProposalDayByActor[actorId])||0,Number(day)||0);
   if(Number(target.lastAiProposalDay)===0&&Number(source.lastAiProposalDay)>0)target.lastAiProposalDay=Number(source.lastAiProposalDay);
   const before=baselineCountries[countryId]||{};
   for(const field of ["embassyActors","embassyEstablishedDayByActor","protectionPactsByActor"]){
    const sourceMap=source[field]&&typeof source[field]==="object"?source[field]:{};
    const beforeMap=before[field]&&typeof before[field]==="object"?before[field]:{};
    const targetMap=target[field]&&typeof target[field]==="object"?target[field]:(target[field]={});
    if(Object.prototype.hasOwnProperty.call(sourceMap,actorId))targetMap[actorId]=cloneRivalData(sourceMap[actorId]);
    else if(Object.prototype.hasOwnProperty.call(beforeMap,actorId))delete targetMap[actorId];
   }
   const sourceAid=source.aidReceived&&typeof source.aidReceived==="object"?source.aidReceived:{};
   const beforeAid=before.aidReceived&&typeof before.aidReceived==="object"?before.aidReceived:{};
   target.aidReceived=target.aidReceived&&typeof target.aidReceived==="object"?target.aidReceived:{};
   for(const [resource,amount] of Object.entries(sourceAid)){
    const change=(Number(amount)||0)-(Number(beforeAid[resource])||0);
    if(change)target.aidReceived[resource]=Math.max(0,(Number(target.aidReceived[resource])||0)+change);
   }
   const globalPoliticalFields=["status","factionAlignment","subjectStatus","protectionFaction","autonomy","loyalty","victoryProtection","originalFactionAlignment"];
   for(const field of globalPoliticalFields){
    if(source[field]===undefined||JSON.stringify(source[field])===JSON.stringify(before[field]))continue;
    if(target[field]===undefined||JSON.stringify(target[field])===JSON.stringify(before[field]))
     target[field]=cloneRivalData(source[field]);
   }
   for(const [key,value] of Object.entries(source))if(target[key]===undefined&&key!=="lastAiProposalDayByActor"&&
     !["embassyActors","embassyEstablishedDayByActor","protectionPactsByActor","aidReceived"].includes(key)&&
     !globalPoliticalFields.includes(key))target[key]=cloneRivalData(value);
  }
 }
 shared.initialized=shared.initialized||!!simDiplomacy.initialized;
 if(!shared.rules&&simDiplomacy.rules)shared.rules=cloneRivalData(simDiplomacy.rules);
}
const rivalAttachedContexts=new WeakMap();
function attachRivalDemonLordDiplomacyContext(sim,lord,context){
 if(!context||rivalAttachedContexts.get(sim)===context)return;
 rivalAttachedContexts.set(sim,context);
 const world=sim.world||(sim.world={}),lordId=String(lord.id);
 const home=cloneRivalData(context.homeCountriesByTerritory?.[String(lord.homeTerritoryId||lord.territoryIds?.[0]||"")])||null;
 const contacts=Array.isArray(home?.neighborIds)?home.neighborIds.map(String):[];
 const named=cloneRivalData(context.namedAdventurers||{initialized:true,countries:{},adventurers:{},governmentHeads:{},parties:{}});
 named.initialized=true;
 world.order=world.order&&typeof world.order==="object"?world.order:{};
 world.order.namedAdventurers=named;
 world.order.countries=cloneRivalData(context.orderCountries||world.order.countries||{});
 world.intelligence=world.intelligence&&typeof world.intelligence==="object"?world.intelligence:{};
 world.intelligence.order={countries:{},guilds:{}};
 for(const countryId of contacts){const entry=context.orderIntelCountries?.[countryId];if(entry)world.intelligence.order.countries[countryId]=cloneRivalData(entry);}
 world.intelligence.market=cloneRivalData(context.market||world.intelligence.market||{quotes:{},transactions:[],deliveryLedger:{},nextTransaction:1});
 if(!world.rivalDemonLordSharedContextBaseline)world.rivalDemonLordSharedContextBaseline=captureRivalSharedWorldContextBaseline(context);
 const privateState=world.rivalDemonLordDiplomacyPrivate&&typeof world.rivalDemonLordDiplomacyPrivate==="object"
  ?world.rivalDemonLordDiplomacyPrivate:{};
 const legacy=world.diplomacy&&typeof world.diplomacy==="object"?world.diplomacy:null;
 if(!privateState.sharedContractsImported&&legacy)mergeLegacyRivalDiplomacy(context,legacy,lordId);
 const shared=cloneRivalData(context.diplomacy||{schemaVersion:1,initialized:false,countries:{},fearRelations:{},treaties:[],proposals:[],history:[],secrets:[],lastProcessedDay:0,resolutionSequence:0});
 shared.countries=shared.countries&&typeof shared.countries==="object"?shared.countries:{};
 shared.treaties=Array.isArray(shared.treaties)?shared.treaties:[];
 shared.proposals=Array.isArray(shared.proposals)?shared.proposals:[];
 shared.history=Array.isArray(shared.history)?shared.history:[];
 shared.fearRelations=cloneRivalData(privateState.fearRelations||legacy?.fearRelations||{});
 shared.lastProcessedDay=Math.max(0,Math.floor(Number(privateState.lastProcessedDay??legacy?.lastProcessedDay)||0));
 shared.resolutionSequence=Math.max(0,Math.floor(Number(privateState.resolutionSequence??legacy?.resolutionSequence)||0));
 world.diplomacy=shared;
 world.rivalDemonLordDiplomacyPrivate={version:1,sharedContractsImported:true,
  fearRelations:cloneRivalData(shared.fearRelations),lastProcessedDay:shared.lastProcessedDay,resolutionSequence:shared.resolutionSequence};
 world.rivalDemonLordHomeCountry=home?{id:"rival-home:"+String(lord.homeTerritoryId||lord.id),name:home.name||"Chaos",factionAlignment:"chaos",neighborIds:contacts,territoryCount:Math.max(1,Number(home.territoryCount)||1)}:{id:"rival-home:"+String(lord.homeTerritoryId||lord.id),name:"Chaos",factionAlignment:"chaos",neighborIds:[]};
 world.rivalDemonLordDiplomacyContacts=contacts;
 sim.player.nationalLeadership=cloneRivalData(lord.nationalLeadership||lord.personality||sim.player.nationalLeadership||{});
 sim.player.personality=cloneRivalData(lord.personality||lord.nationalLeadership||sim.player.personality||{});
 sim.player.playstyle=cloneRivalData(lord.playstyle||sim.player.playstyle||{});
}
function saveRivalSimulationWithoutSharedDiplomacyContext(engine,sim){
 const world=sim.world||{},order=world.order||{},intelligence=world.intelligence||{},diplomacy=world.diplomacy||{};
 const previousPrivate=world.rivalDemonLordDiplomacyPrivate||{};
 world.rivalDemonLordDiplomacyPrivate={version:1,sharedContractsImported:true,
  fearRelations:cloneRivalData(diplomacy.fearRelations||previousPrivate.fearRelations||{}),
  lastProcessedDay:Math.max(0,Math.floor(Number(diplomacy.lastProcessedDay)||0)),
  resolutionSequence:Math.max(0,Math.floor(Number(diplomacy.resolutionSequence)||0))};
 const saved={namedAdventurers:order.namedAdventurers,orderCountries:order.countries,orderIntel:intelligence.order,market:intelligence.market,baseline:world.rivalDemonLordSharedContextBaseline,
  diplomacy:world.diplomacy,homeCountry:world.rivalDemonLordHomeCountry,contacts:world.rivalDemonLordDiplomacyContacts};
 if(engine.pruneDefaultDiplomacyFear)world.rivalDemonLordDiplomacyPrivate.fearRelations=
  engine.pruneDefaultDiplomacyFear(sim,world.rivalDemonLordDiplomacyPrivate.fearRelations);
 try{
  delete order.namedAdventurers;delete order.countries;delete intelligence.order;delete intelligence.market;delete world.diplomacy;delete world.rivalDemonLordSharedContextBaseline;
  delete world.rivalDemonLordHomeCountry;delete world.rivalDemonLordDiplomacyContacts;
  const serialized=engine.save(sim);
  try{
   const parsed=typeof serialized==="string"?JSON.parse(serialized):cloneRivalData(serialized);
   const savedState=parsed?.format==="three-factions-dungeon-state"&&parsed.state?parsed.state:parsed;
   if(sim.world?.isRivalDemonLordSimulation===true&&savedState&&typeof savedState==="object"){
    delete savedState.dungeon;
    savedState.rivalDungeonLayoutOmitted=true;
   }
   return typeof serialized==="string"?JSON.stringify(parsed):parsed;
  }catch(error){throw new Error("Could not safely serialize the compact rival Demon Lord simulation state: "+String(error?.message||error));}
 }finally{
  if(saved.namedAdventurers!==undefined)order.namedAdventurers=saved.namedAdventurers;
  if(saved.orderCountries!==undefined)order.countries=saved.orderCountries;
  if(saved.orderIntel!==undefined)intelligence.order=saved.orderIntel;
  if(saved.market!==undefined)intelligence.market=saved.market;
  if(saved.diplomacy!==undefined)world.diplomacy=saved.diplomacy;
  if(saved.baseline!==undefined)world.rivalDemonLordSharedContextBaseline=saved.baseline;
  if(saved.homeCountry!==undefined)world.rivalDemonLordHomeCountry=saved.homeCountry;
  if(saved.contacts!==undefined)world.rivalDemonLordDiplomacyContacts=saved.contacts;
 }
}
function captureRivalDiplomacyBaseline(context){
 if(!context)return null;
 const balances={};
 for(const [id,country] of Object.entries(context.namedAdventurers?.countries||{}))balances[id]={gold:Number(country.intelTreasury)||0,silver:Number(country.intelSilver)||0,copper:Number(country.intelCopper)||0};
 const market=context.market||{};
 return {balances,countryIntel:cloneRivalData(context.orderIntelCountries||{}),
  orderCountries:cloneRivalData(context.orderCountries||{}),
  namedCountries:cloneRivalData(Object.fromEntries(Object.entries(context.namedAdventurers?.countries||{}).map(([id,country])=>[id,Object.fromEntries(["factionAlignment","subjectStatus","status","protectionFaction","autonomy","loyalty","victoryProtection","originalFactionAlignment"].filter(field=>country?.[field]!==undefined).map(field=>[field,cloneRivalData(country[field])]))]))),
  diplomacy:cloneRivalData(context.diplomacy||{}),
  transactionIds:new Set((market.transactions||[]).map(item=>String(item.id))),
  deliveryLedger:cloneRivalData(market.deliveryLedger||{}),nextTransaction:Math.max(1,Number(market.nextTransaction)||1)};
}
function buildRivalDiplomacyDelta(context,baseline,deltaId){
 if(!context||!baseline)return null;
 const balances=[],countryIntel=[];
 for(const [id,country] of Object.entries(context.namedAdventurers?.countries||{})){
  const before=baseline.balances[id]||{gold:0,silver:0,copper:0};
  const delta={gold:(Number(country.intelTreasury)||0)-before.gold,silver:(Number(country.intelSilver)||0)-before.silver,copper:(Number(country.intelCopper)||0)-before.copper};
  if(delta.gold||delta.silver||delta.copper)balances.push({countryId:id,...delta});
 }
 for(const [id,current] of Object.entries(context.orderIntelCountries||{})){
  const before=baseline.countryIntel[id]||{reports:[],dossiers:{}},oldReports=new Set((before.reports||[]).map(x=>String(x.id)));
  const reports=(current.reports||[]).filter(x=>!oldReports.has(String(x.id))),dossiers={};
  for(const bucket of ["countries","parties","dungeons","prisoners","guilds","demonLords"]){
   const now=current.dossiers?.[bucket]||{},old=before.dossiers?.[bucket]||{};
   for(const [targetId,dossier] of Object.entries(now))if(JSON.stringify(dossier)!==JSON.stringify(old[targetId]))(dossiers[bucket]||(dossiers[bucket]={}))[targetId]=cloneRivalData(dossier);
  }
  const counterIntelligence=JSON.stringify(current.counterIntelligence||null)!==JSON.stringify(before.counterIntelligence||null)?cloneRivalData(current.counterIntelligence||null):null;
  if(reports.length||Object.keys(dossiers).length||counterIntelligence)countryIntel.push({countryId:id,reports:cloneRivalData(reports),dossiers,counterIntelligence});
 }
 const market=context.market||{},transactions=(market.transactions||[]).filter(item=>!baseline.transactionIds.has(String(item.id))),deliveryLedger={};
 for(const [key,value] of Object.entries(market.deliveryLedger||{}))if(JSON.stringify(value)!==JSON.stringify(baseline.deliveryLedger?.[key]))deliveryLedger[key]=cloneRivalData(value);
 const currentDiplomacy=context.diplomacy||{},beforeDiplomacy=baseline.diplomacy||{};
 const upserts=(key)=>{const prior=new Map((beforeDiplomacy[key]||[]).map(item=>[String(item.id),JSON.stringify(item)]));
  return (currentDiplomacy[key]||[]).filter(item=>!prior.has(String(item.id))||prior.get(String(item.id))!==JSON.stringify(item)).map(cloneRivalData);};
 const countryDiplomacy=[];
 for(const [id,country] of Object.entries(currentDiplomacy.countries||{})){
  if(JSON.stringify(country)!==JSON.stringify(beforeDiplomacy.countries?.[id]))countryDiplomacy.push({countryId:id,record:cloneRivalData(country)});
 }
 const diplomacyDelta={initialized:!!currentDiplomacy.initialized,
  rules:cloneRivalData(currentDiplomacy.rules||null),
  treaties:upserts("treaties"),proposals:upserts("proposals"),history:upserts("history"),countries:countryDiplomacy};
 const orderCountries=[];
 for(const [id,current] of Object.entries(context.orderCountries||{})){
  const before=baseline.orderCountries?.[id]||{},changes={};
  for(const field of ["relationship","permitsForeignAdventurers"])
   if(current[field]!==before[field])changes[field]=cloneRivalData(current[field]);
  const relationships={};
  for(const [otherCountry,value] of Object.entries(current.relationships||{}))
   if(value!==before.relationships?.[otherCountry])relationships[otherCountry]=cloneRivalData(value);
  if(Object.keys(relationships).length)changes.relationships=relationships;
  if(Object.keys(changes).length)orderCountries.push({countryId:id,changes});
 }
 const namedCountries=[];
 for(const [id,current] of Object.entries(context.namedAdventurers?.countries||{})){
  const before=baseline.namedCountries?.[id]||{},record={};
  for(const field of ["factionAlignment","subjectStatus","status","protectionFaction","autonomy","loyalty","victoryProtection","originalFactionAlignment"])
   if(current[field]!==undefined&&JSON.stringify(current[field])!==JSON.stringify(before[field]))record[field]=cloneRivalData(current[field]);
  if(Object.keys(record).length)namedCountries.push({countryId:id,record});
 }
 return {id:String(deltaId||""),countryBalances:balances,countryIntel,orderCountries,namedCountries,diplomacy:diplomacyDelta,
  transactions:cloneRivalData(transactions),deliveryLedger,nextTransaction:Math.max(1,Number(market.nextTransaction)||baseline.nextTransaction)};
}
function hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine){
 if(!lord||!sim?.player)return;
 sim.player.territoryIds=[...(lord.territoryIds||[])].map(String);
 sim.player.territoryCount=Math.max(1,Number(lord.territoryCount)||sim.player.territoryIds.length||1);
 sim.player.territoryGroups=cloneRivalData(lord.territoryGroups||[{id:"main",territoryIds:sim.player.territoryIds,vassalIds:[],unsupervisedSinceDay:null}]);
 sim.player.territoryGroupsUnlocked=lord.territoryGroupsUnlocked===true||Number(lord.level)>=5;
 sim.player.dungeonProgression=cloneRivalData(lord.dungeon||sim.player.dungeonProgression||{});
 sim.player.playerRaidDungeon=cloneRivalData(lord.playerRaidDungeon||sim.player.playerRaidDungeon||null);
 if(sim.player.playerRaidDungeon?.generated&&sim.player.playerRaidDungeon.layout){
  sim.dungeon=cloneRivalData(sim.player.playerRaidDungeon.layout);
  const rooms=sim.dungeon.rooms||[],conditions=sim.dungeon.conditions||[];
  sim.player.dpUsed=rooms.reduce((sum,room)=>sum+Math.max(0,Number(room.dp)||0),0)+
   conditions.reduce((sum,item)=>sum+Math.max(0,Number(item.dp)||0),0);
 }
 sim.player.divineEffects=cloneRivalData(lord.divineEffects||sim.player.divineEffects||[]);
 if(Number.isFinite(Number(lord.maxHp)))sim.player.maxHp=Math.max(1,Number(lord.maxHp));
 if(Number.isFinite(Number(lord.hp)))sim.player.hp=Math.max(0,Math.min(sim.player.maxHp,Number(lord.hp)));
 if(String(lord.status||"").toLowerCase()==="dead"||sim.player.hp<=0)sim.player.status="dead";
 if(["vassalized","surrendered"].includes(String(lord.status||"").toLowerCase()))sim.player.status="vassalized";
 sim.player.surrenderAPBonus=Math.max(0,Number(lord.surrenderAPBonus)||Number(lord.ap?.surrenderBonus)||0);
 sim.inventory=sim.inventory&&typeof sim.inventory==="object"?sim.inventory:{};
 if(Array.isArray(lord.resources?.inventoryItems))sim.inventory.items=cloneRivalData(lord.resources.inventoryItems);
 sim.inventory.offerPool=Array.isArray(lord.resources?.offerPool)?cloneRivalData(lord.resources.offerPool):[];
 for(const currency of ["gold","silver","copper"])if(Number.isFinite(Number(lord.resources?.[currency])))sim.inventory[currency]=Math.max(0,Number(lord.resources[currency])||0);
 sim.units=cloneRivalData(lord.armies?.stacks||sim.units||[]);
 sim.vassals=cloneRivalData(lord.vassals||sim.vassals||[]);
 sim.player.vassalIds=sim.vassals.map(vassal=>String(vassal.id));
 if(Number.isFinite(Number(lord.lastWorldBattleDay)))sim.player.lastWorldBattleDay=Number(lord.lastWorldBattleDay);
 if(Array.isArray(lord.deployedWorldDays))sim.player.deployedWorldDays=cloneRivalData(lord.deployedWorldDays);
 for(const unit of sim.units||[])if(!unit.vassal)unit.deferRaidProfile=true;
 if(typeof engine?.prepareRivalDemonLordSimulationState==="function")
  engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
 return sim;
}
async function runRivalTurns({engine,simulation,index,targetGlobalTurn,seed,io,onProgress,intelligenceTargets,diplomacyContext,onRecordsSaved,warContext={},onLifecycle}){
 const runtimeStates=new Map();
 const diplomacyBaseline=captureRivalDiplomacyBaseline(diplomacyContext);
 const warAwareIO={
  loadRecords:async ids=>{
   const records=await io.loadRecords(ids);
   return records.map(lord=>{
    const lock=warContext?.[String(lord.id)];
    if(lock){
     lord.divineWarCooldownUntilTurn=Math.max(Number(lord.divineWarCooldownUntilTurn)||0,Number(lock.divineWarCooldownUntilTurn)||0);
     lord.divineWarAPLockStartTurn=Math.max(Number(lord.divineWarAPLockStartTurn)||0,Number(lock.divineWarAPLockStartTurn)||0);
     lord.divineWarAPLockUntilTurn=Math.max(Number(lord.divineWarAPLockUntilTurn)||0,Number(lock.divineWarAPLockUntilTurn)||0);
     const worldOwned=lock.worldOwnedState;
     if(worldOwned&&typeof worldOwned==="object"){
      if(Array.isArray(worldOwned.territoryIds)){
       lord.territoryIds=[...new Set(worldOwned.territoryIds.map(String))];
       lord.territoryCount=Math.max(1,Number(worldOwned.territoryCount)||lord.territoryIds.length||1);
      }
      if(Array.isArray(worldOwned.territoryGroups))lord.territoryGroups=cloneRivalData(worldOwned.territoryGroups);
      if(Array.isArray(worldOwned.vassals))lord.vassals=cloneRivalData(worldOwned.vassals);
      if(worldOwned.armies&&typeof worldOwned.armies==="object")lord.armies=cloneRivalData(worldOwned.armies);
      if(Number.isFinite(Number(worldOwned.hp)))lord.hp=Math.max(0,Number(worldOwned.hp));
      if(Number.isFinite(Number(worldOwned.maxHp)))lord.maxHp=Math.max(1,Number(worldOwned.maxHp));
      if(Number.isFinite(Number(worldOwned.lastWorldBattleDay)))lord.lastWorldBattleDay=Number(worldOwned.lastWorldBattleDay);
      if(Array.isArray(worldOwned.deployedWorldDays))lord.deployedWorldDays=cloneRivalData(worldOwned.deployedWorldDays);
     }
    }
    return lord;
   });
  },
  saveRecords:records=>io.saveRecords(records)
 };
  const strategy={
   seed,batchSize:50,maxActions:1000,
   onBatchProgress:onProgress,
   onSubCohortStart:event=>onLifecycle?.({stage:"subcohort-start",...event}),
   onBatchStart:event=>onLifecycle?.({stage:"batch-start",...event}),
   onBatchLoaded:event=>onLifecycle?.({stage:"batch-loaded",...event}),
   onLordStart:event=>onLifecycle?.({stage:"lord-start",...event}),
   onLordActionProgress:event=>onLifecycle?.({stage:"lord-action-progress",...event}),
   onLordHeartbeat:event=>onLifecycle?.({stage:"lord-heartbeat",...event}),
   onLordComplete:event=>onLifecycle?.({stage:"lord-complete",...event}),
   onBatchPersisted:event=>onLifecycle?.({stage:"batch-persisted",...event}),
   onSubCohortComplete:event=>onLifecycle?.({stage:"subcohort-complete",...event}),
   onBatchSaved:records=>{
    for(const lord of records||[])runtimeStates.delete(lord?.id);
    if(typeof onRecordsSaved==="function"){
     const savedActors=(records||[]).filter(Boolean).map(lord=>buildRivalDemonLordWorldRaidActor(lord,Math.ceil(Math.max(1,Number(targetGlobalTurn)||1)/3)));
     if(savedActors.length)onRecordsSaved(savedActors);
    }
   },

   // processDueCohorts invokes this once for the single Lord currently being
   // processed. It never deducts AP from any other Lord in the shared batch.
   processVassalRecruitment:(lord,cycle)=>{
    const lordStatus=String(lord.status||"active").toLowerCase();
    if(lordStatus!=="active")return {eligible:false,recruitedCount:0,reason:"lord_inactive"};
    const cycleEndTurn=Math.max(1,Math.floor(Number(cycle.cycleEndTurn)||Number(cycle.globalTurn)||1)+
      (cycle.cycleEndTurn===undefined?8:0));
    lord.scheduler=lord.scheduler&&typeof lord.scheduler==="object"?lord.scheduler:{};
    const lastCheck=Math.max(0,Math.floor(Number(lord.scheduler.lastVassalRecruitmentGlobalTurn)||0));
    const period=Math.max(1,Math.floor(Number(engine.RIVAL_VASSAL_RECRUITMENT_PERIOD_GLOBAL_TURNS)||54));
    if(cycleEndTurn-lastCheck<period)return {eligible:false,due:false,recruitedCount:0,reason:"not_due"};
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
     runtimeStates.set(lord.id,sim);
    }
    attachRivalDemonLordDiplomacyContext(sim,lord,diplomacyContext);
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(Number(sim.meta.turn)||1,cycleEndTurn);
    sim.meta.day=Math.max(Number(sim.meta.day)||1,Math.ceil(cycleEndTurn/3));
    const result=engine.recruitRivalDemonLordVassals(sim,{
     globalTurn:cycleEndTurn,seed:sim.meta.seed||lord.worldSeed||1,lordStatus
    });
    // Stamp every scheduled check for an active Lord, even if level/race eligibility
    // is not met yet. This keeps the 18-day cadence bounded for low-level rivals.
    // Failed slot rolls are retried at the next check without per-candidate state.
    lord.scheduler.lastVassalRecruitmentGlobalTurn=cycleEndTurn;
    if(result?.eligible!==true)return {...(result||{}),due:true,checked:true,globalTurn:cycleEndTurn};
    if(Number(result.recruitedCount)>0){
     sim.player.ap=0;
     syncRivalDemonLordRecordFromState(lord,sim,true);
    }
    return {...result,due:true,checked:true,globalTurn:cycleEndTurn};
   },
   processBreedingCycle:(lord,cycle)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
     runtimeStates.set(lord.id,sim);
    }
    attachRivalDemonLordDiplomacyContext(sim,lord,diplomacyContext);
    const breeding=engine.breedingRules;
    if(!breeding?.ensureBreedingState||!breeding?.processTurn)return {apReserved:0,turnsProcessed:0};
    sim.meta=sim.meta||{};
    sim.player.apMax=Math.max(1,Number(cycle.maximumAP)||Number(lord.ap?.maxPerTurn)||100);
    const firstTurn=Math.max(Math.floor(Number(cycle.cycleStartTurn)||1),breeding.ensureBreedingState(sim).lastProcessedTurn+1);
    const lastTurn=Math.max(firstTurn-1,Math.floor(Number(cycle.cycleEndTurn)||firstTurn+8));
    let apReserved=0,turnsProcessed=0;
    const isZerger=String(lord.playstyle?.id||"")==="zerger";
    const chambers=(sim.dungeon?.rooms||[]).filter(room=>room.template==="breeding_chamber");
    if(isZerger&&chambers.length){
     let chamberCursor=0;
     for(const unit of sim.units||[]){
      if(unit.status!=="active"||unit.vassal||unit.vassalId||!unit.unitKey||unit.breedingChamberId)continue;
      const chamber=chambers[chamberCursor%chambers.length];chamberCursor++;
      try{breeding.assignToBreedingChamber(sim,unit.id,chamber.id);}catch(error){}
     }
    }
    for(let turn=firstTurn;turn<=lastTurn;turn++){
     sim.meta.turn=Math.max(0,turn-1);sim.meta.day=Math.max(1,Math.ceil(sim.meta.turn/3));
     sim.player.ap=sim.player.apMax;
     const gestations=breeding.ensureBreedingState(sim).gestations.filter(item=>item?.status==="gestating");
     apReserved+=breeding.calculateHybridApCommitment(sim.player.apMax,gestations).ap;
     // Use the same world-turn lifecycle as a player Demon Lord so rival rescue
     // expeditions, cell progress, food, healing, and gestation all advance together.
     engine.endTurn(sim);
     turnsProcessed++;
    }
    sim.meta.turn=Math.max(1,Math.floor(Number(cycle.cycleEndTurn)||lastTurn));
    sim.meta.day=Math.max(1,Math.ceil(sim.meta.turn/3));
    syncRivalDemonLordRecordFromState(lord,sim,true);
    return {apReserved,turnsProcessed,activeGestations:breeding.ensureBreedingState(sim).gestations.filter(item=>item.status==="gestating").length};
   },
   getAvailableActions:(lord,context)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
     runtimeStates.set(lord.id,sim);
    }
    ensureRivalStartingBonuses(lord,sim,engine);
    attachRivalDemonLordDiplomacyContext(sim,lord,diplomacyContext);
    sim.meta=sim.meta||{};
    const knowledgeTurn=Math.max(1,Number(sim.meta.turn)||1,Number(context.globalTurn)||1);
    sim.meta.turn=Math.max(1,Number(context.globalTurn)||Number(sim.meta.turn)||1);
    sim.meta.day=Math.max(1,Number(context.day)||Number(sim.meta.day)||1);
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    lord.knownDungeonIds=deriveRivalKnownDungeonIds(lord,sim,knowledgeTurn);
    sim.world.rivalDemonLordKnownDungeonIds=[...lord.knownDungeonIds];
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
    attachRivalDemonLordDiplomacyContext(sim,lord,diplomacyContext);
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(1,Number(context.globalTurn)||Number(sim.meta.turn)||1);
    sim.meta.day=Math.max(1,Number(context.day)||Number(sim.meta.day)||1);
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    sim.player.apMax=Math.max(1,Number(context.maximumAP)||100);
    sim.player.ap=Math.max(0,Number(context.remainingAP)||0);
    const result=engine.executeRivalDemonLordAction(sim,action);
    syncRivalDemonLordRecordFromState(lord,sim,true);
    return result;
   },
   onTerritoryGroupCommand:(lord,command,context)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
     runtimeStates.set(lord.id,sim);
    }
    const copyFields=["territoryGroupId","assignedGroupCommanderId","groupCommandPosture","isTerritoryOverseer","stationTerritoryId","assignedTerritoryId"];
    const copyMetadata=(target,source)=>{
     if(!target||!source)return;
     for(const key of copyFields)if(source[key]!==undefined)target[key]=JSON.parse(JSON.stringify(source[key]));
    };
    const units=new Map((lord.armies?.stacks||[]).map(unit=>[String(unit.id),unit]));
    for(const unit of sim.units||[])copyMetadata(unit,units.get(String(unit.id)));
    const vassals=new Map((lord.vassals||[]).map(vassal=>[String(vassal.id),vassal]));
    for(const vassal of sim.vassals||[])copyMetadata(vassal,vassals.get(String(vassal.id)));
    sim.player.territoryGroups=JSON.parse(JSON.stringify(lord.territoryGroups||[]));
    sim.player.territoryIds=[...(lord.territoryIds||[])];
    sim.player.territoryCount=Math.max(1,Number(lord.territoryCount)||sim.player.territoryIds.length||1);
    syncRivalDemonLordRecordFromState(lord,sim);
   },
   getAvailableGroupActions:(lord,group,context)=>{
    const sim=runtimeStates.get(lord.id);
    if(!sim)throw new Error("Rival Demon Lord simulation state was not initialized for delegated group "+group.id+".");
    const overseer=(lord.vassals||[]).find(item=>String(item.id)===String(group.overseerVassalId||group.vassalIds?.[0]||""));
    if(!overseer||["dead","defeated","captured","imprisoned","released","retired","inactive"].includes(String(overseer.status||"loyal").toLowerCase())||
       Number(overseer.hp??overseer.maxHp??1)<=0||overseer.expeditionId||overseer.intelMissionId)return [];
    const territoryIds=(group.territoryIds||[]).map(String).filter(Boolean);
    if(!territoryIds.length)return [];
    const day=Math.max(1,Number(context.day)||1);
    if(Number(group.dungeonCommandDay)!==day){
     const cursor=Math.max(0,Math.floor(Number(group.dungeonTerritoryCursor)||0));
     group.dungeonCommandTerritoryId=territoryIds[cursor%territoryIds.length];
     group.dungeonTerritoryCursor=(cursor+1)%territoryIds.length;
     group.dungeonCommandDay=day;
    }
    const tileId=territoryIds.includes(String(group.dungeonCommandTerritoryId))
     ?String(group.dungeonCommandTerritoryId):territoryIds[0];
    group.dungeonLayouts=group.dungeonLayouts&&typeof group.dungeonLayouts==="object"?group.dungeonLayouts:{};
    if(!group.dungeonLayouts[tileId])group.dungeonLayouts[tileId]=JSON.parse(JSON.stringify(sim.dungeon));
    else{
     const stored=group.dungeonLayouts[tileId],base=JSON.parse(JSON.stringify(sim.dungeon));
     group.dungeonLayouts[tileId]={
      ...base,...stored,
      floors:Array.isArray(stored.floors)?stored.floors:base.floors,
      rooms:Array.isArray(stored.rooms)?stored.rooms:base.rooms,
      conditions:Array.isArray(stored.conditions)?stored.conditions:base.conditions,
      lights:Array.isArray(stored.lights)?stored.lights:base.lights
     };
    }
    sim.player.territoryGroups=JSON.parse(JSON.stringify(lord.territoryGroups||[]));
    const savedDungeon=sim.dungeon,savedDpUsed=sim.player.dpUsed;
    try{
     sim.dungeon=JSON.parse(JSON.stringify(group.dungeonLayouts[tileId]));
     sim.player.dpUsed=(sim.dungeon.rooms||[]).reduce((sum,room)=>sum+Math.max(0,Number(room.dp)||0),0)+
      (sim.dungeon.conditions||[]).reduce((sum,item)=>sum+Math.max(0,Number(item.dp)||0),0);
     sim.player.apMax=Math.max(1,Number(context.maximumAP)||100);
     sim.player.ap=Math.max(0,Number(context.remainingAP)||0);
     const actions=engine.getRivalDemonLordAvailableActions(sim,{
      remainingAP:context.remainingAP,playstyleId:overseer.playstyle?.id||group.playstyleId,allowDungeonConstruction:true
     }).filter(action=>["place_room","add_floor","add_condition","configure_lighting"].includes(String(action.type||"")));
     return actions.map(action=>({...action,groupTerritoryId:tileId,id:String(action.id)+"@"+tileId}));
    }finally{
     sim.dungeon=savedDungeon;
     sim.player.dpUsed=savedDpUsed;
    }
   },
   executeGroupAction:(lord,group,overseer,action,context)=>{
    const sim=runtimeStates.get(lord.id);
    if(!sim)throw new Error("Rival Demon Lord simulation state was not initialized for delegated group "+group.id+".");
    const tileId=String(action.groupTerritoryId||group.dungeonCommandTerritoryId||group.territoryIds?.[0]||"");
    if(!tileId||!(group.dungeonLayouts||{})[tileId])throw new Error("The delegated dungeon layout is missing for territory "+tileId+".");
    const savedDungeon=sim.dungeon,savedDpUsed=sim.player.dpUsed;
    let result;
    try{
     sim.dungeon=JSON.parse(JSON.stringify(group.dungeonLayouts[tileId]));
     sim.player.dpUsed=(sim.dungeon.rooms||[]).reduce((sum,room)=>sum+Math.max(0,Number(room.dp)||0),0)+
      (sim.dungeon.conditions||[]).reduce((sum,item)=>sum+Math.max(0,Number(item.dp)||0),0);
     sim.meta=sim.meta||{};sim.meta.turn=Math.max(1,Number(context.globalTurn)||Number(sim.meta.turn)||1);
     sim.meta.day=Math.max(1,Number(context.day)||Number(sim.meta.day)||1);
     sim.player.apMax=Math.max(1,Number(context.maximumAP)||100);
     sim.player.ap=Math.max(0,Number(context.remainingAP)||0);
     const executable={...action,id:String(action.id).split("@")[0]};
     result=engine.executeRivalDemonLordAction(sim,executable,{allowDungeonConstruction:true});
     group.dungeonLayouts[tileId]=JSON.parse(JSON.stringify(sim.dungeon));
     group.lastDungeonManagementDay=Math.max(1,Number(context.day)||1);
     group.lastDungeonManagerVassalId=String(overseer.id);
    }finally{
     // Restore the parent dungeon before serializing the shared Demon Lord state.
     // The edited satellite layout lives only in group.dungeonLayouts[tileId].
     sim.dungeon=savedDungeon;
     sim.player.dpUsed=savedDpUsed;
    }
    sim.player.territoryGroups=JSON.parse(JSON.stringify(lord.territoryGroups||[]));
    syncRivalDemonLordRecordFromState(lord,sim);
    return {...result,event:"Overseer "+String(overseer.name||overseer.id)+" organized dungeon "+tileId+": "+String(result.actionId||action.id)};
   },
   onLordTurnEnd:(lord,turn)=>{
    let sim=runtimeStates.get(lord.id);
    if(!sim){
     sim=lord.simulationState?engine.load(lord.simulationState):engine.createRivalDemonLordState(lord,{
      country:"Chaos",countryId:"chaos",lat:0,lng:0
     });
     engine.prepareRivalDemonLordSimulationState(sim,lord.assignedRace||lord.identity?.assignedRace||lord.identity?.race||lord.race);
     hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
     runtimeStates.set(lord.id,sim);
    }
    ensureRivalStartingBonuses(lord,sim,engine);
    attachRivalDemonLordDiplomacyContext(sim,lord,diplomacyContext);
    const cycleEndTurn=Math.max(1,Math.floor(Number(turn.globalTurn)||1)+8);
    sim.meta=sim.meta||{};
    sim.meta.turn=Math.max(Number(sim.meta.turn)||1,cycleEndTurn);
    sim.meta.day=Math.max(Number(sim.meta.day)||1,Math.ceil(sim.meta.turn/3));
    sim.world=sim.world||{};
    if(Array.isArray(intelligenceTargets))sim.world.rivalDemonLordIntelTargets=intelligenceTargets;
    const constructionSkipConsumed=(lord.scheduler?.lastSimulationHistory||[]).some(item=>item?.id==="dungeon_construction_skip");
    const diplomacy=sim.world?.diplomacy||{};
    const finalDay=Math.max(1,Math.floor(Number(sim.meta.day)||1));
    let intelResults={skipped:constructionSkipConsumed,operations:[]};
    if(!constructionSkipConsumed){
     const firstDiplomacyDay=Math.max(1,Math.floor(Number(diplomacy.lastProcessedDay)||0)+1);
     for(let day=firstDiplomacyDay;day<=finalDay;day++){sim.meta.day=day;engine.processDiplomacyTurn(sim);}
     sim.meta.day=finalDay;
     intelResults=engine.tickIntelOperations(sim);
     lord.knownDungeonIds=deriveRivalKnownDungeonIds(lord,sim,sim.meta.turn);
     sim.world.rivalDemonLordKnownDungeonIds=[...lord.knownDungeonIds];
     mergeRivalDemonLordSimulationWorldIntoContext(diplomacyContext,sim.world,lord.id);
    }
    let demonLordLevelsGained=0;
    if(typeof engine.checkLevelRequirements==="function"&&typeof engine.levelUp==="function"){
     if(!sim.player.kills||typeof sim.player.kills!=="object")sim.player.kills={players:0,monsters:0};
     while(demonLordLevelsGained<99&&engine.checkLevelRequirements(sim)?.canLevel===true){
      engine.levelUp(sim);
      demonLordLevelsGained++;
     }
    }
    sim.player.dungeonProgression=cloneRivalData(lord.dungeon||sim.player.dungeonProgression||{});
    const progression=sim.player.dungeonProgression&&typeof sim.player.dungeonProgression==="object"?sim.player.dungeonProgression:{};
    if(constructionSkipConsumed){
     if(sim.player.playerRaidDungeon?.generated&&typeof engine.applyRivalDemonLordDungeonConstruction==="function"){
      engine.applyRivalDemonLordDungeonConstruction(sim,progression);
     }else if(Math.max(0,Math.floor(Number(progression.pendingFloorCount)||0))>0){
      progression.pendingFloorCount=Math.max(0,Math.floor(Number(progression.pendingFloorCount)||0))-1;
      progression.levelsGainedSinceGeneration=Math.max(0,Math.floor(Number(progression.levelsGainedSinceGeneration)||0)-1);
      progression.floorCount=Math.max(1,Math.floor(Number(progression.floorCount)||1))+1;
      progression.generatedThroughLevel=Math.max(1,Math.floor(Number(progression.generatedThroughLevel)||1))+1;
     }
    }
    if(demonLordLevelsGained>0){
     progression.constructionSkipsPending=Math.max(0,Math.floor(Number(progression.constructionSkipsPending)||0))+demonLordLevelsGained;
     progression.pendingFloorCount=Math.max(0,Math.floor(Number(progression.pendingFloorCount)||0))+demonLordLevelsGained;
     progression.levelsGainedSinceGeneration=Math.max(0,Math.floor(Number(progression.levelsGainedSinceGeneration)||0))+demonLordLevelsGained;
     progression.estimatedFloorCount=Math.max(1,Math.floor(Number(sim.player.level)||1));
    }
    sim.player.dungeonProgression=progression;
    const evolutions=typeof engine.advanceRivalDemonLordUnitEvolutions==="function"
     ?engine.advanceRivalDemonLordUnitEvolutions(sim):{unitsEvolved:0,groupsEvolved:0,evolved:[]};
    const refreshed=engine.refreshRivalDemonLordUnitVeterancy(sim,turn.globalTurn);
    syncRivalDemonLordRecordFromState(lord,sim);
    lord.dungeon=cloneRivalData(sim.player.dungeonProgression||lord.dungeon||{});
    if(sim.player.playerRaidDungeon?.generated)lord.playerRaidDungeon=cloneRivalData(sim.player.playerRaidDungeon);
    delete sim.world.rivalDemonLordIntelTargets;
    delete sim.world.rivalDemonLordKnownDungeonIds;
    lord.simulationState=saveRivalSimulationWithoutSharedDiplomacyContext(engine,sim);
    return {refreshed,intelResults,demonLordLevelsGained,evolutions};
   }
  };
 const result=await simulation.processDueCohorts(index,targetGlobalTurn,warAwareIO,strategy);
 return {...result,diplomacyDelta:buildRivalDiplomacyDelta(diplomacyContext,diplomacyBaseline,String(index.databaseId||"rivals")+"|"+String(targetGlobalTurn))};
}

function applyRivalDemonLordDivineDungeonMutation(lord,engine,effect,eventId){
 if(!lord?.id||!engine?.applyDivineDungeonMutation)throw new Error("The rival Demon Lord dungeon mutation bridge is unavailable.");
 const existingRaid=lord.playerRaidDungeon;
 const homeTile=String(lord.homeTerritoryId||lord.territoryIds?.[0]||"");
 if(String(effect?.territoryGroupId||"main")!=="main"||String(effect?.tileId||"")!==homeTile)
  return {ok:false,reason:"Divine mutation is limited to the Demon Lord's primary home lair."};
 if(existingRaid?.generated!==true||!existingRaid.layout)
  return {ok:false,reason:"The registered rival lair has no generated persistent dungeon layout."};
 let sim;
 const saved=rivalSimulationStateFromRecord(lord);
 try{sim=saved?engine.load(saved):engine.createRivalDemonLordState(lord,{
  country:"Chaos",countryId:String(lord.countryId||"chaos"),terrain:existingRaid.terrain||lord.dungeon?.terrain||"plains",
  territory:{id:String(lord.homeTerritoryId||lord.territoryIds?.[0]||""),country:"Chaos",countryId:String(lord.countryId||"chaos")}
 });}
 catch(error){return {ok:false,reason:"The rival Demon Lord simulation could not be hydrated: "+String(error?.message||error)};}
 hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
 sim.dungeon=cloneRivalData(existingRaid.layout);
 sim.player.playerRaidDungeon=cloneRivalData(existingRaid);
 sim.player.dungeonProgression=cloneRivalData(lord.dungeon||sim.player.dungeonProgression||{});
 sim.player.dpUsed=(sim.dungeon.rooms||[]).reduce((sum,room)=>sum+Math.max(0,Number(room.dp)||0),0)+
  (sim.dungeon.conditions||[]).reduce((sum,item)=>sum+Math.max(0,Number(item.dp)||0),0);
 const applied=engine.applyDivineDungeonMutation(sim,{...cloneRivalData(effect),eventId:String(eventId)});
 if(!applied?.ok)return {ok:false,reason:String(applied?.reason||"The engine rejected the divine dungeon mutation.")};
 const raid=cloneRivalData(sim.player.playerRaidDungeon||existingRaid);
 raid.layout=cloneRivalData(sim.dungeon);
 raid.floorCount=Math.max(1,(sim.dungeon.floors||[]).length);
 raid.roomCount=(sim.dungeon.rooms||[]).length;
 raid.dpUsed=Math.max(0,Number(sim.player.dpUsed)||0);
 raid.trapCount=(sim.dungeon.rooms||[]).filter(room=>room?.kind==="trap"||String(room?.template||"").startsWith("trap_")).length;
 sim.player.playerRaidDungeon=raid;
 sim.player.dungeonProgression={...(sim.player.dungeonProgression||{}),generated:true,layoutGenerated:true,
  floorCount:raid.floorCount,roomCount:raid.roomCount,estimatedFloorCount:Math.max(1,Number(sim.player.level)||1)};
 syncRivalDemonLordRecordFromState(lord,sim);
 lord.playerRaidDungeon=cloneRivalData(raid);
 lord.dungeon={...(lord.dungeon||{}),...(sim.player.dungeonProgression||{}),generated:true,layoutGenerated:true,
  floorCount:raid.floorCount,roomCount:raid.roomCount,estimatedFloorCount:Math.max(1,Number(sim.player.level)||1)};
 lord.simulationState=saveRivalSimulationWithoutSharedDiplomacyContext(engine,sim);
 return {ok:true,receipt:applied.receipt||{eventId:String(eventId),applied:0}};
}
function cleanupRivalDemonLordDivineDungeonMutation(lord,engine,effect,eventId){
 if(!lord?.id||!engine?.cleanupDivineDungeonMutation)throw new Error("The rival Demon Lord dungeon cleanup bridge is unavailable.");
 const raid=lord.playerRaidDungeon,homeTile=String(lord.homeTerritoryId||lord.territoryIds?.[0]||"");
 if(String(effect?.territoryGroupId||"main")!=="main"||String(effect?.tileId||"")!==homeTile)
  return {ok:false,reason:"Divine cleanup is limited to the Demon Lord's primary home lair."};
 if(raid?.generated!==true||!raid.layout)return {ok:false,reason:"The rival Demon Lord has no generated persistent dungeon layout."};
 const saved=rivalSimulationStateFromRecord(lord);
 let sim=saved?engine.load(saved):engine.createRivalDemonLordState(lord,{
  country:"Chaos",countryId:String(lord.countryId||"chaos"),terrain:raid.terrain||lord.dungeon?.terrain||"plains",
  territory:{id:String(lord.homeTerritoryId||lord.territoryIds?.[0]||""),country:"Chaos",countryId:String(lord.countryId||"chaos")}
 });
 hydrateRivalWorldOwnedStateIntoSimulation(lord,sim,engine);
 sim.dungeon=cloneRivalData(raid.layout);
 sim.player.playerRaidDungeon=cloneRivalData(raid);
 const result=engine.cleanupDivineDungeonMutation(sim,eventId);
 if(!result?.ok)return {ok:false,reason:String(result?.reason||"The engine rejected divine dungeon cleanup.")};
 const nextRaid=cloneRivalData(raid);
 nextRaid.layout=cloneRivalData(sim.dungeon);
 nextRaid.floorCount=Math.max(1,(sim.dungeon.floors||[]).length);
 nextRaid.roomCount=(sim.dungeon.rooms||[]).length;
 nextRaid.dpUsed=Math.max(0,Number(sim.player.dpUsed)||0);
 nextRaid.trapCount=(sim.dungeon.rooms||[]).filter(room=>room?.kind==="trap"||String(room?.template||"").startsWith("trap_")).length;
 sim.player.playerRaidDungeon=nextRaid;
 sim.player.dungeonProgression={...(sim.player.dungeonProgression||{}),floorCount:nextRaid.floorCount,roomCount:nextRaid.roomCount};
 syncRivalDemonLordRecordFromState(lord,sim);
 lord.playerRaidDungeon=cloneRivalData(nextRaid);
 lord.dungeon={...(lord.dungeon||{}),...(sim.player.dungeonProgression||{}),floorCount:nextRaid.floorCount,roomCount:nextRaid.roomCount};
 lord.simulationState=saveRivalSimulationWithoutSharedDiplomacyContext(engine,sim);
 return {ok:true,cleaned:result.cleaned||0};
}


if(typeof module!=="undefined"&&module.exports)module.exports={runRivalTurns,applyRivalDemonLordDivineDungeonMutation,cleanupRivalDemonLordDivineDungeonMutation,buildRivalDemonLordWorldRaidActor,buildRivalDemonLordRaidMembers,filterRivalDemonLordMarchPartyMembers,filterRivalDemonLordHomeDefenseMembers,getActiveRivalDemonLordTravellingMemberIdsByLord,buildRivalDemonLordRaidProfileSchedulerAdapters,applyRivalDemonLordRaidRosterToSimulation,mergeRivalDemonLordWorldRaidActor,getMissingRivalDemonLordIds,attachRivalDemonLordDiplomacyContext,saveRivalSimulationWithoutSharedDiplomacyContext,mergeRivalDemonLordSimulationWorldIntoContext,buildRivalDiplomacyDelta,freshRivalReportedDungeonIds,deriveRivalKnownDungeonIds,ensureRivalStartingBonuses};
