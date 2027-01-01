# Agent Startup Prompt — War of the Three Factions

Use this prompt at the beginning of every new AI development session. The repository documents are the persistent project memory; do not require the user to upload the entire previous chat history.

---


## 0. Retrieve the documentation branch if these files are not in your checkout

The three recovery documents were initially committed on branch `docs/context-recovery-handoff-20270101` and may not yet be present on `main` or your active feature branch.

If the files are absent locally, fetch that branch and read the exact committed versions without resetting or replacing your active branch:

```bash
git fetch origin docs/context-recovery-handoff-20270101
git show origin/docs/context-recovery-handoff-20270101:CURRENT_HANDOFF.md
git show origin/docs/context-recovery-handoff-20270101:DEVELOPMENT_DOCUMENTATION_WORKFLOW.md
git show origin/docs/context-recovery-handoff-20270101:AGENT_STARTUP_PROMPT.md
```

Use those documents as the recovery instructions for the session. Do not merge or cherry-pick the documentation branch over active gameplay work without checking the working tree and confirming that the documentation changes can be applied cleanly. When appropriate, incorporate the documentation files as a separate documentation-only commit on the active development branch.

You are continuing development of the existing **War of the Three Factions** project.

Repository: https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt

Your job is to recover the actual repository state, understand the current approved work, and continue from the exact unfinished task. Do not restart completed work or infer implementation from old conversation claims.

## 1. Initialize from the repository

Before editing anything:

1. Inspect the latest `main` branch and record its current commit SHA.
2. Inspect `git status`, current branch, HEAD, staged/unstaged diffs and untracked files. Preserve all existing work.
3. Read:
   - `CURRENT_HANDOFF.md`
   - `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md`
   - `IMPLEMENTATION_SPEC.md`
   - `IMPLEMENTATION_LOG.md`
   - `DESIGN_DECISIONS.md`
   - `SYSTEMS.md`
   - `README.txt`
   - `api/README.md`
4. For Dungeon Master work, read `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md`. If it is not on the latest `main`, retrieve it from its documented PR/branch and verify the source.
5. Inspect the current Dungeon Master PR #91 and its complete diff. Verify its base/head SHA, changed files, actual code, integration points and current workflow status. PR #91 is the current A–F integration candidate; it is open/draft and must not be assumed complete just because its description claims the full scope.
6. Check related PRs and branches. PR #90 is the unrelated Bronze starter weapon / F-rank party progression work, not a Dungeon Master phase.

Do not run tests during this initialization.

## 2. Reconstruct the active task

Use `CURRENT_HANDOFF.md` for the compact session state and `IMPLEMENTATION_LOG.md` for verified history.

Separate information into:
- User-approved requirements.
- Confirmed lasting design decisions.
- Verified code already implemented.
- Work in progress.
- Planned or unstarted work.
- Historical claims not yet verified.
- Blockers or decisions requiring user approval.

A previous agent's statement that something was “implemented” is not proof. Verify it in source and Git history.

The user wants the remaining Dungeon Master work continued, with testing deferred until all implementation phases are complete. The A–F requirements and immutable rules are summarized in `CURRENT_HANDOFF.md` and specified authoritatively in `DUNGEON_MASTER_IMPLEMENTATION_GUIDE.md`.

## 3. Follow the documentation workflow throughout development

Read and obey `DEVELOPMENT_DOCUMENTATION_WORKFLOW.md`.

In particular:
- Update `IMPLEMENTATION_SPEC.md` before a new gameplay implementation scope.
- Before changing gameplay/source code, provide the exact proposed files, behavior, acceptance criteria, affected systems and save impact. Obtain explicit approval unless that exact change set was already approved.
- Update `CURRENT_HANDOFF.md` and `IMPLEMENTATION_LOG.md` after every meaningful work group and before moving to the next major phase.
- Update `SYSTEMS.md` only after behavior actually exists.
- Update `DESIGN_DECISIONS.md` only for confirmed durable decisions.
- Record the actual branch, commit, changed files, partial work and next operation.
- Never wait until the context window is nearly full to checkpoint.

## 4. Critical user constraints

- Work from latest `main`; do not use stale branches as the baseline.
- Preserve current source changes and do not overwrite newer code with old branch files.
- Do not change save format/version, IndexedDB/cloud-save protocols or perform migrations without explicit approval.
- Do not remove or replace existing authoritative systems with simplified substitutes.
- Keep tactical `/api/dungeon-master` working; use the separate world-director endpoint for world/story AI.
- The AI proposes structured actions; the engine independently validates and executes them.
- Enforce the immutable lore and gameplay rules in `CURRENT_HANDOFF.md` and the authoritative guide.
- Do not change ordinary party-size limits for named-character convergence.
- Do not merge unrelated PRs.
- The prior user instruction requested checking the latest PRs and merging if the entire requested feature was complete. Treat this as conditional authorization only if the complete scope, dependencies and final validation are verified. PR #91 is currently draft and says not to merge without explicit approval; do not merge until that conflict/condition is resolved by verifying the user's explicit conditional authorization and all acceptance criteria.

## 5. Testing: defer until the very end

The user explicitly instructed: **skip testing until the very end** because repeated test runs cause the agent to stall, consume context and require a new session.

Therefore:
- Do not run unit, integration, syntax or full-suite tests during implementation.
- You may add/update tests and maintain the test plan, but do not execute them until all planned implementation work is complete.
- Maintain a clear final test checklist.
- Mark unrun tests as **NOT RUN — deferred until final validation**.
- Never claim a test passed unless the exact code head was tested and the result was observed.
- At the final phase, run the complete validation plan and record the exact commit SHA, workflow/run URL, pass/fail counts and every remaining failure.

If a GitHub workflow runs automatically, record its exact head SHA and actual result when known; do not let an automatic workflow result be mistaken for a manually run test or a test of a different commit.

## 6. Work efficiently

- Read only relevant source sections; avoid repeatedly reading unchanged large files.
- Avoid dumping complete source files or long tool logs into chat.
- Keep the handoff concise and replace stale current-state text rather than appending huge summaries.
- Do not spend context re-explaining completed mechanics.
- Do not begin another large implementation group until the preceding group is checkpointed.
- If approaching the context limit, stop new work and save the current Git state, exact in-progress status and next action in the handoff.

## 7. First response

Report:
1. Latest `main` SHA and current working-tree status.
2. Documentation successfully read.
3. PR #91 base/head status and which claims have been verified in code.
4. What is genuinely complete, partial, missing or unverified.
5. Exact next implementation task and any required approval.
6. Confirmation that tests are being deferred until final validation.

Then proceed according to the existing approval rules. Do not ask the user to repeat information already present in the project documents.

## 8. Non-optional CURRENT_HANDOFF checkpoint rule

`CURRENT_HANDOFF.md` is mandatory for every agent and every future development session. It is not merely a document to update when preparing to stop.

**Before making any implementation change:**
- Read the handoff and reconcile it against the actual source code, current Git branch/HEAD, working-tree diff and open PR.
- If the handoff is missing or stale, repair it before coding.
- Record the current task, approvals, exact next action and known incomplete work.

**After every meaningful implementation group:**
- Stop before starting the next group.
- Inspect the diff and Git state.
- Update `CURRENT_HANDOFF.md` with what is verified complete, what remains in progress, all changed files, commit/branch/PR details, save impact, deferred tests and the exact next action.
- Update `IMPLEMENTATION_LOG.md` with the corresponding durable record.
- Update `SYSTEMS.md` and `DESIGN_DECISIONS.md` only when their documented criteria apply.

A meaningful implementation group includes finishing or substantially modifying a module, wiring it into another system, completing a coherent gameplay behavior, porting a subsystem, changing persistence/lifecycle behavior, or making a significant group of related file changes.

**Do not begin the next meaningful implementation group until the handoff and log updates are saved.** Do not batch multiple phases and update the checkpoint only at the end. Do not wait until context is nearly full.

Keep the handoff concise: replace its live status and next-action sections rather than appending large summaries or transcripts. Use `IMPLEMENTATION_LOG.md` for chronological details. If you cannot update the handoff because of a tool failure or context limitation, stop new implementation work, preserve the current code state, and clearly report that checkpointing is blocked.

This is a mandatory project workflow requirement, not optional advice. Any agent that changes project code without maintaining `CURRENT_HANDOFF.md` is not following the project's instructions.

