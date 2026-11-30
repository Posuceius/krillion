import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPhases } from './phases.js';

test('ready and flight use measured waits and cancelling invalidates stale callbacks', () => {
  let id = 0;
  const jobs = new Map();
  const phases = createPhases({ schedule: (fn, delay) => { jobs.set(++id, { fn, delay }); return id; }, cancel: key => jobs.delete(key), reducedMotion: () => false });
  let calls = 0;
  const readyTicks = [];
  phases.ready(value => readyTicks.push(value), () => calls++);
  assert.deepEqual(readyTicks, [2]);
  const old = jobs.get(id);
  assert.equal(old.delay, 1000);
  phases.flight(32, () => calls++);
  assert.equal(jobs.get(id).delay, 2930);
  old.fn();
  assert.equal(calls, 0);
  phases.flight(64, () => calls++);
  assert.equal(jobs.get(id).delay, 3540);
  phases.flight(100, () => calls++);
  assert.equal(jobs.get(id).delay, 4400);
  phases.stop();
  assert.equal(jobs.size, 0);
});

test('reduced motion makes each phase immediate', () => {
  const delays = [];
  const phases = createPhases({ schedule: (_, delay) => { delays.push(delay); return delays.length; }, cancel: () => {}, reducedMotion: () => true });
  phases.ready(() => {}, () => {});
  phases.flight(100, () => {});
  assert.deepEqual(delays, [0, 0]);
});

test('ready shows two then one before answer controls', () => {
  let next = 0;
  const jobs = new Map();
  const phases = createPhases({ schedule: (fn, delay) => { jobs.set(++next, { fn, delay }); return next; }, cancel: key => jobs.delete(key), reducedMotion: () => false });
  const seen = [];
  phases.ready(value => seen.push(value), () => seen.push('answer'));
  jobs.get(1).fn();
  assert.deepEqual(seen, [2, 1]);
  jobs.get(2).fn();
  assert.deepEqual(seen, [2, 1, 'answer']);
});
