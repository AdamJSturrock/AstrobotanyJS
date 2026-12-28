// The air of a world: its sky, stars, moons and rings, the haze that swallows the distance, and the light all of it sheds.
// One small tiling picture of noise serves the clouds, the ground's detail and the water, so a world costs two textures of its own.
import * as THREE from 'three/webgpu'
import { cameraPosition, exp, float, Fn, fract, fog, mix, positionLocal, positionWorld, sin, smoothstep, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { clamp, mix as lerp, smooth } from '../core/math.js'
import { hash2 } from '../world/noise2.js'
import { world as flora } from './material.js'

let made = null
/** Two tiling pictures, made once: `soft` (slow noise, fine noise, thin ridges, grain) and `relief` (which way broken ground faces, its height, its hollows). */
export function noiseMaps() {
  if (made) return made; const N = 256, soft = new Uint8Array(N * N * 4), relief = new Uint8Array(N * N * 4), rock = new Float32Array(N * N)
  const G = Array.from({ length: 256 }, (_, i) => [Math.cos(i / 128 * Math.PI), Math.sin(i / 128 * Math.PI)]), q5 = t => t * t * t * (t * (t * 6 - 15) + 10)
  const at = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = q5(f), v = q5(g), h = (a, b, c, d) => { const e = G[hash2((a + p) % p, (b + p) % p, s) & 255]; return e[0] * c + e[1] * d }; return ((h(i, j, f, g) * (1 - u) + h(i + 1, j, f - 1, g) * u) * (1 - v) + (h(i, j + 1, f, g - 1) * (1 - u) + h(i + 1, j + 1, f - 1, g - 1) * u) * v) * 1.5 }
  const sum = (x, y, p, o, s, k = 0.5) => { let a = 0.5, n = 0; for (let i = 0; i < o; i++) { n += a * at(x * p, y * p, p, s + i); p *= 2; a *= k } return n }, byte = v => Math.round(clamp(v) * 255)
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
    const x = i / N, y = j / N, w = sum(x, y, 4, 3, 40) * 0.09, X = x + w, Y = y + sum(x, y, 4, 3, 50) * 0.09
    // Broken ground: stones pressed together, their cracks, and a rubble of smaller ones.
    const cell = p => { const cx = X * p, cy = Y * p, I = Math.floor(cx), J = Math.floor(cy); let a = 9, b = 9; for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { const A = (I + u + p) % p, B = (J + v + p) % p, d = Math.hypot(I + u + 0.5 + (hash2(A, B, p) % 1000 / 1000 - 0.5) * 0.85 - cx, J + v + 0.5 + (hash2(A, B, p + 1) % 1000 / 1000 - 0.5) * 0.85 - cy); if (d < a) { b = a; a = d } else if (d < b) b = d } return b - a }
    rock[k] = 0.26 * smooth(0, 0.3, cell(7)) + 0.16 * smooth(0, 0.4, cell(19)) + 0.95 * sum(X, Y, 4, 6, 60, 0.58) + 0.2 * (1 - Math.abs(at(X * 5, Y * 5, 5, 71)) * 2) + 0.22
    soft[k * 4] = byte(0.5 + sum(x, y, 4, 5, 1) * 0.95); soft[k * 4 + 1] = byte(0.5 + sum(x, y, 16, 4, 11, 0.6) * 0.9); soft[k * 4 + 2] = byte(1 - Math.abs(at(X * 6, Y * 6, 6, 21)) * 1.7 - 0.12 * Math.abs(at(X * 24, Y * 24, 24, 23))); soft[k * 4 + 3] = hash2(i, j, 5) & 255
  }
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) { const a = rock[j * N + (i + 1) % N] - rock[j * N + (i + N - 1) % N], b = rock[((j + 1) % N) * N + i] - rock[((j + N - 1) % N) * N + i]; relief[k * 4] = byte(0.5 - a * 3.4); relief[k * 4 + 1] = byte(0.5 - b * 3.4); relief[k * 4 + 2] = byte(rock[k]); relief[k * 4 + 3] = byte(0.35 + rock[k] * 0.9) }
  const tex = (d, name) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.name = name; t.needsUpdate = true; return t }
  return made = { soft: tex(soft, 'world noise'), relief: tex(relief, 'world relief') }
}

const V = () => new THREE.Vector3(), C = h => new THREE.Color(h), ink = h => { const c = C(h); return vec3(c.r, c.g, c.b) }, axis = v => vec3(v.x, v.y, v.z)
/** What every part of a drawn world reads about its light, set once a frame by setDay(). */
export function createAir(climate) {
  const k = climate.sky, u = {
    sun: uniform(V().set(0.4, 0.6, 0.3)), sunColor: uniform(C(climate.star.color)), light: uniform(1), day: uniform(1), zenith: uniform(C(k.zenith)), horizon: uniform(C(k.horizon)), glow: uniform(C(k.dusk)), dusk: uniform(0), moon: uniform(V().set(-0.4, 0.5, 0.2)),
    haze: uniform(0.002), low: uniform(0.02), base: uniform(0), clouds: uniform(k.clouds), wind: uniform(new THREE.Vector2(Math.cos(climate.wind.angle), Math.sin(climate.wind.angle))), storm: uniform(0), gloom: uniform(C(k.horizon)), time: flora.time,
    /** How wet the ground and the plants are, and how much fresh snow lies on them, 0..1. */ wet: uniform(0), snowed: uniform(0),
  }
  /** The sky's colour in a direction, without its clouds and stars: the haze, reflections and the dome all ask this one. */
  const skyAt = Fn(([d]) => {
    const up = d.y.max(0).toVar(), low = float(1).sub(up).max(0).pow(lerp(5.5, 2.4, k.haze)).toVar(), s = d.dot(u.sun).max(0).toVar()
    const base = mix(u.zenith, u.horizon, low).toVar()
    base.addAssign(u.glow.mul(u.dusk).mul(s.mul(0.5).add(0.5).pow(3)).mul(low.pow(1.6)).mul(0.9)) // the band of dusk, all along the horizon but strongest under the star
    base.addAssign(u.sunColor.mul(s.pow(6).mul(0.12).add(s.pow(60).mul(0.22))).mul(u.light).mul(lerp(0.35, 1, k.haze) * (1 - k.airless * 0.85))); return base
  })
  /** The haze in front of a point: thick low down, thin over the hills. */
  const hazeNode = Fn(() => {
    const to = positionWorld.sub(cameraPosition).toVar(), far = to.length().toVar(), b = u.low, dy = to.y.mul(b).toVar(), thin = exp(cameraPosition.y.sub(u.base).max(-20).mul(b).negate())
    const path = dy.abs().greaterThan(0.001).select(float(1).sub(exp(dy.negate())).div(dy.abs().greaterThan(0.001).select(dy, 1)), 1); return float(1).sub(exp(far.mul(u.haze).mul(thin).mul(path).max(0).pow(1.16).negate()))
  })
  const fogNode = fog(Fn(() => { const d = positionWorld.sub(cameraPosition).normalize().toVar(); return skyAt(vec3(d.x, d.y.mul(0.5).max(0.015), d.z).normalize()) })(), hazeNode())

  // ---------------------------------------------------------------- day and night
  const sunLight = new THREE.DirectionalLight('#fff', 3), fill = new THREE.HemisphereLight('#fff', '#444', 1), noon = { zenith: C(k.zenith), horizon: C(k.horizon) }, night = { zenith: C(k.nightZenith), horizon: C(k.nightHorizon) }, star = C(climate.star.color), moonLight = C('#9fb8e8').lerp(C(k.horizon), 0.3), soil = C(climate.colours.soil).lerp(C(climate.colours.green), climate.lush * 0.5), gray = C('#000')
  const warm = C(climate.star.color).lerp(C('#ff8a4a'), 0.45), dir = V(), azimuth = climate.azimuth ?? 0; sunLight.name = 'star'; fill.name = 'sky light'
  /** time: 0 midnight, 0.25 sunrise, 0.5 noon, 0.75 sunset. storm: 0..1, how far the weather closes in. */
  function setDay(time, storm = 0) {
    const a = (time - 0.25) * Math.PI * 2, tall = 0.92; dir.set(Math.cos(a), Math.sin(a) * tall, Math.sin(a) * 0.38 + 0.12).applyAxisAngle(new THREE.Vector3(0, 1, 0), azimuth).normalize()
    if (climate.star.none) dir.set(0.3, -0.6, 0.2).normalize() // no star: only its own lights, for ever
    const h = dir.y, day = smooth(-0.12, 0.22, h), dusk = smooth(-0.22, 0.02, h) * smooth(0.42, 0.06, h) * (1 - k.airless * 0.9), up = smooth(-0.05, 0.12, h)
    u.sun.value.copy(dir); u.day.value = day; u.dusk.value = dusk * (1 - storm * 0.7); u.light.value = up * (1 - storm * 0.75); u.sunColor.value.copy(star).lerp(warm, dusk * 0.8); u.storm.value = storm; u.clouds.value = lerp(k.clouds, 1, storm * (1 - k.airless))
    u.zenith.value.copy(night.zenith).lerp(noon.zenith, day); u.horizon.value.copy(night.horizon).lerp(noon.horizon, day); const L = u.horizon.value.getHSL({}).l; gray.setHSL(0.6, 0.06, L * 0.62); u.zenith.value.lerp(gray, storm * 0.72); u.horizon.value.lerp(gray, storm * 0.5)
    u.haze.value = lerp(0.0007, 0.0023, k.haze) * lerp(1, 3.4, storm) * lerp(1.35, 1, day); u.low.value = lerp(0.006, 0.014, k.haze)
    // By night the brightest moon takes over from the star, so shadows and shapes stay readable.
    const byMoon = h < -0.02; sunLight.position.copy(byMoon ? u.moon.value : dir).multiplyScalar(100); sunLight.color.copy(byMoon ? moonLight : u.sunColor.value); sunLight.intensity = byMoon ? 1.25 * smooth(-0.02, -0.16, h) : 3.5 * Math.max(0.55, climate.star.power ?? 1) ** 0.6 * up * (1 - storm * 0.72)
    fill.color.copy(u.zenith.value).lerp(u.horizon.value, 0.55).lerp(C('#ffffff'), 0.18 * day); fill.groundColor.copy(soil).multiplyScalar(lerp(0.12, 0.7, day)); if (climate.liquid?.kind === 'lava') fill.groundColor.lerp(C(climate.liquid.color), 0.35); fill.intensity = lerp(2.4, lerp(2.3, 0.8, k.airless), day)
    flora.sun.value.copy(byMoon ? u.moon.value : dir); flora.glow.value = lerp(1.7, 1, day); return { height: h, day, dusk }
  }
  return { uniforms: u, skyAt, fogNode, sunLight, fill, setDay, climate }
}

/** The dome: everything you see where there is no ground. */
export function createSky(air) {
  const { uniforms: u, climate } = air, { soft } = noiseMaps(), k = climate.sky, night = u.day.oneMinus()
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false }), rnd = p => fract(sin(p.dot(vec3(127.1, 311.7, 74.7))).mul(43758.5453))
  // Moons: a ball in the sky, lit by the same star, its shadow side the colour of the sky itself.
  const moons = climate.moons.map(q => {
    const h = q.height * 1.15, az = q.azimuth, d = new THREE.Vector3(Math.cos(az) * Math.cos(h), Math.sin(h), Math.sin(az) * Math.cos(h)), x = new THREE.Vector3(0, 1, 0).cross(d).normalize().applyAxisAngle(d, q.tilt), y = d.clone().cross(x).normalize()
    return { ...q, d, x, y }
  }); if (moons[0]) u.moon.value.copy(moons[0].d).setY(Math.max(0.35, moons[0].d.y)).normalize()
  const across = climate.rings?.ahead && (() => { const { azimuth: a, lean } = climate.rings, look = V().set(Math.cos(a) * Math.cos(0.45), Math.sin(0.45), Math.sin(a) * Math.cos(0.45)), side = V().set(-Math.sin(a), 0, Math.cos(a)), over = look.clone().cross(side).normalize(); if (over.y < 0) over.negate(); return over.multiplyScalar(Math.cos(lean)).addScaledVector(side, Math.sin(lean)).addScaledVector(look, 0.17).normalize() })(), ringPole = across || climate.rings && new THREE.Vector3(Math.cos(climate.rings.azimuth) * Math.sin(climate.rings.tilt), Math.cos(climate.rings.tilt), Math.sin(climate.rings.azimuth) * Math.sin(climate.rings.tilt))
  m.colorNode = Fn(() => {
    const d = positionLocal.normalize().toVar(), up = d.y.toVar(), sky = air.skyAt(d).toVar(), above = smoothstep(-0.02, 0.12, up).toVar(), dark = night.mul(1 - k.airless).add(k.airless).toVar()
    // Stars: one to a cell of the sky, few of them bright.
    const p = d.mul(74).toVar(), cell = p.floor().toVar(), a = rnd(cell), b = rnd(cell.add(17.3)), c = rnd(cell.add(41.9)), at = vec3(a, b, c).mul(0.7).add(0.15), near = p.sub(cell).sub(at).length()
    const band = texture(soft, vec2(d.x.mul(0.5).add(d.z.mul(0.3)), d.y.mul(0.6).sub(d.z.mul(0.4)))).x, bright = a.mul(b).mul(1.35).pow(5).mul(3).add(0.05), dot = smoothstep(0.12, 0.02, near).mul(c.greaterThan(0.45).select(1, 0)).mul(bright)
    const haze = band.sub(0.45).max(0).pow(1.5).mul(0.5); sky.addAssign(mix(vec3(0.75, 0.85, 1), vec3(1, 0.82, 0.62), b).mul(dot.mul(2.2)).add(vec3(0.35, 0.3, 0.55).mul(haze)).mul(dark).mul(above).mul(k.stars))
    if (climate.rings) { const q = d.dot(axis(ringPole)).toVar(), s = texture(soft, vec2(q.mul(2.6), 0.31)).y.mul(0.7).add(texture(soft, vec2(q.mul(11), 0.77)).x.mul(0.5)), on = smoothstep(0.02, 0.05, q).mul(smoothstep(0.3, 0.24, q)).mul(smoothstep(0.3, 0.62, s)).mul(above); sky.assign(mix(sky, ink(climate.rings.color).mul(u.day.mul(0.75).add(0.3)), on.mul(0.62))) }
    // The star, and its companion if it has one.
    const sun = (dir, color, size, power) => { const s = d.dot(dir).toVar(), r = float(Math.cos(0.024 * size)); return color.mul(smoothstep(r.sub(0.00012 * size), r.add(0.00006), s).mul(5).add(s.max(0).pow(420 / size).mul(0.6)).mul(power)) }
    sky.addAssign(sun(u.sun, u.sunColor, climate.star.size, smoothstep(-0.05, 0.02, u.sun.y).mul(u.storm.oneMinus())))
    const two = climate.star.second; if (two) { const o = u.sun.add(vec3(two.apart, two.apart * 0.35, -two.apart * 0.5)).normalize(); sky.addAssign(sun(o, ink(two.color), two.size * climate.star.size, smoothstep(-0.05, 0.02, o.y).mul(u.storm.oneMinus()).mul(0.8))) }
    for (const q of moons) {
      const x = d.dot(axis(q.x)).div(q.size).toVar(), y = d.dot(axis(q.y)).div(q.size).toVar(), front = d.dot(axis(q.d)).greaterThan(0), r2 = x.mul(x).add(y.mul(y)).toVar(), z = float(1).sub(r2).max(0).sqrt(), n = axis(q.x).mul(x).add(axis(q.y).mul(y)).sub(axis(q.d).mul(z))
      const lit = n.dot(u.sun).mul(1.2).add(0.12).clamp(0.03, 1), bands = q.bands > 0.5 ? texture(soft, vec2(x.mul(0.05).add(q.seed), y.mul(0.42).add(texture(soft, vec2(x, y).mul(0.2)).x.mul(0.06)))).x : texture(soft, vec2(x, y).mul(0.24).add(q.seed)).z.mul(0.55).add(texture(soft, vec2(x, y).mul(0.55).add(q.seed)).x.mul(0.5))
      const disc = smoothstep(1, 0.97, r2).mul(front.select(1, 0)).mul(smoothstep(-0.01, 0.06, up)).toVar(), face = ink(q.color).mul(bands.mul(1.1).add(0.35)).mul(lit).toVar(), veil = mix(0.42, 1, dark)
      // A broken moon has lost a side, and its pieces keep it company; an ember is a near, dying star.
      if (q.broken) {
        const rag = texture(soft, vec2(x, y).mul(0.13).add(q.seed)).x.sub(0.5).mul(1.1).add(texture(soft, vec2(x, y).mul(0.42).add(q.seed)).y.sub(0.5).mul(0.35)), bite = rag.add(x.mul(0.62)).add(y.mul(0.3)).toVar(), whole = smoothstep(0.31, 0.29, bite).toVar(); disc.mulAssign(whole)
        face.assign(face.mul(smoothstep(0.31, 0.12, bite).mul(0.45).add(0.55)).add(ink('#ff8a48').mul(smoothstep(0.25, 0.305, bite)).mul(0.7)))
        // Its pieces, drifting off on the open side: small jagged shapes of the moon's own colour, lit from the same side.
        const p = vec2(x, y).mul(5.2).toVar(), c = p.floor().toVar(), k = fract(sin(c.dot(vec2(127.1, 311.7))).mul(43758.5453)).toVar(), to = p.sub(c).sub(0.5).add(vec2(k.sub(0.5), fract(k.mul(7.3)).sub(0.5)).mul(0.6)).toVar(), jag = texture(soft, p.mul(0.09).add(k)).y.sub(0.5).mul(0.5), size = fract(k.mul(13.7)).pow(2.5).mul(0.34).add(0.03), chip = smoothstep(0.02, -0.02, to.mul(vec2(1, 1.5)).length().add(jag).sub(size)).mul(smoothstep(0.34, 0.6, bite)).mul(smoothstep(3.4, 1.6, r2)).mul(front.select(1, 0)).mul(k.greaterThan(0.45).select(1, 0)).toVar()
        face.assign(mix(face, ink(q.color).mul(to.dot(vec2(0.6, 0.8)).mul(1.4).add(0.6).clamp(0.25, 1)), chip)); disc.assign(disc.max(chip))
      }
      if (q.ember) { face.assign(ink(q.color).mul(texture(soft, vec2(x, y).mul(0.3).add(u.time.mul(0.002))).x.mul(1.2).add(0.55)).mul(z.mul(0.5).add(0.6)).mul(1.5)); sky.addAssign(ink(q.color).mul(r2.max(1).pow(-1.6)).mul(0.42).mul(front.select(1, 0))) }
      sky.assign(mix(sky, q.ember ? face : q.hole ? vec3(0.002) : face.mul(mix(0.75, 1.1, dark)).add(sky.mul(veil.oneMinus().mul(0.9))), disc))
      if (q.ringed) { const e = vec2(x, y.mul(3.4)).length(), ring = smoothstep(1.32, 1.4, e).mul(smoothstep(2.25, 2.1, e)).mul(texture(soft, vec2(e.mul(0.9), 0.5)).y.mul(1.3).add(0.05).min(1)).mul(front.select(1, 0)).mul(y.lessThan(0).or(r2.greaterThan(1)).select(1, 0)).mul(smoothstep(-0.01, 0.06, up)); sky.assign(mix(sky, (q.hole ? vec3(3, 1.5, 0.6) : ink(q.color).mul(0.9).add(0.12)).mul(mix(0.8, 1, dark)), ring.mul(0.75))) }
    }
    if (climate.aurora) { const q = d.xz.div(up.max(0.02).add(0.22)).toVar(), t = u.time.mul(0.006), w = texture(soft, q.mul(0.07).add(vec2(t, 0))).x, e = texture(soft, vec2(q.x.mul(0.05).add(w.mul(0.22)), q.y.mul(0.13).sub(t))).z, rays = texture(soft, vec2(q.x.mul(0.9).add(w), 0.2).add(vec2(t.mul(2), 0))).y, on = e.sub(0.72).max(0).mul(3.4).mul(rays.mul(0.8).add(0.35)).mul(smoothstep(0.06, 0.3, up)).mul(smoothstep(1, 0.45, up)).mul(night); sky.addAssign(mix(ink(climate.aurora.color), ink(climate.aurora.color2), smoothstep(0.2, 0.7, up)).mul(on).mul(climate.aurora.power * 1.5)) }
    // Clouds on a flat ceiling, thicker towards the horizon. Lit from the star's side.
    if (k.clouds > 0.02 || k.airless < 0.4) {
      const q = d.xz.div(up.max(0).add(0.09)).mul(k.high ? 0.052 : 0.085).add(u.wind.mul(u.time.mul(0.0016))).toVar(), warp = texture(soft, q.mul(0.6)).xy.sub(0.5).mul(0.16)
      const thick = o => texture(soft, q.add(warp).add(o).mul(k.high ? vec2(1, 2.2) : vec2(1))).x.mul(0.62).add(texture(soft, q.add(o).mul(3.1).add(warp)).y.mul(0.38)), form = k.cloudForm, shape = o => form === 'net' ? thick(o).mul(0.55).add(texture(soft, q.add(warp).add(o).mul(1.3)).z.mul(0.42)) : form === 'ripples' ? thick(o).add(sin(q.add(o).dot(vec2(17, 9)).add(warp.x.mul(70))).mul(0.085)) : thick(o), n = shape(vec2(0)).toVar(), s = shape(u.sun.xz.mul(0.035)), edge = u.clouds.mul(0.42).oneMinus().mul(0.72).toVar()
      const cover = smoothstep(edge, edge.add(form === 'veil' ? 0.45 : 0.2), n).mul(smoothstep(0.01, 0.16, up)).toVar(), lit = n.sub(s).mul(3.4).add(0.62).clamp(0.12, 1.25), base = mix(u.horizon.mul(0.62), ink(k.cloudColor).mul(u.sunColor.mul(0.35).add(0.65)), u.day.mul(u.storm.mul(0.75).oneMinus())).toVar()
      base.assign(mix(base.mul(0.5), base.mul(1.12), lit)); base.addAssign(u.glow.mul(u.dusk).mul(lit).mul(0.7)); base.addAssign(u.sunColor.mul(d.dot(u.sun).max(0).pow(16)).mul(cover.oneMinus()).mul(u.light).mul(0.5)); sky.assign(mix(sky, base, cover.mul(0.9)))
    }
    return vec4(sky, 1)
  })()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), m); dome.name = 'sky'; dome.frustumCulled = false; dome.renderOrder = -100; dome.userData.moons = moons
  dome.onBeforeRender = (_, __, camera) => { }; return dome
}
