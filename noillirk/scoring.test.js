import { test } from 'node:test';
import assert from 'node:assert/strict';
import { altitudeForScore, livesAfterRank, pointsForRank, pointsForResult } from './scoring.js';

test('awards local rank points and scores old stored ranks', () => {
  assert.deepEqual([-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(pointsForRank), [0, 100, 64, 64, 64, 32, 32, 32, 32, 32, 0]);
});
test('maps accepted off-board tiers to their fixed point values', () => {
  assert.deepEqual(['cloud_nine', 'kite', 'treetop', 'grounded', 'sky_high'].map(tier =>
    pointsForResult({ tier })), [32, 16, 8, 4, 0]);
  assert.equal(pointsForResult({ rank: 0 }), 100);
});
test('endless lives drop only on pass or expiry and top answers recover to cap', () => {
  assert.equal(livesAfterRank(3, -1), 2);
  assert.equal(livesAfterRank(2, 4), 2);
  assert.equal(livesAfterRank(2, 0), 3);
  assert.equal(livesAfterRank(3, 0), 3);
  assert.equal(livesAfterRank(0, -1), 0);
});
test('altitude interpolates the documented local landmarks monotonically', () => {
  for (const [points, metres] of [[0,0], [16,2], [132,62], [156,116], [230,828], [276,1548], [412,6000], [452,7513], [700,14000], [1800,100000]]) assert.equal(altitudeForScore(points), metres);
  assert.ok(altitudeForScore(1801) > altitudeForScore(1800));
  for (let score = 1; score <= 1800; score++) assert.ok(altitudeForScore(score) >= altitudeForScore(score - 1));
});
