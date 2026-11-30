import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const contentDir = join(here, '..', 'content');
const CATS = ['general', 'geography', 'movies', 'sports', 'words'];

function norm(s) {
  return String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function cleanPrompt(p) {
  const seen = new Set();
  const tiers = p.tiers.map(tier => {
    const cleanedTier = [];
    for (const entry of tier) {
      const forms = [];
      for (const raw of entry.split('|')) {
        const trimmed = raw.trim();
        const k = norm(trimmed);
        if (!trimmed || !k || seen.has(k)) continue;
        seen.add(k);
        forms.push(trimmed);
      }
      if (forms.length) cleanedTier.push(forms.join('|'));
    }
    return cleanedTier;
  });
  return { id: p.id.trim(), text: p.text.trim(), tiers };
}

const globalSeenIds = new Set();
const globalSeenTexts = new Set();

for (const cat of CATS) {
  const basePath = join(contentDir, `${cat}.json`);
  const extraPath = join(contentDir, `extra-${cat}.json`);
  const base = JSON.parse(readFileSync(basePath, 'utf8'));
  const extra = existsSync(extraPath) ? JSON.parse(readFileSync(extraPath, 'utf8')) : [];

  const merged = [];
  for (const p of [...base, ...extra]) {
    const textKey = p.text.trim().toLowerCase();
    if (globalSeenIds.has(p.id) || globalSeenTexts.has(textKey)) continue;
    const cleaned = cleanPrompt(p);
    if (cleaned.tiers.length !== 6 || cleaned.tiers.some(t => t.length === 0)) {
      console.warn(`Skipping ${p.id}: empty tier after dedup`);
      continue;
    }
    globalSeenIds.add(cleaned.id);
    globalSeenTexts.add(textKey);
    merged.push(cleaned);
  }

  writeFileSync(basePath, JSON.stringify(merged, null, 2) + '\n');
  if (existsSync(extraPath)) unlinkSync(extraPath);
  const totalEntries = merged.reduce((s, p) => s + p.tiers.flat().length, 0);
  console.log(`${cat}: ${merged.length} prompts, ${totalEntries} entries (avg ${(totalEntries / merged.length).toFixed(1)})`);
}
