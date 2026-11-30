# Noillirk and Krillion launcher

This project builds one GitLab Pages or local-server artifact with two single-player games and a shared launcher. Both games draw seven prompts per daily round and give players 25 seconds per prompt.

- Noillirk has 210 original survey prompts with nine ranked answers each. Difficulty reflects how hard it is to predict the top answer. The Daily Climb rotates through the bank over 30 days. Classic has seven questions, Quick has five, and Endless starts with three lives.
- Krillion has 294 original trivia prompts, each with six rarity tiers and one Krillion answer. The Daily Dive rotates through the bank over 42 days. The other modes include Unlimited, the local archive and four themed packs.

Both games save progress in browser storage and use local subsets of Princeton WordNet 3.0 for conservative answer matching. The license ships in the game assets. Survey ranks and rarity tiers are editorial estimates. Noillirk uses a local altitude scale, and unlisted answers can be retried while time remains.

These editions ship independently written banks. Both games can optionally use a user-supplied grading endpoint for unlisted answers. Both games run from local files served over HTTP, and the launcher stays on the local server. See [the prompt research notes](docs/prompt-research.md) for the public references used in the rebuild.

## Build and preview

Requires Node.js 24, npm and Python 3:

```sh
npm ci --prefix krillion
npm test --prefix krillion
node --test noillirk/*.test.js
./build.sh
mkdir -p /tmp/noillirk-preview
ln -sfn "$PWD/public" /tmp/noillirk-preview/project
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/noillirk-preview
```

Open `http://localhost:8000/project/`. This tests the same non-root layout used by GitLab project Pages, including the return link from `/project/krillion/`. Stop the server with Ctrl+C. For application-only development, `npm run dev --prefix krillion` serves Krillion at the server root, where the launcher link cannot lead to this repository's launcher; use the combined preview above to test navigation.

The default-branch GitLab Pages job installs the locked dependencies, runs the tests, and publishes the `public` directory built by the same script. No deployment has been performed.

For an existing local static server, serve the contents of `public/` at the root or under a project path. No proxy or rewrite rules are needed for the game routes.

## Optional LLM grading

Set the public endpoint URLs at build time or as GitLab CI/CD variables. For a server that routes both games and the grading API on the same origin, use this command.

```sh
NOILLIRK_GRADING_URL=/api/grade VITE_KRILLION_GRADING_URL=/api/grade ./build.sh
```

Either URL may be left empty for local answer matching only. The static site calls a separate backend service. Keep the LLM key on that service. For a different API origin, configure CORS to allow the game's origin and JSON POST requests. Use HTTPS for an API called from HTTPS Pages.

Both clients send `POST` requests with JSON `{"promptId":"...","answer":"..."}`. The backend looks up the prompt in its trusted copy of the corresponding catalog. A shared endpoint can route Noillirk's `survey-…` IDs to [its survey bank](noillirk/prompts.js) and Krillion's IDs to [its trivia bank](krillion/content). Ask the model to check whether the answer fits and estimate how common it would be among players. Validate the response before returning it.

Noillirk accepts `{"valid":false}` for rejection or `{"valid":true,"tier":"kite"}` for acceptance. Its allowed off-board tiers are `cloud_nine` (32 points), `kite` (16), `treetop` (8), and `grounded` (4). The game grades recognized board answers locally and computes points from the tier. See the [Krillion grading contract](krillion/README.md#optional-unlisted-answer-grading) for its rarity tiers.

Noillirk runs the 25-second clock during a check. A submission sent by the deadline can still score when its verdict arrives, and each request has a five-second limit. Failed checks can be retried while time remains. Passing or returning to the menu cancels the pending check.
