import prompts from './prompts.js';
import {
  dailyNumberForDate,
  drawClassicPrompts,
  formatCountdown,
  getDailyPrompts,
  msUntilMidnightUtc,
  restoreDaily,
  shuffle,
  utcDateKey,
} from './daily.js';
import { judgeAnswer } from './answers.js';
import { createQuestionTimer } from './timer.js';
import { createPhases, flightDuration } from './phases.js';
import {
  balloonsAfterResult,
  buildShareText,
  feathersForResult,
  formatAltitude,
  OFF_BOARD_TIERS,
  pointsForResult,
  STARTING_BALLOONS,
  tierForResult,
} from './scoring.js';
import { TIERS } from './tiers.js';
import { factsPassed } from './altitude.js';
import { addFeathers, loadShopState, saveShopState } from './shop.js';
import { createShopModal } from './shop-modal.js';
import { createSkyCanvas } from './sky-canvas.js';
import { createAudio } from './audio.js';
import {
  FEATHER_SVG,
  INFO_SVG,
  SHOP_BAG_SVG,
  SOUND_OFF_SVG,
  SOUND_ON_SVG,
  TIER_ICONS,
} from './pixel-icons.js';
import { gradingEndpoint } from './grading-config.js';
import { requestAnswerGrade } from '../shared/answer-grading.js';

const byId = Object.fromEntries(prompts.map(prompt => [prompt.id, prompt]));
const $ = id => document.getElementById(id);

const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};

const KEYS = {
  daily: 'noillirk-daily-v3',
  bestClassic: 'noillirk-classic-best-v3',
  classicSeen: 'noillirk-classic-seen-v3',
  theme: 'noillirk-theme-v1',
};

const MODE_DESCRIPTIONS = {
  daily: 'Everyone gets the same 7 survey prompts today. One try, resets at midnight UTC.',
  classic: '7 fresh survey prompts with 25 seconds each. No prompt repeats until the full bank is played.',
  endless: 'Start with 3 balloons. A miss pops one; any accepted answer keeps them; Sky High restores one.',
};

const PIP_COLORS = [
  TIERS.grounded.color,
  TIERS.treetop.color,
  TIERS.kite.color,
  TIERS.cloudNine.color,
  TIERS.jetStream.color,
  TIERS.skyHigh.color,
];

let selectedMode = 'daily';
let round = null;
let shopState = loadShopState(storage);
let pendingGrade = null;
let lastGradedAnswer = '';
let quitConfirmTimer = null;
let factToastTimer = null;
let timerStartMs = 0;
let timerTotalMs = 25000;
let timerClockRaf = null;
let isBestRun = false;

const audio = createAudio(storage);
const sky = createSkyCanvas($('sky-canvas'));
sky.setAvatar(shopState.equipped);

// Inject crisp pixel SVG icons
$('purse-feather-ico').innerHTML = FEATHER_SVG;
$('shop-feather-ico').innerHTML = FEATHER_SVG;
$('shop-hint-ico').innerHTML = FEATHER_SVG;
$('shop-bag-ico').innerHTML = SHOP_BAG_SVG;
$('save-info-ico').innerHTML = INFO_SVG;

function syncSoundButtons() {
  const svg = audio.isMuted() ? SOUND_OFF_SVG : SOUND_ON_SVG;
  for (const id of ['sound-toggle-menu', 'sound-toggle-game', 'sound-toggle-finish']) {
    const btn = $(id);
    if (btn) {
      btn.innerHTML = svg;
      btn.setAttribute('aria-pressed', String(!audio.isMuted()));
    }
  }
}

function updateLensAndGauge(score) {
  const root = $('noillirk-root');
  const skyT = Math.max(0, Math.min(1, score / 280));
  const r = Math.round(18 + (31 - 18) * skyT);
  const g = Math.round(122 + (135 - 122) * skyT);
  const b = Math.round(102 + (157 - 102) * skyT);
  root.style.setProperty('--nk-lens-rgb', `${r} ${g} ${b}`);

  const rulerTrack = $('nk-ruler-track');
  if (rulerTrack) {
    rulerTrack.style.transform = `translateY(${(score * 1.4) % 16}px)`;
  }

  const gauge = $('nk-gauge');
  if (!gauge || gauge.hidden) return;
  const maxSpan = Math.max(100, Math.ceil((score + 50) / 100) * 100);
  const pct = Math.max(4, Math.min(94, 4 + (score / maxSpan) * 88));
  $('nk-gauge-you').style.bottom = `${pct}%`;
  $('nk-gauge-val').textContent = formatAltitude(Math.round(score));

  const tickWrap = $('nk-gauge-ticks');
  const ticks = [0, Math.round(maxSpan * 0.33), Math.round(maxSpan * 0.66), maxSpan];
  tickWrap.replaceChildren(...ticks.map(s => {
    const div = document.createElement('div');
    div.className = 'nk-gauge-tick';
    div.style.bottom = `${4 + (s / maxSpan) * 88}%`;
    div.textContent = formatAltitude(s);
    return div;
  }));
}

sky.onAltitudeChange(liveScore => {
  updateLensAndGauge(liveScore);
  if (round && !$('game').hidden) {
    $('hud-altitude').textContent = formatAltitude(Math.round(liveScore));
  }
});

sky.onClimberMove((normX, normY) => {
  const tagEl = $('answer-tag');
  if (!tagEl || tagEl.hidden) return;
  tagEl.style.left = `${(normX * 100).toFixed(2)}%`;
  tagEl.style.top = `${(Math.min(0.88, normY + 0.025) * 100).toFixed(2)}%`;
});

const shopModal = createShopModal({
  view: $('shop-view'),
  body: $('shop-body'),
  balanceEl: $('shop-balance'),
  closeBtn: $('shop-close'),
  stageEl: $('shop-stage'),
  twirlBtn: $('shop-twirl-btn'),
  tabAllBtn: $('shop-tab-all'),
  tabOwnedBtn: $('shop-tab-owned'),
  scrollLeftBtn: $('shop-scroll-left'),
  scrollRightBtn: $('shop-scroll-right'),
  infoCardEl: $('shop-info-card'),
  rarityEl: $('shop-item-rarity'),
  nameEl: $('shop-item-name'),
  blurbEl: $('shop-item-blurb'),
  actionBtn: $('shop-item-action'),
  noteEl: $('shop-item-note'),
  audio,
  onStateChange(next) {
    shopState = next;
    saveShopState(storage, shopState);
    sky.setAvatar(shopState.equipped);
    renderFeathers();
  },
  onOpenChange(isOpen) {
    $('welcome').hidden = isOpen;
    $('nk-dim').dataset.on = isOpen ? 'shop' : 'off';
    sky.setPhase(isOpen ? 'shop' : 'menu');
  },
  onPreviewChange(avatarId) {
    sky.setShopPreview(avatarId);
  },
  onTwirl() {
    sky.triggerTwirl();
  },
});

const phases = createPhases({
  schedule: (callback, delay) => window.setTimeout(callback, delay),
  cancel: id => window.clearTimeout(id),
  reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
});

function stopClockRing() {
  if (timerClockRaf !== null) {
    window.cancelAnimationFrame(timerClockRaf);
    timerClockRaf = null;
  }
}

function startClockRing(seconds) {
  stopClockRing();
  timerStartMs = performance.now();
  timerTotalMs = seconds * 1000;
  const clockEl = $('timer');
  const step = () => {
    const rem = Math.max(0, 1 - (performance.now() - timerStartMs) / timerTotalMs);
    clockEl.style.setProperty('--nk-turn', rem.toFixed(4));
    if (rem > 0) timerClockRaf = window.requestAnimationFrame(step);
  };
  timerClockRaf = window.requestAnimationFrame(step);
}

const timer = createQuestionTimer({
  now: () => performance.now(),
  setInterval: (callback, delay) => window.setInterval(callback, delay),
  clearInterval: id => window.clearInterval(id),
  onTick: seconds => {
    $('timer-value').textContent = String(seconds);
    $('timer').classList.toggle('is-urgent', seconds <= 10);
  },
  onExpire: () => {
    stopClockRing();
    $('timer').style.setProperty('--nk-turn', '0');
    $('timer-value').textContent = '0';
    $('timer').classList.add('is-urgent');
    if (!pendingGrade) submitAnswer($('guess').value, true);
  },
});

function readJson(key) {
  try { return JSON.parse(storage.get(key)); } catch { return null; }
}

function getSavedDaily(date = utcDateKey()) {
  const dailyPrompts = getDailyPrompts(date);
  const ids = dailyPrompts.map(p => p.id);
  return restoreDaily(readJson(KEYS.daily), date, ids);
}

function saveRound() {
  if (round?.mode === 'daily') storage.set(KEYS.daily, JSON.stringify(round));
}

function scoreOf(results) {
  return results.reduce((sum, r) => sum + pointsForResult(r), 0);
}

function balloonsOf(results) {
  return results.reduce((b, r) => balloonsAfterResult(b, r), STARTING_BALLOONS);
}

function renderFeathers(popGain = 0) {
  $('feather-count').textContent = shopState.feathers.toLocaleString('en-US');
  if (popGain > 0) {
    const el = $('feather-pop');
    el.textContent = `+${popGain.toLocaleString('en-US')}`;
    el.hidden = false;
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
  }
}

function showFactToast(text) {
  if (factToastTimer) window.clearTimeout(factToastTimer);
  $('fact-toast').textContent = text;
  $('fact-toast').hidden = false;
  factToastTimer = window.setTimeout(() => { $('fact-toast').hidden = true; }, 4500);
}

function showSection(section) {
  for (const id of ['welcome', 'game', 'finish', 'shop-view']) $(id).hidden = id !== section;
  $('answer-tag').hidden = true;
  const inGame = section === 'game';
  $('nk-gauge').hidden = !inGame;
  $('nk-ruler').hidden = !inGame;
  if (section === 'welcome') $('nk-dim').dataset.on = 'off';
  if (section === 'finish') $('nk-dim').dataset.on = 'screen';
  resetQuitConfirm();
}

function resetQuitConfirm() {
  if (quitConfirmTimer) {
    window.clearTimeout(quitConfirmTimer);
    quitConfirmTimer = null;
  }
  const btn = $('quit-btn');
  btn.textContent = 'QUIT';
  btn.removeAttribute('data-tone');
}

function syncCardAnchor() {
  const rootRect = $('noillirk-root').getBoundingClientRect();
  const cardRect = $('prompt-card').getBoundingClientRect();
  if (!rootRect.width || !rootRect.height || !cardRect.width) return;
  const normX = (cardRect.left - rootRect.left + 28) / rootRect.width;
  const normY = (cardRect.top - rootRect.top - 28) / rootRect.height;
  sky.setCardAnchor(normX, normY);
}

function renderSegs(container, results, totalCount, isEndless) {
  const count = isEndless ? Math.max(7, results.length + 1) : totalCount;
  const visibleStart = isEndless && count > 7 ? count - 7 : 0;
  const nodes = [];
  for (let i = visibleStart; i < count; i++) {
    const seg = document.createElement('span');
    seg.className = 'nk-seg';
    if (i < results.length) {
      seg.style.background = tierForResult(results[i]).color;
    } else if (i === results.length) {
      seg.classList.add('is-current');
    }
    nodes.push(seg);
  }
  container.replaceChildren(...nodes);
}

function renderStartScreen() {
  const date = utcDateKey();
  const num = dailyNumberForDate(date);
  const savedDaily = getSavedDaily(date);

  for (const btn of document.querySelectorAll('.nk-mode-btn')) {
    const active = btn.dataset.mode === selectedMode;
    btn.dataset.tone = active ? 'cyan' : '';
    btn.setAttribute('aria-selected', String(active));
  }

  $('mode-desc').textContent = MODE_DESCRIPTIONS[selectedMode];

  const best = Number(storage.get(KEYS.bestClassic));
  const bestText = Number.isFinite(best) && best > 0
    ? `BEST CLIMB ${formatAltitude(best)}`
    : '';

  if (selectedMode === 'daily') {
    $('mode-subtitle').textContent = `THE DAILY CLIMB · NO. ${num}`;
    if (savedDaily && savedDaily.results.length >= savedDaily.ids.length) {
      $('begin-btn').textContent = 'VIEW RESULTS';
    } else if (savedDaily && savedDaily.results.length > 0) {
      $('begin-btn').textContent = '▲ RESUME ASCENT ▲';
    } else {
      $('begin-btn').textContent = '▲ BEGIN ASCENT ▲';
    }
    const cd = `NEW CLIMB IN ${formatCountdown(msUntilMidnightUtc())}`;
    $('dock-meta').textContent = bestText ? `${bestText} · ${cd}` : cd;
  } else if (selectedMode === 'classic') {
    $('mode-subtitle').textContent = 'CLASSIC CLIMB · 7 PROMPTS';
    $('begin-btn').textContent = '▲ BEGIN ASCENT ▲';
    $('dock-meta').textContent = bestText || `${prompts.length} SURVEY PROMPTS READY`;
  } else {
    $('mode-subtitle').textContent = 'ENDLESS CLIMB · 3 BALLOONS';
    $('begin-btn').textContent = '▲ BEGIN ASCENT ▲';
    $('dock-meta').textContent = bestText || 'SURVIVE AS HIGH AS YOU CAN';
  }

  renderFeathers();
}

function updateHud() {
  const idx = round.results.length;
  const totalScore = scoreOf(round.results);
  const isEndless = round.mode === 'endless';
  $('hud-altitude').textContent = formatAltitude(totalScore);
  $('hud-progress').textContent = isEndless
    ? `PROMPT ${idx + 1}`
    : `PROMPT ${Math.min(idx + 1, round.ids.length)} OF ${round.ids.length}`;
  renderSegs($('hud-segs'), round.results, round.ids.length, isEndless);

  $('hud-balloons').hidden = !isEndless;
  if (isEndless) {
    const b = balloonsOf(round.results);
    $('hud-balloons').textContent = '🎈'.repeat(b) + '○'.repeat(Math.max(0, STARTING_BALLOONS - b));
    sky.setBalloons(b);
  } else {
    sky.setBalloons(STARTING_BALLOONS);
  }
  updateLensAndGauge(totalScore);
}

function startMode(mode) {
  selectedMode = mode;
  isBestRun = false;
  $('save-popover').hidden = true;
  $('save-info-btn').setAttribute('aria-expanded', 'false');

  const date = utcDateKey();
  if (mode === 'daily') {
    const dailyPrompts = getDailyPrompts(date);
    const ids = dailyPrompts.map(p => p.id);
    const saved = getSavedDaily(date);
    if (saved && saved.results.length >= ids.length) {
      round = saved;
      sky.setScore(scoreOf(round.results), true);
      finish(false);
      return;
    }
    round = saved || { mode: 'daily', date, dailyNumber: dailyNumberForDate(date), ids, results: [] };
  } else if (mode === 'classic') {
    const seen = readJson(KEYS.classicSeen) ?? [];
    const draw = drawClassicPrompts(seen, 7);
    storage.set(KEYS.classicSeen, JSON.stringify(draw.seenIds));
    round = { mode: 'classic', date, ids: draw.prompts.map(p => p.id), results: [] };
  } else {
    round = { mode: 'endless', date, ids: shuffle(prompts).map(p => p.id), results: [] };
  }

  sky.setScore(scoreOf(round.results), true);
  renderQuestion();
}

function triggerCountTick(n) {
  const numEl = $('ready-num');
  numEl.textContent = String(n);
  numEl.classList.remove('is-tick');
  void numEl.offsetWidth;
  numEl.classList.add('is-tick');
}

function renderQuestion() {
  showSection('game');
  $('nk-dim').dataset.on = 'off';
  updateHud();
  const prompt = byId[round.ids[round.results.length]];
  $('question-difficulty').textContent = (prompt.difficulty ?? '').toUpperCase();
  $('question-difficulty').hidden = !prompt.difficulty;
  $('question').textContent = prompt.text;
  $('prompt-stage').hidden = false;
  $('bottom-tray').hidden = false;
  $('result').hidden = true;

  // Replay card entrance animation cleanly
  const card = $('prompt-card');
  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';

  window.requestAnimationFrame(syncCardAnchor);
  $('question').focus();

  sky.setPhase('ready');
  $('guess-form').hidden = true;
  $('ready').hidden = false;
  $('guess').value = '';
  $('guess').removeAttribute('data-bad');
  $('climb').disabled = true;
  $('retry-message').hidden = true;
  $('timer').classList.remove('is-urgent');
  $('timer').style.setProperty('--nk-turn', '1');
  $('timer-value').textContent = '25';
  lastGradedAnswer = '';

  phases.ready(seconds => {
    triggerCountTick(seconds);
    audio.tick(seconds === 1);
  }, () => {
    $('ready').hidden = true;
    sky.setPhase('answering');
    $('guess-form').hidden = false;
    $('guess').focus();
    timer.start(25);
    startClockRing(25);
  });
}

function showRetry(message) {
  $('retry-message').textContent = message;
  $('retry-message').hidden = false;
  const input = $('guess');
  input.dataset.bad = 'true';
  input.style.animation = 'none';
  void input.offsetWidth;
  input.style.animation = '';
  audio.reject();
}

function setPendingGrade(controller) {
  pendingGrade = controller;
  $('guess').disabled = Boolean(controller);
  $('climb').disabled = Boolean(controller) || !$('guess').value.trim();
}

function cancelPendingGrade() {
  if (!pendingGrade) return;
  const ctrl = pendingGrade;
  setPendingGrade(null);
  ctrl.abort();
}

async function gradeRemote(prompt, value, timedOut) {
  const controller = new AbortController();
  lastGradedAnswer = value;
  const sentAt = performance.now();
  setPendingGrade(controller);
  $('retry-message').textContent = 'Checking answer...';
  $('retry-message').hidden = false;

  const grade = await requestAnswerGrade(gradingEndpoint, prompt.id, value, controller.signal);
  if (pendingGrade !== controller) return;
  const elapsed = performance.now() - sentAt;
  const stillTime = !timedOut && timer.check();
  setPendingGrade(null);

  if (grade.status === 'accepted' && OFF_BOARD_TIERS.has(grade.tier)) {
    commitAnswer(prompt, { tier: grade.tier, label: value }, !stillTime);
  } else if (!stillTime) {
    commitAnswer(prompt, null, true);
  } else {
    timer.refund(elapsed);
    showRetry(grade.status === 'miss'
      ? 'That answer did not fit the prompt. Try another.'
      : 'Could not reach the judge. Try again.');
    $('guess').focus();
  }
}

function submitAnswer(rawGuess, timedOut = false) {
  if (!timedOut && !timer.check()) return;
  const value = String(rawGuess ?? '').trim();
  if (pendingGrade && value) return;
  const prompt = byId[round.ids[round.results.length]];

  if (!value) {
    if (!timedOut && !timer.claim()) return;
    commitAnswer(prompt, null, timedOut);
    return;
  }

  const verdict = judgeAnswer(value, prompt);
  if (verdict.accepted) {
    if (!timedOut && !timer.claim()) return;
    commitAnswer(prompt, verdict, timedOut);
    return;
  }

  if (verdict.code === 'unlisted' && gradingEndpoint && (!timedOut || value !== lastGradedAnswer)) {
    void gradeRemote(prompt, value, timedOut);
    return;
  }

  if (!timedOut) {
    showRetry(verdict.reason);
    $('guess').focus();
    return;
  }

  commitAnswer(prompt, null, true);
}

function buildRevealPips(pipCount) {
  const wrap = $('reveal-pips');
  wrap.replaceChildren(...PIP_COLORS.map((col, idx) => {
    const span = document.createElement('span');
    span.className = 'nk-pip';
    if (idx < pipCount) {
      span.classList.add('is-lit');
      span.style.background = col;
      span.style.animationDelay = `${idx * 70}ms`;
    }
    return span;
  }));
}

function commitAnswer(prompt, match, timedOut) {
  timer.stop();
  stopClockRing();
  cancelPendingGrade();
  resetQuitConfirm();

  const answerText = match?.label ?? (timedOut ? "Time's up" : 'Passed');
  const result = match?.tier
    ? { tier: match.tier, answer: answerText }
    : { rank: match?.rank ?? -1, answer: answerText };

  const prevScore = scoreOf(round.results);
  const prevBalloons = balloonsOf(round.results);

  round.results.push(result);
  saveRound();

  const nextScore = scoreOf(round.results);
  const nextBalloons = balloonsOf(round.results);
  const tier = tierForResult(result);
  const points = pointsForResult(result);
  const earnedFeathers = feathersForResult(result);

  if (earnedFeathers > 0) {
    shopState = addFeathers(shopState, earnedFeathers);
    saveShopState(storage, shopState);
    renderFeathers(earnedFeathers);
  }

  const crossed = factsPassed(prevScore, nextScore);
  if (crossed.length > 0) showFactToast(crossed[crossed.length - 1].text);

  // Ascent phase: hide prompt & input, show crisp DOM answer pill beneath center krill
  $('prompt-stage').hidden = true;
  $('bottom-tray').hidden = true;
  $('guess-form').hidden = true;
  $('result').hidden = true;
  const tagEl = $('answer-tag');
  if (points > 0) {
    tagEl.textContent = answerText;
    tagEl.hidden = false;
  } else {
    tagEl.hidden = true;
  }

  const dur = flightDuration(points);
  sky.setPhase('travel');
  sky.setAnswerTag(points > 0 ? answerText : '');
  sky.setScore(nextScore, false, dur);
  sky.startAscent(tier.id, dur);
  audio.tier(tier.id);

  if (round.mode === 'endless') {
    if (nextBalloons < prevBalloons) {
      sky.popBalloon();
      audio.pop();
    } else if (nextBalloons > prevBalloons) {
      sky.restoreBalloon();
      audio.restoreBalloon();
    }
  }

  updateHud();

  const revealEl = $('result');
  const displayTierColor = tier.id === 'noLift' ? '#9fb2cf' : tier.color;
  revealEl.style.setProperty('--tier-color', displayTierColor);
  $('reveal-icon').innerHTML = TIER_ICONS[tier.id] ?? TIER_ICONS.noLift;
  $('award-tier').textContent = tier.name.toUpperCase();
  buildRevealPips(tier.pips ?? 0);
  $('award-answer').textContent = points > 0 ? `"${answerText}"` : answerText;

  const altStr = formatAltitude(nextScore);
  const featherPart = earnedFeathers > 0
    ? `<span class="nk-metric-feathers">+${earnedFeathers.toLocaleString('en-US')} ${FEATHER_SVG}</span>`
    : '';
  $('reveal-metrics').innerHTML = points > 0
    ? `<span class="nk-metric-pts">+${points} PTS</span> · <span>up to ${altStr}</span> ${featherPart}`
    : `<span class="nk-metric-pts">0 PTS</span> · <span>held at ${altStr}</span>`;

  $('feedback').textContent = tier.blurb;

  const isComplete = round.mode === 'endless'
    ? nextBalloons === 0
    : round.results.length >= round.ids.length;
  $('next').textContent = isComplete ? 'VIEW RESULTS ▸' : 'NEXT ▸';

  phases.flight(points, () => {
    tagEl.hidden = true;
    sky.setPhase('result');
    $('nk-dim').dataset.on = 'reveal';
    const bloom = $('reveal-bloom');
    bloom.style.animation = 'none';
    void bloom.offsetWidth;
    bloom.style.animation = '';
    revealEl.hidden = false;
    $('next').focus();
  });
}

function handleQuit() {
  const btn = $('quit-btn');
  if (btn.dataset.tone !== 'leave') {
    btn.textContent = 'SURE?';
    btn.dataset.tone = 'leave';
    quitConfirmTimer = window.setTimeout(resetQuitConfirm, 4000);
    return;
  }

  timer.stop();
  stopClockRing();
  phases.stop();
  cancelPendingGrade();
  resetQuitConfirm();

  const onPromptScreen = !$('guess-form').hidden || !$('ready').hidden;
  if (onPromptScreen && round) {
    round.results.push({ rank: -1, answer: 'Left prompt' });
    saveRound();
  }

  if (round && round.mode !== 'endless' && round.results.length >= round.ids.length) {
    finish(true);
    return;
  }
  goToMenu();
}

function buildExpandedBoard(prompt, result) {
  const board = document.createElement('div');
  board.className = 'nk-brow-board';
  board.hidden = true;

  const matchedLower = String(result.answer ?? '').trim().toLowerCase();
  const groups = [
    { tier: TIERS.skyHigh, items: prompt.answers.slice(0, 1).map(g => g[0]) },
    { tier: TIERS.jetStream, items: prompt.answers.slice(1, 4).map(g => g[0]) },
    { tier: TIERS.cloudNine, items: prompt.answers.slice(4, 9).map(g => g[0]) },
    { tier: TIERS.kite, items: (prompt.offBoard?.kite ?? []).slice(0, 8).map(g => g[0]) },
    { tier: TIERS.treetop, items: (prompt.offBoard?.treetop ?? []).slice(0, 10).map(g => g[0]) },
    { tier: TIERS.grounded, items: (prompt.offBoard?.grounded ?? []).slice(0, 8).map(g => g[0]) },
  ];

  for (const grp of groups) {
    if (!grp.items.length) continue;
    const section = document.createElement('div');
    section.style.setProperty('--grp-color', grp.tier.color);

    const head = document.createElement('div');
    head.className = 'nk-tier-group-head';
    head.innerHTML = `<span class="nk-tier-sq"></span><span>${grp.tier.name.toUpperCase()}</span><span class="nk-tier-group-pts">+${grp.tier.points}</span>`;

    const words = document.createElement('div');
    words.className = 'nk-tier-group-words';
    const itemsToShow = [...grp.items];
    const earnedTier = tierForResult(result);
    if (earnedTier.id === grp.tier.id && matchedLower && !itemsToShow.some(w => w.toLowerCase() === matchedLower)) {
      itemsToShow.unshift(result.answer);
    }

    for (const word of itemsToShow) {
      const span = document.createElement('span');
      span.className = 'nk-tier-word';
      span.textContent = word;
      if (word.toLowerCase() === matchedLower && earnedTier.id === grp.tier.id) {
        span.dataset.you = 'true';
      }
      words.append(span);
    }

    section.append(head, words);
    board.append(section);
  }

  return board;
}

function finish(freshReport = true) {
  timer.stop();
  stopClockRing();
  phases.stop();
  cancelPendingGrade();
  sky.setPhase('finish');
  showSection('finish');

  const totalScore = scoreOf(round.results);
  const totalFeathers = round.results.reduce((s, r) => s + feathersForResult(r), 0);
  const dailyNum = round.dailyNumber ?? dailyNumberForDate(round.date);
  const maxPossible = round.mode === 'endless' ? round.results.length * 100 : 700;

  if (freshReport && (round.mode === 'classic' || round.mode === 'daily')) {
    const prevBest = Number(storage.get(KEYS.bestClassic)) || 0;
    if (totalScore > prevBest) {
      storage.set(KEYS.bestClassic, String(totalScore));
      isBestRun = true;
    }
  }

  $('finish-hud-alt').textContent = formatAltitude(totalScore);
  $('finish-hud-progress').textContent = round.mode === 'endless'
    ? `${round.results.length} PROMPTS`
    : `PROMPT ${round.results.length} OF ${round.ids.length}`;
  renderSegs($('finish-hud-segs'), round.results, round.ids.length, round.mode === 'endless');

  $('finish-stats').textContent = `${totalScore} OF ${maxPossible} POINTS`;
  $('finish-best-badge').hidden = !isBestRun;
  $('finish-title').textContent = formatAltitude(totalScore);
  $('finish-feathers').innerHTML = `${FEATHER_SVG} +${totalFeathers.toLocaleString('en-US')} feathers`;
  $('finish-mode').textContent = round.mode === 'daily'
    ? `THE DAILY CLIMB · NO. ${dailyNum}`
    : round.mode === 'endless'
      ? 'ENDLESS CLIMB'
      : 'CLASSIC CLIMB';

  const isPerfect = (round.mode === 'daily' || round.mode === 'classic') &&
    round.results.length === 7 &&
    round.results.every(r => tierForResult(r).id === 'skyHigh');
  $('finish-perfect').hidden = !isPerfect;

  const showAgain = round.mode !== 'daily';
  $('again-btn').hidden = !showAgain;
  document.querySelector('.nk-over-actions').classList.toggle('is-two', !showAgain);
  $('share-status').hidden = true;

  $('breakdown').hidden = false;
  $('toggle-answers-btn').setAttribute('aria-expanded', 'true');
  $('toggle-answers-caret').textContent = '▾';
  $('toggle-answers-text').textContent = 'HIDE ANSWERS';

  $('breakdown').replaceChildren(...round.results.map((result, i) => {
    const prompt = byId[round.ids[i]];
    const tier = tierForResult(result);
    const pts = pointsForResult(result);
    const li = document.createElement('li');
    li.className = 'nk-brow';
    li.style.setProperty('--row-color', tier.color);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `nk-brow-btn${freshReport && prompt ? '' : ' is-static'}`;
    btn.innerHTML = `
      <span class="nk-brow-num">${i + 1}</span>
      <span class="nk-brow-ico">${TIER_ICONS[tier.id] ?? TIER_ICONS.noLift}</span>
      <span class="nk-brow-text">
        <span class="nk-brow-q"></span>
        <span class="nk-brow-a"></span>
      </span>
      <span class="nk-brow-pts">${pts > 0 ? `+${pts}` : '0'}</span>
      <span class="nk-brow-caret">${freshReport && prompt ? '▸' : ''}</span>
    `;
    btn.querySelector('.nk-brow-q').textContent = prompt?.text ?? '';
    btn.querySelector('.nk-brow-a').textContent = pts > 0 ? result.answer : tier.name;

    li.append(btn);
    if (freshReport && prompt) {
      const board = buildExpandedBoard(prompt, result);
      li.append(board);
      btn.addEventListener('click', () => {
        const opening = board.hidden;
        board.hidden = !opening;
        li.classList.toggle('is-open', opening);
      });
    }
    return li;
  }));

  $('finish-title').focus();
}

function goToMenu() {
  timer.stop();
  stopClockRing();
  cancelPendingGrade();
  phases.stop();
  sky.setPhase('menu');
  sky.setScore(0, true);
  sky.setBalloons(STARTING_BALLOONS);
  updateLensAndGauge(0);
  showSection('welcome');
  renderStartScreen();
  $('begin-btn').focus();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('theme-toggle-icon').textContent = theme === 'dark' ? '☀' : '☾';
  $('theme-toggle-label').textContent = theme === 'dark' ? 'Disable dark mode' : 'Enable dark mode';
  storage.set(KEYS.theme, theme);
}

// Event wiring
for (const btn of document.querySelectorAll('.nk-mode-btn')) {
  btn.addEventListener('click', () => {
    selectedMode = btn.dataset.mode;
    renderStartScreen();
  });
}

$('save-info-btn').addEventListener('click', () => {
  const open = $('save-popover').hidden;
  $('save-popover').hidden = !open;
  $('save-info-btn').setAttribute('aria-expanded', String(open));
});
$('save-popover-close').addEventListener('click', () => {
  $('save-popover').hidden = true;
  $('save-info-btn').setAttribute('aria-expanded', 'false');
});

$('begin-btn').addEventListener('click', () => startMode(selectedMode));
$('quit-btn').addEventListener('click', handleQuit);
$('shop-btn').addEventListener('click', () => shopModal.open(shopState));
$('again-btn').addEventListener('click', () => startMode(round.mode));
$('menu-btn').addEventListener('click', goToMenu);

$('guess').addEventListener('input', () => {
  const hasText = Boolean($('guess').value.trim());
  $('climb').disabled = Boolean(pendingGrade) || !hasText;
  $('guess').removeAttribute('data-bad');
});

$('guess-form').addEventListener('submit', e => {
  e.preventDefault();
  if ($('guess').value.trim()) submitAnswer($('guess').value, false);
});

$('pass').addEventListener('click', () => submitAnswer('', false));

$('next').addEventListener('click', () => {
  if (round.mode === 'endless' && balloonsOf(round.results) > 0 && round.results.length >= round.ids.length) {
    round.ids.push(...shuffle(prompts).map(p => p.id));
  }
  const done = round.mode === 'endless'
    ? balloonsOf(round.results) === 0
    : round.results.length >= round.ids.length;
  if (done) finish(true);
  else renderQuestion();
});

$('toggle-answers-btn').addEventListener('click', () => {
  const hidden = !$('breakdown').hidden;
  $('breakdown').hidden = hidden;
  $('toggle-answers-btn').setAttribute('aria-expanded', String(!hidden));
  $('toggle-answers-caret').textContent = hidden ? '▸' : '▾';
  $('toggle-answers-text').textContent = hidden ? 'SHOW ANSWERS' : 'HIDE ANSWERS';
});

$('share-btn').addEventListener('click', async () => {
  const text = buildShareText({
    mode: round.mode,
    dailyNumber: round.dailyNumber ?? dailyNumberForDate(round.date),
    score: scoreOf(round.results),
    results: round.results,
    url: window.location.href.split('#')[0],
  });
  try {
    await navigator.clipboard.writeText(text);
    $('share-status').textContent = 'COPIED RESULT TO CLIPBOARD';
  } catch {
    $('share-status').textContent = text;
  }
  $('share-status').hidden = false;
});

$('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

for (const id of ['sound-toggle-menu', 'sound-toggle-game', 'sound-toggle-finish']) {
  $(id)?.addEventListener('click', () => {
    audio.toggleMute();
    syncSoundButtons();
  });
}

window.addEventListener('resize', () => {
  if (!$('game').hidden && !$('prompt-stage').hidden) syncCardAnchor();
});

// Init
const savedTheme = storage.get(KEYS.theme) ??
  (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(savedTheme);
syncSoundButtons();
updateLensAndGauge(0);

renderStartScreen();
window.setInterval(() => {
  if (!$('welcome').hidden && selectedMode === 'daily') {
    renderStartScreen();
  }
}, 1000);
