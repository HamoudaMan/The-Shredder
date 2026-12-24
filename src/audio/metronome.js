// Steady clock for practice. Steps are scheduled slightly ahead on the audio clock,
// because setInterval alone is not precise enough to keep time.
import { now } from './guitar.js';

const LOOKAHEAD = 0.1; // seconds

/**
 * getStepLength() → seconds until the next step (read live, so the tempo can change while playing).
 * onStep(step, delay) → called for each step, `delay` seconds before it must sound.
 */
export function createMetronome(getStepLength, onStep) {
  let timer = null;
  let next = 0;
  let step = 0;

  function tick() {
    const t = now();
    if (next < t) next = t + 0.05; // first step, or the page was asleep
    while (next < t + LOOKAHEAD) {
      onStep(step++, next - t);
      next += getStepLength();
    }
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  function start() {
    stop();
    next = 0;
    step = 0;
    timer = setInterval(tick, 25);
    tick();
  }

  return { start, stop, running: () => timer !== null };
}
