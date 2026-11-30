import { SPRITES } from './avatar-sprites.js';

const SKY_STOPS = [
  { score: 0, top: [108, 198, 232], bot: [215, 246, 238] },
  { score: 250, top: [64, 158, 232], bot: [168, 224, 250] },
  { score: 410, top: [56, 126, 206], bot: [232, 206, 168] },
  { score: 514, top: [72, 86, 158], bot: [246, 162, 108] },
  { score: 650, top: [42, 46, 108], bot: [224, 108, 92] },
  { score: 900, top: [18, 22, 62], bot: [68, 56, 114] },
  { score: 1500, top: [8, 10, 28], bot: [22, 34, 72] },
  { score: 1800, top: [5, 7, 18], bot: [24, 58, 118] },
  { score: 2350, top: [4, 6, 16], bot: [44, 118, 188] },
  { score: 3500, top: [4, 5, 14], bot: [14, 16, 36] },
  { score: 8500, top: [10, 6, 28], bot: [38, 18, 66] },
  { score: 14000, top: [24, 8, 42], bot: [10, 32, 58] },
  { score: 16500, top: [6, 4, 20], bot: [52, 14, 64] },
];

const BALLOON_COLORS = [
  { main: '#33b5ff', hi: '#a3e4ff', shade: '#1a74b8' },
  { main: '#f24b33', hi: '#ff9d8a', shade: '#a8231a' },
  { main: '#f5b935', hi: '#ffea94', shade: '#b57712' },
];

const TIER_BURST = {
  skyHigh: { count: 48, colors: ['#ffd43b', '#fff3a1', '#ff922b', '#ffffff'], speed: 4.4, wind: 22 },
  jetStream: { count: 32, colors: ['#ff5252', '#ff922b', '#ffd43b', '#ffffff'], speed: 3.6, wind: 16 },
  cloudNine: { count: 22, colors: ['#ffffff', '#ffe8cc', '#ff922b'], speed: 2.6, wind: 11 },
  kite: { count: 16, colors: ['#51cf66', '#b2f2bb', '#ffffff'], speed: 2.2, wind: 8 },
  treetop: { count: 12, colors: ['#4dabf7', '#a5d8ff', '#ffffff'], speed: 1.9, wind: 6 },
  grounded: { count: 8, colors: ['#dee2e6', '#ffffff'], speed: 1.5, wind: 4 },
  noLift: { count: 0, colors: [], speed: 0, wind: 0 },
};

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function sampleSky(score) {
  if (score <= SKY_STOPS[0].score) return SKY_STOPS[0];
  for (let i = 1; i < SKY_STOPS.length; i++) {
    if (score <= SKY_STOPS[i].score) {
      const a = SKY_STOPS[i - 1], b = SKY_STOPS[i];
      const t = (score - a.score) / (b.score - a.score);
      return {
        top: a.top.map((v, k) => Math.round(lerp(v, b.top[k], t))),
        bot: a.bot.map((v, k) => Math.round(lerp(v, b.bot[k], t))),
      };
    }
  }
  return SKY_STOPS[SKY_STOPS.length - 1];
}

function rgb(c) { return `rgb(${c[0]},${c[1]},${c[2]})`; }

export function createSkyCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const px = 4;
  let W = 320;
  let H = 180;
  let currentScore = 0;
  let targetScore = 0;
  let startScore = 0;
  let climbStart = 0;
  let climbDuration = 0;
  let avatarId = 'krill';
  let balloons = 3;
  let phase = 'menu';
  let dipUntil = 0;
  let boostUntil = 0;
  let windIntensity = 0;
  let particles = [];
  let windStreaks = [];
  let frameTick = 0;
  let rafId = null;
  let lastTime = performance.now();

  const clouds = Array.from({ length: 14 }, (_, i) => ({
    x: (i * 97) % 420 - 40,
    y: (i * 53) % 240,
    w: 26 + (i % 4) * 14,
    h: 8 + (i % 3) * 4,
    speed: 3 + (i % 3) * 2.2,
    depth: 0.4 + (i % 3) * 0.3,
  }));

  const stars = Array.from({ length: 75 }, (_, i) => ({
    x: ((i * 173 + 29) % 1000) / 1000,
    y: ((i * 257 + 71) % 1000) / 1000,
    size: i % 7 === 0 ? 2 : 1,
    phase: i * 1.1,
    tint: i % 9 === 0 ? '#ffe099' : i % 11 === 0 ? '#99d6ff' : '#ffffff',
  }));

  function reducedMotion() {
    return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(320, rect.width || window.innerWidth);
    const cssH = Math.max(240, rect.height || window.innerHeight);
    W = Math.ceil(cssW / px);
    H = Math.ceil(cssH / px);
    canvas.width = W;
    canvas.height = H;
    ctx.imageSmoothingEnabled = false;
  }

  function spawnBurst(cx, cy, tierId) {
    const cfg = TIER_BURST[tierId] ?? TIER_BURST.grounded;
    if (reducedMotion() || cfg.count === 0) return;
    windIntensity = Math.max(windIntensity, cfg.wind);
    for (let i = 0; i < cfg.count; i++) {
      const ang = (Math.PI * 2 * i) / cfg.count + (Math.random() - 0.5) * 0.4;
      const spd = (0.4 + Math.random() * 0.9) * cfg.speed;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd * 14,
        vy: Math.sin(ang) * spd * 14 - 8,
        life: 0.7 + Math.random() * 0.7,
        maxLife: 1.4,
        size: Math.random() > 0.5 ? 2 : 1,
        color: cfg.colors[i % cfg.colors.length],
        gravity: 16,
      });
    }
    for (let i = 0; i < cfg.wind; i++) {
      windStreaks.push({
        x: Math.random() * W,
        y: Math.random() * H - H * 0.5,
        len: 8 + Math.random() * 14,
        speed: 80 + Math.random() * 90,
        life: 0.9 + Math.random() * 0.6,
      });
    }
  }

  function spawnBalloonPop(cx, cy) {
    if (reducedMotion()) return;
    const cols = ['#f24b33', '#33b5ff', '#f5b935', '#ffffff'];
    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * 28;
      particles.push({
        x: cx,
        y: cy - 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.5 + Math.random() * 0.4,
        maxLife: 0.9,
        size: 2,
        color: cols[i % cols.length],
        gravity: 24,
      });
    }
  }

  function spawnBalloonRestore(cx, cy) {
    if (reducedMotion()) return;
    for (let i = 0; i < 22; i++) {
      const ang = (Math.PI * 2 * i) / 22;
      particles.push({
        x: cx,
        y: cy - 14,
        vx: Math.cos(ang) * 18,
        vy: Math.sin(ang) * 18 - 10,
        life: 0.8,
        maxLife: 0.8,
        size: 2,
        color: i % 2 ? '#ffd43b' : '#ff6b9d',
        gravity: -6,
      });
    }
  }

  function drawForestGround(groundOffset) {
    const baseY = Math.round(H * 0.68 + groundOffset);
    if (baseY > H + 40) return;

    // Distant trees silhouette
    ctx.fillStyle = '#3b7d5e';
    for (let x = 0; x < W; x += 18) {
      const h = 18 + ((x * 13) % 14);
      ctx.fillRect(x, baseY - h, 12, h + 4);
    }

    // Sunbeams from upper right
    ctx.fillStyle = 'rgba(255, 250, 200, 0.16)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(W * (0.58 + i * 0.14), Math.max(0, baseY - 120));
      ctx.lineTo(W * (0.64 + i * 0.14), Math.max(0, baseY - 120));
      ctx.lineTo(W * (0.42 + i * 0.14), baseY + 24);
      ctx.lineTo(W * (0.34 + i * 0.14), baseY + 24);
      ctx.closePath();
      ctx.fill();
    }

    // Grass meadow
    ctx.fillStyle = '#47a855';
    ctx.fillRect(0, baseY, W, H - baseY + 40);
    ctx.fillStyle = '#358a46';
    for (let y = baseY + 4; y < H + 10; y += 6) {
      for (let x = (y % 12); x < W; x += 14) {
        ctx.fillRect(x, y, 4, 2);
      }
    }

    // Dirt path leading to pond
    const cx = Math.floor(W / 2);
    ctx.fillStyle = '#996f47';
    ctx.fillRect(cx - 4, baseY + 12, 8, H - baseY + 30);
    ctx.fillStyle = '#b38559';
    ctx.fillRect(cx - 2, baseY + 14, 3, H - baseY + 30);

    // Forest pond
    ctx.fillStyle = '#5bb8e6';
    ctx.fillRect(cx - 26, baseY + 3, 52, 11);
    ctx.fillRect(cx - 20, baseY + 1, 40, 15);
    ctx.fillStyle = '#9be0ff';
    ctx.fillRect(cx - 14, baseY + 4, 26, 6);
    // Lily pads
    ctx.fillStyle = '#2d8a3c';
    ctx.fillRect(cx - 18, baseY + 9, 6, 3);
    ctx.fillRect(cx + 12, baseY + 7, 7, 3);
    ctx.fillStyle = '#ff9bb8';
    ctx.fillRect(cx + 15, baseY + 6, 2, 2);

    // Foreground pine tree trunks framing left and right
    const trunks = [
      { x: 4, w: 14 }, { x: 26, w: 9 },
      { x: W - 18, w: 14 }, { x: W - 36, w: 9 },
    ];
    for (const tr of trunks) {
      ctx.fillStyle = '#593624';
      ctx.fillRect(tr.x, baseY - 95, tr.w, 108);
      ctx.fillStyle = '#734832';
      ctx.fillRect(tr.x + 2, baseY - 95, Math.max(2, tr.w - 6), 108);
      ctx.fillStyle = '#266b3a';
      ctx.fillRect(tr.x - 10, baseY - 105, tr.w + 20, 26);
      ctx.fillStyle = '#388e4d';
      ctx.fillRect(tr.x - 6, baseY - 98, tr.w + 12, 14);
    }
  }

  function drawClouds(score, dt) {
    const alpha = score < 1200 ? clamp(1 - Math.max(0, score - 650) / 550, 0, 1) : 0;
    if (alpha <= 0.02) return;
    const tint = score > 450 ? `rgba(255, 214, 186, ${0.72 * alpha})` : `rgba(255, 255, 255, ${0.85 * alpha})`;
    const shade = score > 450 ? `rgba(210, 130, 128, ${0.65 * alpha})` : `rgba(212, 232, 248, ${0.75 * alpha})`;
    const scrollY = (score * 0.45) % (H + 60);
    for (const c of clouds) {
      if (!reducedMotion()) c.x += c.speed * dt;
      if (c.x > W + 40) c.x = -c.w - 10;
      const y = ((c.y + scrollY * c.depth) % (H + 40)) - 20;
      const x = Math.round(c.x);
      const ry = Math.round(y);
      ctx.fillStyle = shade;
      ctx.fillRect(x, ry + 2, c.w, c.h);
      ctx.fillStyle = tint;
      ctx.fillRect(x + 2, ry, c.w - 4, c.h - 2);
      ctx.fillRect(x + 6, ry - 3, c.w - 12, 4);
    }
  }

  function drawSpace(score, nowSec) {
    const starAlpha = clamp((score - 700) / 700, 0, 1);
    if (starAlpha <= 0) return;

    for (const st of stars) {
      const tw = 0.55 + 0.45 * Math.sin(nowSec * 2.2 + st.phase);
      ctx.globalAlpha = starAlpha * tw;
      ctx.fillStyle = st.tint;
      const sy = ((st.y * H + score * 0.08) % H);
      ctx.fillRect(Math.floor(st.x * W), Math.floor(sy), st.size, st.size);
    }
    ctx.globalAlpha = 1;

    // Aurora band around 1800-2400
    if (score > 1600 && score < 2700) {
      const a = 1 - Math.abs(score - 2150) / 550;
      ctx.fillStyle = `rgba(72, 240, 178, ${clamp(a * 0.24, 0, 0.25)})`;
      for (let x = 0; x < W; x += 6) {
        const y = Math.floor(H * 0.28 + Math.sin(x * 0.08 + nowSec) * 8);
        ctx.fillRect(x, y, 6, 18);
      }
    }

    // Curved Earth horizon around 1750-3200
    if (score > 1700 && score < 3500) {
      const drop = clamp((score - 1700) / 1800, 0, 1);
      const ey = Math.floor(H * (0.86 + drop * 0.35));
      ctx.fillStyle = '#339af0';
      ctx.beginPath();
      ctx.arc(W / 2, ey + W * 0.68, W * 0.72, Math.PI * 1.15, Math.PI * 1.85);
      ctx.fill();
      ctx.strokeStyle = '#99e9ff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Nebula glow deep in space (8000+)
    if (score > 8000) {
      const a = clamp((score - 8000) / 2500, 0, 0.32);
      ctx.fillStyle = `rgba(176, 92, 255, ${a})`;
      ctx.fillRect(Math.floor(W * 0.15), Math.floor(H * 0.2), Math.floor(W * 0.4), 16);
      ctx.fillStyle = `rgba(64, 210, 255, ${a * 0.8})`;
      ctx.fillRect(Math.floor(W * 0.45), Math.floor(H * 0.35), Math.floor(W * 0.35), 14);
    }
  }

  function drawBalloons(cx, cy, count, nowSec) {
    const visible = clamp(count, 0, 3);
    const offsets = visible === 3
      ? [[-9, -18], [0, -24], [9, -18]]
      : visible === 2
        ? [[-6, -20], [6, -20]]
        : visible === 1
          ? [[0, -22]]
          : [];
    offsets.forEach(([ox, oy], idx) => {
      const sway = reducedMotion() ? 0 : Math.sin(nowSec * 3.1 + idx * 1.7) * 1.2;
      const bx = Math.round(cx + ox + sway);
      const by = Math.round(cy + oy);
      // String
      ctx.fillStyle = '#d4c29a';
      ctx.fillRect(Math.round((cx + bx) / 2), Math.round((cy - 2 + by + 5) / 2), 1, Math.max(4, cy - by - 6));
      const col = BALLOON_COLORS[idx % BALLOON_COLORS.length];
      // Outline
      ctx.fillStyle = '#22152b';
      ctx.fillRect(bx - 4, by - 4, 9, 9);
      ctx.fillRect(bx - 3, by - 5, 7, 11);
      // Fill
      ctx.fillStyle = col.main;
      ctx.fillRect(bx - 3, by - 4, 7, 8);
      ctx.fillStyle = col.shade;
      ctx.fillRect(bx + 1, by - 2, 3, 5);
      ctx.fillStyle = col.hi;
      ctx.fillRect(bx - 2, by - 3, 2, 2);
    });
  }

  function drawClimber(cx, cy, nowMs) {
    const sprite = SPRITES[avatarId] ?? SPRITES.krill;
    const frameIndex = Math.floor(frameTick / 10) % sprite.frames.length;
    const frame = sprite.frames[frameIndex];
    const nowSec = nowMs / 1000;
    const bob = reducedMotion() ? 0 : Math.sin(nowSec * 3.2) * 2.2;
    const dip = nowMs < dipUntil ? Math.sin(((dipUntil - nowMs) / 600) * Math.PI) * 8 : 0;
    const boost = nowMs < boostUntil ? -Math.sin(((boostUntil - nowMs) / 900) * Math.PI) * 10 : 0;
    const y = Math.round(cy + bob + dip + boost);

    if (sprite.hangs) {
      drawBalloons(cx, y - Math.floor(sprite.size / 2) + 4, balloons, nowSec);
    }

    const ox = Math.round(cx - sprite.size / 2);
    const oy = Math.round(y - sprite.size / 2);
    for (let r = 0; r < sprite.size; r++) {
      const row = frame[r];
      for (let col = 0; col < sprite.size; col++) {
        const ch = row[col];
        if (ch === '.') continue;
        ctx.fillStyle = sprite.palette[ch];
        ctx.fillRect(ox + col, oy + r, 1, 1);
      }
    }

    // High-rarity avatar trail
    if (sprite.trail && !reducedMotion() && Math.random() < 0.35) {
      particles.push({
        x: cx - 6 + (Math.random() - 0.5) * 6,
        y: y + 4 + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 6,
        vy: 14 + Math.random() * 10,
        life: 0.45,
        maxLife: 0.45,
        size: 1,
        color: sprite.trail,
        gravity: 4,
      });
    }
  }

  function step(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    frameTick += dt * 45;

    if (climbDuration > 0 && now < climbStart + climbDuration) {
      const t = (now - climbStart) / climbDuration;
      const eased = 1 - Math.pow(1 - t, 3);
      currentScore = lerp(startScore, targetScore, eased);
    } else {
      currentScore = targetScore;
      climbDuration = 0;
    }

    // Sky gradient
    const sky = sampleSky(currentScore);
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, rgb(sky.top));
    grad.addColorStop(1, rgb(sky.bot));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const nowSec = now / 1000;
    drawSpace(currentScore, nowSec);
    drawClouds(currentScore, dt);
    drawForestGround(currentScore * 0.9);

    // Wind streaks
    if (windStreaks.length > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      windStreaks = windStreaks.filter(s => {
        s.y += s.speed * dt;
        s.life -= dt;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, Math.round(s.len));
        return s.life > 0 && s.y < H + 20;
      });
    }

    // Climber placement
    const climberX = phase === 'menu' ? Math.round(W * 0.5) : Math.round(W * 0.5);
    const climberY = phase === 'menu'
      ? Math.round(H * 0.64)
      : phase === 'travel'
        ? Math.round(H * 0.36)
        : Math.round(H * 0.24);
    drawClimber(climberX, climberY, now);

    // Particles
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
        return;
      }
      startScore = currentScore;
      targetScore = score;
      climbStart = performance.now();
      climbDuration = duration;
    },
    setAvatar(id) {
      avatarId = SPRITES[id] ? id : 'krill';
    },
    setBalloons(count) {
      balloons = count;
    },
    setPhase(next) {
      phase = next;
    },
    celebrate(tierId) {
      const cx = Math.round(W * 0.5);
      const cy = Math.round(H * 0.34);
      if (tierId === 'noLift') {
        dipUntil = performance.now() + 600;
      } else {
        boostUntil = performance.now() + 900;
        spawnBurst(cx, cy, tierId);
      }
    },
    popBalloon() {
      spawnBalloonPop(Math.round(W * 0.5), Math.round(H * 0.34));
    },
    restoreBalloon() {
      spawnBalloonRestore(Math.round(W * 0.5), Math.round(H * 0.34));
    },
    destroy() {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    },
  };
}
