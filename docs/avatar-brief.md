# Noillirk avatar sprites - art brief

Owner of output: `/games/noillirk/noillirk/avatar-sprites.js` (and review renders under `/games/noillirk/docs/avatar-review/`). Touch nothing else.

## What to make

Original pixel-art sprites for the climber (the plain pink krill) and the 32 shop avatars below. Style: chunky, readable, cheerful pixel art with a 1px dark outline, limited palette per sprite, transparent background. Seen small (drawn at 3-4x scale, about 72-96 css px) over a sky that runs from morning blue to night and deep space, so every sprite needs a dark outline to read on light and dark skies.

| Rarity | Avatars | Climbs how |
| --- | --- | --- |
| Grounded | Pond Frog, Garden Snail | hangs from balloons (game draws the balloons; sprite is the body only, with rope attachment point at top centre) |
| Treetop | Ladybug, Flying Squirrel, Bumblebee, Barn Owl, Paper Plane | Ladybug/Bumblebee/Barn Owl/Paper Plane fly on their own; Flying Squirrel glides on its own |
| Kite | Dragonfly, Macaw, Hot Air Balloon, Biplane | all fly on their own |
| Cloud Nine | Golden Krill, Cloud Sheep, Stork, Airship, Golden Eagle | Golden Krill hangs from balloons; others fly on their own |
| Jet Stream | Thundercloud, Satellite, Flying Saucer | fly on their own |
| Sky High | Phoenix, Sky Whale, Sky Dragon, Rocket, Comet, Thunderbird | ride something of their own (wings, cloud, jets); more frames |
| Over the Moon | Moon Cow, Black Hole, Moon Fisher (a krill fishing from a crescent moon), Tactical Nuke (a cartoon rocket-shaped bomb with fins, comic not grim) | ride something of their own; more frames |
| Out of This World | Bone Dragon, Pegasus, Qilin | most elaborate animation |

Plus `krill`: the starting climber, a small pink krill that hangs from balloons, and `red-balloon` (a krill holding a single red balloon - it is shown locked in this edition but needs art).

Frame counts: Grounded/Treetop/Kite 2 frames, Cloud Nine/Jet Stream 3, Sky High/Over the Moon 4, Out of This World 6. Grid size 24x24 for everything up to Jet Stream, 32x32 for Sky High and above. Higher rarities may set a `trail` colour (the game draws a fading particle trail of that colour).

## File format

```js
export const SPRITES = {
  krill: {
    size: 24,
    hangs: true,
    trail: null,
    palette: { o: '#2a1830', p: '#ff8fb1', ... },
    frames: [
      [ '........................', ... 24 strings of 24 chars ... ],
      ...
    ],
  },
  'pond-frog': { ... },
  ...
};
```

- Keys are kebab-case of the avatar names (`pond-frog`, `garden-snail`, `ladybug`, `flying-squirrel`, `bumblebee`, `barn-owl`, `paper-plane`, `dragonfly`, `macaw`, `hot-air-balloon`, `biplane`, `golden-krill`, `cloud-sheep`, `stork`, `airship`, `golden-eagle`, `thundercloud`, `satellite`, `flying-saucer`, `phoenix`, `sky-whale`, `sky-dragon`, `rocket`, `comet`, `thunderbird`, `moon-cow`, `black-hole`, `moon-fisher`, `tactical-nuke`, `bone-dragon`, `pegasus`, `qilin`, `krill`, `red-balloon`).
- `.` is transparent. Every other character must be a key in that sprite's `palette`. Every row exactly `size` characters, exactly `size` rows per frame.
- `hangs: true` only for krill, golden-krill, pond-frog, garden-snail.
- No comments in the file.

## Review loop (required)

Write a small Node script (in `/games/noillirk/docs/avatar-review/render.mjs`, using only Node built-ins: write PPM or an uncompressed PNG via zlib) that renders a contact sheet of every sprite, every frame, at 4x on both a light-blue and a near-black background. Look at the sheet yourself (read the PNG), fix anything unreadable or ugly, and iterate until every avatar is recognisable at a glance. Validate the file's shape with a script (sizes, palette keys). Report the contact sheet path and a one-line verdict.
