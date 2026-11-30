import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TIERS, feathersForPoints, tierForBoardPlace } from './tiers.js';
import { altitudeForScore, factsPassed, formatAltitude, log10LightYearsForScore } from './altitude.js';
import { balloonsAfterResult, buildShareText } from './scoring.js';
import { dailyNumberForDate, drawClassicPrompts } from './daily.js';
import { judgeAnswer } from './answers.js';
import { AVATAR_CATALOG, addFeathers, buyAvatar, equipAvatar } from './shop.js';
import { SPRITES } from './avatar-sprites.js';

test('tiers match live scoring ladder and feathers', () => {
  assert.equal(tierForBoardPlace(0).name, 'Sky High');
  assert.equal(tierForBoardPlace(0).points, 100);
  assert.equal(tierForBoardPlace(1).name, 'Jet Stream');
  assert.equal(tierForBoardPlace(3).points, 64);
  assert.equal(tierForBoardPlace(4).name, 'Cloud Nine');
  assert.equal(tierForBoardPlace(8).points, 32);
  assert.equal(feathersForPoints(100), 1000);
  assert.equal(feathersForPoints(4), 40);
});

test('altitude scale reaches Everest, 14km, Karman line, observable universe, and googol light years', () => {
  assert.equal(altitudeForScore(514), 8849);
  assert.equal(altitudeForScore(700), 14000);
  assert.equal(formatAltitude(700), '14 km');
  assert.equal(altitudeForScore(1800), 100000);
  assert.equal(formatAltitude(1800), '100 km');
  assert.equal(formatAltitude(16000), '46.5B ly');
  assert.equal(Math.round(log10LightYearsForScore(35500)), 100);
  assert.equal(Math.round(log10LightYearsForScore(36500)), 101);
  assert.ok(factsPassed(500, 520).some(f => f.text.includes('Everest')));
});

test('endless balloons and spoiler-free share text match live rules', () => {
  assert.equal(balloonsAfterResult(3, { rank: -1 }), 2);
  assert.equal(balloonsAfterResult(2, { tier: 'grounded' }), 2);
  assert.equal(balloonsAfterResult(2, { rank: 0 }), 3);
  assert.equal(balloonsAfterResult(3, { rank: 0 }), 3);

  const share = buildShareText({
    mode: 'daily',
    dailyNumber: 47,
    score: 440,
    results: [
      { rank: 0 }, { rank: 1 }, { rank: 5 }, { rank: 2 },
      { rank: 0 }, { tier: 'kite' }, { rank: 3 },
    ],
    url: 'https://example.test/noillirk/',
  });
  assert.ok(share.includes('Noillirk 🎈'));
  assert.ok(share.includes('The Daily Climb · No. 47 · 7,063m'));
  assert.ok(share.includes('🟨🟥🟧🟥🟨🟩🟥'));
  assert.ok(!share.includes('Perfect climb'));

  const perfect = buildShareText({
    mode: 'classic',
    score: 700,
    results: Array.from({ length: 7 }, () => ({ rank: 0 })),
    url: 'https://example.test/noillirk/',
  });
  assert.ok(perfect.includes('Perfect climb. Every answer was the top answer.'));
});

test('daily numbering matches 2026-09-27 epoch and classic avoids repeats', () => {
  assert.equal(dailyNumberForDate('2026-09-27'), 1);
  assert.equal(dailyNumberForDate('2026-11-12'), 47);

  const tiny = Array.from({ length: 10 }, (_, i) => ({ id: `p-${i}` }));
  const first = drawClassicPrompts([], 7, () => 0, tiny);
  assert.equal(first.prompts.length, 7);
  const second = drawClassicPrompts(first.seenIds, 7, () => 0, tiny);
  assert.equal(second.prompts.length, 7);
  const firstIds = new Set(first.prompts.map(p => p.id));
  const unseenCount = second.prompts.filter(p => !firstIds.has(p.id)).length;
  assert.equal(unseenCount, 3);
});

test('offline judge handles off-board tiers, filler words, and rejection reasons', () => {
  const sample = {
    id: 'test-1',
    text: 'Name something people keep on a bed.',
    answers: [['Pillow'], ['Blanket'], ['Sheet'], ['Duvet'], ['Mattress'], ['Throw'], ['Cushion'], ['Quilt'], ['Teddy bear']],
    offBoard: {
      kite: [['Phone']],
      treetop: [['Hot water bottle']],
      grounded: [['Reading glasses']],
    },
  };
  assert.equal(judgeAnswer('a big fluffy blanket', sample).rank, 1);
  assert.equal(judgeAnswer('phone', sample).tier, 'kite');
  assert.equal(judgeAnswer('hot water bottle', sample).tier, 'treetop');
  assert.equal(judgeAnswer('reading glasses', sample).tier, 'grounded');
  assert.equal(judgeAnswer('stuff', sample).code, 'catchall');
  assert.equal(judgeAnswer('pillow and blanket', sample).code, 'multiple');
  assert.equal(judgeAnswer('keep on a bed', sample).code, 'prompt_echo');
});

test('shop covers all 34 sprites and enforces prices and Red Balloon lock', () => {
  assert.equal(AVATAR_CATALOG.length, 34);
  for (const item of AVATAR_CATALOG) assert.ok(SPRITES[item.id], `missing sprite ${item.id}`);

  let s = { feathers: 0, owned: ['krill'], equipped: 'krill' };
  assert.equal(buyAvatar(s, 'pond-frog').ok, false);
  s = addFeathers(s, 5000);
  const bought = buyAvatar(s, 'pond-frog');
  assert.equal(bought.ok, true);
  assert.equal(bought.state.feathers, 1000);
  assert.equal(bought.state.equipped, 'pond-frog');
  assert.equal(buyAvatar(addFeathers(bought.state, 9_999_999), 'red-balloon').ok, false);
  assert.equal(equipAvatar(bought.state, 'krill').equipped, 'krill');
});
