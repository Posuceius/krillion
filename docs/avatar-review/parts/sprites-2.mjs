import { sprite, C } from '../lib.mjs';

const layer = (c, fn, ol = true) => {
  const l = new C(c.n);
  fn(l);
  if (ol) l.outline('o');
  for (let y = 0; y < c.n; y++) for (let x = 0; x < c.n; x++) if (l.g[y][x] !== '.') c.g[y][x] = l.g[y][x];
  return c;
};

const cloudSheep = (c, f) => {
  const b = [0, -1, 0][f];
  const sw = [0, 1, -1][f];
  layer(c, (l) => {
    [7, 10, 13, 16].forEach((x, i) => {
      const s = i % 2 ? sw : -sw;
      l.line(x, 16 + b, x + s, 19 + b, 'f');
      l.px(x + s, 19 + b, 'h');
    });
  });
  layer(c, (l) => {
    l.ell(6.5, 12 + b, 3.6, 3.4, 'w');
    l.ell(9.5, 8.5 + b, 3.8, 3.6, 'w');
    l.ell(14, 8.5 + b, 3.8, 3.4, 'w');
    l.ell(17, 11.5 + b, 3.2, 3.2, 'w');
    l.ell(9, 14 + b, 4.2, 3.2, 'w');
    l.ell(14, 14.5 + b, 4, 3, 'w');
    l.ell(12, 11.5 + b, 5.5, 4, 'w');
    l.shade('w', 'g', 1, 1);
  });
  layer(c, (l) => {
    l.ell(19.5, 13 + b, 2.6, 3.2, 'f');
    l.poly([[17, 10 + b], [15, 11 + b], [16, 12.5 + b]], 'f');
  });
  layer(c, (l) => {
    l.ell(19, 9.5 + b, 2.6, 1.8, 'w');
    l.shade('w', 'g', 1, 1);
  });
  c.px(20, 12 + b, 'w').px(21, 12 + b, 'k');
  c.px(21, 15 + b, 'p');
  if (f === 2) c.px(20, 12 + b, 'f').px(21, 12 + b, 'k');
};

const stork = (c, f) => {
  const b = [0, 1, 0][f];
  layer(c, (l) => {
    l.line(7, 15 + b, 1, 17 + b, 'r');
    l.line(7, 16 + b, 2, 19 + b, 'r');
  });
  layer(c, (l) => {
    l.poly([[2, 11 + b], [7, 11 + b], [7, 15 + b], [3, 14 + b]], 'w');
    l.replace('w', 'k', (x) => x < 4);
    l.ell(11.5, 13 + b, 5.5, 3, 'w');
    l.rect(15, 9 + b, 2, 4, 'w');
    l.rect(16, 8 + b, 2, 2, 'w');
    l.ell(19, 7.5 + b, 2.3, 2, 'w');
    l.shade('w', 'g', 0, 1);
  });
  layer(c, (l) => l.poly([[20.5, 6.5 + b], [24, 8.5 + b], [20.5, 9.5 + b]], 'r'));
  c.px(19, 7 + b, 'k');
  layer(c, (l) => {
    if (f === 0) {
      l.poly([[7, 12 + b], [14, 12 + b], [11, 2 + b], [5, 1 + b]], 'w');
      l.replace('w', 'k', (x, y) => y < 5 + b);
    } else if (f === 1) {
      l.poly([[6, 12 + b], [14, 12 + b], [9, 8 + b], [1, 7 + b]], 'w');
      l.replace('w', 'k', (x) => x < 5);
    } else {
      l.poly([[7, 13 + b], [14, 13 + b], [12, 22 + b], [7, 23 + b]], 'w');
      l.replace('w', 'k', (x, y) => y > 19 + b);
    }
    l.shade('w', 'g', 1, 1);
  });
};

const airship = (c, f) => {
  const b = [0, -1, 0][f];
  layer(c, (l) => {
    l.poly([[2, 4 + b], [6, 6 + b], [7, 9 + b], [2, 9 + b]], 'y');
    l.poly([[2, 13 + b], [7, 13 + b], [6, 16 + b], [2, 18 + b]], 'y');
  });
  layer(c, (l) => {
    l.line(9, 15 + b, 10, 17 + b, 'g');
    l.line(16, 15 + b, 15, 17 + b, 'g');
    l.rect(9, 17 + b, 8, 3, 'b');
    l.shade('b', 'n', 0, 1);
  });
  [10, 12, 14].forEach((x) => c.px(x, 18 + b, 'w'));
  layer(c, (l) => {
    l.ell(12.5, 11 + b, 10, 5.2, 'r');
    l.replace('r', 'y', (x) => x === 8 || x === 9);
    l.shade('r', 'd', 1, 1);
    l.shade('r', 'l', -1, -1);
  });
  c.px(13, 8 + b, 'w').px(14, 8 + b, 'w').px(12, 9 + b, 'l');
  const p = [
    [[1, 8], [1, 9], [1, 12], [1, 13]],
    [[0, 9], [1, 10], [1, 11], [2, 12]],
    [[2, 9], [1, 10], [1, 11], [0, 12]],
  ][f];
  c.px(2, 11 + b, 'o').px(2, 10 + b, 'o');
  p.forEach(([x, y]) => c.px(x, y + b, 'g'));
};

const goldenEagle = (c, f) => {
  const b = [0, 1, 0][f];
  layer(c, (l) => {
    if (f !== 0) return;
    l.poly([[9, 11], [13, 11], [9, 2], [4, 3]], 'd');
  });
  layer(c, (l) => {
    l.poly([[1, 10 + b], [7, 11 + b], [7, 15 + b], [1, 16 + b]], 'b');
    l.ell(11.5, 13 + b, 6, 3.4, 'b');
    l.ell(17.5, 11 + b, 3.2, 3, 'h');
    l.replace('b', 'h', (x, y) => x > 14 && y < 12 + b);
    l.shade('b', 'd', 0, 1);
    l.shade('h', 'b', 1, 1);
  });
  layer(c, (l) => {
    l.poly([[19.5, 9 + b], [23, 10 + b], [23, 12.5 + b], [20, 12 + b]], 'y');
    l.px(22, 12 + b, 'y');
  });
  c.px(18, 10 + b, 'w').px(19, 10 + b, 'k');
  layer(c, (l) => {
    l.rect(12, 16 + b, 2, 2, 'y');
    l.rect(14, 16 + b, 2, 2, 'y');
  });
  layer(c, (l) => {
    if (f === 0) l.poly([[7, 12], [15, 12], [12, 0.5], [3, 1]], 'b');
    else if (f === 1) l.poly([[6, 12 + b], [15, 12 + b], [10, 7 + b], [0.5, 6 + b]], 'b');
    else l.poly([[7, 13 + b], [15, 13 + b], [12, 23.5 + b], [5, 22 + b]], 'b');
    l.shade('b', 'd', 1, 1);
    if (f === 0) l.replace('b', 'd', (x, y) => y < 3 && x % 2 === 0);
    if (f === 1) l.replace('b', 'd', (x, y) => x < 4 && y % 2 === 0);
    if (f === 2) l.replace('b', 'd', (x, y) => y > 20 && x % 2 === 0);
  });
};

const thundercloud = (c, f) => {
  const bolts = [
    ['..yy', '.yy.', 'yyyy', '..y.', '.y..', 'y...'],
    ['yy..', '.yy.', 'yyyy', '.y..', 'y...'],
    ['.yy.', 'yy..', 'yyyy', '..yy', '..y.', '.y..', '.y..'],
  ];
  const bx = [12, 9, 14][f];
  layer(c, (l) => {
    l.art(bx, 16, bolts[f]);
    if (f === 2) l.art(5, 17, ['y', 'y', '.', 'y']).art(19, 17, ['y', '.', 'y']);
    if (f === 0) l.art(18, 17, ['y', 'y']);
    if (f === 1) l.art(16, 18, ['y', 'y']).art(6, 17, ['y']);
  });
  c.replace('y', 'w', (x, y) => (x + y) % 3 === 0);
  const b = [0, 0, -1][f];
  layer(c, (l) => {
    l.ell(5.5, 12 + b, 3.6, 3.4, 'g');
    l.ell(9.5, 8 + b, 4.2, 4.2, 'g');
    l.ell(15, 7.5 + b, 4.5, 4.4, 'g');
    l.ell(19, 11.5 + b, 3.6, 3.4, 'g');
    l.ell(12, 13 + b, 8.5, 3.6, 'g');
    l.shade('g', 'd', 1, 1);
    l.shade('g', 'l', -1, -1);
  });
  c.px(13, 10 + b, 'w').px(14, 10 + b, 'k').px(17, 10 + b, 'w').px(18, 10 + b, 'k');
  c.px(12, 8 + b, 'k').px(13, 9 + b, 'k').px(19, 8 + b, 'k').px(18, 9 + b, 'k');
  if (f === 1) c.px(13, 10 + b, 'k').px(17, 10 + b, 'k');
  c.px(14, 13 + b, 'k').px(15, 13 + b, 'k').px(16, 13 + b, 'k').px(13, 12 + b, 'k').px(17, 12 + b, 'k');
};

const satellite = (c, f) => {
  const b = [0, -1, 0][f];
  layer(c, (l) => l.rect(7, 11 + b, 10, 2, 'g'));
  const panel = (x) =>
    layer(c, (l) => {
      l.rect(x, 7 + b, 6, 10, 'b');
      for (let y = 7; y < 17; y += 3) l.rect(x, y + b, 6, 1, 'c');
      l.rect(x + 2, 7 + b, 1, 10, 'c');
    });
  panel(1);
  panel(17);
  const g = [0, 2, 4][f];
  [[1, 7], [17, 7]].forEach(([x]) => {
    c.px(x + ((g + 1) % 6), 8 + b + (g % 3), 'w');
  });
  layer(c, (l) => {
    l.rect(9, 8 + b, 6, 9, 'y');
    l.shade('y', 'd', 1, 1);
    l.rect(10, 9 + b, 1, 1, 'w');
  });
  layer(c, (l) => {
    l.line(12, 7 + b, 12, 5 + b, 'g');
    l.poly([[8, 2 + b], [16, 2 + b], [14, 5 + b], [10, 5 + b]], 'l');
    l.px(12, 1 + b, 'g').px(12, 0 + b, f === 1 ? 'r' : 'g');
    l.shade('l', 'g', 1, 1);
  });
  c.px(13, 14 + b, f === 1 ? 'k' : 'r');
};

const flyingSaucer = (c, f) => {
  const b = [0, -1, 0][f];
  layer(c, (l) => {
    l.ell(12, 9 + b, 4.6, 4.2, 'c', (x, y) => y < 12 + b);
    l.shade('c', 'e', 1, 1);
    l.ell(12.5, 10 + b, 2.2, 2.4, 'a', (x, y) => y < 12 + b);
    l.px(10, 7 + b, 'w').px(11, 6 + b, 'w');
  });
  c.px(13, 9 + b, 'k').px(12, 9 + b, f === 1 ? 'a' : 'k');
  c.px(12, 7 + b, 'a').px(13, 6 + b, 'a');
  layer(c, (l) => {
    l.ell(12, 15 + b, 6, 2.6, 'd');
    l.ell(12, 13 + b, 11.4, 2.6, 'g');
    l.shade('g', 'l', -1, -1);
    l.replace('g', 'd', (x, y) => y >= 14 + b);
  });
  [3, 7, 12, 17, 21].forEach((x, i) => c.px(x, 13 + b, (i + f) % 3 === 0 ? 'r' : 'y'));
  if (f !== 1) {
    layer(c, (l) => {
      l.rect(10, 18 + b, 5, 1, 'y');
    }, false);
  }
};

const phoenix = (c, f) => {
  const b = [0, 1, 1, 0][f];
  layer(c, (l) => {
    const w = [0, 1, 0, -1][f];
    l.poly([[13, 15 + b], [13, 19 + b], [6, 23 + b + w], [1, 22 + b + w], [5, 20 + b]], 'n');
    l.poly([[13, 16 + b], [13, 20 + b], [4, 28 + b - w], [1, 27 + b - w], [6, 22 + b]], 'r');
    l.poly([[12, 14 + b], [12, 18 + b], [2, 17 + b + w], [0.5, 15 + b + w], [5, 15 + b]], 'y');
    l.px(1, 16 + b + w, 'w');
  });
  layer(c, (l) => {
    l.ell(17, 16 + b, 6, 4, 'n');
    l.ell(24, 11 + b, 3.2, 3.2, 'n');
    l.poly([[20, 14 + b], [23, 12 + b], [24, 15 + b], [21, 18 + b]], 'n');
    l.replace('n', 'y', (x, y) => y >= 17 + b && x > 13);
    l.shade('n', 'r', 1, 1);
  });
  layer(c, (l) => {
    const fl = f % 2;
    l.line(22, 8 + b, 19 - fl, 4 + b, 'r');
    l.line(23, 8 + b, 22, 4 + b + fl, 'n');
    l.line(24, 8 + b, 25 + fl, 4 + b, 'y');
  });
  layer(c, (l) => l.poly([[26.5, 10 + b], [30, 11.5 + b], [26.5, 13 + b]], 'y'));
  c.px(25, 10 + b, 'w').px(25, 11 + b, 'k').px(24, 11 + b, 'k');
  layer(c, (l) => {
    const pts = [
      [[12, 15], [20, 15], [18, 2], [9, 0.5]],
      [[11, 15], [20, 15], [14, 8], [2, 6]],
      [[12, 16], [20, 16], [17, 28], [10, 29]],
      [[11, 15], [20, 15], [14, 8], [2, 6]],
    ][f];
    l.poly(pts.map(([x, y]) => [x, y + b]), 'r');
    l.shade('r', 'n', -1, -1);
    if (f === 0) l.replace('r', 'y', (x, y) => y < 5 + b);
    if (f === 1 || f === 3) l.replace('r', 'y', (x) => x < 6);
    if (f === 2) l.replace('r', 'y', (x, y) => y > 25 + b);
  });
};

const skyWhale = (c, f) => {
  const b = [0, -1, -1, 0][f];
  const t = [0, -2, 0, 2][f];
  layer(c, (l) => {
    l.poly([[6, 16 + b], [2, 12 + b + t], [0.5, 12 + b + t], [4, 17 + b], [0.5, 22 + b + t], [2, 22 + b + t], [6, 18 + b]], 'b');
  });
  layer(c, (l) => {
    l.ell(17, 17 + b, 12.5, 7, 'b');
    l.poly([[4, 15 + b], [9, 13 + b], [9, 21 + b], [4, 18 + b]], 'b');
    l.replace('b', 'l', (x, y) => y >= 19 + b + (x < 12 ? (12 - x) / 3 : 0));
    l.shade('b', 'd', 0, 1);
    l.shade('b', 'h', -1, -1);
  });
  for (let x = 12; x < 28; x += 3) c.px(x, 21 + b, 'g');
  for (let x = 10; x < 27; x += 3) c.px(x, 22 + b, 'g');
  c.px(23, 15 + b, 'w').px(24, 15 + b, 'k').px(23, 16 + b, 'k').px(24, 16 + b, 'k');
  c.px(27, 19 + b, 'k').px(26, 19 + b, 'k');
  c.px(25, 18 + b, 'p').px(26, 17 + b, 'p');
  layer(c, (l) => {
    const fp = [[[15, 20], [19, 20], [16, 27]], [[15, 20], [19, 20], [18, 26]], [[15, 20], [19, 20], [20, 25]], [[15, 20], [19, 20], [18, 26]]][f];
    l.poly(fp.map(([x, y]) => [x, y + b]), 'd');
  });
  const sp = [
    ['.w.w.', 'w.w.w', '..w..'],
    ['w.w.w', '.w.w.', '..w..'],
    ['.w.w.', 'w.w.w', '..w..'],
    ['w...w', '.w.w.', '..w..'],
  ][f];
  layer(c, (l) => {
    l.art(16, 6 + b, sp, { w: 'c' });
    l.art(16, 6 + b - 1 - (f % 2), [f % 2 ? 'c...c' : '.c.c.']);
  });
};

const rocket = (c, f) => {
  const fl = [
    ['...rrr', '.rrnnn', 'rnnyyy', 'rnyyww', 'rnyyww', 'rnnyyy', '.rrnnn', '...rrr'],
    ['....rr', '..rnnn', '.rnnyy', 'rnyyww', 'rnyyww', '.rnnyy', '..rnnn', '....rr'],
    ['..rrrr', 'rrnnnn', 'rnyyyy', 'nyyyww', 'nyyyww', 'rnyyyy', 'rrnnnn', '..rrrr'],
    ['....rr', '..rnnn', 'rrnnyy', '.rnyww', '.rnyww', 'rrnnyy', '..rnnn', '....rr'],
  ][f];
  const b = [0, 0, 1, 1][f];
  layer(c, (l) => l.art(1 + (f === 2 ? -1 : 0), 12 + b, fl));
  layer(c, (l) => {
    l.poly([[8, 11 + b], [13, 11 + b], [10, 5 + b], [5, 4 + b]], 'r');
    l.poly([[8, 21 + b], [13, 21 + b], [10, 27 + b], [5, 28 + b]], 'r');
    l.shade('r', 'd', 1, 1);
  });
  layer(c, (l) => {
    l.rect(7, 11 + b, 2, 10, 'g');
    l.rect(9, 10 + b, 13, 12, 's');
    l.ell(21, 16 + b, 7.5, 6, 's', (x) => x >= 21);
    l.replace('s', 'r', (x) => x >= 25);
    l.shade('s', 'g', 0, 1);
    l.shade('r', 'd', 0, 1);
    l.rect(10, 11 + b, 12, 1, 'w');
  });
  layer(c, (l) => {
    l.ell(18.5, 15.5 + b, 2.6, 2.6, 'c');
    l.px(17, 14 + b, 'w');
  });
  layer(c, (l) => l.rect(13, 13 + b, 1, 6, 'r'), false);
  c.px(13, 13 + b, 'o').px(13, 18 + b, 'o');
};

const P = {
  sheep: { w: '#ffffff', g: '#c9d3ea', f: '#5d4a63', h: '#2e2433', k: '#1a0f1f', p: '#ff9bb5' },
  stork: { w: '#ffffff', g: '#c5cfe2', k: '#2b2433', r: '#ff8a2a' },
  airship: { r: '#e8463c', l: '#ff8f7a', d: '#a52a35', y: '#ffd23f', b: '#9a6234', n: '#6b4022', w: '#bff3ff', g: '#9aa3b8' },
  eagle: { b: '#9a5a2a', d: '#62361d', h: '#e8b04a', y: '#ffd23f', w: '#ffffff', k: '#1a0f1f' },
  thunder: { g: '#8f96b3', l: '#c4cae0', d: '#5c6182', y: '#ffe14a', w: '#ffffff', k: '#1a0f1f' },
  satellite: { b: '#3a6fd8', c: '#8fd0ff', w: '#ffffff', y: '#ffc933', d: '#c98a1a', g: '#8a93a8', l: '#dfe4ee', r: '#ff3d3d', k: '#1a0f1f' },
  saucer: { c: '#9ff0ff', e: '#57b8d8', a: '#6be05a', w: '#ffffff', g: '#b4bccd', l: '#e6ebf3', d: '#717a92', r: '#ff4d4d', y: '#ffe14a' },
  phoenix: { r: '#e8402a', n: '#ff8a2a', y: '#ffd23f', w: '#fff6c2', k: '#1a0f1f' },
  whale: { b: '#4a8fe0', h: '#86c0ff', d: '#2f62b0', l: '#d6ecff', g: '#9fbfe0', w: '#ffffff', k: '#1a0f1f', p: '#ff9bb5', c: '#bff3ff' },
  rocket: { s: '#f2f4f8', g: '#aab3c5', w: '#ffffff', r: '#e8402a', d: '#a52a35', c: '#7fd8ff', n: '#ff8a2a', y: '#ffd23f' },
};

export default {
  'cloud-sheep': sprite(24, P.sheep, 3, cloudSheep),
  stork: sprite(24, P.stork, 3, stork),
  airship: sprite(24, P.airship, 3, airship),
  'golden-eagle': sprite(24, P.eagle, 3, goldenEagle, { trail: '#ffd23f' }),
  thundercloud: sprite(24, P.thunder, 3, thundercloud, { trail: '#ffe14a' }),
  satellite: sprite(24, P.satellite, 3, satellite),
  'flying-saucer': sprite(24, P.saucer, 3, flyingSaucer, { trail: '#6be05a' }),
  phoenix: sprite(32, P.phoenix, 4, phoenix, { trail: '#ff8a2a' }),
  'sky-whale': sprite(32, P.whale, 4, skyWhale, { trail: '#bff3ff' }),
  rocket: sprite(32, P.rocket, 4, rocket, { trail: '#ffb43a' }),
};
