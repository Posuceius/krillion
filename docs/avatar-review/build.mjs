import { readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { ORDER } from './spec.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const partsDir = join(here, 'parts');
const all = {};
for (const f of readdirSync(partsDir).filter((f) => f.endsWith('.mjs')).sort()) {
  const mod = await import(pathToFileURL(join(partsDir, f)).href + '?t=' + Date.now());
  for (const [k, v] of Object.entries(mod.default)) {
    if (all[k]) throw new Error(`duplicate sprite ${k} in ${f}`);
    all[k] = v;
  }
}
const keys = ORDER.map((s) => s.key).filter((k) => all[k]);
const extra = Object.keys(all).filter((k) => !ORDER.some((s) => s.key === k));
if (extra.length) throw new Error('unknown keys: ' + extra.join(', '));

const q = (s) => `'${s}'`;
const key = (k) => (/^[a-z]+$/.test(k) ? k : q(k));
let out = 'export const SPRITES = {\n';
for (const k of keys) {
  const s = all[k];
  out += `  ${key(k)}: {\n`;
  out += `    size: ${s.size},\n`;
  out += `    hangs: ${s.hangs},\n`;
  out += `    trail: ${s.trail ? q(s.trail) : 'null'},\n`;
  out += `    palette: { ${Object.entries(s.palette).map(([c, v]) => `${/^[a-zA-Z_$]$/.test(c) ? c : q(c)}: ${q(v)}`).join(', ')} },\n`;
  out += `    frames: [\n`;
  for (const fr of s.frames) {
    out += `      [\n`;
    for (const r of fr) out += `        ${q(r)},\n`;
    out += `      ],\n`;
  }
  out += `    ],\n  },\n`;
}
out += '};\n';
const target = join(here, '..', '..', 'noillirk', 'avatar-sprites.js');
writeFileSync(target, out);
console.log(`wrote ${keys.length} sprites to ${target}; missing: ${ORDER.filter((s) => !all[s.key]).map((s) => s.key).join(', ') || 'none'}`);
