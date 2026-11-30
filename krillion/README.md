# Krillion static edition

This single-player static edition uses 294 original, hand-curated prompts and answer lists. Each answer has an editorial rarity tier. The seven-prompt Daily Dive uses every prompt over a 42-day cycle before repeating. Four themed packs each contain five chapters of five prompts.

Scores, settings and progress are stored locally in the browser. The edition does not reproduce the hosted game's curated question bank, server grading, accounts, score percentiles or live schedule. Saved runs from the previous catalog remain in the logbook; unfinished Daily Dives using retired prompts cannot be resumed.

See the root README for build and preview instructions.

## Optional unlisted-answer grading

Set `VITE_KRILLION_GRADING_URL` at build time to an HTTP or HTTPS endpoint, or a same-origin path such as `/api/grade`. Leave it empty for offline-only matching. This URL is visible in the browser; never put a key or secret in it. Use a same-origin reverse proxy or allow the Pages origin and JSON POST preflight via CORS. Browsers generally block HTTP grading requests from HTTPS Pages, so use HTTPS or a same-origin proxy in that case. It receives `{"promptId":"...","answer":"..."}` and must look up the trusted prompt ID in its own copy of the current catalog. It returns `{"valid":false}` or `{"valid":true,"tier":"deepcut"}`; the accepted tiers are `plankton`, `tooclever`, `schooler`, `rare`, `deepcut`, and `krillion`. The client uses its own scoring table, not backend points. Apply server-side rate limiting and caching; any LLM output should only decide validity and a tier.

Only an unlisted submission, or a declined fuzzy correction, is sent. The 25-second timer continues during the request. Requests time out after five seconds and are cancelled on round completion or navigation. A failed check can be retried while time remains. No backend is provisioned here.

The local answer matcher also uses a conservative subset of Princeton WordNet 3.0 for direct noun synonyms. It preserves the authored tier and falls back to the existing typo correction and optional grading behavior. The WordNet license is included with the application.
