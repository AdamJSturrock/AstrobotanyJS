// What a player can bump into in a forest: the trunks and thick limbs near a point, as capsules, from an index built once.
// Copies of a plant share its shapes, so the camera, the detail levels and the weather never touch it. No three.js here;
// src/three/colliders.js reads placements from a scene.
//
// The idea, a query for nearby capsules over instanced trees with instance numbers that never change, is adapted from ProcThreeTree
// (MIT, see THIRD_PARTY.md), src/forest/colliders.js, where the index is a tree of boxes. Here it is a grid in typed arrays, and an
// endless field needs no index at all: its plants are worked out from their numbers.
import { buildColliders } from './colliders.js'
import { findLimbs } from './limbs.js'

const { abs, ceil, floor, hypot, max, min, sqrt } = Math, clamp = (x, a, b) => x < a ? a : x > b ? b : x

/** capsulesOf(meshData, { mode, max }) -> [{ start, end, radius, part }] in the plant's own space. mode 'trunk' or 'limbs'. */
export function capsulesOf(d, { mode = 'limbs', most = 12 } = {}) {
  if (mode !== 'trunk' && mode !== 'limbs') throw new RangeError(`Colliders are 'trunk' or 'limbs', not '${mode}'.`)
  const part = c => c.name.includes('Branch') ? 'limb' : c.name.includes('Body') ? 'body' : 'trunk', read = m => buildColliders(m, { maxCapsules: most }).map(c => ({ start: c.start, end: c.end, radius: c.radius, part: part(c) }))
  // Some families record no skeleton, or only their twigs, and would come out as one wide body: find the limbs in the surface then.
  let list = d.skeleton?.length ? read(d) : [{ part: 'body' }]
  if (list[0].part === 'body') { const f = findLimbs(d); list = read({ ...d, skeleton: f ? f.limbs.filter(l => l.points.length > 1 && l.length > 0).map(l => ({ p: Float32Array.from(l.points.flat()), r: Float32Array.from(l.radii), depth: l.parent < 0 ? 0 : 1, kind: 'stem', length: l.length, r0: l.radii[0] })) : null }) }
  return mode === 'trunk' ? list.filter(c => c.part !== 'limb') : list
}

/** How far p is from the middle line of capsule number i of C (seven numbers each), and the nearest point of that line in `on`. */
const on = [0, 0, 0]
function away(C, i, x, y, z) {
  const ax = C[i], ay = C[i + 1], az = C[i + 2], ux = C[i + 3] - ax, uy = C[i + 4] - ay, uz = C[i + 5] - az, l = ux * ux + uy * uy + uz * uz, t = l > 0 ? clamp(((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / l, 0, 1) : 0
  on[0] = ax + ux * t; on[1] = ay + uy * t; on[2] = az + uz * t; return hypot(x - on[0], y - on[1], z - on[2])
}
/** The same seen from above. */
function flat(C, i, x, z) { const ax = C[i], az = C[i + 2], ux = C[i + 3] - ax, uz = C[i + 5] - az, l = ux * ux + uz * uz, t = l > 0 ? clamp(((x - ax) * ux + (z - az) * uz) / l, 0, 1) : 0; return hypot(x - ax - ux * t, z - az - uz * t) }
/** Capsules through a 4 x 4 matrix (column-major, as three.js keeps it), written to C from i. Radii take the largest scale. */
function place(caps, M, o, C, i) {
  const s = max(hypot(M[o], M[o + 1], M[o + 2]), hypot(M[o + 4], M[o + 5], M[o + 6]), hypot(M[o + 8], M[o + 9], M[o + 10]))
  for (const c of caps) { for (const p of [c.start, c.end]) { for (let k = 0; k < 3; k++) C[i + k] = M[o + k] * p[0] + M[o + 4 + k] * p[1] + M[o + 8 + k] * p[2] + M[o + 12 + k]; i += 3 } C[i++] = c.radius * s }
  return i
}

/** The questions a game asks, over any source of nearby capsules. visit(x, z, reach, see): see(C, i, caps index...) for each candidate. */
function asks(visit) {
  const fill = (out, n, C, i, plant, copy, part) => { const c = out[n] ??= { plant: 0, copy: 0, part: '', start: [0, 0, 0], end: [0, 0, 0], radius: 0 }; c.plant = plant; c.copy = copy; c.part = part; for (let k = 0; k < 3; k++) { c.start[k] = C[i + k]; c.end[k] = C[i + 3 + k] } c.radius = C[i + 6]; return n + 1 }
  const good = (...v) => { for (const x of v) if (!Number.isFinite(x)) throw new RangeError('A collider query needs finite numbers.') }
  return {
    /** Capsules whose shadow on the ground comes within `radius` of (x, z). Reuses `out` and the objects in it. */
    query(x, z, radius, out = []) { good(x, z, radius); let n = 0; visit(x, z, radius, (C, i, plant, copy, part) => { if (flat(C, i, x, z) <= C[i + 6] + radius) n = fill(out, n, C, i, plant, copy, part) }); out.length = n; return out },
    /** Capsules a ball at (x, y, z) touches. */
    touching(x, y, z, radius, out = []) { good(x, y, z, radius); let n = 0; visit(x, z, radius, (C, i, plant, copy, part) => { if (away(C, i, x, y, z) <= C[i + 6] + radius) n = fill(out, n, C, i, plant, copy, part) }); out.length = n; return out },
    /** Moves a ball [x, y, z] out of everything it is in, in place. level: true keeps its height, for a walker. Returns whether it moved. */
    push(p, radius, { level = true } = {}) {
      good(p[0], p[1], p[2], radius); let moved = false
      for (let round = 0; round < 4; round++) {
        let deep = 1e-6, dx = 0, dy = 0, dz = 0
        visit(p[0], p[2], radius, (C, i) => { const d = away(C, i, p[0], p[1], p[2]), over = C[i + 6] + radius - d; if (over <= deep) return; let x = p[0] - on[0], y = level ? 0 : p[1] - on[1], z = p[2] - on[2]; const l = hypot(x, y, z); if (l < 1e-9) { x = 1; y = 0; z = 0 } else { x /= l; y /= l; z /= l } const step = level ? sqrt(max(0, (C[i + 6] + radius) ** 2 - (p[1] - on[1]) ** 2)) - l : over; if (step <= 1e-6) return; deep = over; dx = x * step; dy = y * step; dz = z * step })
        if (deep <= 1e-6) break; p[0] += dx * 1.0001; p[1] += dy * 1.0001; p[2] += dz * 1.0001; moved = true
      }
      return moved
    },
  }
}

/**
 * createForestColliders(plants, options) -> { query, touching, push, count, copies }.
 * plants: [{ data: mesh data (or capsules: [...]), matrices }], matrices one Float32Array of 16 numbers a copy (an InstancedMesh's
 * instanceMatrix.array) or an array of such arrays. A result's `plant` is the place in that list and `copy` the number of the copy.
 * options: mode 'limbs' (default) or 'trunk'; most: capsules a plant; least: 0.03, thinner stems than this many metres are walked
 * through; cell: metres a grid square. Build it once; build it again only when plants are placed anew.
 */
export function createForestColliders(plants, { mode = 'limbs', most = 12, least = 0.03, cell = 0 } = {}) {
  const kinds = plants.map(p => { const caps = (p.capsules ?? capsulesOf(p.data, { mode, most })).filter(c => mode !== 'trunk' || c.part !== 'limb'), M = p.matrices, own = typeof M?.[0] === 'number' || ArrayBuffer.isView(M); return { caps, at: own ? i => [M, i * 16] : i => [M[i].elements ?? M[i], 0], n: own ? floor(M.length / 16) : M.length } })
  let copies = 0, count = 0; for (const k of kinds) if (k.caps.length) { copies += k.n; count += k.n * k.caps.length }
  const C = new Float32Array(count * 7), first = new Uint32Array(copies + 1), plant = new Uint16Array(copies), copy = new Uint32Array(copies), box = new Float32Array(copies * 4); let n = 0, w = 0, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, wide = 0
  kinds.forEach((k, id) => { if (!k.caps.length) return; for (let i = 0; i < k.n; i++) {
    const [M, o] = k.at(i), from = w; w = place(k.caps, M, o, C, w); let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity
    for (let q = from; q < w; q += 7) { const r = C[q + 6]; if (!(r >= least)) continue; a = min(a, C[q] - r, C[q + 3] - r); b = min(b, C[q + 2] - r, C[q + 5] - r); c = max(c, C[q] + r, C[q + 3] + r); e = max(e, C[q + 2] + r, C[q + 5] + r) }
    if (!(c >= a)) { w = from; continue } // too thin, or a copy hidden by a zero scale
    first[n] = from; plant[n] = id; copy[n] = i; box.set([a, b, c, e], n * 4); n++; x0 = min(x0, a); z0 = min(z0, b); x1 = max(x1, c); z1 = max(z1, e); wide += max(c - a, e - b)
  } }); first[n] = w
  // Squares about as wide as a plant, never more than a few for each plant.
  const size = n ? cell || max(wide / n * 1.5, sqrt(max(1e-6, (x1 - x0) * (z1 - z0)) / n), (x1 - x0) / 2000, (z1 - z0) / 2000, 0.05) : 1, W = n ? floor((x1 - x0) / size) + 1 : 0, D = n ? floor((z1 - z0) / size) + 1 : 0, start = new Uint32Array(W * D + 1), seen = new Uint32Array(n); let turn = 0
  const over = (i, f) => { const a = floor((box[i * 4] - x0) / size), b = floor((box[i * 4 + 1] - z0) / size), c = floor((box[i * 4 + 2] - x0) / size), e = floor((box[i * 4 + 3] - z0) / size); for (let z = b; z <= e; z++) for (let x = a; x <= c; x++) f(z * W + x) }
  for (let i = 0; i < n; i++) over(i, q => start[q + 1]++); for (let q = 0; q < W * D; q++) start[q + 1] += start[q]
  const list = new Uint32Array(start[W * D]), next = start.slice(); for (let i = 0; i < n; i++) over(i, q => { list[next[q]++] = i })
  const visit = (x, z, r, see) => {
    const a = max(0, floor((x - r - x0) / size)), b = max(0, floor((z - r - z0) / size)), c = min(W - 1, floor((x + r - x0) / size)), e = min(D - 1, floor((z + r - z0) / size)); if (++turn > 4e9) { seen.fill(0); turn = 1 }
    for (let v = b; v <= e; v++) for (let u = a; u <= c; u++) for (let q = start[v * W + u], f = start[v * W + u + 1]; q < f; q++) {
      const i = list[q]; if (seen[i] === turn) continue; seen[i] = turn; const o = i * 4; if (box[o] > x + r || box[o + 2] < x - r || box[o + 1] > z + r || box[o + 3] < z - r) continue
      const caps = kinds[plant[i]].caps; for (let s = first[i], k = 0; k < caps.length; s += 7, k++) if (C[s + 6] >= least) see(C, s, plant[i], copy[i], caps[k].part)
    }
  }
  return { mode, copies: n, count: w / 7, cell: size, ...asks(visit) }
}

/**
 * fieldColliders(field, options) -> the same questions, asked of a plantField() or fieldLayout(): millions of plants, no index and no
 * memory, since a plant's place follows from its number. ground: (x, z) => height, as the field's own. Plants that wander are left out.
 */
export function fieldColliders(field, { mode = 'limbs', most = 12, least = 0.03, ground = null, spacing = field.spacing } = {}) {
  if (!(spacing > 0)) throw new Error('fieldColliders needs the spacing of the field.')
  const [W, D] = field.cells ?? [field.W, field.D], kinds = field.ladders.map(l => l.strays > 0 ? [] : capsulesOf(l.levels[0], { mode, most })), reach = max(0, ...kinds.map(k => max(0, ...k.map(c => max(hypot(c.start[0], c.start[2]), hypot(c.end[0], c.end[2])) + c.radius)))) * 1.35, M = new Float64Array(16), C = new Float64Array(7 * max(1, ...kinds.map(k => k.length)))
  const visit = (x, z, r, see) => {
    const far = ceil((r + reach) / spacing + 0.5), [cx, cz] = field.cellAt(x, z)
    for (let v = max(0, cz - far); v <= min(D - 1, cz + far); v++) for (let u = max(0, cx - far); u <= min(W - 1, cx + far); u++) {
      const p = field.plantAt(u, v), caps = kinds[p.ladder]; if (!p.grows || !caps.length || abs(p.x - x) > r + reach || abs(p.z - z) > r + reach) continue
      const s = p.height / field.ladders[p.ladder].height, c = Math.cos(p.turn) * s, q = Math.sin(p.turn) * s; M.set([c, 0, -q, 0, 0, s, 0, 0, q, 0, c, 0, p.x, ground ? ground(p.x, p.z) : 0, p.z, 1]); place(caps, M, 0, C, 0)
      for (let k = 0; k < caps.length; k++) if (C[k * 7 + 6] >= least) see(C, k * 7, p.ladder, v * W + u, caps[k].part)
    }
  }
  return { mode, ...asks(visit) }
}
