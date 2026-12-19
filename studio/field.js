// The Field: one world's species as a forest you can walk through or fly over, from walking height to kilometres up.
// Tall species make the canopy, low ones the ground cover under it; each is a field with nothing stored per plant
// (src/three/field.js), on rolling ground that goes on to the horizon.
import * as THREE from 'three/webgpu'
import { cameraPosition, densityFogFactor, exp, float, fog, Fn, mix, normalLocal, positionGeometry, positionWorld, positionWorldDirection, sin, smoothstep, texture, uniform, uvec2, vec2, vec3, vec4 } from 'three/tsl'
import { PLANETS, worldOf } from '../src/index.js'
import { DETAILS, fieldSpecies, ladder } from '../src/ladder.js'
import { plantField, stand, standCpu } from '../src/three/field.js'
import { alienTurf } from '../src/three/turf.js'
import { detailTexture } from '../src/three/detail.js'
import { world as plantWorld } from '../src/three/material.js'
import { growLater } from './growers.js'
import { button, el, say } from './dom.js'
import { causticNet, createUnderwater } from './underwater.js'

/** Elevation of the ocean surface in an underwater Field (metres; comfortably clears all hills + canopy). */
export const OCEAN_SURFACE_Y = 60

/** Where each view stands: height over the ground in metres, and how far it looks down. */
export const FIELD_VIEWS = { Walk: { up: 1.7, pitch: 3 }, '30 m': { up: 30, pitch: -14 }, '300 m': { up: 300, pitch: -24 }, '3 km': { up: 3000, pitch: -36 }, Close: { up: 1.3, pitch: -6 } }

// Rolling ground: long hills, the same on the GPU and the CPU. kx, kz in turns per kilometre, height in metres, phase.
const HILLS = [[0.31, 0.17, 22, 0.4], [-0.62, 0.88, 9, 2.1], [1.9, -1.3, 3.2, 4.4]]
const groundCpu = (x, z) => HILLS.reduce((h, [kx, kz, a, p]) => h + Math.sin((x * kx + z * kz) * Math.PI * 2 / 1000 + p) * a, 0)
const groundAt = xz => HILLS.reduce((h, [kx, kz, a, p]) => h.add(sin(xz.x.mul(kx * Math.PI * 2 / 1000).add(xz.y.mul(kz * Math.PI * 2 / 1000)).add(p)).mul(a)), float(0))
const slopeAt = xz => HILLS.reduce((g, [kx, kz, a, p]) => { const c = xz.x.mul(kx * Math.PI * 2 / 1000).add(xz.y.mul(kz * Math.PI * 2 / 1000)).add(p).cos().mul(a * Math.PI * 2 / 1000); return g.add(vec2(c.mul(kx), c.mul(kz))) }, vec2(0, 0))

/** The world's species, each variant grown at the ladder's two details off the main thread, then cut into its ladder. */
async function speciesFor(w, progress) {
  const { tall, low } = fieldSpecies(w), all = [...tall, ...low], jobs = all.flatMap(s => s.variants.map(g => ({ g })))
  let done = 0; const total = jobs.length * DETAILS.length
  await Promise.all(jobs.map(async job => { job.grown = await Promise.all(DETAILS.map(detail => growLater(job.g, { detail }).then(d => { progress(++done, total); return d }))) }))
  let k = 0; const pack = list => list.map(s => ({ genome: s.genome, share: s.share, ladders: s.variants.map(() => { const job = jobs[k++]; return ladder(job.g, { grown: job.grown }) }) }))
  return { tall: pack(tall), low: pack(low) }
}
const widthOf = list => { const w = list.flatMap(s => s.ladders.map(l => l.width)).sort((a, b) => a - b); return w[w.length >> 1] ?? 2 }

export function fieldView({ stage, world }) {
  const { renderer, scene, camera, room } = stage, bar = document.getElementById('fieldbar'), eye = { x: 0, y: 2, z: 0, yaw: 24, pitch: 3 }, held = new Set()
  let fields = [], ground = null, turf = null, run = 0, name = '', view = 'Walk', ready = null, shown = null, currentWorld = null

  // The sky: the room's colours, paler towards the horizon, which the haze takes too.
  const horizon = mix(room.sky, room.low, 0.25).mul(1.08), sky = Fn(() => vec4(mix(horizon, room.sky, smoothstep(0, 0.55, positionWorldDirection.y.max(0).pow(0.7))), 1))()
  const haze = uniform(1 / 3000), airFogFactor = densityFogFactor(haze), airFogNode = fog(horizon, airFogFactor)
  const oceanCaustic = uniform(0), oceanSunDir = new THREE.Vector3(-0.62, 1.15, 0.75).normalize(), oceanTint = new THREE.Color(1, 1, 1)
  const underwater = createUnderwater(scene, { mode: 'field', airBackground: sky, airFog: { color: horizon, factor: airFogFactor }, clock: plantWorld.time })
  const isOcean = () => currentWorld?.surface === 'ocean' || stage.inWater
  function syncOcean() {
    const wet = isOcean()
    underwater.setActive(wet)
    oceanCaustic.value = wet ? 1 : 0
    if (stage.field) {
      scene.backgroundNode = wet ? underwater.backgroundNode : sky
      scene.fogNode = wet ? underwater.fogNode : airFogNode
    }
  }

  /** The ground: rings round the camera that widen with distance, lying on the hills, shaded where plants stand thick. */
  function makeGround(canopy) {
    const rings = 230, sides = 200, at = new Float32Array((rings * sides + 1) * 3), up = new Float32Array(at.length), index = []; let r = 0.6
    for (let j = 0; j < rings; j++, r *= 1.0595) for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2, p = 1 + j * sides + i, q = 1 + j * sides + ((i + 1) % sides); at.set([Math.cos(a) * r, 0, Math.sin(a) * r], p * 3)
      if (j === 0) index.push(0, q, p); else index.push(p - sides, q, p, p - sides, q - sides, q)
    }
    for (let i = 1; i < up.length; i += 3) up[i] = 1
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.BufferAttribute(up, 3)); g.setIndex(index)
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }), map = detailTexture()
    m.positionNode = Fn(() => { const p = positionGeometry.xz.add(cameraPosition.xz).toVar(), s = slopeAt(p); normalLocal.assign(vec3(s.x.negate(), 1, s.y.negate()).normalize()); return vec3(p.x, groundAt(p), p.y) })()
    // Under a full stand the floor is in shade; in clearings it is open ground. Far off that is most of what tells forest from clearing.
    const S = canopy.spacing, [W, D] = canopy.cells, cell = uvec2(positionWorld.xz.div(S).add(vec2(W / 2 + 0.5, D / 2 + 0.5)).floor().max(0)), shade = stand(cell).mul(smoothstep(30, 400, positionWorld.sub(cameraPosition).length()).mul(0.5).add(0.35))
    const mottle = texture(map, positionWorld.xz.div(9)).x.mul(0.5).add(texture(map, positionWorld.xz.div(1.3)).x.mul(0.3)).add(0.6)
    m.colorNode = vec4(room.ground.mul(mottle).mul(float(1).sub(shade.mul(0.55))), 1)
    // Seabed caustics on ocean worlds, reusing the Studio's moving caustic web and fading before distant mip collapse.
    const camDist = positionWorld.sub(cameraPosition).length(), depth = float(OCEAN_SURFACE_Y).sub(positionWorld.y).max(0)
    const cTrans = smoothstep(0, 1.5, depth).mul(smoothstep(145, 18, camDist)).mul(exp(depth.mul(-0.012)))
    m.emissiveNode = vec3(0.28, 0.78, 0.76).mul(causticNet(positionWorld.xz, 0.065, map, plantWorld.time).max(1e-4).pow(3)).mul(float(1).sub(shade.mul(0.65))).mul(cTrans).mul(oceanCaustic).mul(0.55)
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.receiveShadow = false; mesh.name = 'field ground'; return mesh
  }

  async function build(w, title) {
    const mine = ++run; clear(); name = title; draw(`Growing ${title}'s plants`)
    const { tall, low } = await speciesFor(w, (a, b) => { if (mine === run) count(`Growing ${title}'s plants: ${a} of ${b}`) })
    if (mine !== run) return
    // The canopy reaches the horizon; the ground cover only as far as it can be told apart.
    const canopy = plantField(renderer, { species: tall, cells: [4096, 4096], spacing: Math.min(14, Math.max(4, widthOf(tall) * 0.8)), ground: groundAt, cover: stand, coverCpu: standCpu, seed: 1 })
    fields = [canopy]
    // Low plants are small on screen soon: they keep their grown and coarse levels down to a few pixels, and stop before a hull
    // would read as a stone.
    if (low.length) fields.push(plantField(renderer, { species: low, cells: [2048, 2048], spacing: Math.min(3, Math.max(0.7, widthOf(low) * 1.3)), ground: groundAt, slope: slopeAt, slopeTilt: 0.48, reach: { far: 60 }, merge: false, levelPx: [360, 56, 12, 5], seed: 2 }))
    for (const f of fields) scene.add(f.group)
    ground = makeGround(canopy); scene.add(ground)
    turf = alienTurf({ ground: groundAt, slope: slopeAt })
    turf.setWorld(w)
    scene.add(turf.group)
    shown = { tall: tall.map(s => s.genome.name.common), low: low.map(s => s.genome.name.common) }
    look(view); draw()
  }
  function clear() { for (const f of fields) f.dispose(); fields = []; if (turf) { turf.dispose(); turf = null } if (ground) { ground.removeFromParent(); ground.geometry.dispose(); ground.material.dispose(); ground = null } }

  // ------------------------------------------------------------ where to stand
  /** On the ground, stand in the widest gap nearby rather than against a trunk. */
  function gap(x0, z0) {
    const f = fields[0]; let best = { x: x0, z: z0, room: -1 }
    for (let dz = 0; dz < 60; dz += 1) for (let dx = 0; dx < 60; dx += 1) {
      const x = x0 + dx, z = z0 + dz, [cx, cz] = f.cellAt(x, z); let space = Infinity
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const p = f.plantAt(cx + i, cz + j); if (p.grows) space = Math.min(space, Math.hypot(p.x - x, p.z - z) - f.ladders[p.ladder].width * 0.3) }
      if (space > best.room) best = { x, z, room: space }
    }
    return best
  }
  /** Close to a few low plants of one kind, so the eye sees neighbours side by side. */
  function closeTo(x0, z0) {
    const f = fields[1] ?? fields[0], counts = new Map(); let best = null
    for (let r = 0; r < 40 && !best; r++) for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, [cx, cz] = f.cellAt(x0 + Math.cos(a) * r * 3, z0 + Math.sin(a) * r * 3); let n = 0
      const p = f.plantAt(cx, cz); if (!p.grows) continue
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = f.plantAt(cx + i, cz + j); if (q.grows && q.ladder === p.ladder) n++ }
      counts.set(`${cx},${cz}`, n); if (n >= 9) { best = p; break }
    }
    best ??= f.plantAt(...f.cellAt(x0, z0))
    // Back off along the way the view faces (yaw 24), so the plant stands in the middle of the picture.
    const H = Math.max(0.4, best.height), back = H * 2.4 + 1.5, yaw = THREE.MathUtils.degToRad(24)
    return { x: best.x - Math.sin(yaw) * back, z: best.z + Math.cos(yaw) * back, up: Math.max(0.8, H * 0.7) }
  }
  function look(name) {
    view = name; const v = FIELD_VIEWS[name] ?? FIELD_VIEWS.Walk; Object.assign(eye, { x: 37, z: 51, yaw: 24, pitch: v.pitch })
    if (name === 'Walk' && fields.length) Object.assign(eye, gap(eye.x, eye.z))
    let up = v.up; if (name === 'Close' && fields.length) { const c = closeTo(eye.x, eye.z); Object.assign(eye, { x: c.x, z: c.z }); up = c.up }
    eye.y = groundCpu(eye.x, eye.z) + up; draw()
  }

  // -------------------------------------------------------------- each frame
  const forward = new THREE.Vector3()
  function fly(dt) {
    const on = (...keys) => keys.some(k => held.has(k)), go = { x: 0, y: 0, z: 0 }
    if (on('KeyW', 'ArrowUp')) go.z += 1; if (on('KeyS', 'ArrowDown')) go.z -= 1; if (on('KeyD', 'ArrowRight')) go.x += 1; if (on('KeyA', 'ArrowLeft')) go.x -= 1; if (on('KeyE')) go.y += 1; if (on('KeyQ')) go.y -= 1
    if (!go.x && !go.y && !go.z) return
    const floor = groundCpu(eye.x, eye.z), speed = Math.max(4, (eye.y - floor) * 0.9) * (on('ShiftLeft', 'ShiftRight') ? 5 : 1) * dt, yaw = THREE.MathUtils.degToRad(eye.yaw)
    camera.getWorldDirection(forward); eye.x += (forward.x * go.z + Math.cos(yaw) * go.x) * speed; eye.z += (forward.z * go.z + Math.sin(yaw) * go.x) * speed; eye.y += (forward.y * go.z + go.y) * speed
    eye.y = Math.max(eye.y, groundCpu(eye.x, eye.z) + 0.8)
  }
  let frames = 0
  function each(dt, fps) {
    fly(dt)
    const above = eye.y - groundCpu(eye.x, eye.z)
    camera.position.set(eye.x, eye.y, eye.z); camera.rotation.set(THREE.MathUtils.degToRad(eye.pitch), THREE.MathUtils.degToRad(-eye.yaw), 0, 'YXZ')
    camera.near = Math.min(20, Math.max(0.05, above * 0.004)); camera.far = 90000; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
    // Past where the haze has closed (99%), nothing is drawn: the canopy reaches that far and no further.
    haze.value = 1 / (2600 + above * 2.6)
    const wet = isOcean()
    if (wet !== underwater.active) syncOcean()
    if (wet) {
      const daylight = stage.sun.intensity < 1.2 ? Math.max(0.14, stage.sun.intensity / 3) : 1
      oceanTint.setRGB(1, 1, 1).lerp(stage.sun.color, currentWorld?.surface === 'ocean' ? 0.25 : 0)
      oceanCaustic.value = daylight
      underwater.update({ camera, sunDir: oceanSunDir, sunColor: stage.sun.color, starTint: oceanTint, surfaceY: OCEAN_SURFACE_Y, daylight })
    }
    const far = wet && underwater.immersion > 0.5 ? Math.min(2.15 / haze.value, 650) : 2.15 / haze.value
    fields[0]?.set({ far })
    for (const f of fields) f.update(camera)
    turf?.update(camera)
    if (++frames % 20 === 0) count(readout(fps))
  }
  const big = n => n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} million` : n >= 1e4 ? `${Math.round(n / 1000)},${String(Math.round(n % 1000)).padStart(3, '0')}` : String(n)
  function readout(fps) {
    if (!fields.length) return ''
    const s = fields.map(f => f.stats()), sum = k => s.reduce((a, x) => a + (x[k] ?? 0), 0)
    return `${big(sum('plants'))} plants · ${big(sum('inView'))} in view · ${big(sum('drawn'))} drawn · ${Math.round(fps)} fps`
  }

  // -------------------------------------------------------------------- input
  const typing = e => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName ?? '')
  const keys = e => { if (!stage.field || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Key[WASDQE]|Shift)/.test(e.code)) { held.add(e.code); if (e.code.startsWith('Arrow')) e.preventDefault() } }
  addEventListener('keydown', keys); addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear())
  const canvas = renderer.domElement; let dragging = false
  canvas.addEventListener('pointerdown', e => { if (!stage.field) return; dragging = true; canvas.setPointerCapture(e.pointerId) })
  canvas.addEventListener('pointerup', () => { dragging = false })
  canvas.addEventListener('pointermove', e => { if (!stage.field || !dragging) return; eye.yaw -= e.movementX * 0.15; eye.pitch = Math.max(-89, Math.min(70, eye.pitch + e.movementY * 0.15)) })
  canvas.addEventListener('wheel', e => { if (!stage.field) return; e.preventDefault(); const floor = groundCpu(eye.x, eye.z); eye.y = floor + Math.min(12000, Math.max(0.8, (eye.y - floor) * Math.exp(e.deltaY * 0.0015))) }, { passive: false })

  // --------------------------------------------------------------------- bar
  const count = t => { const c = bar.querySelector('.count'); if (c) c.textContent = t }
  function draw(note) {
    bar.replaceChildren(...Object.keys(FIELD_VIEWS).map(v => button(v, () => look(v), { 'aria-pressed': String(v === view), title: v === 'Close' ? 'Neighbours side by side, each in its own rhythm' : `Stand ${v === 'Walk' ? 'on the ground' : v + ' up'}` })),
      el('span', { className: 'count', textContent: note ?? '' }), el('span', { className: 'keys', textContent: 'Drag to look. WASD to move, Q and E down and up, scroll to climb.' }))
    if (!note && shown) say(`${name}: ${[...shown.tall, ...shown.low].join(', ')}`, 4000)
  }

  return {
    /** Open the field of a world (or the chosen one). */
    open() {
      const w = world() ?? Object.assign(worldOf(PLANETS['Second Earth']), { title: 'Second Earth' }), title = w.title ?? w.name ?? 'This world'
      currentWorld = w
      // With no world chosen the field still stands under a planet's sky, not in the room.
      if (!world()) stage.planet(w)
      stage.openField(each, isOcean() ? underwater.backgroundNode : sky); syncOcean(); camera.rotation.order = 'YXZ'
      if (title !== name || !fields.length) ready = build(w, title); else draw(); return ready
    },
    close() { underwater.setActive(false); oceanCaustic.value = 0; scene.fogNode = null; camera.rotation.order = 'XYZ'; stage.closeField(); stage.restyle?.() },
    /** Rebuild for another world. */
    rebuild() { name = ''; if (stage.field) return this.open() },
    get ready() { return ready },
    look, get view() { return view }, eye, underwater,
    stats: () => fields.map(f => f.stats()),
    set: next => fields.forEach(f => f.set(next)),
    async measure(n = 60) { const out = []; for (const f of fields) out.push(await f.measure(n)); return out },
    async check() { const out = []; for (const f of fields) out.push(await f.check()); return out },
    get species() { return shown },
  }
}
