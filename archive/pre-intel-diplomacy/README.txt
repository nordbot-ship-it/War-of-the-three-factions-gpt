War of the Three Factions — Local Systems Prototype

Open dev.html in a modern browser. Keep engine.js in the same folder.

The prototype includes the existing systems screens and a controlled test-combat interface. In Combat, select an invading-party objective before starting a battle:
- Dungeon Clear (default)
- Grinding
- Vengeance
- Looting
- Exploration
- Questing (choose a target and action)
- Dungeon Snipe (unlocked only after a failed Vengeance raid)

Invader objectives control navigation, target priorities, retreat decisions, trap exposure, chest collection, and party splitting. The automated Node test suite runs individual objective simulations, including full-floor exploration, chest collection, trap resolution, and Dungeon Snipe behavior.

This remains a combat prototype. Objective AI is not yet connected to world-map raid generation, long-running faction simulation, or full floor-to-floor dungeon navigation.

Saves are stored locally in this browser. The browser prototype does not sync saves across devices.
