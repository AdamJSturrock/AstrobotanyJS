// The plants and stones of a world, drawn. Each species is grown once and drawn at three weights: a light mesh close by, a lighter one
// further off, and pictures of itself on a card (impostor.js) from there to the haze. Each weight is one instanced mesh, so a forest costs a few
// dozen draws however many stand in it. Which plant is drawn how is decided as you walk, by its size on screen.
import * as THREE from 'three/webgpu'
import { grow, lighten } from '../index.js' // the index, so the families are registered
import { createField, setAge } from './plant.js'
import { bakeImpostor, createImpostorField, whyNotImpostor } from './impostor.js'
import { attribute, cameraViewMatrix, cos, Fn, mix, normalGeometry, positionGeometry, sin, smoothstep, texture, uv, vec2, vec3, vec4 } from 'three/tsl'
import { noiseMaps } from './world-air.js'
import { world as flora } from './material.js'
import { rand2 } from '../world/noise2.js'
import { LAYERS, ROW } from '../world/index.js'
import { smooth } from '../core/math.js'

// Triangles of the near and middle mesh of a tree, understorey, herb and stone; and metres each layer is drawn to, all times the quality's own numbers.
const NEAR = [7000, 2600, 900, 2200], MIDDLE = [1100, 420, 170, 420], FAR = [620, 130, 46, 260], TILE = [96, 64, 64, 64]
/** Room for copies: near, middle, card. */
const ROOM = [[70, 512, 5200], [128, 768, 2600], [512, 2560, 0], [64, 256, 1400]]
/** Copies in one draw. A graphics card reads up to 16 KB of places as plain numbers; past that they would need more vertex inputs than a
 *  plant leaves free (it uses ten of the sixteen there are), so a larger crowd is drawn in several goes. */
const CROWD = 256
const SQUARE = 32

export function createWorldPlants(plan, { renderer = null, quality, wants = {} }) {
  const plants = new THREE.Group(), rocks = new THREE.Group(), kinds = [], squares = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), slant = new THREE.Vector3(), at = new THREE.Vector3(), size = new THREE.Vector3(), frustum = new THREE.Frustum(), proj = new THREE.Matrix4(), ball = new THREE.Sphere()
  plants.name = 'plants'; rocks.name = 'rocks'; let ms = 0, grown = 0; const listeners = []
  /** Copies of one mesh, as many draws as they need. make(matrices) -> InstancedMesh; vary: each copy keeps its own time and shade. */
  const crowd = (make, room, each, vary) => {
    const list = [], n = Math.min(room, each); let first = null
    const more = () => {
      const f = make(Array.from({ length: n }, () => new THREE.Matrix4())); f.instanceMatrix.setUsage(THREE.DynamicDrawUsage); f.frustumCulled = false; f.count = 0; f.visible = false; f.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6)
      // Every piece shares the plant's own points and brings only the numbers of its copies.
      if (vary) { const from = first ?? f.geometry, g = new THREE.BufferGeometry(); for (const k in from.attributes) if (k !== 'vary') g.setAttribute(k, from.attributes[k]); g.setIndex(from.index); for (const q of from.groups) g.addGroup(q.start, q.count, q.materialIndex); g.boundingSphere = from.boundingSphere; g.boundingBox = from.boundingBox; first ??= from; f.geometry = g; g.setAttribute('vary', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)) }
      list.push(f); return f
    }
    const c = { room, each: n, list, count: 0, piece: i => list[i] ?? c.dress(more()), dress: f => f, dispose() { for (const f of list) { f.removeFromParent(); f.geometry.dispose(); f.dispose() } } }; return c
  }

  /** Grows one species and makes its three weights. */
  function add(s, live = false) {
    const from = performance.now(), L = s.layer, group = L === 3 ? rocks : plants, q = quality, raw = grow(s.genome, { detail: L === 0 ? 0.22 : 0.16 }), near = raw.triangles > NEAR[L] * q.mesh ? lighten(raw, Math.round(NEAR[L] * q.mesh)) : raw, middle = lighten(near, Math.round(MIDDLE[L] * q.mesh))
    // The great tree and the great stone are walked round, not past, so they get a mesh of their own with all their detail.
    const great = plan.elders.some(e => e.species === s.id && !e.isle), full = great ? lighten(grow(s.genome, { detail: 0.4 }), Math.round(26000 * q.mesh)) : null
    // It stands in the plan by the height it was cast with, whatever its genes made of it.
    const real = raw.max[1] > 0.02 ? raw.max[1] : raw.height, k = { s, fix: Math.min(2, Math.max(0.5, s.height / s.scale / real)), height: s.height, age: live ? 0 : 1, near: crowd(m => createField(near, m), ROOM[L][0], CROWD, true), middle: crowd(m => createField(middle, m), ROOM[L][1], CROWD, true), card: null, great: full && crowd(m => createField(full, m), 4, 4, true), triangles: [near.triangles, middle.triangles, 2, full?.triangles ?? 0], lists: [[], [], [], []] }
    const own = ROOM[L][2]
    if (own && renderer && q.cards && !whyNotImpostor(near)) { const pic = bakeImpostor(renderer, near, { views: 6, tile: Math.round(TILE[L] * q.cards / 16) * 16, supersample: 2, blend: q.blend, depth: q.deep }); k.card = crowd(m => createImpostorField(pic, m), own, own, false); k.pic = pic }
    [k.near, k.middle, k.card, k.great].forEach((c, w) => { if (c) { c.dress = f => { f.name = `${s.genome.name?.common ?? s.family} ${['near', 'middle', 'far', 'great'][w]}`; f.castShadow = w === 0 || w === 3 ? q.shadows > 0 : w === 1 && q.shadows > 1 && L !== 2; if (k.age < 1 && w !== 2) setAge(f, k.age); group.add(f); for (const h of listeners) h(f, s, k); return f }; c.piece(0) } })
    kinds.push(k); grown++; ms += performance.now() - from; dirty = true; return k
  }

  // What stands in each square of ground is asked of the plan once and kept while it is near.
  const askOf = (L, i, j) => { const key = `${L},${i},${j}`; let q = squares.get(key); if (q === undefined) return null; q.used = clock; return q }
  let clock = 0, dirty = true; const last = { x: 1e9, z: 1e9, y: 0, d: new THREE.Vector3() }, dir = new THREE.Vector3(), isles = plan.elders.filter(e => e.isle)
  function fill(L, i, j) { const rows = plan.instances(i * SQUARE, j * SQUARE, (i + 1) * SQUARE, (j + 1) * SQUARE, [L]), q = { rows, used: clock }; squares.set(`${L},${i},${j}`, q); return q }
  /** Squares still to ask for, nearest first. */
  function missing(x, z) { const out = []; for (let L = 0; L < 4; L++) { const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) * SQUARE; if (d < r + SQUARE && !squares.has(`${L},${I + a},${J + b}`)) out.push([d + L * 12 + (L === 0 ? 0 : 10), L, I + a, J + b]) } } return out.sort((a, b) => a[0] - b[0]) }

  function place(camera) {
    const { x, y, z } = camera.position, by = new Map(kinds.map(k => [k.s.id, k])); for (const k of kinds) k.lists = [[], [], [], []]
    camera.updateMatrixWorld(); proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(proj); const lens = 1 / Math.tan((camera.fov ?? 50) * Math.PI / 360) / 2.1
    for (let L = 0; L < 4; L++) {
      const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE)
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
        const q = askOf(L, I + a, J + b); if (!q || !q.rows.length) continue; const W = q.rows
        for (let o = 0; o < W.length; o += ROW) {
          const k = by.get(W[o + 7]); if (!k) continue; const dx = W[o] - x, dz = W[o + 2] - z, dy = W[o + 1] - y, tall = k.height * W[o + 4] / k.s.scale, d = Math.hypot(dx, dz, dy), edge = r * (tall > k.height * 1.6 ? 1.5 : 1); if (d > edge) continue
          ball.center.set(W[o], W[o + 1] + tall * 0.5, W[o + 2]); ball.radius = tall * 1.1 + 5 + d * 0.05; if (d > 14 && !frustum.intersectsSphere(ball)) continue // a margin, so turning a little shows no gaps
          const big = tall * lens / Math.max(0.5, d); k.lists[k.great && tall > k.height * 1.6 && big > 0.16 ? 3 : big > 0.42 / quality.near ? 0 : big > (k.card ? 0.11 : 0) / quality.near ? 1 : 2].push([d, W, o])
        }
      }
    }
    for (const k of kinds) {
      const L = k.s.layer, meshes = [k.near, k.middle, k.card, k.great]
      for (let w = 0; w < 4; w++) {
        const c = meshes[w], list = k.lists[w]; if (!c) continue; if (list.length > c.room) { list.sort((a, b) => a[0] - b[0]); if (w < 2 && meshes[w + 1]) k.lists[w + 1].push(...list.splice(c.room)); else list.length = c.room }
        const r = FAR[L] * quality.reach; c.count = list.length
        for (let i = 0, p = 0; i < Math.max(1, list.length) || p < c.list.length; i += c.each, p++) {
          const n = Math.max(0, Math.min(c.each, list.length - i)), m = c.piece(p), A = m.instanceMatrix, vary = m.geometry.attributes.vary; m.count = n; m.visible = n > 0; if (!n) continue
          for (let j = 0; j < n; j++) {
            const [d, W, o] = list[i + j], v = W[o + 9]; let s = W[o + 4] * k.fix; if (L > 0) s *= smooth(r, r * 0.8, d) * 0.9 + 0.1; at.set(W[o], W[o + 1], W[o + 2]); T.setFromUnitVectors(up, slant.set(-W[o + 5], 1, -W[o + 6]).normalize()); Q.setFromAxisAngle(up, W[o + 3]).premultiply(T)
            M.compose(at, Q, size.set(s * (0.94 + 0.12 * v), s, s * (1.06 - 0.12 * v))).toArray(A.array, j * 16); if (vary) { vary.array[j * 2] = v; vary.array[j * 2 + 1] = (v - 0.5) * 0.35 }
          }
          A.clearUpdateRanges(); A.addUpdateRange(0, n * 16); A.needsUpdate = true; if (vary) { vary.clearUpdateRanges(); vary.addUpdateRange(0, n * 2); vary.needsUpdate = true }
        }
      }
    }
  }
  function update(camera, dt = 0, budget = 4) {
    clock++; const { x, y, z } = camera.position, from = performance.now(); let new_ = 0; const todo = missing(x, z); for (const [, L, i, j] of todo) { if (performance.now() - from > budget) break; fill(L, i, j); new_++ }
    camera.getWorldDirection(dir); if (new_ && clock % 8 === 0 || todo.length === new_ && new_ || dirty || Math.hypot(x - last.x, z - last.z) > 1.5 || Math.abs(y - last.y) > 2 || dir.dot(last.d) < 0.992) { place(camera); last.x = x; last.z = z; last.y = y; last.d.copy(dir); dirty = false }
    for (const k of kinds) if (k.age < 1) { k.age = Math.min(1, k.age + dt / 2.4); for (const c of [k.near, k.middle, k.great]) if (c) for (const m of c.list) setAge(m, k.age) }
    if (squares.size > 9000) for (const [key, q] of squares) if (clock - q.used > 600) squares.delete(key)
    return todo.length - new_
  }
  return {
    plants, rocks, kinds, add, update, touch: () => { dirty = true }, on: f => { listeners.push(f); for (const k of kinds) for (const c of [k.near, k.middle, k.card, k.great]) c?.list.forEach(m => f(m, k.s, k)) },
    stats: () => { let triangles = 0, copies = 0, draws = 0; for (const k of kinds) [k.near, k.middle, k.card, k.great].forEach((c, w) => { if (!c?.count || !c.list[0].parent.visible) return; triangles += c.count * k.triangles[w]; copies += c.count; for (const m of c.list) if (m.count) draws += Math.max(1, m.geometry.groups.length) }); return { species: grown, copies, triangles, draws, ms: Math.round(ms) } },
    dispose() { for (const k of kinds) { for (const c of [k.near, k.middle, k.card, k.great]) c?.dispose(); k.pic?.dispose() } },
  }
}

/** One tuft: `blades` curved blades round a point, a metre tall, each of `parts` pieces. head: how much its tip swells into a bud. */
function tuftGeometry(blades, parts, wide, head, curl) {
  const P = [], N = [], T = [], I = []; for (let b = 0; b < blades; b++) {
    const a = b * 2.4 + 0.6, far = 0.1 + 0.26 * (b % 3) / 2, tall = 0.62 + 0.38 * ((b * 7) % 5) / 4, bend = 0.18 + 0.34 * ((b * 5) % 4) / 3, c = Math.cos(a), s = Math.sin(a), from = P.length / 3
    for (let i = 0; i <= parts; i++) {
      const t = i / parts, out = far * 0.45 + bend * t * t * (1 + curl) - curl * 0.55 * t ** 5, y = tall * (t - 0.24 * bend * t * t * t), w = wide * (1 - t ** 1.7) * (0.6 + 0.4 * Math.sin(t * 2.6)) + head * smooth(0.72, 0.9, t) * smooth(1.08, 0.92, t), x = c * out, z = s * out
      for (const k of i < parts ? [-1, 1] : [0]) { P.push(x - s * w * k, y, z + c * w * k); N.push(c * 0.35 - s * k * 0.3, 0.85, s * 0.35 + c * k * 0.3); T.push(k, t) }
    }
    for (let i = 0; i < parts; i++) { const q = from + i * 2; if (i < parts - 1) I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else I.push(q, q + 1, q + 2) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g
}
/**
 * What covers the green ground close by: tufts in the ground's own colours, thick underfoot and thinner outwards. Placed on the plan like
 * everything else, so they stand on the land exactly, keep off trails and beaches, and grow longer in the shade. (turf.js, the endless carpet
 * for flat fields, numbers its blades in a way that repeats west and north of the middle, so it cannot cover a world with a middle.)
 */
export function createWorldTurf(plan, { quality, air }) {
  const c = plan.climate.colours, { soft } = noiseMaps(), group = new THREE.Group(), pick = plan.seed % 4, curl = plan.world.surface === 'jungle' || pick === 1 ? 0.5 : 0, head = pick === 2 ? 0.05 : pick === 3 ? 0.028 : 0, thin = plan.tag === 'cold' || plan.tag === 'fire' || plan.tag === 'dry' ? 0.6 : 1, tall = 0.16 + 0.3 * plan.climate.lush; group.name = 'turf'
  const rings = [{ cell: 0.4, from: 0, to: 9, geo: tuftGeometry(7, 3, 0.034 * thin, head, curl), wide: 1 }, { cell: 0.95, from: 8, to: 30, geo: tuftGeometry(5, 1, 0.085 * thin, 0, 0), wide: 1.5 }].map(r => ({ ...r, cell: r.cell / Math.sqrt(quality.turf), from: r.from * Math.min(1, quality.turf + 0.25), to: r.to * Math.min(1, quality.turf + 0.25) }))
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), at = attribute('at', 'vec4'), how = attribute('how', 'vec4'), t = uv().y, col = h => { const q = new THREE.Color(h); return vec3(q.r, q.g, q.b) }
  m.positionNode = Fn(() => {
    const a = how.x, C = cos(a), S = sin(a), p = positionGeometry, x = p.x.mul(C).sub(p.z.mul(S)), z = p.x.mul(S).add(p.z.mul(C)), k = how.y, dir = vec2(cos(flora.direction), sin(flora.direction)), wave = sin(at.xz.dot(dir).mul(0.42).sub(flora.time.mul(1.7)).add(how.z.mul(2.4))).mul(0.5).add(0.5).mul(sin(flora.time.mul(3.1).add(how.z.mul(40))).mul(0.25).add(0.85)), push = t.mul(t).mul(flora.strength).mul(wave).mul(0.16)
    return vec3(at.x.add(x.mul(at.w)).add(dir.x.mul(push).mul(k)), at.y.add(p.y.mul(k).mul(push.mul(0.35).oneMinus())), at.z.add(z.mul(at.w)).add(dir.y.mul(push).mul(k)))
  })()
  // The same patches the ground has, so a tuft is the ground's own colour at its foot and a lighter one at its tip.
  const patch = texture(soft, vec2(at.x.mul(0.8).sub(at.z.mul(0.6)), at.x.mul(0.6).add(at.z.mul(0.8))).div(61)).x, tone = mix(col(c.green), col(c.green2), smoothstep(0.38, 0.66, patch.mul(0.85).add(0.07)))
  m.colorNode = vec4(mix(tone.mul(0.55), mix(tone, col(c.green2), 0.45).mul(1.3), smoothstep(0, 0.9, t)).mul(how.z.mul(0.45).add(0.78)).mul(how.w), 1); m.normalNode = cameraViewMatrix.mul(vec4(normalGeometry.normalize(), 0)).xyz
  m.emissiveNode = col(c.glow).mul(smoothstep(0.78, 0.95, t)).mul(how.z.greaterThan(0.72).select(1, 0)).mul(air.uniforms.day.oneMinus()).mul(head ? 1.6 : 0.35)
  for (const r of rings) {
    const n = Math.ceil(Math.PI * r.to * r.to / (r.cell * r.cell) * 1.05), g = r.geo; r.at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage); r.how = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)
    const ig = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setIndex(g.index); ig.setAttribute('at', r.at); ig.setAttribute('how', r.how); ig.instanceCount = 0; r.mesh = new THREE.Mesh(ig, m); r.mesh.frustumCulled = false; r.mesh.receiveShadow = true; r.mesh.name = 'turf'; r.room = n; group.add(r.mesh)
  }
  const tiles = new Map(), SIDE = 8, last = { x: 1e9, z: 1e9 }; let clock = 0
  function fill(r, i, j) {
    const n = Math.round(SIDE / r.cell), s = SIDE / n, out = [], S = plan.land.seed + 700 + rings.indexOf(r)
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const I = i * n + a, J = j * n + b, x = (I + rand2(I, J, S)) * s, z = (J + rand2(I, J, S + 1)) * s, h = plan.height(x, z), l = plan.water(x, z); if (l !== null && l > h - 0.05) continue
      const e = 0.4, dx = (plan.height(x + e, z) - plan.height(x - e, z)) / (2 * e), dz = (plan.height(x, z + e) - plan.height(x, z - e)) / (2 * e), sl = Math.hypot(dx, dz), g = plan.ground(x, z, h, sl, true), v = rand2(I, J, S + 2), lush = g[1] * (1 - g[3]) * (1 - g[2]) * (1 - g[5] * 0.9); if (lush < 0.18 + 0.5 * v) continue
      out.push(x, h - 0.02 - sl * 0.05, z, v, tall * (0.5 + 0.75 * rand2(I, J, S + 3)) * (0.45 + 0.6 * lush) * (1.35 - 0.35 * g[7]), 0.62 + 0.38 * g[7])
    }
    const q = { rows: new Float32Array(out), used: clock }; tiles.set(`${r.cell},${i},${j}`, q); return q
  }
  function update(camera, budget = 3) {
    clock++; const { x, z } = camera.position, moved = Math.hypot(x - last.x, z - last.z) > 0.8, from = performance.now(); let fresh = 0
    for (const r of rings) { const R = Math.ceil(r.to / SIDE), I = Math.floor(x / SIDE), J = Math.floor(z / SIDE); r.near = []; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const u = Math.max((I + a) * SIDE - x, 0, x - (I + a + 1) * SIDE), v = Math.max((J + b) * SIDE - z, 0, z - (J + b + 1) * SIDE); if (Math.hypot(u, v) > r.to) continue; const key = `${r.cell},${I + a},${J + b}`; let q = tiles.get(key); if (!q) { if (performance.now() - from > budget) { r.late = true; continue } q = fill(r, I + a, J + b); fresh++ } q.used = clock; r.near.push(q) } }
    if (!moved && !fresh) return; last.x = x; last.z = z
    for (const r of rings) {
      const A = r.at.array, B = r.how.array; let n = 0
      for (const { rows: W } of r.near) for (let o = 0; o < W.length && n < r.room; o += 6) { const d = Math.hypot(W[o] - x, W[o + 2] - z); if (d >= r.to || d < r.from) continue; const k = smooth(r.to, r.to * 0.72, d) * (r.from ? smooth(r.from, r.from * 1.25, d) : 1); if (k < 0.05) continue; A[n * 4] = W[o]; A[n * 4 + 1] = W[o + 1]; A[n * 4 + 2] = W[o + 2]; A[n * 4 + 3] = r.wide * (0.45 + W[o + 4]); B[n * 4] = W[o + 3] * 39.7; B[n * 4 + 1] = W[o + 4] * k * (r.wide > 1 ? 1.1 : 1); B[n * 4 + 2] = W[o + 3]; B[n * 4 + 3] = W[o + 5]; n++ }
      r.mesh.geometry.instanceCount = n; r.mesh.visible = n > 0; for (const q of [r.at, r.how]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true }
    }
    if (tiles.size > 500) for (const [k, q] of tiles) if (clock - q.used > 300) tiles.delete(k)
  }
  return { group, update, stats: () => rings.reduce((s, r) => s + r.mesh.geometry.instanceCount * r.geo.index.count / 3, 0), dispose() { for (const r of rings) r.mesh.geometry.dispose(); m.dispose(); group.removeFromParent() } }
}
