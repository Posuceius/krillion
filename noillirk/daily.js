import prompts from './prompts.js';
import { OFF_BOARD_TIERS, RANK_POINTS } from './scoring.js';

export const DAILY_QUESTION_COUNT = 7;
export const CLASSIC_QUESTION_COUNT = 7;
export const QUICK_QUESTION_COUNT = 5;
export const DAILY_EPOCH = '2026-09-27';
export const DAILY_ROTATION_START = DAILY_EPOCH;
export const DAILY_ROTATION_DAYS = Math.max(1, Math.floor(prompts.length / DAILY_QUESTION_COUNT));

const promptById = new Map(prompts.map(prompt => [prompt.id, prompt]));
const MILLISECONDS_PER_DAY = 86_400_000;

export function shuffle(items, random = Math.random) {
  const shuffled = [...items];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }
  return shuffled;
}

function seededRandom(text) {
  let state = 2166136261;
  for (const char of text) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ state >>> 15, 1 | state);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

const dailyDeck = shuffle(prompts, seededRandom(DAILY_EPOCH));

export function utcDateKey(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

export function dailyNumberForDate(date) {
  const days = Math.floor((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`)) / MILLISECONDS_PER_DAY);
  return days + 1;
}

export function msUntilMidnightUtc(now = Date.now()) {
  const next = Math.floor(now / MILLISECONDS_PER_DAY + 1) * MILLISECONDS_PER_DAY;
  return Math.max(0, next - now);
}

export function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(totalSeconds % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function getDailyPrompts(date) {
  const day = Math.floor((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${DAILY_EPOCH}T00:00:00Z`)) / MILLISECONDS_PER_DAY);
  const dayInRotation = (day % DAILY_ROTATION_DAYS + DAILY_ROTATION_DAYS) % DAILY_ROTATION_DAYS;
  const start = dayInRotation * DAILY_QUESTION_COUNT;
  return dailyDeck.slice(start, start + DAILY_QUESTION_COUNT);
}

export function drawClassicPrompts(seenIds = [], count = CLASSIC_QUESTION_COUNT, random = Math.random, catalog = prompts) {
  const seen = new Set(seenIds);
  let remaining = catalog.filter(p => !seen.has(p.id));
  const picked = [];
  if (remaining.length >= count) {
    picked.push(...shuffle(remaining, random).slice(0, count));
    const nextSeen = [...seen, ...picked.map(p => p.id)];
    return { prompts: picked, seenIds: nextSeen.length >= catalog.length ? [] : nextSeen };
  }
  picked.push(...shuffle(remaining, random));
  const pickedIds = new Set(picked.map(p => p.id));
  const freshPool = shuffle(catalog.filter(p => !pickedIds.has(p.id)), random);
  const needed = Math.max(0, count - picked.length);
  const extra = freshPool.slice(0, needed);
  picked.push(...extra);
  return { prompts: picked, seenIds: extra.map(p => p.id) };
}

export function validSavedResults(results, ids, catalog = promptById) {
  return Array.isArray(results) && results.length <= ids.length && results.every((result, index) => {
    const prompt = catalog.get(ids[index]);
    if (!Array.isArray(prompt?.answers) || !result) return false;
    if (result.tier !== undefined) {
      return result.rank === undefined && OFF_BOARD_TIERS.has(result.tier) &&
        typeof result.answer === 'string' && Boolean(result.answer.trim());
    }
    return Number.isInteger(result.rank) && result.rank >= -1 &&
      result.rank < Math.min(prompt.answers.length, RANK_POINTS.length);
  });
}

export function restoreDaily(saved, date, ids) {
  if (!saved || saved.mode !== 'daily' || saved.date !== date || !Array.isArray(saved.ids) ||
      !Array.isArray(saved.results) || ids.length !== DAILY_QUESTION_COUNT) return null;
  if (saved.ids.length !== ids.length || !saved.ids.every((id, index) => id === ids[index]) ||
      !validSavedResults(saved.results, saved.ids)) return null;
  return { ...saved, ids: [...ids] };
}
