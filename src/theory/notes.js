// Notes, spelling and intervals.
// Pitch classes are 0..11 (C = 0). Spelled notes keep a letter + accidental
// so that every scale is written correctly (Gb in C blues, not F#).

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LETTER_PC = [0, 2, 4, 5, 7, 9, 11];

// Semitones of each degree in the major scale (1..7), used as the "natural" reference.
const MAJOR_DEGREE_SEMIS = [0, 2, 4, 5, 7, 9, 11];

// The 12 keys offered in the UI, with their usual spelling.
export const ROOTS = [
  { name: 'C', letter: 0, acc: 0 },
  { name: 'D♭', letter: 1, acc: -1 },
  { name: 'D', letter: 1, acc: 0 },
  { name: 'E♭', letter: 2, acc: -1 },
  { name: 'E', letter: 2, acc: 0 },
  { name: 'F', letter: 3, acc: 0 },
  { name: 'F♯', letter: 3, acc: 1 },
  { name: 'G', letter: 4, acc: 0 },
  { name: 'A♭', letter: 5, acc: -1 },
  { name: 'A', letter: 5, acc: 0 },
  { name: 'B♭', letter: 6, acc: -1 },
  { name: 'B', letter: 6, acc: 0 },
];

export const mod12 = (n) => ((n % 12) + 12) % 12;

export function pitchClass(note) {
  return mod12(LETTER_PC[note.letter] + note.acc);
}

export function accidentalSymbol(acc) {
  if (acc === 0) return '';
  if (acc === 1) return '♯';
  if (acc === -1) return '♭';
  if (acc === 2) return '𝄪';
  if (acc === -2) return '𝄫';
  return acc > 0 ? '♯'.repeat(acc) : '♭'.repeat(-acc);
}

const LETTER_NAMES = { en: LETTERS, fr: ['Do', 'Ré', 'Mi', 'Fa', 'Sol', 'La', 'Si'] };
let language = 'en';

/** Write note and chord names in 'en' (C D E) or 'fr' (Do Ré Mi), everywhere in the app. */
export function setNoteLanguage(lang) {
  language = lang;
}

export function noteName(note) {
  return LETTER_NAMES[language][note.letter] + accidentalSymbol(note.acc);
}

/** "Cm7", or "Do m7": the space avoids reading "Dom7" as a dominant. */
export function chordName(root, symbol) {
  return noteName(root) + (language === 'fr' && symbol ? ' ' : '') + symbol;
}

/**
 * Parse an interval label such as "1", "b3", "#4", "bb7", "9", "#11".
 * Returns { degree, semis } where degree is the number (1..13).
 */
export function parseInterval(label) {
  const m = /^([b#]*)(\d+)$/.exec(label);
  if (!m) throw new Error(`Bad interval: ${label}`);
  const acc = [...m[1]].reduce((a, c) => a + (c === '#' ? 1 : -1), 0);
  const degree = Number(m[2]);
  const octave = Math.floor((degree - 1) / 7);
  const semis = MAJOR_DEGREE_SEMIS[(degree - 1) % 7] + 12 * octave + acc;
  return { degree, semis, acc };
}

/** Build an interval label from a degree number and semitones. */
export function intervalLabel(degree, semis) {
  const octave = Math.floor((degree - 1) / 7);
  const nat = MAJOR_DEGREE_SEMIS[(degree - 1) % 7] + 12 * octave;
  let acc = semis - nat;
  // Fold to the nearest octave for safety.
  while (acc > 6) acc -= 12;
  while (acc < -6) acc += 12;
  const prefix = acc > 0 ? '#'.repeat(acc) : 'b'.repeat(-acc);
  return prefix + degree;
}

/** Pretty version of an interval label: "b3" -> "♭3". */
export function prettyInterval(label) {
  return label.replace(/bb/g, '𝄫').replace(/b/g, '♭').replace(/#/g, '♯');
}

/** Spell the note found at `label` above `root` (root is a spelled note). */
export function transpose(root, label) {
  const { degree, semis } = parseInterval(label);
  const letter = (root.letter + degree - 1) % 7;
  const targetPc = mod12(pitchClass(root) + semis);
  let acc = mod12(targetPc - LETTER_PC[letter]);
  if (acc > 6) acc -= 12;
  return { letter, acc };
}

/**
 * Interval between two spelled notes, as a label ("b3", "#4"...).
 * Uses letter distance for the degree so spelling stays meaningful.
 */
export function intervalBetween(from, to) {
  const degree = mod7(to.letter - from.letter) + 1;
  const semis = mod12(pitchClass(to) - pitchClass(from));
  return intervalLabel(degree, semis);
}

const mod7 = (n) => ((n % 7) + 7) % 7;

/** Function of an interval label: root, third, fifth, seventh or extension. */
export function intervalFunction(label) {
  const { degree } = parseInterval(label);
  const d = ((degree - 1) % 7) + 1;
  if (d === 1) return 'root';
  if (d === 3) return 'third';
  if (d === 5) return 'fifth';
  if (d === 7) return 'seventh';
  return 'ext';
}

/** Degree number only, without accidental ("b3" -> "3"). */
export function degreeNumber(label) {
  return String(parseInterval(label).degree);
}

/** Map 2/4/6 to their compound names 9/11/13 (used for tensions over a chord). */
export function asTension(label) {
  const { degree } = parseInterval(label);
  if (degree === 2 || degree === 4 || degree === 6) {
    return label.replace(/\d+$/, String(degree + 7));
  }
  return label;
}
