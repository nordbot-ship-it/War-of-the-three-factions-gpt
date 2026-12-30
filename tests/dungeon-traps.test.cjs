const test = require("node:test");
const assert = require("node:assert/strict");

global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;

function newState() {
  return E.createInitialState({ id: "trap-test", country: "Trap Test", lat: 0, lng: 0 });
}

function addTrap(state, x = 2, y = 0, orientation = "horizontal") {
  const definition = E.catalogs.rooms[orientation === "horizontal" ? "trap_corridor_horizontal" : "trap_corridor_vertical"];
  const room = {
    id: "trap-" + state.dungeon.rooms.length + "-" + x + "-" + y,
    floorId: "floor-1",
    template: orientation === "horizontal" ? "trap_corridor_horizontal" : "trap_corridor_vertical",
    name: definition.name,
    kind: "trap",
    orientation,
    x,
    y,
    dp: definition.dp,
    apCost: definition.ap,
    blocking: false,
    hostile: true
  };
  state.dungeon.rooms.push(room);
  const cell = state.dungeon.floors[0].cells.find(value => value.x === x && value.y === y);
  if (cell) cell.room = room.id;
  return room;
}

function stackUnit(overrides = {}) {
  return {
    id: "stack-test",
    unitKey: "rat",
    name: "Rat",
    species: "rat",
    race: "rat",
    rank: "F",
    role: "melee",
    count: 4,
    hp: 400,
    maxHp: 400,
    unitMaxHp: 100,
    size: 10,
    baseSpeed: 1,
    pain: 100,
    status: "active",
    floorId: "floor-1",
    position: { x: 1, y: 0 },
    ...overrides
  };
}

function withRandom(values, callback) {
  const original = Math.random;
  let index = 0;
  Math.random = () => {
    if (Array.isArray(values)) return values[index++] ?? values[values.length - 1] ?? 0;
    return values;
  };
  try {
    return callback(() => index);
  } finally {
    Math.random = original;
  }
}

test("trap detection preserves overall-rank base chances and adds the approved Knowledge bonuses",()=>{
  const base={F:10,E:20,D:30,C:45,B:65,A:75,S:90,"S+":93,SS:95,SSR:97,SSS:99};
  for(const [rank,chance] of Object.entries(base))assert.equal(E.trapDetectionChance({rank}),chance,rank+" overall-rank base");
  const bonuses={F:0,E:5,D:10,C:15,B:20,A:25,S:40,SS:45};
  for(const [rank,bonus] of Object.entries(bonuses)){
    assert.equal(E.trapDetectionBonus({statRanks:{Knowledge:rank}}),bonus,rank+" Knowledge rank");
    assert.equal(E.trapDetectionBonus({stats:{Knowledge:rank}}),bonus,rank+" Knowledge rank in stats");
  }
  const elfDemonLord={id:"player",raceChosen:true,race:"elf",stats:{Knowledge:"S"}};
  assert.equal(E.effectiveDemonLordStatRank(elfDemonLord,"Knowledge"),"SS",
    "the Elf racial Knowledge increase raises base S to effective SS");
  assert.equal(E.trapDetectionBonus(elfDemonLord),45,
    "effective SS Knowledge receives exactly five more points than S");
  assert.equal(E.trapDetectionChance({...elfDemonLord,rank:"F"}),55,
    "effective SS adds 45 points to the normal overall-rank base chance");
  assert.equal(E.trapDetectionBonus({}),0,"missing Knowledge defaults to F");
  assert.equal(E.trapDetectionBonus({statRanks:{Knowledge:"invalid"}}),0,"unknown Knowledge rank gives no bonus");
  assert.equal(E.trapDetectionChance({rank:"F",statRanks:{Knowledge:"E"}}),15);
  assert.equal(E.trapDetectionChance({rank:"C",stats:{Knowledge:"A"}}),70);
  assert.equal(E.trapDetectionChance({rank:"S",statRanks:{Knowledge:"S"}}),99,"final chance caps at 99%");
});

test("class, role, species, playstyle, and stealth skill labels never add trap-detection bonuses",()=>{
  const sneaky=[
    {className:"Rogue"},{className:"Assassin"},{className:"Thief"},{className:"Ninja"},
    {className:"Scout"},{className:"Ranger"},{className:"Pathfinder"},
    {unitKey:"demonic_fiendling",name:"Imp"},{unitKey:"vampiric_bat",name:"Vampiric Bat"},
    {name:"Moonbow Scout",skillList:["Quickstep"]},
    {name:"Catalog Stalker",playstyle:{tactical:{stealth_preference:60,ambush_preference:60}}},
    {name:"Shadow Thief",skills:["Stealth","Backstab","Cloak"]}
  ];
  for(const profile of sneaky){
    assert.equal(E.trapDetectionBonus(profile),0,JSON.stringify(profile));
    assert.equal(E.trapDetectionChance({rank:"F",...profile}),10,"no identity-only bonus");
    assert.equal(E.trapDetectionBonus({...profile,statRanks:{Knowledge:"B"}}),20,"only Knowledge contributes");
  }
});

test("rival dungeon generation keeps level-up floors pending until a construction skip is consumed",()=>{
  const record={
    id:"rival-lazy-floor-test",name:"Rival Test",homeTerritoryId:"A",territoryIds:["A"],territoryCount:1,
    level:3,rank:"E",assignedRace:"human",race:"human",
    identity:{race:"human",assignedRace:"human"},worldSeed:314159,
    ap:{maxPerTurn:100},resources:{gold:0,silver:0,copper:0,materials:{}},armies:{stacks:[]},vassals:[],
    dungeon:{templateId:"demon-lord-starter-dungeon-v1",generated:false,terrain:"plains",
      floorCount:1,estimatedFloorCount:3,generatedThroughLevel:1,pendingFloorCount:2,
      constructionSkipsPending:2,constructionSkipsConsumed:1,constructionAPCredit:0,
      levelsGainedSinceGeneration:2}
  };
  const first=E.generateRivalDemonLordRaidDungeon(record,{terrain:"plains",territory:{country:"Chaos",countryId:"chaos"}});
  assert.equal(first.layout.floors.length,1,"unconsumed construction cycles do not create floors early");
  assert.equal(first.dungeon.pendingFloorCount,2);
  assert.equal(first.dungeon.generatedThroughLevel,1);
  assert.equal(first.playerRaidDungeon.generated,true);
  assert.equal(first.layout.floors[0].rivalRoutes.length,3,"first invasion creates the current three-route starter floor");
  const starterThrone=first.layout.rooms.find(room=>room.template==="throne_room");
  for(const route of first.layout.floors[0].rivalRoutes){
    for(let i=1;i<route.length;i++){
      const dx=Math.abs(route[i].x-route[i-1].x),dy=Math.abs(route[i].y-route[i-1].y);
      assert.equal(Math.max(dx,dy),1,"each route step remains adjacent");
    }
    assert.equal(route.some(point=>starterThrone&&point.x===starterThrone.x&&point.y===starterThrone.y),false,
      "the starter Throne Room does not block a route");
  }

  const simulation=E.createRivalDemonLordState({
    ...record,dungeon:first.dungeon,playerRaidDungeon:first.playerRaidDungeon
  },{country:"Chaos",countryId:"chaos",terrain:"plains"});
  simulation.player.playerRaidDungeon=first.playerRaidDungeon;
  simulation.player.dungeonProgression=first.dungeon;
  const before=JSON.parse(JSON.stringify(first.layout.floors));
  const builtOne=E.applyRivalDemonLordDungeonConstruction(simulation,first.dungeon);
  assert.equal(builtOne.floorsAdded,1,"one completed skip adds exactly one floor");
  assert.equal(simulation.dungeon.floors.length,2);
  assert.equal(simulation.player.dungeonProgression.pendingFloorCount,1);
  assert.deepEqual(simulation.dungeon.floors[0],before[0],"existing floor geometry remains unchanged");

  const builtTwo=E.applyRivalDemonLordDungeonConstruction(simulation,simulation.player.dungeonProgression);
  assert.equal(builtTwo.floorsAdded,1,"the next completed skip adds only the next floor");
  assert.equal(simulation.dungeon.floors.length,3);
  assert.equal(simulation.player.dungeonProgression.pendingFloorCount,0);
  assert.deepEqual(simulation.dungeon.floors[0],before[0],"the original floor is still unchanged after later progression");
  assert.ok(simulation.dungeon.floors.every(floor=>floor.rivalRoutes?.length===3));
});

test("no detection chance or random roll is evaluated unless an active trap is orthogonally adjacent", () => {
  const state = newState();
  addTrap(state, 2, 0);
  const observer = stackUnit({ count: 1, position: { x: 0, y: 0 } });
  const knowledge = E.ensurePlayerTrapKnowledge(state);
  withRandom(0, calls => {
    const discovered = E.detectAdjacentDungeonTraps(
      state, null, [observer], knowledge, "world:1", { floorId: "floor-1" }
    );
    assert.deepEqual(discovered, []);
    assert.equal(calls(), 0);
  });
});

test("each creature in a stack rolls independently and a failed turn check is not repeated", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const observer = stackUnit({ rank: "F", count: 4, position: { x: 1, y: 0 }, unitKey: "human", name: "Human" });
  const knowledge = E.ensurePlayerTrapKnowledge(state);

  withRandom([0.5, 0.5, 0.5, 0.5], calls => {
    const first = E.detectAdjacentDungeonTraps(
      state, null, [observer], knowledge, "world:1", { floorId: "floor-1" }
    );
    assert.equal(first.length, 0);
    assert.equal(calls(), 4, "each of four members has a separate roll");

    E.detectAdjacentDungeonTraps(
      state, null, [observer], knowledge, "world:1", { floorId: "floor-1" }
    );
    assert.equal(calls(), 4, "the same member/trap pair is not rolled twice in one turn");

    E.detectAdjacentDungeonTraps(
      state, null, [observer], knowledge, "world:2", { floorId: "floor-1" }
    );
    assert.equal(calls(), 8, "the next eligible turn gets four new individual rolls");
  });

  assert.equal(knowledge.knownTrapIds.includes(trap.id), false);
});

test("one successful individual roll reveals the trap to that party without combining probabilities", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const observer = stackUnit({ rank: "F", count: 4, position: { x: 1, y: 0 }, unitKey: "human", name: "Human" });
  const knowledge = E.ensurePlayerTrapKnowledge(state);
  const battleLog = { floorId: "floor-1", log: [] };

  withRandom([0.5, 0.5, 0.5, 0.05], calls => {
    const result = E.detectAdjacentDungeonTraps(
      state, battleLog, [observer], knowledge, "world:1", { floorId: "floor-1" }
    );
    assert.equal(calls(), 4, "all four members roll independently, even when the last member detects the trap");
    assert.equal(result.length, 1);
    assert.equal(result[0].detectedBy.id, observer.id);
  });
  assert.deepEqual(knowledge.knownTrapIds, [trap.id]);
});

test("a trap damages each failed creature individually and remains active after triggering", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const stack = stackUnit();
  const evasion = E.combatAttributes(stack).evasion;
  assert.ok(evasion < 99, "the test stack has an evasion value the deterministic failing roll can beat");

  const result = withRandom([0.99, 0, 0.99, 0], () =>
    E.triggerDungeonTrap(state, null, stack, trap)
  );

  assert.equal(result.triggered, true);
  assert.equal(result.failed, 2);
  assert.equal(result.damage, 66);
  assert.equal(stack.count, 4, "33% damage to each failed member must not incorrectly kill members");
  assert.equal(stack.hp, 334);
  assert.deepEqual(stack.individualHp, [100, 100, 67, 67]);
  assert.equal(trap.template, "trap_corridor_horizontal", "triggering does not remove or disarm the trap");
  assert.ok(E.ensurePlayerTrapKnowledge(state).knownTrapIds.includes(trap.id));
  assert.equal(E.triggerDungeonTrap(state, null, stack, trap).triggered, false, "the same party remembers the triggered trap");
});

test("individual HP from trap hits stays consistent when stacks split and recombine", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const stack = stackUnit({ size: 1, count: 4, hp: 400, maxHp: 400, unitMaxHp: 100 });
  state.units.push(stack);

  withRandom([0.99, 0, 0.99, 0], () => E.triggerDungeonTrap(state, null, stack, trap));
  assert.deepEqual(stack.individualHp, [100, 100, 67, 67]);

  const detached = E.splitUnitStack(state, stack.id, 2);
  const parent = state.units.find(unit => unit.id === stack.id);
  assert.equal(parent.count, 2);
  assert.equal(parent.hp, 200);
  assert.deepEqual(parent.individualHp, [100, 100]);
  assert.equal(detached.count, 2);
  assert.equal(detached.hp, 134);
  assert.deepEqual(detached.individualHp, [67, 67]);

  E.combineUnitStacks(state, parent.id, detached.id);
  assert.equal(parent.count, 4);
  assert.equal(parent.hp, 334);
  assert.deepEqual(parent.individualHp, [100, 100, 67, 67]);
});

test("trap knowledge is isolated between separate invading parties", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const first = stackUnit({ id: "invader-a", partyId: "party-a", count: 1, hp: 100, maxHp: 100, unitMaxHp: 100 });
  const second = stackUnit({ id: "invader-b", partyId: "party-b", count: 1, hp: 100, maxHp: 100, unitMaxHp: 100 });
  const battle = {
    active: true,
    floorId: "floor-1",
    enemies: [first, second],
    partyState: { partyLeaderStates: {}, trapsAttempted: [], trapsTriggered: [] },
    log: []
  };

  E.triggerDungeonTrap(state, battle, first, trap, { simultaneous: true });
  assert.ok(battle.partyState.partyLeaderStates["party-a"].knownTrapIds.includes(trap.id));
  assert.equal(battle.partyState.partyLeaderStates["party-b"]?.knownTrapIds?.includes(trap.id) || false, false);
  assert.equal(E.triggerDungeonTrap(state, battle, first, trap).triggered, false);
  assert.equal(E.triggerDungeonTrap(state, battle, second, trap).triggered, true);
  assert.ok(battle.partyState.partyLeaderStates["party-b"].knownTrapIds.includes(trap.id));
});

test("manual disarming consumes all BP on two turns and converts the trap to a normal corridor", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0, "horizontal");
  const battle = {
    active: true,
    floorId: "floor-1",
    turn: 1,
    bp: 7,
    playerPosition: { x: 1, y: 0 },
    enemies: [],
    partyState: {},
    log: []
  };
  state.combat = battle;
  state.player.position = { ...battle.playerPosition };
  E.ensurePlayerTrapKnowledge(state).knownTrapIds.push(trap.id);

  const started = E.disarmTrap(state, "player", trap.id);
  assert.equal(started.bpSpent, 7);
  assert.equal(battle.bp, 0);
  assert.equal(battle.trapDisarmActions.player.startedTurn, 1);
  assert.equal(trap.template, "trap_corridor_horizontal");

  battle.turn = 2;
  battle.bp = 4;
  E.processCombatTrapAwareness(state, battle, [], []);

  assert.equal(battle.bp, 0, "the second full turn also spends all available BP");
  assert.equal(trap.template, "corridor_horizontal");
  assert.equal(trap.kind, "path");
  assert.equal(trap.disarmed, true);
  assert.equal(battle.trapDisarmActions.player, undefined);
});

test("world movement stops when an individual detects an adjacent trap", () => {
  const state = newState();
  const trap = addTrap(state, 2, 0);
  const summoned = E.summonUnit(state, "rat", 1, { x: 1, y: 0 }, true);
  const stack = state.units.find(unit => unit.id === summoned.id);
  const originalPosition = { ...stack.position };

  const originalRandom = Math.random;
  Math.random = () => 0;
  try {
    assert.throws(() => E.moveUnitOnMap(state, stack.id, "right"), /detected a trap one tile away/i);
  } finally {
    Math.random = originalRandom;
  }
  assert.deepEqual(stack.position, originalPosition);
  assert.ok(E.ensurePlayerTrapKnowledge(state).knownTrapIds.includes(trap.id));
});

test("a single troop killed by a dungeon trap grants 100% kill XP to the trap owner without Veterancy", () => {
  const state = newState();
  state.player.xp = 0;
  state.player.totalXP = 0;
  const trap = addTrap(state, 2, 0);
  const invader = stackUnit({
    id: "trap-single-kill", unitKey: "rat", count: 1,
    hp: 1, maxHp: 100, unitMaxHp: 100, size: 1,
    position: { x: 1, y: 0 }
  });
  const battle = {
    active: true, floorId: "floor-1", dungeonOwnerDemonLordId: "player",
    enemies: [invader], partyState: { enemyKills: 0 }, log: []
  };
  const expectedXP = E.calculateKillXP({ ...invader, count: 1, totalSize: 1, hp: 0, maxHp: 100, unitMaxHp: 100 });

  const result = withRandom([0.99], () =>
    E.triggerDungeonTrap(state, battle, invader, trap)
  );

  assert.equal(result.triggered, true);
  assert.equal(result.defeated, true);
  assert.equal(result.killedIndividuals, 1);
  assert.equal(result.trapOwnerXP, expectedXP);
  assert.equal(state.player.xp, expectedXP);
  assert.equal(battle.partyState.enemyKills, 1);
  assert.equal(state.player.veterancyRecord?.career?.kills || 0, 0,
    "a trap kill is not a personal or Veterancy kill");
  assert.equal(invader.veterancyRecord?.career?.kills || 0, 0);
});

test("a trap awards XP for an individual killed inside a surviving stack", () => {
  const state = newState();
  state.player.xp = 0;
  state.player.totalXP = 0;
  const trap = addTrap(state, 2, 0);
  const invader = stackUnit({
    id: "trap-partial-stack", unitKey: "rat", count: 4,
    hp: 301, maxHp: 400, unitMaxHp: 100, size: 1,
    individualHp: [100, 100, 1, 100],
    position: { x: 1, y: 0 }
  });
  const battle = {
    active: true, floorId: "floor-1", dungeonOwnerDemonLordId: "player",
    enemies: [invader], partyState: { enemyKills: 0 }, log: []
  };
  const expectedXP = E.calculateKillXP({ ...invader, count: 1, totalSize: 1, hp: 0, maxHp: 100, unitMaxHp: 100 });

  const result = withRandom([0, 0, 0, 0.99], () =>
    E.triggerDungeonTrap(state, battle, invader, trap)
  );

  assert.equal(result.failed, 1);
  assert.equal(result.killedIndividuals, 1);
  assert.equal(result.defeated, false);
  assert.equal(invader.count, 3);
  assert.equal(invader.hp, 300, "the killed 1-HP member contributes only its remaining 1 HP to stack damage");
  assert.equal(result.trapOwnerXP, expectedXP);
  assert.equal(state.player.xp, expectedXP,
    "the owner receives exactly one full kill reward even though the stack survives");
  assert.equal(battle.partyState.enemyKills, 1);
});

test("an explicitly identified foreign trap owner receives the kill XP instead of the raider", () => {
  const state = newState();
  state.player.xp = 0;
  state.player.totalXP = 0;
  const trap = addTrap(state, 2, 0);
  trap.ownerDemonLordId = "foreign-lord";
  const foreignLord = {
    id: "foreign-lord", name: "Foreign Demon Lord",
    level: 1, xp: 0, totalXP: 0, xpProgressionType: "demonLord"
  };
  const invader = stackUnit({
    id: "foreign-trap-invader", unitKey: "rat", count: 1,
    hp: 1, maxHp: 100, unitMaxHp: 100, size: 1,
    position: { x: 1, y: 0 }
  });
  const battle = {
    active: true, floorId: "floor-1", dungeonOwnerDemonLordId: "player",
    enemies: [invader], partyState: { enemyKills: 0 }, log: []
  };
  const expectedXP = E.calculateKillXP({ ...invader, count: 1, totalSize: 1, hp: 0, maxHp: 100, unitMaxHp: 100 });

  const result = withRandom([0.99], () =>
    E.triggerDungeonTrap(state, battle, invader, trap, { trapOwner: foreignLord })
  );

  assert.equal(result.trapOwnerAward.ownerId, "foreign-lord");
  assert.equal(foreignLord.xp, expectedXP);
  assert.equal(foreignLord.totalXP, expectedXP);
  assert.equal(state.player.xp, 0);
});

test("newly placed dungeon traps save the Demon Lord owner ID", () => {
  const state = newState();
  const trap = E.placeRoom(state, "floor-1", "trap_corridor_horizontal", 2, 0);
  assert.equal(trap.ownerDemonLordId, state.player.id);
});

