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

## Combat prototype limits
The combat screen is a test harness, not the finished combat system. It uses a fixed three-enemy encounter and simplified damage resolution. It is not yet connected to world-map raids, dungeon navigation, combat movement, the full four-action battle menu, skills, equipment, capture, or the final combat balance rules.

## Safety and persistence
The deterministic engine validates and applies game-state changes. The browser prototype makes no network calls. Save slots use localStorage on the current browser/device; they do not sync across devices.

## Known unfinished systems
- Full dungeon pathfinding, blocking rooms, stairs, and multi-floor editing.
- DP/capacity balancing and Dungeon Master condition approval.
- Race-specific vassal ceremonies, subject units, and prisoner management.
- Complete leveling requirements, skills, spells, equipment, and class/race systems.
- Invading-party objective AI is implemented in the combat prototype: Dungeon Clear (default), Grinding, Vengeance, Looting, Exploration, Questing, and Dungeon Snipe. Objectives influence navigation, target selection, retreat thresholds, trap risk, loot priorities, and party splitting.
- Objective AI is currently exercised in the combat prototype and automated Node tests; it is not yet connected to world-map raid generation or long-running faction simulation.
- Remaining combat AI work includes deeper role coordination, complete floor-to-floor exploration, full quest/staircase transitions, trap variety, and integration with world simulation.
- World map, factions other than Chaos, AI players, and long-running world simulation.

## Class Playstyle and Raid Leadership

Class playstyles are structured AI preference profiles using a 0–100 scale (50 is neutral). Missing values default to 50. They describe tendencies rather than guaranteed actions. Skill-specific preference tags are intentionally deferred until the skill catalogue is designed.

Individual profiles cover formation, movement, action selection, target selection, survival, teamwork, stealth, ambush, enemy-formation disruption, prisoner protection without capture, prisoner rescue, objective priority, and reinforcement preference.

Raid leaders have a separate leadership profile. While the leader is alive, aggressiveness, caution, tactical intelligence, recklessness, and formation adaptation influence party doctrine and party-wide retreat pressure. The leader's doctrine considers the raid objective and party composition when choosing a formation. Individual members may disobey raid formation/tactical orders according to their directional Trust and Bond toward the leader and the strength of their own conflicting preferences. Such disobedience can be harmful to allies. This raid-party obedience rule does not override standing orders for ordinary independent monster stacks.

Monster stacks retain independent engagement checks. A raid party uses one group engagement check: once any active, non-retreating member can engage, the active, non-retreating party members are treated as engaged together. This shared party state is separate from monster-stack engagement.

The engine now exposes the normalized playstyle, party-doctrine, raid-order-compliance, and group-engagement helpers. The full class catalogue and deeper use of individual preferences in tactical movement/target/action selection remain follow-on integration work. World-map raid simulation is still not connected to the dungeon combat prototype.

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
