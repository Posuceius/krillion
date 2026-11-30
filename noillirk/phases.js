export function flightDuration(points) {
  return points === 100 ? 4400 : points >= 64 ? 3540 : 2930;
}

export function createPhases({ schedule, cancel, reducedMotion }) {
  let pending = null;
  let generation = 0;
  function stop() {
    generation++;
    if (pending !== null) cancel(pending);
    pending = null;
  }
  function wait(duration, callback) {
    stop();
    const current = generation;
    pending = schedule(() => {
      if (current !== generation) return;
      pending = null;
      callback();
    }, reducedMotion() ? 0 : duration);
  }
  function ready(onTick, onDone) {
    onTick(2);
    wait(1000, () => {
      onTick(1);
      wait(1000, onDone);
    });
  }
  return { stop, ready, flight: (points, callback) => wait(flightDuration(points), callback) };
}
