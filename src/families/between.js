// Families of team between: half plant, half creature. A plant's job done with an animal's body.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { add, clamp, cross, dist, dot, lerp, mad, mix, mul, norm, smooth, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { PROFILES, tube, turned } from '../core/shapes.js'
import { ride } from '../parts/ride.js'
import { embryo } from '../parts/swell.js'
import { at, dots, hold, sac, sided, veil } from '../parts/between.js'

const foot = (p, r) => ({ limbs: [{ nodes: [{ p, r, t: 0, flex: 0, phase: 0 }, { p: add(p, [0, r, 0]), r, t: 0.1, flex: 0.1, phase: 0 }], depth: 0 }], tips: [] })
const UP = [0, 1, 0]

defineFamily({
  id: 'ribvault', poster: 11, name: 'Ribvaults', habitat: 'between', echo: 'whale falls and the ribs of a boat', about: 'A rib cage grown from a seed. It lies on its keel, breathes through every rib at once, and keeps something alive in a clear sac hung from its roof.',
  height: [1.2, 6], skins: { plain: 4, mottled: 2, marbled: 2 }, roots: { web: 3, sprawl: 1, none: 1 }, nouns: ['vault', 'cage', 'keel', 'hull', 'chapel', 'cradle'],
  genes: { arms: [5, 10, 7, 'Rib pairs', 'shape'], long: [0.7, 1.4, 1, 'Keel length', 'shape'], meet: [0, 1, 0.6, 'Closed roof', 'shape'], veil: [0, 1, 0.5, 'Membrane', 'shape'], girth: [0.024, 0.04, 0.032, 'Rib width', 'shape'], breath: [0.45, 0.9], beat: [0, 0], throb: [0, 0], wave: [0, 0], ring: [0, 0], run: [0.4, 1], signal: [0.12, 0.3], train: [1, 3], restless: [0, 0.3] },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx, n = Math.round(g.arms), kind = ctx.once('kind', r => r.pick(['vault', 'tunnel', 'basket', 'interlace', 'vault']))
    const P = { vault: { K: 0.4, top: 0.94, fall: 0.5, wide: 0.27, low: 0.34, lean: 0.25, arch: 0.5 }, tunnel: { K: 0.6, top: 0.78, fall: 0.16, wide: 0.3, low: 0.48, lean: 0.06, arch: 0.3 }, basket: { K: 0.2, top: 0.9, fall: 0.2, wide: 0.36, low: 0.42, lean: 0.9, arch: 0 }, interlace: { K: 0.4, top: 0.92, fall: 0.4, wide: 0.25, low: 0.3, lean: 0.18, arch: 0.2 } }[kind]
    const K = H * P.K * g.long, kr = H * g.girth * 1.3, ky = kr * 0.72, bend = rng.range(-0.3, 0.3), a0 = rng.range(0, TAU), ca = Math.cos(a0), sa = Math.sin(a0), wide = rng.range(0.85, 1.15), seed = rng.range(0, 99), lop = rng.range(-0.14, 0.14), arch = P.arch * rng.next(), clearVeil = rng.chance(0.5)
    const rot = p => [p[0] * ca - p[2] * sa, p[1], p[0] * sa + p[2] * ca]
    const keel = x => rot([x * K, ky + arch * K * 0.22 * Math.max(0, 1 - x * x) + Math.max(0, x - 1) ** 1.6 * K * 0.8 - Math.max(0, -1 - x) * kr * 5, bend * K * (x * x - 0.33)])
    const mid = keel(0), T = norm(rot([1, 0, 0])), span = 0.76, dx = span * 2 / Math.max(1, n - 1), wR = Math.min(H * g.girth, dx * K * 0.55), NA = ctx.k(32, 12), NC = ctx.k(12, 5)
    const tt = (kind === 'interlace' ? 0.6 : mix(0.38, 0.48, g.meet)) * Math.PI
    stock.roots(ctx, m, foot([mid[0], 0, mid[2]], K * 0.45))
    hold(m, mid, T, () => {
      m.at()
      // The keel: a knuckled spine on the ground, one end diving into the soil, the other flicked up.
      const NK = ctx.k(70, 26), kp = Array.from({ length: NK + 1 }, (_, j) => keel(mix(-1.16, 1.3, j / NK))), knob = x => (0.5 + 0.5 * Math.cos((x + span) / dx * TAU)) ** 6
      tube(m, kp, { keepRoot: true, sides: ctx.sides(14), flat: 0.8, cap: 'point', radius: t => { const x = mix(-1.16, 1.3, t); return kr * (x < -1 ? 1 - (-1 - x) / 0.16 * 0.8 : x > 1 ? 1 - (x - 1) / 0.3 * 0.75 : 1) * (1 + 0.3 * knob(x)) }, paint: (t, a, p) => { const x = mix(-1.16, 1.3, t), k = knob(x); m.bind(0, 0.3).flex(0).skin(0.3, 0.55).ink(ctx.mark(pal.stemAt(0.06 + 0.22 * k + 0.1 * t), p, t), ctx.ground(p)).glow(pal.glow, (1 - smooth(0, 0.25, k)) * smooth(-0.95, -0.7, x) * (1 - smooth(0.7, 0.95, x)) * 0.55 * ctx.lit) } })
      const ribs = []
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
        const x = -span + i * dx + (kind === 'interlace' && s > 0 ? dx * 0.5 : 0), q = x / span, o = keel(x), Tx = norm(sub(keel(x + 0.01), keel(x - 0.01))), S = mul(norm(cross(Tx, UP)), s), U = norm(add(UP, mul(Tx, q * P.lean)))
        const top = (H * P.top - arch * K * 0.22) * (1 - P.fall * q * q) * (1 + lop * s) * rng.range(0.95, 1.04), Wd = H * P.wide * wide * (1 - 0.25 * q * q), c = kr * 0.8, Hb = (top - ky) * P.low, Ht = top - ky - Hb, Lc = Wd * rng.range(0.28, 0.5), gap = kind === 'interlace' ? 0 : Lc * 0.42 + H * 0.012, p2 = []
        for (let j = 0; j <= NA; j++) { const th = -Math.PI / 2 + (tt + Math.PI / 2) * j / NA; p2.push([c + Wd * Math.cos(th) + gap * smooth(-0.3, Math.PI / 2, th), Hb + (th < 0 ? Hb : Ht) * Math.sin(th)]) }
        // The tip rolls down into the cage, tighter and tighter.
        let [px, py] = p2[NA], d = [p2[NA][0] - p2[NA - 1][0], p2[NA][1] - p2[NA - 1][1]], turn = rng.range(1.8, 3.4); const l = Math.hypot(...d); d = [d[0] / l, d[1] / l]
        for (let j = 1; j <= NC; j++) { const f = j / NC, a = turn / NC * (0.4 + 1.2 * f), e = [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]; d = e; px += d[0] * Lc / NC * (1.25 - f * 0.6); py += d[1] * Lc / NC * (1.25 - f * 0.6); p2.push([px, py]) }
        const pts = p2.map(([u, v]) => add(o, add(mul(S, u), mul(U, v)))), inw = p2.map((_, j) => { const a = p2[Math.max(0, j - 1)], b = p2[Math.min(p2.length - 1, j + 1)], tx = b[0] - a[0], ty = b[1] - a[1], k = Math.hypot(tx, ty) || 1; return norm(add(mul(S, -ty / k), mul(U, tx / k))) })
        const rib = { pts, inw, s, i, x, U }; ribs.push(rib)
        const N = pts.length - 1
        tube(m, sided(pts, Tx), { keepRoot: true, sides: ctx.sides(12), flat: 0.42, cap: 'round', section: a => 1 + 0.4 * Math.abs(Math.sin(a)) ** 14, radius: t => wR * (1.15 - 0.72 * t) * (1 + 0.9 * Math.exp(-t * 14) + 0.25 * Math.exp(-((t - 0.07) ** 2) * 2500)) * (1 + 0.05 * Math.sin(t * 55 + i)), paint: (t, a, p, nn) => { const inner = dot(nn, inw[Math.round(t * N)]); m.bind(0, 0.3).flex(H * 0.02, t, 0.3).skin(0.3, 0.6).ink(ctx.mark(pal.stemAt(0.14 + t * 0.84), p, t), ctx.ground(p) * (0.75 + 0.25 * inner)).glow(pal.glow, smooth(0.35, 0.85, inner) * dots(t, 7, 6) * smooth(0.05, 0.2, t) * 0.9 * ctx.lit) } })
        const e = pts[N], ed = norm(sub(e, pts[N - 1]))
        m.flex(H * 0.02, 1, 0.3); turned(m, mad(e, ed, -wR * 0.3), ed, wR * 0.42, PROFILES.ball, { sides: ctx.sides(8), paint: v => m.skin(0.7, 0.9).ink(pal.nubAt(0.5 + v * 0.5)).glow(pal.glow2, 0.9 * ctx.lit) })
        // Studs along the back of each rib, thinning out towards the tip.
        for (let j = 3; j < NA; j += 3) { if (!rng.chance(0.75 - j / NA * 0.5)) continue; const out = mul(inw[j], -1), k = wR * rng.range(0.28, 0.45) * (1.1 - j / NA * 0.5); m.flex(H * 0.02, j / N, 0.3); turned(m, mad(pts[j], out, wR * 0.3), norm(add(out, mul(U, 0.3))), k, PROFILES.nub, { sides: 5, paint: v => m.skin(0.4, 0.6).ink(pal.nubAt(v * 0.8), 0.6 + 0.4 * v).glow(pal.glow2, v ** 3 * 0.3 * ctx.lit) }) }
        // A spine on the keel at each rib root.
        if (s > 0 || kind === 'interlace') { m.flex(0); turned(m, add(o, [0, kr * 0.9, 0]), norm(add(UP, mul(Tx, -0.35))), kr * 0.42, [[0.9, 0], [0.7, 0.8], [0.45, 1.8], [0.25, 2.6], [0, 3.2]], { sides: 6, paint: v => m.skin(0.3, 0.5).ink(pal.stemAt(0.2 + v * 0.5), 0.7 + 0.3 * v).glow() }) }
      }
      // Skin stretched part of the way up between neighbouring ribs.
      for (const s of [-1, 1]) {
        const side = ribs.filter(r => r.s === s)
        for (let i = 0; i + 1 < side.length; i++) {
          if (!rng.chance(0.3 + g.veil * 0.65)) continue
          const A = side[i], B = side[i + 1], to = Math.min(NA - 1, NA * mix(0.3, 0.92, g.veil) * rng.range(0.75, 1.15)), vs = rng.range(2.5, 4.5), sd = seed + i * 3 + s
          veil(m, A.pts, B.pts, { glass: clearVeil, from: 1.2, to, sag: NA * 0.12, nu: ctx.k(9, 5), nv: ctx.k(16, 7), seed: sd, bulge: (u, v, f) => mul(lerp(at(A.inw, f), at(B.inw, f), u), H * 0.014 * Math.sin(Math.PI * u)), paint: (u, v, f, p) => { const vein = Math.abs(Math.sin((u * vs + 0.3 * fbm(u * 3 + sd, v * 4, 0, 2)) * Math.PI)) ** 26, edge = smooth(0.82, 1, v), c = pal.discAt(clamp(0.25 + v * 0.55 + vein * 0.2)); m.bind(0, 0.3).flex(H * 0.02, f / (NA + NC), 0.3).skin(0.93 - vein * 0.4, 0.55, 0.15).ink(ctx.mark(c, p, 0.5), 0.6 + 0.4 * v).glow(pal.glow, clamp(vein * 0.4 + edge * 0.55) * ctx.lit) } })
        }
      }
      // The sac: hung on cords from the middle of the roof, swinging as one thing with what lives inside.
      const midR = ribs.filter(r => Math.abs(r.x) <= dx * 0.8 + 1e-6), att = midR.map(r => at(r.pts, NA - 2.5 - rng.range(0, 3)))
      if (!att.length) return
      const R = att.reduce((s, p) => add(s, mul(p, 1 / att.length)), [0, 0, 0]), roof = R[1] - ky, rs = Math.min(H * P.wide * wide * 0.5, roof * 0.22) * rng.range(0.85, 1.1), cy = ky + kr * 1.2 + rs * 1.4 + Math.max(0, roof - kr * 1.2 - rs * 3) * rng.range(0.15, 0.45), C = [R[0], cy, R[2]]
      ride(m, p => { const d = clamp((R[1] - p[1]) / Math.max(1e-6, R[1] - cy + rs)); return [H * 0.035 * d, d, 0.55] }, () => {
        embryo(ctx, m, C, rs * 0.78, rng.range(0.35, 1), rng.next()); m.at()
        const neck = sac(ctx, m, C, rs, norm(add(UP, mul(rng.dir(), 0.12))), { seed, tall: rng.range(1.05, 1.4) })
        for (const A of att) { const B = add(neck, mul(norm(sub(A, neck)), rs * 0.08)), sagD = dist(A, B) * 0.08; tube(m, Array.from({ length: 10 }, (_, j) => add(lerp(A, B, j / 9), [0, -sagD * Math.sin(Math.PI * j / 9), 0])), { keepRoot: true, sides: ctx.sides(5), cap: 'none', radius: t => Math.max(H * 0.0025, kr * 0.09) * (1 + 0.6 * smooth(0.8, 1, t)), paint: t => m.skin(0.6, 0.6).ink(pal.threadAt(0.2 + t * 0.6)).glow(pal.glow, 0.25 * ctx.lit) }) }
        for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + seed, p0 = add(C, [Math.cos(a) * rs * 0.3, -rs * 0.94, Math.sin(a) * rs * 0.3]), L = Math.min(cy - rs - H * 0.02, rs * rng.range(0.6, 1.2)); if (L < rs * 0.2) continue; const pts = Array.from({ length: 8 }, (_, j) => add(p0, [Math.cos(a) * L * 0.15 * j / 7, -L * j / 7, Math.sin(a) * L * 0.15 * j / 7])); tube(m, pts, { keepRoot: true, sides: 5, radius: t => rs * 0.025 * (1.2 - t * 0.6), paint: t => m.skin(0.7, 0.6).ink(pal.threadAt(t)).glow(pal.glow, t * 0.3 * ctx.lit) }); turned(m, pts[7], [0, -1, 0], rs * 0.06, PROFILES.drop, { sides: 7, paint: () => m.skin(0.8, 1).ink(pal.tip).glow(pal.glow2, 0.95 * ctx.lit) }) }
      })
    }, 0)
    m.at()
  },
})
