// The plants and stones of a world, drawn. Each species is grown once and drawn at three weights: a light mesh close by, a lighter one
// further off, and pictures of itself on a card (impostor.js) from there to the haze. Each weight is one instanced mesh, so a forest costs a few
// dozen draws however many stand in it. Which plant is drawn how is decided as you walk, by its size on screen.
import * as THREE from 'three/webgpu'
import '../index.js' // so the families are registered
import { attachLenses } from './lens.js'
import { facts, toGeometry } from './plant.js'
import { bakeImpostor, impostorMaterial, whyNotImpostor } from './impostor.js'
import { attribute, cameraViewMatrix, cos, Fn, mat4, mix, normalGeometry, normalViewGeometry, positionGeometry, positionView, sin, smoothstep, texture, uniform, uv, varying, vec2, vec3, vec4 } from 'three/tsl'
import { noiseMaps } from './world-air.js'
import { farMaterial, plantMaterial, world as flora } from './material.js'
import { rand2 } from '../world/noise2.js'
import { LAYERS, ROW } from '../world/index.js'
import { smooth } from '../core/math.js'

// Triangles of the near and middle mesh of a tree, understorey, herb and stone; and metres each layer is drawn to, all times the quality's own numbers.
/** Triangles of a plant of the front row, those set at your feet: it takes the place of the near mesh within FRONT metres. */
const FRONT = 9, FINE = [0, 6500, 4200, 0]
const NEAR = [7000, 2600, 900, 2200], MIDDLE = [1900, 620, 200, 420], FAR = [620, 130, 46, 260], TILE = [96, 80, 80, 64]
/** Room for copies: near, middle, card. */
const ROOM = [[80, 600, 5200], [140, 800, 2600], [420, 900, 2400], [70, 300, 1400]]
const SQUARE = 32
/** Clear glass writes no depth, so it has to be drawn after the water (5, world-ground.js), or a lake behind a glass plant is painted over it and only its rims are left. */
const AFTER_WATER = 5.5

/** Where a copy stands, from the two rows of numbers it brings: place and size, and its turn. */
const rise = uniform(1).onObjectUpdate(({ object }) => object?.userData.rise ?? 1)
export function placeOf() {
  const p = attribute('stand', 'vec4'), q = attribute('spin', 'vec4'), s = p.w.mul(rise), x = q.x, y = q.y, z = q.z, w = q.w
  return mat4(vec4(y.mul(y).add(z.mul(z)).mul(-2).add(1).mul(s), x.mul(y).add(z.mul(w)).mul(2).mul(s), x.mul(z).sub(y.mul(w)).mul(2).mul(s), 0), vec4(x.mul(y).sub(z.mul(w)).mul(2).mul(s), x.mul(x).add(z.mul(z)).mul(-2).add(1).mul(s), y.mul(z).add(x.mul(w)).mul(2).mul(s), 0), vec4(x.mul(z).add(y.mul(w)).mul(2).mul(s), y.mul(z).sub(x.mul(w)).mul(2).mul(s), x.mul(x).add(y.mul(y)).mul(-2).add(1).mul(s), 0), vec4(p.xyz, 1))
}
/** Far plants wear the plain material, which knows nothing of thin films and would leave a dark or grey shimmering plant black: its mean colour over a turn stands in for them, and no metal, as there is no sky for it to give back. A plant with a strong colour of its own keeps it. */
function filmed(m) { const skin = attribute('skin', 'vec4'), facing = normalViewGeometry.z.abs(), hue = vec3(cos(facing.mul(5.1).add(0.4)), cos(facing.mul(5.1).add(2.3)), cos(facing.mul(5.1).add(4.4))).mul(0.3).add(0.42), ink = vec4(m.colorNode), most = ink.x.max(ink.y).max(ink.z), grey = smoothstep(0.6, 0.35, most.sub(ink.x.min(ink.y).min(ink.z)).div(most.max(0.01))), dim = smoothstep(0.2, 0.08, ink.xyz.length()).max(grey), pearl = smoothstep(0.4, 0.95, skin.z).mul(0.62).mul(dim); m.colorNode = vec4(mix(ink.xyz, hue.mul(ink.xyz.length().mul(0.7).add(0.35)), pearl), ink.w); m.metalnessNode = skin.z.mul(mix(0.55, 0.12, dim)); return m }
/** Rain darkens and polishes a plant, snow settles on what faces up. Works on any of the plant materials. */
function weathered(m, air) {
  // Darker where it leaves the ground: light does not get in between a foot and the earth.
  const { wet, snowed } = air.uniforms, low = varying(mix(0.38, 1, smoothstep(-0.02, 0.42, positionGeometry.y.mul(attribute('stand', 'vec4').w))), 'vLow'), up = normalViewGeometry.dot(cameraViewMatrix.mul(vec4(0, 1, 0, 0)).xyz), white = smoothstep(0.2, 0.72, up).mul(snowed).toVar(), ink = vec4(m.colorNode).mul(vec4(low, low, low, 1)); m.colorNode = vec4(mix(ink.xyz.mul(wet.mul(0.3).oneMinus()), vec3(0.86, 0.91, 0.95), white), ink.w)
  // Light that comes through a skin is for plants near by: a wood of them against the sun would be one white sheet.
  if (m.thicknessColorNode) m.thicknessColorNode = m.thicknessColorNode.mul(mix(1, 0.3, smoothstep(9, 34, positionView.length())))
  if (m.roughnessNode) m.roughnessNode = mix(m.roughnessNode.mul(wet.mul(0.5).oneMinus()), 0.8, white); return m
}

/** The height of a low plant, or a good half of its width where that is more. */
export const spreadOr = (high, { min, max }) => Math.max(high, Math.max(max[0] - min[0], max[2] - min[2]) * 0.55)

/** How much of its own outline a plant fills, seen from the side, 0..1: a ladder of thin plates little, a round crown nearly all. */
export function fullness({ position: P, index: I, max, min }) {
  let sum = 0; for (const [c, s] of [[1, 0], [0.5, 0.866], [-0.5, 0.866]]) { let lo = 1e9, hi = -1e9, a = 0; for (let i = 0; i < P.length; i += 3) { const x = P[i] * c + P[i + 2] * s; lo = Math.min(lo, x); hi = Math.max(hi, x) } for (let t = 0; t < I.length; t += 3) { const [p, q, r] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], X = i => P[i] * c + P[i + 2] * s; a += Math.abs((X(q) - X(p)) * (P[r + 1] - P[p + 1]) - (X(r) - X(p)) * (P[q + 1] - P[p + 1])) / 4 } sum += a / Math.max(1e-6, (hi - lo) * (max[1] - Math.max(0, min[1]))) / 3 } return Math.min(1, sum)
}

export function createWorldPlants(plan, { renderer = null, quality, air, crew }) {
  const plants = new THREE.Group(), rocks = new THREE.Group(), kinds = [], squares = new Map(), Q = new THREE.Quaternion(), T = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), slant = new THREE.Vector3(), frustum = new THREE.Frustum(), proj = new THREE.Matrix4(), ball = new THREE.Sphere(), mat = new THREE.Matrix4(), at = new THREE.Vector3(), size = new THREE.Vector3()
  plants.name = 'plants'; rocks.name = 'rocks'; let ms = 0, grown = 0; const listeners = []
  // One set of materials for every plant of the world: they differ in numbers, not in program, so a new species costs no new shader.
  const foot = attribute('stand', 'vec4'), copy = { packed: true, matrix: placeOf(), phase: foot.x.mul(0.37).add(foot.z.mul(0.61)).fract().mul(40) }, full = ['solid', 'thin', 'glass'].map(k => weathered(plantMaterial(k, false, copy), air)), light = quality.plain ? [0, 1, 2].map(() => null).fill(weathered(filmed(farMaterial(copy)), air)) : full
  /** Copies of one mesh in one draw. */
  function crowd(d, materials, room) {
    const from = d.isBufferGeometry ? d : toGeometry(d), g = new THREE.InstancedBufferGeometry(), rows = new THREE.InstancedInterleavedBuffer(new Float32Array(room * 8), 8).setUsage(THREE.DynamicDrawUsage)
    for (const k in from.attributes) g.setAttribute(k, from.attributes[k]); g.setIndex(from.index); for (const q of from.groups) g.addGroup(q.start, q.count, q.materialIndex); g.setAttribute('stand', new THREE.InterleavedBufferAttribute(rows, 4, 0)); g.setAttribute('spin', new THREE.InterleavedBufferAttribute(rows, 4, 4)); g.instanceCount = 0
    const mesh = new THREE.Mesh(g, materials); mesh.frustumCulled = false; mesh.visible = false; mesh.receiveShadow = !quality.plain; mesh.renderOrder = AFTER_WATER; if (d.genome) mesh.userData.plant = facts(d); mesh.userData.rows = rows
    return { mesh, rows, room, count: 0, triangles: from.index.count / 3, dispose() { mesh.removeFromParent(); g.dispose() } }
  }

  /** Black holes and lenses bend what is behind them, which takes a copy of the frame: only the nearest few plants that carry one get theirs. */
  function holesOf(d, most) {
    const o = new THREE.Object3D(); Object.assign(o, { isInstancedMesh: true, instanceMatrix: { array: new Float32Array(most * 16) }, count: 0, most, name: 'lenses' }); o.userData.plant = facts(d); attachLenses(o, d.lenses, Array.from({ length: most }, () => new THREE.Matrix4().makeScale(0, 0, 0))); return o
  }
  const staged = new Set(plan.elders.filter(e => e.staged).map(e => e.species).filter(i => FINE[plan.species[i].layer]))
  /** What the crew is asked to grow for a species. */
  const jobOf = s => ({ job: 'plant', genome: s.genome, detail: s.layer === 0 ? 0.22 : 0.16, near: Math.round(NEAR[s.layer] * quality.mesh), middle: Math.round(MIDDLE[s.layer] * quality.mesh), great: plan.elders.some(e => e.species === s.id && !e.isle && !e.staged) ? Math.round(26000 * quality.mesh) : staged.has(s.id) ? Math.round(FINE[s.layer] * Math.max(0.8, quality.mesh)) : 0, fine: s.layer === 0 || s.layer === 3 ? 0.4 : 0.26 })
  /** Takes a grown species in and makes its weights. live: it rises out of the ground instead of being there at once. */
  function add(s, { raw, near, middle, full: great }, live = false) {
    const from = performance.now(), L = s.layer, group = L === 3 ? rocks : plants, q = quality, own = ROOM[L][2], high = raw?.top ?? (near.max[1] > 0.02 ? near.max[1] : near.height), real = L === 1 || L === 2 ? spreadOr(high, near) : high
    // It stands in the plan by the height it was cast with, whatever its genes made of it; what sprawls, by its spread, or it would lie across the path.
    const k = { s, data: near, fix: Math.min(2, Math.max(0.3, s.height / s.scale / real)), height: s.height, hand: middle.triangles > MIDDLE[L] * 3 ? 0.13 : 0.1, lens: near.lenses?.length && q.lenses ? holesOf(near, q.lenses) : null, age: live ? 0 : 1, near: crowd(near, full, ROOM[L][0]), middle: crowd(middle, L < 2 ? [full[0], full[1], light[2]] : light, ROOM[L][1]), card: null, great: great && crowd(great, full, staged.has(s.id) ? 14 : 4), front: staged.has(s.id), close: q.plain && near.index.length > (near.solidCount + near.thinCount) * 1.05 ? Math.min(0.8, q.near) : q.near, lists: [[], [], [], []], stems: L === 0 ? (f => f < 0.22 ? 3 : f < 0.36 ? 2 : 1)(fullness(near)) : 1 }
    if (own && renderer && q.cards && !whyNotImpostor(near)) { const pic = bakeImpostor(renderer, near, { views: q.views, tile: Math.max(32, Math.round(TILE[L] * q.cards / 16) * 16), supersample: 2, blend: q.blend, depth: q.deep, edges: 'cut' }); k.card = crowd(pic.geometry, impostorMaterial(pic, copy), own); k.card.mesh.userData.plant = facts(near); k.pic = pic }
    k.all = [k.near, k.middle, k.card, k.great]; k.all.forEach((c, w) => { if (!c) return; c.mesh.name = `${s.genome.name?.common ?? s.family} ${['near', 'middle', 'far', 'great'][w]}`; c.mesh.castShadow = w === 0 || w === 3 ? q.shadows > 0 : w === 1 && q.shadows > 1 && L !== 2; c.mesh.userData.rise = live ? 0.02 : 1; group.add(c.mesh) }); if (k.lens) group.add(k.lens)
    kinds.push(k); grown++; ms += performance.now() - from; dirty = true; for (const h of listeners) h(k.near.mesh, s, k); return k
  }

  // What stands in each square of ground is asked of the plan once and kept while it is near.
  const askOf = (L, i, j) => { const key = `${L},${i},${j}`; let q = squares.get(key); if (q === undefined) return null; q.used = clock; return q }
  let clock = 0, dirty = true; const last = { x: 1e9, z: 1e9, y: 0, d: new THREE.Vector3() }, dir = new THREE.Vector3(), isles = plan.elders.filter(e => e.isle)
  function fill(L, i, j) { const rows = plan.instances(i * SQUARE, j * SQUARE, (i + 1) * SQUARE, (j + 1) * SQUARE, [L]), q = { rows, used: clock }; squares.set(`${L},${i},${j}`, q); return q }
  /** Squares still to ask for, nearest first. */
  function missing(x, z) { const out = []; for (let L = 0; L < 4; L++) { const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const d = Math.hypot(a, b) * SQUARE; if (d < r + SQUARE && !squares.has(`${L},${I + a},${J + b}`)) out.push([d + L * 12 + (L === 0 ? 0 : 10), L, I + a, J + b]) } } return out.sort((a, b) => a[0] - b[0]) }

  /** Keeps to the budget of triangles: over it, the meshes that show least for what they cost become the next lighter kind, until the rest fits. Nothing you stand close to becomes a picture, and what fills a third of the view keeps its own skin. */
  function thin(lens) {
    if (thinTo(lens, 0.3, 7)) return
    // Still too much: second stems go first.
    for (const k of kinds) if (k.stems > 1) k.lists = k.lists.map(l => l.filter(q => !q[3]))
    // Then the front row gives up its finest meshes but for the nearest, and what is large may step down as well.
    for (const k of kinds) if (k.front && k.great) { const far = k.lists[3].filter(q => q[0] > 4); k.lists[3] = k.lists[3].filter(q => q[0] <= 4); k.lists[0].push(...far) }
    if (!thinTo(lens, 0.75, 3.5) && quality.budget < 120000) thinTo(lens, 2, 2)
  }
  /** One pass: what is taller than `large` of the view, or of the front row and nearer than `close`, is left alone. Says whether the rest fits. */
  function thinTo(lens, large, close) {
    let sum = 0; const list = []; for (const k of kinds) k.lists.forEach((l, w) => { const c = k.all[w]; if (!c) return; sum += l.length * c.triangles; if (w > 1 || !k.all[w + 1]) return; const saves = c.triangles - k.all[w + 1].triangles; if (saves > 60) for (const q of l) { const big = k.height * q[1][q[2] + 4] / k.s.scale * lens / Math.max(0.5, q[0]); if (w === 0 ? big < large : big < 0.17) list.push([big / saves, k, w, q, saves]) } })
    if (sum <= quality.budget) return true; list.sort((a, b) => a[0] - b[0]); const moved = new Map()
    for (const [, k, w, q, saves] of list) { if (sum <= quality.budget) break; if (w === 0 && q[0] < (k.front ? close : 3)) continue; sum -= saves; const key = k.lists[w]; (moved.get(key) ?? moved.set(key, new Set()).get(key)).add(q); k.lists[w + 1].push(q) }
    for (const k of kinds) for (let w = 0; w < 2; w++) { const gone = moved.get(k.lists[w]); if (gone) k.lists[w] = k.lists[w].filter(q => !gone.has(q)) } return sum <= quality.budget
  }
  function place(camera) {
    const { x, y, z } = camera.position, by = []; for (const k of kinds) { by[k.s.id] = k; k.lists = [[], [], [], []] }
    camera.updateMatrixWorld(); proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(proj); const lens = 1 / Math.tan((camera.fov ?? 50) * Math.PI / 360) / 2.1
    for (let L = 0; L < 4; L++) {
      const r = FAR[L] * quality.reach, R = Math.ceil(r / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE)
      for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) {
        const q = askOf(L, I + a, J + b); if (!q || !q.rows.length) continue; const W = q.rows, mx = (I + a + 0.5) * SQUARE, mz = (J + b + 0.5) * SQUARE
        // A whole square behind you is passed over at once.
        if (Math.hypot(mx - x, mz - z) > SQUARE * 1.6) { ball.center.set(mx, W[1] + 10, mz); ball.radius = SQUARE + 24; if (!frustum.intersectsSphere(ball)) continue }
        for (let o = 0; o < W.length; o += ROW) {
          const k = by[W[o + 7]]; if (!k) continue; const dx = W[o] - x, dz = W[o + 2] - z, dy = W[o + 1] - y, tall = k.height * W[o + 4] / k.s.scale, d = Math.hypot(dx, dz, dy), edge = r * (tall > k.height * 1.6 ? 1.5 : 1); if (d > edge) continue
          ball.center.set(W[o], W[o + 1] + tall * 0.5, W[o + 2]); ball.radius = tall * 1.1 + 4 + d * 0.05; if (d > 14 && !frustum.intersectsSphere(ball)) continue // a margin, so turning a little shows no gaps
          const big = tall * lens / Math.max(0.5, d), at = k.great && (k.front ? d < FRONT * k.close && big > 0.1 : tall > k.height * 1.6 && big > 0.16) ? 3 : big > 0.42 / k.close ? 0 : big > (k.card ? k.hand : 0) ? 1 : 2; for (let n = 0; n < (tall > k.height * 1.6 ? 1 : k.stems); n++) k.lists[at].push([d, W, o, n]) // what fills little of its outline grows with more than one stem
        }
      }
    }
    // The front row has room for so many: the nearest get it, the rest are near ones.
    for (const k of kinds) if (k.great && k.lists[3].length > k.great.room) { k.lists[3].sort((a, b) => a[0] - b[0]); k.lists[0].push(...k.lists[3].splice(k.great.room)) }
    thin(lens)
    for (const k of kinds) {
      const L = k.s.layer, r = FAR[L] * quality.reach
      for (let w = 0; w < 4; w++) {
        const c = k.all[w], list = k.lists[w]; if (!c) continue; if (list.length > c.room) { list.sort((a, b) => a[0] - b[0]); if (w < 2 && k.all[w + 1]) k.lists[w + 1].push(...list.splice(c.room)); else list.length = c.room }
        const A = c.rows.array; c.count = list.length
        for (let j = 0, i = 0; j < list.length; j++, i += 8) {
          const [d, W, o, n] = list[j]; let s = W[o + 4] * k.fix * (n ? 0.94 - n * 0.09 : 1); if (L > 0) s *= smooth(r, r * 0.8, d) * 0.9 + 0.1; T.setFromUnitVectors(up, slant.set(-W[o + 5], 1, -W[o + 6]).normalize()); Q.setFromAxisAngle(up, W[o + 3] + n * 2.1).premultiply(T)
          A[i] = W[o]; A[i + 1] = W[o + 1]; A[i + 2] = W[o + 2]; A[i + 3] = s; A[i + 4] = Q.x; A[i + 5] = Q.y; A[i + 6] = Q.z; A[i + 7] = Q.w
        }
        if (k.lens && w === 0) { const near = list.map((q, j) => [q[0], j]).sort((a, b) => a[0] - b[0]).slice(0, k.lens.most), B = k.lens.instanceMatrix.array; near.forEach(([, j], n) => { const i = j * 8; mat.compose(at.set(A[i], A[i + 1], A[i + 2]), Q.set(A[i + 4], A[i + 5], A[i + 6], A[i + 7]), size.setScalar(A[i + 3])).toArray(B, n * 16) }); k.lens.count = near.length; k.lens.visible = near.length > 0 }
        c.mesh.geometry.instanceCount = c.count; c.mesh.visible = c.count > 0; if (c.count) { c.rows.clearUpdateRanges(); c.rows.addUpdateRange(0, c.count * 8); c.rows.needsUpdate = true }
      }
    }
  }
  function update(camera, dt = 0, budget = 4) {
    clock++; const { x, y, z } = camera.position, from = performance.now(); let new_ = 0; const todo = missing(x, z); for (const [, L, i, j] of todo) { if (performance.now() - from > budget) break; fill(L, i, j); new_++ }
    camera.getWorldDirection(dir); if (new_ && clock % 8 === 0 || todo.length === new_ && new_ || dirty || Math.hypot(x - last.x, z - last.z) > 1.5 || Math.abs(y - last.y) > 2 || dir.dot(last.d) < 0.992) { place(camera); last.x = x; last.z = z; last.y = y; last.d.copy(dir); dirty = false }
    for (const k of kinds) if (k.age < 1) { k.age = Math.min(1, k.age + dt / 1.6); const e = 1 - (1 - k.age) ** 3; for (const c of k.all) if (c) c.mesh.userData.rise = 0.02 + 0.98 * e; if (k.lens) k.lens.userData.plant.age = e }
    if (squares.size > 9000) for (const [key, q] of squares) if (clock - q.used > 600) squares.delete(key)
    return todo.length - new_
  }
  /** The nearest plants of the given kinds: [{ k, row, at, d }], for effects that need to know where one stands. */
  function nearest(ok, x, z, reach, most) { const out = []; for (let L = 0; L < 4; L++) { const R = Math.ceil(reach / SQUARE), I = Math.floor(x / SQUARE), J = Math.floor(z / SQUARE); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const W = squares.get(`${L},${I + a},${J + b}`)?.rows; if (W) for (let o = 0; o < W.length; o += ROW) { const k = kinds.find(k => k.s.id === W[o + 7]); if (!k || !ok(k)) continue; const d = Math.hypot(W[o] - x, W[o + 2] - z); if (d < reach) out.push({ k, d, key: `${W[o]},${W[o + 2]}`, row: W.subarray(o, o + ROW) }) } } } return out.sort((a, b) => a.d - b.d).slice(0, most) }
  return {
    plants, rocks, kinds, add, jobOf, crowd: (d, room, material = light) => crowd(d, material, room), update, asked: () => squares.size + kinds.length * 1e6, busy: () => kinds.length < plan.species.length,
    /** Tells of everything that stands in a rectangle, as far as it has been asked for: each(k, row, at). */
    each(x0, z0, x1, z1, tell) { const by = []; for (const k of kinds) by[k.s.id] = k; for (let L = 0; L < 4; L++) for (let j = Math.floor(z0 / SQUARE); j * SQUARE < z1; j++) for (let i = Math.floor(x0 / SQUARE); i * SQUARE < x1; i++) { const W = squares.get(`${L},${i},${j}`)?.rows; if (W) for (let o = 0; o < W.length; o += ROW) if (by[W[o + 7]] && W[o] > x0 && W[o] < x1 && W[o + 2] > z0 && W[o + 2] < z1) tell(by[W[o + 7]], W, o) } }, nearest, materials: [...new Set([...full, ...light])], casts(level) { quality.shadows = level; for (const k of kinds) k.all.forEach((c, w) => { if (c) c.mesh.castShadow = w === 0 || w === 3 ? level > 0 : w === 1 && level > 1 && k.s.layer !== 2 }) }, touch: () => { dirty = true }, on: f => { listeners.push(f); for (const k of kinds) f(k.near.mesh, k.s, k) },
    stats: () => { let triangles = 0, copies = 0, draws = 0; for (const k of kinds) k.all.forEach(c => { if (!c?.count || !c.mesh.parent?.visible) return; triangles += c.count * c.triangles; copies += c.count; draws += Math.max(1, c.mesh.geometry.groups.length) }); return { species: grown, copies, triangles, draws, ms: Math.round(ms) } },
    dispose() { for (const k of kinds) { for (const c of k.all) c?.dispose(); k.card?.mesh.material.dispose(); k.pic?.dispose(); k.lens?.children.forEach(m => m.geometry.dispose()); k.lens?.removeFromParent() } for (const m of new Set([...full, ...light])) m.dispose() },
  }
}

/** What stands in for grass: blades only on Second Earth. Each world has one of the others, a metre tall and round its own foot. far: the lighter one for the ring beyond. */
const COVERS = ['pins', 'loops', 'cups', 'curls', 'plates', 'forks']
function tuftGeometry(kind, far = false) {
  const P = [], N = [], T = [], I = [], TAU = Math.PI * 2, at = (x, y, z, n, k, t) => { P.push(x, y, z); N.push(...n); T.push(k, t); return P.length / 3 - 1 }
  /** A flat ribbon along points [x, y, z], wide across (cx, cz); t runs 0 at the foot to 1. */
  const ribbon = (pts, wide, c, s, t0 = 0, t1 = 1) => { let last = null; pts.forEach(([x, y, z], i) => { const u = i / (pts.length - 1), w = typeof wide === 'function' ? wide(u) : wide, t = t0 + (t1 - t0) * u, a = at(x - s * w, y, z + c * w, [c * 0.4 + s * 0.3, 0.8, s * 0.4 - c * 0.3], -1, t), b = at(x + s * w, y, z - c * w, [c * 0.4 - s * 0.3, 0.8, s * 0.4 + c * 0.3], 1, t); if (last) I.push(last[0], last[1], a, last[1], b, a); last = [a, b] }) }
  const bead = (x, y, z, r) => { const v = [[0, 1, 0], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1], [0, -1, 0]].map(n => at(x + n[0] * r, y + n[1] * r * 1.15, z + n[2] * r, n, 0, n[1] < 0 ? 0.8 : 1)); for (let k = 0; k < 4; k++) { const p = v[1 + k], q = v[1 + (k + 1) % 4]; I.push(v[0], q, p, v[5], p, q) } }
  const n = { blades: 9, pins: 7, loops: 4, cups: 4, curls: 5, plates: 6, forks: 4 }[kind], m = far ? Math.ceil(n * 0.6) : n, fat = far ? 1.7 : 1
  for (let b = 0; b < m; b++) {
    const a = b * 2.4 + 0.6, c = Math.cos(a), s = Math.sin(a), d = 0.08 + 0.3 * ((b * 5) % 7) / 6, tall = 0.55 + 0.45 * ((b * 7) % 5) / 4, X = c * d, Z = s * d
    if (kind === 'blades') { const bend = 0.18 + 0.34 * ((b * 5) % 4) / 3; ribbon([0, 0.33, 0.66, 1].map(t => [c * (d * 0.4 + bend * t * t), tall * (t - 0.08 * t ** 3), s * (d * 0.4 + bend * t * t)]), u => 0.021 * fat * (1 - u ** 1.7), c, s) }
    if (kind === 'pins') { const lean = 0.12 * (b % 3 - 1); ribbon([[X, 0, Z], [X + c * lean, tall, Z + s * lean]], 0.007 * fat, c, s, 0, 0.75); bead(X + c * lean, tall + 0.03, Z + s * lean, (0.035 + 0.03 * (b % 2)) * fat) }
    if (kind === 'loops') { const w = 0.16 + 0.12 * (b % 3) / 2, k = far ? 7 : 14; ribbon(Array.from({ length: k + 1 }, (_, i) => { const q = i / k * Math.PI; return [X * 0.6 - s * Math.cos(q) * w, tall * 0.85 * Math.sin(q) ** 0.8, Z * 0.6 + c * Math.cos(q) * w] }), u => 0.011 * fat * (0.7 + 0.5 * Math.sin(u * Math.PI)), c, s, 0, 1) }
    if (kind === 'cups') { const h = tall * 0.62, R = 0.075 * fat, k = far ? 4 : 6, foot = at(X, 0, Z, [0, 0.4, 0], 0, 0), hole = at(X, h * 0.78, Z, [0, 1, 0], 0, 0.2), rim = Array.from({ length: k }, (_, i) => { const q = i / k * TAU; return at(X + Math.cos(q) * R, h * (1 + 0.12 * (i % 2)), Z + Math.sin(q) * R, [Math.cos(q), 0.5, Math.sin(q)], 0, 1) }); for (let i = 0; i < k; i++) { const p = rim[i], q = rim[(i + 1) % k]; I.push(foot, q, p, hole, p, q) } }
    if (kind === 'curls') { const k = far ? 9 : 18; ribbon(Array.from({ length: k + 1 }, (_, i) => { const u = i / k, q = Math.max(0, u - 0.45) / 0.55 * 5.2, r = 0.13 * (1 - u * 0.55); return u < 0.45 ? [X, tall * 0.7 * u / 0.45, Z] : [X + c * (r - Math.cos(q) * r), tall * 0.7 + Math.sin(q) * r, Z + s * (r - Math.cos(q) * r)] }), u => 0.012 * fat * (1.15 - u * 0.95), c, s) }
    if (kind === 'plates') { const h = tall * 0.5, w = 0.13 * fat, v = [[-0.35, 0], [0.35, 0], [1, 0.55], [0.55, 1], [-0.55, 1], [-1, 0.55]].map(([p, q]) => at(X - s * w * p + c * 0.05 * q, h * q, Z + c * w * p + s * 0.05 * q, [c * 0.7, 0.6, s * 0.7], p, q)); I.push(v[0], v[1], v[2], v[0], v[2], v[5], v[5], v[2], v[3], v[5], v[3], v[4]) }
    if (kind === 'forks') { ribbon([[X, 0, Z], [X, tall * 0.5, Z]], 0.016 * fat, c, s, 0, 0.5); for (const q of [-1, 1]) ribbon([[X, tall * 0.5, Z], [X - s * 0.1 * q, tall * 0.68, Z + c * 0.1 * q], [X - s * 0.11 * q, tall, Z + c * 0.11 * q]], u => 0.015 * fat * (1 - u * 0.5), c, s, 0.5, 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); return g
}
/**
 * What covers the green ground close by: pins, loops, cups, curls, plates or forks in the ground's own colours, thick underfoot and thinner outwards. Placed on the plan like
 * everything else, so they stand on the land exactly, keep off trails and beaches, and grow longer in the shade. (turf.js, the endless carpet
 * for flat fields, numbers its blades in a way that repeats west and north of the middle, so it cannot cover a world with a middle.)
 */
export function createWorldTurf(plan, { quality, air }) {
  const c = plan.climate.colours, { soft } = noiseMaps(), group = new THREE.Group(), kind = plan.omen ? COVERS[plan.land.seed % COVERS.length] : 'blades', head = kind === 'pins' || kind === 'cups', tall = 0.16 + 0.3 * plan.climate.lush; group.name = 'turf'
  const rings = [{ cell: 0.4, from: 0, to: 9, geo: tuftGeometry(kind), wide: 1 }, { cell: 0.95, from: 8, to: 30, geo: tuftGeometry(kind, true), wide: 1.5 }].map(r => ({ ...r, cell: r.cell / Math.sqrt(quality.turf), from: r.from * Math.min(1, quality.turf + 0.25), to: r.to * Math.min(1, quality.turf + 0.25) }))
  const m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), at = attribute('at', 'vec4'), how = attribute('how', 'vec4'), t = uv().y, col = h => { const q = new THREE.Color(h); return vec3(q.r, q.g, q.b) }
  m.positionNode = Fn(() => {
    const a = how.x, C = cos(a), S = sin(a), p = positionGeometry, x = p.x.mul(C).sub(p.z.mul(S)), z = p.x.mul(S).add(p.z.mul(C)), k = how.y, dir = vec2(cos(flora.direction), sin(flora.direction)), wave = sin(at.xz.dot(dir).mul(0.42).sub(flora.time.mul(1.7)).add(how.z.mul(2.4))).mul(0.5).add(0.5).mul(sin(flora.time.mul(3.1).add(how.z.mul(40))).mul(0.25).add(0.85)), push = t.mul(t).mul(flora.strength).mul(wave).mul(0.16)
    return vec3(at.x.add(x.mul(at.w)).add(dir.x.mul(push).mul(k)), at.y.add(p.y.mul(k).mul(push.mul(0.35).oneMinus())), at.z.add(z.mul(at.w)).add(dir.y.mul(push).mul(k)))
  })()
  // The same patches the ground has, so a tuft is the ground's own colour at its foot and a lighter one at its tip.
  const patch = texture(soft, vec2(at.x.mul(0.8).sub(at.z.mul(0.6)), at.x.mul(0.6).add(at.z.mul(0.8))).div(61)).x, tone = mix(col(c.green), col(c.green2), smoothstep(0.38, 0.66, patch.mul(0.85).add(0.07)))
  m.colorNode = vec4(mix(tone.mul(0.32), mix(tone, col(c.green2), 0.45).mul(1.2), smoothstep(0.05, 1, t)).mul(how.z.mul(0.45).add(0.78)).mul(how.w), 1); m.normalNode = cameraViewMatrix.mul(vec4(normalGeometry.normalize(), 0)).xyz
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
      const e = 0.4, dx = (plan.height(x + e, z) - plan.height(x - e, z)) / (2 * e), dz = (plan.height(x, z + e) - plan.height(x, z - e)) / (2 * e), sl = Math.hypot(dx, dz), g = plan.ground(x, z, h, sl, true), v = rand2(I, J, S + 2), lush = g[1] * (1 - g[3]) * (1 - g[2]) * (1 - 0.9 * g[5] ** 1.5) * (0.3 + 0.95 * plan.gather(x, z)); if (lush < 0.18 + 0.5 * v) continue
      out.push(x, h - 0.02 - sl * 0.05, z, v, tall * (0.5 + 0.75 * rand2(I, J, S + 3)) * (0.45 + 0.6 * lush) * (1.35 - 0.35 * g[7]), 0.62 + 0.38 * g[7])
    }
    const q = { rows: new Float32Array(out), used: clock }; tiles.set(`${r.cell},${i},${j}`, q); return q
  }
  function update(camera, budget = 3) {
    clock++; const { x, z } = camera.position, moved = Math.hypot(x - last.x, z - last.z) > 0.8, from = performance.now(); let fresh = 0
    for (const r of rings) { const R = Math.ceil(r.to / SIDE), I = Math.floor(x / SIDE), J = Math.floor(z / SIDE); r.near = []; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const u = Math.max((I + a) * SIDE - x, 0, x - (I + a + 1) * SIDE), v = Math.max((J + b) * SIDE - z, 0, z - (J + b + 1) * SIDE); if (Math.hypot(u, v) > r.to) continue; const key = `${r.cell},${I + a},${J + b}`; let q = tiles.get(key); if (!q) { if (performance.now() - from > budget) { r.late = true; continue } q = fill(r, I + a, J + b); fresh++ } q.used = clock; r.near.push(q) } }
    if (!moved && !fresh && last.keep === api.keep) return; last.x = x; last.z = z; const keep = last.keep = api.keep
    for (const r of rings) {
      const A = r.at.array, B = r.how.array; let n = 0
      for (const { rows: W } of r.near) for (let o = 0; o < W.length && n < r.room; o += 6) { const d = Math.hypot(W[o] - x, W[o + 2] - z); if (d >= r.to || d < r.from) continue; const k = smooth(r.to, r.to * 0.72, d) * (r.from ? smooth(r.from, r.from * 1.25, d) : 1) * (keep >= 1 ? 1 : Math.min(1, Math.max(0, (keep * 1.2 - W[o + 3] * 97.31 % 1) * 5))); if (k < 0.05) continue; A[n * 4] = W[o]; A[n * 4 + 1] = W[o + 1]; A[n * 4 + 2] = W[o + 2]; A[n * 4 + 3] = r.wide * (0.45 + W[o + 4]); B[n * 4] = W[o + 3] * 39.7; B[n * 4 + 1] = W[o + 4] * k * (r.wide > 1 ? 1.1 : 1); B[n * 4 + 2] = W[o + 3]; B[n * 4 + 3] = W[o + 5]; n++ }
      r.mesh.geometry.instanceCount = n; r.mesh.visible = n > 0; for (const q of [r.at, r.how]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true }
    }
    if (tiles.size > 500) for (const [k, q] of tiles) if (clock - q.used > 300) tiles.delete(k)
  }
  /** keep: the share of the tufts that is drawn. */
  const api = { keep: 1, group, update, stats: () => rings.reduce((s, r) => s + r.mesh.geometry.instanceCount * r.geo.index.count / 3, 0), dispose() { for (const r of rings) r.mesh.geometry.dispose(); m.dispose(); group.removeFromParent() } }; return api
}
