export function createQuestionTimer({ now, setInterval, clearInterval, onTick, onExpire }) {
  let deadline = null;
  let interval = null;
  let generation = 0;

  function stop() {
    generation++;
    deadline = null;
    if (interval !== null) clearInterval(interval);
    interval = null;
  }

  function expire() {
    stop();
    onExpire();
  }

  return {
    start(seconds = 25) {
      stop();
      deadline = now() + seconds * 1000;
      const current = generation;
      onTick(seconds);
      interval = setInterval(() => {
        if (current !== generation || deadline === null) return;
        const remaining = Math.ceil((deadline - now()) / 1000);
        if (remaining <= 0) expire();
        else onTick(remaining);
      }, 200);
    },
    check() {
      if (deadline === null) return false;
      if (now() >= deadline) {
        expire();
        return false;
      }
      return true;
    },
    claim() {
      if (deadline === null) return false;
      if (now() >= deadline) {
        expire();
        return false;
      }
      stop();
      return true;
    },
    stop,
  };
}
