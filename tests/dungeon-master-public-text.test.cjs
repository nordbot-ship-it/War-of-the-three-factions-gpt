"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const PublicText=require("../dungeon-master-public-text.js");
test("public lore validator blocks direct game/simulation disclosures",()=>{
  assert.equal(PublicText.isSafe("This war is only a game."),false);
  assert.equal(PublicText.isSafe("The entire world is a simulation."),false);
  assert.equal(PublicText.isSafe("This conflict was created as a video game."),false);
});
test("public lore validator blocks Demon Lord human origins and angel identity disclosures",()=>{
  assert.equal(PublicText.isSafe("The Demon Lords were once human."),false);
  assert.equal(PublicText.isSafe("The benevolent angel is actually the evil god."),false);
  assert.equal(PublicText.isSafe("The angel is the Dungeon Master."),false);
});
test("public lore validator permits ordinary fantasy text and retains private text separately",()=>{
  assert.equal(PublicText.isSafe("A storm gathers beyond the northern mountains."),true);
  assert.equal(PublicText.safe("The Demon Lords were human."),"");
  assert.equal(PublicText.normalize("  A   quiet   omen.  "), "A quiet omen.");
});
