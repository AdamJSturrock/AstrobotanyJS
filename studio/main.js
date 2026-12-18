import * as THREE from 'three/webgpu'
import { evolve, FAMILIES, grammarPlant, PALETTES, PLANETS, randomPlanet, resolve, SLOTS, speciesFromName, speciesOf, splice, vary, worldOf } from '../src/index.js'
import { createPlant, setAge } from '../src/three/plant.js'
import { setSeason } from '../src/three/material.js'
import { createStage, SCENES } from './stage.js'
import { $, button, el, say, seed } from './dom.js'
import { growLater, growNow } from './growers.js'
import { bare, decode, encode, judge, onVerdict, verdictOf, VERDICTS } from './store.js'
import { drawGuide } from './guide.js'
import { drawEditor, keep, pins } from './editor.js'
import { review } from './review.js'

const past = [], ahead = [], DETAIL = { Hero: 1, Game: 0.5, Field: 0.2, Far: 0.06 }
const shelf = (() => { try { return JSON.parse(localStorage.getItem('astrobotany.shelf')) ?? [] } catch { return [] } })()
let G = null, W = null, stage, wall, guide, mode = 'grow', scene = 'Studio', view = 'Full', detail = 'Hero', figure = false, stats = { triangles: 0, height: 1 }, busy = false, queued = null, age = 1, year = 1, growing = 0, glide = null

// ---- hybrid mode state & styles
const hyb = { a: 'netwood', b: 'skerry', active: 'a', slots: { skeleton: 'a', stem: 'a', covering: 'b', organ: 'b', growth: 'b', roots: 'a' }, blend: 0.5 }
const isHybrid = g => !!(g && (g.hybrid || g.grammar || g.formula || g.family === 'chimera' || g.family === 'grammar'))
const familySeed = id => [...String(id)].reduce((n, c) => (n * 33 + c.charCodeAt(0)) & 0xffff, 17) || 42
const pickPartner = avoid => {
  const all = [...FAMILIES.keys()].filter(id => id !== avoid && (!W || W.families.has(id)))
  const avoidHab = FAMILIES.get(avoid)?.habitat
  const diff = all.filter(id => FAMILIES.get(id)?.habitat !== avoidHab)
  const pool = diff.length ? diff : all.length ? all : [...FAMILIES.keys()]
  return pool[Math.floor(Math.random() * pool.length)] ?? 'netwood'
}
const syncHybrid = g => { if (!g?.hybrid) return; hyb.a = g.hybrid.a; hyb.b = g.hybrid.b; if (g.hybrid.slots) hyb.slots = { ...hyb.slots, ...g.hybrid.slots }; if (typeof g.hybrid.blend === 'number') hyb.blend = g.hybrid.blend }

document.head.append(el('style', { textContent: `
[data-mode=hybrid] :is(#wall, #reviewbar) { display: none }
.families button.is-a { box-shadow: inset 0 0 0 2px var(--a) }
.families button.is-b { box-shadow: inset 0 0 0 2px var(--c) }
.families button.is-a.is-b { box-shadow: inset 0 0 0 2px var(--b) }
.families button.is-a::after, .families button.is-b::after { position: absolute; top: 4px; left: 4px; padding: 1px 5px; border-radius: 4px; font-size: 10px; font-weight: 700; color: #14110f; pointer-events: none }
.families button.is-a::after { content: 'A'; background: var(--a) }
.families button.is-b::after { content: 'B'; background: var(--c) }
.families button.is-a.is-b::after { content: 'A·B'; background: var(--b) }
.hybrid-box { display: flex; flex-direction: column; gap: 8px; padding-bottom: 10px; border-bottom: 1px solid var(--line) }
.hybrid-head { display: flex; align-items: center; justify-content: space-between; gap: 6px }
.hybrid-box .badge { font-size: 11px; font-weight: 600; padding: 3px 8px; border-radius: 999px; background: rgb(255 255 255 / .12); color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.name-box { display: flex; gap: 5px }
.name-box input { flex: 1; min-width: 0; padding: 6px 9px; border-radius: 7px; border: 1px solid var(--line); background: rgb(0 0 0 / .28) }
.parents { display: grid; grid-template-columns: 1fr 1fr; gap: 6px }
.pcard { position: relative; display: flex; align-items: center; gap: 7px; padding: 5px 7px; background: rgb(0 0 0 / .24); border-radius: 8px; text-align: left; white-space: normal; overflow: hidden }
.pcard:hover { background: var(--lift) }
.pcard[aria-pressed=true] { box-shadow: inset 0 0 0 2px var(--b); background: var(--lift) }
.pcard img { width: 32px; height: 38px; object-fit: cover; border-radius: 5px; flex: none; background: #37322d }
.pcard img.missing { opacity: 0 }
.pcard span { font-size: 12px; line-height: 1.2; overflow: hidden; text-overflow: ellipsis }
.pcard .ptag { position: absolute; top: 4px; left: 4px; font-style: normal; font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px; background: var(--a); color: #14110f }
.pcard.side-b .ptag { background: var(--c) }
.hybrid-box .hint { font-size: 11px; color: var(--dim) }
.hybrid-acts { margin-top: 0 }
.hybrid-acts button { padding: 5px 9px; font-size: 12px }
.slots { display: flex; flex-direction: column; gap: 4px }
.slot-row { display: grid; grid-template-columns: 80px 1fr auto; align-items: center; gap: 6px; font-size: 12px }
.slot-lbl { color: var(--dim) }
.slot-val { font-style: normal; font-size: 11px; color: var(--ink); overflow: hidden; text-overflow: ellipsis; white-space: nowrap }
.slot-seg { padding: 2px; border-radius: 6px }
.slot-seg button { padding: 2px 8px; font-size: 11px; min-width: 24px }
.blend-row { display: grid; grid-template-columns: auto 1fr auto 36px; align-items: center; gap: 6px; font-size: 12px; color: var(--dim) }
.blend-row input { width: 100% }
.blend-val { font-style: normal; text-align: right; font-size: 11px; font-variant-numeric: tabular-nums; color: var(--ink) }
` }))

// ---- side-by-side small parent previews in Hybrid mode
const parentGroup = new THREE.Group()
const parentCache = { a: { id: null, mesh: null }, b: { id: null, mesh: null } }
let parentRun = 0

function positionParents() {
  if (mode !== 'hybrid' || !G?.hybrid || !stage?.plant) { parentGroup.visible = false; return }
  parentGroup.visible = true
  const cb = stage.plant.geometry.boundingBox
  if (!cb) return
  const cs = cb.getSize(new THREE.Vector3()), cc = cb.getCenter(new THREE.Vector3()), cr = Math.max(cs.x, cs.z) * 0.5
  const targetH = Math.max(0.35, Math.min(cs.y * 0.48, Math.max(cs.y, cr * 2) * 0.44))
  for (const [side, sign] of [['a', -1], ['b', 1]]) {
    const pm = parentCache[side].mesh; if (!pm) continue
    const pb = pm.geometry.boundingBox; if (!pb) continue
    const ps = pb.getSize(new THREE.Vector3()), pc = pb.getCenter(new THREE.Vector3())
    const k = targetH / Math.max(ps.y, ps.x * 0.72, ps.z * 0.72, 0.1)
    const pw = Math.max(ps.x, ps.z) * 0.5 * k
    const ox = Math.max(cr + pw + Math.max(0.14, cs.y * 0.14), cs.y * 0.34 + pw * 0.6)
    const lift = pb.min.y > ps.y * 0.15 ? targetH * 0.08 - pb.min.y * k : 0
    pm.scale.setScalar(k)
    pm.position.set(cc.x + sign * ox - pc.x * k, lift, cc.z - targetH * 0.28 - pc.z * k)
  }
}

function clearParents() {
  parentRun++; parentGroup.visible = false
  for (const side of ['a', 'b']) {
    if (parentCache[side].mesh) { parentGroup.remove(parentCache[side].mesh); parentCache[side].mesh.geometry.dispose() }
    parentCache[side] = { id: null, mesh: null }
  }
}

function updateParents() {
  if (mode !== 'hybrid' || !G?.hybrid) { parentGroup.visible = false; return }
  parentGroup.visible = true; positionParents()
  const wantA = G.hybrid.a, wantB = G.hybrid.b
  if (parentCache.a.id === wantA && parentCache.b.id === wantB) return
  const mine = ++parentRun
  for (const [side, id] of [['a', wantA], ['b', wantB]]) {
    if (parentCache[side].id === id) continue
    growLater({ family: id, seed: familySeed(id) }, { detail: 0.25 }).then(d => {
      if (mine !== parentRun || mode !== 'hybrid' || !G?.hybrid || G.hybrid[side] !== id) return
      if (parentCache[side].mesh) { parentGroup.remove(parentCache[side].mesh); parentCache[side].mesh.geometry.dispose() }
      const m = createPlant(d)
      parentCache[side] = { id, mesh: m }; parentGroup.add(m); positionParents()
    }, () => {})
  }
}

function markParents() {
  const root = $('guide'); if (!root) return
  root.querySelectorAll('[data-family]').forEach(b => {
    const id = b.dataset.family
    b.classList.toggle('is-a', mode === 'hybrid' && id === hyb.a)
    b.classList.toggle('is-b', mode === 'hybrid' && id === hyb.b)
  })
}

// ---- growing the plant on show
async function plant(genome, { frame = true, record = true, draft = false } = {}) {
  if (record && G) { past.push(G); if (past.length > 100) past.shift(); ahead.length = 0 }
  G = resolve(genome); syncHybrid(G); if (busy) { queued = { frame, draft }; return } busy = true; document.body.classList.add('growing')
  let last = draft
  try { let next = { frame, draft }; while (next) { const want = next, g = G; queued = null; const d = await growNow(g, { detail: want.draft ? Math.min(0.35, DETAIL[detail]) : DETAIL[detail] }), m = createPlant(d); setAge(m, age); stage.show(m, want.frame); stats = { triangles: d.triangles, height: d.height }; updateParents(); last = want.draft; next = queued } } catch (e) { console.error(e); say('This plant could not grow. Press Space for another.', 6000) } finally { busy = false; document.body.classList.remove('growing') }
  label(); if (!last) { panel(); guide.mark(); markParents(); history.replaceState(null, '', '#g=' + encode(G)) }
}
const pinned = g => { const p = bare(g); p.genes = { ...p.genes }; for (const k of pins) { if (k in G.genes) p.genes[k] = G.genes[k]; else if (k in G) p[k] = G[k]; if (k === 'palette') p.hue = G.hue } return p }
const inWorld = (s, part = {}) => W ? speciesOf(W, s, part) : null
const newSpecies = () => plant(pinned(!isHybrid(G) && W && !keep.size ? inWorld(seed(), W.families.has(G.family) ? { family: G.family } : {}) : evolve(G, seed(), [...keep]))), anything = () => plant(inWorld(seed()) ?? { seed: seed() }), another = () => plant(pinned(vary(G, seed())), { frame: false })
const step = (from, to) => {
  const g = from.pop(); if (!g) return say(from === past ? 'Nothing to undo' : 'Nothing to redo'); to.push(G)
  const want = isHybrid(g) ? 'hybrid' : 'grow'
  if (mode !== want && mode !== 'review') { mode = want; document.body.dataset.mode = want; if (want === 'grow') clearParents(); guide.mode(); bar(); tools() }
  plant(g, { record: false, frame: false })
}

// ---- hybrid actions
const spliceNow = ({ frame = false, draft = false, record = true, newSeed = false } = {}) => {
  const s = newSeed ? seed() : (G?.seed ?? seed())
  return plant(splice(hyb.a, hyb.b, s, { slots: { ...hyb.slots }, blend: hyb.blend }), { frame, draft, record })
}
async function splicePair(a, b) {
  if (a) hyb.a = a; else if (!isHybrid(G) && G?.family && FAMILIES.has(G.family)) hyb.a = G.family
  hyb.b = b ?? pickPartner(hyb.a)
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; guide.mode(); bar(); tools() }
  await spliceNow({ frame: true, newSeed: true })
}
async function growSurprise() {
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; guide.mode(); bar(); tools() }
  clearParents(); await plant(grammarPlant(seed()), { frame: true })
}
async function growFromName(text) {
  const q = String(text ?? '').trim(); if (!q) return
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; guide.mode(); bar(); tools() }
  const same = G?.formula?.input?.toLowerCase() === q.toLowerCase()
  clearParents(); const g = speciesFromName(q, same ? seed() : undefined); await plant(g, { frame: true }); say(`Grew ${g.name.common}`)
}

// ---- words on the page
function label() {
  const f = FAMILIES.get(G.family), p = (typeof G.palette === 'string' ? PALETTES[G.palette] : G.palette) ?? Object.values(PALETTES)[0]
  $('latin').textContent = G.name.latin
  if (G.hybrid) {
    const fA = FAMILIES.get(G.hybrid.a), fB = FAMILIES.get(G.hybrid.b), nA = fA?.name ?? G.hybrid.a, nB = fB?.name ?? G.hybrid.b
    $('common').textContent = `${G.name.common} — Hybrid (${nA} × ${nB})`
    $('about').textContent = `Hybrid spliced from ${nA} and ${nB}.`
  } else if (G.formula) {
    $('common').textContent = `${G.name.common} — Named species`
    $('about').textContent = G.formula.about ?? f.about
  } else if (G.grammar) {
    $('common').textContent = `${G.name.common} — Grammar plant`
    $('about').textContent = `Body-plan grammar: ${G.grammar.formula}.`
  } else {
    $('common').textContent = `${G.name.common}, ${f.name.toLowerCase()}`
    $('about').textContent = f.about
  }
  for (const [k, v] of [['--a', p.disc], ['--b', p.glow], ['--c', p.rim]]) document.documentElement.style.setProperty(k, v); verdict()
}
function verdict() { const v = G && verdictOf(G); $('verdict').replaceChildren(...Object.entries(VERDICTS).map(([k, t]) => button(t, () => { judge(G, k); verdict() }, { className: k, 'aria-pressed': String(v?.verdict === k) }))) }
const panel = () => { if (mode !== 'review') drawEditor(editorApi) }
const editorApi = {
  genome: () => G, plant, stats: () => stats, age: () => age, setAge(v) { age = v; growing = 0; setAge(stage.plant, v) }, sprout() { growing = 1; age = 0.02; setAge(stage.plant, age) }, season: () => year, setSeason(v) { year = v; glide = null; setSeason(v) }, glide(i) { glide = i },
  mode: () => mode, hybrid: () => hyb,
  pickSide(side) { hyb.active = side; panel(); markParents() },
  setSlot(slot, side) { hyb.slots[slot] = side; spliceNow({ frame: false }) },
  mixSlots() { for (const s of SLOTS) hyb.slots[s] = Math.random() < 0.5 ? 'a' : 'b'; const first = hyb.slots[SLOTS[0]]; if (SLOTS.every(s => hyb.slots[s] === first)) hyb.slots[SLOTS[Math.floor(Math.random() * SLOTS.length)]] = first === 'a' ? 'b' : 'a'; spliceNow({ frame: false }) },
  setBlend(v, draft) { hyb.blend = v; spliceNow({ frame: false, draft, record: !draft }) },
  swapParents() { [hyb.a, hyb.b] = [hyb.b, hyb.a]; spliceNow({ frame: false }) },
  randomPair() { const a = pickPartner(null); splicePair(a, pickPartner(a)) },
  resplice: () => spliceNow({ frame: true }),
  surprise: growSurprise,
  fromName: growFromName,
  async download() { say('Packing the plant'); const [{ exportGLB }, d] = await Promise.all([import('../src/three/export.js'), growNow(G, { detail: DETAIL[detail] })]); save(URL.createObjectURL(await exportGLB(d)), 'glb') },
  async picture() { save(await stage.snapshot(0, true), 'png') },
  copyLink: () => navigator.clipboard.writeText(location.href).then(() => say('Link copied')), copyCode: () => navigator.clipboard.writeText(`import { createPlant } from 'astrobotanyjs/three/index'\n\nscene.add(createPlant(${JSON.stringify(bare(G))}))`).then(() => say('Code copied')),
}
const save = (href, ext) => { el('a', { href, download: `${G.name.latin.toLowerCase().replace(/\s+/g, '-')}.${ext}` }).click(); if (href.startsWith('blob')) setTimeout(() => URL.revokeObjectURL(href), 5000) }

// ---- view toolbar
function tools() {
  const pick = (label, list, now, set) => { const s = el('select', { 'aria-label': label, title: label, onchange: () => set(s.value) }, ...list.map(o => el('option', { value: o, textContent: o, selected: o === now }))); return s }
  const paused = stage.clock.rate === 0, grow = mode !== 'review'
  const act = (label, list, go) => { const s = pick(label, [label, ...list], label, v => { if (v !== label) go(v); s.value = label }); return s }
  const sliders = [['Current', 0, 2.5, () => stage.world.strength.value, v => stage.world.strength.value = v], ['Speed', 0, 3, () => stage.clock.rate, v => stage.clock.rate = v], ['Glow', 0, 6, () => stage.world.glow.value, v => stage.world.glow.value = v], ['Travelling light', 0, 1, () => stage.world.pulse.value, v => stage.world.pulse.value = v], ...(grow ? [['Ground', 0, 1, () => stage.solid ?? 1, v => { stage.solid = v; stage.ground(v) }]] : [])]
  const more = el('details', { className: 'pop', open: tools.more }, el('summary', { textContent: 'Conditions' }), el('div', {}, ...sliders.map(a => slide(...a)))); more.ontoggle = () => tools.more = more.open
  $('tools').replaceChildren(...[
    el('div', { className: 'seg', role: 'group', 'aria-label': 'Scene' }, ...(W ? [button('World', () => { scene = 'World'; stage.planet(W); tools() }, { 'aria-pressed': String(scene === 'World'), title: `${W.title}'s own sky` })] : []), ...Object.keys(SCENES).map(s => button(s, () => setScene(s), { 'aria-pressed': String(s === scene) }))),
    pick('Show', ['Full', 'Clay', 'Light', 'Outline'], view, v => { view = v; stage.view(v) }), grow && pick('Detail', Object.keys(DETAIL), detail, v => { detail = v; plant(bare(G), { record: false, frame: false }) }),
    grow && act('Camera', ['Front', 'Side', 'Above', 'Below', 'Close'], c => stage.from(c)), more,
    button(paused ? 'Play' : 'Pause', () => { stage.clock.rate = paused ? 1 : 0; tools() }, { title: 'P' }), paused && button('Step', () => { stage.clock.t += 0.1 }),
    grow && button('Turn', () => { stage.controls.autoRotate = !stage.controls.autoRotate; tools() }, { 'aria-pressed': String(stage.controls.autoRotate) }), grow && button('Person', () => { figure = !figure; stage.figure(figure); tools() }, { 'aria-pressed': String(figure), title: 'Stand a 1.8 m person beside it' }),
  ].filter(Boolean))
}
const slide = (label, min, max, get, set) => { const i = el('input', { type: 'range', min, max, step: 0.01, value: get(), 'aria-label': label, oninput: () => set(+i.value) }); return el('label', { className: 'mini' }, label, i) }
const setScene = s => { scene = s; stage.look(s); if (s === 'World' || (W && s === scene && false)) stage.planet(W); tools() }
/** Choose a planet: a name from PLANETS, { random: seed }, or null for any world. */
function setWorld(v) {
  if (!v) { W = null; if (scene === 'World') scene = 'Studio'; stage.look(scene) } else { scene = 'World'; const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random), w = worldOf(p); w.name = typeof v === 'string' ? v : 'random:' + v.random; w.title = typeof v === 'string' ? v : `Planet ${v.random}`; W = w; stage.planet(w) }
  guide?.draw(); markParents(); if (mode === 'review') wall.show('world'); else if (W && mode === 'grow') plant(inWorld(seed())) ; tools()
  const h = new URLSearchParams(location.hash.slice(1)); W ? h.set('world', W.name) : h.delete('world')
}

// ---- bars
function bar() {
  if (mode === 'hybrid') {
    $('bar').replaceChildren(
      button('New seed', newSpecies, { className: 'main', title: 'Space' }),
      button('Splice', () => { const a = pickPartner(null); splicePair(a, pickPartner(a)) }, { title: 'Splice two random families' }),
      button('Surprise', growSurprise, { title: 'Grow a random grammar plant' }),
      button('Vary', another, { title: 'V' }),
      button('Undo', () => step(past, ahead), { title: 'Z' }),
      button('Redo', () => step(ahead, past), { title: 'Shift Z' }),
      button('Keep', keepPlant, { title: 'K' }),
      button('See variations', () => setMode('review', 'vary')),
    )
    return
  }
  $('bar').replaceChildren(button('New species', newSpecies, { className: 'main', title: 'Space' }), button('Anything', anything, { title: 'A' }), button('Vary', another, { title: 'V' }), button('Splice', () => splicePair(), { title: 'Splice this family with another in Hybrid mode' }), button('Surprise', growSurprise, { title: 'Grow a random grammar plant' }), button('Undo', () => step(past, ahead), { title: 'Z' }), button('Redo', () => step(ahead, past), { title: 'Shift Z' }), button('Keep', keepPlant, { title: 'K' }), button('See 24 more', () => setMode('review', 'family', G.family)), button('See variations', () => setMode('review', 'vary')))
}
async function keepPlant() { shelf.unshift({ g: bare(G), name: G.name.common, pic: await stage.snapshot() }); shelf.length = Math.min(shelf.length, 24); store() }
const store = () => { try { localStorage.setItem('astrobotany.shelf', JSON.stringify(shelf)) } catch { shelf.pop() } drawShelf() }
function drawShelf() { $('shelf').replaceChildren(...shelf.map((s, i) => { const b = button('', () => openPlant(s.g), { title: s.name }); b.append(el('img', { src: s.pic, alt: s.name })); return el('figure', {}, b, button('Drop', () => { shelf.splice(i, 1); store() }, { className: 'drop' })) })) }

// ---- modes
async function setMode(m, set, family) {
  const was = mode; mode = m; document.body.dataset.mode = m; guide.mode(); bar(); tools()
  if (m === 'review') { clearParents(); await wall.show(set, family) }
  else {
    if (was === 'review') wall.close()
    if (m === 'grow') {
      clearParents()
      if (isHybrid(G)) await plant({ family: FAMILIES.has(hyb.a) ? hyb.a : 'netwood', seed: seed() })
      else if (was === 'review' && stage.plant && G) { stage.fit(true); label(); panel() }
      else if (G) { label(); panel() }
      else await plant({ family: 'netwood', seed: seed() })
    } else if (m === 'hybrid') {
      if (isHybrid(G)) { syncHybrid(G); if (was === 'review' && stage.plant) stage.fit(true); updateParents(); label(); panel() }
      else {
        if (G?.family && FAMILIES.has(G.family)) hyb.a = G.family
        if (!FAMILIES.has(hyb.b) || hyb.b === hyb.a) hyb.b = pickPartner(hyb.a)
        await spliceNow({ frame: true, newSeed: true })
      }
    }
  }
  guide.mark(); markParents()
}
const openPlant = async g => {
  const want = isHybrid(g) ? 'hybrid' : 'grow'
  if (mode === 'review') wall.close()
  if (want === 'grow') clearParents()
  mode = want; document.body.dataset.mode = want; guide.mode(); bar(); tools()
  await plant(bare(g))
}

addEventListener('keydown', e => {
  if (e.target.matches('input[type=text], input[type=search], input[type=number], select') || e.metaKey || e.ctrlKey) return
  const k = e.key.toLowerCase(); if (k === 'n') { const s = Object.keys(SCENES); return setScene(s[(s.indexOf(scene) + 1) % s.length]) } if (k === 'p') { stage.clock.rate = stage.clock.rate ? 0 : 1; return tools() } if (k === 'tab') return
  if (mode === 'review') { if (k === 'escape') return setMode('grow'); return wall.key(e) }
  const f = { ' ': newSpecies, a: anything, v: another, z: () => e.shiftKey ? step(ahead, past) : step(past, ahead), k: keepPlant, t: () => stage.poke(), g: () => { judge(G, 'good'); verdict() }, w: () => { judge(G, 'weak'); verdict() }, b: () => { judge(G, 'broken'); verdict() }, escape: () => setMode('review') }[k]; if (f) { e.preventDefault(); f() }
})

try {
  stage = await createStage($('view')); stage.scene.add(parentGroup); stage.look(scene); stage.restyle = () => scene === 'World' && W ? stage.planet(W) : stage.look(scene); wall = review({ stage, open: openPlant, current: () => G ?? resolve({ family: 'netwood', seed: 25 }), world: () => W })
  guide = drawGuide({
    mode: () => mode, setMode: m => setMode(m), world: () => W, setWorld,
    pick: id => mode === 'review' ? wall.show('family', id).then(guide.mark()) : mode === 'hybrid' ? (hyb[hyb.active] = id, hyb.active = hyb.active === 'a' ? 'b' : 'a', spliceNow({ frame: false })) : plant(inWorld(seed(), { family: id }) ?? { family: id, seed: seed() }),
    current: () => mode === 'review' ? wall.family : mode === 'hybrid' ? hyb[hyb.active] : G?.family,
  })
  // Add the Hybrid tab beside Grow and Review while keeping the field guide pure.
  const tabs = $('guide')?.querySelector('.switch')
  if (tabs) {
    const revTab = tabs.querySelector('[data-mode=review]')
    tabs.insertBefore(button('Hybrid', () => setMode('hybrid'), { role: 'tab', 'aria-selected': 'false', 'data-mode': 'hybrid' }), revTab ?? null)
  }
  const guideList = $('guide')?.querySelector('.list')
  if (guideList) new MutationObserver(markParents).observe(guideList, { childList: true })

  bar(); drawShelf(); tools(); let t; onVerdict(() => { clearTimeout(t); t = setTimeout(() => { guide.draw(); markParents() }, 300) })
  stage.onFrame(() => {
    if (growing) { age = Math.min(1, age + 0.0035); setAge(stage.plant, age); if (age >= 1) { growing = 0; panel() } }
    if (glide !== null) { const d = ((glide - year) % 4 + 6) % 4 - 2; year = (year + Math.sign(d) * Math.min(Math.abs(d), 0.012) + 4) % 4; setSeason(year); if (Math.abs(d) < 0.013) { glide = null; panel() } }
  })
  addEventListener('resize', () => stage.resize())
  const h = new URLSearchParams(location.hash.slice(1)); let start = { family: 'skerry', seed: 303 }; try { if (h.get('g')) start = decode(h.get('g')); else if (h.get('seed')) start = { family: h.get('family') ?? undefined, seed: +h.get('seed') } } catch { say('That link is damaged, so here is another plant') } if (h.get('scene') in SCENES) setScene(h.get('scene'))
  const wn = h.get('world'); if (wn) { const v = wn.startsWith('random:') ? { random: +wn.slice(7) } : PLANETS[wn] ? wn : null; if (v) { const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random); W = worldOf(p); W.name = wn; W.title = typeof v === 'string' ? v : `Planet ${v.random}`; scene = 'World'; stage.planet(W); guide.draw(); tools() } }
  if (h.has('review')) { G = resolve(start); await setMode('review', h.get('review') || 'all', h.get('family') ?? undefined) }
  else if (isHybrid(start)) { syncHybrid(start); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; guide.mode(); bar(); tools(); await plant(start) }
  else await plant(start)
  window.studio = { stage, plant, setMode, splice: splicePair, surprise: growSurprise, fromName: growFromName, get genome() { return G }, get mode() { return mode } }
} catch (e) { console.error(e); $('latin').textContent = 'This browser cannot draw the plant'; $('common').textContent = 'Try a current version of Chrome, Edge or Safari.' }
