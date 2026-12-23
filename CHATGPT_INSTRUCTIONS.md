# Push the character condition panel to main

Repo: https://github.com/nordbot-ship-it/War-of-the-three-factions-gpt (branch `main`)

## Commit these three files to the repository root
1. `dev.html` (replaces the current file)
2. `condition-panel.js` (new)
3. `condition-panel.css` (new)

Do not commit `reference/` or this file. Do not change `engine.js`, `items.js`, `index.html` or any image.

## Check before pushing
`dev.html` was edited from the version with git blob SHA `e5da7d5844dce61cd2f0f51739547f324c4692e6`.
If `dev.html` on main has a different SHA, do not overwrite it. Re-apply these changes to the current file instead:
- Add `<link rel="stylesheet" href="condition-panel.css?v=1">` before `</head>`.
- Add `<script src="condition-panel.js?v=1"></script>` after the `items.js` script tag.
- Replace everything from `const TEST_ZONES=[` up to `function wire(){` with `function test(){return '<div id="conditionPanel"></div>';}`
- In `wire()`, replace the whole `if(tab==='test'){...}` block with `if(tab==='test')window.ConditionPanel.mount($('conditionPanel'),state);`
- Change the `test:` entry in `pages` to `['TEST','Character condition. Select a body part to inspect it.']`
- Remove the old `.test-*` CSS rules.

Copy the files exactly. Do not rewrite or reformat them; the figure's shape data is inside `condition-panel.js`.

## Verify after pushing
1. Open `dev.html`, then the TEST tab. A white female figure appears with the character's name above it.
2. Click each of the 11 parts; the right-hand details change.
3. Open Test controls, choose Equip test armor, then Hit selected part. Health, color and durability change.
4. Reset to live data restores the real values.

`tests/combat-ai.test.cjs` and `tests/invader-objectives.test.cjs` already failed or timed out before this change. They only load `engine.js` and `items.js`, which are unchanged.
