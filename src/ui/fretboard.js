// Draws the fretboard as an SVG. It only knows how to draw "markers";
// what to show and how to label it is decided by app.js.
import { TUNING, FRET_COUNT, cellKey } from '../theory/fretboard.js';
import { prettyNote } from '../theory/tunings.js';

const W = 1200;
const H = 250;
const OPEN_W = 64; // space left of the nut for open strings
const TOP = 30;
const BOTTOM = 210;
const INLAYS = [3, 5, 7, 9, 15];

// Real frets get narrower; we mix real and even spacing so high frets stay readable.
const real = (f) => 1 - 2 ** (-f / 12);
export function fretX(f) {
  const t = 0.5 * (real(f) / real(FRET_COUNT)) + 0.5 * (f / FRET_COUNT);
  return OPEN_W + t * (W - OPEN_W - 10);
}
// Centre of the space where you press a fret (open strings sit left of the nut).
const noteX = (f) => (f === 0 ? OPEN_W / 2 + 6 : (fretX(f - 1) + fretX(f)) / 2);
// High E on top, like a tab.
const stringY = (s) => BOTTOM - (s * (BOTTOM - TOP)) / 5;

const svgEl = (tag, attrs = {}) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  return el;
};

/** Draw the static neck once and return a function to draw markers on it. */
export function createFretboard(container, onNoteClick) {
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, class: 'fretboard', role: 'img' });
  svg.innerHTML = `
    <defs>
      <linearGradient id="wood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#4a2c1a"/><stop offset="0.5" stop-color="#3a2113"/><stop offset="1" stop-color="#2b170d"/>
      </linearGradient>
      <pattern id="grain" width="220" height="12" patternUnits="userSpaceOnUse">
        <path d="M0 6 Q55 2 110 6 T220 6" stroke="#000" stroke-opacity=".18" fill="none"/>
      </pattern>
    </defs>`;
  const neckTop = TOP - 14;
  const neckH = BOTTOM - TOP + 28;
  svg.append(
    svgEl('rect', { x: OPEN_W, y: neckTop, width: W - OPEN_W - 10, height: neckH, class: 'neck' }),
    ...['wood', 'grain'].map((id) =>
      svgEl('rect', { x: OPEN_W, y: neckTop, width: W - OPEN_W - 10, height: neckH, fill: `url(#${id})`, class: 'wood' }),
    ),
  );
  // Inlays.
  const mid = (TOP + BOTTOM) / 2;
  for (const f of INLAYS) svg.append(svgEl('circle', { cx: noteX(f), cy: mid, r: 7, class: 'inlay' }));
  for (const dy of [-36, 36]) svg.append(svgEl('circle', { cx: noteX(12), cy: mid + dy, r: 7, class: 'inlay' }));
  // Nut and frets.
  svg.append(svgEl('rect', { x: OPEN_W - 5, y: neckTop, width: 7, height: neckH, class: 'nut' }));
  for (let f = 1; f <= FRET_COUNT; f++) {
    svg.append(svgEl('rect', { x: fretX(f) - 1, y: neckTop, width: 2, height: neckH, class: 'fret' }));
    const num = svgEl('text', { x: noteX(f), y: H - 8, class: 'fret-number' });
    num.textContent = f;
    svg.append(num);
  }
  // Strings: thicker for low strings.
  const stringNames = TUNING.map((t, s) => {
    const y = stringY(s);
    svg.append(svgEl('line', { x1: 26, x2: W - 10, y1: y, y2: y, class: 'string', 'stroke-width': 2.4 - s * 0.3 }));
    const name = svgEl('text', { x: 2, y: y + 4, class: 'string-name' });
    svg.append(name);
    return name;
  });

  const layer = svgEl('g', { class: 'markers' });
  svg.append(layer);
  container.replaceChildren(svg);

  layer.addEventListener('click', (e) => {
    const g = e.target.closest('.marker');
    if (!g || g.dataset.midi === '') return;
    g.classList.remove('pulse');
    void g.getBBox(); // restart the animation
    g.classList.add('pulse');
    onNoteClick(Number(g.dataset.midi));
  });

  /**
   * markers: [{ string, fret, midi, text, color, title, style }]
   * style: 'full' | 'ghost' (scale note not in the chord) | 'faded' (outside position) | 'outside' (chord note outside the scale)
   */
  /** Scroll the neck (on small screens) so that a fret is centred. */
  function focus(fret) {
    const scroller = container.parentElement;
    if (scroller.scrollWidth <= scroller.clientWidth) return;
    const x = (noteX(fret) / W) * svg.clientWidth;
    scroller.scrollTo({ left: x - scroller.clientWidth / 2, behavior: 'smooth' });
  }

  function draw(markers) {
    stringNames.forEach((el, s) => (el.textContent = prettyNote(TUNING[s].name)));
    layer.replaceChildren(
      ...markers.map((m) => {
        const g = svgEl('g', {
          class: `marker ${m.style}`,
          transform: `translate(${noteX(m.fret)} ${stringY(m.string)})`,
          'data-midi': m.midi,
          'data-cell': cellKey(m),
          style: `--c:${m.color}`,
        });
        const title = svgEl('title');
        title.textContent = m.title;
        const text = svgEl('text', { class: m.text.length > 3 ? 'longer' : m.text.length > 2 ? 'long' : '' });
        text.textContent = m.text;
        g.append(title, svgEl('circle', { r: 13 }), text);
        return g;
      }),
    );
  }

  /** Light up the note to play now (null = none). */
  function highlight(cell) {
    layer.querySelector('.now')?.classList.remove('now');
    if (cell) layer.querySelector(`[data-cell="${cellKey(cell)}"]`)?.classList.add('now');
  }

  return { draw, focus, highlight };
}
