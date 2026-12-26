// Fluted masts in ruffled fins, and vaults: leaders that fan out under one heavy folded crown, or hold up shelves of their own.
// Adapted from Onyro Tools (MIT, Copyright (c) 2026 Onyro (Anthony Kyriazis)), web/sdk/src/recipes/coral-studio/geometry.js:
// the grooves that keep flowing along a sweep, fins whose inner edge stays in the wood while the outer edge gathers and rolls,
// the closed crown with its rounded colonies or quarter-circle maze, and the recessed polyps on it. See THIRD_PARTY.md.
import { add, clamp, dist, frame, GOLDEN, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { cells } from '../core/noise.js'
import { frames, surface, tube, turned } from '../core/shapes.js'

const UP = [0, 1, 0]

/** A grooved stem along pts. flexAt(u, p) says how far each height sways. Returns its frames and radius for whatever grows on it. */
export function fluted(ctx, m, pts, { r0, r1, flute = 0.6, phase = 0, flexAt, sides = 26, tone = [0.02, 0.7], cap = 'round', flare = 0.5, taper = 1, foot = true, lit = 0.25 } = {}) {
  if (foot) pts = [pts[0], mad(pts[0], UP, r0 * 0.03), ...pts.slice(1)] // closed underneath
  const { pal } = ctx, N = pts.length - 1, F = frames(pts), ph = phase * 17, rad = t => mix(r0, r1, t ** taper) * (1 + (foot ? flare * Math.exp(-t * 13) : 0))
  const groove = (a, t) => Math.sin(a * 7 + ph + t * 2) + 0.44 * Math.sin(a * 4 - t * 3)
  m.at().skin(0.3, 0.5)
  tube(m, F, {
    keepRoot: true, sides: ctx.sides(sides), cap, radius: t => (foot && t === 0 ? 0.001 : rad(t)), section: (a, t) => 1 + flute * (0.15 * groove(a, t) + 0.05 * Math.cos(a * 13 + 2 * ph + t * 4)),
    paint: (t, a, p) => { const i = Math.round(t * N), g = groove(a, t) / 1.44; m.root(pts[i], F[i].y, false).bind(flexAt(t, pts[i]), phase).flex(0).ink(ctx.mark(pal.stemAt(mix(tone[0], tone[1], t)).map(x => x * (0.82 + 0.26 * flute * g)), p, t), ctx.ground(p) * (0.86 + 0.14 * g)).glow(pal.glow, smooth(-0.35, -0.95, g) * lit * smooth(0.08, 0.5, t) * ctx.lit) },
  })
  m.recordLimb({ nodes: pts.map((p, i) => ({ p, r: rad(i / N), t: i / N, flex: flexAt(i / N, p), phase })), depth: foot ? 0 : 1 })
  return { F, N, rad }
}

/** Ruffled fins along a stem from fluted(). n: how many round it, width in metres at the widest, waves: gathers along the length. */
export function fins(ctx, m, stem, { n = 5, width = 0.2, wave = 0.8, waves = 6, wind = 0.8, phase = 0, flexAt, from = 0.03, to = 1, tail = 1, rows = 90, shine = 0.6 } = {}) {
  const { pal } = ctx, rng = ctx.rng, { F, N, rad } = stem, nv = ctx.k(rows, 22), nu = ctx.k(9, 4), turn = rng.range(0, TAU)
  for (let b = 0; b < n; b++) {
    const ph = rng.range(0, TAU), rot = turn + b / n * TAU + rng.range(-0.15, 0.15), big = rng.range(0.78, 1.14), t0 = from + rng.range(0, 0.07), t1 = to - rng.range(0, 0.06) * tail
    m.at()
    surface(m, nu, nv, (v, w) => {
      const t = mix(t0, t1, w), f = t * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, A = F[i], B = F[i + 1], O = lerp(A.o, B.o, k), X = norm(lerp(A.x, B.x, k)), Z = norm(lerp(A.z, B.z, k)), T = norm(lerp(A.y, B.y, k)), a = rot + wind * w + 0.17 * Math.sin(8 * w + ph)
      const rd = add(mul(X, Math.cos(a)), mul(Z, Math.sin(a))), cr = add(mul(Z, Math.cos(a)), mul(X, -Math.sin(a))), x = w * waves, slow = Math.sin(x * 1.35 + ph), pulse = Math.sin(x * 3.2 + ph + slow), rip = Math.sin(TAU * x + ph + v * 2.6 + 1.3 * pulse), gather = Math.sin(x * 2.1 + ph + v * 2.7 + 0.9 * slow)
      const r = rad(t), W = width * big * Math.min(1, Math.sin(Math.PI * clamp(w * 0.985 + 0.012)) ** 0.6 * 1.3) * mix(1, 0.62, w)
      const out = r * 0.55 + v * (r * 0.5 + W * (0.96 + 0.19 * slow + wave * (0.12 * pulse + 0.13 * v * rip))), side = W * (v * v * (0.16 + 0.42 * wave * gather + 0.4 * wave * rip + 0.07 * wave * v * Math.sin(TAU * x * 2.3 + ph + gather)) + 0.11 * v * slow), y = W * wave * 0.1 * v * v * Math.cos(TAU * x + ph)
      const p = add(add(O, mul(rd, out)), add(mul(cr, side), mul(T, y))); return [p[0], Math.max(0.002, p[1]), p[2]]
    }, {
      thin: true, paint: (v, w, p) => {
        const t = mix(t0, t1, w), i = Math.round(t * N), e = v ** 9, vein = Math.abs(Math.cos(w * waves * 14 + v * 2 + ph)) ** 8, c = lerp(pal.stemAt(mix(0.15, 0.85, t)), pal.discAt(clamp(0.2 + v * 0.65 + 0.1 * t)), smooth(0, 0.85, v))
        m.root(F[i].o, F[i].y, false).bind(flexAt(t, F[i].o), phase).flex(width * 0.45, v, phase + w * 1.7 + b * 0.13).skin(0.84, 0.55, 0.16).ink(ctx.mark(lerp(c, pal.rim, e * 0.85), p, t), 0.42 + 0.58 * smooth(0, 0.55, v)).glow(e > 0.4 ? pal.glow2 : pal.glow, clamp(e * shine + vein * 0.22 * (1 - v) * v * 3) * ctx.lit)
      },
    })
  }
}

/**
 * A closed crown standing over c: { point(t, a), t 0 the middle of its underside .. 1 the top; top(i, n): spots for polyps }.
 * kind: 'colony' (rounded swellings, three sizes), 'maze' (one folded ridge that never crosses itself), 'cushion' (soft lobes).
 */
export function vault(ctx, m, c, { R = 1, dome = 0.4, depth = 0.25, relief = 1, kind = 'colony', scale = 1, bind = [0.5, 0.3], oval = 0.9, grid = [150, 54], ruffle = 1 } = {}) {
  const { pal } = ctx, rng = ctx.rng, o = rng.range(0, 90), ph = rng.range(0, TAU), hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + o) * 43758.5453; return s - Math.floor(s) }, turn = rng.range(0, TAU), ct = Math.cos(turn), st = Math.sin(turn)
  const colony = (x, y) => { const [d] = cells(x + o, 0.5, y); return Math.sqrt(Math.max(0.001, 1 - 1.5 * d * d)) }
  const maze = (x, y) => { const u = x * 3.7 * scale + 0.22 * Math.sin(y * 8 + ph) + 0.17 * Math.sin(x * 6 + y * 3), v = y * 3.7 * scale + 0.24 * Math.sin(x * 7) + 0.13 * Math.sin(y * 8 - x * 3 + ph), i = Math.floor(u), j = Math.floor(v), a = u - i, b = hash(i, j) > 0.5 ? v - j : 1 - (v - j), d = Math.min(Math.hypot(a, b), Math.hypot(1 - a, 1 - b)); return Math.exp(-19 * (d - 0.5) ** 2) }
  const at = (t, a) => {
    const g = t * Math.PI, s = Math.sin(g), h = -Math.cos(g), u = s * Math.cos(a), v = s * Math.sin(a), up = smooth(-0.25, 0.35, h)
    const edge = 1 + s * s * ruffle * (0.1 * Math.sin(5 * a + ph) + 0.06 * Math.cos(8 * a) + 0.04 * Math.sin(13 * a - 0.5)), wave = Math.sin(u * 6 + ph) * Math.cos(v * 5 - 0.5) + 0.39 * Math.sin(13 * v + u * 5)
    let k = 0, tall = 0
    if (kind === 'colony') { k = (0.62 * colony(3.4 * scale * u + 0.26 * Math.sin(v * 9), 3.4 * scale * v + 0.32 * Math.cos(u * 8)) + 0.3 * colony(8.5 * scale * u, 8.5 * scale * v + 0.3 * Math.sin(14 * u))) / 0.92; tall = (k - 0.45) * 0.62 * relief } else if (kind === 'maze') { k = maze(u, v); tall = (k - 0.35) * 0.62 * relief } else { k = 0.5 + 0.25 * wave; tall = 0.4 * (k - 0.3) * relief }
    const rad = R * edge * (1 + 0.1 * tall * s), y = (1 - s * s) * dome * (0.35 + 0.65 * up) + depth * (h * (0.75 + 0.25 * s * s) + 0.13 * wave * ruffle + tall * up + 0.25 * tall * (1 - up))
    return { p: [c[0] + (u * ct - v * st) * rad, c[1] + depth * 0.75 + y, c[2] + (u * st + v * ct) * rad * oval], k, h, s }
  }
  const [au, av] = grid, nu = ctx.k(au, 30), nv = ctx.k(av, 14), info = []
  m.at().bind(...bind)
  surface(m, nu, nv, (u, v) => { const q = at(v, u * TAU); info.push(q); return q.p }, {
    loop: true, paint: (u, v, p) => {
      const q = info[Math.round(v * nv) * nu + Math.round(u * nu) % nu], top = smooth(-0.2, 0.3, q.h), gill = Math.abs(Math.cos(u * TAU * 24)), hi = kind === 'maze' ? q.k : smooth(0.35, 0.95, q.k)
      const c1 = lerp(pal.discAt(0.12), pal.discAt(0.95), hi), c0 = pal.stemAt(clamp(0.62 + 0.25 * q.s + 0.12 * (gill - 0.5)))
      m.root([c[0], p[1], c[2]], UP, false).flex(0).skin(0.55, 0.42, 0.08).ink(ctx.mark(lerp(c0, c1, top), p, 0.9), mix(0.5 + 0.25 * q.s, 0.42 + 0.58 * hi, top)).glow(kind === 'maze' ? pal.glow2 : pal.glow, clamp(top * (kind === 'maze' ? (1 - q.k) ** 6 * 0.6 : (1 - hi) ** 3 * 0.35) + (1 - top) * gill ** 14 * 0.2 * q.s) * ctx.lit)
    },
  })
  const spots = (n, low = -0.25) => Array.from({ length: n }, (_, i) => { const h = mix(low, 0.985, (i + 0.5) / n), t = Math.acos(-h) / Math.PI, a = i * GOLDEN + ph, q = at(t, a), e = 0.012, dt = sub(at(Math.min(1, t + e), a).p, at(t - e, a).p), da = sub(at(t, a + e * 3).p, at(t, a - e * 3).p); let d = norm([dt[1] * da[2] - dt[2] * da[1], dt[2] * da[0] - dt[0] * da[2], dt[0] * da[1] - dt[1] * da[0]]); if (d[0] * (q.p[0] - c[0]) + d[1] * (q.p[1] - c[1]) + d[2] * (q.p[2] - c[2]) < 0) d = mul(d, -1); return { p: q.p, d, k: q.k } })
  return { point: (t, a) => at(t, a).p, spots, bind }
}

const POLYP = [[0.5, -0.5], [0.8, 0.1], [1, 0.72], [0.98, 0.86], [0.6, 0.7], [0.2, 0.24], [0, 0.2]]
/** Recessed polyps with a petalled lip, and on the large ones a ring of fingers. size in metres; big ones are rare. */
export function polyps(ctx, m, spots, { size = 0.05, bind, fingers = 0 } = {}) {
  const { pal } = ctx, rng = ctx.rng, lit = ctx.lit, fat = ctx.detail < 0.4 ? 1.3 : 1
  for (const s of spots) {
    const k = size * (0.42 + 0.98 * rng.next() ** 2.4) * fat, d = norm(add(s.d, [0, 0.35, 0])), petals = rng.int(5, 8), ph = rng.next(), sides = ctx.detail > 0.6 ? petals * 2 : Math.max(5, petals)
    m.bind(...bind).skin(0.66, 0.6, 0.05); m.at(frame(s.p, d), k)
    turned(m, [0, 0, 0], UP, 1, POLYP, { sides, section: (a, v) => 1 + 0.13 * smooth(0.2, 0.5, v) * Math.cos(a * petals), paint: v => m.flex(0.1, v, ph).ink(v > 0.62 ? pal.throat : pal.nubAt(0.25 + v * 1.1), v > 0.62 ? 0.5 : 0.55 + 0.5 * v).glow(pal.glow2, (v > 0.7 ? 0.75 : v > 0.3 ? 0.25 : 0) * lit) })
    if (fingers && k > size * 0.8 && ctx.detail > 0.4) for (let i = 0; i < fingers; i++) { const a = i / fingers * TAU + ph, c = Math.cos(a), e = Math.sin(a), l = rng.range(0.7, 1.3); tube(m, [[c * 0.86, 0.66, e * 0.86], [c * (0.95 + l * 0.35), 0.8 + l * 0.6, e * (0.95 + l * 0.35)], [c * (1 + l * 0.85), 0.85 + l * 0.85, e * (1 + l * 0.85)]], { sides: 4, cap: 'round', radius: t => 0.1 - 0.045 * t, paint: t => m.flex(0.3, t, ph + i * 0.05).ink(pal.threadAt(t), 0.7 + 0.3 * t).glow(pal.glow2, 0.6 * t * lit) }) }
  }
  m.at()
}

/** Ribs that leave a leader's end and spread under a crown, each ending inside it. */
export function fanUnder(ctx, m, end, dir, r, crown, { n = 9, reach = 0.8, phase = 0.3, flex, from = 0, span = TAU } = {}) {
  const { pal } = ctx, rng = ctx.rng
  for (let i = 0; i < n; i++) {
    const far = i % 3 === 0 ? 0.35 : i % 3 === 1 ? 0.75 : 1, a = from + (i + 0.5) / n * span + rng.range(-0.1, 0.1), q = crown(far * reach, a), L = dist(end, q), A = mad(end, dir, L * 0.42), B = mad(q, norm(add([0, 1, 0], mul(norm(sub(q, end)), 0.35))), -L * 0.4), N = ctx.k(12, 5), r1 = r * mix(0.42, 0.3, far)
    const pts = Array.from({ length: N + 1 }, (_, j) => { const t = j / N, u = 1 - t; return [0, 1, 2].map(k => u * u * u * end[k] + 3 * u * u * t * A[k] + 3 * u * t * t * B[k] + t * t * t * q[k]) })
    m.at().skin(0.3, 0.5); tube(m, pts, { keepRoot: true, sides: ctx.sides(6), cap: 'round', radius: t => r1 * mix(1, 0.42, t) * (1 + 0.5 * Math.exp(-t * 9)), paint: (t, w, p) => m.root(pts[Math.round(t * N)], UP, false).bind(flex, phase).flex(0).ink(ctx.mark(pal.stemAt(0.66 + 0.24 * t), p, t), 0.62).glow(pal.glow, 0.18 * t * ctx.lit) })
  }
}
