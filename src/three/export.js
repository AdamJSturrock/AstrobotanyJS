// Plants for other programs: GLB / glTF (morph-target loops, skeletal rigs, or static, with optional UV-baked PBR maps),
// FBX 7.4 (with skeleton), OBJ + MTL + PBR ZIP, USDZ (AR), PLY, STL, multi-LOD bundles, and engine-ready ZIP kits
// for Blender, Godot, Unity, Unreal Engine and Three.js.
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { cardPlant, grow, lighten as fewer, whyNotCards } from '../index.js'
import { stoneInk } from '../gem.js' // the index, so the families are registered
import '../holo/carry.js'
import { CALM, pose } from '../motion.js'
import { loopFourth } from '../dim/warp.js'
import { cargo, shaped } from '../pipeline/carry.js'
import { bakeActs, bakePBR, bakeRigAnimation, buildColliders, buildFBX, buildRig, buildZip, encodePNG, engineFiles, kitColliders, kitManifest, unwrapUVs, weightsOf } from '../pipeline/index.js'
import { asked, withFeatures } from '../features.js'

// Node has Blob but no FileReader or requestAnimationFrame, which Three's exporters use.
const base64 = r => typeof Buffer === 'function' ? Buffer.from(r).toString('base64') : btoa(Array.from(new Uint8Array(r), c => String.fromCharCode(c)).join(''))
globalThis.FileReader ??= class { readAsArrayBuffer(b) { this.read(b, r => r) } readAsDataURL(b) { this.read(b, r => `data:${b.type || 'application/octet-stream'};base64,${base64(r)}`) } read(b, f) { b.arrayBuffer().then(r => { this.result = f(r); this.onload?.({ target: this }); this.onloadend?.({ target: this }) }) } }
globalThis.requestAnimationFrame ??= f => setTimeout(f, 0)

const TAU = Math.PI * 2, smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
const safeStem = (d, fallback = 'plant') => String(d?.genome?.name?.latin || d?.genome?.name?.common || fallback).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback

/** The plant's rhythms bent to repeat every L seconds: travelling waves pass a whole number of times, a spinner turns whole turns.
 *  Heartbeats already fit, because L is a whole number of beats. Tumbling is left to the engine, which moves the plant about. */
function fit(genes, L) {
  const g = { ...genes }, whole = (rate, k = 1) => (Math.round(rate * L * k) || Math.sign(rate) || 1) / L / k
  if (g.breath) g.signal = whole(g.signal ?? CALM.signal); else if (g.wave) g.signal = whole(g.signal ?? CALM.signal, 0.8)
  if (g.spin) g.spin = whole(g.spin * 2.4 / TAU) * TAU / 2.4
  if (g.roll) g.roll = 0
  return g
}
/** A few hundred vertices of a plant, enough to judge how well a loop closes. */
function sample(d, n = 256) {
  const N = Math.min(n, d.count), at = Array.from({ length: N }, (_, k) => Math.floor(k * d.count / N))
  const take = (A, w) => { if (!A) return A; const o = new A.constructor(N * w); at.forEach((i, k) => { for (let c = 0; c < w; c++) o[k * w + c] = A[i * w + c] }); return o }
  return { ...d, count: N, position: take(d.position, 3), bind: take(d.bind, 4), skin: take(d.skin, 4), root: take(d.root, 4), ride: take(d.ride, 4), rise: take(d.rise, 4) }
}
const fade = 0.3 // share of the loop spent blending its end into its start
/** How the loop should run: its length, rhythms and frame count. most: the most frames the file can afford. */
function plan(d, { seconds = 6, frames, most = 48, env, season = 1, age = 1 }) {
  const who = { ...CALM, ...d.genome.genes }, state = { env, season, age, follow: true }, beats = (who.beat > 0 || who.throb > 0) && who.tempo * seconds * 2 >= 1
  const rate = Math.max(4, beats ? who.tempo * 10 : 0), cap = Math.min(48, most)
  const whole = [...new Set(Array.from({ length: 12 }, (_, i) => Math.max(1, Math.round(seconds * who.tempo) - 5 + i)))].map(k => k / who.tempo), fits = whole.filter(L => L >= seconds * 0.5 && L <= seconds * 2 && L * rate <= cap)
  const lengths = beats ? (fits.length ? fits : whole.slice(0, 1)) : Array.from({ length: 13 }, (_, i) => seconds * (0.75 + i * 0.0625))
  const s = sample(d); let best = null
  for (const L of lengths) {
    const m = { ...s, genome: { ...s.genome, genes: fit(who, L) } }, W = L * fade; let e = 0
    for (const u of [0, 0.5, 1]) { const A = pose(m, { ...state, time: L - W + u * W }), B = pose(m, { ...state, time: (u - 1) * W }); for (let i = 0; i < A.length; i++) e += (A[i] - B[i]) ** 2 }
    e *= 1 + Math.abs(Math.log(L / seconds)); if (!best || e < best.e) best = { e, L }
  }
  const L = best.L
  return { L, frames: frames ?? Math.min(cap, Math.max(Math.min(12, cap), Math.ceil(L * rate))), genes: fit(d.genome.genes, L), state }
}

/** Area-weighted normals of a posed mesh, not normalised. */
function facing(P, I, n) {
  const N = new Float32Array(n * 3)
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const j of [a, b, c]) { N[j] += x; N[j + 1] += y; N[j + 2] += z }
  }
  return N
}
/** How far each normal turns in a pose: the grown normal turned as its surface turned, so hard edges stay hard. */
function turn(d, P, rest) {
  const now = facing(P, d.index, d.count), N = d.normal, out = new Float32Array(N.length)
  for (let j = 0; j < N.length; j += 3) {
    const la = Math.hypot(rest[j], rest[j + 1], rest[j + 2]), lb = Math.hypot(now[j], now[j + 1], now[j + 2]); if (la < 1e-12 || lb < 1e-12) continue
    const a = [rest[j] / la, rest[j + 1] / la, rest[j + 2] / la], b = [now[j] / lb, now[j + 1] / lb, now[j + 2] / lb], n = [N[j], N[j + 1], N[j + 2]]
    const k = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], s2 = k[0] * k[0] + k[1] * k[1] + k[2] * k[2], c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], kn = k[0] * n[0] + k[1] * n[1] + k[2] * n[2]
    for (let i = 0; i < 3; i++) out[j + i] = s2 < 1e-12 ? (c > 0 ? 0 : -2 * n[i]) : n[i] * c + (k[(i + 1) % 3] * n[(i + 2) % 3] - k[(i + 2) % 3] * n[(i + 1) % 3]) + k[i] * kn * (1 - c) / s2 - n[i]
  }
  return out
}

/**
 * bakeLoop(meshData, options) -> { seconds, frames, normals, grow, genes }: the plant's movement as a seamless loop of poses.
 */
export function bakeLoop(d, options = {}) {
  const { L, frames, genes, state } = plan(d, options), m = loopFourth({ ...d, genome: { ...d.genome, genes } }, L), W = L * fade
  const at = t => { const P = pose(m, { ...state, time: t }), s = smooth((t - L + W) / W); if (s > 0) { const Q = pose(m, { ...state, time: t - L }); for (let i = 0; i < P.length; i++) P[i] += (Q[i] - P[i]) * s } return P }
  const list = Array.from({ length: frames }, (_, k) => at(k * L / frames))
  const G = options.grow ?? 0, n = G ? Math.min(24, Math.max(8, Math.round(G * 2))) : 0, sprouting = Array.from({ length: n }, (_, j) => pose(m, { ...state, age: 0.02 + 0.98 * j / n, time: (j / n - 1) * G }))
  const rest = options.normals ? facing(d.position, d.index, d.count) : null
  return { seconds: L, frames: list, grow: { seconds: G, frames: sprouting }, normals: rest && [...list, ...sprouting].map(P => turn(d, P, rest)), genes }
}

// Normals of exactly unit length, as glTF asks.
const unit = N => { const o = new Float32Array(N.length); for (let j = 0; j < N.length; j += 3) { const l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; o[j] = N[j] / l; o[j + 1] = N[j + 1] / l; o[j + 2] = N[j + 2] / l } return o }
// The plant's colour as glTF wants it: linear, darkened where it is occluded.
const tint = d => { const c = new Float32Array(d.count * 3); for (let i = 0; i < d.count; i++) for (let k = 0; k < 3; k++) c[i * 3 + k] = (d.ink[i * 4 + k] / 255) ** 2 * (0.45 + 0.55 * d.ink[i * 4 + 3] / 255); return c }
/** Remap a per-vertex typed array through a UV seam-split vertexMap. */
function remap(arr, map, stride) {
  const out = new arr.constructor(map.length * stride)
  for (let i = 0; i < map.length; i++) {
    const src = map[i] * stride, dst = i * stride
    for (let c = 0; c < stride; c++) out[dst + c] = arr[src + c]
  }
  return out
}

/** Sort triangles into materials. key(a, b, c, t) -> a name; make(name, list) -> a material. Returns the materials. */
function sorted(g, I, key, make) {
  const lists = new Map()
  for (let t = 0; t < I.length; t += 3) { const k = key(I[t], I[t + 1], I[t + 2], t); let l = lists.get(k); if (!l) lists.set(k, l = []); l.push(I[t], I[t + 1], I[t + 2]) }
  const index = new Uint32Array(I.length), mats = []; let at = 0
  for (const [k, l] of lists) { index.set(l, at); g.addGroup(at, l.length, mats.length); mats.push(make(k, l)); at += l.length }
  g.setIndex(new THREE.BufferAttribute(index, 1)); return mats
}
/** Which part of the mesh a triangle is in: solid, thin (two-sided) or glass (clear). */
const region = (d, t) => t < d.solidCount ? 'flesh' : t < d.solidCount + (d.thinCount ?? d.index.length) ? 'tissue' : 'glass'

/**
 * Part of a plant as a view of it: which of its vertices, and the triangles between them. keep(a, b, c) takes vertices of the plant.
 * It has the shape of unwrapUVs()'s answer, so whatever writes a UV-mapped plant writes a part of one.
 */
function part(d, full, keep) {
  const I = full ? full.index : d.index, VM = full?.vertexMap, to = new Map(), map = [], uv = full?.uv ? [] : null, index = [], from = []; let solidCount = 0, thinCount = 0
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], o = VM ? v.map(i => VM[i]) : v; if (!keep(o[0], o[1], o[2])) continue
    for (let k = 0; k < 3; k++) { let i = to.get(v[k]); if (i === undefined) { to.set(v[k], i = map.length); map.push(o[k]); if (uv) uv.push(full.uv[v[k] * 2], full.uv[v[k] * 2 + 1]) } index.push(i) }
    from.push(t); const r = region(d, t); if (r === 'flesh') solidCount += 3; else if (r === 'tissue') thinCount += 3
  }
  return { count: map.length, index: Uint32Array.from(index), vertexMap: Int32Array.from(map), uv: uv && Float32Array.from(uv), from, solidCount, thinCount }
}
/** The plant without its organs, and each organ by itself: { body, organs: [{ organ, view }] }. */
function apart(d, full, organs) {
  const of = organs.organOf, one = (a, b, c) => of[a] && of[a] === of[b] && of[a] === of[c] ? of[a] : 0
  return { body: part(d, full, (a, b, c) => !one(a, b, c)), organs: organs.map(organ => ({ organ, view: part(d, full, (a, b, c) => one(a, b, c) === organ.id) })).filter(o => o.view.index.length) }
}
const hot = (d, a, b, c) => (d.glow[a * 4 + 3] + d.glow[b * 4 + 3] + d.glow[c * 4 + 3]) / 765 > 0.45
const hue = (d, a, b, c) => { const g = [0, 1, 2].map(k => [a, b, c].reduce((s, v) => s + (d.glow[v * 4 + k] / 255) ** 2, 0)), top = Math.max(...g, 1e-9); return g.map(x => x / top) }
function groups(colours, k, near, start = colours) {
  const centres = []
  for (const c of start) if (centres.length < k && !centres.some(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < near)) centres.push(c)
  for (let pass = 0; pass < 4; pass++) { const sum = centres.map(() => [0, 0, 0, 0]); for (const c of colours) { const s = sum[nearest(centres, c)]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++ } sum.forEach((s, i) => { if (s[3]) centres[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]] }) }
  return { centres, of: c => nearest(centres, c) }
}
/** How a triangle of a USDZ shines: not at all, brightly, or faintly when its glow was asked for by name. */
const shine = (d, t, a, b, c, glow) => region(d, t) === 'glass' ? '' : hot(d, a, b, c) ? ' light' : glow && d.glow[a * 4 + 3] + d.glow[b * 4 + 3] + d.glow[c * 4 + 3] > 60 ? ' glimmer' : ''
const shining = (d, kind, list, how) => how === 'glimmer' ? painted(d, `glimmer 1 ${kind}`, list, null) : material(d, kind, list, !!how)
const nearest = (list, c) => { let best = 0, bd = Infinity; list.forEach((q, i) => { const e = (q[0] - c[0]) ** 2 + (q[1] - c[1]) ** 2 + (q[2] - c[2]) ** 2; if (e < bd) { bd = e; best = i } }); return best }
const mean = (d, list, A, k, scale = 255, vm = null) => { let s = 0; for (const v of list) { const o = vm ? vm[v] : v; s += A[o * 4 + k] / scale } return s / list.length }

/** A vertex-coloured material for one group of triangles. */
function material(d, name, list, light = false, vm = null) {
  const rough = 0.82 - 0.66 * mean(d, list, d.skin, 1, 255, vm), side = name === 'flesh' || name.startsWith('light') && !name.endsWith('tissue') ? THREE.FrontSide : THREE.DoubleSide
  const m = new THREE.MeshStandardMaterial({ name, vertexColors: true, roughness: rough, metalness: 0.55 * mean(d, list, d.skin, 2, 255, vm), side })
  if (name === 'glass') Object.assign(m, { transparent: true, opacity: 0.75 - 0.65 * mean(d, list, d.skin, 0, 255, vm), depthWrite: false })
  if (light) { const e = [0, 1, 2].map(k => { let s = 0; for (const v of list) { const o = vm ? vm[v] : v; s += (d.glow[o * 4 + k] / 255) ** 2 * d.glow[o * 4 + 3] / 255 } return s / list.length }), top = Math.max(...e, 1e-6), k = Math.min(1, Math.max(0.5, top * 1.5)) / top; m.emissive.setRGB(...e.map(x => x * k), THREE.LinearSRGBColorSpace) }
  return m
}

// The switchboard's own hooks, for features that live outside the library.
export { hook } from '../pipeline/carry.js'

/** The richer materials of today's viewers, over the plain one: older ones read what they know and leave the rest.
 *  Clear parts bend and tint light (transmission, over the plain see-through), pearl shifts its colour as you turn (iridescence), what is
 *  wet has a clear coat, and light may be brighter than white. */
function finished(m, d, name, list, vm = null) {
  const M = new THREE.MeshPhysicalMaterial(); THREE.MeshStandardMaterial.prototype.copy.call(M, m); M.name = m.name; const gloss = mean(d, list, d.skin, 1, 255, vm), pearl = mean(d, list, d.skin, 2, 255, vm)
  if (gloss > 0.35) { M.clearcoat = Math.min(1, (gloss - 0.35) * 1.6); M.clearcoatRoughness = 0.12 }
  if (pearl > 0.08) { M.iridescence = Math.min(1, pearl * 1.6); M.iridescenceIOR = 1.45; if ('iridescenceThicknessMinimum' in M) { M.iridescenceThicknessMinimum = 160; M.iridescenceThicknessMaximum = 520 } else M.iridescenceThicknessRange = [160, 520]; if (!baked.has(m)) M.metalness = m.metalness * 0.4 }
  if (name.endsWith('glass')) { M.transmission = 0.85; M.ior = 1.24; M.thickness = d.height * 0.02; M.opacity = Math.max(m.opacity, 0.7); M.attenuationDistance = d.height * 0.25; M.attenuationColor.setRGB(...[0, 1, 2].map(k => 0.35 + 0.65 * mean(d, list, d.ink, k, 255, vm))) }
  if (m.emissive.r + m.emissive.g + m.emissive.b > 0 || baked.get(m)?.emissive) M.emissiveIntensity = 2.5
  if (baked.has(m)) baked.set(M, baked.get(m)); return M
}

/** The encoded pictures of a textured material. Not in userData: the exporter writes that into the file as text, fifteen times the size of the plant. */
const baked = new WeakMap()

/** A textured PBR material backed by pre-encoded PNGs injected via our GLTFExporter plugin (works in Node + browser). */
function texturedMaterial(d, name, list, pngs, vm) {
  const side = name === 'flesh' ? THREE.FrontSide : THREE.DoubleSide
  const m = new THREE.MeshStandardMaterial({ name, color: 0xffffff, roughness: 1, metalness: 1, side })
  if (name === 'glass') Object.assign(m, { transparent: true, opacity: 0.75 - 0.65 * mean(d, list, d.skin, 0, 255, vm), depthWrite: false })
  baked.set(m, pngs)
  return m
}

/** GLTFExporter plugin that embeds pre-encoded PNG maps cleanly in both Node.js and browsers (no <canvas> required). */
function pngTexturePlugin(writer) {
  let samplerIdx = null
  const texCache = new Map()
  const addPNG = async (png, name) => {
    if (!png) return null
    if (texCache.has(png)) return texCache.get(png)
    const json = writer.json
    if (samplerIdx === null) {
      json.samplers ||= []
      samplerIdx = json.samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }) - 1
    }
    json.images ||= []
    json.textures ||= []
    const imgDef = { name, mimeType: 'image/png' }
    if (writer.options.binary === true) {
      imgDef.bufferView = await writer.processBufferViewImage(new Blob([png], { type: 'image/png' }))
    } else {
      imgDef.uri = `data:image/png;base64,${base64(png)}`
    }
    const source = json.images.push(imgDef) - 1
    const texIdx = json.textures.push({ name, source, sampler: samplerIdx }) - 1
    texCache.set(png, texIdx)
    return texIdx
  }
  return {
    name: 'ASTROBOTANY_baked_pngs',
    async writeMaterialAsync(mat, matDef) {
      const pngs = baked.get(mat)
      if (!pngs) return
      const base = await addPNG(pngs.baseColor, 'baseColor')
      const orm = await addPNG(pngs.orm, 'orm')
      const em = await addPNG(pngs.emissive, 'emissive')
      const nor = await addPNG(pngs.normal, 'normal')
      matDef.pbrMetallicRoughness ||= {}
      if (base !== null) {
        matDef.pbrMetallicRoughness.baseColorTexture = { index: base }
        if (!matDef.pbrMetallicRoughness.baseColorFactor) delete matDef.pbrMetallicRoughness.baseColorFactor
      }
      if (orm !== null) {
        matDef.pbrMetallicRoughness.metallicRoughnessTexture = { index: orm }
        matDef.pbrMetallicRoughness.roughnessFactor = 1
        matDef.pbrMetallicRoughness.metallicFactor = 1
        matDef.occlusionTexture = { index: orm }
      }
      if (em !== null) {
        matDef.emissiveTexture = { index: em }
        matDef.emissiveFactor = [1, 1, 1]
        if (mat.emissiveIntensity > 1) { (matDef.extensions ??= {}).KHR_materials_emissive_strength = { emissiveStrength: mat.emissiveIntensity }; writer.extensionsUsed.KHR_materials_emissive_strength = true }
      }
      if (nor !== null) {
        matDef.normalTexture = { index: nor }
      }
    },
  }
}

/** Build a Three.js Skeleton + Bone hierarchy from buildRig() output. */
function threeSkeleton(rig) {
  const threeBones = rig.bones.map(b => {
    const bone = new THREE.Bone()
    bone.name = b.name
    bone.position.set(b.localPos[0], b.localPos[1], b.localPos[2])
    bone.userData.astrobotany = {
      tip: b.tail,
      length: b.length,
      radius: b.radius,
      flex: b.flex,
      phase: b.phase,
      depth: b.depth,
    }
    return bone
  })
  for (let i = 1; i < rig.bones.length; i++) threeBones[rig.bones[i].parent].add(threeBones[i])
  const inverses = rig.bones.map((_, i) => new THREE.Matrix4().fromArray(rig.inverseBindMatrices, i * 16))
  return { threeBones, skeleton: new THREE.Skeleton(threeBones, inverses) }
}

/** What each triangle is painted with: { key(t), make(name) }. Worked out once for the whole plant, so its parts share its materials. */
function paints(d, unwrapped, { pbr = null, finish = false, glow = false } = {}) {
  const VM = unwrapped?.vertexMap ?? null, I = unwrapped ? unwrapped.index : d.index, lists = new Map(), made = new Map(), names = new Array(I.length / 3)
  let key = t => region(d, t)
  if (!pbr) {
    const lit = [], where = new Map(), dim = [], faint = new Map()
    for (let t = 0; t < I.length; t += 3) {
      const a = VM ? VM[I[t]] : I[t], b = VM ? VM[I[t + 1]] : I[t + 1], c = VM ? VM[I[t + 2]] : I[t + 2]
      if (region(d, t) !== 'glass' && hot(d, a, b, c)) { where.set(t, lit.length); lit.push(hue(d, a, b, c)) }
      // Asked for its glow, a plant keeps the faint part of it too: a second set of materials, as bright as that part is.
      else if (glow && d.glow[a * 4 + 3] + d.glow[b * 4 + 3] + d.glow[c * 4 + 3] > 60) { faint.set(t, dim.length); dim.push(hue(d, a, b, c)) }
    }
    const glows = groups(lit, 3, 0.3), glims = groups(dim, 3, 0.3)
    key = t => faint.has(t) ? `glimmer ${glims.of(dim[faint.get(t)]) + 1} ${region(d, t)}` : where.has(t) ? `light ${glows.of(lit[where.get(t)]) + 1}${region(d, t) === 'tissue' ? ' tissue' : ''}` : region(d, t)
  }
  // Pearl gets a material of its own, so the rest of the plant does not shimmer with it.
  const pearly = finish && (t => { let s = 0; for (let k = 0; k < 3; k++) s += d.skin[(VM ? VM[I[t + k]] : I[t + k]) * 4 + 2]; return s > 230 })
  for (let t = 0; t < I.length; t += 3) { let k = key(t); if (pearly && !k.startsWith('light') && !k.includes('glass') && pearly(t)) k += ' pearl'; names[t / 3] = k; let l = lists.get(k); if (!l) lists.set(k, l = []); l.push(I[t], I[t + 1], I[t + 2]) }
  const make = name => { let m = made.get(name); if (!m) { const list = lists.get(name), plain = name.replace(' pearl', ''); m = pbr ? texturedMaterial(d, plain, list, pbr.pngs, VM) : painted(d, plain, list, VM); if (finish) m = finished(m, d, plain, list, VM); m.name = name; made.set(name, m) } return m }
  return { key: t => names[t / 3], make, names: [...lists.keys()] }
}
function painted(d, name, list, vm) {
  if (!name.startsWith('glimmer')) return material(d, name, list, name.startsWith('light'), vm)
  const m = material(d, name.split(' ')[2], list, false, vm); m.emissive.setRGB(...[0, 1, 2].map(k => { let s = 0; for (const v of list) { const o = vm ? vm[v] : v; s += (d.glow[o * 4 + k] / 255) ** 2 * d.glow[o * 4 + 3] / 255 } return Math.min(1, s / list.length * 1.4) }), THREE.LinearSRGBColorSpace); return m
}
const toZ = new THREE.Vector3(0, 0, 1)

/** Build a Three.js scene graph + AnimationClips for GLTFExporter (morph targets, skeletal rig, or static; vertex colours or baked PBR textures).
 *  acts: bakeActs()'s other movements. extra: cargo()'s data, separate objects and the organs to split off. */
function buildScene(d, { baked = null, rig = null, rigAnim = null, unwrapped = null, pbr = null, colliders = null, acts = [], extra = null, finish = false, glow = false, engine = false } = {}) {
  const paint = d.atlas ? null : paints(d, unwrapped, { pbr, finish, glow }), split = extra?.organs?.length ? apart(d, unwrapped, extra.organs) : null
  const loops = baked && !rig ? [...baked.frames, ...baked.grow.frames] : [], F = loops.length ? baked.frames.length : 0, shapes = loops.length + acts.reduce((s, a) => s + a.frames.length, 0), names = []

  /** One object: the whole plant, or a part of it standing at its own pivot. */
  function meshOf(name, view, at = null) {
    const VM = view?.vertexMap ?? null, I = view ? view.index : d.index, from = view?.from
    let pos = VM ? remap(d.position, VM, 3) : d.position; const rest = pos
    if (at) { pos = pos.slice(); for (let i = 0; i < pos.length; i++) pos[i] -= at[i % 3] }
    const nor = unit(VM ? remap(d.normal, VM, 3) : d.normal), col = VM ? remap(tint(d), VM, 3) : tint(d), sway = VM ? remap(d.bind, VM, 4) : d.bind
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    if (!pbr) g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    g.setAttribute('_sway', new THREE.BufferAttribute(sway, 4, true))
    if (view?.uv) {
      // glTF 2.0 UV origin is top-left (flipY=false), whereas bake.js rasterizes bottom-left (v=0 at bottom).
      const gltfUV = new Float32Array(view.uv.length)
      for (let i = 0; i < view.uv.length; i += 2) { gltfUV[i] = view.uv[i]; gltfUV[i + 1] = 1 - view.uv[i + 1] }
      g.setAttribute('uv', new THREE.BufferAttribute(gltfUV, 2))
    }
    if (rig && !at) {
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(VM ? remap(rig.skinIndex, VM, 4) : rig.skinIndex, 4))
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(VM ? remap(rig.skinWeight, VM, 4) : rig.skinWeight, 4))
    }
    let mats
    if (engine) swayUVs(g, d, VM)
    if (d.atlas) {
      // A card plant brings its own places in its atlas, and tangents, so every engine lights its pictures the same way.
      g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('tangent', new THREE.BufferAttribute(upright(d.tangent, nor), 4)); g.setIndex(new THREE.BufferAttribute(d.index, 1))
      const m = texturedMaterial(d, 'cards', null, pbr.pngs, null); m.alphaTest = CUT; m.side = d.backed ? THREE.FrontSide : THREE.DoubleSide; mats = m
    } else mats = sorted(g, I, (_a, _b, _c, t) => paint.key(from ? from[t / 3] : t), n => paint.make(n))
    if (shapes) {
      g.morphAttributes.position = loops.map((P0, k) => {
        const P = VM ? remap(P0, VM, 3) : P0
        const o = new Float32Array(P.length); for (let i = 0; i < P.length; i++) o[i] = P[i] - rest[i]
        const a = new THREE.BufferAttribute(o, 3); a.name = k < F ? `loop ${k}` : `grow ${k - F}`; return a
      })
      for (const act of acts) act.frames.forEach((D, k) => { const a = new THREE.BufferAttribute(VM ? remap(D, VM, 3) : D, 3); a.name = `${act.id} ${k}`; g.morphAttributes.position.push(a) })
      if (loops.length && baked.normals) {
        g.morphAttributes.normal = baked.normals.map(N0 => new THREE.BufferAttribute(VM ? remap(N0, VM, 3) : N0, 3))
        for (const act of acts) for (const _ of act.frames) g.morphAttributes.normal.push(new THREE.BufferAttribute(new Float32Array(nor.length), 3))
      }
      g.morphTargetsRelative = true; names.push(name)
    }
    const mesh = rig && !at ? new THREE.SkinnedMesh(g, mats) : new THREE.Mesh(g, mats); mesh.name = name; if (at) mesh.position.set(...at); return mesh
  }

  const clips = [], root = new THREE.Group()
  root.name = d.genome.name.common
  const mesh = meshOf('plant', split ? split.body : unwrapped)
  const parts = split ? split.organs.map(({ organ, view }) => { const m = meshOf(`pick_${organ.id}_${organ.kind}`, view, organ.at); m.userData = { pick: organ.id, name: organ.name }; return [m, organ.at, extra.data?.harvest?.find(h => h.id === organ.id)] }) : []

  if (loops.length) {
    const keys = (from, count, seconds, last) => names.map(name => { const times = [], values = []; for (let k = 0; k <= count; k++) { times.push(k * seconds / count); const w = new Array(shapes).fill(0); w[k < count ? from + k : last] = 1; values.push(...w) } return new THREE.NumberKeyframeTrack(`${name}.morphTargetInfluences`, times, values) })
    clips.push(new THREE.AnimationClip('Loop', baked.seconds, keys(0, F, baked.seconds, 0)))
    if (baked.grow.frames.length) clips.push(new THREE.AnimationClip('Grow', baked.grow.seconds, keys(F, baked.grow.frames.length, baked.grow.seconds, 0)))
  }
  let bones = null
  if (rig) {
    const { threeBones, skeleton } = threeSkeleton(rig); bones = threeBones
    root.add(threeBones[0])
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(skeleton)
    if (rigAnim) {
      const tracks = rigAnim.tracks.flatMap(tr => [new THREE.QuaternionKeyframeTrack(`${tr.boneName}.quaternion`, tr.times, tr.values), ...(tr.positions ? [new THREE.VectorKeyframeTrack(`${tr.boneName}.position`, tr.times, tr.positions)] : [])])
      clips.push(new THREE.AnimationClip(rigAnim.name, rigAnim.duration, tracks))
    }
  } else root.add(mesh)
  let from = loops.length; for (const act of acts) { const { times, values } = weightsOf(act, from, shapes); clips.push(new THREE.AnimationClip(act.name, act.seconds, names.map(name => new THREE.NumberKeyframeTrack(`${name}.morphTargetInfluences`, times, values)))); from += act.frames.length }

  // Parts, separate objects and the places effects start from hang on the bone that carries them, so they go where it goes.
  const hang = (o, at, on) => { const b = bones?.find(b => b.name === on?.bone); o.position.set(...(b ? on.local : at)); (b ?? root).add(o) }
  for (const [m, at, on] of parts) hang(m, at, on)
  for (const n of extra?.nodes ?? []) { const own = paints(n.data, null, { finish }), g = new THREE.BufferGeometry(), e = n.data; g.setAttribute('position', new THREE.BufferAttribute(e.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(unit(e.normal), 3)); g.setAttribute('color', new THREE.BufferAttribute(tint(e), 3)); const m = new THREE.Mesh(g, sorted(g, e.index, (_a, _b, _c, t) => own.key(t), k => own.make(k))); m.name = n.name; m.userData = { feature: n.feature }; hang(m, n.at, n) }
  for (const e of extra?.data?.effects?.emitters ?? []) { const o = new THREE.Object3D(); o.name = e.name; o.quaternion.setFromUnitVectors(toZ, new THREE.Vector3(...e.dir)); o.userData = { release: e.release, kind: e.kind, radius: e.radius }; hang(o, e.at, e) }

  if (extra?.data) extra.data.clips = clips.map(c => c.name)
  root.userData = {
    genome: d.genome,
    height: d.height,
    reach: d.reach,
    ...(baked && !rig ? { loop: +baked.seconds.toFixed(4) } : {}),
    ...(rig ? { rig: rig.meta } : {}),
    ...(colliders ? { colliders } : {}),
    ...(d.body ? { centre: d.body.c, radius: d.body.r } : {}),
    ...(extra?.data ? { astrobotany: extra.data } : {}),
  }
  return { root, clips }
}

/** What a wind shader needs, in the extra UV sets every engine can read (custom attributes are lost in most): kit.json says which number is where. */
function swayUVs(g, d, VM) {
  const n = VM ? VM.length : d.count, B = d.bind, sets = [new Uint16Array(n * 2), new Uint16Array(n * 2), new Uint16Array(n * 2)]
  for (let i = 0; i < n; i++) { const j = (VM ? VM[i] : i) * 4; sets[0][i * 2] = B[j]; sets[0][i * 2 + 1] = B[j + 1]; sets[1][i * 2] = B[j + 2]; sets[1][i * 2 + 1] = B[j + 3]; sets[2][i * 2] = d.skin[j + 3] * 257 }
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(n * 2), 2, true)) // the sets must count up from 0
  sets.forEach((a, k) => g.setAttribute(`uv${k + 1}`, new THREE.BufferAttribute(a, 2, true)))
}

/** Tangents made square to their normals. */
const upright = (T, N) => { const o = new Float32Array(T.length); for (let i = 0; i < T.length / 4; i++) { const j = i * 4, k = i * 3, h = T[j] * N[k] + T[j + 1] * N[k + 1] + T[j + 2] * N[k + 2], x = T[j] - N[k] * h, y = T[j + 1] - N[k + 1] * h, z = T[j + 2] - N[k + 2] * h, l = Math.hypot(x, y, z); if (l > 1e-4) { o[j] = x / l; o[j + 1] = y / l; o[j + 2] = z / l } else { const s = Math.abs(N[k]) < 0.9 ? [0, N[k + 2], -N[k + 1]] : [-N[k + 2], 0, N[k]], m = Math.hypot(...s) || 1; o[j] = s[0] / m; o[j + 1] = s[1] / m; o[j + 2] = s[2] / m } o[j + 3] = T[j + 3] } return o }
/** Where exported cards are cut, and how much their cut-out is raised first: engines average it away in their own smaller copies. */
const CUT = 0.4, RAISE = 1.5
/** The atlas of a card plant as the PNGs of a PBR material. */
async function cardMaps(d) {
  const { size, levels: [{ ink, face, glow }], lit } = d.atlas, n = size * size * 4, orm = new Uint8Array(n), normal = new Uint8Array(n), base = ink.slice(); for (let i = 3; i < n; i += 4) base[i] = Math.min(255, base[i] * RAISE); let pearl = 0; for (let i = 0; i < d.count; i++) pearl += d.skin[i * 4 + 2] / d.count
  for (let i = 0; i < n; i += 4) { const x = face[i] / 127.5 - 1, y = face[i + 1] / 127.5 - 1; normal[i] = face[i]; normal[i + 1] = face[i + 1]; normal[i + 2] = Math.round((Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 1) * 127.5); orm[i] = face[i + 2]; orm[i + 1] = Math.round((0.82 - 0.66 * face[i + 3] / 255) * 255); orm[i + 2] = Math.round(pearl * 0.55); normal[i + 3] = orm[i + 3] = 255 }
  return { pngs: { baseColor: await encodePNG(base, size, size), orm: await encodePNG(orm, size, size), normal: await encodePNG(normal, size, size), emissive: lit ? await encodePNG(glow, size, size) : null } }
}
/** Gives every card a back of its own, lit from its own side: most engines turn a two-sided card's facing right round, which darkens crowns. */
function backed(d) {
  const n = d.count, P = d.position, I = d.index, face = new Float32Array(n * 3), twice = (A, s) => { if (!A) return A; const o = new A.constructor(n * 2 * s); o.set(A); o.set(A, n * s); return o }
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map(k => P[b + k] - P[a + k]), v = [0, 1, 2].map(k => P[c + k] - P[a + k]), N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const i of [a, b, c]) for (let k = 0; k < 3; k++) face[i + k] += N[k] }
  const normal = twice(d.normal, 3), tangent = twice(d.tangent, 4), closed = d.cards.closed * 3, index = new Uint32Array(I.length * 2 - closed); index.set(I.subarray(0, closed))
  for (let i = 0; i < n; i++) { const j = i * 3, l = Math.hypot(face[j], face[j + 1], face[j + 2]) || 1, h = (normal[j] * face[j] + normal[j + 1] * face[j + 1] + normal[j + 2] * face[j + 2]) / l; for (let k = 0; k < 3; k++) normal[(n + i) * 3 + k] -= 2 * h * face[j + k] / l; tangent[(n + i) * 4 + 3] *= -1 }
  // Cards may be wound either way: the front is the side their facing is on.
  for (let t = closed; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], s = [a, b, c].reduce((s, i) => s + d.normal[i * 3] * face[i * 3] + d.normal[i * 3 + 1] * face[i * 3 + 1] + d.normal[i * 3 + 2] * face[i * 3 + 2], 0) < 0; index.set(s ? [a, c, b, n + a, n + b, n + c] : [a, b, c, n + a, n + c, n + b], t * 2 - closed) }
  const both = Object.fromEntries([['position', 3], ['uv', 2], ['ink', 4], ['glow', 4], ['skin', 4], ['bind', 4], ['root', 4], ['ride', 4], ['rise', 4]].map(([k, s]) => [k, twice(d[k], s)]))
  return { ...d, ...both, normal, tangent, index, count: n * 2, thinCount: index.length, triangles: index.length / 3, backed: true }
}
/** A plant's card copy for the formats written as text: { d, full, pbr, view }, the view as unwrapUVs() gives it (its v runs up). Null when it cannot. */
async function decked(plant, { cards, triangles = 0, detail = 0.3, features = null }) {
  if (!cards && !plant.atlas) return null; const full = plant.atlas ? null : shaped(plant.position ? plant : grow(plant, { detail: Math.max(0.5, detail) }), features); if (full && whyNotCards(full)) return null
  const { backs = true, ...how } = typeof cards === 'object' ? cards : {}, deck = full ? cardPlant(full, { triangles: triangles || 600, ...how }) : plant, d = backs ? backed(deck) : deck
  return { d, full: full ?? d, pbr: await cardMaps(d), view: { count: d.count, index: d.index, uv: d.uv.map((x, i) => i % 2 ? 1 - x : x), vertexMap: Int32Array.from({ length: d.count }, (_, i) => i) } }
}
/** The bones of the full plant for its card copy: every corner is held like the nearest point of the plant. */
function borrow(rig, from, to) {
  const n = to.count, si = new rig.skinIndex.constructor(n * 4), sw = new rig.skinWeight.constructor(n * 4), P = from.position, Q = to.position, every = Math.max(1, Math.floor(from.count / 9000))
  for (let i = 0; i < n; i++) { let best = 0, e = Infinity; for (let j = 0; j < from.count; j += every) { const x = P[j * 3] - Q[i * 3], y = P[j * 3 + 1] - Q[i * 3 + 1], z = P[j * 3 + 2] - Q[i * 3 + 2], q = x * x + y * y + z * z; if (q < e) { e = q; best = j } } for (let k = 0; k < 4; k++) { si[i * 4 + k] = rig.skinIndex[best * 4 + k]; sw[i * 4 + k] = rig.skinWeight[best * 4 + k] } }
  return { ...rig, skinIndex: si, skinWeight: sw }
}

/** A model and what goes beside it. One file stays one file; a data file or pictures make it a zip. */
function packed(blob, name, { data = null, files = [] } = {}) {
  const more = [...(data ? [{ name: 'plant.json', data: JSON.stringify(data, null, 2) }] : []), ...files]; if (!more.length) return blob
  return blob.arrayBuffer().then(b => new Blob([buildZip([{ name, data: new Uint8Array(b) }, ...more])], { type: 'application/zip' }))
}

/**
 * exportGLB(plant, options) -> Promise<Blob>.
 * plant: mesh data from grow(), or a genome (grown at options.detail, default 0.3). triangles: about the most it may have (0: no limit).
 * Modes:
 *   - Default (rig: false, animate: true): seamless morph-target Loop (+ optional Grow clip)
 *   - Skeletal rig (rig: true): SkinnedMesh + bone Skeleton (maxBones: 64) + optional Wind clip (windClip: true; stretch: false for rotations only)
 *   - Static (rig: false, animate: false): static rest mesh
 * Materials:
 *   - textures: false (default, unless the plant wears a fine surface): vertex colours + material groups
 *   - textures: true: automatic UV unwrap + baked PBR PNG textures (BaseColor, Emissive, ORM, optional Normal)
 *   - cards: true, or cardPlant()'s options and { backs }: light stems and textured cards, one alpha-tested material (alphaMode MASK).
 *     triangles is then the number of the cards' (600 by default). Each card gets a back of its own, since most engines turn the facing of
 *     a two-sided surface right round, which darkens crowns: about twice the triangles, no more pixels. backs: false leaves them out. A plant that cannot stand as cards throws (whyNotCards)
 * Extras:
 *   - colliders: true embeds trunk/branch collision capsules in root extras
 *   - features: the switchboard (src/features.js), { effects: true, harvest: true, glow: false, ... }. What the file can hold goes in it;
 *     what needs a file beside it (pictures) makes the answer a zip: look at blob.type
 */
export async function exportGLB(plant, options = {}) {
  const { blob, extra, stem } = await glb(plant, withFeatures(options)); return packed(blob, `${stem}.${options.binary === false ? 'gltf' : 'glb'}`, { files: extra.files })
}
/** The GLB itself, and the files that would go beside it. */
async function glb(plant, {
  detail = 0.3,
  triangles = 0,
  animate = true,
  binary = true,
  budget = 24e6,
  rig = false,
  maxBones = 64,
  includeRoots = false,
  windClip = true,
  windStrength = 1,
  textures = !!(plant.genome ?? plant).surface,
  textureSize = 1024,
  normalMap = true,
  colliders = false,
  cards = false,
  features = null,
  format = 'glb',
  engine = false, // true: the sway numbers also go into UV sets 1 to 3, for an engine's wind shader
  ...opts
} = {}) {
  if (cards && asked(features, 'cards') && whyNotCards(plant.position ? plant : plant = grow(plant, { detail: Math.max(0.5, detail) }))) cards = false // switched on for a plant that cannot: it stays a mesh
  const full = shaped(plant.position ? plant : grow(plant, { detail: cards ? Math.max(0.5, detail) : detail }), features), deck = cards?.deck ?? (plant.atlas ? plant : cards ? cardPlant(full, { triangles: triangles || 600, ...(cards === true ? {} : cards) }) : null)
  const d = deck ? cards?.backs ?? true ? backed(deck) : deck : lighten(full, triangles, features), stem = safeStem(d)
  const who = { ...CALM, ...d.genome.genes }, normals = opts.normals ?? who.spin > 0
  const bones = rig ? buildRig(deck ? full : d, { maxBones, includeRoots }) : null, rigData = bones && deck ? borrow(bones, full, d) : bones
  const rigAnim = rig && animate && windClip ? bakeRigAnimation(bones, deck ? full : d, { seconds: opts.seconds ?? 6, fps: opts.fps ?? 12, strength: windStrength, stretch: opts.stretch }) : null
  const baked = !rig && animate ? bakeLoop(d, { ...opts, normals, most: Math.max(8, Math.floor(budget / (d.count * 12 * (normals ? 2 : 1)))) }) : null
  const unwrapped = textures && !deck ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = deck ? await cardMaps(d) : textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const cols = colliders ? buildColliders(deck ? full : d, { rig: bones }) : null
  const acts = bakeActs(d, features, { budget }), extra = await cargo(deck ? full : d, { features, rig: bones, stem, format: binary ? format : 'gltf' }); if (deck) extra.organs = null // cards are drawn whole

  const { root, clips } = buildScene(d, { baked, rig: rigData, rigAnim, unwrapped, pbr, colliders: cols, acts, extra, finish: asked(features, 'finish'), glow: asked(features, 'glow'), engine })
  const exporter = new GLTFExporter()
  if (pbr) exporter.register(pngTexturePlugin)
  const out = await exporter.parseAsync(root, { binary, animations: clips })
  return { blob: binary ? new Blob([out], { type: 'model/gltf-binary' }) : new Blob([JSON.stringify(out)], { type: 'model/gltf+json' }), extra, d, rig: rigData, stem }
}

/** exportGLTF(plant, options) -> Promise<Blob>: the same as exportGLB, as one .gltf text file with embedded data URIs. */
export const exportGLTF = (plant, options) => exportGLB(plant, { ...options, binary: false })

/**
 * exportOBJ(plant, options) -> Promise<Blob>.
 * With textures: false and zip: false returns a standalone .obj text Blob.
 * With textures: true (default) or zip: true returns a .zip Blob containing .obj, .mtl, baked PBR PNG maps and optional colliders.json.
 */
export async function exportOBJ(plant, options = {}) {
  const { detail = 0.3, triangles = 0, textures = true, textureSize = 1024, normalMap = true, colliders = true, cards = false, features = null, zip = textures } = withFeatures(options)
  const deck = await decked(plant, { cards, triangles, detail, features }), d = deck?.d ?? shaped(features || triangles ? lighten(plant.position ? plant : grow(plant, { detail }), triangles, features) : plant.position ? plant : grow(plant, { detail }), features)
  const stem = safeStem(d)
  const unwrapped = deck ? deck.view : textures ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = deck ? deck.pbr : textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const extra = await cargo(deck?.full ?? d, { features, stem, format: 'obj' }), split = !deck && extra.organs?.length ? apart(d, unwrapped, extra.organs) : null
  // Asked for its look, the model gets a material for each kind of surface: clear, lit, thin. Else it is one material, or none.
  const paint = !deck && features && ['glow', 'glass', 'pearl'].some(id => asked(features, id)) ? paints(d, unwrapped, { pbr, glow: asked(features, 'glow') }) : null, matOf = name => `${stem}_${name.replace(/ /g, '_')}`

  const lines = [`# AstrobotanyJS OBJ export — ${d.genome.name.common} (${d.genome.name.latin})`]
  if (pbr || paint || extra.nodes.length) lines.push(`mtllib ${stem}.mtl`)
  const f = n => Number.isFinite(n) ? +n.toFixed(5) : 0
  let base = 1
  const put = (name, m, view, key) => {
    const VM = view?.vertexMap ?? null, count = view ? view.count : m.count, I = view ? view.index : m.index, uv = view?.uv
    const nor = unit(VM ? remap(m.normal, VM, 3) : m.normal), col = VM ? remap(tint(m), VM, 3) : tint(m)
    lines.push(`o ${name}`)
    for (let i = 0; i < count; i++) {
      const s = VM ? VM[i] : i
      lines.push(`v ${f(m.position[s * 3])} ${f(m.position[s * 3 + 1])} ${f(m.position[s * 3 + 2])} ${f(col[i * 3])} ${f(col[i * 3 + 1])} ${f(col[i * 3 + 2])}`)
    }
    if (uv) for (let i = 0; i < count; i++) lines.push(`vt ${f(uv[i * 2])} ${f(uv[i * 2 + 1])}`)
    for (let i = 0; i < count; i++) lines.push(`vn ${f(nor[i * 3])} ${f(nor[i * 3 + 1])} ${f(nor[i * 3 + 2])}`)
    if (pbr && !paint && uv) lines.push(`usemtl ${stem}_mat`)
    let last = null
    const face = t => { const a = I[t] + base, b = I[t + 1] + base, c = I[t + 2] + base; lines.push(uv ? `f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}` : `f ${a}//${a} ${b}//${b} ${c}//${c}`) }
    if (key) { const by = new Map(); for (let t = 0; t < I.length; t += 3) { const k = key(view?.from ? view.from[t / 3] : t); if (!by.has(k)) by.set(k, []); by.get(k).push(t) } for (const [k, list] of by) { if (k !== last) lines.push(`usemtl ${k}`); last = k; for (const t of list) face(t) } } else for (let t = 0; t < I.length; t += 3) face(t)
    base += count
  }
  const key = paint && (t => matOf(paint.key(t))), own = []
  put(stem, d, split ? split.body : unwrapped, key)
  for (const { organ, view } of split?.organs ?? []) put(`pick_${organ.id}_${organ.kind}`, d, view, key)
  for (const n of extra.nodes) { const p = paints(n.data, null); for (const name of p.names) own.push([`${n.name}_${name.replace(/ /g, '_')}`, p.make(name)]); put(n.name, { ...n.data, position: n.data.position.map((x, i) => x + n.at[i % 3]) }, null, t => `${n.name}_${p.key(t).replace(/ /g, '_')}`) }
  const objText = lines.join('\n') + '\n'
  if (!zip && !deck && !paint && !asked(features, 'colliders') && !own.length && !extra.data && !extra.files.length) return new Blob([objText], { type: 'text/plain;charset=utf-8' })

  const entries = [{ name: `${stem}.obj`, data: objText }]
  if (pbr || paint || own.length) {
    const block = (name, m, painted = pbr) => [
      `newmtl ${name}`,
      'Ka 0.05 0.05 0.05',
      'Kd 1.0 1.0 1.0',
      'Ks 0.25 0.25 0.25',
      'Ns 48.0',
      `d ${m && m.opacity < 1 ? f(m.opacity) : '1.0'}`,
      'illum 2',
      ...(painted ? [`map_Kd ${stem}_baseColor.png`, ...(deck ? [`map_d -imfchan m ${stem}_baseColor.png`] : []),
        ...(pbr.pngs.emissive ? ['Ke 1.0 1.0 1.0', `map_Ke ${stem}_emissive.png`] : []),
        ...(pbr.pngs.normal ? [`map_Bump -bm 1.0 ${stem}_normal.png`] : []),
        `map_Pr ${stem}_orm.png`] : [...(m.emissive.r + m.emissive.g + m.emissive.b > 0 ? [`Ke ${f(m.emissive.r)} ${f(m.emissive.g)} ${f(m.emissive.b)}`] : []), `Pr ${f(m.roughness)}`, `Pm ${f(m.metalness)}`]),
    ]
    const mtl = [`# AstrobotanyJS MTL — ${d.genome.name.common}`, ...(paint ? paint.names.flatMap(n => block(matOf(n), paint.make(n))) : pbr ? block(`${stem}_mat`) : []), ...own.flatMap(([n, m]) => block(n, m, null))].join('\n') + '\n'
    entries.push({ name: `${stem}.mtl`, data: mtl })
  }
  if (pbr) {
    entries.push({ name: `${stem}_baseColor.png`, data: pbr.pngs.baseColor })
    entries.push({ name: `${stem}_orm.png`, data: pbr.pngs.orm })
    if (pbr.pngs.emissive) entries.push({ name: `${stem}_emissive.png`, data: pbr.pngs.emissive })
    if (pbr.pngs.normal) entries.push({ name: `${stem}_normal.png`, data: pbr.pngs.normal })
  }
  if (colliders) entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(deck?.full ?? d), null, 2) })
  if (extra.data) entries.push({ name: 'plant.json', data: JSON.stringify(extra.data, null, 2) })
  return new Blob([buildZip([...entries, ...extra.files])], { type: 'application/zip' })
}

/**
 * exportFBX(plant, options) -> Promise<Blob>.
 * Exports an ASCII FBX 7.4 model with optional skeletal rig (LimbNode + Skin + Cluster weights) and optional baked PBR textures.
 * When textures: true or zip: true, returns a ZIP containing .fbx + PBR PNG maps + colliders.json.
 */
export async function exportFBX(plant, options = {}) {
  const { detail = 0.3, triangles = 0, rig = true, maxBones = 64, includeRoots = false, textures = true, textureSize = 1024, normalMap = true, colliders = true, cards = false, features = null, seconds = 6, fps = 12, windStrength = 1, stretch, budget = 8e6, zip = textures } = withFeatures(options)
  const deck = await decked(plant, { cards, triangles, detail, features }), d = deck?.d ?? shaped(features || triangles ? lighten(plant.position ? plant : grow(plant, { detail }), triangles, features) : plant.position ? plant : grow(plant, { detail }), features), full = deck?.full ?? d
  const stem = safeStem(d)
  const bones = rig ? buildRig(full, { maxBones, includeRoots }) : null, rigData = bones && deck ? borrow(bones, full, d) : bones
  const unwrapped = deck ? deck.view : textures ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = deck ? deck.pbr : textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const texNames = pbr ? {
    baseColor: `${stem}_baseColor.png`,
    emissive: pbr.pngs.emissive ? `${stem}_emissive.png` : null,
    orm: `${stem}_orm.png`,
    normal: pbr.pngs.normal ? `${stem}_normal.png` : null,
  } : null
  const extra = await cargo(full, { features, rig: bones, stem, format: 'fbx' }), split = !deck && extra.organs?.length ? apart(d, unwrapped, extra.organs) : null
  let more = null
  if (features || deck) {
    const paint = deck ? { names: ['cards'], key: () => 'cards', make: () => new THREE.MeshStandardMaterial({ roughness: 0.7 }) } : paints(d, unwrapped, { pbr, glow: asked(features, 'glow') }), plain = p => p.names.map(n => { const m = p.make(n); return { name: n, opacity: m.opacity, emissive: [m.emissive.r, m.emissive.g, m.emissive.b], metalness: pbr ? 0.55 * mean(d, [0], d.skin, 2) : m.metalness, roughness: pbr ? 0.6 : m.roughness } })
    more = {
      materials: plain(paint), materialOf: t => paint.names.indexOf(paint.key(t)), acts: bakeActs(d, features, { budget }),
      cutout: !!deck, clip: rigData && asked(features, 'wind') ? bakeRigAnimation(bones, full, { seconds, fps, strength: windStrength, stretch }) : null,
      parts: split ? split.organs.map(({ organ, view }) => ({ name: `pick_${organ.id}_${organ.kind}`, view, at: organ.at, ...extra.data?.harvest?.find(h => h.id === organ.id), ...{ name: `pick_${organ.id}_${organ.kind}` } })) : [],
      nodes: extra.nodes.map(n => { const p = paints(n.data, null); return { ...n, materials: plain(p), materialOf: t => p.names.indexOf(p.key(t)) } }),
      empties: extra.data?.effects?.emitters ?? [],
    }
    if (extra.data) extra.data.clips = [...(more.clip ? [more.clip.name] : []), ...more.acts.map(a => a.name)]
  }
  const fbxText = buildFBX(d, { name: d.genome.name.common, rig: rigData, unwrapped: split ? split.body : unwrapped, textures: texNames, more })
  if (!zip && !deck && !asked(features, 'colliders') && !extra.data && !extra.files.length) return new Blob([fbxText], { type: 'application/octet-stream' })

  const entries = [{ name: `${stem}.fbx`, data: fbxText }]
  if (pbr) {
    entries.push({ name: `${stem}_baseColor.png`, data: pbr.pngs.baseColor })
    entries.push({ name: `${stem}_orm.png`, data: pbr.pngs.orm })
    if (pbr.pngs.emissive) entries.push({ name: `${stem}_emissive.png`, data: pbr.pngs.emissive })
    if (pbr.pngs.normal) entries.push({ name: `${stem}_normal.png`, data: pbr.pngs.normal })
  }
  if (colliders) entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(full, { rig: bones }), null, 2) })
  if (extra.data) entries.push({ name: 'plant.json', data: JSON.stringify(extra.data, null, 2) })
  return new Blob([buildZip([...entries, ...extra.files])], { type: 'application/zip' })
}

/** exportPLY(plant, { detail = 0.3, binary = true }) -> Promise<Blob>: PLY mesh with normals and vertex colours. */
export async function exportPLY(plant, { detail = 0.3, binary = true, triangles = 0, features = null } = {}) {
  const { PLYExporter } = await import('three/addons/exporters/PLYExporter.js')
  const d = still(plant, { detail, triangles, features }), extra = await cargo(d, { features, stem: safeStem(d), format: 'ply' }), col = tint(d)
  // It has no light of its own to give, so the light goes into the colour.
  if (asked(features, 'glow')) for (let i = 0; i < d.count; i++) for (let k = 0; k < 3; k++) col[i * 3 + k] = Math.min(1, col[i * 3 + k] + (d.glow[i * 4 + k] / 255) ** 2 * d.glow[i * 4 + 3] / 255)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3))
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true }))
  const out = await new Promise(res => new PLYExporter().parse(mesh, res, { binary }))
  return packed(new Blob([out], { type: binary ? 'application/octet-stream' : 'text/plain;charset=utf-8' }), `${safeStem(d)}.ply`, extra)
}
/** The plant a still format writes. */
/** A lighter copy, burnt, frozen or ill like the finest one, so it does not heal as it moves away. */
/** A stone's colours are worked out while every corner of it is still there. */
const inked = (d, features) => asked(features, 'gems') === false ? d : stoneInk(d), lighten = (d, triangles, features) => fewer(inked(d, features), triangles)
const alike = (d, features) => features?.afflict ? shaped(d, { afflict: features.afflict, gems: features.gems }) : inked(d, features)
const still = (plant, { detail, triangles, features }) => { const d = plant.position ? plant : grow(plant, { detail }); return features || triangles || d.genome.fourth ? shaped(lighten(d, triangles, features), features) : inked(d, features) }

/** exportSTL(plant, { detail = 0.3, binary = true }) -> Promise<Blob>: watertight triangle mesh for 3D printing / CAD. */
export async function exportSTL(plant, { detail = 0.3, binary = true, triangles = 0, features = null } = {}) {
  const { STLExporter } = await import('three/addons/exporters/STLExporter.js')
  const d = still(plant, { detail, triangles, features }), extra = await cargo(d, { features, stem: safeStem(d), format: 'stl' })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const mesh = new THREE.Mesh(g)
  const out = new STLExporter().parse(mesh, { binary })
  return packed(new Blob([binary ? out.buffer : out], { type: binary ? 'model/stl' : 'text/plain;charset=utf-8' }), `${safeStem(d)}.stl`, extra)
}

/**
 * exportLODBundle(genomeOrPlant, options) -> Promise<Blob>.
 * Packs multiple LOD levels as GLBs inside a ZIP along with lods.json (screen thresholds & triangle counts),
 * colliders.json and genome.json. cards: true, or cardPlant()'s options and { backs }: the last level is light stems and textured cards
 * instead (a plant that cannot stand as cards keeps its mesh, and lods.json says why). triangles: about the most the first level may have; each further one gets a third of the last.
 */
export async function exportLODBundle(plant, options = {}) {
  const {
  levels = [{ name: 'LOD0', detail: 0.65, screen: 0.35 }, { name: 'LOD1', detail: 0.3, screen: 0.14 }, { name: 'LOD2', detail: 0.1, screen: 0.0 }],
  triangles = 0,
  rig = false,
  maxBones = 64,
  textures = true,
  textureSize = 1024,
  normalMap = true,
  animate = true,
  windClip = true,
  colliders = true,
  cards = false,
  features = null,
  } = withFeatures(options)
  const genome = plant.genome ?? plant, far = lighter(features)
  let extra = null
  const stem = safeStem({ genome })
  const entries = []
  const manifest = []
  let topData = null, full = null
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i]
    // With a limit every level is cut from the first one's plant, so they match; else each is grown at its own detail.
    const d0 = triangles && i ? lighten(full, triangles / 3 ** i, features) : lighten(full = grow(genome, { detail: lv.detail, ...plant.made }), lv.triangles ?? triangles, features), d = i ? alike(d0, features) : shaped(d0, features)
    if (!topData) topData = d
    const last = cards && i === levels.length - 1, why = last ? whyNotCards(topData) : null
    if (last && !why) {
      const { backs = true, ...how } = cards === true ? {} : cards, deck = cardPlant(topData, how), out = backs ? backed(deck) : deck, file = `${stem}_${lv.name}.glb`
      const blob = await exportGLB(topData, { rig, maxBones: Math.max(8, Math.round(maxBones / Math.pow(2, i))), animate, windClip, cards: { ...how, backs, deck } })
      entries.push({ name: file, data: new Uint8Array(await blob.arrayBuffer()) }); manifest.push({ level: i, name: lv.name, file, screenHeight: lv.screen, triangles: out.triangles, vertices: out.count, textureSize: deck.atlas.size, cards: deck.cards.count, alphaCutoff: CUT }); continue
    }
    const texSz = Math.max(256, Math.round(textureSize / Math.pow(2, Math.min(2, i))))
    const { blob, extra: own } = await glb(d, { rig, maxBones: Math.max(8, Math.round(maxBones / Math.pow(2, i))), textures, textureSize: texSz, normalMap, animate, windClip, colliders: i === 0 && colliders, features: i ? far : features, format: 'lods' })
    if (!i) extra = own
    const file = `${stem}_${lv.name}.glb`
    entries.push({ name: file, data: new Uint8Array(await blob.arrayBuffer()) })
    manifest.push({ level: i, name: lv.name, file, detail: lv.detail, screenHeight: lv.screen, triangles: Math.round(d.triangles), vertices: d.count, textureSize: textures ? texSz : 0, ...(why ? { noCards: why } : {}) })
  }
  entries.push({ name: 'lods.json', data: JSON.stringify({ name: topData.genome.name.common, height: topData.height, levels: manifest }, null, 2) })
  if (colliders) {
    const topRig = rig ? buildRig(topData, { maxBones }) : null
    entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(topData, { rig: topRig }), null, 2) })
  }
  entries.push({ name: 'genome.json', data: JSON.stringify(topData.genome, null, 2) })
  if (extra?.data) entries.push({ name: 'plant.json', data: JSON.stringify(extra.data, null, 2) })
  if (extra) entries.push(...extra.files)
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}
/** The names of the clips in a GLB. */
const clipsIn = async blob => { const b = await blob.arrayBuffer(), n = new DataView(b).getUint32(12, true); return (JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))).animations ?? []).map(a => a.name) }
/** What a coarser level keeps of the switches: how it looks and that it moves. What there is to pick or to play is on the first level. */
const lighter = features => features && Object.fromEntries(Object.entries(features).filter(([id]) => ['glow', 'glass', 'pearl', 'finish', 'relief', 'wind'].includes(id)))

/**
 * exportEngineKit(plant, options) -> Promise<Blob>.
 * Produces a ready-to-import ZIP kit for engine: 'blender' | 'godot' | 'unity' | 'unreal' | 'threejs' | 'any'.
 * Includes the rigged + UV-baked GLB (plus optional LODs), kit.json (what the engine plugins in plugins/ read, see docs/ENGINES.md),
 * colliders.json, genome.json, and engine-native scripts/shaders. engine 'any': the files alone, for the plugins.
 */
export async function exportEngineKit(plant, options = {}) {
  const {
  engine = 'blender',
  detail = 0.45,
  triangles = 0,
  rig = true,
  maxBones = 64,
  textures = true,
  textureSize = 1024,
  normalMap = true,
  animate = true,
  windClip = true,
  colliders = true,
  lods = false,
  cards: asCards = false,
  features = null,
  } = withFeatures(options), far = lighter(features)
  const d = shaped(lighten(plant.position ? plant : grow(plant, { detail }), triangles, features), features)
  const stem = safeStem(d)
  const rigData = rig ? buildRig(d, { maxBones }) : null
  const { blob: mainBlob, extra } = await glb(d, { rig, maxBones, textures, textureSize, normalMap, animate, windClip, colliders, features, format: 'kit', engine: true })
  const entries = [
    { name: `${stem}.glb`, data: new Uint8Array(await mainBlob.arrayBuffer()) },
    { name: 'genome.json', data: JSON.stringify(d.genome, null, 2) },
  ]
  if (colliders) {
    entries.push({ name: 'colliders.json', data: JSON.stringify(kitColliders(d, rigData), null, 2) })
  }
  let levels = null
  if (lods) {
    const deck = asCards && !whyNotCards(d), lod1 = triangles ? lighten(d, triangles / 3, features) : alike(grow(d.genome, { detail: Math.max(0.15, detail * 0.45), ...d.made }), features)
    const lod2 = deck ? null : triangles ? lighten(d, triangles / 9, features) : alike(grow(d.genome, { detail: Math.max(0.06, detail * 0.18), ...d.made }), features)
    const b1 = await exportGLB(lod1, { rig, maxBones: Math.max(8, maxBones >> 1), textures, textureSize: Math.max(256, textureSize >> 1), normalMap: false, animate, windClip, features: far, engine: true })
    const { blob: b2, d: last } = await glb(lod2 ?? d, { rig, maxBones: Math.max(8, maxBones >> 2), textures, textureSize: Math.max(256, textureSize >> 2), normalMap: false, animate: false, features: far, engine: true, ...(deck ? { cards: asCards } : {}) })
    entries.push({ name: `${stem}_LOD1.glb`, data: new Uint8Array(await b1.arrayBuffer()) })
    entries.push({ name: `${stem}_LOD2.glb`, data: new Uint8Array(await b2.arrayBuffer()) })
    levels = [{ file: `${stem}.glb`, screenHeight: 0.35, triangles: Math.round(d.triangles) }, { file: `${stem}_LOD1.glb`, screenHeight: 0.14, triangles: Math.round(lod1.triangles) }, { file: `${stem}_LOD2.glb`, screenHeight: 0, triangles: Math.round((lod2 ?? last).triangles), ...(deck ? { cards: true, alphaCutoff: CUT } : {}) }]
    entries.push({ name: 'lods.json', data: JSON.stringify({ levels }, null, 2) })
  }
  // Without a set of levels, the card copy comes as a file of its own.
  if (asCards && !lods && !whyNotCards(d)) entries.push({ name: `${stem}_cards.glb`, data: new Uint8Array(await (await exportGLB(d, { rig, maxBones, animate, windClip, cards: asCards, features: far, engine: true })).arrayBuffer()) })
  if (extra.data) entries.push({ name: 'plant.json', data: JSON.stringify(extra.data, null, 2) })
  entries.push(...extra.files)
  entries.push({ name: 'kit.json', data: JSON.stringify(kitManifest(d, { stem, levels, files: entries.map(e => e.name), rig: rigData, clips: await clipsIn(mainBlob), textures, cut: CUT }), null, 2) })
  if (engine !== 'any') for (const f of engineFiles(engine, { stem, hasRig: rig, hasColliders: colliders, data: extra.data, pictures: extra.files.length > 0 })) entries.push(f)
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}

/** USDZ has no two-sided materials, so thin and clear parts get a back face of their own, facing the other way. */
function twoSided(d) {
  const I = d.index, from = d.solidCount, mid = from + (d.thinCount ?? I.length - from), back = new Map(), extra = []; let n = d.count
  for (let t = from; t < I.length; t++) if (!back.has(I[t])) { back.set(I[t], n++); extra.push(I[t]) }
  const more = (A, w, sign = 1) => { const o = new A.constructor(n * w); o.set(A); extra.forEach((v, k) => { for (let c = 0; c < w; c++) o[(d.count + k) * w + c] = A[v * w + c] * sign }); return o }
  const flip = (a, b) => { const o = []; for (let t = a; t < b; t += 3) o.push(back.get(I[t]), back.get(I[t + 2]), back.get(I[t + 1])); return o }
  return { ...d, count: n, position: more(d.position, 3), normal: more(d.normal, 3, -1), ink: more(d.ink, 4), glow: more(d.glow, 4), skin: more(d.skin, 4), index: Uint32Array.from([...I.subarray(0, mid), ...flip(from, mid), ...I.subarray(mid), ...flip(mid, I.length)]), thinCount: (mid - from) * 2, glassCount: (I.length - mid) * 2, twins: extra }
}

/**
 * exportUSDZ(plant, { detail = 0.3, time = null, colors = 12 }) -> Promise<Blob>: a still plant for AR viewers (Quick Look on
 * iPhone and iPad). AR viewers ignore vertex colours, so its colours are gathered into materials; thin parts get real back faces.
 */
export async function exportUSDZ(plant, { detail = 0.3, time = null, colors = 12, triangles = 0, features = null } = {}) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js')
  const d0 = still(plant, { detail, triangles, features }), extra = await cargo(d0, { features, stem: safeStem(d0), format: 'usdz' }), d = twoSided(time == null ? d0 : { ...d0, position: pose(d0, { time }) }), I = d.index, col = tint(d)
  const tri = (a, b, c) => [0, 1, 2].map(k => (col[a * 3 + k] + col[b * 3 + k] + col[c * 3 + k]) / 3), cs = []; for (let t = 0; t < I.length; t += 3) cs.push(tri(I[t], I[t + 1], I[t + 2]))
  const order = cs.map((c, i) => [c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, i]).sort((p, q) => p[0] - q[0]), pal = groups(cs, colors, 1e-3, Array.from({ length: colors }, (_, i) => cs[order[Math.floor((i + 0.5) * order.length / colors)][1]]))
  if (extra.organs?.length || extra.nodes.length || asked(features, 'finish')) return packed(await usdParts(d, { colours: cs, pal, extra, finish: asked(features, 'finish'), glow: asked(features, 'glow') }), `${safeStem(d)}.usdz`, extra)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const mats = sorted(g, I, (a, b, c, t) => `${region(d, t)} ${pal.of(cs[t / 3])}${shine(d, t, a, b, c, asked(features, 'glow'))}`, (name, list) => {
    const [kind, k, light] = name.split(' '), m = shining(d, kind, list, light); m.vertexColors = false; m.side = THREE.FrontSide; m.color.setRGB(...pal.centres[+k], THREE.LinearSRGBColorSpace); return m
  })
  const mesh = new THREE.Mesh(g, mats), root = new THREE.Group(); mesh.name = 'plant'; root.name = d.genome.name.common; root.add(mesh)
  return packed(new Blob([await new USDZExporter().parseAsync(root)], { type: 'model/vnd.usdz+zip' }), `${safeStem(d)}.usdz`, extra)
}
/** The same plant with its organs, and other objects, as objects of their own at their own pivots. */
async function usdParts(d, { colours, pal, extra, finish, glow }) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js'), root = new THREE.Group(), made = new Map(); root.name = d.genome.name.common
  const lists = new Map(), names = colours.map((c, i) => { const t = i * 3, [a, b, e] = [d.index[t], d.index[t + 1], d.index[t + 2]], k = `${region(d, t)} ${pal.of(c)}${shine(d, t, a, b, e, glow)}`; if (!lists.has(k)) lists.set(k, []); lists.get(k).push(a, b, e); return k })
  const paint = name => { let m = made.get(name); if (!m) { const [kind, k, light] = name.split(' '), list = lists.get(name); m = shining(d, kind, list, light); if (finish) m = finished(m, d, kind, list); m.vertexColors = false; m.side = THREE.FrontSide; m.color.setRGB(...pal.centres[+k], THREE.LinearSRGBColorSpace); made.set(name, m) } return m }
  const add = (name, view, at) => { const VM = view.vertexMap, g = new THREE.BufferGeometry(), P = remap(d.position, VM, 3); for (let i = 0; i < P.length; i++) P[i] -= at[i % 3]; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(unit(remap(d.normal, VM, 3)), 3)); const m = new THREE.Mesh(g, sorted(g, view.index, (_a, _b, _c, t) => names[view.from[t / 3] / 3], paint)); m.name = name; m.position.set(...at); root.add(m) }
  // Back faces belong to the organ of the vertex they were copied from.
  const of = extra.organs?.organOf, all = of && new Uint8Array(d.count); if (all) { all.set(of); d.twins.forEach((v, i) => { all[of.length + i] = of[v] }) }
  const split = all ? apart(d, null, Object.defineProperty([...extra.organs], 'organOf', { value: all })) : { body: part(d, null, () => true), organs: [] }
  add('plant', split.body, [0, 0, 0]); for (const { organ, view } of split.organs) add(`pick_${organ.id}_${organ.kind}`, view, organ.at)
  for (const n of extra.nodes) { const e = twoSided(n.data), p = paints(e, null), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(e.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(unit(e.normal), 3)); const ink = { ...e }, m = new THREE.Mesh(g, sorted(g, e.index, (_a, _b, _c, t) => p.key(t), k => { const q = p.make(k).clone(); q.vertexColors = false; q.side = THREE.FrontSide; let c = [0, 0, 0], w = 0; for (let t = 0; t < ink.index.length; t += 3) if (p.key(t) === k) { for (let b = 0; b < 3; b++) c[b] += (ink.ink[ink.index[t] * 4 + b] / 255) ** 2; w++ } q.color.setRGB(...c.map(x => x / w), THREE.LinearSRGBColorSpace); return q })); m.name = n.name; m.position.set(...n.at); root.add(m) }
  root.updateMatrixWorld(true) // the exporter reads matrices as they are
  return new Blob([await new USDZExporter().parseAsync(root)], { type: 'model/vnd.usdz+zip' })
}
