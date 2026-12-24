// Scale catalogue. Each scale is a list of interval labels from its root.
// `chords` says how the diatonic chords are found:
//   - 'stack'  : stack thirds inside the scale (7-note scales)
//   - { parent }: use the chords of a parent 7-note scale (pentatonics)
//   - { list } : explicit chords (blues: I7 IV7 V7)

export const SCALES = {
  major: {
    name: 'Majeure',
    family: 'Modes majeurs',
    intervals: ['1', '2', '3', '4', '5', '6', '7'],
    chords: 'stack',
    why: 'Aussi appelée mode ionien. La référence : tous les autres modes se décrivent par rapport à elle.',
  },
  dorian: {
    name: 'Dorien',
    family: 'Modes majeurs',
    intervals: ['1', '2', 'b3', '4', '5', '6', 'b7'],
    chords: 'stack',
    why: 'Mineur avec une 6 majeure : son plus lumineux, très soul / funk / jazz.',
  },
  phrygian: {
    name: 'Phrygien',
    family: 'Modes majeurs',
    intervals: ['1', 'b2', 'b3', '4', '5', 'b6', 'b7'],
    chords: 'stack',
    why: 'Le ♭2 donne une couleur sombre, espagnole ou orientale.',
  },
  lydian: {
    name: 'Lydien',
    family: 'Modes majeurs',
    intervals: ['1', '2', '3', '#4', '5', '6', '7'],
    chords: 'stack',
    why: 'Majeur avec un ♯4 : flottant, rêveur, ambient.',
  },
  mixolydian: {
    name: 'Mixolydien',
    family: 'Modes majeurs',
    intervals: ['1', '2', '3', '4', '5', '6', 'b7'],
    chords: 'stack',
    why: 'Majeur avec une ♭7 : le son de l’accord de dominante (blues, rock, funk).',
  },
  aeolian: {
    name: 'Mineure naturelle',
    family: 'Modes majeurs',
    intervals: ['1', '2', 'b3', '4', '5', 'b6', 'b7'],
    chords: 'stack',
    why: 'Aussi appelée mode éolien. Le mineur « de base » : mélancolique, très utilisé en hip-hop et trap soul.',
  },
  locrian: {
    name: 'Locrien',
    family: 'Modes majeurs',
    intervals: ['1', 'b2', 'b3', '4', 'b5', 'b6', 'b7'],
    chords: 'stack',
    why: 'Sa quinte diminuée le rend instable : on l’utilise surtout sur un accord m7♭5.',
  },
  harmonicMinor: {
    name: 'Mineure harmonique',
    family: 'Mineures',
    intervals: ['1', '2', 'b3', '4', '5', 'b6', '7'],
    chords: 'stack',
    why: 'La 7 majeure crée un vrai accord V7 en mineur, avec un saut exotique ♭6 → 7.',
  },
  melodicMinor: {
    name: 'Mineure mélodique',
    family: 'Mineures',
    intervals: ['1', '2', 'b3', '4', '5', '6', '7'],
    chords: 'stack',
    why: 'Mineur avec 6 et 7 majeures : très jazz, mère des sons altérés.',
  },
  majorPentatonic: {
    name: 'Pentatonique majeure',
    family: 'Pentatoniques & blues',
    intervals: ['1', '2', '3', '5', '6'],
    chords: { parent: 'major' },
    why: 'La gamme majeure sans 4 ni 7 : aucune note ne « frotte », tout sonne.',
  },
  minorPentatonic: {
    name: 'Pentatonique mineure',
    family: 'Pentatoniques & blues',
    intervals: ['1', 'b3', '4', '5', 'b7'],
    chords: { parent: 'aeolian' },
    why: 'La gamme de solo n°1 : la mineure naturelle sans 2 ni ♭6.',
  },
  blues: {
    name: 'Blues (mineure)',
    family: 'Pentatoniques & blues',
    intervals: ['1', 'b3', '4', 'b5', '5', 'b7'],
    chords: { list: [['1', '7'], ['4', '7'], ['5', '7']] },
    why: 'Pentatonique mineure + la blue note ♭5, jouée sur des accords de dominante (7).',
  },
  majorBlues: {
    name: 'Blues (majeure)',
    family: 'Pentatoniques & blues',
    intervals: ['1', '2', 'b3', '3', '5', '6'],
    chords: { list: [['1', '7'], ['4', '7'], ['5', '7']] },
    why: 'Pentatonique majeure + la ♭3 qui glisse vers la 3 : blues joyeux, country, soul.',
  },
};

export const SCALE_ORDER = Object.keys(SCALES);

/** The scale used for pentatonic position anchors (major or minor flavour). */
export function referencePentatonic(scale) {
  return scale.intervals.includes('3') ? SCALES.majorPentatonic : SCALES.minorPentatonic;
}
