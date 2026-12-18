// Dryland asterids: carrion stars on the ground beside their angular stems.
import { add, clamp, cross, curve, frame, GOLDEN, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { Grower } from '../core/skeleton.js'
import { stock } from '../grow.js'
import { around, droop, nodeAt, out, twoFaced, UP } from './orders3.js'

/** A fat stem with n angles, soft teeth along every angle, optionally wound into a spiral. Returns nothing; carries bind and pivot per ring. */
export function angular(ctx, m, limb, o) {
  const { pal, rng } = ctx, pts = curve(limb.nodes.map(n => [...n.p, n.r, n.flex, n.phase, n.t]), ctx.k(Math.round(limb.nodes.length * 2.5), 8)), fs = frames(pts.map(p => p.slice(0, 3))), row = t => pts[Math.min(pts.length - 1, Math.round(t * (pts.length - 1)))]
  const L = fs.length_, r0 = limb.nodes[0].r, teeth = Math.max(3, Math.round(L / (r0 * o.gap))), n = o.n
  const ang = a => Math.abs(Math.cos(a * n / 2)), bumpAt = t => Math.max(0, Math.sin(t * teeth * Math.PI)) ** 3
  const sec = (a, t) => (1 - o.concave * (1 - ang(a) ** 1.4)) * (1 + o.tooth * ang(a) ** 14 * bumpAt(t))
  m.at()
  tube(m, fs, {
    keepRoot: true, sides: ctx.sides(n * 9), twist: o.twist, radius: t => row(t)[3], section: sec, cap: 'round',
    paint: (t, a, p) => { const q = row(t), rib = ang(a - o.twist * t) ** 6, mott = fbm(p[0] * 30 + o.seed, p[1] * 30, p[2] * 30, 2); m.root(q.slice(0, 3), UP, false).bind(q[4], q[5]).flex(0).skin(0.35, 0.55).glow(pal.glow, rib * bumpAt(t) * 0.12 * ctx.lit).ink(ctx.mark(lerp(pal.stemAt(0.25 + q[6] * 0.65), pal.stemAt(0.02), smooth(0.05, 0.4, mott) * o.flush).map(x => x * (0.8 + 0.3 * rib)), p, q[6]), ctx.ground(p) * (0.75 + 0.25 * rib)) },
  })
  // A soft spine on every tooth.
  for (let i = 0; i < teeth; i++) {
    const t = (i + 0.5) / teeth, j = Math.round(t * (fs.length - 1)), f = fs[j], q = row(t)
    if (t > 0.95) continue
    for (let k = 0; k < n; k++) { const a = k / n * TAU + o.twist * t, s = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), p = mad(f.o, s, q[3] * (1 + o.tooth) * 0.98); m.root(q.slice(0, 3), UP, false).bind(q[4], q[5]); turned(m, p, norm(add(s, mul(f.y, 0.7))), q[3] * 0.12, PROFILES.spine, { sides: 4, paint: v => m.flex(0).skin(0.3, 0.4).ink(pal.nubAt(0.2 + v * 0.7), 0.7 + 0.3 * v).glow() }) }
  }
}

/** One plant's kind of star. */
export const starKind = r => ({
  n: r.pick([5, 5, 5, 5, 4, 6]), sinus: r.range(0.18, 0.42), point: r.range(1.3, 2.6), ring: r.range(0.14, 0.26), ringH: r.chance(0.6) ? r.range(0.04, 0.11) : 0.015, cup: r.range(0, 0.1),
  wrinkle: r.range(0.006, 0.02), freq: r.range(40, 90), fold: r.range(-0.12, 0.18), curl: r.range(-0.15, 0.25), droop: r.range(0.02, 0.12), mark: r.pick(['lines', 'spots', 'rings', 'lines']),
  hair: r.range(0.04, 0.12), fuzz: r.chance(0.6), seed: r.range(0, 99),
})

/** A star lying face up on frame f, R its reach. Lobes keel, wrinkle across, curl at the tips; a raised ring round the corona; hairs along every edge. */
export function star(ctx, m, f, R, o, phase) {
  const { pal, rng } = ctx, n = o.n, lit = ctx.lit, step = TAU / n, seed = o.seed + rng.range(0, 20)
  const lobe = a => { const d = ((a % step) + step) % step, q = Math.abs(d - step / 2) / (step / 2); return 1 - q } // 1 at a lobe's middle, 0 at the sinus
  const edge = a => o.sinus + (1 - o.sinus) * lobe(a) ** o.point
  const H = (rho, a, v) => { const c = lobe(a); return o.ringH * Math.exp(-(((rho - o.ring) / 0.05) ** 2)) - o.cup * (1 - smooth(0, o.ring, rho)) + o.wrinkle * Math.sin(rho * o.freq) * smooth(o.ring + 0.03, o.ring + 0.12, rho) * (1 - v ** 6) + o.fold * (1 - c) * smooth(o.ring, 0.6, rho) * 0.3 + o.curl * smooth(0.55, 1, v) ** 2 * c - o.droop * smooth(0.3, 1, rho) }
  const pos = (u, v) => { const a = u * TAU, rho = v * edge(a); return [Math.cos(a) * rho, H(rho, a, v), Math.sin(a) * rho] }
  const at = (u, v) => clamp(v * edge(u * TAU))
  m.at(f, R)
  twoFaced(m, ctx.k(n * 15, 40), ctx.k(26, 12), pos, 0.014,
    (u, v, p) => { const a = u * TAU, vein = Math.abs(Math.cos((a % step) / step * Math.PI * 6)) ** 12; m.flex(0.12, v, phase + a / TAU).skin(0.4, 0.3).ink(lerp(pal.backAt(0.2 + v * 0.6), pal.top, vein * 0.5), 0.5).glow() },
    (u, v, p) => { const a = u * TAU, rho = at(u, v), lines = o.mark === 'lines' ? smooth(0.1, 0.7, Math.sin(rho * o.freq * 0.45 + 1.2 + fbm(p[0] * 6 + seed, 0, p[2] * 6, 2) * 2)) : o.mark === 'rings' ? smooth(0.5, 1, Math.sin(rho * 26)) : smooth(0.36, 0.16, cells(p[0] * 8 + seed, p[1] * 8, p[2] * 8)[0]), mid = 1 - lobe(a)
      const c = lerp(lerp(pal.discAt(0.25 + rho * 0.7), pal.throat, smooth(o.ring + 0.05, o.ring - 0.05, rho) * 0.85), lerp(pal.throat, pal.base, 0.45), lines * 0.85 * smooth(o.ring, o.ring + 0.08, rho) * (0.4 + 0.6 * smooth(0.98, 0.6, rho)))
      m.flex(0.12, v, phase + a / TAU).skin(0.45, 0.55, 0.05).ink(ctx.mark(c, m.world(p), 0.7), 0.55 + 0.45 * smooth(0, 0.4, rho) - mid * 0.1).glow(pal.glow, (Math.exp(-(((rho - o.ring) / 0.04) ** 2)) * 0.5 + (1 - smooth(0, o.ring * 0.8, rho)) * 0.35) * lit) })
  // Corona: horns round a small dome, the lit heart of the star.
  const y0 = H(0, 0, 0) - 0.02
  surface(m, ctx.k(20, 10), 5, (u, v) => { const a = u * TAU, r = 0.11 * Math.cos(v * Math.PI / 2) * (1 + 0.25 * Math.abs(Math.cos(a * n / 2)) ** 4); return [Math.cos(a) * r, y0 + Math.sin(v * Math.PI / 2) * 0.06, Math.sin(a) * r] }, { loop: true, paint: () => m.flex(0.12, 0, phase).skin(0.5, 0.8).ink(pal.throat, 0.6).glow(pal.glow2, 0.55 * lit) })
  for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; turned(m, [Math.cos(a) * 0.07, y0 + 0.03, Math.sin(a) * 0.07], [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6], 0.03, PROFILES.club, { sides: 5, paint: v => m.flex(0.12, 0.05, phase + a / TAU).ink(pal.nubAt(0.4 + v * 0.6)).glow(pal.glow2, v * 0.9 * lit) }) }
  // Hairs: a fringe on every margin, and a fuzz over the ring.
  const k = ctx.count(n * 34)
  for (let i = 0; i < k; i++) {
    const u = (i + rng.next()) / k, a = u * TAU, c = lobe(a); if (c > 0.97) continue
    const v = rng.range(0.15, 1) ** 0.6, p = pos(u, 1), w = pos(u + 0.004, 1), side = norm(sub(w, p)), outw = norm([Math.cos(a), 0, Math.sin(a)]), nrm = norm(cross(side, [0, 1, 0])), d = norm(add(add(mul(nrm, Math.sign(nrm[0] * outw[0] + nrm[2] * outw[2]) || 1), [0, 0.5, 0]), mul(rng.dir(), 0.3))), l = o.hair * rng.range(0.5, 1.3) * (0.4 + 0.6 * smooth(0, 0.6, at(u, 1)))
    turned(m, p, d, 0.006, [[1, 0], [0.6, l / 0.012], [0, l / 0.006]], { sides: 3, paint: q => m.flex(0.12, 1, phase + a / TAU).skin(0.6, 0.3).ink(pal.threadAt(0.3 + q * 0.7)).glow(pal.glow2, q ** 4 * 0.5 * lit) })
  }
  if (o.fuzz) for (let i = 0, kk = ctx.count(160); i < kk; i++) { const a = rng.range(0, TAU), rho = o.ring + rng.gauss() * 0.06, p = [Math.cos(a) * rho, H(rho, a, rho) + 0.008, Math.sin(a) * rho], l = o.hair * rng.range(0.5, 1); turned(m, p, norm(add([0, 1, 0], mul(rng.dir(), 0.6))), 0.005, [[1, 0], [0.5, l / 0.01], [0, l / 0.005]], { sides: 3, paint: q => m.flex(0.12, clamp(rho), phase + a / TAU).ink(pal.threadAt(0.4 + q * 0.6)).glow(pal.glow, q ** 3 * 0.4 * lit) }) }
  m.at()
}

/** A shut flower: a five-angled balloon with a pointed tip. */
export function balloon(ctx, m, f, R, o, phase) {
  const { pal } = ctx, n = o.n
  m.at(f, R)
  surface(m, ctx.k(n * 8, 20), ctx.k(14, 7), (u, v) => { const a = u * TAU, r = Math.sin(Math.PI * Math.min(1, v ** 0.8)) ** 0.9 * (1 - 0.22 * (1 - Math.abs(Math.cos(a * n / 2)) ** 1.5)) * 0.62; return [Math.cos(a) * r, v * 1.3, Math.sin(a) * r] }, { loop: true, paint: (u, v, p) => { const rib = Math.abs(Math.cos(u * TAU * n / 2)) ** 10; m.flex(0.1, v, phase).skin(0.55, 0.5).ink(ctx.mark(lerp(pal.backAt(0.3 + v * 0.5), pal.top, rib * 0.5), m.world(p), 0.6), 0.7 + 0.3 * v).glow(pal.glow, rib * v * 0.2 * ctx.lit) } })
  m.at()
}

/** Carrionstars: clumps, sprawls, giants and twisted columns, with stars laid out on the ground round them. */
export function carrionstar(ctx, m) {
  const { rng, g, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ clump: 3, sprawl: 2, giant: 1.5, twist: 2 })), so = ctx.once('star', starKind)
  const st = ctx.once('stem', r => ({ n: plan === 'twist' ? r.pick([5, 6]) : r.pick([4, 4, 4, 5]), concave: r.range(0.22, 0.4), tooth: r.range(0.3, 0.6), gap: r.range(1.1, 1.8), twist: plan === 'twist' ? r.range(1.6, 3.6) * r.sign() : r.range(-0.3, 0.3), flush: r.range(0.15, 0.6), seed: r.range(0, 99) }))
  const G = new Grower(rng.fork('form')), r0 = H * g.girth * (plan === 'giant' ? 1.8 : 1), a0 = rng.range(0, TAU)
  const count = { clump: g.arms + 3, sprawl: g.arms, giant: rng.int(1, 3), twist: g.arms }[plan]
  for (let i = 0; i < count; i++) {
    const q = Math.sqrt((i + 0.5) / count), a = a0 + i * GOLDEN, p = [Math.cos(a) * q * r0 * Math.sqrt(count) * 1.1, 0, Math.sin(a) * q * r0 * Math.sqrt(count) * 1.1]
    if (plan === 'sprawl') { const l = G.limb(p, out(a, 1.42), H * rng.range(0.6, 1), { r0: r0 * rng.range(0.8, 1.1), r1: r0 * 0.7, steps: 12, wander: 0.4, curl: rng.range(0.8, 1.4), curlAxis: mul(droop(a), -1) }); for (const nd of l.nodes) nd.p[1] = Math.max(nd.p[1], nd.r * 0.85) }
    else G.limb(p, out(a, q * (plan === 'twist' ? 0.25 : 0.55) + 0.04), H * rng.range(0.5, 1) * (plan === 'giant' ? 1 : 1.05 - q * 0.35), { r0: r0 * rng.range(0.8, 1.15), r1: r0 * 0.78, steps: 10, wander: plan === 'twist' ? 0.1 : 0.3, rise: 0.25 })
  }
  const sk = G.done()
  stock.roots(ctx, m, sk)
  for (const l of sk.limbs) angular(ctx, m, l, st)
  // Stars and buds lie round the clump, each on a stalk from the foot of a stem.
  const nStar = plan === 'giant' ? 1 : Math.max(1, Math.round(g.stars)), nBud = rng.int(1, 3), Rs = H * g.star * (plan === 'giant' ? 1.5 : 1), reach = r0 * Math.sqrt(count) * 1.2
  for (let i = 0; i < nStar + nBud; i++) {
    const bud = i >= nStar, a = a0 + 0.5 + i * TAU / (nStar + nBud) + rng.range(-0.3, 0.3), R = bud ? Rs * rng.range(0.28, 0.42) : Rs * rng.range(0.75, 1.1), lean = rng.range(0.5, 1.05), d = reach + R * (bud ? 1.1 : Math.cos(lean) * 0.85 + 0.1), c = [Math.cos(a) * d, 0, Math.sin(a) * d], ph = i / (nStar + nBud)
    const l = rng.pick(sk.limbs), q = nodeAt(l, 0.06), from = [q.p[0], q.r * 0.6, q.p[2]], tilt = norm(add(mul(UP, Math.cos(lean)), mul([Math.cos(a), 0, Math.sin(a)], Math.sin(lean))))
    const top = bud ? [c[0], R * 0.4, c[2]] : [c[0], R * (Math.sin(lean) * 0.92 + so.droop * 0.5 + 0.05), c[2]]
    m.at().bind(0, ph)
    tube(m, curve([from, [mix(from[0], top[0], 0.5), R * 0.25 + from[1], mix(from[2], top[2], 0.5)], top], ctx.k(10, 5)), { sides: ctx.sides(7), radius: t => r0 * 0.22 * (1.2 - t * 0.4), paint: t => m.flex(0).skin(0.35, 0.5).ink(ctx.pal.stemAt(0.3 + t * 0.4), 0.7).glow() })
    if (bud) balloon(ctx, m, frame(top, norm(add([Math.cos(a), 0, Math.sin(a)], [0, 0.35, 0]))), R, so, ph)
    else star(ctx, m, frame(top, tilt, [Math.cos(a + 1), 0, Math.sin(a + 1)]), R, so, ph)
  }
}
