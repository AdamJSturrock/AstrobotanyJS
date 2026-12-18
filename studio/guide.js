// The field guide: every family, by habitat, with what you have said about it so far.
import { FAMILIES, HABITATS, PLANETS } from '../src/index.js'
import { $, button, el } from './dom.js'
import { tally } from './store.js'

export function drawGuide({ mode, setMode, pick, current, world, setWorld }) {
  const root = $('guide'), find = el('input', { type: 'search', placeholder: `Search ${FAMILIES.size} families`, 'aria-label': 'Search families' }), list = el('div', { className: 'list' })
  const draw = () => {
    const w = world(), q = find.value.trim().toLowerCase(), hit = f => (!w || w.families.has(f.id)) && (!q || `${f.name} ${f.echo} ${f.about} ${HABITATS[f.habitat]}`.toLowerCase().includes(q)), out = []
    for (const [h, title] of Object.entries(HABITATS)) { const fs = [...FAMILIES.values()].filter(f => f.habitat === h && hit(f)); if (fs.length) out.push(el('h2', { textContent: title }), el('div', { className: 'families' }, fs.map(card))) }
    list.replaceChildren(...(out.length ? out : [el('p', { className: 'none', textContent: 'No family matches that.' })])); mark()
  }
  const card = f => { const t = tally(f.id), n = t.good + t.weak + t.broken, b = button('', () => pick(f.id), { title: `${f.name}. ${f.echo.startsWith('nothing') ? 'No cousin on Earth.' : `On Earth: ${f.echo}.`}`, 'data-family': f.id }); b.append(...[el('img', { src: `studio/thumbs/family-${f.id}.webp`, alt: '', loading: 'lazy', width: 72, height: 84, onerror: e => e.target.classList.add('missing') }), el('span', { textContent: f.name }), n ? el('i', { className: 'tally', title: `${t.good} good, ${t.weak} weak, ${t.broken} broken` }, ...['good', 'weak', 'broken'].map(k => { const s = el('b', { className: k }); s.style.flexGrow = t[k]; return s })) : null].filter(Boolean)); return b }
  const mark = () => root.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', b.dataset.family === current()))
  find.oninput = draw
  const choose = el('select', { 'aria-label': 'World', onchange: () => { const v = choose.value; setWorld(v === 'any' ? null : v === 'random' ? { random: Math.floor(Math.random() * 1e6) } : v); draw() } }, el('option', { value: 'any', textContent: 'Any world' }), ...Object.keys(PLANETS).map(n => el('option', { value: n, textContent: n })), el('option', { value: 'random', textContent: 'A random planet' }))
  const about = el('p', { className: 'world' })
  const showWorld = () => { const w = world(); choose.value = !w ? 'any' : PLANETS[w.name] ? w.name : 'random'; about.textContent = w ? `${w.title}: ${w.pigments.join(', ')}. ${w.families.size} families grow here.` : 'Every family, any colours.' }
  root.replaceChildren(el('h1', { textContent: 'AstrobotanyJS' }), el('div', { className: 'switch', role: 'tablist' }, ...[['grow', 'Grow'], ['review', 'Review'], ['field', 'Field']].map(([m, t]) => button(t, () => setMode(m), { role: 'tab', 'aria-selected': String(mode() === m), 'data-mode': m }))), el('div', { className: 'worldpick' }, choose, about), find, list)
  showWorld(); draw(); return { mark, draw: () => { showWorld(); draw() }, mode: () => root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode()))) }
}
