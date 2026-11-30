import { sprite, C } from '../lib.mjs';

export function krillBody(c, f, opt = {}) {
  const P = opt.p ?? 'p', D = opt.d ?? 'd', L = opt.l ?? 'l';
  const ox = opt.x ?? 0, oy = opt.y ?? 0;
  const arm = opt.arm ?? true;
  const t = f % 2;
  c.poly([[3 + ox, 21 + oy - t], [6 + ox, 17 + oy], [8 + ox, 18 + oy], [7 + ox, 22 + oy - t]], P);
  c.ell(7 + ox, 16.5 + oy, 2.2, 2.4, P);
  c.ell(8.5 + ox, 14 + oy, 2.6, 2.6, P);
  c.ell(11.5 + ox, 12.5 + oy, 3, 3, P);
  c.ell(16 + ox, 12 + oy, 4.6, 3.6, P);
  c.poly([[19 + ox, 10 + oy], [22.5 + ox, 11 + oy], [19 + ox, 13 + oy]], P);
  c.replace(P, L, (x, y) => y >= 13 + oy && x > 9 + ox);
  c.px(10 + ox, 11 + oy, D).px(10 + ox, 12 + oy, D);
  c.px(13 + ox, 10 + oy, D).px(13 + ox, 11 + oy, D);
  c.px(7 + ox, 13 + oy, D).px(8 + ox, 12 + oy, D);
  c.px(5 + ox, 15 + oy, D).px(6 + ox, 15 + oy, D);
  for (let i = 0; i < 4; i++) {
    const lx = 11 + i * 2 + ox, ly = 15 + oy;
    const sw = (i + t) % 2;
    c.line(lx, ly, lx - sw, ly + 2, D);
  }
  c.line(20 + ox, 10 + oy, 22 + ox, 6 + oy + t, D);
  c.line(22 + ox, 6 + oy + t, 23 + ox, 3 + oy + t, D);
  c.line(18 + ox, 9 + oy, 18 + ox + t, 5 + oy, D);
  if (arm === true) {
    c.line(12 + ox, 10 + oy, 12 + ox, 3 + oy, D);
    c.rect(11 + ox, 1 + oy, 2, 2, P);
    c.px(11 + ox, 0 + oy, D).px(12 + ox, 0 + oy, D);
  } else if (typeof arm === 'function') arm(c);
  if (opt.outline !== false) c.outline('o');
  c.px(17 + ox, 10 + oy, 'k').px(18 + ox, 10 + oy, 'k').px(17 + ox, 11 + oy, 'k').px(18 + ox, 11 + oy, 'k');
  c.px(17 + ox, 10 + oy, 'w');
}

const over = (dst, src) => {
  for (let y = 0; y < dst.n; y++) for (let x = 0; x < dst.n; x++) if (src.g[y][x] !== '.') dst.g[y][x] = src.g[y][x];
};

const krillPal = { p: '#ff8fb1', d: '#d8577e', l: '#ffd0de', k: '#1a0f1f', w: '#ffffff' };
const goldPal = { p: '#ffcc33', d: '#c98a12', l: '#fff1a8', k: '#1a0f1f', w: '#ffffff', s: '#fffbe6' };

const SPARK = [
  [[3, 4], [20, 19]],
  [[6, 1], [22, 15], [2, 10]],
  [[4, 7], [17, 21]],
];
const sparkle = (c, x, y, ch) => {
  c.px(x, y, ch);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (c.get(x + dx, y + dy) === '.') c.px(x + dx, y + dy, 'p');
};

export default {
  krill: sprite(24, krillPal, 2, (c, f) => krillBody(c, f), { hangs: true }),
  'red-balloon': sprite(24, { ...krillPal, r: '#ff3b3b', h: '#ffb0a8', e: '#a8141e', g: '#8a7a88' }, 2, (c, f) => {
    const b = new C(24);
    const bx = 7 + f * 0.5, by = 6;
    b.ell(bx, by, 4.6, 5.2, 'r');
    b.poly([[bx - 1.2, by + 4.6], [bx + 1.2, by + 4.6], [bx + 0.6, by + 6.4], [bx - 0.6, by + 6.4]], 'r');
    b.shade('r', 'e', 1, 1);
    b.outline('o');
    b.px(Math.round(bx) - 3, by - 3, 'h').px(Math.round(bx) - 2, by - 3, 'h').px(Math.round(bx) - 3, by - 2, 'h');
    krillBody(c, f, {
      y: 2,
      arm: (k) => {
        k.line(11, 11, 10, 8, 'd');
        k.rect(9, 6, 2, 2, 'p');
      },
    });
    over(c, b);
    c.line(Math.round(bx), by + 7, 9, 8, 'g');
    c.px(9, 8, 'p');
  }),
  'golden-krill': sprite(24, goldPal, 3, (c, f) => {
    krillBody(c, f);
    for (const [x, y] of SPARK[f]) if (c.get(x, y) === '.') sparkle(c, x, y, 's');
  }, { hangs: true, trail: '#ffd84a' }),
  'moon-fisher': sprite(32, { ...krillPal, m: '#ffe9a0', n: '#e0b850', y: '#fff36b', r: '#8b5a2b', g: '#6f7896', f: '#4fc3f7' }, 4, (c, f) => {
    const k = new C(32);
    krillBody(k, f, { x: 2, y: 3, arm: (kk) => { kk.line(20, 17, 22, 15, 'd'); } });
    const m = new C(32);
    m.ell(14, 16, 13.5, 13.5, 'm');
    m.ell(17, 9.5, 13, 12.5, '.');
    m.shade('m', 'n', 1, 1);
    m.outline('o');
    m.px(6, 22, 'k').px(7, 23, 'k').px(8, 23, 'k').px(9, 22, 'k');
    m.px(10, 26, 'k').px(11, 27, 'k').px(12, 27, 'k').px(13, 26, 'k');
    m.px(4, 25, 'p').px(5, 25, 'p');
    m.px(16, 26, 'n').px(19, 25, 'n').px(20, 25, 'n');
    over(c, k);
    over(c, m);
    const bob = [0, 1, 2, 1][f];
    c.line(22, 15, 31, 5, 'r');
    c.px(22, 15, 'p');
    c.line(31, 6, 31, 19 + bob, 'g');
    const fy = 22 + bob;
    c.art(26, fy - 2, [
      '.ooo.o',
      'offfoo',
      'okffro',
      'offfoo',
      '.ooo.o',
    ], { r: 'f' });
    c.px(31, fy - 2, 'g');
    for (const [x, y] of [[2, 2], [28, 29], [1, 10], [9, 1]].filter((_, i) => i % 2 === f % 2)) if (c.get(x, y) === '.') c.px(x, y, 'y');
  }, { trail: '#fff36b' }),
};
