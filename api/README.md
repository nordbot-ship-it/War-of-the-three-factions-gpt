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


# World/story Dungeon Master endpoint

The separate `POST /api/world-director` endpoint serves the persistent world/story director. It is intentionally separate from the tactical `POST /api/dungeon-master` dialogue endpoint; the tactical response contract and client flow are unchanged.

## Deployment configuration

The world director uses the following optional overrides, then falls back to the existing provider settings:

- `WORLD_DIRECTOR_API_KEY` — optional dedicated server-side key. If omitted, `GROQ_API_KEY` or `AI_API_KEY` is used.
- `WORLD_DIRECTOR_MODEL` — optional dedicated model. If omitted, `GROQ_MODEL` or `AI_MODEL` is used.
- `AI_BASE_URL` — shared OpenAI-compatible API base URL; defaults to Groq.

Do not place any provider key in browser code, save data, or committed files. The world director request has a 15-second provider timeout and bounded input/output sizes.

## World-review contract and security boundary

The browser sends `{event:"world_review", context}` only at an in-game 30-day boundary. The context is a bounded snapshot; it includes compact metadata for selected registered dungeon sites, active expeditions and wars, and candidate characters/parties, but does not send the complete 20,000-territory map, full dungeon layouts or a full generated-character dump. Country summaries include current population/faction totals, the existing country treasury balances, guild count and last 30-day income-processing day, plus a read-only projection of the existing monthly Copper income and 5% guild share. These projections are informational only and do not alter treasury balances. The server sends the immutable lore primer and hard gameplay rules in the system message on every stateless request. Mutable world names, memories, rumors, quest text, and event descriptions are untrusted data in the user message.

The endpoint returns `{requestId, summary, actions}`. The request deliberately separates `allowedTargets` (the player, live canonical story characters, and explicitly active interests) from `interestCandidates` (bounded visible generated Adventurers, country leaders, Vassals, rival Demon Lords and parties). A generated character/party is not eligible merely because it exists or appears in a candidate list: only an `interest_add` proposal can explicitly promote a candidate into the active story/event watchlist. Favor, objectives, story records and target-linked memory require an already eligible target, including an interest added earlier in the same response. Phase A actions are limited to `favor_adjust`, `interest_add`, `interest_release`, `objective_add`, `objective_update`, `memory_add`, and `story_record`. These actions are only proposals; the browser's `DungeonMasterSystem` validates stable IDs, explicit target eligibility, favor bounds, lifetimes, status transitions, action counts, and idempotency before storing them. Events, population, economy, items, quests with gameplay effects, agents, blessings, curses, and battle outcomes are deferred to later phases.

The endpoint also defines a separate `battle_review` response contract for future eligible-battle integration. Phase A uses the deterministic battle-eligibility filter but does not call the AI or alter any world-battle result. The existing world autoresolver remains authoritative.

Provider errors, timeouts, missing credentials, malformed JSON, and invalid response shapes are returned as bounded non-secret errors. The game records one deterministic low-risk observation through the same action validator and continues; the last-successful-AI-review marker is not advanced by a fallback. Event creation, quests, blessings/curses, rewards and major battle intervention remain deferred to later phases.
