import { sprite, C } from '../lib.mjs';

const layer = (c, fn, ol = true) => {
  const l = new C(c.n);
  fn(l);
  if (ol) l.outline('o');
  for (let y = 0; y < c.n; y++) for (let x = 0; x < c.n; x++) if (l.g[y][x] !== '.') c.g[y][x] = l.g[y][x];
  return c;
};

const pondFrog = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.ell(7, 17 + b, 3.2, 2.2, 'd');
    l.ell(17, 17 + b, 3.2, 2.2, 'd');
    l.line(5, 19 + b, 3, 21 + (f ? -1 : 0), 'd');
    l.line(19, 19 + b, 21, 21 + (f ? -1 : 0), 'd');
  });
  layer(c, (l) => {
    l.ell(12, 14 + b, 6.2, 5.0, 'g');
    l.ell(12, 16 + b, 4.2, 2.8, 'y');
    l.ell(8.5, 9 + b, 2.4, 2.4, 'g');
    l.ell(15.5, 9 + b, 2.4, 2.4, 'g');
    l.shade('g', 'd', 1, 1);
  });
  c.rect(7, 8 + b, 2, 2, 'w').px(8, 8 + b, 'k');
  c.rect(15, 8 + b, 2, 2, 'w').px(16, 8 + b, 'k');
  c.px(6, 13 + b, 'p').px(17, 13 + b, 'p');
  c.line(10, 14 + b, 14, 14 + b, 'o');
};

const gardenSnail = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.ell(10, 11 + b, 5.8, 5.6, 's');
    l.shade('s', 'd', 1, 1);
    l.ell(10, 11 + b, 3.3, 3.2, 'l');
    l.ell(10.5, 11.5 + b, 1.4, 1.4, 'd');
  });
  layer(c, (l) => {
    l.ell(13, 17 + b, 7.2, 2.4, 'b');
    l.ell(18.5, 14.5 + b, 2.4, 2.6, 'b');
    l.shade('b', 'c', 0, 1);
    l.line(18, 12 + b, 17, 8 + b + (f ? 1 : 0), 'b');
    l.line(20, 12 + b, 21, 8 + b + (f ? 0 : 1), 'b');
  });
  c.px(17, 8 + b + (f ? 1 : 0), 'k');
  c.px(21, 8 + b + (f ? 0 : 1), 'k');
  c.px(20, 15 + b, 'o');
};

const ladybug = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    if (f) {
      l.poly([[11, 11 + b], [4, 4 + b], [12, 7 + b]], 'w');
      l.poly([[13, 11 + b], [20, 4 + b], [12, 7 + b]], 'w');
    } else {
      l.poly([[10, 12 + b], [3, 9 + b], [10, 9 + b]], 'w');
      l.poly([[14, 12 + b], [21, 9 + b], [14, 9 + b]], 'w');
    }
  });
  layer(c, (l) => {
    l.ell(12, 14 + b, 6.2, 5.2, 'r');
    l.shade('r', 'd', 1, 1);
    l.ell(17.5, 13.5 + b, 2.6, 3.0, 'k');
    l.line(19, 11 + b, 21, 9 + b, 'k');
    l.line(19, 15 + b, 21, 17 + b, 'k');
  });
  c.line(7, 14 + b, 15, 14 + b, 'k');
  c.rect(9, 11 + b, 2, 2, 'k').rect(13, 11 + b, 2, 2, 'k');
  c.rect(10, 16 + b, 2, 2, 'k');
  c.px(18, 12 + b, 'w');
};

const flyingSquirrel = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.poly([[2, 13 + b], [8, 12 + b], [7, 16 + b], [2, 16 + b + (f ? -1 : 1)]], 't');
    l.shade('t', 'd', 0, 1);
  });
  layer(c, (l) => {
    l.poly([[6, 8 + b], [17, 9 + b], [16, 17 + b], [6, 18 + b]], 'm');
    l.ell(12, 13 + b, 5.0, 3.2, 'b');
    l.ell(17.5, 12 + b, 3.2, 2.8, 'b');
    l.px(16, 9 + b, 'b').px(19, 9 + b, 'b');
    l.ell(12, 14 + b, 3.6, 1.8, 'c');
    l.shade('b', 'd', 0, 1);
  });
  c.px(18, 11 + b, 'w').px(19, 11 + b, 'k');
  c.px(20, 12 + b, 'p');
};

const bumblebee = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    const wy = f ? 6 : 9;
    l.ell(10, wy + b, 2.6, 3.2, 'w');
    l.ell(14, wy + b, 2.6, 3.0, 'w');
  });
  layer(c, (l) => {
    l.ell(12, 14 + b, 6.4, 4.4, 'y');
    l.shade('y', 'g', 0, 1);
    l.rect(8, 10 + b, 2, 8, 'k');
    l.rect(12, 10 + b, 2, 8, 'k');
    l.px(5, 14 + b, 'k');
  });
  c.px(16, 13 + b, 'w').px(17, 13 + b, 'k');
  c.px(16, 15 + b, 'p');
  c.line(17, 10 + b, 19, 8 + b, 'o');
};

const barnOwl = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    if (f) {
      l.poly([[8, 13 + b], [2, 6 + b], [6, 6 + b], [12, 11 + b]], 't');
      l.poly([[16, 13 + b], [22, 6 + b], [18, 6 + b], [12, 11 + b]], 't');
    } else {
      l.poly([[8, 12 + b], [2, 17 + b], [6, 18 + b], [11, 14 + b]], 't');
      l.poly([[16, 12 + b], [22, 17 + b], [18, 18 + b], [13, 14 + b]], 't');
    }
    l.shade('t', 'd', 0, 1);
  });
  layer(c, (l) => {
    l.ell(12, 14 + b, 4.4, 5.2, 'c');
    l.ell(12, 10 + b, 4.2, 3.4, 'w');
    l.shade('c', 's', 1, 1);
  });
  c.px(10, 10 + b, 'k').px(14, 10 + b, 'k');
  c.px(12, 11 + b, 'y');
  c.px(10, 19 + b, 'y').px(14, 19 + b, 'y');
};

const paperPlane = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.poly([[3, 13 + b], [21, 9 + b], [7, 16 + b]], 'w');
    l.poly([[7, 16 + b], [21, 9 + b], [11, 18 + b]], 's');
    l.poly([[11, 18 + b], [14, 15 + b], [9, 15 + b]], 'd');
    l.poly([[4, 9 + b], [21, 9 + b], [7, 13 + b]], 'h');
  });
  if (f) c.px(2, 15, 'h').px(4, 17, 's');
  else c.px(3, 16, 'h');
};

const dragonfly = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    const wy1 = f ? 6 : 9;
    const wy2 = f ? 17 : 15;
    l.ell(12, wy1 + b, 5.2, 2.0, 'w');
    l.ell(12, wy2 + b, 4.4, 1.7, 'w');
  });
  layer(c, (l) => {
    l.rect(3, 11 + b, 13, 2, 't');
    l.ell(16, 12 + b, 2.6, 2.4, 'c');
    l.ell(19, 12 + b, 2.2, 2.2, 'b');
    l.shade('t', 'd', 0, 1);
  });
  c.px(20, 11 + b, 'y').px(20, 13 + b, 'y');
  c.px(6, 11 + b, 'c').px(9, 11 + b, 'c');
};

const macaw = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.poly([[2, 16 + b], [9, 13 + b], [8, 16 + b], [3, 20 + b]], 'b');
  });
  layer(c, (l) => {
    if (f) l.poly([[9, 11 + b], [5, 4 + b], [14, 5 + b], [15, 11 + b]], 'y');
    else l.poly([[9, 13 + b], [5, 18 + b], [14, 18 + b], [15, 13 + b]], 'y');
    l.replace('y', 'b', (x, y) => (f ? y < 7 : y > 16));
  });
  layer(c, (l) => {
    l.ell(12, 13 + b, 4.6, 3.2, 'r');
    l.ell(17, 10 + b, 2.8, 2.6, 'r');
    l.shade('r', 'd', 0, 1);
  });
  layer(c, (l) => l.poly([[19, 9 + b], [22, 10 + b], [21, 13 + b], [19, 12 + b]], 'k'));
  c.px(17, 9 + b, 'w').px(18, 9 + b, 'k');
};

const hotAirBalloon = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.rect(10, 18 + b, 4, 3, 'n');
    l.shade('n', 'd', 1, 1);
    l.line(10, 18 + b, 9, 15 + b, 'n');
    l.line(13, 18 + b, 14, 15 + b, 'n');
  });
  layer(c, (l) => {
    l.ell(12, 9 + b, 6.4, 6.2, 'r');
    l.poly([[8, 13 + b], [16, 13 + b], [14, 16 + b], [10, 16 + b]], 'r');
    l.replace('r', 'y', (x) => x >= 10 && x <= 13);
    l.replace('r', 'b', (x) => x < 8 || x > 15);
    l.shade('r', 's', 1, 1);
  });
  if (f) c.px(12, 17 + b, 'y');
};

const biplane = (c, f) => {
  const b = f ? -1 : 0;
  layer(c, (l) => {
    l.rect(4, 12 + b, 14, 3, 'r');
    l.poly([[3, 12 + b], [5, 8 + b], [7, 12 + b]], 'r');
    l.rect(9, 8 + b, 8, 2, 'y');
    l.rect(9, 15 + b, 8, 2, 'y');
    l.line(11, 10 + b, 11, 15 + b, 's');
    l.line(15, 10 + b, 15, 15 + b, 's');
    l.shade('r', 'd', 0, 1);
  });
  c.rect(18, 12 + b, 2, 3, 's');
  if (f) c.line(20, 10 + b, 20, 16 + b, 'w');
  else c.line(20, 11 + b, 20, 15 + b, 'w');
  c.px(10, 11 + b, 'w');
};

export default {
  'pond-frog': sprite(24, { g: '#52c45a', d: '#2d8a3c', y: '#d9f28d', w: '#ffffff', k: '#1a1122', p: '#ff8da6' }, 2, pondFrog, { hangs: true }),
  'garden-snail': sprite(24, { s: '#c77c4e', d: '#8a4c2a', l: '#e6a87c', b: '#e3c79e', c: '#b8986e', k: '#1a1122' }, 2, gardenSnail, { hangs: true }),
  ladybug: sprite(24, { r: '#e83b3b', d: '#a61c28', k: '#22152b', w: '#d9f2ff' }, 2, ladybug),
  'flying-squirrel': sprite(24, { b: '#b87a4b', d: '#7d4d2c', m: '#d49e72', t: '#9e6238', c: '#f5e1c8', w: '#ffffff', k: '#1a1122', p: '#ff8da6' }, 2, flyingSquirrel),
  bumblebee: sprite(24, { y: '#ffd43b', g: '#d99a1e', k: '#22152b', w: '#e0f4ff', p: '#ff8da6' }, 2, bumblebee),
  'barn-owl': sprite(24, { t: '#c9935b', d: '#8c5d32', c: '#f7ebd9', s: '#d9c5a7', w: '#ffffff', k: '#1a1122', y: '#f2b84b' }, 2, barnOwl),
  'paper-plane': sprite(24, { h: '#ffffff', w: '#edf4fc', s: '#c4d7ed', d: '#8fa9c9' }, 2, paperPlane),
  dragonfly: sprite(24, { t: '#32c7c2', c: '#78ede8', b: '#2b7fd9', d: '#1d7a80', w: '#dff6ff', y: '#ffe066' }, 2, dragonfly),
  macaw: sprite(24, { r: '#f03e3e', d: '#ad1d29', y: '#ffd43b', b: '#2b82e6', w: '#ffffff', k: '#22152b' }, 2, macaw),
  'hot-air-balloon': sprite(24, { r: '#f24949', s: '#b8252f', y: '#ffd43b', b: '#3d95f5', n: '#a66d3f', d: '#6e4323' }, 2, hotAirBalloon),
  biplane: sprite(24, { r: '#e83f3f', d: '#9e1c24', y: '#ffd43b', s: '#c7d4e3', w: '#ffffff' }, 2, biplane),
};
