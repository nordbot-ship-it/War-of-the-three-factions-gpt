# Counter-intelligence, covert operations, and misinformation — implementation guide

**Status:** Requirements approved; gameplay implementation is in progress on PR #61. This file remains the standalone handoff for an agent who has not read the design conversation.
**Implementation branch:** `docs/counter-intelligence-implementation-guide-20261230` (PR #61, targeting `main`, draft, not merged).
**Implementation baseline:** `main` commit `0b68da648f0244f3d1ed04d1e9b54818abab563e`, merged into the working branch before gameplay implementation.
**Existing foundation:** The ordinary intelligence/report/dossier, guild wallet, timed-operation, Adventurer registry, Vassal, prisoner, and rival-Demon-Lord pipelines were already implemented. The new strategic counter-intelligence, exposure/capture/turning and misinformation layers are being added on this branch.
**Branch rule:** Continue implementation on this PR branch or a successor implementation branch. Do not merge to `main` without a separate explicit user instruction.
**Save scope:** New fields are additive inside existing country/Demon Lord intelligence and operation state. No schema/version bump, migration, or cloud-save protocol change is planned.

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

**Implemented balancing value on PR #61:** Vampiric receives +2 effective Knowledge rank steps through the existing canonical Demon Lord race-stat profile. The race's current conditional Body/Magic effects remain unchanged. This is stronger than Elf's existing +1 Knowledge racial bonus. Effective ranks remain clamped by the existing canonical stat-rank/SS rules; no covert-intelligence-only multiplier is used.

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


---

## 15. Implementation snapshot on PR #61 (2026-12-30)

This section records the actual current branch behavior and supersedes earlier statements in this guide that described these systems as entirely future work. Keep the status accurate as code/tests evolve.

### Engine entry points added

- `vassalCanPassAsHuman(vassal)`: resolves the canonical creature definition and requires both anatomy flags.
- `getCountryCounterIntelligenceProfile(state, countryId)` and `getDemonLordCounterIntelligenceProfile(state)`: derive aggregate defender capabilities on demand.
- `startOrderCounterIntelligenceMission` / `startDemonLordCounterIntelligenceMission`: guild-funded national jobs or Vassal/AP/Zenny/ration Demon Lord jobs.
- `startOrderMisinformationOperation` / `startDemonLordMisinformationOperation`: timed, funded misinformation dispatches.
- `resolveCounterIntelligenceDetection`: a single five-factor roll and one of five terminal outcomes. It writes a compact exposure only when the outcome is not Unknown.
- `resolveCounterIntelAgentAction`: capture, execution, interrogation, release and double-agent actions, each with preconditions and attempt results.
- `getCounterIntelligenceDashboard`: existing-owner status/profile/report UI data.
- `intelligenceFactSensitivity` / `applyIntelligenceProtectionToFacts`: filter high-sensitivity facts without replacing the Knowledge-derived report depth.
- Existing `tickIntelOperations` now dispatches the new objective types through the existing due-turn pipeline; normal turn advancement calls the same tick.
- Rival Demon Lord strategic actions can choose counter-intelligence and paid misinformation when an eligible Vassal, AP, Zenny and rations are available.

### Actual detection math

For rank index F=0 through S=6, the opposed component differences are:

`knowledgeDiff = agentKnowledgeIndex - defenderKnowledgeIndex`

`disguiseDiff = disguiseQuality - investigation`

`stealthDiff = stealthCapability - surveillance`

`experienceDiff = agentExperience - counterIntelligenceExperience`

`methodDiff = infiltrationMethodCapability - localSecurity`

The centralized score is:

`score = knowledgeDiff*8 + disguiseDiff*0.28 + stealthDiff*0.28 + experienceDiff*0.22 + methodDiff*0.22`

The absolute score divided by 60 (clamped to 0–1) linearly interpolates between the neutral and extreme distributions:

| Outcome | Neutral | Overwhelming agent advantage | Overwhelming defender advantage |
|---|---:|---:|---:|
| Unknown | 40% | 97% | 0.05% |
| Suspicious Activity | 30% | 2.5% | 0.15% |
| Agent Identified | 17% | 0.4% | 1.5% |
| Employer Identified | 8% | 0.08% | 8.3% |
| Network Exposed | 5% | 0.02% | 90% |

These are centralized tuning values, not a per-country progression tracker. One roll occurs per applicable completed agent operation. Days 1–60 suppress human-country detection of Demon Lord covert operations; normal human scouting is not suppressed. Demon Lord detection of human covert operations remains active from Day 1.

### Actual country-wide aggregation

An active country counter-intelligence operation contributes approximately:

`12 + partyKnowledgeIndex*5 + partyOverallRankIndex*3 + min(12, averageKnowledgeInvestment*0.5)`

The country score adds completed experience and bounded investigation/surveillance/local-security bonuses, then clamps to 0–100. Defender Knowledge is derived from the national leader and active-party Knowledge, with experience progression. Investigation, surveillance and local security are derived centrally from that score, national Knowledge/security and the relevant capability bonuses. No tile-level assignments or scans are stored.

Demon Lord defensive profiles use active Vassal assignments, Demon Lord Knowledge, counter-intelligence experience, existing trap counts/floors and bounded bonuses. The current local Demon Lord profile is authoritative; foreign target snapshots can supply the target Lord's Knowledge/experience/security inputs to an Adventurer operation.

### Mission costs and completion rewards

- Human counter-intelligence: only Day 61+; guild wallet pays. Default copper-equivalent price is `250 + durationDays*125 + guild mission rank surcharge`, converted to the guild denomination by existing helpers. Duration is 1–14 days (UI offers 2/3/5/7).
- Demon Lord counter-intelligence: Day 1+; loyal, available, level-10+ Vassal; AP `8 + floor(durationDays/2)`; Zenny `35 + durationDays*15`; two rations per day.
- Demon Lord misinformation: requires AP (default 10), Gold/Silver/Copper (default `75 + durationDays*25`), two rations per day, and a loyal available level-10+ Vassal.
- Human misinformation: only Day 61+; requires an active home-country party and guild wallet; default copper-equivalent cost `500 + durationDays*200`.
- Completion uses Knowledge outcome/depth and grants `experienceGain = clamp(2 + level + floor(durationDays/2), 2, 12)`; capability increment uses `scale = clamp(4 + level*2 + floor(durationDays/2), 5, 22)`. Identify Spies/Investigate Suspects improve investigation; Hunt Informants/Intercept Agents improve surveillance; Protect Intelligence increases fact protection; Intercept Agents also improves local security; Plant Double Agents increases double-agent experience.
- Misinformation itself is subject to the same opposed detection roll. Interception of a fully exposed network marks the operation intercepted and does not deliver the false claim. Other outcomes permit delivery as an explicitly false, unverified, confidence-rated claim. These claims are added to the recipient's existing report and relevant dossier without overwriting verified facts. A delivered claim is written to the recipient's existing report and relevant country/Demon Lord dossier; it does not overwrite source truth.

### Actual agent action math and restrictions

- Capture chance: `clamp(50 + (defenderBodyRankIndex - agentBodyRankIndex)*11, 5, 95)`. ORDER Adventurers caught spying against a Demon Lord receive an additional very-low cap (1–8%) so their capture/prisoner outcome is rare.
- Execution can only be attempted after capture; chance `clamp(60 + bodyDifference*7, 10, 95)`. Successful Vassal death uses the canonical Vassal death lifecycle.
- Interrogation is an attempt. Success chance is `clamp(50 + KnowledgeAdvantage*10, 5, 95)`; information depth/confidence comes from the existing `intelligenceKnowledgeOutcome`. Identity is shallow; Knowledge rank, affiliation, employer and operation details are included only when the resolved depth supports them. The operation stores a bounded snapshot of facts actually known to the captured agent, and interrogation releases only facts whose required depth is met. When an exposure came from a field operation, its bounded snapshot of agent-held facts is also released only when each fact's required Knowledge depth is met.
- Human countries cannot turn a Vassal. They can turn eligible human agents into double agents. Demon Lords can turn only an already recruited human double agent into a Vassal and only if capacity exists. Neutral human cooperation without Vassal status is a separate 12% chance.
- A human successfully turned by a country remains active and embedded in the original Adventurer party with a hidden double-agent flag, allowing the person to continue operating covertly. When that party is detected, the double-agent member is selected as the identified individual. If later captured by a Demon Lord, the agent is removed from that party; conversion into a Vassal removes the human from the old party permanently. A released captured human may return to the original party if it has room.

### Actual information protection tiers

Fact sensitivity 0 is generic, 1 is ordinary strength/rank/leader/population, 2 is military composition/forces, 3 is precise location/plans/reinforcements/Vassal command data, and 4 is hidden traps/secrets/hidden dungeon defenses. Protection score removes one highest sensitivity tier for each 25 points: 0 permits tiers 0–4; 25 permits 0–3; 50 permits 0–2; 75 permits 0–1; 100 permits only tier 0. Knowledge report depth remains separately Knowledge-derived.

### Known integration boundaries to verify before closing the PR

- The country UI and local Demon Lord UI expose the new missions and captured-agent actions. Ordinary Adventurer scouting has a Day-1 target selector including Demon Lord.
- Rival Demon Lord CI and misinformation decisions use the current per-Lord simulated engine state and existing unified-record/cohort persistence. Country counter-intelligence exposure state generated during rival simulation is now included in the existing shared-world diplomacy/intelligence delta: `rival-runner.js` emits the country CI object and `demonLords` dossier bucket; `index.html` merges exposures by ID and preserves cumulative country capability values. This path has a focused regression in `tests/rival-diplomacy-ai.test.cjs`.
- Remaining boundary: when an Adventurer party spies on a foreign rival Demon Lord using only an external target snapshot, the detection formula can use that snapshot, but the new exposure is not yet written back into that foreign Lord's unified record. Do not claim foreign-rival exposure persistence complete until this reverse-direction writeback is implemented and tested.
- No database/schema/version migration or cloud-save protocol change is present.
- The configured GitHub Actions run must be green on the latest PR head before marking this implementation verified. Earlier successful runs predate the most recent updates and do not certify the current head.
