// Playable chord shapes with fingerings, and how to pick one for a chord.
import { TUNING, FRET_COUNT } from './fretboard.js';
import { pitchClass, mod12, intervalFunction, parseInterval } from './notes.js';

// Movable shapes, written low E -> high E in one concrete key.
// frets: fret numbers or x (muted). fingers: T = thumb, 1 index, 2 middle, 3 ring, 4 pinky.
// The lowest played string is always the root. tags = styles that like this shape.
const SHAPES = [
  // Triads
  { frets: '3 5 5 4 3 3', fingers: '1 3 4 2 1 1', tags: 'pop rock' },
  { frets: 'x 3 5 5 5 3', fingers: 'x 1 2 3 4 1', tags: 'pop rock' },
  { frets: 'x x 7 9 10 9', fingers: 'x x 1 2 4 3', tags: 'pop' },
  { frets: '5 7 7 5 5 5', fingers: '1 3 4 1 1 1', tags: 'pop rock' },
  { frets: 'x 5 7 7 6 5', fingers: 'x 1 3 4 2 1', tags: 'pop rock' },
  { frets: 'x x 7 9 10 8', fingers: 'x x 1 3 4 2', tags: 'pop' },
  { frets: 'x 3 4 5 4 x', fingers: 'x 1 2 4 3 x', tags: '' },
  { frets: 'x 3 2 1 1 x', fingers: 'x 3 2 1 1 x', tags: '' },
  { frets: 'x 3 5 5 3 3', fingers: 'x 1 3 4 1 1', tags: 'pop' },
  { frets: 'x 3 5 5 6 3', fingers: 'x 1 2 3 4 1', tags: 'pop' },
  { frets: '3 5 5 5 3 3', fingers: '1 2 3 4 1 1', tags: 'pop' },
  // Power chords (1 5 1): rock only
  { frets: '3 5 5 x x x', fingers: '1 3 4 x x x', tags: 'rock', power: true },
  { frets: 'x 3 5 5 x x', fingers: 'x 1 3 4 x x', tags: 'rock', power: true },
  // Major 7
  { frets: '8 x 9 9 x x', fingers: '2 x 3 4 x x', tags: 'jazz' },
  { frets: 'x 3 x 4 5 x', fingers: 'x 2 x 3 4 x', tags: 'jazz' },
  { frets: '8 x 9 9 8 x', fingers: '2 x 3 4 1 x', tags: 'jazz' },
  { frets: 'x 3 5 4 5 3', fingers: 'x 1 3 2 4 1', tags: 'pop rnb' },
  { frets: 'x x 10 12 12 12', fingers: 'x x 1 3 3 3', tags: 'pop rnb' },
  // Dominant 7
  { frets: '8 x 8 9 x x', fingers: '2 x 1 3 x x', tags: 'jazz' },
  { frets: 'x 3 x 3 5 x', fingers: 'x 2 x 3 4 x', tags: 'jazz' },
  { frets: '8 10 8 9 8 8', fingers: '1 3 1 2 1 1', tags: 'pop blues' },
  { frets: 'x 3 5 3 5 3', fingers: 'x 1 3 1 4 1', tags: 'pop blues' },
  { frets: '8 x 8 9 8 x', fingers: '2 x 3 4 1 x', tags: 'jazz blues' },
  // Minor 7
  { frets: '8 x 8 8 x x', fingers: '2 x 3 4 x x', tags: 'jazz' },
  { frets: 'x 3 x 3 4 x', fingers: 'x 2 x 3 4 x', tags: 'jazz' },
  { frets: '8 10 8 8 8 8', fingers: '1 3 1 1 1 1', tags: 'pop rnb' },
  { frets: 'x 3 5 3 4 3', fingers: 'x 1 3 1 2 1', tags: 'pop rnb' },
  // Half-diminished, diminished 7, minor-major 7
  { frets: '8 x 8 8 7 x', fingers: '2 x 3 4 1 x', tags: 'jazz' },
  { frets: 'x 3 4 3 4 x', fingers: 'x 1 3 2 4 x', tags: 'jazz' },
  { frets: 'x 3 4 2 4 x', fingers: 'x 2 3 1 4 x', tags: 'jazz' },
  { frets: '8 x 7 8 7 x', fingers: '2 x 1 3 1 x', tags: 'jazz' },
  { frets: 'x 3 5 4 4 3', fingers: 'x 1 4 2 3 1', tags: 'jazz' },
  // Sixths
  { frets: '8 x 7 9 8 x', fingers: '2 x 1 4 3 x', tags: 'jazz' },
  { frets: '8 x 7 8 8 x', fingers: '2 x 1 3 4 x', tags: 'jazz' },
  { frets: 'x 3 1 2 1 x', fingers: 'x 3 1 2 1 x', tags: 'jazz' },
  // Ninths, elevenths, thirteenths, altered
  { frets: 'x 3 2 4 3 x', fingers: 'x 2 1 4 3 x', tags: 'rnb jazz' },
  { frets: '8 x 9 7 8 x', fingers: '2 x 4 1 3 x', tags: 'rnb jazz' },
  { frets: 'x 3 2 3 3 3', fingers: 'x 2 1 3 3 3', tags: 'rnb blues jazz' },
  { frets: '8 x 8 9 8 10', fingers: 'T x 1 2 1 3', tags: 'rnb blues' },
  { frets: 'x 3 1 3 3 x', fingers: 'x 2 1 3 4 x', tags: 'rnb jazz' },
  { frets: '8 x 8 8 8 10', fingers: 'T x 1 1 1 3', tags: 'rnb' },
  { frets: 'x 3 3 3 4 3', fingers: 'x 1 1 1 2 1', tags: 'rnb' },
  { frets: '8 x 8 9 10 x', fingers: 'T x 1 2 3 x', tags: 'jazz blues rnb' },
  { frets: 'x 3 2 x 3 3', fingers: 'x 2 1 x 3 4', tags: 'pop rnb' },
  { frets: 'x 3 2 3 4 x', fingers: 'x 2 1 3 4 x', tags: 'blues rock' },
  { frets: 'x 3 2 3 2 x', fingers: 'x 2 1 3 1 x', tags: 'jazz' },
].map((s) => {
  const frets = s.frets.split(' ').map((f) => (f === 'x' ? null : Number(f)));
  const fingers = s.fingers.split(' ');
  const rootString = frets.findIndex((f) => f !== null);
  const rootMidi = TUNING[rootString].midi + frets[rootString];
  // Semitones of each played note above the root (mod 12).
  const semis = frets.map((f, i) => (f === null ? null : mod12(TUNING[i].midi + f - rootMidi)));
  return { ...s, frets, fingers, rootString, semis, tags: s.tags.split(' ') };
});

/** Which chord tones a shape must contain to count as this chord. */
function requiredSemis(chord) {
  const fns = chord.labels.map(intervalFunction);
  const semis = chord.labels.map((l) => mod12(parseInterval(l).semis));
  const need = semis.filter((_, i) => ['root', 'third', 'seventh'].includes(fns[i]));
  if (!fns.includes('third')) need.push(...semis.slice(1, 2)); // sus2 / sus4
  if (!fns.includes('seventh') && semis.length >= 4) need.push(semis[3]); // 6, add9
  return need;
}

/**
 * All playable voicings of a chord, best first.
 * style: a style tag ('pop', 'jazz'...) or null. target: fret to stay close to.
 */
export function findVoicings(chord, style = null, target = 5) {
  const chordSemis = new Set(chord.labels.map((l) => mod12(parseInterval(l).semis)));
  const labelBySemi = new Map(chord.labels.map((l) => [mod12(parseInterval(l).semis), l]));
  const need = requiredSemis(chord);
  const rootPc = pitchClass(chord.root);
  const out = [];

  for (const shape of SHAPES) {
    if (shape.power && style !== 'rock') continue;
    const played = shape.semis.filter((s) => s !== null);
    if (!played.every((s) => chordSemis.has(s))) continue;
    const required = shape.power ? [0] : need;
    if (!required.every((s) => played.includes(s))) continue;

    const base = mod12(rootPc - TUNING[shape.rootString].midi) - shape.frets[shape.rootString];
    for (const shift of [base - 12, base, base + 12]) {
      const frets = shape.frets.map((f) => (f === null ? null : f + shift));
      const played = frets.filter((f) => f !== null);
      if (Math.min(...played) < 0 || Math.max(...played) > FRET_COUNT) continue;
      out.push(makeVoicing(shape, frets, labelBySemi, chord.labels, style, target));
    }
  }
  return out.sort((a, b) => b.score - a.score);
}

function makeVoicing(shape, frets, labelBySemi, labels, style, target) {
  // At fret 0 the index barre becomes open strings: the other fingers move down one.
  const min = Math.min(...frets.filter((f) => f !== null));
  const openBarre = min === 0 && frets.every((f, i) => f !== 0 || shape.fingers[i] === '1');
  const notes = frets.map((fret, string) => {
    if (fret === null) return { string, muted: true };
    let finger = shape.fingers[string];
    if (fret === 0) finger = '0';
    else if (openBarre && finger !== 'T') finger = String(Number(finger) - 1);
    const midi = TUNING[string].midi + fret;
    return { string, fret, midi, finger, label: labelBySemi.get(mod12(midi - (TUNING[shape.rootString].midi + frets[shape.rootString]))) };
  });
  const played = notes.filter((n) => !n.muted);
  const avg = played.reduce((a, n) => a + n.fret, 0) / played.length;
  const covered = new Set(played.map((n) => n.label));
  // Favour shapes that keep the chord's colour note (its highest extension).
  const score =
    (covered.size / labels.length) * 40 +
    (covered.has(labels[labels.length - 1]) ? 10 : 0) +
    (style && shape.tags.includes(style) ? 25 : 0) -
    Math.abs(avg - target) * 2;
  return { notes, played, avgFret: avg, score };
}
