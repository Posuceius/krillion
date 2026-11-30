import prompts from './prompts.js';
import { getDailyPrompts, QUICK_QUESTION_COUNT, restoreDaily, shuffle } from './daily.js';
import { createScene, flightOrigin } from './scene.js';
import { matchAnswer } from './answers.js';
import { createQuestionTimer } from './timer.js';
import { createPhases, flightDuration } from './phases.js';
import { altitudeForScore, livesAfterRank, OFF_BOARD_TIERS, pointsForRank, pointsForResult, STARTING_LIVES } from './scoring.js';
import { gradingEndpoint } from './grading-config.js';
import { requestAnswerGrade } from '../shared/answer-grading.js';

const byId = Object.fromEntries(prompts.map(prompt => [prompt.id, prompt]));
const $ = id => document.getElementById(id);
const storage = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch {} },
};
const dailyKey = 'noillirk-daily-v2';
const bestKey = 'noillirk-quick-best-v2';
let round;
let pendingGrade = null;
let lastGradedAnswer = '';
const scene = createScene($('scene'), $('courier'));
const phases = createPhases({
  schedule: (callback, delay) => window.setTimeout(callback, delay),
  cancel: id => window.clearTimeout(id),
  reducedMotion: () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
});
const timer = createQuestionTimer({
  now: () => performance.now(),
  setInterval: (callback, delay) => window.setInterval(callback, delay),
  clearInterval: id => window.clearInterval(id),
  onTick: seconds => { $('timer-value').textContent = String(seconds); },
  onExpire: () => {
    $('timer-value').textContent = '0';
    if (!pendingGrade) answer($('guess').value, true);
  },
});

function dateKey() { return new Date().toISOString().slice(0, 10); }
function show(section) {
  for (const id of ['welcome', 'game', 'finish']) $(id).hidden = id !== section;
  $('hud-stats').hidden = section !== 'game';
  $('home').hidden = section !== 'game';
}
function save() { if (round.mode === 'daily') storage.set(dailyKey, JSON.stringify(round)); }
function start(mode) {
  const date = dateKey();
  const count = mode === 'quick' ? QUICK_QUESTION_COUNT : mode === 'classic' ? 7 : prompts.length;
  const selected = mode === 'daily' ? getDailyPrompts(date) : shuffle(prompts).slice(0, count);
  const ids = selected.map(prompt => prompt.id);
  let saved;
  try { saved = JSON.parse(storage.get(dailyKey)); } catch { saved = null; }
  round = (mode === 'daily' && restoreDaily(saved, date, ids)) || { mode, date, ids, results: [] };
  scene.setScore(total(), true);
  if (round.results.length === round.ids.length) finish();
  else {
    renderQuestion();
    scene.react('launch');
  }
}
function total() { return round.results.reduce((sum, result) => sum + pointsForResult(result), 0); }
function lives() {
  return round.results.reduce((remaining, result) => result.tier ? remaining :
    livesAfterRank(remaining, result.rank), STARTING_LIVES);
}
function renderQuestion() {
  show('game');
  const index = round.results.length;
  const label = { daily: 'Daily', quick: 'Quick', classic: 'Classic', endless: 'Endless' }[round.mode];
  $('progress').textContent = round.mode === 'endless' ? `${label} / Question ${index + 1}` : `${label} / Question ${index + 1} of ${round.ids.length}`;
  $('lives').hidden = round.mode !== 'endless';
  $('lives').textContent = `${lives()} lives`;
  $('score').textContent = `${total()} points`;
  $('altitude').textContent = `${altitudeForScore(total()).toLocaleString()}m`;
  $('meter-fill').style.width = round.mode === 'endless' ? `${lives() / STARTING_LIVES * 100}%` : `${index / round.ids.length * 100}%`;
  const prompt = byId[round.ids[index]];
  $('question-difficulty').textContent = prompt.difficulty ?? '';
  $('question-difficulty').hidden = !prompt.difficulty;
  $('question').textContent = prompt.text;
  $('question').focus();
  $('game').dataset.phase = 'ready';
  $('scene').dataset.phase = 'ready';
  $('guess-form').hidden = true;
  $('ready').hidden = false;
  $('flight-tag').hidden = true;
  $('pass').hidden = false;
  $('result').hidden = true;
  $('result').querySelector('details').open = false;
  $('next').hidden = true;
  $('guess').value = '';
  lastGradedAnswer = '';
  $('retry-message').hidden = true;
  phases.ready(seconds => { $('ready').textContent = `Ready ${seconds}`; }, () => {
    $('ready').hidden = true;
    $('game').dataset.phase = 'answering';
    $('scene').dataset.phase = 'answering';
    $('guess-form').hidden = false;
    $('guess').focus();
    timer.start();
  });
}
function answer(guess, timedOut = false) {
  if (!timedOut && !timer.check()) return;
  const value = guess.trim();
  if (pendingGrade && value) return;
  const prompt = byId[round.ids[round.results.length]];
  const match = value ? matchAnswer(value, prompt.answers) : null;
  if (value && !match && gradingEndpoint && (!timedOut || value !== lastGradedAnswer)) {
    void gradeAnswer(prompt, value, timedOut);
    return;
  }
  if (value && !match && !timedOut) {
    answerStatus('Not in this offline list. Try another answer.');
    $('guess').focus();
    return;
  }
  if (!timedOut && !timer.claim()) return;
  commitAnswer(prompt, match, timedOut);
}

function answerStatus(message) {
  $('retry-message').textContent = message;
  $('retry-message').hidden = false;
}

function setPendingGrade(controller) {
  pendingGrade = controller;
  $('guess').disabled = Boolean(controller);
  $('climb').disabled = Boolean(controller);
}

function cancelPendingGrade() {
  if (!pendingGrade) return;
  const controller = pendingGrade;
  setPendingGrade(null);
  controller.abort();
}

async function gradeAnswer(prompt, value, timedOut) {
  const controller = new AbortController();
  lastGradedAnswer = value;
  setPendingGrade(controller);
  answerStatus('Checking answer…');
  const grade = await requestAnswerGrade(gradingEndpoint, prompt.id, value, controller.signal);
  if (pendingGrade !== controller) return;
  const stillTime = !timedOut && timer.check();
  setPendingGrade(null);
  if (grade.status === 'accepted' && OFF_BOARD_TIERS.has(grade.tier)) {
    commitAnswer(prompt, { tier: grade.tier, label: value }, !stillTime);
  } else if (!stillTime) {
    commitAnswer(prompt, null, true);
  } else {
    answerStatus(grade.status === 'miss' ? 'That answer did not fit. Try another answer.' :
      'Could not check that answer. Try again.');
    $('guess').focus();
  }
}

function commitAnswer(prompt, match, timedOut) {
  timer.stop();
  cancelPendingGrade();
  const answer = match?.label ?? (timedOut ? 'Time’s up' : 'Passed');
  const result = match?.tier ? { tier: match.tier, answer } : { rank: match?.rank ?? -1, answer };
  const { rank, tier } = result;
  const points = pointsForResult(result);
  const isTop = rank === 0;
  const flight = $('courier').parentElement;
  const origin = flightOrigin(flight.getBoundingClientRect(), window.innerWidth, window.innerHeight);
  flight.style.setProperty('--flight-start-x', `${origin.x}px`);
  flight.style.setProperty('--flight-start-y', `${origin.y}px`);
  const previousAltitude = altitudeForScore(total());
  round.results.push(result);
  save();
  scene.setScore(total(), false, flightDuration(points));
  scene.react(!match ? 'dip' : isTop ? 'cheer' : 'lift', match ? Math.max(1, 5 - (rank ?? 4)) : 0);
  $('guess-form').hidden = true;
  $('pass').hidden = true;
  $('result').hidden = true;
  $('game').dataset.flight = !match ? 'miss' : isTop ? 'strong' : points >= 64 ? 'medium' : 'normal';
  $('game').dataset.phase = 'travel';
  $('scene').dataset.phase = 'travel';
  $('flight-tag').textContent = answer;
  $('flight-tag').hidden = false;
  $('score').textContent = `${total()} points`;
  $('altitude').textContent = `${altitudeForScore(total()).toLocaleString()}m`;
  $('lives').textContent = `${lives()} lives`;
  $('meter-fill').style.width = round.mode === 'endless' ? `${lives() / STARTING_LIVES * 100}%` : `${round.results.length / round.ids.length * 100}%`;
  $('award-answer').textContent = answer;
  const currentAltitude = altitudeForScore(total());
  $('award-altitude').textContent = `${currentAltitude.toLocaleString()}m · +${(currentAltitude - previousAltitude).toLocaleString()}m`;
  $('award-title').textContent = OFF_BOARD_TIERS.get(tier)?.title ??
    (isTop ? 'Sunlift' : rank > 0 && rank < 4 ? 'Updraft' : rank >= 4 ? 'Glide' : 'Still air');
  $('result').dataset.award = isTop ? 'top' : match ? 'match' : 'miss';
  $('feedback').textContent = tier ? `Off-board answer - ${points} points!` : match ?
    `Number ${rank + 1} - ${points} points!` : timedOut ? 'Time’s up.' : 'Question passed.';
  $('answers').replaceChildren(...prompt.answers.map((aliases, i) => {
    const li = document.createElement('li');
    if (rank === i) li.className = 'matched';
    li.append(document.createTextNode(aliases[0]));
    const points = document.createElement('span');
    points.textContent = `${pointsForRank(i)} points`;
    li.append(points);
    return li;
  }));
  const complete = round.mode === 'endless' ? lives() === 0 : round.results.length === round.ids.length;
  $('next').textContent = complete ? 'See your score' : 'Next question';
  phases.flight(points, () => {
    $('flight-tag').hidden = true;
    $('game').dataset.phase = 'result';
    $('scene').dataset.phase = 'result';
    $('result').hidden = false;
    $('next').hidden = false;
    $('next').focus();
  });
}
function finish() {
  timer.stop();
  phases.stop();
  $('scene').dataset.phase = 'finish';
  show('finish');
  const score = total();
  $('final-score').textContent = `${altitudeForScore(score).toLocaleString()}m`;
  $('finish-stats').textContent = `${score} points · ${round.results.length} ${round.results.length === 1 ? 'question' : 'questions'}`;
  $('breakdown-details').open = false;
  $('breakdown').replaceChildren(...round.results.map((result, index) => {
    const li = document.createElement('li');
    const question = document.createElement('span');
    question.textContent = byId[round.ids[index]].text;
    const value = document.createElement('strong');
    value.textContent = `${result.answer ?? (result.rank >= 0 ? byId[round.ids[index]].answers[result.rank][0] : 'No points')} - ${pointsForResult(result)} points`;
    li.append(question, value);
    return li;
  }));
  if (round.mode === 'quick') {
    const savedBest = storage.get(bestKey);
    const best = Number(savedBest) || 0;
    if (savedBest === null || score > best) storage.set(bestKey, String(score));
    $('finish-detail').textContent = `Quick round best: ${Math.max(score, best)} points.`;
  } else $('finish-detail').textContent = round.mode === 'daily' ? 'Your daily round is complete. Come back for a new one after midnight UTC.' : 'Your round is complete.';
  $('finish-title').focus();
}
function menu() {
  timer.stop();
  cancelPendingGrade();
  phases.stop();
  $('scene').dataset.phase = 'menu';
  scene.setScore(0, true);
  scene.react('idle');
  show('welcome');
  const best = storage.get(bestKey);
  $('best').textContent = best === null ? '' : `Quick round best: ${best} points.`;
  $('daily').focus();
}
$('daily').addEventListener('click', () => start('daily'));
$('quick').addEventListener('click', () => start('quick'));
$('classic').addEventListener('click', () => start('classic'));
$('endless').addEventListener('click', () => start('endless'));
$('again').addEventListener('click', () => start('quick'));
$('menu').addEventListener('click', menu);
$('home').addEventListener('click', menu);
$('guess-form').addEventListener('submit', event => { event.preventDefault(); if ($('guess').value.trim()) answer($('guess').value); });
$('pass').addEventListener('click', () => answer(''));
$('next').addEventListener('click', () => {
  if (round.mode === 'endless' && lives() > 0 && round.results.length === round.ids.length) {
    round.ids.push(...shuffle(prompts).map(prompt => prompt.id));
  }
  const complete = round.mode === 'endless' ? lives() === 0 : round.results.length === round.ids.length;
  if (complete) finish();
  else renderQuestion();
});
const initialBest = storage.get(bestKey);
$('best').textContent = initialBest === null ? '' : `Quick round best: ${initialBest} points.`;
