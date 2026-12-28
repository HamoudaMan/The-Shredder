import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOTS, setNoteLanguage, transpose, noteName, intervalBetween } from '../src/theory/notes.js';
import { diatonicChords, chordFromType } from '../src/theory/chords.js';
import { SCALE_ORDER } from '../src/theory/scales.js';
import { scalePositions } from '../src/theory/fretboard.js';

const C = ROOTS[0];
const names = (chords) => chords.map((c) => c.name);

test('spells notes with the right letter', () => {
  assert.equal(noteName(transpose(C, 'b5')), 'G♭');
  assert.equal(noteName(transpose(ROOTS[6], '7')), 'E♯'); // F# major 7th
  assert.equal(intervalBetween(C, transpose(C, 'b3')), 'b3');
});

test('C major diatonic chords', () => {
  assert.deepEqual(names(diatonicChords(0, 'major', 'triad')), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°']);
  assert.deepEqual(names(diatonicChords(0, 'major', 'seventh')), ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7♭5']);
  assert.deepEqual(names(diatonicChords(0, 'major', 'ninth')).slice(0, 2), ['Cmaj9', 'Dm9']);
});

test('roman numerals', () => {
  const romans = diatonicChords(9, 'aeolian', 'seventh').map((c) => c.roman);
  assert.deepEqual(romans, ['i7', 'iiø7', '♭IIImaj7', 'iv7', 'v7', '♭VImaj7', '♭VII7']);
});

test('harmonic minor has a V7', () => {
  assert.equal(diatonicChords(9, 'harmonicMinor', 'seventh')[4].name, 'E7');
});

test('blues gives dominant chords', () => {
  assert.deepEqual(names(diatonicChords(9, 'blues', 'seventh')), ['A7', 'D7', 'E7']);
});

test('chord from the memo', () => {
  const c = chordFromType(ROOTS[2], 'm7');
  assert.equal(c.name, 'Dm7');
  assert.deepEqual(c.notes.map((n) => noteName(n.note)), ['D', 'F', 'A', 'C']);
});

test('positions: 5 boxes, 7 three-notes-per-string', () => {
  assert.equal(scalePositions(9, 'minorPentatonic', 'caged').length, 5);
  assert.equal(scalePositions(7, 'major', 'caged').length, 5);
  assert.equal(scalePositions(7, 'major', '3nps').length, 7);
  // A minor pentatonic box at fret 5: two notes per string, 12 notes.
  const box = scalePositions(9, 'minorPentatonic', 'caged').find((p) => p.anchor === 5);
  assert.equal(box.cells.size, 12);
  assert.ok(box.cells.has('0:5') && box.cells.has('0:8') && box.cells.has('4:5') && box.cells.has('4:8'));
});

test('shape numbers: C major, shape 1 on the low E string, shape 4 on the A string', () => {
  const frets = (p) => [0, 1, 2, 3, 4, 5].map((s) => p.path.filter((c) => c.string === s).map((c) => c.fret));
  const shapes = scalePositions(0, 'major');
  assert.deepEqual(frets(shapes[0]), [[7, 8, 10], [7, 8, 10], [7, 9, 10], [7, 9, 10], [8, 10], [7, 8, 10]]);
  assert.deepEqual(frets(shapes[3]), [[3, 5], [2, 3, 5], [2, 3, 5], [2, 4, 5], [3, 5, 6], [3, 5]]);
});

test('every scale has shapes 1 to 5 in every key, with ascending notes on the neck', () => {
  for (const scale of SCALE_ORDER) {
    for (let root = 0; root < ROOTS.length; root++) {
      const shapes = scalePositions(root, scale);
      assert.deepEqual(shapes.map((p) => p.caged), ['E', 'D', 'C', 'A', 'G'], `${scale} ${root}`);
      for (const p of shapes) {
        assert.ok(p.minFret >= 0 && p.maxFret <= 15);
        assert.ok(p.path.every((c, i) => i === 0 || c.midi > p.path[i - 1].midi));
      }
    }
  }
});

test('French note and chord names', () => {
  setNoteLanguage('fr');
  try {
    assert.equal(noteName(transpose(C, 'b3')), 'Mi♭');
    assert.deepEqual(names(diatonicChords(0, 'major', 'triad')), ['Do', 'Ré m', 'Mi m', 'Fa', 'Sol', 'La m', 'Si °']);
    assert.equal(chordFromType(C, 'm7').name, 'Do m7');
  } finally {
    setNoteLanguage('en');
  }
});
