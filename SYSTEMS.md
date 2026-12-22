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
