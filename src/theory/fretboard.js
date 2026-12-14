// Guitar fretboard model: where every note sits, and scale positions.
import { ROOTS, transpose, pitchClass, mod12 } from './notes.js';
import { SCALES, referencePentatonic } from './scales.js';

// Standard tuning, low E to high E, as MIDI numbers.
export const TUNING = [
  { name: 'E', midi: 40 },
  { name: 'A', midi: 45 },
  { name: 'D', midi: 50 },
  { name: 'G', midi: 55 },
  { name: 'B', midi: 59 },
  { name: 'E', midi: 64 },
];
export const FRET_COUNT = 15;

/** All the notes of a scale on the neck: [{ string, fret, midi, note, label }]. */
export function scaleNotesOnNeck(rootIndex, scaleId) {
  const root = ROOTS[rootIndex];
  const scale = SCALES[scaleId];
  const byPc = new Map(
    scale.intervals.map((label) => {
      const note = transpose(root, label);
      return [pitchClass(note), { label, note }];
    }),
  );
  const out = [];
  TUNING.forEach((s, string) => {
    for (let fret = 0; fret <= FRET_COUNT; fret++) {
      const midi = s.midi + fret;
      const hit = byPc.get(mod12(midi));
      if (hit) out.push({ string, fret, midi, ...hit });
    }
  });
  return out;
}

/** Notes of any set of spelled notes on the neck (used for chords outside the scale). */
export function notesOnNeck(spelled) {
  const byPc = new Map(spelled.map((s) => [pitchClass(s.note), s]));
  const out = [];
  TUNING.forEach((s, string) => {
    for (let fret = 0; fret <= FRET_COUNT; fret++) {
      const midi = s.midi + fret;
      const hit = byPc.get(mod12(midi));
      if (hit) out.push({ string, fret, midi, ...hit });
    }
  });
  return out;
}

/** Ascending MIDI pitches of the scale between two bounds. */
function scalePitches(pcs, from, to) {
  const out = [];
  for (let m = from; m <= to; m++) if (pcs.has(mod12(m))) out.push(m);
  return out;
}

/**
 * Walk the scale upward across the strings inside a fret window.
 * A note stays on the current string while it fits in the window, or
 * when it would fall below the window on the next string (stretch).
 * This gives the classic "box" shapes (pentatonic boxes, CAGED patterns).
 */
function windowPattern(pcs, lo, hi) {
  const cells = [];
  const first = TUNING[0].midi;
  let pitches = scalePitches(pcs, first + Math.max(lo, 0), TUNING[5].midi + FRET_COUNT);
  let i = 0;
  for (let string = 0; string < 6 && i < pitches.length; string++) {
    const open = TUNING[string].midi;
    const nextOpen = string < 5 ? TUNING[string + 1].midi : null;
    while (i < pitches.length) {
      const p = pitches[i];
      const fret = p - open;
      const fitsHere = fret <= hi;
      const tooLowOnNext = nextOpen !== null && p - nextOpen < lo;
      if (fitsHere || tooLowOnNext) {
        if (fret > FRET_COUNT) return cells;
        cells.push({ string, fret, midi: p });
        i++;
      } else break;
    }
  }
  return cells;
}

/** Strict three-notes-per-string pattern starting on a scale note of the low E. */
function threeNpsPattern(pcs, startMidi) {
  const pitches = scalePitches(pcs, startMidi, startMidi + 48);
  const cells = [];
  let i = 0;
  for (let string = 0; string < 6; string++) {
    for (let k = 0; k < 3; k++, i++) {
      const p = pitches[i];
      const fret = p - TUNING[string].midi;
      if (fret < 0 || fret > FRET_COUNT) continue;
      cells.push({ string, fret, midi: p });
    }
  }
  return cells;
}

/** CAGED name of a position from where its roots sit. */
function cagedName(cells, rootPc) {
  const roots = cells.filter((c) => mod12(c.midi) === rootPc);
  if (!roots.length) return '';
  const lowest = roots.reduce((a, b) => (a.string < b.string ? a : b));
  const onString = cells.filter((c) => c.string === lowest.string);
  const isLastOnString = onString[onString.length - 1].midi === lowest.midi;
  if (lowest.string === 0) return isLastOnString ? 'G' : 'E';
  if (lowest.string === 1) return isLastOnString ? 'C' : 'A';
  if (lowest.string === 2) return 'D';
  return '';
}

/**
 * The positions of a scale.
 * system = 'caged' (5 box positions) or '3nps' (one per scale degree, 7-note scales).
 * Each position: { id, label, minFret, maxFret, cells: Set<"string:fret"> }.
 */
export function scalePositions(rootIndex, scaleId, system = 'caged') {
  const root = ROOTS[rootIndex];
  const scale = SCALES[scaleId];
  const pcs = new Set(scale.intervals.map((l) => pitchClass(transpose(root, l))));
  const rootPc = pitchClass(root);
  const lowE = TUNING[0].midi;
  const positions = [];

  if (system === '3nps' && scale.intervals.length === 7) {
    const starts = scalePitches(pcs, lowE, lowE + 11).sort((a, b) => a - b);
    starts.forEach((start) => {
      const cells = threeNpsPattern(pcs, start);
      positions.push(makePosition(cells, start - lowE));
    });
  } else {
    const pent = referencePentatonic(scale);
    const pentPcs = pent.intervals.map((l) => pitchClass(transpose(root, l)));
    const anchors = pentPcs.map((pc) => mod12(pc - lowE)).sort((a, b) => a - b);
    anchors.forEach((a) => {
      const cells = windowPattern(pcs, a - 1, a + 3);
      positions.push({ ...makePosition(cells, a), caged: cagedName(cells, rootPc) });
      // Same shape one octave higher, when it fits on the 15-fret neck.
      const high = a + 12 <= FRET_COUNT ? windowPattern(pcs, a + 11, a + 15) : [];
      if (high.length && high.length === cells.length) {
        positions[positions.length - 1].cells = new Set([
          ...positions[positions.length - 1].cells,
          ...high.map(key),
        ]);
      }
    });
  }
  positions.sort((a, b) => a.anchor - b.anchor);
  positions.forEach((p, i) => {
    p.id = i;
    p.label = p.caged ? `${i + 1} · forme ${p.caged}` : `${i + 1}`;
  });
  return positions;
}

const key = (c) => `${c.string}:${c.fret}`;

function makePosition(cells, anchor) {
  const frets = cells.map((c) => c.fret);
  return {
    anchor,
    minFret: Math.min(...frets),
    maxFret: Math.max(...frets),
    cells: new Set(cells.map(key)),
  };
}

export const cellKey = key;
