import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { ORDER } from './spec.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const pi = process.argv.indexOf('--part');
const part = pi > 0 ? process.argv[pi + 1] : null;
const file = part ? join(process.cwd(), part) : join(here, '..', '..', 'noillirk', 'avatar-sprites.js');
const src = readFileSync(file, 'utf8');
const errs = [];
if (!part && /\/\/|\/\*/.test(src.replace(/'[^']*'/g, "''"))) errs.push('file contains comments');
const mod = await import(pathToFileURL(file).href + '?t=' + Date.now());
const SPRITES = mod.SPRITES ?? mod.default;
for (const s of ORDER) {
  if (part && !SPRITES[s.key]) continue;
  const sp = SPRITES[s.key];
  if (!sp) { errs.push(`${s.key}: missing`); continue; }
  if (sp.size !== s.size) errs.push(`${s.key}: size ${sp.size} != ${s.size}`);
  if (sp.hangs !== s.hangs) errs.push(`${s.key}: hangs ${sp.hangs} != ${s.hangs}`);
  if (sp.trail !== null && !/^#[0-9a-fA-F]{6}$/.test(sp.trail)) errs.push(`${s.key}: bad trail ${sp.trail}`);
  if (!Array.isArray(sp.frames) || sp.frames.length !== s.frames) errs.push(`${s.key}: frames ${sp.frames?.length} != ${s.frames}`);
  for (const [c, v] of Object.entries(sp.palette)) {
    if (c.length !== 1 || c === '.') errs.push(`${s.key}: bad palette key ${c}`);
    if (!/^#[0-9a-fA-F]{6}$/.test(v)) errs.push(`${s.key}: bad colour ${c}=${v}`);
  }
  const used = new Set();
  (sp.frames || []).forEach((fr, i) => {
    if (fr.length !== sp.size) errs.push(`${s.key} f${i}: ${fr.length} rows`);
    fr.forEach((r, j) => {
      if (r.length !== sp.size) errs.push(`${s.key} f${i} r${j}: ${r.length} chars`);
      for (const ch of r) {
        if (ch === '.') continue;
        used.add(ch);
        if (!(ch in sp.palette)) errs.push(`${s.key} f${i} r${j}: char '${ch}' not in palette`);
      }
    });
    if (i > 0 && fr.join('') === sp.frames[0].join('')) errs.push(`${s.key} f${i}: identical to frame 0`);
  });
  const unused = Object.keys(sp.palette).filter((c) => !used.has(c));
  if (unused.length) errs.push(`${s.key}: unused palette keys ${unused.join('')}`);
  if (Object.keys(sp.palette).length > 12) errs.push(`${s.key}: palette too big (${Object.keys(sp.palette).length})`);
}
const extra = Object.keys(SPRITES).filter((k) => !ORDER.some((s) => s.key === k));
if (extra.length) errs.push('extra keys: ' + extra.join(', '));
if (errs.length) { console.log(errs.join('\n')); console.log(`FAIL (${errs.length})`); process.exit(1); }
console.log(`OK: ${Object.keys(SPRITES).length} sprites valid`);
