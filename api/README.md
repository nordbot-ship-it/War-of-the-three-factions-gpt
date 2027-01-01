# Dungeon Master agent endpoint

The browser sends battle dialogue and a full battle-context snapshot to `POST /api/dungeon-master`. This endpoint is a Vercel Node serverless function; provider credentials remain server-side.

## Deployment configuration

Deploy this repository to Vercel (or a compatible Node serverless host that supports the Vercel request/response function interface) and configure:

- `GROQ_API_KEY` — required, private provider API key.
- `GROQ_MODEL` — optional model name supported by the connected Groq account.
- `AI_BASE_URL` — optional OpenAI-compatible API base URL; defaults to Groq.
- `AI_API_KEY` and `AI_MODEL` — optional generic equivalents if using another OpenAI-compatible provider.

Do not put provider keys in `dev.html`, client JavaScript, or committed files.

GitHub Pages alone cannot execute this server-side endpoint. When the frontend is served from a different origin, configure a same-origin proxy or update the frontend endpoint and add the appropriate CORS policy.

## Safety boundary

The model returns character dialogue, a declared goal, and (when appropriate) a proposed action. The browser passes the proposal and the exact list of characters who could hear the utterance to the game engine. The engine rejects unknown action types, wrong-side or inactive targets, inaudible targets, invalid movement orders, invalid destinations, and invalid healer/target combinations.

Validated ally orders and enemy flee/fear/taunt/surrender actions are applied by the engine. Surrender disarms and captures the target. Accepted trade, vassalage, and duel proposals are recorded as pending negotiations; their actual inventory, vassal, and duel mechanics still require their dedicated systems. No model response can directly mutate game state without passing the engine validator.


## Separate world director endpoint

The world/story director uses the separate serverless function at `POST /api/world-director`. It does not change the request/response contract of `POST /api/dungeon-master`, which remains dedicated to tactical battle dialogue.

Configure `WORLD_DIRECTOR_API_KEY` (preferred), or reuse `GROQ_API_KEY` / `AI_API_KEY`. `WORLD_DIRECTOR_MODEL` optionally overrides `GROQ_MODEL` / `AI_MODEL`; `AI_BASE_URL` may select another compatible provider. All provider credentials remain server-side.

The browser sends bounded structured world-review or battle-review context. The endpoint adds the immutable Dungeon Master primer on each stateless request and returns bounded JSON proposals. Engine-side validators independently verify the target, action, effect and lifetime before any proposal can affect the simulation. Public-facing text is checked against protected-lore rules before display.

World/story review follows the persisted 30-in-game-day cadence. Battle review is a separate filtered request and is sent only when the player Demon Lord, a canonical registered story character, a currently active marked story/event interest, or an event-owned temporary divine agent with a live source-event assignment participates in a world autobattle. The scheduler awaits that request before battle settlement. The director may propose only one of the seven existing world-battle outcomes; the engine retains authority over casualty rolls, deaths, injuries, kill credit, XP, Veterancy, intelligence and roster persistence. Invalid, duplicate, timed-out or unavailable provider responses leave the battle on its baseline engine path.

All memory, favor, interests, objectives, events, quests, story relationships/arcs, convergence groups, agents, strategic directives and battle-review records live beneath the additive `world.dungeonMaster` save namespace. No save schema/version, IndexedDB version or cloud-save protocol migration is required.
