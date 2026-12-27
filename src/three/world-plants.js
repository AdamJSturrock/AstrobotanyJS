// The plants and stones of a world, drawn. Each species is grown once and drawn at three weights: a light mesh close by, a lighter one
// further off, and pictures of itself on a card (impostor.js) from there to the haze. Each weight is one instanced mesh, so a forest costs a few
// dozen draws however many stand in it. Which plant is drawn how is decided as you walk, by its size on screen.
import * as THREE from 'three/webgpu'
import { grow, lighten } from '../index.js' // the index, so the families are registered
import { createField, setAge } from './plant.js'
import { bakeImpostor, createImpostorField, whyNotImpostor } from './impostor.js'
import { alienTurf } from './turf.js'
import { float, Fn, ivec2, mix, textureLoad, uniform, vec2 } from 'three/tsl'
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
    // It stands in the plan by the height it was cast with, whatever its genes made of it.
    const real = raw.max[1] > 0.02 ? raw.max[1] : raw.height, k = { s, fix: Math.min(2, Math.max(0.5, s.height / s.scale / real)), height: s.height, age: live ? 0 : 1, near: crowd(m => createField(near, m), ROOM[L][0], CROWD, true), middle: crowd(m => createField(middle, m), ROOM[L][1], CROWD, true), card: null, triangles: [near.triangles, middle.triangles, 2], lists: [[], [], []] }
    const own = ROOM[L][2]
    if (own && renderer && q.cards && !whyNotImpostor(near)) { const pic = bakeImpostor(renderer, near, { views: 6, tile: Math.round(TILE[L] * q.cards / 16) * 16, supersample: 2, blend: q.blend, depth: q.deep }); k.card = crowd(m => createImpostorField(pic, m), own, own, false); k.pic = pic }
    [k.near, k.middle, k.card].forEach((c, w) => { if (c) { c.dress = f => { f.name = `${s.genome.name?.common ?? s.family} ${['near', 'middle', 'far'][w]}`; f.castShadow = w === 0 ? q.shadows > 0 : w === 1 && q.shadows > 1 && L !== 2; if (k.age < 1 && w < 2) setAge(f, k.age); group.add(f); for (const h of listeners) h(f, s, k); return f }; c.piece(0) } })
    kinds.push(k); grown++; ms += performance.now() - from; dirty = true; return k
  }

  // What stands in each square of ground is asked of the plan once and kept while it is near.
  const askOf = (L, i, j) => { const key = `${L},${i},${j}`; let q = squares.get(key); if (q === undefined) return null; q.used = clock; return q }
  let clock = 0, dirty = true; const last = { x: 1e9, z: 1e9, y: 0, d: new THREE.Vector3() }, dir = new THREE.Vector3(), isles = plan.elders.filter(e => e.isle)
  function fill(L, i, j) { const rows = plan.instances(i * SQUARE, j * SQUARE, (i + 1) * SQUARE, (j + 1) * SQUARE, [L]), q = { rows, used: clock }; squares.set(`${L},${i},${j}`, q); return q }
  /** Squares still to ask for, nearest first. */
  function missing(x, z) { const out = []; for (let L = 0; L < 4; L++) { const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) * SQUARE; if (d < r + SQUARE && !squares.has(`${L},${I + a},${J + b}`)) out.push([d + L * 12 + (L === 0 ? 0 : 10), L, I + a, J + b]) } } return out.sort((a, b) => a[0] - b[0]) }

  function place(camera) {
    const { x, y, z } = camera.position, by = new Map(kinds.map(k => [k.s.id, k])); for (const k of kinds) k.lists = [[], [], []]
    camera.updateMatrixWorld(); proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(proj); const lens = 1 / Math.tan((camera.fov ?? 50) * Math.PI / 360) / 2.1
    for (let L = 0; L < 4; L++) {
      const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE)
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
        const q = askOf(L, I + a, J + b); if (!q || !q.rows.length) continue; const W = q.rows
        for (let o = 0; o < W.length; o += ROW) {
          const k = by.get(W[o + 7]); if (!k) continue; const dx = W[o] - x, dz = W[o + 2] - z, dy = W[o + 1] - y, tall = k.height * W[o + 4] / k.s.scale, d = Math.hypot(dx, dz, dy), edge = r * (tall > k.height * 1.6 ? 1.5 : 1); if (d > edge) continue
          ball.center.set(W[o], W[o + 1] + tall * 0.5, W[o + 2]); ball.radius = tall * 1.1 + 5 + d * 0.05; if (d > 14 && !frustum.intersectsSphere(ball)) continue // a margin, so turning a little shows no gaps
          const big = tall * lens / Math.max(0.5, d); k.lists[big > 0.42 / quality.near ? 0 : big > (k.card ? 0.11 : 0) / quality.near ? 1 : 2].push([d, W, o])
        }
      }
    }
    for (const k of kinds) {
      const L = k.s.layer, meshes = [k.near, k.middle, k.card]
      for (let w = 0; w < 3; w++) {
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
    for (const k of kinds) if (k.age < 1) { k.age = Math.min(1, k.age + dt / 2.4); for (const c of [k.near, k.middle]) for (const m of c.list) setAge(m, k.age) }
    if (squares.size > 9000) for (const [key, q] of squares) if (clock - q.used > 600) squares.delete(key)
    return todo.length - new_
  }
  return {
    plants, rocks, kinds, add, update, touch: () => { dirty = true }, on: f => { listeners.push(f); for (const k of kinds) for (const c of [k.near, k.middle, k.card]) c?.list.forEach(m => f(m, k.s, k)) },
    stats: () => { let triangles = 0, copies = 0, draws = 0; for (const k of kinds) [k.near, k.middle, k.card].forEach((c, w) => { if (!c?.count || !c.list[0].parent.visible) return; triangles += c.count * k.triangles[w]; copies += c.count; for (const m of c.list) if (m.count) draws += Math.max(1, m.geometry.groups.length) }); return { species: grown, copies, triangles, draws, ms: Math.round(ms) } },
    dispose() { for (const k of kinds) { for (const c of [k.near, k.middle, k.card]) c?.dispose(); k.pic?.dispose() } },
  }
}

/** Grass over the green ground: the library's own turf (turf.js), standing on this land and only where it is green. */
export function createWorldTurf(plan, { quality }) {
  const c = plan.climate.colours, cell = 2, N = Math.round(plan.size / cell) + 1, half = plan.size / 2, data = new Float32Array(N * N * 4).fill(-60), t = new THREE.DataTexture(data, N, N, THREE.RGBAFormat, THREE.FloatType); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; t.name = 'land height'
  const read = xz => { const g = xz.add(half).div(cell).clamp(0, N - 1.001).toVar(), i = g.floor().toVar(), f = g.sub(i).toVar(), q = (a, b) => textureLoad(t, ivec2(i.add(vec2(a, b)))); return mix(mix(q(0, 0), q(1, 0), f.x), mix(q(0, 1), q(1, 1), f.x), f.y) }
  const w = plan.climate.lush, turf = alienTurf({ ground: Fn(([xz]) => read(xz).x), slope: Fn(([xz]) => read(xz).yz), density: Math.min(1, 0.35 + w * 0.65), height: 0.24 + 0.4 * w, style: plan.tag === 'cold' || plan.tag === 'fire' ? 1 : plan.world.surface === 'jungle' ? 2 : 0 }); turf.group.name = 'turf'
  const base = new THREE.Color(c.green), tip = new THREE.Color(c.green2); turf.uniforms.baseCol.value.copy(base).multiplyScalar(0.75); turf.uniforms.tipCol.value.copy(tip).multiplyScalar(1.05); turf.uniforms.glowCol.value.set(c.glow).multiplyScalar(0.16)
  if (quality.turf < 1) turf.group.children[2].visible = false; let row = 0, done = false; const cx = Math.round((plan.spawn.z + half) / cell)
  /** Fills the map of heights a few rows at a time, from where you arrive outwards. */
  function bake(budget) {
    if (done) return true; const from = performance.now()
    while (performance.now() - from < budget) { const j = cx + (row & 1 ? -(row + 1 >> 1) : row >> 1); row++; if (row > N * 2 + 2) { done = true; break } if (j < 0 || j >= N) continue; const z = j * cell - half
      for (let i = 0; i < N; i++) { const x = i * cell - half, h = plan.height(x, z), l = plan.water(x, z), sl = plan.slope(x, z), g = plan.ground(x, z, h, sl, false), ok = g[1] * (1 - g[3]) * (1 - g[2]) * (1 - g[5]) > 0.3 && !(l !== null && l > h - 0.12) && sl < 0.8, o = (j * N + i) * 4; data[o] = ok ? h - 0.03 : h - 1.3; data[o + 1] = data[o + 2] = 0; data[o + 3] = 1 } }
    t.needsUpdate = true; return done
  }
  return { group: turf.group, bake, update(camera) { turf.update(camera) }, uniforms: turf.uniforms, dispose() { turf.dispose(); t.dispose() } }
}
