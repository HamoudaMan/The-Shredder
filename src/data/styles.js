// Style presets: a scale, a chord level and a typical progression.
// Progression steps are scale degrees (index in the scale's chord list order
// is not used: we match on the degree label so presets survive scale changes).

export const STYLES = [
  {
    id: 'blues',
    name: 'Blues',
    root: 9, // A
    scale: 'blues',
    level: 'seventh',
    progressionName: 'Blues 12 mesures',
    progression: ['1', '1', '1', '1', '4', '4', '1', '1', '5', '4', '1', '5'],
    tip: 'On joue la pentatonique mineure (+ la blue note ♭5) par-dessus des accords 7 de dominante. Le frottement entre la ♭3 de la gamme et la 3 de l’accord, c’est le son blues.',
  },
  {
    id: 'jazz',
    name: 'Jazz',
    root: 0, // C
    scale: 'major',
    level: 'seventh',
    progressionName: 'ii – V – I',
    progression: ['2', '5', '1', '1'],
    tip: 'Tout le jazz tourne autour du ii–V–I. Chaque accord a son mode : Dorien sur le ii, Mixolydien sur le V, Ionien sur le I. Ce sont les mêmes notes, mais le centre change.',
  },
  {
    id: 'pop',
    name: 'Pop',
    root: 7, // G
    scale: 'major',
    level: 'triad',
    progressionName: 'I – V – vi – IV',
    progression: ['1', '5', '6', '4'],
    tip: 'Des triades simples dans une gamme majeure. I–V–vi–IV : la progression de centaines de tubes. La pentatonique majeure suffit pour mélodier dessus.',
  },
  {
    id: 'rnb',
    name: 'R&B',
    root: 3, // Eb
    scale: 'major',
    level: 'ninth',
    progressionName: 'IVmaj9 – iii7 – vi9 – ii9',
    progression: ['4', '3', '6', '2'],
    tip: 'Le R&B enrichit chaque accord : maj9, m9, m11. Les 9 et 11 adoucissent tout. On descend souvent par degrés (IV → iii → vi → ii).',
  },
  {
    id: 'soul',
    name: 'Soul',
    root: 2, // D
    scale: 'dorian',
    level: 'ninth',
    progressionName: 'i9 – IV9 (vamp dorien)',
    progression: ['1', '4'],
    tip: 'Le mode dorien (mineur avec 6 majeure) donne un IV majeur : i–IV, le vamp soul/funk classique. La 6 majeure, c’est la note qui fait sourire le mineur.',
  },
  {
    id: 'trapsoul',
    name: 'Trap soul',
    root: 4, // E (C#m-like moods often in E minor)
    scale: 'aeolian',
    level: 'ninth',
    progressionName: 'i9 – iv9 – ♭VImaj9 – ♭VII',
    progression: ['1', '4', 'b6', 'b7'],
    tip: 'Mineur naturel, accords à 9 : sombre mais doux. Les ♭VI et ♭VII majeurs donnent ce côté nostalgique. Pour les mélodies : pentatonique mineure + la 9.',
  },
  {
    id: 'rock',
    name: 'Rock',
    root: 4, // E
    scale: 'minorPentatonic',
    level: 'triad',
    progressionName: 'i – ♭VII – ♭VI – ♭VII',
    progression: ['1', 'b7', 'b6', 'b7'],
    tip: 'Pentatonique mineure et triades (ou power chords : juste 1 et 5). Les positions 1 et 2 de la penta couvrent 90 % des riffs.',
  },
];
