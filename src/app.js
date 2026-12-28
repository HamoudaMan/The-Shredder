// The Shredder: app state, UI wiring and rendering.
import {
  ROOTS,
  setNoteLanguage,
  noteName,
  intervalBetween,
  intervalFunction,
  degreeNumber,
  prettyInterval,
  asTension,
  pitchClass,
  mod12,
} from './theory/notes.js';
import { SCALES, SCALE_ORDER } from './theory/scales.js';
import { CHORD_TYPES, LEVELS, diatonicChords, chordFromType } from './theory/chords.js';
import { TUNING, scaleNotesOnNeck, notesOnNeck, scalePositions, cellKey } from './theory/fretboard.js';
import { prettyNote } from './theory/tunings.js';
import { STYLES, PROGRESSIONS } from './data/styles.js';
import { METERS, STRUMS, STROKES, beatsPerBar, isUp, countLabel, resizeStrum } from './data/rhythm.js';
import { findVoicings } from './theory/voicings.js';
import { chordsToMidi, download } from './export/midi.js';
import { playNote, strum, strumStroke, sequence, click } from './audio/guitar.js';
import { createMetronome } from './audio/metronome.js';
import { createFretboard } from './ui/fretboard.js';
import { createTuner } from './ui/tuner.js';

const $ = (id) => document.getElementById(id);

const FUNCTION_COLORS = {
  root: 'var(--root)',
  third: 'var(--third)',
  fifth: 'var(--fifth)',
  seventh: 'var(--seventh)',
  ext: 'var(--ext)',
};
const FUNCTION_NAMES = {
  root: 'Fondamentale',
  third: 'Tierce',
  fifth: 'Quinte',
  seventh: 'Septième',
  ext: 'Extensions (2/9, 4/11, 6/13)',
};

// ---------- State ----------
const DEFAULT_STATE = {
  root: 9, // A
  scale: 'minorPentatonic',
  look: 'epure', // see styles/themes.css
  labelMode: 'degree',
  noteLanguage: 'en', // 'en' = C D E, 'fr' = Do Ré Mi
  colorByFunction: true,
  system: 'caged',
  position: null,
  level: 'seventh',
  chord: null, // { kind: 'diatonic', degree } | { kind: 'memo', typeId, root }
  chordView: 'shape', // 'shape' = one playable voicing, 'all' = every chord tone on the neck
  showFingers: true,
  voicingIndex: 0,
  voicingTarget: 5, // fret the chosen voicing should stay close to
  style: null,
  progression: null,
  training: 'scale', // 'scale' = metronome with the scale shape, 'strum' = right-hand patterns
  strum: 'folk', // a preset of data/rhythm.js, or 'mine'
  myStrum: { meter: '4/4', perBeat: 2, pattern: 'x.x.x.x.' },
  showStrum: true, // hide the arrows to practise a pattern by heart
  bpm: 75,
  meter: '4/4',
  perBeat: 1, // scale notes per metronome click
  guide: true, // hear the scale notes while training
};
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem('shredder') || '{}');
  } catch {
    return {};
  }
}
const state = { ...DEFAULT_STATE, ...loadSaved() };
if (!SCALES[state.scale] || (state.style && !STYLES.some((s) => s.id === state.style))) Object.assign(state, DEFAULT_STATE);

function set(patch) {
  const before = trainingKey();
  Object.assign(state, patch);
  const { chord, ...saved } = state;
  try {
    localStorage.setItem('shredder', JSON.stringify(saved));
  } catch {
    // Storage unavailable (private mode, sandbox): the app still works.
  }
  render();
  // New shape or rhythm while training: count in again.
  if (metronome.running() && trainingKey() !== before) metronome.start();
}

// ---------- Derived data ----------
function currentChords() {
  return diatonicChords(state.root, state.scale, state.level);
}

// Pentatonics borrow chords from their parent scale (e.g. ♭VI in rock).
function familyChords() {
  const scale = SCALES[state.scale];
  return diatonicChords(state.root, scale.chords.parent || state.scale, state.level);
}

function selectedChord() {
  const c = state.chord;
  if (!c) return null;
  if (c.kind === 'diatonic') return familyChords().find((ch) => ch.degreeLabel === c.degree) || null;
  return chordFromType(c.root, c.typeId);
}

function currentPositions() {
  return scalePositions(state.root, state.scale, state.system);
}

const currentPosition = () => (state.position === null ? null : currentPositions()[state.position]);
const currentStyle = () => STYLES.find((s) => s.id === state.style) || null;
const currentProgression = () => PROGRESSIONS.find((p) => p.id === state.progression) || null;

function voicingsFor(chord) {
  const style = currentStyle();
  return findVoicings(chord, style ? style.voicing || style.id : null, state.voicingTarget);
}

/** The voicing shown for the selected chord, or null when we show all its notes. */
function currentVoicing(chord) {
  if (!chord || state.chordView !== 'shape') return null;
  const list = voicingsFor(chord);
  return list.length ? { ...list[state.voicingIndex % list.length], index: state.voicingIndex % list.length, count: list.length } : null;
}

let lastFocused = null;
let lastVoicingFret = null; // where the last voicing was, to move smoothly to the next chord

/** Select a chord and play it, staying near the previous voicing. */
function selectChord(ref) {
  const strumming = metronome.running() && state.training === 'strum';
  if (!strumming) stopTraining();
  const position = currentPosition();
  const target = lastVoicingFret ?? (position ? (position.minFret + position.maxFret) / 2 : 5);
  set({ chord: ref, voicingIndex: 0, voicingTarget: target });
  if (!strumming) playChord(); // the next stroke plays the new chord
}

function playChord() {
  const chord = selectedChord();
  if (!chord) return;
  const v = currentVoicing(chord) || voicingsFor(chord)[0];
  strum(v ? v.played.map((n) => n.midi) : chordVoicing(chord));
}

// ---------- Fretboard ----------
const fretboard = createFretboard($('fretboard'), (midi) => playNote(midi));

function displayText(label, note) {
  if (state.labelMode === 'note') return noteName(note);
  if (state.labelMode === 'interval') return prettyInterval(label);
  return degreeNumber(label);
}

function colorFor(label) {
  const fn = intervalFunction(label);
  if (state.colorByFunction) return FUNCTION_COLORS[fn];
  return fn === 'root' ? 'var(--root)' : 'var(--fifth)';
}

const FINGER_NAMES = { T: 'Pouce', 1: 'Index', 2: 'Majeur', 3: 'Annulaire', 4: 'Auriculaire', 0: 'À vide' };
const stringName = (s) => prettyNote(TUNING[s].name) + (s === 0 ? ' grave' : s === 5 ? ' aigu' : '');
const fingerText = (f) => (f === 'T' ? 'P' : f === '0' ? '○' : f);

function voicingMarkers(chord, voicing) {
  const noteOf = (label) => chord.notes.find((n) => n.label === label).note;
  return voicing.notes.map((n) => {
    if (n.muted) return { string: n.string, fret: 0, midi: '', text: '×', color: 'transparent', style: 'muted', title: `${stringName(n.string)} : ne pas jouer` };
    const note = noteOf(n.label);
    return {
      string: n.string,
      fret: n.fret,
      midi: n.midi,
      text: state.showFingers ? fingerText(n.finger) : displayText(n.label, note),
      color: colorFor(n.label),
      style: 'full',
      title: `${FINGER_NAMES[n.finger]} · ${noteName(note)} · ${prettyInterval(n.label)}`,
    };
  });
}

function renderFretboard(chord) {
  const keyRoot = ROOTS[state.root];
  const voicing = currentVoicing(chord);
  if (voicing) lastVoicingFret = voicing.avgFret;
  const position = currentPosition();
  const inPosition = (n) =>
    !position || position.cells.has(cellKey(n)) || (n.outside && n.fret >= position.minFret && n.fret <= position.maxFret);

  const chordPcs = new Map(chord ? chord.notes.map((n) => [pitchClass(n.note), n]) : []);
  const scaleNotes = scaleNotesOnNeck(state.root, state.scale);
  const scalePcs = new Set(scaleNotes.map((n) => mod12(n.midi)));
  // Chord notes that are not in the scale (possible with the memo).
  const outside = chord
    ? notesOnNeck(chord.notes.filter((n) => !scalePcs.has(pitchClass(n.note)))).map((n) => ({ ...n, outside: true }))
    : [];

  const markers = voicing ? voicingMarkers(chord, voicing) : [...scaleNotes, ...outside].map((n) => {
    const chordTone = chordPcs.get(mod12(n.midi));
    let label, style;
    if (chord && chordTone) {
      label = chordTone.label;
      style = n.outside ? 'outside' : 'full';
    } else if (chord) {
      // Other scale notes, named from the chord root: they are the available tensions.
      label = asTension(intervalBetween(chord.root, n.note));
      style = 'ghost';
    } else {
      label = n.label;
      style = 'full';
    }
    if (!inPosition(n)) style = 'faded';
    const note = chordTone ? chordTone.note : n.note;
    return {
      string: n.string,
      fret: n.fret,
      midi: n.midi,
      text: displayText(label, note),
      color: colorFor(label),
      style,
      title: `${noteName(note)} · ${prettyInterval(label)}${chord ? ` de ${chord.name}` : ''}`,
    };
  });
  fretboard.draw(markers);
  if (voicing && voicing.notes !== lastFocused) {
    lastFocused = voicing.notes;
    fretboard.focus(voicing.avgFret);
  }

  $('boardTitle').textContent = chord
    ? `${chord.name} dans ${noteName(keyRoot)} ${SCALES[state.scale].name.toLowerCase()}`
    : `${noteName(keyRoot)} ${SCALES[state.scale].name.toLowerCase()}${position ? ` · ${positionName(position)}` : ''}`;

  const fns = chord ? new Set(chord.labels.map(intervalFunction)) : new Set(SCALES[state.scale].intervals.map(intervalFunction));
  $('legend').innerHTML = state.colorByFunction
    ? Object.keys(FUNCTION_NAMES)
        .filter((fn) => fns.has(fn))
        .map((fn) => `<span><i style="background:${FUNCTION_COLORS[fn]}"></i>${FUNCTION_NAMES[fn]}</span>`)
        .join('')
    : `<span><i style="background:var(--root)"></i>Fondamentale</span><span><i style="background:var(--fifth)"></i>Autres notes</span>`;
}

// ---------- Panels ----------
const positionName = (p) => `${p.caged ? p.label : `position ${p.label}`}, cases ${p.minFret} à ${p.maxFret}`;

function renderControls() {
  document.documentElement.dataset.look = state.look;
  $('look').value = state.look;
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();

  $('roots').innerHTML = ROOTS.map(
    (r, i) => `<button data-root="${i}" class="${i === state.root ? 'on' : ''}">${noteName(r)}</button>`,
  ).join('');

  for (const id of ['labelMode', 'noteLanguage', 'system', 'level']) {
    for (const b of $(id).querySelectorAll('button')) b.classList.toggle('on', b.dataset.value === state[id]);
  }
  $('colorByFunction').checked = state.colorByFunction;
  $('scale').value = state.scale;
  for (const b of $('quickScale').children) b.classList.toggle('on', b.dataset.value === state.scale);

  const is7 = SCALES[state.scale].intervals.length === 7;
  $('system').querySelector('[data-value="3nps"]').disabled = !is7;

  $('positions').innerHTML =
    `<button data-pos="" class="${state.position === null ? 'on' : ''}">Tout le manche</button>` +
    currentPositions()
      .map((p) => `<button data-pos="${p.id}" class="${state.position === p.id ? 'on' : ''}" title="Cases ${p.minFret}–${p.maxFret}${p.caged ? ` · forme ${p.caged} (CAGED)` : ''}">${p.label}</button>`)
      .join('');

  $('scaleWhy').innerHTML = `<strong>${SCALES[state.scale].name}</strong> = ${SCALES[state.scale].intervals
    .map(prettyInterval)
    .join(' · ')} — ${SCALES[state.scale].why}`;
}

function renderChords(chord) {
  const keyRoot = ROOTS[state.root];
  $('chordGrid').innerHTML = currentChords()
    .map((c) => {
      const on = state.chord?.kind === 'diatonic' && state.chord.degree === c.degreeLabel;
      return `<button class="chord-card ${on ? 'on' : ''}" data-degree="${c.degreeLabel}">
        <span class="roman">${c.roman}</span>
        <span class="name">${c.name}</span>
        <span class="tones">${c.notes.map((n) => noteName(n.note)).join(' ')}</span>
      </button>`;
    })
    .join('');

  if (!chord) {
    $('chordDetail').innerHTML = `<p class="muted">Choisis un accord pour voir ses notes, sa formule et les tensions disponibles (en contour sur le manche). Les chiffres sur sa forme sont les doigts : P pouce, 1 index, 2 majeur, 3 annulaire, 4 auriculaire.</p>`;
  } else {
    const type = chord.typeId && CHORD_TYPES.find((t) => t.id === chord.typeId);
    const voicing = currentVoicing(chord);
    const hasShapes = voicingsFor(chord).length > 0;
    $('chordDetail').innerHTML = `
      <div class="detail-head">
        <h3>${chord.name}</h3>
        <button class="action" data-play-chord>▶ Écouter</button>
        <button class="ghost-btn" data-clear-chord>✕ Revenir à la gamme</button>
      </div>
      <div class="detail-tools">
        <div class="segmented">
          <button data-view="shape" class="${state.chordView === 'shape' ? 'on' : ''}" ${hasShapes ? '' : 'disabled'}>Forme à jouer</button>
          <button data-view="all" class="${state.chordView === 'all' ? 'on' : ''}">Toutes les notes</button>
        </div>
        ${
          voicing
            ? `<div class="segmented">
                 <button data-fingers="1" class="${state.showFingers ? 'on' : ''}">Doigts</button>
                 <button data-fingers="0" class="${state.showFingers ? '' : 'on'}">Degrés</button>
               </div>
               <div class="voicing-nav">
                 <button class="ghost-btn" data-voicing="-1" aria-label="Forme précédente">◀</button>
                 <span>Forme ${voicing.index + 1} / ${voicing.count}</span>
                 <button class="ghost-btn" data-voicing="1" aria-label="Forme suivante">▶</button>
               </div>`
            : ''
        }
      </div>
      <div class="tone-row">${chord.notes
        .map(
          (n) => `<div class="tone" style="--c:${colorFor(n.label)}">
            <b class="fn">${prettyInterval(n.label)}</b><span>${noteName(n.note)}</span>
            <small>${prettyInterval(intervalBetween(keyRoot, n.note))} de la gamme</small></div>`,
        )
        .join('')}</div>
      ${voicing ? fingerGuide(chord, voicing) : ''}
      ${!hasShapes ? '<p class="muted">Pas encore de forme enregistrée pour cet accord : toutes ses notes sont affichées.</p>' : ''}
      ${type ? `<p class="why">${type.why}</p>` : ''}`;
  }

  renderProgression();
}

/** "Which finger goes where", grouped by finger (a finger on several strings = barre). */
function fingerGuide(chord, voicing) {
  const noteOf = (label) => chord.notes.find((n) => n.label === label).note;
  const order = ['T', '1', '2', '3', '4', '0'];
  const rows = order
    .map((f) => {
      const notes = voicing.played.filter((n) => n.finger === f);
      if (!notes.length) return '';
      const what = notes
        .map((n) => `<span class="fn" style="--c:${colorFor(n.label)}">${noteName(noteOf(n.label))} (${prettyInterval(n.label)})</span> sur ${stringName(n.string)}`)
        .join(', ');
      const where = f === '0' ? '' : notes.length > 1 && f === '1' ? `barré case ${notes[0].fret} : ` : `case ${notes.map((n) => n.fret).join(' et ')} : `;
      return `<li><b>${fingerText(f)}</b><span>${FINGER_NAMES[f]}</span><span>${where}${what}</span></li>`;
    })
    .join('');
  const muted = voicing.notes.filter((n) => n.muted).map((n) => stringName(n.string));
  return `<ul class="finger-guide">${rows}${
    muted.length ? `<li><b>×</b><span>Ne pas jouer</span><span>${muted.join(', ')}</span></li>` : ''
  }</ul>`;
}

function renderProgression() {
  const style = currentStyle();
  const prog = currentProgression();
  const chords = prog ? progressionChords(prog) : [];
  $('progression').innerHTML = `
    <h3>Progressions d'accords</h3>
    <div class="control">
      <span class="control-label">Style de jeu</span>
      <div class="chips">
        <button data-style="" class="${style ? '' : 'on'}">Libre</button>
        ${STYLES.map((s) => `<button data-style="${s.id}" class="${state.style === s.id ? 'on' : ''}">${s.name}</button>`).join('')}
      </div>
    </div>
    ${style ? `<p class="why">${style.tip}</p>` : ''}
    <label class="control">
      <span class="control-label">Progression (dans la tonalité de ${noteName(ROOTS[state.root])})</span>
      <select id="progressionSelect">
        <option value="">Choisir une progression…</option>
        ${PROGRESSIONS.map((p) => `<option value="${p.id}" ${p.id === state.progression ? 'selected' : ''}>${p.name} · ${SCALES[p.scale].name}</option>`).join('')}
      </select>
    </label>
    ${
      prog
        ? `<p class="why">${prog.note}</p>
           <div class="prog-steps">${chords
             .map((c, i) => `<button class="step" data-step="${i}">${c ? `<small>${c.roman}</small>${c.name}` : '—'}</button>`)
             .join('')}</div>
           <div class="prog-actions">
             <button class="action" data-play-prog>${playing ? '■ Stop' : '▶ Jouer la progression'}</button>
             <button class="ghost-btn" data-export-midi>⬇ Exporter en MIDI</button>
           </div>`
        : ''
    }`;
}

function renderMemo() {
  const groups = [...new Set(CHORD_TYPES.map((t) => t.group))];
  const current = state.chord?.kind === 'memo' ? state.chord.typeId : null;
  $('memo').innerHTML = groups
    .map(
      (g) => `<h4>${g}</h4><ul>${CHORD_TYPES.filter((t) => t.group === g)
        .map(
          (t) => `<li><button data-type="${t.id}" class="${current === t.id ? 'on' : ''}">
            <span class="sym">${t.symbol || 'maj'}</span>
            <span class="formula">${t.formula
              .map((l) => `<i class="fn" style="--c:${FUNCTION_COLORS[intervalFunction(l)]}">${prettyInterval(l)}</i>`)
              .join('')}</span>
            <span class="tname">${t.name}</span></button></li>`,
        )
        .join('')}</ul>`,
    )
    .join('');
}

function renderIntervalTable() {
  const rows = [
    ['1', 0, 'Unisson'], ['b2', 1, 'Seconde mineure'], ['2', 2, 'Seconde majeure'], ['b3', 3, 'Tierce mineure'],
    ['3', 4, 'Tierce majeure'], ['4', 5, 'Quarte juste'], ['b5', 6, 'Triton'], ['5', 7, 'Quinte juste'],
    ['b6', 8, 'Sixte mineure'], ['6', 9, 'Sixte majeure'], ['b7', 10, 'Septième mineure'], ['7', 11, 'Septième majeure'],
  ];
  $('intervalTable').innerHTML = `<table>${rows
    .map(([l, s, n]) => `<tr><td><span class="fn" style="--c:${FUNCTION_COLORS[intervalFunction(l)]}">${prettyInterval(l)}</span></td><td>${s} case${s > 1 ? 's' : ''}</td><td>${n}</td></tr>`)
    .join('')}</table><p class="muted">Astuce : sur une même corde, une case = un demi-ton. La 9 = la 2 une octave plus haut, la 11 = la 4, la 13 = la 6.</p>`;
}

function render() {
  setNoteLanguage(state.noteLanguage);
  const chord = selectedChord();
  renderControls();
  renderFretboard(chord);
  renderChords(chord);
  renderMemo();
  renderTraining();
}

// ---------- Training ----------
/** The chosen strumming pattern: a preset, or the player's own. */
const currentStrum = () => STRUMS.find((s) => s.id === state.strum) || state.myStrum;
/** What the metronome counts now: { meter, perBeat }, plus the pattern when strumming. */
const rhythm = () => (state.training === 'strum' ? currentStrum() : state);
const strumChord = () => selectedChord() || familyChords()[0];

/** Change the meter or the subdivision. In strumming mode, only the player's own pattern can change. */
function setRhythm(patch) {
  if (state.training === 'scale') set(patch);
  else set({ myStrum: resizeStrum(state.myStrum, patch) });
}

/** When this changes while training, we count in again. */
const trainingKey = () => {
  const { meter, perBeat } = rhythm();
  const what = state.training === 'strum' ? [state.strum] : [state.root, state.scale, state.system, state.position];
  return [state.training, meter, perBeat, ...what].join();
};

const metronome = createMetronome(() => 60 / state.bpm / rhythm().perBeat, trainStep);
let wakeLock = null;

/** One step = one scale note or one strum. The click falls on the first step of each beat. */
function trainStep(step, delay) {
  const { meter, perBeat } = rhythm();
  const beats = beatsPerBar(meter);
  const beat = Math.floor(step / perBeat) % beats;
  const onBeat = step % perBeat === 0;
  if (onBeat) click(delay, beat === 0 ? 2 : METERS[meter].includes(beat) ? 1 : 0);

  const i = step - beats * perBeat; // the first bar is the count-in
  const strumming = state.training === 'strum';
  const note = i >= 0 && !strumming ? scaleNoteAt(i) : null;
  if (note && state.guide) playNote(note.midi, delay, 0.6);
  if (i >= 0 && strumming && state.guide) playStroke(i, delay);

  setTimeout(() => {
    if (!metronome.running()) return;
    if (onBeat) [...$('beats').children].forEach((dot, n) => dot.classList.toggle('on', n === beat));
    fretboard.highlight(note);
    if (strumming) highlightStroke(step % (beats * perBeat));
  }, delay * 1000);
}

/** Up the shape, then back down, in a loop. */
function scaleNoteAt(i) {
  const path = currentPosition()?.path || [];
  const loop = [...path, ...path.slice(1, -1).reverse()];
  return loop.length ? loop[i % loop.length] : null;
}

function playStroke(i, delay) {
  const { pattern, ...r } = currentStrum();
  const n = i % pattern.length;
  if (pattern[n] === '.') return;
  let gap = 1; // the chord rings until the next stroke
  while (pattern[(n + gap) % pattern.length] === '.') gap++;
  const chord = strumChord();
  const v = currentVoicing(chord) || voicingsFor(chord)[0];
  const midis = v ? v.played.map((s) => s.midi) : chordVoicing(chord);
  strumStroke(midis, pattern[n], isUp(n, r), delay, (gap * 60) / state.bpm / r.perBeat);
}

function highlightStroke(n) {
  $('strumGrid').querySelector('.now')?.classList.remove('now');
  if (n !== null) $('strumGrid').querySelector(`[data-stroke="${n}"]`)?.classList.add('now');
}

function startTraining() {
  stopProgression();
  // Strumming shows the chord to hold; the scale needs the neck for its own notes.
  if (state.training === 'scale') set({ chord: null });
  else if (!selectedChord()) set({ chord: { kind: 'diatonic', degree: familyChords()[0].degreeLabel } });
  metronome.start();
  renderTraining();
  // Keep the phone screen on while both hands are on the guitar.
  navigator.wakeLock?.request('screen').then((lock) => {
    if (metronome.running() && !wakeLock) wakeLock = lock;
    else lock.release();
  }, () => {});
}

function stopTraining() {
  if (!metronome.running()) return;
  metronome.stop();
  wakeLock?.release();
  wakeLock = null;
  fretboard.highlight(null);
  for (const dot of $('beats').children) dot.classList.remove('on');
  renderTraining();
}

function renderTraining() {
  const { meter, perBeat } = rhythm();
  const strumming = state.training === 'strum';
  const preset = strumming && currentStrum() !== state.myStrum;
  $('train').textContent = metronome.running() ? '■ Stop' : '▶ Démarrer';
  for (const b of $('training').children) b.classList.toggle('on', b.dataset.value === state.training);
  $('meter').value = meter;
  $('meter').disabled = preset;
  if ($('beats').children.length !== beatsPerBar(meter)) $('beats').innerHTML = '<i></i>'.repeat(beatsPerBar(meter));
  [...$('beats').children].forEach((dot, n) => dot.classList.toggle('accent', METERS[meter].includes(n)));
  $('bpm').value = state.bpm;
  $('bpmValue').textContent = state.bpm;
  $('guide').checked = state.guide;
  $('perBeatLabel').textContent = strumming ? 'Coups par clic' : 'Notes par clic';
  for (const b of $('perBeat').children) {
    b.classList.toggle('on', Number(b.dataset.value) === perBeat);
    b.disabled = preset;
  }
  $('strumming').hidden = !strumming;
  if (strumming) return renderStrum(preset);
  const position = currentPosition();
  $('trainHint').textContent = position
    ? `${positionName(position)} : après une mesure de décompte, monte et redescends en suivant la note allumée.`
    : 'Métronome seul. Choisis une shape pour suivre ses notes sur le manche.';
}

const STROKE_NAMES = { '.': 'sans toucher', x: 'joué', X: 'accent', m: 'étouffé' };

function renderStrum(preset) {
  const { pattern, ...r } = currentStrum();
  const playing = $('strumGrid').querySelector('.now')?.dataset.stroke;
  const cell = (c, i) => {
    const up = isUp(i, r);
    const kind = { '.': 'rest', X: 'accent', m: 'mute' }[c] || '';
    return `<button data-stroke="${i}" class="${kind}" ${preset ? 'disabled' : ''} aria-label="${countLabel(i, r.perBeat)}, ${up ? 'haut' : 'bas'}, ${STROKE_NAMES[c]}">
      <b>${c === 'm' ? '×' : up ? '↑' : '↓'}</b><small>${countLabel(i, r.perBeat)}</small></button>`;
  };
  const cells = [...pattern].map(cell);
  $('showStrum').checked = state.showStrum;
  $('strumView').hidden = !state.showStrum;
  $('strum').value = preset ? state.strum : 'mine';
  $('strumGrid').innerHTML = Array.from({ length: beatsPerBar(r.meter) }, (_, b) => `<div>${cells.slice(b * r.perBeat, (b + 1) * r.perBeat).join('')}</div>`).join('');
  if (metronome.running() && playing) highlightStroke(playing);
  $('strumHelp').textContent = preset
    ? 'Garde la main en mouvement : flèche pâle = tu passes sans toucher les cordes, case pleine = accent, × = cordes étouffées. Pour écrire un autre rythme, choisis « Mon rythme ».'
    : 'Touche une case pour changer le coup : sans toucher, joué, accent, étouffé. Ton rythme reste enregistré.';
  $('trainHint').textContent = `Accord joué : ${strumChord().name}. Touche un accord plus bas pour en changer, même pendant que ça tourne.`;
}

// ---------- Sound helpers ----------
/** A spread voicing: bass root, then 5, 7, 3, 9... each above the previous. */
function chordVoicing(chord) {
  const order = ['root', 'fifth', 'seventh', 'third', 'ext'];
  const tones = [...chord.notes].sort((a, b) => order.indexOf(intervalFunction(a.label)) - order.indexOf(intervalFunction(b.label)));
  let midi = 40 + mod12(pitchClass(chord.root) - 4); // lowest root from the low E
  if (midi < 43) midi += 12;
  const out = [midi];
  for (const t of tones.slice(1)) {
    let m = out[out.length - 1] + 1;
    while (mod12(m) !== pitchClass(t.note)) m++;
    out.push(m);
  }
  if (chord.notes.length === 3) out.push(out[0] + 12);
  return out;
}

function playScale() {
  const position = currentPosition();
  let midis;
  if (position) {
    midis = position.path.map((n) => n.midi);
  } else {
    const start = 45 + mod12(pitchClass(ROOTS[state.root]) - 9); // one octave from the root above A2
    midis = scaleNotesOnNeck(state.root, state.scale)
      .map((n) => n.midi)
      .filter((m) => m >= start && m <= start + 12);
  }
  sequence([...new Set(midis)].sort((a, b) => a - b));
}

function progressionChords(prog) {
  const chords = familyChords();
  return prog.steps.map((d) => chords.find((c) => c.degreeLabel === d));
}

let playing = null;
function togglePlayProgression() {
  if (playing) {
    clearTimeout(playing);
    playing = null;
    return render();
  }
  stopTraining();
  const chords = progressionChords(currentProgression());
  let i = 0;
  const step = () => {
    const n = i % chords.length;
    const c = chords[n];
    playing = setTimeout(step, 1800);
    if (c) selectChord({ kind: 'diatonic', degree: c.degreeLabel });
    document.querySelector(`[data-step="${n}"]`)?.classList.add('now');
    i++;
  };
  step();
}

/** Export the progression as a .mid file, with the same voicings as playback. */
function exportMidi() {
  const prog = currentProgression();
  const style = currentStyle();
  let target = 5;
  const chords = progressionChords(prog)
    .filter(Boolean)
    .map((c) => {
      const v = findVoicings(c, style ? style.voicing || style.id : null, target)[0];
      if (v) target = v.avgFret;
      return { name: c.name, midis: v ? v.played.map((n) => n.midi) : chordVoicing(c) };
    });
  const key = ROOTS[state.root].name.replace('♯', '#').replace('♭', 'b');
  const title = `${key} ${prog.name}${style ? ` (${style.name})` : ''}`;
  download(chordsToMidi(chords, { title }), `the-shredder-${key}-${prog.id}${style ? `-${style.id}` : ''}.mid`);
}

function stopProgression() {
  if (playing) togglePlayProgression();
}

// ---------- Events ----------
$('scale').innerHTML = [...new Set(SCALE_ORDER.map((id) => SCALES[id].family))]
  .map(
    (fam) => `<optgroup label="${fam}">${SCALE_ORDER.filter((id) => SCALES[id].family === fam)
      .map((id) => `<option value="${id}">${SCALES[id].name}</option>`)
      .join('')}</optgroup>`,
  )
  .join('');

/** Change the scale, keeping the same shape number when the system does not change. */
function selectScale(scale) {
  const system = SCALES[scale].intervals.length === 7 ? state.system : 'caged';
  stopProgression();
  set({ scale, system, position: system === state.system ? state.position : null, chord: null, progression: null });
  focusPosition();
}
function focusPosition() {
  const p = currentPosition();
  if (p) fretboard.focus((p.minFret + p.maxFret) / 2);
}

$('scale').addEventListener('change', (e) => selectScale(e.target.value));
$('quickScale').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) selectScale(b.dataset.value);
});
$('train').addEventListener('click', () => (metronome.running() ? stopTraining() : startTraining()));
$('meter').innerHTML = Object.keys(METERS).map((m) => `<option>${m}</option>`).join('');
$('meter').addEventListener('change', (e) => setRhythm({ meter: e.target.value }));
$('bpm').addEventListener('input', (e) => set({ bpm: Number(e.target.value) }));
$('perBeat').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) setRhythm({ perBeat: Number(b.dataset.value) });
});
$('training').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  stopTraining();
  set({ training: b.dataset.value });
});
$('strum').innerHTML = `${STRUMS.map((s) => `<option value="${s.id}">${s.name}</option>`).join('')}<option value="mine">Mon rythme</option>`;
$('strum').addEventListener('change', (e) => set({ strum: e.target.value }));
$('showStrum').addEventListener('change', (e) => set({ showStrum: e.target.checked }));
$('strumGrid').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const pattern = [...state.myStrum.pattern];
  const i = Number(b.dataset.stroke);
  pattern[i] = STROKES[(STROKES.indexOf(pattern[i]) + 1) % STROKES.length];
  set({ myStrum: { ...state.myStrum, pattern: pattern.join('') } });
});
$('guide').addEventListener('change', (e) => set({ guide: e.target.checked }));
$('progression').addEventListener('change', (e) => {
  if (e.target.id !== 'progressionSelect') return;
  const prog = PROGRESSIONS.find((p) => p.id === e.target.value);
  stopProgression();
  set(prog ? { progression: prog.id, scale: prog.scale, system: 'caged', position: null, chord: null } : { progression: null });
});
$('colorByFunction').addEventListener('change', (e) => set({ colorByFunction: e.target.checked }));
$('look').addEventListener('change', (e) => set({ look: e.target.value }));
$('playScale').addEventListener('click', playScale);
renderIntervalTable();

for (const id of ['labelMode', 'noteLanguage', 'system', 'level']) {
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const patch = { [id]: b.dataset.value };
    if (id === 'system') patch.position = null;
    set(patch);
    if (id === 'noteLanguage') tuner.refresh();
  });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button, .step');
  if (!t) return;
  const d = t.dataset;
  if ('root' in d) {
    stopProgression();
    set({ root: Number(d.root), chord: null });
    focusPosition();
  } else if ('pos' in d) {
    set({ position: d.pos === '' ? null : Number(d.pos) });
    focusPosition();
  } else if ('bpm' in d) set({ bpm: Math.min(240, Math.max(40, state.bpm + Number(d.bpm))) });
  else if ('style' in d) {
    const style = STYLES.find((s) => s.id === d.style);
    const prog = style && PROGRESSIONS.find((p) => p.id === style.progression);
    stopProgression();
    set(
      style
        ? { style: style.id, level: style.level, progression: prog.id, scale: prog.scale, system: 'caged', position: null, chord: null }
        : { style: null },
    );
  } else if ('degree' in d) {
    const same = state.chord?.kind === 'diatonic' && state.chord.degree === d.degree;
    if (same) set({ chord: null });
    else selectChord({ kind: 'diatonic', degree: d.degree });
  } else if ('type' in d) {
    // Build the formula on the selected chord's root, or on the key root.
    const root = selectedChord()?.root || ROOTS[state.root];
    selectChord({ kind: 'memo', typeId: d.type, root });
  } else if ('playChord' in d) playChord();
  else if ('clearChord' in d) set({ chord: null });
  else if ('view' in d) set({ chordView: d.view });
  else if ('fingers' in d) set({ showFingers: d.fingers === '1' });
  else if ('voicing' in d) {
    const count = voicingsFor(selectedChord()).length;
    set({ voicingIndex: (state.voicingIndex + Number(d.voicing) + count) % count });
    playChord();
  } else if ('playProg' in d) togglePlayProgression();
  else if ('exportMidi' in d) exportMidi();
  else if ('step' in d) {
    stopProgression();
    const c = progressionChords(currentProgression())[Number(d.step)];
    if (c) selectChord({ kind: 'diatonic', degree: c.degreeLabel });
  }
});
render();

// ---------- Tuner ----------
const tuner = createTuner($('tuner'));
$('tunerToggle').addEventListener('click', () => {
  const open = $('tuner').hidden;
  $('tuner').hidden = !open;
  $('tunerToggle').setAttribute('aria-expanded', open);
  $('tunerToggle').classList.toggle('on', open);
  if (open) stopTraining(); // the microphone would hear the clicks
  else tuner.release();
});
