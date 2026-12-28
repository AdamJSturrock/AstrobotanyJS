// Impostors: a far plant drawn as one flat card, two triangles, that shows pictures of the plant taken from all round. The pictures
// are baked once per plant into an atlas: a square of views over the upper half of the sky (hemi-octahedral, so the square's edge is
// the horizon and its middle looks straight down). Each view keeps colour, which way the surface faces, how deep it lies, how rough
// it is and its own light, so the card is lit by the scene's lights like the plant, casts a shadow and still shines at night.
//
// Each pixel follows the eye's ray to the depth the picture recorded, in the three views nearest the eye, and blends them, so turning
// round a card neither pops nor slides. Written for WebGPURenderer in TSL, so it runs on both of its backends.
//
// The method is Ryan Brucks, "Octahedral Impostors" (shaderbits.com, 2018). ProcThreeTree's src/impostor.js and Onyro Tools'
// recipes/impostors.js (both MIT) were read for how others solve it; no code is taken from either.
import { copyMatrixOf } from './instance.js'
import { moving4, stirNode } from './stir.js'
import * as THREE from 'three/webgpu'
import { cameraFar, cameraNear, cameraPosition, cameraWorldMatrix, cross, Discard, float, Fn, interleavedGradientNoise, ivec2, mix, modelViewMatrix, modelWorldMatrixInverse, normalView, outputStruct, positionGeometry, positionView, positionWorld, property, screenCoordinate, sin, cos, texture, textureLoad, uniform, uv, varyingProperty, vec2, vec3, vec4, viewZToLogarithmicDepth, viewZToOrthographicDepth, viewZToPerspectiveDepth, viewZToReversedOrthographicDepth, viewZToReversedPerspectiveDepth } from 'three/tsl'
import { grow } from '../index.js' // the index, so the families are registered
import { CALM, knock, rootless, signal } from '../motion.js'
import { facts, toGeometry } from './plant.js'
import { clock, named as withGem, plantMaterial, world } from './material.js'
import { fourthIn } from '../dim/warp.js'

// ------------------------------------------------ the parts that need no graphics card

/** Baking options when none are given. views: along each side of the atlas, so 8 is 64 pictures. tile: pixels along each picture.
 *  supersample: samples along each pixel's side. blend: 3 blends the three nearest views, 1 takes the nearest (a third of the texture
 *  reads, but it pops as you turn). edges: 'dither' cuts the outline with a fine pattern and works in any order, 'blend' is
 *  smooth but its copies must be drawn far to near, so it suits lone plants, 'cut' is a hard, clean outline, for woods seen from afar. depth: true sorts every pixel by where the plant's surface
 *  really is, false uses the flat card (cheaper on phones, wrong where plants stand in one another). */
export const IMPOSTOR = { views: 8, tile: 96, supersample: 3, blend: 3, edges: 'dither', depth: true, detail: 0.5 }

/** Checked options, with what they cost: { ...options, size: atlas pixels a side, bytes: atlas memory with its smaller copies, scratch: bytes used only while baking }. */
export function impostorOptions(options = {}) {
  const o = { ...IMPOSTOR }; for (const k in IMPOSTOR) if (options[k] !== undefined) o[k] = options[k]
  const whole = (k, a, b) => { if (!Number.isInteger(o[k]) || o[k] < a || o[k] > b) throw new RangeError(`An impostor's ${k} is a whole number from ${a} to ${b}, not ${o[k]}.`) }
  whole('views', 3, 16); whole('tile', 32, 512); whole('supersample', 1, 4)
  if (o.tile % 16) throw new RangeError(`An impostor's tile is a multiple of 16, not ${o.tile}.`) // so its smaller copies never mix two views
  if (o.blend !== 1 && o.blend !== 3) throw new RangeError('An impostor blends 1 or 3 views.')
  if (!['dither', 'blend', 'cut'].includes(o.edges)) throw new RangeError("An impostor's edges are 'dither', 'blend' or 'cut'.")
  const size = o.views * o.tile; if (size * o.supersample > 8192) throw new RangeError(`These views need ${size * o.supersample} pixels in a row while baking; most graphics cards stop at 8192.`)
  return Object.assign(o, { size, bytes: Math.round(size * size * 4 * LAYERS * 4 / 3), scratch: size * o.tile * o.supersample ** 2 * 4 * (LAYERS + 1) })
}
const LAYERS = 3

/** Why a plant cannot be an impostor, in plain words, or null when it can. d: mesh data or a mesh's userData.plant. */
export function whyNotImpostor(d) {
  const genes = { ...CALM, ...d.genome?.genes, ...Object.fromEntries(['hover', 'roam', 'roll', 'spin', 'hyper'].filter(k => d[k] !== undefined).map(k => [k, d[k]])) }
  if (rootless(genes)) return 'it floats, wanders or spins, and a card stays where it is put'
  if (d.lenses?.length) return 'it carries a lens, which bends what is behind it'
  if (genes.hyper > 0 && !d.folds || d.fourth || d.body && fourthIn(d)) return 'it turns through the fourth dimension, so no picture of it stays true'
  return null
}

/** A direction from the plant, y up, to its place in the square of views, 0..1 each way. Below the horizon counts as the horizon. */
export function hemiEncode([x, y, z]) { const up = Math.max(0, y), s = Math.abs(x) + up + Math.abs(z); return s ? [((x + z) / s + 1) / 2, ((x - z) / s + 1) / 2] : [0.5, 0.5] }
/** And back: the direction a place in the square looks from. */
export function hemiDecode([u, v]) { const a = u * 2 - 1, b = v * 2 - 1, x = (a + b) / 2, z = (a - b) / 2, y = Math.max(0, 1 - Math.abs(x) - Math.abs(z)), l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }
/** The directions a view's picture is laid out along: right is level, up leans with the view. Straight down, right is x. */
export function viewFrame([x, y, z]) { const l = Math.hypot(x, z), r = Math.abs(y) > 0.99999 ? [1, 0, 0] : [z / l, 0, -x / l]; return { right: r, up: [y * r[2] - z * r[1], z * r[0] - x * r[2], x * r[1] - y * r[0]] } }
/** The three views nearest a direction and how much each counts: [{ view: [column, row], weight }]. The weights add to 1. */
export function nearestViews(direction, views) {
  const g = hemiEncode(direction).map(v => v * (views - 1)), f = g.map(v => Math.min(views - 2, Math.floor(v))), [x, y] = [g[0] - f[0], g[1] - f[1]], far = x + y > 1
  return [[far ? [1, 1] : [0, 0], Math.abs(1 - x - y)], [[1, 0], far ? 1 - y : x], [[0, 1], far ? 1 - x : y]].map(([[i, j], weight]) => ({ view: [f[0] + i, f[1] + j], weight }))
}
/** Half the width and height of the picture that just holds an upright drum r wide and h tall (halves), seen from `y` = the sine of the height it is seen from. */
export const drumSize = (r, h, y) => [r, h * Math.sqrt(Math.max(0, 1 - y * y)) + r * Math.abs(y)]

// Roots this far under the ground (a share of the height) are left out: nobody sees them and they would waste the picture.
const SOLE = 0.03, PAD = 2, PULSES = 24
/** What the card must know about a plant besides its pictures, from its mesh data: the drum round it, and averages over its surface. */
export function measure(d) {
  const P = d.position, n = d.count, H = d.height, under = -H * SOLE, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], area = new Float32Array(n), I = d.index
  for (let i = 0; i < n; i++) if (P[i * 3 + 1] >= under) for (let a = 0; a < 3; a++) { const v = P[i * 3 + a]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v }
  const c = lo.map((v, a) => (v + hi[a]) / 2); let r = 0; for (let i = 0; i < n; i++) if (P[i * 3 + 1] >= under) r = Math.max(r, Math.hypot(P[i * 3] - c[0], P[i * 3 + 2] - c[2]))
  for (let t = 0; t < I.length; t += 3) {
    const [A, B, C] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map(e => P[B + e] - P[A + e]), v = [0, 1, 2].map(e => P[C + e] - P[A + e])
    const s = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); area[A / 3] += s; area[B / 3] += s; area[C / 3] += s
  }
  // Light travels along a plant. A card cannot follow each wave, so it shines at the plant's average over time; the heartbeat it keeps.
  const who = { ...CALM, ...d.genome.genes, throb: 0 }, every = Math.max(1, Math.floor(n / 4000)); let all = 0, soft = 0, pearl = 0, lit = 0, beat = 0, sway = 0, phase = 0
  for (let i = 0; i < n; i += every) {
    const s = area[i], g = d.glow[i * 4 + 3] / 255 * s, flex = d.bind[i * 4] / 65535; all += s; soft += d.skin[i * 4] / 255 * s; pearl += d.skin[i * 4 + 2] / 255 * s; sway += flex * flex * s; phase += d.bind[i * 4 + 1] / 65535 * flex * flex * s
    if (g > 0) { let k = 0; for (let j = 0; j < PULSES; j++) k += signal(flex, d.skin[i * 4 + 3] / 255, d.bind[i * 4 + 3] / 65535, j * 1.37, who); lit += g; beat += g * k / PULSES }
  }
  const over = (x, y, none) => y > 0 ? x / y : none
  return { centre: c, r: Math.max(r, H * 0.02) * 1.02, h: Math.max((hi[1] - lo[1]) / 2, H * 0.02) * 1.02, height: H, soft: over(soft, all, 0), pearl: over(pearl, all, 0), beat: over(beat, lit, 1), phase: over(phase, sway, 0) }
}

// ------------------------------------------------ baking

// Light is kept as the square root of a share of this, so dim glows keep their steps and bright veins still fit.
const BRIGHT = 4
const shot = { centre: uniform(new THREE.Vector3()), deep: uniform(1), away: uniform(1), sole: uniform(0) }
let cameras = null
/** The plant's own materials, made to write what a card needs instead of a lit colour. One set for every bake. */
const cameraMaterials = () => cameras ??= ['solid', 'thin', 'glass'].map(kind => {
  const m = plantMaterial(kind), glass = kind === 'glass', { colorNode, emissiveNode, roughnessNode, aoNode, opacityNode } = m
  m.transparent = false; m.depthWrite = true; m.blending = THREE.NoBlending; m.fog = false
  const seen = Fn(() => {
    Discard(positionGeometry.y.lessThan(shot.sole))
    // Clear glass lets a share of the samples through, a different share pattern for each layer: averaged, it is see-through again.
    if (glass) Discard(interleavedGradientNoise(screenCoordinate.xy.add(positionView.z.mul(977).fract().mul(61).floor())).greaterThan(opacityNode))
    return vec4(vec4(colorNode).xyz.max(0).sqrt(), 1)
  })()
  const n = normalView, level = n.xy.div(n.z.lessThan(0).select(n.xy.length().max(1e-4), 1)) // a face turned just past the edge counts as the edge
  m.fragmentNode = outputStruct(seen, vec4(level.mul(0.5).add(0.5), positionView.z.add(shot.away).div(shot.deep).mul(0.5).add(0.5), aoNode), vec4(vec3(emissiveNode).max(0).div(BRIGHT).min(1).sqrt(), roughnessNode))
  return m
})

const atlasTarget = (w, h, depthBuffer, filter, mips) => {
  const t = new THREE.RenderTarget(w, h, { count: LAYERS, depthBuffer, type: THREE.UnsignedByteType, magFilter: filter, minFilter: mips ? THREE.LinearMipmapLinearFilter : filter, generateMipmaps: mips })
  ;['ink', 'face', 'glow'].forEach((name, i) => { t.textures[i].name = name; t.textures[i].mipmapsAutoUpdate = !mips; t.textures[i].anisotropy = 1 }); return t
}

/** Averages each block of samples into one pixel. Everything is stored times its cover, so edges blend without a dark or bright halo. */
function resolver(scratch, W, T, S) {
  const m = new THREE.NodeMaterial(), ink = property('vec4', 'sumInk'), face = property('vec4', 'sumFace'), light = property('vec4', 'sumGlow'), cover = property('float', 'sumCover')
  m.depthTest = m.depthWrite = false; m.blending = THREE.NoBlending; m.fog = false
  const gather = Fn(() => {
    ink.assign(vec4(0)); face.assign(vec4(0)); light.assign(vec4(0)); cover.assign(0); const at = ivec2(uv().mul(vec2(W, T)).floor()).mul(S).toVar()
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const [a, b, c] = scratch.textures.map(t => textureLoad(t, at.add(ivec2(i, j))).toVar()), on = a.w.greaterThan(0.5).select(1, 0).toVar()
      ink.addAssign(vec4(a.xyz.mul(a.xyz), 1).mul(on)); face.addAssign(b.mul(on)); light.addAssign(vec4(c.xyz.mul(c.xyz), c.w).mul(on)); cover.addAssign(on)
    }
    const n = cover.max(1), k = cover.div(S * S); return vec4(ink.xyz.div(n).sqrt().mul(k), k)
  })()
  m.fragmentNode = outputStruct(gather, face.div(S * S), vec4(light.xyz.div(cover.max(1)).sqrt().mul(cover.div(S * S)), light.w.div(S * S)))
  return m
}

/**
 * bakeImpostor(renderer, plant, options) -> impostor, the pictures a card needs. plant: mesh data from grow(), a mesh from
 * createPlant, or a genome. options: see IMPOSTOR. The renderer must be ready (await renderer.init()) and not in the middle of a frame.
 * The plant is taken grown, at rest and in the season it is now: bake again after setSeason. Floating, spinning, lens and
 * four-dimensional plants throw, with the reason; ask whyNotImpostor first if any plant may come.
 *
 * impostor: { views, tile, size, bytes, ms, textures, material, geometry, plant, dispose() }.
 */
export function bakeImpostor(renderer, plant, options = {}) {
  const o = impostorOptions(options), isMesh = !!plant.isMesh, own = isMesh ? plant.userData.plant : null
  if (isMesh && !own) throw new Error('An impostor is baked from a plant: a genome, mesh data from grow(), or a mesh from createPlant.')
  const d = isMesh ? dataOf(plant) : plant.position ? plant : grow(plant, { detail: o.detail }), why = whyNotImpostor(isMesh ? { ...own, lenses: plant.children.length ? [1] : null } : d), named = d.genome.name?.common ?? 'This plant'
  if (why) throw new Error(`${named} cannot be an impostor: ${why}.`)
  if (!renderer.initialized) throw new Error('Wait for renderer.init() before baking an impostor.')
  const began = performance.now(), { views: N, tile: T, supersample: S, size } = o, k = measure(d), geometry = isMesh ? plant.geometry : toGeometry(d)
  // The parts of its life that would freeze half way are held still.
  const body = new THREE.Mesh(geometry, withGem(cameraMaterials())); body.frustumCulled = false
  body.userData.plant = { ...(own ?? facts(d)), age: 1, breath: 0, beat: 0, throb: 0, restless: 0, wave: 0, fall: 0, posed: true }
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(), deep = Math.hypot(k.r, k.h), away = deep * 2, inner = T / (T - PAD * 2); scene.add(body)
  const scratch = atlasTarget(size * S, T * S, true, THREE.NearestFilter, false), target = atlasTarget(size, size, false, THREE.LinearFilter, true)
  const quad = new THREE.QuadMesh(resolver(scratch, size, T, S)), c = new THREE.Vector3(...k.centre)
  shot.centre.value.copy(c); shot.deep.value = deep; shot.away.value = away; shot.sole.value = -k.height * SOLE
  // Everything the plant's material reads from the world, set for a portrait and put back after.
  const was = { target: renderer.getRenderTarget(), mrt: renderer.getMRT(), auto: renderer.autoClear, clear: renderer.getClearColor(new THREE.Color()), alpha: renderer.getClearAlpha(), rate: clock.rate, sun: world.sun.value.clone(), touch: world.touch.value.w }
  const held = { strength: 0, pulse: 0, glow: 1, view: 0, age: 1 }, kept = Object.fromEntries(Object.keys(held).map(q => [q, world[q].value]))
  try {
    for (const q in held) world[q].value = held[q]
    clock.rate = 0; world.touch.value.w = 0; world.sun.value.set(0, -1, 0) // frost glints are left to the card's own shine
    renderer.setMRT(null); renderer.setClearColor(0x000000, 0)
    for (let row = 0; row < N; row++) {
      renderer.setRenderTarget(scratch)
      for (let col = 0; col < N; col++) {
        const D = hemiDecode([col / (N - 1), row / (N - 1)]), f = viewFrame(D), [w, h] = drumSize(k.r, k.h, D[1]).map(v => v * inner)
        Object.assign(camera, { left: -w, right: w, top: h, bottom: -h, near: away - deep * 1.05, far: away + deep * 1.05 }); camera.updateProjectionMatrix()
        camera.up.set(...f.up); camera.position.set(...D).multiplyScalar(away).add(c); camera.lookAt(c); camera.updateMatrixWorld()
        scratch.viewport.set(col * T * S, 0, T * S, T * S); renderer.autoClear = !col; renderer.render(scene, camera) // the first picture clears the row
      }
      // The smaller copies are made once, with the last row.
      if (row === N - 1) for (const t of target.textures) t.mipmapsAutoUpdate = true
      renderer.setRenderTarget(target); target.viewport.set(0, row * T, size, T); renderer.autoClear = !row; quad.render(renderer)
    }
  } catch (e) { target.dispose(); throw e } finally {
    for (const q in kept) world[q].value = kept[q]
    clock.rate = was.rate; world.sun.value.copy(was.sun); world.touch.value.w = was.touch
    renderer.setRenderTarget(was.target); renderer.setMRT(was.mrt); renderer.autoClear = was.auto; renderer.setClearColor(was.clear, was.alpha)
    scratch.dispose(); quad.material.dispose(); if (!isMesh) geometry.dispose()
  }
  const card = new THREE.PlaneGeometry(2, 2); card.boundingSphere = new THREE.Sphere(c.clone(), deep * 1.1); card.boundingBox = new THREE.Box3(new THREE.Vector3(c.x - k.r, c.y - k.h, c.z - k.r), new THREE.Vector3(c.x + k.r, c.y + k.h, c.z + k.r))
  const impostor = { ...o, ...k, deep, target, textures: target.textures, geometry: card, plant: own ?? facts(d), name: named, material: null, ms: 0, dispose() { target.dispose(); card.dispose(); impostor.material.dispose() } }
  impostor.material = impostorMaterial(impostor); impostor.ms = performance.now() - began; return impostor
}

/** Enough mesh data to measure a plant that is already a mesh. */
function dataOf(mesh) {
  const g = mesh.geometry, a = g.attributes, n = a.position.count, q = mesh.userData.plant, full = (at, Type, top) => { const o = new Type(n * 4); for (let i = 0; i < n; i++) for (let c = 0; c < 4; c++) o[i * 4 + c] = Math.round(at.getComponent(i, c) * top); return o }
  return { count: n, position: a.position.array, index: g.index.array, bind: a.bind.array, glow: full(a.glow, Uint8Array, 255), skin: full(a.skin, Uint8Array, 255), height: q.height, genome: q.genome }
}

// ------------------------------------------------ drawing

// STEPS: looks at the depth before a picture's colour is read. DOUBT: how fast a picture loses its say as its depth disagrees, per
// share of the plant's size. AGREE: the share of the pictures that must see the plant in a pixel, from none of it drawn to all.
// Found by scoring cards against their plants from eight sides (tree, flower, mushroom, coral, glass and glowing).
const STEPS = 2, DOUBT = 20, AGREE = [0.2, 0.55]

const nodeEncode = d => { const s = d.x.abs().add(d.y).add(d.z.abs()), x = d.x.div(s), z = d.z.div(s); return vec2(x.add(z), x.sub(z)).mul(0.5).add(0.5) }
const nodeDecode = g => { const a = g.mul(2).sub(1), x = a.x.add(a.y).mul(0.5), z = a.x.sub(a.y).mul(0.5); return vec3(x, float(1).sub(x.abs()).sub(z.abs()).max(0), z).normalize() }
const nodeRight = d => d.y.abs().greaterThan(0.99999).select(vec3(1, 0, 0), vec3(d.z, 0, d.x.negate()).div(d.xz.length().max(1e-5)))

/** Reads its pictures before anything else asks for them: depth first, then the cut and the colour. */
class ImpostorMaterial extends THREE.MeshSSSNodeMaterial {
  static get type() { return 'ImpostorMaterial' }
  look(builder) { if (builder.impostorSeen !== this) { builder.impostorSeen = this; this.seen.assign(this.sample()) } } // three drops a call whose result nobody takes
  setupDepth(builder) { this.look(builder); super.setupDepth(builder) }
  setupDiffuseColor(builder) { this.look(builder); super.setupDiffuseColor(builder) }
}

/**
 * impostorMaterial(impostor, copy) -> the card's material. bakeImpostor makes one, which lone cards and fields share. copy: { matrix }
 * as a node, for cards placed by something else (plantField).
 */
export function impostorMaterial(k, copy = null) {
  const m = new ImpostorMaterial({ side: THREE.DoubleSide, transparent: k.edges === 'blend' }), { views: N, tile: T, size } = k, [atlasInk, atlasFace, atlasGlow] = k.textures
  const centre = uniform(new THREE.Vector3(...k.centre)), drum = vec2(k.r, k.h), fade = uniform(1).onObjectUpdate(({ object, camera }) => object?.parent?.cardShown?.(camera) ?? 1) // a PlantLOD brings its card in bit by bit
  const water = mix(world.medium, k.plant.water ?? 0, world.medium.lessThan(0).select(1, 0))

  // Handed from the card's corners to its pixels, all in the plant's own space about its middle, so turned, stretched and leaning
  // copies need no special care: the eye (w 1) or, for a camera without perspective, the way to it (w 0); the corner; how the
  // plant's space turns into the camera's (for surfaces) and how far from the camera a point is.
  const P = varyingProperty('vec3', 'vCard'), E = varyingProperty('vec4', 'vEye'), [A, B, C] = ['vTurnX', 'vTurnY', 'vTurnZ'].map(n => varyingProperty('vec3', n)), far = varyingProperty('vec4', 'vFar')

  const own4 = moving4(k.plant)
  /** The card's corner. */
  m.positionNode = Fn((_, builder) => {
    const M = copy ? copy.matrix.toVar() : copyMatrixOf(builder, { few: false }), into = v => { if (!M) return v; const a = M.element(0).xyz, b = M.element(1).xyz, c = M.element(2).xyz, x = cross(b, c); return vec3(x.dot(v), cross(c, a).dot(v), cross(a, b).dot(v)).div(a.dot(x)) }
    const flat = builder.camera.isOrthographicCamera, world4 = flat ? vec4(cameraWorldMatrix.element(2).xyz, 0) : vec4(cameraPosition, 1), near = modelWorldMatrixInverse.mul(world4).xyz
    const eye = (flat ? into(near) : into(M ? near.sub(M.element(3).xyz) : near).sub(centre)).toVar(), away = eye.length().max(1e-6).toVar(), f = eye.div(away).toVar(), right = nodeRight(f).toVar(), up = cross(f, right)
    const tall = drum.y.mul(f.y.mul(f.y).oneMinus().max(0).sqrt()).add(drum.x.mul(f.y.abs())), grown = flat ? 1.02 : float(1).div(float(1).sub(float(k.deep).div(away.max(k.deep * 1.25)))).mul(1.02)
    const p = right.mul(positionGeometry.x.mul(drum.x)).add(up.mul(positionGeometry.y.mul(tall))).mul(grown).toVar()
    P.assign(p); E.assign(vec4(flat ? f : eye, flat ? 0 : 1))
    const V = M ? modelViewMatrix.mul(M) : modelViewMatrix, a = V.element(0).xyz, b = V.element(1).xyz, c = V.element(2).xyz, side = a.dot(cross(b, c)).sign()
    A.assign(cross(b, c).mul(side)); B.assign(cross(c, a).mul(side)); C.assign(cross(a, b).mul(side)); far.assign(vec4(a.z, b.z, c.z, V.element(3).z.add(vec3(a.z, b.z, c.z).dot(centre))))
    // The wind: the law of sway() in src/motion.js for a stem, on the card as a whole. The foot stays put.
    const y = p.y.add(centre.y).div(k.height).clamp(0, 1), stem = y.mul(y).mul(k.height).mul(mix(0.022, 0.055, water)).mul(world.strength), t = world.time, ph = k.phase * 2, dx = cos(world.direction), dz = sin(world.direction)
    const sea = sin(t.mul(1.15).add(ph)).mul(0.75).add(sin(t.mul(0.47).add(ph * 2)).mul(0.35)), air = sin(t.mul(1.5).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).add(ph * 3)).mul(0.16))
    const lean = mix(air, sea, water).mul(stem), aside = sin(t.mul(0.9).add(k.phase * 6.283)).mul(stem).mul(0.35)
    const o = p.add(centre), q = o.add(vec3(dx.mul(lean).sub(dz.mul(aside)), 0, dz.mul(lean).add(dx.mul(aside)))).toVar()
    stirNode(own4, { at: q, rest: o, height: k.height, much: 1, now: copy?.phase ? t.add(copy.phase) : t, card: true })
    return M ? M.mul(vec4(q, 1)).xyz : q
  })()
  m.shadowSide = THREE.DoubleSide

  // ---- pixels
  const top = Math.max(0, Math.log2(T) - 3), inner = T / (T - PAD * 2)
  /** Where in view g's picture the eye's ray meets that picture's plane, moved `deep` towards the view: 0..1 across the tile. */
  const viewOf = g => { const d = nodeDecode(g.div(N - 1)).toVar(), right = nodeRight(d).toVar(), up = cross(d, right).toVar(), half = vec2(drum.x, drum.y.mul(d.y.mul(d.y).oneMinus().max(0).sqrt()).add(drum.x.mul(d.y))).mul(inner).toVar(); return { g, d, right, up, half } }
  const ray = () => E.xyz.sub(P.mul(E.w)).negate() // from the eye into the picture
  const meet = (v, w, deep) => { const t = deep.sub(P.dot(v.d)).div(w.dot(v.d).min(-1e-4)), h = P.add(w.mul(t)); return { t, at: vec2(h.dot(v.right), h.dot(v.up).negate()).div(v.half).mul(0.5).add(0.5) } }
  const read = (atlas, v, at, level, half) => texture(atlas, v.g.add(at.clamp(half, half.oneMinus())).div(N)).level(level)
  const gridOf = () => nodeEncode(vec3(E.x, E.y.max(0), E.z).normalize()).mul(N - 1)

  const ink = property('vec4', 'cardInk'), face = property('vec3', 'cardFace'), light = property('vec3', 'cardLight'), rest = property('vec2', 'cardRest'), viewZ = property('float', 'cardFar')
  /** How deep picture v is at a place. Where it is empty: `none`. */
  const deepAt = (v, at, level, half, none) => { const a = read(atlasInk, v, at, level, half).w.toVar(), z = read(atlasFace, v, at, level, half).z.div(a.max(1 / 255)).mul(2).sub(1).mul(k.deep); return a.greaterThan(0.05).select(z, none).toVar() }
  /** Follow the ray to the surface: guess the middle plane, look how deep the picture is there, and again from that depth. A ray that
   *  finds nothing on the middle plane tries nearer the eye, where the caps and crowns it misses mostly are. */
  const land = (v, w, level, half) => { let hit = meet(v, w, float(0)), z; for (let i = 0; i < STEPS; i++) { z = deepAt(v, hit.at.toVar(), level, half, i < STEPS - 1 ? k.deep * 0.45 : 0); hit = meet(v, w, z) } return { z, t: hit.t.toVar(), at: hit.at.toVar() } }
  /** The pictures to look at and how much each counts: the corners of the triangle of views round the eye, as nearestViews has it. */
  const picksOf = () => {
    const g = gridOf().toVar(); if (k.blend === 1) return [[g.add(0.5).floor().clamp(0, N - 1), float(1)]]
    const f = g.floor().clamp(0, N - 2).toVar(), q = g.sub(f).toVar(), past = q.x.add(q.y).greaterThan(1)
    return [[f.add(past.select(vec2(1), vec2(0))), q.x.add(q.y).oneMinus().abs()], [f.add(vec2(1, 0)), past.select(q.y.oneMinus(), q.x)], [f.add(vec2(0, 1)), past.select(q.x.oneMinus(), q.y)]]
  }
  /** A picture that is not as deep where the ray landed as the ray took it to be saw something else in the way: it hardly counts. */
  const belief = (a, deep, z) => { const off = deep.div(a.max(1 / 255)).mul(2).sub(1).sub(z.div(k.deep)).mul(DOUBT); return a.greaterThan(0.05).select(float(1).div(off.mul(off).add(1)), 1) }
  m.sample = Fn(() => {
    const w = ray().toVar()
    const sum = vec4(0).toVar(), square = float(0).toVar(), trust = float(0).toVar(), reach = float(0).toVar(); face.assign(vec3(0)); light.assign(vec3(0)); rest.assign(vec2(0))
    // How small the picture is on screen decides which of its smaller copies is read: from the card itself, so it is even all over.
    const px = P.dFdx().length().max(P.dFdy().length()).div(k.r * 2 * inner).mul(T), level = px.max(1e-6).log2().clamp(0, top).toVar(), half = level.exp2().mul(0.5 / T).toVar()
    for (const [pick, weight] of picksOf()) {
      const v = viewOf(pick.toVar()), { t, at, z } = land(v, w, level, half), inside = at.x.min(at.y).greaterThan(0).and(at.x.max(at.y).lessThan(1)).select(1, 0)
      const a = read(atlasInk, v, at, level, half).toVar(), b = read(atlasFace, v, at, level, half).toVar(), c = read(atlasGlow, v, at, level, half), cover = a.w.max(1 / 255), n = b.xy.div(cover).mul(2).sub(1).toVar()
      const s = weight.mul(belief(a.w, b.z, z)).toVar(); trust.addAssign(s); s.mulAssign(inside)
      sum.addAssign(a.mul(s)); square.addAssign(a.w.mul(a.w).mul(s)); light.addAssign(c.xyz.mul(s)); rest.addAssign(vec2(b.w, c.w).mul(s)); reach.addAssign(t.mul(a.w).mul(s))
      face.addAssign(v.right.mul(n.x).add(v.up.mul(n.y)).add(v.d.mul(n.dot(n).oneMinus().max(0).sqrt())).mul(a.w).mul(s))
    }
    const all = sum.w.max(1e-3).toVar(); light.divAssign(all); rest.divAssign(all); trust.assign(trust.max(1e-3))
    viewZ.assign(far.xyz.dot(P.add(w.mul(reach.div(all)))).add(far.w).add(fade.lessThan(1).select(k.deep * 0.04, 0))) // while it fades in, just in front of the mesh
    // How see-through the plant is there, and how many of the pictures agree that it is there at all, are two things. Glass keeps
    // the first; the second is cut sharp, or solid parts would be speckled.
    const clear = square.div(all).toVar(), agree = all.div(trust).div(clear.max(1 / 255)); return vec4(sum.xyz.div(all), (k.edges === 'cut' ? clear.mul(2).min(1) : clear).mul(agree.smoothstep(...AGREE))) // a hard outline takes glass for nearly solid, or it would be all dots
  }); m.seen = ink

  // Colour as the plant's: Clay and the light-only views too, so the Studio's ways of looking hold far away.
  const is = v => world.view.equal(v), base = ink.xyz.mul(ink.xyz), cover = ink.w.mul(fade)
  m.colorNode = vec4(is(1).select(vec3(0.42), is(2).or(is(3)).select(vec3(0), base)), 1)
  m.normalNode = A.mul(face.x).add(B.mul(face.y)).add(C.mul(face.z)).normalize()
  m.aoNode = rest.x; m.roughnessNode = rest.y.clamp(0.06, 1); m.metalnessNode = float(k.pearl * 0.55)
  // Light through soft tissue, as plantMaterial has it, with the plant's average softness.
  m.thicknessColorNode = base.mul(k.soft * 1.25).mul(is(0).select(1, 0)); m.thicknessDistortionNode = float(0.35); m.thicknessAmbientNode = float(k.soft * 0.07); m.thicknessAttenuationNode = float(1); m.thicknessPowerNode = float(2.4); m.thicknessScaleNode = float(1.3)
  // Its own light, steady at its average over time; a throbbing plant still beats.
  const beatOf = uniform(1).onRenderUpdate(() => { const g = { ...CALM, ...k.plant.genome.genes }, p = world.pulse.value; return 1 + (k.beat * (1 - g.throb * 0.6 + g.throb * 1.6 * knock(clock.t * g.tempo)) - 1) * p })
  m.emissiveNode = light.mul(light).mul(BRIGHT).mul(beatOf).mul(world.glow).mul(is(1).or(is(3)).select(0, 1))

  // 'cut' is a hard outline, softened over one pixel where the picture has several samples to a pixel.
  if (k.edges === 'blend') { m.opacityNode = cover; m.maskNode = cover.greaterThan(0.02) } else if (k.edges === 'cut') { m.maskNode = cover.greaterThan(0.24); m.alphaToCoverage = true; m.opacityNode = cover.sub(0.3).div(cover.fwidth().max(0.08)).add(0.5).clamp(0, 1) } else m.maskNode = cover.greaterThan(interleavedGradientNoise(screenCoordinate.xy).clamp(0.02, 0.98))
  // A shadow is cut from the pictures nearest the light, as deep as the plant's surface: so it starts at the foot, and the plant's far
  // side lies in its own shade. Set a little back, as a picture's depth is coarser than the shadow map.
  const shade = Fn(() => {
    const w = ray().toVar(), half = vec2(0.5 / T), sum = float(0).toVar(), trust = float(0).toVar(), reach = float(0).toVar()
    for (const [pick, weight] of picksOf()) { const v = viewOf(pick.toVar()), { t, at, z } = land(v, w, 0, half), a = read(atlasInk, v, at, 0, half).w.toVar(), s = weight.mul(belief(a, read(atlasFace, v, at, 0, half).z, z)).toVar(); trust.addAssign(s); sum.addAssign(a.mul(s)); reach.addAssign(t.mul(a).mul(s)) }
    return vec2(sum.div(trust.max(1e-3)), far.xyz.dot(P.add(w.mul(reach.div(sum.max(1e-3))))).add(far.w).sub(k.deep * 0.08))
  })
  if (k.depth) m.depthNode = Fn((_, builder) => {
    const { renderer, camera } = builder, flat = camera.isOrthographicCamera, back = renderer.reversedDepthBuffer
    return (flat ? back ? viewZToReversedOrthographicDepth : viewZToOrthographicDepth : renderer.logarithmicDepthBuffer ? viewZToLogarithmicDepth : back ? viewZToReversedPerspectiveDepth : viewZToPerspectiveDepth)(builder.material === m ? viewZ : shade().y, cameraNear, cameraFar)
  })()
  m.maskShadowNode = shade().x.greaterThan(0.35)
  // Shadows fall on the surface the picture shows, not on the card: the pixel's point slid along the eye's ray to that depth.
  m.receivedShadowPositionNode = Fn(({ camera }) => camera.isOrthographicCamera ? positionWorld.add(cameraWorldMatrix.element(2).xyz.mul(viewZ.sub(positionView.z))) : cameraPosition.add(positionWorld.sub(cameraPosition).mul(viewZ.div(positionView.z))))()
  return m
}

/** One card, as a mesh. It shares the impostor's material, moves with the wind by itself and lies where the plant's foot would. */
export function createImpostor(impostor) {
  const m = new THREE.Mesh(impostor.geometry, impostor.material); m.castShadow = m.receiveShadow = true; m.name = `${impostor.name} card`; return m
}
/** Many cards in one draw call. matrices: array of THREE.Matrix4, the same ones createField takes. */
export function createImpostorField(impostor, matrices) {
  const m = new THREE.InstancedMesh(impostor.geometry, impostor.material, matrices.length); matrices.forEach((x, i) => m.setMatrixAt(i, x))
  m.castShadow = m.receiveShadow = true; m.name = `${impostor.name} cards`; m.computeBoundingSphere(); return m
}
