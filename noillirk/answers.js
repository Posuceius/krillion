import { synsets, exceptions, senseCounts, knownWords } from './wordnet-index.js';
import { isWholePhraseSynonym } from '../shared/wordnet.js';

const knownWordSet = new Set(knownWords);

const equivalents = new Map([
  ['tv', 'television'], ['telly', 'television'], ['cell phone', 'phone'],
  ['mobile phone', 'phone'], ['mobile', 'phone'], ['flat screen tv', 'television'],
  ['flat screen television', 'television'], ['wash cloth', 'towel'], ['washcloth', 'towel'],
]);
const wordEquivalents = new Map([
  ['movie', 'film'], ['movies', 'film'], ['films', 'film'],
  ['showing', 'session'], ['showings', 'session'], ['screening', 'session'], ['theater', 'cinema'],
  ['theatre', 'cinema'], ['reserve', 'book'], ['purchase', 'buy'], ['different', 'another'],
  ['photograph', 'photo'], ['photographs', 'photo'], ['notepad', 'notebook'],
]);
const specific = new Map([
  ['queen size bed', 'bed'], ['king size bed', 'bed'], ['tea kettle', 'kettle'],
  ['laptop computer', 'laptop'], ['plastic raincoat', 'raincoat'],
  ['plastic shopping bag', 'plastic bag'], ['group photo', 'photo'],
  ['eat lunch', 'eat'], ['eat dinner', 'eat'], ['eat breakfast', 'eat'],
]);
const telephoneRecipients = new Set(['reception', 'receptionist', 'doctor', 'dentist', 'courier', 'company', 'friend', 'neighbour', 'neighbor', 'family', 'parent', 'staff', 'police', 'taxi']);
const irregular = new Map([
  ['went', 'go'], ['gone', 'go'], ['saw', 'see'], ['seen', 'see'],
  ['took', 'take'], ['taken', 'take'], ['bought', 'buy'], ['children', 'child'],
  ['men', 'man'], ['women', 'woman'], ['people', 'person'], ['feet', 'foot'],
]);

export function normaliseAnswer(text) {
  return text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\bt[\W_]*v\b/gi, 'tv')
    .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    .replace(/^(?:a|an|the)\s+/, '');
}

function phrase(text) {
  let value = text.replace(/^(?:i would|i will|i can|id|i d|please)\s+/, '')
    .replace(/\bfront desk\b/g, 'reception')
    .replace(/\bwater proof\b/g, 'waterproof')
    .replace(/\bair (?:conditioner|conditioning)\b/g, 'air con')
    .replace(/\btelevision set\b/g, 'television')
    .replace(/^go through\b/, 'search')
    .replace(/^switch topics?$/, 'change subject')
    .replace(/^(?:buy|purchase) (?:a |the )?shopping bag$/, 'buy bag')
    .replace(/^let (?:the )?other person\b/, 'let them')
    .replace(/^listen to loud music$/, 'listen to music')
    .replace(/^(?:turn|switch) (.+) (on|off)$/, 'turn $2 $1')
    .replace(/^switch (on|off) /, 'turn $1 ')
    .replace(/\bflat screen (?:tv|television)\b/g, 'television')
    .replace(/\bwash ?cloths?\b/g, 'towel')
    .replace(/\b(?:a|an|the|my|your|our|their)\b/g, ' ').replace(/\s+/g, ' ').trim();
  value = equivalents.get(value) ?? value;
  const raw = value.split(' ');
  const media = raw.some(word => ['movie', 'movies', 'film', 'films'].includes(word));
  const words = raw.map((word, index) => {
    if (index === 0 && telephoneRecipients.has(raw[1]) && (word === 'phone' || word === 'ring')) return 'call';
    if (index === 0 && media && ['watch', 'watching', 'watched', 'see', 'seeing'].includes(word)) return 'see';
    if (index > 0 && word === 'receptionist' && ['ask', 'call', 'phone', 'ring'].includes(raw[0])) return 'reception';
    if (word === 'replacement' && raw.some(term => ['reception', 'receptionist'].includes(term)) && raw.includes('for')) return 'another';
    return wordEquivalents.get(word) ?? word;
  });
  return words.filter((word, index) => !(['it', 'them'].includes(word) && index > 0 && index < words.length - 1));
}

function variants(word) {
  const found = new Set([word]);
  if (irregular.has(word)) found.add(irregular.get(word));
  for (const lemmas of Object.values(exceptions[word] ?? {})) for (const lemma of lemmas) found.add(lemma);
  if (word.length > 4 && /(?:ches|shes|xes|zes)$/.test(word)) found.add(word.slice(0, -2));
  else if (word.length > 4 && word.endsWith('ies')) found.add(`${word.slice(0, -3)}y`);
  else if (word.length > 3 && word.endsWith('s') && !/(?:ss|us|is)$/.test(word)) found.add(word.slice(0, -1));
  if (word.length >= 6 && word.endsWith('ing')) {
    const stem = word.slice(0, -3);
    found.add(stem);
    if (/(.)\1$/.test(stem)) found.add(stem.slice(0, -1));
    found.add(`${stem}e`);
  }
  if (word.length >= 5 && word.endsWith('ed')) {
    const stem = word.slice(0, -2);
    found.add(stem);
    found.add(word.slice(0, -1));
    if (/(.)\1$/.test(stem)) found.add(stem.slice(0, -1));
  }
  for (const item of [...found]) if (wordEquivalents.has(item)) found.add(wordEquivalents.get(item));
  return found;
}

function sameWord(a, b) {
  const left = variants(a);
  for (const item of variants(b)) if (left.has(item)) return true;
  return false;
}

function oneEditApart(a, b) {
  if (a[0] !== b[0] || Math.abs(a.length - b.length) > 1 || a.includes(b) || b.includes(a)) return false;
  if (a.length === b.length) {
    const differences = [...a].flatMap((letter, index) => letter === b[index] ? [] : [index]);
    if (differences.length === 2 && differences[1] === differences[0] + 1 &&
        a[differences[0]] === b[differences[1]] && a[differences[1]] === b[differences[0]]) return true;
  }
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (a.length < b.length) j++;
    else { i++; j++; }
  }
  return edits + (i < a.length || j < b.length ? 1 : 0) <= 1;
}

function directSynonym(a, b, index) {
  if (['call:phone', 'phone:call', 'see:watch', 'watch:see'].includes(`${a}:${b}`)) return false;
  const allowed = index === 0 ? ['v', 'n', 'a'] : ['n', 'a', 'v'];
  for (const left of variants(a)) for (const right of variants(b)) {
    if (allowed.some(pos => (senseCounts[left]?.[pos] === 1 || senseCounts[right]?.[pos] === 1) &&
      (synsets[left]?.[pos] ?? []).some(sense => sense.includes(right)))) return true;
  }
  return false;
}

function comparable(input, candidate, mode) {
  if (mode === 'synonym') {
    const left = input.join(' '), right = candidate.join(' ');
    if ((input.length !== candidate.length || input.length === 1) &&
        isWholePhraseSynonym(left, right, synsets, senseCounts)) return true;
  }
  if (input.length !== candidate.length) return false;
  let differences = 0;
  let anchors = 0;
  for (let i = 0; i < input.length; i++) {
    if (sameWord(input[i], candidate[i])) {
      if (!['to', 'for', 'of', 'at', 'on', 'with', 'another'].includes(input[i])) anchors++;
      continue;
    }
    differences++;
    if (differences > 1) return false;
    if (mode === 'synonym' && directSynonym(input[i], candidate[i], i)) continue;
    if (mode === 'typo' && input[i].length >= 6 && candidate[i].length >= 6 &&
        ![...variants(input[i])].some(word => knownWordSet.has(word)) && oneEditApart(input[i], candidate[i])) continue;
    return false;
  }
  return mode === 'inflection' ? differences === 0 : differences === 1 && (mode === 'typo' && input.length === 1 || anchors > 0);
}

function sessionShortcut(words) {
  return words.length === 3 && ['book', 'choose'].includes(words[0]) &&
    ['later', 'another'].includes(words[1]) && words[2] === 'session' ? words.slice(1) : words;
}

export function matchAnswer(answer, choices) {
  const input = normaliseAnswer(answer);
  if (!input) return null;
  const candidates = choices.map(aliases => aliases.map(normaliseAnswer));
  const ranksFor = predicate => candidates.flatMap((forms, rank) => forms.some(predicate) ? [rank] : []);
  let ranks = ranksFor(form => form === input);
  if (ranks.length) return ranks.length === 1 ? { rank: ranks[0], label: choices[ranks[0]][0] } : null;
  if (/\b(?:not|no|never|except|or|and)\b/.test(input)) return null;
  const query = sessionShortcut(phrase(specific.get(input) ?? input));
  for (const mode of ['inflection', 'synonym', 'typo']) {
    ranks = ranksFor(form => comparable(query, sessionShortcut(phrase(form)), mode));
    if (ranks.length > 1) return null;
    if (ranks.length === 1) {
      const rank = ranks[0];
      if (mode === 'synonym' && query.length === 1 && candidates.some((forms, index) =>
        index !== rank && forms.some(form => {
          const words = phrase(form);
          return words.length > 1 && words.some(word => sameWord(word, query[0]));
        }))) return null;
      if (mode === 'typo') {
        const matched = candidates[rank].map(form => sessionShortcut(phrase(form)))
          .filter(form => comparable(query, form, mode));
        const duplicates = ranksFor(form => matched.some(target => comparable(sessionShortcut(phrase(form)), target, 'inflection')));
        if (duplicates.length > 1) return null;
      }
      return { rank, label: choices[rank][0] };
    }
  }
  return null;
}
