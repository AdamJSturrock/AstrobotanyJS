import * as THREE from 'three/webgpu'
import { editionOf, evolve, FAMILIES, grammarPlant, PLANETS, randomPlanet, resolve, SLOTS, speciesFromName, speciesOf, splice, vary, worldOf } from '../src/index.js'
import { createPlant, setAge } from '../src/three/plant.js'
import { setSeason } from '../src/three/material.js'
import { createStage, SCENES } from './stage.js'
import { $, button, el, icon, iconButton, put, say, seed, tile } from './dom.js'
import { words } from './load.js'
import { aside, growAside, growLater, growNow, growSoon } from './growers.js'
import { createPace } from './pace.js'
import { bare, decode, encode } from './store.js'
import { createDeck } from './deck.js'
import './panels.js'
import { PANELS } from './registry.js'
import { keep, pins } from './pins.js'
import { review } from './review.js'
import { fieldView } from './field.js'
import { isAudioOn, playPlantVoice, setAudio } from './audio.js'
import { CINEMA_PRESETS } from '../src/three/cinema.js'

const past = [], ahead = [], visited = [], onward = [], 
  // How finely a plant is built. Far is the coarse copy a field draws far away: below Field, grow() alone hardly gets simpler.
  DETAIL = { Hero: { detail: 1 }, Game: { detail: 0.5 }, Field: { detail: 0.2 }, Far: { detail: 0.3, cut: 30 }, Draft: { detail: 0.35 } }, LEVELS = ['Hero', 'Game', 'Field', 'Far']
const shelf = (() => { try { return JSON.parse(localStorage.getItem('astrobotany.shelf')) ?? [] } catch { return [] } })()
let effects = (() => { try { return !!localStorage.getItem('astrobotany.effects') } catch { return false } })() // what plants let go, off until asked for
let exporter = null // the export dialog, fetched when it is opened or a link sets its switches
const exports = () => import('./export-ui.js').then(m => exporter = m)
let fruits = null // the Plant / Fruit / Seed switch (studio/fruit.js)
let G = null, D = null, W = null, stage, wall, field, mode = 'grow', scene = 'Studio', view = 'Full', detail = (() => { try { const v = localStorage.getItem('astrobotany.detail'); return v === 'Hero' || v === 'Game' ? v : 'Auto' } catch { return 'Auto' } })(), figure = false, showBones = false, showColliders = false, hudOn = false, cinemaOn = false, cinemaPreset = 'Portrait', stats = { triangles: 0, height: 1 }, busy = false, queued = null, age = 1, year = 1, growing = 0, glide = null
let lights = (() => { try { const v = sessionStorage.getItem('astrobotany.lights'); return v == null ? true : v !== 'false' && v !== '0' } catch { return true } })(), settled = null, base = null, said = ''

// One sheet and five tabs below 900 px or on a phone on its side, where the tabs stand at the right; panels at both sides above that. Shared with studio.css.
// A phone on its side is wide. Its orientation is not asked: an open keyboard makes an upright phone's page wider than it is tall.
const compact = matchMedia('(max-width: 900px), (min-width: 500px) and (max-width: 960px) and (max-height: 540px) and (min-aspect-ratio: 3/2)'), landscape = matchMedia('(min-width: 500px) and (max-width: 960px) and (max-height: 540px) and (min-aspect-ratio: 3/2)')
const memory = { get(k) { try { return localStorage.getItem('astrobotany.' + k) } catch { return null } }, set(k, v) { try { localStorage.setItem('astrobotany.' + k, v) } catch { /* private: forget */ } } }
let deck = null

// ---- hybrid mode state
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

function markParents(root = $('guide')) {
  for (const b of root.querySelectorAll('[data-family]')) { const id = b.dataset.family, on = mode === 'hybrid'; b.classList.toggle('is-a', on && id === hyb.a); b.classList.toggle('is-b', on && id === hyb.b) }
}

// ---- growing the plant on show
// The level a plant is grown at: the one chosen, or with Auto the finest this device keeps up with (studio/pace.js).
const pace = createPace({
  store: { get: () => localStorage.getItem('astrobotany.pace'), set: v => localStorage.setItem('astrobotany.pace', v) },
  onChange: p => {
    stage?.quality(p.look); const now = level()
    if (detail === 'Auto' && shown.level && LEVELS.includes(shown.level) && shown.level !== now) { say(now === 'Game' ? 'Game detail from here on, to keep this device smooth. Look, Detail has the others.' : 'This device keeps up well: back to Hero detail.', 4200); if (!busy && mode === 'grow') plant(bare(G), { record: false, frame: false }) }
    deck?.refresh()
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
  $('first')?.classList.add('gone')
  shown.key = same(g); shown.level = name; pace.settle(); refreshOverlay(); stats = { triangles: d.triangles, height: d.height }; updateParents(); return true
}
/** A quick draft of a plant that is slow to come. A fast device has the real one before this wakes. */
function glimpse(g, frame) {
  const name = level(), touch = matchMedia('(pointer: coarse)').matches
  if (name === 'Field' || name === 'Far' || shown.key === same(g) || kept.has(`${name}|${same(g)}`)) return
  const go = via => meshFor(g, 'Draft', via).then(async d => { if (G === g && shown.key !== same(g) && !kept.has(`${name}|${same(g)}`) && await present(d, g, 'Draft', frame, 300)) badge('draft') }, () => {})
  // With no second worker free, a slow device drafts on the first, ahead of the full plant.
  if (aside.ready ? pace.light && !aside.idle : pace.light || touch) return void go(growNow)
  if (pace.light) go(growAside); else setTimeout(() => { if (G === g && shown.key !== same(g) && aside.idle) go(growAside) }, 220)
}
// What Undo takes back: the plant, what was done to it, and the world and sky it stood under, as they were before a finished change.
// While a dial is dragged nothing is written down, so one drag is one step.
const snap = () => ({ g: G, work, W, scene })
function mark() { if (!settled) return; past.push(settled); if (past.length > 100) past.shift(); ahead.length = 0 }
let move = null // wakes the loop below when a different plant is asked for
async function plant(genome, { frame = true, record = true, draft = false, travel = false } = {}) {
  if (record) mark()
  const nextG = resolve(genome)
  // History of plants looked at (Back / Forward): a new family or seed, never a dial change.
  if (G && !travel && (nextG.family !== G.family || nextG.seed !== G.seed)) { visited.push(G); if (visited.length > 100) visited.shift(); onward.length = 0 }
  const other = !G || nextG.family !== G.family || nextG.seed !== G.seed; G = nextG; if (!draft) { settled = snap(); if (other) { base = settled; lately() } } syncNav(); syncHybrid(G); clearTimeout(aheadTimer)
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
  syncSpecHud(); if (!last) { label(); playPlantVoice(G); deck.refresh(); history.replaceState(null, '', '#g=' + encode(G) + (fruits?.hash() ?? '')); fruits?.draw(); lookAhead() }
}
// While you look at one plant the next "New species" grows in the background, so pressing it shows it at once.
let upNext = null, aheadTimer = 0
const footing = () => JSON.stringify([same(G), [...pins], [...keep], W?.name, level()])
function lookAhead() {
  clearTimeout(aheadTimer); aheadTimer = setTimeout(async () => {
    await words()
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
const rollSpecies = () => pinned(!isHybrid(G) && W && !keep.size ? inWorld(seed(), W.families.has(G.family) ? { family: G.family } : {}) : evolve(G, seed(), [...keep])), newSpecies = async () => { await words(); const g = upNext && upNext.on === footing() ? upNext.g : rollSpecies(); upNext = null; return plant(g) }, anything = () => plant(inWorld(seed()) ?? { seed: seed() }), another = () => plant(pinned(vary(G, seed())), { frame: false })
// Back and Forward grey out when there is no plant that way.
const syncNav = () => {
  for (const b of document.querySelectorAll('.nav-back')) b.disabled = !visited.length; for (const b of document.querySelectorAll('.nav-fwd')) b.disabled = !onward.length
  for (const b of document.querySelectorAll('.do-undo')) b.disabled = !past.length; for (const b of document.querySelectorAll('.do-redo')) b.disabled = !ahead.length; for (const b of document.querySelectorAll('.do-compare')) b.disabled = !before()
}
const goPlant = (from, to) => { const g = from.pop(); if (!g) return say(from === visited ? 'No earlier plant' : 'No later plant'); to.push(G); plant(g, { travel: true }); syncNav() }
const step = (from, to) => {
  const s = from.pop(); if (!s) return say(from === past ? 'Nothing to undo' : 'Nothing to redo'); to.push(settled); work = s.work
  if (s.W !== W || s.scene !== scene) { W = s.W; scene = s.scene; scene === 'World' && W ? stage.planet(W) : stage.look(scene) }
  const want = isHybrid(s.g) ? 'hybrid' : 'grow'
  if (mode !== want && mode !== 'review') { mode = want; document.body.dataset.mode = want; if (want === 'grow') clearParents(); bar() }
  plant(s.g, { record: false, frame: false }); syncNav()
}
/** What the plant was before you changed it: as it first came, or the plant before when nothing was changed. */
const before = () => { const b = settled && base && (same(base.g) !== same(settled.g) || base.work !== settled.work) ? base : past.at(-1); return b && (b.g !== G || b.work !== work) ? b : null }
let peeking = 0
async function compare(on) {
  const mine = ++peeking; document.body.classList.toggle('comparing', on)
  if (!on) { if (compare.shown && D && stage.plant) { compare.shown = false; const m = createPlant(D); setAge(m, age); stage.show(m, false); refreshOverlay() } return }
  const b = before(); if (!b || busy || (fruits && fruits.part !== 'plant') || mode === 'review' || mode === 'field') return
  const now = work; work = b.work; const p = meshFor(b.g, shown.level === 'Draft' ? level() : shown.level ?? level()); work = now // the key is read at once
  try { const d = await p; if (mine !== peeking) return; compare.shown = true; const m = createPlant(d); setAge(m, age); stage.show(m, false); say(b === base ? 'As it first came' : 'As it was before', 900) } catch { /* it grows again another time */ }
}
/** The last plants you looked at, for Yours. */
const recent = (() => { try { return JSON.parse(memory.get('recent')) ?? [] } catch { return [] } })()
function lately() { const i = recent.findIndex(r => r.g.family === G.family && r.g.seed === G.seed); if (i >= 0) recent.splice(i, 1); recent.unshift({ g: bare(G), name: G.name.common }); recent.length = Math.min(recent.length, 24); memory.set('recent', JSON.stringify(recent)) }

// ---- hybrid actions
const spliceNow = async ({ frame = false, draft = false, record = true, newSeed = false } = {}) => {
  await words() // a parent's limbs are read from what it is said to look like
  const s = newSeed ? seed() : (G?.seed ?? seed())
  return plant(splice(hyb.a, hyb.b, s, { slots: { ...hyb.slots }, blend: hyb.blend, mode: hyb.mode }), { frame, draft, record })
}
async function splicePair(a, b) {
  await words()
  if (a) hyb.a = a; else if (!isHybrid(G) && G?.family && FAMILIES.has(G.family)) hyb.a = G.family
  hyb.b = b ?? pickPartner(hyb.a)
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; bar() }
  await spliceNow({ frame: true, newSeed: true })
}
async function growSurprise() {
  await words()
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; bar() }
  clearParents(); await plant(grammarPlant(seed()), { frame: true })
}
async function growFromName(text) {
  const q = String(text ?? '').trim(); if (!q) return; await words()
  if (mode !== 'hybrid') { if (mode === 'review') wall.close(); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; bar() }
  const same = G?.formula?.input?.toLowerCase() === q.toLowerCase()
  clearParents(); const g = speciesFromName(q, same ? seed() : undefined); await plant(g, { frame: true }); say(`Grew ${g.name.common}`)
}

// ---- words on the page
function label() {
  const f = editionOf(FAMILIES.get(G.family), G.edition), kept = shelf.some(s => JSON.stringify(s.g) === JSON.stringify(bare(G)))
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
  const heart = $('keep'); if (heart) { heart.setAttribute('aria-pressed', String(kept)); heart.title = kept ? 'Kept. It waits under Find, Yours' : 'Keep this plant (K)' }
}
const heldStill = () => stage.clock.rate === 0
/** What a panel may ask for and do (studio/registry.js). */
const api = {
  genome: () => G, mesh: () => D, plant, stats: () => stats, level, mode: () => mode, world: () => W, say, get stage() { return stage }, growNow: (g, options) => growNow(g, { ...options, ...work }), save: (...a) => save(...a),
  /** Change part of the plant. draft: still being dragged, so a quick one will do and Undo ignores it. */
  change: (part, { draft = false, frame = false } = {}) => plant({ ...bare(G), ...part }, { frame, draft, record: !draft }),
  open: (id, options) => { const p = PANELS.get(id); if (p) return deck.show(p.group, id, options) }, refresh: () => deck.refresh(), act: id => ACTS[id]?.(), field: () => field,
  family: () => mode === 'review' ? wall.family : mode === 'hybrid' ? hyb[hyb.active] : G?.family, pick: pickFamily, markParents, setWorld, setMode, openPlant: g => openPlant(g),
  // Age, season and life stage
  age: () => age, setAge(v) { age = v; growing = 0; setAge(stage.plant, v) }, sprout() { growing = 1; age = 0.02; setAge(stage.plant, age) }, season: () => year, setSeason(v) { year = v; glide = null; setSeason(v) }, glide(i) { glide = i },
  lifeStage: () => G?.genes.stage ?? 0.4, fallen: () => G?.genes.fallen ?? 0, setStage(v, draft = false, fallen) { const was = G?.genes.fallen ?? 0, genes = { ...G.genes, stage: v }; if (fallen !== undefined) genes.fallen = fallen; plant({ ...bare(G), genes }, { frame: fallen !== undefined && fallen !== was, record: !draft, draft }) },
  /** What is done to this plant and is not part of its species, such as the saw: grow()'s own options. */
  work: () => work, setWork(next, draft = false) { const was = !!work.saw; if (!draft) mark(); work = Object.fromEntries(Object.entries({ ...work, ...next }).filter(([, v]) => v)); return plant(bare(G), { frame: !draft && was !== !!work.saw, record: false, draft }) },
  // Two families in one
  hybrid: () => hyb, splice: () => splicePair(), pickSide(side) { hyb.active = side; deck.refresh() }, setSlot(slot, side) { hyb.slots[slot] = side; spliceNow() },
  mixSlots() { for (const s of SLOTS) hyb.slots[s] = Math.random() < 0.5 ? 'a' : 'b'; const first = hyb.slots[SLOTS[0]]; if (SLOTS.every(s => hyb.slots[s] === first)) hyb.slots[SLOTS[Math.floor(Math.random() * SLOTS.length)]] = first === 'a' ? 'b' : 'a'; spliceNow() },
  setBlend(v, draft) { hyb.blend = v; spliceNow({ draft, record: !draft }) }, setHybridMode(x) { hyb.mode = x === 'graft' ? 'graft' : 'slots'; spliceNow() }, swapParents() { [hyb.a, hyb.b] = [hyb.b, hyb.a]; spliceNow() },
  randomPair() { const a = pickPartner(null); splicePair(a, pickPartner(a)) }, resplice: () => spliceNow({ frame: true }), surprise: growSurprise, fromName: growFromName,
  // Light, camera and drawing
  scene: () => scene, setScene: s => setScene(s), lights: () => lights, setLights, togglePause, view: () => view, setView(v) { view = v; stage.view(v); deck.refresh() },
  detail: () => detail, setDetail(v) { detail = v; memory.set('detail', v); if (mode === 'grow' || mode === 'hybrid') plant(bare(G), { record: false, frame: false }); deck.refresh() },
  cinema: () => ({ on: cinemaOn, preset: cinemaPreset, presets: Object.keys(CINEMA_PRESETS) }), setCinema(on, preset) { cinemaOn = on; if (preset) cinemaPreset = preset; stage.setCinema({ enabled: on, preset: cinemaPreset }); syncSpecHud(); deck.refresh() },
  effects: () => effects, setEffects(on) { effects = on; memory.set('effects', on ? '1' : ''); stage.effects(on).catch(() => say('Effects did not load. Try again.')) }, voice: isAudioOn, setVoice(on) { setAudio(on); if (on && G) playPlantVoice(G) },
  person: () => figure, setPerson(on) { figure = on; stage.figure(on) }, overlay: () => ({ bones: showBones, colliders: showColliders }), setOverlay(o) { if ('bones' in o) showBones = !!o.bones; if ('colliders' in o) showColliders = !!o.colliders; refreshOverlay() }, hud: () => hudOn, setHud(on) { hudOn = on; syncSpecHud() },
  // Keeping and sharing
  shelf: () => shelf, recent: () => recent, keepPlant: () => keepPlant(), dropPlant(i) { shelf.splice(i, 1); store() }, goBack: () => goPlant(visited, onward), goForward: () => goPlant(onward, visited), syncNav,
  openExport: () => openExport(), savePicture: () => savePicture(), shareUrl: () => shareUrl(), copyLink: () => copyLink(), copyCode: () => copyCode(),
  // Finding
  growAnswer: async (g, { season }) => { if (mode !== 'grow') await setMode('grow'); await plant(g, { frame: true }); if (season !== null) glide = season },
  describe(text) { said = text; deck.show('find', 'describe', {}) }, said: () => { const t = said; said = ''; return t }, roomToType: () => { if (matchMedia('(pointer: coarse)').matches) deck.tall() },
  keys: () => import('./welcome.js').then(w => w.keysCard()), welcome: () => { deck.close(); return import('./welcome.js').then(w => w.welcome(() => memory.set('welcome', '1'))) },
}
/** A family was chosen in Find: grow it, show shelves of it, or make it a parent. */
async function pickFamily(id) {
  deck.half(); if (mode === 'review') return wall.show('family', id).then(() => deck.refresh())
  if (mode === 'hybrid') { hyb[hyb.active] = id; hyb.active = hyb.active === 'a' ? 'b' : 'a'; return spliceNow() }
  if (mode === 'field') await setMode('grow'); const g = familyGenome(id); seeds.delete(id); return plant(g)
}

// ---- pictures, links and files
const copy = (text, ok) => navigator.clipboard ? navigator.clipboard.writeText(text).then(() => say(ok), () => say('This browser would not copy. Take the address of the page instead.')) : say('This browser cannot copy. Take the address of the page instead.')
const save = (href, ext, stem) => {
  const name = (stem ?? G?.name.latin ?? 'plant').toLowerCase().replace(/\s+/g, '-')
  el('a', { href, download: `${name}.${ext}` }).click()
  if (href.startsWith('blob')) setTimeout(() => URL.revokeObjectURL(href), 5000)
}
function refreshOverlay() {
  if (!stage) return; const d = D, bones = showBones, colliders = showColliders; stage.setOverlay(null)
  if ((bones || colliders) && d) import('../src/three/rig.js').then(({ createRigOverlay }) => { if (d === D && bones === showBones && colliders === showColliders) stage.setOverlay(createRigOverlay(d, { showBones, showColliders })) }, () => say('The bones did not load. Try again.'))
}
async function openExport() {
  if (!G) return
  let openExportDialog; try { ({ openExportDialog } = await exports()) } catch { return say('The export panel did not load. Check the connection and try again.', 5000) }
  openExportDialog({
    genome: G,
    meshData: D,
    detailName: level(), made: work,
    growNow: (g, options) => growNow(g, { ...options, ...work }),
    stage,
    save,
    overlayState: () => ({ bones: showBones, colliders: showColliders }),
    toggleOverlay: (b, c) => { showBones = !!b; showColliders = !!c; refreshOverlay(); deck.refresh() },
  })
}
async function savePicture() { save(await stage.snapshot(0, true), 'png', mode === 'review' ? `review-${wall?.state.set ?? 'wall'}` : null); say('Picture saved') }
function shareUrl() {
  if (mode === 'review' && wall) {
    const p = new URLSearchParams(), s = wall.state; p.set('review', s.set)
    if (s.set === 'family' && s.family) p.set('family', s.family)
    if (W) p.set('world', W.name)
    if (scene !== 'Studio' && scene !== 'World') p.set('scene', scene)
    return `${location.origin}${location.pathname}#${p}`
  }
  const x = exporter?.exportLink(); return x ? `${location.href}&features=${x}` : location.href // what the export panel was set to goes with it
}
const copyLink = () => copy(shareUrl(), 'Link copied')
const copyCode = () => G && copy(`import { createPlant } from 'astrobotanyjs/three/index'\n\nscene.add(createPlant(${JSON.stringify(bare(G))}${Object.keys(work).length ? ', ' + JSON.stringify(work) : ''}))`, 'Code copied')
const rememberLights = on => { try { sessionStorage.setItem('astrobotany.lights', String(on)) } catch { /* private: forget */ } }
function setLights(on, fade = true) { lights = !!on; rememberLights(lights); stage?.setLights(lights, fade) }
function togglePause() { stage.clock.rate = heldStill() ? 1 : 0; say(heldStill() ? 'Paused' : 'Playing', 900); deck.refresh() }
const setScene = s => { if (s === scene) return; if (settled) mark(); scene = s; s === 'World' && W ? stage.planet(W) : stage.look(s); if (settled) settled = snap(); syncNav(); deck?.refresh() }
/** Choose a planet: a name from PLANETS, { random: seed }, or null for any world. */
function setWorld(v) {
  if (!v) { W = null; if (scene === 'World') scene = 'Studio'; stage.look(scene) } else { scene = 'World'; const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random), w = worldOf(p); w.name = typeof v === 'string' ? v : 'random:' + v.random; w.title = typeof v === 'string' ? v : `Planet ${v.random}`; W = w; stage.planet(w) }
  if (mode === 'review') wall.show('world'); else if (mode === 'field') field.rebuild(); else if (W && mode === 'grow') plant(inWorld(seed())); else if (settled) { mark(); settled = snap(); syncNav() } deck.refresh()
  const h = new URLSearchParams(location.hash.slice(1)); W ? h.set('world', W.name) : h.delete('world')
}

// ---- the row under the plant: what you reach for all the time
const ACTS = { new: () => newSpecies(), surprise: () => anything(), vary: () => another(), undo: () => step(past, ahead), redo: () => step(ahead, past), grammar: () => growSurprise() }
function bar() {
  const act = (id, name, text, title, props = {}) => iconButton(name, text, ACTS[id], { title, 'aria-label': title.replace(/ \(.*/, ''), ...props })
  const see = iconButton('compare', '', null, { className: 'quiet do-compare', title: 'Hold to see it as it was before (C)', 'aria-label': 'Hold to see it as it was before' })
  see.onpointerdown = e => { see.setPointerCapture(e.pointerId); compare(true) }; see.onpointerup = see.onpointercancel = see.onblur = () => compare(false); see.oncontextmenu = e => e.preventDefault()
  see.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); compare(true) } }; see.onkeyup = () => compare(false)
  put($('bar'), el('div', { className: 'cluster' }, act('undo', 'undo', '', 'Undo (Z)', { className: 'quiet do-undo' }), act('redo', 'redo', '', 'Redo (Shift Z)', { className: 'quiet do-redo' }), see),
    el('div', { className: 'cluster' }, act('vary', 'vary', 'Small change', 'Small change: the same plant, nudged (V)', { className: 'vary' }), act('surprise', 'spark', compact.matches && innerWidth < 480 ? 'Surprise' : 'Surprise me', 'Surprise me: any plant at all (A)', { className: 'surprise' }), act('new', 'dice', innerWidth < 480 ? 'New' : mode === 'hybrid' ? 'New mix' : 'New plant', mode === 'hybrid' ? 'New mix: the same two families, another seed (Space)' : 'New plant: another of this family (Space)', { className: 'main' })))
  syncNav()
}
async function keepPlant() { if (!G) return; shelf.unshift({ g: bare(G), name: G.name.common, pic: await stage.snapshot() }); shelf.length = Math.min(shelf.length, 24); store(); label(); say('Kept. It waits under Find, Yours') }
const store = () => { try { localStorage.setItem('astrobotany.shelf', JSON.stringify(shelf)) } catch { shelf.pop() } if (G) label(); deck.refresh() }

// ---- modes
async function setMode(m, set, family) {
  if (m === 'field' && !stage.renderer.backend.isWebGPUBackend) return say('The forest needs WebGPU, which this browser does not have. A current Chrome or Edge does.', 6000) // its plants live on the graphics card
  fruits?.leave()
  const was = mode; mode = m; document.body.dataset.mode = m
  if (m !== was && (m === 'review' || m === 'field')) deck.close()
  bar(); deck.relay()
  if (was === 'field' && m !== 'field') field.close()
  if (m === 'field') { clearParents(); if (was === 'review') wall.close(); await field.open() }
  else if (m === 'review') { clearParents(); await wall.show(set, family) }
  else {
    if (was === 'review') wall.close()
    if (m === 'grow') {
      clearParents()
      if (isHybrid(G)) await plant({ family: FAMILIES.has(hyb.a) ? hyb.a : 'netwood', seed: seed() })
      else if ((was === 'review' || was === 'field') && stage.plant && G) { stage.fit(true); label() }
      else if (G) { label() }
      else await plant({ family: 'netwood', seed: seed() })
    } else if (m === 'hybrid') {
      if (isHybrid(G)) { syncHybrid(G); if ((was === 'review' || was === 'field') && stage.plant) stage.fit(true); updateParents(); label() }
      else {
        if (G?.family && FAMILIES.has(G.family)) hyb.a = G.family
        if (!FAMILIES.has(hyb.b) || hyb.b === hyb.a) hyb.b = pickPartner(hyb.a)
        await spliceNow({ frame: true, newSeed: true })
      }
    }
  }
  deck.refresh()
}
const openPlant = async g => {
  const want = isHybrid(g) ? 'hybrid' : 'grow'
  fruits?.leave(); deck.half(); const was = mode
  if (mode === 'review') wall.close()
  if (mode === 'field') field.close()
  if (want === 'grow') clearParents()
  mode = want; document.body.dataset.mode = want; bar(); if (was !== want) deck.relay()
  await plant(bare(g))
}

addEventListener('keydown', e => {
  if (e.key === 'Escape' && !e.target.closest?.('dialog')) { if ($('hint')) return $('hint').querySelector('button')?.click(); if (deck?.bare) return deck.hide(false); if (deck?.group) return deck.close() }
  if (e.target.closest?.('dialog') || e.target.matches('input:not([type=range], [type=checkbox]), select, textarea') || e.metaKey || e.ctrlKey || e.altKey || !stage) return
  const k = e.key.toLowerCase()
  if ((k === ' ' || k === 'enter') && e.target.closest('button, summary, a, input')) return // a focused control answers its own key
  if (e.target.matches('input') && /^(arrow|home|end|page)/.test(k)) return
  if (k === '/') { e.preventDefault(); return deck.show('find', 'plants', { focus: true }) } if (k === '?') return api.keys()
  if (k === 'h') return deck.hide(); if (k === 'f') return deck.toggle('left'); if (k === 'g') return deck.toggle('right'); const tab = ['find', 'shape', 'look', 'world', 'share'][+k - 1]; if (tab) return deck.show(tab)
  if (k === 'n') { const s = Object.keys(SCENES); return setScene(s[(s.indexOf(scene) + 1) % s.length]) } if (k === 'p') return togglePause(); if (k === 'l') { if (!e.repeat) { setLights(!lights); deck.refresh() } return } if (k === 'tab') return
  if (mode === 'review') { if (k === 'escape') return setMode('grow'); return wall.key(e) }
  if (mode === 'field') { if (k === 'escape') setMode('grow'); return }
  if (k === 'c') { if (!e.repeat) compare(true); return }
  const f = { ' ': newSpecies, a: anything, v: another, z: () => e.shiftKey ? step(ahead, past) : step(past, ahead), '[': () => goPlant(visited, onward), ']': () => goPlant(onward, visited), k: keepPlant, e: openExport, t: () => stage.poke(), escape: () => setMode('review') }[k]; if (f) { e.preventDefault(); f() }
})
addEventListener('keyup', e => { if (e.key.toLowerCase() === 'c') compare(false) }); addEventListener('blur', () => compare(false))

try {
  stage = await createStage($('view')); stage.scene.add(parentGroup); if (effects) stage.effects(true)
  stage.onGlow((v, on) => { if (on !== lights) { lights = on; rememberLights(lights) } })
  if (!lights) stage.setLights(false, false)
  stage.look(scene); stage.restyle = () => scene === 'World' && W ? stage.planet(W) : stage.look(scene)
  wall = review({ stage, open: openPlant, current: () => G ?? resolve({ family: 'netwood', seed: 25 }), world: () => W, back: () => setMode('grow') })
  field = fieldView({ stage, world: () => W })
  deck = createDeck({ api, small: compact, side: landscape, onRoom: now => stage.refit(now) }); stage.panels = deck.room
  bar(); put($('corner'), iconButton('heart', '', () => keepPlant(), { id: 'keep', className: 'quiet', 'aria-label': 'Keep this plant', title: 'Keep this plant (K)' }), iconButton('help', '', () => compact.matches ? api.welcome() : api.keys(), { className: 'quiet', id: 'help', 'aria-label': 'Help', title: 'Keys (?)' }))
  watchFamilies($('guide')); stage.quality(pace.look); deck.relay()
  // The badge opens the panel that changes it.
  $('detail').onclick = () => { if ($('detail').dataset.state === 'failed') return void (busy || plant(bare(G), { record: false })); api.open('detail') }
  // A tap on the plant puts a tall sheet back to half; a drag still turns the plant.
  let tap = null; $('view').addEventListener('pointerdown', e => { tap = { x: e.clientX, y: e.clientY, t: performance.now() } }); $('view').addEventListener('pointerup', e => { if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 10 && performance.now() - tap.t < 400) deck.half(); tap = null })
  landscape.addEventListener('change', bar); compact.addEventListener('change', bar)
  // The row and the name change height when they wrap: that leaves a different clearing, so frame for it.
  let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => stage.refit()) })
  for (const id of ['south', 'north']) ro.observe($(id))
  document.addEventListener('visibilitychange', () => pace.settle())
  // The switch and all behind it come once the first plant stands; the cutting engine only when someone asks for a fruit.
  const wantFruit = async part => { const { fruitUi } = await import('./fruit.js'); fruits = fruitUi({ stage, genome: () => G, plant, back: async () => { if (D) { const m = createPlant(D); setAge(m, age); stage.show(m, true); refreshOverlay() } } }); fruits.draw(); if (part === 'fruit' || part === 'seed') await fruits.show(part) }
  stage.onFrame((fps, dt) => {
    fruits?.step()
    if (!busy && !cinemaOn && !stage.fading && !document.hidden && (mode === 'grow' || mode === 'hybrid')) pace.frame(dt); else pace.settle()
    if (growing) { age = Math.min(1, age + 0.0035); setAge(stage.plant, age); if (age >= 1) { growing = 0; deck.refresh() } }
    if (glide !== null) { const d = ((glide - year) % 4 + 6) % 4 - 2; year = (year + Math.sign(d) * Math.min(Math.abs(d), 0.012) + 4) % 4; setSeason(year); if (Math.abs(d) < 0.013) { glide = null; deck.refresh() } }
  })
  addEventListener('resize', () => deck.relay())
  const h = new URLSearchParams(location.hash.slice(1)); let start = { family: 'skerry', seed: 303 }; try { if (h.get('g')) start = decode(h.get('g')); else if (h.get('seed')) start = { family: h.get('family') ?? undefined, seed: +h.get('seed') } } catch { say('That link is damaged, so here is another plant') }
  // A link can be newer than this copy of the site: say so and grow something it does have.
  if (start.family && !isHybrid(start) && !FAMILIES.has(start.family)) { say(`This site does not have “${start.family}” yet, so here is another plant`); start = { family: 'skerry', seed: 303 } } if (h.get('scene') in SCENES) setScene(h.get('scene')); if (h.has('features')) Promise.all([exports(), import('../src/features.js')]).then(([m, f]) => m.setExportFeatures(f.readFeatures(h.get('features')))).catch(() => {})
  const wn = h.get('world'); if (wn) { const v = wn.startsWith('random:') ? { random: +wn.slice(7) } : PLANETS[wn] ? wn : null; if (v) { const p = typeof v === 'string' ? PLANETS[v] : randomPlanet(v.random); W = worldOf(p); W.name = wn; W.title = typeof v === 'string' ? v : `Planet ${v.random}`; scene = 'World'; stage.planet(W) } }
  if (h.has('review')) { G = resolve(start); await setMode('review', h.get('review') || 'all', h.get('family') ?? undefined) }
  else if (h.has('field')) { G = resolve(start); await setMode('field'); const v = h.get('field'); if (v) field.look(v) }
  else if (isHybrid(start)) { syncHybrid(start); mode = 'hybrid'; document.body.dataset.mode = 'hybrid'; bar(); await plant(start) }
  else await plant(start)
  wantFruit(h.get('part')).catch(e => console.warn('The fruit switch did not load', e))
  window.studio = { stage, wall, plant, setMode, deck, api, field, splice: splicePair, surprise: growSurprise, fromName: growFromName, get genome() { return G }, get mode() { return mode } }
  if (!memory.get('welcome') && !document.hidden) setTimeout(() => api.welcome(), 900)
} catch (e) {
  console.error(e); document.body.classList.add('broken'); const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } })()
  put($('sorry'), el('h1', { textContent: 'This browser cannot draw the plants' }), el('p', { textContent: navigator.gpu || gl ? 'The 3D part did not start. Close other tabs with 3D in them, then reload.' : 'It has neither WebGPU nor WebGL 2 switched on. A current Chrome, Edge, Firefox or Safari has one of them; if this is one, look for “hardware acceleration” in its settings.' }), el('div', { className: 'row' }, button('Reload', () => location.reload(), { className: 'main' }), el('a', { href: 'gallery/', textContent: 'See the picture gallery' }))); $('sorry').hidden = false
}
