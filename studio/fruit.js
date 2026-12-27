// The Studio's Plant / Fruit / Seed switch, the knife, and what a plant bears. The fruit, whole and in pieces, is src/three/slice-view.js;
// a worker grows and cuts it (growers.js cutSoon). The page only asks for words here: bearsOf() is a table.
import * as THREE from 'three/webgpu'
import { FAMILIES } from '../src/index.js'
import { bearsOf } from '../src/parts/harvest-table.js'
import { growing } from './load.js'
import { createGermination } from '../src/three/seeds.js'
import { createPlant } from '../src/three/plant.js'
import { createSlicer } from '../src/three/slice-view.js'
import { $, button, el, put, say, tile } from './dom.js'
import { cutSoon } from './growers.js'
import { bare } from './store.js'

const CUTS = [['best', 'Best cut'], ['half', 'Half'], ['across', 'Across'], ['wedge', 'Wedge'], ['slices', 'Slices']], larder = g => FAMILIES.get(g?.family)?.habitat === 'larder'
/** What the switch calls it: what this species, or what it was given, really bears. null: nothing. */
export function nounOf(g) {
  if (!g || g.hybrid || g.grammar || g.formula || !FAMILIES.has(g.family) || larder(g)) return null; const b = g.bearing, own = bearsOf(g.family); if (b === 'none' || b === 0 || b?.fruit === 'none') return null
  const from = typeof b === 'string' ? b : b?.fruit?.family ?? b?.fruit; if (from && FAMILIES.has(from)) return larder({ family: from }) ? FAMILIES.get(from).group === 'vegetable' ? 'Vegetable' : 'Fruit' : bearsOf(from).noun
  return { 'Spore case': 'Spores', 'Seed head': 'Seed head' }[own.noun] ?? own.noun
}

export function fruitUi({ stage, genome, plant, back }) {
  let part = 'plant', view = null, run = 0, tools = false, free = false, sprout = null
  const row = el('div', { id: 'bears', role: 'group', 'aria-label': 'What to look at' }), bar = el('div', { id: 'knife', role: 'toolbar', 'aria-label': 'Slice' }), menu = el('div', { id: 'bearmenu', role: 'dialog', 'aria-label': 'What it bears', hidden: true }); $('toprow').after(row); $('south').prepend(bar); document.body.append(menu)
  const draw = () => {
    const g = genome(), noun = nounOf(g), on = document.body.dataset.mode === 'grow' && !!g; row.hidden = !on || larder(g) || !!g?.hybrid; if (row.hidden) { bar.hidden = true; return }
    put(row, el('div', { className: 'seg' }, ...[['plant', 'Plant'], noun && ['fruit', noun], ['seed', 'Seed']].filter(Boolean).filter(([k]) => k !== 'seed' || !bearsOf(g.family).fruitless || bearsOf(g.family).group !== 'crystals').map(([k, t]) => button(t, () => show(k), { 'aria-pressed': String(part === k), 'data-part': k }))), button('Change', () => menu.hidden ? openMenu() : shut(), { className: 'ghost', 'aria-expanded': String(!menu.hidden), title: 'Give this plant another fruit, vegetable or seed' }))
    bar.hidden = part === 'plant' || !!sprout; if (bar.hidden) return
    put(bar, button(tools ? 'Done' : 'Slice', () => { tools = !tools; if (!tools) setFree(false); draw() }, { className: tools ? '' : 'primary', 'aria-expanded': String(tools) }), ...(tools ? [...CUTS.map(([k, t]) => button(t, () => { setFree(false); draw(); view?.style(k, stage.camera) })), button('Free', () => { setFree(!free); draw(); if (free) say('Swipe across it to cut. Start beside it to turn it.') }, { 'aria-pressed': String(free) }), button('Put back together', () => view?.reset())] : []))
  }
  const setFree = on => { free = on; stage.renderer.domElement.style.cursor = on ? 'crosshair' : '' }
  const hash = () => part === 'plant' ? '' : `&part=${part}`, link = () => history.replaceState(null, '', location.hash.replace(/&part=\w+/, '') + hash())

  /** A short move of the camera towards a point, then on with what comes next. */
  const glide = (to, near, ms = 420) => new Promise(ok => { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return ok(); const c = stage.camera, t = stage.controls.target, a = c.position.clone(), b = t.clone(), e = to.clone().add(a.clone().sub(b).multiplyScalar(near)), t0 = performance.now(), go = () => { const k = Math.min(1, (performance.now() - t0) / ms), s = k * k * (3 - 2 * k); t.lerpVectors(b, to, s); c.position.lerpVectors(a, e, s); k < 1 ? requestAnimationFrame(go) : ok() }; go(); setTimeout(ok, ms + 400) })
  async function show(k, { quiet = false } = {}) {
    if (k === part && !quiet) return; const g = genome(), mine = ++run, was = part; part = k; setFree(false); shut(); unsprout(); draw(); link(); if (k === 'plant') { drop(); await back(); return draw() }
    say(k === 'seed' ? 'Finding its seed...' : 'Picking one...', 1500); const next = createSlicer({ of: bare(g), want: k }, { slice: cutSoon, detail: 0.3, fine: 0.8 })
    try { await next.ready } catch (e) { console.error(e); if (mine === run) { part = was; draw(); say('That one would not come. Try again.') } next.dispose(); return } if (mine !== run) return next.dispose()
    const at = next.whole.place, old = stage.plant?.geometry.boundingBox; if (was === 'plant' && old && !quiet) await glide(at ? new THREE.Vector3(at[12], at[13], at[14]) : old.getCenter(new THREE.Vector3()), 0.3); if (mine !== run) return next.dispose()
    drop(); view = next; const box = createPlant(next.whole), b = box.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), m = Math.max(s.x, s.y, s.z) * 0.62; b.min.x = b.min.z = -m * 1.5; b.max.x = b.max.z = m * 1.5; b.max.y = Math.max(b.max.y, m); stage.show(box, true); box.visible = false; stage.scene.add(next.group); next.on('cut', () => { if (next.pieces.some(p => p.data.seeds?.length)) say('Tap a seed in it to take it out.') }); draw()
  }
  const drop = () => { view?.dispose(); view = null }, leave = () => { if (part === 'plant') return; run++; part = 'plant'; setFree(false); unsprout(); drop(); draw(); link() }

  // ---- strokes and taps on the picture, before the camera controls see them
  const canvas = stage.renderer.domElement, fingers = new Set(); let stroke = null
  const over = (x, y) => view?.pieces.some(p => { const v = p.object.getWorldPosition(new THREE.Vector3()), far = v.distanceTo(stage.camera.position), r = p.radius * stage.camera.projectionMatrix.elements[5] / far * innerHeight / 2; v.project(stage.camera); return Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y) < r * 1.1 + 12 })
  addEventListener('pointerdown', e => { if (e.target !== canvas || !view) return; fingers.add(e.pointerId); if (fingers.size > 1) { stroke = null; stage.controls.enabled = true; return } stroke = { a: [e.clientX, e.clientY], cut: free && over(e.clientX, e.clientY) }; if (stroke.cut) stage.controls.enabled = false }, true)
  const lift = e => { if (!fingers.delete(e.pointerId)) return; const s = stroke; stroke = null; stage.controls.enabled = true; if (!s || !view) return; const b = [e.clientX, e.clientY], l = Math.hypot(b[0] - s.a[0], b[1] - s.a[1]); if (l < 8) return void tap(...b); if (!s.cut) return; const k = Math.max(0.15, 60 / l), more = (p, q) => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k]; view.cutLine(more(s.a, b), more(b, s.a), stage.camera, [innerWidth, innerHeight]).then(got => { if (!got.length && !view?.busy) say(view?.pieces.length >= 8 ? 'Eight pieces is as many as it goes into.' : 'Swipe right across it.') }) }
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', e => { fingers.delete(e.pointerId); stroke = null; stage.controls.enabled = true }, true)

  // ---- a seed out of the fruit, planted, and grown into the same plant
  const ray = new THREE.Raycaster(), seedCard = el('div', { id: 'seedcard', hidden: true }); document.body.append(seedCard)
  function tap(x, y) {
    if (!view || part !== 'fruit') return; ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), stage.camera); const s = view.seedAt(ray); if (!s) return; view.take(s.n)
    put(seedCard, el('b', { textContent: 'Its seed, in your hand' }), button('Plant it', () => sow(s.at), { className: 'primary' }), button('Put it down', () => { seedCard.hidden = true })); seedCard.hidden = false
  }
  async function sow(from) {
    seedCard.hidden = true; const g = genome(), mine = ++run, grown = cutSoon({ plant: bare(g), detail: 0.5 }), { seedFor } = await cutSoon({ fruit: { of: bare(g), want: 'seed' }, detail: 0.05 }).then(d => ({ seedFor: d.fruit })); const life = await growing(async () => createGermination(seedFor, { detail: 0.6 })); if (mine !== run) return life.userData.dispose()
    sprout = { life, t: 0, from, high: 1 }; drop(); stage.scene.add(life); part = 'seed'; draw(); const d = await grown; if (mine !== run || !sprout) return; life.userData.ready(d); sprout.ready = true; const box = createPlant(d); stage.show(box, true); box.visible = false; sprout.high = d.height
  }
  const unsprout = () => { seedCard.hidden = true; if (!sprout) return; sprout.life.removeFromParent(); sprout.life.userData.dispose(); sprout = null }

  // ---- what it bears
  const shut = () => { menu.hidden = true; if (row.lastChild) row.lastChild.setAttribute('aria-expanded', 'false') }, give = async bearing => { shut(); const { bearing: _, ...g } = bare(genome()); await plant(bearing === undefined ? g : { ...g, bearing }, { frame: false }); draw(); if (part !== 'plant') await show(nounOf(genome()) || part === 'seed' ? part : 'plant', { quiet: true }) }
  function openMenu(pick = false) {
    const g = genome(), own = bearsOf(g.family), now = g.bearing, held = typeof now === 'object' ? now : {}; menu.hidden = false; row.lastChild.setAttribute('aria-expanded', 'true')
    if (pick) { const all = [...FAMILIES.values()].filter(f => f.habitat === 'larder' || bearsOf(f.id).own); return put(menu, el('div', { className: 'menuhead' }, el('b', { textContent: 'Pick one' }), button('Back', () => openMenu())), el('div', { className: 'fruits' }, ...all.map(f => el('button', { type: 'button', onclick: () => give({ ...held, draw: undefined, fruit: f.id }), title: f.name }, tile(`family-${f.id}`, f.name), el('span', { textContent: f.name }))))) }
    put(menu, el('div', { className: 'menuhead' }, el('b', { textContent: 'What it bears' }), button('Close', shut)), button(`Its own: ${own.noun.toLowerCase()}`, () => give(own.own ? undefined : 0.8), { 'aria-pressed': String(now === undefined || typeof now === 'number') }), button('Pick one', () => openMenu(true)), button('Surprise me', () => give({ draw: 'random', n: Math.floor(Math.random() * 1e6) })), button('Anything at all', () => give({ draw: 'wild', n: Math.floor(Math.random() * 1e6) })), button('None', () => give('none'), { 'aria-pressed': String(now === 'none') }),
      ...(own.fruitless ? [el('p', { textContent: own.spreads ?? '' })] : [button(held.seeds === 'none' ? 'With its seeds' : 'Seedless', () => { const { seeds, ...rest } = held; give(seeds === 'none' ? Object.keys(rest).length ? rest : 0.8 : { ...rest, amount: rest.amount ?? 0.8, seeds: 'none' }) }), ...(own.spreads ? [el('p', { textContent: `Seedless by nature. ${own.spreads}.` })] : [])]))
  }
  addEventListener('pointerdown', e => { if (!menu.hidden && !e.target.closest?.('#bearmenu, #bears')) shut() }); addEventListener('keydown', e => { if (e.key === 'Escape') shut() })

  let last = performance.now()
  const step = () => { const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; view?.update(dt); if (sprout) { const s = sprout; s.t = Math.min(s.ready ? 2 : 0.86, s.t + dt * 0.26); s.life.userData.set(s.t, now / 1000); s.life.scale.setScalar(s.t < 1 ? Math.max(1, s.high * 0.5 / s.life.userData.height) : 1 + (Math.max(1, s.high * 0.5 / s.life.userData.height) - 1) * (2 - s.t)); if (s.t >= 2) { unsprout(); part = 'plant'; draw(); link(); back() } } }
  return { step, draw, show, leave, hash, get part() { return part }, /** The plant has changed: show its fruit or seed anew. */ refresh() { if (part !== 'plant' && !sprout) show(part, { quiet: true }) } }
}
