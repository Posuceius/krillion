import assert from 'node:assert/strict';
import test from 'node:test';
import { normaliseAnswer } from './answers.js';
import { DAILY_ROTATION_DAYS, DAILY_ROTATION_START, getDailyPrompts, restoreDaily, validSavedResults } from './daily.js';
import prompts from './prompts.js';

function dateAtOffset(offset) {
  const date = new Date(DAILY_ROTATION_START);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

test('the daily rotation uses all scheduled prompts in any full cycle window', () => {
  assert.equal(DAILY_ROTATION_DAYS, Math.floor(prompts.length / 7));
  assert.ok(DAILY_ROTATION_DAYS >= 45);
  for (const offset of [-1, 0, 7, DAILY_ROTATION_DAYS - 1]) {
    const ids = new Set();
    for (let day = offset; day < offset + DAILY_ROTATION_DAYS; day++) {
      const round = getDailyPrompts(dateAtOffset(day));
      assert.equal(round.length, 7);
      for (const prompt of round) ids.add(prompt.id);
    }
    assert.equal(ids.size, DAILY_ROTATION_DAYS * 7);
  }
});

test('the established rotation repeats after a full cycle', () => {
  assert.deepEqual(getDailyPrompts(DAILY_ROTATION_START), getDailyPrompts(dateAtOffset(DAILY_ROTATION_DAYS)));
});

test('the survey catalog has unique prompts, nine distinct ranked answers and five difficulty labels', () => {
  assert.ok(prompts.length >= 300);
  assert.equal(new Set(prompts.map(prompt => prompt.id)).size, prompts.length);
  assert.equal(new Set(prompts.map(prompt => prompt.text.trim().toLowerCase())).size, prompts.length);
  assert.deepEqual(new Set(prompts.map(prompt => prompt.difficulty)), new Set([
    'very easy', 'easy', 'medium', 'hard', 'very hard',
  ]));
  for (const prompt of prompts) {
    assert.equal(prompt.answers.length, 9, prompt.id);
    assert.equal(new Set(prompt.answers.map(([canonical]) => normaliseAnswer(canonical))).size, 9, prompt.id);
    assert.ok(prompt.answers.every(choice => choice.length && choice.every(answer => answer.trim())), prompt.id);
  }
});

test('daily progress resumes only when the ordered seven-prompt lineup still matches', () => {
  const date = DAILY_ROTATION_START;
  const ids = getDailyPrompts(date).map(prompt => prompt.id);
  const saved = { mode: 'daily', date, ids, results: [{ rank: 8 }, { rank: -1 }] };
  assert.deepEqual(restoreDaily(saved, date, ids), { ...saved, ids });
  assert.equal(restoreDaily({ ...saved, ids: ['wrong', ...saved.ids.slice(1)] }, date, ids), null);
  assert.equal(restoreDaily({ ...saved, results: [{ rank: 9 }] }, date, ids), null);
  assert.equal(restoreDaily({ ...saved, ids: ids.slice(0, 5) }, date, ids), null);
  assert.equal(restoreDaily(saved, dateAtOffset(1), getDailyPrompts(dateAtOffset(1)).map(p => p.id)), null);
  const current = { ...saved, ids, results: Array(7).fill({ rank: 1 }) };
  assert.deepEqual(restoreDaily(current, date, ids), current);
});

test('validates saved ranks against each actual five- or nine-entry board', () => {
  const catalog = new Map([
    ['five', { answers: Array.from({ length: 5 }, () => ['answer']) }],
    ['nine', { answers: Array.from({ length: 9 }, () => ['answer']) }],
  ]);
  assert.equal(validSavedResults([{ rank: 4 }, { rank: 8 }], ['five', 'nine'], catalog), true);
  assert.equal(validSavedResults([{ rank: 5 }], ['five'], catalog), false);
  assert.equal(validSavedResults([{ rank: 9 }], ['nine'], catalog), false);
  assert.equal(validSavedResults([{ rank: -1 }], ['nine'], catalog), true);
  assert.equal(validSavedResults([{ rank: 0 }], ['missing'], catalog), false);
});

test('restores off-board results with a recognized tier and a non-empty answer', () => {
  const date = DAILY_ROTATION_START;
  const ids = getDailyPrompts(date).map(prompt => prompt.id);
  const saved = { mode: 'daily', date, ids, results: [{ tier: 'kite', answer: 'A reminder' }] };
  assert.deepEqual(restoreDaily(saved, date, ids), saved);
  for (const result of [
    { tier: 'sky_high', answer: 'A reminder' },
    { tier: 'kite', answer: '  ' },
    { tier: 'kite', rank: 0, answer: 'A reminder' },
  ]) assert.equal(restoreDaily({ ...saved, results: [result] }, date, ids), null);
});
