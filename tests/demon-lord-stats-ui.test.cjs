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
const captureStart = dev.indexOf("function statsUniqueCaptureCount(){");
const captureEnd = dev.indexOf("\nfunction stats(){", captureStart);
assert.ok(captureStart >= 0 && captureEnd > captureStart, "Unique capture counter helper is present");
const captureCounter = dev.slice(captureStart, captureEnd);
const styleStart = dev.indexOf("/* Demon Lord Stats redesign and Vault equipment selector */");
const styleEnd = dev.indexOf("/* Vassals:", styleStart);
assert.ok(styleStart >= 0 && styleEnd > styleStart, "Stats styles are present");
const styles = dev.slice(styleStart, styleEnd);

test("Stats header and summary use rounded neutral tiles, not red annotation outlines", () => {
  for (const token of [
    "stats-character-header", "assets/creatures/demon_monarch.png",
    "stats-character-meta", "Total AP", "Total Territories", "Total Vassals",
    "Total Units", "stats-summary-territory", "Stats Allocation", "Level Up Requirements"
  ]) assert.ok(stats.includes(token), "Stats UI includes " + token);
  assert.match(styles, /\.stats-character-meta>div\{[^}]*border:1px solid #[0-9a-f]{6}[^}]*border-radius:9px/i);
  assert.match(styles, /\.stats-summary-territory \.stat\{[^}]*border:1px solid #[0-9a-f]{6}[^}]*border-radius:10px/i);
  assert.doesNotMatch(styles, /#c51e2c|#70232b/);
});


test("Territory, Vassal, and unit summary tiles use compact vertical spacing on desktop and mobile", () => {
  assert.match(styles, /\.stats-summary-territory \.stat\{min-height:0;padding:6px 8px;[^}]*gap:3px/);
  assert.match(styles, /\.stats-summary-territory \.stat\{min-height:0;padding:5px 4px;gap:3px/);
  assert.doesNotMatch(styles, /stats-summary-territory \.stat\{min-height:(68|60)px/);
});

test("Stars below the player name reflect actual earned Veterancy stars out of ten", () => {
  assert.match(stats, /E\.getVeterancySummary\(p\)/);
  assert.match(stats, /Number\(veterancy\.stars\)/);
  assert.match(stats, /length:10/);
  assert.match(stats, /index<veterancyStars\?'★':'☆'/);
  assert.match(stats, /aria-label="'\+veterancyStars\+' of 10 Veterancy stars"/);
  assert.match(styles, /\.stats-character-stars \.earned/);
  assert.match(styles, /\.stats-character-stars \.unearned/);
  assert.doesNotMatch(stats, /Array\.from\(\{length:10\},\(\)=>" <span>★<\/span>"\)/);
});

test("Race selection is rendered only while the player has not selected a race", () => {
  assert.match(stats, /p\.level>=3&&!p\.raceChosen\?raceSelectionCard\(p\):""/);
  assert.match(dev, /E\.changeDemonLordRace\(state,selectedDemonLordRace\)/);
});

test("Wounds and Development controls are absent from the Stats page", () => {
  assert.doesNotMatch(stats, /Wounds|bandagePlayer|potionHealWound|Development controls|testXP|testKills|testPlayerKills/);
  assert.match(dev, /id="debugNamedVeterancy"/);
});

test("Level Up is accompanied by the four real progression and capture counters", () => {
  for (const label of ["Demon Lord Kills", "Human Kills", "Vassal Kills", "Total Units Captured"]) {
    assert.ok(stats.includes(label), "Missing counter " + label);
  }
  assert.match(stats, /career\.demonLordKills/);
  assert.match(stats, /p\.kills\.players/);
  assert.match(stats, /career\.vassalKills/);
  assert.match(stats, /statsUniqueCaptureCount\(\)/);
  assert.match(stats, /stats-level-up-layout/);
  assert.match(stats, /stats-progression-counters/);
  assert.match(stats, /id="levelUp"/);
  assert.ok(stats.lastIndexOf("levelUpSection") > stats.indexOf("stats-lower-panels"), "Rendered Level Up requirements and counters follow the skills/equipment panels.");
  assert.match(captureCounter, /state\?\.prisonerHistory/);
  assert.match(captureCounter, /state\?\.prisoners/);
  assert.match(captureCounter, /state\?\.combat\?\.temporaryCaptives/);
  assert.match(captureCounter, /new Set\(\)/);
  assert.match(captureCounter, /capturedFromId\|\|capture\?\.character\?\.id\|\|capture\?\.snapshot\?\.id/);
  assert.match(styles, /\.stats-level-up-layout\{display:grid/);
  assert.match(styles, /\.stats-progression-counters\{display:grid;grid-template-columns:repeat\(2/);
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
  assert.match(styles, /\.stats-vault-grid-scroll\{max-height:312px[^}]*overflow-y:auto/s);
  assert.match(styles, /\.stats-vault-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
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
  assert.ok(equip.includes("previous=current?{...current}:null"));
});

test("Equipment editor uses the game's dark rounded button and card styling", () => {
  assert.match(styles, /\.stats-vault-tile\{[^}]*border:1px solid #[0-9a-f]{6}[^}]*border-radius:9px[^}]*background:#222/i);
  assert.match(styles, /\.stats-equipment-item-detail,\.stats-equipment-rating\{[^}]*border:1px solid #[0-9a-f]{6}[^}]*border-radius:9px/i);
  assert.match(styles, /\.stats-equipment-details>button\{[^}]*border:1px solid #[0-9a-f]{6}[^}]*border-radius:9px[^}]*background:#332d20/i);
  assert.doesNotMatch(styles, /border:3px solid #eee|border:3px solid #fff|border-radius:0;background:#191919;color:#f5f5f5/);
});

test("Stats layout reflows the progression panel and metric tiles on mobile", () => {
  assert.match(styles, /@media\(max-width:620px\)[\s\S]*?\.stats-level-up-layout\{grid-template-columns:1fr\}/);
  assert.match(styles, /\.stats-progression-counters\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(styles, /\.stats-lower-panels\{grid-template-columns:1fr\}/);
});

test("Stat investment, race choice and level-up actions remain wired", () => {
  assert.match(stats, /data-invest-stat=/);
  assert.match(stats, /id="levelUp"/);
  assert.match(dev, /E\.investDemonLordStat\(state,b\.dataset\.investStat,1\)/);
  assert.match(dev, /E\.changeDemonLordRace\(state,selectedDemonLordRace\)/);
  assert.match(dev, /E\.levelUp\(state\)/);
});

test("Embedded Stats page cache is refreshed for the corrected reference layout", () => {
  assert.match(index, /dev\.html\?v=vassal-subtabs-equipment-20270101-1-stats-reference-corrections-20270101-1-vassal-reference-layout-20270101-1/);
});
