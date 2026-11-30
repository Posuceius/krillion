export function createQuestionTimer({ now, setInterval, clearInterval, onTick, onExpire }) {
  let deadline = null;
  let interval = null;
  let generation = 0;
  let refundedMs = 0;
  const MAX_REFUND_MS = 4000;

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
      refundedMs = 0;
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
    refund(ms) {
      if (deadline === null || ms <= 0) return 0;
      const allowed = Math.min(ms, Math.max(0, MAX_REFUND_MS - refundedMs));
      if (allowed <= 0) return 0;
      deadline += allowed;
      refundedMs += allowed;
      const remaining = Math.max(1, Math.ceil((deadline - now()) / 1000));
      onTick(remaining);
      return allowed;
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
