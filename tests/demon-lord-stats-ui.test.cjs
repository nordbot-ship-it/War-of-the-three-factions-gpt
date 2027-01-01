const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dev = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
const index = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const system = fs.readFileSync(path.join(__dirname, "..", "SYSTEMS.md"), "utf8");
const statsStart = dev.indexOf("function stats(){");
const statsEnd = dev.indexOf("\nfunction isDwarfDemonLord", statsStart);
assert.ok(statsStart >= 0 && statsEnd > statsStart, "Stats renderer is present");
const stats = dev.slice(statsStart, statsEnd);

test("Demon Lord Stats page follows the supplied header and three-value summary structure", () => {
  for (const token of [
    "stats-character-header", "assets/creatures/demon_monarch.png",
    "stats-character-meta", "Total AP", "Total Territories", "Total Vassals",
    "Total Units", "stats-summary-territory", "Stats Allocation", "Level Up Requirements"
  ]) assert.ok(stats.includes(token), "Stats UI includes " + token);
  assert.match(stats, /p\.territoryCount/);
  assert.match(stats, /\(state\.vassals\|\|\[\]\)\.length/);
  assert.match(stats, /\(state\.units\|\|\[\]\)\.length/);
});

test("Stats Active Skills are sourced from the unlocked Demon Lord race-skill API only", () => {
  assert.match(stats, /GameDemonLordRaceSkills\?\.getUnlockedSkills\?\.\(p\)/);
  assert.match(stats, /skill\.kind==="active"/);
  assert.match(stats, /data-stats-skill=/);
  assert.match(stats, /statsHighlightedSkillId/);
  assert.match(stats, /id="selectStatsSkill"/);
  assert.doesNotMatch(stats, /Skill 1|Skill 20/);
  assert.match(dev, /Selected .* for UI slot .*combat assignment is not active yet/);
});

test("Stats slot selector contains only slots 1 through 8 and does not persist an assignment", () => {
  assert.match(stats, /id="statsSkillSlot"/);
  assert.match(stats, /Array\.from\(\{length:8\}/);
  assert.match(stats, /slot===statsSkillSlot/);
  assert.match(dev, /statsSkillSlot=1/);
  assert.doesNotMatch(dev, /stats\.skillSlots|player\.equippedSkills|player\.activeSkillSlots/);
  assert.match(system, /presentation-only selections/);
});

test("Change Equipment exposes the five correct slots and reads the real Vault inventory", () => {
  const gearStart = dev.indexOf("function statsEquipmentTarget()");
  const gearEnd = dev.indexOf("\nfunction statsGearRating", gearStart);
  const gear = dev.slice(gearStart, gearEnd);
  const editorStart = dev.indexOf("function statsEquipmentEditorMarkup()");
  const editorEnd = dev.indexOf("\nfunction stats(){", editorStart);
  const editor = dev.slice(editorStart, editorEnd);
  for (const [key,label] of [["weapon1","Weapon 1"],["weapon2","Weapon 2"],["helmet","Helmet"],["cuirass","Cuirass"],["greaves","Greaves"]]) {
    assert.ok(editor.includes(key), "equipment tab key " + key);
    assert.ok(editor.includes(label), "equipment tab label " + label);
  }
  assert.match(gear, /state\?\.inventory\?\.items/);
  assert.match(gear, /item\.kind==="armor"&&String\(item\.slot\|\|""\)===slot/);
  assert.match(gear, /\["weapon","staff"\]\.includes/);
  assert.match(editor, /data-equipment-tab=/);
  assert.match(editor, /id="closeEquipment"/);
  assert.match(editor, /id="equipSelectedGear"/);
});

test("Vault gear selector shows six tiles in a scrollable two-column list", () => {
  const editorStart = dev.indexOf("function statsEquipmentEditorMarkup()");
  const editorEnd = dev.indexOf("\nfunction stats(){", editorStart);
  const editor = dev.slice(editorStart, editorEnd);
  assert.match(dev, /\.stats-vault-grid-scroll\{max-height:312px[^}]*overflow-y:auto/s);
  assert.match(dev, /\.stats-vault-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(editor, /data-equipment-item=/);
  assert.match(editor, /Vault ×/);
  assert.match(editor, /Current Equipped Rating/);
  assert.match(editor, /Selected Item Rating/);
});

test("Equipment transfer uses the current equip API and returns the replaced item", () => {
  const equipStart = dev.indexOf("function statsEquipSelectedGear()");
  const equipEnd = dev.indexOf("\nfunction statsEquipmentEditorMarkup()", equipStart);
  assert.ok(equipStart >= 0 && equipEnd > equipStart);
  const equip = dev.slice(equipStart, equipEnd);
  assert.match(equip, /E\.equipGear\(target,slot,item\)/);
  assert.match(dev, /statsResolveVaultItem/);
  assert.doesNotMatch(equip, /delete item\.key|delete item\.catalogId/);
  assert.match(equip, /entry\.count=count-1/);
  assert.match(equip, /inventory\.splice\(selected\.index,1\)/);
  assert.match(equip, /state\.inventory\.items\.push\(\{\.\.\.previous/);
  assert.match(equip, /statsMakeInstanceId/);
  assert.match(equip, /previous=current\?\\{\\.\\.\\.current\\}:null/);
});
test("Existing stat investment, race choice, wound care, and level-up controls remain wired", () => {
  assert.match(stats, /data-invest-stat=/);
  assert.match(stats, /raceSelectionCard\(p\)/);
  assert.match(stats, /id="bandagePlayer"/);
  assert.match(stats, /id="potionHealWound"/);
  assert.match(stats, /id="levelUp"/);
  assert.match(dev, /E\.investDemonLordStat\(state,b\.dataset\.investStat,1\)/);
  assert.match(dev, /E\.changeDemonLordRace\(state,selectedDemonLordRace\)/);
  assert.match(dev, /E\.levelUp\(state\)/);
});

test("Embedded Stats page cache is refreshed for the new layout", () => {
  assert.match(index, /dev\.html\?v=vassal-subtabs-equipment-20270101-1/);
});
