// Tuner panel: microphone + pitch detection, standard and alternate tunings.
import { TUNINGS, noteToMidi, prettyNote, centsOff, nearestString } from '../theory/tunings.js';
import { ROOTS, noteName } from '../theory/notes.js';
import { listen } from '../audio/pitch.js';
import { playNote } from '../audio/guitar.js';

const IN_TUNE = 5; // cents
const median = (xs) => [...xs].sort((a, b) => a - b)[xs.length >> 1];

export function createTuner(root) {
  let tuningId = 'standard';
  try {
    const saved = localStorage.getItem('shredder-tuning');
    if (TUNINGS.some((t) => t.id === saved)) tuningId = saved;
  } catch {
    // Storage unavailable: start on standard tuning.
  }
  let target = null; // string index chosen by the player, null = auto
  let stop = null;
  let recent = []; // last detected frequencies, smoothed with a median
  let silent = 0;

  const tuning = () => TUNINGS.find((t) => t.id === tuningId);

  root.innerHTML = `
    <div class="panel-head">
      <h2>Accordeur</h2>
      <button class="action" data-mic>Activer le micro</button>
    </div>
    <label class="control">
      <span class="control-label">Accordage</span>
      <select data-tuning></select>
    </label>
    <p class="why" data-tip></p>
    <div class="tuner-display">
      <div class="tuner-note" data-note>–</div>
      <div class="tuner-meter"><span class="tuner-zero"></span><span class="tuner-needle" data-needle></span></div>
      <div class="tuner-scale"><span>−50</span><span>0</span><span>+50</span></div>
      <p class="tuner-msg" data-msg>Active le micro puis joue une corde à vide.</p>
    </div>
    <div class="tuner-strings" data-strings></div>
    <p class="muted">Touche une corde pour entendre sa note et la viser. Retouche-la pour revenir en détection auto.</p>`;

  const $ = (sel) => root.querySelector(sel);
  const select = $('[data-tuning]');

  /** Write the note names again, for example after a change of language. */
  function refresh() {
    select.innerHTML = TUNINGS.map((t) => `<option value="${t.id}">${t.name} · ${t.notes.map(prettyNote).join(' ')}</option>`).join('');
    select.value = tuningId;
    renderStrings();
  }

  function renderStrings(active = null, ok = false) {
    $('[data-tip]').textContent = tuning().tip;
    $('[data-strings]').innerHTML = tuning()
      .notes.map((n, s) => {
        const cls = [s === target && 'target', s === active && 'active', s === active && ok && 'ok'].filter(Boolean).join(' ');
        return `<button data-string="${s}" class="${cls}"><small>${6 - s}</small>${prettyNote(n)}</button>`;
      })
      .join('');
  }

  function reset(msg) {
    recent = [];
    $('[data-note]').textContent = '–';
    $('[data-needle]').style.left = '50%';
    $('[data-needle]').className = 'tuner-needle';
    $('[data-msg]').textContent = msg;
    renderStrings();
  }

  function show(freq) {
    if (!freq) {
      if (++silent === 8) reset('Joue une corde à vide…'); // keep the last reading for a short moment
      return;
    }
    silent = 0;
    recent = [...recent.slice(-4), freq];
    const f = median(recent);
    const string = target ?? nearestString(f, tuning()).string;
    const note = tuning().notes[string];
    const cents = centsOff(f, noteToMidi(note));
    const ok = Math.abs(cents) < IN_TUNE;
    const played = noteName(ROOTS[((Math.round(12 * Math.log2(f / 440)) % 12) + 21) % 12]);
    const semis = Math.round(Math.abs(cents) / 100);

    $('[data-note]').textContent = prettyNote(note);
    $('[data-needle]').style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
    $('[data-needle]').className = `tuner-needle ${ok ? 'ok' : 'off'}`;
    $('[data-msg]').innerHTML = ok
      ? '<b class="good">Juste ✓</b>'
      : `<b>${cents < 0 ? 'Trop bas : tends la corde' : 'Trop haut : détends la corde'}</b> ${
          semis ? `(≈ ${semis} demi-ton${semis > 1 ? 's' : ''})` : `(${cents > 0 ? '+' : ''}${Math.round(cents)} cents)`
        }<br><small>Tu joues ${played} · ${f.toFixed(1)} Hz</small>`;
    renderStrings(string, ok);
  }

  async function toggleMic() {
    const btn = $('[data-mic]');
    if (stop) {
      stop();
      stop = null;
      btn.textContent = 'Activer le micro';
      return reset('Micro coupé.');
    }
    btn.disabled = true; // no double start while the permission prompt is open
    try {
      stop = await listen(show);
      btn.textContent = '■ Couper le micro';
      $('[data-msg]').textContent = 'Joue une corde à vide…';
    } catch (err) {
      $('[data-msg]').textContent =
        err && err.name === 'NotAllowedError'
          ? 'Micro refusé. Sur iPhone : Réglages › Safari › Micro, puis recharge la page.'
          : 'Micro indisponible sur cet appareil ou ce navigateur.';
    }
    btn.disabled = false;
  }

  select.addEventListener('change', () => {
    tuningId = select.value;
    target = null;
    try {
      localStorage.setItem('shredder-tuning', tuningId);
    } catch {
      // Storage unavailable: the choice just isn't remembered.
    }
    renderStrings();
  });
  root.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if ('mic' in b.dataset) toggleMic();
    if ('string' in b.dataset) {
      const s = Number(b.dataset.string);
      target = target === s ? null : s;
      if (target !== null) playNote(noteToMidi(tuning().notes[s]));
      renderStrings();
    }
  });
  // Release the microphone when the page is hidden or the panel closed.
  const release = () => stop && toggleMic();
  document.addEventListener('visibilitychange', () => document.hidden && release());

  refresh();
  return { release, refresh };
}
