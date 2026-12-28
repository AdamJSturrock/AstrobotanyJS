// The page of the gorge: grows one in a worker, shows it as soon as one can stand in it, and flies you through; or you take the stick, or walk. Meanwhile the reef below the river grows, and then you can dive.
const $ = id => document.getElementById(id), ask = new URLSearchParams(location.search), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export async function start() {
  const sorry = t => { $('say').textContent = t; $('bar').hidden = true }; if (!navigator.gpu && !document.createElement('canvas').getContext('webgl2')) return sorry('This browser cannot draw 3D: it has neither WebGPU nor WebGL2.')
  try { await run(sorry) } catch (e) { console.error(e); sorry('The 3D picture could not be started in this browser.') }
}
async function run(sorry) {
  const THREE = await import('three/webgpu'), { createGorge } = await import('../../src/three/gorge.js'), { clock } = await import('../../src/three/material.js'), { createGovernor, sharperSteps, showStats, surviveLoss } = await import('../../src/three/governor.js'), { LIQUIDS } = await import('../../src/fluids/liquids.js'), { gorgePlan, joinPlans, planOf } = await import('../../src/gorge/plan.js'), { createSurface } = await import('../../src/three/gorge-dive.js'), { createSound } = await import('./sound.js'), { createWarm } = await import('../../src/three/warm.js'), { FINE } = await import('../../src/three/surface.js'), quality0 = () => ask.get('quality') ?? (matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600 ? 'low' : 'medium'), { createPilot } = await import('../../src/gorge/flight.js'), { createControls } = await import('./controls.js'), phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, still = ask.has('still'), reef = ask.get('place') === 'reef'
  if (still) { document.body.classList.add('still'); clock.rate = 0; clock.t = 3 } if (reef) document.title = $('name').textContent = 'An alien reef'
  if (quality0() === 'low') FINE.quality = 'lite' // the plants' fine surfaces at 256 pixels, as on every phone: a quarter of the memory
  let renderer = null; /** What draws, and its canvas: made at the start, and again if the graphics card goes away. */
  const begin = async () => { const r = new THREE.WebGPURenderer({ antialias: !phone, forceWebGL: ask.has('webgl') || !navigator.gpu }); await r.init(); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95 * 1.25; renderer?.domElement.remove(); renderer = r; document.body.prepend(r.domElement); return r }; await begin()
  let scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(47, 1, 0.06, 140), worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), jobs = new Map(); camera.layers.enable(1); let id = 0, place = null, pilot = null, s = +(ask.get('at') ?? 0), want = s, yaw = 0, pitch = 0, seed = +(ask.get('seed') ?? 1 + Math.floor(Math.random() * 9999)), liquid = ask.get('liquid') ?? '', quality = ask.get('quality') ?? (phone ? 'low' : 'medium')
  const WORDS = { stone: 'Carving the stone...', light: 'Letting the light in...', plants: 'Planting the ledges...', moss: 'Growing the moss...', far: 'Painting the distance...' }; worker.onmessage = ({ data }) => { const j = jobs.get(data.id); if (data.step) { if (j && !j.standing) $('say').textContent = WORDS[data.step] ?? ''; return } if (data.part) return void j?.part(data.part); jobs.delete(data.id); data.error ? j?.no(new Error(data.error)) : j?.ok() }; worker.onerror = e => jobs.forEach(j => j.no(e))
  const grow = (options, part) => new Promise((ok, no) => { jobs.clear(); const j = { ok, no, part, standing: !!options.under }; jobs.set(++id, j); worker.postMessage({ id, options }) })
  // The governor watches how long frames take and gives up quality a step at a time; a still picture it leaves alone.
  let now = null, grown = null, making = true, deep = null, tries = 0, dives = false, here = null, skin = null; const sound = createSound(); const ratioOf = () => ({ low: 1.25, medium: 1.5, high: 2 }[quality] ?? 1.5), { steps, full } = sharperSteps(ratioOf(), devicePixelRatio), governor = createGovernor({ steps, start: full, apply: s => { now = s; size(); place?.tune(s); deep?.tune(s) } }), stats = ask.has('stats') ? showStats(governor, renderer) : null
  const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, Math.min(devicePixelRatio, ratioOf()) * (now?.pixels ?? 1))); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 64 : 47; camera.updateProjectionMatrix() }; addEventListener('resize', size); now = governor.step; size(); if (ask.has('step')) governor.hold(+ask.get('step') - 1); else if (still) governor.hold(full)
  const warm = createWarm(() => renderer, camera, () => scene)
  /** Puts a grown place on the stage in the old one's stead. */
  function stage(g, again) {
    grown = g; dropReef(); here = null; const next = createGorge(g, { warm }); if (place) { scene.remove(place.group); place.dispose() } place = next; if (now) next.tune(now, true); scene.add(next.group); governor.fresh(); drawn = 0; skin = createSurface({ water: g.plan.colours.liquid, foam: g.plan.colours.foam, light: g.plan.colours.haze }); scene.add(skin.mesh); if (again) return
    pilot = createPilot(gorgePlan(g.options), g.flight); window.pilot = pilot; window.deep = false; s = want = +(ask.get('at') ?? 0); yaw = pitch = 0; walk(true); touched(); $('way').value = s; $('name').textContent = `${g.plan.name} ${reef ? 'reef' : 'gorge'} ${seed}`; $('bar').hidden = false; history.replaceState(null, '', Object.assign(new URL(location), { search: (() => { ask.set('seed', seed); return '?' + ask })() })); if (ask.has('fly')) fly(+ask.get('fly') || 0, true)
  }
  function dropReef() { if (skin) { scene.remove(skin.mesh); skin.mesh.geometry.dispose(); skin.mesh.material.dispose(); skin = null } if (deep) { scene.remove(deep.group); deep.dispose() } deep = null; dives = false; $('dive').disabled = true }
  const breath = () => new Promise(r => setTimeout(r, 30))
  /**
   * Makes everything of a place ready to draw while something else is on the screen: its shaders one after another, then its pictures and meshes, a few at a time, each few with one tiny frame of their own.
   * All of it in one frame would ask for more memory at once than some machines give. Throws when the card will not take it.
   */
  async function ready(p) {
    const seen = new Set(), all = [], list = [], r = renderer, gone = () => p !== deep || r !== renderer; const c = camera.clone(); { const v = p.at(0); c.position.set(...v.eye); c.lookAt(...v.at); c.updateMatrixWorld(); p.update(c, renderer.domElement.height) } p.group.traverse(o => { if (!o.isMesh) return; all.push(o); if (Array.isArray(o.material) || seen.has(o.material)) return; seen.add(o.material); list.push(o) })
    for (const o of list) { await warm(o); await breath(); if (gone()) return false } while (warm.busy) await breath(); if (gone()) return false // no two at once: see warm.js
    const t = new THREE.RenderTarget(16, 16, { type: THREE.HalfFloatType, samples: r.samples }), shown = all.map(o => o.visible); try {
      for (const o of all) o.visible = false
      for (let i = 0; i < all.length; i += 5) {
        const few = all.slice(i, i + 5), others = scene.children.filter(o => o !== p.group && o.visible); for (const o of others) o.visible = false; for (const o of few) o.visible = true; p.group.visible = true
        try { r.setRenderTarget(t); r.render(scene, c) } finally { r.setRenderTarget(null); p.group.visible = false; for (const o of others) o.visible = true; for (const o of few) o.visible = false } await breath(); if (gone()) return false
      } return true
    } finally { all.forEach((o, i) => { o.visible = shown[i] }); t.dispose() }
  }
  /** The reef below this gorge: grown after it, so nobody waits for it. If it will not fit, the gorge goes on as it is, and one lighter reef is tried. */
  async function reefBelow() {
    const mine = grown, r = renderer, still0 = () => mine === grown && r === renderer; let made = null; tries++; why = 'The reef below is still growing.'; try {
      await grow({ ...mine.options, under: true, things: mine.things, quality: tries > 1 ? 'spare' : quality }, part => {
        if (!still0()) return; if (part.first) { made = part.first; deep = createGorge(made, { warm }); if (now) deep.tune(now, true); deep.enter(false); scene.add(deep.group); place.enter(true); return } if (part.more) deep.add(part.more); if (part.light) { made.glow = part.glow; deep.relight(part.light, part.lamps) }
      })
      if (!still0() || !deep) return; if (!await ready(deep) || !still0()) return; place.glimpse(made.glow); below(mine, made)
    } catch (e) {
      console.warn(`The reef below could not be made${tries > 1 ? ', nor a lighter one' : ', a lighter one is tried'}: ${e?.message ?? e}`); if (!still0()) return; if (deep) { scene.remove(deep.group); try { deep.dispose() } catch {} deep = null } place.enter(true); if (tries < 2) { await new Promise(r => setTimeout(r, 4000)); if (still0()) return reefBelow() } else noReef()
    }
  }
  function noReef() { why = 'The reef below does not fit into the memory of this device. The gorge goes on without it.'; window.deep = 'no'; $('dive').disabled = false; $('dive').title = why }
  function below(g, r) { dives = true; why = ''; pilot.widen(joinPlans(gorgePlan(g.options), planOf(r.options)), r.flight); $('dive').disabled = false; $('dive').title = ''; if (mode === 'fly' && pilot.t < 3) pilot.fly({ from: pilot.t, calm }); window.deep = true; if (ask.has('fly') && tries < 2) fly(+ask.get('fly') || 0, true); drawn = Math.min(drawn, 1); say() }
  /** After the card was lost: the gorge at once, with the visitor where they were (or above the water), and later one lighter reef, unless that was what cost the card. */
  function comeBack(g) {
    const old = pilot, was = mode; stage(g, true); pilot = createPilot(gorgePlan(g.options), g.flight); window.pilot = pilot; window.deep = false; if (old && old.at[1] > 0.4 && was !== 'walk') { for (let i = 0; i < 6; i++) pilot.at[i] = old.at[i]; pilot.free(); if (was === 'fly') pilot.fly({ calm }); into(was === 'fly' ? 'fly' : 'free') } else if (was === 'walk') walk(true); else fly(0, true)
    if (reef || ask.has('dry')) return; if (tries > 1) return noReef(); const mine = grown; tries = 1; setTimeout(() => { if (mine === grown && !deep) reefBelow() }, 9000)
  }
  async function show(again = null) {
    if (again) return comeBack(again); tries = 0; $('new').disabled = making = true; try {
      await grow({ seed, liquid: liquid || undefined, look: ask.get('look') ?? undefined, medium: reef ? 'water' : 'air', quality }, part => {
        if (part.first) { stage(part.first); for (const j of jobs.values()) j.standing = true; say(); return } if (part.more) { grown.parts.push(part.more); place.add(part.more) } if (part.light) { grown.light = part.light; grown.lamps.push(...part.lamps); place.relight(part.light, part.lamps) } drawn = Math.min(drawn, 1)
      })
    } catch (e) { console.error(e); if (!place) sorry('This one would not grow. Try another.'); else $('say').textContent = 'Some of its plants would not grow.' } finally { $('new').disabled = making = false; drawn = Math.min(drawn, 1); governor.fresh() } if (place && !reef && !ask.has('dry')) reefBelow()
  }
  // ---- who holds the stick: 'fly' it flies by itself, 'free' you fly, 'walk' the slider walks you
  let mode = 'walk', chosen = false, sinks = true, why = '', idle = performance.now(), took = 0; const phoneWords = matchMedia('(pointer: coarse)').matches
  const wet = () => dives && pilot?.at[1] < 0, say = () => { $('dive').textContent = wet() ? 'Come up' : 'Dive'; if (place) $('name').textContent = `${grown.plan.name} ${reef || wet() ? 'reef' : 'gorge'} ${seed}`; $('say').textContent = !place ? '' : mode === 'through' ? (sinks ? 'Going down...' : 'Going up...') : mode === 'fly' ? 'Touch to take over.' : mode === 'free' ? (phoneWords ? 'Drag to look, hold to fly ahead, or use the stick.' : 'Drag to look, hold to fly ahead. Keys: W A S D, E up, Q down.') : reef ? 'Drag to look round. The slider swims you along the wall.' : `${LIQUIDS[grown.plan.liquid].name} falls at the far end. Drag to look round, slide to walk.` }
  const into = m => { mode = m; document.body.dataset.mode = m; $('fly').ariaPressed = m === 'fly'; $('walk').ariaPressed = m === 'walk'; took = performance.now(); say() }
  const onFoot = (_, out) => { const v = place.at(s), d = v.at.map((a, i) => a - v.eye[i]), l = Math.hypot(...d); out[0] = v.eye[0]; out[1] = v.eye[1]; out[2] = v.eye[2]; out[3] = Math.atan2(-d[0], -d[2]) + yaw; out[4] = clamp(Math.asin(d[1] / l) + pitch, -1.3, 1.3); out[5] = 0 }
  function fly(from, at = false) { pilot.fly({ ...(at && { from, now: true }), calm }); into('fly') }
  function through(then) { sinks = !wet(); pilot.through(() => { then ? then() : (pilot.free(), into('free')) }); into('through') }
  function walk(now = false) { if (!now && wet()) return through(() => walk()); if (!now) { let best = 1e9; for (let i = 0; i <= 40; i++) { const e = place.at(i / 40).eye, d = Math.hypot(e[0] - pilot.at[0], e[2] - pilot.at[2]); if (d < best) { best = d; want = s = i / 40 } } yaw = clamp(Math.abs(pilot.at[3] % 6.283) < 2 ? pilot.at[3] % 6.283 : 0, -2, 2); pitch = 0; $('way').value = s } pilot.follow(onFoot, 0, { now }); into('walk') }
  /** Anything a visitor does. A finger on the picture takes the stick from the flight; on foot it only looks round. */
  function touched(why) { idle = performance.now(); document.body.classList.remove('quiet'); if (why && place && (mode === 'fly' || mode === 'through')) { pilot.free(); into('free') } }
  const controls = createControls({ stick: $('stick'), touched }); controls.listen(renderer.domElement); $('fly').onclick = () => { touched(); if (!place) return; if (mode === 'fly') { pilot.free(); into('free') } else fly() }; $('dive').onclick = () => { touched(); if (place && dives) through(); else if (why) $('say').textContent = why }; $('sound').onclick = () => { $('sound').ariaPressed = sound.toggle() }; $('walk').onclick = () => { touched(); chosen = true; if (place && mode !== 'walk') walk() }; $('bar').addEventListener('pointerdown', () => touched())
  $('liquid').append(new Option('Its own liquid', ''), ...Object.values(LIQUIDS).map(l => new Option(l.name, l.id))); $('liquid').value = liquid; $('liquid').onchange = () => { liquid = $('liquid').value; liquid ? ask.set('liquid', liquid) : ask.delete('liquid'); show() }; if (reef) $('liquid').hidden = true; $('new').onclick = () => { seed = 1 + Math.floor(Math.random() * 9999); ask.delete('look'); show() }; $('way').oninput = () => { want = +$('way').value; chosen = true; touched(); if (mode !== 'walk') walk() }
  let dayTo = ask.has('night') ? 0 : 1; const lamp = () => { $('night').textContent = dayTo ? 'Night' : 'Day'; $('night').ariaPressed = !dayTo }; lamp(); $('night').onclick = () => { dayTo = 1 - dayTo; lamp() }
  let last = 0, drawn = 0, lap = null; camera.rotation.order = 'YXZ'
  const frame = t => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!place) return; if (making || drawn < 3) governor.hush(1); governor.frame(t); const i = controls.read(dt || 0.016), away = (performance.now() - Math.max(idle, controls.held ? performance.now() : 0)) / 1000
    if (mode === 'walk') { yaw = clamp(yaw + i.turn[0], -2.9, 2.9); pitch = clamp(pitch + i.turn[1], -0.9, 0.9); const go = i.go[2] * dt * 0.09 + i.wheel * 0.0004; if (go) { want = clamp(want + go); $('way').value = want } s += (want - s) * (1 - Math.exp(-dt * 2.2)) }
    else if (mode === 'free' && i.wheel) i.go[2] = clamp(i.wheel * 0.05, -1, 1)
    // Left alone, it flies by itself: soon after the start, later when a visitor has let go; never for somebody who chose to walk, or asked for less motion.
    if (!still && !calm && mode !== 'fly' && !chosen && away > (mode === 'walk' ? 6 : 16)) fly(); if (mode === 'fly' && dives && pilot.t > grown.flight.time - 0.1 && lap !== pilot.flight) { lap = pilot.flight; pilot.fly({ from: 0, calm }) } if (!still && mode === 'fly' && away > 3.5) document.body.classList.add('quiet')
    const v = still ? pilot.at : pilot.step(dt, i), bob = calm || still || mode !== 'walk' ? 0 : reef ? Math.sin(t / 1700) * 0.1 : Math.sin(t / 2300) * 0.02; camera.position.set(v[0], v[1] + bob, v[2]); camera.rotation.set(v[4], v[3], v[5]); camera.updateMatrixWorld(); const day = place.day + (dayTo - place.day) * (still || !drawn ? 1 : 1 - Math.exp(-dt * 0.9)); place.day = day; if (deep) deep.day = day
    // One of the two is drawn, never both: they change places while the water covers the glass.
    const at = dives && camera.position.y < 0 ? deep : place; if (at !== here) { if (here && dives) { sound.splash(at === deep); say() } here = at; place.enter(at === place); deep?.enter(at === deep) } skin.update(dives ? camera.position.y : 9, still ? 0.3 : dt); sound.update({ y: dives ? camera.position.y : 1, falls: Math.hypot(camera.position.x - grown.plan.fallX, camera.position.z + grown.plan.long) }); at.update(camera, renderer.domElement.height)
    warm.steady(); renderer.render(scene, camera); window.drew = (window.drew ?? 0) + 1; if (!window.first) window.first = Math.round(performance.now()); if (++drawn === 3 && !making) { window.ready = true; document.body.dataset.ready = '1'; window.gorge = { get place() { return here }, renderer, scene, camera, governor, seek: t => fly(t, true) } } stats?.(renderer)
  }; renderer.setAnimationLoop(frame)
  // If the graphics card goes away (a phone short of memory), the same place is drawn again, lighter.
  window.card = surviveLoss(renderer, { governor, say: t => { $('say').textContent = t }, async rebuild() { const old = renderer, was = place; place = null; old.setAnimationLoop(null); scene = new THREE.Scene(); await begin(); try { was?.dispose(); old.dispose() } catch {} size(); controls.listen(renderer.domElement); await show(grown); renderer.setAnimationLoop(frame); return renderer } })
  await show()
}
