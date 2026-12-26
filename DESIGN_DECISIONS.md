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

## Current recovery boundary

The user has reported that a detailed final message in **Diplomacy System Design (4)**, sent after the PR 35 discussion, is missing from the recoverable conversation. The exact message is not available here. Its requirements must not be inferred from other chats, summaries, or assistant recollections. Any implementation depending on that message remains blocked until its source is recovered or the user provides the requirements again.
