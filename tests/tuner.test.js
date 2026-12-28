import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectPitch } from '../src/audio/pitch.js';
import { TUNINGS, noteToMidi, midiToFreq, centsOff, nearestString } from '../src/theory/tunings.js';

const SR = 48000;
// A guitar-like tone: fundamental + strong harmonics.
function tone(freq, n = 4096) {
  const buf = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    buf[i] = 0.3 * Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(4 * Math.PI * freq * t) + 0.15 * Math.sin(6 * Math.PI * freq * t);
  }
  return buf;
}

test('note names to MIDI', () => {
  assert.equal(noteToMidi('E2'), 40);
  assert.equal(noteToMidi('A4'), 69);
  assert.equal(noteToMidi('Eb2'), 39);
  assert.equal(noteToMidi('F#3'), 54);
});

test('every tuning has 6 strings from low to high', () => {
  for (const t of TUNINGS) {
    const midis = t.notes.map(noteToMidi);
    assert.equal(midis.length, 6, t.id);
    assert.ok(midis.every((m, i) => i === 0 || m > midis[i - 1]), t.id);
  }
});

test('detects every open string within 2 cents', () => {
  for (const t of TUNINGS) {
    for (const n of t.notes) {
      const midi = noteToMidi(n);
      const f = detectPitch(tone(midiToFreq(midi)), SR);
      assert.ok(Math.abs(centsOff(f, midi)) < 2, `${t.id} ${n}: ${f}`);
    }
  }
});

test('silence and noise give no pitch', () => {
  assert.equal(detectPitch(new Float32Array(4096), SR), null);
  const noise = Float32Array.from({ length: 4096 }, () => Math.random() - 0.5);
  assert.equal(detectPitch(noise, SR), null);
});

test('finds the string to tune, even far off', () => {
  const dropD = TUNINGS.find((t) => t.id === 'dropD');
  // Low string still on E: it must be read as the D string, 200 cents sharp.
  const r = nearestString(midiToFreq(40), dropD);
  assert.equal(r.string, 0);
  assert.equal(Math.round(r.cents), 200);
  assert.equal(nearestString(midiToFreq(45) * 0.99, TUNINGS[0]).string, 1);
});
