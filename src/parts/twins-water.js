// Twins from ponds and shallows: floating rosettes, giant platters, water hyacinth, hornwort, bladderwort and seagrass.
// The pond's surface is a height inside the plant: roots hang from it to the ground, leaves stand above it.
import { add, aim, bell, blend, clamp, deeper, flat, flower, frame, grip, lamp, leaf, mad, mix, mul, norm, nub, on, onLeaf, out, PROFILES, reach, smooth, stalk, string, sub, surface, TAU, tube, turned, UP } from './twins-kit.js'

const TIP = { flex: 0.3, phase: 0.3 }
/** Feathered roots under a floating thing at p: strings that sway from the surface down, each with side hairs and a lit cap. */
function beard(ctx, m, p, s, L, n, { r = 0.004, wide = 0.25, hairs = 9 } = {}) {
  const rng = ctx.rng, from = m.n
  for (let i = 0; i < n; i++) { const a = i * 2.4 + rng.range(0, 1), d = flat(a), l = L * rng.range(0.55, 1), k = 9, w = rng.range(0, 6), pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k; return [p[0] + d[0] * l * wide * u ** 0.8 + 0.05 * l * Math.sin(u * 6 + w), Math.max(0.002, p[1] - l * u), p[2] + d[2] * l * wide * u ** 0.8 + 0.05 * l * Math.cos(u * 5 + w)] })
    string(ctx, m, s, pts, { r: L * r, sway: L * 0.16, colour: ctx.pal.threadAt(0.3), lit: 0.2, beads: Math.max(3, ctx.count(hairs)), from: 0.2, bead: (j, q, y, u, o) => { const e = flat(j * 2.4 + i); if (u > 0.98) nub(ctx, m, q, y, L * r * 2.6, 'drop', { sides: 5, colour: ctx.pal.tip, light: 1, ...o }); else nub(ctx, m, q, add(e, [0, -0.7, 0]), L * 0.06 * (1 - 0.5 * u), [[0.05, 0], [0.03, 0.6], [0, 1]], { sides: 3, colour: ctx.pal.threadAt(0.6), light: 0.15, ...o }) } }) }
  m.markRole(from, 1)
}

/** COINRAFTS: a raft of ruffled rosettes, each holding a bead of its own pond above the pond. */
export function buildRaft(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 3, 9)), Y = H * 0.62, R = H * 0.66 * g.coverLength, a0 = rng.range(0, TAU), plan = ctx.once('plan', r => ({ leaves: r.int(11, 16), velvet: r.range(0.2, 0.9), notch: r.range(0, 0.25), pleat: r.int(4, 7) })), sites = []
  for (let i = 0; i < n; i++) { const q = i ? Math.sqrt(i / n) : 0, a = a0 + i * 2.39996, d = i ? R * 1.62 * q * Math.sqrt(n) * 0.52 : 0; sites.push({ p: [Math.cos(a) * d, Y + rng.range(-0.02, 0.02) * H, Math.sin(a) * d], r: R * (i ? mix(0.95, 0.5, i / n) : 1.08) * rng.range(0.85, 1.05), phase: (i * 0.21) % 1 }) }
  // Runners tie the raft together: every daughter came down one.
  sites.forEach((s, i) => { if (!i) return; let near = sites[0]; for (const q of sites.slice(0, i)) if (Math.hypot(...sub(q.p, s.p)) < Math.hypot(...sub(near.p, s.p))) near = q; const k = 10; stalk(ctx, m, Array.from({ length: k + 1 }, (_, j) => { const u = j / k, p = [mix(near.p[0], s.p[0], u), mix(near.p[1], s.p[1], u) - Math.sin(u * Math.PI) * H * 0.07 - H * 0.03, mix(near.p[2], s.p[2], u)]; return p }), { r0: R * 0.045, r1: R * 0.035, flex: [0.3, 0.3], phase: s.phase, sides: 6, depth: 1, tone: [0.3, 0.5] }) })
  sites.forEach((s, i) => {
    const st = { flex: 0.3, phase: s.phase }, from = m.n, L = Math.round(plan.leaves * (s.r / R > 0.75 ? 1 : 0.8))
    beard(ctx, m, s.p, st, Y * mix(1, 0.75, i / n), Math.max(3, ctx.count(i ? 6 : 10)))
    for (let ring = 0; ring < 3; ring++) { const c = Math.max(3, Math.round(L * [0.5, 0.36, 0.25][ring])); for (let j = 0; j < c; j++) { const a = (j + ring * 0.5) / c * TAU + ring * 0.4, d = flat(a), l = s.r * [1, 0.74, 0.46][ring] * rng.range(0.92, 1.06)
      on(m, st); leaf(ctx, m, aim(mad(s.p, d, s.r * 0.05), add(d, [0, [0.32, 0.95, 2.1][ring], 0])), l, { w: v => (0.1 + 0.42 * smooth(0, 0.72, v)) * (1 - smooth(0.82, 1.04, v)) ** 0.5 * (1 - plan.notch * smooth(0.9, 1, v)), curl: [-0.35, -0.25, 0.2][ring], cup: 0.35, fold: 0.05, ruffle: 0.9, waves: 2.5, veins: plan.pleat, vein: 'long', nu: 8, nv: 9, soft: 0.75, gloss: 0.3, pearl: 0.15, lit: 0.22 + 0.15 * ring, edge: 0.3, phase: s.phase + j * 0.07, sway: 0.05, colour: (v, x, k) => blend(pal.leafAt(clamp(0.1 + 0.42 * v + 0.12 * ring)), pal.rim, 0.25 * plan.velvet * (1 - k) * v) }) } }
    // The bead of water it holds, with the light of the plant caught in it.
    const b = add(s.p, [0, s.r * 0.2, 0]); on(m, st); lamp(ctx, m, b, UP, s.r * 0.27 * g.tipSize, { shell: blend(pal.rim, pal.glow, 0.25), seed: pal.glow2, light: 1, clear: 0.95, phase: s.phase, sides: 18, kernel: 0.3, glow: pal.glow2, pin: () => m.anchor(s.p, UP) })
    for (let j = 0; j < ctx.count(9); j++) { const a = j * 2.4, d = flat(a), q = s.r * rng.range(0.4, 0.85), p = add(s.p, [d[0] * q, s.r * (0.13 + 0.17 * q / s.r), d[2] * q]); on(m, st); nub(ctx, m, p, UP, s.r * rng.range(0.015, 0.035), 'ball', { sides: 7, colour: pal.rim, light: 0.35, gloss: 1, soft: 0.9, phase: s.phase, anchor: () => m.anchor(s.p, UP) }) }
    m.markRole(from, 2)
  })
}

/** THORNPLATTERS: pads that climb out of the pond like a stair, ribs lit underneath, rims turned up. */
export function buildPlatter(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 3, 8)), a0 = rng.range(0, TAU), way = rng.sign(), R0 = H * 0.62 * g.coverLength, plan = ctx.once('plan', r => ({ spokes: r.int(13, 19), rim: r.range(0.08, 0.16), notch: r.range(0.05, 0.13) }))
  grip(ctx, m, H * 0.05, 7, { long: 5 })
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 0, a = a0 + way * i * mix(1.15, 1.5, g.spread), R = R0 * mix(1, 0.4, u ** 0.8), d = flat(a), far = mix(0.72, 0.18, u) * R0 * 1.35, y = H * mix(0.2, 0.8, u), c = [d[0] * far, y, d[2] * far], phase = (0.3 + i * 0.13) % 1, k = 14
    const pts = Array.from({ length: k + 1 }, (_, j) => { const t = j / k; return [c[0] * t ** 1.5, (y - H * 0.012) * (t < 1 ? 1 - (1 - t) ** 1.6 : 1), c[2] * t ** 1.5] }), s = stalk(ctx, m, pts, { r0: H * 0.02, r1: H * 0.013, flex: [0, 0.35 + 0.2 * u], phase, sides: 9, tone: [0.05, 0.45] }), e = s.at(1), from = m.n
    for (let q = 0; q < ctx.count(26); q++) { const f = s.at(rng.range(0.1, 0.92)), o = out(f, q * 2.4); on(m, f); nub(ctx, m, mad(f.p, o, f.r * 0.8), o, f.r * 0.24, 'spine', { sides: 4, colour: v => blend(pal.stem, pal.tip, v), light: v => 0.4 * v * v, phase }) }
    // The pad: a dish whose rim turns up, cut by one notch, tilted a little to its own side.
    const f = frame(e.p, add([0, 1, 0], mul(d, 0.05 + 0.1 * u)), d), wave = rng.range(0, 6), nu = ctx.k(72, 20), nv = ctx.k(15, 6), P = (a, r) => { const w = Math.abs(((a / TAU + 0.5) % 1 + 1) % 1 - 0.5) * 2, cut = 1 - plan.notch * smooth(0.12, 0, w), lip = smooth(0.86, 1, r), q = Math.min(r, 0.93) + (r > 0.93 ? (r - 0.93) * 0.35 : 0); return [Math.cos(a) * q * cut, 0.02 * Math.sin(a * 3 + wave) * r + plan.rim * lip ** 1.3 * (1 + 0.16 * Math.sin(a * 7 + wave) + 0.08 * Math.sin(a * 11 - wave)) - 0.05 * (1 - r * r), Math.sin(a) * q * cut] }
    const spoke = (a, r) => { const z = Math.abs(Math.cos(a * plan.spokes / 2)) ** 30, ring = Math.abs(Math.sin(r * 15 + Math.cos(a * plan.spokes) * 0.35)) ** 22; return Math.max(z * (1 - 0.3 * r), ring * 0.75 * r) }
    m.bind(e.flex, phase).at(f, R)
    for (const under of [0, 1]) surface(m, nu, nv, (U, v) => { const A = U * TAU, r = mix(0.012, 1, v), p = P(A, r), w = under ? spoke(A, r) : 0; return [p[0], p[1] - under * (0.012 + 0.05 * w * (1 - smooth(0.8, 1, r))), p[2]] }, { loop: true, flip: !!under, paint: (U, v, p) => { const A = U * TAU, r = mix(0, 1, v), w = spoke(A, r), lip = smooth(0.86, 0.97, r); m.flex(0.02, r, phase + U).skin(under ? 0.5 : 0.35, under ? 0.4 : 0.75, 0); under ? m.ink(blend(deeper(pal.disc, 0.1), pal.rim, w), 0.6 + 0.4 * r).glow(pal.glow, (0.12 + 0.75 * w) * ctx.lit) : m.ink(blend(pal.leafAt(0.1 + 0.32 * r + 0.1 * w), pal.disc, lip * 0.85), 0.8 + 0.2 * r).glow(pal.glow2, (0.3 * lip + 0.1 * w * w) * ctx.lit) } })
    // Thorns under the rim, and the water that runs over it.
    m.at(); for (let q = 0; q < ctx.count(54); q++) { const A = q / ctx.count(54) * TAU, l = P(A, 0.985), o = [Math.cos(A), 0, Math.sin(A)], w = add(f.o, add(add(mul(f.x, l[0] * R), mul(f.y, (l[1] - plan.rim * 0.55) * R)), mul(f.z, l[2] * R))), D = add(add(mul(f.x, o[0]), mul(f.z, o[2])), mul(f.y, -0.15)); m.bind(e.flex, phase); nub(ctx, m, w, D, R * 0.011, [[1, 0], [0.55, 2], [0, 5.5]], { sides: 4, colour: v => blend(pal.disc, pal.tip, v), light: v => 0.5 * v, phase, sway: 0.02 * R, along: 1, anchor: () => m.anchor(f.o, f.y) }) }
    const falls = i ? Math.round(3 + 2 * g.tipSize) : 0; for (let q = 0; q < falls; q++) { const A = rng.range(0, TAU), l = P(A, 0.99), w = add(f.o, add(add(mul(f.x, l[0] * R), mul(f.y, l[1] * R)), mul(f.z, l[2] * R))), L = Math.min(w[1] * 0.75, H * rng.range(0.12, 0.3)), pts = Array.from({ length: 7 }, (_, j) => [w[0] + Math.cos(A) * 0.015 * H * j / 6, w[1] - L * j / 6, w[2] + Math.sin(A) * 0.015 * H * j / 6]); string(ctx, m, { flex: e.flex, phase }, pts, { r: H * 0.0016, sway: L * 0.12, colour: pal.rim, lit: 0.5, pin: () => m.anchor(f.o, f.y), beads: Math.max(2, ctx.count(6)), from: 0.35, bead: (j, p, y, t, o) => nub(ctx, m, p, [0, 1, 0], H * 0.0055 * (0.6 + t * 0.7), 'ball', { sides: 7, colour: pal.rim, light: 0.7, glow: pal.glow, gloss: 1, soft: 0.9, ...o }) }) }
    m.markRole(from, 2)
    if (i === n - 1 || i === 0) { // the flower opens on the top step, and a bud beside the bottom one
      const top = i > 0, b = top ? add(f.o, mul(f.y, 0.02 * R)) : [c[0] * 0.28 - d[2] * R * 0.3, H * 0.24, c[2] * 0.28 + d[0] * R * 0.3], F = H * (top ? 0.17 : 0.1) * g.tipSize, f2 = m.n; let sp = e
      if (!top) sp = stalk(ctx, m, Array.from({ length: 9 }, (_, j) => [b[0] * (j / 8) ** 1.4, b[1] * (j / 8), b[2] * (j / 8) ** 1.4]), { r0: H * 0.012, r1: H * 0.012, flex: [0, 0.3], phase, tone: [0.1, 0.5], depth: 1 }).at(1)
      on(m, sp); flower(ctx, m, frame(b, UP), F, { rings: top ? [{ n: 11, open: 1.35, L: 1.05, curl: -0.35 }, { n: 10, open: 1.0, L: 0.95, curl: -0.3 }, { n: 8, open: 0.62, L: 0.8, curl: -0.25 }, { n: 6, open: 0.3, L: 0.6, curl: -0.1 }].map(q => ({ ...q, w: v => 0.23 * bell(v, 0.55, 0.5) })) : [{ n: 7, open: 0.24, L: 1, curl: 0.3 }, { n: 5, open: 0.12, L: 0.9, curl: 0.25 }], eye: 0.13, stamens: top ? 30 : 0, tall: 0.42, phase, heart: pal.glow2, colour: v => blend(pal.rim, pal.disc, smooth(0.75, 0.1, v)) }); m.markRole(f2, 3) }
  }
}

/** BUOYBLOOMS: water hyacinth on clear floats, each with a lamp in it, that lift the raft off its own pond. */
export function buildBuoy(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 2, 5)), a0 = rng.range(0, TAU), Y = H * 0.36
  for (let i = 0; i < n; i++) {
    const a = a0 + i * TAU / n + rng.range(-0.3, 0.3), D = i ? H * mix(0.3, 0.46, g.spread) * rng.range(0.9, 1.15) : 0, p = [Math.cos(a) * D, Y * (i ? 0.92 : 1), Math.sin(a) * D], k = i ? rng.range(0.62, 0.82) : 1, phase = (i * 0.23 + 0.2) % 1, st = { flex: 0.32, phase }
    if (i) stalk(ctx, m, Array.from({ length: 9 }, (_, j) => { const u = j / 8; return [p[0] * u, mix(Y, p[1], u) - Math.sin(u * Math.PI) * H * 0.05, p[2] * u] }), { r0: H * 0.012, r1: H * 0.011, flex: [0.32, 0.32], phase, sides: 7, depth: 1, tone: [0.3, 0.4] })
    beard(ctx, m, add(p, [0, -0.02 * H, 0]), st, Y, Math.max(4, ctx.count(i ? 9 : 16)), { wide: 0.34, r: 0.007, hairs: 12 })
    const from = m.n; on(m, st); nub(ctx, m, add(p, [0, -0.04 * H * k, 0]), UP, H * 0.03 * k, [[0.3, 0], [0.9, 0.6], [1, 1.5], [0.5, 2.4], [0, 2.6]], { sides: 10, colour: v => pal.stemAt(0.2 + 0.3 * v), phase })
    const L = Math.round(7 * g.coverDensity * (i ? 0.75 : 1)); for (let j = 0; j < L; j++) { // each leaf rides a swollen, see-through stalk
      const b = j * 2.39996 + i, d = flat(b), q = j / L, tilt = mix(0.95, 0.3, q), dir = add(mul(d, tilt), UP), ln = H * 0.2 * k * mix(0.9, 1.25, q), base = mad(p, d, H * 0.02), r = H * 0.052 * k * g.tipSize * mix(1.1, 0.75, q)
      const s = stalk(ctx, m, reach(base, dir, ln, 10, (t, v) => add(v, [0, 0.05, 0])), { r0: H * 0.012 * k, r1: H * 0.008 * k, flex: [0.32, 0.42], phase, sides: 7, depth: 1, tone: [0.35, 0.65], glow: t => [pal.glow, 0.5 * Math.exp(-((t - 0.4) ** 2) * 30)] }), F = s.at(0.4), e = s.at(1)
      on(m, F); m.at(); turned(m, mad(s.at(0.02).p, F.y, 0), F.y, r, [[0.2, 0], [0.62, 0.45], [0.96, 1.25], [1, 1.9], [0.74, 2.7], [0.32, 3.35], [0.15, 3.6]], { glass: true, sides: ctx.sides(16), section: (t, v) => 1 + 0.03 * Math.cos(t * 8), paint: v => m.anchor(s.at(0.02).p, F.y).flex(0, 0, phase).skin(0.88, 0.95, 0.4).ink(blend(pal.top, pal.rim, 0.35 + 0.5 * v)).glow(pal.glow, 0.05 + 0.12 * v ** 4) })
      on(m, F); nub(ctx, m, mad(F.p, F.y, -r * 0.35), F.y, r * 0.3, 'ball', { sides: 8, colour: pal.glow2, light: 1, glow: pal.glow2, phase })
      on(m, e); leaf(ctx, m, aim(e.p, add(mul(d, 0.7), [0, 0.75, 0])), H * 0.21 * k * g.coverLength, { w: v => 0.52 * (1 - (2 * v - 0.92) ** 2 * 0.98) ** 0.5 * (v > 0.96 ? 0.6 : 1) || 0.02, cup: 0.35, fold: 0, curl: -0.25, veins: 7, vein: 'long', nu: 8, nv: 9, gloss: 0.95, soft: 0.5, lit: 0.18, edge: 0.18, phase: e.phase + j * 0.1, sway: 0.05, colour: (v, x) => pal.leafAt(clamp(0.14 + 0.3 * v + 0.1 * Math.abs(x))) })
    }
    m.markRole(from, 2)
    if (i < 3) { const f2 = m.n, h = H * (i ? 0.42 : 0.58), s = stalk(ctx, m, reach(add(p, [0, 0.02 * H, 0]), [0.05, 1, 0.03], h, 14), { r0: H * 0.014 * k, r1: H * 0.006, flex: [0.32, 0.75], phase, tone: [0.4, 0.75], depth: 1 }), N = Math.round(ctx.count(i ? 12 : 18) * g.tipSize)
      for (let j = 0; j < N; j++) { const u = (j + 0.5) / N, e = s.at(mix(0.48, 1, u)), o = out(e, j * 2.4), R = H * 0.068 * k * mix(1.15, 0.55, u); on(m, e); flower(ctx, m, frame(mad(e.p, o, e.r), add(o, mul(e.y, 0.35 + u)), e.y), R, { spin: 1.57, rings: [{ n: 6, open: 1.0, curl: 0.6, w: v => 0.34 * bell(v, 0.55, 0.4), ruffle: 0.6 }], eye: 0.12, heart: pal.glow2, phase: e.phase + u, stamens: 3, tall: 0.55, edge: 0.3 })
        on(m, e); leaf(ctx, m, aim(mad(e.p, o, e.r * 1.2 + R * 0.02), add(mul(o, 0.6), mul(e.y, 1.1))), R * 0.6, { w: v => 0.24 * bell(v, 0.8, 0.8), curl: 0.6, lit: 1, edge: 0.6, glow: pal.glow2, colour: v => blend(pal.throat, pal.glow2, 0.6), phase: e.phase + u }) } m.markRole(f2, 3) }
  }
}

/** WHIRLWEEDS: hornwort whose whorls are cogs, with the air they make caught in every fork. */
export function buildWhirl(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 2, 8)), a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) {
    const q = i / n, a = a0 + i * 2.39996, d = flat(a), h = H * mix(1, 0.55, q) * rng.range(0.92, 1.05), far = H * 0.24 * mix(0.4, 1.3, g.spread) * Math.sqrt(q), w = rng.range(0, 6), pts = Array.from({ length: 25 }, (_, j) => { const u = j / 24; return [d[0] * (0.03 * H * (i ? 1 : 0) + far * u) + 0.06 * H * Math.sin(u * 3.4 + w) * u, h * u, d[2] * (0.03 * H * (i ? 1 : 0) + far * u) + 0.06 * H * Math.cos(u * 3 + w) * u] }), phase = (i * 0.19) % 1
    const s = stalk(ctx, m, pts, { r0: H * 0.0085, r1: H * 0.004, flex: [0, 0.95], bow: 1.2, phase, sides: 7, tone: [0.1, 0.7], depth: i ? 1 : 0, glow: t => [pal.glow, 0.35 * t] }), from = m.n, W = Math.max(7, Math.round(16 * h / H * ctx.fine * Math.sqrt(g.coverDensity)))
    for (let j = 0; j < W; j++) {
      const u = (j + 0.6) / W, t = 1 - (1 - u) ** 1.35, e = s.at(mix(0.06, 0.99, t)), young = smooth(0.72, 1, t), R = H * 0.135 * g.coverLength * Math.sin(Math.PI * clamp(0.16 + 0.62 * t)) * mix(1, 0.62, young), c = Math.max(6, Math.round(mix(11, 9, young) * ctx.fine)), turn = j * 0.35, up = mix(0.12, 1.15, young)
      for (let b = 0; b < c; b++) { const A = b / c * TAU + turn, o = out(e, A), side = norm(add(mul(e.x, -Math.sin(A)), mul(e.z, Math.cos(A)))), dir = add(o, mul(e.y, up)); on(m, e); m.at(frame(e.p, dir, side), R)
        // One leaf: a stalk that forks twice, thin as wire, toothed on the outside.
        const col = v => m.flex(0.14, v, phase + j * 0.05).skin(0.75, 0.5, 0.1).ink(pal.leafAt(clamp(0.12 + 0.62 * v + 0.2 * young)), 0.65 + 0.35 * v).glow(pal.glow, (0.05 + 0.5 * v ** 5 + 0.25 * young) * ctx.lit), seg = (p0, p1, v0, v1, r) => surface(m, 3, 2, (U, v) => { const T = U * TAU, k = mix(1, 0.55, v), c = [mix(p0[0], p1[0], v), mix(p0[1], p1[1], v), mix(p0[2], p1[2], v)]; return [c[0] + Math.cos(T) * r * k, c[1], c[2] + Math.sin(T) * r * k] }, { loop: true, paint: (U, v) => col(mix(v0, v1, v)) })
        seg([0, 0, 0], [0, 0.36, 0.03], 0, 0.36, 0.024); for (const z of [-1, 1]) { const f = [z * 0.13, 0.66, 0.07]; seg([0, 0.35, 0.03], f, 0.36, 0.68, 0.019); if (ctx.detail > 0.3) for (const y of [-1, 1]) seg([f[0], f[1] - 0.01, f[2]], [f[0] + (z * 0.4 + y) * 0.085, 1 + 0.06 * y * z, 0.16 + 0.03 * y], 0.68, 1, 0.014) }
        // Air caught in the fork.
        if ((b + j) % 3 === 0 && t < 0.86) { on(m, e); m.at(); nub(ctx, m, add(mad(e.p, norm(dir), R * 0.42), mul(e.y, R * 0.05)), UP, R * 0.062 * g.tipSize * (0.7 + 0.6 * ((b * 0.37 + j * 0.61) % 1)), 'ball', { sides: 9, glass: true, colour: blend(pal.rim, pal.glow, 0.3), light: 0.5, soft: 0.85, gloss: 1, phase: phase + j * 0.05, sway: R * 0.14, along: 0.42 }) }
      }
      m.at()
    }
    { const e = s.at(1); on(m, e); nub(ctx, m, e.p, e.y, H * 0.012 * g.tipSize, 'drop', { sides: 9, colour: pal.tip, light: 1, glow: pal.glow2, phase }) }
    m.markRole(from, 2)
  }
}

/** GULPFLOATS: bladderwort whose bladders keep what they swallow, still shining. */
export function buildGulp(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 3, 8)), a0 = rng.range(0, TAU), Y = H * 0.5, hub = [0, Y, 0], root = stalk(ctx, m, Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [H * 0.03 * Math.sin(u * 5), Y * u, H * 0.03 * Math.cos(u * 4) - H * 0.03] }), { r0: H * 0.012, r1: H * 0.012, flex: [0, 0.3], sides: 8, tone: [0.05, 0.4], flare: 0.6 })
  grip(ctx, m, H * 0.014, 5, { long: 7 })
  const c = root.at(1)
  for (let i = 0; i < n; i++) { // arms that lie out on the current, feathered, each hung with bladders like a net with floats
    const a = a0 + i / n * TAU + rng.range(-0.2, 0.2), d = flat(a), side = flat(a + 1.57), L = H * mix(0.42, 0.66, g.spread) * rng.range(0.85, 1.12), w = rng.range(0, 6), up = rng.range(-0.12, 0.28), phase = (0.3 + i * 0.12) % 1, pts = Array.from({ length: 19 }, (_, j) => { const u = j / 18; return add(c.p, add(add(mul(d, L * u), mul(side, L * 0.13 * Math.sin(u * 4 + w))), [0, L * (up * u + 0.09 * Math.sin(u * 5 + w)) , 0])) }), s = stalk(ctx, m, pts, { r0: H * 0.008, r1: H * 0.003, flex: [0.3, 0.85], phase, sides: 6, depth: 1, tone: [0.35, 0.8] }), from = m.n, N = Math.max(6, Math.round(17 * ctx.fine * Math.sqrt(g.coverDensity)))
    for (let j = 0; j < N; j++) { const t = mix(0.08, 1, j / (N - 1)), e = s.at(t), R = H * 0.095 * g.coverLength * Math.sin(Math.PI * clamp(0.2 + 0.7 * t)); for (const z of [-1, 1]) for (const v of [0.45, -0.25]) { const dir = add(add(mul(side, z), mul(d, 0.5)), [0, v, 0]); on(m, e); leaf(ctx, m, aim(e.p, dir), R * rng.range(0.8, 1.15), { w: v => 0.05 + 0.13 * bell(v, 0.5, 0.8) * (0.3 + 0.7 * Math.abs(Math.sin(v * 16))), curl: 0.5 * Math.sign(v), nu: 2, nv: 11, soft: 0.9, lit: 0.45, edge: 0.15, phase: phase + j * 0.06, sway: 0.18, colour: q => pal.leafAt(clamp(0.2 + 0.5 * q + 0.15 * t)) }) } }
    m.markRole(from, 2)
    const f2 = m.n, B = Math.max(2, ctx.count(Math.round(4 * g.tipCount + 2))); for (let j = 0; j < B; j++) { const t = mix(0.16, 0.95, (j + 0.5) / B), e = s.at(t), z = j % 2 ? 1 : -1, r = H * 0.044 * g.tipSize * (0.55 + 0.75 * ((j * 0.618 + i * 0.37) % 1)), o = norm(add(mul(side, z * 0.8), [0, j % 3 ? -0.75 : 0.55, 0])), p = mad(e.p, o, r * 0.75), F = frame(p, o)
      string(ctx, m, e, [e.p, mad(e.p, o, r * 0.4), mad(e.p, o, r * 0.8)], { r: r * 0.07, sway: r * 0.4, colour: pal.stemAt(0.6) })
      // The bladder: a clear bag with a dark hinge, a frilled door and whiskers. Inside it, what it ate, curled up and glowing.
      const pin = () => m.anchor(e.p, o); on(m, e); m.at(); turned(m, p, o, r, [[0.16, 0], [0.62, 0.22], [0.98, 0.8], [1, 1.25], [0.72, 1.8], [0.36, 2.06], [0.3, 2.12]], { glass: true, sides: ctx.sides(18), section: (A, v) => 1 + 0.12 * Math.cos(A) * v, paint: v => { pin(); m.flex(r * 0.4, 0.6 + 0.4 * v, phase).skin(0.985, 0.95, 0.5).ink(blend(pal.disc, pal.rim, 0.15 + 0.4 * v)).glow(pal.glow, (0.01 + 0.25 * v ** 6) * ctx.lit) } })
      const mid = mad(p, o, r * 1.02), prey = Array.from({ length: 9 }, (_, k) => { const T = k / 8 * 4.6, R = r * 0.42 * (1 - k / 13); return add(mid, add(mul(F.x, Math.cos(T) * R), add(mul(F.y, Math.sin(T) * R), mul(F.z, r * 0.2 * (k / 8 - 0.5))))) }); on(m, e); tube(m, prey, { keepRoot: true, sides: 5, radius: t => r * 0.16 * (1 - 0.75 * t), paint: t => { pin(); m.flex(r * 0.4, 0.8, phase).skin(0.8, 0.5).ink(pal.tip).glow(pal.glow2, ctx.lit) } })
      const q = mad(p, o, r * 2.08); for (let k = 0; k < ctx.count(7); k++) { const A = k / 7 * TAU, x = add(mul(F.x, Math.cos(A)), mul(F.z, Math.sin(A))); on(m, e); nub(ctx, m, mad(q, x, r * 0.3), add(mul(o, 0.8), x), r * 0.6, [[0.05, 0], [0.03, 0.6], [0, 1.2]], { sides: 3, colour: pal.threadAt(0.7), light: v => 0.5 * v, phase, sway: r * 0.4, along: 1, anchor: pin }) } }
    m.markRole(f2, 4)
  }
  // Flowers on wires above it all, lipped and spurred, as bright as egg yolk on Earth.
  const nf = Math.max(1, Math.round(2.4 * g.tipSize)); for (let i = 0; i < nf; i++) { const a = a0 + 0.6 + i * 2.2, d = flat(a), s = stalk(ctx, m, reach(c.p, add(UP, mul(d, 0.16 * (i ? 1 : 0.3))), (H - Y) * mix(0.98, 0.7, i / nf), 14, (t, v) => add(v, mul(d, 0.02))), { r0: H * 0.007, r1: H * 0.0035, flex: [0.3, 0.75], phase: 0.3 + i * 0.2, depth: 1, tone: [0.4, 0.7] }), f3 = m.n; for (let j = 0; j < 3; j++) { const e = s.at(1 - j * 0.17), o = flat(a + j * 2.2), R = H * 0.062 * g.tipSize * (1 - 0.15 * j); on(m, e); flower(ctx, m, frame(mad(e.p, o, e.r), add(o, [0, 0.35, 0]), UP), R, { spin: 0, rings: [{ n: 2, open: 0.95, curl: 0.5, w: v => 0.62 * bell(v, 0.5, 0.3), ruffle: 0.7 }, { n: 2, open: 0.6, L: 0.6, curl: -0.2, w: v => 0.45 * bell(v, 0.5, 0.35) }], eye: 0.3, phase: e.phase, edge: 0.4 }); on(m, e); nub(ctx, m, e.p, add(mul(o, 0.4), [0, -1, 0]), R * 0.2, [[0.5, 0], [0.4, 1], [0.18, 2.6], [0, 3.4]], { colour: v => pal.discAt(0.7 - 0.3 * v), light: v => 0.5 * v, phase: e.phase }) } m.markRole(f3, 3) }
}

/** SEAMGRASS: ribbons out of a creeping stem, each closed by a lit seam that opens near the tip to let threads of pollen go. */
export function buildSeam(ctx, m) {
  const { g, rng, height: H, pal } = ctx, runners = Math.round(clamp(g.arms * 0.45, 1, 4)), a0 = rng.range(0, TAU), way = flat(rng.range(0, TAU)), S = H * mix(0.55, 1, g.spread)
  for (let r = 0; r < runners; r++) {
    const a = a0 + r * TAU / runners, w = rng.range(-1.6, 1.6), k = 22, at = u => { const b = a + w * u; return [Math.cos(b) * S * u * 0.95, H * 0.016 + H * 0.008 * Math.sin(u * 14), Math.sin(b) * S * u * 0.95] }, from = m.n, run = stalk(ctx, m, Array.from({ length: k + 1 }, (_, j) => at(j / k)), { r0: H * 0.016, r1: H * 0.007, flex: [0, 0], phase: 0.2, sides: 8, depth: r ? 1 : 0, swell: t => 1 + 0.45 * Math.abs(Math.sin(t * 30)) ** 6, tone: [0.1, 0.3], glow: t => [pal.glow, 0.5 * Math.abs(Math.sin(t * 30)) ** 12] }), n = Math.max(5, Math.round(11 * Math.sqrt(g.coverDensity) * ctx.fine))
    const f2 = m.n
    for (let j = 0; j < n; j++) { const u = (j + 0.3) / n, e = run.at(u), sheaf = 3 + (j % 2), size = Math.sin(Math.PI * clamp(0.3 + 0.62 * u)) ** 0.8
      for (let b = 0; b < sheaf; b++) { const A = rng.range(0, TAU), d = flat(A), L = H * rng.range(0.72, 1.06) * size * (b ? 1 - 0.12 * b : 1), wd = H * 0.019 * g.coverLength * rng.range(0.8, 1.2), ph = (u * 0.8 + r * 0.3) % 1, tw = rng.range(-1.6, 1.6), lean = rng.range(0.1, 0.3), N = ctx.k(20, 7), ripe = (j + b) % 3 === 0
        const line = v => add(e.p, [way[0] * L * 0.34 * v ** 2 + d[0] * L * lean * v + way[2] * 0.05 * L * Math.sin(v * 7 + ph * 20), L * (v - 0.14 * v ** 3), way[2] * L * 0.34 * v ** 2 + d[2] * L * lean * v - way[0] * 0.05 * L * Math.sin(v * 7 + ph * 20)])
        on(m, { flex: 0, phase: ph }); m.at(); surface(m, 4, N, (U, v) => { const x = U * 2 - 1, c = line(v), q = A + tw * v, open = ripe ? smooth(0.6, 0.8, v) * 0.5 : 0, W = wd * (0.55 + 0.45 * smooth(0, 0.2, v)) * (1 - smooth(0.9, 1.01, v) * 0.75), s = x * W * (1 + open), h = Math.abs(x) * W * (0.35 + open * 1.6); return [c[0] + Math.cos(q) * s - Math.sin(q) * h, c[1], c[2] + Math.sin(q) * s + Math.cos(q) * h] }, { thin: true, paint: (U, v) => { const x = Math.abs(U * 2 - 1); m.anchor(e.p, UP).flex(L * 0.3, v, ph + b * 0.05).skin(0.82, 0.6, 0.12).ink(blend(pal.leafAt(clamp(0.06 + 0.55 * v)), pal.rim, 0.35 * smooth(0.7, 1, x) * v), 0.45 + 0.55 * v).glow(ripe ? pal.glow2 : pal.glow, clamp((x < 0.3 ? 0.55 : 0) * (0.35 + 0.65 * Math.abs(Math.sin(v * 24))) + smooth(0.92, 1, v) * 0.4) * ctx.lit) } })
        if (ripe) for (let t = 0; t < Math.max(2, ctx.count(5)); t++) { const v = mix(0.62, 0.95, t / 4), p = line(v), l = H * 0.13 * g.tipSize * rng.range(0.6, 1.1), D = add(add(mul(way, 0.8), mul(flat(A + 1.57 + t), 0.5)), [0, 0.35, 0]), q = reach(p, D, l, 6, (y, z) => add(z, [0, 0.16 * Math.sin(y * 7 + t), 0])); m.bind(0, ph); m.at(); tube(m, q, { keepRoot: true, sides: 3, cap: 'point', radius: y => H * 0.0011, paint: y => m.anchor(e.p, UP).flex(L * 0.3 + l * 0.2 * y, v, ph + b * 0.05).skin(0.7, 0.5).ink(pal.threadAt(y)).glow(pal.glow2, 0.6 * ctx.lit) }); nub(ctx, m, q.at(-1), D, H * 0.0055 * g.tipSize, 'ball', { sides: 6, colour: pal.tip, light: 1, glow: pal.glow2, sway: L * 0.3 + l * 0.2, along: v, phase: ph + b * 0.05, anchor: () => m.anchor(e.p, UP) }) }
      } }
    m.markRole(f2, 2)
  }
}
