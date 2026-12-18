// Batveils: dark wing bracts stretched over finger ribs, a hanging cluster of lit bells, and long whiskers that search.
import { add, clamp, cross, GOLDEN, mad, mix, mul, norm, perp, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { mixc, scale } from './orders1.js'

const BELL = [[0.15, 0], [0.45, 0.15], [0.8, 0.55], [1, 1.1], [1.05, 1.45], [0.9, 1.6], [0.55, 1.5], [0.4, 1.3], [0, 1.25]]

/**
 * A wing: a membrane stretched between finger ribs that fan out from `a`. out: where it reaches, nrm: the side it shows.
 * L: longest finger. o: { fingers, sweep, scallop, sag, cup, dark, veins }. Its swing grows towards the edge.
 */
export function wing(ctx, m, a, out, nrm, L, o, { phase = 0, amp = 0.2, along = 0.3, side = 1 } = {}) {
  const { pal, rng } = ctx, x = norm(sub(out, mul(nrm, out[0] * nrm[0] + out[1] * nrm[1] + out[2] * nrm[2]))), y = norm(cross(nrm, x)), k = o.fingers, seed = rng.range(0, 30)
  // Finger directions in the wing's plane, from leading edge (up) to trailing edge (down), longest first.
  const ang = i => mix(o.lead, o.trail, i / (k - 1)), len = i => L * mix(1, 0.42, (i / (k - 1)) ** 0.9), dir = t => add(mul(x, Math.cos(t)), mul(y, Math.sin(t) * side))
  const R = u => { const f = u * (k - 1), i = Math.min(k - 2, Math.floor(f)), q = f - i; return mix(len(i), len(i + 1), q) * (1 - o.scallop * Math.sin(Math.PI * q) ** 1.5) }
  const sagAt = u => { const f = u * (k - 1), q = f - Math.min(k - 2, Math.floor(f)); return Math.sin(Math.PI * q) }
  const pos = (u, v) => { const t = mix(ang(0), ang(k - 1), u), r = R(u) * v, d = dir(t); return add(a, add(mul(d, r), mul(nrm, -(o.sag * sagAt(u) * v * v + o.cup * v * v) * L * 0.25))) }
  m.root(a, out)
  surface(m, ctx.k(10 * (k - 1), 16), ctx.k(9, 5), pos, {
    thin: true, paint: (u, v, p) => {
      const f = u * (k - 1), rib = Math.abs(f - Math.round(f)), vein = smooth(0.06, 0, rib), fine = Math.abs(Math.sin((f * 4 + v * 3) * Math.PI)) ** 30, edge = smooth(0.9, 1, v), n = fbm(p[0] * 3 + seed, p[1] * 3, p[2] * 3, 3)
      const base = mixc(scale(pal.stemAt(clamp(0.05 + v * 0.3 + n * 0.3)), 0.55), pal.discAt(0.3 + v * 0.5), o.tint)
      m.flex(amp, along + v * (1 - along), phase).skin(0.8, 0.45, 0.1).ink(ctx.mark(mixc(mixc(base, pal.disc, fine * 0.25 + vein * 0.3), pal.rim, edge * 0.5), p, 0.7), 0.55 + 0.45 * v).glow(pal.glow, (vein * 0.5 + fine * 0.3) * o.veins * ctx.lit)
    },
  })
  for (let i = 0; i < k; i++) { // finger ribs, thick at the wrist, bowed a little
    const t = ang(i), d = dir(t), l = len(i), pts = Array.from({ length: 7 }, (_, j) => { const s = j / 6; return add(a, add(mul(d, l * s), mul(nrm, Math.sin(Math.PI * s) * l * 0.04 - (o.cup * s * s) * L * 0.25))) })
    tube(m, pts, { sides: ctx.sides(6), cap: 'point', radius: s => L * 0.018 * (1.3 - s), paint: s => m.flex(amp, along + s * (1 - along), phase).skin(0.4, 0.6).ink(mixc(scale(pal.stemAt(0.2 + s * 0.3), 0.5), pal.disc, o.tint * 0.5)).glow(pal.glow, s * o.veins * 0.4 * ctx.lit) })
  }
}

/** A cluster of lit bells hanging under the wings on threads of different lengths. */
export function bells(ctx, m, c, size, n, { phase = 0, amp = 0.2, along = 0.3 } = {}) {
  const { pal, rng } = ctx
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, q = Math.sqrt((i + 0.5) / n), l = size * rng.range(1, 3.2) * (0.5 + q), d = norm([Math.cos(a) * q * 0.9, -1, Math.sin(a) * q * 0.9]), e = mad(c, d, l), s = size * rng.range(0.55, 1) * (1.1 - q * 0.3), open = rng.chance(0.7)
    tube(m, [c, add(mad(c, d, l * 0.5), [0, l * 0.12, 0]), e], { sides: ctx.sides(5), radius: t => size * 0.07 * (1.2 - t * 0.5), paint: t => m.flex(amp, along + t * 0.3, phase + i * 0.05).skin(0.4, 0.5).ink(pal.stemAt(0.3 + t * 0.4)).glow() })
    turned(m, e, d, s, open ? BELL : PROFILES.drop, { sides: ctx.sides(9), section: (t, v) => 1 + 0.08 * Math.cos(t * 6) * v, paint: v => m.flex(amp, along + 0.3, phase + i * 0.05).skin(0.7, 0.75, 0.15).ink(open ? mixc(pal.discAt(0.3 + v * 0.5), pal.tip, smooth(0.6, 1, v)) : scale(pal.discAt(0.25), 0.7), 0.5 + 0.5 * v).glow(pal.glow2, (open ? 0.25 + 0.75 * smooth(0.5, 1, v) : 0.15) * ctx.lit) })
  }
}

/** Long fine whiskers that hang, drift and search, a lit bead at each end. They stop short of the ground. */
export function whiskers(ctx, m, c, n, L, w, { phase = 0, along = 0.3, up = 0 } = {}) {
  const { pal, rng } = ctx
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.3, 0.3), l = L * rng.range(0.5, 1.15), N = ctx.k(22, 9), pts = [], q = rng.range(0, 6), f = rng.range(0.6, 1.5), goal = norm([ctx.drift[0] * 0.2, up ? 0.6 : -1, ctx.drift[2] * 0.2]); let p = c, d = norm([Math.cos(a) * 0.8, up ? 0.4 : -0.5, Math.sin(a) * 0.8])
    for (let k = 0; k <= N; k++) { const t = k / N; pts.push(p); const nx = mad(p, d, l / N); if (nx[1] < ctx.height * 0.02) break; p = nx; d = norm(add(steer(d, goal, 1.8 / N), [Math.cos(q + t * 8 * f) * 0.1, 0, Math.sin(q + t * 6 * f) * 0.1])) }
    if (pts.length < 4) continue
    const M = pts.length - 1, ll = l * M / N
    tube(m, pts, { sides: ctx.sides(5), cap: 'point', radius: t => w * (1.3 - t * 0.9), paint: t => m.flex(ll * 0.45, along + t * (1 - along), phase + i * 0.09).skin(0.5, 0.5).ink(mixc(scale(pal.stemAt(0.3), 0.8), pal.threadAt(t), t), 0.6 + 0.4 * t).glow(pal.glow, smooth(0.7, 1, t) * 0.4 * ctx.lit) })
    turned(m, pts[M], norm(sub(pts[M], pts[M - 1])), w * 2.2, PROFILES.drop, { sides: 6, paint: () => m.flex(ll * 0.45, 1, phase + i * 0.09).skin(0.8, 0.9).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit) })
  }
}

/** One bat flower at c: wings spread on either side of `face`, bells under them, whiskers below. S: wing length. hang: upside down, roosting. */
export function batflower(ctx, m, c, face, S, o, { phase = 0, bf = 0, hang = false, four = false } = {}) {
  const { rng } = ctx, f = norm([face[0], 0, face[2]]), side = norm(cross([0, 1, 0], f)), amp = S * 0.22
  m.at().bind(bf, phase)
  const set = four ? [[side, 1], [mul(side, -1), -1], [f, 1], [mul(f, -1), -1]] : [[side, 1], [mul(side, -1), -1]]
  for (const [s, sg] of set) {
    const out = norm(add(mul(s, 1), [0, hang ? -o.lift * 1.6 - 0.6 : o.lift, 0])), nrm = norm(sub(four && Math.abs(s[0] * f[0] + s[2] * f[2]) > 0.5 ? cross(s, [0, 1, 0]) : f, mul(out, 0))), a = mad(c, out, S * 0.04)
    wing(ctx, m, a, out, nrm, S * rng.range(0.92, 1.08), o, { phase: phase + (sg > 0 ? 0 : 0.12), amp: amp / S, along: 0.25, side: sg })
  }
  m.at().bind(bf, phase)
  // A ribbed collar of small bracts where the wings meet.
  for (let i = 0; i < 7; i++) { const q = i / 7 * TAU, d = norm([Math.cos(q), 0.6, Math.sin(q)]); turned(m, mad(c, [0, -1, 0], S * 0.03), d, S * 0.022, PROFILES.spine, { sides: 4, section: t => 1 + 0.6 * Math.abs(Math.cos(t)), paint: v => m.flex(amp, 0.2 + v * 0.05, phase).skin(0.5, 0.6).ink(mixc(scale(ctx.pal.stemAt(0.25), 0.6), ctx.pal.disc, v * 0.4), 0.6 + 0.4 * v).glow() }) }
  bells(ctx, m, mad(c, [0, -1, 0], S * 0.08), S * 0.12, o.bells, { phase, amp, along: 0.25 })
  whiskers(ctx, m, mad(c, [0, -1, 0], S * 0.05), o.whiskers, S * o.whiskerLen, S * 0.007, { phase, along: 0.25, up: o.rising })
}
