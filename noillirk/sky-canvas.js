import { SPRITES } from './avatar-sprites.js';

const BAYER4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SKY_STOPS = [
  { score: 0, top: [158, 222, 206], mid: [204, 240, 218], bot: [248, 252, 214] },
  { score: 140, top: [96, 186, 222], mid: [152, 218, 236], bot: [216, 244, 232] },
  { score: 280, top: [52, 142, 218], mid: [104, 186, 238], bot: [182, 228, 250] },
  { score: 420, top: [54, 112, 194], mid: [122, 166, 216], bot: [236, 206, 166] },
  { score: 520, top: [64, 78, 148], mid: [154, 112, 148], bot: [248, 166, 110] },
  { score: 660, top: [36, 40, 96], mid: [116, 62, 108], bot: [226, 108, 92] },
  { score: 920, top: [14, 20, 56], mid: [34, 38, 86], bot: [72, 58, 116] },
  { score: 1500, top: [6, 10, 26], mid: [12, 20, 48], bot: [24, 38, 78] },
  { score: 1850, top: [4, 7, 18], mid: [10, 24, 54], bot: [26, 66, 128] },
  { score: 2500, top: [3, 6, 15], mid: [10, 26, 56], bot: [40, 112, 180] },
  { score: 3600, top: [4, 5, 14], mid: [8, 10, 26], bot: [16, 18, 42] },
  { score: 8500, top: [10, 6, 28], mid: [22, 12, 48], bot: [42, 18, 72] },
  { score: 14500, top: [22, 8, 42], mid: [14, 20, 52], bot: [12, 38, 66] },
  { score: 17000, top: [6, 4, 20], mid: [26, 10, 44], bot: [54, 16, 68] },
];

const BALLOON_COLORS = [
  { main: '#38bdf8', hi: '#bae6fd', shade: '#0284c7' },
  { main: '#f43f5e', hi: '#fda4af', shade: '#be123c' },
  { main: '#facc15', hi: '#fef08a', shade: '#ca8a04' },
];

const TIER_BURST = {
  skyHigh: { count: 60, colors: ['#ffd166', '#fff6cc', '#ff9f43', '#ffffff'], speed: 5.0, wind: 28, riseRatio: 0.59, trailRate: 0.85, shake: 1.4 },
  jetStream: { count: 44, colors: ['#ff5252', '#ff9f43', '#ffd166', '#ffffff'], speed: 4.1, wind: 20, riseRatio: 0.50, trailRate: 0.65, shake: 0.8 },
  cloudNine: { count: 30, colors: ['#ff9f43', '#ffe0b2', '#ffffff'], speed: 3.1, wind: 14, riseRatio: 0.42, trailRate: 0.45, shake: 0 },
  kite: { count: 22, colors: ['#5ad07a', '#b6f7c6', '#ffffff'], speed: 2.5, wind: 10, riseRatio: 0.32, trailRate: 0.32, shake: 0 },
  treetop: { count: 16, colors: ['#4de3ff', '#b8f7ff', '#ffffff'], speed: 2.1, wind: 7, riseRatio: 0.22, trailRate: 0.22, shake: 0 },
  grounded: { count: 10, colors: ['#5b87f5', '#a8c2ff', '#ffffff'], speed: 1.6, wind: 4, riseRatio: 0.12, trailRate: 0.14, shake: 0 },
  noLift: { count: 0, colors: ['#8fa3c4'], speed: 0, wind: 0, riseRatio: -0.10, trailRate: 0, shake: 0 },
};

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function rgbStr(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }

function sampleSky(score) {
  if (score <= SKY_STOPS[0].score) return SKY_STOPS[0];
  for (let i = 1; i < SKY_STOPS.length; i++) {
    if (score <= SKY_STOPS[i].score) {
      const a = SKY_STOPS[i - 1], b = SKY_STOPS[i];
      const t = (score - a.score) / (b.score - a.score);
      return {
        top: a.top.map((v, k) => Math.round(lerp(v, b.top[k], t))),
        mid: a.mid.map((v, k) => Math.round(lerp(v, b.mid[k], t))),
        bot: a.bot.map((v, k) => Math.round(lerp(v, b.bot[k], t))),
      };
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1];
}

function cameraHeightForScore(score) {
  if (score <= 0) return 0;
  if (score <= 60) return score * 2.55;
  if (score <= 220) return 153 + (score - 60) * 1.45;
  return 385 + (score - 220) * 0.72;
}

function drawDitherSky(ctx, W, H, sky) {
  const bands = 10;
  const palette = [];
  for (let i = 0; i <= bands; i++) {
    const f = i / bands;
    const c = f < 0.5
      ? sky.top.map((v, k) => Math.round(lerp(v, sky.mid[k], f * 2)))
      : sky.mid.map((v, k) => Math.round(lerp(v, sky.bot[k], (f - 0.5) * 2)));
    palette.push(rgbStr(c));
  }
  const bandH = H / bands;
  for (let y = 0; y < H; y++) {
    const pos = y / bandH;
    const idx = Math.min(bands - 1, Math.floor(pos));
    const frac = pos - idx;
    ctx.fillStyle = palette[idx];
    ctx.fillRect(0, y, W, 1);
    if (frac > 0.12 && idx + 1 <= bands) {
      const thresh = Math.floor(frac * 16);
      const row = BAYER4[y & 3];
      ctx.fillStyle = palette[idx + 1];
      for (let x = 0; x < W; x++) {
        if (row[x & 3] < thresh) ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

function paintLeafCluster(ctx, cx, cy, rx, ry, colors, seed = 1) {
  const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx);
  const y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const wobble = (hash(x * 0.37 + y * 0.71 + seed) - 0.5) * 0.32;
      const d = dx * dx + dy * dy + wobble;
      if (d > 1.0) continue;
      const shadeVal = dy * 0.55 - dx * 0.25 + (hash(x * 1.3 + y * 2.1 + seed) - 0.5) * 0.25;
      let col = colors[1];
      if (shadeVal < -0.22) col = colors[0];
      else if (shadeVal > 0.28) col = colors[3] ?? colors[2];
      else if (shadeVal > 0.05) col = colors[2];
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function paintTrunk(ctx, x, yTop, w, h, pal, seed = 1) {
  ctx.fillStyle = pal.mid;
  ctx.fillRect(x, yTop, w, h);
  for (let row = 0; row < h; row++) {
    const yy = yTop + row;
    for (let col = 0; col < w; col++) {
      const t = col / Math.max(1, w - 1);
      const grain = hash((x + col) * 0.9 + Math.floor(row / 3) * 0.4 + seed);
      if (col === 0 || col === w - 1) {
        ctx.fillStyle = pal.outline;
        ctx.fillRect(x + col, yy, 1, 1);
      } else if (t > 0.72 || (t > 0.58 && grain > 0.55)) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x + col, yy, 1, 1);
      } else if (t < 0.26 && grain > 0.42) {
        ctx.fillStyle = pal.light;
        ctx.fillRect(x + col, yy, 1, 1);
      } else if (grain > 0.78) {
        ctx.fillStyle = pal.dark;
        ctx.fillRect(x + col, yy, 1, 1);
      }
    }
  }
}

function buildForestScene(W, H) {
  const sceneH = H + 260;
  const off = document.createElement('canvas');
  off.width = W;
  off.height = sceneH;
  const c = off.getContext('2d');
  c.imageSmoothingEnabled = false;

  const groundY = sceneH - Math.round(H * 0.36);
  const cx = Math.floor(W / 2);

  // Far misty trees
  const farCount = Math.max(7, Math.floor(W / 38));
  for (let i = 0; i < farCount; i++) {
    const tx = Math.round((i + 0.35 + hash(i * 5.3) * 0.45) * (W / farCount));
    const tw = 4 + (i % 3) * 2;
    c.fillStyle = '#5c8f7d';
    c.fillRect(tx, groundY - 220, tw, 224);
    c.fillStyle = '#4a7a6b';
    c.fillRect(tx + Math.floor(tw * 0.6), groundY - 220, Math.max(1, Math.ceil(tw * 0.4)), 224);
    paintLeafCluster(c, tx + tw / 2, groundY - 125 - (i % 3) * 22, 18, 12, ['#78b896', '#5c9c7d', '#447d64', '#33614d'], i + 10);
  }

  // Distant grass horizon ridge
  c.fillStyle = '#6db577';
  c.fillRect(0, groundY - 5, W, 6);
  c.fillStyle = '#529c62';
  for (let x = 0; x < W; x += 3) {
    const gh = 2 + Math.floor(hash(x * 0.7) * 4);
    c.fillRect(x, groundY - 5 - gh, 2, gh);
  }

  // Meadow ground with Bayer-dithered green bands
  const grassCols = ['#4aa85d', '#3a9150', '#2b7a43', '#206337', '#174c2b'];
  const meadowH = sceneH - groundY;
  for (let y = 0; y < meadowH; y++) {
    const f = y / Math.max(1, meadowH);
    const band = Math.min(grassCols.length - 2, Math.floor(f * (grassCols.length - 1)));
    const frac = f * (grassCols.length - 1) - band;
    const thresh = Math.floor(frac * 16);
    const brow = BAYER4[y & 3];
    c.fillStyle = grassCols[band];
    c.fillRect(0, groundY + y, W, 1);
    c.fillStyle = grassCols[band + 1];
    for (let x = 0; x < W; x++) {
      if (brow[x & 3] < thresh) c.fillRect(x, groundY + y, 1, 1);
    }
  }

  // Sunlit grass patches
  for (let i = 0; i < 6; i++) {
    const px = Math.round(W * (0.14 + hash(i * 19.3) * 0.72));
    const py = groundY + Math.round(14 + hash(i * 11.7) * (meadowH - 22));
    c.fillStyle = 'rgba(155, 224, 114, 0.25)';
    c.fillRect(px - 10, py, 20, 3);
    c.fillRect(px - 6, py - 1, 12, 5);
  }

  // Winding dirt footpath leading from foreground center to pond
  const pondY = groundY + 11;
  for (let y = pondY + 12; y < sceneH; y++) {
    const t = (y - (pondY + 12)) / Math.max(1, sceneH - (pondY + 12));
    const halfW = Math.round(2 + t * 11);
    const sway = Math.round(Math.sin(t * 4.2) * 3.5);
    const px = cx + sway;
    c.fillStyle = '#5a3d24';
    c.fillRect(px - halfW - 1, y, halfW * 2 + 2, 1);
    c.fillStyle = '#7d5634';
    c.fillRect(px - halfW, y, halfW * 2, 1);
    c.fillStyle = '#996d44';
    c.fillRect(px - Math.max(1, halfW - 2), y, Math.max(2, halfW), 1);
    if (hash(y * 3.7) > 0.65) {
      c.fillStyle = '#b58859';
      c.fillRect(px - Math.floor(halfW * 0.4), y, 2, 1);
    }
  }

  // Forest pond (sand bank + dark mossy rim + layered sky-blue water + lily pads + blossoms)
  const pondRx = Math.min(46, Math.round(W * 0.16));
  const pondRy = 10;
  for (let dy = -pondRy - 2; dy <= pondRy + 2; dy++) {
    for (let dx = -pondRx - 3; dx <= pondRx + 3; dx++) {
      const nd = (dx * dx) / ((pondRx + 2) * (pondRx + 2)) + (dy * dy) / ((pondRy + 1.5) * (pondRy + 1.5));
      if (nd > 1) continue;
      const x = cx + dx, y = pondY + dy;
      if (nd > 0.84) {
        c.fillStyle = dy < -2 ? '#dce8c6' : '#1b4a33';
      } else {
        const ref = (dx * dx) / ((pondRx * 0.55) ** 2) + ((dy - 1) * (dy - 1)) / ((pondRy * 0.55) ** 2);
        const shimmer = BAYER4[y & 3][x & 3] / 16;
        if (dy < -pondRy * 0.45) c.fillStyle = '#e2f2d5';
        else if (ref < 0.45 + shimmer * 0.3) c.fillStyle = '#c4ecff';
        else if (ref < 1.0 + shimmer * 0.4) c.fillStyle = '#7ac6f0';
        else if (dy > 3) c.fillStyle = '#2d689e';
        else c.fillStyle = '#4895cc';
      }
      c.fillRect(x, y, 1, 1);
    }
  }

  // Lily pads & pink/cream water lilies
  const pads = [
    { x: cx - Math.round(pondRx * 0.52), y: pondY + 3, w: 8, h: 3, flower: false },
    { x: cx + Math.round(pondRx * 0.36), y: pondY + 1, w: 9, h: 3, flower: true },
    { x: cx + Math.round(pondRx * 0.62), y: pondY + 4, w: 6, h: 2, flower: false },
    { x: cx - Math.round(pondRx * 0.2), y: pondY + 6, w: 6, h: 2, flower: true },
  ];
  for (const p of pads) {
    c.fillStyle = '#1b5c30';
    c.fillRect(p.x - 1, p.y + 1, p.w + 1, p.h);
    c.fillStyle = '#389948';
    c.fillRect(p.x, p.y, p.w, p.h);
    c.fillStyle = '#68c765';
    c.fillRect(p.x + 1, p.y, Math.max(2, p.w - 3), 1);
    if (p.flower) {
      c.fillStyle = '#ff99c2';
      c.fillRect(p.x + 2, p.y - 1, 3, 2);
      c.fillStyle = '#fff3b0';
      c.fillRect(p.x + 3, p.y - 1, 1, 1);
    }
  }

  // Reeds, cattails & pond-edge wildflowers
  const reedPositions = [
    cx - pondRx - 6, cx - pondRx - 2, cx - pondRx + 3, cx - pondRx + 8,
    cx + pondRx - 7, cx + pondRx - 2, cx + pondRx + 3, cx + pondRx + 7,
  ];
  for (let i = 0; i < reedPositions.length; i++) {
    const rx = reedPositions[i];
    const baseY = pondY + (i % 2 === 0 ? 4 : -1);
    const rh = 11 + (i % 3) * 4;
    c.fillStyle = '#246b38';
    c.fillRect(rx, baseY - rh, 1, rh);
    c.fillStyle = '#4db857';
    c.fillRect(rx + 1, baseY - rh + 2, 1, rh - 2);
    if (i % 2 === 0) {
      c.fillStyle = '#6e3a1e';
      c.fillRect(rx, baseY - rh - 3, 2, 4);
      c.fillStyle = '#94532e';
      c.fillRect(rx, baseY - rh - 3, 1, 3);
    }
  }

  // Wildflower dots around clearing
  const flowerCols = ['#ffffff', '#fff3a8', '#ff6b6b', '#8cc8ff', '#d68fff'];
  for (let i = 0; i < 48; i++) {
    const fx = Math.round(12 + hash(i * 31.7) * (W - 24));
    const fy = groundY + Math.round(4 + hash(i * 17.9) * (meadowH - 12));
    if (Math.abs(fx - cx) < pondRx + 2 && Math.abs(fy - pondY) < pondRy + 1) continue;
    c.fillStyle = '#205e32';
    c.fillRect(fx, fy + 1, 1, 2);
    c.fillStyle = flowerCols[i % flowerCols.length];
    c.fillRect(fx, fy, 1, 1);
    if (i % 4 === 0) c.fillRect(fx + 1, fy, 1, 1);
  }

  // Midground towering redwood trunks with organic flared roots
  const trunkPal = { outline: '#1c100a', dark: '#3b2316', mid: '#5c3822', light: '#855535' };
  const midTrunks = [
    { x: Math.round(W * 0.13), w: 13, rootOff: 5 },
    { x: Math.round(W * 0.27), w: 9, rootOff: -2 },
    { x: Math.round(W * 0.41), w: 7, rootOff: -3 },
    { x: Math.round(W * 0.62), w: 11, rootOff: 3 },
    { x: Math.round(W * 0.74), w: 7, rootOff: -2 },
    { x: Math.round(W * 0.85), w: 10, rootOff: 4 },
  ];

  const canopyCols = ['#56bd5e', '#328f47', '#1c6b39', '#0e4226'];
  const deepCanopy = ['#3a994d', '#21733c', '#13502d', '#09301b'];

  function paintBillowyCrown(cx, cy, spreadX, spreadY, cols, seed) {
    const lobes = [
      { dx: -spreadX * 0.55, dy: spreadY * 0.22, rx: spreadX * 0.48, ry: spreadY * 0.52 },
      { dx: spreadX * 0.55, dy: spreadY * 0.2, rx: spreadX * 0.48, ry: spreadY * 0.52 },
      { dx: -spreadX * 0.22, dy: -spreadY * 0.18, rx: spreadX * 0.52, ry: spreadY * 0.58 },
      { dx: spreadX * 0.24, dy: -spreadY * 0.14, rx: spreadX * 0.5, ry: spreadY * 0.55 },
      { dx: 0, dy: spreadY * 0.14, rx: spreadX * 0.64, ry: spreadY * 0.48 },
    ];
    for (let k = 0; k < lobes.length; k++) {
      const l = lobes[k];
      paintLeafCluster(c, cx + l.dx, cy + l.dy, l.rx, l.ry, cols, seed + k * 7);
    }
  }

  for (let i = 0; i < midTrunks.length; i++) {
    const tr = midTrunks[i];
    const rootY = groundY + tr.rootOff;
    paintTrunk(c, tr.x, 0, tr.w, rootY, trunkPal, i * 13 + 3);
    // Smooth organic tapered root flare
    for (let r = 0; r < 6; r++) {
      const flare = Math.floor((r * r) / 4);
      const yy = rootY - 5 + r;
      c.fillStyle = r < 4 ? trunkPal.mid : trunkPal.dark;
      c.fillRect(tr.x - flare, yy, tr.w + flare * 2, 1);
      c.fillStyle = trunkPal.outline;
      c.fillRect(tr.x - flare - 1, yy, 1, 1);
      c.fillRect(tr.x + tr.w + flare, yy, 1, 1);
    }
    // Overhanging leafy boughs attached cleanly to trunks (higher up in the canopy)
    if (i === 0 || i === 3 || i === 5) {
      const dir = i === 0 ? 1 : -1;
      const limbY = groundY - 120 - (i % 2) * 32;
      for (let step = 0; step < 24; step++) {
        const bx = tr.x + (dir > 0 ? tr.w - 2 : 0) + dir * step;
        const by = limbY - Math.round(step * 0.35);
        c.fillStyle = trunkPal.dark;
        c.fillRect(bx, by, 3, 4);
        c.fillStyle = trunkPal.light;
        c.fillRect(bx, by, 2, 1);
      }
      paintBillowyCrown(
        tr.x + (dir > 0 ? tr.w + 18 : -18),
        limbY - 12,
        24,
        15,
        i % 2 === 0 ? canopyCols : deepCanopy,
        i * 31 + 7
      );
    }
  }

  // Dense connected billowing redwood canopy across the upper climb zone (1m..120m)
  for (let i = 0; i < midTrunks.length; i++) {
    const tr = midTrunks[i];
    const midX = tr.x + Math.floor(tr.w / 2);
    paintBillowyCrown(midX, 28 + (i % 3) * 14, 34, 20, canopyCols, i * 19 + 11);
    paintBillowyCrown(midX + (i % 2 ? 12 : -12), 78 + (i % 2) * 18, 30, 18, deepCanopy, i * 23 + 3);
    paintBillowyCrown(midX, 134 + (i % 3) * 16, 28, 17, canopyCols, i * 29 + 5);
  }
  // Continuous lush treetop ceiling near top of forest buffer
  for (let x = 0; x <= W + 20; x += 34) {
    paintBillowyCrown(x, 12 + (x % 13), 32, 18, canopyCols, x + 41);
    paintBillowyCrown(x + 17, 46 + ((x * 3) % 15), 28, 16, deepCanopy, x + 83);
  }

  // Foreground massive framing redwoods on far left & far right
  const fgLeftW = Math.max(18, Math.round(W * 0.088));
  const fgRightW = Math.max(18, Math.round(W * 0.088));
  paintTrunk(c, -2, 0, fgLeftW, sceneH - 14, trunkPal, 77);
  paintTrunk(c, Math.round(W * 0.095), 0, Math.round(fgLeftW * 0.68), groundY + 12, trunkPal, 88);
  paintTrunk(c, W - fgRightW + 2, 0, fgRightW, sceneH - 8, trunkPal, 99);
  // Foreground foliage overhanging left & right edges
  paintBillowyCrown(fgLeftW + 10, groundY - 108, 28, 17, deepCanopy, 201);
  paintBillowyCrown(W - fgRightW - 10, groundY - 114, 30, 18, deepCanopy, 211);
  // Organic flared roots on framing redwoods
  for (let s = 0; s < 14; s++) {
    c.fillStyle = trunkPal.dark;
    c.fillRect(fgLeftW - 3 + s, groundY + 8 + Math.round(s * 0.6), 4, 3);
    c.fillRect(W - fgRightW - s, groundY + 12 + Math.round(s * 0.55), 4, 3);
  }

  // Foreground fallen mossy log on lower-left with concentric cut end & purple mushroom
  const logY = groundY + Math.round(meadowH * 0.44);
  const logW = Math.min(76, Math.round(W * 0.25));
  const logH = 11;
  c.fillStyle = '#24140c';
  c.fillRect(0, logY - 1, logW + 2, logH + 2);
  for (let row = 0; row < logH; row++) {
    c.fillStyle = row < 2 ? '#8f6039' : row < 5 ? '#6e4527' : row < 8 ? '#52311a' : '#361e10';
    c.fillRect(0, logY + row, logW - 3, 1);
  }
  // Bark texture knots & moss patches on top of log
  c.fillStyle = '#47ab4e';
  c.fillRect(8, logY - 1, 14, 2);
  c.fillRect(34, logY - 1, 18, 2);
  c.fillStyle = '#78d463';
  c.fillRect(10, logY - 1, 8, 1);
  c.fillRect(38, logY - 1, 10, 1);
  // Pale wood cut face
  c.fillStyle = '#e8d09b';
  c.fillRect(logW - 4, logY + 1, 5, logH - 2);
  c.fillStyle = '#b58d54';
  c.fillRect(logW - 3, logY + 3, 3, logH - 6);
  c.fillStyle = '#6e4527';
  c.fillRect(logW - 2, logY + 5, 1, 1);

  // Cute purple mushroom on log + pair near path
  function drawMushroom(mx, my, capW) {
    c.fillStyle = '#ede6dc';
    c.fillRect(mx - 1, my, 3, 4);
    c.fillStyle = '#c4b8ab';
    c.fillRect(mx + 1, my, 1, 4);
    c.fillStyle = '#7d2fa8';
    c.fillRect(mx - Math.floor(capW / 2), my - 2, capW, 3);
    c.fillStyle = '#c066eb';
    c.fillRect(mx - Math.floor(capW / 2) + 1, my - 3, Math.max(2, capW - 2), 2);
    c.fillStyle = '#f3ccff';
    c.fillRect(mx - 1, my - 3, 2, 1);
  }
  drawMushroom(Math.round(logW * 0.7), logY - 2, 9);
  drawMushroom(cx + 26, groundY + Math.round(meadowH * 0.68), 7);
  drawMushroom(cx + 33, groundY + Math.round(meadowH * 0.70), 6);

  // Foreground fern fronds left & right
  function drawFern(fx, fy, dir, len) {
    for (let i = 0; i < len; i++) {
      const x = fx + dir * i;
      const y = fy - Math.round(i * 0.65 - (i * i) / (len * 2.8));
      const leaf = Math.max(1, Math.round((1 - i / len) * 5));
      c.fillStyle = '#18542a';
      c.fillRect(x, y, 2, 2);
      c.fillStyle = i % 2 === 0 ? '#3ea84d' : '#65cf5d';
      c.fillRect(x, y - leaf, 1, leaf);
      c.fillRect(x - dir, y + 1, 1, Math.max(1, leaf - 1));
    }
  }
  drawFern(Math.round(W * 0.08), logY + 1, 1, 22);
  drawFern(Math.round(W * 0.14), logY - 1, -1, 16);
  drawFern(Math.round(W * 0.04), sceneH - 6, 1, 20);
  drawFern(Math.round(W * 0.89), sceneH - 12, -1, 20);

  // Mossy rock on lower-right
  const rkX = Math.round(W * 0.68);
  const rkY = groundY + Math.round(meadowH * 0.68);
  c.fillStyle = '#3c4c54';
  c.fillRect(rkX, rkY, 16, 6);
  c.fillStyle = '#627680';
  c.fillRect(rkX + 1, rkY - 1, 13, 5);
  c.fillStyle = '#8aa0ab';
  c.fillRect(rkX + 3, rkY - 1, 7, 2);

  // Foreground grass blades along bottom edge
  for (let x = 0; x < W; x += 2) {
    const bh = 5 + Math.floor(hash(x * 9.1) * 11);
    const lean = hash(x * 3.3) > 0.5 ? 1 : -1;
    c.fillStyle = x % 4 === 0 ? '#113d22' : '#1d5e33';
    c.fillRect(x, sceneH - bh, 1, bh);
    c.fillStyle = '#3c994c';
    c.fillRect(x + lean, sceneH - bh + 2, 1, Math.max(2, bh - 4));
  }

  return { canvas: off, groundY, pondY, sceneH };
}

export function createSkyCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  let W = 320;
  let H = 180;
  let currentScore = 0;
  let targetScore = 0;
  let startScore = 0;
  let climbStart = 0;
  let climbDuration = 0;
  let avatarId = 'krill';
  let shopPreviewId = null;
  let balloons = 3;
  let phase = 'menu';
  let answerTag = '';
  let cardAnchor = null;
  let climberPos = { x: 160, y: 90 };
  let dipUntil = 0;
  let boostUntil = 0;
  let twirlUntil = 0;
  let ascent = null;
  let lastApexNormY = 0.24;
  let particles = [];
  let windStreaks = [];
  let meteors = [];
  let frameTick = 0;
  let rafId = null;
  let lastTime = performance.now();
  let forest = null;
  let onScoreTick = null;
  let onClimberMove = null;

  const clouds = Array.from({ length: 16 }, (_, i) => ({
    x: (i * 89) % 420 - 60,
    y: (i * 47) % 260,
    w: 28 + (i % 4) * 16,
    h: 9 + (i % 3) * 4,
    speed: 2.2 + (i % 3) * 1.8,
    depth: 0.35 + (i % 3) * 0.28,
  }));

  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: hash(i * 13.7),
    y: hash(i * 29.3),
    vx: 1.5 + hash(i * 7.1) * 2.5,
    vy: -1.0 - hash(i * 19.9) * 2.0,
    phase: i * 1.4,
  }));

  const stars = Array.from({ length: 90 }, (_, i) => ({
    x: hash(i * 17.3 + 1),
    y: hash(i * 31.7 + 2),
    size: i % 8 === 0 ? 2 : 1,
    phase: i * 1.15,
    tint: i % 7 === 0 ? '#ffe599' : i % 11 === 0 ? '#8ce8ff' : i % 13 === 0 ? '#ffb3d9' : '#ffffff',
  }));

  function reducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(240, rect.height || window.innerHeight);
    const px = Math.max(2, Math.round(cssH / 184));
    W = Math.ceil(cssW / px);
    H = Math.ceil(cssH / px);
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
    forest = buildForestScene(W, H);
    climberPos = { x: Math.round(W * 0.5), y: Math.round(H * 0.48) };
  }

  function spawnBurst(cx, cy, tierId) {
    const cfg = TIER_BURST[tierId] ?? TIER_BURST.grounded;
    if (reducedMotion() || cfg.count === 0) return;
    for (let i = 0; i < cfg.count; i++) {
      const ang = (Math.PI * 2 * i) / cfg.count + (Math.random() - 0.5) * 0.35;
      const spd = (0.45 + Math.random() * 0.95) * cfg.speed;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd * 15,
        vy: Math.sin(ang) * spd * 15 - 9,
        life: 0.75 + Math.random() * 0.75,
        maxLife: 1.5,
        size: Math.random() > 0.45 ? 2 : 1,
        color: cfg.colors[i % cfg.colors.length],
        gravity: 16,
      });
    }
    for (let i = 0; i < cfg.wind; i++) {
      windStreaks.push({
        x: Math.random() * W,
        y: Math.random() * H - H * 0.4,
        len: 10 + Math.random() * 18,
        speed: 95 + Math.random() * 110,
        life: 0.9 + Math.random() * 0.7,
      });
    }
  }

  function spawnBalloonPop(cx, cy) {
    if (reducedMotion()) return;
    const cols = ['#f43f5e', '#38bdf8', '#facc15', '#ffffff'];
    for (let i = 0; i < 26; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * 30;
      particles.push({
        x: cx, y: cy - 14,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        life: 0.5 + Math.random() * 0.4, maxLife: 0.9,
        size: 2, color: cols[i % cols.length], gravity: 24,
      });
    }
  }

  function spawnBalloonRestore(cx, cy) {
    if (reducedMotion()) return;
    for (let i = 0; i < 24; i++) {
      const ang = (Math.PI * 2 * i) / 24;
      particles.push({
        x: cx, y: cy - 14,
        vx: Math.cos(ang) * 20, vy: Math.sin(ang) * 20 - 10,
        life: 0.85, maxLife: 0.85,
        size: 2, color: i % 2 ? '#ffd166' : '#ff5d8f', gravity: -6,
      });
    }
  }

  function drawSunbeamsAndMotes(score, camY, nowSec, dt) {
    const beamAlpha = clamp(1 - score / 240, 0, 1);
    if (beamAlpha <= 0.02) return;

    ctx.save();
    const rays = [
      { topX: W * 0.56, wTop: 14, wBot: 30, a: 0.11 },
      { topX: W * 0.72, wTop: 18, wBot: 36, a: 0.13 },
      { topX: W * 0.92, wTop: 22, wBot: 42, a: 0.11 },
      { topX: W * 0.34, wTop: 10, wBot: 22, a: 0.08 },
    ];
    for (let i = 0; i < rays.length; i++) {
      const r = rays[i];
      const sway = reducedMotion() ? 0 : Math.sin(nowSec * 0.5 + i * 1.7) * 3;
      ctx.fillStyle = `rgba(255, 252, 218, ${(r.a * beamAlpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(r.topX + sway, 0);
      ctx.lineTo(r.topX + r.wTop + sway, 0);
      ctx.lineTo(r.topX - H * 0.58 + r.wBot + sway, H);
      ctx.lineTo(r.topX - H * 0.58 + sway, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Floating dust motes
    for (const m of motes) {
      if (!reducedMotion()) {
        m.x = (m.x + (m.vx * dt) / W + 1) % 1;
        m.y = (m.y + (m.vy * dt) / H + 1) % 1;
      }
      const glow = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(nowSec * 2.6 + m.phase));
      ctx.globalAlpha = beamAlpha * glow * 0.72;
      ctx.fillStyle = '#fff9d6';
      ctx.fillRect(Math.floor(m.x * W), Math.floor((m.y * H + camY * 0.3) % H), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function drawPondSparkles(camY, nowSec) {
    if (!forest) return;
    const drawY = H - forest.sceneH + camY;
    const py = Math.round(drawY + forest.pondY);
    if (py < -15 || py > H + 15) return;
    const cx = Math.floor(W / 2);
    for (let i = 0; i < 6; i++) {
      const blink = Math.sin(nowSec * 3.8 + i * 2.1);
      if (blink < 0.45) continue;
      const sx = cx + Math.round((hash(i * 19.1) - 0.5) * 44);
      const sy = py + Math.round((hash(i * 7.3) - 0.5) * 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 1, 1);
      if (blink > 0.8) {
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
      }
    }
  }

  function drawMountainRidges(score, camY) {
    if (score < 160 || score > 760) return;
    const appear = clamp((score - 160) / 110, 0, 1);
    const fade = clamp(1 - (score - 560) / 200, 0, 1);
    const a = appear * fade;
    if (a <= 0.02) return;

    const baseY = Math.round(H * 0.92 + (score - 340) * 0.22);
    ctx.save();
    ctx.globalAlpha = a;
    const layers = [
      { col: score > 460 ? '#4d4173' : '#4a7ea8', snow: '#f0e6f5', amp: 28, freq: 0.032, off: 0, yOff: -12 },
      { col: score > 460 ? '#322b52' : '#2f5f82', snow: '#ffd8ba', amp: 22, freq: 0.048, off: 45, yOff: 2 },
    ];
    for (const lay of layers) {
      for (let x = 0; x < W; x++) {
        const h = Math.round(
          Math.abs(Math.sin(x * lay.freq + lay.off) * lay.amp) +
          Math.abs(Math.sin(x * lay.freq * 2.3 + lay.off) * lay.amp * 0.4)
        );
        const top = baseY + lay.yOff - h;
        if (top >= H) continue;
        ctx.fillStyle = lay.col;
        ctx.fillRect(x, top, 1, H - top);
        if (h > lay.amp * 0.95) {
          ctx.fillStyle = lay.snow;
          ctx.fillRect(x, top, 1, Math.min(6, h - Math.round(lay.amp * 0.9)));
        }
      }
    }
    ctx.restore();
  }

  function drawClouds(score, dt) {
    const enter = clamp((score - 110) / 110, 0, 1);
    const leave = clamp(1 - (score - 720) / 480, 0, 1);
    const alpha = enter * leave;
    if (alpha <= 0.02) return;
    const hi = score > 460 ? `rgba(255, 224, 190, ${0.86 * alpha})` : `rgba(255, 255, 255, ${0.9 * alpha})`;
    const mid = score > 460 ? `rgba(235, 162, 146, ${0.78 * alpha})` : `rgba(218, 238, 252, ${0.82 * alpha})`;
    const shade = score > 460 ? `rgba(148, 86, 118, ${0.65 * alpha})` : `rgba(166, 202, 232, ${0.72 * alpha})`;
    const scrollY = (score * 0.55) % (H + 70);

    for (const c of clouds) {
      if (!reducedMotion()) c.x += c.speed * dt;
      if (c.x > W + 45) c.x = -c.w - 15;
      const y = ((c.y + scrollY * c.depth) % (H + 50)) - 25;
      const x = Math.round(c.x);
      const ry = Math.round(y);
      ctx.fillStyle = shade;
      ctx.fillRect(x, ry + 3, c.w, c.h);
      ctx.fillStyle = mid;
      ctx.fillRect(x + 2, ry + 1, c.w - 4, c.h - 1);
      ctx.fillStyle = hi;
      ctx.fillRect(x + 5, ry - 2, c.w - 10, Math.max(3, c.h - 3));
      ctx.fillRect(x + Math.round(c.w * 0.25), ry - 4, Math.round(c.w * 0.44), 4);
    }
  }

  function drawSpace(score, nowSec, dt) {
    const starAlpha = clamp((score - 680) / 620, 0, 1);
    if (starAlpha <= 0) return;

    for (const st of stars) {
      const tw = 0.48 + 0.52 * Math.sin(nowSec * 2.4 + st.phase);
      ctx.globalAlpha = starAlpha * tw;
      ctx.fillStyle = st.tint;
      const sy = ((st.y * H + score * 0.08) % H);
      ctx.fillRect(Math.floor(st.x * W), Math.floor(sy), st.size, st.size);
    }
    ctx.globalAlpha = 1;

    // Shooting meteors in mesosphere & space
    if (score > 1100 && !reducedMotion() && Math.random() < 0.015 && meteors.length < 3) {
      meteors.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.5,
        vx: -85 - Math.random() * 55,
        vy: 38 + Math.random() * 25,
        life: 0.45,
      });
    }
    if (meteors.length > 0) {
      meteors = meteors.filter(m => {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.life -= dt;
        if (m.life <= 0) return false;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(m.x), Math.round(m.y), 2, 1);
        ctx.fillStyle = 'rgba(77, 227, 255, 0.7)';
        ctx.fillRect(Math.round(m.x + 2), Math.round(m.y - 1), 3, 1);
        ctx.fillRect(Math.round(m.x + 5), Math.round(m.y - 2), 3, 1);
        return true;
      });
    }

    // Emerald-cyan aurora ribbons around 1600-2800
    if (score > 1550 && score < 2850) {
      const a = 1 - Math.abs(score - 2200) / 650;
      for (let x = 0; x < W; x += 4) {
        const y = Math.floor(H * 0.26 + Math.sin(x * 0.07 + nowSec * 1.1) * 9);
        ctx.fillStyle = `rgba(77, 227, 255, ${clamp(a * 0.24, 0, 0.24)})`;
        ctx.fillRect(x, y, 4, 14);
        ctx.fillStyle = `rgba(90, 208, 122, ${clamp(a * 0.22, 0, 0.22)})`;
        ctx.fillRect(x, y + 6, 4, 12);
      }
    }

    // Curved glowing blue Earth horizon around 1700-3600
    if (score > 1680 && score < 3700) {
      const drop = clamp((score - 1680) / 2020, 0, 1);
      const ey = Math.floor(H * (0.86 + drop * 0.42));
      ctx.fillStyle = '#2474c4';
      ctx.beginPath();
      ctx.arc(W / 2, ey + W * 0.68, W * 0.72, Math.PI * 1.12, Math.PI * 1.88);
      ctx.fill();
      ctx.strokeStyle = '#7deaff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Deep-space colorful pixel nebulae (6000+)
    if (score > 6000) {
      const a = clamp((score - 6000) / 3000, 0, 0.34);
      ctx.fillStyle = `rgba(255, 93, 143, ${a * 0.7})`;
      ctx.fillRect(Math.floor(W * 0.12), Math.floor(H * 0.18), Math.floor(W * 0.42), 16);
      ctx.fillStyle = `rgba(77, 227, 255, ${a * 0.75})`;
      ctx.fillRect(Math.floor(W * 0.44), Math.floor(H * 0.34), Math.floor(W * 0.38), 14);
      ctx.fillStyle = `rgba(176, 92, 255, ${a * 0.85})`;
      ctx.fillRect(Math.floor(W * 0.24), Math.floor(H * 0.26), Math.floor(W * 0.46), 12);
    }
  }

  function drawBalloons(cx, cy, count, nowSec) {
    const visible = clamp(count, 0, 3);
    const offsets = visible === 3
      ? [[-7, -14], [0, -19], [7, -14]]
      : visible === 2
        ? [[-5, -16], [5, -16]]
        : visible === 1
          ? [[0, -18]]
          : [];
    offsets.forEach(([ox, oy], idx) => {
      const sway = reducedMotion() ? 0 : Math.sin(nowSec * 3.1 + idx * 1.7) * 1.1;
      const bx = Math.round(cx + ox + sway);
      const by = Math.round(cy + oy);
      // Diagonal pixel string from balloon knot to krill grip
      const steps = Math.max(4, Math.abs(cy - (by + 4)));
      ctx.fillStyle = '#e6d7b8';
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        ctx.fillRect(Math.round(lerp(bx, cx, t)), Math.round(lerp(by + 5, cy, t)), 1, 1);
      }
      const col = BALLOON_COLORS[idx % BALLOON_COLORS.length];
      // Plump rounded teardrop pixel balloon outline
      ctx.fillStyle = '#1d1430';
      ctx.fillRect(bx - 2, by - 5, 5, 1);
      ctx.fillRect(bx - 3, by - 4, 7, 1);
      ctx.fillRect(bx - 4, by - 3, 9, 5);
      ctx.fillRect(bx - 3, by + 2, 7, 2);
      ctx.fillRect(bx - 2, by + 4, 5, 1);
      ctx.fillRect(bx - 1, by + 5, 3, 1);
      // Rounded fill
      ctx.fillStyle = col.main;
      ctx.fillRect(bx - 2, by - 4, 5, 1);
      ctx.fillRect(bx - 3, by - 3, 7, 5);
      ctx.fillRect(bx - 2, by + 2, 5, 2);
      ctx.fillRect(bx - 1, by + 4, 3, 1);
      // Shaded lower-right crescent
      ctx.fillStyle = col.shade;
      ctx.fillRect(bx + 2, by - 2, 2, 4);
      ctx.fillRect(bx + 1, by + 2, 2, 2);
      ctx.fillRect(bx - 1, by + 3, 2, 1);
      // Crisp specular highlight
      ctx.fillStyle = col.hi;
      ctx.fillRect(bx - 2, by - 3, 2, 2);
      ctx.fillRect(bx - 2, by - 1, 1, 1);
    });
  }

  function drawClimber(nowMs) {
    const activeId = phase === 'shop' && shopPreviewId ? shopPreviewId : avatarId;
    const sprite = SPRITES[activeId] ?? SPRITES.krill;
    const frameCount = sprite.frames.length;
    const frameIndex = ((Math.floor(Math.max(0, frameTick) / 10) % frameCount) + frameCount) % frameCount;
    const frame = sprite.frames[frameIndex];
    const nowSec = nowMs / 1000;

    let targetX = Math.round(W * 0.5);
    let targetY = Math.round(H * 0.46);
    let snapDirectly = false;
    let shakeX = 0;
    let shakeY = 0;

    if (phase === 'menu') {
      targetX = Math.round(W * 0.5);
      targetY = Math.round(H * 0.50);
    } else if (phase === 'shop') {
      targetX = Math.round(W * (W > 240 ? 0.38 : 0.5));
      targetY = Math.round(H * 0.46);
    } else if (phase === 'ready' || phase === 'answering') {
      if (cardAnchor) {
        targetX = Math.round(clamp(cardAnchor.x, 0.14, 0.86) * W);
        targetY = Math.round(clamp(cardAnchor.y, 0.18, 0.70) * H);
      } else {
        targetX = Math.round(W * 0.32);
        targetY = Math.round(H * 0.36);
      }
    } else if (phase === 'travel' && ascent) {
      snapDirectly = true;
      const cfg = TIER_BURST[ascent.tierId] ?? TIER_BURST.grounded;
      const t = clamp((nowMs - ascent.startMs) / Math.max(1, ascent.duration), 0, 1);
      const startY = H * 0.72;
      if (ascent.tierId === 'noLift') {
        const wobble = Math.sin(t * Math.PI * 5) * (1 - t) * 5;
        const sink = Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5) * (H * 0.11);
        targetX = Math.round(W * 0.5 + wobble);
        targetY = Math.round(H * 0.48 + sink);
      } else {
        const apexY = Math.max(H * 0.22, startY - H * cfg.riseRatio);
        let y;
        if (t < 0.12) {
          // Brief anticipation dip before launch
          const u = t / 0.12;
          y = startY + Math.sin(u * Math.PI) * 5;
        } else if (t < 0.88) {
          // Smooth accelerated rise whose height scales with answer tier!
          const u = (t - 0.12) / 0.76;
          const eased = 1 - Math.pow(1 - u, 2.4);
          y = lerp(startY, apexY, eased);
          if (!reducedMotion() && cfg.trailRate > 0 && Math.random() < cfg.trailRate) {
            particles.push({
              x: W * 0.5 + (Math.random() - 0.5) * 10,
              y: y + sprite.size * 0.4,
              vx: (Math.random() - 0.5) * 14,
              vy: 20 + Math.random() * 28,
              life: 0.45 + Math.random() * 0.35,
              maxLife: 0.8,
              size: Math.random() > 0.5 ? 2 : 1,
              color: cfg.colors[Math.floor(Math.random() * cfg.colors.length)],
              gravity: 10,
            });
          }
          if (!reducedMotion() && cfg.wind > 0 && Math.random() < clamp(cfg.wind / 35, 0.15, 0.85)) {
            windStreaks.push({
              x: Math.random() * W,
              y: -14,
              len: 10 + Math.random() * 18,
              speed: 95 + cfg.wind * 4 + Math.random() * 60,
              life: 0.75 + Math.random() * 0.5,
            });
          }
          if (!reducedMotion() && cfg.shake > 0 && u < 0.65) {
            shakeX = (Math.random() - 0.5) * cfg.shake;
            shakeY = (Math.random() - 0.5) * cfg.shake;
          }
        } else {
          // Gentle triumphant hover at apex before Tier Reveal
          y = apexY;
        }
        const sway = Math.sin(t * Math.PI * 3) * (1 - t * 0.6) * 4;
        targetX = Math.round(W * 0.5 + sway);
        targetY = Math.round(y);
        lastApexNormY = clamp(apexY / H, 0.13, 0.34);
      }
    } else if (phase === 'travel') {
      targetX = Math.round(W * 0.5);
      targetY = Math.round(H * 0.46);
    } else if (phase === 'result') {
      targetX = Math.round(W * 0.5);
      targetY = Math.round(H * clamp(lastApexNormY, 0.23, 0.28));
    } else if (phase === 'finish') {
      targetX = Math.round(W * 0.16);
      targetY = Math.round(H * 0.28);
    }

    if (reducedMotion() || snapDirectly) {
      climberPos.x = targetX;
      climberPos.y = targetY;
    } else {
      climberPos.x = lerp(climberPos.x, targetX, 0.16);
      climberPos.y = lerp(climberPos.y, targetY, 0.16);
    }

    const bob = reducedMotion() ? 0 : Math.sin(nowSec * 3.1) * 2.2;
    const dip = nowMs < dipUntil ? Math.sin(((dipUntil - nowMs) / 600) * Math.PI) * 8 : 0;
    const boost = nowMs < boostUntil ? -Math.sin(((boostUntil - nowMs) / 900) * Math.PI) * 6 : 0;
    let twirlHop = 0;
    let flipX = false;
    if (nowMs < twirlUntil) {
      const p = 1 - (twirlUntil - nowMs) / 700;
      twirlHop = -Math.sin(p * Math.PI) * 14;
      flipX = p > 0.25 && p < 0.75;
    }

    const cx = Math.round(climberPos.x + shakeX);
    const cy = Math.round(climberPos.y + bob + dip + boost + twirlHop + shakeY);

    if (sprite.hangs) {
      drawBalloons(cx, cy - Math.floor(sprite.size / 2) + 4, balloons, nowSec);
    }

    const ox = Math.round(cx - sprite.size / 2);
    const oy = Math.round(cy - sprite.size / 2);
    for (let r = 0; r < sprite.size; r++) {
      const row = frame[r];
      for (let col = 0; col < sprite.size; col++) {
        const ch = row[flipX ? sprite.size - 1 - col : col];
        if (ch === '.') continue;
        ctx.fillStyle = sprite.palette[ch];
        ctx.fillRect(ox + col, oy + r, 1, 1);
      }
    }

    if (sprite.trail && !reducedMotion() && Math.random() < 0.35) {
      particles.push({
        x: cx - 5 + (Math.random() - 0.5) * 6,
        y: cy + 4 + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 6,
        vy: 14 + Math.random() * 10,
        life: 0.45,
        maxLife: 0.45,
        size: 1,
        color: sprite.trail,
        gravity: 4,
      });
    }

    if (onClimberMove && W > 0 && H > 0) {
      onClimberMove(cx / W, (cy + sprite.size * 0.55) / H);
    }
  }

  function step(now) {
    const dt = clamp((now - lastTime) / 1000, 0, 0.05);
    lastTime = now;
    frameTick += dt * 45;

    const prevScore = currentScore;
    if (climbDuration > 0 && now < climbStart + climbDuration) {
      const t = clamp((now - climbStart) / climbDuration, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      currentScore = lerp(startScore, targetScore, eased);
    } else {
      currentScore = targetScore;
      climbDuration = 0;
    }
    if (onScoreTick && Math.abs(currentScore - prevScore) > 0.05) {
      onScoreTick(currentScore);
    }

    const effectiveScore = phase === 'shop' ? 0 : currentScore;
    const camY = cameraHeightForScore(effectiveScore);
    const sky = sampleSky(effectiveScore);
    drawDitherSky(ctx, W, H, sky);

    const nowSec = now / 1000;
    drawSpace(effectiveScore, nowSec, dt);
    drawMountainRidges(effectiveScore, camY);
    drawClouds(effectiveScore, dt);

    if (forest) {
      const drawY = Math.round(H - forest.sceneH + camY);
      if (drawY < H + 40) {
        ctx.drawImage(forest.canvas, 0, drawY);
        drawPondSparkles(camY, nowSec);
      }
    }

    drawSunbeamsAndMotes(effectiveScore, camY, nowSec, dt);

    if (windStreaks.length > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
      windStreaks = windStreaks.filter(s => {
        s.y += s.speed * dt;
        s.life -= dt;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, Math.round(s.len));
        return s.life > 0 && s.y < H + 24;
      });
    }

    drawClimber(now);

    if (particles.length > 0) {
      particles = particles.filter(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.gravity * dt;
        p.life -= dt;
        if (p.life <= 0) return false;
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
        return true;
      });
      ctx.globalAlpha = 1;
    }

    rafId = window.requestAnimationFrame(step);
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = window.requestAnimationFrame(step);

  return {
    setScore(score, immediate = false, duration = 1200) {
      if (immediate || reducedMotion()) {
        currentScore = score;
        targetScore = score;
        climbDuration = 0;
        onScoreTick?.(currentScore);
        return;
      }
      startScore = currentScore;
      targetScore = score;
      climbStart = performance.now();
      climbDuration = duration;
    },
    onAltitudeChange(cb) {
      onScoreTick = cb;
    },
    onClimberMove(cb) {
      onClimberMove = cb;
    },
    startAscent(tierId, duration = 2930) {
      ascent = { tierId, startMs: performance.now(), duration };
      if (tierId === 'noLift') {
        dipUntil = performance.now() + 700;
      } else {
        boostUntil = performance.now() + 700;
        spawnBurst(Math.round(W * 0.5), Math.round(H * 0.72), tierId);
      }
    },
    setAvatar(id) {
      avatarId = SPRITES[id] ? id : 'krill';
    },
    setShopPreview(id) {
      shopPreviewId = id && SPRITES[id] ? id : null;
    },
    setBalloons(count) {
      balloons = count;
    },
    setPhase(next) {
      phase = next;
      if (next !== 'travel') {
        answerTag = '';
        ascent = null;
      }
    },
    setCardAnchor(normX, normY) {
      cardAnchor = normX != null && normY != null ? { x: normX, y: normY } : null;
    },
    setAnswerTag(text) {
      answerTag = String(text ?? '');
    },
    triggerTwirl() {
      twirlUntil = performance.now() + 700;
      spawnBurst(Math.round(climberPos.x), Math.round(climberPos.y), 'treetop');
    },
    celebrate(tierId) {
      const cx = Math.round(W * 0.5);
      const cy = Math.round(H * 0.44);
      if (tierId === 'noLift') {
        dipUntil = performance.now() + 600;
      } else {
        boostUntil = performance.now() + 900;
        spawnBurst(cx, cy, tierId);
      }
    },
    popBalloon() {
      spawnBalloonPop(Math.round(W * 0.5), Math.round(H * 0.44));
    },
    restoreBalloon() {
      spawnBalloonRestore(Math.round(W * 0.5), Math.round(H * 0.44));
    },
    destroy() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
