import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROOTS, transpose, noteName, intervalBetween } from '../src/theory/notes.js';
import { diatonicChords, chordFromType } from '../src/theory/chords.js';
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
