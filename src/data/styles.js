// Chord progressions and playing styles.
// A progression is a list of scale degrees in a given scale, in the current key.
// A style decides how rich the chords are (level) and which shapes are used (voicing tag).

export const PROGRESSIONS = [
  { id: 'axis', name: 'I – V – vi – IV', scale: 'major', steps: ['1', '5', '6', '4'], note: 'La progression de centaines de tubes pop.' },
  { id: 'doowop', name: 'I – vi – IV – V', scale: 'major', steps: ['1', '6', '4', '5'], note: 'Années 50, doo-wop, ballades.' },
  { id: 'turnaround', name: 'I – vi – ii – V', scale: 'major', steps: ['1', '6', '2', '5'], note: 'Le « turnaround » : revient toujours au I.' },
  { id: 'iivi', name: 'ii – V – I', scale: 'major', steps: ['2', '5', '1', '1'], note: 'La cellule de base du jazz.' },
  { id: 'royal', name: 'IV – V – iii – vi', scale: 'major', steps: ['4', '5', '3', '6'], note: 'Très utilisée en R&B, néo-soul et J-pop.' },
  { id: 'rnbdescent', name: 'IV – iii – vi – ii', scale: 'major', steps: ['4', '3', '6', '2'], note: 'Descente douce typique du R&B.' },
  { id: 'onefourfive', name: 'I – IV – V', scale: 'major', steps: ['1', '4', '5', '4'], note: 'Rock, folk, country : trois accords suffisent.' },
  { id: 'epic', name: 'i – ♭VI – ♭III – ♭VII', scale: 'aeolian', steps: ['1', 'b6', 'b3', 'b7'], note: 'Mineur épique, hip-hop, pop sombre.' },
  { id: 'trapsoul', name: 'i – iv – ♭VI – ♭VII', scale: 'aeolian', steps: ['1', '4', 'b6', 'b7'], note: 'Nostalgique : trap soul, R&B moderne.' },
  { id: 'minorrock', name: 'i – ♭VII – ♭VI – ♭VII', scale: 'aeolian', steps: ['1', 'b7', 'b6', 'b7'], note: 'Riff rock en mineur.' },
  { id: 'minoriv', name: 'i – iv – v', scale: 'aeolian', steps: ['1', '4', '5', '1'], note: 'Le mineur le plus simple.' },
  { id: 'dorianvamp', name: 'i – IV (vamp dorien)', scale: 'dorian', steps: ['1', '4'], note: 'Soul et funk : le IV majeur fait sourire le mineur.' },
  { id: 'minoriivi', name: 'iiø – V – i (jazz mineur)', scale: 'harmonicMinor', steps: ['2', '5', '1', '1'], note: 'Le ii–V–I en mineur, avec un vrai V7.' },
  { id: 'blues12', name: 'Blues 12 mesures', scale: 'blues', steps: ['1', '1', '1', '1', '4', '4', '1', '1', '5', '4', '1', '5'], note: 'Trois accords de dominante sur 12 mesures.' },
];

export const STYLES = [
  {
    id: 'pop',
    name: 'Pop',
    level: 'triad',
    progression: 'axis',
    tip: 'Des triades pleines (formes barrées E, A et D). Simple et efficace : la mélodie fait le reste.',
  },
  {
    id: 'rock',
    name: 'Rock',
    level: 'triad',
    progression: 'minorrock',
    tip: 'Triades et power chords (juste 1 et 5, sans tierce) : son massif, parfait avec la saturation.',
  },
  {
    id: 'blues',
    name: 'Blues',
    level: 'seventh',
    progression: 'blues12',
    tip: 'Tout est en accords 7 de dominante, même le I. Le triton 3–♭7 donne la tension blues.',
  },
  {
    id: 'jazz',
    name: 'Jazz',
    level: 'seventh',
    progression: 'iivi',
    tip: 'Shell voicings : seulement 1, 3 et 7 (la quinte saute). Les accords s’enchaînent en bougeant d’une case.',
  },
  {
    id: 'rnb',
    name: 'R&B',
    level: 'ninth',
    progression: 'rnbdescent',
    tip: 'maj9, m9, m11 : les extensions adoucissent tout. Souvent le pouce sur la basse pour libérer les autres doigts.',
  },
  {
    id: 'soul',
    name: 'Soul',
    level: 'ninth',
    voicing: 'rnb',
    progression: 'dorianvamp',
    tip: 'Accords 9 sur un vamp de deux accords. La 6 majeure du dorien rend le IV lumineux.',
  },
  {
    id: 'trapsoul',
    name: 'Trap soul',
    level: 'ninth',
    voicing: 'rnb',
    progression: 'trapsoul',
    tip: 'Mineur naturel et accords à 9 : sombre mais doux. Joue-les en arpèges lents.',
  },
];
