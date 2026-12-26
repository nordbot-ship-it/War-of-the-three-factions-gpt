# Implementation Specification

## Purpose

This file is the authoritative, exact specification for the currently active implementation task. It must describe requirements from explicit user instructions and verified repository behavior. It is not a place to turn incomplete summaries or guesses into requirements.

When a task is completed, record its result in `IMPLEMENTATION_LOG.md`. Preserve durable cross-feature rules in `DESIGN_DECISIONS.md`.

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

For every implementation task, the current task record must be updated, committed, and verified before any source-code or gameplay-code edits begin.

Required sequence:

1. Inspect the latest `main` commit and existing project records.
2. Extract requirements only from explicit instructions in the current conversation and confirmed repository decisions.
3. Update this file with confirmed requirements, constraints, acceptance criteria, relevant repository files, planned tests, save/persistence impact, and unresolved blockers.
4. Commit this specification update and read it back from GitHub to verify its contents.
5. Only after successful verification may source-code changes begin.
6. Update `IMPLEMENTATION_LOG.md` with actual work, changed files, tests, and commit SHAs as implementation progresses.

If a necessary instruction cannot be retrieved, mark the dependent work **BLOCKED** and do not guess or implement it. Never substitute details from another conversation or an incomplete summary.
