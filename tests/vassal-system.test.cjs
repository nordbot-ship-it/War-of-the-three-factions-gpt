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
  assert.deepEqual(s.vassals.find(v => v.id === vassal.id).subjectUnitIds, []);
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
