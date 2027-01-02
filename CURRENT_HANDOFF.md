## Active checkpoint — Talk To The Evil God implementation authorized (2027-01-02)

- **Current main at approval:** `06d3b3c416d682d6f20d17e4f7445ce7c6d23893`.
- **Feature branch:** `feat/evil-god-player-chat-main-20270102`; PR [#94](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/94) remains OPEN / DRAFT.
- **Approval:** user has approved implementation of the Talk To The Evil God scope. Preserve no-merge-without-explicit-permission and skip tests until the very end.
- **World DM only:** all player chat goes through `/api/world-director`; never route through or change tactical `/api/dungeon-master`.
- **New-game identity:** AI chooses a unique name per new game; persist as `world.dungeonMaster.godName`; reuse after save reload and pass to every later world-DM prompt.
- **AI-selected favor gates:** during the same initialization, AI chooses four integers: ordinary additional questions 20–35; Favored One status 45–65; specific action requests 60–85; Ultimate Chaos Champion request 85–100. Persist as `world.dungeonMaster.playerChat.favorThresholds`, pass back on every later prompt, and do not change within that save. Validate ranges and completeness; no hard-coded defaults.
- **Ultimate Chaos Champion:** the player asks to become the god's champion at the fourth threshold. Reuse only existing supported champion/agent/action systems; no invented combat mechanic.
- **Other approved feature requirements:** one eligible free mechanics question and +10 player SP gift; existential-lore deflection and exact provider failure text; +10 initial SP and one max-confidence local neighboring dungeon intelligence report per rival; +10 favor for verified player-participating DM quest completion; bounded player-behavior observations in the existing 30-day review; Title Case god speech; visible persistent AI event log; allowlisted divine actions; save v2.
- **Branch alignment:** comparison at approval showed feature branch diverged from main (9 ahead / 18 behind). The source branch must be reconciled onto the latest main, with all current main changes preserved, before gameplay edits.
- **Checkpoint changed so far:** spec first, then implementation log and handoff. No gameplay source files changed yet.
- **Tests:** NOT RUN; defer all test/syntax runs until all implementation groups are complete.
- **Next:** reconcile branch and re-inspect current source/docs, then implement one checkpoint group at a time. No merging.

---

## Clarification — AI chooses and remembers its name per game (2027-01-02)

- User rejected the hard-coded `Vaelzhar` name. The world-DM AI must choose its own name during each new game's initialization.
- Persist the choice as `world.dungeonMaster.godName` in the existing game save. Pass that saved identity into every subsequent world-DM prompt so the model consistently refers to itself by the name chosen for that world.
- Reloading the same save keeps the name; starting a separate new game triggers a fresh name choice. No shared mutable source-code file and no save-format migration.
- If the AI provider is unavailable before the name is generated, do not substitute a hard-coded name; use the established unavailable response and retry initialization when possible.
- Only documentation has been updated. This clarification does not authorize gameplay source changes; the rest of PR #94's proposed scope still needs explicit approval.

---

## Active checkpoint — Talk To The Evil God player-chat feature (2027-01-02)

- **Latest main:** `9dca470dbcfaf8b0113574278ec3a1fc6881930f` (new Vassalize test commit arrived after the initial source audit).
- **Initial audit/base:** `b027728b163f6daf052f44bc275d7112d82a095d`.
- **Feature branch:** `feat/evil-god-player-chat-main-20270102`; initial branch head `f2500bf8950bda4a9075795c116735aa87aeb473`.
- **PR:** [#94 — Talk To The Evil God — player chat, favor and divine requests](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/94), OPEN / DRAFT, documentation-only. No gameplay implementation started. Before approved source edits, reconcile the branch with latest main and re-audit the changed files.
- **User-confirmed critical routing:** all player conversation must use the world Dungeon Master at `/api/world-director`, never the tactical combat AI at `/api/dungeon-master`.
- **Verified systems:** Dungeon Master favor (0–100, neutral 50), current SP wallet (`player.sp`), quest reward receipts, temporary champion/agent kinds, existing battle blessing/curse profiles, four divine-field profiles, dungeon mutation/manifestation actions, `GameEngine.addDemonLordIntelReport`, and the canonical `world.intelligence.demonLord.dossiers.dungeons` store.
- **Proposal:** the new leading section of `IMPLEMENTATION_SPEC.md` defines the tab after TEST, one eligible free mechanics question, deflection and name exceptions, AI-selected per-game god name persisted in the save/favor thresholds, +10 player SP, rival +10 SP/local intelligence, champion/power requests, Title Case output, connection/error feedback, unified event log, test plan and save constraints.
- **Proposed defaults, not approved balance rules:** no fixed name (the world-DM AI chooses one for each new game and the saved world reuses it); favor 70 for conversation, 85 for powers, 90 for champion. Champion interpretation is a temporary existing-system champion sent to aid the player in world battle.
- **Current branch changes:** `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `CURRENT_HANDOFF.md` only. No gameplay source files modified.
- **Approval gate:** wait for the user's approval/corrections to the exact gameplay change set before editing gameplay files.
- **Testing:** NOT RUN — defer until the entire implementation is complete, per user instruction.
- **Save boundary:** preserve v2; additions only under `world.dungeonMaster` and existing rival records; no migration, save wipe, IndexedDB change or cloud protocol change.
- **Next action:** obtain user approval/corrections to the detailed proposed source list and defaults in the leading IMPLEMENTATION_SPEC section. Then reconcile against current main before gameplay edits. Do not merge.

> The separate Vassalize/shared creature-HP request remains paused and unapproved below; do not mix it into this feature or silently resume it.

---

## Paused independent request — unified Vassalize + shared creature HP (2027-01-02)

- **Current base:** latest `main` at `18aeee046ddd6131b77fce093b48e2d654b40b45`.
- **Previous phase:** the preceding nine-defect phase is closed and its exact-head validation is recorded in the spec/log; do not replay its equipment, portrait, mobile selector or size-derived BP fixes.
- **New user clarification:** (1) all vassalization paths, including prisoner Force Vassal and paused challenge resume, must enter through the single Vassals > Recruitment **Vassalize** button; (2) the approved Body/level/Veterancy HP formula applies to every creature, not only humans and Demon Lords.
- **Documentation:** new explicit acceptance criteria and a proposed file/system list have been added at the top of `IMPLEMENTATION_SPEC.md`.
- **Source audit findings:** `engine.js` already centralizes race eligibility in `vassalRecruitmentStatus`, method-specific completion in `completeVassalRecruitment`, and challenge handling in `start/advance/resumeVassalChallenge`. `dev.html` currently exposes separate Prisoner Force Vassal and Resume Vassal Process entry controls, filters some race candidates before they can reach the Recruitment button, and has method-specific branches for Dragon and Dwarf. The HP code currently has separate `demonLordMaxHpFor` and `humanMaxHpFor/refreshHumanDerivedHp`; normal creature stacks are rebased by `rebaseCreatureStackHealth` and `normalizeUnitStack`, with per-individual `unitMaxHp` / `individualHp` semantics and catalogue-derived BaseHP.
- **Approval gate:** no gameplay source files have been changed for this clarification. Await user confirmation of the exact implementation plan in the spec before gameplay edits.
- **Proposed implementation files:** `engine.js`, `dev.html`, `index.html` (cache only if needed), targeted existing regression suites and focused new Vassalize/creature-health tests. Update `SYSTEMS.md` after behavior is implemented.
- **Save compatibility:** preserve format v2, all existing per-member stack HP records, wounds/body parts/Veterancy/challenges and current save/cloud protocols. No migration or wipe.
- **Tests:** NOT RUN for this new clarification; run only at the very end per the project testing workflow. The preceding phase's historical green run does not validate these new requirements.
- **Next action:** obtain approval of the exact change set, then implement the unified Vassalize routing before the shared HP resolver; checkpoint/log after each group.

## Active checkpoint — approved nine-defect phase completed (2027-01-02)

- **Validated source/test head:** `a28b9dde52f14abaa8cf524a2fc1341d59d568da`. Main immediately before this handoff-only commit: `2d27c01df3e92838721d36db71d873a879d57a98`; this closeout changes documentation only, not source or tests.
- **Final validation:** GitHub Actions [run 53275826554](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53275826554) passed on `a28b9dd`. JavaScript syntax checks: PASS. Embedded `index.html` / `dev.html` script syntax: PASS. Full registered Node suite: **1,023 passed, 0 failed, 0 skipped**.
- **Phase status:** all nine approved corrections are implemented on main: Vassalize/recruitment and armor-slot UI; unique equipment visibility/one-time per-piece crafting; creature and starting-unit HP; mobile Monster Den/Breeding selector-state preservation; Human HP progression/hydration/damage; and portrait/token black-square rendering.
- **Creature BP regression fixed:** creature stacks now receive size-derived BP on summon, merge, evolution and save hydration. A 0.2-size Slime retains 8 BP, allowing its existing Devour AI action to execute; no BP band or skill cost was changed.
- **Current outstanding work:** none within the approved nine-defect scope. There are no open PRs and nothing is waiting to merge. No additional approved implementation phase is specified in the current spec; wait for the user's next scope rather than selecting unrelated backlog work.
- **Persistence:** save format v2 preserved. No migration, save wipe, schema/IndexedDB version change, or cloud-save protocol change.
- **Documentation:** `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `SYSTEMS.md` and this handoff record the completed behavior and validation. `DESIGN_DECISIONS.md` was not changed because no new durable rule was introduced.

> The sections below are retained as historical project context. Any older status text in the archive (for example, “tests NOT RUN” or “remaining groups”) is superseded by this active checkpoint and the implementation log.

---

# Historical project context archive — War of the Three Factions

**Snapshot date:** 2027-01-02  
**Project:** `nordbot-ship-it/War-of-the-three-factions-gpt`  
**Feature:** Equipment durability, enemy raiding-party loot, salvage, rival gear stock and repair  
**Purpose:** Recover the latest working state without replaying multiple full chat transcripts.

> This is a live checkpoint, not a replacement for the authoritative feature guide or implementation history. Update the status sections whenever work changes. Do not treat an AI's previous completion claim as proof that code exists.




## Checkpoint — equipment and enemy raiding loot integration merged

- **Current `main`:** `bda4b8159c31599e255e531acd010648cad8f755`.
- **Merged PR:** [#93 — Integrate equipment durability, raiding salvage, rival gear and repairs](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93).
- **Original PR #82:** closed as superseded; its relevant remaining work was ported to PR #93. PR #90's already-merged starter gear / party-rank behavior was preserved.
- **Final validation:** GitHub Actions [run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) passed both JavaScript syntax stages and **999/999 Node tests, 0 failed, 0 skipped**.
- **Save compatibility:** save format v2; no migrations or cloud-save protocol changes.
- **Next step:** continue the next explicitly approved project phase from this `main`.

## 1. Immediate continuation instructions

1. Read this file, `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md`, `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `DESIGN_DECISIONS.md`, `SYSTEMS.md`, `ITEM_CATALOG.md`, and `README.txt` before starting a new phase.
2. Treat the equipment durability / enemy raiding loot task as complete and merged. Do not replay PR #82 or PR #93.
3. Use the latest `main` as the source of truth; PR #93 merged at `bda4b8159c31599e255e531acd010648cad8f755`.
4. Final validation for the merged source passed immediately before merge: JavaScript syntax, embedded UI syntax, and 999/999 Node tests.
5. Preserve save format version 2 unless a new explicitly approved requirement changes the save boundary.

## 2. Verified repository snapshot

**Current main:** `bda4b8159c31599e255e531acd010648cad8f755`.  
**Merged implementation:** PR [#93](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93).  
**Original PR #82:** closed as superseded after PR #93 merged.  
**PR #90:** remains the authoritative earlier merge for Order F-rank Bronze starter gear and independent F-rank party progression.  
**Validated source head:** `74999159ec263f546752bf0f6ecad663e9b4715a`.  
**Final validation:** GitHub Actions [run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) — syntax checks passed and **999/999 Node tests passed; 0 failed; 0 skipped**.  
**Save compatibility:** format v2 retained; no migration, wipe, IndexedDB schema change, or cloud-save protocol change.

### Integrated equipment and enemy-raiding systems

- Rank-based weapon/staff durability; per-action wear; fixed defensive block/parry wear; broken weapons/staffs have zero effect.
- One-time loot condition rolls and item-instance metadata preserved through transfer/save/load.
- Alchemy-gated equipment crafting and denomination-aware Gold/Silver/Copper recipes; Creation remains the creature-summoning gate.
- World-autoresolve winner-only death salvage; no draw/survivor/escaped/captured drops; canonical defeated sources cleared.
- Distinct Dungeon Clear stock bonus and full owner gear/stock transfer on successful Demon Lord kill or full dungeon wipe.
- Bounded owner-funded dungeon currency rewards and perception-only Trickster/Mastermind appeasement.
- Rival Demon Lord equipment crafting, separate `resources.inventoryItems` / `offerPool`, Worker/cohort/cache persistence.
- Tactical player-dungeon provenance/carrier recovery and Copper repairs.
- Adventurer Registry party equipment stock display and party-Copper repair.
- Documentation and regression coverage are recorded in the implementation spec/log and system/catalogue guides.

### Related PR status

| PR | Status | Relevance |
|---|---|---|
| #82 | Closed, superseded | Original stale equipment/loot implementation; do not reopen unless a distinct requirement remains. |
| #90 | Merged | Bronze starter gear and independent F-rank party progression. |
| #93 | Merged | Remaining equipment durability, raiding salvage, rival gear persistence and repairs. |
| #91 | Merged | Dungeon Master Phases A–F; separate feature. |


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

- [x] Audit PR #82 against the latest main and identify superseded starter-gear work.
- [x] Port the remaining equipment durability, loot, enemy raid salvage, rival gear stock, reward and repair systems onto a fresh current-main branch.
- [x] Preserve PR #90 starter-gear and party-rank behavior.
- [x] Add regression tests and register them in CI.
- [x] Update `IMPLEMENTATION_SPEC.md`, `IMPLEMENTATION_LOG.md`, `CURRENT_HANDOFF.md`, `SYSTEMS.md`, and `ITEM_CATALOG.md`.
- [x] Complete final syntax checks and full Node suite: 999/999 passed.
- [x] Merge PR #93 to main at `bda4b8159c31599e255e531acd010648cad8f755`.
- [x] Close PR #82 as superseded with a comment linking to PR #93.
- [ ] Continue the next explicitly approved project phase.

## 6. Live status (keep this section current)

**Last updated:** 2027-01-02.  
**Current main SHA:** `bda4b8159c31599e255e531acd010648cad8f755`.  
**Equipment / enemy raiding loot task:** complete and merged via [PR #93](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/pull/93).  
**Original PR #82:** closed as superseded.  
**Validation:** [GitHub Actions run #53251354333](https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt/actions/runs/53251354333) passed; JavaScript syntax passed, embedded UI syntax passed, and **999/999 Node tests passed, 0 failed, 0 skipped**.  
**Compatibility:** save format version 2; no migrations, save wipe, IndexedDB schema bump, or cloud-save protocol change.  
**Next:** begin the next approved project phase from current `main`.

## Mandatory checkpoint rule for every future agent

This handoff is a required live project document, not an optional summary. Every future agent must read it before implementation, reconcile it against the actual Git/source state, and update it after **every meaningful implementation group**.

After each meaningful group, the agent must stop before starting another group, inspect the diff and Git status, update this file with verified complete/in-progress/remaining work, changed files, branch/commit/PR, save impact and the exact next action, and update `IMPLEMENTATION_LOG.md`. The agent must not batch several implementation groups and postpone the handoff update until the end or until context is nearly full.

The detailed mandatory procedure is in `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md` Section 10 and `AGENT_STARTUP_PROMPT.md` Sections 0 and 8. The canonical versions of all three files are on `main`; every new agent must fetch and read them from `origin/main` before beginning work. **Do not begin new implementation work without following this checkpoint rule.**
