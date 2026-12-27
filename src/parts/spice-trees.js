// Spice trees: cinnamon that peels into burning quills, cloves lit like torches, nutmeg reaching out of its husk, anise that turns,
// lipstick pods, sumac torches. Shapes come from src/parts/spice-kit.js.
import { abs, add, aim, bell, bloom, blend, clamp, cord, cos, cross, curve, exp, fbm, flat, foliage, frame, fruit, furrows, GOLDEN, grip, lathe, leaf, len, mad, max, min, mix, mul, noise, norm, nub, on, out, PI, pinnate, reach, rings, rotate, round, sheet, sin, smooth, splay, stem, sub, TAU, tints, UP, W, wisp, BRISTLE } from './spice-kit.js'

/** Boughs that leave a trunk: n spots between from and to, each a stem that rises. Returns the stems. */
export function boughs(ctx, m, trunk, n, { from = 0.5, to = 0.96, long = 0.4, open = 0.9, rise = 0.5, r = 0.45, tip = 0.14, wander = 0.35, turn = 0, ink, relief, deep, sides = 9, steps = 12, sway = 0.35, light, glow, skin } = {}) {
  const { rng, height: H } = ctx, list = []
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 1, s = trunk.at(mix(from, to, u)), a = turn + i * GOLDEN + rng.range(-0.25, 0.25), d = norm(add(mul(out(s, a), sin(open)), mul(s.y, cos(open)))), L = H * long * mix(1.1, 0.75, u) * rng.range(0.85, 1.12), w = rng.range(0, 6), ax = norm(cross(d, UP))
    const pts = reach(s.p, d, L, steps, (t, v) => { v = norm(add(v, [0, rise * 0.28, 0])); return rotate(v, ax, wander * 0.4 * sin(t * 5 + w)).map((q, k) => q + (k === 1 ? 0 : wander * 0.16 * sin(t * 6 + w + k))) })
    list.push(Object.assign(stem(ctx, m, pts, { r0: s.r * r, r1: s.r * tip, taper: 0.8, flex: [s.flex, min(1, s.flex + sway)], phase: s.phase + rng.range(-0.04, 0.04), sides, depth: 1, ink, relief, deep, light, glow, skin }), { angle: a }))
  }
  return list
}

/** 1. Quillbark: cinnamon. Strips of its own bark stand off the trunk, roll up from both edges and burn inside. */
export function quillbark(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#1c0d08', '#4c2a1a', '#8d6248', '#cba585'], inner: ['stem', '#5a1606', '#a8390f', '#dc6c22', '#ffb866'], leaf: ['top', '#0c2413', '#1f5a2b', '#5c9a3c', '#b9d774'], young: ['disc', '#6b0f1c', '#c62f2c', '#ff8a5a', '#ffd0a0'], hot: ['glow', '#ff7a1c', '#ffc04a'] })
  const lean = rng.range(0, TAU), r = H * g.girth, o = rng.range(0, 40), tall = H * 0.7
  const pts = reach([0, 0, 0], norm([cos(lean) * 0.18 * g.lean, 1, sin(lean) * 0.18 * g.lean]), tall, 34, (t, d) => add(d, [0.05 * sin(t * 6 + o), 0.02, 0.05 * cos(t * 5 + o)])), bark = furrows(o, 9, 0.05, 0.7)
  grip(ctx, m, r * 1.15, 6, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)), long: 3.6 })
  const T = stem(ctx, m, pts, { r0: r * 1.1, r1: r * 0.42, sides: 40, relief: bark, deep: 0.22, flare: 0.55, flex: [0, 0.3], phase: 0.3, ink: (t, h) => blend(C.inner(0.25 + 0.5 * h), C.bark(0.1 + 0.85 * h), smooth(0.25, 0.7, h)), light: (t, h) => 0.35 * smooth(0.3, 0.02, h) * g.kiln, glow: C.hot(0.2), skin: [0.15, 0.25] })
  // Quills: a strip whose two edges roll out to meet the eye. The turn grows with the way along the strip, so it opens like a flag.
  const n = max(5, round(g.arms)), a0 = rng.range(0, TAU), half = ctx.k(24, 9), rows = ctx.k(9, 5)
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, s = T.at(mix(0.1, 0.94, u)), a = a0 + i * GOLDEN, d = out(s, a), size = mix(1.1, 0.72, u) * rng.range(0.82, 1.15), L = H * 0.25 * size * g.coverLength, wide = H * 0.19 * size, roll = mix(7, 10.5, g.curl) * rng.range(0.9, 1.1), tilt = mix(0.35, 0.85, g.spread) * rng.range(0.8, 1.2), f = { ...aim(mad(s.p, d, s.r * 0.72), norm(add(mul(s.y, cos(tilt)), mul(d, sin(tilt)))), d) }
    const row = Array.from({ length: rows + 1 }, (_, j) => { // one cross-section: walk out from the middle, turning faster and faster
      const v = j / rows, K = roll * smooth(-0.1, 0.45, v), P = [[0, 0]]; let x = 0, z = 0; const S = 96
      for (let k = 1; k <= S; k++) { const q = (k - 0.5) / S, th = K * q ** 1.9; x += cos(th) * wide / S; z += sin(th) * wide / S; if (k % (S / 24) === 0) P.push([x, z]) } return P
    })
    const seat = (q, j) => { const w = abs(q) * 24, k = min(23, Math.floor(w)), A = row[j][k], B = row[j][k + 1], e = w - k; return [mix(A[0], B[0], e) * Math.sign(q || 1), mix(A[1], B[1], e)] }
    on(m, s); m.at(f, 1)
    fruit(m, () => sheet(m, half * 2, rows, (p, v) => { const q = p * 2 - 1, j = round(v * rows), [x, z] = seat(q, j), rag = v === 1 ? 0.035 * L * sin(q * 9 + i) * sin(q * 23 + i * 2) : 0; return [x * smooth(-0.25, 0.35, v), v * L + rag, z + L * 0.16 * v * v * (1 + g.spread)] }, H * 0.0055, {
      paint: (p, v, side) => { const q = abs(p * 2 - 1), grain = 0.5 + 0.5 * noise(p * 22 + i, v * 3, i), hot = smooth(0.5, 0.95, q) * smooth(0.05, 0.6, v)
        m.flex(H * 0.03, v, s.phase).skin(side > 0 ? 0.45 : 0.15, side > 0 ? 0.5 : 0.2).ink(side > 0 ? C.inner(0.12 + 0.45 * v + 0.3 * grain * q) : side < 0 ? C.bark(0.15 + 0.5 * grain + 0.25 * v) : C.inner(0.95), mix(0.45, 1, smooth(0, 0.3, v))).glow(C.hot(v * 0.8), (hot * (side < 0 ? 1.3 : 0.3) + (side === 0 ? 0.7 * smooth(0.6, 1, v) * (0.3 + q) : 0)) * g.kiln * ctx.lit) } }))
    if (i % 3 === 1) { on(m, s); wisp(ctx, m, add(mad(f.o, f.y, L * 0.95), mul(f.z, L * 0.145 * (1 + g.spread))), H * 0.17, { tint: C.hot(0.7), seed: i, phase: s.phase, lean: mul(d, 0.4), pin: () => m.anchor(f.o, f.y) }) }
  }
  // The crown: a leaf of three long veins, in pairs, the newest still red.
  const B = boughs(ctx, m, T, max(5, round(6 * g.coverDensity)), { from: 0.72, to: 1, long: 0.27, open: 0.95, rise: 0.7, r: 0.5, tip: 0.12, ink: t => C.bark(0.3 + 0.4 * t) })
  foliage(m, () => B.forEach((b, i) => { const k = 5; for (let j = 0; j < k; j++) for (const side of [0, PI]) { const s = b.at(0.3 + 0.7 * j / (k - 1)), top = j === k - 1, d = norm(add(mul(s.y, top ? 0.9 : 0.45), mul(out(s, j * 1.57 + side + i), 0.9))), red = j / (k - 1) > 0.7
    on(m, s); leaf(ctx, m, aim(s.p, d), H * 0.115 * g.coverLength * (red ? 0.72 : 1) * rng.range(0.85, 1.1), { w: W.lens, long: true, veins: 6, nu: 6, fold: 0.3, curl: 0.9 + rng.range(-0.2, 0.3), ink: red ? C.young : C.leaf, vein: red ? C.young(1) : C.leaf(1), gloss: 0.75, lit: 0.12, sway: 0.2, phase: s.phase }) } }))
}

/** One clove: four-ribbed nail, four teeth, and a round head that cracks along its petals with fire inside. */
function clove(ctx, m, f, R, C, { open = 0.4, s, sway }) {
  const pin = () => m.anchor(f.o, f.y), hold = v => m.flex(sway, 1, s.phase), rib = (a, v) => 1 + 0.12 * abs(cos(a * 2)) ** 3 * (0.4 + v)
  on(m, s); lathe(ctx, m, f, R, [[0.05, -0.1], [0.12, 0.05], [0.17, 0.5], [0.21, 1], [0.27, 1.45], [0.36, 1.68], [0.3, 1.78], [0, 1.8]], { sides: 16, relief: rib, pin, paint: (v, a, h) => { hold().skin(0.35, 0.65).ink(C.nail(clamp(0.05 + 0.75 * v + (h - 1) * 2)), 0.6 + 0.4 * v).glow() } })
  for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, e = { x: [-sin(a), 0, cos(a)], r: [cos(a), 0, sin(a)] }; on(m, s); m.at(f, R); pin()
    sheet(m, 4, ctx.k(5, 3), (u, v) => { const x = (u * 2 - 1) * 0.29 * (1 - v ** 1.6) + 0, q = 0.27 + 0.42 * sin(v * 1.25), y = 1.62 + 0.42 * v * v + 0.1 * (1 - (u * 2 - 1) ** 2) * (1 - v); return [e.r[0] * q + e.x[0] * x, y, e.r[2] * q + e.x[2] * x] }, 0.09, { paint: (u, v, side) => { hold().skin(0.4, 0.6).ink(C.nail(0.5 + 0.5 * v), 0.85).glow(C.hot(0.3), side === 0 ? 0.25 * ctx.lit : 0) } }) }
  // The bud: four petals wrapped one over the next, a seam between each, and what burns in the seams.
  const seam = (a, v) => { const q = ((a + v * 0.9) * 4 / TAU % 1 + 1) % 1; return 1 - (0.1 + 0.3 * open) * smooth(0.2, 0, q) * smooth(1, 0.7, v) + 0.1 * q }
  on(m, s); lathe(ctx, m, f, R, Array.from({ length: 10 }, (_, i) => { const t = i / 9 * PI; return [0.44 * sin(t), 2.02 - 0.42 * cos(t)] }), { sides: 32, relief: seam, pin, paint: (v, a, h) => { const c = smooth(0.97, 0.8, h); hold().skin(0.75, 0.6).ink(blend(C.bud(0.05 + 0.8 * v * v), C.hot(0.95), c), 0.75 + 0.25 * v).glow(C.hot(0.35 + 0.5 * v), (1.1 * c + 0.06 * v) * ctx.lit) } })
  for (let i = 0; i < ctx.count(9); i++) { const a = i * GOLDEN, d = splay(f, a, 0.25 + 0.5 * (i / 9)); on(m, s); nub(ctx, m, mad(f.o, f.y, R * 2.36), d, R * 0.42, [[0.03, 0], [0.022, 0.8], [0.1, 0.9], [0, 1.05]], { sides: 4, ink: v => v > 0.5 ? C.hot(1) : C.bud(0.9), light: v => v > 0.5 ? 1 : 0.2, glow: C.hot(0.8), sway, along: 1, phase: s.phase, pin }) }
}
/** 2. Nailclove: a candelabra of cloves the size of torches. */
export function nailclove(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#150c12', '#3d2a2e', '#7d625a', '#b79a86'], leaf: ['stem', '#062019', '#0f4a35', '#3f8a55', '#b2d888'], nail: ['disc', '#4a0716', '#a3182c', '#e2543c', '#ffb27a'], bud: ['rim', '#c4422e', '#ff9d5c', '#ffd9a0', '#fff2cf'], hot: ['glow', '#ff5a1a', '#ffd35a'] })
  const r = H * g.girth, o = rng.range(0, 30), T = stem(ctx, m, reach([0, 0, 0], [0.04, 1, 0.02], H * 0.74, 30, (t, d) => add(d, [0.04 * sin(t * 7 + o), 0.04, 0.04 * cos(t * 6 + o)])), { r0: r, r1: r * 0.3, sides: 26, relief: furrows(o, 8, 0.12, 0.5), deep: 0.2, flare: 0.7, flex: [0, 0.35], ink: (t, h) => C.bark(0.1 + 0.8 * h) })
  grip(ctx, m, r, 5, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)) })
  const tiers = max(3, round(g.arms / 2)), ends = [{ s: T.at(1), d: UP, k: 1.15 }]
  for (let i = 0; i < tiers; i++) for (const side of [0, 1]) { // pairs, each at right angles to the last
    const u = i / (tiers - 1), s = T.at(mix(0.3, 0.88, u)), a = o + i * PI / 2 + side * PI + rng.range(-0.15, 0.15), d = add(mul(flat(a), 1), [0, 0.12, 0]), L = H * mix(0.42, 0.2, u) * mix(0.75, 1.15, g.spread) * rng.range(0.9, 1.1)
    const b = stem(ctx, m, reach(s.p, d, L, 12, (t, v) => add(v, [0, 0.02 + 0.55 * t * t, 0])), { r0: s.r * 0.6, r1: s.r * 0.3 + H * 0.004, flex: [s.flex, s.flex + 0.3], phase: 0.3 + i * 0.03, sides: 9, depth: 1, relief: rings(4), deep: 0.18, ink: (t, h) => blend(C.bark(0.2 + 0.6 * h), C.nail(0.3), t * 0.7) })
    ends.push({ s: b.at(1), d: norm(add(b.at(1).y, UP)), k: mix(1.05, 0.9, u) })
    foliage(m, () => { for (const t of [0.35, 0.66, 0.93]) for (const w of [0, PI]) { const q = b.at(t), e = norm(add(mul(q.y, 0.35), mul(out(q, w + (t > 0.5 && t < 0.8 ? 1.57 : 0.2)), 1))); on(m, q); leaf(ctx, m, aim(q.p, e), H * 0.15 * g.coverLength * mix(1, 0.8, t), { w: W.lens, veins: 9, rows: 2, fold: 0.25, curl: 0.8, puff: 0.012, ink: C.leaf, vein: C.leaf(1), edge: C.nail(0.7), gloss: 0.8, lit: 0.2, phase: q.phase, sway: 0.2 }) } })
  }
  ends.forEach((e, i) => { const n = i ? 3 : 5, f = frame(e.s.p, e.d), R = H * 0.052 * g.tipSize * e.k, open = rng.range(0.3, 1) * g.crack
    fruit(m, () => { for (let j = 0; j < n; j++) { const a = j / n * TAU + i, d = splay(f, a, i ? 0.42 : 0.5), k = rng.range(0.82, 1.1); clove(ctx, m, frame(e.s.p, norm(d)), R * k, C, { open, s: e.s, sway: H * 0.02 }) } if (!i) clove(ctx, m, frame(e.s.p, e.d), R * 1.25, C, { open: 1, s: e.s, sway: H * 0.02 }) })
    if (i % 2 === 0) { on(m, e.s); const up = i ? norm(splay(f, i, 0.42)) : e.d; wisp(ctx, m, mad(e.s.p, up, R * (i ? 1.95 : 2.7)), H * 0.16, { tint: C.hot(0.6), seed: i, phase: e.s.phase, light: 0.4, pin: () => m.anchor(e.s.p, e.d) }) } })
}

/** 3. Macelantern: a nutmeg fruit split in two, and the red lace round its seed that will not stay in. */
export function macelantern(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#140f10', '#40332c', '#857060', '#c0a98d'], leaf: ['stem', '#08261c', '#17603f', '#4fa160', '#cfe598'], husk: ['disc', '#7a4a10', '#dd9a35', '#ffd277', '#fff0b8'], flesh: ['rim', '#d99a62', '#ffe0b0', '#fff6df'], mace: ['glow2', '#5c0312', '#c80f22', '#ff3b2a', '#ff9a62'], seed: ['base', '#120605', '#3a170d', '#7d3a1c'], hot: ['glow', '#ff2f1a', '#ff9040'] })
  const way = rng.range(-0.3, 0.3), r = H * g.girth, o = rng.range(0, 30), top = H * 0.9, far = H * mix(0.34, 0.6, g.spread), dir = flat(way)
  const pts = curve([[0, 0, 0], mad([0, H * 0.32, 0], dir, -far * 0.32), mad([0, H * 0.66, 0], dir, -far * 0.16), mad([0, top, 0], dir, far * 0.32), mad([0, top * 0.95, 0], dir, far * 0.95), mad([0, top * 0.8, 0], dir, far * 1.35)], 44)
  const T = stem(ctx, m, pts, { r0: r, r1: r * 0.16, taper: 0.85, sides: 28, relief: furrows(o, 8, 0.1, 0.5), deep: 0.2, flare: 0.8, flex: [0, 0.6], bow: 1.8, ink: (t, h) => C.bark(0.08 + 0.85 * h) }); grip(ctx, m, r, 6, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)) })
  const side = norm(cross(UP, dir)), twigs = []
  for (let i = 0; i < 6; i++) { const s = T.at(mix(0.42, 0.95, i / 5)), d = add(mul(side, i % 2 ? 1 : -1), add(mul(dir, 0.35), [0, 0.35, 0])); twigs.push(stem(ctx, m, reach(s.p, d, H * mix(0.3, 0.17, i / 5), 10, (t, v) => add(v, [0, -0.06, 0])), { r0: s.r * 0.55, r1: H * 0.004, flex: [s.flex, s.flex + 0.2], phase: 0.3 + i * 0.02, sides: 7, depth: 1, ink: t => C.bark(0.2 + 0.5 * t) })) }
  foliage(m, () => [T, ...twigs].forEach((b, i) => { const k = i ? 6 : 9; for (let j = 0; j < k; j++) { const s = b.at(mix(i ? 0.25 : 0.45, 1, j / (k - 1))), d = norm(add(mul(s.y, 0.6), mul(cross(UP, s.y), j % 2 ? 0.9 : -0.9))); on(m, s); leaf(ctx, m, aim(s.p, add(d, [0, 0.12, 0])), H * 0.15 * g.coverLength * rng.range(0.85, 1.12), { w: v => W.lens(v) * 0.85, veins: 9, fold: 0.28, curl: 0.95, puff: 0.014, ink: C.leaf, vein: C.leaf(1), edge: C.husk(0.8), gloss: 0.85, lit: 0.1, sway: 0.2, phase: s.phase }) } }))
  const n = max(2, round(g.arms)), spots = [{ b: T, t: 0.98, k: 1.2 }, { b: T, t: 0.74, k: 1 }, { b: twigs[2], t: 0.85, k: 0.85 }, { b: twigs[1], t: 0.9, k: 0.8 }, { b: twigs[4], t: 0.95, k: 0.72 }].slice(0, n)
  spots.forEach(({ b, t, k }, i) => fruit(m, () => {
    const s = b.at(t), R = H * 0.098 * g.tipSize * k, L = H * mix(0.05, 0.14, rng.next()), sw = H * 0.05, base = mad(s.p, UP, -L), yaw = rng.range(-0.7, 0.7) + (i % 2 ? PI : 0), f = { o: base, x: norm(flat(yaw)), y: [0, -1, 0], z: null }; f.z = cross(f.x, f.y)
    const pin = () => m.anchor(s.p, f.y), hold = v => m.flex(sw, mix(0.4, 1, v), s.phase)
    on(m, s); cord(ctx, m, reach(s.p, [0, -1, 0], L + R * 0.42, 5), () => R * 0.075, { ink: C.husk(0.1), sway: sw, along: [0, 0.4], phase: s.phase, cap: 'none' })
    const Y = v => 0.06 + 2.25 * (0.5 - 0.5 * cos(PI * v ** 0.92)), Q = v => sin(PI * v ** 0.92) ** 0.72 * (1 - 0.14 * cos(PI * v)), gape = mix(0.24, 0.78, g.gape) * rng.range(0.9, 1.1)
    for (const q of [0, 1]) { on(m, s); m.at(f, R); pin(); const c = cos(gape * (q ? 0.8 : 1)), e = sin(gape * (q ? 0.8 : 1)), z = q ? -1 : 1
      sheet(m, ctx.k(18, 8), ctx.k(14, 7), (u, v) => { const a = (u - 0.5) * PI * 0.985, rr = Q(v) * (1 + 0.03 * cos(a * 7)), x = rr * cos(a) + 0.02, y = Y(v), w = rr * sin(a); return [z * (x * c + y * e), y * c - x * e * 0.35 + 0.02, z * w] }, (u, v) => 0.24 * (0.55 + 0.45 * sin(PI * v)), { taper: 0.8, paint: (u, v, sd) => { const spot = noise(u * 9 + i, v * 9, q * 5) + 0.7 * noise(u * 30, v * 34, q * 5 + i); hold(v).skin(sd > 0 ? 0.4 : 0.6, sd > 0 ? 0.55 : 0.45).ink(sd > 0 ? C.husk(clamp(0.12 + 0.7 * v + 0.2 * spot)) : C.flesh(sd ? 0.25 + 0.5 * v : 0.85), sd < 0 ? 0.62 + 0.3 * v : 1).glow(C.hot(0.6), sd < 0 ? 0.06 * ctx.lit : 0) } }) }
    // The seed, polished, and its lace: straps that fork and lean on each other, and past the seed go on as flames.
    const egg = v => [0.5 * sin(PI * v) ** 0.8, 0.3 + 1.32 * (0.5 - 0.5 * cos(PI * v))]
    on(m, s); lathe(ctx, m, f, R, Array.from({ length: 12 }, (_, j) => egg(j / 11)), { sides: 18, pin, relief: (a, v) => 1 + 0.02 * sin(a * 9 + v * 7), paint: v => { hold(v).skin(0.15, 0.98, 0.1).ink(C.seed(0.15 + 0.6 * v)).glow() } })
    const straps = ctx.detail < 0.4 ? 6 : 9, P = (a, v, lift) => { const [q, y] = egg(clamp(v, 0.02, 0.98)); return [cos(a) * (q + lift), y, sin(a) * (q + lift)] }, W3 = p => add(f.o, add(add(mul(f.x, p[0] * R), mul(f.y, p[1] * R)), mul(f.z, p[2] * R)))
    for (let j = 0; j < straps; j++) { const a = j / straps * TAU + rng.range(-0.15, 0.15), w = rng.range(0.25, 0.5) * rng.sign(), ph = rng.range(0, 6), reachBy = mix(0.25, 1.25, g.reachOut) * rng.range(0.6, 1.2), at = u => a + w * sin(u * 5 + ph) * 0.7
      const line = (from, to, bias, tail) => { const N = ctx.k(16, 8), Q3 = []; for (let e = 0; e <= N; e++) { const u = e / N, v = mix(from, to, u); Q3.push(P(at(v) + bias * smooth(0, 1, u), v, 0.045)) } if (tail) { let d = norm(add([Q3[N][0] * 0.9, 0.55, Q3[N][2] * 0.9], [0, 0, 0])), p = Q3[N]; const M = ctx.k(8, 4); for (let e = 1; e <= M; e++) { d = norm(add(d, [0.3 * sin(e * 1.1 + ph), -0.14 * e * 0.5, 0.3 * cos(e * 1.3 + ph)])); p = mad(p, d, tail / M); Q3.push(p) } } return Q3.map(W3) }
      const lace = (pts, w0) => { on(m, s); cord(ctx, m, pts, t => R * w0 * (1 - 0.75 * t ** 2.2), { flat: 0.42, sides: 7, sway: sw, along: [0.7, 1], phase: s.phase, pin, soft: 0.6, gloss: 0.7, ink: t => C.mace(0.2 + 0.7 * t), glow: C.hot(0.5), light: t => 0.12 + 0.75 * t ** 2 }) }
      lace(line(0.02, 0.84, 0, reachBy), 0.1); lace(line(0.3, 0.7, (j % 2 ? 1 : -1) * TAU / straps * 0.95, j % 2 ? 0 : reachBy * 0.6), 0.062); lace(line(0.12, 0.5, (j % 2 ? -1 : 1) * TAU / straps, 0), 0.05) }
    if (i < 3) { on(m, s); wisp(ctx, m, mad(base, UP, R * 0.05), H * 0.13, { tint: C.hot(0.9), seed: i, phase: s.phase, light: 0.25, pin: () => m.anchor(s.p, UP) }) }
  }))
}

/** One star of anise: boats round an axle, each split along its top, a polished seed in the gap. */
function anise(ctx, m, f, R, C, { n = 8, gape = 0.5, s, sway, spin = 0, seeds = true, lit = 1 }) {
  const pin = () => m.anchor(f.o, f.y), hold = () => m.flex(sway, 1, s.phase), nv = ctx.k(12, 6)
  for (let i = 0; i < n; i++) {
    const a = spin + i / n * TAU, e = [cos(a), 0, sin(a)], x = [-sin(a), 0, cos(a)], k = 1 + 0.08 * sin(i * 2.4 + spin * 9); on(m, s); m.at(f, R * k); pin()
    // Across the boat: from one lip down round the keel to the other. Along it: hub, belly, beak.
    sheet(m, 10, nv, (u, v) => { const q = (u * 2 - 1) * mix(2.95, 2.2, gape * bell(v, 0.5, 0.5) * 2), w = 0.185 * bell(v * 0.94 + 0.05, 0.5, 0.75) * 2 + 0.008, dp = 0.24 * bell(v * 0.95 + 0.04, 0.45, 0.8) * 2 + 0.008, up = 0.1 * v ** 3 - 0.02; return add(add(mul(e, 0.06 + v * 0.98), [0, up - dp * cos(q) * 0.75 + 0.05, 0]), mul(x, w * sin(q))) }, (u, v) => 0.06 * (1 - 0.6 * v), { taper: 0.7,
      paint: (u, v, sd) => { const lip = abs(u * 2 - 1), rough = noise(u * 14 + i * 3, v * 12, i); hold().skin(sd ? 0.2 : 0.5, sd > 0 ? 0.25 : 0.8).ink(sd > 0 ? C.wood(clamp(0.08 + 0.45 * v + 0.35 * rough + 0.25 * lip ** 3)) : sd < 0 ? C.satin(0.25 + 0.6 * lip) : C.satin(1), sd < 0 ? 0.6 + 0.4 * lip : 0.8).glow(C.hot(0.4), (sd < 0 ? 0.42 * (1 - v) + 0.1 : sd ? 0 : 0.35) * lit * ctx.lit) } })
    if (seeds) { const c = add(f.o, add(add(mul(f.x, e[0] * R * 0.52 * k), mul(f.z, e[2] * R * 0.52 * k)), mul(f.y, -R * 0.03))), d = add(mul(f.x, e[0]), mul(f.z, e[2])); on(m, s); nub(ctx, m, mad(c, d, -R * 0.13), d, R * 0.13, [[0, 0], [0.55, 0.18], [0.86, 0.7], [0.8, 1.25], [0.42, 1.75], [0, 1.95]], { sides: ctx.sides(10), ink: v => C.seed(0.2 + 0.7 * v), light: v => 0.35 + 0.5 * v, glow: C.hot(0.8), sway, along: 1, phase: s.phase, gloss: 1, soft: 0.6, pin }) }
  }
  on(m, s); lathe(ctx, m, f, R, [[0, -0.1], [0.1, -0.09], [0.13, 0], [0.09, 0.08], [0.05, 0.14], [0, 0.15]], { sides: 10, pin, paint: v => { hold().skin(0.2, 0.4).ink(C.wood(0.3 + 0.6 * v)).glow() } })
}
/** 4. Aniswheel: stars of anise as wide as shields, geared behind with a smaller one, on a crooked little tree. */
export function aniswheel(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#0f1210', '#2d3a35', '#66786a', '#a9b79a'], leaf: ['stem', '#03201f', '#0c5048', '#2f9077', '#a4e0b0'], wood: ['top', '#250c06', '#6e2a10', '#b05c24', '#e8a860'], satin: ['rim', '#a04a12', '#f0a040', '#ffe2a0'], seed: ['disc', '#5a1a04', '#c2560e', '#ffb040', '#fff0b0'], hot: ['glow', '#ff8a1e', '#ffe27a'] })
  const r = H * g.girth, o = rng.range(0, 30), T = stem(ctx, m, reach([0, 0, 0], [0.1, 1, 0], H * 0.62, 30, (t, d) => add(d, [0.13 * sin(t * 8 + o), 0.05, 0.13 * cos(t * 7 + o)])), { r0: r, r1: r * 0.42, sides: 26, relief: furrows(o, 7, 0.35, 0.4), deep: 0.26, flare: 0.8, flex: [0, 0.35], ink: (t, h) => C.bark(0.05 + 0.85 * h) }); grip(ctx, m, r, 6, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)) })
  const n = max(4, round(g.arms)), B = boughs(ctx, m, T, n, { from: 0.42, to: 1, long: 0.5, open: 1.05, rise: 0.5, r: 0.55, tip: 0.2, wander: 0.55, ink: t => C.bark(0.2 + 0.5 * t), turn: o })
  foliage(m, () => B.forEach((b, i) => { for (let j = 0; j < 9; j++) { const s = b.at(mix(0.35, 1, j / 8)), d = norm(add(mul(s.y, 0.7), mul(out(s, j * GOLDEN), 0.9))); on(m, s); leaf(ctx, m, aim(s.p, d), H * 0.115 * g.coverLength * rng.range(0.8, 1.1), { w: v => W.lens(v) * 0.8, veins: 6, fold: 0.35, curl: 0.7, puff: 0.012, ink: C.leaf, vein: C.leaf(0.95), gloss: 0.9, lit: 0.15, sway: 0.2, phase: s.phase }) } }))
  fruit(m, () => B.forEach((b, i) => {
    const s = b.at(1), face = norm(add(mul(s.y, 0.55), add([sin(0.5) * 0.75, 0.32, cos(0.5) * 0.75], mul(flat(b.angle), 0.4)))), R = H * 0.125 * g.tipSize * rng.range(0.78, 1.18), arms = rng.chance(0.75) ? 8 : rng.int(7, 10), c = mad(s.p, face, R * 0.22), f = frame(c, face), sw = H * 0.02
    on(m, s); cord(ctx, m, [s.p, mad(s.p, face, R * 0.1), mad(c, face, -R * 0.02)], t => R * 0.075, { ink: C.bark(0.6), sway: sw, phase: s.phase, cap: 'round' })
    if (g.gears > 0.5) anise(ctx, m, frame(mad(c, face, -R * 0.12), face, f.x), R * 0.98, { ...C, satin: C.wood }, { n: arms, gape: 0.05, s, sway: sw, spin: PI / arms + i, seeds: false, lit: 0 })
    anise(ctx, m, f, R, C, { n: arms, gape: g.gape, s, sway: sw, spin: i })
    for (let j = 0; j < arms; j++) { const a = i + j / arms * TAU, d = norm(add(splay(f, a, 1.05), [0, 0, 0])), p = add(c, mul(splay(f, a, PI / 2), R * 0.52)); if (!((i + j) % 2)) { on(m, s); cord(ctx, m, reach(p, d, R * 0.62 * g.scent, 6, (t, v) => add(v, mul(f.y, 0.12))), R * 0.012, { sides: 3, ink: C.hot(0.9), light: t => 0.9 * (1 - t), glow: C.hot(0.7), sway: sw * 2, along: [0.5, 1], phase: s.phase, pin: () => m.anchor(c, face) }) } }
  }))
}

/** 5. Sumactorch: antlers in velvet, a cone of furred fruit upright on each, embers between the fruit. */
export function sumactorch(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#1a0d0e', '#4a2524', '#8d5548', '#d8a184'], leaf: ['stem', '#1d1606', '#5f4a0c', '#b8791c', '#ffcf6a'], cone: ['disc', '#38020e', '#99071f', '#e02a2c', '#ff8a62'], hot: ['glow', '#ff4a14', '#ffb43c'] })
  const o = rng.range(0, 30), ends = [], velvet = (t, h) => C.bark(0.1 + 0.55 * h + 0.25 * t), limb = (p, d, L, r0, r1, f0, f1, ph) => stem(ctx, m, reach(p, d, L, 12, (t, v) => add(v, [0, 0.16, 0])), { r0, r1, flex: [f0, f1], phase: ph, sides: 13, depth: 1, relief: (a, t, s) => 0.5 + 0.5 * noise(cos(a) * 3 + s, s * 1.4 + o, sin(a) * 3), deep: 0.22, ink: velvet, skin: [0.6, 0.1] })
  const r = H * g.girth, trunk = stem(ctx, m, reach([0, 0, 0], [0.12, 1, 0], H * 0.3, 14), { r0: r, r1: r * 0.8, sides: 18, relief: furrows(o, 6, 0.1, 0.6), deep: 0.2, flare: 0.7, flex: [0, 0.1], ink: velvet }); grip(ctx, m, r, 5, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)) })
  const n = max(2, round(g.arms / 2)), a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, s = trunk.at(0.97), b = limb(s.p, add(flat(a), [0, mix(1.0, 0.35, g.spread), 0]), H * rng.range(0.2, 0.3), r * 0.72, r * 0.5, s.flex, 0.3, 0.3 + i * 0.03)
    for (const q of [-1, 1]) { const e = b.at(1), c = limb(e.p, add(e.y, mul(flat(a + q * 1.2), mix(0.9, 1.6, g.spread))), H * rng.range(0.12, 0.3), r * 0.5, r * 0.36, 0.3, 0.55, 0.3 + i * 0.03 + q * 0.01); ends.push(c) } }
  ends.forEach((b, i) => {
    const s = b.at(1), f = frame(s.p, norm(add(s.y, [0, 1.1, 0]))), L = H * 0.24 * g.tipSize * rng.range(0.85, 1.15), R = L * 0.215, N = ctx.detail < 0.4 ? 46 : 150, sw = H * 0.03, pin = () => m.anchor(s.p, f.y), prof = v => bell(v * 0.95 + 0.05, 0.42, 0.62) * 1.75
    fruit(m, () => {
      on(m, s); lathe(ctx, m, f, L, Array.from({ length: 12 }, (_, j) => [0.15 * prof(j / 11) + 0.004, j / 11]), { sides: 10, pin, paint: v => { m.flex(sw, v, s.phase).skin(0.5, 0.2).ink(C.cone(0.06)).glow(C.hot(0.2 + 0.5 * v), 0.9 * g.kiln * ctx.lit) } })
      for (let j = 0; j < N; j++) { const v = (j + 0.5) / N, a = j * GOLDEN, d = norm(add(mul(splay(f, a, PI / 2), 1), mul(f.y, 0.45 + 0.7 * v))), p = add(mad(f.o, f.y, L * v * 0.97), mul(splay(f, a, PI / 2), R * prof(v) * (0.62 + 0.14 * sin(j * 5.3)))), k = R * 0.24 * (0.6 + 0.45 * bell(v, 0.3, 0.3)) * (0.8 + 0.4 * sin(j * 3.1) ** 2) * (ctx.detail < 0.4 ? 1.7 : 1), e = 0.5 + 0.5 * sin(j * 7.7)
        on(m, s); nub(ctx, m, p, d, k, [[0.5, 0], [0.98, 0.55], [0.86, 1.15], [0.34, 1.75], [0, 2.5]], { sides: ctx.detail < 0.4 ? 4 : 6, ink: q => C.cone(0.02 + 0.6 * q + 0.3 * e), light: q => q > 0.95 ? 0.35 * g.kiln * e : 0, glow: C.hot(0.6), sway: sw, along: v, phase: s.phase, soft: 0.5, gloss: 0.25, pin }) }
    })
    on(m, s); if (i % 2 === 0) wisp(ctx, m, mad(f.o, f.y, L * 0.97), H * 0.17, { tint: C.hot(0.5), seed: i, phase: s.phase, light: 0.45, pin })
    // Long feathers of leaf in a whorl below the cone, already turning.
    foliage(m, () => { const k = max(3, round(5 * g.coverDensity)); for (let j = 0; j < k; j++) { const q = b.at(0.96 - 0.08 * j), a = i + j * GOLDEN, d = norm(add(mul(flat(a), 1), [0, 0.55, 0])), len2 = H * 0.3 * g.coverLength * rng.range(0.85, 1.1); pinnate(ctx, m, q, reach(q.p, d, len2, 9, (t, v) => add(v, [0, -0.24 - 0.1 * g.droop, 0])), len2 * 0.25, { pairs: 9, open: 1.15, r: 0.012, droop: 0.25, ink: C.leaf, tone: [0.15 + 0.2 * (j / k), 0.85], rib: C.cone(0.5), w: v => W.lance(v) * 0.95, veins: 6, nu: 2, curl: 0.5, fold: 0.35, lit: 0.1, sway: 0.13, gloss: 0.4 }) } })
    if (ctx.detail > 0.4) for (let j = 0; j < 40; j++) { const q = b.at(rng.range(0.1, 0.95)), a = rng.range(0, TAU), d = out(q, a); on(m, q); nub(ctx, m, mad(q.p, d, q.r * 0.9), d, H * 0.012, BRISTLE, { sides: 3, ink: C.cone(0.8), light: v => v * 0.4, glow: C.hot(0.6), phase: q.phase }) }
  })
}

/** 6. Hearthpod: the lipstick tree. Heart leaves, and scarlet bristled purses that open on rows of waxy seeds. */
export function hearthpod(ctx, m) {
  const { g, rng, height: H } = ctx, C = tints(ctx, { bark: ['base', '#1a0f0d', '#4b332a', '#92705a', '#d3b08c'], leaf: ['stem', '#05261a', '#12633a', '#55a849', '#d0ec86'], pod: ['disc', '#4a0210', '#b80a2a', '#ff3d3f', '#ffa07a'], lining: ['rim', '#c4561c', '#ffc266', '#fff0bd'], seed: ['tip', '#8a1c04', '#f05a10', '#ffb84a'], hot: ['glow', '#ff5a20', '#ffc65a'] })
  const r = H * g.girth, o = rng.range(0, 30), T = stem(ctx, m, reach([0, 0, 0], [0.05, 1, 0.04], H * 0.42, 20, (t, d) => add(d, [0.08 * sin(t * 7 + o), 0.04, 0.08 * cos(t * 6 + o)])), { r0: r, r1: r * 0.6, sides: 22, relief: furrows(o, 7, 0.1, 0.5), deep: 0.18, flare: 0.8, flex: [0, 0.2], ink: (t, h) => C.bark(0.08 + 0.8 * h) }); grip(ctx, m, r, 5, { ink: (t, h) => C.bark(0.08 + 0.55 * h * (1 - t * 0.5)) })
  const n = max(4, round(g.arms)), B = boughs(ctx, m, T, n, { from: 0.5, to: 1, long: 0.44, open: 0.85, rise: 0.75, r: 0.6, tip: 0.2, wander: 0.4, ink: t => blend(C.bark(0.3 + 0.4 * t), C.pod(0.5), t * 0.6), turn: o })
  foliage(m, () => B.forEach((b, i) => { const k = round(8 * g.coverDensity); for (let j = 0; j < k; j++) { const s = b.at(mix(0.3, 0.94, j / (k - 1))), a = j * GOLDEN + i, d = norm(add(mul(s.y, 0.35), out(s, a))), L = H * 0.05, q = reach(s.p, d, L, 4), e = q[4]; on(m, s); cord(ctx, m, q, () => H * 0.0028, { ink: C.pod(0.45), sway: 0, sides: 4 }); on(m, s); leaf(ctx, m, aim(e, norm(add(d, [0, -0.45, 0]))), H * 0.145 * g.coverLength * mix(1.1, 0.75, j / k) * rng.range(0.9, 1.1), { w: W.heart, veins: 7, rows: 3, nu: 8, slant: 0.32, fold: 0.12, curl: 0.8, puff: 0.02, ink: C.leaf, vein: C.pod(0.75), edge: C.pod(0.6), gloss: 0.3, lit: 0.25, sway: 0.18, phase: s.phase, pin: () => m.anchor(s.p, d) }) } }))
  const Y = v => 1.95 * v, Q = v => 0.66 * sin(PI * clamp(v * 0.93 + 0.05) ** 0.62) ** 0.8
  B.forEach((b, i) => { const s = b.at(1), k = i % 3 === 0 ? 4 : 3, f0 = frame(s.p, norm(add(s.y, [0, 0.8, 0]))); for (let j = 0; j < k; j++) fruit(m, () => {
    const d = splay(f0, j / k * TAU + i, 0.62), R = H * 0.066 * g.tipSize * rng.range(0.82, 1.15), stalk = reach(s.p, d, H * 0.055, 4, (t, v) => add(v, [0, 0.1, 0])), y = norm(add(d, [0, 0.35, 0])), f = frame(stalk[4], y, add([sin(0.5), 0, cos(0.5)], mul(flat(i + j), 0.35))), open = (j === 0 ? 1 : j === 1 ? 0.55 : 0) * mix(0.25, 1.1, g.gape), sw = H * 0.02, pin = () => m.anchor(s.p, f0.y), hold = () => m.flex(sw, 1, s.phase)
    on(m, s); cord(ctx, m, stalk, () => R * 0.11, { ink: C.pod(0.35), sway: sw, phase: s.phase, cap: 'none' })
    f.z = cross(f.x, f.y)
    // Two halves on a hinge at the stalk. They open to the side of x, showing the seeds on their lining.
    const swing = (p, z) => { const a = z * open * 0.62, c = cos(a), e = sin(a); return [p[0], p[1] * c - p[2] * e, p[2] * c + p[1] * e] }, W3 = p => add(f.o, add(add(mul(f.x, p[0] * R), mul(f.y, p[1] * R)), mul(f.z, p[2] * R)))
    for (const z of [1, -1]) { on(m, s); m.at(f, R); pin()
      sheet(m, ctx.k(14, 7), ctx.k(11, 6), (u, v) => { const a = (u - 0.5) * PI * 0.99, q = Q(v); return swing([-z * q * sin(a) * 1.08, Y(v), z * q * cos(a) * 0.82], z) }, 0.09, { taper: 0.7, paint: (u, v, sd) => { hold().skin(sd < 0 ? 0.6 : 0.45, 0.55).ink(sd > 0 ? C.pod(0.12 + 0.6 * v + 0.15 * sin(u * PI)) : C.lining(sd ? 0.35 + 0.5 * v : 0.9), sd < 0 ? 0.7 : 1).glow(C.hot(0.6), (sd < 0 ? 0.3 * open : 0) * ctx.lit) } })
      const N = round((ctx.detail < 0.4 ? 14 : 62) * g.spines * (j ? 0.8 : 1)); for (let q = 0; q < N; q++) { const v = 0.06 + 0.92 * (q + 0.5) / N, a = ((q * 0.618034) % 1 - 0.5) * PI * 0.94, p = swing([-z * Q(v) * sin(a) * 1.08, Y(v), z * Q(v) * cos(a) * 0.82], z), dn = swing([-z * sin(a), 0.6 * v - 0.15, z * cos(a)], z), w = norm(sub(W3(dn), f.o)); on(m, s); nub(ctx, m, W3(p), w, R * mix(0.3, 0.46, (q * 0.37) % 1), BRISTLE, { sides: 3, ink: v2 => C.pod(0.45 + 0.55 * v2), light: v2 => v2 * 0.45, glow: C.hot(0.7), sway: sw, along: 1, phase: s.phase, pin }) }
      if (open > 0.1) for (let q = 0; q < (ctx.detail < 0.4 ? 8 : 22); q++) { const row = q % 2, v = 0.22 + 0.62 * Math.floor(q / 2) / (ctx.detail < 0.4 ? 4 : 11), a = (row ? 0.36 : -0.36) * (1 + 0.4 * sin(q)), p = swing([-z * Q(v) * sin(a) * 0.9, Y(v), z * Q(v) * cos(a) * 0.62], z), dn = swing([0, 0.1, -z], z); on(m, s); nub(ctx, m, W3(p), norm(sub(W3(dn), f.o)), R * 0.1, [[0.4, 0], [1, 0.6], [0.95, 1.3], [0.5, 1.9], [0, 2.05]], { sides: ctx.sides(7), ink: v2 => C.seed(0.15 + 0.8 * v2), light: 0.4, glow: C.hot(0.35), sway: sw, along: 1, phase: s.phase, soft: 0.6, gloss: 0.8, pin }) }
    }
  }); if (i % 2 === 0) { on(m, s); wisp(ctx, m, s.p, H * 0.2, { tint: C.hot(0.6), seed: i, phase: s.phase, pin: () => m.anchor(s.p, UP) }) } })
}
