// Guitar tunings, low string to high string, and the maths to compare a pitch to them.

import { LETTERS, noteName } from './notes.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "E2", "Eb2", "F#3" -> MIDI number (A4 = 69). */
export function noteToMidi(name) {
  const m = /^([A-G])([b#]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`Bad note: ${name}`);
  return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (Number(m[3]) + 1);
}

/** "Eb2" -> "E♭" or "Mi♭" (no octave), for display. */
export const prettyNote = (name) => noteName({ letter: LETTERS.indexOf(name[0]), acc: { '#': 1, b: -1 }[name[1]] || 0 });

export const midiToFreq = (midi, a4 = 440) => a4 * 2 ** ((midi - 69) / 12);

/** Distance from `freq` to `midi` in cents (100 cents = 1 half step). */
export const centsOff = (freq, midi, a4 = 440) => 1200 * Math.log2(freq / midiToFreq(midi, a4));

export const TUNINGS = [
  { id: 'standard', name: 'Standard', notes: ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'], tip: 'L’accordage de base : toutes les formes du manche sont pensées pour lui.' },
  { id: 'halfDown', name: '½ ton plus bas', notes: ['Eb2', 'Ab2', 'Db3', 'Gb3', 'Bb3', 'Eb4'], tip: 'Tout descend d’un demi-ton : mêmes formes, son plus gras, cordes plus souples (Hendrix, SRV, Nirvana).' },
  { id: 'wholeDown', name: '1 ton plus bas', notes: ['D2', 'G2', 'C3', 'F3', 'A3', 'D4'], tip: 'Tout descend d’un ton (« D standard ») : idéal pour les voix graves et le son sombre.' },
  { id: 'dropD', name: 'Drop D', notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'E4'], tip: 'Seul le Mi grave descend en Ré : un power chord se joue avec un seul doigt sur les 3 cordes graves.' },
  { id: 'doubleDropD', name: 'Double Drop D', notes: ['D2', 'A2', 'D3', 'G3', 'B3', 'D4'], tip: 'Les deux Mi descendent en Ré : basse et aigu en Ré qui résonnent ensemble (Neil Young).' },
  { id: 'dropC', name: 'Drop C', notes: ['C2', 'G2', 'C3', 'F3', 'A3', 'D4'], tip: 'Drop D un ton plus bas : très grave, pour le rock lourd.' },
  { id: 'dadgad', name: 'DADGAD', notes: ['D2', 'A2', 'D3', 'G3', 'A3', 'D4'], tip: 'Ni majeur ni mineur (Dsus4) : un bourdon ouvert, parfait pour l’ambient et le folk.' },
  { id: 'openD', name: 'Open D', notes: ['D2', 'A2', 'D3', 'F#3', 'A3', 'D4'], tip: 'À vide = accord de Ré majeur. Un barré à une case donne l’accord majeur : génial au bottleneck.' },
  { id: 'openDm', name: 'Open D mineur', notes: ['D2', 'A2', 'D3', 'F3', 'A3', 'D4'], tip: 'Comme Open D mais avec la tierce mineure (Fa) : sonorité sombre et planante.' },
  { id: 'openG', name: 'Open G', notes: ['D2', 'G2', 'D3', 'G3', 'B3', 'D4'], tip: 'À vide = accord de Sol majeur (Keith Richards, souvent sans la corde grave). Le barré donne l’accord majeur.' },
  { id: 'openE', name: 'Open E', notes: ['E2', 'B2', 'E3', 'G#3', 'B3', 'E4'], tip: 'À vide = Mi majeur. Tend fort les cordes : préfère Open D un ton plus bas si tu hésites.' },
  { id: 'openC', name: 'Open C', notes: ['C2', 'G2', 'C3', 'G3', 'C4', 'E4'], tip: 'À vide = Do majeur, très grave et ample : idéal pour des nappes ambient.' },
];

/** The string of `tuning` closest to `freq`: { string, cents }. */
export function nearestString(freq, tuning, a4 = 440) {
  let best = null;
  tuning.notes.forEach((n, string) => {
    const cents = centsOff(freq, noteToMidi(n), a4);
    if (!best || Math.abs(cents) < Math.abs(best.cents)) best = { string, cents };
  });
  return best;
}
