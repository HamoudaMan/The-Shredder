// Minimal Standard MIDI File writer (format 0, one track). No library needed.

const PPQ = 480; // ticks per quarter note

/** Variable-length quantity, as used for MIDI delta times. */
function vlq(n) {
  const bytes = [n & 0x7f];
  while ((n >>= 7)) bytes.unshift((n & 0x7f) | 0x80);
  return bytes;
}

const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
// MIDI text is read as plain ASCII by most DAWs: write ♯ ♭ – é as # b - e.
const text = (s) => [...s.replace(/♯/g, '#').replace(/♭/g, 'b').replace(/[–—]/g, '-').normalize('NFD').replace(/[\u0300-\u036f]/g, '')].map((c) => (c.charCodeAt(0) < 128 ? c.charCodeAt(0) : 63));

/**
 * Build a .mid file from chords.
 * chords: [{ name, midis: [..] }], one chord per bar of 4 beats.
 * Returns a Uint8Array.
 */
export function chordsToMidi(chords, { bpm = 90, beatsPerChord = 4, title = 'The Shredder' } = {}) {
  const events = []; // [tick, bytes]
  const name = text(title);
  events.push([0, [0xff, 0x03, ...vlq(name.length), ...name]]);
  events.push([0, [0xff, 0x51, 0x03, ...u32(Math.round(60000000 / bpm)).slice(1)]]); // tempo
  events.push([0, [0xff, 0x58, 0x04, 4, 2, 24, 8]]); // 4/4

  const length = beatsPerChord * PPQ;
  chords.forEach((chord, i) => {
    const start = i * length;
    const label = text(chord.name);
    events.push([start, [0xff, 0x06, ...vlq(label.length), ...label]]); // marker = chord name
    for (const m of chord.midis) {
      events.push([start, [0x90, m, 90]]);
      events.push([start + length - 10, [0x80, m, 0]]);
    }
  });

  // Note-offs before note-ons on the same tick.
  events.sort((a, b) => a[0] - b[0] || (a[1][0] === 0x80 ? -1 : 0) - (b[1][0] === 0x80 ? -1 : 0));
  const track = [];
  let last = 0;
  for (const [tick, bytes] of events) {
    track.push(...vlq(tick - last), ...bytes);
    last = tick;
  }
  track.push(0, 0xff, 0x2f, 0x00); // end of track

  return new Uint8Array([
    ...text('MThd'), ...u32(6), 0, 0, 0, 1, (PPQ >> 8) & 255, PPQ & 255,
    ...text('MTrk'), ...u32(track.length), ...track,
  ]);
}

/** Ask the browser to download a file. */
export function download(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'audio/midi' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
