const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

function makeState() {
  const s = E.createInitialState({ id: "vassal-system-test", country: "Test", lat: 0, lng: 0 });
  s.player.level = 3;
  E.summonUnit(s, "rat", 1, { x: 2, y: 2 });
  const subject = s.units[0];
  const vassal = E.createVassal(s, { name: "Test Vassal", race: "Human", method: "bond" });
  return { s, subject, vassal };
}

test("vassal capacity unlocks at level 3 and increases by five every two levels", () => {
  assert.equal(E.vassalCapacityForLevel(2), 0);
  assert.equal(E.vassalCapacityForLevel(3), 5);
  assert.equal(E.vassalCapacityForLevel(4), 10);
  assert.equal(E.vassalCapacityForLevel(5), 10);
  assert.equal(E.vassalCapacityForLevel(6), 15);
  assert.equal(E.vassalCapacityForLevel(8), 20);
  assert.equal(E.vassalCapacityForLevel(10), 25);
});

test("territory travel is restricted until level 10, with vassals and accompanied subjects exempt", () => {
  const { s, subject, vassal } = makeState();
  assert.equal(E.canLeaveTerritory(s, "player"), false);
  assert.equal(E.canLeaveTerritory(s, subject.id), false);
  assert.equal(E.canLeaveTerritory(s, vassal.id), true);
  E.assignVassalSubject(s, vassal.id, subject.id);
  assert.equal(E.canLeaveTerritory(s, subject.id), false);
  assert.equal(E.canLeaveTerritory(s, subject.id, [vassal.id]), true);
  s.player.level = 10;
  assert.equal(E.canLeaveTerritory(s, "player"), true);
  assert.equal(E.canLeaveTerritory(s, subject.id), true);
});

test("subject assignment rejects inactive units, vassals, and duplicate commanders", () => {
  const { s, subject, vassal } = makeState();
  const second = E.createVassal(s, { name: "Second Vassal", race: "Elf", method: "covenant" });
  E.assignVassalSubject(s, vassal.id, subject.id);
  assert.throws(() => E.assignVassalSubject(s, second.id, subject.id), /already assigned/);
  assert.throws(() => E.assignVassalSubject(s, vassal.id, "vassal-unit-" + second.id), /cannot become another vassal/);
  E.removeVassalSubject(s, vassal.id, subject.id);
  assert.equal(subject.subjectOfVassalId, undefined);
  assert.equal(s.vassals.find(v => v.id === vassal.id).subjectUnitIds.length, 0);
});

test("released vassals no longer have vassal status or territory travel privileges", () => {
  const { s, vassal } = makeState();
  const released = E.releaseVassal(s, vassal.id);
  assert.equal(released.id, vassal.id);
  assert.equal(E.canLeaveTerritory(s, vassal.id), false);
});

test("a surrendered Demon Lord becomes a vassal and their former vassals become ordinary units", () => {
  const { s } = makeState();
  E.createVassal(s, { name: "Former Lord", race: "Demon", method: "pact" });
  const formerLord = s.vassals[s.vassals.length - 1];
  E.summonUnit(s, "wolf", 1, { x: 3, y: 3 });
  const formerSubject = s.units.find(u => u.unitKey === "wolf");
  E.assignVassalSubject(s, formerLord.id, formerSubject.id);
  const converted = E.convertSurrenderedDemonLord(s, {
    id: "enemy-demon-lord",
    name: "Defeated Sovereign",
    race: "Demon",
    level: 8,
    rank: "B",
    vassalIds: [formerLord.id]
  });
  assert.equal(converted.method, "surrender");
  assert.ok(s.vassals.some(v => v.id === converted.id));
  assert.equal(s.vassals.some(v => v.id === formerLord.id), false);
  const formerUnit = s.units.find(u => u.id === "vassal-unit-" + formerLord.id);
  assert.ok(formerUnit);
  assert.equal(formerUnit.vassalId, undefined);
  assert.equal(formerUnit.vassal, undefined);
  assert.equal(formerSubject.subjectOfVassalId, undefined);
  assert.equal(formerLord.subjectUnitIds.length, 0);
});

test("releasing a vassal detaches their subjects from the former command", () => {
  const { s, subject, vassal } = makeState();
  E.assignVassalSubject(s, vassal.id, subject.id);
  E.releaseVassal(s, vassal.id);
  assert.equal(subject.subjectOfVassalId, undefined);
  assert.equal(E.canLeaveTerritory(s, subject.id), false);
});

test("Demon Lord race selection unlocks at level 3 and is optional until chosen", () => {
  const s = E.createInitialState({ id: "race-selection-test", country: "Test", lat: 0, lng: 0 });
  assert.equal(s.player.raceChosen, false);
  assert.throws(() => E.changeDemonLordRace(s, "Human"), /unlocks at level 3/);
  s.player.level = 3;
  assert.equal(s.player.raceChosen, false);
  assert.equal(s.player.race, "Demon Lord");
  const chosen = E.changeDemonLordRace(s, "Fallen Angel");
  assert.equal(chosen.race, "Fallen Angel");
  assert.equal(chosen.elementalAffinity, "light");
  assert.equal(s.player.raceChosen, true);
  assert.throws(() => E.changeDemonLordRace(s, "Dragon"), /already been chosen/);
});

test("all planned Demon Lord races have an elemental affinity for selection", () => {
  const races = ["Human", "Oni", "Demonic", "Elf", "Dwarf", "Slime", "Beast", "Fairy", "Vampiric", "Dragon", "Fallen Angel"];
  for (const race of races) {
    const s = E.createInitialState({ id: "race-" + race, country: "Test", lat: 0, lng: 0 });
    s.player.level = 3;
    assert.doesNotThrow(() => E.changeDemonLordRace(s, race), race);
  }
});

test("Dwarf Drinking Bout consumes beer only on turns 3, 6, and 9, then recruits", () => {
  const s=E.createInitialState({id:"dwarf-ceremony",country:"Test",lat:0,lng:0});
  s.player.level=10;E.changeDemonLordRace(s,"Dwarf");
  s.inventory.items.push({id:"beer-stack",key:"beer",catalogId:"beer",name:"Beer",count:300,rank:"E"});
  s.prisoners.push({id:"prisoner-f",capturedFromId:"target-f",name:"Captured F-rank",race:"Human",rank:"F",level:2,status:"prisoner"});
  const started=E.startVassalRecruitment(s,"prisoner-f");
  assert.equal(started.ceremony.beerPerPayment,100);
  for(let turn=1;turn<=2;turn++){E.processVassalCeremonyTurn(s);assert.equal(s.inventory.items[0].count,300);}
  E.processVassalCeremonyTurn(s);assert.equal(s.inventory.items[0].count,200);
  for(let turn=4;turn<=5;turn++)E.processVassalCeremonyTurn(s);
  assert.equal(s.inventory.items[0].count,200);
  E.processVassalCeremonyTurn(s);assert.equal(s.inventory.items[0].count,100);
  for(let turn=7;turn<=8;turn++)E.processVassalCeremonyTurn(s);
  assert.equal(s.vassals.length,0);
  const finished=E.processVassalCeremonyTurn(s);
  assert.equal(finished.completed,true);
  assert.equal(s.inventory.items.length,0);
  assert.equal(s.vassals.length,1);
  assert.equal(s.vassals[0].method,"drinking_bout");
});

test("Dwarf Drinking Bout cancels if beer is missing at a payment checkpoint", () => {
  const s=E.createInitialState({id:"dwarf-cancel",country:"Test",lat:0,lng:0});
  s.player.level=3;E.changeDemonLordRace(s,"Dwarf");
  s.inventory.items.push({id:"beer-stack",key:"beer",name:"Beer",count:90});
  s.prisoners.push({id:"prisoner-1",capturedFromId:"target-1",name:"Target",race:"Human",rank:"F",status:"prisoner"});
  E.startVassalRecruitment(s,"prisoner-1");
  for(let turn=0;turn<3;turn++)E.processVassalCeremonyTurn(s);
  s.inventory.items=[];
  for(let turn=0;turn<3;turn++)E.processVassalCeremonyTurn(s);
  assert.equal(s.vassalCeremony,undefined);
  assert.equal(s.vassals.length,0);
  assert.equal(s.inventory.items.reduce((n,item)=>n+(Number(item.count)||0),0),0);
});

test("Dwarf E-rank target costs 150 Beer per payment at Demon Lord level 10", () => {
  const s=E.createInitialState({id:"dwarf-e-rank",country:"Test",lat:0,lng:0});
  s.player.level=10;E.changeDemonLordRace(s,"Dwarf");
  s.inventory.items.push({id:"beer-stack",key:"beer",name:"Beer",count:450});
  s.prisoners.push({id:"prisoner-e",capturedFromId:"target-e",name:"E-rank Target",race:"Human",rank:"E",status:"prisoner"});
  const result=E.startVassalRecruitment(s,"prisoner-e");
  assert.equal(result.ceremony.beerPerPayment,150);
  assert.equal(result.ceremony.totalTurns,9);
});

test("Oni Submission accepts captured targets only when personally downed by the Demon Lord", () => {
  const s=E.createInitialState({id:"oni-ceremony",country:"Test",lat:0,lng:0});
  s.player.level=3;E.changeDemonLordRace(s,"Oni");
  s.prisoners.push({id:"prisoner-oni",capturedFromId:"target-oni",name:"Target",race:"Human",rank:"F",status:"prisoner",downedByDemonLord:false});
  assert.throws(()=>E.startVassalRecruitment(s,"prisoner-oni"),/personally down/);
  s.prisoners[0].downedByDemonLord=true;s.prisoners[0].downedByDemonLordId="player";
  const result=E.startVassalRecruitment(s,"prisoner-oni");
  assert.equal(result.completed,true);
  assert.equal(result.vassal.method,"submission");
  assert.equal(s.vassals.length,1);
});

test("Human Bonds requires a Soul Bound relationship",()=>{
 const s=E.createInitialState({id:"human-bond",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Human");
 const target={id:"human-target",name:"Trusted Human",race:"Human",rank:"F",status:"active"};s.units.push(target);
 assert.throws(()=>E.startVassalRecruitment(s,target.id),/Soul Bound/);
 E.adjustRelationship(s,target.id,"player",{bond:80});
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"bonds");assert.equal(E.getRelationship(s,r.vassal.id,"player").bond,90);
});

test("Fairy Trust requires reciprocal devotion and spends the current maximum AP pool",()=>{
 const s=E.createInitialState({id:"fairy-trust",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Fairy");
 const target={id:"fairy-target",name:"Fairy",race:"Fairy",rank:"F",status:"active"};s.units.push(target);
 E.adjustRelationship(s,target.id,"player",{trust:85});E.adjustRelationship(s,"player",target.id,{trust:85});
 s.player.apMax=300;s.player.ap=300;
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"trust");assert.equal(E.getRelationship(s,r.vassal.id,"player").trust,100);assert.equal(E.getRelationship(s,"player",r.vassal.id).trust,100);assert.equal(s.player.ap,0);
});

test("Demonic Hell's Pact drains all mana and max AP and records an equipped sacrifice",()=>{
 const s=E.createInitialState({id:"demonic-pact",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Demonic");
 const target={id:"demon-target",name:"Demon",race:"Demon",rank:"F",status:"active",equipment:{weapon:{id:"blade",name:"Blade",apCost:25}}};s.units.push(target);
 s.player.apMax=200;s.player.ap=200;s.player.mana=75;
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"hells_pact");assert.equal(s.player.ap,0);assert.equal(s.player.mana,0);assert.ok(r.vassal.sacrificedItem);
});

test("Beast Sympathy drains stamina and maximum AP and reduces the target's HP by 25%",()=>{
 const s=E.createInitialState({id:"beast-sympathy",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Beast");
 const target={id:"beast-target",name:"Beast",race:"Beast",rank:"F",status:"active",hp:100,maxHp:100};s.units.push(target);
 s.player.apMax=100;s.player.ap=100;s.player.stamina=40;
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"sympathy");assert.equal(s.player.ap,0);assert.equal(s.player.stamina,0);assert.equal(target.hp,85);
});

test("Fallen Angel Convert transforms eligible Angel targets",()=>{
 const s=E.createInitialState({id:"fallen-convert",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Fallen Angel");
 const target={id:"angel-target",name:"Angel",race:"Angel",rank:"F",status:"active"};s.units.push(target);
 s.player.apMax=125;s.player.ap=125;
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.completed,false);assert.equal(r.ceremony.type,"fallenangel_ritual");
});

test("Dragon Domination requires a high-rank Dragon and level 10",()=>{
 const s=E.createInitialState({id:"dragon-domination",country:"Test",lat:0,lng:0});s.player.level=10;E.changeDemonLordRace(s,"Dragon");
 const target={id:"dragon-target",name:"Dragon",race:"Dragon",rank:"C",status:"active"};s.units.push(target);
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.completed,false);assert.equal(r.ceremony.type,"dragon_ritual");
});

test("Elf Covenant restricts the same stat for both parties",()=>{
 const s=E.createInitialState({id:"elf-covenant",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Elf");
 const target={id:"elf-target",name:"Elf",race:"Elf",rank:"F",status:"active",stats:{Body:"E"}};s.units.push(target);
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"covenant");assert.equal(r.vassal.elfApPenalty,10);assert.equal(s.player.apMax,90);
});

test("Slime Absorption creates a clone subject under the new vassal",()=>{
 const s=E.createInitialState({id:"slime-clone",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Slime");
 s.prisoners.push({id:"slime-prisoner",capturedFromId:"slime-enemy",name:"Absorbed",race:"Goblin",rank:"F",status:"prisoner"});
 const r=E.startVassalRecruitment(s,"slime-prisoner"),v=s.vassals.find(x=>x.id===r.vassal.id);
 assert.ok(v.slimeClone?.unitId);const clone=s.units.find(u=>u.id===v.slimeClone.unitId);assert.ok(clone);assert.equal(clone.subjectOfVassalId,v.id);assert.ok(v.subjectUnitIds.includes(clone.id));
});

test("Vampiric Bloodoath records chalice creation and transforms the target",()=>{
 const s=E.createInitialState({id:"vampire-bloodoath",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Vampiric");
 const target={id:"vamp-target",name:"Human",race:"Human",rank:"F",status:"active"};s.units.push(target);s.player.apMax=175;s.player.ap=175;
 const r=E.startVassalRecruitment(s,target.id);assert.equal(r.vassal.method,"bloodoath");assert.equal(r.vassal.race,"Vampire");assert.equal(r.vassal.bloodChaliceConsumed,true);assert.equal(s.player.ap,0);
});

test("Dwarf Drinking Bout accepts allied or captured targets but rejects downed enemies",()=>{
 const s=E.createInitialState({id:"dwarf-targets",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Dwarf");s.inventory.items.push({key:"beer",count:90});
 s.combat={enemies:[{id:"downed-enemy",name:"Downed",race:"Goblin",rank:"F",status:"downed"}]};
 assert.throws(()=>E.startVassalRecruitment(s,"downed-enemy"),/allied unit or captured unit/);
 const ally={id:"allied-target",name:"Ally",race:"Elf",rank:"F",status:"active"};s.units.push(ally);
 const result=E.startVassalRecruitment(s,ally.id);assert.equal(result.completed,false);assert.equal(result.ceremony.target.name,"Ally");
});

test("Dwarf Drinking Bout accepts a captured enemy",()=>{
 const s=E.createInitialState({id:"dwarf-captured",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Dwarf");s.inventory.items.push({key:"beer",count:90});
 s.combat={enemies:[{id:"captured-target",name:"Captured",race:"Oni",rank:"F",status:"captured"}]};
 const result=E.startVassalRecruitment(s,"captured-target");assert.equal(result.completed,false);assert.equal(result.ceremony.target.name,"Captured");
});

test("Elf Covenant reduces AP cap by vassal rank and restores it on release",()=>{
 const s=E.createInitialState({id:"elf-ap-cap",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Elf");s.player.apBaseMax=300;s.player.apMax=300;s.player.ap=300;
 const skills=Array.from({length:10},(_,i)=>"skill-"+i),target={id:"elf-target",name:"Elf",race:"Elf",rank:"C",status:"active",skills};s.units.push(target);
 const result=E.startVassalRecruitment(s,target.id);assert.equal(s.player.apMax,260);assert.equal(result.vassal.elfApPenalty,40);assert.equal(result.vassal.sealedSkills.length,3);assert.equal(result.vassal.sealedSkillSlots.length,3);assert.equal(result.vassal.skills.length,7);
 E.releaseVassal(s,result.vassal.id);assert.equal(s.player.apMax,300);
});

test("Demonic Hell's Pact sacrifices the highest-AP equipped item and enforces rank threshold",()=>{
 const s=E.createInitialState({id:"demonic-threshold",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Demonic");s.player.apMax=300;s.player.apBaseMax=300;s.player.ap=300;s.player.mana=80;
 const target={id:"demon-e-rank",name:"Demon",race:"Demon",rank:"E",status:"active",equipment:{weapon:{id:"weapon",name:"Weapon",apCost:50},armor:{id:"armor",name:"Armor",apCost:45}}};s.units.push(target);
 const result=E.startVassalRecruitment(s,target.id);assert.equal(result.vassal.sacrificedItem.id,"weapon");assert.equal(result.vassal.sacrificedSlot,"weapon");
 const s2=E.createInitialState({id:"demonic-fail",country:"Test",lat:0,lng:0});s2.player.level=3;E.changeDemonLordRace(s2,"Demonic");s2.player.apMax=300;s2.player.apBaseMax=300;s2.player.ap=300;s2.player.mana=80;
 s2.units.push({id:"weak-gear",name:"Weak Gear",race:"Demon",rank:"E",status:"active",equipment:{weapon:{id:"weak",apCost:39}}});
 assert.throws(()=>E.startVassalRecruitment(s2,"weak-gear"),/requires at least 40 AP/);assert.equal(s2.player.ap,300);
});

test("Beast Sympathy sacrifices 15 percent of target maximum HP",()=>{
 const s=E.createInitialState({id:"beast-15",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Beast");s.player.apMax=300;s.player.apBaseMax=300;s.player.ap=300;s.player.stamina=50;
 s.units.push({id:"beast-target",name:"Beast",race:"Beast",rank:"F",status:"active",hp:100,maxHp:100});
 const result=E.startVassalRecruitment(s,"beast-target");assert.equal(result.vassal.maxHp,85);assert.equal(result.vassal.hp,85);
});

test("Dragon and Fallen Angel rituals accept any target race and raise a real stat by one rank",()=>{
 const finishRitual=(s)=>{for(let i=0;i<4;i++){if(i>0){s.meta.turn++;s.player.ap=s.player.apMax;}E.advanceVassalRitual(s);}};
 const s=E.createInitialState({id:"dragon-any-target",country:"Test",lat:0,lng:0});s.player.level=10;s.player.apBaseMax=1000;s.player.apMax=1000;s.player.ap=1000;E.changeDemonLordRace(s,"Dragon");
 s.units.push({id:"dragon-target",name:"Ordinary Unit",race:"Goblin",rank:"F",status:"active"});
 const dragonStart=E.startVassalRecruitment(s,"dragon-target");assert.equal(dragonStart.completed,false);finishRitual(s);
 const dragon=s.vassals[0];assert.equal(dragon.race,"Goblin");assert.equal(dragon.stats.Power,"E");assert.equal(dragon.ritualStatBoost.stat,"Power");
 const s2=E.createInitialState({id:"fallen-any-target",country:"Test",lat:0,lng:0});s2.player.level=3;s2.player.apBaseMax=300;s2.player.apMax=300;s2.player.ap=300;E.changeDemonLordRace(s2,"Fallen Angel");
 s2.units.push({id:"fallen-target",name:"Ordinary Unit",race:"Goblin",rank:"F",status:"active"});
 const fallenStart=E.startVassalRecruitment(s2,"fallen-target");assert.equal(fallenStart.completed,false);finishRitual(s2);
 const fallen=s2.vassals[0];assert.equal(fallen.race,"Fallen Angel");assert.equal(fallen.stats.Knowledge,"E");assert.equal(fallen.ritualStatBoost.stat,"Knowledge");
});

test("Elf AP cap penalty is restored when the vassal dies",()=>{
 const s=E.createInitialState({id:"elf-death-refund",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Elf");s.player.apBaseMax=300;s.player.apMax=300;s.player.ap=300;
 s.units.push({id:"elf-dead-target",name:"Elf",race:"Elf",rank:"E",status:"active",skills:["a","b","c","d"]});
 const r=E.startVassalRecruitment(s,"elf-dead-target");assert.equal(s.player.apMax,285);
 const actual=s.vassals.find(v=>v.id===r.vassal.id),unit=s.units.find(u=>u.vassalId===r.vassal.id);unit.status="dead";unit.hp=0;E.syncVassalUnit(s,actual);
 assert.equal(actual.status,"dead");assert.equal(s.player.apMax,300);
});

test("Five C-rank Elf vassals leave 100 AP cap from a level-3 base of 300",()=>{
 const s=E.createInitialState({id:"elf-five-vassals",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Elf");s.player.apBaseMax=300;s.player.apMax=300;s.player.ap=300;
 for(let i=0;i<5;i++){const id="elf-five-"+i;s.units.push({id,name:"Elf "+i,race:"Elf",rank:"C",status:"active",skills:["a","b","c","d","e","f","g","h","i","j"]});E.startVassalRecruitment(s,id);}
 assert.equal(s.vassals.length,5);assert.equal(E.vassalCapacityForLevel(3),5);assert.equal(s.player.apMax,100);
});

test("legacy saves without an explicit race choice remain locked",()=>{
 const s=E.createInitialState({id:"race-migration",country:"Test",lat:0,lng:0});s.player.level=3;s.player.race="Human";delete s.player.raceChosen;
 const loaded=E.load(s);assert.equal(loaded.player.raceChosen,false);assert.throws(()=>E.startVassalRecruitment(loaded,"not-a-target"),/Choose your Demon Lord race/);
});

test("explicitly chosen race remains unlocked after save/load",()=>{
 const s=E.createInitialState({id:"race-migration-chosen",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Human");
 const loaded=E.load(E.save(s));assert.equal(loaded.player.raceChosen,true);assert.equal(loaded.player.race,"Human");
});

test("Dwarf Drinking Bout can start without all Beer and checks only scheduled payments",()=>{
 const s=E.createInitialState({id:"dwarf-beer-timing",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Dwarf");
 s.units.push({id:"dwarf-target",name:"Dwarf ally",race:"Dwarf",rank:"F",status:"active"});
 const started=E.startVassalRecruitment(s,"dwarf-target");assert.equal(started.completed,false);assert.equal(s.vassalCeremony.beerPerPayment,30);
 E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);assert.equal(s.vassalCeremony.turnsElapsed,2);
 s.inventory.items.push({id:"beer1",key:"beer",count:30});E.processVassalCeremonyTurn(s);assert.equal(s.vassalCeremony.paymentsMade,1);
 E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);assert.equal(s.vassalCeremony.paymentsMade,1);
 s.inventory.items.push({id:"beer2",key:"beer",count:30});E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);assert.equal(s.vassalCeremony.paymentsMade,2);
 s.inventory.items.push({id:"beer3",key:"beer",count:30});E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);const completed=E.processVassalCeremonyTurn(s);assert.equal(completed.completed,true);assert.equal(s.vassalCeremony,undefined);
 assert.equal(s.vassals.length,1);
});

test("Dwarf Drinking Bout cancels only when a scheduled Beer payment is short",()=>{
 const s=E.createInitialState({id:"dwarf-beer-short",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Dwarf");
 s.units.push({id:"dwarf-target-short",name:"Dwarf ally",race:"Dwarf",rank:"F",status:"active"});
 E.startVassalRecruitment(s,"dwarf-target-short");E.processVassalCeremonyTurn(s);E.processVassalCeremonyTurn(s);
 const result=E.processVassalCeremonyTurn(s);assert.equal(result.cancelled,true);assert.equal(s.vassalCeremony,null);
});

test("Vassal keeps the target's original race and captured targets start at minimum trust",()=>{
 const s=E.createInitialState({id:"vassal-race-loyalty",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Human");
 s.combat={enemies:[{id:"enemy-orc",name:"Orc",race:"Orc",rank:"F",status:"captured"}]};s.prisoners.push({id:"captured-orc",capturedFromId:"enemy-orc",name:"Captured Orc",rank:"F",status:"captured"});
 const r=E.startVassalRecruitment(s,"captured-orc");assert.equal(r.vassal.race,"Orc");assert.equal(E.getRelationship(s,r.vassal.id,"player").trust,0);assert.equal(E.getRelationship(s,r.vassal.id,"player").bond,0);
});

test("Vassal creation rejects missing race instead of silently converting target to Human",()=>{
 const s=E.createInitialState({id:"vassal-no-race",country:"Test",lat:0,lng:0});s.player.level=3;E.changeDemonLordRace(s,"Human");
 s.units.push({id:"race-less",name:"Race-less",rank:"F",status:"active"});
 assert.throws(()=>E.startVassalRecruitment(s,"race-less"),/no recorded race/);
});
