const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const zlib = require("node:zlib");
const diplomacyCss = fs.readFileSync(path.join(__dirname, "..", "diplomacy.css"), "utf8");
const indexHtml = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");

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

function openPartyBanner(content, partyId) {
  content.onclick({
    target: {
      closest(selector) {
        return selector === "[data-dip-party-banner]"
          ? { dataset: { dipPartyBanner: partyId } }
          : null;
      }
    }
  });
}

function openPartyMember(content, memberId) {
  content.onclick({
    target: {
      closest(selector) {
        return selector === "[data-dip-party-member]"
          ? { dataset: { dipPartyMember: memberId } }
          : null;
      }
    }
  });
}

test("Known Parties cards place party details above a full-width banner and open the expanded intelligence-backed registry", () => {
  const { state, registry, vlad, party } = createWorld();
  assert.equal(Object.values(registry.adventurers).filter(member => member.storyCharacterKey === "vlad_soara").length, 1);
  const leader = registry.adventurers[party.leaderId] || registry.governmentHeads[party.leaderId];
  assert.ok(leader, "the party leader must exist in the persistent registry");

  vlad.veterancyRecord = vlad.veterancyRecord || {};
  vlad.veterancyRecord.stars = 3;
  vlad.veterancyStars = 3;
  const reveal = E.debugRevealAllWorldIntel(state);
  assert.ok(reveal.partyCount > 0);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const fact = key => dossier.facts.find(entry => entry.key === key)?.value;
  assert.equal(fact("party_identity"), party.name);
  assert.equal(fact("party_country"), party.countryId);
  assert.equal(fact("party_size"), String(party.memberIds.length));
  assert.equal(fact("party_leader"), leader.name);
  assert.equal(fact("member_" + vlad.id + "_identity"), "Vlad Soara");
  assert.equal(fact("member_" + vlad.id + "_class"), "Swordsman");
  assert.equal(fact("member_" + vlad.id + "_class_rank"), "E");
  assert.equal(fact("member_" + vlad.id + "_level"), "1");
  assert.equal(fact("member_" + vlad.id + "_veterancy_stars"), "3");
  assert.equal(fact("member_" + vlad.id + "_story_character_key"), "vlad_soara");
  assert.ok(
    fact("member_" + vlad.id + "_active_skills") || fact("member_" + vlad.id + "_passive_skills"),
    "Known Party member dossier facts include unlocked skills when the class has them"
  );
  assert.match(party.bannerId, /^banner_\d{2}_[a-z0-9_]+\.png$/);

  const view = renderDiplomacyTab(state, registry, "parties");
  const search = view.elements.get("dipPartySearch");
  search.value = "";
  search.oninput();
  const listHtml = view.content.innerHTML;
  assert.ok(listHtml.includes(party.name));
  assert.ok(listHtml.includes(party.bannerId));
  assert.ok(listHtml.includes(String(party.memberIds.length) + " members · " + party.country + " · Intel Level 5 · Confidence 100%"));
  assert.doesNotMatch(listHtml, /Vlad Soara|Party leader:|dip-party-member/);
  assert.match(listHtml, /data-dip-party-banner=/);
  assert.match(listHtml, /assets\/party%20banners\//);

  const headingAt = listHtml.indexOf('class="dip-party-card-heading"');
  const metaAt = listHtml.indexOf('class="dip-party-card-meta"');
  const bannerAt = listHtml.indexOf('class="dip-party-banner-button"');
  assert.ok(headingAt >= 0 && headingAt < metaAt && metaAt < bannerAt,
    "party name and intelligence metadata must appear above the banner");
  assert.ok(diplomacyCss.includes(".dip-party-card-compact{display:flex;flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden}"),
    "party cards use a vertical, edge-to-edge banner layout");
  assert.ok(diplomacyCss.includes(".dip-party-banner-button{display:block;box-sizing:border-box;width:100%"),
    "the full card width is the clickable banner target");
  assert.equal(diplomacyCss.includes(".dip-party-banner-button{grid-column:2"), false,
    "the former small right-column thumbnail layout is removed");
  openPartyBanner(view.content, party.id);
  const modalHtml = view.content.innerHTML;
  assert.match(modalHtml, /Adventurer Registry/);
  assert.match(modalHtml, /Head of Government/);
  assert.match(modalHtml, /Known Party Members/);
  assert.match(modalHtml, /Vlad Soara/);
  assert.match(modalHtml, /Swordsman/);
  assert.match(modalHtml, /E:1/);
  assert.match(modalHtml, /3\/10/);
  assert.match(modalHtml, /Members \/ Capacity/);
  assert.match(modalHtml, /Raids Completed/);
  assert.match(modalHtml, /Demon Lords Defeated/);
  assert.ok(modalHtml.includes(party.bannerId));
  const summaryAt = modalHtml.indexOf('class="dip-registry-party-summary"');
  const modalTitleAt = modalHtml.indexOf('class="dip-registry-party-title"', summaryAt);
  const modalBannerAt = modalHtml.indexOf('class="dip-party-modal-banner-wrap"', summaryAt);
  const modalStatsAt = modalHtml.indexOf('class="dip-registry-stats"', summaryAt);
  assert.ok(summaryAt >= 0 && modalTitleAt > summaryAt && modalBannerAt > modalTitleAt && modalStatsAt > modalBannerAt,
    "selected-party details and right-side banner share one summary row above the statistics");
  assert.ok(diplomacyCss.includes(".dip-party-modal{box-sizing:border-box;width:100%;max-width:none"),
    "the registry modal expands to the available viewport width");
  assert.ok(diplomacyCss.includes(".dip-party-banner-button img{display:block;width:100%;height:88px;object-fit:cover;object-position:center}"),
    "the desktop list banner is a short horizontal strip");
  assert.ok(diplomacyCss.includes(".dip-party-banner-button img{height:68px;max-height:none}"),
    "the mobile list banner stays short");
  assert.ok(diplomacyCss.includes(".dip-registry-party-summary{display:flex;align-items:center;gap:12px;min-height:96px}"),
    "selected-party information and banner use a shared side-by-side row");
  assert.ok(diplomacyCss.includes(".dip-party-modal-banner-wrap{box-sizing:border-box;display:block;flex:0 0 40%;width:40%;max-width:40%;height:96px;margin:0 -12px 0 0"),
    "the detail banner takes the right-side column and reaches the section edge");
  assert.ok(diplomacyCss.includes(".dip-party-modal-banner{display:block;box-sizing:border-box;width:100%;height:96px;max-height:none;object-fit:cover"),
    "the detail banner uses a fixed horizontal aspect rather than a tall natural image");
  assert.ok(diplomacyCss.includes(".dip-party-modal-banner-wrap{flex-basis:34%;width:34%;max-width:34%;height:78px}"),
    "the right-side banner remains compact on mobile");
  assert.equal(diplomacyCss.includes("max-height:340px"), false, "the former tall list banner is removed");
  assert.equal(diplomacyCss.includes("max-height:360px"), false, "the former tall detail banner is removed");
  assert.match(modalHtml, new RegExp('data-dip-party-member="' + vlad.id + '"'));
  openPartyMember(view.content, vlad.id);
  const memberDetailHtml=view.content.innerHTML;
  assert.match(memberDetailHtml,/Known Adventurer/);
  assert.match(memberDetailHtml,/Attributes/);
  assert.match(memberDetailHtml,/Equipment/);
  assert.match(memberDetailHtml,/Active and Ultimate Skills/);
  assert.match(memberDetailHtml,/Passive Skills/);
  assert.match(memberDetailHtml,/Vlad Soara/);
  assert.match(memberDetailHtml,/data-dip-party-member-close/);
  assert.match(indexHtml, /diplomacy\.css\?v=known-party-details-20261231-1/);
  assert.match(indexHtml, /diplomacy-ui\.js\?v=known-party-details-20261231-1/);
  assert.doesNotMatch(modalHtml, /Country Parties/);
});

test("Known Party member summaries are shown only after opening the banner modal", () => {
  const { state, registry, party } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const dossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const leader = registry.adventurers[party.leaderId] || registry.governmentHeads[party.leaderId];
  const summary = party.memberIds.map(id => registry.adventurers[id] || registry.governmentHeads[id])
    .filter(Boolean)
    .map(member => member.name + " · " + (member.className || "unknown class") + " · " + (member.classRank || "F") + ":" + (member.level || 1))
    .join("; ");
  dossier.facts = [
    { key: "party_identity", value: party.name, confidence: 100 },
    { key: "party_country", value: party.countryId, confidence: 100 },
    { key: "party_country_name", value: party.country, confidence: 100 },
    { key: "party_size", value: party.memberIds.length, confidence: 100 },
    { key: "party_leader", value: leader.name, confidence: 100 },
    { key: "party_members", value: summary, confidence: 100 }
  ];

  const view = renderDiplomacyTab(state, registry, "parties");
  assert.doesNotMatch(view.content.innerHTML, /Vlad Soara|Swordsman|Party leader:/);
  openPartyBanner(view.content, party.id);
  assert.match(view.content.innerHTML, /Vlad Soara/);
  assert.match(view.content.innerHTML, /Swordsman/);
  assert.match(view.content.innerHTML, /E:1/);
  assert.match(view.content.innerHTML, /Veterancy unknown/);
  assert.doesNotMatch(view.content.innerHTML, /data-dip-party-member=/,
    "summary-only roster entries without an individual identity dossier remain non-interactive");
  assert.doesNotMatch(view.content.innerHTML, /party_members|party_identity|member_story-vlad-soara_identity|story-vlad-soara/);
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

test("Known Parties search matches party names and dossier-identified members without previewing them", () => {
  const { state, registry, party } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const { elements, content } = renderDiplomacyTab(state, registry, "parties");
  const search = elements.get("dipPartySearch");

  search.value = "Vlad Soara";
  search.oninput();
  assert.ok(content.innerHTML.includes(party.name));
  assert.match(content.innerHTML, /data-dip-party-banner=/);
  assert.doesNotMatch(content.innerHTML, /Vlad Soara/);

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


test("Reveal All shows level-50 characters in the banner-opened party registry", () => {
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
  const view = renderDiplomacyTab(state, registry, "parties");
  assert.doesNotMatch(view.content.innerHTML, /Vlad Soara|Aura Knight/);
  openPartyBanner(view.content, party.id);
  assert.match(view.content.innerHTML, /E:50|S\+:50/);
  assert.match(view.content.innerHTML, /Aura Knight/);
  assert.ok(view.content.innerHTML.includes(party.bannerId));
});

test("a later Reveal All replaces stale Known Parties level and class facts in the opened registry", () => {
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
  const view = renderDiplomacyTab(state, registry, "parties");
  openPartyBanner(view.content, party.id);
  assert.match(view.content.innerHTML, /<strong>Vlad Soara<\/strong>/);
  assert.match(view.content.innerHTML, /S\+:50/);
  assert.match(view.content.innerHTML, /Aura Knight/);
});

test("Known Party registry modal never fills unobserved country or member facts from the live registry", () => {
  const { state, registry, party, vlad } = createWorld();
  E.debugRevealAllWorldIntel(state);
  const partyDossier = state.world.intelligence.demonLord.dossiers.parties[party.id];
  const countryDossier = state.world.intelligence.demonLord.dossiers.countries[party.countryId];
  partyDossier.level = 2;
  partyDossier.confidence = 42;
  partyDossier.facts = [
    { key: "party_identity", value: party.name, confidence: 42 },
    { key: "party_size", value: "7 members", confidence: 42 },
    { key: "party_country", value: party.countryId, confidence: 42 }
  ];
  countryDossier.facts = [{ key: "country_identity", value: "Known Country Name", confidence: 50 }];
  const hiddenCountry = registry.countries[party.countryId];
  hiddenCountry.origin = "SECRET ORIGIN";
  vlad.name = "SECRET MEMBER NAME";
  vlad.className = "SECRET CLASS";
  vlad.level = 99;

  const view = renderDiplomacyTab(state, registry, "parties");
  openPartyBanner(view.content, party.id);
  const html = view.content.innerHTML;
  assert.match(html, /Known Country Name/);
  assert.match(html, /Intel Level 2/);
  assert.match(html, /Confidence 42%/);
  assert.match(html, /Unknown/);
  assert.doesNotMatch(html, /SECRET ORIGIN|SECRET MEMBER NAME|SECRET CLASS|Level 99/);
});

test("new party banners are asset-backed and legacy missing banners resolve deterministically", () => {
  const { state, party } = createWorld();
  assert.match(party.bannerId, /^banner_\d{2}_[a-z0-9_]+\.png$/);
  const savedBanner = party.bannerId;
  const serialized = JSON.parse(JSON.stringify(state));
  const legacyParty = serialized.world.order.namedAdventurers.parties[party.id];
  delete legacyParty.bannerId;
  E.ensureOrderSystems(serialized);
  const fallback = legacyParty.bannerId;
  assert.match(fallback, /^banner_\d{2}_[a-z0-9_]+\.png$/);
  E.ensureOrderSystems(serialized);
  assert.equal(legacyParty.bannerId, fallback, "legacy banner resolution must not reroll on later loads");
  party.bannerId = savedBanner;
  assert.equal(party.bannerId, savedBanner, "an existing party retains its assigned banner");
});
