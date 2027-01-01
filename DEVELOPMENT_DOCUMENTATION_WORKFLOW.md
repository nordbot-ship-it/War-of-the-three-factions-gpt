# Development Documentation Workflow

This document defines how every AI coding agent must maintain project knowledge so development can continue across conversations without relying on full chat transcripts.

## 1. Source-of-truth order

Use each source for the thing it is authoritative about:

1. **Current source code and Git state** — what is actually implemented, what is modified, and what commit/branch contains it.
2. **User's explicit instructions and approvals** — what the user wants and what the agent is authorized to change.
3. **Feature guides** — authoritative behavior requirements for the feature (for Dungeon Master, `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md`).
4. **`IMPLEMENTATION_SPEC.md`** — active requirements, acceptance criteria, constraints and approved implementation scope.
5. **`IMPLEMENTATION_LOG.md`** — verified work history: what changed, where, and what validation was or was not performed.
6. **`DESIGN_DECISIONS.md`** — only confirmed, durable design decisions.
7. **`SYSTEMS.md`** — current descriptions of implemented game systems and their integration boundaries.
8. **`CURRENT_HANDOFF.md`** — compact live snapshot of where the current development session stopped.
9. **Conversation transcripts** — historical evidence for intent and approvals; never proof that code was implemented.

If sources conflict, do not silently pick an interpretation. Follow the latest explicit user correction, inspect actual code, record the conflict in the handoff, and ask only when the missing decision is necessary to proceed.

## 2. Responsibilities of each document

### `CURRENT_HANDOFF.md` — live recovery snapshot

Keep this short enough that a new agent can understand the current work quickly.

Maintain:
- Current task/phase and objective.
- Latest verified branch, main SHA, feature branch and PR/head SHA.
- Exact requirements/approvals relevant to the active work.
- Completed work (only what is verified in source).
- Work in progress, including partially edited files or interrupted operations.
- Files changed and whether changes are committed or uncommitted.
- Remaining tasks in priority order.
- Deferred tests and the final validation checklist.
- Exact next action that another agent can perform without guessing.
- Open blockers, unresolved decisions and risky save/persistence considerations.

Update the handoff at every checkpoint described below. Replace stale live status instead of appending endless status reports. Keep detailed chronology in the implementation log, not here.

### `IMPLEMENTATION_SPEC.md` — active requirements and acceptance criteria

Before starting a new gameplay implementation scope:
- Add the exact user-approved requirements.
- Record acceptance criteria that can be checked against code.
- List in-scope and out-of-scope behavior.
- Record affected systems, expected files and save/persistence impact.
- Distinguish confirmed requirements from assumptions and unresolved decisions.

Do not rewrite unrelated requirements or turn suggestions into approved decisions.

### `IMPLEMENTATION_LOG.md` — verified execution record

After each meaningful implementation group, record:
- Date and phase/milestone.
- What was actually implemented (not merely planned).
- Exact files added/modified.
- Commit SHA(s), branch and PR URL when available.
- What remains incomplete or partially implemented.
- Tests added and tests run (or explicitly **NOT RUN — deferred until final validation per user instruction**).
- Exact failures and CI run/commit when testing eventually occurs.
- Save compatibility statement based on the actual diff.

Keep the top of the log concise with a pointer to `CURRENT_HANDOFF.md`. Do not paste whole source files, huge test logs or entire chat transcripts.

### `DESIGN_DECISIONS.md` — durable decisions only

Add a decision only when the user has confirmed a lasting rule or the project has an established, clearly accepted architecture. Include the decision, rationale and date/source. Do not place temporary plans, unapproved proposals or speculative implementation details here.

### `SYSTEMS.md` — implemented system reference

Update only after behavior is genuinely implemented. Describe actual inputs, outputs, state ownership, lifecycle, call sites and integration boundaries. Do not document planned behavior as if it exists.

## 3. Required checkpoint cadence

A checkpoint is part of implementation, not an end-of-chat chore.

Update `CURRENT_HANDOFF.md` and `IMPLEMENTATION_LOG.md`:

1. After each meaningful implementation group (for example, a coherent module plus its integration).
2. At the end of each implementation phase.
3. Before beginning a different major phase or touching a new subsystem.
4. Before a risky refactor, branch reconciliation, rebase or persistence change.
5. Before a long tool sequence or any operation likely to consume substantial context.
6. Whenever the agent notices that the conversation is becoming long or context may be running low.
7. Immediately after recovering from a tool failure or interrupted operation if repository state may have changed.

**Never wait until the context window is nearly full to save progress.** Do not start another large implementation group until the previous group's checkpoint is written.

A checkpoint does not require a verbose report to the user. It requires a concise, accurate update in the repository.

## 4. How to write a reliable checkpoint

Before writing status, inspect:
- `git status`
- Current branch and HEAD commit
- `git diff` and staged diff
- Recently changed files
- Open PR head/base and current CI state when relevant

Classify each item as one of:
- **Verified complete** — confirmed in current source/diff.
- **In progress** — some implementation exists, remaining work is identified.
- **Planned / not started** — not yet in source.
- **Blocked** — cannot proceed without a missing user decision or technical dependency.
- **Not verified** — a previous agent claimed it, but current source has not been checked.

Do not turn a planned task into a completed one because a previous transcript says “implemented.” Do not turn a passing historical test run into a current pass.

A useful checkpoint should answer:
- What exact task was underway?
- What changed since the last checkpoint?
- Where is the change (file/function/module)?
- What is the current Git state?
- What is the very next operation?
- What should the next agent avoid repeating or overwriting?

## 5. User approval, source changes and save safety

- Start from the latest `main`; never assume an old commit or branch is current.
- Read the relevant documentation and source before planning source changes.
- Update `IMPLEMENTATION_SPEC.md` before new gameplay implementation.
- Before gameplay/source edits, provide the exact proposed file list, behavior, acceptance criteria, save impact and affected systems. Obtain approval unless the exact change set has already been approved by the user.
- Preserve current work, including uncommitted changes. Never reset, discard or overwrite unrelated changes to get a clean tree.
- Do not port entire stale files over newer `main`; integrate selectively at current entry points.
- No save schema/version, IndexedDB version, cloud-save protocol, migration or save wipe changes without explicit user approval.
- Do not merge a PR unless the user has authorized the merge and the conditions of that authorization are satisfied. A green/mergeable PR is not by itself proof of feature completeness.
- Never merge unrelated work into a feature PR.

## 6. Testing policy for the current Dungeon Master work

The user's latest instruction is to **skip running tests until the very end** because repeated testing causes agents to stall or run out of context.

Therefore:
- During implementation, do not run unit tests, integration tests, the full test suite or manually triggered CI validation.
- Add or update appropriate tests as implementation work proceeds, but defer executing them.
- Keep a final validation checklist in `CURRENT_HANDOFF.md` and `IMPLEMENTATION_LOG.md`.
- At the end, run the planned syntax checks, focused tests, full configured suite, persistence/save-load tests, provider-outage/fallback tests and end-to-end integration checks. Report actual results and failures.
- If GitHub automatically starts a workflow due a push/PR update, do not claim that the agent manually ran tests. Record the workflow's exact head SHA and result only when verified.
- Mark every unexecuted test as **NOT RUN — deferred**. Never use words such as “passed,” “verified” or “green” for a test that was not actually run.

## 7. Keep context use low

- Do not reread large unchanged files without a reason. Search for the relevant functions/sections and inspect surrounding code.
- Do not paste complete source files or massive logs into the conversation.
- Summarize only the relevant test failures, preserving the workflow URL and head SHA in the implementation log.
- Do not repeatedly summarize the entire project to the user.
- Use file paths, function names, PR numbers and commit hashes as compact references.
- Do not include full previous chat transcripts in every new session. Preserve the useful state in the handoff; consult an archive only to resolve a specific historical ambiguity.
- Do not start concurrent agents editing overlapping files unless the user explicitly approves a coordinated parallel plan.

## 8. Handoff procedure when a conversation must end

Before stopping:
1. Stop starting new implementation work.
2. Inspect Git status, branch, HEAD and diffs.
3. Finish or safely describe any in-progress operation.
4. Update `CURRENT_HANDOFF.md` with exact verified status and next action.
5. Update `IMPLEMENTATION_LOG.md` with the completed work and uncommitted changes.
6. Record tests as deferred if not run.
7. Include current PR/base/head SHAs and links.
8. Give the user one short continuation instruction.

The next agent should be able to start by reading the documents and inspecting the repository—not by reconstructing three full chat transcripts.

## 9. Definition of done for documentation maintenance

A work session is not considered checkpointed until:
- The live handoff matches the actual Git state.
- The implementation log describes the completed work accurately.
- Active requirements are recorded in the spec before source changes.
- Confirmed durable decisions are recorded without speculative additions.
- Systems documentation reflects only behavior that exists.
- Deferred tests are clearly marked.
- The next action is concrete and unambiguous.


## 10. Mandatory CURRENT_HANDOFF gate — applies to every agent and every session

`CURRENT_HANDOFF.md` is **required working state**, not an optional end-of-session summary. Every future AI agent, coding agent or replacement agent must follow this section. It applies even when the agent expects to finish in one conversation.

### Before the first implementation change

The agent must:
1. Read the existing `CURRENT_HANDOFF.md` (or retrieve it from the documented recovery branch if it has not yet been integrated into the working branch).
2. Inspect the actual repository and Git state.
3. Reconcile the handoff with the current branch, HEAD, diffs and open PR state.
4. Update the handoff with the current verified starting point, active task, approvals, known partial work and exact next action.

The canonical copy is the one on `main`. At session start, fetch the latest `origin/main` and read `CURRENT_HANDOFF.md` from there, even when working on a feature branch. If the local or feature-branch copy is missing, stale, or materially conflicts with the main copy or actual source/Git state, reconcile it and update the working copy before starting new implementation. Do not use an unverified handoff.

### After every meaningful implementation group — mandatory stop point

A meaningful implementation group means any coherent unit of work that changes code or project state, including (but not limited to):
- Completing or substantially changing one module.
- Wiring a module into an engine/UI/API/scheduler call site.
- Completing one coherent gameplay behavior.
- Finishing a small group of tightly related files.
- Porting a subsystem from another branch.
- Changing persistence, serialization, ownership or lifecycle behavior.
- Creating/updating a PR or committing a significant implementation group.

Immediately after each group:
1. Inspect the actual diff and Git status.
2. Update `CURRENT_HANDOFF.md` with verified completion, partial work, changed paths, commit/branch/PR details, save impact and the next exact action.
3. Update `IMPLEMENTATION_LOG.md` with the durable chronological record.
4. Update `SYSTEMS.md` or `DESIGN_DECISIONS.md` only when their specific rules above apply.
5. Save/commit the documentation checkpoint alongside the implementation group when practical.

**The next meaningful implementation group must not begin until steps 1–4 are complete.** This is a hard workflow gate, not a suggestion.

### Keep the handoff small and useful

- Replace the live status/checkpoint fields; do not append another whole transcript or another full project summary.
- Keep the precise next action operational (file/function/behavior), not vague (for example, write “wire quest expiry into the daily world-day cleanup after X” rather than “continue quests”).
- Record unfinished edits and uncommitted work explicitly.
- Label each claim as verified complete, in progress, planned, blocked or unverified.
- Keep full chronological details in `IMPLEMENTATION_LOG.md`; the handoff is the current snapshot.
- Record unrun tests as **NOT RUN — deferred until final validation**.

### If the agent cannot checkpoint

If a tool fails, context is running low, the conversation may stop, or the agent cannot update the required files:
- Do not start another large implementation group.
- Preserve the actual code/Git state.
- Explain the blocker and provide the most exact next action possible.
- Do not claim the session is checkpointed until the handoff and log are successfully written.

A coding agent that repeatedly changes code without updating `CURRENT_HANDOFF.md` is violating the project's required development workflow.
