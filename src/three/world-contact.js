// Where things meet the ground: a small picture of the forty metres round you says how dark it is under each plant and stone and where small things gather, and the land reads it
// (landMaterial.foot); and the small things themselves: pebbles, chips, twigs, bones or beads of the ground library, thick where the plan gathers them.
import * as THREE from 'three/webgpu'
import { attribute, cameraViewMatrix, mix, normalGeometry, positionGeometry, smoothstep, vec4 } from 'three/tsl'
import { smooth } from '../core/math.js'
import { GROUNDS, looseMesh } from '../ground/index.js'
import { noise2, rand2 } from '../world/noise2.js'
import { boulderMesh } from '../world/marks.js'
import { ROW } from '../world/index.js'
import { FOOT, geometryOf, landMaterial } from './world-ground.js'
import { placeOf } from './world-plants.js'

const RES = 256, CELL = FOOT / RES
/** The picture under your feet: { update(camera), at(x, z) }. life: createWorldPlants' answer; marks: the landmarks' built meshes, [{ position }]. */
export function createContact(plan, material, life, marks = [], stones = () => null) {
  const shown = new Uint8Array(RES * RES * 4), data = new Uint8Array(RES * RES * 4), map = new THREE.DataTexture(shown, RES, RES), centre = new THREE.Vector2(), drawn = material.foot.centre.value, last = { x: 1e9, z: 1e9, n: -1 }, feet = []; map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true; material.foot.map.value.dispose(); material.foot.map.value = map; const gathered = new Map()
  // Great stones: every point of theirs near the ground darkens it, so an arch stands on its feet whatever its shape.
  for (const d of marks) for (let i = 0; i < d.position.length; i += 3) { const x = d.position[i], y = d.position[i + 1], z = d.position[i + 2], over = y - plan.height(x, z); if (over > -1.5 && over < 0.9) feet.push([x, z]) }
  function splat(x, z, r, dark) {
    const i0 = Math.max(0, Math.floor((x - r - centre.x) / CELL + RES / 2)), i1 = Math.min(RES - 1, Math.ceil((x + r - centre.x) / CELL + RES / 2)), j0 = Math.max(0, Math.floor((z - r - centre.y) / CELL + RES / 2)), j1 = Math.min(RES - 1, Math.ceil((z + r - centre.y) / CELL + RES / 2))
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + 0.5 - RES / 2) * CELL + centre.x - x, (j + 0.5 - RES / 2) * CELL + centre.y - z) / r; if (d >= 1) continue; const k = (j * RES + i) * 4, v = dark * (1 - d * d) ** 1.5; data[k] = 255 - (255 - data[k]) * (1 - v) }
  }
  /** Paints beside the picture shown, a strip at a time, and changes over when it is done, so no frame waits for it. */
  let brush = null; function* paint(x, z) {
    const step = CELL * 8; centre.set(Math.round(x / step) * step, Math.round(z / step) * step); data.fill(0); const half = FOOT / 2
    // Gathering changes slowly, so it is asked every fourth point and remembered.
    const n = RES / 4, s = CELL * 4, g = new Float32Array((n + 1) * (n + 1)); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = Math.round((centre.x - half) / s) + i, Z = Math.round((centre.y - half) / s) + j, k = (X + 32768) * 65536 + Z + 32768; let v = gathered.get(k); if (v === undefined) gathered.set(k, v = plan.gather(X * s, Z * s)); g[j * (n + 1) + i] = v; if ((i & 15) === 0) yield }
    if (gathered.size > 40000) gathered.clear()
    for (let j = 0; j < RES; j++) for (let i = 0; i < RES; i++) { const a = i / 4, b = j / 4, I = Math.floor(a), J = Math.floor(b), u = a - I, v = b - J, q = J * (n + 1) + I; data[(j * RES + i) * 4 + 1] = 255 * ((g[q] * (1 - u) + g[q + 1] * u) * (1 - v) + (g[q + n + 1] * (1 - u) + g[q + n + 2] * u) * v); if (i === RES - 1 && j % 16 === 0) yield }
    // A dark close round the foot and a fainter one as wide as the crown of what is low.
    life?.each(centre.x - half, centre.y - half, centre.x + half, centre.y + half, (k, W, o) => { const f = W[o + 4] / k.s.scale, L = k.s.layer, foot = Math.max(0.1, k.s.foot * f), wide = L === 0 ? foot * 3 + 0.5 : Math.min(1.4, k.s.radius * f * (L === 3 ? 1.15 : 1)); splat(W[o], W[o + 2], foot * 1.5 + 0.16, 0.8); splat(W[o], W[o + 2], Math.max(0.25, wide), L === 3 ? 0.6 : 0.42) }); yield
    stones()?.each((X, Z, r) => { if (Math.abs(X - centre.x) < half && Math.abs(Z - centre.y) < half) { splat(X, Z, r * 1.25 + 0.1, 0.75); splat(X, Z, r * 2.2 + 0.12, 0.3) } })
    for (const [X, Z] of feet) if (Math.abs(X - centre.x) < half + 2 && Math.abs(Z - centre.y) < half + 2) splat(X, Z, 1.7, 0.4); yield; shown.set(data); drawn.set(centre.x, centre.y); map.needsUpdate = true
  }
  return {
    map, memory: RES * RES * 4, touch() { last.x = 1e9; brush = null },
    /** budget: milliseconds it may take now. */
    update(camera, budget = 1.5) {
      const { x, z } = camera.position, n = life?.asked() ?? 0, moved = Math.hypot(x - last.x, z - last.z), from = performance.now()
      if (!brush && (moved > 4 || n !== last.n && !(moved < 0.5 && life.busy()))) { Object.assign(last, { x, z, n }); brush = paint(x, z) }
      while (brush) { if (brush.next().done) brush = null; if (performance.now() - from > budget) break }
    },
    at(x, z) { const i = Math.floor((x - drawn.x) / CELL + RES / 2), j = Math.floor((z - drawn.y) / CELL + RES / 2), k = (j * RES + i) * 4; return i < 0 || j < 0 || i >= RES || j >= RES ? [0, 0] : [shown[k] / 255, shown[k + 1] / 255] }, dispose() { map.dispose() },
  }
}

/** What a ground sheds that is no stone, metres least and most. Stones are the world's own rock (stoneMesh). */
const SIZES = { twig: [0.16, 0.5], shell: [0.05, 0.16], bone: [0.12, 0.42], tuft: [0.08, 0.2], stalk: [0.1, 0.24] }
/** Three broken stones about a metre across, their top side mossy where the world is green: { position, normal, ground, extra, index }. squat, long: how flat and how drawn out. */
export function stoneMesh(seed, { squat = 0.7, long = 1.2, green = 0.4, snow = 0 } = {}) {
  const d = boulderMesh(0, 0, 0, 0.5, 0.5 * squat, { seed, green, snow }), P = d.position; for (let i = 0; i < P.length; i += 3) { P[i] *= long; const y = P[i + 1] / (0.5 * squat); d.extra[i / 3 * 4] = 0; d.extra[i / 3 * 4 + 3] = 255 * Math.min(1, Math.max(0.3, 0.62 + y * 0.6)) } return d
}
/** What lies about on the ground near you. set: the ground's recipes (groundSet); stone: the land's material, whose rock the stones wear. reach: metres; thick: how many. */
export function createScatter(plan, { set, life, air, stone, sets = false, plain = false, reach = 11, thick = 1, room = 260 }) {
  const group = new THREE.Group(); group.name = 'loose things'; const m = new THREE.MeshStandardNodeMaterial(), T = placeOf(), lit = attribute('light', 'vec2'), S = plan.land.seed + 1300
  m.positionNode = T.mul(vec4(positionGeometry, 1)).xyz; m.normalNode = cameraViewMatrix.mul(vec4(T.mul(vec4(normalGeometry, 0)).xyz, 0)).xyz.normalize(); m.colorNode = vec4(attribute('ink', 'vec3').mul(mix(0.42, 1, smoothstep(-0.25, 0.35, positionGeometry.y))), 1); m.roughnessNode = lit.y; m.emissiveNode = attribute('ink', 'vec3').mul(lit.x).mul(1.2)
  const kinds = [], add = (geometry, material, shape, room) => { const k = life.crowd(geometry, room, material); k.mesh.name = `${shape} on the ground`; k.shape = shape; group.add(k.mesh); kinds.push(k); return k }
  // Stones: the world's rock, broken, worn and slabby, with the baked rock laid on and sunk into the ground by a third or more.
  const rough = landMaterial(air, { sets, plain, like: stone, copies: { matrix: T } }), coat = { green: plan.climate.lush * 0.8, snow: plan.climate.snow * 0.8 }
  for (const [i, o] of [{ squat: 0.78, long: 1.1 }, { squat: 0.95, long: 1 }, { squat: 0.42, long: 1.45 }].entries()) add(geometryOf(stoneMesh(S + i * 13, { ...o, ...coat })), rough, 'stone', Math.round(room * 0.5))
  // And the two things its grounds shed most that are no stones.
  const seen = new Set(); for (const k of ['flat', 'patch', 'slope', 'low']) for (const [shape] of set[k] ? GROUNDS[set[k].kind].loose : []) if (SIZES[shape] && !seen.has(shape) && seen.size < 2) {
    seen.add(shape); const d = looseMesh(shape, set[k], seen.size), g = new THREE.BufferGeometry(), a = (n, v, e) => g.setAttribute(n, new THREE.BufferAttribute(v, e)); a('position', d.position, 3); a('normal', d.normal, 3); a('ink', d.colour, 3); a('light', d.light, 2); g.setIndex(new THREE.BufferAttribute(d.index, 1)); if (d.thin) m.side = THREE.DoubleSide; add(g, m, shape, Math.round(room * 0.6)).size = SIZES[shape]
  }
  const TILE = 3, tiles = new Map(), last = { x: 1e9, z: 1e9, a: 9, b: 9 }, look = new THREE.Vector3(); let clock = 0
  function fill(I, J) {
    const n = Math.round(12 * Math.sqrt(thick)), s = TILE / n, out = []; for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const i = I * n + a, j = J * n + b, v = rand2(i, j, S), x = (i + rand2(i, j, S + 1)) * s, z = (j + rand2(i, j, S + 2)) * s; if (v > 0.95) continue
      const e = plan.trail(x, z), g = plan.gather(x, z), u = rand2(i, j, S + 3), w = rand2(i, j, S + 4), other = kinds.length > 3 && w > 0.62, l = plan.water(x, z), h = plan.height(x, z), d = 0.12; if (l !== null && l > h + 0.12) continue
      const lean = [(plan.height(x - d, z) - plan.height(x + d, z)) / d / 2, (plan.height(x, z - d) - plan.height(x, z + d)) / d / 2]
      if (other) { if (v > 0.03 + 0.7 * g ** 1.6) continue; const k = 3 + (w > 0.81 && kinds.length > 4 ? 1 : 0), [a, b] = kinds[k].size, size = a + (b - a) * u ** 2.2; out.push(k, x, h - size * 0.1, z, size, rand2(i, j, S + 5) * 6.283, ...lean); continue }
      // Few large, many small, as a hammer breaks them: twice the size, a third as many. The large ones start a group, and small ones lie in its lee.
      if (v > 0.07 + 1.15 * g ** 1.4 * Math.max(0.12, 0.42 + noise2(x / 1.3, z / 1.3, S + 8))) continue; const size = Math.min(e > 0.6 ? 0.12 : e > 0.25 ? 0.4 : 0.85, 0.075 * (1 - u * 0.985) ** -0.62), sunk = 0.3 + 0.25 * rand2(i, j, S + 6), k = Math.floor(w / 0.62 * 3) % 3; out.push(k, x, h + size * [0.39, 0.47, 0.21][k] * (1 - sunk * 2), z, size, rand2(i, j, S + 5) * 6.283, lean[0] * 0.7 + (rand2(i, j, S + 7) - 0.5) * 0.5, lean[1] * 0.7 + (rand2(i, j, S + 9) - 0.5) * 0.5)
    } const q = { rows: new Float32Array(out), used: clock }; tiles.set(`${I},${J}`, q); return q
  }
  const up = new THREE.Vector3(0, 1, 0), lean = new THREE.Vector3(), Q = new THREE.Quaternion(), R = new THREE.Quaternion()
  function update(camera, budget = 2) {
    clock++; const { x, z } = camera.position, r = Math.ceil(reach / TILE), I = Math.floor(x / TILE), J = Math.floor(z / TILE), near = [], from = performance.now(); let fresh = 0, left = 0
    const all = []; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const d = Math.hypot((I + a + 0.5) * TILE - x, (J + b + 0.5) * TILE - z); if (d < reach + TILE * 0.7) all.push([d, I + a, J + b]) } all.sort((a, b) => a[0] - b[0])
    for (const [, i, j] of all) { let q = tiles.get(`${i},${j}`); if (!q) { if (fresh && performance.now() - from > budget) { left++; continue } q = fill(i, j); fresh++ } q.used = clock; near.push(q) }
    // Only what lies before you: a wide wedge, so turning a little shows no gaps.
    camera.getWorldDirection(look); const flat = Math.hypot(look.x, look.z), a = look.x / (flat || 1), b = look.z / (flat || 1), wide = flat < 0.5 ? -2 : Math.cos(Math.min(3.1, Math.atan(Math.tan((camera.fov ?? 55) * Math.PI / 360) * Math.max(0.6, camera.aspect ?? 1)) / flat + 0.35))
    if (!fresh && Math.hypot(x - last.x, z - last.z) < 0.8 && a * last.a + b * last.b > 0.985 && last.keep === api.keep) return left; const keep = api.keep; Object.assign(last, { x, z, a, b, keep }); const count = kinds.map(() => 0)
    for (const { rows: W } of near) for (let o = 0; o < W.length; o += 8) { const k = kinds[W[o]], n = count[W[o]]; if (n >= k.room) continue; const d = Math.hypot(W[o + 1] - x, W[o + 3] - z), s = W[o + 4] * smooth(reach, reach * 0.7, d) * (keep >= 1 ? 1 : Math.min(1, Math.max(0, (keep * 1.2 - W[o + 5] * 97.31 % 1) * 5))); if (s < 0.02 || d > 1.5 && (W[o + 1] - x) * a + (W[o + 3] - z) * b < wide * d) continue; count[W[o]]++; Q.setFromAxisAngle(up, W[o + 5]).premultiply(R.setFromUnitVectors(up, lean.set(W[o + 6], 1, W[o + 7]).normalize())); k.rows.array.set([W[o + 1], W[o + 2], W[o + 3], s, Q.x, Q.y, Q.z, Q.w], n * 8) }
    kinds.forEach((k, i) => { k.count = count[i]; k.mesh.geometry.instanceCount = count[i]; k.mesh.visible = count[i] > 0; k.rows.clearUpdateRanges(); k.rows.addUpdateRange(0, count[i] * 8); k.rows.needsUpdate = true }); if (tiles.size > 700) for (const [k, q] of tiles) if (clock - q.used > 200) tiles.delete(k); return left
  }
  /** Tells of the stones large enough to darken the ground: each(x, z, radius). */
  const each = tell => { for (const q of tiles.values()) if (clock - q.used < 90) for (let o = 0, W = q.rows; o < W.length; o += 8) if (W[o] < 3 && W[o + 4] > 0.13) tell(W[o + 1], W[o + 3], W[o + 4] * 0.5) }
  const api = { keep: 1, group, update, kinds, each, stats: () => kinds.reduce((s, k) => s + k.count * k.triangles, 0), dispose() { for (const k of kinds) k.dispose(); m.dispose(); rough.dispose(); group.removeFromParent() } }; return api
}
