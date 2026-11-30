import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import noillirkPrompts from '../prompts.js';

const dictionary = process.argv[2];
const mode = process.argv[3] ?? 'noillirk';
if (!dictionary || !['noillirk', 'krillion'].includes(mode)) {
  throw new Error('Provide the path to the WordNet 3.0 dict directory, optionally followed by noillirk or krillion.');
}
const krillionContent = new URL('../../krillion/content/', import.meta.url);
const prompts = mode === 'noillirk' ? noillirkPrompts : readdirSync(krillionContent)
  .filter(file => file.endsWith('.json')).sort()
  .flatMap(file => JSON.parse(readFileSync(new URL(file, krillionContent), 'utf8')))
  .map(prompt => ({ answers: prompt.tiers.flat().map(answer => answer.split('|')) }));

const partsOfSpeech = { n: 'noun', v: 'verb', a: 'adj', r: 'adv' };
const ignored = new Set('a an the and or of to for in on at with without from by as be is are was were am been being have has had do does did it its this that these those their them they she he her his my your our someone something people person you we i some another other any when one'.split(' '));
const entries = new Map();
const inflections = new Map();
const selected = new Map();
const words = new Set();

function normalise(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

function add(map, key, value) {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(value);
}

for (const [pos, name] of Object.entries(partsOfSpeech)) {
  const index = readFileSync(resolve(dictionary, `index.${name}`), 'utf8');
  for (const line of index.split('\n')) {
    if (!line || line[0] === ' ') continue;
    const fields = line.trim().split(/\s+/);
    const lemma = normalise(fields[0]);
    if (!lemma || !/^[a-z ]+$/.test(lemma)) continue;
    const count = Number(fields[2]);
    const pointerCount = Number(fields[3]);
    const offsets = fields.slice(6 + pointerCount, 6 + pointerCount + count);
    const taggedCount = Number(fields[5 + pointerCount]);
    entries.set(`${pos}:${lemma}`, { count, taggedCount, offsets });
    if (!lemma.includes(' ')) words.add(lemma);
  }
  const exceptions = readFileSync(resolve(dictionary, `${name}.exc`), 'utf8');
  for (const line of exceptions.trim().split('\n')) {
    const [form, ...lemmas] = line.trim().split(/\s+/).map(normalise);
    if (form) inflections.set(`${pos}:${form}`, lemmas);
    if (form && !form.includes(' ')) words.add(form);
  }
}

function roots(word, pos) {
  const candidates = [word, ...(inflections.get(`${pos}:${word}`) ?? [])];
  const suffixes = pos === 'n' ? [['s', ''], ['ses', 's'], ['xes', 'x'], ['zes', 'z'], ['ches', 'ch'], ['shes', 'sh'], ['men', 'man'], ['ies', 'y']]
    : pos === 'v' ? [['s', ''], ['ies', 'y'], ['es', 'e'], ['es', ''], ['ed', 'e'], ['ed', ''], ['ing', 'e'], ['ing', '']]
    : pos === 'a' ? [['er', ''], ['est', ''], ['er', 'e'], ['est', 'e']] : [];
  for (const [suffix, replacement] of suffixes) {
    if (word.endsWith(suffix) && word.length > suffix.length + 1) candidates.push(word.slice(0, -suffix.length) + replacement);
  }
  return [...new Set(candidates)].filter(candidate => entries.has(`${pos}:${candidate}`));
}

const answerTokens = new Set();
const corpusLemmas = new Set();
const answerForms = new Set();
for (const prompt of prompts) {
  for (const answer of prompt.answers.flat()) {
    const normalised = normalise(answer);
    if (mode === 'krillion') answerForms.add(normalised.replace(/^(?:a|an|the)\s+/, ''));
    const tokens = normalised.split(' ').filter(Boolean);
    tokens.filter(token => !ignored.has(token)).forEach(token => answerTokens.add(token));
    for (let i = 0; i < tokens.length; i++) {
      for (let length = 1; length <= 4 && i + length <= tokens.length; length++) {
        const term = tokens.slice(i, i + length).join(' ');
        if (length > 1 || !ignored.has(term)) corpusLemmas.add(term);
      }
    }
  }
}

for (const term of corpusLemmas) {
  for (const pos of Object.keys(partsOfSpeech)) {
    for (const root of roots(term, pos)) {
      const entry = entries.get(`${pos}:${root}`);
      for (const offset of entry.offsets) add(selected, pos, offset);
    }
  }
}

const synsetMaps = {};
for (const [pos, name] of Object.entries(partsOfSpeech)) {
  const selectedOffsets = selected.get(pos) ?? new Set();
  synsetMaps[pos] = new Map();
  const lines = readFileSync(resolve(dictionary, `data.${name}`), 'utf8').split('\n');
  for (const line of lines) {
    if (!line || line[0] === ' ') continue;
    const fields = line.split('|', 1)[0].trim().split(/\s+/);
    if (!selectedOffsets.has(fields[0])) continue;
    const count = parseInt(fields[3], 16);
    const lemmas = [];
    for (let i = 0; i < count; i++) {
      const lemma = normalise(fields[4 + i * 2].replace(/\([ap]\)$/i, ''));
      if (lemma && /^[a-z ]+$/.test(lemma) && !ignored.has(lemma)) lemmas.push(lemma);
    }
    const unique = [...new Set(lemmas)];
    if (unique.length > 1) synsetMaps[pos].set(fields[0], unique);
  }
}

const senses = new Map();
const sensePool = [];
const sensePoolOffsets = {};
for (const [pos, map] of Object.entries(synsetMaps)) {
  sensePoolOffsets[pos] = new Map();
  for (const [offset, wordsInSense] of map) {
    const poolIndex = sensePool.push(wordsInSense) - 1;
    sensePoolOffsets[pos].set(offset, poolIndex);
    for (const word of wordsInSense) {
      if (!senses.has(word)) senses.set(word, {});
      (senses.get(word)[pos] ??= []).push({ poolIndex, offset });
    }
  }
}

const counts = {};
for (const word of [...senses.keys()].sort()) {
  const posCounts = {};
  for (const pos of Object.keys(partsOfSpeech)) {
    const entry = entries.get(`${pos}:${word}`);
    if (entry) posCounts[pos] = entry.count;
  }
  counts[word] = posCounts;
}

const exceptions = {};
for (const [key, rootsForForm] of inflections) {
  const [pos, form] = key.split(':');
  const relevant = rootsForForm.filter(root => senses.has(root) || answerTokens.has(root));
  if (!relevant.length) continue;
  (exceptions[form] ??= {})[pos] = relevant;
}

function signatures(word) {
  return [word, ...Array.from({ length: word.length }, (_, index) => word.slice(0, index) + word.slice(index + 1))];
}
const answerSignatures = new Set([...answerTokens].filter(word => word.length >= 4).flatMap(signatures));
const knownWords = [...words].filter(word => word.length >= 4 && signatures(word).some(value => answerSignatures.has(value))).sort();

const sorted = object => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
const synsetIndices = Object.fromEntries([...senses].sort(([a], [b]) => a.localeCompare(b)).map(([word, byPos]) => [word,
  Object.fromEntries(Object.entries(byPos).map(([pos, items]) => {
    const offsets = entries.get(`${pos}:${word}`)?.offsets ?? [];
    items.sort((left, right) => offsets.indexOf(left.offset) - offsets.indexOf(right.offset));
    return [pos, items.map(item => item.poolIndex)];
  }))]));
const licensePath = mode === 'noillirk' ? 'assets/licenses/WORDNET-LICENSE.txt' : 'public/licenses/WORDNET-LICENSE.txt';
const primaryNounSynsets = {};
const auditedPrimaryNouns = new Set(['scissors']);
if (mode === 'krillion') {
  for (const word of [...senses.keys()].sort()) {
    const entry = entries.get(`n:${word}`);
    if (!entry || (entry.count > 1 && entry.taggedCount === 0 && !auditedPrimaryNouns.has(word))) continue;
    const firstOffset = entry.offsets[0];
    const firstSense = synsetMaps.n.get(firstOffset);
    if (firstSense?.includes(word)) primaryNounSynsets[word] = sensePoolOffsets.n.get(firstOffset);
  }
}
const noillirkOutput = `// Generated from Princeton WordNet 3.0. See ${licensePath}.\n` +
  `const sensePool = ${JSON.stringify(sensePool)};\n` +
  `const index = ${JSON.stringify(synsetIndices)};\n` +
  `export const synsets = Object.fromEntries(Object.entries(index).map(([lemma, senses]) => [lemma, Object.fromEntries(Object.entries(senses).map(([pos, ids]) => [pos, ids.map(id => sensePool[id])]))]));\n` +
  `export const senseCounts = ${JSON.stringify(counts)};\n` +
  `export const exceptions = ${JSON.stringify(sorted(exceptions))};\n` +
  `export const knownWords = ${JSON.stringify(knownWords)};\n`;

const compactGroups = [];
const compactGroupIndices = new Map();
const compactEntries = {};
if (mode === 'krillion') {
  const relevantGroups = new Set([...answerForms].flatMap(lemma => {
    const id = primaryNounSynsets[lemma];
    return id === undefined ? [] : [id];
  }));
  for (const [lemma, originalId] of Object.entries(primaryNounSynsets)) {
    if (!relevantGroups.has(originalId)) continue;
    if (!compactGroupIndices.has(originalId)) {
      compactGroupIndices.set(originalId, compactGroups.push(sensePool[originalId]) - 1);
    }
    const entry = counts[lemma];
    const flags = (entry.a ? 1 : 0) | (entry.r ? 2 : 0);
    compactEntries[lemma] = flags
      ? [compactGroupIndices.get(originalId), entry.n, flags]
      : [compactGroupIndices.get(originalId), entry.n];
  }
}
const krillionOutput = `// Generated from Princeton WordNet 3.0. See ${licensePath}.\n` +
  `const groups = ${JSON.stringify(compactGroups)};\n` +
  `const entries = ${JSON.stringify(compactEntries)};\n` +
  `export const primaryNounSynsets = Object.fromEntries(Object.entries(entries).map(([lemma, [id]]) => [lemma, groups[id]]));\n` +
  `export const synsets = Object.fromEntries(Object.entries(primaryNounSynsets).map(([lemma, group]) => [lemma, { n: [group] }]));\n` +
  `export const senseCounts = Object.fromEntries(Object.entries(entries).map(([lemma, [, n, flags = 0]]) => [lemma, { n, a: flags & 1, r: (flags & 2) >> 1 }]));\n`;
const output = mode === 'noillirk' ? noillirkOutput : krillionOutput;
const destination = mode === 'noillirk' ? '../wordnet-index.js' : '../../krillion/src/data/wordnet-index.js';
writeFileSync(new URL(destination, import.meta.url), output);
console.log(JSON.stringify({ prompts: prompts.length, tokens: answerTokens.size, corpusLemmas: corpusLemmas.size,
  indexedLemmas: senses.size, selectedSenses: Object.values(synsetMaps).reduce((sum, map) => sum + map.size, 0),
  exceptions: Object.keys(exceptions).length, knownWords: knownWords.length, bytes: Buffer.byteLength(output) }));
