const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const content = {
  innerHTML: "",
  onclick: null,
  querySelector() { return null; }
};
const resourceSummary = { innerHTML: "" };
const warMount = { innerHTML: "", querySelector() { return null; }, querySelectorAll() { return []; } };
const groupingMount = { innerHTML: "", querySelector() { return null; }, querySelectorAll() { return []; } };

global.document = {
  getElementById(id) {
    if (id === "diplomacyContent") return content;
    if (id === "diplomacyResourceSummary") return resourceSummary;
    if (id === "warManagementPanel" && content.innerHTML.includes('id="warManagementPanel"')) return warMount;
    if (id === "territoryGroupingPanel" && content.innerHTML.includes('id="territoryGroupingPanel"')) return groupingMount;
    return null;
  }
};

const renderCalls = [];
global.window = {
  renderWarManagementPanel() {
    const war = document.getElementById("warManagementPanel");
    const groups = document.getElementById("territoryGroupingPanel");
    renderCalls.push({ hasWarMount: !!war, hasGroupingMount: !!groups });
    if (war) {
      war.innerHTML = [
        "Declare Divine War",
        "Urban assaults",
        "Pending conquest decisions",
        "Active wars"
      ].join(" · ");
    }
    if (groups) {
      groups.innerHTML = [
        "Territory groups",
        "Effective AP multiplier",
        "Station Vassal here",
        "Create separate group"
      ].join(" · ");
    }
  }
};

global.state = {
  started: true,
  world: { countries: { countries: [] } },
  dungeonState: {
    inventory: { gold: 100, silver: 200, copper: 300 },
    player: { level: 10, territoryIds: ["tile-a"] },
    vassals: [],
    world: {
      order: { namedAdventurers: { initialized: true, countries: {} } },
      diplomacy: { initialized: true, treaties: [], proposals: [], history: [] },
      intelligence: { demonLord: { dossiers: { countries: {}, parties: {}, demonLords: {} }, reports: [] } }
    }
  }
};

require("../diplomacy-ui.js");

function clickTab(tabName) {
  assert.equal(typeof content.onclick, "function", "Diplomacy should bind its tab click handler");
  content.onclick({
    target: {
      closest(selector) {
        return selector === "[data-dip-tab]" ? { dataset: { dipTab: tabName } } : null;
      }
    }
  });
}

test("Overview keeps territory grouping and War tab contains the war controls", () => {
  renderCalls.length = 0;
  window.DiplomacyUI.render();

  assert.match(content.innerHTML, /data-dip-tab="war">War<\/button>/);
  assert.match(content.innerHTML, /id="territoryGroupingPanel"/);
  assert.doesNotMatch(content.innerHTML, /id="warManagementPanel"/);
  assert.deepEqual(renderCalls.at(-1), { hasWarMount: false, hasGroupingMount: true });
  assert.match(groupingMount.innerHTML, /Territory groups/);
  assert.match(groupingMount.innerHTML, /Effective AP multiplier/);
  assert.match(groupingMount.innerHTML, /Station Vassal here/);
  assert.match(groupingMount.innerHTML, /Create separate group/);

  clickTab("war");

  assert.match(content.innerHTML, /data-dip-tab="war">War<\/button>/);
  assert.match(content.innerHTML, /id="warManagementPanel"/);
  assert.doesNotMatch(content.innerHTML, /id="territoryGroupingPanel"/);
  assert.deepEqual(renderCalls.at(-1), { hasWarMount: true, hasGroupingMount: false });
  assert.match(warMount.innerHTML, /Declare Divine War/);
  assert.match(warMount.innerHTML, /Urban assaults/);
  assert.match(warMount.innerHTML, /Pending conquest decisions/);
  assert.match(warMount.innerHTML, /Active wars/);

  clickTab("overview");

  assert.match(content.innerHTML, /id="territoryGroupingPanel"/);
  assert.doesNotMatch(content.innerHTML, /id="warManagementPanel"/);
  assert.deepEqual(renderCalls.at(-1), { hasWarMount: false, hasGroupingMount: true });
});

test("index War Management renderer keeps war and territory-group controls in separate mounts", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
  const start = html.indexOf("function renderWarManagementPanel(){");
  const end = html.indexOf("\nfunction renderGame(){", start);
  assert.ok(start >= 0 && end > start, "the existing War Management renderer should remain available");
  assert.doesNotMatch(html, /<section id="warManagementPanel"/, "the War mount must no longer be permanently attached below diplomacyContent");

  const renderer = html.slice(start, end);
  const warSection = renderer.slice(renderer.indexOf("if(panel){"), renderer.indexOf("if(groupPanel){"));
  const groupingSection = renderer.slice(renderer.indexOf("if(groupPanel){"), renderer.indexOf("const feedback="));

  assert.match(warSection, /Declare Divine War/);
  assert.match(warSection, /Urban assaults/);
  assert.match(warSection, /Pending conquest decisions/);
  assert.match(warSection, /Active wars/);
  assert.doesNotMatch(warSection, /Territory groups|wmStation|wmSplit/);

  assert.match(groupingSection, /Territory groups/);
  assert.match(groupingSection, /Effective AP multiplier/);
  assert.match(groupingSection, /wmStation/);
  assert.match(groupingSection, /wmSplit/);
  assert.doesNotMatch(groupingSection, /Declare Divine War|Urban assaults|Pending conquest decisions|Active wars/);

  assert.match(renderer, /panel\?\.querySelector\("#wmDeclare"\)/);
  assert.match(renderer, /panel\?\.querySelector\("#wmUrbanStart"\)/);
  assert.match(renderer, /groupPanel\?\.querySelector\("#wmStation"\)/);
  assert.match(renderer, /groupPanel\?\.querySelector\("#wmSplit"\)/);
});
