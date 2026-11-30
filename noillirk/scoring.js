import { TIERS, BOARD_SIZE, FEATHERS_PER_POINT, tierById, tierForBoardPlace } from './tiers.js';
import { altitudeForScore, formatAltitude } from './altitude.js';

export const RANK_POINTS = [100, 64, 64, 64, 32, 32, 32, 32, 32];
export const STARTING_LIVES = 3;
export const STARTING_BALLOONS = 3;
export const OFF_BOARD_TIERS = new Map([
  ['cloud_nine', { title: TIERS.cloudNine.name, points: TIERS.cloudNine.points }],
  ['kite', { title: TIERS.kite.name, points: TIERS.kite.points }],
  ['treetop', { title: TIERS.treetop.name, points: TIERS.treetop.points }],
  ['grounded', { title: TIERS.grounded.name, points: TIERS.grounded.points }],
]);

export { altitudeForScore, formatAltitude };

export function pointsForRank(rank) {
  return RANK_POINTS[rank] ?? 0;
}

export function tierForResult(result) {
  if (!result) return TIERS.noLift;
  if (result.tier) return OFF_BOARD_TIERS.has(result.tier) ? (tierById(result.tier) ?? TIERS.noLift) : TIERS.noLift;
  if (Number.isInteger(result.rank) && result.rank >= 0 && result.rank < BOARD_SIZE) {
    return tierForBoardPlace(result.rank);
  }
  return TIERS.noLift;
}

export function pointsForResult(result) {
  return tierForResult(result).points;
}

export function feathersForResult(result) {
  return pointsForResult(result) * FEATHERS_PER_POINT;
}

export function livesAfterRank(lives, rank) {
  if (rank < 0) return Math.max(0, lives - 1);
  return rank === 0 ? Math.min(STARTING_LIVES, lives + 1) : lives;
}

export function balloonsAfterResult(balloons, result) {
  const tier = tierForResult(result);
  if (tier.id === 'noLift') return Math.max(0, balloons - 1);
  if (tier.id === 'skyHigh') return Math.min(STARTING_BALLOONS, balloons + 1);
  return balloons;
}

export function buildShareText({ mode, dailyNumber, score, results, url }) {
  const squares = results.map(r => tierForResult(r).square).join('');
  const alt = formatAltitude(score);
  const header = mode === 'daily'
    ? `The Daily Climb · No. ${dailyNumber} · ${alt}`
    : mode === 'endless'
      ? `Endless Climb · ${results.length} prompts · ${alt}`
      : `Classic Climb · ${alt}`;
  const isPerfect = (mode === 'daily' || mode === 'classic') &&
    results.length === 7 && results.every(r => tierForResult(r).id === 'skyHigh');
  const lines = ['Noillirk 🎈', header, squares];
  if (isPerfect) lines.push('Perfect climb. Every answer was the top answer.');
  lines.push(mode === 'daily' ? `Climb today's prompts: ${url}` : `Play Noillirk: ${url}`);
  return lines.join('\n');
}
