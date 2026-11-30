# Noillirk & Krillion - Static Edition for GitLab Pages

A 100% static single-player build of **Noillirk** and **Krillion** behind one shared launcher, ready for GitLab Static Pages (including project subpaths like `https://<group>.gitlab.io/<repo>/`) with optional hookup to a local workplace LLM grading endpoint.

## What's Included

- **Noillirk (Full Solo Rules Parity + Pixel Art & Effects)**:
  - **331 original survey prompts** (**47 consecutive non-repeating days** in Daily Climb, 9,724 total answer groups across board places 1-9 and off-board tiers `Kite`, `Treetop`, `Grounded`).
  - **Exact 6-tier scoring**: Sky High (100, #1), Jet Stream (64, #2-#4), Cloud Nine (32, #5-#9), Kite (16), Treetop (8), Grounded (4), No Lift (0). Off-board answers cap at Cloud Nine.
  - **Modes**: **Daily Climb** (7 prompts, midnight UTC reset, numbered from 2026-09-27, save/resume & View results), **Classic** (7 prompts, non-repeating until the whole bank is played), **Endless** (3 balloons, miss/pass pops 1, Sky High restores 1 up to 3).
  - **Real-sky altitude & milestone facts**: 0m forest pond -> Everest (8,849m @ 514 pts) -> 14 km perfect Classic (700 pts) -> Karman line (100 km @ 1,800 pts) -> Moon -> solar system -> Milky Way -> observable universe (46.5B ly @ 16,000 pts) -> googol light years (35,500 pts) and beyond.
  - **Feathers & Shop**: 10 feathers per point climbed, **34 original pixel-art avatars** (starter Pink Krill, 32 purchasable avatars across all 8 rarities, plus multiplayer-locked Red Balloon), animated canvas sky, balloon pop/restore effects, tier celebration particles, procedural Web Audio SFX, dark mode, two-press Quit (`Sure?`), 3s count-in, 25s timer turning orange at <=10s, auto-submit on timeout, and spoiler-free Share.
- **Krillion (Side-by-Side)**:
  - **365 original trivia prompts** (**52 consecutive non-repeating days**, **16,085 answer entries** across General, Geography, Movies, Sports, and Words), Daily Dive, Archive, Unlimited, and 4 themed packs.
- **Offline + Optional Local LLM Verification**:
  - Generous offline matching (typos, plurals, filler words, WordNet synonyms, off-board banks).
  - Unlisted answers can optionally be sent to your workplace LLM endpoint via build-time / GitLab CI variables.

## Build & Local Preview

Requires Node.js 24 and npm:

```sh
npm ci --prefix krillion
npm test --prefix krillion
node --test noillirk/*.test.js
./build.sh
```

Preview under a GitLab Pages-style subpath:

```sh
mkdir -p /tmp/noillirk-preview
ln -sfn "$PWD/public" /tmp/noillirk-preview/project
python3 -m http.server 8000 --bind 127.0.0.1 --directory /tmp/noillirk-preview
```

Open `http://localhost:8000/project/`.

## Deploying to GitLab Static Pages

`.gitlab-ci.yml` installs dependencies, runs both test suites, runs `./build.sh`, and publishes `public/`. Push this repo to your GitLab project's default branch and open **Deploy -> Pages**.

## Connecting a Local Workplace LLM Grader

Set either or both CI/CD variables (or env vars when running `./build.sh`):

```sh
NOILLIRK_GRADING_URL=https://your-work-host/api/grade \
VITE_KRILLION_GRADING_URL=https://your-work-host/api/grade \
./build.sh
```

Leave them empty for 100% offline matching.

- **Request**: `POST` JSON `{"promptId":"...","answer":"..."}` (5-second timeout; Noillirk refunds elapsed judge wait time up to 4s if rejected).
- **Noillirk response**: `{"valid":false}` or `{"valid":true,"tier":"cloud_nine"|"kite"|"treetop"|"grounded"}`.
- **Krillion response**: `{"valid":false}` or `{"valid":true,"tier":"plankton"|"tooclever"|"schooler"|"rare"|"deepcut"|"krillion"}`.
