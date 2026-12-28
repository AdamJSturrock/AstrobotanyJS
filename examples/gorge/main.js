// The page of the gorge: grows one in a worker, shows it as soon as one can stand in it, and flies you through; or you take the stick, or walk.
const $ = id => document.getElementById(id), ask = new URLSearchParams(location.search), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export async function start() {
  const sorry = t => { $('say').textContent = t; $('bar').hidden = true }; if (!navigator.gpu && !document.createElement('canvas').getContext('webgl2')) return sorry('This browser cannot draw 3D: it has neither WebGPU nor WebGL2.')
  try { await run(sorry) } catch (e) { console.error(e); sorry('The 3D picture could not be started in this browser.') }
}
async function run(sorry) {
  const THREE = await import('three/webgpu'), { createGorge } = await import('../../src/three/gorge.js'), { clock } = await import('../../src/three/material.js'), { createGovernor, sharperSteps, showStats, surviveLoss } = await import('../../src/three/governor.js'), { LIQUIDS } = await import('../../src/fluids/liquids.js'), { gorgePlan } = await import('../../src/gorge/plan.js'), { createWarm } = await import('../../src/three/warm.js'), { createPilot } = await import('../../src/gorge/flight.js'), { createControls } = await import('./controls.js'), phone = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 600, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, still = ask.has('still'), reef = ask.get('place') === 'reef'
  if (still) { document.body.classList.add('still'); clock.rate = 0; clock.t = 3 } if (reef) document.title = $('name').textContent = 'An alien reef'
  let renderer = null; /** What draws, and its canvas: made at the start, and again if the graphics card goes away. */
  const begin = async () => { const r = new THREE.WebGPURenderer({ antialias: !phone, forceWebGL: ask.has('webgl') || !navigator.gpu }); await r.init(); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95 * 1.25; renderer?.domElement.remove(); renderer = r; document.body.prepend(r.domElement); return r }; await begin()
  let scene = new THREE.Scene(); const camera = new THREE.PerspectiveCamera(47, 1, 0.06, 140), worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }), jobs = new Map(); camera.layers.enable(1); let id = 0, place = null, pilot = null, s = +(ask.get('at') ?? 0), want = s, yaw = 0, pitch = 0, seed = +(ask.get('seed') ?? 1 + Math.floor(Math.random() * 9999)), liquid = ask.get('liquid') ?? '', quality = ask.get('quality') ?? (phone ? 'low' : 'medium')
  const WORDS = { stone: 'Carving the stone...', light: 'Letting the light in...', plants: 'Planting the ledges...', moss: 'Growing the moss...', far: 'Painting the distance...' }; worker.onmessage = ({ data }) => { const j = jobs.get(data.id); if (data.step) { if (j && !j.standing) $('say').textContent = WORDS[data.step] ?? ''; return } if (data.part) return void j?.part(data.part); jobs.delete(data.id); data.error ? j?.no(new Error(data.error)) : j?.ok() }; worker.onerror = e => jobs.forEach(j => j.no(e))
  const grow = (options, part) => new Promise((ok, no) => { jobs.clear(); const j = { ok, no, part, standing: false }; jobs.set(++id, j); worker.postMessage({ id, options }) })
  // The governor watches how long frames take and gives up quality a step at a time; a still picture it leaves alone.
  let now = null, grown = null, making = true; const ratioOf = () => ({ low: 1.25, medium: 1.5, high: 2 }[quality] ?? 1.5), { steps, full } = sharperSteps(ratioOf(), devicePixelRatio), governor = createGovernor({ steps, start: full, apply: s => { now = s; size(); place?.tune(s) } }), stats = ask.has('stats') ? showStats(governor, renderer) : null
  const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, Math.min(devicePixelRatio, ratioOf()) * (now?.pixels ?? 1))); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 64 : 47; camera.updateProjectionMatrix() }; addEventListener('resize', size); now = governor.step; size(); if (ask.has('step')) governor.hold(+ask.get('step') - 1); else if (still) governor.hold(full)
  const warm = createWarm(() => renderer, camera, () => scene)
  /** Puts a grown place on the stage in the old one's stead. */
  function stage(g, again) {
    grown = g; const next = createGorge(g, { warm }); if (place) { scene.remove(place.group); place.dispose() } place = next; if (now) next.tune(now, true); scene.add(next.group); governor.fresh(); drawn = 0; if (again) return
    pilot = createPilot(gorgePlan(g.options), g.flight); window.pilot = pilot; s = want = +(ask.get('at') ?? 0); yaw = pitch = 0; walk(true); touched(); $('way').value = s; $('name').textContent = `${g.plan.name} ${reef ? 'reef' : 'gorge'} ${seed}`; $('bar').hidden = false; history.replaceState(null, '', Object.assign(new URL(location), { search: (() => { ask.set('seed', seed); return '?' + ask })() })); if (ask.has('fly')) fly(+ask.get('fly') || 0, true)
  }
  async function show(again = null) {
    if (again) return stage(again, true); $('new').disabled = making = true; try {
      await grow({ seed, liquid: liquid || undefined, look: ask.get('look') ?? undefined, medium: reef ? 'water' : 'air', quality }, part => {
        if (part.first) { stage(part.first); for (const j of jobs.values()) j.standing = true; say(); return } if (part.more) { grown.parts.push(part.more); place.add(part.more) } if (part.light) { grown.light = part.light; grown.lamps.push(...part.lamps); place.relight(part.light, part.lamps) } drawn = Math.min(drawn, 1)
      })
    } catch (e) { console.error(e); if (!place) sorry('This one would not grow. Try another.'); else $('say').textContent = 'Some of its plants would not grow.' } finally { $('new').disabled = making = false; drawn = Math.min(drawn, 1); governor.fresh() }
  }
  // ---- who holds the stick: 'fly' it flies by itself, 'free' you fly, 'walk' the slider walks you
  let mode = 'walk', chosen = false, idle = performance.now(), took = 0; const phoneWords = matchMedia('(pointer: coarse)').matches
  const say = () => { $('say').textContent = !place ? '' : mode === 'fly' ? 'Touch to take over.' : mode === 'free' ? (phoneWords ? 'Drag to look, hold to fly ahead, or use the stick.' : 'Drag to look, hold to fly ahead. Keys: W A S D, E up, Q down.') : reef ? 'Drag to look round. The slider swims you along the wall.' : `${LIQUIDS[grown.plan.liquid].name} falls at the far end. Drag to look round, slide to walk.` }
  const into = m => { mode = m; document.body.dataset.mode = m; $('fly').ariaPressed = m === 'fly'; $('walk').ariaPressed = m === 'walk'; took = performance.now(); say() }
  const onFoot = (_, out) => { const v = place.at(s), d = v.at.map((a, i) => a - v.eye[i]), l = Math.hypot(...d); out[0] = v.eye[0]; out[1] = v.eye[1]; out[2] = v.eye[2]; out[3] = Math.atan2(-d[0], -d[2]) + yaw; out[4] = clamp(Math.asin(d[1] / l) + pitch, -1.3, 1.3); out[5] = 0 }
  function fly(from, at = false) { pilot.fly({ ...(at && { from, now: true }), calm }); into('fly') }
  function walk(now = false) { if (!now) { let best = 1e9; for (let i = 0; i <= 40; i++) { const e = place.at(i / 40).eye, d = Math.hypot(e[0] - pilot.at[0], e[2] - pilot.at[2]); if (d < best) { best = d; want = s = i / 40 } } yaw = clamp(Math.abs(pilot.at[3] % 6.283) < 2 ? pilot.at[3] % 6.283 : 0, -2, 2); pitch = 0; $('way').value = s } pilot.follow(onFoot, 0, { now }); into('walk') }
  /** Anything a visitor does. A finger on the picture takes the stick from the flight; on foot it only looks round. */
  function touched(why) { idle = performance.now(); document.body.classList.remove('quiet'); if (why && place && mode === 'fly') { pilot.free(); into('free') } }
  const controls = createControls({ stick: $('stick'), touched }); controls.listen(renderer.domElement); $('fly').onclick = () => { touched(); if (!place) return; if (mode === 'fly') { pilot.free(); into('free') } else fly() }; $('walk').onclick = () => { touched(); chosen = true; if (place && mode !== 'walk') walk() }; $('bar').addEventListener('pointerdown', () => touched())
  $('liquid').append(new Option('Its own liquid', ''), ...Object.values(LIQUIDS).map(l => new Option(l.name, l.id))); $('liquid').value = liquid; $('liquid').onchange = () => { liquid = $('liquid').value; liquid ? ask.set('liquid', liquid) : ask.delete('liquid'); show() }; if (reef) $('liquid').hidden = true; $('new').onclick = () => { seed = 1 + Math.floor(Math.random() * 9999); ask.delete('look'); show() }; $('way').oninput = () => { want = +$('way').value; chosen = true; touched(); if (mode !== 'walk') walk() }
  let dayTo = ask.has('night') ? 0 : 1; const lamp = () => { $('night').textContent = dayTo ? 'Night' : 'Day'; $('night').ariaPressed = !dayTo }; lamp(); $('night').onclick = () => { dayTo = 1 - dayTo; lamp() }
  let last = 0, drawn = 0; camera.rotation.order = 'YXZ'
  const frame = t => {
    const dt = Math.min(0.05, (t - last) / 1000); last = t; if (!place) return; if (making || drawn < 3) governor.hush(1); governor.frame(t); const i = controls.read(dt || 0.016), away = (performance.now() - Math.max(idle, controls.held ? performance.now() : 0)) / 1000
    if (mode === 'walk') { yaw = clamp(yaw + i.turn[0], -2.9, 2.9); pitch = clamp(pitch + i.turn[1], -0.9, 0.9); const go = i.go[2] * dt * 0.09 + i.wheel * 0.0004; if (go) { want = clamp(want + go); $('way').value = want } s += (want - s) * (1 - Math.exp(-dt * 2.2)) }
    else if (mode === 'free' && i.wheel) i.go[2] = clamp(i.wheel * 0.05, -1, 1)
    // Left alone, it flies by itself: soon after the start, later when a visitor has let go; never for somebody who chose to walk, or asked for less motion.
    if (!still && !calm && mode !== 'fly' && !chosen && away > (mode === 'walk' ? 6 : 16)) fly(); if (!still && mode === 'fly' && away > 3.5) document.body.classList.add('quiet')
    const v = still ? pilot.at : pilot.step(dt, i), bob = calm || still || mode !== 'walk' ? 0 : reef ? Math.sin(t / 1700) * 0.1 : Math.sin(t / 2300) * 0.02; camera.position.set(v[0], v[1] + bob, v[2]); camera.rotation.set(v[4], v[3], v[5]); camera.updateMatrixWorld(); place.day += (dayTo - place.day) * (still || !drawn ? 1 : 1 - Math.exp(-dt * 0.9)); place.update(camera, renderer.domElement.height)
    warm.steady(); renderer.render(scene, camera); if (!window.first) window.first = Math.round(performance.now()); if (++drawn === 3 && !making) { window.ready = true; document.body.dataset.ready = '1'; window.gorge = { place, renderer, scene, camera, governor, seek: t => fly(t, true) } } stats?.(renderer)
  }; renderer.setAnimationLoop(frame)
  // If the graphics card goes away (a phone short of memory), the same place is drawn again, lighter.
  window.card = surviveLoss(renderer, { governor, say: t => { $('say').textContent = t }, async rebuild() { const old = renderer, was = place; place = null; old.setAnimationLoop(null); scene = new THREE.Scene(); await begin(); try { was?.dispose(); old.dispose() } catch {} size(); controls.listen(renderer.domElement); await show(grown); renderer.setAnimationLoop(frame); return renderer } })
  await show()
}
