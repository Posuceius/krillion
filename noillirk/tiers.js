export const TIERS = Object.freeze({
  skyHigh: { id: 'skyHigh', key: 'sky_high', name: 'Sky High', points: 100, pips: 6, square: '🟨', color: '#ffd166', blurb: 'The number one answer. Straight to the stratosphere.' },
  jetStream: { id: 'jetStream', key: 'jet_stream', name: 'Jet Stream', points: 64, pips: 5, square: '🟥', color: '#ff5252', blurb: 'Right near the top of the board. Huge lift.' },
  cloudNine: { id: 'cloudNine', key: 'cloud_nine', name: 'Cloud Nine', points: 32, pips: 4, square: '🟧', color: '#ff9f43', blurb: 'On the board. Up you go.' },
  kite: { id: 'kite', key: 'kite', name: 'Kite', points: 16, pips: 3, square: '🟩', color: '#5ad07a', blurb: 'Off the board, but a solid gust.' },
  treetop: { id: 'treetop', key: 'treetop', name: 'Treetop', points: 8, pips: 2, square: '🟦', color: '#4de3ff', blurb: 'Hardly anyone said that. A short hop.' },
  grounded: { id: 'grounded', key: 'grounded', name: 'Grounded', points: 4, pips: 1, square: '⬜', color: '#5b87f5', blurb: 'Valid, though almost nobody else said it.' },
  noLift: { id: 'noLift', key: 'no_lift', name: 'No Lift', points: 0, pips: 0, square: '⬛', color: '#3d4f6e', blurb: 'No accepted answer this round.' },
});

export const BOARD_SIZE = 9;
export const OFF_BOARD_TIER_IDS = Object.freeze(['kite', 'treetop', 'grounded']);
export const LLM_ALLOWED_TIERS = new Set(['cloud_nine', 'kite', 'treetop', 'grounded']);
export const FEATHERS_PER_POINT = 10;

const BY_KEY = new Map(Object.values(TIERS).flatMap(t => [[t.id, t], [t.key, t]]));

export function tierForBoardPlace(index) {
  if (index === 0) return TIERS.skyHigh;
  if (index >= 1 && index <= 3) return TIERS.jetStream;
  if (index >= 4 && index < BOARD_SIZE) return TIERS.cloudNine;
  return TIERS.noLift;
}

export function tierById(id) {
  return BY_KEY.get(id) ?? null;
}

export function feathersForPoints(points) {
  return Math.max(0, points) * FEATHERS_PER_POINT;
}
