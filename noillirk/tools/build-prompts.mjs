import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { normaliseAnswer } from '../answers.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const contentDir = join(root, 'content');

const VALID_DIFFICULTIES = new Set(['very easy', 'easy', 'medium', 'hard', 'very hard']);

function cleanPrompt(p) {
  const seenForms = new Set();
  const answers = p.answers.slice(0, 9).map(group => {
    const cleaned = [];
    for (const form of group) {
      const norm = normaliseAnswer(form);
      if (!norm || seenForms.has(norm)) continue;
      seenForms.add(norm);
      cleaned.push(form.trim());
    }
    return cleaned.length ? cleaned : [group[0].trim()];
  });

  const out = {
    id: p.id.trim(),
    text: p.text.trim(),
    difficulty: VALID_DIFFICULTIES.has(p.difficulty) ? p.difficulty : 'medium',
    answers,
  };

  if (p.offBoard) {
    const offBoard = {};
    for (const tier of ['kite', 'treetop', 'grounded']) {
      const groups = [];
      for (const group of p.offBoard[tier] ?? []) {
        const cleaned = [];
        for (const form of group) {
          const norm = normaliseAnswer(form);
          if (!norm || seenForms.has(norm)) continue;
          seenForms.add(norm);
          cleaned.push(form.trim());
        }
        if (cleaned.length) groups.push(cleaned);
      }
      if (groups.length) offBoard[tier] = groups;
    }
    if (Object.keys(offBoard).length) out.offBoard = offBoard;
  }

  return out;
}

const source = JSON.parse(readFileSync(join(contentDir, 'all-prompts.json'), 'utf8'));
const seenIds = new Set();
const seenTexts = new Set();
const finalPrompts = [];

for (const raw of source) {
  if (!raw?.id || !raw?.text || !Array.isArray(raw.answers) || raw.answers.length !== 9) continue;
  const textKey = raw.text.trim().toLowerCase();
  if (seenIds.has(raw.id) || seenTexts.has(textKey)) continue;
  seenIds.add(raw.id);
  seenTexts.add(textKey);
  finalPrompts.push(cleanPrompt(raw));
}

const outPath = join(root, 'prompts.js');
writeFileSync(outPath, `export default ${JSON.stringify(finalPrompts)};\n`);

const withOffBoard = finalPrompts.filter(p => p.offBoard).length;
const totalAnswers = finalPrompts.reduce((sum, p) => {
  const b = p.answers.length;
  const o = p.offBoard ? Object.values(p.offBoard).reduce((s, l) => s + l.length, 0) : 0;
  return sum + b + o;
}, 0);
console.log(`Wrote ${finalPrompts.length} prompts (${Math.floor(finalPrompts.length / 7)} daily cycles), ${withOffBoard} with offBoard, ${totalAnswers} total answer groups.`);
