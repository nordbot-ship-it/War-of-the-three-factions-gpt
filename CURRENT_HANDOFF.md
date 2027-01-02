# CURRENT HANDOFF — War of the Three Factions

**Snapshot date:** 2027-01-01  
**Active task:** Named story portrait integration  
**Repository:** `nordbot-ship-it/War-of-the-three-factions-gpt`

## 1. Verified Git state

- Latest `main` baseline: `7e1730cc04b0d5515278ccad9fb152da0664ab3b`.
- Feature branch: `feat/named-story-portrait-level-variants-20270101`, created directly from that baseline.
- Latest branch commit at this checkpoint: `0399fbb0f65314f418ab90c002ac1a7e1e46e25c` (asset-search log checkpoint).
- All changes in this session are committed to the feature branch through the GitHub connection. The local filesystem working-tree state is not exposed; do not claim local cleanliness.
- `main` has not been modified and no PR has been opened or merged.

## 2. Approved behavior

The user approved the portrait integration scope in this conversation.

- Use only the existing stable `storyCharacterKey` for the nine canonical story identities.
- Static portraits at all levels: Vlad Soara, Holo William, Lappland Saluzzo, and Leon Kennedy.
- Pre-50 portrait below level 50; post-50 portrait at level 50+: Cellinia Texas, Long Haochen, Ryomen Sukuna, Sung Jin-Woo, and Tang San.
- Combat, the Adventurers panel, and Diplomacy dossiers continue to use the one central resolver.
- No character progression, roster, engine, combat, save/persistence, migration or UI layout changes.

## 3. Current implementation — source-level review only

**Implemented**
- `named-character-portraits.js` now has all nine story keys. Static mappings are assigned for Vlad/Holo/Lappland/Leon; the five variant pairs use the exact level-50 boundary.
- Resolver identity lookup explicitly checks own registry keys; display-name-only and inherited object keys do not resolve.
- `dev.html` and `index.html` both use cache token `named-character-portraits-20270101-1`.
- `tests/named-character-portraits.test.cjs` covers all nine identities, exact filenames, levels 1/49/50/51/100, asset presence, resolver identity behavior, UI call sites and cache coherence.
- `SYSTEMS.md` and `DESIGN_DECISIONS.md` no longer describe the obsolete one-image/placeholder mappings.
- `IMPLEMENTATION_SPEC.md` was updated before source edits; `IMPLEMENTATION_LOG.md` records this implementation group and commit IDs.

**Outstanding blocker — actual Sukuna post-50 image**
- The starting latest-main tree has `assets/creatures/named_characters/ryomen_sukuna_pre50.png`, but no post-50 Sukuna image was found anywhere in the repository.
- The resolver and regression test currently expect `ryomen_sukuna_post50.png`. The test asserts that this file exists, so the asset-existence check is expected to fail until the actual image is committed at that path or its real filename is identified and the mapping updated. No substitute image was found or used.
- Do not substitute the pre-50 art or claim this post-50 visual is complete. The other mapped image files were present in the starting tree.

## 4. Changed files

- `named-character-portraits.js`
- `dev.html`
- `index.html`
- `tests/named-character-portraits.test.cjs`
- `IMPLEMENTATION_SPEC.md`
- `IMPLEMENTATION_LOG.md`
- `SYSTEMS.md`
- `DESIGN_DECISIONS.md`
- `CURRENT_HANDOFF.md`

## 5. Validation and next action

- Tests, syntax checks, and browser validation are **NOT RUN — deferred until final validation** per the user's standing instruction.
- No save format/version, IndexedDB, cloud-save protocol, persistence fields, or migrations were changed.
- **Next exact action:** add/locate the Ryomen Sukuna post-50 portrait and ensure its exact path matches the resolver; update the test/docs if the real filename differs. Then run the deferred final validation on the completed branch head and record the actual result. Do not merge to `main` before the missing artwork dependency and validation are closed.

Historical Dungeon Master / PR #91 context and final-validation details remain in `IMPLEMENTATION_LOG.md`; old PR #91 SHA snapshots in prior historical records are not current Git state.
