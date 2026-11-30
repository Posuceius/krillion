import { sprite } from '../lib.mjs';

const BOB = [0, -1, 0, 1];

function skyDragon(c, f) {
  const tipY = [2, 8, 15, 8][f];
  const tipX = [9, 4, 6, 4][f];
  c.poly([[11, 17], [19, 16], [tipX + 6, tipY + 1], [tipX, tipY]], 'm');
  c.line(18, 16, tipX + 1, tipY, 'd');
  c.ell(14, 19, 7, 4.5, 'g');
  c.poly([[17, 17], [22, 9], [26, 11], [22, 20]], 'g');
  c.ell(24.5, 10, 3.5, 3, 'g');
  c.rect(25, 9, 5, 4, 'g');
  c.px(30, 10, 'g');
  const tw = [0, 1, 0, -1][f];
  c.ell(7.5, 21, 3, 2.5, 'g');
  c.ell(4.5, 22 + tw, 2.2, 2, 'g');
  c.ell(2.5, 20.5 + tw, 1.5, 1.5, 'g');
  c.poly([[1, 20 + tw], [2.5, 16 + tw], [4, 20 + tw]], 'd');
  c.rect(11, 22, 2, 3, 'g');
  c.rect(17, 22, 2, 3, 'g');
  c.replace('g', 'b', (x, y) => y >= 21 && x >= 9 && x <= 20);
  c.replace('g', 'b', (x, y) => x >= 20 && x <= 22 && y >= 15 && y <= 19 && x - y > 2);
  c.shade('g', 'd', 1, 1);
  c.line(23, 8, 21, 4, 'h');
  c.line(25, 8, 25, 5, 'h');
  for (const x of [10, 13, 16]) c.px(x, 14, 'd');
  c.px(19, 14, 'd');
  c.outline('o');
  c.rect(25, 9, 2, 2, 'k');
  c.px(25, 9, 'w');
  c.px(29, 12, 'o').px(28, 12, 'o');
  c.px(29, 9, 'o');
  if (f % 2 === 1) c.px(31, 9, 'r').px(31, 11, 'r');
  c.shift(0, BOB[f]);
}

function comet(c, f) {
  const w = [0, 1, 2, 1][f];
  c.poly([[22, 9], [6, 7 - w], [0, 12 + w], [2, 16], [0, 20 - w], [6, 25 + w], [22, 23]], 't');
  c.poly([[22, 11], [8, 11], [3, 16], [8, 21], [22, 21]], 'u');
  c.poly([[22, 13], [12, 14], [8, 16], [12, 18], [22, 19]], 'w');
  const sp = [[4, 5], [1, 9], [3, 26], [0, 23], [6, 3], [2, 28]];
  sp.forEach(([x, y], i) => { if ((i + f) % 3 !== 0) c.px(x, y, 't'); });
  c.ell(22.5, 16, 7, 7, 'c');
  c.shade('c', 's', 1, 1);
  c.outline('o');
  c.px(19, 12, 'w').px(20, 11, 'w');
  c.rect(23, 14, 2, 2, 'o');
  c.rect(26, 14, 2, 2, 'o');
  if (f === 2) { c.rect(23, 14, 2, 2, 'c').rect(26, 14, 2, 2, 'c'); c.line(23, 15, 24, 15, 'o'); c.line(26, 15, 27, 15, 'o'); }
  else { c.px(23, 14, 'w'); c.px(26, 14, 'w'); }
  c.line(24, 18, 27, 18, 'o');
  c.px(23, 17, 'o').px(28, 17, 'o');
  c.px(22, 17, 'p').px(29, 17, 'p');
}

function thunderbird(c, f) {
  const tips = [[7, 1], [3, 9], [6, 28], [3, 9]][f];
  const [tx, ty] = tips;
  c.poly([[3, 13], [10, 15], [10, 20], [3, 22], [5, 17.5]], 'd');
  c.ell(16, 17.5, 7, 4.5, 'b');
  c.ell(23.5, 13, 3.6, 3.4, 'b');
  c.poly([[19, 15], [22, 11], [25, 15], [22, 19]], 'b');
  c.replace('b', 'l', (x, y) => y >= 19 && x >= 14);
  c.shade('b', 'd', 1, 1);
  c.rect(14, 22, 1, 2, 'y').rect(18, 22, 1, 2, 'y');
  c.poly([[12, 16], [20, 15], [tx + 7, ty + (ty < 16 ? 2 : -3)], [tx, ty], [tx + 2, ty + (ty < 16 ? 5 : -6)]], 'b');
  c.replace('b', 'd', (x, y) => (ty < 16 ? y < 15 : y > 18) && ((x + y) % 4 === 0) && Math.abs(y - 17) > 3);
  const mx = (tx + 16) / 2, my = (ty + 16) / 2;
  c.line(16, 16, mx, my + 1, 'y');
  c.line(mx, my + 1, mx - 1, my - 1, 'y');
  c.line(mx - 1, my - 1, tx + 2, ty + (ty < 16 ? 2 : -2), 'y');
  c.poly([[25, 11], [30, 12.5], [29, 15], [25, 15]], 'a');
  c.line(22, 10, 19, 7, 'y');
  c.line(23, 10, 22, 6, 'y');
  c.outline('o');
  c.rect(24, 12, 2, 2, 'k');
  c.px(24, 12, 'w');
  c.px(29, 14, 'o');
  c.shift(0, BOB[f] * (f === 2 ? -1 : 1));
}

function moonCow(c, f) {
  const r = [0, 1, 0, -1][f];
  c.ell(16, 23, 12, 7, 'y');
  c.ell(16, 20 - 0.5, 11, 5.5, '.');
  c.replace('y', 'm', (x, y) => y >= 27 || x >= 25);
  c.ell(14, 16, 7, 4.5, 'w');
  c.ell(23.5, 12, 3.5, 3.2, 'w');
  c.poly([[18, 15], [21, 10], [25, 12], [22, 17]], 'w');
  c.ell(26, 14.5, 2.4, 1.7, 'p');
  const leg = f % 2;
  c.rect(17, 19, 2, 4 + leg, 'w');
  c.rect(20, 19, 2, 5 - leg, 'w');
  c.rect(9, 19, 2, 3, 'w');
  c.line(7, 15, 4, 17 + r, 'w');
  c.px(3, 18 + r, 'o').px(4, 18 + r, 'o').px(3, 17 + r, 'o');
  c.shade('w', 'g', 1, 1);
  c.line(21, 9, 20, 7, 'h');
  c.line(24, 9, 25, 7, 'h');
  c.px(19, 10, 'g');
  c.outline('o');
  c.rect(11, 13, 3, 2, 'o');
  c.rect(15, 16, 2, 2, 'o');
  c.px(10, 17, 'o');
  c.rect(20, 11, 2, 2, 'o');
  if (f === 3) c.line(23, 12, 24, 12, 'o');
  else { c.rect(23, 11, 2, 2, 'o'); c.px(23, 11, 'w'); }
  c.px(26, 14, 'o').px(27, 15, 'o');
  c.rect(17, 23 + leg, 2, 1, 'o');
  c.shift(0, [0, -1, 1, 0][f]);
}

function blackHole(c, f) {
  const band = (x, y) => {
    const a = Math.atan2((y + 0.5 - 16) * 2.5, x + 0.5 - 16);
    const k = Math.floor(((a / (2 * Math.PI)) * 8 + f / 2 + 8) % 4);
    return ['r', 'y', 'r', 'p'][k];
  };
  const ring = (front) => {
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) {
        const dx = (x + 0.5 - 16) / 15, dy = (y + 0.5 - 16.5) / 5;
        const ix = (x + 0.5 - 16) / 9.5, iy = (y + 0.5 - 16.5) / 2.6;
        const inRing = dx * dx + dy * dy <= 1 && ix * ix + iy * iy > 1;
        if (inRing && (front ? y >= 16 : y < 16)) c.px(x, y, band(x, y));
      }
  };
  ring(false);
  c.ell(16, 15, 8, 8, 'v');
  c.ell(16, 15, 6.6, 6.6, 'k');
  ring(true);
  c.outline('o');
  const look = [0, 1, 0, -1][f];
  c.rect(12, 11, 3, 3, 'w').rect(18, 11, 3, 3, 'w');
  c.px(13 + look, 12, 'o').px(19 + look, 12, 'o');
  if (f === 2) { c.rect(12, 11, 3, 3, 'k').rect(18, 11, 3, 3, 'k'); c.line(12, 12, 14, 12, 'w'); c.line(18, 12, 20, 12, 'w'); }
  const sp = [[3, 6], [28, 5], [26, 26], [5, 25]];
  c.px(sp[f][0], sp[f][1], 'w');
  c.px(sp[(f + 2) % 4][0], sp[(f + 2) % 4][1], 'v');
}

function nuke(c, f) {
  c.ell(16, 16, 10, 6.5, 'g');
  c.poly([[4, 13], [8, 11], [8, 21], [4, 19]], 'g');
  c.replace('g', 'r', (x) => x >= 23);
  c.rect(18, 9, 2, 14, 'y');
  c.replace('y', '.', (x, y) => { const dx = (x + 0.5 - 16) / 10, dy = (y + 0.5 - 16) / 6.5; return dx * dx + dy * dy > 1; });
  c.poly([[5, 13], [3, 6], [7, 6], [11, 11]], 'd');
  c.poly([[5, 19], [3, 26], [7, 26], [11, 21]], 'd');
  c.rect(2, 15, 2, 3, 'd');
  c.replace('g', 'l', (x, y) => y <= 12 && x >= 9 && x <= 22);
  c.shade('g', 'd', 1, 1);
  c.shade('r', 'q', 1, 1);
  const fl = [[0, 14, 2, 5], [0, 13, 2, 7], [0, 15, 2, 3], [0, 14, 2, 5]][f];
  c.rect(...fl, 'f');
  c.rect(1, 15, 1, 3, 'y');
  if (f === 1) c.px(0, 16, 'y');
  c.outline('o');
  c.rect(21, 12, 3, 3, 'w').rect(25, 12, 3, 3, 'w');
  c.replace('r', 'w', (x, y) => x >= 25 && x <= 27 && y >= 12 && y <= 14);
  const pp = [[1, 1], [2, 1], [1, 2], [0, 1]][f];
  c.px(21 + pp[0], 12 + pp[1], 'k');
  c.px(25 + pp[0], 12 + [1, 0, 2, 1][f], 'k');
  c.line(21, 18, 26, 18, 'o');
  c.px(20, 17, 'o').px(27, 17, 'o');
  c.rect(22, 19, 2, 1, 'r');
  c.shift(0, BOB[f]);
}

export default {
  'sky-dragon': sprite(32, { g: '#4fc36b', d: '#2b8547', b: '#f4e58e', m: '#9a7cf0', h: '#fff1c2', k: '#1a0f1f', w: '#ffffff', r: '#ff6a3d' }, 4, skyDragon, { trail: '#7cf0a0' }),
  comet: sprite(32, { c: '#eef8ff', s: '#a9cdea', t: '#3d8bff', u: '#6fdcff', w: '#ffffff', p: '#ff9ec4' }, 4, comet, { trail: '#9be7ff' }),
  thunderbird: sprite(32, { b: '#3b6fd8', d: '#22408f', l: '#8fb8ff', y: '#ffe14d', a: '#ffa630', k: '#1a0f1f', w: '#ffffff' }, 4, thunderbird, { trail: '#ffe14d' }),
  'moon-cow': sprite(32, { w: '#ffffff', g: '#c3c3d6', p: '#ffb3c7', y: '#ffe680', m: '#e0b84a', h: '#f3e2b0' }, 4, moonCow, { trail: '#fff2a8' }),
  'black-hole': sprite(32, { k: '#0b0612', v: '#a46bff', p: '#7a3df0', r: '#ff8a3d', y: '#ffe066', w: '#ffffff' }, 4, blackHole, { trail: '#a46bff' }),
  'tactical-nuke': sprite(32, { g: '#a3b86c', d: '#6f8a45', l: '#d6e6a0', r: '#ff5a4a', q: '#c23a3a', y: '#ffd23f', f: '#ff9a2e', w: '#ffffff', k: '#1a0f1f' }, 4, nuke, { trail: '#ffb347' }),
};
