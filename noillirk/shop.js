import { SPRITES } from './avatar-sprites.js';

export const RARITY_ORDER = [
  'Starter',
  'Grounded',
  'Treetop',
  'Kite',
  'Cloud Nine',
  'Jet Stream',
  'Sky High',
  'Over the Moon',
  'Out of This World',
  '???',
];

export const RARITY_COLORS = Object.freeze({
  Starter: '#5b87f5',
  Grounded: '#5b87f5',
  Treetop: '#4de3ff',
  Kite: '#5ad07a',
  'Cloud Nine': '#ff9f43',
  'Jet Stream': '#ff5252',
  'Sky High': '#ffd166',
  'Over the Moon': '#d084ff',
  'Out of This World': '#ff5d8f',
  '???': '#ff5252',
});

export const AVATAR_CATALOG = Object.freeze([
  { id: 'krill', name: 'Krill', rarity: 'Starter', price: 0, blurb: 'Where everyone starts. Pink, hopeful, slightly airborne.' },
  { id: 'pond-frog', name: 'Pond Frog', rarity: 'Grounded', price: 4_000, blurb: 'Left the lily pad behind with three helium balloons and a dream.' },
  { id: 'garden-snail', name: 'Garden Snail', rarity: 'Grounded', price: 4_000, blurb: 'Not fast, never hurried, still somehow climbing.' },
  { id: 'ladybug', name: 'Ladybug', rarity: 'Treetop', price: 12_000, blurb: 'Seven spots for luck and two tiny wings for lift.' },
  { id: 'flying-squirrel', name: 'Flying Squirrel', rarity: 'Treetop', price: 12_000, blurb: 'Technically gliding with extraordinary optimism.' },
  { id: 'bumblebee', name: 'Bumblebee', rarity: 'Treetop', price: 12_000, blurb: 'Aerodynamics had doubts. The bee ignored them.' },
  { id: 'barn-owl', name: 'Barn Owl', rarity: 'Treetop', price: 12_000, blurb: 'Silent feathers, sharp eyes, zero turbulence.' },
  { id: 'paper-plane', name: 'Paper Plane', rarity: 'Treetop', price: 12_000, blurb: 'Crisp folds from the back row of the classroom.' },
  { id: 'dragonfly', name: 'Dragonfly', rarity: 'Kite', price: 30_000, blurb: 'Four iridescent wings and effortless hover control.' },
  { id: 'macaw', name: 'Macaw', rarity: 'Kite', price: 30_000, blurb: 'Loud plumage, bold altitude, impossible to miss.' },
  { id: 'hot-air-balloon', name: 'Hot Air Balloon', rarity: 'Kite', price: 30_000, blurb: 'Classic wicker basket with a burner that roars.' },
  { id: 'biplane', name: 'Biplane', rarity: 'Kite', price: 30_000, blurb: 'Double wings, spinning prop, vintage sky bravado.' },
  { id: 'golden-krill', name: 'Golden Krill', rarity: 'Cloud Nine', price: 70_000, blurb: 'The same hopeful krill, now gleaming in pure sunlight.' },
  { id: 'cloud-sheep', name: 'Cloud Sheep', rarity: 'Cloud Nine', price: 70_000, blurb: 'Fluffy enough to blend straight into the cumulus.' },
  { id: 'stork', name: 'Stork', rarity: 'Cloud Nine', price: 70_000, blurb: 'Long-haul wings built for cross-continent thermals.' },
  { id: 'airship', name: 'Airship', rarity: 'Cloud Nine', price: 70_000, blurb: 'Regal crimson dirigible cruising above the ridges.' },
  { id: 'golden-eagle', name: 'Golden Eagle', rarity: 'Cloud Nine', price: 70_000, blurb: 'Rides mountain updrafts without flapping once.' },
  { id: 'thundercloud', name: 'Thundercloud', rarity: 'Jet Stream', price: 180_000, blurb: 'Crackling static and a mischievous rumble.' },
  { id: 'satellite', name: 'Satellite', rarity: 'Jet Stream', price: 180_000, blurb: 'Solar panels out, beaming answers from low orbit.' },
  { id: 'flying-saucer', name: 'Flying Saucer', rarity: 'Jet Stream', price: 180_000, blurb: 'Unexplained lights spotted above the survey board.' },
  { id: 'phoenix', name: 'Phoenix', rarity: 'Sky High', price: 500_000, blurb: 'Rises in ember trails every time you nail #1.' },
  { id: 'sky-whale', name: 'Sky Whale', rarity: 'Sky High', price: 500_000, blurb: 'Drifts serenely across oceans of upper air.' },
  { id: 'sky-dragon', name: 'Sky Dragon', rarity: 'Sky High', price: 500_000, blurb: 'Serpentine sovereign of the high winds.' },
  { id: 'rocket', name: 'Rocket', rarity: 'Sky High', price: 500_000, blurb: 'Full thrust straight through the Karman line.' },
  { id: 'comet', name: 'Comet', rarity: 'Sky High', price: 500_000, blurb: 'Icy core trailing a luminous cyan tail.' },
  { id: 'thunderbird', name: 'Thunderbird', rarity: 'Sky High', price: 500_000, blurb: 'Every wingbeat rolls thunder across the clouds.' },
  { id: 'moon-cow', name: 'Moon Cow', rarity: 'Over the Moon', price: 1_000_000, blurb: 'Jumped right over it and decided to stay.' },
  { id: 'black-hole', name: 'Black Hole', rarity: 'Over the Moon', price: 1_000_000, blurb: 'Pulls every top answer inexorably into orbit.' },
  { id: 'moon-fisher', name: 'Moon Fisher', rarity: 'Over the Moon', price: 1_000_000, blurb: 'A patient krill casting a line from a crescent moon.' },
  { id: 'tactical-nuke', name: 'Tactical Nuke', rarity: 'Over the Moon', price: 1_000_000, blurb: 'Overkill for a survey prompt. Cartoon fins included.' },
  { id: 'bone-dragon', name: 'Bone Dragon', rarity: 'Out of This World', price: 2_500_000, blurb: 'Ancient skeletal wings rattling past distant galaxies.' },
  { id: 'pegasus', name: 'Pegasus', rarity: 'Out of This World', price: 2_500_000, blurb: 'Starlight hooves galloping through deep nebulae.' },
  { id: 'qilin', name: 'Qilin', rarity: 'Out of This World', price: 2_500_000, blurb: 'Mythic sky herald leaving auspicious trails across light-years.' },
  { id: 'red-balloon', name: 'Red Balloon', rarity: '???', price: null, blurb: 'A single crimson balloon whispered of in high-altitude rooms.', lockedNote: 'Multiplayer milestone (25,000 pts in one room sitting)' },
]);

const SHOP_KEY = 'noillirk-shop-v3';
const byId = new Map(AVATAR_CATALOG.map(a => [a.id, a]));

export function avatarById(id) {
  return byId.get(id) ?? AVATAR_CATALOG[0];
}

export function loadShopState(storage) {
  try {
    const raw = JSON.parse(storage.get(SHOP_KEY));
    if (raw && typeof raw === 'object') {
      const owned = Array.isArray(raw.owned) ? raw.owned.filter(id => byId.has(id)) : [];
      if (!owned.includes('krill')) owned.unshift('krill');
      const equipped = byId.has(raw.equipped) && owned.includes(raw.equipped) ? raw.equipped : 'krill';
      const feathers = Number.isFinite(raw.feathers) && raw.feathers >= 0 ? Math.floor(raw.feathers) : 0;
      return { feathers, owned, equipped };
    }
  } catch {}
  return { feathers: 0, owned: ['krill'], equipped: 'krill' };
}

export function saveShopState(storage, state) {
  storage.set(SHOP_KEY, JSON.stringify(state));
}

export function addFeathers(state, amount) {
  if (!Number.isFinite(amount) || amount <= 0) return state;
  return { ...state, feathers: state.feathers + Math.floor(amount) };
}

export function buyAvatar(state, avatarId) {
  const item = byId.get(avatarId);
  if (!item || item.price === null || state.owned.includes(avatarId)) return { ok: false, state };
  if (state.feathers < item.price) return { ok: false, state };
  return {
    ok: true,
    state: {
      feathers: state.feathers - item.price,
      owned: [...state.owned, avatarId],
      equipped: avatarId,
    },
  };
}

export function equipAvatar(state, avatarId) {
  if (!state.owned.includes(avatarId)) return state;
  return { ...state, equipped: avatarId };
}

export function drawSpriteToCanvas(canvas, avatarId, frameIndex = 0) {
  const sprite = SPRITES[avatarId] ?? SPRITES.krill;
  const frame = sprite.frames[frameIndex % sprite.frames.length];
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const scale = Math.max(1, Math.floor(Math.min(canvas.width, canvas.height) / sprite.size));
  const ox = Math.floor((canvas.width - sprite.size * scale) / 2);
  const oy = Math.floor((canvas.height - sprite.size * scale) / 2);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < sprite.size; y++) {
    const row = frame[y];
    for (let x = 0; x < sprite.size; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      ctx.fillStyle = sprite.palette[ch];
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}
