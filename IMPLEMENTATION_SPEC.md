# Implementation Specification

## Purpose

This file is the authoritative, exact specification for the currently active implementation task. It must describe requirements from explicit user instructions and verified repository behavior. It is not a place to turn incomplete summaries or guesses into requirements.

When a task is completed, record its result in `IMPLEMENTATION_LOG.md`. Replace this current-task section when a new implementation task is authorized. Preserve durable cross-feature rules in `DESIGN_DECISIONS.md`.

## Current task: Establish repository-backed development records

**Status:** Complete  
**Task type:** Development-process/documentation only  
**Authorized by:** User instruction in the conversation dated 2026-12-25  
**Baseline:** Latest verified `main` commit at task start: `f84d2bcdae72e83be7a81091068f52e322e809ac`.

### Requirements

1. Add this file, `IMPLEMENTATION_LOG.md`, and `DESIGN_DECISIONS.md` at the repository root.
2. Use this file for the exact requirements and acceptance criteria of the current active task.
3. Use `IMPLEMENTATION_LOG.md` to record completed work, changed files, verification/tests, and commit references.
4. Use `DESIGN_DECISIONS.md` for durable, confirmed decisions and project-wide development constraints.
5. Keep confirmed user instructions, confirmed repository facts, older context, and assumptions visibly distinguished.
6. Never reconstruct missing instructions by borrowing requirements from another conversation or treating an incomplete summary as verbatim history.
7. If a necessary instruction cannot be retrieved or verified, mark that part blocked and ask for the missing source only when implementation genuinely depends on it. Do not guess or implement the missing behavior.
8. Before every gameplay-code change, inspect the latest `main` commit and the relevant current implementation; identify relevant files and tests before editing.
9. Implement in logical increments, test each increment, and record changed files, results, and commit references.
10. Preserve save compatibility. Do not change save formats, migrate existing saves, or perform destructive save transformations without explicit user approval.
11. Any game/build link shared with the user must refer to the latest verified commit/build, not an older pinned revision.

### Acceptance criteria

- The three repository records exist at the root.
- Their contents distinguish verified facts from unresolved material.
- This documentation-only task makes no gameplay-code or save-format changes.
- No unverified feature behavior is presented as an approved requirement.

### Explicitly unresolved work

**Diplomacy System Design (4) — missing final user instruction:** The user reports that a detailed message sent after the PR 35 discussion is missing from the visible/retrievable conversation. Its exact requirements are not available in the current conversation context. Do not infer its requested dungeon-artwork changes, unused-tile removal rules, or trap mechanics from other conversations, summaries, or assistant-generated recollections. Do not begin that gameplay implementation until the actual requirements are recovered from the original message or supplied again by the user.

## Template for the next active feature

Copy this structure when a new feature is authorized. Replace every bracketed placeholder with verified information; leave unknowns explicitly marked.

- **Feature/task:** [name]
- **Status:** [not started / in progress / blocked / complete]
- **User instruction source:** [current conversation and message, or user-confirmed repository issue]
- **Verified baseline commit:** [full SHA from latest main]
- **Confirmed requirements:** [only explicit, verifiable requirements]
- **Relevant existing implementation:** [files and verified behavior]
- **Files expected to change:** [paths, with reason]
- **Save/persistence impact:** [none / additive / other; describe and obtain approval where required]
- **Acceptance criteria:** [observable pass/fail conditions]
- **Tests/validation:** [existing tests and planned checks]
- **Open questions/blockers:** [unknowns that must not be guessed]

## Evidence labels

Use these labels in this file and in implementation notes:

- **USER-SPECIFIED:** Directly stated by the user in the current task/conversation or explicitly reconfirmed.
- **REPOSITORY-VERIFIED:** Directly inspected in the current repository baseline.
- **HISTORICAL CONTEXT:** From older project conversations or prior records; useful context, but not proof of the current instruction.
- **UNVERIFIED / ASSUMPTION:** Not established. Never implement it as though it were confirmed.

## Mandatory pre-code gate — confirmed 2026-12-25

This requirement was explicitly added by the user and applies to every future implementation task.

**No source-code or gameplay-code edits may begin until the task's specification has been updated, committed to GitHub, and verified.**

Required sequence:

1. Inspect the latest `main` commit and the existing project records.
2. Extract requirements only from explicit instructions in the current conversation and confirmed repository decisions.
3. Update this file with the task's confirmed requirements, constraints, acceptance criteria, relevant files, planned tests, save/persistence impact, and unresolved blockers.
4. Commit the specification update and read it back from GitHub to verify it is saved.
5. Only then begin source-code changes.
6. Record implementation progress, actual changed files, test results, and commit SHAs in `IMPLEMENTATION_LOG.md`.

When an instruction is missing or cannot be retrieved, write the task as **BLOCKED** and identify exactly what is unknown. Do not start code that depends on the missing requirements, and do not replace them with details from another chat, summaries, or assumptions.

This rule applies to new tasks, incremental follow-up work, and work resumed in another conversation.
