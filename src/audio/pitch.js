// Pitch detection with the McLeod method (normalized autocorrelation).
// Good for a guitar: fast, and rarely fooled into an octave error.

import { setAudioSession } from './guitar.js';

/**
 * Fundamental frequency of `buf` (Float32Array of samples), or null if there is
 * no clear note (silence or noise).
 */
export function detectPitch(buf, sampleRate, minFreq = 60, maxFreq = 1200) {
  let rms = 0;
  for (const v of buf) rms += v * v;
  if (Math.sqrt(rms / buf.length) < 0.01) return null; // too quiet

  const minLag = Math.floor(sampleRate / maxFreq);
  const maxLag = Math.min(Math.ceil(sampleRate / minFreq), buf.length >> 1);
  const n = buf.length - maxLag - 1; // same window for every lag
  const nsdf = new Float32Array(maxLag + 2);
  for (let lag = minLag; lag <= maxLag + 1; lag++) {
    let acf = 0;
    let energy = 0;
    for (let i = 0; i < n; i++) {
      const a = buf[i];
      const b = buf[i + lag];
      acf += a * b;
      energy += a * a + b * b;
    }
    nsdf[lag] = energy ? (2 * acf) / energy : 0;
  }

  // Peaks between zero crossings; keep the first one close to the best.
  const peaks = [];
  let lag = minLag;
  while (lag <= maxLag && nsdf[lag] > 0) lag++; // skip the lag-0 lobe
  for (; lag <= maxLag; lag++) {
    if (nsdf[lag] > 0 && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] > nsdf[lag + 1]) peaks.push(lag);
  }
  if (!peaks.length) return null;
  const best = Math.max(...peaks.map((p) => nsdf[p]));
  if (best < 0.6) return null; // not a clear periodic sound
  const p = peaks.find((l) => nsdf[l] >= 0.9 * best);

  // Parabolic interpolation for sub-sample precision.
  const [a, b, c] = [nsdf[p - 1], nsdf[p], nsdf[p + 1]];
  const shift = (a - c) / (2 * (a - 2 * b + c)) || 0;
  return sampleRate / (p + shift);
}

/**
 * Listen to the microphone and call `onPitch(freq | null)` about 20 times a second.
 * Must be called from a tap/click (iOS needs a user gesture). Returns `stop()`.
 */
export async function listen(onPitch) {
  // Create and resume the context before any await, while the tap still counts (iOS).
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  ctx.resume();
  setAudioSession('play-and-record');
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
  } catch (err) {
    ctx.close();
    setAudioSession('playback');
    throw err;
  }
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 4096;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const buf = new Float32Array(analyser.fftSize);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(buf);
    onPitch(detectPitch(buf, ctx.sampleRate));
  }, 50);
  return () => {
    clearInterval(timer);
    stream.getTracks().forEach((t) => t.stop());
    ctx.close();
    setAudioSession('playback');
  };
}
