const test=require("node:test");
const assert=require("node:assert/strict");
global.window={};
require("../items.js");
require("../data/monster_catalogue.js");
require("../breeding-system.js");
require("../engine.js");
const E=window.GameEngine;
const B=window.GameBreedingSystem;

function createState(){
 const state=E.createInitialState({id:"breeding-rescue-test",country:"Test Country",countryId:"test-country",lat:0,lng:0});
 state.player.level=3;state.player.race="human";state.player.raceChosen=true;
 state.player.gender="Male";state.player.sex="Male";state.player.ap=100;state.player.apMax=100;
 E.initializeAdventurerWorld(state,[{id:"test-country",name:"Test Country",origin:"Roman / Latin",startingAdventurerPopulation:100000}]);
 return state;
}
function addCapturedHuman(state){
 const prisoner={id:"captured-human",capturedFromId:"human-target",name:"Captured Human",
  status:"prisoner",cellId:"test-cell",countryId:"test-country",countryName:"Test Country",
  character:{id:"human-target",name:"Captured Human",race:"human",gender:"Female",size:1,speed:10,rank:"E",level:10}};
 state.prisoners.push(prisoner);return prisoner;
}

test("human-country discovery creates one urgent rescue quest and applies consequences only once",()=>{
 const state=createState(),country=state.world.order.namedAdventurers.countries["test-country"],prisoner=addCapturedHuman(state);
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 const before=state.world.order.threat.value;
 const incident=B.discoverForcedBreeding(state,country.id,prisoner.id,E);
 assert.ok(incident);
 assert.equal(incident.status,"discovered");
 assert.equal(country.urgentRescueQuest?.incidentId,incident.id);
 assert.equal(country.urgentRescueQuest?.status,"pending");
 assert.equal(country.urgentRescueQuest?.objective,"rescue_captive");
 assert.equal(country.urgentRescueQuest?.targetId,prisoner.id);
 assert.equal(country.urgentRescueQuest?.requiredRank,"B");
 assert.equal(country.urgentRescueQuest?.minimumLevel,30);
 assert.ok(state.world.order.threat.value>before,"discovery raises the existing ORDER threat score");
 assert.equal(B.discoverForcedBreeding(state,country.id,prisoner.id,E),null,"repeat intelligence must not duplicate penalties or quests");
 assert.equal(country.urgentRescueQuest.incidentId,gestation.incidentId);
});

test("the existing country Adventurer intelligence operation discovers a forcibly bred human captive",()=>{
 const state=createState(),country=state.world.order.namedAdventurers.countries["test-country"],prisoner=addCapturedHuman(state);
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 country.intelTreasury=100000;country.intelSilver=100000;country.intelCopper=100000;
 const party=E.getAdventurerParties(state,country.id)[0];
 assert.ok(party);
 for(const memberId of party.memberIds||[]){
  const member=state.world.order.namedAdventurers.adventurers[memberId];
  if(member){member.status="active";member.availableForAdventure=true;}
 }
 const operation=E.startAdventurerIntelOperation(state,{countryId:country.id,partyId:party.id,
  targetType:"prisoner",targetId:prisoner.id,targetName:prisoner.name,durationDays:1});
 state.meta.turn=operation.dueTurn;
 E.tickIntelOperations(state);
 const incident=B.ensureBreedingState(state).incidents.find(value=>value.id===gestation.incidentId);
 assert.equal(incident.status,"discovered");
 assert.equal(country.urgentRescueQuest?.targetId,prisoner.id);
 assert.equal(country.urgentRescueQuest?.status,"pending");
});

test("urgent rescue auto-assignment selects a high-ranking available party and feeds the existing rescue raid",()=>{
 const state=createState(),country=state.world.order.namedAdventurers.countries["test-country"],registry=state.world.order.namedAdventurers,prisoner=addCapturedHuman(state);
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 const incident=B.discoverForcedBreeding(state,country.id,prisoner.id,E);
 const parties=E.getAdventurerParties(state,country.id);
 assert.ok(parties.length>0);
 const party=parties[0];
 for(const memberId of party.memberIds||[]){
  const member=registry.adventurers[memberId];
  if(!member)continue;
  member.status="active";member.availableForAdventure=true;member.rank="B";member.overallRank="B";member.level=30;
 }
 state.meta.day=country.urgentRescueQuest.autoAssignAfterDay;
 const assigned=B.processUrgentRescueAssignments(state,E);
 assert.equal(assigned.length,1);
 assert.equal(country.urgentRescueQuest.status,"assigned");
 assert.equal(country.urgentRescueQuest.assignedPartyId,party.id);
 assert.equal(registry.parties[party.id].urgentRescueQuestId,incident.id);
 E.placeRoom(state,"floor-1","prison_cell",2,0);
 country.intelTreasury=100000;
 country.intelSilver=100000;
 country.intelCopper=100000;
 state.meta.day=31;
 state.meta.turn=Math.max(1,state.meta.turn+1);
 const dispatch=B.processUrgentRescueAssignments(state,E);
 assert.equal(dispatch.length,1);
 assert.equal(dispatch[0].dispatched,true);
 const combat=state.combat;
 assert.ok(combat?.active);
 assert.equal(combat.partyState.objective,"rescue_captive");
 assert.equal(combat.partyState.quest.incidentId,incident.id);
 assert.equal(combat.partyState.rescueTargetId,prisoner.id);
 assert.equal(country.urgentRescueQuest.status,"dispatched");
 assert.equal(B.ensureBreedingState(state).gestations[0].status,"gestating","the raid does not prematurely cancel gestation before rescue succeeds");
});


test("a Demon Lord owner records forced-breeding intel in its existing prisoner dossier",()=>{
 const state=createState(),prisoner=addCapturedHuman(state);
 state.player.id="original-lord";
 prisoner.originalOwnerType="demonLord";prisoner.originalOwnerId="original-lord";prisoner.originalOwnerName="Original Lord";
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 const incident=B.ensureBreedingState(state).incidents[0];
 incident.originalOwnerType="demonLord";incident.originalOwnerId="original-lord";
 incident.responsibleDemonLordId="captor-lord";
 gestation.ownerDemonLordId="captor-lord";
 const discovered=B.discoverForcedBreedingForDemonLord(state,"original-lord",prisoner.id,E);
 assert.ok(discovered);
 const dossier=state.world.intelligence.demonLord.dossiers.prisoners[prisoner.id];
 assert.ok(dossier?.facts.some(fact=>fact.key==="forced_breeding_incident"));
 assert.equal(B.discoverForcedBreedingForDemonLord(state,"original-lord",prisoner.id,E),null);
 const relation=E.getRelationship(state,"original-lord","captor-lord");
 assert.ok(relation.trust<50);
 assert.ok(E.getDiplomacyRelation(state,"original-lord","captor-lord")!==undefined||state.world.diplomacy.fearRelations);
});


test("successful existing prisoner-cell rescue cancels gestation and pays the country's urgent quest reward",()=>{
 const state=createState(),country=state.world.order.namedAdventurers.countries["test-country"];
 const cell=E.placeRoom(state,"floor-1","prison_cell",2,0);
 const prisoner=addCapturedHuman(state);prisoner.cellId=cell.id;
 const gestation=B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 const incident=B.discoverForcedBreeding(state,country.id,prisoner.id,E);
 const quest=country.urgentRescueQuest;
 assert.ok(quest);assert.equal(quest.incidentId,incident.id);
 quest.status="dispatched";quest.assignedPartyId="rescue-party";
 country.intelTreasury=100000;country.intelSilver=0;country.intelCopper=0;
 state.player.position={x:9,y:9};
 state.units=[];
 state.combat={
  active:true,turn:1,floorId:"floor-1",log:[],
  enemies:[{id:"rescue-agent",name:"Rescue Agent",status:"active",hp:20,position:{x:cell.x+1,y:cell.y}}],
  partyState:{objective:"rescue_captive",rescueCellId:cell.id,rescueProgressTurns:0,
   primaryPartyId:"rescue-party",raidPartyIds:["rescue-party"],guildId:null,quest}
 };
 let result=null;
 for(let turn=1;turn<=3;turn++){
  state.meta.turn=turn;state.combat.turn=turn;
  result=E.processPrisonCellRescue(state);
 }
 assert.equal(result.progress,3);
 assert.equal(result.rescued,1);
 assert.equal(result.rewardPaid,25000);
 assert.equal(state.prisoners.length,0);
 assert.equal(B.ensureBreedingState(state).gestations.find(g=>g.id===gestation.id).status,"cancelled");
 assert.equal(quest.status,"completed");
 assert.equal(quest.rewardPaid,25000);
 assert.equal(B.ensureBreedingState(state).incidents.find(x=>x.id===incident.id).status,"rescued");
});

test("nonhuman captive discovery does not create the human-country urgent rescue mission",()=>{
 const state=createState(),country=state.world.order.namedAdventurers.countries["test-country"];
 const prisoner={id:"captured-slime",capturedFromId:"slime-target",name:"Captured Slime",status:"prisoner",
  countryId:country.id,countryName:country.name,cellId:"test-cell",
  character:{id:"slime-target",name:"Captured Slime",race:"slime",gender:"Female",size:.2,speed:10,rank:"E"}};
 state.prisoners.push(prisoner);
 B.startHybridGestation(state,{type:"prisoner",id:prisoner.id},{type:"player",id:"player"},E);
 const incident=B.discoverForcedBreeding(state,country.id,prisoner.id,E);
 assert.ok(incident);
 assert.equal(country.urgentRescueQuest,undefined);
});
