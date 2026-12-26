// The breaking wave: tall pleated folds wrapped round a ribbed core that lean back, rise, and sweep over at the crest.
// Adapted from Onyro Tools (MIT, Copyright (c) 2026 Onyro (Anthony Kyriazis)), web/sdk/src/recipes/alien-sheets/spire.js with the
// ribbon, slab and spine of blocks.js: the leaning spine, the core with a swirling foot, folds that fan as they climb, the closed
// shell whose wave counts are whole. See THIRD_PARTY.md. New here: brood in the curl, light in the pleats, tattered lips, and life.
import { add, clamp, cross, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'

const UP = [0, 1, 0], bezier = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1, 2].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k]) })

/**
 * One wave standing at p, H tall, thrown towards angle `way`.
 * o: width (share of H at the crest), curl, lean, folds, wrap 0..1, pleats, pleatDepth, frill, frills (waves along the lip),
 * twist (radians foot to crest), roll, cup, close (0 open folds .. 1 one closed shell), core (thickness), fanned (0 tall .. 1 wide early).
 */
export function wave(ctx, m, p, H, way, o) {
  const { pal } = ctx, rng = ctx.rng, lit = ctx.lit, fine = ctx.detail > 0.6, fwd = [Math.cos(way), 0, Math.sin(way)], side = [-fwd[2], 0, fwd[0]], D = H * o.width, phase = o.phase ?? rng.next(), at = (f, h, s = 0) => add(p, add(add(mul(fwd, f), mul(side, s)), [0, h, 0]))
  const back = D * o.lean * 0.5, over = D * o.curl * 0.62, bow = o.bow * H * 0.14, n = ctx.k(44, 12)
  const spine = bezier(at(0, 0), at(-back * 1.5, H * 0.34, bow), at(over * 0.05 - back * 0.4, H * 0.8, bow * 0.6), at(over, H * (1 - 0.1 * o.curl)), n), F = frames(spine), core = H * o.core * 0.5
  // Low down the rings lie flat, so the foot stands square on the ground however far the wave leans.
  F.forEach((f, i) => { const k = 1 - smooth(0.02, 0.24, i / n); if (k > 0) { f.y = norm(add(mul(f.y, 1 - k), mul(UP, k))); f.x = norm(sub(f.x, mul(f.y, f.x[0] * f.y[0] + f.x[1] * f.y[1] + f.x[2] * f.y[2]))); f.z = cross(f.x, f.y) } })
  // How far each height sways: rooted below, loose at the crest.
  const flexAt = u => 0.75 * u ** 1.4, on = (i, u, ax = F[i].y) => m.root(F[i].o, ax, false).bind(flexAt(u), phase)
  const ribs = Math.round(o.pleats * 1.6), ph = [0, 1, 2, 3].map(() => rng.range(0, TAU)), nc = Math.max(4, Math.round(n * 0.66)), foot = (u, a) => { const e = Math.max(0, 1 - u / 0.16) ** 1.6; return 1 + e * (1.5 + 0.55 * Math.cos(7 * a + ph[1] + u * 3)) }
  // The core: ribbed, its foot running out over the ground in swirling ridges.
  m.at().skin(0.3, 0.5)
  tube(m, [{ ...F[0], o: spine[0], t: 0 }, ...spine.slice(0, nc + 1).map((q, i) => ({ ...F[i], o: q, t: Math.max(1e-6, i / nc) }))], {
    keepRoot: true, sides: ctx.sides(o.close > 0.5 ? 30 : 42), cap: 'round', radius: t => t === 0 ? core * 0.002 : core * mix(1, 0.62, t), section: (a, t) => foot(t, a) * (1 + 0.07 * Math.cos(ribs / 2 * (a + o.twist * 0.6 * t))),
    paint: (t, a, q) => { const u = t * nc / n; on(Math.round(t * nc), u).flex(0).ink(ctx.mark(pal.stemAt(u * 0.8), q, u), ctx.ground(q) * 0.7).glow(pal.glow, 0.25 * smooth(0.5, 1, t) * lit) },
  })
  const inkAt = (u, x, rib) => { const c = u < 0.62 ? pal.stemAt(u / 0.62 * 0.95) : null, d = pal.discAt(clamp(0.35 + (u - 0.45) * 1.05)), k = smooth(0.36, 0.74, u), b = c ? [0, 1, 2].map(i => mix(c[i], d[i], k)) : d; return b.map(v => v * (0.72 + 0.32 * rib)) }
  const N = o.close > 0.5 ? 1 : o.folds, tips = []
  for (let i = 0; i < N; i++) {
    const shell = o.close > 0.5, q = N > 1 ? i / (N - 1) : 0.5, a0 = Math.PI + (q - 0.5) * o.wrap * TAU * 0.8 + (N > 1 ? rng.range(-0.14, 0.14) : 0), top = shell ? 1 : 1 - 0.1 * (i % 2) - 0.12 * rng.next() - 0.08 * Math.abs(q - 0.5), sc = 1 - 0.3 * Math.abs(q - 0.5) * 2, sd = rng.range(0, TAU), nv = ctx.k((fine ? 40 : 34) * (o.fine ?? 1), 10)
    const pleats = shell ? Math.round(o.pleats * 1.5) : o.pleats, M = Math.max(8, Math.round(pleats * (fine ? 4 * (o.fine ?? 1) : ctx.detail > 0.3 ? 2 : 1.25) * (shell ? 1.1 : 1))), W = D * (shell ? 0.62 : 0.72) * sc
    const spread = u => mix(core * 2.4, W, smooth(mix(0.34, 0.05, o.fanned), 1.02, u) ** 1.15) * (1 + 0.7 * Math.max(0, 1 - u / 0.14) ** 1.6)
    // A point of the sheet: x -1..1 across, u up, face 1 outside, -1 inside. The two faces meet at the edges and the lip.
    const point = (x, v, face) => {
      const u = v * top, j = Math.min(n, u * n), k = Math.min(n - 1, Math.floor(j)), f = j - k, A = F[k], B = F[k + 1], O = add(mul(A.o, 1 - f), mul(B.o, f)), X = norm(add(mul(A.x, 1 - f), mul(B.x, f))), Z = norm(add(mul(A.z, 1 - f), mul(B.z, f))), T = norm(add(mul(A.y, 1 - f), mul(B.y, f)))
      const dir = a => add(mul(X, Math.cos(a)), mul(Z, Math.sin(a))), low = Math.max(0, 1 - u / 0.14), rib = Math.cos(pleats * Math.PI * x * (shell ? 1 : 0.5) + sd), lip = smooth(0.62, 1, v), thick = mix(core * 0.32, core * 0.05, smooth(0, 0.85, v)) * Math.sqrt(Math.max(0, 1 - (shell ? 0 : x ** 8))) * Math.sqrt(Math.max(0, 1 - v ** 14))
      const tear = o.tatter * W * 0.16 * lip * (0.5 + 0.5 * Math.sin(x * (shell ? 9 * Math.PI : 14) + sd * 3)) ** 2, rim = o.frill * W * 0.075 * lip ** 1.5 * Math.sin((shell ? Math.round(o.frills * 1.3) * Math.PI : o.frills) * x + ph[2] + i), roll = o.roll * W * 0.3 * Math.max(0, (v - 0.8) / 0.2) ** 2
      if (shell) {
        const a = Math.PI + x * Math.PI + o.twist * u, w = spread(u) * 0.52, r = Math.max(core * 0.7, w * (1 + 0.09 * Math.sin(2 * x * Math.PI + ph[1])) + o.pleatDepth * 2.6 * w * rib * smooth(0.03, 0.2, u)) * (1 + 0.35 * low ** 2 * (1 + 0.6 * Math.cos(7 * a))) + roll + face * thick
        const g = add(add(O, mul(dir(a), r)), mul(T, rim - tear)); return [[g[0], Math.max(0, g[1]), g[2]], rib, T, dir(a), O]
      }
      const a = a0 + o.twist * u, R = dir(a), S = norm(cross(T, R)), w = spread(u) / 2, c = o.cup * x * x * w * smooth(0.02, 0.3, u) * 0.9, off = core * mix(0.75, 0.35, smooth(0.5, 1, u)) + D * 0.12 * smooth(0.45, 1, u), wide = x * w * (1 - 0.12 * o.cup * x * x)
      const out = off - c * (1 - 1.5 * o.wave * smooth(0.5, 1, u) * 0.4) + o.pleatDepth * w * 0.9 * rib * smooth(0.04, 0.25, v) + rim * (0.7 + Math.abs(x)) + roll + face * thick + low ** 1.8 * core * (1.1 + 0.45 * Math.cos(x * 5 + sd))
      const g = add(add(O, mul(R, out)), add(mul(S, wide), mul(T, -tear - roll * 0.6)))
      return [[g[0], Math.max(0, g[1]), g[2]], rib, T, R, O]
    }
    const cols = shell ? M : 2 * M, sheet = (u, v) => shell ? [u * 2 - 1, 1] : u <= 0.5 ? [u * 4 - 1, 1] : [3 - u * 4, -1]
    const draw = face => {
      m.at()
      surface(m, cols, nv, (u, v) => { const [x, f] = sheet(u, v); return point(x, v, face ?? f)[0] }, {
        loop: true, flip: shell ? face < 0 : true, paint: (u, v, q) => {
          const [x, f0] = sheet(u, v), f = face ?? f0, k = clamp(v * top), j = Math.round(k * n), rib = 0.5 + 0.5 * Math.cos(pleats * Math.PI * x * (shell ? 1 : 0.5) + sd), lip = smooth(0.86, 1, v), e = shell ? 0 : smooth(0.86, 1, Math.abs(x))
          const c = inkAt(k, x, f > 0 ? rib : 1 - rib), thin = smooth(0.25, 1, v)
          on(j, k).flex(H * 0.05 * o.frill, smooth(0.55, 1, v), phase + x * 0.12 + i * 0.07).skin(mix(0.35, 0.86, thin), 0.55, 0.12 + 0.2 * thin)
          m.ink(ctx.mark(lip > 0 ? c.map((w, z) => mix(w, pal.rim[z], lip * 0.65)) : c, q, k), ctx.ground(q) * (f > 0 ? 1 : 0.68 + 0.3 * v)).glow(f > 0 ? pal.glow : pal.glow2, clamp((1 - rib) ** 4 * 0.45 * smooth(0.12, 0.7, v) + Math.max(lip, e * v) * 0.45 * o.shine) * lit)
        },
      })
    }
    shell ? (draw(1), draw(-1)) : draw(null)
    for (const x of [-0.6, 0, 0.6]) tips.push(point(x, 1, 1)[0])
  }
  return { F, n, nc, core, fwd, side, flexAt, phase, D, spine, tips }
}

/** What lives in the curl: a heap of lit eggs on the core's end, and feelers reaching out from under the lip. */
export function brood(ctx, m, w, { eggs = 18, feelers = 14, size = 1, length = 1 } = {}) {
  const { pal } = ctx, rng = ctx.rng, lit = ctx.lit, e = w.F[w.nc], u = w.nc / w.n, r = w.core * 0.9 * size, bind = () => m.bind(w.flexAt(u), w.phase), top = add(mad(e.o, e.y, w.core * 0.2), mul(w.fwd, w.core * 0.45))
  bind(); m.at({ ...e, o: top }, r); m.skin(0.55, 0.6)
  surface(m, ctx.k(20, 8), ctx.k(9, 5), (a, v) => { const b = v * Math.PI, t = a * TAU, k = 1 + 0.12 * Math.sin(t * 3 + b * 4); return [Math.cos(t) * Math.sin(b) * k, -Math.cos(b) * 0.8, Math.sin(t) * Math.sin(b) * k] }, { loop: true, paint: (a, v, p) => m.flex(0).ink(pal.backAt(0.15 + v * 0.3), 0.6).glow(pal.glow, 0.12 * lit) })
  const N = Math.max(5, ctx.count(eggs)), big = Math.min(1.5, Math.sqrt(eggs / N))
  for (let i = 0; i < N; i++) {
    const h = 1 - (i + 0.5) / N * 1.45, a = i * 2.39996, s = Math.sqrt(Math.max(0, 1 - h * h)), d = [Math.cos(a) * s, h, Math.sin(a) * s], k = rng.range(0.2, 0.42) * big, q = [d[0] * 0.92, h * 0.72, d[2] * 0.92], ph = rng.next()
    m.skin(0.6, 0.95, 0.35); turned(m, mad(q, d, -k * 0.2), d, k * 0.62, PROFILES.ball, { sides: ctx.sides(10), paint: v => m.flex(0.12, v * 0.6, ph).ink(pal.nubAt(0.25 + v * 0.7), 0.5 + 0.5 * v).glow(pal.glow2, (0.25 + 0.7 * v) * lit) })
  }
  const n = ctx.detail > 0.3 ? feelers : Math.round(feelers * 0.6)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.2, 0.2), l = rng.range(2.4, 4.6) * length, ph = rng.next(), pts = [], bend = rng.range(-0.9, 0.9); let d = norm([Math.cos(a), 0.9, Math.sin(a)]), q = [Math.cos(a) * 0.55, 0.45, Math.sin(a) * 0.55]
    const steps = ctx.k(14, 6), fx = [w.fwd[0] * e.x[0] + w.fwd[1] * e.x[1] + w.fwd[2] * e.x[2], w.fwd[0] * e.y[0] + w.fwd[1] * e.y[1] + w.fwd[2] * e.y[2], w.fwd[0] * e.z[0] + w.fwd[1] * e.z[1] + w.fwd[2] * e.z[2]], dn = [-e.x[1], -e.y[1], -e.z[1]]
    for (let j = 0; j <= steps; j++) { pts.push(q); const t = j / steps; q = mad(q, d, l / steps); d = norm(add(d, add(mul(fx, 0.26), add(mul(dn, 0.24 * t), [Math.sin(a + bend * t * 5) * 0.1, 0, Math.cos(a + bend * t * 5) * 0.1])))) }
    tube(m, pts, { sides: ctx.sides(6), cap: 'round', radius: t => 0.075 * (1 - 0.72 * t) + 0.055 * smooth(0.9, 1, t), paint: t => m.flex(l * 0.2, t, ph).skin(0.7, 0.75).ink(pal.threadAt(t), 0.5 + 0.5 * t).glow(pal.glow, (0.1 + 0.8 * t ** 3) * lit) })
  }
  m.at()
}
