// Choosing a planet out of forty: a list in groups with a picture of each sky, a search box that also understands "ice", "red star" or "coral",
// and, for the one you are on, what it is and why its plants look as they do. One function, one element; it needs nothing else of the Studio.
import { PLANETS } from '../src/index.js'
import { button, el } from './dom.js'

// What is known of each world is 80 KB of words and places: fetched when somebody opens the list, or is on a world.
let biomesOf, planetGroups, sceneOf, coming = null; const lore = () => coming ??= import('../src/planets/index.js').then(m => { ({ biomesOf, planetGroups, sceneOf } = m) }, e => { coming = null; throw e })
const facts = new Map(), fact = n => { if (!facts.has(n)) facts.set(n, sceneOf(n)); return facts.get(n) }
/** A small picture of a world: its sky, its sun and its ground. */
const swatch = s => { const e = el('span', { className: 'wp-sky', 'aria-hidden': 'true' }), sun = s.star?.color ? `radial-gradient(circle at 70% 32%, ${s.star.color} ${4 + Math.min(4, s.star.size) * 3}%, transparent ${8 + Math.min(4, s.star.size) * 5}%), ` : 'radial-gradient(circle at 26% 30%, #fff9 0 2%, transparent 4%), radial-gradient(circle at 64% 22%, #fff7 0 2%, transparent 4%), '; e.style.background = `${sun}radial-gradient(130% 70% at 45% 122%, ${s.colours.rock} 64%, transparent 66%), linear-gradient(${s.sky.zenith}, ${s.sky.horizon} 78%)`; return e }
const words = n => { const s = fact(n); return [n, s.about, s.why, s.chemistry, s.rock, s.liquid?.name, s.weather.join(' '), s.star?.color ? '' : 'dark no sun', ...biomesOf(n).map(b => b.name)].join(' ').toLowerCase() }
const NONE = { star: { color: '#fff4e4', size: 1 }, sky: { zenith: '#6d7bad', horizon: '#c9b26b' }, colours: { rock: '#5b7a5a' } }

/** worldPicker({ world, setWorld }) -> { node, draw }. world() gives the world in use or null; setWorld takes a name, { random: seed } or null, as in studio/main.js. */
export function worldPicker({ world, setWorld }) {
  const find = el('input', { type: 'search', placeholder: 'Search worlds', 'aria-label': 'Search worlds' }), list = el('div', { className: 'wp-list' }), now = el('span', { className: 'wp-now' }), pic = el('span'), about = el('p', { className: 'world' }), open = el('details', { className: 'wp' }, el('summary', { 'aria-label': 'Choose a world' }, pic, now), find, list)
  const choose = v => { setWorld(v); open.open = false; find.value = ''; draw() }
  const card = (title, say, s, v, on) => { const b = button('', () => choose(v), { className: 'wp-card', 'aria-pressed': String(on) }); b.append(swatch(s), el('span', { className: 'wp-text' }, el('b', { textContent: title }), el('small', { textContent: say }))); return b }
  function cards() {
    if (!sceneOf) { list.replaceChildren(el('p', { className: 'none', textContent: 'Fetching the worlds...' })); return void lore().then(cards, () => list.replaceChildren(el('p', { className: 'none', textContent: 'The worlds did not load. Close this and open it again.' }))) }
    const q = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), w = world(), hits = n => q.every(x => words(n).includes(x)), kids = []
    if (!q.length) kids.push(el('div', { className: 'wp-grid' }, card('Any world', 'Every family, any colours', NONE, null, !w), card('A random planet', 'One nobody has seen', { ...NONE, star: { color: null }, sky: { zenith: '#14182a', horizon: '#3a3f66' } }, { random: Math.floor(Math.random() * 1e6) }, !!w && !PLANETS[w.name])))
    for (const g of planetGroups()) { const names = g.planets.filter(hits); if (names.length) kids.push(el('h3', { textContent: g.name }), el('div', { className: 'wp-grid' }, ...names.map(n => card(n, fact(n).about, fact(n), n, w?.name === n)))) }
    list.replaceChildren(...(kids.length ? kids : [el('p', { className: 'none', textContent: 'No world like that. Try "ice", "red", "coral" or "storm".' })]))
  }
  function draw() {
    const w = world(); if (w && !sceneOf) lore().then(draw, () => {}); const s = w && sceneOf?.(w.planet ?? w); now.replaceChildren(el('b', { textContent: w ? w.title ?? w.name : 'Any world' }), el('small', { textContent: w ? s?.about ?? '' : `Choose a planet: ${Object.keys(PLANETS).length} of them` })); pic.replaceChildren(swatch(s ?? NONE))
    about.replaceChildren(...(w && !s ? [] : w ? [el('span', { textContent: s.why }), el('span', { className: 'wp-places', textContent: `Places: ${biomesOf(w.planet ?? w).map(b => b.name.toLowerCase()).join(', ')}.` })] : ['Every family, any colours.'])); if (open.open) cards()
  }
  find.oninput = cards; find.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); if (find.value) { find.value = ''; cards() } else open.open = false } }
  open.ontoggle = () => { if (open.open) cards() }
  draw(); return { node: el('div', { className: 'worldpick' }, open, about), draw }
}
