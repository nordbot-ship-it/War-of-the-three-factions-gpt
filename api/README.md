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

The world director is a separate serverless function at `POST /api/world-director`. It does not change the request/response contract of `POST /api/dungeon-master` used for tactical dialogue.

Configure `WORLD_DIRECTOR_API_KEY` (or the existing supported generic/Groq API key fallback) and optionally `WORLD_DIRECTOR_MODEL` on the deployment. Provider secrets remain server-side. The browser sends structured world-review context; the endpoint supplies the immutable director primer and phase-specific JSON action contracts. World-review proposals are validated by the engine before any effect is applied. Provider failure, timeout, malformed JSON and rate limiting are handled by the deterministic browser-side fallback.

World/story reviews use the persisted 30-day cadence. Battle review is a live separate filtered contract: only the player, canonical named-story characters, and active story/event interests trigger it. The scheduler awaits this request before the engine settles the battle; the director can suggest only one of the seven existing outcomes and the game engine still owns casualties and progression. Do not put provider keys in browser files or committed configuration.


## Dungeon Master world director

The separate `POST /api/world-director` endpoint supplies the stateless world/story director. It is distinct from the tactical `POST /api/dungeon-master` dialogue contract, which remains unchanged.

Configure one server-side provider key:
- `WORLD_DIRECTOR_API_KEY` (preferred), or reuse `GROQ_API_KEY`, or `AI_API_KEY`.
- Optional `WORLD_DIRECTOR_MODEL`, falling back to `GROQ_MODEL` / `AI_MODEL`.
- Optional `AI_BASE_URL` for a compatible provider.

The endpoint returns bounded JSON proposals. Browser/engine validators still independently verify all targets and effects. Do not expose provider credentials in browser code or committed files. The immutable system primer is sent on every stateless request; public descriptions are separately checked against protected-lore rules before being persisted/displayed.


### Battle-review request

The browser sends `POST /api/world-director` with `event: "battle_review"` and a bounded `context` containing schema version, request ID, in-game day, baseline outcome, estimated power balance, terrain, eligible participant summaries and allowed outcomes. The API returns either:

- `{ requestId, decision: "no_intervention", reason, proposal: null }`, or
- `{ requestId, decision: "proposal", reason, proposal: { type, targetOutcome, reason } }`.

`targetOutcome` must be one of the seven existing resolver outcomes: Domination, Decisive, Pyrrhic Victory, Draw, Defeat, Crushing Defeat or Wipe. The API does not calculate or return casualties. The engine independently repeats eligibility and outcome validation; invalid, timed-out or unavailable responses leave the battle on its deterministic baseline path. The ordinary world battle resolver owns casualty rolls, permanent deaths, injuries, battle XP, Veterancy, intelligence, save/roster persistence and settlement.

### Persistent state and save behavior

All world-director memory, events, objectives, interests, favor, quests, relationships, story arcs, convergence groups, agents, directives and battle-review records are stored under the additive `world.dungeonMaster` namespace. The existing world save/cloud snapshot carries that object; there is no save format/version migration. The client must still call the normal engine validators for every proposed action.
