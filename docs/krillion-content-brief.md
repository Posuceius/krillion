# Krillion prompt bank - authoring brief

Krillion is a rarest-answer game: each prompt is an open category with many correct answers ("Name a bird", "Name a kitchen herb", "Name a programming language"). The player has 25 seconds and one accepted answer; the rarer the correct answer, the deeper the krill dives.

Tiers, from most common to rarest:

1. **Plankton** (10) - everyone says it (the first 2-5 answers on everyone's lips).
2. **Too Clever** (15) - the answer that feels like a clever find but is the second thing everyone thinks of.
3. **Schooler** (30) - known, but not the first thing people say.
4. **Rare** (60) - few would reach for it.
5. **Deep Cut** (85) - true obscurity, still clearly correct.
6. **One in a Krillion** (100) - correct answers almost nobody would give.

The game runs offline first, so the answer lists are the judge: a correct answer missing from every tier is rejected (unless a backend grader is configured). **Answer depth is the whole point of this task.** Aim for every reasonably knowable correct answer.

## Output format

One JSON file (UTF-8, valid JSON, pretty-printed): an array of prompts.

```json
{
  "id": "gen3-kitchen-herb",
  "text": "Name a kitchen herb.",
  "tiers": [
    ["Basil", "Parsley", "Mint"],
    ["Rosemary", "Thyme"],
    ["Coriander|Cilantro", "Oregano", "Dill", "Sage", "Chives"],
    ["Tarragon", "Marjoram", "Bay leaf|Bay"],
    ["Chervil", "Lovage", "Sorrel", "Savory|Summer savory"],
    ["Hyssop", "Shiso|Perilla"]
  ]
}
```

- `tiers`: exactly 6 arrays, in the order above, every array non-empty. Each entry is `Canonical|alias|alias` (pipe-separated). Aliases: alternative names, regional spellings (UK/US), common short forms, scientific or native names where players may use them. No plurals or simple typos of the canonical (the matcher handles those).
- Depth targets per prompt: at least 40 entries in total and ideally 60-150 for big categories; tier sizes grow towards the rare end except the last tier: roughly Plankton 2-5, Too Clever 2-6, Schooler 8-25, Rare 10-40, Deep Cut 10-50, One in a Krillion 3-30.
- No entry may appear twice in a prompt (including as another entry's alias). Every entry must be genuinely correct for the prompt.
- `text`: "Name a ..." / "Name an ..." / "Name something ..." style, one open category, answerable from general knowledge by an adult, many correct answers (at least 40 real ones). Avoid categories that are tiny, contested, time-sensitive (current office holders, this season's teams) or offensive. International, not US-only.
- `id`: `<prefix>-<kebab-slug>`, unique; use the prefix given in your task.
- No comments in JSON.
