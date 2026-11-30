# Noillirk static edition - rules parity spec

Source: the public rules on playdaily.org/noillirk and its guides (how to play, daily climb, shop, zones), read 2026-12-01. Content (prompts, art) is original to this edition; rules and mechanics match the live game. Multiplayer and anything that needs the server is out of scope.

## Round flow

- Start screen: mode picker **Daily / Classic / Endless**, **Begin ascent**. Opens on Daily while today's daily is unplayed. Daily key reads **Resume ascent** mid-run and **View results** once finished. Under the keys: `New climb in HH:MM:SS` countdown to 00:00 UTC. Wordmark line: `The Daily Climb · No. N` when Daily is picked. Purse (feathers) top left with a **Shop** key. Best Classic climb shown. "Save your progress" note: progress lives in this browser.
- Prompt card shows difficulty (Very easy / Easy / Medium / Hard / Very hard) above the question, then a **3-second count-in**, then a **25-second** clock; the dial turns orange for the last 10 seconds.
- Type and press Enter or **Climb**. The first accepted answer ends the prompt. A turned-away answer shows its reason under the box and the player types again while time remains.
- When the clock runs out, a typed-but-unsent answer is submitted automatically. Empty box = miss. **Pass** gives the prompt up (miss).
- Result card: tier, points, altitude reached, feathers earned. **Next** when ready. No timing between prompts.
- **Quit** needs two presses (second reads **Sure?**). The prompt on screen ends with whatever was sent (nothing sent = miss). Daily: back to start screen, key reads Resume ascent, resume opens the next prompt. Quitting on the last prompt ends the climb with the report.

## Scoring

| Tier | Points | Rule | Share square |
| --- | --- | --- | --- |
| Sky High | 100 | board place 1 | 🟨 |
| Jet Stream | 64 | places 2-4 | 🟥 |
| Cloud Nine | 32 | places 5-9 | 🟧 |
| Kite | 16 | off board, a few said it | 🟩 |
| Treetop | 8 | off board, hardly anyone | 🟦 |
| Grounded | 4 | off board, nobody else | ⬜ |
| No Lift | 0 | miss / pass | ⬛ |

Off-board answers cap at Cloud Nine. No speed bonus.

## Judge (offline)

Generous on form: typos, plurals, slang, abbreviations, filler around the answer ("a big fluffy blanket" = blanket). Turned away: the prompt's own words, catch-alls (stuff, things, idk...), two answers in one ("blanket and basket"), nonsense, anything not in the prompt's board or off-board lists. Each rejection gives a short reason.

## Altitude

Every point is 10 m of climb, mapped onto a real-sky scale through these anchors (points -> real altitude): 156 Hyperion 116 m, 230 Burj Khalifa 828 m, 273 cumulus base 1,500 m, 380 Mont Blanc 4,810 m, 412 thunderclouds 6,000 m, 514 Everest 8,849 m, 617 airliners 11 km, 654 jet stream 12 km, 700 = 14 km, 746 Concorde 18 km, 778 U-2 21 km, 947 Baumgartner 39 km, 1,347 meteors 75 km, 1,448 noctilucent 82 km, 1,700 coldest 95 km, 1,800 Karman line 100 km, then orbit, Moon, planets, AU, light years to 16,000 = 46.5 Gly, 17,000 = 62 Gly, 35,500 = a googol ly; beyond that tenfold per 1,000 points. Facts are shown as they are passed. Time of day follows altitude: morning at the pond, midday in clouds, afternoon over mountains, golden hour at Everest, sunset at airliner height, dusk, night, blue planet edge and sunrise at ISS height, then space skies.

## Modes

- **Daily**: 7 prompts, same for everyone. Bank shuffled once into a fixed order; each day takes the next 7. No. 1 = 2026-09-27 UTC. One try, saved as you go; reload resumes. Counts toward best Classic.
- **Classic**: 7 prompts per Begin ascent; no prompt repeats until the whole bank has been dealt (per browser). Best Classic on start screen.
- **Endless**: 3 balloons. Only a miss pops one. Any accepted answer keeps them. Each Sky High restores one, up to 3. Ends when the last balloon pops.

## End screen

Every prompt a row with answer + tier; on a fresh report a row can be opened to show example answers (not shown again via View results). Altitude headline. **Share** copies:

```
Noillirk 🎈
The Daily Climb · No. 47 · 7,063m
🟨🟥🟧🟥🟨🟩🟥
Perfect climb. Every answer was the top answer.   (only when all 7 are Sky High)
Climb today's prompts: <link>
```

Classic and Endless use the mode name in place of the daily line.

## Feathers and shop

- 1 feather per metre of climb = 10 per point, every mode, once per prompt. Purse pops the amount.
- Avatars (replace the krill), prices by rarity: Grounded 4,000 (Pond Frog, Garden Snail); Treetop 12,000 (Ladybug, Flying Squirrel, Bumblebee, Barn Owl, Paper Plane); Kite 30,000 (Dragonfly, Macaw, Hot Air Balloon, Biplane); Cloud Nine 70,000 (Golden Krill, Cloud Sheep, Stork, Airship, Golden Eagle); Jet Stream 180,000 (Thundercloud, Satellite, Flying Saucer); Sky High 500,000 (Phoenix, Sky Whale, Sky Dragon, Rocket, Comet, Thunderbird); Over the Moon 1,000,000 (Moon Cow, Black Hole, Moon Fisher, Tactical Nuke); Out of This World 2,500,000 (Bone Dragon, Pegasus, Qilin). Red Balloon (???) is multiplayer-only: shown locked.
- Below Sky High rarity, non-fliers hang from balloons; fliers fly on their own; Sky High and up ride their own thing.

## Out of scope (needs a server or multiplayer)

Multiplayer rooms, emotes, Red Balloon unlock, accounts and cross-device sync, "climbers today" counts, percentile comparisons and graphs, guest feather expiry, AI judging of unlisted answers.

## Additional

Dark mode toggle.
