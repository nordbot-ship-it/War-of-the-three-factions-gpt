# Counter-intelligence, covert operations, and misinformation — implementation guide

**Status:** Approved design requirements recorded for a future gameplay implementation. This file is a standalone handoff for an agent who has not read the design conversation.
**Documentation baseline:** `main` at `43176f149bec87671bd6181dfdf4b465c069e6ae` (2026-12-29/30 repository head).
**Implementation status at baseline:** The existing intelligence foundation is implemented; the strategic counter-intelligence, agent exposure/capture/turning, and misinformation systems described here are not implemented.
**Branch rule:** Gameplay implementation must be done on a separate PR branch based on the latest `main`. Do not merge that PR to `main` without a separate explicit instruction.
**Scope of this documentation change:** Requirements only. No gameplay source, save data, balance values, or runtime behavior are changed by adding this guide.

---

## 1. Critical day-60 rule: preserve ordinary human scouting

This distinction is mandatory. Do not interpret the 60-day rule as a ban on human intelligence work generally.

### Human/ORDER actions available from Day 1

Human countries may continue ordinary Adventurer intelligence and exploration from the beginning of a world:

- Scout and investigate dungeons.
- Scout and investigate Demon Lords, their known territories, armies, parties, Vassals, guilds, and other valid existing intelligence targets.
- Use the existing `startAdventurerIntelOperation` scouting pipeline and existing dungeon exploration/raid systems subject to their current independent restrictions and costs.
- Receive and retain ordinary country-owned intelligence reports through their existing country dossier/report store.

These are collection and reconnaissance missions. They are **not** counter-espionage and must not be blocked by the counter-intelligence opening restriction.

### Human/ORDER actions blocked on Days 1–60

Human/ORDER countries cannot begin or run the new counter-intelligence or counter-misinformation operations during the first 60 in-game days. The restriction ends on Day 61.

Blocked before Day 61:
- Assigning Adventurer parties to the new national counter-intelligence duty/aggregate.
- Running counter-intelligence missions intended to detect, investigate, intercept, capture, or disrupt Demon Lord agents and informants.
- Running human/ORDER misinformation or deceptive intelligence-planting missions against Demon Lords or other factions.

At Day 61, those systems become available under their ordinary requirements, costs, and durations.

### Demon Lord actions during Days 1–60

Demon Lords may conduct counter-intelligence from Day 1. This includes player and rival Demon Lords. The human Day-60 gate must not be applied to Demon Lord operations.

### What humans know during the opening period

An ordinary human scouting mission may discover a Demon Lord, territory, dungeon, army, or other observable subject if its existing rules permit that discovery. It must **not** automatically reveal that the Demon Lord is conducting covert intelligence operations, and ordinary scouting must not silently become a counter-intelligence detection roll.

During Days 1–60, suppress human detection/reporting of Demon Lord covert intelligence operations because human/ORDER counter-intelligence is not yet available. Do not leak covert Vassal departures, targets, or mission details into public/world event feeds. This does not hide facts legitimately discovered through ordinary scouting.

The Day-61 gate is based on in-game `meta.day`, not global turn count, UI state, or wall-clock time. Test Day 60 and Day 61 separately.

---

## 2. Existing implementation to preserve and extend

At the documentation baseline, the following systems already exist:

- Demon Lord Vassal field operations: Scouting, Infiltration, and Informant, dispatched by `startDemonLordIntelOperation` and completed by `finishDemonLordIntelOperation`.
- Human country Adventurer intelligence operations: `startAdventurerIntelOperation` and `finishAdventurerIntelOperation`.
- Guild guest exploration and guild-funded dungeon exploration raids.
- Existing country-owned intelligence dossiers/reports, Demon Lord-owned dossiers/reports, confidence, verification, source provenance, freshness/staleness, and bounded report/fact storage.
- Knowledge-vs-Knowledge intelligence depth through `intelligenceKnowledgeOutcome`; Demon Lord field-report observer Knowledge already averages the Vassal and Demon Lord Knowledge.
- Existing prisoner custody and Demon Lord interrogation through `interrogatePrisoner`.
- Existing Vassal slot capacity/recruitment lifecycle.
- Existing rival Demon Lord AI and Intel Broker playstyle preferences for intelligence actions.
- Creature catalogue anatomy flags. Catalogue entries already expose `isHumanoid` and `canUseWeapons`; Dark Elf is already authored with both set to true and is universally summonable under its existing race requirement.

Existing foundations are not evidence that the new strategic counter-intelligence system is already implemented. `SYSTEMS.md` currently calls mature counter-intelligence and misinformation future integrations. Do not report this design as completed until source and tests exist.

### Existing function/file anchors (verify on latest main before coding)

- `engine.js`: `startDemonLordIntelOperation`, `finishDemonLordIntelOperation`, `startAdventurerIntelOperation`, `finishAdventurerIntelOperation`, `tickIntelOperations`, `interrogatePrisoner`, `partyKnowledgeIndex`, `partyOverallRank`, `vassalRecruitmentStatus`, `createVassal`, and the existing intelligence owner/report helpers.
- `data/monster_catalogue.js`: `characterTemplates`, the canonical `dark_elf` base entry, and generated Demon Lord race templates.
- `data/race_monster_catalogue.js`: race creature definitions and existing Knowledge/stat profiles for race summons.
- `demon-lord-simulation.js` and the current rival simulation/runner bridge: strategic playstyles and action preferences for rival Demon Lords.
- `dev.html` and the current world/adventurer UI: existing Demon Lord intelligence controls and country Adventurer party assignment UI.
- `tests/intelligence-system.test.cjs`, `tests/demon-lord-races.test.cjs`, `tests/vassal-recruitment.test.cjs`, plus focused world/rival integration tests.

Always fetch current `main` and the current versions of these files before implementation. Line numbers and file hashes can change.

---

## 3. Infiltration eligibility and humanoid disguises

A Demon Lord may send a loyal Vassal into an ORDER country disguised as a human to gather military and strategic information.

### Mandatory anatomy gate

A Vassal can perform **human-disguise infiltration only if** its actual canonical creature/race definition has both:

- `isHumanoid === true`
- `canUseWeapons === true`

Use the existing catalogue flags; they are already present. Resolve these attributes from the canonical creature definition (or an explicit canonical base combat profile) rather than guessing from a race display-name string. Do not make a non-humanoid eligible merely because it wears a helmet, clothing, or other equipment.

The current equipment/disguise validation remains a separate requirement: a valid disguise needs qualifying disguise gear/head covering, and the quality of that gear contributes to disguise quality in the opposed detection calculation. A head covering does not override the anatomy gate.

### Dark Elf fallback access

Every Demon Lord must have access to a qualifying humanoid option. If that Lord's available race/creature pool otherwise contains no qualifying humanoid, make the existing Dark Elf available as the fallback. Do not invent a new creature or duplicate its catalogue entry. The canonical Dark Elf already has `isHumanoid: true`, `canUseWeapons: true`, and existing universal summon access. Preserve its existing catalogue rank, Creation requirement, equipment rules, and combat values.

Other Vassal mission methods are not automatically subject to the human-disguise anatomy gate. Apply the gate specifically to methods/operation choices that require a humanoid to pass as human.

---

## 4. National counter-intelligence strength: country-wide, not tile-based

Human Adventurer parties obtain counter-intelligence work through their country's existing guild system. Guilds are mission/funding channels; they are not independent owners of intelligence dossiers.

The country's counter-intelligence capability is an **aggregate country-wide counter**, not a simulation of every tile, installation, or party's current position.

Calculate the defending country's aggregate strength when a relevant covert operation is resolved (or when a mission/assignment explicitly updates it). Inputs include:

1. Number of Adventurer parties currently assigned/working counter-intelligence for that country.
2. Each assigned party's average Knowledge rank.
3. Knowledge stat-point investments of the members (do not treat a Knowledge rank alone as the whole contribution).
4. Party overall rank.
5. The country's accumulated counter-intelligence experience from completed missions.
6. The country's national Knowledge/leadership capability and existing local-security data.
7. Completed protection/investigation mission effects, where relevant.

More capable parties must contribute more; additional parties should increase the national counter. The scoring function must be centralized and testable. Do not evaluate every party on every tile or create a tile-by-tile counter-intelligence map. Do not persist an exposure-stage entry for every Demon Lord/country pair.

A counter-intelligence assignment or mission may be unavailable while its party is deployed elsewhere. Make this availability follow the existing party status/mission lock rules. When the assignment ends, update the aggregate from the currently assigned parties rather than leaving a stale contribution behind.

### Mission-based contribution

Parties can undertake discrete guild jobs with their own costs, durations, and Knowledge-based outcomes. These missions affect the country's aggregate capability and/or counter-intelligence experience when the mission resolves. They do not have to provide their full completed-mission benefit immediately on dispatch. Active assignment contribution and mission-completion rewards must be represented separately so the same party or result is not double-counted.

Guilds pay their own mission costs from their separate treasury using the existing Gold/Silver/Copper wallet helpers. Reports and country-level counter-intelligence state are written to the country's single authoritative intelligence store; do not create guild-owned report copies, dossiers, histories, or duplicate intelligence records.

### Defender capabilities to derive

The national counter model must provide (or derive on demand) these inputs for the opposed roll:

- Defender Knowledge.
- Investigation capability.
- Surveillance capability.
- Counter-intelligence experience.
- Local security.

Derive them from existing country leadership, assigned Adventurer parties, party Knowledge investment/overall rank, completed mission effects, and existing target security data. Centralize any new numerical weights. Do not add a per-tile surveillance/security object.

---

## 5. One opposed detection roll — no progressive exposure tracker

Every applicable agent operation uses one opposed detection calculation based on the following five pairs:

| Attacking agent | Defending faction |
| --- | --- |
| Knowledge | Knowledge |
| Disguise quality | Investigation capability |
| Stealth capability | Surveillance capability |
| Agent experience | Counter-intelligence experience |
| Infiltration method | Local security |

Use the actual agent and target faction/subject values available at the time of the operation. Use Vassal/adventurer Knowledge and current stats/investment; derive stealth and experience from the existing profile, level, Veterancy, equipment, and relevant mission method where suitable. Do not create a second independent stat system when an existing stat or progression value already represents the capability.

The five pair comparisons feed one centralized relative-capability score and one random outcome roll. The roll chooses one of these outcomes:

1. **Unknown** — the operation remains undetected.
2. **Suspicious Activity** — the defender notices unexplained activity but cannot identify a person or employer.
3. **Agent Identified** — the actual agent is identified, but the employer/network is not.
4. **Employer Identified** — the responsible employer is identified without fully exposing the individual agent/network.
5. **Network Exposed** — the defender discovers the agent's employer and enough of the operation/network to expose the espionage activity.

Probability curve requirements:

- If the agent overwhelmingly outclasses the defense: overwhelmingly **Unknown**; a small Suspicious Activity chance; a very rare Agent Identified chance.
- If the defender overwhelmingly outclasses the agent: overwhelmingly **Network Exposed**; a small Employer Identified chance; a very small Agent Identified chance.
- Middle capability gaps produce mixed outcome probabilities, with stronger agents shifting toward Unknown and stronger defenses shifting toward the more informative exposure outcomes.
- Do not implement progressive stages such as Unknown → Suspicious → Identified → Employer → Network. Do not keep ticking an exposure meter or persist a history for every country/Lord pair. The operation gets one outcome roll; only a real discovered/captured/double-agent entity or a bounded report/event is persisted.

Centralize the probability curve and all weights/constants. Use an injectable/seedable random source in tests. Tests must assert direction and extreme-case behavior without depending on flaky unseeded Monte Carlo runs. Exact percentage values were not specified by the user; the implementing agent may tune centralized probabilities to satisfy the qualitative constraints and must document the selected values.

### Day-60 integration

For human/ORDER defenders on Days 1–60, do not run or report the new counter-intelligence detection outcome against Demon Lord covert operations. Their ordinary dungeon/Lord scouting continues, but is not a covert-agent detection path. Starting Day 61, resolve the opposed roll with the country's active counter-intelligence strength. Demon Lord counter-intelligence is active from Day 1.

---

## 6. What a defending faction can attempt after exposure

Exposure offers actions; outcomes must not be guaranteed by a simple status assignment.

### Capture

Capture is an attempt. The agent's **Body** rank and invested Body stats are the primary defensive factors in resisting capture. Compare the agent with the capturing party/security capability using the existing Body/rank model. A failed capture attempt must not silently place the agent in custody; it may escape, evade, or otherwise remain uncaptured according to the resolved result. Store custody only after a successful capture.

### Execute

Execution is an attempt against an agent who is actually capturable/in custody or otherwise explicitly in the defender's control. Do not automatically kill an exposed agent. Resolve success/failure using the operation's defined attempt rules and current agent/custody condition. A failed execution must leave the agent alive and in a coherent state.

### Release

The defender may release an agent already in custody. Release is a custody decision, not a stat contest; do not invent a failure chance for the defender's own administrative release choice. Record the release through the existing prisoner/custody lifecycle and update the agent's availability/allegiance consistently.

### Interrogation

Interrogation is an attempt to obtain information, not an automatic full disclosure. **Knowledge is the primary stat** for whether useful information is revealed and for report depth/quality. Use the existing `intelligenceKnowledgeOutcome` rank-vs-rank calculation, with the interrogator's Knowledge against the captive's Knowledge. For a human country, use the assigned party's average Knowledge (and relevant party investment/experience); for Demon Lord interrogation, use the Demon Lord's Knowledge as in the existing prisoner system. Apply any duration only through the existing formula/operation duration. Preserve source, confidence, verification, and fact depth in the owner's existing report/dossier.

Do not copy the whole source faction intelligence database into the interrogator's dossier. Only reveal facts the agent plausibly knows, and release each fact only at the Knowledge-derived depth supported by the captive/agent's knowledge.

---

## 7. Double agents and faction-specific allegiance rules

The following rules are hard restrictions, not probability modifiers:

- Human countries **can never turn a Demon Lord Vassal into a double agent**. An exposed/captured Vassal may be held, interrogated, executed, or released according to the ordinary outcome system, but there is no human Vassal-turning option.
- Human countries may attempt to turn other human agents into double agents. The attempt may fail; a successful turn changes the human agent's allegiance/assignment and enables the existing agent lifecycle to represent the double-agent role.
- Demon Lords may attempt to turn a human double agent into one of their Vassals. A successful conversion must require an available Vassal slot. If the Lord has no Vassal capacity remaining, the double-agent-to-Vassal option is unavailable and must fail preflight without side effects.
- ORDER agents should never voluntarily work with a Demon Lord unless the successful outcome is conversion into that Lord's Vassal. Do not give ORDER a routine neutral-cooperation chance.
- Neutral agents may work with Demon Lords without becoming Vassals, but this must be a low-probability outcome. Keep this distinct from formal Vassal recruitment.
- An ORDER Adventurer becoming a prisoner while spying for a Demon Lord is possible but should be very rare. Do not make this a routine source of Demon Lord Vassals.

Use existing prisoner and Vassal lifecycle functions and preserve the agent's real identity, race, stats, equipment, progression, and owner. Do not duplicate an agent as a second character while leaving the original active. Enforce capacity and allegiance restrictions before mutation.

---

## 8. Counter-intelligence and counter-espionage guild jobs

Use the existing timed intelligence-operation infrastructure. Each job has a distinct objective, eligible party, duration, cost, and Knowledge-based result. The initial job set is:

- **Identify Spies:** Improve agent identification and investigation capability.
- **Investigate Suspects:** Use a party's Knowledge to determine whether an actual discovered lead is an enemy agent; innocent leads must not automatically become spies.
- **Protect Intelligence:** Improve the country's protection of sensitive facts, reducing what successful hostile collection can extract.
- **Hunt Informants:** Search for and disrupt hostile informant networks/agents using the existing intelligence mission lifecycle.
- **Intercept Agents:** Attempt to intercept a known or detected agent; use the capture attempt rather than guaranteeing a capture.
- **Plant Double Agents:** Attempt to recruit an eligible human into double-agent service; enforce the hard faction rules in Section 7.

These jobs may update country investigation capability, surveillance capability, counter-intelligence experience, local-security readiness, and/or intelligence protection. Keep each outcome bounded and idempotent. Use existing guild mission wallet and country intelligence report ownership. Do not create per-tile assignments, duplicate dossiers, or a persistent record of every suspected person ever seen.

Demon Lords may run relevant counter-intelligence from Day 1 using their existing Vassal/AP/logistics pipeline. Human/ORDER guild counter-intelligence jobs are blocked through Day 60 and unlock on Day 61.

---

## 9. Intelligence protection

Intelligence protection is separate from detecting an agent:

- **Detection/security** makes an operation more likely to be noticed or identified.
- **Protection** limits which facts a successful operation can extract.

Protect valuable facts in the existing report/dossier model. Use bounded fact sensitivity/depth rather than assuming every successful infiltration reveals everything. At minimum distinguish ordinary/public observations from more sensitive military details such as troop composition, Demon Lord/Vassal location, strategic plans, and hidden dungeon defenses. A successful operation may still return shallow or incomplete information when high-value facts are protected.

Use existing Knowledge depth, report confidence, report provenance, and verification. Do not make intelligence protection a second global intelligence database or a per-tile fog/security map. Centralize sensitivity weights and keep report/fact lists bounded.

---

## 10. Misinformation

Misinformation is an intentional false claim/false report planted into an opposing faction's existing intelligence channels to influence its decisions. It must work in either direction.

Examples:
- A powerful Demon Lord falsely claims to have weak defenses or a depleted army to bait an attack.
- A Demon Lord who has just lost a major battle falsely claims to remain at full strength or to have strong reinforcements, discouraging an attack.
- A human country can run equivalent misinformation operations against Demon Lords after the human Day-60 gate expires.

Misinformation is not limited to weakening a target. It can exaggerate strength or weakness depending on the desired enemy behavior.

### Demon Lord operation costs and personnel

Every Demon Lord misinformation mission must require all three:

1. AP cost.
2. Currency cost.
3. A qualifying available loyal Vassal.

A Vassal cannot participate if already away, captured, released, dead, or otherwise unavailable. Use the existing Demon Lord AP, currency, Vassal, and mission availability validation. If the operation method requires a human disguise/infiltration, also enforce the humanoid anatomy/disguise rules in Section 3. Do not dispatch a fake report for free or without a Vassal.

Human/ORDER misinformation requires an eligible Adventurer party and a country/guild-funded mission with its own cost and duration. It is unavailable until Day 61.

### Report handling

Store false claims in the receiving faction's existing intelligence report/dossier store as claims with provenance, confidence, and verification status. Do not overwrite a known verified true fact. Do not alter the source owner's true internal facts. False and conflicting claims should be challengeable through independent scouting, Investigation, corroboration, or Protect Intelligence/verification operations. Reports must distinguish:
- what was claimed,
- who/what source supplied the claim,
- confidence in the claim,
- whether it has been independently verified,
- when it was obtained and when it becomes stale.

Misinformation must not silently grant the receiving faction facts the source has not chosen to claim, nor expose the source's actual dossier. Reuse bounded reports and the existing owner-specific sharing/trade delivery mechanisms.

---

## 11. Vampiric Demon Lord Knowledge advantage

The Vampiric Demon Lord race must be the strongest of the Demon Lord races at intelligence operations by adjusting its Knowledge ranks. This is a race-stat design requirement, not a separate covert-intelligence-only multiplier.

Preserve the Vampiric race's existing conditional Body/Magic racial effects. Do not remove or rewrite them to make room for Knowledge. The Vampiric Knowledge adjustment should make its effective Knowledge superior to other Demon Lord race profiles for otherwise equal stat investment, while respecting the existing rank/SS rules and not adding another stat/resource system.

**Unresolved numerical tuning:** The user specified the relative goal (Vampiric is best at intelligence through Knowledge-rank adjustment) but did not approve an exact number of rank steps. A previous assistant suggested +2 effective ranks, but that numeric value was not expressly approved. Before gameplay edits, the implementation proposal must state the exact canonical base-rank/racial-rank adjustment it recommends and how it compares with the Elf's existing +1 Knowledge race bonus. Do not misrepresent the unapproved +2 suggestion as a confirmed rule. The source implementation must use the existing canonical Demon Lord stat-rank path, not a hidden multiplier that applies only to intelligence calculations.

---

## 12. Performance, persistence, and ownership constraints

These constraints are mandatory:

- No per-tile active counter-intelligence state, surveillance loops, or country-by-country map traversal.
- No per-Lord/per-country progressive exposure meter or stage history.
- No duplicate intelligence database. Keep one Demon Lord owner store and one authoritative intelligence report/dossier store per country.
- Guilds are the host country's extension, collection channel, and funding source; their missions update the country's records once. Guild and country treasuries remain separate.
- Persist only actual ongoing operations, compact country-wide counter values/experience, bounded reports/claims, and actual agent outcomes (custody, execution, release, double-agent conversion). Do not persist a record for every possible agent/territory/country combination.
- Rival Demon Lord operations must fit the current unified Demon Lord record/cohort lifecycle. Do not load all 4,999 Lord states to calculate one national counter-intelligence roll. Evaluate only the involved Lord, agent, target country, and relevant active assigned parties/records.
- Use existing operation ticks and due-turn scheduling rather than a new full-world-per-turn simulation loop.
- New fields must be additive and default safely when absent. No save-format/schema/version bump, IndexedDB migration, cloud-save protocol change, destructive conversion, or duplicate persistence pipeline is authorized.
- Reuse existing bounded report/dossier caps, provenance and freshness. Keep mission completion idempotent so a due operation cannot charge or reward twice after reload/retry.

---

## 13. Required implementation tests / acceptance criteria

A complete implementation is not done until all of the following have regression coverage:

### Opening 60-day boundary

- Day 1 human country can launch ordinary dungeon scouting and ordinary Demon Lord/Lord-target investigation.
- Day 60 human ordinary scouting/investigation still works.
- Day 1 and Day 60 human/ORDER counter-intelligence assignment, Identify Spies, Investigate Suspects (as counter-espionage), Hunt Informants, Intercept Agents, Plant Double Agents, and misinformation are rejected/disabled without charging or reserving party state.
- Day 61 those human/ORDER counter-intelligence and misinformation operations become available when otherwise eligible.
- Demon Lord counter-intelligence is allowed on Day 1 and Day 60.
- Human ordinary scouting before Day 61 does not expose Vassal covert-operation dispatch, target, or result as a covert spy discovery. It may still reveal legitimately scouted Demon Lord/dungeon facts.

### Agent eligibility and disguise

- A non-humanoid Vassal cannot perform human-disguise infiltration even with a helmet/head covering.
- A humanoid with `canUseWeapons: false` cannot perform it.
- A canonical entry with both flags true can qualify subject to disguise gear and ordinary mission requirements.
- Dark Elf fallback is available to every Demon Lord race pool that otherwise lacks a qualifying humanoid; no duplicate Dark Elf catalogue entry is created.
- Non-disguise Scouting/Informant options retain their appropriate existing eligibility.

### Opposed detection

- All five attacker/defender factor pairs change the single centralized detection calculation in the expected direction.
- Superior agent tests overwhelmingly produce Unknown; weaker suspicious/identified outcomes remain possible at the required low rates.
- Superior defender tests overwhelmingly produce Network Exposed, with smaller Employer Identified and very small Agent Identified probabilities.
- No progressive stage/history is created or updated. One relevant operation creates only one detection roll/outcome.
- Human/ORDER defender detection is suppressed for Demon Lord covert operations through Day 60 and activates on Day 61.

### Country aggregate and missions

- Counter-intelligence strength increases when more/more-capable parties are assigned; higher party overall rank, Knowledge rank, and Knowledge investment matter.
- Removing/finishing a party assignment removes its active contribution; mission-completion experience/rewards are applied once.
- Multiple simultaneous missions do not double-count the same party or completion reward.
- Guild money is debited from the guild wallet; country and guild treasuries remain distinct.
- No per-tile security/party assignment state or unbounded exposure history is created.

### Exposure, capture, interrogation, and double-agent rules

- Capture is an attempt; Body is its dominant stat factor; failure does not create prisoner custody.
- Execution is not an automatic consequence of exposure; failed attempts do not kill the agent.
- Release clears custody through the canonical prisoner lifecycle.
- Interrogation can yield little or no information; Knowledge is the primary determinant and report depth uses `intelligenceKnowledgeOutcome`.
- Human/ORDER can never turn a Demon Lord Vassal into a double agent.
- Human/ORDER may attempt to turn human agents; a failed attempt leaves allegiance unchanged.
- A Demon Lord may turn a human double agent into a Vassal only if a Vassal slot is available; no slot means no option/no partial mutation.
- ORDER-to-Demon-Lord cooperation is never routine and can happen only through Vassal conversion. Neutral cooperation without Vassal status remains possible but low probability.
- Captured ORDER Adventurers spying for a Demon Lord remain very rare.

### Misinformation and protection

- Demon Lord misinformation rejects missing AP, missing currency, missing/ineligible Vassal, or unavailable Vassal without partial mutation.
- Human misinformation is unavailable through Day 60 and available Day 61 subject to costs/eligibility.
- Both weak-looking and strong-looking false claims can be planted to influence an enemy's attack decision.
- A false claim never overwrites the origin faction's true internal fact or a verified fact in the recipient's report store.
- Reports preserve source/provenance, confidence, verification, acquisition turn/day, and staleness.
- Independent verification can challenge misinformation; protected high-sensitivity facts are not all revealed by a successful infiltration.

### Persistence/performance/regression

- Save/load preserves active operations, party availability, country aggregate/experience, actual agent custody/allegiance, and report/claim provenance.
- Completing the same operation twice cannot double-spend, double-capture, double-recruit, or duplicate reports.
- No migration, schema/version bump, cloud protocol change, or destructive save rewrite occurs.
- Existing intelligence, guild economy, Vassal/prisoner, Demon Lord race, rival simulation/cohort, save/load, and configured full test suites continue to pass.

---

## 14. Recommended implementation boundaries

This guide is the complete behavioral requirement. It does not authorize unrelated combat, race catalogue, diplomacy, guild ownership, or save-pipeline redesign.

Likely source integration points include `engine.js`, current guild/adventurer and Demon Lord UI files, rival Demon Lord action selection/runner integration, catalogue definitions for the Dark Elf/Vampiric Knowledge requirements, and focused tests. The implementer must inspect actual current-main call sites and may adjust the exact file list before proposing edits.

Before changing gameplay code, the implementing agent must provide the user the exact proposed source/test file set, behavior, test plan, balance constants requiring judgment, PR branch, and save impact for approval. Update this guide/spec if the approved implementation plan changes a requirement. Implement and validate only on a separate PR branch. Do not merge.

No gameplay code or tests are changed by this specification/guide PR.
