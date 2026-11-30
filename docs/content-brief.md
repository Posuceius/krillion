# Noillirk survey bank - authoring brief

Noillirk is a survey game: the player sees an open prompt and has 25 seconds to type the answer most people would give. Scoring:

- The board is 9 ranked answers. Place 1 is **Sky High** (100). Places 2-4 are **Jet Stream** (64). Places 5-9 are **Cloud Nine** (32).
- Valid answers that are off the board score by how many people would say them: **Kite** (16, a few people), **Treetop** (8, hardly anyone), **Grounded** (4, valid but nobody else would say it).
- Anything that does not genuinely fit the prompt is turned away.

The game runs fully offline, so the off-board lists ARE the judge. Any sensible answer a real player might type that is missing from every list will be wrongly rejected. Be generous and thorough off the board.

## Output format

Write one JSON file (UTF-8, pretty-printed, valid JSON, no comments): an array of prompt objects.

```json
{
  "id": "survey-lose-all-the-time",
  "text": "Name something people lose all the time.",
  "difficulty": "easy",
  "answers": [["Keys", "key", "car keys", "house keys"], ["Phone", "mobile", "cell phone"], ["Glasses", "spectacles", "sunglasses"], ...9 entries total],
  "offBoard": {
    "kite": [["Umbrella"], ["Hair tie", "hair band", "scrunchie"]],
    "treetop": [["Lip balm", "chapstick"]],
    "grounded": [["Library card"], ["Bookmark"]]
  }
}
```

Rules:

- `id`: `survey-` + short kebab slug, unique.
- `text`: one clear survey question in plain international English ("Name something...", "What do people usually...", "Name a reason..."). Answerable by anyone, any country, no trivia knowledge, no current events, no brands required, nothing offensive or sexual.
- `difficulty`: one of `very easy`, `easy`, `medium`, `hard`, `very hard`. It rates how hard the **number one** is to pick: `very easy`/`easy` = one answer clearly stands out; `hard`/`very hard` = several answers feel like they could be first. Spread: roughly 5% very easy, 20% easy, 40% medium, 28% hard, 7% very hard.
- `answers`: exactly 9 groups, ranked by how many people in a 100-person survey would say each, most common first. Each group is `[canonical display form, ...aliases]`. Aliases cover synonyms, regional words (UK/US/AU), common short forms and the obvious more-specific variants that the crowd would count as the same answer (`car keys` under `Keys`). Do not include plurals or simple typos of the canonical form: the matcher handles those. Groups must not overlap each other.
- `offBoard.kite`: 8-14 groups, reasonable answers a few people would give.
- `offBoard.treetop`: 8-14 groups, valid but uncommon.
- `offBoard.grounded`: 10-25 groups, valid but unusual or very specific answers almost nobody gives.
- No group may appear in two places (board or off-board). No answer may simply repeat the prompt's key words.
- Canonical forms are short (1-3 words typically), capitalised first letter.

Quality bar: think like a real survey crowd, not like a clever player. The general word beats the specific one (keys, not car keys). Joke punchlines everyone reaches for can top the board. Answers must be true and fitting.
