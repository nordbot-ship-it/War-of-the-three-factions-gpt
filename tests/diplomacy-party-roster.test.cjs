const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");

global.window = {
  GameItemCatalog: {
    get: () => null,
    list: () => [],
    register: () => null,
    createInstance: () => null,
    recipes: {}
  }
};

require("../data/monster_catalogue.js");
require("../data/race_monster_catalogue.js");
require("../class-skill-profiles.js");
require("../skill-system.js");
const S = window.GameSkillSystem;
const cataloguePath = path.join(__dirname, "..", "data", "class_catalogue.json.gz.b64");
const encodedCatalogue = fs.readFileSync(cataloguePath, "utf8").trim();
const classDefinitions = JSON.parse(zlib.gunzipSync(Buffer.from(encodedCatalogue, "base64")).toString("utf8"));
window.GameClassCatalogueExtension.apply(classDefinitions);
const catalogue = S.build(classDefinitions);
window.GameClassCatalog = classDefinitions;
window.GameSkillCatalogue = catalogue;
require("../engine.js");
const E = window.GameEngine;
require("../diplomacy-ui.js");

const countries = [
  { id: "russian-a", name: "Russian Realm A", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "russian-b", name: "Russian Realm B", origin: "Russian", startingAdventurerPopulation: 20000 },
  { id: "italian-c", name: "Italian Realm", origin: "Italian", startingAdventurerPopulation: 20000 }
];

function createWorld() {
  const state = E.createInitialState({
    id: "diplomacy-party-roster-test",
    country: "Test",
    countryId: "test-country",
    lat: 0,
    lng: 0
  });
  E.initializeAdventurerWorld(state, countries);
  const registry = state.world.order.namedAdventurers;
  const vlad = registry.adventurers[registry.storyCharacters.vlad_soara];
  assert.ok(vlad, "the guaranteed Vlad story character should exist in the persistent registry");
  const party = registry.parties[vlad.partyId];
  assert.ok(party, "Vlad must have a persistent party");
  assert.ok(party.memberIds.includes(vlad.id), "Vlad must be a member of his persistent party");
  return { state, registry, vlad, party };
}

function installDiplomacyDocument() {
  const elements = new Map();
  global.document = {
    getElementById(id) {
      if (!elements.has(id)) {
        elements.set(id, {
          id,
          innerHTML: "",
          textContent: "",
          value: "",
          querySelector() { return null; },
          addEventListener() {},
          setAttribute() {},
          focus() {},
          setSelectionRange() {}
        });
      }
      return elements.get(id);
    }
  };
  return elements;
}

function renderKnownPartyTab(state, registry) {
  const elements = installDiplomacyDocument();
  const countriesForMap = Object.values(registry.countries).map(country => ({
    ...country,
    name: country.name,
    displayName: country.name,
    leaderId: country.leaderId || country.governmentHeadId
  }));
  global.state = {
    started: true,
    dungeonState: state,
    world: { countries: { countries: countriesForMap } }
  };
  const content = elements.get("diplomacyContent") || global.document.getElementById("diplomacyContent");
  window.DiplomacyUI.render();
  content.onclick({
    target: {
      closest(selector) {
        return selector === "[data-dip-tab]" ? { dataset: { dipTab: "parties" } } : null;
      }
    }
  });
  return content.innerHTML;
}

test("Vlad survives spawn, party membership, Give All Intel, and the Diplomacy Known Parties roster", () => {
  const { state, registry, vlad, party } = createWorld();
  assert.equal(Object.values(registry.adventurers).filter(member => member.storyCharacterKey === "vlad_soara").length, 1);

  const leader = registry.adventurers[party.leaderId] || registry.governmentHeads[party.leaderId];
  assert.ok(leader, "the party leader must exist in the persistent registry");

  const reveal = E.debugRevealAllWorldIntel(state);
  assert.ok(reveal.partyCount > 0);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  assert.ok(dossier, "Give All Intel must create a player-owned dossier for Vlad's party");
  const fact = key => dossier.facts.find(entry => entry.key === key)?.value;
  assert.equal(fact("party_identity"), party.name);
  assert.equal(fact("party_country"), party.countryId);
  assert.equal(fact("party_size"), String(party.memberIds.length));
  assert.equal(fact("party_leader"), leader.name);
  assert.equal(fact("member_" + vlad.id + "_identity"), "Vlad Soara");
  assert.equal(fact("member_" + vlad.id + "_class"), "Swordsman");
  assert.equal(fact("member_" + vlad.id + "_class_rank"), "E");
  assert.equal(fact("member_" + vlad.id + "_level"), "1");

  const html = renderKnownPartyTab(state, registry);
  assert.match(html, new RegExp(party.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, /Vlad Soara/);
  assert.match(html, /Swordsman/);
  assert.match(html, /Class rank E/);
  assert.match(html, /Level 1/);
  assert.match(html, new RegExp(leader.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, /Party leader:/);
  assert.match(html, /dip-party-leader-badge/);
  assert.match(html, /Country: Russian Realm [AB]/);
  assert.doesNotMatch(html, /story-vlad-soara|member_story-vlad-soara_identity|party_identity|class_rank|member_russian-/i);
});

test("Known Parties can render ordinary party_members summary facts without exposing dossier keys", () => {
  const { state, registry, vlad, party } = createWorld();
  const reveal = E.debugRevealAllWorldIntel(state);
  assert.ok(reveal.partyCount > 0);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const leader = registry.adventurers[party.leaderId] || registry.governmentHeads[party.leaderId];
  const summary = party.memberIds.map(id => registry.adventurers[id] || registry.governmentHeads[id])
    .filter(Boolean)
    .map(member => member.name + " · " + (member.className || "unknown class") + " · " + (member.classRank || "F") + ":" + (member.level || 1))
    .join("; ");
  dossier.facts = [
    { key: "party_identity", value: party.name, confidence: 100 },
    { key: "party_country", value: party.countryId, confidence: 100 },
    { key: "party_size", value: party.memberIds.length, confidence: 100 },
    { key: "party_leader", value: leader.name, confidence: 100 },
    { key: "party_members", value: summary, confidence: 100 }
  ];

  const html = renderKnownPartyTab(state, registry);
  assert.match(html, /Vlad Soara/);
  assert.match(html, /Swordsman/);
  assert.match(html, /Class rank E/);
  assert.match(html, /Level 1/);
  assert.doesNotMatch(html, /party_members|party_identity|member_story-vlad-soara_identity|story-vlad-soara/);
});
