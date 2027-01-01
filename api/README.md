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

World/story reviews use the persisted 30-day cadence; battle review is a separate filtered contract and remote battle intervention is not yet enabled. Do not put provider keys in browser files or committed configuration.


## Dungeon Master world director

The separate `POST /api/world-director` endpoint supplies the stateless world/story director. It is distinct from the tactical `POST /api/dungeon-master` dialogue contract, which remains unchanged.

Configure one server-side provider key:
- `WORLD_DIRECTOR_API_KEY` (preferred), or reuse `GROQ_API_KEY`, or `AI_API_KEY`.
- Optional `WORLD_DIRECTOR_MODEL`, falling back to `GROQ_MODEL` / `AI_MODEL`.
- Optional `AI_BASE_URL` for a compatible provider.

The endpoint returns bounded JSON proposals. Browser/engine validators still independently verify all targets and effects. Do not expose provider credentials in browser code or committed files. The immutable system primer is sent on every stateless request; public descriptions are separately checked against protected-lore rules before being persisted/displayed.
