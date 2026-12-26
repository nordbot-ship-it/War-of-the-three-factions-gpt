const test = require("node:test");
const assert = require("node:assert/strict");
global.window = { GameItemCatalog: { get: () => null, list: () => [], register: () => null, createInstance: () => null } };
require("../data/monster_catalogue.js");
require("../engine.js");
const E = window.GameEngine;
function setup(){const state=E.createInitialState({id:"vassal-test",country:"Test",lat:0,lng:0});state.player.level=3;state.player.raceChosen=true;state.player.race="elf";const [key]=Object.entries(E.catalogs.units).find(([,u])=>["F","E"].includes(u.rank)&&Number(u.size||1)<=1);const summoned=E.summonUnit(state,key,4,{x:1,y:1},true);const vassal=E.createVassal(state,{name:"Stack Vassal",race:"elf",method:"recruitment",level:4,rank:"D"});return {state,stack:state.units.find(u=>u.id===summoned.id),vassal};}
test("Vassal Veterancy and stat investment persist on its combat proxy and sync back after battle XP",()=>{
 const {state,vassal:createdVassal}=setup();
 const vassal=state.vassals.find(item=>item.id===createdVassal.id);
 vassal.veterancyRecord={stars:2,xp:250,veterancySP:0,spAwardVersion:2,veterancySPAwardedTotal:10};
 vassal.veterancyStars=2;vassal.veterancyLevel=2;
 vassal.statRanks.Power="A";vassal.statInvestment.Power=4;vassal.statProgress.Power=4;
 const loaded=E.load(E.save(state));
 const savedVassal=loaded.vassals.find(v=>v.id===vassal.id);
 const proxy=loaded.units.find(u=>u.vassalId===vassal.id);
 assert.equal(proxy.isVassal,true);
 assert.equal(proxy.veterancyRecord.stars,2);
 assert.equal(proxy.veterancyStars,2);
 assert.equal(proxy.statRanks.Power,"A");
 assert.equal(proxy.statInvestment.Power,4);
 assert.equal(proxy.statProgress.Power,4);
 E.recordVeterancyEvent(loaded,proxy,"battle",{won:true,survived:true,label:"Vassal world battle"});
 assert.equal(savedVassal.veterancyRecord.career.battles,1);
 assert.equal(proxy.veterancyRecord.career.battles,1);
 assert.equal(savedVassal.veterancyRecord.stars,proxy.veterancyRecord.stars);
});

test("unassigned vassals spawn in the Throne Room and remain independent",()=>{const {state,vassal}=setup(),proxy=state.units.find(u=>u.vassalId===vassal.id),throne=state.dungeon.rooms.find(r=>r.template==="throne_room");assert.deepEqual(proxy.position,{x:throne.x,y:throne.y});assert.equal(proxy.stackUnitId,null);assert.equal(vassal.stackUnitId,null);});
test("assigned vassals join a monster stack and inherit its standing order",()=>{const {state,stack,vassal}=setup();E.setUnitOrder(state,stack.id,"chase");E.deployVassal(state,vassal.id,{unitId:stack.id});const proxy=state.units.find(u=>u.vassalId===vassal.id);const savedVassal=state.vassals.find(v=>v.id===vassal.id);assert.equal(savedVassal.stackUnitId,stack.id);assert.equal(savedVassal.stackGroupId,stack.stackGroupId);assert.equal(proxy.orders,"chase");assert.deepEqual(proxy.position,stack.position);assert.ok(stack.vassalIds.includes(vassal.id));});
test("orders issued to a monster stack propagate to attached vassals",()=>{const {state,stack,vassal}=setup();E.deployVassal(state,vassal.id,{unitId:stack.id});E.setUnitOrder(state,stack.id,"ambush");assert.equal(state.units.find(u=>u.vassalId===vassal.id).orders,"ambush");assert.equal(state.vassals.find(v=>v.id===vassal.id).orders,"ambush");});
test("a designated vassal leader can issue orders to every fragment of its stack",()=>{const {state,stack,vassal}=setup();E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});const split=E.splitUnitStack(state,stack.id,1);const proxy=state.units.find(u=>u.vassalId===vassal.id);E.setUnitOrder(state,proxy.id,"recon");const fragments=state.units.filter(u=>!u.vassal&&u.stackGroupId===stack.stackGroupId);assert.equal(fragments.length,2);assert.ok(fragments.every(u=>u.stackOrders==="recon"&&u.orders==="recon"));assert.equal(proxy.orders,"recon");assert.equal(split.stackGroupId,stack.stackGroupId);});
test("redeploying a vassal to a tile detaches it from its former stack",()=>{const {state,stack,vassal}=setup();E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});E.deployVassal(state,vassal.id,{x:4,y:4});const proxy=state.units.find(u=>u.vassalId===vassal.id);assert.equal(proxy.stackUnitId,null);assert.equal(vassal.stackUnitId,null);assert.equal(vassal.leadsStack,false);assert.ok(!stack.vassalIds?.includes(vassal.id));assert.deepEqual(proxy.position,{x:4,y:4});assert.equal(state.vassals.find(v=>v.id===vassal.id).deployment.mode,"tile");});
test("race establishes vassal baselines and level/rank increase derived stats",()=>{const human=E.vassalCombatStats({race:"human",level:1,rank:"F"}),elf=E.vassalCombatStats({race:"elf",level:1,rank:"F"}),advanced=E.vassalCombatStats({race:"elf",level:10,rank:"C"});assert.notEqual(human.hp,elf.hp);assert.ok(advanced.hp>elf.hp);assert.ok(advanced.damage>elf.damage);assert.ok(advanced.speed>=elf.speed);});
test("vassal assignment and leadership persist through save/load",()=>{const {state,stack,vassal}=setup();E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});const loaded=E.load(E.save(state)),v=loaded.vassals.find(x=>x.id===vassal.id),proxy=loaded.units.find(x=>x.vassalId===vassal.id),s=loaded.units.find(x=>x.id===stack.id);assert.equal(v.stackUnitId,stack.id);assert.equal(v.stackGroupId,stack.stackGroupId);assert.equal(v.leadsStack,true);assert.equal(proxy.stackLeader,true);assert.ok(s.vassalIds.includes(v.id));});
test("releasing a vassal clears stack membership and leader designation",()=>{const {state,stack,vassal}=setup();E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});E.releaseVassal(state,vassal.id);assert.ok(!stack.vassalIds?.includes(vassal.id));assert.equal(stack.vassalLeaderId,undefined);assert.equal(state.units.some(u=>u.vassalId===vassal.id),false);});
test("assigning a new vassal leader replaces the previous stack leader",()=>{const {state,stack,vassal}=setup(),second=E.createVassal(state,{name:"Second Leader",race:"dwarf",method:"recruitment",level:2,rank:"E"});E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});E.deployVassal(state,second.id,{unitId:stack.id,lead:true});assert.equal(state.vassals.find(v=>v.id===vassal.id).leadsStack,false);assert.equal(state.units.find(u=>u.vassalId===vassal.id).stackLeader,false);assert.equal(state.vassals.find(v=>v.id===second.id).leadsStack,true);assert.equal(stack.vassalLeaderId,second.id);});

test("vassal leadership and assignment survive a split, combat, regroup, and save/load cycle",()=>{
 const {state,stack,vassal}=setup();
 E.setUnitOrder(state,stack.id,"chase");
 E.deployVassal(state,vassal.id,{unitId:stack.id,lead:true});
 E.startCombat(state,"Vassal regroup integration",{partySize:2});
 const split=E.splitUnitStack(state,stack.id,1);
 const child=state.units.find(u=>u.id===split.id);
 const proxy=state.units.find(u=>u.vassalId===vassal.id);
 E.setUnitOrder(state,proxy.id,"recon");
 assert.equal(child.stackOrders,"recon");
 assert.equal(stack.stackOrders,"recon");
 state.combat.enemies.forEach(enemy=>{enemy.status="defeated";enemy.hp=0;});
 E.endBattle(state);
 assert.equal(child.status,"combined");
 assert.equal(stack.count,4);
 const loaded=E.load(E.save(state));
 const savedVassal=loaded.vassals.find(v=>v.id===vassal.id);
 const savedProxy=loaded.units.find(u=>u.vassalId===vassal.id);
 const savedStack=loaded.units.find(u=>u.id===stack.id);
 assert.equal(savedVassal.stackUnitId,stack.id);
 assert.equal(savedVassal.stackGroupId,stack.stackGroupId);
 assert.equal(savedVassal.leadsStack,true);
 assert.equal(savedProxy.orders,"recon");
 assert.equal(savedStack.stackOrders,"recon");
});

test("a summoned slime can be converted into one vassal without consuming the rest of its stack",()=>{
 const state=E.createInitialState({id:"slime-vassal-test",country:"Test",lat:0,lng:0});
 state.player.level=3;state.player.race="elf";state.player.raceChosen=true;
 const stack=E.summonUnit(state,"slime",3,{x:1,y:1},true);
 const v=E.makeSlimeVassal(state,stack.id);
 assert.equal(v.race,"slime");
 assert.equal(v.method,"elven_covenant");
 assert.equal(state.vassals.length,1);
 assert.equal(state.units.find(u=>u.id===stack.id).count,2);
 assert.equal(state.units.filter(u=>u.vassalId===v.id).length,1);
});
test("race selection is one-time and required before vassals unlock",()=>{
 const state=E.createInitialState({id:"race-lock-test",country:"Test",lat:0,lng:0});
 state.player.level=3;
 assert.throws(()=>E.createVassal(state,{name:"Blocked",race:"elf",method:"recruitment"}),/race at level 3/i);
 state.player.stats.Alchemy="C";
 E.changeDemonLordRace(state,"dwarf");
 assert.equal(state.player.raceChosen,true);
 assert.throws(()=>E.changeDemonLordRace(state,"elf"),/only be chosen once/i);
 assert.doesNotThrow(()=>E.createVassal(state,{name:"Allowed",race:"elf",method:"recruitment"}));
});

test("any active friendly summoned unit can be converted into a vassal",()=>{
 const state=E.createInitialState({id:"friendly-unit-vassal-test",country:"Test",lat:0,lng:0});
 state.player.level=3;state.player.stats.Knowledge="C";E.changeDemonLordRace(state,"elf");
 const stack=E.summonUnit(state,"slime",3,{x:1,y:1},true);
 const v=E.makeUnitVassal(state,stack.id);
 assert.equal(v.race,"slime");
 assert.equal(v.method,"elven_covenant");
 assert.equal(state.units.find(u=>u.id===stack.id).count,2);
 assert.equal(state.units.filter(u=>u.vassalId===v.id).length,1);
});
test("non-summoned or inactive units cannot be recruited as vassals",()=>{
 const state=E.createInitialState({id:"invalid-unit-vassal-test",country:"Test",lat:0,lng:0});
 state.player.level=3;state.player.stats.Knowledge="C";E.changeDemonLordRace(state,"elf");
 assert.throws(()=>E.makeUnitVassal(state,"missing-unit"),/active friendly summoned unit stack/i);
});
test("Demon Lord is not a qualifying race for vassalage",()=>{
 const state=E.createInitialState({id:"demon-lord-vassal-test",country:"Test",lat:0,lng:0});
 state.player.level=3;state.player.raceChosen=true;state.player.race="Demon Lord";
 assert.throws(()=>E.createVassal(state,{name:"Blocked",race:"elf",method:"recruitment"}),/qualifying.*race/i);
});
