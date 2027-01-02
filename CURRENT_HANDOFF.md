# CURRENT HANDOFF — War of the Three Factions

**Snapshot date:** 2027-01-01  
**Active task:** Named story portrait integration  
**Repository:** `nordbot-ship-it/War-of-the-three-factions-gpt`

## 1. Verified Git starting point

- Latest `main`: `7e1730cc04b0d5515278ccad9fb152da0664ab3b` (verified from the repository's recent commit list).
- Work branch: `feat/named-story-portrait-level-variants-20270101`, created directly from that `main` SHA.
- Latest branch commit: `05b9f713f1f1a890394017bdaa896115fca1e59a` (implementation specification update).
- Repository state is being changed through the GitHub connection. A local filesystem working-tree status is not available from this session; do not claim local cleanliness.
- No source files have been edited yet.

## 2. Approved current task

The user approved the exact portrait integration scope in this conversation.

- Resolve the complete nine-character roster only by stable `storyCharacterKey`.
- Static portraits: Vlad Soara, Holo William, Lappland Saluzzo, and Leon Kennedy.
- Level-based portraits: Cellinia Texas, Long Haochen, Ryomen Sukuna, Sung Jin-Woo, and Tang San. Use pre-50 artwork below level 50 and post-50 artwork at level 50 and above.
- Keep combat, the Adventurers panel, and Diplomacy dossier portraits on the existing central resolver.
- Refresh the helper script cache token where loaded, update the regression tests, and reconcile the systems/design documentation.
- No engine, roster, progression, save-format, IndexedDB, cloud-save, or migration changes. Portrait choice remains derived UI state only.

The exact requirements and acceptance criteria were added to `IMPLEMENTATION_SPEC.md` before source edits (commit `05b9f713f1f1a890394017bdaa896115fca1e59a`).

## 3. Source audit

- `named-character-portraits.js` is already the central registry. Combat in `dev.html`, the Adventurers member tiles in `dev.html`, and Diplomacy dossiers in `diplomacy-ui.js` already call it.
- Existing correct transitions: Tang San and Long Haochen switch at level 50.
- Stale resolver entries: Cellinia Texas still points to a nonexistent single-image filename; Sung Jin-Woo always uses the post-50 image even though both pre/post assets exist; Ryomen Sukuna has no resolver entry.
- Other static mappings need to be confirmed against the actual canonical filenames.
- The latest `main` tree contains `assets/creatures/named_characters/ryomen_sukuna_pre50.png`, but the post-50 Sukuna portrait has not been located anywhere in that tree. The expected mapping filename is `ryomen_sukuna_post50.png`; do not claim this image exists or substitute another file. This remains an explicit asset dependency until the file is committed.

## 4. Implementation state and next action

**Completed**
- Verified latest `main` and read the startup/workflow instructions, handoff, active spec/log, systems/design docs, README and API README.
- Confirmed the existing resolver integration points and the exact outdated mappings.
- Added the approved portrait scope, acceptance criteria, file list, and compatibility boundary to `IMPLEMENTATION_SPEC.md`.

**Next**
1. Correct `named-character-portraits.js` for all nine identities and level-50 transitions.
2. Update the portrait cache query in `dev.html` and `index.html`.
3. Expand `tests/named-character-portraits.test.cjs` for exact filenames, level 49/50 behavior, asset existence, and shared UI resolver usage.
4. Update `SYSTEMS.md` and the existing named-story portrait decision in `DESIGN_DECISIONS.md`.
5. Checkpoint the implementation in this handoff and `IMPLEMENTATION_LOG.md`, recording any remaining asset dependency and the exact branch head.

## 5. Validation and safety

- Tests, syntax checks, and manual browser validation are **NOT RUN — deferred until final validation** per the standing user instruction.
- Do not claim test success until validation is performed on the exact final head.
- No save format/version, persistence, registry, progression or combat changes are authorized or expected.
- Do not merge to `main`; this task is on its own feature branch.

## 6. Historical context

The preceding Dungeon Master / PR #91 investigation and final-validation record are preserved in `IMPLEMENTATION_LOG.md` and the earlier commits. The prior live handoff's PR #91 main SHA and branch snapshot have been superseded by the current main SHA above; do not use those old values as current state.
