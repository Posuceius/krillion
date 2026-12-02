/**
 * Owns zero-Range static JSON shard fetching, in-memory indexing, human-friendly answer matching, tier sampling, and search.
 * Does not manage round timers, localStorage persistence, or React UI state.
 */
import {
  expandAbbreviations,
  generateQueryCandidates,
  levenshtein,
  normalizeAnswer,
  normalizeRomanNumerals,
  pluralVariants,
  stripLeadingArticle,
} from '../domain/matcher';
import { ACCEPTED_TIER_ORDER, TIERS } from '../domain/tiers';
import type { AcceptedTierId, MatchResult, PromptMeta } from '../domain/types';
import { CONTENT, PROMPT_MANIFEST } from './manifest';
import { isWholePhraseSynonym } from '../../../shared/wordnet.js';

export const PROMPT_META_BY_ID: Record<string, PromptMeta> = Object.fromEntries(
  PROMPT_MANIFEST.map((m) => [m.id, m])
);

export type RawEntry = [canonical: string, tierIdx: number, extraForms?: string[]];

interface IndexedEntry {
  rank: number;
  canonical: string;
  tierIdx: number;
}

interface FuzzyTarget {
  target: string;
  canonical: string;
  tierIdx: number;
}

interface ShardIndex {
  entries: RawEntry[];
  exactMap: Map<string, IndexedEntry>;
  aliasMap: Map<string, IndexedEntry>;
  fuzzyByLen: Map<number, FuzzyTarget[]> | null;
}

const FUZZY_TOP_LIMIT = 3000;

const TIER_BY_IDX: AcceptedTierId[] = [
  'plankton',
  'tooclever',
  'schooler',
  'rare',
  'deepcut',
  'krillion',
];

const entriesByPrompt = new Map<string, RawEntry[]>(
  Object.values(CONTENT).flat().map((prompt) => [
    prompt.id,
    prompt.tiers.flatMap((tier, tierIndex) => tier.map((answer): RawEntry => {
      const [canonical, ...aliases] = answer.split('|');
      return [canonical, tierIndex, aliases.map(normalizeAnswer)];
    })),
  ])
);
const indexCache = new Map<string, ShardIndex>();

export function clearRepositoryCacheForTests(): void {
  indexCache.clear();
}

function buildShardIndex(entries: RawEntry[], { formLevel, lexicalOnly }: PromptMeta): ShardIndex {
  const exactMap = new Map<string, IndexedEntry>();
  const aliasMap = new Map<string, IndexedEntry>();

  // Pass 1: exact canonical normalized forms always take priority over heuristic inflections
  for (let rank = 0; rank < entries.length; rank++) {
    const [canonical, tierIdx] = entries[rank];
    const cnorm = normalizeAnswer(canonical);
    if (cnorm && !exactMap.has(cnorm)) {
      exactMap.set(cnorm, { rank, canonical, tierIdx });
    }
  }

  // Pass 2: plural, article, Roman-numeral, abbreviation, and alias forms
  for (let rank = 0; rank < entries.length; rank++) {
    const [canonical, tierIdx, extraForms] = entries[rank];
    const item: IndexedEntry = { rank, canonical, tierIdx };

    const cnorm = normalizeAnswer(canonical);
    if (cnorm) {
      const forms = lexicalOnly ? [cnorm] : pluralVariants(cnorm);
      for (const v of forms) {
        if (!exactMap.has(v)) exactMap.set(v, item);
      }
      if (!lexicalOnly && formLevel >= 1) {
        const rCnorm = normalizeRomanNumerals(cnorm);
        if (rCnorm !== cnorm) {
          for (const v of pluralVariants(rCnorm)) {
            if (!exactMap.has(v)) exactMap.set(v, item);
          }
        }
        const aCnorm = expandAbbreviations(cnorm);
        if (aCnorm !== cnorm) {
          for (const v of pluralVariants(aCnorm)) {
            if (!exactMap.has(v)) exactMap.set(v, item);
          }
        }
      }
    }

    if (formLevel >= 1 && extraForms) {
      for (let j = 0; j < extraForms.length; j++) {
        const form = extraForms[j];
        if (form && !aliasMap.has(form)) {
          aliasMap.set(form, item);
        }
      }
    }
  }

  return { entries, exactMap, aliasMap, fuzzyByLen: null };
}

async function getNormalIndex(meta: PromptMeta): Promise<ShardIndex> {
  const cached = indexCache.get(meta.id);
  if (cached) return cached;

  const entries = entriesByPrompt.get(meta.id);
  if (!entries) throw new Error(`Unknown prompt id: ${meta.id}`);
  const built = buildShardIndex(entries, meta);
  indexCache.set(meta.id, built);
  return built;
}

function getFuzzyByLen(
  cacheKey: string,
  entries: RawEntry[],
  formLevel: 0 | 1 | 2
): Map<number, FuzzyTarget[]> {
  const cached = indexCache.get(cacheKey);
  if (cached?.fuzzyByLen) return cached.fuzzyByLen;

  const byLen = new Map<number, FuzzyTarget[]>();
  const addTarget = (target: string, canonical: string, tierIdx: number) => {
    if (!target) return;
    let bucket = byLen.get(target.length);
    if (!bucket) {
      bucket = [];
      byLen.set(target.length, bucket);
    }
    bucket.push({ target, canonical, tierIdx });
  };

  const limit = Math.min(entries.length, FUZZY_TOP_LIMIT);
  // Register primary canonical stripped forms before aliases/affixes so exact forms win ties at rank order
  for (let i = 0; i < limit; i++) {
    const [canonical, tierIdx] = entries[i];
    const cnorm = normalizeAnswer(canonical);
    const target = stripLeadingArticle(cnorm) || cnorm;
    addTarget(target, canonical, tierIdx);
  }
  if (formLevel >= 1) {
    for (let i = 0; i < limit; i++) {
      const [canonical, tierIdx, extraForms] = entries[i];
      if (!extraForms) continue;
      for (let j = 0; j < extraForms.length; j++) {
        addTarget(extraForms[j], canonical, tierIdx);
      }
    }
  }

  if (cached) {
    cached.fuzzyByLen = byLen;
  } else {
    indexCache.set(cacheKey, {
      entries,
      exactMap: new Map(),
      aliasMap: new Map(),
      fuzzyByLen: byLen,
    });
  }
  return byLen;
}

function findBestFuzzyMatch(
  stripped: string,
  byLen: Map<number, FuzzyTarget[]>,
  maxDist: number
): FuzzyTarget | null {
  let bestDist = maxDist + 1;
  let bestHit: FuzzyTarget | null = null;
  let tied = false;

  for (let len = stripped.length - maxDist; len <= stripped.length + maxDist; len++) {
    const bucket = byLen.get(len);
    if (!bucket) continue;
    for (let i = 0; i < bucket.length; i++) {
      const item = bucket[i];
      const dist = levenshtein(stripped, item.target, maxDist);
      if (dist <= maxDist) {
        if (dist < bestDist) {
          bestDist = dist;
          bestHit = item;
          tied = false;
        } else if (
          dist === bestDist &&
          bestHit &&
          bestHit.canonical !== item.canonical
        ) {
          tied = true;
        }
      }
    }
  }

  if (bestHit && (!tied || bestDist === 1)) {
    return bestHit;
  }
  return null;
}

function buildAcceptedResult(
  kind: 'exact' | 'alias' | 'fuzzy',
  rawInput: string,
  canonical: string,
  tierIdx: number,
  needsConfirmation: boolean
): MatchResult {
  const tierId = TIER_BY_IDX[tierIdx] ?? 'plankton';
  const tierDef = TIERS[tierId];
  return {
    kind,
    rawInput,
    canonical,
    tier: tierId,
    points: tierDef.points,
    depthMeters: tierDef.depthMeters,
    needsConfirmation,
  };
}

function noEchoResult(rawInput: string): MatchResult {
  return {
    kind: 'no_echo',
    rawInput,
    tier: 'miss',
    points: 0,
    depthMeters: 0,
    needsConfirmation: false,
  };
}

export async function prefetchPrompts(prompts: PromptMeta[]): Promise<void> {
  await Promise.all(prompts.map(getNormalIndex));
}

function pickBestHit(
  candidates: string[],
  lookup: (cand: string) => IndexedEntry | undefined
): IndexedEntry | null {
  let best: IndexedEntry | null = null;
  for (const cand of candidates) {
    const hit = lookup(cand);
    if (hit && (!best || hit.rank < best.rank)) {
      best = hit;
    }
  }
  return best;
}

export async function matchPromptAnswerRemote(
  meta: PromptMeta,
  rawInput: string,
  answerCorrectionsEnabled = true
): Promise<MatchResult> {
  const norm = normalizeAnswer(rawInput);
  if (!norm) return noEchoResult(rawInput);

  const idx = await getNormalIndex(meta);

  const directExact = idx.exactMap.get(norm);
  if (directExact) {
    const kind = normalizeAnswer(directExact.canonical) === norm ? 'exact' : 'alias';
    return buildAcceptedResult(kind, rawInput, directExact.canonical, directExact.tierIdx, false);
  }
  const directAlias = idx.aliasMap.get(norm);
  if (directAlias) {
    return buildAcceptedResult('alias', rawInput, directAlias.canonical, directAlias.tierIdx, false);
  }

  const candidates = generateQueryCandidates(rawInput, meta.lexicalOnly ? 0 : meta.formLevel);

  const exactHit = pickBestHit(candidates, (candidate) => idx.exactMap.get(candidate));
  if (exactHit) {
    const kind = normalizeAnswer(exactHit.canonical) === norm ? 'exact' : 'alias';
    return buildAcceptedResult(kind, rawInput, exactHit.canonical, exactHit.tierIdx, false);
  }
  const aliasHit = pickBestHit(candidates, (candidate) => idx.aliasMap.get(candidate));
  if (aliasHit) {
    return buildAcceptedResult('alias', rawInput, aliasHit.canonical, aliasHit.tierIdx, false);
  }

  if (meta.lexicalOnly) return noEchoResult(rawInput);

  const stripped = stripLeadingArticle(norm);
  const { synsets, senseCounts, primaryNounSynsets } = await import('./wordnet-index.js');
  const hits = idx.entries.flatMap(([canonical, tierIdx, aliases]) => {
    const canonicalForm = stripLeadingArticle(normalizeAnswer(canonical));
    const aliasForms = (aliases ?? []).map(form => stripLeadingArticle(normalizeAnswer(form)));
    const canonicalSense = primaryNounSynsets[canonicalForm];
    const hasDifferentAliasSense = canonicalSense && aliasForms.some(form =>
      primaryNounSynsets[form] && !canonicalSense.includes(form)
    );
    const forms = hasDifferentAliasSense ? aliasForms : [canonicalForm, ...aliasForms];
    return forms.some(form => isWholePhraseSynonym(stripped, form, synsets, senseCounts, primaryNounSynsets))
      ? [{ canonical, tierIdx }] : [];
  });
  if (hits.length > 1) return noEchoResult(rawInput);
  if (hits.length === 1) return buildAcceptedResult('alias', rawInput, hits[0].canonical, hits[0].tierIdx, false);
  if (stripped.length >= 4) {
    const maxDist = stripped.length >= 7 ? 2 : 1;
    const fuzzyByLen = getFuzzyByLen(meta.id, idx.entries, meta.formLevel);

    const fuzzyHit = findBestFuzzyMatch(stripped, fuzzyByLen, maxDist);
    if (fuzzyHit) {
      return buildAcceptedResult(
        'fuzzy',
        rawInput,
        fuzzyHit.canonical,
        fuzzyHit.tierIdx,
        answerCorrectionsEnabled
      );
    }
  }

  return noEchoResult(rawInput);
}

export async function loadPromptTierSamples(
  meta: PromptMeta,
  limitPerTier = 12
): Promise<Record<AcceptedTierId, { total: number; items: string[] }>> {
  const out = {} as Record<AcceptedTierId, { total: number; items: string[] }>;
  for (const tid of ACCEPTED_TIER_ORDER) {
    out[tid] = { total: 0, items: [] };
  }

  const idx = await getNormalIndex(meta);
  for (let i = 0; i < idx.entries.length; i++) {
    const [canonical, tierIdx] = idx.entries[i];
    const tid = TIER_BY_IDX[tierIdx];
    if (!tid) continue;
    out[tid].total += 1;
    if (out[tid].items.length < limitPerTier) {
      out[tid].items.push(canonical);
    }
  }
  return out;
}

export async function searchPromptAnswers(
  meta: PromptMeta,
  rawQuery: string,
  limit = 60
): Promise<Array<{ canonical: string; tier: AcceptedTierId }>> {
  const norm = normalizeAnswer(rawQuery);
  if (!norm) return [];
  const strippedQuery = stripLeadingArticle(norm) || norm;

  const entries = (await getNormalIndex(meta)).entries;

  const results: Array<{ canonical: string; tier: AcceptedTierId }> = [];
  const seen = new Set<string>();

  for (let i = 0; i < entries.length && results.length < limit; i++) {
    const [canonical, tierIdx, extraForms] = entries[i];
    if (seen.has(canonical)) continue;
    const cnorm = normalizeAnswer(canonical);
    const cstripped = stripLeadingArticle(cnorm);
    const matchedCanonical =
      cnorm.startsWith(norm) || (cstripped !== cnorm && cstripped.startsWith(strippedQuery));
    const matchedExtra =
      meta.formLevel >= 1 &&
      !!extraForms?.some((f) => f.startsWith(norm) || f.startsWith(strippedQuery));

    if (matchedCanonical || matchedExtra) {
      seen.add(canonical);
      results.push({
        canonical,
        tier: TIER_BY_IDX[tierIdx] ?? 'plankton',
      });
    }
  }

  return results;
}
