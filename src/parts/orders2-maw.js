// Maws: stemless monsters on the ground. Leathery warted lobes round a deep spiked bowl, cabbage-hard buds on the root they feed from,
// and the tall kind: one pleated hood round a wrinkled lit column. The lobes heave in turn round the bloom, like something breathing.
import { add, clamp, cross, curve, frame, GOLDEN, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { limbTube } from './stems.js'
import { limbOf, mixc, shade } from './orders2.js'

const UP = [0, 1, 0]
export const mawLook = r => ({ lobes: r.int(4, 7), wart: r.range(7, 13), warty: r.range(0.5, 1), cup: r.range(-0.12, 0.3), curl: r.range(0, 0.5), rise: r.range(0.3, 1.1), arch: r.range(0.9, 2.2), open: r.range(0.45, 0.72), deep: r.range(0.8, 1.3), spikes: r.range(0.6, 1.2), ring: r.chance(0.5), bracts: r.int(5, 7), seed: r.range(0, 99) })

/** A thick leathery lobe from the bowl's foot out over the ground: warts raised and pale on top, darker below. */
function lobe(ctx, m, F, a, r0, L, W, T, o, { ph = 0, dead = 0, hB = 0.1 } = {}) {
  const c = [0, 0, 0], pal = ctx.pal, out = [Math.cos(a), 0, Math.sin(a)], side = [-Math.sin(a), 0, Math.cos(a)], N = ctx.k(32, 10), sk = ctx.rng.range(-1, 1), seed = o.seed + a * 7
  // The lobe rises off the bowl's foot and arches over; low arches lie out on the ground like a rafflesia's, high ones stand as a crown.
  const mid = []; { let p = add(mul(out, r0), [0, hB * 0.3, 0]), d = add(mul(out, Math.cos(o.rise)), [0, Math.sin(o.rise), 0]); for (let i = 0; i <= N; i++) { const s = i / N; mid.push(add([p[0], Math.max(T * 0.95, p[1]), p[2]], mul(side, sk * L * 0.1 * s * s))); d = norm(add(mul(out, Math.cos(o.rise - (o.arch + dead * 0.8) * s)), [0, Math.sin(o.rise - (o.arch + dead * 0.8) * s) + (o.curl - dead * 0.6) * smooth(0.6, 1, s) * 1.4, 0])); p = mad(p, d, L / N) } }
  const fr = mid.map((p, i) => { const y = norm(sub(mid[Math.min(N, i + 1)], mid[Math.max(0, i - 1)])), z = norm(cross(side, y)); return { o: p, y, z } })
  const wd = s => W * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * s)) ** 0.55 * (1 + 0.2 * s), wart = p => o.warty * smooth(0.45, 0.1, cells(p[0] * o.wart / L + seed, p[1] * o.wart / L, p[2] * o.wart / L)[0])
  const flat = (u, v) => { const f = fr[Math.round(v * N)], ca = Math.cos(u * TAU), sa = Math.sin(u * TAU), w = wd(v), t = T * (1 - 0.45 * v) * (1 - ca * ca) ** 0.4 + T * 0.12, rim = (o.cup - dead * 0.3) * w * ca * ca + w * 0.06 * Math.sin(v * 9 + ca * 3 + seed) * ca * ca; return { f, ca, sa, w, t, rim } }
  m.at(F).root(mul(out, r0), out).bind(0, ph)
  surface(m, ctx.k(48, 14), N, (u, v) => { const { f, ca, sa, w, t, rim } = flat(u, v), b = add(f.o, add(mul(side, ca * w), mul(f.z, sa * t + rim))), k = sa > 0 ? wart(b) * sa ** 0.5 * T * 0.7 : 0; return mad(b, f.z, k * 1.6) }, {
    loop: true, paint: (u, v, p) => {
      const sa = Math.sin(u * TAU), top = smooth(-0.2, 0.4, sa), w = wart(p) * top, n = fbm(p[0] * 4 / L + seed, p[1] * 4 / L, p[2] * 4 / L, 3), edge = Math.abs(Math.cos(u * TAU)) ** 6
      let col = mixc(pal.backAt(clamp(0.12 + v * 0.35 + n * 0.3)), pal.discAt(0.45 + n * 0.3), top * 0.55); col = mixc(col, pal.rim, w * 0.75); col = mixc(col, pal.tip, edge * top * 0.25); col = shade(mixc(col, pal.base, dead * 0.7), 1 - dead * 0.35)
      m.flex(L * 0.1, v, ph).skin(0.25, 0.4 + w * 0.3, 0.05).ink(ctx.mark(col, m.world(p), 0.6), (0.5 + 0.5 * top) * (0.6 + 0.4 * smooth(0, T * 3, p[1]))).glow(pal.glow, (1 - dead) * w * 0.12 * ctx.lit)
    },
  })
}

/** The bowl: a thick wall, a pale diaphragm turned in over it, a throat that glows, and a floor of lit spikes. */
function bowl(ctx, m, F, Rb, hb, o, { ph = 0, dead = 0 } = {}) {
  const c = [0, 0, 0], pal = ctx.pal, Ro = Rb * o.open, seed = o.seed
  const ctl = [[Rb * 1.1, 0, 0], [Rb * 1.2, hb * 0.4, 0], [Rb * 1.06, hb * 0.82, 0], [Rb * 0.84, hb * 1.0, 1], [mix(Rb * 0.84, Ro, 0.5), hb * 1.02, 1], [Ro * 1.04, hb * 0.98, 1], [Ro * 0.96, hb * 0.86, 2], [mix(Ro, Rb * 0.8, 0.6), hb * 0.55, 2], [Rb * 0.66, hb * 0.28, 2], [Rb * 0.4, hb * 0.16 * (2 - o.deep), 3], [0.001, hb * 0.24 * (2 - o.deep), 3]]
  const prof = curve(ctl, ctx.k(30, 12)), nv = prof.length - 1, spot = p => smooth(0.3, 0.1, cells(p[0] * 9 / Rb + seed, p[1] * 9 / Rb, p[2] * 9 / Rb)[0])
  m.at(F).root(c, UP).bind(0, ph)
  surface(m, ctx.k(64, 20), nv, (u, v) => { const q = prof[Math.round(v * nv)], a = u * TAU, r = q[0] * (1 + 0.04 * Math.sin(a * o.lobes + seed) * smooth(1.5, 0.5, q[2])), y = q[1] + (q[2] === 1 ? 0 : 0); return [c[0] + Math.cos(a) * r, c[1] + y, c[2] + Math.sin(a) * r] }, {
    loop: true, paint: (u, v, p) => {
      const q = prof[Math.round(v * nv)], z = q[2], n = fbm(p[0] * 5 / Rb + seed, p[1] * 5 / Rb, p[2] * 5 / Rb, 3), s = spot(p), depth = 1 - q[1] / hb
      let col, ao = 1, gl = 0
      if (z < 0.5) { col = mixc(pal.backAt(0.2 + n * 0.3), pal.rim, s * 0.5 * o.warty); ao = 0.55 + 0.45 * q[1] / hb }
      else if (z < 1.5) { col = mixc(pal.rim, pal.backAt(0.25), s * 0.85); col = mixc(col, pal.tip, 0.2) }
      else { col = mixc(pal.discAt(0.3 + n * 0.25), pal.throat, depth * 0.8); ao = 0.35 + 0.65 * (1 - depth); gl = depth * 0.55 }
      m.flex(Rb * 0.03, clamp(1 - z / 3), ph).skin(0.3, 0.55).ink(shade(ctx.mark(col, m.world(p), 0.6), 1 - dead * 0.4), ao).glow(pal.glow, gl * (1 - dead * 0.8) * ctx.lit)
    },
  })
  // Spikes crowd the floor and climb the lower wall, tips lit.
  const floor = r => { const t = clamp(r / (Rb * 0.66)); return mix(hb * 0.24 * (2 - o.deep), hb * 0.28, t) }
  const n = ctx.count(Math.round(150 * o.spikes))
  for (let i = 0; i < n; i++) {
    const q = Math.sqrt((i + 0.5) / n) * Rb * 0.7, a = i * GOLDEN, p = [c[0] + Math.cos(a) * q, c[1] + floor(q) - hb * 0.02, c[2] + Math.sin(a) * q], d = norm([Math.cos(a) * q / Rb * 0.7, 1, Math.sin(a) * q / Rb * 0.7]), k = mix(hb * 0.32, Rb * 0.05, (q / Rb / 0.7) ** 1.5) * ctx.rng.range(0.75, 1.2)
    turned(m, p, d, k, [[0.42, 0], [0.36, 1.2], [0.24, 2.6], [0.1, 3.6], [0, 4.4]], { sides: ctx.sides(6), paint: v => m.flex(k * 0.6, v, ph + a / TAU * 0.2).skin(0.5, 0.6).ink(mixc(pal.nubAt(0.2 + v * 0.5), pal.tip, v * v), 0.5 + 0.5 * v).glow(pal.glow2, v ** 3 * 0.9 * (1 - dead) * ctx.lit) })
  }
}

/** A hard bud like a skull of cabbage: overlapping leathery bracts round a core, the top ones parting when it is near to open. */
function bud(ctx, m, c, r, open, o, ph) {
  const pal = ctx.pal, rng = ctx.rng, seed = rng.range(0, 99)
  m.at().root(c, UP).bind(0, ph)
  surface(m, ctx.k(20, 10), ctx.k(12, 6), (u, v) => { const a = u * TAU, b = v * Math.PI, k = r * 0.82 * (1 + 0.06 * noise(Math.cos(a) * 2 + seed, Math.sin(a) * 2, b)); return [c[0] + Math.cos(a) * Math.sin(b) * k, c[1] + r * 0.78 - Math.cos(b) * k * 0.92, c[2] + Math.sin(a) * Math.sin(b) * k] }, { loop: true, paint: (u, v, p) => m.flex(0.02 * r, v, ph).skin(0.3, 0.5).ink(mixc(pal.backAt(0.3), pal.rim, smooth(0.32, 0.12, cells(p[0] * 9 / r, p[1] * 9 / r, p[2] * 9 / r)[0]) * 0.6), 0.6).glow(pal.glow, v * open * 0.4 * ctx.lit) })
  for (let L = 0; L < 3; L++) {
    const k = o.bracts + L, rl = r * (0.86 + L * 0.07), top = mix(0.25, 0.75, L / 2) * Math.PI * (1 - open * 0.25), span = TAU / k * 0.72
    for (let j = 0; j < k; j++) {
      const a0 = j / k * TAU + L * 0.6 + seed, lift = open * (0.4 + L * 0.3)
      surface(m, ctx.k(9, 5), ctx.k(8, 4), (u, v) => { const a = a0 + (u - 0.5) * 2 * span * (1 - 0.25 * v * v), b = mix(Math.PI * 0.97, top, v), w = Math.cos((u - 0.5) * Math.PI) , k2 = rl * (1 + 0.05 * w + lift * smooth(0.5, 1, v) * 0.5); const y = -Math.cos(b) * k2 * 0.95, s = Math.sin(b) * k2 * (1 + lift * smooth(0.6, 1, v) * 0.4); return [c[0] + Math.cos(a) * s, c[1] + r * 0.78 + y, c[2] + Math.sin(a) * s] }, {
        thin: true, paint: (u, v, p) => { const e = Math.abs(u - 0.5) * 2, vein = Math.abs(Math.sin(u * 7 * Math.PI)) ** 12 * (1 - v * 0.5); m.flex(r * 0.05 * (L + 1), v, ph + j / k * 0.1).skin(0.2, 0.45).ink(shade(mixc(pal.stemAt(0.15 + v * 0.35 + L * 0.1), pal.rim, vein * 0.3 + smooth(0.85, 1, e) * 0.2), 0.7 + 0.3 * v), 0.55 + 0.45 * v).glow(pal.glow, vein * 0.15 * ctx.lit) },
      })
    }
  }
}

/** A gnarled host root crawling through the clearing. Returns its points. */
function host(ctx, m, from, to, r, ph) {
  const rng = ctx.rng, mid = add(mul(add(from, to), 0.5), [rng.range(-1, 1) * r * 6, 0, rng.range(-1, 1) * r * 6]), pts = curve([from, mid, to], ctx.k(26, 10)).map((p, i, A) => [p[0], r * (0.55 + 0.4 * Math.sin(i * 0.9)) * (1 - Math.sin(Math.PI * i / (A.length - 1)) * 0), p[2]])
  m.skin(0.15, 0.35); limbTube(ctx, m, limbOf(pts, { r0: r, r1: r * 0.6, f0: 0, f1: 0.02, ph }), { sides: 10, dense: 2, section: (a, t) => 1 + 0.18 * noise(t * 14, Math.cos(a), Math.sin(a)), color: (t, T, a, p) => shade(ctx.pal.stemAt(0.1 + 0.2 * noise(p[0] * 9, p[1] * 9, p[2] * 9)), 0.8) })
  return pts
}

/** The tall kind: a buried tuber, a pleated hood flaring out of it, maroon inside, and a wrinkled column far taller than the hood, ringed in lit pores. */
function corpse(ctx, m, H, o) {
  const pal = ctx.pal, rng = ctx.rng, seed = o.seed, hs = H * rng.range(0.38, 0.5), R0 = H * 0.08, R1 = H * rng.range(0.3, 0.44), waves = rng.int(5, 9), pleats = rng.int(16, 28), lean = [rng.range(-0.08, 0.08), 0, rng.range(-0.08, 0.08)]
  m.at().root([0, 0, 0], UP).bind(0, 0)
  surface(m, ctx.k(28, 12), ctx.k(10, 6), (u, v) => { const a = u * TAU, b = v * Math.PI, k = H * 0.15 * (1 + 0.12 * fbm(Math.cos(a) * 2 + seed, Math.sin(a) * 2, b, 3)); return [Math.cos(a) * Math.sin(b) * k * 1.15, H * 0.02 - Math.cos(b) * k * 0.55, Math.sin(a) * Math.sin(b) * k * 1.15] }, { loop: true, paint: (u, v, p) => m.flex(0).skin(0.15, 0.3).ink(mixc(pal.stemAt(0.15), pal.rim, smooth(0.3, 0.12, cells(p[0] * 30 / H, p[1] * 30 / H, p[2] * 30 / H)[0]) * 0.4), 0.55 + 0.45 * v).glow() })
  const hood = (u, v, inset) => { const a = u * TAU, pl = Math.cos(a * pleats), r = mix(R0, R1, v ** 0.75) * (1 + 0.06 * pl * v) - inset, y = H * 0.06 + v * hs + v ** 2 * H * 0.09 * Math.sin(a * waves + seed) - v * v * hs * 0.12 * Math.max(0, Math.cos(a - seed)); return [Math.cos(a) * r + lean[0] * y, y, Math.sin(a) * r + lean[2] * y] }
  const spots = p => smooth(0.3, 0.12, cells(p[0] * 22 / H + seed, p[1] * 22 / H, p[2] * 22 / H)[0])
  m.skin(0.35, 0.5)
  surface(m, ctx.k(72, 24), ctx.k(16, 8), (u, v) => hood(u, v, 0), { loop: true, paint: (u, v, p) => m.flex(hs * 0.08, v, u).ink(mixc(pal.leafAt(0.2 + v * 0.5), pal.rim, spots(p) * 0.55), 0.55 + 0.45 * v).glow() })
  surface(m, ctx.k(72, 24), ctx.k(16, 8), (u, v) => hood(u, v, H * 0.008 * (1.2 - v)), { loop: true, flip: true, paint: (u, v) => { const pl = 0.5 + 0.5 * Math.cos(u * TAU * pleats); m.flex(hs * 0.08, v, u).ink(shade(mixc(pal.throat, pal.discAt(0.4), v), 0.65 + 0.35 * pl), 0.4 + 0.6 * v).glow(pal.glow, (1 - v) ** 2 * 0.5 * ctx.lit) } })
  const nr = ctx.k(120, 40); tube(m, Array.from({ length: nr + 1 }, (_, i) => hood(i / nr, 1, H * 0.004)), { keepRoot: true, sides: ctx.sides(6), cap: 'none', radius: () => H * 0.007, paint: t => m.flex(hs * 0.08, 1, t).ink(pal.rim, 0.9).glow(pal.glow2, 0.3 * ctx.lit) })
  // The column: thick, wrinkled, swollen near the top; pores in rising spirals light one after another.
  // One column, or a few leaning apart from one foot.
  const cols = rng.weighted({ 1: 3, 2: 1, 3: 1 }) | 0
  for (let j = 0; j < cols; j++) {
    const top = H * rng.range(0.85, 1) * (j ? 0.75 : 1), az = seed + j / cols * TAU, sp = cols > 1 ? 0.18 : 0, nc = ctx.k(30, 12), col = Array.from({ length: nc + 1 }, (_, i) => { const t = i / nc, y = H * 0.04 + t * top; return [lean[0] * y * 1.3 + Math.cos(az) * sp * y * t + Math.sin(t * 3 + seed + j) * H * 0.01, y, lean[2] * y * 1.3 + Math.sin(az) * sp * y * t] }), w = cols > 1 ? 0.75 : 1, rad = t => H * w * mix(0.035, 0.075, smooth(0, 0.7, t)) * (1 - 0.55 * smooth(0.82, 1, t))
    m.at().root([0, 0, 0], UP)
    tube(m, col, { keepRoot: true, sides: ctx.sides(28), radius: rad, section: (a, t) => 1 + 0.08 * noise(Math.cos(a) * 3 + seed + j, Math.sin(a) * 3, t * 22) + 0.05 * Math.sin(a * 11 + t * 30), paint: (t, a) => { const pore = Math.abs(Math.sin(a * 6 + t * 70)) ** 30; m.bind(t * 0.6, 0.2 + j * 0.2).flex(0).skin(0.35, 0.55).ink(mixc(pal.stemAt(0.25 + t * 0.4), pal.tip, smooth(0.25, 0.9, t) * 0.8), 0.6 + 0.4 * t).glow(pal.glow2, pore * smooth(0.3, 0.9, t) * ctx.lit) } })
  }
}

/** A gnarled burl of host root under a tilted bloom, so it can lift the bloom's lower side off the ground. */
function burl(ctx, m, c, R, h, seed) {
  const pal = ctx.pal
  m.at().root([c[0], 0, c[2]], UP).bind(0, 0)
  surface(m, ctx.k(30, 12), ctx.k(12, 6), (u, v) => { const a = u * TAU, b = v * Math.PI / 2, n = fbm(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6, v * 2, 3), k = R * (1 + 0.28 * n) * (1 + 0.15 * Math.cos(a * 3 + seed)); return [c[0] + Math.cos(a) * Math.cos(b) * k, (Math.sin(b) * h + 0.25 * n * h) * smooth(0, 0.15, v), c[2] + Math.sin(a) * Math.cos(b) * k] }, { loop: true, paint: (u, v, p) => m.flex(0).skin(0.15, 0.35).ink(shade(mixc(pal.stemAt(0.12 + 0.2 * v), pal.rim, smooth(0.25, 0.08, cells(p[0] * 14 / R, p[1] * 14 / R, p[2] * 14 / R)[0]) * 0.3), 0.7 + 0.3 * v), 0.5 + 0.5 * v).glow() })
}

export function maw(ctx, m) {
  const { rng, g, pal, height: H } = ctx, o = ctx.once('maw', mawLook), plan = ctx.once('plan', r => r.weighted({ single: 3, pair: 2, ring: 3, corpse: 2 })), a0 = rng.range(0, TAU)
  const bloom = (c, tilt, az, D, ph, dead = 0) => {
    const F = frame(c, norm([Math.cos(az) * Math.sin(tilt), Math.cos(tilt), Math.sin(az) * Math.sin(tilt)])), Rb = D * 0.2, hb = D * 0.24 * o.deep, k = o.lobes, L = D * 0.36, W = Math.PI * Rb * 1.25 / k * 1.9, T = D * 0.05
    for (let i = 0; i < k; i++) lobe(ctx, m, F, a0 + ph * 3 + i / k * TAU + rng.range(-0.08, 0.08), Rb * 0.95, L * rng.range(0.9, 1.1), W, T, o, { ph: i / k, dead, hB: hb * 0.35 })
    bowl(ctx, m, F, Rb, hb, o, { ph, dead }); m.at()
    return (Rb + L) * Math.sin(tilt)
  }
  const buds = (pts, n, R) => { for (let i = 0; i < n; i++) { const p = pts[Math.round(rng.range(0.05, 0.95) * (pts.length - 1))], r = R * rng.range(0.55, 1); bud(ctx, m, [p[0] + rng.range(-1, 1) * R * 0.3, 0, p[2] + rng.range(-1, 1) * R * 0.3], r, rng.chance(0.45) ? rng.range(0.3, 0.9) : 0, o, i / n) } }
  const dx = [Math.cos(a0), 0, Math.sin(a0)], seed = o.seed
  if (plan === 'corpse') {
    corpse(ctx, m, H, o)
    const root = host(ctx, m, mad([0, 0, 0], dx, -H * 0.45), mad([0, 0, 0], dx, H * 0.55), H * 0.025, 0)
    buds(root.filter(p => Math.hypot(p[0], p[2]) > H * 0.25), rng.int(1, 3), H * 0.08)
  } else if (plan === 'ring') {
    // A mound of host root with blooms on its flanks, each leaning out.
    const n = rng.int(3, 4), R = H * 0.3, h = H * rng.range(0.22, 0.32)
    host(ctx, m, mad([0, 0, 0], dx, -H * 0.75), mad([0, 0, 0], dx, H * 0.7), H * 0.03, 0)
    burl(ctx, m, [0, 0, 0], R, h, seed)
    for (let i = 0; i < n; i++) { const az = a0 + (i + 0.5) / n * TAU, t = rng.range(0.55, 0.85), D = H * rng.range(0.45, 0.6), r = R * 0.72; bloom([Math.cos(az) * r, h * 0.62, Math.sin(az) * r], t, az, D, i / n, i === n - 1 && rng.chance(0.4) ? 0.8 : 0) }
    buds([[0, h * 0.8, 0], [0, h * 0.8, 0]], 1, H * 0.1)
    buds(host(ctx, m, mad([0, 0, 0], dx, H * 0.2), mad([0, 0, 0], [dx[2], 0, -dx[0]], H * 0.8), H * 0.022, 0.3).filter(p => Math.hypot(p[0], p[2]) > R * 1.4), rng.int(1, 3), H * 0.09)
  } else {
    const root = host(ctx, m, mad([0, 0, 0], dx, -H * 0.8), mad([0, 0, 0], dx, H * 0.85), H * 0.03, 0)
    const az = a0 + rng.range(1, 2) * rng.sign(), t = rng.range(0.15, 0.35)
    burl(ctx, m, [0, 0, 0], H * 0.34, H * 0.1 + H * 0.56 * Math.sin(t) * 0.8, seed)
    bloom([0, H * 0.56 * Math.sin(t) * 0.75 + H * 0.04, 0], t, az, H, 0)
    if (plan === 'pair') { const p = mad([0, 0, 0], dx, H * 0.66), t2 = rng.range(0.3, 0.6); burl(ctx, m, p, H * 0.22, H * 0.06 + H * 0.35 * Math.sin(t2) * 0.8, seed + 3); bloom([p[0], H * 0.35 * Math.sin(t2) * 0.75 + H * 0.03, p[2]], t2, a0 + 0.3, H * 0.62, 0.5, rng.chance(0.6) ? rng.range(0.5, 1) : 0) }
    buds(root.filter(p => Math.hypot(p[0], p[2]) > H * 0.45 && Math.hypot(p[0] - dx[0] * H * 0.66, p[2] - dx[2] * H * 0.66) > H * 0.4), rng.int(2, 4), H * 0.09)
  }
  m.at()
}
