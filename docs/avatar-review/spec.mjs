const T = (tier, size, frames) => (keys, hangsKeys = []) =>
  keys.map((key) => ({ key, tier, size, frames, hangs: hangsKeys.includes(key) }));

export const ORDER = [
  ...T('Starter', 24, 2)(['krill', 'red-balloon'], ['krill']),
  ...T('Grounded', 24, 2)(['pond-frog', 'garden-snail'], ['pond-frog', 'garden-snail']),
  ...T('Treetop', 24, 2)(['ladybug', 'flying-squirrel', 'bumblebee', 'barn-owl', 'paper-plane']),
  ...T('Kite', 24, 2)(['dragonfly', 'macaw', 'hot-air-balloon', 'biplane']),
  ...T('Cloud Nine', 24, 3)(['golden-krill', 'cloud-sheep', 'stork', 'airship', 'golden-eagle'], ['golden-krill']),
  ...T('Jet Stream', 24, 3)(['thundercloud', 'satellite', 'flying-saucer']),
  ...T('Sky High', 32, 4)(['phoenix', 'sky-whale', 'sky-dragon', 'rocket', 'comet', 'thunderbird']),
  ...T('Over the Moon', 32, 4)(['moon-cow', 'black-hole', 'moon-fisher', 'tactical-nuke']),
  ...T('Out of This World', 32, 6)(['bone-dragon', 'pegasus', 'qilin']),
];
