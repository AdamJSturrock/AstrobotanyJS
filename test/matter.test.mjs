import test from 'node:test'
import assert from 'node:assert/strict'
import { grow, pose, resolve, PLANETS, randomPlanet, speciesOf, worldOf } from '../src/index.js'
import { PlantMesh } from '../src/core/mesh.js'
import { dials, matter, MATTER } from '../src/parts/matter.js'
import { inspect } from '../tools/check.mjs'
import { joins } from '../tools/joins.mjs'
import { STATES } from '../tools/tears.mjs'

const ZERO = Object.fromEntries(MATTER.map(k => [k, 0])), ALL = { molten: 0.7, frost: 0.8, crystal: 0.7, iridescence: 0.6, bubbly: 0.8, wet: 0.7 }
const plain = (family, seed, detail, genes = {}, edition = 1) => grow({ family, seed, edition, genes: { ...ZERO, ...genes } }, { detail })

test('a plain plant is untouched by the matter pass', () => {
  const m = new PlantMesh(); m.ink([0.2, 0.4, 0.6]).skin(0.3, 0.4, 0.1); m.v(0, 0, 0, 0, 1, 0); m.v(1, 0, 0, 0, 1, 0); m.v(0, 1, 0, 0, 1, 0); m.tri(0, 1, 2)
  const before = [m.inkA.slice(), m.skinA.slice(), m.norA.slice(), m.n, m.solid.length]
  assert.equal(dials(ZERO), null)
  matter({ g: { ...ZERO } }, m)
  assert.deepEqual([m.inkA, m.skinA, m.norA, m.n, m.solid.length], before)
})

test('every dial grows clean, under 15% more triangles at full detail and nearly none at 0.2', () => {
  for (const family of ['lungtree', 'starbloom', 'rosette', 'sporelamp', 'tumbler', 'anemone']) {
    const base = plain(family, 7, 1), low = plain(family, 7, 0.2)
    for (const genes of [...MATTER.map(k => ({ [k]: 1 })), ALL]) {
      const m = plain(family, 7, 1, genes), w = plain(family, 7, 0.2, genes), what = `${family} ${JSON.stringify(genes)}`
      assert.deepEqual(inspect(m), [], what); assert.deepEqual(inspect(w), [], what)
      assert.ok(m.triangles <= base.triangles * 1.15, `${what}: ${m.triangles} vs ${base.triangles}`)
      assert.ok(w.triangles <= low.triangles * 1.02 + 60, `${what} at 0.2: ${w.triangles} vs ${low.triangles}`)
      // The pass only adds: the plant underneath keeps its shape.
      assert.deepEqual(m.position.slice(0, base.count * 3), base.position, what)
    }
  }
})

/** Closest point to p on triangle abc, as barycentric weights. */
function nearestOn(p, a, b, c) {
  const sub = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], dot = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap)
  if (d1 <= 0 && d2 <= 0) return [1, 0, 0]
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return [0, 1, 0]
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); return [1 - v, v, 0] }
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return [0, 0, 1]
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); return [1 - w, 0, w] }
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / ((d4 - d3) + (d5 - d6)); return [0, 1 - w, w] }
  const k = 1 / (va + vb + vc), v = vb * k, w = vc * k; return [1 - v - w, v, w]
}
/** Where each added piece grows from: its first vertex (written at the spot it was planted, buried in it) and the nearest point of
 *  the surface there that moves the same way (same pivot, stem sway and own sway, about as far along; a drop's neck, which sways by
 *  itself from 0, against a spot with no sway of its own). */
function anchors(base, m) {
  const n0 = base.count, P = m.position, R = m.root, B = m.bind, S = m.skin, v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], H = m.height
  const same = (o, i) => [0, 1, 2, 3].every(k => R[o * 4 + k] === R[i * 4 + k]) && B[o * 4] === B[i * 4] && B[o * 4 + 1] === B[i * 4 + 1] && ((B[o * 4 + 2] === B[i * 4 + 2] && B[o * 4 + 3] === B[i * 4 + 3] && Math.abs(S[o * 4 + 3] - S[i * 4 + 3]) < 20) || (!S[i * 4 + 3] && !B[o * 4 + 2]))
  const up = new Int32Array(m.count).map((_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }
  for (let t = 0; t < m.index.length; t += 3) { const [a, b, c] = [m.index[t], m.index[t + 1], m.index[t + 2]]; if (a >= n0) { up[find(a)] = find(b); up[find(b)] = find(c) } }
  const at = new Map(); for (let i = n0; i < m.count; i++) { const k = `${Math.round(P[i * 3] * 1e5)},${Math.round(P[i * 3 + 1] * 1e5)},${Math.round(P[i * 3 + 2] * 1e5)}`; if (at.has(k)) up[find(i)] = find(at.get(k)); else at.set(k, i) } // facets of one crystal
  // Nearest original vertex that moves the same way, through a grid; then the nearest point on the triangles round it.
  const cell = H * 0.02, grid = new Map(), key = (x, y, z) => `${x},${y},${z}`, I = base.index, near = new Map()
  for (let o = 0; o < n0; o++) { const k = key(Math.floor(P[o * 3] / cell), Math.floor(P[o * 3 + 1] / cell), Math.floor(P[o * 3 + 2] / cell)); (grid.get(k) ?? grid.set(k, []).get(k)).push(o) }
  const first = new Map(); for (let i = n0; i < m.count; i++) if (!first.has(find(i))) first.set(find(i), i)
  for (const i of first.values()) {
    const p = v(i), r = find(i), cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell), cz = Math.floor(p[2] / cell)
    for (let dx = -2; dx < 3; dx++) for (let dy = -2; dy < 3; dy++) for (let dz = -2; dz < 3; dz++) for (const o of grid.get(key(cx + dx, cy + dy, cz + dz)) ?? []) {
      if (!same(o, i)) continue; const d = Math.hypot(P[o * 3] - p[0], P[o * 3 + 1] - p[1], P[o * 3 + 2] - p[2]), b = near.get(r); if (!b || d < b.d) near.set(r, { a: i, o, d })
    }
  }
  // Every triangle with a vertex that moves as the piece does, near its nearest such vertex.
  const round = new Map(); for (const { o } of near.values()) round.set(o, [])
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) round.get(I[t + k])?.push(t)
  for (const [o, list] of round) { const more = new Set(list); for (const t of list) for (let k = 0; k < 3; k++) for (const u of round.get(I[t + k]) ?? []) more.add(u); round.set(o, [...more]) }
  const best = new Map()
  for (const [r, { a, o }] of near) for (const t of round.get(o)) {
    const tri = [I[t], I[t + 1], I[t + 2]], w = nearestOn(v(a), v(tri[0]), v(tri[1]), v(tri[2])), q = [0, 1, 2].map(k => w[0] * P[tri[0] * 3 + k] + w[1] * P[tri[1] * 3 + k] + w[2] * P[tri[2] * 3 + k]), d = Math.hypot(P[a * 3] - q[0], P[a * 3 + 1] - q[1], P[a * 3 + 2] - q[2]), b = best.get(r)
    if (!b || d < b.d) best.set(r, { a, tri, w, d })
  }
  return { pieces: new Set(Array.from({ length: m.count - n0 }, (_, k) => find(n0 + k))).size, pairs: [...best.values()] }
}

test('matter rides with what it grows on: moves with it, never comes loose, and comes back to rest', () => {
  for (const [family, seed] of [['starbloom', 3], ['lungtree', 5], ['rosette', 2], ['tumbler', 4], ['anemone', 1], ['sporelamp', 6]]) {
    const base = plain(family, seed, 0.6), m = plain(family, seed, 0.6, ALL), H = m.height, P = m.position, { pieces, pairs } = anchors(base, m)
    assert.ok(m.count > base.count, family + ' grew no matter')
    assert.ok(pairs.length >= pieces * 0.95, `${family}: ${pieces - pairs.length} of ${pieces} added pieces move unlike anything near them`)
    const near = pairs.filter(q => q.d < H * 0.012)
    let moved = 0, worst = 0
    for (const st of STATES) for (const t of st.times) {
      const genes = { ...m.genome.genes, ...st.genes, wave: 0, restless: 0 }, Q = pose({ ...m, genome: { ...m.genome, genes } }, { time: t, follow: false, env: { water: m.water ? 1 : 0, strength: st.wind ?? 0, dir: 0.4, speed: 1 } })
      for (const { a, tri, w } of near) {
        moved = Math.max(moved, Math.hypot(Q[a * 3] - P[a * 3], Q[a * 3 + 1] - P[a * 3 + 1], Q[a * 3 + 2] - P[a * 3 + 2]) / H)
        // How far the root of the piece is from its spot, now against at rest: a tumbling plant turns, which changes no distance.
        const at = (X, k) => X[a * 3 + k] - tri.reduce((s, o, j) => s + w[j] * X[o * 3 + k], 0)
        worst = Math.max(worst, Math.abs(Math.hypot(at(Q, 0), at(Q, 1), at(Q, 2)) - Math.hypot(at(P, 0), at(P, 1), at(P, 2))) / H)
      }
    }
    assert.ok(moved > 0.002, `${family}: matter stands still (${moved})`)
    assert.ok(worst < 0.006, `${family}: matter drifts ${(worst * 100).toFixed(2)}% of height off the surface it grows from`)
    // Calm, still air, grown and in bloom: every added vertex is back where it was made.
    const calm = { ...m, genome: { ...m.genome, genes: { ...m.genome.genes, breath: 0, beat: 0, throb: 0, wave: 0, restless: 0, hover: 0, roam: 0, roll: 0, spin: 0 } } }, Q = pose(calm, { time: 2.7, env: { water: 0, strength: 0, dir: 0.4, speed: 1 } })
    for (let i = base.count * 3; i < m.count * 3; i++) assert.ok(Math.abs(Q[i] - P[i]) < 1e-6 * H, `${family} does not come back to rest`)
    // Joined: matter adds no floating pieces and no open edges.
    const j0 = joins(base), j1 = joins(m)
    assert.ok(j1.floating <= j0.floating, `${family}: ${j1.floating - j0.floating} new floating pieces`)
    assert.ok(j1.open <= j0.open + 0.05, `${family}: open edges ${j0.open.toFixed(2)} -> ${j1.open.toFixed(2)}`)
  }
})

test('each planet makes its plants of its own matter', () => {
  const share = (name, k) => { const w = worldOf(PLANETS[name]); let n = 0; for (let s = 1; s <= 12; s++) if (speciesOf(w, s).genes[k] > 0) n++; return n / 12 }
  assert.ok(share('Lava world', 'molten') > 0.6); assert.ok(share('Ice moon', 'frost') > 0.6); assert.ok(share('Ocean world', 'bubbly') > 0.6); assert.ok(share('Carbon world', 'crystal') > 0.6)
  assert.ok(share('Second Earth', 'molten') === 0 && share('Second Earth', 'frost') === 0, 'a temperate world stays living tissue')
  assert.notEqual(worldOf(PLANETS['Carbon world']).stuff.gem, worldOf(PLANETS['Sulphur vents']).stuff.gem)
  for (const p of [...Object.values(PLANETS), ...[1, 2, 3, 4, 5, 6].map(randomPlanet)]) {
    const w = worldOf(p); for (const k of MATTER) assert.ok(w.matter[k] >= 0 && w.matter[k] <= 1, `${k} ${w.matter[k]}`)
    const g = speciesOf(w, 3); assert.deepEqual(resolve(JSON.parse(JSON.stringify(g))), g)
  }
})

test('random species draw matter as they draw touch: a few of them, mostly mildly', () => {
  const n = 600; let any = 0, strong = 0
  for (let s = 0; s < n; s++) { const g = resolve({ seed: s }).genes, v = MATTER.map(k => g[k] ?? 0); if (v.some(x => x > 0)) any++; if (v.some(x => x > 0.4)) strong++ }
  assert.ok(any > n * 0.1 && any < n * 0.35, `${any} of ${n} random species take some matter`)
  assert.ok(strong < any * 0.35, `${strong} of the ${any} take it strongly`)
  // A seed that draws none is the plant it always was.
  const plainSeed = Array.from({ length: 50 }, (_, s) => s).find(s => MATTER.every(k => !resolve({ seed: s }).genes[k]))
  assert.equal(dials(resolve({ seed: plainSeed }).genes), null)
})

test('matter rides on plants that fold', () => {
  for (const [family, seed] of [['roomstar', 3], ['gillslice', 5], ['creasesheet', 4], ['reedwaist', 6], ['strungthorn', 3], ['kissingdisc', 5], ['cornerwalk', 4]]) {
    const base = plain(family, seed, 0.6, {}, 2), m = plain(family, seed, 0.6, ALL, 2), n0 = base.count, P = m.position, I = base.index, H = m.height; assert.ok(m.folds, family); assert.ok(m.count > n0, `${family} grew no matter`)
    const genes = { ...m.genome.genes, breath: 0, beat: 0, throb: 0, wave: 0, restless: 0, hover: 0, roam: 0, roll: 0, spin: 0 }, half = Math.PI / 2 / (0.55 * genes.hyper), Q = pose({ ...m, genome: { ...m.genome, genes } }, { time: half, env: { water: 0, strength: 0, dir: 0.4, speed: 1 } })
    // The pieces, by their triangles; each held against the spots of the old surface that it touches, before and after.
    const up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }; for (let t = 0; t < m.index.length; t += 3) if (m.index[t] >= n0) { up[find(m.index[t])] = find(m.index[t + 1]); up[find(m.index[t + 1])] = find(m.index[t + 2]) }
    const spots = new Map(); for (let i = n0; i < m.count; i++) { const k = [0, 1, 2].map(c => Math.round(P[i * 3 + c] * 1e5)).join(); if (spots.has(k)) up[find(i)] = find(spots.get(k)); else spots.set(k, i) } // the facets of one crystal
    const v = (X, i) => [X[i * 3], X[i * 3 + 1], X[i * 3 + 2]], close = new Map(), cell = H * 0.05, grid = new Map(), key = p => p.map(x => Math.floor(x / cell)); for (let t = 0; t < I.length; t += 3) { const seen = new Set(); for (let k = 0; k < 3; k++) seen.add(String(key(v(P, I[t + k])))); for (const s of seen) (grid.get(s) ?? grid.set(s, []).get(s)).push(t) }
    for (let i = n0; i < m.count; i++) { const p = v(P, i), r = find(i), [x, y, z] = key(p); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const t of grid.get(`${x + a},${y + b},${z + c}`) ?? []) { const tri = [I[t], I[t + 1], I[t + 2]], w = nearestOn(p, ...tri.map(o => v(P, o))), d = Math.hypot(...[0, 1, 2].map(k => p[k] - tri.reduce((s, o, q) => s + w[q] * P[o * 3 + k], 0))), l = close.get(r) ?? close.set(r, []).get(r); if (d < H * 0.03 && l.length < 1500) l.push({ i, tri, w, d }) } }
    let far = 0, loose = 0; for (const list of close.values()) { let least = 1; for (const { i, tri, w, d } of list) { const now = Math.hypot(...[0, 1, 2].map(k => Q[i * 3 + k] - tri.reduce((s, o, q) => s + w[q] * Q[o * 3 + k], 0))); far = Math.max(far, Math.hypot(...[0, 1, 2].map(k => Q[i * 3 + k] - P[i * 3 + k])) / H); least = Math.min(least, Math.abs(now - d) / H) } if (least > 0.012) loose++ } // held by one of the things it touched
    assert.ok(far > 0.02, `${family}: matter stands still while the plant folds (${far.toFixed(3)})`); assert.ok(loose <= close.size * 0.05, `${family}: ${loose} of ${close.size} pieces come loose as it folds`)
  }
})
