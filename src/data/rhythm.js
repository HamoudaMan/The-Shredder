// Time signatures and strumming patterns.

// Accented clicks of each time signature: 7/8 is felt 2 + 2 + 3.
export const METERS = {
  '2/4': [0],
  '3/4': [0],
  '4/4': [0],
  '5/4': [0, 3],
  '6/8': [0, 3],
  '7/8': [0, 2, 4],
  '12/8': [0, 3, 6, 9],
};
export const beatsPerBar = (meter) => parseInt(meter);

// One character per step, one bar long:
//   x = strum, X = accented strum, m = muted strum, . = the hand moves without touching the strings.
export const STROKES = '.xXm';

export const STRUMS = [
  { id: 'quarters', name: 'Un coup par temps', meter: '4/4', perBeat: 1, pattern: 'xXxX' },
  { id: 'eighths', name: 'Croches, accents sur 2 et 4', meter: '4/4', perBeat: 2, pattern: 'xxXxxxXx' },
  { id: 'folk', name: 'Folk / pop', meter: '4/4', perBeat: 2, pattern: 'X.xx.xxx' },
  { id: 'offbeat', name: 'Contretemps', meter: '4/4', perBeat: 2, pattern: '.x.x.x.x' },
  { id: 'rnb', name: 'R&B en doubles croches', meter: '4/4', perBeat: 4, pattern: 'X..x.xm.x..x.xm.' },
  { id: 'funk', name: 'Funk étouffé', meter: '4/4', perBeat: 4, pattern: 'XmmxmmXmXmmxmmXm' },
  { id: 'waltz', name: 'Valse', meter: '3/4', perBeat: 2, pattern: 'X.xxxx' },
  { id: 'ballad', name: 'Ballade en 6/8', meter: '6/8', perBeat: 1, pattern: 'X.xxxx' },
];

/**
 * The hand never stops: down, up, down, up... So the direction only depends on the step.
 * In x/8 with one step per click it alternates over the bar, otherwise it restarts down on each beat.
 */
export function isUp(step, { meter, perBeat }) {
  return (perBeat === 1 ? meter.endsWith('/8') && step % 2 === 1 : (step % perBeat) % 2 === 1);
}

/** How to count a step out loud: "1 et 2 et". */
export function countLabel(step, perBeat) {
  const sub = step % perBeat;
  if (sub === 0) return String(Math.floor(step / perBeat) + 1);
  return sub * 2 === perBeat ? 'et' : '·';
}

/** The same pattern in another meter or subdivision, keeping the strokes that still fall on a step. */
export function resizeStrum(strum, { meter = strum.meter, perBeat = strum.perBeat }) {
  const pattern = Array.from({ length: beatsPerBar(meter) * perBeat }, (_, i) => {
    const old = (i / perBeat) * strum.perBeat;
    return (Number.isInteger(old) && strum.pattern[old]) || '.';
  }).join('');
  return { ...strum, meter, perBeat, pattern };
}
