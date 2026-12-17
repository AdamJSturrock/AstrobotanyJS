import { cross, evolve, FAMILIES, genesOf, HABITATS, PALETTES, resolve, SKINS, vary } from '../src/index.js'
import { FORMS } from '../src/core/skeleton.js'
import { STEMS } from '../src/parts/stems.js'
import { COVERS } from '../src/parts/covers.js'
import { GROWTHS } from '../src/parts/growths.js'
import { ORGANS } from '../src/parts/organs.js'
import { createPlant, setAge } from '../src/three/plant.js'
import { setSeason } from '../src/three/material.js'
import { ROOTS } from '../src/parts/roots.js'
import { SEASONS } from '../src/motion.js'
import { createStage, SCENES } from './stage.js'

const $ = id => document.getElementById(id), el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); for (const k in props) if (k.includes('-')) e.setAttribute(k, props[k]); e.append(...kids.filter(k => k != null)); return e }
const say = (t, ms = 2600) => { $('note').textContent = t; $('note').classList.add('on'); clearTimeout(say.t); say.t = setTimeout(() => $('note').classList.remove('on'), ms) }
const pretty = s => s[0].toUpperCase() + s.slice(1).replace(/([A-Z])/g, ' $1').toLowerCase()

// Growing happens in a worker; only the newest request is shown.
const worker = new Worker(new URL('./grower.js', import.meta.url), { type: 'module' }); let ticket = 0, busy = false, queued = null
const waiting = new Map(); worker.onmessage = ({ data }) => { waiting.get(data.id)?.(data); waiting.delete(data.id) }; worker.onerror = e => say('This plant could not grow. Press Space for another.', 6000)
const growAway = (genome, options) => new Promise((ok, no) => { const id = ++ticket; waiting.set(id, r => r.error ? no(new Error(r.error)) : ok(r.d)); worker.postMessage({ id, genome, options }) })

const keep = new Set(), past = [], shelf = JSON.parse(localStorage.getItem('astrobotany.shelf') ?? '[]'); let G = null, stage, scene = 'Studio', stats = {}, tab = 'families'
const strip = g => { const { name, ...rest } = g; return rest }
const encode = g => btoa(unescape(encodeURIComponent(JSON.stringify(strip(g))))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), decode = s => JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/')))))
const seed = () => Math.floor(Math.random() * 1e6)

async function plant(genome, { frame = true, record = true, draft = false } = {}) {
  if (record && G) { past.push(G); if (past.length > 60) past.shift() }
  G = resolve(genome); if (busy) { queued = { frame, draft }; return } busy = true; document.body.classList.add('growing')
  try {
    let next = { frame, draft }
    while (next) { const want = next, g = G; queued = null; const d = await growAway(g, { detail: want.draft ? 0.35 : 1 }); { const m = createPlant(d); setAge(m, age); stage.show(m, want.frame) }; stats = { triangles: d.triangles, height: d.height }; next = queued }
  } catch (e) { console.error(e); say('This plant could not grow. Press Space for another.', 6000) } finally { busy = false; document.body.classList.remove('growing') }
  label(); if (!draft) { edit(); guideMark(); history.replaceState(null, '', '#g=' + encode(G)) }
}
function label() {
  const f = FAMILIES.get(G.family), p = typeof G.palette === 'string' ? PALETTES[G.palette] : G.palette
  $('latin').textContent = G.name.latin; $('common').textContent = `${G.name.common}, ${f.name.toLowerCase()}`; $('about').textContent = f.about
  for (const [k, v] of [['--a', p.disc], ['--b', p.glow], ['--c', p.rim]]) document.documentElement.style.setProperty(k, v)
}

const newSpecies = () => plant(evolve(G, seed(), [...keep])), anything = () => plant({ seed: seed() })
function guide() {
  const root = $('guide'); root.replaceChildren(el('h1', { textContent: 'AstrobotanyJS' }))
  for (const [h, title] of Object.entries(HABITATS)) {
    const list = [...FAMILIES.values()].filter(f => f.habitat === h); if (!list.length) continue
    root.append(el('h2', { textContent: title }), el('div', { className: 'families' }, ...list.map(f => { const b = el('button', { type: 'button', title: f.echo.startsWith('nothing') ? `${f.name}. No cousin on Earth.` : `${f.name}. On Earth: ${f.echo}.`, onclick: () => plant({ family: f.id, seed: seed() }) }, el('img', { src: `studio/thumbs/family-${f.id}.webp`, alt: '', loading: 'lazy', width: 72, height: 84 }), el('span', { textContent: f.name })); b.dataset.family = f.id; return b })))
  }
}
const guideMark = () => document.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', b.dataset.family === G.family))

const PART = { form: ['Skeleton', FORMS, 'structure'], stem: ['Stem', STEMS, 'structure'], cover: ['Covering', COVERS, 'cover'], tip: ['Heads', ORGANS, 'crowns'], growth: ['Second growth', GROWTHS, 'growth'], roots: ['Roots', ROOTS, 'growth'], skin: ['Markings', SKINS, 'skin'] }
const GROUPS = { shape: 'Shape', tips: 'Heads', cover: 'Covering', growth: 'Second growth', life: 'Life', light: 'Light', move: 'Movement', roots: 'Roots' }
let age = 1, year = 1, solid = 1, growing = 0, glide = null
const sprout = () => { growing = 1; age = 0.02; setAge(stage.plant, age) }
const open = new Set(['Life', 'Light'])
function edit() {
  const root = $('edit'), top = root.scrollTop, f = FAMILIES.get(G.family), genes = genesOf(f), stock = !f.build
  const slider = (label, min, max, value, step, set) => { const out = el('output', { textContent: +value.toFixed(2) }), i = el('input', { type: 'range', min, max, step, value, 'aria-label': label }); i.oninput = () => { out.textContent = +(+i.value).toFixed(2); set(+i.value, true) }; i.onchange = () => set(+i.value, false); return el('label', { className: 'slider' }, el('span', { textContent: label }), i, out) }
  const fold = (title, ...kids) => { const d = el('details', { open: open.has(title) }, el('summary', { textContent: title }), ...kids); d.ontoggle = () => d.open ? open.add(title) : open.delete(title); return d }
  const choice = key => { const [title, table] = PART[key], s = el('select', { onchange: () => plant({ ...strip(G), [key]: s.value }, { frame: false }) }, ...Object.keys(table).map(k => el('option', { value: k, textContent: pretty(k), selected: k === G[key] }))); return el('label', { className: 'pick' }, el('span', { textContent: title }), s) }
  const gene = (k, g) => slider(g.label, g.low, g.high, G.genes[k], ['arms', 'tiers', 'tendrils', 'leaders', 'rootCount'].includes(k) ? 1 : 0.01, (v, draft) => plant({ ...strip(G), genes: { ...G.genes, [k]: v } }, { frame: false, record: !draft, draft }))
  const used = Object.entries(genes).filter(([, g]) => stock || g.set || ['life', 'light', 'move'].includes(g.group)), custom = [...new Set(used.map(([, g]) => g.group))]
  root.replaceChildren(
    el('div', { className: 'scenes', role: 'group', 'aria-label': 'Scene' }, ...Object.keys(SCENES).map(s => el('button', { type: 'button', textContent: s, 'aria-pressed': s === scene, onclick: () => { scene = s; stage.look(s); edit() } }))),
    el('div', { className: 'picks' }, ...(stock ? ['form', 'stem', 'cover', 'tip', 'growth', 'roots', 'skin'] : ['skin']).map(choice)),
    slider('Height', 0.2, 40, G.height, 0.1, (v, draft) => plant({ ...strip(G), height: v }, { record: !draft, draft })),
    ...custom.map(c => fold(GROUPS[c] ?? pretty(c), ...used.filter(([, g]) => g.group === c).map(([k, g]) => gene(k, g)))),
    fold('Colour', el('div', { className: 'palettes' }, ...Object.entries(PALETTES).map(([name, p]) => el('button', { type: 'button', title: name, 'aria-label': name, 'aria-pressed': name === G.palette, onclick: () => plant({ ...strip(G), palette: name, hue: 0 }, { frame: false }) }, ...['base', 'stem', 'disc', 'rim', 'glow'].map(k => { const i = el('i'); i.style.background = p[k]; return i })))), slider('Hue', -180, 180, G.hue, 1, (v, draft) => plant({ ...strip(G), hue: v }, { frame: false, record: !draft, draft }))),
    fold('Age and season', slider('Age', 0.02, 1, age, 0.01, v => { age = v; growing = 0; setAge(stage.plant, v) }), slider('Season', 0, 4, year, 0.01, v => { year = v; setSeason(v) }), el('div', { className: 'takes' }, el('button', { type: 'button', textContent: 'Watch it grow', onclick: sprout }), ...SEASONS.map((s, i) => el('button', { type: 'button', textContent: s, onclick: () => { glide = i } })))),
    fold('The whole scene', slider('Ground', 0, 1, solid, 0.01, v => { solid = v; stage.ground(v) }), slider('Current', 0, 2.5, stage.world.strength.value, 0.01, v => stage.world.strength.value = v), slider('Speed', 0, 2.5, stage.world.speed.value, 0.01, v => stage.world.speed.value = v), slider('Glow', 0, 6, stage.world.glow.value, 0.01, v => stage.world.glow.value = v), slider('Travelling light', 0, 1, stage.world.pulse.value, 0.01, v => stage.world.pulse.value = v)),
    el('div', { className: 'takes' }, el('button', { type: 'button', textContent: 'Download GLB', onclick: download }), el('button', { type: 'button', textContent: 'Copy link', onclick: () => navigator.clipboard.writeText(location.href).then(() => say('Link copied')) }), el('button', { type: 'button', textContent: 'Copy code', onclick: () => navigator.clipboard.writeText(`import { createPlant } from 'astrobotanyjs/three/index'\n\nscene.add(createPlant(${JSON.stringify(strip(G))}))`).then(() => say('Code copied')) })),
    el('p', { className: 'stats', textContent: `${(stats.triangles / 1000).toFixed(0)}k triangles, ${stats.height?.toFixed(1)} m tall` }))
  root.scrollTop = top
}
async function download() { say('Packing the plant'); const [{ exportGLB }, d] = await Promise.all([import('../src/three/export.js'), growAway(G, { detail: 1 })]), b = await exportGLB(d), a = el('a', { href: URL.createObjectURL(b), download: G.name.latin.toLowerCase().replace(/\s+/g, '-') + '.glb' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }

function bar() {
  const kept = { structure: 'Structure', crowns: 'Heads', cover: 'Covering', pigment: 'Colour', skin: 'Markings', growth: 'Growth' }
  $('bar').replaceChildren(
    el('button', { type: 'button', className: 'main', textContent: 'New species', title: 'Space', onclick: newSpecies }), el('button', { type: 'button', textContent: 'Anything', title: 'A', onclick: anything }), el('button', { type: 'button', textContent: 'Vary', title: 'V', onclick: () => plant(vary(G, seed()), { frame: false }) }), el('button', { type: 'button', textContent: 'Back', title: 'Z', onclick: back }), el('button', { type: 'button', textContent: 'Keep', title: 'K', onclick: keepPlant }),
    el('fieldset', {}, el('legend', { textContent: 'Hold on to' }), ...Object.entries(kept).map(([k, t]) => { const i = el('input', { type: 'checkbox', onchange: () => i.checked ? keep.add(k) : keep.delete(k) }); return el('label', {}, i, t) })))
}
const back = () => { const g = past.pop(); g ? plant(g, { record: false }) : say('Nothing further back') }
async function keepPlant() { shelf.unshift({ g: strip(G), name: G.name.common, pic: await stage.snapshot() }); shelf.length = Math.min(shelf.length, 24); save() }
const save = () => { try { localStorage.setItem('astrobotany.shelf', JSON.stringify(shelf)) } catch { shelf.pop() } drawShelf() }
function drawShelf() { $('shelf').replaceChildren(...shelf.map((s, i) => el('figure', {}, el('button', { type: 'button', title: s.name, onclick: () => plant(s.g) }, el('img', { src: s.pic, alt: s.name })), el('div', {}, el('button', { type: 'button', textContent: 'Cross', title: `Cross ${s.name} with the plant on show`, onclick: () => plant(cross(G, resolve(s.g), seed())) }), el('button', { type: 'button', textContent: 'Drop', onclick: () => { shelf.splice(i, 1); save() } }))))) }

addEventListener('keydown', e => { if (e.target.matches('input[type=text], select') || e.metaKey || e.ctrlKey) return; const k = { ' ': newSpecies, a: anything, v: () => plant(vary(G, seed()), { frame: false }), z: back, k: keepPlant, n: () => { const s = Object.keys(SCENES); scene = s[(s.indexOf(scene) + 1) % s.length]; stage.look(scene); edit() } }[e.key.toLowerCase()]; if (k) { e.preventDefault(); k() } })
try {
  stage = await createStage($('view')); stage.look(scene); guide(); bar(); drawShelf()
  stage.onFrame(() => { if (growing) { age = Math.min(1, age + 0.0035); setAge(stage.plant, age); if (age >= 1) { growing = 0; edit() } } if (glide !== null) { const d = ((glide - year) % 4 + 6) % 4 - 2; year = (year + Math.sign(d) * Math.min(Math.abs(d), 0.012) + 4) % 4; setSeason(year); if (Math.abs(d) < 0.013) { glide = null; edit() } } })
  let start = { family: 'netwood', seed: 25 }; try { const h = new URLSearchParams(location.hash.slice(1)); if (h.get('g')) start = decode(h.get('g')); else if (h.get('seed')) start = { family: h.get('family') ?? undefined, seed: +h.get('seed') }; if (h.get('scene') in SCENES) stage.look(scene = h.get('scene')) } catch { say('That link is damaged, so here is another plant') }
  await plant(start); window.studio = { stage, plant, get genome() { return G } }
} catch (e) { console.error(e); $('latin').textContent = 'This browser cannot draw the plant'; $('common').textContent = 'Try a current version of Chrome, Edge or Safari.' }
