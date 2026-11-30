export const TIERS = Object.freeze({
  skyHigh: { id: 'skyHigh', key: 'sky_high', name: 'Sky High', points: 100, square: '🟨', color: '#ffd43b', blurb: 'The number one answer' },
  jetStream: { id: 'jetStream', key: 'jet_stream', name: 'Jet Stream', points: 64, square: '🟥', color: '#ff5252', blurb: 'On the board, places 2 to 4' },
  cloudNine: { id: 'cloudNine', key: 'cloud_nine', name: 'Cloud Nine', points: 32, square: '🟧', color: '#ff922b', blurb: 'On the board, places 5 to 9' },
  kite: { id: 'kite', key: 'kite', name: 'Kite', points: 16, square: '🟩', color: '#51cf66', blurb: 'Off the board, but a few gave it' },
  treetop: { id: 'treetop', key: 'treetop', name: 'Treetop', points: 8, square: '🟦', color: '#4dabf7', blurb: 'Hardly anyone gave it' },
  grounded: { id: 'grounded', key: 'grounded', name: 'Grounded', points: 4, square: '⬜', color: '#dee2e6', blurb: 'Nobody else gave it' },
  noLift: { id: 'noLift', key: 'no_lift', name: 'No Lift', points: 0, square: '⬛', color: '#495057', blurb: 'No accepted answer' },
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
