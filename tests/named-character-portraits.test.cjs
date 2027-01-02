const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const portraits = require("../named-character-portraits.js");
const devSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");
const worldSource = fs.readFileSync(require.resolve("../index.html"), "utf8");
const diplomacySource = fs.readFileSync(require.resolve("../diplomacy-ui.js"), "utf8");

const character = (storyCharacterKey, level = 1, extras = {}) => ({
  storyCharacterKey,
  level,
  ...extras
});
const assetDirectory = path.join(__dirname, "..", portraits.PORTRAIT_DIRECTORY);
const storyCharacterKeys = [
  "vlad_soara",
  "holo_william",
  "sung_jin_woo",
  "cellinia_texas",
  "long_haochen",
  "tang_san",
  "ryomen_sukuna",
  "lappland_saluzzo",
  "leon_kennedy"
];

function assertPortraitAsset(filename, characterKey) {
  assert.ok(
    fs.existsSync(path.join(assetDirectory, filename)),
    characterKey + " portrait asset must exist: " + filename
  );
}

test("only registered stable storyCharacterKey identities receive portraits", () => {
  assert.deepEqual(Object.keys(portraits.PORTRAITS).sort(), [...storyCharacterKeys].sort());
  for (const key of storyCharacterKeys) {
    assert.ok(portraits.getPortraitFilename(character(key)), key + " must resolve a portrait");
  }
  assert.equal(portraits.getPortraitFilename({ name: "Vlad Soara", displayName: "Vlad Soara", level: 90 }), null);
  assert.equal(portraits.getPortraitFilename({ name: "Sung Jin-Woo", level: 90 }), null);
  assert.equal(portraits.getPortraitFilename(character("unregistered_character", 90, { name: "Tang San" })), null);
  assert.equal(portraits.getPortraitFilename(character("toString", 90)), null);
  assert.equal(portraits.getPortraitPath(null), null);
  assert.equal(portraits.getPortraitPath({}), null);
});

test("single-art story characters use their exact supplied portrait at every level", () => {
  const expected = {
    vlad_soara: "vlad_soara.png",
    holo_william: "holo_william.png",
    lappland_saluzzo: "lappland_saluzzo.png",
    leon_kennedy: "leon_kennedy.png"
  };

  for (const [key, filename] of Object.entries(expected)) {
    assertPortraitAsset(filename, key);
    for (const level of [1, 49, 50, 100]) {
      assert.equal(portraits.getPortraitFilename(character(key, level)), filename, key + " level " + level);
      assert.equal(
        portraits.getPortraitPath(character(key, level)),
        portraits.PORTRAIT_DIRECTORY + encodeURIComponent(filename) + "?v=" + portraits.CACHE_VERSION,
        key + " level " + level + " uses the central asset path"
      );
    }
  }
});

test("all five pre/post story portraits switch exactly at level 50", () => {
  const expected = {
    cellinia_texas: {
      pre50: "cellinia_texas_pre50.png",
      post50: "cellinia_texas_post50.png"
    },
    long_haochen: {
      pre50: "long_haochan_pre50.png",
      post50: "long_haochan_post50.png"
    },
    ryomen_sukuna: {
      pre50: "ryomen_sukuna_pre50.png",
      post50: "ryomen_sukuna_post50.png"
    },
    sung_jin_woo: {
      pre50: "sung_jinwoo_pre50.png",
      post50: "sung_jinwoo_post50.png"
    },
    tang_san: {
      pre50: "tang_san_pre50.png",
      post50: "tang_san_post50.png"
    }
  };

  for (const [key, variants] of Object.entries(expected)) {
    assertPortraitAsset(variants.pre50, key);
    assertPortraitAsset(variants.post50, key);
    assert.deepEqual(portraits.PORTRAITS[key], {
      switchLevel: portraits.LEVEL_50,
      pre50: variants.pre50,
      post50: variants.post50
    });

    assert.equal(portraits.getPortraitFilename(character(key, 1)), variants.pre50, key + " level 1");
    assert.equal(portraits.getPortraitFilename(character(key, 49)), variants.pre50, key + " level 49");
    assert.equal(portraits.getPortraitFilename(character(key, 50)), variants.post50, key + " level 50");
    assert.equal(portraits.getPortraitFilename(character(key, 51)), variants.post50, key + " level 51");
    assert.equal(portraits.getPortraitFilename(character(key, 100)), variants.post50, key + " level 100");
    assert.equal(
      portraits.getPortraitFilename({ storyCharacterKey: key, characterLevel: 50 }),
      variants.post50,
      key + " supports the existing characterLevel fallback"
    );
  }
});

test("combat, Adventurers and Diplomacy UIs consume the central portrait resolver", () => {
  const cacheToken = "named-character-portraits-20270101-1";
  assert.equal(portraits.CACHE_VERSION, cacheToken);
  assert.match(devSource, new RegExp("named-character-portraits\\.js\\?v=" + cacheToken));
  assert.match(devSource, /GameNamedCharacterPortraits\?\.getPortraitPath\(e\)/);
  assert.match(devSource, /GameNamedCharacterPortraits\?\.getPortraitPath\(portraitIdentity\)/);
  assert.match(devSource, /mappedStoryKey=Object\.entries\(world\.storyCharacters/);
  assert.match(devSource, /named-character-combat-portrait/);
  assert.match(devSource, /adventurer-portrait-image/);

  assert.match(worldSource, /dev\.html\?v=vassal-subtabs-equipment-20270101-1/);
  assert.match(worldSource, new RegExp("named-character-portraits\\.js\\?v=" + cacheToken));
  assert.match(diplomacySource, /dip-party-portrait-image/);
  assert.match(diplomacySource, /getPortraitPath\(\{storyCharacterKey:member\.storyCharacterKey,level:member\.level\}\)/);
});

test("dungeon test tab summons only mapped story characters and preserves the existing level presets", () => {
  assert.match(devSource, /debugNamedRaid/);
  assert.match(devSource, /Summon All Story Characters as Hostile Raid/);
  assert.match(devSource, /GameNamedStoryCharacterRoster\?\.createRaidSnapshots\(registry,null\)/);
  assert.match(devSource, /debugNamedLevel50/);
  assert.match(devSource, /debugNamedLevel100/);
  assert.match(devSource, /debugNamedLevel1/);
  assert.match(devSource, /getAllNamedTestCharacters/);
  assert.match(devSource, /registry\.adventurers,registry\.governmentHeads/);
  assert.match(devSource, /isNamedAdventurer\|\|character\.storyCharacterKey/);
  assert.doesNotMatch(devSource, /ignoreDungeonInvaderRestrictions/);
  assert.match(devSource, /ordinary generated named Adventurers and non-story government heads are excluded/);
});
