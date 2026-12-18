import { evolve, FAMILIES, PALETTES, PLANETS, randomPlanet, resolve, speciesOf, vary, worldOf } from '../src/index.js'
import { createPlant, setAge } from '../src/three/plant.js'
import { setSeason } from '../src/three/material.js'
import { createStage, SCENES } from './stage.js'
import { $, button, el, say, seed } from './dom.js'
import { growNow } from './growers.js'
import { bare, decode, encode, judge, marks, MEANS, note, onVerdict, verdictOf, VERDICTS } from './store.js'
import { drawGuide } from './guide.js'
import { drawEditor, keep, pins } from './editor.js'
import { review } from './review.js'
import { showMarks } from './marks.js'

const past = [], ahead = [], DETAIL = { Hero: 1, Game: 0.5, Field: 0.2, Far: 0.06 }
const shelf = (() => { try { return JSON.parse(localStorage.getItem('astrobotany.shelf')) ?? [] } catch { return [] } })()
let G = null, W = null, stage, wall, guide, mode = 'grow', scene = 'Studio', view = 'Full', detail = 'Hero', figure = false, stats = { triangles: 0, height: 1 }, busy = false, queued = null, age = 1, year = 1, growing = 0, glide = null

// ---- growing the plant on show
async function plant(genome, { frame = true, record = true, draft = false } = {}) {
  if (record && G) { past.push(G); if (past.length > 100) past.shift(); ahead.length = 0 }
  G = resolve(genome); if (busy) { queued = { frame, draft }; return } busy = true; document.body.classList.add('growing')
  let last = draft
  try { let next = { frame, draft }; while (next) { const want = next, g = G; queued = null; const d = await growNow(g, { detail: want.draft ? Math.min(0.35, DETAIL[detail]) : DETAIL[detail] }), m = createPlant(d); setAge(m, age); stage.show(m, want.frame); stats = { triangles: d.triangles, height: d.height }; last = want.draft; next = queued } } catch (e) { console.error(e); say('This plant could not grow. Press Space for another.', 6000) } finally { busy = false; document.body.classList.remove('growing') }
  label(); if (!last) { panel(); guide.mark(); history.replaceState(null, '', '#g=' + encode(G)) }
}
const pinned = g => { const p = bare(g); p.genes = { ...p.genes }; for (const k of pins) { if (k in G.genes) p.genes[k] = G.genes[k]; else if (k in G) p[k] = G[k]; if (k === 'palette') p.hue = G.hue } return p }
const inWorld = (s, part = {}) => W ? speciesOf(W, s, part) : null
const newSpecies = () => plant(pinned(W && !keep.size ? inWorld(seed(), W.families.has(G.family) ? { family: G.family } : {}) : evolve(G, seed(), [...keep]))), anything = () => plant(inWorld(seed()) ?? { seed: seed() }), another = () => plant(pinned(vary(G, seed())), { frame: false })
const step = (from, to) => { const g = from.pop(); if (!g) return say(from === past ? 'Nothing to undo' : 'Nothing to redo'); to.push(G); plant(g, { record: false, frame: false }) }

// ---- words on the page
function label() {
  const f = FAMILIES.get(G.family), p = typeof G.palette === 'string' ? PALETTES[G.palette] : G.palette
  $('latin').textContent = G.name.latin; $('common').textContent = `${G.name.common}, ${f.name.toLowerCase()}`; $('about').textContent = f.about
  for (const [k, v] of [['--a', p.disc], ['--b', p.glow], ['--c', p.rim]]) document.documentElement.style.setProperty(k, v); verdict()
}
// Marks sort the plants that work from the ones that do not: each button says so, and a weak or broken one asks why.
function verdict() {
  const v = G && verdictOf(G), n = marks().length, why = v && v.verdict !== 'good' ? el('input', { type: 'text', className: 'why', value: (v.note ?? '').trim(), placeholder: 'What is wrong? (optional)', 'aria-label': 'What is wrong with this plant?', onkeydown: e => { if (e.key === 'Enter' || e.key === 'Escape') e.target.blur() }, onchange: e => note(G, e.target.value) }) : null
  $('verdict').replaceChildren(...Object.entries(VERDICTS).map(([k, t]) => button(t, () => { judge(G, k); verdict() }, { className: k, title: `${MEANS[k]} (${k[0].toUpperCase()})`, 'aria-pressed': String(v?.verdict === k) })), button(n ? `Your marks (${n})` : 'Your marks', openMarks, { className: 'tomarks', title: 'Every plant you have marked, with your notes (M)' }), why)
}
const openMarks = () => showMarks({ open: openPlant, review: () => setMode('review', 'weak') })
const panel = () => { if (mode === 'grow') drawEditor(editorApi) }
const editorApi = {
  genome: () => G, plant, stats: () => stats, age: () => age, setAge(v) { age = v; growing = 0; setAge(stage.plant, v) }, sprout() { growing = 1; age = 0.02; setAge(stage.plant, age) }, season: () => year, setSeason(v) { year = v; glide = null; setSeason(v) }, glide(i) { glide = i },
  async download() { say('Packing the plant'); const [{ exportGLB }, d] = await Promise.all([import('../src/three/export.js'), growNow(G, { detail: DETAIL[detail] })]); save(URL.createObjectURL(await exportGLB(d)), 'glb') },
  async picture() { save(await stage.snapshot(0, true), 'png') },
  copyLink: () => navigator.clipboard.writeText(location.href).then(() => say('Link copied')), copyCode: () => navigator.clipboard.writeText(`import { createPlant } from 'astrobotanyjs/three/index'\n\nscene.add(createPlant(${JSON.stringify(bare(G))}))`).then(() => say('Code copied')),
}
const save = (href, ext) => { el('a', { href, download: `${G.name.latin.toLowerCase().replace(/\s+/g, '-')}.${ext}` }).click(); if (href.startsWith('blob')) setTimeout(() => URL.revokeObjectURL(href), 5000) }

// ---- view toolbar
function tools() {
  const pick = (label, list, now, set) => { const s = el('select', { 'aria-label': label, title: label, onchange: () => set(s.value) }, ...list.map(o => el('option', { value: o, textContent: o, selected: o === now }))); return s }
  const paused = stage.clock.rate === 0, grow = mode === 'grow'
  const act = (label, list, go) => { const s = pick(label, [label, ...list], label, v => { if (v !== label) go(v); s.value = label }); return s }
  const sliders = [['Current', 0, 2.5, () => stage.world.strength.value, v => stage.world.strength.value = v], ['Speed', 0, 3, () => stage.clock.rate, v => stage.clock.rate = v], ['Glow', 0, 6, () => stage.world.glow.value, v => stage.world.glow.value = v], ['Travelling light', 0, 1, () => stage.world.pulse.value, v => stage.world.pulse.value = v], ...(grow ? [['Ground', 0, 1, () => stage.solid ?? 1, v => { stage.solid = v; stage.ground(v) }]] : [])]
  const more = el('details', { className: 'pop', open: tools.more }, el('summary', { textContent: 'Conditions' }), el('div', {}, ...sliders.map(a => slide(...a)))); more.ontoggle = () => tools.more = more.open
  $('tools').replaceChildren(...[
    el('div', { className: 'seg', role: 'group', 'aria-label': 'Scene' }, ...(W ? [button('World', () => { scene = 'World'; stage.planet(W); tools() }, { 'aria-pressed': String(scene === 'World'), title: `${W.title}'s own sky` })] : []), ...Object.keys(SCENES).map(s => button(s, () => setScene(s), { 'aria-pressed': String(s === scene) }))),
    pick('Show', ['Full', 'Clay', 'Light', 'Outline'], view, v => { view = v; stage.view(v) }), grow && pick('Detail', Object.keys(DETAIL), detail, v => { detail = v; plant(bare(G), { record: false, frame: false }) }),
    grow && act('Camera', ['Front', 'Side', 'Above', 'Below', 'Close'], c => stage.from(c)), more,
    button(paused ? 'Play' : 'Pause', () => { stage.clock.rate = paused ? 1 : 0; tools() }, { title: 'P' }), paused && button('Step', () => { stage.clock.t += 0.1 }),
    grow && button('Turn', () => { stage.controls.autoRotate = !stage.controls.autoRotate; tools() }, { 'aria-pressed': String(stage.controls.autoRotate) }), grow && button('Person', () => { figure = !figure; stage.figure(figure); tools() }, { 'aria-pressed': String(figure), title: 'Stand a 1.8 m person beside it' }),
  ].filter(Boolean)); placeTools()
}
const slide = (label, min, max, get, set) => { const i = el('input', { type: 'range', min, max, step: 0.01, value: get(), 'aria-label': label, oninput: () => set(+i.value) }); return el('label', { className: 'mini' }, label, i) }
const setScene = s => { scene = s; stage.look(s); if (s === 'World' || (W && s === scene && false)) stage.planet(W); tools() }
/** Choose a planet: a name from PLANETS, { random: seed }, or null for any world. */
function setWorld(v) {
  if (!v) { W = null; if (scene === 'World') scene = 'Studio'; stage.look(scene) } else { scene = 'World'; const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random), w = worldOf(p); w.name = typeof v === 'string' ? v : 'random:' + v.random; w.title = typeof v === 'string' ? v : `Planet ${v.random}`; W = w; stage.planet(w) }
  guide?.draw(); if (mode === 'review') wall.show('world'); else if (W) plant(inWorld(seed())) ; tools()
  const h = new URLSearchParams(location.hash.slice(1)); W ? h.set('world', W.name) : h.delete('world')
}

// ---- bars
function bar() {
  $('bar').replaceChildren(button('New species', newSpecies, { className: 'main', title: 'Space' }), button('Anything', anything, { title: 'A' }), button('Vary', another, { title: 'V' }), button('Undo', () => step(past, ahead), { title: 'Z' }), button('Redo', () => step(ahead, past), { title: 'Shift Z' }), button('Keep', keepPlant, { title: 'K' }), button('See 24 more', () => setMode('review', 'family', G.family)), button('See variations', () => setMode('review', 'vary')))
}
async function keepPlant() { shelf.unshift({ g: bare(G), name: G.name.common, pic: await stage.snapshot() }); shelf.length = Math.min(shelf.length, 24); store() }
const store = () => { try { localStorage.setItem('astrobotany.shelf', JSON.stringify(shelf)) } catch { shelf.pop() } drawShelf() }
function drawShelf() { $('shelf').replaceChildren(...shelf.map((s, i) => { const b = button('', () => plant(s.g), { title: s.name }); b.append(el('img', { src: s.pic, alt: s.name })); return el('figure', {}, b, button('Drop', () => { shelf.splice(i, 1); store() }, { className: 'drop' })) })) }

// ---- phone: the guide and the dials are drawers over the foot of the screen, one at a time, and the plant refits above them
const phone = matchMedia('(max-width: 900px)'), DRAWERS = ['guide', 'edit']
const isOpen = d => $(d).classList.contains('open')
function drawer(id, on = !!id && !isOpen(id)) {
  const was = DRAWERS.find(isOpen)
  for (const d of DRAWERS) { const o = on && d === id; $(d).classList.toggle('open', o); $('open-' + d).setAttribute('aria-expanded', String(o)) }
  shut(); if (on) $(id).querySelector('.sheethead .close')?.focus({ preventScroll: true }); else if (was && phone.matches) $('open-' + was).focus({ preventScroll: true })
  // Once the drawer has finished moving, fit the plant into what is left (a timer, so it also runs without animation).
  if (phone.matches && (on || was)) { clearTimeout(drawer.t); drawer.t = setTimeout(() => stage.refit(), 300) }
}
// A closed drawer is out of reach of Tab and screen readers.
const shut = () => { for (const d of DRAWERS) $(d).inert = phone.matches && !isOpen(d) }
// While growing on a phone the view toolbar lives at the top of the dials drawer, so the top of the screen stays on the plant.
const placeTools = () => { const t = $('tools'), home = phone.matches && mode === 'grow' ? $('viewslot') : $('north'); if (t.parentElement !== home) home.prepend(t) }

// ---- modes
async function setMode(m, set, family) {
  const was = mode; mode = m; document.body.dataset.mode = m; guide.mode(); if (phone.matches) drawer(null, false); tools()
  if (m === 'review') { await wall.show(set, family) } else if (was === 'review') { wall.close(); if (stage.plant && G) { stage.fit(true); label(); panel() } else await plant({ family: 'netwood', seed: seed() }) }
  guide.mark()
}
const openPlant = async g => { if (mode === 'review') { mode = 'grow'; document.body.dataset.mode = 'grow'; guide.mode(); tools(); wall.close() } await plant(bare(g)) }

addEventListener('keydown', e => {
  if (e.key === 'Escape' && DRAWERS.some(isOpen) && !e.target.closest?.('dialog')) return drawer(null, false)
  if (e.target.closest?.('dialog') || e.target.matches('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
  const k = e.key.toLowerCase()
  if ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a')) return // a focused control answers its own key
  if (k === '/') { e.preventDefault(); if (phone.matches) drawer('guide', true); return guide.search() } if (k === 'm') return openMarks()
  if (k === 'n') { const s = Object.keys(SCENES); return setScene(s[(s.indexOf(scene) + 1) % s.length]) } if (k === 'p') { stage.clock.rate = stage.clock.rate ? 0 : 1; return tools() } if (k === 'tab') return
  if (mode === 'review') { if (k === 'escape') return setMode('grow'); return wall.key(e) }
  const f = { ' ': newSpecies, a: anything, v: another, z: () => e.shiftKey ? step(ahead, past) : step(past, ahead), k: keepPlant, t: () => stage.poke(), g: () => { judge(G, 'good'); verdict() }, w: () => { judge(G, 'weak'); verdict() }, b: () => { judge(G, 'broken'); verdict() }, escape: () => setMode('review') }[k]; if (f) { e.preventDefault(); f() }
})

try {
  stage = await createStage($('view')); stage.look(scene); stage.restyle = () => scene === 'World' && W ? stage.planet(W) : stage.look(scene); wall = review({ stage, open: openPlant, current: () => G ?? resolve({ family: 'netwood', seed: 25 }), world: () => W, marks: openMarks, back: () => setMode('grow') })
  guide = drawGuide({ mode: () => mode, setMode: m => setMode(m), world: () => W, setWorld, pick: id => { if (phone.matches) drawer(null, false); return mode === 'review' ? wall.show('family', id).then(() => guide.mark()) : plant(inWorld(seed(), { family: id }) ?? { family: id, seed: seed() }) }, current: () => mode === 'review' ? wall.family : G?.family }); bar(); drawShelf(); tools(); let t; onVerdict(() => { clearTimeout(t); t = setTimeout(() => { guide.draw(); if (G && mode === 'grow') verdict() }, 300) })
  for (const d of DRAWERS) $('open-' + d).onclick = () => drawer(d)
  addEventListener('click', e => { if (e.target.closest?.('[data-close]')) drawer(null, false) })
  phone.addEventListener('change', () => { if (!phone.matches) drawer(null, false); shut(); placeTools(); stage.refit() }); shut()
  // Panels that change size (a toolbar that wraps, a shelf that fills) leave a different clearing: frame for it.
  let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => stage.resize()) }); for (const id of ['guide', 'edit', 'tools', 'south', 'label']) ro.observe($(id))
  stage.onFrame(() => {
    if (growing) { age = Math.min(1, age + 0.0035); setAge(stage.plant, age); if (age >= 1) { growing = 0; panel() } }
    if (glide !== null) { const d = ((glide - year) % 4 + 6) % 4 - 2; year = (year + Math.sign(d) * Math.min(Math.abs(d), 0.012) + 4) % 4; setSeason(year); if (Math.abs(d) < 0.013) { glide = null; panel() } }
  })
  let wide = innerWidth; addEventListener('resize', () => { stage.resize(); if (phone.matches && innerWidth !== wide) stage.refit(); wide = innerWidth }) // a phone turned on its side
  const h = new URLSearchParams(location.hash.slice(1)); let start = { family: 'skerry', seed: 303 }; try { if (h.get('g')) start = decode(h.get('g')); else if (h.get('seed')) start = { family: h.get('family') ?? undefined, seed: +h.get('seed') } } catch { say('That link is damaged, so here is another plant') } if (h.get('scene') in SCENES) setScene(h.get('scene'))
  const wn = h.get('world'); if (wn) { const v = wn.startsWith('random:') ? { random: +wn.slice(7) } : PLANETS[wn] ? wn : null; if (v) { const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random); W = worldOf(p); W.name = wn; W.title = typeof v === 'string' ? v : `Planet ${v.random}`; scene = 'World'; stage.planet(W); guide.draw(); tools() } }
  if (h.has('review')) { G = resolve(start); await setMode('review', h.get('review') || 'all', h.get('family') ?? undefined) } else await plant(start)
  window.studio = { stage, plant, setMode, get genome() { return G } }
} catch (e) { console.error(e); $('latin').textContent = 'This browser cannot draw the plant'; $('common').textContent = 'Try a current version of Chrome, Edge or Safari.' }
