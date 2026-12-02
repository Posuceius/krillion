import { describe, expect, it } from 'vitest';
import { CONTENT, PROMPT_MANIFEST, THEMED_PACKS } from './manifest';
import { DAILY_ROTATION_DAYS, getDailyDivePrompts } from './dailyDives';
import { loadPromptTierSamples, matchPromptAnswerRemote, prefetchPrompts, PROMPT_META_BY_ID } from './promptRepository';
import { pickUnlimitedPrompts } from '../domain/dailySchedule';
import { ACCEPTED_TIER_ORDER } from '../domain/tiers';
import { chapterRecordMatches } from '../domain/chapterRecord';
import type { DiveRunRecord, InProgressDive } from '../domain/types';
import { canResumeDaily, createEmptyLogbook } from '../storage/persistence';
import { recordCompletedRun } from '../domain/scoring';

describe('authored catalog', () => {
  it('has expanded unique daily prompts and preserves the themed chapters', () => {
    const counts = Object.fromEntries(Object.entries(CONTENT).map(([category, prompts]) => [category, prompts.length]));
    expect(counts.general).toBeGreaterThanOrEqual(90);
    expect(counts.geography).toBeGreaterThanOrEqual(60);
    expect(counts.movies).toBeGreaterThanOrEqual(60);
    expect(counts.sports).toBeGreaterThanOrEqual(60);
    expect(counts.words).toBeGreaterThanOrEqual(60);
    expect(new Set(PROMPT_MANIFEST.map((prompt) => prompt.id)).size).toBe(PROMPT_MANIFEST.length);
    expect(new Set(PROMPT_MANIFEST.map((prompt) => prompt.text.trim().toLowerCase())).size).toBe(PROMPT_MANIFEST.length);
    expect(PROMPT_MANIFEST.every((prompt) => !prompt.packOnly)).toBe(true);
    for (const pack of THEMED_PACKS) {
      expect(pack.chapters).toHaveLength(5);
      expect(pack.chapters.flatMap((chapter) => chapter.promptIds)).toEqual(CONTENT[pack.id].slice(0, 25).map((prompt) => prompt.id));
      expect(pack.chapters.every((chapter) => chapter.promptIds.length === 5)).toBe(true);
    }
  });
  it('uses every scheduled prompt over a full cycle, including across the cycle boundary', () => {
    expect(DAILY_ROTATION_DAYS).toBe(Math.floor(PROMPT_MANIFEST.length / 7));
    expect(DAILY_ROTATION_DAYS).toBeGreaterThanOrEqual(50);
    for (const offset of [0, 7, DAILY_ROTATION_DAYS - 1]) {
      const rounds = Array.from({ length: DAILY_ROTATION_DAYS }, (_, index) => getDailyDivePrompts(1 + offset + index));
      expect(rounds.every(round => round.length === 7)).toBe(true);
      expect(rounds.every(round => new Set(round.map(prompt => prompt.category)).size === 5)).toBe(true);
      expect(new Set(rounds.flat().map(prompt => prompt.id)).size).toBe(DAILY_ROTATION_DAYS * 7);
    }
    expect(new Set(pickUnlimitedPrompts(PROMPT_MANIFEST, [], 7).map((prompt) => prompt.id)).size).toBe(7);
  });
  it('keeps a deterministic lineup for every daily or archived dive number', () => {
    for (const number of [1, 74, 138]) {
      expect(getDailyDivePrompts(number)).toEqual(getDailyDivePrompts(number + DAILY_ROTATION_DAYS));
    }
  });
  it('resolves each canonical answer and alias into its authored tier', async () => {
    await prefetchPrompts(PROMPT_MANIFEST);
    for (const prompt of Object.values(CONTENT).flat()) {
      const meta = PROMPT_META_BY_ID[prompt.id];
      expect(prompt.text.trim(), prompt.id).not.toBe('');
      expect(prompt.tiers, prompt.id).toHaveLength(6);
      expect(prompt.tiers[5].length, prompt.id).toBeGreaterThanOrEqual(1);
      const samples = await loadPromptTierSamples(meta);
      for (let i = 0; i < 6; i++) {
        expect(prompt.tiers[i].length, `${prompt.id} tier ${i}`).toBeGreaterThan(0);
        expect(samples[ACCEPTED_TIER_ORDER[i]].total).toBe(prompt.tiers[i].length);
        for (const answer of prompt.tiers[i]) {
          const [canonical, ...aliases] = answer.split('|');
          for (const form of [canonical, ...aliases]) {
            expect(form.trim(), prompt.id).not.toBe('');
            const result = await matchPromptAnswerRemote(meta, form, false);
            expect.soft(result.canonical, `${prompt.id}: ${form}`).toBe(canonical);
            expect.soft(result.tier, `${prompt.id}: ${form}`).toBe(ACCEPTED_TIER_ORDER[i]);
          }
        }
      }
    }
  }, 30_000);
  it('matches direct primary noun synonyms with their authored reward', async () => {
    for (const [id, input, canonical] of [
      ['movies2-film-costume', 'pair of scissors', 'scissors'],
      ['sports2-water-gear', 'swimming costume', 'swimsuit'],
    ]) {
      const meta = PROMPT_META_BY_ID[id];
      const expected = await matchPromptAnswerRemote(meta, canonical, false);
      const actual = await matchPromptAnswerRemote(meta, input, false);
      expect(actual, `${id}: ${input}`).toMatchObject({ kind: 'alias', canonical: expected.canonical, tier: expected.tier, points: expected.points, depthMeters: expected.depthMeters, needsConfirmation: false });
    }
  });
  it('does not convert non-rhyming words into accepted rhymes', async () => {
    const meta = PROMPT_META_BY_ID['words2-word-rhyme'];
    expect((await matchPromptAnswerRemote(meta, 'hat')).kind).toBe('exact');
    for (const input of ['hats', 'cap', 'feline']) {
      expect((await matchPromptAnswerRemote(meta, input)).kind, input).toBe('no_echo');
    }
  });
  it('accepts contextual terms and rejects their unrelated meanings', async () => {
    for (const [id, valid, invalid] of [
      ['words2-animal-groups', 'a pride of lions', 'pridefulness'],
      ['movies2-cinema-screening', 'movie marathon', 'endurance contest'],
    ]) {
      const meta = PROMPT_META_BY_ID[id];
      expect((await matchPromptAnswerRemote(meta, valid)).kind).toBe('alias');
      expect((await matchPromptAnswerRemote(meta, invalid)).kind).toBe('no_echo');
    }
  });
  it('keeps the previous exact and typo paths', async () => {
    const meta = PROMPT_META_BY_ID['sports2-water-gear'];
    expect((await matchPromptAnswerRemote(meta, 'swimsuit')).kind).toBe('exact');
    const corrected = await matchPromptAnswerRemote(meta, 'swimsuitt');
    expect(corrected).toMatchObject({ kind: 'fuzzy', canonical: 'swimsuit', needsConfirmation: true });
  });
  it('resumes only current daily prompts for the current date', () => {
    const progress = { dateEt: '2026-01-01', promptIds: PROMPT_MANIFEST.slice(0, 7).map((prompt) => prompt.id) } as InProgressDive;
    expect(canResumeDaily(progress, '2026-01-01')).toBe(true);
    expect(canResumeDaily({ ...progress, promptIds: ['retired', ...progress.promptIds.slice(1)] }, '2026-01-01')).toBe(false);
    expect(canResumeDaily(progress, '2026-01-02')).toBe(false);
  });
  it('preserves retired chapter history without letting its score block a new result', () => {
    const pack = THEMED_PACKS[0];
    const key = `${pack.id}:0`;
    const old = { id: 'old', mode: 'pack', packId: pack.id, chapterIndex: 0, totalScore: 500, rounds: [{ promptId: 'retired', tier: 'miss' }] } as DiveRunRecord;
    const current = { id: 'new', mode: 'pack', packId: pack.id, chapterIndex: 0, totalScore: 5, rounds: pack.chapters[0].promptIds.map((promptId) => ({ promptId, tier: 'miss' })) } as DiveRunRecord;
    const logbook = createEmptyLogbook();
    logbook.packCompleted[key] = old;
    const { nextLogbook } = recordCompletedRun(logbook, current);
    expect(nextLogbook.packCompleted[key]).toEqual(current);
    expect(nextLogbook.packCompleted[`${key}:retired:old`]).toEqual(old);
  });
  it('only recognizes a chapter record for the current prompt IDs', () => {
    const ids = THEMED_PACKS[0].chapters[0].promptIds;
    const record = { rounds: ids.map((promptId) => ({ promptId })) } as DiveRunRecord;
    expect(chapterRecordMatches(record, ids)).toBe(true);
    expect(chapterRecordMatches(record, [...ids.slice(0, 4), 'retired'])).toBe(false);
  });
});
