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
  assert.match(dev, /vassalSubtab='current',vassalRecruitSearch='',vassalRecruitSelectedId=''/);
  assert.match(dev, /tab='dungeon';message='';render\(\)/);
});

test("Recruitment uses one Vassalize entry action for every method and paused Dragon resume", () => {
  assert.match(vassals, /data-vassal-candidate=/);
  assert.match(vassals, /data-vassalize-selected/);
  assert.doesNotMatch(vassals, /data-resume-vassal-challenge|data-start-vassal-challenge|data-start-dwarven-bout/);
  assert.match(vassals, /id="vassalRecruitSearch"/);
  assert.match(vassals, /visibleRecruitable=searchTerm\?recruitable\.filter/);
  assert.match(vassals, /candidateSources=\[\.\.\.friendly,\.\.\.captured/);
  assert.match(dev, /vassalRecruitSearch=vassalSearch\.value/);
  assert.match(dev, /vassalRecruitSelectedId=button\.dataset\.vassalCandidate/);
  assert.match(dev, /data-vassalize-selected/);
  assert.match(dev, /E\.resumeVassalChallenge\(state\)/);
  assert.match(dev, /vassalProcessTargetId=String\(target\.id\)/);
  assert.match(dev, /data-start-vassal-challenge/);
  assert.match(dev, /data-start-dwarven-bout/);
  assert.match(dev, /dwarvenCeremonyComplete:vassalDwarvenCeremonyCompleteTargetId===targetId/);
  assert.doesNotMatch(dev, /data-prisoner-vassal|data-make-unit-vassal|data-resume-vassal-challenge|E\.makeUnitVassal\(state/);
  assert.match(dev, /Broken-Will prisoner available in Vassals/);
  assert.doesNotMatch(vassals, /summonUnit|data-summon|purchaseCatalogItem|catalogItems/);
});

test("Current Vassals uses exactly the five reference information lines and right-side controls", () => {
  const detailsStart = vassals.indexOf('class="vassal-current-details"');
  const detailsEnd = vassals.indexOf('</div><div class="vassal-row-actions">', detailsStart);
  assert.ok(detailsStart >= 0 && detailsEnd > detailsStart);
  const details = vassals.slice(detailsStart, detailsEnd);
  for (const token of ["v.name", "hybridDisplayName||v.race", "HP ", "DMG ", "SPD ", "statSummary", "Evolution milestones:"]) {
    assert.ok(details.includes(token), "Missing Current Vassals detail " + token);
  }
  assert.doesNotMatch(details, /SP |XP |Trust|Bond|to next level|Elven Covenant|Beast Sympathy|Throne Room|deployment/i);
  assert.doesNotMatch(vassals, /Current Vassals<\/h3>/);
  assert.match(vassals, /class="listitem vassal-current-row"><div class="vassal-current-details"/);
  assert.match(vassals, /class="vassal-row-actions"/);
  assert.match(vassals, /class="vassal-deployment-controls"/);
  assert.match(dev, /\.vassal-current-row\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(310px,365px\)/);
  assert.match(dev, /\.vassal-deployment-controls\{grid-column:2;grid-row:2/);
});

test("Recruitment tiles display only name, rank, level, and existing Veterancy with reference styling", () => {
  const tileStart = vassals.indexOf("const recruitmentTiles=");
  const tileEnd = vassals.indexOf("const recruitmentCard=", tileStart);
  assert.ok(tileStart >= 0 && tileEnd > tileStart);
  const tileBuilder = vassals.slice(tileStart, tileEnd);
  assert.match(tileBuilder, /veterancyRecord\?\.stars\?\?u\.veterancyStars\?\?u\.veterancyLevel/);
  assert.match(tileBuilder, /Veterancy '\+veterancyStars\+'\/10/);
  assert.match(tileBuilder, /u\.count>1/);
  assert.doesNotMatch(tileBuilder, /u\.race|u\.status|req\.reason|Captured|Allied|eligibility|eligible reason/i);
  assert.match(dev, /\.vassal-candidate-grid\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\);grid-auto-rows:minmax\(76px,auto\);gap:8px;max-height:244px;overflow-y:auto/);
  assert.match(dev, /\.vassal-recruitment-layout\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(145px,180px\)/);
  assert.match(dev, /\.vassal-recruit-actions\{display:flex;flex-direction:column/);
  assert.match(dev, /\.vassal-search-input\{display:block;width:100%/);
  assert.match(dev, /\.vassal-candidate-tile\.selected\{border:2px solid #[0-9a-f]{6};background:/i);
  assert.doesNotMatch(dev, /border:3px solid #e6e6e6|border-radius:0;background:#171717/);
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
  assert.match(index, /dev\.html\?v=multi-system-fixes-20270102-2/);
});

test("Documentation records Vassal Process-only Recruitment and shared-Vault vassal equipment", () => {
  assert.match(systems, /Current Vassals/);
  assert.match(systems, /Recruitment/);
  assert.match(systems, /Vassal Process/);
  assert.match(systems, /shared Vault/);
});

test("Armor equipment passes canonical lowercase slot keys and reads legacy title-case saves", () => {
  assert.match(equip, /else slot=tabKey/);
  assert.match(gearHelpers, /equipment\[tabKey\]\|\|equipment\[slot\]/);
  assert.match(dev, /E\.equipGear\(target,slot,item\)/);
});

test("Dwarf Recruitment can open the existing Drinking Bout and returns through Vassalize for final confirmation", () => {
  assert.match(vassals, /canVassalize=!!selectedRecruitCandidate&&!state\.combat\?\.active/);
  assert.match(dev, /const canProceed=dwarf\?!!target\.unitKey&&!capacityReached/);
  assert.match(dev, /ceremonyComplete\?'<button type="button" data-confirm-vassal-process=/);
  assert.match(dev, /vassalDwarvenCeremonyCompleteTargetId=String\(ceremony\.unitId\)/);
  assert.match(dev, /dwarvenCeremonyComplete:vassalDwarvenCeremonyCompleteTargetId===targetId/);
  assert.doesNotMatch(dev, /E\.makeUnitVassal\(state/);
});
