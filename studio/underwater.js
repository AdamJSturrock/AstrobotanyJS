// Under-water atmosphere ported from Asteria (MIT) into three.js WebGPU / TSL:
//   - depth-tinted water column, Beer-Lambert spectral absorption (red first, then green) and in-scatter fog
//   - soft volumetric light shafts projected from moving surface waves along the refracted sun
//   - visible animated water surface ceiling with Snell's window when looking up (and ocean waves from above)
//   - world-wrapping drifting suspended particles (marine snow / plankton)
//   - shared moving caustic web reused on the Studio Reef floor, Ocean Field seabed and subtle overhead play
//
// Zero new vertex outputs are added to plant materials (WebGPU limit: 16).
// Every animation frequency stays strictly below 1 Hz (photosensitive safety).
import * as THREE from 'three/webgpu'
import {
  cameraPosition, cameraWorldMatrix, cos, cross, dFdx, dFdy, dot, exp, float, Fn, fract,
  frontFacing, instanceIndex, instancedArray, mix, output, positionGeometry, positionWorld,
  positionWorldDirection, pow, refract, sin, smoothstep, texture, time, uniform, uv, varying,
  vec2, vec3, vec4,
} from 'three/tsl'
import { detailTexture } from '../src/three/detail.js'

const clamp = (x, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const smooth = (a, b, x) => { const t = clamp((x - a) / Math.max(1e-6, b - a)); return t * t * (3 - 2 * t) }
const srgbToLinear = c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
const hexToLinear = hex => {
  const n = typeof hex === 'number' ? hex : parseInt(String(hex).replace('#', ''), 16)
  return [srgbToLinear(((n >> 16) & 255) / 255), srgbToLinear(((n >> 8) & 255) / 255), srgbToLinear((n & 255) / 255)]
}

/**
 * Tunable knobs for the under-water atmosphere.
 * Palette and spectral ratios follow AsteriaSky.js (0x139795 / 0x086c93 / 0x03152e)
 * and AsteriaWater.js (red:green:blue attenuation 0.008 : 0.0022 : 0.0012 = 1 : 0.275 : 0.15).
 */
export const WATER_DEFAULTS = {
  shallowColor: '#139795',
  midColor: '#086c93',
  deepColor: '#03152e',
  // Relative Beer-Lambert absorption per channel [R, G, B]: red falls off first, then green.
  absorption: [1.0, 0.275, 0.15],
  // Seawater refractive index relative to air (critical cosine ≈ 0.6613, ~48.6 deg from zenith).
  ior: 1.333,
  // Depth tint & downwelling light curve (metres, scaled from AsteriaSky.js to reef/field depths).
  shallowDepth: 28,
  halfDepth: 95,
  deepStart: 120,
  deepEnd: 360,
  // Red-channel attenuation (m^-1) and quadratic silhouette-friendly visibility fog (m^-1).
  density: 0.015,
  fogDensity: 0.0038,
  // Share of vertical depth column contributing to red-first tinting on submerged surfaces.
  depthAbsorb: 0.22,
  // Visual feature weights (0..1+).
  shafts: 0.72,
  caustics: 0.55,
  surfaceCaustics: 0.26,
  particles: 0.75,
  ceiling: 1.0,
  daylight: 1.0,
  storm: 0.0,
}

/**
 * Highest temporal frequency (Hz) used anywhere in the underwater shaders.
 * Kept strictly below 1 Hz so nothing ever flashes rapidly.
 */
export const MAX_ANIM_HZ = 0.25

/** Cosine of Snell's window critical angle for rays looking up from water into air. */
export function criticalCosine(ior = WATER_DEFAULTS.ior) {
  const inv = 1 / Math.max(1.0001, ior)
  return Math.sqrt(Math.max(0, 1 - inv * inv))
}

/** Smooth mask (0 outside critical cone = total internal reflection, 1 inside bright sky window). */
export function snellWindow(cosTheta, ior = WATER_DEFAULTS.ior, softness = 0.0985) {
  const c = criticalCosine(ior)
  return smooth(c, c + Math.max(1e-4, softness), cosTheta)
}

/** Refract an incoming above-water sun unit vector into water (bends towards +Y, AsteriaSky.js). */
export function refractSun(sun, ior = WATER_DEFAULTS.ior) {
  const len = Math.hypot(sun[0], sun[1], sun[2]) || 1
  const sx = sun[0] / len, sy = sun[1] / len, sz = sun[2] / len
  const inv = 1 / Math.max(1.0001, ior)
  const incidence = Math.max(0, sy)
  const rx = sx * inv, rz = sz * inv
  const ry = Math.sqrt(Math.max(0, 1 - inv * inv * (1 - incidence * incidence)))
  const rl = Math.hypot(rx, ry, rz) || 1
  return [rx / rl, ry / rl, rz / rl]
}

/** Downwelling light transmission vs depth below the water surface (AsteriaSky.js curve). */
export function waterTransmission(depth, opts = {}) {
  const d = Math.max(0, depth)
  const half = opts.halfDepth ?? WATER_DEFAULTS.halfDepth
  const start = opts.deepStart ?? WATER_DEFAULTS.deepStart
  const end = opts.deepEnd ?? WATER_DEFAULTS.deepEnd
  return clamp((1 - smooth(start, end, d)) / (1 + (d / Math.max(1e-3, half)) ** 1.75))
}

/**
 * Depth-tinted water in-scatter colour in linear RGB at `depth` metres below the surface.
 * Blends shallow turquoise -> mid cerulean-teal -> deep abyssal blue, scaled by daylight.
 */
export function depthTint(depth, opts = {}) {
  const d = Math.max(0, depth)
  const shallow = hexToLinear(opts.shallowColor ?? WATER_DEFAULTS.shallowColor)
  const mid = hexToLinear(opts.midColor ?? WATER_DEFAULTS.midColor)
  const deep = hexToLinear(opts.deepColor ?? WATER_DEFAULTS.deepColor)
  const shallowDepth = Math.max(1e-3, opts.shallowDepth ?? WATER_DEFAULTS.shallowDepth)
  const daylight = Math.max(0, opts.daylight ?? WATER_DEFAULTS.daylight)
  const star = opts.starTint ?? [1, 1, 1]
  const trans = waterTransmission(d, opts)
  const shallowW = Math.exp(-d / shallowDepth)
  const color = [0, 1, 2].map(i => {
    const body = mid[i] + (shallow[i] - mid[i]) * shallowW
    return (deep[i] + (body - deep[i]) * trans) * daylight * star[i]
  })
  return { color, transmission: trans, shallowWeight: shallowW }
}

/**
 * Per-channel Beer-Lambert spectral transmittance [Tr, Tg, Tb] over path `distance` and column `depth`.
 * Red falls off first, then green, blue lasts longest.
 */
export function absorptionCurve(distance, depth = 0, opts = {}) {
  const d = Math.max(0, distance), z = Math.max(0, depth)
  const density = Math.max(0, opts.density ?? WATER_DEFAULTS.density)
  const fogDensity = Math.max(0, opts.fogDensity ?? WATER_DEFAULTS.fogDensity)
  const depthAbsorb = Math.max(0, opts.depthAbsorb ?? WATER_DEFAULTS.depthAbsorb)
  const ratios = opts.absorption ?? WATER_DEFAULTS.absorption
  const fog2 = (fogDensity * d) ** 2
  const view = ratios.map(r => Math.exp(-density * r * d - fog2))
  const down = ratios.map(r => Math.exp(-density * r * z * depthAbsorb))
  return { view, down, total: [view[0] * down[0], view[1] * down[1], view[2] * down[2]] }
}

/** Vertical luminance lift of the water column (AsteriaSky.js: darker below, brighter towards zenith). */
export function backgroundLift(rayY) {
  return clamp(1 + 0.56 * rayY, 0.32, 1.65)
}

/**
 * Pure-math underwater radiative transfer: surface colour attenuated by depth & view-path
 * absorption, plus direction-tinted in-scatter fog so silhouettes stay readable.
 */
export function applyUnderwater(rgb, distance, depth, fogRgb, rayY = 0, opts = {}) {
  const { view, down } = absorptionCurve(distance, depth, opts)
  const lift = backgroundLift(rayY)
  return [0, 1, 2].map(i => rgb[i] * down[i] * view[i] + fogRgb[i] * lift * (1 - view[i]))
}

// -----------------------------------------------------------------------------
// Shared procedural textures & caustic web

// Tileable multi-wave ripple normal + height map (ported from AsteriaWater.js createRipples).
// R, G hold signed surface slopes; B holds signed wave height. Mipmapped so distant ripples soften cleanly.
let cachedRipples = null
export function rippleTexture(seed = 1337) {
  if (cachedRipples) return cachedRipples
  const n = 128, data = new Uint8ClampedArray(n * n * 4), phases = new Float32Array(n * n * 3), turn = Math.PI * 2
  let s = seed >>> 0
  for (let i = 0; i < 18; i++) {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0
    const angle = (s / 4294967296 - 0.5) * 2.3
    const frequency = 3 + 35 * (i / 17) ** 2
    const kx = Math.round(Math.sin(angle) * frequency)
    const kz = Math.round(Math.cos(angle) * frequency)
    const phase = turn * (s & 65535) / 65536
    for (let j = 0; j < n * n; j++) {
      const a = turn / n * (kx * (j % n) + kz * Math.floor(j / n)) + phase
      const slope = Math.cos(a) / frequency
      phases[j * 3] += kx * slope
      phases[j * 3 + 1] += kz * slope
      phases[j * 3 + 2] += Math.sin(a)
    }
  }
  for (let i = 0; i < n * n; i++) {
    data[i * 4] = 128 + phases[i * 3] * 20
    data[i * 4 + 1] = 128 + phases[i * 3 + 1] * 18
    data[i * 4 + 2] = 128 + phases[i * 3 + 2] * 16
    data[i * 4 + 3] = 255
  }
  const map = new THREE.DataTexture(new Uint8Array(data.buffer), n, n)
  map.wrapS = map.wrapT = THREE.RepeatWrapping
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  cachedRipples = map
  return map
}

/**
 * The Studio's existing moving caustic web: two counter-drifting layers of detailTexture().z.
 * Reused on the Studio Reef floor, the Ocean Field seabed, and subtle overhead caustic play.
 * Drift speeds are ~0.02 tile/s (strictly < 0.25 Hz).
 */
export function causticNet(xz, scale, map = detailTexture(), clock = time) {
  const q = xz.mul(scale)
  const a = texture(map, q.add(vec2(clock.mul(0.021), clock.mul(0.013)))).z
  const b = texture(map, q.mul(1.23).sub(vec2(clock.mul(0.017), clock.mul(-0.02)))).z
  return a.min(b)
}

// -----------------------------------------------------------------------------
// TSL scene rig: backdrop, absorption/in-scatter fogNode, ceiling, light shafts, particles

/**
 * Build the underwater atmosphere for either the Studio Reef room ('studio') or an ocean Field ('field').
 *
 * Options:
 *   mode          'studio' | 'field'
 *   airBackground optional TSL vec4 node used when immersion < 1 (blended cleanly across waterline)
 *   airFog        optional { color: Node<vec3>, factor: Node<float> } used when immersion < 1
 *   clock         optional TSL float time node (defaults to three/tsl `time`)
 *   particles     instance count for drifting marine snow / plankton (default 650 studio, 1400 field)
 *   seed          deterministic particle seed
 *   knobs         partial overrides of WATER_DEFAULTS
 */
export function createUnderwater(scene, {
  mode = 'studio',
  airBackground = null,
  airFog = null,
  clock = time,
  particles = mode === 'field' ? 1400 : 650,
  seed = 42,
  knobs = {},
} = {}) {
  const cfg = { ...WATER_DEFAULTS, ...knobs }
  const map = detailTexture()
  const ripples = rippleTexture()

  const u = {
    immersion: uniform(0),
    surfaceY: uniform(mode === 'field' ? 60 : 6),
    camDepth: uniform(mode === 'field' ? 40 : 4),
    transmission: uniform(0.85),
    shallowMix: uniform(0.45),
    daylight: uniform(cfg.daylight),
    storm: uniform(cfg.storm),
    // Scaled Beer-Lambert spectral coefficients (red, green, blue) and quadratic silhouette fog density.
    sigma: uniform(new THREE.Vector3(
      cfg.density * cfg.absorption[0],
      cfg.density * cfg.absorption[1],
      cfg.density * cfg.absorption[2],
    )),
    fogDensity: uniform(cfg.fogDensity),
    depthAbsorb: uniform(cfg.depthAbsorb),
    distanceScale: uniform(1),
    // Colours (updated each frame from depthTint + optional star tint).
    fogColor: uniform(new THREE.Color(cfg.midColor)),
    shallowRefl: uniform(new THREE.Color(0x0d4a44)),
    deepRefl: uniform(new THREE.Color(0x011a26)),
    sunColor: uniform(new THREE.Color(0xdcfcf8)),
    starTint: uniform(new THREE.Color(1, 1, 1)),
    // Sun & refracted sun unit vectors.
    sunDir: uniform(new THREE.Vector3(-0.36, 0.84, 0.41).normalize()),
    refractedSun: uniform(new THREE.Vector3(-0.27, 0.91, 0.31).normalize()),
    // Surface ceiling & wave parameters.
    centre: uniform(new THREE.Vector2()),
    ceilingRadius: uniform(mode === 'field' ? 700 : 28),
    rippleScale: uniform(mode === 'field' ? 0.045 : 0.25),
    waveAmp: uniform(mode === 'field' ? 0.28 : 0.04),
    ceiling: uniform(cfg.ceiling),
    windowLow: uniform(criticalCosine(cfg.ior)),
    windowHigh: uniform(criticalCosine(cfg.ior) + 0.0985),
    // Volumetric light shafts.
    shafts: uniform(cfg.shafts),
    shaftNear: uniform(mode === 'field' ? 18 : 2.5),
    shaftFar: uniform(mode === 'field' ? 120 : 12),
    shaftSplit: uniform(mode === 'field' ? 28 : 3.2),
    shaftSpan: uniform(mode === 'field' ? 125 : 14),
    shaftFreq: uniform(mode === 'field' ? 0.0085 : 0.065),
    // Subtle overhead caustic play on submerged plants/surfaces.
    surfaceCaustics: uniform(cfg.surfaceCaustics),
    causticScale: uniform(mode === 'field' ? 0.065 : 0.35),
    causticNear: uniform(mode === 'field' ? 12 : 1.5),
    causticFar: uniform(mode === 'field' ? 130 : 22),
    // Drifting suspended particles.
    particles: uniform(cfg.particles),
    particleSpan: uniform(mode === 'field' ? 38 : 9),
    particleSize: uniform(mode === 'field' ? 0.085 : 0.028),
  }

  // ---- 1. Directional water-column backdrop (AsteriaSky.js)
  const backgroundNode = Fn(() => {
    const ray = positionWorldDirection.normalize()
    const lift = ray.y.mul(0.56).add(1.0).clamp(0.32, 1.65)
    const align = ray.dot(u.refractedSun).clamp(0, 1)
    const upGlow = smoothstep(0.05, 0.9, ray.y)
    const aureole = pow(align.max(1e-4), 8).mul(0.24)
      .add(pow(align.max(1e-4), 42).mul(0.18))
      .add(upGlow.mul(0.08))
      .mul(u.transmission).mul(u.daylight)
    const waterBg = u.fogColor.mul(lift).add(vec3(0.16, 0.72, 0.80).mul(u.starTint).mul(aureole))
    if (!airBackground) return vec4(waterBg, 1)
    const air = airBackground
    return vec4(mix(air.rgb, waterBg, u.immersion), 1)
  })()

  // ---- 2. End-of-shader underwater absorption, caustic play & in-scatter fogNode
  // Uses ONLY positionWorld, cameraPosition, dFdx/dFdy and output — adds ZERO vertex outputs to plantMaterial.
  const fogNode = Fn(() => {
    const toFrag = positionWorld.sub(cameraPosition)
    const dist = toFrag.length().max(1e-4)
    const rayDir = toFrag.div(dist)
    const fragDepth = u.surfaceY.sub(positionWorld.y).max(0)
    const effDist = dist.mul(u.distanceScale)
    const effDepth = fragDepth.mul(u.distanceScale)

    // Soft caustic play projected from the moving wave plane along the refracted sun.
    const sunSlope = u.refractedSun.xz.div(u.refractedSun.y.max(0.35))
    const proj = positionWorld.xz.sub(sunSlope.mul(fragDepth))
    const cWeb = causticNet(proj, u.causticScale, map, clock).max(1e-4).pow(3)
    const gN = cross(dFdx(positionWorld), dFdy(positionWorld))
    const upFace = smoothstep(0.05, 0.75, gN.y.abs().div(gN.length().max(1e-6)))
    const cMask = mix(float(0.22), float(1.0), upFace)
    const cFade = exp(effDepth.mul(u.sigma.y.mul(-1.4)))
      .mul(smoothstep(u.causticFar, u.causticNear, dist))
      .mul(u.surfaceCaustics).mul(u.transmission).mul(u.daylight)
    const lit = output.rgb.mul(vec3(0.42, 0.96, 0.94).mul(u.starTint).mul(cWeb.mul(cMask).mul(cFade)).add(1.0))

    // Per-channel Beer-Lambert absorption (red first, then green) + gentle FogExp2 silhouette falloff.
    const fog2 = effDist.mul(u.fogDensity).pow2()
    const tView = exp(u.sigma.mul(effDist).add(fog2).negate())
    const tDown = exp(u.sigma.mul(effDepth.mul(u.depthAbsorb)).negate())

    // Directional in-scatter matches backgroundNode so silhouettes dissolve seamlessly into water.
    const lift = rayDir.y.mul(0.56).add(1.0).clamp(0.32, 1.65)
    const inScatter = u.fogColor.mul(lift)
    const uwCol = lit.mul(tDown).mul(tView).add(inScatter.mul(tView.oneMinus()))

    if (airFog) {
      const airCol = mix(output.rgb, airFog.color, airFog.factor)
      return vec4(mix(airCol, uwCol, u.immersion), output.a)
    }
    return vec4(mix(output.rgb, uwCol, u.immersion), output.a)
  })()

  // ---- 3. Visible water surface ceiling with Snell's window (AsteriaWater.js)
  // Dense central mesh graded radially out to the fog horizon; wave phase anchored in world XZ.
  const ceilGeo = new THREE.PlaneGeometry(2, 2, 48, 48).rotateX(-Math.PI / 2)
  const cPos = ceilGeo.attributes.position
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i), z = cPos.getZ(i)
    const r = Math.max(Math.abs(x), Math.abs(z))
    const grade = 0.22 + 0.78 * r ** 2.6
    cPos.setXYZ(i, x * grade, 0, z * grade)
  }
  ceilGeo.computeBoundingSphere()

  const ceilMat = new THREE.MeshBasicNodeMaterial({
    side: mode === 'field' ? THREE.DoubleSide : THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  })

  const localXZ = positionGeometry.xz
  const localR = varying(localXZ.length())
  const worldXZ = localXZ.mul(u.ceilingRadius).add(u.centre)
  const swellFade = smoothstep(0.95, 0.25, localXZ.length())
  // Two gentle low-frequency swells (< 0.2 Hz) give the ceiling a living heave without aliasing.
  const swA = worldXZ.dot(vec2(0.11, 0.04)).sub(clock.mul(0.85))
  const swB = worldXZ.dot(vec2(-0.05, 0.09)).sub(clock.mul(0.62))
  const disp = sin(swA).mul(0.65).add(sin(swB).mul(0.35)).mul(u.waveAmp).mul(swellFade)
  ceilMat.positionNode = vec3(worldXZ.x, u.surfaceY.add(disp), worldXZ.y)

  ceilMat.colorNode = Fn(() => {
    const p = positionWorld.xz
    const eye = cameraPosition.sub(positionWorld)
    const path = eye.length().max(1e-4)
    const view = eye.div(path)

    // Two mip-filtered ripple layers (slow drift, strictly < 0.25 Hz).
    const r1 = texture(ripples, p.yx.mul(u.rippleScale).sub(clock.mul(vec2(0.017, 0.046)))).rgb.sub(0.502)
    const r2 = texture(ripples, p.mul(u.rippleScale.mul(2.8)).sub(clock.mul(vec2(0.052, 0.019))).add(r1.xy.mul(0.05))).rgb.sub(0.502)
    const tangent = r1.yx.mul(0.28).add(r2.xy.mul(0.19)).mul(u.storm.mul(0.45).add(1.0))
    const normal = vec3(tangent.x.negate(), 1.0, tangent.y.negate()).normalize()
    const froth = r1.z.mul(0.65).add(r2.z.mul(0.45))

    // Underside: Snell's window + total internal reflection (AsteriaWater.js:472-488).
    const cosTheta = normal.dot(view).negate()
    const skyWindow = smoothstep(u.windowLow, u.windowHigh, cosTheta)
    const transmitted = refract(view.negate(), normal.negate(), cfg.ior)
    const tLen = transmitted.length().max(1e-4)
    const tDir = transmitted.div(tLen)
    const sunlight = tDir.dot(u.sunDir).clamp(0, 1)
    const zenith = tDir.dot(vec3(0, 1, 0)).clamp(0, 1)
    const dome = mix(vec3(0.47, 0.83, 0.84), vec3(0.095, 0.47, 0.75), zenith.max(1e-4).sqrt())
      .mul(u.starTint)
      .add(u.sunColor.mul(pow(sunlight.max(1e-4), 180).mul(4.2).add(pow(sunlight.max(1e-4), 12).mul(0.62))))
    const effPath = path.mul(u.distanceScale)
    const pathTrans = exp(u.sigma.mul(effPath).negate())
    const refractedSky = dome.mul(pathTrans).mul(u.storm.mul(0.66).oneMinus())
    const reflected = mix(u.deepRefl, u.shallowRefl, u.shallowMix).mul(froth.mul(0.62).add(1.0))
    // Silvery cyan ring along wave crests right around the critical angle.
    const rimGlint = smoothstep(0.40, 0.68, cosTheta).mul(skyWindow.oneMinus())
      .mul(froth.add(0.45).saturate()).mul(0.32).mul(pathTrans)
    const below = mix(reflected.add(vec3(0.20, 0.72, 0.76).mul(rimGlint)), refractedSky, skyWindow)
      .mul(u.daylight.mul(0.95).add(0.05))
    const edgeFade = smoothstep(0.98, 0.42, localR)
    const belowFog = exp(u.sigma.z.mul(effPath).add(effPath.mul(u.fogDensity).pow2()).negate())
    const belowAlpha = edgeFade.mul(belowFog.mul(0.85).add(0.15)).mul(u.ceiling).mul(u.immersion)

    if (mode !== 'field') return vec4(below, belowAlpha)

    // Topside (Ocean Field when flying above y = surfaceY): Asteria oceanColour (AsteriaWater.js:233-262).
    const facing = normal.dot(view).clamp(0, 1)
    const reflDir = normal.mul(facing.mul(2)).sub(view)
    const spec = reflDir.dot(u.sunDir).clamp(0, 1)
    const elev = reflDir.dot(vec3(0, 1, 0)).clamp(0, 1)
    const horizon = mix(vec3(0.39, 0.60, 0.77), vec3(1.25, 0.80, 0.45), pow(spec.max(1e-4), 5)).mul(u.starTint)
    const skyRefl = mix(horizon, vec3(0.045, 0.21, 0.46).mul(u.starTint), elev.max(1e-4).sqrt())
    const f0 = 0.0204
    const fresnel = pow(facing.oneMinus().max(1e-4), 5).mul(1 - f0).add(f0)
    const blur = smoothstep(30, 320, path).mul(4).add(1)
    const glitter = pow(spec.max(1e-4), blur.reciprocal().mul(520)).mul(3.2).div(blur)
      .add(pow(spec.max(1e-4), 64).mul(0.22))
    const body = mix(vec3(0.005, 0.047, 0.088), vec3(0.032, 0.24, 0.23), u.shallowMix)
      .mul(normal.dot(u.sunDir).max(0).mul(0.6).add(0.55))
    const above = mix(body, skyRefl, fresnel).add(u.sunColor.mul(glitter)).mul(u.daylight.mul(0.95).add(0.05))
    // Semi-translucent looking steeply down so the sunken reef canopy remains visible from 300 m / 3 km.
    const aboveAlpha = mix(float(0.42), float(0.92), fresnel.mul(1.6).saturate()).mul(edgeFade).mul(u.ceiling)

    return frontFacing.select(vec4(above, aboveAlpha), vec4(below, belowAlpha))
  })()

  const ceilingMesh = new THREE.Mesh(ceilGeo, ceilMat)
  ceilingMesh.name = 'Underwater surface ceiling'
  ceilingMesh.renderOrder = 1
  ceilingMesh.frustumCulled = false
  ceilingMesh.visible = false
  scene.add(ceilingMesh)

  // ---- 4. Soft volumetric light shafts from above (AsteriaSky.js scatterWater / coastalShafts)
  // Two depth-tested BackSide shells centered on the camera: layer 0 veils in front of nearby plants,
  // layer 1 streams down behind them so silhouettes carve crepuscular rays cleanly.
  const shaftGeo = new THREE.SphereGeometry(1, 24, 16)
  const shaftMat = new THREE.MeshBasicNodeMaterial({
    side: THREE.BackSide,
    fog: false,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const layer = instanceIndex.toFloat()
  const vLayer = varying(layer)
  const vRay = varying(positionGeometry)
  shaftMat.positionNode = positionGeometry.mul(mix(u.shaftNear, u.shaftFar, layer))

  shaftMat.colorNode = Fn(() => {
    const d = vRay.normalize()
    const upward = d.y
    const facing = d.dot(u.refractedSun).clamp(0, 1)
    const slope = u.refractedSun.div(u.refractedSun.y.max(0.45))
    const entry = cameraPosition.add(slope.mul(u.camDepth))
    const stepRay = d.sub(slope.mul(upward))

    const start = vLayer.mul(u.shaftSplit)
    const ceilingHit = u.camDepth.div(upward.max(0.001))
    const end = u.shaftSplit.add(vLayer.mul(u.shaftSpan)).min(ceilingHit)
    const span = end.sub(start).max(0)

    const k = smoothstep(-0.45, 0.56, upward)
    const gain = k.mul(0.56).add(0.44).mul(facing.mul(facing).mul(0.35).add(0.65))
    const drift = vec2(0.014, -0.009).mul(clock)

    // 4 unrolled ray samples projecting back up to the moving wave plane (1 texture tap per step).
    let sum = float(0)
    for (let i = 0; i < 4; i++) {
      const f = (i + 0.5) / 4
      const s = start.add(span.mul(f))
      const p = entry.xz.add(stepRay.xz.mul(s))
      const sample = texture(map, p.mul(u.shaftFreq).add(drift))
      const swell = sample.x
      const foam = sample.z
      const wave = dot(p.mul(u.shaftFreq), vec2(5.2, 2.4)).add(swell.mul(4.5)).add(clock.mul(0.31))
      const fold = sin(wave.add(foam.mul(2.2))).add(sin(dot(p.mul(u.shaftFreq), vec2(-2.4, 3.3)).sub(clock.mul(0.24))).mul(0.54))
      const crest = exp(fold.mul(fold).mul(mix(float(-4.4), float(-2.2), vLayer)))
      const pockets = smoothstep(0.24, 0.80, swell.mul(0.68).add(foam.mul(0.32)))
      sum = sum.add(pockets.mul(crest.mul(0.76).add(0.24)))
    }

    const normSpan = span.div(mix(u.shaftSplit, u.shaftSpan, vLayer).max(1e-3)).clamp(0, 1)
    const beams = sum.mul(0.25).mul(normSpan).mul(gain).mul(mix(float(0.11), float(0.24), vLayer))
    const mist = vLayer.mul(k.mul(k).mul(0.085).add(pow(facing.max(1e-4), 5).mul(0.065)).add(0.01)).mul(normSpan)
    const halo = vLayer.oneMinus().mul(pow(facing.max(1e-4), 10).mul(0.09).add(pow(facing.max(1e-4), 64).mul(0.16)))
    const col = vec3(0.25, 0.94, 0.98).mul(beams.add(halo)).add(vec3(0.06, 0.80, 0.94).mul(mist)).mul(u.starTint)
    const strength = u.shafts.mul(u.immersion).mul(u.transmission).mul(u.daylight).mul(u.storm.mul(0.55).oneMinus())
    return vec4(col.mul(strength), 1)
  })()

  const shaftsMesh = new THREE.Mesh(shaftGeo, shaftMat)
  shaftsMesh.count = 2
  shaftsMesh.name = 'Underwater light shafts'
  shaftsMesh.renderOrder = 2
  shaftsMesh.frustumCulled = false
  shaftsMesh.visible = false
  scene.add(shaftsMesh)

  // ---- 5. Drifting suspended particles / plankton (AsteriaSky.js plankton)
  // World-wrapping volume around cameraPosition so camera motion reveals true 3D parallax.
  let s = seed >>> 0
  const rand = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  const pData = new Float32Array(particles * 4)
  for (let i = 0; i < pData.length; i++) pData[i] = rand()
  const phase = instancedArray(pData, 'vec4').toReadOnly().element(instanceIndex)

  const moteMat = new THREE.MeshBasicNodeMaterial({
    fog: false,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const span = phase.x.mul(1.15).add(0.35).mul(u.particleSpan)
  const drift = vec3(0.065, 0.022, -0.048).mul(clock).mul(phase.w.add(0.55)).mul(u.particleSpan.mul(0.08))
  const bob = sin(phase.z.mul(17).add(clock.mul(0.43))).mul(u.particleSpan.mul(0.015))
  const motion = drift.add(vec3(bob, bob.mul(0.73), 0))
  const localCentre = fract(phase.xyz.add(motion.sub(cameraPosition).div(span))).sub(0.5).mul(span)
  const worldY = localCentre.y.add(cameraPosition.y)
  const belowSurface = smoothstep(u.surfaceY, u.surfaceY.sub(u.particleSpan.mul(0.1)), worldY)
  const range = localCentre.length().div(span.max(1e-3))
  const camOffset = cameraWorldMatrix.mul(vec4(positionGeometry, 0)).xyz
  const pSize = phase.w.pow2().mul(0.75).add(0.28).mul(u.particleSize).mul(phase.x.mul(0.5).add(0.75))

  moteMat.positionNode = localCentre.add(camOffset.mul(pSize))
  moteMat.colorNode = varying(mix(vec3(0.32, 0.88, 1.0), vec3(0.71, 1.0, 0.81), phase.z).mul(u.starTint))
  const focus = varying(smoothstep(0.055, 0.16, range).mul(smoothstep(0.34, 0.49, range).oneMinus()).mul(belowSurface))
  // Shimmer frequency 0.95 rad/s ≈ 0.15 Hz (well below 1 Hz).
  const glint = varying(sin(clock.mul(0.95).add(phase.x.mul(19))).mul(0.24).add(0.62))
  const disc = exp(uv().sub(0.5).length().pow2().mul(-19))
  moteMat.opacityNode = disc.mul(focus).mul(glint).mul(u.particles).mul(u.immersion).mul(u.transmission.mul(0.55).add(0.28)).mul(u.daylight.mul(0.7).add(0.3))

  const motesMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), moteMat)
  motesMesh.count = particles
  motesMesh.name = 'Underwater suspended particles'
  motesMesh.renderOrder = 3
  motesMesh.frustumCulled = false
  motesMesh.visible = false
  scene.add(motesMesh)

  // ---- Runtime control & per-frame update
  let active = false
  const tmpSun = new THREE.Vector3(-0.36, 0.84, 0.41).normalize()

  function setActive(on) {
    active = !!on
    if (!active) {
      u.immersion.value = 0
      ceilingMesh.visible = false
      shaftsMesh.visible = false
      motesMesh.visible = false
    }
  }

  function setKnobs(next = {}) {
    Object.assign(cfg, next)
    u.depthAbsorb.value = cfg.depthAbsorb
    u.shafts.value = cfg.shafts
    u.surfaceCaustics.value = cfg.surfaceCaustics
    u.particles.value = cfg.particles
    u.ceiling.value = cfg.ceiling
    u.storm.value = cfg.storm
    const c = criticalCosine(cfg.ior)
    u.windowLow.value = c
    u.windowHigh.value = c + 0.0985
  }

  /**
   * Update uniforms and camera-centered volumes each frame.
   * Zero per-frame heap allocations.
   */
  function update({
    camera,
    sunDir = null,
    sunColor = null,
    starTint = null,
    size = 5,
    plantTop = 2.5,
    surfaceY = null,
    daylight = cfg.daylight,
    storm = cfg.storm,
  } = {}) {
    if (!active || !camera) return
    if (sunDir) tmpSun.copy(sunDir).normalize()
    u.sunDir.value.copy(tmpSun)
    const [rx, ry, rz] = refractSun([tmpSun.x, tmpSun.y, tmpSun.z], cfg.ior)
    u.refractedSun.value.set(rx, ry, rz)
    if (sunColor) u.sunColor.value.copy(sunColor)
    if (starTint) u.starTint.value.copy(starTint); else u.starTint.value.setRGB(1, 1, 1)

    const sTint = [u.starTint.value.r, u.starTint.value.g, u.starTint.value.b]
    u.daylight.value = daylight
    u.storm.value = storm

    if (mode === 'studio') {
      // Scale every optical distance to the plant's room size so a 0.3 m coral and a 15 m kelp read alike.
      const S = Math.max(0.25, size)
      const scale = 10 / S
      // Keep the surface ceiling gently above both the plant's crown and the camera (so Camera -> Above never clips it).
      const ceilY = surfaceY ?? Math.max(plantTop + S * 0.62, camera.position.y + S * 0.42)
      const camDepth = Math.max(0.25 * S, ceilY - camera.position.y)
      const effDepth = camDepth * scale

      u.immersion.value = 1
      u.surfaceY.value = ceilY
      u.camDepth.value = camDepth
      u.distanceScale.value = scale
      u.sigma.value.set(
        cfg.density * cfg.absorption[0],
        cfg.density * cfg.absorption[1],
        cfg.density * cfg.absorption[2],
      )
      u.fogDensity.value = cfg.fogDensity * 1.15
      u.centre.value.set(camera.position.x, camera.position.z)
      u.ceilingRadius.value = S * 14
      u.rippleScale.value = 1.6 / S
      u.waveAmp.value = S * 0.018
      u.shaftNear.value = S * 0.72
      u.shaftFar.value = S * 3.8
      u.shaftSplit.value = S * 1.15
      u.shaftSpan.value = S * 4.5
      u.shaftFreq.value = 0.24 / S
      u.causticScale.value = 1.6 / S
      u.causticNear.value = S * 0.5
      u.causticFar.value = S * 7.5
      u.particleSpan.value = S * 3.6
      u.particleSize.value = S * 0.011

      const { color, transmission, shallowWeight } = depthTint(effDepth, { ...cfg, daylight, starTint: sTint })
      u.fogColor.value.setRGB(color[0], color[1], color[2])
      u.transmission.value = transmission
      u.shallowMix.value = shallowWeight

      ceilingMesh.visible = cfg.ceiling > 0
      shaftsMesh.position.copy(camera.position)
      shaftsMesh.visible = cfg.shafts > 0 && daylight > 0.01 && transmission > 0.01
      motesMesh.position.copy(camera.position)
      motesMesh.visible = cfg.particles > 0
      return
    }

    // Field mode: real world metres, with smooth waterline crossing at `surfaceY`.
    const surfY = surfaceY ?? 60
    const submerged = surfY - camera.position.y
    const immersion = smooth(-0.35, 0.45, submerged)
    const camDepth = Math.max(0, submerged)

    u.immersion.value = immersion
    u.surfaceY.value = surfY
    u.camDepth.value = camDepth
    u.distanceScale.value = 1
    u.sigma.value.set(
      cfg.density * cfg.absorption[0],
      cfg.density * cfg.absorption[1],
      cfg.density * cfg.absorption[2],
    )
    u.fogDensity.value = cfg.fogDensity
    u.centre.value.set(camera.position.x, camera.position.z)
    u.ceilingRadius.value = Math.max(750, Math.abs(camera.position.y - surfY) * 4.5)
    u.rippleScale.value = 0.036
    u.waveAmp.value = 0.30
    u.shaftNear.value = 16
    u.shaftFar.value = 125
    u.shaftSplit.value = 26
    u.shaftSpan.value = 135
    u.shaftFreq.value = 0.0085
    u.causticScale.value = 0.065
    u.causticNear.value = 10
    u.causticFar.value = 135
    u.particleSpan.value = 38
    u.particleSize.value = 0.09

    const { color, transmission, shallowWeight } = depthTint(camDepth, { ...cfg, daylight, starTint: sTint })
    u.fogColor.value.setRGB(color[0], color[1], color[2])
    u.transmission.value = transmission
    u.shallowMix.value = shallowWeight

    ceilingMesh.visible = cfg.ceiling > 0
    shaftsMesh.position.copy(camera.position)
    shaftsMesh.visible = immersion > 0 && cfg.shafts > 0 && daylight > 0.01 && transmission > 0.01
    motesMesh.position.copy(camera.position)
    motesMesh.visible = immersion > 0 && cfg.particles > 0
  }

  function dispose() {
    for (const mesh of [ceilingMesh, shaftsMesh, motesMesh]) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }

  return {
    u,
    knobs: cfg,
    backgroundNode,
    fogNode,
    meshes: { ceiling: ceilingMesh, shafts: shaftsMesh, motes: motesMesh },
    setActive,
    setKnobs,
    update,
    dispose,
    get active() { return active },
    get immersion() { return u.immersion.value },
  }
}
