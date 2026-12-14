// The Shredder: app state, UI wiring and rendering.
import {
  ROOTS,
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
import { scaleNotesOnNeck, notesOnNeck, scalePositions, cellKey } from './theory/fretboard.js';
import { STYLES } from './data/styles.js';
import { playNote, strum, sequence } from './audio/guitar.js';
import { createFretboard } from './ui/fretboard.js';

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
  labelMode: 'degree',
  colorByFunction: true,
  system: 'caged',
  position: null,
  level: 'seventh',
  chord: null, // { kind: 'diatonic', degree } | { kind: 'memo', typeId, root: rootIndex-like note }
  style: null,
};
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem('shredder') || '{}');
  } catch {
    return {};
  }
}
const state = { ...DEFAULT_STATE, ...loadSaved() };
if (!SCALES[state.scale]) Object.assign(state, DEFAULT_STATE);

function set(patch) {
  Object.assign(state, patch);
  const { chord, ...saved } = state;
  try {
    localStorage.setItem('shredder', JSON.stringify(saved));
  } catch {
    // Storage unavailable (private mode, sandbox): the app still works.
  }
  render();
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

// ---------- Fretboard ----------
const drawFretboard = createFretboard($('fretboard'), (midi) => playNote(midi));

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

function renderFretboard(chord) {
  const keyRoot = ROOTS[state.root];
  const position = state.position === null ? null : currentPositions()[state.position];
  const inPosition = (n) =>
    !position || position.cells.has(cellKey(n)) || (n.outside && n.fret >= position.minFret && n.fret <= position.maxFret);

  const chordPcs = new Map(chord ? chord.notes.map((n) => [pitchClass(n.note), n]) : []);
  const scaleNotes = scaleNotesOnNeck(state.root, state.scale);
  const scalePcs = new Set(scaleNotes.map((n) => mod12(n.midi)));
  // Chord notes that are not in the scale (possible with the memo).
  const outside = chord
    ? notesOnNeck(chord.notes.filter((n) => !scalePcs.has(pitchClass(n.note)))).map((n) => ({ ...n, outside: true }))
    : [];

  const markers = [...scaleNotes, ...outside].map((n) => {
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
  drawFretboard(markers);

  $('boardTitle').textContent = chord
    ? `${chord.name} dans ${noteName(keyRoot)} ${SCALES[state.scale].name.toLowerCase()}`
    : `${noteName(keyRoot)} ${SCALES[state.scale].name.toLowerCase()}`;

  const fns = chord ? new Set(chord.labels.map(intervalFunction)) : new Set(SCALES[state.scale].intervals.map(intervalFunction));
  $('legend').innerHTML = state.colorByFunction
    ? Object.keys(FUNCTION_NAMES)
        .filter((fn) => fns.has(fn))
        .map((fn) => `<span><i style="background:${FUNCTION_COLORS[fn]}"></i>${FUNCTION_NAMES[fn]}</span>`)
        .join('')
    : `<span><i style="background:var(--root)"></i>Fondamentale</span><span><i style="background:var(--fifth)"></i>Autres notes</span>`;
}

// ---------- Panels ----------
function renderControls() {
  $('roots').innerHTML = ROOTS.map(
    (r, i) => `<button data-root="${i}" class="${i === state.root ? 'on' : ''}">${r.name}</button>`,
  ).join('');

  $('styles').innerHTML =
    `<button data-style="" class="${state.style ? '' : 'on'}">Libre</button>` +
    STYLES.map((s) => `<button data-style="${s.id}" class="${state.style === s.id ? 'on' : ''}">${s.name}</button>`).join('');

  for (const id of ['labelMode', 'system', 'level']) {
    for (const b of $(id).querySelectorAll('button')) b.classList.toggle('on', b.dataset.value === state[id]);
  }
  $('colorByFunction').checked = state.colorByFunction;
  $('scale').value = state.scale;

  const is7 = SCALES[state.scale].intervals.length === 7;
  $('system').querySelector('[data-value="3nps"]').disabled = !is7;

  $('positions').innerHTML =
    `<button data-pos="" class="${state.position === null ? 'on' : ''}">Tout le manche</button>` +
    currentPositions()
      .map((p) => `<button data-pos="${p.id}" class="${state.position === p.id ? 'on' : ''}" title="Cases ${p.minFret}–${p.maxFret}">${p.label}</button>`)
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
    $('chordDetail').innerHTML = `<p class="muted">Choisis un accord pour voir ses notes, sa formule et les tensions disponibles (en contour sur le manche).</p>`;
  } else {
    const type = chord.typeId && CHORD_TYPES.find((t) => t.id === chord.typeId);
    $('chordDetail').innerHTML = `
      <div class="detail-head">
        <h3>${chord.name}</h3>
        <button class="action" data-play-chord>▶ Écouter</button>
        <button class="ghost-btn" data-clear-chord>✕ Revenir à la gamme</button>
      </div>
      <div class="tone-row">${chord.notes
        .map(
          (n) => `<div class="tone" style="--c:${colorFor(n.label)}">
            <b>${prettyInterval(n.label)}</b><span>${noteName(n.note)}</span>
            <small>${prettyInterval(intervalBetween(keyRoot, n.note))} de la gamme</small></div>`,
        )
        .join('')}</div>
      ${type ? `<p class="why">${type.why}</p>` : ''}`;
  }

  const style = STYLES.find((s) => s.id === state.style);
  $('progression').innerHTML = style
    ? `<h3>${style.name} · ${style.progressionName}</h3>
       <p class="why">${style.tip}</p>
       <div class="prog-steps">${progressionChords(style)
         .map((c, i) => `<span class="step" data-step="${i}">${c ? c.name : '?'}</span>`)
         .join('')}</div>
       <button class="action" data-play-prog>${playing ? '■ Stop' : '▶ Jouer la progression'}</button>`
    : '';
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
              .map((l) => `<i style="--c:${FUNCTION_COLORS[intervalFunction(l)]}">${prettyInterval(l)}</i>`)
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
    .map(([l, s, n]) => `<tr><td style="color:${FUNCTION_COLORS[intervalFunction(l)]}">${prettyInterval(l)}</td><td>${s} case${s > 1 ? 's' : ''}</td><td>${n}</td></tr>`)
    .join('')}</table><p class="muted">Astuce : sur une même corde, une case = un demi-ton. La 9 = la 2 une octave plus haut, la 11 = la 4, la 13 = la 6.</p>`;
}

function render() {
  const chord = selectedChord();
  renderControls();
  renderFretboard(chord);
  renderChords(chord);
  renderMemo();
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
  const position = state.position === null ? null : currentPositions()[state.position];
  let midis;
  if (position) {
    midis = scaleNotesOnNeck(state.root, state.scale)
      .filter((n) => position.cells.has(cellKey(n)))
      .map((n) => n.midi);
  } else {
    const start = 45 + mod12(pitchClass(ROOTS[state.root]) - 9); // one octave from the root above A2
    midis = scaleNotesOnNeck(state.root, state.scale)
      .map((n) => n.midi)
      .filter((m) => m >= start && m <= start + 12);
  }
  sequence([...new Set(midis)].sort((a, b) => a - b));
}

function progressionChords(style) {
  const chords = familyChords();
  return style.progression.map((d) => chords.find((c) => c.degreeLabel === d));
}

let playing = null;
function togglePlayProgression() {
  if (playing) {
    clearTimeout(playing);
    playing = null;
    return render();
  }
  const style = STYLES.find((s) => s.id === state.style);
  const chords = progressionChords(style);
  let i = 0;
  const step = () => {
    const c = chords[i % chords.length];
    if (c) {
      strum(chordVoicing(c));
      state.chord = { kind: 'diatonic', degree: c.degreeLabel };
    }
    playing = setTimeout(step, 1600);
    render();
    document.querySelector(`[data-step="${i % chords.length}"]`)?.classList.add('now');
    i++;
  };
  step();
}

// ---------- Events ----------
$('scale').innerHTML = [...new Set(SCALE_ORDER.map((id) => SCALES[id].family))]
  .map(
    (fam) => `<optgroup label="${fam}">${SCALE_ORDER.filter((id) => SCALES[id].family === fam)
      .map((id) => `<option value="${id}">${SCALES[id].name}</option>`)
      .join('')}</optgroup>`,
  )
  .join('');

$('scale').addEventListener('change', (e) => {
  const scale = e.target.value;
  const system = SCALES[scale].intervals.length === 7 ? state.system : 'caged';
  set({ scale, system, position: null, chord: null, style: null });
});
$('colorByFunction').addEventListener('change', (e) => set({ colorByFunction: e.target.checked }));
$('playScale').addEventListener('click', playScale);
renderIntervalTable();

for (const id of ['labelMode', 'system', 'level']) {
  $(id).addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const patch = { [id]: b.dataset.value };
    if (id === 'system') patch.position = null;
    set(patch);
  });
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button, .step');
  if (!t) return;
  const d = t.dataset;
  if ('root' in d) set({ root: Number(d.root), position: null, chord: null });
  else if ('pos' in d) set({ position: d.pos === '' ? null : Number(d.pos) });
  else if ('style' in d) {
    const style = STYLES.find((s) => s.id === d.style);
    if (playing) togglePlayProgression();
    set(style ? { style: style.id, root: style.root, scale: style.scale, level: style.level, system: 'caged', position: null, chord: null } : { style: null });
  } else if ('degree' in d) {
    const same = state.chord?.kind === 'diatonic' && state.chord.degree === d.degree;
    set({ chord: same ? null : { kind: 'diatonic', degree: d.degree } });
    const chord = selectedChord();
    if (chord) strum(chordVoicing(chord));
  } else if ('type' in d) {
    // Build the formula on the selected chord's root, or on the key root.
    const root = selectedChord()?.root || ROOTS[state.root];
    set({ chord: { kind: 'memo', typeId: d.type, root } });
    strum(chordVoicing(selectedChord()));
  } else if ('playChord' in d) strum(chordVoicing(selectedChord()));
  else if ('clearChord' in d) set({ chord: null });
  else if ('playProg' in d) togglePlayProgression();
  else if ('step' in d) {
    const c = progressionChords(STYLES.find((s) => s.id === state.style))[Number(d.step)];
    if (c) {
      set({ chord: { kind: 'diatonic', degree: c.degreeLabel } });
      strum(chordVoicing(c));
    }
  }
});

render();
