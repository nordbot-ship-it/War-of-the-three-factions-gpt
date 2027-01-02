const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const devSource = read("dev.html");
const engineSource = read("engine.js");

test("TEST and combat character inspection no longer expose body-part inspection", () => {
  assert.doesNotMatch(devSource, /ConditionPanel|condition-panel|conditionPanel|combatCondition/);
  assert.doesNotMatch(devSource, /data-inspect-tab="body"|inspectDetailTab==='body'/);
  assert.doesNotMatch(devSource, /Character condition\. Select a body part to inspect it\./);
  assert.match(devSource, /data-inspect-tab="gear"/);
  assert.match(devSource, /data-inspect-tab="stats"/);
  assert.match(devSource, /data-inspect-tab="skills"/);
  assert.match(devSource, /function test\(\)/);
  for (const control of ["debugLevel10", "debugNamedRaid", "debugRevealIntel", "debugWipeIntel", "debugInfiniteAP"]) {
    assert.ok(devSource.includes(control), control + " TEST control must remain");
  }
});

test("the obsolete standalone creature inspection interface and support files are removed", () => {
  for (const relative of [
    "condition-panel.js",
    "condition-panel.css",
    "creature_test.html",
    "creature_inspect.js",
    "creature-inspector.js",
    "creature-inspector.css",
    "assets/creatures/creature_zones.js"
  ]) {
    assert.equal(fs.existsSync(path.join(root, relative)), false, relative + " must be deleted");
  }
});

test("live creature artwork remains available while obsolete inspection support is removed", () => {
  const directory = path.join(root, "assets", "creatures");
  const liveDemonLordArt = path.join(directory, "demon_monarch.png");
  assert.ok(fs.existsSync(liveDemonLordArt), "the live Demon Lord portrait asset must remain available");
  assert.ok(fs.statSync(liveDemonLordArt).size > 0, "the live Demon Lord portrait asset must not be empty");
  assert.ok(fs.existsSync(path.join(directory, "named_characters")),
    "named-character portraits remain in their canonical directory");
  assert.equal(fs.existsSync(path.join(directory, "creature_zones.js")), false,
    "obsolete body-part inspection metadata must remain removed");
});

test("all supplied named-character portrait assets remain present", () => {
  const directory = path.join(root, "assets", "creatures", "named_characters");
  const expected = [
    "cellinia_texas_post50.png",
    "cellinia_texas_pre50.png",
    "holo_william.png",
    "lappland_saluzzo.png",
    "leon_kennedy.png",
    "long_haochan_post50.png",
    "long_haochan_pre50.png",
    "tang_san_post50.png",
    "tang_san_pre50.png",
    "sung_jinwoo_post50.png",
    "sung_jinwoo_pre50.png",
    "ryomen_sukuna_pre50.png",
    "sung_jinwoo_pre50.png",
    "ryomen_sukuna_pre50.png",
    "vlad_soara.png"
  ].sort();
  const actual = fs.readdirSync(directory).filter(name => /\.png$/i.test(name)).sort();
  assert.deepEqual(actual, expected);
  for (const filename of expected) {
    assert.ok(fs.statSync(path.join(directory, filename)).size > 0, filename + " must remain intact");
  }
});

test("body-part injury mechanics remain in the engine; this change is UI-only", () => {
  assert.match(engineSource, /const BODY_PARTS=/);
  assert.match(engineSource, /function initializeBodyParts\(/);
  assert.match(engineSource, /function localizedInjuryEffects\(/);
  assert.match(engineSource, /function applyWound\(/);
});

test("the updated dev page cache token and CI test registration are present", () => {
  const indexSource = read("index.html");
  const workflowSource = read(".github/workflows/tactical-skill-ai.yml");
  assert.match(indexSource, /dev\.html\?v=equipment-durability-loot-20270102-1/);
  assert.match(workflowSource, /tests\/body-part-inspection-removal\.test\.cjs/);
});
