import { sprite, C } from '../lib.mjs';

const TAU = Math.PI * 2;
const R = Math.round;

function layer(c, draw, ol = true) {
  const l = new C(c.n);
  draw(l);
  if (ol) l.outline('o');
  for (let y = 0; y < c.n; y++) for (let x = 0; x < c.n; x++) if (l.g[y][x] !== '.') c.g[y][x] = l.g[y][x];
  return l;
}
function thick(c, x0, y0, x1, y1, ch) {
  c.line(x0, y0, x1, y1, ch);
  c.line(x0 + 1, y0, x1 + 1, y1, ch);
}
const xf = (pts, rx, ry, sx, sy) => pts.map(([x, y]) => [rx + x * sx, ry + y * sy]);
const pt = ([x, y], rx, ry, sx, sy) => [rx + x * sx, ry + y * sy];

function gallopLeg(l, hx, hy, p, front, len, ch, hoof, amp = 3) {
  const lift = Math.max(0, Math.cos(p));
  let fx = hx + amp * Math.sin(p);
  const fy = hy + len - 2.5 * lift;
  if (front) fx -= 1.5 * lift;
  const kx = (hx + fx) / 2 + (front ? 1.8 : -1.8) * lift;
  const ky = hy + len / 2 - lift * 0.5;
  thick(l, hx, hy, kx, ky, ch);
  thick(l, kx, ky, fx, fy, ch);
  l.px(fx, fy + 1, hoof).px(fx + 1, fy + 1, hoof);
}

function legJ(l, hip, knee, foot, ch, hoof) {
  thick(l, hip[0], hip[1], knee[0], knee[1], ch);
  thick(l, knee[0], knee[1], foot[0], foot[1], ch);
  l.px(foot[0], foot[1], hoof).px(foot[0] + 1, foot[1], hoof);
}

const PEG_WING = [[1, 0], [0, -5], [-3, -9], [-7, -12], [-12, -13], [-13, -11], [-11, -10], [-12, -8], [-10, -7], [-11, -5], [-8, -4], [-9, -2], [-5, -1], [-2, 1]];
const PEG_FEATH = [[-11, -10], [-10, -7], [-8, -4]];

function pegWing(l, rx, ry, sx, s, fill, line) {
  l.poly(xf(PEG_WING, rx, ry, sx, s), fill);
  for (const q of PEG_FEATH) {
    const [x, y] = pt(q, rx, ry, sx, s);
    const [x0, y0] = pt([-2, -1], rx, ry, sx, s);
    l.line(x0, y0, x, y, line);
  }
}

const pegPal = { w: '#ffffff', s: '#c5cff0', f: '#8e9ad0', m: '#b79cff', n: '#7d62d6', h: '#ffc94a', k: '#1a0f1f' };

const pegasus = sprite(32, pegPal, 6, (c, f, n) => {
  const t = (f / n) * TAU;
  const s = 0.25 + 0.75 * Math.cos(t);
  const dy = R(Math.sin(t) * 1.2);
  layer(c, (l) => pegWing(l, 13, 14 + dy, 0.85, s * 0.95, 's', 'f'));
  layer(c, (l) => {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8;
      const x = 9 - 7 * u;
      const y = 16 + dy + 4 * u + Math.sin(t + u * 4) * 1.6;
      l.ell(x, y, 1.9 - u * 0.7, 1.9 - u * 0.7, u > 0.6 ? 'n' : 'm');
    }
    const sw = Math.sin(t);
    legJ(l, [17, 19 + dy], [20 + R(sw), 22 + dy], [18 + R(sw), 25 + dy], 's', 'h');
    legJ(l, [9, 19 + dy], [7, 22 + dy], [4 - R(sw), 23 + dy], 's', 'h');
    l.ell(15, 18 + dy, 6.5, 3.8, 'w');
    l.ell(20, 17 + dy, 3.5, 3.5, 'w');
    l.poly([[18, 15 + dy], [22, 8 + dy], [25.5, 9 + dy], [23.5, 17 + dy]], 'w');
    l.ell(25, 9 + dy, 2.6, 2.4, 'w');
    l.poly([[25, 7.5 + dy], [29.5, 10 + dy], [29, 12.5 + dy], [25, 12 + dy]], 'w');
    l.poly([[23, 7 + dy], [23.5, 3.5 + dy], [25.5, 6.5 + dy]], 'w');
    legJ(l, [20, 19 + dy], [23 + R(sw), 22 + dy], [21 + R(sw), 25 + dy], 'w', 'h');
    legJ(l, [11, 19 + dy], [9, 22 + dy], [6 - R(sw), 24 + dy], 'w', 'h');
    l.shade('w', 's');
    for (let i = 0; i <= 5; i++) {
      const u = i / 5;
      const x = 23 - 6 * u - 1 - (1 + Math.sin(t * 1 + u * 3)) * 0.8;
      const y = 6 + dy + 8 * u;
      l.ell(x, y, 1.6, 1.3, 'm');
    }
    l.px(26, 6 + dy, 'm').px(26, 7 + dy, 'm');
    l.replace('m', 'n', (x, y) => (x + y + f) % 4 === 0);
  });
  layer(c, (l) => pegWing(l, 15, 14 + dy, 1, s, 'w', 's'));
  c.px(26, 9 + dy, 'k').px(26, 10 + dy, 'k');
  c.px(28, 11 + dy, 'f');
}, { trail: '#c9b8ff' });

const BONE_WING = [[1, 0], [-2, -7], [-12, -12], [-11, -9], [-13, -6], [-11, -4], [-10, -1], [-6, 0], [-3, 2]];

function boneWing(l, rx, ry, sx, s, mem, bone) {
  l.poly(xf(BONE_WING, rx, ry, sx, s), mem);
  const [ex, ey] = pt([-2, -7], rx, ry, sx, s);
  l.line(rx, ry, ex, ey, bone).line(rx + 1, ry, ex + 1, ey, bone);
  for (const q of [[-12, -12], [-13, -6], [-10, -1]]) {
    const [x, y] = pt(q, rx, ry, sx, s);
    l.line(ex, ey, x, y, bone);
  }
}

const bonePal = { b: '#f4ecd6', d: '#b9ab8a', e: '#3a2650', g: '#6dffb3', h: '#d9fff0', m: '#6b4a9a' };

const boneDragon = sprite(32, bonePal, 6, (c, f, n) => {
  const t = (f / n) * TAU;
  const s = 0.25 + 0.75 * Math.cos(t);
  const dy = R(Math.sin(t) * 1.2);
  const jaw = f % 3 === 0 ? 0 : 1;
  layer(c, (l) => boneWing(l, 13, 14 + dy, 0.85, s * 0.95, 'e', 'd'));
  layer(c, (l) => {
    for (let i = 0; i <= 10; i++) {
      const u = i / 10;
      const x = 8 - 7 * u;
      const y = 18 + dy + 5 * u + Math.sin(t + u * 4) * 2;
      l.ell(x, y, 1.4 - u * 0.5, 1.4 - u * 0.5, i % 2 ? 'd' : 'b');
    }
    const sw = R(Math.sin(t));
    l.line(10, 20 + dy, 9, 23 + dy, 'd').line(9, 23 + dy, 7 - sw, 25 + dy, 'd');
    l.line(18, 20 + dy, 20, 23 + dy, 'd').line(20, 23 + dy, 19 + sw, 25 + dy, 'd');
    l.ell(8, 17.5 + dy, 2.2, 1.8, 'b');
    l.ell(14.5, 18 + dy, 5.8, 4, 'b');
    l.ell(14.5, 18.6 + dy, 4.4, 2.6, 'e');
    for (let x = 10; x <= 19; x += 2) l.line(x, 16 + dy, x, 21 + dy, 'b');
    l.line(7, 15 + dy, 20, 15 + dy, 'b');
    thick(l, 19, 16 + dy, 22, 12 + dy, 'b');
    l.ell(25, 10.5 + dy, 3.4, 3, 'b');
    l.poly([[25, 8.5 + dy], [30.5, 10.5 + dy], [30.5, 12.5 + dy], [25, 13.5 + dy]], 'b');
    l.poly([[22.5, 13 + dy], [29.5, 13 + jaw + dy], [29, 14.8 + jaw + dy], [23, 14.8 + dy]], 'b');
    l.poly([[23, 9 + dy], [17.5, 4.5 + dy], [18, 3.5 + dy], [24.5, 8 + dy]], 'b');
    l.line(11, 22 + dy, 9, 23 + dy, 'd');
    l.line(10, 20 + dy, 9, 23 + dy, 'b').line(9, 23 + dy, 7 - sw, 25 + dy, 'b');
    l.line(19, 21 + dy, 21, 23 + dy, 'b').line(21, 23 + dy, 20 + sw, 25 + dy, 'b');
    l.shade('b', 'd');
    for (let x = 11; x <= 18; x += 2) {
      const gy = 19 + dy + ((x + f) % 3 === 0 ? -1 : 0);
      if (l.get(x, gy) === 'e') l.px(x, gy, 'g');
      if (l.get(x, gy + 1) === 'e') l.px(x, gy + 1, 'g');
    }
    l.px(14 + (f % 2), 18 + dy, 'h');
  });
  layer(c, (l) => boneWing(l, 15, 14 + dy, 1, s, 'm', 'b'));
  c.px(25, 10 + dy, 'o').px(26, 10 + dy, 'o').px(25, 11 + dy, 'o').px(26, 11 + dy, 'g');
  c.px(25, 10 + dy, 'g');
  if (jaw) c.line(25, 13 + dy, 29, 13 + jaw + dy, 'o');
  c.px(29, 11 + dy, 'o');
  const fl = [0, 1, 2, 1, 2, 1][f];
  for (let i = 1; i <= 1 + fl; i++) c.px(25 - i, 10 + dy - (i > 1 ? 1 : 0), i === 1 ? 'h' : 'g');
}, { trail: '#6dffb3' });

const qPal = { j: '#3fcf8e', q: '#23936a', c: '#ffe39a', r: '#ff6a3d', y: '#ffd23f', w: '#ffffff', u: '#b8c8ff', k: '#1a0f1f' };

const qilin = sprite(32, qPal, 6, (c, f, n) => {
  const t = (f / n) * TAU;
  const dy = R(Math.sin(t * 2) * 0.6);
  layer(c, (l) => {
    for (let i = 0; i <= 7; i++) {
      const u = i / 7;
      const x = 9 - 6 * u;
      const y = 15 + dy - 5 * u + Math.sin(t + u * 4) * 1.4;
      const rr = 1.6 + Math.sin(u * 3.1) * 0.8;
      l.ell(x, y, rr, rr, u > 0.3 ? 'r' : 'j');
    }
    gallopLeg(l, 10, 19 + dy, t + 0.5, false, 7, 'q', 'k');
    gallopLeg(l, 19, 19 + dy, t + Math.PI + 0.5, true, 7, 'q', 'k');
    l.ell(15, 17 + dy, 6.5, 3.8, 'j');
    l.ell(20.5, 16 + dy, 3.5, 3.6, 'j');
    l.poly([[18, 14 + dy], [22, 7 + dy], [25.5, 8 + dy], [24, 16 + dy]], 'j');
    l.ell(25, 8 + dy, 2.7, 2.5, 'j');
    l.poly([[25, 6.5 + dy], [30, 8 + dy], [30, 11 + dy], [25, 11 + dy]], 'j');
    gallopLeg(l, 12, 19 + dy, t, false, 7, 'j', 'k');
    gallopLeg(l, 21, 19 + dy, t + Math.PI, true, 7, 'j', 'k');
    l.replace('j', 'c', (x, y) => y >= 19 + dy && y <= 21 + dy && x >= 11 && x <= 23);
    l.replace('j', 'c', (x, y) => x >= 22 && x <= 24 && y >= 14 + dy && y <= 18 + dy);
    l.replace('j', 'q', (x, y) => y < 19 + dy && x > 9 && x < 21 && y > 14 + dy && (x + 2 * y) % 4 === 0);
    l.shade('j', 'q');
    l.line(23, 6 + dy, 21, 1 + dy, 'y').px(20, 3 + dy, 'y').px(19, 2 + dy, 'y');
    l.line(25, 6 + dy, 26, 1 + dy, 'y').px(27, 3 + dy, 'y');
    for (let i = 0; i <= 5; i++) {
      const u = i / 5;
      const len = 2 + ((i + f) % 3);
      const bx = 22 - 5 * u, by = 7 + dy + 7 * u;
      l.line(bx, by, bx - len, by - 1 - (i + f) % 2, 'r');
      l.px(bx - 1, by, 'y');
    }
    const bl = 1 + (f % 2);
    l.line(26, 11 + dy, 26 - bl, 12 + bl + dy, 'r');
  });
  layer(c, (l) => {
    const puffs = [[6, 28.5, 3], [11, 27.5, 3.5], [17, 27, 3.8], [23, 27.5, 3.5], [28, 28.5, 2.8]];
    puffs.forEach(([x, y, r], i) => l.ell(x, y, r + 0.45 * Math.sin(t + i * 1.7), r * 0.75, 'w'));
    l.replace('w', 'u', (x, y) => y >= 29);
    l.shade('w', 'u', 1, 1);
  });
  c.px(26, 8 + dy, 'k').px(26, 7 + dy, 'w');
  c.px(29, 9 + dy, 'q');
}, { trail: '#ffb23f' });

export default {
  'bone-dragon': boneDragon,
  pegasus,
  qilin,
};
