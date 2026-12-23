const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");
const assert = require("node:assert/strict");

const context = { window: {}, console, Date, Math, JSON, Object, Array, Number, String, Set, Map };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../items.js"), "utf8"), context);
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../engine.js"), "utf8"), context);
const E = context.window.GameEngine;

test("playstyle preferences default to neutral and clamp to the 0-100 scale", () => {
  const style = E.normalizePlaystyle({ formation: { frontline: 140, backline: -10 } });
  assert.equal(style.formation.frontline, 100);
  assert.equal(style.formation.backline, 0);
  assert.equal(style.formation.midline, 50);
  assert.deepEqual(Object.keys(style.skill_preferences), []);
});

test("catalogue leadership values populate the party leader profile and tactical preferences", () => {
  const style = E.normalizePlaystyle({ leadership: { stealth_preference: 88, ambush_preference: 91, objective_priority: 80, tactical_intelligence: 95 }, party_leadership: {} });
  assert.equal(style.stealth_preference, 88);
  assert.equal(style.ambush_preference, 91);
  assert.equal(style.party_leadership.tactical_intelligence, 95);
  assert.equal(style.party_leadership.objective_priority, 80);
});

test("class catalogue profiles attach to units by class name", () => {
  const catalogue = { classes: [{ class_name: "Sample Archer", playstyle: { formation: { backline: 95 }, leadership: { stealth_preference: 80 } } }] };
  const unit = { id: "catalogue-unit", className: "Sample Archer" };
  E.attachClassPlaystyles([unit], catalogue);
  assert.equal(unit.playstyle.formation.backline, 95);
  assert.equal(unit.playstyle.stealth_preference, 80);
});

test("raid leader doctrine combines leader temperament with party composition", () => {
  const leader = {
    id: "leader", status: "active", hp: 100, className: "Tactician",
    playstyle: { party_leadership: { aggressiveness: 90, caution: 20, tactical_intelligence: 95, ambush_preference: 80 } }
  };
  const members = [
    { id: "front", status: "active", className: "Guard", playstyle: { formation: { frontline: 100 } } },
    { id: "range", status: "active", className: "Archer", playstyle: { formation: { backline: 100 } } }
  ];
  const doctrine = E.raidPartyDoctrine(leader, "dungeon_clear", members);
  assert.equal(doctrine.activeLeader, true);
  assert.equal(doctrine.aggressiveness, 90);
  assert.equal(doctrine.caution, 20);
  assert.ok(["balanced", "aggressive", "defensive", "stealth_ambush", "spread_out", "disruptive", "flanking", "screened_advance", "rescue"].includes(doctrine.formation));
});

test("raid objective variables preserve the assigned goal but adapt to leader temperament", () => {
  const base = E.raidObjectiveProfile("grinding", { activeLeader: true, caution: 90, tacticalIntelligence: 90, aggressiveness: 20, recklessness: 10, objectivePriority: 95 });
  const reckless = E.raidObjectiveProfile("grinding", { activeLeader: true, caution: 10, tacticalIntelligence: 10, aggressiveness: 90, recklessness: 90, objectivePriority: 20 });
  assert.equal(base.objective, "grinding");
  assert.equal(reckless.objective, "grinding");
  assert.ok(base.trapChance < reckless.trapChance);
  assert.ok(base.combat < reckless.combat);
  assert.notEqual(base.retreatMultiplier, reckless.retreatMultiplier);
});

test("raid obedience uses directional Trust and Bond and accounts for a stronger alternative formation preference", () => {
  const s = E.createInitialState({ id: "playstyle-obedience", country: "Test", lat: 0, lng: 0 });
  const member = { id: "member", status: "active", playstyle: { formation: { backstab: 100, frontline: 0 } } };
  const leader = { id: "leader", status: "active" };
  s.units.push(member);
  s.vassals.push(leader);
  E.adjustRelationship(s, "member", "leader", { trust: 10, bond: 0 });
  const lowTrust = E.raidOrderFollowChance(s, member, leader, { behavior: "frontline" });
  E.adjustRelationship(s, "member", "leader", { trust: 80, bond: 80 });
  const highTrust = E.raidOrderFollowChance(s, member, leader, { behavior: "frontline" });
  assert.ok(highTrust > lowTrust);
  assert.ok(lowTrust < 0.5, "strong personal preference conflict can cause disobedience");
});


test("raid leader orders assign roles per member rather than forcing one formation on everyone", () => {
  const s = E.createInitialState({ id: "playstyle-formation", country: "Test", lat: 0, lng: 0 });
  const leader = { id: "leader", status: "active", hp: 100, playstyle: { party_leadership: { formation_adaptation: 100, aggressiveness: 70, caution: 30 } } };
  const tank = { id: "tank", status: "active", playstyle: { formation: { frontline: 100, backline: 0 } } };
  const healer = { id: "healer", status: "active", playstyle: { formation: { frontline: 0, backline: 100 } } };
  s.units.push(tank, healer);
  s.vassals.push(leader);
  E.adjustRelationship(s, "tank", "leader", { trust: 100, bond: 100 });
  E.adjustRelationship(s, "healer", "leader", { trust: 100, bond: 100 });
  const party = {};
  const doctrine = E.raidPartyDoctrine(leader, "dungeon_clear", [leader, tank, healer]);
  const result = E.applyRaidLeaderOrders(s, party, [leader, tank, healer], leader, doctrine);
  assert.equal(result.issued, true);
  assert.ok(["frontline", "midline", "backline", "flanker", "backstab"].includes(tank.commandedFormation));
  assert.ok(["frontline", "midline", "backline", "flanker", "backstab"].includes(healer.commandedFormation));
  assert.notEqual(tank.commandedFormation, healer.commandedFormation);
});

test("leader goal and doctrine persist into raid combat and adapt the objective profile", () => {
  const s = E.createInitialState({ id: "leader-goal-test", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s, "Leader goal test", { objective: "dungeon_clear", leaderGoal: "exp_farm" });
  assert.equal(s.combat.partyState.leaderGoal, "exp_farm");
  E.nextBattleTurn(s);
  assert.equal(s.combat.partyState.leaderDoctrine.goal, "exp_farm");
  assert.ok(s.combat.partyState.leaderProfile);
  const farm = E.raidObjectiveProfile("dungeon_clear", { goal: "exp_farm", aggressiveness: 50, caution: 50, recklessness: 50, objectivePriority: 50 });
  const clear = E.raidObjectiveProfile("dungeon_clear", { goal: "dungeon_clear", aggressiveness: 50, caution: 50, recklessness: 50, objectivePriority: 50 });
  assert.ok(farm.combat > clear.combat, "EXP farming should commit more strongly to combat opportunities");
  assert.ok(farm.retreatMultiplier < clear.retreatMultiplier, "EXP farming should be less eager to abandon a viable raid");
});

test("leader goals never override the selected raid objective's tactical profile", () => {
  const loot = E.raidObjectiveProfile("looting", { goal: "exp_farm", aggressiveness: 50, caution: 50, recklessness: 50, objectivePriority: 50 });
  const baseline = E.raidObjectiveProfile("looting", { goal: "looting", aggressiveness: 50, caution: 50, recklessness: 50, objectivePriority: 50 });
  assert.equal(loot.objective, "looting");
  assert.equal(loot.loot, baseline.loot, "leader goal must not replace looting rewards or priorities");
  assert.equal(loot.combat, baseline.combat, "leader goal must not replace looting combat rules");
  assert.equal(loot.trapChance, baseline.trapChance, "leader goal must not replace objective trap rules");
});

test("raid goal persists after leader death while successor leadership profile takes over", () => {
  const s = E.createInitialState({ id: "raid-leader-succession", country: "Test", lat: 0, lng: 0 });
  E.startCombat(s, "Leader succession test", { objective: "looting", leaderGoal: "loot", partySize: 4 });
  const party = s.combat.partyState;
  const first = s.combat.enemies.find(e => e.id === party.leaderId);
  const successor = s.combat.enemies.find(e => e.id !== first.id && e.status === "active");
  first.playstyle = { party_leadership: { caution: 10, aggressiveness: 80, tactical_intelligence: 50, recklessness: 70 } };
  successor.playstyle = { party_leadership: { caution: 95, aggressiveness: 20, tactical_intelligence: 80, recklessness: 10 } };
  party.leaderGoal = "loot";
  first.status = "downed";
  first.hp = 0;
  first.downedAtTurn = s.combat.turn - 3;
  E.nextBattleTurn(s);
  assert.equal(party.leaderId, successor.id, "the next active member should inherit leadership");
  assert.equal(party.leaderGoal, "loot", "the original raid goal must remain unchanged");
  E.nextBattleTurn(s);
  assert.equal(party.leaderGoal, "loot", "the raid goal must survive doctrine recalculation");
  assert.equal(party.leaderDoctrine.caution, 95, "the successor's own leadership profile should replace the previous leader's");
  assert.equal(party.objective, "looting", "the original raid objective must remain unchanged");
});

test("raid party engagement is group-wide once any active non-retreating member can engage", () => {
  const members = [
    { id: "scout", status: "active" },
    { id: "fighter", status: "active" },
    { id: "retreating", status: "active", retreating: true },
    { id: "downed", status: "downed" }
  ];
  const check = E.raidPartyEngagementCheck(members, member => member.id === "scout");
  assert.equal(check.engaged, true);
  assert.deepEqual(Array.from(check.engagedMemberIds), ["scout"]);
  assert.deepEqual(Array.from(check.engagedIds), ["scout", "fighter"]);
});


test("raid engagement rescue cannot happen until every tracked enemy is defeated", () => {
  const s = E.createInitialState({ id: "raid-rescue-gate", country: "Test", lat: 0, lng: 0 });
  s.units.push({ id: "defender-a", status: "active", hp: 10 }, { id: "defender-b", status: "active", hp: 10 });
  const b = {
    combatInstanceId: "combat-current",
    turn: 4,
    log: [],
    enemies: [
      { id: "leader", status: "active", hp: 20, maxHp: 20, playstyle: { party_leadership: { prisoner_rescue: 100 }, prisoner_rescue: 100 } },
      { id: "captive", status: "captured", hp: 0, maxHp: 20, wounds: [{ type: "deep_cut", severity: 3 }], statusEffects: [{ id: "poison", duration: 4 }], pain: 35, capturedInCombatId: "combat-current", capturedInRaidId: "raid-current", capturedInEngagementId: "engagement-current", captureObservedByParty: true }
    ]
  };
  const party = { raidId: "raid-current", leaderId: "leader", engagementId: "engagement-current", engagementActive: true, engagementEnemyIds: ["defender-a", "defender-b"], capturedMemberIds: ["captive"] };
  E.adjustRelationship(s, "leader", "captive", { trust: 100, bond: 100 });
  s.prisoners = [{ id: "prisoner-captive", capturedFromId: "captive", capturedInCombatId: "combat-current", capturedInRaidId: "raid-current", capturedInEngagementId: "engagement-current" }];
  assert.equal(E.raidEngagementEnemiesDefeated(s, b, party), false);
  assert.equal(E.resolveRaidPartyPrisonerRescue(s, b, party, [b.enemies[0]]).reason, "engagement_not_cleared");
  assert.equal(b.enemies[1].status, "captured");
  s.units.find(u => u.id === "defender-a").status = "defeated";
  s.units.find(u => u.id === "defender-a").hp = 0;
  s.units.find(u => u.id === "defender-b").status = "defeated";
  s.units.find(u => u.id === "defender-b").hp = 0;
  assert.equal(E.raidEngagementEnemiesDefeated(s, b, party), true);
  const result = E.resolveRaidPartyPrisonerRescue(s, b, party, [b.enemies[0]]);
  assert.equal(result.resolved, true);
  assert.deepEqual(Array.from(result.rescuedIds), ["captive"]);
  assert.equal(b.enemies[1].status, "active");
  assert.equal(b.enemies[1].hp, 2);
  assert.deepEqual(b.enemies[1].wounds, [{ type: "deep_cut", severity: 3 }]);
  assert.deepEqual(b.enemies[1].statusEffects, [{ id: "poison", duration: 4 }]);
  assert.equal(b.enemies[1].pain, 35);
  assert.equal(s.prisoners.length, 0);
});

test("a prisoner captured in a previous raid or a different engagement is never eligible", () => {
  const s = E.createInitialState({ id: "raid-rescue-scope", country: "Test", lat: 0, lng: 0 });
  s.units.push({ id: "defender", status: "defeated", hp: 0 });
  const leader = { id: "leader", status: "active", hp: 20, maxHp: 20, playstyle: { party_leadership: { prisoner_rescue: 100 } } };
  const captive = { id: "old-captive", status: "captured", hp: 0, maxHp: 20, capturedInCombatId: "previous-combat", capturedInRaidId: "previous-raid", capturedInEngagementId: "previous-engagement", captureObservedByParty: true };
  const b = { combatInstanceId: "current-combat", turn: 5, log: [], enemies: [leader, captive] };
  const party = { raidId: "current-raid", leaderId: "leader", engagementId: "current-engagement", engagementActive: true, engagementEnemyIds: ["defender"], capturedMemberIds: ["old-captive"] };
  s.prisoners = [{ id: "old-prisoner", capturedFromId: "old-captive", capturedInCombatId: "previous-combat", capturedInRaidId: "previous-raid", capturedInEngagementId: "previous-engagement" }];
  const result = E.resolveRaidPartyPrisonerRescue(s, b, party, [leader]);
  assert.equal(result.resolved, true);
  assert.deepEqual(Array.from(result.rescuedIds), []);
  assert.equal(captive.status, "captured");
  assert.equal(s.prisoners.length, 1);
});
