import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chordsToMidi } from '../src/export/midi.js';

test('writes a valid single-track MIDI file', () => {
  const bytes = chordsToMidi([
    { name: 'C', midis: [48, 52, 55] },
    { name: 'G', midis: [43, 47, 50] },
  ]);
  const ascii = (i) => String.fromCharCode(...bytes.slice(i, i + 4));
  assert.equal(ascii(0), 'MThd');
  assert.equal(ascii(14), 'MTrk');
  const trackLength = (bytes[18] << 24) | (bytes[19] << 16) | (bytes[20] << 8) | bytes[21];
  assert.equal(trackLength, bytes.length - 22);
  assert.deepEqual([...bytes.slice(-4)], [0x00, 0xff, 0x2f, 0x00]);
  const noteOns = bytes.filter((b, i) => b === 0x90 && bytes[i + 2] === 90).length;
  assert.equal(noteOns, 6);
});
