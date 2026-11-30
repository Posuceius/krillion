export const RANK_POINTS = [100, 64, 64, 64, 32, 32, 32, 32, 32];
export const STARTING_LIVES = 3;
export const OFF_BOARD_TIERS = new Map([
  ['cloud_nine', { title: 'Glide', points: 32 }],
  ['kite', { title: 'Kite', points: 16 }],
  ['treetop', { title: 'Treetop', points: 8 }],
  ['grounded', { title: 'Grounded', points: 4 }],
]);

const LANDMARKS = [[0, 0], [16, 2], [132, 62], [156, 116], [230, 828], [276, 1548], [412, 6000], [452, 7513], [700, 14000], [1800, 100000]];

export function pointsForRank(rank) {
  return RANK_POINTS[rank] ?? 0;
}

export function pointsForResult(result) {
  return OFF_BOARD_TIERS.get(result.tier)?.points ?? pointsForRank(result.rank);
}

export function altitudeForScore(score) {
  const value = Math.max(0, score);
  for (let i = 1; i < LANDMARKS.length; i++) {
    const [upperScore, upperHeight] = LANDMARKS[i];
    if (value <= upperScore) {
      const [lowerScore, lowerHeight] = LANDMARKS[i - 1];
      return Math.round(lowerHeight + (upperHeight - lowerHeight) * (value - lowerScore) / (upperScore - lowerScore));
    }
  }
  const [lastScore, lastHeight] = LANDMARKS[LANDMARKS.length - 1];
  const [previousScore, previousHeight] = LANDMARKS[LANDMARKS.length - 2];
  return Math.round(lastHeight + (value - lastScore) * (lastHeight - previousHeight) / (lastScore - previousScore));
}

export function livesAfterRank(lives, rank) {
  if (rank < 0) return Math.max(0, lives - 1);
  return rank === 0 ? Math.min(STARTING_LIVES, lives + 1) : lives;
}
