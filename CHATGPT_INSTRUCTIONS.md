# Push the male and female Body panel to main

Repo: https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt (branch `main`)

Commit these three files to the repository root, copied exactly (do not rewrite or reformat them):
`dev.html`, `condition-panel.js`, `condition-panel.css`.
Do not commit `reference/` or this file, and do not change anything else.

## Check before pushing
`dev.html` on main should have one of these git blob SHAs:
- `e5da7d5844dce61cd2f0f51739547f324c4692e6` (before any condition panel)
- `0e61b5c963f1c318e67ecc6436dfe53b41f2f57c` (first condition panel already pushed)

If it has neither, someone has changed it since. Do not overwrite it. Stop and tell the user.

## Verify after pushing
1. TEST tab: the panel loads for the chosen character.
2. Combat: start a battle, then Party, Inspect, the "⋯" button on a hostile, then Body.
3. The button reads "Body" for everyone. Men get the male figure and women the female one, and all 11 parts can be clicked.

`tests/combat-ai.test.cjs` and `tests/invader-objectives.test.cjs` already failed or timed out before this work. They only load `engine.js` and `items.js`, which are unchanged.
