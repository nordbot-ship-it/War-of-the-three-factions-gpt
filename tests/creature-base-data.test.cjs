const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  },
  GameSkillCatalogue: {
    classes: Object.fromEntries(["F", "E", "D", "C", "B", "A"].map(rank => [rank, {
      classId: "base-creature-test-" + rank,
      className: "Base Creature Test " + rank,
      rank,
      category: "Physical Fighter"
    }]))
  }
};

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../skill-system.js");
require("../engine.js");

const E = window.GameEngine;
const units = E.catalogs.units;
const templates = E.catalogs.characterTemplates;

function createState() {
  return E.createInitialState({
    id: "base-creature-test",
    country: "Test Country",
    countryId: "base-creature-test-country",
    lat: 0,
    lng: 0
  });
}

test("Human and Demon Lord canonical base profiles live in the creature catalogue", () => {
  assert.equal(templates.human.isBaseCharacterTemplate, true);
  assert.equal(templates.human.summonable, false);
  assert.equal(templates.human.baseXP, 50);
  assert.equal(templates.human.hp, 65);
  assert.equal(templates.human.damage, 8);
  assert.equal(templates.human.speed, 25);
  assert.equal(templates.human.range, 1);
  assert.equal(templates.human.size, 1);

  assert.equal(templates.demon_lord.isBaseCharacterTemplate, true);
  assert.equal(templates.demon_lord.isDemonLord, true);
  assert.equal(templates.demon_lord.summonable, false);
  assert.equal(templates.demon_lord.baseXP, 3000);
  assert.equal(templates.demon_lord.hp, 100);
  assert.equal(templates.demon_lord.size, 1);
  assert.deepEqual(templates.demon_lord.baseResources, { hp: 100, stamina: 100, mana: 100 });

  const races = ["human", "oni", "demonic", "elf", "dwarf", "slime", "beast", "fairy", "vampiric", "dragon", "fallen_angel"];
  assert.equal(window.GameRaceMonsterCatalog.characterTemplateCount, 13);
  for (const race of races) {
    const definition = templates["demon_lord_" + race];
    assert.ok(definition, race + " must have a creature definition");
    assert.equal(definition.isBaseCharacterTemplate, true);
    assert.equal(definition.isDemonLord, true);
    assert.equal(definition.isDemonLordRaceTemplate, true);
    assert.equal(definition.summonable, false);
    assert.equal(definition.demonLordRace, race);
    assert.equal(definition.baseXP, 3000);
    assert.equal(definition.hp, 100);
    assert.equal(definition.baseResources.hp, 100);
  }
});

test("new Demon Lords initialize all base data and resources from the catalogue", () => {
  const state = createState();
  const player = state.player;
  assert.equal(player.creatureDefinitionId, "demon_lord");
  assert.equal(player.isDemonLord, true);
  assert.equal(player.baseXP, templates.demon_lord.baseXP);
  assert.equal(player.species, templates.demon_lord.species);
  assert.equal(player.size, templates.demon_lord.size);
  assert.equal(player.damage, templates.demon_lord.damage);
  assert.equal(player.range, templates.demon_lord.range);
  assert.equal(player.elementalAffinity, templates.demon_lord.elementalAffinity);
  assert.equal(player.hp, templates.demon_lord.baseResources.hp);
  assert.deepEqual(player.stats, { Body:"E", Magic:"E", Knowledge:"E", Creation:"E", Alchemy:"E" });
  assert.equal(player.baseMaxStamina, 115, "100 base stamina receives the existing 1.15 Demon Lord race multiplier");
  assert.equal(player.baseMaxMana, 115, "100 base mana receives the existing 1.15 Demon Lord race multiplier");
  assert.equal(player.maxHp, templates.demon_lord.baseResources.hp);
  assert.equal(player.maxStamina, 115);
  assert.equal(player.maxMana, 115);
});

test("selecting a Demon Lord race switches to its creature profile for identity, size, and resources", () => {
  const state = createState();
  state.player.level = 3;
  state.player.stats.Body = "C";

  const selected = E.changeDemonLordRace(state, "oni");
  const definition = templates.demon_lord_oni;
  assert.equal(selected.race, "oni");
  assert.equal(state.player.creatureDefinitionId, definition.id);
  assert.equal(state.player.species, definition.species);
  assert.equal(state.player.size, definition.size);
  assert.equal(state.player.baseSpeed, definition.speed);
  assert.equal(state.player.damage, definition.damage);
  assert.equal(state.player.range, definition.range);
  assert.equal(state.player.elementalAffinity, definition.elementalAffinity);
  assert.equal(state.player.baseXP, definition.baseXP);
  assert.equal(state.player.maxHp, 210, "Oni's Body bonus should be applied to its 100 HP base");
  assert.equal(state.player.maxStamina, 252, "Oni species stamina multiplier and racial Body bonus should be applied to the 100-point base");
  assert.equal(state.player.maxMana, 85, "Oni species mana multiplier should be applied to the 100-point base");
});

test("Human and Demon Lord kill XP are read from creature definitions", () => {
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "human", race: "Human", isAdventurer: true, rank: "E" }), 3.75);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "human", race: "Human", isAdventurer: true, rank: "D" }), 5);
  assert.equal(E.calculateKillXP({ unitKey: "human_footman", race: "Human", isAdventurer: true, rank: "D" }), 13.4);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "demon_lord", isDemonLord: true, rank: "E" }), 225);
  assert.equal(E.calculateKillXP({ creatureDefinitionId: "demon_lord_oni", isDemonLord: true, rank: "E" }), 225);
  assert.equal(E.calculateKillXP({ isDemonLord: true, race: "Demon Lord", rank: "E" }), 225);
});

test("Human and Demon Lord base-character templates cannot be summoned as dungeon monsters", () => {
  const state = createState();
  for (const key of ["human", "demon_lord", "demon_lord_human", "demon_lord_oni", "demon_lord_dragon"]) {
    assert.equal(units[key], undefined, key + " must not be part of the summonable unit list");
    assert.ok(templates[key], key + " must remain available in the base-character catalogue");
    assert.throws(() => E.summonUnit(state, key, 1, { x: 2, y: 2 }), /Unknown unit type/i, key);
  }
});


test("all base and race-locked creatures receive a trap-detection stat, with specialist and rank bonuses",()=>{
  const baseUnits=Object.values(units);
  const raceUnits=Object.values(templates);
  for(const definition of [...baseUnits,...raceUnits]){
    assert.ok(Number(definition.trapDetection)>=10,definition.id+" must have the 10% minimum trap-detection chance");
    assert.equal(definition.baseStats.trapDetection,definition.trapDetection,definition.id+" must expose trap detection in baseStats");
    assert.ok(definition.trapDetection<=98,definition.id+" must not exceed the 98% trap-detection cap");
  }
  const plain=window.GameTrapDetectionStats.calculate({id:"plain-footman",name:"Footman",rank:"F",role:"melee"});
  const rogue=window.GameTrapDetectionStats.calculate({id:"shadow-rogue",name:"Shadow Rogue Assassin",rank:"E",role:"rogue"});
  const crafty=window.GameTrapDetectionStats.calculate({id:"crafty-trapper",name:"Crafty Trapper",rank:"E",role:"support"});
  const highRank=window.GameTrapDetectionStats.calculate({id:"s-rank-assassin",name:"Assassin",rank:"S",role:"rogue"});
  assert.equal(plain,13);
  assert.ok(rogue>plain+20,"rogues and stealth specialists should have a large bonus");
  assert.ok(crafty>plain+15,"crafty and trap-specialist creatures should have a large bonus");
  assert.ok(highRank>=90,"S-rank specialists should almost always detect traps");
  assert.ok(units.wolf.trapDetection>units.rat.trapDetection,"rank and creature profile affect trap awareness");
});

test("all 185 classes have a bounded trap-detection stat and rogue/craft classes receive stronger values",()=>{
  const encoded=fs.readFileSync(path.join(__dirname,"../data/class_catalogue.json.gz.b64"),"utf8").trim();
  const catalogue=JSON.parse(zlib.gunzipSync(Buffer.from(encoded,"base64")).toString("utf8"));
  assert.equal(catalogue.classes.length,185);
  for(const characterClass of catalogue.classes){
    const value=Number(characterClass.starting_stats?.trapDetection);
    assert.ok(Number.isFinite(value),String(characterClass.class_name||characterClass.name)+" needs a trap-detection starting stat");
    assert.ok(value>=10&&value<=98,String(characterClass.class_name||characterClass.name)+" trap detection must stay in range");
  }
  const identity=characterClass=>[characterClass.class_name,characterClass.className,characterClass.name,characterClass.id].filter(Boolean).join(" ").toLowerCase();
  const assassin=catalogue.classes.find(characterClass=>/assassin|rogue|thief|ninja/.test(identity(characterClass)));
  const trapper=catalogue.classes.find(characterClass=>/trapper|engineer|craft|artific|alchem/.test(identity(characterClass)));
  const sRank=catalogue.classes.find(characterClass=>String(characterClass.rank||"").toUpperCase()==="S");
  assert.ok(assassin,"The class catalogue should include a rogue/assassin archetype");
  assert.ok(trapper,"The class catalogue should include a crafty/trap-specialist archetype");
  assert.ok(assassin.starting_stats.trapDetection>=45);
  assert.ok(trapper.starting_stats.trapDetection>=35);
  assert.ok(sRank?.starting_stats?.trapDetection>=50,"S-rank classes should have a substantial detection bonus");
});

test("the placeable dungeon catalogue contains only atlas-backed room types, with eight art variants and randomized costs",()=>{
  const expected=[
    "corridor_horizontal","corridor_vertical","trap_corridor_horizontal","trap_corridor_vertical",
    "wall","throne_room","chamber","prison_cell","monster_den","breeding_chamber",
    "vault","barracks","armory","safe_room","chest"
  ].sort();
  assert.deepEqual(Object.keys(E.catalogs.rooms).sort(),expected);
  const state=createState();
  state.player.ap=1000;
  state.player.apMax=1000;
  state.player.dpCapacity=500;
  state.player.dpUsed=0;
  const placed=[];
  for(let y=1;y<=8;y++)placed.push(E.placeRoom(state,"floor-1","corridor_horizontal",0,y));
  assert.ok(placed.every(room=>Number.isInteger(room.artVariant)&&room.artVariant>=0&&room.artVariant<8));
  assert.ok(new Set(placed.map(room=>room.artVariant)).size>1,"separate placements should choose independent-looking variants");
  const breeding=E.placeRoom(state,"floor-1","breeding_chamber",1,1);
  assert.ok(breeding.apCost>=20&&breeding.apCost<=42);
  assert.ok(breeding.dp>=6&&breeding.dp<=12);
  assert.ok(Number.isInteger(breeding.artVariant)&&breeding.artVariant>=0&&breeding.artVariant<8);
  const den=E.placeRoom(state,"floor-1","monster_den",2,1);
  assert.ok(den.apCost>=14&&den.apCost<=32);
  assert.ok(den.dp>=3&&den.dp<=8);
  assert.ok(Number.isInteger(den.artVariant)&&den.artVariant>=0&&den.artVariant<8);
});

test("adjacent unknown traps are rolled once per turn using the creature's detection stat",()=>{
  const trap={id:"trap-adjacent",floorId:"floor-1",template:"trap_corridor_horizontal",x:2,y:2};
  const scout={id:"scout-1",name:"Scout",status:"active",hp:50,maxHp:50,trapDetection:10,rank:"E",floorId:"floor-1",position:{x:1,y:2}};
  const state={dungeon:{rooms:[trap]},player:{id:"player",status:"active",hp:100,maxHp:100},units:[]};
  const battle={active:true,floorId:"floor-1",enemies:[scout],log:[]};
  state.combat=battle;
  const original=Math.random;
  try{
    Math.random=()=>0;
    const first=E.processAdjacentDungeonTrapDetection(state,battle);
    assert.equal(first.detected.length,1);
    assert.deepEqual(battle.trapKnowledge.enemyDiscoveredRoomIds,["trap-adjacent"]);
    const second=E.processAdjacentDungeonTrapDetection(state,battle);
    assert.equal(second.detected.length,0,"a known trap should not trigger another detection roll");
  }finally{Math.random=original;}
});

test("stepping on a trap tests evasion and a failed roll deals 33% of maximum HP",()=>{
  const trap={id:"trap-entry",floorId:"floor-1",template:"trap_corridor_vertical",x:2,y:2};
  const victim={id:"victim-1",name:"Victim",status:"active",hp:100,maxHp:100,evasion:0,rank:"F",role:"melee",position:{x:1,y:2}};
  const state={dungeon:{rooms:[trap]},player:{id:"player",status:"active",hp:100,maxHp:100},units:[]};
  const battle={active:true,floorId:"floor-1",enemies:[victim],log:[],turn:1};
  state.combat=battle;
  const original=Math.random;
  try{
    Math.random=()=>.99;
    const result=E.resolveDungeonTrapEntry(state,battle,victim,{x:1,y:2},{x:2,y:2},"enemy");
    assert.equal(result.triggered,true);
    assert.equal(result.damage,33);
    assert.equal(victim.hp,67);
    assert.deepEqual(battle.trapKnowledge.triggeredRoomIds,["trap-entry"]);
  }finally{Math.random=original;}
});

test("high evasion and S-rank bonuses make creatures very unlikely to fall for traps",()=>{
  const chance=E.trapEvasionChance({id:"elite-rogue",role:"rogue",rank:"S",evasion:70});
  assert.equal(chance,98,"evasion probability should cap at 98%");
  const trap={id:"trap-elite",floorId:"floor-1",template:"trap_corridor_horizontal",x:2,y:2};
  const elite={id:"elite-rogue",name:"Elite Rogue",status:"active",hp:100,maxHp:100,evasion:70,rank:"S",role:"rogue",position:{x:1,y:2}};
  const state={dungeon:{rooms:[trap]},player:{id:"player",status:"active",hp:100,maxHp:100},units:[]};
  const battle={active:true,floorId:"floor-1",enemies:[elite],log:[],turn:1};
  const original=Math.random;
  try{
    Math.random=()=>0;
    const result=E.resolveDungeonTrapEntry(state,battle,elite,{x:1,y:2},{x:2,y:2},"enemy");
    assert.equal(result.evaded,true);
    assert.equal(elite.hp,100);
  }finally{Math.random=original;}
});

test("all terrain atlas sheets exist and use the documented 18-by-8 tile layout",()=>{
  const atlasNames=[
    "arcane_rift","castle","cave","coastline","desert","estate","factory","forest",
    "lakeland","mesa","mountain","riverland","snow","town","volcano"
  ].map(name=>name+"_all_tiles.webp");
  for(const atlas of atlasNames)
    assert.equal(fs.existsSync(path.join(__dirname,"../assets/dungeon",atlas)),true,atlas+" atlas must be present");
  const html=fs.readFileSync(path.join(__dirname,"../dev.html"),"utf8");
  const expectedColumns=["corridor_h","corridor_v","empty","chamber","throne","entrance","core","trap_h","trap_v","wall","chest","safe","prison","den","breeding","vault","armory","barracks"];
  assert.ok(html.includes("TILE_COLUMNS=["),"the renderer should define the atlas column map");
  for(const column of expectedColumns)assert.ok(html.includes("'"+column+"'"),column+" must have an atlas column");
  assert.ok(html.includes("background-size:1800% 800%"),"the renderer should use all 18 columns and 8 rows");
  const state=createState();
  assert.ok(state.dungeon.floors[0].cells.every(cell=>Number.isInteger(cell.artVariant)&&cell.artVariant>=0&&cell.artVariant<8));
});
