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
  pointsForRank,
  pointsForResult,
  STARTING_BALLOONS,
  tierForResult,
} from './scoring.js';
import { factsPassed } from './altitude.js';
import { addFeathers, loadShopState, saveShopState } from './shop.js';
import { createShopModal } from './shop-modal.js';
import { createSkyCanvas } from './sky-canvas.js';
import { createAudio } from './audio.js';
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
  classic: '7 fresh survey prompts with 25 seconds each. No prompt repeats until you play the whole bank.',
  endless: 'Start with 3 balloons. A miss pops one; any accepted answer keeps them; a Sky High restores one.',
};

let selectedMode = 'daily';
let round = null;
let shopState = loadShopState(storage);
let pendingGrade = null;
let lastGradedAnswer = '';
let quitConfirmTimer = null;
let factToastTimer = null;

const audio = createAudio(storage);
const sky = createSkyCanvas($('sky-canvas'));
sky.setAvatar(shopState.equipped);

const shopModal = createShopModal({
  modal: $('shop-modal'),
  body: $('shop-body'),
  balanceEl: $('shop-balance'),
  closeBtn: $('shop-close'),
  audio,
  onStateChange(next) {
    shopState = next;
    saveShopState(storage, shopState);
    sky.setAvatar(shopState.equipped);
    renderFeathers();
  },
});

const phases = createPhases({
  schedule: (callback, delay) => window.setTimeout(callback, delay),
  cancel: id => window.clearTimeout(id),
  reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
});

const timer = createQuestionTimer({
  now: () => performance.now(),
  setInterval: (callback, delay) => window.setInterval(callback, delay),
  clearInterval: id => window.clearInterval(id),
  onTick: seconds => {
    $('timer-value').textContent = String(seconds);
    $('timer').classList.toggle('is-urgent', seconds <= 10);
  },
  onExpire: () => {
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
  for (const id of ['welcome', 'game', 'finish']) $(id).hidden = id !== section;
  $('hud-bar').hidden = section !== 'game';
  $('quit-btn').hidden = section !== 'game';
  resetQuitConfirm();
}

function resetQuitConfirm() {
  if (quitConfirmTimer) {
    window.clearTimeout(quitConfirmTimer);
    quitConfirmTimer = null;
  }
  $('quit-btn').textContent = 'Quit';
  $('quit-btn').classList.remove('is-confirm');
}

function renderStartScreen() {
  const date = utcDateKey();
  const num = dailyNumberForDate(date);
  const savedDaily = getSavedDaily(date);

  for (const btn of document.querySelectorAll('.mode-tab')) {
    const active = btn.dataset.mode === selectedMode;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }

  $('mode-desc').textContent = MODE_DESCRIPTIONS[selectedMode];

  if (selectedMode === 'daily') {
    $('welcome-title').textContent = 'The Daily Climb';
    $('mode-subtitle').textContent = `The Daily Climb · No. ${num}`;
    if (savedDaily && savedDaily.results.length >= savedDaily.ids.length) {
      $('begin-btn').textContent = 'View results';
    } else if (savedDaily && savedDaily.results.length > 0) {
      $('begin-btn').textContent = '▲ Resume ascent';
    } else {
      $('begin-btn').textContent = '▲ Begin ascent';
    }
    $('daily-countdown').hidden = false;
    $('daily-countdown').textContent = `New climb in ${formatCountdown(msUntilMidnightUtc())}`;
  } else if (selectedMode === 'classic') {
    $('welcome-title').textContent = 'Classic Climb';
    $('mode-subtitle').textContent = '7 prompts · 25 seconds each';
    $('begin-btn').textContent = '▲ Begin ascent';
    $('daily-countdown').hidden = true;
  } else {
    $('welcome-title').textContent = 'Endless Climb';
    $('mode-subtitle').textContent = '3 balloons · Climb into space';
    $('begin-btn').textContent = '▲ Begin ascent';
    $('daily-countdown').hidden = true;
  }

  const best = Number(storage.get(KEYS.bestClassic));
  $('best-classic').textContent = Number.isFinite(best) && best > 0
    ? `Best Classic climb: ${formatAltitude(best)} (${best} pts)`
    : '';
  renderFeathers();
}

function updateHud() {
  const idx = round.results.length;
  const totalScore = scoreOf(round.results);
  const label = round.mode === 'daily' ? 'Daily' : round.mode === 'classic' ? 'Classic' : 'Endless';
  $('hud-progress').textContent = round.mode === 'endless'
    ? `${label} · Prompt ${idx + 1}`
    : `${label} · ${Math.min(idx + 1, round.ids.length)} / ${round.ids.length}`;
  $('hud-altitude').textContent = formatAltitude(totalScore);
  $('hud-score').textContent = `${totalScore} pts`;
  const isEndless = round.mode === 'endless';
  $('hud-balloons').hidden = !isEndless;
  if (isEndless) {
    const b = balloonsOf(round.results);
    $('hud-balloons').textContent = '🎈'.repeat(b) + '○'.repeat(Math.max(0, STARTING_BALLOONS - b));
    sky.setBalloons(b);
  } else {
    sky.setBalloons(STARTING_BALLOONS);
  }
}

function startMode(mode) {
  selectedMode = mode;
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

function renderQuestion() {
  showSection('game');
  updateHud();
  const prompt = byId[round.ids[round.results.length]];
  $('question-difficulty').textContent = prompt.difficulty ?? '';
  $('question-difficulty').hidden = !prompt.difficulty;
  $('question').textContent = prompt.text;
  $('question').focus();

  sky.setPhase('ready');
  $('guess-form').hidden = true;
  $('result').hidden = true;
  $('ready').hidden = false;
  $('guess').value = '';
  $('retry-message').hidden = true;
  $('timer').classList.remove('is-urgent');
  lastGradedAnswer = '';

  phases.ready(seconds => {
    $('ready').textContent = String(seconds);
    audio.tick(seconds === 1);
  }, () => {
    $('ready').hidden = true;
    sky.setPhase('answering');
    $('guess-form').hidden = false;
    $('guess').focus();
    timer.start(25);
  });
}

function showRetry(message) {
  $('retry-message').textContent = message;
  $('retry-message').hidden = false;
  audio.reject();
}

function setPendingGrade(controller) {
  pendingGrade = controller;
  $('guess').disabled = Boolean(controller);
  $('climb').disabled = Boolean(controller);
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

function commitAnswer(prompt, match, timedOut) {
  timer.stop();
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

  sky.setPhase('travel');
  sky.setScore(nextScore, false, flightDuration(points));
  sky.celebrate(tier.id);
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

  $('guess-form').hidden = true;
  $('result').hidden = true;
  $('award-tier').textContent = tier.name;
  $('award-tier').style.background = tier.color;
  $('award-tier').style.color = tier.id === 'noLift' || tier.id === 'jetStream' ? '#ffffff' : '#162233';
  $('award-answer').textContent = answerText;
  $('feedback').textContent = result.rank >= 0
    ? `Board #${result.rank + 1} · +${points} points`
    : result.tier
      ? `Off-board · +${points} points`
      : timedOut
        ? 'Time ran out · 0 points'
        : 'Passed · 0 points';
  $('award-altitude').textContent = `Altitude: ${formatAltitude(nextScore)}`;
  $('award-feathers').textContent = earnedFeathers > 0 ? `+${earnedFeathers.toLocaleString('en-US')} feathers` : '';

  $('board-details').open = false;
  $('answers').replaceChildren(...prompt.answers.map((aliases, i) => {
    const li = document.createElement('li');
    if (result.rank === i) li.className = 'matched';
    const label = document.createElement('span');
    label.textContent = aliases[0];
    const pts = document.createElement('strong');
    pts.textContent = `${pointsForRank(i)} pts`;
    li.append(label, pts);
    return li;
  }));

  const isComplete = round.mode === 'endless'
    ? nextBalloons === 0
    : round.results.length >= round.ids.length;
  $('next').textContent = isComplete ? 'See results' : 'Next';

  phases.flight(points, () => {
    sky.setPhase('result');
    $('result').hidden = false;
    $('next').focus();
  });
}

function handleQuit() {
  if (!$('quit-btn').classList.contains('is-confirm')) {
    $('quit-btn').textContent = 'Sure?';
    $('quit-btn').classList.add('is-confirm');
    quitConfirmTimer = window.setTimeout(resetQuitConfirm, 4000);
    return;
  }

  timer.stop();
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

function finish(freshReport = true) {
  timer.stop();
  phases.stop();
  cancelPendingGrade();
  sky.setPhase('finish');
  showSection('finish');

  const totalScore = scoreOf(round.results);
  const dailyNum = round.dailyNumber ?? dailyNumberForDate(round.date);
  $('finish-mode').textContent = round.mode === 'daily'
    ? `THE DAILY CLIMB · NO. ${dailyNum}`
    : round.mode === 'endless'
      ? 'ENDLESS CLIMB'
      : 'CLASSIC CLIMB';
  $('finish-title').textContent = formatAltitude(totalScore);
  $('finish-stats').textContent = `${totalScore} points · ${round.results.length} ${round.results.length === 1 ? 'prompt' : 'prompts'}`;

  const isPerfect = (round.mode === 'daily' || round.mode === 'classic') &&
    round.results.length === 7 &&
    round.results.every(r => tierForResult(r).id === 'skyHigh');
  $('finish-perfect').hidden = !isPerfect;

  if (round.mode === 'classic' || round.mode === 'daily') {
    const prevBest = Number(storage.get(KEYS.bestClassic)) || 0;
    if (totalScore > prevBest) storage.set(KEYS.bestClassic, String(totalScore));
  }

  $('finish-detail').textContent = round.mode === 'daily'
    ? 'Come back after midnight UTC for the next Daily Climb.'
    : round.mode === 'endless'
      ? 'All 3 balloons popped. Try another climb anytime.'
      : 'Play another Classic climb whenever you like.';

  $('again-btn').hidden = round.mode === 'daily';
  $('share-status').hidden = true;

  $('breakdown').replaceChildren(...round.results.map((result, i) => {
    const prompt = byId[round.ids[i]];
    const tier = tierForResult(result);
    const li = document.createElement('li');
    li.className = 'breakdown-row';

    if (freshReport && prompt) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.className = 'breakdown-summary';
      const q = document.createElement('span');
      q.className = 'breakdown-q';
      q.textContent = `${tier.square} ${prompt.text}`;
      const a = document.createElement('span');
      a.className = 'breakdown-a';
      a.textContent = `${result.answer} · ${tier.name} (${pointsForResult(result)})`;
      summary.append(q, a);

      const ex = document.createElement('p');
      ex.className = 'breakdown-examples';
      ex.textContent = `Top board answers: ${prompt.answers.slice(0, 5).map(g => g[0]).join(', ')}`;
      details.append(summary, ex);
      li.append(details);
    } else {
      const row = document.createElement('div');
      row.className = 'breakdown-summary';
      const q = document.createElement('span');
      q.className = 'breakdown-q';
      q.textContent = `${tier.square} ${prompt?.text ?? ''}`;
      const a = document.createElement('span');
      a.className = 'breakdown-a';
      a.textContent = `${result.answer} · ${tier.name} (${pointsForResult(result)})`;
      row.append(q, a);
      li.append(row);
    }
    return li;
  }));

  $('finish-title').focus();
}

function goToMenu() {
  timer.stop();
  cancelPendingGrade();
  phases.stop();
  sky.setPhase('menu');
  sky.setScore(0, true);
  sky.setBalloons(STARTING_BALLOONS);
  showSection('welcome');
  renderStartScreen();
  $('begin-btn').focus();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('theme-toggle').textContent = theme === 'dark' ? '☀️' : '🌙';
  storage.set(KEYS.theme, theme);
}

// Event wiring
for (const btn of document.querySelectorAll('.mode-tab')) {
  btn.addEventListener('click', () => {
    selectedMode = btn.dataset.mode;
    renderStartScreen();
  });
}

$('begin-btn').addEventListener('click', () => startMode(selectedMode));
$('quit-btn').addEventListener('click', handleQuit);
$('shop-btn').addEventListener('click', () => shopModal.open(shopState));
$('again-btn').addEventListener('click', () => startMode(round.mode));
$('menu-btn').addEventListener('click', goToMenu);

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
    $('share-status').textContent = 'Copied result to clipboard!';
  } catch {
    $('share-status').textContent = text;
  }
  $('share-status').hidden = false;
});

$('theme-toggle').addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

$('sound-toggle').addEventListener('click', () => {
  const muted = audio.toggleMute();
  $('sound-toggle').textContent = muted ? '🔇' : '🔊';
});

// Init
const savedTheme = storage.get(KEYS.theme) ??
  (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
applyTheme(savedTheme);
$('sound-toggle').textContent = audio.isMuted() ? '🔇' : '🔊';

renderStartScreen();
window.setInterval(() => {
  if (!$('welcome').hidden && selectedMode === 'daily') {
    $('daily-countdown').textContent = `New climb in ${formatCountdown(msUntilMidnightUtc())}`;
  }
}, 1000);
