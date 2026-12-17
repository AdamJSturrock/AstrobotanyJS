// Families of team between: half plant, half creature. A plant's job done with an animal's body.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { add, clamp, cross, curve, dist, dot, lerp, mad, mix, mul, norm, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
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

defineFamily({
  id: 'backbone', poster: 25, name: 'Backbones', habitat: 'between', echo: 'tree ferns and the spine of a snake', about: 'A column of vertebrae that rises, arches over and coils its tail. Each bone is a fluted drum with three spurs and a pair of fronds for ribs; the discs between them glow, and a swallow runs down it like a wave.',
  height: [1, 5], skins: { plain: 4, mottled: 2, marbled: 2 }, roots: { web: 3, none: 1 }, nouns: ['spine', 'column', 'serpent', 'chord', 'ladder', 'vertebra'],
  genes: { girth: [0.035, 0.06, 0.045, 'Bone width', 'shape'], arms: [1, 1.7, 1, 'Columns', 'shape'], curl: [0.6, 1.4, 1, 'Tail coil', 'shape'], coverLength: [0.7, 1.4], spur: [0.6, 1.5, 1, 'Spurs', 'shape'], breath: [0.4, 0.9], beat: [0.2, 0.5], tempo: [0.2, 0.5], throb: [0, 0], restless: [0.4, 1.2], run: [0.5, 1], signal: [0.2, 0.6], train: [1.5, 4], wave: [0, 0], ring: [0, 0] },
  build(ctx, m) {
    const { rng, g, height: H } = ctx, kind = ctx.once('kind', r => r.pick(['arch', 'swan', 'hook', 'arch', 'lean'])), frond = ctx.once('frond', r => r.pick(['comb', 'strap', 'comb', 'fan'])), a0 = rng.range(0, TAU), X = [Math.cos(a0), 0, Math.sin(a0)]
    stock.roots(ctx, m, foot([0, 0, 0], H * g.girth * 1.6))
    column(ctx.fork('col0'), m, [0, 0, 0], a0, H, kind, frond)
    if (Math.round(g.arms) > 1) { const s = rng.range(0.62, 0.8); column(ctx.fork('col1'), m, mul(X, H * rng.range(0.8, 1)), a0 + Math.PI + rng.range(-0.5, 0.5), H * s, kind === 'lean' ? 'arch' : kind, frond) }
    m.at()
  },
})
const SPINES = { arch: [[0, 0.02], [0.01, 0.3], [0.08, 0.62], [0.3, 0.9], [0.6, 0.88], [0.8, 0.62], [0.86, 0.38]], swan: [[0, 0.02], [0.1, 0.22], [0.2, 0.42], [0.1, 0.64], [-0.04, 0.82], [0.06, 1], [0.26, 1.02], [0.36, 0.86]], hook: [[0, 0.02], [0.02, 0.4], [0.1, 0.78], [0.28, 0.98], [0.48, 0.96], [0.6, 0.76], [0.62, 0.52]], lean: [[0, 0.02], [0.06, 0.25], [0.2, 0.5], [0.38, 0.7], [0.6, 0.8], [0.82, 0.78], [0.98, 0.66]] }
/** One column of vertebrae standing at `base`, arching towards angle a. */
function column(ctx, m, base, a, H, kind, frondKind) {
  const { rng, g, pal } = ctx, X = [Math.cos(a), 0, Math.sin(a)], Z = [-Math.sin(a), 0, Math.cos(a)], r0 = H * g.girth, wob = rng.range(0, 9), fl = rng.int(9, 16), gapK = rng.range(1.5, 1.95)
  const main = curve(SPINES[kind].map(([x, y], i) => i ? [x + rng.range(-0.04, 0.04), y * rng.range(0.92, 1.05)] : [x, y]), ctx.k(110, 44)).map(([x, y]) => [x * H, Math.max(r0 * 0.5, y * H)])
  // The tail rolls up into a coil, turning faster as it thins; it rolls the other way if it would touch the ground.
  const coil = sign => { const n = ctx.k(56, 22), Lc = H * 0.34 * g.curl, turn = mix(2.2, 4.4, rng.next()) * g.curl, out = []; let [x, y] = main[main.length - 1], [px, py] = main[main.length - 2], d = [x - px, y - py]; const l = Math.hypot(...d); d = [d[0] / l, d[1] / l]; for (let j = 1; j <= n; j++) { const f = j / n, e = turn / n * (0.3 + 1.6 * f) * sign; d = [d[0] * Math.cos(e) - d[1] * Math.sin(e), d[0] * Math.sin(e) + d[1] * Math.cos(e)]; x += d[0] * Lc / n * (1.35 - f * 0.9); y += d[1] * Lc / n * (1.35 - f * 0.9); out.push([x, y]) } return out }
  let tail = coil(rng.sign()); if (Math.min(...tail.map(p => p[1])) < r0 * 0.6) tail = coil(-Math.sign(tail[tail.length - 1][0] - main[main.length - 1][0]) || 1); if (Math.min(...tail.map(p => p[1])) < r0 * 0.6) { const lo = Math.min(...tail.map(p => p[1])); tail = tail.map(([x, y]) => [x, y + (r0 * 0.6 - lo) * smooth(0, 0.3, (y - lo) / H + 0.01)]) }
  const pts = [...main, ...tail].map(([x, y]) => add(base, add(mul(X, x), add([0, y, 0], mul(Z, H * 0.05 * Math.sin(x / H * 4 + wob) * smooth(0, H * 0.3, y)))))), cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + dist(pts[i], pts[i - 1]))
  const Lt = cum[cum.length - 1], R = s => r0 * (1 - 0.84 * clamp(s / Lt) ** 1.1)
  let j = 0; const atS = s => { while (j < pts.length - 2 && cum[j + 1] < s) j++; const u = clamp((s - cum[j]) / (cum[j + 1] - cum[j] || 1)); return { p: lerp(pts[j], pts[j + 1], u), T: norm(sub(pts[Math.min(pts.length - 1, j + 2)], pts[Math.max(0, j - 1)])) } }
  const V = []; for (let s = r0 * 0.4; s < Lt - R(s) * 0.5;) { const r = R(s), sp = r * gapK * 0.92, q = atS(s + sp * 0.5), t = (s + sp * 0.5) / Lt, S = norm(sub(Z, mul(q.T, dot(q.T, Z)))); V.push({ c: q.p, T: q.T, S, D: cross(S, q.T), r, Ld: sp * 0.64, t, f: t * 0.95, ph: t * 0.6, A: H * 0.07 * t }); s += sp }
  const set = (v, along = v.t, extra = 0) => m.bind(v.f, v.ph).flex(v.A + extra, Math.min(1, along), v.ph)
  m.at()
  // Feet: knuckled toes that grip the ground round the first bone.
  const v0 = V[0]
  for (let i = 0, n = rng.int(4, 6); i < n; i++) { const b = i / n * TAU + rng.range(-0.3, 0.3), o = add(mul(X, Math.cos(b)), mul(Z, Math.sin(b))), l = r0 * rng.range(2.2, 3.2), q = curve([add(base, add(mul(o, r0 * 0.5), [0, r0 * 0.9, 0])), add(base, add(mul(o, l * 0.55), [0, r0 * 0.75, 0])), add(base, add(mul(o, l), [0, 0, 0]))], ctx.k(14, 7)); tube(m, q, { keepRoot: true, sides: ctx.sides(9), cap: 'point', radius: t => r0 * 0.36 * (1 - t * 0.7) * knuckleAt(t, 3), paint: (t, a2, p) => m.root(base, UP, false).bind(0, 0).flex(0).skin(0.3, 0.5).ink(ctx.mark(pal.stemAt(0.05 + t * 0.15), p, 0.05), ctx.ground(p)).glow(pal.glow, smooth(0.8, 1, t) * 0.5 * ctx.lit) }) }
  V.forEach((v, k) => {
    const { c, T, S, D, r, Ld, t } = v, prof = s => 0.82 + 0.2 * smooth(0, 0.16, s) * smooth(1, 0.84, s) + 0.05 * Math.sin(Math.PI * s) + 0.09 * (Math.exp(-((s - 0.13) ** 2) * 500) + Math.exp(-((s - 0.87) ** 2) * 500)), axis = s => add(c, mul(T, (s - 0.5) * Ld))
    // The drum: fluted, lipped at both ends.
    surface(m, ctx.k(Math.max(24, fl * 3), 10), ctx.k(9, 5), (u, s) => { const b = u * TAU, rr = r * prof(s) * (1 - 0.08 * Math.abs(Math.cos(b * fl / 2)) ** 2); return add(axis(s), add(mul(S, Math.cos(b) * rr), mul(D, Math.sin(b) * rr))) }, { loop: true, paint: (u, s, p) => { const b = u * TAU, fz = Math.abs(Math.cos(b * fl / 2)) ** 2, lip = Math.exp(-((s - 0.13) ** 2) * 500) + Math.exp(-((s - 0.87) ** 2) * 500), back = Math.max(0, Math.sin(b)); const bone = pal.stemAt(clamp(0.3 + 0.6 * t)).map((q, i) => mix(q, pal.rim[i], 0.18 + lip * 0.45 + back * 0.12)); set(v); m.root(axis(s), T, false).skin(0.3, 0.6).ink(ctx.mark(bone.map(q => q * (1 - fz * 0.3)), p, t), ctx.ground(p) * (0.72 + 0.28 * back)).glow(pal.glow, back ** 6 * (1 - fz) * 0.25 * ctx.lit) } })
    // The disc to the next bone: a soft lit cushion.
    const w = V[k + 1]
    if (w) { const e1 = mad(c, T, Ld * 0.43), e2 = mad(w.c, w.T, -w.Ld * 0.43); tube(m, [e1, lerp(e1, e2, 0.5), e2], { keepRoot: true, sides: ctx.sides(14), cap: 'none', radius: s => mix(r, w.r, s) * 0.8 * (1 + 0.14 * Math.sin(Math.PI * s)), paint: (s, b, p) => { m.bind(mix(v.f, w.f, s), mix(v.ph, w.ph, s)).flex(mix(v.A, w.A, s), mix(v.t, w.t, s), mix(v.ph, w.ph, s)).root(lerp(e1, e2, s), T, false).skin(0.85, 0.8, 0.25).ink(pal.discAt(0.05 + 0.35 * Math.sin(Math.PI * s))).glow(pal.glow, (0.45 + 0.5 * Math.sin(Math.PI * s)) * ctx.lit) } }) }
    // Three spurs: one up the back, two out to the sides, each with a lit knob.
    const spur = (o, dir, l, w0, flat) => { const q = curve([o, mad(o, dir, l * 0.55), add(mad(o, dir, l), mul(T, l * 0.22))], ctx.k(7, 4)); tube(m, sided(q, T), { keepRoot: true, sides: ctx.sides(8), flat, cap: 'round', radius: s => w0 * (1 - s * 0.7), paint: (s, b, p) => { set(v); m.root(c, T, false).skin(0.3, 0.55).ink(ctx.mark(pal.stemAt(clamp(0.25 + 0.6 * t + s * 0.2)), p, t), 0.7 + 0.3 * s).glow() } }); const e = q[q.length - 1]; set(v); turned(m, e, norm(sub(e, q[q.length - 2])), w0 * 0.5, PROFILES.ball, { sides: ctx.sides(7), paint: () => m.root(c, T, false).skin(0.7, 0.9).ink(pal.nubAt(0.7)).glow(pal.glow2, 0.85 * ctx.lit) }); return { e, d: norm(sub(e, q[q.length - 2])) } }
    spur(mad(c, D, r * 0.75), norm(add(D, mul(T, 0.4))), r * 1.5 * g.spur, r * 0.34, 0.35)
    const env = smooth(0.04, 0.16, t) * (1 - smooth(0.55, 0.75, t)), Lf = (k % 2 ? 0 : 1) * r * rng.range(4.2, 6.4) * g.coverLength * env
    for (const sg of [-1, 1]) {
      const sp = spur(mad(c, S, sg * r * 0.78), norm(add(mul(S, sg), add(mul(D, 0.3), mul(T, 0.15)))), r * 1.2 * g.spur, r * 0.27, 0.42)
      if (Lf > r * 1.3) fern(ctx, m, sp.e, norm(add(mul(S, sg), add(mul(D, 0.35), mul(T, 0.12)))), T, D, Lf, r * mix(1, 1.5, rng.next()), frondKind, v, sg, set)
    }
  })
  // A lit bud at the very end of the coil.
  const e = pts[pts.length - 1], last = V[V.length - 1] ?? { f: 1, ph: 0.6, A: H * 0.07, t: 1 }; set(last, 1); turned(m, e, norm(sub(e, pts[pts.length - 2])), R(Lt) * 1.4, PROFILES.drop, { sides: ctx.sides(9), paint: () => m.root(e, UP, false).skin(0.7, 0.9).ink(pal.tip).glow(pal.glow2, 0.95 * ctx.lit) })
}
const knuckleAt = (t, n) => 1 + 0.22 * Math.exp(-(((t * n) % 1 - 0.5) ** 2) * 50)
/** A frond for a rib: a rachis that arches out and wraps towards the belly, set with paired leaflets that sweep to its tip. */
function fern(ctx, m, p0, d0, T, D, L, W, kind, v, sg, set) {
  const { pal, rng } = ctx, N = ctx.k(16, 7), pts = [], goal = norm(add(mul(D, -1), [0, -0.35, 0])), n = ctx.count(kind === 'fan' ? 8 : 11) + 3; let p = p0, d = d0
  for (let i = 0; i <= N; i++) { pts.push(p); p = mad(p, d, L / N); d = steer(d, goal, 2.4 / N * (0.25 + 1.1 * i / N)) }
  const tan = f => { const i = Math.round(clamp(f) * N); return norm(sub(pts[Math.min(N, i + 1)], pts[Math.max(0, i - 1)])) }, along = s => v.t + 0.3 * s
  m.root(p0, d0, true); m.held = true
  tube(m, pts, { keepRoot: true, sides: ctx.sides(5), cap: 'point', radius: s => W * 0.07 * (1.2 - s), paint: s => { set(v, along(s), L * 0.25 * s); m.skin(0.5, 0.5).ink(pal.leafAt(0.15 + s * 0.4)).glow(pal.glow, 0.3 * ctx.lit) } })
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const f = mix(0.12, 0.97, i / (n - 1)), q = at(pts, f * N), tq = tan(f), w = norm(sub(T, mul(tq, dot(T, tq)))), nn = cross(tq, w), dir = norm(add(mul(w, side), add(mul(tq, kind === 'strap' ? 1.4 : 0.65), mul(nn, 0.12)))), y = cross(dir, nn)
    const len = L * (kind === 'fan' ? 0.42 : kind === 'strap' ? 0.3 : 0.26) * Math.sin(Math.PI * Math.min(1, 0.18 + f * 0.9)) ** 0.7, wid = len * (kind === 'fan' ? 0.42 : 0.2)
    surface(m, ctx.k(4, 2), ctx.k(6, 3), (u, s) => { const x = (u - 0.5) * 2, bw = wid * Math.sin(Math.PI * Math.min(1, 0.08 + s * 0.95)) ** (kind === 'fan' ? 0.4 : 0.8); return add(q, add(mul(dir, s * len), add(mul(y, x * bw * 0.5), mul(nn, -s * s * len * 0.18 + Math.abs(x) * bw * 0.12)))) }, {
      thin: true, paint: (u, s, pp) => { const x = Math.abs(u - 0.5) * 2; set(v, along(f) + 0.06 * s, L * 0.25 * f + len * 0.3 * s); m.skin(0.78, 0.5).ink(ctx.mark(pal.leafAt(clamp(0.25 + f * 0.45 + s * 0.25)), pp, v.t), 0.6 + 0.4 * s).glow(pal.glow, clamp((1 - smooth(0, 0.18, x)) * 0.45 + smooth(0.9, 1, s) * 0.5) * ctx.lit) },
    })
  }
  m.held = false
}
