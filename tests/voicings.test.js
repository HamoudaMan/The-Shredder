import { test } from 'node:test';
import assert from 'node:assert/strict';
import { diatonicChords } from '../src/theory/chords.js';
import { findVoicings } from '../src/theory/voicings.js';

const shape = (v) => v.notes.map((n) => (n.muted ? 'x' : n.fret)).join(' ');
const fingers = (v) => v.notes.map((n) => (n.muted ? 'x' : n.finger)).join(' ');

test('every diatonic chord of C major has a voicing at each level', () => {
  for (const level of ['triad', 'seventh', 'ninth']) {
    for (const c of diatonicChords(0, 'major', level)) {
      assert.ok(findVoicings(c, null).length > 0, `${c.name} has no voicing`);
    }
  }
});

test('voicings only contain chord tones and start on the root', () => {
  for (const c of diatonicChords(0, 'major', 'seventh')) {
    for (const v of findVoicings(c, 'jazz')) {
      assert.equal(v.played[0].label, '1');
      assert.ok(v.played.every((n) => c.labels.includes(n.label)));
    }
  }
});

test('open E major gets open-string fingering', () => {
  const E = diatonicChords(4, 'major', 'triad')[0];
  const v = findVoicings(E, 'pop', 1)[0];
  assert.equal(shape(v), '0 2 2 1 0 0');
  assert.equal(fingers(v), '0 2 3 1 0 0');
});

test('jazz style prefers shell voicings (no fifth)', () => {
  const Dm7 = diatonicChords(0, 'major', 'seventh')[1];
  const v = findVoicings(Dm7, 'jazz')[0];
  assert.deepEqual(v.played.map((n) => n.label).sort(), ['1', 'b3', 'b7']);
});
