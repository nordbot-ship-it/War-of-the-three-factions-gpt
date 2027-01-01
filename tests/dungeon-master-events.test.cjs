const test=require("node:test");
const assert=require("node:assert/strict");

global.window={
  GameItemCatalog:{
    get:()=>null,list:()=>[],register:()=>null,createInstance:()=>null,recipes:{}
  },
  GameSkillCatalogue:{
    classes:Object.fromEntries(["F","E","D","C","B","A"].map(rank=>[rank,{
      classId:"dm-event-test-"+rank,className:"DM Event Test "+rank,rank,category:"Physical Fighter"
    }]))
  }
};
window.DungeonMasterPublicText=require("../dungeon-master-public-text.js");
require("../items.js");
require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");
const E=window.GameEngine;
const DM=require("../dungeon-master-system.js");
const Expeditions=require("../world-expeditions.js");

const ITEM_CATALOG={
  get:id=>id==="f-bronze-dagger"?{id,name:"Bronze Dagger"}:null,
  create:id=>id==="f-bronze-dagger"?{id,name:"Bronze Dagger",kind:"weapon",rank:"F"}:null
};

function makeFixture(){
  const engineState=E.createInitialState({id:"dm-event-test",country:"Order",countryId:"order-country",lat:0,lng:0});
  const countries=[
    {id:"order-country",name:"Order Kingdom",population:100000,factionAlignment:"order"},
    {id:"neutral-source-country",name:"Source March",population:100,factionAlignment:"neutral"},
    {id:"neutral-destination-country",name:"Destination March",population:0,factionAlignment:"neutral"}
  ];
  E.initializeAdventurerWorld(engineState,countries.map(country=>({
    id:country.id,name:country.name,startingAdventurerPopulation:country.population,
    factionAlignment:country.factionAlignment
  })));
  const registry=engineState.world.order.namedAdventurers;
  registry.countries["order-country"].currentPopulation=100000;
  registry.countries["neutral-source-country"].currentPopulation=100;
  registry.countries["neutral-destination-country"].currentPopulation=0;
  registry.countries["order-country"].reservePopulation=17;
  registry.countries["order-country"].activePopulation=9;
  registry.totalPopulation=100100;
  registry.parties["party-1"]={
    id:"party-1",name:"Neutral Scouts",countryId:"neutral-source-country",
    status:"active",memberIds:[]
  };
  engineState.inventory=engineState.inventory||{items:[],gold:0,silver:0,copper:0};
  engineState.inventory.items=[];engineState.inventory.gold=5;engineState.inventory.silver=10;engineState.inventory.copper=20;

  const outerCountries=[
    {id:"order-country",name:"Order Kingdom",factionAlignment:"order",population:{order:100000,neutral:0,chaos:0,total:100000,adventurers:100000}},
    {id:"neutral-source-country",name:"Source March",factionAlignment:"neutral",population:{order:0,neutral:100,chaos:0,total:100,adventurers:100}},
    {id:"neutral-destination-country",name:"Destination March",factionAlignment:"neutral",population:{order:0,neutral:0,chaos:0,total:0,adventurers:0}},
    {id:"demon-country",name:"Demon Wastes",factionAlignment:"chaos",population:{order:0,neutral:0,chaos:1,total:1,adventurers:0}}
  ];
  const world={
    seed:19,startTerritoryId:"demon-tile",
    owners:{
      "order-city":"order",
      "neutral-source":"neutral",
      "neutral-town":"neutral",
      "demon-tile":"you"
    },
    tileSets:{
      "order-city":"city",
      "neutral-source":"town",
      "neutral-town":"village",
      "demon-tile":"village"
    },
    countries:{
      countries:outerCountries,
      territoryCountry:{
        "order-city":"order-country",
        "neutral-source":"neutral-source-country",
        "neutral-town":"neutral-destination-country",
        "demon-tile":"demon-country"
      }
    },
    population:{
      total:100101,
      byFaction:{order:100000,neutral:100,demonLord:1},
      byType:{city:100000,town:100,village:1},
      populationByTile:{
        "order-city":100000,
        "neutral-source":100,
        "neutral-town":0,
        "demon-tile":1
      }
    },
    expeditions:{parties:{},events:[]},
    wars:{records:{}}
  };
  const order=registry.countries["order-country"];
  const reserveBefore=order.reservePopulation,activeBefore=order.activePopulation;
  DM.ensure(world,{day:30});
  return {world,engineState,registry,reserveBefore,activeBefore};
}

let requestSequence=0;
function review(fixture,actions,day=30,options={}){
  const requestId="dm-event-test-request-"+(++requestSequence);
  const state=DM.ensure(fixture.world,{day});
  const pending={
    requestId,day,status:"pending",
    allowedTargets:{characters:["player"],parties:[]},
    interestCandidates:{characters:[],parties:[]}
  };
  state.review.requests[requestId]=pending;
  state.review.pendingRequest=pending;
  return DM.applyReview(fixture.world,fixture.engineState,requestId,{
    summary:"A bounded Phase 4 test review.",actions
  },{day,itemCatalog:options.itemCatalog||ITEM_CATALOG,
    addHiddenEventSignal:signal=>E.addHiddenWorldEventSignal(fixture.engineState,signal)});
}
function createEvent(eventId,category,effects,extra={}){
  return {
    type:"event_create",eventId,idempotencyKey:"key-"+eventId,category,
    title:"Test event "+eventId,summary:"A scoped event for validation.",
    hiddenTruth:"The world director arranged this event.",
    startDay:30,endDay:60,
    targetCountryIds:[],targetTileIds:[],
    discoveryRules:{visibility:"hidden",visibleToCountryIds:[],revealOnArrival:true},
    effects,...extra
  };
}
function resolveEvent(eventId){
  return {type:"event_resolve",eventId,reason:"The required conditions have been met."};
}

test("ORDER city disaster calculates bounded permanent deaths and updates resident totals, not Adventurer reserves",()=>{
  const f=makeFixture(),order=f.engineState.world.order.namedAdventurers.countries["order-country"];
  const initialTotal=f.world.population.total;
  const applied=review(f,[
    createEvent("disaster-one","natural_disaster",{type:"population_disaster",tileId:"order-city",severity:"moderate"}),
    resolveEvent("disaster-one")
  ]);
  assert.equal(applied.accepted,2);
  assert.equal(applied.rejected,0);
  const event=f.world.dungeonMaster.events.find(item=>item.id==="disaster-one");
  const deaths=event.resolution.populationLost;
  assert.ok(deaths>=1000&&deaths<=3000);
  assert.equal(f.world.population.populationByTile["order-city"],100000-deaths);
  assert.equal(f.world.population.total,initialTotal-deaths);
  assert.equal(f.world.population.byFaction.order,100000-deaths);
  assert.equal(order.currentPopulation,100000-deaths);
  assert.equal(f.registry.totalPopulation,100100-deaths);
  assert.equal(order.reservePopulation,f.reserveBefore);
  assert.equal(order.activePopulation,f.activeBefore);
  assert.equal(f.world.population.populationByTile["demon-tile"],1);
});

test("disasters reject neutral or non-city tiles and do not create an event record",()=>{
  const f=makeFixture();
  const result=review(f,[
    createEvent("bad-disaster","natural_disaster",{type:"population_disaster",tileId:"neutral-source",severity:"severe"})
  ]);
  assert.equal(result.accepted,0);
  assert.equal(result.rejected,1);
  assert.equal(f.world.dungeonMaster.events.some(item=>item.id==="bad-disaster"),false);
  assert.equal(f.world.population.total,100101);
});

test("population migration is an exact two-tile transfer, conserves global residents and cannot grow ORDER",()=>{
  const f=makeFixture();
  const beforeTotal=f.world.population.total,beforeRegistry=f.registry.totalPopulation;
  const result=review(f,[
    createEvent("migration-one","population_migration",{
      type:"population_migration",sourceCountryId:"order-country",destinationCountryId:"neutral-destination-country",
      sourceTileId:"order-city",destinationTileId:"neutral-town",amount:25
    }),
    resolveEvent("migration-one")
  ]);
  assert.equal(result.accepted,2);
  assert.equal(result.rejected,0);
  assert.equal(f.world.population.total,beforeTotal);
  assert.equal(f.world.population.populationByTile["order-city"],99975);
  assert.equal(f.world.population.populationByTile["neutral-town"],25);
  assert.equal(f.world.population.byFaction.order,99975);
  assert.equal(f.world.population.byFaction.neutral,125);
  assert.equal(f.world.dungeonMaster.population.orderStartingCap,100000);
  assert.ok(f.world.population.byFaction.order<=f.world.dungeonMaster.population.orderStartingCap);
  assert.equal(f.registry.totalPopulation,beforeRegistry);
  assert.equal(f.registry.countries["order-country"].currentPopulation,99975);
  assert.equal(f.registry.countries["neutral-destination-country"].currentPopulation,25);
  assert.equal(f.registry.countries["order-country"].reservePopulation,17);
});

test("migration cannot send residents into an ORDER-aligned destination even when its tile is neutral-owned",()=>{
  const f=makeFixture();
  const destination=f.world.countries.countries.find(item=>item.id==="neutral-destination-country");
  destination.factionAlignment="order";
  const result=review(f,[
    createEvent("migration-order","population_migration",{
      type:"population_migration",sourceCountryId:"neutral-source-country",destinationCountryId:"neutral-destination-country",
      sourceTileId:"neutral-source",destinationTileId:"neutral-town",amount:10
    })
  ]);
  assert.equal(result.accepted,0);
  assert.equal(result.rejected,1);
  assert.equal(f.world.population.total,100101);
  assert.equal(f.world.population.populationByTile["neutral-source"],100);
  assert.equal(f.world.population.populationByTile["neutral-town"],0);
});

test("income modifiers are temporary, additive and exposed only for the matching country and day",()=>{
  const f=makeFixture();
  const result=review(f,[
    createEvent("income-one","economic_disruption",{
      type:"income_modifier",modifiers:[{countryId:"order-country",modifierPercent:-25},{countryId:"neutral-source-country",modifierPercent:15}]
    })
  ]);
  assert.equal(result.accepted,1);
  assert.deepEqual(DM.getIncomeModifiers(f.world,30),[
    {eventId:"income-one",countryId:"order-country",modifierPercent:-25},
    {eventId:"income-one",countryId:"neutral-source-country",modifierPercent:15}
  ]);
  assert.deepEqual(DM.getIncomeModifiers(f.world,61),[]);
});

test("treasure is claimed only after the named party arrives at the exact tile and uses the real item catalogue",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("treasure-one","treasure_discovery",{
      type:"treasure_discovery",tileId:"neutral-town",partyId:"party-1",
      reward:{recipientType:"player",recipientId:"player",gold:200,silver:3,copper:4,itemId:"f-bronze-dagger",itemCount:1}
    })
  ]);
  assert.equal(created.accepted,1);
  const eventId="treasure-one";
  let rejected=review(f,[resolveEvent(eventId)]);
  assert.equal(rejected.accepted,0);
  assert.equal(rejected.rejected,1);
  assert.equal(f.engineState.inventory.gold,5);
  assert.equal(f.engineState.inventory.items.length,0);
  f.world.expeditions.parties.expeditionOne={
    id:"expeditionOne",kind:"npc",partyId:"party-1",countryId:"neutral-source-country",
    status:"arrived",currentTileId:"neutral-town",missionStatus:"ready"
  };
  const resolved=review(f,[resolveEvent(eventId)]);
  assert.equal(resolved.accepted,1);
  assert.equal(f.engineState.inventory.gold,205);
  assert.equal(f.engineState.inventory.silver,13);
  assert.equal(f.engineState.inventory.copper,24);
  assert.equal(f.engineState.inventory.items.length,1);
  assert.equal(f.engineState.inventory.items[0].catalogId,"f-bronze-dagger");
  assert.deepEqual(f.world.dungeonMaster.treasureClaims,[eventId]);
  const duplicate=review(f,[resolveEvent(eventId)]);
  assert.equal(duplicate.accepted,0);
  assert.equal(f.engineState.inventory.gold,205);
  assert.equal(f.engineState.inventory.items.length,1);
});

test("event updates reject protected lore in every public text field without partial mutation",()=>{
  for(const field of ["title","summary","publicDescription","rumorDescription"]){
    const f=makeFixture();
    const created=review(f,[createEvent("event-public-"+field,"prosperity",{
      type:"income_modifier",modifiers:[{countryId:"neutral-source-country",modifierPercent:10}]
    })]);
    assert.equal(created.accepted,1);
    const event=f.world.dungeonMaster.events[0];
    const before=JSON.parse(JSON.stringify(event));
    const rejected=review(f,[{
      type:"event_update",eventId:event.id,reason:"Attempted protected public disclosure.",
      updates:{[field]:"The entire world is a simulation."}
    }]);
    assert.equal(rejected.accepted,0,field);
    assert.equal(rejected.rejected,1,field);
    assert.match(rejected.results[0].reason,/protected_human_lore_cannot_appear_in_public_event_text/);
    assert.deepEqual(event,before,field+" update must be atomic");
  }
});

test("event updates permit safe public text while keeping hidden truth private and bounded",()=>{
  const f=makeFixture();
  const created=review(f,[createEvent("event-safe-text-update","prosperity",{
    type:"income_modifier",modifiers:[{countryId:"neutral-source-country",modifierPercent:10}]
  })]);
  assert.equal(created.accepted,1);
  const event=f.world.dungeonMaster.events[0];
  const originalHiddenTruth=event.hiddenTruth;
  const updated=review(f,[{
    type:"event_update",eventId:event.id,reason:"Clarify the public signs.",
    updates:{
      title:"A quiet omen",
      summary:"Travelers report unusual lights over the hills.",
      publicDescription:"The northern roads glow faintly after dusk.",
      rumorDescription:"Merchants whisper of strange lights.",
      hiddenTruth:"A private divine trial remains underway."
    }
  }]);
  assert.equal(updated.accepted,1);
  assert.equal(event.title,"A quiet omen");
  assert.equal(event.summary,"Travelers report unusual lights over the hills.");
  assert.equal(event.publicDescription,"The northern roads glow faintly after dusk.");
  assert.equal(event.rumorDescription,"Merchants whisper of strange lights.");
  assert.equal(event.hiddenTruth,"A private divine trial remains underway.");
  assert.notEqual(event.hiddenTruth,originalHiddenTruth);
  assert.equal(event.changeHistory.length,1);
});

test("event updates cannot remove effect-required country or tile targets",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("event-target-integrity","territorial_condition",{
      type:"territory_state",states:[{tileId:"neutral-town",state:"dangerous",costMultiplier:1.5,impassable:false}]
    })
  ]);
  assert.equal(created.accepted,1);
  const updated=review(f,[{
    type:"event_update",eventId:"event-target-integrity",
    updates:{targetCountryIds:[],targetTileIds:[]}
  }]);
  assert.equal(updated.accepted,1);
  const event=f.world.dungeonMaster.events[0];
  assert.ok(event.targetTileIds.includes("neutral-town"));
});

test("event updates, cancellation and day ticking preserve lifetimes and stop temporary effects",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("event-lifecycle","prosperity",{
      type:"income_modifier",modifiers:[{countryId:"neutral-source-country",modifierPercent:30}]
    },{endDay:35})
  ]);
  assert.equal(created.accepted,1);
  const updated=review(f,[{
    type:"event_update",eventId:"event-lifecycle",reason:"The effect lasts longer.",
    updates:{summary:"A revised description.",endDay:38}
  }]);
  assert.equal(updated.accepted,1);
  assert.equal(f.world.dungeonMaster.events[0].endDay,38);
  const cancelled=review(f,[{type:"event_cancel",eventId:"event-lifecycle",reason:"The divine favor is withdrawn."}]);
  assert.equal(cancelled.accepted,1);
  assert.equal(f.world.dungeonMaster.events[0].status,"cancelled");
  assert.deepEqual(DM.getIncomeModifiers(f.world,31),[]);
  const expiring=review(f,[
    createEvent("event-expiry","prosperity",{type:"income_modifier",modifiers:[{countryId:"neutral-source-country",modifierPercent:10}]},{endDay:31})
  ]);
  assert.equal(expiring.accepted,1);
  DM.tick(f.world,32);
  assert.equal(f.world.dungeonMaster.events.find(item=>item.id==="event-expiry").status,"expired");
  assert.deepEqual(DM.getIncomeModifiers(f.world,32),[]);
});

test("territorial conditions change existing route costs and block inaccessible tiles only while active",()=>{
  const from={id:"tile-a",terrain:"plains"},to={id:"tile-b",terrain:"plains"};
  const world={dungeonMaster:{currentDay:10,events:[{
    id:"route-hazard",status:"active",startDay:5,endDay:15,
    effects:{type:"territory_state",states:[{tileId:"tile-b",state:"dangerous",costMultiplier:2,impassable:false}]}
  }]}};
  const baseline=Expeditions.edgeCost({},from,to);
  assert.equal(Expeditions.edgeCost(world,from,to),baseline*2);
  world.dungeonMaster.events[0].effects.states[0]={tileId:"tile-b",state:"inaccessible",costMultiplier:1,impassable:true};
  assert.equal(Expeditions.edgeCost(world,from,to),Infinity);
  world.dungeonMaster.currentDay=16;
  assert.equal(Expeditions.edgeCost(world,from,to),baseline);
});

test("the 30-day economy applies stacked modifier percentages to base income once without compounding",()=>{
  const state=E.createInitialState({id:"dm-income-test",country:"Test",countryId:"income-country",lat:0,lng:0});
  E.initializeAdventurerWorld(state,[{
    id:"income-country",name:"Income Country",startingAdventurerPopulation:2000000,factionAlignment:"order"
  }]);
  const country=state.world.order.namedAdventurers.countries["income-country"];
  const modifiers=[
    {eventId:"income-a",countryId:"income-country",modifierPercent:25},
    {eventId:"income-b",countryId:"income-country",modifierPercent:25}
  ];
  const first=E.processCountryEconomy(state,30,modifiers);
  assert.equal(first.countries[0].baseIncomeCopperValue,1500000);
  assert.equal(first.countries[0].modifierPercent,50);
  assert.equal(first.countries[0].incomeCopperValue,2250000);
  const balances={gold:country.intelTreasury,silver:country.intelSilver,copper:country.intelCopper,
    guilds:country.guildIds.map(id=>state.world.intelligence.order.guilds[id].copper)};
  E.processCountryEconomy(state,30,[{countryId:"income-country",modifierPercent:100}]);
  assert.deepEqual({gold:country.intelTreasury,silver:country.intelSilver,copper:country.intelCopper,
    guilds:country.guildIds.map(id=>state.world.intelligence.order.guilds[id].copper)},balances);
  const next=E.processCountryEconomy(state,60,[]);
  assert.equal(next.countries[0].baseIncomeCopperValue,1500000);
  assert.equal(next.countries[0].modifierPercent,0);
  assert.equal(next.countries[0].incomeCopperValue,1500000);
});

test("scouting discovery is synchronized before arrival so the same country receives only one event report",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("same-day-discovery","territorial_condition",{
      type:"territory_state",states:[{tileId:"neutral-town",state:"dangerous",costMultiplier:1.5,impassable:false}]
    })
  ]);
  assert.equal(created.accepted,1);
  const event=f.world.dungeonMaster.events[0];
  const signal=f.engineState.world.intelligence.hiddenSignals.find(item=>item.eventId===event.id);
  assert.ok(signal);
  assert.deepEqual(signal.discoveredByOwners,{});
  const prior=E.recordDungeonMasterEventDiscovery(f.engineState,{
    event:{id:event.id,title:event.title,category:event.category,summary:event.summary,
      targetTileIds:event.targetTileIds,startDay:event.startDay,endDay:event.endDay,discoveryRules:event.discoveryRules},
    ownerType:"country",ownerId:"neutral-source-country",method:"scouting",day:30
  });
  signal.discoveredByOwners["order:neutral-source-country"]={turn:30,operationId:"scouting-one"};
  f.world.expeditions.parties.expeditionOne={
    id:"expeditionOne",kind:"npc",partyId:"party-1",countryId:"neutral-source-country",
    status:"arrived",currentTileId:"neutral-town",missionStatus:"ready"
  };
  const found=DM.recordEventDiscoveries(f.world,30,f.engineState);
  assert.equal(found.discovered,0);
  assert.equal(found.records.length,0);
  const reports=f.engineState.world.intelligence.order.countries["neutral-source-country"].reports;
  assert.equal(reports.filter(item=>item.eventId==="same-day-discovery").length,1);
  assert.equal(reports.find(item=>item.eventId==="same-day-discovery").id,prior.id);
});

test("hidden event signals use existing scouting intelligence and arrival discovery writes into the single country report store",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("hidden-signal-one","territorial_condition",{
      type:"territory_state",states:[{tileId:"neutral-town",state:"dangerous",costMultiplier:1.5,impassable:false}]
    })
  ]);
  assert.equal(created.accepted,1);
  const signal=f.engineState.world.intelligence.hiddenSignals.find(item=>item.eventId==="hidden-signal-one");
  assert.ok(signal);
  assert.equal(signal.id,"dungeon-master:hidden-signal-one");
  assert.equal(signal.clue,"Scouts may detect unusual world conditions in the affected area.");
  f.world.expeditions.parties.expeditionOne={
    id:"expeditionOne",kind:"npc",partyId:"party-1",countryId:"neutral-source-country",
    status:"arrived",currentTileId:"neutral-town",missionStatus:"ready"
  };
  const found=DM.recordEventDiscoveries(f.world,30,f.engineState);
  assert.equal(found.discovered,1);
  assert.equal(found.records.length,1);
  const report=E.recordDungeonMasterEventDiscovery(f.engineState,found.records[0]);
  const countryReports=f.engineState.world.intelligence.order.countries["neutral-source-country"].reports;
  assert.ok(countryReports.some(item=>item.eventId==="hidden-signal-one"&&item.type==="world_event_observation"));
  assert.equal(report.eventId,"hidden-signal-one");
  assert.equal(f.world.dungeonMaster.events[0].discoveredToCountryIds.includes("neutral-source-country"),true);
  const duplicate=DM.recordEventDiscoveries(f.world,30,f.engineState);
  assert.equal(duplicate.discovered,0);
  assert.equal(countryReports.filter(item=>item.eventId==="hidden-signal-one").length,1);
});

test("daily tick does not consume public discoveries before the engine report handoff",()=>{
  const f=makeFixture();
  const created=review(f,[
    createEvent("public-tick-one","economic_disruption",{
      type:"income_modifier",modifiers:[{countryId:"order-country",modifierPercent:-10}]
    },{publicDescription:"The city markets are disrupted.",discoveryRules:{visibility:"public",visibleToCountryIds:[],revealOnArrival:true}})
  ]);
  assert.equal(created.accepted,1);
  DM.tick(f.world,30);
  const discovery=DM.recordEventDiscoveries(f.world,30,f.engineState);
  assert.equal(discovery.discovered,2);
  assert.deepEqual(discovery.records.map(item=>item.ownerType+":"+item.ownerId).sort(),["country:order-country","demonLord:player"]);
  for(const record of discovery.records)E.recordDungeonMasterEventDiscovery(f.engineState,record);
  assert.ok(f.engineState.world.intelligence.order.countries["order-country"].reports.some(item=>item.eventId==="public-tick-one"));
  assert.ok(f.engineState.world.intelligence.demonLord.reports.some(item=>item.eventId==="public-tick-one"));
});

test("public and rumor event discoveries are delivered through existing intelligence owner reports",()=>{
  const f=makeFixture();
  const publicResult=review(f,[
    createEvent("public-event-one","economic_disruption",{
      type:"income_modifier",modifiers:[{countryId:"order-country",modifierPercent:-10}]
    },{publicDescription:"The roads and markets are disrupted.",discoveryRules:{visibility:"public",visibleToCountryIds:[],revealOnArrival:true}})
  ]);
  assert.equal(publicResult.accepted,1);
  const rumorResult=review(f,[
    createEvent("rumor-event-one","prosperity",{
      type:"income_modifier",modifiers:[{countryId:"neutral-source-country",modifierPercent:10}]
    },{rumorDescription:"Merchants whisper that trade may improve.",discoveryRules:{visibility:"rumor",visibleToCountryIds:["neutral-source-country"],revealOnArrival:true}})
  ]);
  assert.equal(rumorResult.accepted,1);
  const found=DM.recordEventDiscoveries(f.world,30,f.engineState);
  assert.equal(found.discovered,3);
  for(const record of found.records)E.recordDungeonMasterEventDiscovery(f.engineState,record);
  const root=f.engineState.world.intelligence;
  assert.ok(root.order.countries["order-country"].reports.some(item=>item.eventId==="public-event-one"&&item.verified===true));
  assert.ok(root.order.countries["neutral-source-country"].reports.some(item=>item.eventId==="rumor-event-one"&&item.verified===false));
  const rumorSignal=root.hiddenSignals.find(item=>item.eventId==="rumor-event-one");
  assert.ok(rumorSignal.discoveredByOwners["order:neutral-source-country"]);
  assert.ok(root.demonLord.reports.some(item=>item.eventId==="public-event-one"));
  assert.equal(f.world.dungeonMaster.events.find(item=>item.id==="public-event-one").discoveredToDemonLord,true);
});

test("divine manifestations are temporary event-owned S-rank defenders and cannot target ORDER territory",()=>{
  const f=makeFixture();
  const created=review(f,[createEvent("divine-pitlord","divine_manifestation",{
    type:"divine_manifestation",tileId:"neutral-source",monsterTemplateId:"demonic_pitlord"
  },{endDay:44,targetTileIds:["neutral-source"]})]);
  assert.equal(created.accepted,1);
  const manifestation=DM.activeDivineManifestation(f.world,"neutral-source",30);
  assert.equal(manifestation.eventId,"divine-pitlord");
  assert.equal(manifestation.monsterTemplateId,"demonic_pitlord");
  assert.equal(DM.activeDivineManifestation(f.world,"neutral-source",45),null);
  assert.equal(DM.consumeDivineManifestation(f.world,"divine-pitlord",31),true);
  assert.equal(DM.activeDivineManifestation(f.world,"neutral-source",31),null);
  assert.equal(DM.consumeDivineManifestation(f.world,"divine-pitlord",31),false);
  assert.equal(DM.activeDivineManifestation(f.world,"demon-tile",30),null);
  const rejected=review(f,[createEvent("order-pitlord","divine_manifestation",{
    type:"divine_manifestation",tileId:"order-city",monsterTemplateId:"demonic_pitlord"
  },{endDay:44,targetTileIds:["order-city"]})]);
  assert.equal(rejected.accepted,0);
  assert.match(rejected.results[0].reason,/order_territory/);
});


test("divine manifestation combatants use existing S-rank monster combat data without joining saved rosters",()=>{
  const f=makeFixture();
  const created=review(f,[createEvent("manifest-combat","divine_manifestation",{
    type:"divine_manifestation",tileId:"neutral-source",monsterTemplateId:"demonic_pitlord"
  },{endDay:44,targetTileIds:["neutral-source"]})]);
  assert.equal(created.accepted,1);
  const monster=DM.buildDivineManifestationCombatant(f.world,"neutral-source",30,E.catalogs.units);
  assert.equal(monster.rank,"S");
  assert.equal(monster.eventOwned,true);
  assert.equal(monster.canMigrate,false);
  assert.equal(monster.hp,E.catalogs.units.demonic_pitlord.hp);
  assert.ok(monster.unlockedActiveSkillIds.length>0);
  assert.equal((f.engineState.units||[]).some(unit=>unit.id===monster.id),false);
  assert.equal((f.engineState.vassals||[]).some(unit=>unit.id===monster.id),false);
});

test("divine dungeon mutations preserve AP, conceal hidden content, and clean temporary changes",()=>{
  const state=E.createInitialState({id:"divine-dungeon-test",country:"Chaos",lat:0,lng:0});
  const ap=state.player.ap,dp=state.player.dpUsed,light=state.dungeon.floors[0].lightLevel;
  const applied=E.applyDivineDungeonMutation(state,{
    eventId:"divine-layout-test",
    mutations:[
      {type:"add_room",floorId:"floor-1",templateId:"vault",x:1,y:1,temporary:true},
      {type:"add_hidden_floor",name:"The Veiled Archive"},
      {type:"add_hidden_entrance",floorId:"floor-1",x:2,y:2},
      {type:"set_lighting",floorId:"floor-1",level:1,temporary:true}
    ]
  });
  assert.equal(applied.ok,true);
  assert.equal(state.player.ap,ap);
  assert.equal(state.player.dpUsed,dp);
  assert.equal(state.dungeon.floors.length,1);
  assert.equal(state.dungeon.hiddenFloors.length,1);
  assert.equal(state.dungeon.hiddenFloors[0].hidden,true);
  assert.equal(state.dungeon.hiddenEntrances[0].hidden,true);
  assert.equal(state.dungeon.floors[0].additionalEntrances,undefined);
  assert.equal(state.dungeon.floors[0].lightLevel,1);
  const hiddenFloorId=state.dungeon.hiddenFloors[0].id;
  const entranceId=state.dungeon.hiddenEntrances[0].id;
  assert.equal(state.dungeon.divineMutations.length,4);
  const saved=E.save(state),savedData=JSON.parse(saved);
  assert.equal(savedData.state.dungeon.divineMutations.length,4);
  const persisted=E.load(saved);
  assert.equal(persisted.dungeon.hiddenFloors.length,1);
  assert.equal(persisted.dungeon.hiddenEntrances.length,1);
  assert.equal(persisted.dungeon.divineMutations.length,4);
  assert.ok(E.discoverDivineHiddenFloor(persisted,hiddenFloorId));
  assert.ok(E.discoverDivineHiddenEntrance(persisted,entranceId));
  assert.ok(persisted.dungeon.floors.some(floor=>floor.id===hiddenFloorId));
  assert.ok(persisted.dungeon.floors[0].additionalEntrances.some(entry=>entry.id===entranceId));
  const cleanup=E.cleanupDivineDungeonMutation(persisted,"divine-layout-test");
  assert.equal(cleanup.ok,true);
  assert.equal(persisted.player.ap,ap);
  assert.equal(persisted.player.dpUsed,dp);
  assert.equal(persisted.dungeon.rooms.some(room=>room.divineEventId==="divine-layout-test"),false);
  assert.equal(persisted.dungeon.hiddenFloors.some(floor=>floor.id===hiddenFloorId),false);
  assert.equal(persisted.dungeon.hiddenEntrances.some(entry=>entry.id===entranceId),false);
  assert.equal(persisted.dungeon.floors[0].lightLevel,light);
});

test("Mana Surge applies fixed magic, mana regeneration, and mana-cost modifiers only during its event",()=>{
  const f=makeFixture(),player=f.engineState.player;
  player.currentTileId="demon-tile";
  const created=review(f,[createEvent("mana-surge-test","mana_surge",{
    type:"divine_field",profile:"mana_surge",tileIds:["demon-tile"],access:"hazard"
  })]);
  assert.equal(created.accepted,1);
  const effect=player.divineEffects.find(item=>item.eventId==="mana-surge-test");
  assert.ok(effect);
  assert.equal(effect.magicMultiplier,1.1);
  const baseline={...player,divineEffects:[]};
  assert.ok(E.magicStatMultiplier(player)>E.magicStatMultiplier(baseline));
  assert.ok(E.manaCostForSpell(player,{strength:10})<E.manaCostForSpell(baseline,{strength:10}));
  const surgeUnit={...player,mana:0},baseUnit={...baseline,mana:0};
  const surgeGain=E.regenerateMana(surgeUnit,.1),baseGain=E.regenerateMana(baseUnit,.1);
  assert.ok(surgeGain>baseGain);
  DM.tick(f.world,61);
  DM.syncDivineFieldEffects(f.world,f.engineState,61);
  assert.equal(player.divineEffects.some(item=>item.eventId==="mana-surge-test"),false);
});
