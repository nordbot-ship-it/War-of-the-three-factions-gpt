const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

const portraits = require("../named-character-portraits.js");
const devSource = fs.readFileSync(require.resolve("../dev.html"), "utf8");
const worldSource = fs.readFileSync(require.resolve("../index.html"), "utf8");
const diplomacySource = fs.readFileSync(require.resolve("../diplomacy-ui.js"), "utf8");

const character = (storyCharacterKey, level = 1, extras = {}) => ({
  storyCharacterKey,
  level,
  ...extras
});

test("only registered stable storyCharacterKey identities receive portraits", () => {
  assert.equal(portraits.getPortraitFilename(character("vlad_soara")), "vlad_soara.png");
  assert.equal(portraits.getPortraitFilename({ name: "Vlad Soara", displayName: "Vlad Soara", level: 90 }), null);
  assert.equal(portraits.getPortraitFilename({ name: "Sung Jin-Woo", level: 90 }), null);
  assert.equal(portraits.getPortraitFilename(character("unregistered_character", 90, { name: "Tang San" })), null);
  assert.equal(portraits.getPortraitPath(null), null);
  assert.equal(portraits.getPortraitPath({}), null);
});

test("all currently supplied static named-character portraits map to their exact assets", () => {
  const expected = {
    vlad_soara: "vlad_soara.png",
    holo_william: "holo_william.png",
    lappland_saluzzo: "lappland_saluzzo.png",
    leon_kennedy: "leon_kennedy.png",
    sung_jin_woo: "sung_jinwoo_post50.png"
  };
  const assetDirectory = path.join(__dirname, "..", portraits.PORTRAIT_DIRECTORY);
  for (const [key, filename] of Object.entries(expected)) {
    assert.ok(fs.existsSync(path.join(assetDirectory, filename)), key + " portrait asset must exist");
    assert.equal(portraits.getPortraitFilename(character(key, 12)), filename, key);
    assert.equal(
      portraits.getPortraitPath(character(key, 12)),
      portraits.PORTRAIT_DIRECTORY + filename + "?v=" + portraits.CACHE_VERSION,
      key + " uses the central asset directory and cache key"
    );
  }
});

test("Cellinia Texas switches between the supplied portraits at level 50",()=>{
  assert.equal(portraits.getPortraitFilename(character("cellinia_texas",1)),"cellinia_texas_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("cellinia_texas",49)),"cellinia_texas_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("cellinia_texas",50)),"cellinia_texas_post50.png");
  assert.equal(portraits.getPortraitFilename(character("cellinia_texas",51)),"cellinia_texas_post50.png");
});

test("Tang San switches portraits exactly at level 50", () => {
  assert.equal(portraits.getPortraitFilename(character("tang_san", 1)), "tang_san_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("tang_san", 49)), "tang_san_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("tang_san", 50)), "tang_san_post50.png");
  assert.equal(portraits.getPortraitFilename(character("tang_san", 51)), "tang_san_post50.png");
});

test("Long Haochen switches to the supplied post-50 portrait exactly at level 50", () => {
  const assetDirectory = path.join(__dirname, "..", portraits.PORTRAIT_DIRECTORY);
  assert.equal(portraits.getPortraitFilename(character("long_haochen", 1)), "long_haochan_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("long_haochen", 49)), "long_haochan_pre50.png");
  assert.equal(portraits.getPortraitFilename(character("long_haochen", 50)), "long_haochan_post50.png");
  assert.equal(portraits.getPortraitFilename(character("long_haochen", 51)), "long_haochan_post50.png");
  assert.equal(portraits.getPortraitFilename(character("long_haochen", 100)), "long_haochan_post50.png");
  assert.ok(fs.existsSync(path.join(assetDirectory, "long_haochan_pre50.png")));
  assert.ok(fs.existsSync(path.join(assetDirectory, "long_haochan_post50.png")));
  assert.equal(portraits.PORTRAITS.long_haochen.post50, "long_haochan_post50.png");
});


test("Sung Jin-Woo uses the supplied post-50 image as the temporary portrait at every level", () => {
  const assetDirectory = path.join(__dirname, "..", portraits.PORTRAIT_DIRECTORY);
  const filename = "sung_jinwoo_post50.png";
  assert.ok(fs.existsSync(path.join(assetDirectory, filename)));
  assert.deepEqual(portraits.PORTRAITS.sung_jin_woo, { file: filename });
  for (const level of [1, 49, 50, 100]) {
    assert.equal(portraits.getPortraitFilename(character("sung_jin_woo", level)), filename, "level " + level);
    assert.equal(
      portraits.getPortraitPath(character("sung_jin_woo", level)),
      portraits.PORTRAIT_DIRECTORY + encodeURIComponent(filename) + "?v=" + portraits.CACHE_VERSION,
      "level " + level + " uses the same central asset"
    );
  }
});

test("combat and Adventuring Parties UIs both consume the central portrait resolver", () => {
  assert.match(devSource, /named-character-portraits\.js\?v=named-character-portraits-20261231-2/);
  assert.match(devSource, /GameNamedCharacterPortraits\?\.getPortraitPath\(e\)/);
  assert.match(devSource, /GameNamedCharacterPortraits\?\.getPortraitPath\(portraitIdentity\)/);
  assert.match(devSource, /mappedStoryKey=Object\.entries\(world\.storyCharacters/);
  assert.match(devSource, /named-character-combat-portrait/);
  assert.match(devSource, /adventurer-portrait-image/);
  assert.ok(worldSource.includes("dev.html?v=equipment-durability-loot-20270102-1"));
  assert.match(worldSource, /named-character-portraits\.js\?v=named-character-portraits-20261231-2/);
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

test("circular portrait PNGs keep transparent corners and are rendered as circles rather than black square tiles",()=>{
  const characterPngPath=path.join(__dirname,"..",portraits.PORTRAIT_DIRECTORY,"ryomen_sukuna_pre50.png");
  const tokenReferencePath=path.join(__dirname,"..","character_refs","sukuna test","sukuna token unmarked.png");
  const png=fs.readFileSync(characterPngPath);
  assert.equal(png.toString("hex",0,8),"89504e470d0a1a0a","character portrait is a PNG");
  assert.equal(png[24],8,"portrait uses 8-bit channels");
  assert.equal(png[25],6,"portrait is RGBA and carries transparency");
  let offset=8;
  const idat=[];
  while(offset<png.length){
    const length=png.readUInt32BE(offset);
    const type=png.toString("ascii",offset+4,offset+8);
    if(type==="IDAT")idat.push(png.subarray(offset+8,offset+8+length));
    offset+=length+12;
    if(type==="IEND")break;
  }
  const decoded=zlib.inflateSync(Buffer.concat(idat));
  assert.equal(decoded[4],0,"the transparent top-left corner has alpha zero, not a painted black pixel");
  assert.deepEqual(fs.readFileSync(tokenReferencePath),png,
    "the unmarked Sukuna token reference and runtime character PNG are the same asset bytes");
  assert.match(devSource,/adventurer-portrait-image-wrap\{[^}]*overflow:hidden;[^}]*border-radius:50%/);
  assert.match(devSource,/adventurer-portrait-placeholder\.adventurer-portrait-image\{[^}]*object-fit:contain;[^}]*border-radius:50%;background:transparent/);
  assert.match(devSource,/human-list-icon \.named-character-combat-portrait\{[^}]*border-radius:50%;background:transparent/);
  assert.equal(portraits.PORTRAIT_DIRECTORY,"assets/creatures/named_characters/");
});
