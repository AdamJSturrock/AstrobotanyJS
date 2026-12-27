// Small things that live inside larder fruit or sit on them: eggs, stones, crystals, creatures, teeth, worlds, leaves.
// Each is drawn in the local frame of the mesh, +y up out of what it stands on, sizes in the units of that frame. They write vertices
// themselves (not through surface()): some fruit hold hundreds.
import { clamp, cross, mix, norm, smooth, sub, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { frames } from '../core/shapes.js'

const { cos, sin, hypot, max, min, abs, PI, sqrt, round, floor } = Math
const bell = x => Math.exp(-x * x)
/** A closed ball or egg. shape(v, a) -> times the radius (v 0 foot .. 1 top); paint(v, a) sets the brush. */
export function ball(m, c, r, { nu = 12, nv = 8, tall = 1, shape = null, paint = null, glass = false, axis = null } = {}) {
  const base = m.n, keep = m.list; if (glass) m.glass(); let X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1]; if (axis) { Y = norm(axis); X = norm(abs(Y[1]) < 0.95 ? cross([0, 1, 0], Y) : cross([0, 0, 1], Y)); Z = cross(X, Y) }
  const at = (i, j) => { const a = i / nu * TAU, b = j / nv * PI, k = r * (shape ? shape(j / nv, a) : 1), s = sin(b) * k, h = -cos(b) * k * tall; return [s * cos(a), h, s * sin(a)] }
  const put = (p, n) => { const w = v => [X[0] * v[0] + Y[0] * v[1] + Z[0] * v[2], X[1] * v[0] + Y[1] * v[1] + Z[1] * v[2], X[2] * v[0] + Y[2] * v[1] + Z[2] * v[2]], a = w(p), b = w(n); return m.v(c[0] + a[0], c[1] + a[1], c[2] + a[2], b[0], b[1], b[2]) }
  for (let j = 0; j <= nv; j++) for (let i = 0; i < (j === 0 || j === nv ? 1 : nu); i++) {
    const p = at(i, j); let n; if (j === 0) n = [0, -1, 0]; else if (j === nv) n = [0, 1, 0]; else if (shape) n = norm(cross(sub(at(i, j + 1), at(i, j - 1)), sub(at(i + 1, j), at(i - 1, j)))); else n = norm([p[0], p[1] / (tall * tall), p[2]])
    paint?.(j / nv, i / nu * TAU); put(p, n)
  }
  const id = (i, j) => j === 0 ? base : j === nv ? base + 1 + (nv - 1) * nu : base + 1 + (j - 1) * nu + i % nu
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), d = id(i, j + 1), e = id(i + 1, j + 1); if (j < nv - 1) m.tri(a, d, e); if (j) m.tri(a, e, b) }
  m.list = keep; return base
}
/** A tube along points. radius(t), paint(t, a). Its ends close. */
export function cord(m, path, radius, { sides = 6, paint = null, glass = false, flat = 1, round: dome = true, twist = 0, bump = null } = {}) {
  const fs = path[0].o ? path : frames(path), base = m.n, keep = m.list, n = fs.length; if (glass) m.glass()
  const rows = fs.map(f => [f.o, f, radius(f.t), f.t, 0]); if (dome) { const a = fs[0], b = fs[n - 1], ra = radius(0), rb = radius(1), out = (f, k) => [0, 1, 2].map(c => f.o[c] + f.y[c] * k); rows.unshift([out(a, -ra * 0.6), a, ra * 0.55, 0, -0.8]); rows.push([out(b, rb * 0.6), b, rb * 0.55, 1, 0.8]) }
  for (const [o, f, r, t, tip] of rows) for (let i = 0; i < sides; i++) { const a = i / sides * TAU + twist * t, k = r * (bump ? bump(t, a) : 1), c = cos(a), s = sin(a) * flat, q = 1 - abs(tip) * 0.5, x = [0, 1, 2].map(e => (f.x[e] * c + f.z[e] * s / flat / flat) * q + f.y[e] * tip), l = hypot(...x) || 1; paint?.(t, a); m.v(...[0, 1, 2].map(e => o[e] + f.x[e] * c * k + f.z[e] * s * k), x[0] / l, x[1] / l, x[2] / l) }
  const R = rows.length; for (let j = 0; j < R - 1; j++) for (let i = 0; i < sides; i++) { const a = base + j * sides + i, b = base + j * sides + (i + 1) % sides; m.quad(a, a + sides, b + sides, b) }
  // Both ends: a fan.
  for (let i = 1; i < sides - 1; i++) { m.tri(base, base + i, base + i + 1); const e = base + (R - 1) * sides; m.tri(e, e + i + 1, e + i) }
  m.list = keep; return base
}
/** A crystal: flat faces, each its own shade, a pointed end cut a little askew. ink(t, face) sets the brush. */
export function crystal(m, r, h, { sides = 6, lean = [0, 0], paint, point = 0.34, glass = false, spinBy = 0 } = {}) {
  const keep = m.list; if (glass) m.glass(); const tip = [lean[0] * h, h, lean[1] * h], ring = (k, y, s = 0) => { const a = (k / sides) * TAU + spinBy, w = r * (0.86 + 0.28 * abs(sin(k * 2.1 + spinBy * 3))), q = y / h; return [cos(a) * w * (1 - 0.12 * q) + lean[0] * y, y + s * r * cos(a + 1) * 0.5, sin(a) * w * (1 - 0.12 * q) + lean[1] * y] }
  for (let k = 0; k < sides; k++) {
    const a = ring(k, -r * 0.6), b = ring(k + 1, -r * 0.6), c = ring(k + 1, h * (1 - point), 1), d = ring(k, h * (1 - point), 1), n = norm(cross(sub(d, a), sub(b, a))), n2 = norm(cross(sub(tip, d), sub(c, d)))
    const V = (p, n, t) => { paint(t, k); return m.v(...p, ...n) }, i = V(a, n, 0), j = V(b, n, 0), l = V(c, n, 0.66), o = V(d, n, 0.66); m.quad(i, o, l, j); const x = V(d, n2, 0.66), y = V(c, n2, 0.66), z = V(tip, n2, 1); m.tri(x, z, y)
  }
  m.list = keep
}
/** A curved tooth or thorn from the origin along +y, leaning to +x. */
export function fang(m, r, h, { sides = 7, rows = 6, curl = 0.5, paint, flat = 0.75 } = {}) {
  const pts = Array.from({ length: rows + 1 }, (_, i) => { const t = i / rows; return [curl * h * t * t, h * (t - 0.18 * curl * t * t), 0] }); cord(m, pts, t => r * (1 - t) ** 0.8 + r * 0.02, { sides, flat, paint, round: false })
}
/** A thin leaf or petal from the origin: long along +y, cupped, curling back. Drawn from both sides. */
export function blade(m, long, wide, { nu = 4, nv = 8, curl = 0.5, cup = 0.3, point = 1, wave = 0, waves = 3, paint, tooth = 0 } = {}) {
  const base = m.n, keep = m.list, P = []; m.thin(true); let x = 0, y = 0, a = 0; const mid = [[0, 0]]; for (let j = 1; j <= nv; j++) { a = curl * (j / nv) ** 1.3; x += sin(a) * long / nv; y += cos(a) * long / nv; mid.push([x, y]) }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const t = j / nv, s = i / nu * 2 - 1, w = wide * sin(PI * min(1, (0.18 + 0.82 * t) ** (0.62 + 0.25 * point))) ** (0.7 + 0.35 * point) * (1 + tooth * (j % 2 ? 1 : -1)) + wide * 0.02, lift = (1 - s * s) * -cup * w + wave * wide * sin(t * waves * TAU + s * 1.5) * s * t, A = curl * t ** 1.3; P.push([mid[j][0] + cos(A) * lift, mid[j][1] - sin(A) * lift, s * w]) }
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const g = (a, b) => P[clamp(b, 0, nv) * (nu + 1) + clamp(a, 0, nu)], n = norm(cross(sub(g(i + 1, j), g(i - 1, j)), sub(g(i, j + 1), g(i, j - 1)))); paint(j / nv, i / nu * 2 - 1); m.v(...P[j * (nu + 1) + i], ...n) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; m.quad(a, a + 1, a + nu + 2, a + nu + 1) }
  m.list = keep
}

// Everything below is a dweller: draw(D, s). D: { m, T (tones), k(n) segments, lit, rng(label) }. The frame's unit is the dweller's radius.
const eye = (D, c, r, dir, glow) => { const { m, T } = D; ball(m, c, r, { nu: D.k(14), nv: D.k(12), axis: dir, paint: v => { m.skin(0.1, 1, 0.2); v > 0.8 ? m.ink([0.004, 0.004, 0.008]).glow() : v > 0.52 ? m.ink(T.ink(glow, 0.6)).glow(glow, 0.75) : m.ink(T.night).glow() } }) }
export const DWELLERS = {
  /** A clear egg with a lit yolk and a dark speck of a passenger. */
  egg(D, s) {
    const { m, T } = D, c = s.hue ? T.shift(T.glow, s.hue) : T.glow, y = s.yolk ?? 0.5
    m.skin(0.8, 0.8, 0).ink(T.ink(c, 0.7)); ball(m, [0.1, -0.12, 0.08], y, { nu: D.k(9), nv: D.k(6), paint: v => m.glow(c, mix(0.75, 0.3, v) * D.lit).ink(T.blend(c, T.pale, v * 0.5), 0.9) })
    m.glow().skin(0.1, 0.9, 0).ink(T.night); ball(m, [0.2, 0.28, 0.2], y * 0.3, { nu: D.k(6, 4), nv: D.k(4, 3) })
    m.ink(T.blend(T.pale, c, 0.35)).skin(0.82, 1, 0.3).glow(c, 0.06); ball(m, [0, 0, 0], 1, { nu: D.k(13), nv: D.k(9), glass: true })
  },
  /** A stone: ridged, two-toned, wet. */
  stone(D, s) {
    const { m, T } = D, o = s.p[0] * 9 + s.p[1] * 5
    ball(m, [0, 0, 0], 0.98, { nu: D.k(30), nv: D.k(22), tall: s.long ?? 1, shape: (v, a) => { const w = noise(a * 2.4 + sin(v * 9) * 0.6 + o, v * 6, o); s.w = smooth(-0.1, 0.35, w); return 1 - 0.09 * s.w }, paint: v => m.ink(T.blend(T.seed, T.night, s.w * 0.85), 1 - 0.45 * s.w).skin(0.15, 0.75, 0.15).glow(T.glow, 0.34 * s.w * D.lit) })
  },
  /** A small teardrop pip, pale at the point. */
  pip(D, s) { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(8, 5), nv: D.k(6, 4), tall: s.long ?? 1.5, shape: v => 1 - 0.3 * v * v, paint: v => m.ink(T.blend(T.seed, T.pale, smooth(0.6, 1, v) * 0.5)).skin(0.2, 0.95, 0.1).glow(T.glow2, 0.12 * D.lit) }) },
  pearl(D, s) { const { m, T } = D, c = s.hue ? T.shift(T.tip, s.hue) : T.tip; ball(m, [0, 0, 0], 1, { nu: D.k(16, 7), nv: D.k(11, 5), paint: v => m.ink(T.blend(c, T.glow2, 0.25 * (1 - v)), 1).skin(0.35, 1, 0.85).glow(c, 0.16 * D.lit) }) },
  /** A little star: a many-pointed body in its own light. */
  star(D, s) { const { m, T } = D, c = T.shift(s.warm ? T.glow2 : T.glow, s.hue ?? 0), n = s.points ?? 5; ball(m, [0, 0, 0], 1, { nu: n * 2, nv: 4, tall: 1, shape: (v, a) => { const k = round(a / TAU * n * 2) % 2; return k ? 0.42 : 1 }, paint: v => m.ink(T.blend(c, T.pale, 0.5)).skin(0.4, 0.6).glow(T.blend(c, T.pale, 0.3), 0.95 * D.lit) }) },
  /** Its own small planet: seas, land, ice, a ring or moons. */
  planet(D, s) {
    const { m, T } = D, r = D.rng('planet' + s.i), o = r.range(0, 90), pal = [[T.shift(T.glow, 40), T.tip, T.pale], [T.disc, T.night, T.glow2], [T.seed, T.glow, T.pale], [T.shift(T.disc, 120), T.shift(T.glow2, 30), T.pale], [T.night, T.glow2, T.glow]][s.i % 5], kind = s.i % 4, f = r.range(1.6, 2.6), way = r.range(0, 6)
    ball(m, [0, 0, 0], 0.84, { nu: D.k(40), nv: D.k(28), shape: (v, a) => { const h = PI * v, x = sin(h) * cos(a), y = -cos(h), z = sin(h) * sin(a); s.y = y; if (kind === 1) { s.h = 0.5 + 0.5 * sin(y * 15 + noise(x * 2 + o, y * 3, z * 2) * 3.5); return 1 } const n = noise(x * f + o, y * f, z * f) + 0.5 * noise(x * f * 2.3 + o, y * f * 2.3, z * f * 2.3); if (kind === 2) { s.h = abs(n); return 1 - 0.09 * smooth(0.12, 0.02, s.h) } s.h = n; return 1 + 0.09 * smooth(0, 0.35, n) },
      paint: () => { const { h, y } = s; m.skin(0.2, 0.6); if (kind === 1) m.ink(T.blend(pal[0], pal[1], h)).glow(pal[0], 0.1 * D.lit); else if (kind === 2) m.ink(T.blend(pal[1], T.night, 0.6)).glow(pal[2] === T.pale ? T.glow2 : pal[2], smooth(0.13, 0.02, h) * D.lit); else { const land = smooth(-0.02, 0.05, h), ice = smooth(0.72, 0.8, abs(y) + h * 0.15); m.ink(T.blend(T.blend(pal[0], pal[1], land), T.white, ice), 1).skin(0.2, land > 0.5 ? 0.15 : 0.95).glow(T.glow2, land * smooth(0.18, 0.3, h) * 0.5 * D.lit) } } })
    if (kind === 1 || kind === 3) { const base = m.n, n = D.k(40), t = 0.5, keep = m.list; m.thin(true); for (let i = 0; i <= n; i++) for (const q of [1.02, 1.12, 1.16, 1.36]) { const a = i / n * TAU, p = [cos(a) * q, sin(a + way) * q * t, sin(a) * q], N = norm([-cos(way) * 0 - sin(way) * t, 1, -cos(way) * t]); m.ink(T.blend(pal[1], T.pale, q > 1.15 ? 0.6 : 0.2), 1).skin(0.5, 0.6, 0.4).glow(pal[1], 0.2 * D.lit); m.v(...p, ...N) } for (let i = 0; i < n; i++) for (const j of [0, 2]) { const a = base + i * 4 + j; m.quad(a, a + 1, a + 5, a + 4) } m.list = keep }
    else for (let i = 0; i < 2; i++) { const a = way + i * 2.3, q = 1.08 + i * 0.12; m.ink(T.blend(T.pale, pal[1], 0.4)).skin(0.2, 0.4).glow(T.glow2, 0.15); ball(m, [cos(a) * q, 0.35 * sin(a * 2), sin(a) * q], 0.12 - i * 0.03, { nu: D.k(8, 5), nv: D.k(6, 4) }) }
  },
  /** Something curled up asleep: a tapering coil, ribs of light down its back, one great eye, paddles, a cord. */
  embryo(D, s) {
    const { m, T } = D, turns = 1.32, n = D.k(58), body = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = -0.5 + t * turns * TAU, r = 0.62 * (1 - 0.62 * t ** 0.9); return [cos(a) * r, sin(a) * r, 0.5 * (t - 0.35) * t] }), wide = t => 0.3 * (0.7 + 0.62 * bell((t - 0.075) / 0.085)) * (1 - t) ** 0.62 * sqrt(clamp(t / 0.055 + 0.03)) + 0.012
    const fs = frames(body), out = fs.map(f => norm([f.o[0], f.o[1], 0])), up = (t, a) => { const i = round(clamp(t) * n), f = fs[i], v = out[i]; return cos(a) * (f.x[0] * v[0] + f.x[1] * v[1]) + sin(a) * (f.z[0] * v[0] + f.z[1] * v[1]) } // 1 along its back, -1 along its belly
    cord(m, fs, wide, { sides: D.k(18), bump: (t, a) => 1 + 0.07 * sin(t * 130) * smooth(0.12, 0.25, t), paint: (t, a) => { const b = up(t, a), back = smooth(0.25, 0.95, b), rib = smooth(0.2, 0.9, sin(t * 130)), belly = smooth(0.1, 0.9, -b); m.ink(T.blend(T.blend(T.body, T.pale, 0.55 * belly), T.night, back * 0.6), 1 - 0.25 * back).skin(0.75, 0.9, 0.25).glow(T.blend(T.glow, T.pale, 0.2 * rib), (0.05 + 0.75 * back * rib * smooth(0.1, 0.25, t) + 0.55 * belly * bell((t - 0.24) / 0.06)) * D.lit) } })
    const h = fs[round(n * 0.055)], side = [0, 0, 1]; for (const k of [1, -1]) eye(D, [0, 1, 2].map(c => h.o[c] + side[c] * 0.27 * k + out[round(n * 0.055)][c] * 0.05), 0.15, side.map(v => v * k), T.glow2)
    // Paddles and a frill of gills.
    const F = (at, k, l, w, c) => { const f = fs[round(n * at)], M = m.f, K = m.k, R = [...m.r], P = m.part, o = m.world([0, 1, 2].map(e => f.o[e] + (e === 2 ? wide(at) * 0.8 * k : 0))), y = norm(m.worldDir([0, 1, 2].map(e => (e === 2 ? 0.7 * k : 0) + f.y[e] * 0.7 - out[round(n * at)][e] * 0.35))), x = norm(cross(y, m.worldDir(f.y))); m.f = { o, x, y, z: cross(x, y) }; blade(m, l, w, { nu: 3, nv: D.k(6, 4), curl: 0.8, paint: t => m.ink(T.blend(T.body, c, t)).skin(0.9, 0.7, 0.2).glow(c, 0.45 * t * D.lit).flex(0.02, t, at) }); m.f = M; m.k = K; m.r = R; m.part = P; m.flex(0) }
    for (const k of [1, -1]) { F(0.26, k, 0.3, 0.1, T.glow); F(0.52, k, 0.2, 0.07, T.glow); for (let i = 0; i < 3; i++) F(0.13 + i * 0.016, k, 0.2 - i * 0.03, 0.035, T.glow2) }
  },
  /** A fat ringed grub, tucked up. */
  larva(D, s) {
    const { m, T } = D, n = D.k(20, 9), rings = 5, pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = -1.9 + t * 3.8; return [sin(a) * 0.52, 0.52 * cos(a) - 0.15, 0.12 * sin(t * 5)] }), w = t => 0.4 * sin(PI * (0.1 + 0.84 * t)) ** 0.55 * (0.86 + 0.14 * abs(sin(t * rings * PI)))
    cord(m, pts, w, { sides: D.k(9, 5), paint: (t, a) => { const g = smooth(0.35, 0, abs(sin(t * rings * PI))); m.ink(T.blend(T.pale, T.glow, 0.25 + 0.4 * g), 1 - 0.35 * g).skin(0.85, 0.8, 0.1).glow(T.glow, (0.12 + 0.35 * g) * D.lit) } })
    m.ink(T.night).skin(0.1, 1).glow(); const e = pts[n]; ball(m, [e[0], e[1] - 0.05, e[2]], 0.2, { nu: D.k(9, 5), nv: D.k(6, 4), paint: v => m.ink(T.blend(T.seed, T.night, v)) })
  },
  /** Air caught in jelly. */
  bubble(D, s) { const { m, T } = D; m.ink(T.pale).skin(0.88, 1, 0.3).glow(T.pale, 0.12); ball(m, [0, 0, 0], 1, { nu: D.k(9, 5), nv: D.k(7, 4), glass: true }) },
  /** Amber set in a cell: a clear dome with a bubble, lit from below. */
  amber(D, s) { const { m, T } = D; m.skin(0.6, 0.9).ink(T.pale).glow(T.glow2, 0.8 * D.lit); ball(m, [0.2, 0.1, 0.1], 0.13, { nu: 6, nv: 4 }); m.ink(T.blend(T.glow, T.glow2, 0.5)).skin(0.72, 1, 0.1); ball(m, [0, 0, 0], 1.02, { nu: D.k(12, 6), nv: D.k(7, 4), tall: 0.6, glass: true, paint: v => m.glow(T.glow2, (0.6 - 0.45 * v) * D.lit) }) },
  /** A small sun: granules, dark seams, a corona of tongues. */
  sun(D, s) {
    const { m, T } = D, hot = T.blend(T.glow2, T.white, 0.35)
    ball(m, [0, 0, 0], 0.8, { nu: D.k(26), nv: D.k(18), shape: (v, a) => { const h = PI * v, n = noise(sin(h) * cos(a) * 3 + 5, cos(h) * 3, sin(h) * sin(a) * 3); s.h = n; return 1 + 0.06 * n }, paint: () => m.ink(T.ink(T.glow2, 0.5)).skin(0.3, 0.2).glow(T.blend(T.blend(T.glow, T.glow2, smooth(-0.3, 0.05, s.h)), hot, smooth(0, 0.4, s.h)), 0.5 + 0.5 * smooth(-0.35, 0.2, s.h)) })
  },
  /** One juice sac, plump at the wall and drawn to a thread at the core. */
  sac(D, s) { const { m, T } = D, c = s.color; ball(m, [0, 0, 0], 1, { nu: D.k(7, 4), nv: D.k(6, 4), tall: s.long ?? 2, shape: v => 0.45 + 0.75 * v ** 0.8 * (1.35 - v * 0.55), paint: v => m.ink(T.blend(c, T.white, 0.22 * v), mix(0.6, 1, v)).skin(0.92, 1, 0.12).glow(c, 0.26 * (1 - v) ** 2 * D.lit) }) },
}
export { clamp, floor, mix, sqrt }
