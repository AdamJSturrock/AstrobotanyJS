// Plants for other programs: GLB / glTF (morph-target loops, skeletal rigs, or static, with optional UV-baked PBR maps),
// FBX 7.4 (with skeleton), OBJ + MTL + PBR ZIP, USDZ (AR), PLY, STL, multi-LOD bundles, and engine-ready ZIP kits
// for Blender, Godot, Unity, Unreal Engine and Three.js.
import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { cardPlant, grow, lighten, whyNotCards } from '../index.js' // the index, so the families are registered
import { CALM, pose } from '../motion.js'
import { bakePBR, bakeRigAnimation, buildColliders, buildFBX, buildRig, buildZip, encodePNG, engineFiles, unwrapUVs } from '../pipeline/index.js'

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
  const { L, frames, genes, state } = plan(d, options), m = { ...d, genome: { ...d.genome, genes } }, W = L * fade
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
const hot = (d, a, b, c) => (d.glow[a * 4 + 3] + d.glow[b * 4 + 3] + d.glow[c * 4 + 3]) / 765 > 0.45
const hue = (d, a, b, c) => { const g = [0, 1, 2].map(k => [a, b, c].reduce((s, v) => s + (d.glow[v * 4 + k] / 255) ** 2, 0)), top = Math.max(...g, 1e-9); return g.map(x => x / top) }
function groups(colours, k, near, start = colours) {
  const centres = []
  for (const c of start) if (centres.length < k && !centres.some(q => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < near)) centres.push(c)
  for (let pass = 0; pass < 4; pass++) { const sum = centres.map(() => [0, 0, 0, 0]); for (const c of colours) { const s = sum[nearest(centres, c)]; s[0] += c[0]; s[1] += c[1]; s[2] += c[2]; s[3]++ } sum.forEach((s, i) => { if (s[3]) centres[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]] }) }
  return { centres, of: c => nearest(centres, c) }
}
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

/** Build a Three.js scene graph + AnimationClips for GLTFExporter (morph targets, skeletal rig, or static; vertex colours or baked PBR textures). */
function buildScene(d, { baked = null, rig = null, rigAnim = null, unwrapped = null, pbr = null, colliders = null } = {}) {
  const VM = unwrapped?.vertexMap ?? null
  const I = unwrapped ? unwrapped.index : d.index
  const pos = VM ? remap(d.position, VM, 3) : d.position
  const nor = unit(VM ? remap(d.normal, VM, 3) : d.normal)
  const col = VM ? remap(tint(d), VM, 3) : tint(d)
  const sway = VM ? remap(d.bind, VM, 4) : d.bind

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  if (!pbr) g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('_sway', new THREE.BufferAttribute(sway, 4, true))

  if (unwrapped) {
    // glTF 2.0 UV origin is top-left (flipY=false), whereas bake.js rasterizes bottom-left (v=0 at bottom).
    const gltfUV = new Float32Array(unwrapped.uv.length)
    for (let i = 0; i < unwrapped.uv.length; i += 2) { gltfUV[i] = unwrapped.uv[i]; gltfUV[i + 1] = 1 - unwrapped.uv[i + 1] }
    g.setAttribute('uv', new THREE.BufferAttribute(gltfUV, 2))
  }

  if (rig) {
    const si = VM ? remap(rig.skinIndex, VM, 4) : rig.skinIndex
    const sw = VM ? remap(rig.skinWeight, VM, 4) : rig.skinWeight
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4))
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
  }

  let mats
  if (d.atlas) {
    // A card plant brings its own places in its atlas, and tangents, so every engine lights its pictures the same way.
    g.setAttribute('uv', new THREE.BufferAttribute(d.uv, 2)); g.setAttribute('tangent', new THREE.BufferAttribute(upright(d.tangent, nor), 4)); g.setIndex(new THREE.BufferAttribute(d.index, 1))
    const m = texturedMaterial(d, 'cards', null, pbr.pngs, null); m.alphaTest = CUT; m.side = d.backed ? THREE.FrontSide : THREE.DoubleSide; mats = m
  } else if (pbr) {
    mats = sorted(g, I, (_a, _b, _c, t) => region(d, t), (name, list) => texturedMaterial(d, name, list, pbr.pngs, VM))
  } else {
    const lit = [], where = new Map()
    for (let t = 0; t < I.length; t += 3) {
      const a = VM ? VM[I[t]] : I[t], b = VM ? VM[I[t + 1]] : I[t + 1], c = VM ? VM[I[t + 2]] : I[t + 2]
      if (region(d, t) !== 'glass' && hot(d, a, b, c)) { where.set(t, lit.length); lit.push(hue(d, a, b, c)) }
    }
    const glows = groups(lit, 3, 0.3)
    mats = sorted(g, I, (_a, _b, _c, t) => where.has(t) ? `light ${glows.of(lit[where.get(t)]) + 1}${region(d, t) === 'tissue' ? ' tissue' : ''}` : region(d, t), (name, list) => material(d, name, list, name.startsWith('light'), VM))
  }

  const clips = []
  if (baked && !rig) {
    const all = [...baked.frames, ...baked.grow.frames], F = baked.frames.length, n = all.length, rest = pos
    g.morphAttributes.position = all.map((P0, k) => {
      const P = VM ? remap(P0, VM, 3) : P0
      const o = new Float32Array(P.length); for (let i = 0; i < P.length; i++) o[i] = P[i] - rest[i]
      const a = new THREE.BufferAttribute(o, 3); a.name = k < F ? `loop ${k}` : `grow ${k - F}`; return a
    })
    if (baked.normals) {
      g.morphAttributes.normal = baked.normals.map(N0 => new THREE.BufferAttribute(VM ? remap(N0, VM, 3) : N0, 3))
    }
    g.morphTargetsRelative = true
    const keys = (from, count, seconds, last) => { const times = [], values = []; for (let k = 0; k <= count; k++) { times.push(k * seconds / count); const w = new Array(n).fill(0); w[k < count ? from + k : last] = 1; values.push(...w) } return new THREE.NumberKeyframeTrack('plant.morphTargetInfluences', times, values) }
    clips.push(new THREE.AnimationClip('Loop', baked.seconds, [keys(0, F, baked.seconds, 0)]))
    if (baked.grow.frames.length) clips.push(new THREE.AnimationClip('Grow', baked.grow.seconds, [keys(F, baked.grow.frames.length, baked.grow.seconds, 0)]))
  }

  const root = new THREE.Group()
  root.name = d.genome.name.common

  if (rig) {
    const { threeBones, skeleton } = threeSkeleton(rig)
    const mesh = new THREE.SkinnedMesh(g, mats)
    mesh.name = 'plant'
    root.add(threeBones[0])
    root.add(mesh)
    root.updateMatrixWorld(true)
    mesh.bind(skeleton)
    if (rigAnim) {
      const tracks = rigAnim.tracks.flatMap(tr => [new THREE.QuaternionKeyframeTrack(`${tr.boneName}.quaternion`, tr.times, tr.values), ...(tr.positions ? [new THREE.VectorKeyframeTrack(`${tr.boneName}.position`, tr.times, tr.positions)] : [])])
      clips.push(new THREE.AnimationClip(rigAnim.name, rigAnim.duration, tracks))
    }
  } else {
    const mesh = new THREE.Mesh(g, mats)
    mesh.name = 'plant'
    root.add(mesh)
  }

  root.userData = {
    genome: d.genome,
    height: d.height,
    reach: d.reach,
    ...(baked && !rig ? { loop: +baked.seconds.toFixed(4) } : {}),
    ...(rig ? { rig: rig.meta } : {}),
    ...(colliders ? { colliders } : {}),
    ...(d.body ? { centre: d.body.c, radius: d.body.r } : {}),
  }
  return { root, clips }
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
/** The bones of the full plant for its card copy: every corner is held like the nearest point of the plant. */
function borrow(rig, from, to) {
  const n = to.count, si = new rig.skinIndex.constructor(n * 4), sw = new rig.skinWeight.constructor(n * 4), P = from.position, Q = to.position, every = Math.max(1, Math.floor(from.count / 9000))
  for (let i = 0; i < n; i++) { let best = 0, e = Infinity; for (let j = 0; j < from.count; j += every) { const x = P[j * 3] - Q[i * 3], y = P[j * 3 + 1] - Q[i * 3 + 1], z = P[j * 3 + 2] - Q[i * 3 + 2], q = x * x + y * y + z * z; if (q < e) { e = q; best = j } } for (let k = 0; k < 4; k++) { si[i * 4 + k] = rig.skinIndex[best * 4 + k]; sw[i * 4 + k] = rig.skinWeight[best * 4 + k] } }
  return { ...rig, skinIndex: si, skinWeight: sw }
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
 */
export async function exportGLB(plant, {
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
  ...opts
} = {}) {
  const full = cards || !triangles ? plant.position ? plant : grow(plant, { detail: cards ? Math.max(0.5, detail) : detail }) : null, deck = cards?.deck ?? (plant.atlas ? plant : cards ? cardPlant(full, { triangles: triangles || 600, ...(cards === true ? {} : cards) }) : null)
  const d = deck ? cards?.backs ?? true ? backed(deck) : deck : full ?? lighten(plant.position ? plant : grow(plant, { detail }), triangles)
  const who = { ...CALM, ...d.genome.genes }, normals = opts.normals ?? who.spin > 0
  const bones = rig ? buildRig(deck ? full : d, { maxBones, includeRoots }) : null, rigData = bones && deck ? borrow(bones, full, d) : bones
  const rigAnim = rig && animate && windClip ? bakeRigAnimation(bones, deck ? full : d, { seconds: opts.seconds ?? 6, fps: opts.fps ?? 12, strength: windStrength, stretch: opts.stretch }) : null
  const baked = !rig && animate ? bakeLoop(d, { ...opts, normals, most: Math.max(8, Math.floor(budget / (d.count * 12 * (normals ? 2 : 1)))) }) : null
  const unwrapped = textures && !deck ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = deck ? await cardMaps(d) : textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const cols = colliders ? buildColliders(deck ? full : d, { rig: bones }) : null

  const { root, clips } = buildScene(d, { baked, rig: rigData, rigAnim, unwrapped, pbr, colliders: cols })
  const exporter = new GLTFExporter()
  if (pbr) exporter.register(pngTexturePlugin)
  const out = await exporter.parseAsync(root, { binary, animations: clips })
  return binary ? new Blob([out], { type: 'model/gltf-binary' }) : new Blob([JSON.stringify(out)], { type: 'model/gltf+json' })
}

/** exportGLTF(plant, options) -> Promise<Blob>: the same as exportGLB, as one .gltf text file with embedded data URIs. */
export const exportGLTF = (plant, options) => exportGLB(plant, { ...options, binary: false })

/**
 * exportOBJ(plant, options) -> Promise<Blob>.
 * With textures: false and zip: false returns a standalone .obj text Blob.
 * With textures: true (default) or zip: true returns a .zip Blob containing .obj, .mtl, baked PBR PNG maps and optional colliders.json.
 */
export async function exportOBJ(plant, {
  detail = 0.3,
  textures = true,
  textureSize = 1024,
  normalMap = true,
  colliders = true,
  zip = textures,
} = {}) {
  const d = plant.position ? plant : grow(plant, { detail })
  const stem = safeStem(d)
  const unwrapped = textures ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const VM = unwrapped?.vertexMap ?? null
  const count = unwrapped ? unwrapped.count : d.count
  const I = unwrapped ? unwrapped.index : d.index
  const nor = unit(VM ? remap(d.normal, VM, 3) : d.normal)
  const col = VM ? remap(tint(d), VM, 3) : tint(d)

  const lines = [`# AstrobotanyJS OBJ export — ${d.genome.name.common} (${d.genome.name.latin})`]
  if (textures) lines.push(`mtllib ${stem}.mtl`)
  lines.push(`o ${stem}`)
  const f = n => Number.isFinite(n) ? +n.toFixed(5) : 0
  for (let i = 0; i < count; i++) {
    const s = VM ? VM[i] : i
    lines.push(`v ${f(d.position[s * 3])} ${f(d.position[s * 3 + 1])} ${f(d.position[s * 3 + 2])} ${f(col[i * 3])} ${f(col[i * 3 + 1])} ${f(col[i * 3 + 2])}`)
  }
  if (unwrapped) {
    for (let i = 0; i < count; i++) lines.push(`vt ${f(unwrapped.uv[i * 2])} ${f(unwrapped.uv[i * 2 + 1])}`)
  }
  for (let i = 0; i < count; i++) lines.push(`vn ${f(nor[i * 3])} ${f(nor[i * 3 + 1])} ${f(nor[i * 3 + 2])}`)
  if (textures) lines.push(`usemtl ${stem}_mat`)
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] + 1, b = I[t + 1] + 1, c = I[t + 2] + 1
    if (unwrapped) lines.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`)
    else lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`)
  }
  const objText = lines.join('\n') + '\n'
  if (!zip) return new Blob([objText], { type: 'text/plain;charset=utf-8' })

  const entries = [{ name: `${stem}.obj`, data: objText }]
  if (pbr) {
    const mtl = [
      `# AstrobotanyJS MTL — ${d.genome.name.common}`,
      `newmtl ${stem}_mat`,
      'Ka 0.05 0.05 0.05',
      'Kd 1.0 1.0 1.0',
      'Ks 0.25 0.25 0.25',
      'Ns 48.0',
      'd 1.0',
      'illum 2',
      `map_Kd ${stem}_baseColor.png`,
      ...(pbr.pngs.emissive ? ['Ke 1.0 1.0 1.0', `map_Ke ${stem}_emissive.png`] : []),
      ...(pbr.pngs.normal ? [`map_Bump -bm 1.0 ${stem}_normal.png`] : []),
      `map_Pr ${stem}_orm.png`,
    ].join('\n') + '\n'
    entries.push({ name: `${stem}.mtl`, data: mtl })
    entries.push({ name: `${stem}_baseColor.png`, data: pbr.pngs.baseColor })
    entries.push({ name: `${stem}_orm.png`, data: pbr.pngs.orm })
    if (pbr.pngs.emissive) entries.push({ name: `${stem}_emissive.png`, data: pbr.pngs.emissive })
    if (pbr.pngs.normal) entries.push({ name: `${stem}_normal.png`, data: pbr.pngs.normal })
  }
  if (colliders) entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(d), null, 2) })
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}

/**
 * exportFBX(plant, options) -> Promise<Blob>.
 * Exports an ASCII FBX 7.4 model with optional skeletal rig (LimbNode + Skin + Cluster weights) and optional baked PBR textures.
 * When textures: true or zip: true, returns a ZIP containing .fbx + PBR PNG maps + colliders.json.
 */
export async function exportFBX(plant, {
  detail = 0.3,
  rig = true,
  maxBones = 64,
  includeRoots = false,
  textures = true,
  textureSize = 1024,
  normalMap = true,
  colliders = true,
  zip = textures,
} = {}) {
  const d = plant.position ? plant : grow(plant, { detail })
  const stem = safeStem(d)
  const rigData = rig ? buildRig(d, { maxBones, includeRoots }) : null
  const unwrapped = textures ? unwrapUVs(d, { size: textureSize }) : null
  const pbr = textures ? await bakePBR(d, unwrapped, { size: textureSize, normalMap }) : null
  const texNames = pbr ? {
    baseColor: `${stem}_baseColor.png`,
    emissive: pbr.pngs.emissive ? `${stem}_emissive.png` : null,
    orm: `${stem}_orm.png`,
    normal: pbr.pngs.normal ? `${stem}_normal.png` : null,
  } : null
  const fbxText = buildFBX(d, { name: d.genome.name.common, rig: rigData, unwrapped, textures: texNames })
  if (!zip) return new Blob([fbxText], { type: 'application/octet-stream' })

  const entries = [{ name: `${stem}.fbx`, data: fbxText }]
  if (pbr) {
    entries.push({ name: `${stem}_baseColor.png`, data: pbr.pngs.baseColor })
    entries.push({ name: `${stem}_orm.png`, data: pbr.pngs.orm })
    if (pbr.pngs.emissive) entries.push({ name: `${stem}_emissive.png`, data: pbr.pngs.emissive })
    if (pbr.pngs.normal) entries.push({ name: `${stem}_normal.png`, data: pbr.pngs.normal })
  }
  if (colliders) entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(d, { rig: rigData }), null, 2) })
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}

/** exportPLY(plant, { detail = 0.3, binary = true }) -> Promise<Blob>: PLY mesh with normals and vertex colours. */
export async function exportPLY(plant, { detail = 0.3, binary = true } = {}) {
  const { PLYExporter } = await import('three/addons/exporters/PLYExporter.js')
  const d = plant.position ? plant : grow(plant, { detail })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3))
  g.setAttribute('color', new THREE.BufferAttribute(tint(d), 3))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true }))
  const out = await new Promise(res => new PLYExporter().parse(mesh, res, { binary }))
  return new Blob([out], { type: binary ? 'application/octet-stream' : 'text/plain;charset=utf-8' })
}

/** exportSTL(plant, { detail = 0.3, binary = true }) -> Promise<Blob>: watertight triangle mesh for 3D printing / CAD. */
export async function exportSTL(plant, { detail = 0.3, binary = true } = {}) {
  const { STLExporter } = await import('three/addons/exporters/STLExporter.js')
  const d = plant.position ? plant : grow(plant, { detail })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(d.position, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3))
  g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const mesh = new THREE.Mesh(g)
  const out = new STLExporter().parse(mesh, { binary })
  return new Blob([binary ? out.buffer : out], { type: binary ? 'model/stl' : 'text/plain;charset=utf-8' })
}

/**
 * exportLODBundle(genomeOrPlant, options) -> Promise<Blob>.
 * Packs multiple LOD levels as GLBs inside a ZIP along with lods.json (screen thresholds & triangle counts),
 * colliders.json and genome.json. cards: true, or cardPlant()'s options and { backs }: the last level is light stems and textured cards
 * instead (a plant that cannot stand as cards keeps its mesh, and lods.json says why). triangles: about the most the first level may have; each further one gets a third of the last.
 */
export async function exportLODBundle(plant, {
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
} = {}) {
  const genome = plant.genome ?? plant
  const stem = safeStem({ genome })
  const entries = []
  const manifest = []
  let topData = null, full = null
  for (let i = 0; i < levels.length; i++) {
    const lv = levels[i]
    // With a limit every level is cut from the first one's plant, so they match; else each is grown at its own detail.
    const d = triangles && i ? lighten(full, triangles / 3 ** i) : lighten(full = grow(genome, { detail: lv.detail, ...plant.made }), lv.triangles ?? triangles)
    if (!topData) topData = d
    const last = cards && i === levels.length - 1, why = last ? whyNotCards(topData) : null
    if (last && !why) {
      const { backs = true, ...how } = cards === true ? {} : cards, deck = cardPlant(topData, how), out = backs ? backed(deck) : deck, file = `${stem}_${lv.name}.glb`
      const blob = await exportGLB(topData, { rig, maxBones: Math.max(8, Math.round(maxBones / Math.pow(2, i))), animate, windClip, cards: { ...how, backs, deck } })
      entries.push({ name: file, data: new Uint8Array(await blob.arrayBuffer()) }); manifest.push({ level: i, name: lv.name, file, screenHeight: lv.screen, triangles: out.triangles, vertices: out.count, textureSize: deck.atlas.size, cards: deck.cards.count, alphaCutoff: CUT }); continue
    }
    const texSz = Math.max(256, Math.round(textureSize / Math.pow(2, Math.min(2, i))))
    const blob = await exportGLB(d, { rig, maxBones: Math.max(8, Math.round(maxBones / Math.pow(2, i))), textures, textureSize: texSz, normalMap, animate, windClip, colliders: i === 0 && colliders })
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
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}

/**
 * exportEngineKit(plant, options) -> Promise<Blob>.
 * Produces a ready-to-import ZIP kit for engine: 'blender' | 'godot' | 'unity' | 'unreal' | 'threejs'.
 * Includes the rigged + UV-baked GLB (plus optional LODs), colliders.json, genome.json, and engine-native scripts/shaders.
 */
export async function exportEngineKit(plant, {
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
} = {}) {
  const d = lighten(plant.position ? plant : grow(plant, { detail }), triangles)
  const stem = safeStem(d)
  const rigData = rig ? buildRig(d, { maxBones }) : null
  const mainBlob = await exportGLB(d, { rig, maxBones, textures, textureSize, normalMap, animate, windClip, colliders })
  const entries = [
    { name: `${stem}.glb`, data: new Uint8Array(await mainBlob.arrayBuffer()) },
    { name: 'genome.json', data: JSON.stringify(d.genome, null, 2) },
  ]
  if (colliders) {
    entries.push({ name: 'colliders.json', data: JSON.stringify(buildColliders(d, { rig: rigData }), null, 2) })
  }
  if (lods) {
    const lod1 = triangles ? lighten(d, triangles / 3) : grow(d.genome, { detail: Math.max(0.15, detail * 0.45), ...d.made })
    const lod2 = triangles ? lighten(d, triangles / 9) : grow(d.genome, { detail: Math.max(0.06, detail * 0.18), ...d.made })
    const b1 = await exportGLB(lod1, { rig, maxBones: Math.max(8, maxBones >> 1), textures, textureSize: Math.max(256, textureSize >> 1), normalMap: false, animate, windClip })
    const b2 = await exportGLB(lod2, { rig, maxBones: Math.max(8, maxBones >> 2), textures, textureSize: Math.max(256, textureSize >> 2), normalMap: false, animate: false })
    entries.push({ name: `${stem}_LOD1.glb`, data: new Uint8Array(await b1.arrayBuffer()) })
    entries.push({ name: `${stem}_LOD2.glb`, data: new Uint8Array(await b2.arrayBuffer()) })
    entries.push({ name: 'lods.json', data: JSON.stringify({ levels: [{ file: `${stem}.glb`, screenHeight: 0.35, triangles: Math.round(d.triangles) }, { file: `${stem}_LOD1.glb`, screenHeight: 0.14, triangles: Math.round(lod1.triangles) }, { file: `${stem}_LOD2.glb`, screenHeight: 0, triangles: Math.round(lod2.triangles) }] }, null, 2) })
  }
  for (const f of engineFiles(engine, { stem, hasRig: rig, hasColliders: colliders })) entries.push(f)
  return new Blob([buildZip(entries)], { type: 'application/zip' })
}

/** USDZ has no two-sided materials, so thin and clear parts get a back face of their own, facing the other way. */
function twoSided(d) {
  const I = d.index, from = d.solidCount, mid = from + (d.thinCount ?? I.length - from), back = new Map(), extra = []; let n = d.count
  for (let t = from; t < I.length; t++) if (!back.has(I[t])) { back.set(I[t], n++); extra.push(I[t]) }
  const more = (A, w, sign = 1) => { const o = new A.constructor(n * w); o.set(A); extra.forEach((v, k) => { for (let c = 0; c < w; c++) o[(d.count + k) * w + c] = A[v * w + c] * sign }); return o }
  const flip = (a, b) => { const o = []; for (let t = a; t < b; t += 3) o.push(back.get(I[t]), back.get(I[t + 2]), back.get(I[t + 1])); return o }
  return { ...d, count: n, position: more(d.position, 3), normal: more(d.normal, 3, -1), ink: more(d.ink, 4), glow: more(d.glow, 4), skin: more(d.skin, 4), index: Uint32Array.from([...I.subarray(0, mid), ...flip(from, mid), ...I.subarray(mid), ...flip(mid, I.length)]), thinCount: (mid - from) * 2, glassCount: (I.length - mid) * 2 }
}

/**
 * exportUSDZ(plant, { detail = 0.3, time = null, colors = 12 }) -> Promise<Blob>: a still plant for AR viewers (Quick Look on
 * iPhone and iPad). AR viewers ignore vertex colours, so its colours are gathered into materials; thin parts get real back faces.
 */
export async function exportUSDZ(plant, { detail = 0.3, time = null, colors = 12 } = {}) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js')
  const d0 = plant.position ? plant : grow(plant, { detail }), d = twoSided(time == null ? d0 : { ...d0, position: pose(d0, { time }) }), I = d.index, col = tint(d)
  const tri = (a, b, c) => [0, 1, 2].map(k => (col[a * 3 + k] + col[b * 3 + k] + col[c * 3 + k]) / 3), cs = []; for (let t = 0; t < I.length; t += 3) cs.push(tri(I[t], I[t + 1], I[t + 2]))
  const order = cs.map((c, i) => [c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15, i]).sort((p, q) => p[0] - q[0]), pal = groups(cs, colors, 1e-3, Array.from({ length: colors }, (_, i) => cs[order[Math.floor((i + 0.5) * order.length / colors)][1]]))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); g.setAttribute('normal', new THREE.BufferAttribute(unit(d.normal), 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  const mats = sorted(g, I, (a, b, c, t) => `${region(d, t)} ${pal.of(cs[t / 3])}${region(d, t) !== 'glass' && hot(d, a, b, c) ? ' light' : ''}`, (name, list) => {
    const [kind, k, light] = name.split(' '), m = material(d, kind, list, !!light); m.vertexColors = false; m.side = THREE.FrontSide; m.color.setRGB(...pal.centres[+k], THREE.LinearSRGBColorSpace); return m
  })
  const mesh = new THREE.Mesh(g, mats), root = new THREE.Group(); mesh.name = 'plant'; root.name = d.genome.name.common; root.add(mesh)
  return new Blob([await new USDZExporter().parseAsync(root)], { type: 'model/vnd.usdz+zip' })
}
