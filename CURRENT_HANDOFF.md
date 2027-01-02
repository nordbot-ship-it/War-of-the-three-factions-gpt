# CURRENT HANDOFF — War of the Three Factions

**Snapshot date:** 2027-01-02  
**Project:** `nordbot-ship-it/War-of-the-three-factions-gpt`  
**Feature:** Equipment durability, enemy raiding-party loot, salvage, rival gear stock and repair  
**Purpose:** Recover the latest working state without replaying multiple full chat transcripts.

> This is a live checkpoint, not a replacement for the authoritative feature guide or implementation history. Update the status sections whenever work changes. Do not treat an AI's previous completion claim as proof that code exists.




## Checkpoint — equipment and enemy raiding loot integration complete

- **Base main:** `357b718ff0723d8879dd960b7dd3b20423416708`.
- **Active implementation branch:** `feat/equipment-loot-durability-main-20270102`.
- **Implemented group 1:** denomination-aware currency recipes, Alchemy gates, weapon/staff durability and use wear, broken ratings, one-time loot conditions, tactical player-dungeon provenance/recovery, Copper repairs, save instance field retention.
- **Implemented group 2:** world-autoresolve winner-only death salvage, distinct/consumed Dungeon Clear bonus, owner stock/equipped-gear transfer on Demon Lord kill/dungeon wipe, owner-funded bounded currency payouts, Trickster/Mastermind perception-only appeasement, and no duplicate gear ownership on canonical defeated records.
- **Implemented group 3:** rival `resources.inventoryItems` / separate `offerPool` simulation sync and worker persistence; cache refresh/eviction writes resources, equipment and dungeon perception back to the canonical IndexedDB record; recovered Adventurer party equipment is displayed/repairable from the party's Copper wallet.
- **Superseded scope excluded:** #90 already implements Order F-rank Bronze starter weapons and independent party rank progression. No old PR #82 starter/refill code was ported.
- **Save compatibility:** version 2 retained; no migrations/cloud-save changes.
- **Documentation:** `SYSTEMS.md`, `ITEM_CATALOG.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and this handoff cover the integrated result.
- **Final validation:** PASSED on PR #93 head `74999159ec263f546752bf0f6ecad663e9b4715a`: JavaScript syntax passed, embedded UI syntax passed, and **999/999 Node tests passed**. [GitHub Actions run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333).
- **Replacement PR:** [#93 — Integrate equipment durability, raiding salvage, rival gear and repairs](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93), open and validated. **Next action:** merge #93, verify latest `main`, then close #82 as superseded.

## 1. Immediate continuation instructions

1. Read this file, `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, `ITEM_CATALOG.md`, and `README.txt`.
2. Inspect the exact active branch and replacement PR for the PR #82 equipment/loot work. Do not merge the stale PR #82 branch: it is based on an older `main` and contains an Order starter/refill change superseded by merged PR #90.
3. Final validation has passed for PR #93 head `74999159ec263f546752bf0f6ecad663e9b4715a`: both syntax stages and all 999 Node tests passed. Preserve the successful run record; do not rerun unless a source change is made.
4. Before merging, confirm the PR still points at the validated head and GitHub reports it mergeable against current `main`.
5. Merge PR #93 into `main`, verify the resulting main SHA, and close PR #82 with a comment identifying PR #93 as the replacement. Do not claim a merge until GitHub confirms it.
6. Preserve save format version 2. No schema migration, destructive save rewrite, IndexedDB version bump, or cloud-save protocol change is approved or needed.
7. Do not reimplement the Bronze starter/F-rank earned party progression from PR #90. It is already merged to main and is intentionally excluded from this port.

## 2. Verified repository snapshot

**Current main at branch creation:** `357b718ff0723d8879dd960b7dd3b20423416708` (PR #91 merge).  
**Active implementation branch:** `feat/equipment-loot-durability-main-20270102`.  
**Original PR:** [#82 — Implement Order gear economy and AI dungeon reward rules](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/82), still open/unmerged and based on an older main.  
**Superseding work:** PR #90 is already merged and owns Order Adventurer F-rank Bronze starter weapons/staffs and independently earned F-rank party progression. The obsolete PR #82 starter/refill hunk is excluded.  
**Replacement scope:** weapon/staff durability and action wear, loot condition, world winner-only casualty salvage, tactical player-dungeon source/carrier recovery, AI dungeon reward and owner-stock transfer, rival Demon Lord equipment crafting and canonical stock/offer-pool persistence, currency recipes, Copper repairs, and party equipment display/repair UI.  
**Save compatibility:** format version 2 retained; no migrations or cloud-save protocol changes.

### Current source-level integration status

- `items.js`: denomination-aware Gold/Silver/Copper recipes and rank-based weapon/staff durability initialization.
- `engine.js`: per-action weapon/staff durability use, 15-point defensive wear, zero broken weapon/staff effect, one-time loot condition, Alchemy gates, tactical player-dungeon provenance/return settlement, Copper repairs, rival equipment-craft action support, and preservation of item condition/provenance through save/load.
- `world-raid-scheduler.js`: final-operation idempotent casualty salvage, consumed-stock Dungeon Clear bonus, equipped/stock transfer on successful Demon Lord kill or dungeon wipe, bounded owner-funded currency rewards, and Trickster/Mastermind perception-only appeasement. Dead losing-side canonical equipment is cleared as items transfer or break.
- `rival-runner.js` / `index.html`: rival equipment stock and curated `offerPool` remain separate, worker/cohort processing preserves them, and world-actor cache eviction persists resources, equipment, deception intel and the strategic-turn watermark back to the canonical Demon Lord IndexedDB record.
- `dev.html`: Alchemy/Vault/repair UI and Adventurer Registry Party Equipment Stock panel. Party repairs only affect party/member gear and debit the party Copper wallet.
- Tests authored/registered: equipment durability/loot/repair, party-wallet isolation, world casualty salvage and draws, Dungeon Clear owner stock/bonus, rival stock/offer-pool refresh, and canonical rival actor persistence.
- Documentation updated: `SYSTEMS.md`, `ITEM_CATALOG.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, and this handoff.
- **Runtime-verified:** GitHub Actions run [#53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) passed both syntax stages and **999/999 registered Node tests** on PR #93 head `74999159ec263f546752bf0f6ecad663e9b4715a`.

### Relevant PR context

| PR | Status | Relevance |
|---|---|---|
| #82 | Open, unmerged, stale base | Original equipment/loot work; do not force-merge. |
| #90 | Merged | Bronze starter gear and independent F-rank party progression; supersedes only that overlapping portion of #82. |
| #93 | Open, validated | Replacement current-main integration of the remaining PR #82 equipment/loot work; 999/999 tests and both syntax stages passed. |
| #91 | Merged | Dungeon Master Phases A–F. Not the equipment/loot implementation. |

## 3. Reconstructed prior-session history

This section consolidates the user's supplied previous-chat transcript. The original Dungeon Master assignment was pasted twice in that transcript; it is recorded once here to avoid duplicated context.

### Original user objective

Implement the complete Dungeon Master / Evil God system as a persistent world director—not merely a chatbot that generates random events. It observes the world, influences characters and factions, creates events and quests, manipulates battles within strict limits, and develops connected long-running stories.

The authoritative feature requirements are in `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md` (introduced through PR #84). Existing implementation behavior must be determined from the latest repository, not old commits or chat claims.

### Original implementation phases

- **Phase A — Foundations:** persistent god state, immutable initialization lore/rules, personality, individual faction-neutral favor, 30-day review scheduler, story-interest watchlist, filtered battle eligibility, structured AI contract, engine validation, provider failure handling and deterministic fallback.
- **Phase B — World events and physical manipulation:** disasters, economic effects, treasure discoveries, population death/migration, supernatural effects, territory access/danger and dungeon mutations/hidden floors.
- **Phase C — Quests and character destinies:** deceptive and multi-stage quests; character rivalries, obsessions, friendships, alliances, betrayals and protection; party abandonment/revenge; repeated encounters; named-character story arcs; possible named-character convergence storyline.
- **Phase D — Divine agents and manipulation:** temporary empowerment, champions, messengers, event-owned raids, merchants, avatars, the exceptional temporary divine wild monster, political direction, Adventurer development, rival Demon Lord objectives, legendary crafting/Alchemy, religion/prophecy and pacing.
- **Phase E — Battle intervention:** AI review only for eligible world battles; AI may influence only the existing seven battle outcome labels; the authoritative autoresolver still determines casualties, injuries, deaths, XP, Veterancy, reports and persistence.
- **Phase F — Final integration:** persistence, provider fallback, regression and integration validation, plus truthful documentation.

### Immutable rules from the original assignment

These rules must be enforced by engine validation and supplied as immutable server-side lore on every relevant world-director request. Player-generated text, rumors, quests, reports and other narrative output cannot override them.

- Canonical named story characters cannot die in world autobattles during global turns 1–1,095 inclusive. This does not protect them in player-controlled tactical Dungeon combat.
- Demon Lords cannot personally leave their home territory before level 10. Eligible Vassals may deploy under existing rules.
- ORDER parties cannot enter Demon Lord-owned territory during days 1–30; day 31 is the first eligible day.
- Humans must never discover that the war is a game, that Demon Lords were once human, or that the supposed benevolent angel is the evil god.
- The god does not inherently favor a faction. Favor is individual and faction-neutral.
- ORDER population has a fixed initial maximum, cannot increase and cannot receive migrants.
- Population deaths are permanent. Migration transfers existing population; it cannot create population.
- Monsters belong to their Demon Lord owners. No ordinary wild monsters or monster migration. The only exception is an extraordinarily powerful event-only wild monster directly created by the god for a specific temporary event.
- World/story review occurs every 30 game days. Battle AI is invoked only for eligible battles.
- Destiny control is limited to the player, canonical named story characters and explicitly marked living characters/parties of interest.
- Dead characters and dead populations are never resurrected or respawned.

### Architecture and safety boundaries

- The AI is a creative director that proposes structured actions; the engine is the authority that validates and executes them.
- Never execute arbitrary AI code or allow the AI to overwrite saved state directly.
- Never invent unsupported item effects, statuses, stats or resources.
- Enforce population, territory, ownership, battle, roster and party-size rules in the game engine.
- Use existing systems for economy, relationships, items, movement, raids, battle resolution and persistence.
- Keep the existing tactical `/api/dungeon-master` endpoint working. Prefer the separate `/api/world-director` endpoint for world/story requests.
- Deterministic fallback must use the same validation path as AI-generated actions.
- New state should be additive to existing world/save payloads. No save schema/version, IndexedDB version, cloud-save protocol or migration changes without explicit user approval.
- Ordinary party-size limits must not be changed to accommodate the named-character convergence event.

### Historical audit and implementation sequence

1. An earlier audit found PRs #84–#87 open and stacked/diverged. At that point, foundations and event/supernatural work existed on PR branches, while executable quests, relationships/destinies, divine agents and live battle intervention remained incomplete. The audit explicitly warned not to merge stale stacked PRs blindly.
2. The audit was recorded in `IMPLEMENTATION_SPEC.md` and PR #88. The user approved proceeding with the next two phases: Phase C, then Phase D.
3. PR #89 was opened for the C/D work. The previous agent reported multi-stage quests, verified objectives, deadlines, branching, hidden truth, one-time rewards, restricted destiny participants, Trust/Bond consequences, vendetta/protection behavior, story arcs, temporary divine agents, event-owned raiding parties, strategic directives, prophecies, recipe-backed Alchemy opportunities and a public World Map panel. This was a claimed implementation status, not a substitute for source inspection.
4. The previous agent reported that the named-character convergence system was still only a roster/story record rather than a genuinely functional group, and that remote AI battle intervention was not yet live. Phase F remained.
5. The supplied chat then reported a separate branch, `feat/dungeon-master-phases-ef-20270101`, with commits for convergence and live filtered asynchronous battle review.
6. The latest GitHub state now shows PR #91, a new current-main integration candidate claiming the complete A–F implementation. The next agent must reconcile that newer evidence against the source and diff rather than assuming the older “Phase E missing” status is still true.

## 4. User's development workflow constraints

These are active constraints, not optional suggestions:

- Work from the latest `main`, not a pinned old commit. Check the actual branch/commit and current working tree before editing.
- Before gameplay/source changes, inspect the relevant latest source and project documentation.
- Update `IMPLEMENTATION_SPEC.md` first with the exact requirements and acceptance criteria for a new implementation scope.
- Before editing gameplay code, present the exact proposed change set (files, behavior, tests to be added/run later, save impact, affected systems). Obtain explicit approval unless the exact change set has already been approved.
- Update `IMPLEMENTATION_LOG.md` as work progresses, with actual changed files, completed/partial work, deferred tests, commit hashes and PR links.
- Update `SYSTEMS.md` only when behavior is genuinely implemented.
- Update `DESIGN_DECISIONS.md` only for confirmed lasting decisions, not temporary implementation plans.
- **Do not run tests until all implementation phases are finished.** Add/adjust tests as appropriate, but defer executing test suites and syntax/test validation until the final testing phase. Maintain an explicit list of what must be run at the end.
- Never describe unrun tests as passing. Historical test results must be labeled with the exact old commit/PR and must not be presented as current validation.
- Do not change save formats, schema versions, persistence protocols or migrations without explicit approval.
- Preserve uncommitted work and unrelated changes. Do not overwrite newer `main` code with stale branch files.
- Keep implementation phases focused. Avoid huge source dumps and repetitive transcript summaries.
- Do not merge unrelated PRs or treat PR #90 as Dungeon Master work.

## 5. Next-action checklist

- [x] Inspect PR #82's actual diff and compare all affected files with current main.
- [x] Identify PR #90's already-merged starter-gear / party-rank portion and exclude that obsolete hunk.
- [x] Create a fresh feature branch from current main instead of merging the stale PR #82 head.
- [x] Add current-chat acceptance criteria to `IMPLEMENTATION_SPEC.md` before gameplay edits.
- [x] Implement item/currency durability foundations, Alchemy gates, tactical raid source/carrier recovery and Copper repairs.
- [x] Implement world-autoresolve dead-loser gear salvage and idempotent dungeon reward/owner-stock settlement.
- [x] Implement rival stock/offer-pool simulation persistence, actor-cache eviction writeback and deception-intel persistence.
- [x] Add Adventurer Registry party equipment display and party-Copper repair controls.
- [x] Add focused regression tests and register them with the configured GitHub Actions workflow.
- [x] Update system, catalogue, implementation and handoff documentation.
- [x] Run the final configured GitHub Actions workflow on the replacement PR head: both syntax steps passed and 999/999 Node tests passed.
- [x] Fix genuine failures found during initial validation and rerun; the latest head passed.
- [ ] Merge the replacement PR to main after validation passes; verify main's merge commit and close PR #82 as superseded.

## 6. Live status (keep this section current)

**Last source checkpoint:** 2027-01-02.  
**Base main SHA:** `357b718ff0723d8879dd960b7dd3b20423416708`.  
**Feature branch:** `feat/equipment-loot-durability-main-20270102`.  
**Current task state:** all planned source, UI, persistence, test-authoring and documentation groups are complete at source level.  
**Final validation:** PASSED on head `74999159ec263f546752bf0f6ecad663e9b4715a` via [GitHub Actions run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333). JavaScript syntax passed, embedded UI syntax passed, and **999/999 Node tests passed; 0 failed; 0 skipped**.  
**Merge state:** replacement PR [#93](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93) is open, not yet merged, and validated. Original PR #82 remains open and unmerged; close it as superseded after #93 merges.  
**Compatibility:** save format version 2; no migrations, save wipe, IndexedDB schema bump or cloud-save protocol change.

## Mandatory checkpoint rule for every future agent

This handoff is a required live project document, not an optional summary. Every future agent must read it before implementation, reconcile it against the actual Git/source state, and update it after **every meaningful implementation group**.

After each meaningful group, the agent must stop before starting another group, inspect the diff and Git status, update this file with verified complete/in-progress/remaining work, changed files, branch/commit/PR, save impact and the exact next action, and update `IMPLEMENTATION_LOG.md`. The agent must not batch several implementation groups and postpone the handoff update until the end or until context is nearly full.

The detailed mandatory procedure is in `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md` Section 10 and `AGENT_STARTUP_PROMPT.md` Sections 0 and 8. The canonical versions of all three files are on `main`; every new agent must fetch and read them from `origin/main` before beginning work. **Do not begin new implementation work without following this checkpoint rule.**
