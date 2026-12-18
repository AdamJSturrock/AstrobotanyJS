// Team kin2: fruit, seed and cone organs for kin trees. Most hang on a thread from a limb point (hang() in kin2.js).
import { add, clamp, cross, mad, mix, mul, norm, perp, smooth, sub, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { cells } from '../core/noise.js'
import { surface, tube, turned } from '../core/shapes.js'
import { burst, hang } from './kin2.js'

/** A round body at c, radius R. o: { ink(v), clear, glow, bumps (cell knobs, 0..1), seed, pits (lit pits at the knobs), stretch }. */
export function orb(ctx, m, c, R, { ink, clear = false, glow = 0, bumps = 0, pits = 0, seed = 0, up = [0, 1, 0], stretch = 1, soft } = {}) {
  const pal = ctx.pal, big = R / ctx.height, nu = ctx.k(big > 0.02 ? 16 : 10, 6), nv = Math.max(4, nu >> 1), x = perp(up), z = cross(up, x)
  const knob = d => { if (!bumps && !pits) return [0, 1]; const [f1] = cells(d[0] * 2.6 + seed, d[1] * 2.6, d[2] * 2.6); return [smooth(0.62, 0.1, f1), f1] }
  surface(m, nu, nv, (u, v) => {
    const a = u * TAU, b = v * Math.PI, d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)], [k, f1] = knob(d), r = R * (1 + bumps * 0.22 * k - pits * 0.3 * smooth(0.18, 0.02, f1))
    return add(c, add(add(mul(x, d[0] * r), mul(up, d[1] * r * stretch)), mul(z, d[2] * r)))
  }, { loop: true, glass: clear, paint: (u, v, p) => {
    const a = u * TAU, b = v * Math.PI, d = [Math.cos(a) * Math.sin(b), -Math.cos(b), Math.sin(a) * Math.sin(b)], [k, f1] = knob(d), pit = pits * smooth(0.2, 0.04, f1)
    m.skin(soft ?? (clear ? 0.9 : 0.5), clear ? 0.95 : 0.7, clear ? 0.25 : 0.1).ink(ink ? ink(v, k) : pal.discAt(0.3 + v * 0.5), 0.55 + 0.45 * v * (1 - pit * 0.6)).glow(pit > 0.05 ? pal.glow2 : pal.glow, clamp(glow * (0.25 + 0.75 * k) * (clear ? 0.4 : 1) + pit * 0.95) * ctx.lit)
  } })
}

/** Something curled and lit inside a clear fruit: a tapering coil, closed at both ends. */
export function curled(ctx, m, c, r, seed = 0) {
  const pal = ctx.pal, turns = 1.2 + (seed * 3.7 % 1) * 0.8, a0 = seed * 40, N = ctx.k(18, 9), pts = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, a = a0 + t * turns * TAU, q = mix(0.15, 0.7, t); return add(c, [Math.cos(a) * q * r, (t - 0.5) * 0.5 * r, Math.sin(a) * q * r]) })
  tube(m, pts, { sides: ctx.sides(6), cap: 'point', radius: t => r * (t < 0.02 ? 0 : mix(0.3, 0.08, t)), paint: t => m.skin(0.7, 0.8).ink(pal.discAt(0.2 + t * 0.7)).glow(t < 0.25 ? pal.glow2 : pal.glow, (0.3 + 0.7 * (1 - t)) * ctx.lit) })
}

/** A seed ball on a long stalk: a dry spiked ball on Earth; further gone the spikes turn to lit filaments round a clear ball with something curled inside. */
export function seedball(ctx, m, q, drop, R, a, { phase = 0, earth } = {}) {
  const pal = ctx.pal
  hang(ctx, m, q, drop, (e, d) => {
    const c = mad(e, d, R * 0.85), body = blend(earth ?? pal.stemAt(0.5), pal.tip, a * 0.7), clear = a > 0.5
    if (clear) curled(ctx, m, c, R * 0.55, phase)
    orb(ctx, m, c, R * (clear ? 0.8 : 0.6), { ink: v => clear ? pal.discAt(0.4 + v * 0.5) : body.map(x => x * (0.7 + 0.3 * v)), clear, glow: 0.2 + 0.5 * a, bumps: clear ? 0 : 0.8, seed: phase * 13 })
    burst(ctx, m, c, R * (0.75 + 0.9 * a), { n: ctx.count(Math.round(14 + 26 * a)), w: R * 0.06, len: 1, tip: 1.3 + a, ink: t => blend(body, pal.threadAt(t), a), tipInk: blend(body, pal.tip, a), glow: 0.1 + 0.8 * a, sway: 0.05 + 0.25 * a, phase })
    return R * (2.2 + a)
  }, { phase, ink: t => blend(pal.stemAt(0.6), pal.threadAt(t), a) })
}

/** A short bunch of glossy drupes at a shoot: olive-like on Earth, clear with a lit coil inside further gone. o: { n, R, drop, ink } */
export function bunch(ctx, m, q, a, { n = 4, R = ctx.height * 0.01, drop = ctx.height * 0.012, ink, phase = 0, stretch = 1.3 } = {}) {
  const pal = ctx.pal, rng = ctx.rng, clear = a > 0.55
  hang(ctx, m, q, drop, e => {
    for (let i = 0; i < n; i++) {
      const ang = i * 2.4 + phase * 9, r = R * (1 - i * 0.08), c = add(e, [Math.cos(ang) * R * 0.9 * (i ? 1 : 0), -r * stretch * 0.8 - i * R * 0.25, Math.sin(ang) * R * 0.9 * (i ? 1 : 0)])
      if (clear) curled(ctx, m, c, r * 0.6, phase + i * 0.13)
      orb(ctx, m, c, r, { ink: v => clear ? pal.discAt(0.35 + v * 0.55) : (ink ?? pal.tip).map(x => x * (0.65 + 0.35 * v)), clear, glow: 0.15 + 0.6 * a, stretch, seed: phase * 7 + i })
    }
    return R * (stretch + n * 0.3)
  }, { phase, sway: 0.25 })
}

/** An upright barrel cone on top of a limb: scale rings, lit between them further gone. */
export function barrel(ctx, m, q, L, a, { ink, phase = 0, up = [0, 1, 0] } = {}) {
  const pal = ctx.pal, prof = [[0, -0.15], [0.42, 0], [0.5, 0.15], [0.56, 0.6], [0.52, 1.05], [0.36, 1.32], [0, 1.42]], rings = 9
  m.bind(q.flex, q.phase); m.at(); m.anchor(q.p, up); m.held = true
  turned(m, mad(q.p, up, q.r * 0.6), up, L, prof, { sides: ctx.sides(9), section: (t, v) => 1 + 0.09 * Math.abs(Math.sin(v * rings * Math.PI)) + 0.04 * Math.sin(t * 6 + v * 20), paint: v => { const gap = smooth(0.85, 1, Math.cos(v * rings * Math.PI * 2)) * smooth(0.1, 0.3, v) * smooth(0.95, 0.75, v); m.flex(L * 0.03, v, phase).skin(0.3, 0.55).ink(blend(ink ?? pal.stemAt(0.6), pal.discAt(0.3 + v * 0.5), a * 0.6).map(x => x * (1 - gap * 0.5)), 0.6 + 0.4 * v).glow(pal.glow2, gap * smooth(0.2, 0.8, a) * 0.95 * ctx.lit) } })
  m.held = false; m.at()
}

/** A mangrove's propagule: a long green dart hanging from q that grows on the tree; further gone its tip and bands are lit. */
export function propagule(ctx, m, q, L, a, { phase = 0, ink } = {}) {
  const pal = ctx.pal, green = ink ?? [0.2, 0.35, 0.12]
  hang(ctx, m, q, L * 0.12, (e, d) => {
    turned(m, e, d, L / 7, [[0, 0], [0.13, 0.15], [0.1, 1], [0.13, 3], [0.16, 5], [0.1, 6.4], [0, 7]], { sides: ctx.sides(6), paint: v => { const band = smooth(0.85, 1, Math.sin(v * 40)); m.skin(0.4, 0.6).ink(blend(blend(green, [0.45, 0.15, 0.1], smooth(0.05, 0, v) + smooth(0.85, 1, v) * 0.7), pal.discAt(0.3 + 0.6 * v), 0.6 * a)).glow(pal.glow2, (smooth(0.85, 1, v) * 0.9 + band * 0.4) * a * ctx.lit) } })
    return L
  }, { phase, sway: 0.3 })
}

/** A great round cone of hooked scales at the end of an arm: closed and green on Earth; further gone its scales splay and glow at the tips round a clear heart. */
export function scaleball(ctx, m, c, R, a, { phase = 0, up = [0, 1, 0], ink } = {}) {
  const pal = ctx.pal, n = ctx.count(70), clear = a > 0.55, body = ink ?? [0.32, 0.36, 0.16]
  if (clear) curled(ctx, m, c, R * 0.5, phase)
  orb(ctx, m, c, R * 0.72, { ink: v => clear ? pal.discAt(0.35 + v * 0.5) : body.map(x => x * (0.7 + 0.4 * v)), clear, glow: 0.15 + 0.5 * a, up })
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, s = Math.sqrt(1 - y * y), g = i * 2.39996, d = norm(add([Math.cos(g) * s, y, Math.sin(g) * s], mul(up, 0.35 + 0.4 * a))), k = R * (0.16 + 0.12 * a)
    turned(m, mad(c, d, R * 0.6), d, k, [[0, 0], [0.55, 0.1], [0.35, 1.5], [0, 2.6 + 1.8 * a]], { sides: 4, paint: v => m.flex(R * 0.1 * a, v, phase).skin(0.35, 0.6).ink(blend(body, pal.nubAt(0.3 + 0.7 * v), 0.25 + 0.6 * a).map(x => x * (0.75 + 0.3 * v))).glow(pal.glow2, v ** 3 * a * 0.9 * ctx.lit) })
  }
}
