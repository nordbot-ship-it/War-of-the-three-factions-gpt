# Demon Lord Race Skills and Basic Attack — Implementation Handoff

**Baseline:** main at 3d9a8156d7cb229e32976acb5661257128c469c2 (preserves PR #78 and PR #79).
**Branch:** feat/demon-lord-race-skills-rebased-main.
**Status:** Current-main gameplay port is committed. It includes the canonical 220-skill catalogue, Body/Magic unlocks, shared paid Basic Attack, AI selection, autobattler floor, name/gender-only creation, UI/Worker integration, and focused regressions. Static checks passed; complete GitHub Actions validation is pending.
**Primary specification:** The first section of IMPLEMENTATION_SPEC.md titled “Demon Lord race-specific skills, progression, and shared basic attacks”. This guide is the compact source of truth for an agent starting without the conversation.

## Goal
Replace the temporary Aura Knight starting-skill selection with a Demon Lord-native race skill system, make Basic Attack a real tactical action for Demon Lords and Adventurers, and preserve the full existing autobattler composite-power model with a basic-attack floor.

## Confirmed game rules

### Catalogue
- Exactly 20 active skills for each of the 11 Demon Lord races: Human, Oni, Demonic, Elf, Dwarf, Slime, Beast, Fairy, Vampiric, Dragon, Fallen Angel.
- Every race's skills must be themed/tailored to its race and powerful at SSR–S-class Adventurer skill strength.
- Race-specific physical/magical distributions can differ; 10/10 is the default, but both categories must contain at least five skills. Magical entries can attack, heal, buff, debuff, or control.
- The un-specialized base Demon Lord is mechanically separate, but lore-wise the same race as Human. It must reuse the exact Human skill pool/definitions/IDs. It uses that pool before race specialization at level 3; after specialization it uses the chosen race's catalogue.

### Unlocking
- Physical: Body rank. Magical: Magic rank. Do not use Power for this system.
- E=0. Unlock tiers are D, C, B, A, S.
- For N skills in one category: set q=floor(N/5) at each tier, then add one to the later tiers first (S, A, B, C, D) for the N mod 5 remainder. Example N=14 => D2/C3/B3/A3/S3. N=5 => 1 each; N=10 => 2 each; N=15 => 3 each. S unlocks every skill.
- Skill power/effects may scale with the corresponding unlock rank, and higher unlock ranks should feel like real upgrades.

### Power/cost balance
- Skills are stronger than normal low-rank Adventurer skills: aim at SSR–S output. Balance with HP, stamina, mana, or a combination of them, chosen per skill.
- Cost balance must use real level-1 Demon Lord starting resource pools. A newly D-ranked level-1 Lord must still be able to cast/use D-rank skills.
- Reuse existing costs resolver and supported combat effects; no new resources/mechanics.

### Basic Attack
- Always available to Adventurers and Demon Lords, regardless of level, rank, skills, race unlocks, affordability, or cooldown.
- Exactly 1 BP + 3 stamina each tactical use. Never free.
- Physical: baseDamage + valid flat physical weapon damage, then normal hit/damage resolution. No skill damage multiplier/effects.
- Staff: never add flat physical weapon damage. Staff user attacks using base damage through the existing magical/stat path, with only existing magical staff semantics retained.
- No status effects, healing, buffs, debuffs, control, or ultimate/skill-only effects.
- AI explicitly scores Basic Attack alongside skills; it may choose Basic Attack as the better economical/positionally useful option and must always fall back to it when skills cannot be used.
- Share one resolution path between Demon Lords and Adventurers.

### Autobattler floor (important correction)
- Preserve the complete universal unitPower calculation. It already combines effective attack/base type power with defense/armor, size/count, XP, stat profile, level, overall rank, defensive gear, HP ratio, wounds/injuries, skill count/multipliers, and Veterancy.
- Do not replace this with a Demon Lord-only calculation.
- The required change is an attack contribution floor: each member's effective attack used in the existing composite model must be no lower than the actor's correctly calculated basic-attack baseline. A stronger skill-derived attack can still exceed the floor. Keep existing whole-unit multipliers and breakdowns for every combatant (Adventurer, creature, Demon Lord).
- Ensure physical weapon flat damage excludes staff/wand. For mage/staff basic baseline use base damage via the current magical route rather than a flat physical staff bonus.

### New game flow and save safety
- Character creation asks only for name and Male/Female. Remove the Aura Knight S+ skill radio selection and its loader/validation.
- New Demon Lords use the base/Human Demon Lord catalogue and Body/Magic unlock rules. E-rank has no racial skills yet but always has Basic Attack.
- Legacy Aura Knight startingSkill data may remain in old save payloads, but do not treat it as the new authoritative Demon Lord race skill system. Do not delete unrelated fields, add a save version/migration, or change save serialization.
- Unlocked skills should be deterministically recomputed from race + Body/Magic rank, not maintained as a duplicate per-turn saved tracker.

## Expected current-main implementation architecture map

| File / entry | Implemented behavior | Continuation / verification |
|---|---|---|
| `data/demon_lord_race_skills.js` | Canonical 220-skill catalogue for 11 races; physical unlock uses effective Body, magical unlock uses effective Magic; generic/base aliases share Human definitions exactly. | Keep it as the source of truth; do not create a second saved unlock roster. |
| `engine.js` `createInitialState` | New player stores name/gender and hydrates the base Demon Lord profile; Aura Knight selector validation removed. | Confirm no stale `startingSkill` reference exists in the new-game branch. |
| `index.html` | New-game path asks for name/gender only; no Aura Knight selector, selection state, or selection listener. | Keep name/gender-only flow; do not add a manual skill picker. |
| `dev.html` | Stats screen shows Basic Attack and Body/Magic unlock counts; combat skill list includes Basic Attack and unlocked Demon Lord racial skills. | Verify cost display and labels keep Basic Attack distinct from skill attacks. |
| `engine.js` `combatAttack` / `resolveBasicAttack` | Player Basic Attack resolves through shared hit/formation/damage path; consumes 3 stamina, and player action caller charges 1 BP. | Keep it free of skill-only multipliers/effects. |
| `engine.js` allied/hostile tactical AI | Basic Attack is scored alongside unlocked skills; chosen action uses the same resolver, and each caller charges 1 BP exactly once. | Verify resource affordability, cooldown fallback, and the `use_skill=0` path. |
| `engine.js` `unitPower` | Existing composite power model remains; attack contribution is floored at the correctly calculated Basic Attack baseline for all combatants. `basicAttackFloor` is included in the breakdown. | Preserve all existing rank/stat/equipment/defense/HP/injury/skill/Veterancy factors. |
| `rival-worker.js` | Worker imports the new Demon Lord skill catalogue before `engine.js`. | Keep Worker catalogue loading and cache versions aligned with browser loading. |
| `SYSTEMS.md` | Updated creation, tactical combat, and autobattler rules. | Basic Attack must be documented as 1 BP + 3 stamina for all tactical combatants. |
| `tests/demon-lord-race-skills.test.cjs` | Covers 220 definitions, race splits, base/Human identity, unlock distribution, Body/Magic progression, specialization, D-rank affordability, and scaling. | Keep tests aligned with catalogue changes; include effective-rank/SS-rank coverage. |
| `tests/player-character-creation.test.cjs` | Covers name/gender-only creation, save/load, absence of Aura Knight chooser, Stats display, and a paid Basic Attack. | Run after engine changes; preserve legacy save compatibility checks. |
| `tests/tactical-skill-ai.test.cjs` | Covers Basic Attack scoring and resource affordability. | Add full-engine AI integration coverage if the existing tactical test harness supports it. |
| `tests/world-autoresolve.test.cjs` | Covers the universal attack floor and retained composite multipliers for Demon Lord world power. | Verify the floor is universal and stronger skill output exceeds it. |

## Suggested implementation sequence

1. Re-read this guide and current-main versions of README.txt, IMPLEMENTATION_SPEC.md, IMPLEMENTATION_LOG.md, SYSTEMS.md, DESIGN_DECISIONS.md, engine.js, rival-worker.js and all affected tests. Current baseline is 3d9a8156d7cb229e32976acb5661257128c469c2. Preserve PR #78 and #79 changes; do not cherry-pick the stale feature branch wholesale.
2. Implement and unit-test the isolated race catalogue and deterministic unlock helper first. Ensure base Demon Lord and Human return the exact same shared definitions.
3. Integrate the resolver into new-player initialization, player combat skill lookup, rival Demon Lord simulation/Worker, and race activation at level 3. Keep skill unlocks derived rather than persisted as a new state tracker.
4. Implement shared Basic Attack resolution/cost and tactical AI selection. Compare candidate actions through one AI path; avoid charging BP or stamina twice. Preserve all existing defense, attack-check, hit, and damage calculation behavior.
5. Add the autobattler floor to the existing unitPower attack contribution only. Do not remove or reorder the existing rank/stat/level/equipment/HP/injury/skill/Veterancy multipliers.
6. Remove Aura Knight character-creation choice from index.html and engine profile validation. Update Stats rendering and script/Worker cache versions.
7. Add focused tests, run syntax checks and the complete repository test command as actually defined by current package files. Record test command and outcome; don't guess CI status.
8. Update SYSTEMS.md, IMPLEMENTATION_SPEC.md status/acceptance, and append implementation details to IMPLEMENTATION_LOG.md; update DESIGN_DECISIONS.md only if confirmed lasting behavior is actually implemented.
9. Refresh the branch against the latest main, inspect the complete diff for unrelated changes, verify CI on PR head, and open the PR. Do not merge without an explicit merge request.


## Current-main port notes

- The working branch was created directly from the current main SHA above; do not merge the earlier stale branch into this branch.
- Current `engine.js` retains PR #78 rival Vassal recruitment, AP-isolation logic, and worker-safe scheduling. Verify those symbols still exist after every later engine edit.
- Current `index.html` retains PR #79 Known Parties changes. Only the new-game Aura Knight skill choice and its loader/listeners/validation were removed.
- Basic Attack candidate scoring is separate from skill-use preference gating: `use_skill=0` must still allow Basic Attack.
- The full GitHub Actions suite is the merge gate. The test list in `.github/workflows/tactical-skill-ai.yml` must continue to contain `tests/rival-vassal-recruitment.test.cjs`.

## Non-goals / guardrails
- No new resource types, novel skill-effect systems, or unrelated combat redesign.
- No change to existing Adventurer class skill catalogues other than universal Basic Attack availability/cost.
- No Demon Lord physical unlock based on Power; it is Body.
- No free Basic Attack and no action spam; exactly 1 BP + 3 STA.
- No race-specific auto-skill unlock counter persisted per turn; derive from current ranks.
- No save-version change/migration or destructive rewrite.
- Do not modify the independent Vassal recruitment PR #78.
