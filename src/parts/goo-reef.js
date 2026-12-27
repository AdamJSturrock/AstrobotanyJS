// Soft plants of the reef: medusa trees, gardens set in jelly, curtains of spawn, reefs of slime, sponges that blow rings.
import { add, at2, BALL, BALL4, barkPaint, bell, chain, clamp, dist, flesh, frame, frill, lump, mad, mix, mixc, mul, noise, norm, PAINTS, runny, smooth, sub, surface, swayAt, TAU, thread, torus, turned, urn } from './goo-body.js'
import { bead, pool, strand } from './goo-parts.js'

/** A clear trunk with a lit vessel in it, forking into arms that each end in the underside of a bell: a tree whose leaves are jellyfish. */
export function medusaTree(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.arms), sw = swayAt(H, 0.7), a0 = rng.range(0, TAU), lean = g.lean * 0.12 * H, split = [Math.cos(a0) * lean, H * rng.range(0.3, 0.42), Math.sin(a0) * lean], tops = []
  for (let i = 0; i < n; i++) { const a = a0 + i * 2.4 + rng.range(-0.2, 0.2), hi = i === 0 ? 0.8 : mix(0.46, 0.72, rng.next()), out = i === 0 ? H * 0.04 : H * mix(0.24, 0.4, g.spread) * rng.range(0.85, 1.15); tops.push({ p: [split[0] + Math.cos(a) * out, H * hi, split[2] + Math.sin(a) * out], R: H * (i === 0 ? 0.25 : rng.range(0.1, 0.17)) * g.tipSize, a }) }
  const girth = H * g.girth, limbs = [chain([[0, 0, 0], [split[0] * 0.2 - lean * 0.2, split[1] * 0.5, split[2] * 0.3], split], t => girth * (1.15 - 0.4 * t + 0.9 * (1 - t) ** 6), { flex: sw }), ...tops.map((q, i) => chain([split, [mix(split[0], q.p[0], 0.62), mix(split[1], q.p[1], 0.45), mix(split[2], q.p[2], 0.62)], mad(q.p, [0, 1, 0], q.R * 0.45)], t => girth * (i ? 0.5 : 0.8) * (1 - 0.45 * t) + q.R * 0.13 * smooth(0.75, 1, t), { n: 10, flex: sw, phase: i * 0.13 }))]
  for (let i = 0; i < 5; i++) { const a = a0 + i / 5 * TAU; limbs.push(chain([[0, girth * 0.7, 0], at2(girth * 2.2, a, girth * 0.5), at2(girth * 4.2, a + 0.4, girth * 0.12)], t => girth * 0.55 * (1 - t * 0.75), { n: 5 })) }
  flesh(ctx, m, limbs, { res: 105, blend: 0.9, glass: true, paint: (p, q, w) => PAINTS.jelly(m, s, 0.2 + 0.6 * p[1] / H) })
  // The vessel: one lit line up the middle of every limb, beaded.
  for (const l of limbs.slice(0, n + 1)) { m.at(); const N = l.nodes; surface(m, Math.max(4, ctx.sides(6)), ctx.k(26), (u, v) => { const f = v * (N.length - 1), i = Math.min(N.length - 2, Math.floor(f)), t = f - i, r = mix(N[i].r, N[i + 1].r, t) * (0.2 + 0.1 * Math.sin(v * 40)) * (v === 0 || v === 1 ? 0 : 1), c = [0, 1, 2].map(k => mix(N[i].p[k], N[i + 1].p[k], t)); return [c[0] + Math.cos(u * TAU) * r, c[1], c[2] + Math.sin(u * TAU) * r] }, { loop: true, paint: (u, v, p) => { const f = v * (N.length - 1), i = Math.min(N.length - 2, Math.floor(f)); m.root(p, [0, 1, 0], false).bind(mix(N[i].flex, N[i + 1].flex, f - i), N[i].phase).flex(0); m.ink(s.seed, 1).skin(0.4, 0.5).glow(ctx.pal.glow, 0.75 * ctx.lit) } }) }
  const lobes = rng.int(8, 16), kind = rng.chance(0.5)
  tops.forEach((q, i) => {
    const f = frame(q.p, norm([(q.p[0] - split[0]) * 0.35, H * 0.6, (q.p[2] - split[2]) * 0.35])), phase = i * 0.21 % 1; m.bind(sw(q.p), i * 0.13)
    bell(ctx, m, f, q.R, { tall: g.dome, lobes, s, phase, light: 0.9, spots: kind ? 1 : 0 })
    m.at(f, q.R); const k = Math.round(lobes * (i ? 1 : 2) * (ctx.detail < 0.4 ? 0.5 : 1)), L = g.tendrilLength * rng.range(0.8, 1.2)
    for (let j = 0; j < k; j++) { const a = (j + 0.5) / k * TAU, l = L * (1.1 + 0.55 * Math.sin(j * 2.4)) * Math.min(1, (q.p[1] - H * 0.04) / (q.R * L * 1.7)); thread(ctx, m, [[Math.cos(a) * 0.92, -0.33, Math.sin(a) * 0.92], [Math.cos(a) * 1.02, -0.33 - l * 0.4, Math.sin(a) * 1.02], [Math.cos(a + 0.25) * 0.9, -0.33 - l, Math.sin(a + 0.25) * 0.9]], 0.018, (m2, t) => m2.ink(mixc(s.jelly, ctx.pal.thread, t), 1).skin(0.6, 0.5).glow(ctx.pal.glow, 0.15 + 0.5 * smooth(0.7, 1, t)), { amount: 0.24 * l, phase: j / k, seg: 7, sides: 3 }) }
    for (let j = 0; j < (i ? 3 : 5); j++) { const a = j / (i ? 3 : 5) * TAU + i, l = Math.min(L * 1.15, (q.p[1] - H * 0.05) / q.R); frill(ctx, m, [[Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12], [Math.cos(a) * 0.3, -0.25 * l, Math.sin(a) * 0.3], [Math.cos(a + 0.5) * 0.28, -0.62 * l, Math.sin(a + 0.5) * 0.28], [Math.cos(a + 1) * 0.16, -l, Math.sin(a + 1) * 0.16]], 0.13, (m2, v, e) => m2.ink(mixc(s.jelly, ctx.pal.rim, e), 1).skin(0.8, 0.5, 0.1).glow(ctx.pal.glow, 0.12 + 0.25 * e), { waves: 5 + j, amount: 0.3 * l, phase: j * 0.3 % 1 }) }
    // Its young: small bells that hang in its shade on threads.
    for (let j = 0; j < Math.round(g.brood * (i ? 2 : 5)); j++) { const a = j * 2.4 + i, r = rng.range(0.35, 0.7), y = -rng.range(0.35, 0.85); m.at(f, q.R); thread(ctx, m, [[Math.cos(a) * r * 0.9, 0.15, Math.sin(a) * r * 0.9], [Math.cos(a) * r, y * 0.5, Math.sin(a) * r], [Math.cos(a) * r, y + 0.1, Math.sin(a) * r]], 0.01, m2 => m2.ink(s.jelly, 1).skin(0.6, 0.5).glow(ctx.pal.glow2, 0.3), { amount: 0, thin: 1, seg: 3, sides: 3 }); turned(m, [Math.cos(a) * r, y, Math.sin(a) * r], [0, 1, 0], 0.085, [[0, 1.3], [0.7, 1], [1, 0.2], [0.86, -0.2], [0.5, 0.2], [0, 0.5]].reverse(), { sides: 8, paint: v => m.ink(mixc(s.jelly, ctx.pal.rim, v), 1).skin(0.8, 0.5).glow(ctx.pal.glow2, 0.75 * ctx.lit).flex(0) }) }
  })
}

/** One small plant of the garden, solid, set in jelly: fern, flower or bead stalk. */
function sprig(ctx, m, o, dir, L, kind, s, phase) {
  const f = frame(o, dir), pal = ctx.pal, k = ctx.detail > 0.5 ? 1 : 0.6; m.at(f, L).flex(0).thin(false)
  tube2(ctx, m, [[0, 0, 0], [0.06, 0.4, 0.03], [0.02, 0.8, 0.09], [0, 1, 0.14]], 0.022, t => pal.stemAt(0.4 + 0.5 * t))
  if (kind === 0) for (let i = 0; i < Math.round(11 * k); i++) for (const e of [-1, 1]) { const t = 0.15 + 0.8 * i / (11 * k), w = 0.36 * Math.sin(Math.PI * (0.12 + 0.85 * t)) ** 0.8; leaf(m, [0.03, t, 0.08 * t], [e, 0.35, 0.15], w, 0.24, v => m.ink(pal.leafAt(0.25 + 0.7 * v), 1).skin(0.6, 0.45).glow(pal.glow, 0.12 * v)) }
  else if (kind === 1) { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; leaf(m, [0, 0.98, 0.13], [Math.cos(a), 0.55, Math.sin(a)], 0.42, 0.55, v => m.ink(pal.discAt(v), 1).skin(0.7, 0.45).glow(pal.glow2, 0.15 + 0.35 * v)) } turned(m, [0, 1, 0.13], [0, 1, 0], 0.09, BALL4, { sides: 6, paint: () => m.ink(pal.tip, 1).skin(0.4, 0.5).glow(pal.glow, 0.95 * ctx.lit) }); for (const e of [0.3, 0.55]) leaf(m, [0.04, e, 0.03], [Math.sin(e * 20), 0.5, Math.cos(e * 20)], 0.4, 0.3, v => m.ink(pal.leafAt(0.2 + 0.6 * v), 1).skin(0.5, 0.4).glow()) }
  else for (let i = 0; i < Math.round(12 * k); i++) { const t = 0.2 + 0.8 * i / (12 * k), a = i * 2.4, r = 0.13 * (1 - t * 0.5); turned(m, [Math.cos(a) * r, t, 0.1 * t + Math.sin(a) * r], [Math.cos(a), 0.6, Math.sin(a)], 0.055 * (1.3 - t * 0.6), BALL4, { sides: 5, paint: v => m.ink(pal.nubAt(v), 1).skin(0.5, 0.5).glow(pal.glow, 0.35 + 0.4 * (i % 3 === 0)) }) }
  void phase; void s
}
const tube2 = (ctx, m, pts, r, col) => thread(ctx, m, pts, r, (m2, t) => m2.ink(col(t), 1).skin(0.3, 0.45).glow(), { amount: 0, thin: 0.5, seg: 5, sides: 4 })
/** A leaf from o along d: half width w times its length. */
function leaf(m, o, d, L, w, paint) {
  const f = frame(o, d, [0, 1, 0.3]), P = (u, v) => { const k = w * L * Math.sin(Math.PI * Math.min(1, v * 0.94 + 0.06)) ** 0.8 * (u * 2 - 1), y = v * L, z = -0.3 * L * v * v + Math.abs(u * 2 - 1) * 0.12 * L; return [f.o[0] + f.z[0] * k + f.y[0] * y + f.x[0] * z, f.o[1] + f.z[1] * k + f.y[1] * y + f.x[1] * z, f.o[2] + f.z[2] * k + f.y[2] * y + f.x[2] * z] }
  surface(m, 2, 4, P, { thin: true, paint: (u, v) => paint(v) })
}

/** A garden that grows inside a mound of clear jelly, with one plant that has broken out through the top of it. */
export function jellyGarden(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.mounds), domes = [], pal = ctx.pal, sw = swayAt(H, 0.25)
  for (let i = 0; i < n; i++) { const a = i * 2.4 + rng.range(0, 1), d = i ? H * rng.range(0.42, 0.62) : 0, h = H * (i ? rng.range(0.28, 0.52) : 0.74), r = h * mix(0.62, 0.9, g.spread) * (i ? 1 : 0.86); domes.push({ c: at2(d, a, 0), h, r }) }
  const limbs = domes.flatMap(({ c, h, r }) => [lump([c[0], h - r * 0.78, c[2]], r * 0.78, sw([0, h, 0])), lump([c[0], Math.max(0, h - r * 1.05), c[2]], r * 0.95, 0.03), ...Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU + c[0]; return lump([c[0] + Math.cos(a) * r * 0.62, r * 0.28, c[2] + Math.sin(a) * r * 0.62], r * 0.42) })])
  // The bed: dark ground the jelly sits on.
  const wide = Math.max(...domes.map(d => Math.hypot(d.c[0], d.c[2]) + d.r))
  pool(ctx, m, [0, 0, 0], wide * 1.06, H * 0.03, (m2, v, ao) => m2.ink(mixc(pal.base, pal.stem, 0.3 * (1 - v)), ao).skin(0.15, 0.3).glow(), { lobes: 7, deep: 0.16, phase: rng.next() })
  for (const { c, h, r } of domes) {
    const k = Math.max(4, Math.round(ctx.count(17) * g.garden * (r / H) * 1.5))
    for (let i = 0; i < k; i++) { const q = Math.sqrt((i + 0.4) / k) * r * 0.66, a = i * 2.4, room = h * 0.8 * Math.sqrt(Math.max(0.05, 1 - (q / r) ** 2)); m.bind(0, 0); sprig(ctx, m, [c[0] + Math.cos(a) * q, H * 0.02, c[2] + Math.sin(a) * q], [Math.cos(a) * 0.25 * q / r, 1, Math.sin(a) * 0.25 * q / r], room * rng.range(0.5, 0.92), i % 3, s, 0) }
    // Bubbles rise from the bed and stop where the jelly holds them.
    const b = ctx.count(34); for (let i = 0; i < b; i++) { const q = Math.sqrt(rng.next()) * r * 0.75, a = rng.range(0, TAU), y = rng.range(0.08, 0.9) * h * Math.sqrt(Math.max(0.05, 1 - (q / r) ** 2)); m.at(); bead(m, [c[0] + Math.cos(a) * q, y, c[2] + Math.sin(a) * q], H * rng.range(0.004, 0.012), m2 => m2.ink([0.9, 1, 1], 1).skin(0.9, 0.5, 0.1).glow(s.jelly, 0.25).bind(0, 0).flex(0), { sides: 6, rings: BALL4 }) }
  }
  flesh(ctx, m, limbs, { res: 74, blend: 0.55, glass: true, shape: (d, x, y, z) => d - H * 0.012 * noise(x * 7 / H, y * 7 / H, z * 7 / H), paint: p => { PAINTS.jelly(m, s, 0.45 + 0.55 * p[1] / H); m.skin(0.98, 1, 0) } })
  const d = domes[0], top = [d.c[0], d.h * 0.9, d.c[2]]; m.bind(sw([0, d.h, 0]), 0); m.at()
  for (let i = 0; i < 3; i++) { const a = i * 2.1 + rng.next(); sprig(ctx, m, top, [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3], (H - d.h * 0.9) * [1, 0.72, 0.55][i], [1, 2, 0][i], s, 0) }
}

/** Strings of clear eggs hung from an arch. The young in them grow older towards the ground. */
export function spawnCurtain(ctx, m, s) {
  const { g, rng, height: H } = ctx, W = H * mix(0.45, 0.8, g.spread), sw = swayAt(H, 0.2), bark = barkPaint(ctx, H), a0 = rng.range(-0.4, 0.4), X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]], P = (x, y, z = 0) => [X[0] * x + Z[0] * z, y, X[2] * x + Z[2] * z]
  const beam = [P(-W * 0.92, 0), P(-W * 1.02, H * 0.42, H * 0.04), P(-W * 0.62, H * 0.86, -H * 0.05), P(0, H * 0.95, H * 0.03), P(W * 0.66, H * 0.84, H * 0.05), P(W * 1.03, H * 0.4, -H * 0.03), P(W * 0.9, 0)], arch = chain(beam, t => H * (0.028 + 0.035 * Math.abs(2 * t - 1) ** 4 + 0.006 * Math.sin(t * 50)), { n: 40, flex: sw })
  const limbs = [arch]; for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + e; limbs.push(chain([P(e * W * 0.92, H * 0.06), P(e * W * 0.92 + Math.cos(a) * H * 0.07, H * 0.025, Math.sin(a) * H * 0.07), P(e * W * 0.92 + Math.cos(a) * H * 0.13, 0.002 * H, Math.sin(a) * H * 0.13)], t => H * 0.026 * (1 - 0.6 * t), { n: 4 })) }
  for (let i = 0; i < 5; i++) { const t = rng.range(0.25, 0.75), q = arch.nodes[Math.round(t * 40)]; limbs.push(chain([q.p, add(q.p, [rng.range(-0.05, 0.05) * H, H * 0.05, rng.range(-0.05, 0.05) * H]), add(q.p, [rng.range(-0.12, 0.12) * H, H * rng.range(0.03, 0.09), rng.range(-0.1, 0.1) * H])], u => H * 0.015 * (1 - 0.8 * u), { n: 5, flex: sw })) }
  flesh(ctx, m, limbs, { res: 120, blend: 0.8, paint: (p, n, w) => { bark(m, p, n, w.t); m.ink(mixc(m.c, s.jelly, smooth(-0.1, -0.8, n[1]) * 0.75), 1).glow(ctx.pal.glow, 0.25 * smooth(-0.3, -0.9, n[1]) * ctx.lit) } })
  const rows = Math.round(g.layers), per = Math.round(mix(9, 17, g.fullness) * (ctx.detail < 0.4 ? 0.7 : 1)), ages = rng.range(0.6, 1.4)
  for (let r = 0; r < rows; r++) for (let i = 0; i < per; i++) {
    const t = mix(0.19, 0.81, (i + 0.5 * (r % 2) + 0.25) / per), q = arch.nodes[Math.round(t * 40)], z = (r - (rows - 1) / 2) * H * 0.045, o = [q.p[0] + Z[0] * z * 0.4, q.p[1] - q.r * 0.6, q.p[2] + Z[2] * z * 0.4], u = Math.abs(2 * t - 1), long = (q.p[1] - H * 0.05) * mix(0.62, 0.97, 0.5 + 0.5 * Math.cos(u * 5 + r * 2.1)) * rng.range(0.88, 1), eggs = Math.max(4, Math.round(long / (H * 0.042) * (ctx.detail < 0.4 ? 0.62 : 1))), phase = (i * 0.07 + r * 0.31) % 1, bow = z * 1.6
    m.bind(sw(o), 0); m.at(frame(o, [0, -1, 0], [1, 0, 0]), 1); const F = m.f, dz = sub(add(o, mul(Z, bow)), o), loc = [dz[0] * F.x[0] + dz[2] * F.x[2], 0, dz[0] * F.z[0] + dz[2] * F.z[2]], at = v => [loc[0] * v, long * v, loc[2] * v]
    thread(ctx, m, [at(0), at(0.5), at(1)], H * 0.0022, m2 => m2.ink(s.jelly, 1).skin(0.8, 0.5).glow(ctx.pal.glow, 0.12), { amount: H * 0.05, phase, seg: 8, sides: 3, thin: 1 })
    for (let k = 0; k < eggs; k++) {
      const v = (k + 0.8) / (eggs + 0.3), age = clamp(v * ages), R = H * mix(0.008, 0.0205, age ** 1.1) * rng.range(0.88, 1.1) * (ctx.detail < 0.4 ? 1.35 : 1), c = at(v); m.flex(H * 0.05, v, phase)
      // The young: a speck, then a comma, then something curled up with an eye.
      if (age < 0.4) turned(m, c, [0, 1, 0], R * 0.36, BALL4, { sides: 5, paint: () => m.ink(s.seed, 1).skin(0.4, 0.5).glow(ctx.pal.glow, 0.7 * ctx.lit) })
      else { const N = 6, w = rng.range(0, TAU), cr = R * 0.45, pts = Array.from({ length: N + 1 }, (_, j) => { const a = w + j / N * mix(2.2, 5, age); return [c[0] + Math.cos(a) * cr, c[1] + Math.sin(a) * cr, c[2] + Math.sin(a * 0.5) * cr * 0.4] }); surface(m, 4, N, (u, v2) => { const j = Math.round(v2 * N), q2 = pts[j], a = u * TAU, r2 = R * 0.26 * (1 - v2 * 0.85) * (j ? 1 : 0.55); return [q2[0] + Math.cos(a) * r2 * Math.cos(w + v2 * 4), q2[1] + Math.cos(a) * r2 * Math.sin(w + v2 * 4), q2[2] + Math.sin(a) * r2] }, { loop: true, paint: (u, v2) => m.ink(mixc(ctx.pal.disc, s.seed, v2), 1).skin(0.6, 0.5).glow(ctx.pal.glow2, 0.55 * (1 - v2) * ctx.lit).flex(H * 0.05, v, phase) }) }
      if (ctx.detail > 0.12) turned(m, c, [0, 1, 0], R, age > 0.5 && ctx.detail > 0.5 ? BALL : BALL4, { sides: ctx.sides(8), glass: true, paint: v2 => { PAINTS.jelly(m, s, 0.4 + 0.5 * v2); m.flex(H * 0.05, v, phase) } })
    }
  }
}

/** Shelves of slime that pour from one to the next down a column, and never empty. */
export function slimeReef(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.shelves), sw = swayAt(H, 0.12), limbs = [chain([[0, 0, 0], [H * 0.04 * g.lean, H * 0.5, 0], [0, H * 0.9, H * 0.03 * g.lean]], t => H * mix(0.12, 0.05, t), { n: 10, flex: sw })], shelves = [], o = [rng.range(0, 99), rng.range(0, 99), rng.range(0, 99)]
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1 || 1), y = H * mix(0.12, 0.93, u ** 0.9), R = H * mix(0.42, 0.13, u ** 0.8) * mix(0.75, 1.15, g.spread) * rng.range(0.85, 1.12), a = i * 2.2 + rng.range(-0.4, 0.4), th = H * 0.03, c = [Math.cos(a) * R * 0.22, y, Math.sin(a) * R * 0.22], arms = 9
    for (let k = 0; k < arms; k++) { const b = a + (k / (arms - 1) - 0.5) * 4.4, r = R * (0.72 + 0.28 * Math.cos((k / (arms - 1) - 0.5) * 2.2)) * (0.9 + 0.2 * noise(k * 1.7, i * 3.1, o[0])), lip = [c[0] * 0.8 + Math.cos(b) * r, y - th * 0.4, c[2] * 0.8 + Math.sin(b) * r]; limbs.push(chain([c, [c[0] + Math.cos(b) * r * 0.5, y + th * 0.25, c[2] + Math.sin(b) * r * 0.5], lip], t => th * (0.75 + 0.55 * t ** 2), { n: 5, flex: sw })); shelves.push({ p: lip, b, i, r }) }
    limbs.push(chain(Array.from({ length: arms }, (_, k) => shelves[shelves.length - arms + k].p), th * 0.95, { n: 16, flex: sw }))
  }
  // The pour: from every lip straight down, thick, thin, thick, onto whatever is under it, or short of it.
  for (const q of shelves) { if (rng.next() > g.pour) continue; let y1 = 0; for (const w of shelves) if (w.i < q.i && Math.abs(((w.b - q.b + 9.42) % TAU) - Math.PI) < 0.45 && w.r > q.r * 0.8) y1 = Math.max(y1, w.p[1]); const L = q.p[1] - y1, whole = rng.chance(0.6), e = whole ? y1 : q.p[1] - L * rng.range(0.25, 0.7), r = H * rng.range(0.011, 0.021); limbs.push(chain([q.p, [q.p[0] * 1.02, mix(q.p[1], e, 0.5), q.p[2] * 1.02], [q.p[0] * 1.02, e, q.p[2] * 1.02]], t => r * (whole ? 0.45 + 1.1 * Math.abs(2 * t - 1) ** 2.4 : 0.4 + 1.1 * (1 - t) ** 3 + 0.95 * smooth(0.6, 0.93, t)), { n: 8, flex: sw })) }
  flesh(ctx, m, limbs, { res: 118, blend: 0.9, shape: (d, x, y, z) => d - H * 0.006 * noise(x * 19 / H + o[0], y * 9 / H, z * 19 / H), paint: (p, nn, w) => { const up = smooth(0.35, 0.9, nn[1]), k = 0.5 + 0.5 * noise(p[0] * 8 / H + o[1], p[1] * 5 / H, p[2] * 8 / H); PAINTS.goo(m, s, 0.25 + 0.5 * k + 0.25 * nn[1], 0.62 + 0.38 * smooth(-0.8, 0.3, nn[1])); if (up > 0.05) m.glow(ctx.pal.glow, 0.32 * up * k * ctx.lit) } })
  // Something lives in the pools: rings of small clear cups along the lips.
  const c = ctx.count(90); for (let i = 0; i < c; i++) { const q = rng.pick(shelves), k = rng.range(0.55, 0.95), b = q.b + rng.range(-0.2, 0.2), p = [Math.cos(b) * q.r * k, q.p[1] + H * 0.028, Math.sin(b) * q.r * k], r = H * rng.range(0.005, 0.013); m.bind(sw(p), 0); turned(m, p, [0, 1, 0], r, [[0.5, -1], [0.55, 0.2], [0.8, 1.3], [1.1, 1.7], [0.8, 1.5], [0.3, 0.6], [0, 0.5]], { sides: 7, paint: v => m.ink(mixc(ctx.pal.disc, ctx.pal.rim, v), 0.5 + 0.5 * v).skin(0.6, 0.5).glow(ctx.pal.glow2, 0.8 * v * ctx.lit).flex(0) }) }
  pool(ctx, m, [0, 0, 0], H * 0.42 * mix(0.8, 1.15, g.spread), H * 0.018, (m2, v, ao) => PAINTS.goo(m2, s, 0.4, ao), { lobes: 8, deep: 0.3, phase: rng.next() })
}

/** Sponge chimneys that breathe out rings of jelly. The rings stand over their mouths, widening as they rise. */
export function spongePump(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.arms), pal = ctx.pal, o = rng.range(0, 99)
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rng.range(-0.3, 0.3), d = i ? H * mix(0.1, 0.24, g.spread) * Math.sqrt(i) : 0, h = H * (i ? rng.range(0.3, 0.62) : 0.68), R = h * mix(0.12, 0.2, g.girth) * rng.range(0.85, 1.2) + H * 0.025, base = at2(d, a, 0), lean = norm([Math.cos(a) * d / H * 1.1 + rng.range(-0.05, 0.05), 1, Math.sin(a) * d / H * 1.1]), phase = i * 0.17 % 1, bulge = rng.range(0.25, 0.6), wob = rng.range(-0.1, 0.1)
    // One wall, up the outside, over the lip and down the inside.
    m.at(frame(base, lean), 1); m.head(false).bind(0, phase); const pr = [[R * 1.15, -h * 0.02], [R * 0.85, h * 0.1], [R * (0.95 + bulge * 0.5), h * 0.42], [R * (0.8 + bulge), h * 0.74], [R * 0.72, h * 0.95], [R * 0.95, h * 1], [R * 0.86, h * 1.02], [R * 0.58, h * 0.96], [R * 0.62, h * 0.7], [R * 0.4, h * 0.4], [0, h * 0.36]]
    urn(ctx, m, pr, { sides: 72, seg: 64, k: (b, v) => { const pit = v < 0.62 ? noise(Math.cos(b) * 5 + o + i, v * 26, Math.sin(b) * 5) + 0.7 * noise(Math.cos(b) * 13 + i, v * 60, Math.sin(b) * 13 + o) : 0; return 1 + 0.13 * pit + 0.05 * Math.sin(b * 6 + v * 5) }, bend: v => { const t = Math.min(1, v * 1.7); return [wob * h * Math.sin(t * 3), 0, wob * h * t * t] }, amount: h * 0.03, phase, paint: (m2, v, b) => { const pit = Math.max(smooth(-0.15, -0.55, noise(Math.cos(b) * 5 + o + i, v * 26, Math.sin(b) * 5)), 0.8 * smooth(-0.2, -0.6, noise(Math.cos(b) * 13 + i, v * 60, Math.sin(b) * 13 + o))), inside = smooth(0.63, 0.74, v), lip = Math.exp(-(((v - 0.6) * 14) ** 2)); m2.ink(mixc(mixc(pal.stemAt(0.25 + v), pal.base, pit * 0.85), s.jelly, lip * 0.85), (1 - pit * 0.5) * (1 - inside * 0.4)).skin(0.35, 0.2, 0).glow(pal.glow, clamp(inside * 0.75 + lip * 0.45 + pit * 0.25) * ctx.lit) } })
    const mouth = add([wob * h * Math.sin(3), 0, wob * h], [0, h, 0]), f = m.f, W = p => [0, 1, 2].map(k => f.o[k] + f.x[k] * p[0] + f.y[k] * p[1] + f.z[k] * p[2]), rings = Math.round(g.rings * (i ? rng.range(0.6, 1) : 1)), room = i ? h * 0.75 : H - h
    let y = 0; for (let k = 0; k < rings; k++) {
      const u = (k + 0.6) / g.rings; y = room * u ** 0.85; const RR = R * (0.72 + 1.15 * u), r = R * mix(0.2, 0.1, u), c = W([mouth[0] + noise(k, i, o) * R * 0.5 * u, mouth[1] + y, mouth[2] + noise(i, k, o) * R * 0.5 * u])
      // A stalk of slime still holds each to the one below.
      m.bind(0, phase); torus(ctx, m, frame(c, norm(add(lean, [noise(k * 3.1, i, 1) * 0.35, 0, noise(i, k * 2.7, 4) * 0.35]))), RR, r, (m2, v) => PAINTS.jelly(m2, s, 0.5 + 0.4 * Math.sin(v * TAU)), { glass: true, wave: r * 0.6 * u, waves: 2 + k, seg: 40, phase: phase + k * 0.2, amount: H * 0.02 }); torus(ctx, m, m.f, RR, r * 0.3, m2 => m2.ink(s.seed, 1).skin(0.4, 0.5).glow(pal.glow, 0.9 * ctx.lit * (1 - u * 0.4)), { wave: r * 0.6 * u, waves: 2 + k, sides: 5, seg: 40, phase: phase + k * 0.2, amount: H * 0.02 })
      const b0 = k ? null : W([mouth[0], mouth[1] - h * 0.03, mouth[2]]); void b0
      for (let j = 0; j < 3; j++) { const b = j / 3 * TAU + k, p1 = W([mouth[0] + Math.cos(b) * R * (0.72 + 1.15 * Math.max(0, u - 1 / g.rings)), mouth[1] + room * Math.max(0, u - 1 / g.rings) ** 0.85 - (k ? 0 : h * 0.02), mouth[2] + Math.sin(b) * R * (0.72 + 1.15 * Math.max(0, u - 1 / g.rings))]), p2 = add(c, add(mul(f.x, Math.cos(b) * RR), mul(f.z, Math.sin(b) * RR))); m.at(); strand(ctx, m, { p: p1, flex: 0 }, { p: p2, flex: 0 }, r * 0.35, (m2, v) => PAINTS.jelly(m2, s, 0.7), { sag: 0, thin: 0.25, sides: 4, seg: 5, glass: false }) }
    }
  }
  m.head(null); pool(ctx, m, [0, 0, 0], H * mix(0.2, 0.42, g.spread) + H * 0.05, H * 0.03, (m2, v, ao) => m2.ink(mixc(pal.base, pal.stem, 0.5 * (1 - v)), ao).skin(0.2, 0.2).glow(), { lobes: 6, deep: 0.25, phase: rng.next() })
  void BALL; void dist; void runny; void lump
}
