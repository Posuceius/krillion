import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { ORDER } from './spec.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let src = join(here, '..', '..', 'noillirk', 'avatar-sprites.js');
let out = join(here, 'contact-sheet.png');
let only = null;
let pages = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--part') src = resolve(args[++i]);
  else if (args[i] === '--out') out = resolve(args[++i]);
  else if (args[i] === '--only') only = args[++i].split(',');
  else if (args[i] === '--pages') pages = true;
}
const mod = await import(pathToFileURL(src).href + '?t=' + Date.now());
const SPRITES = mod.SPRITES ?? mod.default;

const FONT = {
  a: '010101111101101', b: '110101110101110', c: '011100100100011', d: '110101101101110', e: '111100110100111',
  f: '111100110100100', g: '011100101101011', h: '101101111101101', i: '111010010010111', j: '001001001101010',
  k: '101101110101101', l: '100100100100111', m: '101111111101101', n: '110101101101101', o: '010101101101010',
  p: '110101110100100', q: '010101101110011', r: '110101110101101', s: '011100010001110', t: '111010010010010',
  u: '101101101101111', v: '101101101101010', w: '101101111111101', x: '101101010101101', y: '101101010010010',
  z: '111001010100111', '-': '000000111000000', ' ': '000000000000000', '0': '111101101101111', '1': '010110010010111',
  '2': '110001010100111', '3': '110001010001110', '4': '101101111001001', '5': '111100110001110', '6': '011100111101111',
  '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
};

const S = 4;
const LIGHT = [0x9f, 0xd4, 0xf5];
const DARK = [0x0d, 0x0b, 0x1a];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

function sheet(keys, file) {
  const list = keys.filter((k) => SPRITES[k]);
  if (!list.length) return;
  const labelW = 110;
  const cell = (sz) => sz * S + 8;
  const maxFrames = Math.max(...list.map((k) => SPRITES[k].frames.length));
  const maxSz = Math.max(...list.map((k) => SPRITES[k].size));
  const W = labelW + 2 * maxFrames * cell(maxSz) + 16;
  const rowH = list.map((k) => cell(SPRITES[k].size) + 4);
  const H = rowH.reduce((a, b) => a + b, 0) + 8;
  const img = new Uint8Array(W * H * 3).fill(0x55);
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) img.set(c, (y * W + x) * 3); };
  const fill = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, c); };
  const text = (x, y, s) => {
    for (const ch of s.toLowerCase()) {
      const g = FONT[ch] ?? FONT[' '];
      for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j * 3 + i] === '1') fill(x + i * 2, y + j * 2, 2, 2, [255, 255, 255]);
      x += 8;
    }
  };
  let y = 4;
  list.forEach((k, idx) => {
    const sp = SPRITES[k];
    const c = cell(sp.size);
    text(4, y + 6, k);
    text(4, y + 22, `${sp.frames.length}f ${sp.size}${sp.hangs ? ' hang' : ''}`);
    [LIGHT, DARK].forEach((bg, b) => {
      const x0 = labelW + b * (maxFrames * cell(maxSz) + 8);
      sp.frames.forEach((fr, f) => {
        const x = x0 + f * c;
        fill(x, y, c - 4, c - 4, bg);
        if (sp.hangs) fill(x + 2 + (sp.size / 2) * S - 1, y, 2, 2 + S, b ? [200, 200, 200] : [80, 80, 80]);
        fr.forEach((r, j) => [...r].forEach((ch, i) => {
          if (ch === '.') return;
          fill(x + 2 + i * S, y + 2 + j * S, S, S, hex(sp.palette[ch]));
        }));
      });
    });
    y += rowH[idx];
  });
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let j = 0; j < H; j++) {
    raw[j * (W * 3 + 1)] = 0;
    Buffer.from(img.buffer, j * W * 3, W * 3).copy(raw, j * (W * 3 + 1) + 1);
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  console.log(`wrote ${file} (${W}x${H}, ${list.length} sprites)`);
}

const allKeys = [...ORDER.map((s) => s.key), ...Object.keys(SPRITES).filter((k) => !ORDER.some((s) => s.key === k))];
const keys = only ?? allKeys;
sheet(keys, out);
if (pages) {
  const per = 9;
  const present = keys.filter((k) => SPRITES[k]);
  for (let i = 0; i < present.length; i += per) sheet(present.slice(i, i + per), out.replace(/\.png$/, `-p${i / per + 1}.png`));
}
