// Leafy twins: the holed climber, coffee, tea and cacao, sugar cane, and the corkscrew that stands on its own traps.
import { add, aim, bell, blend, clamp, deeper, flat, flower, frame, frames, grip, lamp, leaf, mad, mix, mul, norm, nub, on, onLeaf, out, paler, PROFILES, reach, rotate, smooth, stalk, string, sub, surface, TAU, tube, turned, UP } from './twins-kit.js'

/**
 * A holed leaf: heart shaped, each cell between two side veins pierced by a round window with a lit skin across it, and split at the margin.
 * Every cell is a ring from the window's rim out to its veins, so the holes are true holes with clean edges.
 */
function paneLeaf(ctx, m, f, L, { cells = 6, hole = 0.6, split = 0.6, curl = 0.7, phase = 0.3, sway = 0.16, tone = 0, blink = 0 } = {}) {
  const { pal } = ctx, wide = v => 0.5 * (0.62 + 0.75 * v * (1 - v) * 1.6) * (1 - v ** 4.5) ** 0.8, place = (v, x) => {
    const ax = Math.abs(x), W = wide(v), y = v * 0.96 + ax * mix(-0.24, 0.13, Math.min(1, v * 1.7)) * (1 - ax * 0.15), h = ax * W * 0.2 - ax * ax * W * 0.34 + 0.014 * Math.cos(v * cells * TAU) * ax, a = curl * Math.max(0, y), s = Math.sin(a) / curl, d = (1 - Math.cos(a)) / curl
    return [x * W, y > 0 ? s + Math.sin(a) * h : y, y > 0 ? -d + Math.cos(a) * h : h]
  }
  const n = ctx.k(20, 10), paint = (v, x, k, hollow) => m.flex(sway, clamp(v * 0.8 + Math.abs(x) * 0.2), phase).skin(0.62, 0.72, 0.05).ink(blend(pal.stemAt(0.55 + tone), pal.leafAt(clamp(0.18 + tone + v * 0.4)), clamp(0.35 + Math.abs(x) * 0.7)).map(c => c * (0.72 + 0.4 * k)), 0.7 + 0.3 * Math.abs(x)).glow(hollow > 0.5 ? pal.glow2 : pal.glow, clamp(0.55 * k ** 3 * (1 - v * 0.4) + hollow * 0.55) * ctx.lit)
  m.at(f, L)
  for (const s of [-1, 1]) for (let j = 0; j < cells; j++) {
    const v0 = j / cells, v1 = (j + 1) / cells, mid = (v0 + v1) / 2, big = hole * (j === 0 || j === cells - 1 ? 0.62 : 1), cx = 0.43 + 0.05 * Math.sin(j * 2.1), rx = 0.27 * big, rv = 0.36 * big
    const rim = a => [cx + Math.cos(a) * rx, 0.5 + Math.sin(a) * rv * 0.9], edge = a => { const c = Math.cos(a), q = Math.sin(a), k = 1 / Math.max(Math.abs(c) / (c > 0 ? 1 - cx : cx), Math.abs(q) / 0.5), x = cx + c * k, open = split * smooth(0.62, 1, x) * 0.42; return [x, 0.5 + clamp(q * k, -0.5 + open, 0.5 - open)] }
    surface(m, n, 3, (u, w) => { const a = u * TAU, A = rim(a), B = edge(a), k = w ** 0.8, x = mix(A[0], B[0], k), v = mix(v0, v1, mix(A[1], B[1], k)); return place(v, x * s) }, { loop: true, thin: true, flip: s < 0, paint: (u, w) => { const a = u * TAU, B = edge(a), x = mix(rim(a)[0], B[0], w), side = w * Math.max(1 - smooth(0, 0.1, x), (1 - smooth(0, 0.14, 0.5 - Math.abs(B[1] - 0.5))) * (1 - 0.6 * x) * 0.8); paint(mid, x * s, clamp(side), (1 - w) ** 3) } })
    // The window's own skin, bellied out, thin as a soap film.
    if (big > 0.25) surface(m, n, 2, (u, w) => { const a = u * TAU, A = rim(a), x = mix(cx, A[0], w), v = mix(v0, v1, mix(0.5, A[1], w)), p = place(v, x * s); return [p[0], p[1], p[2] + 0.02 * (1 - w * w)] }, { loop: true, glass: true, paint: (u, w) => { m.flex(sway, clamp(mid * 0.8 + cx * 0.2), phase).skin(0.93, 0.95, 0.9).ink(blend(pal.glow2, pal.rim, 0.4)).glow(pal.glow2, (0.12 + 0.3 * smooth(0.6, 1, w) + blink * (1 - w)) * ctx.lit) } })
  }
  m.at()
}

/** PANELEAVES: a holed climber that needs no tree. */
export function buildPane(ctx, m) {
  const { g, rng, height: H, pal } = ctx, plan = ctx.once('plan', r => ({ cells: r.int(5, 7), hole: r.range(0.75, 1), split: r.range(0.35, 0.95), kind: r.weighted({ climb: 3, arch: 1.6, spread: 1.4 }) })), way = rng.range(0, TAU), W = flat(way), S = flat(way + 1.57), R = H * 0.021
  const pts = plan.kind === 'spread' ? Array.from({ length: 19 }, (_, i) => { const u = i / 18; return add([0, H * 0.45 * Math.sin(u * 1.5) + 0.001, 0], add(mul(W, H * 0.42 * (u - 0.35) * u), mul(S, H * 0.07 * Math.sin(u * 7)))) })
    : Array.from({ length: 25 }, (_, i) => { const u = i / 24, arch = plan.kind === 'arch' ? 0.3 * u ** 3 : 0; return [W[0] * H * (0.13 * Math.sin(u * 5) + arch) + S[0] * H * 0.09 * Math.sin(u * 7 + 1) * u, H * 0.78 * (u - (plan.kind === 'arch' ? 0.16 * u ** 3 : 0)), W[2] * H * (0.13 * Math.sin(u * 5) + arch) + S[2] * H * 0.09 * Math.sin(u * 7 + 1) * u] })
  const joints = Math.round(9 + 3 * g.coverDensity), st = stalk(ctx, m, pts, { r0: R, r1: R * 0.6, flex: [0, 0.5], sides: 12, flare: 0.5, swell: t => 1 + 0.16 * Math.abs(Math.sin(t * joints * Math.PI)) ** 0.5, tone: [0.08, 0.55], glow: (t, a) => [pal.glow, 0.25 * Math.max(0, Math.sin(t * joints * TAU)) ** 8] })
  // Aerial roots: ropes that leave the joints, sag and take hold of the ground, so the climber is its own trellis.
  const nr = ctx.count(9); for (let i = 0; i < nr; i++) { const t = mix(0.12, 0.72, i / nr), s = st.at(t), a = rng.range(0, TAU), d = flat(a), far = H * rng.range(0.1, 0.24), from = m.n, k = 10, q = Array.from({ length: k + 1 }, (_, j) => { const u = j / k; return [s.p[0] + d[0] * far * u ** 0.7 + 0.02 * H * Math.sin(u * 6 + i), s.p[1] * (1 - u) ** 1.25, s.p[2] + d[2] * far * u ** 0.7] })
    stalk(ctx, m, q, { r0: R * 0.3, r1: R * 0.14, flex: [s.flex, 0], bow: 0.8, phase: s.phase, sides: 5, cap: 'point', depth: 1, colour: u => blend(pal.stemAt(0.3), pal.threadAt(0.2), 0.4 * u) }); m.markRole(from, 0) }
  // Leaves climb it in a spiral, largest in the middle, each on a long elbowed stalk. The newest is still rolled at the top.
  const n = Math.round(clamp(g.arms, 5, 16)), Lm = H * 0.36 * g.coverLength
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) : 1, s = st.at(mix(0.2, 1, u ** 0.85)), a = way + i * 2.3 + rng.range(-0.3, 0.3), d = flat(a), L = Lm * (0.66 + 0.5 * Math.sin(Math.PI * clamp(u * 0.8 + 0.15))) * rng.range(0.88, 1.12), up = mix(0.35, 0.95, u) * (1 - 0.4 * g.droop), P = L * rng.range(0.6, 0.85), q = reach(s.p, add(mul(d, 0.6), mul(UP, up)), P, 8, (t, v) => add(v, add(mul(d, 0.12), [0, -0.05 * t, 0]))), pe = stalk(ctx, m, q, { r0: R * 0.42, r1: R * 0.2, flex: [s.flex, Math.min(1, s.flex + 0.25)], phase: (s.phase + i * 0.13) % 1, sides: 7, depth: 1, tone: [0.35, 0.65], swell: t => 1 + 0.7 * smooth(0.86, 1, t) }), e = pe.at(1), from = m.n
    on(m, e); paneLeaf(ctx, m, aim(e.p, add(mul(d, 0.62), [0, -0.2 - 0.4 * g.droop, 0]), add(mul(UP, 0.7), mul(d, 0.9))), L, { cells: Math.max(4, plan.cells - (L < Lm * 0.8 ? 1 : 0)), hole: plan.hole * mix(1, 0.75, u), split: plan.split, curl: 0.3 + 0.4 * g.curl, phase: e.phase, tone: (i % 3 - 1) * 0.05, blink: i % 4 === 1 ? 0.35 : 0 }); m.markRole(from, 2)
  }
  { const s = st.at(1); on(m, s); const from = m.n; nub(ctx, m, s.p, add(s.y, [0, 0.8, 0]), H * 0.05, [[0.09, 0], [0.13, 0.5], [0.12, 1.6], [0.05, 2.9], [0, 3.3]], { sides: 10, colour: v => pal.leafAt(0.3 + 0.6 * v), light: v => 0.7 * v, sway: 0.02 * H, along: 1, phase: s.phase, section: (a, v) => 1 + 0.25 * Math.sin(a * 2 + v * 7) }); m.markRole(from, 2) }
  // One hooded flower with its candle lit.
  if (g.tipSize > 0.85) { const s = st.at(0.62), d = flat(way + 2), q = reach(s.p, add(d, [0, 0.8, 0]), H * 0.16, 6, (t, v) => add(v, [0, 0.12, 0])), e = stalk(ctx, m, q, { r0: R * 0.3, r1: R * 0.26, flex: [s.flex, s.flex + 0.15], phase: s.phase, depth: 1, tone: [0.4, 0.7] }).at(1), from = m.n, L = H * 0.13 * g.tipSize
    on(m, e); leaf(ctx, m, aim(e.p, add(e.y, mul(d, 0.12)), mul(d, -1)), L, { w: v => 0.42 * bell(v, 0.42, 0.7), cup: 1.5, fold: 0.2, curl: 0.3, colour: (v, x) => pal.discAt(0.25 + 0.7 * v), edge: 0.4, lit: 0.2, phase: e.phase, nu: 8, sway: 0.05 })
    on(m, e); nub(ctx, m, mad(e.p, e.y, 0.001), e.y, L * 0.5, [[0.09, 0], [0.12, 0.2], [0.11, 1], [0, 1.25]], { sides: 12, colour: pal.tip, light: 0.8, glow: pal.glow2, phase: e.phase }); m.markRole(from, 3) }
}

/** BREWBERRIES: brew 0 coffee, 1 tea, 2 cacao. */
export function buildBrew(ctx, m) {
  const { g, rng, height: H, pal } = ctx, brew = Math.round(clamp(g.brew, 0, 2)), R = H * [0.016, 0.022, 0.034][brew]
  const glossy = (f, L, o = {}) => leaf(ctx, m, f, L, { w: v => 0.27 * bell(v, 0.75, 0.6) * (1.1 - 0.1 * v), curl: 0.8, fold: 0.32, ruffle: 0.5, waves: 5, veins: 8, gloss: 0.85, soft: 0.5, lit: 0.22, nu: 4, nv: 9, ...o })
  if (brew === 1) { // tea: a dome of many stems, its young shoots lit, white flowers with gold middles looking out from under it
    const n = ctx.count(38), Rd = H * mix(0.5, 0.72, g.spread); grip(ctx, m, R * 1.8, 5)
    for (let i = 0; i < n; i++) {
      const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, d = flat(a), top = [d[0] * Rd * q, H * (0.86 - 0.42 * q ** 2.6) * rng.range(0.93, 1.05), d[2] * Rd * q], k = 9, pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k; return [top[0] * u ** 1.25 + 0.02 * H * Math.sin(u * 5 + i), top[1] * u ** 0.86, top[2] * u ** 1.25 + 0.02 * H * Math.cos(u * 4 + i)] }), s = stalk(ctx, m, pts, { r0: R * 0.5, r1: R * 0.16, flex: [0, 0.35], phase: (i * 0.17) % 1, sides: 5, tone: [0.05, 0.6], depth: 1 }), from = m.n, L = H * 0.2 * g.coverLength
      for (let j = 0; j < Math.max(3, ctx.count(8)); j++) { const t = mix(0.42, 0.97, j / 7), e = s.at(t), b = j * 2.4 + i, o = out(e, b); on(m, e); glossy(aim(mad(e.p, o, e.r), add(mul(o, 0.8), mul(UP, 0.42 + 0.4 * t))), L * mix(1.15, 0.75, t) * rng.range(0.85, 1.1), { phase: e.phase + j * 0.1, colour: (v, x) => pal.leafAt(clamp(0.06 + 0.22 * v + 0.12 * Math.abs(x) + 0.12 * t)) }) }
      const e = s.at(1); for (let j = 0; j < 3; j++) { const o = out(e, j * 2.1 + i); on(m, e); glossy(aim(e.p, add(mul(e.y, 1), mul(o, j ? 0.5 : 0.12))), L * (j ? 0.62 : 0.5), { curl: 0.35, lit: 0.8, edge: 0.45, phase: e.phase, soft: 0.95, colour: v => blend(pal.discAt(0.5 + 0.5 * v), pal.rim, 0.3 * v) }) }
      m.markRole(from, 2)
      if (i % 4 === 1) { const e = s.at(0.62), o = out(e, i), f2 = m.n; on(m, e); flower(ctx, m, frame(mad(e.p, o, H * 0.05), add(o, [0, 0.35, 0])), H * 0.055 * g.tipSize, { rings: [{ n: 6, open: 1.05, curl: -0.5, w: v => 0.44 * bell(v, 0.5, 0.35) }], colour: v => blend(pal.rim, pal.tip, 0.6), eye: 0.2, stamens: 26, tall: 0.45, heart: pal.glow2, phase: e.phase }); m.markRole(f2, 3) }
    }
    return
  }
  // Coffee: storeys of level boughs in pairs, each a quarter turned. Cacao: a stout crooked trunk that opens into one roof of limbs.
  const cacao = brew === 2, lean = flat(rng.range(0, TAU)), pts = Array.from({ length: 15 }, (_, i) => { const u = i / 14; return [lean[0] * H * 0.07 * Math.sin(u * 3), H * (cacao ? 0.55 : 0.9) * u, lean[2] * H * 0.07 * Math.sin(u * 3)] }), trunk = stalk(ctx, m, pts, { r0: R, r1: R * (cacao ? 0.72 : 0.3), flex: [0, 0.35], sides: 14, flare: 0.7, section: (a, t) => 1 + 0.07 * Math.sin(a * 5 + t * 6), tone: [0.02, 0.4] })
  grip(ctx, m, R, 6)
  const boughs = [], tiers = cacao ? 1 : Math.round(clamp(g.arms * 1.05, 5, 10))
  if (cacao) { const n = Math.round(clamp(g.arms * 0.7, 4, 7)); for (let i = 0; i < n; i++) boughs.push([trunk.at(0.94 + 0.06 * i / n), i / n * TAU + rng.range(-0.25, 0.25), H * mix(0.36, 0.52, g.spread) * rng.range(0.85, 1.1), 0.95]) } else for (let i = 0; i < tiers; i++) for (const s of [0, 1]) { const u = i / tiers; boughs.push([trunk.at(mix(0.2, 0.97, u)), i * 1.57 + s * Math.PI + rng.range(-0.2, 0.2), H * mix(0.42, 0.16, u ** 1.3) * mix(0.75, 1.15, g.spread), mix(0.25, 0.75, u)]) }
  boughs.forEach(([s, a, L, up], i) => {
    const d = flat(a), side = flat(a + 1.57), q = reach(s.p, add(d, [0, up, 0]), L, 12, (t, v) => add(v, [side[0] * 0.05 * Math.sin(t * 6 + i), (cacao ? -0.09 : -0.055) * (0.5 + g.droop), side[2] * 0.05 * Math.sin(t * 6 + i)])), b = stalk(ctx, m, q, { r0: s.r * (cacao ? 0.62 : 0.5), r1: s.r * 0.13, flex: [s.flex, Math.min(1, s.flex + 0.45)], phase: (0.3 + i * 0.11) % 1, sides: 7, depth: 1, tone: [0.25, 0.6] }), from = m.n, pairs = Math.max(3, Math.round((cacao ? 5 : 5) * ctx.fine * Math.sqrt(g.coverDensity))), LL = H * (cacao ? 0.29 : 0.19) * g.coverLength
    for (let j = 0; j < pairs; j++) for (const w of [-1, 1]) { const t = mix(cacao ? 0.45 : 0.25, 1, j / (pairs - 1)), e = b.at(t), o = mul(side, w), dir = add(mul(o, 1 - 0.45 * t), add(mul(e.y, 0.45 + 0.5 * t), [0, cacao ? -0.35 : 0.12, 0])), young = t > 0.99; on(m, e)
      glossy(aim(mad(e.p, o, e.r * 0.8), dir), LL * (1 - 0.25 * t) * rng.range(0.88, 1.12), { phase: e.phase + j * 0.09, curl: cacao ? 0.9 : 0.75, lit: young ? 0.6 : 0.2, edge: young ? 0.35 : 0, colour: (v, x) => (young ? pal.discAt(0.45 + 0.4 * v) : pal.leafAt(clamp(0.08 + 0.25 * v + 0.12 * Math.abs(x) + (i % 3) * 0.03))) }) }
    m.markRole(from, 2)
    if (!cacao) { const f2 = m.n, r = H * 0.0165 * g.tipSize; for (let j = 0; j < pairs - 1; j++) { const e = b.at(mix(0.2, 0.86, j / (pairs - 1))), k = Math.max(2, ctx.count(6)); for (let c = 0; c < k; c++) { const o = out(e, c / k * TAU + j), dir = add(o, [0, 0.1, 0]), ripe = rng.next(); on(m, e)
      if (ripe > 0.45) lamp(ctx, m, mad(e.p, o, e.r * 0.7), dir, r * rng.range(0.85, 1.1), { shell: blend(pal.disc, pal.rim, ripe * 0.4), seed: pal.tip, light: 1, phase: e.phase, sides: 9, kernel: 0.5 }); else nub(ctx, m, mad(e.p, o, e.r * 0.7), dir, r * mix(0.6, 0.9, ripe * 2), 'ball', { sides: 8, colour: v => blend(pal.top, pal.disc, ripe * 1.8 * v), light: 0.12, gloss: 0.9, phase: e.phase }) } } m.markRole(f2, 4) }
  })
  if (cacao) { // pods straight out of the bark, each ribbed, clear at the grooves, with a lit pulp and rows of beans behind
    const n = Math.max(4, ctx.count(Math.round(9 * g.tipSize))), from = m.n
    for (let i = 0; i < n; i++) { const e = trunk.at(mix(0.16, 0.9, (i + 0.5) / n)), a = i * 2.4 + 0.5, o = out(e, a), L = H * 0.115 * g.tipSize * rng.range(0.75, 1.15), dir = add(mul(o, 0.5), [0, -1, 0]), p = add(mad(e.p, o, e.r * 0.85), [0, 0.01 * H, 0]), ripe = (i * 0.618) % 1, C = blend(pal.disc, pal.rim, ripe * 0.5)
      on(m, e); nub(ctx, m, mad(e.p, o, e.r * 0.8), add(mul(o, 1), [0, -0.4, 0]), L * 0.1, [[0.4, 0], [0.3, 1], [0.5, 1.8]], { colour: pal.stemAt(0.3), phase: e.phase }); const c = add(mad(e.p, o, e.r * 0.8 + L * 0.16), [0, -L * 0.05, 0])
      on(m, e); nub(ctx, m, c, dir, L, [[0.05, 0], [0.2, 0.05], [0.31, 0.25], [0.33, 0.5], [0.25, 0.78], [0.08, 0.97], [0, 1.04]], { sides: ctx.sides(30), section: (t, v) => 1 + 0.13 * Math.cos(t * 5) * Math.sin(Math.PI * v), colour: v => blend(deeper(C, 0.08), C, v), light: v => 0.12 + 0.2 * v, sway: L * 0.05, along: 1, phase: e.phase, gloss: 0.8 })
      for (let k = 0; k < 5; k++) { const b = (k + 0.5) / 5 * TAU; for (let q = 0; q < Math.max(2, ctx.count(6)); q++) { const v = mix(0.2, 0.84, q / 5), F = frame(c, dir), pr = L * 0.3 * Math.sin(Math.PI * clamp(v * 0.95 + 0.06)) ** 0.7 * 0.9, r = add(mul(F.x, Math.cos(b)), mul(F.z, Math.sin(b))); on(m, e); nub(ctx, m, add(mad(c, F.y, L * v), mul(r, pr)), r, L * 0.022, 'ball', { sides: 6, colour: pal.tip, light: 1, glow: pal.glow2, sway: L * 0.05, along: v, phase: e.phase }) } } }
    m.markRole(from, 4)
    // The small star flowers sit on the bark too.
    const f3 = m.n; for (let i = 0; i < ctx.count(9); i++) { const e = trunk.at(rng.range(0.2, 0.95)), o = out(e, rng.range(0, TAU)); on(m, e); flower(ctx, m, frame(mad(e.p, o, e.r), add(o, [0, 0.3, 0])), H * 0.022, { rings: [{ n: 5, open: 1, curl: 0.5, w: v => 0.22 * bell(v, 0.5, 0.5) }], eye: 0.25, colour: () => pal.rim, phase: e.phase }) } m.markRole(f3, 3)
  }
}

/** SYRUPCANES: jointed canes with clear barrels between the joints, each filled to its own level with lit syrup. */
export function buildCane(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 3, 14)), a0 = rng.range(0, TAU), R = H * g.girth * 0.42
  for (let i = 0; i < n; i++) {
    const c = ctx.fork('cane' + i), r = c.rng, q = Math.sqrt(i / n), a = a0 + i * 2.39996, d = flat(a), h = H * (0.8 - 0.22 * q) * r.range(0.88, 1.06), far = H * 0.2 * q * mix(0.5, 1.4, g.spread), k = 40, pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k; return [d[0] * (R * 3.6 * q * Math.sqrt(n) * 0.5 + far * u ** 1.7), h * u, d[2] * (R * 3.6 * q * Math.sqrt(n) * 0.5 + far * u ** 1.7)] })
    const joints = Math.round(r.range(7, 10)), rr = R * r.range(0.8, 1.1), phase = (i * 0.173) % 1, at = t => clamp(t) * joints, clear = j => (j + i) % 2 === 1 && j < joints - 2 && j > 0, level = j => 0.35 + 0.6 * ((j * 0.618 + i * 0.37) % 1)
    // The heart of the cane runs its whole length: dark where a barrel is empty, burning up to where it is full.
    const st = stalk(c, m, pts, { r0: rr, r1: rr * 0.42, flex: [0, 0.75], bow: 1.6, phase, sides: 14, tone: [0.08, 0.6], skin: [0.35, 0.7, 0],
      swell: t => { const x = at(t), j = Math.floor(x), u = x - j, ring = Math.exp(-(Math.min(u, 1 - u) ** 2) * 260); return clear(j) ? mix(0.7, 1.16, smooth(0.13, 0.03, Math.min(u, 1 - u))) : 1 + 0.16 * ring - 0.05 * Math.sin(Math.PI * u) },
      colour: t => { const x = at(t), j = Math.floor(x), u = x - j, w = Math.min(u, 1 - u); if (clear(j) && w > 0.08) return u < level(j) ? blend(pal.disc, pal.glow2, 0.35 + 0.3 * u) : deeper(pal.stemAt(0.2), 0.06); return blend(pal.stemAt(0.12 + 0.6 * t), pal.rim, Math.exp(-w * w * 500) * 0.55) },
      glow: t => { const x = at(t), j = Math.floor(x), u = x - j; if (!clear(j) || Math.min(u, 1 - u) < 0.08) return null; return [pal.glow2, u < level(j) ? 0.55 + 0.45 * Math.exp(-((u - level(j)) ** 2) * 300) : 0.04] } })
    for (let j = 1; j < joints - 2; j++) if (clear(j)) { const S = Array.from({ length: 9 }, (_, w) => st.at(mix(j + 0.045, j + 0.955, w / 8) / joints)); m.at().skin(0.86, 0.96, 0.3)
      tube(m, S.map(s => s.p), { keepRoot: true, glass: true, sides: ctx.sides(14), cap: 'none', radius: t => rr * mix(1, 0.42, (j + t) / joints) * (0.98 + 0.12 * Math.sin(Math.PI * t)), paint: t => { const s = S[Math.round(t * 8)]; m.root(s.p, s.y, false).bind(s.flex, phase).flex(0).ink(pal.rim).glow(pal.glow2, 0.05) } })
      for (let b = 0; b < ctx.count(5); b++) { const s = st.at((j + r.range(0.1, level(j))) / joints), o = out(s, r.range(0, TAU)); on(m, s); nub(c, m, mad(s.p, o, s.r * 1.02), o, rr * r.range(0.05, 0.11), 'ball', { sides: 6, colour: pal.tip, light: 0.9, glow: pal.glow, phase }) } }
    // Two ranks of long blades from the upper joints, then the plume.
    const from = m.n, leaves = Math.max(4, Math.round(7 * ctx.fine * g.coverDensity)), turn = r.range(0, TAU)
    for (let l = 0; l < leaves; l++) { const u = l / (leaves - 1), s = st.at(mix(0.5, 1, u)), o = out(s, turn + (l % 2) * Math.PI + 0.5 * u), L = H * 0.36 * g.coverLength * (0.75 + 0.4 * Math.sin(Math.PI * u)); on(m, s); leaf(c, m, aim(mad(s.p, o, s.r * 0.6), add(mul(o, 0.45), mul(UP, 1))), L, { w: v => 0.045 * Math.min(1, v * 9 + 0.4) * (1 - v ** 2.2), curl: 1.7 + 0.7 * g.droop + r.range(-0.2, 0.4), fold: 0.7, veins: 3, nu: 2, nv: 14, lit: 0.45, edge: 0.12, phase: phase + l * 0.07, sway: 0.2, colour: (v, x) => blend(pal.stemAt(0.5 + 0.3 * v), pal.leafAt(0.3 + 0.55 * v), 0.6) }) }
    m.markRole(from, 2)
    if (i % 2 === 0) { const s = st.at(1), f2 = m.n, L = H * 0.24 * g.tipSize, stem = reach(s.p, s.y, L, 10, (t, v) => add(v, mul(d, 0.05))), pl = stalk(c, m, stem, { r0: s.r * 0.5, r1: s.r * 0.08, flex: [s.flex, 1], phase, depth: 1, tone: [0.6, 0.9] }); const N = ctx.count(46)
      for (let b = 0; b < N; b++) { const u = (b + 0.5) / N, e = pl.at(mix(0.22, 1, u)), o = out(e, b * 2.4), l = L * 0.42 * Math.sin(Math.PI * clamp(u * 0.86 + 0.12)) ** 0.7; on(m, e); leaf(c, m, aim(e.p, add(mul(o, 0.6), e.y)), l, { w: v => 0.055 * (1 - 0.6 * v) * (1 + 0.7 * Math.sin(v * 30) ** 2), curl: 0.9, nu: 1, nv: 5, soft: 0.95, lit: 0.3, edge: 0.3, phase: phase + u, sway: 0.25, colour: v => pal.discAt(0.55 + 0.45 * v) }) } m.markRole(f2, 3) }
  }
}

/** CORKWELLS: a rosette carried on its own corkscrew traps. */
export function buildCork(ctx, m) {
  const { g, rng, height: H, pal } = ctx, n = Math.round(clamp(g.arms, 3, 7)), a0 = rng.range(0, TAU), top = H * mix(0.5, 0.62, rng.next()), hub = [0, top, 0], R = H * g.girth * 0.5, turns = 5 + 3 * g.swirl
  // The hub is a bulb of wells: a ribbed, belted body the legs leave from.
  const legs = []
  for (let i = 0; i < n; i++) {
    const a = a0 + i / n * TAU + rng.range(-0.15, 0.15), d = flat(a), far = H * mix(0.2, 0.42, g.spread) * rng.range(0.85, 1.15), fork = rng.range(0.42, 0.56), phase = (0.2 + i * 0.1) % 1
    const axis = u => [d[0] * far * Math.sin(u * 1.5) , top * (1 - u ** 1.25) , d[2] * far * Math.sin(u * 1.5)], upper = Array.from({ length: 13 }, (_, j) => { const u = j / 12 * fork, p = axis(u); return [p[0], p[1] + H * 0.05 * Math.sin(Math.PI * j / 12), p[2]] })
    const wall = (t, A) => 1 + 0.1 * Math.cos(A * 2 + t * 40)
    const up = stalk(ctx, m, upper, { r0: R * 1.1, r1: R * 0.7, flex: [0.12, 0.04], phase, sides: 14, tone: [0.4, 0.3], depth: 1, section: (A, t) => wall(t, A), glow: (t, A) => [pal.glow, 0.3 * Math.max(0, Math.sin(t * 60)) ** 6] })
    legs.push(up)
    // It parts in two, and each arm is a corkscrew with a slit that winds round it, lit from inside: prey walks in at the bottom.
    const s = up.at(1)
    for (const w of [-1, 1]) {
      const b = a + w * 0.55, e = flat(b), foot = [s.p[0] + e[0] * far * 0.62, 0, s.p[2] + e[2] * far * 0.62], k = Math.round(turns * 14), pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k, c = turns * TAU * u * w, rad = R * 1.5 * smooth(0, 0.12, u) * (1 - 0.35 * u) * g.coil3, x = flat(b), z = flat(b + 1.57), y = mix(s.p[1], R * 0.4, u ** 0.95); return [mix(s.p[0], foot[0], u ** 0.8) + (x[0] * Math.cos(c) + z[0] * Math.sin(c)) * rad, y + 0, mix(s.p[2], foot[2], u ** 0.8) + (x[2] * Math.cos(c) + z[2] * Math.sin(c)) * rad] })
      stalk(ctx, m, pts, { r0: R * 0.72, r1: R * 0.5, flex: [0.04, 0], phase, sides: 10, tone: [0.35, 0.05], depth: 2, colour: (t, A) => { const slit = smooth(0.86, 0.97, Math.cos(A - 0.6)); return blend(blend(pal.stemAt(0.42 - 0.3 * t), pal.rim, 0.25 * Math.max(0, Math.cos(A * 1 + 2.4))), pal.glow2, slit * 0.8) }, glow: (t, A) => [pal.glow2, smooth(0.84, 0.97, Math.cos(A - 0.6)) * (0.55 + 0.45 * Math.sin(t * 90) ** 2)], section: A => 1 - 0.18 * smooth(0.8, 0.98, Math.cos(A - 0.6)) })
      // The mouth at its end: a flared, toothed lip on the ground.
      const p = pts.at(-1), from = m.n; m.bind(0, phase); nub(ctx, m, [p[0], 0.001, p[2]], UP, R, [[1.5, 0], [1.15, 0.22], [0.8, 0.55], [0.62, 0.9], [0.4, 1.05]], { sides: 14, section: (A, v) => 1 + 0.2 * (1 - v) * Math.abs(Math.sin(A * 3.5)), colour: v => blend(pal.disc, pal.stemAt(0.2), v), light: v => 0.7 * (1 - v) ** 2, glow: pal.glow2 }); m.markRole(from, 0)
    }
  }
  m.at(); m.bind(0.12, 0.3); m.root([0, top, 0], UP, false)
  const body = [0, top - R * 1.7, 0]; turned(m, body, UP, R, [[0, 0], [1.2, 0.15], [2.1, 0.9], [2.3, 1.7], [1.9, 2.5], [1.1, 3], [0, 3.1]], { sides: ctx.sides(28), section: (A, v) => 1 + 0.07 * Math.cos(A * n * 2) * Math.sin(Math.PI * v), paint: v => { m.root([0, top, 0], UP, false).flex(0).skin(0.5, 0.7).ink(pal.stemAt(0.25 + 0.4 * v), 0.6 + 0.4 * v).glow(pal.glow, 0.25 * Math.sin(v * 9) ** 8 * ctx.lit) } })
  // Spoon leaves in three rings, wet, the inner ones lit.
  const from = m.n, N = ctx.count(Math.round(26 * g.coverDensity)); for (let i = 0; i < N; i++) { const q = i / N, a = i * 2.39996, d = flat(a), L = H * mix(0.27, 0.11, q) * g.coverLength; m.bind(0.12, 0.3); m.flex(0); leaf(ctx, m, aim([d[0] * R * (1.7 - q), top + R * (0.5 + 0.9 * q), d[2] * R * (1.7 - q)], add(d, [0, mix(0.12, 1.5, q ** 1.4), 0])), L, { w: v => 0.05 + 0.26 * smooth(0.25, 0.75, v) * (1 - smooth(0.78, 1.02, v)) ** 0.5, curl: mix(0.9, 0.2, q), cup: 0.9, fold: 0, soft: 0.8, gloss: 0.95, lit: 0.3, edge: 0.15 + 0.4 * q, nu: 4, nv: 9, phase: 0.3 + q, sway: 0.05, colour: (v, x) => pal.leafAt(clamp(0.18 + 0.3 * v + 0.3 * q + 0.1 * Math.abs(x))) }) } m.markRole(from, 2)
  // Lipped, spurred flowers on wires.
  const nf = Math.max(1, Math.round(1 + 2.2 * g.tipSize)); for (let i = 0; i < nf; i++) { const a = a0 + i * 2.4, d = flat(a), q = reach([d[0] * R * 0.4, top + R * 1.2, d[2] * R * 0.4], add(UP, mul(d, 0.12)), (H - top) * (0.98 - 0.17 * i), 12, (t, v) => add(v, mul(d, 0.03 + 0.05 * t))), s = stalk(ctx, m, q, { r0: R * 0.2, r1: R * 0.09, flex: [0.12, 0.8], phase: 0.3 + i * 0.2, tone: [0.5, 0.8], depth: 1 }), e = s.at(1), f2 = m.n; on(m, e); flower(ctx, m, frame(e.p, add(mul(d, 1), [0, 0.5, 0]), UP), H * 0.1 * g.tipSize, { spin: 1.57, rings: [{ n: 5, open: 1.1, curl: 0.55, w: v => 0.36 * bell(v, 0.55, 0.35) }], eye: 0.22, phase: e.phase, edge: 0.4 }); on(m, e); nub(ctx, m, e.p, add(mul(d, -0.6), [0, -1, 0]), H * 0.022, [[0.5, 0], [0.42, 1], [0.2, 2.4], [0, 3.2]], { colour: v => pal.discAt(0.6 - 0.4 * v), light: v => 0.6 * v, phase: e.phase }); m.markRole(f2, 3) }
}
