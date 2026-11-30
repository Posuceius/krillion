const LAYER_KNOTS = [[0, 0], [16, 14], [116, 110], [276, 150], [452, 225]];

export function stageForScore(score) {
  return score >= 412 ? 'starlight' : score >= 116 ? 'updraft' : 'garden';
}

export function sceneryOffset(score) {
  const value = Math.max(0, score);
  for (let i = 1; i < LAYER_KNOTS.length; i++) {
    const [upperScore, upperOffset] = LAYER_KNOTS[i];
    if (value <= upperScore) {
      const [lowerScore, lowerOffset] = LAYER_KNOTS[i - 1];
      return lowerOffset + (upperOffset - lowerOffset) * (value - lowerScore) / (upperScore - lowerScore);
    }
  }
  return 225;
}

export function flightOrigin(rect, viewportWidth, viewportHeight) {
  return { x: rect.left - viewportWidth / 2, y: rect.top - viewportHeight / 2 };
}

export function createScene(scene, courier) {
  const flight = courier.parentElement;
  courier.addEventListener('animationend', (event) => {
    if (event.target === courier && event.animationName === scene.dataset.motion) {
      scene.dataset.motion = 'idle';
      flight.dataset.motion = 'idle';
    }
  });
  return {
    setScore(score, instant = false, duration = 1200) {
      if (instant) scene.classList.add('instant');
      scene.style.setProperty('--ascent-duration', `${duration}ms`);
      scene.style.setProperty('--scenery-offset', `${Math.min(110, sceneryOffset(score))}vh`);
      scene.style.setProperty('--garden-opacity', String(1 - Math.max(0, Math.min(1, (score - 80) / 36))));
      scene.style.setProperty('--valley-shift', `${Math.min(6, Math.max(0, (score - 116) * .025))}vh`);
      scene.style.setProperty('--cloud-opacity', String(Math.max(0, Math.min(1, (score - 180) / 96))));
      scene.style.setProperty('--cloud-travel', `${Math.min(24, Math.max(0, (score - 180) * .12))}vh`);
      scene.style.setProperty('--storm-opacity', String(Math.max(0, Math.min(.4, (score - 412) / 100))));
      scene.style.setProperty('--stars-opacity', String(Math.max(0, Math.min(1, (score - 850) / 250))));
      scene.dataset.stage = stageForScore(score);
      if (instant) {
        void scene.offsetWidth;
        scene.classList.remove('instant');
      }
    },
    react(motion, gain = 0) {
      flight.dataset.gain = String(gain);
      scene.dataset.motion = 'idle';
      flight.dataset.motion = 'idle';
      void courier.offsetWidth;
      scene.dataset.motion = motion;
      flight.dataset.motion = motion;
    },
  };
}
