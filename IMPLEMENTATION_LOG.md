# Implementation Log

Chronological record of work actually performed. Add an entry when work is completed; do not backfill unverified work from memory.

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
