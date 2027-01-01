const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const dev = fs.readFileSync(path.join(__dirname, "..", "dev.html"), "utf8");
const index = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const systems = fs.readFileSync(path.join(__dirname, "..", "SYSTEMS.md"), "utf8");
const vassalStart = dev.indexOf("function vassals(){");
const vassalEnd = dev.indexOf("\nfunction prisoners(){", vassalStart);
assert.ok(vassalStart >= 0 && vassalEnd > vassalStart);
const vassals = dev.slice(vassalStart, vassalEnd);
const gearStart = dev.indexOf("function statsEquipmentTarget()");
const gearEnd = dev.indexOf("\nfunction statsGearRating", gearStart);
assert.ok(gearStart >= 0 && gearEnd > gearStart);
const gearHelpers = dev.slice(gearStart, gearEnd);
const equipStart = dev.indexOf("function statsEquipSelectedGear()");
const equipEnd = dev.indexOf("\nfunction statsEquipmentEditorMarkup()", equipStart);
assert.ok(equipStart >= 0 && equipEnd > equipStart);
const equip = dev.slice(equipStart, equipEnd);

test("Vassals screen has Current Vassals and Recruitment subtabs, defaults to Current Vassals, and includes Close", () => {
  assert.match(dev, /vassalSubtab='current'/);
  assert.match(vassals, /data-vassal-subtab="current"/);
  assert.match(vassals, /data-vassal-subtab="recruitment"/);
  assert.match(vassals, /aria-selected=/);
  assert.match(vassals, /id="closeVassalsTab"/);
  assert.match(dev, /vassalSubtab='current';vassalRecruitSearch=''/);
  assert.match(dev, /tab='dungeon';message='';render\(\)/);
});

test("Recruitment is only the existing race-specific Vassal Process and search filters its candidates", () => {
  assert.match(vassals, /E\.vassalRecruitmentStatus\(state,u\)/);
  assert.match(vassals, /data-open-vassal-process=/);
  assert.match(vassals, /data-start-vassal-challenge=/);
  assert.match(vassals, /data-resume-vassal-challenge/);
  assert.match(vassals, /id="vassalRecruitSearch"/);
  assert.match(vassals, /visibleRecruitable=searchTerm\?recruitable\.filter/);
  assert.match(dev, /vassalRecruitSearch=vassalSearch\.value/);
  assert.doesNotMatch(vassals, /summonUnit|data-summon|purchaseCatalogItem|catalogItems/);
});

test("Every capable Current Vassal has Change Equipment; creatures with neither capability show disabled Unable to Equip", () => {
  assert.match(vassals, /statsVassalCanEquipAnything\(v\)/);
  assert.match(vassals, /data-vassal-change-equipment=/);
  assert.match(vassals, /class="vassal-unable-equip" disabled aria-disabled="true">Unable to Equip/);
  assert.match(gearHelpers, /E\.unitCanUseWeapons\(vassal\)\|\|vassal\.isHumanoid===true/);
});

test("Vassal gear categories respect existing capabilities and use the shared Vault", () => {
  assert.match(gearHelpers, /E\.unitCanUseWeapons\(target\)/);
  assert.match(gearHelpers, /target\.isHumanoid===true/);
  assert.match(gearHelpers, /state\?\.inventory\?\.items/);
  assert.match(gearHelpers, /\["weapon","staff"\]/);
  assert.match(gearHelpers, /item\.kind==="armor"/);
  assert.match(dev, /E\.equipGear\(target,slot,item\)/);
});

test("Vassal equipment editor reuses the exact player editor markup and five gear tabs", () => {
  const editorStart = dev.indexOf("function statsEquipmentEditorMarkup()");
  const editorEnd = dev.indexOf("\nfunction stats(){", editorStart);
  assert.ok(editorStart >= 0 && editorEnd > editorStart);
  const editor = dev.slice(editorStart, editorEnd);
  for (const label of ["Weapon 1","Weapon 2","Helmet","Cuirass","Greaves"]) assert.ok(editor.includes(label));
  for (const label of ["stats-equipment-editor","stats-vault-grid-scroll","stats-vault-grid","Current Equipped Rating","Selected Item Rating","id=\"equipSelectedGear\"","id=\"closeEquipment\""]) assert.ok(editor.includes(label));
  assert.match(dev, /\.stats-vault-grid-scroll\{max-height:312px[^}]*overflow-y:auto/s);
  assert.match(dev, /\.stats-vault-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("Equipping a vassal item changes the selected vassal and its existing deployed proxy, not the player", () => {
  assert.match(equip, /const target=statsEquipmentTarget\(\)/);
  assert.match(equip, /E\.equipGear\(target,slot,item\)/);
  assert.match(equip, /entry\.count=count-1/);
  assert.match(equip, /inventory\.splice\(selected\.index,1\)/);
  assert.match(equip, /state\.inventory\.items\.push\(\{\.\.\.previous/);
  assert.match(equip, /statsEquipmentTargetType==="vassal"/);
  assert.match(equip, /state\.units\|\|\[\]\)\.find\(unit=>String\(unit\.vassalId/);
  assert.match(equip, /proxy\.equipment=JSON\.parse\(JSON\.stringify\(target\.equipment\|\|\{\}\)\)/);
  assert.doesNotMatch(equip, /E\.equipGear\(state\.player/);
});

test("Opening and closing vassal equipment resets the selected target safely and refreshes embedded UI cache", () => {
  assert.match(dev, /data-vassal-change-equipment/);
  assert.match(dev, /statsEquipmentTargetType='vassal';statsEquipmentTargetId=vassal\.id/);
  assert.match(dev, /statsEquipmentTargetType='player';statsEquipmentTargetId='player'/);
  assert.match(index, /dev\.html\?v=vassal-subtabs-equipment-20270101-1/);
});

test("Documentation records Vassal Process-only Recruitment and shared-Vault vassal equipment", () => {
  assert.match(systems, /Current Vassals/);
  assert.match(systems, /Recruitment/);
  assert.match(systems, /Vassal Process/);
  assert.match(systems, /shared Vault/);
});
