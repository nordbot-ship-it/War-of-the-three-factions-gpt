## Current task — Vlad Soara S+ Aura Knight and immediate Power/Body investment (2026-12-29)

**Status:** Implemented and CI-validated on the feature branch; PR #53 is open and unmerged.
**Baseline:** `main` commit `91ef2296995fc6c0e761d8738836f792bdba67e1`.
**Requirements source:** The user's explicit correction in the 2026-12-29 conversation.
**Precedence:** This task supersedes earlier Vlad-specific descriptions that say Aura Knight is S rank, Mana begins at A and must be raised through SP investment, or the Power/Body rotation begins only after Mana reaches S. It does not authorize a general class-rank redesign.

### Confirmed requirements

1. Vlad remains a guaranteed unique male Human Adventurer who starts as an E-rank Swordsman.
2. At character level 50, Vlad deterministically specializes into the **S+-rank Aura Knight** class. This remains a one-character exception to the ordinary maximum-three-class-rank specialization rule. Generic characters must not inherit this exception.
3. At that promotion, Vlad's **Mana stat is set to S rank** as a named-character progression baseline. No SP is spent or fabricated to obtain that rank. Preserve any existing lifetime Mana investment; Mana's rank progress is zero once its stat rank is S.
4. Vlad keeps his existing pre-specialization progression: one SP per level and automatic Power-first / Body-catches-up allocation.
5. Vlad keeps his existing post-specialization award of **3 SP per level** (the normal one plus Vlad's named-only two-SP bonus). Since Mana is already S at promotion, all post-specialization SP is invested into Power and Body in alternating **10-point blocks**, beginning with Power and then Body. Do not route post-specialization SP into Mana.
6. Preserve earned Power/Body ranks, lifetime investments, partial progress, class history, skill unlocks and the existing Aura Knight level-50 skill grant.
7. Reuse the existing saved `storyProgression.postManaCycle` state as the 10-point Power/Body rotation for compatibility; it now begins immediately after specialization. Keep its synchronization through persistent, tactical and world-battle character copies.
8. Do not change generic class stat profiles, generic class specialization eligibility, normal character SP growth, Veterancy/event SP awards, save payload formats, IndexedDB schema/version, cloud-save protocol, or migration/versioning.

### Acceptance criteria

- The real class catalogue entry selected for Vlad is Aura Knight with class rank S+; Vlad becomes classRank S+ at level 50.
- The named exception accepts only Vlad's E-rank Swordsman-to-S+-rank Aura Knight transition. An ordinary E-rank Swordsman still cannot specialize directly into that S+ class, and generic one-to-three-rank rules remain unchanged.
- At level 50, Vlad's Mana stat is S with no newly added Mana investment; any existing Mana lifetime investment is preserved and Mana progress is zero.
- From levels 51–100, Vlad receives 150 SP and invests all 150 into Power/Body in fifteen consecutive 10-point blocks, starting with Power. The post-specialization totals are +80 Power and +70 Body, with the next block set to Body and no partial block remaining at level 100.
- Vlad's Power/Body pre-specialization investment and partial progress remain intact through level-50 specialization.
- The current Aura Knight skill milestones, previous Swordsman skills, level-100 ultimate, and existing save/load behavior remain valid.
- Save/load, tactical combat and world-battle copies retain classRank S+, Mana S and the current Power/Body block position.
- No generic Adventurer receives Vlad's extra 2 SP per level or named-only S+ specialization bypass.
- Focused named-character tests, relevant skill-system tests, JavaScript syntax checks, embedded page-script checks and the configured full CI suite pass. Record outcomes only after they run.

### Implemented scope

- `skill-system.js`: add S+ to the class-rank ordering and make the loaded class-catalogue build expose Aura Knight as S+; use S+ for Vlad's level-50 transition; narrow the exception to this exact Vlad E-rank Swordsman-to-S+-rank Aura Knight transition; continue to enforce ordinary one-to-three-rank specialization for everyone else; grant Vlad S-rank Mana at promotion without fabricating SP and preserve any existing lifetime Mana investment.
- `engine.js`: validate the S+-rank Aura Knight active-skill pool during player initialization and label its failure messages consistently.
- `index.html`: update the main-menu starting-skill screen to find the S+-rank Aura Knight and display S+ labels.
- `tests/story-character-vlad-soara.test.cjs`: verify the S+ transition, free S-rank Mana, preserved investment/progress, 150-SP Power/Body rotation (+80 Power / +70 Body), save/load, tactical combat copying, and world-battle copying.
- `tests/class-skill-design.test.cjs`, `tests/player-character-creation.test.cjs`, and `tests/named-adventurers.test.cjs`: cover S+ catalogue identity, remote/bundled starting-skill selection, and the existing S-bucket normalization for above-S Adventurer ranks.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`: updated the durable player-starting-skill and Vlad progression descriptions. The generic Aura Knight five-stat profile remains unchanged.
- `IMPLEMENTATION_LOG.md`: records the changed files, final test run, PR and compatibility result.

### Validation result

- GitHub Actions PR-head run #2081 ([run 52490824691](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52490824691)): **633 passed, 0 failed, 0 skipped**.
- JavaScript syntax check and embedded `index.html` / `dev.html` script syntax checks passed.
- The successful run validates branch head `2f6eefb524f51690c8ba46b9409616501828f66f`, including all runtime and test changes. Subsequent commits in this PR update documentation files only; no runtime code or tests changed after the successful run.
- PR #53 remains open and unmerged.

### Save and compatibility impact

No new save fields are required. The existing `storyProgression.postManaCycle` object remains the persisted 10-point rotation state, so no save-schema, IndexedDB, cloud protocol or migration change is planned. Existing class and progression records continue using their current fields.
  
---

## Current task — Finish the three remaining guild mission integrations (2026-12-28)

**Status:** Implementation and focused regression tests are committed; final PR-head CI passed 622 tests, 0 failed, 0 skipped, and both JavaScript and embedded dungeon UI syntax checks. PR #48 is ready for merge.  
**Baseline:** `main` commit `7d31df79c504f9c48f034f363104ad20a8a79ed1`.  
**Working branch:** `feature/country-guild-economy-missions-20261228`.  
**PR:** #48 — Country-funded guild economy and adventurer contracts.  
**Requirements source:** The user's explicit instruction in the current conversation: finish the remaining three missions, then merge PR #48 into `main`.  
**Scope boundary:** Complete these mission types inside the existing country/guild request, Adventurer party, world expedition, war, and battle-settlement systems. Do not create an independent mission simulator.

### Confirmed requirements

1. **Dedicated guild-funded war-recruitment contracts**
   - Add a distinct country-wide guild contract that recruits an existing eligible Adventurer party into the host country's already-active war effort.
   - The host country must be an actual participant in the active war. The accepted contract must carry the canonical `warId` and the host country's correct `warSide`, and dispatch through the existing expedition / war-party path.
   - Reuse the existing war eligibility, grace-period, opposing-target, and ten-outgoing-party-per-side rules. Do not create a second war record, a private guild war roster, or a parallel deployment scheduler.
   - A guild contract pays from that issuing guild's own Gold/Silver/Copper wallet through the existing contract acceptance flow. Do not charge Demon Lord AP or silently combine the guild and country treasuries.
   - Preserve existing country war deployments, Vengeance campaigns, and urgent territorial-defence dispatches. The new contract must not replace, delay, or duplicate those paths.
   - If a contract can no longer dispatch because the war ended, the target ceased to be eligible, or the existing war slot cannot be acquired, it must not strand the party or keep a payment for a deployment that did not happen.

2. **Stealth assassination against marked targets**
   - Add a distinct assassination contract against a marked, living Demon Lord, named Adventurer, or Demon Lord Vassal.
   - Target marks belong to the host country's existing authoritative intelligence record under `world.intelligence.order.countries[countryId]`. Do not introduce guild-owned marks, duplicate dossiers, or a second intelligence owner.
   - Resolve the target from the canonical world / Adventurer / Vassal registry and use its current valid world location. Reject unmarked, missing, dead, defeated, protected, or otherwise ineligible targets.
   - Prefer an eligible party with real stealth capability based on its existing member class, traits/preferences, and stealth-related skills. A merely high-combat-power party must not be treated as a stealth specialist.
   - Assassination requires successful stealth execution. Detection or failed stealth must not kill or otherwise remove the marked target. A successful assassination must settle the target's death through the existing canonical character / Demon Lord / Vassal lifecycle exactly once.
   - The issuing guild funds the contract using the existing wallet and acceptance/refund path. Its result and any intelligence generated are written only to the host country's existing intelligence record.

3. **High-value target elimination**
   - Add a separate non-stealth elimination contract against a marked, living Demon Lord, named Adventurer, or Demon Lord Vassal.
   - Use the same canonical target eligibility, current-location lookup, expedition, battle-result, and death-settlement paths as assassination.
   - Do not require stealth capability or a stealth-success result; the party may use ordinary combat.
   - Its guild-funded reward must be strictly lower than the corresponding assassination reward for the same target/rank/difficulty.
   - Successful target deaths must use the existing canonical lifecycle exactly once. Failed missions must not delete or falsely mark the target as dead.

### Acceptance criteria and regressions

- A host-country guild can post a war-recruitment request only for an active war in which that country participates. Acceptance sends an existing country party with the correct war ID/side, consumes a guild reward once, and respects the current war grace period and ten-party limit.
- Ended wars, non-participant countries, same-side targets, protected targets, and full war slots cannot create a successful recruitment deployment. Failed dispatch leaves the party available and does not retain the guild payment.
- Assassination contracts only target living marked Demon Lords, Adventurers, or Vassals at a valid current tile. Party selection prefers actual stealth-capable members; failed/detected execution preserves the target; a successful hidden execution removes it through canonical death handling.
- High-value elimination uses the same marked-target validation and canonical death handling but is allowed for non-stealth parties and does not use assassination's stealth success gate.
- For equivalent target rank/difficulty, the high-value elimination reward is demonstrably lower than the assassination reward. Wallet denomination and guild payment/refund behavior remain value-preserving.
- Repeated arrival, battle, settlement, save/reload, or result callbacks cannot duplicate a target death, guild payment, or country intelligence report.
- All three mission types reuse bounded existing request/operation state. Do not add permanent completed-contract history, another guild intelligence archive, another Adventurer registry, a new war/deployment system, or a save/version/IndexedDB/cloud protocol migration.
- Existing dungeon missions, sabotage, dungeon earnings sharing, country income, party-to-guild assignment, country migration, shared country intelligence, country war deployments, urgent defence, Vengeance campaigns, and existing war settlement continue to pass regression tests.

### Planned implementation and validation scope

- Update `world-raid-scheduler.js` for request eligibility, mission selection, war-linked dispatch, marked-target lookup, stealth party qualification, and idempotent mission settlement.
- Update `engine.js` only where a small canonical mark/death helper or exposed API is required; keep all target records in existing world and country-intelligence registries.
- Update the relevant existing scheduler / guild-economy / war integration tests, adding focused cases for each mission and their failure/duplicate paths.
- Updated `SYSTEMS.md` with all three mission integrations. `IMPLEMENTATION_LOG.md` will record the final changed files, CI run, test totals, and validated commit after the rerun. `DESIGN_DECISIONS.md` is unchanged because these missions reuse confirmed country/guild ownership and existing dispatch/settlement rules.
- Keep PR #48 unmerged until all required checks pass and the completed diff has been reviewed against this specification. Merge into `main` only after that validation.

## Current task — Country-funded guilds, shared country intelligence, and adventurer contracts (2026-12-28)

**Status:** Core country/guild economy and existing-path contract integration implemented and CI-verified on the feature branch. GitHub Actions run #52435916926 passed 616 tests, 0 failed. The branch remains unmerged. Explicit assassination and high-value-target mission resolution, plus a dedicated guild war-recruitment contract, remain follow-up work; existing war and urgent territory-defense scheduling is preserved.  
**Baseline:** `main` commit `7d31df79c504f9c48f034f363104ad20a8a79ed1`.  
**Working branch:** `feature/country-guild-economy-missions-20261228`.  
**Requirements source:** User instructions in the 2026-12-28 conversation.  
**Scope boundary:** This is a lightweight country-support system for the Demon Lord battle royale, not a full guild simulation.

### USER-SPECIFIED — Core purpose and exclusions

- Guilds are an extension of their host country and its existing persistent Adventurer parties. They exist to fund missions and deliver intelligence to their country.
- Do not create a full guild lifecycle, guild management UI, guild promotion/rank ladder, NPC guild-member simulation, autonomous guild diplomacy/war, or duplicate adventurer-party system.
- Use the existing persistent named Adventurers and parties. Every party must be assigned to a guild belonging to its own current country. Cross-country party migration or transfer must update its guild affiliation to a destination-country guild.
- No world-map random monster encounters or monster-hunting missions. Monsters spawn only inside dungeons; hostile world-map encounters are hostile raiding parties.
- Country and guild actions use currency only. They do not use Demon Lord AP.
- Country and guild balances are separate wallets, each retaining separate Gold, Silver, and Copper balances. Their values may be compared for affordability, but coins must not be silently converted or merged in storage.
- Exchange values: 1 Gold = 100 Silver = 100,000 Copper; therefore 1 Silver = 1,000 Copper.
- Country intelligence is authoritative and singular: `world.intelligence.order.countries[countryId]` holds the country's report list, dossiers, and codex. Guild missions write to that country's existing intelligence store. Do not create guild-owned report copies, guild dossiers, guild report histories, or other duplicate intelligence records.
- A guild's own money remains separate from its country's money, even though its intelligence work updates the country's records.
- Do not keep permanent completed-contract history. Only active/accepted requests or operations that must survive save/load should be persisted; use existing bounded request/operation stores.

### USER-SPECIFIED — Country income and guild count

- Every 30 in-game days (90 global turns at three turns per day), each country generates income based on its current population.
- Income rate: **0.75 Gold-equivalent per 100,000 population per 30 days**. A 2,000,000-population country therefore generates **15 Gold-equivalent per 30 days**.
- The value calculation uses the shared denominations above, but the actual country wallet retains separate Gold, Silver, and Copper amounts.
- Allocate **5% of each month's country income value to that country's guilds collectively**; the country retains the remaining 95%. Split the guild allocation evenly among that country's guilds.
- Number of guilds is determined from country population at initialization:
  - Below 600,000: 1 guild.
  - 600,000 through 1,100,000: 2 guilds.
  - Above 1,100,000: 3 guilds.
- Guild count and identity remain stable after initialization; do not dynamically create/destroy guilds each time casualties change country population.
- A large 2,000,000-population country has 15 Gold-equivalent monthly income, 0.75 Gold-equivalent total guild funding, and 0.25 Gold-equivalent for each of its three guilds.

### USER-SPECIFIED — Dungeon revenue

- When a party successfully completes a dungeon operation and retains its dungeon earnings, transfer **5% of each denomination actually earned** to that party's assigned guild:
  - 5% of Gold earnings as Gold.
  - 5% of Silver earnings as Silver.
  - 5% of Copper earnings as Copper.
- Do not convert the denomination of dungeon earnings for this share.
- Failed, wiped, or abandoned operations do not pay a successful-completion share. A party that successfully retreats with collected loot retains the existing loot rules and pays the guild share only on the loot it actually brings out.
- Reuse existing dungeon loot/chest and combat settlement paths; do not create a parallel loot system.

### USER-SPECIFIED — Guild contracts and missions

- Guilds can post country-wide quests/contracts that any eligible Adventurer party belonging to that same country can accept.
- A guild can also issue a direct mission to one of its assigned parties, reusing the existing direct guild guest exploration/party-operation integration.
- Guild contract reward/outlay scales with mission difficulty and target rank. Low-rank quests may be cheap; higher-rank targets should be meaningfully more expensive. Only higher-rank missions should normally require Gold; lower ranks can use Copper and Silver.
- Mission types to support through existing systems:
  - Investigate a missing Adventurer or party whose dungeon operation did not return and whose fate was not witnessed.
  - Rescue an Adventurer known to have been captured.
  - Dungeon sabotage: enter a dungeon to destroy/disarm as many traps as possible, prioritize trap objectives over fighting, and retreat at high danger.
  - Dungeon clear.
  - Dungeon intelligence/exploration.
  - War recruitment for the host country, allowing Adventurer parties to join its war effort.
  - Defend a country territory during war or against a hostile raid.
  - Target assassination against a marked Demon Lord, Adventurer, or Demon Lord Vassal; prefer stealth-oriented parties and require stealth execution.
  - High-value target elimination against a marked target without requiring stealth; its reward is lower than assassination.
- Existing reputation and renown systems remain the progression/reward systems. Do not add guild promotions.
- Guild-funded intelligence operations must update the country dossier/report store directly. The country is the intelligence owner, not the guild.

### IMPLEMENTATION RESULT — 2026-12-29

**Validated commit:** `2a0d137292037e174d45d94b165989272ad43c81`  
**GitHub Actions:** [Run #52435916926](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52435916926) — 616 passed, 0 failed. JavaScript and embedded dungeon UI syntax checks passed.  
**PR:** [#48 — Country-funded guild economy and adventurer contracts](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/48) — remains draft/unmerged.

Implemented and verified:
- Population-based country income on 30-day boundaries, 1–3 country guilds, 5% monthly guild grant, separate denomination wallets, fixed-rate conversion, and country/guild value preflight before spending.
- Existing-party home-country guild assignment, including party migration and white-peace party transfer.
- Guild-funded direct timed scouting and real dungeon exploration/quest/rescue/sabotage entry points; country-wide guild-issued contracts reuse the existing bounded request scheduler.
- Successful retained dungeon currency loot pays 5% in each original denomination to the assigned guild; the party keeps the remaining 95%. Failed/wiped loot is not shared.
- Country intelligence remains the single authoritative report/dossier store. New guild operations do not create guild intelligence copies.
- Existing urgent territory-defense and war-party systems remain in place; legacy daily country raidTreasury minting is retired.

Mission coverage boundary:
- Direct missing-Adventurer investigations and captured-Adventurer rescue use existing intelligence/prisoner/dungeon paths.
- Dungeon clearing, exploration/intelligence, and trap sabotage use existing party/dungeon systems; country-wide trap-sabotage contracts are supported by the scheduler.
- The existing scheduler continues to handle urgent territorial defense and war deployments, but a dedicated guild-posted war-recruitment contract is not yet added.
- Marked-target assassination (stealth) and high-value-target elimination are not yet implemented. Do not treat those two mission types as complete.

Save compatibility:
- No save-version, IndexedDB schema, cloud protocol, or destructive migration was added.
- Existing country currency balances and legacy guild records are preserved. New country wallets start at zero. Legacy `raidTreasury` no longer generates new income and is not an operating wallet.

### IMPLEMENTATION DISCOVERY — Existing systems to reuse

- Persistent parties already have `countryId`, `guildId`, and `guildName`; party membership and whole-party migration already exist.
- Guild integration currently lives under `world.intelligence.order.guilds` and `registerIntelligenceGuild`. Its current single numeric treasury must be extended to separate Gold/Silver/Copper; its `reports` array must stop receiving new intelligence copies.
- Country intelligence already uses `world.intelligence.order.countries[countryId]`; country currency is currently stored on the persistent country record as `intelTreasury`, `intelSilver`, and `intelCopper`. Treat these existing fields as the country operating treasury for intelligence, diplomacy/war concessions, and guild funding rather than introducing a second country wallet.
- The current country treasury initializer seeds a large square-root starting Gold balance. Replace the new-game default with the approved population-income economy; do not silently rewrite balances already present in saved games.
- The world raid scheduler currently grows `country.raidTreasury` on a separate daily square-root formula and pays country-request rewards from it. Remove that parallel income path and fund country-wide guild requests from the issuing guild's treasury instead.
- The world raid scheduler already has bounded country requests, eligible-party acceptance, deadlines, party dispatches, mission settlement, and reputation changes. Extend this path rather than create a second contract scheduler.
- Actual dungeon combat already tracks collected chest loot in `combat.partyState.lootCollected`, records exploration observations to the country, and supports exploration, questing, captive rescue, and missing-Adventurer objectives. Extend these paths for guild settlement and requested missions.
- Existing `finishAdventurerIntelOperation` and `recordDungeonExplorationIntel` add reports to the country and additionally copy them into `guild.reports`. New behavior must write only once to the country store.
- Preserve any legacy guild-report data already present in older saves without generating new guild-level duplicates or destructively rewriting existing saved records.

### APPROVED IMPLEMENTATION DEFAULTS

The approved denomination mix for new monthly income is:
- Allocate 20% of income value to whole Gold coins, 30% to whole Silver coins, and the exact remaining value to Copper coins.
- Use integer copper-value arithmetic; whole Gold and Silver amounts are floored and the exact remainder is carried as Copper, so the total always equals the monthly formula.
- Pay the 5% guild allocation from the current month's new Copper income as Copper, split evenly among guilds. This does not convert or rewrite any pre-existing balance; it simply defines the denomination in which the monthly guild grant is paid.
- Currency conversion is supported at the fixed exchange rates, without fees or value creation: 1 Gold = 100 Silver = 100,000 Copper. Wallet balances remain denomination-specific; conversion explicitly decreases the source denomination and increases the target denomination. Countries and guilds must be able to break larger coins or consolidate lower denominations as needed so they cannot become stuck with unusable piles of Copper.
- Country/guild AI spending may automatically perform only the minimum necessary conversion immediately before a legitimate payment when the wallet has sufficient total value. Prefer spending the requested denomination first, then use the smallest necessary conversion; preserve any remainder as real coins in its resulting denomination. Never allow a payment to exceed the wallet's total value or silently write off conversion remainder.
- New country wallets start at zero and begin accruing on the first 30-day boundary; existing saved balances are preserved. Retire the old daily `raidTreasury` generation as a source of new money.

### Approved implementation files and acceptance coverage

- `engine.js`: country/guild treasury helpers, monthly income/funding, deterministic country guild creation and party assignment, migration/transfer reassignment, guild-funded direct operations, single-country intelligence writes, and 5% dungeon-loot settlement.
- `world-raid-scheduler.js`: reuse the existing bounded request/accept/dispatch/resolve pipeline for guild-issued country contracts; pay rewards from the issuing guild wallet; remove the old daily country `raidTreasury` growth path; support the listed target/mission types and country-only eligibility.
- `war-management.js` and its existing caller in `index.html` only where required to make human-country peace concessions use the same three-denomination country wallet and value rules; no guild screen or new guild UI.
- `tests/intelligence-system.test.cjs`: change existing guild exploration assertions so reports/dossiers are written once to the country, not copied to guilds.
- New focused guild-economy/contract tests and relevant existing party/war integration tests: 30-day/90-turn income cadence, population formula, guild-count thresholds, 5% guild allocation, three-currency value math and denomination preservation, party-to-home-country guild assignment including migration, guild-funded direct and country-wide quests, mission success/failure settlement, 5% per-denomination dungeon share, and absence of guild intelligence copies.
- `SYSTEMS.md` and `IMPLEMENTATION_LOG.md`: document the implemented boundary and verified outcomes. Update `DESIGN_DECISIONS.md` only if a lasting project decision beyond the user-approved feature scope is confirmed.

**Save impact:** Additive guild wallet/assignment and monthly-processing state only; no save-version, IndexedDB schema, cloud protocol, or destructive migration change. Existing country currency balances and legacy guild records are preserved. Legacy `raidTreasury` is no longer a source of new funds after the feature is enabled.

---

## Current task — Individually authored Adventurer stats, stat-scaled effects, stealth, and Veterancy (2026-12-28)

**Status:** Approved for implementation in the current conversation. Requirements recorded before gameplay-source changes.  
**Baseline:** `main` commit `7d31df79c504f9c48f034f363104ad20a8a79ed1`.  
**Branch:** `feature/adventurer-class-stats-veterancy-20261228`.  
**Implementation clarification:** The 185 authored profiles cover the canonical class catalogue. The population system's non-catalogue F-rank fallback remains five F stats because the canonical catalogue contains no F-rank class entry. Government heads retain their separate S/S/A/A/A profile. National rank-pool accounting moves each materialized or reserve Adventurer from the unmaterialized F estimate into that character's calculated overall-rank bucket.

**Requirements source:** The user's confirmation that the revised inheritance rule and the rest of the implementation proposal are approved, with the following additional corrections: Magic controls magical damage/healing output and effect intensity; Mana controls effect duration; Knowledge affects stealth strength and detection; healer/support contribution is distributed relative to average per-DPS-member output; and all 185 class stat profiles must be individually authored using the existing class-specific skill names/effects/descriptions as identity evidence.  
**Implementation order:** This section is the first commit on the task branch and must precede gameplay-source edits.

### A. Individually authored profiles for all 185 classes

1. Add explicit, individually authored five-stat baseline ranks for every one of the 185 live classes:
   - `Magic`
   - `Mana`
   - `Body`
   - `Power`
   - `Knowledge`
2. Do not derive the profiles from six broad skill categories, category templates, role buckets, or one generic rank-per-class-rank rule. Every profile must be authored for its own class identity.
3. Use the existing class-specific skill names, active/passive/ultimate effects, skill descriptions, existing `CLASS_SKILL_DESIGN.md`, and each profile's authored focus/prohibited/ultimate identity as the evidence for the stat distribution. For example, classes whose actual kit emphasizes stealth, reconnaissance, and information should express that in Knowledge; classes whose techniques rely on magical output should express Magic; durable/mobile physical classes should express their particular Body/Power balance. A class's category alone is not sufficient evidence.
4. Each class must also have individually authored stat-investment weights or a complete priority order for later automatic Veterancy SP allocation. Do not use the old broad `characterStatPriority()` category/name regex as the Adventurer fallback.
5. Aura Knight's exact baseline is:
   - Power S
   - Body S
   - Magic C
   - Mana A
   - Knowledge D
6. Preserve the existing overall-rank algorithm: overall rank is based on the second-highest of the five individual stat ranks, with the current multi-S extensions retained. Class rank, each stat rank, and overall rank are separate concepts. Do not fill all five stats to class rank or overall rank.
7. New Adventurers receive their selected class's five authored baseline ranks. At level-50 specialization, the new class supplies its own five individually authored baselines. Preserve any higher earned rank from the existing character (stat-wise maximum of prior earned rank and new class baseline); never lower a genuinely earned stat rank. Preserve lifetime `statInvestment`, `statProgress`, remaining SP, and all other character progression. Do not create hidden investment points or auto-invest merely to satisfy a new class baseline.
8. Do not introduce a new save version, IndexedDB schema/version change, cloud-save protocol change, migration, or destructive save rewrite. Any profile or progression additions must be optional/additive and old saves must hydrate safely.
9. Preserve the current separate S-rank government-head progression/rank-evolution boundaries and defer the future S+/SS/SSS class-rank expansion to its later pass. This task does not invent those future class tiers.

### B. Stat meanings and live combat effects

The five stats must affect gameplay according to these responsibilities:

- **Power:** physical damage output, attack speed, and cooldowns.
- **Body:** movement speed, HP, stamina, stamina recovery, and AP.
- **Magic:** magical damage and healing output; for control, buff, and debuff effects, Magic changes effect intensity/magnitude, not duration. Example: a Rend whose base effect is +30% damage becomes +60% at S-rank Magic.
- **Mana:** maximum mana, mana recovery per turn, AP, magical defence, and the duration in turns of buffs, debuffs, and control effects. Example: a spell whose base Rend duration is one turn at F-rank Mana lasts three turns at S-rank Mana.
- **Knowledge:** information/world-system reveal and information-gathering speed, as well as stealth strength and the ability to detect opposing stealth.

Implementation requirements:
1. Make damage/healing resolution use the actor's actual Magic rank and partial stat investment for magical damage/healing output.
2. Make effect application use Magic to scale the applied effect's intensity. This includes numeric status amounts, percentage modifiers, control strength, buff strength and debuff strength. Do not use Magic as a substitute for duration. Keep non-magical physical effects from receiving magical scaling unless the skill is explicitly marked magical.
3. Make applied effect duration use the actor's Mana rank and partial stat investment. At minimum, the defined endpoints must preserve the user's examples: F-rank Mana has the spell's one-turn base duration; S-rank Mana makes that same base effect last three turns. Use one shared, documented rank/investment scaling path across tactical effects so individual skills do not implement inconsistent local multipliers.
4. Apply Magic/Mana scaling at the actual tactical status-effect application pipeline, including refresh/stack logic, rather than only changing skill descriptions or the AI's estimated values. Preserve effect caps, status stacking policy, target restrictions, chance rolls, and base skill definitions unless necessary to correctly apply the stat scalars.
5. When a status effect is refreshed, count only useful newly added duration for Veterancy: for each target compute `max(0, post-application remaining duration - pre-application remaining duration)`. Sum across targets. AoE affecting five targets for three effective turns contributes fifteen effect-turns. Refreshing a three-turn root into four remaining turns contributes one, not four; applying an effect that does not increase remaining useful duration contributes zero.
6. Count effect-turns at application time using the actual effective duration delta; do not add another per-turn timer tracker or award the same effect again on every subsequent turn.
7. Update Knowledge contribution in both stealth strength and stealth detection. The concealed actor's Knowledge must strengthen its stealth, while the observer's Knowledge must improve detection. Preserve existing line-of-sight, light, awareness, stealth-source, per-turn roll and encounter rules; combine Knowledge with the current conditions instead of bypassing them.
8. Keep the existing overall-rank formula and all save hydration defaults. Ensure world battle power continues to consume individual actual stat ranks/investments without double-counting overall rank.

### C. Adventurer Veterancy progression and rewards

1. Use three interchangeable, independent contribution tracks:
   - **Kills:** the next star's requirement is 30 × the next star number (30 kills for Star 1, 60 additional kills for Star 2, 90 additional kills for Star 3, etc.).
   - **Effective healing:** use level- and rank-matched reference-attack damage. The same-level reference target takes approximately three attacks to kill, so Star 1 requires 90 reference attacks' worth of actual HP restored; later stars require 90 × the next star number. Convert actual effective HP restored into the reference-attack equivalents using the character's current level/rank-matched reference value.
   - **Buff/control/debuff effect-turns:** Star 1 requires 90 useful target-effect-turns; later stars require 90 × the next star number. Count each target separately and use the actual applied duration delta.
2. Any one category can independently satisfy the next star. Do not require partial completion across all three.
3. When any one category earns a star, reset all three per-star progress meters to zero. Do not retain partial progress in either of the other tracks and do not carry excess contribution into the next star. Career/lifetime counters (for example, total kills) remain intact and are distinct from the resettable per-star meters.
4. Retain strong-opponent kill weighting and repeated-target diminishing returns to reduce trivial farming. These affect eligible kill contribution credit, not lifetime kill history.
5. Adventurers can earn real Veterancy stars before level 50. Each star immediately grants the established five Veterancy SP and the existing autobattle power modifier. Only skill replacements are held until the level-50 specialization gate is met.
6. Preserve the existing world-autoresolve Veterancy power curve: `1 + min(1.4, log1p(stars) * 0.42)`. Preserve single-roll world autoresolves; do not simulate individual tactical turns, skills, passive triggers, buffs or healing in world battles.
7. Adventurer Veterancy SP must be automatically invested according to the current class's individually authored stat-investment priorities/weights. No broad class-category fallback. If a valid class profile is missing, retain the SP unspent and surface a detectable diagnostic rather than guessing a category allocation. Demon Lord manual investment and existing monster auto-invest behavior remain unchanged.
8. Do not add an Adventurer Veterancy personality/behavior-learning system. Adventurers must not accumulate `behaviorTotals`, `pendingBehaviorScores`, or Veterancy personality records. Preserve the existing Monster behavior-learning implementation exactly.
9. Keep career history (lifetime kills, Vassal/Demon Lord kills, battles, wins, survival, objectives), save continuity, world-battle copy/proxy synchronization, and normal character XP/level progression separate from Veterancy star meters.

### D. Class-skill replacement at Veterancy milestones

Adventurers replace skills from their original class with unused skills from their current/specialized class; do not use the Monster Veterancy skill-upgrade pool.

- **3 stars:** remove two original-class Active skills from the usable loadout and add two distinct unused current-class Active skills.
- **6 stars:** remove the remaining two original-class Active skills and add two more distinct unused current-class Active skills.
- **10 stars:** replace any remaining original-class Passives with unused current-class Passives and add one additional Ultimate from the current class's own five-Ultimate pool.
- Keep the original unlocked skill records/history for career visibility, but replaced skills are no longer usable. Never duplicate an already unlocked current-class skill.
- The level-50 specialization still grants its first new-class Active immediately. Star-based replacements are queued/recorded before level 50 but not applied until specialization; this prevents replacement from consuming Active slots before the four original class Active milestones exist.
- If Veterancy reaches 10 stars before level 100, grant the additional current-class Ultimate at level 100 alongside the normal level-100 Ultimate. If it reaches 10 stars after level 100, grant the second distinct Ultimate immediately. If normal class progression already unlocked a new-class Passive, choose another unused Passive at the Veterancy replacement milestone.
- Preserve the existing Monster skill replacement path and all of its behavior.
- Keep the current S-rank government-head replacement/evolution exception on its separately documented boundary; do not add future higher class ranks in this task.

### E. Strategic autobattle contribution estimation and Fame

World autoresolve remains one aggregate power roll per side. Extend reward attribution with deterministic aggregate estimates; do not simulate tactical action sequences.

1. Use actual party composition, class skill definitions, stat ranks/investments, rank/level and the calculated battle outcome to estimate total effective DPS output, effective healing restored, and useful buff/control/debuff effect-turns for each side.
2. For role-normalized support attribution, divide the side's calculated damage output among its DPS contributors to establish average per-DPS-member output. Use that per-member reference as the healing contribution target for each eligible healer, then cap credited healing by plausible missing allied HP and the healer's class-specific healing capacity. Example only: a party with eight equal DPS members dealing 8,000 total damage averages 1,000 damage per DPS; each of two equally capable healers may therefore receive roughly 1,000 effective healing credit, subject to available missing HP and spell capacity. This is not a fixed 25%-of-party-damage ratio.
3. Estimate support effect-turns from the actual support class's skills, useful targets, target counts, durations and battle scale. The user's illustrative 1,000 damage ≈ 10 effect-turns is not a hard-coded constant; calibrate the conversion from the actual skill/effect definitions and expected useful application opportunities. Count buffs on allies and useful controls/debuffs on enemies.
4. Avoid giving every support character the same unearned credit. Attribute the aggregate estimate among eligible class members using their own class-specific skills, stat capacity and role contribution.
5. Run the same aggregate calculation for both sides. Preserve actual kill/casualty credit and XP reward calculations.
6. Keep Fame's existing witnessed-and-reported award gate and shared party Fame/renown/raid-achievement component. Add an individualized role-normalized performance component using the same damage/healing/effect-turn contribution metrics so Healers and Supports can earn appropriate Fame without needing DPS damage totals. Do not bypass the current witnessed/reported conditions.

### F. File scope, tests, and boundaries

Inspect the latest `main` versions of `README`/project docs, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, `CLASS_SKILL_DESIGN.md`, class profile/catalogue data, engine, skill system, battle resolution, stealth and save hydration before editing gameplay code.

Expected runtime files:
- `class-skill-profiles.js` — individually author 185 stat-rank baselines and class-specific stat-investment priorities/weights.
- `skill-system.js` — expose profile fields on the built class roster; make the stat-scaled value/effect metadata available to actual combat resolution.
- `engine.js` — initialize Adventurers from class baselines, specialize with max-preservation semantics, implement Magic/Mana/Knowledge live combat scaling, contribution-track Veterancy, Adventurer skill replacement gating, aggregate world-battle support/healing contributions, and role-normalized Fame.
- Tests: extend `tests/class-skill-design.test.cjs`, `tests/named-adventurers.test.cjs`, `tests/veterancy.test.cjs`, and `tests/world-autoresolve.test.cjs`; add focused tests for effect-duration deltas, stat-scaled status intensity, stat-scaled duration, Knowledge stealth/detection, skill replacement gates and aggregate role attribution if existing files do not cover them.
- `SYSTEMS.md`, `CLASS_SKILL_DESIGN.md`, and `DESIGN_DECISIONS.md` — update only after behavior is implemented and verified.
- `IMPLEMENTATION_LOG.md` — record actual changed files, tests, CI results and commit IDs after implementation; do not preclaim success.

Acceptance criteria:
1. Exactly 185 explicit class stat profiles exist, each with all five valid stat ranks and a complete individually authored investment-priority/weight definition. No category-derived profile generation.
2. Aura Knight exactly matches the five ranks above; tests check its top-two overall rank is S and a one-S/one-A character remains overall A.
3. New Adventurers use class stat baselines. Specialization applies new-class baselines without lowering earned ranks, losing investment, progress, SP, or other progression.
4. All magical damage/healing uses Magic rank plus partial investment; buff/control/debuff intensity uses Magic; effect duration uses Mana with F = one base turn and S = three base turns.
5. Knowledge influences both stealth strength and detection while preserving existing visibility and line-of-sight conditions.
6. Each of the three Adventurer Veterancy contribution categories independently earns stars using the specified per-star thresholds and resets all three progress meters on every earned star.
7. Effect-turn awards use actual per-target duration increase at application time; no duplicate recurring tick credit.
8. Stars and SP/autobattle bonuses work before level 50; replacement skills apply only after specialization and follow the 3/6/10-star rules.
9. Adventurers do not collect Veterancy behavior/personality state; Monster Veterancy behavior/skills remain unchanged.
10. Aggregate world battles produce healer/support Veterancy and Fame credit for both sides without tactical-turn simulation. The eight-DPS/two-Healer example is role-normalized from average DPS-member output, not a fixed party-damage percentage.
11. Existing save payloads, IndexedDB version, cloud-save protocol, normal XP, battle result rolls, monster Veterancy, Demon Lord manual SP, and other out-of-scope systems remain compatible and regression-safe.
12. Targeted tests, JavaScript syntax checks, embedded page-script checks, and the configured full test/CI suite pass. Record actual outcomes only after they run.

## Current task — Remove tactical reinforcement mechanics (2026-12-28)

**Status:** Implemented and CI-verified on the feature branch; PR #47 is open and has not been merged.
**Baseline:** `main` commit `690048de6b96920cd9ebf77c5ae1d01a7996a7c6`.
**Validated source/test commit:** `b65f1ffa34b3ea150d0b4e91615ca73cedb3d061` (PR CI run #52418103779: 605 passed, 0 failed, 0 skipped).
**Branch:** `feature/remove-tactical-reinforcements-20261228`.
**Requirements source:** User approval on 2026-12-28 to remove all tactical dungeon-battle reinforcement mechanics, personality/playstyle preferences, and related references, with the explicit clarification that Vengeance strategic campaign-sustainability systems must remain.
**Implementation order:** This requirements section is recorded before gameplay-source changes.

### USER-SPECIFIED — Remove

- Remove `reinforcement_preference` from individual tactical playstyle profiles, normalization, generated class profiles, leadership profiles, and raid-party doctrine.
- Remove the General rival Demon Lord playstyle's `tactical_reinforcement` preference/action identifier.
- Remove dungeon UI event recognition/categorization for enemy reinforcement arrivals or blocked/stopped reinforcement arrivals.
- Do not implement any mechanism that adds arriving forces to an already active tactical dungeon battle. Tactical battles continue using the units already participating in that engagement; no later troop arrivals are supported.
- Remove tactical reinforcement/deferred-arrival statements from current system documentation.
- Remove or rephrase descriptive uses of “reinforcement” where they refer to a tactical buff/enhancement rather than an arriving force, without removing the underlying buff/skill effect.
- Legacy saved `reinforcement_preference` values are ignored by profile normalization; do not migrate or destructively rewrite old save data.

### USER-SPECIFIED — Explicitly preserve

- **ORDER Vengeance strategic campaign sustainability remains unchanged.** Preserve local Adventurer reserve monitoring, replacement-delay counters, local replacement thresholds, withdrawal when participating-country reserves cannot be replenished, and the associated sustainability logic.
- Preserve Vengeance scheduler distance assessment and its existing reinforcement-travel-impractical termination condition (currently the distance-based cutoff). This represents strategic travel of allied forces to a campaign front, not arrivals inside an active tactical dungeon battle.
- Preserve allied-country coalition participation, continuous strategic war deployments, war party limits, campaign casualty thresholds, and other current campaign termination/reprioritization rules.
- Preserve world battle single-roll strategic autoresolves; do not add tactical individual-skill combat or tactical reinforcements to world battles.
- Preserve ordinary march/travel duration calculations, expedition arrival and resolution, and forces assigned before an engagement begins.
- Preserve tactical healing, healing skills, shielding, buffs, support behavior, Aura Knight self-enhancements, and other non-arrival combat effects.

### Files expected

- `engine.js` — remove tactical preference fields/mapping/doctrine exposure; retain Vengeance strategic reserve/delay API and mechanics. Reword any buff log that ambiguously says a unit “reinforced” another.
- `demon-lord-simulation.js` — remove `tactical_reinforcement` from General's preferred action identifiers.
- `dev.html` — remove UI recognition of reinforcement-arrival and reinforcement-blocked events; keep unrelated event recognition.
- `skill-system.js` and `class-skill-profiles.js` — rephrase enhancement descriptions only where wording could be mistaken for troop arrivals; retain all actual skill effects.
- `SYSTEMS.md` — describe no tactical troop arrivals and remove stale deferred-arrival/preference references; do not remove the Vengeance strategic campaign mechanics from system documentation.
- `DESIGN_DECISIONS.md` — record the durable fixed tactical-roster rule and separation from strategic Vengeance replenishment.
- `IMPLEMENTATION_LOG.md` — record actual changes and validation.
- Tests: add focused regressions for normalized profiles, generated class preferences, General playstyle, and dungeon UI event mappings; retain campaign tests for Vengeance sustainability/travel thresholds.

### Acceptance criteria

1. No tactical playstyle or leadership profile contains or generates `reinforcement_preference`.
2. Profile hydration safely ignores a legacy `reinforcement_preference` value; no save-schema/version change or migration is introduced.
3. The General playstyle no longer names `tactical_reinforcement`.
4. Dungeon UI no longer classifies reinforcement arrivals or prevented arrivals as events.
5. No active tactical dungeon battle can receive new troop arrivals; do not add a new arrival mechanism.
6. Vengeance local reserve monitoring, replacement-delay counters, withdrawals, scheduler distance checks, and campaign continuity remain byte-for-byte or behaviorally unchanged and are covered by existing regressions.
7. World strategic single-roll autoresolve, march-time calculations, ordinary expedition arrivals, healing, buffs, shielding, support skills, and Aura Knight enhancements remain intact.
8. Existing saves remain loadable; no schema/version change, migration, or destructive rewrite.
9. Targeted tests, JavaScript syntax checks, embedded `index.html` / `dev.html` syntax checks, and the configured full CI suite pass.

### Scope clarification

The word “reinforcement” can describe unrelated mechanics. Only tactical arrival of additional troops and AI preferences for such arrivals are removed. Strategic Vengeance campaign replenishment/travel and individual defensive/skill enhancements are expressly retained.

---

## Current task — Complete autonomous rival diplomacy and rival-vs-rival warfare (2026-12-28)

**Status:** Approved for implementation in the current conversation; implementation in progress.
**Baseline:** `main` commit `aa1aad84759a27e70169e3e55498162d891414e5`.
**Branch:** `feature/autonomous-rival-diplomacy-warfare-20261228`.
**Requirements source:** The user's explicit approval: “Approved. Implement the complete proposed diplomacy and autonomous warfare/conquest change set.”
**Implementation order:** This specification update is the first change on the task branch and precedes gameplay source edits.

### Scope A — Complete autonomous rival diplomacy

Extend the existing rival Demon Lord diplomacy action builder and executor so rivals can autonomously use the already-supported player diplomacy actions, in addition to the existing intelligence market and intelligence agreements:

- Send resource aid (`send_resource`) when the rival can afford it and the country/leader relationship, need and playstyle justify it.
- Establish an embassy (`establish_embassy`) where the current embassy rules permit it and the rival can afford the gold and AP cost.
- Propose the existing political-only `trade_agreement`, `open_borders`, `cultural_exchange`, `mutual_assistance`, and `protection_pact` treaties.
- Offer political vassalage (`offer_vassalage`) only where the current eligibility, faction, subject and acceptance rules make it meaningful.
- Respond to incoming supported proposals (`respond_proposal`) and terminate an actor-owned active treaty (`revoke_treaty`) when a deterministic strategic rule supports doing so.
- Keep the existing intelligence buy/sell, Intelligence Sharing and Intelligence Supplier behavior intact.

The diplomacy action builder must use actual local neighbor contacts, the rival's own actor identity, its own Trust/Bond/Fear relationship to each leader, its own traits/playstyle/goals, current proposal/treaty state, and resource/AP affordability. Apply actor-aware duplicate/pending checks and per-country cooldowns so a rival does not repeatedly spend AP on rejected or unchanged offers. Bilateral political agreements are actor-scoped, allowing separate rival Lords to maintain distinct diplomatic relationships with the same country. Intelligence Sharing and Intelligence Supplier remain globally unique per country in the canonical shared market, preserving their existing single-contract behavior across all Lords. The rival action executor must call the existing canonical diplomacy pipeline rather than directly mutating parallel or private treaty copies.

### Scope B — Complete autonomous rival-vs-rival warfare and conquest lifecycle

- Keep decision-makers limited to the rival IDs whose cohort is due for simulation, but construct eligible Demon Lord war targets from the full world rival registry, not only that due cohort. A living off-cohort rival can therefore be selected and targeted.
- Exclude self, eliminated/dead, surrendered/vassalized/inactive, landless, already-at-war, and otherwise protected targets. Keep the existing level-10 declaration requirement, seeded chance/rolls, divine-war cooldown, turn grace, 90-turn campaign duration, 10-party deployment cap, AP rules, and no-outside-attack protection.
- Connect the already-declared `opportunistic_expansion` and `war_opportunity_analysis` Intel Broker preferences to actual seeded deterministic war-opportunity selection. Weight candidates by existing leadership/playstyle traits and strategic factors available in world state (relative military strength, holdings/target value, proximity, and actor-specific relationship/fear where available). Do not invent a new action in the AP action loop or consume AP for a no-op; expansion/opportunity evaluation belongs in the world war scheduler.
- Ensure an actual rival-vs-rival campaign can progress through declaration, dispatch on both sides, operation/battle resolution, core capture or direct Lord kill, the existing rival absorb/divide settlement, troop and territory-group updates, and canonical persistence/reload. Reuse the existing settlement and territory-group implementation; do not replace its inheritance or wipe rules.
- Preserve the distinct existing outcomes: capturing one core while the opposing Lord remains alive deletes the units on that captured tile; losing all cores eliminates the Lord and wipes remaining forces; direct Lord kill before all cores are lost is the only route that may allow eligible surviving units to be inherited. Keep the current absorb/divide choice logic and AP recomputation behavior.

### Actor ownership and side-effect safety

- All rival-created proposals, treaties, history, relationship changes, fear changes, cooldowns and revocations must be scoped to the acting rival ID.
- Rival diplomacy must not change the player's relationships, fear, aid inventory, embassy state or treaty ownership by accident.
- Treaty duplicate checks and revocation candidates must respect `actorId` / legacy `fromCountryId` ownership. Another rival or the player must never be blocked from making its own bilateral agreement solely because a different actor has one.
- Where the existing world model represents a country-level property globally (for example, foreign-adventurer permission, embassy presence or political vassal status), preserve the existing player-facing semantics and use the current canonical world context; do not create a conflicting private per-Lord copy.
- Open Borders must use the acting Demon Lord's actual home country, not the player's home country, when establishing reciprocal country relations.
- Mutual Assistance and Protection Pact remain political records only. Do not implement military dispatch, auto-war entry, or battle obligations as treaty side effects.
- Keep canonical shared diplomacy storage and actor-scoped treaty/proposal processing. Do not duplicate shared contracts into rival save records.

### Tests and acceptance criteria

Add focused regressions for:
1. Autonomous resource aid and embassy actions use the rival's wallet/AP and affect the rival's relationship/fear records, never the player's.
2. Autonomous offers cover each supported non-intelligence political treaty and apply the existing proposal acceptance/duplicate rules.
3. Rival proposal acceptance/rejection and actor-owned treaty revocation work; another actor's pending/active contract is not responded to, blocked, or terminated.
4. Open Borders relationships are created between the acting rival's home country and the destination country.
5. Cross-cohort rival targeting: a due actor can declare on a living eligible off-cohort rival; an off-cohort rival does not declare merely because it was selected as a target.
6. Ineligible, protected, landless, surrendered, vassalized or already-at-war targets are excluded; seeded opportunity scoring is stable.
7. Rival-vs-rival integration exercises the campaign/battle/settlement pipeline and verifies territory ownership, captured-tile troop wipe versus direct-kill inheritance, absorb/divide and territory groups, plus persistence/reload and next-cycle behavior.
8. Existing player diplomacy, intelligence trade/agreements, human-country Divine War, surrender behavior, AP/cooldown rules, and save hydration remain regression-safe.

### Files expected

- `engine.js` — actor-safe existing diplomacy helpers; non-intelligence rival diplomacy candidate construction and execution.
- `world-raid-scheduler.js` — cross-cohort target eligibility and deterministic strategic war-opportunity selection.
- `rival-runner.js` — merge actor-owned diplomacy, aid, named-country political state, and ORDER-country relationship/permission deltas back into the canonical world after each rival simulation.
- `index.html` — include canonical ORDER-country records in the bounded rival context and apply the corresponding deltas to the correct world registry.
- `tests/rival-diplomacy-ai.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/war-campaign-integration.test.cjs`, and/or `tests/strategic-lifecycle-integration.test.cjs` — focused and end-to-end regressions.
- `SYSTEMS.md` — describe completed autonomous political diplomacy and rival-vs-rival war lifecycle.
- `IMPLEMENTATION_LOG.md` — record actual changed files, test/CI results and commit identifiers after validation.
- `DESIGN_DECISIONS.md` only if implementation confirms a new lasting design rule.

### Explicit boundaries

- No UI redesign or additional Diplomacy screen tabs; this is autonomous simulation behavior.
- No treaty-based troop deployment or combat obligation.
- No personal-training, skill/passive, or unrelated strategic-action work.
- The separate three-day occupation of an undefended empty human tile remains out of scope in this task because the existing specification does not define the qualifying-army threshold. Do not invent that eligibility rule here.
- No database/schema version bump, migration, save-format rewrite, cloud-save protocol change, or destructive save mutation. Use additive optional fields only where unavoidable and retain old-save defaults.
- Preserve the current world conquest, territory-group, surrender and unit-inheritance settlement rules unless a newly added regression proves a specific integration defect.

## Current task — Intelligence-limited Diplomacy Known Parties roster (2026-12-28)

**Status:** Merged into `main` through PR #44 as commit `52a6720aaa9b213e82c3c7d80b9c18398c654a59`. Feature-branch CI run #52404391539 and post-merge `main` CI run #52404525408 each passed all 591 tests (0 failures). GitHub Pages build and deployment run #52404523769 succeeded.  
**Baseline:** Latest `main` at `a7a5b2cd281e70817f4546a3824fe09bfbc57f71`.  
**Implementation branch:** `feature/diplomacy-party-roster-vlad`.  
**Requirements source:** The user's explicit approval in the current conversation (“yes proceed with the repair”) of the described Known Parties roster repair and Vlad regression test.

### Confirmed problem

- `diplomacy-ui.js` currently renders every party dossier fact as a generic row using `label(f.key)`; this exposes technical keys such as `member_story-vlad-soara_identity` and does not render a member roster.
- `getContext()` already preserves the player's party dossiers and fact records in `knownParties`.
- `engine.js`'s `debugRevealAllWorldIntel()` builds the complete party dossier from the actual persistent party membership. Member facts use ID-scoped keys formed as `member_<adventurer-id>_<field>`; each record can contain identity, race, level, overall rank, class, class rank, stats, equipment, status, and morality. The party dossier also includes identity, country ID, size, and leader name/leader facts.
- Ordinary field reports can instead contain a `party_members` summary fact at the appropriate intelligence depth. The display must support that existing report shape as well as the ID-scoped full-intel shape.
- The Adventurer Registry in `dev.html` uses a party heading, leader identification, member portrait placeholders/slots, member names, class rank, level, and class. It does not currently use generated portrait images.

### Approved behavior

1. Replace raw party-fact rows in Diplomacy → Known Parties with a registry-style party card.
2. Show the party name as the heading; show party size and country only when those values are present in the player's dossier. Resolve a stored `party_country` ID to a country name only through a country identity dossier already held by the player. Never print an unresolved country ID.
3. Render actual member names with a portrait placeholder/slot, class, class rank, and level when those values are present in the party dossier. Mark the party leader clearly when the leader can be identified from dossier facts.
4. Parse the ID-scoped `member_<id>_<field>` fact keys by grouping fields under their member ID internally; never expose the member IDs, dossier keys, or technical field codes in visible text or markup.
5. Also parse the existing `party_members` semicolon-delimited summary format so normal party intelligence reports can render the roster when that fact is available. Prefer richer ID-scoped entries when present and avoid duplicate members.
6. Strictly respect intelligence: roster members, names, country, party size, class/rank/level, and leader designation must come only from facts in the player's dossier or a country identity dossier already held by the player. Do not look up the party's live registry record to fill missing intel.
7. Preserve dossier confidence/intelligence-level metadata and existing empty-state messaging when no party identity dossier exists.

### Vlad regression test

Add a focused integration test covering the actual chain:
- Initialize a new Adventurer world using the existing Russian-origin test countries.
- Confirm Vlad Soara exists once in the real persistent Adventurer registry and is a member of his assigned persistent party.
- Run `GameEngine.debugRevealAllWorldIntel()`, the same engine action used by the development “Reveal All World Intel” control.
- Confirm the resulting party dossier contains Vlad's member-scoped identity/class/class-rank/level facts.
- Render Diplomacy's real Known Parties tab from the resulting player state and verify Vlad appears with his expected class/rank/level and appropriate leader status.
- Verify internal member IDs, raw dossier keys, and technical fact labels are not visible in the rendered output.
- Diagnose spawn/party membership separately from dossier generation and display; do not change Vlad's spawning or country-generation rules in this task.

### Scope and non-goals

- Update `diplomacy-ui.js` to build roster entries from dossier facts.
- Update `diplomacy.css` only for the member-grid / portrait-placeholder styling needed to match the Adventurer Registry presentation.
- Add `tests/diplomacy-party-roster.test.cjs` and include it in `.github/workflows/tactical-skill-ai.yml`.
- Update `IMPLEMENTATION_SPEC.md` before source changes and `IMPLEMENTATION_LOG.md` after implementation and verification.
- No changes to Vlad spawning, party assignment, country-origin/reserve rules, save formats, cloud saves, IndexedDB, or intelligence-generation rules.
- No new save fields or migration.

### Acceptance criteria

- Known Parties no longer displays raw dossier keys or generic technical fact rows.
- Each party card shows its name, dossier-confirmed size/country metadata, and a member roster composed only of dossier-confirmed information.
- A known leader is clearly identified, without inferring leader status from live registry data.
- Both full-intel ID-scoped member facts and ordinary `party_members` summary facts are supported.
- Vlad survives spawn → persistent party membership → Give All Intel → dossier → Diplomacy display, with his name, Swordsman class, class rank E, and level 1 shown.
- The roster test proves whether Vlad's absence, if observed, is at spawn, party membership, intelligence generation, or rendering.
- No save-format or cloud-save changes occur; the new test and configured suite pass.

---

## Current task — Cumulative stat investment and Vlad Soara story character (2026-12-28)

**Status:** Merged into `main`; post-merge GitHub Actions verified 589/589 tests passing (run #52397860475).  
**Merged commit:** `042847abc54a54f432321df2494d7659492fba20`.  
**Implementation branch:** `feature/vlad-soara-main-latest`, based on `main` at `6a2e03b361acfb21023633050727458d4db1bd13`.  
**PR:** [#43 — Implement cumulative stat investment and full Vlad Soara progression](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/43).  
**Requirements source:** Explicit user approval in the current conversation: “yes begin implementation everything looks good”.

### Confirmed requirements

1. **Lifetime stat investment is cumulative for all character stat systems.**
   - `statInvestment[stat]` is the lifetime total of every SP ever invested in that stat. It never decreases or resets when the stat advances a rank and remains uncapped after S.
   - `statProgress[stat]` is separate: it tracks only progress toward the next natural rank threshold. On natural rank-up, subtract the threshold and carry any excess progress forward. At S, progress remains zero while later points continue to increase lifetime investment.
   - With current ordinary costs F→E 1, E→D 2, D→C 5, C→B 10, B→A 50, A→S 100, cumulative thresholds from zero are E 1, D 3, C 8, B 18, A 68, and S 168. A-rank with 99 lifetime points must remain 99; reaching S does not erase the 168 points invested to reach it.
   - Both ordinary/human character investment and the separate player Demon Lord investment system follow these semantics. No investment ceiling at S; spending after S is valid and contributes through the existing per-point stat-power scaling. A rank advancement remains more powerful than an ordinary extra point; do not change the existing stat multiplier formula unless tests prove it is incompatible.
   - World autoresolve reads lifetime investment once; it must not add lifetime investment and rank-progress together as duplicate investment.
   - Free/class-granted rank increases do not erase prior lifetime investment or partial natural rank progress.
2. **Vlad Soara is one guaranteed unique named story Adventurer per new game.**
   - Fixed ID/key and name: Vlad Soara; male; Human; exactly one instance per game.
   - The world must contain at least one country whose origin is exactly `Russian`. When world country origins are generated and none is Russian, assign Russian origin deterministically to one country before its name/settlement naming is finalized. Do not replace an existing Russian country or create multiple mandatory Vlad instances.
   - During named-Adventurer world initialization, choose exactly one Russian-origin country at random and create Vlad there. The registry stores a stable story-character pointer/marker to make repeated initialization, load, worker synchronization, and re-entry idempotent.
   - Vlad begins as an E-rank Swordsman class at character level 1. Existing ordinary field-Adventurer base stat ranks remain unchanged (F at creation); class rank and stat rank are separate.
   - Vlad must be placed in a valid persistent party. Prefer a same-country party with a free slot. If none exists, materialize a normal country reserve companion and create a legal 2-member party, adjusting active/reserve counts without inventing or deleting population. Do not create a one-member party.
3. **Vlad-only progression exception.**
   - At character level 50, force specialization from Swordsman directly to S-rank Aura Knight. This named-story exception is allowed to bypass the generic maximum-three-class-rank specialization rule. All ordinary characters keep the existing random/eligible specialization behavior.
   - Promotion preserves Vlad's earned Power/Body ranks, lifetime investments, and partial rank progress; it does not apply Aura Knight's generic S-rank Physical Fighter stat floors. Mana is raised to A at promotion if it is below A, without fabricating lifetime SP investment or resetting investment history.
   - From levels 51–100 while he is Aura Knight, Vlad receives 3 SP per level (the normal 1 plus a named-character-only 2-SP bonus). This provides 150 SP after specialization: 100 completes Mana A→S, then the remaining 50 follows the Power/Body 10-point blocks. Mana must reach S at level 84, with no dependency on Veterancy or event rewards. The continuous test records that his starting lvl50 Power/Body lifetime-investment split may be uneven, and verifies exactly +30 Power and +20 Body after Mana reaches S.
   - Before Aura Knight, allocate Vlad's automatic SP to Power first; Body catches up. Power may never be more than one stat rank ahead of Body.
   - After Aura Knight specialization, prioritize Mana until it reaches S. After Mana is S, allocate exactly 10 SP to Power, then 10 SP to Body, then repeat Power/Body in 10-point blocks indefinitely. Maintain this cycle across combat and world-battle copies.
   - Vlad receives the ordinary 1 SP per level before specialization and 3 SP per level after specialization. The additional 2 SP per level is exclusive to Vlad and must not affect other characters. Future event rewards and the human Veterancy rule (5 SP per star, up to 50) remain separate additional sources.
4. **Persistence / old development saves.**
   - The user confirms no real game has begun and the project is still in development; old development saves need not be preserved or have lost lifetime investment reconstructed. Implement the new cumulative semantics as the forward-going baseline.
   - Persist the new character marker and 10/10 rotation state in the current JSON state. No IndexedDB schema bump or cloud protocol change is required. Do not add an unrelated save-format/version migration.

### Verified implementation observations

- `engine.js` currently sets `statInvestment` equal to partial `statProgress` and resets it at each rank-up, and separately blocks Demon Lord and human investment at S. `combatStatPoints` and world-stat power already read `statInvestment`, while combat stat scaling uses the existing `1 + points × 0.003` contribution.
- `levelUpCharacter` awards 1 SP per level to ordinary characters. Vlad's story exception awards 3 total SP per level after his Swordsman-to-Aura Knight specialization, and auto-invests the full award before advancing class milestones.
- `skill-system.js` performs generic specialization at level 50 and enforces a one-to-three-class-rank advancement. S-rank Physical Fighter specialization currently raises Body/Power to S and other stats to A; Vlad must bypass those floors only.
- `index.html` assigns country origins from the eight origin pools; Russian is an existing supported origin, but generated worlds do not currently guarantee one.
- `dev.html` disables Demon Lord stat investment at S and shows the current investment count against the rank cost; this display must distinguish lifetime total from current-rank progress and allow investment beyond S.
- Named Adventurers are stored under `world.order.namedAdventurers`; persistent parties contain 2–20 members; the existing country reserve pool can be materialized into an active character without changing total population.

### Implementation and verification record

- Runtime implementation and continuous level 1–100 simulation were merged into `main` through [PR #43](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/43); merge commit `042847abc54a54f432321df2494d7659492fba20`.
- PR verification: [Actions run #52397358533](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52397358533), 589/589 passed.
- Post-merge verification on `main`: [Actions run #52397860475](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52397860475), **589 tests passed, 0 failed, 0 skipped**. Both project JavaScript syntax checks and both main-page/dungeon inline-script syntax checks passed.
- The new continuous test uses the shipped class catalogue and runs the same persistent Vlad from level 1 to 100, checking the level-10 passive, level-50 Aura Knight specialization/retention, level-83 Mana A progress 99, level-84 Mana S, exact 10/10 Power/Body block totals, every Swordsman/Aura Knight active/passive milestone and Aura Knight ultimate, and save/load.
- No runtime or test changes followed the verified head used by run #52397358533; the current implementation log/spec updates record the final result.

### Expected implementation scope

- `engine.js`: global lifetime investment and rank-progress accounting; Demon Lord equivalent; no S-rank investment cap; Vlad spawn, party placement/population accounting, custom stat allocation, and progression metadata copied through combat/world battle.
- `skill-system.js`: guarded Vlad-only level-50 Aura Knight specialization exception; preserve generic specialization behavior for everyone else.
- `index.html`: ensure the generated world contains at least one Russian-origin country without disturbing an existing Russian country.
- `dev.html`: correct lifetime/progress display and allow Demon Lord investment after S.
- `tests/cumulative-stat-investment.test.cjs` and `tests/story-character-vlad-soara.test.cjs` (or equivalent focused suites); `.github/workflows/tactical-skill-ai.yml` includes them.
- `SYSTEMS.md`: document cumulative stat investment and Vlad's guaranteed story-character progression.
- `DESIGN_DECISIONS.md`: correct the existing world-power rule which currently describes statInvestment/statProgress as mirrored values.
- `IMPLEMENTATION_LOG.md`: updated after the continuous simulation and final 589-test CI result.

### Acceptance criteria

- Natural stat rank-ups never lower lifetime investment; partial progress is carried correctly across multiple thresholds.
- Cumulative totals remain correct through S, and all additional SP at S may be invested and affects combat/world-stat calculation through existing scaling.
- Player Demon Lord and ordinary human-character stat interfaces report lifetime points separately from current-rank progress and do not disable post-S investment.
- Vlad exists exactly once, is male, belongs to exactly one Russian-origin country, starts E-rank Swordsman, and is placed in a valid party without population-accounting errors.
- Repeated initialization and serialization/load do not duplicate Vlad.
- At level 50 Vlad becomes Aura Knight deterministically, preserving his actual stat ranks and investment; ordinary character specialization remains unchanged.
- Vlad's automatic investment follows Power/Body catch-up before specialization, Mana-to-S after specialization, then exact 10-Power/10-Body blocks; the cycle survives combat/world battles. His named-only 3-SP/level post-specialization exception is verified; all other characters retain ordinary SP growth.
- Focused tests and the existing configured test suite pass; `engine.js`, `skill-system.js`, both inline HTML scripts pass syntax validation; CI is green.
- No IndexedDB schema or cloud-save protocol change.



---

## Current task — Country-origin names for rival Demon Lords (2026-12-28)

**Status:** Complete.
**User approval:** Approved in the current chat on 2026-12-28.
**Verified baseline:** `main` at `22f58b23ddd7c6baf8724be16e7e4ea7afe8078a`.
**Implemented and tested source head:** `c6261c8f9d90b497852cf3b6a6d11335d732ab56`.
**GitHub Actions:** [Run #52395999731](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52395999731) — **580 passed, 0 failed, 0 skipped**; main-page and dungeon UI syntax checks passed.
**Requirements source:** The user's explicit request and approval in the current chat.

### Confirmed requirements

- Rival Demon Lords must use personal names from the origin-specific name pool belonging to the country that contains the territory where each Lord is initially generated.
- The selected given name must be appropriate for that Lord's Male or Female gender.
- The current territory-derived placeholder name (for example, a `FR-xxxxx` territory label) must no longer be used as the Lord's display name.
- The existing territory-based Demon Lord record ID and world/scheduler ownership mapping are internal identifiers and must remain unchanged.

### Implemented behavior

- Assign each generated rival Demon Lord a Male or Female gender, selected deterministically from the world seed and home territory so the same world seed produces the same identity.
- Use a full personal name: a gender-appropriate given name plus a surname from the same country-origin pool. Treat dataset `b` entries as male, `g` entries as female, and `e` entries as usable for either gender. Exclude untagged entries from gender-specific pools when tagged options exist.
- Persist `gender`, `sex`, and the name's source `nameOrigin` on the existing Demon Lord record. Keep the player-selected Demon Lord name untouched.
- Assign a rival's name from its home territory's country at initial world generation; do not rename it when it later conquers territory in another country.
- Apply the change to newly generated rival Demon Lords. Do not rename records in already-generated development saves as part of this task unless separately requested.
- Keep the existing character-name loader's mixed `firstNames` and `lastNames` properties intact for all current consumers, adding gender-filtered given-name pools alongside them.
- If an initial territory cannot be mapped to a valid country origin or its gendered name pool is missing, fail generation with a descriptive error rather than silently reverting to the territory ID.

### Acceptance criteria

1. Every newly generated rival Demon Lord receives a non-empty country-origin full name and a persisted Male/Female identity.
2. The first name is drawn only from the selected gender's compatible pool for the origin of the country containing that Lord's home territory; unisex entries may appear for either gender. The surname comes from that same origin.
3. A territory in a Roman / Latin country produces a Roman / Latin personal name; equivalent checks cover the other committed origins.
4. Repeating generation with the same seed and territory produces the same name and gender; a different territory may produce a different identity.
5. The existing territory-based Lord ID, cohort assignment, race quotas, scheduler registration, database keys, player-entered name, and current name-loader consumers remain unchanged.
6. Automated tests cover the gender-specific data pools, country/territory-origin lookup, generated full names, deterministic output, and invalid/missing origin data.
7. No save schema/version migration or broad rename of already-generated development records is introduced.

### Implemented files

- `character-names.js`: expose male/female given-name pools while preserving the existing mixed pools.
- `demon-lord-simulation.js`: generate deterministic gendered full names using each home territory's country origin and store the identity on the existing rival record.
- `index.html`: pass the territory-to-country-origin map and the already-loaded character-name data into the existing rival cohort-generation call.
- `engine.js`: copy the generated rival's persisted `gender`/`sex` onto the rival simulation's player state so the identity remains consistent after the record is hydrated.
- `dev.html`, `index.html`, and `rival-worker.js`: bump the relevant character-name and Demon Lord simulation cache tokens/import URLs so updated loader/generation code is not hidden by cached scripts.
- `tests/country-naming.test.cjs`: verify loader gender pools across all eight origins, including unisex and untagged entries.
- `tests/demon-lord-simulation.test.cjs` and `tests/strategic-lifecycle-integration.test.cjs`: verify generation, origin selection, deterministic identity, missing-origin failure, approximate 50/50 gender, stable IDs/quotas, and gender propagation into rival simulation state.

Implementation is complete on `main`. The generated names/genders are stored on existing rival records and are carried into rival simulation player state. Existing development records are not bulk-renamed; newly generated records use the origin-specific identity. No save schema/version migration or other save-format change was introduced. The completed changes and verified CI result are recorded in `IMPLEMENTATION_LOG.md`.

---

## Current task — Repair Rival Demon Lord Worker job handoff and bounded context transfer (2026-12-27/28)

**Status:** Complete.  
**Implementation / tested source head:** `8abed51a2ab65edc9f965bb57e1f84cefffac697`.  
**GitHub Actions:** [Run #52224391512](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52224391512) — **557 passed, 0 failed, 0 skipped**; main-page, Worker, helper, and embedded dungeon UI JavaScript syntax checks passed.  
**Verified pre-code `main` head at investigation:** `e0631ca6910e6dc366e4ac20293886659851a681`; revalidated against later `main` revisions before this requirements update.  
**Requirements source:** Current-chat investigation and the user's explicit approval: “yes try this fix”.

### Confirmed root cause and current failure

- `buildRivalDivineWarContext()` contains no asynchronous work but is declared `async`. Its call site in `processRivalDemonLordCohorts()` does not await it, so `warContext` is a Promise.
- The Worker bridge currently posts `{...job,runtimeItems}` as one message. That job therefore contains a Promise, which is not structured-cloneable and causes a synchronous `DataCloneError`. The same message also includes the full cohort index and broad world context.
- The `postMessage` call is not protected by an immediate error handler. The current watchdog is timer-based on the main thread and cannot protect against a main-thread stall during a large synchronous clone.
- Existing progress tests do not exercise actual Worker handoff, structured cloneability, acknowledgements, or synchronous `postMessage` failures.

### Approved implementation requirements

1. Remove the Promise from the worker job: make the war-context builder synchronous, or await it before any job construction. Tests must prove the actual submitted payload contains no Promise and is structured-cloneable.
2. Build a worker-only projection of the existing cohort index. Preserve every field required by `DemonLordSimulation.processDueCohorts` and `runRivalTurns`, including legacy `cohortIds` fallback and processed-turn metadata. Do not send the unused 5,000-entry `territoryToDemonLordId` map to the Worker. Do not mutate or replace the canonical page/save index.
3. Scope transferred home-territory and world-owned war context to the current due sub-cohort plus explicitly pinned active-world Demon Lords. Preserve all active war locks, cooldowns, territory/group ownership, Vassals, armies, and HP for those participants. Preserve the complete existing shared diplomacy, country-intelligence, market, named-adventurer, and intelligence-target data needed by the runner; do not discard gameplay context merely to reduce transfer size.
4. Replace the single unbounded Worker job message with an acknowledged staged protocol:
   - Worker script readiness, then a small job header and immediate `job-received` acknowledgement.
   - Bounded runtime-item string chunks, reassembled before `items.js` is loaded so current runtime item behavior is preserved.
   - Dependency and database initialization, followed by a request for context.
   - Bounded structured context packets with sequence acknowledgements/backpressure, reassembled without changing object/array values, followed by an explicit context-complete message.
   - Start the simulation only after the full payload has been received and validated.
5. Use a shared, deterministic transfer helper for bounded string/context packet creation and worker-side context reassembly. Keep each packet bounded by a conservative item/string limit; never serialize the entire job into one JSON string as a workaround.
6. Catch synchronous transfer errors and protocol failures immediately. Invoke main-thread fallback only while the Worker has not started any cohort/Lord processing. Once processing has started, do not launch a second simulation; surface the error instead. The startup watchdog must remain active throughout handshake and context transfer and reset on successful transfer acknowledgements.
7. Expose the new transfer stages and chunk progress in the existing three-line Game Menu without adding a distracting panel to the world screen.
8. Add regressions covering Promise/structured-clone safety, worker-index projection (including omission of the territory map and legacy compatibility), recursive object/array chunking and exact reassembly, bounded runtime-string chunks, handshake/ack ordering, synchronous transfer failure/fallback, startup timeout, and the no-duplicate-after-processing rule. Retain the existing full strategic simulation and integration tests.

### Approved implementation scope

Expected files: `index.html`, `rival-worker.js`, a shared `rival-worker-transfer.js` helper, relevant Worker/menu regression tests (including a new focused transfer test if useful), and this specification. Update `IMPLEMENTATION_LOG.md` only after the implementation and verification results are known. Update `DESIGN_DECISIONS.md` only if implementation establishes a new lasting design decision.

### Save compatibility and non-changes

No save format or serialization changes, IndexedDB schema/version changes, migration, cloud-save protocol changes, persistent-store changes, cohort reassignment, turn/AP rules, AI decision rules, combat behavior, or world outcome changes. The canonical page index and the existing unified Demon Lord records remain authoritative. The Worker receives a temporary, minimal projection only.

### Acceptance criteria

- The live page never sends a Promise or the full cohort territory lookup map through the Worker bridge.
- Every Worker message is bounded and acknowledged; the Worker does not begin simulation before runtime items, dependencies, database, and all required context are ready.
- A transfer/clone/handshake failure before cohort processing triggers one main-thread fallback; no failure after cohort processing starts can launch a duplicate cycle.
- The assembled Worker context exactly preserves its submitted values, including nested objects and arrays, and active pinned participants retain their war/territory state.
- New focused tests and the complete existing Node test suite pass; both main-page and Worker JavaScript syntax checks pass; GitHub Actions is green.
- No save format, IndexedDB schema/version, migration, or cloud-save change is made.

---


### Implementation completion and verification

- Converted `buildRivalDivineWarContext()` to a synchronous builder and removed the uncloneable Promise from the Worker job.
- The Worker now receives a minimal projected cohort index and scoped due/pinned participant context. The saved page index and unified Demon Lord records remain canonical.
- Added a staged, acknowledged handoff for the small job header, runtime item chunks, and structured context packets. The Worker does not start until dependencies, IndexedDB, and the complete context are ready.
- Added immediate transfer error handling, a 30-second startup watchdog, exactly-once page fallback before the first cohort event, and no duplicate fallback after processing begins.
- Added Game Menu progress for runtime-item and context chunk transfer.
- Added three regression suites: `tests/rival-worker-transfer.test.cjs`, `tests/rival-worker-bridge.test.cjs`, and `tests/rival-worker-runtime.test.cjs`.
- Final CI completed successfully at the source/test head above: **557/557 tests passed**. Both JavaScript syntax checks passed.
- No save format, IndexedDB schema/version, migration, cloud-save, turn, AP, AI decision, combat, or world outcome changes were made.
- Browser gameplay execution was not available during this verification; the new-game startup path still requires confirmation in the live game.


## Current task — Complete class-by-class skill identity and balance redesign (2026-12-27)

**Status:** Gameplay implementation committed to `main`; verified by GitHub Actions run #1838 (`4bb3edc9a4c8723acfc57d67c889cff05d5fde8b`) with **566 passed, 0 failed, 0 skipped**. Implementation and regression work is complete. The remaining boundary is live-game numerical play-balance tuning across the full creature/weapon matchup space; automated CI does not claim that manual playtest is complete.  
**Verified pre-code `main` head:** `a1ab2cd3787c03330da64ab3b2309659a9b1abc3`.  
**Requirements source:** Current user instructions in this conversation, including the user's corrections to the initial proposal.

### Confirmed design requirements

1. Audit and redesign the skills for all **185 current classes**, not only Aura Knight.
2. Every individual class receives exactly **10 unique active skills, 10 unique passive skills, and 5 unique ultimate skills** authored specifically for that class. Skills may share general engine mechanisms where appropriate, but their class-facing identity, purpose, names, descriptions, and effects must reflect that individual class rather than a broad category template.
3. Keep the existing resource model. Do not invent class-specific resource types, class resource pools, or a separate class resource economy. Existing resources are HP, stamina, mana, and BP. Each skill independently declares its actual HP, stamina, and mana costs and may spend any one or combination of HP/stamina/mana. BP remains the combat action budget and is paid under the existing rules. Resource choice follows the skill's fiction and intended action, not a class-wide rule.
4. Skill selection must match each class's playstyle and prohibited action families. A Mage's kit is magical and must not contain physical weapon-damage or healing skills merely because they fit a broad Mage category. An Aura Knight is primarily a physical longsword combatant, with at most one or two self-buff skills; its active kit must include Aura Blade projections, mana-aura body/speed reinforcement, and sword reinforcement techniques. Aura Knight should use a deliberate mix of stamina and mana costs, including skills that can spend both. Do not give Aura Knight generic healing/support actions. Other class examples must be audited to the same standard: distinguish weapon families, magical disciplines, defensive roles, utility and support identities instead of treating a whole broad category as interchangeable.
5. Each class has its own pool of five class-specific ultimates. At character level 100, roll one ultimate from the current class's own five-skill pool. Do not assign a one-off generated ultimate to every individual character.
6. Ultimates must be mechanically exceptional and class-defining, not ordinary skills with only a larger multiplier. Each class must have a distinctive ultimate mechanic/system appropriate to its identity. For Aura Knight, the five-ultimate pool includes the two discussed personal-World concepts (a passion-driven flaming-storm World and a revenge World with a guaranteed one-target killing strike) plus three additional Aura Knight Worlds. Aura Knights roll one of these five; individual characters do not generate a unique World.
7. HP is an allowed skill cast-cost resource. For HP-cost skills, define exact eligibility, cost timing, affordability, interruption and death behavior. Unless an individual skill is explicitly authored as a lethal sacrifice, paying its HP cost must leave the caster at at least 1 HP. HP, stamina and mana affordability must be validated together before committing any costs or applying effects, so a failed cast cannot partially spend resources. Selection/scoring and actual execution must use the same cost contract.
8. Balance all skill damage, healing, shielding, statuses, control, costs, range, duration, targeting, and ultimate effects against the **current implemented game data and combat formulas**, not arbitrary isolated numbers. Explicitly use the creature-balance implementation and its source data as the calibration baseline:
   - canonical Human base HP 45 and humanoid base damage 1; Demon Lord/race-profile base HP 100 and base damage 5;
   - each creature's actual individual HP, size, natural damage, rank/stat-rank profile, resistances/defences, and stack count/output;
   - existing Power and Magic scaling and applicable Knowledge/Mana duration scaling;
   - current weapon and staff catalogue ratings and formulas (weapon rating / 100 is flat damage; staff multiplier = 1 + effective staff rating / 10000);
   - existing armour, physical/magical resistance, hit, formation, BP, stamina, and mana rules.
   Do not restore class/role base-damage overrides or add an unexplained damage multiplier. Audit representative ranks, sizes, weapon types, stat ranks, and target HP pools.
9. Preserve current class roster, rank, weapon preferences, specialization rules, character progression milestones, and BP as the combat action budget. Current active/passive progression unlocks remain unchanged, including active at class level 1 and first passive at class level 10; S-rank milestones and level-100 ultimate timing remain unchanged.
10. Preserve existing character/save compatibility. Retain stable skill IDs and map old category-generated IDs to the new class-specific definitions wherever possible; old unlocked skills must not disappear or become unusable. Reconcile already-saved full skill definitions (including the Aura Knight starting skill) safely with their current catalogue definition without deleting unrelated player data. No save-format version change, database schema/version bump, migration, or destructive save conversion.
11. Class-specific active/passive/ultimate pools must be available consistently to player Demon Lord skill selection, human Adventurers, Vassals/creature skill execution where applicable, tactical AI, and all current catalogue consumers. Invalid class/pool references must fail visibly or use an explicit compatibility fallback, never silently grant another class's abilities.

### Required audit and implementation sequence

- Inspect the complete live 185-class catalogue and its names/roles/ranks; do not use archived/pre-intel files as the implementation baseline.
- Inspect the current `skill-system.js` generator and every execution/selection path in `engine.js`, along with the current creature catalogue, race-creature catalogue, items/weapons, stat scaling, HP calibration, resistances, and class loadout metadata.
- Produce an explicit per-class design inventory before implementation: each class's intended combat identity, prohibited/off-theme action families, signature active/passive themes, resource expectations, and five ultimate concepts/mechanics.
- Implement authored definitions using current class IDs and stable skill IDs. Keep catalogue construction deterministic and validate exactly 10 active + 10 passives + 5 ultimates for every class.
- Make resource spending honour independently declared HP, stamina and mana costs, including mixed-cost skills, in player, Adventurer, ally/Vassal, and enemy execution/selection. Keep BP spending under existing rules. Affordability scoring and actual execution must share one cost evaluator/commit contract.
- Add only the minimum general effect-resolution primitives needed for unique class mechanics. Domain/World and guaranteed-execution effects must explicitly define duration, area/target scope, hit/defense interaction, boss/elite immunity or resistance policy, interruption/removal, stacking, and persistence through the combat instance. No vague bypass of the shared combat pipeline. The guaranteed revenge kill is an explicit user-requested ultimate concept, so its rule must be implemented as a deterministic ultimate effect with clearly bounded target scope and explicit boss/elite policy, rather than as an ordinary damage multiplier.
- Add catalogue completeness, theme/resource validity, tactical execution, ultimate mechanics, balance calibration, progression, old-save compatibility, and AI-use regressions. Include focused tests in CI.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `DESIGN_DECISIONS.md`, and then `IMPLEMENTATION_LOG.md` with actual implemented behavior and real verification results. Record lasting confirmed rules in `DESIGN_DECISIONS.md`; do not record assumptions as decisions.

### Approved implementation scope

Expected core files: `skill-system.js`; a new checked-in class-skill profile data file if that is safer and more maintainable than expanding the compressed class metadata; `engine.js` for shared resource/effect execution; relevant player/Adventurer skill UI or selection code only if required; creature/item/class source files only where calibration or data integration demonstrates a real need; relevant catalogue/progression/execution tests; `.github/workflows/tactical-skill-ai.yml`; `SYSTEMS.md`; `IMPLEMENTATION_SPEC.md`; `DESIGN_DECISIONS.md`; `IMPLEMENTATION_LOG.md`.

### Save, scope, and implementation safeguards

- Preserve existing saves and all previously unlocked skills; do not change save serialization/version, IndexedDB schema/version, cloud-save protocol, or introduce a migration.
- Do not alter class ranks, weapon preference ordering, specialization eligibility, progression milestone levels, or BP action-budget rules.
- Do not introduce class-specific resources or category-wide healing/physical actions where those violate a class's defined identity.
- Do not start gameplay/source-code edits until the full live catalogue, balancing sources and skill execution paths have been audited against this requirements section.
- Before implementation, preserve this requirements-first record in a dedicated documentation commit. Then implement and test against the then-current `main`; record actual file/commit/test/CI results in the implementation log only after verification.

### Acceptance criteria

- All 185 current classes have exactly 10 class-specific active skills, 10 class-specific passives, and five class-specific ultimates.
- Active skill and passive identities are unique to the class; no generic category templates are silently substituted.
- Each class's kit obeys its playstyle and explicitly prohibited actions; mixed resource costs are correctly represented, with HP permitted.
- Every level-100 ultimate is rolled only from that class's five-ultimate pool.
- Aura Knight has a predominantly physical longsword kit, at most two self-buff actives, Aura Blade projections, body/speed reinforcement and aura-reinforced cutting techniques; its stamina/mana mix is implemented. Its five unique Worlds include the two discussed concepts and three additional class-specific concepts.
- Tactical AI evaluates each skill against its actual target/situation and pays exactly the declared resources without partial deduction or AI/execution cost mismatch.
- Skill power is calibrated against actual creature HP/size/natural-damage/stat-rank/stack data and real item/stat formulas.
- Existing class progression and previously unlocked skills work after catalogue replacement; legacy saves load without data loss.
- Focused regression tests and configured CI pass, with no save/database migration.

---

## Current task — Fix cohort-scoped Rival Demon Lord startup and scheduler workload (2026-12-28)

**Status:** Complete and verified on `main`.  
**Verified `main` baseline:** `4d8e41e5ed16fd902d98ef7ef744fc1706011d27`.  
**Final verified `main` head:** `73bd1412601cd43f2b59ab4e0a7796706c164caf`.  
**Source baseline blobs:** `index.html` `a5a82287f9ad7ae8bdea420bec917ff7d2d49336`; `world-raid-scheduler.js` `0d22e0c0268474de381328693654b9679548f606`; `rival-worker.js` `2f88c90ad62f16263adc8138632ef746d3c24c79`; `rival-runner.js` `bbb876df0fd6475a4d978a59eb32f16d11c03ec8`; `demon-lord-simulation.js` `01d94e8aa6c9bb313c2dde73ce9772236b7c5d09`.  
**User-approved objective:** Fix the new-world stall after all 4,999 rival records are generated/stored. Keep saving and turn advancement locked until required initial processing genuinely completes. The user clarified that the scheduler should schedule the due cohort—not all 4,999 Lords and their party/army payloads—and that cohorts must be subdivided into smaller processing batches.

### Confirmed diagnosis

The current new-world path completes record generation and the IndexedDB write, then sets the menu to “Starting strategic simulation”. Before invoking `processRivalDemonLordCohorts()`, it synchronously maps all 4,999 generated records through `buildRivalDemonLordWorldRaidActor()` and registers the complete array through `registerWorldRivalDemonLordActors()`. That path repeatedly searches the growing `scheduler.rivalDemonLords` array for an existing ID, while `registerRivalDemonLord()` performs another linear search. This blocks the main thread before the Worker is created and before any Worker lifecycle or cohort progress can be delivered.

The daily `ensureWorldRivalDemonLordActors()` path also reconstructs every missing ID from the full cohort index, so removing only the new-game registration loop would leave another all-4,999 hydration path. The strategic `processDueCohorts()` already selects one scheduled sub-cohort and processes it in batches of 50; the world-raid layer currently iterates every actor present in its rival array and must be constrained to the same due sub-cohort for new decisions.

The previously fixed Worker lifecycle callback wiring is correct on this baseline. Do not reintroduce or describe it as still broken.

### Required scheduling and batching behavior

1. The nine-way schedule remains authoritative: derive the one due sub-cohort on each global turn using `DemonLordSimulation.getScheduledCohortForTurn(globalTurn)`. Do not run new strategic or ordinary rival raid decisions for the other eight sub-cohorts on that turn.
2. Never bulk-build/register all 4,999 world-raid actor payloads during new-game initialization. Let strategic processing register processed records through its existing `onBatchSaved` callback, in batches of 50.
3. The daily world-raid preparation path may hydrate only the due sub-cohort plus Lords pinned by live world activity: active rival expeditions, unresolved rival raid/battle operations, active divine-war participants, and pending conquest decisions. Load and register these records in batches of at most 50, yielding to the browser between batches.
4. Pass the due sub-cohort IDs into `WorldRaidScheduler.processDay()`. Restrict ordinary rival raid dispatch decisions and new rival divine-war declarations to those IDs. Continue processing arrivals, auto-battles, already-active wars, existing operations, and settlement for their pinned participants even when they belong to another sub-cohort.
5. Keep the resident scheduler actor set bounded to the due sub-cohort plus pinned participants. Before evicting an off-cohort actor, persist its world-owned state to that Lord's existing unified IndexedDB record (territory ownership/groups, Vassals/army stacks, HP, raid/war party-slot assignments, next world-raid decision day, active expedition/location metadata, and other mutable scheduler-owned fields). Rehydrate from that canonical record when the cohort becomes due again. Never silently discard off-cohort conquest, war, roster, or expedition state.
6. Replace repeated linear ID searches during batched actor registration with a single ID map/bulk-upsert per batch. Registration remains idempotent and preserves scheduler-owned values where the incoming actor does not authoritatively replace them.
7. Report startup phases before/while they run: actor-cache preparation, context preparation (intelligence, diplomacy, war), Worker creation/readiness, dependency readiness, IndexedDB readiness, sub-cohort loading, batch loading/persistence, and individual-Lord processing. Yield between expensive synchronous context-building stages so the Game Menu can paint the new stage.
8. Add a bounded Worker startup watchdog. It may fall back only before the first sub-cohort/batch processing lifecycle event; it must not interrupt an active Lord cycle, duplicate processing, unlock saving, or advance the world.
9. Preserve the existing save/turn gates. Failures must leave the world visibly failed/paused, not mark work complete.

### Approved source/test change set

- `index.html`: remove the 4,999-record synchronous startup registration; add due-subcohort/pinned-ID selection, 50-record actor loading, yielding, bounded active actor retention, safe persistence before eviction, staged context-preparation status, Worker startup watchdog, and due cohort IDs passed to the world scheduler. Continue registering each processed 50-record batch through the existing callback.
- `world-raid-scheduler.js`: add efficient bulk actor upsert; accept the current due rival ID list in `processDay()`; restrict ordinary rival raid decisions and new divine-war declarations to that list while leaving existing-operation and active-war settlement logic intact.
- `rival-runner.js`: include cohort metadata in world actor projections where needed and ensure canonical record/world actor merging retains the world-owned data required for later cohort reload.
- `rival-worker.js`: retain lifecycle reporting and make startup failure/timeout behavior deterministic; do not change strategic simulation logic.
- Tests: extend `tests/rival-simulation-menu-progress.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `tests/strategic-lifecycle-integration.test.cjs` (or add focused equivalents) to prove:
  - a 4,999-record world does not bulk-register 4,999 actors before the Worker/first cohort starts;
  - only the scheduled sub-cohort is selected for new strategic/ordinary raid decisions;
  - cohort actor hydration and registration occur in batches of at most 50 with yields/progress;
  - active-war/expedition/pending-battle participants remain available off-cohort;
  - off-cohort world-owned changes survive actor eviction and rehydration;
  - duplicate registration remains idempotent;
  - a never-ready Worker is bounded by the startup watchdog, while active cohort execution is never timed out;
  - save/turn locks remain in place until actual completion.
- `.github/workflows/tactical-skill-ai.yml`: ensure the focused tests run in CI.
- `IMPLEMENTATION_LOG.md`: update only after implementation and verification, with actual changed files, commits, complete test totals, and CI results.
- `DESIGN_DECISIONS.md`: do not modify; this is an implementation/performance rule for the existing cohort model, not a new game-design decision.

### Save compatibility and explicit non-goals

- No save-format version change, top-level save layout change, IndexedDB schema/version bump, database migration, or cloud-save protocol change.
- Any additional world-raid runtime metadata must remain optional fields inside existing rival records and default safely when absent; old saves must continue to load and rehydrate.
- Existing cohort assignments, global-turn order, AP budgets, AI action selection, party caps, war caps, battle resolution, conquest rules, XP/veterancy, and outcomes must remain unchanged.
- No record may be skipped, processed twice, or have world-owned state lost because of cohort eviction.

### Implementation and final verification

**Implemented on main:** Commits from `5f00b4bfd03dabcddce64148df7e2297b0b89a41` through final head `73bd1412601cd43f2b59ab4e0a7796706c164caf`.

- New-world initialization no longer builds and registers every rival actor before invoking the first strategic cohort.
- Daily and initial actor residency is limited to the due nine-way sub-cohort plus the pinned active-world participants. Cohort actor hydration and registration use batches of at most 50 with browser yields.
- The world raid scheduler uses bulk ID-map upserts and gates new ordinary rival raid decisions and new rival divine-war declarations on the due cohort IDs. Existing active wars, operations, battles, expeditions, and pending conquest decisions continue to use their pinned participants.
- Off-cohort actor state is persisted into the existing unified Demon Lord record before that actor is removed. Actors are removed incrementally after each saved 50-record batch, then rehydrated when due. Rehydration preserves current world tile, territory/group layout, Vassals, army stacks, HP, cooldown, expedition and raid/war party assignments, and declaration metadata.
- A bounded 30-second Worker startup watchdog falls back to main-thread simulation only before the first cohort-processing event. It does not time out an active Lord cycle.
- The Game Menu reports actor-cache preparation, cache persistence/loading, context preparation, Worker startup, batch loading elapsed time, and stale/no-progress warnings.
- No save format/version, IndexedDB schema/version (remains v1), cloud-save protocol, migration, strategic AI action chooser, AP budget, cohort allocation, battle resolution, conquest rules, XP/veterancy or outcome rules changed.

**Final CI:** GitHub Actions workflow run [#1771](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52218297731), head `73bd1412601cd43f2b59ab4e0a7796706c164caf`: **542 tests passed, 0 failed, 0 skipped**. Main-page JavaScript syntax and embedded dungeon UI syntax checks passed.

### Acceptance criteria

- A new 4,999-Lord game reaches Worker startup and the first A1 batch without an all-4,999 actor-registration pass.
- Only one due sub-cohort (about 555–556 Lords) is eligible for new cohort/ordinary raid decisions on a turn, with DB reads and actor registration chunked into groups of at most 50.
- Loaded scheduler actor payloads are bounded to the due sub-cohort plus explicit active-world pins; other Lords remain in the unified record database and cohort index.
- Existing wars, active expeditions, battle resolution, and pending conquest decisions continue to find their off-cohort participants.
- Off-cohort state survives eviction and subsequent rehydration.
- The menu identifies the actual preparation/worker/cohort/batch stage. A Worker startup stall cannot leave the promise pending forever.
- Full configured CI passes, including syntax checks and integration tests.
- Manual save, autosave, and world-turn gating semantics remain unchanged; saving/advancement stays blocked while cohort processing is incomplete.

---

## Resolved follow-up — Worker lifecycle callback wiring (2026-12-27)

**Status:** Fixed and verified on main. The page calls `runRivalTurnsInBackground(job, onProgress, runOnPage, showLifecycle)`; Worker lifecycle messages reach the menu. The earlier missing-fourth-argument defect is historical and is not present in the current baseline.

- Fix commit: `a1d0562719a4d85c0686f01b8214f9f2589ce1e7`.
- Regression commit: `e56d729a1919169a08292b79073e4890c96ed462`.
- GitHub Actions run #1751 passed 533 tests, 0 failed, 0 skipped.
- Do not treat this resolved wiring defect as the cause of the current report; the current investigation identified the pre-Worker all-record actor registration loop and the daily all-ID hydration path described above.

---

## Current task — Diagnose stalled Rival Demon Lord startup with lifecycle and per-Lord progress (2026-12-27)

**Status:** Complete. Implementation and regression coverage are committed; final CI is green.  
**Verified `main` baseline:** `9175d0f4158eb04f171d2f3264bde41bda1d6045`. The current files were re-fetched from `main`, including `index.html`, `rival-worker.js`, `rival-runner.js`, `demon-lord-simulation.js`, the existing menu progress test, and configured CI workflow.  
**User-observed issue:** After all 4,999 rival records were generated and stored, the menu remained at “Starting strategic simulation” for several minutes. This generation counter is not proof that the strategic pass has started or completed.

### Confirmed requirements from this chat

1. Make the hidden lifecycle stages observable in the existing three-line Game Menu: worker launch, script/catalogue initialization, IndexedDB open, simulation start, sub-cohort/batch loading, and per-Lord processing.
2. Report sub-cohort start with a visible initial `0 / total` count before loading its first batch.
3. Report each Lord as it starts and finishes, counting records consistently with the existing batch progress (including records skipped because they are already complete/dead/absorbed).
4. While one Lord is being processed, display its identifier/position, elapsed processing time, and time since the last activity report. Show a stale/no-recent-update warning after a reasonable interval (30 seconds); this is diagnostic only and must not terminate, skip, restart, or unlock anything.
5. Keep the current worker-first execution and page fallback. Both paths must report equivalent lifecycle and per-Lord events.
6. Preserve all simulation scheduling, AI choices, action limits, game outcomes, persistence ordering, save format, IndexedDB schema/version, and save/turn gating. Do not refresh or reset the user's unsaved world.

### Approved change set

- `index.html`: receive lifecycle and detailed progress events; render startup/loading/batch/Lord states in the existing Game Menu; show elapsed time and a stale-activity warning; provide the same statuses for the page fallback. Do not add a persistent panel to the World/Dungeon screens.
- `rival-worker.js`: send explicit messages after job receipt, dependencies/catalogues are ready, IndexedDB is open, and immediately before strategic processing. Forward sub-cohort/batch/per-Lord activity events.
- `rival-runner.js`: bridge lifecycle callbacks into the shared simulation strategy so worker and page execution use the same events.
- `demon-lord-simulation.js`: emit sub-cohort and batch start events, per-record start/completion events, and low-frequency heartbeats during lengthy individual Lord cycles. Callbacks are observational only and must not influence strategic behavior.
- `tests/rival-simulation-menu-progress.test.cjs` and `tests/demon-lord-simulation.test.cjs` (or focused equivalent tests): cover event order, the initial zero-count event, per-record progress, long-Lord heartbeat, and unchanged menu/save/turn gating.
- `.github/workflows/tactical-skill-ai.yml`: keep/add the focused test files in configured CI.
- `IMPLEMENTATION_LOG.md`: record actual files, commits, test totals, and workflow results after verification.
- `DESIGN_DECISIONS.md`: no change; these are diagnostic UI/progress additions, not a new gameplay rule.

### Acceptance criteria

- The Game Menu distinguishes worker creation, dependency loading, database readiness, simulation start, and active strategic processing.
- Before the first database batch is loaded, the player sees the current turn/sub-cohort and `0 / total`.
- The UI advances per Lord rather than waiting for five Lords, and shows current Lord plus elapsed/last-activity time while one is running.
- A lack of a progress event for 30 seconds is labelled as no recent activity, without changing simulation execution or save/turn locks.
- The page fallback exposes equivalent simulation lifecycle and Lord progress.
- Tests verify lifecycle event forwarding, progress ordering/counts, heartbeat forwarding, and unchanged gameplay/save behavior.
- No gameplay decisions, scheduling, persistence semantics, save serialization, IndexedDB schema/version, migrations, or save/turn gating changes.

### Save compatibility and risk controls

No save-format change, IndexedDB version/schema change, migration, local/cloud save behavior change, or persistent simulation-state field is planned. The new Lord identifiers and timing values are transient progress events/UI state only. The diagnostic stale warning never stops simulation or enables saving/passing turns.

### Implementation and verification

- **Requirements-first spec commit:** `222b7b482e80d2660f024f3386169af63219a0bf`.
- **Implementation commits:** `7ac30e08b50f9b218568507008f9463a7509780b`, `e2af471319ea70c5b361a226eccac271e5bb6b90`, `46a09fcf71f6b548e62f3fdfa36d36639800fce2`, `50a315fe3cd7937908f6c1a55b3ea551b81153b4`, `d0dde8140de86b4873d710fd1900c8eb5a798594`, `c622da648ceac89f012ee30d25fc8764677d4322`, `963ef9b00e241cd971a44debe91c2cd94bc63349`, `673e550ed06ba62ebbf35f6698660e98006b3910`, `d7c7d9d150ab3bfef9546c6ad7a6001f862fdc14`, `37f5e3f38b6c9cbfe88c8f4cbf0092b677845698`, `2238e987a1d74e85ab1206027eb0cde7de85f3dc`, `f1ef332d6878c61d36aaaeb09a3d2db510bd9968`, `d9a50f593443276989f1362adff02ff95774d6a1`, and `92d355aeec1bac38f0bf332fece56b4e96cf7da2).
- **Final verified code head:** `92d355aeec1bac38f0bf332fece56b4e96cf7da2`.
- **GitHub Actions run #1746** (run ID `52213771898`): **532 tests passed, 0 failed, 0 skipped**. The JavaScript syntax check (including inline `index.html` script) and embedded `dev.html` dungeon UI syntax check both passed.
- The first validation run exposed a menu-stage assertion mismatch and a Worker/module cache-version mismatch. Both were corrected; the final run above passed.
- **Save compatibility:** unchanged. No save serialization, database schema/version, migration, local/cloud storage, or save/turn gating changes. New progress/timing data is transient only.

---

## Current task — Show Rival Demon Lord simulation progress in the three-line Game Menu (2026-12-27)

**Status:** Complete. The menu-only progress panel, focused regression test, CI integration, and documentation are committed. GitHub Actions run #1729 (`52209866521`) passed **527/527 tests**, with both JavaScript and embedded dungeon UI syntax checks passing.

**Verified repository baseline:** `main` commit `56a4ea77629c5013cc7a58f96f1721f6eb544b5f`. Relevant current files inspected: `index.html`, `dev.html`, `demon-lord-simulation.js`, `rival-runner.js`, `rival-worker.js`, `README.txt`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and the existing implementation records. The main-page header containing `#topStatus` is hidden while in-game; the existing three-line navigation button opens the `#menu` screen.

### Confirmed requirements from this chat

1. Display the Rival Demon Lord simulation readout inside the existing Game Menu opened by the three-line (hamburger) button.
2. Do not add a persistent progress display to the World Map / normal game screen. The progress readout must not distract from gameplay.
3. Clearly distinguish **Demon Lord generation/storage progress** (up to 4,999 / 4,999) from the **strategic simulation pass** (the current scheduled sub-cohort and its own processed / total count). Completing generation must never be labelled as completing the strategic simulation.
4. Show the current simulation turn, sub-cohort (for example A1), and that sub-cohort's processed / total count; show a clear starting, running, completed, idle, or failed state as applicable.
5. Keep the displayed values current while the menu is open, and show the most recent state immediately when the player opens the menu during or after processing.
6. Preserve the existing save format, IndexedDB schema/version, simulation work, and save/turn gating. No save migration or gameplay-balance changes.

### Repository-verified behavior relevant to this task

- `initializeRivalDemonLordCohorts()` generates and persists the 4,999 rival records, reporting generation progress separately.
- `processRivalDemonLordCohorts()` subsequently runs the scheduled strategic pass. Its worker reports per-sub-cohort progress through `runRivalTurnsInBackground()`; the progress includes global turn, sub-cohort ID, processed count, and total count.
- The current progress callback writes only to `#topStatus`. CSS hides the main header during in-game navigation, so the readout is not visible while playing.
- The existing three-line button opens the `#menu` screen, which currently contains the save, return-to-game, and main-menu controls.
- Saving and ending the turn are intentionally gated while rival simulation is active or has failed; those conditions are not changed by this task.

### Planned change set

- `index.html`: add a compact Rival Demon Lord status panel to the existing `#menu` screen; keep it out of the World and Dungeon screens. Track the current generation/simulation progress in runtime UI state, update the panel from generation and worker progress callbacks, and refresh it when the menu opens. Retain clear phase labels and handle completion/failure/idle states without changing the existing simulation lock.
- `tests/rival-simulation-menu-progress.test.cjs` (or an equivalent focused test in the existing suite): verify that the panel lives inside the Game Menu, that the World screen receives no new permanent progress panel, and that generation and strategic simulation are exposed as distinct phases with turn/sub-cohort/count information.
- `.github/workflows/tactical-skill-ai.yml`: include the focused regression test in the configured CI test command.
- `IMPLEMENTATION_LOG.md`: record actual implementation, test results, and commit after verification.
- `DESIGN_DECISIONS.md`: no change planned; this is a UI presentation correction, not a new durable gameplay rule.

### Verification and completion record

- Implementation commits: `11d2c40b44a91a3266e356850754f81aa28d6eae`, `1e55c5a18b021fd08c0bc96004147da228606a4e`, `f4c9a8c49481cc25f307a412dfc78e649a9f65a4`, and `596785623ade42b85c20589df4f28dba8eda7e5b`.
- GitHub Actions run #1729, ID `52209866521`: **527 passed, 0 failed, 0 skipped**. JavaScript syntax and embedded dungeon UI syntax checks passed.
- No save-format, IndexedDB schema/version, migration, rival scheduling, or gameplay-balance changes.

### Acceptance criteria

- Opening the three-line Game Menu during rival simulation displays the current phase and progress.
- The strategic simulation readout distinguishes the current sub-cohort pass from the 4,999-record generation stage.
- Progress continues to refresh while the menu remains open and is up to date when the menu is opened after processing has begun.
- No persistent simulation progress is added to the World Map / normal gameplay screen.
- No save serialization, save format, IndexedDB schema/version, simulation scheduling, AI decisions, or turn/save gating behavior changes.
- Focused tests and configured CI/syntax checks pass; actual results and final commit are recorded.

---

## Current task — Login-free cross-device single-player cloud saves (2026-12-27)

**Status:** Approved by the user. The cloud-save source, SQL migration, UI integration, tests, and documentation are implemented. GitHub Actions run #52196782437 passed **521/521 tests**, with both JavaScript syntax checks passing. Supabase project activation remains pending.  
**Verified repository baseline:** `main` commit `c1c9b9b6e94855a513a8ec9a54d360da350a0425` (latest commit checked for this task). The root `README.md` does not exist; the project uses `README.txt`.  
**Inspected current files:** `README.txt`, `index.html`, `engine.js`, `save-chunks.js`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and `DESIGN_DECISIONS.md`.  
**Source baselines:** `index.html` blob `7d972b70e5760718a4ab71bfc5eab78863e7f135`; `engine.js` blob `4af38c2613f9f860068ab8d91b652a07bbad4078`; `save-chunks.js` blob `e9a5216b509580dd24c4877af0686f065772a3be`.

### Repository-verified existing behavior

- The game currently has **no network calls** in its deterministic engine.
- The save adapter in `index.html` uses IndexedDB database `three-factions-saves`, version 1, object store `saveRecords`. It imports legacy `localStorage` save slots into IndexedDB and retains `localStorage` as a browser-local fallback.
- The current UI has three manual save slots and three rolling autosave slots. Autosaves are produced every seven global turns.
- A save is not a single self-contained record. `save-chunks.js` stores named-Adventurer profile groups as separate content-hashed records and records the references on the save. Rival Demon Lord cohort records are separately stored under keys scoped by the save's Demon Lord database ID. The snapshot's `dungeonState`, `world`, Adventurer chunks, and all corresponding Demon Lord records must travel together.
- `engine.js` owns the canonical `save()` / `load()` serialization and hydration path. Keep that format and its existing migration/hydration logic intact.

### Confirmed requirements from this chat

1. There is one player and one shared single-player world/save. Do not build multiplayer, shared profiles, invitations, or per-player accounts.
2. There must be **no login screen, username, password, email, or recurring authentication step**. Every device opening the deployed game connects to the same cloud save automatically.
3. The cloud copy is the cross-device source of truth. The browser's existing IndexedDB remains a local backup/offline cache.
4. Load the cloud snapshot automatically when the game is opened/continued and a cloud save exists. A first-time device with no cloud cache must be able to retrieve and resume the same world.
5. Manual saves and the existing autosave cadence synchronize to the shared cloud save. Failed/offline cloud writes remain locally saved and are retried when connectivity returns.
6. Include the entire saved world: main save payload, every Adventurer profile chunk referenced by it, and every rival Demon Lord cohort record referenced by its saved cohort database ID. Do not upload only the top-level save pointer.
7. Protect against stale-device overwrites. Cloud writes must use a monotonically increasing revision / compare-and-swap check. A device with an out-of-date revision must not silently replace a newer cloud snapshot. When a true conflict occurs, show a clear reload-cloud / explicitly-overwrite choice rather than silently discarding either version.
8. Retain a small rolling set of previous cloud snapshots for recovery. Keep local browser backups as well.
9. No current saves need to be migrated; the user confirmed there are no existing saves to preserve. Nevertheless, do not introduce an unnecessary game save-format change, IndexedDB version bump, or destructive migration.
10. The user accepts the free Supabase database allowance as sufficient for this single-player save at this stage.

### Important no-login access trade-off

Without any user login, device pairing, passkey, or secret supplied separately on each device, the game cannot prove which human is connecting. The approved simple model is one anonymous shared save endpoint with narrowly scoped policies for the single global save. Anyone who obtains the public game URL and inspects its client configuration could potentially read or overwrite that same save. This is an explicit single-player convenience trade-off, not private/authenticated storage. Do not claim that a public anonymous endpoint is private or protected from other visitors.

### Approved implementation change set — implemented

1. **New `supabase/migrations/...` SQL migration**
   - Create a single shared-save head/metadata record, snapshot records, and per-snapshot payload-record storage.
   - Provide a transactional compare-and-swap publish function that advances the current revision only when the caller's expected revision matches.
   - Retain the latest three completed snapshots and clean up older snapshot rows after the new snapshot becomes current.
   - Enable narrowly scoped anonymous policies only for the single shared-save tables/functions. No Supabase Auth users or per-player rows.
   - Do not store the game's static assets in Supabase.

2. **New `cloud-save.js` and `cloud-save-config.example.js`**
   - Implement the browser cloud adapter using the Supabase project's public URL and publishable/anon key (no service-role key in the browser).
   - Package a consistent cloud snapshot from the existing IndexedDB records: the main save, all referenced Adventurer chunks, and all Demon Lord cohort records under the snapshot's saved database ID.
   - Upload dependent records under a new snapshot ID first, then atomically publish the new head revision. Restore every record to IndexedDB before handing the save to the existing `loadSaveData` path.
   - Track the last-known cloud revision locally. Reject stale writes; never silently last-write-wins over a newer device revision.
   - Queue failed/offline saves locally, retry on reconnect/startup, and surface conflicts without automatically destroying either copy.
   - Keep the client configuration limited to the public Supabase URL and anon/publishable key. Do not add any service-role or server secret to front-end files.

3. **`index.html` integration**
   - Load the cloud adapter and configuration.
   - Automatically discover/download the current global cloud save when opening/continuing the game.
   - Synchronize manual saves and the existing seven-turn autosaves to the global cloud snapshot, while preserving the existing local slots/autosaves as recovery copies.
   - Show a small cloud status (connected/syncing/offline/conflict) and actionable conflict handling; do not add a login screen.
   - Keep new-game flow available when no cloud save exists. Do not silently overwrite an existing cloud world when starting a new game; require an explicit replace confirmation.
   - Do not change world simulation, combat, AI, save serialization format, or the existing save database version.

4. **Tests and documentation**
   - Add focused `tests/cloud-save.test.cjs` coverage for complete snapshot packaging, linked Adventurer/cohort records, round-trip restoration, revision compare-and-swap, stale-writer rejection, retries, and snapshot retention.
   - Add integration coverage proving a save created on one simulated device can be hydrated on another, including the full Demon Lord cohort database and Adventurer chunks.
   - Update `SYSTEMS.md`, `README.txt`, `IMPLEMENTATION_LOG.md`, this specification, and `DESIGN_DECISIONS.md` as appropriate after verification. Record the public no-login access trade-off explicitly.
   - Run focused tests, the full configured CI workflow, JavaScript syntax checks, and embedded dungeon-page syntax checks; report actual results.

### Acceptance criteria

- Two different browsers/devices opening the same deployed game load the same single-player world without any login step.
- Saving or autosaving from either device publishes all world, dungeon, Adventurer, and rival Demon Lord data to the shared cloud snapshot.
- A second device can restore and continue that exact snapshot using the unchanged game hydration path.
- Offline saves remain available locally and are retried when online; a stale device cannot silently overwrite a newer cloud revision.
- Recovery snapshots and local backups remain available.
- The feature adds no multiplayer/account system, no game save-format migration, and no IndexedDB version change.
- Tests verify the complete record graph, cross-device hydration, revision safety, and failure handling.

**External setup dependency:** Supabase project provisioning cannot be performed through the repository connection. After the code/migration are prepared, the user must create the Supabase project (or provide an existing project), run the included SQL migration, and supply its project URL plus public anon/publishable key so the static game can connect. The anon key is intended for browser use and must be constrained by the migration's policies; a service-role key must never be supplied.

---

## Completed task — Rival Demon Lord territory-group decision-making and delegated command (2026-12-27 to 2026-12-28)

**Status:** Complete. Gameplay implementation, save-bridge integration, regression coverage, project documentation, and final CI verification are committed on `main`.  
**Starting code baseline:** `57d57ae6b6a073268c947f5220b5df7b02fcf5b5`.  
**Final verified code head:** `61bf091cac98110e3c832b428bc38e16c13dbf04`.  
**Final GitHub Actions run:** #1715, run ID `52197610274`, **524 tests passed, 0 failed, 0 skipped**. Both JavaScript syntax checks, including the embedded dungeon UI script syntax check, passed. The matching GitHub Pages deployment run #2784 (`52197608875`) succeeded.  
**Save compatibility:** No IndexedDB version/schema migration, database-version bump, destructive migration, or breaking save-format change.

### Implemented behavior

- Rival direct hostile-Demon-Lord kills now evaluate whether to divide conquered holdings rather than automatically splitting whenever a valid Vassal exists. The decision weighs surviving inherited troop value, conquered territory value, overseer suitability, the victor's existing personality/leadership traits, and the marginal AP opportunity cost of adding another group. Division is generally favored when valuable survivors can be kept, but absorption remains possible when the strategic value does not justify the AP reduction.
- A divided group receives a distinct available Vassal overseer while the main group remains staffed. A Vassal cannot oversee multiple satellite groups. Surviving enemy Vassal characters are transferred into the victor's Vassal roster; ordinary troop stacks are transferred into its army roster. The defeated Lord's leader is not inherited.
- Each group retains a separate per-territory dungeon layout. Captured dungeon-site layouts become the starting layouts for a divided group and are routed back to the associated territory site. Group defenders use only the assigned group's troops and overseer; legacy actors without group metadata retain their previous whole-roster defense behavior.
- Each overseer autonomously organizes only troops assigned to its group and manages dungeon layout only for territories in that group. The delegated command pass uses the overseer's personality/playstyle, with a deterministic fallback for Vassal records that lack a playstyle profile. Group command plans cannot reach across group ownership boundaries.
- Overseers receive **no separate AP**. They do not increase, regenerate, or independently spend AP. AP-costing dungeon-management actions use the same shared AP budget as the parent Demon Lord. The existing group multiplier is unchanged: every additional separated group halves the parent's effective AP again.
- Every **30 in-game days**, the rival AI reevaluates each staffed satellite group using the group's military/dungeon value, overseer suitability, personality, and AP cost. It may voluntarily consolidate a division when the delegated value no longer justifies the AP penalty.
- Voluntary consolidation moves territories into the main group and preserves/reassigns all affected troop records, Vassals, and separate dungeon layouts. Unit IDs, quantities, HP, XP, Veterancy, equipment, injuries, and positions are preserved; stale group commander metadata is cleared. This voluntary operation is distinct from the existing seven-day forced collapse for an unstaffed group, whose established troop-loss behavior remains unchanged.
- World-owned territory groups, Vassals, troop stacks, dungeon layouts, and Demon Lord HP/status are reconciled into the unified rival cohort record before the next strategic cycle. Existing simulation saves are hydrated from authoritative world state so an older simulation snapshot cannot undo a conquest or revive a changed leader.
- Player-directed pending Absorb/Keep Divided conquest choices remain unchanged. The ordinary non-war three-party expedition cap and ten-party-per-side war cap remain unchanged. White-peace scoring and the 25% urban-destruction default were not changed.

### Files changed

- Gameplay/state: `war-management.js`, `world-raid-scheduler.js`, `demon-lord-simulation.js`, `rival-runner.js`, `index.html`.
- Regression coverage: `tests/war-management.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`.
- Documentation: `SYSTEMS.md`, `DESIGN_DECISIONS.md`, this specification, and `IMPLEMENTATION_LOG.md`.

### Verified acceptance criteria

- A valid overseer is necessary but is not sufficient for an AI division.
- The immediate direct-kill decision takes surviving troops, personality, overseer suitability, territory value, and AP cost into account.
- Satellite overseers manage their own group's troop organization and dungeon layout without obtaining additional AP or touching another group's assets.
- Shared AP reflects the unchanged multiplier for all active groups; delegated actions and the parent action loop debit the same pool.
- Periodic review runs on the 30-day cadence and survives save/reload.
- Voluntary consolidation preserves troop, Vassal, and dungeon state; forced unstaffed collapse remains the separate existing rule.
- Player conquest decisions, war party caps, and legacy saves remain compatible.
- Final full CI passed: **524/524**, zero failures or skips; JavaScript and embedded dungeon UI syntax checks passed. GitHub Pages deployment succeeded.


---

## Current task — War Update: divine wars, human wars, territory groups, conquest, and population losses

**Status:** The 2026-12-27 War Update completion pass is implemented on `main`. Final code verification: GitHub Actions run #1640 succeeded with **495 tests passed, 0 failed**, plus JavaScript and embedded dungeon-page syntax checks; the latest panel eligibility-refresh change is included in the subsequent verification run. No gameplay work remains gated on the former change-set proposal.  
**Date:** 2026-12-27  
**Verified pre-code main commit:** `0f23ec06573428eb9ce21080b25d3405e6df9636`.  
**Pre-code source baselines:** `engine.js` `e8e830f823b60c7e8d5840f46d46ee71ff55d878`; `world-expeditions.js` `7c97b0ad3936e5eac5f6e775ce5142f6b60e242d`; `world-raid-scheduler.js` `d0cecf44614071f8a1601f8cdd5ac048a39064fe`; `demon-lord-simulation.js` `4fe142ba3915488e21f49d7d615109e5f2284100`; `rival-runner.js` `d65f8412f752e6e054087cf648c78f30ad2d2543`; `rival-worker.js` `139842e0a425faa16c34d4f8e8e11df4cd1956c5`; `index.html` `209c9a002374ce4dbe2994e3060e1cb66253c973`; `SYSTEMS.md` `e9678414ad9595c2a295c3ce1b0a9278dd97590d`.  
**Existing behavior verified:** ordinary Demon Lord world deployment is capped at three deployed expeditions; rival Demon Lord nominal AP is calculated from level and owned territory count; country sovereignty (`world.countries.territoryCountry`) and territory alignment (`world.owners`) are separate records; the world clock advances three turns per day; Vengeance eligibility, target-focused objectives, and persistent national war campaigns are integrated into the shared war records and scheduler.  
**Save compatibility constraint:** Do not introduce a database-version bump, destructive migration, or break existing saves. The proposed implementation needs additive optional war/territory-group fields in the existing world and Demon Lord records; older saves must hydrate with empty/default state. This additive persistence extension is part of the change set and requires approval before gameplay-code edits.


## War Update completion pass — current chat (2026-12-27)

**Repository baseline reviewed:** latest `main` commit `0f23ec06573428eb9ce21080b25d3405e6df9636`. The root `README.md` is not present on `main`; no alternate README was substituted.  \
**Baseline CI:** GitHub Actions run #1563, run ID `52088422471`, succeeded with **476 tests passed, 0 failed**, plus JavaScript and embedded dungeon-page syntax checks.  \
**Save constraint remains:** no save-format/schema-version change, IndexedDB version bump, destructive migration, or breaking change to existing saves. Existing saves hydrate with default/empty optional war state.

### Confirmed implementation already present — retain and extend

- `war-management.js` provides persisted war records, declaration/turn clocks, grace windows, protections, AP suppression, bilateral truces, war-party counting, peace-offer primitives, population casualty accounting, Order homeland defense, Demon Lord defeat/core/group helpers.
- `world-expeditions.js` tags war expeditions, enforces up to ten concurrent outgoing parties per side, and keeps the ordinary Demon Lord three-party limit for non-war expeditions.
- Player-selected expeditions can be associated with active player divine wars through `playerWarAssignmentForTile`.
- `world-raid-scheduler.js` has persistent Vengeance campaigns and human-human mobilization, while the ordinary rival raid scheduler remains separate.
- `engine.js` world-battle resolution already writes battle condition and progression back for both attacker and defender rosters and records persistent Adventurer deaths through the canonical death path. Preserve this behavior; do not add a competing copy/death implementation or double-count character casualties.
- The War Management panel, player urban-assault modal, territory-group controls, conquest/helper unit tests, and the 476-test CI baseline are already present. Do not rebuild these systems from scratch.

### Completion audit findings — gaps to close

1. **Divine-war deployment is incomplete for simulated Demon Lords.** Rival Demon Lords can autonomously declare divine wars, but their normal raid scheduler still dispatches ordinary known-target raids and does not run a dedicated war campaign that fills/rotates up to ten war-party slots against the declared opponent. The player can tag selected expeditions for a divine war, but the interface does not provide a complete war-party management/dispatch view or clear slot/return status for all player war parties.
2. **Early divine-war termination is missing.** `WarManagement.processTurn` settles divine wars at the scheduled end, but does not settle immediately when a participant is killed/eliminated earlier. This can leave protection, AP locks, or the war record active after a Lord has died.
3. **Live conquest resolution is not connected to the canonical conquest helpers.** The scheduler's war-operation outcome path mutates some rival territory/member fields directly and does not consistently invoke `resolveTerritoryCoreDestruction` / `resolveDemonLordDefeat`. The world-battle result currently supplies roster/death/progression data but does not by itself identify a resolved core/territory settlement. Player-vs-rival, rival-vs-rival, Demon Lord-vs-human, and human Vengeance outcomes therefore need a single authoritative bridge from a completed battle to the correct territorial action.
4. **The direct-kill inheritance helper has unsafe defaults.** `resolveDemonLordDefeat` can collect surviving units for inheritance when no explicit divided-territory choice is supplied. Inheritance must occur only on the approved direct Demon Lord/Vassal kill plus explicit valid divided-territory outcome. Core/all-territory elimination and absorption must destroy the defeated Lord's remaining units. Invalid divided choices must fail atomically or safely resolve as absorption without leaving orphaned units.
5. **Urban settlement AP and population effects need correction.** `resolveUrbanAssault` currently adds 100 to `baseApMax` when a Demon Lord claims a settlement, which duplicates the existing territory AP formula and is not allowed. Settlement destruction applies the supplied casualty fraction, while occupy/leave currently apply no civilian population loss. Every successful attack on a settlement must have the correct battle-driven casualty and infrastructure consequences, with no duplicate accounting for Adventurer defenders killed in the tactical battle.
6. **Human-human white peace is only partly connected.** Peace-offer/respond APIs exist, but the AI does not use the acceptance score to make/respond to offers. The 90-day balanced-loss fallback can settle white peace without an actual mutual proposal and acceptance. Negotiated white peace must go through the mutual-acceptance path and apply concessions exactly once.
7. **Opportunistic war against a neighbor weakened by another war is unreachable.** The declaration pass excludes every country already participating in a human-human war before it evaluates the `targetAlreadyBusy` condition. This prevents the approved opportunistic target rule from ever firing for a busy neighbor.
8. **Vengeance and human-war campaign outcomes need full-campaign verification.** Party roster persistence already exists in the engine; the completion pass must verify it end-to-end while integrating real battle deaths, aggregate civilian casualties, territory/core outcomes, reinforcement/coalition behavior, greater-threat withdrawal, and exactly-once campaign settlement.
9. **Project documentation is stale.** The current task status still says gameplay implementation is pending, `IMPLEMENTATION_LOG.md` has no War Update implementation entry, and `SYSTEMS.md` still describes conquest/absorption as a future integration. Update all four project documents after the code and CI results are verified.

### Implemented completion-pass change set

1. **`war-management.js` — authoritative lifecycle, peace, casualty, and conquest rules**
   - Settle a divine war immediately when a Demon Lord participant is dead/eliminated; release protection/AP suppression and apply the bilateral truce only when both Demon Lords survive.
   - Make direct-kill inheritance conditional on an explicit, valid divided-territory choice. Validate level-five unlock and a stationed living Vassal before mutation; make absorb/divide operations atomic. Full core/territory elimination and absorption always wipe the defeated Lord's remaining units.
   - Keep country sovereignty separate from tile alignment and Demon Lord territory ownership. Make territory settlement idempotent and ensure absorbed IDs alone receive one-day protection.
   - Remove the extra +100 territory-claim AP award from the urban settlement helper; use the existing territory-based AP formula once.
   - Route human-human white peace through a proposal, recipient acceptance, and exactly-once concessions. Keep the minimum 90-day rule, border restoration/retention, and gold/intelligence/party-transfer offers.
   - Add/adjust helpers only where needed to make the authoritative casualty and settlement APIs safe for existing saves and legacy records.

2. **`world-raid-scheduler.js` — live war campaigns and battle-result orchestration**
   - Add a persistent war-deployment loop for rival Demon Lord divine wars. It must select legal targets within that Lord's active war, use the correct attacker/defender seat, deploy up to ten concurrent parties per side, rotate a returned party into an open slot, and stop/release deployments when the war settles. Preserve ordinary raid target knowledge and the ordinary three-party non-war limit.
   - Fix opportunistic human-war target eligibility so an uncommitted aggressor may attack a weakened neighbor already engaged elsewhere, while preventing duplicate wars with the same pair and preventing one country from attacking many neighbors simultaneously beyond the existing one-active-war rule.
   - Add AI white-peace proposal/response processing after the minimum duration, using current strategic strength, territory/capital control, casualties, personality, and urgent competing threats. Recipient acceptance must be evaluated; proposals may be rejected. Apply agreed concessions and territory settlement exactly once.
   - Connect completed war battles to the canonical core/territory settlement helpers for all actor combinations: player Demon Lord, rival Demon Lord, human Vengeance parties, and human-human parties. Resolve direct Lord kills separately from non-final core destruction and last-core/all-territory elimination. Never inherit units on a core/all-territory wipe.
   - Ensure player/rival divine-war target filtering and campaign dispatch obey grace periods, outside protection, bilateral truces, declaration cooldowns, coalition side slots, and the ten-party limit.
   - Make Vengeance termination conditions respond to actual persistent character deaths and aggregate population losses without counting the same casualty twice; preserve exactly-once refusal penalties, alliance benefits, and war settlement.

3. **`engine.js`, `world-expeditions.js`, and `index.html` — battle bridge and playable controls**
   - Preserve canonical two-sided roster persistence and use its actual attacker/defender death/progression results when updating war records.
   - Supply explicit, battle-grounded result metadata to the scheduler for territory/core settlement; do not infer direct Lord death from an unrelated defender casualty.
   - Expose clear player war-party controls/status for each active divine war, including side assignment, current slot use, party return/redeployment, and grace/protection/cooldown feedback. Reuse the existing map expedition flow where possible rather than creating a second movement engine.
   - Complete player-facing conquest settlement for direct Demon Lord kills and applicable territory choices. Show Divide only when the victor is level 5+ and a valid Vassal can supervise; otherwise offer/resolve Absorb. Persist pending choice safely across save/reload.
   - Update the War Management panel to show relevant active wars, party slots, pending human-human peace offers, negotiated outcomes, and completed settlement status. Keep diplomacy/war actions distinct from the unrelated personal relationship UI.
   - Apply battle-driven civilian casualties for settlement attacks consistently across destroy/occupy/leave outcomes. A destruction percentage may add to the casualties from the battle, but total loss must be capped by the settlement and country populations. Existing tactical Adventurer deaths remain the canonical character-death path.

4. **Regression coverage**
   - Add a multi-day rival divine-war campaign test from declaration through ten-party dispatch/slot reuse, grace/protection, battle, core/Lord outcome, early termination, cooldown/truce, persistence, and next scheduler day.
   - Add player divine-war dispatch/slot/return coverage and confirm ordinary non-war three-party deployment remains unchanged.
   - Add end-to-end conquest coverage for direct Demon Lord/Vassal kill with valid divided inheritance; invalid/missing overseer fallback; absorption; non-final core destruction; final-core/all-territory wipe; human liberation; Demon Lord-vs-human acquisition; and player/rival save hydration.
   - Add full Vengeance and human-human campaign tests covering real Adventurer roster/death persistence, population/reserve/global accounting invariants, parties refusing/volunteering/being conscripted, allied deployment, weakened-neighbor declarations, outside elimination, reprioritization, and campaign settlement.
   - Add human-human 90-day peace tests for offers, rejection, acceptance, both border outcomes, gold/intelligence/party concessions, no concession double-application, and AI greater-threat peace decisions.
   - Add urban assault tests for destroy/occupy/leave casualty accounting, Order's temporary 2× defender modifier, claimed-territory AP calculation exactly once, dungeon reset/retention, and save/reload of a pending conquest decision.
   - Run the full configured CI test command and JavaScript/embedded-page syntax checks. The existing 476 tests must remain green; report the final total and any remaining failures truthfully.

5. **Compatibility and documentation**
   - Preserve the current save format and IndexedDB version. Add only optional, default-hydrated fields where absolutely required; verify old-save load and save/reload for pending/active/settled wars.
   - Update `IMPLEMENTATION_SPEC.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, and `IMPLEMENTATION_LOG.md` to reflect verified behavior, changed files, tests, CI run, and remaining caveats. Do not claim completion of any untested path.
   - Do not broaden this pass into unrelated combat tuning, party betrayal, intelligence, prisoner, or creature-balance work.

### Acceptance criteria

- Player and rival Demon Lord divine wars both deploy actual war-tagged parties against the correct opponent, respect one grace turn, block outsiders, suppress only the declaring Lord's AP regeneration on the specified turns, enforce ten parties per side, and settle/clear protections immediately on early elimination or at turn 90.
- Ordinary raids remain limited to three Demon Lord parties. War troop capacity is per-party roster capacity as already specified and is not reinterpreted as a troop-count cap.
- Every completed conquest follows one authoritative result: a direct Lord/Vassal kill, an individual non-final core destruction, final-core/all-territory elimination, human liberation, or Demon Lord acquisition of human territory. Ownership/alignment, site registry, territory groups, units, and AP all reconcile exactly once.
- Surviving defeated-Lord units are inherited only for the approved direct-kill + explicit divided-territory choice. All other defeated-Lord units are deleted. A valid stationed Vassal oversees each resulting divided group; no orphan units/duplicate territory IDs remain.
- Successful urban attacks apply appropriate settlement/civilian casualties; saved Adventurer deaths are recorded once. Country current population, reserve population, active Adventurer records, registry-wide totals, and settlement population remain consistent and nonnegative.
- Human-human wars can be declared against hostile/unfriendly neighbors and genuinely weakened neighbors; campaigns mobilize parties/abstract manpower, resolve casualties and strategic territories, and settle only through applicable elimination, victory/defeat, or mutually accepted white peace after 90 days.
- AI white-peace offers use strategic conditions and acceptance scoring; accepting party-transfer/gold/intelligence concessions applies them once and updates country/member ownership and population accounting.
- Vengeance campaigns continue to use human military rules, not divine protections or AP locks, and end under the agreed target-elimination, loss, casualty-tolerance, reinforcement, or greater-threat conditions.
- Pending player conquest/peace decisions survive save/reload. Old saves load without migration/version changes.
- Full CI passes with zero failures and all project documents reflect the verified result.

### Confirmed requirements — USER-SPECIFIED

#### 1. War types and shared performance limit

Implement four distinct war types:
1. Demon Lord vs Demon Lord — the Evil God’s divine-war system.
2. Demon Lord vs human country — the Demon Lord invokes the Evil God’s system against a human country.
3. Human country vs Demon Lord — a human Vengeance War using ordinary human military rules, not the Evil God system.
4. Human country vs human country — ordinary political/military warfare, not the Evil God system.

Every active war has a maximum of **10 outgoing parties per side at one time**. The limit counts deployed parties/expeditions, not the number of troops or units inside each party. Each party may carry uncapped troops for that war, subject to normal individual unit/stack validity. A coalition is one war side and shares that side’s 10-party limit. A party cannot be assigned to two concurrent wars or deployed twice. Count parties while they are in transit, engaged, or deployed away from home and not yet returned. As a party returns and is released, another eligible party may deploy.

This is a **war-only** cap. Preserve the ordinary three-party Demon Lord deployment cap and ordinary non-war expedition limits. Do not globally raise the normal cap.

#### 2. Demon Lord vs Demon Lord — divine war

- Only a Demon Lord at level 10 or above may declare.
- The war lasts 90 world turns (30 days at three turns per day). Turn 1 is a grace period: neither participant can attack the other.
- During the 90-turn war, no outside party can attack either participant. This includes other Demon Lords, their raid parties, human countries, and human adventurer parties. Existing outside attacks that would violate the protection must be safely suspended, recalled, or otherwise prevented from resolving against either protected participant.
- From turns 2–90 (89 turns), the declaring Demon Lord regenerates no AP. Do not drain already-held AP. The defending Demon Lord retains normal AP regeneration.
- War parties may carry units without the ordinary Vassal-count-based expedition cap. Dungeon special attacker/invader restrictions, including the 12-invader restriction, are lifted for battles belonging to this divine war.
- Demon Lords below level 10 remain unable to leave their own territory personally. Level 10 remains the threshold for personal travel.
- At the end of turn 90, territory changes made during the war settle and become permanent. If both Lords survive, enforce a 90-turn bilateral truce. Neither can attack/raid the other during the truce. The former declarer may still raid other Demon Lords and countries.
- After the divine war ends, the declarer cannot declare another Evil-God-system war against any Demon Lord or human country for 90 turns. This declaration cooldown is separate from the bilateral truce.
- If either Lord is eliminated before the scheduled end, settle the conquest immediately; do not keep a dead Lord’s war active.

#### 3. Demon Lord vs human country — divine war

- A level-10-or-higher Demon Lord may declare divine war on a human country.
- The declaring Demon Lord alone receives 90-turn protection from outside attacks. The target human country receives no protection and remains vulnerable to other countries, Demon Lords, and adventurer parties.
- Turn 1 is a grace period between the declaring Lord and target. The declaring Lord regenerates no AP on turns 2–90.
- The war-only 10-outgoing-party limit applies to each side. Each outgoing party may carry uncapped troops; divine-war dungeon restrictions, including invader limits and Vassal-based unit caps, are lifted for the declaring Lord’s war operations.
- Human territories conquered through this divine-war system become the Demon Lord’s permanent territories when conquest settles and are established as dungeons/extensions of the Demon Lord’s territory. Use the same territory absorb/divide choice for the newly acquired land.
- There is no bilateral truce with the human target after this war. The Demon Lord may resume ordinary raids against that same country after the declaration cooldown; the 90-turn declaration cooldown still prevents another divine-war declaration.
- Two or more Demon Lords may independently declare divine war against the same human country at the same time. Each war has its own declaration, participants, clock, and conquest attribution. A human party may not be duplicated across concurrent wars.

#### 4. Human country vs Demon Lord — Vengeance War

- This is a human military campaign and does not invoke the Evil God’s system.
- It must not grant the Demon Lord divine-war immunity, stop Demon Lord AP regeneration, remove dungeon-special restrictions, or lift ordinary Vassal/army limits.
- Reuse the existing Vengeance threat, target identification, vendetta, raid objective, and event infrastructure, but build a persistent national campaign on top of it. This is not merely the existing occasional Vengeance objective.
- The host country targets all territories held by the Demon Lord and keeps sending available parties as deployment slots open. The country may have up to 10 campaign parties deployed at once.
- Friendly neighboring countries that have the appropriate relations and independently want the Demon Lord eliminated may join as allies. The host and allies form a coalition side sharing the 10-outgoing-party limit for this Vengeance War.
- Parties may refuse to participate. A party refusing a Vengeance War receives a severe infamy increase and reputation loss. Exact numeric magnitudes are balancing values to be tuned in tests, not invented as new hard-coded values in this specification.
- End the campaign when any applicable condition occurs:
  A. The Demon Lord is killed or all of the Demon Lord’s territories are eliminated.
  B. The coalition has destroyed enough Demon Lord territory while suffering such heavy losses that continuing is unjustifiable.
  C. The host country’s deployed war forces are personally wiped out.
  D. Host-country casualties exceed its national tolerance; the host withdraws, with the agreed allied-country benefit/boost applied.
  E. Losses and reinforcement travel delays make continued operations impractical.
  F. A more important threat forces reprioritization: another Demon Lord becomes a greater danger, a major atrocity or equivalent threat occurs elsewhere, another country declares war, or another pressing national emergency requires forces to be recalled.
- A larger threat can cause strategic withdrawal even when the Vengeance campaign is not a military defeat.

#### 5. Human country vs human country

- Countries may declare ordinary war because of hostile relations, opportunistic expansion against a weak neighbor, or a neighbor weakened by another war. This is not an Evil God system.
- Model both actual adventurer parties and abstract/imaginary armies representing each country’s population. Actual parties can volunteer, refuse and continue ordinary adventuring, or flee their country. A sufficiently disreputable/authoritarian country may forcibly conscript non-participating parties.
- The imaginary army derives manpower from population. Wealth improves equipment/supplies; intelligence improves tactics/command and strategic assessment. Infrastructure, experience, strategic terrain, and actual adventurer parties also contribute to effective strength.
- Resolve strategic engagements around important territories/features such as cities, towns, ports, castles, and capitals. Compare both sides’ imaginary strength and actual active parties at the territory. Apply casualties to real country population and actual character records, not only to ephemeral battle scores.
- Countries engaging in human-human war receive substantial infamy/negative diplomatic reputation from other countries. Parties that voluntarily join receive the corresponding participation penalty. Forcefully conscripted parties do not receive the voluntary-participant penalty.
- War outcomes include white peace after a minimum of 90 days, declarer victory, declarer defeat, or a side being eliminated by an outside party.
- White peace supports two territorial settlements: restore the original borders, or let each side retain captured territories. When offered the restore-borders option, the currently losing side strongly favors acceptance. When offered retention of captured borders, the currently winning side strongly favors acceptance. These are acceptance preferences, not forced outcomes.
- Either side may offer negotiated white peace with concessions of gold, intelligence, or transfer of specified adventurer parties. A negotiated settlement still requires mutual acceptance and the 90-day minimum, except where a side is eliminated or an outside force wipes it out.
- A currently winning country may still seek white peace when a more pressing threat, repeated Demon Lord raids, population losses, or another war makes continuing strategically unsound.
- The AI must be able to assess whether it is currently winning/losing using strategic territory control, remaining military strength, actual party strength, casualties and settlement/capital control.

#### 6. Population damage and urban assaults

- Attacks by Demon Lord armies, imaginary armies, or adventurer parties against cities/towns/settlements must cause population casualties.
- A player-directed assault on a defended city/settlement opens a 10×10 tactical grid, reusing the dungeon combat framework where possible. The player must defeat the defenders before choosing to destroy, occupy/claim, or leave the settlement/territory as allowed by the war.
- Destroying a settlement kills a calculated percentage of its population and damages/removes settlement infrastructure as appropriate. Remove those people from the owning country’s actual population accounting.
- AI/abstract battles use a strategic casualty calculation but must update the same authoritative population totals. Do not double-count adventurer casualties that are separately removed from active population.
- The percentage/casualty curve is a balance value; tests must verify accounting invariants and plausible scaling rather than enforce an unapproved fixed percentage.

#### 7. Territory sovereignty, tile alignment, and Order homeland rules

- Country sovereignty and tile alignment are distinct. A country may own a tile whose alignment is Order (white), Neutral (gray), or Demon Lord (purple).
- When a human party liberates a Demon Lord territory, the territory becomes **Neutral/gray** but is owned by the country of the party that liberated it. This remains true when that country is an Order country.
- Order/white-aligned territories cannot be expanded or created by ordinary conquest. A country may nevertheless own newly liberated neutral/gray territories.
- Humans defending from Order/white-aligned territory receive a temporary 2× defensive combat progression modifier to their stats and effective level-based combat strength. Do not permanently double saved character stats, levels, XP, or progression fields.

#### 8. Demon Lord territory conquest and consolidation

- When a Demon Lord destroys a territory core, the Demon Lord becomes the territory owner. If the original enemy Demon Lord is still alive, all units remaining on the captured territory are killed/deleted and cannot be inherited. Offer the absorb/divide territory choice for the captured land.
- A Demon Lord who loses all territories is eliminated and all of that Lord’s remaining units are wiped out. All of the Lord’s territories go to the winning Demon Lord.
- If a Demon Lord or that Lord’s Vassals destroy all of another Demon Lord’s territory cores, the Evil God deletes the defeated Lord and all their remaining units. All of the defeated Lord’s territories go to the victorious Demon Lord. This is not a route for inheriting the defeated Lord’s units.
- Preserve the original distinction for a direct Demon Lord kill before all territory cores have been destroyed: where the defeated Lord is directly killed rather than eliminated by losing every territory/core, the winner receives all territories and may use the absorb/divide decision; surviving units on retained, unabsorbed territories may be inherited, while units on absorbed territories are deleted. This is the only proposed surviving-unit inheritance route and must not override the all-territories/all-cores-eliminated wipe rule.
- **Absorb:** reset/regenerate the dungeon layout as a combined dungeon; delete all units in the territories actually absorbed; protect only those exact absorbed territory IDs for one game day; recalculate AP through the existing territory AP formula exactly once. Do not grant an extra 100 AP on top of territory-based AP.
- **Keep divided:** preserve the separate dungeon layouts and units eligible to survive under the direct-kill rule; assign the acquired territories to explicit territory groups. The number of independent split groups applies the AP penalty below.
- When an individual territory is conquered while its original Demon Lord survives, the remaining units on that territory are deleted even if the winner chooses to keep the territory divided.
- A Demon Lord cannot establish a new core/dungeon on human territory through ordinary raiding. That requires the Demon Lord’s divine war declaration. Exception: on an empty human tile with no defenders and no city/town settlement feature, a qualifying army must occupy the tile for three days and spend half the Demon Lord’s nominal total AP to claim it. The AP is charged once when occupation begins; occupation is interrupted if the army is dislodged.
- A human party destroying a non-final Demon Lord core kills all ordinary units on that territory, but the Demon Lord and Vassals there are returned to the nearest safe territory they still own. The captured tile becomes neutral/gray and is owned by the liberating party’s country.
- If humans destroy the last remaining core or kill the Demon Lord, the Demon Lord and all remaining units are deleted. All of the Demon Lord’s territories become neutral/gray and are owned by the country of the human party responsible. This rule also applies when a human party kills the Lord directly.

#### 9. Demon Lord territory groups — level 5 unlock

- A Demon Lord unlocks the ability to split owned territories into explicit groups at level 5. This applies to the player and simulated/rival Demon Lords.
- Every group must contain at least one territory and have at least one living Vassal physically stationed within that group to oversee it. A Vassal assigned to another group, travelling, dead, captured, or absent does not satisfy the supervision requirement.
- If a group has no stationed Vassal for seven consecutive game days, automatically merge that group back into the main territory group and delete all troops stationed in that group. If a supervising Vassal returns before the seven-day deadline, clear the absence timer.
- Each territory belongs to exactly one group. Moving a territory/group between groups must not duplicate territory ownership, dungeon state, units, or AP.
- Each separated group outside the main group halves the Demon Lord’s nominal AP pool. Effective AP = nominal AP × 0.5 to the power of the number of non-main groups. Thus 10 territories with 1,000 nominal AP and 3 total groups (main plus two separated groups) yield 250 effective AP. Regrouping restores the corresponding AP efficiency. Reuse the existing nominal AP formula; do not add a second territory AP award.
- The level-5 grouping right remains unlocked once reached. The main group and each separated group must stay valid after conquest, Lord death, Vassal movement, reload, and old-save hydration.

### Completion results — 2026-12-27

**Implementation status:** The completion-pass code is on `main`; the most recent baseline verification run before the final UI-only preview refresh was GitHub Actions run #1640 (run ID `52183587054`) on code head `f33616e1abcd1502832a8b7f31466acbfef548cb`: **495 tests passed, 0 failed**. Both CI syntax stages passed. Run #1641 validates the later UI preview refresh (`1130daf460913f850a26caba06988622e80b4716`); the final documentation commit will receive its own CI run.

**Implemented outcomes:**

1. Rival Demon Lords declare and deploy divine-war campaigns through dedicated, persisted ten-slot war-party assignments, independently of the ordinary three-party raid groups. Human-country participants in Demon Lord divine wars now mobilize eligible national parties as defenders using the existing voluntary participation, refusal, and forced-conscription rules. Active war rosters do not overlap.
2. Player expedition dispatch/redirection registers and removes party IDs on the corresponding war side. The expedition UI displays the correct separate ten-party war-side quota and three-party ordinary quota.
3. Divine wars settle immediately if either Demon Lord is eliminated. A bilateral truce is applied only when both Demon Lords survive.
4. Completed war battles invoke the canonical core-destruction and Demon Lord-defeat settlement helpers for the applicable attacker/defender and human/Demon Lord combinations. Country sovereignty, tile alignment, and Demon Lord ownership remain separate. Non-final human core losses kill the ordinary garrison and retreat the living Lord/Vassals; final-core, all-territory, and elimination outcomes destroy the defeated Lord's remaining forces.
5. Direct Demon Lord/Vassal kills inherit surviving garrison forces only after an explicit valid divided choice. The defeated Lord's own leader record and non-surviving forces are never inherited. The main group must remain staffed; the divided group requires a separate living available Vassal.
6. When the player is the victorious Demon Lord in a direct-kill war battle, the operation pauses in a persistent `awaiting_player_conquest_choice` state. War Management always offers Absorb and only offers Keep Divided when level five and a valid separate overseer are available. The pending decision and battle result survive a world/engine save reload; invalid overseer choices leave the decision pending without mutation.
7. Human-human wars do not auto-settle as white peace at 90 days. The AI makes and responds to scored proposals using strength, casualties, leadership preferences, territorial crisis, and third-party threats; only the recipient's acceptance settles the war and applies prevalidated concessions exactly once.
8. Opportunistic weakened-neighbor targeting is reachable without allowing an aggressor to begin duplicate or multiple concurrent wars under the existing one-active-war rule.
9. Successful urban assaults carry battle-driven garrison/civilian losses into settlement resolution for destroy, occupy, and leave. The destroy fraction applies only to the remaining settlement population; population and reserve accounting remains capped and exact. The duplicate flat +100 AP award was removed; the existing territory AP formula remains authoritative.

**Verification and persistence:**

- The new `tests/war-campaign-integration.test.cjs` covers ten-party rival deployment, human defender dispatch, direct Lord kills from both war sides, non-final core retreat, human Vengeance liberation, human-human sovereignty capture, negotiated white peace, save/reload of deployed war parties, and player direct-kill conquest choices.
- `tests/war-management.test.cjs` and `tests/world-expeditions.test.cjs` cover atomic division, absorption fallback, early termination, peace concessions, urban population/AP effects, and player expedition war-slot registration/redirection.
- `.github/workflows/tactical-skill-ai.yml` runs the new integration file and syntax-checks `war-management.js`.
- Cache-busting tokens were refreshed for the changed scheduler, engine, expedition, parent, and dungeon-page scripts as applicable. The iframe cache assertion now accepts versioned tokens rather than pinning one stale string.
- No save format or schema migration, IndexedDB version bump, or destructive migration was introduced. Optional war, war-slot, and pending-choice fields hydrate through the existing world save state.
- The root `README.md` is absent on `main`; the implementation used the existing `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` records and did not invent a README.

**Key implementation commits:** `0cb513ec7b5c8fef156f93aa4966fcd1f37d97d9` (persisted player conquest choices); `91c3873d558464f24cff341999461ac906d77a83` (War Management choice UI); `0fcec5dd30b0febb32cf3120e32dbf76c1d610a0` (player choice integration test); `9b5e645df7c7b127c0f6c46a3c6d8b72ee402b71` (pending-choice save/reload test); `6c65e5320a43bdee1fd4e1208ea30785b504556d` (defeated leader excluded from inherited forces); `f33616e1abcd1502832a8b7f31466acbfef548cb` (refresh canonical player Vassal roster); `1130daf460913f850a26caba06988622e80b4716` (UI eligibility preview uses canonical Vassals); `9e7896399fdafd738da6659341c0bff08b34f666` (runtime cache refresh).

### Original initial implementation plan — historical record; completion work is specified in the addendum above

1. Add a dedicated `war-management.js` module as the authoritative manager for war declarations, participants/coalitions, turn timers, party slots, protection/target filters, settlement, diplomatic offers, termination conditions, territory claims and persistent war events.
2. Update `world-expeditions.js` to carry optional war ID/side metadata and enforce a 10-deployed-party limit for war participants while preserving the existing three-party cap for ordinary Demon Lord expeditions. Preserve no-overlap/member ownership checks. Add divine-war-only overrides for troop-count/Vassal caps and dungeon invasion restrictions through explicit battle context.
3. Update `world-raid-scheduler.js` to run persistent Vengeance campaigns and human-human mobilization, recruit/dispatch eligible parties as war slots open, collect coalition participation, process refusals/conscription and reputation consequences, and avoid assigning a party to more than one war.
4. Update `engine.js` for AP regeneration locks, core-destruction outcomes, territory capture/absorb/divide settlement, exact one-day tile protection, human liberation, city assault casualties, Order homeland defensive modifiers and compatible save hydration.
5. Update `demon-lord-simulation.js` and `rival-runner.js` for AI war decisions, level-5 territory grouping, Vassal stationing/absence timers, effective AP calculations, persistent campaign actions and territory-group state. Update `rival-worker.js` if its processing bridge requires additional war/territory context.
6. Update `index.html` and `dev.html` for war declaration/status, territory group management, party mobilization, peace/territory settlement choices, and the player-directed 10×10 urban assault entry point. Integrate with existing diplomacy/world-map UI rather than creating a parallel country/territory registry.
7. Add `tests/war-management.test.cjs`; expand `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/strategic-lifecycle-integration.test.cjs`, and relevant engine/diplomacy/urban-combat tests. Add new test files to `.github/workflows/tactical-skill-ai.yml`.
8. Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` with implemented behavior, and update `IMPLEMENTATION_LOG.md` only after actual code changes and verification.

### Acceptance criteria

- A level-9 Lord cannot declare divine war; a level-10 Lord can. Declaration is persisted and idempotent; invalid/duplicate declarations do not partially mutate state.
- Divine-war turn 1 blocks participant attacks; turns 2–90 permit participant attacks, protect the required participants from outsiders, and suppress only the declarer’s AP regeneration for exactly 89 turns. Settlement occurs at the end of turn 90.
- A surviving Demon Lord pair receives exactly 90 turns of bilateral truce. The declarer’s 90-turn global divine-war declaration cooldown is independent of that truce. A human target receives no postwar truce and remains vulnerable to outsiders during a Demon Lord divine war.
- Multiple Demon Lords can independently declare divine war against one human country simultaneously. Distinct parties are never deployed twice or assigned to overlapping active wars.
- Every war side has at most 10 deployed parties concurrently; return of a party releases a slot. Every party can carry uncapped troops for war under the appropriate rules. Ordinary non-war Demon Lord deployment remains capped at three.
- Divine-war operations lift Vassal-based unit restrictions and dungeon invader limits; human-declared Vengeance and human-human wars do not receive those divine overrides.
- Vengeance campaigns target all eligible territories, refill up to 10 coalition deployment slots, invite qualifying friendly neighboring countries, apply refusal penalties, and terminate correctly for every A–F condition.
- Human-human armies derive power from population/wealth/intelligence and other approved factors, fight at important strategic territories, account for actual party forces and casualties, and produce the approved victory/defeat/white-peace outcomes.
- White peace cannot be concluded before the 90-day minimum except for elimination/outside wipe. Both border options, gold/intelligence/party concessions, mutual acceptance, and winning/losing-side preferences work and persist.
- Player city assault uses a 10×10 tactical grid, requires the defenders to be overcome before settlement destruction/occupation, and reduces the true owning country population exactly once. AI/imaginary army casualty paths update the same totals without double-counting actual party deaths.
- Country sovereignty and tile alignment remain separate. Liberated tiles become neutral/gray but are owned by the liberating party’s country, including Order countries. White Order tiles cannot be created by expansion; their temporary defensive 2× modifier never alters saved permanent stats/levels.
- Core destruction, direct Lord kill, Lord territory elimination, conquest ownership, unit wipe/inheritance, absorption, division, exact one-day absorbed-tile protection, three-day empty-tile occupation, and the human last-core liberation outcome follow the rules above.
- Level-5 grouping validates non-empty groups and stationed Vassals, tracks seven consecutive days without supervision, auto-merges and deletes group troops at the deadline, and applies/restores the exact AP multiplier without duplicate territory AP.
- Player and rival state survives save/load and worker processing. Old saves load with no war/group data and no destructive migration, DB-version change, or save-version bump.
- Deterministic regression tests cover timing boundaries, simultaneous wars, party-slot accounting, party exclusivity, coalition mobilization, all termination conditions, population conservation, country/alignment separation, core outcomes, group supervision/AP, save/reload and ordinary behavior unchanged.
- All configured JavaScript, embedded UI syntax and integration-test workflows pass. No unrelated test or game rule is weakened to obtain a green run.

### Baseline inspection notes

- `world-expeditions.js` currently exports `MAX_DEMON_LORD_PARTIES = 3`; both NPC and player deployment paths enforce it.
- `demon-lord-simulation.js` computes nominal AP as 100 × (level + territories − 1), then uses the nominal value for its 9-turn simulation budget.
- `world-raid-scheduler.js` has existing targeted Vengeance eligibility and party request dispatch. Its ordinary daily dispatch limit defaults to three; war dispatch must be separately bounded by the concurrent war-party slots, not by raising the ordinary limit globally.
- `index.html` keeps country ownership in `world.countries.territoryCountry` and tile alignment in `world.owners`; the implementation must continue to preserve that distinction.
- The existing world clock uses three turns per game day. Existing rival Demon Lord persistence uses one IndexedDB database version and unified per-Lord records; do not introduce a new IndexedDB version just for wars.

---

## Current task — Defer Prison Cell capacity checks until permanent custody

**Status:** Implemented and verified on `main`; full integration workflow passed.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `42672527d8f7cc73ddd686ab59c74aae3ce889a4`.  
**Verified pre-code baseline files:** `engine.js` blob `31a3dd6b2bed1a3743cc02728dc5eb755a3b9df4`; `tests/prisoner-rescue.test.cjs` blob `1c87ca8b176e4ddb8699c82685506acf3dc04ff9`; `SYSTEMS.md` blob `7c8835b4f5222e3c2dc89959052af11986d178a3`.  
**Save constraint:** Preserve existing saves. No save-format/schema version change or migration is needed or authorized.

### Confirmed behavior — USER-SPECIFIED

1. A valid capture attempt, including an accepted group surrender, must not check Prison Cell capacity and must not reserve a cell. Lack of an available cell must never reject ordinary capture before its normal Battle Point cost and capture roll, or reject an otherwise accepted group surrender.
2. A successful capture becomes a **temporary battlefield captive**. It remains tied to the current engagement and eligible for the existing same-engagement rescue behavior while surviving invaders remain in the dungeon.
3. Capacity is checked only when the surviving invaders have fled and temporary captives are about to enter permanent custody. The finalization guard must continue to wait until every invader is captured, escaped, defeated, or dead.
4. At that transfer point, allocate a currently available Prison Cell to each captive. Existing permanent prisoners occupy capacity. Newly transferred captives consume capacity sequentially during the same finalization, so one raid can fill a cell up to its eight-prisoner limit and use additional cells if present.
5. Automatically execute a captive only when no installed Prison Cell has free capacity **at transfer time**. Do not execute merely because cells were full when the captive was first captured; capacity may become available before the invaders leave.
6. Temporary captives do not reserve, count against, or carry a Prison Cell assignment before permanent transfer. Preserve their battlefield position and engagement identity for rescue and history behavior.

### Repository-verified diagnosis

- `engine.js` currently calls `findAvailablePrisonCell` from `combatCapture` and throws when no cell is available, before spending 8 BP or rolling capture success.
- `createTemporaryCaptiveRecord` currently writes `reservedCellId`; `prisonCellOccupancy` counts these reservations as if they occupied cells.
- `finalizeTemporaryCaptives` already waits until every invader is captured/escaped/defeated/dead, but it depends on the earlier reservation instead of finding capacity at the moment of transfer.
- `tests/prisoner-rescue.test.cjs` currently asserts that capture fails without a cell and that a ninth simultaneous captive is rejected before BP is spent. Those assertions encode the behavior being corrected. The same file already covers rescue eligibility and rescue of a current-engagement captive.
- `SYSTEMS.md` documents eight-prisoner cell capacity and current-engagement rescue behavior; it will be updated to state the deferred-allocation timing.

### Expected implementation files

- `engine.js` — remove capacity gating and reservation from `combatCapture`, `enemy_surrender`, and temporary-captive creation; keep group surrender staging atomic; make occupancy reflect only permanent cell occupants; allocate a free cell inside `finalizeTemporaryCaptives` immediately before each transfer; execute only when no cell is free at that moment. Ignore stale `reservedCellId` values on temporary captive records from older in-progress saves when finalizing; re-evaluate current capacity.
- `tests/prisoner-rescue.test.cjs` — replace early-rejection tests and add regressions for capture with no cell, a full cell at capture time that becomes available before transfer, full-at-transfer automatic execution, and multiple captives filling capacity sequentially. Keep and rerun the existing engagement-rescue tests.
- `SYSTEMS.md` — document that temporary captives do not occupy cells and that the capacity check occurs at permanent transfer after invaders are gone.
- `DESIGN_DECISIONS.md` — record this as the confirmed permanent custody/capacity rule.
- `IMPLEMENTATION_LOG.md` — record actual changes, tests, CI result, and commit SHA after implementation; do not pre-record unverified completion.

### Acceptance criteria

1. A downed invader can be captured with no Prison Cell built; the capture attempt still uses the normal 8 BP cost and chance, and a successful captive remains temporary until finalization. An accepted group surrender likewise stages all targets as temporary captives without checking or reserving capacity.
2. Capturing is allowed while all existing cells are full; temporary captives have no reserved cell and do not consume capacity.
3. If a cell becomes available before the invaders leave, the captive is transferred into that cell instead of executed.
4. If no cell is available after all invaders are captured/escaped/defeated/dead, the captive is automatically executed and the existing death, prisoner-history, political-consequence, and event paths run.
5. Multiple temporary captives are allocated one by one against the live permanent occupancy count; no cell exceeds eight prisoners, and overflow captives are executed only after all available cells are full at transfer.
6. Existing same-engagement rescue behavior continues to work before permanent custody; prior-engagement captives remain ineligible.
7. Existing saves and prisoner records remain compatible; no schema/version bump or migration.
8. JavaScript syntax checks and the repository's configured integration-test workflow pass with zero failures.

### Implementation progress — 2026-12-26

- `engine.js` implementation commit: `4aca3acaf3f8ec0d5d6a01aec2df8ab14a65d4c3`. `combatCapture` no longer checks or reserves capacity; temporary captive records no longer include `reservedCellId`; cell occupancy counts only permanent prisoners; `finalizeTemporaryCaptives` finds a fresh available cell for each captive immediately before transfer and executes overflow only when no cell is free.
- The `enemy_surrender` dialogue path also stages the entire accepted group without capacity checks or reservations, preserving atomic staging.
- `tests/prisoner-rescue.test.cjs` regression commit: `58a381d509546925ac307f7e2cad3ea62019a3a8`. Replaced early-rejection assertions with coverage for no-cell capture, transfer-time execution, capacity freed before transfer, sequential allocation across cells, and group surrender. Existing engagement-rescue cases remain.
- `SYSTEMS.md` documentation commit: `a11c2477a92365f90f7d82509ec59b9ed6c49033`. Durable requirements and design-decision addenda include the surrender path.
- Old in-progress save records may still contain `reservedCellId`; finalization ignores that stale field and deletes it when creating the permanent prisoner record. No save schema/version change.

### Validation — PASSED

- GitHub Actions run `52074780158` (run 1463) completed successfully: **447 passed, 0 failed, 0 skipped**.
- Engine JavaScript syntax and embedded `dev.html` script syntax checks passed.
- All eight prisoner/rescue regression cases passed, including no-cell capture, capacity freed before transfer, full-at-transfer execution, sequential allocation across cells, group surrender, and both existing engagement-rescue rules.
- Earlier runs 1461 and 1462 each reported one failure in a separate creature-evolution AI preference assertion; the subsequent full run 1463 passed all 447 tests. No unrelated creature/combat behavior was changed to address those transient failures.
- No save schema/version change or migration.

### Implementation progress — 2026-12-26

- Canonical Human/Demon Lord profiles, all Demon Lord race profiles, universal base creatures, 140 race summon roots, and generated evolutions have been updated with damage/anatomy data. Humanoid roots/evolutions are fixed to 1 damage; Demon Lord profiles are 5. Universal Wolf and Slime are 1.
- Martial Gauntlets were generated for all 34 existing material/rank combinations. Class skill profiles now expose preferred weapon types. Adventurer creation/hydration and creature stack creation wire compatible loadouts; non-humanoid gear is stripped/rejected.
- Tactical physical, spell, healing, support, control, and duration paths use shared stat-based helpers. Demon Lord basic attacks were replaced by unlocked skills. World battle attack power uses flat weapons and stat-scaled spell/physical inputs.
- Bilateral injury penalties, explicit physical/magical block inputs, resistance application, armor comparison and stealth source handling were unified/updated. No save-version bump or migration.
- Regression coverage was added for formulas, injuries, block, race/evolution flags, natural stack caps, weapon restrictions, class loadouts and specialization stat profiles. Final GitHub Actions run 52055321240 reports 391 passed and 0 failed (391 total). Both JavaScript syntax checks and the full integration suite pass. The three previously reported failures were closed by correcting the world-garrison expected value to use the actual equipped item, correcting the one-off sale payment-direction assertion, and testing stale dossier mutation without advancing the quote into its expiry day.

### Remaining validation / unresolved tuning

- Full configured test suite: 391 passed, 0 failed in GitHub Actions run 52055321240. JavaScript syntax checks and embedded dungeon UI script syntax checks passed.
- Still run tactical and strategic matchup simulations for 12 E-rank Adventurers vs 20 E-rank creatures, Demon Lord level 3 vs human levels 15–20 / 25 / +5–10, and stackable creatures vs a single large Dragon. These balance goals are not claimed as passed yet.
- Class-focus S-rank stat profiles are implemented as a category-based interpretation: physical classes use Body/Power; Mage uses Magic/Mana; Healer uses Magic/Knowledge; Support uses Knowledge/Mana. This mapping should be treated as balance-tunable.
## Current task: Unify combat damage, anatomy, creature equipment, and class loadouts

**Status:** Core implementation and regressions verified (391/391); encounter balance simulations remain pending.  
**Date:** 2026-12-26  
**Task type:** Replace divergent damage calculations with one shared stat-driven pipeline; correct body-part penalties; normalize humanoid, monster, adventurer, and Demon Lord attack data; assign anatomy/equipment capability and class weapon preferences.  
**Requirements source:** Current user requirements and clarifications in this conversation, including the prior combat audit discussion.  
**Verified pre-code main commit:** `ae6eb59939458d12898141575410c135abef850b`.  
**Pre-code spec blob:** `dd3d5a3362015b4121a54d619093397162f9ce17`.  
**Pre-code rule:** This specification update is committed and verified before any gameplay/source-code edits. Existing save compatibility is required; no save migration/version bump without explicit approval.

### Confirmed combat rules — USER-SPECIFIED

#### 1. One shared attack and effect pipeline

- Demon Lords must use the same attack, damage, defense, resistance, armor, injury, and effect-resolution functions as every other character/creature. Remove Demon-Lord-only damage shortcuts and special unarmed damage overrides.
- Demon Lord canonical base damage is **5**. They do not make ordinary free/basic attacks; they act through their available spells and skills. Their base damage still participates whenever a shared physical skill/attack formula calls for it.
- Humanoid base damage is **1**. The base Human template must exist in the monster catalogue. If it already exists, use it as the authoritative Human base-race template; if not, add it. Adventurers must derive their race/body baseline (including size, speed, HP and other template fields) from that Human template rather than maintaining disconnected class-specific body/damage defaults.
- All ordinary physical damage must derive from the same formula:
  `round((attacker base damage + flat weapon damage) × Power scaling × skill coefficient)`, followed by the shared hit/defense/armor/resistance/status/injury and other applicable combat calculations. For an ordinary attack, the skill coefficient is 1. Do not introduce class-based damage starting values.
- Weapon catalogue ratings are flat damage values converted by dividing the effective rating by 100. A weapon rating of 1,000 therefore contributes **10 flat damage**, not a 10× damage multiplier. A Human with base damage 1 and a 1,000-rated weapon has 11 pre-Power physical damage before skill/defense/other calculations. A 120% physical skill produces 13.2, rounded to **13** before subsequent calculations. Do not treat weapon rating as a damage multiplier.
- Ordinary spell damage must derive from:
  `round((spell base damage × Magic scaling) × staff multiplier)`,
  followed by the shared magical hit/defense/resistance/status/armor/effect calculations. Staff multiplier is percentage bonus, not rating/100 as a direct multiplier: a staff with effective rating 1,000 adds 10%, so a 40-damage Fireball becomes 44 before later calculations.
- Healing spell output uses the same `(base healing × Magic scaling) × staff multiplier` structure, followed by applicable healing modifiers and checks.
- Buff, debuff, and control duration uses `(base turn count × selected stat's duration-scaling factor) × staff multiplier`, then applicable effect rules. The relevant scaling stat is the one specified by the skill/effect (for example Mana for magical control/buff/debuff effects).
- Non-weapon/non-magic utility skills (for example, Encouraging Shout) may use Knowledge or Mana to scale duration/turn count as defined by the skill, but receive **no weapon multiplier, staff multiplier, Power/Magic damage multiplier, or unrelated damage modifiers**.
- Class/role must not supply a separate base damage value. A Healer holding a high-damage weapon uses the same physical formula as any other character; their equipped weapon, stats, skill coefficients, anatomy and normal checks determine their output. Remove role-based fallback damage tables such as tank=3, melee=5, rogue=6, healer=2.
- Apply the game's physical and magical resistance values using the correctly classified pre-defense attack source: physical resistance receives the physical result based on `(base damage + weapon damage) × Power`; magical resistance receives the spell result based on `spell base damage × Magic × staff multiplier`. Ensure creature resistances are not merely stored but actually participate in the same shared damage pipeline.
- Round the calculated pre-defense output to the nearest whole number at the defined attack/effect calculation boundary. Do not round each intermediate term in a way that compounds error. Later defense, resistance, and status calculations must continue through the normal pipeline.

#### 2. Stat growth and Demon Lord scaling

- Power must materially increase physical damage; Magic must materially increase spell damage and healing. Their scaling is derived from the character's actual rank, invested stat points and progression—not a fixed class damage value.
- The Demon Lord begins with 10 stat points and gains 5 stat points per level. Investing in Power advances both Power and Body; investing in Magic advances both Magic and Mana. Preserve this dual-stat progression and make it matter in damage, defense and the normal checks.
- The Demon Lord is the fastest-growing and ultimately strongest creature. At low levels, other creatures/humans may have higher individual stat ranks and may outperform him. His growth must eventually surpass them. At level 100, his progression is approximately equivalent to another character around level 1,020, under the user's stated stat-point equivalence.
- Stat ranks contribute additional starting stat-point-equivalents; actual levels add regular investable points. Compare combatants using their effective stat points/ranks, investments, equipment, evolution, veterancy and other applicable systems. A high-rank creature is stronger at level 1 than an otherwise identical low-rank creature, but that rank advantage does not make it unbeatable by a much higher-level character.
- A level-1 S-rank creature with two S-rank attributes must be meaningfully stronger than a level-1 ordinary creature because it starts with substantially more attribute value. A level-100 adventurer can nevertheless beat it when the adventurer's earned/invested stats, class progression and equipment exceed its advantage.
- Adventurer class progression: all non-S-rank classes specialize at level 50, automatically rolling a class 1–3 ranks above the current class. Specialization confers the new class rank's stat profile and retains other stats/investment progression. S-rank classes use their higher advancement path (SS, SS+, SSR and above) rather than the ordinary non-S specialization flow. A class's rank/stat advancement is part of the combatant's effective stats, not an independent flat-damage bonus.
- Do not treat an ordinary level-100 adventurer as a different progression category from a fully specialized level-100 adventurer: the user's rule is that eligible adventurers have specialized at level 50. The specialization rank and resulting stat profile must be represented in calculations.

#### 3. Body-part injury penalties are cumulative and bilateral

- Do **not** average left and right body parts, and do not use only the single worst side.
- Weapon use depends on arms and hands. Calculate left-arm + left-hand penalties cumulatively, capped at a maximum 50% reduction for that side. Calculate right-arm + right-hand the same way, capped at 50%. Add the two side penalties, up to 100% total. Therefore, a missing left arm and left hand together can reduce physical damage by no more than 50%; loss/injury on both sides can cumulatively reach 100%.
- Apply the same bilateral/cumulative rule to legs and feet for movement speed and evasion: left leg + left foot contribute up to a 50% penalty; right leg + right foot contribute up to a 50% penalty. Combine both sides, capped at 100%. Preserve partial-injury scaling; complete loss should reach the relevant per-side cap.
- Keep damage-output penalties on arms/hands and movement/evasion penalties on legs/feet. Do not let speed/evasion enter block-score calculations.

#### 4. Blocking, armor, stealth, and common defensive resolution

- Block score uses defender weapon block value, the matching physical-block rating against physical attacks or magical-block rating against magical attacks, shield bonuses, fortified/status bonuses, and the random component. Speed and evasion are not block-score inputs; those stats affect dodge/evasion.
- Preserve the final armor-versus-attack-power comparison after earlier defensive reactions fail. Physical weapon attack power or spell attack power is compared to the appropriate armor rating; apply damage to HP and armor durability according to the shared armor-resolution rules. Unify this stage across player, enemy, adventurer, Vassal and creature attack paths.
- Ensure armor/gear physical and magical ratings, and creature physical/magical resistance, are not bypassed by alternate damage handlers.
- Ambush-stance stealth ends when that actor attacks. Magical-skill stealth and racial invisibility persist after attacking and end only when detected by normal enemy detection rules; attacking alone must not automatically reveal them.
- Audit unexplained hard-coded physical/ranged reductions and duplicate multipliers. Do not preserve a fixed 0.75 physical/ranged damage penalty unless an existing documented game rule explicitly requires it.

#### 5. Creature anatomy, weapons, and natural damage

- Audit the base summonable monster for every race and explicitly assign whether it is humanoid and whether it can use ordinary weapons/equipment. Use clear catalogue metadata (for example, `isHumanoid` and `canUseWeapons`); do not infer eligibility from class or display name at runtime.
- Humanoid base summonables (including Humans, Elves, Demons, Fallen Angels, Dwarves, and other humanoid races found in the catalogue) use base damage 1. Propagate this baseline into their attached evolution and veterancy/evolved forms so evolution cannot restore an old higher humanoid base-damage value.
- Non-humanoid creatures retain species-appropriate natural attacks for now. They must not be assigned an inflated universal damage value; natural per-individual damage must be calibrated against the maximum number of individuals that can attack in a stack, stack size, BP limits and aggregate stack output.
- A large, high-rank, one-member creature (for example, a Primordial/Mountain Dragon) may have high natural damage. A small stackable creature must not out-damage a comparable single large dragon merely because several individuals are in a stack; in particular, four Vampires must not have greater aggregate base damage than a Mountain Dragon. Audit other high-stack creatures as well.
- Slimes must have at least 1 natural damage (the prior forced 0 value is not intended).
- Non-humanoid/no-weapon species may use their natural attacks and species-specific abilities, but must not equip ordinary humanoid weapons. Equipment eligibility must be enforced centrally, including generated, evolved, saved and tactical/autoresolve units.
- Existing human base template should be the shared baseline for Adventurers. Do not use role-based attack damage to fake a different Human body template.

#### 6. Weapons, Martial Gauntlets, and class loadouts

- Add a new weapon type **Martial Gauntlet** with entries across all applicable existing materials and ranks, following current weapon catalogue naming, rating and rank conventions. It is a real weapon (flat damage from rating/100), not a multiplier or an unarmed exception.
- Audit the full class catalogue and assign explicit preferred weapon types (and shield preferences where relevant) for every class/class category. Examples: Tanks use sword + shield; Mages use staff or wand; Gunners use guns; Bowmen use bows; Swordsmen use swords; Martial Artists use Martial Gauntlets.
- Dungeon adventurer generation and strategic/autocalculation loadout generation must use the preferred weapon data to equip the appropriate available weapon. Use actual available material/rank/slot data and never fabricate missing item IDs. If the ideal weapon is unavailable, use a compatible fallback from the class preference order.
- Remove class-based base-damage overrides. Preferred weapons supply the weapon contribution; class stats/skills supply their actual stat scaling and skill behavior.

#### 7. Balance goals and encounter expectations

- Twelve E-rank adventurers should reliably defeat twenty E-rank creatures in the ordinary early-game matchup, while still taking injuries and rarely losing one member. Validate using representative creature compositions and the actual stack/BP rules, not just a hand-calculated single target.
- A level-3 Demon Lord should generally force a human adventurer party around levels 15–20 to take serious casualties and most likely retreat; this is not a requirement that the party be completely wiped.
- A level-3 Demon Lord versus a level-25 human party should be approximately even.
- A human party 5–10 levels above the Demon Lord should regularly win after a challenging fight and may lose a couple members.
- Creature matchups must reflect total effective stats/stat investments, level, class-rank advancement, equipment, evolution, veterancy and stack output—not rank labels alone.
- Run tactical and strategic/autoresolve matchup tests separately. The two combat systems may share stat/damage inputs, but strategic resolution must not be assumed to be fixed by tactical changes alone.

### Catalogue and data-source rules

- First inspect the existing catalogue structure and base summonable creatures for every race. Set humanoid/weapon-use metadata on those base definitions, then ensure all attached evolution, veterancy, generated forms, spawned copies and save/load representations inherit or preserve the metadata.
- Check whether a canonical Human creature already exists in `data/monster_catalogue.js`. If it does, make Adventurers use it as their base race/template; if not, add a canonical Human entry and connect Adventurer creation to it.
- Inspect class definitions in the full class catalogue and all adventurer spawn/loadout/autoresolve creation paths before choosing a preferred weapon schema.
- Audit weapon rating semantics and staff rating semantics separately. Weapon rating is flat weapon damage divided by 100; staff rating produces a percentage increase of 1 + effective rating/10000. Ensure rank adjustments are applied exactly once.
- No schema migration or save-version change. Existing saved creatures/adventurers must receive safe catalogue defaults at hydration where fields are absent, without overwriting explicit valid species values.

### Expected implementation areas (verify actual current paths before changing)

- `engine.js` — shared physical/magical/healing/control resolution, Demon Lord path unification, anatomy penalties, block/armor integration, resistance application, creature equipment gating, loadout generation and removal of class damage fallbacks.
- `data/monster_catalogue.js` and `data/race_monster_catalogue.js` — humanoid base damage/weapon metadata, natural attack calibration, evolution propagation.
- `items.js` — Martial Gauntlet material/rank item definitions and rating conventions.
- `class-catalogue.js` — preferred weapon metadata across all class definitions.
- `skill-system.js` — stat-scaled formula metadata/values for physical, spell, healing, control, buff/debuff and utility skills, plus S-rank higher advancement path if it is part of this catalogue's progression implementation.
- Adventurer creation/autoload/autoresolve modules and relevant UI/worker files — shared Human template and preferred equipment assignment.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — durable rules and implementation records.
- Add/extend regression tests for formulas, equipment capability, catalog propagation, injuries, class loadouts, and encounter balance.

### Acceptance criteria

1. Demon Lord and all other combatants use the same physical/spell/healing/control effect pipeline; no Demon-Lord-only damage or unarmed override remains.
2. Human/humanoid base damage is 1; Demon Lord base damage is 5; non-humanoids retain audited natural damage; Slime damage is at least 1.
3. Weapon rating 1,000 contributes 10 flat damage; it never directly multiplies physical damage. Staff rating 1,000 adds 10% to spell/heal/staff-mediated effect output.
4. Power and Magic stat progression materially affects physical and magical outputs; Knowledge/Mana-based utility durations scale as specified, without unrelated multipliers.
5. Resistance, armor, blocking, injury, status and hit checks apply consistently across every attack source and actor type.
6. Bilateral limb/hand and leg/foot penalties are cumulative by side, each side capped at 50%, and both sides together can reach 100%; no side averaging or worst-side-only logic remains.
7. Every race's base summonable creature has explicit humanoid/weapon-use metadata; evolutions/veterancy preserve it; humanoids stay at base damage 1.
8. Ordinary weapons cannot be equipped by species marked unable to use them; Martial Gauntlets exist for all applicable materials/ranks.
9. Every class has preferred weapon data; dungeon spawns and strategic/autocalculation loadouts use compatible preferred weapons.
10. Base Human is the Adventurer body/stat/size/speed template, and class no longer injects base damage.
11. Representative tactical and strategic balance tests validate the stated 12v20 and Demon Lord level matchups and creature stack-vs-large-creature comparisons.
12. Existing saves remain readable; no save schema/version migration.
13. `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` accurately document the confirmed mechanics and actual test results.

---

## Current task: Restore dungeon tile atlas display and allow free theme selection

**Status:** Implemented. All dungeon-atlas and manual-theme regressions pass; latest CI run reports 372 passed and 3 unrelated failures (two intelligence-market assertions and one tactical Slime preference assertion).  
**Date:** 2026-12-26  
**Task type:** Repair atlas visibility and add a persistent player-selected dungeon tileset independent of territory terrain.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `f6e30e21789184293211c86ced989974458239b5`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `7421f986cfca95e3b3388f04c01c585ea960160e`; `IMPLEMENTATION_LOG.md` = `e15e491191c7ba098734fb61b4b16a6aad0cd0ae`; `SYSTEMS.md` = `32047da832f8cd8eade282d05512bded137f5d77`; `index.html` = `aad536f2459811373c7228b552ce4d72aa6d5cd2`; `dev.html` = `f0e16b5483640b3ed16b96d62c62c4f983fe731c`; `engine.js` = `687aa41b6186d0c0d4ed32757582d823678a7a76`; `tests/dungeon-tiles.test.cjs` = `e328522c9baa7aafaa444dd6ecdc94e0f37c77ba`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Dungeon tileset atlas art must display in the dungeon tile grid; troubleshoot and fix the current missing-atlas experience rather than only adding a selector.
2. The player may choose **any dungeon tileset atlas currently available in the game**, regardless of the territory terrain where the dungeon is located.
3. The available atlas choices must be derived from the actual checked-in files under `assets/dungeon/*_all_tiles.webp`; do not offer nonexistent themes or invent a Hills atlas.
4. The player's manual selection applies to the entire dungeon, including all existing and future floors. Changing floor does not reset the chosen dungeon theme.
5. Provide an **Automatic (terrain)** choice to return to the existing terrain-based selection behavior. A manual choice overrides terrain without changing the underlying territory terrain or any terrain-based world/combat rules.
6. Remember the manual theme selection in the existing dungeon save state. Existing saves without a manual selection continue using Automatic (terrain); no save-version/schema bump or destructive migration.
7. A valid dungeon atlas should still be displayed when terrain metadata is missing on an older/incomplete player state. Use an existing uploaded theme as the safe fallback; Ocean remains non-playable and should not silently become a valid territory terrain.

### Repository-verified diagnosis before implementation

- The current engine exposes `getDungeonTileset(state)`, which chooses an atlas solely from `state.player.territory.terrain` and the world seed. It has no manual override field.
- When territory terrain is absent or not recognized, the current function returns `null`; the dungeon renderer then deliberately returns a flat dark background instead of atlas art.
- The current renderer builds CSS background URLs as relative strings (`assets/dungeon/<theme>_all_tiles.webp`) and does not apply an atlas cache key or resolve against the embedded dungeon document's base URL.
- Fifteen actual atlas files exist: `arcane_rift`, `castle`, `cave`, `coastline`, `desert`, `estate`, `factory`, `forest`, `lakeland`, `mesa`, `mountain`, `riverland`, `snow`, `town`, and `volcano`. There is no `hills_all_tiles.webp`.

### Implementation requirements

- Add a central list/catalogue of supported atlas IDs in `engine.js` and expose it through `E.catalogs`. Every offered ID must map to an actual checked-in atlas file.
- Update `getDungeonTileset(state)` so a valid saved manual override (e.g. `state.dungeon.tilesetId`) takes precedence over terrain. The Automatic selection continues using the current terrain/seed rules. If a legacy player state has no terrain metadata, return a valid default atlas (Forest) instead of `null`; keep the Ocean terrain invalid/no-atlas if explicitly supplied.
- In the dungeon floor card, show a labelled theme selector with **Automatic (terrain)** plus all fifteen actual available atlas choices. Display the resolved current atlas name and whether it is automatic or manually chosen.
- On selection, store the chosen ID on the existing `state.dungeon` object (or clear it for Automatic) and re-render the dungeon immediately. The selection applies globally, not separately per floor.
- Resolve atlas image URLs from the embedded dungeon document base URL (not the parent page), and add an atlas cache-busting version token so previously cached CSS backgrounds do not preserve a missing/stale image.
- Add visible handling for a genuinely missing/failed atlas asset: never leave the tile grid silently blank. Prefer a known valid fallback atlas and show a small status message identifying the fallback/error when practical.
- Preserve existing tile column mapping, 8 art variants, room templates, room art persistence, terrain rules, and all unrelated UI/gameplay behavior.
- Add regressions for manual override precedence across unrelated terrain, all 15 available choices having real files, Automatic restoration, fallback when terrain metadata is missing, Ocean remaining invalid, and the dungeon UI selector/render integration.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`. No save schema/version migration.

### Acceptance criteria

- Opening a new Chaos dungeon displays atlas art without relying on an unsupported/missing terrain mapping; an old save with no terrain still gets a valid atlas.
- The Dungeon Floor card offers Automatic (terrain) and each of the fifteen existing atlas themes.
- Selecting any atlas immediately changes the tile art, even when the territory terrain would not normally allow that atlas.
- The chosen atlas remains active when switching floors and after saving/reloading.
- Choosing Automatic restores terrain/seed selection; if terrain metadata is absent, Forest is used as the safe display fallback.
- Manual atlas choice never modifies territory terrain or land/playability rules.
- Atlas URLs resolve within the embedded dungeon document and include the refreshed asset version token.
- All existing room templates, atlas column mappings, art variants, and dungeon mechanics continue working.
- No save-format/schema version change.

### Expected files

- `engine.js` — supported atlas catalog, override precedence, automatic fallback.
- `dev.html` — theme selector, dynamic rendering, reliable URL/cache handling, visible atlas fallback/error state.
- `tests/dungeon-tiles.test.cjs` and/or new focused UI test — atlas availability, override/automatic/fallback behavior and UI wiring.
- `index.html` — refresh iframe cache token if needed for updated dungeon UI.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — documented behavior and verification.

### Implementation completed

- Added a central catalogue of all fifteen atlas IDs that correspond to real files in `assets/dungeon`. The selector is generated from that catalogue, so it cannot offer a nonexistent Hills theme.
- Updated `getDungeonTileset(state)` to honor `state.dungeon.tilesetId` before terrain rules. Automatic mode keeps the existing terrain/seed pools; missing or unrecognized terrain uses the valid Forest fallback. Explicit Ocean remains invalid.
- Added the Dungeon Floor theme selector for Automatic (terrain) and all fifteen atlas choices. Manual selection changes `state.dungeon.tilesetId`, applies globally to every floor, and is persisted by the existing dungeon save serializer without a schema change.
- Changed atlas background URLs to resolve against `document.baseURI` inside the dungeon iframe and include a cache-busting token. Added image preloading and a visible load-error notice; failed non-Forest atlases switch to the Forest fallback.
- Refreshed both the engine script cache token and parent dungeon iframe token.
- Extended `tests/dungeon-tiles.test.cjs` to cover all checked-in assets, manual override precedence, save/load persistence, returning to Automatic, missing-terrain fallback, Ocean exclusion, and UI/url/error-handling integration. Updated the existing player-creation/UI regression's expected iframe cache token.

**Files changed:** `engine.js`, `dev.html`, `index.html`, `tests/dungeon-tiles.test.cjs`, `tests/player-character-creation.test.cjs`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`.

**Key commits:** requirements-first `5e4ff8b4d9d4746f2d6bb6303fb6ffa474b8f590`; engine atlas catalogue/override/fallback `1fed76f4f2b83db45276e38641586d17bb3cf66d`; dungeon selector/asset resolution `c0564593dd60c8587aa2b6ce939eee884377c2ac`; parent iframe cache refresh `d1f8d7565a58e24a965e309b19c223eaf49c968a`; atlas regressions `9c592c71d18cff65f16a6ef798a855983ded067d`; integration cache-token regression `3f58c573d2f63dc69ca5a93719898db6141aacfb`; systems documentation `b82baa067f50e41abd672657b33935f4ed00f098`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1175](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52005297550): **375 tests, 372 passed, 3 failed**. All new dungeon-atlas tests passed, and the Stats-page layout/cache-token regression passed after refreshing its expected iframe cache version.
- The three failures in that run were an existing tactical Uncaring Slime skill-preference assertion and the two previously recorded intelligence-market currency/expired-quote assertions; they are unrelated to dungeon atlas selection.
- JavaScript/embedded-script syntax validation completed without a syntax error.
- No save schema/version change or migration.

---

## Current task: Reorganize Demon Lord Stats page layout

**Status:** Implemented and verified. Stats layout regressions pass; the latest combined suite retains two unrelated intelligence-market failures and one additional creature-evolution AI failure outside this change.  
**Date:** 2026-12-26  
**Task type:** Stats page information hierarchy, compact summary metrics, and removal of selected UI sections.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `785fc4f01ce193d40f348af55138bda2ea84e01c`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `bad99a5ad60f74697e14801acd358505d63ff551`; `IMPLEMENTATION_LOG.md` = `e15e491191c7ba098734fb61b4b16a6aad0cd0ae`; `SYSTEMS.md` = `32047da832f8cd8eade282d05512bded137f5d77`; `index.html` = `faf2580ff0040dedfa1d85cff7df918a942d70ea`; `dev.html` = `976ae6a512026baf5636e498e9f15aa9d4be65ff`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Remove the entire **Mana Transfer** section from the Stats page.
2. Remove the entire **Stamina, Mana & Rest** section from the Stats page (including its potion/rest controls and explanatory text). This is a UI removal only; do not delete underlying engine mechanics or alter resource regeneration/rest rules.
3. Remove the **Stat Points** tile from the summary tiles at the top. Move the current Stat Points balance into the actual stats-allocation / Attributes card, placed at the very top of that card before the individual stats and investment controls.
4. Move the **Level Up Requirements** card so it appears immediately underneath all top summary tiles (both summary rows), before the following Stats page sections.
5. Make the small summary metric cards more compact by reducing padding, label/value sizing, and unnecessary whitespace.
6. The first summary row must contain, in exactly this order: **Demon Lord Level**, **Territories Owned**, **XP**, **Stamina**, **Mana**.
7. Directly beneath it, place a second summary row containing **Player Kills**, **Monster Kills**, and **Total Vassals**. Total Vassals displays the current count of the player's Vassal records.
8. Preserve the existing values, level-requirement calculations, level-up action, stat-investment actions, wounds UI, race UI, character identity display, and other Stats page behavior not explicitly removed.

### Implementation requirements

- Edit the Stats page renderer in `dev.html`. The Stats content is rendered by the existing `stats()` function.
- Use dedicated summary-row classes so the first five metrics are one row on normal desktop widths and remain readable/responsive on narrow screens. The second row has three metrics.
- Compact only these summary metric boxes; do not globally shrink unrelated cards or stat displays elsewhere in the game.
- Move Level Up Requirements as a distinct card immediately after the two summary rows.
- Place an inline Stat Points balance at the top of the Attributes / Stats Allocation card, keeping the existing per-attribute `data-invest-stat` buttons and SP gating unchanged.
- Remove Mana Transfer and Stamina/Mana/Rest markup from the Stats page. Keep their engine functions and game rules unchanged. Remove only now-unused UI wiring if it is safe to do so and does not affect any other screen.
- Update the parent `index.html` iframe cache token for `dev.html` so players receive the refreshed Stats page.
- Add focused tests for the Stats page layout/source structure if an appropriate existing UI test harness is available; otherwise verify the embedded page JavaScript syntax and the full configured test suite.
- Update `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and `SYSTEMS.md`. No save schema/version or gameplay-mechanics change.

### Acceptance criteria

- The Mana Transfer and Stamina, Mana & Rest cards no longer appear on the Stats page.
- The first metric row reads Demon Lord Level, Territories Owned, XP, Stamina, Mana in that order.
- The second metric row reads Player Kills, Monster Kills, Total Vassals in that order.
- Top summary tiles are visibly denser, with no large empty padding areas, and work on desktop and narrow/mobile screens.
- Level Up Requirements appears directly below both summary rows.
- Stat Points is no longer a top summary tile and is visible at the top of the Attributes / Stats Allocation card.
- Level-up requirements, level-up button, stat investment buttons, character identity, and wounds/race sections continue to work and display current state values.
- Rest, mana transfer, stamina/mana consumables, and resource mechanics in the engine are untouched.
- No save schema/version change.

### Expected files

- `dev.html` — Stats page renderer and scoped compact summary styles.
- `index.html` — iframe cache token refresh.
- UI/source tests, if an existing applicable harness is available.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — layout rule and implementation record.

### Implementation completed

- Rebuilt the Stats page summary into two dedicated compact rows: Demon Lord Level, Territories Owned, XP, Stamina, Mana; then Player Kills, Monster Kills, and Total Vassals. The first row remains five columns on narrow screens, with tighter padding and label/value typography.
- Moved Level Up Requirements directly below the two summary rows. The existing player-kill and monster-kill requirements, Knowledge-gated XP display, and Level Up button are preserved.
- Removed the Stat Points tile from the summary and placed the live Stat Points balance at the top of the Stats Allocation card. All attribute investment rows, thresholds, and data-invest-stat actions remain intact.
- Removed the Mana Transfer and Stamina, Mana and Rest cards from the Stats page only. The corresponding engine mechanics, functions, and resource rules were not changed.
- Preserved the character identity/starting skill card, race selection, wounds, and development controls.
- Added a source-layout regression to tests/player-character-creation.test.cjs and updated the older Stats UI expectations in tests/demon-lord-races.test.cjs and tests/intelligence-system.test.cjs.
- Updated the dev.html iframe cache-busting token in index.html; a subsequent independent dungeon tileset update supplied the current token, which still invalidates the changed Stats UI.
- Updated SYSTEMS.md. No save schema/version or gameplay-mechanics change.

**Files changed:** dev.html, index.html, tests/player-character-creation.test.cjs, tests/demon-lord-races.test.cjs, tests/intelligence-system.test.cjs, and SYSTEMS.md.

### Validation

- GitHub Actions Tactical skill AI checks run #1181 on combined main head 100b6e8aa94e4d26b039dc765e077b007e61c415: both JavaScript syntax checks passed; 372 passed, 3 failed (375 total). The new Stats-page layout test and updated investment/level-up UI tests passed.
- Two failures are the existing unrelated intelligence-market currency-transfer and expired-quote validation assertions; they are not in the Stats page and continue to match pre-existing baseline failures. One additional creature-evolution AI regression failed in this later combined run, although that test passed in preceding run #1179; it is outside the Stats page changes.
- GitHub Pages deployment run #2250 succeeded for the same combined main head.
- No save-format or game-rule changes.


---

## Current task: Add player character creation before world setup

**Status:** Implemented; all six new character-creation regressions pass. The full configured suite reports 368 passed and two unrelated pre-existing intelligence-market failures.  
**Date:** 2026-12-26  
**Task type:** Initial player identity and starting active-skill selection, carried into the existing Demon Lord state and dungeon Stats page.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `1ddab1bb6d7f584aff00cd5f50121896f73cc9f3`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `abcc34a7382de27eb4a5c632eddf0a31d8da545a`; `IMPLEMENTATION_LOG.md` = `a29b442f260446b66bfe7b47caf41e2b8323c5fe`; `SYSTEMS.md` = `ec700e3cf5d12f6952e281a55bf24a8e49f90f90`; `index.html` = `80db9a3c88bc71a1e7d3a1f64c8dd4596bcfd9e2`; `dev.html` = `b544dbb0b6d2d7ce85bcc3cebf06bcb36c2f5b12`; `engine.js` = `45d2a59708ede41e2afb405d7bea8c329694ae50`; `skill-system.js` = `2934848942dc961028b1c92f038f75720a6b35c0`; `class-catalogue.js` = `27dbee505d573de5e2bd44d8e3ee4f76ea73b1f9`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Chaos is the only playable faction in this flow for now. After the player chooses Chaos, show a dedicated character-creation screen before showing the existing starting-territory/world map.
2. The player must explicitly choose **Male** or **Female**. Neither option is preselected.
3. The player must enter a non-empty character name. Trim leading/trailing whitespace and reject an empty result.
4. The player must choose exactly one starting active skill from a list of ten. For this temporary first release, those ten choices are the **active-skill pool belonging to the S-rank Aura Knight class** in the existing class/skill catalogue. Do not use passive skills, ultimates, or active skills from another rank/class. This is a temporary placeholder until the Demon Lord's actual skill list is added later.
5. Once the profile is complete, preserve it while proceeding through the existing starting-territory selection. Claiming a starting territory creates the normal world and passes the profile into the existing player/Demon Lord state. The normal world screen appears after world creation as it does today.
6. The created player record must carry the chosen character name, gender/sex, and selected starting skill. The selected skill is the one starting active skill; the other nine remain choices only.
7. The dungeon **Stats** page must visibly show the character's name, gender, and starting skill. Do not add a separate, unsaved profile display.
8. Keep the existing Chaos faction, Demon Lord initialization, race-selection-at-level-3 rules, map territory claiming, save/load flow, and all unrelated gameplay behavior unchanged.
9. Existing saves without these new identity fields remain loadable. No save-format/schema version bump or destructive migration. The new fields must persist in the existing saved player state.
10. Back navigation from territory selection to character creation preserves the current choices. Back navigation from character creation to faction selection remains available.

### Implementation requirements

- Add a character-creation screen in `index.html`, positioned between faction selection and the current starting-territory `setup` screen.
- Load the ten skill choices from the current `GameSkillCatalogue` entry for class name `Aura Knight` with rank `S`; use its `active` collection as the single source of truth. Fail visibly rather than silently substitute a different class/rank/list if the expected pool is unavailable or does not contain exactly ten active skills.
- Render the skill choices with their actual catalogue names and descriptions and allow exactly one selection.
- Validate gender, trimmed name, and selected skill before continuing. Continue remains disabled until all required fields are valid.
- Retain the selected profile across the starting-territory setup and attach it to the new world state so it is saved with the normal game data.
- Extend the existing `dungeon-init` message/start payload and `GameEngine.createInitialState(start)` compatibly so new games receive the chosen player name, sex, and one selected Aura Knight active skill. Validate the skill against the S-rank Aura Knight active pool in the loaded skill catalogue; store the full skill definition in the player's active-skill record, not only its display label.
- Add an identity/starting-skill card to the dungeon Stats page using the actual `state.player` fields. Keep the display correct after state reload.
- Preserve defaults for legacy or direct engine-created test states when no profile is provided.
- Add focused regression tests for skill-pool sourcing/eligibility, required fields and profile propagation, player-state values, Stats-page rendering/field use, and legacy initialization. Do not modify save schema/version.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`. Update `DESIGN_DECISIONS.md` only if implementation reveals a confirmed lasting rule beyond this temporary skill-pool placeholder.

### Acceptance criteria

- Selecting Chaos opens character creation before the starting-territory map; other unavailable factions remain unavailable.
- No gender is preselected, and the player cannot continue without choosing Male or Female.
- The player cannot continue with a blank/whitespace-only name; the saved name is trimmed.
- Exactly ten starting skill options appear, each sourced from the S-rank Aura Knight active-skill pool with the real name/description; no passives, ultimates, or wrong-rank skills appear.
- Exactly one active skill is committed to the new player record; only the selected skill is granted.
- Backing out of territory selection retains the name, gender, and skill selection.
- After claiming a territory and opening the game, the dungeon engine's player state contains the selected name, sex, and active skill definition.
- The dungeon Stats page shows the same name, gender, and selected active skill.
- Saving/reloading preserves all three values. Legacy saves and direct engine initialization without a profile still work.
- No unrelated faction, map-generation, combat, race, or save-version behavior changes.

### Expected files

- `index.html` — character-creation UI, catalogue-driven ten-skill options, validation, flow/navigation, and profile transfer/persistence.
- `engine.js` — optional profile application during initial player-state creation with legacy-safe defaults.
- `dev.html` — dungeon Stats page identity/starting-skill display and initialization integration if needed.
- `tests/player-character-creation.test.cjs` — profile validation/skill-source/initialization and persistence regressions.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — durable requirements and completion record.

### Implementation completed

- Added the Chaos character-creation screen between faction selection and starting-territory selection. It requires a trimmed name, an explicit Male/Female selection, and one radio-selected skill.
- The screen awaits the dungeon iframe's loaded class catalogue and reads exactly ten active skills from the single S-rank `Aura Knight` roster. It renders each catalogue name and description and shows an error rather than substituting a different pool if the expected roster is unavailable.
- The selected identity is retained through territory selection, copied into the parent game state, and sent with the existing `dungeon-init` start payload.
- `GameEngine.createInitialState(start)` validates the submitted name, gender, class pool and skill ID. It stores both gender/sex aliases, the selected skill ID, the full skill definition, and exactly that one full definition in `player.activeSkills`.
- The dungeon Stats page now reads and displays character name, gender and starting skill from the actual player state. The existing save serializer persists these player fields without a schema/version change; old/directly initialized states retain safe defaults.
- Added six focused tests covering the shipped Aura Knight pool, successful initialization, save/load persistence, invalid input, legacy initialization, and integration of the UI/stat fields.

**Files changed:** `index.html`, `engine.js`, `dev.html`, `tests/player-character-creation.test.cjs`, `.github/workflows/tactical-skill-ai.yml`, and `SYSTEMS.md`.

**Implementation commits:** requirements-first `9e91f1aa1c9801055af87d95cb6b92736eb21f15`; character-creation UI `22232b907d379385a3d357a623d73c08e2f5278f`; initial player-state integration `2c6db5b7dba0ca2bcc1e804cb857aea9e69912dc`; Stats page `94992de40f814151193b4487a27e3eced833c124`; exact class-pool validation `f30bcc0b2726ac2b0e7fa7047dedc1bb5f90b3d4`, `64f283ec57b7f4d5cb0b7fc2d83275f1447eb90c`; tests and CI inclusion `b5ce856bca2509d1093517d32aed94b2519ec3af`, `458449d90563794bc7de8a35bcbd3e65993c13ae`; gameplay documentation `e8b6b461369faa0fe6c1e5963872051faeaa8cdf`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1157](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52004405358): syntax checks passed; **370 tests, 368 passed, 2 failed**. All six new character-creation tests passed, including the actual compressed class catalogue and save/load round trip.
- The two failing assertions are the existing intelligence-market currency-transfer and expired-quote tests, not touched by this change. The same two failures are recorded as pre-existing in the prior implementation baseline (run #1099 in the preceding log entries).
- No save schema/version change.

---

## Current task: Allow up to three concurrent Demon Lord world parties

**Status:** Implemented; all three-party, player lifecycle, rival split-group, legacy-upgrade, and party-specific battle-roster regressions pass. The configured suite retains two unrelated intelligence-market failures also present on the pre-change baseline.  
**Date:** 2026-12-26  
**Task type:** Concurrent player and autonomous rival Demon Lord expedition slots, independent party routing, and non-overlapping Vassal group allocation.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `ed53c23da51954077a860f56ba5635eccebba860`.  
**Verified pre-code files:** `IMPLEMENTATION_SPEC.md` = `df6421376c459b5cb4865370365e94829acd7d38`; `IMPLEMENTATION_LOG.md` = `def87ff223e80b3e7d955600b177c888d4e499a8`; `SYSTEMS.md` = `c22c4e893f3d12588fdde4f976563b7f791c3732`; `index.html` = `7b863612210803aa526de2520bb2dcf4bf5300cd`; `rival-runner.js` = `0d6498631f2ff5e635e10d367b76d7bb93d43fe0`; `world-expeditions.js` = `5ec99e756d5f11e9f776b4a1026984b9e4a04702`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`; `tests/world-expeditions.test.cjs` = `55176a2f9e8d8963bd53ebcd64b25bd2134d391d`; `tests/world-raid-scheduler.test.cjs` = `9da54fc229f78fb78b411539e14e29b4f97dec6d`; `tests/rival-world-raid-integration.test.cjs` = `73529027c21eea5eebef7b5ab350f24d0859e2b0`.  
**Pre-code rule:** Commit and read back this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Each Demon Lord may have **up to three world parties deployed concurrently**. Three is a hard maximum per Demon Lord, not a global world-wide limit.
2. This extends both the player-controlled Demon Lord and autonomous rival Demon Lords.
3. A party slot is occupied while its expedition is travelling, engaged in an encounter / awaiting tactical resolution, or stationed at its destination after arrival. Arriving does not automatically free a slot: a party stationed away from home can defend/hold that territory and counts as deployed.
4. A player party frees its slot after it returns to the Demon Lord's home territory (including a completed recall). The player may redirect/redeploy one of its own existing deployed parties without consuming a fourth slot.
5. Autonomous rival parties may be re-tasked through their existing party slot after that party's current operation is resolved and its existing destination cooldown permits a new order. Re-tasking the same slot replaces/archives its previous expedition; it does not create an extra party.
6. Each concurrent party must have its own non-overlapping member roster. No Vassal, attached stack, or Demon Lord may be present in two simultaneously deployed parties.
7. When a rival has enough eligible Vassals, its AI should distribute Vassals and their attached stacks across up to three independent parties and dispatch them to distinct known target territories. Each Vassal and its attached stack stay together. A Demon Lord who is eligible to march at level 10+ may be assigned to only one of the three groups. Under level 10 the Lord remains home. The existing escort rule remains: a regular unit only marches with its own included Vassal, one attached stack maximum per Vassal, and the Demon Lord is not an escort.
8. Do not create empty/invalid parties. If there are fewer than three usable group rosters or target territories, send only the number of valid parties available.
9. Existing saves with one active player expedition or one active rival expedition must continue to load as a single occupied slot; do not duplicate its current roster into newly created parties.

### Implementation requirements

- Add one shared maximum of `3` party deployments per Demon Lord and enforce it centrally when player or rival world expeditions are created, so bypassing a UI/scheduler path cannot exceed the cap.
- Treat a deployment as occupied while expedition status is `in_transit`, `encounter`, or `arrived`, except an expedition whose mission status is `returned` (or one archived/cancelled/failed/wiped). Preserve old player and rival expedition records; no save-format bump or destructive migration.
- Extend `world-expeditions.js` so player expeditions are indexed by the configured raid-party ID, multiple player expeditions can move in parallel, and per-expedition movement receives that expedition's own member roster. Keep `playerActiveId` and no-party-argument APIs as a backward-compatible legacy fallback.
- Support dispatch, redirect, recall, selected-party state, map markers/routes, and UI display for up to three independent player parties. Party membership remains locked while that particular party is deployed, and a returned party may be dispatched again.
- Persist player `raidPartyId` and Demon Lord identity on each expedition. When a player party returns home, mark its mission status `returned` so its deployment slot is released. Keep encounter handling independent per expedition.
- For autonomous rivals, persist up to three party-slot roster assignments in the scheduler actor record and preserve these scheduler-owned assignments during cohort actor refreshes. Legacy active expedition records without an explicit slot/member roster must remain a single legacy slot and must not be duplicated.
- Split each rival's available march roster into at most three non-overlapping groups. Keep each Vassal together with its one attached stack; assign the Demon Lord to only one group when level 10+; do not put unattached units or proxy duplicates into any group. Assign newly eligible Vassals/attached stacks to an available/least-loaded slot without duplicating active members.
- Rival dispatch must count current deployed expeditions per Lord, reuse a ready existing slot only after its operation and cooldown permit, and never dispatch a fourth slot. If enough groups/targets are ready, it may dispatch up to three parties for one Lord in the same scheduler pass. Each group must target a distinct eligible known territory while other parties are deployed there.
- Tactical hydration and autoresolution must use only the member IDs assigned to that particular rival expedition, not the rival's entire combined roster. Battle outcomes must merge the changed party members back into the full persistent rival simulation without overwriting updates from other parties resolved in the same day.
- Only update the Demon Lord's world position when the Demon Lord himself was in that expedition; a Vassal-only party must not move the at-home Demon Lord.
- Render the deployed-party count (`0/3` through `3/3`) and show each player party's own status/route. A full cap disables only creation of a new party deployment; a current party may still be redirected or recalled.
- Update `SYSTEMS.md`, this specification, and `IMPLEMENTATION_LOG.md`. No save schema/version change.

### Acceptance criteria

- A player can deploy three different raid parties concurrently; a fourth distinct deployment is rejected. A single party can be redirected without increasing the active count.
- A player party in transit, encounter, or stationed after arrival counts toward the cap. Completing its return home releases exactly one slot; it can then be deployed again.
- Daily player movement advances every in-transit player expedition using that expedition's own saved member IDs and current member stats, not the currently selected party's roster.
- Existing single-player-expedition saves remain readable and are treated as occupying one slot.
- An autonomous rival with eight eligible Vassals and eight distinct attached stacks can dispatch three non-overlapping parties. All 16 Vassal/stack members appear exactly once across the deployed groups; no group sends a stack without its own Vassal.
- At level 9 no party contains the Demon Lord. At level 10+ the Demon Lord appears in exactly one party and never appears in a second party.
- When three groups dispatch, they use three distinct eligible targets; no fourth party slot is created. If fewer valid targets/groups exist, only those are dispatched.
- Tactical battle resolution for one rival party receives only that party's assigned roster. Its results merge back without discarding the other groups' saved progression/HP.
- Resolving a Vassal-only raid does not move the Demon Lord's own location. Reusing a party slot archives/replaces only that party's previous expedition.
- Home-defense composition, Vassal escort rules, arrived deployment visibility, and existing cooldown behavior remain valid. No save-format migration or version bump.

### Expected files

- `world-expeditions.js` — deployment counting/cap enforcement, multi-player expedition indexing, movement, recall and return handling.
- `index.html` — independent player party lookup, member snapshot/movement bridge, cap/status UI, and multi-route map overlay.
- `world-raid-scheduler.js` — persistent three-slot rival allocation, non-overlapping group dispatch, target reservation, filtered tactical rosters, and Demon Lord position handling.
- `rival-runner.js` — preserve scheduler-owned party-slot assignments during cohort actor refreshes.
- `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/rival-world-raid-integration.test.cjs` — cap, lifecycle, independent movement, legacy compatibility, split-group and tactical roster tests.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` — durable rule and verification record.

### Implementation completed

- Added the shared `MAX_DEMON_LORD_PARTIES = 3` cap in `world-expeditions.js`. It is checked inside both player and NPC dispatch functions, so direct callers cannot exceed three concurrent deployments for the same Demon Lord. Expeditions in transit, in an encounter, or arrived/stationed count; only returned/archived records release capacity.
- Player expeditions now carry a stable `raidPartyId`, Demon Lord identity, and saved member IDs. The player API supports up to three independent records, party-specific redirect/recall/redeployment, and daily movement for every travelling player party using that expedition's own roster. A return-to-home route records `missionStatus: returned`; old saves already stationed at home normalize to returned without a version bump.
- Prevented the same member from being deployed in two parties for a single Demon Lord. This is centrally enforced for both player and rival dispatch. A party can be redirected/re-tasked within its existing slot without consuming another slot.
- Updated the player UI to show deployed count out of three, per-party deployed status, and every active route. Selecting or creating another party remains possible while a different party is deployed; deployed party membership is locked until return. A full deployment cap disables a new deployment but not a redirect/recall.
- Rival scheduler actors now persist three party-slot assignments. Eligible Vassals and their one attached living stack are distributed across up to three non-overlapping parties. The Demon Lord appears in only slot 1 when level 10+; a lower-level Lord remains home. Empty squads are not dispatched, and each squad receives a distinct known target territory.
- Rival slot reuse waits for its own operation and arrival cooldown. Re-tasking archives/replaces only that slot's previous expedition. Existing legacy single-party rivals keep their original full roster in one occupied slot until its operation/cooldown finishes; then that legacy record is archived and the roster is repartitioned into three slots.
- Rival tactical hydration now filters members by the individual expedition's saved IDs. Results from multiple parties resolving in the same day merge back into the full actor/simulation, and a Vassal-only expedition does not change the Demon Lord's position. Party assignment metadata survives cohort actor refresh and compact profile summaries.
- Updated page and Worker cache versions for the changed expedition, scheduler, and runner scripts. Home defense and the previous Vassal escort/level-10 rules remain intact.

**Files changed:** `world-expeditions.js`, `world-raid-scheduler.js`, `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key commits:** requirements-first `d5922849e6b54d4ad05c8886be3e51235db07da1`; shared three-slot/parallel expedition support `8a6a4b6e4d12ef4fb00192969fd9c6d4de1b77fb`; rival party allocation/dispatch `839125f08f05ac573a4f96dd7c31250e7a99eec0`; runner assignment preservation `515c7ae822c62f528fe420f58b2e80d0662ff4c3`; player UI and tactical profile integration `76bd221ccb5605fffe4dd9bfcccaa4ffc4f1e7ce`; central non-overlap guard `9842568177c46655f1b247cfbee6fbc72a9eff7c`; legacy-slot handling `42044ef413b194981bd6bfd646b0b2a46b4e9f79`, `a92d747242a5e917420725d0f91e3cd68a9c9e1a`; party-specific rival battle regression `2c7e83711055ca246615c7924d3d4e0ae1adbcaa`; three-squad dispatch regressions `e92a6ee3c3bd17af8cb7d7049162c8b62f54a0dd`, `f5471ec55145225df77b0ad4899d16c499d2d748`; final player selector/cache updates `df354a3319046321c5427a28666fcfd476e0bc8d`, `6388a6ff7ae585ccda9d15c682eefbc22a528efa`; system documentation `8cbbd093f7f18ebb9aa7ef10e0509ed4c7198c3f`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1146](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003396540), on final `main` head `47cd9e4ba1dc85d3d99d473053593aff2a5c2345`: JavaScript syntax checks passed; the full suite reported **362 passed, 2 failed** (364 total).
- All new deployment-cap, independent player movement/recall, three-group rival dispatch, non-overlap, distinct-target, party-specific battle hydration, Demon Lord single-party placement, and legacy rival-upgrade tests passed.
- The two failures are unrelated intelligence-trading assertions (currency balance and stale-quote validation). Both were already failing on the pre-change baseline in [run #1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840), and neither touches this task's changed files or behavior.
- GitHub Pages deployment [run #2215](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003395602) succeeded for the same final `main` head.
- No save-format/version bump or destructive migration was made.

---

## Current task: Remove Vassal-count cap assumptions and require Vassal escort pairing

**Status:** Implemented; all new march regressions and JavaScript syntax checks passed. The full configured suite has two unrelated failures also present on the pre-change baseline.  
**Date:** 2026-12-26  
**Task type:** Correct outgoing world-march party composition and player party-selection validation.  
**Requirements source:** User clarification in the current conversation.  
**Verified pre-code main commit:** `2f31d22c160a924852858c7f974a9838ca80bd32`.  
**Verified pre-code file blobs:** `rival-runner.js` = `0b83c88d65d1eb9d8ea082bf0e8887cbc50de5e1`; `index.html` = `22084cb28afdeae691e47fa1970294142773982e`; `tests/rival-world-raid-integration.test.cjs` = `b2d4eef7ef26ee46049bf24409c62e4ec4d221a6`; `SYSTEMS.md` = `f919b94bef1be5c1d97ef3e8a90bbede0d39c1fa`; `IMPLEMENTATION_LOG.md` = `fa086584993a573156eaf244779394dc361f8fa0`; this specification = `183a1b3719731fecfcc8869ae6f6deabeee9acc9`.  
**Pre-code rule:** Commit this requirements record and verify its contents before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. **There is no five-Vassal cap.** Any number of eligible Vassals may join an outgoing raid, subject only to their individual availability and the existing broader game rules. References to five Vassals in earlier implementation notes/tests were examples, not a maximum.
2. Below Demon Lord level 10, the Demon Lord stays home, but eligible Vassals may still march. At level 10 or higher, the Demon Lord may march **alongside** eligible Vassals.
3. A regular monster unit/stack may march only as the one attached stack of a Vassal who is also included in that same party. An attached stack cannot march by itself, cannot count the Demon Lord as its escort, and cannot be assigned to the Demon Lord.
4. The party may never contain more regular attached stacks than Vassals. Each included Vassal can contribute at most one attached regular stack. A Vassal without an attached stack may still march.
5. The same rules apply to player-controlled and autonomous rival Demon Lords. Home defense remains unrestricted, and an expedition already in transit/encounter retains its saved departure roster.

### Implementation requirements

- Keep the shared persistent-record march projection uncapped by a hard-coded Vassal count. All eligible Vassals must be included, with at most one distinct living attached stack per Vassal.
- Add a reusable party-selection filter that retains an attached stack only when its `attachedVassalId` belongs to a Vassal member selected in that same party. A Demon Lord member never satisfies that escort requirement.
- Apply the filter both when calculating the player's new march roster (the authoritative dispatch/redirect-after-arrival gate) and when sanitizing/rendering saved party selections.
- In the party selector, an attached stack is selectable only after its matching Vassal is in the current party. Removing a Vassal removes that Vassal's attached stack from the current party. Vassals can be selected in any quantity; do not add a five-member or five-Vassal limit.
- Preserve the saved member IDs of a player expedition that is already in transit or in an encounter. Do not change home-defense composition or battle outcome writeback.
- Add regression coverage for more than five Vassals and for invalid selections where a stack is selected without its matching Vassal, including a party containing the Demon Lord but no eligible Vassal escort.
- Update `SYSTEMS.md`, this specification, and `IMPLEMENTATION_LOG.md`. Bump the page and Worker cache identifiers for the shared runner change. No save-format or schema migration.

### Implementation completed

- Confirmed the shared persistent-record projection already iterates every eligible Vassal; it has no five-Vassal cap. Added explicit coverage with eight Vassals and eight distinct attached stacks: 16 members below level 10, and 17 at level 10+ including the Demon Lord once.
- Added `filterRivalDemonLordMarchPartyMembers()` to the shared runner. A selected regular stack remains in a party only when its exact owning Vassal is also selected in that same party. A Demon Lord is never treated as an escort. The filter rejects regular units without an attached Vassal and ensures selected regular stacks cannot outnumber selected Vassals.
- Applied the filter to the player's new dispatch roster and saved party selections. The party selector disables an attached stack until its matching Vassal is selected; removing the Vassal also removes its attached stack. Older invalid saved selections are sanitized before dispatch.
- Expanded the autonomous scheduler integration regression to eight Vassals and verified that all 16 Vassal/stack members are dispatched. Existing level-10 behavior, home defense, and preservation of already-departed player rosters remain unchanged.
- Updated the system rule and bumped the page/Worker runner cache key to `rival-world-raid-registration-20261226-9`. No save-format/schema change.

**Files changed:** `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key commits:** requirements-first `b2c9ffd0a8661c6886fe74c7819707a475402b59`; shared party filter `a293fd8d4cd2fc9f1bdf2d55c04ff17bac70ffe6`; player selector/dispatch gate and page cache `3fdc1c26c23238a02bad3b026ad643a5e7c51395`; Worker cache `4b1ae0b6692945334d9418e6a6160e5d9ef2a06c`; march regressions `5a6a35d9e1f54f74d950b9bd8541cdc1bc47bf67`, `039555825e92166b5d182690e5d835e9a94d93c2`; eight-Vassal scheduler-dispatch regression `86bfcee360b97e0e78e4085d247ad936826ffaca`; system documentation `0762d84d402365878b302576833ec9e5a037df26`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1107](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52001114664), source/test head `039555825e92166b5d182690e5d835e9a94d93c2`: JavaScript syntax checks passed; the new no-cap, same-party-escort, and eight-Vassal autonomous-dispatch regressions all passed.
- Full suite: **348 passed, 2 failed** (350 total). Both failures are in unrelated intelligence-market tests: the one-off purchase/sale currency-balance expectation and the stale-dossier quote error expectation. The same two tests fail on the pre-change baseline `2f31d22c160a924852858c7f974a9838ca80bd32`, verified by Actions run [#1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840); they are not regressions from this march change.

### Acceptance criteria

- Eight eligible Vassals with eight distinct attached living stacks produce 16 march members below level 10, and 17 at level 10+ (with the Demon Lord included exactly once).
- No fixed Vassal-count cap is present.
- Selecting the Demon Lord plus a regular stack but not that stack's Vassal excludes the regular stack.
- Selecting a Vassal and its attached stack retains both; selecting multiple Vassals and only some of their attached stacks is allowed.
- Removing a Vassal from a selected party also removes its attached stack; a party's selected regular-stack count never exceeds its selected Vassal count.
- A Vassal's attached stack is never treated as attached to the Demon Lord.
- Player and rival outgoing rosters obey the same rules; home defenders and already-departed player expeditions remain unchanged.

### Expected files

- `rival-runner.js` — shared party-selection filter and test export.
- `index.html` — escort-aware saved-party sanitization, UI selection gating, and dispatch roster filtering.
- `tests/rival-world-raid-integration.test.cjs` — no-cap and same-party escort pairing regressions.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` — rule and implementation record.
- Page/Worker references to `rival-runner.js` — cache-version bump.

---

## Current task: Enforce Demon Lord personal-march and Vassal-escort limits for all world raids

**Status:** Implemented and CI-verified for player-controlled and autonomous rival world raids.  
**Date:** 2026-12-26  
**Task type:** Player and autonomous rival Demon Lord world raid party composition and territory-exit eligibility.  
**Requirements source:** User clarification in “Integration Fixes 2”, extended to player-controlled world-map dispatch by the user's follow-up.  
**Verified pre-code baseline for this player-march extension:** `98881a8b1139a854ed3c58ed22e89d3370559fcf` (“Add intelligence transfer, supplier billing, and pricing logic”).  
**Verified pre-code files for player-march extension:** `index.html` = `79183cbd3dee33eeca6a7896780bcd33d11c8e8e`; `rival-runner.js` = `430419c8f3e3890ce013c14fa56913f5f9b5c024`; `engine.js` = `868570292b97eefeb64c86ff356c4546298c917e`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`.  
**Pre-code rule:** This task record is committed and read back before any gameplay/source-code edits.

### Repository-verified current behavior and gaps

- `buildRivalDemonLordWorldRaidActor()` currently puts the Demon Lord in every outgoing roster regardless of level and treats all living `lord.armies.stacks` as eligible to march.
- It currently does not project the persistent `lord.vassals` as separate Vassal leaders. Instead, it includes Vassal proxy units from `armies.stacks`, which conflates the Vassal character with a unit stack.
- It labels any stack having `vassalId` or `vassal` as a Vassal and includes all ordinary summoned stacks even when they are not attached to a Vassal.
- The battle-profile bridge's `buildRivalDemonLordRaidRoster()` repeats the same unrestricted composition when loading an attacker for tactical resolution.
- Engine Vassal records persist `stackUnitId` and `stackGroupId`; attached monster stacks expose `vassalIds` and/or `vassalLeaderId`. Each Vassal also has an in-simulation proxy unit keyed by `vassalId`; that proxy is the Vassal's combat representation and must not be counted as an additional attached monster stack.
- The raid-profile result bridge must apply a separately represented Vassal's combat result to both its persistent `sim.vassals` record and its corresponding Vassal proxy in `sim.units`, while applying attached-stack outcomes to the real underlying stack.

### Confirmed behavior — USER-SPECIFIED

1. A Demon Lord must be **level 10 or higher** to personally leave its home territory and march with an outgoing world raid. Below level 10 the Demon Lord stays behind. This applies to both the player-controlled Demon Lord's new world-map dispatch and autonomous rival Demon Lords.
2. Other units may leave the territory only when they are a Vassal or the single monster stack attached to a Vassal. Ordinary unassigned summoned stacks stay in the territory and must not be included in an outgoing raid.
3. Each Vassal may contribute at most one attached monster stack to the outgoing army. Five Vassals therefore contribute at most five Vassal characters and five attached unit stacks.
4. At level 10+, the Demon Lord may personally join the march as one additional party member. The expected maximum example for five Vassals is **1 Demon Lord + 5 Vassals + 5 attached unit stacks**. Below level 10 it is **5 Vassals + 5 attached unit stacks**, with the Demon Lord remaining at home.
5. A Vassal without an eligible attached monster stack may still march as a Vassal. Dead/unavailable Vassals and dead/unavailable attached stacks do not travel.
6. These are outgoing-territory/world-map march limits for both the player-controlled Demon Lord and autonomous rivals. A Demon Lord defending its own territory/dungeon may still use its full local defenders at any level.

### Integration requirements

- Build one shared, deterministic outgoing-march roster from the persistent record:
  - Include the Demon Lord only when its level is at least 10 and it is alive/available.
  - Include each eligible living Vassal as one separate Vassal party member.
  - For each Vassal, include at most its one explicitly attached, living non-Vassal monster stack. Resolve the stack using the Vassal's `stackUnitId`; use unambiguous Vassal ownership metadata only as a legacy fallback. Deduplicate stack IDs so a physical stack cannot be counted twice.
  - Never include Vassal proxy units as separate monster stacks.
  - Never include ordinary summoned stacks that are not attached to an eligible Vassal.
- Use the exact same outgoing-march eligibility and roster composition for initial scheduler registration, post-cohort actor refreshes, legacy-save backfill, and the attacker roster loaded by the tactical raid bridge. Do not allow the bridge to reintroduce excluded members when the raid reaches battle resolution.
- Apply the same shared projection to the player-controlled Demon Lord's initial world-map dispatch and party roster selection. The player cannot newly select the Lord below level 10, an unattached ordinary summoned stack, or a Vassal proxy as a separate stack; eligible Vassals and their one attached stacks remain selectable.
- Do not retroactively remove members from a player expedition already in transit or in an encounter. Its saved departure roster remains stable through the current journey; re-check restrictions when a new dispatch, redirect after arrival, or re-formed party is issued.
- Keep defending rosters distinct from marching rosters. When a rival is defending its own territory/dungeon, preserve the existing local defense roster behavior, including its home Demon Lord and local units.
- On battle result persistence, update the Vassal character record and its corresponding Vassal proxy coherently; update the attached monster stack by its real unit ID. Do not write a Vassal's status enum directly as a unit status or vice versa. Keep the existing authoritative unified Demon Lord database.
- Preserve existing scheduler cooldowns, territory position, expedition locks, battle/tactical mechanics, XP, Veterancy, and save format. Do not delete or alter home garrison units merely because they are omitted from an outgoing march.

### Explicit exclusions

- Do not prevent Vassals from leaving when the Demon Lord is below level 10; the level-10 restriction applies only to the Demon Lord personally.
- Do not require every Vassal to have an attached stack; a Vassal can march alone.
- Do not allow one Vassal to bring multiple attached stacks or allow ordinary non-Vassal units to march without Vassal association.
- Do not alter defender composition for an attack against the rival's own territory.
- Do not apply departure restrictions to home-defense rosters or retroactively rewrite a player expedition's saved member roster after it has left home. This task does not alter unrelated player dungeon combat rules.
- Do not change existing target selection, raid scheduling/cooldowns, dispatch limits, route/travel rules, or combat resolution rules except to enforce this roster eligibility.

### Files expected to change

- `rival-runner.js` — shared persistent-record outgoing-march roster builder and scheduler actor projection.
- `index.html` — use the same restricted roster for rival attackers and new player-controlled dispatches; keep in-progress player expedition rosters stable; retain full local defender roster; disable invalid party-selection options; correctly synchronize Vassal and proxy battle outcomes.
- `tests/rival-world-raid-integration.test.cjs` — level threshold, Vassal/stack composition, proxy exclusion, unassigned-unit exclusion, and one-stack-per-Vassal tests.
- `tests/world-raid-scheduler.test.cjs` — outgoing roster passed through existing rival dispatch and defender behavior unaffected.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md` — requirements, results, commits, and CI verification.
- `SYSTEMS.md` — record the confirmed long-term territory-exit rule and Vassal stack attachment cap.

### Implementation completed

- Added the shared `buildRivalDemonLordRaidMembers()` projection to `rival-runner.js`. For outgoing marches it includes the Demon Lord only at level 10+, then each living/available Vassal and at most the one exact attached non-Vassal stack for that Vassal. It excludes Vassal proxy units and ordinary unattached home-garrison stacks.
- The shared projection preserves the Vassal's own identity separately from its attached stack. A Vassal can march without a stack. Exact `stackUnitId` wins; legacy ownership metadata is used only when it uniquely identifies an attached stack, and duplicate stack IDs cannot be counted twice.
- Scheduler actor registration, saved-cohort refreshes, and existing-save backfill use the same outgoing-march projection.
- The battle bridge now explicitly distinguishes a rival marching as an attacker from a rival defending its home dungeon. Attacker hydration uses the restricted march roster; defender hydration receives a private full local-garrison roster without overwriting the scheduler actor's outgoing roster.
- Battle results synchronize separately to the Demon Lord record, persistent Vassal record, Vassal proxy unit, and attached monster stack. The Demon Lord's own captured/dead status is retained. Home-garrison units remain in the authoritative unified record even when excluded from a march.
- Applied the same roster builder to the player-controlled new world-map dispatch and raid-party selector. The player cannot form a new march with the Demon Lord below level 10 or select unattached summons/proxy units as extra stacks. A current in-transit/encounter expedition keeps its saved member roster until the trip resolves.
- Updated the system documentation with the confirmed departure and escort rules. Raid target/cooldown policy, travel rules, home defense, save schema, and save-format version remain unchanged.

**Files changed:** `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key implementation commits:** rival requirements-first `e7013c6445b575855b95c006f3ce1dbeee83382e`; shared outgoing roster `910cb33ac4e6e390fe875a5addf11e0854dc6214`, `9dfb29839110f5e25c78d0c16c7def6dd6f88950`; attacker/defender bridge `948c8e4314758e4abdee459547a86f5fa84c0ae4`; Vassal battle write-back `260b08a5208c02bf7f35d8e6a64a23ef09f009b4`, `a316e1d537d97ca71e93bbd34d3fe41fdd40b8e7`; composition and rival-dispatch regressions `ee1682f93732010c4273e5081f1668c492e44793`, `035070693b5eba9c0a0e622b535c1d098021eb82`, `ca57cd4169b976d499dab5c10c20f40732c9ba46`; captured-status correction `68cd38c2ae4f99f71a88af925cad6e119b88b855`; player-march spec extension `452e0d034e962832a3cda9f761c39e00c590decf`; player-march implementation `3c0adbd1eeaa9129e89aa4d96c13147b1098561f`, injured-Vassal eligibility `29c03c2680d8b31f4591e9199710e3e4f6d91e6a`; player regression `e0ad8e2f03a8d63b7b76254d3f9c05fe1918965a`; SYSTEMS documentation `420f2223ac014268244be3198efc8fcf3ca0bdba`; final tested source/cache head `faa89a062c2fbb193ef82812fce1f77548a513a8`.

**Validation:** GitHub Actions [Tactical skill AI checks run #51997706281](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51997706281) succeeded on source/test head `faa89a062c2fbb193ef82812fce1f77548a513a8`. JavaScript syntax checks passed for `rival-runner.js`, `rival-worker.js`, and embedded `index.html`/`dev.html` scripts. The configured regression suite passed **340 tests, 0 failures**, including the player-controlled 5+5 and 1+5+5 composition checks.

### Acceptance criteria

- A level-9 rival's outgoing world-raid actor roster does not contain the Demon Lord.
- A level-10 rival's outgoing world-raid actor roster contains the Demon Lord exactly once.
- With five living/available Vassals and five distinct attached living stacks, the level-9 march roster contains exactly ten members (five Vassals plus five stacks); the level-10 roster contains exactly eleven (one Demon Lord, five Vassals, five stacks).
- Any unattached ordinary summons and every Vassal proxy are excluded from the outgoing roster.
- A Vassal contributes no more than one attached stack; shared stack references do not duplicate a physical stack.
- A Vassal without an attached stack remains eligible to march alone if alive/available.
- Fresh registration, batch refresh, legacy backfill, and attacker battle hydration all produce the same outgoing roster rule.
- A defender at home still has its Demon Lord and local garrison available regardless of the level-10 march threshold.
- A new player-controlled dispatch at level 9 or lower excludes the Demon Lord and all unattached ordinary stacks; at level 10+ it may include the Demon Lord, eligible Vassals, and their attached stacks.
- A player expedition already in transit or an encounter retains its saved roster, even if the Demon Lord's level changes during travel.
- Battle outcomes persist to the correct Vassal record, Vassal proxy, and attached unit stack.
- Existing configured CI regression suite passes. No save-format version change or destructive migration is introduced.

### Save and persistence impact

- No save schema/version change is planned. Use existing `lord.vassals`, `lord.armies.stacks`, `stackUnitId`, `stackGroupId`, `vassalIds`, and `vassalLeaderId` data.
- Excluded garrison members remain in the authoritative unified record; only their outgoing expedition projection is restricted. Existing player expedition member IDs are not rewritten; only newly dispatched or re-formed parties use the updated eligibility filter.

---

## Current task: Intelligence market and diplomatic intelligence agreements

**Status:** Implemented; direct engine harness and syntax validation passed. Configured GitHub Actions validation is being triggered from the final documentation update.  
**Date:** 2026-12-26  
**Task type:** Persistent intelligence transactions and time-limited diplomatic intelligence agreements.  
**Requirements source:** Current user instructions in this conversation.  
**Verified pre-code main commit:** `e7013c6445b575855b95c006f3ce1dbeee83382e` (`Record rival Demon Lord world-march limitations`).  
**Confirmed trade-flow clarification:** The ruler/country on the open Diplomacy screen is the buyer/seller counterparty; a separate target selector identifies which country/ruler or adventurer party the intelligence is about.  
**Pre-code documentation rule:** The requirements-first specification was committed and read back before gameplay/source-code edits. The clarification and implementation records follow the same documentation-first workflow.

### Repository-verified current behavior and integration points

- Intelligence is persisted under `state.world.intelligence`. The Demon Lord has `demonLord.reports` and dossiers for countries, parties, dungeons, guilds, and prisoners. Each ORDER country has its own report list and dossier store under `order.countries[countryId]`.
- `addDemonLordIntelReport()` and `addOrderIntelReport()` are the normal report-entry paths. Field operations and dungeon exploration populate reports/dossiers through the existing completion routines. The new systems must distribute copies of actual acquired reports/dossier facts; they must not synthesize facts or reveal data the source does not possess.
- The existing report model preserves source, turn/day, confidence, verification state, target type/ID, intelligence level, and individual fact confidence. The Knowledge-rank outcome helper uses F/E/D/C/B/A/S and existing dossier levels are 1–5.
- Country diplomacy is stored in `state.dungeonState.world.diplomacy`. Existing treaties, proposals, history, relationship scores, daily processing, and expiry are already implemented through `DIPLOMACY_TREATIES`, `applyDiplomacyAction()`, and `processDiplomacyTurn()`.
- Ruler relationships are directional Trust and Bond scores (0–100); Bond tiers are Acquaintance (0–19), Familiar (20–39), Friendly (40–59), Close (60–79), and Soul Bound (80–100). Existing treaty acceptance uses relationship scores and ruler traits. The new Intelligence Sharing Agreement requires a stricter relationship gate rather than the existing general treaty acceptance chance.
- Player currency is stored as `inventory.gold`, `inventory.silver`, and `inventory.copper`. Country intelligence operations currently use `intelTreasury` as their Zenny pool. The implementation will treat that existing Zenny pool as the country's gold balance (the same primary money denomination already paired with `inventory.gold`) and add separate country silver/copper balances initialized to zero. Coin types remain separate; no conversion rate or denomination exchange is introduced.
- Adventurer parties have persistent `renown`, `fame`, and `infamy`; party members and government leaders have Knowledge ranks and morality values. Country-level pricing can use its national leader's profile. Party pricing can use the party's profile and its members' observed Knowledge.
- `diplomacy-ui.js` is the player-facing diplomacy surface. It already renders known-country dossiers, known-party dossiers, active treaties, proposals, history, and diplomatic actions. The existing iframe action bridge returns results through `diplomacy-action-result`.
- The save pipeline serializes `world` as part of the existing state; the implementation should remain additive and should not bump the save format unless that proves strictly necessary and is separately approved.

### Confirmed behavior — USER-SPECIFIED

#### 1. Intelligence Sharing Agreement

- Add a distinct diplomatic deal named **Intelligence Sharing Agreement**.
- It is bilateral: both rulers share intelligence with each other.
- It has a default term of three in-game months, then expires and must be renewed through a new agreement. It does not renew automatically.
- There is no payment or other currency cost.
- Acceptance is determined by the relationship between the rulers. Only rulers who are very friendly / bonded should agree; all other rulers reject it. This must be a hard relationship eligibility rule, not a normal percentage chance that could allow an unfriendly ruler to accept.
- Sharing applies to intelligence acquired after the agreement begins ("going forward"); do not retroactively transfer the parties' pre-existing reports unless separately approved.
- Reports shared during the agreement retain original source, target, confidence, verification, turn/day, and fact-level metadata. Shared data must be deduplicated and must not overwrite a recipient's stronger or newer facts with weaker or older copies.

#### 2. Intelligence Supplier Agreement

- Add a separate diplomatic deal named **Intelligence Supplier Agreement**.
- It is one-way: the supplier/dealer gives the buyer all intelligence that the supplier acquires during the active three-month term.
- The buyer pays the supplier a recurring weekly amount in a selected currency: gold, silver, or copper.
- The supplier's Knowledge rank increases the price of the service.
- The agreement expires after three months and requires renewal; no automatic extension.
- Track the supplier, buyer, currency, weekly price, start day, next payment day, and expiry day persistently. Distribute only reports actually acquired by the supplier during the term.
- Supplier fees are billed in advance when the agreement is activated and then every seven days. A final partial week is prorated by the number of covered days and rounded up to one whole coin unit. A missed weekly payment ends the supplier agreement immediately with `payment_defaulted`; no further intel is delivered. The country's existing `intelTreasury` is its gold pool, with distinct silver/copper balances added at zero; no coin conversion occurs.

#### 3. One-off intelligence buying and selling

- Support one-off purchases and sales of intelligence about a selected **country/ruler** or **adventurer party**. The country whose Diplomacy screen is open is the counterparty (buyer or seller); the target whose dossier is being traded is a separate selector and may be a different country/ruler or party.
- Prices increase with higher supplier Knowledge rank and with the quality/amount of information being transferred, including dossier intelligence level and overall/fact confidence.
- Target notoriety increases the price: high renown and negative infamy make intelligence more expensive.
- Party intelligence should be cheapest for low-profile / nobody parties with little or no renown and infamy.
- Country intelligence should be cheapest for morally moderate rulers and cost more for rulers at either extreme (very good or very evil morality).
- A transaction transfers only the seller's currently acquired information about that selected target. It must not reveal hidden facts, create unsupported facts, or silently transfer information belonging to a different owner.
- Present a price quote before committing the purchase/sale and persist the completed transaction, amount, currency, target, buyer/seller, and transferred report/dossier references.

### Implementation requirements and constraints

- Reuse the existing diplomacy treaty/proposal/history/ticking pipeline. These are additional deal types, not a second diplomacy system.
- Use the in-game day clock for durations. Three months should be represented as a 90-day term unless the existing calendar exposes a more exact three-month calculation.
- Intelligence Sharing Agreement distribution is two-way and only for newly acquired intelligence while active. Intelligence Supplier Agreement distribution is one-way from the designated supplier to the designated buyer.
- Hook distribution into the actual report/dossier creation/update paths so Vassal field reports, prisoner interrogation reports, adventurer field reports, and other future reports follow the right active agreements without duplicating delivery.
- Keep a clear owner/source ID on shared or purchased copies. A recipient's ownership of a copy must not turn into a new source of truth or allow that copy to be resold as original intelligence without preserving provenance.
- Price calculations must expose a deterministic breakdown for supplier Knowledge rank, dossier level/confidence, target renown/infamy or ruler morality, and currency. Numeric base prices and weighting coefficients are not user-specified; keep them centralized and tunable rather than scattering arbitrary constants through UI and engine code.
- One-off transactions and supplier subscriptions need server/engine-side validation of target visibility, source dossier existence, currency, funds, agreement status, and duplicate/expired transactions. UI estimates are informational only; engine calculations are authoritative.
- Add the agreement controls, transaction quotes/commit actions, active term/payment information, and transaction history to the existing Diplomacy UI. Keep the current intelligence-limited display rules: unknown countries/parties must not appear just because a trade feature exists.
- Persist contracts, delivery cursors/IDs, payment state, transaction history, and shared/purchased copies under the existing world diplomacy/intelligence state without destructive migration.

### Explicit non-goals

- Do not introduce new report generation or make an intelligence buyer automatically learn facts that the seller never discovered.
- Do not expose the Demon Lord's entire global intelligence store to every country.
- Do not make Intelligence Sharing Agreement retroactive; it is a going-forward exchange.
- Do not convert currencies or redefine gold/silver/copper values without an explicit currency rule.
- Do not implement unrelated diplomacy, warfare, counterintelligence, misinformation, or intelligence-source recruitment mechanics as part of this task.

### Acceptance criteria

- An Intelligence Sharing Agreement is accepted only when both directional ruler-to-ruler Bond scores are at least 60 (the existing Close or Soul Bound tiers). Any lower score deterministically rejects it; there is no random acceptance roll.
- An accepted sharing agreement stores a three-month term, distributes both parties' newly acquired reports/dossier facts once, and stops distribution on expiry. A renewed agreement starts a new active term; old history remains.
- An Intelligence Supplier Agreement delivers the supplier's newly acquired reports/dossier facts to the buyer only, records the agreed weekly currency payment, bills on the weekly schedule, and stops after expiry.
- One-off purchase and sale quotes are target-specific for countries/rulers and parties; the same target's price rises with supplier Knowledge and stronger/more confident dossiers.
- Party target price increases with renown/infamy; an obscure party is the cheapest party target. Country target price increases toward either morality extreme; a morally moderate ruler is cheapest.
- Transactions fail safely for missing/unknown target, missing seller dossier, insufficient funds, invalid currency, duplicate transaction, or expired contract without partially transferring information or charging funds.
- Shared and purchased dossiers preserve provenance, report/fact confidence, verification, and timestamps; repeated delivery does not duplicate reports/facts or lower better recipient information.
- Reload/save preserves all agreements, expiration dates, payment schedules, delivery cursors, and completed transactions.
- Existing intelligence, diplomacy, save/load, and configured repository regression suites pass with no unrelated behavior regressions.


### Implementation completed

- Added `intelligence_sharing` and `intelligence_supplier` to the existing Diplomacy treaty system and routed new Demon Lord / ORDER reports through a common owner-aware delivery hook.
- Intelligence Sharing Agreement uses a hard mutual Bond threshold of 60, is free and two-way, applies only to newly recorded reports during its 90-day term, expires without auto-renewal, and retains the old treaty record when renewed.
- Intelligence Supplier Agreement supports either the country or Demon Lord as supplier. It pays the supplier's Knowledge-scaled weekly fee in the selected denomination, prepays the first period, bills every seven days, prorates the last partial period, and stops delivery on expiry or payment default.
- The supplier's weekly rate is locked at activation and is `10 + 10 × Knowledge rank index` (F=10 through S=70).
- Country intelligence treasury is used as the gold/Zenny account. Separate `intelSilver` and `intelCopper` accounts are initialized to zero. Player gold/silver/copper and country coin denominations remain separate; no conversion is performed.
- Added one-off target-specific quotes and purchases/sales. The selected Diplomacy country is the counterparty, and a separate target ID/type identifies the country/ruler or adventurer party whose dossier is being traded.
- Centralized the price model in `INTELLIGENCE_MARKET_PRICING`. The base price is 20, multiplied by supplier Knowledge, dossier level, average confidence, fact count, and target notoriety/morality modifiers. The UI quote now displays every multiplier.
- Quotes expire at the beginning of the next in-game day. Completion revalidates the counterparty, supplier rank, dossier signature, report IDs, full price breakdown, funds, and target. Buyers already holding the same or better complete bundle cannot buy it again.
- Report and dossier copies preserve canonical original report ID, immediate source report ID, original source owner, acquisition owner/day, and agreement/transaction references. Recipient dossier merges deduplicate facts and do not lower a better level, confidence, or update turn. A copy is not reissued to its original source.
- Added Diplomacy UI controls for agreement proposals, supplier direction/currency, one-off buy/sell direction, target selection, currency, quote review, confirmation, active contract terms, and recent transaction history.
- Updated `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and page cache versions. No save-format version change or destructive migration.

### Files changed

- `engine.js` — agreement definitions, relationship acceptance gate, report distribution, country denomination wallets, supplier payment schedules, price calculations, quotes, validation, transfers, provenance, and save-persisted market state.
- `diplomacy-ui.js` — agreement and market UI.
- `tests/intelligence-system.test.cjs` — sharing threshold/directions/non-retroactivity, supplier billing/default/expiry in both supplier directions, target-specific trades, price scaling, provenance/save-load, duplicate purchase prevention, stale quote validation, and next-day expiry.
- `index.html`, `dev.html` — cache-version refresh.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — system and implementation records.

### Implementation commits

- Requirements-first specification: `7c36f77b6a54c4befc7f157399191bc74905433d`.
- Engine agreement integration: `8a984c180da3de30e82f9eea5aff5da863934937`.
- Transfer, supplier billing, and pricing core: `98881a8b1139a854ed3c58ed22e89d3370559fcf`.
- Diplomacy UI integration: `91c6d41cf0c40a7822938968e74e89336405e5ca`.
- Regression tests and validation hardening include `bd1b6c8d1b37057cf91a87baad8e766c0b1834b2`, `a36af5b0f310f1b411d4aabcc4cb8ba5e83542a9`, `e30a613ec9a4a1554602cc79e40635eb046a3464`, `9a1a47e4e60c8f2b5da4cd8c5ffdc5156008cbf8`, `53a82044edcc4a19acc3f25e6b1c7519d136c91a`, `5be21decdedff29e2f33c0c6f2a4e2ce75d4bc77`, `e6f04e397acbcf2baeb36b66b4dcd59a0f0f9c4c`, `b008a3c9f40880ad28fac9d7fd930aca1224661a`, `c0ce31e166ffbcd889fedee5ad6c25e7`, and `822d38a664e713bbcfabfaa4fbbc3ea07d7080a2`.

### Validation

- JavaScript syntax checks passed for `engine.js`, `diplomacy-ui.js`, and the updated `tests/intelligence-system.test.cjs`.
- Embedded `index.html` and `dev.html` scripts passed syntax checks after cache-version updates.
- A direct V8 engine harness loaded the real engine and passed scenarios for the mutual Bond gate, bilateral report delivery, non-retroactivity, expiry/renewal, both supplier directions, weekly billing, payment default, one-off buy/sell, denomination separation, duplicate purchase rejection, Knowledge/morality/notoriety price scaling, one-day quote expiry, and save/load persistence.
- Full configured Node regression suite / GitHub Actions result: not yet available from the repository Actions result query; do not mark the task CI-verified until that run is confirmed.

### Confirmed implementation defaults — balance-tunable

- **One-off counterparty/target split:** The selected diplomacy country is the seller when buying and the buyer when selling. The target selector is independent and chooses a known country/ruler or a known adventurer party.
- **Sharing eligibility:** Both directional Bond scores must be at least 60 (Close or Soul Bound). Use the current relationship store; do not average directional values or introduce a probabilistic exception.
- **Country currency wallet:** Reuse `intelTreasury` as the country's gold/Zenny balance and add separate `intelSilver` and `intelCopper` balances defaulting to zero. Player coin balances remain `inventory.gold/silver/copper`. Never convert between denominations.
- **Supplier billing:** Bill the first week on activation, then in advance every seven days. Prorate a final partial week by covered days, rounded up to a whole unit. If the buyer cannot pay a due invoice, terminate the supplier agreement with `payment_defaulted` and stop future deliveries. No credit/debt is created.
- **Contract term:** 90 in-game days. The agreement expires at the end of its 90-day term; no bill or delivery occurs after expiry. The final charge covers only the remaining days.
- **Price balance:** Put all numeric price bases and multipliers in one exported `INTELLIGENCE_MARKET_PRICING` configuration object. Price increases monotonically with supplier Knowledge rank, dossier level, report/fact confidence, party renown/infamy magnitude, and absolute ruler morality distance from 50. Display the same engine-computed price breakdown in the UI quote and execution result. Chosen currency is a denomination selection only, not a conversion request.

These defaults resolve previously open implementation details without requiring a save-format migration.


---

## Current task: Connect persistent rival Demon Lords to autonomous world raid scheduling

**Status:** Implemented and CI-verified.  
**Date:** 2026-12-26  
**Task type:** Rival Demon Lord unified-database to world-raid-scheduler registration and roster synchronization.  
**Requirements source:** User request in “integration fixes 2”, section 4, and the supplied integration diagnosis.  
**Verified pre-code main commit:** `7216b67da5d7acf51721962f80bf569ab6acf654` (“Fix field intelligence report test lookup”).  
**Verified pre-code files:** `index.html` = `77d5d5e6005c34de8faf3cb0b1db50c9a4fbf5d7`; `rival-runner.js` = `be103e1735b1a458044197a1dda3f0ebc90faaf5`; `rival-worker.js` = `35e5a1bd87784c423584939ed03171c7eeb53780`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`; `demon-lord-simulation.js` = `622b1e75e24c7a75660388007518061284e4f952`; `engine.js` = `868570292b97eefeb64c86ff356c4546298c917e`.  
**Pre-code rule:** This requirements update must be committed and read back before editing gameplay/source code.

### Repository-verified current behavior

- `DemonLordSimulation.generateCohorts()` creates the persistent rival records and the cohort index.
- `initializeRivalDemonLordCohorts()` writes the generated records to the unified IndexedDB database, stores the index under `state.world.demonLordCohorts`, and starts cohort processing. It does not register those generated records with the world raid scheduler.
- `WorldRaidScheduler` maintains a separate `state.world.expeditions.scheduler.rivalDemonLords` actor list. `processRivalDemonLords()` only considers actors already in that list. Its registration API is `registerRivalDemonLord(world, actor)`; the page wrapper is `registerWorldRivalDemonLord(actor)`.
- `prepareRivalDemonLordRaidProfilesForDay()` loads unified database records only for already-ready rival raid battles or rival-owned dungeon defenses. It creates an actor object for the battle-profile context but does not register that actor with the scheduler.
- `rival-runner.js` persists each cohort batch through `io.saveRecords()`; its current `onBatchSaved` hook only discards cached simulation states. The same runner is used by the page and Web Worker.
- The raid-profile bridge already hydrates the actual persistent simulation and roster when a battle is ready. That behavior must remain the source of truth for tactical battle participants and outcomes.
- When a world raid changes a rival roster or kills/captures its Demon Lord, the battle bridge must refresh the already-registered scheduler actor from the newly saved unified record immediately. Do not leave a defeated actor marked active until its next cohort turn.

### Confirmed behavior — USER-SPECIFIED

1. Every generated persistent rival Demon Lord must automatically become an actor in the existing world raid scheduler. Do not leave registration as a manual helper-only operation.
2. A registered rival must be able to make its own autonomous raid decisions through the existing `processRivalDemonLords()` world scheduler path.
3. Scheduler actors must be backed by the real persistent Demon Lord records and their current unit/Vassal roster. Do not create a second authoritative Demon Lord or army database.
4. Existing raid-profile behavior remains: when a raid is ready to resolve, load the real unified database record, hydrate its actual simulation roster, run the battle, and persist the result back to that record.
5. Registration must happen for newly generated worlds and must also repair older saves whose unified Demon Lord database exists but whose scheduler actor list is empty or incomplete.

### Integration requirements

- Add one idempotent projection from a unified Demon Lord record to a lightweight world-raid actor: stable Lord ID, name, home territory, faction/country metadata, active/inactive status, living Demon Lord leader, and currently living unit/Vassal roster from the saved simulation/army record.
- After generated records have been committed to the unified database and the index is installed in world state, register every generated Lord with `registerWorldRivalDemonLord()`.
- A freshly generated Lord whose `scheduler.lastSimulatedGlobalTurn` is still zero must be present in the scheduler actor list but not yet eligible to launch a raid. Activate it after its first strategic cohort turn has been processed and its current roster has been saved. Dead, captured, absorbed, or otherwise unavailable records must not launch raids.
- Refresh the scheduler actor projection whenever a cohort batch is saved, not only at initial generation. This must work both when rival turns run on the page and when they run in `rival-worker.js`.
- Worker-to-page updates must send only the compact actor projections required by the scheduler, not full simulation saves or the full unified database records.
- When updating an existing scheduler actor, preserve scheduler-owned runtime fields such as `nextDecisionDay`, `knownDungeonIds`, and `currentExpeditionId`. Do not reset a raid cooldown or interrupt an in-flight expedition merely because the underlying army record was refreshed.
- For a loaded pre-integration save, identify missing Lord IDs from the cohort index and backfill only those missing scheduler actors by reading the unified database in bounded batches before the world raid scheduler processes the day. Repeated checks must not add duplicates or reload already-registered records.
- Keep the scheduler roster a derived operational snapshot only. The unified Demon Lord record and its simulation remain authoritative; battle-resolution hydration and persistence must continue to use that source.
- Preserve the existing target selection, expedition dispatch, daily dispatch limits, travel/encounter resolution, defender loading, and battle outcome handling. Do not add a parallel raid planner or a new attack-resolution system.

### Explicit exclusions

- Do not create a second persistent Demon Lord registry or make scheduler actors authoritative for Lord progression, army composition, equipment, XP, Veterancy, or simulation saves.
- Do not change the existing raid target policy, raid frequency balance beyond deterministic initial scheduling needed to avoid synchronized first decisions, expedition travel rules, tactical battle mechanics, or the battle result bridge.
- Do not alter Demon Lord cohort assignment, cohort turn cadence, strategic action selection, dungeon simulation, or save-format version.
- Do not change the player Demon Lord, adventurer parties, country raids, migrations, or other world scheduler actor types except where required to keep the existing shared scheduler working.

### Files expected to change

- `index.html` — initial registration, idempotent actor synchronization, old-save backfill before daily scheduler processing, batch actor update handling, and script/worker cache keys.
- `rival-runner.js` — record-to-actor projection and a compact batch-saved callback for page/worker execution.
- `rival-worker.js` — forward compact saved-actor notifications to the main page.
- `tests/rival-world-raid-integration.test.cjs` (new) and/or focused additions to `tests/world-raid-scheduler.test.cjs` — projection, idempotence, first-turn activation, snapshot refresh, and autonomous scheduling regressions.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md` — task requirements, completed work, actual validation, and commit references.
- `DESIGN_DECISIONS.md` only if implementation confirms a durable cross-feature rule; do not add a new design decision merely to describe this integration wiring.

### Acceptance criteria

- After fresh cohort generation, every ID in the unified cohort index has exactly one corresponding scheduler actor.
- Initial, not-yet-simulated Lords are registered but do not dispatch raids with an empty, uninitialized roster.
- After a Lord's first cohort cycle saves, its scheduler actor becomes eligible and contains its real living Leader and living unit/Vassal roster.
- Later cohort batch saves refresh changed roster/status data in both page-thread and Worker execution without duplicating actors.
- An actor update preserves its existing cooldown, known dungeon IDs, and active expedition ID.
- A legacy save with a ready unified cohort index and missing scheduler entries backfills the missing actors before `processRivalDemonLords()` runs; a second backfill pass performs no duplicate registration.
- The scheduler can independently select and dispatch a registered, initialized rival against an eligible dungeon using the existing raid path.
- A ready raid still hydrates the authoritative unified record, applies attacker/defender roster results, and saves the result back to the same record.
- After a battle result is saved, the scheduler actor immediately reflects the updated living roster and dead/captured/active eligibility while preserving its cooldown, dungeon knowledge, and expedition lock.
- Existing world raid scheduler, world expedition, Demon Lord simulation, and configured repository regression suites pass.
- No save-format version change, destructive migration, or second authoritative roster store is introduced.

### Implementation completed

- Added a compact projection from the unified Demon Lord record to the scheduler's actor snapshot, including its living leader and living unit/Vassal stacks. A generated Lord is present immediately but remains inactive until its first strategic cohort turn is saved; a living initialized Lord may raid without requiring a separate unit stack.
- Fresh-world initialization registers every generated record. Every later cohort batch refreshes the actors after the unified database save, both in page-thread execution and via compact Worker-to-page messages.
- Added idempotent backfill for older saves: only missing cohort IDs are loaded from the unified database, in batches of 50, before the daily world raid scheduler runs.
- Actor refreshes preserve scheduler-owned cooldowns, known dungeon IDs, and in-flight expedition IDs. The battle bridge also refreshes the registered actor immediately after raid results are applied and saved, so dead/captured status and roster changes are not delayed until the next cohort.
- The scheduler actor list remains a derived runtime snapshot. The unified record and simulation remain authoritative; no save schema/version change was made.

**Files changed:** `index.html`, `rival-runner.js`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `.github/workflows/tactical-skill-ai.yml`.

**Key implementation commits:** actor projection `9a315db77a41d73b55f741a69ff62c64d63a70ce`; initial registration/backfill and Worker wiring `731f4b39873141781b57d0568b04a104e1c8e7ab`, `ed0981b2280bcdb8c221a9ae76dd724844eadfac`; callback wiring correction `616d7432c2b00f407be7200816cf17cf27bc585a`; post-battle actor refresh `c5b336d0621e307a3740b99b1aa49dd57afc00a8`; final eligibility/cache/test head `0cb587c14015d24c1724f72d0b086f27badeb3e5`; legacy backfill helper, coverage, and final tested head `2eeea1c803f9211d8e26413f5586181e9f9bfe90`, `2b3040112e28e91dfb2c08530504b14dd60b6ec5`, `598ec388251696dd79a3951e97ae6119e782803f`.

**Validation:** GitHub Actions [Tactical skill AI checks run #51995619858](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51995619858) succeeded on `598ec388251696dd79a3951e97ae6119e782803f`. JavaScript syntax checks passed, including the new runner/Worker checks and embedded `index.html`/`dev.html` scripts. The configured regression suite passed **332 tests, 0 failures**, including the legacy missing-ID backfill selection regression.

### Save and persistence impact

- No save schema/version change is planned. Use the existing `state.world.expeditions.scheduler.rivalDemonLords` structure as a derived snapshot and the existing unified Demon Lord database as the source of truth.
- Existing saves are repaired lazily by registering only missing actors from their already-persisted unified records.
- All implementation claims and test counts must be based on actual committed operations and observed test/CI results.

---

## Current task: Complete Vassal intelligence AI, prisoner interrogation, and Knowledge-versus-Knowledge intel depth

**Status:** Implemented and CI-verified. GitHub Actions run `51994772057`: 325 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Vassal field-intelligence AI, prisoner interrogation, target selection, AP/resource budgeting, and Knowledge-based report depth.  
**Requirements source:** User clarification in this conversation.  
**Verified pre-code main commit:** `87e34b9abb98191d5f4b1015050f8e5967bb1875`.  
**Verified pre-code files:** `engine.js` = `13b7cbb2ed7a112ee40d028ba506f826e0e7d88e`; `demon-lord-simulation.js` = `de978b76abb20d492cdaee338dc12a50e63895f7`; `rival-runner.js` = `a5814950d99ca09130446ca66021b48513c2ff3a`; `rival-worker.js` = `8549b529a081443e8aff69840650cfe143c4ec99`; `tests/intelligence-system.test.cjs` = `a65ba3bb4b9e6bfc2ce0a11f4a040a83318f56b0`; `index.html` = `6e055c56f47b16710fdb7ee4e7a92a360385f22a`; this specification blob = `90b58bcfaf93f3157be5c185002fa0c84cdfeea1`.  
**Pre-code rule:** Commit and verify this requirements update before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. **Scouting is the existing Spy/Investigation function.** Do not create separate Spy or Investigation mission types. The existing Vassal operation methods remain Scouting, Infiltration, and Informant.
2. The Demon Lord AI must autonomously select:
   - Which available operation method to use.
   - Which eligible loyal Vassal to send.
   - Which target to investigate (country, dungeon, guild, party, or the wider world).
   - How long to spend on the operation and its AP cost.
   - It must check that the Vassal, Knowledge gate, equipment, AP, Zenny, and travel rations make the dispatch legal.
3. Prisoners held in the Demon Lord's cells can be interrogated for intelligence. Interrogation creates a persistent Demon Lord intelligence report and prisoner dossier. It is distinct from breaking Will: it does not reduce Will or change prisoner status.
4. Knowledge is resolved as a rank-versus-rank contest:
   - Higher Vassal Knowledge increases the amount/depth of information a field expedition can discover.
   - Higher Demon Lord Knowledge improves the information he receives/analyses from Vassal Informant/field reports and improves interrogation results.
   - Higher target Knowledge reduces the amount/depth of information obtained.
5. Keep the existing reports, dossiers, confidence, mission duration, resource costs, and persistence model. Do not create parallel intelligence databases.

### Integration requirements

- Preserve the existing legal Vassal mission rules: loyal Vassal, level 10+, Demon Lord Knowledge gate, required field equipment when combat-ready, disguise requirements when used, mission lock, and existing duration/cost formulas.
- Treat Scout/Spy/Investigation as one `scouting` method in both manual and AI paths.
- Rival AI must use the same `startDemonLordIntelOperation` and `tickIntelOperations` operation/report pipeline as the player. Cohort processing must advance the rival simulation's global turn, complete due missions, release Vassals, and persist reports before saving the Demon Lord record.
- Provide rival AI with a compact shared-world intelligence target snapshot so its targets can be real countries, dungeons, guilds, and parties rather than only a generic world placeholder. Reports must use the selected target snapshot and its target Knowledge rank; do not persist the entire global world registry into each Demon Lord simulation save.
- Persist rival prisoners, interrogation state, and resulting intelligence reports through the unified Demon Lord record.
- Use the existing playstyle/personality-weighted strategic action chooser. `intel_operation` and prisoner interrogation must be legal actions for eligible AIs; Intel Broker should strongly prefer them, while other playstyles may still choose them where appropriate.
- Existing resource accounting applies: Vassal missions cost AP, Zenny, and 2 rations per day. If a rival AI has insufficient rations but sufficient Zenny, it may purchase the shortfall through the existing 5-Zenny-per-ration purchase path before dispatch. Do not invent a second ration system.
- AI mission duration candidates: 2, 3, or 5 days. AP uses the existing formula `8 + floor(durationDays / 2)`; Zenny uses the existing formula `25 + durationDays * 15`. Rations remain `2 * durationDays`. These are implementation choices using the existing cost schedule.
- Interrogation AP cost: 20% of the Demon Lord's maximum per-turn AP (minimum 1), reusing the established prisoner-action cost scale. Limit to one completed interrogation per prisoner; no Will loss or prisoner-status change.

### Knowledge calculation policy — IMPLEMENTATION CHOICE

- Rank indices use the existing order F=0, E=1, D=2, C=3, B=4, A=5, S=6.
- For a Vassal field mission (including the Informant method), the effective observer rank is the rounded average of the Vassal's Knowledge rank and the Demon Lord's Knowledge rank. Subtract the target's Knowledge rank to obtain the Knowledge advantage.
- Field report depth is `clamp(1 + knowledgeAdvantage + floor(durationDays / 5), 1, 5)`.
- For prisoner interrogation, Knowledge advantage is the Demon Lord's Knowledge rank minus the prisoner's Knowledge rank; depth is `clamp(1 + knowledgeAdvantage, 1, 5)`.
- Confidence is derived from the same advantage: `clamp(50 + knowledgeAdvantage * 7 + floor(durationDays / 2), 20, 95)` for field operations and `clamp(50 + knowledgeAdvantage * 7, 20, 95)` for interrogation.
- Target Knowledge sources: country government head; party average member Knowledge; guild average affiliated-member Knowledge; dungeon's recorded owner/target Knowledge metadata; wider-world average of available government-head Knowledge. Use the target snapshot's rank when supplied. Missing target Knowledge defaults to F rather than inventing hidden information.
- Facts remain gated by report depth. The system must never report unvisited/unknown target details merely because the global record contains them; only include target-snapshot facts explicitly marked as discoverable at the returned depth.

### Explicit exclusions

- Do not create new Spy or Investigation methods.
- Do not add intelligence buying/selling, diplomatic intelligence treaties, personality-driven bargaining, world conquest, autonomous military raids, army deployment, or territory expansion in this task. The existing Informant field-operation method is included; the separate diplomatic intelligence-market feature remains a distinct later integration.
- Do not change Vassal recruitment rules, combat, prisoner Will, ransom, execution, or save format/version.

### Acceptance criteria

- Spy and Investigation aliases still dispatch the existing Scouting method; there are no duplicate methods.
- Rival AI can generate and execute legal intelligence actions, choosing a Vassal, method, valid target, duration, AP cost, Zenny cost, and ration purchase when required.
- Ineligible Vassals, insufficient AP/Zenny/rations, missing required equipment, or insufficient Demon Lord Knowledge never result in a mission being dispatched.
- A rival Vassal expedition becomes active, marks the Vassal away, completes after its due global turn, returns the Vassal home, and persists a report/dossier before the cohort record is saved.
- The AI can interrogate an eligible held prisoner, spends the stated AP cost exactly once, creates a report/dossier, and does not change prisoner Will or status. A prisoner cannot be interrogated repeatedly for duplicate intel.
- Field report depth rises with Vassal/Demon Lord Knowledge advantage and falls with target Knowledge; interrogation depth rises with Demon Lord Knowledge and falls with prisoner Knowledge.
- Country, dungeon, guild, party, and world target snapshots resolve the correct target Knowledge and only expose facts allowed by report depth.
- Rival Vassals, prisoners, active operations, and reports survive simulation save/load and unified-record round trips.
- Existing intelligence, prisoner, Demon Lord simulation, and configured repository regression suites pass. No save-format version change or destructive migration is introduced.


### Implemented

- `engine.js`
  - Preserved the existing Scouting, Infiltration, and Informant methods. Normalized Spy/Investigation/Investigate aliases to Scouting rather than creating duplicate mission types.
  - Added compact target snapshots to existing field operations. Report facts are gated by each fact's minimum discovery depth.
  - Added the shared Knowledge contest helper. Field observer Knowledge is the rounded average of Vassal and Demon Lord Knowledge; target Knowledge is subtracted. Depth is clamped to 1–5 and confidence uses the same advantage.
  - Added target Knowledge resolution for country government heads, parties, guild affiliates, dungeon owner/target metadata, prisoners, and world government-head averages. Unknown target rank defaults to F.
  - Added one-time prisoner interrogation for 20% of maximum per-turn AP (minimum 1). It creates a persistent report and prisoner dossier, records the interrogation flag in prisoner history, and does not reduce Will or alter prisoner status.
  - Added strategic AI candidates and execution for Vassal field operations and prisoner interrogation. AI chooses an available loyal level-10+ Vassal, existing method, target snapshot, duration, and legal resource/AP costs. Missing travel rations can be purchased using the existing five-Zenny-per-ration purchase path.
  - Added prisoner and ration loading to rival simulation hydration.
- `demon-lord-simulation.js` — passes the cohort global-turn window to action callbacks; includes persistent prisoner defaults and gives Intel Broker playstyle a preference for interrogation.
- `rival-runner.js` — injects compact target snapshots, advances each cohort's simulation clock, completes due Vassal operations, returns Vassals, and saves intelligence/prisoner/ration state with the unified Demon Lord record.
- `index.html` — builds compact snapshots for country, party, guild, dungeon, and world targets and supplies them to the rival worker or page fallback.
- `rival-worker.js` — passes the snapshots into the shared rival runner.
- `tests/intelligence-system.test.cjs` — covers Knowledge-vs-Knowledge, high target Knowledge suppression, one-time interrogation with no Will/status change, autonomous operation/Vassal/target/AP selection, ration purchasing, and save/load persistence.
- `tests/demon-lord-simulation.test.cjs` — verifies the strategic action callback receives the cohort's global-turn window.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — document the implemented workflow and Knowledge formulas.
- Cache-version query strings were updated for the changed engine, simulation, and runner scripts.

### Implementation commits

- Pre-code requirements: `918d9ccb2c6262cf3bb02d8af3e0924693bca1ee`.
- Engine dispatch, Knowledge calculations, AI actions, and interrogation: `4695fbb2475c32c25b536e128e1293126d5761b4`.
- Cohort turn context and timed operation completion: `0491cedc70a04db1b1b4910ae5d59cc81dbd5189`, `689daaa8376bef08879e16bb0af450ff03ba89b7`.
- Rival prisoner/ration persistence and shared target bridge: `aa3fd9f10ea2c39c662e58d0859d7f11d80a943f`, `9556e2a4a5f58cf808fc2c113ad075fd36585790`, `1e5ccae70c3b4a22051a5d3fdfe95f2779831f55`, `4adecf79f0d03ad98e9a8674ca899d3100a01888`.
- AI preference and regression coverage: `cae8724c9b110ac754798d58a5d00958e77432a4`, `8d724e36c11ca0078ab0420f2cc3cfae2d76402a`, `cae323a49828fdf03ba0d4d1e60bf12394ebecb7`, `7216b67da5d7acf51721962f80bf569ab6acf654`, `fe325527d9df94d2827850f5350d45ddec8b9ae6`.
- Cache version updates: `0fa3c2e0afdc3aeedc5726a82f0feeba0d7df831`, `5bc87d7c8d3579973ff161eba3683cb8d80b2617`, `1457407ee3d4097cbc15483e993f6c66af0071fe`.
- Documentation: `f42e83fc9a69a72d0253c200f724a73458ad8439`, `07c41b2452f5da18f47c44375b5fac72280d62fb`.

### Validation

- GitHub Actions **Tactical skill AI checks** run `51994772057` on commit `07c41b2452f5da18f47c44375b5fac72280d62fb`: **success**, **325 passed, 0 failed**.
- JavaScript syntax checks passed for engine, simulation, world, diplomacy, and supporting scripts. Embedded `index.html` and `dev.html` scripts passed syntax checks.
- GitHub Pages build and deployment run `51994771514`: **success** on the same commit.
- No save-format version change, destructive migration, or new intelligence database was introduced.

### Deferred work

- Separate intelligence buying/selling, intelligence trade, and diplomatic intelligence deals remain deferred. The existing Informant Vassal method is implemented as a field operation, not as an intelligence-market/diplomatic deal.
- No separate Spy or Investigation operation was created; those labels map to Scouting.


---

## Current task: Move the first character active skill to class level 1 and first passive to class level 10

**Status:** Implemented and CI-verified. GitHub Actions run `51923866668`: 319 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Character class-skill progression milestone adjustment.  
**Requirements source:** User instruction in this conversation.  
**Verified pre-code main commit:** `e5bb8641aa8bfdb8e3cf052bd487a96e920e1aee`.  
**Verified pre-code files:** `skill-system.js` blob `413b9ac208a0ce850a92e28c7b4dcab3ea3e5659`; `tests/class-skill-retention.test.cjs` blob `5d6612f89a5d668dc13996b9a84fbf30fc6193da`; `SYSTEMS.md` blob `c3c6654330ddbd0e5caeb4bd1007b9b83316d71e`; this specification blob `4f195015bc12229d2ecc5c90812309ff4c4a024e`.  
**Pre-code rule:** Commit and verify this specification update before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. A character's first active class skill unlocks at **class level 1**, replacing the current first active unlock at class level 10.
2. The character's first passive class skill unlocks at **class level 10**, replacing the current first passive unlock at class level 5.
3. Apply the same first-active/first-passive schedule to S-rank classes.
4. When a non-S-rank character specializes at character level 50, the new class begins at class level 1 and grants its first **active** skill immediately, not a passive. Its first passive is then granted at new-class level 10 (character level 60).
5. Preserve all later class-skill milestones and ultimate unlocks. In particular, later active unlocks remain at class levels 20, 30, and 40; S-rank later passive and active milestones remain unchanged; ultimate unlock remains character level 100.
6. Preserve previously learned skills across specialization and retain deterministic skill selection/no-duplicate behavior.

### Explicit exclusions

- Do not change creature skill pools, Veterancy skill replacements, Demon Lord XP, ordinary XP, combat skill execution, class selection, or the number/effects of skills.
- Do not change the level cap, class specialization level, or any later unlock level other than the two first-skill milestones specified above.

### Acceptance criteria

- Advancing a fresh character to class level 1 grants exactly one active skill and no passive.
- Levels 2–9 do not grant the first passive; advancing to class level 10 grants exactly one passive and does not grant an additional active skill at level 10.
- The next active skills remain at levels 20, 30, and 40.
- S-rank classes follow the same level-1 active / level-10 passive opening while retaining all later S-rank milestones.
- Specialization replaces the previous immediate new-class passive with that new class's first active at new-class level 1; new-class level 10 grants its first passive.
- Previously learned skills remain available after specialization, and repeated calls do not duplicate milestone rewards.
- Relevant progression regression tests and configured repository test suite pass; no save-format change or migration is introduced.

---


### Implementation and validation

- `skill-system.js` — moved the first active unlock to class level 1 and the first passive to class level 10 for ordinary and S-rank classes. Specialization now grants the new class's level-1 active skill immediately; the first passive follows at new-class level 10.
- Existing class skills are retained. Legacy characters who already have a skill of the corresponding kind for their current class do not receive a duplicate first-slot grant.
- `tests/class-skill-retention.test.cjs` — added regression coverage for ordinary classes, S-rank later milestones, specialization, and legacy-save duplicate prevention.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — updated the documented progression rules.
- Commits: requirements-first specification `2b55c2441fb2b63b5dbfa054bf491c91c40c5ad7`; code `bcac36f0da92485251bbd31a881c875087890810`; regression tests `ddaa6600b2aac06801e6587cad9191037a126ee6`; system documentation `4a97a4b4691b4d881394264c9a540c589b7673de`; design decision `bcf0c56a3c55777bf72ff63421b7dcee078ff130`.
- GitHub Actions run `51923866668` on commit `bcf0c56a3c55777bf72ff63421b7dcee078ff130`: **success**, **319 passed, 0 failed**. JavaScript syntax checks and the embedded dungeon UI script syntax check passed.
- No save-format change or migration.


## Current task: Add passive Demon Lord kill XP and full trap-owner XP

**Status:** Implemented and CI-verified. GitHub Actions run #982: 315 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Passive Demon Lord XP for owned unit/Vassal kills, territory-sensitive percentage, and trap-owner kill XP.  
**Requirements source:** User instructions in the current conversation on 2026-12-26.  
**Verified latest main commit:** `2c074ba5219bc572368b4373a8f0403a0fbcccbf`.  
**Verified current file blobs:** `engine.js` = `0cc2fedd32be1bb629a3d23f00e6e667f94164dc`; `IMPLEMENTATION_SPEC.md` = `f58c29a28b1a55a86ae43fe53176ff94e4613e71`; `IMPLEMENTATION_LOG.md` = `8fe258f61fdd62fc4dc49d0fce4ade4dc4c5e5ce`; `DESIGN_DECISIONS.md` = `100ef27f70a082be6c02882ce9d66c6803adae5c`; `SYSTEMS.md` = `3b06afa974df5a36be1af587d5e3db7f9203357b`.  
**Pre-code rule:** Commit this specification update and verify its contents before editing any gameplay/source file.

### Confirmed behavior — USER-SPECIFIED

1. If the Demon Lord is **not participating in a calculated battle**, his own surviving ordinary units and Vassals still earn their normal allocated XP and Veterancy from their credited kills. In addition, the Demon Lord receives passive XP for each kill credited to one of his own units or Vassals:
   - **2% of that victim's normal kill XP** when the battle is on the earning Demon Lord's own territory.
   - **1% of that victim's normal kill XP** when the battle is on the world map or another person's territory.
   - This passive Demon Lord share does **not** award the Demon Lord Veterancy.
2. If the earning Demon Lord **is participating in the same battle**, do not calculate this additional 1%/2% share. The existing 60% Demon Lord battle allocation is his share instead. The existing rule that only survivors receive the battle allocation still applies.
3. A trap that kills an individual creature/adventurer awards **100% of that individual's normal kill XP to the Demon Lord who owns the trap/dungeon**. It must not credit the opposing raider as the killer or grant the trap-owner's XP to the wrong Demon Lord.
4. Trap deaths must be counted per individual killed inside a stack, not only when the entire stack is wiped. A trap that removes one member from a surviving stack still awards that one member's full kill XP to the trap owner.
5. These passive/trap XP awards must not be converted into Veterancy kill events. Normal Veterancy kill credit continues to go only to surviving battle combatants through the existing allocated-kill system.

### Integration rules — EXISTING SYSTEMS TO PRESERVE

- Keep the existing Demon Lord 60% battle share when the Lord is actually present and survives with other combatants. Do not stack passive XP on top of it for that same Lord in that same battle.
- When no Demon Lord participates, keep the existing behavior that allocates 100% of the ordinary battle kill/XP pool among eligible surviving combatants. The Lord's 1%/2% passive royalty is a separate additional XP award; it does not reduce the units'/Vassals' allocated XP and does not alter their kill credits.
- Only unit/Vassal kills belonging to the relevant Demon Lord's own state/army generate that Lord's passive share. Do not pay the player's Lord for kills made by unrelated ORDER adventurers or another Demon Lord's army.
- Use the existing per-victim `calculateKillXP()` result as the base for each 1%/2% passive share and each 100% trap award. Respect the target's normal base XP, lifetime XP, and rank multiplier. Do not apply the player's personal 10× Demon Lord kill bonus to trap kills.
- Trap XP is a full owner award, not a combatant allocation. It must be awarded exactly once per individual death, independently of who is attacking or which side the dead troop belonged to.
- Continue to use the current Demon Lord XP award path (the existing player XP function) so Demon Lord-specific level requirements are not bypassed by character XP leveling.

### Territory determination — REPOSITORY-VERIFIED / IMPLEMENTATION POLICY

- The current engine stores the Demon Lord home territory at `s.player.territory.id`. The world battle receives `battleTileId` and may receive `targetSite.tileId` and `targetSite.ownerDemonLordId`.
- The existing territory ownership ledger is `s.world.territoryLedger`; existing territory logic recognizes player/Demon-Lord ownership using `owner === "player"`, `faction === "Chaos"`, or `demonLordOwned`.
- Award the 2% rate only when the current battle location is affirmatively identified as belonging to the earning Demon Lord: exact match to the Lord's home territory ID, an owned ledger territory, or explicit `ownerDemonLordId` matching that Lord. Otherwise use 1%.
- A calculated battle with missing/unrecognized location metadata defaults to 1%, never 2%.
- Tactical combat in the current Lord-owned dungeon uses that dungeon's owner ID. Trap rooms should carry their owner Demon Lord ID when created; legacy trap records with no owner ID are interpreted as belonging to the current dungeon owner, not the invading party.
- If a foreign trap-owner ID is available, reward that owner only. Do not silently fall back to the raiding Demon Lord when the explicit owner differs.

### Implemented

- `engine.js` — territory-sensitive passive Demon Lord XP, battle-presence suppression, owner recognition for persistent units/Vassals, trap ownership metadata, per-individual trap death counting, full owner XP attribution, and a report breakdown for passive battle XP.
- `tests/world-autoresolve.test.cjs` — verified home 2%, outside 1%, Vassal credit, external-adventurer exclusion, and no passive bonus when the Lord participates.
- `tests/dungeon-traps.test.cjs` — verified full trap-owner XP, partial-stack individual deaths, explicit foreign owner routing, and owner identity for new traps.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — documented passive royalty, territory rules, no-double-payment, and trap-owner XP.
- `IMPLEMENTATION_LOG.md` — recorded actual code, tests, commits and CI results.

### Acceptance criteria

- Passive Demon Lord XP = sum of `calculateKillXP(victim) × 0.02` for qualifying owned unit/Vassal credited kills in owned territory, or `× 0.01` elsewhere, only when that Demon Lord is absent from both sides' rosters.
- The Demon Lord receives zero passive share for a battle in which he participates; the existing 60% battle allocation remains the only battle share.
- Passive Demon Lord XP never increments his Veterancy career kill count, Veterancy XP, or stars.
- The same qualified kills still grant the allocated XP and Veterancy to surviving combatants normally; passive XP is additive.
- Foreign units/adventurers and another Demon Lord's rosters cannot create passive XP for this Demon Lord.
- Each trap-caused individual death awards exactly 100% of its normal kill XP to the trap's owner, irrespective of whether other members in that stack survive.
- Trap XP is not accidentally awarded to the raider, is never multiplied by the player's personal Demon Lord 10× kill bonus, and does not create an extra Veterancy kill event.
- No save format change or migration. Legacy traps are supported through a safe owner fallback to the current dungeon owner.

### Implementation commits and verified results

- Pre-code requirements commit: `99138ea1ba795f53899038bb6599755983487202` (readback blob `56aed279519d6cedea8c3f65486ca6a523a9c9c6`).
- Engine passive/trap XP implementation: `bc40eb6ad923c8f52ea5f5ff3b6f7a880efa38ea`; territory resolution correction: `23f859af92e5b73609394b4aad32d8e78fca52f3`; explicit foreign owner precedence correction: `996c750003affd53d9bb09b6a8924fb595fefedf`.
- Regression tests: `0c2c073f8f413e00eb55b98dd87ed1383887135b`, `f1517035897018f09473108488f3763c4a9dfaeb`, `44131f7a85b3867a3f0e10e2477cfeb322497546`, `fcf2420a0730415cfad316625afcea56abb3cf41`, `1429b75e7d762701f67bf58e67a3a5f424d4cc03`, final owner-precedence test `50af3f33964193140a8a65f690ba0dc1435f02fe`.
- GitHub Actions run **#982**: **success**, **315 passed, 0 failed**.
- GitHub Pages build **#2047**: **success** on the preceding tested integration; final owner-precedence build **#2053** was queued at time of record.
- No save-format version change or migration.

### Save/persistence constraint

No save schema/version change or destructive migration. Reuse existing XP fields and dungeon room ownership data; add owner identity to new trap records and lazily infer the current dungeon owner for legacy traps.


## Current task: Award allocated kills, Veterancy, and normal XP in calculated world battles

**Status:** Implemented and CI-verified. GitHub Actions run #966 (attempt 2): 306 passed, 0 failed. Allocation weights and survivor-side rules are explicit initial implementation choices.  
**Date:** 2026-12-26  
**Task type:** Calculated world-battle kill credit, ordinary XP progression, and persistence.  
**Requirements source:** User instructions in the current conversation on 2026-12-26.  
**Verified latest main baseline:** `bd3e39986c109ac68b16dbe1b1826315528ac527` (CI registration for dungeon-trap regressions).  
**Verified baseline file blobs:** `engine.js` = `00c725501e4037686d0290b55d139e10a0bf0163`; `tests/world-autoresolve.test.cjs` = `c66363ee5f5e25dfa1e4a3c455ce8fd8d5a5c52d`; `IMPLEMENTATION_SPEC.md` = `8f5b5be16f703babe52e69aec56d2e59a10b4a91`.  
**Pre-code rule:** Commit this specification update and verify its contents before editing any gameplay/source file.

### Confirmed behavior — USER-SPECIFIED

- When a calculated world battle resolves, enemy unit losses must generate kill credit for Veterancy and normal kill XP for the surviving combatants who fought on the opposite side.
- Reward distribution must be uneven. Stronger combatants receive a larger percentage of the kill credits and XP than weaker combatants.
- Vassals must receive a larger reward share than ordinary units of equivalent strength.
- A participating Demon Lord must receive the lion's share of the kill credits and XP.
- Rewards go only to surviving members. Dead/defeated combatants do not receive kill credit or XP.
- Normal XP must run through the existing character progression system so level-ups, SP, normal stat investments, creature evolution milestones, and class-skill progression can occur.
- Calculated world battles must remain strategic single-roll battles. Do not simulate individual tactical kills, attacks, skill use, or tactical status effects to determine which combatant personally killed which enemy.

### Allocation policy — IMPLEMENTATION CHOICES

The user specified the priority order but not numerical weights. Use the following transparent initial weights; record any later balance change as a separate decision:

1. **Demon Lord pool:** If at least one Demon Lord survives on a side receiving kill credit, allocate 60% of that side's kill count and kill-XP pool to its surviving Demon Lord combatant(s). Divide this reserved portion among multiple surviving Demon Lords by their pre-battle combat power.
2. **Other survivors:** Allocate the remaining 40% among the other survivors by pre-battle world combat power. A Vassal's weight is multiplied by 2.0 before normalizing shares; ordinary units/adventurers use 1.0.
3. **No surviving Demon Lord:** If no Demon Lord survives, allocate 100% among the surviving non-Lords using pre-battle power × the Vassal role multiplier.
4. **No other survivor group:** If only Demon Lords survive, they receive 100%; if no eligible survivor remains, that side's rewards remain unassigned.
5. **Side attribution:** Each side receives credit for the opposing side's actual unit losses, even if the recipient side ultimately loses or the result is a draw. This represents the casualties it inflicted without pretending to know which individual delivered a tactical finishing blow.
6. **Integer kills:** Kill counts are whole units. Use largest-remainder apportionment so assigned credits sum exactly to the enemy unit losses; fractional remainders must not create or destroy kills. Distribute the matching XP pool by the same normalized shares, retaining fractional XP.
7. **Strength input:** Use the existing pre-casualty `unitPower(member).power` value from the calculated battle's power breakdown. That already includes stack count, level, rank, stats, Veterancy, equipment, condition, and other current strategic power inputs. Do not calculate a second or competing strength score.
8. **Kill XP value:** For each lost individual unit, use the existing `calculateKillXP(target)` calculation (creature/base XP, lifetime XP where present, and target rank multiplier). Do not apply the tactical player's special 10× personal Demon Lord kill bonus to a shared world-battle pool.
9. **Kill Veterancy:** Give each allocated whole kill to its assigned surviving combatant through the existing Veterancy kill event, preserving victim type/rank information and shared stack-root ownership. Do not double-credit a kill.
10. **Ordinary progression:** Apply each recipient's allocated XP through `grantCharacterXP` with the appropriate existing progression type: Demon Lord, Vassal, adventurer, or allied creature stack. A stack's fragments remain one progression owner; aggregate their shares before leveling and mirror the result to sibling fragments.

### Repository-verified implementation details

- `resolveWorldRaidBattle()` currently calculates both sides' pre-battle `unitBreakdown` using `unitPower()`, determines per-side unit losses in `applySideCasualties()`, and awards only battle/objective Veterancy events after casualties.
- `applySideCasualties()` now preserves per-member casualty counts, including complete stack wipeouts, and retains a per-unit target snapshot for XP and Veterancy credit.
- `calculateKillXP()` already supplies the standard per-kill XP amount.
- `grantCharacterXP()` calls `levelUpCharacter()`; the latter grants SP, performs normal auto-investment, records creature evolution milestones, advances creature evolution, unlocks creature ultimate progression, and advances class progression when applicable.
- `recordVeterancyEvent(s, member, "kill", metadata)` increments career kill counters and applies existing Veterancy XP, stronger-opponent bonuses, and repeated-target diminishing returns.
- World-roster persistence now copies ordinary progression fields as well as combat condition and Veterancy for the player/Demon Lord, Vassals and proxies, ordinary units/stack roots and fragments, and named adventurers/government heads. Evolved creature profile and skill-unlock fields are included so the new form persists after leveling.
- Ordinary split stacks use one shared stack-root Veterancy owner. Do not create independent XP or Veterancy progression for fragments of the same stack.

### Implemented files

- `engine.js` — preserve per-member casualties; allocate kill and XP pools to surviving roster members using the policy above; call existing XP and Veterancy progression; synchronize and persist level/SP/stat/evolution/class progression; expose an auditable, compact progression-awards breakdown in the world battle report.
- `tests/world-autoresolve.test.cjs` — cover weighted allocation, the Demon Lord reserved share, Vassal premium, integer kill conservation, both-side casualty attribution, surviving-only eligibility, target-based XP, ordinary level/SP/stat progression, evolution/class progression where fixtures permit, and persistence for player/Vassal/ordinary stack/adventurer categories.
- `SYSTEMS.md` — documents calculated-battle kill/XP attribution and the initial allocation weights.
- `DESIGN_DECISIONS.md` — records the durable strategic reward-allocation rule and tactical/world boundary.
- `IMPLEMENTATION_LOG.md` — records actual code/test/doc changes, commits, CI, and any limitations.

### Integration notes

- Combat trap detection is scoped to each attacking adventurer `partyId`; the defending Demon Lord side uses its own knowledge record. One attacking party's detection does not mark the trap known to another party.
- The legacy objective-wide `raidProfile.trapChance` trigger/damage block was removed from actual trap triggering. Objective profile values do not replace individual detection or evasion rolls.
- Monster stacks retain `individualHp` after trap damage. Existing stack normalization reconciles subsequent damage/healing against those members, and split/merge operations preserve the individual HP values.
- Existing Rogue Spy reconnaissance trap reports still enter `knownTraps` and `sharedIntel`, even when the party already learned the same trap through detection or triggering.
- The combat screen exposes a Disarm action for the defending party. NPC adventurer parties automatically pause and disarm known adjacent traps using a member over two consecutive combat turns.

### Acceptance criteria

- For each side, allocated kill credits never exceed or fall short of the enemy's actual unit losses when an eligible survivor exists; otherwise credits remain explicitly unassigned.
- XP distributed plus XP unassigned equals the calculated XP pool within floating-point tolerance.
- A surviving Demon Lord receives the reserved 60% portion when at least one other category survives; Vassals have 2× weight compared with an equal-power ordinary combatant in the non-Lord pool.
- Higher pre-battle power produces higher allocation weight within the same category.
- No dead/defeated member receives XP or kill credit.
- Both sides can earn credit for casualties they inflicted, including a losing side's surviving members.
- Each credited kill updates Veterancy exactly once and contributes the correct victim category to career stats.
- Normal XP causes the existing progression engine to perform level-ups and all attached level progression; the world battle route no longer stops at Veterancy-only progression.
- XP/level/SP/stat/evolution/class progression persists correctly to the original world entities, including shared stack roots and fragments, Vassal proxies, player Demon Lord, and named adventurer records.
- No save schema/migration change; no tactical combat simulation or tactical kill ownership is introduced.

### Implementation commits and validation

- Specification-first requirements: `be3060ee3d7d97810dfd7e0ef9c45f03374e1a76` (verified readback blob `652a8a33983240694fac2952bc3fc0eadc808a8e`).
- Engine casualty allocation and XP integration: `69e6a6ffbc82a5222dc73e6561998b6753eb81b4`.
- Creature/profile progression persistence extension: `5af3b379c6acae1ce93d744e035293f91babd568`.
- World-autoresolve regression tests: `2f1d8fb8bdf63cfc9d86a6375d6a4803954590d6`; XP/evolution threshold corrections `19f109d70163ddb7cb2a1f7e3b1b60d75d10a640`; complete evolution catalogue and survivor-only tests `f8a3b98157d68788276bca9de56c9224f51efdce`.
- Final GitHub Actions validation: run **#966**, attempt **2**, **success**; configured Node suite **306 passed, 0 failed**. All five new world-autoresolve award/progression tests passed.
- GitHub Pages build on feature/test commit `f8a3b98157d68788276bca9de56c9224f51efdce` completed successfully.
- No save-format version change, migration or destructive save rewrite.

### Save/persistence constraint

Preserve existing save compatibility. Reuse existing progression fields and current persistence paths; do not add a save-format version or migration. If implementation proves a save-format change necessary, stop before making that change and request approval.


## Current task: Implement dungeon trap detection, disarming, and triggering

**Status:** Implemented and CI-verified. GitHub Actions run `51920013125`: 301 passed, 0 failed.
**Task type:** Dungeon trap detection, movement interruption, disarming, per-member evasion damage, and party-specific trap memory.
**Requirements source:** User instructions in the current conversation on 2026-12-25, including explicit delegation of the missing percentages and stealth-type classification to the implementation.
**Verified pre-code main baseline:** `fecfd85002c824cf400f0ab3c0ddebbe6739a92a`.
**Verified engine baseline blob:** `a6ed1d9850ee86133b7fad4a6165501e6b3612d9`.
**Pre-code rule:** This specification update must be committed and read back before any gameplay/source-code edits.

### Confirmed behavior — USER-SPECIFIED

- Base detection chance is 10% per character.
- Preserve the user-provided rank chances exactly: B = 65%, A = 75%, S = 90%.
- Detection is attempted on every eligible turn while a party member is one orthogonal tile away from an active trap.
- Detection blocks further movement toward/through that trap and takes priority over continuing the route.
- Disarming takes two combat turns and consumes all of the disarming actor's available BP on each turn.
- Successful disarming converts that trap tile into a regular corridor.
- On entering an undetected trap, roll evasion independently for every individual creature/person in the affected stack. Each failed evasion loses 33% of that individual's maximum HP; successful evasion takes no trap damage.
- Triggering does not consume, deactivate, or remove the trap.
- Once a member detects or triggers a trap, that trap location becomes known to that member's party only. Knowledge must not leak to unrelated parties.
- Detection is conditional: first check whether an active, unknown trap is actually adjacent. Do not run rank/stealth probability calculations or random rolls on turns where no eligible trap is adjacent.

### Final detection probabilities — IMPLEMENTATION BALANCE CHOICE AUTHORIZED BY USER

The rank table uses the requested 10% as the F-rank/default baseline, retains the exact B/A/S values above, provides gradual progression through the lower ranks, and uses diminishing increases above S:

| Rank | Detection chance |
|---|---:|
| F | 10% |
| E | 20% |
| D | 30% |
| C | 45% |
| B | 65% |
| A | 75% |
| S | 90% |
| S+ | 93% |
| SS | 95% |
| SSR | 97% |
| SSS | 99% |

The chance is the individual's rank chance plus at most one applicable stealth bonus, capped at 99%:

- **+15 percentage points — dedicated stealth specialists:** class/role identities matching Rogue, Assassin, Thief, Ninja, Shadow, Stalker, Infiltrator, or Spy (including equivalent normalized class identifiers).
- **+10 percentage points — scouts and rangers:** class/role identities matching Scout or Ranger, unless a stronger specialist match applies.
- **+15 percentage points — sneaky monster types:** Imp/Cinder Imp, Rat, Bat, Goblin, Kobold, and Dark Elf identities; also any monster-catalogue definition whose tactical stealth and ambush preferences are both at least 55, or whose listed skills explicitly indicate stealth, ambush, burrowing, concealment, smoke, shadow movement, or mist-form behavior.
- Bonuses do not stack. Apply the strongest single matching bonus. The cap is 99%.

This deliberately includes more than the two examples the user gave. It uses the character's actual class/role identity and the creature catalogue's type, skills, and tactical profile rather than granting a bonus to every fast or ranged unit.

### Independent party detection and knowledge rule — USER-SPECIFIED

- Every eligible member rolls separately using their own rank and stealth modifier. A party does not make one combined roll and does not receive an increased party-wide percentage.
- A successful individual roll reveals that trap to that member's party. The remaining members' probabilities are not added to the successful member's probability.
- For a stack whose `count` represents multiple creatures, perform one independent roll per living creature; a multi-creature stack must not collapse into one roll.
- Once the party knows a trap location, stop making detection rolls for that party/trap pair. A different party still makes its own independent checks.
- Triggering a known trap remains possible if the party actually enters it; knowledge does not deactivate the trap.

### Initial main inspection before source edits — 2026-12-25

- The `main` branch head immediately before source work was read directly from GitHub: `fecfd85002c824cf400f0ab3c0ddebbe6739a92a`, commit message "Record world autoresolve progression design boundary".
- Current `engine.js` blob: `a6ed1d9850ee86133b7fad4a6165501e6b3612d9`.
- `ROOM_CATALOG` defines `trap_corridor_horizontal` and `trap_corridor_vertical` as active hostile trap rooms, with corridor orientation rules enforced by `movementTileRule`.
- Out-of-combat movement entry points are `moveUnitOnMap` and `moveUnitPartyOnMap`; the latter gathers active units sharing a tile and moves them as a party. Neither currently checks for adjacent traps.
- Invading-party combat initializes a `partyState` with `discoveries`, `trapsAttempted`, and `trapsTriggered`. Existing raid room discovery triggers a single objective-level `raidProfile.trapChance` roll when the first member enters a trap and damages only that entrant for 15% max HP. Replace that behavior with the requested character/creature detection and individual evasion system. Do not reuse `raidObjectiveProfile` as the new detection chance.
- Trap reporting already interprets `trapsAttempted` and known-trap reports as party knowledge. Preserve compatibility while adding persistent, party-isolated detection/disarm records.
- `combatAttributes(unit).evasion` is the existing individual evasion calculation and incorporates Body, size, wounds, localized injuries, perception penalties, pain, and status effects.
- `RANK_INDEX` already supports F, E, D, C, B, A, S, S+, SS, SSR, and SSS.
- The monster catalogue is loaded into `window.GameMonsterCatalog`; the current ordinary unit base catalogue contains Rat, Bat, Goblin, Kobold, and Dark Elf profiles, while the race monster catalogue adds 132 race-specific units including Cinder Imp and other ambush/stealth archetypes. Creature playstyle templates and explicit skill lists are available for classification.
- Current CI workflow `.github/workflows/tactical-skill-ai.yml` contains an explicit list of Node test files and will need the new trap suite added.
- Existing saves use additive JSON state; do not change save format version or introduce migration.

### Planned implementation files

- `engine.js`: lazy adjacency checks, rank/stealth detection, per-member/per-creature rolls, world/combat movement integration, two-turn manual and AI disarming, corridor conversion, individual evasion/damage, individual HP persistence for monster stacks, and party-specific knowledge. Existing Rogue Spy intelligence sharing is preserved.
- `tests/dungeon-traps.test.cjs`: rank/stealth chances, independent member and stack-count rolls, lazy adjacency checks, movement blocking, two-turn BP spend, corridor conversion, individual HP damage, stack split/merge continuity, trap persistence, and party-knowledge isolation.
- `SYSTEMS.md`: document the final probabilities, stealth categories, independent-roll rule, disarming, triggering and persistence.
- `.github/workflows/tactical-skill-ai.yml`: includes the dedicated trap suite in the configured Node regression run.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: track implementation and validation evidence.

### Acceptance criteria

- The rank table and stealth bonuses above are implemented exactly and deterministically, with no additive stacking of multiple stealth labels.
- Each member/creature has its own independent detection roll and its own evasion roll; a count-N creature stack produces N rolls.
- No detection chance calculation or random roll occurs if there is no active, unknown trap orthogonally adjacent to the party.
- Adjacent unknown traps are checked every eligible turn until a member detects them; detection stops that party's progression toward the trap and the route resumes only after the party handles or bypasses it.
- A disarm action consumes the actor's full BP on each of exactly two combat turns and converts only the selected trap tile to a normal corridor after the second turn.
- An entered trap remains active and applies 33% max-HP damage to each individual who fails their evasion roll, with individual HP/count state kept consistent.
- Knowledge persists for the discovering party and never leaks to other parties. A different party can still discover or trigger the active trap.
- Existing saves remain compatible; no format-version change or migration.
- Relevant dedicated tests, the configured Node regression suite, and JavaScript syntax checks pass.

---

# Implementation Specification

## Purpose

This file is the authoritative, exact specification for the currently active implementation task. It must describe requirements from explicit user instructions and verified repository behavior. It is not a place to turn incomplete summaries or guesses into requirements.

When a task is completed, record its result in `IMPLEMENTATION_LOG.md`. Preserve durable cross-feature rules in `DESIGN_DECISIONS.md`.

## Completed task: Apply world Veterancy power to every combatant with earned stars

**Status:** Implemented and CI-verified on 2026-12-26. Updated engine commit `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`; full suite rerun #937 passed.  
**Task type:** Follow-up correction to world autoresolve Veterancy power eligibility.  
**Authorized by:** User clarification in this conversation on 2026-12-26: ordinary creature stacks and regular units must also receive the same Veterancy power calculation when they have earned Veterancy, just as Vassals and Demon Lords do.  
**Verified baseline:** Latest `main` commit inspected: `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`.  
**Previous implementation:** `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`, with all current docs and regression checks subsequently committed.  
**Specification gate:** This follow-up section is committed and read back before source-code edits.

### Confirmed requirements — USER-SPECIFIED

1. **Universal earned-star power eligibility.** Every combatant represented in world autoresolve receives the same Veterancy percentage multiplier when they have actually earned one or more Veterancy stars. This includes ordinary monster stacks, split stack fragments, regular units/adventurers, Vassals, and the Demon Lord when present.
2. **No category-based exclusion.** Do not restrict the strategic Veterancy multiplier to Vassals/Demon Lords. Unit identity, role, or roster category must not change the curve.
3. **Use actual progression.** A combatant with zero earned stars receives a neutral multiplier of 1. A combatant receives a bonus only from its actual Veterancy star count, not merely because it has a Veterancy record, a level, a rank, or a nonzero legacy Veterancy XP field that has not crossed a star threshold.
4. **Same multiplier for everyone.** Reuse the exact existing world-power curve already used for Vassals/Demon Lords: `1 + min(1.4, log1p(stars) * 0.42)`, with the same 0–10 star clamp and no new balance coefficients.
5. **Preserve shared stack progression.** A stack root owns the single Veterancy record; its split fragments mirror that same record. Do not create independent Veterancy records or duplicate XP merely to make fragments eligible for world power.
6. **Preserve all earlier integration boundaries.** No flat attribute bonus for stars; actual stat ranks/investment still affect all unit types separately; world autoresolve remains a strategic single-roll estimate and does not execute individual skills, passives, learned behavior, tactical buffs, healing, control or debuffs.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected the current `main` baseline `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`:

- `isVeterancyEligible` in `engine.js` already recognizes player/Demon Lord, named adventurers, regular adventurers, Vassals, and creature units via `unitKey`, `stackRootId`, or an existing record.
- `summonUnit` initializes creature stack Veterancy via `applyVeterancyState`, which calls `ensureVeterancyRecord`. Regular creature stacks therefore already have a persistent zero-star record before earning stars.
- `recordVeterancyEvent` already awards battle/kill/objective Veterancy XP to regular units and adventurer combatants. For ordinary split stacks it resolves the stack root as the owner and mirrors the root record/state to the fragments.
- `resolveWorldRaidBattle` already calls `recordVeterancyEvent` for both sides' battle participants and winning-side objectives. This means normal creature units and adventurer units already accumulate world-battle Veterancy.
- The previous implementation's only exclusion is the local world-calculator guard: `veterancyScore(member)` returns zero unless the member is a Demon Lord or Vassal. The existing multiplier formula itself is already correct.
- `persistRoster` copies Veterancy fields/records to persistent player, Vassal, unit, and named-adventurer owners. No separate tracker or save migration is needed.
- Relevant regression coverage exists in `tests/world-autoresolve.test.cjs` and `tests/veterancy.test.cjs`; the latter already covers stack-root record sharing and world battle Veterancy participation.

### Implementation requirements

- Remove the Demon-Lord/Vassal category check from `veterancyScore`.
- Read earned stars from the canonical `veterancyRecord.stars`, falling back to mirrored `veterancyStars` / `veterancyLevel` only when the canonical count is unavailable.
- Clamp the earned star count to 0–10. Apply the existing multiplier to any member with stars greater than zero; zero stars must produce exactly 1.
- Change the power breakdown's `veterancyEligible` field to accurately indicate whether that combatant has earned at least one star, rather than whether it belongs to a privileged category. Preserve the star count and multiplier fields.
- Leave Veterancy XP generation, root ownership, fragment mirroring, and existing persistence flows unchanged unless a regression test exposes an actual tracking gap.
- Update tests to prove ordinary monster stacks and regular adventurers with the same star count receive exactly the same multiplier as Vassals/Demon Lords. Retain zero-star neutrality and the exact curve test.
- Add/extend a regression that proves an ordinary summoned stack earns/persists world-battle Veterancy through its root record and remains shared with fragments after world battle participation.
- Update `SYSTEMS.md`, this specification, `IMPLEMENTATION_LOG.md`, and durable rules in `DESIGN_DECISIONS.md` to remove the category restriction.

### Planned files

- `engine.js`: universalize only the world power calculation's star eligibility check.
- `tests/world-autoresolve.test.cjs`: test equal star multipliers across ordinary stacks, adventurers, Vassals and Demon Lords; test zero stars remain neutral.
- `tests/veterancy.test.cjs`: verify ordinary stack and fragment records already earn and share Veterancy from world battle participation.
- `SYSTEMS.md`: describe earned-star world power as universal for all combatant categories.
- `DESIGN_DECISIONS.md`: replace the prior Vassal/Demon-Lord-only rule with universal earned-star applicability.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: record follow-up scope and results.

### Acceptance criteria

- A regular creature stack with 1, 3, or 10 earned stars receives the exact same Veterancy multiplier as a Vassal or Demon Lord with the same star count.
- A regular adventurer/other combatant with the same star count also receives that exact same multiplier.
- All zero-star combatants receive multiplier 1, even if a Veterancy record exists.
- An ordinary creature stack earns world-battle Veterancy on its shared root record; fragments continue to mirror the same stars/history with no duplicate XP.
- Existing Vassal and Demon Lord results remain unchanged.
- No flat attribute bonuses, tactical skill execution, passive simulation, learned-behavior simulation, or other combat-power coefficients are added.
- The previous full configured Node suite continues to pass.
- No save-format version change, migration, or destructive persistence rewrite is introduced.

### Save/persistence constraint

This is a calculation-eligibility correction. Reuse the existing Veterancy records, stars, root ownership and fragment mirrors. No new persistent fields, save-format version change, migration, or destructive persistence change is needed.

### Implementation progress — 2026-12-26

**Status:** Complete. The world power category restriction was removed; existing ordinary-stack/adventurer Veterancy tracking was verified and preserved.

#### Implemented

- `engine.js`
  - Removed the Vassal/Demon-Lord-only condition from world `veterancyScore`.
  - Every world-battle combatant now reads the same canonical `veterancyRecord.stars`, with existing mirrored star/level fallbacks, clamped to 0–10.
  - `veterancyEligible` in the power breakdown now means the combatant has earned at least one star; zero-star members remain neutral with multiplier 1.
  - The existing logarithmic/capped multiplier remains unchanged.
- Confirmed ordinary creature progression was already tracked:
  - `summonUnit` initializes creature Veterancy records.
  - `recordVeterancyEvent` awards ordinary units battle/kill/objective XP and resolves split-stack fragments to the shared root owner.
  - `resolveWorldRaidBattle` records both sides' battle participation and winner objectives.
  - Existing root/fragment synchronization and roster persistence were retained; no duplicate tracking system was added.
- `tests/world-autoresolve.test.cjs`
  - Replaced the old Vassal/Demon-Lord-only assertion with equal-star tests for ordinary creature stacks, ordinary units, adventurers, Vassals and Demon Lords.
  - Added zero-star neutrality coverage.
  - Added three world-battle participation cycles proving ordinary split-stack root Veterancy XP/stars persist and mirror to its fragment; the same earned stars are then used by world power.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`
  - Updated world Veterancy from category-restricted to universal earned-star eligibility.

#### Key commits

- Follow-up specification-first task record: `f2c6684eb33f2f790e168c90f2042abebc8fc732`.
- Engine universal eligibility: `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`.
- Universal-calculation and shared-stack regression tests: `760472b11a3e866a7918875ecaf14130de21c2ac`.
- System documentation: `3c3b6de253750312fba86b170f67f581a7e6ff1a`.
- Durable design decision: `2764f6dbbf444470263a4e2cb304c05488104926`.

#### Validation

- GitHub Actions run **#937**, rerun of the test commit `760472b11a3e866a7918875ecaf14130de21c2ac`: **success**.
- JavaScript source/inline syntax checks: passed.
- Configured Node regression suite: **291 passed, 0 failed**.
- No save-format version change, migration, or destructive persistence change.

## Completed task: Integrate Veterancy and actual stat investment into world auto-battle power

**Status:** Implemented and CI-verified on 2026-12-25; final integration commit `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75` passed GitHub Actions run #922.  
**Task type:** World autoresolve power calculation, Veterancy integration, attribute investment integration, and Vassal combat-proxy data continuity.  
**Authorized by:** The user's explicit integration-fix instructions in this conversation on 2026-12-25.  
**Verified baseline:** Latest `main` commit inspected: `0460912f2ae671e68f1f29c8b1bc90f91e218a67`.  
**Requirements source:** The user's message in this conversation.  
**Specification gate:** This section must be committed and read back before any gameplay/source-code edits.

### Confirmed requirements — USER-SPECIFIED

1. **No flat attribute bonus for Veterancy stars.** Retain the existing design in which stars do not directly add attributes or passive perks.
2. **World auto-battle Veterancy power.** World autoresolve must include a percentage combat-power increase representing earned Veterancy improvements instead of ignoring them.
3. **Scope of the Veterancy approximation.** Apply the special Veterancy power multiplier only to Vassals and a Demon Lord when that Demon Lord is actually present in the resolved battle. Ordinary creature stacks and regular units do not receive this special individual Veterancy multiplier.
4. **No detailed tactical simulation.** World autoresolve remains a single strategic power calculation and roll. It must not execute or separately calculate individual active-skill actions, Veteran skill effects, passive modifiers, learned-behavior decisions, tactical buffs, healing, control, or debuffs. Their complex in-battle execution remains out of scope. The Veterancy percentage is the aggregate strategic representation for the special Vassal/Demon Lord cases above.
5. **Actual stat investments affect all combatant types.** Include actual stat ranks and currently invested/partial stat-point values in world power for ordinary units/creature stacks, Vassals, and Demon Lords. A higher-level creature that has earned more SP or crossed stat-rank thresholds must not calculate identically to an otherwise equivalent lower-level creature solely because its count and base creature key match.
6. Preserve the existing base creature strength, count, level, overall-rank, equipment, HP, injury, party-composition, leadership, morale, terrain, home-court, and lair-trap calculations except where change is required to integrate the confirmed additions without double-counting.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected at `main` commit `0460912f2ae671e68f1f29c8b1bc90f91e218a67`:

- `engine.js` owns `resolveWorldRaidBattle` and its local `unitPower` calculation (approximately lines 8552–8740).
- `unitPower` currently defines `veterancyScore(member){return 0;}`. Its existing `veterancyMultiplier` is therefore always 1, even though a logarithmic/capped multiplier is already present.
- `SYSTEMS.md` describes Veterancy as a world-power quality factor, but the implementation does not supply a score.
- `ensureVeterancyRecord` stores canonical earned stars at `member.veterancyRecord.stars`; `applyVeterancyState` mirrors them to `member.veterancyStars` and `member.veterancyLevel`. Stars are limited to ten.
- The existing multiplier is `1 + min(1.4, log1p(score) * 0.42)`. Reuse this existing tunable curve, feeding it earned star count for eligible Vassals/Demon Lords; do not invent a second multiplier or grant flat attributes. It yields approximately +29.1% at one star and +100.6% at ten stars.
- `combatStatRank`, `combatStatPoints`, `demonLordStatRankMultiplier`, and `characterRankMultiplier` are existing canonical helpers. `combatStatValue` combines stat-rank, overall-rank and partial point investment (`1 + points * 0.003`).
- The resolver already has a separate overall-rank multiplier. A new stat contribution must normalize attribute-rank factors against the member's overall-rank factor rather than multiplying the same overall-rank factor a second time.
- `combatStatPoints` reads `statInvestment` and legacy pools but does not explicitly fall back to `statProgress`; `statProgress` is maintained alongside `statInvestment` and must not be missed in legacy/proxy records.
- Character level-ups grant SP and call `autoInvestCharacterSP`; creature stacks automatically invest in their strongest uncapped combat attribute. Their `statRanks`, `statInvestment`, and `statProgress` are relevant world-power inputs.
- Demon Lord stat ranks and investment are stored on the player profile and resolved by the existing combat stat helpers.
- Vassal stat ranks, investment and progress are stored on the Vassal profile and copied into the combat proxy by `vassalUnitFor`. The proxy currently does not copy the Vassal's `veterancyRecord`, `veterancyStars`, or equivalent star-state fields.
- `vassalCombatStats` derives base HP/damage from race, level and rank. The new world stat multiplier must use persisted stat data directly and must not replace this existing baseline calculation.
- Relevant tests are `tests/world-autoresolve.test.cjs`, `tests/veterancy.test.cjs`, `tests/vassal-stack.test.cjs`, and the full Node test list in `.github/workflows/tactical-skill-ai.yml`.

### Implementation rules and calculation specification

#### 1. Aggregate Veterancy multiplier

- Read canonical stars from `veterancyRecord.stars`, falling back to mirrored star fields when appropriate.
- Apply it only to a Vassal (including its combat proxy) or a Demon Lord. A regular monster stack/adventurer receives a Veterancy multiplier of exactly 1, regardless of star metadata.
- For eligible members, pass the clamped 0–10 star count to the existing logarithmic multiplier curve. Record star count, eligibility and multiplier in the unit power breakdown.
- Do not execute or inspect individual Veteran skills, passive modifiers or behavior preferences to simulate tactical effects. Do not add skill slots or modify active/passive skills in this task.

#### 2. Attribute rank and investment multiplier

- Evaluate Body, Power, Magic, Mana and Knowledge.
- For every attribute with actual rank and/or investment data, combine its attribute-rank multiplier with the current partial SP investment multiplier (`1 + points * 0.003`).
- Normalize each attribute result against the member's overall-rank attribute multiplier, because overall rank is already represented separately in world autoresolve. This avoids multiplying overall rank twice.
- Aggregate available attribute results as an arithmetic mean, using only attributes for which actual stat data exists. If a combatant has no usable stat-rank or investment data, its stat-investment multiplier must be neutral (1).
- Apply the resulting multiplier to individual member power for every member type. Include contributing attributes, ranks, invested points and the final stat multiplier in the breakdown.
- Support `statInvestment` and `statProgress` without double-counting; use one as a safe fallback when the other is absent. Preserve existing legacy aliases.
- Use existing rank multipliers and SP scaling. Do not introduce new rank thresholds or level-up SP awards.

#### 3. Vassal profile continuity

- Ensure canonical Vassal Veterancy record/star count and required derived fields are available on its combat proxy.
- Keep current stat ranks, partial investment/progress and equipment available to world power calculation.
- Ensure the proxy and persistent Vassal profile remain consistent when Veterancy is updated through a world battle. Do not award duplicate XP or create divergent owner records.
- Preserve current Vassal race/level/rank base HP and damage derivation.

### Planned implementation files

- `engine.js`: add stat-investment contribution to world member power; replace the Veterancy score stub with Vassal/Demon-Lord-only star scoring; include auditable breakdown values; support partial stat progress; preserve Vassal Veterancy data between profile and proxy.
- `tests/world-autoresolve.test.cjs`: replace the obsolete expectation that Veterancy power is always 1; cover eligible/ineligible Veterancy, stat-rank and partial-investment power, and equivalent stacks with different progression.
- `tests/veterancy.test.cjs`: verify no-flat-attribute behavior and star count as the strategic Veterancy input rather than an attribute bonus.
- `tests/vassal-stack.test.cjs`: verify proxy/profile Veterancy and stat fields remain synchronized without duplicate progression.
- `SYSTEMS.md`: document implemented world-power formulas, eligible Veterancy cases, stat-investment coverage and tactical-simulation exclusions.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: maintain task record and completion evidence.
- Inspect `world-raid-scheduler.js` for any additional persistence handoff needed; change it only if tests demonstrate that the scheduler drops required progression fields.

### Acceptance criteria

- A Vassal or participating Demon Lord receives a Veterancy power multiplier based on earned stars using the existing curve; a ten-star eligible character receives the calculated percentage increase.
- Regular unit stacks/adventurers receive no special Veterancy multiplier, even if test data contains Veterancy metadata.
- Ordinary units, Vassals and Demon Lords with actual stat-rank or SP-investment differences receive different world power at the same count and otherwise-identical baselines.
- Higher partial investment increases calculated power; crossing a stat-rank threshold changes the stat contribution; overall rank is not counted twice.
- Five level-10 Slimes with their actual level-earned stat investments/rank-ups calculate stronger than an otherwise-equivalent five level-5 Slime stack.
- Missing stat data is neutral and creates no rank bonus from defaults.
- Vassal proxies retain actual Veterancy and stat progression; battle progression is not duplicated or lost.
- Existing tactical Veterancy behavior, skill replacement gates, passive modifiers and the no-flat-attribute-star rule remain unchanged.
- Existing world autoresolve behavior (single roll, no tactical clock advancement, existing casualty and condition persistence) remains intact.
- No save-format version change, migration or destructive persistence rewrite. New mirrored fields are additive and old saves without them remain valid.
- The full configured Node regression suite and syntax checks pass.

### Implementation progress — 2026-12-25

**Status:** Complete. Final code commit `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`; final configured validation run #922 succeeded.

#### Implemented

- `engine.js`
  - Replaced the world autoresolver's zero Veterancy score with earned star count for Vassals and Demon Lords actually present in the combat roster; retained the existing logarithmic/capped percentage curve.
  - Kept ordinary monster stacks and regular adventurers at a Veterancy multiplier of exactly 1, even when they carry Veterancy metadata.
  - Added a world-only average stat-power factor from actual Body, Power, Magic, Mana and Knowledge rank/investment values, normalized against the stat helper's overall-rank component to avoid double counting the overall-rank multiplier already present in world power.
  - Read both `statInvestment` and `statProgress` safely for world power, choosing the higher non-negative partial value where legacy/proxy fields disagree. This avoids losing remainder points after a rank advancement and avoids changing the shared tactical stat helper.
  - Added per-member Veterancy eligibility/star/multiplier and per-attribute rank/partial-SP detail to the battle power breakdown.
  - Copied Vassal Veterancy state to its combat proxy, hydrated it on load, routed Vassal world-battle Veterancy awards through the persistent Vassal record, mirrored the result to the proxy, and persisted it back to both records.
  - Preserved the existing Vassal race/level/rank base combat calculation and the world resolver's single power roll.
- `tests/world-autoresolve.test.cjs`
  - Added coverage for eligible/ineligible Veterancy, ten-star curve, actual stat ranks, partial investment and progress-only/stale-field cases, all combatant categories, and five level-10 Slimes outperforming an otherwise comparable level-5 stack.
  - Retained and updated the neutral behavior assertion for combatants without stat data.
- `tests/vassal-stack.test.cjs`
  - Added save/load proxy coverage for Vassal Veterancy/stat data and verified battle XP updates the persistent Vassal and proxy once.
- `SYSTEMS.md`
  - Documented the strategic power formula, special Veterancy eligibility, stat investment for all combatants, and the tactical effects deliberately not simulated.
- `world-raid-scheduler.js` required no changes; inspection confirmed the resolver's roster persistence path updates the persistent Vassal record.

#### Key commits

- Task specification, written and verified before source changes: `3cd85577698ff5cb6b6c96d08407a8d5f67be924`.
- Engine world-power and Vassal integration: `dfa3e3e6cd87264bf6b9832958bb6b2c73535c86`.
- World autoresolve regression tests: `f85a76206d3bfbf130eb41f7f2f72b76a993f771`.
- Vassal proxy persistence regression and fixture correction: `c69c5a1ce0647e746ae179999d148cca3a6a1046`, `7a8783f4127f63e83e989094797326d758517149`.
- World stat-progress fallback tests: `ca456a08e245bf2391415a89376a4cb1fc77a56f`, `e92dd3d8feb725d173dbfc56968d9dd037e0f7d6`.
- Final world-only stat reconciliation refinement: `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`.

#### Validation

- GitHub Actions run **#922** on `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`: **success**.
- `node --check` for JavaScript source and inline `index.html` scripts: passed.
- Inline `dev.html` JavaScript syntax check: passed.
- Configured Node regression suite: **290 passed, 0 failed**.
- Existing `tests/veterancy.test.cjs` no-flat-attribute / no-passive-bonus regression remained passing.
- No save-format version change, migration or destructive persistence change was made.

### Save/persistence constraint

Preserve existing saves. Use existing Veterancy/stat fields and additive proxy fields only. Do not change the save format version, migrate or rewrite saves, or make destructive persistence changes.

## Completed task: Replace dungeon tile art/catalog and assign tilesets by territory terrain

**Status:** Core tile catalog/artwork implementation and all terrain mappings supported by uploaded atlas assets are committed and CI-verified; the dedicated Hills atlas remains outstanding because the repository does not contain that asset.  
**Task type:** Dungeon tile catalog, room placement, terrain-to-tileset selection, and tile-art rendering.  
**Authorized by:** The original dungeon atlas instructions and the user's explicit terrain mapping update in this conversation on 2026-12-25.  
**Verified baseline for this follow-up:** Latest `main` commit inspected: `0d59538fd9ace421020586c358c8aa2829b35092`.  
**Requirements source:** The user's terrain/theme table and follow-up terrain instructions in this conversation.

### Confirmed requirements — USER-SPECIFIED

#### 1. Allowed dungeon tile/room types

Only the following tile types are to exist in the active dungeon tile/room catalog and placement UI. Any other tile/room type not in this list must be removed from active gameplay/placement because it has no icon in the uploaded art.

| Game tile / template | Atlas icon column |
|---|---|
| Horizontal corridor (`corridor_horizontal`) | `corridor_h` |
| Vertical corridor (`corridor_vertical`) | `corridor_v` |
| Empty space (base floor cell, `empty`) | `empty` |
| Empty chamber (`chamber`) | `chamber` |
| Throne Room (`throne_room`) | `throne` |
| Entrance marker | `entrance` |
| Core marker / Core Room | `core` |
| Horizontal trap corridor (`trap_corridor_horizontal`) | `trap_h` |
| Vertical trap corridor (`trap_corridor_vertical`) | `trap_v` |
| Wall (`wall`) | `wall` |
| Treasure Chest (`chest`) | `chest` |
| Safe Room (`safe_room`) | `safe` |
| Breeding Chamber (`breeding_chamber`) | `breeding` |
| Vault / Treasury (`vault`) | `vault` |
| Barracks (`barracks`) | `barracks` |
| Armory (`armory`) | `armory` |
| Prison Cells (retain the existing `prison_cell` template key for prisoner-system integration) | `prison` |
| Monster Den (`monster_den`) | `den` |

The user explicitly added **Wall** in a follow-up correction; it is included in the allowed list.

The atlas distinguishes the base **empty space** tile from a placed **empty chamber** room. Entrance and Core are existing floor markers rather than ordinary placeable room templates; preserve those roles while binding their visuals to the matching atlas columns.

#### 2. New room costs

The following six room types must each have **1 AP cost and 1 DP cost** for now:
- Breeding Chamber
- Vault / Treasury
- Barracks
- Armory
- Prison Cells
- Monster Den

This includes changing the existing Prison Cell and Monster Den costs to AP = 1 and DP = 1. Keep the existing `prison_cell` key so current prisoner capacity/custody logic continues to identify the room. Do not change costs for the other retained tile types unless required by a separately approved decision.

#### 3. Remove unsupported tile types

Remove all non-listed room/tile definitions from the active catalog and placement UI, and audit automated dungeon construction so it cannot continue generating unsupported templates. Repository inspection shows old catalog entries such as `trap_room`, `guard_room`, `secret_loot`, `mud`, `swamp`, `water`, `deep_water`, `rubble`, `rough_terrain`, `forest`, and `sand`; these are not in the approved icon list.

Where existing systems still refer to removed templates (for example rival dungeon construction, hidden-loot discovery, guard-room encounters, movement, or room reporting), update those code paths so they use only retained room types and do not silently recreate unsupported tile types. Preserve the distinct functional systems (loot, encounters, prisoner cells, safe resting, traps, corridor movement) where they can be implemented using the retained tiles. Do not create replacement tile types that are absent from the art.

#### 4. Terrain-driven tileset selection

1. The world territory's actual terrain determines the dungeon tileset automatically.
2. Remove the manual per-floor tileset selector; players should not manually override the tileset.
3. The selected dungeon tileset must be based on the starting/home territory's terrain and use the uploaded terrain atlas assets under `assets/dungeon/`.
4. A selected theme/tileset must be retained consistently for the dungeon floors and across saves; no manual selection is required.

**Complete terrain/theme and atlas-selection mappings — USER-SPECIFIED in the 2026-12-25 follow-up:**

| Territory terrain | Possible dungeon themes / atlas choices | Additional rule |
|---|---|---|
| `plains` | Forest, Abandoned Castle, Destroyed Village, Factory | Add Riverland tileset as an additional choice for Plains only. |
| `forest` | Forest, Abandoned Castle, Destroyed Village, Factory | Do not add Riverland solely because it is listed for Plains. |
| `desert` | Castle, Factory, Village, Desert | Add Desert tileset and remove Mines from the available choices. |
| `mountains` | Mines, Vampire Estate, Castle, Mountain | Add Mountain tileset. |
| `hills` | Mines, Vampire Estate, Castle, Hills | Add Hills tileset. |
| `volcano` | Volcano, Vampire Estate | Add Vampire Estate to the Volcano choices. |
| `arcane_rift` | Snowfield, Arcane Rift, Castle | Remove Mines and Village; add Arcane Rift and Castle tilesets. |
| `tundra` | Snow | Use the Snow tileset. |
| `mesa` | Mesa, Castle | Use Mesa and Castle tilesets. |
| `lakeland` | Lakeland, Town | Use Lakeland and Town tilesets. |
| `riverland` | Riverland, Castle, Town | Use Riverland, Castle, and Town tilesets. |
| `coastland` | Coastline, Town | Use Coastline and Town tilesets. |
| `ocean` | None | Ocean is not a playable terrain and must not receive a dungeon tileset or enter playable-territory dungeon generation. |

Keep terrain-to-theme eligibility separate from the atlas asset selected to render a theme. When more than one choice is listed, retain the existing deterministic per-dungeon selection policy so all floors use the same chosen atlas. A one-choice terrain uses that specified atlas.

Known asset-name bindings from the existing atlas inventory:
- Forest → `forest_all_tiles.webp`
- Abandoned Castle / Castle → `castle_all_tiles.webp`
- Destroyed Village / Village / Town → `town_all_tiles.webp`
- Factory → `factory_all_tiles.webp`
- Mines → `cave_all_tiles.webp`
- Vampire Estate → `estate_all_tiles.webp`
- Snowfield / Snow → `snow_all_tiles.webp`
- Volcano → `volcano_all_tiles.webp`
- Desert → `desert_all_tiles.webp`
- Arcane Rift → `arcane_rift_all_tiles.webp`
- Mountain → `mountain_all_tiles.webp`
- Mesa → `mesa_all_tiles.webp`
- Lakeland → `lakeland_all_tiles.webp`
- Riverland → `riverland_all_tiles.webp`
- Coastline → `coastline_all_tiles.webp`

**Repository verification required before implementation:** The prior atlas inventory contains no separately named Hills atlas. Inspect the current `assets/dungeon/` directory and all asset paths on the latest `main` before editing. Do not silently substitute Mountain or another atlas for Hills. If no Hills atlas exists, record that specific missing-asset blocker and leave only the Hills atlas binding unresolved; implement and test all other confirmed terrain mappings. Ocean must be explicitly excluded, not treated as an ordinary unmapped playable terrain.

### Follow-up repository verification — 2026-12-25

The follow-up started from latest `main` commit `0d59538fd9ace421020586c358c8aa2829b35092`; the required specification-first update was committed and verified as `37849b8d2872e04cfcf15990190deb442e3a50b9` before source edits.

- `engine.js` contains `DUNGEON_TILESET_OPTIONS` and `getDungeonTileset(state)`. Theme choice is deterministic from the world seed using the existing modulo-based selection; all floors share the selected theme.
- `dev.html` contains atlas display labels for the existing terrain atlas IDs and builds the image URL as `assets/dungeon/<theme>_all_tiles.webp`. The UI can describe the missing dedicated Hills atlas without changing tile rendering.
- The full recursive repository tree contains 488 paths and no path with “hill” in its name. `assets/dungeon/` contains the 15 atlases previously inventoried, but no `hills_all_tiles.webp`. The Hills-specific atlas choice therefore cannot safely be rendered yet.
- `terrain_data.js` encodes Plains, Forest, Desert, Mountains, Hills, Volcano, Arcane Rift, Tundra, Mesa, Lakeland, Riverland, and Coastland as playable terrain codes. Ocean exists only as a water-class descriptor in `index.html` and is not among the playable terrain codes.
- `tests/dungeon-tiles.test.cjs` already existed and was already included in `.github/workflows/tactical-skill-ai.yml`; no workflow edit or `index.html` terrain handoff change is necessary for this follow-up.
- No save fields, save version, migration, or persistence behavior need to change.


#### 5. Eight visual variants per tile

1. The new atlas images contain the listed tile-icon columns with eight numbered visual variants.
2. Whenever a floor tile is generated or a room/tile is placed, select one of the **eight** variants for that tile's icon at random.
3. Use the correct icon column for the tile type and the selected dungeon tileset.
4. Preserve the chosen visual variant for that tile while it remains placed; do not re-roll its art on each render.
5. A newly placed/re-placed room receives a new random variant. Existing saves that do not yet have a stored variant must continue to render safely without a save-format migration.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected latest `main` at `20f8c309afb8b10c8d59641bb9d53aa34562b027` and verified the following:

- `assets/dungeon/` currently contains 15 atlas files:
  - `arcane_rift_all_tiles.webp`
  - `castle_all_tiles.webp`
  - `cave_all_tiles.webp`
  - `coastline_all_tiles.webp`
  - `desert_all_tiles.webp`
  - `estate_all_tiles.webp`
  - `factory_all_tiles.webp`
  - `forest_all_tiles.webp`
  - `lakeland_all_tiles.webp`
  - `mesa_all_tiles.webp`
  - `mountain_all_tiles.webp`
  - `riverland_all_tiles.webp`
  - `snow_all_tiles.webp`
  - `town_all_tiles.webp`
  - `volcano_all_tiles.webp`
- The uploaded atlas layout visually shows the 18 icon columns in the table above and eight numbered variants. All listed atlas types share this layout.
- `dev.html` owns the dungeon screen's tile rendering and manual floor tileset control.
  - Current `TILE_SETS` exposes only eight legacy themes.
  - Current `TILE_COLUMNS` has 12 columns and omits the six newly requested room icons.
  - Current `tileArtStyle` points to legacy `assets/dungeon/<theme>.webp` files and selects among only three variants using a coordinate hash. These paths/variant assumptions do not match the new `*_all_tiles.webp` atlas files.
  - The floor UI exposes a manual `floorTileSet` selector and saves its selection in `floor.tileSet`.
  - The room placement dropdown uses `E.catalogs.rooms`, so removing old templates from `ROOM_CATALOG` removes them from the active placement list.
- `engine.js` owns `ROOM_CATALOG`, room placement/removal, floor creation, and rival dungeon construction.
  - Existing `prison_cell` currently has DP 3 / AP 20 and `monster_den` currently has DP 4 / AP 20; both must become 1 / 1.
  - The catalog contains unsupported definitions including `trap_room`, `guard_room`, `secret_loot`, and terrain pseudo-rooms.
  - Rival dungeon room selection currently includes unsupported templates and must be updated.
  - Existing logic contains room-name/template checks for guards, secret loot, chests, prisons, safe rooms, and monster dens; each affected path must be audited before deleting catalog entries.
  - Floor cells are created in `createInitialState`; floors can also be added through `addFloor`; rooms are placed through `placeRoom` and moved through `moveDungeonRoom`.
- `index.html` owns the outer world map and the selected territory's terrain.
  - `sendDungeonInit` currently passes starting territory ID/country data to the embedded dungeon screen but omits the selected territory's terrain.
  - The terrain ID is available from the selected world tile via `tileById.get(state.startTerritoryId).terrain`.
  - The dungeon engine state is included in the existing save payload, so optional per-tile variant fields can persist additively without changing the save format version.
- `terrain_data.js` lists terrain IDs including plains, forest, riverland, desert, mountains, hills, coastland, volcano, arcane_rift, tundra, lakeland, and mesa. `index.html` additionally defines ocean as a terrain type.
- `tools/make_dungeon_tiles.py` is a legacy generator for the old 12-column, three-variant `<theme>.webp` atlases; the new uploaded `*_all_tiles.webp` assets are already present. Do not overwrite the new assets with the legacy generator.
- The existing GitHub Actions workflow runs the Node test suite through an explicit `node --test` list and syntax-checks the inline scripts in `index.html` and `dev.html`.

### Planned implementation files

- `engine.js` — trim the active room catalog to the approved tile types, add the six requested room definitions/costs, update rival dungeon generation and every remaining reference to removed templates, store per-tile art variants additively, and derive the tileset from the passed starting-territory terrain using only approved theme mappings.
- `index.html` — pass the selected starting territory's terrain into dungeon initialization.
- `dev.html` — map all approved templates/markers to the 18 atlas columns, render from `assets/dungeon/<theme>_all_tiles.webp`, use all eight persisted variants, and remove manual tileset selection.
- `tests/dungeon-tiles.test.cjs` — verify the supported catalog, six room AP/DP costs, terrain-to-theme behavior, and eight-variant persistence/fallback behavior.
- `.github/workflows/tactical-skill-ai.yml` — include the new dungeon tile tests in the Node test run.
- `SYSTEMS.md` — document the approved tile catalog, territory-driven tileset selection, and eight-variant rendering behavior.

### Acceptance criteria

- Exactly the 18 approved tile/icon types are available to the game's dungeon tile rendering/room placement system; no unlisted template is placed by a player or rival AI.
- The original supported tile types render using the matching atlas icon columns, including the newly confirmed Wall tile.
- Breeding Chamber, Vault/Treasury, Barracks, Armory, Prison Cells, and Monster Den are available and each costs exactly 1 AP and 1 DP.
- Every listed playable terrain has exactly the user-approved theme/tileset choices, including the terrain-specific additions/removals; Plains and Forest are handled separately.
- Desert excludes Mines and includes Desert; Arcane Rift excludes Mines and Village and includes Arcane Rift and Castle; Volcano includes Vampire Estate.
- Tundra, Mesa, Lakeland, Riverland, and Coastland use the specified atlas choices.
- Ocean is rejected/excluded from playable terrain dungeon initialization and is not assigned a fallback tileset.
- The selected territory terrain is passed into dungeon initialization and automatically determines the tileset; no manual tileset control remains.
- Every newly generated floor tile and every newly placed/re-placed room receives a random variant index in the range 0–7; the art remains stable across subsequent renders and saves.
- Existing saves without art-variant data continue to load and render without changing save format/version.
- All unsupported legacy templates are removed from active placement and rival construction, and remaining gameplay paths no longer depend on those removed templates.
- Relevant new tests pass, existing regression tests pass, and both embedded HTML scripts pass syntax checks.

### Implementation progress — 2026-12-25

**Verified current code commits:**
- `engine.js` catalog, terrain helper, tile/room art-variant fields, and rival construction updates: `b46271350f950d47304ca5a370e6d4cc9e238704`.
- `engine.js` random art assignment on moved entrance/core markers: `4a65e30efd65cd449931ff3690dd1f7d1e93cf25`.
- `dev.html` renderer now uses the 18-column/eight-variant `*_all_tiles.webp` atlases and has no manual floor tileset selector: `5130da1e8d4fce56dc3f6c4c5f2f10833606fae0`.
- `index.html` passes the selected territory terrain into dungeon initialization: `ce6ad8c9b2bf60b61bba8d4f8d19056dd9da18e4`.
- Added `tests/dungeon-tiles.test.cjs`: `5ef6d2002cb9b9de38a64bd51d8fd9d77c86b0f4`, then corrected the old-save case to remove terrain too: `66f7700dd4d2df13995ef21ff402096d9154e1fb`.
- Added the dungeon tile test file to the Node CI command: `e27c26a1fd6023f4e0688d1c9485ca0e5f318eb1`.

**Verified automated validation:** GitHub Actions run #898 for commit `66f7700dd4d2df13995ef21ff402096d9154e1fb` completed successfully. The engine/inline world script syntax check, dungeon UI inline script syntax check, and configured Node test suite all passed.

**Current implementation notes:** The active catalog has 15 placeable room templates. Empty space, Entrance, and Core remain floor-cell types/markers, bringing the full rendered atlas coverage to the 18 approved icon columns. New and newly placed tiles store optional `artVariant` values from 0 through 7; older saves without this field render with a stable deterministic fallback. No save-format version change or save migration was made.

### Open blockers / implementation notes

- The user has now supplied the remaining terrain mappings. Verify whether a dedicated Hills atlas exists on the current branch. If absent, do not substitute another atlas; document and test the remaining Hills asset gap while completing every other terrain mapping.
- The exact policy for selecting among multiple theme options in a terrain's group is not explicitly stated. Use one automatically selected theme per dungeon, derived from the starting territory terrain and the game's world seed, consistently across all floors; record this as an implementation default unless the user directs otherwise.
- Preserve all current save formats and do not add a migration. New optional art-variant properties are additive; legacy missing variants should use a render-safe fallback without destructive rewriting.
- The prior trap-detection/disarming task remains separately specified below and is deferred; this task does not authorize changes to its unresolved balance values or implementation.


### Follow-up implementation progress — 2026-12-25

**Terrain mapping implementation commits:**
- `engine.js` complete playable-terrain choices and Ocean exclusion by omission from the map: `68f359b51250270307a513c9d3e195baf9f2adc0`.
- `tests/dungeon-tiles.test.cjs` full terrain matrix, per-choice atlas-file existence, Plains/Forest separation, Desert/Arcane Rift exclusions, Volcano Estate choice, and Ocean exclusion: `747dc5769a366a34bc8148885c3bb8bcd141c4ec`.
- `dev.html` explicit notice when a Hills dungeon lacks its dedicated atlas: `9c0adbc24565f8758319aa337fc48d7e0ca822fb`.
- `SYSTEMS.md` updated terrain/theme table and missing Hills asset note: `8118735735090f065df2bf5b1fa700772c788a8f`.

**Validation:** GitHub Actions workflow run `51915343200` for commit `8118735735090f065df2bf5b1fa700772c788a8f` completed successfully. Engine syntax, embedded `index.html` script syntax, embedded `dev.html` script syntax, and the configured Node regression suite all passed.

**Remaining limitation:** A dedicated `hills_all_tiles.webp` file is not present anywhere in the repository. Hills continues to select only the existing Mines / Vampiric Estate / Abandoned Castle atlas choices. The dungeon UI clearly identifies the missing dedicated Hills atlas; no other atlas is falsely substituted for it. Add the Hills atlas asset in a later task to enable the fourth Hills-specific option.



## Deferred task: Implement dungeon trap detection, avoidance, disarming, and triggering

**Status:** Specified; implementation has not started.  
**Task type:** Gameplay feature implementation.  
**Authorized by:** Explicit user instruction in the current conversation dated 2026-12-25.  
**Verified baseline:** Latest `main` commit inspected before this specification update: `f1f9df54cc8f8c6d35ad195f19db88da1ec85baa`.  
**Source of requirements:** The user's message beginning “OK for trap detection this is how it should be handled” in this conversation.  
**Evidence status:** The mechanics below are **USER-SPECIFIED**. Code locations, current behavior, and integration details remain to be **REPOSITORY-VERIFIED** before editing.

### Confirmed requirements — USER-SPECIFIED

#### 1. Detection chance

1. Every character has a **10% base trap-detection chance** for every turn they stand one tile away from a trap.
2. Class and character/monster identity can increase detection chance. Sneaky classes or types, with rogues and imps given as examples, should have higher chances.
3. Higher ranks should have higher detection chances.
4. An **S-rank character should almost never fall for a trap**.
5. Detection should be attempted on each eligible turn a character remains one tile away from the trap; it is not a one-time check merely for entering the adjacent tile.

**User-confirmed rank values (current conversation):**

| Rank | Detection chance |
|---|---:|
| B | 65% |
| A | 75% |
| S | 90% |

These are confirmed rank values and override any earlier assistant-proposed values. The 10% base chance for every character remains a separate user-specified rule. The user has not yet specified the exact chance adjustments for F, E, D, C, S+, SS, SSR, or SSS. Do not fill those gaps using the earlier assistant-proposed table.

The user has also not approved a numerical sneaky-class/type/personality bonus. Rogues and Imps are explicit examples of sneaky types that should receive a higher chance, but the exact bonus and any additional classifications remain to be determined from user instruction or a grounded implementation proposal.

Do not invent exact class, personality/type, or unspecified rank modifiers. Inspect the existing class, monster, rank, and probability systems and implement only confirmed values. Record unresolved values explicitly and seek user direction before choosing arbitrary balance numbers.

#### 2. Party behavior after detection

1. Once a trap is detected, the party must not move past it.
2. The party should prioritize disarming the detected trap rather than continuing movement.

#### 3. Disarming

1. A character can disarm a detected trap by spending **two combat turns**.
2. The disarming character must spend **all of their BP for those two turns**.
3. On successful disarm, convert the trap tile into a **regular corridor**.
4. Do not silently shorten the action, refund BP, or allow movement past the trap while the disarm action is in progress.

The exact existing combat-turn/BP accounting mechanism must be inspected before implementation. Preserve the user's stated total cost: two combat turns and all BP for both turns.

#### 4. Triggering an undetected trap

1. If a character walks onto a trap tile that has not been detected by that party, resolve an evasion roll against **every character on the stack**.
2. For a monster stack, resolve the roll for the **entire monster stack**.
3. Each character is checked using that character's evasion chance.
4. A character who fails the evasion roll loses **33% of their maximum HP**.
5. A character who passes the evasion roll takes **no trap damage**.

Do not replace the per-character checks with one aggregate stack roll. Do not calculate damage as a percentage of current HP; the specified amount is 33% of maximum HP.

#### 5. Trap reuse and post-trigger discovery

1. Triggering a trap does **not** disarm, consume, or remove it.
2. A triggered trap remains active and can trigger again for another stack.
3. After it has been triggered, the trap becomes detected/known to the party that triggered it, so the next stack does not unknowingly walk onto it.
4. This post-trigger discovery is separate from disarming: the tile remains a trap unless it is subsequently disarmed.



### User balance correction — 2026-12-25

The user explicitly set the trap-detection chances to **B = 65%, A = 75%, and S = 90%**. These values replace the assistant's previous suggestions of B = 70%, A = 85%, and S = 98%. The assistant's other proposed rank values and +10 percentage-point sneaky bonus were not approved and must not be treated as requirements.

### Acceptance criteria

- An eligible character receives a 10% base detection chance per turn while standing one tile from an undiscovered trap.
- Sneaky classes/types and higher ranks receive greater detection chances than the base case; S-rank characters are exceptionally unlikely to miss traps. Exact modifiers must be grounded in existing project data or approved before arbitrary values are chosen.
- A detected trap blocks further party movement and causes the party to prioritize disarming.
- Disarming consumes two combat turns and all BP available to the disarming character for those turns, then changes the trap tile to a regular corridor.
- Walking onto an undetected trap resolves a separate evasion check for every character in the moving stack, including every member of a monster stack.
- Each failed evasion check causes damage equal to 33% of that character's maximum HP; each successful check causes zero trap damage.
- Triggering does not remove or deactivate the trap.
- After triggering, the party that triggered it knows the trap location, and a subsequent stack belonging to that party will not unknowingly walk onto it.
- Existing save compatibility is preserved. No save-format change, migration, or destructive save-data rewrite is allowed without explicit user approval.
- Relevant tests cover detection probability inputs/eligibility, party movement blocking, disarm duration and BP cost, per-member evasion and damage, trap reuse, and post-trigger party knowledge.
- No gameplay implementation begins until the current implementation and relevant tests have been inspected and the specification's file/test plan is grounded in the repository.

### Repository inspection findings — REPOSITORY-VERIFIED

The following files and behaviors were inspected at the verified baseline `f1f9df54cc8f8c6d35ad195f19db88da1ec85baa`:

- **`engine.js` is the primary implementation file for dungeon and combat behavior.**
  - `ROOM_CATALOG` defines `trap_corridor_horizontal`, `trap_corridor_vertical`, and `trap_room` (approximately lines 106–125).
  - `moveUnitOnMap` and `moveUnitPartyOnMap` are out-of-combat dungeon map movement APIs (approximately lines 622–670).
  - `normalizeUnitStack` stores monster stack count, per-creature `unitMaxHp`, aggregate `hp`, and aggregate `maxHp` (approximately lines 757–775).
  - `RANK_INDEX` defines the order F, E, D, C, B, A, S, S+, SS, SSR, SSS; `rankFactor` currently scales by 12% per index step (approximately lines 1470–1477).
  - `movementTileRule` uses trap-corridor orientation metadata when enforcing corridor direction (approximately lines 2185–2199).
  - `combatAttributes(unit).evasion` already provides a per-unit evasion percentage clamped from 1 to 100 and accounts for Body stat, size, wounds, localized injuries, perception penalties, pain, and status effects (approximately lines 2206–2219). This is the existing evasion value to evaluate as the basis for trap-evasion checks.
  - `startCombat` initializes the invading party's shared `partyState`, including `discoveries`, `trapsAttempted`, and `trapsTriggered` (approximately lines 5736–5865).
  - `prepareMovementTurn` and `spendUnitMovement` allocate and spend each unit's turn BP (approximately lines 6600–6640).
  - `recordPartyRoomDiscovery` (approximately line 7318) currently handles trap entry. It uses objective-level `raidProfile.trapChance`; on a trigger it damages only the single moving member `e` for 15% of that member's max HP. It records the trap in `trapsAttempted`, which prevents the same party from attempting that trap again. This does not satisfy the new per-character detection, per-stack evasion, 33%-max-HP damage, or reusable-trap requirements.
  - The invading party's `routeStep` and exploration movement logic (approximately lines 7040–7060 and 7720–7785) choose and execute movement. `recordPartyRoomDiscovery` is called after movement.
  - `party.knownTraps` is initialized and populated by the existing Rogue Spy reconnaissance/report-sharing system (approximately lines 7430–7525). That is scouting intelligence, not the requested adjacent-per-turn character detection mechanic.
- **`data/race_monster_catalogue.js`** contains race-specific creature definitions, including the Cinder Imp (`oni_imp`) and its evasion stat. **`data/monster_catalogue.js`** contains base monster definitions.
- **`class-catalogue.js`** loads the 185-class compressed catalogue; **`skill-system.js`** builds the class skill/playstyle catalogue. **`SYSTEMS.md`** documents class playstyle preferences and existing trap avoidance/path-scoring behavior, but does not document the requested per-character adjacent detection and disarming system.
- **Tests:** `tests/monster-stack.test.cjs` covers stack behavior and stack HP foundations; no dedicated dungeon-trap test file exists. `.github/workflows/tactical-skill-ai.yml` runs the Node test suite with `node --test` and will need the new trap test file added.

### Planned implementation files

- `engine.js` — integrate per-turn adjacent detection, party stop/priority, two-turn disarming with full BP consumption, per-member evasion rolls and damage, trap reuse, and post-trigger party knowledge using the current dungeon/combat architecture.
- `tests/dungeon-traps.test.cjs` — add focused regression tests for each acceptance criterion, including monster stack individual rolls and HP accounting.
- `SYSTEMS.md` — document the implemented trap detection, disarming, triggering, and party-memory behavior once verified.
- `.github/workflows/tactical-skill-ai.yml` — include the new tests in the automated Node test command.

No source/gameplay files have been edited. File paths above are verified; additional integration points may be added to the plan only after inspecting their actual use.

### Repository inspection required before implementation

Inspect the latest `main` implementation to identify the actual files and systems responsible for:
- Dungeon map/tile representation and trap state.
- Party and monster-stack movement/pathfinding, including movement stop/priority behavior.
- Character turn scheduling and combat-turn/BP consumption.
- Character class, monster type/personality, and rank data.
- Evasion chance and maximum-HP damage calculations.
- Party-specific visibility/discovery memory and its save/load behavior.
- Existing dungeon/trap tests and test-running commands.

Record the actual file paths and existing behavior here before source edits. Do not guess filenames or assume that an existing trap-detection mechanic exists. If trap detection does not yet exist, implement it through the repository's established architecture rather than relying on unverified legacy notes.

### Open implementation details — UNVERIFIED / ASSUMPTION

These are not new user requirements and must be resolved by repository inspection or user input where necessary:
- Exact values for ranks F, E, D, C, S+, SS, SSR, and SSS. Confirmed values are B = 65%, A = 75%, and S = 90%, with a separate 10% base chance for every character.
- The precise numerical bonus for sneaky classes/types or personalities. Rogues and Imps are confirmed examples of sneaky types, but no bonus amount has been approved.
- Whether detection chance is rolled independently for each character each eligible turn, and how multiple successful detectors in one party combine into party knowledge. The stated base chance is per character; do not silently turn it into a single party-wide base roll.
- The existing game's exact definition of a tile being “1 tile away” (use its established adjacency/distance rules).
- The exact BP accounting representation for two combat turns. The cost must still equal all BP for both turns.
- How party discovery is represented and persisted, and how post-trigger knowledge should apply to later stacks in the same party.
- Rounding behavior for 33% of maximum HP, following existing damage conventions unless a conflict requires clarification.

### Save/persistence constraint

Preserve existing save compatibility. First determine whether trap discovery state is already represented in the save model or can be represented without changing the save format. If a save-format change or migration appears necessary, stop before making that change and obtain explicit user approval.

## Completed task: Establish repository-backed development records

**Status:** Complete  
**Task type:** Documentation/process only  
**Baseline:** `f84d2bcdae72e83be7a81091068f52e322e809ac`

The original documentation bootstrap created the project implementation records and documented the source-of-truth rules. See the entries in `IMPLEMENTATION_LOG.md` and durable rules in `DESIGN_DECISIONS.md`.

### Historical blocker update

The exact missing final instruction from Diplomacy System Design (4) remains unavailable. The user has now independently supplied the trap-detection mechanics in the current conversation; only the trap requirements written under the current task above are authorized for implementation. Do not infer any of the still-missing dungeon-artwork or unused-tile requirements from other chats, summaries, or assistant recollections.

## Mandatory pre-code documentation gate
## Current follow-up: close remaining integration-test failures (2026-12-26)

**User request:** Fix the remaining implementation/test failures from the shared-combat integration run.

### Requirements and acceptance criteria

1. World dungeon fallback garrisons use the canonical Human body baseline and class-preferred item catalogue. Their expected attack power is computed from the actual item equipped and the shared rank/Power model; tests must not assume a specific F-rank material's rating. Weapons remain flat damage and are not counted a second time as general equipment.
2. One-off intelligence trade money follows the same buyer/seller semantics as Intelligence Supplier Agreements: the buyer is debited and seller is credited in the selected denomination. For a player sale to a country, country silver/copper/gold decreases and player currency in that same denomination increases. No denomination conversion occurs.
3. A stale-quote regression mutates the seller's dossier/report data while the quote is still within its one-day lifetime; it must fail with a seller-dossier/report-list validation error, with no funds or reports transferred. The independent expiry rule remains: a quote expires at the start of the next in-game day and an unchanged quote must fail as expired.
4. No gameplay balance formula is weakened to satisfy a stale test. Update only incorrect assertions/fixtures when they conflict with the already documented directional trade semantics or actual catalogue entries.
5. Full acceptance run: both JavaScript syntax checks pass and the repository's full integration workflow passes all tests with zero failures. Existing save compatibility is preserved; no save schema/version bump.



---

## Current task: Connect rival Demon Lords to the existing intelligence market and diplomatic intelligence agreements; correct home-defense presence

**Status:** Implemented and CI-verified. **Final main commit:** `d9eb9547ac48a4c8eafab64c62cf746c80c967d8`. **Validation:** Tactical skill AI checks run #1286, 398 passed, 0 failed.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `7e8eca1c9a0c09e4b56fea21683065bde1907ce8`.  
**Verified key baseline files:**  
- `engine.js` = `d80c9a96c3febc133d504d2af56afadf9219d6f0`  
- `index.html` = `793c17b124ab5c4c0ac55d7f9ccbe51269bb4b32`  
- `rival-runner.js` = `2dfe376820cb074263e33510c4104f866545a63f`  
- `rival-worker.js` = `f3f7373ac2fad3a94b21a3d943fb6d2a92389836`  
- `world-raid-scheduler.js` = `9ef3b20abf8a5f57c7f090219ced3275cda8e657`  
- `demon-lord-simulation.js` = `622b1e75e24c7a75660388007518061284e4f952`  
- `tests/intelligence-system.test.cjs` = `23593d04ace6f38319bfda5c69af43879bf9b692`  
- `tests/rival-world-raid-integration.test.cjs` = `a14c4b5cccaab3e3f8afae5cf578a322bdf477c3`  

### Corrected feature scope — USER-CONFIRMED

1. **Personal training is not a feature.** Do not add a training action or invent one. Demon Lords become stronger through their existing level/XP requirements, Demon Lord stat points, unit progression, and Veterancy.
2. **Do not add a separate Demon Lord XP action.** XP/leveling/stat investment is a distinct progression concern to audit separately. It is not part of this intelligence-market task. Do not silently change the Demon Lord level requirements or stat-investment rules here.
3. **Territory conquest and annexation are deferred to the War Update.** Do not implement conquest now.
4. **Personal combat is not a strategic action.** The world auto-battler must include a Demon Lord as an ordinary participating combatant when that Lord is physically present at the territory/dungeon being attacked. Do not add a separate `personal_combat` action.
5. **Autonomous intelligence trading is required now.** Rival Lords must use the existing one-off intelligence purchase/sale options when legal and strategically appropriate.
6. **Autonomous diplomatic intelligence deals are required now.** Rival Lords must use the existing Intelligence Sharing Agreement and Intelligence Supplier Agreement through their current diplomacy, relationships, and intelligence systems.
7. **War opportunity analysis is deferred to the War Update.** Do not implement it now.
8. **Formation and deployment are not being specified for implementation in this task.** The current implementation is a fixed three-party roster partition plus generic dungeon-raid dispatch. This task records that distinction but does not invent new formation or mission rules.
9. **Do not recruit evolved creature forms.** Preserve the strategic summon filter that recruits base forms only. Creature evolution must happen through the existing base-creature progression/evolution system.
10. Do not turn unused playstyle preference labels into standalone actions unless the user has explicitly defined the corresponding feature. In particular, do not implement personal training, personal combat, conquest, or war opportunity analysis as actions.

### Repository-verified existing systems to reuse

- `engine.js` already implements one-off `quote_intel_trade` and `complete_intel_trade` actions, seller/buyer validation, price calculation, quote expiry, currency transfer, dossier/report copying, provenance, and duplicate-purchase prevention.
- `engine.js` already implements `intelligence_sharing` and `intelligence_supplier` treaties, mutual Bond eligibility for sharing, supplier direction/currency, 90-day terms, weekly billing, payment default, report delivery, and agreement persistence.
- Rival Demon Lord simulations already run through `runRivalTurns()` in `rival-runner.js`, with the same engine action generator/executor used on the page and in the Worker.
- Rival simulations currently receive compact intelligence target snapshots for Vassal field operations, but the action generator does not offer one-off market trades or diplomatic intelligence treaty actions.
- The existing market and diplomacy implementation treats the simulation's `s.player` as its acting Demon Lord and `countryId` as the country counterparty. The rival AI must use that same existing engine pipeline, not create a second market or treaty system.
- Main-world country intelligence and treasury are shared world data. The rival integration must not turn a stale per-Lord copy into an authoritative country ledger. Any rival sale/purchase, treasury change, or delivered country dossier must be applied to the canonical shared world state exactly once.
- Current rival raid roster preparation shares a Lord-ID context when preparing same-day battles. If a Lord has an outgoing expedition and a separate force attacks the Lord's home dungeon in the same processing window, the restricted marching roster can be reused for home defense. The home-defense roster must instead be based on actual physical presence: include the Lord and local garrison if the Lord did not travel with an active expedition; exclude the Lord from home defense only when the actual travelling roster includes that Lord. Keep outgoing march rosters restricted to eligible marching members.

### Confirmed AI behavior requirements — USER-SPECIFIED

#### A. One-off intelligence market

- Use the existing quote-then-complete flow. A completed AI trade must call the same authoritative quote/validation/transfer mechanics as the player UI.
- Allow both directions:
  - **Buy:** rival Demon Lord purchases a neighboring/known country's already-acquired dossier bundle about a target.
  - **Sell:** rival Demon Lord sells information it has already acquired to a neighboring/known country.
- Preserve the existing target restrictions (country/ruler or adventurer party), currencies (gold, silver, copper), Knowledge/quality/notoriety/morality pricing, one-day quote expiry, duplicate prevention, and full source provenance.
- Do not reveal facts absent from the seller's acquired dossier. Do not fabricate a report or allow copied intelligence to become a new original source.
- A trade is only a candidate when the relevant counterparty is a valid neighbor/known diplomatic contact, the seller actually owns a non-empty dossier/report bundle, the buyer does not already hold an equal-or-better bundle, and the buyer can afford the quoted price.
- AI can choose not to trade. Avoid repeatedly paying for the same information or repeatedly offering a sale already completed.

#### B. Diplomatic intelligence agreements

- Rival AI must be able to propose the existing `intelligence_sharing` and `intelligence_supplier` agreements to eligible neighbor/known country counterparts.
- Use the existing relationship calculations, Bond/trust/fear, leader personality, country faction/alignment, and existing diplomacy offer acceptance path. Do not bypass acceptance or force treaties.
- Intelligence Sharing Agreement must continue to use its existing bilateral Bond threshold (60 in both directions), two-way report delivery, 90-day duration, and no retroactive transfer.
- Intelligence Supplier Agreement must continue to use the existing one-way supplier/buyer direction, Knowledge-locked weekly rate, selected currency, prepayment, weekly billing, final partial period, 90-day expiry, and payment-default termination.
- Consider whether the rival should buy intelligence from a country or sell/supply its own intelligence to that country. Require legal currency balances and use existing supplier billing. Do not create debt or currency conversion.
- Do not propose an agreement already active with that country. Do not issue duplicate proposals on every cohort turn. Keep rejected/expired history and retry only after a sensible in-game cooldown.
- Deal preferences must respect the existing ten playstyles and leadership traits. Intel Broker should strongly favor appropriate intelligence trades/deals. Other styles may use them at lower weights when their greed, diplomacy, pragmatism, caution, deceitfulness, aggression, and actual relationship/intelligence situation make the decision sensible. Do not force all styles to behave identically.
- AI must use its **own neighbor/contact relationships**. It must not treat player-to-country Bond as the rival Lord's relationship. Seed or calculate the rival-to-country relationship using the existing diplomacy relationship rules and persist the rival's resulting relationship state in its own unified Demon Lord record/simulation save.

#### C. Shared world and Worker integration

- Build compact per-Lord diplomatic context from the actual neighboring/known countries around the Lord's home territory, not simply the five largest countries globally.
- Context may include only the information needed for legal AI decisions: country and living leader identity; faction; neighbor status; existing relationship values; leader traits/Knowledge; the country treasury's gold/silver/copper; and country-owned reports/dossiers the AI is legally able to buy.
- The rival's own intelligence reports/dossiers and transaction history remain in its existing persistent Demon Lord simulation record.
- Country reports/dossiers, balances, treaties/contract state, and copied report provenance remain in the canonical world/diplomacy/intelligence state. Synchronize updates from Worker and page-thread execution without duplicate transfers or overwriting newer country data.
- Do not persist the full global world registry into every Demon Lord save. Do not introduce a parallel authoritative intelligence market or country registry.
- Keep one-off trades and treaties on the same engine code paths as player diplomacy. Any required AI-only adapter must be a narrow wrapper over those existing functions.
- Use deterministic identifiers/decision keys and cooldown state so the same cohort replay does not duplicate a completed transaction.

#### D. Correct home-defense physical presence

- Keep separate marching and home-defense roster contexts for a Lord when both contexts are needed in one world-turn scheduler pass.
- Outgoing expedition rosters remain restricted by current travel/escort rules.
- A home-defense roster contains the Demon Lord if the Lord is alive and was not included in an active travelling expedition; it also contains the Lord's living Vassals and local garrison according to the home-defense roster builder.
- If the Demon Lord actually travelled with the outgoing party, do not spawn the same Lord again as a home defender.
- The defender context must never accidentally reuse a restricted marching roster merely because both contexts share the same Lord ID.

### Explicit exclusions

- No personal-training action.
- No separate strategic personal-combat action.
- No territory conquest/annexation.
- No war opportunity analysis.
- No evolved-form summoning.
- No new army formation/deployment rules in this task. Preserve the current automatic Vassal grouping, attached-stack escort rules, three-party cap, target selection, and raid behavior except for the physical-presence roster correction above.
- No Demon Lord level requirement, XP formula, level-up requirement, stat-point amount, or stat-investment balance changes in this task.
- No save schema/version migration or destructive rewrite.

### Planned implementation files and tests

- `engine.js`: rival AI market/deal candidate actions and execution adapters over existing quote/complete and treaty methods; prevent duplicate agreements/transactions; retain existing base-form-only recruitment.
- `index.html`: construct compact per-Lord neighbor/relationship/intelligence context from canonical world data and apply compact market/diplomacy updates from Worker or page execution to the canonical shared world.
- `rival-runner.js` and `rival-worker.js`: pass per-Lord context to the same strategy callback, preserve simulation-owned contracts/relationships, publish compact canonical-world updates after saved batches.
- `world-raid-scheduler.js` and `index.html`: role-separated attacker/defender roster access and actual-presence filtering for same-window outgoing raid and home defense.
- `tests/rival-diplomacy-ai.test.cjs` (new): legal buy/sell, quote/complete provenance, no hidden facts, affordability, duplicate prevention, neighbor filtering, relationship/playstyle weighting, existing sharing Bond gate, supplier direction/payment/expiry/default, persistence, and deterministic replay.
- `tests/rival-world-raid-integration.test.cjs` and/or focused scheduler tests: one Lord simultaneously associated with an outgoing party and a home defense; included when he stayed home; excluded only when he actually travelled; full local garrison remains.
- `tests/demon-lord-simulation.test.cjs`: action selection respects playstyle preferences and does not introduce excluded actions.
- `IMPLEMENTATION_LOG.md`: actual file changes, acceptance results, commit SHAs, syntax checks, test suite and CI results.

### Acceptance criteria

- Rival AI generates one-off buy/sell actions only when a genuine owned source bundle, valid known counterparty, target, currency, buyer funds, and quality improvement exist.
- AI executes all successful transactions through the existing quote and complete pipeline; stale/invalid quotes fail without partial payment or dossier transfer.
- Country treasury/balance and country-side copied dossier/report updates reach the canonical shared world exactly once; rival-owned copies and its own money persist through the unified Lord record.
- Rival AI can propose both existing intelligence agreements, uses the actual rival-to-country relationship, observes sharing's bilateral Bond >=60 rule, uses the current offer acceptance calculation, and respects 90-day/weekly supplier terms.
- AI trade/agreement choices vary by playstyle and personality and react to neighbor relationships and available intelligence; Intel Broker has the strongest preference.
- Repeated cohort turns do not duplicate purchases, completed sales, active contracts, or pending proposals.
- Worker and page-thread paths produce the same resulting transactions and state updates.
- No AI receives information that the seller has not acquired; copied intel retains original source, immediate source, acquisition and transaction/agreement provenance.
- A rival Lord present at home is included in home defense even if a different party from that Lord has an outgoing expedition in the same processing window. A Lord included in the actual travelling roster is not duplicated at home.
- Existing marching restrictions and home-garrison rules remain intact.
- No personal training, personal-combat action, conquest, war-opportunity analysis, evolved-form recruitment, formation rewrite, or Demon Lord leveling/stat balance change is introduced.
- Existing intelligence, diplomacy, rival cohort, world raid, autoresolve, and configured regression suites pass without unrelated regressions.
- No save schema/version change or destructive migration.

### Save/persistence constraints

Preserve existing save compatibility. Keep per-Lord relationships, agreements, market history, and purchased/sold bundles in the existing rival simulation save/unified Demon Lord record. Keep country-side dossiers, report copies, treasury changes, and source provenance in the canonical shared world intelligence/economy state. A compact delta may be used to communicate changes from the Worker, but it must be reconciled against the live canonical state before commit; it is not a second source of truth. If a schema change is necessary, stop and request approval.

### Follow-up resolution — remaining integration failures

- The world-garrison test now derives expected attack power from the same preferred-weapon assignment function used by the garrison generator, instead of assuming one material's F-rank rating. The flat-weapon calculation is unchanged.
- One-off sale money was verified against the existing buyer/seller contract: a country buying a player's intel pays from its chosen denomination and the player receives that denomination. The test now asserts the country balance decreases and player balance increases; gold remains unchanged during a silver sale.
- The stale-quote test now changes seller dossier metadata in-place while the quote remains within its one-day lifetime. The independent expiry regression still verifies that unchanged quotes expire at the beginning of the next day.
- Final GitHub Actions run 52055321240 on commit 7e8eca1c9a0c09e4b56fea21683065bde1907ce8: 391/391 tests passed; 0 failures. JavaScript syntax and embedded dungeon UI syntax checks passed.
- This follow-up required correcting regression fixtures/assertions only; the underlying payment direction, one-day expiry rule, and garrison flat-damage calculation were already consistent with the documented rules.


### Implemented outcome — VERIFIED ON MAIN

- Added rival Demon Lord one-off intelligence market actions for both **buy** and **sell**. Candidates require a neighbor/contact with an actual seller-owned report/dossier bundle, an information upgrade for the buyer, a valid denomination wallet, and sufficient funds. Execution uses the existing quote-then-complete functions, prices, expiry, provenance, and duplicate-bundle validation.
- Added rival proposals for the existing **Intelligence Sharing Agreement** and **Intelligence Supplier Agreement**. Sharing continues to require bilateral Bond >=60 and uses the normal proposal/acceptance pipeline. Supplier proposals retain supplier direction, Knowledge-locked weekly rates, denomination, first prepayment, weekly billing, partial final period, 90-day term, and payment-default termination.
- Intel Broker has the strongest explicit preference. Other playstyles can choose the actions at lower weights, with personality traits and the actual rival-to-neighbor trust/Bond relationship affecting weights and diplomacy acceptance. Candidate contacts are the neighboring countries around the Lord's home territory; no five-largest-country fallback is used.
- Rival AI diplomacy and intelligence now use the acting rival Demon Lord's own persistent ID. Rival reports, dossier copies, transaction source identities, proposals, and relationship records no longer use the player Lord's identity by mistake.
- Rival simulations receive a compact neighbor-scoped country/leader/wallet/intelligence context in both page-thread and Worker execution. Shared country wallet/report/transaction changes return as compact deltas and are reconciled into canonical world state exactly once using a deterministic cohort delta ID. The full global registry and shared market snapshot are stripped from the saved per-Lord simulation; each Lord's own relationships, treaties, dossier, and transaction history remain in that Lord's existing save.
- Corrected daily diplomacy ticking and country proposal/response paths to use the rival's own relationship endpoint. Added cooldowns for completed or rejected market/deal attempts and prevents duplicate active/pending agreements. First-time trade/deal opportunities are not incorrectly suppressed by a zero-day cooldown marker.
- Split same-window rival attacker and home-defender profile contexts. The home defender roster is the full local roster filtered only by member IDs on active travelling expeditions. The Demon Lord remains home when not physically included in a travelling party, and is not duplicated if he actually travelled. A lone living Demon Lord may defend his dungeon.
- Preserved base-form-only creature recruitment. Evolved creatures remain progression outcomes, not recruitable forms.

### Confirmed exclusions preserved

- No personal-training action or separate XP/training action.
- No territory conquest/annexation or war-opportunity analysis; both remain deferred to the War Update.
- No separate strategic personal-combat action; physical participation is determined by the world battle roster.
- No new army-formation or specialized-deployment system. Existing automatic three-party Vassal grouping, attached-stack rules, dispatch cap, and raid selection remain unchanged.
- No evolved-form recruitment.
- No Demon Lord XP/level requirements, XP formula, SP award, or stat investment balance changes.
- No save schema/version migration or destructive save rewrite.

### Final files and validation

- `engine.js` — acting-rival identity for intelligence ownership and diplomacy; buy/sell candidate actions; Intelligence Sharing/Supplier proposal actions; quote/complete and treaty execution adapters; cooldowns and duplicate prevention.
- `index.html` — compact neighbor context, canonical shared-market delta application with exactly-once IDs, separate marching/defender roster contexts.
- `rival-runner.js`, `rival-worker.js` — per-Lord diplomacy context, daily treaty processing, simulation-state isolation, and compact result deltas.
- `world-raid-scheduler.js` — actual home-defender roster provider and single-Demon-Lord defender eligibility.
- `tests/rival-diplomacy-ai.test.cjs` — buy, sell, transaction owner isolation, relationship-gated sharing, supplier contract direction/prepayment, Intel Broker weighting.
- `tests/rival-world-raid-integration.test.cjs` — home roster removes only members physically listed on travelling expedition, including Lord only when he actually travelled.
- GitHub Actions run **#1286**: [Tactical skill AI checks](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52057161464) — **success**, **398 passed, 0 failed**.
- No save-format version change, migration, or destructive rewrite.


## Follow-up task: Wire the dedicated rival home-defender roster into the live scheduler path

**Status:** Implemented and CI-verified on main; see completion record below.
**Date:** 2026-12-26 (America/Los_Angeles).
**Verified main baseline:** `a58faac13f1e802b951f03bba23a56cba7279cde`.
**Current relevant blobs:** `index.html` = `7044a46fc456021082d5a5cdf2d25d69ceebdebc`; `world-raid-scheduler.js` = `98eee6f0b85e74e8f96352a415c942d15e6d4a37`; `rival-runner.js` = `c46daecac73ffe9cf139a64240fe41a4ee2e20b3`; `tests/rival-world-raid-integration.test.cjs` = `cf37d790b448f03eb84b0755e808f585f52276f5`.

### Confirmed existing behavior

- The rival raid-profile loader in `index.html` constructs two separate projections for each relevant Lord: a restricted `marchingActor` and a full local `defenderActor` whose roster is filtered by actual travelling member IDs.
- `world-raid-scheduler.js` already prefers `options.getRivalDemonLordDefenderActor` for rival-owned dungeon defense and falls back to `options.getRivalDemonLordActor` only when the dedicated callback is unavailable.
- The live `WorldRaidScheduler.processDay()` call in `index.html` currently supplies only `getRivalDemonLordActor`; it does not supply `getRivalDemonLordDefenderActor`. Consequently the real page integration falls back to the scheduler/marching projection instead of using the separate full home-defense projection.
- The live page wrapper for `onRivalRaidRosterUpdated` currently forwards only `id` and `roster`, dropping the scheduler's third `role` argument. The profile loader uses `role === "defender"` to refresh its defender projection immediately.
- Existing tests cover the roster-building/filter helper and scheduler logic in isolation, but do not prove that the actual page adapter passes the defender getter and role argument through.

### Confirmed requirements — USER-SPECIFIED / CLARIFIED

1. Do not add a separate Demon Lord personal-combat strategic action. Physical participation is determined by the actual battle roster.
2. When an enemy attacks a rival Demon Lord's home territory/dungeon, the living Demon Lord must be included as a defender whenever he is physically at home.
3. Exclude the Demon Lord from home defense only when his own ID is present in the member IDs of an active travelling expedition. An outgoing expedition made up of his Vassals/units must not make the Lord disappear from home.
4. Use the full home-defense roster for defense: the living Lord, eligible living Vassals, and local garrison. Keep the current restricted marching roster for outgoing expeditions.
5. If the Lord actually travelled with the outgoing party, do not duplicate him as a home defender.
6. Forward role information from the scheduler roster-update callback so defender updates are reflected in the defender actor during the same processing window and persisted once at profile completion.
7. Do not change the world autoresolver's battle model, combat participation rules, raid target selection, or army grouping policy beyond wiring the already-implemented role-specific roster correctly.

### Required implementation

- In the live `WorldRaidScheduler.processDay()` options object in `index.html`, add `getRivalDemonLordDefenderActor: id => raidProfiles.getRivalDemonLordDefenderActor(id)`.
- Change the `onRivalRaidRosterUpdated` adapter in `index.html` to forward all three parameters: `(id, roster, role) => raidProfiles.onRivalRaidRosterUpdated(id, roster, role)`.
- Keep `getRivalDemonLordActor` bound to the marching actor; do not swap the two projections or merge them into one roster.
- Add an integration regression that exercises the actual scheduler options adapter (or a small exported/testable adapter helper) and proves:
  - a Lord below level 10 who stays home is present in the defender roster while his Vassals/units are marching;
  - a Lord who appears in the actual travelling member IDs is absent from home defense;
  - unattached local garrison units stay in the home roster and are not silently replaced with the marching subset;
  - defender roster updates forward the `"defender"` role and refresh the correct defender projection;
  - outgoing marching roster behavior remains unchanged.
- Re-run the relevant rival world-raid integration and scheduler regressions, JavaScript syntax checks, and configured CI workflow. Record only observed results in the implementation log.

### Explicit exclusions

- No personal-training action or separate XP/training action.
- No territory conquest/annexation or war opportunity analysis; both remain deferred to the War Update.
- No independent personal-combat strategic action.
- No new formation, role-slot, reinforcement, reserve, garrison-assignment, or specialized-deployment rules.
- No evolved-form recruitment; base creatures evolve through normal progression.
- No changes to Demon Lord XP, leveling, stat-point, Veterancy, or stat-investment rules.
- No save schema/version change, migration, or destructive rewrite.

### Acceptance criteria

- The live page passes the dedicated defender-roster callback to the scheduler.
- The scheduler uses the separate full home-defense projection for rival-owned dungeon defense, rather than falling back to the restricted marching projection.
- The Demon Lord is included when he stayed home even if another party containing his Vassals or units is travelling.
- The Demon Lord is excluded only when his ID is physically present in an active travelling expedition's member list.
- Local non-marching garrison units remain eligible home defenders.
- The scheduler's `"attacker"` / `"defender"` role is preserved through the page callback and reflected in same-window roster refresh/persistence.
- Existing outgoing march limits, Vassal-to-slot distribution, attached-stack escort rules, and dungeon target selection are unchanged.
- Relevant integration tests, scheduler tests, syntax checks and configured CI all pass.
- No save-format version change or migration.

### Implementation completion — verified

- The live page now passes both marching and home-defender actor providers to the scheduler through the tested page adapter.
- The page-to-profile callback preserves the `attacker` / `defender` role.
- Page and Worker runner cache versions are synchronized. The regression suite checks these URLs.
- Current main preserves the completed implementation from commits `0a41354721db3f192f7e123f492654a9e0ac7bc9`, `fca646989866b91d4dd5555c8ea8ed80db285c7a`, `18bbed281449497e1c400b0f8c3a66da0517567e`, `0ff0703a827f7c6ba9c0a16b61491178392fabce`, `a3948ae4ef8778055882807218eb60ce0e8f7ad6`, and `fb2e931b6edb629ab0635cbcf8f6512a7b8f771a`.
- GitHub Actions run `52057913100` (**399 passed, 0 failed**) and the later current-main run `52058039461` (**399 passed, 0 failed**) both passed. GitHub Pages run `52058037975` succeeded. No save migration or version change.


---

### Final integration addendum: Canonical shared diplomacy contracts and proposals

**Status:** Implemented and CI-verified on main. Canonical contract persistence, actor-scoped processing, cross-Lord visibility, and per-Lord save isolation are tested. Final full suite: 402 passed, 0 failed (run #1318).

#### Required canonical ownership

- `state.dungeonState.world.diplomacy` is the single canonical location for Intelligence Sharing Agreements, Intelligence Supplier Agreements, diplomatic proposals, contract status/terms, expiry, payment/default state, and shared diplomacy history/country treaty references.
- A rival's own directed Trust/Bond/fear relationships and its own diplomacy day-processing cursor remain in that Lord's existing unified Demon Lord simulation save. Do not store rival-to-country relationships in the player relationship record or overwrite another Lord's values.
- Rival proposals/treaties must identify their owner/acting Demon Lord explicitly (e.g. `actorId`/existing `fromCountryId`). Legacy player agreements with no actor marker remain owned by `player`.
- Each rival simulation can see the canonical shared proposals/treaties and country diplomacy records needed for duplicate prevention and counterparty decisions. These shared records are read-only unless their `actorId` matches the acting Lord; only that Lord's contracts/proposals are processed or mutated during its cohort. Other Lords' and player-owned contracts remain visible but are not treated as this Lord's.
- When rival turns are processed, only that actor's active contracts may be ticked for that actor's simulated day. Another Lord's or player's agreement must never have its billing, expiry, or daily relationship effects advanced by the wrong Lord's cohort.
- New proposals, accepted/rejected outcomes, new treaties, changes to treaty status/terms/payment cursors, and country treaty references must return to canonical `state.dungeonState.world.diplomacy` as compact deterministic upserts. Merge by stable record ID; do not replace arrays wholesale from a stale per-Lord snapshot.
- The canonical store must keep country-facing contract state exactly once. Rival private simulation saves must strip the hydrated shared contract/proposal arrays and retain only their actor-private diplomacy cursor and relationship/fear data. On load, reattach the latest canonical actor-scoped contracts to the Lord's private state.
- Existing active/expired player treaties and any other rival contracts must survive context hydration and delta merge unchanged.
- The player diplomacy UI/API and all non-rival systems continue to read the same canonical `state.dungeonState.world.diplomacy` structure; no parallel diplomacy registry is permitted.
- Preserve current contract semantics: Sharing requires bilateral Bond >=60, has the existing 90-day/two-way rules, and does not retroactively copy reports. Supplier agreements keep the current direction, Knowledge-based weekly rate, selected currency, prepayment, weekly/final-partial billing, 90-day expiry, and payment-default termination.
- Keep deterministic delta IDs and exactly-once application. Multiple rival cohort saves in a batch must not duplicate a treaty, proposal, country treaty ID, billing, or history event.

#### Planned code and tests

- `engine.js`: stamp new treaty records with the acting owner; expose/retain actor-scoped treaty/proposal processing without changing player legacy behavior; preserve actor-private diplomacy cursor/fear separately from canonical contract arrays.
- `index.html`: include a canonical diplomacy snapshot in the compact rival context; reconcile treaty/proposal/history/country-record upserts by record ID and merge them into `state.dungeonState.world.diplomacy` exactly once.
- `rival-runner.js`: attach only the current Lord's contracts/proposals; strip shared contract arrays before per-Lord serialization; persist actor-private fear/relationships/cursor; emit canonical diplomacy upserts from each Lord result.
- `rival-worker.js`: preserve the same context/delta path as page execution.
- `tests/rival-diplomacy-ai.test.cjs`: prove a proposal and accepted treaty appear in canonical world state after Worker/page delta application; another Lord sees the active record and does not propose a duplicate; a rival cannot tick another Lord's or the player's supplier billing/expiry; supplier billing is processed once; private relationship/cursor data survives each Lord save.
- Re-run the full configured CI workflow and update implementation log/spec with the observed final results.

#### Acceptance criteria

- Canonical world diplomacy exposes all successful rival-created Intelligence Sharing and Supplier agreements and their pending/rejected/accepted proposals.
- A rival simulation save does not contain a duplicate authoritative copy of shared treaty/proposal/history arrays.
- Rival contract processing is actor-isolated and deterministic; no contract is billed, expired, or trust-adjusted twice by processing another actor's cohort.
- The player diplomacy view and all other systems observe the same canonical treaty records.
- Existing player treaties and all existing diplomacy regressions remain unchanged.
- No save schema/version migration or destructive save rewrite.


## Audit finding: Demon Lord autonomous XP and playstyle stat investment

**Status:** Repository-verified gap identified; correction not implemented in this audit. No training action is required or proposed.

### Current behavior

- `addXP()` increments a Demon Lord's XP and total XP; it does not invoke `levelUp()`.
- The canonical Demon Lord `levelUp()` path checks both the next XP threshold and the level-specific player/monster kill requirements. It grants 5 SP and increases AP/DP capacity.
- Rival cohort turn-end processing advances diplomacy/intelligence and refreshes unit Veterancy, but does not invoke the Demon Lord's `checkLevelRequirements()` / `levelUp()` path after XP is awarded.
- Calculated world battles route Demon Lord rewards through generic `grantCharacterXP()`, which calls `levelUpCharacter()` (generic 1-SP level-up) rather than the Demon Lord-specific `levelUp()` requirements and `investDemonLordStat()` model.
- Generic `autoInvestCharacterSP()` prioritizes stats by class/role, not by `playstyle.id`. Its generic character stat set is also different from the Demon Lord's Body, Magic, Knowledge, Creation, and Alchemy stats.

### Required direction

- Do not add personal training or a separate XP/training action.
- All XP sources must feed the existing Demon Lord progression rules consistently. Once XP and kill requirements are satisfied, the rival simulation should automatically process the canonical Demon Lord level-up, including the existing 5-SP award and AP/DP changes.
- Stat-point investment must use the Demon Lord-specific stat set and a confirmed playstyle-to-stat priority map, rather than generic class/role priorities.
- Preserve the existing Demon Lord XP formula, level-specific kill requirements, Veterancy separation, and SP amounts unless the user explicitly changes them.
- Add tests for kill XP, passive unit/Vassal XP, XP threshold without sufficient kill requirements, successful autonomous level-up, SP awards, playstyle-specific allocation, and persistence across cohort reloads and world-battle roster synchronization.

**Relevant implementation locations:** `engine.js` functions `addXP()`, `checkLevelRequirements()`, `levelUp()`, `grantCharacterXP()`, `levelUpCharacter()`, `autoInvestCharacterSP()`, and Demon Lord `investDemonLordStat()`; `rival-runner.js` `onLordTurnEnd`; `engine.js` calculated world-battle progression.


#### Implementation completion — verified on main

- The actual Diplomacy UI's canonical store is `state.dungeonState.world.diplomacy`; the rival context builder now reads that engine-world object while still using the outer world map atlas/cohort index for home-territory neighbors. Worker and page-thread results merge back into this same canonical store.
- Rival-created treaty, proposal, and history records carry their acting Demon Lord `actorId`. Legacy records recovered from a pre-integration per-Lord simulation are attributed to that Lord during first load; existing player records without an actor marker remain player-owned.
- Rival relationship values, fear relations, diplomacy day cursor, and resolution sequence remain per Lord. Shared treaty/proposal/history arrays and country-side treaty IDs remain only in the canonical world store and are stripped from each Lord's simulation serialization. The engine loader may recreate an empty, uninitialized registry shell; it does not restore the global countries, leaders, reports, market, or contract arrays into each Lord save.
- Supplier billing, treaty expiry, daily relationship effects, and proposal expiry are filtered by treaty/proposal owner. One Lord's cohort cannot debit another Lord's buyer, expire their agreement, or advance their relationship. Country-generated proposal cooldowns use a per-actor map, so the player's cooldown and another rival's cooldown do not suppress the current Lord. Rival cohorts do not run the world's unrelated country-to-country deception sweep.
- A Lord's compact Worker/page context is now reconciled after both daily contract processing and `tickIntelOperations()`, so same-cohort Vassal report returns, dossier changes, country wallet movement, transactions, delivery-ledger updates, and treaty/proposal/history changes all reach the shared batch context before the final delta is built.
- Canonical deltas upsert contracts/proposals/history by stable record ID, merge country treaty IDs and per-actor cooldown maps, and are applied once using the deterministic cohort delta ID. Delivery-ledger entries include both new and modified keys. A subsequent Lord sees the already merged active/pending contract and does not generate a duplicate agreement proposal.
- Final new regression coverage verifies: a foreign Lord's supplier contract is neither billed nor expired by this Lord; country proposal cooldowns are distinct per rival; rival-created treaties/proposals and country updates reach the shared context; a second Lord sees an active shared contract and avoids a duplicate; and per-Lord save/load preserves private relationship/cursor data without serializing authoritative shared contract/country/market records.

**Final gameplay/test commit:** `3d93a130a662710e0b6d010f9e350b25598d658f`.  
**Final validation:** GitHub Actions Tactical skill AI checks run [#1318](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52058631500) — **success**, **402 passed, 0 failed**. GitHub Pages build [#2387](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52058630718) — **success**. No save schema/version migration or destructive rewrite.


## Current task: Rebalance creature health against the real combat formulas; restore Wolf natural damage; exclude returned expeditions from home-defense travel locks

**Status:** Requirements specified before gameplay/source edits.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-code main commit:** `c584a950ee82aac22ac978dea2b6236967c633df`.  
**Pre-code IMPLEMENTATION_SPEC.md blob:** `a1a6a8733e261c7ac72504a4d3f9f17b8f6b8d5f`.  
**Save rule:** Preserve existing save compatibility; do not add a save-version bump or migration.

### Confirmed user requirements

1. **Do not recalculate or flatten creature natural-damage values as a balancing method.** Preserve each catalogue creature's authored natural base damage and the existing evolution-stage damage growth. Remove the previous non-humanoid stack-size cap that constrained aggregate natural damage to the single Primordial Dragon's 68-point reference. Keep humanoid natural/base damage at 1 and Demon Lord base damage at 5, as already specified.
2. The universal **Wolf's natural base damage is 7**, restored from the pre-combat-rework catalogue at commit `ae6eb59939458d12898141575410c135abef850b`. It must not be 1. Universal Slime remains at least 1 (currently 1).
3. The canonical Human base-character template must have **45 base HP**, including `baseStats.hp`. The canonical Demon Lord and all 11 Demon Lord race profiles must remain at **100 base HP**, including `baseResources.hp` and `baseStats.hp`.
4. Rebalance the base HP of every universal and race-summon creature around the actual combat pipeline, not around a fixed Dragon damage cap. A creature's base HP is per individual; a stack's total HP is per-individual HP multiplied by its actual count. Stack count already multiplies aggregate attack output in the shared physical/spell formulas, so do not multiply per-individual HP by maximum stack size a second time.
5. The health calculation must account for the existing flat weapon rating conversion, stat-rank scaling, Power/Magic scaling, staff percentage, ordinary skill output, body size, defense and physical/magical resistance. The existing combat rules remain authoritative:
   - Physical: `(base damage + weapon rating / 100) × Power scaling × skill coefficient × attacker count`.
   - Magical: `base spell damage × Magic scaling × (1 + staff rating / 10000) × attacker count`.
   - Weapon rating remains flat damage (1,000 rating = +10 damage); it is not a damage multiplier. A 1,000-rated staff adds 10% to the spell/effect output.
6. Use a representative same-rank attack profile derived from actual rank equipment values and the existing stat-rank multipliers. Size and defensive profile may increase the individual health pool, but the result must remain bounded by practical combat time-to-defeat: ordinary same-rank attackers should generally need several successful attacks, large S-rank Dragons and Golems should have the largest base health pools and require materially more attacks, strong burst/ultimate skills should still matter, and normal encounters must not drift toward 100-hit fights. S-rank Dragons/Golems must be visibly tougher than ordinary same-rank creatures.
7. Generated evolution forms must inherit the new root HP calibration and continue using the existing evolution HP multipliers. Their natural damage and existing evolution damage progression must not be altered by the HP balancing pass.
8. Existing saved creature stacks must receive the current catalogue per-individual/max HP through normal hydration without losing their current health percentage, individual-stack HP allocation, injuries, Veterancy, evolution or equipment. No destructive save rewrite or schema migration.
9. In the live rival home-defense preparation, an expedition whose `missionStatus` is `returned` must not contribute travelling member IDs, even if its status field is still `arrived`. Keep the existing physical-member-ID rule for active `in_transit`, `encounter` and genuinely deployed `arrived` expeditions.

### Health calibration model to implement and regression-test

Use the shared combat's actual rank multipliers and catalogue weapon progression as the reference, rather than hard-coded creature damage caps. The expected same-rank standard attack reference should include a representative physical skill (coefficient 1.5, from the existing generated active-skill range) and a representative spell base (40, the midpoint of the generated spell range), each using the exact rank's flat weapon/staff value and the current Power/Magic stat-rank multipliers. Calibrate individual HP against the stronger expected normal physical/magical lane, then apply bounded size and defensive-profile factors. Keep an explicit modest elite multiplier for S-rank Dragon/Golem roots so they are the largest base-health profiles. Record the implemented constants in SYSTEMS.md and cover the resulting expected hit ranges in tests. This is an HP rebalance only: catalogue natural damage remains species-authored, with the explicit Wolf restoration above.

### Required implementation files and tests

- `data/monster_catalogue.js`: Human base HP 45; Wolf base damage 7 and matching baseStats.damage.
- `data/race_monster_catalogue.js`: remove the 68-point non-humanoid natural-stack damage cap for both roots and generated evolutions; calibrate per-individual HP for all 140 universal/race roots before generating evolutions; keep humanoid and Demon Lord damage rules unchanged.
- `engine.js`: synchronize current catalogue HP into saved creature stacks during normal hydration while preserving health ratios and individual HP; do not alter their natural damage as part of hydration.
- `rival-runner.js` and `index.html`: centralize or share travelling-member extraction and exclude `missionStatus: "returned"` before building home defenders.
- `tests/creature-base-data.test.cjs`: replace the obsolete 68-point stack cap assertions with regressions for Human/Demon Lord HP anchors, Wolf 7 / Slime 1 damage, preservation of natural damage above the old cap, health scaling across ranks/sizes, largest S Dragon/Golem HP, stack total-HP behavior, and evolution HP propagation.
- `tests/creature-evolution.test.cjs` or focused engine tests: verify saved-stack HP recalibration preserves the current HP percentage and individual HP state.
- `tests/rival-world-raid-integration.test.cjs`: verify returned expeditions (including `status: "arrived", missionStatus: "returned"`) do not remove the Lord or returned members from home defense, while genuinely deployed expedition IDs still do.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and `IMPLEMENTATION_LOG.md`: document the confirmed HP anchors, real-formula health model, preserved natural-damage rules, returned-expedition behavior, actual files/tests/commits, and observed validation results.

### Acceptance criteria

1. Human base HP and baseStats HP are exactly 45; Demon Lord and each Demon Lord race profile remain exactly 100 HP and baseResources HP.
2. Wolf and Wolf baseStats natural damage are exactly 7; Slime natural damage remains at least 1.
3. No non-humanoid root or evolved form is truncated to `68 / maxStack`; authored natural damage and existing evolution damage multipliers remain intact.
4. All 140 base summonable creature roots receive rank-, equipment-, stat-, skill-, size- and defense-aware HP. S-rank Dragon and Golem roots have the largest base HP pools. Evolved forms inherit the balanced root HP through the existing 1.35 / 1.8 / 2.4 stage multipliers.
5. A representative same-rank attacker does not one-shot large S-rank Dragons/Golems, and ordinary same-rank creatures do not require anything approaching 100 successful attacks. Regression tests assert the actual expected ranges using the current shared formulas.
6. Existing saved stacks adopt current per-individual/max HP on hydration while preserving current HP percentage and individual member HP distribution; no save version change/migration.
7. A returned expedition never marks its member IDs as travelling for home-defense exclusion, even when its expedition status is stale `arrived`; genuine deployed expeditions still exclude only their listed members.
8. Existing race, equipment, combat, evolution, raid and save-compatibility regressions continue to pass.


## Current task — Make intelligence the gate and recovery path for rival raids; connect ORDER dossiers to raid targeting

**Status:** Requirements specified; implementation not yet started.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `6bdf641d3549f01cebea161d8762dde804d5c00b`.  
**Pre-code spec blob:** `974bca24e05c1e40cf5d51fccea2cdce4dc4fc0a`.  
**Save rule:** Preserve existing save compatibility; no schema/version migration or destructive save rewrite.

### Confirmed user requirements

1. A rival Demon Lord with no known dungeon targets must not dispatch a world raid. An empty or missing `knownDungeonIds` list means **zero known targets**, never permission to target every registered dungeon.
2. When a rival has no known raid targets, its strategic objective must switch to gathering intelligence. Where a legal Vassal, AP, supplies, and target are available, the cohort AI must prioritize Vassal intelligence operations over ordinary non-intelligence strategic actions until it has discovered a raid target. Intel gathering must work for all playstyles, not only Intel Broker.
3. Ensure rival AI can actually obtain dungeon targets to investigate. Build its candidate intelligence target list from real registered world dungeon sites as well as the existing ORDER dungeon registry. Use real site IDs and names, preserve target Knowledge/facts where available, and avoid inventing sites. Do not expose these candidate records as already-known raid targets.
4. When a rival Vassal intelligence operation successfully returns a report identifying a dungeon, persist that discovered dungeon ID onto the rival Demon Lord record and its scheduler actor. Only report-backed, sufficiently confident and non-stale discoveries may become raid targets. Existing saved rival intelligence dossiers/reports should be usable to reconstruct the known-target list safely.
5. Scheduler actor refresh must not overwrite newly earned target knowledge with an old empty list. Conversely, an explicitly refreshed empty list must remove targets whose intelligence has expired; do not preserve expired targets indefinitely in the scheduler cache.
6. Connect ORDER country intelligence to automated raid targeting. The country-specific ORDER dossier/report for a dungeon must be consulted by `siteKnownToCountry` (or a shared helper used by it). A valid report can make a dungeon known to that country even when the legacy `knownToCountryIds` field has not been separately populated. Reports remain owner-isolated: another country’s dossier must not reveal the target.
7. ORDER intelligence confidence and staleness must affect eligibility/selection. A report and its matching dossier must each have at least 35% confidence and remain within the report's own `staleAfterTurns` window (fallback 24 turns); the dossier age may shorten but never extend that window. Prefer fresher and more confident reports when comparing known targets. A stale or unusable report alone must not unlock a target. Public knowledge and explicit country ownership/visibility remain valid independent knowledge sources.
8. Preserve existing raid travel, dispatch, autoresolve, and battle persistence pipelines. No new raid party/formation mechanics. No changes to the player's own intelligence rules.

### Implementation scope to inspect/change

- `world-raid-scheduler.js`: remove the empty-list omniscience fallback; require explicit membership in `knownDungeonIds`; extend country site-knowledge evaluation to inspect the matching ORDER country dossier and its latest relevant report, including confidence and staleness; use that report quality in target scoring where appropriate.
- `index.html`: include actual registered dungeon sites in rival intelligence candidate snapshots; retain real IDs/tile linkage/rank; ensure the candidate set is large enough for the existing per-Lord action generator; pass/reconcile current known-dungeon state into rival simulations and scheduler actor registration.
- `rival-runner.js`: derive rival known dungeon IDs from its own report-backed fresh dossiers/reports after the intelligence tick; persist the discovered IDs on the unified Demon Lord record; pass the current target knowledge into action generation; make refresh behavior honor explicit updates, including an empty list.
- `engine.js`: mark legal dungeon intelligence operations as the forced/priority objective when the rival has no known raid targets, while keeping the existing Vassal mission requirements, AP/Zenny/food/equipment gates, Knowledge calculation, report provenance, and normal operation completion.
- `demon-lord-simulation.js`: when the action list contains a legal action explicitly marked as the required raid-intelligence objective, select from those intelligence actions before ordinary actions. Preserve normal weighted playstyle behavior when the rival already has known raid targets or no legal intelligence action exists.
- Tests: `tests/world-raid-scheduler.test.cjs`, `tests/rival-world-raid-integration.test.cjs`, `tests/intelligence-system.test.cjs`, and/or a focused rival-intelligence scheduling test. Add ORDER dossier-to-target coverage to the scheduler suite.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`: document durable rules and actual implementation/test/commit results.

### Acceptance criteria

1. Empty/missing rival `knownDungeonIds` dispatches no raid, even when many dungeon sites are registered and public. A non-empty list dispatches only to matching IDs.
2. A rival with no known targets chooses a legal dungeon intelligence operation ahead of unrelated available strategic actions, regardless of playstyle; its raid scheduler still dispatches nothing during that state.
3. The rival intelligence candidate builder exposes real registered dungeon sites by their exact scheduler site IDs, allowing Vassals to investigate targets that can later be raided.
4. Completing a rival Vassal dungeon intelligence operation with a valid report updates the unified Lord's `knownDungeonIds`; the actor refresh receives the same list. Save/load and page/Worker paths preserve it.
5. A report or dossier below 35% confidence, or outside the report/dossier freshness window, does not authorize a raid. Newly refreshed report state can remove an expired ID from the scheduler actor.
6. A country with a current, usable report/dossier for a dungeon can select it for an ORDER raid even if `knownToCountryIds` is empty; a different country without a report cannot. Stale or zero-confidence reports do not unlock the site; public/owned/explicitly-known access still works.
7. Regression tests cover no-target suppression, forced intel objective across playstyles, target discovery/persistence, ORDER country isolation, confidence/staleness, and unchanged ordinary targeting.
8. Existing configured integration tests and JavaScript/embedded HTML syntax checks pass. No save-format version change or migration.


## Current task — Periodic named-adventurer party membership reorganization

**Status:** Requirements recorded before gameplay/source-code edits; implementation and regression validation pending.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-code main commit:** `91617b99f1b0bc42affa7de69d07ceb0d046099d`.  
**Pre-code spec blob:** `cf33900fae678556daf5261646960b6d17f1a0f2`.  
**Save rule:** Preserve existing save compatibility. No save-version bump, migration, destructive rewrite, or duplicate party registry.

### Confirmed user requirements and implementation scope

1. Add a general-purpose, autonomous system that occasionally transfers individual named adventurers between existing parties. This fills the current gap where membership is initially partitioned but is not later optimized.
2. Run the reorganization pass on a **10 in-game day cadence**, not on every turn or every day. Persist the next due day under the existing world expedition scheduler so saves, reloads, and multi-day advances do not cause repeat or missed runs.
3. Prefer a party that offers the member better interpersonal relationships (Trust/Bond), fame/renown, reputation, and organization/cohesion. Existing party-level explicit organization/cohesion/morale data should be honored when present; otherwise derive a lightweight cohesion/organization estimate from the existing member relationship records rather than introducing a second organization system.
4. A character must be strongly motivated to leave a party when their Trust/Bond toward the leader or fellow members is severely damaged, especially when existing relationship records show a betrayal. Low Trust/Bond is on the game's 0–100 scale; do not interpret it as a signed numeric score. Relationship direction matters: use the member's relationship toward the teammate and account for the teammate's reciprocal relationship where useful.
5. Restrict transfers to existing parties in the **same country**. This task is party reorganization, not country migration. Do not create parties, change country affiliation/population, or transfer a member into a party belonging to another country.
6. Only move living, active, available named adventurers. Do not move characters or parties that are travelling, in combat/encounters, awaiting a world-raid resolution, on an intelligence/raid mission, or otherwise unavailable. Do not disturb any in-flight expedition roster or mission roster.
7. Preserve valid party sizes and references: parties remain within the existing 2–20-member model; do not reduce a source below two members; do not exceed a destination's 20-member limit; keep every member ID unique across party rosters; update both party `memberIds` arrays and the character's `partyId`; replace a departing leader with a remaining member. Country-wide active/adventurer population counts remain unchanged.
8. Keep the pass bounded: evaluate only on its due 10-day cadence, select only worthwhile moves, cap the number of transfers per pass/country, and prevent a party from repeatedly sending or receiving multiple members in one pass. Use deterministic seeded selection so the same save/seed/day does not reroll membership decisions.
9. Preserve all unrelated systems: party goals, party decision scheduling, raids, migrations, guild affiliation, combat, intelligence, and existing relationship progression. Do not create a parallel relationship store or duplicate full-world registry.

### Acceptance criteria

1. A new/legacy scheduler initializes an additive next-reorganization day and does no party-member scan before it is due; after each pass it advances the due day by exactly ten in-game days, including when the world advances across multiple days in one call.
2. An eligible member can move to a better same-country party based on the combined relationship, fame/renown, reputation, and organization/cohesion appeal. Members with severely low Trust/Bond toward their current party, especially a leader/teammate who betrayed them, receive a strong leave preference and can leave even when the destination's non-relationship appeal is only comparable.
3. Members with healthy relationships do not churn between parties for negligible differences. Parties do not reshuffle randomly when no reasonable improvement exists.
4. Active missions, expeditions, encounters, unavailable/dead members, non-active parties, source parties with only two members (unless a safe reciprocal exchange is explicitly implemented), and full destination parties are protected.
5. Every successful move updates both party rosters and the member's `partyId`, repairs the source leader if necessary, preserves country membership/population counts, and produces no duplicate, orphaned, or oversized roster entries.
6. Work is bounded by the due cadence and a documented small transfer cap; no per-turn optimization loop or scan of world territories is introduced.
7. Add focused deterministic regression tests for cadence, relationship/fame/organization preference, betrayal/low Trust/Bond motivation, active mission/travel guards, size/cap limits, leader replacement, and roster consistency. Run relevant tests and syntax checks, record actual outcomes and commit SHAs in `IMPLEMENTATION_LOG.md`, and document only confirmed durable rules in `DESIGN_DECISIONS.md` / `SYSTEMS.md`.
8. No save schema/version migration and no unrelated game balance or scheduler behavior changes.


### Extension: Vassal character health baselines are part of the same health rebalance

The shared summon catalogue does not cover the separate `VASSAL_RACE_BASELINES` used for named Vassal characters. Treat these as included in the current user request: retain the Human Vassal base at the canonical 45 HP anchor; replace legacy arbitrary race HP values with race-relative baselines derived from the calibrated, rank-normalized creature-family HP pools, normalized against the Human-family median and anchored back to 45 HP. Apply the Vassal profile's own size, authored natural damage, and Tank role as bounded durability factors so larger/stronger Vassal races do not collapse to near-identical HP. Remove the Slime Vassal 1,000,000-HP override. Keep existing Vassal level/rank growth, race damage, speed, size, roles, relationships, and recruitment rules unchanged. Existing saved Vassals must keep their health percentage when their max HP is refreshed by normal hydration. Regression-test all supported Vassal races, Human=45, Dragon above the Human anchor, smaller Fairy below it, finite non-immortal Slime HP, rank/level scaling, and preservation of saved HP ratio.

Also ensure the creature HP reference applies the actual rank-specific Power and Magic stat ranks. The race creature stat assignment order is `Magic, Mana, Body, Power, Knowledge`; thus S-rank roots have Magic/Mana at S and Power/Body/Knowledge at A. Physical and magical reference lanes must use the corresponding stat multipliers separately rather than assuming both attributes share the overall creature rank.

## 2026-12-26 — Rival Demon Lord world-battle ownership, combatant stat fidelity, and progression persistence

**Status:** Approved implementation scope; specification committed before gameplay/source edits.  
**Base main commit:** `81bcb009c261b4740c90d50128b5fb9589b9ccb4`.  
**Save compatibility:** Preserve existing save format; no schema migration or version bump.

### Confirmed requirements

### User clarification — Vassal intelligence unlock

- The Demon Lord learns that Vassals can undertake field-intelligence expeditions as soon as either Knowledge reaches D rank or the Demon Lord reaches level 3. Meeting either condition is sufficient; A-rank Knowledge is not required.
- The loyal Vassal's own level-10 minimum, required equipment and sufficient supplies remain prerequisites to actually dispatch that Vassal. They do not delay discovery of the feature.
- Cover both independent unlock paths, the pre-unlock state, and the retained Vassal operational checks in regression tests.

1. **Use the actual combatants and their own combat data.** The world autoresolver receives the individual members actually assigned to each battle. Every member's own stat ranks and investments/progress, current level/rank, equipment, damage and spell inputs, available skill data, size, health pool/count, resistance/defence fields, veterancy, and creature profile must remain attached to that member throughout power calculation and result persistence. Do not average a party's stats, replace individual values with owner-level values, or use `unitKey` as a stat record. `unitKey` is only the canonical creature-catalogue identifier used to load the correct creature form/profile and its abilities.

2. **Preserve the exact rival roster ownership.** Rival Demon Lord units, Vassals, and attached unit stacks must carry transient owner-Demon-Lord identity into the resolver so kill credit can be attributed to the correct persistent owner. This owner marker is battle context metadata; it must not become a duplicate ownership registry or be required as a new save field.

3. **Correct passive Demon Lord XP ownership.** When the Demon Lord is absent from the battle, only kills credited to that Demon Lord's own participating units/Vassals can generate their passive share. Award 2% of the victim's existing calculated kill XP when the battle takes place in that same Lord's territory, otherwise 1%. The share is additive to the participating unit/Vassal's normal battle XP, is credited to that exact Lord's authoritative simulation record (not automatically to the player), and does not generate extra Veterancy. If that same Lord actually participates in the battle, that Lord receives no passive share. External Adventurers and another Lord's units must not be attributed to the wrong owner. Preserve the existing player-owner behavior and existing kill-XP formula.

4. **Round-trip awarded progression through the canonical engine helper.** Rival roster write-back must use the engine's existing shared world-battle progression-copy helper rather than maintain a second divergent progression-field list. Persist each actual combatant's awarded XP/total XP, level, SP, stat ranks/investment/progress and other actual stat fields, current rank, creature catalogue identity/profile fields, skills where applicable, and existing Veterancy state. Keep combat condition/status/injury/equipment synchronization as it is. Ensure attached Vassal proxy and stack records remain synchronized with their canonical Vassal/stack owners.

5. **Process creature evolution on the owning rival's normal simulation turn.** World raid combat must award the existing battle XP, stat-point investment, and Veterancy but must not add a second evolution/milestone tracker or attempt to run a tactical creature-profile simulation. A rival creature that crosses an evolution level threshold in a world battle retains its actual level and invested stats; its owning Demon Lord's next normal simulation turn advances it to the catalogue form appropriate for that level. The changed `unitKey` identifies the current creature catalogue profile; it is not a second set of stats. Load the evolved form's catalogue profile/abilities through the existing hydration path without re-awarding battle XP, SP, or Veterancy.

6. **Keep Human Adventurer progression on the existing shared route.** Battle XP must continue through the existing character progression function so eligible named Adventurers level, auto-invest stat points, specialize, and unlock class skills through the existing class progression system. Do not create a second continuously running Adventurer progression process. Add regression coverage confirming the existing route remains effective and awards progression once.

7. **Keep strategic autoresolve lightweight.** The world battle remains the existing aggregate strategic calculation; do not simulate individual active/passive skill effects, tactical healing, buffs, debuffs, control, or tactical turns as part of this task.

### Acceptance criteria

- Regression tests prove that battle power uses each participating rival member's own combat stats/equipment/profile inputs and that the round-trip preserves those values and progression fields for the correct persistent unit/Vassal/leader.
- Regression tests prove passive XP is awarded to the correct absent rival owner for that owner's unit and Vassal kills at 2%/1%, is suppressed when that owner is in the battle, is not credited for external/other-owner kills, and creates no duplicate Veterancy.
- Regression tests prove battle XP, SP/stat investment, level and Veterancy survive rival roster write-back and reload; an evolution threshold is resolved once on the owner's next normal turn using the saved level and current `unitKey`.
- Regression tests prove named Adventurer battle XP continues to trigger normal level/class-skill progression once.
- Existing battle XP allocation, kill-credit weighting, Veterancy award formulas, player behavior, strategic outcome model, and save compatibility remain unchanged.
- Run focused world-autoresolve, rival-world-raid integration, and Demon Lord simulation tests plus JavaScript syntax checks. Record actual results and all commit SHAs in `IMPLEMENTATION_LOG.md`; update `SYSTEMS.md` and `DESIGN_DECISIONS.md` only for confirmed implemented behavior.


## Current task — Diplomatic cross-border adventurer party and member movement

**Status:** Requirements recorded before gameplay/source-code edits; implementation and regression validation pending.  \
**Date:** 2026-12-26 (America/Los_Angeles).  \
**Verified pre-code main commit:** `d576e002070e03e4edcc540c117d8ec1fccc3077`.  \
**Pre-code specification blob:** `f6b8a389bc57f9850de8841944e0934eaeaf362c`.  \
**Save rule:** Preserve the existing save format. No save-version bump, destructive rewrite, or duplicate party/country/diplomacy registry.

### Confirmed user requirements and implementation scope

1. Extend the existing ten-day named-adventurer party reorganization review. Do not add another daily or per-turn optimizer. Cross-country whole-party and individual-member moves occur only during this bounded review/cadence.
2. Allow two distinct move types:
   - **Whole-party migration:** Move an entire existing party to a different country through the existing world-expedition travel/migration path. Keep its party identity and roster; update ownership/population only after arrival/completion, not at dispatch.
   - **Individual transfer:** Move one active named adventurer from their source party into an existing foreign party in a different country. Update the member's country and party IDs, both party rosters, and both countries' active/adventurer/population counts.
3. Cross-border movement is permitted only when the destination explicitly permits foreign adventurers and the source/destination countries have a reciprocal friendly, cooperative, or allied stance. Reuse the current Order foreign-adventurer permission and bilateral country-relationship data; do not invent diplomacy treaties or treat one-sided friendliness as mutual cooperation. Hostile, at-war, unfriendly, neutral, missing, or one-sided relationships block foreign movement.
4. Favor countries with better standing/opportunity. Include source and destination country reputation/attractiveness as well as party fame, renown, reputation, organization/cohesion, and the member's directional Trust/Bond fit. Country-level bilateral cooperation is an eligibility gate, not an invitation to move into a hostile/closed destination.
5. Poorly governed/low-reputation countries should be more likely to lose whole parties or individual members to a more favorable, mutually friendly/cooperative destination. Friendly countries may also occasionally exchange members/parties to reinforce or help each other even when the source is not at the absolute reputation floor, as long as the destination is demonstrably more attractive and accepts foreign adventurers.
6. Keep the chance genuinely small for ordinary voluntary cross-border movement. Severe member-level betrayal or very low Trust/Bond may increase an individual's willingness to leave, but must never override country-level diplomatic permission. Whole-party exodus is more likely from very low source-country reputation and requires a meaningful improvement in destination standing/attractiveness.
7. Preserve the existing same-country reorganization behavior, ten-day cadence, transfer cooldowns, deterministic seeded decisions, bounded candidate scans, and move caps. Cross-border activity must share/enforce those per-pass budgets rather than multiply work with a new full-world scan.
8. Only active, living, available party members and active parties may move. Exclude parties/members on a raid, intelligence mission, migration, travel, encounter, tactical resolution, or any other unavailable status. Prevent whole-party and individual movement from selecting the same party/member in one review.
9. Preserve valid rosters: whole-party migration maintains its ID and all members; individual transfers require the source party to retain at least two members, destination capacity at or below 20, unique member IDs, and correct leader succession. Do not change vassal/government-head records through this field-party path.
10. Country accounting must remain consistent. A cross-border individual transfer removes exactly one adventurer from source `adventurerIds` and source current/active/adventurer counts, adds exactly one to the destination, updates the member's `countryId`/`country`/`partyId`, and leaves global population/active totals unchanged. Whole-party migration keeps using the existing arrival-time accounting path exactly once. Rebuild country rank pools after a completed move.
11. Emit bounded scheduler/event history for party migration dispatch/completion and individual foreign transfers, including source/destination country and party IDs and the reason.
12. Do not change existing player manual diplomacy controls, diplomatic relationship progression, party mission behavior, save compatibility, or the already-implemented same-country party movement.

### Acceptance criteria

1. No cross-border move occurs without reciprocal friendly/cooperative/allied country stances and explicit destination foreign-adventurer permission. Tests cover every eligible stance, one-sided stance, missing stance, hostile/at-war, and denied entry.
2. A low-reputation country can occasionally send a whole party to a more attractive friendly destination through the existing expedition/migration path; the party remains in its source country while in transit, then all party/member country references and population counts change once on arrival.
3. An individual can occasionally move into a stronger existing party in a more attractive foreign country; both rosters, member country/party IDs, leader succession where applicable, country active/population/adventurer counts, and rank pools are consistent.
4. Better country standing/party appeal increases destination preference. Ordinary moves remain uncommon and deterministic. Severely unhappy or betrayed members are more willing to move, subject to diplomatic permission and capacity.
5. Friendly/corporative exchange may happen without an extremely low source reputation when the destination is clearly more favorable; bad-standing countries have a stronger exodus tendency. No movement occurs when destination is not meaningfully better.
6. Party/member availability, capacity, roster uniqueness, source minimum size, per-pass caps, member cooldown, and same-day duplicate-transfer protections are tested.
7. The review remains on the ten-day cadence and bounded candidate budget; no new per-day full-registry scan is introduced beyond the existing migration processing.
8. Run focused world-raid scheduler and world-expedition tests plus JavaScript syntax checks. Record exact results, files, and commit SHAs in `IMPLEMENTATION_LOG.md`; document confirmed durable rules in `SYSTEMS.md` and `DESIGN_DECISIONS.md`.
9. No save schema/version migration and no unrelated diplomacy/game-balance changes.


## Current task — End-to-end rival Demon Lord and ORDER intelligence lifecycle integration tests

**Status:** Requirements recorded before test/source changes; implementation and validation pending.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-change main commit:** `143dc0f6c24acc2f879729591cd7e05a33b102a0`.  
**Pre-change specification blob:** `68fd26b153f7c6b214660ab68d1dfd078ebf30ce`.  
**Scope:** Integration-test coverage first. Do not silently alter gameplay rules or weaken existing tests to make this scenario pass.  
**Save rule:** Preserve the current save format and IndexedDB schema/version. No save migration, version bump, or new persistent registry.

### Why this coverage is needed

The existing tests validate important individual bridges, but they do not establish that the persistent game completes a multi-system, multi-turn lifecycle. The existing rival raid/intelligence, strategic simulation, world expedition, world autoresolve, and ORDER intelligence tests must remain; these new tests exercise their real production entry points together.

### Confirmed requirements

1. Add a deterministic, end-to-end rival Demon Lord lifecycle test that exercises this ordered chain:
   - Generate a rival through `DemonLordSimulation.generateCohorts` using the canonical creature-template catalogue and deterministic world seed.
   - Run the real `runRivalTurns` / `DemonLordSimulation.processDueCohorts` strategic cycle and prove that it makes and persists actual strategic growth (not merely that a callback was invoked).
   - Exercise a legal intelligence-gathering path through the real engine. The test must begin with no fabricated `knownDungeonIds`, no prewritten rival field report, and no prefilled dungeon dossier. Any expedition-capable Vassal, Knowledge rank, country contact, supplies, or other prerequisites must be explicit and valid for the scenario; do not bypass engine eligibility checks.
   - Complete the intelligence operation through the real report/dossier completion code and prove that fresh report-derived knowledge, rather than a manually injected target ID, is what makes the dungeon eligible.
   - Register/refresh the rival actor and let `WorldRaidScheduler.processDay` autonomously choose and dispatch the known target through `WorldExpeditions.dispatchNPC`.
   - Advance the real expedition through its scheduled travel/arrival path. Resolve the arriving raid with `GameEngine.resolveWorldRaidBattle`; do not substitute a mock battle result.
   - Prove actual battle XP allocation and Veterancy events occur for the correct rival-owned participating units/Vassals; normal level-up/SP allocation and stat investments are reflected in their authoritative records. Include the applicable shared-stack/proxy synchronization where the selected roster contains those records.
   - Write the updated Lord/simulation record through the production Demon Lord database persistence adapter, reconstruct the runner/database adapter as a fresh turn would, reload by the namespaced record key, and verify XP, level, stat ranks/investment/progress, Veterancy XP/stars/SP and allocated points, creature identity/evolution state, report/dossier and scheduler state that are supposed to persist.
   - Run the next due strategic turn from the reloaded record and prove that it consumes the saved state without duplicate XP/Veterancy awards or loss of its fresh intelligence.
2. Add an ORDER lifecycle integration test that:
   - Starts from a real initialized ORDER country and active named-adventurer party, with a dungeon target hidden from that country and not publicly targetable.
   - Uses the real `startAdventurerIntelOperation` and `tickIntelOperations` completion path to generate the country-owned report and dossier, rather than inserting report/dossier objects directly.
   - Verifies the report and dossier satisfy the real confidence/freshness checks for that country only; another country's lack of access remains intact.
   - Advances the real world raid scheduler after the party returns and proves an eligible ORDER party actually selects and dispatches toward the newly report-authorized dungeon through the normal expedition path. The target must not become eligible before the report.
3. Use deterministic seeds, controlled fixtures and deterministic battle rolls where necessary. Assertions must check observable state transitions and persisted records, not only helper return values or event names.
4. Exercise the actual production `runRivalTurns`, `DemonLordSimulation`, engine, `WorldRaidScheduler`, `WorldExpeditions`, and database adapter boundaries. For IndexedDB, exercise the production database helper implementation and the real `DemonLordSimulation.recordKey` namespace with a persistent test IndexedDB implementation/adapter; a disposable in-memory `io.saveRecords` mock alone does not satisfy the persistence requirement.
5. Keep setup assumptions visible. Newly generated Lords currently begin at level 1, with all five base stat ranks at E and no Vassals. Vassal intelligence feature awareness is unlocked by either D-rank Demon Lord Knowledge or Demon Lord level 3, whichever is reached first. The field expedition itself still requires a loyal Vassal who is level 10 or higher, has the required equipment, and has sufficient supplies; these are operational-readiness checks, not feature-discovery gates. Do not quietly upgrade these requirements or seed target knowledge merely to force a green test. The test must either reach intelligence through an existing legal in-game route (including available country intelligence trading) or explicitly model a legitimate established-rival precondition. Also retain a separate fresh-generation reachability assertion/diagnostic so a prequalified fixture cannot conceal a new-rival progression dead-end.
6. Keep this as an integration-test task unless execution reveals a genuine production gameplay defect. If a gameplay-code correction is necessary, preserve the failing end-to-end assertion and document the exact defect and proposed production files/behavior before changing gameplay code; do not weaken the test to make it green.
7. Add the new integration test file to the repository's configured GitHub Actions test command. Run the new lifecycle tests, all directly related existing tests, the complete configured suite, and relevant JavaScript syntax checks.
8. Update `IMPLEMENTATION_LOG.md` with the exact changed files, test commands/results, any unresolved failures, and the spec/test/code commit SHAs. Update `DESIGN_DECISIONS.md` only if implementation confirms a new durable gameplay rule; a test-only coverage addition does not itself warrant a design decision.

### Acceptance criteria

- The rival test proves every stage in order, with the report-derived target ID as the causal bridge between intelligence and autonomous raid selection.
- The raid uses a real `WorldExpeditions` journey and the real world autoresolver; the battle report contains nonzero, correctly attributed normal XP and Veterancy progression for a surviving rival unit/Vassal.
- At least one participating progression owner crosses a normal XP level threshold and the appropriate normal or Veterancy stat-point investment is visible in saved authoritative records. No progression award is duplicated across attached stack/proxy mirrors.
- After a production-adapter database write and reload, progression and report-derived knowledge remain present; the next due strategic turn executes from that reloaded record and does not reset or double-award progression.
- A fresh ORDER intelligence mission produces its own country report/dossier; only that country gains target authorization; the scheduler dispatches toward the newly known target only after the report is completed.
- No prewritten rival `knownDungeonIds`, directly injected rival report/dossier, mock combat outcome, or transient-memory-only save is accepted as a substitute for the relevant production path.
- Existing tests continue to pass; the complete configured suite is green; no save-format change, schema/version bump, or unrelated gameplay/balance change is introduced.


## Current task — Deterministic party departure after recorded betrayal or abandonment

**Status:** Implemented and verified on `main`. GitHub Actions run #1658 (`52191865245`) passed all 500 tests; JavaScript and embedded dungeon-page syntax checks passed. The final source/test commit is `0e445be40204ad18526fcd1db184da9cfed765bf`.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-change main commit:** `3e480e510e69706b3078ce4167e92dfc9bbf8412`.  
**Save rule:** Preserve save compatibility. Do not change IndexedDB schema/version or introduce a save migration.

### Existing gap

The current party reorganization code recognizes a betrayal relationship only as a high-propensity tier and still applies a 90–96% random transfer roll. It also retains ordinary destination-improvement and party/member eligibility constraints that can prevent departure. The profile currently does not treat recorded abandonment as an equivalent reason to leave. The engine's betrayal and abandonment record functions already know the affected victim IDs, but the named-adventurer conduct record does not currently retain a direct victim-to-offender link for party reorganization to consume.

### Proposed confirmed behavior

1. A named Adventurer who is directly recorded as the victim of a party member's betrayal or abandonment must leave that party at the first safe reorganization opportunity. This is a deterministic 100% departure rule, not a probability bonus.
2. Persist the exact offender ID on the affected victim's existing conduct record when `recordBetrayal` or `recordAbandonment` runs. The scheduler must match that recorded offender to a current party member; an unrelated betrayal/abandonment elsewhere must not cause false departures. Existing saves without these optional arrays remain readable; no schema/version migration is allowed.
3. A betrayed/abandoned member bypasses the ordinary party-switch random roll, destination-appeal improvement threshold, and 20-day party-change cooldown. They must not remain in the offending party merely because the destination is only similarly ranked or a random roll failed.
4. Prefer the best available destination party. Same-country reassignment remains subject to ordinary active-party, availability, capacity, uniqueness, and roster-integrity checks. A foreign destination remains subject to the existing reciprocal friendly/cooperative/allied stance and explicit destination foreign-adventurer permission; forced departure must never bypass diplomacy or border-entry rules.
5. If no eligible destination party can accept the member during that review, remove them from the offending party and leave them as an active unassigned adventurer (`partyId: null`) in their current country. Preserve their country affiliation, adventurer registry entry, population/active counts, and rank pools. Do not silently retain them in the offending party.
6. Resolve any source-party singleton/disbanding case safely using the game's existing party lifecycle conventions. Do not leave duplicate or orphaned roster membership, stale leader IDs, or a party record in an invalid state.
7. A member whose Trust/Bond is low without a recorded direct betrayal/abandonment retains the existing probabilistic party-choice behavior. The new deterministic rule is reserved for the explicit recorded event.
8. Keep the bounded ten-day scheduler review and existing per-country transfer caps; do not add a daily full-registry scan or alter whole-party migration behavior.

### Proposed implementation files and tests

- `engine.js`: record exact victim/offender links for betrayal and abandonment in existing Adventurer conduct data.
- `world-raid-scheduler.js`: recognize direct betrayal/abandonment, force departure without chance/appeal/cooldown vetoes, apply destination and unassigned fallback, and maintain source/destination roster integrity.
- `tests/world-raid-scheduler.test.cjs` plus the existing engine conduct/social regression test file: deterministic 100% betrayal departure, deterministic abandonment departure, no false departure for unrelated offenders, cooldown and low-appeal override, cross-border diplomacy still enforced, no-destination unassignment, and source-party singleton handling.
- `index.html` only if the scheduler script cache token must be refreshed.
- `IMPLEMENTATION_LOG.md`: record exact changed files, tests, results, and commit SHAs after implementation.
- Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` only after the behavior is approved and implemented.

### Acceptance criteria

1. A recorded betrayal targeting a current party member causes that victim to leave the offending party with 100% certainty at the next safe reorganization review, regardless of RNG seed, ordinary cooldown, or destination appeal score.
2. A recorded abandonment targeting a current party member produces the same deterministic departure.
3. A betrayal/abandonment record targeting someone else does not force this member to leave.
4. A legal same-country destination receives the member with both rosters and leadership references consistent. A foreign move still requires all existing bilateral diplomacy and destination-entry checks.
5. When no legal destination exists, the victim is unassigned from the offending party but remains an active Adventurer in the same country; country/global population and active totals do not change.
6. Source parties reduced to one member or zero members are resolved consistently with existing lifecycle rules; no stale party or member references remain.
7. Ordinary strained/low-Trust members continue to use the current probabilistic rules; the existing ten-day cadence, work caps, and whole-party migration behavior remain unchanged.
8. Focused scheduler, engine conduct, migration, and relevant lifecycle tests pass. JavaScript syntax and embedded-page checks pass.
9. No save format, IndexedDB schema/version, migration, or unrelated diplomacy rule changes are introduced.



### User-approved amendment — preserve a two-member minimum after forced departure

The user approved the proposed deterministic betrayal/abandonment departure behavior and specified that a singleton party should be resolved by generating a replacement Adventurer in the world roster and charging that replacement against the country's population.

Implementation interpretation using the engine's existing population model:
- If removing the victim leaves the source party with exactly one member, create one new named Adventurer and add it to the same party.
- Draw the new Adventurer from that country's existing reserve population: decrement `country.reservePopulation` by one, increment `country.activePopulation`, `country.activeAdventurerCount`, and `registry.totalActive`, and add the member to `registry.adventurers`, `country.adventurerIds`, and the party roster.
- Do not increment `country.currentPopulation` or `registry.totalPopulation`: the new Adventurer is converted from an existing country resident, not added as new population. This keeps `currentPopulation = activePopulation + reservePopulation` and global population accounting consistent.
- Use the engine's canonical named-Adventurer constructor and country-order/rank-pool synchronization rather than cloning an existing character.
- If the country has no reserve population available, do not create an unbudgeted resident or allow reserve counts to go negative; retain a valid singleton party until the country has a resident available for conversion.
- The departing victim remains unassigned only when there is no legal party destination; the source party's replacement is a separate new Adventurer and does not reattach the victim.

Acceptance additions:
1. A same-country forced departure from a two-member source party leaves the original survivor plus one newly generated Adventurer in the source party.
2. The replacement has a unique ID, correct country/party affiliation, canonical Human Adventurer profile and registry record, and is included in country adventurer IDs/order pools.
3. Reserve population decreases by exactly one; active Adventurer and active population counts increase by one; current country population and global total population remain unchanged.
4. With no available reserve population, the party remains a valid singleton and all population/active counters remain nonnegative and consistent.


### User clarification — new party belongs to the departing victim, not the source party

This clarification supersedes the previous singleton-replacement interpretation above. The user means that when no existing party wants to or can accept a betrayed/abandoned Adventurer, the departing Adventurer forms a new party as its leader and receives one newly generated Adventurer companion from their own country's population. Do not replenish the old/offending party with a replacement member.

Corrected behavior:
1. At the forced departure review, first search all eligible same-country parties and eligible foreign parties under the existing diplomatic entry rules. A destination is only considered an accepting party if it is active, available, not deployed/on a mission/in travel/in an encounter, has fewer than 20 members, has unique roster membership, and passes the scheduler's compatibility/appeal acceptance gate. An unsuitable party must not be selected merely because it is the only record in the candidate list.
2. If an existing party accepts the departing member, transfer them as already specified. No new party or companion is created.
3. If no existing party accepts them, recruit exactly one new Adventurer from the departing member's own country's existing reserve population, then create a brand-new persistent party containing the departing member first and the new companion second. The departing member is the party leader. Use the engine's canonical Adventurer constructor and persistent-party creation path; the new party gets a fresh ID/name and is included in the country's party roster.
4. Population accounting for the companion: decrement the country's reservePopulation and global totalReserves by one; increment country's activePopulation, activeAdventurerCount, and global totalActive by one. Do not increase or decrease currentPopulation or global totalPopulation: the companion is an existing resident converted from the aggregate reserve pool, not an additional resident. Register the companion under registry.adventurers and country.adventurerIds, and synchronize the country's local rank pool.
5. The old source party does not receive a replacement. If removing the departing member leaves exactly one member behind, dissolve the now-invalid singleton source party, remove its ID from country.partyIds, and leave its remaining member active but unassigned in that same country. If two or more members remain, keep the source party and repair its leader reference if necessary.
6. If no eligible destination party exists but the country has no reserve resident available for the new companion, do not fabricate population, allow negative counts, or leave a one-member party record. The departing member remains active and unassigned; the old source party is still resolved using rule 5.
7. The departing victim's new party must never include the offender unless that offender independently qualifies as a member of a separate destination party; do not move, clone, or reattach the offender as part of new-party creation.
8. Keep deterministic 100% departure, no ordinary cooldown, no destination-improvement veto for leaving the offending party, existing foreign-diplomacy restrictions, the ten-day cadence, and per-country work caps. No save-schema/version change or new persistent registry.

Corrected acceptance criteria:
- A forced victim with no accepting existing party receives a newly created party with the victim as leader and exactly one new level-one canonical Adventurer companion from their own country's reserve.
- The new party has two unique members, fresh party ID/name, correct country affiliation, and both members' partyId fields point to it.
- Reserve decreases by one; active counts increase by one; current country and global total population remain unchanged; registry and local rank pools include the new Adventurer.
- The old party never receives the new Adventurer. If it became a singleton, its record is deleted and its sole remaining member becomes active/unassigned; if it retained at least two members, it remains valid.
- A legal existing party still receives the victim without creating a new party or companion.
- With no destination and no reserve resident, the victim is active/unassigned and no invalid singleton party or population counter is created.
- Add regression coverage for same-country and foreign acceptances, new-party fallback/leadership, source party sizes of two and three, companion recruitment accounting, and empty-reserve fallback.


### Acceptance-gate precision for the corrected victim-led fallback

- An existing same-country or foreign destination party counts as accepting the forced mover only when it passes the existing active/available/capacity/unique-roster/diplomacy rules and the destination appeal is no more than 8 points below the mover's current-party appeal (the established strong-motivation floor). This threshold is used only to decide whether another party accepts them; failure to meet it never blocks the 100% departure and instead triggers the new victim-led party fallback.
- If multiple parties pass, select the highest-scoring party, with deterministic party-ID tie-breaking. The same acceptance floor applies to foreign candidates after applying the existing country-attractiveness bonus. The new victim-led party fallback is used only after all eligible candidates fail this acceptance gate or no eligible destination exists.


### User-approved amendment — rehome the sole survivor of a two-member source party

This amendment supersedes the earlier fallback instruction that left a one-member source-party survivor active but unassigned. The user confirmed that the remaining member must be assigned to another party using the same resolution path as the original forced leaver.

1. If the source party had exactly two members before the recorded betrayal/abandonment victim departs, the second (remaining) member must also be removed from the old party during that same reorganization operation. This applies whether or not the remaining member was the recorded offender; it is a source-party integrity rule, not an accusation that the survivor committed misconduct.
2. Resolve the remaining member independently using the same destination acceptance rules as the original victim: only a currently eligible existing party that is not already touched by this reorganization and that meets the `-8` appeal floor may accept them. Foreign movement still requires reciprocal friendly/cooperative/allied relations and explicit destination foreign-adventurer permission.
3. The remaining member must not join the first victim's destination during the same review, and must not be added to a newly created victim-led party. The two former members are resolved independently so a directly offending member is not silently reunited with the victim through the fallback.
4. If no eligible existing party accepts the remaining member, create a separate new party led by that remaining member, with exactly one newly generated level-one canonical Adventurer companion drawn from the remaining member's current country's reserve population. The victim and the remaining member therefore form separate two-member parties when both require the new-party fallback.
5. Apply the same population accounting to this second companion: country/global reserves decrease by one; country active population, active Adventurer count, and registry global active count increase by one; country current population and registry global total population stay unchanged. Register the companion canonically and refresh the country rank pool.
6. After both former source members have been removed/resolved, delete the old source-party record and its ID from the country's `partyIds`. No singleton source party may remain, and neither former member may be left with a stale old `partyId`.
7. If the source party had three or more members before the victim leaves, do not cascade this rule to the other members: retain the source party with its remaining two or more members and repair its leader reference as needed.
8. The pair resolution is atomic with respect to the existing per-country transfer budget. A two-member source-party case consumes two forced-move slots; if fewer than two slots remain in the current bounded review, defer that source-party departure to the next scheduled review rather than completing only half of the party resolution.
9. If there is no eligible destination and reserve population is exhausted, keep that person active and unassigned, with no fabricated resident, negative population counter, or invalid singleton party. The old source party is still deleted. Process the original victim first, then the remaining member, so reserve allocation is deterministic if only one companion can be recruited.

### Additional acceptance criteria

- For a two-member source party, both original members leave the old party. Each is independently transferred to a different eligible existing destination, or independently becomes leader of a new two-member party with a newly generated companion, or remains active/unassigned only when no accepting party and no reserve companion are available.
- Neither member is reattached to the other member's just-created new party or to an already-touched destination party in the same review.
- The old party record and country party-list entry are removed after the pair is resolved; all Adventurer country/party references, leader IDs, rosters, registry entries, active/reserve counters, total population, and rank pools are consistent.
- A three-or-more-member source party retains its unaffected members and is not dissolved.
- The two-member pair is never partially processed when the bounded per-country move budget cannot accommodate both forced moves.
- Add scheduler/engine regression cases for: victim and survivor each accepted by distinct existing parties; one accepted and the other receives a new party; both receive separate new parties; one companion available for both; no reserve for either; a three-member source remains intact; save/reload compatibility and country/global accounting.
- Keep the ten-day cadence, existing foreign-border checks, appeal acceptance floor, deterministic departure, save format, and IndexedDB version unchanged.


### Current-chat request — Dungeon TEST menu debug controls (2026-12-27)

This section records the current-chat request and its approved implementation. It is not a permanent gameplay-design decision; the controls are development-only and remain scoped to the dungeon TEST menu.

#### Requested controls

Add the following controls to the existing **TEST** menu on the dungeon screen:

1. **Set Player Level 10** — immediately place the player Demon Lord at level 10 without meeting normal XP or kill requirements.
2. **Set Player Level 1** — immediately return the player Demon Lord to level 1.
3. **Reveal All World Intel** — grant the player complete intelligence coverage for every registered country, its ruler/government head, every registered Adventurer party and its members, and every rival Demon Lord in the active world's persistent Demon Lord cohort database.
4. **Wipe Player Intel** — remove the player's acquired intelligence records for the above world entities.
5. **Infinite AP toggle** — when enabled, set the player's current AP to 1,000,000; when disabled, restore current AP to the player's normal AP maximum. This is a large one-time AP grant while enabled, not a separate AP regeneration mechanic.

#### Implemented boundaries

- Keep all controls inside the dungeon screen's existing TEST tab; do not add them to the normal player-facing navigation.
- Treat the player-owned intelligence under `state.world.intelligence.demonLord` as the target for reveal and wipe. Country dossiers include their ruler/government-head facts; party dossiers include party and member facts. Add a player-owned Demon Lord dossier bucket for rival Demon Lords, since the current dossier model has no dedicated Lord bucket.
- Read rival Demon Lord identity/progression/intelligence-summary facts from the active world's existing persistent cohort database. Do not create, edit, or delete rival Demon Lord records as part of either intel action.
- Keep ORDER country intelligence and other NPC Demon Lord intelligence separate and unchanged. Wiping player intel clears the player's acquired reports, dossiers (including the new Demon Lord bucket), collected bestiary entries, the player's hidden-signal discovery markers, and the player's market-delivery ledger entries; it does not cancel currently active field operations or erase Knowledge-derived lore/mechanics.
- The level controls change the player's level and reset current XP/recalculate the next-level threshold. They do not fabricate kill records, grant or roll back per-level SP/AP/DP rewards, erase skills, change race choice, or alter territory/world state. This keeps the controls narrowly scoped to setting the level for tests.
- The AP toggle changes only current player AP. Its UI toggle state is runtime-only; the granted AP value continues to use the existing save system. No save-format or IndexedDB schema migration is intended.
- Show a clear result/error message after each action, including counts of countries, parties, and rival Demon Lords revealed. Show acquired dossier totals for countries/rulers, parties, and rival Demon Lords in the normal Intelligence screen.

#### Acceptance criteria

- All five controls appear and work in the dungeon TEST tab and nowhere in normal navigation.
- Level controls set the player to exactly level 10 or level 1 immediately, without XP/kill gates; current XP and the next-level threshold match the selected level.
- Reveal All World Intel covers every country and ruler, every Adventurer party and its registered members, and every rival Demon Lord in the active cohort database; player-owned dossier entries are marked fully known (level 5 / 100% confidence).
- Intel reveal does not mutate ORDER intelligence, rival Demon Lord records, or any NPC-owned intelligence.
- Wipe Player Intel removes the player's acquired reports, all player dossier categories, the collected bestiary, player hidden-signal discovery markers, and player market-delivery ledger entries while leaving ORDER/NPC intelligence, active field operations, and Knowledge-derived lore/mechanics intact.
- The Intelligence screen displays the acquired country/ruler, party, and rival Demon Lord dossier totals after reveal and after wipe.
- Infinite AP ON sets player AP to 1,000,000; OFF restores AP to the current normal AP maximum. Spending AP after enabling it remains supported by the existing AP system.
- Existing game saves remain loadable and savable without a format-version, schema-version, or IndexedDB upgrade.
- Add automated regression coverage for TEST-tab rendering/wiring, both level settings, complete reveal/clear isolation, Demon Lord cohort loading, and AP toggle on/off behavior.


### Implementation verification — forced betrayal/abandonment departure

- Implemented the victim-led new-party fallback and the additional two-member-source survivor rehoming rule.
- A two-member source party resolves both members independently and atomically; each may join a distinct eligible destination or create a separate new party with their own level-one reserve companion. The old party is removed.
- A source party with three or more members keeps its remaining members together. No-reserve fallbacks stay active/unassigned.
- Reserve-to-active population accounting is performed through the canonical engine Adventurer constructor and rank-pool synchronization. No total population increase, save-format change, IndexedDB migration, or schema-version bump.
- Final verified code/test head: `0e445be40204ad18526fcd1db184da9cfed765bf`.
- Final GitHub Actions verification: run #1658, ID `52191865245`: **500 passed, 0 failed**; JavaScript syntax and embedded `index.html` / `dev.html` syntax checks passed.
#### Implementation verification

- Implemented in engine.js, dev.html, and index.html; regression coverage is in tests/dungeon-test-menu.test.cjs and is included in the Tactical skill AI workflow.
- Exactly five controls are present in the dungeon TEST tab; normal world navigation remains unchanged.
- Rival Demon Lord dossiers are built from the active world's persistent cohort database. The database records are read-only during reveal, and player intelligence remains separate from ORDER and other NPC intelligence.
- Wiping player intel also clears only the player's hidden-signal discovery markers and player-keyed market delivery ledger entries, allowing later re-discovery/re-sharing without changing other owners' records.
- The Intelligence screen reports acquired dossier counts for countries/rulers, parties, and rival Demon Lords.
- GitHub Actions run #1667 (run ID 52192494003), code/test head f1e8895014310d6f17e245e3c056acf7334ca06a: 505 tests passed, 0 failed. Engine JavaScript, inline index.html, and embedded dev.html syntax checks passed.
- No save-format/version, engine state schema, or IndexedDB version migration was introduced.


## Cloud-save implementation follow-up

- User approved the complete login-free single-player cloud-save design, including the public shared-save access trade-off.
- Source changes: `cloud-save.js`, `cloud-save-config.js`, `index.html`, and `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql`.
- Tests: `tests/cloud-save.test.cjs`; CI now syntax-checks the cloud adapter/config and includes these tests.
- The cloud snapshot record graph includes the main save, its Adventurer chunk references and chunk payloads, and all records for its saved rival Demon Lord database ID. Restore writes the complete graph into existing IndexedDB and retains the current engine loader/serialization format.
- Revision CAS prevents a stale device from silently replacing a newer cloud head. Explicit conflict controls let the player load the current cloud save or deliberately replace it with the local copy. Previous two completed revisions are exposed as recovery actions and restore forward as a new revision.
- Existing IndexedDB database version 1 and game save format are unchanged.
- Supabase activation requires a project URL, publishable key, and running the committed migration. No secrets are stored in the repository.
- **CI result:** GitHub Actions run #52196782437 on source commit `aad3342f4a56ec85ef08b7a2c3861d9a646de531` passed **521 tests, 0 failed, 0 skipped**. Cloud adapter/config and embedded page JavaScript syntax checks passed.


### Current external activation state — 2026-12-27

- Supabase project URL and publishable browser key are configured in `cloud-save-config.js` (commit `32cbfb5a1fd79d85dbdc72e91b606ac4e6461493`).
- The complete SQL migration at `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql` still needs to be executed in the project's Supabase SQL Editor. Do not mark cloud sync as live until that succeeds and an end-to-end save/load has been verified.


### Supabase migration execution update — 2026-12-27

- User confirmed the complete SQL migration ran successfully in Supabase SQL Editor (`Success. No rows returned`, expected for the migration).
- Project URL and publishable key are present in `cloud-save-config.js`; CI and the GitHub Pages deployment for the current documented `main` head succeeded.
- Remaining acceptance check: open the deployed game, verify the cloud head is read, create a save, and load it from a second device/browser. Cross-device runtime round-trip is not yet independently verified.
 and balance redesign (2026-12-27)

**Status:** Requirements approved; implementation not yet started.  
**Verified pre-code `main` head:** `a1ab2cd3787c03330da64ab3b2309659a9b1abc3`.  
**Requirements source:** Current user instructions in this conversation, including the user's corrections to the initial proposal.

### Confirmed design requirements

1. Audit and redesign the skills for all **185 current classes**, not only Aura Knight.
2. Every individual class receives exactly **10 unique active skills, 10 unique passive skills, and 5 unique ultimate skills** authored specifically for that class. Skills may share general engine mechanisms where appropriate, but their class-facing identity, purpose, names, descriptions, and effects must reflect that individual class rather than a broad category template.
3. Keep the existing resource model. Do not invent class-specific resource types, class resource pools, or a separate class resource economy. Existing resources are HP, stamina, mana, and BP. Each skill independently declares its actual HP, stamina, and mana costs and may spend any one or combination of HP/stamina/mana. BP remains the combat action budget and is paid under the existing rules. Resource choice follows the skill's fiction and intended action, not a class-wide rule.
4. Skill selection must match each class's playstyle and prohibited action families. A Mage's kit is magical and must not contain physical weapon-damage or healing skills merely because they fit a broad Mage category. An Aura Knight is primarily a physical longsword combatant, with at most one or two self-buff skills; its active kit must include Aura Blade projections, mana-aura body/speed reinforcement, and sword reinforcement techniques. Aura Knight should use a deliberate mix of stamina and mana costs, including skills that can spend both. Do not give Aura Knight generic healing/support actions. Other class examples must be audited to the same standard: distinguish weapon families, magical disciplines, defensive roles, utility and support identities instead of treating a whole broad category as interchangeable.
5. Each class has its own pool of five class-specific ultimates. At character level 100, roll one ultimate from the current class's own five-skill pool. Do not assign a one-off generated ultimate to every individual character.
6. Ultimates must be mechanically exceptional and class-defining, not ordinary skills with only a larger multiplier. Each class must have a distinctive ultimate mechanic/system appropriate to its identity. For Aura Knight, the five-ultimate pool includes the two discussed personal-World concepts (a passion-driven flaming-storm World and a revenge World with a guaranteed one-target killing strike) plus three additional Aura Knight Worlds. Aura Knights roll one of these five; individual characters do not generate a unique World.
7. HP is an allowed skill cast-cost resource. For HP-cost skills, define exact eligibility, cost timing, affordability, interruption and death behavior. Unless an individual skill is explicitly authored as a lethal sacrifice, paying its HP cost must leave the caster at at least 1 HP. HP, stamina and mana affordability must be validated together before committing any costs or applying effects, so a failed cast cannot partially spend resources. Selection/scoring and actual execution must use the same cost contract.
8. Balance all skill damage, healing, shielding, statuses, control, costs, range, duration, targeting, and ultimate effects against the **current implemented game data and combat formulas**, not arbitrary isolated numbers. Explicitly use the creature-balance implementation and its source data as the calibration baseline:
   - canonical Human base HP 45 and humanoid base damage 1; Demon Lord/race-profile base HP 100 and base damage 5;
   - each creature's actual individual HP, size, natural damage, rank/stat-rank profile, resistances/defences, and stack count/output;
   - existing Power and Magic scaling and applicable Knowledge/Mana duration scaling;
   - current weapon and staff catalogue ratings and formulas (weapon rating / 100 is flat damage; staff multiplier = 1 + effective staff rating / 10000);
   - existing armour, physical/magical resistance, hit, formation, BP, stamina, and mana rules.
   Do not restore class/role base-damage overrides or add an unexplained damage multiplier. Audit representative ranks, sizes, weapon types, stat ranks, and target HP pools.
9. Preserve current class roster, rank, weapon preferences, specialization rules, character progression milestones, and BP as the combat action budget. Current active/passive progression unlocks remain unchanged, including active at class level 1 and first passive at class level 10; S-rank milestones and level-100 ultimate timing remain unchanged.
10. Preserve existing character/save compatibility. Retain stable skill IDs and map old category-generated IDs to the new class-specific definitions wherever possible; old unlocked skills must not disappear or become unusable. Reconcile already-saved full skill definitions (including the Aura Knight starting skill) safely with their current catalogue definition without deleting unrelated player data. No save-format version change, database schema/version bump, migration, or destructive save conversion.
11. Class-specific active/passive/ultimate pools must be available consistently to player Demon Lord skill selection, human Adventurers, Vassals/creature skill execution where applicable, tactical AI, and all current catalogue consumers. Invalid class/pool references must fail visibly or use an explicit compatibility fallback, never silently grant another class's abilities.

### Required audit and implementation sequence

- Inspect the complete live 185-class catalogue and its names/roles/ranks; do not use archived/pre-intel files as the implementation baseline.
- Inspect the current `skill-system.js` generator and every execution/selection path in `engine.js`, along with the current creature catalogue, race-creature catalogue, items/weapons, stat scaling, HP calibration, resistances, and class loadout metadata.
- Produce an explicit per-class design inventory before implementation: each class's intended combat identity, prohibited/off-theme action families, signature active/passive themes, resource expectations, and five ultimate concepts/mechanics.
- Implement authored definitions using current class IDs and stable skill IDs. Keep catalogue construction deterministic and validate exactly 10 active + 10 passives + 5 ultimates for every class.
- Make resource spending honour independently declared HP, stamina and mana costs, including mixed-cost skills, in player, Adventurer, ally/Vassal, and enemy execution/selection. Keep BP spending under existing rules. Affordability scoring and actual execution must share one cost evaluator/commit contract.
- Add only the minimum general effect-resolution primitives needed for unique class mechanics. Domain/World and guaranteed-execution effects must explicitly define duration, area/target scope, hit/defense interaction, boss/elite immunity or resistance policy, interruption/removal, stacking, and persistence through the combat instance. No vague bypass of the shared combat pipeline. The guaranteed revenge kill is an explicit user-requested ultimate concept, so its rule must be implemented as a deterministic ultimate effect with clearly bounded target scope and explicit boss/elite policy, rather than as an ordinary damage multiplier.
- Add catalogue completeness, theme/resource validity, tactical execution, ultimate mechanics, balance calibration, progression, old-save compatibility, and AI-use regressions. Include focused tests in CI.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `DESIGN_DECISIONS.md`, and then `IMPLEMENTATION_LOG.md` with actual implemented behavior and real verification results. Record lasting confirmed rules in `DESIGN_DECISIONS.md`; do not record assumptions as decisions.

### Approved implementation scope

Expected core files: `skill-system.js`; a new checked-in class-skill profile data file if that is safer and more maintainable than expanding the compressed class metadata; `engine.js` for shared resource/effect execution; relevant player/Adventurer skill UI or selection code only if required; creature/item/class source files only where calibration or data integration demonstrates a real need; relevant catalogue/progression/execution tests; `.github/workflows/tactical-skill-ai.yml`; `SYSTEMS.md`; `IMPLEMENTATION_SPEC.md`; `DESIGN_DECISIONS.md`; `IMPLEMENTATION_LOG.md`.

### Save, scope, and implementation safeguards

- Preserve existing saves and all previously unlocked skills; do not change save serialization/version, IndexedDB schema/version, cloud-save protocol, or introduce a migration.
- Do not alter class ranks, weapon preference ordering, specialization eligibility, progression milestone levels, or BP action-budget rules.
- Do not introduce class-specific resources or category-wide healing/physical actions where those violate a class's defined identity.
- Do not start gameplay/source-code edits until the full live catalogue, balancing sources and skill execution paths have been audited against this requirements section.
- Before implementation, preserve this requirements-first record in a dedicated documentation commit. Then implement and test against the then-current `main`; record actual file/commit/test/CI results in the implementation log only after verification.

### Acceptance criteria

- All 185 current classes have exactly 10 class-specific active skills, 10 class-specific passives, and five class-specific ultimates.
- Active skill and passive identities are unique to the class; no generic category templates are silently substituted.
- Each class's kit obeys its playstyle and explicitly prohibited actions; mixed resource costs are correctly represented, with HP permitted.
- Every level-100 ultimate is rolled only from that class's five-ultimate pool.
- Aura Knight has a predominantly physical longsword kit, at most two self-buff actives, Aura Blade projections, body/speed reinforcement and aura-reinforced cutting techniques; its stamina/mana mix is implemented. Its five unique Worlds include the two discussed concepts and three additional class-specific concepts.
- Tactical AI evaluates each skill against its actual target/situation and pays exactly the declared resources without partial deduction or AI/execution cost mismatch.
- Skill power is calibrated against actual creature HP/size/natural-damage/stat-rank/stack data and real item/stat formulas.
- Existing class progression and previously unlocked skills work after catalogue replacement; legacy saves load without data loss.
- Focused regression tests and configured CI pass, with no save/database migration.

---

## Current task — Fix cohort-scoped Rival Demon Lord startup and scheduler workload (2026-12-28)

**Status:** Complete and verified on `main`.  
**Verified `main` baseline:** `4d8e41e5ed16fd902d98ef7ef744fc1706011d27`.  
**Final verified `main` head:** `73bd1412601cd43f2b59ab4e0a7796706c164caf`.  
**Source baseline blobs:** `index.html` `a5a82287f9ad7ae8bdea420bec917ff7d2d49336`; `world-raid-scheduler.js` `0d22e0c0268474de381328693654b9679548f606`; `rival-worker.js` `2f88c90ad62f16263adc8138632ef746d3c24c79`; `rival-runner.js` `bbb876df0fd6475a4d978a59eb32f16d11c03ec8`; `demon-lord-simulation.js` `01d94e8aa6c9bb313c2dde73ce9772236b7c5d09`.  
**User-approved objective:** Fix the new-world stall after all 4,999 rival records are generated/stored. Keep saving and turn advancement locked until required initial processing genuinely completes. The user clarified that the scheduler should schedule the due cohort—not all 4,999 Lords and their party/army payloads—and that cohorts must be subdivided into smaller processing batches.

### Confirmed diagnosis

The current new-world path completes record generation and the IndexedDB write, then sets the menu to “Starting strategic simulation”. Before invoking `processRivalDemonLordCohorts()`, it synchronously maps all 4,999 generated records through `buildRivalDemonLordWorldRaidActor()` and registers the complete array through `registerWorldRivalDemonLordActors()`. That path repeatedly searches the growing `scheduler.rivalDemonLords` array for an existing ID, while `registerRivalDemonLord()` performs another linear search. This blocks the main thread before the Worker is created and before any Worker lifecycle or cohort progress can be delivered.

The daily `ensureWorldRivalDemonLordActors()` path also reconstructs every missing ID from the full cohort index, so removing only the new-game registration loop would leave another all-4,999 hydration path. The strategic `processDueCohorts()` already selects one scheduled sub-cohort and processes it in batches of 50; the world-raid layer currently iterates every actor present in its rival array and must be constrained to the same due sub-cohort for new decisions.

The previously fixed Worker lifecycle callback wiring is correct on this baseline. Do not reintroduce or describe it as still broken.

### Required scheduling and batching behavior

1. The nine-way schedule remains authoritative: derive the one due sub-cohort on each global turn using `DemonLordSimulation.getScheduledCohortForTurn(globalTurn)`. Do not run new strategic or ordinary rival raid decisions for the other eight sub-cohorts on that turn.
2. Never bulk-build/register all 4,999 world-raid actor payloads during new-game initialization. Let strategic processing register processed records through its existing `onBatchSaved` callback, in batches of 50.
3. The daily world-raid preparation path may hydrate only the due sub-cohort plus Lords pinned by live world activity: active rival expeditions, unresolved rival raid/battle operations, active divine-war participants, and pending conquest decisions. Load and register these records in batches of at most 50, yielding to the browser between batches.
4. Pass the due sub-cohort IDs into `WorldRaidScheduler.processDay()`. Restrict ordinary rival raid dispatch decisions and new rival divine-war declarations to those IDs. Continue processing arrivals, auto-battles, already-active wars, existing operations, and settlement for their pinned participants even when they belong to another sub-cohort.
5. Keep the resident scheduler actor set bounded to the due sub-cohort plus pinned participants. Before evicting an off-cohort actor, persist its world-owned state to that Lord's existing unified IndexedDB record (territory ownership/groups, Vassals/army stacks, HP, raid/war party-slot assignments, next world-raid decision day, active expedition/location metadata, and other mutable scheduler-owned fields). Rehydrate from that canonical record when the cohort becomes due again. Never silently discard off-cohort conquest, war, roster, or expedition state.
6. Replace repeated linear ID searches during batched actor registration with a single ID map/bulk-upsert per batch. Registration remains idempotent and preserves scheduler-owned values where the incoming actor does not authoritatively replace them.
7. Report startup phases before/while they run: actor-cache preparation, context preparation (intelligence, diplomacy, war), Worker creation/readiness, dependency readiness, IndexedDB readiness, sub-cohort loading, batch loading/persistence, and individual-Lord processing. Yield between expensive synchronous context-building stages so the Game Menu can paint the new stage.
8. Add a bounded Worker startup watchdog. It may fall back only before the first sub-cohort/batch processing lifecycle event; it must not interrupt an active Lord cycle, duplicate processing, unlock saving, or advance the world.
9. Preserve the existing save/turn gates. Failures must leave the world visibly failed/paused, not mark work complete.

### Approved source/test change set

- `index.html`: remove the 4,999-record synchronous startup registration; add due-subcohort/pinned-ID selection, 50-record actor loading, yielding, bounded active actor retention, safe persistence before eviction, staged context-preparation status, Worker startup watchdog, and due cohort IDs passed to the world scheduler. Continue registering each processed 50-record batch through the existing callback.
- `world-raid-scheduler.js`: add efficient bulk actor upsert; accept the current due rival ID list in `processDay()`; restrict ordinary rival raid decisions and new divine-war declarations to that list while leaving existing-operation and active-war settlement logic intact.
- `rival-runner.js`: include cohort metadata in world actor projections where needed and ensure canonical record/world actor merging retains the world-owned data required for later cohort reload.
- `rival-worker.js`: retain lifecycle reporting and make startup failure/timeout behavior deterministic; do not change strategic simulation logic.
- Tests: extend `tests/rival-simulation-menu-progress.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `tests/strategic-lifecycle-integration.test.cjs` (or add focused equivalents) to prove:
  - a 4,999-record world does not bulk-register 4,999 actors before the Worker/first cohort starts;
  - only the scheduled sub-cohort is selected for new strategic/ordinary raid decisions;
  - cohort actor hydration and registration occur in batches of at most 50 with yields/progress;
  - active-war/expedition/pending-battle participants remain available off-cohort;
  - off-cohort world-owned changes survive actor eviction and rehydration;
  - duplicate registration remains idempotent;
  - a never-ready Worker is bounded by the startup watchdog, while active cohort execution is never timed out;
  - save/turn locks remain in place until actual completion.
- `.github/workflows/tactical-skill-ai.yml`: ensure the focused tests run in CI.
- `IMPLEMENTATION_LOG.md`: update only after implementation and verification, with actual changed files, commits, complete test totals, and CI results.
- `DESIGN_DECISIONS.md`: do not modify; this is an implementation/performance rule for the existing cohort model, not a new game-design decision.

### Save compatibility and explicit non-goals

- No save-format version change, top-level save layout change, IndexedDB schema/version bump, database migration, or cloud-save protocol change.
- Any additional world-raid runtime metadata must remain optional fields inside existing rival records and default safely when absent; old saves must continue to load and rehydrate.
- Existing cohort assignments, global-turn order, AP budgets, AI action selection, party caps, war caps, battle resolution, conquest rules, XP/veterancy, and outcomes must remain unchanged.
- No record may be skipped, processed twice, or have world-owned state lost because of cohort eviction.

### Implementation and final verification

**Implemented on main:** Commits from `5f00b4bfd03dabcddce64148df7e2297b0b89a41` through final head `73bd1412601cd43f2b59ab4e0a7796706c164caf`.

- New-world initialization no longer builds and registers every rival actor before invoking the first strategic cohort.
- Daily and initial actor residency is limited to the due nine-way sub-cohort plus the pinned active-world participants. Cohort actor hydration and registration use batches of at most 50 with browser yields.
- The world raid scheduler uses bulk ID-map upserts and gates new ordinary rival raid decisions and new rival divine-war declarations on the due cohort IDs. Existing active wars, operations, battles, expeditions, and pending conquest decisions continue to use their pinned participants.
- Off-cohort actor state is persisted into the existing unified Demon Lord record before that actor is removed. Actors are removed incrementally after each saved 50-record batch, then rehydrated when due. Rehydration preserves current world tile, territory/group layout, Vassals, army stacks, HP, cooldown, expedition and raid/war party assignments, and declaration metadata.
- A bounded 30-second Worker startup watchdog falls back to main-thread simulation only before the first cohort-processing event. It does not time out an active Lord cycle.
- The Game Menu reports actor-cache preparation, cache persistence/loading, context preparation, Worker startup, batch loading elapsed time, and stale/no-progress warnings.
- No save format/version, IndexedDB schema/version (remains v1), cloud-save protocol, migration, strategic AI action chooser, AP budget, cohort allocation, battle resolution, conquest rules, XP/veterancy or outcome rules changed.

**Final CI:** GitHub Actions workflow run [#1771](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52218297731), head `73bd1412601cd43f2b59ab4e0a7796706c164caf`: **542 tests passed, 0 failed, 0 skipped**. Main-page JavaScript syntax and embedded dungeon UI syntax checks passed.

### Acceptance criteria

- A new 4,999-Lord game reaches Worker startup and the first A1 batch without an all-4,999 actor-registration pass.
- Only one due sub-cohort (about 555–556 Lords) is eligible for new cohort/ordinary raid decisions on a turn, with DB reads and actor registration chunked into groups of at most 50.
- Loaded scheduler actor payloads are bounded to the due sub-cohort plus explicit active-world pins; other Lords remain in the unified record database and cohort index.
- Existing wars, active expeditions, battle resolution, and pending conquest decisions continue to find their off-cohort participants.
- Off-cohort state survives eviction and subsequent rehydration.
- The menu identifies the actual preparation/worker/cohort/batch stage. A Worker startup stall cannot leave the promise pending forever.
- Full configured CI passes, including syntax checks and integration tests.
- Manual save, autosave, and world-turn gating semantics remain unchanged; saving/advancement stays blocked while cohort processing is incomplete.

---

## Resolved follow-up — Worker lifecycle callback wiring (2026-12-27)

**Status:** Fixed and verified on main. The page calls `runRivalTurnsInBackground(job, onProgress, runOnPage, showLifecycle)`; Worker lifecycle messages reach the menu. The earlier missing-fourth-argument defect is historical and is not present in the current baseline.

- Fix commit: `a1d0562719a4d85c0686f01b8214f9f2589ce1e7`.
- Regression commit: `e56d729a1919169a08292b79073e4890c96ed462`.
- GitHub Actions run #1751 passed 533 tests, 0 failed, 0 skipped.
- Do not treat this resolved wiring defect as the cause of the current report; the current investigation identified the pre-Worker all-record actor registration loop and the daily all-ID hydration path described above.

---

## Current task — Diagnose stalled Rival Demon Lord startup with lifecycle and per-Lord progress (2026-12-27)

**Status:** Complete. Implementation and regression coverage are committed; final CI is green.  
**Verified `main` baseline:** `9175d0f4158eb04f171d2f3264bde41bda1d6045`. The current files were re-fetched from `main`, including `index.html`, `rival-worker.js`, `rival-runner.js`, `demon-lord-simulation.js`, the existing menu progress test, and configured CI workflow.  
**User-observed issue:** After all 4,999 rival records were generated and stored, the menu remained at “Starting strategic simulation” for several minutes. This generation counter is not proof that the strategic pass has started or completed.

### Confirmed requirements from this chat

1. Make the hidden lifecycle stages observable in the existing three-line Game Menu: worker launch, script/catalogue initialization, IndexedDB open, simulation start, sub-cohort/batch loading, and per-Lord processing.
2. Report sub-cohort start with a visible initial `0 / total` count before loading its first batch.
3. Report each Lord as it starts and finishes, counting records consistently with the existing batch progress (including records skipped because they are already complete/dead/absorbed).
4. While one Lord is being processed, display its identifier/position, elapsed processing time, and time since the last activity report. Show a stale/no-recent-update warning after a reasonable interval (30 seconds); this is diagnostic only and must not terminate, skip, restart, or unlock anything.
5. Keep the current worker-first execution and page fallback. Both paths must report equivalent lifecycle and per-Lord events.
6. Preserve all simulation scheduling, AI choices, action limits, game outcomes, persistence ordering, save format, IndexedDB schema/version, and save/turn gating. Do not refresh or reset the user's unsaved world.

### Approved change set

- `index.html`: receive lifecycle and detailed progress events; render startup/loading/batch/Lord states in the existing Game Menu; show elapsed time and a stale-activity warning; provide the same statuses for the page fallback. Do not add a persistent panel to the World/Dungeon screens.
- `rival-worker.js`: send explicit messages after job receipt, dependencies/catalogues are ready, IndexedDB is open, and immediately before strategic processing. Forward sub-cohort/batch/per-Lord activity events.
- `rival-runner.js`: bridge lifecycle callbacks into the shared simulation strategy so worker and page execution use the same events.
- `demon-lord-simulation.js`: emit sub-cohort and batch start events, per-record start/completion events, and low-frequency heartbeats during lengthy individual Lord cycles. Callbacks are observational only and must not influence strategic behavior.
- `tests/rival-simulation-menu-progress.test.cjs` and `tests/demon-lord-simulation.test.cjs` (or focused equivalent tests): cover event order, the initial zero-count event, per-record progress, long-Lord heartbeat, and unchanged menu/save/turn gating.
- `.github/workflows/tactical-skill-ai.yml`: keep/add the focused test files in configured CI.
- `IMPLEMENTATION_LOG.md`: record actual files, commits, test totals, and workflow results after verification.
- `DESIGN_DECISIONS.md`: no change; these are diagnostic UI/progress additions, not a new gameplay rule.

### Acceptance criteria

- The Game Menu distinguishes worker creation, dependency loading, database readiness, simulation start, and active strategic processing.
- Before the first database batch is loaded, the player sees the current turn/sub-cohort and `0 / total`.
- The UI advances per Lord rather than waiting for five Lords, and shows current Lord plus elapsed/last-activity time while one is running.
- A lack of a progress event for 30 seconds is labelled as no recent activity, without changing simulation execution or save/turn locks.
- The page fallback exposes equivalent simulation lifecycle and Lord progress.
- Tests verify lifecycle event forwarding, progress ordering/counts, heartbeat forwarding, and unchanged gameplay/save behavior.
- No gameplay decisions, scheduling, persistence semantics, save serialization, IndexedDB schema/version, migrations, or save/turn gating changes.

### Save compatibility and risk controls

No save-format change, IndexedDB version/schema change, migration, local/cloud save behavior change, or persistent simulation-state field is planned. The new Lord identifiers and timing values are transient progress events/UI state only. The diagnostic stale warning never stops simulation or enables saving/passing turns.

### Implementation and verification

- **Requirements-first spec commit:** `222b7b482e80d2660f024f3386169af63219a0bf`.
- **Implementation commits:** `7ac30e08b50f9b218568507008f9463a7509780b`, `e2af471319ea70c5b361a226eccac271e5bb6b90`, `46a09fcf71f6b548e62f3fdfa36d36639800fce2`, `50a315fe3cd7937908f6c1a55b3ea551b81153b4`, `d0dde8140de86b4873d710fd1900c8eb5a798594`, `c622da648ceac89f012ee30d25fc8764677d4322`, `963ef9b00e241cd971a44debe91c2cd94bc63349`, `673e550ed06ba62ebbf35f6698660e98006b3910`, `d7c7d9d150ab3bfef9546c6ad7a6001f862fdc14`, `37f5e3f38b6c9cbfe88c8f4cbf0092b677845698`, `2238e987a1d74e85ab1206027eb0cde7de85f3dc`, `f1ef332d6878c61d36aaaeb09a3d2db510bd9968`, `d9a50f593443276989f1362adff02ff95774d6a1`, and `92d355aeec1bac38f0bf332fece56b4e96cf7da2).
- **Final verified code head:** `92d355aeec1bac38f0bf332fece56b4e96cf7da2`.
- **GitHub Actions run #1746** (run ID `52213771898`): **532 tests passed, 0 failed, 0 skipped**. The JavaScript syntax check (including inline `index.html` script) and embedded `dev.html` dungeon UI syntax check both passed.
- The first validation run exposed a menu-stage assertion mismatch and a Worker/module cache-version mismatch. Both were corrected; the final run above passed.
- **Save compatibility:** unchanged. No save serialization, database schema/version, migration, local/cloud storage, or save/turn gating changes. New progress/timing data is transient only.

---

## Current task — Show Rival Demon Lord simulation progress in the three-line Game Menu (2026-12-27)

**Status:** Complete. The menu-only progress panel, focused regression test, CI integration, and documentation are committed. GitHub Actions run #1729 (`52209866521`) passed **527/527 tests**, with both JavaScript and embedded dungeon UI syntax checks passing.

**Verified repository baseline:** `main` commit `56a4ea77629c5013cc7a58f96f1721f6eb544b5f`. Relevant current files inspected: `index.html`, `dev.html`, `demon-lord-simulation.js`, `rival-runner.js`, `rival-worker.js`, `README.txt`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and the existing implementation records. The main-page header containing `#topStatus` is hidden while in-game; the existing three-line navigation button opens the `#menu` screen.

### Confirmed requirements from this chat

1. Display the Rival Demon Lord simulation readout inside the existing Game Menu opened by the three-line (hamburger) button.
2. Do not add a persistent progress display to the World Map / normal game screen. The progress readout must not distract from gameplay.
3. Clearly distinguish **Demon Lord generation/storage progress** (up to 4,999 / 4,999) from the **strategic simulation pass** (the current scheduled sub-cohort and its own processed / total count). Completing generation must never be labelled as completing the strategic simulation.
4. Show the current simulation turn, sub-cohort (for example A1), and that sub-cohort's processed / total count; show a clear starting, running, completed, idle, or failed state as applicable.
5. Keep the displayed values current while the menu is open, and show the most recent state immediately when the player opens the menu during or after processing.
6. Preserve the existing save format, IndexedDB schema/version, simulation work, and save/turn gating. No save migration or gameplay-balance changes.

### Repository-verified behavior relevant to this task

- `initializeRivalDemonLordCohorts()` generates and persists the 4,999 rival records, reporting generation progress separately.
- `processRivalDemonLordCohorts()` subsequently runs the scheduled strategic pass. Its worker reports per-sub-cohort progress through `runRivalTurnsInBackground()`; the progress includes global turn, sub-cohort ID, processed count, and total count.
- The current progress callback writes only to `#topStatus`. CSS hides the main header during in-game navigation, so the readout is not visible while playing.
- The existing three-line button opens the `#menu` screen, which currently contains the save, return-to-game, and main-menu controls.
- Saving and ending the turn are intentionally gated while rival simulation is active or has failed; those conditions are not changed by this task.

### Planned change set

- `index.html`: add a compact Rival Demon Lord status panel to the existing `#menu` screen; keep it out of the World and Dungeon screens. Track the current generation/simulation progress in runtime UI state, update the panel from generation and worker progress callbacks, and refresh it when the menu opens. Retain clear phase labels and handle completion/failure/idle states without changing the existing simulation lock.
- `tests/rival-simulation-menu-progress.test.cjs` (or an equivalent focused test in the existing suite): verify that the panel lives inside the Game Menu, that the World screen receives no new permanent progress panel, and that generation and strategic simulation are exposed as distinct phases with turn/sub-cohort/count information.
- `.github/workflows/tactical-skill-ai.yml`: include the focused regression test in the configured CI test command.
- `IMPLEMENTATION_LOG.md`: record actual implementation, test results, and commit after verification.
- `DESIGN_DECISIONS.md`: no change planned; this is a UI presentation correction, not a new durable gameplay rule.

### Verification and completion record

- Implementation commits: `11d2c40b44a91a3266e356850754f81aa28d6eae`, `1e55c5a18b021fd08c0bc96004147da228606a4e`, `f4c9a8c49481cc25f307a412dfc78e649a9f65a4`, and `596785623ade42b85c20589df4f28dba8eda7e5b`.
- GitHub Actions run #1729, ID `52209866521`: **527 passed, 0 failed, 0 skipped**. JavaScript syntax and embedded dungeon UI syntax checks passed.
- No save-format, IndexedDB schema/version, migration, rival scheduling, or gameplay-balance changes.

### Acceptance criteria

- Opening the three-line Game Menu during rival simulation displays the current phase and progress.
- The strategic simulation readout distinguishes the current sub-cohort pass from the 4,999-record generation stage.
- Progress continues to refresh while the menu remains open and is up to date when the menu is opened after processing has begun.
- No persistent simulation progress is added to the World Map / normal gameplay screen.
- No save serialization, save format, IndexedDB schema/version, simulation scheduling, AI decisions, or turn/save gating behavior changes.
- Focused tests and configured CI/syntax checks pass; actual results and final commit are recorded.

---

## Current task — Login-free cross-device single-player cloud saves (2026-12-27)

**Status:** Approved by the user. The cloud-save source, SQL migration, UI integration, tests, and documentation are implemented. GitHub Actions run #52196782437 passed **521/521 tests**, with both JavaScript syntax checks passing. Supabase project activation remains pending.  
**Verified repository baseline:** `main` commit `c1c9b9b6e94855a513a8ec9a54d360da350a0425` (latest commit checked for this task). The root `README.md` does not exist; the project uses `README.txt`.  
**Inspected current files:** `README.txt`, `index.html`, `engine.js`, `save-chunks.js`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and `DESIGN_DECISIONS.md`.  
**Source baselines:** `index.html` blob `7d972b70e5760718a4ab71bfc5eab78863e7f135`; `engine.js` blob `4af38c2613f9f860068ab8d91b652a07bbad4078`; `save-chunks.js` blob `e9a5216b509580dd24c4877af0686f065772a3be`.

### Repository-verified existing behavior

- The game currently has **no network calls** in its deterministic engine.
- The save adapter in `index.html` uses IndexedDB database `three-factions-saves`, version 1, object store `saveRecords`. It imports legacy `localStorage` save slots into IndexedDB and retains `localStorage` as a browser-local fallback.
- The current UI has three manual save slots and three rolling autosave slots. Autosaves are produced every seven global turns.
- A save is not a single self-contained record. `save-chunks.js` stores named-Adventurer profile groups as separate content-hashed records and records the references on the save. Rival Demon Lord cohort records are separately stored under keys scoped by the save's Demon Lord database ID. The snapshot's `dungeonState`, `world`, Adventurer chunks, and all corresponding Demon Lord records must travel together.
- `engine.js` owns the canonical `save()` / `load()` serialization and hydration path. Keep that format and its existing migration/hydration logic intact.

### Confirmed requirements from this chat

1. There is one player and one shared single-player world/save. Do not build multiplayer, shared profiles, invitations, or per-player accounts.
2. There must be **no login screen, username, password, email, or recurring authentication step**. Every device opening the deployed game connects to the same cloud save automatically.
3. The cloud copy is the cross-device source of truth. The browser's existing IndexedDB remains a local backup/offline cache.
4. Load the cloud snapshot automatically when the game is opened/continued and a cloud save exists. A first-time device with no cloud cache must be able to retrieve and resume the same world.
5. Manual saves and the existing autosave cadence synchronize to the shared cloud save. Failed/offline cloud writes remain locally saved and are retried when connectivity returns.
6. Include the entire saved world: main save payload, every Adventurer profile chunk referenced by it, and every rival Demon Lord cohort record referenced by its saved cohort database ID. Do not upload only the top-level save pointer.
7. Protect against stale-device overwrites. Cloud writes must use a monotonically increasing revision / compare-and-swap check. A device with an out-of-date revision must not silently replace a newer cloud snapshot. When a true conflict occurs, show a clear reload-cloud / explicitly-overwrite choice rather than silently discarding either version.
8. Retain a small rolling set of previous cloud snapshots for recovery. Keep local browser backups as well.
9. No current saves need to be migrated; the user confirmed there are no existing saves to preserve. Nevertheless, do not introduce an unnecessary game save-format change, IndexedDB version bump, or destructive migration.
10. The user accepts the free Supabase database allowance as sufficient for this single-player save at this stage.

### Important no-login access trade-off

Without any user login, device pairing, passkey, or secret supplied separately on each device, the game cannot prove which human is connecting. The approved simple model is one anonymous shared save endpoint with narrowly scoped policies for the single global save. Anyone who obtains the public game URL and inspects its client configuration could potentially read or overwrite that same save. This is an explicit single-player convenience trade-off, not private/authenticated storage. Do not claim that a public anonymous endpoint is private or protected from other visitors.

### Approved implementation change set — implemented

1. **New `supabase/migrations/...` SQL migration**
   - Create a single shared-save head/metadata record, snapshot records, and per-snapshot payload-record storage.
   - Provide a transactional compare-and-swap publish function that advances the current revision only when the caller's expected revision matches.
   - Retain the latest three completed snapshots and clean up older snapshot rows after the new snapshot becomes current.
   - Enable narrowly scoped anonymous policies only for the single shared-save tables/functions. No Supabase Auth users or per-player rows.
   - Do not store the game's static assets in Supabase.

2. **New `cloud-save.js` and `cloud-save-config.example.js`**
   - Implement the browser cloud adapter using the Supabase project's public URL and publishable/anon key (no service-role key in the browser).
   - Package a consistent cloud snapshot from the existing IndexedDB records: the main save, all referenced Adventurer chunks, and all Demon Lord cohort records under the snapshot's saved database ID.
   - Upload dependent records under a new snapshot ID first, then atomically publish the new head revision. Restore every record to IndexedDB before handing the save to the existing `loadSaveData` path.
   - Track the last-known cloud revision locally. Reject stale writes; never silently last-write-wins over a newer device revision.
   - Queue failed/offline saves locally, retry on reconnect/startup, and surface conflicts without automatically destroying either copy.
   - Keep the client configuration limited to the public Supabase URL and anon/publishable key. Do not add any service-role or server secret to front-end files.

3. **`index.html` integration**
   - Load the cloud adapter and configuration.
   - Automatically discover/download the current global cloud save when opening/continuing the game.
   - Synchronize manual saves and the existing seven-turn autosaves to the global cloud snapshot, while preserving the existing local slots/autosaves as recovery copies.
   - Show a small cloud status (connected/syncing/offline/conflict) and actionable conflict handling; do not add a login screen.
   - Keep new-game flow available when no cloud save exists. Do not silently overwrite an existing cloud world when starting a new game; require an explicit replace confirmation.
   - Do not change world simulation, combat, AI, save serialization format, or the existing save database version.

4. **Tests and documentation**
   - Add focused `tests/cloud-save.test.cjs` coverage for complete snapshot packaging, linked Adventurer/cohort records, round-trip restoration, revision compare-and-swap, stale-writer rejection, retries, and snapshot retention.
   - Add integration coverage proving a save created on one simulated device can be hydrated on another, including the full Demon Lord cohort database and Adventurer chunks.
   - Update `SYSTEMS.md`, `README.txt`, `IMPLEMENTATION_LOG.md`, this specification, and `DESIGN_DECISIONS.md` as appropriate after verification. Record the public no-login access trade-off explicitly.
   - Run focused tests, the full configured CI workflow, JavaScript syntax checks, and embedded dungeon-page syntax checks; report actual results.

### Acceptance criteria

- Two different browsers/devices opening the same deployed game load the same single-player world without any login step.
- Saving or autosaving from either device publishes all world, dungeon, Adventurer, and rival Demon Lord data to the shared cloud snapshot.
- A second device can restore and continue that exact snapshot using the unchanged game hydration path.
- Offline saves remain available locally and are retried when online; a stale device cannot silently overwrite a newer cloud revision.
- Recovery snapshots and local backups remain available.
- The feature adds no multiplayer/account system, no game save-format migration, and no IndexedDB version change.
- Tests verify the complete record graph, cross-device hydration, revision safety, and failure handling.

**External setup dependency:** Supabase project provisioning cannot be performed through the repository connection. After the code/migration are prepared, the user must create the Supabase project (or provide an existing project), run the included SQL migration, and supply its project URL plus public anon/publishable key so the static game can connect. The anon key is intended for browser use and must be constrained by the migration's policies; a service-role key must never be supplied.

---

## Completed task — Rival Demon Lord territory-group decision-making and delegated command (2026-12-27 to 2026-12-28)

**Status:** Complete. Gameplay implementation, save-bridge integration, regression coverage, project documentation, and final CI verification are committed on `main`.  
**Starting code baseline:** `57d57ae6b6a073268c947f5220b5df7b02fcf5b5`.  
**Final verified code head:** `61bf091cac98110e3c832b428bc38e16c13dbf04`.  
**Final GitHub Actions run:** #1715, run ID `52197610274`, **524 tests passed, 0 failed, 0 skipped**. Both JavaScript syntax checks, including the embedded dungeon UI script syntax check, passed. The matching GitHub Pages deployment run #2784 (`52197608875`) succeeded.  
**Save compatibility:** No IndexedDB version/schema migration, database-version bump, destructive migration, or breaking save-format change.

### Implemented behavior

- Rival direct hostile-Demon-Lord kills now evaluate whether to divide conquered holdings rather than automatically splitting whenever a valid Vassal exists. The decision weighs surviving inherited troop value, conquered territory value, overseer suitability, the victor's existing personality/leadership traits, and the marginal AP opportunity cost of adding another group. Division is generally favored when valuable survivors can be kept, but absorption remains possible when the strategic value does not justify the AP reduction.
- A divided group receives a distinct available Vassal overseer while the main group remains staffed. A Vassal cannot oversee multiple satellite groups. Surviving enemy Vassal characters are transferred into the victor's Vassal roster; ordinary troop stacks are transferred into its army roster. The defeated Lord's leader is not inherited.
- Each group retains a separate per-territory dungeon layout. Captured dungeon-site layouts become the starting layouts for a divided group and are routed back to the associated territory site. Group defenders use only the assigned group's troops and overseer; legacy actors without group metadata retain their previous whole-roster defense behavior.
- Each overseer autonomously organizes only troops assigned to its group and manages dungeon layout only for territories in that group. The delegated command pass uses the overseer's personality/playstyle, with a deterministic fallback for Vassal records that lack a playstyle profile. Group command plans cannot reach across group ownership boundaries.
- Overseers receive **no separate AP**. They do not increase, regenerate, or independently spend AP. AP-costing dungeon-management actions use the same shared AP budget as the parent Demon Lord. The existing group multiplier is unchanged: every additional separated group halves the parent's effective AP again.
- Every **30 in-game days**, the rival AI reevaluates each staffed satellite group using the group's military/dungeon value, overseer suitability, personality, and AP cost. It may voluntarily consolidate a division when the delegated value no longer justifies the AP penalty.
- Voluntary consolidation moves territories into the main group and preserves/reassigns all affected troop records, Vassals, and separate dungeon layouts. Unit IDs, quantities, HP, XP, Veterancy, equipment, injuries, and positions are preserved; stale group commander metadata is cleared. This voluntary operation is distinct from the existing seven-day forced collapse for an unstaffed group, whose established troop-loss behavior remains unchanged.
- World-owned territory groups, Vassals, troop stacks, dungeon layouts, and Demon Lord HP/status are reconciled into the unified rival cohort record before the next strategic cycle. Existing simulation saves are hydrated from authoritative world state so an older simulation snapshot cannot undo a conquest or revive a changed leader.
- Player-directed pending Absorb/Keep Divided conquest choices remain unchanged. The ordinary non-war three-party expedition cap and ten-party-per-side war cap remain unchanged. White-peace scoring and the 25% urban-destruction default were not changed.

### Files changed

- Gameplay/state: `war-management.js`, `world-raid-scheduler.js`, `demon-lord-simulation.js`, `rival-runner.js`, `index.html`.
- Regression coverage: `tests/war-management.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`.
- Documentation: `SYSTEMS.md`, `DESIGN_DECISIONS.md`, this specification, and `IMPLEMENTATION_LOG.md`.

### Verified acceptance criteria

- A valid overseer is necessary but is not sufficient for an AI division.
- The immediate direct-kill decision takes surviving troops, personality, overseer suitability, territory value, and AP cost into account.
- Satellite overseers manage their own group's troop organization and dungeon layout without obtaining additional AP or touching another group's assets.
- Shared AP reflects the unchanged multiplier for all active groups; delegated actions and the parent action loop debit the same pool.
- Periodic review runs on the 30-day cadence and survives save/reload.
- Voluntary consolidation preserves troop, Vassal, and dungeon state; forced unstaffed collapse remains the separate existing rule.
- Player conquest decisions, war party caps, and legacy saves remain compatible.
- Final full CI passed: **524/524**, zero failures or skips; JavaScript and embedded dungeon UI syntax checks passed. GitHub Pages deployment succeeded.


---

## Current task — War Update: divine wars, human wars, territory groups, conquest, and population losses

**Status:** The 2026-12-27 War Update completion pass is implemented on `main`. Final code verification: GitHub Actions run #1640 succeeded with **495 tests passed, 0 failed**, plus JavaScript and embedded dungeon-page syntax checks; the latest panel eligibility-refresh change is included in the subsequent verification run. No gameplay work remains gated on the former change-set proposal.  
**Date:** 2026-12-27  
**Verified pre-code main commit:** `0f23ec06573428eb9ce21080b25d3405e6df9636`.  
**Pre-code source baselines:** `engine.js` `e8e830f823b60c7e8d5840f46d46ee71ff55d878`; `world-expeditions.js` `7c97b0ad3936e5eac5f6e775ce5142f6b60e242d`; `world-raid-scheduler.js` `d0cecf44614071f8a1601f8cdd5ac048a39064fe`; `demon-lord-simulation.js` `4fe142ba3915488e21f49d7d615109e5f2284100`; `rival-runner.js` `d65f8412f752e6e054087cf648c78f30ad2d2543`; `rival-worker.js` `139842e0a425faa16c34d4f8e8e11df4cd1956c5`; `index.html` `209c9a002374ce4dbe2994e3060e1cb66253c973`; `SYSTEMS.md` `e9678414ad9595c2a295c3ce1b0a9278dd97590d`.  
**Existing behavior verified:** ordinary Demon Lord world deployment is capped at three deployed expeditions; rival Demon Lord nominal AP is calculated from level and owned territory count; country sovereignty (`world.countries.territoryCountry`) and territory alignment (`world.owners`) are separate records; the world clock advances three turns per day; Vengeance eligibility, target-focused objectives, and persistent national war campaigns are integrated into the shared war records and scheduler.  
**Save compatibility constraint:** Do not introduce a database-version bump, destructive migration, or break existing saves. The proposed implementation needs additive optional war/territory-group fields in the existing world and Demon Lord records; older saves must hydrate with empty/default state. This additive persistence extension is part of the change set and requires approval before gameplay-code edits.


## War Update completion pass — current chat (2026-12-27)

**Repository baseline reviewed:** latest `main` commit `0f23ec06573428eb9ce21080b25d3405e6df9636`. The root `README.md` is not present on `main`; no alternate README was substituted.  \
**Baseline CI:** GitHub Actions run #1563, run ID `52088422471`, succeeded with **476 tests passed, 0 failed**, plus JavaScript and embedded dungeon-page syntax checks.  \
**Save constraint remains:** no save-format/schema-version change, IndexedDB version bump, destructive migration, or breaking change to existing saves. Existing saves hydrate with default/empty optional war state.

### Confirmed implementation already present — retain and extend

- `war-management.js` provides persisted war records, declaration/turn clocks, grace windows, protections, AP suppression, bilateral truces, war-party counting, peace-offer primitives, population casualty accounting, Order homeland defense, Demon Lord defeat/core/group helpers.
- `world-expeditions.js` tags war expeditions, enforces up to ten concurrent outgoing parties per side, and keeps the ordinary Demon Lord three-party limit for non-war expeditions.
- Player-selected expeditions can be associated with active player divine wars through `playerWarAssignmentForTile`.
- `world-raid-scheduler.js` has persistent Vengeance campaigns and human-human mobilization, while the ordinary rival raid scheduler remains separate.
- `engine.js` world-battle resolution already writes battle condition and progression back for both attacker and defender rosters and records persistent Adventurer deaths through the canonical death path. Preserve this behavior; do not add a competing copy/death implementation or double-count character casualties.
- The War Management panel, player urban-assault modal, territory-group controls, conquest/helper unit tests, and the 476-test CI baseline are already present. Do not rebuild these systems from scratch.

### Completion audit findings — gaps to close

1. **Divine-war deployment is incomplete for simulated Demon Lords.** Rival Demon Lords can autonomously declare divine wars, but their normal raid scheduler still dispatches ordinary known-target raids and does not run a dedicated war campaign that fills/rotates up to ten war-party slots against the declared opponent. The player can tag selected expeditions for a divine war, but the interface does not provide a complete war-party management/dispatch view or clear slot/return status for all player war parties.
2. **Early divine-war termination is missing.** `WarManagement.processTurn` settles divine wars at the scheduled end, but does not settle immediately when a participant is killed/eliminated earlier. This can leave protection, AP locks, or the war record active after a Lord has died.
3. **Live conquest resolution is not connected to the canonical conquest helpers.** The scheduler's war-operation outcome path mutates some rival territory/member fields directly and does not consistently invoke `resolveTerritoryCoreDestruction` / `resolveDemonLordDefeat`. The world-battle result currently supplies roster/death/progression data but does not by itself identify a resolved core/territory settlement. Player-vs-rival, rival-vs-rival, Demon Lord-vs-human, and human Vengeance outcomes therefore need a single authoritative bridge from a completed battle to the correct territorial action.
4. **The direct-kill inheritance helper has unsafe defaults.** `resolveDemonLordDefeat` can collect surviving units for inheritance when no explicit divided-territory choice is supplied. Inheritance must occur only on the approved direct Demon Lord/Vassal kill plus explicit valid divided-territory outcome. Core/all-territory elimination and absorption must destroy the defeated Lord's remaining units. Invalid divided choices must fail atomically or safely resolve as absorption without leaving orphaned units.
5. **Urban settlement AP and population effects need correction.** `resolveUrbanAssault` currently adds 100 to `baseApMax` when a Demon Lord claims a settlement, which duplicates the existing territory AP formula and is not allowed. Settlement destruction applies the supplied casualty fraction, while occupy/leave currently apply no civilian population loss. Every successful attack on a settlement must have the correct battle-driven casualty and infrastructure consequences, with no duplicate accounting for Adventurer defenders killed in the tactical battle.
6. **Human-human white peace is only partly connected.** Peace-offer/respond APIs exist, but the AI does not use the acceptance score to make/respond to offers. The 90-day balanced-loss fallback can settle white peace without an actual mutual proposal and acceptance. Negotiated white peace must go through the mutual-acceptance path and apply concessions exactly once.
7. **Opportunistic war against a neighbor weakened by another war is unreachable.** The declaration pass excludes every country already participating in a human-human war before it evaluates the `targetAlreadyBusy` condition. This prevents the approved opportunistic target rule from ever firing for a busy neighbor.
8. **Vengeance and human-war campaign outcomes need full-campaign verification.** Party roster persistence already exists in the engine; the completion pass must verify it end-to-end while integrating real battle deaths, aggregate civilian casualties, territory/core outcomes, reinforcement/coalition behavior, greater-threat withdrawal, and exactly-once campaign settlement.
9. **Project documentation is stale.** The current task status still says gameplay implementation is pending, `IMPLEMENTATION_LOG.md` has no War Update implementation entry, and `SYSTEMS.md` still describes conquest/absorption as a future integration. Update all four project documents after the code and CI results are verified.

### Implemented completion-pass change set

1. **`war-management.js` — authoritative lifecycle, peace, casualty, and conquest rules**
   - Settle a divine war immediately when a Demon Lord participant is dead/eliminated; release protection/AP suppression and apply the bilateral truce only when both Demon Lords survive.
   - Make direct-kill inheritance conditional on an explicit, valid divided-territory choice. Validate level-five unlock and a stationed living Vassal before mutation; make absorb/divide operations atomic. Full core/territory elimination and absorption always wipe the defeated Lord's remaining units.
   - Keep country sovereignty separate from tile alignment and Demon Lord territory ownership. Make territory settlement idempotent and ensure absorbed IDs alone receive one-day protection.
   - Remove the extra +100 territory-claim AP award from the urban settlement helper; use the existing territory-based AP formula once.
   - Route human-human white peace through a proposal, recipient acceptance, and exactly-once concessions. Keep the minimum 90-day rule, border restoration/retention, and gold/intelligence/party-transfer offers.
   - Add/adjust helpers only where needed to make the authoritative casualty and settlement APIs safe for existing saves and legacy records.

2. **`world-raid-scheduler.js` — live war campaigns and battle-result orchestration**
   - Add a persistent war-deployment loop for rival Demon Lord divine wars. It must select legal targets within that Lord's active war, use the correct attacker/defender seat, deploy up to ten concurrent parties per side, rotate a returned party into an open slot, and stop/release deployments when the war settles. Preserve ordinary raid target knowledge and the ordinary three-party non-war limit.
   - Fix opportunistic human-war target eligibility so an uncommitted aggressor may attack a weakened neighbor already engaged elsewhere, while preventing duplicate wars with the same pair and preventing one country from attacking many neighbors simultaneously beyond the existing one-active-war rule.
   - Add AI white-peace proposal/response processing after the minimum duration, using current strategic strength, territory/capital control, casualties, personality, and urgent competing threats. Recipient acceptance must be evaluated; proposals may be rejected. Apply agreed concessions and territory settlement exactly once.
   - Connect completed war battles to the canonical core/territory settlement helpers for all actor combinations: player Demon Lord, rival Demon Lord, human Vengeance parties, and human-human parties. Resolve direct Lord kills separately from non-final core destruction and last-core/all-territory elimination. Never inherit units on a core/all-territory wipe.
   - Ensure player/rival divine-war target filtering and campaign dispatch obey grace periods, outside protection, bilateral truces, declaration cooldowns, coalition side slots, and the ten-party limit.
   - Make Vengeance termination conditions respond to actual persistent character deaths and aggregate population losses without counting the same casualty twice; preserve exactly-once refusal penalties, alliance benefits, and war settlement.

3. **`engine.js`, `world-expeditions.js`, and `index.html` — battle bridge and playable controls**
   - Preserve canonical two-sided roster persistence and use its actual attacker/defender death/progression results when updating war records.
   - Supply explicit, battle-grounded result metadata to the scheduler for territory/core settlement; do not infer direct Lord death from an unrelated defender casualty.
   - Expose clear player war-party controls/status for each active divine war, including side assignment, current slot use, party return/redeployment, and grace/protection/cooldown feedback. Reuse the existing map expedition flow where possible rather than creating a second movement engine.
   - Complete player-facing conquest settlement for direct Demon Lord kills and applicable territory choices. Show Divide only when the victor is level 5+ and a valid Vassal can supervise; otherwise offer/resolve Absorb. Persist pending choice safely across save/reload.
   - Update the War Management panel to show relevant active wars, party slots, pending human-human peace offers, negotiated outcomes, and completed settlement status. Keep diplomacy/war actions distinct from the unrelated personal relationship UI.
   - Apply battle-driven civilian casualties for settlement attacks consistently across destroy/occupy/leave outcomes. A destruction percentage may add to the casualties from the battle, but total loss must be capped by the settlement and country populations. Existing tactical Adventurer deaths remain the canonical character-death path.

4. **Regression coverage**
   - Add a multi-day rival divine-war campaign test from declaration through ten-party dispatch/slot reuse, grace/protection, battle, core/Lord outcome, early termination, cooldown/truce, persistence, and next scheduler day.
   - Add player divine-war dispatch/slot/return coverage and confirm ordinary non-war three-party deployment remains unchanged.
   - Add end-to-end conquest coverage for direct Demon Lord/Vassal kill with valid divided inheritance; invalid/missing overseer fallback; absorption; non-final core destruction; final-core/all-territory wipe; human liberation; Demon Lord-vs-human acquisition; and player/rival save hydration.
   - Add full Vengeance and human-human campaign tests covering real Adventurer roster/death persistence, population/reserve/global accounting invariants, parties refusing/volunteering/being conscripted, allied deployment, weakened-neighbor declarations, outside elimination, reprioritization, and campaign settlement.
   - Add human-human 90-day peace tests for offers, rejection, acceptance, both border outcomes, gold/intelligence/party concessions, no concession double-application, and AI greater-threat peace decisions.
   - Add urban assault tests for destroy/occupy/leave casualty accounting, Order's temporary 2× defender modifier, claimed-territory AP calculation exactly once, dungeon reset/retention, and save/reload of a pending conquest decision.
   - Run the full configured CI test command and JavaScript/embedded-page syntax checks. The existing 476 tests must remain green; report the final total and any remaining failures truthfully.

5. **Compatibility and documentation**
   - Preserve the current save format and IndexedDB version. Add only optional, default-hydrated fields where absolutely required; verify old-save load and save/reload for pending/active/settled wars.
   - Update `IMPLEMENTATION_SPEC.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, and `IMPLEMENTATION_LOG.md` to reflect verified behavior, changed files, tests, CI run, and remaining caveats. Do not claim completion of any untested path.
   - Do not broaden this pass into unrelated combat tuning, party betrayal, intelligence, prisoner, or creature-balance work.

### Acceptance criteria

- Player and rival Demon Lord divine wars both deploy actual war-tagged parties against the correct opponent, respect one grace turn, block outsiders, suppress only the declaring Lord's AP regeneration on the specified turns, enforce ten parties per side, and settle/clear protections immediately on early elimination or at turn 90.
- Ordinary raids remain limited to three Demon Lord parties. War troop capacity is per-party roster capacity as already specified and is not reinterpreted as a troop-count cap.
- Every completed conquest follows one authoritative result: a direct Lord/Vassal kill, an individual non-final core destruction, final-core/all-territory elimination, human liberation, or Demon Lord acquisition of human territory. Ownership/alignment, site registry, territory groups, units, and AP all reconcile exactly once.
- Surviving defeated-Lord units are inherited only for the approved direct-kill + explicit divided-territory choice. All other defeated-Lord units are deleted. A valid stationed Vassal oversees each resulting divided group; no orphan units/duplicate territory IDs remain.
- Successful urban attacks apply appropriate settlement/civilian casualties; saved Adventurer deaths are recorded once. Country current population, reserve population, active Adventurer records, registry-wide totals, and settlement population remain consistent and nonnegative.
- Human-human wars can be declared against hostile/unfriendly neighbors and genuinely weakened neighbors; campaigns mobilize parties/abstract manpower, resolve casualties and strategic territories, and settle only through applicable elimination, victory/defeat, or mutually accepted white peace after 90 days.
- AI white-peace offers use strategic conditions and acceptance scoring; accepting party-transfer/gold/intelligence concessions applies them once and updates country/member ownership and population accounting.
- Vengeance campaigns continue to use human military rules, not divine protections or AP locks, and end under the agreed target-elimination, loss, casualty-tolerance, reinforcement, or greater-threat conditions.
- Pending player conquest/peace decisions survive save/reload. Old saves load without migration/version changes.
- Full CI passes with zero failures and all project documents reflect the verified result.

### Confirmed requirements — USER-SPECIFIED

#### 1. War types and shared performance limit

Implement four distinct war types:
1. Demon Lord vs Demon Lord — the Evil God’s divine-war system.
2. Demon Lord vs human country — the Demon Lord invokes the Evil God’s system against a human country.
3. Human country vs Demon Lord — a human Vengeance War using ordinary human military rules, not the Evil God system.
4. Human country vs human country — ordinary political/military warfare, not the Evil God system.

Every active war has a maximum of **10 outgoing parties per side at one time**. The limit counts deployed parties/expeditions, not the number of troops or units inside each party. Each party may carry uncapped troops for that war, subject to normal individual unit/stack validity. A coalition is one war side and shares that side’s 10-party limit. A party cannot be assigned to two concurrent wars or deployed twice. Count parties while they are in transit, engaged, or deployed away from home and not yet returned. As a party returns and is released, another eligible party may deploy.

This is a **war-only** cap. Preserve the ordinary three-party Demon Lord deployment cap and ordinary non-war expedition limits. Do not globally raise the normal cap.

#### 2. Demon Lord vs Demon Lord — divine war

- Only a Demon Lord at level 10 or above may declare.
- The war lasts 90 world turns (30 days at three turns per day). Turn 1 is a grace period: neither participant can attack the other.
- During the 90-turn war, no outside party can attack either participant. This includes other Demon Lords, their raid parties, human countries, and human adventurer parties. Existing outside attacks that would violate the protection must be safely suspended, recalled, or otherwise prevented from resolving against either protected participant.
- From turns 2–90 (89 turns), the declaring Demon Lord regenerates no AP. Do not drain already-held AP. The defending Demon Lord retains normal AP regeneration.
- War parties may carry units without the ordinary Vassal-count-based expedition cap. Dungeon special attacker/invader restrictions, including the 12-invader restriction, are lifted for battles belonging to this divine war.
- Demon Lords below level 10 remain unable to leave their own territory personally. Level 10 remains the threshold for personal travel.
- At the end of turn 90, territory changes made during the war settle and become permanent. If both Lords survive, enforce a 90-turn bilateral truce. Neither can attack/raid the other during the truce. The former declarer may still raid other Demon Lords and countries.
- After the divine war ends, the declarer cannot declare another Evil-God-system war against any Demon Lord or human country for 90 turns. This declaration cooldown is separate from the bilateral truce.
- If either Lord is eliminated before the scheduled end, settle the conquest immediately; do not keep a dead Lord’s war active.

#### 3. Demon Lord vs human country — divine war

- A level-10-or-higher Demon Lord may declare divine war on a human country.
- The declaring Demon Lord alone receives 90-turn protection from outside attacks. The target human country receives no protection and remains vulnerable to other countries, Demon Lords, and adventurer parties.
- Turn 1 is a grace period between the declaring Lord and target. The declaring Lord regenerates no AP on turns 2–90.
- The war-only 10-outgoing-party limit applies to each side. Each outgoing party may carry uncapped troops; divine-war dungeon restrictions, including invader limits and Vassal-based unit caps, are lifted for the declaring Lord’s war operations.
- Human territories conquered through this divine-war system become the Demon Lord’s permanent territories when conquest settles and are established as dungeons/extensions of the Demon Lord’s territory. Use the same territory absorb/divide choice for the newly acquired land.
- There is no bilateral truce with the human target after this war. The Demon Lord may resume ordinary raids against that same country after the declaration cooldown; the 90-turn declaration cooldown still prevents another divine-war declaration.
- Two or more Demon Lords may independently declare divine war against the same human country at the same time. Each war has its own declaration, participants, clock, and conquest attribution. A human party may not be duplicated across concurrent wars.

#### 4. Human country vs Demon Lord — Vengeance War

- This is a human military campaign and does not invoke the Evil God’s system.
- It must not grant the Demon Lord divine-war immunity, stop Demon Lord AP regeneration, remove dungeon-special restrictions, or lift ordinary Vassal/army limits.
- Reuse the existing Vengeance threat, target identification, vendetta, raid objective, and event infrastructure, but build a persistent national campaign on top of it. This is not merely the existing occasional Vengeance objective.
- The host country targets all territories held by the Demon Lord and keeps sending available parties as deployment slots open. The country may have up to 10 campaign parties deployed at once.
- Friendly neighboring countries that have the appropriate relations and independently want the Demon Lord eliminated may join as allies. The host and allies form a coalition side sharing the 10-outgoing-party limit for this Vengeance War.
- Parties may refuse to participate. A party refusing a Vengeance War receives a severe infamy increase and reputation loss. Exact numeric magnitudes are balancing values to be tuned in tests, not invented as new hard-coded values in this specification.
- End the campaign when any applicable condition occurs:
  A. The Demon Lord is killed or all of the Demon Lord’s territories are eliminated.
  B. The coalition has destroyed enough Demon Lord territory while suffering such heavy losses that continuing is unjustifiable.
  C. The host country’s deployed war forces are personally wiped out.
  D. Host-country casualties exceed its national tolerance; the host withdraws, with the agreed allied-country benefit/boost applied.
  E. Losses and reinforcement travel delays make continued operations impractical.
  F. A more important threat forces reprioritization: another Demon Lord becomes a greater danger, a major atrocity or equivalent threat occurs elsewhere, another country declares war, or another pressing national emergency requires forces to be recalled.
- A larger threat can cause strategic withdrawal even when the Vengeance campaign is not a military defeat.

#### 5. Human country vs human country

- Countries may declare ordinary war because of hostile relations, opportunistic expansion against a weak neighbor, or a neighbor weakened by another war. This is not an Evil God system.
- Model both actual adventurer parties and abstract/imaginary armies representing each country’s population. Actual parties can volunteer, refuse and continue ordinary adventuring, or flee their country. A sufficiently disreputable/authoritarian country may forcibly conscript non-participating parties.
- The imaginary army derives manpower from population. Wealth improves equipment/supplies; intelligence improves tactics/command and strategic assessment. Infrastructure, experience, strategic terrain, and actual adventurer parties also contribute to effective strength.
- Resolve strategic engagements around important territories/features such as cities, towns, ports, castles, and capitals. Compare both sides’ imaginary strength and actual active parties at the territory. Apply casualties to real country population and actual character records, not only to ephemeral battle scores.
- Countries engaging in human-human war receive substantial infamy/negative diplomatic reputation from other countries. Parties that voluntarily join receive the corresponding participation penalty. Forcefully conscripted parties do not receive the voluntary-participant penalty.
- War outcomes include white peace after a minimum of 90 days, declarer victory, declarer defeat, or a side being eliminated by an outside party.
- White peace supports two territorial settlements: restore the original borders, or let each side retain captured territories. When offered the restore-borders option, the currently losing side strongly favors acceptance. When offered retention of captured borders, the currently winning side strongly favors acceptance. These are acceptance preferences, not forced outcomes.
- Either side may offer negotiated white peace with concessions of gold, intelligence, or transfer of specified adventurer parties. A negotiated settlement still requires mutual acceptance and the 90-day minimum, except where a side is eliminated or an outside force wipes it out.
- A currently winning country may still seek white peace when a more pressing threat, repeated Demon Lord raids, population losses, or another war makes continuing strategically unsound.
- The AI must be able to assess whether it is currently winning/losing using strategic territory control, remaining military strength, actual party strength, casualties and settlement/capital control.

#### 6. Population damage and urban assaults

- Attacks by Demon Lord armies, imaginary armies, or adventurer parties against cities/towns/settlements must cause population casualties.
- A player-directed assault on a defended city/settlement opens a 10×10 tactical grid, reusing the dungeon combat framework where possible. The player must defeat the defenders before choosing to destroy, occupy/claim, or leave the settlement/territory as allowed by the war.
- Destroying a settlement kills a calculated percentage of its population and damages/removes settlement infrastructure as appropriate. Remove those people from the owning country’s actual population accounting.
- AI/abstract battles use a strategic casualty calculation but must update the same authoritative population totals. Do not double-count adventurer casualties that are separately removed from active population.
- The percentage/casualty curve is a balance value; tests must verify accounting invariants and plausible scaling rather than enforce an unapproved fixed percentage.

#### 7. Territory sovereignty, tile alignment, and Order homeland rules

- Country sovereignty and tile alignment are distinct. A country may own a tile whose alignment is Order (white), Neutral (gray), or Demon Lord (purple).
- When a human party liberates a Demon Lord territory, the territory becomes **Neutral/gray** but is owned by the country of the party that liberated it. This remains true when that country is an Order country.
- Order/white-aligned territories cannot be expanded or created by ordinary conquest. A country may nevertheless own newly liberated neutral/gray territories.
- Humans defending from Order/white-aligned territory receive a temporary 2× defensive combat progression modifier to their stats and effective level-based combat strength. Do not permanently double saved character stats, levels, XP, or progression fields.

#### 8. Demon Lord territory conquest and consolidation

- When a Demon Lord destroys a territory core, the Demon Lord becomes the territory owner. If the original enemy Demon Lord is still alive, all units remaining on the captured territory are killed/deleted and cannot be inherited. Offer the absorb/divide territory choice for the captured land.
- A Demon Lord who loses all territories is eliminated and all of that Lord’s remaining units are wiped out. All of the Lord’s territories go to the winning Demon Lord.
- If a Demon Lord or that Lord’s Vassals destroy all of another Demon Lord’s territory cores, the Evil God deletes the defeated Lord and all their remaining units. All of the defeated Lord’s territories go to the victorious Demon Lord. This is not a route for inheriting the defeated Lord’s units.
- Preserve the original distinction for a direct Demon Lord kill before all territory cores have been destroyed: where the defeated Lord is directly killed rather than eliminated by losing every territory/core, the winner receives all territories and may use the absorb/divide decision; surviving units on retained, unabsorbed territories may be inherited, while units on absorbed territories are deleted. This is the only proposed surviving-unit inheritance route and must not override the all-territories/all-cores-eliminated wipe rule.
- **Absorb:** reset/regenerate the dungeon layout as a combined dungeon; delete all units in the territories actually absorbed; protect only those exact absorbed territory IDs for one game day; recalculate AP through the existing territory AP formula exactly once. Do not grant an extra 100 AP on top of territory-based AP.
- **Keep divided:** preserve the separate dungeon layouts and units eligible to survive under the direct-kill rule; assign the acquired territories to explicit territory groups. The number of independent split groups applies the AP penalty below.
- When an individual territory is conquered while its original Demon Lord survives, the remaining units on that territory are deleted even if the winner chooses to keep the territory divided.
- A Demon Lord cannot establish a new core/dungeon on human territory through ordinary raiding. That requires the Demon Lord’s divine war declaration. Exception: on an empty human tile with no defenders and no city/town settlement feature, a qualifying army must occupy the tile for three days and spend half the Demon Lord’s nominal total AP to claim it. The AP is charged once when occupation begins; occupation is interrupted if the army is dislodged.
- A human party destroying a non-final Demon Lord core kills all ordinary units on that territory, but the Demon Lord and Vassals there are returned to the nearest safe territory they still own. The captured tile becomes neutral/gray and is owned by the liberating party’s country.
- If humans destroy the last remaining core or kill the Demon Lord, the Demon Lord and all remaining units are deleted. All of the Demon Lord’s territories become neutral/gray and are owned by the country of the human party responsible. This rule also applies when a human party kills the Lord directly.

#### 9. Demon Lord territory groups — level 5 unlock

- A Demon Lord unlocks the ability to split owned territories into explicit groups at level 5. This applies to the player and simulated/rival Demon Lords.
- Every group must contain at least one territory and have at least one living Vassal physically stationed within that group to oversee it. A Vassal assigned to another group, travelling, dead, captured, or absent does not satisfy the supervision requirement.
- If a group has no stationed Vassal for seven consecutive game days, automatically merge that group back into the main territory group and delete all troops stationed in that group. If a supervising Vassal returns before the seven-day deadline, clear the absence timer.
- Each territory belongs to exactly one group. Moving a territory/group between groups must not duplicate territory ownership, dungeon state, units, or AP.
- Each separated group outside the main group halves the Demon Lord’s nominal AP pool. Effective AP = nominal AP × 0.5 to the power of the number of non-main groups. Thus 10 territories with 1,000 nominal AP and 3 total groups (main plus two separated groups) yield 250 effective AP. Regrouping restores the corresponding AP efficiency. Reuse the existing nominal AP formula; do not add a second territory AP award.
- The level-5 grouping right remains unlocked once reached. The main group and each separated group must stay valid after conquest, Lord death, Vassal movement, reload, and old-save hydration.

### Completion results — 2026-12-27

**Implementation status:** The completion-pass code is on `main`; the most recent baseline verification run before the final UI-only preview refresh was GitHub Actions run #1640 (run ID `52183587054`) on code head `f33616e1abcd1502832a8b7f31466acbfef548cb`: **495 tests passed, 0 failed**. Both CI syntax stages passed. Run #1641 validates the later UI preview refresh (`1130daf460913f850a26caba06988622e80b4716`); the final documentation commit will receive its own CI run.

**Implemented outcomes:**

1. Rival Demon Lords declare and deploy divine-war campaigns through dedicated, persisted ten-slot war-party assignments, independently of the ordinary three-party raid groups. Human-country participants in Demon Lord divine wars now mobilize eligible national parties as defenders using the existing voluntary participation, refusal, and forced-conscription rules. Active war rosters do not overlap.
2. Player expedition dispatch/redirection registers and removes party IDs on the corresponding war side. The expedition UI displays the correct separate ten-party war-side quota and three-party ordinary quota.
3. Divine wars settle immediately if either Demon Lord is eliminated. A bilateral truce is applied only when both Demon Lords survive.
4. Completed war battles invoke the canonical core-destruction and Demon Lord-defeat settlement helpers for the applicable attacker/defender and human/Demon Lord combinations. Country sovereignty, tile alignment, and Demon Lord ownership remain separate. Non-final human core losses kill the ordinary garrison and retreat the living Lord/Vassals; final-core, all-territory, and elimination outcomes destroy the defeated Lord's remaining forces.
5. Direct Demon Lord/Vassal kills inherit surviving garrison forces only after an explicit valid divided choice. The defeated Lord's own leader record and non-surviving forces are never inherited. The main group must remain staffed; the divided group requires a separate living available Vassal.
6. When the player is the victorious Demon Lord in a direct-kill war battle, the operation pauses in a persistent `awaiting_player_conquest_choice` state. War Management always offers Absorb and only offers Keep Divided when level five and a valid separate overseer are available. The pending decision and battle result survive a world/engine save reload; invalid overseer choices leave the decision pending without mutation.
7. Human-human wars do not auto-settle as white peace at 90 days. The AI makes and responds to scored proposals using strength, casualties, leadership preferences, territorial crisis, and third-party threats; only the recipient's acceptance settles the war and applies prevalidated concessions exactly once.
8. Opportunistic weakened-neighbor targeting is reachable without allowing an aggressor to begin duplicate or multiple concurrent wars under the existing one-active-war rule.
9. Successful urban assaults carry battle-driven garrison/civilian losses into settlement resolution for destroy, occupy, and leave. The destroy fraction applies only to the remaining settlement population; population and reserve accounting remains capped and exact. The duplicate flat +100 AP award was removed; the existing territory AP formula remains authoritative.

**Verification and persistence:**

- The new `tests/war-campaign-integration.test.cjs` covers ten-party rival deployment, human defender dispatch, direct Lord kills from both war sides, non-final core retreat, human Vengeance liberation, human-human sovereignty capture, negotiated white peace, save/reload of deployed war parties, and player direct-kill conquest choices.
- `tests/war-management.test.cjs` and `tests/world-expeditions.test.cjs` cover atomic division, absorption fallback, early termination, peace concessions, urban population/AP effects, and player expedition war-slot registration/redirection.
- `.github/workflows/tactical-skill-ai.yml` runs the new integration file and syntax-checks `war-management.js`.
- Cache-busting tokens were refreshed for the changed scheduler, engine, expedition, parent, and dungeon-page scripts as applicable. The iframe cache assertion now accepts versioned tokens rather than pinning one stale string.
- No save format or schema migration, IndexedDB version bump, or destructive migration was introduced. Optional war, war-slot, and pending-choice fields hydrate through the existing world save state.
- The root `README.md` is absent on `main`; the implementation used the existing `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` records and did not invent a README.

**Key implementation commits:** `0cb513ec7b5c8fef156f93aa4966fcd1f37d97d9` (persisted player conquest choices); `91c3873d558464f24cff341999461ac906d77a83` (War Management choice UI); `0fcec5dd30b0febb32cf3120e32dbf76c1d610a0` (player choice integration test); `9b5e645df7c7b127c0f6c46a3c6d8b72ee402b71` (pending-choice save/reload test); `6c65e5320a43bdee1fd4e1208ea30785b504556d` (defeated leader excluded from inherited forces); `f33616e1abcd1502832a8b7f31466acbfef548cb` (refresh canonical player Vassal roster); `1130daf460913f850a26caba06988622e80b4716` (UI eligibility preview uses canonical Vassals); `9e7896399fdafd738da6659341c0bff08b34f666` (runtime cache refresh).

### Original initial implementation plan — historical record; completion work is specified in the addendum above

1. Add a dedicated `war-management.js` module as the authoritative manager for war declarations, participants/coalitions, turn timers, party slots, protection/target filters, settlement, diplomatic offers, termination conditions, territory claims and persistent war events.
2. Update `world-expeditions.js` to carry optional war ID/side metadata and enforce a 10-deployed-party limit for war participants while preserving the existing three-party cap for ordinary Demon Lord expeditions. Preserve no-overlap/member ownership checks. Add divine-war-only overrides for troop-count/Vassal caps and dungeon invasion restrictions through explicit battle context.
3. Update `world-raid-scheduler.js` to run persistent Vengeance campaigns and human-human mobilization, recruit/dispatch eligible parties as war slots open, collect coalition participation, process refusals/conscription and reputation consequences, and avoid assigning a party to more than one war.
4. Update `engine.js` for AP regeneration locks, core-destruction outcomes, territory capture/absorb/divide settlement, exact one-day tile protection, human liberation, city assault casualties, Order homeland defensive modifiers and compatible save hydration.
5. Update `demon-lord-simulation.js` and `rival-runner.js` for AI war decisions, level-5 territory grouping, Vassal stationing/absence timers, effective AP calculations, persistent campaign actions and territory-group state. Update `rival-worker.js` if its processing bridge requires additional war/territory context.
6. Update `index.html` and `dev.html` for war declaration/status, territory group management, party mobilization, peace/territory settlement choices, and the player-directed 10×10 urban assault entry point. Integrate with existing diplomacy/world-map UI rather than creating a parallel country/territory registry.
7. Add `tests/war-management.test.cjs`; expand `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/strategic-lifecycle-integration.test.cjs`, and relevant engine/diplomacy/urban-combat tests. Add new test files to `.github/workflows/tactical-skill-ai.yml`.
8. Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` with implemented behavior, and update `IMPLEMENTATION_LOG.md` only after actual code changes and verification.

### Acceptance criteria

- A level-9 Lord cannot declare divine war; a level-10 Lord can. Declaration is persisted and idempotent; invalid/duplicate declarations do not partially mutate state.
- Divine-war turn 1 blocks participant attacks; turns 2–90 permit participant attacks, protect the required participants from outsiders, and suppress only the declarer’s AP regeneration for exactly 89 turns. Settlement occurs at the end of turn 90.
- A surviving Demon Lord pair receives exactly 90 turns of bilateral truce. The declarer’s 90-turn global divine-war declaration cooldown is independent of that truce. A human target receives no postwar truce and remains vulnerable to outsiders during a Demon Lord divine war.
- Multiple Demon Lords can independently declare divine war against one human country simultaneously. Distinct parties are never deployed twice or assigned to overlapping active wars.
- Every war side has at most 10 deployed parties concurrently; return of a party releases a slot. Every party can carry uncapped troops for war under the appropriate rules. Ordinary non-war Demon Lord deployment remains capped at three.
- Divine-war operations lift Vassal-based unit restrictions and dungeon invader limits; human-declared Vengeance and human-human wars do not receive those divine overrides.
- Vengeance campaigns target all eligible territories, refill up to 10 coalition deployment slots, invite qualifying friendly neighboring countries, apply refusal penalties, and terminate correctly for every A–F condition.
- Human-human armies derive power from population/wealth/intelligence and other approved factors, fight at important strategic territories, account for actual party forces and casualties, and produce the approved victory/defeat/white-peace outcomes.
- White peace cannot be concluded before the 90-day minimum except for elimination/outside wipe. Both border options, gold/intelligence/party concessions, mutual acceptance, and winning/losing-side preferences work and persist.
- Player city assault uses a 10×10 tactical grid, requires the defenders to be overcome before settlement destruction/occupation, and reduces the true owning country population exactly once. AI/imaginary army casualty paths update the same totals without double-counting actual party deaths.
- Country sovereignty and tile alignment remain separate. Liberated tiles become neutral/gray but are owned by the liberating party’s country, including Order countries. White Order tiles cannot be created by expansion; their temporary defensive 2× modifier never alters saved permanent stats/levels.
- Core destruction, direct Lord kill, Lord territory elimination, conquest ownership, unit wipe/inheritance, absorption, division, exact one-day absorbed-tile protection, three-day empty-tile occupation, and the human last-core liberation outcome follow the rules above.
- Level-5 grouping validates non-empty groups and stationed Vassals, tracks seven consecutive days without supervision, auto-merges and deletes group troops at the deadline, and applies/restores the exact AP multiplier without duplicate territory AP.
- Player and rival state survives save/load and worker processing. Old saves load with no war/group data and no destructive migration, DB-version change, or save-version bump.
- Deterministic regression tests cover timing boundaries, simultaneous wars, party-slot accounting, party exclusivity, coalition mobilization, all termination conditions, population conservation, country/alignment separation, core outcomes, group supervision/AP, save/reload and ordinary behavior unchanged.
- All configured JavaScript, embedded UI syntax and integration-test workflows pass. No unrelated test or game rule is weakened to obtain a green run.

### Baseline inspection notes

- `world-expeditions.js` currently exports `MAX_DEMON_LORD_PARTIES = 3`; both NPC and player deployment paths enforce it.
- `demon-lord-simulation.js` computes nominal AP as 100 × (level + territories − 1), then uses the nominal value for its 9-turn simulation budget.
- `world-raid-scheduler.js` has existing targeted Vengeance eligibility and party request dispatch. Its ordinary daily dispatch limit defaults to three; war dispatch must be separately bounded by the concurrent war-party slots, not by raising the ordinary limit globally.
- `index.html` keeps country ownership in `world.countries.territoryCountry` and tile alignment in `world.owners`; the implementation must continue to preserve that distinction.
- The existing world clock uses three turns per game day. Existing rival Demon Lord persistence uses one IndexedDB database version and unified per-Lord records; do not introduce a new IndexedDB version just for wars.

---

## Current task — Defer Prison Cell capacity checks until permanent custody

**Status:** Implemented and verified on `main`; full integration workflow passed.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `42672527d8f7cc73ddd686ab59c74aae3ce889a4`.  
**Verified pre-code baseline files:** `engine.js` blob `31a3dd6b2bed1a3743cc02728dc5eb755a3b9df4`; `tests/prisoner-rescue.test.cjs` blob `1c87ca8b176e4ddb8699c82685506acf3dc04ff9`; `SYSTEMS.md` blob `7c8835b4f5222e3c2dc89959052af11986d178a3`.  
**Save constraint:** Preserve existing saves. No save-format/schema version change or migration is needed or authorized.

### Confirmed behavior — USER-SPECIFIED

1. A valid capture attempt, including an accepted group surrender, must not check Prison Cell capacity and must not reserve a cell. Lack of an available cell must never reject ordinary capture before its normal Battle Point cost and capture roll, or reject an otherwise accepted group surrender.
2. A successful capture becomes a **temporary battlefield captive**. It remains tied to the current engagement and eligible for the existing same-engagement rescue behavior while surviving invaders remain in the dungeon.
3. Capacity is checked only when the surviving invaders have fled and temporary captives are about to enter permanent custody. The finalization guard must continue to wait until every invader is captured, escaped, defeated, or dead.
4. At that transfer point, allocate a currently available Prison Cell to each captive. Existing permanent prisoners occupy capacity. Newly transferred captives consume capacity sequentially during the same finalization, so one raid can fill a cell up to its eight-prisoner limit and use additional cells if present.
5. Automatically execute a captive only when no installed Prison Cell has free capacity **at transfer time**. Do not execute merely because cells were full when the captive was first captured; capacity may become available before the invaders leave.
6. Temporary captives do not reserve, count against, or carry a Prison Cell assignment before permanent transfer. Preserve their battlefield position and engagement identity for rescue and history behavior.

### Repository-verified diagnosis

- `engine.js` currently calls `findAvailablePrisonCell` from `combatCapture` and throws when no cell is available, before spending 8 BP or rolling capture success.
- `createTemporaryCaptiveRecord` currently writes `reservedCellId`; `prisonCellOccupancy` counts these reservations as if they occupied cells.
- `finalizeTemporaryCaptives` already waits until every invader is captured/escaped/defeated/dead, but it depends on the earlier reservation instead of finding capacity at the moment of transfer.
- `tests/prisoner-rescue.test.cjs` currently asserts that capture fails without a cell and that a ninth simultaneous captive is rejected before BP is spent. Those assertions encode the behavior being corrected. The same file already covers rescue eligibility and rescue of a current-engagement captive.
- `SYSTEMS.md` documents eight-prisoner cell capacity and current-engagement rescue behavior; it will be updated to state the deferred-allocation timing.

### Expected implementation files

- `engine.js` — remove capacity gating and reservation from `combatCapture`, `enemy_surrender`, and temporary-captive creation; keep group surrender staging atomic; make occupancy reflect only permanent cell occupants; allocate a free cell inside `finalizeTemporaryCaptives` immediately before each transfer; execute only when no cell is free at that moment. Ignore stale `reservedCellId` values on temporary captive records from older in-progress saves when finalizing; re-evaluate current capacity.
- `tests/prisoner-rescue.test.cjs` — replace early-rejection tests and add regressions for capture with no cell, a full cell at capture time that becomes available before transfer, full-at-transfer automatic execution, and multiple captives filling capacity sequentially. Keep and rerun the existing engagement-rescue tests.
- `SYSTEMS.md` — document that temporary captives do not occupy cells and that the capacity check occurs at permanent transfer after invaders are gone.
- `DESIGN_DECISIONS.md` — record this as the confirmed permanent custody/capacity rule.
- `IMPLEMENTATION_LOG.md` — record actual changes, tests, CI result, and commit SHA after implementation; do not pre-record unverified completion.

### Acceptance criteria

1. A downed invader can be captured with no Prison Cell built; the capture attempt still uses the normal 8 BP cost and chance, and a successful captive remains temporary until finalization. An accepted group surrender likewise stages all targets as temporary captives without checking or reserving capacity.
2. Capturing is allowed while all existing cells are full; temporary captives have no reserved cell and do not consume capacity.
3. If a cell becomes available before the invaders leave, the captive is transferred into that cell instead of executed.
4. If no cell is available after all invaders are captured/escaped/defeated/dead, the captive is automatically executed and the existing death, prisoner-history, political-consequence, and event paths run.
5. Multiple temporary captives are allocated one by one against the live permanent occupancy count; no cell exceeds eight prisoners, and overflow captives are executed only after all available cells are full at transfer.
6. Existing same-engagement rescue behavior continues to work before permanent custody; prior-engagement captives remain ineligible.
7. Existing saves and prisoner records remain compatible; no schema/version bump or migration.
8. JavaScript syntax checks and the repository's configured integration-test workflow pass with zero failures.

### Implementation progress — 2026-12-26

- `engine.js` implementation commit: `4aca3acaf3f8ec0d5d6a01aec2df8ab14a65d4c3`. `combatCapture` no longer checks or reserves capacity; temporary captive records no longer include `reservedCellId`; cell occupancy counts only permanent prisoners; `finalizeTemporaryCaptives` finds a fresh available cell for each captive immediately before transfer and executes overflow only when no cell is free.
- The `enemy_surrender` dialogue path also stages the entire accepted group without capacity checks or reservations, preserving atomic staging.
- `tests/prisoner-rescue.test.cjs` regression commit: `58a381d509546925ac307f7e2cad3ea62019a3a8`. Replaced early-rejection assertions with coverage for no-cell capture, transfer-time execution, capacity freed before transfer, sequential allocation across cells, and group surrender. Existing engagement-rescue cases remain.
- `SYSTEMS.md` documentation commit: `a11c2477a92365f90f7d82509ec59b9ed6c49033`. Durable requirements and design-decision addenda include the surrender path.
- Old in-progress save records may still contain `reservedCellId`; finalization ignores that stale field and deletes it when creating the permanent prisoner record. No save schema/version change.

### Validation — PASSED

- GitHub Actions run `52074780158` (run 1463) completed successfully: **447 passed, 0 failed, 0 skipped**.
- Engine JavaScript syntax and embedded `dev.html` script syntax checks passed.
- All eight prisoner/rescue regression cases passed, including no-cell capture, capacity freed before transfer, full-at-transfer execution, sequential allocation across cells, group surrender, and both existing engagement-rescue rules.
- Earlier runs 1461 and 1462 each reported one failure in a separate creature-evolution AI preference assertion; the subsequent full run 1463 passed all 447 tests. No unrelated creature/combat behavior was changed to address those transient failures.
- No save schema/version change or migration.

### Implementation progress — 2026-12-26

- Canonical Human/Demon Lord profiles, all Demon Lord race profiles, universal base creatures, 140 race summon roots, and generated evolutions have been updated with damage/anatomy data. Humanoid roots/evolutions are fixed to 1 damage; Demon Lord profiles are 5. Universal Wolf and Slime are 1.
- Martial Gauntlets were generated for all 34 existing material/rank combinations. Class skill profiles now expose preferred weapon types. Adventurer creation/hydration and creature stack creation wire compatible loadouts; non-humanoid gear is stripped/rejected.
- Tactical physical, spell, healing, support, control, and duration paths use shared stat-based helpers. Demon Lord basic attacks were replaced by unlocked skills. World battle attack power uses flat weapons and stat-scaled spell/physical inputs.
- Bilateral injury penalties, explicit physical/magical block inputs, resistance application, armor comparison and stealth source handling were unified/updated. No save-version bump or migration.
- Regression coverage was added for formulas, injuries, block, race/evolution flags, natural stack caps, weapon restrictions, class loadouts and specialization stat profiles. Final GitHub Actions run 52055321240 reports 391 passed and 0 failed (391 total). Both JavaScript syntax checks and the full integration suite pass. The three previously reported failures were closed by correcting the world-garrison expected value to use the actual equipped item, correcting the one-off sale payment-direction assertion, and testing stale dossier mutation without advancing the quote into its expiry day.

### Remaining validation / unresolved tuning

- Full configured test suite: 391 passed, 0 failed in GitHub Actions run 52055321240. JavaScript syntax checks and embedded dungeon UI script syntax checks passed.
- Still run tactical and strategic matchup simulations for 12 E-rank Adventurers vs 20 E-rank creatures, Demon Lord level 3 vs human levels 15–20 / 25 / +5–10, and stackable creatures vs a single large Dragon. These balance goals are not claimed as passed yet.
- Class-focus S-rank stat profiles are implemented as a category-based interpretation: physical classes use Body/Power; Mage uses Magic/Mana; Healer uses Magic/Knowledge; Support uses Knowledge/Mana. This mapping should be treated as balance-tunable.
## Current task: Unify combat damage, anatomy, creature equipment, and class loadouts

**Status:** Core implementation and regressions verified (391/391); encounter balance simulations remain pending.  
**Date:** 2026-12-26  
**Task type:** Replace divergent damage calculations with one shared stat-driven pipeline; correct body-part penalties; normalize humanoid, monster, adventurer, and Demon Lord attack data; assign anatomy/equipment capability and class weapon preferences.  
**Requirements source:** Current user requirements and clarifications in this conversation, including the prior combat audit discussion.  
**Verified pre-code main commit:** `ae6eb59939458d12898141575410c135abef850b`.  
**Pre-code spec blob:** `dd3d5a3362015b4121a54d619093397162f9ce17`.  
**Pre-code rule:** This specification update is committed and verified before any gameplay/source-code edits. Existing save compatibility is required; no save migration/version bump without explicit approval.

### Confirmed combat rules — USER-SPECIFIED

#### 1. One shared attack and effect pipeline

- Demon Lords must use the same attack, damage, defense, resistance, armor, injury, and effect-resolution functions as every other character/creature. Remove Demon-Lord-only damage shortcuts and special unarmed damage overrides.
- Demon Lord canonical base damage is **5**. They do not make ordinary free/basic attacks; they act through their available spells and skills. Their base damage still participates whenever a shared physical skill/attack formula calls for it.
- Humanoid base damage is **1**. The base Human template must exist in the monster catalogue. If it already exists, use it as the authoritative Human base-race template; if not, add it. Adventurers must derive their race/body baseline (including size, speed, HP and other template fields) from that Human template rather than maintaining disconnected class-specific body/damage defaults.
- All ordinary physical damage must derive from the same formula:
  `round((attacker base damage + flat weapon damage) × Power scaling × skill coefficient)`, followed by the shared hit/defense/armor/resistance/status/injury and other applicable combat calculations. For an ordinary attack, the skill coefficient is 1. Do not introduce class-based damage starting values.
- Weapon catalogue ratings are flat damage values converted by dividing the effective rating by 100. A weapon rating of 1,000 therefore contributes **10 flat damage**, not a 10× damage multiplier. A Human with base damage 1 and a 1,000-rated weapon has 11 pre-Power physical damage before skill/defense/other calculations. A 120% physical skill produces 13.2, rounded to **13** before subsequent calculations. Do not treat weapon rating as a damage multiplier.
- Ordinary spell damage must derive from:
  `round((spell base damage × Magic scaling) × staff multiplier)`,
  followed by the shared magical hit/defense/resistance/status/armor/effect calculations. Staff multiplier is percentage bonus, not rating/100 as a direct multiplier: a staff with effective rating 1,000 adds 10%, so a 40-damage Fireball becomes 44 before later calculations.
- Healing spell output uses the same `(base healing × Magic scaling) × staff multiplier` structure, followed by applicable healing modifiers and checks.
- Buff, debuff, and control duration uses `(base turn count × selected stat's duration-scaling factor) × staff multiplier`, then applicable effect rules. The relevant scaling stat is the one specified by the skill/effect (for example Mana for magical control/buff/debuff effects).
- Non-weapon/non-magic utility skills (for example, Encouraging Shout) may use Knowledge or Mana to scale duration/turn count as defined by the skill, but receive **no weapon multiplier, staff multiplier, Power/Magic damage multiplier, or unrelated damage modifiers**.
- Class/role must not supply a separate base damage value. A Healer holding a high-damage weapon uses the same physical formula as any other character; their equipped weapon, stats, skill coefficients, anatomy and normal checks determine their output. Remove role-based fallback damage tables such as tank=3, melee=5, rogue=6, healer=2.
- Apply the game's physical and magical resistance values using the correctly classified pre-defense attack source: physical resistance receives the physical result based on `(base damage + weapon damage) × Power`; magical resistance receives the spell result based on `spell base damage × Magic × staff multiplier`. Ensure creature resistances are not merely stored but actually participate in the same shared damage pipeline.
- Round the calculated pre-defense output to the nearest whole number at the defined attack/effect calculation boundary. Do not round each intermediate term in a way that compounds error. Later defense, resistance, and status calculations must continue through the normal pipeline.

#### 2. Stat growth and Demon Lord scaling

- Power must materially increase physical damage; Magic must materially increase spell damage and healing. Their scaling is derived from the character's actual rank, invested stat points and progression—not a fixed class damage value.
- The Demon Lord begins with 10 stat points and gains 5 stat points per level. Investing in Power advances both Power and Body; investing in Magic advances both Magic and Mana. Preserve this dual-stat progression and make it matter in damage, defense and the normal checks.
- The Demon Lord is the fastest-growing and ultimately strongest creature. At low levels, other creatures/humans may have higher individual stat ranks and may outperform him. His growth must eventually surpass them. At level 100, his progression is approximately equivalent to another character around level 1,020, under the user's stated stat-point equivalence.
- Stat ranks contribute additional starting stat-point-equivalents; actual levels add regular investable points. Compare combatants using their effective stat points/ranks, investments, equipment, evolution, veterancy and other applicable systems. A high-rank creature is stronger at level 1 than an otherwise identical low-rank creature, but that rank advantage does not make it unbeatable by a much higher-level character.
- A level-1 S-rank creature with two S-rank attributes must be meaningfully stronger than a level-1 ordinary creature because it starts with substantially more attribute value. A level-100 adventurer can nevertheless beat it when the adventurer's earned/invested stats, class progression and equipment exceed its advantage.
- Adventurer class progression: all non-S-rank classes specialize at level 50, automatically rolling a class 1–3 ranks above the current class. Specialization confers the new class rank's stat profile and retains other stats/investment progression. S-rank classes use their higher advancement path (SS, SS+, SSR and above) rather than the ordinary non-S specialization flow. A class's rank/stat advancement is part of the combatant's effective stats, not an independent flat-damage bonus.
- Do not treat an ordinary level-100 adventurer as a different progression category from a fully specialized level-100 adventurer: the user's rule is that eligible adventurers have specialized at level 50. The specialization rank and resulting stat profile must be represented in calculations.

#### 3. Body-part injury penalties are cumulative and bilateral

- Do **not** average left and right body parts, and do not use only the single worst side.
- Weapon use depends on arms and hands. Calculate left-arm + left-hand penalties cumulatively, capped at a maximum 50% reduction for that side. Calculate right-arm + right-hand the same way, capped at 50%. Add the two side penalties, up to 100% total. Therefore, a missing left arm and left hand together can reduce physical damage by no more than 50%; loss/injury on both sides can cumulatively reach 100%.
- Apply the same bilateral/cumulative rule to legs and feet for movement speed and evasion: left leg + left foot contribute up to a 50% penalty; right leg + right foot contribute up to a 50% penalty. Combine both sides, capped at 100%. Preserve partial-injury scaling; complete loss should reach the relevant per-side cap.
- Keep damage-output penalties on arms/hands and movement/evasion penalties on legs/feet. Do not let speed/evasion enter block-score calculations.

#### 4. Blocking, armor, stealth, and common defensive resolution

- Block score uses defender weapon block value, the matching physical-block rating against physical attacks or magical-block rating against magical attacks, shield bonuses, fortified/status bonuses, and the random component. Speed and evasion are not block-score inputs; those stats affect dodge/evasion.
- Preserve the final armor-versus-attack-power comparison after earlier defensive reactions fail. Physical weapon attack power or spell attack power is compared to the appropriate armor rating; apply damage to HP and armor durability according to the shared armor-resolution rules. Unify this stage across player, enemy, adventurer, Vassal and creature attack paths.
- Ensure armor/gear physical and magical ratings, and creature physical/magical resistance, are not bypassed by alternate damage handlers.
- Ambush-stance stealth ends when that actor attacks. Magical-skill stealth and racial invisibility persist after attacking and end only when detected by normal enemy detection rules; attacking alone must not automatically reveal them.
- Audit unexplained hard-coded physical/ranged reductions and duplicate multipliers. Do not preserve a fixed 0.75 physical/ranged damage penalty unless an existing documented game rule explicitly requires it.

#### 5. Creature anatomy, weapons, and natural damage

- Audit the base summonable monster for every race and explicitly assign whether it is humanoid and whether it can use ordinary weapons/equipment. Use clear catalogue metadata (for example, `isHumanoid` and `canUseWeapons`); do not infer eligibility from class or display name at runtime.
- Humanoid base summonables (including Humans, Elves, Demons, Fallen Angels, Dwarves, and other humanoid races found in the catalogue) use base damage 1. Propagate this baseline into their attached evolution and veterancy/evolved forms so evolution cannot restore an old higher humanoid base-damage value.
- Non-humanoid creatures retain species-appropriate natural attacks for now. They must not be assigned an inflated universal damage value; natural per-individual damage must be calibrated against the maximum number of individuals that can attack in a stack, stack size, BP limits and aggregate stack output.
- A large, high-rank, one-member creature (for example, a Primordial/Mountain Dragon) may have high natural damage. A small stackable creature must not out-damage a comparable single large dragon merely because several individuals are in a stack; in particular, four Vampires must not have greater aggregate base damage than a Mountain Dragon. Audit other high-stack creatures as well.
- Slimes must have at least 1 natural damage (the prior forced 0 value is not intended).
- Non-humanoid/no-weapon species may use their natural attacks and species-specific abilities, but must not equip ordinary humanoid weapons. Equipment eligibility must be enforced centrally, including generated, evolved, saved and tactical/autoresolve units.
- Existing human base template should be the shared baseline for Adventurers. Do not use role-based attack damage to fake a different Human body template.

#### 6. Weapons, Martial Gauntlets, and class loadouts

- Add a new weapon type **Martial Gauntlet** with entries across all applicable existing materials and ranks, following current weapon catalogue naming, rating and rank conventions. It is a real weapon (flat damage from rating/100), not a multiplier or an unarmed exception.
- Audit the full class catalogue and assign explicit preferred weapon types (and shield preferences where relevant) for every class/class category. Examples: Tanks use sword + shield; Mages use staff or wand; Gunners use guns; Bowmen use bows; Swordsmen use swords; Martial Artists use Martial Gauntlets.
- Dungeon adventurer generation and strategic/autocalculation loadout generation must use the preferred weapon data to equip the appropriate available weapon. Use actual available material/rank/slot data and never fabricate missing item IDs. If the ideal weapon is unavailable, use a compatible fallback from the class preference order.
- Remove class-based base-damage overrides. Preferred weapons supply the weapon contribution; class stats/skills supply their actual stat scaling and skill behavior.

#### 7. Balance goals and encounter expectations

- Twelve E-rank adventurers should reliably defeat twenty E-rank creatures in the ordinary early-game matchup, while still taking injuries and rarely losing one member. Validate using representative creature compositions and the actual stack/BP rules, not just a hand-calculated single target.
- A level-3 Demon Lord should generally force a human adventurer party around levels 15–20 to take serious casualties and most likely retreat; this is not a requirement that the party be completely wiped.
- A level-3 Demon Lord versus a level-25 human party should be approximately even.
- A human party 5–10 levels above the Demon Lord should regularly win after a challenging fight and may lose a couple members.
- Creature matchups must reflect total effective stats/stat investments, level, class-rank advancement, equipment, evolution, veterancy and stack output—not rank labels alone.
- Run tactical and strategic/autoresolve matchup tests separately. The two combat systems may share stat/damage inputs, but strategic resolution must not be assumed to be fixed by tactical changes alone.

### Catalogue and data-source rules

- First inspect the existing catalogue structure and base summonable creatures for every race. Set humanoid/weapon-use metadata on those base definitions, then ensure all attached evolution, veterancy, generated forms, spawned copies and save/load representations inherit or preserve the metadata.
- Check whether a canonical Human creature already exists in `data/monster_catalogue.js`. If it does, make Adventurers use it as their base race/template; if not, add a canonical Human entry and connect Adventurer creation to it.
- Inspect class definitions in the full class catalogue and all adventurer spawn/loadout/autoresolve creation paths before choosing a preferred weapon schema.
- Audit weapon rating semantics and staff rating semantics separately. Weapon rating is flat weapon damage divided by 100; staff rating produces a percentage increase of 1 + effective rating/10000. Ensure rank adjustments are applied exactly once.
- No schema migration or save-version change. Existing saved creatures/adventurers must receive safe catalogue defaults at hydration where fields are absent, without overwriting explicit valid species values.

### Expected implementation areas (verify actual current paths before changing)

- `engine.js` — shared physical/magical/healing/control resolution, Demon Lord path unification, anatomy penalties, block/armor integration, resistance application, creature equipment gating, loadout generation and removal of class damage fallbacks.
- `data/monster_catalogue.js` and `data/race_monster_catalogue.js` — humanoid base damage/weapon metadata, natural attack calibration, evolution propagation.
- `items.js` — Martial Gauntlet material/rank item definitions and rating conventions.
- `class-catalogue.js` — preferred weapon metadata across all class definitions.
- `skill-system.js` — stat-scaled formula metadata/values for physical, spell, healing, control, buff/debuff and utility skills, plus S-rank higher advancement path if it is part of this catalogue's progression implementation.
- Adventurer creation/autoload/autoresolve modules and relevant UI/worker files — shared Human template and preferred equipment assignment.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — durable rules and implementation records.
- Add/extend regression tests for formulas, equipment capability, catalog propagation, injuries, class loadouts, and encounter balance.

### Acceptance criteria

1. Demon Lord and all other combatants use the same physical/spell/healing/control effect pipeline; no Demon-Lord-only damage or unarmed override remains.
2. Human/humanoid base damage is 1; Demon Lord base damage is 5; non-humanoids retain audited natural damage; Slime damage is at least 1.
3. Weapon rating 1,000 contributes 10 flat damage; it never directly multiplies physical damage. Staff rating 1,000 adds 10% to spell/heal/staff-mediated effect output.
4. Power and Magic stat progression materially affects physical and magical outputs; Knowledge/Mana-based utility durations scale as specified, without unrelated multipliers.
5. Resistance, armor, blocking, injury, status and hit checks apply consistently across every attack source and actor type.
6. Bilateral limb/hand and leg/foot penalties are cumulative by side, each side capped at 50%, and both sides together can reach 100%; no side averaging or worst-side-only logic remains.
7. Every race's base summonable creature has explicit humanoid/weapon-use metadata; evolutions/veterancy preserve it; humanoids stay at base damage 1.
8. Ordinary weapons cannot be equipped by species marked unable to use them; Martial Gauntlets exist for all applicable materials/ranks.
9. Every class has preferred weapon data; dungeon spawns and strategic/autocalculation loadouts use compatible preferred weapons.
10. Base Human is the Adventurer body/stat/size/speed template, and class no longer injects base damage.
11. Representative tactical and strategic balance tests validate the stated 12v20 and Demon Lord level matchups and creature stack-vs-large-creature comparisons.
12. Existing saves remain readable; no save schema/version migration.
13. `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` accurately document the confirmed mechanics and actual test results.

---

## Current task: Restore dungeon tile atlas display and allow free theme selection

**Status:** Implemented. All dungeon-atlas and manual-theme regressions pass; latest CI run reports 372 passed and 3 unrelated failures (two intelligence-market assertions and one tactical Slime preference assertion).  
**Date:** 2026-12-26  
**Task type:** Repair atlas visibility and add a persistent player-selected dungeon tileset independent of territory terrain.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `f6e30e21789184293211c86ced989974458239b5`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `7421f986cfca95e3b3388f04c01c585ea960160e`; `IMPLEMENTATION_LOG.md` = `e15e491191c7ba098734fb61b4b16a6aad0cd0ae`; `SYSTEMS.md` = `32047da832f8cd8eade282d05512bded137f5d77`; `index.html` = `aad536f2459811373c7228b552ce4d72aa6d5cd2`; `dev.html` = `f0e16b5483640b3ed16b96d62c62c4f983fe731c`; `engine.js` = `687aa41b6186d0c0d4ed32757582d823678a7a76`; `tests/dungeon-tiles.test.cjs` = `e328522c9baa7aafaa444dd6ecdc94e0f37c77ba`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Dungeon tileset atlas art must display in the dungeon tile grid; troubleshoot and fix the current missing-atlas experience rather than only adding a selector.
2. The player may choose **any dungeon tileset atlas currently available in the game**, regardless of the territory terrain where the dungeon is located.
3. The available atlas choices must be derived from the actual checked-in files under `assets/dungeon/*_all_tiles.webp`; do not offer nonexistent themes or invent a Hills atlas.
4. The player's manual selection applies to the entire dungeon, including all existing and future floors. Changing floor does not reset the chosen dungeon theme.
5. Provide an **Automatic (terrain)** choice to return to the existing terrain-based selection behavior. A manual choice overrides terrain without changing the underlying territory terrain or any terrain-based world/combat rules.
6. Remember the manual theme selection in the existing dungeon save state. Existing saves without a manual selection continue using Automatic (terrain); no save-version/schema bump or destructive migration.
7. A valid dungeon atlas should still be displayed when terrain metadata is missing on an older/incomplete player state. Use an existing uploaded theme as the safe fallback; Ocean remains non-playable and should not silently become a valid territory terrain.

### Repository-verified diagnosis before implementation

- The current engine exposes `getDungeonTileset(state)`, which chooses an atlas solely from `state.player.territory.terrain` and the world seed. It has no manual override field.
- When territory terrain is absent or not recognized, the current function returns `null`; the dungeon renderer then deliberately returns a flat dark background instead of atlas art.
- The current renderer builds CSS background URLs as relative strings (`assets/dungeon/<theme>_all_tiles.webp`) and does not apply an atlas cache key or resolve against the embedded dungeon document's base URL.
- Fifteen actual atlas files exist: `arcane_rift`, `castle`, `cave`, `coastline`, `desert`, `estate`, `factory`, `forest`, `lakeland`, `mesa`, `mountain`, `riverland`, `snow`, `town`, and `volcano`. There is no `hills_all_tiles.webp`.

### Implementation requirements

- Add a central list/catalogue of supported atlas IDs in `engine.js` and expose it through `E.catalogs`. Every offered ID must map to an actual checked-in atlas file.
- Update `getDungeonTileset(state)` so a valid saved manual override (e.g. `state.dungeon.tilesetId`) takes precedence over terrain. The Automatic selection continues using the current terrain/seed rules. If a legacy player state has no terrain metadata, return a valid default atlas (Forest) instead of `null`; keep the Ocean terrain invalid/no-atlas if explicitly supplied.
- In the dungeon floor card, show a labelled theme selector with **Automatic (terrain)** plus all fifteen actual available atlas choices. Display the resolved current atlas name and whether it is automatic or manually chosen.
- On selection, store the chosen ID on the existing `state.dungeon` object (or clear it for Automatic) and re-render the dungeon immediately. The selection applies globally, not separately per floor.
- Resolve atlas image URLs from the embedded dungeon document base URL (not the parent page), and add an atlas cache-busting version token so previously cached CSS backgrounds do not preserve a missing/stale image.
- Add visible handling for a genuinely missing/failed atlas asset: never leave the tile grid silently blank. Prefer a known valid fallback atlas and show a small status message identifying the fallback/error when practical.
- Preserve existing tile column mapping, 8 art variants, room templates, room art persistence, terrain rules, and all unrelated UI/gameplay behavior.
- Add regressions for manual override precedence across unrelated terrain, all 15 available choices having real files, Automatic restoration, fallback when terrain metadata is missing, Ocean remaining invalid, and the dungeon UI selector/render integration.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`. No save schema/version migration.

### Acceptance criteria

- Opening a new Chaos dungeon displays atlas art without relying on an unsupported/missing terrain mapping; an old save with no terrain still gets a valid atlas.
- The Dungeon Floor card offers Automatic (terrain) and each of the fifteen existing atlas themes.
- Selecting any atlas immediately changes the tile art, even when the territory terrain would not normally allow that atlas.
- The chosen atlas remains active when switching floors and after saving/reloading.
- Choosing Automatic restores terrain/seed selection; if terrain metadata is absent, Forest is used as the safe display fallback.
- Manual atlas choice never modifies territory terrain or land/playability rules.
- Atlas URLs resolve within the embedded dungeon document and include the refreshed asset version token.
- All existing room templates, atlas column mappings, art variants, and dungeon mechanics continue working.
- No save-format/schema version change.

### Expected files

- `engine.js` — supported atlas catalog, override precedence, automatic fallback.
- `dev.html` — theme selector, dynamic rendering, reliable URL/cache handling, visible atlas fallback/error state.
- `tests/dungeon-tiles.test.cjs` and/or new focused UI test — atlas availability, override/automatic/fallback behavior and UI wiring.
- `index.html` — refresh iframe cache token if needed for updated dungeon UI.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — documented behavior and verification.

### Implementation completed

- Added a central catalogue of all fifteen atlas IDs that correspond to real files in `assets/dungeon`. The selector is generated from that catalogue, so it cannot offer a nonexistent Hills theme.
- Updated `getDungeonTileset(state)` to honor `state.dungeon.tilesetId` before terrain rules. Automatic mode keeps the existing terrain/seed pools; missing or unrecognized terrain uses the valid Forest fallback. Explicit Ocean remains invalid.
- Added the Dungeon Floor theme selector for Automatic (terrain) and all fifteen atlas choices. Manual selection changes `state.dungeon.tilesetId`, applies globally to every floor, and is persisted by the existing dungeon save serializer without a schema change.
- Changed atlas background URLs to resolve against `document.baseURI` inside the dungeon iframe and include a cache-busting token. Added image preloading and a visible load-error notice; failed non-Forest atlases switch to the Forest fallback.
- Refreshed both the engine script cache token and parent dungeon iframe token.
- Extended `tests/dungeon-tiles.test.cjs` to cover all checked-in assets, manual override precedence, save/load persistence, returning to Automatic, missing-terrain fallback, Ocean exclusion, and UI/url/error-handling integration. Updated the existing player-creation/UI regression's expected iframe cache token.

**Files changed:** `engine.js`, `dev.html`, `index.html`, `tests/dungeon-tiles.test.cjs`, `tests/player-character-creation.test.cjs`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`.

**Key commits:** requirements-first `5e4ff8b4d9d4746f2d6bb6303fb6ffa474b8f590`; engine atlas catalogue/override/fallback `1fed76f4f2b83db45276e38641586d17bb3cf66d`; dungeon selector/asset resolution `c0564593dd60c8587aa2b6ce939eee884377c2ac`; parent iframe cache refresh `d1f8d7565a58e24a965e309b19c223eaf49c968a`; atlas regressions `9c592c71d18cff65f16a6ef798a855983ded067d`; integration cache-token regression `3f58c573d2f63dc69ca5a93719898db6141aacfb`; systems documentation `b82baa067f50e41abd672657b33935f4ed00f098`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1175](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52005297550): **375 tests, 372 passed, 3 failed**. All new dungeon-atlas tests passed, and the Stats-page layout/cache-token regression passed after refreshing its expected iframe cache version.
- The three failures in that run were an existing tactical Uncaring Slime skill-preference assertion and the two previously recorded intelligence-market currency/expired-quote assertions; they are unrelated to dungeon atlas selection.
- JavaScript/embedded-script syntax validation completed without a syntax error.
- No save schema/version change or migration.

---

## Current task: Reorganize Demon Lord Stats page layout

**Status:** Implemented and verified. Stats layout regressions pass; the latest combined suite retains two unrelated intelligence-market failures and one additional creature-evolution AI failure outside this change.  
**Date:** 2026-12-26  
**Task type:** Stats page information hierarchy, compact summary metrics, and removal of selected UI sections.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `785fc4f01ce193d40f348af55138bda2ea84e01c`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `bad99a5ad60f74697e14801acd358505d63ff551`; `IMPLEMENTATION_LOG.md` = `e15e491191c7ba098734fb61b4b16a6aad0cd0ae`; `SYSTEMS.md` = `32047da832f8cd8eade282d05512bded137f5d77`; `index.html` = `faf2580ff0040dedfa1d85cff7df918a942d70ea`; `dev.html` = `976ae6a512026baf5636e498e9f15aa9d4be65ff`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Remove the entire **Mana Transfer** section from the Stats page.
2. Remove the entire **Stamina, Mana & Rest** section from the Stats page (including its potion/rest controls and explanatory text). This is a UI removal only; do not delete underlying engine mechanics or alter resource regeneration/rest rules.
3. Remove the **Stat Points** tile from the summary tiles at the top. Move the current Stat Points balance into the actual stats-allocation / Attributes card, placed at the very top of that card before the individual stats and investment controls.
4. Move the **Level Up Requirements** card so it appears immediately underneath all top summary tiles (both summary rows), before the following Stats page sections.
5. Make the small summary metric cards more compact by reducing padding, label/value sizing, and unnecessary whitespace.
6. The first summary row must contain, in exactly this order: **Demon Lord Level**, **Territories Owned**, **XP**, **Stamina**, **Mana**.
7. Directly beneath it, place a second summary row containing **Player Kills**, **Monster Kills**, and **Total Vassals**. Total Vassals displays the current count of the player's Vassal records.
8. Preserve the existing values, level-requirement calculations, level-up action, stat-investment actions, wounds UI, race UI, character identity display, and other Stats page behavior not explicitly removed.

### Implementation requirements

- Edit the Stats page renderer in `dev.html`. The Stats content is rendered by the existing `stats()` function.
- Use dedicated summary-row classes so the first five metrics are one row on normal desktop widths and remain readable/responsive on narrow screens. The second row has three metrics.
- Compact only these summary metric boxes; do not globally shrink unrelated cards or stat displays elsewhere in the game.
- Move Level Up Requirements as a distinct card immediately after the two summary rows.
- Place an inline Stat Points balance at the top of the Attributes / Stats Allocation card, keeping the existing per-attribute `data-invest-stat` buttons and SP gating unchanged.
- Remove Mana Transfer and Stamina/Mana/Rest markup from the Stats page. Keep their engine functions and game rules unchanged. Remove only now-unused UI wiring if it is safe to do so and does not affect any other screen.
- Update the parent `index.html` iframe cache token for `dev.html` so players receive the refreshed Stats page.
- Add focused tests for the Stats page layout/source structure if an appropriate existing UI test harness is available; otherwise verify the embedded page JavaScript syntax and the full configured test suite.
- Update `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and `SYSTEMS.md`. No save schema/version or gameplay-mechanics change.

### Acceptance criteria

- The Mana Transfer and Stamina, Mana & Rest cards no longer appear on the Stats page.
- The first metric row reads Demon Lord Level, Territories Owned, XP, Stamina, Mana in that order.
- The second metric row reads Player Kills, Monster Kills, Total Vassals in that order.
- Top summary tiles are visibly denser, with no large empty padding areas, and work on desktop and narrow/mobile screens.
- Level Up Requirements appears directly below both summary rows.
- Stat Points is no longer a top summary tile and is visible at the top of the Attributes / Stats Allocation card.
- Level-up requirements, level-up button, stat investment buttons, character identity, and wounds/race sections continue to work and display current state values.
- Rest, mana transfer, stamina/mana consumables, and resource mechanics in the engine are untouched.
- No save schema/version change.

### Expected files

- `dev.html` — Stats page renderer and scoped compact summary styles.
- `index.html` — iframe cache token refresh.
- UI/source tests, if an existing applicable harness is available.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — layout rule and implementation record.

### Implementation completed

- Rebuilt the Stats page summary into two dedicated compact rows: Demon Lord Level, Territories Owned, XP, Stamina, Mana; then Player Kills, Monster Kills, and Total Vassals. The first row remains five columns on narrow screens, with tighter padding and label/value typography.
- Moved Level Up Requirements directly below the two summary rows. The existing player-kill and monster-kill requirements, Knowledge-gated XP display, and Level Up button are preserved.
- Removed the Stat Points tile from the summary and placed the live Stat Points balance at the top of the Stats Allocation card. All attribute investment rows, thresholds, and data-invest-stat actions remain intact.
- Removed the Mana Transfer and Stamina, Mana and Rest cards from the Stats page only. The corresponding engine mechanics, functions, and resource rules were not changed.
- Preserved the character identity/starting skill card, race selection, wounds, and development controls.
- Added a source-layout regression to tests/player-character-creation.test.cjs and updated the older Stats UI expectations in tests/demon-lord-races.test.cjs and tests/intelligence-system.test.cjs.
- Updated the dev.html iframe cache-busting token in index.html; a subsequent independent dungeon tileset update supplied the current token, which still invalidates the changed Stats UI.
- Updated SYSTEMS.md. No save schema/version or gameplay-mechanics change.

**Files changed:** dev.html, index.html, tests/player-character-creation.test.cjs, tests/demon-lord-races.test.cjs, tests/intelligence-system.test.cjs, and SYSTEMS.md.

### Validation

- GitHub Actions Tactical skill AI checks run #1181 on combined main head 100b6e8aa94e4d26b039dc765e077b007e61c415: both JavaScript syntax checks passed; 372 passed, 3 failed (375 total). The new Stats-page layout test and updated investment/level-up UI tests passed.
- Two failures are the existing unrelated intelligence-market currency-transfer and expired-quote validation assertions; they are not in the Stats page and continue to match pre-existing baseline failures. One additional creature-evolution AI regression failed in this later combined run, although that test passed in preceding run #1179; it is outside the Stats page changes.
- GitHub Pages deployment run #2250 succeeded for the same combined main head.
- No save-format or game-rule changes.


---

## Current task: Add player character creation before world setup

**Status:** Implemented; all six new character-creation regressions pass. The full configured suite reports 368 passed and two unrelated pre-existing intelligence-market failures.  
**Date:** 2026-12-26  
**Task type:** Initial player identity and starting active-skill selection, carried into the existing Demon Lord state and dungeon Stats page.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `1ddab1bb6d7f584aff00cd5f50121896f73cc9f3`.  
**Verified pre-code file blobs:** `IMPLEMENTATION_SPEC.md` = `abcc34a7382de27eb4a5c632eddf0a31d8da545a`; `IMPLEMENTATION_LOG.md` = `a29b442f260446b66bfe7b47caf41e2b8323c5fe`; `SYSTEMS.md` = `ec700e3cf5d12f6952e281a55bf24a8e49f90f90`; `index.html` = `80db9a3c88bc71a1e7d3a1f64c8dd4596bcfd9e2`; `dev.html` = `b544dbb0b6d2d7ce85bcc3cebf06bcb36c2f5b12`; `engine.js` = `45d2a59708ede41e2afb405d7bea8c329694ae50`; `skill-system.js` = `2934848942dc961028b1c92f038f75720a6b35c0`; `class-catalogue.js` = `27dbee505d573de5e2bd44d8e3ee4f76ea73b1f9`.  
**Pre-code rule:** Commit and verify this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Chaos is the only playable faction in this flow for now. After the player chooses Chaos, show a dedicated character-creation screen before showing the existing starting-territory/world map.
2. The player must explicitly choose **Male** or **Female**. Neither option is preselected.
3. The player must enter a non-empty character name. Trim leading/trailing whitespace and reject an empty result.
4. The player must choose exactly one starting active skill from a list of ten. For this temporary first release, those ten choices are the **active-skill pool belonging to the S-rank Aura Knight class** in the existing class/skill catalogue. Do not use passive skills, ultimates, or active skills from another rank/class. This is a temporary placeholder until the Demon Lord's actual skill list is added later.
5. Once the profile is complete, preserve it while proceeding through the existing starting-territory selection. Claiming a starting territory creates the normal world and passes the profile into the existing player/Demon Lord state. The normal world screen appears after world creation as it does today.
6. The created player record must carry the chosen character name, gender/sex, and selected starting skill. The selected skill is the one starting active skill; the other nine remain choices only.
7. The dungeon **Stats** page must visibly show the character's name, gender, and starting skill. Do not add a separate, unsaved profile display.
8. Keep the existing Chaos faction, Demon Lord initialization, race-selection-at-level-3 rules, map territory claiming, save/load flow, and all unrelated gameplay behavior unchanged.
9. Existing saves without these new identity fields remain loadable. No save-format/schema version bump or destructive migration. The new fields must persist in the existing saved player state.
10. Back navigation from territory selection to character creation preserves the current choices. Back navigation from character creation to faction selection remains available.

### Implementation requirements

- Add a character-creation screen in `index.html`, positioned between faction selection and the current starting-territory `setup` screen.
- Load the ten skill choices from the current `GameSkillCatalogue` entry for class name `Aura Knight` with rank `S`; use its `active` collection as the single source of truth. Fail visibly rather than silently substitute a different class/rank/list if the expected pool is unavailable or does not contain exactly ten active skills.
- Render the skill choices with their actual catalogue names and descriptions and allow exactly one selection.
- Validate gender, trimmed name, and selected skill before continuing. Continue remains disabled until all required fields are valid.
- Retain the selected profile across the starting-territory setup and attach it to the new world state so it is saved with the normal game data.
- Extend the existing `dungeon-init` message/start payload and `GameEngine.createInitialState(start)` compatibly so new games receive the chosen player name, sex, and one selected Aura Knight active skill. Validate the skill against the S-rank Aura Knight active pool in the loaded skill catalogue; store the full skill definition in the player's active-skill record, not only its display label.
- Add an identity/starting-skill card to the dungeon Stats page using the actual `state.player` fields. Keep the display correct after state reload.
- Preserve defaults for legacy or direct engine-created test states when no profile is provided.
- Add focused regression tests for skill-pool sourcing/eligibility, required fields and profile propagation, player-state values, Stats-page rendering/field use, and legacy initialization. Do not modify save schema/version.
- Update `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md`. Update `DESIGN_DECISIONS.md` only if implementation reveals a confirmed lasting rule beyond this temporary skill-pool placeholder.

### Acceptance criteria

- Selecting Chaos opens character creation before the starting-territory map; other unavailable factions remain unavailable.
- No gender is preselected, and the player cannot continue without choosing Male or Female.
- The player cannot continue with a blank/whitespace-only name; the saved name is trimmed.
- Exactly ten starting skill options appear, each sourced from the S-rank Aura Knight active-skill pool with the real name/description; no passives, ultimates, or wrong-rank skills appear.
- Exactly one active skill is committed to the new player record; only the selected skill is granted.
- Backing out of territory selection retains the name, gender, and skill selection.
- After claiming a territory and opening the game, the dungeon engine's player state contains the selected name, sex, and active skill definition.
- The dungeon Stats page shows the same name, gender, and selected active skill.
- Saving/reloading preserves all three values. Legacy saves and direct engine initialization without a profile still work.
- No unrelated faction, map-generation, combat, race, or save-version behavior changes.

### Expected files

- `index.html` — character-creation UI, catalogue-driven ten-skill options, validation, flow/navigation, and profile transfer/persistence.
- `engine.js` — optional profile application during initial player-state creation with legacy-safe defaults.
- `dev.html` — dungeon Stats page identity/starting-skill display and initialization integration if needed.
- `tests/player-character-creation.test.cjs` — profile validation/skill-source/initialization and persistence regressions.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — durable requirements and completion record.

### Implementation completed

- Added the Chaos character-creation screen between faction selection and starting-territory selection. It requires a trimmed name, an explicit Male/Female selection, and one radio-selected skill.
- The screen awaits the dungeon iframe's loaded class catalogue and reads exactly ten active skills from the single S-rank `Aura Knight` roster. It renders each catalogue name and description and shows an error rather than substituting a different pool if the expected roster is unavailable.
- The selected identity is retained through territory selection, copied into the parent game state, and sent with the existing `dungeon-init` start payload.
- `GameEngine.createInitialState(start)` validates the submitted name, gender, class pool and skill ID. It stores both gender/sex aliases, the selected skill ID, the full skill definition, and exactly that one full definition in `player.activeSkills`.
- The dungeon Stats page now reads and displays character name, gender and starting skill from the actual player state. The existing save serializer persists these player fields without a schema/version change; old/directly initialized states retain safe defaults.
- Added six focused tests covering the shipped Aura Knight pool, successful initialization, save/load persistence, invalid input, legacy initialization, and integration of the UI/stat fields.

**Files changed:** `index.html`, `engine.js`, `dev.html`, `tests/player-character-creation.test.cjs`, `.github/workflows/tactical-skill-ai.yml`, and `SYSTEMS.md`.

**Implementation commits:** requirements-first `9e91f1aa1c9801055af87d95cb6b92736eb21f15`; character-creation UI `22232b907d379385a3d357a623d73c08e2f5278f`; initial player-state integration `2c6db5b7dba0ca2bcc1e804cb857aea9e69912dc`; Stats page `94992de40f814151193b4487a27e3eced833c124`; exact class-pool validation `f30bcc0b2726ac2b0e7fa7047dedc1bb5f90b3d4`, `64f283ec57b7f4d5cb0b7fc2d83275f1447eb90c`; tests and CI inclusion `b5ce856bca2509d1093517d32aed94b2519ec3af`, `458449d90563794bc7de8a35bcbd3e65993c13ae`; gameplay documentation `e8b6b461369faa0fe6c1e5963872051faeaa8cdf`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1157](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52004405358): syntax checks passed; **370 tests, 368 passed, 2 failed**. All six new character-creation tests passed, including the actual compressed class catalogue and save/load round trip.
- The two failing assertions are the existing intelligence-market currency-transfer and expired-quote tests, not touched by this change. The same two failures are recorded as pre-existing in the prior implementation baseline (run #1099 in the preceding log entries).
- No save schema/version change.

---

## Current task: Allow up to three concurrent Demon Lord world parties

**Status:** Implemented; all three-party, player lifecycle, rival split-group, legacy-upgrade, and party-specific battle-roster regressions pass. The configured suite retains two unrelated intelligence-market failures also present on the pre-change baseline.  
**Date:** 2026-12-26  
**Task type:** Concurrent player and autonomous rival Demon Lord expedition slots, independent party routing, and non-overlapping Vassal group allocation.  
**Requirements source:** Current user request in this conversation.  
**Verified pre-code main commit:** `ed53c23da51954077a860f56ba5635eccebba860`.  
**Verified pre-code files:** `IMPLEMENTATION_SPEC.md` = `df6421376c459b5cb4865370365e94829acd7d38`; `IMPLEMENTATION_LOG.md` = `def87ff223e80b3e7d955600b177c888d4e499a8`; `SYSTEMS.md` = `c22c4e893f3d12588fdde4f976563b7f791c3732`; `index.html` = `7b863612210803aa526de2520bb2dcf4bf5300cd`; `rival-runner.js` = `0d6498631f2ff5e635e10d367b76d7bb93d43fe0`; `world-expeditions.js` = `5ec99e756d5f11e9f776b4a1026984b9e4a04702`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`; `tests/world-expeditions.test.cjs` = `55176a2f9e8d8963bd53ebcd64b25bd2134d391d`; `tests/world-raid-scheduler.test.cjs` = `9da54fc229f78fb78b411539e14e29b4f97dec6d`; `tests/rival-world-raid-integration.test.cjs` = `73529027c21eea5eebef7b5ab350f24d0859e2b0`.  
**Pre-code rule:** Commit and read back this requirements record before editing gameplay/source files.

### Confirmed behavior — USER-SPECIFIED

1. Each Demon Lord may have **up to three world parties deployed concurrently**. Three is a hard maximum per Demon Lord, not a global world-wide limit.
2. This extends both the player-controlled Demon Lord and autonomous rival Demon Lords.
3. A party slot is occupied while its expedition is travelling, engaged in an encounter / awaiting tactical resolution, or stationed at its destination after arrival. Arriving does not automatically free a slot: a party stationed away from home can defend/hold that territory and counts as deployed.
4. A player party frees its slot after it returns to the Demon Lord's home territory (including a completed recall). The player may redirect/redeploy one of its own existing deployed parties without consuming a fourth slot.
5. Autonomous rival parties may be re-tasked through their existing party slot after that party's current operation is resolved and its existing destination cooldown permits a new order. Re-tasking the same slot replaces/archives its previous expedition; it does not create an extra party.
6. Each concurrent party must have its own non-overlapping member roster. No Vassal, attached stack, or Demon Lord may be present in two simultaneously deployed parties.
7. When a rival has enough eligible Vassals, its AI should distribute Vassals and their attached stacks across up to three independent parties and dispatch them to distinct known target territories. Each Vassal and its attached stack stay together. A Demon Lord who is eligible to march at level 10+ may be assigned to only one of the three groups. Under level 10 the Lord remains home. The existing escort rule remains: a regular unit only marches with its own included Vassal, one attached stack maximum per Vassal, and the Demon Lord is not an escort.
8. Do not create empty/invalid parties. If there are fewer than three usable group rosters or target territories, send only the number of valid parties available.
9. Existing saves with one active player expedition or one active rival expedition must continue to load as a single occupied slot; do not duplicate its current roster into newly created parties.

### Implementation requirements

- Add one shared maximum of `3` party deployments per Demon Lord and enforce it centrally when player or rival world expeditions are created, so bypassing a UI/scheduler path cannot exceed the cap.
- Treat a deployment as occupied while expedition status is `in_transit`, `encounter`, or `arrived`, except an expedition whose mission status is `returned` (or one archived/cancelled/failed/wiped). Preserve old player and rival expedition records; no save-format bump or destructive migration.
- Extend `world-expeditions.js` so player expeditions are indexed by the configured raid-party ID, multiple player expeditions can move in parallel, and per-expedition movement receives that expedition's own member roster. Keep `playerActiveId` and no-party-argument APIs as a backward-compatible legacy fallback.
- Support dispatch, redirect, recall, selected-party state, map markers/routes, and UI display for up to three independent player parties. Party membership remains locked while that particular party is deployed, and a returned party may be dispatched again.
- Persist player `raidPartyId` and Demon Lord identity on each expedition. When a player party returns home, mark its mission status `returned` so its deployment slot is released. Keep encounter handling independent per expedition.
- For autonomous rivals, persist up to three party-slot roster assignments in the scheduler actor record and preserve these scheduler-owned assignments during cohort actor refreshes. Legacy active expedition records without an explicit slot/member roster must remain a single legacy slot and must not be duplicated.
- Split each rival's available march roster into at most three non-overlapping groups. Keep each Vassal together with its one attached stack; assign the Demon Lord to only one group when level 10+; do not put unattached units or proxy duplicates into any group. Assign newly eligible Vassals/attached stacks to an available/least-loaded slot without duplicating active members.
- Rival dispatch must count current deployed expeditions per Lord, reuse a ready existing slot only after its operation and cooldown permit, and never dispatch a fourth slot. If enough groups/targets are ready, it may dispatch up to three parties for one Lord in the same scheduler pass. Each group must target a distinct eligible known territory while other parties are deployed there.
- Tactical hydration and autoresolution must use only the member IDs assigned to that particular rival expedition, not the rival's entire combined roster. Battle outcomes must merge the changed party members back into the full persistent rival simulation without overwriting updates from other parties resolved in the same day.
- Only update the Demon Lord's world position when the Demon Lord himself was in that expedition; a Vassal-only party must not move the at-home Demon Lord.
- Render the deployed-party count (`0/3` through `3/3`) and show each player party's own status/route. A full cap disables only creation of a new party deployment; a current party may still be redirected or recalled.
- Update `SYSTEMS.md`, this specification, and `IMPLEMENTATION_LOG.md`. No save schema/version change.

### Acceptance criteria

- A player can deploy three different raid parties concurrently; a fourth distinct deployment is rejected. A single party can be redirected without increasing the active count.
- A player party in transit, encounter, or stationed after arrival counts toward the cap. Completing its return home releases exactly one slot; it can then be deployed again.
- Daily player movement advances every in-transit player expedition using that expedition's own saved member IDs and current member stats, not the currently selected party's roster.
- Existing single-player-expedition saves remain readable and are treated as occupying one slot.
- An autonomous rival with eight eligible Vassals and eight distinct attached stacks can dispatch three non-overlapping parties. All 16 Vassal/stack members appear exactly once across the deployed groups; no group sends a stack without its own Vassal.
- At level 9 no party contains the Demon Lord. At level 10+ the Demon Lord appears in exactly one party and never appears in a second party.
- When three groups dispatch, they use three distinct eligible targets; no fourth party slot is created. If fewer valid targets/groups exist, only those are dispatched.
- Tactical battle resolution for one rival party receives only that party's assigned roster. Its results merge back without discarding the other groups' saved progression/HP.
- Resolving a Vassal-only raid does not move the Demon Lord's own location. Reusing a party slot archives/replaces only that party's previous expedition.
- Home-defense composition, Vassal escort rules, arrived deployment visibility, and existing cooldown behavior remain valid. No save-format migration or version bump.

### Expected files

- `world-expeditions.js` — deployment counting/cap enforcement, multi-player expedition indexing, movement, recall and return handling.
- `index.html` — independent player party lookup, member snapshot/movement bridge, cap/status UI, and multi-route map overlay.
- `world-raid-scheduler.js` — persistent three-slot rival allocation, non-overlapping group dispatch, target reservation, filtered tactical rosters, and Demon Lord position handling.
- `rival-runner.js` — preserve scheduler-owned party-slot assignments during cohort actor refreshes.
- `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/rival-world-raid-integration.test.cjs` — cap, lifecycle, independent movement, legacy compatibility, split-group and tactical roster tests.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` — durable rule and verification record.

### Implementation completed

- Added the shared `MAX_DEMON_LORD_PARTIES = 3` cap in `world-expeditions.js`. It is checked inside both player and NPC dispatch functions, so direct callers cannot exceed three concurrent deployments for the same Demon Lord. Expeditions in transit, in an encounter, or arrived/stationed count; only returned/archived records release capacity.
- Player expeditions now carry a stable `raidPartyId`, Demon Lord identity, and saved member IDs. The player API supports up to three independent records, party-specific redirect/recall/redeployment, and daily movement for every travelling player party using that expedition's own roster. A return-to-home route records `missionStatus: returned`; old saves already stationed at home normalize to returned without a version bump.
- Prevented the same member from being deployed in two parties for a single Demon Lord. This is centrally enforced for both player and rival dispatch. A party can be redirected/re-tasked within its existing slot without consuming another slot.
- Updated the player UI to show deployed count out of three, per-party deployed status, and every active route. Selecting or creating another party remains possible while a different party is deployed; deployed party membership is locked until return. A full deployment cap disables a new deployment but not a redirect/recall.
- Rival scheduler actors now persist three party-slot assignments. Eligible Vassals and their one attached living stack are distributed across up to three non-overlapping parties. The Demon Lord appears in only slot 1 when level 10+; a lower-level Lord remains home. Empty squads are not dispatched, and each squad receives a distinct known target territory.
- Rival slot reuse waits for its own operation and arrival cooldown. Re-tasking archives/replaces only that slot's previous expedition. Existing legacy single-party rivals keep their original full roster in one occupied slot until its operation/cooldown finishes; then that legacy record is archived and the roster is repartitioned into three slots.
- Rival tactical hydration now filters members by the individual expedition's saved IDs. Results from multiple parties resolving in the same day merge back into the full actor/simulation, and a Vassal-only expedition does not change the Demon Lord's position. Party assignment metadata survives cohort actor refresh and compact profile summaries.
- Updated page and Worker cache versions for the changed expedition, scheduler, and runner scripts. Home defense and the previous Vassal escort/level-10 rules remain intact.

**Files changed:** `world-expeditions.js`, `world-raid-scheduler.js`, `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/world-expeditions.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key commits:** requirements-first `d5922849e6b54d4ad05c8886be3e51235db07da1`; shared three-slot/parallel expedition support `8a6a4b6e4d12ef4fb00192969fd9c6d4de1b77fb`; rival party allocation/dispatch `839125f08f05ac573a4f96dd7c31250e7a99eec0`; runner assignment preservation `515c7ae822c62f528fe420f58b2e80d0662ff4c3`; player UI and tactical profile integration `76bd221ccb5605fffe4dd9bfcccaa4ffc4f1e7ce`; central non-overlap guard `9842568177c46655f1b247cfbee6fbc72a9eff7c`; legacy-slot handling `42044ef413b194981bd6bfd646b0b2a46b4e9f79`, `a92d747242a5e917420725d0f91e3cd68a9c9e1a`; party-specific rival battle regression `2c7e83711055ca246615c7924d3d4e0ae1adbcaa`; three-squad dispatch regressions `e92a6ee3c3bd17af8cb7d7049162c8b62f54a0dd`, `f5471ec55145225df77b0ad4899d16c499d2d748`; final player selector/cache updates `df354a3319046321c5427a28666fcfd476e0bc8d`, `6388a6ff7ae585ccda9d15c682eefbc22a528efa`; system documentation `8cbbd093f7f18ebb9aa7ef10e0509ed4c7198c3f`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1146](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003396540), on final `main` head `47cd9e4ba1dc85d3d99d473053593aff2a5c2345`: JavaScript syntax checks passed; the full suite reported **362 passed, 2 failed** (364 total).
- All new deployment-cap, independent player movement/recall, three-group rival dispatch, non-overlap, distinct-target, party-specific battle hydration, Demon Lord single-party placement, and legacy rival-upgrade tests passed.
- The two failures are unrelated intelligence-trading assertions (currency balance and stale-quote validation). Both were already failing on the pre-change baseline in [run #1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840), and neither touches this task's changed files or behavior.
- GitHub Pages deployment [run #2215](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003395602) succeeded for the same final `main` head.
- No save-format/version bump or destructive migration was made.

---

## Current task: Remove Vassal-count cap assumptions and require Vassal escort pairing

**Status:** Implemented; all new march regressions and JavaScript syntax checks passed. The full configured suite has two unrelated failures also present on the pre-change baseline.  
**Date:** 2026-12-26  
**Task type:** Correct outgoing world-march party composition and player party-selection validation.  
**Requirements source:** User clarification in the current conversation.  
**Verified pre-code main commit:** `2f31d22c160a924852858c7f974a9838ca80bd32`.  
**Verified pre-code file blobs:** `rival-runner.js` = `0b83c88d65d1eb9d8ea082bf0e8887cbc50de5e1`; `index.html` = `22084cb28afdeae691e47fa1970294142773982e`; `tests/rival-world-raid-integration.test.cjs` = `b2d4eef7ef26ee46049bf24409c62e4ec4d221a6`; `SYSTEMS.md` = `f919b94bef1be5c1d97ef3e8a90bbede0d39c1fa`; `IMPLEMENTATION_LOG.md` = `fa086584993a573156eaf244779394dc361f8fa0`; this specification = `183a1b3719731fecfcc8869ae6f6deabeee9acc9`.  
**Pre-code rule:** Commit this requirements record and verify its contents before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. **There is no five-Vassal cap.** Any number of eligible Vassals may join an outgoing raid, subject only to their individual availability and the existing broader game rules. References to five Vassals in earlier implementation notes/tests were examples, not a maximum.
2. Below Demon Lord level 10, the Demon Lord stays home, but eligible Vassals may still march. At level 10 or higher, the Demon Lord may march **alongside** eligible Vassals.
3. A regular monster unit/stack may march only as the one attached stack of a Vassal who is also included in that same party. An attached stack cannot march by itself, cannot count the Demon Lord as its escort, and cannot be assigned to the Demon Lord.
4. The party may never contain more regular attached stacks than Vassals. Each included Vassal can contribute at most one attached regular stack. A Vassal without an attached stack may still march.
5. The same rules apply to player-controlled and autonomous rival Demon Lords. Home defense remains unrestricted, and an expedition already in transit/encounter retains its saved departure roster.

### Implementation requirements

- Keep the shared persistent-record march projection uncapped by a hard-coded Vassal count. All eligible Vassals must be included, with at most one distinct living attached stack per Vassal.
- Add a reusable party-selection filter that retains an attached stack only when its `attachedVassalId` belongs to a Vassal member selected in that same party. A Demon Lord member never satisfies that escort requirement.
- Apply the filter both when calculating the player's new march roster (the authoritative dispatch/redirect-after-arrival gate) and when sanitizing/rendering saved party selections.
- In the party selector, an attached stack is selectable only after its matching Vassal is in the current party. Removing a Vassal removes that Vassal's attached stack from the current party. Vassals can be selected in any quantity; do not add a five-member or five-Vassal limit.
- Preserve the saved member IDs of a player expedition that is already in transit or in an encounter. Do not change home-defense composition or battle outcome writeback.
- Add regression coverage for more than five Vassals and for invalid selections where a stack is selected without its matching Vassal, including a party containing the Demon Lord but no eligible Vassal escort.
- Update `SYSTEMS.md`, this specification, and `IMPLEMENTATION_LOG.md`. Bump the page and Worker cache identifiers for the shared runner change. No save-format or schema migration.

### Implementation completed

- Confirmed the shared persistent-record projection already iterates every eligible Vassal; it has no five-Vassal cap. Added explicit coverage with eight Vassals and eight distinct attached stacks: 16 members below level 10, and 17 at level 10+ including the Demon Lord once.
- Added `filterRivalDemonLordMarchPartyMembers()` to the shared runner. A selected regular stack remains in a party only when its exact owning Vassal is also selected in that same party. A Demon Lord is never treated as an escort. The filter rejects regular units without an attached Vassal and ensures selected regular stacks cannot outnumber selected Vassals.
- Applied the filter to the player's new dispatch roster and saved party selections. The party selector disables an attached stack until its matching Vassal is selected; removing the Vassal also removes its attached stack. Older invalid saved selections are sanitized before dispatch.
- Expanded the autonomous scheduler integration regression to eight Vassals and verified that all 16 Vassal/stack members are dispatched. Existing level-10 behavior, home defense, and preservation of already-departed player rosters remain unchanged.
- Updated the system rule and bumped the page/Worker runner cache key to `rival-world-raid-registration-20261226-9`. No save-format/schema change.

**Files changed:** `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key commits:** requirements-first `b2c9ffd0a8661c6886fe74c7819707a475402b59`; shared party filter `a293fd8d4cd2fc9f1bdf2d55c04ff17bac70ffe6`; player selector/dispatch gate and page cache `3fdc1c26c23238a02bad3b026ad643a5e7c51395`; Worker cache `4b1ae0b6692945334d9418e6a6160e5d9ef2a06c`; march regressions `5a6a35d9e1f54f74d950b9bd8541cdc1bc47bf67`, `039555825e92166b5d182690e5d835e9a94d93c2`; eight-Vassal scheduler-dispatch regression `86bfcee360b97e0e78e4085d247ad936826ffaca`; system documentation `0762d84d402365878b302576833ec9e5a037df26`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1107](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52001114664), source/test head `039555825e92166b5d182690e5d835e9a94d93c2`: JavaScript syntax checks passed; the new no-cap, same-party-escort, and eight-Vassal autonomous-dispatch regressions all passed.
- Full suite: **348 passed, 2 failed** (350 total). Both failures are in unrelated intelligence-market tests: the one-off purchase/sale currency-balance expectation and the stale-dossier quote error expectation. The same two tests fail on the pre-change baseline `2f31d22c160a924852858c7f974a9838ca80bd32`, verified by Actions run [#1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840); they are not regressions from this march change.

### Acceptance criteria

- Eight eligible Vassals with eight distinct attached living stacks produce 16 march members below level 10, and 17 at level 10+ (with the Demon Lord included exactly once).
- No fixed Vassal-count cap is present.
- Selecting the Demon Lord plus a regular stack but not that stack's Vassal excludes the regular stack.
- Selecting a Vassal and its attached stack retains both; selecting multiple Vassals and only some of their attached stacks is allowed.
- Removing a Vassal from a selected party also removes its attached stack; a party's selected regular-stack count never exceeds its selected Vassal count.
- A Vassal's attached stack is never treated as attached to the Demon Lord.
- Player and rival outgoing rosters obey the same rules; home defenders and already-departed player expeditions remain unchanged.

### Expected files

- `rival-runner.js` — shared party-selection filter and test export.
- `index.html` — escort-aware saved-party sanitization, UI selection gating, and dispatch roster filtering.
- `tests/rival-world-raid-integration.test.cjs` — no-cap and same-party escort pairing regressions.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, and `IMPLEMENTATION_LOG.md` — rule and implementation record.
- Page/Worker references to `rival-runner.js` — cache-version bump.

---

## Current task: Enforce Demon Lord personal-march and Vassal-escort limits for all world raids

**Status:** Implemented and CI-verified for player-controlled and autonomous rival world raids.  
**Date:** 2026-12-26  
**Task type:** Player and autonomous rival Demon Lord world raid party composition and territory-exit eligibility.  
**Requirements source:** User clarification in “Integration Fixes 2”, extended to player-controlled world-map dispatch by the user's follow-up.  
**Verified pre-code baseline for this player-march extension:** `98881a8b1139a854ed3c58ed22e89d3370559fcf` (“Add intelligence transfer, supplier billing, and pricing logic”).  
**Verified pre-code files for player-march extension:** `index.html` = `79183cbd3dee33eeca6a7896780bcd33d11c8e8e`; `rival-runner.js` = `430419c8f3e3890ce013c14fa56913f5f9b5c024`; `engine.js` = `868570292b97eefeb64c86ff356c4546298c917e`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`.  
**Pre-code rule:** This task record is committed and read back before any gameplay/source-code edits.

### Repository-verified current behavior and gaps

- `buildRivalDemonLordWorldRaidActor()` currently puts the Demon Lord in every outgoing roster regardless of level and treats all living `lord.armies.stacks` as eligible to march.
- It currently does not project the persistent `lord.vassals` as separate Vassal leaders. Instead, it includes Vassal proxy units from `armies.stacks`, which conflates the Vassal character with a unit stack.
- It labels any stack having `vassalId` or `vassal` as a Vassal and includes all ordinary summoned stacks even when they are not attached to a Vassal.
- The battle-profile bridge's `buildRivalDemonLordRaidRoster()` repeats the same unrestricted composition when loading an attacker for tactical resolution.
- Engine Vassal records persist `stackUnitId` and `stackGroupId`; attached monster stacks expose `vassalIds` and/or `vassalLeaderId`. Each Vassal also has an in-simulation proxy unit keyed by `vassalId`; that proxy is the Vassal's combat representation and must not be counted as an additional attached monster stack.
- The raid-profile result bridge must apply a separately represented Vassal's combat result to both its persistent `sim.vassals` record and its corresponding Vassal proxy in `sim.units`, while applying attached-stack outcomes to the real underlying stack.

### Confirmed behavior — USER-SPECIFIED

1. A Demon Lord must be **level 10 or higher** to personally leave its home territory and march with an outgoing world raid. Below level 10 the Demon Lord stays behind. This applies to both the player-controlled Demon Lord's new world-map dispatch and autonomous rival Demon Lords.
2. Other units may leave the territory only when they are a Vassal or the single monster stack attached to a Vassal. Ordinary unassigned summoned stacks stay in the territory and must not be included in an outgoing raid.
3. Each Vassal may contribute at most one attached monster stack to the outgoing army. Five Vassals therefore contribute at most five Vassal characters and five attached unit stacks.
4. At level 10+, the Demon Lord may personally join the march as one additional party member. The expected maximum example for five Vassals is **1 Demon Lord + 5 Vassals + 5 attached unit stacks**. Below level 10 it is **5 Vassals + 5 attached unit stacks**, with the Demon Lord remaining at home.
5. A Vassal without an eligible attached monster stack may still march as a Vassal. Dead/unavailable Vassals and dead/unavailable attached stacks do not travel.
6. These are outgoing-territory/world-map march limits for both the player-controlled Demon Lord and autonomous rivals. A Demon Lord defending its own territory/dungeon may still use its full local defenders at any level.

### Integration requirements

- Build one shared, deterministic outgoing-march roster from the persistent record:
  - Include the Demon Lord only when its level is at least 10 and it is alive/available.
  - Include each eligible living Vassal as one separate Vassal party member.
  - For each Vassal, include at most its one explicitly attached, living non-Vassal monster stack. Resolve the stack using the Vassal's `stackUnitId`; use unambiguous Vassal ownership metadata only as a legacy fallback. Deduplicate stack IDs so a physical stack cannot be counted twice.
  - Never include Vassal proxy units as separate monster stacks.
  - Never include ordinary summoned stacks that are not attached to an eligible Vassal.
- Use the exact same outgoing-march eligibility and roster composition for initial scheduler registration, post-cohort actor refreshes, legacy-save backfill, and the attacker roster loaded by the tactical raid bridge. Do not allow the bridge to reintroduce excluded members when the raid reaches battle resolution.
- Apply the same shared projection to the player-controlled Demon Lord's initial world-map dispatch and party roster selection. The player cannot newly select the Lord below level 10, an unattached ordinary summoned stack, or a Vassal proxy as a separate stack; eligible Vassals and their one attached stacks remain selectable.
- Do not retroactively remove members from a player expedition already in transit or in an encounter. Its saved departure roster remains stable through the current journey; re-check restrictions when a new dispatch, redirect after arrival, or re-formed party is issued.
- Keep defending rosters distinct from marching rosters. When a rival is defending its own territory/dungeon, preserve the existing local defense roster behavior, including its home Demon Lord and local units.
- On battle result persistence, update the Vassal character record and its corresponding Vassal proxy coherently; update the attached monster stack by its real unit ID. Do not write a Vassal's status enum directly as a unit status or vice versa. Keep the existing authoritative unified Demon Lord database.
- Preserve existing scheduler cooldowns, territory position, expedition locks, battle/tactical mechanics, XP, Veterancy, and save format. Do not delete or alter home garrison units merely because they are omitted from an outgoing march.

### Explicit exclusions

- Do not prevent Vassals from leaving when the Demon Lord is below level 10; the level-10 restriction applies only to the Demon Lord personally.
- Do not require every Vassal to have an attached stack; a Vassal can march alone.
- Do not allow one Vassal to bring multiple attached stacks or allow ordinary non-Vassal units to march without Vassal association.
- Do not alter defender composition for an attack against the rival's own territory.
- Do not apply departure restrictions to home-defense rosters or retroactively rewrite a player expedition's saved member roster after it has left home. This task does not alter unrelated player dungeon combat rules.
- Do not change existing target selection, raid scheduling/cooldowns, dispatch limits, route/travel rules, or combat resolution rules except to enforce this roster eligibility.

### Files expected to change

- `rival-runner.js` — shared persistent-record outgoing-march roster builder and scheduler actor projection.
- `index.html` — use the same restricted roster for rival attackers and new player-controlled dispatches; keep in-progress player expedition rosters stable; retain full local defender roster; disable invalid party-selection options; correctly synchronize Vassal and proxy battle outcomes.
- `tests/rival-world-raid-integration.test.cjs` — level threshold, Vassal/stack composition, proxy exclusion, unassigned-unit exclusion, and one-stack-per-Vassal tests.
- `tests/world-raid-scheduler.test.cjs` — outgoing roster passed through existing rival dispatch and defender behavior unaffected.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md` — requirements, results, commits, and CI verification.
- `SYSTEMS.md` — record the confirmed long-term territory-exit rule and Vassal stack attachment cap.

### Implementation completed

- Added the shared `buildRivalDemonLordRaidMembers()` projection to `rival-runner.js`. For outgoing marches it includes the Demon Lord only at level 10+, then each living/available Vassal and at most the one exact attached non-Vassal stack for that Vassal. It excludes Vassal proxy units and ordinary unattached home-garrison stacks.
- The shared projection preserves the Vassal's own identity separately from its attached stack. A Vassal can march without a stack. Exact `stackUnitId` wins; legacy ownership metadata is used only when it uniquely identifies an attached stack, and duplicate stack IDs cannot be counted twice.
- Scheduler actor registration, saved-cohort refreshes, and existing-save backfill use the same outgoing-march projection.
- The battle bridge now explicitly distinguishes a rival marching as an attacker from a rival defending its home dungeon. Attacker hydration uses the restricted march roster; defender hydration receives a private full local-garrison roster without overwriting the scheduler actor's outgoing roster.
- Battle results synchronize separately to the Demon Lord record, persistent Vassal record, Vassal proxy unit, and attached monster stack. The Demon Lord's own captured/dead status is retained. Home-garrison units remain in the authoritative unified record even when excluded from a march.
- Applied the same roster builder to the player-controlled new world-map dispatch and raid-party selector. The player cannot form a new march with the Demon Lord below level 10 or select unattached summons/proxy units as extra stacks. A current in-transit/encounter expedition keeps its saved member roster until the trip resolves.
- Updated the system documentation with the confirmed departure and escort rules. Raid target/cooldown policy, travel rules, home defense, save schema, and save-format version remain unchanged.

**Files changed:** `rival-runner.js`, `index.html`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `SYSTEMS.md`.

**Key implementation commits:** rival requirements-first `e7013c6445b575855b95c006f3ce1dbeee83382e`; shared outgoing roster `910cb33ac4e6e390fe875a5addf11e0854dc6214`, `9dfb29839110f5e25c78d0c16c7def6dd6f88950`; attacker/defender bridge `948c8e4314758e4abdee459547a86f5fa84c0ae4`; Vassal battle write-back `260b08a5208c02bf7f35d8e6a64a23ef09f009b4`, `a316e1d537d97ca71e93bbd34d3fe41fdd40b8e7`; composition and rival-dispatch regressions `ee1682f93732010c4273e5081f1668c492e44793`, `035070693b5eba9c0a0e622b535c1d098021eb82`, `ca57cd4169b976d499dab5c10c20f40732c9ba46`; captured-status correction `68cd38c2ae4f99f71a88af925cad6e119b88b855`; player-march spec extension `452e0d034e962832a3cda9f761c39e00c590decf`; player-march implementation `3c0adbd1eeaa9129e89aa4d96c13147b1098561f`, injured-Vassal eligibility `29c03c2680d8b31f4591e9199710e3e4f6d91e6a`; player regression `e0ad8e2f03a8d63b7b76254d3f9c05fe1918965a`; SYSTEMS documentation `420f2223ac014268244be3198efc8fcf3ca0bdba`; final tested source/cache head `faa89a062c2fbb193ef82812fce1f77548a513a8`.

**Validation:** GitHub Actions [Tactical skill AI checks run #51997706281](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51997706281) succeeded on source/test head `faa89a062c2fbb193ef82812fce1f77548a513a8`. JavaScript syntax checks passed for `rival-runner.js`, `rival-worker.js`, and embedded `index.html`/`dev.html` scripts. The configured regression suite passed **340 tests, 0 failures**, including the player-controlled 5+5 and 1+5+5 composition checks.

### Acceptance criteria

- A level-9 rival's outgoing world-raid actor roster does not contain the Demon Lord.
- A level-10 rival's outgoing world-raid actor roster contains the Demon Lord exactly once.
- With five living/available Vassals and five distinct attached living stacks, the level-9 march roster contains exactly ten members (five Vassals plus five stacks); the level-10 roster contains exactly eleven (one Demon Lord, five Vassals, five stacks).
- Any unattached ordinary summons and every Vassal proxy are excluded from the outgoing roster.
- A Vassal contributes no more than one attached stack; shared stack references do not duplicate a physical stack.
- A Vassal without an attached stack remains eligible to march alone if alive/available.
- Fresh registration, batch refresh, legacy backfill, and attacker battle hydration all produce the same outgoing roster rule.
- A defender at home still has its Demon Lord and local garrison available regardless of the level-10 march threshold.
- A new player-controlled dispatch at level 9 or lower excludes the Demon Lord and all unattached ordinary stacks; at level 10+ it may include the Demon Lord, eligible Vassals, and their attached stacks.
- A player expedition already in transit or an encounter retains its saved roster, even if the Demon Lord's level changes during travel.
- Battle outcomes persist to the correct Vassal record, Vassal proxy, and attached unit stack.
- Existing configured CI regression suite passes. No save-format version change or destructive migration is introduced.

### Save and persistence impact

- No save schema/version change is planned. Use existing `lord.vassals`, `lord.armies.stacks`, `stackUnitId`, `stackGroupId`, `vassalIds`, and `vassalLeaderId` data.
- Excluded garrison members remain in the authoritative unified record; only their outgoing expedition projection is restricted. Existing player expedition member IDs are not rewritten; only newly dispatched or re-formed parties use the updated eligibility filter.

---

## Current task: Intelligence market and diplomatic intelligence agreements

**Status:** Implemented; direct engine harness and syntax validation passed. Configured GitHub Actions validation is being triggered from the final documentation update.  
**Date:** 2026-12-26  
**Task type:** Persistent intelligence transactions and time-limited diplomatic intelligence agreements.  
**Requirements source:** Current user instructions in this conversation.  
**Verified pre-code main commit:** `e7013c6445b575855b95c006f3ce1dbeee83382e` (`Record rival Demon Lord world-march limitations`).  
**Confirmed trade-flow clarification:** The ruler/country on the open Diplomacy screen is the buyer/seller counterparty; a separate target selector identifies which country/ruler or adventurer party the intelligence is about.  
**Pre-code documentation rule:** The requirements-first specification was committed and read back before gameplay/source-code edits. The clarification and implementation records follow the same documentation-first workflow.

### Repository-verified current behavior and integration points

- Intelligence is persisted under `state.world.intelligence`. The Demon Lord has `demonLord.reports` and dossiers for countries, parties, dungeons, guilds, and prisoners. Each ORDER country has its own report list and dossier store under `order.countries[countryId]`.
- `addDemonLordIntelReport()` and `addOrderIntelReport()` are the normal report-entry paths. Field operations and dungeon exploration populate reports/dossiers through the existing completion routines. The new systems must distribute copies of actual acquired reports/dossier facts; they must not synthesize facts or reveal data the source does not possess.
- The existing report model preserves source, turn/day, confidence, verification state, target type/ID, intelligence level, and individual fact confidence. The Knowledge-rank outcome helper uses F/E/D/C/B/A/S and existing dossier levels are 1–5.
- Country diplomacy is stored in `state.dungeonState.world.diplomacy`. Existing treaties, proposals, history, relationship scores, daily processing, and expiry are already implemented through `DIPLOMACY_TREATIES`, `applyDiplomacyAction()`, and `processDiplomacyTurn()`.
- Ruler relationships are directional Trust and Bond scores (0–100); Bond tiers are Acquaintance (0–19), Familiar (20–39), Friendly (40–59), Close (60–79), and Soul Bound (80–100). Existing treaty acceptance uses relationship scores and ruler traits. The new Intelligence Sharing Agreement requires a stricter relationship gate rather than the existing general treaty acceptance chance.
- Player currency is stored as `inventory.gold`, `inventory.silver`, and `inventory.copper`. Country intelligence operations currently use `intelTreasury` as their Zenny pool. The implementation will treat that existing Zenny pool as the country's gold balance (the same primary money denomination already paired with `inventory.gold`) and add separate country silver/copper balances initialized to zero. Coin types remain separate; no conversion rate or denomination exchange is introduced.
- Adventurer parties have persistent `renown`, `fame`, and `infamy`; party members and government leaders have Knowledge ranks and morality values. Country-level pricing can use its national leader's profile. Party pricing can use the party's profile and its members' observed Knowledge.
- `diplomacy-ui.js` is the player-facing diplomacy surface. It already renders known-country dossiers, known-party dossiers, active treaties, proposals, history, and diplomatic actions. The existing iframe action bridge returns results through `diplomacy-action-result`.
- The save pipeline serializes `world` as part of the existing state; the implementation should remain additive and should not bump the save format unless that proves strictly necessary and is separately approved.

### Confirmed behavior — USER-SPECIFIED

#### 1. Intelligence Sharing Agreement

- Add a distinct diplomatic deal named **Intelligence Sharing Agreement**.
- It is bilateral: both rulers share intelligence with each other.
- It has a default term of three in-game months, then expires and must be renewed through a new agreement. It does not renew automatically.
- There is no payment or other currency cost.
- Acceptance is determined by the relationship between the rulers. Only rulers who are very friendly / bonded should agree; all other rulers reject it. This must be a hard relationship eligibility rule, not a normal percentage chance that could allow an unfriendly ruler to accept.
- Sharing applies to intelligence acquired after the agreement begins ("going forward"); do not retroactively transfer the parties' pre-existing reports unless separately approved.
- Reports shared during the agreement retain original source, target, confidence, verification, turn/day, and fact-level metadata. Shared data must be deduplicated and must not overwrite a recipient's stronger or newer facts with weaker or older copies.

#### 2. Intelligence Supplier Agreement

- Add a separate diplomatic deal named **Intelligence Supplier Agreement**.
- It is one-way: the supplier/dealer gives the buyer all intelligence that the supplier acquires during the active three-month term.
- The buyer pays the supplier a recurring weekly amount in a selected currency: gold, silver, or copper.
- The supplier's Knowledge rank increases the price of the service.
- The agreement expires after three months and requires renewal; no automatic extension.
- Track the supplier, buyer, currency, weekly price, start day, next payment day, and expiry day persistently. Distribute only reports actually acquired by the supplier during the term.
- Supplier fees are billed in advance when the agreement is activated and then every seven days. A final partial week is prorated by the number of covered days and rounded up to one whole coin unit. A missed weekly payment ends the supplier agreement immediately with `payment_defaulted`; no further intel is delivered. The country's existing `intelTreasury` is its gold pool, with distinct silver/copper balances added at zero; no coin conversion occurs.

#### 3. One-off intelligence buying and selling

- Support one-off purchases and sales of intelligence about a selected **country/ruler** or **adventurer party**. The country whose Diplomacy screen is open is the counterparty (buyer or seller); the target whose dossier is being traded is a separate selector and may be a different country/ruler or party.
- Prices increase with higher supplier Knowledge rank and with the quality/amount of information being transferred, including dossier intelligence level and overall/fact confidence.
- Target notoriety increases the price: high renown and negative infamy make intelligence more expensive.
- Party intelligence should be cheapest for low-profile / nobody parties with little or no renown and infamy.
- Country intelligence should be cheapest for morally moderate rulers and cost more for rulers at either extreme (very good or very evil morality).
- A transaction transfers only the seller's currently acquired information about that selected target. It must not reveal hidden facts, create unsupported facts, or silently transfer information belonging to a different owner.
- Present a price quote before committing the purchase/sale and persist the completed transaction, amount, currency, target, buyer/seller, and transferred report/dossier references.

### Implementation requirements and constraints

- Reuse the existing diplomacy treaty/proposal/history/ticking pipeline. These are additional deal types, not a second diplomacy system.
- Use the in-game day clock for durations. Three months should be represented as a 90-day term unless the existing calendar exposes a more exact three-month calculation.
- Intelligence Sharing Agreement distribution is two-way and only for newly acquired intelligence while active. Intelligence Supplier Agreement distribution is one-way from the designated supplier to the designated buyer.
- Hook distribution into the actual report/dossier creation/update paths so Vassal field reports, prisoner interrogation reports, adventurer field reports, and other future reports follow the right active agreements without duplicating delivery.
- Keep a clear owner/source ID on shared or purchased copies. A recipient's ownership of a copy must not turn into a new source of truth or allow that copy to be resold as original intelligence without preserving provenance.
- Price calculations must expose a deterministic breakdown for supplier Knowledge rank, dossier level/confidence, target renown/infamy or ruler morality, and currency. Numeric base prices and weighting coefficients are not user-specified; keep them centralized and tunable rather than scattering arbitrary constants through UI and engine code.
- One-off transactions and supplier subscriptions need server/engine-side validation of target visibility, source dossier existence, currency, funds, agreement status, and duplicate/expired transactions. UI estimates are informational only; engine calculations are authoritative.
- Add the agreement controls, transaction quotes/commit actions, active term/payment information, and transaction history to the existing Diplomacy UI. Keep the current intelligence-limited display rules: unknown countries/parties must not appear just because a trade feature exists.
- Persist contracts, delivery cursors/IDs, payment state, transaction history, and shared/purchased copies under the existing world diplomacy/intelligence state without destructive migration.

### Explicit non-goals

- Do not introduce new report generation or make an intelligence buyer automatically learn facts that the seller never discovered.
- Do not expose the Demon Lord's entire global intelligence store to every country.
- Do not make Intelligence Sharing Agreement retroactive; it is a going-forward exchange.
- Do not convert currencies or redefine gold/silver/copper values without an explicit currency rule.
- Do not implement unrelated diplomacy, warfare, counterintelligence, misinformation, or intelligence-source recruitment mechanics as part of this task.

### Acceptance criteria

- An Intelligence Sharing Agreement is accepted only when both directional ruler-to-ruler Bond scores are at least 60 (the existing Close or Soul Bound tiers). Any lower score deterministically rejects it; there is no random acceptance roll.
- An accepted sharing agreement stores a three-month term, distributes both parties' newly acquired reports/dossier facts once, and stops distribution on expiry. A renewed agreement starts a new active term; old history remains.
- An Intelligence Supplier Agreement delivers the supplier's newly acquired reports/dossier facts to the buyer only, records the agreed weekly currency payment, bills on the weekly schedule, and stops after expiry.
- One-off purchase and sale quotes are target-specific for countries/rulers and parties; the same target's price rises with supplier Knowledge and stronger/more confident dossiers.
- Party target price increases with renown/infamy; an obscure party is the cheapest party target. Country target price increases toward either morality extreme; a morally moderate ruler is cheapest.
- Transactions fail safely for missing/unknown target, missing seller dossier, insufficient funds, invalid currency, duplicate transaction, or expired contract without partially transferring information or charging funds.
- Shared and purchased dossiers preserve provenance, report/fact confidence, verification, and timestamps; repeated delivery does not duplicate reports/facts or lower better recipient information.
- Reload/save preserves all agreements, expiration dates, payment schedules, delivery cursors, and completed transactions.
- Existing intelligence, diplomacy, save/load, and configured repository regression suites pass with no unrelated behavior regressions.


### Implementation completed

- Added `intelligence_sharing` and `intelligence_supplier` to the existing Diplomacy treaty system and routed new Demon Lord / ORDER reports through a common owner-aware delivery hook.
- Intelligence Sharing Agreement uses a hard mutual Bond threshold of 60, is free and two-way, applies only to newly recorded reports during its 90-day term, expires without auto-renewal, and retains the old treaty record when renewed.
- Intelligence Supplier Agreement supports either the country or Demon Lord as supplier. It pays the supplier's Knowledge-scaled weekly fee in the selected denomination, prepays the first period, bills every seven days, prorates the last partial period, and stops delivery on expiry or payment default.
- The supplier's weekly rate is locked at activation and is `10 + 10 × Knowledge rank index` (F=10 through S=70).
- Country intelligence treasury is used as the gold/Zenny account. Separate `intelSilver` and `intelCopper` accounts are initialized to zero. Player gold/silver/copper and country coin denominations remain separate; no conversion is performed.
- Added one-off target-specific quotes and purchases/sales. The selected Diplomacy country is the counterparty, and a separate target ID/type identifies the country/ruler or adventurer party whose dossier is being traded.
- Centralized the price model in `INTELLIGENCE_MARKET_PRICING`. The base price is 20, multiplied by supplier Knowledge, dossier level, average confidence, fact count, and target notoriety/morality modifiers. The UI quote now displays every multiplier.
- Quotes expire at the beginning of the next in-game day. Completion revalidates the counterparty, supplier rank, dossier signature, report IDs, full price breakdown, funds, and target. Buyers already holding the same or better complete bundle cannot buy it again.
- Report and dossier copies preserve canonical original report ID, immediate source report ID, original source owner, acquisition owner/day, and agreement/transaction references. Recipient dossier merges deduplicate facts and do not lower a better level, confidence, or update turn. A copy is not reissued to its original source.
- Added Diplomacy UI controls for agreement proposals, supplier direction/currency, one-off buy/sell direction, target selection, currency, quote review, confirmation, active contract terms, and recent transaction history.
- Updated `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and page cache versions. No save-format version change or destructive migration.

### Files changed

- `engine.js` — agreement definitions, relationship acceptance gate, report distribution, country denomination wallets, supplier payment schedules, price calculations, quotes, validation, transfers, provenance, and save-persisted market state.
- `diplomacy-ui.js` — agreement and market UI.
- `tests/intelligence-system.test.cjs` — sharing threshold/directions/non-retroactivity, supplier billing/default/expiry in both supplier directions, target-specific trades, price scaling, provenance/save-load, duplicate purchase prevention, stale quote validation, and next-day expiry.
- `index.html`, `dev.html` — cache-version refresh.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md` — system and implementation records.

### Implementation commits

- Requirements-first specification: `7c36f77b6a54c4befc7f157399191bc74905433d`.
- Engine agreement integration: `8a984c180da3de30e82f9eea5aff5da863934937`.
- Transfer, supplier billing, and pricing core: `98881a8b1139a854ed3c58ed22e89d3370559fcf`.
- Diplomacy UI integration: `91c6d41cf0c40a7822938968e74e89336405e5ca`.
- Regression tests and validation hardening include `bd1b6c8d1b37057cf91a87baad8e766c0b1834b2`, `a36af5b0f310f1b411d4aabcc4cb8ba5e83542a9`, `e30a613ec9a4a1554602cc79e40635eb046a3464`, `9a1a47e4e60c8f2b5da4cd8c5ffdc5156008cbf8`, `53a82044edcc4a19acc3f25e6b1c7519d136c91a`, `5be21decdedff29e2f33c0c6f2a4e2ce75d4bc77`, `e6f04e397acbcf2baeb36b66b4dcd59a0f0f9c4c`, `b008a3c9f40880ad28fac9d7fd930aca1224661a`, `c0ce31e166ffbcd889fedee5ad6c25e7`, and `822d38a664e713bbcfabfaa4fbbc3ea07d7080a2`.

### Validation

- JavaScript syntax checks passed for `engine.js`, `diplomacy-ui.js`, and the updated `tests/intelligence-system.test.cjs`.
- Embedded `index.html` and `dev.html` scripts passed syntax checks after cache-version updates.
- A direct V8 engine harness loaded the real engine and passed scenarios for the mutual Bond gate, bilateral report delivery, non-retroactivity, expiry/renewal, both supplier directions, weekly billing, payment default, one-off buy/sell, denomination separation, duplicate purchase rejection, Knowledge/morality/notoriety price scaling, one-day quote expiry, and save/load persistence.
- Full configured Node regression suite / GitHub Actions result: not yet available from the repository Actions result query; do not mark the task CI-verified until that run is confirmed.

### Confirmed implementation defaults — balance-tunable

- **One-off counterparty/target split:** The selected diplomacy country is the seller when buying and the buyer when selling. The target selector is independent and chooses a known country/ruler or a known adventurer party.
- **Sharing eligibility:** Both directional Bond scores must be at least 60 (Close or Soul Bound). Use the current relationship store; do not average directional values or introduce a probabilistic exception.
- **Country currency wallet:** Reuse `intelTreasury` as the country's gold/Zenny balance and add separate `intelSilver` and `intelCopper` balances defaulting to zero. Player coin balances remain `inventory.gold/silver/copper`. Never convert between denominations.
- **Supplier billing:** Bill the first week on activation, then in advance every seven days. Prorate a final partial week by covered days, rounded up to a whole unit. If the buyer cannot pay a due invoice, terminate the supplier agreement with `payment_defaulted` and stop future deliveries. No credit/debt is created.
- **Contract term:** 90 in-game days. The agreement expires at the end of its 90-day term; no bill or delivery occurs after expiry. The final charge covers only the remaining days.
- **Price balance:** Put all numeric price bases and multipliers in one exported `INTELLIGENCE_MARKET_PRICING` configuration object. Price increases monotonically with supplier Knowledge rank, dossier level, report/fact confidence, party renown/infamy magnitude, and absolute ruler morality distance from 50. Display the same engine-computed price breakdown in the UI quote and execution result. Chosen currency is a denomination selection only, not a conversion request.

These defaults resolve previously open implementation details without requiring a save-format migration.


---

## Current task: Connect persistent rival Demon Lords to autonomous world raid scheduling

**Status:** Implemented and CI-verified.  
**Date:** 2026-12-26  
**Task type:** Rival Demon Lord unified-database to world-raid-scheduler registration and roster synchronization.  
**Requirements source:** User request in “integration fixes 2”, section 4, and the supplied integration diagnosis.  
**Verified pre-code main commit:** `7216b67da5d7acf51721962f80bf569ab6acf654` (“Fix field intelligence report test lookup”).  
**Verified pre-code files:** `index.html` = `77d5d5e6005c34de8faf3cb0b1db50c9a4fbf5d7`; `rival-runner.js` = `be103e1735b1a458044197a1dda3f0ebc90faaf5`; `rival-worker.js` = `35e5a1bd87784c423584939ed03171c7eeb53780`; `world-raid-scheduler.js` = `c423a330c1e94b09bae7ca040fab8944fa916341`; `demon-lord-simulation.js` = `622b1e75e24c7a75660388007518061284e4f952`; `engine.js` = `868570292b97eefeb64c86ff356c4546298c917e`.  
**Pre-code rule:** This requirements update must be committed and read back before editing gameplay/source code.

### Repository-verified current behavior

- `DemonLordSimulation.generateCohorts()` creates the persistent rival records and the cohort index.
- `initializeRivalDemonLordCohorts()` writes the generated records to the unified IndexedDB database, stores the index under `state.world.demonLordCohorts`, and starts cohort processing. It does not register those generated records with the world raid scheduler.
- `WorldRaidScheduler` maintains a separate `state.world.expeditions.scheduler.rivalDemonLords` actor list. `processRivalDemonLords()` only considers actors already in that list. Its registration API is `registerRivalDemonLord(world, actor)`; the page wrapper is `registerWorldRivalDemonLord(actor)`.
- `prepareRivalDemonLordRaidProfilesForDay()` loads unified database records only for already-ready rival raid battles or rival-owned dungeon defenses. It creates an actor object for the battle-profile context but does not register that actor with the scheduler.
- `rival-runner.js` persists each cohort batch through `io.saveRecords()`; its current `onBatchSaved` hook only discards cached simulation states. The same runner is used by the page and Web Worker.
- The raid-profile bridge already hydrates the actual persistent simulation and roster when a battle is ready. That behavior must remain the source of truth for tactical battle participants and outcomes.
- When a world raid changes a rival roster or kills/captures its Demon Lord, the battle bridge must refresh the already-registered scheduler actor from the newly saved unified record immediately. Do not leave a defeated actor marked active until its next cohort turn.

### Confirmed behavior — USER-SPECIFIED

1. Every generated persistent rival Demon Lord must automatically become an actor in the existing world raid scheduler. Do not leave registration as a manual helper-only operation.
2. A registered rival must be able to make its own autonomous raid decisions through the existing `processRivalDemonLords()` world scheduler path.
3. Scheduler actors must be backed by the real persistent Demon Lord records and their current unit/Vassal roster. Do not create a second authoritative Demon Lord or army database.
4. Existing raid-profile behavior remains: when a raid is ready to resolve, load the real unified database record, hydrate its actual simulation roster, run the battle, and persist the result back to that record.
5. Registration must happen for newly generated worlds and must also repair older saves whose unified Demon Lord database exists but whose scheduler actor list is empty or incomplete.

### Integration requirements

- Add one idempotent projection from a unified Demon Lord record to a lightweight world-raid actor: stable Lord ID, name, home territory, faction/country metadata, active/inactive status, living Demon Lord leader, and currently living unit/Vassal roster from the saved simulation/army record.
- After generated records have been committed to the unified database and the index is installed in world state, register every generated Lord with `registerWorldRivalDemonLord()`.
- A freshly generated Lord whose `scheduler.lastSimulatedGlobalTurn` is still zero must be present in the scheduler actor list but not yet eligible to launch a raid. Activate it after its first strategic cohort turn has been processed and its current roster has been saved. Dead, captured, absorbed, or otherwise unavailable records must not launch raids.
- Refresh the scheduler actor projection whenever a cohort batch is saved, not only at initial generation. This must work both when rival turns run on the page and when they run in `rival-worker.js`.
- Worker-to-page updates must send only the compact actor projections required by the scheduler, not full simulation saves or the full unified database records.
- When updating an existing scheduler actor, preserve scheduler-owned runtime fields such as `nextDecisionDay`, `knownDungeonIds`, and `currentExpeditionId`. Do not reset a raid cooldown or interrupt an in-flight expedition merely because the underlying army record was refreshed.
- For a loaded pre-integration save, identify missing Lord IDs from the cohort index and backfill only those missing scheduler actors by reading the unified database in bounded batches before the world raid scheduler processes the day. Repeated checks must not add duplicates or reload already-registered records.
- Keep the scheduler roster a derived operational snapshot only. The unified Demon Lord record and its simulation remain authoritative; battle-resolution hydration and persistence must continue to use that source.
- Preserve the existing target selection, expedition dispatch, daily dispatch limits, travel/encounter resolution, defender loading, and battle outcome handling. Do not add a parallel raid planner or a new attack-resolution system.

### Explicit exclusions

- Do not create a second persistent Demon Lord registry or make scheduler actors authoritative for Lord progression, army composition, equipment, XP, Veterancy, or simulation saves.
- Do not change the existing raid target policy, raid frequency balance beyond deterministic initial scheduling needed to avoid synchronized first decisions, expedition travel rules, tactical battle mechanics, or the battle result bridge.
- Do not alter Demon Lord cohort assignment, cohort turn cadence, strategic action selection, dungeon simulation, or save-format version.
- Do not change the player Demon Lord, adventurer parties, country raids, migrations, or other world scheduler actor types except where required to keep the existing shared scheduler working.

### Files expected to change

- `index.html` — initial registration, idempotent actor synchronization, old-save backfill before daily scheduler processing, batch actor update handling, and script/worker cache keys.
- `rival-runner.js` — record-to-actor projection and a compact batch-saved callback for page/worker execution.
- `rival-worker.js` — forward compact saved-actor notifications to the main page.
- `tests/rival-world-raid-integration.test.cjs` (new) and/or focused additions to `tests/world-raid-scheduler.test.cjs` — projection, idempotence, first-turn activation, snapshot refresh, and autonomous scheduling regressions.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md` — task requirements, completed work, actual validation, and commit references.
- `DESIGN_DECISIONS.md` only if implementation confirms a durable cross-feature rule; do not add a new design decision merely to describe this integration wiring.

### Acceptance criteria

- After fresh cohort generation, every ID in the unified cohort index has exactly one corresponding scheduler actor.
- Initial, not-yet-simulated Lords are registered but do not dispatch raids with an empty, uninitialized roster.
- After a Lord's first cohort cycle saves, its scheduler actor becomes eligible and contains its real living Leader and living unit/Vassal roster.
- Later cohort batch saves refresh changed roster/status data in both page-thread and Worker execution without duplicating actors.
- An actor update preserves its existing cooldown, known dungeon IDs, and active expedition ID.
- A legacy save with a ready unified cohort index and missing scheduler entries backfills the missing actors before `processRivalDemonLords()` runs; a second backfill pass performs no duplicate registration.
- The scheduler can independently select and dispatch a registered, initialized rival against an eligible dungeon using the existing raid path.
- A ready raid still hydrates the authoritative unified record, applies attacker/defender roster results, and saves the result back to the same record.
- After a battle result is saved, the scheduler actor immediately reflects the updated living roster and dead/captured/active eligibility while preserving its cooldown, dungeon knowledge, and expedition lock.
- Existing world raid scheduler, world expedition, Demon Lord simulation, and configured repository regression suites pass.
- No save-format version change, destructive migration, or second authoritative roster store is introduced.

### Implementation completed

- Added a compact projection from the unified Demon Lord record to the scheduler's actor snapshot, including its living leader and living unit/Vassal stacks. A generated Lord is present immediately but remains inactive until its first strategic cohort turn is saved; a living initialized Lord may raid without requiring a separate unit stack.
- Fresh-world initialization registers every generated record. Every later cohort batch refreshes the actors after the unified database save, both in page-thread execution and via compact Worker-to-page messages.
- Added idempotent backfill for older saves: only missing cohort IDs are loaded from the unified database, in batches of 50, before the daily world raid scheduler runs.
- Actor refreshes preserve scheduler-owned cooldowns, known dungeon IDs, and in-flight expedition IDs. The battle bridge also refreshes the registered actor immediately after raid results are applied and saved, so dead/captured status and roster changes are not delayed until the next cohort.
- The scheduler actor list remains a derived runtime snapshot. The unified record and simulation remain authoritative; no save schema/version change was made.

**Files changed:** `index.html`, `rival-runner.js`, `rival-worker.js`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`, and `.github/workflows/tactical-skill-ai.yml`.

**Key implementation commits:** actor projection `9a315db77a41d73b55f741a69ff62c64d63a70ce`; initial registration/backfill and Worker wiring `731f4b39873141781b57d0568b04a104e1c8e7ab`, `ed0981b2280bcdb8c221a9ae76dd724844eadfac`; callback wiring correction `616d7432c2b00f407be7200816cf17cf27bc585a`; post-battle actor refresh `c5b336d0621e307a3740b99b1aa49dd57afc00a8`; final eligibility/cache/test head `0cb587c14015d24c1724f72d0b086f27badeb3e5`; legacy backfill helper, coverage, and final tested head `2eeea1c803f9211d8e26413f5586181e9f9bfe90`, `2b3040112e28e91dfb2c08530504b14dd60b6ec5`, `598ec388251696dd79a3951e97ae6119e782803f`.

**Validation:** GitHub Actions [Tactical skill AI checks run #51995619858](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51995619858) succeeded on `598ec388251696dd79a3951e97ae6119e782803f`. JavaScript syntax checks passed, including the new runner/Worker checks and embedded `index.html`/`dev.html` scripts. The configured regression suite passed **332 tests, 0 failures**, including the legacy missing-ID backfill selection regression.

### Save and persistence impact

- No save schema/version change is planned. Use the existing `state.world.expeditions.scheduler.rivalDemonLords` structure as a derived snapshot and the existing unified Demon Lord database as the source of truth.
- Existing saves are repaired lazily by registering only missing actors from their already-persisted unified records.
- All implementation claims and test counts must be based on actual committed operations and observed test/CI results.

---

## Current task: Complete Vassal intelligence AI, prisoner interrogation, and Knowledge-versus-Knowledge intel depth

**Status:** Implemented and CI-verified. GitHub Actions run `51994772057`: 325 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Vassal field-intelligence AI, prisoner interrogation, target selection, AP/resource budgeting, and Knowledge-based report depth.  
**Requirements source:** User clarification in this conversation.  
**Verified pre-code main commit:** `87e34b9abb98191d5f4b1015050f8e5967bb1875`.  
**Verified pre-code files:** `engine.js` = `13b7cbb2ed7a112ee40d028ba506f826e0e7d88e`; `demon-lord-simulation.js` = `de978b76abb20d492cdaee338dc12a50e63895f7`; `rival-runner.js` = `a5814950d99ca09130446ca66021b48513c2ff3a`; `rival-worker.js` = `8549b529a081443e8aff69840650cfe143c4ec99`; `tests/intelligence-system.test.cjs` = `a65ba3bb4b9e6bfc2ce0a11f4a040a83318f56b0`; `index.html` = `6e055c56f47b16710fdb7ee4e7a92a360385f22a`; this specification blob = `90b58bcfaf93f3157be5c185002fa0c84cdfeea1`.  
**Pre-code rule:** Commit and verify this requirements update before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. **Scouting is the existing Spy/Investigation function.** Do not create separate Spy or Investigation mission types. The existing Vassal operation methods remain Scouting, Infiltration, and Informant.
2. The Demon Lord AI must autonomously select:
   - Which available operation method to use.
   - Which eligible loyal Vassal to send.
   - Which target to investigate (country, dungeon, guild, party, or the wider world).
   - How long to spend on the operation and its AP cost.
   - It must check that the Vassal, Knowledge gate, equipment, AP, Zenny, and travel rations make the dispatch legal.
3. Prisoners held in the Demon Lord's cells can be interrogated for intelligence. Interrogation creates a persistent Demon Lord intelligence report and prisoner dossier. It is distinct from breaking Will: it does not reduce Will or change prisoner status.
4. Knowledge is resolved as a rank-versus-rank contest:
   - Higher Vassal Knowledge increases the amount/depth of information a field expedition can discover.
   - Higher Demon Lord Knowledge improves the information he receives/analyses from Vassal Informant/field reports and improves interrogation results.
   - Higher target Knowledge reduces the amount/depth of information obtained.
5. Keep the existing reports, dossiers, confidence, mission duration, resource costs, and persistence model. Do not create parallel intelligence databases.

### Integration requirements

- Preserve the existing legal Vassal mission rules: loyal Vassal, level 10+, Demon Lord Knowledge gate, required field equipment when combat-ready, disguise requirements when used, mission lock, and existing duration/cost formulas.
- Treat Scout/Spy/Investigation as one `scouting` method in both manual and AI paths.
- Rival AI must use the same `startDemonLordIntelOperation` and `tickIntelOperations` operation/report pipeline as the player. Cohort processing must advance the rival simulation's global turn, complete due missions, release Vassals, and persist reports before saving the Demon Lord record.
- Provide rival AI with a compact shared-world intelligence target snapshot so its targets can be real countries, dungeons, guilds, and parties rather than only a generic world placeholder. Reports must use the selected target snapshot and its target Knowledge rank; do not persist the entire global world registry into each Demon Lord simulation save.
- Persist rival prisoners, interrogation state, and resulting intelligence reports through the unified Demon Lord record.
- Use the existing playstyle/personality-weighted strategic action chooser. `intel_operation` and prisoner interrogation must be legal actions for eligible AIs; Intel Broker should strongly prefer them, while other playstyles may still choose them where appropriate.
- Existing resource accounting applies: Vassal missions cost AP, Zenny, and 2 rations per day. If a rival AI has insufficient rations but sufficient Zenny, it may purchase the shortfall through the existing 5-Zenny-per-ration purchase path before dispatch. Do not invent a second ration system.
- AI mission duration candidates: 2, 3, or 5 days. AP uses the existing formula `8 + floor(durationDays / 2)`; Zenny uses the existing formula `25 + durationDays * 15`. Rations remain `2 * durationDays`. These are implementation choices using the existing cost schedule.
- Interrogation AP cost: 20% of the Demon Lord's maximum per-turn AP (minimum 1), reusing the established prisoner-action cost scale. Limit to one completed interrogation per prisoner; no Will loss or prisoner-status change.

### Knowledge calculation policy — IMPLEMENTATION CHOICE

- Rank indices use the existing order F=0, E=1, D=2, C=3, B=4, A=5, S=6.
- For a Vassal field mission (including the Informant method), the effective observer rank is the rounded average of the Vassal's Knowledge rank and the Demon Lord's Knowledge rank. Subtract the target's Knowledge rank to obtain the Knowledge advantage.
- Field report depth is `clamp(1 + knowledgeAdvantage + floor(durationDays / 5), 1, 5)`.
- For prisoner interrogation, Knowledge advantage is the Demon Lord's Knowledge rank minus the prisoner's Knowledge rank; depth is `clamp(1 + knowledgeAdvantage, 1, 5)`.
- Confidence is derived from the same advantage: `clamp(50 + knowledgeAdvantage * 7 + floor(durationDays / 2), 20, 95)` for field operations and `clamp(50 + knowledgeAdvantage * 7, 20, 95)` for interrogation.
- Target Knowledge sources: country government head; party average member Knowledge; guild average affiliated-member Knowledge; dungeon's recorded owner/target Knowledge metadata; wider-world average of available government-head Knowledge. Use the target snapshot's rank when supplied. Missing target Knowledge defaults to F rather than inventing hidden information.
- Facts remain gated by report depth. The system must never report unvisited/unknown target details merely because the global record contains them; only include target-snapshot facts explicitly marked as discoverable at the returned depth.

### Explicit exclusions

- Do not create new Spy or Investigation methods.
- Do not add intelligence buying/selling, diplomatic intelligence treaties, personality-driven bargaining, world conquest, autonomous military raids, army deployment, or territory expansion in this task. The existing Informant field-operation method is included; the separate diplomatic intelligence-market feature remains a distinct later integration.
- Do not change Vassal recruitment rules, combat, prisoner Will, ransom, execution, or save format/version.

### Acceptance criteria

- Spy and Investigation aliases still dispatch the existing Scouting method; there are no duplicate methods.
- Rival AI can generate and execute legal intelligence actions, choosing a Vassal, method, valid target, duration, AP cost, Zenny cost, and ration purchase when required.
- Ineligible Vassals, insufficient AP/Zenny/rations, missing required equipment, or insufficient Demon Lord Knowledge never result in a mission being dispatched.
- A rival Vassal expedition becomes active, marks the Vassal away, completes after its due global turn, returns the Vassal home, and persists a report/dossier before the cohort record is saved.
- The AI can interrogate an eligible held prisoner, spends the stated AP cost exactly once, creates a report/dossier, and does not change prisoner Will or status. A prisoner cannot be interrogated repeatedly for duplicate intel.
- Field report depth rises with Vassal/Demon Lord Knowledge advantage and falls with target Knowledge; interrogation depth rises with Demon Lord Knowledge and falls with prisoner Knowledge.
- Country, dungeon, guild, party, and world target snapshots resolve the correct target Knowledge and only expose facts allowed by report depth.
- Rival Vassals, prisoners, active operations, and reports survive simulation save/load and unified-record round trips.
- Existing intelligence, prisoner, Demon Lord simulation, and configured repository regression suites pass. No save-format version change or destructive migration is introduced.


### Implemented

- `engine.js`
  - Preserved the existing Scouting, Infiltration, and Informant methods. Normalized Spy/Investigation/Investigate aliases to Scouting rather than creating duplicate mission types.
  - Added compact target snapshots to existing field operations. Report facts are gated by each fact's minimum discovery depth.
  - Added the shared Knowledge contest helper. Field observer Knowledge is the rounded average of Vassal and Demon Lord Knowledge; target Knowledge is subtracted. Depth is clamped to 1–5 and confidence uses the same advantage.
  - Added target Knowledge resolution for country government heads, parties, guild affiliates, dungeon owner/target metadata, prisoners, and world government-head averages. Unknown target rank defaults to F.
  - Added one-time prisoner interrogation for 20% of maximum per-turn AP (minimum 1). It creates a persistent report and prisoner dossier, records the interrogation flag in prisoner history, and does not reduce Will or alter prisoner status.
  - Added strategic AI candidates and execution for Vassal field operations and prisoner interrogation. AI chooses an available loyal level-10+ Vassal, existing method, target snapshot, duration, and legal resource/AP costs. Missing travel rations can be purchased using the existing five-Zenny-per-ration purchase path.
  - Added prisoner and ration loading to rival simulation hydration.
- `demon-lord-simulation.js` — passes the cohort global-turn window to action callbacks; includes persistent prisoner defaults and gives Intel Broker playstyle a preference for interrogation.
- `rival-runner.js` — injects compact target snapshots, advances each cohort's simulation clock, completes due Vassal operations, returns Vassals, and saves intelligence/prisoner/ration state with the unified Demon Lord record.
- `index.html` — builds compact snapshots for country, party, guild, dungeon, and world targets and supplies them to the rival worker or page fallback.
- `rival-worker.js` — passes the snapshots into the shared rival runner.
- `tests/intelligence-system.test.cjs` — covers Knowledge-vs-Knowledge, high target Knowledge suppression, one-time interrogation with no Will/status change, autonomous operation/Vassal/target/AP selection, ration purchasing, and save/load persistence.
- `tests/demon-lord-simulation.test.cjs` — verifies the strategic action callback receives the cohort's global-turn window.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — document the implemented workflow and Knowledge formulas.
- Cache-version query strings were updated for the changed engine, simulation, and runner scripts.

### Implementation commits

- Pre-code requirements: `918d9ccb2c6262cf3bb02d8af3e0924693bca1ee`.
- Engine dispatch, Knowledge calculations, AI actions, and interrogation: `4695fbb2475c32c25b536e128e1293126d5761b4`.
- Cohort turn context and timed operation completion: `0491cedc70a04db1b1b4910ae5d59cc81dbd5189`, `689daaa8376bef08879e16bb0af450ff03ba89b7`.
- Rival prisoner/ration persistence and shared target bridge: `aa3fd9f10ea2c39c662e58d0859d7f11d80a943f`, `9556e2a4a5f58cf808fc2c113ad075fd36585790`, `1e5ccae70c3b4a22051a5d3fdfe95f2779831f55`, `4adecf79f0d03ad98e9a8674ca899d3100a01888`.
- AI preference and regression coverage: `cae8724c9b110ac754798d58a5d00958e77432a4`, `8d724e36c11ca0078ab0420f2cc3cfae2d76402a`, `cae323a49828fdf03ba0d4d1e60bf12394ebecb7`, `7216b67da5d7acf51721962f80bf569ab6acf654`, `fe325527d9df94d2827850f5350d45ddec8b9ae6`.
- Cache version updates: `0fa3c2e0afdc3aeedc5726a82f0feeba0d7df831`, `5bc87d7c8d3579973ff161eba3683cb8d80b2617`, `1457407ee3d4097cbc15483e993f6c66af0071fe`.
- Documentation: `f42e83fc9a69a72d0253c200f724a73458ad8439`, `07c41b2452f5da18f47c44375b5fac72280d62fb`.

### Validation

- GitHub Actions **Tactical skill AI checks** run `51994772057` on commit `07c41b2452f5da18f47c44375b5fac72280d62fb`: **success**, **325 passed, 0 failed**.
- JavaScript syntax checks passed for engine, simulation, world, diplomacy, and supporting scripts. Embedded `index.html` and `dev.html` scripts passed syntax checks.
- GitHub Pages build and deployment run `51994771514`: **success** on the same commit.
- No save-format version change, destructive migration, or new intelligence database was introduced.

### Deferred work

- Separate intelligence buying/selling, intelligence trade, and diplomatic intelligence deals remain deferred. The existing Informant Vassal method is implemented as a field operation, not as an intelligence-market/diplomatic deal.
- No separate Spy or Investigation operation was created; those labels map to Scouting.


---

## Current task: Move the first character active skill to class level 1 and first passive to class level 10

**Status:** Implemented and CI-verified. GitHub Actions run `51923866668`: 319 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Character class-skill progression milestone adjustment.  
**Requirements source:** User instruction in this conversation.  
**Verified pre-code main commit:** `e5bb8641aa8bfdb8e3cf052bd487a96e920e1aee`.  
**Verified pre-code files:** `skill-system.js` blob `413b9ac208a0ce850a92e28c7b4dcab3ea3e5659`; `tests/class-skill-retention.test.cjs` blob `5d6612f89a5d668dc13996b9a84fbf30fc6193da`; `SYSTEMS.md` blob `c3c6654330ddbd0e5caeb4bd1007b9b83316d71e`; this specification blob `4f195015bc12229d2ecc5c90812309ff4c4a024e`.  
**Pre-code rule:** Commit and verify this specification update before editing gameplay/source code.

### Confirmed behavior — USER-SPECIFIED

1. A character's first active class skill unlocks at **class level 1**, replacing the current first active unlock at class level 10.
2. The character's first passive class skill unlocks at **class level 10**, replacing the current first passive unlock at class level 5.
3. Apply the same first-active/first-passive schedule to S-rank classes.
4. When a non-S-rank character specializes at character level 50, the new class begins at class level 1 and grants its first **active** skill immediately, not a passive. Its first passive is then granted at new-class level 10 (character level 60).
5. Preserve all later class-skill milestones and ultimate unlocks. In particular, later active unlocks remain at class levels 20, 30, and 40; S-rank later passive and active milestones remain unchanged; ultimate unlock remains character level 100.
6. Preserve previously learned skills across specialization and retain deterministic skill selection/no-duplicate behavior.

### Explicit exclusions

- Do not change creature skill pools, Veterancy skill replacements, Demon Lord XP, ordinary XP, combat skill execution, class selection, or the number/effects of skills.
- Do not change the level cap, class specialization level, or any later unlock level other than the two first-skill milestones specified above.

### Acceptance criteria

- Advancing a fresh character to class level 1 grants exactly one active skill and no passive.
- Levels 2–9 do not grant the first passive; advancing to class level 10 grants exactly one passive and does not grant an additional active skill at level 10.
- The next active skills remain at levels 20, 30, and 40.
- S-rank classes follow the same level-1 active / level-10 passive opening while retaining all later S-rank milestones.
- Specialization replaces the previous immediate new-class passive with that new class's first active at new-class level 1; new-class level 10 grants its first passive.
- Previously learned skills remain available after specialization, and repeated calls do not duplicate milestone rewards.
- Relevant progression regression tests and configured repository test suite pass; no save-format change or migration is introduced.

---


### Implementation and validation

- `skill-system.js` — moved the first active unlock to class level 1 and the first passive to class level 10 for ordinary and S-rank classes. Specialization now grants the new class's level-1 active skill immediately; the first passive follows at new-class level 10.
- Existing class skills are retained. Legacy characters who already have a skill of the corresponding kind for their current class do not receive a duplicate first-slot grant.
- `tests/class-skill-retention.test.cjs` — added regression coverage for ordinary classes, S-rank later milestones, specialization, and legacy-save duplicate prevention.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — updated the documented progression rules.
- Commits: requirements-first specification `2b55c2441fb2b63b5dbfa054bf491c91c40c5ad7`; code `bcac36f0da92485251bbd31a881c875087890810`; regression tests `ddaa6600b2aac06801e6587cad9191037a126ee6`; system documentation `4a97a4b4691b4d881394264c9a540c589b7673de`; design decision `bcf0c56a3c55777bf72ff63421b7dcee078ff130`.
- GitHub Actions run `51923866668` on commit `bcf0c56a3c55777bf72ff63421b7dcee078ff130`: **success**, **319 passed, 0 failed**. JavaScript syntax checks and the embedded dungeon UI script syntax check passed.
- No save-format change or migration.


## Current task: Add passive Demon Lord kill XP and full trap-owner XP

**Status:** Implemented and CI-verified. GitHub Actions run #982: 315 passed, 0 failed.  
**Date:** 2026-12-26  
**Task type:** Passive Demon Lord XP for owned unit/Vassal kills, territory-sensitive percentage, and trap-owner kill XP.  
**Requirements source:** User instructions in the current conversation on 2026-12-26.  
**Verified latest main commit:** `2c074ba5219bc572368b4373a8f0403a0fbcccbf`.  
**Verified current file blobs:** `engine.js` = `0cc2fedd32be1bb629a3d23f00e6e667f94164dc`; `IMPLEMENTATION_SPEC.md` = `f58c29a28b1a55a86ae43fe53176ff94e4613e71`; `IMPLEMENTATION_LOG.md` = `8fe258f61fdd62fc4dc49d0fce4ade4dc4c5e5ce`; `DESIGN_DECISIONS.md` = `100ef27f70a082be6c02882ce9d66c6803adae5c`; `SYSTEMS.md` = `3b06afa974df5a36be1af587d5e3db7f9203357b`.  
**Pre-code rule:** Commit this specification update and verify its contents before editing any gameplay/source file.

### Confirmed behavior — USER-SPECIFIED

1. If the Demon Lord is **not participating in a calculated battle**, his own surviving ordinary units and Vassals still earn their normal allocated XP and Veterancy from their credited kills. In addition, the Demon Lord receives passive XP for each kill credited to one of his own units or Vassals:
   - **2% of that victim's normal kill XP** when the battle is on the earning Demon Lord's own territory.
   - **1% of that victim's normal kill XP** when the battle is on the world map or another person's territory.
   - This passive Demon Lord share does **not** award the Demon Lord Veterancy.
2. If the earning Demon Lord **is participating in the same battle**, do not calculate this additional 1%/2% share. The existing 60% Demon Lord battle allocation is his share instead. The existing rule that only survivors receive the battle allocation still applies.
3. A trap that kills an individual creature/adventurer awards **100% of that individual's normal kill XP to the Demon Lord who owns the trap/dungeon**. It must not credit the opposing raider as the killer or grant the trap-owner's XP to the wrong Demon Lord.
4. Trap deaths must be counted per individual killed inside a stack, not only when the entire stack is wiped. A trap that removes one member from a surviving stack still awards that one member's full kill XP to the trap owner.
5. These passive/trap XP awards must not be converted into Veterancy kill events. Normal Veterancy kill credit continues to go only to surviving battle combatants through the existing allocated-kill system.

### Integration rules — EXISTING SYSTEMS TO PRESERVE

- Keep the existing Demon Lord 60% battle share when the Lord is actually present and survives with other combatants. Do not stack passive XP on top of it for that same Lord in that same battle.
- When no Demon Lord participates, keep the existing behavior that allocates 100% of the ordinary battle kill/XP pool among eligible surviving combatants. The Lord's 1%/2% passive royalty is a separate additional XP award; it does not reduce the units'/Vassals' allocated XP and does not alter their kill credits.
- Only unit/Vassal kills belonging to the relevant Demon Lord's own state/army generate that Lord's passive share. Do not pay the player's Lord for kills made by unrelated ORDER adventurers or another Demon Lord's army.
- Use the existing per-victim `calculateKillXP()` result as the base for each 1%/2% passive share and each 100% trap award. Respect the target's normal base XP, lifetime XP, and rank multiplier. Do not apply the player's personal 10× Demon Lord kill bonus to trap kills.
- Trap XP is a full owner award, not a combatant allocation. It must be awarded exactly once per individual death, independently of who is attacking or which side the dead troop belonged to.
- Continue to use the current Demon Lord XP award path (the existing player XP function) so Demon Lord-specific level requirements are not bypassed by character XP leveling.

### Territory determination — REPOSITORY-VERIFIED / IMPLEMENTATION POLICY

- The current engine stores the Demon Lord home territory at `s.player.territory.id`. The world battle receives `battleTileId` and may receive `targetSite.tileId` and `targetSite.ownerDemonLordId`.
- The existing territory ownership ledger is `s.world.territoryLedger`; existing territory logic recognizes player/Demon-Lord ownership using `owner === "player"`, `faction === "Chaos"`, or `demonLordOwned`.
- Award the 2% rate only when the current battle location is affirmatively identified as belonging to the earning Demon Lord: exact match to the Lord's home territory ID, an owned ledger territory, or explicit `ownerDemonLordId` matching that Lord. Otherwise use 1%.
- A calculated battle with missing/unrecognized location metadata defaults to 1%, never 2%.
- Tactical combat in the current Lord-owned dungeon uses that dungeon's owner ID. Trap rooms should carry their owner Demon Lord ID when created; legacy trap records with no owner ID are interpreted as belonging to the current dungeon owner, not the invading party.
- If a foreign trap-owner ID is available, reward that owner only. Do not silently fall back to the raiding Demon Lord when the explicit owner differs.

### Implemented

- `engine.js` — territory-sensitive passive Demon Lord XP, battle-presence suppression, owner recognition for persistent units/Vassals, trap ownership metadata, per-individual trap death counting, full owner XP attribution, and a report breakdown for passive battle XP.
- `tests/world-autoresolve.test.cjs` — verified home 2%, outside 1%, Vassal credit, external-adventurer exclusion, and no passive bonus when the Lord participates.
- `tests/dungeon-traps.test.cjs` — verified full trap-owner XP, partial-stack individual deaths, explicit foreign owner routing, and owner identity for new traps.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` — documented passive royalty, territory rules, no-double-payment, and trap-owner XP.
- `IMPLEMENTATION_LOG.md` — recorded actual code, tests, commits and CI results.

### Acceptance criteria

- Passive Demon Lord XP = sum of `calculateKillXP(victim) × 0.02` for qualifying owned unit/Vassal credited kills in owned territory, or `× 0.01` elsewhere, only when that Demon Lord is absent from both sides' rosters.
- The Demon Lord receives zero passive share for a battle in which he participates; the existing 60% battle allocation remains the only battle share.
- Passive Demon Lord XP never increments his Veterancy career kill count, Veterancy XP, or stars.
- The same qualified kills still grant the allocated XP and Veterancy to surviving combatants normally; passive XP is additive.
- Foreign units/adventurers and another Demon Lord's rosters cannot create passive XP for this Demon Lord.
- Each trap-caused individual death awards exactly 100% of its normal kill XP to the trap's owner, irrespective of whether other members in that stack survive.
- Trap XP is not accidentally awarded to the raider, is never multiplied by the player's personal Demon Lord 10× kill bonus, and does not create an extra Veterancy kill event.
- No save format change or migration. Legacy traps are supported through a safe owner fallback to the current dungeon owner.

### Implementation commits and verified results

- Pre-code requirements commit: `99138ea1ba795f53899038bb6599755983487202` (readback blob `56aed279519d6cedea8c3f65486ca6a523a9c9c6`).
- Engine passive/trap XP implementation: `bc40eb6ad923c8f52ea5f5ff3b6f7a880efa38ea`; territory resolution correction: `23f859af92e5b73609394b4aad32d8e78fca52f3`; explicit foreign owner precedence correction: `996c750003affd53d9bb09b6a8924fb595fefedf`.
- Regression tests: `0c2c073f8f413e00eb55b98dd87ed1383887135b`, `f1517035897018f09473108488f3763c4a9dfaeb`, `44131f7a85b3867a3f0e10e2477cfeb322497546`, `fcf2420a0730415cfad316625afcea56abb3cf41`, `1429b75e7d762701f67bf58e67a3a5f424d4cc03`, final owner-precedence test `50af3f33964193140a8a65f690ba0dc1435f02fe`.
- GitHub Actions run **#982**: **success**, **315 passed, 0 failed**.
- GitHub Pages build **#2047**: **success** on the preceding tested integration; final owner-precedence build **#2053** was queued at time of record.
- No save-format version change or migration.

### Save/persistence constraint

No save schema/version change or destructive migration. Reuse existing XP fields and dungeon room ownership data; add owner identity to new trap records and lazily infer the current dungeon owner for legacy traps.


## Current task: Award allocated kills, Veterancy, and normal XP in calculated world battles

**Status:** Implemented and CI-verified. GitHub Actions run #966 (attempt 2): 306 passed, 0 failed. Allocation weights and survivor-side rules are explicit initial implementation choices.  
**Date:** 2026-12-26  
**Task type:** Calculated world-battle kill credit, ordinary XP progression, and persistence.  
**Requirements source:** User instructions in the current conversation on 2026-12-26.  
**Verified latest main baseline:** `bd3e39986c109ac68b16dbe1b1826315528ac527` (CI registration for dungeon-trap regressions).  
**Verified baseline file blobs:** `engine.js` = `00c725501e4037686d0290b55d139e10a0bf0163`; `tests/world-autoresolve.test.cjs` = `c66363ee5f5e25dfa1e4a3c455ce8fd8d5a5c52d`; `IMPLEMENTATION_SPEC.md` = `8f5b5be16f703babe52e69aec56d2e59a10b4a91`.  
**Pre-code rule:** Commit this specification update and verify its contents before editing any gameplay/source file.

### Confirmed behavior — USER-SPECIFIED

- When a calculated world battle resolves, enemy unit losses must generate kill credit for Veterancy and normal kill XP for the surviving combatants who fought on the opposite side.
- Reward distribution must be uneven. Stronger combatants receive a larger percentage of the kill credits and XP than weaker combatants.
- Vassals must receive a larger reward share than ordinary units of equivalent strength.
- A participating Demon Lord must receive the lion's share of the kill credits and XP.
- Rewards go only to surviving members. Dead/defeated combatants do not receive kill credit or XP.
- Normal XP must run through the existing character progression system so level-ups, SP, normal stat investments, creature evolution milestones, and class-skill progression can occur.
- Calculated world battles must remain strategic single-roll battles. Do not simulate individual tactical kills, attacks, skill use, or tactical status effects to determine which combatant personally killed which enemy.

### Allocation policy — IMPLEMENTATION CHOICES

The user specified the priority order but not numerical weights. Use the following transparent initial weights; record any later balance change as a separate decision:

1. **Demon Lord pool:** If at least one Demon Lord survives on a side receiving kill credit, allocate 60% of that side's kill count and kill-XP pool to its surviving Demon Lord combatant(s). Divide this reserved portion among multiple surviving Demon Lords by their pre-battle combat power.
2. **Other survivors:** Allocate the remaining 40% among the other survivors by pre-battle world combat power. A Vassal's weight is multiplied by 2.0 before normalizing shares; ordinary units/adventurers use 1.0.
3. **No surviving Demon Lord:** If no Demon Lord survives, allocate 100% among the surviving non-Lords using pre-battle power × the Vassal role multiplier.
4. **No other survivor group:** If only Demon Lords survive, they receive 100%; if no eligible survivor remains, that side's rewards remain unassigned.
5. **Side attribution:** Each side receives credit for the opposing side's actual unit losses, even if the recipient side ultimately loses or the result is a draw. This represents the casualties it inflicted without pretending to know which individual delivered a tactical finishing blow.
6. **Integer kills:** Kill counts are whole units. Use largest-remainder apportionment so assigned credits sum exactly to the enemy unit losses; fractional remainders must not create or destroy kills. Distribute the matching XP pool by the same normalized shares, retaining fractional XP.
7. **Strength input:** Use the existing pre-casualty `unitPower(member).power` value from the calculated battle's power breakdown. That already includes stack count, level, rank, stats, Veterancy, equipment, condition, and other current strategic power inputs. Do not calculate a second or competing strength score.
8. **Kill XP value:** For each lost individual unit, use the existing `calculateKillXP(target)` calculation (creature/base XP, lifetime XP where present, and target rank multiplier). Do not apply the tactical player's special 10× personal Demon Lord kill bonus to a shared world-battle pool.
9. **Kill Veterancy:** Give each allocated whole kill to its assigned surviving combatant through the existing Veterancy kill event, preserving victim type/rank information and shared stack-root ownership. Do not double-credit a kill.
10. **Ordinary progression:** Apply each recipient's allocated XP through `grantCharacterXP` with the appropriate existing progression type: Demon Lord, Vassal, adventurer, or allied creature stack. A stack's fragments remain one progression owner; aggregate their shares before leveling and mirror the result to sibling fragments.

### Repository-verified implementation details

- `resolveWorldRaidBattle()` currently calculates both sides' pre-battle `unitBreakdown` using `unitPower()`, determines per-side unit losses in `applySideCasualties()`, and awards only battle/objective Veterancy events after casualties.
- `applySideCasualties()` now preserves per-member casualty counts, including complete stack wipeouts, and retains a per-unit target snapshot for XP and Veterancy credit.
- `calculateKillXP()` already supplies the standard per-kill XP amount.
- `grantCharacterXP()` calls `levelUpCharacter()`; the latter grants SP, performs normal auto-investment, records creature evolution milestones, advances creature evolution, unlocks creature ultimate progression, and advances class progression when applicable.
- `recordVeterancyEvent(s, member, "kill", metadata)` increments career kill counters and applies existing Veterancy XP, stronger-opponent bonuses, and repeated-target diminishing returns.
- World-roster persistence now copies ordinary progression fields as well as combat condition and Veterancy for the player/Demon Lord, Vassals and proxies, ordinary units/stack roots and fragments, and named adventurers/government heads. Evolved creature profile and skill-unlock fields are included so the new form persists after leveling.
- Ordinary split stacks use one shared stack-root Veterancy owner. Do not create independent XP or Veterancy progression for fragments of the same stack.

### Implemented files

- `engine.js` — preserve per-member casualties; allocate kill and XP pools to surviving roster members using the policy above; call existing XP and Veterancy progression; synchronize and persist level/SP/stat/evolution/class progression; expose an auditable, compact progression-awards breakdown in the world battle report.
- `tests/world-autoresolve.test.cjs` — cover weighted allocation, the Demon Lord reserved share, Vassal premium, integer kill conservation, both-side casualty attribution, surviving-only eligibility, target-based XP, ordinary level/SP/stat progression, evolution/class progression where fixtures permit, and persistence for player/Vassal/ordinary stack/adventurer categories.
- `SYSTEMS.md` — documents calculated-battle kill/XP attribution and the initial allocation weights.
- `DESIGN_DECISIONS.md` — records the durable strategic reward-allocation rule and tactical/world boundary.
- `IMPLEMENTATION_LOG.md` — records actual code/test/doc changes, commits, CI, and any limitations.

### Integration notes

- Combat trap detection is scoped to each attacking adventurer `partyId`; the defending Demon Lord side uses its own knowledge record. One attacking party's detection does not mark the trap known to another party.
- The legacy objective-wide `raidProfile.trapChance` trigger/damage block was removed from actual trap triggering. Objective profile values do not replace individual detection or evasion rolls.
- Monster stacks retain `individualHp` after trap damage. Existing stack normalization reconciles subsequent damage/healing against those members, and split/merge operations preserve the individual HP values.
- Existing Rogue Spy reconnaissance trap reports still enter `knownTraps` and `sharedIntel`, even when the party already learned the same trap through detection or triggering.
- The combat screen exposes a Disarm action for the defending party. NPC adventurer parties automatically pause and disarm known adjacent traps using a member over two consecutive combat turns.

### Acceptance criteria

- For each side, allocated kill credits never exceed or fall short of the enemy's actual unit losses when an eligible survivor exists; otherwise credits remain explicitly unassigned.
- XP distributed plus XP unassigned equals the calculated XP pool within floating-point tolerance.
- A surviving Demon Lord receives the reserved 60% portion when at least one other category survives; Vassals have 2× weight compared with an equal-power ordinary combatant in the non-Lord pool.
- Higher pre-battle power produces higher allocation weight within the same category.
- No dead/defeated member receives XP or kill credit.
- Both sides can earn credit for casualties they inflicted, including a losing side's surviving members.
- Each credited kill updates Veterancy exactly once and contributes the correct victim category to career stats.
- Normal XP causes the existing progression engine to perform level-ups and all attached level progression; the world battle route no longer stops at Veterancy-only progression.
- XP/level/SP/stat/evolution/class progression persists correctly to the original world entities, including shared stack roots and fragments, Vassal proxies, player Demon Lord, and named adventurer records.
- No save schema/migration change; no tactical combat simulation or tactical kill ownership is introduced.

### Implementation commits and validation

- Specification-first requirements: `be3060ee3d7d97810dfd7e0ef9c45f03374e1a76` (verified readback blob `652a8a33983240694fac2952bc3fc0eadc808a8e`).
- Engine casualty allocation and XP integration: `69e6a6ffbc82a5222dc73e6561998b6753eb81b4`.
- Creature/profile progression persistence extension: `5af3b379c6acae1ce93d744e035293f91babd568`.
- World-autoresolve regression tests: `2f1d8fb8bdf63cfc9d86a6375d6a4803954590d6`; XP/evolution threshold corrections `19f109d70163ddb7cb2a1f7e3b1b60d75d10a640`; complete evolution catalogue and survivor-only tests `f8a3b98157d68788276bca9de56c9224f51efdce`.
- Final GitHub Actions validation: run **#966**, attempt **2**, **success**; configured Node suite **306 passed, 0 failed**. All five new world-autoresolve award/progression tests passed.
- GitHub Pages build on feature/test commit `f8a3b98157d68788276bca9de56c9224f51efdce` completed successfully.
- No save-format version change, migration or destructive save rewrite.

### Save/persistence constraint

Preserve existing save compatibility. Reuse existing progression fields and current persistence paths; do not add a save-format version or migration. If implementation proves a save-format change necessary, stop before making that change and request approval.


## Current task: Implement dungeon trap detection, disarming, and triggering

**Status:** Implemented and CI-verified. GitHub Actions run `51920013125`: 301 passed, 0 failed.
**Task type:** Dungeon trap detection, movement interruption, disarming, per-member evasion damage, and party-specific trap memory.
**Requirements source:** User instructions in the current conversation on 2026-12-25, including explicit delegation of the missing percentages and stealth-type classification to the implementation.
**Verified pre-code main baseline:** `fecfd85002c824cf400f0ab3c0ddebbe6739a92a`.
**Verified engine baseline blob:** `a6ed1d9850ee86133b7fad4a6165501e6b3612d9`.
**Pre-code rule:** This specification update must be committed and read back before any gameplay/source-code edits.

### Confirmed behavior — USER-SPECIFIED

- Base detection chance is 10% per character.
- Preserve the user-provided rank chances exactly: B = 65%, A = 75%, S = 90%.
- Detection is attempted on every eligible turn while a party member is one orthogonal tile away from an active trap.
- Detection blocks further movement toward/through that trap and takes priority over continuing the route.
- Disarming takes two combat turns and consumes all of the disarming actor's available BP on each turn.
- Successful disarming converts that trap tile into a regular corridor.
- On entering an undetected trap, roll evasion independently for every individual creature/person in the affected stack. Each failed evasion loses 33% of that individual's maximum HP; successful evasion takes no trap damage.
- Triggering does not consume, deactivate, or remove the trap.
- Once a member detects or triggers a trap, that trap location becomes known to that member's party only. Knowledge must not leak to unrelated parties.
- Detection is conditional: first check whether an active, unknown trap is actually adjacent. Do not run rank/stealth probability calculations or random rolls on turns where no eligible trap is adjacent.

### Final detection probabilities — IMPLEMENTATION BALANCE CHOICE AUTHORIZED BY USER

The rank table uses the requested 10% as the F-rank/default baseline, retains the exact B/A/S values above, provides gradual progression through the lower ranks, and uses diminishing increases above S:

| Rank | Detection chance |
|---|---:|
| F | 10% |
| E | 20% |
| D | 30% |
| C | 45% |
| B | 65% |
| A | 75% |
| S | 90% |
| S+ | 93% |
| SS | 95% |
| SSR | 97% |
| SSS | 99% |

The chance is the individual's rank chance plus at most one applicable stealth bonus, capped at 99%:

- **+15 percentage points — dedicated stealth specialists:** class/role identities matching Rogue, Assassin, Thief, Ninja, Shadow, Stalker, Infiltrator, or Spy (including equivalent normalized class identifiers).
- **+10 percentage points — scouts and rangers:** class/role identities matching Scout or Ranger, unless a stronger specialist match applies.
- **+15 percentage points — sneaky monster types:** Imp/Cinder Imp, Rat, Bat, Goblin, Kobold, and Dark Elf identities; also any monster-catalogue definition whose tactical stealth and ambush preferences are both at least 55, or whose listed skills explicitly indicate stealth, ambush, burrowing, concealment, smoke, shadow movement, or mist-form behavior.
- Bonuses do not stack. Apply the strongest single matching bonus. The cap is 99%.

This deliberately includes more than the two examples the user gave. It uses the character's actual class/role identity and the creature catalogue's type, skills, and tactical profile rather than granting a bonus to every fast or ranged unit.

### Independent party detection and knowledge rule — USER-SPECIFIED

- Every eligible member rolls separately using their own rank and stealth modifier. A party does not make one combined roll and does not receive an increased party-wide percentage.
- A successful individual roll reveals that trap to that member's party. The remaining members' probabilities are not added to the successful member's probability.
- For a stack whose `count` represents multiple creatures, perform one independent roll per living creature; a multi-creature stack must not collapse into one roll.
- Once the party knows a trap location, stop making detection rolls for that party/trap pair. A different party still makes its own independent checks.
- Triggering a known trap remains possible if the party actually enters it; knowledge does not deactivate the trap.

### Initial main inspection before source edits — 2026-12-25

- The `main` branch head immediately before source work was read directly from GitHub: `fecfd85002c824cf400f0ab3c0ddebbe6739a92a`, commit message "Record world autoresolve progression design boundary".
- Current `engine.js` blob: `a6ed1d9850ee86133b7fad4a6165501e6b3612d9`.
- `ROOM_CATALOG` defines `trap_corridor_horizontal` and `trap_corridor_vertical` as active hostile trap rooms, with corridor orientation rules enforced by `movementTileRule`.
- Out-of-combat movement entry points are `moveUnitOnMap` and `moveUnitPartyOnMap`; the latter gathers active units sharing a tile and moves them as a party. Neither currently checks for adjacent traps.
- Invading-party combat initializes a `partyState` with `discoveries`, `trapsAttempted`, and `trapsTriggered`. Existing raid room discovery triggers a single objective-level `raidProfile.trapChance` roll when the first member enters a trap and damages only that entrant for 15% max HP. Replace that behavior with the requested character/creature detection and individual evasion system. Do not reuse `raidObjectiveProfile` as the new detection chance.
- Trap reporting already interprets `trapsAttempted` and known-trap reports as party knowledge. Preserve compatibility while adding persistent, party-isolated detection/disarm records.
- `combatAttributes(unit).evasion` is the existing individual evasion calculation and incorporates Body, size, wounds, localized injuries, perception penalties, pain, and status effects.
- `RANK_INDEX` already supports F, E, D, C, B, A, S, S+, SS, SSR, and SSS.
- The monster catalogue is loaded into `window.GameMonsterCatalog`; the current ordinary unit base catalogue contains Rat, Bat, Goblin, Kobold, and Dark Elf profiles, while the race monster catalogue adds 132 race-specific units including Cinder Imp and other ambush/stealth archetypes. Creature playstyle templates and explicit skill lists are available for classification.
- Current CI workflow `.github/workflows/tactical-skill-ai.yml` contains an explicit list of Node test files and will need the new trap suite added.
- Existing saves use additive JSON state; do not change save format version or introduce migration.

### Planned implementation files

- `engine.js`: lazy adjacency checks, rank/stealth detection, per-member/per-creature rolls, world/combat movement integration, two-turn manual and AI disarming, corridor conversion, individual evasion/damage, individual HP persistence for monster stacks, and party-specific knowledge. Existing Rogue Spy intelligence sharing is preserved.
- `tests/dungeon-traps.test.cjs`: rank/stealth chances, independent member and stack-count rolls, lazy adjacency checks, movement blocking, two-turn BP spend, corridor conversion, individual HP damage, stack split/merge continuity, trap persistence, and party-knowledge isolation.
- `SYSTEMS.md`: document the final probabilities, stealth categories, independent-roll rule, disarming, triggering and persistence.
- `.github/workflows/tactical-skill-ai.yml`: includes the dedicated trap suite in the configured Node regression run.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: track implementation and validation evidence.

### Acceptance criteria

- The rank table and stealth bonuses above are implemented exactly and deterministically, with no additive stacking of multiple stealth labels.
- Each member/creature has its own independent detection roll and its own evasion roll; a count-N creature stack produces N rolls.
- No detection chance calculation or random roll occurs if there is no active, unknown trap orthogonally adjacent to the party.
- Adjacent unknown traps are checked every eligible turn until a member detects them; detection stops that party's progression toward the trap and the route resumes only after the party handles or bypasses it.
- A disarm action consumes the actor's full BP on each of exactly two combat turns and converts only the selected trap tile to a normal corridor after the second turn.
- An entered trap remains active and applies 33% max-HP damage to each individual who fails their evasion roll, with individual HP/count state kept consistent.
- Knowledge persists for the discovering party and never leaks to other parties. A different party can still discover or trigger the active trap.
- Existing saves remain compatible; no format-version change or migration.
- Relevant dedicated tests, the configured Node regression suite, and JavaScript syntax checks pass.

---

# Implementation Specification

## Purpose

This file is the authoritative, exact specification for the currently active implementation task. It must describe requirements from explicit user instructions and verified repository behavior. It is not a place to turn incomplete summaries or guesses into requirements.

When a task is completed, record its result in `IMPLEMENTATION_LOG.md`. Preserve durable cross-feature rules in `DESIGN_DECISIONS.md`.

## Completed task: Apply world Veterancy power to every combatant with earned stars

**Status:** Implemented and CI-verified on 2026-12-26. Updated engine commit `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`; full suite rerun #937 passed.  
**Task type:** Follow-up correction to world autoresolve Veterancy power eligibility.  
**Authorized by:** User clarification in this conversation on 2026-12-26: ordinary creature stacks and regular units must also receive the same Veterancy power calculation when they have earned Veterancy, just as Vassals and Demon Lords do.  
**Verified baseline:** Latest `main` commit inspected: `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`.  
**Previous implementation:** `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`, with all current docs and regression checks subsequently committed.  
**Specification gate:** This follow-up section is committed and read back before source-code edits.

### Confirmed requirements — USER-SPECIFIED

1. **Universal earned-star power eligibility.** Every combatant represented in world autoresolve receives the same Veterancy percentage multiplier when they have actually earned one or more Veterancy stars. This includes ordinary monster stacks, split stack fragments, regular units/adventurers, Vassals, and the Demon Lord when present.
2. **No category-based exclusion.** Do not restrict the strategic Veterancy multiplier to Vassals/Demon Lords. Unit identity, role, or roster category must not change the curve.
3. **Use actual progression.** A combatant with zero earned stars receives a neutral multiplier of 1. A combatant receives a bonus only from its actual Veterancy star count, not merely because it has a Veterancy record, a level, a rank, or a nonzero legacy Veterancy XP field that has not crossed a star threshold.
4. **Same multiplier for everyone.** Reuse the exact existing world-power curve already used for Vassals/Demon Lords: `1 + min(1.4, log1p(stars) * 0.42)`, with the same 0–10 star clamp and no new balance coefficients.
5. **Preserve shared stack progression.** A stack root owns the single Veterancy record; its split fragments mirror that same record. Do not create independent Veterancy records or duplicate XP merely to make fragments eligible for world power.
6. **Preserve all earlier integration boundaries.** No flat attribute bonus for stars; actual stat ranks/investment still affect all unit types separately; world autoresolve remains a strategic single-roll estimate and does not execute individual skills, passives, learned behavior, tactical buffs, healing, control or debuffs.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected the current `main` baseline `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`:

- `isVeterancyEligible` in `engine.js` already recognizes player/Demon Lord, named adventurers, regular adventurers, Vassals, and creature units via `unitKey`, `stackRootId`, or an existing record.
- `summonUnit` initializes creature stack Veterancy via `applyVeterancyState`, which calls `ensureVeterancyRecord`. Regular creature stacks therefore already have a persistent zero-star record before earning stars.
- `recordVeterancyEvent` already awards battle/kill/objective Veterancy XP to regular units and adventurer combatants. For ordinary split stacks it resolves the stack root as the owner and mirrors the root record/state to the fragments.
- `resolveWorldRaidBattle` already calls `recordVeterancyEvent` for both sides' battle participants and winning-side objectives. This means normal creature units and adventurer units already accumulate world-battle Veterancy.
- The previous implementation's only exclusion is the local world-calculator guard: `veterancyScore(member)` returns zero unless the member is a Demon Lord or Vassal. The existing multiplier formula itself is already correct.
- `persistRoster` copies Veterancy fields/records to persistent player, Vassal, unit, and named-adventurer owners. No separate tracker or save migration is needed.
- Relevant regression coverage exists in `tests/world-autoresolve.test.cjs` and `tests/veterancy.test.cjs`; the latter already covers stack-root record sharing and world battle Veterancy participation.

### Implementation requirements

- Remove the Demon-Lord/Vassal category check from `veterancyScore`.
- Read earned stars from the canonical `veterancyRecord.stars`, falling back to mirrored `veterancyStars` / `veterancyLevel` only when the canonical count is unavailable.
- Clamp the earned star count to 0–10. Apply the existing multiplier to any member with stars greater than zero; zero stars must produce exactly 1.
- Change the power breakdown's `veterancyEligible` field to accurately indicate whether that combatant has earned at least one star, rather than whether it belongs to a privileged category. Preserve the star count and multiplier fields.
- Leave Veterancy XP generation, root ownership, fragment mirroring, and existing persistence flows unchanged unless a regression test exposes an actual tracking gap.
- Update tests to prove ordinary monster stacks and regular adventurers with the same star count receive exactly the same multiplier as Vassals/Demon Lords. Retain zero-star neutrality and the exact curve test.
- Add/extend a regression that proves an ordinary summoned stack earns/persists world-battle Veterancy through its root record and remains shared with fragments after world battle participation.
- Update `SYSTEMS.md`, this specification, `IMPLEMENTATION_LOG.md`, and durable rules in `DESIGN_DECISIONS.md` to remove the category restriction.

### Planned files

- `engine.js`: universalize only the world power calculation's star eligibility check.
- `tests/world-autoresolve.test.cjs`: test equal star multipliers across ordinary stacks, adventurers, Vassals and Demon Lords; test zero stars remain neutral.
- `tests/veterancy.test.cjs`: verify ordinary stack and fragment records already earn and share Veterancy from world battle participation.
- `SYSTEMS.md`: describe earned-star world power as universal for all combatant categories.
- `DESIGN_DECISIONS.md`: replace the prior Vassal/Demon-Lord-only rule with universal earned-star applicability.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: record follow-up scope and results.

### Acceptance criteria

- A regular creature stack with 1, 3, or 10 earned stars receives the exact same Veterancy multiplier as a Vassal or Demon Lord with the same star count.
- A regular adventurer/other combatant with the same star count also receives that exact same multiplier.
- All zero-star combatants receive multiplier 1, even if a Veterancy record exists.
- An ordinary creature stack earns world-battle Veterancy on its shared root record; fragments continue to mirror the same stars/history with no duplicate XP.
- Existing Vassal and Demon Lord results remain unchanged.
- No flat attribute bonuses, tactical skill execution, passive simulation, learned-behavior simulation, or other combat-power coefficients are added.
- The previous full configured Node suite continues to pass.
- No save-format version change, migration, or destructive persistence rewrite is introduced.

### Save/persistence constraint

This is a calculation-eligibility correction. Reuse the existing Veterancy records, stars, root ownership and fragment mirrors. No new persistent fields, save-format version change, migration, or destructive persistence change is needed.

### Implementation progress — 2026-12-26

**Status:** Complete. The world power category restriction was removed; existing ordinary-stack/adventurer Veterancy tracking was verified and preserved.

#### Implemented

- `engine.js`
  - Removed the Vassal/Demon-Lord-only condition from world `veterancyScore`.
  - Every world-battle combatant now reads the same canonical `veterancyRecord.stars`, with existing mirrored star/level fallbacks, clamped to 0–10.
  - `veterancyEligible` in the power breakdown now means the combatant has earned at least one star; zero-star members remain neutral with multiplier 1.
  - The existing logarithmic/capped multiplier remains unchanged.
- Confirmed ordinary creature progression was already tracked:
  - `summonUnit` initializes creature Veterancy records.
  - `recordVeterancyEvent` awards ordinary units battle/kill/objective XP and resolves split-stack fragments to the shared root owner.
  - `resolveWorldRaidBattle` records both sides' battle participation and winner objectives.
  - Existing root/fragment synchronization and roster persistence were retained; no duplicate tracking system was added.
- `tests/world-autoresolve.test.cjs`
  - Replaced the old Vassal/Demon-Lord-only assertion with equal-star tests for ordinary creature stacks, ordinary units, adventurers, Vassals and Demon Lords.
  - Added zero-star neutrality coverage.
  - Added three world-battle participation cycles proving ordinary split-stack root Veterancy XP/stars persist and mirror to its fragment; the same earned stars are then used by world power.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`
  - Updated world Veterancy from category-restricted to universal earned-star eligibility.

#### Key commits

- Follow-up specification-first task record: `f2c6684eb33f2f790e168c90f2042abebc8fc732`.
- Engine universal eligibility: `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`.
- Universal-calculation and shared-stack regression tests: `760472b11a3e866a7918875ecaf14130de21c2ac`.
- System documentation: `3c3b6de253750312fba86b170f67f581a7e6ff1a`.
- Durable design decision: `2764f6dbbf444470263a4e2cb304c05488104926`.

#### Validation

- GitHub Actions run **#937**, rerun of the test commit `760472b11a3e866a7918875ecaf14130de21c2ac`: **success**.
- JavaScript source/inline syntax checks: passed.
- Configured Node regression suite: **291 passed, 0 failed**.
- No save-format version change, migration, or destructive persistence change.

## Completed task: Integrate Veterancy and actual stat investment into world auto-battle power

**Status:** Implemented and CI-verified on 2026-12-25; final integration commit `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75` passed GitHub Actions run #922.  
**Task type:** World autoresolve power calculation, Veterancy integration, attribute investment integration, and Vassal combat-proxy data continuity.  
**Authorized by:** The user's explicit integration-fix instructions in this conversation on 2026-12-25.  
**Verified baseline:** Latest `main` commit inspected: `0460912f2ae671e68f1f29c8b1bc90f91e218a67`.  
**Requirements source:** The user's message in this conversation.  
**Specification gate:** This section must be committed and read back before any gameplay/source-code edits.

### Confirmed requirements — USER-SPECIFIED

1. **No flat attribute bonus for Veterancy stars.** Retain the existing design in which stars do not directly add attributes or passive perks.
2. **World auto-battle Veterancy power.** World autoresolve must include a percentage combat-power increase representing earned Veterancy improvements instead of ignoring them.
3. **Scope of the Veterancy approximation.** Apply the special Veterancy power multiplier only to Vassals and a Demon Lord when that Demon Lord is actually present in the resolved battle. Ordinary creature stacks and regular units do not receive this special individual Veterancy multiplier.
4. **No detailed tactical simulation.** World autoresolve remains a single strategic power calculation and roll. It must not execute or separately calculate individual active-skill actions, Veteran skill effects, passive modifiers, learned-behavior decisions, tactical buffs, healing, control, or debuffs. Their complex in-battle execution remains out of scope. The Veterancy percentage is the aggregate strategic representation for the special Vassal/Demon Lord cases above.
5. **Actual stat investments affect all combatant types.** Include actual stat ranks and currently invested/partial stat-point values in world power for ordinary units/creature stacks, Vassals, and Demon Lords. A higher-level creature that has earned more SP or crossed stat-rank thresholds must not calculate identically to an otherwise equivalent lower-level creature solely because its count and base creature key match.
6. Preserve the existing base creature strength, count, level, overall-rank, equipment, HP, injury, party-composition, leadership, morale, terrain, home-court, and lair-trap calculations except where change is required to integrate the confirmed additions without double-counting.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected at `main` commit `0460912f2ae671e68f1f29c8b1bc90f91e218a67`:

- `engine.js` owns `resolveWorldRaidBattle` and its local `unitPower` calculation (approximately lines 8552–8740).
- `unitPower` currently defines `veterancyScore(member){return 0;}`. Its existing `veterancyMultiplier` is therefore always 1, even though a logarithmic/capped multiplier is already present.
- `SYSTEMS.md` describes Veterancy as a world-power quality factor, but the implementation does not supply a score.
- `ensureVeterancyRecord` stores canonical earned stars at `member.veterancyRecord.stars`; `applyVeterancyState` mirrors them to `member.veterancyStars` and `member.veterancyLevel`. Stars are limited to ten.
- The existing multiplier is `1 + min(1.4, log1p(score) * 0.42)`. Reuse this existing tunable curve, feeding it earned star count for eligible Vassals/Demon Lords; do not invent a second multiplier or grant flat attributes. It yields approximately +29.1% at one star and +100.6% at ten stars.
- `combatStatRank`, `combatStatPoints`, `demonLordStatRankMultiplier`, and `characterRankMultiplier` are existing canonical helpers. `combatStatValue` combines stat-rank, overall-rank and partial point investment (`1 + points * 0.003`).
- The resolver already has a separate overall-rank multiplier. A new stat contribution must normalize attribute-rank factors against the member's overall-rank factor rather than multiplying the same overall-rank factor a second time.
- `combatStatPoints` reads `statInvestment` and legacy pools but does not explicitly fall back to `statProgress`; `statProgress` is maintained alongside `statInvestment` and must not be missed in legacy/proxy records.
- Character level-ups grant SP and call `autoInvestCharacterSP`; creature stacks automatically invest in their strongest uncapped combat attribute. Their `statRanks`, `statInvestment`, and `statProgress` are relevant world-power inputs.
- Demon Lord stat ranks and investment are stored on the player profile and resolved by the existing combat stat helpers.
- Vassal stat ranks, investment and progress are stored on the Vassal profile and copied into the combat proxy by `vassalUnitFor`. The proxy currently does not copy the Vassal's `veterancyRecord`, `veterancyStars`, or equivalent star-state fields.
- `vassalCombatStats` derives base HP/damage from race, level and rank. The new world stat multiplier must use persisted stat data directly and must not replace this existing baseline calculation.
- Relevant tests are `tests/world-autoresolve.test.cjs`, `tests/veterancy.test.cjs`, `tests/vassal-stack.test.cjs`, and the full Node test list in `.github/workflows/tactical-skill-ai.yml`.

### Implementation rules and calculation specification

#### 1. Aggregate Veterancy multiplier

- Read canonical stars from `veterancyRecord.stars`, falling back to mirrored star fields when appropriate.
- Apply it only to a Vassal (including its combat proxy) or a Demon Lord. A regular monster stack/adventurer receives a Veterancy multiplier of exactly 1, regardless of star metadata.
- For eligible members, pass the clamped 0–10 star count to the existing logarithmic multiplier curve. Record star count, eligibility and multiplier in the unit power breakdown.
- Do not execute or inspect individual Veteran skills, passive modifiers or behavior preferences to simulate tactical effects. Do not add skill slots or modify active/passive skills in this task.

#### 2. Attribute rank and investment multiplier

- Evaluate Body, Power, Magic, Mana and Knowledge.
- For every attribute with actual rank and/or investment data, combine its attribute-rank multiplier with the current partial SP investment multiplier (`1 + points * 0.003`).
- Normalize each attribute result against the member's overall-rank attribute multiplier, because overall rank is already represented separately in world autoresolve. This avoids multiplying overall rank twice.
- Aggregate available attribute results as an arithmetic mean, using only attributes for which actual stat data exists. If a combatant has no usable stat-rank or investment data, its stat-investment multiplier must be neutral (1).
- Apply the resulting multiplier to individual member power for every member type. Include contributing attributes, ranks, invested points and the final stat multiplier in the breakdown.
- Support `statInvestment` and `statProgress` without double-counting; use one as a safe fallback when the other is absent. Preserve existing legacy aliases.
- Use existing rank multipliers and SP scaling. Do not introduce new rank thresholds or level-up SP awards.

#### 3. Vassal profile continuity

- Ensure canonical Vassal Veterancy record/star count and required derived fields are available on its combat proxy.
- Keep current stat ranks, partial investment/progress and equipment available to world power calculation.
- Ensure the proxy and persistent Vassal profile remain consistent when Veterancy is updated through a world battle. Do not award duplicate XP or create divergent owner records.
- Preserve current Vassal race/level/rank base HP and damage derivation.

### Planned implementation files

- `engine.js`: add stat-investment contribution to world member power; replace the Veterancy score stub with Vassal/Demon-Lord-only star scoring; include auditable breakdown values; support partial stat progress; preserve Vassal Veterancy data between profile and proxy.
- `tests/world-autoresolve.test.cjs`: replace the obsolete expectation that Veterancy power is always 1; cover eligible/ineligible Veterancy, stat-rank and partial-investment power, and equivalent stacks with different progression.
- `tests/veterancy.test.cjs`: verify no-flat-attribute behavior and star count as the strategic Veterancy input rather than an attribute bonus.
- `tests/vassal-stack.test.cjs`: verify proxy/profile Veterancy and stat fields remain synchronized without duplicate progression.
- `SYSTEMS.md`: document implemented world-power formulas, eligible Veterancy cases, stat-investment coverage and tactical-simulation exclusions.
- `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md`: maintain task record and completion evidence.
- Inspect `world-raid-scheduler.js` for any additional persistence handoff needed; change it only if tests demonstrate that the scheduler drops required progression fields.

### Acceptance criteria

- A Vassal or participating Demon Lord receives a Veterancy power multiplier based on earned stars using the existing curve; a ten-star eligible character receives the calculated percentage increase.
- Regular unit stacks/adventurers receive no special Veterancy multiplier, even if test data contains Veterancy metadata.
- Ordinary units, Vassals and Demon Lords with actual stat-rank or SP-investment differences receive different world power at the same count and otherwise-identical baselines.
- Higher partial investment increases calculated power; crossing a stat-rank threshold changes the stat contribution; overall rank is not counted twice.
- Five level-10 Slimes with their actual level-earned stat investments/rank-ups calculate stronger than an otherwise-equivalent five level-5 Slime stack.
- Missing stat data is neutral and creates no rank bonus from defaults.
- Vassal proxies retain actual Veterancy and stat progression; battle progression is not duplicated or lost.
- Existing tactical Veterancy behavior, skill replacement gates, passive modifiers and the no-flat-attribute-star rule remain unchanged.
- Existing world autoresolve behavior (single roll, no tactical clock advancement, existing casualty and condition persistence) remains intact.
- No save-format version change, migration or destructive persistence rewrite. New mirrored fields are additive and old saves without them remain valid.
- The full configured Node regression suite and syntax checks pass.

### Implementation progress — 2026-12-25

**Status:** Complete. Final code commit `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`; final configured validation run #922 succeeded.

#### Implemented

- `engine.js`
  - Replaced the world autoresolver's zero Veterancy score with earned star count for Vassals and Demon Lords actually present in the combat roster; retained the existing logarithmic/capped percentage curve.
  - Kept ordinary monster stacks and regular adventurers at a Veterancy multiplier of exactly 1, even when they carry Veterancy metadata.
  - Added a world-only average stat-power factor from actual Body, Power, Magic, Mana and Knowledge rank/investment values, normalized against the stat helper's overall-rank component to avoid double counting the overall-rank multiplier already present in world power.
  - Read both `statInvestment` and `statProgress` safely for world power, choosing the higher non-negative partial value where legacy/proxy fields disagree. This avoids losing remainder points after a rank advancement and avoids changing the shared tactical stat helper.
  - Added per-member Veterancy eligibility/star/multiplier and per-attribute rank/partial-SP detail to the battle power breakdown.
  - Copied Vassal Veterancy state to its combat proxy, hydrated it on load, routed Vassal world-battle Veterancy awards through the persistent Vassal record, mirrored the result to the proxy, and persisted it back to both records.
  - Preserved the existing Vassal race/level/rank base combat calculation and the world resolver's single power roll.
- `tests/world-autoresolve.test.cjs`
  - Added coverage for eligible/ineligible Veterancy, ten-star curve, actual stat ranks, partial investment and progress-only/stale-field cases, all combatant categories, and five level-10 Slimes outperforming an otherwise comparable level-5 stack.
  - Retained and updated the neutral behavior assertion for combatants without stat data.
- `tests/vassal-stack.test.cjs`
  - Added save/load proxy coverage for Vassal Veterancy/stat data and verified battle XP updates the persistent Vassal and proxy once.
- `SYSTEMS.md`
  - Documented the strategic power formula, special Veterancy eligibility, stat investment for all combatants, and the tactical effects deliberately not simulated.
- `world-raid-scheduler.js` required no changes; inspection confirmed the resolver's roster persistence path updates the persistent Vassal record.

#### Key commits

- Task specification, written and verified before source changes: `3cd85577698ff5cb6b6c96d08407a8d5f67be924`.
- Engine world-power and Vassal integration: `dfa3e3e6cd87264bf6b9832958bb6b2c73535c86`.
- World autoresolve regression tests: `f85a76206d3bfbf130eb41f7f2f72b76a993f771`.
- Vassal proxy persistence regression and fixture correction: `c69c5a1ce0647e746ae179999d148cca3a6a1046`, `7a8783f4127f63e83e989094797326d758517149`.
- World stat-progress fallback tests: `ca456a08e245bf2391415a89376a4cb1fc77a56f`, `e92dd3d8feb725d173dbfc56968d9dd037e0f7d6`.
- Final world-only stat reconciliation refinement: `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`.

#### Validation

- GitHub Actions run **#922** on `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`: **success**.
- `node --check` for JavaScript source and inline `index.html` scripts: passed.
- Inline `dev.html` JavaScript syntax check: passed.
- Configured Node regression suite: **290 passed, 0 failed**.
- Existing `tests/veterancy.test.cjs` no-flat-attribute / no-passive-bonus regression remained passing.
- No save-format version change, migration or destructive persistence change was made.

### Save/persistence constraint

Preserve existing saves. Use existing Veterancy/stat fields and additive proxy fields only. Do not change the save format version, migrate or rewrite saves, or make destructive persistence changes.

## Completed task: Replace dungeon tile art/catalog and assign tilesets by territory terrain

**Status:** Core tile catalog/artwork implementation and all terrain mappings supported by uploaded atlas assets are committed and CI-verified; the dedicated Hills atlas remains outstanding because the repository does not contain that asset.  
**Task type:** Dungeon tile catalog, room placement, terrain-to-tileset selection, and tile-art rendering.  
**Authorized by:** The original dungeon atlas instructions and the user's explicit terrain mapping update in this conversation on 2026-12-25.  
**Verified baseline for this follow-up:** Latest `main` commit inspected: `0d59538fd9ace421020586c358c8aa2829b35092`.  
**Requirements source:** The user's terrain/theme table and follow-up terrain instructions in this conversation.

### Confirmed requirements — USER-SPECIFIED

#### 1. Allowed dungeon tile/room types

Only the following tile types are to exist in the active dungeon tile/room catalog and placement UI. Any other tile/room type not in this list must be removed from active gameplay/placement because it has no icon in the uploaded art.

| Game tile / template | Atlas icon column |
|---|---|
| Horizontal corridor (`corridor_horizontal`) | `corridor_h` |
| Vertical corridor (`corridor_vertical`) | `corridor_v` |
| Empty space (base floor cell, `empty`) | `empty` |
| Empty chamber (`chamber`) | `chamber` |
| Throne Room (`throne_room`) | `throne` |
| Entrance marker | `entrance` |
| Core marker / Core Room | `core` |
| Horizontal trap corridor (`trap_corridor_horizontal`) | `trap_h` |
| Vertical trap corridor (`trap_corridor_vertical`) | `trap_v` |
| Wall (`wall`) | `wall` |
| Treasure Chest (`chest`) | `chest` |
| Safe Room (`safe_room`) | `safe` |
| Breeding Chamber (`breeding_chamber`) | `breeding` |
| Vault / Treasury (`vault`) | `vault` |
| Barracks (`barracks`) | `barracks` |
| Armory (`armory`) | `armory` |
| Prison Cells (retain the existing `prison_cell` template key for prisoner-system integration) | `prison` |
| Monster Den (`monster_den`) | `den` |

The user explicitly added **Wall** in a follow-up correction; it is included in the allowed list.

The atlas distinguishes the base **empty space** tile from a placed **empty chamber** room. Entrance and Core are existing floor markers rather than ordinary placeable room templates; preserve those roles while binding their visuals to the matching atlas columns.

#### 2. New room costs

The following six room types must each have **1 AP cost and 1 DP cost** for now:
- Breeding Chamber
- Vault / Treasury
- Barracks
- Armory
- Prison Cells
- Monster Den

This includes changing the existing Prison Cell and Monster Den costs to AP = 1 and DP = 1. Keep the existing `prison_cell` key so current prisoner capacity/custody logic continues to identify the room. Do not change costs for the other retained tile types unless required by a separately approved decision.

#### 3. Remove unsupported tile types

Remove all non-listed room/tile definitions from the active catalog and placement UI, and audit automated dungeon construction so it cannot continue generating unsupported templates. Repository inspection shows old catalog entries such as `trap_room`, `guard_room`, `secret_loot`, `mud`, `swamp`, `water`, `deep_water`, `rubble`, `rough_terrain`, `forest`, and `sand`; these are not in the approved icon list.

Where existing systems still refer to removed templates (for example rival dungeon construction, hidden-loot discovery, guard-room encounters, movement, or room reporting), update those code paths so they use only retained room types and do not silently recreate unsupported tile types. Preserve the distinct functional systems (loot, encounters, prisoner cells, safe resting, traps, corridor movement) where they can be implemented using the retained tiles. Do not create replacement tile types that are absent from the art.

#### 4. Terrain-driven tileset selection

1. The world territory's actual terrain determines the dungeon tileset automatically.
2. Remove the manual per-floor tileset selector; players should not manually override the tileset.
3. The selected dungeon tileset must be based on the starting/home territory's terrain and use the uploaded terrain atlas assets under `assets/dungeon/`.
4. A selected theme/tileset must be retained consistently for the dungeon floors and across saves; no manual selection is required.

**Complete terrain/theme and atlas-selection mappings — USER-SPECIFIED in the 2026-12-25 follow-up:**

| Territory terrain | Possible dungeon themes / atlas choices | Additional rule |
|---|---|---|
| `plains` | Forest, Abandoned Castle, Destroyed Village, Factory | Add Riverland tileset as an additional choice for Plains only. |
| `forest` | Forest, Abandoned Castle, Destroyed Village, Factory | Do not add Riverland solely because it is listed for Plains. |
| `desert` | Castle, Factory, Village, Desert | Add Desert tileset and remove Mines from the available choices. |
| `mountains` | Mines, Vampire Estate, Castle, Mountain | Add Mountain tileset. |
| `hills` | Mines, Vampire Estate, Castle, Hills | Add Hills tileset. |
| `volcano` | Volcano, Vampire Estate | Add Vampire Estate to the Volcano choices. |
| `arcane_rift` | Snowfield, Arcane Rift, Castle | Remove Mines and Village; add Arcane Rift and Castle tilesets. |
| `tundra` | Snow | Use the Snow tileset. |
| `mesa` | Mesa, Castle | Use Mesa and Castle tilesets. |
| `lakeland` | Lakeland, Town | Use Lakeland and Town tilesets. |
| `riverland` | Riverland, Castle, Town | Use Riverland, Castle, and Town tilesets. |
| `coastland` | Coastline, Town | Use Coastline and Town tilesets. |
| `ocean` | None | Ocean is not a playable terrain and must not receive a dungeon tileset or enter playable-territory dungeon generation. |

Keep terrain-to-theme eligibility separate from the atlas asset selected to render a theme. When more than one choice is listed, retain the existing deterministic per-dungeon selection policy so all floors use the same chosen atlas. A one-choice terrain uses that specified atlas.

Known asset-name bindings from the existing atlas inventory:
- Forest → `forest_all_tiles.webp`
- Abandoned Castle / Castle → `castle_all_tiles.webp`
- Destroyed Village / Village / Town → `town_all_tiles.webp`
- Factory → `factory_all_tiles.webp`
- Mines → `cave_all_tiles.webp`
- Vampire Estate → `estate_all_tiles.webp`
- Snowfield / Snow → `snow_all_tiles.webp`
- Volcano → `volcano_all_tiles.webp`
- Desert → `desert_all_tiles.webp`
- Arcane Rift → `arcane_rift_all_tiles.webp`
- Mountain → `mountain_all_tiles.webp`
- Mesa → `mesa_all_tiles.webp`
- Lakeland → `lakeland_all_tiles.webp`
- Riverland → `riverland_all_tiles.webp`
- Coastline → `coastline_all_tiles.webp`

**Repository verification required before implementation:** The prior atlas inventory contains no separately named Hills atlas. Inspect the current `assets/dungeon/` directory and all asset paths on the latest `main` before editing. Do not silently substitute Mountain or another atlas for Hills. If no Hills atlas exists, record that specific missing-asset blocker and leave only the Hills atlas binding unresolved; implement and test all other confirmed terrain mappings. Ocean must be explicitly excluded, not treated as an ordinary unmapped playable terrain.

### Follow-up repository verification — 2026-12-25

The follow-up started from latest `main` commit `0d59538fd9ace421020586c358c8aa2829b35092`; the required specification-first update was committed and verified as `37849b8d2872e04cfcf15990190deb442e3a50b9` before source edits.

- `engine.js` contains `DUNGEON_TILESET_OPTIONS` and `getDungeonTileset(state)`. Theme choice is deterministic from the world seed using the existing modulo-based selection; all floors share the selected theme.
- `dev.html` contains atlas display labels for the existing terrain atlas IDs and builds the image URL as `assets/dungeon/<theme>_all_tiles.webp`. The UI can describe the missing dedicated Hills atlas without changing tile rendering.
- The full recursive repository tree contains 488 paths and no path with “hill” in its name. `assets/dungeon/` contains the 15 atlases previously inventoried, but no `hills_all_tiles.webp`. The Hills-specific atlas choice therefore cannot safely be rendered yet.
- `terrain_data.js` encodes Plains, Forest, Desert, Mountains, Hills, Volcano, Arcane Rift, Tundra, Mesa, Lakeland, Riverland, and Coastland as playable terrain codes. Ocean exists only as a water-class descriptor in `index.html` and is not among the playable terrain codes.
- `tests/dungeon-tiles.test.cjs` already existed and was already included in `.github/workflows/tactical-skill-ai.yml`; no workflow edit or `index.html` terrain handoff change is necessary for this follow-up.
- No save fields, save version, migration, or persistence behavior need to change.


#### 5. Eight visual variants per tile

1. The new atlas images contain the listed tile-icon columns with eight numbered visual variants.
2. Whenever a floor tile is generated or a room/tile is placed, select one of the **eight** variants for that tile's icon at random.
3. Use the correct icon column for the tile type and the selected dungeon tileset.
4. Preserve the chosen visual variant for that tile while it remains placed; do not re-roll its art on each render.
5. A newly placed/re-placed room receives a new random variant. Existing saves that do not yet have a stored variant must continue to render safely without a save-format migration.

### Repository inspection findings — REPOSITORY-VERIFIED

Inspected latest `main` at `20f8c309afb8b10c8d59641bb9d53aa34562b027` and verified the following:

- `assets/dungeon/` currently contains 15 atlas files:
  - `arcane_rift_all_tiles.webp`
  - `castle_all_tiles.webp`
  - `cave_all_tiles.webp`
  - `coastline_all_tiles.webp`
  - `desert_all_tiles.webp`
  - `estate_all_tiles.webp`
  - `factory_all_tiles.webp`
  - `forest_all_tiles.webp`
  - `lakeland_all_tiles.webp`
  - `mesa_all_tiles.webp`
  - `mountain_all_tiles.webp`
  - `riverland_all_tiles.webp`
  - `snow_all_tiles.webp`
  - `town_all_tiles.webp`
  - `volcano_all_tiles.webp`
- The uploaded atlas layout visually shows the 18 icon columns in the table above and eight numbered variants. All listed atlas types share this layout.
- `dev.html` owns the dungeon screen's tile rendering and manual floor tileset control.
  - Current `TILE_SETS` exposes only eight legacy themes.
  - Current `TILE_COLUMNS` has 12 columns and omits the six newly requested room icons.
  - Current `tileArtStyle` points to legacy `assets/dungeon/<theme>.webp` files and selects among only three variants using a coordinate hash. These paths/variant assumptions do not match the new `*_all_tiles.webp` atlas files.
  - The floor UI exposes a manual `floorTileSet` selector and saves its selection in `floor.tileSet`.
  - The room placement dropdown uses `E.catalogs.rooms`, so removing old templates from `ROOM_CATALOG` removes them from the active placement list.
- `engine.js` owns `ROOM_CATALOG`, room placement/removal, floor creation, and rival dungeon construction.
  - Existing `prison_cell` currently has DP 3 / AP 20 and `monster_den` currently has DP 4 / AP 20; both must become 1 / 1.
  - The catalog contains unsupported definitions including `trap_room`, `guard_room`, `secret_loot`, and terrain pseudo-rooms.
  - Rival dungeon room selection currently includes unsupported templates and must be updated.
  - Existing logic contains room-name/template checks for guards, secret loot, chests, prisons, safe rooms, and monster dens; each affected path must be audited before deleting catalog entries.
  - Floor cells are created in `createInitialState`; floors can also be added through `addFloor`; rooms are placed through `placeRoom` and moved through `moveDungeonRoom`.
- `index.html` owns the outer world map and the selected territory's terrain.
  - `sendDungeonInit` currently passes starting territory ID/country data to the embedded dungeon screen but omits the selected territory's terrain.
  - The terrain ID is available from the selected world tile via `tileById.get(state.startTerritoryId).terrain`.
  - The dungeon engine state is included in the existing save payload, so optional per-tile variant fields can persist additively without changing the save format version.
- `terrain_data.js` lists terrain IDs including plains, forest, riverland, desert, mountains, hills, coastland, volcano, arcane_rift, tundra, lakeland, and mesa. `index.html` additionally defines ocean as a terrain type.
- `tools/make_dungeon_tiles.py` is a legacy generator for the old 12-column, three-variant `<theme>.webp` atlases; the new uploaded `*_all_tiles.webp` assets are already present. Do not overwrite the new assets with the legacy generator.
- The existing GitHub Actions workflow runs the Node test suite through an explicit `node --test` list and syntax-checks the inline scripts in `index.html` and `dev.html`.

### Planned implementation files

- `engine.js` — trim the active room catalog to the approved tile types, add the six requested room definitions/costs, update rival dungeon generation and every remaining reference to removed templates, store per-tile art variants additively, and derive the tileset from the passed starting-territory terrain using only approved theme mappings.
- `index.html` — pass the selected starting territory's terrain into dungeon initialization.
- `dev.html` — map all approved templates/markers to the 18 atlas columns, render from `assets/dungeon/<theme>_all_tiles.webp`, use all eight persisted variants, and remove manual tileset selection.
- `tests/dungeon-tiles.test.cjs` — verify the supported catalog, six room AP/DP costs, terrain-to-theme behavior, and eight-variant persistence/fallback behavior.
- `.github/workflows/tactical-skill-ai.yml` — include the new dungeon tile tests in the Node test run.
- `SYSTEMS.md` — document the approved tile catalog, territory-driven tileset selection, and eight-variant rendering behavior.

### Acceptance criteria

- Exactly the 18 approved tile/icon types are available to the game's dungeon tile rendering/room placement system; no unlisted template is placed by a player or rival AI.
- The original supported tile types render using the matching atlas icon columns, including the newly confirmed Wall tile.
- Breeding Chamber, Vault/Treasury, Barracks, Armory, Prison Cells, and Monster Den are available and each costs exactly 1 AP and 1 DP.
- Every listed playable terrain has exactly the user-approved theme/tileset choices, including the terrain-specific additions/removals; Plains and Forest are handled separately.
- Desert excludes Mines and includes Desert; Arcane Rift excludes Mines and Village and includes Arcane Rift and Castle; Volcano includes Vampire Estate.
- Tundra, Mesa, Lakeland, Riverland, and Coastland use the specified atlas choices.
- Ocean is rejected/excluded from playable terrain dungeon initialization and is not assigned a fallback tileset.
- The selected territory terrain is passed into dungeon initialization and automatically determines the tileset; no manual tileset control remains.
- Every newly generated floor tile and every newly placed/re-placed room receives a random variant index in the range 0–7; the art remains stable across subsequent renders and saves.
- Existing saves without art-variant data continue to load and render without changing save format/version.
- All unsupported legacy templates are removed from active placement and rival construction, and remaining gameplay paths no longer depend on those removed templates.
- Relevant new tests pass, existing regression tests pass, and both embedded HTML scripts pass syntax checks.

### Implementation progress — 2026-12-25

**Verified current code commits:**
- `engine.js` catalog, terrain helper, tile/room art-variant fields, and rival construction updates: `b46271350f950d47304ca5a370e6d4cc9e238704`.
- `engine.js` random art assignment on moved entrance/core markers: `4a65e30efd65cd449931ff3690dd1f7d1e93cf25`.
- `dev.html` renderer now uses the 18-column/eight-variant `*_all_tiles.webp` atlases and has no manual floor tileset selector: `5130da1e8d4fce56dc3f6c4c5f2f10833606fae0`.
- `index.html` passes the selected territory terrain into dungeon initialization: `ce6ad8c9b2bf60b61bba8d4f8d19056dd9da18e4`.
- Added `tests/dungeon-tiles.test.cjs`: `5ef6d2002cb9b9de38a64bd51d8fd9d77c86b0f4`, then corrected the old-save case to remove terrain too: `66f7700dd4d2df13995ef21ff402096d9154e1fb`.
- Added the dungeon tile test file to the Node CI command: `e27c26a1fd6023f4e0688d1c9485ca0e5f318eb1`.

**Verified automated validation:** GitHub Actions run #898 for commit `66f7700dd4d2df13995ef21ff402096d9154e1fb` completed successfully. The engine/inline world script syntax check, dungeon UI inline script syntax check, and configured Node test suite all passed.

**Current implementation notes:** The active catalog has 15 placeable room templates. Empty space, Entrance, and Core remain floor-cell types/markers, bringing the full rendered atlas coverage to the 18 approved icon columns. New and newly placed tiles store optional `artVariant` values from 0 through 7; older saves without this field render with a stable deterministic fallback. No save-format version change or save migration was made.

### Open blockers / implementation notes

- The user has now supplied the remaining terrain mappings. Verify whether a dedicated Hills atlas exists on the current branch. If absent, do not substitute another atlas; document and test the remaining Hills asset gap while completing every other terrain mapping.
- The exact policy for selecting among multiple theme options in a terrain's group is not explicitly stated. Use one automatically selected theme per dungeon, derived from the starting territory terrain and the game's world seed, consistently across all floors; record this as an implementation default unless the user directs otherwise.
- Preserve all current save formats and do not add a migration. New optional art-variant properties are additive; legacy missing variants should use a render-safe fallback without destructive rewriting.
- The prior trap-detection/disarming task remains separately specified below and is deferred; this task does not authorize changes to its unresolved balance values or implementation.


### Follow-up implementation progress — 2026-12-25

**Terrain mapping implementation commits:**
- `engine.js` complete playable-terrain choices and Ocean exclusion by omission from the map: `68f359b51250270307a513c9d3e195baf9f2adc0`.
- `tests/dungeon-tiles.test.cjs` full terrain matrix, per-choice atlas-file existence, Plains/Forest separation, Desert/Arcane Rift exclusions, Volcano Estate choice, and Ocean exclusion: `747dc5769a366a34bc8148885c3bb8bcd141c4ec`.
- `dev.html` explicit notice when a Hills dungeon lacks its dedicated atlas: `9c0adbc24565f8758319aa337fc48d7e0ca822fb`.
- `SYSTEMS.md` updated terrain/theme table and missing Hills asset note: `8118735735090f065df2bf5b1fa700772c788a8f`.

**Validation:** GitHub Actions workflow run `51915343200` for commit `8118735735090f065df2bf5b1fa700772c788a8f` completed successfully. Engine syntax, embedded `index.html` script syntax, embedded `dev.html` script syntax, and the configured Node regression suite all passed.

**Remaining limitation:** A dedicated `hills_all_tiles.webp` file is not present anywhere in the repository. Hills continues to select only the existing Mines / Vampiric Estate / Abandoned Castle atlas choices. The dungeon UI clearly identifies the missing dedicated Hills atlas; no other atlas is falsely substituted for it. Add the Hills atlas asset in a later task to enable the fourth Hills-specific option.



## Deferred task: Implement dungeon trap detection, avoidance, disarming, and triggering

**Status:** Specified; implementation has not started.  
**Task type:** Gameplay feature implementation.  
**Authorized by:** Explicit user instruction in the current conversation dated 2026-12-25.  
**Verified baseline:** Latest `main` commit inspected before this specification update: `f1f9df54cc8f8c6d35ad195f19db88da1ec85baa`.  
**Source of requirements:** The user's message beginning “OK for trap detection this is how it should be handled” in this conversation.  
**Evidence status:** The mechanics below are **USER-SPECIFIED**. Code locations, current behavior, and integration details remain to be **REPOSITORY-VERIFIED** before editing.

### Confirmed requirements — USER-SPECIFIED

#### 1. Detection chance

1. Every character has a **10% base trap-detection chance** for every turn they stand one tile away from a trap.
2. Class and character/monster identity can increase detection chance. Sneaky classes or types, with rogues and imps given as examples, should have higher chances.
3. Higher ranks should have higher detection chances.
4. An **S-rank character should almost never fall for a trap**.
5. Detection should be attempted on each eligible turn a character remains one tile away from the trap; it is not a one-time check merely for entering the adjacent tile.

**User-confirmed rank values (current conversation):**

| Rank | Detection chance |
|---|---:|
| B | 65% |
| A | 75% |
| S | 90% |

These are confirmed rank values and override any earlier assistant-proposed values. The 10% base chance for every character remains a separate user-specified rule. The user has not yet specified the exact chance adjustments for F, E, D, C, S+, SS, SSR, or SSS. Do not fill those gaps using the earlier assistant-proposed table.

The user has also not approved a numerical sneaky-class/type/personality bonus. Rogues and Imps are explicit examples of sneaky types that should receive a higher chance, but the exact bonus and any additional classifications remain to be determined from user instruction or a grounded implementation proposal.

Do not invent exact class, personality/type, or unspecified rank modifiers. Inspect the existing class, monster, rank, and probability systems and implement only confirmed values. Record unresolved values explicitly and seek user direction before choosing arbitrary balance numbers.

#### 2. Party behavior after detection

1. Once a trap is detected, the party must not move past it.
2. The party should prioritize disarming the detected trap rather than continuing movement.

#### 3. Disarming

1. A character can disarm a detected trap by spending **two combat turns**.
2. The disarming character must spend **all of their BP for those two turns**.
3. On successful disarm, convert the trap tile into a **regular corridor**.
4. Do not silently shorten the action, refund BP, or allow movement past the trap while the disarm action is in progress.

The exact existing combat-turn/BP accounting mechanism must be inspected before implementation. Preserve the user's stated total cost: two combat turns and all BP for both turns.

#### 4. Triggering an undetected trap

1. If a character walks onto a trap tile that has not been detected by that party, resolve an evasion roll against **every character on the stack**.
2. For a monster stack, resolve the roll for the **entire monster stack**.
3. Each character is checked using that character's evasion chance.
4. A character who fails the evasion roll loses **33% of their maximum HP**.
5. A character who passes the evasion roll takes **no trap damage**.

Do not replace the per-character checks with one aggregate stack roll. Do not calculate damage as a percentage of current HP; the specified amount is 33% of maximum HP.

#### 5. Trap reuse and post-trigger discovery

1. Triggering a trap does **not** disarm, consume, or remove it.
2. A triggered trap remains active and can trigger again for another stack.
3. After it has been triggered, the trap becomes detected/known to the party that triggered it, so the next stack does not unknowingly walk onto it.
4. This post-trigger discovery is separate from disarming: the tile remains a trap unless it is subsequently disarmed.



### User balance correction — 2026-12-25

The user explicitly set the trap-detection chances to **B = 65%, A = 75%, and S = 90%**. These values replace the assistant's previous suggestions of B = 70%, A = 85%, and S = 98%. The assistant's other proposed rank values and +10 percentage-point sneaky bonus were not approved and must not be treated as requirements.

### Acceptance criteria

- An eligible character receives a 10% base detection chance per turn while standing one tile from an undiscovered trap.
- Sneaky classes/types and higher ranks receive greater detection chances than the base case; S-rank characters are exceptionally unlikely to miss traps. Exact modifiers must be grounded in existing project data or approved before arbitrary values are chosen.
- A detected trap blocks further party movement and causes the party to prioritize disarming.
- Disarming consumes two combat turns and all BP available to the disarming character for those turns, then changes the trap tile to a regular corridor.
- Walking onto an undetected trap resolves a separate evasion check for every character in the moving stack, including every member of a monster stack.
- Each failed evasion check causes damage equal to 33% of that character's maximum HP; each successful check causes zero trap damage.
- Triggering does not remove or deactivate the trap.
- After triggering, the party that triggered it knows the trap location, and a subsequent stack belonging to that party will not unknowingly walk onto it.
- Existing save compatibility is preserved. No save-format change, migration, or destructive save-data rewrite is allowed without explicit user approval.
- Relevant tests cover detection probability inputs/eligibility, party movement blocking, disarm duration and BP cost, per-member evasion and damage, trap reuse, and post-trigger party knowledge.
- No gameplay implementation begins until the current implementation and relevant tests have been inspected and the specification's file/test plan is grounded in the repository.

### Repository inspection findings — REPOSITORY-VERIFIED

The following files and behaviors were inspected at the verified baseline `f1f9df54cc8f8c6d35ad195f19db88da1ec85baa`:

- **`engine.js` is the primary implementation file for dungeon and combat behavior.**
  - `ROOM_CATALOG` defines `trap_corridor_horizontal`, `trap_corridor_vertical`, and `trap_room` (approximately lines 106–125).
  - `moveUnitOnMap` and `moveUnitPartyOnMap` are out-of-combat dungeon map movement APIs (approximately lines 622–670).
  - `normalizeUnitStack` stores monster stack count, per-creature `unitMaxHp`, aggregate `hp`, and aggregate `maxHp` (approximately lines 757–775).
  - `RANK_INDEX` defines the order F, E, D, C, B, A, S, S+, SS, SSR, SSS; `rankFactor` currently scales by 12% per index step (approximately lines 1470–1477).
  - `movementTileRule` uses trap-corridor orientation metadata when enforcing corridor direction (approximately lines 2185–2199).
  - `combatAttributes(unit).evasion` already provides a per-unit evasion percentage clamped from 1 to 100 and accounts for Body stat, size, wounds, localized injuries, perception penalties, pain, and status effects (approximately lines 2206–2219). This is the existing evasion value to evaluate as the basis for trap-evasion checks.
  - `startCombat` initializes the invading party's shared `partyState`, including `discoveries`, `trapsAttempted`, and `trapsTriggered` (approximately lines 5736–5865).
  - `prepareMovementTurn` and `spendUnitMovement` allocate and spend each unit's turn BP (approximately lines 6600–6640).
  - `recordPartyRoomDiscovery` (approximately line 7318) currently handles trap entry. It uses objective-level `raidProfile.trapChance`; on a trigger it damages only the single moving member `e` for 15% of that member's max HP. It records the trap in `trapsAttempted`, which prevents the same party from attempting that trap again. This does not satisfy the new per-character detection, per-stack evasion, 33%-max-HP damage, or reusable-trap requirements.
  - The invading party's `routeStep` and exploration movement logic (approximately lines 7040–7060 and 7720–7785) choose and execute movement. `recordPartyRoomDiscovery` is called after movement.
  - `party.knownTraps` is initialized and populated by the existing Rogue Spy reconnaissance/report-sharing system (approximately lines 7430–7525). That is scouting intelligence, not the requested adjacent-per-turn character detection mechanic.
- **`data/race_monster_catalogue.js`** contains race-specific creature definitions, including the Cinder Imp (`oni_imp`) and its evasion stat. **`data/monster_catalogue.js`** contains base monster definitions.
- **`class-catalogue.js`** loads the 185-class compressed catalogue; **`skill-system.js`** builds the class skill/playstyle catalogue. **`SYSTEMS.md`** documents class playstyle preferences and existing trap avoidance/path-scoring behavior, but does not document the requested per-character adjacent detection and disarming system.
- **Tests:** `tests/monster-stack.test.cjs` covers stack behavior and stack HP foundations; no dedicated dungeon-trap test file exists. `.github/workflows/tactical-skill-ai.yml` runs the Node test suite with `node --test` and will need the new trap test file added.

### Planned implementation files

- `engine.js` — integrate per-turn adjacent detection, party stop/priority, two-turn disarming with full BP consumption, per-member evasion rolls and damage, trap reuse, and post-trigger party knowledge using the current dungeon/combat architecture.
- `tests/dungeon-traps.test.cjs` — add focused regression tests for each acceptance criterion, including monster stack individual rolls and HP accounting.
- `SYSTEMS.md` — document the implemented trap detection, disarming, triggering, and party-memory behavior once verified.
- `.github/workflows/tactical-skill-ai.yml` — include the new tests in the automated Node test command.

No source/gameplay files have been edited. File paths above are verified; additional integration points may be added to the plan only after inspecting their actual use.

### Repository inspection required before implementation

Inspect the latest `main` implementation to identify the actual files and systems responsible for:
- Dungeon map/tile representation and trap state.
- Party and monster-stack movement/pathfinding, including movement stop/priority behavior.
- Character turn scheduling and combat-turn/BP consumption.
- Character class, monster type/personality, and rank data.
- Evasion chance and maximum-HP damage calculations.
- Party-specific visibility/discovery memory and its save/load behavior.
- Existing dungeon/trap tests and test-running commands.

Record the actual file paths and existing behavior here before source edits. Do not guess filenames or assume that an existing trap-detection mechanic exists. If trap detection does not yet exist, implement it through the repository's established architecture rather than relying on unverified legacy notes.

### Open implementation details — UNVERIFIED / ASSUMPTION

These are not new user requirements and must be resolved by repository inspection or user input where necessary:
- Exact values for ranks F, E, D, C, S+, SS, SSR, and SSS. Confirmed values are B = 65%, A = 75%, and S = 90%, with a separate 10% base chance for every character.
- The precise numerical bonus for sneaky classes/types or personalities. Rogues and Imps are confirmed examples of sneaky types, but no bonus amount has been approved.
- Whether detection chance is rolled independently for each character each eligible turn, and how multiple successful detectors in one party combine into party knowledge. The stated base chance is per character; do not silently turn it into a single party-wide base roll.
- The existing game's exact definition of a tile being “1 tile away” (use its established adjacency/distance rules).
- The exact BP accounting representation for two combat turns. The cost must still equal all BP for both turns.
- How party discovery is represented and persisted, and how post-trigger knowledge should apply to later stacks in the same party.
- Rounding behavior for 33% of maximum HP, following existing damage conventions unless a conflict requires clarification.

### Save/persistence constraint

Preserve existing save compatibility. First determine whether trap discovery state is already represented in the save model or can be represented without changing the save format. If a save-format change or migration appears necessary, stop before making that change and obtain explicit user approval.

## Completed task: Establish repository-backed development records

**Status:** Complete  
**Task type:** Documentation/process only  
**Baseline:** `f84d2bcdae72e83be7a81091068f52e322e809ac`

The original documentation bootstrap created the project implementation records and documented the source-of-truth rules. See the entries in `IMPLEMENTATION_LOG.md` and durable rules in `DESIGN_DECISIONS.md`.

### Historical blocker update

The exact missing final instruction from Diplomacy System Design (4) remains unavailable. The user has now independently supplied the trap-detection mechanics in the current conversation; only the trap requirements written under the current task above are authorized for implementation. Do not infer any of the still-missing dungeon-artwork or unused-tile requirements from other chats, summaries, or assistant recollections.

## Mandatory pre-code documentation gate
## Current follow-up: close remaining integration-test failures (2026-12-26)

**User request:** Fix the remaining implementation/test failures from the shared-combat integration run.

### Requirements and acceptance criteria

1. World dungeon fallback garrisons use the canonical Human body baseline and class-preferred item catalogue. Their expected attack power is computed from the actual item equipped and the shared rank/Power model; tests must not assume a specific F-rank material's rating. Weapons remain flat damage and are not counted a second time as general equipment.
2. One-off intelligence trade money follows the same buyer/seller semantics as Intelligence Supplier Agreements: the buyer is debited and seller is credited in the selected denomination. For a player sale to a country, country silver/copper/gold decreases and player currency in that same denomination increases. No denomination conversion occurs.
3. A stale-quote regression mutates the seller's dossier/report data while the quote is still within its one-day lifetime; it must fail with a seller-dossier/report-list validation error, with no funds or reports transferred. The independent expiry rule remains: a quote expires at the start of the next in-game day and an unchanged quote must fail as expired.
4. No gameplay balance formula is weakened to satisfy a stale test. Update only incorrect assertions/fixtures when they conflict with the already documented directional trade semantics or actual catalogue entries.
5. Full acceptance run: both JavaScript syntax checks pass and the repository's full integration workflow passes all tests with zero failures. Existing save compatibility is preserved; no save schema/version bump.



---

## Current task: Connect rival Demon Lords to the existing intelligence market and diplomatic intelligence agreements; correct home-defense presence

**Status:** Implemented and CI-verified. **Final main commit:** `d9eb9547ac48a4c8eafab64c62cf746c80c967d8`. **Validation:** Tactical skill AI checks run #1286, 398 passed, 0 failed.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `7e8eca1c9a0c09e4b56fea21683065bde1907ce8`.  
**Verified key baseline files:**  
- `engine.js` = `d80c9a96c3febc133d504d2af56afadf9219d6f0`  
- `index.html` = `793c17b124ab5c4c0ac55d7f9ccbe51269bb4b32`  
- `rival-runner.js` = `2dfe376820cb074263e33510c4104f866545a63f`  
- `rival-worker.js` = `f3f7373ac2fad3a94b21a3d943fb6d2a92389836`  
- `world-raid-scheduler.js` = `9ef3b20abf8a5f57c7f090219ced3275cda8e657`  
- `demon-lord-simulation.js` = `622b1e75e24c7a75660388007518061284e4f952`  
- `tests/intelligence-system.test.cjs` = `23593d04ace6f38319bfda5c69af43879bf9b692`  
- `tests/rival-world-raid-integration.test.cjs` = `a14c4b5cccaab3e3f8afae5cf578a322bdf477c3`  

### Corrected feature scope — USER-CONFIRMED

1. **Personal training is not a feature.** Do not add a training action or invent one. Demon Lords become stronger through their existing level/XP requirements, Demon Lord stat points, unit progression, and Veterancy.
2. **Do not add a separate Demon Lord XP action.** XP/leveling/stat investment is a distinct progression concern to audit separately. It is not part of this intelligence-market task. Do not silently change the Demon Lord level requirements or stat-investment rules here.
3. **Territory conquest and annexation are deferred to the War Update.** Do not implement conquest now.
4. **Personal combat is not a strategic action.** The world auto-battler must include a Demon Lord as an ordinary participating combatant when that Lord is physically present at the territory/dungeon being attacked. Do not add a separate `personal_combat` action.
5. **Autonomous intelligence trading is required now.** Rival Lords must use the existing one-off intelligence purchase/sale options when legal and strategically appropriate.
6. **Autonomous diplomatic intelligence deals are required now.** Rival Lords must use the existing Intelligence Sharing Agreement and Intelligence Supplier Agreement through their current diplomacy, relationships, and intelligence systems.
7. **War opportunity analysis is deferred to the War Update.** Do not implement it now.
8. **Formation and deployment are not being specified for implementation in this task.** The current implementation is a fixed three-party roster partition plus generic dungeon-raid dispatch. This task records that distinction but does not invent new formation or mission rules.
9. **Do not recruit evolved creature forms.** Preserve the strategic summon filter that recruits base forms only. Creature evolution must happen through the existing base-creature progression/evolution system.
10. Do not turn unused playstyle preference labels into standalone actions unless the user has explicitly defined the corresponding feature. In particular, do not implement personal training, personal combat, conquest, or war opportunity analysis as actions.

### Repository-verified existing systems to reuse

- `engine.js` already implements one-off `quote_intel_trade` and `complete_intel_trade` actions, seller/buyer validation, price calculation, quote expiry, currency transfer, dossier/report copying, provenance, and duplicate-purchase prevention.
- `engine.js` already implements `intelligence_sharing` and `intelligence_supplier` treaties, mutual Bond eligibility for sharing, supplier direction/currency, 90-day terms, weekly billing, payment default, report delivery, and agreement persistence.
- Rival Demon Lord simulations already run through `runRivalTurns()` in `rival-runner.js`, with the same engine action generator/executor used on the page and in the Worker.
- Rival simulations currently receive compact intelligence target snapshots for Vassal field operations, but the action generator does not offer one-off market trades or diplomatic intelligence treaty actions.
- The existing market and diplomacy implementation treats the simulation's `s.player` as its acting Demon Lord and `countryId` as the country counterparty. The rival AI must use that same existing engine pipeline, not create a second market or treaty system.
- Main-world country intelligence and treasury are shared world data. The rival integration must not turn a stale per-Lord copy into an authoritative country ledger. Any rival sale/purchase, treasury change, or delivered country dossier must be applied to the canonical shared world state exactly once.
- Current rival raid roster preparation shares a Lord-ID context when preparing same-day battles. If a Lord has an outgoing expedition and a separate force attacks the Lord's home dungeon in the same processing window, the restricted marching roster can be reused for home defense. The home-defense roster must instead be based on actual physical presence: include the Lord and local garrison if the Lord did not travel with an active expedition; exclude the Lord from home defense only when the actual travelling roster includes that Lord. Keep outgoing march rosters restricted to eligible marching members.

### Confirmed AI behavior requirements — USER-SPECIFIED

#### A. One-off intelligence market

- Use the existing quote-then-complete flow. A completed AI trade must call the same authoritative quote/validation/transfer mechanics as the player UI.
- Allow both directions:
  - **Buy:** rival Demon Lord purchases a neighboring/known country's already-acquired dossier bundle about a target.
  - **Sell:** rival Demon Lord sells information it has already acquired to a neighboring/known country.
- Preserve the existing target restrictions (country/ruler or adventurer party), currencies (gold, silver, copper), Knowledge/quality/notoriety/morality pricing, one-day quote expiry, duplicate prevention, and full source provenance.
- Do not reveal facts absent from the seller's acquired dossier. Do not fabricate a report or allow copied intelligence to become a new original source.
- A trade is only a candidate when the relevant counterparty is a valid neighbor/known diplomatic contact, the seller actually owns a non-empty dossier/report bundle, the buyer does not already hold an equal-or-better bundle, and the buyer can afford the quoted price.
- AI can choose not to trade. Avoid repeatedly paying for the same information or repeatedly offering a sale already completed.

#### B. Diplomatic intelligence agreements

- Rival AI must be able to propose the existing `intelligence_sharing` and `intelligence_supplier` agreements to eligible neighbor/known country counterparts.
- Use the existing relationship calculations, Bond/trust/fear, leader personality, country faction/alignment, and existing diplomacy offer acceptance path. Do not bypass acceptance or force treaties.
- Intelligence Sharing Agreement must continue to use its existing bilateral Bond threshold (60 in both directions), two-way report delivery, 90-day duration, and no retroactive transfer.
- Intelligence Supplier Agreement must continue to use the existing one-way supplier/buyer direction, Knowledge-locked weekly rate, selected currency, prepayment, weekly billing, final partial period, 90-day expiry, and payment-default termination.
- Consider whether the rival should buy intelligence from a country or sell/supply its own intelligence to that country. Require legal currency balances and use existing supplier billing. Do not create debt or currency conversion.
- Do not propose an agreement already active with that country. Do not issue duplicate proposals on every cohort turn. Keep rejected/expired history and retry only after a sensible in-game cooldown.
- Deal preferences must respect the existing ten playstyles and leadership traits. Intel Broker should strongly favor appropriate intelligence trades/deals. Other styles may use them at lower weights when their greed, diplomacy, pragmatism, caution, deceitfulness, aggression, and actual relationship/intelligence situation make the decision sensible. Do not force all styles to behave identically.
- AI must use its **own neighbor/contact relationships**. It must not treat player-to-country Bond as the rival Lord's relationship. Seed or calculate the rival-to-country relationship using the existing diplomacy relationship rules and persist the rival's resulting relationship state in its own unified Demon Lord record/simulation save.

#### C. Shared world and Worker integration

- Build compact per-Lord diplomatic context from the actual neighboring/known countries around the Lord's home territory, not simply the five largest countries globally.
- Context may include only the information needed for legal AI decisions: country and living leader identity; faction; neighbor status; existing relationship values; leader traits/Knowledge; the country treasury's gold/silver/copper; and country-owned reports/dossiers the AI is legally able to buy.
- The rival's own intelligence reports/dossiers and transaction history remain in its existing persistent Demon Lord simulation record.
- Country reports/dossiers, balances, treaties/contract state, and copied report provenance remain in the canonical world/diplomacy/intelligence state. Synchronize updates from Worker and page-thread execution without duplicate transfers or overwriting newer country data.
- Do not persist the full global world registry into every Demon Lord save. Do not introduce a parallel authoritative intelligence market or country registry.
- Keep one-off trades and treaties on the same engine code paths as player diplomacy. Any required AI-only adapter must be a narrow wrapper over those existing functions.
- Use deterministic identifiers/decision keys and cooldown state so the same cohort replay does not duplicate a completed transaction.

#### D. Correct home-defense physical presence

- Keep separate marching and home-defense roster contexts for a Lord when both contexts are needed in one world-turn scheduler pass.
- Outgoing expedition rosters remain restricted by current travel/escort rules.
- A home-defense roster contains the Demon Lord if the Lord is alive and was not included in an active travelling expedition; it also contains the Lord's living Vassals and local garrison according to the home-defense roster builder.
- If the Demon Lord actually travelled with the outgoing party, do not spawn the same Lord again as a home defender.
- The defender context must never accidentally reuse a restricted marching roster merely because both contexts share the same Lord ID.

### Explicit exclusions

- No personal-training action.
- No separate strategic personal-combat action.
- No territory conquest/annexation.
- No war opportunity analysis.
- No evolved-form summoning.
- No new army formation/deployment rules in this task. Preserve the current automatic Vassal grouping, attached-stack escort rules, three-party cap, target selection, and raid behavior except for the physical-presence roster correction above.
- No Demon Lord level requirement, XP formula, level-up requirement, stat-point amount, or stat-investment balance changes in this task.
- No save schema/version migration or destructive rewrite.

### Planned implementation files and tests

- `engine.js`: rival AI market/deal candidate actions and execution adapters over existing quote/complete and treaty methods; prevent duplicate agreements/transactions; retain existing base-form-only recruitment.
- `index.html`: construct compact per-Lord neighbor/relationship/intelligence context from canonical world data and apply compact market/diplomacy updates from Worker or page execution to the canonical shared world.
- `rival-runner.js` and `rival-worker.js`: pass per-Lord context to the same strategy callback, preserve simulation-owned contracts/relationships, publish compact canonical-world updates after saved batches.
- `world-raid-scheduler.js` and `index.html`: role-separated attacker/defender roster access and actual-presence filtering for same-window outgoing raid and home defense.
- `tests/rival-diplomacy-ai.test.cjs` (new): legal buy/sell, quote/complete provenance, no hidden facts, affordability, duplicate prevention, neighbor filtering, relationship/playstyle weighting, existing sharing Bond gate, supplier direction/payment/expiry/default, persistence, and deterministic replay.
- `tests/rival-world-raid-integration.test.cjs` and/or focused scheduler tests: one Lord simultaneously associated with an outgoing party and a home defense; included when he stayed home; excluded only when he actually travelled; full local garrison remains.
- `tests/demon-lord-simulation.test.cjs`: action selection respects playstyle preferences and does not introduce excluded actions.
- `IMPLEMENTATION_LOG.md`: actual file changes, acceptance results, commit SHAs, syntax checks, test suite and CI results.

### Acceptance criteria

- Rival AI generates one-off buy/sell actions only when a genuine owned source bundle, valid known counterparty, target, currency, buyer funds, and quality improvement exist.
- AI executes all successful transactions through the existing quote and complete pipeline; stale/invalid quotes fail without partial payment or dossier transfer.
- Country treasury/balance and country-side copied dossier/report updates reach the canonical shared world exactly once; rival-owned copies and its own money persist through the unified Lord record.
- Rival AI can propose both existing intelligence agreements, uses the actual rival-to-country relationship, observes sharing's bilateral Bond >=60 rule, uses the current offer acceptance calculation, and respects 90-day/weekly supplier terms.
- AI trade/agreement choices vary by playstyle and personality and react to neighbor relationships and available intelligence; Intel Broker has the strongest preference.
- Repeated cohort turns do not duplicate purchases, completed sales, active contracts, or pending proposals.
- Worker and page-thread paths produce the same resulting transactions and state updates.
- No AI receives information that the seller has not acquired; copied intel retains original source, immediate source, acquisition and transaction/agreement provenance.
- A rival Lord present at home is included in home defense even if a different party from that Lord has an outgoing expedition in the same processing window. A Lord included in the actual travelling roster is not duplicated at home.
- Existing marching restrictions and home-garrison rules remain intact.
- No personal training, personal-combat action, conquest, war-opportunity analysis, evolved-form recruitment, formation rewrite, or Demon Lord leveling/stat balance change is introduced.
- Existing intelligence, diplomacy, rival cohort, world raid, autoresolve, and configured regression suites pass without unrelated regressions.
- No save schema/version change or destructive migration.

### Save/persistence constraints

Preserve existing save compatibility. Keep per-Lord relationships, agreements, market history, and purchased/sold bundles in the existing rival simulation save/unified Demon Lord record. Keep country-side dossiers, report copies, treasury changes, and source provenance in the canonical shared world intelligence/economy state. A compact delta may be used to communicate changes from the Worker, but it must be reconciled against the live canonical state before commit; it is not a second source of truth. If a schema change is necessary, stop and request approval.

### Follow-up resolution — remaining integration failures

- The world-garrison test now derives expected attack power from the same preferred-weapon assignment function used by the garrison generator, instead of assuming one material's F-rank rating. The flat-weapon calculation is unchanged.
- One-off sale money was verified against the existing buyer/seller contract: a country buying a player's intel pays from its chosen denomination and the player receives that denomination. The test now asserts the country balance decreases and player balance increases; gold remains unchanged during a silver sale.
- The stale-quote test now changes seller dossier metadata in-place while the quote remains within its one-day lifetime. The independent expiry regression still verifies that unchanged quotes expire at the beginning of the next day.
- Final GitHub Actions run 52055321240 on commit 7e8eca1c9a0c09e4b56fea21683065bde1907ce8: 391/391 tests passed; 0 failures. JavaScript syntax and embedded dungeon UI syntax checks passed.
- This follow-up required correcting regression fixtures/assertions only; the underlying payment direction, one-day expiry rule, and garrison flat-damage calculation were already consistent with the documented rules.


### Implemented outcome — VERIFIED ON MAIN

- Added rival Demon Lord one-off intelligence market actions for both **buy** and **sell**. Candidates require a neighbor/contact with an actual seller-owned report/dossier bundle, an information upgrade for the buyer, a valid denomination wallet, and sufficient funds. Execution uses the existing quote-then-complete functions, prices, expiry, provenance, and duplicate-bundle validation.
- Added rival proposals for the existing **Intelligence Sharing Agreement** and **Intelligence Supplier Agreement**. Sharing continues to require bilateral Bond >=60 and uses the normal proposal/acceptance pipeline. Supplier proposals retain supplier direction, Knowledge-locked weekly rates, denomination, first prepayment, weekly billing, partial final period, 90-day term, and payment-default termination.
- Intel Broker has the strongest explicit preference. Other playstyles can choose the actions at lower weights, with personality traits and the actual rival-to-neighbor trust/Bond relationship affecting weights and diplomacy acceptance. Candidate contacts are the neighboring countries around the Lord's home territory; no five-largest-country fallback is used.
- Rival AI diplomacy and intelligence now use the acting rival Demon Lord's own persistent ID. Rival reports, dossier copies, transaction source identities, proposals, and relationship records no longer use the player Lord's identity by mistake.
- Rival simulations receive a compact neighbor-scoped country/leader/wallet/intelligence context in both page-thread and Worker execution. Shared country wallet/report/transaction changes return as compact deltas and are reconciled into canonical world state exactly once using a deterministic cohort delta ID. The full global registry and shared market snapshot are stripped from the saved per-Lord simulation; each Lord's own relationships, treaties, dossier, and transaction history remain in that Lord's existing save.
- Corrected daily diplomacy ticking and country proposal/response paths to use the rival's own relationship endpoint. Added cooldowns for completed or rejected market/deal attempts and prevents duplicate active/pending agreements. First-time trade/deal opportunities are not incorrectly suppressed by a zero-day cooldown marker.
- Split same-window rival attacker and home-defender profile contexts. The home defender roster is the full local roster filtered only by member IDs on active travelling expeditions. The Demon Lord remains home when not physically included in a travelling party, and is not duplicated if he actually travelled. A lone living Demon Lord may defend his dungeon.
- Preserved base-form-only creature recruitment. Evolved creatures remain progression outcomes, not recruitable forms.

### Confirmed exclusions preserved

- No personal-training action or separate XP/training action.
- No territory conquest/annexation or war-opportunity analysis; both remain deferred to the War Update.
- No separate strategic personal-combat action; physical participation is determined by the world battle roster.
- No new army-formation or specialized-deployment system. Existing automatic three-party Vassal grouping, attached-stack rules, dispatch cap, and raid selection remain unchanged.
- No evolved-form recruitment.
- No Demon Lord XP/level requirements, XP formula, SP award, or stat investment balance changes.
- No save schema/version migration or destructive save rewrite.

### Final files and validation

- `engine.js` — acting-rival identity for intelligence ownership and diplomacy; buy/sell candidate actions; Intelligence Sharing/Supplier proposal actions; quote/complete and treaty execution adapters; cooldowns and duplicate prevention.
- `index.html` — compact neighbor context, canonical shared-market delta application with exactly-once IDs, separate marching/defender roster contexts.
- `rival-runner.js`, `rival-worker.js` — per-Lord diplomacy context, daily treaty processing, simulation-state isolation, and compact result deltas.
- `world-raid-scheduler.js` — actual home-defender roster provider and single-Demon-Lord defender eligibility.
- `tests/rival-diplomacy-ai.test.cjs` — buy, sell, transaction owner isolation, relationship-gated sharing, supplier contract direction/prepayment, Intel Broker weighting.
- `tests/rival-world-raid-integration.test.cjs` — home roster removes only members physically listed on travelling expedition, including Lord only when he actually travelled.
- GitHub Actions run **#1286**: [Tactical skill AI checks](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52057161464) — **success**, **398 passed, 0 failed**.
- No save-format version change, migration, or destructive rewrite.


## Follow-up task: Wire the dedicated rival home-defender roster into the live scheduler path

**Status:** Implemented and CI-verified on main; see completion record below.
**Date:** 2026-12-26 (America/Los_Angeles).
**Verified main baseline:** `a58faac13f1e802b951f03bba23a56cba7279cde`.
**Current relevant blobs:** `index.html` = `7044a46fc456021082d5a5cdf2d25d69ceebdebc`; `world-raid-scheduler.js` = `98eee6f0b85e74e8f96352a415c942d15e6d4a37`; `rival-runner.js` = `c46daecac73ffe9cf139a64240fe41a4ee2e20b3`; `tests/rival-world-raid-integration.test.cjs` = `cf37d790b448f03eb84b0755e808f585f52276f5`.

### Confirmed existing behavior

- The rival raid-profile loader in `index.html` constructs two separate projections for each relevant Lord: a restricted `marchingActor` and a full local `defenderActor` whose roster is filtered by actual travelling member IDs.
- `world-raid-scheduler.js` already prefers `options.getRivalDemonLordDefenderActor` for rival-owned dungeon defense and falls back to `options.getRivalDemonLordActor` only when the dedicated callback is unavailable.
- The live `WorldRaidScheduler.processDay()` call in `index.html` currently supplies only `getRivalDemonLordActor`; it does not supply `getRivalDemonLordDefenderActor`. Consequently the real page integration falls back to the scheduler/marching projection instead of using the separate full home-defense projection.
- The live page wrapper for `onRivalRaidRosterUpdated` currently forwards only `id` and `roster`, dropping the scheduler's third `role` argument. The profile loader uses `role === "defender"` to refresh its defender projection immediately.
- Existing tests cover the roster-building/filter helper and scheduler logic in isolation, but do not prove that the actual page adapter passes the defender getter and role argument through.

### Confirmed requirements — USER-SPECIFIED / CLARIFIED

1. Do not add a separate Demon Lord personal-combat strategic action. Physical participation is determined by the actual battle roster.
2. When an enemy attacks a rival Demon Lord's home territory/dungeon, the living Demon Lord must be included as a defender whenever he is physically at home.
3. Exclude the Demon Lord from home defense only when his own ID is present in the member IDs of an active travelling expedition. An outgoing expedition made up of his Vassals/units must not make the Lord disappear from home.
4. Use the full home-defense roster for defense: the living Lord, eligible living Vassals, and local garrison. Keep the current restricted marching roster for outgoing expeditions.
5. If the Lord actually travelled with the outgoing party, do not duplicate him as a home defender.
6. Forward role information from the scheduler roster-update callback so defender updates are reflected in the defender actor during the same processing window and persisted once at profile completion.
7. Do not change the world autoresolver's battle model, combat participation rules, raid target selection, or army grouping policy beyond wiring the already-implemented role-specific roster correctly.

### Required implementation

- In the live `WorldRaidScheduler.processDay()` options object in `index.html`, add `getRivalDemonLordDefenderActor: id => raidProfiles.getRivalDemonLordDefenderActor(id)`.
- Change the `onRivalRaidRosterUpdated` adapter in `index.html` to forward all three parameters: `(id, roster, role) => raidProfiles.onRivalRaidRosterUpdated(id, roster, role)`.
- Keep `getRivalDemonLordActor` bound to the marching actor; do not swap the two projections or merge them into one roster.
- Add an integration regression that exercises the actual scheduler options adapter (or a small exported/testable adapter helper) and proves:
  - a Lord below level 10 who stays home is present in the defender roster while his Vassals/units are marching;
  - a Lord who appears in the actual travelling member IDs is absent from home defense;
  - unattached local garrison units stay in the home roster and are not silently replaced with the marching subset;
  - defender roster updates forward the `"defender"` role and refresh the correct defender projection;
  - outgoing marching roster behavior remains unchanged.
- Re-run the relevant rival world-raid integration and scheduler regressions, JavaScript syntax checks, and configured CI workflow. Record only observed results in the implementation log.

### Explicit exclusions

- No personal-training action or separate XP/training action.
- No territory conquest/annexation or war opportunity analysis; both remain deferred to the War Update.
- No independent personal-combat strategic action.
- No new formation, role-slot, reinforcement, reserve, garrison-assignment, or specialized-deployment rules.
- No evolved-form recruitment; base creatures evolve through normal progression.
- No changes to Demon Lord XP, leveling, stat-point, Veterancy, or stat-investment rules.
- No save schema/version change, migration, or destructive rewrite.

### Acceptance criteria

- The live page passes the dedicated defender-roster callback to the scheduler.
- The scheduler uses the separate full home-defense projection for rival-owned dungeon defense, rather than falling back to the restricted marching projection.
- The Demon Lord is included when he stayed home even if another party containing his Vassals or units is travelling.
- The Demon Lord is excluded only when his ID is physically present in an active travelling expedition's member list.
- Local non-marching garrison units remain eligible home defenders.
- The scheduler's `"attacker"` / `"defender"` role is preserved through the page callback and reflected in same-window roster refresh/persistence.
- Existing outgoing march limits, Vassal-to-slot distribution, attached-stack escort rules, and dungeon target selection are unchanged.
- Relevant integration tests, scheduler tests, syntax checks and configured CI all pass.
- No save-format version change or migration.

### Implementation completion — verified

- The live page now passes both marching and home-defender actor providers to the scheduler through the tested page adapter.
- The page-to-profile callback preserves the `attacker` / `defender` role.
- Page and Worker runner cache versions are synchronized. The regression suite checks these URLs.
- Current main preserves the completed implementation from commits `0a41354721db3f192f7e123f492654a9e0ac7bc9`, `fca646989866b91d4dd5555c8ea8ed80db285c7a`, `18bbed281449497e1c400b0f8c3a66da0517567e`, `0ff0703a827f7c6ba9c0a16b61491178392fabce`, `a3948ae4ef8778055882807218eb60ce0e8f7ad6`, and `fb2e931b6edb629ab0635cbcf8f6512a7b8f771a`.
- GitHub Actions run `52057913100` (**399 passed, 0 failed**) and the later current-main run `52058039461` (**399 passed, 0 failed**) both passed. GitHub Pages run `52058037975` succeeded. No save migration or version change.


---

### Final integration addendum: Canonical shared diplomacy contracts and proposals

**Status:** Implemented and CI-verified on main. Canonical contract persistence, actor-scoped processing, cross-Lord visibility, and per-Lord save isolation are tested. Final full suite: 402 passed, 0 failed (run #1318).

#### Required canonical ownership

- `state.dungeonState.world.diplomacy` is the single canonical location for Intelligence Sharing Agreements, Intelligence Supplier Agreements, diplomatic proposals, contract status/terms, expiry, payment/default state, and shared diplomacy history/country treaty references.
- A rival's own directed Trust/Bond/fear relationships and its own diplomacy day-processing cursor remain in that Lord's existing unified Demon Lord simulation save. Do not store rival-to-country relationships in the player relationship record or overwrite another Lord's values.
- Rival proposals/treaties must identify their owner/acting Demon Lord explicitly (e.g. `actorId`/existing `fromCountryId`). Legacy player agreements with no actor marker remain owned by `player`.
- Each rival simulation can see the canonical shared proposals/treaties and country diplomacy records needed for duplicate prevention and counterparty decisions. These shared records are read-only unless their `actorId` matches the acting Lord; only that Lord's contracts/proposals are processed or mutated during its cohort. Other Lords' and player-owned contracts remain visible but are not treated as this Lord's.
- When rival turns are processed, only that actor's active contracts may be ticked for that actor's simulated day. Another Lord's or player's agreement must never have its billing, expiry, or daily relationship effects advanced by the wrong Lord's cohort.
- New proposals, accepted/rejected outcomes, new treaties, changes to treaty status/terms/payment cursors, and country treaty references must return to canonical `state.dungeonState.world.diplomacy` as compact deterministic upserts. Merge by stable record ID; do not replace arrays wholesale from a stale per-Lord snapshot.
- The canonical store must keep country-facing contract state exactly once. Rival private simulation saves must strip the hydrated shared contract/proposal arrays and retain only their actor-private diplomacy cursor and relationship/fear data. On load, reattach the latest canonical actor-scoped contracts to the Lord's private state.
- Existing active/expired player treaties and any other rival contracts must survive context hydration and delta merge unchanged.
- The player diplomacy UI/API and all non-rival systems continue to read the same canonical `state.dungeonState.world.diplomacy` structure; no parallel diplomacy registry is permitted.
- Preserve current contract semantics: Sharing requires bilateral Bond >=60, has the existing 90-day/two-way rules, and does not retroactively copy reports. Supplier agreements keep the current direction, Knowledge-based weekly rate, selected currency, prepayment, weekly/final-partial billing, 90-day expiry, and payment-default termination.
- Keep deterministic delta IDs and exactly-once application. Multiple rival cohort saves in a batch must not duplicate a treaty, proposal, country treaty ID, billing, or history event.

#### Planned code and tests

- `engine.js`: stamp new treaty records with the acting owner; expose/retain actor-scoped treaty/proposal processing without changing player legacy behavior; preserve actor-private diplomacy cursor/fear separately from canonical contract arrays.
- `index.html`: include a canonical diplomacy snapshot in the compact rival context; reconcile treaty/proposal/history/country-record upserts by record ID and merge them into `state.dungeonState.world.diplomacy` exactly once.
- `rival-runner.js`: attach only the current Lord's contracts/proposals; strip shared contract arrays before per-Lord serialization; persist actor-private fear/relationships/cursor; emit canonical diplomacy upserts from each Lord result.
- `rival-worker.js`: preserve the same context/delta path as page execution.
- `tests/rival-diplomacy-ai.test.cjs`: prove a proposal and accepted treaty appear in canonical world state after Worker/page delta application; another Lord sees the active record and does not propose a duplicate; a rival cannot tick another Lord's or the player's supplier billing/expiry; supplier billing is processed once; private relationship/cursor data survives each Lord save.
- Re-run the full configured CI workflow and update implementation log/spec with the observed final results.

#### Acceptance criteria

- Canonical world diplomacy exposes all successful rival-created Intelligence Sharing and Supplier agreements and their pending/rejected/accepted proposals.
- A rival simulation save does not contain a duplicate authoritative copy of shared treaty/proposal/history arrays.
- Rival contract processing is actor-isolated and deterministic; no contract is billed, expired, or trust-adjusted twice by processing another actor's cohort.
- The player diplomacy view and all other systems observe the same canonical treaty records.
- Existing player treaties and all existing diplomacy regressions remain unchanged.
- No save schema/version migration or destructive save rewrite.


## Audit finding: Demon Lord autonomous XP and playstyle stat investment

**Status:** Repository-verified gap identified; correction not implemented in this audit. No training action is required or proposed.

### Current behavior

- `addXP()` increments a Demon Lord's XP and total XP; it does not invoke `levelUp()`.
- The canonical Demon Lord `levelUp()` path checks both the next XP threshold and the level-specific player/monster kill requirements. It grants 5 SP and increases AP/DP capacity.
- Rival cohort turn-end processing advances diplomacy/intelligence and refreshes unit Veterancy, but does not invoke the Demon Lord's `checkLevelRequirements()` / `levelUp()` path after XP is awarded.
- Calculated world battles route Demon Lord rewards through generic `grantCharacterXP()`, which calls `levelUpCharacter()` (generic 1-SP level-up) rather than the Demon Lord-specific `levelUp()` requirements and `investDemonLordStat()` model.
- Generic `autoInvestCharacterSP()` prioritizes stats by class/role, not by `playstyle.id`. Its generic character stat set is also different from the Demon Lord's Body, Magic, Knowledge, Creation, and Alchemy stats.

### Required direction

- Do not add personal training or a separate XP/training action.
- All XP sources must feed the existing Demon Lord progression rules consistently. Once XP and kill requirements are satisfied, the rival simulation should automatically process the canonical Demon Lord level-up, including the existing 5-SP award and AP/DP changes.
- Stat-point investment must use the Demon Lord-specific stat set and a confirmed playstyle-to-stat priority map, rather than generic class/role priorities.
- Preserve the existing Demon Lord XP formula, level-specific kill requirements, Veterancy separation, and SP amounts unless the user explicitly changes them.
- Add tests for kill XP, passive unit/Vassal XP, XP threshold without sufficient kill requirements, successful autonomous level-up, SP awards, playstyle-specific allocation, and persistence across cohort reloads and world-battle roster synchronization.

**Relevant implementation locations:** `engine.js` functions `addXP()`, `checkLevelRequirements()`, `levelUp()`, `grantCharacterXP()`, `levelUpCharacter()`, `autoInvestCharacterSP()`, and Demon Lord `investDemonLordStat()`; `rival-runner.js` `onLordTurnEnd`; `engine.js` calculated world-battle progression.


#### Implementation completion — verified on main

- The actual Diplomacy UI's canonical store is `state.dungeonState.world.diplomacy`; the rival context builder now reads that engine-world object while still using the outer world map atlas/cohort index for home-territory neighbors. Worker and page-thread results merge back into this same canonical store.
- Rival-created treaty, proposal, and history records carry their acting Demon Lord `actorId`. Legacy records recovered from a pre-integration per-Lord simulation are attributed to that Lord during first load; existing player records without an actor marker remain player-owned.
- Rival relationship values, fear relations, diplomacy day cursor, and resolution sequence remain per Lord. Shared treaty/proposal/history arrays and country-side treaty IDs remain only in the canonical world store and are stripped from each Lord's simulation serialization. The engine loader may recreate an empty, uninitialized registry shell; it does not restore the global countries, leaders, reports, market, or contract arrays into each Lord save.
- Supplier billing, treaty expiry, daily relationship effects, and proposal expiry are filtered by treaty/proposal owner. One Lord's cohort cannot debit another Lord's buyer, expire their agreement, or advance their relationship. Country-generated proposal cooldowns use a per-actor map, so the player's cooldown and another rival's cooldown do not suppress the current Lord. Rival cohorts do not run the world's unrelated country-to-country deception sweep.
- A Lord's compact Worker/page context is now reconciled after both daily contract processing and `tickIntelOperations()`, so same-cohort Vassal report returns, dossier changes, country wallet movement, transactions, delivery-ledger updates, and treaty/proposal/history changes all reach the shared batch context before the final delta is built.
- Canonical deltas upsert contracts/proposals/history by stable record ID, merge country treaty IDs and per-actor cooldown maps, and are applied once using the deterministic cohort delta ID. Delivery-ledger entries include both new and modified keys. A subsequent Lord sees the already merged active/pending contract and does not generate a duplicate agreement proposal.
- Final new regression coverage verifies: a foreign Lord's supplier contract is neither billed nor expired by this Lord; country proposal cooldowns are distinct per rival; rival-created treaties/proposals and country updates reach the shared context; a second Lord sees an active shared contract and avoids a duplicate; and per-Lord save/load preserves private relationship/cursor data without serializing authoritative shared contract/country/market records.

**Final gameplay/test commit:** `3d93a130a662710e0b6d010f9e350b25598d658f`.  
**Final validation:** GitHub Actions Tactical skill AI checks run [#1318](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52058631500) — **success**, **402 passed, 0 failed**. GitHub Pages build [#2387](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52058630718) — **success**. No save schema/version migration or destructive rewrite.


## Current task: Rebalance creature health against the real combat formulas; restore Wolf natural damage; exclude returned expeditions from home-defense travel locks

**Status:** Requirements specified before gameplay/source edits.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-code main commit:** `c584a950ee82aac22ac978dea2b6236967c633df`.  
**Pre-code IMPLEMENTATION_SPEC.md blob:** `a1a6a8733e261c7ac72504a4d3f9f17b8f6b8d5f`.  
**Save rule:** Preserve existing save compatibility; do not add a save-version bump or migration.

### Confirmed user requirements

1. **Do not recalculate or flatten creature natural-damage values as a balancing method.** Preserve each catalogue creature's authored natural base damage and the existing evolution-stage damage growth. Remove the previous non-humanoid stack-size cap that constrained aggregate natural damage to the single Primordial Dragon's 68-point reference. Keep humanoid natural/base damage at 1 and Demon Lord base damage at 5, as already specified.
2. The universal **Wolf's natural base damage is 7**, restored from the pre-combat-rework catalogue at commit `ae6eb59939458d12898141575410c135abef850b`. It must not be 1. Universal Slime remains at least 1 (currently 1).
3. The canonical Human base-character template must have **45 base HP**, including `baseStats.hp`. The canonical Demon Lord and all 11 Demon Lord race profiles must remain at **100 base HP**, including `baseResources.hp` and `baseStats.hp`.
4. Rebalance the base HP of every universal and race-summon creature around the actual combat pipeline, not around a fixed Dragon damage cap. A creature's base HP is per individual; a stack's total HP is per-individual HP multiplied by its actual count. Stack count already multiplies aggregate attack output in the shared physical/spell formulas, so do not multiply per-individual HP by maximum stack size a second time.
5. The health calculation must account for the existing flat weapon rating conversion, stat-rank scaling, Power/Magic scaling, staff percentage, ordinary skill output, body size, defense and physical/magical resistance. The existing combat rules remain authoritative:
   - Physical: `(base damage + weapon rating / 100) × Power scaling × skill coefficient × attacker count`.
   - Magical: `base spell damage × Magic scaling × (1 + staff rating / 10000) × attacker count`.
   - Weapon rating remains flat damage (1,000 rating = +10 damage); it is not a damage multiplier. A 1,000-rated staff adds 10% to the spell/effect output.
6. Use a representative same-rank attack profile derived from actual rank equipment values and the existing stat-rank multipliers. Size and defensive profile may increase the individual health pool, but the result must remain bounded by practical combat time-to-defeat: ordinary same-rank attackers should generally need several successful attacks, large S-rank Dragons and Golems should have the largest base health pools and require materially more attacks, strong burst/ultimate skills should still matter, and normal encounters must not drift toward 100-hit fights. S-rank Dragons/Golems must be visibly tougher than ordinary same-rank creatures.
7. Generated evolution forms must inherit the new root HP calibration and continue using the existing evolution HP multipliers. Their natural damage and existing evolution damage progression must not be altered by the HP balancing pass.
8. Existing saved creature stacks must receive the current catalogue per-individual/max HP through normal hydration without losing their current health percentage, individual-stack HP allocation, injuries, Veterancy, evolution or equipment. No destructive save rewrite or schema migration.
9. In the live rival home-defense preparation, an expedition whose `missionStatus` is `returned` must not contribute travelling member IDs, even if its status field is still `arrived`. Keep the existing physical-member-ID rule for active `in_transit`, `encounter` and genuinely deployed `arrived` expeditions.

### Health calibration model to implement and regression-test

Use the shared combat's actual rank multipliers and catalogue weapon progression as the reference, rather than hard-coded creature damage caps. The expected same-rank standard attack reference should include a representative physical skill (coefficient 1.5, from the existing generated active-skill range) and a representative spell base (40, the midpoint of the generated spell range), each using the exact rank's flat weapon/staff value and the current Power/Magic stat-rank multipliers. Calibrate individual HP against the stronger expected normal physical/magical lane, then apply bounded size and defensive-profile factors. Keep an explicit modest elite multiplier for S-rank Dragon/Golem roots so they are the largest base-health profiles. Record the implemented constants in SYSTEMS.md and cover the resulting expected hit ranges in tests. This is an HP rebalance only: catalogue natural damage remains species-authored, with the explicit Wolf restoration above.

### Required implementation files and tests

- `data/monster_catalogue.js`: Human base HP 45; Wolf base damage 7 and matching baseStats.damage.
- `data/race_monster_catalogue.js`: remove the 68-point non-humanoid natural-stack damage cap for both roots and generated evolutions; calibrate per-individual HP for all 140 universal/race roots before generating evolutions; keep humanoid and Demon Lord damage rules unchanged.
- `engine.js`: synchronize current catalogue HP into saved creature stacks during normal hydration while preserving health ratios and individual HP; do not alter their natural damage as part of hydration.
- `rival-runner.js` and `index.html`: centralize or share travelling-member extraction and exclude `missionStatus: "returned"` before building home defenders.
- `tests/creature-base-data.test.cjs`: replace the obsolete 68-point stack cap assertions with regressions for Human/Demon Lord HP anchors, Wolf 7 / Slime 1 damage, preservation of natural damage above the old cap, health scaling across ranks/sizes, largest S Dragon/Golem HP, stack total-HP behavior, and evolution HP propagation.
- `tests/creature-evolution.test.cjs` or focused engine tests: verify saved-stack HP recalibration preserves the current HP percentage and individual HP state.
- `tests/rival-world-raid-integration.test.cjs`: verify returned expeditions (including `status: "arrived", missionStatus: "returned"`) do not remove the Lord or returned members from home defense, while genuinely deployed expedition IDs still do.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and `IMPLEMENTATION_LOG.md`: document the confirmed HP anchors, real-formula health model, preserved natural-damage rules, returned-expedition behavior, actual files/tests/commits, and observed validation results.

### Acceptance criteria

1. Human base HP and baseStats HP are exactly 45; Demon Lord and each Demon Lord race profile remain exactly 100 HP and baseResources HP.
2. Wolf and Wolf baseStats natural damage are exactly 7; Slime natural damage remains at least 1.
3. No non-humanoid root or evolved form is truncated to `68 / maxStack`; authored natural damage and existing evolution damage multipliers remain intact.
4. All 140 base summonable creature roots receive rank-, equipment-, stat-, skill-, size- and defense-aware HP. S-rank Dragon and Golem roots have the largest base HP pools. Evolved forms inherit the balanced root HP through the existing 1.35 / 1.8 / 2.4 stage multipliers.
5. A representative same-rank attacker does not one-shot large S-rank Dragons/Golems, and ordinary same-rank creatures do not require anything approaching 100 successful attacks. Regression tests assert the actual expected ranges using the current shared formulas.
6. Existing saved stacks adopt current per-individual/max HP on hydration while preserving current HP percentage and individual member HP distribution; no save version change/migration.
7. A returned expedition never marks its member IDs as travelling for home-defense exclusion, even when its expedition status is stale `arrived`; genuine deployed expeditions still exclude only their listed members.
8. Existing race, equipment, combat, evolution, raid and save-compatibility regressions continue to pass.


## Current task — Make intelligence the gate and recovery path for rival raids; connect ORDER dossiers to raid targeting

**Status:** Requirements specified; implementation not yet started.  
**Date:** 2026-12-26  
**Verified pre-code main commit:** `6bdf641d3549f01cebea161d8762dde804d5c00b`.  
**Pre-code spec blob:** `974bca24e05c1e40cf5d51fccea2cdce4dc4fc0a`.  
**Save rule:** Preserve existing save compatibility; no schema/version migration or destructive save rewrite.

### Confirmed user requirements

1. A rival Demon Lord with no known dungeon targets must not dispatch a world raid. An empty or missing `knownDungeonIds` list means **zero known targets**, never permission to target every registered dungeon.
2. When a rival has no known raid targets, its strategic objective must switch to gathering intelligence. Where a legal Vassal, AP, supplies, and target are available, the cohort AI must prioritize Vassal intelligence operations over ordinary non-intelligence strategic actions until it has discovered a raid target. Intel gathering must work for all playstyles, not only Intel Broker.
3. Ensure rival AI can actually obtain dungeon targets to investigate. Build its candidate intelligence target list from real registered world dungeon sites as well as the existing ORDER dungeon registry. Use real site IDs and names, preserve target Knowledge/facts where available, and avoid inventing sites. Do not expose these candidate records as already-known raid targets.
4. When a rival Vassal intelligence operation successfully returns a report identifying a dungeon, persist that discovered dungeon ID onto the rival Demon Lord record and its scheduler actor. Only report-backed, sufficiently confident and non-stale discoveries may become raid targets. Existing saved rival intelligence dossiers/reports should be usable to reconstruct the known-target list safely.
5. Scheduler actor refresh must not overwrite newly earned target knowledge with an old empty list. Conversely, an explicitly refreshed empty list must remove targets whose intelligence has expired; do not preserve expired targets indefinitely in the scheduler cache.
6. Connect ORDER country intelligence to automated raid targeting. The country-specific ORDER dossier/report for a dungeon must be consulted by `siteKnownToCountry` (or a shared helper used by it). A valid report can make a dungeon known to that country even when the legacy `knownToCountryIds` field has not been separately populated. Reports remain owner-isolated: another country’s dossier must not reveal the target.
7. ORDER intelligence confidence and staleness must affect eligibility/selection. A report and its matching dossier must each have at least 35% confidence and remain within the report's own `staleAfterTurns` window (fallback 24 turns); the dossier age may shorten but never extend that window. Prefer fresher and more confident reports when comparing known targets. A stale or unusable report alone must not unlock a target. Public knowledge and explicit country ownership/visibility remain valid independent knowledge sources.
8. Preserve existing raid travel, dispatch, autoresolve, and battle persistence pipelines. No new raid party/formation mechanics. No changes to the player's own intelligence rules.

### Implementation scope to inspect/change

- `world-raid-scheduler.js`: remove the empty-list omniscience fallback; require explicit membership in `knownDungeonIds`; extend country site-knowledge evaluation to inspect the matching ORDER country dossier and its latest relevant report, including confidence and staleness; use that report quality in target scoring where appropriate.
- `index.html`: include actual registered dungeon sites in rival intelligence candidate snapshots; retain real IDs/tile linkage/rank; ensure the candidate set is large enough for the existing per-Lord action generator; pass/reconcile current known-dungeon state into rival simulations and scheduler actor registration.
- `rival-runner.js`: derive rival known dungeon IDs from its own report-backed fresh dossiers/reports after the intelligence tick; persist the discovered IDs on the unified Demon Lord record; pass the current target knowledge into action generation; make refresh behavior honor explicit updates, including an empty list.
- `engine.js`: mark legal dungeon intelligence operations as the forced/priority objective when the rival has no known raid targets, while keeping the existing Vassal mission requirements, AP/Zenny/food/equipment gates, Knowledge calculation, report provenance, and normal operation completion.
- `demon-lord-simulation.js`: when the action list contains a legal action explicitly marked as the required raid-intelligence objective, select from those intelligence actions before ordinary actions. Preserve normal weighted playstyle behavior when the rival already has known raid targets or no legal intelligence action exists.
- Tests: `tests/world-raid-scheduler.test.cjs`, `tests/rival-world-raid-integration.test.cjs`, `tests/intelligence-system.test.cjs`, and/or a focused rival-intelligence scheduling test. Add ORDER dossier-to-target coverage to the scheduler suite.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`: document durable rules and actual implementation/test/commit results.

### Acceptance criteria

1. Empty/missing rival `knownDungeonIds` dispatches no raid, even when many dungeon sites are registered and public. A non-empty list dispatches only to matching IDs.
2. A rival with no known targets chooses a legal dungeon intelligence operation ahead of unrelated available strategic actions, regardless of playstyle; its raid scheduler still dispatches nothing during that state.
3. The rival intelligence candidate builder exposes real registered dungeon sites by their exact scheduler site IDs, allowing Vassals to investigate targets that can later be raided.
4. Completing a rival Vassal dungeon intelligence operation with a valid report updates the unified Lord's `knownDungeonIds`; the actor refresh receives the same list. Save/load and page/Worker paths preserve it.
5. A report or dossier below 35% confidence, or outside the report/dossier freshness window, does not authorize a raid. Newly refreshed report state can remove an expired ID from the scheduler actor.
6. A country with a current, usable report/dossier for a dungeon can select it for an ORDER raid even if `knownToCountryIds` is empty; a different country without a report cannot. Stale or zero-confidence reports do not unlock the site; public/owned/explicitly-known access still works.
7. Regression tests cover no-target suppression, forced intel objective across playstyles, target discovery/persistence, ORDER country isolation, confidence/staleness, and unchanged ordinary targeting.
8. Existing configured integration tests and JavaScript/embedded HTML syntax checks pass. No save-format version change or migration.


## Current task — Periodic named-adventurer party membership reorganization

**Status:** Requirements recorded before gameplay/source-code edits; implementation and regression validation pending.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-code main commit:** `91617b99f1b0bc42affa7de69d07ceb0d046099d`.  
**Pre-code spec blob:** `cf33900fae678556daf5261646960b6d17f1a0f2`.  
**Save rule:** Preserve existing save compatibility. No save-version bump, migration, destructive rewrite, or duplicate party registry.

### Confirmed user requirements and implementation scope

1. Add a general-purpose, autonomous system that occasionally transfers individual named adventurers between existing parties. This fills the current gap where membership is initially partitioned but is not later optimized.
2. Run the reorganization pass on a **10 in-game day cadence**, not on every turn or every day. Persist the next due day under the existing world expedition scheduler so saves, reloads, and multi-day advances do not cause repeat or missed runs.
3. Prefer a party that offers the member better interpersonal relationships (Trust/Bond), fame/renown, reputation, and organization/cohesion. Existing party-level explicit organization/cohesion/morale data should be honored when present; otherwise derive a lightweight cohesion/organization estimate from the existing member relationship records rather than introducing a second organization system.
4. A character must be strongly motivated to leave a party when their Trust/Bond toward the leader or fellow members is severely damaged, especially when existing relationship records show a betrayal. Low Trust/Bond is on the game's 0–100 scale; do not interpret it as a signed numeric score. Relationship direction matters: use the member's relationship toward the teammate and account for the teammate's reciprocal relationship where useful.
5. Restrict transfers to existing parties in the **same country**. This task is party reorganization, not country migration. Do not create parties, change country affiliation/population, or transfer a member into a party belonging to another country.
6. Only move living, active, available named adventurers. Do not move characters or parties that are travelling, in combat/encounters, awaiting a world-raid resolution, on an intelligence/raid mission, or otherwise unavailable. Do not disturb any in-flight expedition roster or mission roster.
7. Preserve valid party sizes and references: parties remain within the existing 2–20-member model; do not reduce a source below two members; do not exceed a destination's 20-member limit; keep every member ID unique across party rosters; update both party `memberIds` arrays and the character's `partyId`; replace a departing leader with a remaining member. Country-wide active/adventurer population counts remain unchanged.
8. Keep the pass bounded: evaluate only on its due 10-day cadence, select only worthwhile moves, cap the number of transfers per pass/country, and prevent a party from repeatedly sending or receiving multiple members in one pass. Use deterministic seeded selection so the same save/seed/day does not reroll membership decisions.
9. Preserve all unrelated systems: party goals, party decision scheduling, raids, migrations, guild affiliation, combat, intelligence, and existing relationship progression. Do not create a parallel relationship store or duplicate full-world registry.

### Acceptance criteria

1. A new/legacy scheduler initializes an additive next-reorganization day and does no party-member scan before it is due; after each pass it advances the due day by exactly ten in-game days, including when the world advances across multiple days in one call.
2. An eligible member can move to a better same-country party based on the combined relationship, fame/renown, reputation, and organization/cohesion appeal. Members with severely low Trust/Bond toward their current party, especially a leader/teammate who betrayed them, receive a strong leave preference and can leave even when the destination's non-relationship appeal is only comparable.
3. Members with healthy relationships do not churn between parties for negligible differences. Parties do not reshuffle randomly when no reasonable improvement exists.
4. Active missions, expeditions, encounters, unavailable/dead members, non-active parties, source parties with only two members (unless a safe reciprocal exchange is explicitly implemented), and full destination parties are protected.
5. Every successful move updates both party rosters and the member's `partyId`, repairs the source leader if necessary, preserves country membership/population counts, and produces no duplicate, orphaned, or oversized roster entries.
6. Work is bounded by the due cadence and a documented small transfer cap; no per-turn optimization loop or scan of world territories is introduced.
7. Add focused deterministic regression tests for cadence, relationship/fame/organization preference, betrayal/low Trust/Bond motivation, active mission/travel guards, size/cap limits, leader replacement, and roster consistency. Run relevant tests and syntax checks, record actual outcomes and commit SHAs in `IMPLEMENTATION_LOG.md`, and document only confirmed durable rules in `DESIGN_DECISIONS.md` / `SYSTEMS.md`.
8. No save schema/version migration and no unrelated game balance or scheduler behavior changes.


### Extension: Vassal character health baselines are part of the same health rebalance

The shared summon catalogue does not cover the separate `VASSAL_RACE_BASELINES` used for named Vassal characters. Treat these as included in the current user request: retain the Human Vassal base at the canonical 45 HP anchor; replace legacy arbitrary race HP values with race-relative baselines derived from the calibrated, rank-normalized creature-family HP pools, normalized against the Human-family median and anchored back to 45 HP. Apply the Vassal profile's own size, authored natural damage, and Tank role as bounded durability factors so larger/stronger Vassal races do not collapse to near-identical HP. Remove the Slime Vassal 1,000,000-HP override. Keep existing Vassal level/rank growth, race damage, speed, size, roles, relationships, and recruitment rules unchanged. Existing saved Vassals must keep their health percentage when their max HP is refreshed by normal hydration. Regression-test all supported Vassal races, Human=45, Dragon above the Human anchor, smaller Fairy below it, finite non-immortal Slime HP, rank/level scaling, and preservation of saved HP ratio.

Also ensure the creature HP reference applies the actual rank-specific Power and Magic stat ranks. The race creature stat assignment order is `Magic, Mana, Body, Power, Knowledge`; thus S-rank roots have Magic/Mana at S and Power/Body/Knowledge at A. Physical and magical reference lanes must use the corresponding stat multipliers separately rather than assuming both attributes share the overall creature rank.

## 2026-12-26 — Rival Demon Lord world-battle ownership, combatant stat fidelity, and progression persistence

**Status:** Approved implementation scope; specification committed before gameplay/source edits.  
**Base main commit:** `81bcb009c261b4740c90d50128b5fb9589b9ccb4`.  
**Save compatibility:** Preserve existing save format; no schema migration or version bump.

### Confirmed requirements

### User clarification — Vassal intelligence unlock

- The Demon Lord learns that Vassals can undertake field-intelligence expeditions as soon as either Knowledge reaches D rank or the Demon Lord reaches level 3. Meeting either condition is sufficient; A-rank Knowledge is not required.
- The loyal Vassal's own level-10 minimum, required equipment and sufficient supplies remain prerequisites to actually dispatch that Vassal. They do not delay discovery of the feature.
- Cover both independent unlock paths, the pre-unlock state, and the retained Vassal operational checks in regression tests.

1. **Use the actual combatants and their own combat data.** The world autoresolver receives the individual members actually assigned to each battle. Every member's own stat ranks and investments/progress, current level/rank, equipment, damage and spell inputs, available skill data, size, health pool/count, resistance/defence fields, veterancy, and creature profile must remain attached to that member throughout power calculation and result persistence. Do not average a party's stats, replace individual values with owner-level values, or use `unitKey` as a stat record. `unitKey` is only the canonical creature-catalogue identifier used to load the correct creature form/profile and its abilities.

2. **Preserve the exact rival roster ownership.** Rival Demon Lord units, Vassals, and attached unit stacks must carry transient owner-Demon-Lord identity into the resolver so kill credit can be attributed to the correct persistent owner. This owner marker is battle context metadata; it must not become a duplicate ownership registry or be required as a new save field.

3. **Correct passive Demon Lord XP ownership.** When the Demon Lord is absent from the battle, only kills credited to that Demon Lord's own participating units/Vassals can generate their passive share. Award 2% of the victim's existing calculated kill XP when the battle takes place in that same Lord's territory, otherwise 1%. The share is additive to the participating unit/Vassal's normal battle XP, is credited to that exact Lord's authoritative simulation record (not automatically to the player), and does not generate extra Veterancy. If that same Lord actually participates in the battle, that Lord receives no passive share. External Adventurers and another Lord's units must not be attributed to the wrong owner. Preserve the existing player-owner behavior and existing kill-XP formula.

4. **Round-trip awarded progression through the canonical engine helper.** Rival roster write-back must use the engine's existing shared world-battle progression-copy helper rather than maintain a second divergent progression-field list. Persist each actual combatant's awarded XP/total XP, level, SP, stat ranks/investment/progress and other actual stat fields, current rank, creature catalogue identity/profile fields, skills where applicable, and existing Veterancy state. Keep combat condition/status/injury/equipment synchronization as it is. Ensure attached Vassal proxy and stack records remain synchronized with their canonical Vassal/stack owners.

5. **Process creature evolution on the owning rival's normal simulation turn.** World raid combat must award the existing battle XP, stat-point investment, and Veterancy but must not add a second evolution/milestone tracker or attempt to run a tactical creature-profile simulation. A rival creature that crosses an evolution level threshold in a world battle retains its actual level and invested stats; its owning Demon Lord's next normal simulation turn advances it to the catalogue form appropriate for that level. The changed `unitKey` identifies the current creature catalogue profile; it is not a second set of stats. Load the evolved form's catalogue profile/abilities through the existing hydration path without re-awarding battle XP, SP, or Veterancy.

6. **Keep Human Adventurer progression on the existing shared route.** Battle XP must continue through the existing character progression function so eligible named Adventurers level, auto-invest stat points, specialize, and unlock class skills through the existing class progression system. Do not create a second continuously running Adventurer progression process. Add regression coverage confirming the existing route remains effective and awards progression once.

7. **Keep strategic autoresolve lightweight.** The world battle remains the existing aggregate strategic calculation; do not simulate individual active/passive skill effects, tactical healing, buffs, debuffs, control, or tactical turns as part of this task.

### Acceptance criteria

- Regression tests prove that battle power uses each participating rival member's own combat stats/equipment/profile inputs and that the round-trip preserves those values and progression fields for the correct persistent unit/Vassal/leader.
- Regression tests prove passive XP is awarded to the correct absent rival owner for that owner's unit and Vassal kills at 2%/1%, is suppressed when that owner is in the battle, is not credited for external/other-owner kills, and creates no duplicate Veterancy.
- Regression tests prove battle XP, SP/stat investment, level and Veterancy survive rival roster write-back and reload; an evolution threshold is resolved once on the owner's next normal turn using the saved level and current `unitKey`.
- Regression tests prove named Adventurer battle XP continues to trigger normal level/class-skill progression once.
- Existing battle XP allocation, kill-credit weighting, Veterancy award formulas, player behavior, strategic outcome model, and save compatibility remain unchanged.
- Run focused world-autoresolve, rival-world-raid integration, and Demon Lord simulation tests plus JavaScript syntax checks. Record actual results and all commit SHAs in `IMPLEMENTATION_LOG.md`; update `SYSTEMS.md` and `DESIGN_DECISIONS.md` only for confirmed implemented behavior.


## Current task — Diplomatic cross-border adventurer party and member movement

**Status:** Requirements recorded before gameplay/source-code edits; implementation and regression validation pending.  \
**Date:** 2026-12-26 (America/Los_Angeles).  \
**Verified pre-code main commit:** `d576e002070e03e4edcc540c117d8ec1fccc3077`.  \
**Pre-code specification blob:** `f6b8a389bc57f9850de8841944e0934eaeaf362c`.  \
**Save rule:** Preserve the existing save format. No save-version bump, destructive rewrite, or duplicate party/country/diplomacy registry.

### Confirmed user requirements and implementation scope

1. Extend the existing ten-day named-adventurer party reorganization review. Do not add another daily or per-turn optimizer. Cross-country whole-party and individual-member moves occur only during this bounded review/cadence.
2. Allow two distinct move types:
   - **Whole-party migration:** Move an entire existing party to a different country through the existing world-expedition travel/migration path. Keep its party identity and roster; update ownership/population only after arrival/completion, not at dispatch.
   - **Individual transfer:** Move one active named adventurer from their source party into an existing foreign party in a different country. Update the member's country and party IDs, both party rosters, and both countries' active/adventurer/population counts.
3. Cross-border movement is permitted only when the destination explicitly permits foreign adventurers and the source/destination countries have a reciprocal friendly, cooperative, or allied stance. Reuse the current Order foreign-adventurer permission and bilateral country-relationship data; do not invent diplomacy treaties or treat one-sided friendliness as mutual cooperation. Hostile, at-war, unfriendly, neutral, missing, or one-sided relationships block foreign movement.
4. Favor countries with better standing/opportunity. Include source and destination country reputation/attractiveness as well as party fame, renown, reputation, organization/cohesion, and the member's directional Trust/Bond fit. Country-level bilateral cooperation is an eligibility gate, not an invitation to move into a hostile/closed destination.
5. Poorly governed/low-reputation countries should be more likely to lose whole parties or individual members to a more favorable, mutually friendly/cooperative destination. Friendly countries may also occasionally exchange members/parties to reinforce or help each other even when the source is not at the absolute reputation floor, as long as the destination is demonstrably more attractive and accepts foreign adventurers.
6. Keep the chance genuinely small for ordinary voluntary cross-border movement. Severe member-level betrayal or very low Trust/Bond may increase an individual's willingness to leave, but must never override country-level diplomatic permission. Whole-party exodus is more likely from very low source-country reputation and requires a meaningful improvement in destination standing/attractiveness.
7. Preserve the existing same-country reorganization behavior, ten-day cadence, transfer cooldowns, deterministic seeded decisions, bounded candidate scans, and move caps. Cross-border activity must share/enforce those per-pass budgets rather than multiply work with a new full-world scan.
8. Only active, living, available party members and active parties may move. Exclude parties/members on a raid, intelligence mission, migration, travel, encounter, tactical resolution, or any other unavailable status. Prevent whole-party and individual movement from selecting the same party/member in one review.
9. Preserve valid rosters: whole-party migration maintains its ID and all members; individual transfers require the source party to retain at least two members, destination capacity at or below 20, unique member IDs, and correct leader succession. Do not change vassal/government-head records through this field-party path.
10. Country accounting must remain consistent. A cross-border individual transfer removes exactly one adventurer from source `adventurerIds` and source current/active/adventurer counts, adds exactly one to the destination, updates the member's `countryId`/`country`/`partyId`, and leaves global population/active totals unchanged. Whole-party migration keeps using the existing arrival-time accounting path exactly once. Rebuild country rank pools after a completed move.
11. Emit bounded scheduler/event history for party migration dispatch/completion and individual foreign transfers, including source/destination country and party IDs and the reason.
12. Do not change existing player manual diplomacy controls, diplomatic relationship progression, party mission behavior, save compatibility, or the already-implemented same-country party movement.

### Acceptance criteria

1. No cross-border move occurs without reciprocal friendly/cooperative/allied country stances and explicit destination foreign-adventurer permission. Tests cover every eligible stance, one-sided stance, missing stance, hostile/at-war, and denied entry.
2. A low-reputation country can occasionally send a whole party to a more attractive friendly destination through the existing expedition/migration path; the party remains in its source country while in transit, then all party/member country references and population counts change once on arrival.
3. An individual can occasionally move into a stronger existing party in a more attractive foreign country; both rosters, member country/party IDs, leader succession where applicable, country active/population/adventurer counts, and rank pools are consistent.
4. Better country standing/party appeal increases destination preference. Ordinary moves remain uncommon and deterministic. Severely unhappy or betrayed members are more willing to move, subject to diplomatic permission and capacity.
5. Friendly/corporative exchange may happen without an extremely low source reputation when the destination is clearly more favorable; bad-standing countries have a stronger exodus tendency. No movement occurs when destination is not meaningfully better.
6. Party/member availability, capacity, roster uniqueness, source minimum size, per-pass caps, member cooldown, and same-day duplicate-transfer protections are tested.
7. The review remains on the ten-day cadence and bounded candidate budget; no new per-day full-registry scan is introduced beyond the existing migration processing.
8. Run focused world-raid scheduler and world-expedition tests plus JavaScript syntax checks. Record exact results, files, and commit SHAs in `IMPLEMENTATION_LOG.md`; document confirmed durable rules in `SYSTEMS.md` and `DESIGN_DECISIONS.md`.
9. No save schema/version migration and no unrelated diplomacy/game-balance changes.


## Current task — End-to-end rival Demon Lord and ORDER intelligence lifecycle integration tests

**Status:** Requirements recorded before test/source changes; implementation and validation pending.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-change main commit:** `143dc0f6c24acc2f879729591cd7e05a33b102a0`.  
**Pre-change specification blob:** `68fd26b153f7c6b214660ab68d1dfd078ebf30ce`.  
**Scope:** Integration-test coverage first. Do not silently alter gameplay rules or weaken existing tests to make this scenario pass.  
**Save rule:** Preserve the current save format and IndexedDB schema/version. No save migration, version bump, or new persistent registry.

### Why this coverage is needed

The existing tests validate important individual bridges, but they do not establish that the persistent game completes a multi-system, multi-turn lifecycle. The existing rival raid/intelligence, strategic simulation, world expedition, world autoresolve, and ORDER intelligence tests must remain; these new tests exercise their real production entry points together.

### Confirmed requirements

1. Add a deterministic, end-to-end rival Demon Lord lifecycle test that exercises this ordered chain:
   - Generate a rival through `DemonLordSimulation.generateCohorts` using the canonical creature-template catalogue and deterministic world seed.
   - Run the real `runRivalTurns` / `DemonLordSimulation.processDueCohorts` strategic cycle and prove that it makes and persists actual strategic growth (not merely that a callback was invoked).
   - Exercise a legal intelligence-gathering path through the real engine. The test must begin with no fabricated `knownDungeonIds`, no prewritten rival field report, and no prefilled dungeon dossier. Any expedition-capable Vassal, Knowledge rank, country contact, supplies, or other prerequisites must be explicit and valid for the scenario; do not bypass engine eligibility checks.
   - Complete the intelligence operation through the real report/dossier completion code and prove that fresh report-derived knowledge, rather than a manually injected target ID, is what makes the dungeon eligible.
   - Register/refresh the rival actor and let `WorldRaidScheduler.processDay` autonomously choose and dispatch the known target through `WorldExpeditions.dispatchNPC`.
   - Advance the real expedition through its scheduled travel/arrival path. Resolve the arriving raid with `GameEngine.resolveWorldRaidBattle`; do not substitute a mock battle result.
   - Prove actual battle XP allocation and Veterancy events occur for the correct rival-owned participating units/Vassals; normal level-up/SP allocation and stat investments are reflected in their authoritative records. Include the applicable shared-stack/proxy synchronization where the selected roster contains those records.
   - Write the updated Lord/simulation record through the production Demon Lord database persistence adapter, reconstruct the runner/database adapter as a fresh turn would, reload by the namespaced record key, and verify XP, level, stat ranks/investment/progress, Veterancy XP/stars/SP and allocated points, creature identity/evolution state, report/dossier and scheduler state that are supposed to persist.
   - Run the next due strategic turn from the reloaded record and prove that it consumes the saved state without duplicate XP/Veterancy awards or loss of its fresh intelligence.
2. Add an ORDER lifecycle integration test that:
   - Starts from a real initialized ORDER country and active named-adventurer party, with a dungeon target hidden from that country and not publicly targetable.
   - Uses the real `startAdventurerIntelOperation` and `tickIntelOperations` completion path to generate the country-owned report and dossier, rather than inserting report/dossier objects directly.
   - Verifies the report and dossier satisfy the real confidence/freshness checks for that country only; another country's lack of access remains intact.
   - Advances the real world raid scheduler after the party returns and proves an eligible ORDER party actually selects and dispatches toward the newly report-authorized dungeon through the normal expedition path. The target must not become eligible before the report.
3. Use deterministic seeds, controlled fixtures and deterministic battle rolls where necessary. Assertions must check observable state transitions and persisted records, not only helper return values or event names.
4. Exercise the actual production `runRivalTurns`, `DemonLordSimulation`, engine, `WorldRaidScheduler`, `WorldExpeditions`, and database adapter boundaries. For IndexedDB, exercise the production database helper implementation and the real `DemonLordSimulation.recordKey` namespace with a persistent test IndexedDB implementation/adapter; a disposable in-memory `io.saveRecords` mock alone does not satisfy the persistence requirement.
5. Keep setup assumptions visible. Newly generated Lords currently begin at level 1, with all five base stat ranks at E and no Vassals. Vassal intelligence feature awareness is unlocked by either D-rank Demon Lord Knowledge or Demon Lord level 3, whichever is reached first. The field expedition itself still requires a loyal Vassal who is level 10 or higher, has the required equipment, and has sufficient supplies; these are operational-readiness checks, not feature-discovery gates. Do not quietly upgrade these requirements or seed target knowledge merely to force a green test. The test must either reach intelligence through an existing legal in-game route (including available country intelligence trading) or explicitly model a legitimate established-rival precondition. Also retain a separate fresh-generation reachability assertion/diagnostic so a prequalified fixture cannot conceal a new-rival progression dead-end.
6. Keep this as an integration-test task unless execution reveals a genuine production gameplay defect. If a gameplay-code correction is necessary, preserve the failing end-to-end assertion and document the exact defect and proposed production files/behavior before changing gameplay code; do not weaken the test to make it green.
7. Add the new integration test file to the repository's configured GitHub Actions test command. Run the new lifecycle tests, all directly related existing tests, the complete configured suite, and relevant JavaScript syntax checks.
8. Update `IMPLEMENTATION_LOG.md` with the exact changed files, test commands/results, any unresolved failures, and the spec/test/code commit SHAs. Update `DESIGN_DECISIONS.md` only if implementation confirms a new durable gameplay rule; a test-only coverage addition does not itself warrant a design decision.

### Acceptance criteria

- The rival test proves every stage in order, with the report-derived target ID as the causal bridge between intelligence and autonomous raid selection.
- The raid uses a real `WorldExpeditions` journey and the real world autoresolver; the battle report contains nonzero, correctly attributed normal XP and Veterancy progression for a surviving rival unit/Vassal.
- At least one participating progression owner crosses a normal XP level threshold and the appropriate normal or Veterancy stat-point investment is visible in saved authoritative records. No progression award is duplicated across attached stack/proxy mirrors.
- After a production-adapter database write and reload, progression and report-derived knowledge remain present; the next due strategic turn executes from that reloaded record and does not reset or double-award progression.
- A fresh ORDER intelligence mission produces its own country report/dossier; only that country gains target authorization; the scheduler dispatches toward the newly known target only after the report is completed.
- No prewritten rival `knownDungeonIds`, directly injected rival report/dossier, mock combat outcome, or transient-memory-only save is accepted as a substitute for the relevant production path.
- Existing tests continue to pass; the complete configured suite is green; no save-format change, schema/version bump, or unrelated gameplay/balance change is introduced.


## Current task — Deterministic party departure after recorded betrayal or abandonment

**Status:** Implemented and verified on `main`. GitHub Actions run #1658 (`52191865245`) passed all 500 tests; JavaScript and embedded dungeon-page syntax checks passed. The final source/test commit is `0e445be40204ad18526fcd1db184da9cfed765bf`.  
**Date:** 2026-12-26 (America/Los_Angeles).  
**Verified pre-change main commit:** `3e480e510e69706b3078ce4167e92dfc9bbf8412`.  
**Save rule:** Preserve save compatibility. Do not change IndexedDB schema/version or introduce a save migration.

### Existing gap

The current party reorganization code recognizes a betrayal relationship only as a high-propensity tier and still applies a 90–96% random transfer roll. It also retains ordinary destination-improvement and party/member eligibility constraints that can prevent departure. The profile currently does not treat recorded abandonment as an equivalent reason to leave. The engine's betrayal and abandonment record functions already know the affected victim IDs, but the named-adventurer conduct record does not currently retain a direct victim-to-offender link for party reorganization to consume.

### Proposed confirmed behavior

1. A named Adventurer who is directly recorded as the victim of a party member's betrayal or abandonment must leave that party at the first safe reorganization opportunity. This is a deterministic 100% departure rule, not a probability bonus.
2. Persist the exact offender ID on the affected victim's existing conduct record when `recordBetrayal` or `recordAbandonment` runs. The scheduler must match that recorded offender to a current party member; an unrelated betrayal/abandonment elsewhere must not cause false departures. Existing saves without these optional arrays remain readable; no schema/version migration is allowed.
3. A betrayed/abandoned member bypasses the ordinary party-switch random roll, destination-appeal improvement threshold, and 20-day party-change cooldown. They must not remain in the offending party merely because the destination is only similarly ranked or a random roll failed.
4. Prefer the best available destination party. Same-country reassignment remains subject to ordinary active-party, availability, capacity, uniqueness, and roster-integrity checks. A foreign destination remains subject to the existing reciprocal friendly/cooperative/allied stance and explicit destination foreign-adventurer permission; forced departure must never bypass diplomacy or border-entry rules.
5. If no eligible destination party can accept the member during that review, remove them from the offending party and leave them as an active unassigned adventurer (`partyId: null`) in their current country. Preserve their country affiliation, adventurer registry entry, population/active counts, and rank pools. Do not silently retain them in the offending party.
6. Resolve any source-party singleton/disbanding case safely using the game's existing party lifecycle conventions. Do not leave duplicate or orphaned roster membership, stale leader IDs, or a party record in an invalid state.
7. A member whose Trust/Bond is low without a recorded direct betrayal/abandonment retains the existing probabilistic party-choice behavior. The new deterministic rule is reserved for the explicit recorded event.
8. Keep the bounded ten-day scheduler review and existing per-country transfer caps; do not add a daily full-registry scan or alter whole-party migration behavior.

### Proposed implementation files and tests

- `engine.js`: record exact victim/offender links for betrayal and abandonment in existing Adventurer conduct data.
- `world-raid-scheduler.js`: recognize direct betrayal/abandonment, force departure without chance/appeal/cooldown vetoes, apply destination and unassigned fallback, and maintain source/destination roster integrity.
- `tests/world-raid-scheduler.test.cjs` plus the existing engine conduct/social regression test file: deterministic 100% betrayal departure, deterministic abandonment departure, no false departure for unrelated offenders, cooldown and low-appeal override, cross-border diplomacy still enforced, no-destination unassignment, and source-party singleton handling.
- `index.html` only if the scheduler script cache token must be refreshed.
- `IMPLEMENTATION_LOG.md`: record exact changed files, tests, results, and commit SHAs after implementation.
- Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` only after the behavior is approved and implemented.

### Acceptance criteria

1. A recorded betrayal targeting a current party member causes that victim to leave the offending party with 100% certainty at the next safe reorganization review, regardless of RNG seed, ordinary cooldown, or destination appeal score.
2. A recorded abandonment targeting a current party member produces the same deterministic departure.
3. A betrayal/abandonment record targeting someone else does not force this member to leave.
4. A legal same-country destination receives the member with both rosters and leadership references consistent. A foreign move still requires all existing bilateral diplomacy and destination-entry checks.
5. When no legal destination exists, the victim is unassigned from the offending party but remains an active Adventurer in the same country; country/global population and active totals do not change.
6. Source parties reduced to one member or zero members are resolved consistently with existing lifecycle rules; no stale party or member references remain.
7. Ordinary strained/low-Trust members continue to use the current probabilistic rules; the existing ten-day cadence, work caps, and whole-party migration behavior remain unchanged.
8. Focused scheduler, engine conduct, migration, and relevant lifecycle tests pass. JavaScript syntax and embedded-page checks pass.
9. No save format, IndexedDB schema/version, migration, or unrelated diplomacy rule changes are introduced.



### User-approved amendment — preserve a two-member minimum after forced departure

The user approved the proposed deterministic betrayal/abandonment departure behavior and specified that a singleton party should be resolved by generating a replacement Adventurer in the world roster and charging that replacement against the country's population.

Implementation interpretation using the engine's existing population model:
- If removing the victim leaves the source party with exactly one member, create one new named Adventurer and add it to the same party.
- Draw the new Adventurer from that country's existing reserve population: decrement `country.reservePopulation` by one, increment `country.activePopulation`, `country.activeAdventurerCount`, and `registry.totalActive`, and add the member to `registry.adventurers`, `country.adventurerIds`, and the party roster.
- Do not increment `country.currentPopulation` or `registry.totalPopulation`: the new Adventurer is converted from an existing country resident, not added as new population. This keeps `currentPopulation = activePopulation + reservePopulation` and global population accounting consistent.
- Use the engine's canonical named-Adventurer constructor and country-order/rank-pool synchronization rather than cloning an existing character.
- If the country has no reserve population available, do not create an unbudgeted resident or allow reserve counts to go negative; retain a valid singleton party until the country has a resident available for conversion.
- The departing victim remains unassigned only when there is no legal party destination; the source party's replacement is a separate new Adventurer and does not reattach the victim.

Acceptance additions:
1. A same-country forced departure from a two-member source party leaves the original survivor plus one newly generated Adventurer in the source party.
2. The replacement has a unique ID, correct country/party affiliation, canonical Human Adventurer profile and registry record, and is included in country adventurer IDs/order pools.
3. Reserve population decreases by exactly one; active Adventurer and active population counts increase by one; current country population and global total population remain unchanged.
4. With no available reserve population, the party remains a valid singleton and all population/active counters remain nonnegative and consistent.


### User clarification — new party belongs to the departing victim, not the source party

This clarification supersedes the previous singleton-replacement interpretation above. The user means that when no existing party wants to or can accept a betrayed/abandoned Adventurer, the departing Adventurer forms a new party as its leader and receives one newly generated Adventurer companion from their own country's population. Do not replenish the old/offending party with a replacement member.

Corrected behavior:
1. At the forced departure review, first search all eligible same-country parties and eligible foreign parties under the existing diplomatic entry rules. A destination is only considered an accepting party if it is active, available, not deployed/on a mission/in travel/in an encounter, has fewer than 20 members, has unique roster membership, and passes the scheduler's compatibility/appeal acceptance gate. An unsuitable party must not be selected merely because it is the only record in the candidate list.
2. If an existing party accepts the departing member, transfer them as already specified. No new party or companion is created.
3. If no existing party accepts them, recruit exactly one new Adventurer from the departing member's own country's existing reserve population, then create a brand-new persistent party containing the departing member first and the new companion second. The departing member is the party leader. Use the engine's canonical Adventurer constructor and persistent-party creation path; the new party gets a fresh ID/name and is included in the country's party roster.
4. Population accounting for the companion: decrement the country's reservePopulation and global totalReserves by one; increment country's activePopulation, activeAdventurerCount, and global totalActive by one. Do not increase or decrease currentPopulation or global totalPopulation: the companion is an existing resident converted from the aggregate reserve pool, not an additional resident. Register the companion under registry.adventurers and country.adventurerIds, and synchronize the country's local rank pool.
5. The old source party does not receive a replacement. If removing the departing member leaves exactly one member behind, dissolve the now-invalid singleton source party, remove its ID from country.partyIds, and leave its remaining member active but unassigned in that same country. If two or more members remain, keep the source party and repair its leader reference if necessary.
6. If no eligible destination party exists but the country has no reserve resident available for the new companion, do not fabricate population, allow negative counts, or leave a one-member party record. The departing member remains active and unassigned; the old source party is still resolved using rule 5.
7. The departing victim's new party must never include the offender unless that offender independently qualifies as a member of a separate destination party; do not move, clone, or reattach the offender as part of new-party creation.
8. Keep deterministic 100% departure, no ordinary cooldown, no destination-improvement veto for leaving the offending party, existing foreign-diplomacy restrictions, the ten-day cadence, and per-country work caps. No save-schema/version change or new persistent registry.

Corrected acceptance criteria:
- A forced victim with no accepting existing party receives a newly created party with the victim as leader and exactly one new level-one canonical Adventurer companion from their own country's reserve.
- The new party has two unique members, fresh party ID/name, correct country affiliation, and both members' partyId fields point to it.
- Reserve decreases by one; active counts increase by one; current country and global total population remain unchanged; registry and local rank pools include the new Adventurer.
- The old party never receives the new Adventurer. If it became a singleton, its record is deleted and its sole remaining member becomes active/unassigned; if it retained at least two members, it remains valid.
- A legal existing party still receives the victim without creating a new party or companion.
- With no destination and no reserve resident, the victim is active/unassigned and no invalid singleton party or population counter is created.
- Add regression coverage for same-country and foreign acceptances, new-party fallback/leadership, source party sizes of two and three, companion recruitment accounting, and empty-reserve fallback.


### Acceptance-gate precision for the corrected victim-led fallback

- An existing same-country or foreign destination party counts as accepting the forced mover only when it passes the existing active/available/capacity/unique-roster/diplomacy rules and the destination appeal is no more than 8 points below the mover's current-party appeal (the established strong-motivation floor). This threshold is used only to decide whether another party accepts them; failure to meet it never blocks the 100% departure and instead triggers the new victim-led party fallback.
- If multiple parties pass, select the highest-scoring party, with deterministic party-ID tie-breaking. The same acceptance floor applies to foreign candidates after applying the existing country-attractiveness bonus. The new victim-led party fallback is used only after all eligible candidates fail this acceptance gate or no eligible destination exists.


### User-approved amendment — rehome the sole survivor of a two-member source party

This amendment supersedes the earlier fallback instruction that left a one-member source-party survivor active but unassigned. The user confirmed that the remaining member must be assigned to another party using the same resolution path as the original forced leaver.

1. If the source party had exactly two members before the recorded betrayal/abandonment victim departs, the second (remaining) member must also be removed from the old party during that same reorganization operation. This applies whether or not the remaining member was the recorded offender; it is a source-party integrity rule, not an accusation that the survivor committed misconduct.
2. Resolve the remaining member independently using the same destination acceptance rules as the original victim: only a currently eligible existing party that is not already touched by this reorganization and that meets the `-8` appeal floor may accept them. Foreign movement still requires reciprocal friendly/cooperative/allied relations and explicit destination foreign-adventurer permission.
3. The remaining member must not join the first victim's destination during the same review, and must not be added to a newly created victim-led party. The two former members are resolved independently so a directly offending member is not silently reunited with the victim through the fallback.
4. If no eligible existing party accepts the remaining member, create a separate new party led by that remaining member, with exactly one newly generated level-one canonical Adventurer companion drawn from the remaining member's current country's reserve population. The victim and the remaining member therefore form separate two-member parties when both require the new-party fallback.
5. Apply the same population accounting to this second companion: country/global reserves decrease by one; country active population, active Adventurer count, and registry global active count increase by one; country current population and registry global total population stay unchanged. Register the companion canonically and refresh the country rank pool.
6. After both former source members have been removed/resolved, delete the old source-party record and its ID from the country's `partyIds`. No singleton source party may remain, and neither former member may be left with a stale old `partyId`.
7. If the source party had three or more members before the victim leaves, do not cascade this rule to the other members: retain the source party with its remaining two or more members and repair its leader reference as needed.
8. The pair resolution is atomic with respect to the existing per-country transfer budget. A two-member source-party case consumes two forced-move slots; if fewer than two slots remain in the current bounded review, defer that source-party departure to the next scheduled review rather than completing only half of the party resolution.
9. If there is no eligible destination and reserve population is exhausted, keep that person active and unassigned, with no fabricated resident, negative population counter, or invalid singleton party. The old source party is still deleted. Process the original victim first, then the remaining member, so reserve allocation is deterministic if only one companion can be recruited.

### Additional acceptance criteria

- For a two-member source party, both original members leave the old party. Each is independently transferred to a different eligible existing destination, or independently becomes leader of a new two-member party with a newly generated companion, or remains active/unassigned only when no accepting party and no reserve companion are available.
- Neither member is reattached to the other member's just-created new party or to an already-touched destination party in the same review.
- The old party record and country party-list entry are removed after the pair is resolved; all Adventurer country/party references, leader IDs, rosters, registry entries, active/reserve counters, total population, and rank pools are consistent.
- A three-or-more-member source party retains its unaffected members and is not dissolved.
- The two-member pair is never partially processed when the bounded per-country move budget cannot accommodate both forced moves.
- Add scheduler/engine regression cases for: victim and survivor each accepted by distinct existing parties; one accepted and the other receives a new party; both receive separate new parties; one companion available for both; no reserve for either; a three-member source remains intact; save/reload compatibility and country/global accounting.
- Keep the ten-day cadence, existing foreign-border checks, appeal acceptance floor, deterministic departure, save format, and IndexedDB version unchanged.


### Current-chat request — Dungeon TEST menu debug controls (2026-12-27)

This section records the current-chat request and its approved implementation. It is not a permanent gameplay-design decision; the controls are development-only and remain scoped to the dungeon TEST menu.

#### Requested controls

Add the following controls to the existing **TEST** menu on the dungeon screen:

1. **Set Player Level 10** — immediately place the player Demon Lord at level 10 without meeting normal XP or kill requirements.
2. **Set Player Level 1** — immediately return the player Demon Lord to level 1.
3. **Reveal All World Intel** — grant the player complete intelligence coverage for every registered country, its ruler/government head, every registered Adventurer party and its members, and every rival Demon Lord in the active world's persistent Demon Lord cohort database.
4. **Wipe Player Intel** — remove the player's acquired intelligence records for the above world entities.
5. **Infinite AP toggle** — when enabled, set the player's current AP to 1,000,000; when disabled, restore current AP to the player's normal AP maximum. This is a large one-time AP grant while enabled, not a separate AP regeneration mechanic.

#### Implemented boundaries

- Keep all controls inside the dungeon screen's existing TEST tab; do not add them to the normal player-facing navigation.
- Treat the player-owned intelligence under `state.world.intelligence.demonLord` as the target for reveal and wipe. Country dossiers include their ruler/government-head facts; party dossiers include party and member facts. Add a player-owned Demon Lord dossier bucket for rival Demon Lords, since the current dossier model has no dedicated Lord bucket.
- Read rival Demon Lord identity/progression/intelligence-summary facts from the active world's existing persistent cohort database. Do not create, edit, or delete rival Demon Lord records as part of either intel action.
- Keep ORDER country intelligence and other NPC Demon Lord intelligence separate and unchanged. Wiping player intel clears the player's acquired reports, dossiers (including the new Demon Lord bucket), collected bestiary entries, the player's hidden-signal discovery markers, and the player's market-delivery ledger entries; it does not cancel currently active field operations or erase Knowledge-derived lore/mechanics.
- The level controls change the player's level and reset current XP/recalculate the next-level threshold. They do not fabricate kill records, grant or roll back per-level SP/AP/DP rewards, erase skills, change race choice, or alter territory/world state. This keeps the controls narrowly scoped to setting the level for tests.
- The AP toggle changes only current player AP. Its UI toggle state is runtime-only; the granted AP value continues to use the existing save system. No save-format or IndexedDB schema migration is intended.
- Show a clear result/error message after each action, including counts of countries, parties, and rival Demon Lords revealed. Show acquired dossier totals for countries/rulers, parties, and rival Demon Lords in the normal Intelligence screen.

#### Acceptance criteria

- All five controls appear and work in the dungeon TEST tab and nowhere in normal navigation.
- Level controls set the player to exactly level 10 or level 1 immediately, without XP/kill gates; current XP and the next-level threshold match the selected level.
- Reveal All World Intel covers every country and ruler, every Adventurer party and its registered members, and every rival Demon Lord in the active cohort database; player-owned dossier entries are marked fully known (level 5 / 100% confidence).
- Intel reveal does not mutate ORDER intelligence, rival Demon Lord records, or any NPC-owned intelligence.
- Wipe Player Intel removes the player's acquired reports, all player dossier categories, the collected bestiary, player hidden-signal discovery markers, and player market-delivery ledger entries while leaving ORDER/NPC intelligence, active field operations, and Knowledge-derived lore/mechanics intact.
- The Intelligence screen displays the acquired country/ruler, party, and rival Demon Lord dossier totals after reveal and after wipe.
- Infinite AP ON sets player AP to 1,000,000; OFF restores AP to the current normal AP maximum. Spending AP after enabling it remains supported by the existing AP system.
- Existing game saves remain loadable and savable without a format-version, schema-version, or IndexedDB upgrade.
- Add automated regression coverage for TEST-tab rendering/wiring, both level settings, complete reveal/clear isolation, Demon Lord cohort loading, and AP toggle on/off behavior.


### Implementation verification — forced betrayal/abandonment departure

- Implemented the victim-led new-party fallback and the additional two-member-source survivor rehoming rule.
- A two-member source party resolves both members independently and atomically; each may join a distinct eligible destination or create a separate new party with their own level-one reserve companion. The old party is removed.
- A source party with three or more members keeps its remaining members together. No-reserve fallbacks stay active/unassigned.
- Reserve-to-active population accounting is performed through the canonical engine Adventurer constructor and rank-pool synchronization. No total population increase, save-format change, IndexedDB migration, or schema-version bump.
- Final verified code/test head: `0e445be40204ad18526fcd1db184da9cfed765bf`.
- Final GitHub Actions verification: run #1658, ID `52191865245`: **500 passed, 0 failed**; JavaScript syntax and embedded `index.html` / `dev.html` syntax checks passed.
#### Implementation verification

- Implemented in engine.js, dev.html, and index.html; regression coverage is in tests/dungeon-test-menu.test.cjs and is included in the Tactical skill AI workflow.
- Exactly five controls are present in the dungeon TEST tab; normal world navigation remains unchanged.
- Rival Demon Lord dossiers are built from the active world's persistent cohort database. The database records are read-only during reveal, and player intelligence remains separate from ORDER and other NPC intelligence.
- Wiping player intel also clears only the player's hidden-signal discovery markers and player-keyed market delivery ledger entries, allowing later re-discovery/re-sharing without changing other owners' records.
- The Intelligence screen reports acquired dossier counts for countries/rulers, parties, and rival Demon Lords.
- GitHub Actions run #1667 (run ID 52192494003), code/test head f1e8895014310d6f17e245e3c056acf7334ca06a: 505 tests passed, 0 failed. Engine JavaScript, inline index.html, and embedded dev.html syntax checks passed.
- No save-format/version, engine state schema, or IndexedDB version migration was introduced.


## Cloud-save implementation follow-up

- User approved the complete login-free single-player cloud-save design, including the public shared-save access trade-off.
- Source changes: `cloud-save.js`, `cloud-save-config.js`, `index.html`, and `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql`.
- Tests: `tests/cloud-save.test.cjs`; CI now syntax-checks the cloud adapter/config and includes these tests.
- The cloud snapshot record graph includes the main save, its Adventurer chunk references and chunk payloads, and all records for its saved rival Demon Lord database ID. Restore writes the complete graph into existing IndexedDB and retains the current engine loader/serialization format.
- Revision CAS prevents a stale device from silently replacing a newer cloud head. Explicit conflict controls let the player load the current cloud save or deliberately replace it with the local copy. Previous two completed revisions are exposed as recovery actions and restore forward as a new revision.
- Existing IndexedDB database version 1 and game save format are unchanged.
- Supabase activation requires a project URL, publishable key, and running the committed migration. No secrets are stored in the repository.
- **CI result:** GitHub Actions run #52196782437 on source commit `aad3342f4a56ec85ef08b7a2c3861d9a646de531` passed **521 tests, 0 failed, 0 skipped**. Cloud adapter/config and embedded page JavaScript syntax checks passed.


### Current external activation state — 2026-12-27

- Supabase project URL and publishable browser key are configured in `cloud-save-config.js` (commit `32cbfb5a1fd79d85dbdc72e91b606ac4e6461493`).
- The complete SQL migration at `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql` still needs to be executed in the project's Supabase SQL Editor. Do not mark cloud sync as live until that succeeds and an end-to-end save/load has been verified.


### Supabase migration execution update — 2026-12-27

- User confirmed the complete SQL migration ran successfully in Supabase SQL Editor (`Success. No rows returned`, expected for the migration).
- Project URL and publishable key are present in `cloud-save-config.js`; CI and the GitHub Pages deployment for the current documented `main` head succeeded.
- Remaining acceptance check: open the deployed game, verify the cloud head is read, create a save, and load it from a second device/browser. Cross-device runtime round-trip is not yet independently verified.

## 2026-12-28 — Rival Demon Lord shared-world context copy-once correction

### Confirmed requirements and acceptance criteria

- During one strategic cycle, a given in-memory rival Demon Lord simulation receives the shared world context at most once for the same context object. Repeated calls to `attachRivalDemonLordDiplomacyContext` for that same simulation/context pair must not deep-clone the canonical shared context over the Lord's current in-progress simulation state.
- This preserves that Lord's changes across its successive action-discovery and action-execution callbacks. In particular, wallet changes, acquired/sold intelligence, market transactions and delivery-ledger entries, treaties, proposals, history, and country diplomacy updates must survive until the Lord's end-of-cycle merge.
- The completed Lord's shared-world deltas must still merge into the canonical shared context. A different Lord simulation must attach from that current canonical context and observe already-merged shared changes; its own simulation remains isolated from the first Lord's in-progress state.
- Keep the existing private-save boundary: shared Adventurer registry, country intelligence, market ledger, and canonical diplomacy remain outside each Lord's private simulation save. Preserve per-Lord private relationships and diplomacy-private state.
- Apply the targeted cache-key refresh consistently to the page's `rival-runner.js` import, the Worker constructor URL, and the Worker import of `rival-runner.js`.
- Add regression coverage proving that a repeated attach on the same simulation does not replace its in-progress shared-world edits, that the existing end-of-cycle merge publishes those edits, and that a separate Lord sees the published canonical state.
- Preserve all strategic decisions, action eligibility, AP costs, turn scheduling, battle/raid behavior, and all existing saved-game data. Do not change the save serialization format, IndexedDB database/schema/version, cloud-save protocol, or introduce a migration.

### Implementation boundary

- Apply Claude's supplied `lord-speed-fix.patch` to the latest `main` source rather than replacing current `rival-runner.js` with the separately supplied older full-file copy.
- The expected runtime source changes are limited to `rival-runner.js`, `index.html`, and `rival-worker.js`; add the focused regression assertion in `tests/rival-diplomacy-ai.test.cjs`. Record actual verification results and commit references in `IMPLEMENTATION_LOG.md` after implementation.


## 2026-12-28 — Make starting-skill catalogue resilient to static-host 503 responses

### Confirmed requirements and acceptance criteria

- The player character-creation screen must continue to provide its ten required S-rank Aura Knight starting active-skill choices when the browser's request for `data/class_catalogue.json.gz.b64` receives a transient or persistent HTTP 503 response.
- Keep the existing 185-class catalogue data and the existing generated skill catalogue as the source of truth. Do not alter skill names, IDs, definitions, costs, class identity, eligibility, or the selected starting-skill behavior.
- The browser loader must make a small bounded number of retries for a failed remote catalogue request, then decode a bundled copy of the current compressed catalogue if the remote request remains unavailable. The bundled data must be validated by the same 185-class completeness check before publication.
- Successful remote loading must remain supported. The loader must set `GameClassCatalog`, `GameSkillCatalogue`, and `GameClassCatalogLoaded` consistently for either the remote or bundled path, and `GameClassCatalogReady` must resolve to the validated catalogue.
- Character creation must continue to expose exactly ten valid S-rank Aura Knight active skills when fallback loading succeeds; it must not silently substitute another class or skill pool.
- Add regression coverage that simulates an unavailable/503 remote asset and verifies that the bundled fallback builds the complete class/skill catalogue and yields all ten Aura Knight starting choices. Retain existing character-creation/save compatibility assertions.
- Refresh the class loader script cache key in `dev.html` and the dungeon iframe cache key in `index.html` so deployed clients receive the corrected loader.
- Scope is limited to the catalogue loader, its cache keys, the focused character-creation regression tests, and this spec/implementation log. Preserve all gameplay rules, balance, save data, save serialization, IndexedDB schema/version, cloud-save protocol, and existing save compatibility. Do not introduce a save migration.

### Implementation boundary

- Base all edits on the current `main` branch and the live `data/class_catalogue.json.gz.b64` asset; do not use an archived catalogue or a stale build.
- Keep the existing remote asset as the preferred source. Use the embedded compressed copy only after bounded remote retries fail, and validate/decompress it through the same catalogue parser as the remote response.
- Record the final commit, cache-key values, test results, deployment status, and any remaining runtime limitation in `IMPLEMENTATION_LOG.md`.

## Current task — Demon Lord surrender, annexation, and Vassal conversion (2026-12-28)

**Status:** Requirements recorded; implementation not yet started.  
**Verified pre-code `main` head:** `9096fe67b7d41354ae16a8024fbcf5a46425bd89`.  
**Requirements source:** The user's explicit instructions and approval in the current conversation. The original implementation proposal was approved with the following corrections: accepted surrender always uses the divided outcome; surrendered Lords' former Vassals become ordinary units; and a surrender during active combat must immediately show a popup in that combat screen.

### Confirmed requirements

1. **Surrender entry points**
   - A Demon Lord may offer surrender through the Diplomacy interface.
   - A Demon Lord may offer surrender during an active combat encounter against an opposing Demon Lord or that Lord's Vassal-led force.
   - Combat surrender is an offer/decision event, not a report that the surrendering Lord has already died. A Demon Lord killed in battle cannot subsequently surrender or be restored.
   - Offers must identify the surrendering Lord, the receiving/controlling Demon Lord, the source encounter/war when applicable, and a stable unique offer ID so an offer is resolved at most once.

2. **Acceptance and refusal**
   - The receiving Demon Lord chooses **Accept Surrender** or **Decline and Execute**.
   - When the player is the recipient, the decision is available in Diplomacy. A combat-origin offer must also appear immediately as a blocking popup in the active combat screen; the player must not need to open Diplomacy or wait for another world turn to discover or answer it.
   - The combat popup must pause the current encounter at the decision boundary. It presents Accept Surrender and Decline and Execute, and the encounter resumes only after the choice is resolved.
   - When an AI Demon Lord is the recipient, resolve the choice through the existing rival Demon Lord personality/strategic decision context. Do not leave an AI-versus-AI offer waiting for a player.
   - Declining executes the surrendering Lord. Continue through the existing ordinary direct-Demon-Lord-defeat/conquest rules; this task does not change the troop-loss behavior of a normal kill.

3. **Accepted surrender always uses the divided outcome**
   - Acceptance automatically settles all surrendered holdings as one new divided/satellite territory group. There is no Absorb option, no Absorb/Divide choice screen, and no AI scored choice between the two for an accepted surrender.
   - The surrendering Demon Lord becomes the new group's Vassal overseer. Preserve each transferred territory's dungeon layout under its existing per-territory group layout.
   - Preserve the existing territory-group rule that the receiving Lord's main group must remain staffed by a separate living, available Vassal. The surrendered Lord is assigned to the new satellite group, not used to satisfy the main-group overseer requirement. The level-five territory-group unlock and the existing group/AP efficiency rules remain in force; acceptance must not create an invalid or permanently unstaffed group.
   - A valid accepted surrender is atomic: preflight the recipient's group eligibility, transfer data, territory ownership and AP award before mutating either Lord. An invalid/ineligible acceptance must fail safely without partially transferring the Lord, troops, Vassals, territory, or AP.

4. **Surrendering Lord conversion**
   - Convert the surrendered character from a Demon Lord identity into an ordinary A-rank Vassal of the race he had selected. Examples: Demon Lord Vampire becomes an A-rank Vampire Vassal; Demon Lord Fairy becomes an A-rank Fairy Vassal; Demon Lord Dragon becomes an A-rank Dragon Vassal.
   - Use the canonical ordinary race/Vassal profile, not the Demon Lord race-template identity. Remove Demon Lord-only identity/leadership flags so the character is treated as a Vassal and no longer runs an independent Demon Lord simulation.
   - Preserve the surrendered character's identity/name, selected race, level and accumulated progression, XP/SP/stat investments, skills, equipment, injuries/current health state where valid, and other individual combat data. Set the Vassal's rank/overall rank to A. Do not recreate the character as a level-one recruit.
   - Register the converted character exactly once in the receiving Lord's Vassal records and assign it as overseer of the new divided group.

5. **Transfer of the surrendered Lord's forces and former Vassals**
   - All surviving ordinary units/army stacks owned by the surrendering Lord transfer to the receiving Lord and become part of the new divided group's regular army.
   - Every Vassal previously owned by the surrendering Lord is removed from that Lord's Vassal roster and is **demoted to an ordinary unit** under the receiving Lord. They must not remain Vassals, overseers, or Vassal slots under either Lord.
   - Convert each former Vassal and its existing world/army proxy into one canonical ordinary unit. Remove Vassal-only ownership, proxy, leader, and group-command metadata; reconcile any attached stack relationship so that troop membership is valid without duplicating the character or stack.
   - Preserve each transferred unit/former's Vassal individual identity, race, level/rank, XP/SP/stat investments, Veterancy, equipment, injuries, health percentage, skills, and combat profile. Do not replace individual data with parent-Lord or party-average values.
   - All transferred units and demoted former Vassals are placed in the new satellite group and owned by the receiving Lord. No surviving transferred troops are deleted because the surrender settlement is divided.
   - Update every canonical roster, proxy, owner ID, Vassal-ID list, group roster, and scheduler/war reference so old-owner links cannot restore the previous ownership on the next simulation, save, reload, or Worker/cohort refresh.

6. **Permanent maximum-AP reward**
   - Each successfully accepted surrender grants the receiving Demon Lord **+100 maximum AP**. Multiple accepted surrenders accumulate the bonus.
   - This is a permanent additive bonus recorded on the receiving Lord and included in the authoritative maximum-AP calculation on every later turn, including group-efficiency recalculation, race/covenant AP recalculation, rival AI simulation, save/reload, and cloud synchronization. Do not implement it as a one-time temporary increase to the displayed AP field that normal recalculation can overwrite.
   - Do not grant the bonus for an offer, an invalid/failed acceptance, a declined surrender, or a duplicate/replayed resolution. The same accepted offer ID must award at most one +100 bonus.

7. **Diplomacy and combat user experience**
   - Add a Demon Lords section to Diplomacy for surrender offers and pending player decisions, respecting the existing intelligence/visibility rules; do not reveal every rival Lord without appropriate information.
   - Incoming player decisions must clearly identify the surrendering Lord and make the accept/execute consequences explicit.
   - A combat-origin surrender to the player must open its decision popup in the current combat screen immediately when the offer is raised. The popup is not a passive notification; it captures the decision and prevents additional combat turns until the player answers.
   - Keep a Diplomacy-accessible record/state for offers that occur when the player is not currently in combat. Do not create duplicate offers when navigating between screens or reloading.

8. **Persistence and compatibility**
   - Persist pending offers, offer resolution status, converted Vassal identity, transferred forces, territory-group ownership, and the cumulative AP bonus using existing save payload fields/additive optional state.
   - Preserve current player/rival save compatibility. No save-format version change, IndexedDB schema/version bump, cloud-save protocol change, or destructive save migration.
   - Reconciliation/hydration must preserve the new owner and demotion state; old-owner cohort refreshes must never reattach transferred Lords, Vassals, or units.

### Required implementation and test sequence

- Inspect the live `main` implementations for Diplomacy UI/state, tactical combat screen/iframe messaging, world raid battle/surrender settlement, territory-group construction, Demon Lord/Vassal profile conversion, rival cohort synchronization, AP calculation and save hydration before editing the relevant code.
- Implement one shared surrender offer/resolve flow for Diplomacy and combat rather than separate settlement implementations. Route both accepted and declined outcomes through shared idempotent settlement helpers.
- Implement accepted surrender as a dedicated forced-divided settlement. Reuse the existing territory-group and per-territory dungeon-layout mechanisms, while explicitly retaining all surrendered survivors and converting former Vassals into ordinary army units.
- Apply the AP reward in the authoritative player and rival maximum-AP calculation, with an idempotency record keyed to the surrender offer.
- Add regression coverage for diplomacy offers and responses; combat popup visibility, pause/resume and resolution; AI recipient decisions; death-before-surrender invalidation; all three example race conversions; A-rank Vassal identity; preservation of character progression/equipment/injuries; demotion and de-duplication of every former Vassal/proxy; complete unit transfer and group assignment; forced division with no troop loss; main-group staffing/level eligibility; cumulative/idempotent +100 AP; save/reload and rival Worker/cohort reconciliation; and unchanged ordinary direct-kill absorption/division behavior.
- Run focused tests plus the full configured Node/CI workflow and applicable JavaScript/embedded-script syntax checks.

### Approved implementation scope

Expected runtime files: `engine.js`, `world-raid-scheduler.js`, `war-management.js`, `diplomacy-ui.js`, `index.html`, `dev.html` (if required by the active combat-screen popup/message bridge), `rival-runner.js`, and `demon-lord-simulation.js`. Add focused surrender integration tests and extend existing war, diplomacy, Vassal, world-autoresolve, save/reconciliation and combat UI tests where appropriate. Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` after implementation is verified; update `IMPLEMENTATION_LOG.md` only with actual changed files, commit SHAs, test/CI results and any remaining live-browser limitations.

### Non-changes

- Ordinary Demon Lord kills continue to use the existing conquest and troop-retention rules, including the current Absorb/Keep Divided eligibility and troop-loss behavior.
- Human-country diplomatic vassalage, human-human peace, ordinary Vassal recruitment methods/capacity, unrelated combat surrender/capture/prisoner behavior, divine-war rules, party limits, turn/AP scheduling, and unrelated AI decision rules remain unchanged.
- Do not change the save format, IndexedDB/cloud schema, or existing save migration behavior.

## Current task — Catalogue-wide skill naming, descriptions, and target-range clarity (2026-12-28)

**Status:** Requirements recorded before runtime source changes.  
**Requirements source:** The user's explicit approval in this conversation to apply the revised naming, individual descriptions, and tile-range disclosure to every class skill, not only Aura Knight.

### Confirmed requirements

1. Apply the presentation/content cleanup to the complete live 185-class catalogue: each class's 10 active skills, 10 passive skills, and 5 ultimate skills (4,625 class-skill definitions total). Do not limit the work to the ten Aura Knight starting choices.
2. Skill names must be concise, standalone titles that identify the actual technique, passive benefit, or ultimate mechanic. Remove redundant class-name prefixes, repeated discipline/category prefixes, decorative class-focus suffixes, and filler labels such as generic "Technique" / "Master Form" where they do not identify a distinct action. Preserve useful signature names such as "Thousandfold Cut" and "Body of the Unbroken Star". Names must remain unique within each class's active, passive, and ultimate pools.
3. Every skill description must describe that individual skill's actual action and gameplay effect. Do not reuse the owning class's general focus sentence or one generic sentence across all of its skills. Active descriptions must identify the action type and applicable damage, healing, shielding, control/status effect, chance, amount and/or duration as represented by the skill definition. Passive descriptions must state the actual modifier and value. Ultimate descriptions must explain their actual mechanic, scope, status/effect and duration where applicable.
4. Every non-self-targeting active skill and ultimate must explicitly state its actual target range in tiles, derived from its existing `range` property. Use singular "tile" for a range of one and plural "tiles" otherwise. Self-targeting active skills and self-scoped ultimates do not need a tile-range statement. Passive skills have no target range and do not need one.
5. Range disclosure is descriptive only: do not change the underlying `range`, target mode, target scope, action type, effect, damage/healing/shield values, status chance, duration, accuracy, resource cost, BP cost, or combat resolution.
6. For Aura Knight, use the approved concise active names and individual descriptions, including explicit ranges for its eight non-self-targeting attacks. Keep the ten existing Aura Knight passive names and five personal World mechanics unless a correction is needed to make their descriptions individually accurate.
7. Preserve every existing skill ID and class association so already-unlocked skills and saved skill references continue to resolve. The current save-load reconciliation by stable skill ID should refresh renamed/described definitions without changing save format, IndexedDB schema/version, cloud-save protocol, or stored progression.
8. Keep the current 185-class catalogue, class ranks, archetype assignments, playstyle restrictions, skill counts, resource model, costs, progression milestones, ultimate selection, and combat effects unchanged.

### Implementation and acceptance criteria

- Inspect the current generator, class skill identity profiles, all 185 live class definitions, existing class skill tests, and save-definition reconciliation before editing runtime code.
- Update catalogue generation so every current class skill has a meaningful concise name and a mechanically specific description.
- Remove class/focus boilerplate from skill descriptions and redundant class/focus decoration from skill names.
- Add a reliable shared target-range formatter so every non-self-targeting active/ultimate description states the exact existing range in tiles; do not add range text to passives or self-targeting skills.
- Keep the five Aura Knight Worlds individually described, including the deterministic one-active-character revenge execution, armour-ignoring Absolute Edge domain, Thousand Steps reinforcement, flame domain, and horizon-spanning Aura Blade domain.
- Extend regression tests over all 185 classes to validate counts, within-pool name uniqueness, meaningful per-skill descriptions, passive modifier descriptions, and exact tile-range statements for every non-self-targeting active/ultimate. Retain class-theme, resource, progression, ultimate, and save-compatibility tests.
- Verify generated catalogue outputs, JavaScript syntax, relevant automated tests, and the full configured CI workflow. Record actual outcomes only after they complete.
- Preserve all save data and stable skill IDs; no format/version, IndexedDB schema/version, cloud-save, or migration change is permitted.

### Expected implementation boundary

Primary runtime change: `skill-system.js`.  
Regression coverage: `tests/class-skill-design.test.cjs` and any narrowly required existing skill-retention test.  
Documentation: this specification, `CLASS_SKILL_DESIGN.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, and `IMPLEMENTATION_LOG.md`.  
Do not modify `engine.js`, class catalogue data, player UI, AI behavior, combat formulas, or save code unless testing proves a specific required change; the requested range and description rules are catalogue presentation metadata only.



## Current task — Diplomacy War tab and Overview territory groups (2026-12-28)

**Status:** Merged into `main` through PR #45 as commit `f2fe392596b175c81b2f52ad0afe8874dd737fe8`. Final PR-head CI run #52408640453 and post-merge `main` CI run #52408823228 each passed **593 tests, 0 failed**; JavaScript and both-page inline-script syntax checks passed.
**Base `main`:** `0fe223b00ebb2d93f66c959225d4b19c4ff7662b`.
**Implementation branch:** `feature/diplomacy-war-tab`.
**Requirements source:** The user's explicit current-chat approval, with the clarification: “territory grouping should remain on overview for now. yes urban assaults”.

### Confirmed behavior

1. Add a **War** tab to the Diplomacy navigation.
2. Move the following existing War Management features from the bottom of Overview into the War tab:
   - Divine War target selection and declaration.
   - Active war status and deployed-party counts.
   - Urban assault target selection and launch control.
   - Pending conquest decisions.
3. Keep **Territory groups** on the **Overview** tab, including:
   - Existing group summaries and effective AP multiplier.
   - Vassal stationing / overseer assignment.
   - Creating a separate territory group.
4. The Overview tab continues to show the intelligence-limited overview and identified countries, followed by the existing territory-grouping controls. Do not duplicate territory-group controls in the War tab.
5. Preserve the existing controls' behavior and callbacks. Refresh the relevant panel after switching tabs and after war/group actions; do not leave stale content or duplicate DOM IDs.
6. The War tab is presentation/navigation only. Do not change declaration eligibility, war rules, active-war calculations, urban-assault mechanics, conquest resolution, territory-group rules, AP multipliers, or Vassal eligibility.

### Implementation scope

- `diplomacy-ui.js`: add the War tab, render a War Management mount only for the War tab, render an Overview mount for territory groups, and refresh the relevant existing panel renderer after tab rendering.
- `index.html`: split the existing `renderWarManagementPanel()` output into the War controls and Overview territory-group controls; relocate the mounts from the static sibling panel into their respective Diplomacy tabs. Keep existing war and group action handlers attached to their respective controls.
- `tests/diplomacy-war-tab.test.cjs`: add UI regression coverage for tab visibility, War-only declaration / urban assault / active-war / pending-conquest controls, Overview-only territory-grouping and Vassal assignment controls, and refresh behavior when switching tabs.
- `.github/workflows/tactical-skill-ai.yml`: include the new regression test in the configured suite.
- `IMPLEMENTATION_SPEC.md` is updated before source changes. Append implementation and verification details to `IMPLEMENTATION_LOG.md` after testing.
- Do not modify `war-management.js` or war mechanics unless a test uncovers a separate defect; such a defect is outside this approved UI task and must be reported rather than expanded into scope.

### Persistence and save impact

None expected. No engine state, save fields, save serialization, save schema, IndexedDB, cloud-save protocol, or migration changes. All changes are UI rendering, panel placement, and regression coverage.

### Acceptance criteria

- Diplomacy has a selectable **War** tab.
- Overview displays territory grouping, the effective AP multiplier, Vassal overseer assignments, and group creation controls.
- Overview no longer displays the declaration, active-war, urban-assault, or pending-conquest sections.
- War displays declaration controls, current active wars, urban assaults, and pending conquest choices.
- Switching between Overview and War reconstructs the correct mounts and refreshes their data without duplicate IDs or lost event handlers.
- Existing action IDs and action methods continue to work; targeted UI tests, configured Node test suite, and JavaScript / inline-script syntax checks pass.
- No changes to game rules or persistence.



## Current continuation — preserve stat progress through class baselines and revalidate Vlad progression (2026-12-28)

**Status:** Implemented and fully CI-validated on PR #51; PR #51 remains open and unmerged.
**Baseline:** Rebased Adventurer implementation branch at `0467ac4dfbd75d59fd9cd5e327d5c2d805645706`, based directly on current `main` at `32419ba940cde1da27e8af210226b54df3aae4de`.
**Pull request:** #51 — Adventurer class stat identities and Veterancy.
**Requirements source:** User approved continuing the outstanding corrections from the PR #51 audit in this conversation.
**Scope boundary:** Correct the demonstrated stat-progress regression and update the Vlad story regression to the new authored Aura Knight baselines. Do not rework the class profiles, story progression design, unrelated mechanics, or save format.

### Confirmed requirements

1. Preserve a character's existing lifetime stat investment, remaining SP, and partial stat progress when class specialization applies an authored baseline. A class-granted higher stat rank must not silently erase previously earned investment or partial progress.
2. Preserve the authored Aura Knight profile: Magic C, Mana A, Body S, Power S, Knowledge D. Its Power and Body ranks must remain S after specialization and at level 100; tests must not expect B ranks from the earlier pre-profile implementation.
3. Preserve Vlad's named progression: one SP per level before level 50; Swordsman-to-Aura-Knight specialization at level 50; three SP per level afterward; prioritize Mana until S; then continue his established alternating 10-point Power/Body lifetime-investment blocks. Power/Body lifetime investment remains recorded even though their class-granted rank is already S.
4. Do not fabricate SP investment for class-granted stat baselines. The level-50 class upgrade itself does not add lifetime investment.
5. Preserve the existing post-S behavior: additional Power/Body SP contributes to lifetime stat investment, but does not create rank advancement beyond S or a rank-progress remainder for an already-maxed stat.
6. Keep all 185 individually authored class stat profiles and five-stat investment priorities unchanged. Preserve the existing Magic output/intensity separation, Mana duration scaling, Knowledge stealth/detection scaling, Veterancy tracks, world-battle role attribution, and all unrelated systems.
7. No save-format/version, IndexedDB schema/version, cloud-save protocol, or migration change is permitted.

### Required changes and acceptance criteria

- In `engine.js`, stop the general character-stat normalization path from zeroing a saved partial progress value merely because specialization has just raised that stat's rank to S. The value must survive the specialization boundary and ordinary normalization/save-load.
- Keep stat investment at S from advancing the rank or accumulating an invalid next-rank progress bar. Existing post-S lifetime investment remains cumulative.
- In `tests/story-character-vlad-soara.test.cjs`, retain explicit level-50 assertions that Power/Body are S and that their existing partial progress survives specialization (Power 5 and Body 7 in the seeded transition fixture).
- Update the continuous level-1-to-100 test to assert Aura Knight Power S / Body S, retain the exact lifetime Power/Body investment totals and 10-point alternation, and assert no post-S rank progress remains after further investment. Keep Mana reaching S at level 84, all class-skill milestone assertions, and save/load coverage.
- Run the complete configured test workflow, including both JavaScript syntax checks. Inspect any failures rather than weakening unrelated assertions.
- Update `IMPLEMENTATION_LOG.md` with the corrective behavior, exact final branch head, exact CI run, full test totals, syntax results, and compatibility boundary only after the final run passes.
- Keep PR #51 open and unmerged until the current diff has been reviewed and the final CI run is green. Do not merge to `main` as part of this corrective pass.

### Expected change set

- Runtime: `engine.js`, `skill-system.js`.
- Regression coverage: `tests/story-character-vlad-soara.test.cjs`, `tests/named-adventurers.test.cjs`.
- Requirements-first documentation: this section of `IMPLEMENTATION_SPEC.md` (committed before source changes).
- Completion record: `IMPLEMENTATION_LOG.md`, updated after successful validation.
- No other source files were needed.


### Refinement from regression run — limit S-progress preservation to specialized Adventurers

The first corrective validation showed that globally retaining nonzero progress on every S-rank stat changes the established wiped-party dungeon-danger regression. The preservation rule is therefore scoped to the actual specialization case:

- Preserve nonzero partial progress at S only when the character has a recorded prior class in `classProgression.previousClasses`, which proves that the current class was reached through specialization.
- Keep the established normalization for S-rank characters with no specialization history; they continue to have zero next-rank progress.
- Keep `investCharacterStat` behavior unchanged: the first subsequent investment into an S-rank stat records lifetime SP, does not advance the rank, and leaves next-rank progress at zero.
- Retain the level-50 specialization and save/load regression proving prior partial Power/Body progress survives the baseline upgrade.
- Re-run the unrelated wiped-party danger regression and full configured workflow to confirm the narrower exception has no effect on ordinary newly generated parties.


### Final scope refinement — preserve only a stat actually raised to S by the previous-to-current class change

The recorded-history-only condition still changed the ordinary wiped-party regression, so history presence alone is too broad. Preserve S-rank partial progress only when the current class's authored profile has S for that stat and the recorded immediately previous class's authored profile was below S for that same stat. This identifies the exact class-baseline promotion that needs preservation without changing normalization for every other S-rank character. Resolve both class profiles using the existing `GameSkillCatalogue`; do not add a save field or schema change. All other acceptance criteria above remain in force.


### Final preservation rule — use actual pre-specialization character ranks

The current-class / previous-class profile comparison was still insufficient because an old class profile may list S for a stat even when the character's earned stat rank is lower. The preservation decision must use the character's actual stat ranks immediately before specialization:

- Immediately before advancing the Adventurer class, snapshot the character's five actual stat ranks into the existing last `classProgression.previousClasses` entry created for the class being left.
- For an actual post-specialization S-rank stat, preserve its pre-specialization partial progress only when that saved actual pre-specialization stat rank was below S.
- Characters without such a snapshot retain the established behavior of zero progress at S. Subsequent SP investment into an S stat still records lifetime investment and leaves next-rank progress at zero.
- This is an optional detail within the existing class-history save object; do not change save version, IndexedDB schema/version, cloud protocol, or migration behavior.
- Regression acceptance includes Vlad's exact level-50 Power/Body partial progress and its save/load round-trip, plus the wiped-party danger test remaining at 15.


### Implementation placement and deterministic rank-fixture correction

The latest CI run showed two points to address before acceptance:

1. Write the actual five-stat snapshot directly in `GameSkillSystem.specialize()` at the same moment it appends the previous-class history entry, before applying the new class baselines. This is the authoritative specialization boundary and ensures the snapshot exists for every specialization path. Remove the redundant post-`advance()` snapshot in `engine.js`.
2. The wiped-party danger regression must explicitly set every member in its generated low-rank test party to rank/overallRank E before simulating the wipe. With individually-authored class profiles, random class selection no longer guarantees that every low class-rank member has a low overall stat rank. This test is intended to verify the low-rank party's +15 intelligence increase; a separate existing test explicitly covers important Adventurer deaths and their +10 increase. Make the fixture deterministic without changing runtime rank or intelligence rules.

Keep all previously specified acceptance criteria. Run the whole configured CI workflow and verify both regressions before recording completion.


### Final implementation and validation result

- **Validated branch head:** `c1f39c5b31a1c719369fe09812a7717c3a56dcc7`.
- **PR #51 run #2059:** [GitHub Actions run 52471355211](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471355211) — 632 tests passed, 0 failed, 0 skipped.
- **Matching PR #51 run #2060:** [GitHub Actions run 52471374085](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471374085) — 632 tests passed, 0 failed, 0 skipped.
- Both PR runs passed JavaScript syntax, `index.html` embedded script syntax, and `dev.html` dungeon UI script syntax.
- **Post-merge `main` Actions run #2063** ([52471993943](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471993943)) also passed: 632 tests, 0 failed, 0 skipped, with both syntax checks green.
- The level-50 Vlad partial Power/Body progress (5/7) and save/load round-trip pass. At level 100 Aura Knight Power/Body remain S, Mana reaches S at level 84, and the lifetime investment / ten-point Power-Body rotation checks pass.
- The low-rank party wipe regression is deterministic and passes at the expected 15 intelligence; the separate important-Adventurer death test still covers its +10 increase.
- No save-format, IndexedDB schema/version, cloud protocol, or migration change was made. The new pre-specialization stat-rank snapshot is an optional field on the existing previous-class history record.
- PR #51 was merged into `main` after both full validation runs passed. Merge commit: `24cd0e745a5c5590491a81151b8860b2d77afe12`. The temporary verification PR #50 was closed after its successful run was recorded.
