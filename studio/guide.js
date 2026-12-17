// The field guide: every family, by habitat, with what you have said about it so far.
import { FAMILIES, HABITATS } from '../src/index.js'
import { $, button, el } from './dom.js'
import { tally } from './store.js'

export function drawGuide({ mode, setMode, pick, current }) {
  const root = $('guide'), find = el('input', { type: 'search', placeholder: `Search ${FAMILIES.size} families`, 'aria-label': 'Search families' }), list = el('div', { className: 'list' })
  const draw = () => {
    const q = find.value.trim().toLowerCase(), hit = f => !q || `${f.name} ${f.echo} ${f.about} ${HABITATS[f.habitat]}`.toLowerCase().includes(q), out = []
    for (const [h, title] of Object.entries(HABITATS)) { const fs = [...FAMILIES.values()].filter(f => f.habitat === h && hit(f)); if (fs.length) out.push(el('h2', { textContent: title }), el('div', { className: 'families' }, fs.map(card))) }
    list.replaceChildren(...(out.length ? out : [el('p', { className: 'none', textContent: 'No family matches that.' })])); mark()
  }
  const card = f => { const t = tally(f.id), n = t.good + t.weak + t.broken, b = button('', () => pick(f.id), { title: `${f.name}. ${f.echo.startsWith('nothing') ? 'No cousin on Earth.' : `On Earth: ${f.echo}.`}`, 'data-family': f.id }); b.append(...[el('img', { src: `studio/thumbs/family-${f.id}.webp`, alt: '', loading: 'lazy', width: 72, height: 84, onerror: e => e.target.classList.add('missing') }), el('span', { textContent: f.name }), n ? el('i', { className: 'tally', title: `${t.good} good, ${t.weak} weak, ${t.broken} broken` }, ...['good', 'weak', 'broken'].map(k => { const s = el('b', { className: k }); s.style.flexGrow = t[k]; return s })) : null].filter(Boolean)); return b }
  const mark = () => root.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', b.dataset.family === current()))
  find.oninput = draw
  root.replaceChildren(el('h1', { textContent: 'AstrobotanyJS' }), el('div', { className: 'switch', role: 'tablist' }, ...[['grow', 'Grow'], ['review', 'Review']].map(([m, t]) => button(t, () => setMode(m), { role: 'tab', 'aria-selected': String(mode() === m), 'data-mode': m }))), find, list)
  draw(); return { mark, draw, mode: () => root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode()))) }
}
