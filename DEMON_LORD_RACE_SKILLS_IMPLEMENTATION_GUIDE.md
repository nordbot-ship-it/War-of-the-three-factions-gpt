# Demon Lord Race Skills and Basic Attack — Implementation Handoff

**Baseline:** main at 30056959905e71470a2436f4abbbe902b427d290 (verified before source changes).
**Branch:** feat/demon-lord-race-specific-skills.
**Status at docs-first checkpoint:** Requirements and architecture map documented; gameplay implementation pending.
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

## Current-source architecture map (main baseline)

| File / entry | Existing behavior | Implementation use |
|---|---|---|
| data/monster_catalogue.js | Defines demon_lord base template and 11 demon_lord_<race> templates; each has E base rank, 100 HP/stamina/mana base anchors, and race stat bonuses. | Resolve base race to Human skill pool; look up assigned demonLordRace after level-3 specialization. |
| engine.js createInitialState (~line 250) | Validates a supplied profile's startingSkillId against S+ Aura Knight and stores startingSkill / activeSkills. | Remove Aura Knight validation; preserve name/gender; initialize Demon Lord skill resolver state without saving a duplicate unlocked roster. |
| index.html (~line 3228) | loadAuraKnightStartingSkillPool, radio rendering, and selection validation in the new-game flow. | Remove the class-catalogue fetch and skill-choice controls; continue using name/gender. |
| dev.html stats() (~line 486–510) | Stats card displays saved startingSkill as the selected skill. | Display Basic Attack and current Body/Magic unlock counts/skills instead of Aura Knight selection. |
| engine.js combatAttack (~line 11123) | Only accepts a skill in activeSkills/legacy startingSkill; currently throws that basic attacks are unavailable. Skill path handles range, cost, damage, effects. | Add an explicit Basic Attack branch that uses the common hit/damage path, has 1 BP + 3 STA cost, and cannot invoke skill-only effects. |
| engine.js tactical unit AI (~line 11620 onward) | Allied units already have a normal-hit path hitEnemy; physical attack currently spends a different stamina amount. Skill selection is attempted separately. | Unify the default hit with Basic Attack rules/cost, and make the basic action an explicit candidate alongside skill actions. Ensure action budget is charged once. |
| engine.js unitPower (~line 14053) | Full composite power formula; current special Demon Lord branch sets attack contribution to zero without unlocked offensive skills, while ordinary units keep a basic damage estimate. | Make the attack contribution at least the universal base/basic-attack floor; keep all existing formula multipliers and output breakdowns. |
| skill-system.js | Existing active skill catalogue, tactical skill scoring, BP/HP/stamina/mana cost resolution, and affordability API. | Reuse; add a Basic Attack action scorer/helper only if needed, without changing generated Adventurer class pools. |
| rival-worker.js loadDependencies() | Worker imports race/monster catalogues, class skill profiles, skill system, engine, and rival simulation. | Import the new Demon Lord race skill module before engine.js in the Worker too. |
| SYSTEMS.md | Still documents Aura Knight as a temporary character-creation skill choice. | Replace with name/gender-only creation, race-skill unlock, skill costs, Basic Attack, and autobattler floor rules after implementation. |
| tests/player-character-creation.test.cjs | Asserts Aura Knight skill choices/validation and saves. | Replace with name/gender-only profile and absence of Aura Knight selection tests. |
| tests/demon-lord-races.test.cjs | Covers base/racial Demon Lord profiles, race eligibility/activation, stats. | Add race-skill assignment, Body/Magic unlock, level-3 race switch, generic/Human alias tests. |
| tests/tactical-skill-ai.test.cjs, combat tests | Cover skill affordability/scoring; current suite is very small. | Test explicit Basic Attack scoring, affordability/cooldown fallback, 1 BP/3 STA, and skill-vs-basic preference. |
| tests/world-autoresolve.test.cjs | Contains helper worldPowerFor(member) and breakdown assertions. | Test basic-attack floor across unit types and retention of armor/gear/level/rank/skill/veterancy multipliers. |

## Suggested implementation sequence

1. Re-read the latest main/branch versions of this guide, README.txt, IMPLEMENTATION_SPEC.md, IMPLEMENTATION_LOG.md, SYSTEMS.md, DESIGN_DECISIONS.md, and every source/test file before making changes. Rebase/update onto current main; do not assume this guide's approximate line numbers remain fixed.
2. Implement and unit-test the isolated race catalogue and deterministic unlock helper first. Ensure base Demon Lord and Human return the exact same shared definitions.
3. Integrate the resolver into new-player initialization, player combat skill lookup, rival Demon Lord simulation/Worker, and race activation at level 3. Keep skill unlocks derived rather than persisted as a new state tracker.
4. Implement shared Basic Attack resolution/cost and tactical AI selection. Compare candidate actions through one AI path; avoid charging BP or stamina twice. Preserve all existing defense, attack-check, hit, and damage calculation behavior.
5. Add the autobattler floor to the existing unitPower attack contribution only. Do not remove or reorder the existing rank/stat/level/equipment/HP/injury/skill/Veterancy multipliers.
6. Remove Aura Knight character-creation choice from index.html and engine profile validation. Update Stats rendering and script/Worker cache versions.
7. Add focused tests, run syntax checks and the complete repository test command as actually defined by current package files. Record test command and outcome; don't guess CI status.
8. Update SYSTEMS.md, IMPLEMENTATION_SPEC.md status/acceptance, and append implementation details to IMPLEMENTATION_LOG.md; update DESIGN_DECISIONS.md only if confirmed lasting behavior is actually implemented.
9. Refresh the branch against the latest main, inspect the complete diff for unrelated changes, verify CI on PR head, and open the PR. Do not merge without an explicit merge request.

## Non-goals / guardrails
- No new resource types, novel skill-effect systems, or unrelated combat redesign.
- No change to existing Adventurer class skill catalogues other than universal Basic Attack availability/cost.
- No Demon Lord physical unlock based on Power; it is Body.
- No free Basic Attack and no action spam; exactly 1 BP + 3 STA.
- No race-specific auto-skill unlock counter persisted per turn; derive from current ranks.
- No save-version change/migration or destructive rewrite.
- Do not modify the independent Vassal recruitment PR #78.
