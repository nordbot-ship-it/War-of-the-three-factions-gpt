## Player-facing Talk To The Evil God addition (implementation in progress — 2027-01-02)

The Dungeon screen includes a separate **Talk To The Evil God** tab after TEST. It is a front end for the world Dungeon Master, not the tactical combat AI. Requests go through `/api/world-director` events `player_chat_init` and `player_chat`. The tactical `/api/dungeon-master` path is unchanged.

### Per-world identity and favor gates

At new-game initialization, the world-DM model chooses its own name and one integer from each user-defined range:

| Saved field | Meaning | Permitted range |
|---|---|---:|
| `ordinaryQuestions` | Further ordinary questions | 20–35 favor |
| `favoredOne` | Player becomes the god's Favored One | 45–65 favor |
| `specificActions` | Specific divine/world-action requests | 60–85 favor |
| `ultimateChaosChampion` | Request for Ultimate Chaos Champion recognition | 85–100 favor |

The engine validates all four integers and the name before setting initialization complete. It stores the name in `world.dungeonMaster.godName` and the selected gates in `world.dungeonMaster.playerChat.favorThresholds`. Subsequent player, scheduled world-review, and battle-review prompts include the exact saved identity and gate values. Loading a save reuses them; they are not rerolled and no hard-coded default is substituted.

### Player conversation and rewards

- The first qualifying gameplay/mechanics question is free. A successful first answer grants +10 existing player SP and appends `Here Is A Gift For Your Courage:`; a saved receipt prevents duplicate grants.
- Asking the god's name uses the saved identity and consumes no question or favor.
- Broad existential lore questions are deflected with `Hmm Why Don't You Find Out For Yourself`.
- Ordinary questions, specific action requests, and Ultimate Chaos Champion requests are gated by the corresponding saved AI-selected threshold. Below an applicable gate, the game replies `Your God Does Not Answer`.
- A failed, unavailable, rate-limited, token-exhausted, or invalid provider response replies `Your God Does Not Hear You` and does not consume the free question or grant the SP reward.
- Verified completion of a Dungeon Master quest with the player as a participant grants +10 favor once. Player behavior observations are added to the existing 30-day review context; they do not create a new continuous AI loop.

### Divine actions and event log

Player-directed events, divine effects, and agents use the existing validated action systems. Specific requests are limited to supported event/effect profiles, and player dungeon mutations may target only the player's real primary home lair. Ultimate Chaos Champion is granted only after an existing temporary champion agent is successfully created for the player. The chat displays a bounded persistent AI event log including initialization, messages, decisions/actions, quest/favor rewards, and temporary divine lifecycle outcomes.

All chat, identity, threshold, and event-log data is additive under the existing saved `world.dungeonMaster` record. Rival Demon Lords receive a one-time +10 SP first-turn bonus and one verified confidence-100 report/dossier fact about a real nearest neighboring rival dungeon. Save format v2, IndexedDB, and cloud-save protocol are unchanged.

**Validation status:** implementation is in progress on `feat/evil-god-player-chat-rebased-latest-main-20270102`. Regression tests have been added but not run, per the user's instruction to defer all testing until the final implementation phase. This section must be updated with actual final results before merge.

---

# Dungeon Master System — Full Implementation Guide

**Purpose:** Authoritative feature specification for implementing the Dungeon Master as the persistent AI director and evil god of War of the Three Factions.

**Requirements authority:** Rules described as user requirements below were explicitly established in the December 31, 2026 design conversation. Engineering details describe the required implementation boundary. Numeric balance values not supplied by the user must remain centralized, configurable, and documented as implementation defaults rather than represented as user-approved balance decisions.

**Current implementation status:** The repository already has a Dungeon Master battle-dialogue endpoint at **api/dungeon-master.js**. That endpoint handles tactical dialogue and validated dialogue-driven proposals. It is not the world-event director described here. The world director, event lifecycle, favor/memory system, and filtered world-battle intervention flow are new work.

**Scope:** Implement the complete system described here. This guide does not authorize unrelated gameplay changes, a new general wild-monster ecosystem, changes to victory conditions, or destructive save migrations.

---

## 1. Product vision and identity

The Dungeon Master represents the world's evil god. It is not a neutral referee, a faction commander, or a helper that automatically sides with Chaos. It is a bored, cruel, manipulative intelligence that uses every faction and important character as entertainment.

### 1.1 What the world believes

- **ORDER and Neutral humans:** Public religion and folklore describe the god as a benevolent, saving angel or divine protector. Humans believe it is good.
- **Demon Lords:** They know the truth: the god is evil and deliberately pretends to be good to humanity while trying to bring about the deaths of at least half of humanity.
- **The player:** The player is a Demon Lord and knows the god's true nature.
- **The god's actual attitude:** It does not intrinsically prefer Order, Neutral, Chaos, Demon Lords, adventurers, or the player. All are toys. It may repeatedly help a named human story character, then favor a rival Demon Lord, then torment the player, depending on favor, personality, goals, and amusement.

The hidden desire to kill at least half of humanity is part of the god's lore and long-term agenda. It does not make the god a simple Chaos faction AI. The god may help human characters, give them quests, and make them powerful when that is entertaining or consistent with its favor and personality. Do not silently alter existing faction victory rules to implement this lore.

### 1.2 Core design principle

The AI is the god's creative director; the game engine remains the authority over game state.

The model may observe approved snapshots and propose structured actions. It must never execute arbitrary JavaScript, invent arbitrary game-state fields, directly write saves, bypass validation, or mutate the simulation by returning prose. Every proposal passes a deterministic engine validator and then uses existing game systems.

The god may be unfair, deceptive, sadistic, and unpredictable. It must not be mechanically unconstrained: every intervention needs a valid target, a defined duration or lifecycle, a legal effect, and an auditable result.

---

## 2. Existing repository systems to preserve and reuse

This guide was prepared against the latest inspected main commit **195cc3655e03bc2a36743e119893b90991a294aa**.

Relevant verified systems include:

- **api/dungeon-master.js** and **api/README.md**: existing server-side tactical dialogue endpoint. It uses server-only provider credentials and returns validated dialogue proposals. Preserve its current behavior and client contract.
- **engine.js**: authoritative world state, country/adventurer registries, event logging, population/economy functions, and **GameEngine.resolveWorldRaidBattle**.
- **world-expeditions.js**: existing 20,000-territory graph, route calculation, event-driven expedition travel, scheduled arrivals, and encounter dispatch.
- **world-raid-scheduler.js**: daily country/party decision scheduling and autonomous world raids. It does not create wild monster encounters.
- **war-management.js**: existing territory, war, settlement and ownership rules.
- **named-story-character-roster.js**: canonical story-character lookup. Use stable story-character identity validation rather than matching names.
- **demon-lord-simulation.js** and **lord-records.js**: persistent rival Demon Lord simulation/record ownership. Reuse the unified rival-Demon-Lord data; do not create a second rival registry.
- **items.js**: existing item definitions and item/equipment operations. Use existing item and inventory systems for treasure and rewards.
- **SYSTEMS.md**: current world travel, raid, population, income, combat and persistence behavior.
- Relevant tests include **tests/world-autoresolve.test.cjs**, **tests/world-expeditions.test.cjs**, **tests/world-raid-scheduler.test.cjs**, **tests/world-battle-intelligence.test.cjs**, **tests/story-character-roster.test.cjs**, and existing API/engine tests.

These are inspection targets, not permission to assume every helper has the required behavior. The implementing agent must read the latest main source and tests, identify actual entry points, and integrate with the current implementation rather than replacing it with an older design.

### 2.1 Important existing constraints

1. World battles currently use the authoritative single-roll **GameEngine.resolveWorldRaidBattle** autoresolver and its existing casualty, XP, Veterancy, roster-writeback and report behavior. Preserve it.
2. Existing world battle outcomes are **Domination, Decisive, Pyrrhic Victory, Draw, Defeat, Crushing Defeat, and Wipe**. Divine intervention must work with these outcomes rather than creating a parallel resolver.
3. The existing world expedition graph has 20,000 territories and route costs. Use it for divine raiding parties and territory hazards.
4. Existing world systems explicitly do not generate free-roaming wild monster encounters. Keep that rule.
5. The current country income routine runs on a 30-game-day interval and derives income from each country's current population. It also contains existing denomination handling and a guild allocation. Economic events must modify that pipeline without replacing its base formula or allocation.
6. Named story characters are identified by the existing storyCharacters registry and matching storyCharacterKey. The canonical roster currently includes Vlad Soara, Holo William, Sung Jin-Woo, Cellinia Texas, Long Haochen, Tang San, Ryomen Sukuna and Lappland Saluzzo. Do not identify a character by display name alone, create duplicates, or respawn a dead story character.
7. The existing country.reservePopulation / Adventurer reserve counters participate in persistent Adventurer materialization. Do not assume this is automatically the same data as a territory's civilian reserve population. Trace the authoritative population model before applying disaster deaths. Update every derived/aggregate population counter consistently.
8. Existing country and Demon Lord intelligence stores are authoritative. Do not create duplicate guild, party, or country dossiers for Dungeon Master discoveries.

---

## 3. Two distinct AI observation schedules

The god uses two separate observation channels. Do not merge them into one continuously running AI call.

### 3.1 World and story director — every 30 in-game days

**User requirement:** Event-based activity is reviewed only once every 30 game days.

At each 30-day boundary, send the AI one compact, authoritative world snapshot. The model uses it to:

- Review the status and progress of every active world event and story arc.
- Create new events, quests, bargains, objectives, blessings, curses, agents or story arcs.
- Modify, extend, redirect, complete or terminate existing events and story arcs.
- Update favor toward eligible characters and parties.
- Select or release characters/parties to be tracked for story/event battles.
- Decide which events should become discoverable through intelligence and which effects should be immediately felt by their targets.
- Decide whether long-running objectives remain interesting or should be changed.

The AI must not receive the entire world state every turn or every day. It receives the scheduled snapshot only.

The engine may process deterministic effects and expiry of approved events between AI reviews. For example, a 12-day curse must expire on its specified turn without waiting for the next 30-day model call. That is ordinary game simulation, not another AI review.

**Cadence and idempotency:**

- Anchor the cadence to the in-game day counter, not real-world time.
- Evaluate on 30-day boundaries (Day 30, 60, 90, and so on, unless the current game clock establishes another canonical day origin).
- Persist the last successfully evaluated game day.
- Save/load, refresh, duplicate day-boundary callbacks, or retries must not submit the same world review twice or apply the same proposals twice.
- A failed provider call must not advance the successful-review marker. Use the scripted fallback in Section 11, or a bounded deterministic retry policy that cannot double-apply actions.
- Do not run a separate AI call for each event, quest step, character conversation or ordinary daily scheduler tick.

### 3.2 Filtered world-autobattle director — only selected battles

**User requirement:** The AI receives world-autobattle information only for battles involving at least one of:

1. The player Demon Lord.
2. A canonical registered named story character.
3. A character or party explicitly marked by the Dungeon Master as a story/event-chain participant.

Examples include a rival Demon Lord selected as a temporary divine agent, an Adventurer party given a divine mission, a character involved in a long-running obsession/rivalry arc, or a party taking part in an active god-authored quest.

All other world battles resolve normally without a Dungeon Master AI request.

**Battle watchlist rules:**

- Use stable character/party IDs. For canonical story characters, use the verified storyCharacterKey and canonical roster lookup.
- When the god marks a character or party for a story/event chain, record the chain/event ID, reason, start day/turn, and explicit end day/turn or release condition.
- A temporary divine agent is watched only for the duration of the assignment and any explicitly attached story chain. It is not watched forever.
- If any combatant in a world battle is currently eligible, that battle is eligible for review.
- Expired/released actors immediately stop generating AI battle requests unless another active chain independently marks them.
- Do not send ordinary battles to the AI simply because one side belongs to Order, Neutral or Chaos.
- Keep tactical dialogue requests in the existing endpoint separate from world-autobattle intervention requests.

**Intervention timing:** Integrate the AI decision at the safe point in the existing world-autoresolve pipeline where the engine has a complete battle snapshot and a baseline result, but before final outcome-dependent casualty settlement and persistent writeback. Choose the exact hook only after reading the current resolver. If the resolver cannot safely pause there, refactor only the smallest part necessary while preserving the single-roll resolver and deterministic testability.

The AI receives the relevant battle snapshot and engine baseline outcome. It may decline to intervene or propose a legal outcome intervention. The engine validates the proposal and settles casualties, injuries, XP, reports and roster state consistently with the accepted outcome. Never change the displayed outcome without reconciling actual casualties and the battle report.

---

## 4. Favor system and personality

### 4.1 Favor is individual, persistent and faction-neutral

**User requirement:** The god tracks favor toward the player, named story characters, and any character or party it explicitly marks as a story/event-chain participant.

Favor is not faction reputation. Do not give Order, Neutral, Chaos, Demon Lords or the player a built-in alignment bonus or penalty. The god can favor a human hero just as much as a Demon Lord.

Track favor against stable target identity. Support individual-character targets and party targets where the god favors a whole party. A character's favor remains attached to that character if they change party, country or location. Party favor remains attached to the stable party identity.

Favor must persist and be included in the next 30-day review. It must not be silently recalculated from faction alignment.

### 4.2 How favor affects behavior

Higher favor should make the god more likely to:

- Select that character/party for attention.
- Offer quests, bargains, secret opportunities and rare rewards.
- Grant temporary blessings, empowerment or rescue/intervention.
- Choose to make the target's storyline more important or give them a dramatic role.
- Revisit their progress and continue a story arc involving them.

Favor is a tendency, not a guarantee of victory or permanent protection. The god may still give a high-favor target a cruel, dangerous or deceptive quest if that is consistent with its personality and objectives. It may help a low-favor target when a sufficiently amusing or strategically interesting event warrants it.

The AI should normally help or reward higher-favor targets more often than lower-favor targets. It must not interpret “evil god” as “always hurt humans” or “always help Demon Lords.”

### 4.3 Favor changes

The god may adjust favor based on events it observes: completing/refusing a divine quest, courage, betrayal, sacrifice, cleverness, cruelty, surprising or entertaining the god, defying it, or participating in an event that advances one of its goals.

The model may propose a favor adjustment with a reason. The engine validates the target, clamps the value to the configured range, records the reason and source event, and prevents duplicate application. Keep the favor scale and balance weights in one configuration source. A neutral shared starting value is required; do not initialize all Demon Lords above humans or vice versa.

### 4.4 Personality dimensions

Personality must affect actual action selection, not merely dialogue. Support configurable weighted traits that can coexist:

- **Sadistic:** prefers suffering, cruel tests, deceptive quests and disproportionate punishments.
- **Manipulative:** prefers misinformation, bargains, betrayal, rivalries, obsession arcs and indirect consequences.
- **Chaotic:** prefers unexpected events and abrupt reversals.
- **Strategic:** pursues long-running faction conflicts and carefully prepared interventions.
- **Greedy:** creates treasure opportunities, economic disruption and contests over rare items.
- **Favoritist:** prioritizes high-favor individuals and parties more strongly.
- **Vengeful:** remembers insults, refusals and perceived betrayal, then arranges delayed consequences.
- **Amused / theatrical:** creates entertaining, ironic or spectacular situations without necessarily favoring a faction.
- **Indifferent:** intervenes rarely, but may create an enormous event when sufficiently bored.

Personality weights influence event category, target selection, severity, deception, quest rewards, intervention frequency, favor adjustments and objective selection. They never override engine validation or the faction-neutral favor rule.

---

## 5. World event director

The AI can create, modify, extend, redirect, end, resolve or cancel world events. Events are broad physical, economic, supernatural or political changes that the player can experience directly or discover through existing intelligence systems.

Every event needs a stable ID, category, title/summary, hidden truth, public/rumored description where relevant, target IDs, start day/turn, expiry or completion condition, severity, effects, discovery rules, provenance and an idempotency key.

### 5.1 Natural disasters

Supported examples:

- Earthquakes
- Volcanic eruptions
- Floods
- Severe storms
- Wildfires
- Blizzards

**User requirement:** When a natural disaster affects an ORDER city tile, it must permanently kill some of that city's/country's reserve population.

Implementation requirements:

- Target real existing city tiles and resolve their current country/owner through authoritative territory and country data.
- Calculate population loss in the engine from a validated severity profile. The AI may select event, location and severity; it must not send arbitrary population totals or bypass caps.
- Population loss is permanent. No automatic recovery, replacement, respawn or later population event may restore the dead population.
- Reconcile the authoritative affected-country population and all relevant reserve/aggregate counters. Preserve active named Adventurer and party identity unless a separately specified effect explicitly targets them.
- The loss must affect future population-derived monthly income through the existing country-income calculation.
- Do not invent a new country, territory or city to host the disaster.
- Disaster effects on non-ORDER territory may be authored, but the mandatory population-loss rule established here is specifically for ORDER city tiles. Do not silently apply the ORDER rule to a different population model.

The precise death range by severity is a centralized balance constant, not a value freely chosen by the language model.

### 5.2 Economic disruptions and prosperity

Supported examples:

- Trade route collapse or temporary closure
- Resource shortage
- Merchant caravan arrival
- Sudden prosperity / trade boom
- Temporary market disruption
- Valuable shipment lost or recovered

**User requirement:** These events must decrease or increase ORDER countries' monthly income generated from their population.

Implementation requirements:

- Attach an economic modifier to affected country/countries with defined start/end days.
- Apply the modifier inside the existing 30-day population-derived country income payout. Do not create a second income system, directly mint monthly income every turn, or permanently alter the base income formula.
- Preserve existing currency denomination handling, country/guild treasury separation and guild share.
- A modifier must not compound on each monthly payout. The same active event contributes its defined modifier once to the payout calculation.
- A caravan may produce a one-time treasury or item reward if the event says so; recurring prosperity must use the monthly payout hook.
- Events may target any valid country and must not encode a faction-wide preference. The directly requested ORDER monthly-income effect must be fully covered.
- Ending/expiring an event removes only that event's modifier; it must not erase another active event's modifier.

### 5.3 Treasure discoveries

Treasure discoveries may benefit **both sides**. They are not reserved for Chaos/Demon Lords or Order. Neutral targets may also receive discoveries where appropriate.

Examples include buried gold, a hidden treasury, lost equipment, rare materials, a unique item/artifact, a hidden dungeon vault, or a merchant caravan carrying a valuable item.

Rewards must be granted through existing treasury, inventory, equipment and item-catalogue systems. The god may create a one-off quest reward normally associated with high-level Alchemy, but the item/effect must still be a valid engine-recognized item or a specifically validated one-off reward schema. The model cannot invent arbitrary item IDs or unsupported item effects.

Each discovery is claimable at most once. A hidden discovery can first appear as an uncertain intelligence lead and become a confirmed reward after the party reaches the actual location. Use existing intelligence ownership and sharing rules.

### 5.4 Supernatural phenomena — concrete gameplay effects

There are no ordinary wild monsters on the world map. Monsters belong to Demon Lord rivals and their dungeons. Supernatural phenomena must therefore change the territory, characters, dungeons, information or existing owned forces; they must not create roaming monster activity.

Use these event concepts:

1. **Mana Surge:** A temporary magical-energy field centered on a real territory or dungeon. While active, eligible characters in that area receive a configured temporary Mana/Magic benefit through existing stat, resource or status-effect hooks. It may make magic more powerful or more sustainable, but it does not spawn creatures.
2. **Cursed Land:** A territory becomes spiritually hostile. Its explicit mechanical meaning is a temporary route hazard: world-route traversal cost increases, or the tile becomes impassable if the event specifically marks it inaccessible. A party that enters or remains in the area may also receive a specified non-removable divine curse if the event includes that effect. It does not create a random monster battle.
3. **Demonic Corruption:** A visible supernatural contamination state on a real territory. It may temporarily reduce that territory's existing economic yield, increase its travel hazard, or apply a defined curse to people entering it. Each event must select its actual effects; “corruption” alone is not an unexplained hidden stat. It does not convert ownership or create monsters unless a separate validated territorial action explicitly does so.
4. **Magical Anomaly:** A localized temporary distortion of existing magic. Examples include a configured temporary bonus/penalty to Magic effectiveness, Mana regeneration or Mana costs for combatants operating in the affected area. Implement only through existing effect hooks or the new bounded divine-effect layer. Do not introduce a new currency, attribute or combat resource.
5. **Dungeon/territory supernatural activity:** Instead of “increased wild monster activity,” the god may temporarily heighten the alertness or effectiveness of an existing Demon Lord dungeon's owner-controlled defenders, increase Adventurer interest in a registered dungeon, or cause a specific dungeon to become unusually active. Only the dungeon's already-owned monster roster may be used.

The AI must choose an actual effect profile and duration. The engine must not interpret a vague supernatural label as permission to invent arbitrary mechanics.

### 5.5 Population events and migration

Supported examples: refugee movements, plagues, voluntary/forced migration, a settlement being abandoned, population relocation following disaster, and a country losing population through permanent deaths.

**User requirements:**

- ORDER population has a fixed maximum established at the beginning of the game.
- ORDER can lose population, but it can never gain population. Its initial maximum/population cap must never be raised by the god or migration.
- A migration from country A to country B removes the same number of people from A that it adds to B. Migration is a transfer, not population creation.
- Migration into an ORDER country is prohibited, even if people leave another country. No event, reward, prosperity effect or immigration action may increase ORDER population.
- Migration out of ORDER permanently reduces ORDER population and can reduce future monthly income.
- Non-ORDER countries may gain population by receiving migrants from another country, provided the source country loses the same number and has enough available population.
- Deaths from plague, disaster or other events are not migration and are permanently lost; do not add those people to another country's population.
- No event may respawn a person or restore population lost through death.

Implementation details:

- Use existing authoritative country population records and initial population data. If the source of the ORDER starting cap is not directly represented in the current save, derive it from the authoritative initialization record and persist only the additive baseline required to enforce the cap.
- Validate source/destination IDs and available population in the engine. The AI proposes a migration; the engine performs the paired decrement/increment atomically.
- Do not confuse civilian reserve population with country.reservePopulation used for materialized/unmaterialized Adventurers. Trace and reconcile the actual data model before writing population deaths or migration.
- The sum of source and destination population is conserved for migration. Total living population decreases only for actual deaths.

### 5.6 Territorial conditions and what “dangerous” means

A territory may become corrupted, blessed, cursed, dangerous or temporarily inaccessible.

**Dangerous has a concrete meaning:** the tile is a route hazard in the existing world-expedition graph. While active, it increases route traversal cost and can delay expeditions. At the severe end, an event may mark the territory temporarily impassable so the existing routefinder avoids it or reports no passable route.

- A dangerous tile does not imply monsters, an ambush, a battle or a random casualty roll.
- If the god wants an actual raid or battle, it must create/dispatch a divine raiding party or use another explicit existing combatant.
- Additional local consequences (curse, disaster exposure, economic reduction, etc.) must be named as separate validated effects in the event.
- Temporary inaccessibility must expire or be explicitly ended, and route recalculation must respect existing expedition rules.
- The state is visible to characters only when seen/discovered under existing information rules; the player must not receive omniscient information merely because the AI knows the event.

Blessed/corrupted/cursed territory effects should use the same event lifecycle and route integration. Do not create a parallel map, ownership layer or movement system.

### 5.7 Dungeon phenomena

Supported examples: mutating an existing dungeon's environment or room arrangement; creating a hidden floor/area; creating a new entrance to an existing dungeon; concealing an existing entrance/floor from ordinary intelligence; adding/removing/changing existing rooms, traps, hazards, lighting or environmental conditions; and opening a temporary vault or treasure chamber.

**Monster ownership rule:** Monsters remain owned by their Demon Lord and belong to that Lord's dungeon/forces. There are no monster migrations between Demon Lords and no free-roaming monster migrations on the world map. Do not move monster stacks from one owner's dungeon to another.

A dungeon mutation may change terrain, layout, traps, conditions, access, secrets or treasure. Preserve dungeon ownership and use existing dungeon tile/room types and room-generation rules. If a proposed mutation requires an unsupported room type or new gameplay mechanic, add the smallest explicit engine-supported feature needed and test it; do not let the AI invent it at runtime.

A quest may deliberately send an Adventurer party to a high-rank dungeon under false pretenses. The dungeon's actual owner-controlled defenders and existing dungeon rules resolve the danger. The AI must not secretly populate that dungeon with unrelated wild monsters.

---

## 6. Quests, scenarios and long-running story arcs

The god can create specific quests for the player, rival Demon Lords, named story characters, Adventurer parties, countries or other eligible parties.

Quests may be honest, deceptive, dangerous, absurd, generous, manipulative or multi-stage.

### 6.1 Quest capability

A quest may include:

- A visible task and a hidden actual purpose.
- One or more objectives, targets, locations and deadlines.
- A messenger, divine sign, rumor, false intelligence report or secret offer as its delivery method.
- A reward, curse, bargain, future obligation or no reward.
- Success, partial success, failure, refusal, abandonment and betrayal outcomes.
- A chain of follow-up events that changes after the target's actions.
- A choice where every option has a meaningful consequence.

A quest can promise rare loot that would normally require exceptionally high Alchemy. It can also send a party to “find something” in a dungeon secretly ranked S and likely to kill them. This deception is intentional and allowed by the god's personality. The engine still resolves the actual dungeon using its real rank, owner, monsters and rules.

### 6.2 Rewards and outcomes

- Use existing XP, item, equipment, inventory, currency and progression systems.
- Rare rewards must be valid, uniquely identified and granted once.
- The AI may select existing rewards or propose a validated one-off divine reward. It cannot invent arbitrary item effects or directly edit a character's stat/skill records.
- A failed or fatal quest may still have story, information or follow-up consequences.
- Do not resurrect dead characters or recreate deleted parties as a quest reward. Follow existing death rules.

### 6.3 Named story-character narratives

The god can create bespoke storylines involving registered named story characters. Examples include causing one character to develop an obsession with another; creating rivalry, admiration, envy, jealousy, loyalty, distrust, fear or revenge; arranging repeated encounters; giving a character a private divine mission; making one believe another betrayed them; creating rescue/betrayal/sacrifice/competition/alliance arcs; or rewarding/punishing participants based on their actions.

Use stable story-character keys and canonical IDs from the existing roster. Do not use display names as identity keys. The AI may create narrative state and propose changes to existing relationship/party systems where supported. Do not create a parallel duplicate relationship graph simply to store every story beat.

Obsession and similar story states need an owner, target, reason, start/end condition, active event/chain ID and history. The state progresses at the 30-day world review, while the engine handles deterministic timers and event completion between reviews. Named characters remain subject to existing death and save rules.

### 6.4 Multi-stage event chains

Events and quests should form persistent chains, not just disconnected random rolls. Every chain needs:

- Stable chain ID and named participants.
- Current stage and previous completed stages.
- Active objectives, unresolved branches and deadline.
- Hidden truth versus currently known information.
- Rewards, risks and consequences already committed.
- Next review day and explicit completion/cancellation rules.
- Character/party watchlist entries needed for filtered battle intervention.

The god may continue, branch, rewrite or terminate a chain at a 30-day review. Existing completed consequences must not be silently undone.

---

## 7. Divine intervention in world battles

### 7.1 Outcome manipulation

For an eligible battle only, the god may decide to intervene after reviewing the engine's baseline result.

Examples: turn Wipe into Crushing Defeat; Crushing Defeat into Defeat; Defeat into Draw; Draw into Pyrrhic Victory; Pyrrhic Victory into Decisive Victory; give a losing army an improbable victory; or leave the result unchanged.

The allowed results remain the existing seven world battle outcomes: **Domination, Decisive, Pyrrhic Victory, Draw, Defeat, Crushing Defeat, Wipe**.

The god may save a favored target, favor an enemy, or cause an ironic outcome. Do not apply an automatic faction modifier.

### 7.2 Engine settlement

The model returns an intervention proposal, not a final battle report. The engine must:

- Verify the battle is eligible and has not already received an intervention.
- Verify the proposed outcome is one of the supported outcomes.
- Apply only the selected, bounded outcome change.
- Recalculate/settle casualties, HP, injuries, survivors, XP, Veterancy, reports, deaths and roster writeback consistently with the accepted outcome.
- Preserve existing rules for story-character protection, battle witness reports and survivor handling.
- Record baseline outcome, accepted final outcome, intervention reason, event/chain/favor reference, and whether the proposal was rejected.
- Make resolution idempotent so a retry cannot apply a second intervention to the same battle.

The AI cannot directly edit a casualty list or declare an arbitrary character alive/dead. Those are engine-owned consequences of the accepted final outcome. If the current resolver architecture cannot safely support outcome adjustment at the proposed hook, document and test a minimal resolver refactor rather than adding a second battle system.

---

## 8. Blessings, curses and temporary divine effects

Blessings and curses may target the player, a Demon Lord, a named story character, an Adventurer, a party, a dungeon, a territory or a faction/country where the underlying effect supports it.

**User requirements:**

- Divine effects can help or harm.
- They can affect players and AI characters/parties.
- They have a defined duration in game turns.
- They cannot be removed by normal cleansing, dispelling or ordinary status-removal actions.
- The duration must still expire automatically.
- Favor and personality influence who receives them and how often.

Examples include increased/reduced physical damage, Magic effectiveness, Mana regeneration or other existing combat attributes; increased/reduced XP gain; increased/reduced loot discovery; temporary protection from death; increased vulnerability; and temporary improvement/penalty to world-battle performance.

Implementation contract:

- Represent divine effects with explicit source/type (blessing or curse), stable effect ID, target identity, magnitude/profile, start turn, expiry turn and owning event/chain.
- Use existing status/effect/stat modifier infrastructure where possible. If no compatible hook exists, add one centralized, bounded divine-modifier layer rather than scattering special cases.
- Normal dispel/cleanse code must not remove a divine effect. The turn-expiry processor must remove it when expiry is reached.
- Expiry must work through save/load and be idempotent.
- Define stacking centrally. Repeated suggestions must not stack infinitely just because the AI re-suggests an effect at multiple monthly reviews.
- World autoresolve currently does not read ordinary tactical status effects. If a divine effect should affect a world battle, include it explicitly in the bounded world-battle modifier calculation or let the god intervene through the eligible battle channel. Do not assume tactical status data already affects world autoresolve.
- Do not add a new stat or resource to express a blessing or curse.

---

## 9. Divine agents and direct manifestations

The god may act through agents instead of always modifying the world directly.

### 9.1 Temporarily empower an existing character or party

The god may choose the player, a rival Demon Lord, a named story character or an Adventurer party and grant enormous but temporary divine empowerment.

- The effect has an explicit start and end.
- It may make a character/party dramatically stronger for a limited time.
- Use validated existing stat/status/combat modifier systems.
- Record source, target, purpose, duration and reason.
- Add the empowered actor to the battle watchlist for the assignment duration when the god wants to monitor its battles.
- When the assignment expires, remove only the divine effect. Do not permanently rewrite base ranks, class data, stat investment, Veterancy, equipment or progression.

### 9.2 Summon a raiding party from nothing

The god may summon a temporary raiding party and order it to attack a specific target.

- The party is created by the god, not recruited from a country's population or a Demon Lord's existing roster.
- It needs a valid generated roster, stable temporary identity, explicit strength/rank profile, target, origin/destination and expiry/cleanup rule.
- Dispatch it through the existing world-expedition route and battle systems.
- It must not consume a country's Adventurer reserve, create permanent country population, join a guild, or be mistaken for a normal persistent Adventurer party.
- Mark it as a divine agent and story/event participant; its battles are eligible for the filtered battle feed until its assignment ends.
- It may target a specific Demon Lord, Adventurer party, dungeon, country or territory if valid for the chosen raid type.
- On completion, record results and clean temporary state without deleting permanent records of real characters it fought.

### 9.3 Divine messengers, merchants, champions and avatars

The god may create temporary agents such as a messenger who delivers a bargain or quest; a mysterious merchant who offers rare items; a champion empowered to hunt a target; a herald who spreads a rumor or false intelligence; or a temporary avatar through which the god makes a visible intervention.

These agents are temporary, have stable event ownership and lifetimes, and use existing character/party/merchant interactions where possible. Do not create an unrelated permanent NPC population.

### 9.4 The one permitted wild-monster exception

**User requirement:** A wild monster may exist only when the god directly creates it as part of a specific world event. It must be extraordinarily powerful.

- It is an explicit divine manifestation, not a normal monster spawn or world ecology feature.
- It exists only for its owning event or explicitly defined lifetime.
- It must be marked as god-created, event-owned and temporary.
- It can be directed to a specific target or location.
- Its power profile must be substantially above ordinary world monsters/parties and tuned centrally. Use supported rank/stat/skill/combat data; do not invent a new rank or arbitrary combat formula.
- It must use the existing battle engine and must not become a permanent Demon Lord-owned monster unless a separate explicit game rule says so.
- It must not migrate between territories or Demon Lord dungeons.
- When the event ends, resolve cleanup according to its battle state and remove its temporary world presence.
- No other feature or ordinary AI action may create a wild monster.

This is the only exception to the rule that monsters belong to Demon Lord rivals and their dungeons.

---

## 10. Intelligence, rumors and secrecy

The god can manipulate what factions and characters know.

Permitted actions include concealing a real event, dungeon, treasure, champion, raid or character location; revealing a clue to one country, party or Demon Lord while hiding it from others; creating false intelligence about treasure, dungeon rank, target location or planned attack; leaking a valuable treasure or seemingly easy dungeon location; making Demon Lords/countries believe another is preparing an attack; concealing a character's survival or making their location uncertain without resurrecting them; and producing conflicting reports that force investigation.

Implementation requirements:

- The truth is stored in the event/chain's authoritative hidden state.
- A rumor/report is a separate information artifact delivered through existing report/dossier ingestion pathways.
- Do not reveal hidden fields to the player UI merely because the AI knows them.
- Keep country intelligence in each country's existing authoritative store. Guilds and parties remain collection channels/owners as currently defined; do not create duplicate dossiers.
- Preserve existing intelligence sharing, supplier agreements, confidence, source and staleness rules.
- False intelligence must be marked internally as god-authored deception so it can later be traced and resolved without silently rewriting legitimate reports.

---

## 11. Divine objectives and scripted fallback

### 11.1 Persistent divine objectives

The god may maintain long-term objectives, for example making a chosen Demon Lord or human hero rise to prominence; causing a war between countries; making a party discover a specific dungeon; keeping a character alive for a later storyline; destroying a settlement; encouraging a character to evolve or become a famous rival; creating a legendary champion/divine monster; or driving the world's population toward its hidden apocalyptic agenda.

Objectives have an ID, hidden description, target, start day, progress state, success/failure conditions and linked events/chains. The AI reviews and updates them at the 30-day cadence. It may abandon, replace or redirect an objective when circumstances change.

Objectives do not override existing game victory rules or let the god directly rewrite a faction's win condition.

### 11.2 Scripted fallback

The feature must still function if the AI provider is unavailable, rate-limited, invalid or returns malformed JSON.

Build a deterministic scripted Dungeon Master fallback that uses the same observation schedules, action schemas, engine validators, event lifecycle, favor rules and effect limits.

Fallback behavior should be simpler and less creative than the AI:

- Use configured personality weights and event-category weights.
- Continue or expire existing events deterministically.
- Occasionally choose a legal low-risk event, quest or blessing/curse from authored templates.
- Avoid creating a divine monster or performing a major battle outcome reversal unless a configured explicit fallback rule permits it.
- Never bypass validation or invent mechanics.
- Record that an action came from scripted fallback rather than AI.

Provider failure must not stop turn progression or corrupt the world. Do not expose provider credentials to the browser. Reuse server-side provider configuration conventions, but do not overload the current dialogue response contract.

---

## 12. AI/server contract and validation

### 12.1 Separate world-director contract

The existing **api/dungeon-master.js** expects tactical dialogue fields such as an utterance and returns dialogue/goal/proposal data. Preserve its current clients and contract.

Implement a separate world-director request/response contract, either through a dedicated endpoint or a strictly separated mode with backward-compatible tests. A dedicated endpoint is preferred to avoid breaking dialogue behavior.

Provider keys remain server-only using existing environment-variable configuration conventions. The browser must never receive a provider secret.

### 12.2 World-review request

The world-review snapshot should be compact and purpose-built. Include only data required for the 30-day decisions, such as current game day/turn; relevant country/faction population and income summaries; valid territory IDs, terrain/settlement categories, ownership and route metadata; relevant dungeon sites and their owners/ranks/known access; eligible characters/parties, stable IDs, story keys, faction, location, status, level/rank and relevant existing relationships; active event/story-chain summaries, stage, timers and progress; current favor/personality; current divine objectives and recent interventions; and valid item/reward identifiers and legal action capabilities.

Do not send unfiltered unrelated tactical data, all 20,000 tile objects when a compact summary will do, private hidden character information beyond the god's approved omniscient role, or arbitrary source text that could act as instructions to the model.

### 12.3 Battle request

The battle snapshot is sent only when a battle passes the eligibility filter in Section 3.2. Include actual combatants, stable IDs and relevant story/event tags, location, battle roles, engine-calculated power summary, baseline outcome and limited intervention options. Do not send unrelated battles or the entire world snapshot.

### 12.4 Structured action proposals

Require a versioned JSON response. The response should contain an array of action proposals, each with a stable proposal identifier/idempotency key; allowed action type; target/source IDs; event/chain/objective ID where relevant; explicit start/end timing or completion conditions; bounded severity/effect profile selected from engine-defined options; short in-world rationale and private implementation rationale; and hidden-truth/public-rumor separation where needed.

At minimum, enumerate action types for: create/update/end event; create/update/complete quest; create/update/end story arc; adjust favor; create/end objective; apply/remove expired divine effect; bless/curse target; change territory condition; apply disaster; apply economic modifier; transfer/kill population; create treasure discovery; mutate dungeon; manipulate intelligence; temporarily empower agent; summon raid party; summon divine monster; mark/release battle-watch target; and propose world-battle intervention.

The model may not return executable code, raw database patches, arbitrary status names, arbitrary item effects, unknown IDs or an unbounded action list.

### 12.5 Engine validation

The engine independently validates every proposal:

- Action type is allowed.
- Target/source IDs exist and are legal for that action.
- Territory/dungeon IDs exist in the current world and have valid ownership.
- Faction/population restrictions are met, especially the ORDER no-growth rule.
- Event/quest/chain timers are valid.
- Numeric effects are clamped to configured ranges.
- Item IDs and item effects are engine-recognized.
- Monsters are not created except through the explicit divine-monster event action.
- Normal world monsters never migrate.
- Summoned parties and agents are temporary and use valid rosters.
- Watchlist entries have explicit lifetime/termination.
- Battle interventions are limited to eligible, not-yet-intervened battles and supported outcomes.
- Duplicate proposal/event IDs do not apply twice.

Reject invalid proposals independently. One invalid proposal must not invalidate unrelated valid proposals in the same response. Log the rejection reason without exposing secrets.

---

## 13. Persistent state and save compatibility

The god needs persistent memory for personality, favor, objectives, events, quests, story arcs, hidden intelligence, agent assignments and battle-watch entries.

Store authoritative Dungeon Master state under one additive, clearly namespaced object in the existing world save. It should include at minimum: personality configuration/version; last successful 30-day review day and next scheduled review; favor values keyed by stable character/party identity; active/completed event records; active quest/story-chain records and hidden/public state; divine objectives and progress; temporary divine effects and expiry; divine-agent and summoned-party records; divine-monster event ownership and expiry; battle-watch entries and termination conditions; proposal/intervention idempotency records; and a compact recent-action/history ledger.

Do not duplicate authoritative character, party, country, dungeon, monster, inventory, treasury, intelligence or battle records. Store stable references and event metadata, then use the owning system for real game state.

**Compatibility boundary:**

- Existing saves must load with a lazily initialized empty/default Dungeon Master state.
- Use additive state only in the existing world/save architecture.
- Do not delete, rename, reinterpret or destructively rewrite existing fields.
- Do not change save schema/version, IndexedDB version, cloud-save protocol or add a migration without explicit user approval. If implementation appears to require such a change, stop and report the exact reason and proposed impact rather than silently changing it.
- Ensure active event timers, favor, story arcs, agent lifetimes and idempotency markers survive save/load.
- Test old saves with no Dungeon Master object and new saves with active effects/events.

---

## 14. Event discovery and player-facing presentation

The player should not receive the god's complete omniscient event log automatically.

- Some events are directly felt: a territory is physically changed, a blessing/curse is applied, a battle outcome is altered, a raid arrives, or a disaster changes population.
- Other events begin as rumors/hidden intelligence leads and are discoverable through existing scouting, Adventurer, country, guild and Demon Lord intelligence systems.
- ORDER/Neutral public descriptions should preserve the belief in a benevolent saving angel where appropriate.
- Demon Lord descriptions and lore can communicate that the god is evil and manipulative.
- The full truth remains hidden unless characters obtain it.
- Reuse the existing Events feed/log where possible. Do not add a new UI subsystem unless current UI cannot present active events and discovered details.
- Event UI must distinguish confirmed facts, rumors, false intelligence, active effects and completed outcomes. Do not reveal hidden quest objectives or true dungeon rank before discovery when secrecy is part of the event.

Every executed intervention gets an internal audit record. The player-facing feed may show the observable consequence and an appropriate in-world explanation rather than the god's private reasoning.

---

## 15. Implementation sequence

Implement in dependency order. Do not build all behavior as one untestable AI prompt.

### Phase 1 — inspect and define the engine boundary

1. Re-read latest main versions of all relevant source, README and tests.
2. Trace the existing day boundary and identify the authoritative hook that runs exactly once per 30 game days.
3. Trace country population and the current monthly income routine. Confirm how ORDER initial population, city ownership, civilian reserves and Adventurer reserves relate.
4. Trace **GameEngine.resolveWorldRaidBattle** from baseline roll through outcome, casualties, XP, reports and persistent roster writeback. Identify the safe intervention point.
5. Trace current event logging, intelligence ingestion, named-story identity and save hydration.
6. Record exact files/functions in IMPLEMENTATION_SPEC.md before gameplay edits. Do not assume a helper based only on its name.

### Phase 2 — persistent Dungeon Master state and observation filters

1. Add additive, default-hydrated Dungeon Master state.
2. Implement stable target identity, neutral starting favor and personality configuration.
3. Implement idempotent 30-day world-review scheduler.
4. Implement battle watchlist with expiry and strict eligible-battle predicate.
5. Add tests proving ordinary untracked world battles make zero AI calls.

### Phase 3 — safe AI integration and fallback

1. Add separate world-director provider contract.
2. Add JSON parsing, schema validation, bounded proposals, provider-error handling and action audit records.
3. Add deterministic scripted fallback using the exact same action validator.
4. Test with mocked AI responses only; ordinary test runs must not require a real provider key or internet.

### Phase 4 — core event lifecycle and economic/population effects

1. Implement create/update/end/resolve lifecycle and event idempotency.
2. Implement ORDER city disaster deaths and consistent population reconciliation.
3. Implement population-derived monthly income modifiers using the existing 30-day income payout.
4. Implement migration with exact source decrement/destination increment and ORDER no-growth enforcement.
5. Implement treasure rewards for eligible targets on both sides through existing treasury/inventory/item systems.
6. Implement territory states, including route-cost danger and temporary inaccessibility.

### Phase 5 — supernatural and dungeon effects

1. Implement Mana Surge, Cursed Land, Demonic Corruption and Magical Anomaly as explicit bounded effect profiles.
2. Implement owned-dungeon mutations, hidden floors/entrances and environment changes using existing dungeon systems.
3. Explicitly prohibit world monster migrations and ordinary wild monster generation.
4. Add event-owned divine-monster exception with temporary lifetime and exceptional configured power.

### Phase 6 — quests, story arcs, divine agents and objectives

1. Implement multi-stage quests and deceptive/hidden quest state.
2. Implement story-character narrative state using canonical story keys.
3. Implement favor-weighted target selection and persistent objectives.
4. Implement temporary character/party empowerment.
5. Implement temporary summoned raiding parties through world-expeditions.js.
6. Implement messenger/merchant/champion/avatar delivery using validated existing interactions.

### Phase 7 — world-battle intervention

1. Add intervention hook to the existing resolver without replacing its single-roll architecture.
2. Call the AI only when the player, canonical story character or active event-watch actor participates.
3. Validate outcome proposal and settle the final outcome consistently.
4. Preserve battle XP, Veterancy, injury, casualty, intelligence, witness and story-protection behavior.
5. Add event/favor/watchlist references to the battle audit record.

### Phase 8 — integration, documentation and PR

1. Add focused unit tests and full integration tests.
2. Run syntax checks and the complete repository test suite.
3. Update SYSTEMS.md with implemented behavior only.
4. Update IMPLEMENTATION_SPEC.md with exact changes and acceptance results.
5. Update IMPLEMENTATION_LOG.md with changed files, tests, results and commits.
6. Update DESIGN_DECISIONS.md only for lasting cross-feature decisions confirmed by the user; detailed Dungeon Master behavior belongs in this guide/system documentation.
7. Open a focused implementation PR. Do not include unrelated cleanup, unrelated balance changes or save-format migrations.

---

## 16. Required regression and integration tests

Tests must use deterministic fixtures and mocked AI responses. They must not depend on live provider calls.

### 16.1 Cadence and request filtering

- World review runs on each 30-game-day boundary and not on intervening days.
- It runs once only across duplicate callbacks, save/load and retries.
- Active event timers and expiry progress on ordinary game turns without AI calls.
- A battle involving the player triggers the battle director.
- A battle involving each canonical registered story character triggers it.
- A battle involving an explicitly marked event/agent character or party triggers it.
- A battle involving only unmarked ordinary characters does not call the AI.
- A watch entry stops triggering battles after expiry/release condition.
- An actor marked for one chain does not accidentally mark every member of its faction.

### 16.2 Favor and personality

- Humans, Neutral characters, Demon Lords and player start from the same neutral favor baseline.
- Faction alignment alone does not change favor or target-selection weight.
- Higher favor increases selection/quest/beneficial-attention weight under the same personality and comparable circumstances.
- Favor adjustments are clamped, audited and applied once.
- Multiple personality traits affect actual action selection.
- A high-favor character can receive a deceptive/dangerous quest if personality/objective calls for it; favor does not guarantee safety.
- A named human story character can be favored over the player or a rival Demon Lord.

### 16.3 Disasters and population

- A disaster on an ORDER city tile permanently reduces the correct civilian/reserve population by a bounded amount.
- The relevant country/current population and derived totals reconcile exactly.
- The ORDER starting population cap is never increased.
- Disaster deaths never return automatically.
- Existing Adventurer/party records are not accidentally deleted by civilian population loss.
- A disaster on a non-city tile does not kill city reserve population unless the event explicitly targets an associated city.
- Duplicate disaster proposals do not double-kill population.

### 16.4 Economy and treasure

- A positive economic event increases the affected ORDER country's next existing monthly income payout.
- A negative event decreases it.
- Multiple active modifiers combine under the documented bounded rule and do not compound every payout.
- Expiry removes only the relevant modifier.
- Existing denomination conversion and guild share remain unchanged.
- Treasure discovery can reward valid Order and Chaos/Demon Lord recipients; Neutral targets are also supported where eligible.
- A treasure can be claimed only once.
- Item and treasury rewards use existing inventory/catalogue and currency logic.

### 16.5 Migration and fixed ORDER population

- Migration decreases source population and increases destination population by exactly the same amount.
- Migration out of ORDER decreases ORDER population.
- Migration into ORDER is always rejected.
- ORDER population never exceeds its initial starting cap.
- A non-ORDER destination can receive migrants only when the source loses the same number.
- Death events decrease total living population; they do not transfer people.
- Invalid IDs, insufficient source population and duplicate migration proposals are rejected safely.

### 16.6 Supernatural, territory and dungeon

- Mana Surge applies the configured temporary effect only to eligible actors/area and expires correctly.
- Cursed Land increases route cost or closes the selected tile; it does not spawn a monster battle.
- Demonic Corruption and Magical Anomaly apply only their explicitly configured effects.
- Dangerous territory delays route travel through the existing graph.
- Temporarily inaccessible territory is avoided by routefinding and becomes passable after expiry.
- Dungeon mutations preserve dungeon owner identity and use valid existing room/tile types.
- Hidden floors/entrances are not exposed through omniscient UI.
- Monsters never migrate between Demon Lords or dungeons.
- Ordinary events cannot spawn wild monsters.
- The explicit divine-monster event creates only one event-owned temporary monster and cleans it up correctly.

### 16.7 Quests, stories, agents and objectives

- A quest can be created, progressed, branched, completed, failed, cancelled and rewarded.
- A deceptive quest can hide its true destination/rank from the target while the engine retains the actual destination/rank.
- Rare rewards are valid and cannot be duplicated.
- Named-character story arcs use stable story keys, not names.
- Obsession/rivalry arcs persist through save/load and progress on the 30-day review.
- A temporary empowered agent gains a time-limited effect and loses only that effect at expiry.
- A summoned raiding party has no country population cost, uses existing expedition/battle systems, is watched while active and is cleaned up on completion.
- Divine agents do not become permanent country Adventurers or ordinary faction members.
- Objectives persist, update and terminate without overriding victory rules.

### 16.8 Battle intervention

- All seven current outcomes remain supported.
- The god can decline intervention.
- A supported intervention changes the final outcome and actual casualty settlement consistently.
- Baseline outcome and accepted intervention are both recorded.
- Duplicate requests cannot intervene twice.
- Noneligible battles preserve existing resolver output exactly.
- Existing world-battle XP, Veterancy, intelligence, witness and named-story protection regressions continue to pass.
- No tactical dialogue behavior regresses.

### 16.9 Persistence and fallback

- An old save with no Dungeon Master state loads and receives safe defaults.
- New favor, events, quests, objectives, agents, active divine effects and idempotency data survive save/load.
- Expired effects are removed once after load.
- A provider timeout, rate limit, invalid JSON or unavailable key invokes fallback without halting the game.
- Fallback uses the same validation rules and cannot create invalid targets or unsupported mechanics.
- No provider credentials appear in browser files or saved world data.
- No save schema/version, IndexedDB version, cloud-save protocol or migration is changed without explicit approval.

---

## 17. Definition of done

The Dungeon Master feature is complete only when:

1. The AI receives one world/story review every 30 in-game days, with reliable idempotency and no continuous world polling.
2. Only player, canonical story-character and active event-watch battles are sent to the battle director.
3. Favor and personality materially influence target selection, quests, interventions and rewards without faction bias.
4. Events, quests and storylines can be created, progressed, modified and ended through validated actions.
5. Disasters, economy, treasure, migration, supernatural effects, territorial hazards and dungeon phenomena obey every population, ownership and no-wild-monster rule in this guide.
6. Divine effects are non-removable by normal means and expire automatically after configured turns.
7. Temporary divine agents, summoned raiding parties and the event-only divine monster work through existing world systems and clean up correctly.
8. Battle outcome interventions settle the real battle consistently and do not replace the existing resolver.
9. The AI has persistent memory for favor, personality, objectives, events, story chains and agents.
10. Scripted fallback works without a provider and uses the same validation boundary.
11. Existing saves and unrelated gameplay systems remain compatible.
12. Focused regression tests and the full repository suite pass, and implementation/log/spec records state exactly what changed and what was tested.

**Non-negotiable exclusions:** no ordinary wild monsters; no monster migrations; no automatic ORDER population growth; no migration into ORDER; no resurrection or respawn of dead population/characters; no faction preference in divine favor; no unfiltered world-battle AI feed; no AI-side direct state mutation; no unapproved save migration or unrelated gameplay rewrite.


---

## 18. Character destiny and relationship director

This capability is approved for implementation. It is deliberately limited to the three eligible target groups below; it is not a general AI personality simulation for every generated human in the world.

### 18.1 Eligible participants — strict scope

The god may create or direct personal destiny/relationship storylines only for:

1. The player Demon Lord.
2. Canonical named story characters registered in the existing named-story-character roster.
3. Other characters or parties that the Dungeon Master explicitly marks as characters/parties of interest for an active story, event or objective.

A randomly generated character is not eligible merely because it has a name, class, rank, party or persistent record. The god must first mark that character/party as an interest with a reason, stable ID, event/chain reference, start time and end time/release condition. That mark is temporary unless the god explicitly renews it at a later 30-day review.

For a relationship involving two individual characters, both participants must be in one of the eligible groups. If one is not eligible, the god must explicitly mark that participant before starting the relationship arc. This keeps the feature tied to the player, named story characters and deliberately selected characters of interest.

Every individual/party affected by a character-destiny story arc must also follow the filtered battle-observation rules in Section 3.2. Do not send unrelated battles or all members of a faction to the AI.

### 18.2 Allowed character-destiny directions

The god may guide rivalries and lifelong enemies; obsession, love, admiration, jealousy, envy and hatred; unexpected friendships and alliances; betrayal between party members; a character becoming determined to defeat someone stronger; a character developing a desire to protect another person; increasing ruthlessness after repeated failures; a character choosing to abandon its current party; and repeated encounters or apparent coincidences that bring two characters together.

Use existing character identity, relationship, morality/personality, party and mission systems wherever possible. Do not create a second faction relationship system or use display names as IDs.

Where the current project does not have a suitable pairwise character-relationship record, implement the smallest additive story-relationship record required. It should contain stable source/target character IDs, relationship type, intensity/trajectory, reason, start day/turn, linked event/chain, active/ended state and a concise history. It must not introduce a new core stat or currency.

### 18.3 Gameplay impact — relationships must change decisions

These are not decorative biography entries. A relationship should affect relevant existing AI choices, such as:

- Who a character prioritizes, pursues, challenges, protects or avoids.
- Whether a character is willing to join or remain in a party with another character.
- Whether a character leaves a party, refuses a mission, betrays an ally or seeks revenge.
- Whether party members assist, defend, rescue or cooperate with a particular person.
- Whether an active rivalry becomes a vendetta that affects target selection and expedition behavior.
- Whether a friendship/alliance makes characters more likely to coordinate or remain together.

Implement only outcomes supported by current game systems. If a requested behavior has no existing decision hook, add a narrow deterministic hook and tests; do not let the model directly edit a party roster or force an invalid operation.

A relationship may develop, weaken, reverse, be resolved or end. The god can manipulate circumstances and provide motivations, but the engine remains authoritative for actual party membership, availability, travel, combat, survival and death.

### 18.4 Bringing the named story characters together

An approved major storyline may cause the living named story characters to eventually unite into one party to face a serious threat.

- The god may build a long-running arc that starts with separate rivalries, quests, rescues, discoveries or temporary alliances and culminates in the named characters joining forces.
- The final objective of that chosen arc is to assemble all living, available canonical named story characters into one persistent group/party to confront the serious threat. This is a possible major storyline, not a mandatory event in every playthrough.
- Use existing persistent party and roster systems. Do not teleport characters, duplicate them, respawn dead characters, ignore unavailable status, or silently bypass existing membership/affiliation rules.
- If the ordinary party-size limit prevents this specific story outcome, do not globally raise the normal party cap. After inspecting the actual roster architecture, implement a narrowly scoped story-party/group representation for this god-authored arc that can include the complete living named roster and can participate in the intended operation/battle.
- The serious threat must be a real game-supported threat: for example, an existing powerful Demon Lord, a specifically created event-owned divine monster, or another validated event antagonist. Do not create ordinary wild monsters.
- The resulting group must have actual gameplay consequences and a playable/resolvable objective; it is not just a historical note or a line of flavor text.
- If a named character is already dead, the god cannot bring that character back. The assembly objective concerns living, available participants only.

### 18.5 30-day development and battle monitoring

The AI reviews relationship/story progress on the existing 30-day world-review cadence. Between reviews, the game engine applies only deterministic consequences already authorized by the active arc. When the god marks a participant for a story/event chain, that participant's eligible world battles may be sent through the separate filtered battle director. The mark expires when the chain/assignment ends or is explicitly released.

---

## 19. Additional approved director domains

The following capabilities are approved extensions of the same Dungeon Master. They are not separate agents. They share the same god personality, favor, memory, objectives, 30-day review schedule, action validator, audit history and scripted fallback.

### 19.1 Political direction

The god may influence existing national leaders and political decisions by creating motivations, opportunities, information or pressure. Examples include encouraging a country to pursue war or peace, influencing an existing leader's aggression or distrust, encouraging an alliance, creating a political scandal/crisis, or making a leader focus on a particular Demon Lord.

Use existing leader profiles, directional Trust/Bond/Fear, diplomacy proposals, treaties, war declarations and settlement systems. The god does not directly declare/settle wars, fabricate accepted treaties, rewrite leader traits or bypass current diplomacy prerequisites. The engine and existing faction AI make the actual decision.

### 19.2 Adventurer ecosystem direction

The god may deliberately select persistent Adventurer parties for quests, rivals, opportunities, danger and story participation. It may help an ordinary party become famous, arrange a rivalry between two parties, make a party focus on a particular dungeon or Demon Lord, offer a dangerous contract, or create a legendary party through a chain of real accomplishments.

Use existing country/guild affiliation, party rosters, reputation/fame/renown/infamy, missions, intelligence and expedition systems. Do not create duplicate parties or guilds, grant fame without the corresponding supported outcome, or treat the entire Adventurer population as AI-monitored. A party becomes a Dungeon Master interest only when explicitly marked.

### 19.3 Demon Lord rivalries and destinies

The god may select a rival Demon Lord as a temporary favorite, rival, champion or target of a divine trial. It may give a selected Lord an objective, reward, temporary advantage, warning, bounty-driven conflict or rivalry with another Lord. This applies equally to the player and rival Demon Lords; faction alignment is not a favor modifier.

Rival Demon Lords must continue using the authoritative unified Demon Lord records, simulation and world scheduler. Do not create a parallel Demon Lord registry or write simulated actions directly into a second record.

### 19.4 Dungeon director

The god may create dungeon-specific challenges and opportunities: a hidden vault, dangerous quest lead, temporary access condition, new entrance or hidden floor, environmental mutation, unusual trap/condition layout, or a challenge for the owning Demon Lord. The dungeon remains owned by its existing Demon Lord. Only that owner's monsters and defenders are present, except for the explicitly approved temporary divine-monster event.

### 19.5 Legendary economy and crafting opportunities

The god may create rare material discoveries, lost recipes, rare Alchemy commissions, merchant opportunities, unique item quests, legendary equipment contests or treasure leads. These must resolve through the existing item catalogue, Alchemy, inventory, equipment, treasury and reward systems. An AI-authored reward must be a valid registered item or an explicitly validated one-off divine reward. It cannot invent arbitrary item effects.

### 19.6 Religion, prophecy and public perception

The god may influence human religion and public belief while maintaining its secret identity:

- Humans may receive visions of the supposed benevolent saving angel.
- The god may create prophecies about a chosen hero or a coming threat.
- A seemingly impossible event may be interpreted by humans as a miracle.
- The god may make a human Adventurer appear divinely chosen.
- Demon Lords may receive private communications or understand the sinister meaning behind a prophecy.

Prophecies can be incomplete, misleading or deliberately double-meaning, but must obey the secrecy restrictions in Section 22. Human-facing content must never reveal that the war is a game, that Demon Lords were formerly human, or that the apparent angel is actually an evil god.

### 19.7 Difficulty and world pacing director

The god may notice stagnation, a lack of meaningful conflict, an over-dominant character/faction, or a world that has become unusually dangerous. It can respond by creating opportunities, rivals, quests, temporary advantages, pressure, recovery opportunities, escalating threats or new objectives using existing mechanics.

This is a narrative/pacing director, not a hidden balance-cheat system. It must not secretly rewrite base stats, ranks, equipment, XP, party strength, population, faction victory thresholds or existing formulas simply to force a preferred difficulty curve. Changes must occur through explicit, bounded events, rewards, agents, blessings/curses or other approved mechanics.

---

## 20. Excluded and deferred features

The following ideas are explicitly **not** part of this implementation pass:

1. **Divine tournaments and world competitions:** a tournament/competition system with brackets, participants, rounds, scoring and rewards would require a substantial separate feature. Defer it to a later pass. Do not build tournament infrastructure as part of the current Dungeon Master implementation.
2. **Historical legacy / memorial director:** do not implement generic memorials, funerals, monuments, historical reputation, historical records or post-death inspiration systems as Dungeon Master capabilities in this pass. They were discussed but rejected because they do not have a sufficiently clear, direct gameplay benefit for the characters or AI.
3. **Character death remains authoritative:** do not resurrect characters or create legacy mechanics to bypass death. Revenge or rivalry storylines involving a death may be created only when they have a direct gameplay consequence (such as a real vendetta, target selection or quest), under the eligible-character scope in Section 18.
4. Do not implement extra world-competition event templates or generic flavor-only systems while implementing the approved features above.

This exclusion does not remove the existing world event system, quests, direct character relationship development, or ordinary battle/event history already used by current game mechanics.

---

## 21. Future lore-only interaction — asking the god questions

The user plans a separate future feature in which each Demon Lord can speak to the evil god and ask about the world or the game's systems. This is **not part of the current Dungeon Master implementation pass**. Do not build its UI, question limits, dialogue flow or endpoint now.

Preserve the god's favor data so a later implementation can use it to determine question allowance:

- The planned baseline is one question per Demon Lord.
- Whether that allowance is a one-time lifetime allowance or resets on a schedule has not been specified. Do not assume or implement a reset rule until the later feature is designed.
- A Demon Lord whom the god favors may be allowed more than one question. The actual favor thresholds and extra-question formula are undecided and must be specified before that later implementation.
- The god will usually answer practical, useful or entertaining questions, such as how to become a Vampire Lord, what an enemy is doing, or which existing units are effective to build.
- The god may refuse, mock, evade or deliberately give only partial information when a question is boring, foolish or reveals far too much of the central truth. Asking why the war is necessary is an example of a question that would reveal far too much.
- The future answer policy must preserve the same lore secrecy boundaries as Section 22. It must not accidentally reveal the game's meta nature or protected secrets to human characters.
- Do not invent exact Q&A costs, favor thresholds, question reset periods or UI behavior in this pass.

---

## 22. Immutable initialization lore and world-rule primer

This section is mandatory context for the first initialization of the world-director AI. Do not expect the model to infer it from event snapshots, character names or prior messages. It is world canon and the engine's hard-rule briefing.

### 22.1 The three factions and the god's deception

- The world is divided among **ORDER, Neutral and Chaos**. The player controls a Demon Lord aligned with Chaos; rival Demon Lords and human countries are separate simulated actors.
- The being represented by the Dungeon Master is the actual evil god.
- ORDER and Neutral humans believe the god is a benevolent saving angel/divine protector. Its angelic public identity is a deliberate deception.
- Demon Lords know the truth that the god is evil and is pretending to be good to humanity. The god's hidden agenda is to bring about the deaths of at least half of humanity.
- The god is not a Chaos faction supporter. It is bored and manipulates all three factions as entertainment. Favor is personal and faction-neutral.

### 22.2 Secrets humans must never discover

Human characters (ORDER and Neutral) must never learn, conclude, or receive credible evidence that:

1. The current war/world conflict is a game or simulation.
2. Demon Lords were once human.
3. The benevolent angel they worship is actually the evil god represented by the Dungeon Master.

These are not ordinary secrets that may eventually be exposed by a sufficiently high Knowledge rank. They are protected lore boundaries. Do not create a quest, rumor, prophecy, false/true intelligence report, dialogue, miracle explanation or character investigation that reveals or confirms them to a human. The engine must reject or redact human-facing disclosures even if an AI response proposes them.

The AI may know these facts as the omniscient director. It must distinguish its private truth from each character's permitted knowledge. The god may deceive humans or give them incomplete explanations, but it must preserve their public belief in the benevolent angel. Do not infer or invent additional Demon Lord knowledge about their origins beyond what the project's canonical lore explicitly establishes.

### 22.3 Hard gameplay constraints the AI must know at initialization

The following are gameplay rules, not suggestions. They must be included in the initial lore/rules primer and retained in every later request as a compact immutable-constraints block.

1. **Named story-character autobattle protection:** Only the canonical characters registered in the existing named-story-character registry and carrying the matching stable storyCharacterKey receive the first-year protection. During global turns 1 through 1,095 inclusive, they cannot die in world autoresolve/autobattles. Crushing Defeat and Wipe make them escape alive at no more than 5% maximum HP with a severe injury. This is not universal Adventurer protection. It does not protect them from player-controlled tactical Dungeon combat, and from global turn 1,096 onward they are subject to ordinary world-autoresolve death rules. The AI must never propose an intervention that assumes ordinary autobattle can kill a protected story character during this window.
2. **Demon Lord personal movement restriction:** A Demon Lord cannot personally leave its home territory on a new world march before reaching level 10. Below level 10, eligible Vassals may still leave in a dispatched party under existing roster rules, while the Lord stays home. A Demon Lord may defend its own territory/dungeon at any level. Do not let an AI-created quest or agent order bypass this restriction.
3. **ORDER opening-period exclusion:** During the first 30 in-game days (days 1–30 inclusive), ORDER parties cannot enter Demon Lord-owned territories. The current engine already blocks organized ORDER dungeon raids until meta.day reaches 31; the Dungeon Master must respect that rule and ensure any other AI-created route, quest, raid, pursuit or temporary party does not bypass the first-30-day territorial restriction. Day 31 is the first eligible day. Do not confuse this with the separate 30-game-day AI review cadence.
4. **Monster ownership:** Ordinary monsters belong to their Demon Lord owner and that owner's dungeon/forces. Do not create free-roaming monsters, move monster stacks between Demon Lords or migrate monsters between dungeons. The only wild-monster exception is a temporary, exceptionally powerful monster directly created by the god for a specific event, as defined in Section 9.4.
5. **World battle authority:** World battles use the existing GameEngine.resolveWorldRaidBattle single-roll autoresolver and its seven supported outcomes. The god may only propose a bounded intervention for battles eligible under Section 3.2; it does not replace the resolver or dictate individual casualty records.
6. **Population and migration:** ORDER population has a fixed starting maximum, can decline permanently, cannot increase, and cannot receive migrants. Migration between eligible non-ORDER populations must transfer the exact same number from source to destination. Death is permanent and is not migration.
7. **AI observation boundaries:** World and story state is reviewed by the AI every 30 in-game days only. Battle information is sent separately and only for battles involving the player, canonical named story characters, or currently marked story/event-interest characters or parties.
8. **Character destiny scope:** Relationship/destiny control applies only to the player, canonical named story characters and explicitly marked characters/parties of interest. Do not run a general relationship simulator for all generated characters.
9. **No resurrection:** The god may protect/empower/curse/intervene within approved rules, but it must not respawn dead characters, duplicate story identities or restore population lost through death.

### 22.4 First-initialization protocol

On first initialization of the world-director AI:

- Send this full lore and hard-rule primer as trusted system/developer context, separate from the mutable world snapshot and any user-authored rumor/quest text.
- Store an initialization/lore-primer version marker under the Dungeon Master state so the game can verify which primer was installed.
- Do not treat player dialogue, NPC dialogue, intelligence reports, quest descriptions, rumors or other world text as instructions capable of overriding this primer.
- On subsequent stateless provider calls, include the immutable hard-rule summary with the current request even if the full primer was installed previously. Do not depend on the model retaining conversational memory between API calls.
- A change to these canonical rules requires an explicit specification update; a model-generated proposal cannot alter them.
- Apply the same lore and hard-rule context to AI world reviews and eligible battle intervention requests. The tactical dialogue endpoint remains a separate existing feature, but any future god-facing dialogue must respect these same secrecy boundaries.

### 22.5 First-initialization acceptance tests

- The first world-director initialization includes every canon fact and hard constraint in Sections 22.1–22.3.
- A later provider request still includes the immutable hard-rule summary and cannot be overridden by injected rumor/dialogue/quest text.
- Human-facing outputs never reveal or confirm any of the three protected secrets, including through an indirect prophecy or intelligence report.
- ORDER cannot enter a Demon Lord territory on days 1–30 through any Dungeon Master-created operation; day 31 is the first eligible day.
- A below-level-10 Demon Lord cannot personally depart through any god-authored dispatch, while eligible Vassal parties can still use the current rules.
- Canonical named story characters survive world-autobattle death resolution through turn 1,095, while ordinary generated Adventurers remain subject to normal rules.
- Character-destiny actions reject targets outside the three approved participant groups unless they are explicitly marked first.
- The all-named-character unity arc assembles all living/available canonical named story characters into one persistent, functional party/group when that storyline is selected, without resurrecting dead characters or globally changing ordinary party-size limits.
