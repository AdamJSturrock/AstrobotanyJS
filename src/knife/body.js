// A loaf that can be cut truly: its section is one closed line whose size and lumps change along its length (x), so any slab between two
// places, and any shard of a slab, is an exact solid. No three.js. Every point keeps its place in the whole loaf, so what is painted
// inside (src/three/knife-paint.js) runs on from piece to piece.
//   const b = bodyOf({ shape: 'bar', long: 2.6, high: 1, deep: 1.2 })      b.slab(x0, x1)      b.shards(x0, x1, 5, rng)
// A mesh: { position, normal, face, index }. face: [0 skin | 1 cut face | 2 broken side, distance to the skin, a number of its own, along 0..1].
import { noise } from '../core/noise.js'
const { abs, cos, sin, hypot, max, min, PI, sign, sqrt, round, floor } = Math, TAU = PI * 2, smooth = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

/** Sections in units: y -1 foot .. 1 top, z -1 .. 1, at a turn a (0 = +z, a quarter = top). Rounded square n: how square. */
const squircle = n => a => { const c = cos(a), s = sin(a), k = (abs(c) ** n + abs(s) ** n) ** (-1 / n); return [s * k, c * k] }
export const SHAPES = {
  bar: squircle(7), block: squircle(14), pillow: squircle(3.4), round: squircle(2),
  /** Flat foot, arched top. */ loaf: a => { const [y, z] = squircle(5)(a); return [y > 0 ? y * (0.72 + 0.28 * cos(z * PI / 2)) : y, z * (y < 0 ? 1 - 0.05 * y * y : 1)] },
  dome: a => { const [y, z] = squircle(2.5)(a); return [y < -0.62 ? -0.62 - (y + 0.62) * -0.12 : y, z] },
  hex: a => { const k = 1 / max(abs(cos(a)), abs(cos(a - PI / 3)), abs(cos(a + PI / 3))) * 0.9; return [sin(a) * k, cos(a) * k] },
  petal: a => { const k = 0.86 + 0.14 * abs(cos(a * 2.5 + PI / 4)) ** 0.7; return [sin(a) * k, cos(a) * k] },
  scallop: a => { const [y, z] = squircle(4)(a), k = 1 + (y > 0 ? 0.035 * abs(sin(z * 9)) : 0); return [y * k, z] },
}
/**
 * shape: a name or a function of the turn. long, high, deep: metres of the scene (the foot is at y 0, the middle at x 0). ends: how round the two
 * ends are (0 cut straight, 1 an egg). lump, grain: how far and how finely the skin wanders. sides: points round it.
 */
export function bodyOf({ shape = 'bar', long = 2.6, high = 1, deep = 1.2, ends = 0.12, lump = 0, grain = 2.2, seed = 1, sides = 72 } = {}) {
  const f = typeof shape === 'function' ? shape : SHAPES[shape]; if (!f) throw new RangeError(`Unknown shape "${shape}". Known: ${Object.keys(SHAPES).join(', ')}`); const h = high / 2, d = deep / 2, half = long / 2
  const unit = Array.from({ length: sides }, (_, i) => f(i / sides * TAU)); let lo = 0; for (const [y] of unit) lo = min(lo, y)
  /** How big the section is at x: it closes over a rounded end. */
  const size = x => { const e = max(0.001, ends * half), k = (abs(x) - (half - e)) / e; return k <= 0 ? 1 : sqrt(max(0, 1 - min(1, k) ** (ends > 0.6 ? 2 : 3))) }
  const point = (i, x, k = 1) => { const [y, z] = unit[((i % sides) + sides) % sides], s = size(x), w = lump ? 1 + lump * noise(x * grain + seed, y * grain * 1.2 + seed * 3, z * grain) : 1, r = max(0.02, s) * w; return [ends > 0.6 ? h * -lo + (y * r) * h * k : (y * r * (y < 0 ? 1 : 1) - lo) * h * k + (1 - k) * h * -lo, z * r * d * k] }
  const section = x => Array.from({ length: sides }, (_, i) => point(i, x))
  const top = x => max(...section(x).map(p => p[0]))
  const area = P => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1] } return a / 2 }
  const soup = () => { const s = { p: [], n: [], f: [], i: [] }; s.v = (x, y, z, nx, ny, nz, k, e, own, u) => { s.p.push(x, y, z); s.n.push(nx, ny, nz); s.f.push(k, e, own, u); return s.p.length / 3 - 1 }; s.done = more => ({ position: new Float32Array(s.p), normal: new Float32Array(s.n), face: new Float32Array(s.f), index: new Uint32Array(s.i), count: s.p.length / 3, triangles: s.i.length / 3, ...more }); return s }
  const middle = P => { let y = 0, z = 0, a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], w = p[0] * q[1] - q[0] * p[1]; a += w; y += (p[0] + q[0]) * w; z += (p[1] + q[1]) * w } return abs(a) < 1e-9 ? P[0] : [y / 3 / a, z / 3 / a] }

  /** The solid between x0 and x1. rows: along x, rings: from the skin to the middle of a cut face. wave(y, z) moves a face along x (a torn or wavy cut): [at x0, at x1]. */
  function slab(x0, x1, { rows = 10, rings = 16, wave = null, own = 0 } = {}) {
    const s = soup(), secs = []; x0 = max(x0, -half); x1 = min(x1, half); const w = x1 - x0, moved = (x, y, z) => { if (!wave) return x; const k = w > 0 ? (x - x0) / w : 0; return x + (wave[0]?.(y, z) ?? 0) * (1 - k) + (wave[1]?.(y, z) ?? 0) * k }
    for (let r = 0; r <= rows; r++) { const u = r / rows, near = ends * half, x = ends > 0.02 && x1 > half - near && w > near ? (u < 0.5 ? x0 + (x1 - near - x0) * u * 2 : x1 - near + near * sin((u - 0.5) * PI)) : x0 + w * u; secs.push([x, section(x)]) }
    secs.forEach(([x, P], r) => { for (let i = 0; i <= sides; i++) {
      const p = P[i % sides], a = P[(i + sides - 1) % sides], b = P[(i + 1) % sides], A = secs[max(0, r - 1)], B = secs[min(rows, r + 1)], pa = A[1][i % sides], pb = B[1][i % sides], ty = b[0] - a[0], tz = b[1] - a[1], ux = B[0] - A[0], uy = pb[0] - pa[0], uz = pb[1] - pa[1]
      let nx = uy * tz - uz * ty, ny = uz * 0 - ux * tz, nz = ux * ty - uy * 0; const l = hypot(nx, ny, nz) || 1; s.v(moved(x, p[0], p[1]), p[0], p[1], nx / l, ny / l, nz / l, 0, 0, own, i / sides) } })
    for (let r = 0; r < rows; r++) for (let i = 0; i < sides; i++) { const a = r * (sides + 1) + i, b = a + 1, c = a + sides + 1, e = c + 1; s.i.push(a, b, e, a, e, c) }
    for (const [k, [x, P]] of [[-1, secs[0]], [1, secs[rows]]]) cap(s, x, P, k, rings, own, x > half - 1e-6 || x < -half + 1e-6 ? 0 : 1, moved)
    fix(s); return s.done({ x0, x1, high, deep })
  }
  /** A flat end: rings from the line to its middle, so that a shader may dent and swell it. */
  function cap(s, x, P, side, rings, own, kind = 1, moved = v => v) {
    const m = middle(P), n = P.length, b = s.p.length / 3; let far = 0; for (const p of P) far = max(far, hypot(p[0] - m[0], p[1] - m[1]))
    for (let r = 0; r <= rings; r++) { const k = 1 - (r / rings) ** 0.8; for (let i = 0; i < n; i++) { const p = P[i], y = m[0] + (p[0] - m[0]) * k, z = m[1] + (p[1] - m[1]) * k; s.v(moved(x, y, z), y, z, side, 0, 0, kind, (1 - k) * hypot(p[0] - m[0], p[1] - m[1]), own, i / n) } }
    for (let r = 0; r < rings; r++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = b + r * n + i, c = b + r * n + j, d = a + n, e = c + n; side > 0 ? s.i.push(a, d, e, a, e, c) : s.i.push(a, e, d, a, c, e) }
  }
  /** Triangles face the way their normals do, whichever way the section was drawn. */
  function fix(s) { for (let t = 0; t < s.i.length; t += 3) { const [a, b, c] = [s.i[t] * 3, s.i[t + 1] * 3, s.i[t + 2] * 3], p = s.p, u = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = [0, 1, 2].map(k => p[c + k] - p[a + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = [0, 1, 2].map(k => s.n[a + k] + s.n[b + k] + s.n[c + k]); if (n[0] * N[0] + n[1] * N[1] + n[2] * N[2] < 0) { const q = s.i[t + 1]; s.i[t + 1] = s.i[t + 2]; s.i[t + 2] = q } } }

  /** The slab broken into pieces, nearest-point cells of its section: [{ mesh, at: [x, y, z] its middle, size }]. rough: how far a broken side wanders. */
  function shards(x0, x1, many, rng = Math.random, { rough = 0.02, fine = 5, flat = 1 } = {}) {
    x0 = max(x0, -half); x1 = min(x1, half); const xm = (x0 + x1) / 2, P = section(xm), seeds = [], box = P.reduce((b, p) => [min(b[0], p[0]), max(b[1], p[0]), min(b[2], p[1]), max(b[3], p[1])], [9, -9, 9, -9])
    for (let i = 0; i < many * 30 && seeds.length < many; i++) { const p = [box[0] + (box[1] - box[0]) * rng(), box[2] + (box[3] - box[2]) * rng()], gap = 0.62 * sqrt((box[1] - box[0]) * (box[3] - box[2]) / many) * (1 - i / many / 30); if (seeds.every(q => hypot(p[0] - q[0], (p[1] - q[1]) * flat) > gap)) seeds.push(p) }
    return seeds.map((c, n) => {
      let Q = P.map((p, i) => [...p, 0]); for (const o of seeds) if (o !== c) { const ny = o[0] - c[0], nz = (o[1] - c[1]) * flat * flat, k = ny * (o[0] + c[0]) / 2 + nz * (o[1] + c[1]) / 2, out = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], da = k - ny * a[0] - nz * a[1], db = k - ny * b[0] - nz * b[1]; if (da >= 0) out.push(da > 0 && db < 0 ? [a[0], a[1], a[2]] : a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, da >= 0 ? 2 : a[2]]) } } Q = out; if (Q.length < 3) return null }
      // Long broken sides get points of their own, so that they can wander. A point's third number is the kind of the side that starts there.
      const R = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-5) continue; const m = a[2] === 2 ? max(1, min(12, round(l * fine * 4))) : 1; for (let j = 0; j < m; j++) { const t = j / m, y = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = a[2] === 2 && j ? rough * noise(y * 9 + 5, z * 9 + 2, 1) : 0; R.push([y + w * (b[1] - a[1]) / l, z - w * (b[0] - a[0]) / l, a[2]]) } }
      if (R.length < 3 || abs(area(R)) < 1e-4) return null; const s = soup(), m = middle(R), turn = area(R) > 0 ? 1 : -1
      for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ny = (b[1] - a[1]) / l * turn, nz = -(b[0] - a[0]) / l * turn, k = a[2], q = [[x0, a], [x1, a], [x1, b], [x0, b]].map(([x, p]) => s.v(x, p[0], p[1], 0, ny, nz, k, 0, n, 0)); s.i.push(q[0], q[1], q[2], q[0], q[2], q[3]) }
      for (const [x, k] of [[x0, -1], [x1, 1]]) cap(s, x, R, k, 5, n, x >= half - 1e-6 ? 0 : 1); fix(s); let r = 0; for (const p of R) r = max(r, hypot(p[0] - m[0], p[1] - m[1])); return { mesh: s.done(), at: [xm, m[0], m[1]], size: r }
    }).filter(Boolean)
  }
  return { long, high, deep, half, sides, section, top, size, slab, shards }
}
