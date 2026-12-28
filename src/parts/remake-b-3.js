// Second drawings, 41 to 45 of the review: a tree of horns and bells, lavender in its own mist, bearded wheat, a winged seed, black glass ferns.
import { abs, add, arc, barkOf, bead, blade, blend, chance, clamp, cords, cos, cross, curve, dist, dot, even, exp, facing, fbm3, feeler, frame, frames, FRONT, GOLDEN, hump, hypot, lathe, lerp, mad, max, min, mix, mul, n3, norm, OUTLINES, PI, pod, ramp, rich, ring, ROLE, rotate, round, runners, shade, sin, smooth, still, sub, surface, TAU, toWorld, trunk, tube, tune, UP } from './remake-b-kit.js'

/** Octavewoods: every bough is a horn, ridged like an antelope's and open at its end; bells of falling size swing under them. */
export function resonancetree(ctx, m) {
  const { g, rng, pal, height: H } = ctx, wood = ramp([shade(rich(pal.base, 0.24, 1.3), 0.8), rich(pal.stem, 0.42, 1.3), rich(pal.top, 0.6, 1.25)]), horn = ramp([rich(pal.top, 0.46, 1.25), rich(pal.disc, 0.6, 1.35), rich(pal.rim, 0.82, 1.2)]), glass = ramp([rich(pal.glow2, 0.62, 1.25), rich(pal.rim, 0.8, 1.2)]), bark = barkOf(rng.range(0, 40), { ridges: 6, wind: 1.2, scale: 1.3 / H }), r0 = H * 0.05, o = rng.range(0, 9), lean = g.lean * H * 0.09
  const P = even([[0, 0, 0], [lean * 0.7, H * 0.22, lean * 0.3], [-lean * 0.4, H * 0.44, -lean * 0.3], [lean * 0.4, H * 0.64, 0]], 44), up = t => 0.42 * t ** 1.5
  const T = trunk(ctx, m, P, { r: t => r0 * (mix(1.05, 0.62, t) + 0.8 * exp(-t * 11)), h: bark, depth: 0.24, sides: 30, rows: 74, ink: wood, lit: (h, t) => 0.8 * smooth(0.16, 0.01, h) * (0.3 + t), flex: up, skin: [0.12, 0.4, 0] })
  runners(ctx, m, r0 * 1.5, { n: 7, long: H * 0.17, thick: r0 * 0.5, ink: t => wood(0.45 - 0.35 * t) })
  const bells = []
  /** A horn from p along d, L long: thin at the root, its mouth w wide. Rolls upward. */
  const blow = (p, d, L, w, on, key, rise) => {
    const pts = even([p, add(mad(p, d, L * 0.32), [0, -L * 0.05, 0]), add(mad(p, d, L * 0.72), [0, L * (0.08 + rise * 0.3), 0]), add(mad(p, d, L * 0.95), [0, L * (0.36 + rise * 0.55), 0])], 30), fl = t => on.flex + 0.18 * t ** 1.6, ph = on.phase, th = w * 0.26
    const rad = t => th * (0.8 + 0.5 * t + 0.35 * exp(-t * 14)) + w * 0.74 * smooth(0.72, 1, t) ** 2.1, spin = (a, q, t) => 0.5 + 0.5 * sin(t * 88 + a) * smooth(0.95, 0.7, t)
    const h = trunk(ctx, m, pts, { r: rad, h: spin, depth: 0.1, sides: 26, rows: 74, ink: horn, tint: (c, e, t) => blend(c, wood(0.5), smooth(0.3, 0, t) * 0.8), lit: (e, t) => 0.55 * smooth(0.35, 0, e) * t, flex: fl, phase: ph, cap: 'none', skin: [0.3, 0.75, 0.15] })
    const E = h.at(1, 0), f = frame(E.o, E.y); m.bind(fl(1), ph) // the lip, and light down the throat
    lathe(ctx, m, f, w, [[0.995, -0.02], [1.1, 0.02], [1.08, 0.1], [0.95, 0.06], [0.7, -0.18], [0.42, -0.55], [0.3, -0.95], [0, -1]], { sides: 28, rows: 18, section: a => 1 + 0.035 * sin(a * 5 + key), paint: v => m.skin(0.5, 0.8).ink(blend(horn(1), rich(pal.glow, 0.6, 1.3), smooth(0.2, 0.7, v)), mix(1, 0.55, v)).glow(pal.glow, clamp(0.25 * smooth(0.02, 0.15, v) + 0.75 * smooth(0.35, 0.8, v)) * ctx.lit) })
    // A tuft of leaves where it leaves the tree.
    for (let i = 0; i < 3; i++) { const e = norm(add(add(mul(d, 0.7), [0, 0.7, 0]), mul(cross(d, UP), (i - 1) * 0.9))); blade(ctx, m, facing(mad(p, d, th * 1.4), e, add(UP, mul(d, -0.5))), L * 0.32, L * 0.07, { bend: 1, cup: 0.35, ink: (x, v) => blend(wood(0.6 + 0.4 * v), horn(0.6), v * 0.6), lit: (x, v) => 0.6 * smooth(0.2, 0, abs(x)) * (1 - v), on, phase: chance(key, i), nv: 8 }) }
    return { at: t => { const i = round(clamp(t) * (h.F.length - 1)); return { o: h.F[i], r: rad(t), flex: fl(t) } }, ph }
  }
  const bell = (q, len, R, key) => { // a bell on a cord: waist, rim, clapper
    const ph = chance(key, 5), amt = len * 0.32 + R * 0.12, on = { flex: q.flex, phase: q.phase }, a = [q.o[0], q.o[1] - q.r * 0.8, q.o[2]], b = [a[0], a[1] - len, a[2]], n = 5 + key % 4
    feeler(ctx, m, [a, lerp(a, b, 0.5), b], { r: R * 0.05, tip: 1, sides: 5, ink: t => wood(0.8), lit: t => 0.4, on, amount: amt, phase: ph }); m.bind(on.flex, on.phase)
    lathe(ctx, m, frame(b, [0, -1, 0]), R, [[0, -0.06], [0.3, 0.02], [0.46, 0.2], [0.52, 0.55], [0.6, 0.95], [0.78, 1.28], [1.02, 1.5], [1.04, 1.56], [0.96, 1.54], [0.72, 1.24], [0.54, 0.9], [0.44, 0.4], [0, 0.22]], { sides: 26, rows: 26, section: (t, v) => 1 + 0.04 * sin(t * n) * smooth(0.1, 0.5, v), lift: (t, v) => 0.05 * sin(t * n) * smooth(0.35, 0.55, v) * smooth(0.75, 0.55, v), paint: (v, t) => { const inn = smooth(0.56, 0.62, v), band = hump(v, 0.2, 0.02) + hump(v, 0.42, 0.025); m.skin(0.65, 0.95, 0.2).flex(amt / R, 1, ph).ink(inn > 0.5 ? rich(pal.glow, 0.66, 1.3) : blend(glass(0.15 + 1.5 * v), wood(0.3), band * 0.7), 0.7 + 0.3 * v).glow(inn > 0.5 ? pal.glow : pal.glow2, clamp(inn * 0.8 + 0.35 * hump(v, 0.55, 0.06)) * ctx.lit) } })
    feeler(ctx, m, [mad(b, UP, -R * 0.2), mad(b, UP, -R * 1.62)], { r: R * 0.035, tip: 1, ink: () => glass(1), on, amount: amt * 1.15, from: 0.93, phase: ph }); m.bind(on.flex, on.phase); pod(ctx, m, mad(b, UP, -R * 1.75), UP, R * 0.13, R * 0.2, { ribs: 0, sides: 10, rows: 7, ink: () => rich(pal.glow2, 0.82), lit: 1, glow: pal.glow2, flex: amt * 1.15, phase: ph, skin: [0.7, 0.9, 0] })
  }
  // Tiers step up the trunk in whole numbers, 3 horns then 4 then 5, each tier shorter than the one below.
  let key = 0; const tiers = round(g.tiers); for (let k = 0; k < tiers; k++) {
    const n = 3 + k, t = mix(0.42, 0.93, k / (tiers - 1)), L = H * mix(0.36, 0.2, k / (tiers - 1)) * mix(0.9, 1.15, g.spread), a0 = o + k * 1.1; for (let i = 0; i < n; i++) { const a = a0 + (i + rng.range(-0.15, 0.15)) / n * TAU, d = norm([cos(a), mix(0.05, 0.5, k / tiers), sin(a)]), q = T.at(t + rng.range(-0.05, 0.05), 0), h = blow(q.o, d, L * rng.range(0.85, 1.12), L * rng.range(0.15, 0.2), { flex: q.flex, phase: 0.3 }, key, 0.2 + 0.7 * k / tiers); key++
      const M = max(1, round((3 - k) * g.bells)); for (let j = 0; j < M; j++) { const u = mix(0.4, 0.8, M > 1 ? j / (M - 1) : 0.5), s = h.at(u), R = L * mix(0.16, 0.075, chance(key, j + 3)), len = min(s.o[1] - H * 0.12 - R * 2, L * mix(0.12, 0.42, chance(key, j))); if (len > 0.01 * H) bell({ ...s, phase: h.ph }, len, R, key * 5 + j) } }
  }
  const E = T.at(1, 0); blow(mad(E.o, UP, -r0 * 0.4), norm([0.35 * cos(FRONT), 1, 0.35 * sin(FRONT)]), H * 0.3, H * 0.062, { flex: 0.42, phase: 0.3 }, 77, 0.2)
}

/** Spiremists: hooded florets in whorls up every spike, each hood with light in its throat, and fine hairs that hold a haze about them. */
export function herblavender(ctx, m) {
  const { g, rng, pal, height: H } = ctx, n = round(g.arms), leaf = ramp([shade(rich(pal.base, 0.3, 1.1), 0.9), rich(pal.stem, 0.44, 1.15), rich(pal.top, 0.62, 1.1)]), hood = ramp([rich(pal.stem, 0.34, 1.5), rich(blend(pal.disc, pal.glow2, 0.3), 0.5, 1.6), rich(pal.disc, 0.68, 1.5), rich(pal.rim, 0.82, 1.35)]), low = ctx.detail < 0.45, way = rng.range(0, TAU), wind = [cos(way), 0, sin(way)]
  runners(ctx, m, H * 0.035, { n: 6, long: H * 0.12, thick: H * 0.016, ink: t => leaf(0.4 - 0.3 * t) })
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, q = Math.sqrt((i + 0.3) / n), L = H * mix(1.0, 0.66, q ** 1.4) * rng.range(0.92, 1.05), d = norm(add([cos(a) * q * mix(0.4, 0.75, g.spread), 1, sin(a) * q * mix(0.4, 0.75, g.spread)], mul(wind, 0.1))), P = arc(mul([cos(a), 0, sin(a)], H * 0.05 * q), d, L, { fall: 0.32 * q, n: 26 }), F = frames(P), amt = L * 0.17, ph = 0.3 + 0.12 * (P.at(-1)[0] * wind[0] + P.at(-1)[2] * wind[2]) / H // one wind, a little later the further it has to go
    feeler(ctx, m, P, { r: H * 0.0062, tip: 0.5, sides: 6, ink: t => leaf(0.35 + 0.5 * t), amount: amt, phase: ph })
    const W = round(g.whorls), rows = low ? max(4, W - 3) : W, at = t => F[round(clamp(t) * (F.length - 1))]
    for (let k = 0; k < rows; k++) {
      const u = k / (rows - 1), t = mix(0.5, 0.965, u ** 0.86) - (k ? 0 : 0.05), f = at(t), size = H * 0.042 * mix(1, 0.45, u ** 1.3) * (k ? 1 : 0.8), num = low ? 4 : max(4, round(mix(7, 5, u))), open = 1 - smooth(0.55, 1, u)
      ring(f, num, H * 0.004, mix(1.25, 0.5, u), (G, j) => { const s = size * mix(0.85, 1.15, chance(i * 7 + k, j)), c = mad(G.o, G.y, s * 0.55), z = G.z
        pod(ctx, m, c, G.y, s * 0.25, s * 0.55, { ribs: 0, sides: 5, rows: low ? 3 : 4, tail: 0.2, nose: 0.5, ink: (e, v) => hood(0.1 + 0.4 * v + 0.12 * e), lit: 0.25, flex: amt, along: t, phase: ph, skin: [0.6, 0.35, 0] })
        if (!open || low && j % 2) return
        // Two lips: the hood bends over the throat, the apron hangs under it.
        const tip = mad(c, G.y, s * 0.42); for (const [w, b, l, up] of [[0.34, -1.5, 0.95, 0.5], [0.3, 1.3, 0.75, -0.35]]) blade(ctx, m, facing(tip, norm(add(G.y, mul(z, up))), mul(z, 1)), s * l * mix(0.5, 1, open), s * w, { shape: OUTLINES.tongue, bend: b, cup: up > 0 ? -0.5 : 0.3, nu: 2, nv: low ? 3 : 4, ink: (x, v) => hood(0.55 + 0.42 * v), lit: (x, v) => 0.3 * smooth(0.6, 1, v), amount: amt, along0: t, along1: t, phase: ph })
        if (!low && j % 2) bead(ctx, m, tip, G.y, s * 0.15, { sides: 4, prof: [[0, 0], [1, 0.8], [0, 1.8]], ink: () => rich(pal.glow2, 0.84), lit: 1, glow: pal.glow2, flex: amt, along: t, phase: ph })
      }, { turn: k * 0.6 + i })
      // The mist: hairs so fine that only their lit ends are seen.
      const mist = round(ctx.count(5) * g.mist * 1.6); for (let j = 0; j < mist; j++) { const b = j * GOLDEN + k + i, e = norm(add(add(mul(f.x, cos(b)), mul(f.z, sin(b))), mul(f.y, 0.3 * sin(j * 5)))), l = size * mix(1.5, 2.4, chance(j, k + i * 9)); feeler(ctx, m, [f.o, mad(f.o, e, l * 0.6), add(mad(f.o, e, l), [0, l * 0.12, 0])], { r: H * 0.0009, tip: 1, club: 3, sides: 3, ink: t => rich(pal.glow, 0.84), lit: t => 0.4 + 0.6 * smooth(0.6, 1, t), amount: amt * 1.12, from: t * 0.9, phase: ph }) }
    }
    const f = F.at(-1); pod(ctx, m, mad(f.o, f.y, H * 0.012), f.y, H * 0.009, H * 0.02, { ribs: 5, sides: 8, rows: 5, ink: () => hood(0.75), lit: 0.6, flex: amt, phase: ph })
    for (let k = 0; k < 7; k++) { const t = 0.05 + 0.055 * k, s = at(t), b = k * PI / 2 * (k % 2 ? 1 : -1) + i, e = norm(add(add(mul(s.x, cos(b)), mul(s.z, sin(b))), mul(s.y, 0.75))), l = H * mix(0.17, 0.08, k / 7); blade(ctx, m, facing(s.o, e, add(UP, mul(e, -0.4))), l, l * 0.075, { shape: OUTLINES.strap, bend: 0.7, cup: -0.5, nu: 2, nv: 6, ink: (x, v) => leaf(0.45 + 0.45 * v), amount: amt, along0: t, along1: min(1, t + 0.2), phase: ph }) }
  }
}

/** Beardgolds: ears of overlapping grain, heavy enough to bow their stalks, every grain with a long beard of light. */
export function cropwheat(ctx, m) {
  const { g, rng, pal, height: H } = ctx, n = round(g.arms), straw = ramp([rich(pal.stem, 0.42, 1.2), rich(pal.top, 0.58, 1.3), rich(pal.disc, 0.74, 1.2)]), gold = ramp([rich(pal.glow, 0.42, 1.25), rich(blend(pal.disc, pal.glow, 0.55), 0.6, 1.5), rich(blend(pal.rim, pal.glow, 0.35), 0.76, 1.4)]), low = ctx.detail < 0.45, way = FRONT + PI / 2 + rng.range(-0.5, 0.5), wind = [cos(way), 0, sin(way)]
  runners(ctx, m, H * 0.03, { n: 7, long: H * 0.1, thick: H * 0.01, ink: t => straw(0.2) })
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN, q = Math.sqrt((i + 0.3) / n), L = H * mix(1.12, 0.78, q ** 1.5) * rng.range(0.94, 1.06), d = norm(add([cos(a) * q * mix(0.18, 0.36, g.spread), 1, sin(a) * q * mix(0.18, 0.36, g.spread)], mul(wind, 0.12))), ph = 0.3 + 0.15 * chance(i, 2), amt = L * 0.16, share = 0.36
    const P = arc(mul([cos(a), 0, sin(a)], H * 0.045 * q), d, L * 1.12, { fall: mix(0.7, 1.9, g.nod) * mix(0.8, 1.2, chance(i, 1)), n: 34 }), F = frames(P), N = F.length - 1, at = t => { const x = clamp(t) * N, k = min(N - 1, Math.floor(x)); return { o: lerp(F[k].o, F[k + 1].o, x - k), x: F[k].x, y: F[k].y, z: F[k].z } }
    const nodes = [0.16, 0.34, 0.52]; m.at().skin(0.35, 0.6)
    tube(m, F, { keepRoot: true, sides: ctx.sides(8), square: 0, facets: 0, radius: t => H * 0.0068 * mix(1.15, 0.6, t) * (1 + 0.6 * nodes.reduce((s, k) => s + hump(t, k, 0.008), 0)), paint: t => { const k = nodes.reduce((s, q2) => s + hump(t, q2, 0.014), 0); m.root(P[0], F[0].y, true).bind(0, 0.3).flex(amt, t, ph).ink(blend(straw(0.2 + 0.7 * t), rich(pal.base, 0.3), k * 0.7), 0.6 + 0.4 * t).glow(pal.glow, clamp(k * 0.6) * ctx.lit) } })
    // The ear: four files of grain, each lying over the foot of the next, and a beard on every one.
    const rows = low ? 9 : 15, ear = L * share, grain = ear * 0.125; for (let k = 0; k < rows; k++) { const u = k / (rows - 1), t = 1 - share * (1 - u * 0.95), f = at(t), s = grain * (0.62 + 0.5 * sin(PI * mix(0.18, 0.9, u))); for (let j = 0; j < 4; j++) {
      if (low && j % 2 !== k % 2) continue
      const b = j * PI / 2 + (k % 2) * 0.55 + 0.2, e = add(mul(f.x, cos(b)), mul(f.z, sin(b))), y = norm(add(mul(f.y, 1), mul(e, 0.42))), c = add(mad(f.o, e, s * 0.42), mul(y, s * 0.55))
      pod(ctx, m, c, y, s * 0.44, s * 0.98, { ribs: 0, sides: low ? 5 : 8, rows: low ? 4 : 6, nose: 0.02, tail: 0.25, fat: 0.42, ink: (v2, v) => gold(0.15 + 0.6 * v + 0.2 * v2), lit: 0.3, flex: amt, along: t, phase: ph, skin: [0.5, 0.6, 0] })
      const l = ear * 0.78 * g.beard * mix(0.7, 1.05, u) * mix(0.9, 1.1, chance(k, j)), z = mad(c, y, s * 0.85), w = norm(add(y, mul(e, 0.22))); feeler(ctx, m, [z, add(mad(z, w, l * 0.5), mul(e, l * 0.02)), add(mad(z, w, l), mul(e, l * 0.12))], { r: s * 0.05, tip: 0.35, sides: 3, ink: v => gold(0.6 + 0.4 * v), lit: v => 0.12 + 0.7 * smooth(0.45, 1, v), amount: amt * 1.2, from: t * 0.85, phase: ph, skin: [0.8, 0.5, 0] })
    } }
    // Flag leaves, long and slack, broken over at the middle.
    for (let k = 0; k < 3; k++) { const t = nodes[k], f = at(t), b = a + k * PI + rng.range(-0.4, 0.4), e = norm(add([cos(b), 0, sin(b)], mul(f.y, 1.3))), l = H * mix(0.36, 0.26, k / 3) * rng.range(0.85, 1.1); blade(ctx, m, facing(f.o, e, add(UP, mul([cos(b), 0, sin(b)], -0.8))), l, l * 0.045, { shape: OUTLINES.grass, bend: rng.range(1.2, 2.1), twist: rng.range(-1, 1), cup: 0.6, nu: 4, nv: 13, relief: (x) => cos(x * 9) * 0.5, deep: 0.1, ink: (x, v) => straw(0.15 + 0.65 * v), lit: (x, v) => 0.25 * smooth(0.2, 0, abs(x)), amount: amt * 0.8, along0: t * 0.9, along1: min(1, t + 0.5), phase: ph + 0.05 }) }
  }
}

/** Helixrotors: a seed pod with two rings of ribbed wings, leaned like a maple key's, that falls, bites the air and climbs again. */
export function gyrotower(ctx, m) {
  const { g, rng, pal, height: H } = ctx, c = [0, H * 0.5, 0], n = round(g.blades), W = H * mix(0.6, 0.72, g.spread), husk = ramp([shade(rich(pal.base, 0.26, 1.3), 0.85), rich(pal.stem, 0.44, 1.3), rich(pal.top, 0.62, 1.25)]), wing = ramp([rich(pal.top, 0.52, 1.35), rich(pal.disc, 0.66, 1.4), rich(blend(pal.disc, pal.glow2, 0.45), 0.74, 1.4), rich(pal.rim, 0.86, 1.2)]), bone = rich(pal.stem, 0.36, 1.35)
  ctx.body = { c, r: W }; m.head(false)
  // The pod: a cone of scales wound in two spirals, light in every gap, a lit seam round its waist.
  const rp = H * 0.105, lp = H * 0.2, prof = v => rp * sin(PI * clamp(0.04 + v * 0.93)) ** 0.7; pod(ctx, m, c, UP, rp * 0.86, lp * 0.97, { ribs: 8, deep: 0.2, sides: 24, rows: 16, ink: () => rich(pal.glow, 0.6, 1.4), lit: 1, on: still })
  const SC = ctx.detail < 0.45 ? 40 : 96; for (let k = 0; k < SC; k++) { const v = (k + 0.5) / SC, a = k * GOLDEN, o = [cos(a), 0, sin(a)], y = (v * 2 - 1) * lp, r = prof(v), l = rp * mix(0.62, 0.4, abs(v * 2 - 1)) * (ctx.detail < 0.45 ? 1.4 : 1), d = norm(add(mul(o, 0.5), [0, 1, 0])); blade(ctx, m, facing(add(add(c, mul(o, r * 0.84)), [0, y - l * 0.4, 0]), d, o), l, l * 0.42, { shape: OUTLINES.spade, bend: -0.5, cup: -0.55, nu: 4, nv: 5, ink: (x, u) => husk(0.12 + 0.75 * u + 0.15 * v), lit: (x, u) => 0.3 * smooth(0.8, 1, u), on: still, flex: 0.03, phase: v }) }
  const wingOf = (y, a, L, w, pitch, s, key, lift = 0.6) => {
    const e = norm([cos(a), lift, sin(a)]), q = [-sin(a) * s, 0, cos(a) * s], o = add(mad(c, e, rp * 0.75), [0, y, 0]), fall = norm(add(mul(q, cos(pitch)), mul(norm([cos(a) * lift, -1, sin(a) * lift]), sin(pitch)))), nn = norm(cross(e, fall)), ph = key * 0.13, amt = L * 0.07, U = ctx.k(16, 7), V = ctx.k(34, 12)
    // u runs from the stiff leading edge to the thin trailing one; v from the seed to the tip. The blade sweeps back and droops a little.
    const half = v => w * (0.16 + 0.84 * smooth(0.1, 0.62, v)) * Math.sqrt(max(0, 1 - max(0, (v - 0.62) / 0.38) ** 2.6)), at = (u, v) => { const h = half(v), x = u * h * 1.6 - h * 0.35 + L * 0.12 * v * v, z = 0.1 * L * v * (1 - v) * 1.5 + 0.16 * h * sin(PI * u) + h * 0.07 * sin(u * 26 - v * 16) * smooth(0.04, 0.2, u) * smooth(0.98, 0.7, u) + h * 0.12 * sin(v * 21) * u * u; return add(add(mad(o, e, L * v), mul(fall, x)), mul(nn, z)) }
    const under = nn[1] < 0 ? -1 : 1; m.at().bind(0, 0.3).root(o, e, true).skin(0.8, 0.55, 0.15)
    surface(m, U, V, (u, v) => { const p = at(u, v); return under < 0 ? p : p }, { thin: true, paint: (u, v) => { const rib = smooth(0.35, 0.95, sin(u * 26 - v * 16)) * smooth(0.04, 0.12, u), eye = smooth(0.62, 1, v) * smooth(0.5, 0.95, u) * 0.6, ringE = 0.8 * hump(v, 0.66 + 0.06 * sin(u * 9), 0.05); m.flex(amt, v, ph).ink(blend(blend(wing(0.1 + 0.55 * v + 0.35 * u), husk(0.35), rib * 0.55 * (1 - 0.5 * v) + ringE * 0.8), rich(pal.glow2, 0.8, 1.2), eye), 0.75 + 0.25 * v).glow(eye > 0.3 ? pal.glow2 : pal.glow, clamp(rib * 0.4 * (1 - v * 0.6) + eye * 0.7 + 0.35 * smooth(0.9, 1, u)) * ctx.lit) } })
    const lead = Array.from({ length: V + 1 }, (_, i) => at(0, min(0.985, i / V))); feeler(ctx, m, lead, { r: L * 0.017, tip: 0.25, sides: 7, ink: t => blend(bone, wing(0.8), t), lit: t => 0.3 * smooth(0.5, 1, t), amount: amt, phase: ph, root: o, skin: [0.3, 0.7, 0] })
    pod(ctx, m, add(mad(o, e, L * 0.07), mul(fall, w * 0.12)), e, w * 0.27, L * 0.115, { ribs: 5, sides: 20, rows: 12, warts: 0.05, ink: v => husk(0.3 + 0.6 * v), lit: 0.75, on: still, flex: amt, along: 0.06, phase: ph })
  }
  for (let i = 0; i < n; i++) wingOf(lp * 0.36, i / n * TAU + 0.2, W * rng.range(0.94, 1.04), W * 0.235, g.pitch + 0.35, 1, i, 0.72)
  for (let i = 0; i < n - 1; i++) wingOf(-lp * 0.3, (i + 0.5) / (n - 1) * TAU + 0.5, W * 0.7 * rng.range(0.94, 1.06), W * 0.18, g.pitch + 0.35, -1, i + 9, 0.12)
  // Bristles above, and the root it will put down one day, trailing under it with its hairs.
  const M = ctx.count(16) + 5; ring(frame(add(c, [0, lp * 0.88, 0]), UP), M, rp * 0.1, 0.5, (F, i) => feeler(ctx, m, arc(F.o, F.y, H * 0.13 * mix(0.8, 1.2, chance(i, 3)), { fall: 0.8, n: 8 }), { r: H * 0.0022, tip: 0.6, club: 2.4, ink: t => wing(0.4 + 0.6 * t), lit: t => smooth(0.7, 1, t), phase: chance(i, 1) }))
  for (let i = 0; i < 6; i++) { const a = i * GOLDEN, L = H * mix(0.36, 0.2, i / 6), d = norm([cos(a) * 0.3, -1, sin(a) * 0.3]), P = arc(add(c, [0, -lp * 0.86, 0]), d, L, { fall: 0.4, wob: 1.2, seed: i, n: 14 }).map(p => [p[0], max(p[1], H * 0.012), p[2]]); feeler(ctx, m, P, { r: H * 0.0075, tip: 0.2, ink: t => husk(0.35 + 0.6 * t), lit: t => 0.7 * smooth(0.6, 1, t), amount: L * 0.22, phase: i * 0.17 }); for (let k = 2; k < 12 && ctx.detail > 0.3; k += 2) feeler(ctx, m, arc(P[k], norm([sin(k * 3 + i), -0.6, cos(k * 5 + i)]), L * 0.2, { fall: 0.4, n: 5 }).map(p => [p[0], max(p[1], H * 0.008), p[2]]), { r: H * 0.002, tip: 0.4, sides: 4, ink: () => husk(0.9), lit: t => t * 0.5, amount: L * 0.24, from: k / 14, phase: i * 0.17 }) }
}

/** Obsidianveils: ferns of black glass, every leaflet a flake of its own that drifts off its spine and is drawn back by a thread. */
export function shatterfern(ctx, m) {
  const { g, rng, pal, height: H } = ctx, n = round(g.arms), c = [0, H * 0.5, 0], R = H * 0.6, ink = shade(rich(pal.base, 0.17, 1.5), 0.5), smoke = rich(pal.stem, 0.34, 1.3), edge = rich(pal.glow, 0.66, 1.35), hot = rich(pal.glow2, 0.84, 1.2)
  ctx.body = { c, r: R }; m.head(false)
  /** A flake: flat faces from a ridge to a chipped outline, dark glass that burns thin at its edges. */
  const flake = (F, L, W, key, amt, ph, along) => {
    const k = 8, out = [], T = W * 0.34; for (let i = 0; i < k; i++) { const u = i / k, a = u * TAU - PI / 2, y = 0.5 + 0.5 * sin(a), w = sin(PI * clamp(0.1 + 0.85 * y ** 0.85)) ** 0.8 * (0.75 + 0.5 * chance(key, i)); out.push([cos(a) * W * w, (y + (chance(key, i + 9) - 0.5) * 0.09) * L, T * 0.1 * (chance(key, i + 20) - 0.5)]) }
    const ridge = [[W * 0.08, L * 0.2, 0], [-W * 0.12, L * 0.62, 0]]; m.at(F).root([0, 0, 0], UP, true).bind(0, 0.3)
    const inn = out.map(p => [p[0] * 0.8, L * 0.5 + (p[1] - L * 0.5) * 0.86, 0])
    for (const s of [1, -1]) { const top = ridge.map(p => [p[0], p[1], s * T]), face = (P, B) => { const e1 = sub(P[1], P[0]), e2 = sub(P[2], P[0]); let nn = norm(cross(e1, e2)); const turn = nn[2] * s < 0; if (turn) nn = mul(nn, -1); const b = m.n; P.forEach((p, i) => { const up = clamp(0.5 + 0.5 * dot(nn, [0.4, 0.6, 0.7])); m.skin(0.12, 1, 0.22).flex(amt, along, ph).ink(blend(blend(ink, smoke, up * up * 0.9), edge, B[i] * 0.75), 1).glow(B[i] && chance(key, round(p[1] * 99)) > 0.6 ? hot : edge, B[i] * 0.8 * ctx.lit); m.v(...p, ...nn) }); for (let i = 1; i + 1 < P.length; i++) turn ? m.tri(b, b + i + 1, b + i) : m.tri(b, b + i, b + i + 1) }
      const lift = p => [p[0], p[1], s * T * 0.3]; for (let i = 0; i < k; i++) { const a = out[i], b = out[(i + 1) % k], a2 = lift(inn[i]), b2 = lift(inn[(i + 1) % k]), near = p => p[1] < L * 0.45 ? top[0] : top[1], A = near(a), B = near(b); face([a, b, b2, a2], [1, 1, 0, 0]); face([a2, b2, A], [0, 0, 0]); if (A !== B) face([b2, B, A], [0, 0, 0]) } }
    m.at()
  }
  // The heart: a pod cracked in five, and round it a ring of flakes that have not let go.
  const r0 = H * 0.085; pod(ctx, m, c, UP, r0, r0 * 1.3, { ribs: 5, deep: 0.45, sides: 25, rows: 16, twist: 0.9, ink: e => blend(edge, ink, e * 0.95), lit: 1, on: still, skin: [0.3, 1, 0.3] })
  for (const s of [1, -1]) ring({ ...frame(add(c, [0, s * r0 * 0.7, 0]), [0, s, 0]) }, 6, r0 * 0.42, 0.55, (F, i) => flake(F, r0 * 1.9, r0 * 0.42, i + (s > 0 ? 0 : 50), r0 * 0.1, chance(i, 4), 0.5))
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.15, 0.15), el = [0.15, 0.95, -0.35][i % 3] + rng.range(-0.12, 0.12), d = norm([cos(a) * cos(el), sin(el), sin(a) * cos(el)]), L = R * rng.range(0.92, 1.15), side = norm(cross(d, UP)), nn = norm(cross(side, d))
    // Its spine: a thread of light, curled at the end like any young fern.
    const P = arc(mad(c, d, r0 * 0.8), norm(add(d, mul(nn, 0.45))), L, { fall: mix(0.9, 1.5, g.curl) * 0.9, n: 40, curl: -mix(0.7, 1.5, g.curl) }), F = frames(P), N = F.length - 1, ph = i / n, amt = L * 0.09
    m.at().skin(0.3, 1, 0.4); tube(m, F, { keepRoot: true, sides: ctx.sides(6), square: 0, facets: 0, cap: 'point', radius: t => H * 0.0095 * (1 - 0.8 * t), paint: t => m.root(P[0], F[0].y, true).bind(0, 0.3).flex(amt, t, ph).ink(blend(ink, edge, 0.35 + 0.5 * t)).glow(pal.glow, (0.45 + 0.5 * t) * ctx.lit) })
    const K = max(6, round((ctx.detail < 0.45 ? 9 : 17))); for (let k = 0; k < K; k++) { const t = mix(0.1, 0.96, k / (K - 1)), f = F[round(t * N)], w = L * 0.36 * sin(PI * clamp(0.12 + t * 0.86)) ** 0.8; for (const s of [1, -1]) {
      const id = i * 100 + k * 2 + (s > 0), q = norm(add(mul(side, s), mul(f.y, 0.5 + 0.35 * t))), gap = w * 0.17 * g.burst * mix(0.4, 1.5, chance(id, 3)), up = norm(cross(side, f.y)), dd = norm(add(q, mul(up, 0.35 * (chance(id, 5) - 0.35)))), o = mad(f.o, dd, gap + H * 0.004), l = w * mix(0.8, 1.1, chance(id, 6)), own = amt * 1 + w * 0.05
      feeler(ctx, m, [f.o, mad(o, dd, l * 0.12)], { r: H * 0.0022, tip: 0.8, sides: 3, cap: 'none', ink: () => edge, lit: () => 0.9, amount: amt, from: t, to: t, phase: ph }); flake(facing(o, dd, add(up, mul(dd, 0.6 * (chance(id, 8) - 0.5)))), l, l * 0.24, id, own, ph + 0.03 * chance(id, 9), t)
    } }
  }
}
