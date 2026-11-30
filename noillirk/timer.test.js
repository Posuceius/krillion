import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQuestionTimer } from './timer.js';

function fixture() {
  let time = 0;
  let nextId = 0;
  const callbacks = new Map();
  const ticks = [];
  let expired = 0;
  const timer = createQuestionTimer({
    now: () => time,
    setInterval: callback => { const id = ++nextId; callbacks.set(id, callback); return id; },
    clearInterval: id => callbacks.delete(id),
    onTick: seconds => ticks.push(seconds),
    onExpire: () => expired++,
  });
  return { timer, callbacks, ticks, setTime: value => { time = value; }, get expired() { return expired; } };
}

test('uses the elapsed deadline and expires once after a throttled tick', () => {
  const f = fixture();
  f.timer.start();
  const tick = [...f.callbacks.values()][0];
  assert.deepEqual(f.ticks, [25]);
  f.setTime(23_200);
  tick();
  assert.equal(f.ticks.at(-1), 2);
  f.setTime(30_000);
  tick();
  tick();
  assert.equal(f.expired, 1);
  assert.equal(f.timer.claim(), false);
});

test('claim allows one timely answer and rejects a late one even before a tick', () => {
  const f = fixture();
  f.timer.start();
  f.setTime(24_999);
  assert.equal(f.timer.check(), true);
  assert.equal(f.timer.claim(), true);
  assert.equal(f.timer.claim(), false);
  assert.equal(f.expired, 0);
  f.timer.start();
  f.setTime(50_000);
  assert.equal(f.timer.check(), false);
  assert.equal(f.timer.claim(), false);
  assert.equal(f.expired, 1);
});

test('stop and restarting invalidate old callbacks', () => {
  const f = fixture();
  f.timer.start();
  const oldTick = [...f.callbacks.values()][0];
  f.timer.start();
  f.setTime(30_000);
  oldTick();
  assert.equal(f.expired, 0);
  f.timer.stop();
  assert.equal(f.timer.claim(), false);
  assert.equal(f.callbacks.size, 0);
});
