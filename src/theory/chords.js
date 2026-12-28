// Chord formulas (the memo) and diatonic chord building.
import { SCALES } from './scales.js';
import {
  ROOTS,
  parseInterval,
  intervalLabel,
  transpose,
  noteName,
  chordName,
  intervalBetween,
  mod12,
  pitchClass,
} from './notes.js';

// The memo: every chord type with its formula and the "why".
export const CHORD_TYPES = [
  { id: 'maj', symbol: '', name: 'Majeur', group: 'Triades', formula: ['1', '3', '5'], why: 'Tierce majeure (4 demi-tons) + quinte juste : stable, lumineux.' },
  { id: 'm', symbol: 'm', name: 'Mineur', group: 'Triades', formula: ['1', 'b3', '5'], why: 'Seule la tierce change (♭3) : c’est elle qui donne la couleur mineure.' },
  { id: 'dim', symbol: '°', name: 'Diminué', group: 'Triades', formula: ['1', 'b3', 'b5'], why: 'Deux tierces mineures empilées : tendu, il veut se résoudre.' },
  { id: 'aug', symbol: '+', name: 'Augmenté', group: 'Triades', formula: ['1', '3', '#5'], why: 'Deux tierces majeures : suspendu, mystérieux.' },
  { id: 'sus2', symbol: 'sus2', name: 'Sus 2', group: 'Triades', formula: ['1', '2', '5'], why: 'Pas de tierce : ni majeur ni mineur, ouvert et aérien.' },
  { id: 'sus4', symbol: 'sus4', name: 'Sus 4', group: 'Triades', formula: ['1', '4', '5'], why: 'La 4 remplace la tierce et veut redescendre vers la 3.' },
  { id: 'maj7', symbol: 'maj7', name: 'Majeur 7', group: 'Septièmes', formula: ['1', '3', '5', '7'], why: 'Triade majeure + 7 majeure (1 demi-ton sous l’octave) : doux, jazzy, R&B.' },
  { id: 'dom7', symbol: '7', name: 'Dominante 7', group: 'Septièmes', formula: ['1', '3', '5', 'b7'], why: 'Triade majeure + ♭7 : le triton 3–♭7 crée la tension du V et du blues.' },
  { id: 'm7', symbol: 'm7', name: 'Mineur 7', group: 'Septièmes', formula: ['1', 'b3', '5', 'b7'], why: 'Triade mineure + ♭7 : le ii du jazz, le son soul par excellence.' },
  { id: 'm7b5', symbol: 'm7♭5', name: 'Demi-diminué (ø)', group: 'Septièmes', formula: ['1', 'b3', 'b5', 'b7'], why: 'Triade diminuée + ♭7 : le ii des tonalités mineures.' },
  { id: 'dim7', symbol: '°7', name: 'Diminué 7', group: 'Septièmes', formula: ['1', 'b3', 'b5', 'bb7'], why: 'Que des tierces mineures : symétrique, il se répète toutes les 3 cases.' },
  { id: 'mMaj7', symbol: 'm(maj7)', name: 'Mineur maj7', group: 'Septièmes', formula: ['1', 'b3', '5', '7'], why: 'Mineur avec une 7 majeure : le son « film noir ».' },
  { id: '6', symbol: '6', name: 'Sixte', group: 'Septièmes', formula: ['1', '3', '5', '6'], why: 'Triade majeure + 6 : rétro, swing, plus doux qu’un maj7.' },
  { id: 'm6', symbol: 'm6', name: 'Mineur 6', group: 'Septièmes', formula: ['1', 'b3', '5', '6'], why: 'Mineur + 6 majeure : la couleur dorienne en un accord.' },
  { id: 'add9', symbol: 'add9', name: 'Add 9', group: 'Extensions', formula: ['1', '3', '5', '9'], why: 'Triade + 9 sans 7 : pop, brillant.' },
  { id: 'maj9', symbol: 'maj9', name: 'Majeur 9', group: 'Extensions', formula: ['1', '3', '5', '7', '9'], why: 'maj7 + 9 : le son R&B / néo-soul rêveur.' },
  { id: '9', symbol: '9', name: 'Dominante 9', group: 'Extensions', formula: ['1', '3', '5', 'b7', '9'], why: '7 + 9 : funk, soul, blues plus riche.' },
  { id: 'm9', symbol: 'm9', name: 'Mineur 9', group: 'Extensions', formula: ['1', 'b3', '5', 'b7', '9'], why: 'm7 + 9 : velouté, incontournable en R&B.' },
  { id: 'm11', symbol: 'm11', name: 'Mineur 11', group: 'Extensions', formula: ['1', 'b3', '5', 'b7', '9', '11'], why: 'm9 + 11 : ouvert, planant, typique néo-soul.' },
  { id: '13', symbol: '13', name: 'Dominante 13', group: 'Extensions', formula: ['1', '3', '5', 'b7', '9', '13'], why: '9 + 13 : dominante jazz/funk très colorée (la 11 est évitée).' },
  { id: 'maj7#11', symbol: 'maj7♯11', name: 'Maj7 ♯11', group: 'Extensions', formula: ['1', '3', '5', '7', '#11'], why: 'La couleur lydienne : flottante.' },
  { id: '7b9', symbol: '7♭9', name: 'Dominante ♭9', group: 'Altérés', formula: ['1', '3', '5', 'b7', 'b9'], why: 'V7 en mineur : la ♭9 tire fort vers l’accord suivant.' },
  { id: '7#9', symbol: '7♯9', name: 'Dominante ♯9', group: 'Altérés', formula: ['1', '3', '5', 'b7', '#9'], why: 'Tierce majeure et « mineure » en même temps : rock, funk, blues.' },
];

export const CHORD_TYPE_BY_ID = Object.fromEntries(CHORD_TYPES.map((c) => [c.id, c]));

// How many stacked notes per chord level.
export const LEVELS = {
  triad: { name: 'Triades', size: 3 },
  seventh: { name: '7e', size: 4 },
  ninth: { name: '9e', size: 5 },
  eleventh: { name: '11e', size: 6 },
};

// Base 7th-chord qualities keyed by "third,fifth,seventh" semitones.
const SEVENTH_QUALITIES = {
  '4,7,11': { prefix: 'maj', suffix: '', roman: 'maj7' },
  '4,7,10': { prefix: '', suffix: '', roman: '7' },
  '3,7,10': { prefix: 'm', suffix: '', roman: '7' },
  '3,6,10': { prefix: 'm', suffix: '♭5', roman: 'ø7' },
  '3,6,9': { prefix: '°', suffix: '', roman: '°7', noUpgrade: true },
  '3,7,11': { prefix: 'm(maj', suffix: ')', roman: '(maj7)' },
  '4,8,11': { prefix: 'maj', suffix: '♯5', roman: '+maj7' },
  '4,8,10': { prefix: '', suffix: '♯5', roman: '+7' },
  '4,6,10': { prefix: '', suffix: '♭5', roman: '7♭5' },
};

const TRIAD_QUALITIES = {
  '4,7': { symbol: '', roman: '' },
  '3,7': { symbol: 'm', roman: '' },
  '3,6': { symbol: '°', roman: '°' },
  '4,8': { symbol: '+', roman: '+' },
};

const pretty = (l) => l.replace(/b/g, '♭').replace(/#/g, '♯');

/**
 * Name a chord from its interval labels relative to its root.
 * Labels must be "stacked thirds" style: 1, 3rd, 5th, [7th, 9th, 11th, 13th].
 */
export function chordSymbol(labels) {
  const semis = labels.map((l) => parseInterval(l).semis);
  const [, third, fifth, seventh, ...exts] = semis;
  const extLabels = labels.slice(4);

  if (seventh === undefined) {
    const q = TRIAD_QUALITIES[`${third},${fifth}`];
    return q ? q.symbol : labels.slice(1).map(pretty).join(' ');
  }
  const q = SEVENTH_QUALITIES[`${third},${fifth},${seventh % 12}`];
  if (!q) return `(${labels.slice(1).map(pretty).join(' ')})`;

  // Upgrade the number (7 -> 9 -> 11 -> 13) while extensions are natural.
  let number = 7;
  const alts = [];
  extLabels.forEach((l, i) => {
    const natural = !/[b#]/.test(l);
    if (!q.noUpgrade && natural && number === 7 + 2 * i) number += 2;
    else alts.push(pretty(l));
  });
  const base = `${q.prefix}${number}${q.suffix}`;
  return alts.length ? `${base}(${alts.join(',')})` : base;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

/** Roman numeral for a chord built on `degreeLabel` of the key. */
export function romanNumeral(degreeLabel, labels) {
  const { degree, acc } = parseInterval(degreeLabel);
  const accStr = acc < 0 ? '♭'.repeat(-acc) : '♯'.repeat(acc);
  const third = parseInterval(labels[1]).semis;
  let numeral = ROMAN[(degree - 1) % 7];
  if (third === 3) numeral = numeral.toLowerCase();
  const semis = labels.map((l) => parseInterval(l).semis);
  let suffix = '';
  if (labels.length === 3) {
    const q = TRIAD_QUALITIES[`${semis[1]},${semis[2]}`];
    suffix = q ? q.roman : '';
  } else {
    const q = SEVENTH_QUALITIES[`${semis[1]},${semis[2]},${semis[3] % 12}`];
    suffix = q ? q.roman : '7';
    // Show the extension number (ii9, IVmaj9...) when the symbol upgraded it.
    const symbol = chordSymbol(labels);
    const top = /(\d+)/.exec(symbol.replace(/♭5|♯5/, ''));
    if (top && top[1] !== '7') suffix = suffix.replace('7', top[1]);
  }
  return accStr + numeral + suffix;
}

/** Build a chord object from a root note and interval labels. */
export function buildChord(root, labels, extra = {}) {
  const notes = labels.map((label) => ({ label, note: transpose(root, label) }));
  const symbol = extra.symbol ?? chordSymbol(labels);
  return {
    root,
    rootName: noteName(root),
    labels,
    notes,
    name: chordName(root, symbol),
    symbol,
    ...extra,
  };
}

/** Build a chord type (from the memo) on a given root. */
export function chordFromType(root, typeId) {
  const type = CHORD_TYPE_BY_ID[typeId];
  return buildChord(root, type.formula, { symbol: type.symbol, typeId });
}

/** Stack thirds on each degree of a 7-note scale. */
function stackChords(root, intervals, size) {
  const n = intervals.length;
  const notes = intervals.map((l) => transpose(root, l));
  return intervals.map((degreeLabel, i) => {
    const chordRoot = notes[i];
    const labels = [];
    for (let k = 0; k < size; k++) {
      const idx = i + 2 * k;
      const target = notes[idx % n];
      const degree = 2 * k + 1;
      const semis =
        mod12(pitchClass(target) - pitchClass(chordRoot)) + (degree > 7 ? 12 : 0);
      labels.push(k === 0 ? '1' : intervalLabel(degree, semis));
    }
    return buildChord(chordRoot, labels, {
      degreeLabel,
      roman: romanNumeral(degreeLabel, labels),
    });
  });
}

/** The chords that belong to a scale, at a given level (triad, seventh...). */
export function diatonicChords(rootIndex, scaleId, levelId) {
  const scale = SCALES[scaleId];
  const root = ROOTS[rootIndex];
  const size = LEVELS[levelId].size;
  const src = scale.chords;
  if (src === 'stack') return stackChords(root, scale.intervals, size);
  if (src.parent) {
    // Keep only chords whose root is in the pentatonic.
    const parent = SCALES[src.parent];
    return stackChords(root, parent.intervals, size).filter((c) =>
      scale.intervals.includes(c.degreeLabel),
    );
  }
  // Explicit list (blues): always dominant chords, extended with the level.
  const domByLevel = { triad: ['1', '3', '5', 'b7'], seventh: ['1', '3', '5', 'b7'], ninth: ['1', '3', '5', 'b7', '9'], eleventh: ['1', '3', '5', 'b7', '9', '13'] };
  return src.list.map(([degreeLabel]) => {
    const chordRoot = transpose(root, degreeLabel);
    const labels = domByLevel[levelId];
    const symbol = levelId === 'eleventh' ? '13' : chordSymbol(labels);
    return buildChord(chordRoot, labels, {
      degreeLabel,
      symbol,
      roman: ROMAN[parseInterval(degreeLabel).degree - 1] + (levelId === 'eleventh' ? '13' : levelId === 'ninth' ? '9' : '7'),
    });
  });
}

/** Interval of a chord tone relative to the key root (for display). */
export function relativeToKey(keyRoot, note) {
  return intervalBetween(keyRoot, note);
}
