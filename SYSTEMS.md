# War of the Three Factions — Systems Prototype

## Screens
- Dungeon: 10×10 room placement and floor expansion.
- Units: summoning and standing orders.
- Special Conditions: pre-approved prototype condition management.
- Alchemy & Inventory: crafting and material tracking.
- Demon Lord: attributes, stat points, and provisional level requirements.
- Vassals & Prisoners: roster display and release; race-specific recruitment and prisoner systems remain incomplete.
- Combat: controlled test encounter, Battle Points, target attacks, reinforcements, enemy retaliation, and retreat.
- Event Log: recent events, end-turn control, and three local save slots.
- Diplomacy: national leader profiles, directional Trust/Bond/Fear, country-to-country relationships, proposals, treaties, aid, embassies, and political vassalage.

## Player character creation

Choosing the currently playable Chaos faction opens a character-creation step before the starting-territory map. The player must enter a non-empty name, choose Male or Female, and select one starting active skill. For this temporary release, the ten choices are read from the active-skill pool of the S-rank Aura Knight class in the shared class/skill catalogue; the future Demon Lord-specific skill pool will replace this placeholder. The chosen name, gender, and full active-skill definition are stored on the existing player/Demon Lord record and displayed on the dungeon Stats page. The profile uses the existing save payload without a save-version change; older saves without the fields keep their legacy defaults. The Stats page summary uses a compact first row ordered Demon Lord Level, Territories Owned, XP, Stamina, and Mana, followed by Player Kills, Monster Kills, and Total Vassals. Level Up Requirements sits immediately under these summary rows; available Stat Points sits at the top of the Stats Allocation card. Mana Transfer and Stamina/Mana/Rest controls are not shown on the Stats page, but their underlying engine mechanics remain unchanged.

## Diplomacy prototype

The world Diplomacy screen uses the existing generated countries and persistent named-adventurer registry. Each country retains its one existing S-rank government head as its national leader; diplomacy adds a deterministic leadership profile and national goals to that character rather than creating a second ruler roster. The same leader remains attached to the country if the year-two government-head transition moves that character into the active adventurer registry.

National faction alignment is initialized from the country’s generated population majority (Chaos, Order, or Neutral), but faction alignment does not dictate the ruler’s personal relationships. Directional leader-to-leader and leader-to-Demon-Lord Trust/Bond use the existing character relationship records; Fear is stored separately as a directional political value. Initial Trust/Bond is derived from the leaders’ traits, goals, shared interests and conflicting priorities. Fear reflects the observer’s fearfulness, geographic proximity, and perceived power of the other leader or Demon Lord. A Neutral ruler can therefore trust Chaos and seek its protection while surrounded by Order countries; an Order ruler can privately cooperate with Chaos when a neighboring kingdom is the greater threat. Relationship defaults do not hard-lock opposing factions into hostility. Values remain directional and sparse: the system does not materialize a full character relationship matrix, and it tracks these political relationships only among national S-rank leaders and the player Demon Lord.

Available first-release actions are resource aid, embassy establishment, trade agreements, open borders, cultural exchange, mutual assistance, protection pacts, political vassalage, proposal responses, and treaty termination. Existing resources and AP are spent through the current inventory and action-point systems. Open Borders uses the existing foreign-adventurer permission API. Treaty effects and country proposals are persistent and processed once per in-game day. Neutral leaders can ask Chaos for protection when a neighboring power is more frightening than the Demon Lord; pragmatic/deceitful Order leaders can privately offer cooperation when a stronger neighboring country is the greater threat. National leaders' deception and loyalty traits also drive a low-probability secret broken-promise system between neighboring countries; resulting lies/betrayals affect directional Trust/Bond and remain hidden in the diplomatic secret ledger until an intelligence/discovery feature exposes them. Resource aid is delivered through existing currencies and materials. Military deployments and soldier transfers are reserved for the future war/military system.

The faction survival rules are recorded as world diplomacy rules: if Chaos eliminates Order, remaining Order and Neutral populations are eliminated; if Order eliminates Chaos, all Chaos population is eliminated; if Neutral wins, all three factions survive. At least 50% of the world population must die by game end or every faction loses and all sides die. Accepted Chaos political vassalage changes the subject country’s political faction alignment to Chaos and records an explicit Chaos victory-protection marker, so that country is counted with Chaos rather than being eliminated as Neutral/Order if Chaos wins. A protection pact alone does not change faction alignment or grant vassal victory protection. The diplomacy prototype records these rules but does not replace or implement the separate world victory resolver.

Diplomacy is deliberately not the war system. This release does not declare wars, dispatch national armies, resolve invasions, or implement military obligations. Mutual assistance and protection pacts currently record political agreements only. A separate world-expedition layer now moves individual adventurer and rival-party groups across the territory graph; this does not turn diplomacy into a war declaration or imply that faction alignment alone makes two groups hostile. Full war and its military consequences remain a separate system. Diplomacy is event-driven and daily-guarded; it uses the small country registry rather than simulating individual populations or reevaluating 20,000 territories every turn.

## Combat prototype limits
The combat screen is a test harness, not the finished combat system. It uses a fixed three-enemy encounter and simplified damage resolution. It is not yet connected to world-map raids, dungeon navigation, combat movement, the full four-action battle menu, skills, equipment, capture, or the final combat balance rules.

## Safety and persistence
The deterministic engine validates and applies game-state changes. Game saves keep their existing serialization and hydration path. The browser stores manual slots, rolling autosaves, Adventurer profile chunks, and Demon Lord cohort records in the existing IndexedDB database (`three-factions-saves`, version 1); local browser data remains the offline cache and recovery copy.

The optional Supabase cloud-save adapter synchronizes one global single-player save across devices without a login or player-account system. Manual saves and the existing seven-turn autosave cycle publish a complete snapshot containing the main world/dungeon record, every referenced Adventurer chunk, and all records for the saved rival Demon Lord cohort database. A different device automatically downloads and restores the current snapshot into its local IndexedDB database before the player continues. Failed uploads remain queued locally and retry when connectivity returns.

Cloud revisions use an atomic compare-and-swap publish operation. A device with a stale revision cannot silently overwrite a newer cloud save; the player can explicitly load the cloud copy or replace it with the local copy. The cloud retains the latest three completed snapshots, and the Load Save screen exposes the previous two for recovery. Restoring an older snapshot publishes it as a new current revision so the former current snapshot remains in history.

Cloud saves are configured in `cloud-save-config.js` with a Supabase project URL and browser-safe publishable key. Run the SQL migration in `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql` first. No Supabase secret/service-role key belongs in browser code. The intentionally login-free endpoint is public: anyone who can access the deployed game and inspect its public configuration may read or replace the one shared save. It is for this single-player prototype, not private or multiplayer storage. This feature does not change the game save format or IndexedDB schema version.

## Dungeon tile catalog and terrain atlases

The dungeon uses the uploaded `assets/dungeon/*_all_tiles.webp` atlases. Each atlas has the same 18 icon columns and eight visual variants per icon. The tile renderer binds the game tile types to these columns: horizontal/vertical corridors, empty space, empty chamber, Throne Room, Entrance, Core, horizontal/vertical trap corridors, Wall, Treasure Chest, Safe Room, Prison, Monster Den, Breeding Chamber, Vault, Armory, and Barracks.

The active room-placement catalog contains only the supported placeable templates: horizontal/vertical corridors, horizontal/vertical trap corridors, Wall, Throne Room, Empty Chamber, Breeding Chamber, Vault / Treasury, Barracks, Armory, Prison Cells, Monster Den, Safe Room, and Treasure Chest. Empty floor space is a base cell type; Entrance and Core are movable floor markers rather than placeable room templates. Unsupported legacy room templates are not available for new player or rival construction. Legacy loot/room identifiers are still recognized where needed for compatibility with existing saves.

Breeding Chamber, Vault, Barracks, Armory, Prison Cells, and Monster Den each cost **1 AP and 1 DP**. Prison Cells retain their eight-prisoner capacity. Existing costs for the other retained rooms are unchanged.

In **Automatic (terrain)** mode, the selected territory's terrain and world seed determine the dungeon atlas, shared by all floors. The player can instead select any of the fifteen uploaded dungeon atlases, regardless of terrain; this manual override applies to every floor and is saved on the existing dungeon state. The selector can be returned to Automatic at any time. The available atlases are Arcane Rift, Abandoned Castle, Mines, Coastline, Desert, Vampiric Estate, Factory, Forest, Lakeland, Mesa, Mountain, Riverland, Snowfield, Destroyed Village, and Volcano / Magma Lair. Automatic terrain choices remain: Plains (Forest / Abandoned Castle / Destroyed Village / Factory / Riverland), Forest (Forest / Abandoned Castle / Destroyed Village / Factory), Desert (Castle / Factory / Village / Desert; Mines excluded), Mountains (Mines / Vampiric Estate / Castle / Mountain), Hills (Mines / Vampiric Estate / Castle), Volcano (Volcano / Vampiric Estate), Arcane Rift (Snowfield / Arcane Rift / Castle; Mines and Village excluded), Tundra (Snow), Mesa (Mesa / Castle), Lakeland (Lakeland / Town), Riverland (Riverland / Castle / Town), and Coastland (Coastline / Town). If a legacy or incomplete save has no recognized terrain metadata, Forest is used as the valid display fallback. Ocean remains water, not playable land terrain, and is excluded from the world-terrain code table; it is not silently assigned an atlas. A dedicated `hills_all_tiles.webp` asset is not present, so Hills automatic mode uses the existing Mines / Vampiric Estate / Abandoned Castle atlases.

Newly generated floor cells, placed rooms, and moved Entrance/Core markers receive a random visual variant from 0–7. The variant is stored on the cell or room, so rendering does not reroll its appearance. Existing saves that do not have a stored variant use a stable render fallback; no save-format version change or migration is required.


## World expedition movement

The world map now has a shared event-driven expedition layer in \`world-expeditions.js\`. It uses the existing 20,000-territory adjacency graph; it does not create another map or replace country ownership. Routes use weighted Dijkstra pathfinding with terrain traversal costs and road discounts. A party's daily March Points are derived from member speed, stack size, wounds, body-part injuries, pain, health, and movement-affecting status effects. The party average includes a small slowest-member bottleneck so one very fast member cannot make a severely injured group travel at full speed. A speed of 10 is the baseline of approximately one March Point per day.

NPC expeditions take a route and March Point snapshot at dispatch. Their total journey duration and expected tile/day itinerary are calculated once; they do not run a movement calculation on every world day. The map marker remains on the departure territory while the group is travelling and moves to the destination when its scheduled arrival event fires. An arrival immediately marks the mission as ready and applies a deterministic 3–7 day order cooldown. The cooldown is keyed to expedition ID and arrival day, so saving/loading cannot reroll it. The event queue processes due arrivals and encounter events only; ordinary NPC groups are not scanned or recalculated every day.

The player-controlled raiding party is the exception. It advances its actual territory once at each in-game day boundary, carrying partial progress on a difficult or expensive territory edge when its daily March Points are insufficient to finish that leg. Its current map marker stays on the last completed territory until the next leg is completed. The player can redirect it at any day boundary; the new route starts at its actual current territory. Recall is a normal route to its saved home territory and therefore takes travel time instead of teleporting. Player movement recomputes March Points from the current party condition each day; NPC journeys keep their dispatch-time snapshot.

Dispatch-time route itineraries are compared for same-territory/same-day intersections and opposite-direction edge crossings. An intersection creates an encounter event only when one group explicitly marks the other party, country, faction, or expedition as hostile. National faction alignment by itself is not treated as hostility; this preserves the separate directional diplomacy and political relationship system. NPC and rival Demon Lord groups use the same travel/event model and may be dispatched through \`window.FantasyWorldExpeditions.dispatchAdventurerParty(...)\`, \`dispatchRivalDemonLord(...)\`, or \`dispatchNpcExpedition(...)\`. Adventurer party members can be resolved from the persistent named-adventurer registry when a \`partyId\` is supplied.

The player's expedition state, NPC route itineraries, arrival queue, cooldowns, and pending encounters live under the existing \`world.expeditions\` save object. Existing saves gain this field additively; the save format and dungeon state are not migrated or rewritten. The day scheduler is called by the outer map only when the embedded engine reports that the in-game day has changed (once per three 8-hour turns). The daily step processes the player party and due events, not all 20,000 tiles or all NPC parties.

**Current integration boundary:** player dispatch, redirect, recall, route display, NPC dispatch APIs, scheduled arrival, pending encounter records, the autonomous country/party raid scheduler, and automatic world-battle power rolls are connected. When an operation arrives at a dungeon or meets an explicitly hostile expedition, the scheduler invokes GameEngine.resolveWorldRaidBattle through the outer-map bridge. The resolver calculates each side's power ranking and makes one controlled roll; it does not launch a temporary tactical arena or advance tactical turns. A paired expedition encounter resolves both sides from the same roll. A missing resolver or calculation error leaves the operation waiting rather than silently declaring a result.

Each battle explicitly assigns attacker and defender roles. The defender normally receives the tile's terrain multiplier; when the attacker is marked as the ambusher, the attacker temporarily takes the defender role for terrain and receives that bonus instead. A Demon Lord leading a side gives that side a substantial command multiplier. A Demon Lord defending their own lair also receives a home-court multiplier, and installed trap rooms add defensive power. Current starting coefficients are deliberately tunable: Demon Lord leadership ×1.65, lair home court ×1.25, terrain modifiers by tile type, and +5% defender power per lair trap up to +35%.

Power is built from unit count and base creature/unit strength, level, overall rank, the member's actual Body/Power/Magic/Mana/Knowledge stat ranks and partial SP investments, equipment, current HP, injuries, and the existing coarse unlocked-skill-count contribution. Attribute rank and investment are averaged relative to the member's overall-rank stat multiplier, so overall rank is not counted twice; combatants without usable stat data receive a neutral stat multiplier. This stat contribution applies to ordinary creature stacks, Vassals and Demon Lords.

The aggregate Veterancy power multiplier applies to every world-battle combatant with earned stars: ordinary creature stacks, split stack fragments, regular units/adventurers, Vassals, and the Demon Lord when present. It uses the same earned-star logarithmic curve for every category: 1 + min(1.4, log1p(stars) * 0.42) (about +29.1% at one star and +100.6% at ten stars). Zero-star combatants receive a neutral multiplier of 1, even when a record exists. Ordinary stack roots own the single Veterancy record and fragments mirror it; world battles continue to award participation XP to the shared record. Stars still do not grant flat attributes or passive perks.

Calculated world battles also award ordinary kill progression from their rolled casualty results. Each side's surviving members receive credit for the enemy units their side eliminated, even when their side loses or the battle is a draw; this is casualty-side attribution, not a simulated individual finishing blow. The surviving Demon Lord receives a reserved 60% of that side's kill and kill-XP pool when other survivors are present (or the whole pool when only Demon Lords survive). The remaining share is weighted by each survivor's pre-battle world combat power, with Vassals receiving a 2× role weight over ordinary units of equal power. If no Demon Lord survives, the entire pool is distributed by those non-Lord weights. Integer kill credits use largest-remainder apportionment, and XP retains fractional shares; if no eligible survivor remains, rewards are reported as unassigned.

Each defeated individual contributes the existing `calculateKillXP()` amount from its creature/base XP, lifetime XP and rank. The pool is awarded through `grantCharacterXP()`, not a parallel world-only level system. Consequently normal level-ups, SP, automatic stat investments, creature evolution milestones/forms, ultimate progression and class-skill progression can all occur from calculated battles. Dead combatants receive no kill credit or ordinary XP. Ordinary split creature fragments aggregate XP into one root-owned progression record before leveling, and the resulting level, XP, stat investment, evolution and skill fields are mirrored to the root/fragments. Player Demon Lords, Vassals and their unit proxies, ordinary units/stacks, and named adventurers persist the progression fields on roster write-back. The battle report exposes a compact `progressionAwards` accounting for available, assigned and unassigned kills/XP plus per-recipient weights and level changes.

When the earning Demon Lord is absent from a calculated battle, his own surviving ordinary units and Vassals keep their full normal combatant XP and Veterancy rewards, and the Demon Lord receives a separate passive XP share for each credited kill: **2%** of that victim's normal `calculateKillXP()` while the battle is on territory explicitly owned by that Lord, otherwise **1%**. This royalty is additive; it does not reduce the unit/Vassal share, create Veterancy for the Lord, or pay for kills made by unrelated adventurers or another Lord's army. When that same Demon Lord participates in the battle, the extra passive percentage is suppressed; his normal reward is the existing 60% Demon Lord battle allocation instead. Unknown territory ownership is treated as outside the Lord's territory and receives the 1% rate.

Tactical dungeon traps award **100% of normal kill XP for each individual killed** to the Demon Lord who owns the trap/dungeon. This includes a trap killing one creature inside a stack while the remaining creatures survive. The award is not a personal Demon Lord kill, does not trigger Veterancy, and does not use the player's special 10× personal Demon Lord kill multiplier. New trap rooms store their owner Demon Lord ID; older trap records without an owner resolve to the current dungeon owner. When a foreign owner ID is explicitly available, the reward goes to that owner rather than the invading party's Lord.

World autoresolve does not execute individual active Veteran skills, passive effects, learned-behavior choices, tactical buffs, healing, control or debuffs. Those remain tactical-combat systems; the strategic Veterancy multiplier is the aggregate power representation for any combatant category with earned stars. Stamina, mana and status effects are not read or changed by the autoresolver. HP and injury records are persisted for affected members. The seven attacker-perspective outcomes are Domination, Decisive, Pyrrhic Victory, Draw, Defeat, Crushing Defeat, and Wipe; a Domination has no deaths on the winning side, while Wipe means the losing party is entirely killed. The battle report records both sides' power breakdowns, terrain/home-court/trap modifiers, estimated odds, the random variance, outcomes, deaths, and injuries.

The player's lair defense uses the actual player, active units, vassals, and installed trap rooms. An interception of the player's travelling party uses only the selected expedition roster and leaves home reserves and unrelated prisoners alone. Party-on-party encounters use persistent rosters on both sides. Remote country dungeons use a supplied defender roster when available, otherwise a lightweight rank-based garrison; their full custom dungeon layouts and bespoke guardian rosters are not yet loaded from a country-owned dungeon simulation. The precise power weights, terrain coefficients, garrison templates, and casualty rates remain balance values to refine with playtesting.

The resolver does not create wild monster encounters. Dungeon targets must be registered world sites; Demon Lord party targets must be actual active expeditions. Rival Demon Lord movement requires actors registered through registerRivalDemonLord; the game does not yet automatically populate a full persistent rival Demon Lord roster. The world travel layer also does not simulate NPC food, supplies, fatigue, or strategic retreat.
## Autonomous world raid scheduler

The outer map loads `world-raid-scheduler.js` above the shared movement layer. It runs once when the embedded engine advances to a new in-game day (one daily boundary after three 8-hour turns), after the expedition movement/events have been processed. It does not reevaluate all 20,000 territories each turn. Country and party decision dates are staggered in a persistent due-date queue: existing parties are scheduled once when the scheduler initializes, then only parties due that day are evaluated. New parties can be added with `registerAdventurerParty(party)` or picked up during their country's next roster evaluation. A configurable default cap of three NPC launches per day limits world-map activity spikes.

The scheduler has two independent decision layers:

- **National leadership** decides what the country wants accomplished. It uses the leader's national goals and traits, local/global threat, and available parties to create a paid voluntary offer or a forced demand. A polite offer raises country reputation; a forced conscription lowers it. Reward offers use the country's persistent raid treasury.
- **Adventurer parties** maintain their own persistent primary and secondary world goals. Their independent mission preferences are influenced by member morality, party fame/renown/infamy, prior raid records, and vendettas. Parties evaluate country requests separately from their own goals. Accepting a voluntary offer raises party reputation, fame, and renown; refusing an urgent request lowers party reputation. Coercive demands dispatch the party without granting the voluntary-contract fame bonus.

Country and party reputation are stored additively on the existing persistent named-adventurer country/party records. Scheduler state (requests, pending operations, history, threat, dungeon-site registrations, launch limits, and registered rival Demon Lords) is stored additively under `world.expeditions.scheduler`. Existing saves receive the new objects when the scheduler is first initialized; no save-format migration is required.

Countries with reputation at or below 25 periodically evaluate whether their available parties would be better served elsewhere. The destination score considers reputation, leadership aggression/diplomacy, raid treasury, and known dungeon opportunities. A departing party follows a real world route; its country, party roster, and member affiliation are transferred only when the migration expedition arrives. Parties retain their identity, members, fame, and morality.

World targets are deliberately restricted to registered dungeon sites and actual Demon Lord raiding expeditions. The scheduler does **not** create wild monster encounters or send parties to hunt mobs in open wilderness. A dungeon must have a real world tile ID and be registered through `window.FantasyWorldExpeditions.registerDungeon(site)`, stored in `world.dungeonSites`, or present in the ORDER dungeon registry with a `tileId`/`territoryId`. The existing player's starting dungeon is registered as a high-resource XP site; it is not automatically eligible for Dungeon Clear.

Opening-year mission weights favor Exploration and Grinding/experience. After day 365, Exploration remains a major priority while Looting increases and Grinding declines. Other missions remain possible at lower weights:
- **Dungeon Clear:** local/global threat must be at least 65; the party must be within one rank of the dungeon; the dungeon must not be an XP zone and its resource impact must be 25 or lower. Only then does a small party-specific chance apply, increased by a personal vendetta and fame.
- **Vengeance:** requires local country threat of at least 75 and a matching threatening Demon Lord or party vendetta. City/settlement raids and the loss of a beloved or high-fame party can generate the threat that motivates retaliation.
- **Dungeon Snipe:** requires an S-rank dungeon, at least one failed Vengeance raid recorded against that site, and an S-rank party.
- **Exploration, Grinding, Looting, and Questing:** require a known, registered dungeon site appropriate to that objective. **Demon Party Hunt** can target only an actual active player/rival Demon Lord expedition within 12 route-cost units, and only when the party is not the same faction and is within one rank of the target. Neutral/ORDER parties therefore hunt actual Demon Lord raids locally or hunt monsters in dungeons; no wild mobs are generated.

Important-city attacks can create urgent defense requests. Settlement/combat systems can report world events through `window.FantasyWorldExpeditions.recordRaidEvent(event)`; the scheduler records threat and vendettas from these reported events. New persistent parties and dungeon sites can be registered through `registerAdventurerParty(party)` and `registerDungeon(site)`. Arrived operations automatically enter the tactical autoresolver; they remain in `awaiting_tactical_resolution` only when the engine bridge is unavailable or a simulation fails. Battle summaries are saved under `world.expeditions.scheduler.pendingOperations[id].battleReport` and included in world events.

Generated persistent rival Demon Lords are automatically registered in `world.expeditions.scheduler.rivalDemonLords` from the unified Demon Lord database. Their scheduler entries are derived march snapshots, not a second authority: cohort saves refresh them on both the main thread and Worker path, existing saves backfill only missing Lord IDs, and battle-ready raids hydrate and write back the actual persistent simulation. The scheduler can therefore select and dispatch real rival Lords autonomously rather than waiting for manually supplied actors.

**Demon Lord territory-exit roster rules:** An outgoing world-map march includes the Demon Lord personally only at level 10 or higher. Below level 10 the Lord remains at home, but eligible Vassals may still march; at level 10+ the Lord may march alongside Vassals. This applies to both the player-controlled Demon Lord's new dispatch and autonomous rival Demon Lords. There is **no fixed Vassal-count cap**: every living/available Vassal may join. A Vassal may bring at most one living monster stack explicitly attached to that Vassal, and that stack may leave only when its own Vassal is also included in the same party. The Demon Lord cannot serve as the escort for a regular unit and no regular unit can be attached to the Demon Lord. Thus a party can never contain more attached regular stacks than Vassals; Vassals without attached stacks may still march alone. Unattached summoned stacks remain in the home garrison. Vassal proxy units are the tactical representation of the Vassal, not a second stack, and are not duplicated as extra march members. The player raid-party selector requires the matching Vassal to be selected before its attached stack can be selected, and removing a Vassal from the party removes that Vassal's attached stack. Five-Vassal examples in older test/implementation records are illustrative only, not a cap. An expedition already in transit or an encounter retains its saved departure roster; the restriction applies when a new march is formed or dispatched. The level-10 personal-march restriction applies only when the Lord leaves home; a rival defending its own dungeon/territory retains its Demon Lord and full local garrison at any level. Raid outcomes synchronize separately to the Demon Lord record, Vassal record/proxy, and attached monster stack.

**Three-party Demon Lord deployment cap:** Each Demon Lord may have at most **three simultaneously deployed world parties**. This is a per-Lord hard cap enforced by the shared expedition layer for player and autonomous rival dispatches. A party occupies a slot while travelling, in an encounter / awaiting tactical resolution, or stationed at its destination. Arrival and battle completion do not free the slot. A player frees the slot by returning that party to the Lord's home territory; an autonomous rival reuses the same party slot after the operation and its cooldown are complete. Re-tasking an existing slot archives/replaces that slot's prior expedition and does not count as a fourth party. Returning home is recorded explicitly as `missionStatus: returned`; legacy player expeditions already at home are normalized to that state without a save-version migration.

Player Demon Lords can keep three separately named raid parties deployed. Each expedition stores its own raid-party key and member IDs, follows its own route, and advances daily using only its saved members rather than the currently selected party. The UI displays the deployed count out of three, allows switching to or creating another party while an existing party is deployed, shows all active routes, and locks membership changes for each deployed party until it returns. Direct dispatch calls enforce both the three-slot cap and the rule that no character, Vassal, or attached stack may be deployed in two parties at once.

Autonomous rival Demon Lords persist three party-slot assignments in their scheduler records. Their AI distributes eligible Vassals and each Vassal's one attached monster stack across up to three non-overlapping squads, sends each squad to a distinct eligible known target, and assigns the Demon Lord to only one squad when level 10+ (below level 10 the Lord remains home). Battle hydration uses the assigned member IDs for the specific expedition; battle results merge back into the full persistent rival record so parallel parties do not overwrite one another. A Vassal-only raid never moves the at-home Demon Lord. Legacy rivals with one older expedition keep that full roster as one occupied party while it is active; after its operation and cooldown finish, that legacy slot is retired and the current roster is partitioned across the three new slots.

## Known unfinished systems
- Full dungeon pathfinding, blocking rooms, stairs, and multi-floor editing.
- DP/capacity balancing and Dungeon Master condition approval.
- Race-specific vassal ceremonies, subject units, and prisoner management.
- Complete leveling requirements, skills, spells, equipment, and class/race systems.
- Invading-party objective AI is implemented in the combat prototype: Dungeon Clear (default), Grinding, Vengeance, Looting, Exploration, Questing, and Dungeon Snipe. Objectives influence navigation, target selection, retreat thresholds, trap risk, loot priorities, and party splitting.
- Objective AI is currently exercised in the combat prototype and automated Node tests; it is not yet connected to world-map raid generation or long-running faction simulation.
- Remaining combat AI work includes deeper role coordination, complete floor-to-floor exploration, full quest/staircase transitions, trap variety, and integration with world simulation.
- Refinement of power-roll coefficients, casualty rates, terrain bonuses, and remote dungeon defender rosters/layouts, plus the full long-running faction simulation. Rival Demon Lord decision-making still requires persistent rival actors to be registered.

### Raid goal and leader succession

The selected raid objective remains the authoritative ruleset for the entire raid. Leader goals are persistent intent metadata and may guide execution only where that does not conflict with the objective's established eligibility, target-rank selection, threat gates, loot rules, or flee conditions. For example, an EXP-farming party must still prefer low-rank mobs and avoid high-rank threats; a Vengeance raid still requires its existing high-threat authorization and retains its own risk rules. A leader's preferences cannot convert an ineligible raid or target into an eligible one.

When a leader dies, the party retains its original objective and leader goal. The next active member becomes leader; their own leadership profile is recalculated into party doctrine, so caution/aggression can change without changing the mission.

The default combat test harness creates invading adventurers at character level 20. With the existing progression milestones, each has exactly two unlocked active skills (class levels 10 and 20) and one unlocked passive (class level 5). Combat → Party → Inspect shows the character level; the three-dot inspection panel has a Skills tab listing unlocked active and passive skills. ORDER-supplied rosters keep their own levels and progression rather than being overwritten by test defaults.


Class playstyles are structured AI preference profiles using a 0–100 scale (50 is neutral). Missing values default to 50. They describe tendencies rather than guaranteed actions. Skill preferences are generated from each class's broad role, and explicit character skill-preference values override category defaults. Preferences weight eligible skill choices but never make an invalid action eligible.

Individual profiles cover formation, movement, action selection, target selection, survival, teamwork, stealth, ambush, enemy-formation disruption, prisoner protection without capture, prisoner rescue, objective priority, and reinforcement preference.

Raid leaders have a separate leadership profile. While the leader is alive, aggressiveness, caution, tactical intelligence, recklessness, and formation adaptation influence party doctrine and party-wide retreat pressure. The leader's doctrine considers the raid objective and party composition when choosing a formation. Individual members may disobey raid formation/tactical orders according to their directional Trust and Bond toward the leader and the strength of their own conflicting preferences. Such disobedience can be harmful to allies. This raid-party obedience rule does not override standing orders for ordinary independent monster stacks.

Monster stacks retain independent engagement checks. A raid party uses one group engagement check: once any active, non-retreating member can engage, the active, non-retreating party members are treated as engaged together. This shared party state is separate from monster-stack engagement.

The 185-class catalogue is loaded before raid combat and attached to invading characters by class name. Its 0–100 preferences now influence preferred formation, raid leader formation orders, Trust/Bond-based obedience, tactical target scoring, flanking/backstab approach selection, trap avoidance, objective path scoring, and individual/party flee calculations. Class skill preferences are generated from each class's broad role and attached to its playstyle profile. Skill definitions carry preference tags (physical, ranged, spell, healing, shielding, buff, control, and category). Unlocked skill selection uses deterministic weighted choice against the class's 0–100 tag preferences. A value of 50 is neutral; stronger values increase selection likelihood, and preferences never make an unlocked skill ineligible. Healer/support skill selection uses the same weighting. Explicit skill preference values in a class playstyle override category defaults.

The raid objective selected before deployment remains the party's mission (Dungeon Clear, Grinding/EXP Farm, Vengeance, Looting, Exploration, Questing, Dungeon Snipe, or Rescue Captive). The living leader adjusts the objective's effective trap risk, combat drive, side-loot interest, mission commitment, and retreat pressure without silently replacing that goal. Leader succession recalculates the doctrine for the new leader.

Raid-party engagement is group-wide. Each friendly monster stack is also one collective combat unit: its members share one engagement check, one tactical decision, one set of orders/objectives, and one Trust score. A stack's member count contributes to the stack's combined combat output; individual members do not run separate combat AI turns. Distinct monster stacks retain independent engagement checks and decisions. When a stack is split, each fragment inherits the original stack identity, shared Trust, orders, and objective. Fragments remain one command group, and surviving fragments automatically attempt to rejoin their original stack after combat when the original stack has capacity. Low-Trust stacks can ignore aggressive orders, favor easier/vulnerable targets, and retreat when badly damaged rather than blindly obeying. Party formation orders are issued by the leader and each member independently follows or ignores them according to directional Trust, Bond, and the strength of their own preferred formation. A member who ignores an order retains their preferred formation, even when that choice disadvantages the rest of the party.

Flee calculations combine health, visible threat, resources, wounds/statuses, recent deaths, relationships, individual class survival preferences, leader temperament, and the assigned objective. Objective danger events now use the same party flee calculation plus event-specific pressure rather than unconditional retreat. Critical emergency and extraction rules remain authoritative.

Stealth and ambush preferences are carried into each member's raid tactical profile; ambush preference selects a backstab approach where the formation permits it. Action preferences now influence the available healer and guard/buffer decisions. Prisoner-rescue eagerness now affects both individual and party-wide flee pressure. If a raiding-party member is captured during the current combat and another active party member witnesses it, the capture is recorded against the current combat instance, raid, and engagement. The party can free that member only after every hostile pawn recorded in that same engagement is defeated; clearing unrelated enemies elsewhere in the dungeon does not qualify. Trust and Bond between the captive and surviving party members, individual rescue preferences, and the living leader's prisoner-rescue leadership stat determine rescue eagerness. A rescued pawn returns at 10% maximum HP and retains all existing wounds, injuries, pain, and status effects; rescue does not heal or cleanse them. Captives from previous raids or different engagements are never eligible. External reinforcement arrival remains deferred until the world raid scheduler is built; reinforcement preference is data/doctrine only for now. The full dodge/block/parry/skill-action selection pass remains deferred. World-map raid simulation is still not connected to the dungeon combat prototype.

## Trust and Bond

Every character has directional Trust and Bond relationships with other characters. Values range from 0–100 and are stored in the save state as directed character-pair records.

- Trust measures willingness to accept a character's words, orders, and offers. Low Trust can cause allied monster stacks to disobey direct orders. Trust also reduces party abandonment/flee pressure as party cohesion improves.
- Bond measures personal attachment. Bond slowly generates Trust over time, prioritizes bonded allies for healing and revival, and supports future rescue, party composition, and experience bonuses.
- Trust tiers, from lowest to highest: Hostile (0–9), Disobedient (10–24), Unreliable (25–39), Neutral (40–54), Reliable (55–69), Loyal (70–84), Devoted (85–100).
- Bond tiers: Acquaintance (0–19), Familiar (20–39), Friendly (40–59), Close (60–79), Soul Bound (80–100).
- Rallying an ally increases their Trust toward the Demon Lord. Reviving a character increases their Trust and Bond toward the reviver. Rescuing a captive increases Trust and Bond between the rescued character and rescuer. Successful raids increase mutual Trust and Bond among the participating party.
- Party Trust improves attack accuracy and lowers flee pressure; party Bond improves evasion, reduces flee pressure, prioritizes bonded allies for healing/revival, and can trigger a short Enraged effect when a Soul Bound party member dies.
- The Rescue Captive raid objective targets a recorded captive location, avoids attacking the Demon Lord, core, and defending allies, frees the captive, then immediately orders the party to retreat and extract.
- The engine now calculates a capped Bond experience multiplier (up to 1.20×) for party XP rewards. It is exposed for reward systems to call; automatic allied XP and veterancy awarding are still follow-on integrations.


## Betrayal, Abandonment, and Broken Promises

Characters receive a hidden disloyalty profile when first initialized. Ten percent are generated as permanently rotten: their betrayal, abandonment, and deception tendencies remain high regardless of relationship improvements. The remaining characters have no permanent rotten baseline, but their disloyalty propensity rises as their Trust and Bond with other party members deteriorate. Profiles and secrets persist in saves and are not exposed in ordinary character UI.

- **Betrayal** is active hostility. During combat, a disloyal unit may attack a member of its own side; victims lose Trust and Bond toward the betrayer. The engine records whether betrayal is murderous or self-serving for future intention-specific behaviour.
- **Abandonment** is selfish withdrawal. During combat, a disloyal unit may independently retreat even when it is not critically injured; party members left behind lose Trust and Bond toward the deserter.
- **Broken Promises** are recorded as hidden deceptions. The engine supports false detection, concealed detection, stealth sabotage, trap-damage transfer, diplomatic lies, and loot theft as distinct recorded deception kinds. Victims lose Trust and Bond toward the liar. Loot theft also records the stolen amount.
- A character's history of betrayal, abandonment, and broken promises, their permanent rotten tendencies, and their relationships influence how readily they accept Demon Lord offers.

The public engine API exposes hidden-profile evaluation and event-recording hooks so stealth, trap, diplomacy, and loot systems can apply the appropriate consequence when those systems resolve the corresponding event. National leaders also have explicit `deceitfulness` and `loyalty` traits. Once per in-game day, adjacent national leaders can secretly break a diplomatic promise to the neighboring country's leader; the probability rises with deceitfulness, falls with loyalty and higher Trust, and is capped at 3.5% per eligible day. A leader can attempt the same neighbor-directed deception only once per 90 days. Each event calls the broken-promise relationship/morality consequences and is stored in the diplomacy secret ledger rather than public history. This models diplomatic betrayal without declaring war or automatically starting combat.


**Asymmetric capture doctrine:** invading raiders do not seek to capture defending pawns; their intent is to kill. Defender-side units may choose to capture invading pawns when their capture preference, orders, and tactical situation support it. This distinction must be respected by future raid AI target/action selection. External reinforcement arrival remains deferred until the world raid scheduler exists.

## Raid leadership and party AI

Raid parties now retain a leader goal and leadership profile in combat state. The goal is established from the assigned raid objective unless explicitly supplied (for example, Grinding maps to `exp_farm`); it does not silently replace the raid objective. The living leader's profile is recalculated when leadership changes, and the replacement leader's doctrine is applied to the party.

- Leadership values use the shared 0–100 scale, with 50 neutral. Class playstyle data is attached to invading adventurers when the class catalogue has loaded. Personality traits provide fallback leadership tendencies when a class has no explicit profile (for example, Smart favors tactical intelligence and formation adaptation; Bloodthirsty favors aggression and recklessness; Protective favors caution and prisoner rescue).
- The doctrine derives a party formation approach from aggression, caution, tactical intelligence, stealth, ambush, disruption, and the raid objective. Members receive individual formation orders; their own formation preferences and directional Trust/Bond influence whether they follow.
- Objective profiles retain the selected raid objective while adapting trap exposure, combat commitment, and retreat pressure to the leader's doctrine. Group flee pressure is influenced by caution, aggression, recklessness, and objective priority. Individual flee pressure additionally uses that member's risk tolerance and self-preservation preferences.
- Party engagement checks can report the members who initiated engagement separately from all eligible party members who become engaged together. Retreating members are excluded from the group engagement set.

The tactical selector is connected to the invading-party combat executor. Each unlocked skill is evaluated against each valid target/recipient separately, so healing, shielding, cleansing, and each individual buff select only allies who actually need that specific effect. Offensive and control target scoring considers role/threat, rank, health, vulnerability, existing statuses, and whether control would be redundant. The party leader's aggression, caution, tactical intelligence, disruption, objective priority, and raid leadership influence action choice, target priorities, and resource reserves. Each member's directional Trust and Bond toward the leader determine how strongly they follow that doctrine; low Trust or Bond leaves more weight with the member's own class preferences and judgment. The relationship influence is deliberately multiplicative, so either weak Trust (20 or below) or weak Bond (15 or below) sharply reduces command influence rather than allowing one strong value to compensate for the other. Leader caution and tactical intelligence raise the BP, stamina, and mana reserves; aggressive leaders can authorize more expenditure. Skills that would breach the BP reserve are rejected unless they are emergency healing or cleansing actions. Tank rosters include actual shield, defensive-buff, and taunt/control actions; Healer rosters distinguish healing, cleansing, and shielding; Support rosters provide targeted buffs, cleansing, and shields. These role-specific actions make the classes' defensive, healing, buff, and control preferences affect live decisions. Skill damage, healing, and shields use the appropriate weapon or staff rating. Per-skill accuracy modifies the physical (100%), ranged (90%), magic (80%), or control (70%) baseline inside the shared hit-resolution check. BP, stamina, mana, and resource-conservation thresholds are checked before spending. Class preferences weight eligible choices but cannot override tactical validity. Invading human skills, attacks, movement, and revival use one shared BP pool; the Demon Lord retains the separate AP system.

## Class skills and progression

The skill catalogue is generated from the 185-entry class catalogue by `skill-system.js` and remains separate from class progression and combat execution. Each class receives ten active skills and ten passive skills. Each of the six broad class categories has a separate pool of twenty ultimate skills.

Human characters receive their class at class level 1. Unlocks are deterministic random selections from the eligible roster, without duplicates:
- Class level 1: first active skill.
- Class level 10: first passive skill.
- Class levels 20, 30, and 40: three additional active skills.
- Character level 50: non-S classes automatically roll a class one to three ranks higher. The former class is recorded at level 50; the new class begins at level 1 and grants its first active skill immediately.
- New-class level 10 (character level 60): first passive for the new class.
- New-class levels 20, 30, and 40 (character levels 70, 80, and 90): three additional active skills.
- Character level 100: one ultimate from the current class's broad-category pool.
- S-rank classes do not specialize. They receive their first active at level 1, first passive at level 10, additional passives at levels 50 and 55, active skills at 20, 30, 40, 60, 70, 80, and 90, and a category ultimate at 100.

For existing saves, previously learned skills remain available. If a character already has an active or passive skill from the current class, that skill satisfies the corresponding first-slot unlock; reevaluating the new milestones does not duplicate the first skill.
- Class level 5: first passive.
- Class levels 10, 20, 30, and 40: four active skills.
- Character level 50: non-S classes automatically roll a class one to three ranks higher. The former class is recorded at level 50; the new class begins at level 1 and grants its first passive immediately.
- New-class level 5 (character level 55): the new class grants its second passive.
- New-class levels 10, 20, 30, and 40 (character levels 60, 70, 80, and 90): four more active skills.
- Character level 100: one ultimate from the current class's broad-category pool.
- S-rank classes do not specialize. They receive passives at levels 5, 50, and 55, active skills at 10, 20, 30, 40, 60, 70, 80, and 90, and a category ultimate at 100.

Skills carry one of the six elemental affinities or no affinity, individual accuracy, status-effect applications, resource costs, range, and Battle Point cost. Invading human characters and allied units use Battle Points (BP) as their single combat-turn budget. Movement, attacks, healing, buffs, revival, and skill use spend BP from the same pool; allied basic attacks cost 2 BP. Neither side receives a separate Action Point (AP) combat pool. Movement is charged only by its speed- and terrain-based BP cost; it is not charged a second time as an action. Physical and ranged skills multiply weapon damage; spells use fixed base damage multiplied by the equipped staff's effective rating. Support spells use fixed healing or shield values and are multiplied by staff rating as well. Shield values create a finite barrier pool that absorbs incoming damage before HP and wounds are affected. Accuracy begins from the existing physical (100%), ranged (90%), magic (80%), or control (70%) baseline, then uses each skill's own accuracy value and the existing hit-resolution modifiers and natural miss rolls.

Passive skills apply their recorded bonuses when unlocked. Human invader AI executes unlocked offensive and support skills as real combat actions, with class preference weighting, threat-aware hostile targeting, recipient-aware healing/shielding/cleansing/buffing, weapon/staff scaling, per-skill accuracy, status application, and shared BP/resource costs.


Class playstyles are structured AI preference profiles using a 0–100 scale (50 is neutral). Missing values default to 50. They describe tendencies rather than guaranteed actions. Skill preferences are generated from each class's broad role, and explicit character skill-preference values override category defaults. Preferences weight eligible skill choices but never make an invalid action eligible.

Individual profiles cover formation, movement, action selection, target selection, survival, teamwork, stealth, ambush, enemy-formation disruption, prisoner protection without capture, prisoner rescue, objective priority, and reinforcement preference.

Raid leaders have a separate leadership profile. While the leader is alive, aggressiveness, caution, tactical intelligence, recklessness, and formation adaptation influence party doctrine and party-wide retreat pressure. The leader's doctrine considers the raid objective and party composition when choosing a formation. Individual members may disobey raid formation/tactical orders according to their directional Trust and Bond toward the leader and the strength of their own conflicting preferences. Such disobedience can be harmful to allies. This raid-party obedience rule does not override standing orders for ordinary independent monster stacks.

Monster stacks retain independent engagement checks. A raid party uses one group engagement check: once any active, non-retreating member can engage, the active, non-retreating party members are treated as engaged together. This shared party state is separate from monster-stack engagement.

The 185-class catalogue is loaded before raid combat and attached to invading characters by class name. Its 0–100 preferences now influence preferred formation, raid leader formation orders, Trust/Bond-based obedience, tactical target scoring, flanking/backstab approach selection, trap avoidance, objective path scoring, and individual/party flee calculations. Class skill preferences are generated from each class's broad role and attached to its playstyle profile. Skill definitions carry preference tags (physical, ranged, spell, healing, shielding, buff, control, and category). Unlocked skill selection uses deterministic weighted choice against the class's 0–100 tag preferences. A value of 50 is neutral; stronger values increase selection likelihood, and preferences never make an unlocked skill ineligible. Healer/support skill selection uses the same weighting. Explicit skill preference values in a class playstyle override category defaults.

The raid objective selected before deployment remains the party's mission (Dungeon Clear, Grinding/EXP Farm, Vengeance, Looting, Exploration, Questing, Dungeon Snipe, or Rescue Captive). The living leader adjusts the objective's effective trap risk, combat drive, side-loot interest, mission commitment, and retreat pressure without silently replacing that goal. Leader succession recalculates the doctrine for the new leader.

Raid-party engagement is group-wide; monster stacks continue to have independent engagement checks. Party formation orders are issued by the leader and each member independently follows or ignores them according to directional Trust, Bond, and the strength of their own preferred formation. A member who ignores an order retains their preferred formation, even when that choice disadvantages the rest of the party.

Flee calculations combine health, visible threat, resources, wounds/statuses, recent deaths, relationships, individual class survival preferences, leader temperament, and the assigned objective. Objective danger events now use the same party flee calculation plus event-specific pressure rather than unconditional retreat. Critical emergency and extraction rules remain authoritative.

Stealth and ambush preferences are carried into each member's raid tactical profile; ambush preference selects a backstab approach where the formation permits it. Action preferences now influence the available healer and guard/buffer decisions. Prisoner-rescue eagerness now affects both individual and party-wide flee pressure. If a raiding-party member is captured during the current combat and another active party member witnesses it, the capture is recorded against the current combat instance, raid, and engagement. The party can free that member only after every hostile pawn recorded in that same engagement is defeated; clearing unrelated enemies elsewhere in the dungeon does not qualify. Trust and Bond between the captive and surviving party members, individual rescue preferences, and the living leader's prisoner-rescue leadership stat determine rescue eagerness. A rescued pawn returns at 10% maximum HP and retains all existing wounds, injuries, pain, and status effects; rescue does not heal or cleanse them. Captives from previous raids or different engagements are never eligible. External reinforcement arrival remains deferred until the world raid scheduler is built; reinforcement preference is data/doctrine only for now. The full dodge/block/parry/skill-action selection pass remains deferred. World-map raid simulation is still not connected to the dungeon combat prototype.

## Trust and Bond

Every character has directional Trust and Bond relationships with other characters. Values range from 0–100 and are stored in the save state as directed character-pair records.

- Trust measures willingness to accept a character's words, orders, and offers. Low Trust can cause allied monster stacks to disobey direct orders. Trust also reduces party abandonment/flee pressure as party cohesion improves.
- Bond measures personal attachment. Bond slowly generates Trust over time, prioritizes bonded allies for healing and revival, and supports future rescue, party composition, and experience bonuses.
- Trust tiers, from lowest to highest: Hostile (0–9), Disobedient (10–24), Unreliable (25–39), Neutral (40–54), Reliable (55–69), Loyal (70–84), Devoted (85–100).
- Bond tiers: Acquaintance (0–19), Familiar (20–39), Friendly (40–59), Close (60–79), Soul Bound (80–100).
- Rallying an ally increases their Trust toward the Demon Lord. Reviving a character increases their Trust and Bond toward the reviver. Rescuing a captive increases Trust and Bond between the rescued character and rescuer. Successful raids increase mutual Trust and Bond among the participating party.
- Party Trust improves attack accuracy and lowers flee pressure; party Bond improves evasion, reduces flee pressure, prioritizes bonded allies for healing/revival, and can trigger a short Enraged effect when a Soul Bound party member dies.
- The Rescue Captive raid objective targets a recorded captive location, avoids attacking the Demon Lord, core, and defending allies, frees the captive, then immediately orders the party to retreat and extract.
- The engine now calculates a capped Bond experience multiplier (up to 1.20×) for party XP rewards. It is exposed for reward systems to call; automatic allied XP and veterancy awarding are still follow-on integrations.


## Betrayal, Abandonment, and Broken Promises

Characters receive a hidden disloyalty profile when first initialized. Ten percent are generated as permanently rotten: their betrayal, abandonment, and deception tendencies remain high regardless of relationship improvements. The remaining characters have no permanent rotten baseline, but their disloyalty propensity rises as their Trust and Bond with other party members deteriorate. Profiles and secrets persist in saves and are not exposed in ordinary character UI.

- **Betrayal** is active hostility. During combat, a disloyal unit may attack a member of its own side; victims lose Trust and Bond toward the betrayer. The engine records whether betrayal is murderous or self-serving for future intention-specific behaviour.
- **Abandonment** is selfish withdrawal. During combat, a disloyal unit may independently retreat even when it is not critically injured; party members left behind lose Trust and Bond toward the deserter.
- **Broken Promises** are recorded as hidden deceptions. The engine supports false detection, concealed detection, stealth sabotage, trap-damage transfer, diplomatic lies, and loot theft as distinct recorded deception kinds. Victims lose Trust and Bond toward the liar. Loot theft also records the stolen amount.
- A character's history of betrayal, abandonment, and broken promises, their permanent rotten tendencies, and their relationships influence how readily they accept Demon Lord offers.

The public engine API exposes hidden-profile evaluation and event-recording hooks so stealth, trap, diplomacy, and loot systems can apply the appropriate consequence when those systems resolve the corresponding event. Deception hooks are in place, but the individual stealth/trap/diplomacy/loot event pipelines are not all connected yet.


**Asymmetric capture doctrine:** invading raiders do not seek to capture defending pawns; their intent is to kill. Defender-side units may choose to capture invading pawns when their capture preference, orders, and tactical situation support it. This distinction must be respected by future raid AI target/action selection. External reinforcement arrival remains deferred until the world raid scheduler exists.

## Raid leadership and party AI

Raid parties now retain a leader goal and leadership profile in combat state. The goal is established from the assigned raid objective unless explicitly supplied (for example, Grinding maps to `exp_farm`); it does not silently replace the raid objective. The living leader's profile is recalculated when leadership changes, and the replacement leader's doctrine is applied to the party.

- Leadership values use the shared 0–100 scale, with 50 neutral. Class playstyle data is attached to invading adventurers when the class catalogue has loaded. Personality traits provide fallback leadership tendencies when a class has no explicit profile (for example, Smart favors tactical intelligence and formation adaptation; Bloodthirsty favors aggression and recklessness; Protective favors caution and prisoner rescue).
- The doctrine derives a party formation approach from aggression, caution, tactical intelligence, stealth, ambush, disruption, and the raid objective. Members receive individual formation orders; their own formation preferences and directional Trust/Bond influence whether they follow.
- Objective profiles retain the selected raid objective while adapting trap exposure, combat commitment, and retreat pressure to the leader's doctrine. Group flee pressure is influenced by caution, aggression, recklessness, and objective priority. Individual flee pressure additionally uses that member's risk tolerance and self-preservation preferences.
- Party engagement checks can report the members who initiated engagement separately from all eligible party members who become engaged together. Retreating members are excluded from the group engagement set.

The tactical selector is connected to the invading-party combat executor. Each action evaluates unlocked skills against visible hostiles and nearby party members. Offensive target priority considers role/threat, health, vulnerability, and control status; support actions choose recipients based on missing HP, incoming threat, removable negative effects, and missing buffs. Tank rosters include actual shield, defensive-buff, and taunt/control actions; Healer rosters distinguish healing, cleansing, and shielding; Support rosters provide targeted buffs, cleansing, and shields. These role-specific actions make the classes' defensive, healing, buff, and control preferences affect live decisions. Skill damage, healing, and shields use the appropriate weapon or staff rating. Per-skill accuracy modifies the physical (100%), ranged (90%), magic (80%), or control (70%) baseline inside the shared hit-resolution check. BP, stamina, mana, and resource-conservation thresholds are checked before spending. Class preferences weight eligible choices but cannot override tactical validity. Invading human skills, attacks, movement, and revival use one shared BP pool; the Demon Lord retains the separate AP system.

## Class skills and progression

The skill catalogue is generated from the 185-entry class catalogue by `skill-system.js` and remains separate from class progression and combat execution. Each class receives ten active skills and ten passive skills. Each of the six broad class categories has a separate pool of twenty ultimate skills.

Human characters receive their class at class level 1. Unlocks are deterministic random selections from the eligible roster, without duplicates:
- Class level 1: first active skill.
- Class level 10: first passive skill.
- Class levels 20, 30, and 40: three additional active skills.
- Character level 50: non-S classes automatically roll a class one to three ranks higher. The former class is recorded at level 50; the new class begins at level 1 and grants its first active skill immediately.
- New-class level 10 (character level 60): first passive for the new class.
- New-class levels 20, 30, and 40 (character levels 70, 80, and 90): three additional active skills.
- Character level 100: one ultimate from the current class's broad-category pool.
- S-rank classes do not specialize. They receive their first active at level 1, first passive at level 10, additional passives at levels 50 and 55, active skills at 20, 30, 40, 60, 70, 80, and 90, and a category ultimate at 100.

For existing saves, previously learned skills remain available. If a character already has an active or passive skill from the current class, that skill satisfies the corresponding first-slot unlock; reevaluating the new milestones does not duplicate the first skill.
- Class level 5: first passive.
- Class levels 10, 20, 30, and 40: four active skills.
- Character level 50: non-S classes automatically roll a class one to three ranks higher. The former class is recorded at level 50; the new class begins at level 1 and grants its first passive immediately.
- New-class level 5 (character level 55): the new class grants its second passive.
- New-class levels 10, 20, 30, and 40 (character levels 60, 70, 80, and 90): four more active skills.
- Character level 100: one ultimate from the current class's broad-category pool.
- S-rank classes do not specialize. They receive passives at levels 5, 50, and 55, active skills at 10, 20, 30, 40, 60, 70, 80, and 90, and a category ultimate at 100.

Skills carry one of the six elemental affinities or no affinity, individual accuracy, status-effect applications, resource costs, range, and Battle Point cost. Invading human characters and allied units use Battle Points (BP) as their single combat-turn budget. Movement, attacks, healing, buffs, revival, and skill use spend BP from the same pool; allied basic attacks cost 2 BP. Neither side receives a separate Action Point (AP) combat pool. Movement is charged only by its speed- and terrain-based BP cost; it is not charged a second time as an action. Physical and ranged skills multiply weapon damage; spells use fixed base damage multiplied by the equipped staff's effective rating. Support spells use fixed healing or shield values and are multiplied by staff rating as well. Shield values create a finite barrier pool that absorbs incoming damage before HP and wounds are affected. Accuracy begins from the existing physical (100%), ranged (90%), magic (80%), or control (70%) baseline, then uses each skill's own accuracy value and the existing hit-resolution modifiers and natural miss rolls.

Passive skills apply their recorded bonuses when unlocked. Human invader AI executes unlocked offensive and support skills as real combat actions, with class preference weighting, threat-aware hostile targeting, recipient-aware healing/shielding/cleansing/buffing, weapon/staff scaling, per-skill accuracy, status application, and shared BP/resource costs.


## Veterancy and unified combat specialization

Veterancy is a shared, lifetime combat-experience progression for named adventurers, monster stacks, vassals and the Demon Lord. It is separate from ordinary level/XP, class rank, overall rank, stat rank and creature evolution. It is personal battlefield experience: traps or a vassal's actions do not grant the Demon Lord personal Veterancy. A monster stack is one progression entity; its stack root owns the shared Veterancy record and split fragments mirror that record.

### Ten-star progression

Veterancy has ten stars. Combat participation, survival, victories, actual kills, fighting stronger opponents, damage dealt, damage absorbed, healing, support, shielding, buffs, debuffs, crowd control and objectives contribute Veterancy XP. Repeated kills of the same weak target have diminishing rewards. Kill and normal XP credit remain with the actual killer; assists do not receive kill XP. Vassal kills and Demon Lord kills are separately classified by target identity, not by rank labels.

The implementation's initial tunable XP thresholds are:

| Star | Cumulative Veterancy XP |
|---:|---:|
| 1 | 100 |
| 2 | 250 |
| 3 | 450 |
| 4 | 700 |
| 5 | 1,000 |
| 6 | 1,350 |
| 7 | 1,750 |
| 8 | 2,200 |
| 9 | 2,700 |
| 10 | 3,250 |

**Balance caveat:** the discussion defined the ten-star structure and what actions should contribute, but did not set these numeric thresholds or contribution weights. They are provisional constants in `VETERANCY_XP_THRESHOLDS` and `VETERANCY_CONTRIBUTION_XP`, not previously approved final balance values.

Each star awards **five** separate Veterancy stat points. These are not ordinary level-up SP and do not grant a flat attribute bonus or a passive perk. The points use the existing attribute investment/rank thresholds and investment multiplier. Monsters invest into their strongest uncapped combat attribute, then move to the next strongest after an attribute reaches S. Named adventurers and vassals use class/role stat priorities. The Demon Lord retains all five Veterancy stat points for manual investment. If all eligible attributes are capped, unused points remain available. Existing saves from the former one-point-per-star implementation receive a one-time top-up of four points per earned star; points already invested are not refunded or duplicated.

### Learned behavior and identity

Combat behavior is stored as lifetime running totals, not calculated from only the latest battle. Action contributions accumulate into pending values during the encounter and are committed to persistent totals when the battle record is written. The tracked categories include long-range and close-range engagement, frontline/backline positioning, precision targeting, flanking, support, healing, damage, control, survival and objectives. These totals generate a learned Veterancy playstyle which feeds the actual AI.

Class playstyle, innate personality and learned Veterancy behavior remain separate influences. The effective class/Veterancy profile is the arithmetic average of the two preference profiles on the shared 0–100 scale. A new unit with no learned behavior mirrors its class profile, so an empty history does not dilute its starting tactics. Morality remains a separate social axis.

### Veteran active-skill tiers

Stars and stat points can be earned before the skill unlock level. The current tier gate metadata is:

| Tier | Stars | Active skills replaced | Gate |
|---|---:|---:|---|
| Veteran Tier 1 | 3 | 4 Evolution 0 actives | Level 40 |
| Veteran Tier 2 | 6 | 2 Evolution 1 actives | Level 40 and Evolution 1 available |
| Veteran Tier 3 | 10 | 2 Evolution 2 actives | Level 60 and Evolution 2 available |

Existing passive skills and ultimates remain. Veteran rewards are active-skill replacements, not additional passives or extra active slots. A unit that earns the stars early remains pending until the corresponding level/evolution gate is met.

**Creature skill implementation:** each creature root in `data/race_monster_catalogue.js` now owns a thirty-skill Veterancy upgrade pool, tagged into three ten-skill tiers generated from the creature's Evolution 0, Evolution 1 and Evolution 2 active-skill pools. Every Veteran skill is a stronger version of its source skill: it preserves action type, affinity, range, resource/BP costs and core status-effect identity, while increasing the source damage, healing, shielding and/or status output. It cannot introduce a different elemental spell or a weaker action. The engine equips the corresponding Veteran skill by replacing the existing active-skill ID when the star, level and evolution gates are met; active-slot counts do not increase. These upgraded definitions are included in the normal creature skill pool, so the existing tactical skill selector and combat executor use them as real combat actions. Evolution and saved Veteran IDs are normalized back to their source skill before the correct current tier is reapplied. Class/adventurer Veteran skill pools are not yet defined; those characters report the tier as unsupported rather than falsely showing it as equipped.

### Persistence and death

Living characters retain Veterancy through save/load, class changes and creature evolution. Monster stacks keep one shared root record across splits and evolution. Veterancy is not transferable: when a monster, adventurer, vassal or Demon Lord dies, the Veterancy record, learned profile, title and veteran skill state are cleared. Replacement adventurers start with no Veterancy. Wounds and deaths are not Veterancy counters.

## Combat personality composition and resource behavior

An adventurer's effective playstyle is the arithmetic average of the active class profile and the career-derived veterancy profile, calculated preference by preference on the shared 0–100 scale. A neutral preference in one profile pulls the combined preference halfway toward 50; matching preferences remain unchanged, and opposing preferences meet at their midpoint. Before any learned combat behavior exists, the Veterancy profile mirrors the class profile so a new unit's behavior is not diluted by an empty history. The active class is resolved from the character's current class progression, so class specialization changes the class half without erasing veterancy history. The composite includes survival, teamwork, targeting, movement, action, skill, and leadership preferences.

Resource management is one of those combined preferences: `survival.resource_conservation`. Lower values favor spending resources aggressively; higher values favor preserving reserves. The reserve threshold scales continuously from 0% at preference 0, through 25% at neutral 50, to 55% at preference 100. Invading adventurers use this preference for skill valuation, healing decisions, and resource reserves.

Allied monster stacks do not conserve resources. Their AI does not withdraw or rest because of low mana/stamina, automatically consume the player's resource potions, or hold a spell because its reserve is low. Their skill selection applies no resource-conservation penalty; a monster still needs enough actual mana or stamina to pay an action's cost. This does not change movement costs or resource costs themselves.

## Friendly monster stack command and cohesion

A monster stack is a single collective unit, not a collection of individually thinking monsters. Its aggregate count, HP pool, combat engagement, tactical choice, orders, objective, and Trust are treated as stack-level state. A stack takes one AI turn and its aggregate size contributes to the effect of that action.

- Every monster stack has a stable root identity and one shared Trust value toward the Demon Lord.
- Orders and objectives are shared by all fragments of that root stack. Issuing an order to any fragment updates the entire group.
- Trust changes made through the stack's relationship record propagate to every fragment.
- Low Trust reduces obedience: stacks may disregard chase/ambush/recon orders, hold a safer guard posture, prefer vulnerable targets, and retreat when critically damaged.
- Splitting a stack preserves its root identity, shared Trust, current orders, and objective. It does not create a new loyalty relationship.
- After combat, surviving fragments return toward their original stack and merge automatically when the original stack has room. If the size-based capacity is full, the fragment remains separate rather than exceeding the stack limit.
- Individually summoned monsters appear on the tile selected by the player. Vassals are a separate system: newly recruited, unassigned vassals begin in the Throne Room; assigned vassals deploy with their chosen monster stack or selected tile.


## Vassal deployment and stack integration

Vassals are independent characters when not assigned to a monster stack. Newly created vassals are stationed in the Throne Room; deploying one to a selected tile leaves it independent. Assigning a vassal to a monster stack places the vassal on that stack's tile, records the assignment on both sides, and makes the vassal inherit the stack's standing order. Assigned vassals follow the stack during dungeon movement and regroup with it during combat. A designated vassal stack leader can issue an order through its own command interface; that order is propagated to every fragment of the monster stack and its attached vassals. Removing a vassal from a stack clears the assignment and restores independent behavior.

Vassal race determines the base HP, damage, speed, range, size, and role profile. Character level and rank multiply the race baseline; those derived values are refreshed when a save is loaded. The vassal roster and its combat proxy retain the same assignment, leader designation, position, wounds, and status effects across save/load and combat completion.


## Defensive reactions

When an attack passes its hit check, the defender's AI chooses whether to attempt a dodge, block, parry, or take the hit. Defensive selection weighs class playstyle action preferences, class role, stamina, speed/evasion, weapon handling, and shield/fortification effects. Class-catalogue skill preferences are merged into the unit playstyle so they can influence this decision.

- Dodge spends 10% maximum stamina on every attempt, including failed attempts. A failed dodge continues into damage resolution.
- Block spends 6% maximum stamina. Weapon block values are available for every weapon; Sword and Shield has the highest block value (100), while daggers and ranged weapons have low values. Block score bands: 0–20 = failed (100% incoming damage and 150% durability damage); 21–40 = 80% incoming damage and 80% durability damage; 41–60 = 50% / 50%; 61–80 = 30% / 30%; 81–100 = perfect (0% HP damage and 5% durability damage).
- Parry spends 3% maximum stamina when attempted. A successful parry spends an additional 7% (same total cost as dodge), negates the incoming hit, and counters the attacker. A failed parry deals 125% incoming damage.
- Damage that remains after a reaction continues through the existing armor damage formula. Armor durability receives the explicit reaction-scaled amount for block outcomes, while ordinary hits retain the established armor penetration durability rules.

Short Sword catalogue entries are now displayed and typed as Sword and Shield. Stable item IDs remain unchanged so existing saves continue to resolve their equipment.


## Invading-party prisoner capture, custody, and rescue

Only the Demon Lord can capture an invading human, and the target must be downed. A capture is first a **temporary battlefield capture**, not a permanent prisoner. Ordinary captures and accepted group surrenders do not reserve or occupy a Prison Cell; temporary captives stay with the active engagement and are not shown in the Prisoners tab while surviving allies remain on the map.

- Each Prison Cell holds up to eight permanent prisoners. Ordinary capture does not check capacity before spending its normal Battle Points, and an accepted group surrender stages every selected member without checking or reserving cells. Both create temporary captives even when all cells are full or no cell has been built.
- Each engagement has its own identity. A surviving party member can still rescue a temporary captive by reaching their exact battlefield tile; the rescuer spends all remaining Battle Points and the rescued adventurer returns at 10% maximum HP with wounds and status effects preserved.
- At battle end, temporary captives transfer to permanent Prison Cell custody only after all surviving invaders have fled or otherwise left the map. Capacity is checked at that transfer point, not at capture: each captive is assigned the next available cell against current permanent occupancy, with each transfer consuming space for the next captive. A captive is automatically executed and recorded as dead only when no installed Prison Cell has free capacity at that moment.
- Permanent captives appear in the Prisoners tab. Existing save entries without a cell remain as legacy holding records; they are not discarded or counted against newly built cell capacity.
- An invading party that reaches a Prison Cell can attempt a cell rescue. One or more active party members must reach the cell, no defenders may threaten it, and neither side may have recently engaged. After three consecutive safe global turns, every prisoner in that cell is released. Any interruption resets the progress. Rescued adventurers return at 10% maximum HP with their persistent injuries and effects retained.
- Permanent prisoners have Will (initially 100) and Hunger (3/3). The Demon Lord can spend 20% of maximum AP to Break Will once globally per in-game day. Will loss starts at 10 and is adjusted by the Demon Lord/prisoner's Knowledge-rank difference, then randomized by ±20%. Force Vassal is available only after Demon Lord level 3 and race selection, and only at 0 Will; it enters the race's existing recruitment requirements or minigame and still obeys normal capacity and eligibility.
- Each in-game day, every prisoner consumes one Vault item in the Food category if available. Beer and future Food-category items count; intelligence expedition rations do not. Without food, Hunger drops by one. At 0 Hunger the prisoner dies.
- Ransom requires country intelligence and either at least one active vassal or Demon Lord level 10. The country creates the initial offer; accepting pays the Demon Lord and releases the captive, while rejection leaves them imprisoned. Counteroffers can request 10%, 20%, 50%, or 100% more money, or a ten-day truce; each receives a leader/personality/relationship/treasury-based acceptance roll. Voluntary release gives a stronger positive relationship reward than ransom.
- A witnessed capture creates a 30-day uncertainty window for the host country and its allies. Without status intelligence, they presume the captive dead; this is a belief state, not the actual fate. Intelligence operations can investigate a missing adventurer and reveal held, released, executed, starved, or vassalized status. Discovering a witnessed forced vassalization triggers additional threat and relationship penalties. Execution consequences are also gated by whether the original capture was witnessed.

## Persistent named adventurers and parties

The dungeon engine now initializes a persistent country adventurer registry from the world map's national Order + Neutral adventurer population. The current test setting materializes a field roster equal to **0.05% of each country's starting adventurer population** (rounded down; a one-person result is suppressed so no solo party is formed). The remaining population is kept as aggregate reserves; reserve recruits are materialized only when needed.

Each populated country also receives one level-one S-rank government head. The head's two top ranked attributes are S, so the existing overall-rank rule gives the character actual S rank; the head remains in government and is not deployable until day 366. Field characters start at level 1, receive F–A class ranks from the configured 45/25/14/8/5/3 weighting, and never receive an S class rank at creation or reserve recruitment. Class rank is separate from the existing overall rank calculation based on the character's two highest ranked attributes.

Named field adventurers belong to persistent parties of 2–20 members. The engine's aggregate encounter deployment limit remains 100 members (12 with the existing `invader_limit_12` condition); several complete parties may deploy together when the restriction permits it. Raid selection chooses whole parties rather than splitting their membership. S-rank dungeon selection requires every selected party to have actual S-or-higher overall rank; class rank alone never qualifies. Combat keeps party formations and leader/doctrine state separate, and updates the persistent party leader after a leader loss. A fully wiped party record is deleted; reserve recruits may form a separately named replacement party or fill another party, but do not restore the wiped party identity.

Persistent adventurer records live under `world.order.namedAdventurers`, separate from `units` and `combat.enemies`. Only the currently deployed roster is cloned into combat. Relationships are sparse directed records keyed by character IDs: Trust/Bond is created on the first interaction, saved between encounters, and not initialized as a world-wide character matrix. New named adventurers use morality and conduct counters with Trust/Bond for disloyalty behavior; the legacy profile path remains only for non-named/older combat actors. New named adventurers do not receive randomized permanent-rotten profiles or individual personality/tactical-preference profiles. Class playstyles guide individual actions, while the current raid leader's class playstyle provides party doctrine.

Named adventurer parties undergo a bounded membership review every **10 in-game days**. On each due review, the scheduler examines at most 48 parties per country using a saved rotating cursor and makes at most four successful individual transfers per country. Parties and members on raids, intelligence missions, travel, or tactical encounters are not reorganized. Destination appeal for ordinary moves combines the member's directed Trust/Bond fit with party fame, renown, reputation, and organization/cohesion/morale (or a relationship-derived cohesion estimate when no explicit value exists). Ordinary relationship-driven moves retain their probabilistic chance, the 20-day per-member cooldown, destination capacity of 20, and one-transfer-per-touched-party protection.

A directly recorded betrayal or abandonment is different from ordinary low Trust/Bond: the victim leaves the offending party with **100% certainty at the first safe reorganization review**. The engine records the exact offender ID on the victim's conduct record; when the event occurs on a temporary combat copy, the same evidence is written through to the canonical persistent Adventurer. The forced departure bypasses the random roll, ordinary party-change cooldown, and destination-improvement threshold. It does not bypass safety/availability, destination capacity, roster uniqueness, or foreign-entry diplomacy. The member joins the best available eligible existing party. If no legal party can receive them, they leave the offending party and remain active but unassigned in their current country; they are never kept in the group that betrayed or abandoned them.

When a forced departure leaves the source party with one member, the engine recruits a newly generated canonical named Adventurer from that country's aggregate reserve population when a reserve resident is available. This converts one existing resident from reserve to active: reserve and global reserve counts decrease by one, active-population/active-Adventurer/global-active counts increase by one, and the new unique Adventurer is added to the persistent registry, country roster, and party. Country current population and world total population do not increase or decrease because no new resident is invented; the resident is materialized from the existing population reserve. If no reserve resident is available, the source party remains a valid singleton rather than creating population or allowing counters to go negative.

Cross-border member movement is part of the same ten-day review. Ordinary individual foreign transfers remain uncommon (about 1.5–5% for healthy members and up to 12% for strained members), and the destination must be more attractive. A forced betrayal/abandonment departure may select any eligible foreign partner party when no local party is suitable, but the foreign move still requires reciprocal `friendly`, `cooperative`, or `allied` country stances and the destination's explicit `permitsForeignAdventurers` flag. One-sided, neutral, hostile, at-war, missing, or closed-border relations never authorize entry. Foreign candidates remain bounded to at most 12 destination parties; both party rosters, member country/party IDs, country counts, and rank pools are updated exactly once, while global population/active totals stay unchanged for a transfer. Whole parties continue to migrate through the existing world-expedition route: poor-standing countries have a stronger exodus tendency, and a clearly more favorable cooperative destination may occasionally attract a party from a stable country. Whole-party affiliation and population accounting change only after arrival. No save-version migration or new persistent registry is introduced.

The dungeon UI includes an Adventurers tab with country population/reserve counts, the selected party's leader and renown title, party-art placeholder, top-level party metrics (including fame, infamy, and guild affiliation), and a fixed 20-slot portrait layout. The leader is first and marked with a gold border. Portrait labels use `classRank:level`; character artwork is intentionally left as a placeholder until the art assets are supplied.

World-map manual saves and autosaves now use IndexedDB. On first initialization, the game copies existing localStorage save slots into IndexedDB and leaves the originals intact as a backup. A localStorage fallback remains for browsers where IndexedDB is unavailable or fails.

**Implementation boundary:** the persistent registry, party selection/deployment helpers, multi-party combat grouping, and UI are in place. The shared world-expedition movement API and autonomous country/adventurer-party raid scheduler dispatch parties from persistent named rosters. War-tagged expeditions use the same movement, battle, roster-persistence, and operation-settlement path; the full intelligence/rumor UI, guild contracts, and character artwork remain future integrations.


## Asymmetric intelligence, expeditions, and Knowledge

Intelligence is event-driven and separated by knowledge owner. Demon Lord reports live under world.intelligence.demonLord; human/ORDER reports are stored by country under world.intelligence.order.countries[countryId], with guild copies under world.intelligence.order.guilds[guildId]. Reports are not globally visible: copies move between owners only through an active Intelligence Sharing Agreement, an active Intelligence Supplier Agreement, or a confirmed one-off transaction. Reports retain their original source, turn/day, confidence, verification status, target, and stale-after interval. The UI labels old reports as stale instead of silently rewriting history. Report lists and dossier fact lists are bounded.

### Dungeon exploration and human operations

- startOrderExplorationRaid(state, options) selects a persistent adventurer party, charges its country's intelligence treasury, and launches a real startCombat encounter with objective exploration. The party is marked unavailable while away. A surviving party returns observations from visited tiles, discovered rooms, and trap-related actions to its home country's dossier; wiped parties return no detailed report.
- ORDER raids are blocked while the world is in its opening disorganization period. The engine permits organized dungeon raids once meta.day reaches 31. The player-facing message only reports that ORDER has not organized a coordinated expedition yet; it does not disclose an unseen divine rule.
- startAdventurerIntelOperation(state, options) is a non-combat scouting/informant expedition that ties up one persistent party for the selected number of days and spends country treasury. It returns a confidence-rated report when the global turn reaches its due turn.
- startGuildGuestExplore(state, options) uses the same exploration pipeline but requires the party to belong to a registered guild and spends that guild's treasury. registerIntelligenceGuild is an integration hook for the guild system; it associates a party with a guild record and an explicit starting treasury. The full guild lifecycle and contract system remain separate work.
- Initial tunable costs: country scouting is 80 + 25 × days Zenny; guild guest Explore uses the same default; a direct exploration raid is 40 + 3 × deployed adventurers Zenny. The country intelligence treasury is seeded once from its registered population and then persists. These are balancing defaults, not free information buttons.

### Dungeon trap detection, disarming, and triggering

Trap corridors use the same horizontal/vertical movement rules as ordinary corridors. Detection is checked lazily: a party only evaluates trap-detection chance when at least one living member is orthogonally adjacent to an active, still-unknown trap. If no unknown trap is adjacent, the engine does not calculate detection chance or spend random rolls on that turn.

Every living individual checks independently. Rank is the base percentage; one strongest applicable stealth modifier is added, with a 99% cap. A party does not combine its members' chances into one group percentage. A stack with multiple creatures performs one separate detection roll per living creature.

| Rank | Base detection |
|---|---:|
| F | 10% |
| E | 20% |
| D | 30% |
| C | 45% |
| B | 65% |
| A | 75% |
| S | 90% |
| S+ | 93% |
| SS | 95% |
| SSR | 97% |
| SSS | 99% |

Stealth modifiers are:
- +15 percentage points for dedicated stealth classes/roles such as Rogue, Assassin, Thief, Ninja, Shadow, Stalker, Infiltrator, and Spy.
- +10 percentage points for Scout, Ranger, and Pathfinder roles when no stronger stealth classification applies.
- +15 percentage points for creature types with stealth/ambush identities or profiles, including Imps/Cinder Imps, Rats, Bats, Goblins, Kobolds, and Dark Elves. Creature-catalogue definitions with both stealth and ambush preference at 55 or higher, or explicit stealth, ambush, burrowing, concealment, smoke, shadow, or mist abilities, also receive the specialist bonus.

Bonuses do not stack. A Scout with a stronger stealth ability receives the +15 specialist modifier rather than +10. The check uses the member's own rank, class/role and creature profile.

When an individual detects a trap, that location becomes known to that party; unrelated parties keep their own knowledge and continue making their own checks. A party stops repeating detection checks for a trap it already knows. The knowledge is retained in the defending side's dungeon state or the invading party's persistent party record. Rogue Spy reconnaissance can also return trap observations to the party intelligence feed.

Entering an unknown active trap triggers it. Each living person/creature rolls its existing individual evasion independently. Every failed evasion deals 33% of that individual's current maximum HP (rounded up to whole HP); successful evasion takes no trap damage. Multi-creature stacks retain per-creature HP so partial trap damage does not incorrectly count a still-living creature as a casualty. The stack count changes only when an individual reaches zero HP. Triggering records the trap for the party but does not consume, disable, or remove it; another party can encounter it later.

A discovered trap tile cannot be blindly traversed. A defending character can manually select a known adjacent trap in the combat Disarm panel. Disarming consumes all of that character's available Battle Points on each of two consecutive combat turns. Completion replaces the trap room with a normal corridor of the same orientation. Invading parties automatically pause and disarm a known adjacent trap using a party member over the same two-turn process. A party may instead route around the trap.

### Demon Lord vassal expeditions

startDemonLordIntelOperation(state, options) dispatches one loyal vassal as a persistent field operation. A vassal cannot be away on two operations, redeployed into the dungeon, or released until the mission returns. The player must have sufficient AP, Zenny, and food before dispatch. Costs are paid once at departure and the report is delivered only at the due turn.

Initial tunable dispatch rules:
- Vassal Knowledge must have revealed the expedition procedure; the vassal must be level 10 or higher to leave the territory.
- Default AP dispatch cost is 8 + floor(days / 2).
- Default Zenny expenses are 25 + 15 × days.
- Rations are 2 × days; travel rations can be purchased for 5 Zenny each with buyTravelRations.
- A non-human vassal using a human disguise must have an intact helmet/head covering. An expedition prepared for possible combat must have a usable weapon or staff. An unarmed non-combat informant trip can opt out of combat readiness, but it does not gain combat protection.

The mission's report is a field survey with source and confidence, and only hidden world-event signals actually encountered by the expedition become warnings. The ordinary Intel dashboard never lists the hidden event ledger or its future schedule.

### Hidden world-event signals

The later world-event simulator can register a secret signal with addHiddenWorldEventSignal(state, event). It stores the actual event window (start day/duration) and a field clue in world.intelligence.hiddenSignals, which is deliberately excluded from player-facing dashboard output. A matching operation can deliver a warning with its own confidence and an estimated event window. This is the integration boundary for future events such as a temporary weakening of world magic; no public calendar or automatic foreknowledge is created here.

### Knowledge and information disclosure

Demon Lord Knowledge determines which parts of the world and game rules can be understood:
- E and below: innate awareness that an evil god manufactured the three-faction war; the god's larger purpose and the other factions' history remain hidden.
- D: the prior, ordinary state of the world, the first evidence that attributes can grow, the detailed requirements for Human, Oni, Demonic, Elf, Dwarf, Slime, Beast, and Fairy race selection, and permission to learn about Vassal field-intelligence expeditions.
- C: the divine test, the distinction between attribute investment and class rank, the exact XP threshold for the next Demon Lord level, and the detailed requirements for Vampiric, Dragon, and Fallen Angel race selection.
- B: the god's intended culling of roughly half the world's population and the distinction between class rank and overall combat rank.
- A: the three factions' different responses to the test.
- S: the erased memories of ORDER/Neutral and the human origin of Demon Lords.

The level-3 race-selection screen is visible at every Knowledge rank. All eleven race choices are listed and may be previewed, but the engine checks their true eligibility regardless of Knowledge. Before the relevant disclosure rank, an ineligible selection shows only the generic message that the Demon Lord does not meet the requirements; the player cannot accept it. D Knowledge reveals requirements for the eight standard races, while C Knowledge reveals the three advanced-race requirements. The level-up screen always shows kill requirements and progress; the exact next-level XP threshold is shown at C Knowledge or higher. Dungeon optimization doctrine is not unlocked by Knowledge; strategy such as trap density, minion count, loot bait, or killing/allowing intruders must be learned through observation and experimentation.

### Canonical Human and Demon Lord creature data

Humans and Demon Lords use canonical base-character entries in `data/monster_catalogue.js`, alongside ordinary creature definitions. These entries are marked as non-summonable base character templates and are excluded from ordinary creature evolution generation.

- Human base profile: 100 HP, 8 damage, speed 25, range 1, size 1, and **50 base kill XP**.
- Demon Lord base profile: 100 HP, size 1, and **3,000 base kill XP**. The eleven selectable Demon Lord races each have their own creature-profile entry, including species, size, speed, elemental affinity, baseline resources, and racial stat effects.
- New games, race selection, save loading, Human adventurer generation, and kill-XP calculations read those definitions rather than keeping separate copies of the base values.
- Individual Human creature forms such as Scouts and Footmen continue to use their own catalogue `baseXP` values. Generic Human adventurers use the Human base profile's 50 XP.
- Kill XP continues to use the existing formula: (base XP + the defeated creature's accumulated XP) × 10% × rank multiplier. Personal Demon Lord kills of another Demon Lord retain the existing 10× player reward multiplier.

### Demon Lord resource growth

Every new Demon Lord begins with 100 maximum HP. Body rank increases maximum HP and maximum stamina; Magic rank increases maximum mana. These pools are recalculated immediately when the relevant stat is ranked up. A cap increase also increases the current pool by the same amount, preserving the character's absolute missing-resource amount rather than granting a full heal. Racial stat bonuses are included in the calculations after a race is selected. Legacy saves are normalized to the 100-HP base and their current HP, stamina, and mana percentages are preserved while their maxima are recalculated from current ranks.

### Demon Lord race progression

Race selection becomes available at level 3 and can be accepted only once. Changing the preview dropdown does not change the saved race; a separate acceptance action commits the choice, and only an eligible choice can be accepted.

The race requirements are:
- Human: no additional requirement.
- Oni: Body C or higher; grants +1 Body rank.
- Demonic: Magic C or higher; grants +1 Magic rank.
- Elf: Knowledge C or higher; grants +1 Knowledge rank.
- Dwarf: Alchemy C or higher; grants +1 Alchemy rank.
- Slime: summon 250 individual Slime-family creatures.
- Beast: summon 50 individual Beast-family creatures.
- Fairy: summon 50 individual Fairy-family creatures.
- Vampiric: remain on dungeon tiles whose calculated effective light level is 4 or lower for 90 consecutive world turns (30 days).
- Dragon: Body C or higher, Magic C or higher, 20 personally killed adventurers, and at least 5 of those kills C-rank or higher.
- Fallen Angel: Magic B or higher, Knowledge B or higher, and personally execute an ally who immediately before death had Trust of at least 70 or Bond of at least 50.

Summon counters track individual creatures added by a summon, not summon actions or surviving units; evolution, dismissal, and death do not reduce the lifetime count. Personal Dragon kills require a direct Demon Lord killing blow or execution. Party/vassal kills, environmental deaths, and an ally merely being downed before later bleeding out do not count. The C-rank requirement is included within the total of 20.

The eight starter creature families are unified with the race catalogue: Slime is Slime; Wolf, Bat, Rat, and Kobold are Beast; Goblin is Fairy; Orc is Oni; and Dark Elf is Elf. Their family/race identity is used for catalogue classification and lifetime summon counters, while their original species-specific speed/stamina/mana multipliers remain intact. They retain universal summon access (these family assignments do not themselves impose a Demon Lord race lock) and use the same generated three-stage evolution, personality, and skill-pool pipeline as the other catalogue creatures.

Racial stat effects are derived from base stat ranks and current conditions, not written permanently into the saved base ranks:
- Vampiric: Body and Magic +1 in light level 4 or lower; both −1 above 4.
- Dragon: Body and Magic +1 when neither Drenched nor Frostbitten; both −1 while either condition is present.
- Fallen Angel: Magic and Knowledge +1 at light level 3 or higher; both −1 at light level 2 or lower.
- Oni, Demonic, Elf, and Dwarf receive their listed single-stat +1 racial bonus without an environmental condition. Human, Slime, Beast, and Fairy have no racial stat-rank modifier.

Demon Lords alone can have SS attribute ranks. Normal investment ends at S; the racial modifier can raise the affected stat from S to SS, and multiple stats may be SS at once. SS uses a 5.2× stat-rank multiplier. Racial conditions do not add another elemental damage weakness or multiplier; the existing elemental matchup system remains authoritative.

Adventurer Knowledge is a separate, non-lore track. It reveals personal growth/attribute concepts, combat-rank interpretation, field observation practices, and more advanced report verification. It improves the confidence of country/guild intelligence operations. Adventurers never receive Demon Lord/world-lord origin lore from their Knowledge stat.

### Demon Lord Vassal intelligence and prisoner interrogation

Demon Lord Vassal field missions use three methods: **Scouting**, **Infiltration**, and **Informant**. "Spy" and "Investigation" are names for the existing Scouting method, not separate operations. Valid target types are countries, dungeons, guilds, parties, and the wider world. Vassal field-intelligence awareness is unlocked by either D-rank Demon Lord Knowledge or Demon Lord level 3, whichever comes first. A dispatched Vassal must still be loyal, level 10+, properly equipped, and supplied with two rations per mission day; these operational-readiness conditions are separate from feature discovery. Mission duration and AP/Zenny costs use the existing operation rules.

Rival Demon Lords use the same operation pipeline as the player. Their strategic AI selects an eligible Vassal, method, target, duration, AP budget, and logistics. It prefers targets with no dossier or stale information and uses the assigned Playstyle/personality action weighting. If rations are short and Zenny is available, the AI buys the missing rations using the existing five-Zenny-per-ration route. Cohort processing advances the rival's global turn, completes due operations, returns the Vassal, and saves the report before the unified record is written. Shared-world targets are passed as compact snapshots; the entire world registry is not copied into each Demon Lord save.

Vassal field-report depth is a Knowledge-rank contest. Rank indices are F=0, E=1, D=2, C=3, B=4, A=5, and S=6. The field observer rank is the rounded average of the Vassal's and Demon Lord's Knowledge ranks. Subtract target Knowledge to obtain the advantage. Report depth is `clamp(1 + advantage + floor(durationDays / 5), 1, 5`; higher Vassal or Demon Lord Knowledge increases the report depth, while higher target Knowledge suppresses it. Confidence uses the same advantage: `clamp(50 + advantage × 7 + floor(durationDays / 2), 20, 95)`. Country Knowledge is represented by its government head; party Knowledge by the average of its members; guild Knowledge by the average of affiliated members; dungeon Knowledge by recorded owner/target metadata; and world Knowledge by the average of available government heads. Facts are released only when their required report depth is reached.

The Demon Lord can interrogate each held prisoner once. Interrogation costs 20% of maximum per-turn AP (minimum 1), creates a persistent report and prisoner dossier, and does not break Will or change custody/status. Its depth compares the Demon Lord's Knowledge directly against the prisoner's Knowledge using the same rank indices: `clamp(1 + Demon Lord advantage, 1, 5)`; confidence is `clamp(50 + advantage × 7, 20, 95)`. Prisoners, interrogation flags, reports, and dossiers persist through rival simulation save/load.

Combat observation adds only the directly encountered adversary roles or monster types to the appropriate side's codex. This does not reveal unobserved species, full stat sheets, hidden abilities, or automatic kill strategies. shareDemonLordKnowledge(state, loreId, {countryId}) can send a known Demon Lord lore entry to a human country as a low-confidence, unverified claim; it is intentionally not treated as proven truth.

### Intelligence agreements and intelligence market

The Diplomacy screen's selected country is the counterparty. A one-off transaction separately selects the target whose information is being traded: a known country/ruler or a known adventurer party. The engine only offers a quote when the seller already has a dossier or report for that target. It transfers only those existing reports and facts; it does not generate details or reveal unobserved information.

An **Intelligence Sharing Agreement** is free and bilateral. Both directional ruler-to-Demon-Lord Bond scores must be at least 60 (the existing Close or Soul Bound tiers); a lower score in either direction causes deterministic rejection. A successful agreement shares reports acquired after its start, for 90 in-game days. It does not backfill earlier discoveries and does not auto-renew. Renewing creates a new treaty record after the old one expires.

An **Intelligence Supplier Agreement** is one-way. The designated supplier's newly recorded reports are delivered to the buyer while the contract is active and paid through. The contract lasts 90 in-game days. Its weekly prepaid fee is locked at activation and uses the supplier's Knowledge rank: 10 + 10 × rank index, with F=0 through S=6. The first period is paid when the agreement is accepted; further invoices are due every seven days. The final partial period is prorated by covered days and rounded up. An invoice the buyer cannot pay ends the agreement with status `payment_defaulted`, with no debt and no subsequent delivery. Terminating the treaty stops delivery immediately.

Player balances use `inventory.gold`, `inventory.silver`, and `inventory.copper`. A country's `intelTreasury` is its gold/Zenny account, and `intelSilver` / `intelCopper` are separate accounts initialized to zero. No conversion between denominations occurs.

One-off trade uses a one-day quote followed by an explicit confirmation. Confirmation revalidates the seller's Knowledge, dossier signature, price breakdown, report IDs, target, counterparty, and buyer funds. A changed source dossier or expired quote requires a new quote; a buyer cannot pay again for a bundle it already holds at the same or better quality. Completed transaction records keep buyer, seller, target, currency, amount, source report references, copied report references, and dossier provenance.

All prices are deterministic and centralized in `INTELLIGENCE_MARKET_PRICING`. The one-off base is 20 units of the selected coin. The amount multiplies by:
- `1 + 0.25 × supplier Knowledge rank index` (F=0 through S=6);
- `1 + 0.20 × dossier level`;
- `0.50 + average report/fact confidence / 100`;
- `1 + 0.025 × dossier fact count`; and
- a target multiplier. Parties receive premiums for renown and absolute infamy (each scales per 1,000 and is individually capped); countries receive a premium proportional to the absolute distance of the ruler's morality from 50. Final prices are rounded up to a whole coin unit. The quote exposes each multiplier and the target-profile inputs.

Copies retain a canonical original-report ID, immediate source report ID, original source owner, acquiring owner, acquisition day, contract/transaction ID, and a per-recipient delivery ledger. A recipient's copy is not reissued to its original source, and the same canonical report is not duplicated for one recipient. Dossier merges deduplicate facts and preserve the highest existing level/confidence and newest update turn. The source owner remains authoritative.

### Implementation boundary

The event/report store, timed Vassal and adventurer operations, automated rival Vassal operation selection and completion, prisoner interrogation, country/guild treasury debits, the real exploration-raid entry, Knowledge-gated disclosure, intelligence-sharing and supplier agreements, and target-specific one-off intelligence trading are implemented. The future world-event calendar, full guild lifecycle, and mature counterintelligence/misinformation systems remain future integrations. Hidden event signals can be registered now, but no periodic world-magic event is scheduled by this implementation.


### Additional report and guild-exploration details

- A guild can fund both the timed guest scouting operation and a real dungeon combat raid through startGuildGuestExplorationRaid. The latter uses the same ORDER objective and raid engine but debits guild treasury rather than country intelligence funds. Returning surviving parties publish the resulting observations to the home country and their registered guild.
- Dungeon reports list only features supported by recorded observations: rooms on visited tiles, traps actually attempted or detected, monsters present on explored tiles or otherwise identified, and loot/secret rooms that were found. A hidden room is not reported merely because its coordinates exist in the dungeon data.
- Vassal field-report depth uses the average of Vassal and Demon Lord Knowledge against the target's Knowledge rank. Interrogation uses Demon Lord Knowledge directly against the captive's rank. Human country and guild report depth is influenced by the party's average Knowledge.
- Hidden world-event signals track discovery separately for the Demon Lord and each ORDER country. One faction finding a clue does not automatically reveal it to another. Future human AI can read only its own reports using getOrderIntelligenceDashboard(state, countryId); the Demon Lord UI uses getIntelligenceDashboard(state).
- Intelligence ownership tags on event-feed entries prevent ORDER-only departures and report returns from appearing in the Demon Lord's event history.


## Rival Demon Lord race generation and unified database

The 4,999 rival Demon Lords are assigned exact race quotas using Hamilton's largest-remainder apportionment. The guaranteed counts are Human 250, Oni 750, Demonic 749, Elf 700, Dwarf 700, Slime 450, Beast 500, Fairy 500, Vampiric 300, Dragon 50, and Fallen Angel 50. A deterministic seed-based ordering assigns those fixed slots to territories; no individual Lord makes a random race roll. The one-Lord Oni/Demonic rounding tie is resolved in canonical race-list order.

Each rival receives a guaranteed eventual race assignment at world generation, but begins with the generic unselected Demon Lord profile. The assigned race is stored separately and does not grant its race-specific attributes, elemental affinity, or race-gated features until the Lord reaches level 3. At level 3 the canonical demon_lord_<race> definition is activated automatically. The existing national leadership generator supplies the leader personality. One of ten strategic Playstyles is assigned independently.

There is one unified Demon Lord database. Each Lord is one record in the existing IndexedDB object store under a shared database namespace. Cohorts A, B, and C are scheduling assignments and ID lists in the lightweight world index; they are not separate save files or separate databases. The scheduler loads only the IDs assigned to the cohort due for processing, then writes those records back to the unified database. Manual saves and autosaves copy the unified record namespace to a save-specific namespace. A compatibility migration reads the earlier three-file cohort layout and consolidates it into the unified database when an older save is loaded.

The three main cohorts are each split into three sub-cohorts. The global player-turn schedule is A1, A2, A3, B1, B2, B3, C1, C2, C3, then repeats. A given Lord therefore receives one aggregated strategic pass every nine global turns. The nine-turn AP budget is aggregated into one strategic pass rather than simulating nine separate turns. Maximum AP is 100 × (level + additional territories), with the starting territory contributing zero additional territories. When a Lord gains a level or territory during the pass, the remaining AP budget is adjusted using the estimated remaining fraction of the nine-turn window. The same adjustment applies when maximum AP decreases. Unused budget is discarded at the end of the pass.

Rival Lords' summoned creature stacks retain XP, level progression, evolution stage, and compact selected skill IDs in the unified record. They automatically evolve at the existing creature milestones (levels 30, 60, and 100) while running in the world simulation. Full skill definitions, passive effects, playstyle, and personalities are deferred. When a world-raid operation is ready to resolve, the parent loads only the involved Lord records from the unified database, hydrates the actual evolved-form unit profiles, and supplies the real roster to the autoresolver. Combat results are copied back into the Lord's engine state, which is then returned to deferred form before persistence; the world scheduler keeps only a lightweight roster. Rival-owned dungeon sites also use their owner's hydrated defending roster instead of a generic rank-based garrison. The current code preserves chosen skill IDs between raids so hydration does not reroll skills each time. The separate Veterancy system supplies career records and eligible Veteran active-skill upgrades when unit profiles hydrate.

The reusable cohort processor is wired to real rival engine states. Its concrete actions include legal dungeon room and wall construction, traps, creature summoning, approved special conditions, dungeon floors, floor lighting, weapon/armor crafting and equipment, Zenny production, Vassal intelligence dispatch, and prisoner interrogation; every charged action uses the same engine methods and AP costs as the player. The ten Playstyles weight these legal actions toward their preferred strategies without excluding alternatives. Rival intelligence missions select from compact shared-world target snapshots, persist the target dossier needed for the report, advance to due time within the nine-turn cohort window, and return Vassals before the record is saved. Integrated autonomous intelligence actions now include neighbor-scoped one-off intelligence buying/selling and proposals for the existing Intelligence Sharing and Intelligence Supplier Agreements. Rival actions use the acting Lord's own relationship identity, playstyle/personality weights, acquired dossier ownership, and neighbor country wallets. Rival simulations receive compact neighbor-only shared context in both page and Worker execution; country-side balances/reports/market changes are reconciled into canonical world state once, while each Lord's own relationships, treaties, purchases, sales, and dossiers remain in that Lord's unified record. These actions reuse the existing market and diplomacy functions rather than creating a second system. Future integrations include Vassal acquisition/challenges, broader non-intelligence diplomacy, territorial expansion, and War Update mechanics such as conquest/absorption.



### Rival intelligence market and diplomatic AI
### Canonical contract ownership and per-Lord diplomacy processing

- The Diplomacy UI's authoritative state is `state.dungeonState.world.diplomacy`. Rival-created Intelligence Sharing/Supplier treaties, proposals, accepted/rejected outcomes, country treaty IDs, and history are merged into this store by stable record ID; this is not a parallel per-Lord copy.
- Each rival treaty/proposal/history record includes its acting Demon Lord ID. Existing player records without an owner marker continue to be treated as player-owned.
- Rival simulations hydrate shared contracts from the canonical world for decision-making, but preserve only that Lord's own directed Trust/Bond values, fear relations, diplomacy day cursor and resolution sequence in the Lord's existing save. Shared contract arrays and the global country/leader/intelligence/market registry are stripped before per-Lord serialization.
- Daily supplier billing, treaty expiry, daily relationship effects and proposal expiry are actor-scoped. A cohort cannot process another Lord's or the player's contracts. Country AI proposal cooldowns are tracked by actor ID.
- Worker and page-thread results reconcile country balances, purchased/sold dossiers and reports, transactions, changed delivery-ledger entries, country treaty references, treaty/proposal/history upserts into the shared world exactly once. Existing records are upserted rather than replacing arrays from stale cohort snapshots.


- Rival Demon Lords can consider buying or selling dossiers about countries/rulers or adventurer parties from/to their actual neighboring country contacts. Candidates require an existing seller-owned dossier/report bundle, buyer information improvement, supported denomination, and sufficient funds. The AI uses the existing one-off quote and completion functions, so price calculation, stale quote validation, expiry, funds, duplicate-bundle rejection, and report/fact provenance are the same as the player market.
- Rival Demon Lords can propose the existing Intelligence Sharing and Intelligence Supplier Agreements. Sharing requires both directed Bond scores to be at least 60 and follows the existing diplomacy acceptance path. Supplier agreements use the existing one-way supplier direction, Knowledge-based weekly rate, selected coin denomination, first-period prepayment, weekly billing, final partial period, 90-day expiry, and payment-default termination.
- Intel Broker strongly favors these intelligence actions. Other playstyles may choose them with lower weights; leadership diplomacy, greed, pragmatism, caution, deceitfulness, and actual rival-to-neighbor trust/Bond affect the decision. Active or pending agreements and per-contact cooldowns prevent repeated duplicate proposals.
- Rival simulations receive only compact neighbor-scoped country/leader/wallet/intelligence context. Their private relationships, agreements, reports, dossiers, and transaction history are saved with each Lord. Country-side money, report copies, dossiers, transactions, and delivery changes are merged into canonical world state using deterministic exactly-once deltas; the full shared world registry/market is not serialized into each Lord save.
- A separate personal-combat strategic action is not used. Actual battle presence is resolved from the roster. For home defense, the Lord is included unless his own member ID appears on an active travelling expedition; the home garrison and non-travelling Vassals remain defenders. The same Lord is not duplicated in a home roster if he actually travelled.
- The strategic summon action remains base-form-only. Evolved creature forms are progression results, not a recruitable catalogue option.

## Shared tactical damage, defense, and creature anatomy

### Attack power and effect scaling

All tactical combatants use shared hit, formation, defensive reaction, armor, resistance, status, injury, durability, and HP resolution. The Demon Lord has no free basic attack: the player chooses from unlocked active skills and spells. Enemy adventurers, allied units, Vassals, and creatures use the same physical/magical calculation helpers for their applicable attacks.

- Humanoid natural/base damage is 1. The canonical Human template is the source of Adventurer body data. The Demon Lord template and each Demon Lord race template use base damage 5.
- A physical action calculates round((baseDamage + flatWeaponDamage) × PowerScaling × skillCoefficient). An ordinary physical action has coefficient 1; a 120% skill has coefficient 1.2. Round once at the pre-defense attack-power boundary, then apply the remaining combat checks and modifiers.
- Weapon rating is flat damage: effective rating / 100. A weapon rated 1,000 contributes 10 damage. It is not a damage multiplier. Catalogue ratings already encode their weapon progression; do not apply an additional weapon rank multiplier.
- A spell calculates round(baseSpellDamage × MagicScaling × StaffMultiplier). StaffMultiplier is 1 + effectiveStaffRating / 10000; a 1,000-rated staff therefore adds 10%. Healing uses the same base-healing × Magic × staff calculation.
- Magical buffs, debuffs, and control effects scale their base duration using the skill's duration stat (Mana by default for magical effects), then the applicable staff bonus. Non-magical utility effects can choose Knowledge or another declared utility stat for duration scaling and do not receive weapon/staff or damage multipliers.
- Class/role does not add a separate base-damage number. A Healer's weapon damage comes from the shared physical formula and the item equipped.
- Physical attacks are reduced by physical resistance; spells/control/debuff attacks are reduced by magical resistance. These resistances are read by the shared incoming-damage calculation.
- World/autoresolve is an aggregate single-roll model rather than a tactical turn simulation, but its attack-power inputs now use the same flat-weapon and Magic/Power/staff semantics. Tactical and world outcomes must still be validated separately.

### Injury, block, armor, and stealth

- Arm and hand damage accumulates by side. Each left/right arm-plus-hand pair contributes up to a 50% physical weapon-output penalty. The two sides combine to a maximum 100% penalty.
- Leg and foot damage accumulates by side. Each left/right leg-plus-foot pair contributes up to a 50% movement/evasion penalty. Both sides combine to a maximum 100% penalty.
- The block score includes the defender's weapon block value, physical block rating for physical attacks or magical block rating for magical attacks, shield bonuses, fortified/status bonuses, and the random roll. Speed and evasion are only dodge/evasion inputs and never contribute to the block score. If no explicit block rating exists, it defaults to zero.
- The final attack-power-versus-armor comparison remains after the earlier defensive reactions. Armor takes durability damage and the surviving hit is applied through the shared incoming-damage path.
- Ambush stance is consumed when attacking. Magical skill stealth and racial invisibility are not automatically revealed by attacking; they persist until detected through normal detection rules.

### Creature anatomy, natural attacks, and health-pool balance

- Every root race summon has explicit `isHumanoid` and `canUseWeapons` fields. Generated evolution forms inherit these fields. Humanoids retain 1 natural/base damage; Demon Lords retain 5. The canonical Human base-character body has **45 base HP**. The Demon Lord and all 11 Demon Lord race profiles retain **100 base HP**.
- The universal Slime retains 1 natural damage. The universal Wolf's authored natural damage is **7**. Other non-humanoid species retain their catalogue-authored natural damage; it is not reduced to satisfy a fixed aggregate stack-damage cap. Existing evolution damage progression is unchanged.
- Every universal creature and all 140 race-summon roots receive per-individual HP calibration. The same-rank incoming attack reference uses the median available weapon/staff ratings for the rank, Human base damage 1, the shared 1.5 physical skill coefficient and a 40-base spell. It applies the actual physical formula (flat weapon rating / 100, Power scaling and skill coefficient) and magical formula (Magic scaling and staff multiplier), then the target's physical/magical resistances. Rank-specific stat profiles are honored: S-rank roots use Magic/Mana at S and Power/Body/Knowledge at A.
- The stronger mitigated standard physical/magical lane is multiplied by a 3.5-hit budget, a bounded size factor `0.85 + min(0.65, size × 0.065)`, and a bounded defense factor `1 + min(0.20, defense / 600)`. S-rank Dragons and Golems receive a further 1.35 elite-health factor. This ensures large, strong S-rank Dragons/Golems are the largest base-health profiles, while ordinary same-rank attacks require several hits rather than one or 100.
- HP is per individual. A stack's total/base maximum HP is per-individual HP multiplied by its actual living member count; maximum legal stack size is not applied again to per-individual HP. Generated evolutions retain the existing HP multipliers (1.35 / 1.8 / 2.4).
- Saved creature stacks adopt current catalogue HP during normal hydration while preserving each member's health percentage and current individual HP allocation. Injuries, Veterancy, evolution, equipment, and save format remain intact; no save migration or version bump is used.
- Named Vassals use race baselines derived from the calibrated, rank-normalized creature-family HP pools, normalized against the Human 45-HP anchor. Their own size, authored natural damage, and Tank role add bounded durability factors; existing Vassal level/rank growth remains unchanged. The old 1,000,000-HP Slime Vassal override is removed. Normal save hydration refreshes Vassal max HP while preserving current health percentage.
- Non-humanoid creatures cannot equip ordinary humanoid weapons or staffs. Existing saved equipment that violates this anatomy rule is removed during profile hydration; saves are not migrated or version-bumped.
- Martial Gauntlet is a supported weapon type with entries for every existing material/rank pair. Class skill profiles provide preferred weapon types; generated and hydrated Adventurers equip a suitable item in their preferred order. Specialization refreshes the weapon preference and loadout.
- Adventurers use the canonical Human template for base HP (45), size, speed, range, and damage. Ordinary field Adventurers remain F-stat-profiled until their level-50 specialization. Specialization applies the new class-rank stat profile while preserving allocated stat points. S-rank profiles begin with two class-focus S attributes and the remaining attributes at A; the focus is Body/Power for physical classes, Magic/Mana for Mage, Magic/Knowledge for Healer, and Knowledge/Mana for Support.
- Generated default world dungeon garrisons use the canonical Human base body (45 HP and base damage 1) and assign Tank/role-preferred weapons. Role no longer supplies a separate garrison base-damage value.

## Rival Demon Lord world-battle progression and persistence

- The strategic world resolver uses the actual roster members assigned to each battle. It evaluates each unit, Vassal, Demon Lord, and named Adventurer as an individual combatant using that member's own stat ranks, stat investment/progress, level/rank, current health/count/size, equipment, damage/spell inputs, defence/resistances, skills, injuries, and Veterancy. It does not average party stats or substitute the owning Demon Lord's stats for the member's stats.
- `unitKey` remains the canonical creature catalogue identifier. It selects the member's current creature form/profile and abilities; it is not a second stat record. The actual member's saved combat stats and investments remain attached to that member.
- Owner identity is carried as transient world-battle context. When a Demon Lord is absent, only that Lord's own surviving units and Vassals can earn the passive share from their credited kills: 2% of normal victim kill XP on that Lord's own territory, otherwise 1%. The share is awarded to that exact Lord's persistent simulation record. It does not create a second Veterancy event, does not pay unrelated Adventurers or another Lord's roster, and is suppressed when the owning Lord participates in the battle.
- Battle-awarded XP, level, SP, stat investment/progress, current creature catalogue identity/profile fields, skill unlocks where applicable, and Veterancy state are copied back through the engine's shared world-battle progression helper. Vassal character records, their roster proxies, and attached stacks remain synchronized.
- Creature stack evolution is deferred during strategic battle XP application. On the owning rival's next normal simulation turn, the saved level and current `unitKey` are used by the existing creature-evolution/catalogue hydration path to advance an eligible creature to its appropriate form and load that form's abilities. Evolution does not re-award the battle's XP, SP, or Veterancy. Vassal characters and named Human Adventurers continue through their existing shared character progression routes.
- World autoresolve remains a lightweight strategic single-roll calculation. It does not execute individual tactical active/passive skills, tactical turns, healing, buffs, debuffs, or control effects. Existing saves remain compatible; no save-schema or version migration is introduced.

## Divine and human warfare — live campaign integration

- War records are the authoritative source for active participants, grace turns, outside protection, AP suppression, coalition membership, party slots, truces, cooldowns, captured territory, offers, and final settlement. The existing world save stores these fields additively; there is no save-schema or IndexedDB version migration.
- Every active war side can deploy up to ten outgoing parties concurrently. Each party has an uncapped troop roster under the applicable war rules. Ordinary, non-war Demon Lord expeditions retain their three-party cap. Rival Demon Lord ordinary raid assignments remain partitioned into three groups; the separate `warPartyMemberIds` record partitions eligible Vassal-led groups across ten war slots without changing ordinary raids.
- Rival Demon Lord divine wars now run an autonomous campaign dispatcher. It selects holdings of the opposing Demon Lord or eligible settlements of the opposing human country, creates war-tagged expeditions, records the correct war side, and reuses the existing rival raid operation/autoresolve pipeline. Returned slots can be reused; an active ordinary raid is not silently duplicated into a war slot.
- Player expedition redirection can assign an existing player party to an active war slot or remove it from that slot. The world expedition panel shows the matching ten-party war quota when the selected target belongs to the active war, and continues to show the three-party ordinary quota otherwise.
- A completed war battle is settled through the canonical `WarManagement.resolveTerritoryCoreDestruction` and `resolveDemonLordDefeat` helpers. A non-final core action removes only that territory's garrison; final-core or all-territory elimination destroys the defeated Lord and their remaining units. A human liberation transfers country sovereignty and returns alignment to neutral; Demon Lord occupation updates alignment and Demon Lord territory ownership without conflating those records.
- A direct Demon Lord/Vassal kill transfers all holdings to the victor. Surviving garrison units are inherited only for an explicit valid divided outcome with the level-five unlock and a separate living Vassal overseeing the new group while the main group remains staffed. Missing or invalid instructions resolve as absorption. Full core/territory elimination and absorption always destroy the defeated Lord's surviving forces.
- When a human country is the defender in a Demon Lord divine war, its scheduler mobilizes eligible national parties against the opposing Lord's holdings, applies the established participation/refusal/conscription rules, and records them on the defender side of the same ten-party limit.
- When the player is the victor in a direct Demon Lord kill, the operation pauses for a persisted conquest decision. The War Management panel always offers Absorb and exposes Keep Divided only when the player is level 5+ and a separate living available Vassal can supervise while the main group remains staffed. The pending battle outcome and choice survive ordinary world/engine save reload.
- The defeated Lord's leader character is excluded from the inherited garrison set. Only surviving Vassals and troop units on eligible divided holdings can transfer.
- Urban-assault defender garrison losses are returned with the completed tactical battle and passed into settlement casualty accounting. Destroy/occupy/leave all apply those battle losses exactly once; the destroy percentage is calculated against the remaining settlement population.

- Divine wars settle immediately when either Demon Lord participant is eliminated; the bilateral truce is granted only if both Lords survive. Human-human wars become eligible for peace after 90 days but are not automatically settled: the AI makes proposals, uses strategic strength/casualties, leadership preferences, territorial crisis, and urgent third-party threats to evaluate peace, and the recipient must accept before concessions or border settlement are applied.
- Successful urban assaults apply battle-provided civilian casualties once for destroy, occupy, or leave outcomes. The additional destroy percentage is applied only after those casualties and is capped by the settlement and country populations. The urban-claim helper does not award duplicate flat AP; nominal AP continues to come from the existing territory formula.
- Tactical attacker and defender roster write-back, character-death persistence, XP/SP progression, and Veterancy continue through the engine's shared canonical path. War accounting does not replace or duplicate those records.

## Betrayal and abandonment party departures

At the next safe ten-day party reorganization review, a named Adventurer directly recorded as the victim of a current party member's betrayal or abandonment leaves deterministically. The scheduler looks for an eligible accepting party using the existing availability, roster, capacity, appeal, and border rules. The acceptance floor allows a destination whose adjusted appeal is up to eight points below the member's source-party appeal; failing that floor never cancels the departure.

When no party accepts, the departing Adventurer becomes the leader of a new two-member party with a fresh level-one canonical Adventurer recruited from their own country's reserve population. The old party is not replenished. When the original source had exactly two members, its sole survivor goes through the same process independently: it may join a distinct accepting party or lead its own new two-member party. Neither former member may join the other's new party during that review. When the source had three or more members, its other two or more members remain together.

A source party emptied by the two-member resolution is removed from the persistent party registry and country party list. If a mover cannot be accepted and no reserve companion exists, that mover remains active and unassigned. A new companion reduces country/global reserve counts and raises active counts by one without changing current or global total population. Foreign party acceptance still needs reciprocal friendly/cooperative/allied relations and explicit destination permission. All changes are additive to existing records; saves and IndexedDB schema versions are unchanged.
