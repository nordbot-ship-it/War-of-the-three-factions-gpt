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
const portraitResolver = require("../named-character-portraits.js");
window.GameNamedCharacterPortraits = portraitResolver;
const rosterResolver = require("../named-story-character-roster.js");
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
  let getElement;
  const createElement = id => ({
    id,
    innerHTML: "",
    textContent: "",
    value: "",
    selectionStart: 0,
    selectionEnd: 0,
    querySelector(selector) {
      const match = String(selector).match(/^#([A-Za-z0-9_-]+)$/);
      return match ? getElement(match[1]) : null;
    },
    addEventListener() {},
    setAttribute() {},
    focus() {},
    setSelectionRange(start, end) {
      this.selectionStart = start;
      this.selectionEnd = end;
    }
  });
  getElement = id => {
    if (!elements.has(id)) elements.set(id, createElement(id));
    return elements.get(id);
  };
  global.document = { getElementById: getElement };
  return elements;
}

function renderDiplomacyTab(state, registry, tab) {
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
        return selector === "[data-dip-tab]" ? { dataset: { dipTab: tab } } : null;
      }
    }
  });
  return { elements, content };
}

function renderKnownPartyTab(state, registry) {
  const view = renderDiplomacyTab(state, registry, "parties");
  const search = view.elements.get("dipPartySearch");
  if (search && typeof search.oninput === "function") {
    search.value = "";
    search.oninput();
  }
  return view.content.innerHTML;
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
  assert.equal(fact("member_" + vlad.id + "_story_character_key"), "vlad_soara");

  const html = renderKnownPartyTab(state, registry);
  assert.match(html, new RegExp(party.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, /Vlad Soara/);
  assert.match(html, /Swordsman/);
  assert.match(html, /Class rank E/);
  assert.match(html, /Level 1/);
  assert.match(html, /dip-party-portrait-image/);
  assert.match(html, /assets\/creatures\/named_characters\/vlad_soara\.png/);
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


test("Known Countries search matches dossier-confirmed country name and origin", () => {
  const { state, registry } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const { elements } = renderDiplomacyTab(state, registry, "countries");
  const search = elements.get("dipCountrySearch");

  search.value = "russian realm a";
  search.oninput();
  let rows = elements.get("diplomacyCountryList").innerHTML;
  assert.match(rows, /Russian Realm A/);
  assert.doesNotMatch(rows, /Russian Realm B|Italian Realm/);

  search.value = "italian";
  search.oninput();
  rows = elements.get("diplomacyCountryList").innerHTML;
  assert.match(rows, /Italian Realm/);
  assert.doesNotMatch(rows, /Russian Realm/);
});

test("Known Parties search matches party names and identified character names", () => {
  const { state, registry, party } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const { elements, content } = renderDiplomacyTab(state, registry, "parties");
  const search = elements.get("dipPartySearch");

  search.value = "Vlad Soara";
  search.oninput();
  assert.match(content.innerHTML, /Vlad Soara/);
  assert.ok(content.innerHTML.includes(party.name));

  search.value = "no-known-party-or-character";
  search.oninput();
  assert.match(content.innerHTML, /No identified parties or character names match/);
  assert.doesNotMatch(content.innerHTML, /Vlad Soara/);
});

test("Demon Lord search matches the identified name and stable rival home tile identifier", () => {
  const { state, registry } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const dossiers = state.world.intelligence.demonLord.dossiers.demonLords;
  dossiers["rival-demon-lord:T-17"] = {
    id: "rival-demon-lord:T-17",
    name: "The Ashen Lord",
    level: 1,
    confidence: 100,
    facts: [{ key: "demon_lord_identity", value: "The Ashen Lord" }]
  };
  dossiers["rival-demon-lord:T-29"] = {
    id: "rival-demon-lord:T-29",
    name: "The Cinder Lord",
    level: 1,
    confidence: 100,
    facts: [{ key: "demon_lord_identity", value: "The Cinder Lord" }]
  };
  const { elements, content } = renderDiplomacyTab(state, registry, "demonlords");
  const search = elements.get("dipDemonLordSearch");

  search.value = "ashen";
  search.oninput();
  assert.match(content.innerHTML, /The Ashen Lord/);
  assert.doesNotMatch(content.innerHTML, /The Cinder Lord/);

  search.value = "17";
  search.oninput();
  assert.match(content.innerHTML, /The Ashen Lord/);
  assert.match(content.innerHTML, /Tile T-17/);
  assert.doesNotMatch(content.innerHTML, /The Cinder Lord/);
});


test("Reveal All shows level-50 characters on the first dossier creation", () => {
  const { state, registry, vlad, party } = createWorld();
  rosterResolver.applyTestLevel(vlad, 50, { catalogue, skillSystem: S });
  assert.equal(vlad.className, "Aura Knight");
  assert.equal(vlad.level, 50);
  const reveal = E.debugRevealAllWorldIntel(state);
  assert.ok(reveal.partyCount > 0);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const fact = key => dossier.facts.find(entry => entry.key === key)?.value;
  assert.equal(fact("member_" + vlad.id + "_level"), "50");
  assert.equal(fact("member_" + vlad.id + "_class"), "Aura Knight");
  assert.equal(fact("member_" + vlad.id + "_story_character_key"), "vlad_soara");
  const html = renderKnownPartyTab(state, registry);
  assert.match(html, /Level 50/);
  assert.match(html, /Aura Knight/);
  assert.match(html, /vlad_soara\.png/);
});

test("a later Reveal All replaces stale Known Parties level and class facts", () => {
  const { state, registry, vlad, party } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const levelKey = "member_" + vlad.id + "_level";
  assert.equal(dossier.facts.find(entry => entry.key === levelKey)?.value, "1");
  rosterResolver.applyTestLevel(vlad, 50, { catalogue, skillSystem: S });
  E.debugRevealAllWorldIntel(state);
  const value = key => dossier.facts.filter(entry => entry.key === key).map(entry => entry.value);
  assert.deepEqual(value(levelKey), ["50"], "the dossier keeps exactly one current level value");
  assert.deepEqual(value("member_" + vlad.id + "_class"), ["Aura Knight"],
    "the dossier replaces the old class name instead of retaining conflicting facts");
  assert.deepEqual(value("member_" + vlad.id + "_class_rank"), ["S+"],
    "the dossier refreshes the specialized class rank");
  const html = renderKnownPartyTab(state, registry);
  assert.match(html, /Level 50/);
  assert.match(html, /Aura Knight/);
  assert.match(html, /<strong>Vlad Soara<\/strong><span class="dip-party-member-rank">Class rank S\+ · Level 50<\/span><span class="dip-party-member-class">Aura Knight<\/span>/,
    "the refreshed row for Vlad shows the new level, class rank, and specialized class");
});
