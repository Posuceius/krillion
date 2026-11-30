import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createScene, flightOrigin, sceneryOffset, stageForScore } from './scene.js';

test('early scores move the garden and later scores reach the upper scenery', () => {
  assert.deepEqual([0, 16, 116, 276, 452].map(score => sceneryOffset(score)), [0, 14, 110, 150, 225]);
  assert.deepEqual([115, 116, 411, 412].map(score => stageForScore(score)), ['garden', 'updraft', 'updraft', 'starlight']);
});
test('instant restore and animated updates set the persistent offset', () => {
  const properties = {};
  const classes = new Set();
  const scene = { dataset: {}, style: { setProperty: (k, v) => { properties[k] = v; } }, classList: { add: x => classes.add(x), remove: x => classes.delete(x) }, offsetWidth: 1 };
  const courier = { parentElement: { dataset: {} }, addEventListener() {}, offsetWidth: 1 };
  const controller = createScene(scene, courier);
  controller.setScore(8, true);
  assert.equal(properties['--scenery-offset'], '7vh');
  assert.equal(classes.size, 0);
  controller.setScore(9);
  assert.equal(properties['--scenery-offset'], '7.875vh');
  controller.setScore(0, true);
  assert.equal(properties['--scenery-offset'], '0vh');
});
test('courier motion is attached to its prompt and returns to idle', () => {
  let onEnd;
  const flight = { dataset: {} };
  const scene = { dataset: {} };
  const courier = { parentElement: flight, offsetWidth: 1, addEventListener: (_, callback) => { onEnd = callback; } };
  const controller = createScene(scene, courier);
  controller.react('lift', 3);
  assert.equal(flight.dataset.motion, 'lift');
  assert.equal(flight.dataset.gain, '3');
  onEnd({ target: courier, animationName: 'lift' });
  assert.equal(flight.dataset.motion, 'idle');
});


test('flight begins at the measured position in viewport coordinates', () => {
  assert.deepEqual(flightOrigin({ left: 650, top: 180 }, 1280, 720), { x: 10, y: -180 });
  assert.deepEqual(flightOrigin({ left: 220, top: 140 }, 390, 844), { x: 25, y: -282 });
});
