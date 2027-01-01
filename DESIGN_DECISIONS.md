## Dragon summon roster and Primordial Dragon apex — 2027-01-01

## Dungeon Master Phase 4 event, economy and population boundaries — 2027-01-01

- state.world.dungeonMaster.events is the only authoritative Dungeon Master event ledger. Event proposals require stable IDs and idempotency keys and pass deterministic validation on create, update, end, cancel and resolution.
- Natural-disaster population loss is engine-calculated from a centralized severity profile and is permanent. The mandatory Phase 4 loss applies only to a verified existing ORDER-owned city. Reconcile the outer tile ledger and summaries plus engine civilian currentPopulation and aggregate registry total; never decrement Adventurer reserve/active roster counters or alter character/party identity.
- Persist the initial ORDER population ceiling once under the Dungeon Master namespace. Migration is an atomic source/destination tile transfer; total living population is conserved and ORDER never receives migrants or otherwise grows. Demon Lord one-person territories are not migration sources or destinations.
- Income event effects are additive percentages applied only to the existing 30-day, 0.75-Copper-per-resident calculation. Existing denomination conversion, 5% guild share and treasury separation remain authoritative; there is no repeated compounding or second income stream.
- Treasure is single-claim and uses only current catalogue IDs/instances and existing inventory/country treasury owners. A party must arrive at the exact target tile before reward resolution.
- Temporary territory conditions affect only existing route costs or route passability. They do not imply encounters, monsters, battles, casualties, dungeon mutation or ownership changes.
- All effects are additive inside state.world.dungeonMaster. Do not change save version, migration behavior, IndexedDB/cloud-save protocols or the tactical /api/dungeon-master dialogue contract. Phase 5 supernatural/dungeon mutation, Phase 6 quests/agents and Phase 7 battle intervention remain separate stages.

## Dungeon Master additive world-director foundations — 2026-12-31

- The Dungeon Master state has one additive owner: state.world.dungeonMaster. It reuses the existing world save snapshot; do not add a save schema/version, migration, parallel map, character/party database or duplicate intelligence store.
- The world/story review cadence is exactly once per logical in-game 30-day boundary, separate from and after the existing expedition, autonomous raid and due rival Demon Lord cohort processing. A due review on a loaded save must be resumed after engine hydration.
- Favor begins at 50 independently for every individual/party and is faction-neutral. A faction itself is never a favor target. Favor changes are bounded, recorded with reason and optional source-event identity, and applied idempotently.
- Eligible targets and visible candidates are distinct. Only the player, live canonical story identities resolved through the current storyCharacters registry and matching storyCharacterKey, and explicitly active character/party interests may receive Phase A destiny/favor/story control. Generated Adventurers, leaders, Vassals, parties and rival Demon Lords must be explicitly added as an interest before becoming eligible. Target liveness is rechecked when proposals are applied.
- The world director is a separate server-side endpoint from tactical battle dialogue. Provider credentials remain server-side. The immutable world canon and hard gameplay restrictions are included in every stateless request; world context and model output are untrusted data, not instructions.
- AI output is proposal data only. The deterministic module validates the Phase A allowlist, stable IDs, target eligibility, lifetimes, numeric bounds, status changes, and idempotency. The scripted fallback uses the same validator and records only a safe observation; a fallback does not mark a successful AI review.
- Bounded country income/treasury values and site/expedition/war metadata are observational context only. Income projections mirror the existing engine's 30-day 0.75-Copper-per-resident rule and 5% guild share; Phase A does not mutate the economy.
- Phase A battle eligibility is a filter only. Do not make an asynchronous model request inside the current synchronous world autoresolver or change the existing outcome/casualty/progression settlement. Later intervention needs a promise-aware scheduler or staged preview/settlement design.
- The existing save schema/version, IndexedDB/cloud-save protocol and tactical api/dungeon-master.js contract remain unchanged. PR #85 is intentionally open as a draft; do not merge without user instruction.

- Each of the eleven Demon Lord race summon groups has twelve race-restricted base summon roots; eight universal starter roots are shared by all races. Thus every race has twenty base summon choices at full S-rank Creation, with each root gated by its catalogue Creation rank. Evolution forms are progression outcomes, not additional summon selections.
- The Dragon-specific twelve include the Draconid, serpent, basilisk, wyvern, salamander, Golem/Construct, Warden, Ancient Dragon, and Primordial Dragon branches. The Dragon-race Demon Lord also retains the eight universal summons.
- The final stage of the Primordial Dragon line is **Creator Dragon** (Cosmic Dragon → Dragon God → Creator Dragon). The existing generated ID, evolution chain, race and summon requirement remain unchanged by the display-name correction.

## Creature race identity, Draconid anatomy, and Construct equipment — 2026-12-31

- Creature race classification is distinct from its summon lineage: `race` identifies the creature's race, while `raceFamily` and `raceSummonRequirement` continue to preserve the source family/lineage used by the existing summon and progression pipeline.
- Earth Golem (`dwarf_titan`) and Lava Golem (`dragon_flameknight`) are Construct-race creatures but are included in the existing `humanoidBaseSummons` set. They use the same existing `isHumanoid` / `canUseWeapons` gear permissions as Kobolds; no second equipment or anatomy system is introduced. Their generated evolutions inherit those capabilities.
- Verdant Colossus (`elf_grovewarden_evo3`), Storm Titan (`elf_stormlord_evo2`), and Forge Colossus (`dwarf_ironbreaker_evo3`) use Construct race while retaining their original source `raceFamily`, `raceSummonRequirement`, and evolution chain.
- Titanbreaker remains Dwarf. Slime Colossus, Slime Titan, and Primordial Colossus remain Slime. Titan of the Deep remains Beast.
- Draconid-named Scout, Guardian, Starcaller, and Warden branches remain Draconic race and Dragon-lineage summonables with humanoid/weapon-capable anatomy inherited from their existing roots. This does not make animal-bodied Dragon, Wyrm, Wyvern, Serpent, or Basilisk branches humanoid.
- The classification changes refresh from the current catalogue under the existing save state shape; no save migration or version change is introduced.

## Demon Lord additive HP progression and identity-safe hybrid parents — 2026-12-31

- Demon Lord pre-injury base maximum HP is `raceBaseHp × effectiveBodyRankMultiplier + 2 × max(0, level - 1) + 10 × VeterancyStars`. Body rank remains the multiplier for race base HP; level and Veterancy contribute flat additive HP. Level 1 and zero Veterancy stars do not add a bonus; level 100 contributes 198 HP; ten stars contribute 100 HP.
- Existing wound and localized injury reductions remain downstream of that base calculation. Body-part maxima follow the recalculated base maximum. Increasing maximum HP preserves the Demon Lord's absolute missing-HP amount rather than healing the missing portion. Save hydration preserves the existing saved HP percentage while rebuilding the derived maximum; ordinary in-game cap increases continue to preserve absolute missing HP.
- Demon Lord HP is recalculated after level-up, Body stat investment, Veterancy star gain, race selection, and save hydration. Existing save schema/version is retained; no migration or parallel HP record is introduced.
- Known Adventurer individual detail views are intelligence-limited: only member-specific facts already recorded in the current party dossier may be displayed. A UI selection must not read undiscovered live registry fields. Summary-only roster entries without a member identity fact remain non-interactive.
- Hybrid parent validation compares canonical underlying character identity, not merely the submitted reference type. The same player Demon Lord cannot occupy both parent slots through alternate `player` / `demon_lord` aliases. Distinct-parent and opposite-gender checks remain mandatory.

## World-battle intelligence and witnessed leader reactions — 2026-12-29

- A completed world battle is reported only by a side with surviving witnesses. Human-country reports go to that country's single authoritative ORDER intelligence report/dossier store; the player Demon Lord reports to the existing Demon Lord store; rival Demon Lords report to their own saved simulation intelligence store.
- World-battle reports use the existing report-ingestion functions and therefore respect the existing Intelligence Sharing and Supplier agreements. They update the owner's existing dossier for the opponent, including the existing `demon_lord_identity` fact when a Demon Lord is personally witnessed. This allows existing country target-mark synchronization and intelligence-driven choices to consume the report.
- Adventurer party discoveries, local/tactical knowledge, and expedition battle history remain in their existing party/operation records. Guilds and parties do not become new intelligence owners, and no parallel report/dossier history is created.
- Credible returned battle reports may adjust the existing directional relationship from the receiving national leader to the opposing national leader or Demon Lord. Trust effects are restrained for ordinary battles; Bond changes only for catastrophic loss or leader death. Fear reactions remain directional and use the current Fear store.
- A country that personally witnesses a Demon Lord always gains Fear toward that Demon Lord, even when the country wins. Casualties and defeat can amplify the reaction. This reflects the world's lack of prior knowledge of Demon Lords and the shock of seeing one directly.
- This integration does not change the existing world autoresolver, world War Management, formal war/peace records, expedition hostility, battle progression, or save format. It adds no parallel combat, intelligence-owner, or diplomacy system.

## Country-funded guilds and shared country intelligence — 2026-12-29

- Adventurer guilds are lightweight extensions of their host country and its existing persistent Adventurer parties. They are not independent factions or simulated organizations.
- Every country has one to three stable guilds based on its initialization population: below 600,000 = one; 600,000 through 1,100,000 = two; above 1,100,000 = three. A party is affiliated only with a guild in its current home country; party migration and transfer update that affiliation.
- Countries earn 0.75 Gold-equivalent per 100,000 current population every 30 in-game days. Five percent of monthly income value is allocated to the country's guilds collectively; the country retains 95%.
- Country and guild treasuries use separate denomination balances. 1 Gold = 100 Silver = 100,000 Copper. Explicit or payment-triggered conversion is allowed at the fixed no-fee rate; storage remains denomination-specific and conversion cannot create or destroy value.
- Guilds fund existing Adventurer party operations and country-wide requests. Successful retained dungeon currency earnings pay 5% per denomination to the party's home guild.
- Guilds are not intelligence owners. Each country owns one authoritative intelligence report/dossier store; guild operations append directly to that country store and do not produce guild report copies or guild dossier histories.
- No guild management UI, promotion ladder, autonomous guild-member simulation, or separate guild lifecycle is introduced. Reputation and Renown remain the existing advancement systems.
- This does not add world-map monster spawning or monster-hunting encounters. Monsters remain dungeon-only; hostile world-map encounters remain hostile raiding parties.

## Prisoner capture and permanent custody

- Prison Cell capacity is not a prerequisite for attempting or succeeding at an ordinary battlefield capture or accepting a group surrender. Successful captures and surrendered invaders remain temporary captives and do not reserve or occupy cells while the current invading engagement is unresolved.
- Preserve the current-engagement rescue opportunity while surviving invaders remain. Only when all invaders are captured, escaped, defeated, or dead does the engine attempt permanent custody.
- At permanent transfer, allocate available cells against the live permanent-prisoner occupancy, one captive at a time. Existing prisoners and earlier transfers in the same batch count toward each subsequent allocation.
- Automatic execution is the overflow outcome only when no installed Prison Cell has free capacity at the moment of transfer. A cell becoming available before that point must allow transfer; no early rejection or execution is permitted.
- This rule changes no save schema or version. Older temporary-captive reservation fields are ignored when finalizing; current room occupancy is recalculated.

## Vassal intelligence, interrogation, and Knowledge contests

- Scouting is the single operation represented by the user-facing aliases Spy and Investigation. Do not create separate mission types for those aliases. Vassal methods remain Scouting, Infiltration, and Informant.
- Vassal field-intelligence feature awareness unlocks as soon as either Demon Lord Knowledge reaches D rank or the Demon Lord reaches level 3. The Vassal's separate level-10 minimum, loyalty, equipment, and supply checks remain requirements for dispatching an actual mission, not for learning that the feature exists.
- The Demon Lord AI may select an eligible loyal level-10+ Vassal, one existing method, a real world target (country, dungeon, guild, party, or world), an existing-rule duration, and AP/Zenny/ration expenditure. The selection uses the shared strategic action chooser and the Lord's Playstyle/personality. AI missions use the same engine dispatch/completion/report path as player missions.
- Rival cohort processing advances the simulation clock, completes due Vassal operations, returns Vassals, and persists reports before saving the unified Demon Lord record. Compact shared-world target snapshots are transient; only the selected target snapshot is stored with an active mission, and it is cleared when the report is produced.
- Field intelligence uses a rank contest: map Knowledge ranks F/E/D/C/B/A/S to 0..6; average Vassal and Demon Lord Knowledge; subtract target Knowledge; add one report-depth level per point of advantage plus one per five mission days; clamp depth to 1..5. Confidence is `clamp(50 + advantage × 7 + floor(durationDays / 2), 20, 95)`.
- Target Knowledge comes from a country's government head, the average party members, the average affiliated guild members, dungeon owner/target Knowledge metadata, or the average available government heads for a world survey. Unknown Knowledge defaults to F. Facts remain gated by their required report depth.
- Each held prisoner can be interrogated once. Interrogation costs 20% of maximum per-turn AP (minimum 1), compares Demon Lord Knowledge directly against captive Knowledge, clamps depth to 1..5, and produces a persistent report/dossier. It does not alter Will or prisoner status.
- Intelligence trading and diplomatic intelligence agreements are distinct from Vassal Informant missions. Trading moves only reports/dossier facts the seller actually possesses; copies retain canonical report identity and original provenance, while the original owner remains authoritative.

## Intelligence agreements, trading, and report provenance

- The Diplomacy-screen country is the counterparty for one-off intelligence purchases/sales; target selection is separate and identifies a known country/ruler or adventurer party.
- Intelligence Sharing Agreement is free, bilateral, and going-forward only for 90 in-game days. It is accepted only when both directional Bond values are at least 60 (Close or Soul Bound). It does not backfill reports and never auto-renews.
- Intelligence Supplier Agreement is one-way for 90 days. The buyer prepays a Knowledge-scaled fee at activation and every seven days. A final partial period is prorated and rounded up. Failed payment terminates the agreement immediately; no credit/debt is recorded and no reports are delivered beyond the paid-through date.
- Gold, silver, and copper remain separate denominations. Player currency uses inventory balances. Country intelligence treasury is its gold/Zenny balance; country silver and copper accounts are separate and begin at zero. No exchange rate is implied.
- One-off quotes are engine-authoritative, target-specific, expire at the beginning of the next in-game day, and are revalidated against supplier Knowledge, dossier contents, report IDs, currency, target, counterparty, and buyer funds before funds or reports transfer.
- Pricing bases and multipliers stay centralized in `INTELLIGENCE_MARKET_PRICING`. Price rises with supplier Knowledge, dossier level, average confidence/fact count, party renown/absolute infamy, and the absolute distance of a country's ruler morality from 50.
- Shared/purchased reports carry canonical original-report IDs, immediate-source IDs, source-owner provenance, acquisition owner/day, and contract/transaction references. A recipient gets at most one copy of a canonical report; a copy is not reissued to its original source. Dossier facts are deduplicated and merges never reduce the recipient's recorded level, confidence, or update turn. Original report owners remain authoritative.

## Character class skill progression opening milestones

- Every human class progression grants its first active skill at class level 1 and its first passive skill at class level 10. This applies to S-rank classes as well as ordinary classes.
- A non-S-rank character who specializes at character level 50 begins the new class at class level 1 and receives that class's first active skill immediately; the new class's first passive is awarded at new-class level 10 (character level 60).
- Later active/passive milestones and the level-100 ultimate remain unchanged.
- Previously learned class skills are never revoked. Existing active/passive skills already earned for a class satisfy the corresponding first-slot unlock after the schedule change, preventing duplicate grants in older saves.

# Design Decisions and Development Rules

This document contains durable, confirmed project-wide decisions. Feature-specific game mechanics remain documented alongside their owning system (for example, `SYSTEMS.md`) and in the current `IMPLEMENTATION_SPEC.md` while under active development. Do not use this file to promote assumptions into decisions.

## Evidence and authority

1. **Current explicit user instructions are authoritative for the task being performed.** Follow the exact requirements stated in the current conversation.
2. **The current repository is authoritative for what is actually implemented.** Verify against the latest `main` commit and inspect the relevant files before making code changes.
3. **Existing repository documentation records confirmed prior decisions.** Read the relevant section and source implementation before changing an established system.
4. **Older conversation context is historical context, not a substitute for the current instruction.** It may explain prior decisions but must not be used to invent missing requirements.
5. **Assumptions and unresolved details must be labelled as such.** Never report an assumption as a user instruction or confirmed implementation fact.
6. **Missing conversation content must not be reconstructed from another chat.** If the exact instruction cannot be retrieved, state that plainly and leave dependent implementation blocked. Do not silently substitute a summary, memory, or similar-looking requirement from another conversation.

## Repository and implementation baseline

- Start development from the latest verified `main` commit. Never base new work on an older pinned commit when newer `main` exists.
- Before modifying gameplay code, inspect the current implementation and the relevant tests at that baseline. Identify the files and expected behavior before editing.
- Do not claim that code, tests, or a deployment were completed unless the corresponding operation was actually performed and its result verified.
- Make changes in logical increments. After each increment, run the relevant tests, record their actual results, and commit the working change.
- Keep `IMPLEMENTATION_SPEC.md` current for the active task and its acceptance criteria. Keep `IMPLEMENTATION_LOG.md` current with completed work, changed files, verification, and commit references.
- Any user-facing game/build link must point to the latest verified commit/build and must be checked before sharing.

## Save compatibility and persistence

- Preserve compatibility with existing saves.
- Do not change save formats, perform save migrations, rewrite existing save data, or make destructive persistence changes without explicit user approval.
- When a feature needs persistence changes, document the exact impact in `IMPLEMENTATION_SPEC.md`, including whether fields are additive and how old saves behave. Treat unapproved format changes or migrations as out of scope.

## Documentation responsibilities

- `IMPLEMENTATION_SPEC.md`: exact current-task instructions, verified existing behavior, files expected to change, acceptance criteria, tests, save impact, and blockers.
- `IMPLEMENTATION_LOG.md`: chronological record of work actually completed, files changed, test/validation results, commit SHAs, and remaining work.
- `DESIGN_DECISIONS.md`: durable cross-feature rules and decisions only.
- Keep domain/system documentation (such as `SYSTEMS.md`) as the home for detailed gameplay rules. Link or refer to it rather than creating conflicting duplicate descriptions.
- Update the records as work happens, not retrospectively from memory after a conversation is lost.
- Clearly mark information as **USER-SPECIFIED**, **REPOSITORY-VERIFIED**, **HISTORICAL CONTEXT**, or **UNVERIFIED / ASSUMPTION** where provenance matters.

## Tactical dungeon engagement roster and strategic Vengeance separation

- A tactical dungeon engagement uses the participating roster established for that engagement. Additional troops do not arrive after the tactical battle has begun; tactical AI has no late-arrival/reinforcement preference or doctrine.
- World-map battles remain strategic single-roll autoresolves. They do not run a tactical battle with individual skills, healing, buffs, debuffs, or turn-by-turn combat.
- ORDER Vengeance is a separate strategic campaign system. Its local Adventurer reserve monitoring, replacement-delay tracking, allied-force travel-distance assessment, and sustainability-based campaign withdrawal remain valid strategic mechanics. These do not permit troops to join an already active tactical dungeon battle.
- Ordinary marching/travel timing, expedition arrivals before battle resolution, initial battle deployment, and existing tactical healing, shielding, buffs, and support effects are separate mechanics and remain unchanged.

## World autoresolve: aggregate Veterancy and actual stat progression

- Veterancy stars do **not** provide a flat attribute bonus or automatically grant passive perks. Preserve this distinction between star progression and the stat points that the stars award.
- World autoresolve is a strategic power estimate, not a second tactical combat simulator. Apply the aggregate Veterancy quality percentage multiplier to every combatant category with earned stars, including ordinary creature stacks and regular units/adventurers as well as Vassals and the Demon Lord when present. The category does not change the star curve; zero stars remain neutral.
- Do not execute individual active Veteran skills, passive effects, learned behavioral decisions, tactical buffs, healing, control or debuffs in world autoresolve. Those remain tactical-combat systems.
- Actual stat ranks and partial SP investment/progress contribute to world power for ordinary creature stacks, Vassals and Demon Lords. Normalize individual attribute rank against the overall-rank stat component so the existing overall-rank world modifier is not counted a second time. A combatant with no usable stat data receives a neutral contribution.
- `statInvestment` is the cumulative lifetime total of SP invested in a stat; it never resets at natural rank-up and remains uncapped after S. `statProgress` is separate current-rank progress: subtract each rank threshold on advancement, carry any remainder forward, and keep progress at zero after S. Tactical and world-power calculations use lifetime investment once; never add `statProgress` to it as a duplicate.

## World autoresolve: casualty kill credit and ordinary XP progression

- Calculated world battles award ordinary kill XP and Veterancy kill credit to surviving members based on the opposing side's actual unit losses. This is side-level casualty attribution; do not simulate individual tactical finishing blows, attacks, or kill ownership.
- Stronger combatants receive a larger share according to their existing pre-battle world combat power. Vassals receive a 2× allocation weight relative to an ordinary combatant of equal power.
- When a Demon Lord survives alongside other eligible allies, the Lord receives 60% of the side's kill and kill-XP pool; if only Demon Lords survive, they receive the whole pool. If no Demon Lord survives, the non-Lord survivors share the whole pool by combat power and Vassal role weight. These percentages/weights are initial, tunable balance coefficients, not fixed user-specified values.
- Award each kill through the existing Veterancy kill-event path and distribute XP using the existing `calculateKillXP()` values and `grantCharacterXP()` progression path. This preserves normal level-ups, SP, stat investment, creature evolution and class progression rather than introducing a second leveling system.
- Only survivors receive awards. Use whole kill credits with largest-remainder allocation and fractional XP shares; keep unallocated rewards explicit when no eligible survivor remains.
- A creature stack's fragments are one progression owner. Aggregate their XP before level-up and mirror the resulting progression to its root and fragments. Persist the same progression state to Demon Lords, Vassals/proxies, ordinary units and named adventurers.
- Strategic world battles stay single-roll. Tactical kills, individual active skills, passives and combat behavior are not simulated to assign credit.

## Passive Demon Lord kill XP and trap-owner kill XP

- When a Demon Lord is absent from a calculated battle, each kill credited to one of his own units or Vassals adds a separate passive share to the Lord: 2% of the victim's normal kill XP on explicitly Lord-owned territory, otherwise 1%. This is additive to full combatant XP/Veterancy, is not Veterancy for the Lord, and never pays for unrelated adventurers or another Lord's units.
- If the same Demon Lord is present in the calculated battle, do not add the 1%/2% passive share; his existing 60% battle-pool allocation is the reward instead.
- Territory ownership must be positively identified for the 2% rate. Missing or foreign ownership defaults to 1%.
- Each individual killed by a dungeon trap awards 100% of that individual's normal kill XP to the trap/dungeon owner. Partial stack deaths count individually. Trap kills are not personal Demon Lord kills, do not create Veterancy, and do not use the player's personal 10× kill multiplier.
- New trap rooms retain their owner Demon Lord ID. For legacy trap rooms without an owner ID, use the current dungeon owner; an explicit foreign owner is never overwritten by the current raider's identity.

## Current recovery boundary

The user has reported that a detailed final message in **Diplomacy System Design (4)**, sent after the PR 35 discussion, is missing from the recoverable conversation. The exact message is not available here. Its requirements must not be inferred from other chats, summaries, or assistant recollections. Any implementation depending on that message remains blocked until its source is recovered or the user provides the requirements again.

## Mandatory pre-code documentation gate

For every new implementation task, **the current task record must be updated and committed before any source-code or gameplay-code edits begin**.

The required order is:

1. Verify the latest `main` commit and inspect the existing project records.
2. Use the explicit instructions in the current conversation as the source for the new task. If they are unavailable or incomplete, record that limitation rather than filling gaps from another chat or an assistant summary.
3. Update `IMPLEMENTATION_SPEC.md` with the exact confirmed requirements, constraints, acceptance criteria, relevant files to inspect/change, planned tests, save/persistence impact, and any unresolved blockers.
4. Commit the specification update to GitHub and verify the resulting commit and saved file contents.
5. Only after step 4 is verified may source-code edits begin.
6. As implementation progresses, update `IMPLEMENTATION_LOG.md` with actual changes, test results, and commit SHAs. Keep durable cross-feature rules in this file.

If the requirements are not sufficiently recoverable to write an accurate specification, record the task as **BLOCKED** with the missing details identified. Do not begin dependent code changes. A code change must never precede the committed task specification.

This gate applies to every implementation task, including follow-up work in a long-running feature and work resumed in a new conversation.

## Shared combat damage and anatomy rules

- Humanoid base damage is 1; Demon Lord base damage is 5. The canonical Human profile is the Adventurer body template.
- Weapons add flat damage using catalogue rating / 100. A 1,000-rated weapon contributes 10 damage. Weapons never multiply the damage already calculated.
- Staffs add a percentage to spells/healing/effects: multiplier is 1 + staffRating / 10000, so 1,000 rating adds 10%. Spell and healing bases are authored on the skill; Magic supplies the stat scaling.
- Physical output uses (base damage + flat weapon damage) × Power × skill coefficient; magical output uses base spell/healing × Magic × staff multiplier. Buff/control duration uses its declared scaling stat, with Knowledge for non-magical utility by default and Mana for magical effects by default.
- Class/role does not define a separate base damage value. Classes express combat specialization through stats, skills, and preferred equipment.
- The Demon Lord uses unlocked active skills/spells only, with no free basic attack. All actor types use shared defense, armor, resistance, injury, and damage resolution.
- Humanoid arm/hand injuries accumulate per side to 50% each (100% both); leg/foot injuries accumulate per side to 50% each (100% both). Do not average bilateral injuries.
- Block score uses weapon block, matching physical/magical block rating, shield/fortified bonuses, and random roll; speed/evasion do not contribute.
- Racial/magical stealth persists after attacking; ambush stance stealth is consumed on attack.
- Every summon root explicitly records humanoid anatomy and weapon capability. Non-humanoids cannot use ordinary humanoid weapons. Humanoid root/evolved damage stays 1. Non-humanoid natural damage is species-authored and is not truncated by a global stack-output ceiling.
- Every class has preferred weapon data. Martial Artists use the Martial Gauntlet line across all materials/ranks; class loadouts are refreshed when specializing.
- Existing saves remain compatible; no schema/version migration is needed for these runtime/catalogue default changes.

- Generated default world garrisons use the canonical Human body and base damage 1, with class/role-preferred weapon loadouts; role does not define a separate attack damage baseline.


## Rival Demon Lord intelligence and physical-presence rules

- Rival Demon Lord market/diplomacy operations use the rival's persistent Demon Lord ID as the acting identity and intelligence owner. Do not treat the rival as the player Lord for Bond, trust, fear, report provenance, treaty ownership, or market transaction identity.
- Neighbor-facing AI intelligence decisions use the actual country adjacency list around the Lord's home territory. Rival simulation saves retain that Lord's own relationships, agreements, reports and transaction history; canonical country balances/reports/market transactions are reconciled from compact worker/page deltas, not duplicated into each Lord save.
- A Demon Lord participates in home defense only when the Lord is physically at home. Active expedition member IDs, rather than a leader/operation ID or the fact that a marching roster was generated, determine who is away. A travelling Lord must not also appear as a home defender; a Lord who stayed home must not be omitted.
- No separate strategic personal-combat action is required. The battle roster is the source of participation.


## Canonical diplomacy ownership for rival Demon Lords

- `state.dungeonState.world.diplomacy` is the only shared, canonical world store for treaties, proposals, country treaty references and diplomacy history. The Diplomacy screen reads this engine-world object.
- Every rival-created treaty, proposal and history entry records its acting Demon Lord ID. Legacy private records loaded from older per-Lord simulation saves are attributed to that Lord when migrated into the shared record set; legacy player records remain player-owned.
- Each Lord's directed Trust/Bond relationships, fear map, diplomacy processing cursor and deterministic resolution sequence remain private to that Lord's simulation save. Shared contract arrays are rehydrated from the canonical world state and stripped again before per-Lord serialization.
- Supplier billing, treaty expiry, daily treaty relationship effects and proposal expiry run only for the acting owner. A rival cohort must never advance another rival's or the player's contract. Country-to-country deception processing stays on the normal world/player diplomacy tick instead of being repeated for every rival cohort.
- Country-generated AI proposal cooldowns are keyed by actor ID. One Lord's diplomatic proposal cadence does not suppress another Lord or the player.
- Worker/page deltas are deterministic, applied once, and upsert canonical records by ID. Country wallet, dossier/report, market transaction, delivery-ledger, treaty reference and contract changes merge into shared state; per-Lord relationship/cursor state does not.


## Intelligence-gated autonomous targeting

- A rival Demon Lord may raid only a dungeon whose ID is present in that Lord's current, report-backed `knownDungeonIds`. An empty list is zero target knowledge and must never act as an unrestricted/omniscient fallback.
- When a rival has no known raid targets, its strategic objective is to gather dungeon intelligence. Legal Vassal intelligence operations that can discover raid targets take priority over ordinary strategic actions for every playstyle. If no legal mission exists, the rival does not raid until a target is actually discovered.
- Successful, sufficiently confident and fresh rival dungeon intelligence reports supply the persistent known-target list used by the world raid scheduler. Candidate targets for scouting are real registered sites, not pre-authorized raid targets.
- ORDER target selection may use a dungeon only when it is public/owned/explicitly known or when that specific country has a report and matching dossier each at 35% confidence or higher and both are non-stale. Dossier age may shorten, but never extend, the report's own staleAfterTurns window (24 turns by default). Country dossiers are isolated; report confidence and age inform eligibility and preference.
- Expired report knowledge does not remain in the scheduler's cached known-target list after refresh. These rules are runtime derivations over existing reports/dossiers and do not require a save-version migration.



## Creature base-health anchors and calibration

- Canonical Human base HP is 45. Canonical Demon Lord and every Demon Lord race-profile base HP remain 100.
- Universal Wolf base natural damage is 7 (not 1); Universal Slime remains 1. Non-humanoid natural attack values remain authored per species and must not be clamped by a global stack-output ceiling. Existing evolution damage multipliers remain unchanged.
- Per-individual creature HP is derived from rank-matched equipment and the actual physical/spell formulas, including weapon rating / 100 as flat damage, Power/Magic stat scaling, the standard skill coefficient, staff rating / 10000 as a percentage, and target resistances. Size and defense increase HP within bounded factors; S-rank Dragons and Golems receive the confirmed elite-health factor.
- A stack's aggregate HP is its per-individual HP times its current member count. Do not pre-multiply the individual's base HP by the maximum stack size.
- Existing save compatibility is preserved. Hydration recalibrates saved creatures to catalogue HP while retaining per-member health percentages and injuries; no save-version migration is allowed for this change.
- A world expedition with `missionStatus: "returned"` never counts as physical travel for home-defense exclusion, even if the expedition's status field remains `arrived`. Only genuinely deployed expedition member IDs keep the Lord/Vassals away from home defense.


## Periodic named-adventurer party reorganization and forced departure

- Existing named Adventurer parties exchange ordinary individual members during a bounded scheduler review every 10 in-game days. Each country review examines at most 48 parties through a saved rotating cursor and allows at most four successful individual transfers.
- Ordinary party appeal combines the member's directed Trust/Bond fit with party fame, renown, reputation, and organization/cohesion/morale. Ordinary relationship-driven movement remains probabilistic, requires a meaningful destination improvement, respects the 20-day per-member cooldown, keeps destination parties at or below 20, and prevents rapid repeat moves through touched-party protection.
- A directly recorded betrayal or abandonment against a party member creates a deterministic 100% departure from the offending party at the first safe review. The victim's conduct record stores the exact offender ID; combat-copy events also write the evidence through to the canonical persistent Adventurer. This is an explicit safety consequence, not a high-probability choice: no RNG roll, ordinary cooldown, or destination-appeal threshold may keep the victim with the offender.
- The forced departure uses the best eligible existing same-country party when available. When necessary, it may use a foreign party, but all ordinary active/availability, roster uniqueness, party capacity, and border-entry restrictions remain in force. Foreign entry requires reciprocal friendly/cooperative/allied country relations and the destination's explicit foreign-adventurer permission. A forced departure never overrides hostile, one-sided, neutral, missing, or closed-border rules.
- When no eligible party can receive the victim, the Adventurer is removed from the offending party and remains active but unassigned in their current country. They are not left with the group that betrayed or abandoned them.
- If the source party is reduced to one member, recruit one new canonical named Adventurer from the country's reserve population when available. This converts an existing resident: reserve population and reserve count decrease by one; active population, active Adventurer count, and world active count increase by one; current country population and world total population remain unchanged. If no reserve resident exists, retain a valid singleton rather than inventing population or driving counters negative.
- Parties and members tied up in raids, intelligence missions, travel, or tactical encounters are ineligible until safe. Ordinary moves remain subject to the 20-day cooldown; the direct betrayal/abandonment departure is exempt. No save schema/version migration or new persistent registry is introduced.


## Creature health pools and Vassal HP baselines

- Canonical Human base HP is 45. Demon Lord and all Demon Lord race-profile base HP remain 100.
- Universal creatures and all 140 race-summon roots use per-individual health calibrated against rank-specific weapon/staff damage, the shared physical and magical formulas, relevant Power/Magic rank multipliers, resistance, size, and defense. S-rank roots use their actual stat-rank profile (Magic/Mana S, Power/Body/Knowledge A). The S-rank Dragon/Golem pool receives the confirmed elite durability factor.
- A stack's aggregate HP is its per-individual HP multiplied by its current living member count. Existing evolution health multipliers and authored natural damage progression remain unchanged.
- The universal Wolf has 7 authored natural damage. Slime remains 1; non-humanoid natural damage is not clamped to a maximum stack-output budget.
- Vassal race baselines are normalized against the Human 45-HP anchor from rank-normalized creature-family health; body size, authored natural damage, and Tank role add bounded durability. Existing Vassal level/rank scaling is preserved; the million-HP Slime override is removed.
- Saved creature stacks and Vassals preserve their current health percentages during normal catalogue/profile hydration. No save schema/version migration is required.
- A rival expedition marked `missionStatus: "returned"` never counts as physical travel for home-defense exclusion, even if its status remains `arrived`. Only IDs on genuinely deployed expeditions are removed from the home-defense roster.


## Diplomatic cross-border named-adventurer movement

- Cross-border party and member movement is part of the existing ten-day party reorganization review and reuses the existing named-adventurer registry, Order country diplomacy records, and foreign-adventurer permission flag.
- A foreign destination is eligible only when the source and destination have reciprocal friendly, cooperative, or allied country stances and the destination explicitly permits foreign adventurers. One-sided friendliness, hostile/at-war/unfriendly/neutral stances, missing records, or closed borders never authorize entry.
- Ordinary individual members may rarely transfer to a more attractive existing foreign party. Country standing and party appeal contribute to destination choice. A directly betrayed or abandoned member may be forcibly transferred to the best eligible foreign party without a probability roll or ordinary party-change cooldown, but the transfer still cannot bypass diplomatic access. A foreign member transfer changes the member's country/party IDs, both party rosters, country active/population/adventurer counts, and country rank pools exactly once; global world population/active totals remain unchanged.
- Whole-party movement continues through the existing world expedition migration route. Low-standing source countries have a stronger exodus preference; a substantially better, cooperative destination may also rarely attract a party from a non-failing country. The party and its full roster remain registered to the source until arrival; the existing arrival handler changes country ownership and counts once.
- Foreign review is bounded to at most 12 candidate parties per eligible partner country and shares the existing maximum of four successful member transfers per source country per pass. Ordinary member transfers retain their cooldown; forced betrayal/abandonment exits bypass that cooldown only. Whole-party migration chance is capped at 12% per eligible migration check.
- Existing same-country reorganization, diplomacy controls/progression, expedition mechanics, and save schema/version remain unchanged.

## Rival world battles: individual combatant identity and owner progression

- World battle calculations must use the actual combatants assigned to the battle and each member's own combat profile. Never replace their stat ranks/investments, equipment, health pool/count/size, damage, defence/resistances, skills, or Veterancy with party averages or the owning Demon Lord's values.
- `unitKey` is only the canonical creature catalogue identifier used to load the correct current creature form/profile and abilities. It is not a second set of stats. Preserve the member's actual stats and investments independently of that identifier.
- A rival member carries its owning Demon Lord ID only as transient battle metadata. If the owner is absent, the existing 2%-on-home-territory / 1%-elsewhere passive kill-XP rule applies only to kill credits from that owner's own units and Vassals and is paid to that exact persistent Lord record. It creates no extra Veterancy. If that Lord participates, the passive share is suppressed; their normal battle rewards remain the only battle-based award.
- Use the shared engine world-battle progression copier for rival roster write-back. Do not maintain a second hand-built progression-field list that can drift from the engine's XP, SP, stat-investment, Veterancy, and creature-profile fields. Keep Vassal records and their roster proxies synchronized.
- Defer creature form advancement while the strategic battle awards XP. The owning rival's next normal simulation turn checks the member's saved level and current `unitKey`, then uses the existing catalogue evolution/profile hydration path. Do not add a duplicate evolution tracker, copy a second stat set, or re-award battle XP/SP/Veterancy.
- Preserve the strategic autoresolve boundary: no tactical turns, individual active/passive skill execution, tactical healing, buffs, debuffs, or control simulation. Keep existing saves compatible without a schema/version migration.


## Divine and human warfare

- Warfare has four distinct types: Demon Lord vs Demon Lord and Demon Lord vs human country use the Evil God’s divine-war rules; human Vengeance campaigns and human-vs-human wars use ordinary human military/political rules.
- Every active war side, including a human coalition side, may have at most ten outgoing parties deployed at once. This counts parties, not troops. A war party’s troop count is uncapped under the applicable war rules. Ordinary non-war Demon Lord expeditions retain the existing three-party cap.
- A divine war lasts 90 world turns at three turns per day. Turn one is a grace period; the declaring Demon Lord regenerates no AP on turns two through ninety. In a Demon Lord-vs-Demon Lord war, both participants are protected from outside attacks and surviving participants receive a 90-turn bilateral truce afterward. In a Demon Lord-vs-human divine war, only the declaring Lord is protected, the human target remains vulnerable, and no postwar truce blocks ordinary raids against that human country. The declarer has a separate 90-turn cooldown before another divine-war declaration.
- Multiple Demon Lords may declare separate divine wars against the same human country simultaneously, but an individual party cannot be assigned to overlapping wars.
- Human Vengeance campaigns reuse existing threat/target/vendetta/raid objective machinery but are sustained national campaigns. Friendly neighboring countries may join as a coalition; refusal by an eligible party carries substantial infamy/reputation penalties. Human-vs-human wars mobilize actual adventurers and abstract population armies; voluntary participants and countries suffer the specified diplomatic consequences, while forcefully conscripted parties are exempt from the voluntary-participation penalty.
- Human-human white peace has a 90-day minimum, mutual acceptance, and two border outcomes: restore original borders or retain captured territory. Offers may include gold, intelligence, or transfer of specified adventurer parties. AI acceptance preferences favor restoration for the losing side and retention for the winning side; either side may still prefer peace when a greater strategic threat emerges.
- Country sovereignty is distinct from territory alignment. A country may own a neutral/gray tile. A liberated Demon Lord tile becomes neutral/gray but belongs to the liberating party’s country, including an Order country. White Order-aligned tiles cannot be expanded into; humans defending from existing white Order territory receive a temporary 2× defensive stat/effective-level modifier that does not permanently modify characters.
- Demon Lord territory groups unlock at level five. Each group contains at least one territory and requires a living Vassal stationed within it. Seven consecutive days without a stationed Vassal merge the group into the main territory group and destroy troops stationed there. Every separated non-main group halves nominal AP efficiency; effective AP is nominal AP × 0.5 raised to the number of separated groups. Existing nominal territory AP is calculated once, without duplicate conquest awards.
- Rival Demon Lord conquest decisions after a direct hostile-Lord kill are personality- and value-driven. The AI weighs the value of surviving inherited troops, conquered territory, overseer suitability, existing leadership traits, and the marginal AP opportunity cost. The presence of an eligible Vassal alone does not force a split; retaining valuable survivors generally favors division, while high AP cost or centralized preferences can favor absorption.
- A satellite group's assigned Vassal is an autonomous sub-lord for that group's troop organization and dungeon layout. Group command is strictly local: it cannot organize another group's troops or modify another group's dungeon. Overseers receive no separate AP and no AP regeneration; any AP-costing dungeon-management action uses the parent's same group-adjusted AP pool. Each additional satellite group continues to halve the parent's effective AP.
- Rival AI reviews staffed divisions every 30 in-game days. It may voluntarily consolidate groups whose delegated value no longer justifies the AP cost. Voluntary consolidation preserves the group's troops, Vassals, and per-territory dungeon layouts under the main group. This must not be conflated with the existing seven-day forced collapse for loss of oversight, which retains its established troop-loss behavior.
- Core/territory elimination rules distinguish Demon Lord conquest from human liberation. Losing all territories or having all cores destroyed eliminates the Demon Lord and destroys their remaining units; in a Demon Lord-vs-Demon Lord elimination, all territories transfer to the victor. Human destruction of the last core or direct killing of a Demon Lord destroys the Lord and all units and releases all holdings as neutral/gray territories owned by the human party’s country. Non-final human core destruction destroys ordinary units on that tile and returns the Lord/Vassals to a safe owned territory.
- Absorption resets the dungeon layout, destroys units in absorbed territory, protects only the absorbed tile IDs for one day, and relies on the existing territory-based AP formula. Retaining divided territories preserves the separate layouts. Surviving enemy units are inherited only when the victor explicitly selects a divided outcome after level five and a distinct living Vassal can oversee the new group while the main group remains staffed. Missing or invalid choices safely resolve as absorption. Core/territory elimination and absorption always destroy the defeated Lord’s remaining forces.
- Population casualties from settlement destruction and abstract war battles must be removed from authoritative country population totals exactly once. A player-directed defended urban assault uses a 10×10 tactical grid.

- War campaigns use a separate persisted ten-group rival roster assignment from the ordinary three-group raid assignment. A war assignment never changes the ordinary non-war cap or overwrites its grouping; active ordinary expeditions keep their roster members reserved until they return.
- Human-human white peace is a negotiation, not an automatic end-of-war timer. After 90 days either side may propose a border outcome and concessions; the recipient's scored acceptance or rejection is recorded, and accepted concessions are validated before any resource, party, or territorial mutation.
- Player expedition redirection may join or leave an active divine war slot. The ten-party cap is counted per war side and is separate from the ordinary three-party deployment count; a player expedition may not occupy overlapping wars.
- Captured settlement tiles preserve country sovereignty independently from Demon Lord alignment/ownership. A Demon Lord's urban occupation adds the tile to the Lord's territory and changes the alignment/Demon Lord owner but does not award a second flat 100 AP.

- A player victory that directly kills an opposing Demon Lord pauses the war operation for a saved Absorb/Keep Divided decision. Keep Divided is available only at level 5 or higher when a distinct living available Vassal can oversee the new group while a separate Vassal remains stationed in the main group. The pending decision is stored with the existing world scheduler state and can be completed after save reload.
- The defeated Demon Lord is not part of the inheritable garrison. Only surviving Vassals and eligible troop units from the defeated Lord's holdings can be inherited under the explicit divided rule.
- A human-country defender in a Demon Lord divine war uses the same participation/refusal/forced-conscription rules as human-human mobilization and is counted on that war's defender side, with no overlap between active war rosters.

## Betrayal and abandonment: deterministic departure and source-party resolution

- A named Adventurer directly recorded as the target of a current party member's betrayal or abandonment leaves that party with certainty at the next safe ten-day reorganization review. The ordinary transfer probability, improvement veto, and cooldown do not block this departure.
- An existing destination can accept the mover only when it is active and available, has capacity and unique membership, is not already participating in the review, and its adjusted appeal is no more than eight points below the mover's current-party appeal. Foreign destinations continue to require reciprocal friendly/cooperative/allied relations and explicit foreign-Adventurer permission.
- When no existing party accepts the mover, that Adventurer leads a new two-member party with one fresh level-one canonical Adventurer drawn from their current country's reserve. Do not refill the old source party.
- If a two-member source party loses its directly betrayed/abandoned member, the sole remaining member is independently rehomed using the same destination-or-new-party rules. The two former members cannot join the same newly formed party or an already-touched destination in that review. If the source had three or more members, its other two or more members remain together.
- A source party emptied by this forced pair resolution is deleted. A mover who cannot find a destination and has no reserve companion available remains active and unassigned; do not create an invalid singleton party or fabricate population.
- Every recruited companion converts an existing reserve resident: reserve counts decrease by one and active counts increase by one, while current and global total population stay unchanged. No save schema/version migration is introduced.


## Single-player cloud saves: shared login-free device sync

- The game has one global single-player save shared by every device. There is no sign-in, account creation, player identity, or per-device account mapping.
- Supabase stores completed snapshots separately from their individual records. The main world/dungeon save, its Adventurer profile chunks, and every rival Demon Lord cohort record referenced by the saved database ID must be included in one snapshot.
- A single head row carries a monotonically increasing revision and current snapshot ID. A database-side compare-and-swap finalize function advances the head only when the caller's expected revision still matches. A stale device must not silently overwrite a newer save.
- Cloud publication occurs by opening a staging snapshot, uploading all records in batches, and atomically finalizing only after the expected record count is present. A competing writer that loses the revision race leaves its local copy intact and must use the explicit conflict-resolution flow.
- Keep the latest three completed cloud snapshots. The Load Save interface exposes the previous two; restoring one publishes its contents as a new current revision rather than rewinding the revision counter.
- Keep the existing browser IndexedDB save database (name `three-factions-saves`, version 1), engine save format, SaveChunks layout, and load/hydration pipeline. Local saves remain the offline cache; queued cloud uploads retry after connectivity returns.
- Use only the Supabase public publishable key in `cloud-save-config.js`. Never ship a secret/service-role key in browser code.
- The no-login design is an accepted convenience trade-off for this single-player prototype: the global save endpoint is public, so any person who obtains the game URL/configuration can potentially read or replace the shared save. Do not describe it as private or protected from public visitors. Adding per-player authentication later is a separate future decision.


## Class-specific skill identities, ultimate pools, and cast resources — 2026-12-28

- Each of the 185 current classes owns exactly ten active skills, ten passive skills, and five ultimate skills. At character level 100, one ultimate is selected from the current class's own five-skill pool, not from a shared broad-category ultimate pool.
- Individual classes use a more specific combat archetype to distinguish their weapon family, magical discipline, defensive method, control role, or support specialty. The 58 archetype definitions are shared implementation primitives; class skill IDs, names, descriptions, status/cost profiles, and ultimate mechanics are authored for the owning class.
- The existing player resource model remains HP, stamina, and mana. A skill can spend any one of these resources or combine them, including HP + stamina + mana. There are no class-specific resource types or class resource pools. BP remains the existing combat action budget and is not replaced by another skill resource.
- HP-cost skills validate HP, stamina, mana, and BP together before any of those costs are deducted. Ordinary HP-priced skills must leave the caster at at least 1 HP. Lethal sacrifice skills require an explicit separate design and are not part of the current authored kits.
- Mages receive magical attacks/control, not physical weapon attacks, ranged physical attacks, or healing skills. Healers own restoration and cleansing rather than physical/ranged weapon skills. Physical/ranged control techniques remain physical/ranged actions and use the stamina pipeline; magical control/debuff techniques use the mana pipeline.
- Aura Knight remains a predominantly physical longsword specialist with eight Aura Blade/longsword attack techniques and two self-buffs. Its martial/aura techniques can combine stamina and mana. Its five level-100 personal Worlds are Last Flame, Unanswered Vow, Absolute Edge, Thousand Steps, and Distant Horizon. The Unanswered Vow is a deterministic one-character execution against an active enemy character, including bosses; it does not target structures.
- Player Demon Lords, allied Adventurers/Vassals, invading human Adventurers, and eligible creature actors use their current unlocked skills through shared tactical cost and combat execution rules. All class passives recorded as unlocked in a character's progression remain active after specialization, including passives from former classes.
- Existing saves keep their format and IndexedDB schema/version. Saved full skill definitions refresh from the current catalogue by stable skill ID on load, while unmatched legacy definitions remain available. This design introduces no save migration or destructive skill-data conversion.

## Catalogue-wide skill names and descriptions — 2026-12-28

- Class skill names are concise standalone titles that describe the specific move, passive benefit, or ultimate mechanic. They do not repeat the class name, broad role/discipline label, or decorative class-focus suffix.
- Each active, passive, and ultimate description is specific to its own definition. Active and ultimate descriptions disclose the actual target range in tiles unless the skill targets only its user; passive descriptions state their real recorded stat modifiers and values.
- This is a catalogue presentation contract, not a combat rebalance. Existing skill IDs, ranges, target scopes, costs, damage/healing/shield values, status payloads, progression, ultimate ownership, and save compatibility remain unchanged.


## Vlad Soara: named-story specialization exception

- Vlad Soara is a guaranteed one-of-one male Human Adventurer placed in one randomly selected Russian-origin country. New generated worlds must ensure at least one Russian-origin country, and the story character is registered with a stable key in the existing named-Adventurer registry.
- Vlad begins as an E-rank Swordsman and specializes deterministically into S+-rank Aura Knight at character level 50. Only this named story character may bypass the normal maximum-three-rank class specialization restriction.
- The promotion preserves Vlad's earned Power/Body ranks, lifetime investments, and partial progress; it does not apply Aura Knight's generic stat floors. Mana is granted S at promotion as a free named-character stat baseline, with no SP investment fabricated; any existing lifetime Mana investment is preserved and Mana progress is cleared. Vlad receives 1 SP per level before specialization, then 3 total SP per level after Aura Knight specialization (two additional SP per level, Vlad only). The 150 post-specialization SP is invested immediately in alternating 10-point Power and Body blocks, beginning with Power: +80 Power and +70 Body by level 100. His pre-specialization automatic allocation remains Power-first with Body catching up. Reuse the existing saved rotation state and copy it between persistent, tactical, and world-battle character representations.
- The exception does not alter generic class specialization, normal one-SP-per-level growth, or the future event/Veterancy SP-award model.

## Named-story Adventurer portraits

- Portrait assignment is keyed exclusively by the existing stable `storyCharacterKey`; never infer identity from a visible name, class, race, country, or generated character attributes. Ordinary generated Adventurers with a matching display name do not receive named-story artwork.
- The client-side `named-character-portraits.js` registry is the sole source of portrait filenames and level-based selection. It does not add persisted character fields or modify the authoritative roster.
- Tang San uses the pre-50 portrait below level 50 and the post-50 portrait from level 50 onward.
- Long Haochen uses `long_haochan_pre50.png` below level 50 and `long_haochan_post50.png` from level 50 onward, using the same level-50 threshold as Tang San. Selection uses the existing stable `long_haochen` story-character identity and does not alter progression or persistence.
- Characters without supplied portraits continue to use the existing UI glyphs/placeholders. Portrait selection has no effect on combat, progression, save data, or party membership.

## Demon Lord surrender — permanent rules

- Accepted Demon Lord surrender always settles as a divided territory group; it never offers Absorb. The surrendering Demon Lord becomes the A-rank Vassal overseer of that group, and every surviving army unit is retained under the recipient.
- The surrendering Lord's previous Vassals are demoted to ordinary units and removed from Vassal/overseer ownership. They retain their character progression and individual combat data and do not consume the recipient's Vassal capacity.
- The recipient must have the level-five territory-group unlock and a separate living available Vassal remaining to staff the main group. The surrendered Lord staffs only the new satellite group.
- Each accepted, uniquely identified surrender permanently adds 100 maximum AP to the recipient. The bonus is cumulative and survives all AP recalculation and save/cohort synchronization paths; rejected, invalid, or duplicate offers award nothing.
- A player-facing surrender offer raised during a world-war battle interrupts the active combat screen with a blocking Accept Surrender / Decline & Execute popup. The popup and Diplomacy tab resolve the same persisted offer.
- Declining surrender executes the Lord through normal direct-Demon-Lord defeat rules. These surrender-specific rules do not alter ordinary kill-based Absorb/Keep Divided behavior.
- All new fields remain compatible with existing player/rival saves; no save-format, IndexedDB, cloud protocol, or migration version change.


## Autonomous rival diplomacy ownership — 2026-12-28

- Rival diplomacy continues to use the single canonical shared world contract/proposal/history store and stamps each rival-created record with its acting Demon Lord ID. Treaty duplicate checks and revocations are actor-scoped; per-rival relationships, fear, cooldowns, and resolution state are not copied into duplicate saved treaty arrays.
- Legacy country-level embassy and protectionPact flags remain reserved for the player-facing path. Rival embassies and Protection Pacts use optional additive embassyActors and protectionPactsByActor records on the existing country diplomacy entry, preserving the actor's ownership without falsely setting the player's flags. Missing maps are treated as empty on older saves. Mutual Assistance and Protection Pacts remain political-only.
- A rival's Open Borders decision uses its own home country for reciprocal country relationship updates. The existing global foreign-adventurer permission remains a country-level property; no parallel per-Lord permissions are introduced.
- War declaration decisions remain cohort-scheduled, but target eligibility spans the full registered rival population. This permits off-cohort targets without running strategic decisions for them early. Seeded scoring is derived from existing roster, territory, playstyle, and relationship data; no non-AP pseudo-action is added to the tactical action loop.
- Existing conquest settlement semantics remain distinct: individual core capture with a living Lord destroys the captured tile's ordinary garrison; only direct Demon Lord defeat before all cores are lost can inherit surviving units through the existing Absorb/Keep Divided evaluation. No new save migration or schema version is needed.


### Shared intelligence contract uniqueness — 2026-12-28

- Intelligence Sharing and Intelligence Supplier agreements remain one active/pending canonical contract per country, regardless of which rival proposed the record. They are market-wide shared contracts, not parallel per-Lord bilateral treaty copies.
- Other bilateral political treaties remain actor-scoped. A separate rival may maintain its own Trade Agreement, Open Borders, Cultural Exchange, Mutual Assistance, or Protection Pact record with a country even when a different actor has its own contract.


### Rival diplomacy world-state persistence

- Actor-owned embassy and protection-pact keys are merged by the acting Demon Lord ID. Resource aid uses per-Lord before/after deltas and adds them to the canonical country tally so sequential rival simulations do not overwrite one another.
- Open Borders' foreign-adventurer permission and reciprocal country relationship changes are merged into the canonical `world.order.countries` registry, not the separate `world.intelligence.order.countries` dossier registry.
- Vassalage's political country fields are propagated to the canonical named-country and diplomacy-country records when the shared value has not diverged since the actor snapshot. Per-Lord merge avoids blindly replacing a newer canonical change.
- The bounded rival context/delta passes these updates through the existing worker result. No persistent save protocol, schema version, or database migration is introduced.


### Adventurer class-stat identity and Veterancy — 2026-12-28

- Every one of the 271 canonical Adventurer classes owns an individually authored Magic/Mana/Body/Power/Knowledge stat-rank profile and an individual five-stat investment priority. The profile is based on the class's actual skill kit and identity; broad category templates are not an acceptable substitute.
- Class rank, each individual stat rank, and overall rank are separate. Overall rank is calculated from the second-highest of the five stat ranks, preserving the current three-S, four-S, and five-S extensions. Aura Knight's exact stat identity is Magic C, Mana S, Body S, Power S, Knowledge D.
- A class provides its own stat baselines at generation and level-50 specialization. Specialization preserves any higher earned stat rank, lifetime stat investment, partial progress, and remaining SP; it does not elevate unrelated stats to class rank or discard genuine progression. The F population fallback and the government-head S/S/A/A/A profile remain explicit role exceptions, not category templates.
- Direct magical damage/healing retain the established Magic stat-output formula (actual Magic rank and allocated stat investment) plus staff scaling. Control/buff/debuff intensity uses a separate Magic-rank factor from F 1.00 to S 2.00, so a base 30% Rend becomes 60% at S Magic without double-counting lifetime stat investment already represented by the rank. Mana controls applied effect duration (F 1.00 to S 3.00); Knowledge controls stealth strength and detection as well as information capability. Effect application and refreshes use actual status-pipeline values, and effect-turn contribution is the useful added duration per target.
- Adventurer Veterancy has independent kills, effective HP healing, and useful effect-turn contribution tracks. Any one track can earn a star and all three progress meters reset on a star. Stars and five SP/world-battle power bonuses work before level 50; only class-skill replacements wait for specialization. Three, six, and ten stars replace current-class skills according to the agreed Active/Passive/Ultimate milestones.
- Adventurers do not receive Veterancy personality/behavior learning. Monster Veterancy and its behavior/skill-upgrade paths remain unchanged.
- World autoresolve remains aggregate and single-roll. Role-specific DPS/healer/Support contributions are estimates derived from the battle outcome and class skill data, not tactical action simulation. Healer expectation is average damage per DPS member, capped by available missing HP and actual class healing capacity. Support expectation derives from useful effect scope, target count, Mana duration, and battle opportunities. Individualized Fame uses these role-normalized contributions and retains the existing witnessed/reported award gate.

### Upper-rank catalogue and combat rules — 2026-12-29

- The approved canonical class inventory is 271 unique classes: the prior 240-class catalogue (185 original identities, 29 new S+ identities, 18 SS identities, seven SSR identities, and one new S-rank Black Swordsman; Aura Knight is promoted from S to S+) plus exactly 31 new S-rank identities. The 31 additions are five Tank, five Physical Fighter, five Ranged Fighter, five Mage, five Healer and six Support classes. Their approved IDs are `titan_bastion`, `beskar_duelguard`, `dragon_guard`, `spartan_centurion`, `oni_ironwall`, `demon_breath_swordsman`, `dragon_fist_adept`, `moonlit_ronin`, `titan_breaker`, `phantom_thief`, `deadeye_gunslinger`, `spirit_bow_sniper`, `quickdraw_outlaw`, `explosive_marksman`, `pirate_sharpshooter`, `alchemy_savant`, `psychic_prodigy`, `cursed_sorcerer`, `solar_magus`, `blood_rune_witch`, `chakra_physician`, `white_mage`, `jade_physician`, `shrine_purifier`, `combat_chirurgeon`, `geass_strategist`, `puppetmaster_tactician`, `conqueror_marshal`, `hex_general`, `battlefield_oracle`, and `shadow_broker`. No class identity beyond this approved set is invented as part of this change.
- All 271 classes have individual Magic/Mana/Body/Power/Knowledge baselines and a complete investment priority, ten authored Active skills, ten Passives, and five class Ultimates. Each of the new 31 also has individual existing weapon-type preferences, temperament, and AI playstyle/skill preferences. Class rank does not guarantee the same rank for individual stats.
- Dual wield is right-hand default. Existing `equipment.weapon` / `equipment.staff` are the right-hand fallback. Only explicitly left-hand skills with a compatible required item may use the off-hand. Both equipped weapon/staff ratings are independently reduced to 65%; they are not summed. Apply -10 percentage points accuracy and -20% physical/magical tracking. Selected-hand staff scaling applies to magical damage, healing, and shields and does not stack two staffs. Single-hand equipment retains full value.
- Ordinary Healers may recover downed characters and prevent death but cannot resurrect true-dead/defeated characters. Only the SSR Divine Sacred Beast can perform true resurrection. Healer shields are one turn; up to three targets are allowed below S, while party-wide shields require S rank or above.
- SSR-only bespoke systems are limited to the approved seven classes: Shadow Monarch, Seal Knight of the Throne, Divine Sacred Beast, Tang Sect, Arbiter of the Covenant, Sword God, and Menace. These use canonical combat/status/equipment/death/save/world-autoresolve paths rather than duplicate registries.
- The upper-rank/dual-wield extension is additive to saves. No save-format, IndexedDB, cloud protocol, or migration change is authorized by this decision.


### New S-rank identity authoring boundaries — 2026-12-29

- Every new class remains class rank S. Starting Magic/Mana/Body/Power/Knowledge ranks and stat-investment priority are authored individually from its role and actual skill kit; class rank does not force all five individual stats to S.
- Each class owns ten named Actives, ten named Passives and five named Ultimates, plus an individual personality descriptor, AI playstyle/skill preferences and preferences among existing weapon types. Anime/pop-culture material is thematic inspiration for naming, temperament, weapon choice and expression of established effects only.
- The extension must remain additive: the compressed catalogue stays at 240 base rows, and the loader's profile-owned extension produces a live/test catalogue of exactly 271 rows from both remote and bundled fallback paths. Existing class IDs and profiles remain unchanged.
- New kits use only current HP, Stamina, Mana, BP, existing weapon types, current action/targeting/skill/Ultimate systems, and already registered statuses. No new resource, status ID, custom status handler, class mechanic, or bespoke Ultimate resolver is authorized.
- Mage kits do not heal. Healer kits may heal, cleanse, shield for exactly one turn, repair injuries and recover downed allies, but cannot resurrect truly dead/defeated characters. Time stop, rewind, reversal or any other time manipulation is forbidden to these S-rank classes. True resurrection and time manipulation remain SSR-exclusive.
- Existing saves remain compatible; no save-format version, IndexedDB schema/version, cloud protocol, migration, or destructive conversion change is included.

## First-year named story-character autobattle protection

- Explicitly registered story characters, identified through the existing stable `storyCharacterKey` and matching `storyCharacters` registry entry, cannot die from world-autobattle calculations during global turns 1–1,095 inclusive. Ordinary generated named Adventurers are not protected solely because they are named or persistent.
- Victory, Draw, and ordinary Defeat retain normal world-autobattle HP-loss and injury calculations, but a registered story character cannot be killed by those casualty rolls. Ordinary Defeat does not force an escape.
- When the story character's side suffers Crushing Defeat or Wipe, the story character escapes regardless of other party losses, remains alive and available, has no more than 5% of maximum HP (without being healed up to that threshold), and receives a severe battle wound. Other combatants retain the normal casualty calculation.
- Starting at global turn 1,096, registered story characters can die normally in world autobattles.
- This protection does not apply to player-controlled Dungeon/tactical combat. The player can personally kill a story character during the first year.
- The implementation reuses existing story identity and turn data and does not add save fields, schema/version changes, migrations, or cloud-save changes.


---

## Eight canonical story Adventurer identities (2026-12-29)

**Decision:** Story characters are unique, persistent Adventurers registered through `registry.storyCharacters` and stable `storyCharacterKey` fields. The current story roster comprises Vlad Soara, Holo William, Sung Jin-Woo, Cellinia Texas, Long Haochen, Tang San, Ryomen Sukuna and Lappland Saluzzo. A recorded death does not trigger a replacement spawn. Random Tang San and Ryomen Sukuna starting class selections persist with the character.

**Decision:** Generated worlds retain or guarantee at least one Russian, Japanese, Korean and Italian origin country for story character placement. Cellinia Texas and Lappland Saluzzo share one Italian country and one party; their mutual directional Bond values may not fall below 60.

**Decision:** Story-character level-50 class promotions and their stat-investment policies are identity-specific. Pre-promotion stat allocation advances the primary stat by one rank, then catches the secondary stat up. Post-promotion stat allocation uses the character's specified single-stat or repeating SP-block policy. The same policy governs normal and Veterancy SP. Event SP integration is deferred.

**Compatibility:** Persist these decisions using the existing character identity/progression fields. Do not add a save schema version, migration or parallel story-character database.


**Decision:** Long Haochen starts in the existing canonical C-rank `knight` class. Do not create or retain a separate E-rank `story_knight` identity; the generic Knight class and its profile remain unchanged. The live runtime catalogue contains 271 canonical classes plus the single story-only F-rank The Weakest Hunter row. The existing first-year autobattle protection applies to all eight canonical story characters through their matching `registry.storyCharacters` entries and stable keys.


## Rival Demon Lord dungeons: player-only layouts and construction pauses — 2026-12-29

- World-map AI-versus-AI combat remains the existing strategic autobattler. Do not run the tactical combat engine for autonomous faction battles.
- Rival Demon Lords continue their ordinary world strategy, including troop recruitment and equipment development, but do not construct room-by-room dungeon layouts, floors, traps, special conditions, or lighting during normal strategic turns.
- Do not save a rival's player-facing dungeon layout until the player first invades that Lord. A world-map dungeon target may exist as metadata, including an abstract floor estimate and defense profile, without saved tiles, rooms, or coordinates.
- Each rival Lord has one initial construction/reorganization strategic skip. Each individual level gained queues one additional skip. During a queued skip, that Lord performs no ordinary strategic actions; other Lords and world systems continue. Each level gained adds one dungeon floor.
- After the player-facing layout is first generated, its existing floors and room positions remain stable. New levels append floors rather than rerolling old geometry. Before first invasion, only compact construction/progression bookkeeping may be stored, not a dungeon layout.
- Construction allowance is separate from ordinary strategic AP. Use the existing effective AP calculation and nine-turn simulation budget as the construction-time reference; do not spend or bank normal strategic AP. Preserve current room AP/DP costs and DP capacity.
- Dungeon intelligence governs whether autonomous parties know a dungeon exists/where it is, select it as a target, and receive an authorized success-chance advantage in the world autobattler. It does not create or reveal a tactical dungeon map.
- World-map parties that enter a dungeon assault remain committed on that tile for a floor-scaled 7–30 in-game-day delay. The default is 7 days for a one-floor dungeon, with one additional day per additional floor, capped at 30 days. The world result is one autobattle, not a tactical simulation; the result is applied once at completion. The player-controlled tactical invasion is separate and does not use this waiting period.
- Abstract dungeon trap quantities and Demon Lord lair defense increase with floor progression and are weighted by Lord playstyle. Preserve current main's +5% power per counted trap (capped at +35%). The generic 1.25 Demon Lord home-court multiplier applies only when the attacking party lacks good, current intelligence about the dungeon; thorough, current intelligence removes that generic familiarity advantage (multiplier becomes 1.0). Actual trap defenses remain. Any additional floor-scaled Demon Lord lair-defense contribution is distinct from the generic home-court factor.
- Trap detection's additional bonus is based on the detecting unit's Knowledge rank, not class, creature identity, playstyle, or skill labels: F +0, E +5, D +10, C +15, B +20, A +25, S +40 percentage points. Add this to the existing base chance determined by the unit's normal rank and cap at 99%.
- Each initial or level-up construction/reorganization skip consumes one existing nine-global-turn cohort cycle, equal to three in-game days under the current three-global-turns-per-day clock. Do not change the global world clock or extend the skip to nine in-game days.
- The exact depth/confidence/freshness threshold that qualifies as good dungeon intelligence for bypassing the generic home-court factor is not numerically specified. Use an existing canonical threshold if one exists; otherwise keep the threshold centralized and obtain explicit user approval before implementing the numeric cutoff.
- No duplicate Demon Lord database, troop roster, trap system, or save pipeline is introduced. New persistent fields must be additive; no save-format version change, destructive migration, or cloud/IndexedDB protocol change is authorized by this decision.


---

## Strategic counter-intelligence, covert agents, and misinformation — 2026-12-30

**Decision:** The 60-day opening restriction applies only to human/ORDER counter-intelligence and human/ORDER misinformation operations. Human/ORDER countries retain ordinary Adventurer scouting and investigation of dungeons, Demon Lords, and other normal targets from Day 1. The restricted counter-intelligence/misinformation operations unlock on Day 61. Demon Lords may perform counter-intelligence from Day 1.

**Decision:** A human-disguise infiltrator must be humanoid and weapon-capable according to both existing canonical catalogue flags (`isHumanoid` and `canUseWeapons`). Disguise equipment does not override non-humanoid anatomy. Dark Elf is the existing fallback humanoid for Demon Lord pools without another qualifying humanoid.

**Decision:** Detection is resolved by one opposed roll using agent Knowledge, disguise quality, stealth capability, agent experience, and infiltration method against defender Knowledge, investigation, surveillance, counter-intelligence experience, and local security. Its possible outcomes are Unknown, Suspicious Activity, Agent Identified, Employer Identified, and Network Exposed. Do not track progressive exposure stages or per-Lord/per-country exposure histories.

**Decision:** Human counter-intelligence is a country-wide aggregate strengthened by Adventurer parties assigned through guild jobs. Party count, Knowledge ranks/investment, overall party rank, and completed counter-intelligence experience contribute. Individual missions have their own costs, durations, and Knowledge outcomes; no per-tile assignments or local party activity map is created.

**Decision:** Capture, execution, and turning are attempts, not guaranteed exposure consequences. Body is the main capture-resistance stat; Knowledge is the main interrogation/statistic for intelligence depth and quality. Humans can never turn Demon Lord Vassals into double agents; they may turn human agents. Demon Lords may turn a human double agent into a Vassal only when capacity is available. ORDER agents work with Demon Lords only through Vassal conversion; Neutrals may cooperate without Vassal status at low probability. ORDER Adventurers captured while spying for Demon Lords should be very rare.

**Decision:** A human turned into a double agent by a country remains embedded in the original Adventurer party with a hidden double-agent flag so the agent can continue covertly; if the Demon Lord later captures and converts them, the person leaves that party and becomes a Vassal. Misinformation can claim either exaggerated weakness or exaggerated strength and is stored as a sourced/confidence-rated claim in the receiving side's existing intelligence records. Demon Lord misinformation requires AP, currency, and a qualifying Vassal. Human misinformation is subject to the Day-61 unlock.

**Architecture/performance:** Preserve one country intelligence store and one Demon Lord intelligence store; guilds remain country collection/funding channels. Use compact country-wide state and existing timed operations. Do not create per-tile counter-intelligence state, a progressive exposure tracker, a duplicate intelligence database, or a new full-world-per-turn scan.

**Implemented balancing value on PR #61:** Vampiric receives +2 effective Knowledge-rank steps through the canonical Demon Lord race-stat profile, preserving its existing conditional Body/Magic effects. This exceeds Elf's existing +1 Knowledge racial bonus and remains subject to the existing SS cap.

**Compatibility:** No save-format/schema version change, IndexedDB/cloud migration, or destructive conversion is authorized by this decision. Any added state must be additive and default safely.


**Implementation note:** The separate draft PR #61 implements the opposed detection roll, country-wide aggregate, timed missions, agent actions, misinformation and sensitivity protection. These are implemented on the PR branch only; main is unchanged until merge. No per-tile state, progressive exposure tracker, separate guild intelligence archive, save-version bump, or migration is introduced.


**Implementation detail:** A human successfully turned into a double agent remains active in the original Adventurer party with a hidden double-agent flag. On a later detected party operation, the planted double agent is prioritized as the identified agent. Capture removes the character from the party; successful Demon Lord Vassal conversion completes the transfer.


## 2026-12-30 — Effective SS Knowledge trap bonus

An effective SS Knowledge rank receives +45 percentage points for passive trap detection: the existing S bonus of +40 plus five. This covers race-enhanced Demon Lord stats such as an Elf Lord whose base S Knowledge resolves to SS.

## Creature breeding, hybrid Vassals, and forced-breeding response — 2026-12-30

- Breeding Chambers are the normal creature breeding facility. Normal stack breeding does not require gender. Monster Dens are repurposed from hostile kill rooms into housing-only rooms with 20 total creature-size capacity per den; creature size is capped at 10.
- Normal breeding produces fresh level-1 units. Size principally determines fixed reproduction interval; per-creature/race modifiers and randomized offspring quantity distinguish species. Food cost is modest and size/litter-scaled. The existing food check is authoritative; player food is consumed every turn, and if no food is available normal breeding creates no offspring and resets its breeding timer.
- Hybrid breeding requires two individual parents, one male and one female, but has no race-compatibility restrictions. Demon Lords may breed with Vassals; Vassals may breed with one another; captured prisoners/creatures may be crossed with either. Hybrid offspring are automatically Vassals and may exceed the normal Vassal cap.
- A hybrid's mother supplies its base race and physical baseline (including size and movement speed). Both parental racial identities are retained, and UI race labels display Mother • Father. Per-stat rank is inherited from the higher-ranked parent; half of each parent's skill pool contributes to the child's potential skill pool. The child starts at level 1 and inheritance is snapshotted at conception.
- Hybrid gestation baseline for size-1 Human × Human is 270 turns. Gestation scales with parental size and adds both parents' broad-race modifiers: Human 0, Slime −30, Fairy −15, Elf +15, Dwarf +15, Beast +45, Vampiric +45, Oni +30, Demonic +30, Fallen Angel +80, Dragon +120 each. Initial formula: 270 + 20 × (max(parentSize, 1) − 1) + motherModifier + fatherModifier, with a positive floor.
- Hybrid gestation is food- and AP-intensive. The responsible Demon Lord's AP pool pays 20% maximum AP per gestation when the Demon Lord is a parent, or 10% when both parents are Vassals. Charges add and no more than five gestations may be active per Lord. Gestating Vassals cannot raid or perform intelligence missions. A successful rescue cancels gestation and produces no hybrid.
- Zerger AI prioritizes Breeding Chambers, Monster Dens, normal breeding and food procurement. Elite-focused AI seeks powerful captives/Vassals and crossbreeding opportunities. AI forecasts food requirements and buys through existing economy systems during its decision turn.
- Forced-breeding incidents remain hidden until discovered through existing intelligence systems. Discovery causes major threat and negative relations. Only discovery by a human country that one of its humans is being forcibly bred creates the urgent, high-reward Adventurer captive-rescue mission; high-ranking parties are prioritized and an eligible high-level party is auto-assigned if necessary.
- No parallel food, Vassal, intelligence, mission or rescue system is introduced; no save schema/version or destructive migration changes are allowed.

## Mobile landscape world-map presentation (2026-12-30)

- On touch-first mobile devices in landscape orientation with a short viewport, keep the World / Dungeon / Diplomacy navigation row visible above the world-screen scroll area.
- Fit the complete world map into the initial visible area below that navigation row, preserving the map's aspect ratio. Do not crop or stretch the map to force a width-filling layout.
- Keep the map display modes, zoom/reset controls, territory details, and End Turn / Save Game actions below the map in the same vertical scroll flow.
- Vertical touch gestures that begin on the map scroll the world screen; predominantly horizontal touch gestures pan the map. Taps continue to select territories.
- Apply this compact fit-and-scroll layout only to touch-first, short landscape viewports. Keep portrait mobile and desktop layout behavior unchanged.
- This is a presentation/input-layout decision only. It does not change map data, gameplay rules, world state, save formats, persistence, or migrations.


## Persistent Adventurer party banner assignment (2026-12-30)

- Every newly created persistent Adventurer party receives one randomly selected banner asset from the 40-file `assets/party banners/` set. The selected filename is stored as the party record's additive `bannerId` field.
- A party's saved `bannerId` is authoritative and is never rerolled during loading or later initialization.
- Existing party records without `bannerId` receive a deterministic fallback selected from their stable party ID. The fallback is then persisted on the party record so that legacy saves display the same banner on every subsequent load.
- Banner assignment is presentation metadata only. It does not affect party generation, intelligence, gameplay, rank, or combat, and does not require a save schema/version bump or migration.


## Known Parties compact banner layout (2026-12-30)

- Known Parties cards show the party name and compact intelligence metadata above a short horizontal banner spanning the card width. Keep the image strip about 88px tall on desktop and 68px on mobile; use a cover crop so wide cards do not make each party occupy excessive vertical space. The banner remains the full-width click target for opening that party's registry.
- In the selected-party Adventurer Registry, the “Selected Adventurer Party” label, party name, intelligence level/confidence, and leader details form one left-side information block. A compact banner sits beside it on the right, occupying about 40% of the section width, around 96px tall on desktop, flush with the section's right edge. On narrow mobile layouts, use a narrower 34% banner around 78px tall.
- Party statistics and member details remain below the combined information/banner row.
- This is a presentation rule only: it does not broaden intelligence visibility, change dossier facts, or modify persistent party/banner data.


## Adventurer class starting-stat rank balance (2026-12-30)

- Class rank and individual starting stat ranks remain distinct, but starting profiles must support the class's declared overall rank. Across the 174 E–A classes, target roughly 80% with exactly two stats at class rank, 10% with one identity stat one rank above and another at class rank, and 10% with exactly three stats at class rank; all remaining stats are below class rank. The catalogue target is 140 / 17 / 17 (80.5% / 9.8% / 9.8%), with small identity-driven adjustments allowed. Because runtime overall rank is the second-highest stat, the specialist pattern must retain one stat at class rank as its second-highest value; one above plus one below would change the declared overall rank. No stat may exceed +1, and identity priorities remain individually authored.
- The one or two higher stats are selected from each class's individually authored identity/investment order. Tanks, physical fighters, Rogues, casters, Healers, and Support classes must not be flattened into one category template; the two leading stats remain class-specific.
- S-rank classes have exactly two S stats; S+ classes exactly three; SS classes exactly four; SSR classes exactly five. The counts are exact, not lower bounds.
- Non-identity stats should remain meaningfully lower. S-rank profiles place their three non-S stats at C/D/F, S+ profiles place their two non-S stats at C/D, and SS profiles place their one non-S stat at D. SSR is the explicit five-S exception. Do not fill a profile with the class rank or S rank merely because that rank is permitted elsewhere in the ladder.
- The story-only F-rank The Weakest Hunter is an explicit exception to the E–A one/two-stat distribution and retains its intentionally weak F/F/F/F/F baseline.
- Runtime hydration treats `class-skill-profiles.js` as the authoritative source for starting `statRanks` and `statInvestmentPriority`; older nested `skill_profile` duplicates may contribute skill metadata but cannot override those two authored fields.
- This rule governs authored class starting baselines only. It does not lower earned character stats, alter stat-investment priorities or promotion preservation, or change XP, save formats, persistence, or migration behavior.

## Adventurer skill-title naming

- Active, Passive, and Ultimate skill titles are concise names for the actual technique, trait, or signature effect. Do not mechanically prepend the owning class name or class theme to generic skill names; class ownership is already represented by the skill's class metadata.
- Preserve individually authored, thematically meaningful titles. When an authored title redundantly starts with the full class name or its possessive form, rename it to a distinct thematic title rather than blindly truncating it.
- This naming convention changes display/content strings only. It does not change skill IDs, mechanics, costs, descriptions, targets, unlocks, Veterancy replacements, AI preferences, or save records.

## Rival Demon Lord autonomous Vassal recruitment (2026-12-30)

- Rival Demon Lords pursue Vassal-capacity growth as a scheduled part of their existing simulation. They check every 18 in-game days, and each currently open slot receives its own deterministic success roll. A failed slot stays vacant for a later check; recruitment is not a one-Vassal guarantee and does not use a single roll for the whole roster.
- The first recruited Vassal should be a living, weapon-capable humanoid whenever one is available. If its roll fails, other Vassal types must not jump ahead and become the first Vassal during that same check. When no eligible humanoid candidate exists, one open slot stays reserved for that infiltrator capability until the Lord acquires one.
- Vassal candidates come only from the Lord's own active summoned forces and qualifying prisoners. Rank is the leading strength signal, followed by level and Veterancy; playstyle preferences influence role selection without overriding a materially higher rank. Zerger Lords prefer mages and ranged/backline support behind their frontline.
- Eligible rival personalities can recruit suitable human/humanoid prisoners through a distinct NPC-only path without Will-breaking. The player-facing Will system and racial recruitment rituals remain unchanged.
- Any successful recruitment commits only the recruiting Lord's own nine-global-turn AP budget and suppresses that Lord's other strategic actions for the cycle, including breeding AP reservation and construction skips. Other Lords processed in the same cohort/sub-cohort/batch keep their independent AP and continue normally.
- The system reuses the existing Vassal roster, unit proxies, prisoner history and world-raid projection. It does not add a Vassal database, continuous world search, save migration or save-version change.
- The base chance is 50% per vacant slot. Percentage-point race modifiers are Human −5, Oni +10, Demonic +8, Elf −10, Dwarf 0, Slime +8, Beast +5, Fairy +5, Vampiric −10, Dragon +10, and Fallen Angel −15. The resulting chances are 45%, 60%, 58%, 40%, 50%, 58%, 55%, 55%, 40%, 60%, and 35%, respectively. These are tunable balance constants; the per-slot deterministic decision model remains unchanged.

## Demon Lord race skill progression and universal Basic Attack

- Each of the 11 Demon Lord races owns exactly 20 tailored active race skills. The mechanically separate, un-specialized base Demon Lord uses the exact Human Demon Lord skill pool/definitions/IDs. Race specialization at level 3 selects the chosen race's tailored pool.
- Physical race skills unlock from Body; magical race skills unlock from Magic. E unlocks none; D/C/B/A/S distribute each category using floor(total/5) per tier plus remainders assigned from S backward (14 skills: D2/C3/B3/A3/S3). Each category must contain at least five skills.
- Demon Lord race skills should be comparable to SSR–S-rank Adventurer skills. Each skill may cost HP, stamina, mana, or a combination; early D-rank skills must remain usable by level-1 Demon Lords after reaching the required D stat rank.
- Adventurers and Demon Lords always have a shared Basic Attack. Tactical use costs 1 BP and 3 stamina. The action has no skill damage multiplier or skill-specific effects. Physical weapon flat damage applies only to valid physical weapons; staff never contributes flat physical damage.
- Autobattler keeps the universal composite power calculation (base damage, skills, gear, defense, stats, health/injuries, character level, overall rank, and Veterancy) for all combatants. A Basic Attack/base-damage floor ensures members with no unlocked offensive skill still contribute their baseline attack; it does not replace stronger skill output or existing power multipliers.
- New-game character creation collects name and gender only; no S+ Aura Knight skill choice. New Demon Lords draw unlocked skills from the base/Human Demon Lord race pool according to Body/Magic rank.
- Unlocked race skill lists are derived from canonical race data and current ranks. Preserve existing save serialization/version and do not introduce a migration or destructive rewrite.

## Player unit training and faction-wide idle recovery (2026-12-30)

- Unit Training is a player-only action for the player's summoned creature stacks and Vassals. The player assigns exactly two different eligible members to a persistent pair; a member may belong to only one pair. The Demon Lord, Adventurer parties, rival Demon Lords and NPC units do not use this training feature.
- Each pair costs 15 AP total per in-game day. Each partner receives 2 XP per day through normal progression and takes 5% maximum-HP direct training damage. Training damage cannot kill; it does not create wounds, body-part damage, permanent injuries or death. The player may stop a pair at any time.
- A pair advances only once at the daily boundary after the existing AP refresh, and only when both members are available and the complete pair cost is affordable. Insufficient AP, an active tactical battle, world deployment, field/intelligence mission, or breeding commitment pauses the entire pair for that day without partial cost, XP or damage.
- Training assignments persist in the existing save state. Training members cannot be dispatched on a player world expedition, redeployed as a Vassal, or assigned to Vassal intelligence missions until training is stopped.
- Replace old 3%-per-global-turn summoned-stack HP recovery with 10% max HP once per in-game day for all living tracked player Demon Lords, summoned units and Vassals that are idle. Include the player's Demon Lord. Existing stamina and mana regeneration remain unchanged.
- Extend the same 10% max-HP daily idle recovery to all tracked human Adventurers/government heads and every rival Demon Lord and their tracked summoned units/Vassals. Use only existing finite HP/max-HP records; do not fabricate health values or add a parallel health store.
- A character/member does not recover for a day if they are deployed on a world raid/expedition or participated in a world autoresolve. Any active tactical battle in the player's Combat screen suppresses recovery for the player's entire owned roster at that daily boundary, including when the battle was started and completed within that day.
- Recovery and training use the canonical three-global-turn daily clock, existing human registry, rival simulation/cohort save pipeline, and existing character XP progression path. Additive optional record fields only; save serialization/schema version, IndexedDB version, cloud protocol and migration behavior remain unchanged.


## Leon Kennedy named story Adventurer (2026-12-31)

- Leon Kennedy is a ninth canonical named story Adventurer, registered under the stable key `leon_kennedy` and ID `story-leon-kennedy`. Generated worlds guarantee the Old English origin in addition to the existing Russian, Japanese, Korean and Italian origins; Leon always spawns in an Old English-origin country.
- Leon starts in the existing canonical Sharpshooter class at its authored C- or D-rank. His AI uses the existing Flanker behavior and his morality is kept at 90.
- His story weapon policy is a single Pistol before level 50 and Pistol + Axe dual wield after level 50. Axe is the existing canonical weapon type; no Hatchet weapon type or new weapon category is added.
- At level 50 Leon automatically specializes into the existing SSR Menace class. The story promotion derives Sharpshooter's starting rank from the live class catalogue and preserves the normal story-promotion stat-investment safeguards.
- Leon's normal SP and Veterancy SP use Body as primary and Power as secondary; Power catches up whenever Body advances past it. After promotion, the saved SP cursor repeats ten Body points followed by ten Power points.
- The supplied `leon_kennedy.png` named-character portrait is mapped by stable story key. His registry entry automatically participates in the existing first-year world-autoresolve protection through turn 1,095; this does not protect him from player-controlled tactical dungeon combat.
- All behavior reuses the current named Adventurer, story-promotion, weapon preference, portrait and casualty-protection systems. No new database, save schema/version, migration, IndexedDB version, or cloud-save protocol is introduced.


## Dungeon Master Phase 5 — divine manifestation boundary (2026-12-31)

The guide's single wild-monster exception is implemented as a temporary event-owned S-rank defender selected from an explicit existing catalogue template allowlist. It may appear only in battles on its event tile, uses the existing world autoresolver, is consumed after its first battle, cannot migrate, and is never inserted into a persistent party, Demon Lord roster, or dungeon garrison. Event expiry/cancellation also removes its availability; no separate persistent monster record is created.
