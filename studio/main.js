import * as THREE from 'three/webgpu'
import { evolve, FAMILIES, grammarPlant, PALETTES, PLANETS, randomPlanet, resolve, SLOTS, speciesFromName, speciesOf, splice, vary, worldOf } from '../src/index.js'
import { createPlant, setAge } from '../src/three/plant.js'
import { createRigOverlay } from '../src/three/rig.js'
import { setSeason } from '../src/three/material.js'
import { createStage, SCENES } from './stage.js'
import { $, button, el, icon, iconButton, put, say, seed } from './dom.js'
import { aside, growAside, growLater, growNow, growSoon } from './growers.js'
import { createPace } from './pace.js'
import { bare, decode, encode } from './store.js'
import { drawGuide } from './guide.js'
import { drawEditor, keep, pins } from './editor.js'
import { review } from './review.js'
import { fieldView } from './field.js'
import { exportLink, openExportDialog, setExportFeatures } from './export-ui.js'
import { readFeatures } from '../src/features.js'
import { isAudioOn, playPlantVoice, setAudio } from './audio.js'
import { CINEMA_PRESETS } from '../src/three/cinema.js'

const past = [], ahead = [], visited = [], onward = [], 
  // How finely a plant is built. Far is the coarse copy a field draws far away: below Field, grow() alone hardly gets simpler.
  DETAIL = { Hero: { detail: 1 }, Game: { detail: 0.5 }, Field: { detail: 0.2 }, Far: { detail: 0.3, cut: 30 }, Draft: { detail: 0.35 } }, LEVELS = ['Hero', 'Game', 'Field', 'Far']
const shelf = (() => { try { return JSON.parse(localStorage.getItem('astrobotany.shelf')) ?? [] } catch { return [] } })()
let effects = (() => { try { return !!localStorage.getItem('astrobotany.effects') } catch { return false } })() // what plants let go, off until asked for
let fruits = null // the Plant / Fruit / Seed switch (studio/fruit.js)
let G = null, D = null, W = null, stage, wall, guide, field, mode = 'grow', scene = 'Studio', view = 'Full', detail = (() => { try { const v = localStorage.getItem('astrobotany.detail'); return v === 'Hero' || v === 'Game' ? v : 'Auto' } catch { return 'Auto' } })(), figure = false, showBones = false, showColliders = false, hudOn = false, cinemaOn = false, cinemaPreset = 'Portrait', stats = { triangles: 0, height: 1 }, busy = false, queued = null, age = 1, year = 1, growing = 0, glide = null, moreOpen = false
let lights = (() => { try { const v = sessionStorage.getItem('astrobotany.lights'); return v == null ? true : v !== 'false' && v !== '0' } catch { return true } })(), lightsBtn = null, glowInput = null

// Responsive breakpoints shared with studio.css: drawers below 900 px (or short phone landscape), single-row dock on portrait tablets.
const compact = matchMedia('(max-width: 900px), (max-width: 960px) and (max-height: 540px) and (orientation: landscape)')
const tablet = matchMedia('(min-width: 701px) and (max-width: 900px) and (min-height: 541px)')
const landscape = matchMedia('(max-width: 960px) and (max-height: 540px) and (orientation: landscape)')
const DRAWERS = ['guide', 'edit', 'dock']
const dockIsDrawer = () => compact.matches && !tablet.matches
const isOpen = id => $(id).classList.contains('open')

// ---- hybrid mode state & styles
const hyb = { a: 'netwood', b: 'skerry', active: 'a', mode: 'slots', slots: { skeleton: 'a', stem: 'a', covering: 'b', organ: 'b', growth: 'b', roots: 'a' }, blend: 0.5 }
const isHybrid = g => !!(g && (g.hybrid || g.grammar || g.formula || g.family === 'chimera' || g.family === 'grammar'))
const familySeed = id => [...String(id)].reduce((n, c) => (n * 33 + c.charCodeAt(0)) & 0xffff, 17) || 42
const pickPartner = avoid => {
  const all = [...FAMILIES.keys()].filter(id => id !== avoid && (!W || W.families.has(id)))
  const avoidHab = FAMILIES.get(avoid)?.habitat
  const diff = all.filter(id => FAMILIES.get(id)?.habitat !== avoidHab)
  const pool = diff.length ? diff : all.length ? all : [...FAMILIES.keys()]
  return pool[Math.floor(Math.random() * pool.length)] ?? 'netwood'
}
const syncHybrid = g => { if (!g?.hybrid) return; hyb.a = g.hybrid.a; hyb.b = g.hybrid.b; hyb.mode = g.hybrid.mode === 'graft' ? 'graft' : 'slots'; if (g.hybrid.slots) hyb.slots = { ...hyb.slots, ...g.hybrid.slots }; if (typeof g.hybrid.blend === 'number') hyb.blend = g.hybrid.blend }

document.head.append(el('style', { textContent: `
[data-mode=hybrid] :is(#wall, #reviewbar, #fieldbar) { display: none }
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
#spec-hud { position: fixed; inset: 0; pointer-events: none; z-index: 4; display: none; font: 10px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: 0.08em; text-transform: uppercase; color: rgba(235, 240, 245, 0.78) }
#spec-hud.on { display: block }
#spec-hud .hud-frame { position: absolute; inset: 22px; border: 1px solid rgba(255, 255, 255, 0.14) }
#spec-hud .hud-bar { position: absolute; top: 22px; left: 50%; transform: translateX(-50%); width: 140px; height: 2px; background: #e83442; box-shadow: 0 0 10px rgba(232, 52, 66, 0.7) }
#spec-hud .hud-tl { position: absolute; top: 32px; left: 34px }
#spec-hud .hud-br { position: absolute; bottom: 32px; right: 34px; text-align: right }
` }))
const specHud = el('div', { id: 'spec-hud', 'aria-hidden': 'true' }, el('div', { className: 'hud-frame' }), el('div', { className: 'hud-bar' }), el('div', { className: 'hud-tl' }), el('div', { className: 'hud-br' }))
document.body.append(specHud)
function syncSpecHud() {
  specHud.classList.toggle('on', hudOn && mode !== 'review' && mode !== 'field')
  if (!hudOn || !G) return
  const c = stage?.getCinema?.() ?? {}
  specHud.querySelector('.hud-tl').innerHTML = `SPECIMEN // ${G.family.toUpperCase()}<br>SEED ${G.seed} · ${(stats.triangles / 1000).toFixed(1)}K TRIS · ${stats.height.toFixed(2)}M`
  specHud.querySelector('.hud-br').innerHTML = `${W ? W.title.toUpperCase() : scene.toUpperCase()} · ${cinemaOn ? `DOF ${cinemaPreset.toUpperCase()} F/${(c.fStop ?? 2).toFixed(1)}` : 'SHARP'}<br>WEBGPU // TSL`
}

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
// The level a plant is grown at: the one chosen, or with Auto the finest this device keeps up with (studio/pace.js).
const pace = createPace({
  store: { get: () => localStorage.getItem('astrobotany.pace'), set: v => localStorage.setItem('astrobotany.pace', v) },
  onChange: p => {
    stage?.quality(p.look); const now = level()
    if (detail === 'Auto' && shown.level && LEVELS.includes(shown.level) && shown.level !== now) { say(now === 'Game' ? 'Game detail from here on, to keep this device smooth. View has the others.' : 'This device keeps up well: back to Hero detail.', 4200); if (!busy && mode === 'grow') plant(bare(G), { record: false, frame: false }) }
    if (stage) tools()
  },
})
const level = () => detail === 'Auto' ? pace.level : detail
// What has been done to the plant on show: { saw, leaves, splinters, afflict }, grow()'s own options. Kept while you look at other plants.
let work = {}
const same = g => JSON.stringify(bare(g)) + (Object.keys(work).length ? JSON.stringify(work) : '')
const shown = { key: null, level: null, turn: 0 } // what stands on the floor now

// Plants grown lately, newest last, so Back, Undo and a plant grown ahead of time come at once. Plants on their way are shared too.
const kept = new Map(), making = new Map()
const keepMesh = (k, d) => { kept.delete(k); kept.set(k, d); let points = 0; for (const v of kept.values()) points += v.count; for (const [old, v] of kept) { if (kept.size < 2 || (kept.size <= 10 && points <= (pace.light ? 250000 : 700000))) break; kept.delete(old); points -= v.count } }
function meshFor(g, name, via = growSoon) {
  const k = `${name}|${same(g)}`, hit = kept.get(k); if (hit) { keepMesh(k, hit); return Promise.resolve(hit) }
  if (making.has(k)) return making.get(k)
  const p = via(g, { ...DETAIL[name], ...work }).then(d => { keepMesh(k, d); pace.grew(d.ms, name); return d }).finally(() => making.delete(k))
  making.set(k, p); return p
}
const triangles = n => n >= 1e4 ? `${Math.round(n / 1e3)}k` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : String(Math.round(n))
/** The badge under the name. state: grow (nothing of this plant yet), draft (a quick one, better on its way) or done. */
function badge(state, name = level()) {
  const b = $('detail'), was = b.dataset.level; b.dataset.state = state; b.dataset.level = state === 'done' ? name : was ?? ''
  const [text, note] = state === 'grow' ? ['Growing', ''] : state === 'failed' ? ['Did not load', 'press to try again'] : state === 'draft' ? ['Quick draft', `${level()} detail on its way`] : [`${name} detail`, `${triangles(stats.triangles)} triangles${detail === 'Auto' ? ', auto' : ''}`]
  b.querySelector('span').textContent = text; b.querySelector('small').textContent = note
  if (state === 'done' && was !== name) { b.classList.add('new'); clearTimeout(badge.t); badge.t = setTimeout(() => b.classList.remove('new'), 1800) }
}
/** Put a grown plant on the floor. fade: milliseconds to dissolve from the picture before it, 0 for at once (dials being dragged). */
async function present(d, g, name, frame, fade) {
  const mine = ++shown.turn
  if (fade && shown.key) await stage.hold()
  if (mine !== shown.turn || G !== g) return false // another came first, or it is no longer wanted
  if (fruits && fruits.part !== 'plant' && !frame) { D = d; shown.key = same(g); shown.level = name; stats = { triangles: d.triangles, height: d.height }; fruits.refresh(); return true } // its fruit is on show: that changes instead
  fruits?.leave(); const m = createPlant(d); setAge(m, age); D = d; stage.show(m, frame); if (fade) stage.lift(fade)
  shown.key = same(g); shown.level = name; pace.settle(); refreshOverlay(); stats = { triangles: d.triangles, height: d.height }; updateParents(); return true
}
/** A quick draft of a plant that is slow to come. A fast device has the real one before this wakes. */
function glimpse(g, frame) {
  const name = level(), touch = matchMedia('(pointer: coarse)').matches
  if (name === 'Field' || name === 'Far' || shown.key === same(g) || kept.has(`${name}|${same(g)}`)) return
  const go = via => meshFor(g, 'Draft', via).then(async d => { if (G === g && shown.key !== same(g) && await present(d, g, 'Draft', frame, 300)) badge('draft') }, () => {})
  // With no second worker free, a slow device drafts on the first, ahead of the full plant.
  if (aside.ready ? pace.light && !aside.idle : pace.light || touch) return void go(growNow)
  if (pace.light) go(growAside); else setTimeout(() => { if (G === g && shown.key !== same(g) && aside.idle) go(growAside) }, 220)
}
let move = null // wakes the loop below when a different plant is asked for
async function plant(genome, { frame = true, record = true, draft = false, travel = false } = {}) {
  if (record && G) { past.push(G); if (past.length > 100) past.shift(); ahead.length = 0 }
  const nextG = resolve(genome)
  // History of plants looked at (Back / Forward): a new family or seed, never a dial change.
  if (G && !travel && (nextG.family !== G.family || nextG.seed !== G.seed)) { visited.push(G); if (visited.length > 100) visited.shift(); onward.length = 0 }
  G = nextG; syncNav(); syncHybrid(G); clearTimeout(aheadTimer)
  if (!draft) { label(); if (shown.key !== same(G)) badge('grow') } // the name answers the tap; the plant follows
  if (busy) { queued = { frame: frame || !!queued?.frame, draft }; if (!draft) { glimpse(G, queued.frame); move?.() } return } busy = true; document.body.classList.add('growing')
  let last = draft
  try {
    let next = { frame, draft }
    while (next) {
      const want = next, g = G, name = level(); queued = null
      if (want.draft) { const d = await growNow(g, { detail: Math.min(DETAIL.Draft.detail, DETAIL[name].detail), ...work }); await present(d, g, 'Draft', want.frame, 0) || G === g || (queued ??= want) }
      else {
        glimpse(g, want.frame)
        const d = await Promise.race([meshFor(g, name), new Promise(ok => { move = () => ok(null) })]); move = null
        // Same plant, finer mesh: hold the camera still and dissolve slowly enough to be seen. Another plant: frame it.
        const finer = shown.key === same(g)
        if (d && G === g) { await present(d, g, name, want.frame && !finer, finer ? 520 : 340); if (G === g) badge('done', name) }
        else if (queued && want.frame && !finer) queued.frame = true
      }
      last = want.draft; next = queued
    }
  } catch (e) {
    console.error(e); say(e.load ? e.message : 'This plant could not grow. Press Space for another.', e.load ? 9000 : 6000)
    if (e.load) { badge('failed'); const g = G; addEventListener('online', () => { if (G === g && !busy) plant(bare(g), { record: false }) }, { once: true }) }
  } finally { busy = false; move = null; document.body.classList.remove('growing') }
  syncSpecHud(); if (!last) { label(); playPlantVoice(G); panel(); guide.mark(); markParents(); history.replaceState(null, '', '#g=' + encode(G) + (fruits?.hash() ?? '')); fruits?.draw(); lookAhead() }
}
// While you look at one plant the next "New species" grows in the background, so pressing it shows it at once.
let upNext = null, aheadTimer = 0
const footing = () => JSON.stringify([same(G), [...pins], [...keep], W?.name, level()])
function lookAhead() {
  clearTimeout(aheadTimer); aheadTimer = setTimeout(() => {
    if (busy || mode !== 'grow' || document.hidden || !aside.idle) return
    const on = footing(); if (upNext?.on !== on) upNext = { on, g: resolve(rollSpecies()) }
    meshFor(upNext.g, level(), growAside).catch(() => { upNext = null })
  }, pace.light ? 1100 : 600)
}
// A family under the pointer or finger starts growing before the press is over. Its seed is settled then, so the press shows that very plant.
const seeds = new Map(), familyGenome = id => { if (!seeds.has(id)) seeds.set(id, seed()); const s = seeds.get(id); return inWorld(s, { family: id }) ?? { family: id, seed: s } }
function warmFamily(id, name) { if (mode !== 'grow' || !G || busy || !aside.idle || !FAMILIES.has(id)) return; meshFor(resolve(familyGenome(id)), name, growAside).catch(() => {}) }
function watchFamilies(root) {
  let t = 0; const off = () => clearTimeout(t), card = e => e.target.closest?.('[data-family]')?.dataset.family
  root.addEventListener('pointerover', e => { off(); const id = card(e); if (id && e.pointerType === 'mouse') t = setTimeout(() => warmFamily(id, level()), 110) })
  root.addEventListener('pointerdown', e => { off(); const id = card(e); if (id && e.pointerType !== 'mouse') t = setTimeout(() => warmFamily(id, 'Draft'), 60) })
  for (const k of ['pointercancel', 'pointerleave', 'scroll']) root.addEventListener(k, off, { passive: true, capture: k === 'scroll' })
}
const pinned = g => { const p = bare(g); p.genes = { ...p.genes }; for (const k of pins) { if (k in G.genes) p.genes[k] = G.genes[k]; else if (k in G) p[k] = G[k]; if (k === 'palette') p.hue = G.hue } return p }
const inWorld = (s, part = {}) => W ? speciesOf(W, s, part) : null
const rollSpecies = () => pinned(!isHybrid(G) && W && !keep.size ? inWorld(seed(), W.families.has(G.family) ? { family: G.family } : {}) : evolve(G, seed(), [...keep])), newSpecies = () => { const g = upNext && upNext.on === footing() ? upNext.g : rollSpecies(); upNext = null; return plant(g) }, anything = () => plant(inWorld(seed()) ?? { seed: seed() }), another = () => plant(pinned(vary(G, seed())), { frame: false })
// Back and Forward grey out when there is no plant that way.
const syncNav = () => { for (const b of document.querySelectorAll('.nav-back')) b.disabled = !visited.length; for (const b of document.querySelectorAll('.nav-fwd')) b.disabled = !onward.length }
const goPlant = (from, to) => { const g = from.pop(); if (!g) return say(from === visited ? 'No earlier plant' : 'No later plant'); to.push(G); plant(g, { travel: true }); syncNav() }
const step = (from, to) => {
  const g = from.pop(); if (!g) return say(from === past ? 'Nothing to undo' : 'Nothing to redo'); to.push(G)
  const want = isHybrid(g) ? 'hybrid' : 'grow'
  if (mode !== want && mode !== 'review') { mode = want; document.body.dataset.mode = want; if (want === 'grow') clearParents(); guide.mode(); bar(); tools() }
  plant(g, { record: false, frame: false })
}

// ---- hybrid actions
const spliceNow = ({ frame = false, draft = false, record = true, newSeed = false } = {}) => {
  const s = newSeed ? seed() : (G?.seed ?? seed())
  return plant(splice(hyb.a, hyb.b, s, { slots: { ...hyb.slots }, blend: hyb.blend, mode: hyb.mode }), { frame, draft, record })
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
  for (const [k, v] of [['--a', p.disc], ['--b', p.glow], ['--c', p.rim]]) document.documentElement.style.setProperty(k, v)
}
const panel = () => { if (mode === 'grow' || mode === 'hybrid') drawEditor(editorApi) }
const editorApi = {
  genome: () => G, plant, stats: () => stats, age: () => age, setAge(v) { age = v; growing = 0; setAge(stage.plant, v) }, sprout() { growing = 1; age = 0.02; setAge(stage.plant, age) }, season: () => year, setSeason(v) { year = v; glide = null; setSeason(v) }, glide(i) { glide = i },
  stage: () => G?.genes.stage ?? 0.4, fallen: () => G?.genes.fallen ?? 0, setStage(v, draft = false, fallen) { const prev = G?.genes.fallen ?? 0, genes = { ...G.genes, stage: v }; if (fallen !== undefined) genes.fallen = fallen; plant({ ...bare(G), genes }, { frame: fallen !== undefined && fallen !== prev, record: !draft, draft }) },
  why: () => D?.afflicted?.why, work: () => work, setWork(next, draft = false) { const was = !!work.saw; work = Object.fromEntries(Object.entries({ ...work, ...next }).filter(([, v]) => v)); plant(bare(G), { frame: !draft && was !== !!work.saw, record: false, draft }) },
  mode: () => mode, hybrid: () => hyb,
  pickSide(side) { hyb.active = side; panel(); markParents() },
  setSlot(slot, side) { hyb.slots[slot] = side; spliceNow({ frame: false }) },
  mixSlots() { for (const s of SLOTS) hyb.slots[s] = Math.random() < 0.5 ? 'a' : 'b'; const first = hyb.slots[SLOTS[0]]; if (SLOTS.every(s => hyb.slots[s] === first)) hyb.slots[SLOTS[Math.floor(Math.random() * SLOTS.length)]] = first === 'a' ? 'b' : 'a'; spliceNow({ frame: false }) },
  setBlend(v, draft) { hyb.blend = v; spliceNow({ frame: false, draft, record: !draft }) },
  setHybridMode(m) { hyb.mode = m === 'graft' ? 'graft' : 'slots'; spliceNow({ frame: false }) },
  swapParents() { [hyb.a, hyb.b] = [hyb.b, hyb.a]; spliceNow({ frame: false }) },
  randomPair() { const a = pickPartner(null); splicePair(a, pickPartner(a)) },
  resplice: () => spliceNow({ frame: true }),
  surprise: growSurprise,
  fromName: growFromName,
}

// ---- actions dock (fixed bottom-right on desktop, single row on portrait tablets, action sheet on phones)
const copy = (text, ok) => navigator.clipboard?.writeText(text).then(() => say(ok), () => say('Could not copy'))
const save = (href, ext, stem) => {
  const name = (stem ?? G?.name.latin ?? 'plant').toLowerCase().replace(/\s+/g, '-')
  el('a', { href, download: `${name}.${ext}` }).click()
  if (href.startsWith('blob')) setTimeout(() => URL.revokeObjectURL(href), 5000)
}
function refreshOverlay() {
  if (!stage) return
  if ((showBones || showColliders) && D) stage.setOverlay(createRigOverlay(D, { showBones, showColliders }))
  else stage.setOverlay(null)
}
function openExport() {
  if (!G) return
  openExportDialog({
    genome: G,
    meshData: D,
    detailName: level(), made: work,
    growNow: (g, options) => growNow(g, { ...options, ...work }),
    stage,
    save,
    overlayState: () => ({ bones: showBones, colliders: showColliders }),
    toggleOverlay: (b, c) => { showBones = !!b; showColliders = !!c; refreshOverlay(); tools() },
  })
}
async function savePicture() { save(await stage.snapshot(0, true), 'png', mode === 'review' ? `review-${wall?.state.set ?? 'wall'}` : null) }
function shareUrl() {
  if (mode === 'review' && wall) {
    const p = new URLSearchParams(), s = wall.state; p.set('review', s.set)
    if (s.set === 'family' && s.family) p.set('family', s.family)
    if (W) p.set('world', W.name)
    if (scene !== 'Studio' && scene !== 'World') p.set('scene', scene)
    return `${location.origin}${location.pathname}#${p}`
  }
  const x = exportLink(); return x ? `${location.href}&features=${x}` : location.href // what the export panel was set to goes with it
}
const copyLink = () => copy(shareUrl(), 'Link copied')
const copyCode = () => G && copy(`import { createPlant } from 'astrobotanyjs/three/index'\n\nscene.add(createPlant(${JSON.stringify(bare(G))}${Object.keys(work).length ? ', ' + JSON.stringify(work) : ''}))`, 'Code copied')
function drawDock() {
  const run = fn => () => { if (isOpen('dock')) drawer(null, false); fn() }
  const items = mode === 'review'
    ? [
        iconButton('picture', 'Save picture', run(savePicture), { title: 'Save the review wall as a PNG' }),
        iconButton('link', 'Copy link', run(copyLink), { title: 'Copy a link to this review view' }),
      ]
    : [
        iconButton('download', 'Export 3D…', run(openExport), { className: 'primary', title: 'Export rigged GLB, FBX, OBJ, PBR textures, LODs or Engine Kit (E)' }),
        iconButton('picture', 'Save picture', run(savePicture), { title: 'Save the view as a PNG' }),
        iconButton('keep', 'Keep', run(keepPlant), { title: 'Keep this plant on the shelf (K)' }),
        iconButton('link', 'Copy link', run(copyLink), { title: 'Copy a link to this plant' }),
        iconButton('code', 'Copy code', run(copyCode), { title: 'Copy three.js code for this plant' }),
      ]
  $('dock').setAttribute('aria-label', mode === 'review' ? 'Review actions' : 'Plant actions')
  put($('dock'),
    el('div', { className: 'sheethead' }, el('h2', { textContent: 'Actions' }), button('Close', null, { className: 'close', 'data-close': 'dock', 'aria-label': 'Close actions' })),
    el('div', { className: 'dock-actions' }, ...items))
}
const placeDock = () => { const d = $('dock'), home = tablet.matches ? $('dockslot') : $('side'); if (d.parentElement !== home) home.append(d) }

// ---- view toolbar (horizontal bar on desktop, folded menu on small screens)
const svg = (tag, attrs = {}, ...kids) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); e.append(...kids); return e }
const bulb = () => svg('svg', { class: 'bulb', viewBox: '0 0 18 18', width: 15, height: 15, fill: 'none', 'aria-hidden': 'true' },
  svg('g', { class: 'rays', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, svg('path', { d: 'M9 1.1v1.5M4.1 3.1l1.1 1.1M13.9 3.1l-1.1 1.1M2.1 8h1.5M14.4 8h1.5' })),
  svg('path', { class: 'glass', d: 'M6.4 10.8a3.8 3.8 0 1 1 5.2 0c-.6.6-.9 1.2-1 2.1H7.4c-.1-.9-.4-1.5-1-2.1Z', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
  svg('path', { d: 'M7.5 14.7h3M8.2 16.4h1.6', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' }),
)
const rememberLights = on => { try { sessionStorage.setItem('astrobotany.lights', String(on)) } catch {} }
const syncLights = () => { if (!lightsBtn) return; lightsBtn.setAttribute('aria-pressed', String(lights)); lightsBtn.title = lights ? 'Turn plant lights off (L)' : 'Turn plant lights on (L)' }
function setLights(on, fade = true) { lights = !!on; rememberLights(lights); syncLights(); stage?.setLights(lights, fade) }
function toggleTools(on = !isOpen('tools'), returnFocus = true) {
  if (!compact.matches) return
  if (on) { closeMore(); if (DRAWERS.some(isOpen)) drawer(null, false) }
  $('tools').classList.toggle('open', on); $('open-tools').setAttribute('aria-expanded', String(on)); shut()
  if (on) $('tools').querySelector('.sheethead .close')?.focus({ preventScroll: true })
  else if (returnFocus) $('open-tools').focus({ preventScroll: true })
}
function tools() {
  const pick = (label, list, now, set, words = o => o) => {
    const s = el('select', { 'aria-label': label, title: label, onchange: () => set(s.value) }, ...list.map(o => el('option', { value: o, textContent: words(o), selected: o === now })))
    return el('label', { className: 'pick' }, el('span', { textContent: label }), s)
  }
  const paused = stage.clock.rate === 0, single = mode !== 'review'
  const act = (label, list, go) => {
    const s = el('select', { 'aria-label': label, title: label, onchange: () => { if (s.value !== label) go(s.value); s.value = label } }, ...[label, ...list].map(o => el('option', { value: o, textContent: o, selected: o === label })))
    return el('label', { className: 'pick' }, el('span', { textContent: label }), s)
  }
  const sliders = [['Current', 0, 2.5, () => stage.world.strength.value, v => stage.world.strength.value = v], ['Speed', 0, 3, () => stage.clock.rate, v => stage.clock.rate = v], ['Glow', 0, 6, () => stage.world.glow.value, v => stage.setGlow(v)], ['Travelling light', 0, 1, () => stage.world.pulse.value, v => stage.world.pulse.value = v], ...(single ? [['Ground', 0, 1, () => stage.solid ?? 1, v => { stage.solid = v; stage.ground(v) }]] : [])]
  const more = el('details', { className: 'pop', open: tools.more }, el('summary', { textContent: 'Conditions' }), el('div', {}, ...sliders.map(a => slide(...a)))); more.ontoggle = () => tools.more = more.open
  glowInput = more.querySelector('input[aria-label="Glow"]')
  lightsBtn = el('button', { type: 'button', className: 'lights', 'aria-pressed': String(lights), 'aria-keyshortcuts': 'l', title: lights ? 'Turn plant lights off (L)' : 'Turn plant lights on (L)', onclick: () => setLights(!lights) }, bulb(), el('span', { textContent: 'Lights' }))
  const toggles = el('div', { className: 'tool-toggles' },
    lightsBtn,
    button(paused ? 'Play' : 'Pause', () => { stage.clock.rate = paused ? 1 : 0; tools() }, { title: 'P' }),
    paused && button('Step', () => { stage.clock.t += 0.1 }),
    single && button('Turn', () => { stage.controls.autoRotate = !stage.controls.autoRotate; tools() }, { 'aria-pressed': String(stage.controls.autoRotate) }),
    single && button('Person', () => { figure = !figure; stage.figure(figure); tools() }, { 'aria-pressed': String(figure), title: 'Stand a 1.8 m person beside it' }),
    single && button('Effects', () => { effects = !effects; try { localStorage.setItem('astrobotany.effects', effects ? '1' : '') } catch {} stage.effects(effects); tools() }, { 'aria-pressed': String(effects), title: 'What the plant lets go: spores, pollen, seeds, embers, bubbles. Touch it to set it off' }),
    single && button('Bones', () => { showBones = !showBones; refreshOverlay(); tools() }, { 'aria-pressed': String(showBones), title: 'Preview skeletal rig bones' }),
    single && button('Colliders', () => { showColliders = !showColliders; refreshOverlay(); tools() }, { 'aria-pressed': String(showColliders), title: 'Preview trunk & branch collision capsules' }),
    single && button('Cinema', () => { cinemaOn = !cinemaOn; stage.setCinema({ enabled: cinemaOn, preset: cinemaPreset }); syncSpecHud(); tools() }, { 'aria-pressed': String(cinemaOn), title: 'Cinematic depth of field & polygonal bokeh (three-cinematic-dof)' }),
    single && cinemaOn && pick('Lens', Object.keys(CINEMA_PRESETS), cinemaPreset, v => { cinemaPreset = v; stage.setCinema({ enabled: true, preset: v }); syncSpecHud() }),
    single && button('HUD', () => { hudOn = !hudOn; syncSpecHud(); tools() }, { 'aria-pressed': String(hudOn), title: 'Specimen telemetry overlay' }),
    single && button('Voice', () => { setAudio(!isAudioOn()); if (isAudioOn() && G) playPlantVoice(G); tools() }, { 'aria-pressed': String(isAudioOn()), title: 'Hear this species: it hums, chimes, clicks or sings from its own seed and body' }),
  )
  put($('tools'),
    el('div', { className: 'sheethead' }, el('h2', { textContent: 'View' }), button('Close', () => toggleTools(false), { className: 'close', 'aria-label': 'Close view menu' })),
    el('div', { className: 'seg', role: 'group', 'aria-label': 'Scene' }, ...(W ? [button('World', () => { scene = 'World'; stage.planet(W); tools() }, { 'aria-pressed': String(scene === 'World'), title: `${W.title}'s own sky` })] : []), ...Object.keys(SCENES).map(s => button(s, () => setScene(s), { 'aria-pressed': String(s === scene) }))),
    pick('Show', ['Full', 'Clay', 'Light', 'Outline'], view, v => { view = v; stage.view(v) }),
    single && pick('Detail', ['Auto', ...LEVELS], detail, v => { detail = v; try { localStorage.setItem('astrobotany.detail', v) } catch {} plant(bare(G), { record: false, frame: false }) }, o => o === 'Auto' ? `Auto (${pace.level})` : o),
    single && act('Camera', ['Front', 'Side', 'Above', 'Below', 'Close'], c => stage.from(c)),
    more, toggles)
  shut()
}
const slide = (label, min, max, get, set) => { const i = el('input', { type: 'range', min, max, step: 0.01, value: get(), 'aria-label': label, oninput: () => set(+i.value) }); return el('label', { className: 'mini' }, label, i) }
const setScene = s => { scene = s; stage.look(s); tools() }
/** Choose a planet: a name from PLANETS, { random: seed }, or null for any world. */
function setWorld(v) {
  if (!v) { W = null; if (scene === 'World') scene = 'Studio'; stage.look(scene) } else { scene = 'World'; const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random), w = worldOf(p); w.name = typeof v === 'string' ? v : 'random:' + v.random; w.title = typeof v === 'string' ? v : `Planet ${v.random}`; W = w; stage.planet(w) }
  guide?.draw(); markParents(); if (mode === 'review') wall.show('world'); else if (mode === 'field') field.rebuild(); else if (W && mode === 'grow') plant(inWorld(seed())); tools()
  const h = new URLSearchParams(location.hash.slice(1)); W ? h.set('world', W.name) : h.delete('world')
}

// ---- bars and shelf
function closeMore(returnFocus = false) {
  if (!moreOpen) return; moreOpen = false
  const m = $('more-menu'), b = $('open-more')
  if (m) m.hidden = true; if (b) { b.setAttribute('aria-expanded', 'false'); if (returnFocus) b.focus({ preventScroll: true }) }
}
function toggleMore() {
  const m = $('more-menu'), b = $('open-more'); if (!m || !b) return
  moreOpen = !moreOpen; if (moreOpen && isOpen('tools')) toggleTools(false)
  m.hidden = !moreOpen; b.setAttribute('aria-expanded', String(moreOpen))
  if (moreOpen) m.querySelector('button')?.focus({ preventScroll: true })
}
function bar() {
  queueMicrotask(syncNav) // fresh buttons start with the right state
  moreOpen = false
  const randomSplice = () => { const a = pickPartner(null); splicePair(a, pickPartner(a)) }
  if (mode === 'hybrid') {
    if (dockIsDrawer()) {
      const menu = el('div', { id: 'more-menu', className: 'menu', hidden: true, role: 'group', 'aria-label': 'More hybrid actions' },
        button('Splice', () => { closeMore(); randomSplice() }, { title: 'Splice two random families' }),
        button('Surprise', () => { closeMore(); growSurprise() }, { title: 'Grow a random grammar plant' }),
        button('Redo', () => { closeMore(); step(ahead, past) }, { title: 'Shift Z' }),
        button('See variations', () => { closeMore(); setMode('review', 'vary') }))
      put($('bar'),
        button('New seed', newSpecies, { className: 'main', title: 'Space' }),
        button('Vary', another, { title: 'V' }),
        iconButton('undo', '', () => step(past, ahead), { className: 'icon-only', 'aria-label': 'Undo', title: 'Undo (Z)' }),
        iconButton('more', '', toggleMore, { id: 'open-more', className: 'icon-only', 'aria-label': 'More hybrid actions', 'aria-controls': 'more-menu', 'aria-expanded': 'false', title: 'More actions' }),
        menu)
    } else {
      put($('bar'),
        button('New seed', newSpecies, { className: 'main', title: 'Space' }),
        button('Splice', randomSplice, { title: 'Splice two random families' }),
        button('Surprise', growSurprise, { title: 'Grow a random grammar plant' }),
        button('Vary', another, { title: 'V' }),
        button('Undo', () => step(past, ahead), { title: 'Z' }),
        button('Redo', () => step(ahead, past), { title: 'Shift Z' }),
        button('See variations', () => setMode('review', 'vary')))
    }
    return
  }
  if (dockIsDrawer()) {
    const menu = el('div', { id: 'more-menu', className: 'menu', hidden: true, role: 'group', 'aria-label': 'More grow actions' },
      button('Anything', () => { closeMore(); anything() }, { title: 'A' }),
      button('Splice', () => { closeMore(); splicePair() }, { title: 'Splice this family with another in Hybrid mode' }),
      button('Surprise', () => { closeMore(); growSurprise() }, { title: 'Grow a random grammar plant' }),
      button('Redo', () => { closeMore(); step(ahead, past) }, { title: 'Shift Z' }),
      button('Forward', () => { closeMore(); goPlant(onward, visited) }, { className: 'nav-fwd', title: 'The next plant again' }),
      button('See 24 more', () => { closeMore(); setMode('review', 'family', G.family) }),
      button('See variations', () => { closeMore(); setMode('review', 'vary') }))
    put($('bar'),
      button('New species', newSpecies, { className: 'main', title: 'Space' }),
      button('Vary', another, { title: 'V' }),
      button('Back', () => goPlant(visited, onward), { className: 'nav-back', title: 'The plant you looked at before' }),
      iconButton('undo', '', () => step(past, ahead), { className: 'icon-only', 'aria-label': 'Undo', title: 'Undo (Z)' }),
      iconButton('more', '', toggleMore, { id: 'open-more', className: 'icon-only', 'aria-label': 'More grow actions', 'aria-controls': 'more-menu', 'aria-expanded': 'false', title: 'More actions' }),
      menu)
  } else {
    put($('bar'),
      button('New species', newSpecies, { className: 'main', title: 'Space' }),
      button('Anything', anything, { title: 'A' }),
      button('Vary', another, { title: 'V' }),
      button('Splice', () => splicePair(), { title: 'Splice this family with another in Hybrid mode' }),
      button('Surprise', growSurprise, { title: 'Grow a random grammar plant' }),
      button('Back', () => goPlant(visited, onward), { className: 'nav-back', title: 'The plant you looked at before ([)' }),
      button('Forward', () => goPlant(onward, visited), { className: 'nav-fwd', title: 'The next plant again (])' }),
      button('Undo', () => step(past, ahead), { title: 'Z' }),
      button('Redo', () => step(ahead, past), { title: 'Shift Z' }),
      button('See 24 more', () => setMode('review', 'family', G.family)),
      button('See variations', () => setMode('review', 'vary')))
  }
}
async function keepPlant() { if (!G) return; shelf.unshift({ g: bare(G), name: G.name.common, pic: await stage.snapshot() }); shelf.length = Math.min(shelf.length, 24); store(); say('Kept on the shelf') }
const store = () => { try { localStorage.setItem('astrobotany.shelf', JSON.stringify(shelf)) } catch { shelf.pop() } drawShelf() }
function drawShelf() {
  put($('shelf'), ...shelf.map((s, i) => {
    const b = button('', () => openPlant(s.g), { title: s.name, 'aria-label': `Grow ${s.name}` }); b.append(el('img', { src: s.pic, alt: s.name }))
    return el('figure', {}, b, iconButton('close', '', () => { shelf.splice(i, 1); store() }, { className: 'drop', title: `Drop ${s.name}`, 'aria-label': `Drop ${s.name}` }))
  }))
}

// ---- small screens: drawers open one at a time, swipe or tap outside to close, and the plant refits around them
function drawer(id, on = !!id && !isOpen(id)) {
  if (on && isOpen('tools')) { $('tools').classList.remove('open'); $('open-tools').setAttribute('aria-expanded', 'false') }
  if (on) closeMore()
  const was = DRAWERS.find(isOpen)
  for (const d of DRAWERS) {
    const o = on && d === id && (d !== 'dock' || dockIsDrawer())
    $(d).classList.toggle('open', o); $('open-' + d)?.setAttribute('aria-expanded', String(o))
  }
  const now = DRAWERS.find(isOpen)
  document.body.dataset.drawer = now ?? ''
  shut()
  if (now) $(now).querySelector('.sheethead .close')?.focus({ preventScroll: true })
  else if (was && compact.matches) $('open-' + was)?.focus({ preventScroll: true })
  // Once the drawer has finished moving, fit the plant into what is left (a timer, so it also runs without animation).
  if (compact.matches && (now || was)) { clearTimeout(drawer.t); drawer.t = setTimeout(() => stage.refit(), 300) }
}
// Closed drawers and menus stay out of reach of Tab and screen readers.
function shut() {
  for (const d of ['guide', 'edit']) $(d).inert = compact.matches && !isOpen(d)
  $('dock').inert = dockIsDrawer() && !isOpen('dock')
  $('tools').inert = compact.matches && !isOpen('tools')
  $('south').inert = compact.matches && DRAWERS.some(isOpen)
}
function bindSwipe(id) {
  const box = $(id); let sx = 0, sy = 0, t0 = 0, active = false, locked = false, axis = 'y', sign = 1, last = 0, ptr = null
  const modeOf = () => (landscape.matches || tablet.matches) ? [id === 'guide' ? -1 : 1, 'x'] : [1, 'y']
  const start = (x, y, onHead) => {
    if (!compact.matches || !isOpen(id)) return false
    ;[sign, axis] = modeOf(); sx = x; sy = y; t0 = performance.now(); last = 0; active = true; locked = onHead; return true
  }
  const move = (x, y, e) => {
    if (!active) return
    const dx = x - sx, dy = y - sy, d = (axis === 'y' ? dy : dx) * sign, cross = Math.abs(axis === 'y' ? dx : dy)
    if (!locked) {
      if (Math.hypot(dx, dy) < 10) return
      if (d > cross * 1.15 && (axis === 'x' || box.scrollTop <= 1)) locked = true
      else { active = false; return }
    }
    if (d > 0) {
      e.preventDefault(); last = d; box.classList.add('dragging')
      box.style.transform = axis === 'y' ? `translateY(${d}px)` : `translateX(${d * sign}px)`
    } else { last = 0; box.style.transform = '' }
  }
  const end = () => {
    if (!active) return; active = false; ptr = null
    const dragged = box.classList.contains('dragging'); box.classList.remove('dragging'); box.style.transform = ''
    if (dragged && (last > 72 || (last > 28 && last / Math.max(1, performance.now() - t0) > 0.4))) drawer(null, false)
  }
  box.addEventListener('pointerdown', e => {
    if (!e.target.closest('.sheethead') || e.target.closest('button')) return
    if (start(e.clientX, e.clientY, true)) { ptr = e.pointerId; box.setPointerCapture?.(e.pointerId) }
  })
  box.addEventListener('pointermove', e => { if (active && locked && e.pointerId === ptr) move(e.clientX, e.clientY, e) })
  box.addEventListener('pointerup', e => { if (e.pointerId === ptr) end() })
  box.addEventListener('pointercancel', e => { if (e.pointerId === ptr) end() })
  box.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('input, select, textarea, button, .sheethead')) return
    start(e.touches[0].clientX, e.touches[0].clientY, false)
  }, { passive: true })
  box.addEventListener('touchmove', e => { if (active && ptr === null && e.touches.length === 1) move(e.touches[0].clientX, e.touches[0].clientY, e) }, { passive: false })
  box.addEventListener('touchend', () => { if (ptr === null) end() })
  box.addEventListener('touchcancel', () => { if (ptr === null) end() })
}
function syncLayout() {
  if (!compact.matches) {
    if (isOpen('tools')) { $('tools').classList.remove('open'); $('open-tools').setAttribute('aria-expanded', 'false') }
    drawer(null, false)
  } else if (tablet.matches && isOpen('dock')) drawer(null, false)
  closeMore(); placeDock(); bar(); shut(); stage.refit()
}

// ---- modes
async function setMode(m, set, family) {
  fruits?.leave()
  const was = mode; mode = m; document.body.dataset.mode = m; guide.mode()
  if (compact.matches) { drawer(null, false); if (isOpen('tools')) toggleTools(false) }
  closeMore(); bar(); tools(); drawDock()
  if (was === 'field' && m !== 'field') field.close()
  if (m === 'field') { clearParents(); if (was === 'review') wall.close(); await field.open() }
  else if (m === 'review') { clearParents(); await wall.show(set, family) }
  else {
    if (was === 'review') wall.close()
    if (m === 'grow') {
      clearParents()
      if (isHybrid(G)) await plant({ family: FAMILIES.has(hyb.a) ? hyb.a : 'netwood', seed: seed() })
      else if ((was === 'review' || was === 'field') && stage.plant && G) { stage.fit(true); label(); panel() }
      else if (G) { label(); panel() }
      else await plant({ family: 'netwood', seed: seed() })
    } else if (m === 'hybrid') {
      if (isHybrid(G)) { syncHybrid(G); if ((was === 'review' || was === 'field') && stage.plant) stage.fit(true); updateParents(); label(); panel() }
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
  if (compact.matches) { drawer(null, false); if (isOpen('tools')) toggleTools(false, false) }
  closeMore()
  if (mode === 'review') wall.close()
  if (mode === 'field') field.close()
  if (want === 'grow') clearParents()
  mode = want; document.body.dataset.mode = want; guide.mode(); bar(); tools(); drawDock()
  await plant(bare(g))
}

addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.target.closest?.('dialog')) {
    if (moreOpen) return closeMore(true)
    if (isOpen('tools')) return toggleTools(false)
    if (DRAWERS.some(isOpen)) return drawer(null, false)
  }
  if (e.target.closest?.('dialog') || e.target.matches('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
  const k = e.key.toLowerCase()
  if ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a')) return // a focused control answers its own key
  if (k === '/') { e.preventDefault(); if (compact.matches) drawer('guide', true); return guide.search() }
  if (k === 'n') { const s = Object.keys(SCENES); return setScene(s[(s.indexOf(scene) + 1) % s.length]) } if (k === 'p') { stage.clock.rate = stage.clock.rate ? 0 : 1; return tools() } if (k === 'l') { if (!e.repeat) setLights(!lights); return } if (k === 'tab') return
  if (mode === 'review') { if (k === 'escape') return setMode('grow'); return wall.key(e) }
  if (mode === 'field') { if (k === 'escape') setMode('grow'); return }
  const f = { ' ': newSpecies, a: anything, v: another, z: () => e.shiftKey ? step(ahead, past) : step(past, ahead), '[': () => goPlant(visited, onward), ']': () => goPlant(onward, visited), k: keepPlant, e: openExport, t: () => stage.poke(), escape: () => setMode('review') }[k]; if (f) { e.preventDefault(); f() }
})

try {
  stage = await createStage($('view')); stage.scene.add(parentGroup); if (effects) stage.effects(true)
  stage.onGlow((v, on) => { if (glowInput && +glowInput.value !== v) glowInput.value = v; if (on !== lights) { lights = on; rememberLights(lights); syncLights() } })
  if (!lights) stage.setLights(false, false)
  stage.look(scene); stage.restyle = () => scene === 'World' && W ? stage.planet(W) : stage.look(scene)
  wall = review({ stage, open: openPlant, current: () => G ?? resolve({ family: 'netwood', seed: 25 }), world: () => W, back: () => setMode('grow') })
  field = fieldView({ stage, world: () => W })
  guide = drawGuide({
    mode: () => mode, setMode: m => setMode(m), world: () => W, setWorld,
    pick: id => { if (compact.matches) drawer(null, false); return mode === 'review' ? wall.show('family', id).then(() => guide.mark()) : mode === 'hybrid' ? (hyb[hyb.active] = id, hyb.active = hyb.active === 'a' ? 'b' : 'a', spliceNow({ frame: false })) : (mode === 'field' ? setMode('grow') : Promise.resolve()).then(() => { const g = familyGenome(id); seeds.delete(id); return plant(g) }) },
    grow: async (g, { season }) => { if (mode !== 'grow') await setMode('grow'); await plant(g, { frame: true }); if (season !== null) glide = season },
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
  put($('open-guide'), icon('families'), el('span', { textContent: 'Families' }))
  put($('open-edit'), icon('dials'), el('span', { textContent: 'Dials' }))
  put($('open-dock'), icon('actions'), el('span', { textContent: 'Actions' }))
  put($('open-tools'), icon('view'), el('span', { textContent: 'View' }))
  placeDock(); drawDock(); bar(); drawShelf(); tools()
  for (const d of DRAWERS) { $('open-' + d).onclick = () => drawer(d); bindSwipe(d) }
  $('open-tools').onclick = () => toggleTools(); watchFamilies($('guide')); stage.quality(pace.look)
  // The badge opens the menu that changes it.
  $('detail').onclick = () => { if ($('detail').dataset.state === 'failed') return void (busy || plant(bare(G), { record: false })); if (compact.matches) toggleTools(true); const s = $('tools').querySelector('select[aria-label=Detail]'); s?.focus({ preventScroll: true }); try { s?.showPicker?.() } catch {} }
  addEventListener('click', e => { if (e.target.closest?.('[data-close]')) drawer(null, false) })
  document.addEventListener('pointerdown', e => {
    if (isOpen('tools') && !e.target.closest('#tools, #open-tools')) toggleTools(false, false)
    if (moreOpen && !e.target.closest('#more-menu, #open-more')) closeMore()
  })
  // Tap on the canvas or top margin closes an open drawer, while dragging still orbits the plant.
  let tap = null
  for (const id of ['view', 'wall']) {
    $(id).addEventListener('pointerdown', e => { if (compact.matches && DRAWERS.some(isOpen)) tap = { x: e.clientX, y: e.clientY, t: performance.now() } })
    $(id).addEventListener('pointerup', e => {
      if (!tap) return; const d = Math.hypot(e.clientX - tap.x, e.clientY - tap.y), dt = performance.now() - tap.t; tap = null
      if (d < 10 && dt < 400 && compact.matches && DRAWERS.some(isOpen)) drawer(null, false)
    })
  }
  $('north').addEventListener('click', e => { if (compact.matches && DRAWERS.some(isOpen) && !e.target.closest('button, input, select, #tools')) drawer(null, false) })
  for (const mq of [compact, tablet, landscape]) mq.addEventListener('change', syncLayout)
  shut()
  // Panels that change size (a toolbar that wraps, a dock that changes mode, a shelf that fills) leave a different clearing: frame for it.
  let raf = 0
  const ro = new ResizeObserver(() => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(() => {
      const r = $('dock').getBoundingClientRect()
      if (r.width > 1) document.documentElement.style.setProperty('--dock-w', Math.ceil(r.width) + 'px')
      stage.resize()
    })
  })
  for (const id of ['guide', 'edit', 'dock', 'tools', 'south', 'label']) ro.observe($(id))
  document.addEventListener('visibilitychange', () => pace.settle())
  // The switch and all behind it come once the first plant stands; the cutting engine only when someone asks for a fruit.
  const wantFruit = async part => { const { fruitUi } = await import('./fruit.js'); fruits = fruitUi({ stage, genome: () => G, plant, back: async () => { if (D) { const m = createPlant(D); setAge(m, age); stage.show(m, true); refreshOverlay() } } }); fruits.draw(); if (part === 'fruit' || part === 'seed') await fruits.show(part) }
  stage.onFrame((fps, dt) => {
    fruits?.step()
    if (!busy && !cinemaOn && !stage.fading && !document.hidden && (mode === 'grow' || mode === 'hybrid')) pace.frame(dt); else pace.settle()
    if (growing) { age = Math.min(1, age + 0.0035); setAge(stage.plant, age); if (age >= 1) { growing = 0; panel() } }
    if (glide !== null) { const d = ((glide - year) % 4 + 6) % 4 - 2; year = (year + Math.sign(d) * Math.min(Math.abs(d), 0.012) + 4) % 4; setSeason(year); if (Math.abs(d) < 0.013) { glide = null; panel() } }
  })
  let wide = innerWidth; addEventListener('resize', () => { stage.resize(); if (compact.matches && innerWidth !== wide) stage.refit(); wide = innerWidth })
  const h = new URLSearchParams(location.hash.slice(1)); let start = { family: 'skerry', seed: 303 }; try { if (h.get('g')) start = decode(h.get('g')); else if (h.get('seed')) start = { family: h.get('family') ?? undefined, seed: +h.get('seed') } } catch { say('That link is damaged, so here is another plant') }
  // A link can be newer than this copy of the site: say so and grow something it does have.
  if (start.family && !isHybrid(start) && !FAMILIES.has(start.family)) { say(`This site does not have “${start.family}” yet, so here is another plant`); start = { family: 'skerry', seed: 303 } } if (h.get('scene') in SCENES) setScene(h.get('scene')); if (h.has('features')) setExportFeatures(readFeatures(h.get('features')))
  const wn = h.get('world'); if (wn) { const v = wn.startsWith('random:') ? { random: +wn.slice(7) } : PLANETS[wn] ? wn : null; if (v) { const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random); W = worldOf(p); W.name = wn; W.title = typeof v === 'string' ? v : `Planet ${v.random}`; scene = 'World'; stage.planet(W); guide.draw(); tools() } }
  if (h.has('review')) { G = resolve(start); await setMode('review', h.get('review') || 'all', h.get('family') ?? undefined) }
  else if (h.has('field')) { G = resolve(start); await setMode('field'); const v = h.get('field'); if (v) field.look(v) }
  else if (isHybrid(start)) { syncHybrid(start); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; guide.mode(); bar(); tools(); drawDock(); await plant(start) }
  else await plant(start)
  wantFruit(h.get('part')).catch(e => console.warn('The fruit switch did not load', e))
  window.studio = { stage, wall, plant, setMode, drawDock, field, splice: splicePair, surprise: growSurprise, fromName: growFromName, get genome() { return G }, get mode() { return mode } }
} catch (e) {
  console.error(e); const can = navigator.gpu || document.createElement('canvas').getContext('webgl2')
  $('latin').textContent = can ? 'Something went wrong' : 'This browser cannot draw the plant'; $('common').textContent = can ? 'Reload the page to try again. If it stays, the link may be damaged.' : 'Try a current version of Chrome, Edge or Safari.'; $('detail').hidden = true
}
