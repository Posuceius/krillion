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

export const AVATAR_CATALOG = Object.freeze([
  { id: 'krill', name: 'Pink Krill', rarity: 'Starter', price: 0 },
  { id: 'pond-frog', name: 'Pond Frog', rarity: 'Grounded', price: 4_000 },
  { id: 'garden-snail', name: 'Garden Snail', rarity: 'Grounded', price: 4_000 },
  { id: 'ladybug', name: 'Ladybug', rarity: 'Treetop', price: 12_000 },
  { id: 'flying-squirrel', name: 'Flying Squirrel', rarity: 'Treetop', price: 12_000 },
  { id: 'bumblebee', name: 'Bumblebee', rarity: 'Treetop', price: 12_000 },
  { id: 'barn-owl', name: 'Barn Owl', rarity: 'Treetop', price: 12_000 },
  { id: 'paper-plane', name: 'Paper Plane', rarity: 'Treetop', price: 12_000 },
  { id: 'dragonfly', name: 'Dragonfly', rarity: 'Kite', price: 30_000 },
  { id: 'macaw', name: 'Macaw', rarity: 'Kite', price: 30_000 },
  { id: 'hot-air-balloon', name: 'Hot Air Balloon', rarity: 'Kite', price: 30_000 },
  { id: 'biplane', name: 'Biplane', rarity: 'Kite', price: 30_000 },
  { id: 'golden-krill', name: 'Golden Krill', rarity: 'Cloud Nine', price: 70_000 },
  { id: 'cloud-sheep', name: 'Cloud Sheep', rarity: 'Cloud Nine', price: 70_000 },
  { id: 'stork', name: 'Stork', rarity: 'Cloud Nine', price: 70_000 },
  { id: 'airship', name: 'Airship', rarity: 'Cloud Nine', price: 70_000 },
  { id: 'golden-eagle', name: 'Golden Eagle', rarity: 'Cloud Nine', price: 70_000 },
  { id: 'thundercloud', name: 'Thundercloud', rarity: 'Jet Stream', price: 180_000 },
  { id: 'satellite', name: 'Satellite', rarity: 'Jet Stream', price: 180_000 },
  { id: 'flying-saucer', name: 'Flying Saucer', rarity: 'Jet Stream', price: 180_000 },
  { id: 'phoenix', name: 'Phoenix', rarity: 'Sky High', price: 500_000 },
  { id: 'sky-whale', name: 'Sky Whale', rarity: 'Sky High', price: 500_000 },
  { id: 'sky-dragon', name: 'Sky Dragon', rarity: 'Sky High', price: 500_000 },
  { id: 'rocket', name: 'Rocket', rarity: 'Sky High', price: 500_000 },
  { id: 'comet', name: 'Comet', rarity: 'Sky High', price: 500_000 },
  { id: 'thunderbird', name: 'Thunderbird', rarity: 'Sky High', price: 500_000 },
  { id: 'moon-cow', name: 'Moon Cow', rarity: 'Over the Moon', price: 1_000_000 },
  { id: 'black-hole', name: 'Black Hole', rarity: 'Over the Moon', price: 1_000_000 },
  { id: 'moon-fisher', name: 'Moon Fisher', rarity: 'Over the Moon', price: 1_000_000 },
  { id: 'tactical-nuke', name: 'Tactical Nuke', rarity: 'Over the Moon', price: 1_000_000 },
  { id: 'bone-dragon', name: 'Bone Dragon', rarity: 'Out of This World', price: 2_500_000 },
  { id: 'pegasus', name: 'Pegasus', rarity: 'Out of This World', price: 2_500_000 },
  { id: 'qilin', name: 'Qilin', rarity: 'Out of This World', price: 2_500_000 },
  { id: 'red-balloon', name: 'Red Balloon', rarity: '???', price: null, lockedNote: 'Multiplayer milestone (25,000 pts in one room sitting)' },
]);

const SHOP_KEY = 'noillirk-shop-v3';
const byId = new Map(AVATAR_CATALOG.map(a => [a.id, a]));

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
  const scale = Math.floor(Math.min(canvas.width, canvas.height) / sprite.size);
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
