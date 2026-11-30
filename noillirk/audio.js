const SOUND_KEY = 'noillirk-muted-v1';

export function createAudio(storage) {
  let ctx = null;
  let muted = storage?.get(SOUND_KEY) === '1';

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, { type = 'triangle', gain = 0.08, delay = 0, slideTo = null } = {}) {
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  return {
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      storage?.set(SOUND_KEY, muted ? '1' : '0');
      return muted;
    },
    tick(final = false) {
      tone(final ? 784 : 523.25, 0.08, { type: 'square', gain: 0.04 });
    },
    reject() {
      tone(190, 0.14, { type: 'sawtooth', gain: 0.05, slideTo: 130 });
    },
    pop() {
      tone(420, 0.07, { type: 'square', gain: 0.07, slideTo: 90 });
      tone(120, 0.12, { type: 'triangle', gain: 0.06, delay: 0.04, slideTo: 55 });
    },
    restoreBalloon() {
      tone(523.25, 0.1, { type: 'triangle', gain: 0.07 });
      tone(659.25, 0.1, { type: 'triangle', gain: 0.07, delay: 0.08 });
      tone(1046.5, 0.22, { type: 'sine', gain: 0.08, delay: 0.16 });
    },
    tier(tierId) {
      if (tierId === 'skyHigh') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.09, delay: i * 0.07 }));
      } else if (tierId === 'jetStream') {
        [440, 554.37, 659.25].forEach((f, i) => tone(f, 0.18, { type: 'triangle', gain: 0.08, delay: i * 0.07 }));
      } else if (tierId === 'cloudNine') {
        [392, 493.88].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.07, delay: i * 0.07 }));
      } else if (tierId === 'kite' || tierId === 'treetop' || tierId === 'grounded') {
        tone(349.23, 0.15, { type: 'triangle', gain: 0.06, slideTo: 440 });
      } else {
        tone(220, 0.22, { type: 'triangle', gain: 0.06, slideTo: 146.8 });
      }
    },
    buy() {
      [587.33, 880, 1174.66].forEach((f, i) => tone(f, 0.14, { type: 'sine', gain: 0.07, delay: i * 0.06 }));
    },
  };
}
