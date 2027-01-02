## 2027-01-02 — Talk To The Evil God implementation authorized; per-game gates specified

- User approved the previously proposed feature scope and directed implementation to begin.
- User replaced the fixed thresholds with four per-game AI-selected thresholds: ordinary further questions 20–35 favor; Favored One status 45–65; specific divine/world actions 60–85; Ultimate Chaos Champion 85–100.
- At new-game initialization, the world-DM AI must select one integer from each inclusive range together with its own name. Persist the values under `world.dungeonMaster.playerChat.favorThresholds`, pass the exact saved values in every later provider prompt, and never reselect them during a loaded game. Invalid or incomplete values fail initialization; do not substitute hard-coded defaults.
- The Ultimate Chaos Champion gate means the player requests recognition/empowerment as the god's champion, subject to existing allowlisted mechanics and agent lifecycle validation; no new combat system or unsupported mechanic.
- **Spec updated first:** `IMPLEMENTATION_SPEC.md` now records approved scope, selected ranges, save keys, acceptance criteria and the current-main base.
- **Latest main at approval:** `06d3b3c416d682d6f20d17e4f7445ce7c6d23893`. Comparison showed PR branch was diverged (9 ahead / 18 behind); reconcile onto latest main before gameplay edits.
- **Files changed in this checkpoint:** `IMPLEMENTATION_SPEC.md` only. Next update this log and `CURRENT_HANDOFF.md` at each implementation group.
- **Tests:** NOT RUN, per user instruction; testing remains deferred until the complete implementation is finished.
- **Save impact:** additive god name and favor threshold fields under existing `world.dungeonMaster`; preserve save format v2, IndexedDB and cloud protocol. No migration or wipe.
- **PR:** [#94](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/94) remains open/draft; do not merge without explicit user authorization.

---

## 2027-01-02 — Per-game Evil God identity clarified

- User rejected the fixed name `Vaelzhar` and clarified that the world-DM AI must choose a new name for itself in each new game.
- Updated the feature proposal: `player_chat_init` obtains the name from the world-DM AI; the game stores it as `world.dungeonMaster.godName` in that game's existing save data and injects it into all later world-DM prompts.
- Loading an existing save reuses its name; starting another new game performs a fresh selection. No shared source-code name constant or cross-game name file is used. If provider initialization is unavailable, do not invent a fallback; retry when available and use the established exact provider-unavailable response.
- **Files changed:** `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `CURRENT_HANDOFF.md` only. No gameplay code changed.
- **Tests:** NOT RUN — testing remains deferred until all approved implementation groups are complete.
- **Approval status:** this corrects the proposed god-name default; the remaining gameplay scope, favor gates and champion interpretation still await explicit approval.
- **Save impact:** additive `world.dungeonMaster.godName` under existing save format v2; no migration, IndexedDB/schema or cloud-save protocol changes.

---

## 2027-01-02 — Evil God player-chat feature scoped; awaiting approval

- **Base:** latest `main` at `b027728b163f6daf052f44bc275d7112d82a095d`.
- **Branch:** `feat/evil-god-player-chat-main-20270102`.
- **Request:** new Talk To The Evil God tab after TEST, talking to the world Dungeon Master (not combat AI), with one free eligible gameplay question, a name exception, favor-gated conversation/champion/divine powers, player/rival starting gifts, and a persistent AI event log.
- **Source audit:** confirmed the existing world DM provider endpoint is `/api/world-director`; `/api/dungeon-master` remains tactical combat dialogue. Confirmed the player SP wallet is `player.sp`; favor is 0–100 with neutral 50 and existing `favor_adjust`; the current world-DM agent catalogue already contains champion, avatar, battle blessing/curse profiles, divine fields, dungeon mutation and manifestation paths; rival records originate from `demon-lord-simulation.js:createRivalRecord`; the canonical Demon Lord intel report writer is `GameEngine.addDemonLordIntelReport` and its store is `world.intelligence.demonLord` with `dossiers.dungeons`.
- **Proposal recorded:** `IMPLEMENTATION_SPEC.md` now contains a detailed pending-approval scope, acceptance criteria, implementation defaults (no fixed god name; the AI chooses and the save persists a per-game name; favor 70/85/90 gates), exact proposed source/test files, and the v2 persistence boundary.
- **Documentation changes on branch:** `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `CURRENT_HANDOFF.md` only. No gameplay/source changes.
- **Approval gate:** awaiting user approval/correction of the exact gameplay file list, favor thresholds, champion interpretation and save boundary; the user has now confirmed dynamic per-game god naming before source edits.
- **Tests:** NOT RUN — feature is still at proposal/documentation stage and the user requested testing only at the end.
- **Save impact:** proposed additive state under existing `world.dungeonMaster` and existing rival records only; preserve save format v2, IndexedDB/cloud protocol and existing report ownership. No migration/wipe.
- **PR:** [#94 — Talk To The Evil God — player chat, favor and divine requests](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/94) is OPEN / DRAFT and documentation-only (3 files; no gameplay code). PR head: `f2500bf8950bda4a9075795c116735aa87aeb473`.
- **Concurrent main update:** main advanced after branch creation to `9dca470dbcfaf8b0113574278ec3a1fc6881930f` (commit: `Test unified Recruitment Vassalize entry flow`). Reconcile/rebase the feature branch onto current main and re-audit affected files before any approved gameplay edits.
- **Next:** obtain approval/corrections to the proposed gameplay change set; do not merge PR #94.
  
---

## 2027-01-02 — New user clarification recorded; implementation plan pending approval

- **Base:** latest `main` at `18aeee046ddd6131b77fce093b48e2d654b40b45`.
- User clarified that every race-specific and prisoner/Force Vassal route must use the same Recruitment **Vassalize** button, and that every creature must use the already-approved `BaseHP × BodyMultiplier + 2 × (Level − 1) + 10 × VeterancyStars` formula (not only humans and Demon Lords).
- Audited the current engine and UI entry points: `vassalRecruitmentStatus`, `completeVassalRecruitment`, challenge start/advance/resume, the Dwarf Drinking Bout ceremony, prisoner Force Vassal, and current separate human/Demon Lord/creature stack HP paths.
- Added detailed acceptance criteria, source boundaries, proposed files and save constraints to the top of `IMPLEMENTATION_SPEC.md`.
- **Gameplay files changed for this clarification:** none.
- **Plan approval:** pending user confirmation before gameplay edits, as required by the repository development workflow.
- **Tests:** NOT RUN — defer until all implementation groups are complete.
- **Save boundary:** retain format v2 and all existing stack/member HP, wounds, body-part injuries, Veterancy and vassal challenge records; no migration or wipe.

---

## 2027-01-02 — Approved nine-defect correction completed on main

- **Validated source/test head:** `a28b9dde52f14abaa8cf524a2fc1341d59d568da`. Documentation closeout commits follow this validated source; no gameplay code changed after the validation run.
- **Implementation:** completed the approved vassal recruitment/equipment UI corrections; separate one-time unique armor pieces and uniqueness safeguards; creature and starting-unit health corrections; mobile Monster Den/Breeding selector-state handling; the approved Human HP formula across progression, hydration and actual combat damage; and circular transparent portrait/token rendering. The source audit found no separate runtime token-PNG generator requiring original artwork edits.
- **Additional creature combat correction:** preserved existing size-derived BP on creature summon, stack merge, evolution and save hydration. This corrected the missing 8-BP budget for 0.2-size Slimes and lets the existing Uncaring Slime feeding skill (Devour) execute. Added summon, evolution and legacy-v2 hydration coverage; added generic creature skill-selection regression coverage.
- **Files:** `engine.js`, `items.js`, `dev.html`, `index.html`, portrait resolver/UI assets, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`, `tests/vassal-equipment-ui.test.cjs`, `tests/equipment-loot-systems.test.cjs`, `tests/mobile-selectors.test.cjs`, `tests/human-health-progression.test.cjs`, `tests/creature-evolution.test.cjs`, `tests/named-character-portraits.test.cjs`, and related current cache/portrait assertions.
- **Final validation:** GitHub Actions [run 53275826554](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53275826554) — success on the exact `a28b9dd` head. JavaScript syntax and embedded `index.html` / `dev.html` syntax passed; complete registered Node suite **1,023/1,023 passed, 0 failed, 0 skipped**.
- **Merge status:** changes committed directly to `main`; final PR search returned no open PRs, so nothing is waiting to merge.
- **Save compatibility:** format v2 retained; no migration, save wipe, IndexedDB schema/version, or cloud-save protocol change.

---

## 2027-01-02 — Full regression validation enabled

- **Files:** `.github/workflows/tactical-skill-ai.yml`, `IMPLEMENTATION_SPEC.md`.
- Expanded the main-branch Actions validation from a manually enumerated subset to the complete registered Node test suite: `node --test tests/*.test.cjs`.
- Added syntax checks for the creature catalogue files and new human-health/mobile-selector regression tests.
- This commit triggers the final full validation run on main. Results will be recorded in the next checkpoint.
- **Final tests:** GitHub Actions [run 53275826554](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53275826554) passed on main source/test head `a28b9dde52f14abaa8cf524a2fc1341d59d568da`: JavaScript syntax passed, embedded UI syntax passed, full Node suite **1,023 passed / 0 failed / 0 skipped**.
- **Save compatibility:** save format v2 retained; no migration or schema change.

---

## 2027-01-02 — Character portrait black-square rendering corrected

- **Files:** `dev.html`, `index.html`, `tests/named-character-portraits.test.cjs`, `tests/vassal-equipment-ui.test.cjs`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`.
- Inspected the portrait generator instructions, portrait-code build pipeline, runtime portrait resolver, and actual PNG assets.
- Confirmed the named-character PNGs are 1024×1024 8-bit RGBA circular badges with transparent corners. The black square was caused by the Adventurer portrait tile rendering a transparent PNG over a dark square background with 7px corners. Updated the tile and human-list icon to circular clipping, transparent backgrounds, and `object-fit: contain`.
- Confirmed `character_refs/sukuna test/sukuna token unmarked.png` and `assets/creatures/named_characters/ryomen_sukuna_pre50.png` are byte-identical. The marked token file is an annotated reference. No image files were modified or regenerated.
- Runtime portrait resolver uses the character PNGs in `assets/creatures/named_characters/`; the portrait-code scripts create circular character portraits, not a separate in-game token PNG pipeline.
- Bumped the embedded game cache key to `multi-system-fixes-20270102-1`.
- Added a regression test for RGBA transparency, byte-identical reference/runtime assets, and circular rendering.
- **Tests:** NOT RUN — final validation still pending.
- **Save compatibility:** no save schema or format change.

---

## 2027-01-02 — Mobile selector state preservation implemented

- **Files:** `dev.html`, `tests/mobile-selectors.test.cjs`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`.
- Added independent selection state and change handlers for Breeding Chamber stack/room, Monster Den stack/den, Hybrid Gestation mother/father, and Unit Training first/second members.
- Each selector restores its own selection after rerender; action handlers read the matching control/state instead of allowing the second selector to fall back to the first.
- Added touch-friendly 44px select controls and mobile interaction styling.
- **Tests:** NOT RUN — token/portrait audit and final validation remain.
- **Save compatibility:** selector state is transient UI state only; no save fields or schema changed.

---

## 2027-01-02 — Unique equipment ownership and allocation hardened

- **Files:** `items.js`, `engine.js`, `tests/equipment-loot-systems.test.cjs`, `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md`.
- Corrected integer remainder allocation for unique armor-set pieces so all three pieces sum exactly to the original set's physical rating, magic rating, durability, and AP cost.
- Added a shared `purchaseCatalogItem` uniqueness guard so unique named weapons and armor pieces cannot be acquired twice through the engine inventory API.
- Extended regression coverage to assert exact AP-cost conservation and rejection of duplicate unique-piece acquisition.
- **Tests:** NOT RUN — mobile selectors and asset audit remain in progress.
- **Save compatibility:** existing item instance IDs and durability are preserved; no save schema change.

---

## 2027-01-02 — Vassal Recruitment and Equipment UI fixes implemented

- **Files:** `dev.html`, `items.js`, `tests/vassal-equipment-ui.test.cjs`, `tests/equipment-loot-systems.test.cjs`, `SYSTEMS.md`.
- Fixed armor-slot casing: equipment UI now sends lowercase engine slot keys; current equipment reads canonical lowercase keys and legacy title-case keys.
- Fixed Dwarf Vassal Process entry: eligible active unit selection can open the existing Drinking Bout before the ceremony-completion status becomes true; completion still requires the existing ceremony.
- Added per-slot unique armor catalog pieces for every named unique armor-set template. Set totals (physical rating, magic rating, durability, AP cost) are divided across the three pieces; each is independently one-of-a-kind.
- Updated Gear crafting UI to select Unique by armor slot, retain the Unique choice after one piece is crafted, allow selection of the remaining two pieces, and reject recrafting an already-owned piece.
- Added regression tests for lowercase slot handling, Dwarf Drinking Bout entry, three-piece unique set definitions, conserved set totals, and independent one-time crafting.
- **Tests:** NOT RUN — deferred until all implementation groups are complete per repository workflow.
- **Save compatibility:** no save-format or schema changes.

---

## 2027-01-02 — Source audit checkpoint before gameplay edits

- Confirmed main head after the scope-documentation commit: `1c04c60b6fe962273b0c89e94d0760fffdd01aa7`.
- User approved implementation on main and preservation of save format v2.
- Confirmed the approved human formula from prior project decisions: `(45 × BodyMultiplier) + 2 × (Level − 1) + 10 × VeterancyStars`; Body investment points use the existing 0.3% per-point factor.
- Confirmed equipment failure: UI supplies `Helmet`/`Cuirass`/`Greaves`, while `engine.equipGear` accepts lowercase slot keys.
- Confirmed named unique armor definitions are `armor-set` items with no per-slot armor pieces; equipment UI only lists `kind === "armor"`.
- Confirmed Dwarf Vassal Process cannot be opened because the recruitment button is disabled by `vassalRecruitmentStatus.allowed === false` before the existing Drinking Bout entry path.
- Confirmed named-character test raid snapshot reads HP from the source record rather than the level-adjusted copy.
- Confirmed current repository contains portrait PNGs and two token reference PNGs, but no token-generation script/renderer was located in the current tree.
- No gameplay code changed in this checkpoint. Tests NOT RUN, per workflow.

---

## 2027-01-02 — Approved multi-system defect correction started

- **Base:** latest `main` at `b3e20f3b35279b4f26d46bb5e1af6f5a1c4ac367` (the main head is one documentation commit newer than PR #93's merge SHA).
- **Approval:** user explicitly approved the exact nine-item scope recorded at the top of `IMPLEMENTATION_SPEC.md`.
- **Scope:** Vassalize level/race gating; Helmet/Cuirass/Greaves equip; named unique gear menu visibility; independent one-time crafting of all three unique armor-set pieces; inflated creature and starting-unit HP; mobile second-unit selection for Monster Den/Breeding; authoritative human HP recalculation including level-100 named characters; character token black-box asset/rendering diagnosis and correction.
- **Save boundary:** preserve save format v2; no schema, IndexedDB, cloud-save, migration or wipe changes.
- **Files changed:** documentation only so far: `IMPLEMENTATION_SPEC.md`, `CURRENT_HANDOFF.md`, `IMPLEMENTATION_LOG.md`.
- **Gameplay implementation:** NOT STARTED at this checkpoint; current-main source audit is underway.
- **Tests:** NOT RUN — deferred until final validation per repository workflow.
- **Next:** inspect exact current-main functions and fixtures, then implement one coherent subsystem at a time and checkpoint after each group.

---

## Merge completed — 2027-01-02

- Replacement PR [#93](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93) merged successfully into `main`.
- Verified merge commit / `main` SHA: `bda4b8159c31599e255e531acd010648cad8f755`.
- Validated source head before the documentation-only merge checkpoint: `74999159ec263f546752bf0f6ecad663e9b4715a`.
- GitHub Actions [run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) passed: JavaScript syntax checks passed; embedded `index.html` / `dev.html` script syntax passed; **999/999 Node tests passed, 0 failed, 0 skipped**.
- Original PR [#82](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/82) was closed as superseded and commented with a link to PR #93 and the merge commit.
- PR #90's already-merged Order F-rank Bronze starter gear and independent party rank progression were preserved; PR #82's obsolete starter/refill hunk was not replayed.
- Save format version 2 retained. No save migration, wipe, IndexedDB schema change, or cloud-save protocol change.

---

## 2027-01-02 — Final validation passed for replacement PR #93

- Validated head: `74999159ec263f546752bf0f6ecad663e9b4715a`.
- GitHub Actions: [run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) — **success**.
- JavaScript syntax: passed.
- Embedded `index.html` / `dev.html` script syntax: passed.
- Full Node suite: **999/999 passed; 0 failed; 0 skipped**.
- During validation, corrected the party repair helper to use local array checks (no undefined `list()` dependency), aligned Cellinia portrait selection with the supplied pre/post-50 assets, updated the portrait asset inventory to the 13 files present, fixed stale cache-token test expectations, and made the rival persistence fixture match the canonical world-raid intelligence record.
- Current latest-main asset commits were inspected; they add the Sukuna reference images only and remain preserved by the PR merge.
- Save format version 2 unchanged. No migration, save wipe, IndexedDB version bump or cloud-save protocol change.
- **Next action:** merge PR #93, verify the merge commit on latest `main`, then close original PR #82 as superseded.

---

## 2027-01-02 — Implementation groups 2–3: world loot, rival persistence and party equipment management

### Implemented

- `world-raid-scheduler.js`: added idempotent final-operation settlement for dead losing-side casualty salvage, one distinct consumed-stock Dungeon Clear bonus, owner equipped/stock transfer on Demon Lord kill or dungeon wipe, bounded owner-funded currency rewards, and Trickster/Mastermind perception-only appeasement.
- `world-raid-scheduler.js`: removed transferred/destroyed casualty and owner equipment from the relevant snapshot/canonical slots; draws and wiped/no-recipient results grant no salvage/rewards. Casualty loot uses the same one-time condition roll as other first acquisitions.
- `rival-runner.js`: rival simulation now hydrates and synchronizes actual `resources.inventoryItems` and separate `resources.offerPool`, without legacy empty `weapons` / `armor` placeholders. World actor refresh retains newer battle loot and deception intel across stale cohort refreshes.
- `index.html`: actor cache eviction now writes rival equipment, resource stock, curated offer pool, dungeon perception/deception intel, and strategic-turn watermark into the canonical Demon Lord IndexedDB record. Subsequent actor construction rehydrates those fields.
- `dev.html`: Adventurer Registry now displays Party Equipment Stock, recovered item condition/durability and Copper balance. Party Repair All only repairs party-held/member gear and charges the party Copper wallet.
- Refreshed game shell and Worker cache keys for world raid, rival simulation, runner, Worker and engine/catalogue updates.
- Added world casualty salvage/draw and owner stock/bonus regression coverage; added party-wallet isolation and rival stale-refresh/actor-cache persistence coverage.
- Updated `SYSTEMS.md` and `ITEM_CATALOG.md` with actual durability, salvage, currency recipe, repair and persistence behavior.

### Final implementation status

- PR #90's Order F-rank Bronze starter behavior remains unchanged; its obsolete PR #82 hunk was not ported.
- The fresh branch is based on current `main` commit `357b718ff0723d8879dd960b7dd3b20423416708` and retains save format v2.
- All planned gameplay/UI/data integration groups are complete at source level. Tests and syntax checks remain deferred until the final validation gate.
- Final validation checklist: configured full GitHub Actions workflow; Node suite including new equipment/rival/world salvage regressions; JS syntax; embedded `index.html` and `dev.html` scripts; check merge result and re-read current main.

---
## 2027-01-02 — Implementation group 1: item durability, tactical equipment settlement and Alchemy

**Branch:** `feat/equipment-loot-durability-main-20270102`.  
**Current source commit:** `19c21dc2823894ad556e19eec8a62c02423b9555`.

### Implemented

- `items.js`: added 1 Gold / 100 Silver / 100,000 Copper recipes for 350 AP and 200 Gold / 20,000 Silver / 20,000,000 Copper bulk recipes for 70,000 AP. Currency catalogue records derive denomination, amount, AP cost and descriptions from the recipe table. New weapon/staff catalogue instances receive rank-based durability maxima.
- `engine.js`: added rank-scaled fixed-point weapon/staff durability, per-action weapon-use tracking, fixed 15-point block/parry wear, zero effectiveness for broken weapons/staffs, one-time loot condition, Alchemy gating for item/equipment purchases and rival craft actions, equipment repairs, and tactical player-dungeon source/carrier settlement.
- `engine.js`: added preservation of loot condition, source/carrier identity and provenance in saved item instances. Exposed the new repair/durability/loot methods on `GameEngine`.
- `engine.js`: moved tactical player-dungeon equipment settlement before persistent raid roster synchronization to avoid losing canonical records/items during wipe/death cleanup.
- `dev.html` / `index.html`: ported Alchemy and Vault/Repair UI, denomination-specific currency feedback and refreshed `items.js`, `engine.js`, and iframe cache keys.
- `demon-lord-races.test.cjs` and new `equipment-loot-systems.test.cjs`: ported relevant test fixtures/coverage. Updated current cache-key expectations in dungeon tile and unit-training tests.
- Intentionally did not port PR #82's old Order starter/refill hunk because PR #90 already supplies the current-main implementation.

### Files changed in this group

- `items.js`, `engine.js`, `dev.html`, `index.html`
- `tests/equipment-loot-systems.test.cjs`, `tests/demon-lord-races.test.cjs`, `tests/dungeon-tiles.test.cjs`, `tests/unit-training.test.cjs`
- `CURRENT_HANDOFF.md`, `IMPLEMENTATION_LOG.md`, `IMPLEMENTATION_SPEC.md`

### Save / validation

- Save format remains version 2; no migration or cloud-save protocol changes.
- **Tests and syntax checks: NOT RUN — deferred until all implementation groups are complete.**
- World-autoresolve winner salvage, AI dungeon reward settlement, rival stock synchronization and offer-pool persistence remain incomplete and are the next implementation group.

---
## 2027-01-02 — Current-main equipment/raiding loot integration authorized

- User clarified that they expected enemy raiding parties to acquire gear and instructed: merge PR #82 to main and make the changes necessary.
- Inspected PR #82's actual changed files and compared them with current `main` at `357b718ff0723d8879dd960b7dd3b20423416708`. PR #82 is not mergeable as-is because its branch is based on an older main and later work has modified overlapping files.
- Confirmed PR #90 is already merged and supersedes the Order Adventurer F-rank Bronze starter gear / independent party rank progression. These #82 starter changes are intentionally excluded from the port.
- Created fresh branch `feat/equipment-loot-durability-main-20270102` from current main. Added the original #82 requirements plus a current-main reconciliation/acceptance overlay to `IMPLEMENTATION_SPEC.md` before source edits.
- Planned scope: fixed-point weapon/staff wear, loot-condition rolls, Alchemy-gated equipment crafting, world winner-only casualty salvage, tactical player-dungeon source/carrier recovery, AI dungeon assault reward and Demon Lord gear inheritance, rival equipment stock/worker persistence, currency recipes, Copper repair, focused tests and CI registration.
- Save boundary: retain save format version 2; no migration, cloud-save schema change, or wipe.
- Tests and syntax checks: **NOT RUN — deferred until implementation is complete**, per user's standing instruction.
- No gameplay source files changed in this checkpoint.

---
## 2027-01-01 — Final current-head validation result

**Run:** [GitHub Actions 53212033137](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53212033137)  
**Tested commit:** 8994dac548045c9150121271e7d16d204860de60  
**Branch:** feat/dungeon-master-convergence-battle-20270101  
**PR:** #91, open draft, unmerged; current base main SHA 933652065b29bcce9670ce125b557393bafa9e22.

### Exact results

- JavaScript syntax: PASS.
- Embedded Dungeon UI script syntax: PASS.
- Registered Node test suite: **981 total; 974 passed; 7 failed**.
- All Dungeon Master-specific tests and new hardening regression tests passed. This includes the five approved fixes, battle intervention, convergence canonical record writeback, and duplicate-day scheduling behavior.
- The seven failures are outside the Dungeon Master hardening scope and were present in prior PR #91 runs:
  1. Active creature asset-folder contents.
  2. Named-character portrait filename inventory (leon_kennedy.png vs leon kennedy.png).
  3. Combat/World End Turn page wiring and asset-cache expectations.
  4. Demon Lord HP/resource expectation (126 vs 125).
  5. Rival world-raid Worker/shared-runner cache-key expectation.
  6. ORDER-party dispatch after its intelligence report.
  7. Unit-training validation message expectation.
- Full repository CI is FAILED / not green due to those seven failures. Do not claim a full pass.

### Validation conclusion

The requested Dungeon Master hardening and previously identified Dungeon Master convergence/async scheduler regression failures are passing in the final run. The repository still has seven unrelated failing tests, so PR #91 is not merged and remains draft. No additional out-of-scope fixes were made without approval.

---

## 2027-01-01 — Final validation attempt 1 and hardening test fixture corrections

**Workflow run:** 53211332920  
**Run head:** 4c6c9235af78e355a95e8e82de98cbdfa92df046  
**Correction commit:** 05acf63400e68496487e0d0eb2fd71587832ced1  
**PR:** #91, open draft, unmerged.

### Actual validation result

- JavaScript syntax stage: PASS.
- Embedded page script syntax stage: PASS.
- Registered Node suite: **981 total; 971 passed; 10 failed**.

### In-scope fixture failures corrected

1. Agent-update rejection test now compares publicDescription with the actual initial normalized value (empty string), rather than assuming it is undefined.
2. Political-pressure test initializes the countries map in its local registry fixture.
3. Scheduler cleanup test now sets, clears and restores both global.WorldExpeditions and window.WorldExpeditions so the scheduler's captured root always sees the intended adapter.

These were test-fixture corrections; product behavior was not relaxed.

### Other failures requiring classification / rerun confirmation

Seven failures were outside the approved Dungeon Master scope: body-part asset directory contents, portrait asset inventory, combat-turn page wiring/cache assertion, Demon Lord starting HP/resource expectation, rival worker/shared runner cache key, ORDER scheduler dispatch after intelligence report, and unit-training validation wording. Some corresponding unrelated failures were present in the older PR #91 run as well; do not modify those systems under this approved scope. Rerun the current branch after the fixture corrections to determine the final exact remaining failures.

### Next validation action

Trigger and inspect a new full workflow run on commit 05acf63400e68496487e0d0eb2fd71587832ced1 (or the subsequent documentation checkpoint head if updated). Do not call tests green or merge PR #91 until the second run's exact results are known.

---

**Current branch:** feat/dungeon-master-convergence-battle-20270101. **Latest implementation head:** 58b72ffbc99c4bf5f8e676ceb398644b8696b82b. **Tests:** NOT RUN — final validation pending.

## 2027-01-01 — Final-gate correction: canonical convergence records and duplicate-day result

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** 9a612e87e900ae7277c18e17fd5ed0588e7ed6a4.  
**Implementation commit:** 58b72ffbc99c4bf5f8e676ceb398644b8696b82b.  
**PR:** #91, open draft, unmerged.

### Historical failure analysis

The old PR #91 workflow run at head 090a1a0e... failed 11 of 963 tests. Three failures were in Dungeon Master scheduler integrations:
- Async battle review test: failed at its assertion for duplicate same-day response skipped:true; the operation's committed outcome had already been saved.
- Named-story convergence integration: failed because the scheduler mutated story-roster snapshots rather than the canonical records, leaving the expected saved member state absent.
- Coalition support convergence integration: failed because canonical members remained rally-locked/unavailable after authoritative settlement; same cloned-record bug.

### Implemented corrections

- dispatchStoryConvergenceRaid now maps the story-system snapshot roster back to the authoritative canonical member records in registry.adventurers / registry.governmentHeads. All validation, marker writes and availability locks operate on the saved character records.
- Duplicate world-day requests now return processed:false, skipped:true after the earlier queued request has advanced lastProcessedDay. They remain serialized and do not execute the same day twice.
- Existing DMS integration assertions already cover canonical markers, support member writeback, dead-member preservation and duplicate scheduler calls; no duplicate new test was necessary.

### Files changed

- world-raid-scheduler.js
- CURRENT_HANDOFF.md
- IMPLEMENTATION_SPEC.md
- IMPLEMENTATION_LOG.md
- SYSTEMS.md

### Validation

**Tests:** NOT RUN — final validation gate open; no current-head syntax/test/CI pass is recorded. The old CI run is historical evidence only and does not validate current head.

### Save impact

No saved schema or version change. This fix ensures existing registry records are updated rather than detached clones.

---

**Current branch:** feat/dungeon-master-convergence-battle-20270101. **Latest implementation head:** eeb04557ab98bc477450cd2bb18be3de4e6d16ad. **Tests:** NOT RUN — final validation pending.

## 2027-01-01 — Hardening group 5: deterministic low-risk scripted fallback

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** 819d84da99f19761104f5e0ee3481d1198129f5e.  
**Implementation commits:** 4a0b0493745e351af2ec1a8f93a36b9dc3c36630; eeb04557ab98bc477450cd2bb18be3de4e6d16ad.  
**PR:** #91, open draft, unmerged.

### Implemented

- Extended provider-free scripted fallback with one authored low-risk event template: a temporary five-percent prosperity income modifier for an existing Neutral country.
- Selection is deterministic from world seed and review day, uses the configured god personality weights and the configured prosperity event-category weight, and is occasional rather than every review.
- The template requires a matching outer Neutral country and canonical engine country record, is skipped when an active/scheduled/pending income modifier already targets that country, and lasts 30 days.
- No ORDER or Chaos country can be selected. No disaster, migration, treasure, divine manifestation, dungeon mutation, blessing/curse with battle impact, major outcome reversal or casualty direction is generated by fallback.
- The fallback still creates its bounded observation, now with `source:"scripted_fallback"`; generated events also carry `provenance.source:"scripted_fallback"`.
- All fallback proposals pass through the existing `applyReview` / `applyAction` validators, idempotency and event lifecycle. A rejected proposal is audited as rejected; the fallback review never advances `lastSuccessfulDay`.
- Added regression coverage for deterministic selection, no-target memory fallback, Neutral-only targeting, overlap suppression, validator rejection, provenance, save/load and duplicate retry protection.
- Updated `SYSTEMS.md` with the new actual fallback behavior.

### Files changed

- dungeon-master-system.js
- tests/dungeon-master-system.test.cjs
- SYSTEMS.md
- CURRENT_HANDOFF.md
- IMPLEMENTATION_SPEC.md
- IMPLEMENTATION_LOG.md

### Validation and persistence

**Tests:** NOT RUN — the final validation gate is now open; no validation has yet been executed.  
**Save impact:** no new persistent schema or state shape; prosperity uses the existing world event namespace and current economy integration.

### Implementation status

All five user-approved hardening groups are implemented at source level. Proceed to the one final validation pass; do not merge unless all required checks pass and final user approval is obtained.

---

**Current branch:** feat/dungeon-master-convergence-battle-20270101. **Latest implementation-group head:** 208c809a98a17f5226313518570644dc18e919a6. **Tests:** NOT RUN — deferred until final validation.

## 2027-01-01 — Hardening group 4: quest event/objective prerequisite validation

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** 1be6fcc38d2eef68133c409565c89aa7226a35d2.  
**Implementation commit:** 208c809a98a17f5226313518570644dc18e919a6.  
**PR:** #91, open draft, unmerged.

### Implemented

- Quest `event_resolved` stage conditions now require an existing event with an effect type that has a real resolver path: population disaster, population migration or treasure discovery.
- An event prerequisite is valid only when the event is pending resolution within its end window or already resolved with `effectResolved === true`. General active events, expired/cancelled records, missing records and inconsistent resolved records are rejected.
- Quest `objective_completed` stage conditions now require an existing active/non-expired or completed objective. Missing, cancelled and expired objective references are rejected.
- Quest creation validates these references. Quest update revalidates all stored stages before mutation. Quest branching validates the current stage and all stages in the selected path before changing a transition.
- Runtime progression remains authoritative: stages advance only from the actual resolved event receipt or completed objective state.
- Added four regression tests covering valid/missing event and objective refs, unsupported/general and expired event records, objective statuses, and update/branch revalidation without partial mutation.
- Reward behavior is unchanged: player currency/catalogue items and participant XP only, with existing exactly-once receipts.

### Files changed

- dungeon-master-quest-system.js
- tests/dungeon-master-quests.test.cjs
- CURRENT_HANDOFF.md
- IMPLEMENTATION_SPEC.md
- IMPLEMENTATION_LOG.md
- SYSTEMS.md

### Validation and persistence

**Tests:** NOT RUN — deferred until final validation per user instruction. No syntax checks or CI were run.  
**Save impact:** no new persistent fields or state namespace, no save version, IndexedDB, cloud protocol or migration change.

### Remaining hardening group

1. Deterministic fallback breadth: inspect the guide and available safe authored actions; extend only when permitted and supportable through the existing validators. Preserve observation-only fallback and explicitly record it if no additional safe behavior is warranted.

---

**Current branch:** feat/dungeon-master-convergence-battle-20270101. **Latest implementation-group head:** 240417d5dfecbb87a74882b424aca51c181575e3. **Tests:** NOT RUN — deferred until final validation.

## 2027-01-01 — Hardening group 3: temporary divine-agent termination and raid cleanup

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** 519e4002002801215c02cf17231d31c3cf21ac4b.  
**Implementation commits:** 4ff859ea71e04a3d1a8efe95ef29d744e4565b7a; 6da881d8de5ea53cf513893d5fce69b181be3fd3; 240417d5dfecbb87a74882b424aca51c181575e3.  
**PR:** #91, open draft, unmerged.

### Implemented

- Added a shared termination helper used by both `agent_update(status:"ended")` and `agent_end`. It does not mark a deployed raid agent terminal until the scheduler confirms safe cancellation.
- When battle/committed assault settlement is in progress, the agent remains deployed but is immediately marked unavailable; its operation and expedition remain intact and its requested final state/reason are persisted until resolution.
- The daily agent tick retries pending cleanup, and uses the same lifecycle for scheduled expiry and ended source events. Missing adapters defer instead of silently completing cleanup.
- Pending agents are removed from director/public projections and blocked from interaction, merchant purchase and temporary battle combatant retrieval.
- The authoritative scheduler settlement preserves the requested `ended`/`expired` state, clears cleanup flags and deletes temporary raid roster data.
- The scheduler cancellation adapter now accepts a termination reason, confirms archival before cancelling a live operation, defers if the adapter is unavailable, and reconciles a stale/missing operation record using the agent's persisted expedition ID.
- Added regression cases for immediate cancellation, deferred `agent_end`, deferred `agent_update`, rejection without an adapter, scheduled expiry retries, safe archive, in-flight deferral, missing-adapter behavior, stale-operation recovery and authoritative settlement preserving expiry intent.
- Updated `SYSTEMS.md` and the world-director contract.

### Files changed

- dungeon-master-agent-system.js
- world-raid-scheduler.js
- index.html
- api/world-director.js
- tests/dungeon-master-agents.test.cjs
- tests/world-raid-scheduler.test.cjs
- SYSTEMS.md
- CURRENT_HANDOFF.md
- IMPLEMENTATION_SPEC.md
- IMPLEMENTATION_LOG.md

### Validation and persistence

**Tests:** NOT RUN — deferred until final validation per user instruction. No syntax checks or CI were run.  
**Save impact:** cleanup markers are stored only in existing additive Dungeon Master agent/operation records. No save format/version, IndexedDB, cloud protocol or migration changes.

### Remaining hardening groups

1. Quest event/objective prerequisite existence validation.
2. Bounded deterministic validator-routed fallback actions.

---

**Current branch:** feat/dungeon-master-convergence-battle-20270101. **Latest audit checkpoint:** dae3933e262f0d796c116c52bce856f753d036c9. **Tests:** NOT RUN — deferred until final validation.

## 2027-01-01 — Hardening group 2: political-pressure integration with existing diplomacy

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** f36539e959a7da28222f67d4ce1a561bf6f00c8e.  
**Implementation commit:** 6b5d1f67fbdf5a1a65948211d777cd2b284c1b02.  
**Follow-up test-fixture correction:** dae3933e262f0d796c116c52bce856f753d036c9.  
**PR:** #91, open draft, unmerged.

### Implemented

- Added optional validated `diplomaticAction` targeting to country political-pressure directives; the allowlist is limited to existing diplomacy decisions.
- Added `getPoliticalPressureModifiers`, which exports only active directives whose source event and lifetime are valid for the supplied day.
- Connected the outer world's day-bounded pressure input through `index.html` and `dev.html` into `GameEngine.endTurn`, `advanceGlobalTurn` and `processDiplomacyTurn`.
- The engine keeps the modifiers in a module-private `WeakMap`, not persistent saved state. It caps aggregate directive strength and the probability adjustment; the maximum additive adjustment is 12 percentage points.
- The adjustment is scaled by current leadership diplomacy/pragmatism/independence traits and directional Trust/Fear. Country-generated AI proposals are adjusted only after normal faction, leader, neighboring-threat and Trust requirements produce a candidate. Player-facing treaty/vassalage offers still use the existing deterministic roll. No proposal, treaty, war or leader change is created by the directive itself.
- Updated the server-side world-director contract and `SYSTEMS.md`.
- Added regression cases for target/action validation, active source-event/lifetime projection, action-specific treaty probability, deterministic outcome settlement, and the existing prerequisite gate.

### Files changed

- dungeon-master-agent-system.js
- engine.js
- index.html
- dev.html
- api/world-director.js
- tests/dungeon-master-agents.test.cjs
- tests/diplomacy.test.cjs
- SYSTEMS.md
- CURRENT_HANDOFF.md
- IMPLEMENTATION_SPEC.md
- IMPLEMENTATION_LOG.md

### Validation and persistence

**Tests:** NOT RUN — deferred until final validation per user instruction.  
**Save impact:** No saved-state shape or schema changes. The engine receives the bounded modifier array per world turn and stores it only in a module-private WeakMap. No IndexedDB, cloud-save or migration changes.

### Remaining hardening groups

1. Safe explicit temporary-agent termination and event-owned raid cleanup.
2. Quest event/objective prerequisite existence validation.
3. Bounded deterministic fallback using the same validation boundary.

---

## 2027-01-01 — Hardening group 1: event-update protected public lore validation

**Branch:** feat/dungeon-master-convergence-battle-20270101  
**Starting head:** 8ac5b3d241bf2be67dd3d8c03c4fdf3e55005bfc.  
**Implementation commit:** 8ac5b3d241bf2be67dd3d8c03c4fdf3e55005bfc.  
**PR:** #91, open draft, unmerged.

### Implemented

- Updated dungeon-master-system.js so event_update validates every changed public text field (title, summary, publicDescription, rumorDescription) with the existing protected-lore sanitizer.
- The validator runs before event object mutation/history append. Rejected updates leave the stored event unchanged. hiddenTruth is still treated as private bounded text.
- Added event regression coverage for each public field, atomic rollback/rejection, safe public updates and private hiddenTruth updates.
- Updated SYSTEMS.md to describe the implemented event-update validation.

### Files changed

- dungeon-master-system.js
- tests/dungeon-master-events.test.cjs
- SYSTEMS.md
- CURRENT_HANDOFF.md
- IMPLEMENTATION_LOG.md
- IMPLEMENTATION_SPEC.md (implementation-progress note)

### Validation and persistence

**Tests:** NOT RUN — deferred until final validation per user instruction.  
**Save impact:** No state shape, save format, schema/version, IndexedDB, cloud protocol or migration change.

### Remaining hardening groups

Political-pressure integration with ordinary leader decisions; safe event-owned raid termination; quest prerequisite record-existence validation; bounded deterministic validator-routed fallback actions.

---

## 2027-01-01 — User approval for five-part Dungeon Master hardening

**Approval:** User explicitly approved the exact five-part scope ("yes go ahead") in this conversation.  
**Branch:** feat/dungeon-master-convergence-battle-20270101.  
**Starting head:** 864b9e362db1a43f50005cd8ffc6541145a47a8d.  
**Files changed:** IMPLEMENTATION_SPEC.md, CURRENT_HANDOFF.md and IMPLEMENTATION_LOG.md only.

Recorded the approved acceptance criteria for: (1) atomic protected-lore validation on event updates, (2) non-forcing political-pressure influence on existing national-leader decisions, (3) consistent temporary divine-agent raid termination/cleanup, (4) real event/objective reference validation in quests, and (5) bounded deterministic validator-routed fallback actions. Recorded the exact gameplay/test file boundaries and explicit exclusions.

**Tests:** NOT RUN — deferred until final validation per user instruction.  
**Save impact:** No source or save behavior changed in this documentation approval checkpoint.  
**Next task:** Implement the event-update public-text validation group first; add regression coverage without executing it.

---

## 2027-01-01 — Restore full PR dependency history in live handoff

**Starting branch head:** f4bfb28677322d765350e65f594f86352727964f.  
**Current main:** 933652065b29bcce9670ce125b557393bafa9e22.  
**PR #91:** open draft, unmerged; base is current main.  
**Files changed:** CURRENT_HANDOFF.md and IMPLEMENTATION_LOG.md only.

Restored the full PR history and dependency topology from the canonical main handoff after the source-audit checkpoint, updated PR #91 to its current-main documentation-sync ancestry, and added the merged PR #92 documentation milestone. The restored record distinguishes the older stacked #85–#87 chain, the separate #89 implementation and the consolidated #91 candidate. No gameplay files changed.

**Validation:** NOT RUN — tests remain deferred until final validation.  
**Save impact:** None.

---

## 2027-01-01 — PR #91 source audit and mandatory-document checkpoint

**Repository:** nordbot-ship-it/War-of-the-three-factions-gpt  
**Current main:** 933652065b29bcce9670ce125b557393bafa9e22.  
**Branch:** feat/dungeon-master-convergence-battle-20270101.  
**Starting head for this checkpoint:** 5088e3a84491783ca1ee72382b5045f8252aa850.  
**PR:** https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/91 (open draft, unmerged; now based on current main).  
**Change type:** documentation synchronization and audit record only; no gameplay code changed.

### Documentation synchronization

- Added the current-main AGENT_STARTUP_PROMPT.md, CURRENT_HANDOFF.md, and DEVELOPMENT_DOCUMENTATION_WORKFLOW.md to the feature branch through a documentation-only merge commit. The feature branch's existing Dungeon Master source, tests and expanded IMPLEMENTATION_SPEC.md, IMPLEMENTATION_LOG.md, and SYSTEMS.md were retained.
- Updated the branch handoff, spec and log to record the new current-main base, source-level audit, approval boundary and deferred test gate.
- DESIGN_DECISIONS.md was not changed because this audit did not establish a new lasting user-confirmed design decision.
- SYSTEMS.md was not changed because no new behavior was implemented in this audit.

### Source audit — findings

- Verified major source integration for persistent world-director state/cadence, separate provider endpoint, event/economy/population/route effects, quests, existing relationship state, agents/directives, canonical-character convergence and filtered async battle intervention.
- Identified unfinished work: event-update protected-text validation; political-pressure connection to national-leader diplomacy; consistent cleanup for explicit termination of a deployed temporary raid agent; existence validation for quest event/objective prerequisites; and scripted fallback breadth.
- Quest item/currency delivery remains player-inventory-only in the current UI adapter; XP delivery supports a participating character. No unsupported recipient implementation was added.

### Validation status

NOT RUN — deferred until final validation per user instruction. This session did not run tests, syntax checks, browser execution or CI. PR #91's earlier head 090a1a0e338f9554ada1558204d20dfe8761c0aa had a failed Actions run; exact job/log diagnosis remains on the final validation checklist. The docs-only checkpoint is not evidence that the feature passed validation.

### Save compatibility

No gameplay/save code changed. No save schema/version, IndexedDB version, cloud-save protocol, migration or save wipe changes were made.

### Next step

Await the user's approval for the proposed hardening scope in IMPLEMENTATION_SPEC.md. After approval, implement one bounded group at a time, checkpoint this handoff and log after each group, and continue deferring all tests until the final integration phase.

---

## 2027-01-01 — Dungeon Master Phases A–F: convergence, filtered battle intervention and final integration

**Status:** Code integration prepared on `feat/dungeon-master-convergence-battle-20270101`; not merged. The user explicitly requested testing be deferred until the very end.
**Baseline:** current `main` commit `e16d1ed5aa36ab754b9d54aaaa50e8042e304897`.
**Latest branch comparison:** 65 commits ahead of `main`, 0 behind at this log update.
**Handoff sources:** attached `prev chat.txt`, PR #89 implementation scope, and `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md` previously held on the PR #84 documentation branch.
**Important exclusion:** PR #90 concerns Bronze Adventurer starter weapons and independent F-rank party progression. It is unrelated to Dungeon Master phases and was not used as a baseline or ported into this branch.

### Implemented

- Added `dungeon-master-system.js` for additive world-payload persistence, 30-day world-review cadence, favor/interests/objectives/memory/audit, validated world events, discovery, deterministic expiry/fallback, supernatural fields, divine dungeon mutations, battle eligibility and intervention validation/audit.
- Added `dungeon-master-quest-system.js` for bounded staged quests, public/private projections, branch progression, deadlines, idempotency and exactly-once rewards.
- Added `dungeon-master-story-system.js` for canonical named-character destinies, directional relationship updates through the existing engine adapter, vendetta/protection consequences, story arcs and bounded convergence-group state.
- Added `dungeon-master-agent-system.js` for temporary blessings/curses, messengers, merchants, champions/avatars, event-owned raiding parties, bounded strategic directives and existing mission/target bias integration.
- Added `dungeon-master-public-text.js` and a distinct serverless `api/world-director.js` endpoint. The existing `api/dungeon-master.js` tactical dialogue endpoint was not changed.
- Integrated the modules and 30-day review lifecycle into `index.html`. Async world-battle review is called only for eligible battles; the resolver preview and settlement share a deterministic random tape. AI failure/timeout/invalid response uses the baseline result.
- Integrated the intervention gate into `engine.js`; the seven existing outcomes remain authoritative and the engine still computes/persists casualty, HP, injury, death, XP, Veterancy, report and roster effects.
- Integrated DMS world events/route modifiers/temporary effects into `world-expeditions.js` and `world-raid-scheduler.js`; Phase D rival objectives were selectively connected through `rival-runner.js`.
- Completed the optional named-character convergence flow using a distinct event-owned group expedition. Existing original party membership is not rewritten; living original party companions travel as temporary support. The coalition uses the existing world raid resolver against an existing Demon Lord lair; ordinary party-size and party-slot limits are unchanged.
- Added convergence lifecycle protection for rally travel, rally waiting, final dispatch, in-flight battle/assault locks, support-member persistence, total party loss, ORDER route blocking, partial dispatch rollback, and abandoned-group cleanup. Dead characters remain dead; living parties/members are released and rescheduled.
- Refreshed affected browser cache keys in `index.html` and `dev.html`.
- Added the full `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md`, and expanded `SYSTEMS.md` and `api/README.md` with deployment, endpoint, cadence, safety, save and integration details.
- Registered DMS syntax checks and test files in `.github/workflows/tactical-skill-ai.yml`. Workflow registration is not evidence of a run.

### Regression coverage added or reconciled (not executed)

- `tests/dungeon-master-system.test.cjs`
- `tests/dungeon-master-events.test.cjs`
- `tests/dungeon-master-public-text.test.cjs`
- `tests/dungeon-master-quests.test.cjs`
- `tests/dungeon-master-story.test.cjs`
- `tests/dungeon-master-agents.test.cjs`
- `tests/dungeon-master-battle-intervention.test.cjs` — baseline/final outcome audit, favor snapshot and temporary-agent expiry eligibility.
- `tests/dungeon-master-world-integration.test.cjs`
- `tests/world-director-api.test.cjs`
- `tests/world-raid-scheduler.test.cjs` — async process-day contract, story vendetta routing, full convergence assembly/coalition battle/support writeback/assault release, total coalition loss, atomic ORDER-blocked rally rollback and abandoned-group cleanup.
- `tests/strategic-lifecycle-integration.test.cjs` — async scheduler callers.
- `tests/world-expeditions.test.cjs` — ORDER NPC route guard through Day 30 / Day 31 boundary.

### Validation status

**Not run by explicit user request.** No unit/integration tests, `node --check`, embedded script checks, browser execution, or CI workflow have been run on this branch. The test gate remains open until all implementation and static review work is finished. Do not report any test pass/fail count or call this implementation verified.

### Save impact

All new persistent DMS data is nested in the existing `world.dungeonMaster` namespace or existing event-owned expedition/party records. No save format/schema version, IndexedDB version, cloud-save protocol, migration, or save wipe was changed.

### Not merged

No merge to `main` was requested or performed. Do not merge without explicit user authorization.

---

## 2027-01-01 — Bronze Adventurer starter weapons and independent F-rank party progression

**Status:** Merged into `main` by PR [#90](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/90) on 2027-01-01. Merge commit: [`0db1bdb`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/0db1bdb42cb5bfbfc89d97745a3d9e4fdaead5de).
**Baseline:** latest inspected `main` commit `466c8d7c3892d5f55ad2da13e4adf8dbead9d98a`.
**Requirements-first specification:** Added to the top of `IMPLEMENTATION_SPEC.md` before gameplay changes.

### Implemented

- `engine.js`: canonical persistent Adventurer creation and the named-story-character weapon policy now select F-rank Bronze weapon/staff items only, respecting each class/story's preferred weapon type. Automatic dual-wield off-hand selection uses the same Bronze-only filter; later specialization refreshes retain their higher-tier behavior.
- `engine.js`: combat-time class/playstyle attachment no longer force-replaces an existing Adventurer loadout. Explicit later class-specialization refreshes remain able to select equipment appropriate to the character's higher class rank.
- `engine.js`: every newly created persistent Adventurer party stores its own `rank: "F"` and `records.rankPromotions`. `partyOverallRank()` now reads that independent saved rank; missing or invalid values default to F. Individual member class ranks and authored stat ranks are unchanged.
- `engine.js`: a party advances one step only after a successful result with a recorded target dungeon rank matching its current party rank; S is the cap. Successful mismatched/missing-rank results do not count as failed raids.
- `world-raid-scheduler.js`: world-map raid selection and autonomous completion use the party's earned rank, not its strongest member. The autonomous completion path promotes only when the engine has not already credited the combat result, preventing double promotion.
- `dev.html`, `index.html`: refreshed engine and world-scheduler browser cache keys.
- `tests/named-adventurers.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/combat-turn-regression.test.cjs`, `tests/dungeon-tiles.test.cjs`, `tests/unit-training.test.cjs`: added field and named-story starter-gear (including dual wield), party-rank, tactical/autonomous promotion, Snipe-rank, and updated cache-key regression coverage.

### Validation

- Final GitHub Actions run [`53133416934`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53133416934) on commit `90e0e5a12761172ea7b4f9bd2118e9b163b3a7b0`:
  - JavaScript syntax check: **passed**.
  - Embedded `dev.html` script syntax check: **passed**.
  - Full configured Node suite: **863 tests — 859 passed, 4 failed, 0 skipped**.
- All task-specific regression tests passed:
  - `new persistent Adventurers start with F-rank Bronze weapons and combat playstyle refresh preserves them`.
  - `party rank is independent progression and only a matching-rank success promotes it`.
  - `named story Adventurers retain Bronze starter weapons through their story-specific weapon policy`.
  - `Dungeon Snipe is restricted to S-rank dungeons after at least one failed Vengeance raid`.
  - `world raid scheduler uses stored earned party rank rather than member strength`.
  - `autonomous Adventurer raid completion promotes only on a successful current-rank dungeon clear`.
- The four remaining failures are unrelated pre-existing checks:
  1. `tests/body-part-inspection-removal.test.cjs:38` — legacy active-creature asset inventory assertion conflicts with existing non-named image files in the directory.
  2. `tests/body-part-inspection-removal.test.cjs:46` — legacy named-character portrait inventory assertion expects `leon kennedy.png`, while the current asset is `leon_kennedy.png`.
  3. `tests/demon-lord-races.test.cjs:174` — existing Demon Lord HP test expects 125 while the engine calculates 126.
  4. `tests/unit-training.test.cjs:46` — existing Unit Training test fixture fails the engine's alive/available-at-home eligibility check before reaching its duplicate-training assertion.
- No task-specific failures remain. The configured full workflow is not green because of those four unrelated existing checks; no claim of a fully green suite is made.
- After PR #90 was merged, GitHub Actions started a fresh `main` push test run and a GitHub Pages deployment for merge commit `0db1bdb42cb5bfbfc89d97745a3d9e4fdaead5de`; their final states are tracked separately from the PR-head validation above.


### Save impact

No save schema/version migration, IndexedDB version change, cloud-save protocol change, or historical-save reconstruction. The party rank and promotion counter are optional fields on existing party records; missing/invalid rank reads as F. Character records, authored class profiles, and item definitions are otherwise unchanged.

---

## 2027-01-01 — Vassals subtabs and per-vassal Change Equipment

**Status:** Implemented directly on `main`. Final source/test revision [`e6abe6c`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/e6abe6ca3dc9e51047dd927f39a1dd9413c84ddf) passed JavaScript syntax checks and all eight Vassals-specific regression tests. Full configured CI completed with 849 tests: **844 passed, 5 failed, 0 skipped**. GitHub Pages build and deployment succeeded.
**Requirements-first specification:** [`9ae5c97`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/9ae5c97fc611387d4701674088fdccd5fcd78c93).
**Recruitment-scope clarification:** [`7b2abeb`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/7b2abeb71514bf58a23a478120ddd0126e1946bb).
**Primary implementation:** [`c98dbef`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/c98dbef77195a558b19ff6d9d6fdd912197c432a).
**Test/cache updates:** [`2a9661b`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/2a9661b6f6a5e80cc7f309e1c412614dd9ab909b), [`e6abe6c`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/e6abe6ca3dc9e51047dd927f39a1dd9413c84ddf).
**Final full CI run:** [`53123227389`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53123227389).
**Build and Pages deployment:** [`53123225449`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53123225449) — all jobs succeeded.

### Implemented

- `dev.html`: split the Vassals screen into **Current Vassals** and **Recruitment** subtabs. The screen opens to Current Vassals by default, shows the vassal capacity count and Close button, and Close returns to Dungeon.
- `dev.html`: Current Vassals retains the existing roster information, Release action, stack assignment, Lead stack, standing orders, and Deploy controls. Each vassal row now has a Change Equipment action when the vassal can equip at least one supported gear category; otherwise the row shows a grey, disabled **Unable to Equip** button.
- `dev.html`: Recruitment is explicitly the existing race-specific Vassal Process only. It lists the already-eligible allied/captured candidates under the same race-specific filtering rules, keeps the Vassalize / Start Domination / Resume Vassal Process actions and existing challenge/process/ceremony/result screens, and adds a Unit Name search field that filters the displayed candidates without changing eligibility. It does not add normal unit recruitment, summoning, or Vault purchases.
- `dev.html`: generalized the existing Stats-page Change Equipment helper to work with either the player or a selected vassal. The Vassal editor uses the same shared markup, five equipment tabs (Weapon 1, Weapon 2, Helmet, Cuirass, Greaves), selected-item details, Current Equipped Rating and Selected Item Rating panels, six-tile two-column viewport, and vertical scrolling.
- `dev.html`: equipment category eligibility uses existing capabilities only. Weapon/staff categories require `E.unitCanUseWeapons(vassal)`; armor categories require `vassal.isHumanoid === true`. The shared `E.equipGear(target, slot, item)` API retains all existing engine validation.
- `dev.html`: successful equipment transfers modify the selected vassal's existing `equipment` object, decrement or remove exactly one Vault inventory unit, return replaced gear to the existing Vault with its metadata/durability/enchantments intact, and mirror the updated equipment object to an existing deployed `state.units` vassal proxy. It does not create a proxy or alter stack/deployment assignments.
- `index.html`: refreshed the embedded Dungeon page cache key to `vassal-subtabs-equipment-20270101-1`.
- `SYSTEMS.md`: documented the two subtabs, Vassal Process-only Recruitment, name search, per-vassal shared-Vault equipment, disabled Unable to Equip state, and proxy synchronization.
- Added `tests/vassal-equipment-ui.test.cjs` and registered it in `.github/workflows/tactical-skill-ai.yml`.
- Updated old embedded-page cache expectations in `tests/body-part-inspection-removal.test.cjs`, `tests/combat-turn-regression.test.cjs`, `tests/dungeon-tiles.test.cjs`, `tests/named-character-portraits.test.cjs`, `tests/named-story-character-raid.test.cjs`, `tests/unit-training.test.cjs`, and `tests/player-character-creation.test.cjs`.
- Updated `tests/demon-lord-stats-ui.test.cjs` to verify the generalized shared equipment editor and target-aware transfer helper.

### Validation

- Final GitHub Actions run [`53123227389`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53123227389):
  - JavaScript syntax check: **passed**.
  - Embedded Dungeon UI script syntax check: **passed**.
  - All eight tests in `tests/vassal-equipment-ui.test.cjs`: **passed**.
  - Updated Stats/equipment regression tests: **passed**.
  - Full configured suite: **849 tests — 844 passed, 5 failed, 0 skipped**.
- Remaining five failures are outside this UI task:
  1. `tests/body-part-inspection-removal.test.cjs:38` — legacy active-creature asset inventory assertion conflicts with existing non-named image files in the directory.
  2. `tests/body-part-inspection-removal.test.cjs:46` — legacy named-character portrait inventory assertion is stale relative to the current portrait assets.
  3. `tests/creature-evolution.test.cjs:491` — existing creature active-skill combat damage expectation.
  4. `tests/demon-lord-races.test.cjs:174` — existing Demon Lord resource test expects 125 HP where the current engine calculates 126.
  5. `tests/unit-training.test.cjs:46` — existing fixture fails the engine's alive/available-at-home eligibility check before reaching its duplicate-training assertion.
- GitHub Pages run [`53123225449`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53123225449): build, report-build-status, and deploy all succeeded.

### Compatibility

- No save schema/version changes, migrations, new persistent UI fields, or new inventory stores.
- Current Vassals / Recruitment subtab, search text, and selected equipment target are transient UI state.
- Vassal equipment continues to use the existing `vassal.equipment` data. Existing deployed proxies are synchronized through their current `equipment` property; no extra vassal records or deployment links are created.
- Inventory continues to use the existing `state.inventory.items` array. No changes were made to item definitions, AP costs, combat formulas, race-specific Vassal Process rules, vassal eligibility, or engine equipment validation.

---

## 2027-01-01 — Demon Lord Stats redesign, Vault equipment selector, and Active Skill selection UI

**Status:** Implemented directly on `main`. GitHub Pages build and deployment succeeded. The final configured CI suite ran against the implementation/test revision `d55cd8b23886e8da8a1f11e6f0881b550e0e2633` and completed with 841 tests: **837 passed, 4 failed, 0 skipped**. All tests added or updated for this Stats/UI task passed.
**Requirements-first specification commit:** [`1d63c49`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/1d63c497724a38518dad70ddc76d81acde1295d7).
**Primary UI implementation:** [`0fa9499`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/0fa94995eb788e2a559e05533dd394d4772326ba).
**Vault catalogue-resolution follow-up:** [`01e702e`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/01e702ed1757da2051b92d4b18daa56bd90d3907).
**Latest implementation/test revision validated:** [`d55cd8b`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/d55cd8b23886e8da8a1f11e6f0881b550e0e2633).
**Final full CI run:** [`53120612450`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53120612450).
**Build and Pages deployment:** [`53120610804`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53120610804) — build, report-build-status, and deploy succeeded.

### Implemented

- `dev.html`: rebuilt the Demon Lord Stats renderer to follow the supplied `demonlord stat page.png` reference. The page now has the Demon Lord portrait/art area, centered character name, Gender/Race/Level/Total AP blocks, ten-star graphic, and live Total Territories / Total Vassals / Total Units summary row.
- `dev.html`: retained the existing Stats Allocation rows, available SP balance, investment progress, and Invest +1 SP actions. Existing race-choice, Wounds, Bandage, Healing Potion, Level Up Requirements, and development-test controls remain present and wired.
- `dev.html`: added the Active Skills panel using only `GameDemonLordRaceSkills.getUnlockedSkills(player)` results filtered to `kind === "active"`. The player can click an unlocked skill to highlight it, press Select Skill to confirm the highlighted choice, and choose a slot number from exactly 1 through 8. The chosen skill and slot are transient UI state only; the UI explicitly communicates that combat assignment is not active in this pass.
- `dev.html`: added the Equipment summary and Change Equipment panel following the supplied expanded-equipment reference. The editor has Weapon 1, Weapon 2, Helmet, Cuirass, and Greaves tabs; it reads live gear from `state.inventory.items` and resolves simplified/crafted Vault records through `GameItemCatalog.get()` while preserving the actual saved inventory record.
- `dev.html`: the gear picker renders a two-column tile grid with a 312px vertically scrollable viewport, so six tiles are visible at a time and further eligible gear remains reachable by scrolling. Selected gear shows name, rank, applicable weapon/staff/armor rating, and the Current Equipped Rating and Selected Item Rating panels.
- `dev.html`: Equip routes through the existing `E.equipGear()` validation and equipment-slot behavior. It transfers one Vault item, decrements a stack or removes a one-count entry, preserves its catalogue key and item metadata, creates a unique instance ID for an item withdrawn from a stack, and returns previously equipped gear to the Vault with its durability and other metadata preserved. No AP charge was added.
- `dev.html`: added responsive styles for the Stats header, summary, side-by-side Active Skills/Equipment panels, selected-skill state, equipment tabs, Vault tiles, rating detail area, and mobile layout. The empty Wounds message now correctly displays “None” when no wounds exist.
- `index.html`: updated the embedded Dungeon page cache key to `demon-lord-stats-vault-20270101-1`.
- `SYSTEMS.md`: updated the Stats page description and explicitly documents that the Active Skill selector and 1–8 selector are UI-only; no combat slot mapping is implemented or saved.
- `.github/workflows/tactical-skill-ai.yml`: added `tests/demon-lord-stats-ui.test.cjs` to the configured CI command.

### Regression coverage and test maintenance

- Added `tests/demon-lord-stats-ui.test.cjs`: verifies the new header and three live totals; unlocked-only skill population; highlight and Select Skill controls; exact 1–8 selector; all five equipment tabs; Vault-backed category filtering; 2-column six-tile scroll viewport; ratings panels; existing equip API use; one-item/stack transfer; replaced-item return; catalogue resolution; and preservation of stat/race/wound/level-up controls.
- Updated `tests/intelligence-system.test.cjs`, `tests/demon-lord-races.test.cjs`, and `tests/player-character-creation.test.cjs` so their Stats-page assertions target the new layout while continuing to check Knowledge-gated XP requirements and stat investment behavior.
- Updated iframe cache-token assertions in `tests/body-part-inspection-removal.test.cjs`, `tests/combat-turn-regression.test.cjs`, `tests/dungeon-tiles.test.cjs`, `tests/named-character-portraits.test.cjs`, `tests/named-story-character-raid.test.cjs`, and `tests/unit-training.test.cjs`.
- Follow-up test-only commits corrected source-string assertions where markup includes the outer card class or a concatenated UI fragment. The final full CI run confirms the new/updated task-specific tests pass.

### Validation

- GitHub Actions run [`53120612450`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53120612450):
  - JavaScript syntax check: **passed**.
  - Embedded Dungeon UI inline-script syntax check: **passed**.
  - Full configured Node suite: **841 tests — 837 passed, 4 failed, 0 skipped**.
  - The Stats redesign and equipment-selection regression tests pass, including the final Vault catalogue-resolution/equip-transfer test.
- The four remaining failures are unrelated to this task:
  1. `tests/body-part-inspection-removal.test.cjs:38` — legacy assertion expects no non-named image files in the active creature asset directory, while the directory contains existing creature assets.
  2. `tests/body-part-inspection-removal.test.cjs:46` — legacy named-character asset inventory assertion remains stale relative to the present portrait set.
  3. `tests/demon-lord-races.test.cjs:174` — existing Demon Lord resource test expects a 125-HP value where the current engine calculates 126.
  4. `tests/unit-training.test.cjs:46` — existing fixture fails the engine’s alive/available-at-home eligibility validation before reaching the duplicate-training assertion.
- GitHub Pages build and deployment run [`53120610804`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53120610804): build, report-build-status, and deploy all succeeded for the validated implementation/test revision.

### Compatibility

- No save schema/version update, migration, conversion, or new persisted field.
- Active Skill highlight/confirmation and slot number 1–8 live only in the Stats iframe's transient UI variables. They do not write a saved slot map or change combat skill execution.
- Gear remains stored in the existing player equipment fields and `state.inventory.items`; no parallel inventory or equipment store was added.
- Existing race unlock thresholds, skill definitions, AP economy, item definitions, weapon eligibility, equipment engine validation, combat behavior, and save/load format remain unchanged.

---

## 2027-01-01 — Known Adventurer 20-member registry, responsive 50-banner variants, and larger Dungeon portraits

**Status:** Implemented on `main`. Source build and Pages deployment succeeded. The updated full CI run passed all tests added or directly touched by this task; four unrelated pre-existing tests remain failing.
**Requirements-first specification commit:** [`395e983`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/395e98347a47dcd7ab7d28ecccfd0f020b7a0815).
**Source implementation commit:** [`0903dea`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/0903dea6765475d207e724cd45d896e4780551f9).
**Test expectation correction:** [`21f5c9b`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/21f5c9b75fe8046a9c24721ed3f75c935e3afb28).
**Final validated main head:** `21f5c9b75fe8046a9c24721ed3f75c935e3afb28`.

### Implemented

- Verified all four newly uploaded banner folders on the latest `main` tree. Each contains 50 PNG files, and the 50 banner stems match across every folder:
  - `assets/party banners/desktop_known_list` — `_2836x176.png`
  - `assets/party banners/mobile_known_list` — `_680x136.png`
  - `assets/party banners/desktop_opened_party` — `_1462x192.png`
  - `assets/party banners/mobile_opened_party` — `_224x156.png`
- `engine.js`: expanded the canonical banner identity pool from the previous 40-image list to all 50 uploaded identities (`banner_01_lantern` through `banner_50_grandcrest`). Newly created parties select randomly across all 50. A valid saved `bannerId` is retained; a missing/invalid assignment is randomly filled once and then stored in the existing `bannerId`.
- `diplomacy-ui.js`: added one banner-picture resolver that maps the party's same persisted banner identity to the correct desktop/mobile asset for each context. Known Parties cards use the `known_list` folders; the expanded registry uses the `opened_party` folders. The mobile source changes only the rendered variant, not the party's banner identity.
- `diplomacy.css`: made the Known Adventurer party overlay scroll its full content instead of clipping a roster larger than six; retained all member portraits through the existing maximum party size of 20. Added responsive roster columns (five desktop, four tablet, two narrow/mobile) and the uploaded banner aspect ratios. Added explicit `[hidden]` fallback rules so the initial placeholder does not display alongside a valid portrait.
- `dev.html`: changed battle formation placement to four distinct positions in a 2×2 grid, enlarged token portraits to fill those positions, removed the ally formation square frame and player-tile outline, and retained the facing cue as a small circular marker.
- `index.html`: refreshed the Diplomacy stylesheet/script and embedded Dungeon iframe cache keys:
  - `known-party-banner-variants-20270101-1`
  - `dungeon-token-portraits-20270101-1`
- Updated the affected cache assertions and banner display expectations in the relevant tests.

### Regression coverage

- `tests/diplomacy-party-roster.test.cjs`: verifies category-specific desktop/mobile asset paths for both contexts, all 50 matching folder identities, 20 dossier-identified member controls, scrollable 20-member modal layout, and hidden fallback behavior.
- `tests/named-adventurers.test.cjs`: verifies all four 50-image categories, random assignment at the first and last pool positions, preservation of valid assignments, and one-time random replacement for an invalid assignment.
- `tests/dungeon-tiles.test.cjs`: verifies the 2×2 four-member formation positions for all four facing directions, larger portrait styles, and removal of square token/player outlines.
- Updated cache-token assertions in `tests/combat-turn-regression.test.cjs`, `tests/dungeon-tiles.test.cjs`, `tests/body-part-inspection-removal.test.cjs`, `tests/player-character-creation.test.cjs`, `tests/named-character-portraits.test.cjs`, `tests/named-story-character-raid.test.cjs`, and `tests/unit-training.test.cjs`. Updated the existing Reveal All banner assertion to expect the new expanded-party asset path rather than the removed legacy flat filename.

### Validation

- GitHub Actions run [#2823](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53114554759), final validated `main` head `21f5c9b`:
  - JavaScript syntax check: **passed**.
  - Embedded Dungeon UI script syntax check: **passed**.
  - Full configured Node suite: **833 tests — 829 passed, 4 failed, 0 skipped**.
  - Every test added or directly affected by this task passed, including the 20-member registry, the four 50-image directories, random/stable party banner identities, duplicate portrait fallback, four-character Dungeon formation, updated Reveal All banner assertion, and updated combat iframe cache assertion.
- The four remaining failures are outside this task:
  1. Creature asset inventory expects only `named_characters` in a directory that already contains other creature PNGs.
  2. A stale named-character inventory test expects `leon kennedy.png`; the existing image has already been corrected to the resolver's `leon_kennedy.png` filename.
  3. Demon Lord HP test expects 125 while the current engine returns 126.
  4. Unit Training test fixture supplies a unit that is not alive/available at home, so the engine's availability error does not match the test's expected wording.
- The two task-specific assertion failures from the first CI attempt were corrected in commit `21f5c9b`; the updated run confirms both now pass.
- Pages build and deploy run [`53114294347`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53114294347): **build, report-build-status, and deploy succeeded** for the source implementation. The subsequent `21f5c9b` commit updates regression expectations only; source behavior is unchanged.

### Compatibility

- No save schema/version change, migration, save conversion, or new persisted field.
- The existing `party.bannerId` is the only persisted banner identity and remains stable across list/modal views and viewport changes.
- Existing 2–20 party membership limit, roster data, intelligence disclosure, combat rules, battle positions, and save/load behavior are unchanged. Dungeon token edits are presentation and formation display only.

---
## 2027-01-01 — Rename existing Leon Kennedy portrait to resolver filename

**Status:** Completed on `main`.

The original portrait was not missing. A recursive Git tree inspection found the existing image at `assets/creatures/named_characters/leon kennedy.png`. Its filename contained a space, while the central portrait resolver expected `leon_kennedy.png`.

- Renamed `assets/creatures/named_characters/leon kennedy.png` to `assets/creatures/named_characters/leon_kennedy.png`.
- Reused the original Git blob SHA `945a1ed40b3dae202ece8060b80961c2fd9132a5` (899,451 bytes); the artwork itself was not altered, converted, regenerated, or re-uploaded.
- Verified the new path exists and the old path no longer exists; the new file resolves to the exact same blob SHA.
- Existing `tests/named-character-portraits.test.cjs` already asserts the canonical path exists and uses the central resolver. The rename directly satisfies that regression.

**Rename commit:** `ac65bdefe4b3774e3b7e4ae845a380bfd3eb5a27`.

---

## 2026-12-31 — Combat End Turn diagnostics, named portrait fallback, and Adventurer profile cleanup

**Status:** User-approved implementation committed directly to `main`. The tactical and world End Turn regression paths pass, including the daily boundary while combat is active. The exact in-game `turn is not defined` message was not reproducible against the fresh source in the test environment; stale embedded page / engine cache keys were identified and refreshed together. **Leon portrait filename corrected:** the original image was present with a space in its filename and was renamed without changing its binary contents.

### Implemented

- `index.html`: refreshed the embedded Dungeon iframe cache key to `dev.html?v=combat-turn-engine-refresh-20270101-2`. The parent End Turn handoff now logs the complete exception stack before showing the error message, without changing the existing postMessage action or turn rules.
- `dev.html`: refreshed the engine script cache key to `engine.js?v=combat-turn-global-20270101-1`, so the current UI loads the current engine instead of reusing the older cached script. Failed Dungeon actions now log their full exception stack. Added graceful initial-letter fallbacks for named-character portraits in combat and Adventurer rosters when an image request fails.
- `diplomacy-ui.js`: centered the selected member's name; displayed large ten-star Veterancy without an `x/10` counter; removed the redundant race and condition lines; rendered Morality as a descriptive word (90 = bold **GOOD**, null / undiscovered = **UNKNOWN**); changed the rank/class separator to `·`; removed the `Guild Name` label while retaining an actual recorded guild name; filtered `autoOffHandClassId` from equipment details only. Internal equipment metadata remains unchanged.
- `diplomacy.css`: enlarged and centered the Veterancy stars and member name; removed the Head of Government surrounding box; retained its heading in gold and changed the name / rank / class line to white; styled the missing-portrait fallbacks.
- `index.html`: refreshed Diplomacy UI script and stylesheet cache tokens after the profile rendering changes.
- `IMPLEMENTATION_SPEC.md`: records the approved scope, findings, and unresolved portrait asset dependency.
- Added `tests/combat-turn-regression.test.cjs` and included it in `.github/workflows/tactical-skill-ai.yml`. It checks Next Battle Turn, global End Turn, the eighth tactical turn, the turn-3-to-turn-4 day boundary during combat, current parent/iframe button paths, and fresh embedded asset cache keys.
- Updated focused party-profile, portrait-loader, Dungeon cache, Unit Training cache, and character-creation cache assertions.

### Root-cause findings and remaining dependency

- The current `engine.js` and `dev.html` button paths did not reproduce the reported exception with the direct combat regression states. Those tests now cover both tactical and world turn advancement, including the daily processing boundary.
- The embedded page and engine script previously retained older cache tokens. Both are now refreshed, and the parent and iframe action handlers log full exception stacks if the same error recurs. Because the user's live in-browser state and original error stack were not available in this run, the precise original throw site cannot be claimed as proven.
- `named-character-portraits.js` already maps the stable key `leon_kennedy` to `assets/creatures/named_characters/leon_kennedy.png`. Inspection of the complete recursive Git tree found the existing 899,451-byte image at `assets/creatures/named_characters/leon kennedy.png` (space before `kennedy`). The asset was renamed to the resolver's expected underscore filename by creating a new tree that reuses the exact original blob SHA `945a1ed40b3dae202ece8060b80961c2fd9132a5`; verification confirms the old path is gone and the new path has the same blob SHA and size. No re-upload or image regeneration was needed.
- The initial diagnosis that Leon's PNG was absent was incorrect because it checked only the target filename rather than listing the directory. The rename corrects that mistake.

### Tests and validation

GitHub Actions run [#2814](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53109023124):

- JavaScript syntax check: **passed**.
- Embedded Dungeon UI script syntax check: **passed**.
- Focused combat regression tests: **passed**, including `Next Battle Turn`, eighth-turn global advance, and world End Turn at the day boundary during an active battle.
- Combat / world End Turn UI wiring and cache-token regression: **passed**.
- Known Adventurer profile / registry presentation regression: **passed**.
- Full configured suite: **827 tests — 822 passed, 5 failed, 0 skipped**.
- The five failures were outside this task's changed behavior: creature asset-folder inventory, an Uncaring Slime AI preference assertion, the existing Demon Lord HP expectation, the missing Leon portrait file, and the Unit Training availability fixture. A preceding full run (#2813) had **822 passed / 4 failed**; the additional Slime AI assertion failed only in the later run.

### Compatibility

- No save schema/version, IndexedDB, serialization, migration, or persistent game-state format changes.
- No combat formulas, BP/AP costs, combat turn timing, automatic battle decisions, or world simulation rules were changed.
- `AutoOffHandClassId` remains available internally; only user-facing rendering suppresses it.
- The morality text and portrait fallbacks are presentation-only. Unknown dossier values remain unknown.
- No `SYSTEMS.md` or `DESIGN_DECISIONS.md` update was needed; no new gameplay rule was introduced.

### Key commits

- Requirements-first spec: `776567049d37d7478ec939f085e7d3a2d6b0fb54`.
- Adventurer member-profile rendering: `46e6b2a592f183b3b8d2eae80188dfa3b11af50d`.
- Adventurer registry styling: `e08647380f7af19becc33a0c5076f5562935ee1f`.
- Combat regression test and CI registration: `4700fb72719632c440659aec3a6f3ad0808857d8`, `ba8f58f11f00c0f7531dd55f78ac91af1e04f603`.
- Embedded engine cache refresh: `41c41ddfe786ae56d9d7d0a7860fa4626943c621`.
- Day-boundary combat regression: `eadeaccc0236a0ef05b310da8eed8a9669ec5b7c`.

---

## 2026-12-31 — Dungeon HUD, crafting layout, and Throne Room rotation

**Status:** Implemented directly on `main`. GitHub Pages deployment succeeded. Final CI JavaScript syntax checks passed; the configured test suite executed all 822 tests with 818 passed, 4 unrelated failures, and 0 skipped.

### Implemented

- `index.html`: removed the End Turn button from Your Territory and placed the same single button in the global header directly below Day/Turn. The existing `advanceTurn()` click handler and disabled-state logic remain in place. The parent iframe cache key is now `dev.html?v=dungeon-hud-throne-rotation-20261231-2`.
- `dev.html`: removed XP and duplicate Day/Turn from the iframe resource row; widened the Dungeon map card; moved floor and terrain selectors into Dungeon Settings; removed the requested explanatory paragraphs and Dungeon-only cards; moved candle, wall-torch, and remove-light actions into the vertically scrollable floating placement bar; added a separate Rotate Throne Room action. The sprite rotates inside its tile button so the selection/border does not rotate. The engine script cache key is `engine.js?v=dungeon-throne-rotation-20261231-1`.
- `engine.js`: added `rotateDungeonRoom`, restricted to the Throne Room, cycling 0°, 90°, 180°, 270°, then 0°. The value persists on the existing room record; it has no AP/DP cost and does not change position, collision, blocking, pathfinding, or battle behavior.
- Restored the pre-existing `function units()` Summon-screen renderer from the pre-change `main` snapshot after finding that the first Dungeon-renderer replacement had accidentally removed it. The parent render registry still references `units: units`; without that function the game threw the exact runtime error `ReferenceError: units is not defined` before a screen could render. The renderer is restored byte-for-byte, its atlas/tile-selection assertions are active, and the iframe key was bumped to force browsers to fetch the repaired page.
- Updated cache-key assertions in the existing Unit Training, body-part, character-creation, named-portrait, and named-story-raid tests.

### Tests and validation

- CI JavaScript syntax check: passed.
- CI Dungeon UI script syntax check: passed.
- Dungeon UI layout / card-removal / floating lighting controls / sprite-only rotation test: passed.
- Throne Room 90° cycle, save/reload persistence, and legacy-save default test: passed.
- Existing Summon-screen atlas renderer and tile-selection test: passed.
- World-map / End Turn header placement test: passed.
- Full configured suite: 822 tests, 818 passed, 4 failed, 0 skipped.
- Remaining failures are outside this task:
  1. Creature asset-folder inventory expects only the named-character directory.
  2. Demon Lord HP regression expects 125 while engine returns 126.
  3. Named-character portrait test cannot find `leon_kennedy`.
  4. Unit Training fixture attempts a pair with a unit that is not alive/available at home.
- Pages deployment workflow: succeeded.

### Commits

- Requirements-first specification: `54c6c9f8c1120948a31dd6d3bbf23f2e2642bd24`.
- Initial implementation: `424078fdfe329bc51d40810ccee5d5885bc82789`.
- Dungeon renderer syntax correction: `00c490951651810c654660bcd8611134cc69c4b6`.
- Restored missing Units renderer: `112743ee4be9e7dc2d41f4235924663cf3c44aae`.
- Refreshed iframe cache after renderer restoration: `eec9d468f75d9119785f72daa23e115c76b72492`.
- Final cache-test correction: `42629a14e2056e1686e0da6d502a567914b146d4`.

### Compatibility

- No save schema/version change or migration.
- Older rooms without `artRotation` display at 0° until first rotation.
- Existing Dungeon room/unit engine APIs remain available; only the specified Dungeon page cards were removed.
- Candle/torch AP costs and behavior, room placement, and world turn advancement are unchanged.

---

## 2026-12-31 — Include lifetime Body SP in Demon Lord maximum HP

**Status:** Implemented directly on `main`; final GitHub Actions validation pending.
**Baseline before implementation:** `d9182b9c27b1185b3d98f8fb58eadf101c080539`.
**Scope:** HP formula and regression/documentation only. The user's other recently reported page/startup symptoms were explicitly withdrawn after restarting the PC and are not included in this change.

### Implemented

- `engine.js`: Demon Lord pre-injury base maximum HP now multiplies race-base HP by both the effective Body-rank multiplier and `1 + lifetimeBodySP * 0.003`. The existing `combatStatPoints(unit, "body")` helper supplies the lifetime investment total. Level HP (+2 per level above 1) and Veterancy HP (+10 per star, capped at ten stars) remain flat additions.
- `tests/demon-lord-races.test.cjs`: updated the HP regression to include the 0.3% per Body SP factor; added coverage proving further lifetime Body investment after rank S continues to increase maximum HP. Existing absolute-missing-HP and save-hydration percentage assertions remain.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`: documented the new formula and the continued post-S investment behavior.
- `IMPLEMENTATION_SPEC.md`: narrowed the active approved task to this HP-only change.

### Commits

- Requirements-first HP-only specification: `d9182b9c27b1185b3d98f8fb58eadf101c080539`.
- Engine formula: `0c98ece852e5f02a00c509cc0f340cecf2fad164`.
- Focused regression tests: `1e3d9eb7ff3e915ac76576168279afa9d69eb463`.
- Systems documentation: `024d0bc8beb5c5f9b30e44133ddd64eced50bf88`.
- Design decision: `3291ad19622138ba677623292ff5bb749e3c99f8`.

### Validation

- Local test execution was unavailable because the runtime could not reach GitHub to clone the repository.
- GitHub Actions validation is pending; record the actual workflow run and result here after it completes.

### Compatibility

- Uses the existing lifetime Body investment field; no new persisted fields, save schema/version changes, migration, or save deletion.
- No startup/cache, player-profile, world-intelligence, diplomacy, combat, or other unrelated changes.

---

## 2027-01-01 — Fix stale engine cache for Unit Training API

**Status:** Cache/version correction and regression wiring committed directly to `main`; final CI run is in progress.
**Baseline:** `e3a75a97dac608e78648dac0d7802af4b5de9726`.
**Reported runtime error:** `E.getPlayerUnitTrainingPairs is not a function` on the Units screen.

### Root cause and correction

- The current `engine.js` defines and exports `getPlayerUnitTrainingPairs` and `getPlayerUnitTrainingMemberIds`, and the Units screen's `unitTrainingPanel()` calls them during render.
- `dev.html` continued to request `engine.js?v=demon-lord-race-skills-20261231-1`, a cache key that predated the player Unit Training API. The UI could therefore be current while the browser/CDN supplied an older engine script without those exports.
- `dev.html`: changed the engine asset URL to `engine.js?v=unit-training-api-20261231-1`.
- `index.html`: changed the embedded Dungeon iframe URL to `dev.html?v=unit-training-api-20261231-1`, forcing the parent page to request the refreshed UI.
- `tests/unit-training.test.cjs`: added a regression verifying the engine API functions exist and that the Units page references the refreshed engine cache token.
- `.github/workflows/tactical-skill-ai.yml`: registered the existing `tests/unit-training.test.cjs` suite in the configured Node test command.
- Updated existing tests that asserted superseded iframe cache tokens. Updated the named-character asset inventory assertion for the newly supplied Sung Jin-Woo image and current Leon filename.

### Commits and files

- Requirements-first specification: `93c7a25c5b9233a25c48403a0fb3bb054660ec41`.
- Engine/page cache refresh, focused training regression and CI inclusion: `fd703339506a5c742f8ce23748915805e52769ae`.
- Direct cache-token assertion cleanup: `410932f9beac2cceb2a6f85c75265d23af575869`.
- Current cache-expectation regression updates: `38fb806b9870394de5d5065c934e3f04224ea47b`.

Changed files: `IMPLEMENTATION_SPEC.md`, `dev.html`, `index.html`, `tests/unit-training.test.cjs`, `tests/named-character-portraits.test.cjs`, `tests/body-part-inspection-removal.test.cjs`, `tests/named-story-character-raid.test.cjs`, `tests/player-character-creation.test.cjs`, and `.github/workflows/tactical-skill-ai.yml`.

### Validation

- Direct source inspection confirmed the current engine export and the matching Units screen call.
- GitHub Actions run [#53083799850](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53083799850) on current `main` head `38fb806b9870394de5d5065c934e3f04224ea47b`: JavaScript syntax check passed; embedded Dungeon UI syntax check passed; full Node test step was still in progress when this entry was written.
- Final suite outcome and any unrelated pre-existing failures will be recorded after the run completes.

### Compatibility

- No Unit Training rules, progression behavior, combat behavior, saved-state fields, save serialization/schema/version, database, or migration changed. This fix only refreshes script cache URLs and adds regression/CI coverage.

---

## 2027-01-01 — Center the purple starting-territory marker pointer

**Status:** Implemented directly on `main`; no feature branch or pull request.
**Baseline:** `8cd770e1ee417db4cba94847345846ecd53d2ca5`.
**Relevant commits:**
- Requirements/spec: `ef7e9a88d2c55c28c6b99cc26ff1bd4838b0a63d`.
- Inline SVG update in `index.html`: final geometry commit `7d8277c0736dfff5bb8de2e02adb17c4e66c2f28`.
- Regression test update in `tests/world-map-mobile-layout.test.cjs`: final test commit `19b94d6f440296607b5634e4f92995485ae7e5e5`.

### Implemented

- `index.html`: changed only the outer SVG silhouette for the purple `claimTerritoryBtn` starting-territory demon marker. The point now ends at the horizontal center of the icon; the left and right outline curves are mirrored.
- Preserved the purple outer fill, dark-purple demon face, facial features, SVG viewBox, 68×76 marker dimensions, CSS, position, drop shadow and pulsing animation.
- Left the separate country-polity rank marker PNGs under `assets/world/markers/` and the country-information emblem unchanged.
- `tests/world-map-mobile-layout.test.cjs`: added a regression checking the centered bottom tip, removal of the old left-offset tip, and retention of the original purple demon design.

### Validation

- Direct source assertions on the latest `main` content: passed for marker existence, centered symmetric bottom-point geometry, removed old point, retained purple fills, and retained face detail.
- GitHub Actions run [#53069162450](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53069162450) is associated with the final source-and-test head `19b94d6f440296607b5634e4f92995485ae7e5e5`; it was still in progress when this log entry was written. Full syntax and configured Node-suite results are therefore pending, not reported as passed.

### Compatibility

- Presentation-only SVG geometry adjustment. No gameplay rules, world-map selection behavior, persistent state, save fields/schema/version, or migration changed.

---

## 2027-01-01 — Rename Primordial Dragon final evolution to Creator Dragon

**Status:** Implemented directly on `main`; no feature branch or pull request.
**Baseline:** Latest inspected `main` commit `d898d290bdd2d843ae11f320e6be97ead51ecca3`.
**Gameplay commit:** `f2c4f7fdd22df653b582cb4a330011c9b1ee9454`.
**Regression-test commit:** `50fb6db350c496d72780dccdbedf88fdabb67f10`.

### Implemented changes

- `data/race_monster_catalogue.js`: renamed the stage-3 `dragon_primordial` evolution from **Creator Wyrm** to **Creator Dragon**. Cosmic Dragon and Dragon God remain stages 1 and 2.
- The stable generated form identity, root/parent links, evolution stage, Draconic race, Dragon summon requirement, anatomy, equipment capability, stats, and skills are unchanged.
- `tests/creature-base-data.test.cjs`: added a regression for the Creator Dragon name, stage 3, root ID, parent link, Draconic race, Dragon summon requirement, and existing non-humanoid/weapon flags.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`: documented the apex name and current Dragon summon roster.
- `IMPLEMENTATION_SPEC.md`: recorded the current request and acceptance criteria before the gameplay edit.
- No new summon family was added. The current roster has 12 race-specific roots plus eight universal roots per Demon Lord race (20 choices at S Creation); Creation rank gates availability, and evolutions are progression outcomes rather than direct summon choices.
- No save schema/version, migration, or save-state shape change.

### Validation

GitHub Actions run [#53068320006](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53068320006) on code/test head `50fb6db350c496d72780dccdbedf88fdabb67f10` completed with one unrelated pre-existing asset-test failure:

- JavaScript syntax checks: passed.
- Embedded dungeon UI script syntax check: passed.
- Creator Dragon regression: **passed** (test 100).
- Full configured Node suite: **808 passed / 809 total, 1 failed, 0 skipped**.
- The lone failure is `tests/body-part-inspection-removal.test.cjs` test 3, which still asserts that `assets/creatures/` contains no non-named images. The latest pre-task `main` commit `d898d290bdd2d843ae11f320e6be97ead51ecca3` is titled "Creature Icon Update v1" and added 300 PNGs under `assets/creatures/`; the failing assertion still expects that directory to contain only `named_characters/`. The failure is not in the Dragon catalogue/name regression and was not modified as part of this task.
- Save schema/version unchanged; no migration.

### Files changed for this task

- `IMPLEMENTATION_SPEC.md`
- `data/race_monster_catalogue.js`
- `tests/creature-base-data.test.cjs`
- `SYSTEMS.md`
- `DESIGN_DECISIONS.md`
- `IMPLEMENTATION_LOG.md`

---

## 2026-12-31 — Creature race, anatomy, and equipment classification corrections

**Status:** Implemented directly on `main`; no feature branch or pull request.
**Baseline:** Latest inspected `main` before this task; most recent observed baseline commit `43077f6d42fac1e97fb7a1d8db4abe45684e4ac1`.
**Target:** `main`.
**Code/test head:** `ecb420fe6766af18d5e498aad50f8e5a4971eaec`.
**Documentation commits before this result record:** `b1bc88040d3b766ff80f81de25207061c7b11f75` (`DESIGN_DECISIONS.md`) and `32ee771728366a0c5faaa4678e0bf5a41ce1fe23` (`SYSTEMS.md`).

### Implemented changes

- `data/race_monster_catalogue.js`: added `dwarf_titan` (Earth Golem) and `dragon_flameknight` (Lava Golem) to the existing `humanoidBaseSummons` set. They now use the same existing humanoid, weapon-capable, and natural-damage behavior as Kobolds; the existing armor slots remain available. Their six generated evolution forms inherit the flags.
- `data/race_monster_catalogue.js`: introduced explicit race overrides for exactly three generated forms: Verdant Colossus (`elf_grovewarden_evo3`), Storm Titan (`elf_stormlord_evo2`), and Forge Colossus (`dwarf_ironbreaker_evo3`). Each has `race: "construct"`; its original `raceFamily`, `raceSummonRequirement`, evolution root, and parent link remain unchanged.
- Preserved existing Construct status for Earth Golem / Granite Titan / Adamant Colossus / Worldforge Titan and Lava Golem / Molten Golem / Volcanic Colossus / Magma Titan.
- Preserved exceptions: Titanbreaker remains Dwarf; Slime Colossus, Slime Titan, and Primordial Colossus remain Slime; Titan of the Deep remains Beast.
- Draconid Scout/Stalker/Skyguard/Starcaller, Draconid Guardian/Drake Guardian/Wyrm Guardian/Ancient Draconic Warden, and Draconic Warden/Dragonlord Warden/Elder Dragon Sentinel/Primordial Dragon Warden remain Draconic race, Dragon-lineage summonables, and humanoid/weapon-capable. Animal-bodied Dragon-lineage branches remain non-humanoid.
- No engine equipment subsystem, save schema/version, migration, or unrelated combat behavior was added or changed.

### Regression coverage

- `tests/creature-base-data.test.cjs`: added three regressions covering Construct root/evolution race and equipment capability; actual weapon and armor equip operations using the existing `equipGear` path; all approved named-race exceptions and preserved source lineages; and Draconid branch anatomy versus animal-bodied Dragon branches.

### Validation

GitHub Actions run [#53066683915](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53066683915) on code/test head `ecb420fe6766af18d5e498aad50f8e5a4971eaec` completed successfully:

- JavaScript syntax checks: passed.
- Embedded dungeon UI script syntax check: passed.
- Full configured Node integration suite: **808 passed / 808 total, 0 failed, 0 skipped**.
- All three new creature-classification regressions passed.
- Save schema/version unchanged; no migration.

### Files changed for this task

- `IMPLEMENTATION_SPEC.md` — requirements and acceptance criteria recorded before gameplay edits.
- `data/race_monster_catalogue.js` — existing anatomy set and explicit evolution race overrides.
- `tests/creature-base-data.test.cjs` — classification, lineage, and gear regressions.
- `DESIGN_DECISIONS.md` — confirmed lasting classification decisions.
- `SYSTEMS.md` — current system behavior documented.
- `IMPLEMENTATION_LOG.md` — this result record.

---

## 2026-12-31 — Remove body-part inspection UI and non-named creature art

**Status:** Implemented directly on `main`; no pull request opened. Implementation commit `37c6e269f98d3063fadf851ecc554b9e59de1e77`; cache-expectation test correction commit `43077f6d42fac1e97fb7a1d8db4abe45684e4ac1`. Specification recorded in commit `4deeec93ad623dc012fe3ec4a94f6a4284a076c4`.

### Implemented

- `dev.html`: removed the shared Character Condition panel from the TEST page, its script/CSS references, and its mount. Removed the combat character-inspection Body tab, its panel content, and its mount. Gear, Stats, Skills, and all unrelated TEST controls remain.
- Deleted the shared body-part inspection UI files: `condition-panel.js` and `condition-panel.css`.
- Deleted the obsolete standalone creature inspector/test and its support files: `creature_test.html`, `creature_inspect.js`, `creature-inspector.js`, `creature-inspector.css`, and `assets/creatures/creature_zones.js`.
- Deleted all 22 non-named creature PNGs directly under `assets/creatures/`.
- Preserved the entire `assets/creatures/named_characters/` directory, including all nine existing portrait images. The active parent folder now contains only `.gitkeep` and `named_characters/`.
- `index.html`: changed the embedded `dev.html` cache token to `remove-body-part-inspection-20261231-1`.
- Added `tests/body-part-inspection-removal.test.cjs` and registered it in `.github/workflows/tactical-skill-ai.yml`.
- Updated the three existing tests that asserted the previous `dev.html` cache token: `tests/named-character-portraits.test.cjs`, `tests/named-story-character-raid.test.cjs`, and `tests/player-character-creation.test.cjs`.

### Preserved scope

- `engine.js` was not changed. Localized wounds, body-part health, and limb injury effects remain combat mechanics; only their inspection/test UI was removed.
- No save fields, save schema/version, migration, or persistence behavior changed.
- `archive/pre-intel-diplomacy/` and all nine named-character portrait files were untouched.

### Validation

- Post-change tree verification confirms no non-named image files remain directly under active `assets/creatures/`; all nine named-character portraits remain; all seven obsolete inspector/support files are absent; there are no remaining condition-panel/body-tab references in active `dev.html`.
- Both JavaScript syntax-check workflow steps passed on the validation runs.
- The six new body-part-inspection removal regression tests passed **6/6** on GitHub Actions run [#53065936255](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53065936255).
- Initial full-suite run #2556 passed 802/805; its three failures were existing hard-coded expectations for the prior `dev.html` cache token. Those three tests were corrected in commit `43077f6`.
- The next full-suite run #2557 attempt 1 passed 803/805, with two unrelated existing creature combat-action failures in `tests/creature-evolution.test.cjs`. Attempt 2 passed 804/805, with a different unrelated existing allied Adventurer skill-execution failure in `tests/player-character-creation.test.cjs`. The failures differed between attempts, so they were not changed as part of this UI/assets cleanup.
- GitHub Actions run [#53066211711](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53066211711) attempt 3 was queued when this log entry was written; a full-suite green result has not yet been confirmed.

---

## 2026-12-31 — Known Party details, Demon Lord HP progression, Summon atlas, and hybrid parent validation

**Status:** Implemented on a fresh branch from current `main`. Draft PR #83 is open for review/testing and is not merged.
**Baseline:** `main` at `d5027bf219302731c7d6e8397b7808b2d5276a0e`.
**Branch:** `fix/party-details-hp-atlas-hybrid-breeding`.
**Final tested head:** `02443795909e52dbe305a027fc9692e8c014233a`.
**Scope:** Four non-banner fixes from the current user request. Banner artwork and existing banner border-box dimensions were left untouched.

### Implemented changes

- `engine.js`: Demon Lord pre-injury base maximum HP now uses `round(raceBaseHP × effectiveBodyRankMultiplier + 2 × (level − 1) + 10 × VeterancyStars)`. Body scales only the race base; level and stars add flat HP. Level-up, Body investment, race selection, Veterancy star gain, and save hydration refresh derived health. Ordinary in-game maximum-HP increases preserve absolute missing HP. Save hydration preserves the saved HP percentage to retain established legacy-save behavior.
- `engine.js`: member-specific intelligence dossier facts now include unlocked active/ultimate and passive skill summaries when available.
- `dev.html`: Known Adventurer detail view now includes stat ranks, equipment, and unlocked active/ultimate/passive skills. The Summon tile-selection map uses the selected dungeon atlas through the existing loader and `tileArtStyle` renderer. Hybrid parent dropdowns start unselected and explain that two distinct parents are required.
- `diplomacy-ui.js` / `diplomacy.css`: Known Party member portraits become clickable when the dossier includes an individual member identity. The opened detail panel displays only member-specific facts already present in the intelligence dossier. Summary-only entries without an individual identity remain non-interactive.
- `breeding-system.js`: parent identity is canonicalized before self-pair validation, blocking the same Demon Lord from being selected through `player` and `demon_lord` aliases.
- `index.html`: browser cache tokens updated for the changed iframe and Diplomacy assets. No banner sizing rules were changed.
- Documentation: updated `IMPLEMENTATION_SPEC.md` before gameplay edits, and updated `DESIGN_DECISIONS.md` and `SYSTEMS.md` with the confirmed HP and compatibility rules. Save schema/version remains unchanged; no migration added.

### Regression coverage

- `tests/demon-lord-races.test.cjs`: additive +2-per-level and +10-per-star HP, Body multiplier, in-game absolute missing-HP preservation, and save hydration percentage preservation.
- `tests/creature-base-data.test.cjs`: level-3 Oni race HP includes its +4 flat level HP.
- `tests/breeding-lifecycle.test.cjs`: same player rejected when submitted through alternate `player` / `demon_lord` references.
- `tests/diplomacy-party-roster.test.cjs`: dossier-backed character detail selection, skills, and summary-only non-interactivity.
- `tests/dungeon-tiles.test.cjs`: Summon screen loads the selected atlas and uses the shared tile-art helper.
- Updated three iframe cache-token assertions to match the new `dev.html` cache token. The configured workflow list was otherwise preserved.

### Final validation

GitHub Actions run [#2517](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53048765516) on final tested head `02443795909e52dbe305a027fc9692e8c014233a` completed successfully:

- JavaScript syntax checks: passed.
- Embedded `dev.html` script syntax check: passed.
- Full configured Node integration suite: **799 passed / 799 total, 0 failures, 0 skipped**.
- Save schema/version: unchanged.

PR [#83](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/83) remains a draft and is not merged. Await user review/testing before merge.

---

## 2026-12-31 — Demon Lord racial skills and shared Basic Attack (current-main port)

**Status:** Current-main implementation and approved corrections are complete. GitHub Actions run #52925368711 passed the full configured suite (793 passed, 0 failed); merge to `main` is pending.
**Baseline:** current `main` at `3d9a8156d7cb229e32976acb5661257128c469c2`.
**Merged work explicitly preserved:** PR #78 autonomous rival Demon Lord Vassal recruitment (including per-Lord AP isolation and its integration tests) and PR #79 Known Parties banner/layout fixes.
**Previous work:** A first implementation attempt was created on a branch based on an earlier main. It is not being merged directly because it was 57 commits behind current main. The approved changes are being reapplied selectively onto this fresh branch.


### Approved corrective pass after first full-suite result

- Updated `IMPLEMENTATION_SPEC.md` before gameplay edits with the approved corrective scope and acceptance criteria.
- `engine.js`: renamed the player skill-range local to `skillDistance` so the shared `distance()` helper remains callable, and restricted player Demon Lord skill resolution to the currently unlocked derived racial pool. Adventurer class-catalogue IDs can no longer fall through when the racial lookup is empty.
- AI regressions now make a legal class/creature skill clearly more valuable and affordable when asserting skill execution; this preserves Basic Attack as a valid lower-cost candidate rather than forcing the AI to ignore it.
- Updated three stale iframe cache-version assertions to match the current `index.html` token. The runtime URL was not changed.
- Updated the world XP fixture to use the Human-equivalent derived racial roster and explicit `baseDamage`, rather than injecting an Adventurer-style skill into a Demon Lord.
- First corrective workflow run #52924799397: both JavaScript syntax gates passed; the Node suite had one fixture-only failure because the test Demon Lord began at level 3 and did not level from its share. The fixture was corrected to an unspecialized level-one base/Human-equivalent Demon Lord.
- Second corrective workflow run #52925023892: the level-one XP fixture passed; the only remaining failure was the creature skill execution assertion. The cause was preference scoring: Basic Attack supplied an explicit `physical` tag while the authored creature skill relied on `actionType: physical` and lacked that generic tag.
- `skill-system.js`: `preferenceScore` now adds the matching `actionType` category preference when the authored tags omit that category. `tests/tactical-skill-ai.test.cjs` now directly verifies the fallback; the creature execution regression retains a higher-value affordable physical skill.
- GitHub Actions run [#52925368711](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52925368711) on code commit `1e000acdb1ab77ebd4b4111750ed984e598f9ed0`: JavaScript syntax checks passed; embedded `dev.html` script syntax passed; full configured Node integration suite **793 passed / 793 total, 0 failures, 0 skipped** (53.84 seconds). This run includes `tests/rival-vassal-recruitment.test.cjs` and `tests/diplomacy-party-roster.test.cjs`. The only commit after the tested code head is this implementation-log update.
- Corrective commits: `d24b53855bfbb88ef96744033b2f7b78c6edd2f0` (combat and test corrections); `b100f4245039f226f9959556f32e8805568a0bd0` (level-one XP fixture correction). Save schema/version remains 1; no migration or unlock roster was added.

### Current-main implementation port (after documentation checkpoint)

- Added `data/demon_lord_race_skills.js`: 220 tailored skills over 11 races; exact base/Human pool identity; race-specific physical/magical splits; Body/Magic effective-rank unlock helper and D/C/B/A/S distribution.
- Updated current-main `engine.js` (not copied from the stale prior branch): removed Aura Knight starter-skill validation, added derived Demon Lord racial skills, and added shared Basic Attack resolution for players, allied units, and invading units. The Basic Attack charges 1 BP + 3 stamina and bypasses skill-specific multipliers/effects.
- Added explicit Basic Attack candidates to allied/invading AI action scoring; skill-use preferences do not suppress the Basic Attack option. BP is charged by the action caller once.
- Preserved the current-main autobattler composite power calculation and added a universal Basic Attack floor to the attack input; derived racial skills feed into the existing skill attack and skill-count components. Staff is excluded from physical flat weapon damage and the floor does not use staff rating.
- Updated `index.html` to remove the Aura Knight starting-skill choice while retaining name/gender and the intervening PR #79 Known Parties/menu changes. Updated `dev.html` Stats/Attack UI and loaded the race catalogue in browser and Worker paths.
- Updated the current-main workflow, adding the race catalogue syntax check and race skill test while retaining the existing rival Vassal-recruitment integration test and complete current-main test list.
- Updated/added regression coverage for race catalogue/unlock distribution, name/gender-only creation, Basic Attack resource costs/skill-effect exclusion, AI action scoring, world Basic Attack floor, skill attack above floor, and staff rating exclusion.
- Save schema/version remains 1. Unlocks are derived from current race and effective Body/Magic ranks; no migration or saved unlock roster was added.
- Confirmed current-main baseline `3d9a8156d7cb229e32976acb5661257128c469c2`; diff is ahead 7 / behind 0 at this checkpoint. PR #78 and PR #79 changes remain in the branch.
- Static syntax checks passed for engine, race catalogue, Worker, index/dev inline scripts, and changed tests. Catalogue checks confirmed 11 pools / 220 skills, base/Human identity, and 14-skill D/C/B/A/S distribution. The full repository Node test workflow has not yet completed; CI is the merge gate.

### Requirements and handoff docs committed before gameplay changes

- Prepended the complete Demon Lord skill / Basic Attack requirements and acceptance criteria to `IMPLEMENTATION_SPEC.md`, preserving the newer main spec sections below.
- Added the full task rules to `DESIGN_DECISIONS.md`, preserving PR #78 and #79 decisions.
- Updated `SYSTEMS.md` to replace the temporary Aura Knight starter skill and skill-only Demon Lord attack rules with the confirmed target behavior.
- Added `DEMON_LORD_RACE_SKILLS_IMPLEMENTATION_GUIDE.md` as a standalone handoff for an agent who has not read the conversation.
- No gameplay, Worker, UI, save, or test source files changed in this checkpoint.

### Reconciliation requirements

- Reapply changes against current-main `engine.js`; retain PR #78 rival recruitment code and its AP-isolation behavior.
- Retain PR #79's newer main-menu/Diplomacy/iframe/cache changes when removing the Aura Knight character-creation skill chooser.
- Preserve current main workflow test list, especially `tests/rival-vassal-recruitment.test.cjs`; only add Demon Lord skill/basic-attack checks.
- Keep save schema/version at 1; derive unlocked skills from current race and effective Body/Magic ranks.

### Next verification

- Port the race catalogue, player/AI Basic Attack, world-autoresolve floor, character-creation/UI/Worker changes, and focused regressions on this branch.
- Run the full configured GitHub Actions suite and record the exact result before merge.
- Do not merge unrelated or still-failing changes.

---

## 2026-12-30 — Add Long Haochen post-level-50 named-character portrait

**Status:** Implemented, refreshed onto current `main`, and merged through PR #77 on 2026-12-31. Merge commit: `b981378248083c5e136cc2e0c884e8e72a562085`.
**Baseline:** `main` at `9cdeba2ca6bf3382eccee0efd565636583ae42ad`.
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Long Haochen post-level-50 portrait”.
**Authorization:** User approved the exact portrait-only change in this conversation.

### Implemented

- Confirmed both portrait files were already present on the baseline branch in `assets/creatures/named_characters/`.
- Updated `named-character-portraits.js` so `long_haochen` uses `long_haochan_pre50.png` below level 50 and `long_haochan_post50.png` at level 50 and above.
- Bumped the central portrait cache key and both loader references in `dev.html` and `index.html`.
- Expanded `tests/named-character-portraits.test.cjs` to cover levels 1, 49, 50, 51, and 100, and to assert both assets exist.
- Updated `DESIGN_DECISIONS.md` to reflect the now-supplied post-50 asset and confirmed level threshold.

### Compatibility boundary

Presentation-only. No changes to character progression, combat, save fields, save schema/version, serialization, migration, IndexedDB, or cloud-save behavior. Tang San's existing portrait selection is unchanged.

### Validation

- Original PR #72 GitHub Actions run [#52881997855](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52881997855) passed 761/761 tests.
- Refreshed PR #77 run [#52894391719](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52894391719): both JavaScript syntax checks and the Long Haochen level-threshold/asset-existence regression passed. After retries, 762/763 broad tests passed; the only remaining failure was the previously observed, pre-change-main Aura Knight finisher assertion. The Slime AI assertion from the first attempt passed on retry. This portrait-only change does not touch combat or skill logic.

---

## 2026-12-31 — Remove redundant class-name prefixes from Adventurer skill titles

**Status:** Implemented, refreshed onto current `main`, validated, and merged through PR #76 on 2026-12-31. Merge commit: `2934c22c020678337b2cdbe78561ffc0160b055d`.
**Baseline:** latest `main` at `4b750932cf5719d5d61d92dc726d37f6552c7d75`.
**Final refreshed source/test head:** `6d13b75e4dde384d7cff1b700aa0afacc29ed786`.

### Implemented

- `skill-system.js`: removed automatic class/theme-name prepending from generated Active, Passive, and Ultimate skill titles. The existing move/status/ultimate name now stands alone; `skillTheme` remains in class identity metadata.
- Renamed class-name overlaps inside shared archetype name lists, including Guard Transfer, Sentinel's Warning/Ring, Guardian Resolve/Answer, Poisoner's Patience, Spellblade Harmony, and Archmage's First Principle. These titles now use distinct semantic names such as Threat Redirection, Watchline Warning, Ring of Vigilance, Protective Resolve, Protector's Answer, Toxin Patience, Arcane Blade Harmony, and First Principle of Arcana.
- `class-skill-profiles.js`: cleaned manually authored class-prefixed titles across Black Swordsman, Barren Fang, Heaven's Bastion, Sword God, Menace, Tang Sect, Dragon Bastion, Mirror Fortress, Eclipse Reaver, Starcaller, Dreamweaver, Hex Marshal, Thread Sovereign, Psychic Prodigy, White Mage, and Jade Physician. Each was renamed thematically rather than mechanically truncated.
- `tests/class-skill-design.test.cjs`: added a full-catalogue regression that checks all 272 runtime class profiles and their 10 Active / 10 Passive / 5 Ultimate skill lists. It rejects redundant owning-class prefixes (including possessives), empty titles, and duplicate names within each skill kind; it also asserts the High Medic examples are exactly Battle Focus, Renewal Pulse, and Emergency Dressing.
- `DESIGN_DECISIONS.md`: recorded the lasting rule that skill titles name the technique/effect and must not mechanically repeat the owning class name.

### F-rank catalogue finding

- The canonical Adventurer catalogue has no F-rank class row; its lowest general catalogue rank is E. Ordinary F-rank population spawns therefore use the existing generated `fallback-f-fighter` / `F-Rank Fighter` placeholder, not a catalogue class.
- The Weakest Hunter remains a separate story-only F-rank profile. No class, fallback, or rank availability was changed by this task.

### Compatibility boundary

- Skill IDs, descriptions' effect content, effects, costs, targets, ranges, ordering, unlock progression, Veterancy replacement records, class identities, AI preferences, and save data remain unchanged. Generated descriptions still reflect the current skill name.
- No combat formulas, class ranks, progression logic, save schema/version, serialization, migrations, IndexedDB or cloud-save changes.

### Validation

- Original naming implementation run [#52887972076](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52887972076) passed 763/763 tests; after refreshing on top of PR #73, integrated run [#52893756920](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52893756920) also passed **763/763 tests, 0 failures**.
- JavaScript syntax and embedded Dungeon UI syntax checks passed. The new all-runtime-class naming regression passed as subtest **26**.

## 2026-12-30 — Rebalance class starting stat ranks (clarified distribution)

**Status:** Implemented, refreshed to latest `main`, and validated; PR [#73](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/73) remains open and unmerged.
**Baseline:** `main` at `f62561400adcd4ef1352fb75dd49cb93c43e5b0a`; the branch is 0 commits behind.
**Source commit:** `204fea054464407e8d7672b18e53853bcc156901`.
**Regression-test commit:** `2ab0dc91dfaf6cac76d1c5ea9fa24093fc257342`.
**User clarification:** The first pass incorrectly gave every E–A class one stat +1 and one at class rank. That distribution is superseded. The clarified target is approximately 80% with two stats at class rank, 10% with one identity stat at +1 and a second at class rank, and 10% with three stats at class rank. Runtime overall rank is the second-highest stat, so the specialist pattern must keep its second identity stat at class rank.

### Implemented

- Updated all 174 E–A starting-stat profiles to an exact 140 / 17 / 17 distribution: 140 two-at-rank profiles (80.5%), 17 specialist one-above/one-at profiles (9.8%), and 17 three-at-rank profiles (9.8%).
- Chose the 17 specialist and 17 three-stat profiles from distinctive class themes and the existing individualized stat-investment priority order. Every remaining stat is below the declared class rank, and no stat exceeds +1.
- Preserved all 271 canonical class identities and ranks, the class-specific investment priorities, and the story-only Weakest Hunter F/F/F/F/F baseline. Upper tiers retain exactly S=2, S+=3, SS=4, SSR=5 S-ranked stats.
- Retained the narrow `skill-system.js` loader-precedence fix so stale nested catalogue metadata cannot overwrite the authored profile's starting stats or investment priorities.
- Updated `tests/class-skill-design.test.cjs` to check every runtime class profile, the 140 / 17 / 17 E–A split, exact identity-stat placement, upper-tier S counts, and the story-only exception.
- Updated `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, and `DESIGN_DECISIONS.md` with the clarified distribution and the second-highest-stat constraint.

### Compatibility and implementation boundary

- No class IDs/ranks, Active/Passive/Ultimate pools, investment priorities, weapons, playstyles, XP, Veterancy, earned stat progression, specialization rules, or combat formulas changed.
- No save schema/version, serialization, IndexedDB, cloud-save protocol, or migration changes.

### Validation

- Static audit: all 174 E–A profiles match their assigned bucket, with exactly 140 / 17 / 17 profiles. The 240 base-profile assignment rows and 31 additive S-rank classes together remain covered by the 272-profile runtime regression test.
- Original corrected-source GitHub Actions run [#52884694221](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52884694221) passed **761/761 tests, 0 failures** before the latest-main refresh. After refreshing to latest `main`, final GitHub Actions run [#52885624747](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52885624747) passed **762/762 tests, 0 failures**. Both JavaScript syntax checks passed; the full 272-profile regression passed as subtest 25. The first attempt on the refreshed branch had the known Aura Knight finisher failure, but the complete failed-job rerun passed. Both JavaScript syntax checks passed, including the embedded Dungeon UI syntax check. The updated class-profile regression passed as subtest 25.
- Earlier attempts encountered unrelated non-deterministic combat-AI failures. The Aura Knight finisher assertion also fails on pre-change `main` in runs [#52867100400](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52867100400) and [#52871311470](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52871311470); the original corrected-source run completed cleanly.


## 2026-12-30 — Synchronize active combat Inspect level and skills (implementation and CI validation complete)

**Status:** Implemented and merged to `main` through PR #69 on 2026-12-31. Merge commit: `a4cae5f206907087b2091170fc6291e4e57d23c2`. Final PR head: `5b2e6c69ec7443fb7740f558883d543fa455bbbf`. PR #70 was closed as an unmerged duplicate.
**Baseline:** latest `main` at `0022f887d9382bb35d739a863f50ba1ea6df7540` (includes the merged mobile landscape map fit/scroll work).
**Authorization:** User approved the exact active-combat snapshot synchronization, Inspect display fallback, regression coverage, and cache-key changes in this conversation.

### Implemented

- `named-story-character-roster.js`: added `syncActiveCombatProgression`. It resolves named Adventurer / story-character source records from the existing `adventurers` and `governmentHeads` registries, matches active combatants by exact ID only, and copies only level, class identity, class progression, and existing skill collections.
- `dev.html`: the three named-character TEST level presets now synchronize matching combatants already loaded in the active encounter. The Inspect header and Skills tab use the resolved total level with character/progression fallbacks. Updated the roster-helper cache key.
- `index.html`: updated the Dungeon iframe cache key.
- `tests/named-story-character-raid.test.cjs`: added an active-raid regression covering Level 100 synchronization, current class and active/passive unlock collections, same-name/different-ID isolation, combat-resource preservation, and retention after a combat turn advances the global world turn.
- `tests/player-character-creation.test.cjs` and `tests/named-character-portraits.test.cjs`: updated existing assertions for the Dungeon iframe cache key.

### Compatibility boundary

- No save schema/version, serialization, migration, IndexedDB, cloud-save, or persistent data changes.
- No XP is awarded by world-turn advancement. The synchronization runs only after an explicit TEST level preset.
- HP, Mana, Stamina, status, position, equipment, and other combat-owned values are not copied from the registry.
- No changes to `engine.js`, class/skill catalogues, combat formulas, or unrelated gameplay behavior.
- `DESIGN_DECISIONS.md` remains unchanged; this is a scoped UI/test synchronization correction, not a new durable gameplay rule.

### Validation

- Final PR validation: GitHub Actions run [#52871274526](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52871274526) on PR #69 head `5b2e6c69ec7443fb7740f558883d543fa455bbbf` passed JavaScript syntax and embedded Dungeon UI syntax checks, with **757 passed / 757 total, 0 failures**.
- Post-merge main validation: workflow [#52871311470](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52871311470) reported **756/757**. Its only failure was the existing Aura Knight finisher assertion in `tests/player-character-creation.test.cjs`; the same assertion was already failing on the pre-fix mainline in workflow [#52867100400](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52867100400). Both JavaScript syntax checks passed.
- The active-combat Inspect regression passed as subtest **325**, covering exact-ID synchronization, active/passive skill unlocks, combat-resource isolation, and retention across a global world-turn tick.
- A preceding validation run [#52870669972](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52870669972) passed the same 757-test source/test tree before the final documentation-only status commit.

### Pull request

- [PR #69](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/69) is merged into `main`. PR #70 was closed as an unmerged duplicate.


---
## 2026-12-30 — Creature breeding, hybrid Vassals, and forced-breeding rescue (merged to main; final validation recorded)

**Status:** Merged into `main` through PR #63 on 2026-12-30. Merge commit: `fe4a2e094d8ff960b620c19cce295afef33bb2b4`. Final PR head: `5f514151dd6d5a43129f743bef44030759704d7a`.
**Pre-merge main baseline:** `ff6a166b2817a01b775714fc708d1f929ccdc757`; this was PR #63's merge base and is retained in the merged history.
**Requirements-first source:** The complete standalone contract at the top of IMPLEMENTATION_SPEC.md, preserved above the latest-main spec content.
**Save compatibility:** No save schema/version bump, migration, IndexedDB version, cloud-save protocol, or parallel storage system was introduced. Breeding records are additive fields under the existing state.world, with parent/unit/Vassal metadata on existing records.

### Runtime implementation now present

- breeding-system.js now contains both shared formulas and the turn lifecycle:
  - Normal, genderless breeding for stacks assigned to existing Breeding Chambers.
  - Size-led fixed intervals, species interval modifiers, randomized litter sizes, level-1 offspring, and modest size/litter Food costs.
  - Existing Food-category inventory is the source of truth. Normal breeding resets its due timer if food is unavailable; hybrid gestation preserves progress while food-starved.
  - Monster Dens are housing-only and provide 20 size-capacity per tile. Offspring require available capacity and a free floor tile before they are created.
  - Hybrid parents may be the Demon Lord, Vassals, prisoners, or individually captured creatures. Parent gender must be one Male and one Female; there are no race compatibility restrictions.
  - Maternal race/physical baseline, better parental stat ranks, deterministic half-pool skill potential from each parent, Mother • Father identity, level-1 birth, and Vassal registration are snapshotted through conception.
  - The hybrid-only Vassal capacity override is explicit; ordinary Vassal recruitment continues to enforce its normal cap.
  - Five concurrent gestations maximum; 20% maximum AP per turn when the Demon Lord is a parent and 10% for Vassal × Vassal; both parents are locked against reuse while gestating.
  - Forced-breeding incidents remain hidden until discovery. Existing ORDER country reports and Demon Lord prisoner dossiers are used for discovery, threat/relationship/fear consequences, and one-time incident tracking.
  - Human-country discovery of a human captive creates a single urgent country rescue quest. The existing Adventurer intelligence, party roster, rescue_captive raid, Prison Cell rescue processor, country treasury, and Guild treasury are reused. Eligible high-rank parties are selected and rescue dispatch is retried through the same raid entry point.
- engine.js connects the lifecycle to the normal world turn, shared Food availability/consumption, hybrid Vassal creation, Vassal deployment/release/intelligence locks, the existing rescue processor and reward path, country/Demon Lord intelligence, and rival AI actions.
- index.html bumps the embedded dev.html iframe URL and the versioned rival simulation/Worker URLs; the existing iframe-version assertions were updated accordingly. rival-worker.js loads breeding-system.js before engine.js and uses cache-busted engine, Demon Lord simulation, and rival-runner dependencies. tests/rival-worker-runtime.test.cjs verifies the Worker engine exposes the loaded breeding rules. dev.html loads the rules module before the engine; the Units screen has stack/chamber/housing controls and hybrid parent/gestation controls. Intelligence screens expose prisoner targets and urgent rescue operations.
- demon-lord-simulation.js reserves hybrid AP from the rival Lord's nine-global-turn cohort budget, including construction-skip cycles. Zerger strategic preferences now include food procurement, housing, and breeding.
- rival-runner.js hydrates/persists Food items through the existing inventory record, assigns Zerger stacks across available Breeding Chambers, and advances each rival simulation through the same engine endTurn lifecycle for all nine global turns, so Food, gestation, AP, and rescue combat progress are processed together.
- Zerger dungeon generation is weighted toward multiple Breeding Chambers and Monster Dens.

### Regression coverage added to CI

- tests/breeding-system.test.cjs: formula, racial modifiers, size scaling, food costs, AP commitments, and housing.
- tests/breeding-lifecycle.test.cjs: genderless normal breeding, starvation reset, parent gender validation, Vassal dispatch locks, AP charges through endTurn, five-gestation limit, over-cap hybrid birth, maternal physical/stat/skill inheritance, Food purchasing, and save/load persistence.
- tests/breeding-rescue-integration.test.cjs: ORDER discovery through the existing Adventurer intelligence operation, one-time penalties/quest creation, high-rank party assignment, existing rescue raid dispatch, prison-cell rescue completion, gestation cancellation, treasury reward payment, Demon Lord prisoner-dossier discovery, and no human rescue quest for nonhuman captives.
- tests/demon-lord-simulation.test.cjs: rival AP reservation in ordinary and construction-skip cohort cycles.
- tests/dungeon-tiles.test.cjs: Monster Den is non-hostile and has 20 capacity.
- .github/workflows/tactical-skill-ai.yml includes all three breeding suites while preserving the latest-main test command, including current character/portrait coverage.

### Validation result — feature tests pass; inherited mainline failure documented

- Current `main` baseline: `ff6a166b2817a01b775714fc708d1f929ccdc757`.
- Final validated PR head: `5f514151dd6d5a43129f743bef44030759704d7a`; merged to `main` in commit `fe4a2e094d8ff960b620c19cce295afef33bb2b4`.
- GitHub Actions run [#52865016664](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52865016664) passed **751/751** tests on the earlier implementation source head. The JavaScript syntax check and embedded dungeon UI script syntax check also passed.
- Final PR-head GitHub Actions run [#52866732855](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52866732855) ran all **751 tests**: **750 passed, 1 failed**. The only failure was the existing `Aura Knight's Revenge World` finisher assertion. The exact same assertion failed on the pre-merge `main` baseline in run [#52862298915](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52862298915), which passed 725/726 tests; this failure therefore predates PR #63. All breeding, rescue, and Worker tests passed on the final PR head.
- Final PR comparison: 98 commits ahead, 0 behind; merge base `ff6a166b2817a01b775714fc708d1f929ccdc757`. GitHub reported the PR mergeable, and it was merged using a merge commit.
- No save schema/version migration, IndexedDB version, cloud-save protocol, or destructive migration was introduced.

---


---

## Current task — Adventurer spawn ranks, refreshed Known Parties intel, and named portraits (2026-12-30)

**Status:** Implemented on `fix/world-intel-spawn-portraits-20261230`; GitHub Actions passed 726 / 726 tests on code commit `0d5992366e3af635628be054f619d1ebf0e04409`. PR #68 remains open and unmerged.
**Baseline:** `main` commit `c283c306f733d7a39580c311f06f3027b5a81a5b` (PR #66 merged).
**Specification:** Added the approved requirements and acceptance criteria at the top of `IMPLEMENTATION_SPEC.md` before gameplay/source edits.

### Changes committed so far

- `engine.js`: validates that each government head starts with an actual S-rank catalogue class and ordinary Adventurers use a matching F-A catalogue class when available; preserves the existing catalogue-less F fallback for ordinary Adventurers and the pre-existing government-head S fallback only when an incomplete runtime catalogue contains no S class; with the complete game catalogue, each head uses an actual S class. XP level-up initializes class progression for catalogue-backed registered Adventurers and fails clearly for invalid non-F classes; Reveal All dossier writes replace the current value for each fact key while preserving unrelated facts; confirmed story-character keys are recorded in the dossier.
- `named-story-character-roster.js`: TEST level presets initialize and advance the actual catalogue progression for catalogue-backed registered Adventurers instead of silently changing only the displayed level when progression data is missing; the existing catalogue-less F fallback remains non-fatal.
- `diplomacy-ui.js`: Known Parties reads the latest value for each fact and carries dossier-confirmed story keys through its member roster; existing PNGs are used only when the dossier confirms a stable key recognized by the portrait helper.
- `index.html`: loads the portrait resolver in the parent page and rerenders Diplomacy after a successful Reveal All operation.
- `dev.html`: Dungeon Adventuring Parties resolves older mapped characters by exact registry ID-to-story-key mapping, not by display name.
- `named-character-portraits.js`, `diplomacy.css`: bumped portrait asset cache version and added the Known Parties portrait image dimensions.
- Regression coverage added/updated in `tests/named-adventurers.test.cjs`, `tests/diplomacy-party-roster.test.cjs`, `tests/named-story-character-raid.test.cjs`, and `tests/named-character-portraits.test.cjs`.

### Deliberately unchanged

- World-turn advancement still does not grant character XP.
- Legitimate later level-up specialization and registered story promotions remain enabled.
- Authored class catalogue/stat-rank files, overall-rank calculations, combat formulas, and save schema/version/migrations remain unchanged.

### Validation

- GitHub Actions workflow: **passed** on commit `0d5992366e3af635628be054f619d1ebf0e04409`.
- Full Node test suite: **726 passed, 0 failed**.
- JavaScript syntax check: passed.
- Embedded Dungeon UI script syntax check: passed.
- Workflow run: https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52861388429
- The first two CI attempts revealed reduced-catalogue test fixtures without F/S definitions and a test-only retained Known Parties search query. The implementation preserves the established F fallback and limited S government-head fallback for incomplete catalogues; the complete game catalogue selects an actual S-rank class. The Known Parties test helper now clears its search filter before inspecting rendered dossier rows. Final full CI passed after these corrections.

### Final status

The approved changes are implemented and validated. PR #68 remains open for review; no merge has been performed.

---

## 2026-12-30 — Enforce 12-invader cap and prevent generic substitution for story raids

**Status:** Implemented on `fix/raid-12-cap-story-roster-20261230`; awaiting CI and review, not merged.
**Baseline:** `8f01bf362ff3980b8a137c9124790d643ed34398`.

### Implemented
- Made Limited Incursion an unconditional 12-combatant ceiling in `startCombat`, including calls carrying legacy `divineWar` / `ignoreDungeonInvaderRestrictions` flags.
- Custom rosters now default to their own roster length rather than the generic 100-invader default.
- An explicitly supplied empty roster now throws a clear error rather than silently generating unnamed generic combatants.
- Generic fallback combatants are generated only when no explicit roster was supplied.
- Removed the bypass flags from the TEST-tab story raid; it now submits only its eight canonical story snapshots.
- Bumped engine, helper, and iframe cache keys to force browsers to load the fix.

### Validation
- Pending GitHub Actions on this branch. Focused tests cover the eight-character story roster, ordinary 12-enemy deployment, custom rosters larger than 12 even with legacy bypass flags, and empty-roster failure.

### Compatibility
No save-format/schema version, migration, persistence, or ordinary progression changes.

---

## 2026-12-30 — Restrict hostile TEST raid to named story characters and avoid redundant enemy setup

**Status:** Implemented on PR [#64](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/64); open and not merged.
**Baseline:** latest `main` at `c81c69248ac5b75aac2b3d541a79402f3557417d`.
**Branch head validated:** `08695ef5994b42cf1c125fe0a95f45a0ad3b1768`.

### Implemented
- Added `named-story-character-roster.js`, which builds the test roster only from `world.order.namedAdventurers.storyCharacters`. Each ID must resolve to a record whose `id` and `storyCharacterKey` match the map entry; duplicate IDs are emitted once and missing/mismatched records are excluded.
- Changed the TEST-tab action to summon the eight canonical registered story characters only: Vlad Soara, Holo William, Sung Jin-Woo, Cellinia Texas, Long Haochen, Tang San, Ryomen Sukuna, and Lappland Saluzzo. Ordinary generated named Adventurers and non-story government heads are not included.
- Built isolated raid snapshots at the selected test level without modifying the source story-character records or their progression, status, identity, or party links.
- Preserved the existing level 50 / 100 / 1 preset scope across the named-Adventurer registry; only the hostile raid roster was narrowed to story identities.
- Updated `GameEngine.startCombat` to avoid constructing generic fallback invaders when an explicit non-empty custom roster is supplied. Encounters without a supplied roster retain the normal generic fallback behavior.
- Updated TEST-tab text, the systems/spec documentation, cache keys, CI syntax checking, and focused regressions for roster membership, deduplication, invalid mappings, snapshot isolation, and combat integration.

### Validation
- GitHub Actions run [52829181045](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52829181045), rerun attempt: both JavaScript syntax stages passed (including embedded `dev.html` scripts); **714 / 714 tests passed, 0 failed**.
- The first attempt on this head reported 713 / 714 because the existing Aura Knight finisher test failed once. That same assertion is a previously observed intermittent failure outside this task; rerunning the failed job passed all 714 tests. No test assertion was weakened or removed.

### Compatibility and merge state
No save-format/schema version, migration, IndexedDB/cloud protocol, ordinary progression, or world roster changes. PR #64 remains open and unmerged; merging was not authorized in this conversation.

---

## 2026-12-30 — Strategic counter-intelligence, covert operations, and misinformation

**Status:** Integrated PR #61's strategic counter-intelligence and misinformation implementation onto the post-PR #58 `main`. The implementation preserves the consolidated rival-dungeon lifecycle, portrait registry, and Knowledge-only trap detection. No save-format/version change or migration was introduced.

### Implemented
- Country-wide, party-based counter-intelligence and timed guild-funded defensive jobs.
- Demon Lord Vassal counter-intelligence, disguise eligibility using canonical humanoid and weapon-use flags, and five-outcome opposed detection.
- Capture, execution, interrogation, release, double-agent recruitment, and faction-allegiance restrictions.
- Demon Lord and ORDER misinformation operations, report/dossier integration, and fact-sensitivity protection.
- Vampiric Demon Lord +2 effective Knowledge-rank advantage through the canonical race-stat calculation.
- Day 1 ordinary human scouting remains available; only human counter-intelligence jobs and misinformation are blocked through Day 60 and unlock on Day 61. Demon Lord counter-intelligence remains available from Day 1.
- Rival shared-world delta returns country counter-intelligence exposure state and Demon Lord dossiers to the authoritative country intelligence store.
- Player UI for Demon Lord counter-intelligence/misinformation and national counter-intelligence/misinformation; Adventurer scouting now supports dungeon, country, Demon Lord, and wider-world targets.
- Focused tests and the implementation guide are included, and the CI test list includes `tests/counter-intelligence.test.cjs`.

### Validation history
- Corrected synchronized PR #61 head `9f56559d77b3358790b6f925b2f54d9a3498d8d3`, Actions run [52727176225](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52727176225), retry attempt 3: JavaScript and embedded dungeon script syntax checks passed; **709 / 709 tests passed, 0 failures**.
- Retry attempt 1 of that run failed only the intermittent `Uncaring Slimes prefer Devour` test (708 / 709). Retry attempt 2 failed only the Aura Knight finisher assertion (708 / 709). Both failed tests were outside PR #61's changed scope. Attempt 3 passed the full suite. The post-PR #58 `main` Actions runs [52725645897](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52725645897) and [52725644020](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52725644020) also completed successfully.
- First synchronized PR #61 Actions run [52726678120](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52726678120): both JavaScript syntax checks passed; 708 / 709 tests passed. The sole failure was the existing named-character portrait UI test still expecting the pre-counter-intelligence iframe cache token. The runtime retains the portrait script and now uses the newer `counter-intel-20261230-3` iframe token; the regression assertion is updated accordingly. A fresh full run is required after this test-only correction.
- Original PR #61 head `28232e6b60daffe04895f64fb23359b176ad4208`, Actions run [52690680591](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52690680591): syntax checks passed; **699 / 699 tests passed**.
- That result predates synchronization with PR #58. A fresh Actions run is required on the combined post-#58 tree before merging.
- Known integration boundary retained from PR #61: when an Adventurer party spies on a foreign rival Demon Lord using only an external target snapshot, detection math runs, but the resulting exposure is not yet written back to that foreign Lord's unified record. This boundary remains documented; it is not claimed as solved.

### Compatibility
The implementation reuses existing country and Demon Lord intelligence owners, operation lifecycle, guild wallets, Adventurer/Vassal/prisoner records, and the rival unified-record simulation. It adds no per-tile exposure tracker, duplicate intelligence archive, new database, save version, migration, or cloud-save protocol change.

---

## 2026-12-30 — Consolidate rival dungeon lifecycle, named Adventurer portraits, and trap detection

**Status:** Integrated the full PR #60 dungeon lifecycle work and PR #62 named-character portrait/test-control work into the PR #58 branch. The consolidation is based on current `main` at `0b68da648f0244f3d1ed04d1e9b54818abab563e`; legacy work is retained as merge parents. No save format/version change, migration, second database, or cloud protocol change.

### Implemented and synchronized
- Rival dungeon construction pauses, separate construction AP, lazy legal-layout generation, persistent first-invasion geometry, floor progression, player tactical invasions and three-state fog, metadata-only lairs, and delayed 7–30-day autonomous assault settlement are carried over from PR #60.
- Named-character portraits by stable `storyCharacterKey`, Tang San's level-50 portrait switch, Long Haochen's current portrait mapping, and TEST-tab controls to summon every named Adventurer and set their levels to 50, 100, or 1 are carried over from PR #62.
- Passive trap detection remains Knowledge-only. Effective SS Knowledge now receives **+45 percentage points** (the S bonus plus the requested additional five points). The regression uses an Elf Demon Lord with base S Knowledge and verifies that the racial increase produces effective SS and a +45 trap bonus.
- The rival integration regression now asserts that the world-autoresolved battle is snapshotted on arrival, held for seven days for a one-floor site, and settled from the stored result at the completion day without a second battle roll.
- The named-portrait regression file is included explicitly in the GitHub Actions test command.

### Actual validation records
- PR #60 head `fbac9b1c7b54d977c3c74c474b7e9fb027ed67d8`, Actions run [52685702127](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52685702127): JavaScript syntax checks passed; 686 / 688 tests passed. The two failures were the Aura Knight finisher assertion and the strategic integration assertion that expected same-day settlement. The Aura Knight assertion also failed on contemporaneous main run [52686180293](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52686180293).
- PR #62 head `5680ebe5d9253431f7bc42d9ddc4ca3f0f2c1dc6`, Actions run [52688553668](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52688553668): both JavaScript syntax checks passed; 690 / 690 tests passed on that separate branch.
- Consolidated PR #58 head `84c01c9dec28c8bd137cc2ec2d661000951277dc`, Actions run [52725013653](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52725013653): syntax checks passed; retry attempt 2 passed **694 / 694 tests, 0 failures**.
- The first attempt of that run passed both syntax checks but reported 693 / 694 after the unrelated `Uncaring Slimes prefer Devour` test failed. That same test passed on the earlier PR #60 run [52685702127](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52685702127) and passed on retry attempt 2. The earlier trap-test failure was corrected by limiting the generic rank loop to ordinary creature ranks; the separate Elf Demon Lord regression still verifies the real effective-SS +45 path.
- The successful retry is the actual validation result for the consolidated gameplay tree. It supersedes the earlier statement that the combined tree had not been rerun.

### Save impact
Additive use of the existing unified Demon Lord record, existing raid scheduler operation state, existing player intelligence dossier, and existing named-character registries. No save-schema/version migration, destructive conversion, new database, or cloud-save protocol change.

---

## 2026-12-29 — World-battle intelligence reports and witnessed leader reactions

**Status:** Implemented and merged into `main` through PR [#59](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/59), merge commit `6720b07cf84606a259e24cca292d1f1b367b286a`.
**Baseline:** `main` at `928c1c2381cb4b14409a144961587ed66846f34e`.
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “World battle intelligence reports and witnessed leader reactions”.
**User authorization:** User approved only these two additive integrations and explicitly required all other `main` systems to remain unchanged. User also explicitly prohibited transferring PR #19 regression tests.

### Implemented

- Reused the existing `GameEngine.resolveWorldRaidBattle` result; the full world autoresolver, its battle/progression/casualty rules, and the operation's existing `battleReport` remain authoritative.
- Added an idempotent owner-perspective report path through `addOrderIntelReport` and `addDemonLordIntelReport`. Surviving country sides write to their one existing country report/dossier store; the player Demon Lord writes to the existing Demon Lord store; rival Demon Lord reports are persisted into the participating Lord's existing simulation save.
- World-battle facts update the existing opponent dossier. Directly witnessing a Demon Lord records `demon_lord_identity` and the visible encounter facts, allowing existing country target-mark synchronization to consume the report.
- Added directional reactions through the current Trust/Bond relationship records and separate Fear store. Ordinary battles have restrained Trust effects; Bond changes only on a catastrophic loss or national-leader death. A country that witnesses a physically present Demon Lord always gains Fear toward that Demon Lord, regardless of the winner.
- Added a narrow, independently authored `tests/world-battle-intelligence.test.cjs`; no PR #19 test file or regression case was transferred. Added this test file to the existing CI test command.

### Files changed

- Runtime: `engine.js`, `world-raid-scheduler.js`, `index.html`.
- New tests: `tests/world-battle-intelligence.test.cjs`.
- CI: `.github/workflows/tactical-skill-ai.yml`.
- Documentation: `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and this log.

### Compatibility and scope

No save schema/version, IndexedDB schema, cloud-save protocol, migration, or destructive save rewrite was introduced. Report/dossier data is additive within the current intelligence stores; relationship changes use the existing directional records. No change was made to formal war/peace state, expedition duration/cooldown, route hostility rules, combat resolution, XP/veterancy, or other world systems.

### Validation

- Final PR-head GitHub Actions run [#52674088599](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52674088599) on `b74e7db1177f7426d52a0428421435257d63e287`: **684 passed, 0 failed, 0 skipped**. JavaScript source syntax and embedded dungeon UI script syntax checks both passed.
- An initial run exposed the existing intermittent Aura Knight finisher assertion at `tests/player-character-creation.test.cjs:184`; the same PR head passed the complete suite on the successful run above. All seven newly added world-battle intelligence tests passed.
- Merged to `main` through PR [#59](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/59), merge commit `6720b07cf84606a259e24cca292d1f1b367b286a`.

---

## 2026-12-29 — Correct Long Haochen to canonical Knight and verify protection for all story characters

**Status:** Implemented and merged into `main` through PR [#57](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/57), merge commit `dc58ed359202a2ad10734e1bcbb21d513ed9d08a`.
**Baseline:** latest main at 35093e194068794a9ebea5f5b309b355e96765a2.
**Requirements-first specification:** IMPLEMENTATION_SPEC.md, “Long Haochen uses canonical C-rank Knight; verify protection for all eight story characters”.
**Approval:** User approved the exact implementation scope before gameplay-source changes.

### Implemented

- Long Haochen now starts in the canonical knight class at C rank in both the engine spawn definition and the story-promotion metadata. His level-50 Seal Knight of the Throne promotion remains unchanged.
- Removed the story_knight profile and E-rank runtime row. The generic C-rank Knight definition, stats, skills, class eligibility and the approved 31 S-rank additions are unchanged.
- The runtime catalogue now contains 272 unique class rows: 271 canonical classes plus the single story-only F-rank The Weakest Hunter row. The class loader's exact-count validation now expects 272 as well.
- Added a world-autoresolve integration regression that initializes the actual eight-character story roster, verifies its canonical registry keys, and runs a first-year Wipe test for each identity on alternating battle sides. It asserts escape, positive HP at no more than 5% maximum HP, a severe injury, exclusion from death settlement and living/available canonical persistence.
- Updated class-catalogue and story-roster regression assertions, dev.html cache keys, SYSTEMS.md, DESIGN_DECISIONS.md, and this requirements-first specification to reflect the corrected starting class and complete protected roster.

### Files changed

- Runtime: engine.js, skill-system.js, class-skill-profiles.js, class-catalogue.js, dev.html.
- Regression tests: tests/story-character-roster.test.cjs, tests/class-skill-design.test.cjs, tests/world-autoresolve.test.cjs, tests/player-character-creation.test.cjs.
- Documentation: IMPLEMENTATION_SPEC.md, SYSTEMS.md, DESIGN_DECISIONS.md; this log records the implementation, merge, and final CI results.

### Compatibility boundary

No save-format/version, IndexedDB schema/version, cloud-save protocol, migration, or new persisted protection registry was introduced. Existing storyCharacterKey and registry.storyCharacters remain authoritative. All existing first-year protection semantics, the turn-1,095/1,096 boundary, normal casualties for other characters, and player-controlled tactical death handling remain unchanged.

### Validation

- Final PR-head GitHub Actions run [52645008423](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52645008423) on the final PR head `e5acddeed7f5a8699aa3ae529d142020b99d3c11`: **677 passed, 0 failed, 0 skipped**. JavaScript source syntax and embedded dungeon UI script syntax checks both passed. The validated PR head was merged to `main` as `dc58ed359202a2ad10734e1bcbb21d513ed9d08a`.
- The run includes successful bundled-fallback and remote 272-class catalogue loading, the corrected cache-key assertion, and the all-eight-story-character first-year Wipe protection integration test. The latter verifies survival/escape, HP ceiling, severe injury, death-settlement exclusion, and canonical alive/available roster synchronization.
 
---

## 2026-12-29 — First-year named story-character autobattle protection

**Status:** Merged into main as PR #55 on 2026-12-29; merge commit `3265a6de963921c568557ff14ec97b6ce4e7b7fc`. Final PR-head GitHub Actions run [52633467086](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52633467086), attempt 2: **667 passed, 0 failed, 0 skipped**.
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “First-year named story-character autobattle protection”.
**Baseline:** `main` commit `c1f94215a7fd676b8eedb933ed2c71dfb5ec5916`.
**Feature branch:** `feature/story-character-autobattle-protection-20261229`.
**Pull request:** [#55 — Protect registered story characters from first-year autobattle deaths](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/55).


### Updated-main integration validation

- PR #54 was merged into main at `718df1e8a8fc723cb19eb19645bb2510d8445b86`; #55 was integrated with a two-parent merge commit `8fc38c66013cbc39f1dda31d0cfb3a000b4ec27e` (first parent: updated main; second parent: previous #55 head).
- The integrated branch is 0 commits behind main and GitHub reports the pull request mergeable. The comparison contains only the eight intended files.
- GitHub Actions run [52632929321](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52632929321), attempt 2, passed **667 tests, 0 failed, 0 skipped**. JavaScript syntax and embedded dungeon UI script syntax checks also passed.
- The first attempt had one failure in the existing Aura Knight boss-damage assertion in `tests/player-character-creation.test.cjs`; a rerun of the same source commit passed all tests without source changes.
- After recording the integration result in the spec/log, the final PR head `abdc27f67c53ef4290d54104da2c2538912d544f` passed run [52633467086](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52633467086), attempt 2: **667 passed, 0 failed, 0 skipped**. Its first attempt had one unrelated stochastic Uncaring Slime AI assertion failure in `tests/creature-evolution.test.cjs`; the retry passed with no source changes.
- PR #55 was merged into main at `3265a6de963921c568557ff14ec97b6ce4e7b7fc`.

### Implemented

- `engine.js`: applies first-year protection only to a story character whose stable `storyCharacterKey` matches an entry in the canonical `storyCharacters` registry. During turns 1–1,095, ordinary outcomes retain normal HP/injury calculations while lethal casualty rolls cannot kill that character. When that character's side suffers Crushing Defeat or Wipe, it escapes at no more than 5% HP with a severe battle wound; other roster members retain normal casualty results. The normal resolver death and returned-death ID lists exclude the escaping character. Protection expires on turn 1,096.
- `world-raid-scheduler.js`: copies an escaped registered story Adventurer back to the canonical party as alive and available instead of overwriting the engine's escape sync with an unavailable status.
- `tests/world-autoresolve.test.cjs`: adds first-year victory/draw/Defeat protection, Crushing Defeat/Wipe forced escape on both sides, ordinary named-Adventurer death, the 1,095/1,096 boundary, and player-controlled Dungeon death regression.
- `tests/world-raid-scheduler.test.cjs`: adds a defender-party sync regression for an escaped registered story Adventurer.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md`: document the permanent first-year rule and its scope.

### Compatibility

No new save fields, save-format changes, IndexedDB changes, migrations, or cloud-save changes. Player-controlled Dungeon/tactical combat death settlement remains unchanged.

### Validation

- GitHub Actions PR-head run #2126 ([run 52625454421](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52625454421)): **638 passed, 0 failed, 0 skipped**.
- JavaScript syntax checks and embedded `index.html` / `dev.html` script syntax checks passed.
- The initial PR run #2124 had 637 passed and one failed scheduler-test fixture because `worldRaidHistory` was not initialized on the manually constructed test parties. The fixture was corrected; the runtime implementation was unchanged by that test-only correction.
- The final green run validates branch head `7cbbc6d4d950cf8b4a5de25c1d5755759793e352`.

---

## 2026-12-29 — Vlad Soara S+ Aura Knight and immediate Power/Body rotation

**Status:** Implemented and validated on the feature branch. PR #53 is open and unmerged.
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Vlad Soara S+ Aura Knight and immediate Power/Body investment”.
**Baseline code commit:** `91ef2296995fc6c0e761d8738836f792bdba67e1`.
**Feature branch:** `feature/vlad-soara-splus-progression-20261229`.
**Pull request:** [#53 — Promote Vlad Soara to S+ Aura Knight with S Mana](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/53).
**Validated gameplay commit:** `2f6eefb524f51690c8ba46b9409616501828f66f`.
**GitHub Actions PR-head run #2081:** [Run #52490824691](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52490824691) — **633 passed, 0 failed, 0 skipped**. JavaScript syntax and embedded `index.html` / `dev.html` script syntax checks passed.

### Implemented

- `skill-system.js`: S+ is in the class-rank ordering. The loaded class-catalogue build now exposes Aura Knight as S+. Vlad's level-50 story transition targets that S+-rank class. The bypass remains restricted to Vlad's exact E-rank Swordsman-to-S+-rank Aura Knight transition; generic one-to-three-rank specialization remains unchanged. Vlad receives S-rank Mana as a free named-character promotion baseline without fabricated SP; existing lifetime Mana investment is preserved and Mana progress is cleared.
- `engine.js`: starting-character validation now uses the S+-rank Aura Knight active-skill pool.
- `index.html`: the main-menu starting-skill picker filters the S+-rank Aura Knight and displays S+ terminology.
- `tests/story-character-vlad-soara.test.cjs`: verifies level-50 S+ specialization, free S Mana, preserved stats/investment/progress, the complete level-1-to-100 path, all 150 post-specialization SP, save/load, tactical-copy and world-battle-copy synchronization.
- `tests/class-skill-design.test.cjs`: asserts the built Aura Knight rank is S+ while its generic five-stat identity remains unchanged.
- `tests/player-character-creation.test.cjs`: verifies S+-rank starting-skill selection from both the remote catalogue and bundled fallback, plus rejection of non-pool skills.
- `tests/named-adventurers.test.cjs`: retains the existing country-pool convention that groups S+ overall rank into the S population bucket.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and this log: updated the durable story progression rule and its documentation.

### Vlad's verified progression

- Level 1: E-rank Swordsman; one SP per level.
- Level 50: S+-rank Aura Knight; Mana becomes S without SP investment; existing Mana lifetime investment, Power/Body investment and earned partial progress are preserved.
- Levels 51–100: three SP per level, 150 total; alternating 10-point blocks begin immediately with Power. By level 100, all 150 points are invested as **+80 Power and +70 Body**, with no Mana spending and no unspent SP.
- The existing `storyProgression.postManaCycle` save field remains the rotation cursor and is copied through save/load, tactical combat and world battles.

### Compatibility and scope

No save-format/version, IndexedDB schema/version, Supabase/cloud-save protocol, migration or new save field was added. Generic Aura Knight stat ranks remain Magic C / Mana A / Body S / Power S / Knowledge D; only Vlad's named-story Mana baseline is S. Normal character SP growth and other Adventurers' specialization rules remain unchanged.

The successful CI run validated gameplay commit `2f6eefb524f51690c8ba46b9409616501828f66f`. Subsequent commits in this PR update only the three project documentation files and do not change runtime code or tests. PR #53 remains unmerged.

---

## 2026-12-29 — Complete Adventurer class stat identities and Veterancy validation

**Status:** Implemented, fully validated, and merged into `main` through PR #51. Merge commit: `24cd0e745a5c5590491a81151b8860b2d77afe12`.  
**Baseline:** `main` commit `32419ba940cde1da27e8af210226b54df3aae4de`.  
**Branch:** `feature/adventurer-class-stats-veterancy-20261228-rebased`.  
**Pull request:** [#51 — Adventurer class stat identities and Veterancy](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/51).  
**Validated final commit:** `c1f39c5b31a1c719369fe09812a7717c3a56dcc7`.  
**GitHub Actions PR-head run #2059:** [Run #52471355211](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471355211) — **632 passed, 0 failed, 0 skipped**.  
**Matching implementation-PR run #2060:** [Run #52471374085](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471374085) — **632 passed, 0 failed, 0 skipped**. Both runs passed the JavaScript syntax check, embedded `index.html` script syntax check, `dev.html` dungeon UI script syntax check, and the full configured Node test suite.  
**Post-merge `main` run #2063:** [Run #52471993943](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52471993943) — **632 passed, 0 failed, 0 skipped**, including both JavaScript syntax checks and the full configured test suite.

### Implemented and validated

- All **185 canonical Adventurer classes** have individually authored Magic, Mana, Body, Power, and Knowledge stat ranks plus a complete class-specific five-stat investment priority. The structural audit reports 185/185 valid profiles; Aura Knight is Magic C / Mana A / Body S / Power S / Knowledge D.
- Class-authored stat baselines are applied when Adventurers are generated and when they specialize. Higher actual earned stat ranks, lifetime stat investment, partial progress, and remaining SP are preserved.
- Fixed the S-rank specialization boundary: `GameSkillSystem.specialize()` records the character's actual five stat ranks in the existing previous-class history entry before applying the new class baseline. Character stat normalization preserves partial progress at S only when that snapshot proves the previous actual stat rank was below S. Characters already at S retain zero next-rank progress; subsequent SP spent at S still counts toward lifetime investment without creating a next-rank progress bar.
- Vlad's level-50 Swordsman-to-Aura-Knight transition now retains the earned Power and Body partial progress (5 and 7 in the regression fixture) through save/load. His authored Aura Knight Power/Body remain S at level 100; the Mana-to-S level-84 milestone, three-SP post-specialization awards, lifetime investment totals, 10-point Power/Body rotation, skill unlocks, and save/load checks remain covered.
- Made the low-rank wiped-party intelligence regression deterministic by explicitly setting the fixture's party members to E overall rank. This keeps the test focused on the ordinary +15 wipe report, while the separate important-Adventurer death regression continues to cover the +10 report.
- Existing Magic output versus effect-intensity separation, Mana effect-duration scaling, Knowledge stealth/detection scaling, Rend damage amplification, independent kill/healing/effect-turn Veterancy, gated class-skill replacement, and aggregate world-autoresolve DPS/healer/support/Fame behavior remain covered by the complete suite.

### Changed files for the corrective validation

- Runtime: `engine.js`, `skill-system.js`.
- Regression tests: `tests/story-character-vlad-soara.test.cjs`, `tests/named-adventurers.test.cjs`.
- Requirements-first spec: `IMPLEMENTATION_SPEC.md`.
- Existing class profiles, skill catalogue, system documentation, and Veterancy/world-autoresolve test additions remain part of PR #51's implementation diff.

### Compatibility and review boundary

No save-format/version, IndexedDB schema/version, cloud-save protocol, or migration change was made. The pre-specialization rank snapshot is an optional property inside the existing `classProgression.previousClasses` history item. No legacy save rewrite or destructive conversion is required. Monster Veterancy and Demon Lord manual Veterancy SP remain separate.

Automated validation is complete and PR #51 has been **merged into `main`**. Merge commit: `24cd0e745a5c5590491a81151b8860b2d77afe12`. The temporary CI-verification PR #50 was closed after its successful validation result was recorded.
 
---

## 2026-12-28 — Complete remaining guild mission integrations

**Status:** Implemented and validated on PR #48's existing feature branch; 622 tests passed, 0 failed, 0 skipped. JavaScript and embedded dungeon UI syntax checks passed. Not yet merged.
**Requirements-first specification:** IMPLEMENTATION_SPEC.md, “Finish the three remaining guild mission integrations”.
**Baseline:** main commit 7d31df79c504f9c48f034f363104ad20a8a79ed1.
**Branch:** feature/country-guild-economy-missions-20261228.
**PR:** [#48 — Country-funded guild economy and adventurer contracts](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/48).
**Initial full-suite run:** [Run #52453363943](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52453363943) — 620 passed, 2 failed. Both failures were denomination-sensitive test expectations, not runtime settlement defects: guild auto-conversion had correctly paid/refunded Silver, while tests incorrectly asserted raw Copper balances. The assertions were corrected to check the operation's reward denomination and total Copper-equivalent guild value. **Final PR-head run:** [Run #52453627706](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52453627706) — **622 passed, 0 failed, 0 skipped**, including JavaScript and embedded dungeon UI syntax checks. Validated code/docs head: bf31f2039b6acf7aae9a0bc086ad7556f8483420.

### Implemented

- Added guild-funded War Recruitment offers for existing active wars only. Generation/acceptance validates host-country participation, correct war side and opposing seat, expired declaration grace, a real enemy territory, and the canonical ten-outgoing-party-per-side limit. It dispatches through the existing guild request, party, expedition, war, and settlement records.
- Existing country deployments, urgent territorial defence, Vengeance campaigns, and rival divine-war deployments remain intact. Open guild-recruitment reservations are excluded from their automatic dispatch loops to avoid double-booking. Accepted parties join the existing war participation record and apply existing volunteer infamy/reputation consequences. A war that ends during travel resolves/refunds through the ordinary operation settlement path.
- Added marked-target records to each country's existing ORDER intelligence record. Marks are derived from confirmed identity facts in the country's existing Demon Lord, Vassal, and Adventurer dossiers; there is no guild-level mark, report, or dossier store.
- Added stealth Assassination offers against living, located, marked Demon Lords, Adventurers, and Vassals. Candidate selection requires actual stealth-capable party members and prefers a qualifying stealth party across the host-country roster. An undetected success is required before canonical death handling; detection/failure leaves the target alive.
- Added separate non-stealth High-Value Elimination offers for the same marked target classes. The mission uses ordinary combat against the named target and succeeds only when that target's death is confirmed, even if the wider battle is lost. Its reward multiplier is lower than the corresponding assassination multiplier.
- Added canonical Vassal death handling without deleting the Vassal record, extended the existing country intelligence dossier buckets for Vassals, and connected the scheduler to canonical Adventurer/Vassal death callbacks. Demon Lord defeat routes through existing war/conquest handling.
- Target mission settlement writes one idempotent country intelligence report, marks successful targets eliminated, releases the party through existing expedition settlement, and uses existing denomination-aware guild payment/refund and party reward balance paths.

### Regression coverage added

- War-recruitment grace period, outgoing-party cap, correct war ID/side, guild funding, and no duplicate ordinary war deployment.
- Marked-target creation/ownership, stealth party preference, reward ordering, successful/detected assassination, denomination-aware payout/refund, target-only high-value elimination, and idempotent country report handling.
- Existing scheduler/war tests remain part of the same GitHub Actions job.

### Files changed for this follow-up

- engine.js
- world-raid-scheduler.js
- index.html
- tests/world-raid-scheduler.test.cjs
- IMPLEMENTATION_SPEC.md
- SYSTEMS.md
- IMPLEMENTATION_LOG.md (this entry)

**Persistence impact:** Target marks and mission records live in existing world/country-intelligence/request/operation state. No save version, IndexedDB schema, cloud protocol, or migration change. Guild and country wallets remain separate; denomination conversion preserves value.

---

## 2026-12-29 — Country-funded guild economy and country-owned intelligence

**Status:** Core implementation and regression suite validated on the feature branch; PR #48 remains draft and unmerged.  
**Baseline:** `main` commit `7d31df79c504f9c48f034f363104ad20a8a79ed1`.  
**Branch:** `feature/country-guild-economy-missions-20261228`.  
**Validated commit:** `2a0d137292037e174d45d94b165989272ad43c81`.  
**PR:** [#48 — Country-funded guild economy and adventurer contracts](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/48).  
**GitHub Actions:** [Run #52435916926](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52435916926) — 616 passed, 0 failed; JavaScript and embedded dungeon UI syntax checks passed.

### Implemented
- Added country population income at 0.75 Gold-equivalent per 100,000 population every 30 in-game days (90 global turns), with 20% Gold-value, 30% Silver-value, and exact remaining Copper-value denomination composition.
- Added 1–3 stable guilds per country from the approved population thresholds and assigned existing Adventurer parties to their own country's least-populated guild. Migration and peace transfers reassign the party to its new home-country guild.
- Added separate Gold/Silver/Copper country and guild wallets, fixed-rate no-fee conversion (1 Gold = 100 Silver = 100,000 Copper), minimum required auto-conversion for wallet payments, and value preflight to prevent partial conversion on unaffordable payments.
- Allocated 5% of country monthly income to its guilds collectively; the remainder stays in the country treasury.
- Reused the existing country request/party/expedition scheduler for guild-issued country contracts. The issuing guild pays on acceptance, successful requests pay existing party reward balances in the same denomination, and failure refunds the issuing guild.
- Extended direct guild operations and real dungeon raid entry to use the guild's denomination wallet and the existing dungeon objective pipeline, including missing-Adventurer investigation, captive rescue, and dungeon sabotage. Dungeon sabotage is also available as a country-wide contract and resolves by stealth/danger without starting a tactical battle.
- Extended dungeon chest currency rewards to retain the actual Gold/Silver/Copper denomination. On successful completion/retreat with loot retained, 5% of each denomination goes to the party's guild; the remainder goes to the party. True party wipes lose the loot share.
- Removed new guild report copies; guild information-gathering updates the one authoritative country intelligence report/dossier store. Preserved legacy saved guild data.
- Retired the old daily square-root country `raidTreasury` income generation. Legacy balances remain but are no longer minted or spent as operating funds.
- Updated human-country white-peace currency transfer logic to use the same country Gold/Silver/Copper wallet and fixed exchange rates.
- Added focused guild economy/contract tests and updated existing intelligence, scheduler, diplomacy, and war tests for the new wallet/ownership rules.

### Files changed
- `engine.js`
- `world-raid-scheduler.js`
- `war-management.js`
- `index.html`
- `diplomacy-ui.js`
- `tests/guild-economy.test.cjs` (new)
- `tests/intelligence-system.test.cjs`
- `tests/world-raid-scheduler.test.cjs`
- `tests/war-management.test.cjs`
- `tests/rival-diplomacy-ai.test.cjs`
- `.github/workflows/tactical-skill-ai.yml`
- `IMPLEMENTATION_SPEC.md`
- `SYSTEMS.md`

### Remaining mission scope
- A dedicated guild-funded war-recruitment contract is not yet implemented; existing country war deployment and urgent territory-defense behavior remain.
- Marked-target stealth assassination and non-stealth high-value-target missions are not yet implemented.
- No guild UI, promotions, autonomous guild members, independent guild intelligence archive, save version change, IndexedDB change, or cloud-save protocol change was added.

## 2026-12-28 — Remove tactical dungeon-battle reinforcement mechanics

**Status:** Implemented on feature branch; PR #47 is open and has not been merged.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Remove tactical reinforcement mechanics”.  
**Base `main`:** `690048de6b96920cd9ebf77c5ae1d01a7996a7c6`.  
**Branch:** `feature/remove-tactical-reinforcements-20261228`.  
**PR:** [#47 — Remove tactical dungeon-battle reinforcement mechanics](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/47).  
**Validated source/test commit:** `b65f1ffa34b3ea150d0b4e91615ca73cedb3d061`.  
**GitHub Actions:** [Tactical skill AI run #1982](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52418103779) — **605 passed, 0 failed, 0 skipped**. JavaScript syntax checks and the embedded dungeon UI script syntax check passed.

### Implemented

- Removed `reinforcement_preference` from individual tactical playstyle schema, leadership preference keys, veterancy-derived preference generation, and raid-party doctrine output. Legacy values are ignored when profiles are normalized.
- Removed `tactical_reinforcement` from the General rival Demon Lord playstyle.
- Removed dungeon UI event categories for enemy troop arrivals during combat and blocked/prevented arrivals.
- Reworded descriptive Aura Knight / Battle Mage enhancements and the tactical defensive-buff log. The underlying Haste/Inspired/Powered Up, Aura Knight, healing, shielding, and buff effects are unchanged.
- Updated `SYSTEMS.md` and `DESIGN_DECISIONS.md` to document the fixed participating roster for tactical dungeon engagements and the boundary between tactical combat and strategic campaign logistics.

### Explicitly preserved

- ORDER Vengeance local Adventurer reserve monitoring, `reinforcementDelay` counters, local replacement thresholds, the Vengeance delay setter, reserve-based withdrawal, and its strategic travel-distance termination rule.
- The world scheduler's existing Vengeance distance assessment and `reinforcement_impractical` outcome. `world-raid-scheduler.js` was not modified.
- Allied-country coalition behavior and continuous strategic war deployments.
- Strategic single-roll world autoresolves, march/travel calculations, ordinary expedition arrivals, and initial battle deployment.
- Tactical healing, shielding, defensive buffs, support actions, and Aura Knight enhancements.

### Files changed

- Runtime/data: `engine.js`, `demon-lord-simulation.js`, `dev.html`, `skill-system.js`, `class-skill-profiles.js`.
- Tests: `tests/tactical-coordination.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/war-campaign-integration.test.cjs`.
- Documentation: `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`.

**Persistence impact:** No save-schema/version change, migration, serialization rewrite, or destructive conversion. The removed preference is ignored during profile normalization; Vengeance strategic fields remain intact.

---

## 2026-12-28 — Diplomacy War tab and Overview territory groups

**Status:** Merged into `main` through PR #45. Post-merge CI passed.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Diplomacy War tab and Overview territory groups”.  
**Base `main`:** `0fe223b00ebb2d93f66c959225d4b19c4ff7662b`.  
**Branch:** `feature/diplomacy-war-tab`.  
**PR:** [#45 — Move war management into a Diplomacy War tab](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/45).  
**Final PR head:** `e9748aeb1b335be33c11abbd57586c1a573b02da`.  
**Merge commit:** `f2fe392596b175c81b2f52ad0afe8874dd737fe8`.  
**Initial PR CI:** [GitHub Actions run #52408453907](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52408453907) — **593 tests passed, 0 failed**.  
**Final PR-head CI:** [GitHub Actions run #52408640453](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52408640453) — **593 tests passed, 0 failed**.  
**Post-merge `main` CI:** [GitHub Actions run #52408823228](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52408823228) — **593 tests passed, 0 failed**. JavaScript syntax and both main-page / dungeon inline-script syntax checks passed.

### Implemented

- Added a new **War** tab to Diplomacy.
- Moved the existing Divine War target selection/declaration, active-war status, urban-assault selection/launch, and pending conquest decisions into the War tab.
- Kept territory groups on Overview, including group summaries, effective AP multiplier, Vassal stationing/overseer assignment, and separate-group creation.
- Split the existing panel renderer to populate whichever tab mount is currently present. Tab changes rerender the correct mount; existing action methods and eligibility behavior are retained.
- Added `tests/diplomacy-war-tab.test.cjs` to verify the real Diplomacy tab renderer, correct mount selection/refresh on tab switching, and the separation/binding of war versus territory-group controls.
- Added the regression test to `.github/workflows/tactical-skill-ai.yml`.

### Files changed

- `IMPLEMENTATION_SPEC.md`
- `IMPLEMENTATION_LOG.md`
- `diplomacy-ui.js`
- `index.html`
- `tests/diplomacy-war-tab.test.cjs`
- `.github/workflows/tactical-skill-ai.yml`

**Mechanics and persistence impact:** None. No changes to `war-management.js`, war declaration rules, conquest rules, assault mechanics, territory-group mechanics, AP calculations, engine state, save fields/serialization, save schema, IndexedDB, cloud-save protocol, or migrations.

## 2026-12-28 — Intelligence-limited Diplomacy Known Parties roster

**Status:** Merged into `main` through PR #44; post-merge CI passed all 591 tests (0 failures), and GitHub Pages build/deployment succeeded.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Intelligence-limited Diplomacy Known Parties roster”.  
**Base `main` head:** `a7a5b2cd281e70817f4546a3824fe09bfbc57f71`.  
**Branch:** `feature/diplomacy-party-roster-vlad`.  
**PR:** [#44 — Repair Diplomacy Known Parties roster display](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/44).  
**Feature-branch validation head:** `7ad0d437ccbf8eb8223e57c256cd1b1e065b6bf8`.  
**Merge commit:** `52a6720aaa9b213e82c3c7d80b9c18398c654a59`.  
**Feature-branch CI:** [GitHub Actions run #52404185346](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52404185346) — **591 tests passed, 0 failed**. Both JavaScript syntax-check stages passed.

### Implemented

- Replaced raw party-fact rows in Diplomacy → Known Parties with roster cards that follow the Adventurer Registry presentation: party title, member slots/portrait placeholders, name, class, class rank, level, and a clear leader marker.
- Reconstructed roster members exclusively from the player's party dossier. The renderer groups ID-scoped `member_<id>_<field>` facts internally and separately parses the existing `party_members` summary format. Duplicate names merge, preferring detailed dossier fields. Unknown attributes stay unknown rather than being filled from the live registry.
- Shows party size only when recorded in the dossier. Resolves a party country only when that country's identity is already known to the player. Filters internal IDs and technical dossier codes from visible labels.
- Added `tests/diplomacy-party-roster.test.cjs` with two integration tests: Vlad's spawn → persistent party → Give All Intel → actual Diplomacy rendering chain, and the ordinary `party_members` summary fallback.
- Added the focused regression test to `.github/workflows/tactical-skill-ai.yml`.

### Regression findings and corrections

- Vlad spawned exactly once and was already assigned to his persistent Russian adventurer party. The engine's Give All Intel action correctly generated Vlad's identity, Swordsman class, E class rank, and level 1 facts; no spawn, country-origin, or party-assignment repair was needed.
- The first end-to-end render exposed a UI parser ambiguity: a greedy member-ID capture split `class_rank` at its final underscore. The member-ID capture is now lazy so the complete suffix is parsed. The Vlad regression now verifies the displayed `Class rank E` label.
- Dossier facts normalize values to strings; test assertions match that existing engine contract.

### Files changed

- `IMPLEMENTATION_SPEC.md`
- `diplomacy-ui.js`
- `diplomacy.css`
- `tests/diplomacy-party-roster.test.cjs`
- `.github/workflows/tactical-skill-ai.yml`

**Persistence impact:** None. No changes to `engine.js`, Vlad spawning, reserve/party rules, save schemas, IndexedDB, Supabase, cloud saves, or data migrations.

---

## 2026-12-28 — Cumulative stat investment and Vlad Soara story character

**Status:** Merged into `main`; continuous progression verified; post-merge CI green.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Cumulative stat investment and Vlad Soara story character”.  
**Base `main` head:** `6a2e03b361acfb21023633050727458d4db1bd13`.  
**Branch:** `feature/vlad-soara-main-latest`.  
**PR:** [#43 — Implement cumulative stat investment and full Vlad Soara progression](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/43), merged.  
**Merge commit:** `042847abc54a54f432321df2494d7659492fba20`.  
**Verified source/test head:** `b48ee867a6a39d1bde0a6928bab01d70e2fade94`.  
**PR CI:** [GitHub Actions run #52397358533](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52397358533) — 589/589 passed.  
**Post-merge CI on `main`:** [GitHub Actions run #52397860475](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52397860475) — **589 tests passed, 0 failed, 0 skipped**. Main runtime syntax checks and both inline HTML script checks passed.

### Implemented

- Split human-character and Demon Lord stat tracking into cumulative lifetime `statInvestment` and separate current-rank `statProgress`. Rank advances subtract only their threshold; lifetime totals never reset. S-rank progress is zero and investment can continue without a cap.
- Kept the current rank thresholds and existing stat-point combat/world scaling, counting lifetime investment once.
- Updated the Demon Lord test-menu UI to display lifetime investment and next-rank progress (or no cap at S), and allow investment after S when SP is available.
- Preserved latest-main rival Demon Lord country-origin naming and gender-hydration changes, including current script cache tokens and country-origin mapping.
- Ensured newly generated worlds have a Russian-origin country if none exists, chosen deterministically during the country-name assignment. Vlad is then created exactly once in one randomly selected eligible Russian-origin country.
- Added persistent male Human Vlad Soara (stable story ID/key) as level-1 E-rank Swordsman, unlocked his initial Swordsman active skill at spawn, and placed him in a valid persistent party using existing population reserves.
- At level 50, Vlad specializes directly into S-rank Aura Knight using a named-only exception, while generic specialization rules remain unchanged. Earned Power/Body ranks and lifetime investments are retained; Mana is set to A without fake SP investment.
- Vlad earns 1 SP per level before specialization and 3 total SP per level after reaching Aura Knight (the ordinary 1 plus a named-only 2-SP bonus). This makes Mana reach S at level 84 and leaves the remaining 50 post-Mana points for five exact 10/10 Power/Body blocks by level 100.
- Story progression state and class identity survive save/load, tactical combat copies, and world-battle copies.
- No IndexedDB schema bump or cloud-save protocol change.

### Files changed by this PR

- `.github/workflows/tactical-skill-ai.yml`
- `DESIGN_DECISIONS.md`
- `IMPLEMENTATION_LOG.md`
- `IMPLEMENTATION_SPEC.md`
- `SYSTEMS.md`
- `dev.html`
- `engine.js`
- `index.html`
- `skill-system.js`
- `tests/cumulative-stat-investment.test.cjs`
- `tests/demon-lord-races.test.cjs`
- `tests/story-character-vlad-soara.test.cjs`
- `tests/veterancy.test.cjs`

### Continuous progression verification

The new end-to-end regression uses the actual shipped Swordsman and Aura Knight catalogue entries, not synthetic skill definitions. It runs the same Vlad instance from level 1 through level 100 and verifies:

- **Level 1:** Vlad is present in the Russian-origin country, is male, and starts as an E-rank Swordsman with the first active skill unlocked.
- **Level 10:** the Swordsman passive is unlocked; every awarded SP has been automatically invested; Power and Body remain within one stat rank.
- **Level 50:** Vlad becomes S-rank Aura Knight exactly once; the previous Swordsman class is retained; earned Power/Body investment and partial progress remain; Mana starts at A without fabricated lifetime investment.
- **Level 83:** Mana remains A with 99/100 points toward S.
- **Level 84:** Mana reaches S on the first point invested that level.
- **Level 100:** the 150 post-specialization SP are fully invested; Mana has 100 lifetime points; exactly 30 additional Power points and 20 additional Body points were invested after Mana reached S; the five 10/10 blocks complete with the saved rotation positioned at the next Body block.
- The Swordsman and Aura Knight active/passive milestone skills and Aura Knight ultimate all resolve to real entries in the shipped catalogue; no duplicate skill IDs occur; the resulting level-100 character and unlocks survive save/load.

Final configured regression run: **589/589 passed**, zero failures, zero skips.

---
## 2026-12-28 — Generate rival Demon Lord names from home-country origins

**Status:** Complete. Newly generated rival Demon Lords now receive a deterministic Male/Female identity and a full personal name drawn from the cultural origin of the country containing their initial home territory.

**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Country-origin names for rival Demon Lords”.  
**User approval:** Explicitly approved in the current chat on 2026-12-28.  
**Base `main` head:** `22f58b23ddd7c6baf8724be16e7e4ea7afe8078a`.  
**Implemented and tested source head:** `c6261c8f9d90b497852cf3b6a6d11335d732ab56`.  
**GitHub Actions:** [Run #52395999731](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52395999731) — **580 tests passed, 0 failed, 0 skipped**. Main-page and dungeon UI JavaScript syntax checks passed.

### Implementation

- Extended `character-names.js` to expose `maleFirstNames` (dataset tags `b` and `e`) and `femaleFirstNames` (tags `g` and `e`) for every origin. The existing mixed `firstNames` and `lastNames` properties remain unchanged. Untagged entries remain available in the legacy mixed pool but are not treated as gender-specific options.
- Updated the rival cohort generator to resolve a name using the origin mapped to each Lord's starting territory. It chooses gender with a deterministic seeded 50/50 roll, then deterministically selects a compatible given name and a surname from the same origin.
- Stores the resulting full name, `gender`, `sex`, `nameOrigin`, `firstName`, and `lastName` on the existing rival record, without changing the territory-based record ID, race quotas, cohort placement, or scheduler index.
- The parent world generator now builds the territory-to-country-origin map from the generated country atlas and passes it together with the already-loaded character-name dataset into cohort generation. Missing origin mappings or incomplete pools fail with a descriptive generation error rather than falling back to a territory ID.
- `engine.js` carries the generated gender/sex and name origin into the rival simulation player state. Updated the relevant cache tokens/import URLs in `index.html`, `dev.html`, and `rival-worker.js`.
- Added coverage for all eight gender-filtered name datasets, Roman / Latin and Italian origin selection, deterministic full names, approximately balanced gender distribution, missing-origin failure, unchanged Lord identifiers, and identity propagation through rival simulation hydration.

### Files changed

- `character-names.js`
- `demon-lord-simulation.js`
- `index.html`
- `engine.js`
- `dev.html`
- `rival-worker.js`
- `tests/country-naming.test.cjs`
- `tests/demon-lord-simulation.test.cjs`
- `tests/strategic-lifecycle-integration.test.cjs`

### Save and compatibility impact

- No save schema/version bump, migration, or rewrite of existing saved records.
- Existing already-generated development-world Demon Lords are not bulk-renamed. Newly generated rival records receive the country-origin identity.
- Player-selected Demon Lord names and gender are unchanged.
- Conquest does not change a rival's stored original name or `nameOrigin`.

### Verification

- GitHub Actions run #52395999731 completed successfully: **580 passed, 0 failed, 0 skipped**.
- JavaScript syntax checks for the main page, Worker/runtime source, and embedded dungeon UI passed.

---

## 2026-12-28 — Fix Rival Demon Lord Worker job transfer and startup handshake

**Status:** Complete. The previously stalled new-world startup was traced to a Promise being included in the Worker job payload: `buildRivalDivineWarContext()` was declared `async` despite containing no asynchronous work, and its caller did not await it. The Promise could not be structured-cloned by `postMessage`. The single-message handoff also attempted to transfer the full cohort index and broad world context at once without catching synchronous transfer errors.

**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, “Repair Rival Demon Lord Worker job handoff and bounded context transfer”.  
**Base `main` head:** `dcf6a97a63994b486a43a77dfdb2dd520e215374`.  
**Verified source/test head:** `8abed51a2ab65edc9f965bb57e1f84cefffac697`.  
**PR:** [#39 — Fix Rival Demon Lord Worker startup handoff](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/39).  
**Final CI:** [GitHub Actions run #52224391512](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52224391512) — **557 tests passed, 0 failed, 0 skipped**. Both main-page/Worker JavaScript syntax and embedded dungeon UI syntax checks passed.

### Implemented behavior

- **Clone-safe war context.** `buildRivalDivineWarContext()` is synchronous, so the bridge no longer passes a Promise. The worker header contains only target global turn, database ID, and seed.
- **Minimal worker index.** New `rival-worker-transfer.js` projects only the ready/database/schema/processed-turn metadata, cohort IDs, sub-cohort IDs, and count fields required by `DemonLordSimulation.processDueCohorts` and `runRivalTurns`. It omits the full territory-to-Lord map and leaves the canonical page/save index untouched.
- **Scoped participant context.** Home-territory and world-owned war context is built for the current due sub-cohort plus pinned active-world participants. Their territory/group ownership, Vassals, armies, HP, and divine-war locks/cooldowns are retained. Shared diplomacy, country-intelligence, market, named-adventurer, and intelligence-target data remain part of the transferred context.
- **Acknowledged runtime-item transfer.** Runtime item data is split into bounded Unicode-safe chunks and acknowledged one at a time. The Worker reconstructs the registered item value before importing `items.js`.
- **Acknowledged structured context transfer.** The helper emits deterministic bounded packets for nested objects, arrays, primitive values, and large strings. The Worker validates packet order, reassembles the original values, and only proceeds after the explicit context-complete marker.
- **Failure recovery without duplicate cycles.** Every page-to-worker transfer is wrapped for synchronous errors. The startup watchdog stays active through header/runtime/context transfer. A pre-cohort failure terminates the Worker and starts the page fallback exactly once. Once a cohort/Lord processing event begins, later failures are surfaced and never trigger a duplicate simulation.
- **Visible startup progress.** The existing three-line Game Menu now reports runtime item chunk and structured context packet progress without adding a new world-screen panel.
- **Cache and test compatibility.** The page and Worker load the same refreshed rival-runner cache version. The Worker remains require-compatible for the existing Node strategic lifecycle integration test.

### Files changed

- `index.html` — synchronous/scoped context builders; worker-only context projection and staged transfer bridge; ACK sequencing, transfer exception handling, startup watchdog/fallback, cache refresh, and Game Menu progress.
- `rival-worker.js` — staged Worker state machine for job header, runtime-item chunks, dependencies/IndexedDB, context packet reassembly, context validation, and simulation start; compact index metadata returned.
- `rival-worker-transfer.js` — shared cohort-index projection, Unicode-safe string chunking, deterministic nested context packet generator, and packet reassembly.
- `tests/rival-worker-transfer.test.cjs` — index projection, legacy index compatibility, bounded strings, exact nested data round-trip, structured-cloneability, and removal of the old Promise/one-message path.
- `tests/rival-worker-bridge.test.cjs` — bridge-level structured cloning, sequential ACK protocol, pre-start DataCloneError fallback, watchdog fallback, and no-fallback-after-cohort-start.
- `tests/rival-worker-runtime.test.cjs` — actual Worker script VM harness verifying runtime items are available before `items.js` import, no simulation before context completion, and exact transferred context.
- `.github/workflows/tactical-skill-ai.yml` — syntax-check transfer helper and run the three new regression suites in CI.
- `IMPLEMENTATION_SPEC.md` — requirements and final acceptance/verification status.

### Save compatibility and non-changes

No save format or version changes, IndexedDB schema/version changes (version remains 1), migration, cloud-save protocol changes, persistent-store changes, turn/AP rules, AI decision rules, combat behavior, or world outcome changes were made. The existing unified Demon Lord records and full cohort index remain authoritative. The worker projection and reassembled context are temporary per-turn data only.

**Runtime verification note:** CI verifies source syntax, transfer behavior, the Worker state machine, and the existing strategic/integration tests. A real browser new-game launch was not available in this run and still needs live-game confirmation.

---

## 2026-12-28 — Fix stalled Rival Demon Lord cohort initialization and scope scheduler residency

**Status:** Complete. The new-world startup stall was caused by synchronously constructing and registering all 4,999 rival world actors after displaying “Starting strategic simulation” but before starting the Worker. Daily rehydration also attempted to restore every missing Lord from the full cohort index. The fix now loads and schedules only the current due sub-cohort, plus explicit active-world participants that must remain resident.

**Requirements-first specification:** `85917bdb4386297b4c9e77e8367142cc77042a77`.  
**Verified source/test head:** `73bd1412601cd43f2b59ab4e0a7796706c164caf`.  
**Final specification status commit:** `f6d5b272ac41e16264604536835306849a8b3820`.  
**Final CI for source/test head:** [GitHub Actions run #1771](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52218297731) — **542 passed, 0 failed, 0 skipped**. Both JavaScript syntax checks passed (main page inline JS and embedded dungeon UI).

### Implemented behavior

- **No up-front all-4,999 actor registration.** New-game initialization writes the unified rival records, creates the cohort index, and immediately starts the cohort pipeline. It no longer maps all generated records to large world-raid actors before starting the Worker.
- **Cohort-scoped residency.** The current global turn selects exactly one of the nine scheduled sub-cohorts using the existing scheduler function. The resident actor cache is bounded to that due sub-cohort plus pinned participants in active rival expeditions, unresolved rival operations/battles, active divine wars, pending conquest decisions, and identified Vengeance targets.
- **Fifty-record batches.** Due actor records are loaded from the existing unified IndexedDB store and registered in batches no larger than 50, with browser yields between batches. Strategic record processing continues using the existing 50-record batches.
- **Efficient bulk upsert.** The world scheduler now builds one ID map per batch instead of repeatedly scanning its growing resident actor list. Registration remains idempotent and preserves scheduler-owned cooldowns, expedition references, and raid/war party-slot assignments.
- **Correct world decision scope.** New ordinary rival raid decisions and new rival divine-war declarations are limited to the due cohort IDs. Existing wars, expeditions, battles, and operation settlement remain active for explicitly pinned off-cohort participants.
- **Safe actor eviction/rehydration.** Before an off-cohort actor is removed, its world-owned tile, territories/groups, Vassals, armies, HP, known targets, cooldown, live expedition, party-slot assignments, war locks, and related metadata are merged into its existing canonical Demon Lord record. Records are persisted in batches of 50. Each corresponding actor batch is removed from the resident scheduler immediately after its database write completes. When its cohort becomes due, the record is rehydrated and the world-owned data is merged back.
- **Bounded Worker startup.** A 30-second watchdog applies only before the first cohort/batch processing event. A non-starting Worker falls back to main-thread simulation; an already-running Lord cycle is never interrupted or duplicated.
- **Better diagnostics.** The three-line Game Menu reports actor-cache preparation, off-cohort persistence, due-cohort hydration, context preparation, Worker startup, individual Lord progress, batch elapsed time, and stale/no-progress warnings. The progress refresh continues while startup and batch work are active, not only while an individual Lord is running.
- **Save and turn locks remain authoritative.** The world cannot be saved or advanced until the due cohort work and off-cohort persistence complete. Errors leave the cohort marked failed/paused.

### Files changed

- `index.html` — remove all-record startup registration; select due and pinned actor IDs; load/register in 50-record batches; persist and progressively evict stale resident actors; rehydrate world-owned state; pass due IDs into the world scheduler; expose context/cache/batch timing; add the bounded Worker startup watchdog.
- `world-raid-scheduler.js` — efficient bulk rival actor upsert; carry cohort metadata; filter fresh rival raid decisions and new divine-war declarations by due IDs.
- `rival-runner.js` — persist/reconstruct world-raid runtime metadata and preserve world-owned current location, cooldown, expedition, and raid/war party assignments while merging refreshed cohort actors.
- `tests/rival-simulation-menu-progress.test.cjs` — assert no all-4,999 startup registration, cohort/pin loading, 50-record batching, persist-before-evict ordering, due IDs on daily scheduling, Worker watchdog, and elapsed/stale batch reporting.
- `tests/world-raid-scheduler.test.cjs` — bulk upsert idempotency/state preservation and due-cohort-only ordinary raid decision regression.
- `tests/strategic-lifecycle-integration.test.cjs` — world-raid state projection and rehydration/merge regression.
- `IMPLEMENTATION_SPEC.md` — final requirements and verification status.

### Save compatibility and non-changes

No save format or version changes, IndexedDB schema/version changes (version remains 1), data migration, cloud-save protocol change, or persistent store split was introduced. The unified Demon Lord records and the existing cohort index remain canonical. Existing cohort assignment, global-turn scheduling, strategic AI choices, AP budgets, war and party caps, combat, conquest, XP/veterancy, and outcomes are unchanged. The due-cohort restriction applies to *new* rival strategic/ordinary raid decisions on that turn; live off-cohort world engagements continue through the pinned participant path.

## 2026-12-27/28 — Fix missing Worker lifecycle callback argument

**Status:** Complete. Investigation of the user's repeat report found that the Worker lifecycle event handler existed and the worker sent the events, but the live page did not pass the handler into the bridge.

### Root cause

`runRivalTurnsInBackground(job,onProgress,runOnPage,onLifecycle)` expects four arguments. The caller supplied only three, so `onLifecycle` was undefined on the Worker path. The Worker message handler's optional call silently discarded the startup/database/per-Lord messages. The menu therefore stayed at the old “Starting strategic simulation” status, waiting for the much slower five-Lord batch progress callback.

### Correction

- `index.html` — pass `showLifecycle` as the fourth argument to `runRivalTurnsInBackground`.
- `tests/rival-simulation-menu-progress.test.cjs` — assert the actual page call site passes `showLifecycle` fourth and that the Worker event handler forwards lifecycle messages.
- `IMPLEMENTATION_SPEC.md` — record root cause, correction, and acceptance result.

### Verification

- Fix commit: `a1d0562719a4d85c0686f01b8214f9f2589ce1e7`.
- Regression test commit: `e56d729a1919169a08292b79073e4890c96ed462`.
- GitHub Actions run #1751 (ID `52214766660`): **533 tests passed, 0 failed, 0 skipped**. Main page JavaScript syntax and embedded dungeon UI syntax checks both passed.
- No AI decisions, strategic scheduling, world outcomes, persistence ordering, save/turn gating, save serialization, IndexedDB schema/version, migrations, or cloud-save behavior changed.

---

## 2026-12-27 — Diagnose and expose Rival Demon Lord simulation startup and per-Lord activity

**Status:** Complete. The Game Menu now distinguishes worker startup, dependency loading, database readiness, simulation start, batch loading, individual Lord processing, and sub-cohort completion. It reports the current Lord, elapsed processing time, time since the last activity event, and a non-blocking warning after 30 seconds without an activity update.

**Requirements-first specification commit:** `222b7b482e80d2660f024f3386169af63219a0bf`.  
**Verified code head:** `92d355aeec1bac38f0bf332fece56b4e96cf7da2`.  
**Final verification:** GitHub Actions run #1746 (ID `52213771898`) passed **532/532 tests**, with **0 failures and 0 skipped**. Both JavaScript syntax checks passed, including the inline `index.html` code and embedded dungeon UI script.

### Implemented behavior

- The background Worker reports when it launches, receives its job, finishes loading the game engine/catalogues, opens the local rival database, and begins simulation.
- The existing Game Menu displays the scheduled turn and sub-cohort at `0 / total` before the first batch is loaded.
- Batch loading and persistence are reported separately. Each Lord generates a start and completion event, including records skipped because they are already dead, absorbed, or complete.
- The running Lord is identified by position and ID. A one-second menu refresh updates elapsed time; a five-second simulation heartbeat keeps the last-activity value current while an awaited Lord cycle is still making progress. If no activity event arrives for 30 seconds, the menu warns that no recent update has been received. The warning is diagnostic only: it does not stop or restart the simulation and does not unlock save or turn advancement.
- Worker and main-thread fallback execution share the same sub-cohort, batch, per-Lord, and heartbeat callbacks.
- Worker and imported module cache labels were aligned so the browser does not mix the new Worker with stale simulation/runner scripts.

### Files changed

- `index.html` — lifecycle handling, menu display, current-Lord elapsed/idle timer, and Worker/main-thread fallback wiring.
- `rival-worker.js` — startup, dependency, database, and simulation lifecycle messages; forwards simulation activity; updated imported-script cache labels.
- `rival-runner.js` — bridges simulation lifecycle and heartbeat callbacks to the Worker or page caller.
- `demon-lord-simulation.js` — emits initial sub-cohort progress, batch boundaries, per-Lord start/completion, and periodic activity heartbeats. Existing AI decisions, action selection, scheduling, record writes, and completion checks were not changed.
- `tests/rival-simulation-menu-progress.test.cjs` — tests visible startup/fallback stages, progress fields, stale-warning behavior, cache wiring, and the existing save/turn gates.
- `tests/demon-lord-simulation.test.cjs` — tests initial zero-count ordering, per-record processed/skipped results, action-count heartbeat, and timed heartbeat during an awaited Lord cycle.
- `IMPLEMENTATION_SPEC.md` — final status, commit set, acceptance verification, and save-compatibility note.

The existing `.github/workflows/tactical-skill-ai.yml` already ran both focused test files, so it did not need modification. `DESIGN_DECISIONS.md` was left unchanged because this is diagnostic instrumentation, not a new gameplay rule.

### Commit and validation notes

- Requirements-first spec commit: `222b7b482e80d2660f024f3386169af63219a0bf`.
- Implementation commits: `7ac30e08b50f9b218568507008f9463a7509780b`, `e2af471319ea70c5b361a226eccac271e5bb6b90`, `46a09fcf71f6b548e62f3fdfa36d36639800fce2`, `50a315fe3cd7937908f6c1a55b3ea551b81153b4`, `d0dde8140de86b4873d710fd1900c8eb5a798594`, `c622da648ceac89f012ee30d25fc8764677d4322`, `963ef9b00e241cd971a44debe91c2cd94bc63349`, `673e550ed06ba62ebbf35f6698660e98006b3910`, `d7c7d9d150ab3bfef9546c6ad7a6001f862fdc14`, `37f5e3f38b6c9cbfe88c8f4cbf0092b677845698`, `2238e987a1d74e85ab1206027eb0cde7de85f3dc`, `f1ef332d6878c61d36aaaeb09a3d2db510bd9968`, `d9a50f593443276989f1362adff02ff95774d6a1`, and `92d355aeec1bac38f0bf332fece56b4e96cf7da2`.
- An earlier CI attempt caught two test/integration mismatches (stage assertion shape and cache-version label). Both were fixed before run #1746. Final suite: **532 passed, 0 failed, 0 skipped**.

### Save compatibility

No save-format change, IndexedDB schema/version change, migration, persistent simulation progress field, or local/cloud save behavior change. The diagnostic callbacks and elapsed-time fields are transient. Existing save and turn gates remain unchanged.

---

## 2026-12-27 — Show Rival Demon Lord simulation progress in the three-line Game Menu

**Status:** Complete. The progress display is inside the existing Game Menu opened by the three-line button; no persistent progress UI was added to the World screen.  
**Requirements-first specification commits:** `a480f7650d09cf8135d85e53d8fc2841e01d51d3` and `16d35e75b020c89ec82dd4ca0fc1ed1a138b7286`.  
**Implementation commits:** `11d2c40b44a91a3266e356850754f81aa28d6eae` (menu panel and live progress), `1e55c5a18b021fd08c0bc96004147da228606a4e` (accurate completed-sub-cohort state), `f4c9a8c49481cc25f307a412dfc78e649a9f65a4` (focused tests), and `596785623ade42b85c20589df4f28dba8eda7e5b` (CI integration).

### Implemented behavior

- Added a compact Rival Demon Lord Simulation panel only inside the existing Game Menu. Opening the three-line button refreshes it with the latest runtime state; progress callbacks continue updating it while the menu remains open.
- Generation/storage progress is explicitly labelled as Lords generated and stored (up to 4,999 / 4,999).
- Strategic simulation progress is a separate phase and reports the current global turn, sub-cohort (A1–C3), and that sub-cohort's processed / total Lord count. The panel explains that a sub-cohort pass is not all 4,999 Lords in one pass.
- The panel distinguishes generation, record persistence, simulation starting, simulation running, completed pass, idle/ready, and failure states. Completion is based on the actual completed cycle and reports that sub-cohort's full count.
- Existing hidden header status, save restrictions, end-turn restrictions, worker behavior, AI scheduling, and save serialization remain unchanged.

### Files changed

- `index.html` — menu-only progress panel and runtime progress rendering.
- `tests/rival-simulation-menu-progress.test.cjs` — regressions for menu placement, separation of generation versus strategic progress, and existing save/turn locks.
- `.github/workflows/tactical-skill-ai.yml` — added the focused regression to configured CI.
- `IMPLEMENTATION_SPEC.md` — requirements-first task record and verification result.

### Verification

- GitHub Actions run #1729 (run ID `52209866521`) on the verified code/workflow head `596785623ade42b85c20589df4f28dba8eda7e5b`: **527 tests passed, 0 failed, 0 skipped**.
- `Check JavaScript syntax`: passed, including the inline `index.html` script.
- `Check dungeon UI script syntax`: passed.
- No game save-format change, IndexedDB schema/version change, migration, or gameplay simulation change.

---

## 2026-12-27/28 — Rival Demon Lord territory-group AI and delegated overseer command

**Status:** Complete. Final full CI run #1715 succeeded on code head `61bf091cac98110e3c832b428bc38e16c13dbf04`: **524 tests passed, 0 failed, 0 skipped**. JavaScript engine syntax and embedded dungeon UI script syntax checks passed. GitHub Pages deployment run #2784 succeeded.  
**Requirements-first specification commit:** `aa000800f32046a6e6f265ed3d2827f627aacded`.  
**Final code verification:** Actions run ID `52197610274`; final implementation/specification status and this log are committed separately as documentation-only commits.  
**Save compatibility:** No IndexedDB version/schema migration, database version bump, destructive migration, or breaking save change.

### Implemented behavior

- Replaced the rival's automatic "first eligible Vassal means divide" rule with a deterministic territory-division evaluator. It weighs surviving inherited troop value, territory value, overseer suitability, existing leadership/personality traits, and marginal AP opportunity cost. A valid overseer is necessary but no longer sufficient.
- Direct divided conquest selects and stations an eligible Vassal while leaving a separate Vassal stationed in the main group. One Vassal cannot oversee multiple satellite groups.
- Surviving defeated-Lord Vassal characters remain Vassals in the new group; ordinary troop stacks transfer to the army roster. The defeated Demon Lord leader is excluded from the inheritable garrison. Each inherited unit/Vassal receives the correct group assignment.
- Captured territory dungeon layouts are preserved as per-territory layouts inside the new satellite group and synced to the matching world dungeon site. Satellite defense uses the assigned group's roster and overseer; other groups' troops are not included. Legacy actors without group metadata retain their former whole-roster home-defense behavior.
- Added delegated group organization. Each available overseer derives a bounded local command posture from its own leadership/personality profile and organizes only the troops assigned to its group. The group may separately manage its own per-territory dungeon layouts through the overseer's playstyle/personality; layout edits are isolated from the parent dungeon and other satellite groups.
- Overseers receive **no separate AP** and no additional AP regeneration. AP-costing delegated dungeon actions debit the same group-adjusted AP budget used by the parent Demon Lord's existing action loop. The group AP multiplier remains unchanged at 0.5 for every additional separated group.
- Added a 30-in-game-day review cadence. Rival AI periodically evaluates each staffed satellite division and may retain or voluntarily consolidate it based on troop/dungeon value, personality, overseer suitability, and the AP opportunity cost. Review metadata is optional and safe for older saves.
- Added a distinct voluntary consolidation helper. It moves group territories into the main group and preserves/reassigns troop records, Vassals and dungeon layouts without deleting them. Existing seven-day forced collapse of an unstaffed group remains a separate rule with its established troop-loss consequence.
- Connected world scheduler and unified cohort persistence: canonical rival Vassals, troop stacks, territories, groups, per-territory dungeon layouts, and Demon Lord health/status are synchronized into the next cohort simulation. Battle updates to a satellite group merge back into the full rival roster without replacing other groups or reviving stale leader state.
- Kept the player-only saved Absorb/Keep Divided decision, ordinary three-party non-war expedition cap, ten-party-per-side war cap, white-peace behavior, and 25% urban-destruction default unchanged.

### Files changed

- Gameplay/runtime: `war-management.js`, `world-raid-scheduler.js`, `demon-lord-simulation.js`, `rival-runner.js`, `index.html`.
- Regression tests: `tests/war-management.test.cjs`, `tests/demon-lord-simulation.test.cjs`, `tests/rival-world-raid-integration.test.cjs`, `tests/world-raid-scheduler.test.cjs`.
- Documentation: `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, and this log.

### Regression coverage and verification

- Evaluator coverage: inherited force value, overseer selection/eligibility, personality influence, and marginal AP cost from existing divisions.
- Consolidation coverage: preserves troop IDs/counts/HP/XP/Veterancy/equipment/injuries/positions, Vassal records, group membership, and per-territory dungeon layouts.
- Delegation coverage: only group-local units are assigned commands; no group may touch another group's troops; no AP is created or regenerated; group dungeon actions spend from the same reduced parent AP budget.
- Strategic-cycle coverage: 30-day cadence, save/reload review timing, voluntary consolidation, and AP recalculation.
- World integration coverage: canonical rival Vassal/army registration, correct group ownership in raid snapshots, preservation of defeated dungeon layouts on divided conquest, and synchronization of world-owned territories/groups/Vassals/armies/layouts/leader health into a previously stale saved simulation.
- Final GitHub Actions run #1715 (`52197610274`): **524/524 passed**, **0 failed**, **0 skipped**. Both JavaScript syntax checks passed.
- GitHub Pages build/deployment run #2784 (`52197608875`): succeeded.
- No save schema, IndexedDB version, or data-store migration.

---

## 2026-12-26 — Defer Prison Cell capacity checks until permanent custody

**Status:** Complete. GitHub Actions run 1463 passed 447/447 tests.  
**Requirements recorded before gameplay edits:** `IMPLEMENTATION_SPEC.md` commits `88605ad5acdd89ba4b3e300c3512bdd436f69288` and `363cb0b18d8ad122337bc1394ec00c5d4f804931`.  
**Pre-code baseline:** Main commit `42672527d8f7cc73ddd686ab59c74aae3ce889a4`; engine blob `31a3dd6b2bed1a3743cc02728dc5eb755a3b9df4`; prisoner regression-test blob `1c87ca8b176e4ddb8699c82685506acf3dc04ff9`.

### Implemented behavior

- `combatCapture` no longer checks Prison Cell capacity before the normal 8 BP spend and capture roll. A successful capture remains a temporary battlefield captive.
- Temporary captive records no longer receive a reserved cell. Cell occupancy counts permanent prisoner records only.
- `finalizeTemporaryCaptives` still waits until all invaders are captured, escaped, defeated, or dead. It then finds the next currently available cell separately for each captive; each transfer occupies that space for subsequent captives in the batch.
- When no installed Prison Cell has free capacity at permanent transfer, the captive follows the existing automatic-execution, death-record, political-consequence, prisoner-history, and event paths.
- Accepted `enemy_surrender` groups are staged atomically as temporary captives without an early capacity check or cell reservation.
- Stale `reservedCellId` values from older in-progress saves are ignored at transfer and removed from the resulting permanent prisoner record. No save schema/version migration.

### Files changed and commits

- `engine.js` — `4aca3acaf3f8ec0d5d6a01aec2df8ab14a65d4c3`
- `tests/prisoner-rescue.test.cjs` — `58a381d509546925ac307f7e2cad3ea62019a3a8`
- `SYSTEMS.md` — `a11c2477a92365f90f7d82509ec59b9ed6c49033`
- `DESIGN_DECISIONS.md` — `ce6a1eb9f80ac8a23e272321fa2691119c92ba0d`

### Tests and validation

- New regressions cover capture without a cell, a full cell that becomes available before transfer, automatic execution when full at transfer, sequential allocation across two cells, and group surrender without cell capacity. Existing same-engagement rescue tests remain.
- GitHub Actions run `52074780158` (run 1463) completed successfully: **447 tests, 447 passed, 0 failed, 0 skipped**. The `Check JavaScript syntax`, `Check dungeon UI script syntax`, and full configured integration-test steps all passed.
- All eight prisoner/rescue regression cases passed in that run. Earlier runs 1461 and 1462 each reported one failure in the separate creature-evolution AI preference test ("Uncaring Slimes prefer Devour"); the subsequent full run 1463 passed the entire suite. No unrelated creature/AI code was changed.
- Specification verification update: `IMPLEMENTATION_SPEC.md` commit `b0ab4d73e59a49d18284b429a578ce3309083e82`.
- No save schema/version migration.

## 2026-12-26 — Close remaining shared-combat integration test failures

**Status:** Complete. GitHub Actions run 52055321240 on commit 7e8eca1c9a0c09e4b56fea21683065bde1907ce8 succeeded with 391/391 tests passing and zero failures. JavaScript syntax checks and embedded dungeon UI script syntax checks passed.

### Corrections made

- `tests/world-autoresolve.test.cjs`: the fallback Tank garrison expected power is now calculated from `E.assignPreferredWeaponLoadout` and the actual equipped item's flat rating, not an assumed material rating. Confirms that the equipped weapon is not also counted through `equipmentMultiplier`.
- `tests/intelligence-system.test.cjs`: corrected sale payment assertions to the documented direction. When a country buys a player's report, its selected currency balance decreases and the player's same-denomination balance increases. No currency exchange occurs.
- `tests/intelligence-system.test.cjs`: stale quote mutation now updates the seller dossier signature without advancing the world day into the quote's one-day expiry. The independent expiry test remains responsible for next-day quote expiration.

These were inconsistent fixtures/assertions rather than defects in the underlying transaction or damage formulas; no combat or intelligence engine formula was weakened to satisfy the tests.

### Verification

- Full configured workflow: 391 tests, 391 passed, 0 failed.
- JavaScript engine/skill-system syntax and embedded `dev.html` script syntax: passed.
- No save schema/version migration.

## 2026-12-26 — Unify combat damage, anatomy, equipment and class progression

**Status:** Core implementation verified; latest full CI 391/391 tests pass. Tactical/strategic balance simulations remain pending.
**Requirements-first commit:** 04e2c5a4beabeb30613e747288523dc3578d6c06.
**Spec correction:** 188a24d0e4e9a1a0f34ab1fad37cb7fc45342e60 (staff rating conversion: 1,000 → +10%).
**Current main head before this documentation entry:** 11a5cbe83ca8d65b76257516e54abfd1e7cde817 (the documentation commits below advance main).

### Implemented behavior

- Canonical Human base damage is 1; Demon Lord and each Demon Lord race template base damage is 5. Universal Slime and Wolf base damage are 1. Human and humanoid summon roots have explicit weapon/anatomy metadata.
- Added explicit humanoid/weapon capability to 140 race-summon roots. All humanoid roots and their generated evolution forms remain at damage 1. Non-humanoid natural damage is stack-calibrated against the single-member Primordial Dragon reference (68); species values remain distinct.
- Added Martial Gauntlets for all 34 existing material/rank pairs. Added per-class preferred weapon types. Dungeon and world Adventurer creation/hydration assigns preferred gear; class specialization refreshes it. Non-humanoid units cannot equip humanoid weapons/staffs, and invalid legacy gear is stripped during hydration.
- Reworked tactical physical attack power to round((baseDamage + weaponRating/100) × Power × skillCoefficient). Weapon ratings are flat damage and are no longer multiplied or multiplied by a second gear-rank factor.
- Reworked spell/healing scaling to base effect × Magic × staff multiplier, with staff multiplier 1 + rating/10000 (1,000 rating = +10%). Magical duration uses the skill's declared scaling stat (Mana by default); non-magical utility duration uses Knowledge by default and receives no weapon/staff damage multipliers.
- Replaced the Demon Lord's free basic attack actions with unlocked active skills/spells and routed these through the same attack checks. Updated allied, creature and enemy tactical attack handlers and world/autoresolve attack inputs.
- Changed bilateral injuries to cumulative per-side penalties (arms/hands max50% per side; legs/feet max50% per side). Removed the unexplained 0.75 physical/ranged multiplier.
- Updated block scoring to weapon block + explicit physical/magical block rating + shield/fortified/status + random. Speed/evasion are excluded. Physical/magical resistance is applied to the appropriate incoming attack category.
- Ambush stance stealth ends on attack; magical and racial stealth persist until detected.
- Updated Demon Lord paired stat investment aliases (Body for Power, Magic for Mana) in tactical and world combat. Non-S class specialization raises stat profiles at level50, preserves points and refreshes preferred loadout. S-class specializations start with two S attributes selected by class focus and the remaining attributes at A.

### Files changed

- engine.js, data/monster_catalogue.js, data/race_monster_catalogue.js, items.js, skill-system.js.
- dev.html, index.html.
- tests/creature-base-data.test.cjs, tests/defensive-reactions.test.cjs, tests/dungeon-tiles.test.cjs, tests/world-autoresolve.test.cjs.
- SYSTEMS.md, DESIGN_DECISIONS.md, IMPLEMENTATION_SPEC.md, IMPLEMENTATION_LOG.md.

### Key implementation commits

- 06990a07563a15c54765063f788eb404c5cd3663 — Demon Lord skill-only tactical actions.
- dc8324cc88ee6078643f5698440945b24016a125 — enemy/allied shared attack inputs.
- 7d56e094cc84ca15fc2e6602a2cb181e8c888eb8 — world/autoresolve stat/weapon model.
- ca33fea7d8d712354228abffa04b4832720eea96 — class ID resolution for specialization.
- 9669fe59e6648278f3513ecb3c71bda3005eecb5 — class-focused S-rank specialization stats.
- a5dcbcf543b80760425c4a704c435efd06ca8b38 — Human-template Adventurer hydration and preferred loadout refresh.
- Later source/test follow-ups are included in the current main head referenced above.


### Verified follow-up — CI run #1244

- Replaced the default strategic dungeon garrison's role damage with the canonical Human base profile and class-preferred weapon loadouts.
- Added tests that verify default garrison attack power from the actual preferred weapon catalogue and confirm the Demon Lord has zero strategic attack power without an unlocked offensive skill.
- Updated the world-autoresolve test fixture to load the real item catalogue, then made the expected garrison weapon damage derive from the highest available F-rank Sword and Shield record rather than hard-coding a material/rating.
- Added a duration regression verifying Mana-scaled magical control receives the 1,000-rating staff +10% bonus and non-magical utility uses Knowledge without a staff bonus.
- Latest completed Actions run #1244: syntax checks passed; **389/391 passed**. The only remaining failures are the two unrelated intelligence-market baseline assertions.
- Balance matchups remain explicitly unverified.

### Validation and remaining work

- Inline JavaScript in dev.html passed syntax validation after fixing the combat skill tile renderer.
- GitHub Actions run #1244 on source/test head `a80f5d97c5a5785c208b7a20db881731318f44f8`: both JavaScript syntax checks passed; **389 passed, 2 failed (391 total)**. All new combat formula, injury, block, creature anatomy/evolution, preferred loadout, duration-scaling and generated world-garrison/Demon Lord skill-only tests passed.
- The two remaining failures are the known unrelated intelligence-market purchase/sale currency-balance and stale-quote validation assertions.
- Tactical and strategic balance targets (12 E adventurers vs 20 E creatures; Demon Lord level3 vs human levels15–20/25/+5–10; natural stack comparisons) still need representative simulations and tuning. No balance pass is claimed.
- No save schema/version migration.

---
## 2026-12-26 — Reorganize Demon Lord Stats page

**Status:** Implemented. Stats-specific UI regressions and both page-script syntax checks passed. The latest full suite has two known intelligence-market failures and one additional creature-evolution AI failure outside this change.  
**Verified final combined source/test head:** 100b6e8aa94e4d26b039dc765e077b007e61c415.  
**Implementation spec update:** 59b4bf7cabccd1fb0e291fc3661f1a225647165d.

### Behavior implemented

- Replaced the top Stats metrics with a compact five-column row: Demon Lord Level, Territories Owned, XP, Stamina, and Mana.
- Added a second compact row for Player Kills, Monster Kills, and Total Vassals.
- Placed Level Up Requirements immediately beneath those two rows without changing the existing kill/XP checks or Level Up action.
- Moved the available Stat Points balance to the top of the Stats Allocation card. Existing attribute rank thresholds, investment values, and Invest +1 SP buttons remain.
- Removed the Mana Transfer and Stamina, Mana and Rest sections from the Stats page. Engine functions and gameplay mechanics remain unchanged.
- Kept the character name/gender/starting skill card, race section, Wounds card, and other unrelated Stats content.
- Reduced padding and label/value sizing only for the summary metric boxes; kept the five-metric first row and three-metric second row responsive.
- Updated the current dungeon iframe cache token and documented the visual organization in SYSTEMS.md.

### Files changed

- dev.html — Stats renderer and scoped compact-summary styles.
- index.html — cache-busting version for the refreshed dungeon iframe (the combined branch uses the later tileset token).
- tests/player-character-creation.test.cjs — focused row-order, card-placement, removed-section, vassal-count and cache-token assertions.
- tests/demon-lord-races.test.cjs and tests/intelligence-system.test.cjs — updated existing Stats UI assertions for the new headings/placement.
- SYSTEMS.md and IMPLEMENTATION_SPEC.md — durable layout documentation and implementation record.

### Validation

- GitHub Actions Tactical skill AI checks run #1181 on 100b6e8aa94e4d26b039dc765e077b007e61c415: both JavaScript syntax checks passed; 372 passed, 3 failed (375 total). The new Stats-page layout test and updated investment/level-up UI tests passed.
- Two failures are the existing unrelated intelligence-market currency-transfer and expired-quote validation assertions; they are not in the Stats page and continue to match pre-existing baseline failures. One additional creature-evolution AI regression failed in this later combined run, although that test passed in preceding run #1179; it is outside the Stats page changes.
- GitHub Pages deployment run #2250 succeeded for the same combined main head.
- No save schema/version or gameplay mechanic changed.

---

## 2026-12-26 — Restore dungeon atlas display and add manual tileset selection

**Status:** Implemented. All new dungeon-atlas tests and the cache-token integration check pass. Latest CI run [#1175](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52005297550) reported **375 tests, 372 passed, 3 failed**: one unrelated tactical Slime preference assertion plus the two previously known intelligence-market failures.  
**Requirements-first commit:** `5e4ff8b4d9d4746f2d6bb6303fb6ffa474b8f590`.  
**Implementation commits:** `1fed76f4f2b83db45276e38641586d17bb3cf66d`, `c0564593dd60c8587aa2b6ce939eee884377c2ac`, `d1f8d7565a58e24a965e309b19c223eaf49c968a`, `9c592c71d18cff65f16a6ef798a855983ded067d`, `3f58c573d2f63dc69ca5a93719898db6141aacfb`, `b82baa067f50e41abd672657b33935f4ed00f098`.

### Behavior implemented

- Centralized the fifteen atlas IDs and names, matching all fifteen `assets/dungeon/*_all_tiles.webp` files.
- Added a persistent Dungeon Floor selector for Automatic (terrain) or any existing atlas. Manual choice overrides terrain without changing terrain data and applies to all dungeon floors.
- `getDungeonTileset` honors a valid `state.dungeon.tilesetId` override, retains seeded terrain-based automatic pools, and returns Forest as the safe atlas fallback when terrain metadata is absent/unrecognized. Explicit Ocean remains invalid.
- Dungeon atlas image URLs now resolve against the embedded `dev.html` document base URL and include a cache-busting token. Atlas images are preloaded; a failed selected atlas switches to Forest and displays a status notice.
- Refreshed parent iframe and engine script cache tokens.
- Added regression coverage for asset presence, manual overrides, save/load persistence, Automatic restoration, fallback behavior, Ocean exclusion, and UI/source integration.

### Files changed

- `engine.js` — atlas catalogue, manual override precedence and safe fallback.
- `dev.html` — theme selector, asset URL resolution/preload/error handling, and engine cache token.
- `index.html` — dungeon iframe cache token.
- `tests/dungeon-tiles.test.cjs` — four additional atlas-selection/display regression tests and updated fallback assertions.
- `tests/player-character-creation.test.cjs` — updated iframe cache-token expectation.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md` — documented selection and fallback behavior.

### Remaining work

- No implementation work remains for the requested atlas display/manual selection scope. A dedicated Hills atlas remains unavailable; it is not offered as a selectable theme.

---

## 2026-12-26 — Add Chaos player character creation

**Status:** Implemented. All six new character-creation regressions pass; the configured suite retains two unrelated pre-existing intelligence-market failures.  
**Requirements-first commit:** `9e91f1aa1c9801055af87d95cb6b92736eb21f15`.  
**Validation:** GitHub Actions [Tactical skill AI checks run #1157](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52004405358): syntax checks passed; **370 tests, 368 passed, 2 failed**. The six new tests all passed.  
**Implementation commits:** `22232b907d379385a3d357a623d73c08e2f5278f`, `2c6db5b7dba0ca2bcc1e804cb857aea9e69912dc`, `94992de40f814151193b4487a27e3eced833c124`, `f30bcc0b2726ac2b0e7fa7047dedc1bb5f90b3d4`, `64f283ec57b7f4d5cb0b7fc2d83275f1447eb90c`, `b5ce856bca2509d1093517d32aed94b2519ec3af`, `458449d90563794bc7de8a35bcbd3e65993c13ae`, `e8b6b461369faa0fe6c1e5963872051faeaa8cdf`.

### Behavior implemented

- Added the Chaos-only player identity screen before the current starting-territory map. Male/Female are explicit unselected radio options, the name is trimmed/required, and Continue is disabled until a valid skill is selected.
- Dynamically loads exactly ten active skills from the S-rank Aura Knight class in the dungeon iframe's real class/skill catalogue. Each option displays its catalogue name and description; the UI fails visibly if the expected source pool is absent.
- Carries the profile through territory selection into the new-game state and `dungeon-init` payload.
- The engine verifies the identity and selected skill against that same S-rank Aura Knight active pool, then stores the trimmed name, gender/sex, skill ID, full skill definition and exactly one active skill on the player/Demon Lord record.
- Displays those persisted fields on the dungeon Stats page. The existing save/load serializer preserves them without a schema/version bump; legacy states receive safe defaults.
- Added six tests for actual pool sourcing, valid/invalid creation, save/load persistence, legacy initialization and UI/stat binding. Included the new test file in the existing GitHub Actions suite.

### Files changed

- `index.html` — new character form, catalogue-driven skill cards, validation, navigation and profile handoff.
- `engine.js` — validates and initializes player identity and starting active skill.
- `dev.html` — Stats page identity card and updated engine cache key.
- `tests/player-character-creation.test.cjs` — six regression tests.
- `.github/workflows/tactical-skill-ai.yml` — runs the new regression file.
- `SYSTEMS.md`, `IMPLEMENTATION_SPEC.md` — documented the behavior and acceptance result.

### Remaining work

- Replace the temporary Aura Knight skill source with the actual Demon Lord starting-skill catalogue when those skills are ready.

---

## 2026-12-26 — Allow three concurrent Demon Lord world parties

**Status:** Implemented. All new three-party / multi-expedition regressions passed; the configured suite retains two known unrelated baseline failures.  
**Requirements-first commit:** `d5922849e6b54d4ad05c8886be3e51235db07da1`.  
**Final source/test verification:** GitHub Actions run [#1146](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003396540): **362 passed, 2 failed** on final implementation/doc head `47cd9e4ba1dc85d3d99d473053593aff2a5c2345`.  
**Final cache/UI follow-ups:** `df354a3319046321c5427a28666fcfd476e0bc8d` and `6388a6ff7ae585ccda9d15c682eefbc22a528efa`.

### Behavior implemented

- Enforced a hard maximum of three deployed parties per Demon Lord in the central player and NPC expedition dispatch APIs. The count includes travel, encounter/tactical resolution, and parties stationed at a destination. Returned, archived, or superseded expeditions do not occupy a slot.
- Player parties are separately identified by their raid-party IDs. Up to three can travel and remain stationed concurrently; each advances using its own saved member IDs and current member state. The player can select/create another party while one is deployed, redirect an existing party without consuming another slot, and free a slot by returning home.
- Added centralized non-overlap checks so a character, Vassal, or attached stack cannot be sent in two of the same Demon Lord's deployed parties.
- The player UI displays deployed count out of three, individual party deployment status, and routes for all travelling parties. Party membership is locked for a deployed party until it returns; the selector remains usable to switch/create other parties.
- Rival scheduler records persist three non-overlapping party assignments. It distributes available Vassals and each one attached living stack across at most three groups, places the level-10+ Demon Lord in only the first group, and dispatches groups to distinct known territories. Fewer than three valid groups/targets result in fewer dispatches.
- Rival party slots are reused only after that party's operation and cooldown finish. The previous expedition is archived before the slot is re-tasked. Legacy rivals with one old expedition keep its full roster in one slot while active; after its operation/cooldown completes, the legacy record is retired and the current roster is split across three slots.
- Tactical hydration passes only each expedition's assigned member IDs. Battle results from multiple groups merge into the complete persistent simulation; Vassal-only groups do not move the at-home Demon Lord. Cohort actor refreshes preserve scheduler-owned assignments.
- Existing saves remain readable. Legacy player expeditions already stationed at home are treated as returned; legacy rival expeditions are upgraded after their current deployment finishes. No save schema/version migration.

### Files changed

- `world-expeditions.js` — central cap, overlap guard, player party indexing, per-party movement/redirect/recall, return-state handling, and legacy slot recovery.
- `world-raid-scheduler.js` — three rival party slots, group allocation, target reservation, legacy-slot upgrade, filtered tactical rosters, and Lord position handling.
- `rival-runner.js` — preserve party-slot assignments during scheduler actor refresh.
- `index.html` — multi-party player UI, separate route overlays and movement rosters, battle profile merge, and script cache refresh.
- `rival-worker.js` — shared runner cache refresh.
- `tests/world-expeditions.test.cjs` — three-slot player/NPC cap, parallel movement, overlap rejection, return/reuse, and legacy compatibility.
- `tests/world-raid-scheduler.test.cjs` — three unique rival destinations, eight Vassals split across three parties, one-time Demon Lord placement, legacy upgrade, and party-specific battle hydration.
- `tests/rival-world-raid-integration.test.cjs` — scheduler-owned party assignments survive actor refresh.
- `SYSTEMS.md` — durable party deployment rules.

### Key implementation commits

- Requirements-first: `d5922849e6b54d4ad05c8886be3e51235db07da1`.
- Expedition cap and multi-player expedition model: `8a6a4b6e4d12ef4fb00192969fd9c6d4de1b77fb`, `9842568177c46655f1b247cfbee6fbc72a9eff7c`, `bf6b67dc8692499a3f595949370c8f0c40ae0d48`, `c261cc91b711d639531c22892beb0635bb48e8ba`.
- Rival party allocation/dispatch and slot reuse: `839125f08f05ac573a4f96dd7c31250e7a99eec0`, `de82d820a0f328f36f513910ccb7090c8b163826`, `64d8de2da9e3e5f123d848dc48211ddebf76b216`, `b72f1368ba584a23254e0e006b5c58c16b06c1ac`, `42044ef413b194981bd6bfd646b0b2a46b4e9f79`, `a92d747242a5e917420725d0f91e3cd68a9c9e1a`.
- Runner assignment persistence: `515c7ae822c62f528fe420f58b2e80d0662ff4c3`.
- Player UI and tactical battle-profile integration: `76bd221ccb5605fffe4dd9bfcccaa4ffc4f1e7ce`, `f7be196a5a5a34483f78fb09b7f4e8add97bf4a4`, `394ecd49740ad159a543cd89367c75086c557a62`, `df354a3319046321c5427a28666fcfd476e0bc8d`, `6388a6ff7ae585ccda9d15c682eefbc22a528efa`.
- Player and NPC lifecycle tests: `ba9e8757bfd51015ae3e0d69454c2951e71d5c46`, `7ebcd2037be5294a760103ca41b08c9e80600bef`, `83278eeb79adc8151d92f94f31a3da5a6b45fe85`, `4bfeb0477a69d102b7ede4db84cc407e062f44e8`.
- Rival three-party, non-overlap, legacy upgrade, and tactical tests: `e92a6ee3c3bd17af8cb7d7049162c8b62f54a0dd`, `2c7e83711055ca246615c7924d3d4e0ae1adbcaa`, `f5471ec55145225df77b0ad4899d16c499d2d748`, `24533438423eb94db7fcbf49e811682e1ea1e09c`, `98cf61cae4652b88aff278229b483b517ce41b93`.
- System documentation: `8cbbd093f7f18ebb9aa7ef10e0509ed4c7198c3f`.

### Validation

- GitHub Actions **Tactical skill AI checks run #1146** on final `main` head `47cd9e4ba1dc85d3d99d473053593aff2a5c2345`: syntax checks passed; **362 passed, 2 failed** (364 total).
- Every new multi-party test passed, including parallel movement for three player parties, the central player/NPC cap, duplicate-member prevention, slot reuse after cooldown, three unique rival targets with eight Vassals, Demon Lord appearing in exactly one group at level 10+, party-specific tactical hydration, no unintended Demon Lord movement on Vassal-only raids, and legacy rival upgrade after cooldown.
- The two failures are the pre-existing intelligence-trading currency-balance and stale-quote-validation assertions. Both also fail on the pre-change baseline run [#1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840); they are outside the files and behavior changed by this task.
- GitHub Pages deployment [run #2215](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52003395602) succeeded for the same final `main` head.

---

## 2026-12-26 — Remove Vassal cap assumptions and require same-party escorts

**Status:** Implemented; new march regressions passed. Full configured suite retains two unrelated baseline failures.  
**Requirements-first commit:** `b2c9ffd0a8661c6886fe74c7819707a475402b59`.  
**Verified source/test head:** `039555825e92166b5d182690e5d835e9a94d93c2`.

### Behavior implemented

- Confirmed there is no fixed Vassal limit in the shared outgoing roster builder; all living/available Vassals are considered.
- Added a shared party filter: every regular unit must be attached to an included Vassal in the same party. The Demon Lord cannot serve as an escort, and a party cannot have more regular attached stacks than Vassals.
- The player party selector requires the corresponding Vassal before enabling an attached stack. Removing the Vassal removes its stack, saved invalid selections are sanitized, and the dispatch roster applies the same rule.
- Added eight-Vassal coverage (16 members below level 10; 17 with the Demon Lord at level 10+) and changed the autonomous scheduler dispatch regression to verify all eight Vassal/stack pairs are actually dispatched.
- Preserved existing home defense and in-transit/encounter rosters. No save-format/schema changes.

### Files changed

- `rival-runner.js` — exported same-party Vassal escort filter.
- `index.html` — party-selection gate, saved-selection sanitation, authoritative new-dispatch filter, page cache bump.
- `rival-worker.js` — shared runner cache bump.
- `tests/rival-world-raid-integration.test.cjs` — no-cap and same-party escort tests.
- `tests/world-raid-scheduler.test.cjs` — autonomous dispatch with eight Vassals.
- `SYSTEMS.md` — clarified no fixed cap and same-party escort requirement.

### Key commits

- Requirements-first: `b2c9ffd0a8661c6886fe74c7819707a475402b59`.
- Shared filter: `a293fd8d4cd2fc9f1bdf2d55c04ff17bac70ffe6`.
- Player selector/dispatch and page cache: `3fdc1c26c23238a02bad3b026ad643a5e7c51395`.
- Worker cache: `4b1ae0b6692945334d9418e6a6160e5d9ef2a06c`.
- March tests: `5a6a35d9e1f54f74d950b9bd8541cdc1bc47bf67`, `039555825e92166b5d182690e5d835e9a94d93c2`.
- Eight-Vassal scheduler dispatch test: `86bfcee360b97e0e78e4085d247ad936826ffaca`.
- System rule: `0762d84d402365878b302576833ec9e5a037df26`.

### Validation

- GitHub Actions [Tactical skill AI checks run #1107](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52001114664): syntax checks passed; all new march regressions passed.
- Suite result: **348 passed, 2 failed**. The two failures are unrelated intelligence-market assertions and reproduce on pre-change baseline `2f31d22c160a924852858c7f974a9838ca80bd32` in [run #1099](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52000156840).

---

## 2026-12-26 — Apply Demon Lord march limits to player-controlled world dispatch

**Status:** Implemented and CI-verified.  
**Scope extension baseline:** `98881a8b1139a854ed3c58ed22e89d3370559fcf`.  
**Scope extension requirements commit:** `452e0d034e962832a3cda9f761c39e00c590decf`.  
**Verified source/test head:** `faa89a062c2fbb193ef82812fce1f77548a513a8`.

### Behavior implemented

- The player-controlled Demon Lord's new world-map dispatch uses the same shared outgoing-march roster builder as autonomous rivals.
- Below Demon Lord level 10, the player Lord cannot be selected for a new march; at level 10+, the Lord is eligible as one additional member.
- The player raid-party selector disables the Demon Lord below level 10 and disables ordinary unattached summoned stacks and Vassal proxy units as separate march members. Eligible Vassals and their exact attached stacks remain selectable.
- A new player dispatch is filtered against the eligible roster even if an older saved raid-party selection contains ineligible IDs.
- Once a player expedition has left home and is in transit/encounter, its saved member IDs are preserved; members are not retroactively removed because the Lord's level or roster changes during the journey.
- The shared Vassal eligibility rule allows living/injured Vassals who are not dead, captured, imprisoned, released, retired, or away on an intelligence mission.
- Home defense remains unchanged. The player's local Demon Lord and garrison are not filtered by the outgoing-march rule.

### Files changed

- `index.html` — player outgoing roster projection, dispatch filtering, selector eligibility, and in-progress roster preservation.
- `rival-runner.js` — shared Vassal eligibility predicate adjustment used by both player and rival projections.
- `rival-worker.js` — updated runner cache key.
- `tests/rival-world-raid-integration.test.cjs` — player pseudo-record 5+5 and level-10 1+5+5 regression.
- `SYSTEMS.md` — clarified that the departure rules apply to player and rival world marches.

### Key commits

- Scope extension requirements-first: `452e0d034e962832a3cda9f761c39e00c590decf`.
- Player march filtering and roster UI: `3c0adbd1eeaa9129e89aa4d96c13147b1098561f`.
- Shared living-Vassal eligibility: `29c03c2680d8b31f4591e9199710e3e4f6d91e6a`.
- Player composition regression: `e0ad8e2f03a8d63b7b76254d3f9c05fe1918965a`.
- Page and Worker cache refreshes: `42cf7f0e02a023ac1d88f21383a3432ae49e4f20`, `faa89a062c2fbb193ef82812fce1f77548a513a8`.
- SYSTEMS documentation: `420f2223ac014268244be3198efc8fcf3ca0bdba`.

### Validation

- GitHub Actions **Tactical skill AI checks** run [#51997706281](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51997706281) on final source/test head `faa89a062c2fbb193ef82812fce1f77548a513a8`: **success**.
- Configured Node regression suite: **340 passed, 0 failed**.
- Syntax checks passed for the page, shared runner, Worker, and embedded scripts.
- No save-format change, new save migration, or change to the in-progress player expedition roster.

---

## 2026-12-26 — Enforce Demon Lord personal-march and Vassal escort limits

**Status:** Implemented and CI-verified.  
**Pre-code baseline:** `7c36f77b6a54c4befc7f157399191bc74905433d`.  
**Requirements-first commit:** `e7013c6445b575855b95c006f3ce1dbeee83382e`.  
**Verified source/test head:** `f2241de939f25dc4c2ffa00292f1446c99e670f5`.

### Behavior implemented

- Rival Demon Lords personally join an outgoing world-map march only at level 10 or higher. Below level 10, the Demon Lord remains at home.
- Outgoing rosters include eligible living Vassals and at most one exact attached living monster stack per Vassal. A Vassal without a stack may still march. Unattached ordinary summoned units and Vassal proxy units are excluded.
- Five Vassals with five distinct attached stacks produce exactly **10 march members** below Demon Lord level 10. At level 10+, the same roster contains exactly **11 members**: one Demon Lord, five Vassals, and five attached stacks.
- Exact `stackUnitId` is used when available. Legacy Vassal ownership metadata is accepted only if it unambiguously identifies one attached stack. Duplicate stack IDs are not added twice.
- The tactical battle bridge now uses the restricted roster for an outgoing rival attacker, but retains the full local Demon Lord and home garrison when that rival is defending its own territory/dungeon.
- Battle results write back separately to the Demon Lord, Vassal record, Vassal proxy, and attached monster stack. The Demon Lord's captured status is preserved; excluded garrison members remain in the unified record.
- Existing raid target selection, cooldowns, dispatch limits, travel, player march behavior, and save format are unchanged.

### Files changed

- `rival-runner.js` — shared outgoing-march roster projection and battle-result synchronization.
- `index.html` — attacker-vs-defender roster selection and persistent result write-back.
- `rival-worker.js` — refreshed runner cache version.
- `tests/rival-world-raid-integration.test.cjs` — level thresholds, 5+5 and 1+5+5 compositions, proxy/unassigned-stack exclusions, Vassal-alone/dead/away cases, deduplication, defender composition, and battle-result persistence.
- `tests/world-raid-scheduler.test.cjs` — verifies the real autonomous scheduler dispatches the restricted Vassal march roster.
- `SYSTEMS.md` — documented the confirmed territory-exit and Vassal escort limits.

### Key commits

- Requirements-first: `e7013c6445b575855b95c006f3ce1dbeee83382e`.
- Shared outgoing roster and march limits: `910cb33ac4e6e390fe875a5addf11e0854dc6214`, `9dfb29839110f5e25c78d0c16c7def6dd6f88950`, `7f3555f987499d0ad53c85038ccb81e852310ffa`.
- Attacker/defender roster bridge: `948c8e4314758e4abdee459547a86f5fa84c0ae4`.
- Vassal/proxy/stack result synchronization: `260b08a5208c02bf7f35d8e6a64a23ef09f009b4`, `a316e1d537d97ca71e93bbd34d3fe41fdd40b8e7`, `68cd38c2ae4f99f71a88af925cad6e119b88b855`.
- Composition and real dispatch tests: `ee1682f93732010c4273e5081f1668c492e44793`, `035070693b5eba9c0a0e622b535c1d098021eb82`, `ca57cd4169b976d499dab5c10c20f40732c9ba46`.
- Final tested cache version: `f2241de939f25dc4c2ffa00292f1446c99e670f5`; SYSTEMS documentation: `5673a3b4c1e24d2be4352b46fa5bffb73908be20`.

### Validation

- GitHub Actions **Tactical skill AI checks** run [#51997314405](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51997314405) on final tested source/test head `f2241de939f25dc4c2ffa00292f1446c99e670f5`: **success**.
- Configured Node regression suite: **339 passed, 0 failed**.
- JavaScript syntax checks passed for `rival-runner.js`, `rival-worker.js`, embedded `index.html`, and `dev.html`.
- No save-format version change, destructive migration, or new authoritative roster store.

### Remaining work

- None for the confirmed rival world-march composition limits.

---

# Implementation Log

## 2026-12-26 — Connect unified rival Demon Lords to autonomous world raiding

**Status:** Implemented and CI-verified.  
**Pre-code baseline:** `7216b67da5d7acf51721962f80bf569ab6acf654`.  
**Requirements-first commit:** `ff9a01052922500cf14527362d5c5ec229d6db4a`.  
**Verified code/test head:** `598ec388251696dd79a3951e97ae6119e782803f`.

### Behavior implemented

- Generated rival Demon Lords are automatically registered in `state.world.expeditions.scheduler.rivalDemonLords` after their unified database records and cohort index are saved.
- Added one shared record-to-actor projection. It includes the persistent Lord leader and living unit/Vassal stack roster, and keeps unprocessed records inactive until their first cohort cycle has been saved. A living initialized Lord can raid even before it has recruited a separate unit stack.
- Every saved cohort batch refreshes actor snapshots. The same callback works on the main thread and in the Web Worker; the Worker sends only compact scheduler actor projections, not complete simulation saves.
- Existing saves are repaired before the daily scheduler runs. The backfill reads only IDs missing from the scheduler actor list and processes them in batches of 50. Missing-ID discovery is deduplicated across cohort, sub-cohort, and territory indexes and has a direct regression test.
- Actor refreshes preserve scheduler-owned `nextDecisionDay`, `knownDungeonIds`, and `currentExpeditionId`; registration is idempotent by persistent Lord ID.
- Raid results refresh the scheduler actor immediately after the authoritative unified record is updated, including its current roster and dead/captured eligibility.
- Existing raid targeting, dispatch, expedition travel, battle hydration, and save pipeline remain in use. No save schema/version change or second authoritative roster was introduced.

### Files changed

- `index.html` — initial registration, existing-save backfill, page/Worker actor updates, post-battle snapshot refresh, and cache keys.
- `rival-runner.js` — compact actor projection, scheduler-field merge, and post-save callback shared by page and Worker execution.
- `rival-worker.js` — posts compact saved-actor updates to the main page.
- `tests/rival-world-raid-integration.test.cjs` — projection, first-turn activation, leader-only eligibility, dead/captured exclusions, scheduler-field preservation, saved-batch callback, and legacy missing-ID selection tests.
- `tests/world-raid-scheduler.test.cjs` — autonomous rival dispatch through the existing scheduler.
- `.github/workflows/tactical-skill-ai.yml` — checks runner/Worker syntax and runs the new regression file.

### Key commits

- Requirements-first: `ff9a01052922500cf14527362d5c5ec229d6db4a`.
- Actor projection: `9a315db77a41d73b55f741a69ff62c64d63a70ce`; worker update forwarding: `ed0981b2280bcdb8c221a9ae76dd724844eadfac`.
- Fresh registration and legacy backfill: `731f4b39873141781b57d0568b04a104e1c8e7ab`.
- Saved-actor callback wiring: `616d7432c2b00f407be7200816cf17cf27bc585a`.
- Immediate post-battle actor refresh: `c5b336d0621e307a3740b99b1aa49dd57afc00a8`.
- Leader-only eligibility and earlier tested cache version: `a2aadeffcbbd85406df5dd6b057794d2e1574a62`, `0cb587c14015d24c1724f72d0b086f27badeb3e5`.
- Legacy missing-ID selection/backfill coverage and final tested cache head: `2eeea1c803f9211d8e26413f5586181e9f9bfe90`, `974b71e0c4762c994d1b61e9454e599f4336a185`, `2b3040112e28e91dfb2c08530504b14dd60b6ec5`, `598ec388251696dd79a3951e97ae6119e782803f`.

### Validation

- GitHub Actions **Tactical skill AI checks** run [#51995619858](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/51995619858) on final tested code head `598ec388251696dd79a3951e97ae6119e782803f`: **success**.
- Configured Node regression suite: **332 passed, 0 failed**.
- JavaScript syntax checks passed for `rival-runner.js`, `rival-worker.js`, and embedded `index.html` and `dev.html` scripts.
- No save-format version change or destructive migration.

### Remaining work

- None for this integration. The Pages build is tracked separately from the passing code/test workflow.

---

Chronological record of work actually performed. Add an entry when work is completed; do not backfill unverified work from memory.

## 2026-12-26 — Connect Vassal intelligence AI, prisoner interrogation, and Knowledge-based report depth

**Status:** Implemented and CI-verified.  
**Pre-code baseline:** `87e34b9abb98191d5f4b1015050f8e5967bb1875`.  
**Pre-code requirements commit:** `918d9ccb2c6262cf3bb02d8af3e0924693bca1ee`.

### Behavior implemented

- Preserved Scouting, Infiltration, and Informant. Spy/Investigation/Investigate normalize to Scouting; no duplicate mission types were added.
- Rival Demon Lord strategic AI now generates and executes Vassal field-intelligence actions. It chooses a legal Vassal, existing method, real target snapshot, duration, AP/Zenny costs, and purchases missing rations through the existing supply system when affordable.
- The same existing operation/report pipeline runs for player and rival Demon Lords. Rival cohort turns advance the simulation clock, process due operations, return Vassals, and persist report/dossier, prisoner, and ration state in the unified record.
- Added target-specific compact knowledge/fact snapshots for countries, parties, guilds, dungeons, and the wider world. The full global registry is not copied into every Demon Lord save.
- Field report Knowledge contest: observer rank is the rounded average of Vassal and Demon Lord Knowledge; subtract target Knowledge. Report depth is `clamp(1 + advantage + floor(durationDays / 5), 1, 5)`. Confidence is `clamp(50 + advantage * 7 + floor(durationDays / 2), 20, 95)`.
- Added one-time prisoner interrogation at 20% of maximum per-turn AP (minimum 1). It compares Demon Lord Knowledge directly against captive Knowledge, creates a persistent report/dossier, and does not reduce Will or change prisoner status.
- The Intel Broker playstyle now prefers prisoner interrogation as well as field operations.
- Intelligence-market buying/selling and diplomatic intelligence deals remain deferred; Informant remains a Vassal field-operation method, not an intel trade treaty.

### Files changed

- `engine.js` — method aliases, Knowledge-vs-Knowledge calculations, target-rank resolution, fact-depth gating, Vassal AI operation candidates/execution, prisoner interrogation, and rival simulation state hydration.
- `demon-lord-simulation.js` — cohort turn-window context, persistent prisoner defaults, Intel Broker interrogation preference.
- `rival-runner.js` — transient target-snapshot integration, cohort-time advancement, timed operation completion, Vassal return, and persistence of reports, prisoners, and rations.
- `index.html` — compact shared-world target snapshot construction.
- `rival-worker.js` — passes target snapshots to the background worker runner.
- `tests/intelligence-system.test.cjs` — rank contests, target knowledge suppression, interrogation, AI dispatch choices/costs, and save/load persistence.
- `tests/demon-lord-simulation.test.cjs` — cohort global-turn context regression.
- `dev.html` and worker/index script references — cache-busting version updates.
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and `IMPLEMENTATION_SPEC.md` — documented confirmed behavior and implementation results.

### Key commits

- Requirements-first: `918d9ccb2c6262cf3bb02d8af3e0924693bca1ee`.
- Engine integration: `4695fbb2475c32c25b536e128e1293126d5761b4`.
- Timed cohort processing and persistence: `0491cedc70a04db1b1b4910ae5d59cc81dbd5189`, `689daaa8376bef08879e16bb0af450ff03ba89b7`, `aa3fd9f10ea2c39c662e58d0859d7f11d80a943f`, `9556e2a4a5f58cf808fc2c113ad075fd36585790`.
- Shared target snapshots: `1e5ccae70c3b4a22051a5d3fdfe95f2779831f55`, `4adecf79f0d03ad98e9a8674ca899d3100a01888`.
- Regression tests and report-lookup correction: `8d724e36c11ca0078ab0420f2cc3cfae2d76402a`, `cae323a49828fdf03ba0d4d1e60bf12394ebecb7`, `7216b67da5d7acf51721962f80bf569ab6acf654`, `fe325527d9df94d2827850f5350d45ddec8b9ae6`.
- Final integration documentation: `f42e83fc9a69a72d0253c200f724a73458ad8439`, `07c41b2452f5da18f47c44375b5fac72280d62fb`, `c15ada22877deff57e80d64ff01203739cf903df`.

### Validation

- GitHub Actions **Tactical skill AI checks** run `51994772057`: **success**, **325 passed, 0 failed**.
- JavaScript and embedded HTML script syntax checks passed.
- GitHub Pages build/deployment run `51994771514`: **success**.
- No save-format version change or destructive migration.

### Remaining work

- None for the confirmed Vassal field-intelligence AI, prisoner interrogation, and Knowledge-based report-depth scope. Intelligence trading and diplomatic intel deals remain future work.

## 2026-12-26 — Move first character active skill to level 1 and first passive to level 10

**Status:** Implemented and CI-verified.  
**Pre-code baseline:** `e5bb8641aa8bfdb8e3cf052bd487a96e920e1aee`.  
**Pre-code requirements commit:** `2b55c2441fb2b63b5dbfa054bf491c91c40c5ad7`.

### Behavior implemented

- Human character class progressions now grant the first active skill at class level 1 and the first passive at class level 10.
- S-rank classes use the same opening unlock schedule. Their later passive milestones at 50 and 55, later active milestones at 20/30/40 and 60/70/80/90, and level-100 ultimate remain unchanged.
- Non-S-rank specialization now grants the new class's first active skill immediately at new-class level 1. Its first passive unlocks at new-class level 10 (character level 60).
- Previously earned skills remain available. On existing saves, a previously unlocked active or passive for the current class satisfies that kind's first-slot milestone, preventing an extra first skill from being granted after the update.
- No changes to creature skill pools, Veterancy replacements, experience, combat execution, class selection, later milestones, or save format.

### Files changed

- `skill-system.js` — revised ordinary/S-rank milestones, specialization reward, and legacy first-skill duplicate protection.
- `tests/class-skill-retention.test.cjs` — added tests for level-1 active/level-10 passive, S-rank milestone continuity, specialization, and legacy-save duplicate prevention.
- `SYSTEMS.md` — updated both class-skill progression descriptions.
- `DESIGN_DECISIONS.md` — recorded the durable unlock schedule and save-continuity rule.
- `IMPLEMENTATION_SPEC.md` — recorded the exact requirements before source changes and the completed verification.

### Commits

- Pre-code requirements: `2b55c2441fb2b63b5dbfa054bf491c91c40c5ad7`.
- Skill progression implementation: `bcac36f0da92485251bbd31a881c875087890810`.
- Regression tests: `ddaa6600b2aac06801e6587cad9191037a126ee6`.
- System documentation: `4a97a4b4691b4d881394264c9a540c589b7673de`.
- Design decision: `bcf0c56a3c55777bf72ff63421b7dcee078ff130`.

### Validation

- GitHub Actions **Tactical skill AI checks** run `51923866668` on commit `bcf0c56a3c55777bf72ff63421b7dcee078ff130`: **success**.
- Configured Node regression suite: **319 passed, 0 failed**.
- JavaScript syntax checks passed, including the embedded `dev.html` script.
- No save-format change, migration, or destructive persistence update.

### Remaining work

- None for the confirmed character class-skill unlock change.

## 2026-12-25 — Establish repository-backed development records

**Status:** Documentation changes committed  
**Task:** Add the project implementation specification, implementation log, and durable design/development decisions.

### Baseline inspected

- Repository: `nordbot-ship-it/War-of-the-three-factions-gpt`
- Branch: `main`
- Latest verified `main` commit before these documentation changes: `f84d2bcdae72e83be7a81091068f52e322e809ac`
- Read the root `README.txt`, `SYSTEMS.md`, and `ITEM_CATALOG.md` to understand existing repository documentation and system boundaries.
- Inspected the recursive root tree. The three new documentation files did not already exist at the repository root.

### Files changed

- `IMPLEMENTATION_SPEC.md` — added the active-task specification, acceptance criteria, evidence labels, and explicit blocker for the unrecovered final instruction in Diplomacy System Design (4).
- `DESIGN_DECISIONS.md` — added confirmed development rules, source-of-truth hierarchy, save compatibility constraints, and documentation responsibilities.
- `IMPLEMENTATION_LOG.md` — added this record and the process for future entries.

### Commits

- `IMPLEMENTATION_SPEC.md`: `60f941d938d3c610fa727a8603b414b408f299a7`
- `DESIGN_DECISIONS.md`: `d71c5f073fbfd6c47804122a53e3a871f63aa8bf`
- This log was added in its own subsequent commit; see the repository commit history for its commit SHA.

### Validation

- Confirmed the files were absent from the initial root tree before creation.
- Confirmed each create-file operation returned a commit SHA.
- No gameplay source files or save data were changed.
- No gameplay tests were run because this change only adds Markdown documentation. No gameplay-test success is claimed.

### Remaining work and blockers

- The detailed final user message in Diplomacy System Design (4), reportedly sent after the PR 35 discussion, is not available in the recoverable context of this conversation. The precise requested dungeon-artwork changes, tile removals, and trap mechanics are therefore **not specified here**. Do not infer them from other chats or summaries, and do not implement dependent gameplay changes until the actual requirements are recovered or resupplied.
- For the next gameplay task, update `IMPLEMENTATION_SPEC.md` from the user's explicit current instructions before modifying code.

## Future entry template

### YYYY-MM-DD — [Task name]

**Status:** [in progress / blocked / complete]  
**Baseline commit:** [full main SHA]

**Requirements source:** [current conversation/message or user-confirmed repository source]

**Files changed:**
- [path] — [actual change]

**Validation:**
- [command/test] — [actual result]
- [unrun checks] — [state why]

**Commits:**
- [purpose] — [full SHA]

**Remaining work/blockers:**
- [verified outstanding item]

## 2026-12-25 — Enforce specification-first implementation workflow

**Status:** Process rule documented and committed  
**User instruction:** Update the task record first, before starting code work, so implementation requirements remain available if conversation messages are lost.

### Required order now recorded

1. Inspect latest `main` and the existing documentation.
2. Extract exact requirements from the current conversation; do not substitute other-chat context or summaries.
3. Update `IMPLEMENTATION_SPEC.md` with requirements, constraints, acceptance criteria, files, tests, save impact, and blockers.
4. Commit the specification and verify it was saved on GitHub.
5. Only then begin source-code/gameplay-code edits.
6. Update this log as implementation proceeds.

If requirements cannot be recovered, the specification must mark the task **BLOCKED** and code depending on those requirements must not begin.

### Documentation commits

- `DESIGN_DECISIONS.md` — added the mandatory pre-code documentation gate: `fb0df4250f7e2762c16ec8f69d75c7a79edf35a7`.
- `IMPLEMENTATION_SPEC.md` — added the mandatory pre-code gate and required sequence: `43e881221468e84760e7ee13652d31d64a8999cb`.
- `IMPLEMENTATION_LOG.md` — this entry records the process change.

### Validation

- Both rule updates were committed to `main` before any source-code edits.
- No source/gameplay files or save data were changed.
- No gameplay tests were run because this was documentation-only work.
- Final read-back verification is recorded after the log commit.

## 2026-12-25 — Specify dungeon trap detection and disarming

**Status:** Requirements recorded and verified; gameplay implementation not started.  
**Requirements source:** The user's explicit trap-mechanics message in the current conversation.  
**Baseline inspected:** `main` at `f1f9df54cc8f8c6d35ad195f19db88da1ec85baa`.

### Specification-first work completed

- Updated `IMPLEMENTATION_SPEC.md` with the user's 10% per-turn adjacent detection chance, higher chance for sneaky classes/types and higher ranks, exceptional S-rank detection, party movement stop/disarm priority, two-combat-turn disarm costing all BP on both turns, per-character/per-monster evasion checks, 33% maximum-HP damage on failed checks, trap reuse, and post-trigger party knowledge.
- Inspected `engine.js`, `SYSTEMS.md`, the monster/class catalogue loaders and data, existing monster-stack tests, and the CI Node test command.
- Recorded actual repository integration points and planned source/test/documentation files in `IMPLEMENTATION_SPEC.md`.
- Confirmed the current engine's trap resolution is an objective-level chance that damages only the moving invader for 15% max HP and marks the trap attempted for that party; it is not the requested detection/disarming system.
- Confirmed `combatAttributes(unit).evasion` already provides a per-unit evasion percentage, and `normalizeUnitStack` represents monster count with per-creature `unitMaxHp` plus aggregate stack HP.
- Identified unresolved balance choices (exact numeric rank and sneaky-type detection bonuses) without inventing values.

### Specification commits and verification

- Initial trap mechanics specification: `30a9205fc0de88c2e8948980a42b96b473a7e9da`.
- Added verified repository paths and test plan: `46bcbf1d02403f9ce8a62b331bc137cc771d1106`.
- Read `IMPLEMENTATION_SPEC.md` back from GitHub after the second commit and verified the task, core trap behavior, evasion source, acceptance criteria, and planned test path.

### Validation and files

- Documentation only; no gameplay source, save data, or test files were changed.
- No gameplay tests were run because no gameplay code has been edited.
- Exact class/rank detection modifier values and any needed party-memory persistence details remain open in the specification; do not fill these with arbitrary guesses.

### Next step

- Continue repository inspection and resolve the explicitly marked implementation details. Any further change to requirements, source files, or acceptance criteria must be recorded in the specification before dependent code edits.

## 2026-12-25 — Confirm trap-detection rank chances

**Status:** User balance correction recorded and verified; gameplay implementation not started.  
**Source:** Explicit user correction in the current conversation.

### Confirmed values

- B rank: 65% detection chance.
- A rank: 75% detection chance.
- S rank: 90% detection chance.
- The separate 10% base chance for every character remains in effect.

### Explicitly not approved

- The assistant's earlier proposed values for F, E, D, C, S+, SS, SSR, and SSS are not approved and were not carried forward as requirements.
- The assistant's proposed +10 percentage-point sneaky bonus is not approved. Rogues and Imps remain user-specified examples of sneaky types, but the exact bonus amount is unresolved.

### Commit and verification

- Specification update commit: `f0e1200d3faf69f8f023a9914757994df10b0bb0`.
- Read `IMPLEMENTATION_SPEC.md` back from GitHub after committing and verified B = 65%, A = 75%, S = 90%, and the explicit rejection of the assistant's other unapproved proposed values.
- No gameplay source code or save data was changed; no gameplay tests were run.


## 2026-12-25 — Specify dungeon tile atlas, room catalog, and terrain-driven themes

**Status:** Requirements recorded and verified; source/gameplay implementation not started.  
**Baseline inspected:** `main` at `20f8c309afb8b10c8d59641bb9d53aa34562b027`.  
**Requirements source:** The user's current tile/room/art request and explicit correction adding Wall.

### Specification work completed

- Recorded the 18 approved icon/tile mappings, including the corrected Wall entry.
- Recorded the six 1 AP / 1 DP rooms: Breeding Chamber, Vault/Treasury, Barracks, Armory, Prison Cells, and Monster Den. Existing Prison Cell and Monster Den costs are to be changed to 1/1.
- Recorded removal of unlisted tile templates from player placement and rival dungeon construction, while preserving existing supported gameplay systems where possible.
- Recorded the 15 uploaded `*_all_tiles.webp` assets, the atlas's 18 icon columns, and eight art variants per icon.
- Documented the current mismatch: `dev.html` still references the legacy 12-column / 3-variant atlases and a manual floor tileset selector; `index.html` does not yet pass the start territory's terrain into dungeon initialization.
- Recorded the explicit terrain/theme mappings present in the user's pasted excerpt and marked the truncated/unspecified terrain mappings as unresolved rather than inventing them.
- Preserved the previous trap-detection task as a separate deferred specification; no trap balance or gameplay rules were changed by this tile-art task.

### Specification commits and read-back

- Initial documentation commit that deferred the previous trap task heading: `0adb71e128d3e247b1bbab112ac6b6806d5f5525`.
- Complete tile/catalog specification commit: `3a09b7dde8d7a290d2b0c67ada9ea8a92487946c`.
- Read `IMPLEMENTATION_SPEC.md` back from GitHub after the complete commit and verified the active tile task, Wall mapping, six room costs, eight variants, atlas filenames, terrain mapping gaps, and deferred trap task.

### Validation and files

- Documentation only: `IMPLEMENTATION_SPEC.md` changed. No gameplay source files, assets, saves, or tests were changed.
- No gameplay tests were run because implementation has not started.
- The uploaded atlas images were visually inspected; the 18 column labels and eight numbered variants are present.
- Terrain-to-theme choices for `tundra`, `mesa`, `lakeland`, `riverland`, `coastland`, and `ocean` remain unresolved in the recovered mapping excerpt. These are explicitly marked in the spec.

### Next step

- Resolve or implement the explicitly listed mapping gaps without silently selecting unrelated atlases. Then inspect the latest source locations immediately before editing and begin incremental code/test changes. The source-code gate is satisfied only for the complete spec commit above.


## 2026-12-25 — Implement dungeon tile catalog and terrain atlas rendering

**Status:** Core implementation committed and CI-verified; terrain mappings remain partial.  
**Initial task baseline:** `20f8c309afb8b10c8d59641bb9d53aa34562b027`.  
**Latest code/test baseline at validation:** `66f7700dd4d2df13995ef21ff402096d9154e1fb`.

### Files changed

- `engine.js`
  - Replaced the active room catalog with the supported placeable templates.
  - Added Breeding Chamber, Vault / Treasury, Barracks, Armory, Prison Cells, and Monster Den at 1 AP / 1 DP each.
  - Preserved Prison Cells' eight-prisoner capacity.
  - Added terrain-to-theme option data and a deterministic per-dungeon theme choice from the world seed.
  - Passed/stored the starting territory terrain in the engine state.
  - Added random art-variant values 0–7 to generated floor cells, placed rooms, newly added floors, and moved Entrance/Core cells.
  - Updated rival dungeon construction and room/loot scoring to use the retained room catalog; added Vault to loot discovery/navigation.
  - No save-format version or migration change.
- `index.html` — passes the selected territory's terrain into dungeon initialization.
- `dev.html` — renders from the new `*_all_tiles.webp` assets using all 18 icon columns and eight visual rows; removed the manual floor tileset selector. Unknown terrain displays an explicit unmapped message rather than using an unrelated atlas.
- `tests/dungeon-tiles.test.cjs` — added catalog, costs, supported terrain groups, variant generation/movement, and legacy-save fallback tests.
- `.github/workflows/tactical-skill-ai.yml` — added the new dungeon tile test to the configured Node test suite.
- `SYSTEMS.md` — documents the active catalog, tile costs, terrain themes, variant persistence, and mapping gaps.
- `IMPLEMENTATION_SPEC.md` — updated progress, verified commit list, and CI status.

### Commits

- `engine.js` room catalog / terrain helper / art variants / rival room changes — `b46271350f950d47304ca5a370e6d4cc9e238704`.
- `engine.js` marker-move art randomization — `4a65e30efd65cd449931ff3690dd1f7d1e93cf25`.
- `dev.html` atlas renderer and automatic theme display — `5130da1e8d4fce56dc3f6c4c5f2f10833606fae0`.
- `index.html` starting-terrain handoff — `ce6ad8c9b2bf60b61bba8d4f8d19056dd9da18e4`.
- `tests/dungeon-tiles.test.cjs` — `5ef6d2002cb9b9de38a64bd51d8fd9d77c86b0f4`.
- `.github/workflows/tactical-skill-ai.yml` — `e27c26a1fd6023f4e0688d1c9485ca0e5f318eb1`.
- `tests/dungeon-tiles.test.cjs` legacy-save terrain omission correction — `66f7700dd4d2df13995ef21ff402096d9154e1fb`.
- `IMPLEMENTATION_SPEC.md` progress/readback record — `98b390ed38b4cec13aa43cac538d482ba5711d79`.
- `SYSTEMS.md` dungeon tile system documentation — `5ef424d8d84b4fd5fa65fc92dc0b77fed9aa7b0d`.

### Validation

- GitHub Actions run **#898** for commit `66f7700dd4d2df13995ef21ff402096d9154e1fb` — **success**.
  - `node --check` and the inline JavaScript syntax check in `index.html` — passed.
  - Inline JavaScript syntax check in `dev.html` — passed.
  - Configured Node test suite, including `tests/dungeon-tiles.test.cjs` — passed.
- Read back the updated specification and system documentation from GitHub and verified the Wall mapping, 18 atlas columns, six room costs, eight variants, and unresolved terrain mappings.
- Verified the active `ROOM_CATALOG` contains 15 placeable templates; base empty space and Entrance/Core remain floor cell types/markers.
- Verified the save format remains at its existing version; optional art variants are additive and old saves without them remain loadable/renderable.

### Remaining work

- The recovered terrain-to-theme excerpt does not specify Tundra, Mesa, Lakeland, Riverland, Coastland, or Ocean. These remain deliberately unmapped; provide the missing terrain/theme groups before claiming complete automatic tileset coverage.
- The previous trap detection/disarming implementation remains deferred and unchanged.


## 2026-12-25 — Complete terrain-driven dungeon atlas choices

**Status:** Implemented and CI-verified for all atlas assets present in the repository. Dedicated Hills atlas remains unavailable.
**Initial baseline:** `0d59538fd9ace421020586c358c8aa2829b35092`.
**Specification-first gate:** Requirements committed and read back before source edits in `37849b8d2872e04cfcf15990190deb442e3a50b9`.

### Files changed
- `engine.js`
  - Plains now allows Forest, Abandoned Castle, Destroyed Village, Factory, and Riverland; Forest intentionally remains limited to its original four.
  - Desert now allows Castle, Factory, Village, and Desert; Mines removed.
  - Mountains now additionally allows Mountain.
  - Hills retains the available Mines, Vampiric Estate, and Abandoned Castle choices; a separate Hills atlas is unavailable and was not replaced by Mountain.
  - Volcano additionally allows Vampiric Estate.
  - Arcane Rift now allows Snowfield, Arcane Rift, and Castle; Village and Mines removed.
  - Added Tundra → Snow; Mesa → Mesa/Castle; Lakeland → Lakeland/Town; Riverland → Riverland/Castle/Town; Coastland → Coastline/Town.
  - Ocean has no entry and therefore cannot resolve to a dungeon atlas.
  - Preserved deterministic world-seed selection and one atlas choice shared across floors.
- `tests/dungeon-tiles.test.cjs`
  - Added a complete matrix test for all playable terrain mappings and all deterministic options.
  - Checks that every selectable option has its corresponding atlas image.
  - Checks Plains-only Riverland, Desert and Arcane Rift removals, Volcano/Vampiric Estate, Ocean exclusion, and unknown-terrain safety.
- `dev.html`
  - Added a clear UI notice explaining that a dedicated Hills atlas has not been uploaded and which existing valid choices remain available.
- `SYSTEMS.md`
  - Replaced the old incomplete terrain table with the updated mappings and explicit Ocean/Hills limitations.
- `IMPLEMENTATION_SPEC.md`
  - Recorded the follow-up requirements, repository verification, implementation commits, and CI results.

### Commits
- Specification-first requirements: `37849b8d2872e04cfcf15990190deb442e3a50b9`.
- Engine mappings: `68f359b51250270307a513c9d3e195baf9f2adc0`.
- Terrain tests: `747dc5769a366a34bc8148885c3bb8bcd141c4ec`.
- Hills UI notice: `9c0adbc24565f8758319aa337fc48d7e0ca822fb`.
- System documentation: `8118735735090f065df2bf5b1fa700772c788a8f`.

### Validation
- GitHub Actions run `51915343200` on commit `8118735735090f065df2bf5b1fa700772c788a8f`: **success**.
- Engine syntax check: passed.
- Embedded `index.html` syntax check: passed.
- Embedded `dev.html` syntax check: passed.
- Configured Node regression suite, including `tests/dungeon-tiles.test.cjs`: passed.
- Repository-wide recursive tree check found no Hills-named asset; no save-format change or migration was made.

### Remaining work
- Add `assets/dungeon/hills_all_tiles.webp` when the dedicated Hills tileset is available, then add it as the fourth Hills selection and extend the atlas-existence test.


## 2026-12-25 — Integrate Veterancy and stat investment into world auto-battle power

**Status:** Implemented and CI-verified.  
**Initial verified baseline:** `0460912f2ae671e68f1f29c8b1bc90f91e218a67`.  
**Final integration commit:** `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`.

### Files changed

- `engine.js`
  - Added the existing logarithmic star-based Veterancy percentage to world auto-battle power for participating Vassals and Demon Lords only. Ordinary stacks/adventurers remain at multiplier 1 for this component.
  - Added a separate world-only stat factor derived from actual stat ranks and partial SP values across Body, Power, Magic, Mana and Knowledge. Each attribute is normalized relative to the member's overall-rank stat component; attributes with no actual data are omitted, and no-data members remain neutral.
  - The world calculation reads `statInvestment` and `statProgress` as alternative/mirrored partial values, using the larger valid value if legacy fields conflict. This includes unspent remainder after a stat-rank advancement.
  - Added the stat and Veterancy inputs to the auditable battle report power breakdown.
  - Preserved normal tactical stat handling by keeping the aggregation local to world power rather than changing the shared tactical helper.
  - Added Vassal proxy/persistent-profile Veterancy data continuity through creation, load, world battle XP application and roster persistence.
- `tests/world-autoresolve.test.cjs`
  - Added checks for Vassal/Demon Lord Veterancy percentage, no ordinary-unit Vet multiplier, rank and partial SP scaling, absent/stale progress fields, and different power for equivalent level-5 and level-10 five-Slime stacks.
- `tests/vassal-stack.test.cjs`
  - Added Vassal record/proxy save-load and one-time battle XP synchronization coverage.
- `SYSTEMS.md`
  - Documented the strategic power components and explicit tactical-simulation exclusions.
- `IMPLEMENTATION_SPEC.md`
  - Added the task requirements before source changes and recorded the completed implementation and validation.
- `DESIGN_DECISIONS.md`
  - Recorded the durable strategic-vs-tactical boundary and stat investment rule.

### Key commits

- Specification-first task requirements: `3cd85577698ff5cb6b6c96d08407a8d5f67be924`.
- Engine integration: `dfa3e3e6cd87264bf6b9832958bb6b2c73535c86`.
- World autoresolve tests: `f85a76206d3bfbf130eb41f7f2f72b76a993f771`.
- Vassal test and fixture correction: `c69c5a1ce0647e746ae179999d148cca3a6a1046`, `7a8783f4127f63e83e989094797326d758517149`.
- Stat-progress test: `e92dd3d8feb725d173dbfc56968d9dd037e0f7d6`.
- Final stat aggregation isolation: `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`.

### Validation

- GitHub Actions run **#922** for final integration commit `ee1e64df48a986dfb0d8bc64a2b87d3b263b6b75`: **success**.
- JavaScript syntax checks: passed.
- Configured regression suite: **290 passed, 0 failed**.
- Existing no-flat-attribute Veterancy regression remained passing.
- No save-format version change, migration or destructive save rewrite.

### Remaining work

- None for the confirmed scope of this task. Fine-tuning the percentage curve or per-attribute power impact is a later balance decision and was not changed here.


## 2026-12-26 — Apply world Veterancy power to all combatants with earned stars

**Status:** Implemented and CI-verified.  
**Baseline:** `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`.  
**Final engine commit:** `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`.

### Files changed

- `engine.js`
  - Removed the category gate that previously limited the world Veterancy power multiplier to Vassals and Demon Lords.
  - All member categories now use earned stars from the same canonical record/mirror fields and the same existing logarithmic curve.
  - `veterancyEligible` now reports whether earned stars are present; zero stars remain exactly neutral.
  - No Veterancy tracking or persistence redesign was needed. Ordinary creature stacks were already initialized and awarded world-battle XP through the shared root/fragment record implementation.
- `tests/world-autoresolve.test.cjs`
  - Verifies equal multipliers for ordinary monster stacks, regular units, adventurers, Vassals and Demon Lords with equal stars.
  - Verifies zero-star records do not grant power.
  - Verifies ordinary stack roots and fragments gain/share Veterancy through repeated world autoresolved battles.
- `SYSTEMS.md` — documents universal earned-star applicability.
- `DESIGN_DECISIONS.md` — replaces the previous category restriction with the confirmed universal rule.
- `IMPLEMENTATION_SPEC.md` — records this follow-up, inspection findings, acceptance criteria and validation.

### Key commits

- Specification-first requirements: `f2c6684eb33f2f790e168c90f2042abebc8fc732`.
- Engine change: `9265bd9a5891c6c1858ffbf0af8f2c9d6858fcff`.
- Regression tests: `760472b11a3e866a7918875ecaf14130de21c2ac`.
- System rules: `3c3b6de253750312fba86b170f67f581a7e6ff1a`.
- Durable design decision: `2764f6dbbf444470263a4e2cb304c05488104926`.

### Validation

- GitHub Actions run **#937** for the universal Veterancy test commit: **success** (rerun).
- Syntax checks passed.
- Configured Node regression suite: **291 passed, 0 failed**.
- No save-format change, migration or destructive persistence modification.

### Remaining work

- None for the confirmed universal Veterancy world-power scope.

## 2026-12-26 — Implement dungeon trap detection, disarming, and triggering

**Status:** Implemented and regression-verified.  
**Pre-code baseline:** `fecfd85002c824cf400f0ab3c0ddebbe6739a92a`.  
**Final trap-mechanics engine commit:** `900ff53a50390d686241780c897c0f13b6baf96b`.  
**Dedicated trap-suite commit:** `ddada2eb7ab69e37f0e7b1d1cd956b50ca0dab2b`.

### Implemented behavior

- Added the rank detection progression F 10%, E 20%, D 30%, C 45%, B 65%, A 75%, S 90%, S+ 93%, SS 95%, SSR 97%, and SSS 99%.
- Added one strongest applicable stealth modifier: +15 percentage points for stealth-specialist classes/roles or stealthy creature identities/skills/catalogue profiles; +10 for Scout/Ranger/Pathfinder when no specialist modifier applies; final chance capped at 99%.
- Detection evaluates only active, unknown traps that are orthogonally adjacent. Each living person or creature rolls independently, including each living member represented by a multi-creature stack. Repeated checks for the same member/trap pair are suppressed within one turn.
- Integrated detection, known-trap blocking, and triggering with out-of-combat dungeon movement, combat movement, NPC adventurer party movement, and world-turn awareness. Removed the previous objective-wide trap activation/damage roll from the combat room-discovery hook.
- Triggering uses each individual's existing evasion. Every failed roll applies 33% of that individual's current maximum HP, rounded up. Monster stacks preserve individual HP so a nonlethal hit to every creature does not incorrectly reduce the stack count; split and merge operations retain those HP values.
- Trap triggering leaves the trap active and stores knowledge only in the discovering party's record. Invading parties have separate party-ID records and persistent party memory; the defending side has its own dungeon knowledge.
- Added two-turn disarming: the chosen character spends all available BP on the first turn and all BP again on the following turn. Completion converts the trap into a normal corridor with matching orientation.
- Added a defender-facing Disarm combat panel and automatic two-turn disarming behavior for invading parties that know an adjacent trap.
- Preserved the existing Rogue Spy reconnaissance hand-back path so trap observations still enter party `knownTraps` and `sharedIntel`, even when the trap location was already recorded by detection or triggering.

### Files changed

- `engine.js` — detection, stealth classification, lazy checks, individual HP state, movement integration, party knowledge, triggering, disarming, and public API hooks.
- `dev.html` — combat Disarm action, actor selection, BP/two-turn explanation, and event handler.
- `tests/dungeon-traps.test.cjs` — rank and stealth chances, strongest-bonus priority, lazy checks, independent per-creature rolls, trigger damage, trap persistence, party isolation, disarming, world movement, and split/merge HP continuity.
- `.github/workflows/tactical-skill-ai.yml` — includes the dedicated trap suite in the Node regression run.
- `SYSTEMS.md` — documents the mechanics and final balance table.
- `IMPLEMENTATION_SPEC.md` — updated from the pre-code specification to the implemented integration record.

### Key commits

- Pre-code task requirements: `1b3b18ec7df9eeb8cf2f245899e7766c41128520`.
- Shared detection/trigger helpers: `914705d35f363b8ef7f7004ae7ccbef57184c06b`.
- World movement integration: `86360866786930ca44042bd081bf833018bdc5be`.
- Two-turn disarming and combat awareness: `853b5f8ec3244a09496540f332d359384a5656c1`.
- Combat AI movement/trigger integration: `4431bdac4c91dd7fc1c26fb7e44709ba81531754`.
- Defender combat movement and API exposure: `0bfe740b762142f99ef0b80146f7f8ea3e96bec0`.
- Persistent trap memory and world/split integration: `34c0790a04d8cd5029a10e5d4ec91a79f744e8cd`, `e6dbf5ddf1bc82d0fd562d1c9691827b770c8a95`.
- Combat Disarm UI: `17c7200a5868d2bd60efffa6101e41757f6e6a31`.
- Individual stack HP and split/merge consistency: `17d0ca09ba7db8e1a318e1171024747dca0054a8`.
- Spy intelligence compatibility: `f9486d5b31f6c93954bd8942c0ebe9d801cc5fab`.
- Dedicated trap tests and final stack split/merge cases: `367f08ea71928fdde5119c2720b600a00e41874e`, `ddada2eb7ab69e37f0e7b1d1cd956b50ca0dab2b`.
- CI workflow inclusion: `bd3e39986c109ac68b16dbe1b1826315528ac527`.
- Final systems documentation: `3d28b6aa1bd761d0b46ff54140ce11fea5f3614b`.
- Completed implementation specification: `6c5856bf93877404a45250ce1b9c76a66c53fe14`.

### Validation

- GitHub Actions **Tactical skill AI checks** run `51919894107`, on trap-suite commit `ddada2eb7ab69e37f0e7b1d1cd956b50ca0dab2b`: **success**.
- Configured Node regression suite: **301 passed, 0 failed**.
- JavaScript syntax check: passed.
- Embedded `dev.html` script syntax check: passed.
- A GitHub Pages build including the updated Disarm UI completed successfully on commit `367f08ea71928fdde5119c2720b600a00e41874e`.
- Existing Spy reconnaissance regression is passing after preserving shared-intelligence records when the same trap is already known.
- No save-format version change, migration, or destructive save rewrite.

### Remaining work

- None for the confirmed trap detection/disarming/triggering scope. Detection percentages and stealth categories are explicit implementation balance choices and can be rebalanced later without changing the party-isolation or independent-roll rules.



## 2026-12-26 — Award weighted kills and ordinary XP from calculated world battles

**Status:** Implemented and CI-verified.  
**Pre-code specification commit:** `be3060ee3d7d97810dfd7e0ef9c45f03374e1a76`.  
**Verified specification readback blob:** `652a8a33983240694fac2952bc3fc0eadc808a8e`.

### Behavior implemented

- Preserved each member's actual world-battle unit-count casualties so kill XP is based on the defeated individual target profile and the number of units lost.
- Added weighted survivor allocation using the existing pre-battle `unitPower()` results. The Demon Lord receives an initial 60% reserve where other survivors exist; remaining shares use combat power with 2× Vassal weight. If no Lord survives, non-Lords share the whole pool.
- Uses largest-remainder integer kill apportionment and proportional fractional XP allocation. Both sides receive credit for enemy losses they caused, regardless of which side won; dead members are excluded.
- Calls `recordVeterancyEvent(...,"kill",...)` once per awarded kill and calls the existing `grantCharacterXP()` once per progression owner. This reuses ordinary level-ups, SP, automatic investment, evolution and class progression.
- Aggregates XP for split fragments under one stack progression owner and mirrors resulting progression fields across the root/fragments.
- Persists ordinary progression fields through the world-roster copy paths for the player/Demon Lord, Vassals and proxies, units, and named adventurers. Expanded copied creature evolution/skill/profile fields so evolution changes survive roster write-back.
- Adds compact `progressionAwards` accounting to the battle report.

### Files changed

- `engine.js` — core casualty capture, allocation, kill Veterancy/XP award, progression synchronization and battle report.
- `tests/world-autoresolve.test.cjs` — weighted Lord/Vassal/ordinary allocation, both-side surviving credit, creature evolution/shared stack persistence, named-adventurer class-skill progression.
- `SYSTEMS.md` — calculated battle rewards and normal progression integration.
- `DESIGN_DECISIONS.md` — durable strategic casualty-credit and progression boundary.
- `IMPLEMENTATION_SPEC.md` — exact requirements, implementation notes and acceptance criteria.

### Key implementation commits

- Initial engine integration: `69e6a6ffbc82a5222dc73e6561998b6753eb81b4`.
- Expanded evolution/profile progression persistence: `5af3b379c6acae1ce93d744e035293f91babd568`.
- Initial regression tests: `2f1d8fb8bdf63cfc9d86a6375d6a4803954590d6`.
- Stronger Demon Lord and creature eligibility test fixtures: `436d147f0f6b4811dd02358cd0ce0c08fd0fdf72`.

### Validation

- GitHub Actions **Tactical skill AI checks** run **#966**, attempt **2**, on final feature/test commit `f8a3b98157d68788276bca9de56c9224f51efdce`: **success**.
- Configured Node regression suite: **306 passed, 0 failed**. All five new world-autoresolve reward/progression tests passed.
- The first attempt of run #966 had one unrelated/flaky existing tactical-AI test failure (`Uncaring Slimes prefer Devour and do not spend turns on support skills`); rerunning the exact job passed the full suite.
- A GitHub Pages build on the same feature/test commit completed successfully.
- No save schema/version change or migration was introduced.

### Remaining work

- None for the confirmed calculated world-battle kill/XP allocation and persistence scope. The 60% Demon Lord reserve and 2× Vassal weight are initial tunable balance values.


## 2026-12-26 — Add passive Demon Lord kill XP and full trap-owner kill XP

**Status:** Implemented and CI-verified.  
**Pre-code specification commit:** `99138ea1ba795f53899038bb6599755983487202`.  
**Verified specification readback blob:** `56aed279519d6cedea8c3f65486ca6a523a9c9c6`.

### Behavior implemented

- Calculated battles award the absent Demon Lord a passive XP royalty on each kill credited to his own persistent unit or Vassal: 2% of the existing per-victim `calculateKillXP()` value for explicitly Lord-owned territory, otherwise 1%.
- The passive XP is additive. It does not reduce the surviving combatant's XP share or Veterancy kill credit, and it never gives the Lord Veterancy.
- A Lord whose ID appears in either battle roster receives no additional 1%/2% passive payment from that battle; the existing 60% Demon Lord battle-pool allocation remains his reward.
- External named adventurers, unrelated units, and Vassals not in the Lord's persistent owner records do not generate this Lord's passive royalty.
- New trap rooms record `ownerDemonLordId`. Trap triggers count each individual death in a stack, including partial-stack kills, and grant 100% of the normal kill XP for each killed individual to the trap/dungeon owner.
- Trap-owner XP does not award Veterancy and does not run through the personal-kill 10× Demon Lord bonus. Legacy traps without an owner ID use the current dungeon owner; explicitly foreign owner IDs can be resolved through the provided owner reference rather than paying the raider's Lord.

### Files changed

- `engine.js` — territory-sensitive passive Lord XP, battle-presence suppression, owned-killer validation, trap ownership metadata, individual trap-death accounting, and owner XP awards.
- `tests/world-autoresolve.test.cjs` — home-territory 2%, outside-territory 1%, Vassal passive share, unrelated adventurer exclusion, and no extra share when the Lord participates.
- `tests/dungeon-traps.test.cjs` — full XP to trap owner, partial-stack individual kill rewards, explicit foreign owner routing, and owner ID on newly placed traps.
- `SYSTEMS.md` — documented passive royalty and trap-owner XP.
- `DESIGN_DECISIONS.md` — recorded the durable ownership and reward rules.
- `IMPLEMENTATION_SPEC.md` — marked the current task complete with verified acceptance results.

### Key commits

- Pre-code requirements specification: `99138ea1ba795f53899038bb6599755983487202`.
- Initial engine implementation: `bc40eb6ad923c8f52ea5f5ff3b6f7a880efa38ea`.
- Territory resolution correction: `23f859af92e5b73609394b4aad32d8e78fca52f3`.
- Explicit foreign territory-owner precedence correction: `996c750003affd53d9bb09b6a8924fb595fefedf`.
- Passive-royalty regressions: `0c2c073f8f413e00eb55b98dd87ed1383887135b`.
- Trap-owner regression tests: `f1517035897018f09473108488f3763c4a9dfaeb`.
- Partial-stack deterministic kill fixture: `44131f7a85b3867a3f0e10e2477cfeb322497546`.
- XP assertions using the existing kill-XP formula: `fcf2420a0730415cfad316625afcea56abb3cf41`.
- Final overkill/stack-HP fixture correction: `1429b75e7d762701f67bf58e67a3a5f424d4cc03`.
- Foreign territory-owner precedence regression: `50af3f33964193140a8a65f690ba0dc1435f02fe`.

### Validation

- GitHub Actions **Tactical skill AI checks** run **#982** on final feature/test commit `50af3f33964193140a8a65f690ba0dc1435f02fe`: **success**.
- Configured Node regression suite: **315 passed, 0 failed**. This includes the explicit foreign Demon Lord territory-owner precedence regression.
- JavaScript syntax checks and embedded `dev.html` script syntax check passed.
- GitHub Pages build **#2047** passed on the prior tested integration; a Pages build for the final territory-owner precedence commit was queued as **#2053** at log update time.
- No save-format version change, migration, or destructive save rewrite.

### Remaining work

- None for the confirmed passive Demon Lord kill share and trap-owner XP scope. Territory ownership that cannot be positively verified uses the 1% outside-territory rate, by design.



## 2026-12-26 — Add autonomous rival intelligence market/deal AI and correct physical home-defense presence

**Status:** Implemented and CI-verified.  
**Pre-code specification commit:** `6c4833ef1e846c20ec7b70c0b369115377835467`.  
**Final verified gameplay/test commit:** `d9eb9547ac48a4c8eafab64c62cf746c80c967d8`.

### Behavior implemented

- Rival Demon Lords can buy or sell target-specific intelligence from/to neighboring known countries through the existing quote/complete market pipeline. Eligibility requires genuine seller-owned reports/dossiers, an information improvement, valid currency/funds, and existing transfer validation/provenance.
- Rival AI can propose the existing Intelligence Sharing and Intelligence Supplier Agreements. Sharing uses the existing two-way Bond >=60 eligibility gate and normal acceptance pipeline. Supplier agreements use existing supplier/buyer direction, Knowledge-based weekly rates, currency wallet, initial prepayment, recurring billing, partial final period, 90-day expiry, and payment-default termination.
- Intel Broker strongly prefers market and treaty actions. Other playstyles have lower availability weights adjusted by diplomacy, greed, pragmatism, caution, deceitfulness, and the rival's own trust/Bond relationship with the neighbor.
- Rival actions use the real local neighboring countries identified from the world country-border adjacency index. They do not select from an arbitrary global top-five country list.
- Rival Demon Lord identity is distinct from the player in relationship calculations, fear, offer acceptance, proposals/responses, market ownership, transaction IDs, and intelligence report ownership. Per-Lord relationships, treaties, market activity, and acquired intelligence persist with that Lord.
- Page and Worker simulation receive compact neighbor-only country/leader/wallet/intelligence context. Country-side currency/report/dossier/transaction changes are emitted as deterministic compact deltas and merged into canonical world state exactly once. Shared global country registry and market state are excluded from each Lord's own simulation serialization.
- Daily diplomacy processing is advanced through each rival's cohort window so treaties, supplier payments, expirations, proposals, and diplomacy state progress on simulated days.
- Home-defense profile preparation now uses a separate defender roster from the marching roster. Actual active expedition member IDs determine who is away; a Demon Lord remains eligible to defend unless he is physically listed as travelling. A single living Demon Lord is sufficient to form a defending party.
- Existing base-only summon filter remains. No evolved-form recruitment was added.

### Files changed

- `engine.js` — rival owner identity, report attribution, actor-aware relationships/fear/diplomacy, rival market/deal action candidates and executors, cooldown/duplicate checks.
- `index.html` — per-Lord neighbor context, canonical delta merge and idempotency, physical home-defense roster selection/persistence.
- `rival-runner.js` — context hydration, daily diplomacy ticking, stripped shared context during serialization, compact delta generation, home roster helper.
- `rival-worker.js` — pass neighbor diplomacy context into background rival simulation.
- `world-raid-scheduler.js` — defender roster access and single-Demon-Lord defense.
- `tests/rival-diplomacy-ai.test.cjs` — one-off buying/selling, independent Lord identity, sharing Bond gate, supplier direction and billing, playstyle preference.
- `tests/rival-world-raid-integration.test.cjs` — actual travelling-member home-defense filtering.
- `.github/workflows/tactical-skill-ai.yml` — include the new rival intelligence suite.

### Key commits

- Specification-first task requirements: `6c4833ef1e846c20ec7b70c0b369115377835467`.
- Initial market and treaty candidate/execution implementation: `3c3917f7888a88ce95802dc9c24f51ed15a4342c`.
- Neighbor context and canonical world delta plumbing: `9c80e7873c5e4481f67aa17517b03e138bbf81a2`, `4841a3fb2c66e7557aea541c99f5612a14b7bad1`.
- Separate home-defense roster and travel-ID filtering: `836d164e412c556e002189d2b2fa9fe8fa4eb756`, `475d41ba569eebb157da774b5c2703b9a2d6658c`.
- Market/diplomacy regression suite and CI inclusion: `fdabc2558e76e05169eb7259a6ef6deee76d6026`, `40ca14d98c4d016da586195f517467ff3310af6c`.
- Acting-rival report and diplomacy identity corrections: `96d5b94c838fce8ad7b873fdbc7b877f8265015a`, `10b4cc569e194b854796d67624ad81817e09792d`, `e77b9801179cf0f72067fd2f3485e2ed20987fab`.
- Shared delta idempotency and first-time deal cooldown/preference correction: `bece6acdbd8a98a3e427fa9609092f0067287518`, `d9eb9547ac48a4c8eafab64c62cf746c80c967d8`.

### Validation

- GitHub Actions **Tactical skill AI checks run #1286**, commit `d9eb9547ac48a4c8eafab64c62cf746c80c967d8`: **success**.
- Configured Node regression suite: **398 passed, 0 failed**.
- New market/deal tests cover quote/complete buy, sale provenance and denomination balances, per-Lord transaction identity, sharing's bilateral Bond rule, supplier direction/first payment, and Intel Broker weighting.
- New home-defense test covers a Lord staying home while a Vassal group travels, removal of the actual travelling Vassal/stack, and removal of the Lord only when his own ID appears on the expedition.
- No save schema/version change, migration, or destructive rewrite.

### Explicitly not implemented in this task

- Personal training; separate XP/training action.
- Territory conquest/annexation and war opportunity analysis (War Update).
- Independent personal-combat strategic action.
- New formation, role-slot, specialized-deployment, reinforcement, or reserve-planning system.
- Recruitment of evolved creature forms.
- Demon Lord XP/level requirement, SP amount, or stat-investment balance changes.


## 2026-12-26 — Complete canonical shared diplomacy persistence for rival intelligence agreements

**Status:** Implemented and CI-verified.  
**Specification addendum:** committed before this follow-up's source edits; see `IMPLEMENTATION_SPEC.md` section “Final integration addendum: Canonical shared diplomacy contracts and proposals.”  
**Final gameplay/test commit:** `3d93a130a662710e0b6d010f9e350b25598d658f`.

### Behavior completed

- Routed all rival diplomacy context hydration and write-back through the actual canonical UI store, `state.dungeonState.world.diplomacy`. The outer `state.world` remains the source for map country adjacency and the cohort index.
- Added explicit owner identity to rival-created treaties, proposals and diplomacy history. The owner is the persistent Demon Lord ID; player-created legacy records without an owner marker remain player-owned.
- Rival simulation loads receive canonical shared treaty/proposal/history records and the current country diplomacy records. Their own directed relationships, fear relations, diplomacy day cursor and resolution sequence are reattached from that Lord's private save.
- Rival simulation saves strip the shared treaty/proposal/history, country registry, country intelligence and shared market objects. They retain only the Lord's own relationships/private diplomacy cursor and their own intelligence/progression state.
- Made active treaty billing, treaty expiry, daily relationship effects and pending proposal expiry actor-scoped. A rival's cohort cannot bill, expire, or advance another rival's or the player's contract.
- Made country AI proposal cooldowns actor-specific. One rival's last proposal day does not suppress the player's diplomacy or another rival's opportunity. Rival cohorts also skip the world-wide country-to-country deception sweep, which belongs to the normal world/player diplomacy tick.
- Reconciled country balances, dossiers, report copies, market transactions, delivery-ledger changes, country treaty IDs, per-actor cooldowns, treaties, proposals, and diplomacy history back into the shared context after daily treaty processing and after Vassal intelligence operations have returned. This ensures newly completed reports are not delayed until the next cohort.
- Built deterministic, exactly-once cohort deltas that merge by treaty/proposal/history IDs and preserve existing canonical data. Existing delivery-ledger keys can now be updated as well as newly created.
- A second Lord loading the same context sees an already active/pending intelligence agreement and avoids proposing a duplicate. A Lord's private save does not contain authoritative copies of other Lords' contracts.

### Files changed in this follow-up

- `engine.js` — treaty/proposal/history actor ownership; actor-specific billing, expiry, daily relationship effects and proposal cooldowns; rival-only skips for global deception processing; no duplicate pending intelligence agreement with the same country.
- `index.html` — load canonical context from `state.dungeonState.world`; merge canonical treaty/proposal/history/country upserts and delivery-ledger updates exactly once.
- `rival-runner.js` — canonical contract hydration, actor-private relationship/fear/cursor persistence, shared country wallet/intelligence/market/treaty reconciliation, and result delta generation; expose context helpers for focused regression tests.
- `rival-worker.js` — retained identical context handoff; Worker and page-thread paths use the same runner.
- `tests/rival-diplomacy-ai.test.cjs` — foreign-contract billing/expiry isolation, per-rival country proposal cooldowns, canonical shared write-back, private save isolation, owner identity, and cross-Lord duplicate prevention.

### Validation

- GitHub Actions **Tactical skill AI checks run #1318** on gameplay/test commit `3d93a130a662710e0b6d010f9e350b25598d658f`: **success**, **402 passed, 0 failed**.
- GitHub Pages build **#2387** on the same commit: **success**.
- Earlier complete intelligence/home-defense integration run #1315 passed before the final delivery-ledger mutation regression; final run #1318 includes that additional regression.
- No save schema/version change, migration, or destructive save rewrite.

### Explicit boundaries retained

- No personal-training action or separate XP/training action.
- No Demon Lord XP/level/SP/stat-investment balance changes in this task.
- No conquest/annexation or war opportunity analysis (War Update).
- No independent strategic personal-combat action; physical roster participation is the rule.
- No new formation/deployment system.
- No evolved-form recruitment.


## 2026-12-26 — Intelligence-gated rival raids and ORDER dossier target visibility

**Status:** Implemented; regression suite passed.  
**Requirements-first specification commit:** `6f09076838ff9c9ce3a77a3289ec2270d5350d80`.  
**Confirmed lasting decisions commit:** `496190baec40f079f5ade4b6a8e1d455d058a44a`.  
**Validated gameplay/test head:** `f9604292f5f089ecc9bf7bf9214ac32020747a97`.  
**Final cache-busting reference commit:** `aaa47d7da5c2463fbf7b0639020c3e5c00090fa6` (Worker/import and page asset references).

### Behavior implemented

- Rival world raids now require an explicit match against the rival's `knownDungeonIds`. Missing/empty knowledge grants zero raid targets; it never grants access to every registered dungeon.
- A rival with no known raid target prioritizes legal field-intelligence actions. Dungeon scouting is the first priority across all playstyles; other field intelligence and prisoner interrogation are the fallback intelligence objective. Normal playstyle weighting resumes when the rival has a known target.
- Rival intelligence candidates now include actual dungeon entries from the dungeon engine's `world.order.dungeons` registry plus registered world/scheduler dungeon sites, using their exact IDs. A candidate is not treated as a known raid target merely because it is available to scout.
- After due rival Vassal intelligence operations are processed, the runner derives scheduler-visible dungeon IDs from the rival's own reports and matching dungeon dossiers. Both report and dossier must have at least 35% confidence and remain within the freshness window; the dossier age may shorten, but cannot extend, the report's `staleAfterTurns` window (24-turn fallback).
- Report-backed target knowledge is refreshed into the unified persistent rival record and scheduler projection. An explicit empty refresh clears expired or insufficiently confident targets. Older scheduler discovery data is preserved only when no report/dossier update is supplied, maintaining legacy-save behavior without overriding explicit empty results.
- ORDER's `siteKnownToCountry` visibility path now consults the matching country's own dungeon dossier and latest relevant report. The country must have both report and dossier at or above the 35% confidence threshold, and they must be current. Dossier freshness cannot extend the report expiry. Confidence/freshness also contributes to target preference.
- Intelligence is country-isolated. Another country's dossier does not unlock a site. Existing public visibility, site ownership, and explicit `knownToCountryIds` visibility continue to work independently.
- No save schema/version change, migration, or destructive save rewrite.
- Updated versioned asset URLs in `index.html`, `dev.html`, and `rival-worker.js` so browsers and Workers load the changed scheduler, engine, simulation and runner sources.

### Files changed

- `world-raid-scheduler.js` — empty-list raid restriction; country dossier/report lookup; confidence, expiry and target-scoring integration.
- `engine.js` — marks legal field-intelligence and interrogation actions as the required objective when no raid target is known; safe array handling for target IDs.
- `demon-lord-simulation.js` — selects dungeon discovery intelligence before ordinary strategic actions for all playstyles when no raid target is known.
- `rival-runner.js` — fresh report/dossier-derived discovery IDs; persistence and scheduler refresh; explicit-empty versus absent-update handling; legacy knowledge fallback when no report history exists.
- `index.html` — builds scoutable dungeon candidates from actual engine/world registries; cache-busting for scheduler, simulation, runner, worker and dungeon iframe.
- `rival-worker.js`, `dev.html` — refreshed Worker import and dungeon engine cache references.
- `tests/world-raid-scheduler.test.cjs` — empty knowledge does not raid; known IDs restrict exact target selection; country-specific dossier access; confidence and stale-report checks.
- `tests/intelligence-system.test.cjs` — dungeon intelligence actions are marked as the no-target objective.
- `tests/demon-lord-simulation.test.cjs` — forced intelligence objective across all playstyles.
- `tests/rival-world-raid-integration.test.cjs` — returned Vassal report persistence, report/dossier freshness and confidence, actor refresh clearing.
- `IMPLEMENTATION_SPEC.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md` — requirements, lasting rules and system behavior.

### Validation

- GitHub Actions **Tactical skill AI checks run #1347** on gameplay/test commit `f9604292f5f089ecc9bf7bf9214ac32020747a97`: **success**.
- Configured Node regression suite: **409 passed, 0 failed**.
- `node --check` checks and embedded `index.html` / `dev.html` script syntax checks: **passed**.
- Final confidence threshold regressions verify that reports/dossiers below 35% cannot authorize ORDER or rival raids.
- Final cache-busting references were committed after this validated source/test head; final branch and Pages workflow are checked separately.


## 2026-12-26 — Periodic named-adventurer party reorganization

**Status:** Implemented on `main`; all six focused party-reorganization regressions pass. The full repository test run has one unrelated Vassal race-HP baseline failure (details below).  \
**Requirements-first specification commit:** `b1f65bd3d6531449590f239d8721c2580bf9f0b6`.  \
**Scheduler implementation commit:** `4940303d67bf8abaafa0c51181e4145f57f95797`.  \
**Trust/Bond motivation refinement commit:** `b6acc0eba0f3d1802500ff37387d30b69a0a6f8a`.  \
**Regression-test commits:** `fb2d0272662cfde47299caa6e140bdf41de140d0`, `0e856f99608e343b536df72b7d2ce6aa559f4e6c`, `acb0e58ce681e65c047b00cee14309b2370705a7`.  \
**System/design documentation commits:** `f85478cfc723ff40d4041973e8b53376c3e91ebe`, `7e3a45fb94895277487e16cbdd40669b0e4d8d79`.  \
**Browser cache-reference commits:** `6cc225b7d21905e1f205b9179de86cd07059907d`, `51acd4e35a905157600f433bf18f024ac82347c3`.

### Behavior implemented

- Added an additive scheduler due-day field. The first review is scheduled ten in-game days after scheduler initialization; each completed review schedules the next one exactly ten days later. Multi-day advances process the due date inside the existing daily scheduler loop.
- The review examines at most 48 party records per country per pass, using a persisted rotating cursor. It performs at most four successful transfers per country per pass. The rest of the scheduler does not scan party rosters for reorganization on non-due days.
- Destination appeal combines the member's directed relationship fit with party fame, renown, reputation, and organization/cohesion. Existing numeric organization/cohesion/morale fields are honored; when none exist, organization is estimated from the existing reciprocal member-to-leader Trust/Bond records.
- A teammate with a recorded betrayal and damaged Trust/Bond strongly motivates departure. Very low Trust **or** very low Bond independently also creates strong leave motivation. Moderately strained relationships increase the chance to move; healthy members require a substantial improvement, which limits unnecessary roster churn.
- Transfers are restricted to living/active/available named adventurers and existing parties in the same country. Parties or members tied to raid/intelligence missions, travel, world-raid operations, or tactical resolution are excluded.
- Source parties retain at least two members; destination parties remain at or below 20 members. Both rosters and the member's `partyId` are updated together, a departing leader is replaced by a remaining member, and country population/adventurer counts are unchanged.
- A member has a 20-day transfer cooldown; a party touched as either source or destination cannot participate in another transfer in the same review. Decisions use the scheduler's deterministic seed.
- No duplicate relationship store, party registry, save-format migration, or save-version bump was added.

### Files changed

- `world-raid-scheduler.js` — ten-day due-date state, bounded/cursor-based review, relationship/standing appeal scoring, eligibility guards, transfer logic, event recording and exports.
- `tests/world-raid-scheduler.test.cjs` — six focused regression cases covering the cadence, betrayal, very low Trust/Bond, low-churn behavior, in-flight/unavailable/capacity guards, same-country membership and minimum source size.
- `index.html` — cache-busted scheduler script reference.
- `SYSTEMS.md` — runtime behavior and limits.
- `DESIGN_DECISIONS.md` — confirmed lasting party-reorganization rules.
- `IMPLEMENTATION_SPEC.md` — current-chat requirements and acceptance criteria, committed before gameplay edits.

### Validation

- GitHub Actions **Tactical skill AI checks run #52068903134**, at validated head `73f73c232ed2619d70463475a5856d37b3163cf3`: JavaScript syntax checks and embedded `index.html` / `dev.html` script syntax checks **passed**.
- All six new party-reorganization regression cases **passed** in `tests/world-raid-scheduler.test.cjs`.
- Full configured suite: **419 tests, 418 passed, 1 failed**. The lone failure is outside this task: `tests/creature-base-data.test.cjs:240`, assertion “Dragon Vassals retain a larger health pool than the Human anchor” in the Vassal race-HP baseline test. The test and related Vassal HP calibration were being modified separately on the same branch; no party-reorganization file is involved in that failure.
- Party-reorganization functionality is therefore validated by its focused regressions and syntax checks; the overall repository suite is not recorded as fully green.


## Creature health-pool rebalance, authored natural damage, Vassal baselines, and returned-expedition defense

**Date:** 2026-12-26 (America/Los_Angeles)  
**Specification-first record:** `IMPLEMENTATION_SPEC.md` updated before gameplay/source edits (initial requirement commit `6bdf641d3549f01cebea161d8762dde804d5c00b`; Vassal-health extension `adb28f650c49df774d8fc64b627ee2db1a3c7483`; Vassal size/damage clarification `1d4c446c1b3e9ae508db78f5d4b5214d8603223`).  
**Final implementation/test head:** `e87824330e692b142485301586644c4b4eae3765`.  
**No save schema/version migration.**

### Implemented

- Canonical Human base-character HP is now **45** (including `baseStats.hp`). Canonical Demon Lord and all 11 Demon Lord race profiles remain at **100** HP. Adventurer creation continues to use the canonical Human body.
- Restored Universal Wolf natural damage to **7** (including `baseStats.damage`). Universal Slime remains at **1** natural damage.
- Removed the fixed 68-point aggregate stack-output cap from non-humanoid base creatures and all generated evolution forms. Authored species damage and the existing evolution damage multipliers are preserved; humanoid roots/evolutions remain at 1 and Demon Lords at 5.
- Recalibrated per-individual HP for every universal creature and all **140 race-summon roots**, before evolution generation. The calibration uses median rank-matched weapon/staff ratings; shared flat weapon rating / 100 and staff percentage / 10000; 1.5 physical skill coefficient; 40-base spell reference; actual Power/Magic rank multipliers; physical/magical resistance; bounded size and defense factors; and a 1.35 S-rank Dragon/Golem elite factor. S-rank roots use the actual creature stat assignment: Magic/Mana S, Power/Body/Knowledge A.
- Stack total HP is the new per-individual HP multiplied by actual member count. Existing evolution HP multipliers remain 1.35 / 1.8 / 2.4.
- Normal save hydration rebases saved creature HP to current catalogue values while preserving living members' current HP percentages and per-member HP allocation. Injury state, Veterancy, evolution, and equipment remain intact.
- Replaced the separate Vassal race HP values with rank-normalized creature-family baselines anchored to Human 45 HP. Added bounded body-size, authored-natural-damage, and Tank-role durability factors. Existing Vassal rank/level scaling is unchanged. Removed the 1,000,000-HP Slime Vassal override. Normal save hydration refreshes Vassal max HP while preserving the existing HP percentage.
- Centralized rival travelling-member extraction in `rival-runner.js`. Expeditions marked `missionStatus: "returned"` are excluded even if the expedition's top-level status remains `arrived`; genuinely deployed `in_transit`, `encounter`, and `arrived` expeditions still exclude only their actual member IDs from home defense.
- Refreshed the page/Worker cache references so both load the same returned-expedition-aware runner.

### Files changed

- `data/monster_catalogue.js`, `data/race_monster_catalogue.js`
- `engine.js`
- `rival-runner.js`, `index.html`, `dev.html`, `rival-worker.js`
- `tests/creature-base-data.test.cjs`, `tests/demon-lord-races.test.cjs`, `tests/rival-world-raid-integration.test.cjs`
- `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`

### Validation

- GitHub Actions **Tactical skill AI checks run #1394** on test commit `e87824330e692b142485301586644c4b4eae3765`: **success — 420 passed, 0 failed**.
- JavaScript syntax check and embedded `index.html` / `dev.html` script syntax check: **passed** in the same workflow.
- Regression coverage verifies all 140 root/evolution HP profiles, the 45/100 HP anchors, Wolf 7 / Slime 1 natural damage, uncapped authored non-humanoid damage, stack-count HP, S-rank Dragon/Golem largest-health ordering, Vassal race/rank/level HP, saved creature/Vassal HP-ratio preservation, and returned-expedition home-defense filtering.
- No save migration, save version bump, or destructive save rewrite.

### Implementation commits

- Catalogue and HP pipeline: `e17523c139b449b32d5766681e4b169170232911`, `32004e56994d1297de5260c2eda853ae0584c03e`, `e51a9fd5035e59ed1137bbe5eb477a2e1e927cc4`, `632c862fa4e71b8f4dca7a790055f96df82f44b0`.
- Vassal baseline and final size/damage factors: `90359cb502b3668ca8372d65ea98b18f102653d8`, `4ed3c6fba3054f04a27797fcb6e08426483c0cfe`.
- Returned expedition helper/page/Worker: `c333ba3324d1433001a86260e2af1bebe3e8c19f`, `5549cca9b589e5af9eb11b0a28fc4a33795de421`, `c6fc057997d97439fa5be3b858908c47a2c242c2`, `6b820f7b39942202e08368b585dba517d2b2c4ae`.
- Final Vassal save-health regression: `e87824330e692b142485301586644c4b4eae3765`.


## 2026-12-26 — Diplomatic cross-border party and member movement

**Status:** Implemented on main. All six focused cross-border tests pass. The full configured suite reports 424 passed and one unrelated rival Vassal battle-progression failure.  \
**Requirements-first specification commit:** `10cf51c1001e6d057c5864d557b91355ec0ce055`.  \
**Cross-border scheduler implementation commit:** `a18d6963d79ce373e50e3c6d27c758888d4ff917`.  \
**Atomic country-accounting guard commit:** `207e4535edbed1f04f787ddef227a441f3d7653f`.  \
**Regression-test commits:** `3d13e89268ee95e8bf54b106dcabee1183f877ac`, `bb9b75ed3c3bacde4c1b779dcc3d5af49901b97a`.  \
**Browser scheduler cache commit:** `59cb4bd868f47a97656623cf711439953c9a4186`.  \
**System/design documentation commits:** `31fbbdd395ae59d8a90306dba426af3f2c36f68d`, `71575cb511e1f2062142ecc5bc61c3520c13906d`.  \
**Validated code/test head:** `bb9b75ed3c3bacde4c1b779dcc3d5af49901b97a`.  
**No save schema/version migration.**

### Behavior implemented

- Reuses the existing ten-day party reorganization pass for occasional individual cross-border transfers. No new daily or per-turn optimization loop was added.
- A foreign party destination is eligible only when the source and destination country records show a reciprocal friendly, cooperative, or allied stance and the destination's existing permitsForeignAdventurers flag is explicitly true. Missing, one-sided, neutral, unfriendly, hostile, or at-war relations and closed borders block entry.
- Individual adventurers may occasionally leave their active party to join a more attractive existing party in the best eligible partner country. Destination choice combines the member's existing relationship fit, party fame/renown/reputation/organization, country reputation/attractiveness, and a small party-capacity/helping bonus.
- The ordinary individual transfer chance is 1.5–5%; strained relationships raise it to 4–8%; severe Trust/Bond damage or betrayal raises it to 7–12%. Diplomatic access and destination improvement remain mandatory; low Trust/Bond never overrides closed or unfriendly borders.
- Individual transfers share the existing four-move-per-country-per-review cap, use at most one best eligible foreign destination country and at most 12 foreign party candidates, and use the existing touched-party protection and 20-day party-change cooldown plus a 30-day country-change cooldown.
- An individual foreign transfer updates the source and destination party rosters, member party/country IDs, source/destination country population and active/adventurer counts, and both country rank pools. It preserves the global world population/active totals. A departing source-party leader is replaced by a remaining member.
- Whole-party movement continues to use the existing world expedition migration path. A country with reputation at or below 25 has a stronger exodus preference; a cooperative exchange from a more stable country is also eligible when the destination country is at least 8 reputation points better and country attractiveness is at least 25 points better. The party migration chance is capped at 12% per eligible migration check.
- Whole-party migration requires the same reciprocal diplomacy and explicit foreign-entry permission. Its roster and country membership remain at the source during travel; the existing arrival handler changes party/member country references and country population/rank accounting once after arrival.
- Migrations are processed before the ten-day individual reorganization pass so a party entering travel is excluded from individual transfers in that review.
- Updated the scheduler script cache token. Existing same-country reorganization, expedition systems, diplomatic progression/controls, and save format remain unchanged.

### Files changed

- world-raid-scheduler.js — bilateral diplomacy/entry gate, best partner-country selection, low-frequency individual foreign party transfers, country accounting/rank-pool refresh, and smaller cooperative whole-party migration chance.
- tests/world-raid-scheduler.test.cjs — foreign-entry permission and reciprocity denial, eligible individual transfer/country counts, unfriendly/closed-border denial, whole-party migration border denial, cooperative whole-party exchange, and arrival-time accounting.
- index.html — refreshed the world raid scheduler cache token.
- SYSTEMS.md and DESIGN_DECISIONS.md — documented the actual diplomacy gate, transfer limits, movement/accounting rules, and no-save-migration boundary.
- IMPLEMENTATION_SPEC.md — current-chat requirements and acceptance criteria were committed before gameplay/source edits.

### Validation

- GitHub Actions **Tactical skill AI checks run #52071014169**, at validated head `bb9b75ed3c3bacde4c1b779dcc3d5af49901b97a`: JavaScript syntax checks and embedded index.html / dev.html script syntax checks **passed**.
- All six cross-border-specific regression cases **passed**, including reciprocal access, permission denial, individual foreign transfer accounting, closed/unfriendly border denial, whole-party border denial, and stable-country cooperative migration.
- Existing same-country party reorganization cadence, relationship/betrayal, roster/capacity, and migration-by-travel regressions also passed in the same run.
- Full configured suite: **425 tests, 424 passed, 1 failed**. The remaining failure is outside this task: tests/rival-world-raid-integration.test.cjs:633, “battle results update the Vassal record, its proxy unit, and its attached stack independently”. It throws “The canonical world-battle progression copier is required for rival roster write-back” from rival-runner.js:314. Concurrent rival battle-progression/ownership work changed engine.js and rival-runner.js; this party-mobility task did not modify those files.
- The overall repository suite is not recorded as fully green. Focused cross-border and party scheduler regressions plus the JavaScript/embedded-page syntax checks passed.

## 2026-12-26 — Rival world-battle ownership, per-member combat data, and progression persistence

**Base main commit inspected:** `81bcb009c261b4740c90d50128b5fb9589b9ccb4`.  
**Requirements/spec committed before gameplay edits:** `d576e002070e03e4edcc540c117d8ec1fccc3077` (`IMPLEMENTATION_SPEC.md`).  
**Engine commits:** `143dc0f6c24acc2f879729591cd7e05a33b102a0`, `77254d1968744a77dbec0147bd08c29437505444`.  
**Rival runner commit:** `a6c25b335a1706990ab9242020eeb998d621121d`.  
**Page/worker bridge and cache commits:** `448879cdace3e1ceca623dd37c8d3b8b18bd985a`, `b0be34415e7da330be1767f9aa3a3c165d89aff6`, `cff7e4c11d8e85ebf3bec71644fa94a0518a6833`, `ed2052ec9b4940aba800596874bad4848aa1d1eb`, `aed7cca0d617505b2a581b8888b3550385ff0b55`.  
**Regression-test commits:** `3f854cce3e1fb9e7a6d9fde51dfc90a6050d8d40`, `57b26b4b203d46f98ce7c7abb68870e718b6615d`, `6fc7b43bcde0f8baaeaddde0d4d825953857c2a6`, `42b0ce111a53fe912f71233f5b2b4d3f1b1655c5`, `e8993312771bc268b5451d6595a7d3d7c4d885e7`, `27bb4a46bf0068010bdb8e5b642fb61c806f465f`, `9ee1e2f1590aa211d1384efe407d6bff21741eb4`, `0ac67ae19faedd0e23c5fe7289797f52f644ff22`.  
**Systems/design documentation commits:** `d1cdb051f64e5a4706217f20f4c11cd28b31824b`, `5069c12d630d509da1b12542e697ca03c62493db`.

### Behavior implemented

- World battle power continues to calculate each actual roster member independently. Rival member snapshots and the page/worker bridge now preserve individual stat ranks, stat investment/progress, base stats, equipment, damage/spell inputs, defence/resistances, health/count/size, skills, rank/level, and Veterancy instead of dropping those fields before the engine sees them.
- The member's `unitKey` is preserved as the canonical creature catalogue identity used to load that current form and its abilities. It is not treated as a second stat set or as a replacement for the unit's actual saved combat values.
- Each rival unit and Vassal receives transient owning-Lord metadata for battle attribution. When that Lord is absent, kill credit from only that Lord's units/Vassals adds the existing passive 2% home-territory / 1% elsewhere share to that exact persistent Demon Lord simulation record. The player record is not used as a fallback for a rival owner. The passive share adds no duplicate Veterancy event and is suppressed when the owning Lord participates.
- Rival roster write-back now uses the engine's canonical `copyWorldBattleProgression` helper for XP, levels, SP/stat fields, Veterancy, creature identity/profile data, and available progression fields. The prior second hand-maintained progression whitelist was removed; combat conditions/equipment and Vassal/proxy synchronization remain.
- Creature evolution is deferred while strategic world-battle XP is applied to rival unit stacks. At the owning Lord's next normal simulation turn, the existing level and creature-catalogue evolution path advances eligible members from their current `unitKey`, then the existing profile/Veterancy refresh restores the right form and abilities. No new evolution tracker or save field was introduced.
- The rival Demon Lord's own standard level-up checks now run on its normal simulation turn, so passive XP can be processed by the existing level gate. Named Human Adventurers remain on the existing shared battle-XP/class-specialization route.
- Strategic autoresolve remains a single-roll power estimate. No individual tactical skills/passives, healing, buffs, debuffs, control, or tactical turns were added.
- No save-schema migration, version bump, or persistent duplicate owner/evolution metadata was added.

### Validation

- GitHub Actions **Tactical skill AI checks, run #1424** (run ID `52071464904`), validated code/test head `0ac67ae19faedd0e23c5fe7289797f52f644ff22`: **success**.
- JavaScript syntax checks and embedded `index.html` / `dev.html` script syntax checks: **passed**.
- Configured Node integration suite: **433 tests, 433 passed, 0 failed**.
- New regressions cover individual per-member stat/equipment power, rival unit/Vassal passive XP ownership and 2%/1% rates, suppression while the owner participates, no passive Veterancy duplication, canonical rival roster progression write-back to units/Vassal/proxy, transient evolution deferral, and normal-turn Lord level/evolution sequencing.
- The pre-existing named Adventurer level/class-skill progression regression is included in the same passing configured suite.
- An earlier validation attempt identified two test-harness-only issues (a duplicate engine binding and the expected catalogue display name); both were corrected before the final green run.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` record the implemented integration and lasting rules. Existing saves remain compatible.


## 2026-12-26 — Full rival Demon Lord and ORDER intelligence lifecycle integration coverage

**Status:** Complete. GitHub Actions run #1440 (run ID `52072281605`) on commit `5ce14b33c65cb4c0de15aa941efcd59ee0da6925` succeeded. The configured test command reports **436 passed, 0 failed**. JavaScript syntax checks and embedded `index.html` / `dev.html` script syntax checks also passed.

### Vassal intelligence unlock correction

- Demon Lord Vassal field-intelligence awareness is now unlocked by either D-rank Knowledge or Demon Lord level 3, whichever comes first. The prior A-rank Knowledge gate has been removed.
- The Vassal's own operational requirements remain: loyal status, level 10 or higher, required equipment for the selected mission, enough Zenny/AP, and two travel rations per mission day.
- The same unlock condition is used by the Demon Lord codex, the AI available-action builder, and the authoritative `startDemonLordIntelOperation` entry point.
- Regression tests cover both independent feature-discovery paths and confirm that a level-9 Vassal still cannot be dispatched even when the feature is known.

### Integration coverage added

- `tests/strategic-lifecycle-integration.test.cjs` now exercises a generated rival through the real cohort generator and strategic runner, a legal Vassal intelligence operation and report/dossier completion, report-derived dungeon knowledge, autonomous scheduler dispatch, real `WorldExpeditions` travel/arrival, and `GameEngine.resolveWorldRaidBattle`.
- The rival scenario checks correctly owned battle XP, normal level progression, Veterancy kills/XP, stat-point investment, synchronized authoritative Vassal/stack records, database persistence, a fresh database-handle reload, and the next due strategic cohort turn without replaying the same battle XP or Veterancy awards.
- The rival scenario respects the AI's actual 2-, 3-, or 5-day intelligence choice: when its mission remains active after the first cohort window, it advances the next due cohort until the normal completion/report pipeline returns the Vassal. It does not inject a report or target ID.
- A separate fresh-generation reachability assertion proves that a level-1/E-Knowledge generated rival does not know the feature yet, while level 3 independently makes the real AI field-intelligence action available.
- The ORDER scenario uses a real country party and `startAdventurerIntelOperation` / `tickIntelOperations`, checks that the dungeon is not actionable before its report, verifies the reporting country's report and dossier unlock it, and confirms a different country's scheduler still cannot see the private target.
- The rival worker's existing production `openDatabase` and `databaseAdapter` are exported for CommonJS tests. The lifecycle test exercises that adapter with a file-backed IndexedDB test implementation and reopens the database through a new handle; it does not substitute an in-memory `io.saveRecords` mock for persistence.
- `.github/workflows/tactical-skill-ai.yml` includes the new integration test in the configured Node test command.

### Files changed

- `engine.js` — D Knowledge / level-3 Vassal-intelligence feature gate in the codex, AI action builder, and authoritative mission start.
- `tests/intelligence-system.test.cjs` — regression coverage for D Knowledge and level-3 unlocks plus retained Vassal readiness checks.
- `tests/strategic-lifecycle-integration.test.cjs` — generated-rival and ORDER end-to-end lifecycle tests, including persistence/reload.
- `rival-worker.js` — CommonJS exports for the production IndexedDB adapter test boundary; worker runtime behavior is unchanged.
- `.github/workflows/tactical-skill-ai.yml` — includes the new lifecycle test.
- `DESIGN_DECISIONS.md` and `SYSTEMS.md` — record the confirmed Vassal-intelligence unlock rule.
- `IMPLEMENTATION_SPEC.md` — records the accepted unlock correction, full lifecycle requirements, and acceptance criteria.

### Verification

- GitHub Actions run #1440 / run ID `52072281605`: **436 tests passed, 0 failed**.
- `node --check` syntax checks for the game JavaScript modules: passed.
- Inline JavaScript syntax checks for `index.html` and `dev.html`: passed.
- ORDER and rival lifecycle subtests both passed in the full run.
- No save format, IndexedDB version, schema version, or save migration was changed.

### Relevant commit SHAs

- Specification unlock correction: `5907b385fb63afa648df1d03c98eed4442999418`.
- Engine unlock implementation: `c8f733f8fb7c128fa811eb8b64e9e710776b89e3`.
- Intelligence-system unlock regressions: `fc6c58dbd5b806f3f7579a6dc121fe84f7261a86`, `45932e295254617d2c7cf3082554c419a5fcf97b`, `7faf1e1e397b265a7da546b6ef3cfe78489f0ac3`.
- New lifecycle integration test and corrections: `989e87a265bcb6527d7ab8c32d47a13be9d657dd`, `a4818dbb60c9dcbf39d2a872b311451a52a3f378`, `5f3d54aabe4d6c75199c5aad14f1d4f0d8b0a345`, `5ce14b33c65cb4c0de15aa941efcd59ee0da6925`.
- Worker database adapter test export: `7b4ed5812c4653d761f2596f7953c707c28b2f27`.
- CI workflow inclusion: `6e05f9b644db97a11c10ed0fe233a2f903b0391a`.
- Durable rule documentation: `8855a7b552872684fbda88e66376a297ef04414c` (`DESIGN_DECISIONS.md`) and `fa94ea1e660078f00ee7958b3d0750989ffcbb9b` (`SYSTEMS.md`).


## 2026-12-26/27 — Deterministic departure after party betrayal or abandonment

**Status:** Complete. Requirements were added to `IMPLEMENTATION_SPEC.md` before gameplay/source changes. User-approved singleton resolution recruits a new Adventurer from the source country's existing reserve population.  
**Base main inspected:** `3e480e510e69706b3078ce4167e92dfc9bbf8412`.  
**Spec commits:** `567aba76a95e5dcf88a7ae08da14a74e03ce1d0e` (deterministic forced departure) and `10c8b65f2d40b2711519921c48113fff9bb43a63` (singleton replacement population accounting).

### Behavior implemented

- `recordBetrayal` and `recordAbandonment` now store the exact offender ID on each victim's `conduct.betrayedByIds` or `conduct.abandonedByIds`. When a combat event operates on a temporary enemy/combat copy, the evidence is also written through to the authoritative persistent Adventurer/government-head record, so it survives the encounter.
- At the next safe ten-day party-reorganization review, a victim who has a current party member recorded as their direct betrayer or abandoner leaves the offending party deterministically. The forced path does not use an RNG roll and ignores the ordinary 20-day party-change cooldown and destination-appeal threshold. It cannot be blocked by poor destination ranking or an unlucky seed.
- The forced mover is placed into the best eligible existing same-country party where possible. An eligible foreign party may be used when needed, but only after the existing reciprocal friendly/cooperative/allied diplomacy and explicit destination foreign-adventurer permission checks succeed. Forced departure does not bypass party/member availability, roster uniqueness, capacity, travel/mission/encounter protection, or border access.
- If no eligible party can receive the victim, the victim is removed from the offending party and remains active and unassigned in their existing country. They do not remain with the party that betrayed or abandoned them.
- When the departure leaves the source party with one member, the scheduler calls the engine's canonical recruitment helper. It creates a new named Adventurer from the country's existing reserve population and adds the new unique record to the persistent Adventurer registry, country Adventurer IDs, source party roster, and leader state. The reserve pool and global reserve count decrease by one; active population, active Adventurer count, and global active count increase by one. Current country population and global total population do not change because the replacement was already included in the aggregate reserve population. If no reserve resident exists, the party remains a valid singleton and no counter becomes negative.
- Ordinary low-Trust/Bond movement retains the existing probabilistic behaviour, appeal thresholds, cooldowns, and ten-day cadence. Whole-party migration and diplomacy progression are unchanged.
- No save schema/version migration or new persistent registry was introduced.

### Files changed

- `IMPLEMENTATION_SPEC.md` — exact requirements and acceptance criteria, committed before code changes.
- `engine.js` — direct victim/offender evidence for betrayal and abandonment, canonical write-through from combat copies, and singleton reserve-recruitment helper.
- `world-raid-scheduler.js` — deterministic forced departure, legal local/foreign destination selection, active unassigned fallback, and singleton replacement callback.
- `index.html` — passes the engine recruitment callback to the world scheduler and refreshes scheduler/iframe cache tokens.
- `dev.html` — refreshes the engine script cache token.
- `tests/world-raid-scheduler.test.cjs` — deterministic betrayal and abandonment departure, unrelated offender denial, no-destination unassignment, reserve replacement counters, and foreign diplomacy gates.
- `tests/named-adventurers.test.cjs` — exact offender recording, combat-copy write-through persistence, canonical singleton replacement, reserve/active/population accounting, and no-reserve fallback.
- `tests/dungeon-tiles.test.cjs` — expects the updated dungeon iframe cache token.
- `SYSTEMS.md` — documents the direct-consequence and population-conversion rules.
- `DESIGN_DECISIONS.md` — records the confirmed durable party and diplomatic movement rules.
- `IMPLEMENTATION_LOG.md` — this entry.

### Verification

- GitHub Actions **Tactical skill AI checks, run #1453** (run ID `52074258153`) on test/code head `467181f2486f90dbf718bca815239ce26e02e00e`: **success**.
- Configured Node test command: **445 tests, 445 passed, 0 failed**.
- CI JavaScript syntax check: passed.
- CI dungeon UI / embedded-script syntax check: passed.
- The final green run includes the new scheduler and engine regressions. Earlier validation attempts exposed and corrected the engine reserve guard and stale iframe-cache assertion. One intermediate run also encountered an unrelated/flaky Slime Devour AI assertion; the final full run passed without changing that unrelated system.
- No save format, IndexedDB schema/version, migration, or unrelated diplomacy/game-balance rule was changed.

### Relevant commit SHAs

- Spec: `567aba76a95e5dcf88a7ae08da14a74e03ce1d0e`, `10c8b65f2d40b2711519921c48113fff9bb43a63`.
- Engine logic and persistent-victim write-through: `00ff9bd368d8bbfa0857b9db01faeab4345522ef`, `2cdb63caf93434a6e4490fa2777732387fae987e`, `42672527d8f7cc73ddd686ab59c74aae3ce889a4`.
- Scheduler logic: `730eca7527f3b9c17a070c5e9d786928a4536835`.
- Runtime bridge/cache refresh: `b8c3c476e097f8f51c52981892b9ef58226bc919`, `ab10b5282d1e65829eeaaf899ec0ddf5fad4c687`.
- Scheduler tests: `bfce339bb07366cf436a71de44d6fa82fa32ad12`.
- Engine and combat-copy persistence tests: `8114d3b0819a7673f79227a18aa71e1dbb1e1923`, `467181f2486f90dbf718bca815239ce26e02e00e`.
- Cache assertion test: `9ec5d8267d5e062092bf3cbba40fd2785d4febf4`.
- System/design docs: `9237f10960d0c3e2a6f47a1a37677e9c45d24e56` (`SYSTEMS.md`), `2b76806926a3b877527717cf0539ff508e812870` (`DESIGN_DECISIONS.md`).


## 2026-12-27 — Complete War Update integration and playable conquest settlement

### Scope completed

- Implemented persistent ten-slot rival Demon Lord divine-war deployments as a separate assignment map from the ordinary three-party raid roster, including party rotation, no-overlap protection, grace/protection checks, and per-side party accounting.
- Added autonomous human-country defender mobilization in Demon Lord divine wars. Defender parties use the existing participation, refusal, and forced-conscription rules and target the opposing Lord's holdings.
- Connected war battle outcomes to canonical core-destruction and Demon Lord defeat helpers for both war sides and applicable Demon Lord/human participants. Added early divine-war termination, correct eliminated-side flags, country sovereignty/alignment ownership separation, non-final core retreat, and final/all-core wipe behavior.
- Made direct-kill divided inheritance explicit and atomic. The defeated Lord is never inherited as a garrison member; only eligible surviving Vassals and troops transfer.
- Added a saved player conquest-decision flow. When the player wins a direct Lord kill during a war battle, the operation pauses until Absorb or an eligible Keep Divided option is selected in War Management. Invalid Vassal selections leave the decision pending. The choice can be completed after save reload.
- Connected mutual human-human white-peace proposals/responses to AI strategic scoring; acceptance is required and concessions are prevalidated/applied exactly once. Fixed the opportunistic weakened-neighbor targeting gate.
- Connected urban battle garrison losses to destroy/occupy/leave settlement accounting, applied destruction percentage only to remaining settlement population, and removed the duplicate flat urban-claim AP award.
- Refreshed script/iframe cache tokens and made the cache assertion version-agnostic.

### Files changed

- Gameplay/runtime: `war-management.js`, `world-raid-scheduler.js`, `world-expeditions.js`, `engine.js`, `index.html`, `dev.html`.
- Tests/CI: `tests/war-management.test.cjs`, `tests/world-expeditions.test.cjs`, `tests/war-campaign-integration.test.cjs`, `tests/dungeon-tiles.test.cjs`, `.github/workflows/tactical-skill-ai.yml`.
- Documentation: `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and this log entry.

### Verification

- GitHub Actions run #1640 (run ID `52183587054`) on code head `f33616e1abcd1502832a8b7f31466acbfef548cb`: **495 tests passed, 0 failed**; JavaScript syntax and embedded dungeon-page syntax both passed.
- The final head also includes the panel eligibility-refresh change (`1130daf460913f850a26caba06988622e80b4716`), defeated-leader inheritance filter (`6c65e5320a43bdee1fd4e1208ea30785b504556d`), and pending-conquest save/reload coverage. These commits are under the latest CI verification run.
- No save-schema/database/IndexedDB version bump, destructive migration, or breaking save-format change was made.
- The repository root has no README file; `SYSTEMS.md` and the implementation/design records were updated instead.

### Key commits

- War lifecycle, settlement, peace, and inheritance: `3f20ca7bf486461deaa950e8cc35bb0c62e9e0bb`, `acb2fb66979ba3694356ca83b8aceaaf64ce3d99`, `6c65e5320a43bdee1fd4e1208ea30785b504556d`.
- War campaign scheduling and conquest bridge: `ae3a6c60c987f2beb1bbb0d5855706ba6ee72f04`, `d8e5982489c8e2beaf8a566d01a442fa04077520`, `0cb513ec7b5c8fef156f93aa4966fcd1f37d97d9`.
- Player expedition war-slot persistence: `175bd93f267ddf7eefb4dbe388112c1141c2debf`, `6b81147f5b744bfa10982f15cea0f53db23e562a`, `04d41d86c2928c9aa51e684833c80396a5c60b3f`.
- Engine urban casualties: `9559400b6944d80f5886f2a16af54e517183734b`.
- Player conquest UI, persistence, and integration tests: `91c3873d558464f24cff341999461ac906d77a83`, `9b5e645df7c7b127c0f6c46a3c6d8b72ee402b71`, `1130daf460913f850a26caba06988622e80b4716`, `37eb2312095b64790a02d964df2e53579f4becbe`.
- Cache refresh: `9e7896399fdafd738da6659341c0bff08b34f666`.

## 2026-12-27 — Deterministic betrayal/abandonment departure, victim-led fallback, and two-member source rehoming

**Status:** Implemented and verified on `main`.  
**Requirements-first specification amendment:** `72d621e72d31af6daec339d8490d1e4a1a427de0`.  
**Final gameplay/test commit:** `0e445be40204ad18526fcd1db184da9cfed765bf`.  
**Save rule:** No save format, IndexedDB schema, or IndexedDB version change.

### Behavior implemented

- Replaced the incorrect old-party replenishment callback with the canonical engine method `resolveForcedPartyDeparture`. A forced leaver is never used to recruit a replacement into the offending party.
- When an eligible existing party accepts the victim, transfer the victim only. The destination must be active/available, roster-unique, below 20 members, not already touched during the review, and its adjusted appeal must be no more than eight points below the source-party appeal. Foreign destinations still require reciprocal friendly/cooperative/allied country relations and explicit destination permission.
- When no eligible party accepts, the leaver becomes leader of a new two-member persistent party with one new level-one canonical Human Adventurer from their own country's reserve. The companion is created by the normal engine constructor, registered in the country Adventurer list, assigned to the new party, and included in the local rank-pool synchronization.
- For a source party that had exactly two members, both original members are independently resolved in the same operation. The remaining member can move to a distinct eligible existing party or create a separate new party with their own reserve companion. Neither person is joined to the other's newly created party or a destination party already touched in that review. The old two-member source-party record is deleted.
- For a source party of three or more, only the recorded victim leaves and the other two or more members remain together; the source leader is repaired if needed.
- The two-member operation consumes two slots from the existing per-country move budget. If fewer than two slots remain, the entire pair is deferred to the next scheduled review instead of partially processed.
- If no destination accepts and no reserve companion is available, the person remains active and unassigned. No negative population values, fabricated residents, or invalid singleton party records are created.
- For each companion recruited, country/global reserve counts decrease by one and active Adventurer/population counts increase by one. Country current population and global total population are unchanged. The helper refreshes the country's rank pool.
- The ten-day cadence, direct offender ID matching, deterministic 100% departure, foreign-border restrictions, and ordinary low-Trust/low-Bond behavior remain intact.

### Files changed

- `engine.js` — replaced source-party singleton replenishment with canonical victim-led party resolution and reserve-to-active accounting.
- `world-raid-scheduler.js` — deterministic destination acceptance/fallback, independent two-member source resolution, source-party cleanup, event details, and atomic move-budget guard.
- `index.html`, `dev.html` — runtime resolver bridge and cache refresh for scheduler, iframe, and engine.
- `tests/world-raid-scheduler.test.cjs` — regressions for betrayal and abandonment, source parties of two and three, victim/survivor independent placement, separate fallback parties, distinct accepting parties, one-reserve ordering, no-reserve cleanup, diplomacy restrictions, and atomic move-budget deferral.
- `tests/named-adventurers.test.cjs` — canonical companion creation, country/global population and rank-pool accounting, old-party deletion, no-reserve behavior, and save/load round-trip.
- `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md` — requirements, verified runtime behavior, and lasting party lifecycle rules.

### Validation

- GitHub Actions **Tactical skill AI checks run #1658** (run ID `52191865245`) at code/test head `0e445be40204ad18526fcd1db184da9cfed765bf`: **500 tests passed, 0 failed**.
- `node --check` for engine/scheduler and embedded `index.html` / `dev.html` syntax checks: **passed** in the same workflow.
- The preceding full run #1657 passed 499/499 before the final atomic-budget regression was added. The first interim run #1653 had one failed hard-coded fixture expectation in the one-reserve test; that test was corrected to compare with captured starting counters. The final run #1658 is fully green.
- Save/load round-trip for the new party and canonical companion passed. No save schema/version migration or IndexedDB change was introduced.

### Implementation commits

- Specification amendment: `72d621e72d31af6daec339d8490d1e4a1a427de0`.
- Engine resolver: `f9879f93118acfdd7157272eaf2457290aa2c869`.
- Scheduler implementation and event metadata refinement: `c02e456f0032018e997423d98a077366bc76a7df`, `cf049da6d9d0db82dfc737e5a6834270b60b9c0a`.
- Runtime bridge/cache refresh: `f5e03aeb18ab2f5aa1eab55312afb0fc9accd293`, `28674cef476f1f484e239d0f77f10f7af84226a9`.
- Scheduler/engine regression tests: `54d3fd9f5aa9ebb4cc78fecdf8efd6df0404e2c5`, `70553799f278eeeb99981fcfc4c5738bdd088ca1`, `2e8675756ac8c2b3f5a2707c0a92245bdaaea36c`, `0e445be40204ad18526fcd1db184da9cfed765bf`.
- Lasting system/design documentation: `717068554db653415e9be9fbbe7226dce4b62f32`, `0c977b992aaac2f14b238cf6dcd80e5346106ac3`.
## 2026-12-27 — Dungeon TEST menu debug controls

**Status:** Implemented and verified on main.
**Requirements-first specification:** 4f9ec2a17aea0583bbd651d51e07e9310dfe3621.
**Final code/test head:** f1e8895014310d6f17e245e3c056acf7334ca06a.
**CI verification:** Tactical skill AI checks run #1667 (run ID 52192494003): **505 tests passed, 0 failed**. Engine JavaScript syntax and inline index.html / embedded dev.html syntax checks passed.

### Behavior implemented

- Added five development-only controls to the dungeon TEST tab: Set Level 10, Set Level 1, Reveal All World Intel, Wipe Player Intel, and Infinite AP ON/OFF.
- The level shortcuts set exactly level 10 or level 1, bypass XP/kill gates, reset current XP, and recalculate the next XP threshold. They do not alter SP, AP capacity, DP capacity, skills, kills, race choice, or territory progress.
- Infinite AP ON sets current player AP to 1,000,000. OFF restores current AP to the normal AP maximum. The existing AP spending logic remains in use.
- Reveal All World Intel reads every rival Demon Lord from the active persistent cohort database, builds read-only fact summaries, and writes complete player-owned dossiers for every registered country/ruler, Adventurer party/member, and rival Demon Lord. Dossiers are marked level 5 / 100% confidence and receive a summary report.
- The Intelligence screen now shows acquired dossier totals for countries/rulers, parties, and rival Demon Lords.
- Wipe Player Intel clears player-owned reports, dossiers, bestiary discoveries, player hidden-signal discovery markers, and player-keyed market delivery ledger entries. It preserves ORDER/NPC intelligence, other owners' delivery state, active field operations, and Knowledge-derived lore/mechanics.
- Refreshed the dungeon engine and iframe cache tokens so the latest TEST menu loads.

### Files changed

- Runtime/gameplay: engine.js, index.html, dev.html.
- Tests/CI: tests/dungeon-test-menu.test.cjs, .github/workflows/tactical-skill-ai.yml.
- Documentation: IMPLEMENTATION_SPEC.md and this log entry.

### Save compatibility

- No save-format/version, engine state schema, or IndexedDB schema/version migration was introduced. The AP value and player intelligence records continue to use the existing serialized game state.

### Implementation commits

- Requirements-first specification: 4f9ec2a17aea0583bbd651d51e07e9310dfe3621.
- Engine actions and player dossier support: 46841c3644e0e062c795ac0652c6907ac9dde33a.
- Persistent rival Lord cohort lookup and snapshots: 07f5c8970a09a07fca87e6feb9ba51cc87eeeae8.
- TEST menu UI and wiring: 260f274d704913dffdc7f3d7fbcc99d07109ffec.
- Regression tests: cffe84da739a30cae5a8ea8d021a795627680caa.
- Cache refreshes: 540eb86de2d4fce81c7be3eca0fd5cb316a9e569, ec075a78da57a14333b09e7788c8baeed29ab06b.
- CI test inclusion: f1e8895014310d6f17e245e3c056acf7334ca06a.
- Final CI: run #1667 / 52192494003 — 505 passed, 0 failed.


## 2026-12-27 — Login-free cross-device cloud saves

**Status:** Source implementation, SQL migration, tests, and documentation are committed. GitHub Actions run #52196782437 on cloud-save commit `aad3342f4a56ec85ef08b7a2c3861d9a646de531` passed **521/521 tests** with zero failures or skips, plus both JavaScript syntax checks. Live Supabase activation is pending project configuration.

### Implemented change set

- Added `cloud-save.js`, a browser-safe Supabase REST adapter using only a public publishable key. It provides head/revision lookup, snapshot upload in batches, complete snapshot download, and the three-snapshot recovery history API.
- Added `cloud-save-config.js` with empty project URL and publishable-key fields. The feature remains local-only until a Supabase project is configured; no credentials or service-role key are committed.
- Added `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql`. It creates the single shared save head, staging/completed snapshots and payload records, anonymous read policies, and narrowly granted security-definer RPCs for snapshot start, batch append, and atomic revision-checked finalize. Only completed snapshots are readable; the anon role has no direct table write privileges.
- Integrated automatic startup loading, manual-save and seven-turn autosave synchronization, IndexedDB offline queue/retry, conflict detection, explicit load-cloud/replace-cloud controls, Continue Game, and recovery of the previous two completed cloud snapshots.
- Snapshot packaging includes the selected main save record, all referenced `savechunk:` Adventurer records, and all `demonlord_record:<databaseId>:` records. Restore merges the cloud Adventurer chunk references into the existing local reference map so other local save slots remain valid.
- Added `tests/cloud-save.test.cjs` for complete snapshot packaging, missing linked-data rejection, cross-device record restoration, batched publishing, stale-writer rejection at both start and finalize, latest snapshot loading, and recovery-history listing.
- Updated the CI workflow to syntax-check the cloud adapter/config and run the new cloud-save tests.

### Compatibility and security

- No game save serialization version change.
- No IndexedDB schema/version bump; existing database remains version 1.
- The project has no player login by design. The one shared save is publicly readable/writable through the public endpoint's permitted RPC surface; anyone with the public game/config can potentially replace it. This accepted trade-off is explicitly documented.
- Only a Supabase publishable key is used in the browser; secret/service-role keys are prohibited.

### External activation still required

Create a Supabase project, execute the committed SQL migration, and set `supabaseUrl` plus `publishableKey` in `cloud-save-config.js`. Until those steps are completed, the game continues to work with local IndexedDB saves and displays that cloud sync has not been configured.

### Validation

Pending the GitHub Actions run for the cloud-save implementation commit. Do not report the full suite as passing until that run is complete.


### Final cloud-save verification — 2026-12-27

- Final verified cloud-save source commit: `aad3342f4a56ec85ef08b7a2c3861d9a646de531`.
- GitHub Actions run #52196782437: **521 tests passed, 0 failed, 0 skipped**.
- `node --check cloud-save.js`, `node --check cloud-save-config.js`, and the `index.html` inline script syntax check passed.
- Embedded dungeon UI script syntax check passed.
- New regression coverage includes local same-seed later-turn and same-turn later-timestamp protection, as well as full linked-record round-trip and cloud revision compare-and-swap.
- No game save-format version change or IndexedDB version bump.
- Cloud service still requires a Supabase project, the committed SQL migration, and the public project URL/publishable key in `cloud-save-config.js`; it is not live until configured.


### Supabase project configuration — 2026-12-27

- Configured the Supabase project URL and browser-safe `sb_publishable_...` key in `cloud-save-config.js` on `main` (configuration commit `32cbfb5a1fd79d85dbdc72e91b606ac4e6461493`). The key is intentionally stored in the browser config because Supabase publishable keys are designed for client use; no database password or service-role/secret key was added.
- Remaining activation step: the user must run the complete committed SQL migration in the Supabase SQL Editor. The cloud-save feature is not considered live until the migration has been executed successfully and a runtime round-trip has been verified.


### Supabase migration execution confirmation — 2026-12-27

- User reports that the full migration `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql` completed in the Supabase SQL Editor with the success message `Success. No rows returned`. That is expected for this DDL/function migration.
- The Supabase project URL and browser-safe publishable key are configured in `cloud-save-config.js` (key configuration commit `32cbfb5a1fd79d85dbdc72e91b606ac4e6461493`).
- GitHub Actions run #1721 / 52200033501 on the key-config commit passed. Follow-up docs commit `6822d7d955da1a87fc4a07aa0078210fce26110e` also passed CI run #1722 / 52200073457; GitHub Pages deployment run #2791 / 52200072063 succeeded.
- Activation is now configured and the database migration is user-confirmed as executed. Still pending: browser runtime verification of cloud head read and a real save/load round-trip between devices. Do not call cross-device synchronization fully validated until this is tested in the running game.


### Class-specific skill redesign and mixed HP cast costs — 2026-12-28

**Verified gameplay source commit:** `4bb3edc9a4c8723acfc57d67c889cff05d5fde8b`.  
**GitHub Actions:** [Run #1838](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52227304949) — **566 passed, 0 failed, 0 skipped**. JavaScript syntax checks and the combined tactical/gameplay regression suite passed.

**Implementation**
- Audited the live 185-class catalogue and added one class identity profile per actual class ID/name. The six catalogue categories are preserved (31 Tank, 32 Physical Fighter, 31 Ranged Fighter, 30 Mage, 31 Healer, 30 Support).
- Replaced broad category skill templates with 58 more specific combat archetypes. Every class produces ten uniquely named/ID'd active skills, ten passive skills, and five class-owned ultimate skills. The level-100 roll selects from the current class's own five-skill pool.
- Added class identity data in `class-skill-profiles.js` and a readable 185-class inventory in `CLASS_SKILL_DESIGN.md`.
- Added per-skill HP, stamina, and mana costs, including mixed costs. A common evaluator checks HP/stamina/mana/BP together before payment; ordinary HP-priced casts leave at least 1 HP. Eight authored active skills have HP costs, including Blood Mage and Blood Healer skills.
- Updated player combat UI to show HP, STA, MANA, BP, range and accuracy; unavailable casts are disabled using the same cost evaluator as combat execution.
- Wired class skill selection/payment and unlocked class passives into player Demon Lords, allied Adventurers/Vassals, and invading human Adventurer AI. Previously unlocked passives from former classes remain active after specialization.
- Added class-scoped ultimate effects and persistent battlefield domains, including all five Aura Knight Worlds. The Unanswered Vow executes its selected active enemy character deterministically, including boss-class characters; structures are not valid targets.
- Saved full skill definitions refresh from the current catalogue by stable ID on load. Unmatched legacy skills and unrelated player data are retained.
- Updated the dungeon page, parent page cache reference, and rival Worker imports so current profile/engine code is loaded rather than stale cached scripts.

**Files changed**
- Gameplay/data: `skill-system.js`, `class-skill-profiles.js`, `engine.js`, `CLASS_SKILL_DESIGN.md`.
- Runtime loading/UI: `dev.html`, `index.html`, `rival-worker.js`.
- Tests/CI: `tests/class-skill-design.test.cjs`, `tests/player-character-creation.test.cjs`, `.github/workflows/tactical-skill-ai.yml`.
- Documentation: `SYSTEMS.md`, `DESIGN_DECISIONS.md`, `IMPLEMENTATION_SPEC.md`, this log.

**Save and balance boundaries**
- No save serialization version, IndexedDB schema/version, cloud-save protocol, or destructive migration was added.
- Damage continues through the existing Power/weapon and Magic/staff attack pipelines, existing hit/defence/resistance handling, and shared damage resolution. No class/role base-damage override was introduced.
- The automated suite verifies class catalogue completeness, off-theme restrictions, resource affordability, actual allied class-skill execution, the Aura Knight Revenge World, legacy skill refresh, and retention of former-class passives. It does **not** substitute for a complete manual play-balance pass across every class, weapon rating, creature rank/size, stack composition, and target defence. Those values still need playtesting/tuning in the running game.

## 2026-12-28 — Rival Demon Lord shared-world context copy-once performance fix

**Status:** Implemented on the feature branch; code and regression tests passed GitHub Actions.  
**Base:** latest `main` commit `108987b9b977183a97de49cdcfb2dcdbbbc2af69`.  
**Branch:** `fix/rival-context-copy-once`.  
**Pull request:** [#40 — Fix repeated shared-world context copies during rival turns](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/40).  
**Verified code/test head:** `17e81ec9539d0430296175a31a47236624182d4d`.  
**CI:** [Run #1841](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52230004315) — **566 passed, 0 failed**. Main JavaScript syntax checks and embedded dungeon UI script syntax check passed.

### Implemented

- Applied the supplied patch's behavior to the latest `main` source: a `WeakMap` records which shared context object has already been attached to each active rival Lord simulation. Repeated action discovery/execution callbacks for that same simulation/context pair now skip the expensive deep-copy/reinitialization.
- This prevents the next action callback from replacing the same Lord's in-progress shared-world changes. Its current cycle can retain country-wallet, country-intelligence, market/delivery-ledger, and diplomacy edits until the existing end-of-cycle merge publishes them to the canonical context.
- A different Lord simulation still attaches independently from the current canonical context and sees already-merged changes.
- Refreshed the `rival-runner.js` page import, Worker constructor URL, and Worker-side import to the matching cache key `rival-context-once-20261228-1`.
- Extended `tests/rival-diplomacy-ai.test.cjs` to assert repeated attachment preserves the same shared object references and the existing merge still publishes the Lord's changes.

### Files changed

- Runtime: `rival-runner.js`, `index.html`, `rival-worker.js`.
- Regression test: `tests/rival-diplomacy-ai.test.cjs`.
- Requirements and record: `IMPLEMENTATION_SPEC.md`, this log.

### Compatibility and verification limits

- No game save serialization format, IndexedDB schema/version, cloud-save protocol, persistent record layout, or migration changed.
- Claude's supplied standalone `rival-runner.js` was not copied over the newer `main` file; the patch's small targeted change was applied to current source so unrelated newer code was retained.
- The 566-test CI run verifies regression and syntax behavior. Claude's reported synthetic Lords-per-five-seconds benchmark was not independently reproduced by this CI run, and the user's live save has not yet been benchmarked in a browser. Verify actual in-game Lords-per-five-seconds after deployment.


## 2026-12-28 — Resilient starting-skill catalogue loading after HTTP 503

**Status:** Implemented on `main`, all automated checks passed, and the GitHub Pages deployment succeeded.  
**Requirements-first specification commit:** `67d811060753551e44d68c9012bcb6a6a9347521`.  
**Implementation commit:** `64b31d4e8076444fe21c5c8a5a8ce92187c33ee8`.  
**CI:** [Tactical skill AI checks run #1845](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52231590911) — **568 passed, 0 failed**. Main JavaScript syntax checks and the embedded dungeon UI script syntax check passed.  
**Pages deployment:** [Run #2906](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52231589093) — succeeded for the implementation commit. Published URL: https://nordbot-ship-it.github.io/War-of-the-three-factions-gpt/

### Implemented

- Kept `data/class_catalogue.json.gz.b64` as the preferred remote source and added a bounded three-attempt retry policy for transient/network/server errors, with short increasing delays.
- Embedded the current compressed catalogue (the same current 185-class data asset) in `class-catalogue.js`. When the remote request repeatedly fails or the returned asset cannot be decoded/validated, the loader now uses the bundled data rather than leaving starting-skill selection unavailable.
- Both remote and bundled paths use the same gzip decoder and 185-class validation. The loader builds `GameSkillCatalogue`, resolves `GameClassCatalogReady`, and sets `GameClassCatalogLoaded` for the successful source. It records `GameClassCatalogSource` and a fallback reason for diagnosis.
- Refreshed the dungeon iframe and class-catalogue script cache keys to `class-catalogue-fallback-20261228-1`.
- Added two browser-loader regressions: three consecutive HTTP 503 responses still produce the full catalogue and exactly ten S-rank Aura Knight active starting skills; a valid remote response remains the preferred path.

### Files changed

- Runtime loader and bundled data: `class-catalogue.js`.
- Runtime cache keys: `index.html`, `dev.html`.
- Regression coverage: `tests/player-character-creation.test.cjs`.
- Requirements and acceptance criteria were recorded in `IMPLEMENTATION_SPEC.md` before source changes; this entry records completion and verification.

### Compatibility and verification limits

- No skill definitions, names, IDs, costs, progression, or character-creation validation rules were changed.
- No save payload, save serialization, IndexedDB schema/version, cloud-save protocol, or migration was changed.
- CI explicitly simulated the static asset returning HTTP 503 on all three remote attempts and verified that the bundled fallback still builds the 185-class catalogue and the ten valid starting-skill options. It also verified that a valid remote response is used without falling back.
- GitHub Pages published the verified commit successfully. A separate manual browser session reproducing the user's original click path was not performed; the failure condition is covered by the automated loader integration test.

## 2026-12-28 — Catalogue-wide skill naming, descriptions, and tile-range clarity

**Status:** Implemented on `main`; final catalogue regression suite and JavaScript syntax checks passed.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, commit `c83f1b6ed120c4837a817cd1ffdf2120c8542329`.  
**Runtime skill generator:** `skill-system.js`, implementation commit `f9e4a33a19410a2fcd626ebf3dbacb1f93fbf09d`; Aura Knight naming/description refinement commit `62f23b30d58697b181bd14cc64ee19038dbea9c2`.  
**Final regression-test update:** `tests/class-skill-design.test.cjs`, commit `c0669e6e3a3f5eaab2720bd2cadc09fd86ba2bea`.  
**CI:** [Tactical skill AI checks run #1895](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52378536370) — **573 passed, 0 failed, 0 skipped**. JavaScript syntax checks and embedded `index.html` / `dev.html` script syntax checks passed.  
**Pages:** [Deployment run #2955](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52378389981) succeeded on a later main-branch commit containing this runtime skill generator. The subsequent main-branch deployment was still running when this entry was written.

### Implemented

- Replaced class-name prefixes, broad-discipline prefixes, and decorative class-focus suffixes with concise standalone skill titles across the generated class catalogue. Aura Knight's active skills now use the agreed names: Crescent Severance, Horizon Split, Armor-Splitting Draw, Thousandfold Cut, Flash Advance, Returning Edge, Severing Line, Sword Echo, Aura Mantle, and Body of the Unbroken Star.
- Removed the shared class-focus/identity boilerplate from generated active, passive, and ultimate descriptions. Active descriptions now state the actual action type and available damage/healing/shield information, applied statuses and duration/chance where defined; passive descriptions state their recorded modifier and value; ultimate descriptions describe scope and their authored mechanic.
- Added a shared target-range sentence derived from each skill's existing `range` property. Every non-self-targeting active skill and ultimate states its maximum target range in tiles. Self-targeting skills, self-scoped ultimates, and passive skills do not display a target range.
- Authored individual descriptions for all ten Aura Knight active skills and kept the five unique Worlds individually described.
- Added catalogue-wide regression checks across all **185 classes** and their **4,625 active/passive/ultimate definitions** for skill counts, within-class unique names, individual descriptions, numeric passive modifiers, and exact target-range wording.

### Files changed

- Runtime generation: `skill-system.js`.
- Regression coverage: `tests/class-skill-design.test.cjs`.
- Requirements and acceptance criteria: `IMPLEMENTATION_SPEC.md`.
- Skill authoring rules: `CLASS_SKILL_DESIGN.md`.
- Confirmed lasting presentation rule: `DESIGN_DECISIONS.md`.
- System documentation: `SYSTEMS.md`.

### Compatibility and boundaries

- Existing skill IDs, class IDs, class ranks, class pools, target ranges/scopes, action types, damage/healing/shield values, statuses, costs, BP costs, progression milestones, and ultimate selection rules are preserved. The change is to skill names and descriptive metadata.
- Existing saved full skill definitions continue to reconcile against the current catalogue by stable skill ID. No `engine.js` save logic, save format/version, IndexedDB schema/version, cloud-save protocol, or migration was changed.
- The class catalogue data and all 185 class entries remain unchanged. The resource model remains HP, stamina, mana, and BP.



## 2026-12-28 — Demon Lord surrender, forced division, Vassal conversion, and combat decision popup

**Status:** Implemented on `main`; full configured CI passed.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, commit `0eadacbb4ddbfe921e5f6249ce37ec76c4a359f2`.  
**Final tested source head:** `740699407188c5348c4d3b94f60a0e65909ad105`.  
**GitHub Actions:** [Tactical skill AI checks run #1908](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52379848789) — **577 passed, 0 failed, 0 skipped**. Parent-page JavaScript syntax and embedded dungeon UI JavaScript syntax checks passed.

### Implemented

- Added one persisted, stable-ID surrender offer/response lifecycle used by Diplomacy and world-war combat. Duplicate pending offers are reused; an offer can be settled only once; stale offers are invalidated if either Lord is no longer alive and independent.
- Added a Diplomacy **Demon Lords** section with pending incoming surrender offers, accept/execute decisions, and a surrender offer action for identified rival Lords. The known-Lord list is derived from existing Demon Lord intelligence dossiers rather than exposing undiscovered rivals.
- Severe non-lethal **Defeat** or **Crushing Defeat** in a Demon Lord-versus-Demon Lord divine-war battle creates a combat surrender offer when the losing Lord survives. Directly killed Lords do not receive a surrender offer.
- A player recipient sees a blocking, full-screen popup in the active dungeon combat screen with **Accept Surrender** and **Decline & Execute**. The popup resolves the same persisted offer as Diplomacy and blocks further combat input until answered. Rival AI recipients make an immediate deterministic personality/eligibility decision rather than leaving a pending player action.
- Acceptance always creates a divided/satellite territory group; no Absorb choice is shown. The surrendered Lord becomes an A-rank Vassal of his selected ordinary race. The conversion retains the character's name, level, XP/SP, stat investments, skills, equipment, injuries, and individual combat data, while removing the old independent Demon Lord identity/ownership.
- All surviving ordinary army units transfer to the recipient and the new group. Every former Vassal of the surrendering Lord is demoted to one ordinary unit, removed from Vassal ownership/capacity, and transferred with the group's roster. Stale Vassal leader/attachment references are removed from formerly attached troop stacks.
- Existing per-territory dungeon layouts transfer with the new group. Acceptance is preflighted against the existing level-five group unlock and separate living main-group Vassal staffing rule. Failed preflight leaves both Lords and ownership unchanged.
- The recipient receives a permanent cumulative **+100 maximum AP** per accepted offer, keyed by offer ID. Player AP remains numeric; the player's AP-capacity recalculation includes the additive bonus. Rival strategic AP calculation and cohort synchronization preserve the same bonus.
- Other outstanding war operations and expeditions are recalled when surrender is accepted. A surrendered rival is excluded from future independent Demon Lord war declarations and targets, and cohort refreshes cannot restore the old independent status or ownership.
- Declining executes the surrendering Lord via the existing direct-Demon-Lord defeat route. Ordinary kill-based Absorb/Keep Divided and troop-retention behavior is unchanged.

### Files changed

- Runtime: `engine.js`, `war-management.js`, `world-raid-scheduler.js`, `demon-lord-simulation.js`, `rival-runner.js`, `index.html`, `diplomacy-ui.js`, and `dev.html`.
- Regression coverage: new `tests/demon-lord-surrender.test.cjs`, plus its inclusion in `.github/workflows/tactical-skill-ai.yml`.
- Documentation: `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, and `DESIGN_DECISIONS.md`; this implementation record is updated here after verification.

### Regression coverage and validation

Eight focused surrender regressions pass:
1. Vampire, Fairy, and Dragon surrender conversion to A-rank race Vassals with forced division.
2. Transfer of surviving armies and former-Vassal demotion, including removal of stale attachment links.
3. Exactly-once +100 permanent maximum AP reward and rival AP calculation.
4. Atomic rejection when the recipient cannot keep the main group staffed.
5. Persisted offer and player acceptance into the live Vassal roster.
6. Decline/execute through the ordinary direct-conquest settlement.
7. Severe combat defeat creates the persisted offer and fires the combat popup callback while leaving the surviving Lord alive pending a choice; accepted resolution recalls other expeditions in that war.
8. A surrendered rival is no longer eligible to declare or receive independent Demon Lord wars.

The full configured workflow passed **577/577 tests** at the final tested source head. The parent page and embedded dungeon UI syntax checks both passed.

### Compatibility and remaining verification

- No save-format version, IndexedDB schema/version, cloud-save protocol, or migration change was made. New offer, AP-bonus, ownership, and status fields are additive to existing saved state.
- Ordinary direct-kill conquest rules, human-country diplomacy, human-human peace, normal Vassal recruitment, and unrelated prisoner/capture behavior were not changed.
- Automated tests and syntax checks passed. A live browser gameplay session exercising the full world-war → combat popup → accept/decline sequence was not performed in this verification.


## 2026-12-28 — Complete autonomous rival diplomacy and cross-cohort warfare

**Status:** Implemented on the feature branch; full configured CI passed.  
**Requirements-first specification:** `IMPLEMENTATION_SPEC.md`, updated before runtime source changes.  
**Pull request:** [#46 — Complete autonomous rival diplomacy and rival-vs-rival warfare](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/46) (open draft; not merged).  
**Final verified source head:** `3a4e41c78570fedd89b963b5fe6088e55973dad6`.  
**GitHub Actions:** [Tactical skill AI checks run #1978](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52414179073) — **602 passed, 0 failed**. Both JavaScript syntax checks and the complete test step passed.

### Implemented

- Extended the rival diplomacy action builder and executor beyond intelligence deals. Rivals can now send measured resource aid, establish actor-owned embassies, offer Trade Agreements, Open Borders, Cultural Exchange, Mutual Assistance and Protection Pacts, offer political vassalage, respond to supported incoming protection/covert-trade proposals, and revoke their own deteriorated treaties.
- Candidates are based on real neighboring country contacts, the acting Lord's relationship/fear and leadership/playstyle, treaty/proposal state, deterministic offer chance, inventory/AP affordability, and per-country cooldowns. Execution uses the existing canonical diplomacy pipeline.
- Fixed rival ownership leakage in aid, embassy, vassalage and treaty revocation. Rival embassies and Protection Pacts use additive actor-keyed country fields; the player's legacy embassy/protection flags remain reserved for the player. Open Borders uses the rival's actual home country.
- Preserved the shared intelligence-market contract rule: Intelligence Sharing and Intelligence Supplier remain globally unique per country; ordinary bilateral political treaties are actor-scoped and can be maintained separately by different Demon Lords.
- Completed canonical persistence for rival diplomacy. The bounded rival context now carries `world.order.countries`; actor-owned embassy/pact maps and aid deltas merge without overwriting other Lords; Open Borders permissions and reciprocal relationships return to the canonical ORDER country registry; accepted vassalage's political fields propagate to the named-country and diplomacy-country records. The main page applies these deltas to the correct world registries.
- Changed Divine War target selection so only due cohort Lords make decisions, while all living eligible registered rivals across cohorts are valid targets. Eligibility excludes self, dead/defeated, inactive, surrendered/vassalized, zero-HP, landless, protected and already-at-war Lords.
- Connected existing Intel Broker `opportunistic_expansion` and `war_opportunity_analysis` preferences to the seeded Demon Lord target choice and weighted opportunity score. Scoring uses deduplicated roster strength (including Vassals), holdings/site value, proximity and actor-specific Trust/Fear where available.
- Reused the existing war campaign, operation, battle-resolution and settlement helpers. No alternate conquest path was introduced; current individual-core garrison destruction, direct-Lord-kill inheritance, autonomous Absorb/Keep Divided and territory-group behavior remain authoritative.

### Files changed

- Runtime: `engine.js`, `world-raid-scheduler.js`, `rival-runner.js`, `index.html`.
- Regression tests: `tests/rival-diplomacy-ai.test.cjs`, `tests/world-raid-scheduler.test.cjs`, `tests/war-campaign-integration.test.cjs`, `tests/rival-simulation-menu-progress.test.cjs`.
- Documentation: `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`; this log entry records the completed implementation and verification.

### Regression coverage and validation

- Added coverage for aid spending/receipt and no player relationship leakage; actor-owned embassy/pact fields; the five political treaty offers; responses and ownership-safe revocation; rival-home Open Borders; and correct cumulative persistence across sequential rival simulations.
- Added worker/main-page assertions for the canonical ORDER-country delta path and vassalage state propagation.
- Added a seeded off-cohort rival-target declaration test that confirms the off-cohort Lord does not make its own decision early.
- Added rival-vs-rival campaign integration tests for two-sided dispatch, direct Lord kill, automatic divided inheritance with a Vassal overseer and layouts, absorption when no overseer is eligible, non-final core capture with only the captured tile garrison destroyed, and persistence/reload/war settlement.
- GitHub Actions run #1978 executed the full configured suite: **602 passed, 0 failed**. Parent-page JavaScript syntax and embedded dungeon UI JavaScript syntax checks passed.

### Compatibility and boundaries

- No database/schema version change, save migration, cloud-save protocol change, IndexedDB change, or destructive save conversion was made. New actor maps and deltas are optional/additive; shared treaty records remain in the existing canonical diplomacy store.
- Mutual Assistance and Protection Pacts remain political records only and do not create troop deployments or automatic military obligations.
- No diplomacy UI redesign or unrelated skill/passive work was included.
- The separate three-day occupation of undefended empty human tiles remains outside this task because the existing specification does not yet define its qualifying-army threshold.
- The implementation is committed to PR #46 for review. It has **not** been merged into `main`.


## Adventurer class stat identities, status scaling, and Veterancy — 2026-12-28

**Branch:** `feature/adventurer-class-stats-veterancy-20261228`  
**Pull request:** #49 (open; not merged)  
**Baseline:** `main` at `7d31df79c504f9c48f034f363104ad20a8a79ed1`.

### Changes made

- `class-skill-profiles.js`: added five individually authored stat ranks and a five-stat investment priority for each of the 185 canonical Adventurer classes. Aura Knight is Magic C / Mana A / Body S / Power S / Knowledge D. The profile audit returned 185/185, with five valid stat ranks, unique complete priorities, and no missing profile IDs.
- `skill-system.js`: exposes authored stat data to class rosters, max-preserves earned stat ranks during specialization, preserves stat investment/progress/SP, filters replaced Actives/Passives from usable skills, and applies queued 3/6/10-star replacements after specialization.
- `engine.js`: uses authored baselines at Adventurer creation and specialization; preserves the separate F-population fallback and government-head S/S/A/A/A profile; keeps country rank pools synchronized when reserve Adventurers are materialized; allocates Adventurer SP using the current class's five-stat priority; applies Magic intensity and Mana duration at the tactical status-effect pipeline; makes Rend increase incoming damage; adds Knowledge to stealth strength/detection; implements independent kill/healing/effect-turn tracks, reset behavior, pre-level-50 star rewards, and no-personality Adventurer handling; adds aggregate DPS/healing/Support attribution and role-normalized Fame for both sides of world autoresolves.
- Tests updated: `tests/class-skill-design.test.cjs`, `tests/named-adventurers.test.cjs`, `tests/veterancy.test.cjs`, `tests/world-autoresolve.test.cjs`, `tests/defensive-reactions.test.cjs`, `tests/spy-reconnaissance.test.cjs`, and `tests/story-character-vlad-soara.test.cjs`.
- Docs updated: `SYSTEMS.md`, `CLASS_SKILL_DESIGN.md`, `DESIGN_DECISIONS.md`, and `IMPLEMENTATION_SPEC.md`.

### Compatibility boundaries

No save-format/version, IndexedDB schema/version, cloud-save protocol, or migration change was made. Monster Veterancy and behavior learning, Demon Lord manual Veterancy SP, ordinary character XP progression, and single-roll world autoresolve remain separate.

### Validation status

- The structural audit of the 185 class profiles passed: exactly 185 canonical profiles; every profile has all five valid ranks and one complete, unique five-stat investment order; Aura Knight's values match the specified profile.
- Earlier Actions runs confirmed JavaScript syntax checks and embedded HTML-script checks, but their full test runs reported failures. Fixes were made for the F-rank non-catalogue fallback, special government-head profile, class-specific population rank accounting, custom class compatibility, and the revised Vlad/Aura Knight expectations.
- **The final branch head has not yet received a verified successful full CI run.** GitHub Actions did not start a new run for subsequent connector-authored commits, even after reopening the pull request. Do not interpret the older CI result as acceptance of the final commit. Final merge remains pending a successful full test run and review.

## 2026-12-29 — Recover upper-rank classes, SSR mechanics and dual wielding

**Status:** Implemented and full configured CI passed on the final gameplay source head.  
**Baseline:** current `main` at `c1f94215a7fd676b8eedb933ed2c71dfb5ec5916`.  
**Recovery PR:** [#54 — Recover upper-rank classes, SSR mechanics and dual-wield combat](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/54) (merged into main on 2026-12-29; merge commit `718df1e8a8fc723cb19eb19645bb2510d8445b86`).  
**Recovery branch:** `recovery/adventurer-upper-rank-dual-wield-20261229`.

### Implemented scope

- Ported the 240-class catalogue, per-class skill profiles, upper-rank class progression, and Black Swordsman identity from the unfinished PR #52 branch onto current `main`, preserving the merged mainline 185-class profile/Veterancy work and Vlad Soara S+ story progression.
- Implemented and integrated right-hand-default / explicitly selected left-hand dual wielding, 65% per-hand equipment rating, accuracy and tracking penalties, compatible off-hand validation, and selected-staff scaling for magical damage, healing, and shields.
- Reconciled Healer downed recovery with the true-death resurrection boundary, one-turn shields, and S-rank-or-higher party-wide shielding.
- Repaired SSR runtime paths for Shadow Monarch lifecycle/world autoresolve, Seal Knight revival/protection/execution behavior, Divine Sacred Beast Aegis/Banish/resurrection/form handling, Tang Sect free revival and Blue Grass/time-freeze, Arbiter domains/target locks, Sword God hit tracking/finisher, and Menace dual-wield/dodge behavior.
- Added `tests/dual-wield-integration.test.cjs` and `tests/ssr-class-mechanics.test.cjs`, strengthened `tests/class-skill-design.test.cjs`, and included the focused suites in `.github/workflows/tactical-skill-ai.yml`.
- Updated `CLASS_SKILL_DESIGN.md`, `SYSTEMS.md`, and `DESIGN_DECISIONS.md` with the confirmed catalogue and combat rules. No save migration, schema version, IndexedDB version, or cloud protocol change was made.

### Validation and corrective work

- The first PR Actions run (#2089, tested head `993a398a2d3aa1c1fc0fef77272247b1369da988`) passed both JavaScript syntax checks and the embedded dungeon UI script syntax check, but its test step reported **515 passed / 16 failed**. The failures exposed a missing Black Swordsman mechanic-profile initialization, a legacy class-roster profile reference, an S-rank promotion edge case for isolated catalogues with no higher-rank candidate, and brittle tactical-AI tests coupled to old display skill names.
- Subsequent Actions runs isolated and corrected additional errors in upper-rank skill generation, dual-wield calculations/tests, Divine Sacred Beast skill-slot mapping, the standard Ultimate damage path, and Healer/natural-attack assertions.
- Final gameplay source head `de3d8155d079d224c05cb9e5c921358cf7ca4c76` passed GitHub Actions run [#52610205292](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52610205292): **660 passed, 0 failed**. JavaScript syntax, embedded dungeon UI syntax, and the complete test step all passed.
- The final comparison against `main` reports the recovery branch is 43 commits ahead and **0 behind**, with merge base at `c1f94215a7fd676b8eedb933ed2c71dfb5ec5916`. The merged mainline 185-class profiles/Veterancy and Vlad progression remain preserved. The expanded rank ladder intentionally replaces the four earlier base-rank/S+ specialization lines.
- PR #54 was merged into main on 2026-12-29 at merge commit `718df1e8a8fc723cb19eb19645bb2510d8445b86`.

### Compatibility boundary

No save-format version, IndexedDB schema/version, cloud-save protocol, destructive conversion, or migration was introduced. Existing `equipment.weapon` and `equipment.staff` remain the right-hand fallback; off-hand data is optional/additive. Current-main Vlad progression and the merged 185-class profiles/Veterancy implementation remain preserved.


## 2026-12-29 — Add 31 themed S-rank Adventurer classes

**Status:** Implemented and validated on the recovery branch; configured full CI passed.  
**Baseline:** current `main` at `c1f94215a7fd676b8eedb933ed2c71dfb5ec5916`.  
**Branch:** `recovery/adventurer-upper-rank-dual-wield-20261229`.  
**Pull request:** #54 remains draft and unmerged.

### Implemented

- Added the 31 identities explicitly approved in this chat, all class rank S: five Tank, five Physical Fighter, five Ranged Fighter, five Mage, five Healer and six Support.
- Added 31 individually authored class profiles in `class-skill-profiles.js`. Each has five starting stat ranks (Magic/Mana/Body/Power/Knowledge), a unique five-stat investment order, ten named Actives, ten named Passives, five named Ultimates, current weapon-type preferences, a written temperament and an individually derived AI playstyle/skill-preference profile.
- Class skill effects use the current action types, standard skill/Ultimate builder, existing resources and existing status IDs. No new status, resource pool, class mechanic handler or bespoke Ultimate resolver was added.
- Added `GameClassCatalogueExtension` as an additive data-owned extension. `class-catalogue.js` applies it after decoding either the 240-row remote catalogue or 240-row bundled fallback, checks the 271-row count and validates class-ID uniqueness. The compressed base catalogue remains unchanged at 240; the live and test catalogue is 271.
- Updated the `dev.html` class profile/loader cache keys.
- Updated direct catalogue consumers in player creation, named Adventurer, SSR, Vlad, diplomacy roster, world autoresolve and Veterancy test suites so each builds the same extended class catalogue.
- Added the 31-class structural and mechanic-boundary audit to `tests/class-skill-design.test.cjs`, plus real playstyle/weapon preference attachment coverage in `tests/named-adventurers.test.cjs`.
- Updated `CLASS_SKILL_DESIGN.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and the current task section in `IMPLEMENTATION_SPEC.md`.

### Constraints preserved

- All 31 remain class rank S; their individual starting stat ranks remain independently authored F–S values and are not automatically promoted to S.
- Weapon preferences use existing catalogue types. Class AI uses existing playstyle preference fields.
- Costs use only HP, Stamina, Mana and BP. Skills use already registered statuses and existing targeting/action/standard Ultimate behavior.
- Mage skills do not heal. Healers can perform only the existing recovery actions, downed stabilization/recovery, cleansing, injury repair and one-turn shields; they do not resurrect truly dead/defeated characters.
- No new class controls, stops, rewinds, reverses or otherwise manipulates time. True resurrection and time manipulation remain SSR-exclusive.
- No save format/version, IndexedDB schema/version, cloud protocol or migration change.

### Validation status

- Source-level checks confirmed that all 31 selected skill archetypes already exist in `skill-system.js` and all preferred weapon types belong to the existing weapon-type catalogue.
- The new focused tests assert the 31 IDs, category/rank, individualized stats/priorities, exact 10/10/5 skill pools, descriptions, known status IDs, existing weapon types, standard Ultimate effects, category restrictions and the SSR-only resurrection/time boundary. The named-Adventurer suite tests attachment through the engine's existing class-playstyle and weapon-preference functions.
- **Final GitHub Actions validation passed:** run [#52625638070](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52625638070) on gameplay source head `f7b7a58c9adf3f4b391dc3f6ba301cde53145c86`: **662 tests passed, 0 failed**. JavaScript source syntax and embedded dungeon UI syntax checks both passed. The run includes catalogue remote/fallback loading, all 31 authored-profile checks, AI playstyle/equipment attachment, the pre-existing 240-class profile/progression tests, dual wield and SSR coverage.
- No manual browser playthrough has been performed for this extension. Automated CI is green; interactive browser gameplay still has not been manually exercised.


---

## 2026-12-29 — Eight named story Adventurers implementation

**Status:** Complete; PR #56 merged to `main` in `ae19e91a1ceee68a0654929a4027ca2a621541ec`.

**Recovery findings**
- Inspected `feature/named-story-adventurers-weakest-hunter-20261229`: seven commits ahead, 92 commits behind current main; it changes `IMPLEMENTATION_SPEC.md` and `IMPLEMENTATION_LOG.md` only and contains no gameplay changes.
- Reused the SSR/SS classes, class profiles, class progression, and dual-wield code already merged to main through PR #54. No duplicate class-system rebuild.
- Current task is grounded in the prior-chat transcript `Pasted text(1).txt` and the user's 2026-12-29 instruction to finish the characters; user explicitly deferred new protection work.

**Implementation on branch**
- Added seven named Adventurer spawn definitions; preserved the existing Vlad Soara spawn. Every record uses canonical `registry.storyCharacters` and stable `storyCharacterKey`.
- Added random persisted starting-class selection for Tang San (C-rank control) and Ryomen Sukuna (B-rank debuffer).
- Added story-only F-rank `The Weakest Hunter` with F/F/F/F/F baseline, authored weak dagger attacks, dual-dagger identity and ambush/backstab profile. It is excluded from ordinary Adventurer generation and random class specialization. The existing 31 S-rank extension rows remain 31; runtime extension now includes 32 additional class definitions.
- Added origin guarantees for Russian, Japanese, Korean and Italian countries. Assigned Cellinia Texas and Lappland Saluzzo to the same Italian country and the same persistent party; enforced a minimum 60 Bond in both relationship directions.
- Added fixed level-50 promotions to Divine Sacred Beast, Shadow Monarch, Sword God, Seal Knight of the Throne, Tang Sect, Arbiter of the Covenant and Barren Fang.
- Added story-only normal-SP and Veterancy-SP routing for pre-50 primary/secondary rank catch-up and each post-50 block rotation. Event SP routing remains intentionally out of scope.
- Added character-specific equipment/dual-wield policies and copied their existing fields through world-battle progression.
- Added `tests/story-character-roster.test.cjs` and included it in the tactical integration workflow.

**Files changed**
- `engine.js`, `skill-system.js`, `class-skill-profiles.js`, `class-catalogue.js`, `index.html`
- `tests/class-skill-design.test.cjs`, new `tests/story-character-roster.test.cjs`
- `.github/workflows/tactical-skill-ai.yml`
- `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `SYSTEMS.md`, `DESIGN_DECISIONS.md`

**Save/data boundary**
- No save schema version, serialization format, migration, IndexedDB or cloud-save protocol changes. Story progression uses the existing `storyCharacterKey`, `storyProgression` and `classProgression` fields.

**Validation**
- GitHub Actions run #2150 on the exact merged PR head: 676 passed, 0 failed, 0 skipped. Both JavaScript syntax checks passed. The PR is merged to `main` as `ae19e91a1ceee68a0654929a4027ca2a621541ec`.


**Catalogue clarification:** the current main catalogue's generic `knight` class is C-rank, while Long Haochen must start at E rank. Added a separate `story_knight` runtime-only E-rank class using the existing Knight archetype; generic Knight remains C rank. The 31 approved S-rank extension rows are unchanged. There are now 271 canonical classes plus two story-only runtime rows (273 runtime total).


**Final validation and merge:** PR #56 merged successfully to main as `ae19e91a1ceee68a0654929a4027ca2a621541ec` (validated head `4f38fc78050ddce21415483c03271dbf691619e0`). GitHub Actions run #2150 completed successfully: **676 passed, 0 failed, 0 skipped**. Both JavaScript syntax checks passed. Re-fetched the key implementation files and `tests/story-character-roster.test.cjs` from main after merge and confirmed the merged content is present. Protection logic and save schema remain unchanged.


---

## 2026-12-29 — Clarify PR #35 rival dungeon invasion and delayed dungeon-raid plan

**Status:** Planning/documentation update only. No gameplay source files were changed and no tests were run.  
**Verified baseline:** latest main was inspected at c914b9701ae4712a0de0ab2d3697f3046b4cff03. The documentation updates below were committed sequentially to main.  
**Requirements source:** User clarifications in the 2026-12-29 conversation following the PR #35 deep-dive audit.

**Requirements recorded**
- Separated player-controlled tactical invasions from world-map AI-versus-AI autobattles. Tactical dungeon AI and fog of war run only while the player is invading.
- Removed normal-turn dungeon layout construction from the intended scope: no room/floor/condition/lighting construction during ordinary rival cohort strategy, while troop recruitment, equipment, resources, intelligence, diplomacy, and world strategy remain.
- Added one initial strategic construction skip for every rival Lord and one additional skip for every individual level gained. Each gained level adds one dungeon floor; existing saved floors remain stable.
- Specified that the player-facing dungeon is generated and saved only on the player's first invasion. Before that, only metadata and compact construction/progression bookkeeping may exist; no tile/room layout.
- Defined separate dungeon construction AP credit from ordinary strategic AP, using the current effective AP calculation and its nine-simulation-turn budget as the reference. Existing DP capacity and room costs remain authoritative.
- Replaced class/identity-based trap-detection bonuses with Knowledge bonuses F/E/D/C/B/A/S = +0/+5/+10/+15/+20/+25/+40 percentage points, added to the existing base chance and capped at 99%.
- Specified abstract floor/playstyle-based trap counts and Demon Lord lair defense for world autobattles, preserving the existing +5% per trap / +35% cap and 1.25 home-court baseline.
- Added a 15–30 in-game-day wait for autonomous dungeon assaults, with a pending autobattle result and exactly-once application at completion.
- Added fog-of-war, persistence/recovery, canonical roster reconciliation, prisoner ownership, save compatibility, and current-main-based test requirements.

**Important unresolved clock finding**
- Current main sets SIMULATED_TURNS_PER_COHORT_CYCLE to 9, but maps three global simulation turns to one in-game day. A nine-global-turn cohort cycle therefore spans three in-game days, while the user intends each construction skip to represent nine in-game days. This is documented as a blocker for source implementation; do not silently alter the shared world clock or implement a three-day pause as nine days.

**Documentation changed**
- IMPLEMENTATION_SPEC.md — appended the complete PR #35 current-main implementation plan and acceptance criteria in commit 6651219ab26237a1e4db827d7f4286a394189d8f, then clarified the required floor-scaled Demon Lord lair-defense increment in commit 5c7d52fdc808c68e1ddca2870edf09a698666036.
- DESIGN_DECISIONS.md — recorded the durable player-only dungeon, construction pause, trap Knowledge, intelligence, and delayed world-assault rules. Commit: 905f47002b6a68c7c728980f7e085a4cbc17aa7f.

**Implementation boundaries**
- PR #35 is not merged or wholesale rebased by this documentation update.
- Current main remains the authority. No PR catalogue, skill, monster/race data, stale tests, duplicate trap engine, random room costs, per-world-turn tactical defense loop, or defense AP debt is approved.
- No save schema/version change, migration, destructive conversion, or save/cloud protocol change is authorized.
- Before gameplay edits, the implementing agent must provide the exact source/test change set and save impact for explicit user approval.

---

## 2026-12-29 — Correct PR #35 raid duration, intelligence-based home-court defense, and construction-pause duration

**Status:** Requirements correction recorded; documentation only. No gameplay source files changed and no tests run.  
**Requirements source:** User's follow-up correction to the PR #35 implementation plan.

**Corrections — these supersede the earlier planning values above**
- Autonomous world-map dungeon assaults take 7–30 in-game days, not 15–30. The default is 7 days for a one-floor dungeon; the current planning formula adds one day per additional floor and caps at 30 days: min(30, 7 + max(0, floorCount - 1)).
- The existing 1.25 Demon Lord home-court multiplier is conditional, not unconditional. It applies when the attacking party lacks good, current intelligence about the dungeon. When the attacking party has thoroughly investigated the dungeon, remove that generic familiarity/home-court advantage by setting this factor to 1.0. Actual trap-count defense remains. The separately planned floor-scaled Demon Lord lair-defense contribution is distinct from the generic home-court factor.
- The exact dossier depth/confidence/freshness threshold for “good” or “thorough” dungeon intelligence has not been numerically specified. The spec instructs the implementation agent to reuse an existing canonical threshold if one exists; otherwise centralize a proposed threshold and obtain explicit user approval before implementing the cutoff. Do not invent an unrecorded threshold.
- Each initial or level-up construction skip consumes one existing nine-global-turn cohort opportunity. Since the current clock maps three global turns to one in-game day, this costs the Demon Lord three in-game days, not nine. No clock mismatch remains and no world-clock change is needed.

**Documents corrected**
- IMPLEMENTATION_SPEC.md: replaced the 15-day default with the 7-day default, replaced the nine-day clock blocker with the confirmed three-day behavior, and made the home-court factor conditional on the attacking party's good/current dungeon intelligence. Added an explicit unresolved threshold instruction. Correction commit: e2210c8fc3a08b649bd45914136ea619cebfb326.
- DESIGN_DECISIONS.md: updated the durable 7–30 day duration, intelligence-based removal of the generic 1.25 home-court factor, and three-day construction skip rule. Correction commit: 91029540c8d81443340b7238484f8b62f23bb9d3.

**Implementation boundary**
- This was the original planning-only documentation entry before the user's later explicit approval of source implementation. It is superseded by the implementation entry below; current gameplay work is tracked on `feature/pr35-full-rival-dungeon-lifecycle-20261229`.


---

## 2026-12-29 — Rival Demon Lord dungeon construction, lazy layouts, invasions, delayed assaults, and Knowledge-only trap detection

**Status:** Gameplay source and regression tests are committed on `feature/pr35-full-rival-dungeon-lifecycle-20261229`; pull-request validation remains pending. No save-format/version change, migration, or new database.
**Verified baseline:** `main` at `43176f149bec87671bd6181dfdf4b465c069e6ae`.
**Approval:** User explicitly approved the full gameplay implementation in this conversation.

### Implemented gameplay

- `demon-lord-simulation.js`: each new Lord receives one initial construction skip. A skip consumes that Lord's nine-global-turn cohort opportunity (three in-game days) and credits construction AP separately, with no normal strategic actions during the skip.
- `rival-runner.js`: each actual level gained queues one further skip and one floor. A completed skip advances at most one pending floor. Unraided Lords persist compact construction metadata; generated geometry lives on the same unified Demon Lord record and is hydrated back into the runtime simulation.
- `engine.js`: ordinary rival turns cannot place rooms, floors, special conditions, or lighting. First player invasion generates a legal layout through current-main room costs/placement rules, AP/DP limits, actual territory terrain, three traversable route sets, and the canonical roster. Re-entry reuses geometry. Each consumed level-up skip appends at most one floor. Trap detection uses Knowledge only. World defense preserves the existing +5% per counted trap/+35% cap, makes generic home-court conditional on thoroughly current intelligence, and adds a separate floor-scaled lair factor.
- `world-raid-scheduler.js`: rival lairs are metadata-only before invasion. It reuses the existing confidence/freshness intelligence gate; a qualifying current dossier at depth 5 is marked thoroughly current. Autonomous world dungeon assaults snapshot one autobattle result and commit the party for `min(30, 7 + max(0, floorCount - 1))` in-game days. The result is reused at completion; duplicate assaults queue.
- `index.html`: adds a world-map Invade action for a rival dungeon already discovered in the player's existing dossier. It loads the unified Lord record, creates or reuses the layout, launches tactical combat, persists the rival layout/roster result, and restores the player's saved dungeon session. Actual territory terrain is supplied to rival generation.
- `dev.html`: player invasion maps have visible, mapped-but-not-visible, and unexplored states. Mapped tiles stay in the player's existing dungeon intelligence dossier. Unseen enemies, target/inspection data, battle-context identities, combat-log names, and unrecognized traps are hidden until observed. Capture UI is suppressed in rival invasions to avoid mixing prisoner ownership.
- Current-main regressions cover construction skips and separate AP credit, one-floor-per-skip lazy progression and route invariants, Knowledge-only trap detection, separate home-court/trap/floor defense factors, and the 7–30-day assault delay/snapshot/reuse lifecycle. Legacy tests were updated to respect the initial construction skip, no normal-turn room placement, and delayed rival roster settlement.

### Persistence and compatibility

Construction counters/credits and the player-facing layout are additive properties on the existing unified Demon Lord record. Pending world assaults remain in the existing scheduler operation state. Player-mapped tiles remain in the existing dungeon intelligence dossier. Rival simulation placeholder geometry is omitted from compact simulation saves and safely recreated on load. Legacy layout fields are not destructively removed. No save-format/version, IndexedDB/cloud protocol, migration, or parallel roster/database change is made.

### Validation

The first CI run had 5 test failures; after the legacy tests were updated, the remaining 3 failures were caused by the scheduler file being omitted from the branch tree. A final consolidated tree restores the scheduler and corrects its player-dungeon exclusion predicate. The latest observed PR #60 Actions run was `52685702127`: both JavaScript syntax checks passed; the configured suite reported 686 passed / 688 total. The two failures were the Aura Knight finisher assertion (also failing on contemporaneous main run `52686180293`) and the strategic lifecycle assertion that expected immediate battle settlement rather than the required seven-day delayed assault. The delayed-settlement assertion is corrected in the consolidated branch. PR #62's latest separate-branch run `52688553668` passed syntax checks and 690 / 690 configured tests. These are historical results; the consolidated tree has not been rerun and is not represented as green.


## 2026-12-30 — Fix Uncaring Slime Devour-selection regression

**Status:** Implemented on the existing PR #65 branch; validation pending.
**Baseline:** PR #65 head before this correction, `5bc68c15ae539d070adc37534030594c6176d3f1`.
**Authorization:** User approved the exact corrective scope in this conversation.

### Root cause
The existing combat code already gives `uncaring` creatures special handling: it removes support actions from their skill choices and prioritizes available feeding skills such as Devour. However, the authoritative Slime definition in `data/monster_catalogue.js` did not declare a personality. Summoning therefore defaulted Slimes to `brave`, so the intended Uncaring Slime branch never ran. The test named “Uncaring Slimes” did not assert that its fixture actually had the required personality.

### Implemented
- Set the Slime unit definition's personality to `uncaring`.
- Added explicit personality assertions to the Uncaring Slime fear/retreat and Devour-selection regression tests.
- Left tactical skill scoring, other creature personalities, combat resources, and save structures unchanged.

### Validation
- GitHub Actions run [52843730112](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52843730112) completed successfully on commit `1d27db45e34521e32e07fa1db5e483f104048023`: both JavaScript syntax checks passed, embedded dungeon UI syntax passed, and **716 / 716 tests passed, 0 failures**. The Uncaring Slime Devour regression passed with the corrected catalogue personality.

### Compatibility
No save-format/schema version, migration, persistence, or ordinary progression changes. Existing summoned Slime records retain their saved personality; newly summoned Slimes receive the corrected personality from the catalogue.

### Merge status
PR #65 was merged into `main` on 2026-12-30 as merge commit `a6a1b613bb8c93d922649b64b9d9a8de3a90d422`. Pre-merge CI run [52843730112](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52843730112) passed both syntax checks and all 716 tests (0 failures).


## 2026-12-30 — Named Adventurer level synchronization, combat class inspection, and Diplomacy search

**Status:** Implemented on `fix/named-adventurer-levels-diplomacy-search-20261230`; pull request #66 is open and not merged.
**Baseline:** latest `main` at `9429095c104c64245d6d2a00cc22158c7dea8319`.
**Authorization:** User approved the level/progression, Inspect class label, and Diplomacy search work. User explicitly deferred all class catalogue/stat-rank corrections to a separate PR. No save migration or compatibility work was requested for this development-only project.

### Implemented

- `named-story-character-roster.js`: added a shared test-level progression helper. It updates `level` and `characterLevel`, advances the existing class progression system to the requested level, and applies ordinary milestone unlocks and story specialization. Raid snapshots now preserve each source story character's current level by default and carry its class progression/skills into combat without mutating the source registry.
- `dev.html`: TEST level presets now update named-character class progression and use the current source levels when a story raid is summoned. Removed the redundant pending-level override. Combat Inspect > ⋯ > Skills now shows the current catalogue class name above the Active and Passive skill lists, including after specialization.
- `diplomacy-ui.js`: added independent, case-insensitive live searches for Known Countries (confirmed country name and origin), Known Parties (party and identified character names), and Demon Lords (identified name and the existing stable rival home-tile ID suffix). Search remains limited to the player's existing intelligence dossiers.
- `engine.js`: normal Adventurer and Demon Lord/Vassal country intelligence reports now include the confirmed `country_origin` fact so origin matching works after real reports, not only the TEST Reveal All Intel tool.
- `diplomacy.css`, `index.html`: aligned the search field styling and refreshed browser cache keys.
- Regression tests cover level presets/milestones/specialization, earned XP surviving the combat-snapshot handoff, country-origin facts from both intelligence report paths, and the three Diplomacy search filters. Existing cache-key assertions were updated.

### Explicit deferrals and compatibility boundary

- No edits to the class catalogue data, authored class stat profiles, or class stat-rank baselines. The reported lower-class/higher-stat mismatch is reserved for a separate PR.
- No save schema/version changes, migrations, compatibility layers, or historical-save reconstruction.
- No change to the normal XP formula, combat formulas, or unrelated progression rules.

### Validation

GitHub Actions run [52851259469](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52851259469) on commit `a412cafc9ef300ab4c7424a4f4fc7b20cf6450be` completed successfully:
- JavaScript syntax check: passed.
- Embedded `dev.html` script syntax check: passed.
- Configured Node test suite: **722 passed / 722 total, 0 failures**.

### Merge status

PR #66 is not merged. The class stat-rank fix remains a separate follow-up PR.

## 2026-12-30 — Mobile landscape world-map fit and scroll

**Status:** Merged to `main` through PR #67 on 2026-12-31. Merge commit: `13723d01d639da3a54d7d8454fa2a02ddc63f756`. Final PR head: `84323d638d609ae8d0cbdfd1bc0d818373297b41`.
**Current-main baseline before merge:** `85afd853681888b1501aa7e0d6514dff67fd4807`.
**Original PR head reviewed:** `6975a70b543b25626fee2e5e1924cc7b8c32f3fa`, based on `c283c306f733d7a39580c311f06f3027b5a81a5b` and 112 commits behind current main. The approved feature was reapplied onto the latest main before merge; the final PR was one commit ahead and zero behind.
**Authorization:** User approved the exact mobile landscape layout and touch-gesture scope.

### Implemented
- `index.html`: fit the map within the short touch-first landscape viewport below the top navigation, retaining its aspect ratio; vertical touch gestures scroll the world screen, horizontal gestures pan the map, and mouse behavior is unchanged.
- Added `tests/world-map-mobile-layout.test.cjs` to the current-main CI command. All five mobile layout/gesture regressions passed.
- Recorded the durable layout rule in `DESIGN_DECISIONS.md` and the requirements/acceptance criteria in `IMPLEMENTATION_SPEC.md`.
- No `engine.js`, `dev.html`, world map data, or game-state files were changed.

### Final validation
- GitHub Actions run [#52869355628](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52869355628) on final PR head `84323d638d609ae8d0cbdfd1bc0d818373297b41`: JavaScript syntax check passed; embedded dungeon UI syntax check passed; **755/756 tests passed**.
- All five mobile-specific regression tests passed: compact landscape map fit, navigation position, below-map controls, touch scrolling vs horizontal panning/tap selection, and preservation of portrait/desktop responsive rules.
- The only failure was `Aura Knight's Revenge World is a standard single-target finisher that damages bosses`. The same assertion failed on current main before this PR in run [#52867100400](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52867100400), which also reported 750/751. This is a pre-existing mainline failure, not a mobile-layout regression.
- The earlier stale PR head run [#52852615599](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52852615599) had an additional Uncaring Slime failure that is already fixed in current main; that test passed on the refreshed PR head.

### Compatibility and merge
- Presentation/input-layout only. No world data, gameplay state, save schema/version, migration, persistence, or save protocol changes.
- PR #67 successfully merged to `main` using a merge commit, SHA `13723d01d639da3a54d7d8454fa2a02ddc63f756`.


## 2026-12-30 — Ultimate Skills, Max Veterancy test preset, and party banner registry

**Status:** Implemented, regression-validated, and committed on the feature branch. Draft PR #71 is open; not merged.
**Baseline:** latest `main` at `4b09d3f3553b1cee9d38a0c5226d2efa484cdef8` (branch refreshed before validation).
**Branch:** `feature/ultimate-skills-veterancy-party-registry-20261230`.
**Authorization:** User approved the exact implementation scope recorded in `IMPLEMENTATION_SPEC.md`.

### Changes drafted
- `dev.html`: Inspect Skills now includes an Ultimate Skills section after Active and Passive; the TEST menu adds the all-named-character 10-star Veterancy preset.
- `engine.js`: add max-Veterancy testing through the existing SP award, class-priority investment, and skill-replacement pipeline; assign new party banners randomly and deterministically normalize legacy parties; enrich country/party dossier facts at their existing intelligence tiers.
- `named-story-character-roster.js`: synchronize the Veterancy record, visible Veterancy state, and stat investment data into exact-ID active-combat snapshots without copying combat-owned resources.
- `diplomacy-ui.js` / `diplomacy.css`: compact banner-only Known Parties cards and a responsive Adventurer Registry modal whose detail fields come from the player's country/party dossiers.
- `index.html`: refresh affected UI cache keys.
- Updated the Veterancy, dungeon TEST menu, active-combat roster, and Diplomacy party-roster regression tests, including legacy banner stability and hidden-fact privacy coverage.
- `DESIGN_DECISIONS.md`: record the lasting random-on-create / deterministic-on-legacy banner persistence rule.

### Validation and merge
- GitHub Actions run [52878723176](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52878723176) on commit `593c38a25a75bc76013d206f437cbc33dd6c2125`: **success**.
- JavaScript syntax check: passed; embedded Dungeon UI script syntax check: passed.
- Tactical / integration Node test suite: **761 passed, 0 failed, 0 skipped** (69.2 seconds).
- The first run found five issues in the new presentation tests and stale test expectations; those were corrected and the complete suite passed on the current head.
- No save schema/version or migration change is included. Only the additive party `bannerId` is stored.
- No merge is authorized or performed.


## 2026-12-30 — Correct Veterancy skill visibility and expand Known Parties banners

**Status:** Merged to `main` through PR #74 on 2026-12-31. Merge commit: `846217cec402cdbe5a1e445cee296e5ede0715cc`.  
**Baseline:** `f62561400adcd4ef1352fb75dd49cb93c43e5b0a`.  
**Feature branch:** `fix/inspect-veterancy-skills-wide-party-banners-20261230`.  
**Final PR head:** `8064228621e6a02809d9113e3afd15b9646a2388`.  
**Authorization:** User approved the combined Inspect skill-display and Known Parties layout correction and explicitly authorized the merge.

### Implemented

- `dev.html`: Inspect → Skills now uses `GameSkillSystem.getUnlockedSkills()` for usable Active and Ultimate skills and `getUnlockedPassives()` for usable Passives. It no longer presents Veterancy-replaced historical IDs as currently usable.
- The historical skill IDs, `replacedSkillIds`, and replacement history remain intact. The canonical combat skill resolver and current engine combat paths already exclude replaced IDs; no gameplay eligibility logic was changed.
- `diplomacy-ui.js`: selected-party identity, intelligence summary, and leader appear above the party banner.
- `diplomacy.css`: Known Parties list cards use a full-width banner below party name/metadata; the banner is the full-width click target. The selected-party registry expands to the available viewport width and displays its banner full-width below party details, with responsive mobile sizing.
- `index.html`: refreshed the embedded `dev.html`, Diplomacy stylesheet, and Diplomacy script cache keys.
- Updated existing integration-test expectations for the new `dev.html` cache key in `tests/named-character-portraits.test.cjs`, `tests/named-story-character-raid.test.cjs`, and `tests/player-character-creation.test.cjs`. The distinct named-story roster script cache key remains unchanged.
- Added regression coverage in `tests/class-skill-retention.test.cjs` and `tests/diplomacy-party-roster.test.cjs`.
- Recorded the durable banner-first layout rule in `DESIGN_DECISIONS.md` and documented scope/acceptance in `IMPLEMENTATION_SPEC.md`.

### Validation

GitHub Actions run [#52884713842](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52884713842) on final PR head `8064228621e6a02809d9113e3afd15b9646a2388` completed successfully:
- JavaScript syntax check: passed.
- Embedded `dev.html` script syntax check: passed.
- Configured Node test suite: **762 passed / 762 total, 0 failures, 0 skipped**.
- Both newly added regression tests passed, and the three existing cache-key integration expectations passed after refresh.

### Compatibility and merge

- UI presentation and skill-list display only. No Veterancy milestones, combat behavior, class data, intelligence facts, or persistent party/banner records changed.
- No save payload/schema/version changes, migrations, or save compatibility changes.
- PR #74 merged successfully into `main` using a merge commit: `846217cec402cdbe5a1e445cee296e5ede0715cc`.


## 2026-12-30 — Correct Known Parties banner sizing and selected-party layout

**Status:** Implemented and merged to `main` through PR #79 on 2026-12-31. Merge commit: `dae52e3d211b7e5fff111be8301fa1150b04ad97`.  
**Baseline:** latest `main` at `30056959905e71470a2436f4abbbe902b427d290`.  
**Feature branch:** `fix/known-party-banner-sizing-layout-20261230`.  
**Final PR head:** `1ece438e8d00212621bce5003cbb020561648a41`.  
**Authorization:** User approved the exact corrective scope and asked for implementation to `main`.

### Implemented

- `diplomacy.css`: Known Parties list banners now use fixed horizontal strips, 88px high on desktop and 68px on mobile, with `object-fit: cover` so the image does not expand the card vertically.
- `diplomacy-ui.js`: the Selected Adventurer Party label, party name, Intel Level / Confidence, and Leader details now share a row with the banner positioned to their right.
- The detail banner occupies 40% of the section at 96px high on desktop and 34% at 78px on mobile. It reaches the party section's right edge. Party statistics and member details remain below the combined row.
- `index.html`: refreshed the Diplomacy CSS and JS cache keys to `known-party-banner-fit-20261230-2`.
- `tests/diplomacy-party-roster.test.cjs`: added checks for desktop/mobile banner heights, right-side banner placement, section-edge alignment, stats ordering, and updated cache keys.
- `IMPLEMENTATION_SPEC.md` and `DESIGN_DECISIONS.md` record the approved requirements and lasting presentation rule.

### Validation

GitHub Actions run [#52915835214](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52915835214) on PR head `1ece438e8d00212621bce5003cbb020561648a41` completed successfully:
- JavaScript syntax checks: passed.
- Embedded `index.html` and `dev.html` script syntax checks: passed.
- Configured Node integration suite: **763 passed / 763 total, 0 failures, 0 skipped** (45.26 seconds).

### Compatibility and merge

- Presentation-only change. No party banner assignment, dossier content/visibility, intelligence behavior, gameplay systems, or persistent party records changed.
- No save payload/schema/version changes or migrations.
- PR #79 merged successfully into `main` using a merge commit: `dae52e3d211b7e5fff111be8301fa1150b04ad97`.

## 2026-12-30 — Rival Demon Lord autonomous Vassal recruitment

**Status:** Follow-up requested: recruitment base chance raised to 50% and per-Lord AP isolation explicitly tested; latest CI validation pending. PR #78 remains open and unmerged.  
**Baseline:** main at 30056959905e71470a2436f4abbbe902b427d290.  
**Branch:** feature/rival-vassal-recruitment-20261230.  
**PR:** https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/78

### Implemented

- IMPLEMENTATION_SPEC.md was updated before gameplay edits with the conversation's approved rules and acceptance criteria.
- demon-lord-simulation.js: one cadence field is initialized from the Lord's creation day/global turn. A recruitment pre-action callback runs on its 54-global-turn cadence. If any Vassal is recruited, only that Lord's strategic cycle returns before construction skip, breeding, ordinary actions or troop commands, with that Lord's own available nine-turn AP budget discarded. Other Lords in the same cohort/sub-cohort/batch continue processing with their own AP; pending construction skips remain pending for the recruiting Lord.
- rival-runner.js: the existing runner loads/hydrates the Lord's simulation only when recruitment is due, checks active status and the cadence field, calls the engine helper, records every eligible check (including failed/empty checks), and syncs successful Vassal/prisoner/army state to the existing record.
- engine.js: added deterministic per-slot chance rolls, race chance modifiers/flavours, rank-first candidate selection and playstyle suitability (including Zerger backline preferences), weapon-capable humanoid-first priority/slot reservation, and personality-gated prisoner candidates. If an eligible humanoid is available but fails its roll, a non-humanoid cannot become the first Vassal that cycle. NPC prisoner recruitment bypasses Will only behind an isRivalDemonLord guard and uses the rival_recruitment method. Player ritual and Will guards remain intact.
- Canonical Vassal creation now preserves recruited source progression (including XP curve through save/load and future Vassal XP awards), profile, equipment, skills, Veterancy, stack count and proportional HP. Humanoid/weapon flags flow through Vassal and unit proxy records to existing infiltration and raid paths.
- tests/rival-vassal-recruitment.test.cjs: added regression coverage for deterministic per-slot rolls, retry cadence, all eleven racial modifiers and resulting chances from the 50% base, NPC shortcuts, rank/playstyle selection, humanoid reservation, prisoner personality and Will bypass, stack splitting/progression save-load, world-raid roster projection, 54-turn scheduling, and an actual two-Lord cohort-batch test proving only the recruiting Lord loses AP.
- .github/workflows/tactical-skill-ai.yml: added syntax checking and execution of the new regression suite.
- SYSTEMS.md and DESIGN_DECISIONS.md: documented runtime behavior and lasting design rules.

### Compatibility

- Reuses the existing scheduler, vassals[], army units/proxies and prisoner-history records.
- No new database, save version, schema migration, IndexedDB/cloud protocol or player-facing recruitment behavior was added.
- Existing player recruitment rituals and prisoner Will-breaking remain unchanged.

### Validation

- GitHub Actions run **#52907835309**: [Tactical skill AI checks](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52907835309) — **success** on branch head `989cd84beb53153fa6fbf0ad7ae814b2be4bbcc3`.
- JavaScript syntax check: **passed**. Dungeon UI script syntax check: **passed**.
- Prior validated head: 989cd84beb53153fa6fbf0ad7ae814b2be4bbcc3 passed the full tactical skill AI suite (**779 passed, 0 failed, 0 skipped**). The 50% chance and two-Lord AP-isolation follow-up requires a fresh CI run before this log is considered current.
- No known recruitment-related test failures remain.


## 2026-12-30 — Rebalance rival Demon Lord Vassal recruitment by race

**Status:** Implemented on `feature/rival-vassal-recruitment-20261230`; PR #78 remains open and unmerged.

- Kept the base chance at 50% per vacant Vassal slot and changed only racial percentage-point modifiers: Human −5; Oni +10; Demonic +8; Elf −10; Dwarf 0; Slime +8; Beast +5; Fairy +5; Vampiric −10; Dragon +10; Fallen Angel −15.
- Resulting slot chances: Human 45%; Oni 60%; Demonic 58%; Elf 40%; Dwarf 50%; Slime 58%; Beast 55%; Fairy 55%; Vampiric 40%; Dragon 60%; Fallen Angel 35%.
- Updated the deterministic chance regression to assert both the exact modifier and the exact final chance for all eleven races.
- Updated `IMPLEMENTATION_SPEC.md`, `SYSTEMS.md`, and `DESIGN_DECISIONS.md` so implementation and documented balance values agree.
- No cadence, candidate selection, per-Lord AP commitment/isolation, recruitment flow, player ritual, save field, schema/version, or migration behavior changed.

### Validation

- GitHub Actions run [#52929994671](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/52929994671) on gameplay/test head `8bf531cb23724c760215eb23b5b14a3165dc5280`: **success**; JavaScript syntax and dungeon UI syntax passed; full suite **798 passed / 798 total, 0 failed, 0 skipped** (67.63 seconds).
- The subsequent Implementation Log update is documentation-only; no gameplay or test files changed after the validated head.


## 2026-12-31 — Add Leon Kennedy named story Adventurer

**Status:** Implemented directly on `main`; no pull request opened. Final gameplay and test commits: `481388995e64f9a25aa22c6dcc0cc9d8c1e44e04` and `83817bfa09029466bb393a72dba8e06a9c5cd114`.

### Implemented

- `engine.js`: registered Leon under stable key `leon_kennedy` / ID `story-leon-kennedy`, male, morality 90, in an Old English-origin country. The story spawn resolves Sharpshooter's live class rank and asserts it remains C or D. Generated worlds and the story roster now guarantee Old English alongside the four existing required origins.
- Leon's existing class is `sharpshooter`. His normal SP and Veterancy SP follow Body-first / Power-catch-up priority. At equal ranks Body is selected again. After level 50, a saved `storyProgression.post50SPCycle` cursor rotates ten Body SP followed by ten Power SP.
- `skill-system.js`: added the guaranteed level-50 story specialization from Sharpshooter to the existing SSR `menace` class. The story-promotion validation reads the exact starting rank from the live class catalogue; no duplicate class was created.
- The story weapon policy keeps Pistol as Leon's preference before and after promotion. After level 50, the story dual-wield policy configures Pistol + Axe using the existing `Axe` weapon type. No Hatchet type/item was added.
- Leon uses the existing Flanker behavior (`behaviors: ["flanker"]`), and the behavior is retained through world-battle progression and active combat story-progression synchronization.
- `named-character-portraits.js` maps `leon_kennedy` to the supplied `assets/creatures/named_characters/leon_kennedy.png`; parent and embedded dungeon cache references were refreshed. No image file was generated or replaced.
- Added Leon to the canonical named-story roster, raid snapshots, save/load checks, Old English origin checks, portrait tests, and the existing first-year world-autoresolve protection test. The protection continues to use the existing registered story-character mapping through turn 1,095; player-controlled dungeon combat remains lethal as before.
- Updated `SYSTEMS.md`, `DESIGN_DECISIONS.md`, and this implementation record. `IMPLEMENTATION_SPEC.md` remains the approved requirements/acceptance source.

### Validation

GitHub Actions run [#53059352066](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53059352066) on code/test head `83817bfa09029466bb393a72dba8e06a9c5cd114` completed successfully:

- JavaScript syntax check: passed.
- Embedded dungeon UI script syntax check: passed.
- Full configured Node suite: **799 passed / 799 total, 0 failed, 0 skipped** (55.91 seconds).
- The existing first-year story protection regression includes all nine registered story Adventurers and passed.

### Compatibility and delivery

- No save schema/version, migration, database, IndexedDB version, cloud-save protocol or new persistent table was added. Leon uses existing named Adventurer, `storyCharacters`, `storyCharacterKey`, `classProgression`, `storyProgression`, equipment, behavior and morality fields.
- The existing supplied Leon portrait was reused.
- Changes were pushed directly to `main`; no PR was opened.


## 2026-12-31 — Known Adventurer party and member reference layouts

**Status:** Implemented directly on main.

### Changed files

- diplomacy-ui.js — rebuilt the banner-opened party registry hierarchy and added a separate member profile overlay. The member close action returns to the still-open party registry; summary-only members remain non-interactive.
- diplomacy.css — added the reference-aligned country/government header, three-card National Registry, wider party banner, ten compact party metrics, four-column portrait roster, three-column member profile and responsive tablet/mobile layouts.
- index.html — refreshed the Diplomacy CSS/JS cache tokens.
- tests/diplomacy-party-roster.test.cjs — added coverage for the two reference layouts, member profile close behavior, summary-only roster entries and updated dossier facts.
- SYSTEMS.md and DESIGN_DECISIONS.md — documented the screen hierarchy and the dossier-only information boundary.

### Validation

- GitHub Actions JavaScript syntax check: passed.
- GitHub Actions dungeon UI script syntax check: passed.
- Focused tests passed: “Known Parties cards match the supplied party layout and open a separate character profile”, “Known Party member summaries are shown only after opening the banner modal”, “Reveal All shows level-50 characters in the banner-opened party registry”, and “a later Reveal All replaces stale Known Parties level and class facts in the opened registry”.
- Full suite on the code/test head (165be4cc180ce7d1030c25562019430d0154e233), workflow run [#2750](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53101224856): **816 passed / 820 total**. Its four failures were identical to the baseline run on the user's original main head (20db824e9f489e1720bbabda9f7659a15bff4688), workflow [#2744](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53100405306):
  1. the active creature asset folder contains no non-named image files;
  2. every new Demon Lord starts at 100 HP and Body/Magic rank-ups expand resource pools immediately (expected 125, actual 126);
  3. all currently supplied static named-character portraits map to their exact assets (missing leon_kennedy image asset);
  4. training pairs persist and award 2 XP plus 5% nonlethal HP strain to each member for 15 AP.
- The final documentation-head workflow [#2752](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53101246744) was retried. The first attempt reported 815/820 with an additional creature combat-skill test failure; the retry reported 814/820 with two different combat/AI failures (`Uncaring Slimes prefer Devour...` and `allied human Adventurers can execute unlocked class skills...`). The four baseline failures above remained. These extra combat/AI failures varied between attempts, while the focused Diplomacy tests and both syntax checks passed consistently.

### Compatibility and delivery

- No save fields, save version, migration, game-state schema or persistent record was added or changed. The presentation reads the current country/party/member intelligence dossier facts and reuses the existing party banner assignment and named-character portrait resolver.
- No intelligence visibility or acquisition rules were changed.
- Implementation was committed directly to main, with no PR.


## 2027-01-01 — Demon Lord Stats and Change Equipment reference corrections

**Status:** Implemented directly on `main` following the user's approval. The red rectangles in the supplied Stats reference were treated as placement annotations for rounded controls/tiles, not literal red UI borders.

### Requirements and implementation commits

- Requirements-first specification: `662e7fef63a7e544a675818c2d0f3ee354f979ba`.
- Main UI implementation: `a7fa75d04be6bc901eaca30ad5da9c854eebe64a`.
- Legacy integration/cache compatibility adjustments: `ae5b86f18d2a9f8ca1c69f35f4f7858458b6b43c`.
- Render-order assertion updates: `fb8b8f40ba9a69aaffb1478b52b3164bf85bc9bf`.
- Final summary-label order assertion: `088bf15449112938ddc31ceed855533107a1c19c`.

### Changed files

- `IMPLEMENTATION_SPEC.md` — recorded the approved correction requirements and acceptance criteria before source edits.
- `dev.html` — replaced decorative stars with the real ten-position Veterancy display; removed the Stats-only Wounds and Development controls panels; made Race Selection disappear after race selection; added Demon Lord Kills, Human Kills, Vassal Kills, and unique Total Units Captured tiles beside Level Up Requirements; replaced red annotation-style outlines and white equipment boxes with the established dark rounded tile/button styling and restrained gold selection accents.
- `index.html` — refreshed the embedded `dev.html` cache key while retaining the earlier cache-key prefix for compatibility with existing checks.
- `tests/demon-lord-stats-ui.test.cjs` — added/updated coverage for Veterancy stars, race-selection visibility, removed panels, the four counters, unique capture counting, responsive layout, and Change Equipment styling while retaining Vault/equip transfer and skill-selection checks.
- `tests/player-character-creation.test.cjs`, `tests/demon-lord-races.test.cjs`, and `tests/intelligence-system.test.cjs` — updated existing layout assertions to match the approved Stats page composition and the removal of Wounds/Development controls.
- `SYSTEMS.md` — updated the Stats and Change Equipment screen description.
- `DESIGN_DECISIONS.md` — documented that hand-drawn red boxes in UI references are placement annotations, not literal styling.
- `IMPLEMENTATION_LOG.md` — recorded this implementation and validation.

### Validation

GitHub Actions run [#53125851651](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53125851651) on `088bf15449112938ddc31ceed855533107a1c19c`:

- JavaScript syntax check: passed.
- Embedded Dungeon UI script syntax check: passed.
- Configured Node integration suite: **851 passed / 855 total; 4 failed**.
- The four remaining failures were unrelated to this Stats/equipment task:
  1. The active creature asset folder contains no non-named image files.
  2. The named-character portrait asset test reports the expected portrait set is incomplete.
  3. Existing Demon Lord HP regression expects 125 after Body/Magic rank-ups but observes 126.
  4. Existing unit-training regression expects the “one training pair” rejection but receives the broader “Both units must be alive, available at home, and free of other deployments or training” validation message.
- No Stats UI or Change Equipment regression test failed in this run.

GitHub Pages build and deployment [#53125850691](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53125850691): **success**.

### Compatibility and delivery

- No save schema/version change, migration, new persistent field, parallel capture counter, or inventory store was introduced.
- Veterancy stars and kill totals use existing player/Veterancy records. Captured-unit totals deduplicate prisoner/capture records by the captured character/unit identity so temporary and permanent custody records do not double-count.
- Existing race-selection, Level Up, active-skill selection, equipment eligibility, Vault item transfer, and `E.equipGear()` validation paths remain in use.
- No combat formula, capture rule, equipment rule, or progression rule was changed.
- Changes were committed directly to `main`; no pull request was opened.


## 2027-01-01 — Vassals reference-layout corrections and compact Stats summary tiles

**Status:** Implemented directly on `main` with the user's approval. The Current Vassals and Recruitment renderers now follow the two repository reference images, and the three Stats summary tiles have reduced vertical spacing.

### Requirements-first specification and implementation commits

- Approved requirements and acceptance criteria recorded first in `IMPLEMENTATION_SPEC.md`: [`54e8569`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/54e856918edbc3e79826ddba1fbbfee8619f15a4).
- Vassals renderer/CSS and compact Stats tiles: [`686b342`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/686b3423d03202a866869d811166a546b2115dc5).
- Embedded game cache key: [`548522b`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/548522b0d7c26ad7530634ce41c94b1cf854ac53).
- Vassals UI regression tests: [`b4a46c5`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/b4a46c5b654e33223f9199851451d9e23d8a2386), with assertion refinements in [`449b2ad`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/449b2ad4156826cf7891496508b3118e55b4b5b1).
- Stats compact-tile regression: [`13864e3`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/13864e35660446b085f5039e244cb81e5a3ed932).
- Systems and design documentation: [`0ff8c82`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/0ff8c82713e8e50bd9fe941222827efe94f999ed), [`a3ad1df`](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/commit/a3ad1dff7d05865532ef85bcd2ca7f4f0dc5931b).

### Changed files

- `IMPLEMENTATION_SPEC.md` — recorded the approved requirements before source changes.
- `dev.html` — Current Vassals now shows only the five reference information lines; Change Equipment/Release occupy the upper-right, with stack/tile, Lead stack, standing order, and Deploy controls grouped beneath them at lower-right. Removed the duplicate inner roster heading. Recruitment now has a full-width name search, two-column candidate grid with three visible rows before scrolling, selectable dark rounded tiles, and a separate Vassalize/Resume action column. Candidate tiles show only name/stack quantity, rank, level, and existing Veterancy stars. Selection is transient UI state and is cleared when filtered out or when leaving the Vassals tab. Stats summary tiles have reduced minimum height and vertical padding at desktop and mobile widths.
- `index.html` — refreshed the embedded `dev.html` cache token.
- `tests/vassal-equipment-ui.test.cjs` — added regression coverage for the exact roster details, right-side control layout, limited candidate information, candidate selection/actions, six-visible-candidate scrolling, and dark rounded styling; retained the equipment/process tests.
- `tests/demon-lord-stats-ui.test.cjs` — added desktop/mobile compact summary-tile assertions and updated the cache-token expectation.
- `SYSTEMS.md` — documented the two reference layouts and transient selection behavior.
- `DESIGN_DECISIONS.md` — recorded the interpretation of white/black candidate-tile outlines as placement placeholders, not literal styling.
- `IMPLEMENTATION_LOG.md` — recorded this implementation and validation.
- `.github/workflows/tactical-skill-ai.yml` required no change; it already runs both affected UI test files.

### Validation

GitHub Actions run [#2855](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53130460990) on implementation/test head `449b2ad4156826cf7891496508b3118e55b4b5b1`:

- Repository JavaScript syntax check: passed.
- Embedded Dungeon UI script syntax check: passed.
- Configured integration suite: **853 passed / 858 total; 5 failed**.
- All Vassals and Demon Lord Stats UI tests passed. The five failures were outside this change:
  1. The active creature asset folder contains no non-named image files.
  2. The named-character portrait asset test reports an incomplete portrait set.
  3. The creature active-skill combat test did not execute the expected unlocked skill in this run.
  4. The existing Demon Lord HP regression expects 125 after Body/Magic rank-ups but observes 126.
  5. The existing unit-training regression expects the one-pair validation message but receives the broader availability/deployment validation message.
- A source-level verification harness also passed all 25 assertions from the two affected UI test files and parsed the embedded `dev.html` script successfully.
- No separate GitHub Pages deployment run was returned for this push-triggered workflow. The current-main game link is provided with this log entry in the delivery message.

### Compatibility and delivery

- No engine file was changed. No save schema/version, migration, persistent field, inventory record, or game-state format was added or changed.
- Candidate selection and search remain local transient UI state; existing Vassal eligibility, Vassal Process, Domination challenge/resume, equipment, Release, stack assignment, standing orders, and Deploy APIs remain authoritative.
- Candidate Veterancy rendering reads only existing character fields and does not initialize Veterancy records.
- Changes were committed directly to `main`; no pull request was opened.

## PR #91 follow-up bug repairs — Group 1 checkpoint (2027-01-01)

**Approval:** User approved repair of the seven remaining failures in the historical final Actions run #53212033137. Active requirements are in the follow-up section of `IMPLEMENTATION_SPEC.md`.

### Completed in this group

- `tests/body-part-inspection-removal.test.cjs` — replaced the invalid assertion that the entire `assets/creatures` root must contain no image files. The live UI still references `assets/creatures/demon_monarch.png`; that actual asset exists and is retained. The test now checks the referenced art is present, named-character portraits remain in their canonical folder, and obsolete `creature_zones.js` inspection metadata remains removed. Corrected the Leon filename expectation to `leon_kennedy.png`, matching the canonical path documented in `SYSTEMS.md`.
- `tests/demon-lord-races.test.cjs` — corrected the Body-rank-up expectation from 125/105 to 126/106. This follows the unchanged source formula: 100 base HP × 1.25 D-rank Body multiplier × 1.006 from two lifetime Body SP = 125.75, rounded to 126; absolute missing HP remains unchanged.
- Commits: `267b92a9e165d4780d64717a8304808a2e175e0c`, `1e482fb2780861e36b8ea3ae2664cb6276231a90`.

### Validation and compatibility

- **Tests NOT RUN — deferred until all approved repair groups are complete, per user instruction.**
- No runtime/gameplay code changed in this group. No creature art was deleted. No save schema, persistence, IndexedDB, cloud-save or migration changes.
- Remaining failure categories: End Turn error propagation/page wiring, Worker cache key mismatch, ORDER fixture dispatch isolation, and Unit Training duplicate-validation order.

### Next action

Implement the End Turn iframe-to-parent error report and align the Worker cache key with the shared rival-runner version; then checkpoint before the next group.

## PR #91 follow-up bug repairs — Group 2 checkpoint (2027-01-01)

### Completed in this group

- `dev.html`: extended the existing action error boundary with an optional error callback. The embedded `dungeon-world-turn` handler now posts a structured `dungeon-world-turn-error` message to its parent iframe when `E.endTurn(state)` throws; the ordinary embedded error display remains intact.
- `index.html`: the parent message handler now logs and surfaces `World End Turn failed:` and labels the current status as a failed turn rather than treating the request as a successful turn. The authoritative engine turn path remains `E.endTurn(state)` in the embedded frame via `advanceTurn()`.
- `index.html`: updated the Worker URL cache query so the page's `rival-runner.js`, the `rival-worker.js` request, and the runner import inside the Worker all use `dungeon-master-convergence-20270101-1`.
- `tests/combat-turn-regression.test.cjs`: added source-contract assertions that the embedded frame sends and the parent receives the structured world-turn error.
- Commits: `33f8c7d57987748bce6a4f0e3ad0ca665ec85b3e`, `6ba33a76ea58d7460c943d276f939ff30eeba973`, `fb24828f82025d7fbd3aa7cabbc0816c46216ae8`.

### Validation and compatibility

- Source review confirms the parent listener and child sender are both present and all three rival Worker/runner cache keys match. This is **source inspection only**, not a test result.
- **Tests NOT RUN — deferred until every approved repair group is complete, per user instruction.**
- No world-turn engine logic, outcome calculation, game-state persistence, save schema, IndexedDB, cloud-save or migration behavior changed.

### Next action

Make the ORDER intelligence-report integration test deterministic by preventing unrelated countries' parties from consuming its daily dispatch allowance. Checkpoint before changing Unit Training.

## PR #91 follow-up bug repairs — Group 3 checkpoint (2027-01-01)

### Completed in this group

- `tests/strategic-lifecycle-integration.test.cjs`: the ORDER intelligence-report dispatch test now marks every party other than the selected reporting ORDER party inactive for this isolated scenario, then asserts that the selected party is the only active party. This prevents owner-country parties, which are legitimately allowed to know their own dungeon, from consuming the shared daily dispatch quota before the ORDER party's post-report decision.
- The test still performs the real ORDER scouting operation, waits for its due turn, verifies that the country-owned report and dossier make the dungeon known only to that country, and then runs the actual scheduler on the next eligible day to require dispatch by that same ORDER party.
- No production scheduler, visibility, mission-selection, weighting or daily quota logic changed.
- Commit: `86d78e42e2fc3a6dea1d218a1882752c0af6fa9c`.

### Validation and compatibility

- **Tests NOT RUN — deferred until all approved repair groups are complete, per user instruction.**
- Test fixture only; no gameplay or save/persistence behavior changed.

### Next action

Reorder Unit Training duplicate-membership validation ahead of generic availability validation, preserve the remaining checks, then checkpoint before final testing.

## PR #91 follow-up bug repairs — Group 4 and implementation-complete checkpoint (2027-01-01)

### Completed in this group

- `engine.js` — `assignUnitTraining` now checks the selected valid member IDs against existing training pairs before checking the broader availability/deployment predicate. Already-paired members receive the specific one-pair error; unrelated availability, home, status, battle and record checks remain in place.
- `tests/unit-training.test.cjs` — the duplicate-pair regression now checks both selected-member orders.
- Commit: `cace6dc0f6a6733a7d456ceb1f24bf6bc6eeda1d`, with regression test in `d2256ff31d9ab2b392822f5c05d39605a5872706`.

### All approved repair groups implemented

1. Live creature art / named-character portrait assertion correction and Demon Lord HP formula expectation correction.
2. Parent/iframe world End Turn error reporting and shared page/Worker cache key.
3. Deterministic ORDER intelligence-report dispatch fixture.
4. Unit Training duplicate-pair validation order.
5. Documentation/spec/handoff checkpoints for each group and final validation readiness.

### Final validation gate

- Implementation scope is complete at source/test level.
- **Tests have remained NOT RUN throughout implementation, as instructed.**
- Next action is to run the final affected syntax and focused tests, then the configured full repository workflow. Record exact tested head and all results before making any merge recommendation.
- No save schema/version, IndexedDB, cloud-save protocol, persistence format or migration changes were made.

## PR #91 follow-up bug repairs — final validation findings and additional corrections (2027-01-01)

### First final-gate run

GitHub Actions run [#53214047756](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53214047756), tested PR head `200e50be7a5a0f0aacd34eaed0851ba6b9115272`:

- JavaScript syntax stage: PASSED.
- Embedded dungeon UI script syntax stage: PASSED.
- Full Node suite: **979 passed / 981 total; 2 failed**.
- The previous asset/portrait, Demon Lord HP, End Turn source contract/cache key, and duplicate-pair validation failures no longer failed.
- Two additional issues were exposed:
  1. The ORDER integration target still specified `ownerDemonLordId`, which correctly activates the independent pre-day-31 ORDER travel restriction. The test is intended to isolate intelligence-gated visibility, so its target must be Chaos-owned without being a Demon Lord-owned tile. No production travel rule is changed.
  2. The existing `unitTraining` runtime state was not in the engine save allowlist. This prevented the already-documented persistent training assignments from surviving save/load. The fix adds the existing optional state key to the format-version-2 save payload; format version remains 2, and older saves without this field continue to load with an empty pair list. No migration is introduced.

### Additional corrections after run #53214047756

- `engine.js`: added the already-existing `unitTraining` field to the `save(s)` allowed state keys.
- `tests/unit-training.test.cjs`: assert the serialized format-version-2 payload contains the active pair, then load it and verify persistence.
- `tests/strategic-lifecycle-integration.test.cjs`: removed `ownerDemonLordId` from the synthetic target so its route is legal for an early-game ORDER party; retains Chaos ownership and report-specific knowledge. The test also isolates the country-level contract path and includes concise scheduler/party diagnostics if it still fails.
- `SYSTEMS.md`: documented the optional field and the backward behavior for old saves.
- `IMPLEMENTATION_SPEC.md`: updated the approved repair scope and compatibility description to explicitly allow this optional field without a version bump/migration.
- Commits: `fa010fe91299162acfe66fb5412e1cf67534d2e5`, `023a0dcd842811894d0a6d99e6951c9f06376c0a`, `edbafa8f3b147babf966f26d9e618cca99b62399`, `3d6b7d57360736f51b5d4db92a2f2357d3d2bd05`, `3a9079b681b05f0da7535b66c84fa3e718796288`, `26ac70ac8d0523560a4c69e254cc1cd535ffa269`.

### Current validation state

- The first validation attempt is not the final result. The additional corrections above have not yet been tested.
- Next action: checkpoint the current files, then run the full PR workflow again on the new head and inspect any remaining failures.
- Compatibility: no version bump, IndexedDB/cloud protocol change, migration, or deletion of existing fields. `unitTraining` is now a backward-compatible optional member in the existing version-2 state object; older saves remain valid and initialize no active pairs.

## Final validation — PR #91 remaining bug repairs (2027-01-01)

GitHub Actions run [#53214777996](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53214777996), tested feature head `cfdb218a641770958bc20f47930c148d85157494`:

- **JavaScript syntax:** PASS.
- **Embedded dungeon UI script syntax:** PASS.
- **Full configured Node test suite:** **981 passed / 981 total; 0 failed** (65.6 seconds).
- Workflow job `tactical-skill-ai`: SUCCESS.

### Cleared issues

All seven failures from historical run #53212033137 and both issues exposed on the intermediate run #53214047756 are clear. This includes protected live creature asset assertions and canonical portrait filename; Demon Lord HP expectation consistent with the unchanged formula; child-to-parent End Turn error reporting; matching Worker/runner cache keys; legal/intel-only ORDER dispatch fixture; duplicate Unit Training validation order; and persistence of active Unit Training pairs through the existing version-2 save payload.

### Final compatibility and delivery state

- `unitTraining` is an optional field in the existing format-version-2 state payload. The format version did not change. Old saves lacking this optional field continue to load; no migration is required.
- No IndexedDB schema/version change, cloud-save protocol change, existing field deletion, or destructive migration.
- No existing creature sprites or named-character portrait assets were removed.
- No production Demon Lord HP formula, ORDER travel/visibility restrictions, or daily dispatch quota was weakened.
- PR #91 is still open and draft, based on `main` at `933652065b29bcce9670ce125b557393bafa9e22`. It has not been merged; no write to `main` was made.
- **Merge readiness:** The configured required workflow is green on the current PR head. Await the user's explicit merge authorization before merging.

## Final-head flake found after the 981/981 code run — corrective test isolation (2027-01-01)

Run [#53215080048](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53215080048), on PR head `70ac6b9af5faaef59dc858e0f46c373dca8dd8d0`, passed both syntax stages and reported **980/981 passed, 1 failed**. The only failure was `creature active skill executes in combat and applies damage` in `tests/creature-evolution.test.cjs`.

The failing fixture used 10 BP after battle setup, allowing both the explicitly unlocked 1-BP active skill and a separate basic attack to compete in the AI's intentionally weighted tactical action selection. The test was asserting that the skill would always win that weighted choice, although its purpose is skill execution/damage rather than relative action preference. That made the test nondeterministic across randomized generated unit IDs/seeds.

Correction in commit `cf138e7fa5e88303ecdce52f0bff941457dbf1e8`:
- Test now explicitly verifies the selected skill is present in the creature's unlocked combat skill pool.
- Set the test creature's order to `chase` so it will engage the adjacent target without relying on the guard-engagement heuristic.
- Set the creature's per-turn battle-point capacity to the skill's 1-BP cost. This leaves the skill as the only affordable attack action; the separate basic attack still costs 2 BP and is not available.
- The real `E.nextBattleTurn` creature skill selection, cost resolution, hit resolution, damage and combat logging paths remain under test. No production combat logic or balance changed.

**Validation:** this test correction has not yet been re-run. Rerun the complete PR workflow on the final commit after the documentation checkpoint.

## Final exact-head validation after all corrective fixes (2027-01-01)

GitHub Actions run [#53215674461](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53215674461), tested source/test commit `cf138e7fa5e88303ecdce52f0bff941457dbf1e8` (all repair code and tests complete; documentation-only follow-up commits subsequently recorded the result):

- JavaScript syntax check: PASS.
- Embedded dungeon UI script syntax check: PASS.
- Full Node suite: **981 passed / 981 total; 0 failed**.
- Workflow job `tactical-skill-ai`: SUCCESS.

The active creature-skill combat test now has a deterministic fixture: it confirms the explicitly unlocked skill is in the action pool, uses Chase to ensure engagement, and gives the actor exactly the 1 BP needed for that skill, leaving the separate 2 BP basic attack unavailable. It still exercises the real `nextBattleTurn` skill choice/execution, damage resolution and combat log. No production combat code changed.

All seven originally reported failures, both latent failures found in the first final run, and the later intermittent creature-skill test failure are resolved. No remaining failures were reported.

### Merge readiness and compatibility

- The required configured workflow was green on the final source/test head. The following commits only update project documentation to record this result.
- Unit Training assignments are serialized through optional `unitTraining` state in the existing format-version-2 save payload. No save version bump, migration, IndexedDB schema change, cloud-save protocol change or destructive migration; legacy saves without the optional field remain valid.
- The existing creature sprites and named-character portraits remain in place. Demon Lord HP formula, ORDER travel/visibility restrictions, and dispatch quotas are unchanged.
- PR #91 remains open, draft and unmerged. No write to `main` was made; await explicit user authorization before merging.
