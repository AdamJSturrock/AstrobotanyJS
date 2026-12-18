// The editor panel: what the plant is made of, and every dial.
import { evolve, FAMILIES, genesOf, PALETTES, SKINS } from '../src/index.js'
import { FORMS } from '../src/core/skeleton.js'
import { STEMS } from '../src/parts/stems.js'
import { COVERS } from '../src/parts/covers.js'
import { GROWTHS } from '../src/parts/growths.js'
import { ORGANS } from '../src/parts/organs.js'
import { ROOTS } from '../src/parts/roots.js'
import { SEASONS } from '../src/motion.js'
import { $, button, el, metres, pretty, seed } from './dom.js'
import { bare } from './store.js'

const PART = { form: ['Skeleton', FORMS, 'shape'], stem: ['Stem', STEMS, 'shape'], tip: ['Heads', ORGANS, 'tips'], cover: ['Covering', COVERS, 'cover'], growth: ['Second growth', GROWTHS, 'growth'], roots: ['Roots', ROOTS, 'roots'], skin: ['Markings', SKINS, 'colour'] }
// Titles and order of the groups we know; any other group in GENES or a family's genes follows them, titled from its name.
const GROUPS = { shape: 'Shape', tips: 'Heads', cover: 'Covering', growth: 'Second growth', roots: 'Roots', life: 'Life', touch: 'Touch', light: 'Light', move: 'Movement' }, BUILT = ['shape', 'tips', 'cover', 'growth', 'roots']
const WHOLE = ['arms', 'tiers', 'tendrils', 'leaders', 'rootCount'], open = new Set(['Shape', 'Life', 'Light'])
export const pins = new Set()
/** Whole groups held through New species, by the names evolve() knows. */
export const keep = new Set()
const HOLD = { shape: ['structure'], tips: ['crowns'], cover: ['cover'], growth: ['growth'], roots: ['growth'], colour: ['pigment', 'skin'] }, held = g => HOLD[g] ?? ['temper']

/** api: { genome(), plant(genome, opts), stage, stats(), age(), setAge(v), sprout(), season(), setSeason(v), glide(i), download(), copyLink(), copyCode(), picture() } */
export function drawEditor(api) {
  const root = $('edit'), top = root.scrollTop, G = api.genome(), f = FAMILIES.get(G.family), genes = genesOf(f), stock = !f.build
  const change = (part, opts) => api.plant({ ...bare(G), ...part }, { frame: false, ...opts })
  const pin = (k, label) => { const b = button('', () => { pins.has(k) ? pins.delete(k) : pins.add(k); b.setAttribute('aria-pressed', String(pins.has(k))) }, { className: 'pin', title: `Hold ${label.toLowerCase()} when growing new species`, 'aria-label': `Hold ${label}`, 'aria-pressed': String(pins.has(k)) }); return b }
  const hold = (group, title) => { const on = () => held(group).every(k => keep.has(k)), b = button('', e => { e.preventDefault(); const was = on(); held(group).forEach(k => was ? keep.delete(k) : keep.add(k)); root.querySelectorAll('summary .pin').forEach(p => p.sync()) }, { className: 'pin', title: `Hold all of ${title.toLowerCase()} when growing new species`, 'aria-label': `Hold ${title}`, 'aria-pressed': String(on()) }); b.sync = () => b.setAttribute('aria-pressed', String(on())); return b }
  const slider = (label, min, max, value, step, set, { key, reset } = {}) => {
    const n = el('input', { type: 'number', className: 'num', min, max, step, value: +(+value).toFixed(2), 'aria-label': `${label}, number` }), r = el('input', { type: 'range', min, max, step, value, 'aria-label': label })
    r.oninput = () => { n.value = +(+r.value).toFixed(2); set(+r.value, true) }; r.onchange = () => set(+r.value, false); n.onchange = () => { const v = Math.max(min, Math.min(max, +n.value || 0)); r.value = v; n.value = v; set(v, false) }; if (reset != null) r.ondblclick = () => { r.value = n.value = reset; set(reset, false) }
    return el('div', { className: 'slider', title: reset != null ? 'Double-click to reset' : null }, key ? pin(key, label) : el('i'), el('span', { textContent: label }), r, n)
  }
  const fold = (title, group, ...kids) => { const s = el('summary', {}, group ? hold(group, title) : null, el('span', { textContent: title })); if (group) s.append(button('Re-roll', e => { e.preventDefault(); reroll(group) }, { className: 'dice', title: `New ${title.toLowerCase()} only` })); const d = el('details', { open: open.has(title) }, s, ...kids); d.ontoggle = () => d.open ? open.add(title) : open.delete(title); return d }
  const reroll = group => { const e = evolve(G, seed(), []), part = { genes: { ...G.genes } }; for (const k in genes) if (genes[k].group === group && !pins.has(k)) part.genes[k] = e.genes[k]; for (const k in PART) if (PART[k][2] === group && !pins.has(k) && usable(k)) part[k] = e[k]; if (group === 'colour') { part.palette = e.palette; part.hue = e.hue; part.skin = e.skin } change(part) }
  const usable = k => k === 'skin' || stock || (k === 'roots' && Object.keys(f.roots).some(r => r !== 'none'))
  const choice = k => { const [title, table] = PART[k]; return el('div', { className: 'choice' }, el('p', {}, pin(k, title), el('span', { textContent: title }), el('em', { textContent: pretty(G[k]) })), el('div', { className: 'parts', role: 'group', 'aria-label': title }, ...Object.keys(table).map(o => { const b = button('', () => change({ [k]: o }), { title: pretty(o), 'aria-label': pretty(o), 'aria-pressed': String(o === G[k]) }); b.append(el('img', { src: `studio/thumbs/part-${k}-${o}.webp`, alt: '', loading: 'lazy', width: 48, height: 52, onerror: e => { e.target.replaceWith(el('span', { textContent: pretty(o) })) } })); return b }))) }
  const gene = (k, g) => slider(g.label, g.low, g.high, G.genes[k], WHOLE.includes(k) ? 1 : 0.01, (v, draft) => change({ genes: { ...api.genome().genes, [k]: v } }, { record: !draft, draft }), { key: k, reset: g.default })
  // A family with its own build shows only the shape genes it sets; temperament, touch and any new group show for every plant.
  const ids = [...new Set([...Object.keys(GROUPS), ...Object.values(genes).map(g => g.group)])], groups = ids.map(id => [id, GROUPS[id] ?? pretty(id)]).map(([id, title]) => { const list = Object.entries(genes).filter(([, g]) => g.group === id && (stock || g.set || !BUILT.includes(id))), parts = Object.keys(PART).filter(k => PART[k][2] === id && usable(k)); return list.length || parts.length ? fold(title, id, ...parts.map(choice), ...(id === 'shape' ? [slider('Height', 0.2, 40, G.height, 0.1, (v, draft) => change({ height: v }, { frame: true, record: !draft, draft }), { key: 'height' })] : []), ...list.map(([k, g]) => gene(k, g))) : null })
  const now = api.stats()
  root.replaceChildren(
    el('p', { className: 'stats', textContent: `${(now.triangles / 1000).toFixed(0)}k triangles, ${metres(now.height)} tall, seed ${G.seed}` }), ...groups.filter(Boolean),
    fold('Colour', 'colour', el('div', { className: 'palettes' }, ...Object.entries(PALETTES).map(([name, p]) => button('', () => change({ palette: name, hue: 0 }), { title: name, 'aria-label': name, 'aria-pressed': String(name === G.palette) })).map((b, i) => { const p = Object.values(PALETTES)[i]; b.append(...['base', 'stem', 'disc', 'rim', 'glow'].map(k => { const s = el('i'); s.style.background = p[k]; return s })); return b })), slider('Hue', -180, 180, G.hue, 1, (v, draft) => change({ hue: v }, { record: !draft, draft }), { key: 'palette', reset: 0 }), choice('skin')),
    fold('Age and season', null, slider('Age', 0.02, 1, api.age(), 0.01, v => api.setAge(v), { reset: 1 }), slider('Season', 0, 4, api.season(), 0.01, v => api.setSeason(v), { reset: 1 }), el('div', { className: 'row' }, button('Watch it grow', api.sprout), ...SEASONS.map((s, i) => button(s, () => api.glide(i))))),
    el('div', { className: 'row takes' }, button('Download GLB', api.download), button('Save picture', api.picture), button('Copy link', api.copyLink), button('Copy code', api.copyCode)))
  root.scrollTop = top
}
