// What every shot is made of: rooms, light, the picture's finish, camera paths and plants at a chosen size.
// Nothing here reads the real clock: T is the trailer's own time, set by the director each frame.
import * as THREE from 'three/webgpu'
import { abs, color, dot, emissive, float, hash, mix, mrt, mx_fractal_noise_float, mx_noise_float, normalize, normalView, output, pass, positionLocal, positionView, positionWorld, screenUV, smoothstep, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { createCinematicDof } from '../src/three/cinema.js'
import { clock, createPlant, PLANETS, setAge, setSeason, VIEWS, world, worldOf } from '../src/three/index.js'

/** The trailer's time in seconds, for the shaders the trailer adds (light on the reef floor, motes, lava). */
export const T = uniform(0)
export const C = h => new THREE.Color(h)

// ------------------------------------------------------------------ easing and paths

export const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x
export const smooth = x => { x = clamp01(x); return x * x * (3 - 2 * x) }
export const smoother = x => { x = clamp01(x); return x * x * x * (x * (x * 6 - 15) + 10) }
export const outCubic = x => 1 - (1 - clamp01(x)) ** 3
export const inCubic = x => clamp01(x) ** 3
export const span = (t, a, b) => clamp01((t - a) / (b - a))
export const lerp = (a, b, k) => a + (b - a) * k
export const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k))
/** Place the camera between two keys { p, at, fov } at k (already eased). */
export function aim(camera, from, to, k) {
  camera.position.set(...lerp3(from.p, to.p, k)); camera.lookAt(...lerp3(from.at, to.at, k))
  const fov = lerp(from.fov ?? camera.fov, to.fov ?? from.fov ?? camera.fov, k); if (fov !== camera.fov) { camera.fov = fov; camera.updateProjectionMatrix() }
}
/** Round a point at radius r and height y, angle a (radians), looking at `at`. */
export function orbit(camera, at, r, y, a) { camera.position.set(at[0] + Math.sin(a) * r, y, at[2] + Math.cos(a) * r); camera.lookAt(...at) }

/** A small fixed random sequence. */
export const rng = seed => { let s = seed >>> 0 || 1; return () => (s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 >>> 0, (s >>> 8) / 16777216) }

// ------------------------------------------------------------------ the shared world, reset before every shot

/** Every knob a shot may turn, back where it started, then the shot's own. */
export function reset(renderer, o = {}) {
  world.medium.value = o.medium ?? -1; world.strength.value = o.strength ?? 1; world.direction.value = o.direction ?? 0.4
  world.glow.value = o.glow ?? 1; world.pulse.value = o.pulse ?? 1; world.detail.value = 1; world.view.value = o.view ?? VIEWS.Full
  world.free.value = o.free ?? 1; world.age.value = 1; world.feel.value = o.feel ?? 1
  world.touch.value.set(0, -999, 0, 0); world.touchTime.value.set(-1e4, 1e9)
  setSeason(o.season ?? 1)
  renderer.toneMappingExposure = o.exposure ?? 1
  clock.rate = 0; clock.t = o.time ?? 20
}

// ------------------------------------------------------------------ rooms

/** The soft boxes the Studio lights with, baked once into an environment. */
export function environment(renderer) {
  const room = new THREE.Scene(), box = (c, i, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m) }
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: '#4a4c52', side: THREE.BackSide })))
  box('#fff4e4', 9, [-6, 7, 5], [6, 4]); box('#cfe0ff', 5, [8, 4, -3], [3, 8]); box('#ffffff', 4, [0, 9, 0], [8, 8]); box('#ffd9b8', 2, [0, -6, 4], [12, 5])
  return new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture
}

/** Looks, after the Studio's own. */
export const LOOKS = {
  studio: { sky: '#7d786e', low: '#3f3a33', ground: '#5d554b', sun: ['#fff1dc', 3.4], rim: ['#bcd4ff', 1.6], env: 0.55, glow: 0.9, bloom: 0.35 },
  night: { sky: '#0b1026', low: '#020308', ground: '#0c1018', sun: ['#8fa8ff', 0.5], rim: ['#5f7dff', 0.9], env: 0.08, glow: 2.6, bloom: 0.8, exposure: 1.1 },
  void: { sky: '#05060c', low: '#000000', ground: '#06070b', sun: ['#9fb4ff', 0.25], rim: ['#8a6bff', 0.7], env: 0.03, glow: 2.4, bloom: 0.9, exposure: 1.15 },
  dusk: { sky: '#c06a5a', low: '#3b2046', ground: '#4d3346', sun: ['#ffb27a', 3.2], rim: ['#8f6bff', 2.2], env: 0.4, glow: 1.5, bloom: 0.5 },
  reef: { sky: '#0b5a78', low: '#021824', fog: '#06324a', ground: '#2f5552', sun: ['#c9fff6', 2.4], rim: ['#4fd0ff', 1.2], env: 0.25, glow: 1.5, bloom: 0.55, medium: 1 },
}
/** A planet's own look, from worldOf: its sky, low haze and ground, its star's colour. */
export function lookOf(name, over = {}) {
  const w = worldOf(PLANETS[name]), T = w.planet.starTemperature, sun = new THREE.Color(1, Math.min(1, 0.6 + T / 15000), Math.min(1, 0.35 + T / 9000))
  return { w, sky: w.sky, low: w.low, ground: w.ground, sun: ['#' + sun.getHexString(), 3], rim: [w.sky, 1.2], env: 0.45, glow: 1.2, bloom: 0.45, ...over }
}

/**
 * room(ctx, look, options) -> { scene, camera, sun, u }. A backdrop that fades from sky to haze, the environment, a sun with
 * shadows (size: metres it covers), a rim light, and a floor of `floor` metres radius that fades at its edge.
 */
export function room(ctx, look, { fov = 32, near = 0.05, far = 800, floor = 12, size = 6, sunAt = [-6, 9, 5], fog = null, ground = null, background = null } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(fov, 16 / 9, near, far)
  const u = { sky: uniform(C(look.sky)), low: uniform(C(look.low)), ground: uniform(C(look.ground)) }
  scene.backgroundNode = background ?? vec4(mix(u.sky, u.low, smoothstep(0.05, 0.95, screenUV.sub(vec2(0.5, 0.35)).length().mul(1.2))), 1)
  scene.environment = ctx.env; scene.environmentIntensity = look.env ?? 0.5
  const sun = new THREE.DirectionalLight(look.sun[0], look.sun[1]); sun.position.set(...sunAt).normalize().multiplyScalar(size * 3)
  sun.castShadow = size < 20; Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.1, far: size * 8 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02
  const rim = new THREE.DirectionalLight(look.rim[0], look.rim[1]); rim.position.set(5, 3, -8)
  scene.add(sun, rim)
  // Haze by depth, drawn by post() rather than three's fog: fog costs every plant material a varying, and the thin plant
  // material with copies' colours is already at WebGPU's limit of sixteen.
  scene.userData.haze = fog ? { near: fog[0], far: fog[1], color: C(look.fog ?? look.low) } : null
  if (floor) {
    const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, transparent: true }), away = positionLocal.xy.length().div(floor)
    const grain = mx_fractal_noise_float(positionWorld.mul(vec3(1.3, 0, 1.3)), 3, 2, 0.5).mul(0.25).add(0.9)
    m.colorNode = vec4(u.ground.mul(grain), smoothstep(1, 0.6, away)); if (ground?.emissive) m.emissiveNode = ground.emissive
    const f = new THREE.Mesh(new THREE.CircleGeometry(floor, 128), m); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; f.renderOrder = -1; scene.add(f)
  }
  return { scene, camera, sun, rim, u, look }
}

// ------------------------------------------------------------------ the picture

/**
 * finish(scene, camera, { bloom, dof, radius, vignette }) -> { view, u }: how a shot wants its picture finished. The director
 * draws every shot through the same two passes (post below), so the screen-sized targets exist once, not once per shot.
 * dof: [focus distance, depth in focus, bokeh]. Change u.focus.value or u.bloom.value as the shot runs.
 */
export function finish(scene, camera, o = {}) {
  const u = { focus: { value: o.dof?.[0] ?? 5 }, depth: { value: o.dof?.[1] ?? 3 }, bokeh: { value: o.dof?.[2] ?? 1 }, bloom: { value: o.bloom ?? 0.6 } }
  return { view: { scene, camera, u, dof: !!o.dof, radius: o.radius ?? 0.6 }, u }
}

/**
 * post(renderer) -> { render(view, second, k) }. The plants write their own light to a second target, which blooms; depth of
 * field when the view asks for it; a soft vignette. A second view mixes in by k (0..1), for a dissolve inside one shot.
 */
export function post(renderer) {
  const isPreview = typeof location !== 'undefined' && /[?&#]preview=1/.test(location.href)
  const make = (samples = 4) => {
    const p = pass(new THREE.Scene(), new THREE.PerspectiveCamera(), { samples }); p.setMRT(mrt({ output, emissive }))
    const u = { focus: uniform(5), depth: uniform(3), bokeh: uniform(1), near: uniform(1e8), far: uniform(2e8), haze: uniform(new THREE.Color()) }, halo = bloom(p.getTextureNode('emissive'), 0.6, 0.6, 0)
    const viewZ = p.getViewZNode(), ground = p.getTextureNode('depth').x.lessThan(0.999999).select(float(1), float(0))
    const col = vec4(mix(p.getTextureNode('output').rgb, u.haze, smoothstep(u.near, u.far, viewZ.negate()).mul(ground)), 1)
    return { p, u, halo, col, viewZ, plain: col.rgb.add(halo.rgb) }
  }
  const A = make(4), B = make(4), D = make(0), k = uniform(0), vig = float(1).sub(screenUV.sub(0.5).mul(vec2(1, 0.8)).length().mul(0.95).pow(2.4))
  let cin = null, softOut = null
  const ensureCinema = cam => {
    if (!cin) {
      cin = createCinematicDof(D.col, D.viewZ, cam, { preset: 'Trailer', halfResolution: isPreview, kernelRadius: isPreview ? 5 : 7 })
      softOut = vec4(cin.node.rgb.add(D.halo.rgb).mul(vig), 1)
    }
    return softOut
  }
  const outs = { plain: vec4(A.plain.mul(vig), 1), mixed: vec4(mix(A.plain, B.plain, k).mul(vig), 1) }
  const pipeline = new THREE.RenderPipeline(renderer)
  const set = (X, v) => { X.p.scene = v.scene; X.p.camera = v.camera; X.u.focus.value = v.u.focus.value; X.u.depth.value = v.u.depth.value; X.u.bokeh.value = v.u.bokeh.value; X.halo.strength.value = v.u.bloom.value; X.halo.radius.value = v.radius; const h = v.scene.userData.haze; X.u.near.value = h?.near ?? 1e8; X.u.far.value = h?.far ?? 2e8; if (h) X.u.haze.value.copy(h.color) }
  return {
    render(view, second = null, mixK = 0) {
      let out
      if (view.dof && !(second && mixK > 0)) {
        set(D, view)
        out = ensureCinema(view.camera)
        cin.set({ focusDistance: Math.max(0.1, view.u.focus.value), fStop: Math.max(1.2, 3.6 / Math.max(0.4, view.u.bokeh.value)) })
      } else {
        set(A, view); out = outs.plain
        if (second && mixK > 0) { set(B, second); k.value = mixK; out = outs.mixed }
      }
      if (pipeline.outputNode !== out) { pipeline.outputNode = out; pipeline.needsUpdate = true }
      pipeline.render()
    },
  }
}

// ------------------------------------------------------------------ plants

/** A plant grown at this detail (scaled down in preview), standing `height` metres tall when asked. */
export function plant(ctx, genome, { detail = 0.5, height = null, at = [0, 0, 0], turn = 0 } = {}) {
  const m = createPlant(genome, { detail: detail * ctx.detail }); m.position.set(...at); m.rotation.y = turn
  if (height) fit(m, height)
  return m
}
/** Scale a plant so its taller side (height or 0.8 of its width) is h metres. */
export function fit(m, h) { const q = m.userData.plant, wide = Math.max(q.hi[0] - q.lo[0], q.hi[2] - q.lo[2]); m.scale.setScalar(h / Math.max(q.height, wide * 0.8, 0.05)); return m }
export { setAge }

// ------------------------------------------------------------------ details the trailer adds

/** Motes: spores in air, plankton in water, drifting on T. n of them in a box of `box` metres round `at`. */
export function motes(n, box, at = [0, 0, 0], tint = '#9fffe8', size = 0.02, power = 2.5) {
  const m = new THREE.MeshStandardNodeMaterial({ color: '#000', roughness: 1 }), r = rng(9)
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 1), m, n); mesh.frustumCulled = false
  const seeds = Array.from({ length: n }, () => [r(), r(), r(), r()])
  m.emissiveNode = color(tint).mul(power)
  const M = new THREE.Matrix4()
  mesh.update = t => { seeds.forEach(([a, b, c, d], i) => { const x = ((a + t * 0.011 * (0.5 + d)) % 1 - 0.5) * box[0], y = ((b + t * 0.006 * (0.3 + c)) % 1) * box[1], z = ((c + Math.sin(t * 0.3 + d * 9) * 0.01) % 1 - 0.5) * box[2]; M.makeScale(0.6 + d, 0.6 + d, 0.6 + d).setPosition(at[0] + x, at[1] + y, at[2] + z); mesh.setMatrixAt(i, M) }); mesh.instanceMatrix.needsUpdate = true }
  return mesh
}
/** Light moving on the floor under water, for room({ ground: { emissive } }). */
export const caustics = (k = 0.6) => { const q = positionWorld.xz.mul(0.8), a = abs(mx_noise_float(vec3(q, T.mul(0.35)))), b = abs(mx_noise_float(vec3(q.mul(1.7).add(3.1), T.mul(-0.27)))); return vec3(0.35, 0.85, 0.8).mul(float(1).sub(a.min(b)).pow(9)).mul(k) }
/** Molten seams in the ground. */
export const seams = () => { const n = abs(mx_noise_float(positionWorld.xz.mul(0.22))), fine = abs(mx_noise_float(positionWorld.xz.mul(0.9).add(7))); return vec3(1, 0.28, 0.04).mul(float(1).sub(n).pow(60).mul(0.7).add(float(1).sub(fine).pow(80).mul(0.25))).mul(mx_noise_float(vec3(positionWorld.xz.mul(0.3), T.mul(0.4))).mul(0.4).add(0.8)) }
/** A starfield behind everything. */
export const stars = (sky = '#02030a') => { const cell = screenUV.mul(vec2(1600, 900)).floor(), h = hash(cell.x.add(cell.y.mul(1931))), s = smoothstep(0.9975, 1, h).mul(hash(cell.x.mul(7).add(cell.y)).mul(1.5).add(0.3)); return vec4(color(sky).add(vec3(s)), 1) }

/** A planet seen from orbit: oceans, continents, the night side lit by its forests, a thin sky at the rim. */
export function planetGlobe({ ocean = '#0b2a4a', landA = '#2f5a2a', landB = '#8a7a52', glow = '#3fffd0', air = '#6fb8ff', sunDir = [-1, 0.25, 0.6], seed = 1 } = {}) {
  const g = new THREE.Group(), sun = vec3(...new THREE.Vector3(...sunDir).normalize().toArray()), p = positionLocal.add(seed * 3.7)
  const n = mx_fractal_noise_float(p.mul(1.6), 6, 2, 0.5), land = smoothstep(0.02, 0.06, n), hi = smoothstep(0.1, 0.5, n)
  const clouds = smoothstep(0.1, 0.45, mx_fractal_noise_float(p.mul(3.2).add(vec3(T.mul(0.004), 0, 0)), 5, 2, 0.55))
  const lit = dot(normalize(positionWorld), sun).max(0), dark = smoothstep(0.08, -0.05, dot(normalize(positionWorld), sun))
  const surf = new THREE.MeshBasicNodeMaterial(), base = mix(color(ocean), mix(color(landA), color(landB), hi), land)
  surf.colorNode = mix(base, vec3(0.95), clouds.mul(0.85)).mul(lit.mul(1.4).add(0.02))
  const forests = smoothstep(0.55, 0.9, mx_noise_float(p.mul(38)).mul(0.5).add(0.5)).mul(land).mul(float(1).sub(hi)).mul(float(1).sub(clouds))
  surf.emissiveNode = color(glow).mul(forests).mul(dark).mul(1.6)
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1, 160, 120), surf))
  const atm = new THREE.MeshBasicNodeMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), rim = float(1).sub(abs(dot(normalView, normalize(positionView.negate()))))
  atm.colorNode = vec4(color(air).mul(rim.pow(3).mul(lit.mul(1.5).add(0.08))).mul(1.6), 1)
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.025, 128, 96), atm))
  return g
}

/** A banded gas giant, for the sky behind floating plants. */
export function gasGiant(tint = ['#d9b38c', '#8c5a3c', '#f2e0c4']) {
  const m = new THREE.MeshBasicNodeMaterial(), y = positionLocal.y, w = mx_noise_float(vec3(positionLocal.xz.mul(2), y.mul(3))).mul(0.15)
  const band = y.add(w).mul(9).sin().mul(0.5).add(0.5), fine = y.add(w.mul(2)).mul(31).sin().mul(0.5).add(0.5)
  const lit = dot(normalize(positionWorld), vec3(-0.6, 0.3, 0.75).normalize()).max(0).mul(1.2).add(0.05)
  m.colorNode = mix(mix(color(tint[0]), color(tint[1]), band), color(tint[2]), fine.mul(0.3)).mul(lit)
  return new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), m)
}
