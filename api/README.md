## Player-facing Evil God conversation (2027-01-02)

The Dungeon UI's **Talk To The Evil God** feature calls this world-director endpoint and never calls the tactical `/api/dungeon-master` endpoint. It uses two additional event values:

- `player_chat_init`: at the beginning of a new world, the model returns `{godName, favorThresholds}`. The name must pass the bounded name validator. The threshold fields must be integers inside their inclusive per-game ranges: `ordinaryQuestions` 20–35, `favoredOne` 45–65, `specificActions` 60–85, and `ultimateChaosChampion` 85–100.
- `player_chat`: accepts a bounded player message and the saved identity/gates, returning `{classification, reply, actions}`. Classifications are `gameplay_mechanics`, `existential_lore`, `ordinary_conversation`, `specific_action`, `ultimate_chaos_champion`, or `other`. `actions` is limited to three validated existing actions.

The browser parent persists the AI-selected name in `world.dungeonMaster.godName` and the four thresholds in `world.dungeonMaster.playerChat.favorThresholds`. They are passed unchanged in subsequent player chat, world review, and battle review contexts. An existing save never reselects them. A failed or invalid initialization does not substitute fixed names or threshold defaults.

The player-chat contract uses only existing world-event and divine-agent action schemas. Player action proposals pass through the engine's world-DM or divine-agent validators, with player-home dungeon mutation limited to the real primary lair. The API validates the structured envelope but does not mutate saved game state itself. Provider failures are surfaced by the client as `Your God Does Not Hear You`; broad existential lore deflections and favor gates are handled by the game engine.

Credentials remain server-side under the existing `WORLD_DIRECTOR_API_KEY` / provider fallback configuration. The tactical combat endpoint and its request contract remain unchanged.

---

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


## Persistent world/story Dungeon Master endpoint

The world/story director is a separate Vercel serverless function at `POST /api/world-director`. It does not replace or change the existing tactical dialogue endpoint at `POST /api/dungeon-master`.

Configure these server-side environment variables:

- `WORLD_DIRECTOR_API_KEY` — preferred private provider API key. Falls back to `GROQ_API_KEY` or `AI_API_KEY`.
- `WORLD_DIRECTOR_MODEL` — optional model override. Falls back to `GROQ_MODEL`, `AI_MODEL`, then the route's configured default.
- `AI_BASE_URL` — optional OpenAI-compatible provider base URL; defaults to Groq.
- `GROQ_API_KEY`, `GROQ_MODEL`, `AI_API_KEY`, and `AI_MODEL` — shared fallback provider settings.

Never put provider credentials in browser scripts, the game save, or committed files. The endpoint accepts only the structured `world_review` and `battle_review` event contracts, checks the request ID/schema/day, bounds the serialized input, sends the immutable Dungeon Master lore and action contract on every stateless request, and returns bounded JSON. The browser/game engine validates all proposed actions before applying them.

World reviews run only on the in-game 30-day review cadence. Battle reviews are a separate asynchronous request used only for battles involving the player Demon Lord, a live canonical named story character, an active explicitly marked interest, or an active temporary divine-agent assignment. Battle responses may decline or propose one of the existing seven world-battle outcomes; the authoritative game engine still calculates and persists casualties, injuries, progression, Veterancy, and reports. If the provider is unavailable, times out, returns invalid data, or is not configured, the browser uses the baseline engine outcome.

The endpoint requires a serverless host such as Vercel. GitHub Pages alone cannot execute it; configure a same-origin serverless deployment or proxy. The game keeps the existing local/IndexedDB and cloud-save protocols; Dungeon Master data is added only inside the existing world payload.
