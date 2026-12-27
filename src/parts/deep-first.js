// The first plants on land and the first trees: bare forks, stems in hot springs, fungus towers, and the poles of the coal age.
import { crackle } from './geology-kit.js'
import { add, bead, blade, blend, chance, clamp, cross, curve, diamonds, dist, fbm, fbm3, frame, frond, GOLDEN, ground, hump, lathe, lerp, limbPath, mad, mix, mul, n3, norm, OUTLINES, perp, polar, ramp, ROLE, rotate, shade, smooth, sub, TAU, trunk, table, tune, turned, UP } from './deep-kit.js'

/** Equal forks, again and again, as the first land plants grew. tip(ctx, end) ends every arm. Returns the ends { p, d, r, flex, phase, level }. */
export function forks(ctx, m, { p = [0, 0, 0], d = UP, L, r, levels = 3, spread = 0.5, keep = 0.8, thin = 0.78, rise = 0.5, wander = 0.08, flat = 0.4, phase = 0.3, from = 0, to = 1, look, node = null, foot = true, uneven = 0 }) {
  const { rng } = ctx, ends = [], total = Array.from({ length: levels + 1 }, (_, i) => keep ** i).reduce((a, b) => a + b, 0) * L
  const go = (q, e, l, rad, lv, turn, run, ph) => {
    const n = lv ? 9 : 12, end = rad * thin, pts = limbPath(rng, q, e, l, { rise: rise * (lv ? 0.8 : 0.3), wander, n }), f0 = mix(from, to, clamp(run / total)), f1 = mix(from, to, clamp((run + l) / total)), last = pts.at(-1), dir = norm(sub(last, pts[n - 1]))
    const t = trunk(ctx, m, pts, { r: u => mix(rad, end, u) * (1 + (lv ? 0.1 * Math.exp(-u * 9) : foot ? 0.7 * Math.exp(-u * 9) : 0)), foot: !lv && foot, flex: u => mix(f0, f1, u), phase: ph, sides: lv > 2 ? 8 : 12, rows: lv ? 12 : 20, ...look(lv, mix(0, 1, lv / (levels || 1))) })
    const tip = { p: last, d: dir, r: end, flex: f1, phase: ph, level: lv, limb: t }
    if (lv >= levels) { ends.push(tip); return }
    node?.(tip); const side = rotate(perp(dir), dir, turn)
    for (const s of [-1, 1]) { const tilt = spread * rng.range(0.75, 1.2) * (s > 0 ? 1 + uneven : 1 - uneven); go(mad(last, dir, -end * 0.3), norm(add(mul(dir, Math.cos(tilt)), mul(side, s * Math.sin(tilt)))), l * keep * rng.range(0.85, 1.12) * (s > 0 ? 1 - uneven * 0.4 : 1), end * (1 - 0.12 * (s > 0 ? uneven : 0)), lv + 1, turn + Math.PI / 2 * (1 - flat) + rng.range(-0.3, 0.3), run + l, ph + rng.range(-0.05, 0.05)) }
  }
  go(p, norm(d), L, r, 0, rng.range(0, TAU), 0, phase); return ends
}
const barkRamp = (ctx, dark = 0.5) => { const { pal } = ctx; return ramp([shade(pal.base, dark), pal.stem, tune(pal.top, 0.04, 1)]) }

/** Bare stems that fork and fork, each arm ending in a cup of lit spores. */
export function cooksonia(ctx, m) {
  const { g, rng, pal, height: H } = ctx, n = Math.round(g.arms), plan = ctx.once('plan', r => ({ cup: r.pick(['trumpet', 'bowl', 'kidney', 'tulip']), levels: r.int(2, 3), flat: r.range(0, 0.7), notch: r.int(3, 6) })), ink = barkRamp(ctx)
  const PROF = { trumpet: [[0.16, -0.5], [0.24, 0], [0.42, 0.7], [0.86, 1.25], [1.08, 1.42], [1.02, 1.52], [0.8, 1.38], [0.45, 0.95], [0.2, 0.55], [0, 0.5]], bowl: [[0.16, -0.4], [0.5, 0], [0.92, 0.42], [1.05, 0.9], [1, 1.08], [0.9, 1.06], [0.82, 0.75], [0.5, 0.35], [0, 0.22]], kidney: [[0.16, -0.3], [0.7, 0.04], [1.16, 0.3], [1.22, 0.62], [1.02, 0.78], [0.86, 0.68], [0.7, 0.5], [0.35, 0.36], [0, 0.32]], tulip: [[0.16, -0.4], [0.6, 0.1], [0.86, 0.75], [0.76, 1.35], [0.88, 1.75], [0.82, 1.8], [0.64, 1.32], [0.6, 0.75], [0.35, 0.35], [0, 0.28]] }[plan.cup], rimAt = { trumpet: 0.55, bowl: 0.55, kidney: 0.48, tulip: 0.52 }[plan.cup]
  for (let i = 0; i < n; i++) {
    const c = ctx.fork('arm' + i), a = i * GOLDEN + 0.4, q = n > 1 ? Math.sqrt(i / (n - 1)) : 0, tall = H * 0.36 * mix(1, 0.62, q) * c.rng.range(0.88, 1.1), lean = 0.15 + 0.55 * q * g.spread
    const ends = forks(c, m, { p: polar(a, H * 0.09 * q), d: norm([Math.cos(a) * lean, 1, Math.sin(a) * lean]), L: tall, r: H * 0.02 * g.girth, levels: plan.levels, spread: 0.3 + 0.35 * g.spread, keep: 0.72, thin: 0.8, flat: plan.flat, rise: 0.6, phase: 0.2 + i * 0.07, look: (lv, u) => ({ ink: x => blend(ink(clamp(0.15 + u * 0.75 + x * 0.25)), pal.disc, u * 0.3), h: (a, s) => 0.5 + 0.5 * fbm(Math.cos(a) * 2, s / H * 40, Math.sin(a) * 2 + i, 2), depth: 0.1, skin: [0.45, 0.6, 0.05], lit: (h, t) => lv === plan.levels ? 0.5 * t ** 3 : 0.35 * t ** 14, glow: pal.glow }) })
    for (const e of ends) {
      const R = H * 0.042 * g.tipSize * c.rng.range(0.7, 1.25) * (n > 9 ? 0.85 : 1), from = m.n; m.bind(e.flex, e.phase)
      const cupF = frame(mad(e.p, e.d, R * 0.35), norm(add(e.d, [0, 0.35, 0]))), ph = c.rng.next()
      lathe(c, m, cupF, R, PROF, { sides: 22, rows: 26, section: (a, v) => 1 + 0.05 * smooth(0.25, 0.6, v) * Math.sin(a * plan.notch + ph * 6), lift: (a, v, r) => plan.cup === 'kidney' ? 0.28 * r * Math.cos(a) ** 2 * smooth(0.1, 0.5, v) : 0, paint: (v, a) => { const inside = smooth(rimAt - 0.04, rimAt + 0.1, v), rim = hump(v, rimAt, 0.08); m.skin(0.7, 0.6, 0.12).ink(lerp(lerp(pal.backAt(0.25 + v * 1.1), pal.throat, inside), pal.rim, rim * 0.85), mix(0.75 + 0.4 * v, 0.55, inside)).glow(pal.glow2, (inside * 0.45 + rim * 0.35) * ctx.lit) } })
      const floor = { trumpet: [[0, 0.5], [0.2, 0.55], [0.45, 0.95], [0.8, 1.38]], bowl: [[0, 0.22], [0.5, 0.35], [0.82, 0.75]], kidney: [[0, 0.32], [0.35, 0.36], [0.7, 0.5]], tulip: [[0, 0.28], [0.35, 0.35], [0.6, 0.75]] }[plan.cup], k = c.count(9)
      for (let j = 0; j < k; j++) { const rr = Math.sqrt((j + 0.5) / k) * 0.6, b = j * GOLDEN, w = mad(add(cupF.o, add(mul(cupF.x, Math.cos(b) * rr * R), mul(cupF.z, Math.sin(b) * rr * R))), cupF.y, (table(floor, rr) + (plan.cup === 'kidney' ? 0.28 * rr * Math.cos(b) ** 2 : 0) - 0.05) * R); bead(c, m, w, add(cupF.y, mul(sub(w, cupF.o), 0.4)), R * c.rng.range(0.13, 0.2), { sides: 6, ink: v => lerp(pal.nubAt(v), pal.tip, 0.5), lit: 0.85, glow: pal.glow, skin: [0.8, 0.6, 0] }) }
      m.markRole(from, ROLE.FLOWER)
    }
  }
  // One creeping stem ties them together, half out of the ground.
  const ringR = H * 0.13, pts = Array.from({ length: 16 }, (_, i) => { const a = i / 15 * TAU * 0.9 + 1; return [Math.cos(a) * ringR * (0.8 + 0.4 * n3(i * 0.4, 2, n)), H * 0.006 + H * 0.012 * Math.max(0, Math.sin(i * 1.7)), Math.sin(a) * ringR * (0.8 + 0.4 * n3(i * 0.4, 7, n))] })
  if (n > 1) trunk(ctx, m, pts, { r: t => H * 0.017 * g.girth * (0.5 + Math.sin(Math.PI * t) * 0.6), h: (a, s) => 0.5 + 0.5 * fbm(Math.cos(a) * 2, s / H * 30, Math.sin(a) * 2, 2), depth: 0.18, ink, sides: 10, rows: 40, flex: () => 0 })
}

/** Naked stems standing in the terraces of a hot spring, some already turned to clear stone. */
export function rhynia(ctx, m) {
  const { g, rng, pal, height: H } = ctx, plan = ctx.once('plan', r => ({ pools: r.int(3, 5), side: r.range(0, TAU), step: r.range(0.7, 1.3) })), R = H * mix(0.3, 0.46, g.spread), silt = ramp([blend(pal.base, [0.2, 0.1, 0.05], 0.4), blend(pal.disc, [0.42, 0.2, 0.1], 0.62), blend(pal.rim, [0.86, 0.68, 0.45], 0.55), blend(pal.rim, [0.95, 0.9, 0.82], 0.6)])
  const pools = Array.from({ length: plan.pools }, (_, i) => { const u = i / Math.max(1, plan.pools - 1), a = plan.side + i * 2.2, d = R * 0.55 * (i ? mix(0.55, 1, chance(i, 3)) : 0); return { c: [Math.cos(a) * d, 0, Math.sin(a) * d], r: R * (i ? mix(0.55, 0.3, u) : 0.62), y: H * (i ? mix(0.05, 0.02, u) : 0.1) * plan.step, s: i * 3.1 } })
  // Every pool is a rim of sinter with water inside, its outer wall hung with drapes of stone.
  pools.forEach((q, i) => {
    const wob = a => 1 + 0.1 * Math.sin(a * 3 + q.s) + 0.06 * Math.sin(a * 5 + q.s * 2) + 0.03 * Math.sin(a * 11), y = q.y / q.r
    lathe(ctx, m, frame(q.c, UP, [1, 0, 0]), q.r, [[1.3, -0.02], [1.2, y * 0.15], [1.08, y * 0.6], [1.03, y * 0.98], [0.97, y * 1.06], [0.9, y * 0.96], [0.86, y * 0.5], [0.6, y * 0.3], [0, y * 0.25]], { sides: 64, rows: 26, part: false, section: (a, v) => wob(a) * (1 + 0.05 * hump(v, 0.22, 0.2) * Math.abs(Math.sin(a * 13 + q.s)) ** 0.5), paint: (v, a) => { const drape = Math.abs(Math.sin(a * 13 + q.s)) ** 0.5; m.bind(0, 0).skin(0.15, 0.55, 0.1).ink(silt(clamp(hump(v, 0.5, 0.16) + (v < 0.45 ? 0.12 + 0.4 * drape + v * 0.4 : 0.15))), v < 0.45 ? 0.6 + 0.4 * drape * (0.4 + v) : 0.7).glow(pal.glow, v > 0.62 ? 0.5 * ctx.lit : 0) } })
    lathe(ctx, m, frame(add(q.c, [0, q.y * 0.78, 0]), UP, [1, 0, 0]), q.r * 0.92, [[1, 0], [0.7, 0.004], [0, 0.004]], { sides: 40, rows: 8, part: false, section: a => wob(a), paint: (v, a, p) => { const e = fbm(p[0] * 3 + q.s, 0, p[2] * 3, 3); m.skin(0.75, 0.95, 0.35).ink(lerp(pal.stem, pal.glow, clamp(0.35 + 0.4 * v + e * 0.6)), 0.9).glow(pal.glow, (0.12 + 0.4 * v * v) * ctx.lit) } })
  })
  const n = Math.round(g.arms), ink = ramp([pal.base, pal.stem, pal.top, pal.disc])
  for (let i = 0; i < n; i++) {
    const c = ctx.fork('stem' + i), r = c.rng, q = pools[i % pools.length], a = r.range(0, TAU), d = q.r * r.range(0.05, 0.7), p = [q.c[0] + Math.cos(a) * d, q.y * 0.4, q.c[2] + Math.sin(a) * d], tall = H * mix(1, 0.4, (i / n) ** 0.7) * r.range(0.82, 1), stone = r.chance(g.glassed) && i > 0
    const ends = forks(c, m, { p, d: norm([Math.cos(a) * 0.12, 1, Math.sin(a) * 0.12]), L: tall * 0.5, r: H * 0.016 * g.girth, levels: 1, spread: 0.26, keep: 0.72, thin: 0.84, rise: 0.9, phase: 0.2 + i * 0.07, foot: true, to: stone ? 0.15 : 0.8, look: (lv, u) => ({ ink: x => stone ? blend(ink(0.2 + 0.5 * u), silt(0.9), 0.6) : ink(clamp(u * 0.5 + 0.25 + 0.3 * x)), sides: 16, rows: 34, h: (b, s) => clamp(1 - Math.hypot(((b / TAU * 5 + Math.floor(s / H * 34) * 0.5) % 1) - 0.5, (s / H * 34) % 1 - 0.5) * 2.4), depth: 0.16, skin: [0.5, 0.7, 0.05], lit: (h, t) => smooth(0.7, 1, h) * 0.45 * (0.3 + u) }) })
    for (const e of ends) { const from = m.n, L = H * 0.13 * g.tipSize * r.range(0.75, 1.2); m.bind(e.flex, e.phase); lathe(c, m, frame(mad(e.p, e.d, -L * 0.05), e.d), L, [[0.09, 0], [0.13, 0.08], [0.2, 0.3], [0.2, 0.58], [0.12, 0.84], [0, 1]], { sides: 14, rows: 18, section: (b, v) => 1 + 0.08 * Math.sin(b * 3 + v * 9), paint: (v, b) => { const seam = Math.max(0, Math.sin(b * 3 + v * 9)) ** 6; m.skin(0.6, 0.6, 0.1).ink(lerp(pal.disc, pal.rim, v), 0.75 + 0.25 * v).glow(pal.glow2, (0.18 + 0.6 * seam * smooth(0, 0.3, v)) * ctx.lit) } }); m.markRole(from, ROLE.FRUIT) }
    if (stone) { // the spring has set round this one: a clear case with its own ripples
      const top = tall * 0.94, W = H * 0.055; m.bind(0, 0); lathe(c, m, frame([p[0], q.y * 0.5, p[2]], UP), top, [[W * 1.5 / top, 0], [W * 1.15 / top, 0.1], [W * 1.25 / top, 0.35], [W * 1.05 / top, 0.55], [W * 1.4 / top, 0.75], [W * 0.95 / top, 0.93], [0, 1]], { sides: 18, rows: 40, glass: true, part: false, section: (b, v) => 1 + 0.12 * Math.sin(v * 46 + 2 * Math.sin(b * 2)) + 0.08 * Math.sin(b * 3 + v * 4), paint: () => m.skin(0.8, 1, 0.3).ink(lerp(pal.rim, [1, 1, 1], 0.5), 1).glow(pal.glow, 0.05 * ctx.lit) }) }
  }
}

/** Shaggy stems clothed in tongues, each broken end showing the star of wood inside. */
export function asteroxylon(ctx, m) {
  const { g, rng, pal, height: H } = ctx, plan = ctx.once('plan', r => ({ points: r.int(4, 7), kinds: r.weighted({ sweep: 2, tuft: 2, arch: 1.5 }), wind: r.range(0.15, 0.4) })), n = Math.round(g.arms), leaf = ramp([shade(pal.base, 0.8), pal.stem, pal.top, pal.disc, pal.rim]), core = ramp([pal.throat, pal.disc, pal.tip])
  const shag = (c, limb, L, r0, k) => {
    const N = c.count(k), step = 1 / N
    for (let i = 0; i < N; i++) { const t = 0.05 + i * step * 0.92, a = i * GOLDEN, q = limb.at(t, a), l = r0 * mix(1.75, 1.15, t) * g.coverLength * c.rng.range(0.8, 1.2); m.bind(q.flex, q.phase); blade(c, m, frame(mad(q.p, q.n, -r0 * 0.08), norm(add(mul(q.n, 1), mul(q.y, 0.25))), cross(q.y, q.n)), l, l * 0.27, { shape: OUTLINES.tongue, bend: -1.1, cup: 0.5, nu: 2, nv: 5, ink: (x, v) => leaf(clamp(0.12 + 0.5 * t + 0.42 * v - 0.1 * Math.abs(x))), lit: (x, v) => 0.6 * smooth(0.75, 1, v), glow: pal.glow, amount: l * 0.12, phase: t * 3 + i * 0.13 % 1, ao: 0.65, skin: [0.6, 0.35, 0] }) }
  }
  const cut = (c, q, R) => { // the open end: rind, pale pith, and a lit star
    m.bind(q.flex, q.phase); const from = m.n, k = plan.points, seat = frame(q.p, q.d)
    lathe(c, m, seat, R, [[0.98, -0.5], [1.12, -0.06], [1.06, 0.1], [0.9, 0.06], [0.6, 0], [0.3, 0.02], [0, 0.04]], { sides: k * 8, rows: 16, part: false, lift: (a, v, r) => (r < 0.92 ? 0.26 * smooth(-0.15, 0.25, Math.cos(a * k) * 0.5 + 0.62 - r * 1.05) : 0), paint: (v, a, p) => { const r = Math.hypot(p[0], p[2]), star = v > 0.4 ? smooth(-0.1, 0.18, Math.cos(a * k) * 0.5 + 0.62 - r * 1.05) : 0; m.skin(0.4, 0.7, 0.1).ink(v < 0.38 ? leaf(0.5) : lerp(blend(pal.rim, pal.stem, 0.35), core(1 - r), star), v < 0.38 ? 0.8 : 0.7 + 0.3 * star).glow(pal.glow2, star * mix(0.95, 0.35, r) * ctx.lit) } })
    m.markRole(from, ROLE.FLOWER)
  }
  for (let i = 0; i < n; i++) {
    const c = ctx.fork('s' + i), r = c.rng, a = i * GOLDEN + 1, q = n > 1 ? i / (n - 1) : 0, L = H * mix(1.05, 0.5, q) * r.range(0.9, 1.05), R = H * 0.034 * g.girth * mix(1.1, 0.75, q), lean = plan.kinds === 'sweep' ? 0.7 : plan.kinds === 'arch' ? 0.75 : 0.35 + 0.5 * q
    const way = plan.kinds === 'sweep' ? 0.6 + 0.5 * Math.sin(i * 2) : a, d = norm([Math.cos(way) * lean, 1, Math.sin(way) * lean]), pts = limbPath(r, polar(a, H * 0.1 * q), d, L, { rise: plan.kinds === 'arch' ? 0.1 : 0.55, wander: 0.35, n: 16 }), ph = 0.2 + i * 0.09
    const look = { ink: leaf, h: (b, s) => 0.5 + 0.5 * fbm(Math.cos(b) * 3, s / H * 60, Math.sin(b) * 3, 2), depth: 0.1, sides: 12, skin: [0.2, 0.2, 0], tint: x => shade(x, 0.5) }
    const limb = trunk(c, m, pts, { r: t => R * mix(1.1, 0.72, t), foot: true, rows: 26, cap: 'none', flex: t => 0.75 * t ** 1.4, phase: ph, ...look }); shag(c, limb, L, R, 620 / Math.sqrt(n) * g.coverDensity * mix(1.2, 0.8, q)); const e = limb.at(1); cut(c, { p: e.o, d: e.y, flex: e.flex, phase: ph }, R * 0.98)
    const k = r.int(1, 3); for (let j = 0; j < k; j++) { const t = mix(0.3, 0.75, (j + r.next()) / k), s = limb.at(t, j * 2.4 + r.range(0, 2)), l = L * r.range(0.22, 0.4), rr = R * 0.66, bp = limbPath(r, s.o, norm(add(s.n, mul(s.y, 0.7))), l, { rise: 0.7, wander: 0.2, n: 9 }), b = trunk(c, m, bp, { r: u => rr * mix(1, 0.75, u), rows: 12, cap: 'none', flex: u => mix(s.flex, s.flex + 0.18, u), phase: ph, ...look }); shag(c, b, l, rr, 170 * g.coverDensity / Math.sqrt(n) * 1.4); const f = b.at(1); cut(c, { p: f.o, d: f.y, flex: f.flex, phase: ph }, rr * 1.02) }
  }
}

/** Towers of fungus, ringed like trees and lit from inside where their tops have broken. */
export function prototaxites(ctx, m) {
  const { g, rng, pal, height: H } = ctx, plan = ctx.once('plan', r => ({ rings: r.int(4, 7), lay: r.chance(0.45), flutes: r.int(5, 9), brow: r.chance(0.55) })), n = Math.round(g.arms), ink = ramp([shade(pal.base, 0.55), blend(pal.stem, pal.base, 0.25), blend(pal.top, pal.disc, 0.25), pal.rim]), a0 = rng.range(0, TAU)
  const tower = (c, p, d, L, R, ph, lying = false) => {
    const r = c.rng, o = r.range(0, 60), W = H * 0.05, pts = limbPath(r, p, d, L, { rise: lying ? 0 : 0.25, wander: lying ? 0.04 : 0.14, n: 10 }), swell = r.range(0.2, 0.75)
    // Long plates of matted thread, split where the tower swelled: cells stretched up and down, and fine fibre on every plate.
    const bark = (a, s, t) => { const x = Math.cos(a) * 1.0, z = Math.sin(a), y = s / W, k = plan.flutes * 0.42, q = crackle(x * k + o + 0.35 * n3(x * 3, y * 0.6, z * 3), y * 0.2 + 0.25 * n3(x * 4 + o, y * 0.3, z * 4), z * k), e = smooth(0.02, 0.3, q[0]), id = q[1]; return clamp(e * (0.62 + 0.18 * id) + 0.3 * e * n3(x * 13 + o, y * 0.45, z * 13)) }
    const rad = t => R * (1 + (lying ? 0 : 0.75) * Math.exp(-t * 8) + 0.3 * hump(t, swell, 0.17) - 0.24 * t + 0.1 * Math.sin(t * 9 + o)), limb = trunk(c, m, pts, { r: rad, h: bark, depth: 0.17, sides: Math.round((ctx.detail < 0.4 ? 0.7 : 1) * mix(60, 100, clamp(L / H))), rows: Math.round(mix(60, 140, clamp(L / H))), foot: !lying, ink, lit: (h, t) => smooth(0.16, 0.0, h) * (0.25 + g.seams * 0.75) * smooth(0.0, 0.3, t), glow: pal.glow, flex: t => lying ? 0 : 0.22 * t * t, phase: ph, skin: [0.15, 0.22, 0.04], cap: 'none', ao: 0.8 })
    // The broken top: walls within walls, each snapped at its own height, light standing between them.
    for (const [t, sgn] of lying ? [[1, 1], [0, -1]] : [[1, 1]]) {
      const e = limb.at(t), K = plan.rings, F = frame(e.o, mul(e.y, sgn), e.n), rr = rad(t), steps = K * 8; m.bind(e.flex, ph)
      const wall = x => Math.abs(Math.sin(Math.PI * K * x)) ** 0.6, sec = a => 1 + 0.15 * (bark(sgn > 0 ? a : -a, t * L, t) - 0.5) * 2
      lathe(c, m, F, rr, Array.from({ length: steps + 1 }, (_, i) => [1 - i / steps, 0]), { sides: 72, smoothIt: false, part: false, section: (a, v) => mix(sec(a), 1, v), lift: (a, v, x) => { const i = Math.min(K - 1, Math.floor(x * K)), b = 0.5 + 0.5 * n3(Math.cos(a) * (1 + i * 0.4) + o, i * 7, Math.sin(a) * (1 + i * 0.4)); return x > 0.985 ? 0 : wall(x) * (0.25 + 0.75 * b * b * 1.4 + (lying ? 0 : 0.9 * (1 - x) ** 1.5)) }, paint: (v, a, q) => { const x = 1 - v, w = wall(x); m.skin(0.35, 0.3, 0).ink(lerp(blend(pal.throat, pal.glow, 0.4), blend(pal.disc, pal.rim, 0.5), w), 0.35 + 0.65 * w).glow(pal.glow, clamp((1 - w) ** 1.4 * 1.1 + 0.12) * ctx.lit) } })
    }
    if (plan.brow && !lying) { const k = r.int(2, 5); for (let i = 0; i < k; i++) { const q = limb.at(mix(0.25, 0.85, (i + r.next()) / k), r.range(0, TAU)), S = R * r.range(0.55, 1.05); m.bind(q.flex, ph); const F = frame(mad(q.o, q.n, rad(0.5) * 0.72), UP, q.n); lathe(c, m, F, S, [[0.05, -0.34], [0.55, -0.16], [0.95, 0.02], [1.04, 0.1], [0.96, 0.17], [0.6, 0.2], [0.05, 0.3]], { sides: 30, rows: 18, part: false, section: (a, v) => (0.55 + 0.45 * smooth(-0.6, 0.5, Math.cos(a))) * (1 + 0.05 * Math.sin(a * 7 + i)), paint: (v, a, p) => { const x = Math.hypot(p[0], p[2]), under = v < 0.45; m.skin(0.35, 0.3, 0.05).ink(under ? lerp(pal.disc, pal.rim, Math.abs(Math.sin(a * 26))) : ink(0.25 + 0.65 * x + 0.12 * Math.sin(x * 22)), under ? 0.6 : 0.9).glow(pal.glow2, under ? 0.5 * Math.abs(Math.sin(a * 26)) ** 4 * ctx.lit : hump(x, 1, 0.09) * 0.4 * ctx.lit) } }) } }
  }
  for (let i = 0; i < n; i++) { const c = ctx.fork('t' + i), a = a0 + i * GOLDEN, k = [1, 0.62, 0.42, 0.3, 0.2][i], lean = 0.1 + 0.16 * g.lean; tower(c, polar(a, i ? H * mix(0.13, 0.2, g.spread) * (0.8 + i * 0.12) : 0), norm([Math.cos(a) * lean * (i ? 1 : 0.6), 1, Math.sin(a) * lean * (i ? 1 : 0.6)]), H * 0.93 * k * c.rng.range(0.92, 1.05), H * 0.062 * g.girth * mix(1, k, 0.6), 0.2 + i * 0.13) }
  if (plan.lay) { const a = a0 + 2.6, R = H * 0.05 * g.girth, c = ctx.fork('lay'); tower(c, add(polar(a, H * 0.17), [0, R * 0.95, 0]), norm([Math.cos(a + 0.9), 0.02, Math.sin(a + 0.9)]), H * 0.42, R, 0, true) }
}

/** Long leaves in a brush at the end of a limb. */
export function brush(c, m, e, L, n, { ink, bend = 1, spread = 1, wide = 0.035, phase = 0, amount = 0.12, glow, tipLit = 0.5 }) {
  const { rng } = c, k = c.count(n), F = frame(e.p, e.d), from = m.n
  for (let i = 0; i < k; i++) { const u = (i + 0.5) / k, a = i * GOLDEN, tilt = mix(0.08, 1.5, u ** 0.8) * spread, d = norm(add(mul(F.y, Math.cos(tilt)), add(mul(F.x, Math.cos(a) * Math.sin(tilt)), mul(F.z, Math.sin(a) * Math.sin(tilt))))), l = L * rng.range(0.78, 1.1) * mix(0.8, 1, u); m.bind(e.flex, e.phase); let x = cross(d, UP); if (Math.hypot(...x) < 0.05) x = [1, 0, 0]; const f = frame(mad(e.p, e.d, -e.r * u), d, x); blade(c, m, f, l, l * wide * (c.detail < 0.4 ? 1.7 : 1), { shape: OUTLINES.grass, bend: bend * rng.range(0.7, 1.25) * (0.5 + 0.7 * u), cup: 0.6, nu: 2, nv: 9, ink: (x, v) => ink(v, u), lit: (x, v) => tipLit * smooth(0.7, 1, v), glow, amount: l * amount, phase: phase + (i % 7) * 0.05, ao: 0.6 }) }
  m.markRole(from, ROLE.LEAF)
}
/** A cone of scales with light between them, hanging or standing. */
export function cone(c, m, p, d, L, W, { on, ink, glow, turns = 9, lit = 0.8 }) {
  const n = 40, from = m.n; m.bind(on.flex, on.phase); const F = frame(p, d), prof = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [Math.max(0, W / L * Math.sin(Math.PI * (t * 0.93 + 0.05)) ** 0.62), t] }), h = (a, v) => { const q = diamonds(a, v * turns, 7, 1.6, { sharp: 1.5 }); return q }
  prof[n][0] = 0; lathe(c, m, F, L, prof, { sides: 28, rows: n, section: (a, v) => 1 + 0.28 * h(a, v).h, paint: (v, a) => { const e = h(a, v); m.skin(0.3, 0.5, 0.05).ink(ink(e.h), 0.35 + 0.65 * e.h).glow(glow, (smooth(0.35, 0.05, e.h) * lit) * c.lit) } }); m.markRole(from, ROLE.FRUIT)
}
/** Four roots that part and part again, as the scale trees stood on. */
function stigmaria(ctx, m, R, reach, look, k = 4) {
  const { rng, height: H } = ctx, a0 = rng.range(0, TAU)
  for (let i = 0; i < k; i++) { const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), from = m.n, d = [Math.cos(a), 0, Math.sin(a)]; for (const s of [-1, 1]) { const pts = [mul(d, R * 0.35), 0.62, 1, 1.5, 2.2].map((t, j) => j ? (b => [Math.cos(b) * reach * t / 2.2, Math.max(-R * 0.06, R * [0, 0.42, 0.24, 0.08, -0.12][j]), Math.sin(b) * reach * t / 2.2])(a + s * smooth(0.6, 2.2, t) * 0.42) : [t[0], R * 0.75, t[2]]); trunk(ctx, m, pts, { r: t => R * mix(0.55, 0.1, t ** 0.7), rows: 26, sides: 18, flex: () => 0, ...look }) } m.markRoot(from, [0, 0, 0]) }
}

/** A pole armoured in scar-eyed diamonds that forks only at the very top. */
export function lepidodendron(ctx, m) {
  const { g, rng, pal, height: H } = ctx, plan = ctx.once('plan', r => ({ n: r.int(13, 19), wind: r.pick([1, 1, 0.62]), levels: r.int(2, 4), eye: r.pick([0, 1]) })), R = H * 0.05 * g.girth, T = mix(0.4, 0.7, g.stemLength01), ink = ramp([shade(pal.base, 0.4), pal.stem, pal.top, blend(pal.top, pal.rim, 0.6)]), pts = limbPath(rng, [0, 0, 0], norm([0.2 * g.lean, 1, 0.12 * g.lean]), H * T, { rise: 0.1, wander: 0.45 * g.lean, n: 10 })
  const tall = TAU * R / plan.n * 1.55, scale = (n, k) => ({ h: (a, s) => { const q = diamonds(a, s, n, k, plan); return clamp(q.h * (0.8 + 0.2 * q.id) - q.eye * 0.45) }, depth: 0.14, ink, ao: 0.95, skin: [0.15, 0.4, 0.06], glow: pal.glow, lit: (h, t, a) => 0 })
  const L = H * T, body = scale(plan.n, tall), rad = t => R * (1 + 0.7 * Math.exp(-t * 11) - 0.32 * t), limb = trunk(ctx, m, pts, { r: rad, sides: plan.n * 7, rows: Math.min(330, L / tall * 7), foot: true, flex: t => 0.3 * t * t, ...body, tint: (c, h, t, a) => { const q = diamonds(a, t * L, plan.n, tall, plan); return lerp(blend(shade(c, 0.8 + 0.35 * q.id), pal.disc, 0.4 * h * h * q.id), pal.throat, q.eye * 0.8) }, lit: (h, t, a) => { const q = diamonds(a, t * L, plan.n, tall, plan); return q.eye * (0.35 + 0.5 * g.seams) * (0.4 + 0.6 * q.id) + smooth(0.12, 0, q.h) * g.seams * 0.4 } })
  stigmaria(ctx, m, R * 1.6, H * 0.24, { h: (a, s) => 1 - smooth(0.12, 0.34, Math.hypot(((a / TAU * 7 + Math.floor(s / R * 1.6) * 0.5) % 1) - 0.5, (s / R * 1.6) % 1 - 0.5)), depth: -0.16, ink: x => ink(0.55 - 0.45 * x), skin: [0.1, 0.3, 0] })
  const e = limb.at(1), nn = Math.round(plan.n * 0.6), leafInk = v => lerp(pal.leafAt(0.25 + v * 0.7), pal.rim, v * 0.35)
  const ends = forks(ctx, m, { p: mad(e.o, e.y, -R * 0.45), d: e.y, L: H * (0.93 - T) * 0.42 + R * 0.25, r: rad(1) * 0.95, levels: plan.levels, spread: 0.42 + 0.3 * g.spread, keep: 0.74, thin: 0.76, rise: 0.55, flat: 0.15, foot: false, from: 0.3, to: 0.75, look: lv => ({ ...scale(Math.max(6, nn - lv * 2), tall * 0.72), sides: Math.max(6, nn - lv * 2) * 5, rows: 46 }) })
  const S = H * 0.27 / Math.sqrt(plan.levels) * g.coverLength
  ends.forEach((q, i) => { const c = ctx.fork('end' + i); brush(c, m, q, S, plan.levels > 3 ? 22 : 40, { ink: leafInk, bend: 1.25, wide: 0.042, phase: i * 0.11, glow: pal.glow2 }); if (c.rng.chance(0.55 * g.tipSize)) cone(c, m, mad(q.p, q.d, q.r * 0.3), norm(add(q.d, [0, -1.9, 0])), S * 0.62, S * 0.085, { on: q, ink: x => lerp(shade(pal.disc, 0.5), pal.rim, x), glow: pal.glow }) })
}

/** Ribbed pillars stamped with rows of seals, a brush at the top and cones in rings beneath it. */
export function sigillaria(ctx, m) {
  const { g, rng, pal, height: H } = ctx, plan = ctx.once('plan', r => ({ ribs: r.int(11, 17), fork: r.weighted({ one: 2, two: 3, three: 1.2 }), tall: r.range(1.05, 1.6) })), R = H * 0.062 * g.girth, ink = ramp([shade(pal.base, 0.35), pal.base, pal.stem, pal.top]), seal = pal.disc, B = plan.ribs
  const skin = (rad0, n) => { const step = TAU * rad0 / n * plan.tall; const at = (a, s) => { const x = a / TAU * n, i = Math.floor(x), u = x - i - 0.5, y = s / step + (i % 2) * 0.5, j = Math.floor(y), v = y - j - 0.5, rib = Math.sqrt(Math.max(0, 1 - (u * 2.05) ** 2)), hexa = Math.max(Math.abs(u) * 1.55 + Math.abs(v) * 0.7, Math.abs(v) * 1.25), s1 = smooth(0.5, 0.42, hexa), dish = smooth(0.4, 0.3, hexa), eye = smooth(0.13, 0.07, Math.hypot(u, v - 0.06)) + smooth(0.06, 0.03, Math.hypot(Math.abs(u) - 0.13, v + 0.08)); return { rib, s1, dish, eye: clamp(eye), id: chance(i, j) } }
    return { at, look: { h: (a, s) => { const q = at(a, s); return clamp(0.62 * q.rib + 0.35 * q.s1 - 0.2 * q.dish + 0.16 * q.eye) }, depth: 0.12, ink, ao: 0.9, skin: [0.15, 0.55, 0.1], tint: (c, h, t, a, p) => c, glow: pal.glow } } }
  const full = (c, pts, r, n, o) => { const L = pts.reduce((l, p, i) => i ? l + dist(p, pts[i - 1]) : 0, 0), k = skin(r(0.5), n); return trunk(c, m, pts, { r, sides: n * 8, rows: Math.min(300, L / (TAU * r(0.5) / n * plan.tall) * 9), ...k.look, tint: (x, h, t, a) => { const q = k.at(a, t * L); return lerp(x, seal, q.s1 * (0.55 + 0.35 * q.id) - q.dish * 0.25) }, lit: (h, t, a) => { const q = k.at(a, t * L), young = smooth(0, 0.9, t); return q.eye * (0.35 + 0.65 * q.id) * (0.4 + 0.6 * g.seams) + q.dish * (1 - q.eye) * 0.12 * young + smooth(0.25, 0, q.rib) * 0.35 * g.seams }, ...o }) }
  const T = plan.fork === 'one' ? 0.74 : mix(0.36, 0.52, g.stemLength01), n = { one: 1, two: 2, three: 3 }[plan.fork], pts = limbPath(rng, [0, 0, 0], UP, H * T, { wander: 0.06, n: 8 }), rad = t => R * (1 + 0.45 * Math.exp(-t * 10) - 0.1 * t), limb = full(ctx, pts, rad, B, { foot: true, flex: t => 0.22 * t * t })
  stigmaria(ctx, m, R * 1.35, H * 0.2, { h: () => 0.5, depth: 0.05, ink: () => ink(0.35), skin: [0.1, 0.3, 0] })
  const top = limb.at(1), a0 = rng.range(0, TAU), heads = []
  if (n === 1) heads.push({ p: top.o, d: top.y, r: rad(1), flex: top.flex, phase: 0.3, limb, own: limb })
  else for (let i = 0; i < n; i++) { const c = ctx.fork('f' + i), a = a0 + i / n * TAU, L = H * (0.76 - T) * c.rng.range(0.82, 1.1), r1 = R * (n === 2 ? 0.74 : 0.64), bp = [mad(top.o, UP, -R * 0.55), ...[0.25, 0.55, 1].map((t, j) => [top.o[0] + Math.cos(a) * L * [0.2, 0.34, 0.42][j] * (0.6 + 0.7 * g.spread), top.o[1] + L * t, top.o[2] + Math.sin(a) * L * [0.2, 0.34, 0.42][j] * (0.6 + 0.7 * g.spread)])], own = full(c, curve(bp, 10), t => r1 * mix(1.12, 0.86, t), Math.round(B * 0.72), { flex: t => mix(top.flex, 0.5, t), phase: 0.3 + i * 0.08 }), q = own.at(1); heads.push({ p: q.o, d: q.y, r: r1 * 0.86, flex: q.flex, phase: 0.3 + i * 0.08, own }) }
  heads.forEach((q, i) => {
    const c = ctx.fork('h' + i), L = H * 0.27 * g.coverLength / Math.sqrt(n) * 1.15; brush(c, m, q, L, 150 / n + 30, { ink: (v, u) => lerp(pal.leafAt(clamp(0.05 + v * 0.85)), pal.rim, v ** 3 * 0.6), bend: 1.5, spread: 1.15, wide: 0.032, phase: i * 0.2, glow: pal.glow2, tipLit: 0.7, amount: 0.1 })
    const k = 7; for (let j = 0; j < k; j++) { const s = q.own.at(n === 1 ? 0.9 : 0.72, j / k * TAU), d = norm(add(s.n, [0, 0.25, 0])), l = L * 0.42 * g.tipSize, bp = limbPath(c.rng, mad(s.p, s.n, -s.r * 0.1), d, l * 0.7, { rise: -1.7, n: 6 }); trunk(c, m, bp, { r: () => H * 0.0035, sides: 6, ink: () => pal.top, flex: () => s.flex, phase: s.phase }); const e = bp.at(-1); cone(c, m, e, norm(add(norm(sub(e, bp[5])), [0, -0.8, 0])), l * 0.72, l * 0.13, { on: s, ink: x => lerp(shade(pal.disc, 0.45), pal.rim, x), glow: pal.glow, turns: 8 }) }
  })
}
