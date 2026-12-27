// The leaf library: put any of its leaves on the plant on show. Its own leaves are one tap away, and then nothing of this is in the plant.
// The names and the code that draws the little pictures come when the panel opens; the worker fetches its part when a plant first wears one.
// In studio/panels.js:
//   addPanel({ id: 'leaves', group: 'shape', title: 'Leaf library', about: '300 leaves for any plant', keywords: 'leaf leaves foliage swap replace glass crystal metal feather moth eye fern maple fold night curl touch', build: from(() => import('./panels/leaves.js')) })
import { action, chips, note, slider, toggle } from '../controls.js'
import { button, el } from '../dom.js'

const NAMES = { magic: 'Magic', crystal: 'Crystal', water: 'Water', flesh: 'Flesh', sky: 'Sky', machine: 'Machine', desert: 'Desert', earth: 'Earth-like' }
let shelf = 'magic', L = null
const pictures = new Map() // id -> canvas, drawn once
const fetched = () => Promise.all([import('../../src/leaf/library.js'), import('../../src/leaf/leaf.js'), import('../../src/leaf/draw.js')]).then(([a, b, c]) => ({ ...a, ...b, ...c }))
/** What the genome says: { id, size, colours }. */
const worn = g => { const w = g.leaf; return { id: 'own', size: 1, colours: 'plant', ...(typeof w === 'string' ? { id: w } : w?.outline ? { id: 'custom', ...(w.colours ? { colours: w.colours } : {}) } : w) } }

function picture(spec) {
  let c = pictures.get(spec.id); if (!c) { c = el('canvas', { width: 96, height: 112 }); pictures.set(spec.id, c); c.draw = () => { c.draw = null; const p = L.leafPicture(L.leafPrint(spec, { level: 1 }), { size: [96, 112], back: [0.042, 0.04, 0.037] }), im = new ImageData(96, 112); for (let i = 0; i < 96 * 112; i++) { for (let k = 0; k < 3; k++) im.data[i * 4 + k] = p.rgb[i * 3 + k]; im.data[i * 4 + 3] = 255 } c.getContext('2d').putImageData(im, 0, 0) } } return c
}
/** Draws one picture at a time, those on screen first, so the page never stalls. */
function painter() {
  const queue = []; let on = false; const next = () => { const c = queue.shift(); if (!c) return on = false; on = true; if (c.near) c.draw?.(); setTimeout(next) }
  const seen = new IntersectionObserver(list => { for (const e of list) { e.target.near = e.isIntersecting; if (e.isIntersecting && e.target.draw) queue.push(e.target) } if (!on) next() }, { rootMargin: '200px' }); return { watch: c => seen.observe(c), stop: () => seen.disconnect() }
}

export async function build(host, api) {
  try { L ??= await fetched() } catch { host.replaceChildren(note('The leaves did not load. Check the connection and open this again.')); return }
  const g = api.genome(), now = worn(g); if (L.LEAVES[now.id]) shelf = L.LEAVES[now.id].group
  const wear = (part, options) => { const w = { ...worn(api.genome()), ...part }, base = api.genome().leaf; api.change({ leaf: w.id === 'own' ? undefined : w.id === 'custom' ? { ...base, scale: w.size, colours: w.colours } : w.size === 1 && w.colours === 'plant' ? w.id : { id: w.id, size: w.size, colours: w.colours } }, options) }
  const gene = (k, v, options) => { const genes = { ...api.genome().genes }; if (v) genes[k] = v; else delete genes[k]; api.change({ genes }, options) }
  const paint = painter(), tiles = el('div', { className: 'tiles', role: 'group', 'aria-label': 'Leaves' }), say = note(''), quick = el('div', {}), dials = el('div', {}), groups = el('div', {})
  const mark = () => {
    const w = worn(api.genome()), n = api.mesh()?.worn; for (const b of tiles.children) b.setAttribute('aria-pressed', String(b.dataset.choice === w.id))
    say.textContent = w.id === 'own' ? 'It has its own leaves.' : n && !n.count ? 'This plant has no leaves to change. Try a tree, a palm or a rosette.' : n ? `${n.count} ${n.count === 1 ? 'leaf' : 'leaves'} changed.` : ''
    quick.replaceChildren(chips('Which leaf', [['own', 'Its own'], ['match', 'What suits it'], ['random', 'Any leaf']], w.id.startsWith('random') ? 'random' : w.id, id => wear({ id: id === 'random' ? `random:${Math.floor(Math.random() * 1e6)}` : id })))
    const q = api.genome().genes; dials.replaceChildren(...(w.id === 'own' ? [] : [slider('Leaf size', { min: 0.4, max: 2.5, value: w.size, step: 0.05, reset: 1, set: (size, draft) => wear({ size }, { draft }) }), toggle('Its own colours', 'Off: the leaf takes the colours of the plant', w.colours === 'own', on => wear({ colours: on ? 'own' : 'plant' }))]),
      slider('Fold at night', { value: q.leafFold ?? 0, reset: 0, about: 'Leaves hang and close when the sky is Night', set: (v, draft) => gene('leafFold', v, { draft }) }), slider('Curl at a touch', { value: q.leafCurl ?? 0, reset: 0, about: 'Tips roll up where you touch it', set: (v, draft) => gene('leafCurl', v, { draft }) }), ...(q.leafCurl > 0 ? [action('hand', 'Touch it', 'See the leaves curl', () => api.stage.poke())] : []))
  }
  const fill = () => {
    groups.replaceChildren(chips('Kind of leaf', L.LEAF_GROUPS.map(k => [k, NAMES[k]]), shelf, k => { shelf = k; fill(); mark() }))
    tiles.replaceChildren(...Object.values(L.LEAVES).filter(s => s.group === shelf).map(s => { const c = picture(s), b = button('', () => wear({ id: s.id }), { title: s.name, 'data-choice': s.id }); c.className = 'pic'; c.setAttribute('aria-hidden', 'true'); b.append(c, el('span', { className: 'cap' }, el('b', { textContent: s.name }))); paint.watch(c); return b }))
  }
  fill(); mark(); host.replaceChildren(quick, say, groups, tiles, dials); return { refresh: mark, leave: paint.stop }
}
