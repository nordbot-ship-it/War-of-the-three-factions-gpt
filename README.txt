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

Saves remain stored locally in IndexedDB as a safety cache. The game also supports one shared, login-free cloud save across devices through Supabase. Every manual save and the existing autosave cycle publishes a complete world snapshot, including Adventurer profile chunks and rival Demon Lord records. The cloud retains the latest three snapshots for recovery, while local saves remain available offline.

To activate cloud saves, create a Supabase project, run `supabase/migrations/20261227000100_shared_single_player_cloud_saves.sql` in its SQL Editor, then set the project URL and public publishable key in `cloud-save-config.js`. Do not put a Supabase secret/service-role key in the browser configuration. There is no login: this is one global save, so anyone who can access the public game can potentially read or replace it.
