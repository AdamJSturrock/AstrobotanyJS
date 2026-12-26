// Oral discs and sail crowns: folded bells, long-fingered discs, budded wells, helix trumpets, star discs, rolling saddles, veils.
// Adapted from Onyro Tools (MIT, Copyright (c) 2026 Onyro (Anthony Kyriazis)), web/sdk/src/recipes/hybrid/oral-disc.js and
// tideglass.js: the profile that runs from the neck over the lip to a puckered slit, fingers rooted on the very folds beneath them,
// and petals seated on the rim's own wave. See THIRD_PARTY.md. Rewritten to draw in one frame, sway, breathe and carry light.
import { add, clamp, curve, dirToLocal, mix, mul, norm, smooth, TAU } from '../core/math.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'

/** name: [what the crown is like]. reach is about how far it stretches past its radius. */
export const DISCS = {
  bell: { tall: 1.55, lip: [3, 0.2, 5, 0.075], bands: 3, reach: [0.16, 0.34], width: 0.03, segs: 7, bend: 0.14 },
  aurora: { tall: 1, lip: [3, 0.055, 5, 0.022], bands: 3, reach: [0.55, 1.15], width: 0.026, segs: 13, bend: 0, swirl: 0.35 },
  ember: { tall: 0.8, lip: [2, 0.04, 5, 0.03], bands: 6, reach: [0.09, 0.2], width: 0.036, segs: 4, bend: 0.28, well: 0.2 },
  moon: { tall: 0.85, lip: [3, 0.05, 4, 0.03], bands: 3, reach: [0.28, 0.6], width: 0.028, segs: 9, bend: 0.1 },
}
export const SAILS = {
  flute: { R: 0.52, H: 1.25, ribs: 12, depth: 0.15, wave: [6, 0.17], twist: 0.08, count: 12, sail: false },
  helix: { R: 0.44, H: 0.95, ribs: 9, depth: 0.15, wave: [3, 0.06], twist: 1.24, count: 9, sail: true },
  nova: { R: 0.86, H: 0.26, ribs: 9, depth: 0.2, wave: [3, 0.05], twist: 0.22, count: 20, sail: false },
  manta: { R: 0.7, H: 0.38, ribs: 9, depth: 0.08, wave: [2, 0.24], twist: 0.22, count: 8, sail: true },
  veil: { R: 0.38, H: 0.46, ribs: 9, depth: 0.08, wave: [3, 0.06], twist: 0.22, count: 11, sail: true },
  medusa: { R: 0.34, H: 0.66, ribs: 8, depth: 0.08, wave: [3, 0.06], twist: 0.22, count: 22, sail: false, jelly: true },
}

const NECK = [[0.004, -0.34], [0.7, -0.3], [1, 0]]
/**
 * A folded disc on frame f, radius R, on a neck as wide as the stalk it grows from (r, metres), which it enters.
 * o: { kind, sectors (fingers round the rim), length and curl of the fingers, phase }. The brush's bind is the caller's.
 */
export function oralDisc(ctx, m, f, R, r, { kind = 'moon', sectors = 36, length = 1, curl = 0.6, phase = 0 } = {}) {
  const K = DISCS[kind], { pal } = ctx, rng = ctx.rng, lit = ctx.lit, spin = phase * TAU, neck = clamp(r / R, 0.04, 0.26), long = K.reach[1] * length, span = 1 + long, A = span * 0.15
  // Neck, underside, lip, disc, puckered mouth, throat.
  const rows = [...NECK.map(([a, h]) => [a * neck, h * neck * 3.4]), [neck * 1.3, 0.1], [0.4, 0.2], [0.76, 0.27], [0.95, 0.4], [1, 0.54], [0.95, 0.61], [0.84, 0.64], [0.74, 0.64], [0.64, 0.62], [0.54, 0.6], [0.42, 0.59], [0.3, 0.58], [0.2, 0.585], [0.135, 0.63], [0.095, 0.6], [0.067, 0.48], [0.003, 0.44]], lipK = 7, last = rows.length - 1
  const nv = ctx.k(last * 1.7, 12), nu = Math.max(14, Math.round(sectors * (ctx.detail > 0.6 ? 2.6 : ctx.detail > 0.3 ? 1.6 : 0.9))), [n1, a1, n2, a2] = K.lip, tall = K.tall
  const line = curve(rows, 100), rowAt = k => line[Math.round(clamp(k / last) * 100)]
  const spot = (k, a) => {
    const [rad, h] = rowAt(k), q = a + 0.12 * Math.sin(5 * rad + spin), fold = Math.cos(sectors * a), slit = smooth(12, 18, k), wide = smooth(neck * 1.4, 0.6, rad)
    const wave = rad * rad * (a1 * Math.sin(n1 * q + spin) + a2 * Math.cos(n2 * q)) + 0.022 * rad * fold * wide * (k > lipK ? 1.5 : 1) - (K.well && k > lipK ? K.well * (1 - rad) * smooth(0, 0.1, 1 - rad) : 0)
    const out = rad * (1 + wide * (0.055 * Math.cos(4 * q + spin) + 0.014 * fold)) * (1 + slit * 0.55 * (Math.cos(2 * q) - 0.6) * 0.6)
    return [Math.cos(q) * out, h * (k > 2 ? tall : 1) + wave, Math.sin(q) * out]
  }
  m.at(f, R)
  surface(m, nu, nv, (u, v) => spot(v * last, u * TAU), {
    loop: true, paint: (u, v, p) => {
      const k = v * last, [rad] = rowAt(k), a = u * TAU, under = k < lipK, rib = Math.abs(Math.cos(sectors * a / 2)), mouth = smooth(0.3, 0.12, rad)
      const c = under ? pal.backAt(clamp(0.05 + rad * 0.85)) : pal.discAt(clamp(rad * 0.98 + 0.1 * (rib - 0.5))).map(x => x * (0.74 + 0.3 * mix(1, rib, smooth(0.08, 0.35, rad))))
      m.flex(A, clamp(rad / span, 0, 1), phase).skin(under ? 0.72 : 0.8, 0.62, 0.12).ink(ctx.mark(c, m.world(p), 0.85), under ? 0.55 + 0.4 * rad : 0.6 + 0.4 * smooth(0, 0.5, rad) - 0.2 * mouth)
      m.glow(under ? pal.glow : mouth > 0.4 ? pal.glow2 : pal.glow, clamp(under ? rib ** 10 * 0.28 * rad : mouth * 0.8 + (1 - rib) ** 5 * 0.35 * rad + smooth(0.9, 1, rad) * 0.3) * lit)
    },
  })
  // Fingers in rows, each standing on the fold below it.
  const bands = K.bands, per = Math.max(7, Math.round(sectors * (ctx.detail > 0.6 ? 1 : ctx.detail > 0.3 ? 0.62 : 0.36))), fat = Math.sqrt(sectors / per), rowsN = ctx.detail > 0.3 ? bands : Math.max(1, Math.round(bands * 0.5)), up = dirToLocal(f, [0, 1, 0]), drift = dirToLocal(f, ctx.drift)
  for (let b = 0; b < rowsN; b++) {
    const k = K.well ? lipK - 0.3 + b * (6 / rowsN) * 0.85 : lipK + 0.15 + b * 0.95 * bands / rowsN, outer = 1 - b / Math.max(1, bands)
    for (let j = 0; j < per; j++) {
      const v1 = rng.next(), bias = rng.next() - 0.5, tone = rng.next(), a = (j + 0.5 * (b % 2)) / per * TAU, p0 = spot(k, a), [rad] = rowAt(k), l = mix(K.reach[0], K.reach[1], v1) * length * (0.75 + 0.25 * outer)
      const ca = Math.cos(a), sa = Math.sin(a), slope = K.bend + 0.1 + (K.well ? 0.2 * outer : 0.38 * outer), n = ctx.k(K.segs, 3), pts = []
      for (let i = 0; i <= n; i++) {
        const t = i / n, d = l * t, side = d * (bias * 0.6 + curl * 0.26 * Math.sin(t * 4 + spin + j) + (K.swirl ?? 0) * Math.sin(spin + a + 2 * t)), out = d * (slope + t * 0.26 - (K.swirl ? 0.2 * t * t * curl : 0)), lift = d * (1 - 0.25 * slope + 0.15 * Math.sin(t * 3 + j)) - 0.012 * (1 - t) ** 5
        // Long fingers feel the current and the sky more than the disc they grow on.
        const w = smooth(0.35, 1.1, l) * t * t * l * 0.5; pts.push([p0[0] + ca * out - sa * side + (up[0] * 0.5 + drift[0] * 0.5) * w, p0[1] + lift * (1 - 0.25 * w) + (up[1] * 0.5 + drift[1] * 0.5) * w, p0[2] + sa * out + ca * side + (up[2] * 0.5 + drift[2] * 0.5) * w])
      }
      const w0 = K.width * (0.84 + 0.3 * tone) * fat, s0 = rad / span, s1 = clamp(s0 + l / span, 0, 1)
      tube(m, pts, {
        sides: ctx.sides(K.segs > 5 ? 6 : 6), cap: 'round', radius: t => w0 * (K.segs < 6 ? 0.68 + 0.42 * Math.sin(t * 2.9) : 1 - 0.72 * t + 0.1 * Math.sin(6 * t) + 0.42 * smooth(0.88, 1, t)),
        paint: t => m.flex(A, mix(s0, s1, t), phase + a / TAU * 0.18 * t).skin(0.74, 0.7).ink(pal.threadAt(clamp(0.05 + t + (tone - 0.5) * 0.2)), 0.55 + 0.45 * t).glow(t > 0.8 ? pal.glow2 : pal.glow, clamp(0.08 + t ** 3 * 0.85) * lit),
      })
    }
  }
  m.at()
}

/** A pleated trumpet or disc with petals seated on its rim, fluttering filaments and a pearl. Same arguments as oralDisc. */
export function sailCrown(ctx, m, f, R, r, { kind = 'helix', length = 1, curl = 0.6, phase = 0, pearls = 1 } = {}) {
  const K = SAILS[kind], { pal } = ctx, lit = ctx.lit, spin = phase * TAU, Rr = K.R, H = K.H, neck = clamp(r / R, 0.04, 0.2), span = Rr + 0.75 * length, A = span * 0.16, ribs = K.ribs
  const pleat = (a, k) => Math.cos(ribs * a + k * K.twist), waveAt = (a, k) => K.wave[1] * Math.sin(K.wave[0] * a + spin) + (K.jelly || K.wave[0] === 2 ? 0 : 0.03 * pleat(a, k)), swell = (a, k) => 1 + K.depth * pleat(a, k) + (kind === 'manta' ? 0.25 * Math.sin(2 * a + spin) : 0)
  const rows = [...NECK.map(([a, h]) => [a * neck, h * neck * 3.4]), [neck * 1.2, H * 0.23], [Math.max(neck * 1.3, Rr * 0.37), H * 0.57], [Rr * 0.74, H * 0.76], [Rr, H], [Rr * 0.97, H + 0.05], [Rr * 0.8, H + 0.035], [Rr * 0.5, H * 0.94 + 0.04], [Rr * 0.23, H * 0.84], [Rr * 0.02, H * 0.8]], last = rows.length - 1, lipK = 6, line = curve(rows, 80), rowAt = k => line[Math.round(clamp(k / last) * 80)]
  const spot = (k, a) => { const [rad, h] = rowAt(k), q = Math.min(1, rad / Rr), s = smooth(neck * 1.1, Rr * 0.5, rad), e = mix(1, swell(a, k), s) * rad; return [Math.cos(a) * e, h + q * q * waveAt(a, k), Math.sin(a) * e] }
  const nu = Math.max(16, Math.round(ribs * (ctx.detail > 0.6 ? 8 : ctx.detail > 0.3 ? 5 : 3))), nv = ctx.k(last * 1.9, 10)
  m.at(f, R)
  surface(m, nu, nv, (u, v) => spot(v * last, u * TAU), {
    loop: true, paint: (u, v, p) => {
      const k = v * last, [rad] = rowAt(k), q = clamp(rad / Rr), a = u * TAU, under = k < lipK, rib = 0.5 + 0.5 * pleat(a, k)
      m.flex(A, clamp(rad / span), phase).skin(0.78, 0.66, 0.18).ink(ctx.mark((under ? pal.backAt(clamp(q * 0.95)) : pal.discAt(clamp(0.08 + q * 0.92))).map(x => x * (0.7 + 0.34 * rib)), m.world(p), 0.85), under ? 0.55 + 0.45 * q : 0.5 + 0.5 * q).glow(pal.glow, clamp((1 - rib) ** 4 * 0.55 * q + (under ? 0 : (1 - q) ** 2 * 0.7)) * lit)
    },
  })
  const n = Math.max(5, Math.round(K.count * (ctx.detail > 0.3 ? 1 : 0.7))), beads = []
  for (let i = 0; i < n; i++) {
    const a = spin + i * TAU / n, odd = i % 2, l = (0.82 + 0.19 * Math.sin(i * 17 + spin)) * length, petal = K.sail || (!K.jelly && odd), steps = ctx.k(petal ? (K.sail ? 18 : 12) : K.jelly ? 18 : 12, 5), pts = []
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, arc = t * Math.PI, seatA = a + t * ((kind === 'helix' ? 1.06 : 0.17) + curl * 0.32) + 0.11 * Math.sin(arc + spin), on = (1 - t) ** 4, seat = spot(lipK + 0.4, seatA), sr = Math.hypot(seat[0], seat[2])
      const rad = Rr * 0.8 + t * (K.sail ? 0.57 : K.jelly ? 0.6 : 0.36) * l + 0.11 * Math.sin(arc), h = H - 0.055 + l * ((K.sail ? 0.46 : K.jelly ? 0.65 : 0.23) * Math.sin(arc * 0.82) + t * (odd ? 0.19 : -0.025) - curl * t * t * (K.jelly ? 0.62 : 0.32))
      const e = mix(rad, sr, on), y = mix(h, seat[1] - 0.01, on); pts.push([Math.cos(seatA) * e, y, Math.sin(seatA) * e])
    }
    const s0 = Rr / span, ph = phase + i / n * 0.15
    if (petal) {
      const wide = (K.sail ? 0.34 : 0.13) * Math.min(1.3, l + 0.2), nw = ctx.k(K.sail ? 16 : 8, 4)
      surface(m, nw, steps, (u, v) => {
        const j = Math.round(v * steps), p = pts[j], q = pts[Math.min(steps, j + 1)], o = pts[Math.max(0, j - 1)], x = (u - 0.5) * 2, d = norm([q[0] - o[0], q[1] - o[1], q[2] - o[2]]), ang = Math.atan2(p[2], p[0]) + v * 0.4, s = [-Math.sin(ang), 0, Math.cos(ang)], nn = norm([d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]])
        const w = wide * (0.1 + Math.sin(Math.PI * clamp(0.06 + v * 0.93)) ** 0.7), e = Math.abs(x), lift = w * (0.32 * x * x + e ** 2.2 * smooth(0.05, 0.5, v) * (0.13 * Math.sin(v * 11 + i * 2.4 + x * 2) + 0.07 * Math.sin(v * 27 + i + x * 3)) + 0.05 * Math.cos(x * 9) - 0.06 * Math.exp(-((x * 7) ** 2)))
        return add(add(p, mul(s, x * w)), mul(nn, -lift))
      }, { thin: true, paint: (u, v, p) => { const x = Math.abs(u - 0.5) * 2; m.flex(A, mix(s0, 1, v), ph).skin(0.88, 0.62, 0.25).ink(ctx.mark(pal.discAt(clamp(0.26 + v * 0.45 + x * x * 0.32 + 0.05 * Math.cos(x * 9))), m.world(p), 0.9), (0.62 + 0.38 * smooth(0, 0.4, v)) * (0.9 + 0.1 * x)).glow(pal.glow, clamp((1 - smooth(0, 0.16, x)) * 0.45 * (1 - v * 0.6) + smooth(0.85, 1, x) * 0.35 * v) * lit) } })
    } else {
      tube(m, pts, { sides: ctx.sides(6), cap: 'round', radius: t => (K.jelly ? 0.034 : 0.022) * (1 - 0.8 * t), paint: t => m.flex(A, mix(s0, 1, t), ph).skin(0.74, 0.7).ink(pal.threadAt(t), 0.6 + 0.4 * t).glow(pal.glow, (0.08 + 0.6 * t ** 3) * lit) })
      const e = pts.at(-1), b = pts.at(-2); beads.push([e, norm([e[0] - b[0], e[1] - b[1], e[2] - b[2]]), ph])
    }
  }
  for (const [p, d, ph] of beads) turned(m, add(p, mul(d, -0.012)), d, 0.03 * pearls, PROFILES.ball, { sides: ctx.sides(7), paint: v => m.flex(A, 1, ph).skin(0.5, 0.95, 0.3).ink(pal.tip).glow(pal.glow2, 0.9 * lit) })
  // The eye: a pearl resting in the throat.
  const eye = Rr * (kind === 'nova' || kind === 'manta' ? 0.2 : 0.3)
  turned(m, [0, H * 0.8 - eye * 0.25, 0], [0, 1, 0], eye, PROFILES.ball, { sides: ctx.sides(16), section: (a, v) => 1 + 0.06 * Math.cos(a * ribs + v * 3), paint: v => m.flex(A, 0, phase).skin(0.5, 0.95, 0.35).ink(pal.throat, 0.7 + 0.3 * v).glow(pal.glow2, (0.35 + 0.6 * v) * lit) })
  m.at()
}
export const REACH = kind => kind in DISCS ? 1 + DISCS[kind].reach[1] * 0.35 : SAILS[kind].R + 0.35
