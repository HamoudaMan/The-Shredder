import { test } from 'node:test';
import assert from 'node:assert/strict';
import { METERS, STRUMS, STROKES, beatsPerBar, isUp, countLabel, resizeStrum } from '../src/data/rhythm.js';

test('every strumming pattern fills exactly one bar', () => {
  for (const s of STRUMS) {
    assert.ok(METERS[s.meter], s.id);
    assert.equal(s.pattern.length, beatsPerBar(s.meter) * s.perBeat, s.id);
    assert.ok([...s.pattern].every((c) => STROKES.includes(c)), s.id);
  }
});

test('down on the beat, up in between', () => {
  const arrows = (r) => Array.from({ length: beatsPerBar(r.meter) * r.perBeat }, (_, i) => (isUp(i, r) ? 'U' : 'D')).join('');
  assert.equal(arrows({ meter: '4/4', perBeat: 1 }), 'DDDD');
  assert.equal(arrows({ meter: '4/4', perBeat: 2 }), 'DUDUDUDU');
  assert.equal(arrows({ meter: '2/4', perBeat: 3 }), 'DUDDUD');
  assert.equal(arrows({ meter: '6/8', perBeat: 1 }), 'DUDUDU');
});

test('counting', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => countLabel(i, 2)), ['1', 'et', '2', 'et']);
  assert.deepEqual([4, 5, 6, 7].map((i) => countLabel(i, 4)), ['2', '·', 'et', '·']);
});

test('resizing keeps the strokes that still exist', () => {
  const folk = STRUMS.find((s) => s.id === 'folk');
  assert.equal(resizeStrum(folk, { perBeat: 4 }).pattern, 'X...x.x...x.x.x.');
  assert.equal(resizeStrum(folk, { meter: '3/4' }).pattern, 'X.xx.x');
  assert.equal(resizeStrum(resizeStrum(folk, { perBeat: 4 }), { perBeat: 2 }).pattern, folk.pattern);
});
