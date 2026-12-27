// Three short hints on a first visit, and the card of keys behind "?". Neither stops you from using the page.
import { $, button, el } from './dom.js'

const touch = matchMedia('(pointer: coarse)')
const STEPS = () => [
  ['Turn it round', touch.matches ? 'Drag the plant to turn it, pinch to come closer. It feels your finger.' : 'Drag the plant to turn it, scroll to come closer. It feels your pointer.', null],
  ['Roll for another', 'New plant grows a relative. Surprise me grows anything at all. Undo brings the last one back.', '#bar .main'],
  ['Make it yours', 'Find a plant by name, or change its shape, its look and its world.', touch.matches || innerWidth <= 900 ? '#tabs' : '#edit .groups'],
]
export function welcome(done) {
  $('hint')?.remove(); let i = 0; const steps = STEPS(), box = el('section', { id: 'hint', 'aria-label': 'First steps', 'aria-live': 'polite' })
  const end = () => { box.remove(); removeEventListener('click', opened, true); document.querySelectorAll('.pointed').forEach(e => e.classList.remove('pointed')); done?.() }
  // Opening a panel is the third hint already taken: the card must not lie over it.
  const opened = e => { if (e.target.closest?.('#tabs button')) end() }; addEventListener('click', opened, true)
  const draw = () => {
    const [title, text, at] = steps[i]; document.querySelectorAll('.pointed').forEach(e => e.classList.remove('pointed')); if (at) document.querySelector(at)?.classList.add('pointed')
    box.replaceChildren(el('b', { textContent: title }), el('p', { textContent: text }), el('div', { className: 'row' }, el('span', { className: 'dots', 'aria-label': `Step ${i + 1} of ${steps.length}` }, ...steps.map((_, k) => el('i', { className: k === i ? 'on' : null }))), i < steps.length - 1 ? button('Skip', end) : null, button(i < steps.length - 1 ? 'Next' : 'Start', () => ++i < steps.length ? draw() : end(), { className: 'main' })))
  }
  draw(); document.body.append(box); return end
}

const KEYS = [['The plant', [['Space', 'New plant of this family'], ['A', 'Surprise me: any plant'], ['V', 'Small change'], ['Z', 'Undo'], ['Shift Z', 'Redo'], ['C, held', 'See it as it was before'], ['[ and ]', 'Plant before, plant after'], ['K', 'Keep it'], ['T', 'Touch it'], ['E', 'Export a 3D file']]], ['The view', [['N', 'Next sky'], ['L', 'Plant lights'], ['P', 'Pause or play'], ['H', 'Hide every panel'], ['F', 'Fold Find'], ['G', 'Fold the settings'], ['1 to 5', 'Find, Shape, Look, World, Share'], ['/', 'Search'], ['?', 'This card'], ['Esc', 'Close, or see many side by side']]], ['Side by side', [['Arrows', 'Move'], ['Enter', 'Open it'], ['R', 'New ones']]], ['In the forest', [['W A S D', 'Walk (Shift to run)'], ['Q and E', 'Down and up']]]]
export function keysCard() {
  let d = $('keys'); if (!d) { d = el('dialog', { id: 'keys', 'aria-labelledby': 'keys-title', closedby: 'any' }); document.body.append(d); d.onclick = e => { if (e.target === d) d.close() } }
  d.replaceChildren(el('header', {}, el('h2', { id: 'keys-title', textContent: 'Keys' }), button('Close', () => d.close(), { className: 'close' })), el('div', { className: 'keylist' }, ...KEYS.map(([t, rows]) => el('section', {}, el('h3', { textContent: t }), el('dl', {}, ...rows.flatMap(([k, what]) => [el('dt', {}, el('kbd', { textContent: k })), el('dd', { textContent: what })]))))))
  if (!d.open) d.showModal()
}
