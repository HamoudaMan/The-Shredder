// Plucked-string sound with the Karplus-Strong algorithm (no samples needed).
let ctx = null;

/** iOS mutes web audio when the phone is on silent, unless the page says it plays media (iOS 17+). */
export function setAudioSession(type) {
  if (navigator.audioSession) navigator.audioSession.type = type;
}
setAudioSession('playback');

let master = null;
const cache = new Map();

function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  if (ctx.state !== 'running') ctx.resume(); // also 'interrupted' on iOS, after a call for example
  return ctx;
}

function pluckBuffer(midi) {
  if (cache.has(midi)) return cache.get(midi);
  const ac = audio();
  const sr = ac.sampleRate;
  const freq = 440 * 2 ** ((midi - 69) / 12);
  const duration = 2.2;
  const length = Math.floor(sr * duration);
  const buffer = ac.createBuffer(1, length, sr);
  const data = buffer.getChannelData(0);
  const period = Math.max(2, Math.round(sr / freq));
  const ring = new Float32Array(period);
  // Slightly low-passed noise burst = softer pick attack.
  let prev = 0;
  for (let i = 0; i < period; i++) {
    const n = Math.random() * 2 - 1;
    prev = prev * 0.5 + n * 0.5;
    ring[i] = prev;
  }
  const decay = 0.996 - Math.min(0.004, (midi - 40) * 0.00008);
  let idx = 0;
  for (let i = 0; i < length; i++) {
    const next = (idx + 1) % period;
    const v = ring[idx];
    ring[idx] = decay * 0.5 * (ring[idx] + ring[next]);
    data[i] = v;
    idx = next;
  }
  // Short fade-out to avoid clicks.
  const fade = Math.floor(sr * 0.05);
  for (let i = 0; i < fade; i++) data[length - 1 - i] *= i / fade;
  cache.set(midi, buffer);
  return buffer;
}

/** Play one note. `when` is a delay in seconds. The note is damped after `length` seconds. */
export function playNote(midi, when = 0, gain = 0.8, length = Infinity) {
  const ac = audio();
  const src = ac.createBufferSource();
  src.buffer = pluckBuffer(midi);
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(g).connect(master);
  const t = ac.currentTime + when;
  src.start(t);
  if (length < src.buffer.duration) {
    g.gain.setTargetAtTime(0, t + length, 0.01);
    src.stop(t + length + 0.08);
  }
}

/** Current time of the audio clock, in seconds. */
export const now = () => audio().currentTime;

/** Metronome click. level: 2 = first beat, 1 = other accent, 0 = normal. `when` is a delay in seconds. */
export function click(when = 0, level = 0) {
  const ac = audio();
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'square'; // cuts through on a phone speaker
  osc.frequency.value = [1200, 1500, 2000][level];
  g.gain.setValueAtTime([0.7, 0.9, 1.1][level], t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + 0.06);
}

/** Strum a list of MIDI notes (low to high). */
export function strum(midis, spacing = 0.035) {
  const sorted = [...midis].sort((a, b) => a - b);
  sorted.forEach((m, i) => playNote(m, i * spacing, 0.6));
}

/** One stroke of the right hand, damped after `length` seconds. stroke: 'x', 'X' (accent) or 'm' (muted). */
export function strumStroke(midis, stroke, up, when, length) {
  const strings = [...midis].sort((a, b) => a - b);
  const played = up ? strings.reverse().slice(0, 4) : strings; // an upstroke mostly catches the high strings
  const gain = { x: 0.4, X: 0.65, m: 0.45 }[stroke];
  played.forEach((m, i) => playNote(m, when + i * 0.008, gain, stroke === 'm' ? 0.03 : length));
}

/** Play notes one after another (scales, arpeggios). */
export function sequence(midis, step = 0.18) {
  midis.forEach((m, i) => playNote(m, i * step, 0.7));
}
