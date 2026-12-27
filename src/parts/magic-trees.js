// The trees of the folklore families: a trunk that is a doorway, a willow that keeps the lights that passed, a tree of wands, one that
// throws its shadow at the sun, one that hangs from a floating stone, one whose notes can be seen, and one that bears itself in pears.
import { Grower } from '../core/skeleton.js'
import { ROLE } from '../motion.js'
import { add, blade, bolt, bump, clamp, cord, cross, curve, dim, dist, dot, fbm, flat, frame, frames, GOLDEN, hold, layShade, LEAF, lerp, letter, mad, mix, mul, noise, norm, orb, own, perp, placeOf, polar, rich, rotate, shade, smooth, star, sub, surface, TAU, tube, UP, vista, wood, write } from './magic-kit.js'

const { sin, cos, PI, min, max, abs } = Math
const bark = ctx => { const { pal } = ctx; return { dark: dim(pal.base, 0.35), pale: rich(lerp(pal.stem, pal.top, 0.55), 0.55, 0.95) } }
const bindOf = n => [n.flex, n.phase]
/** Roots over the ground in the colours of the trunk: gnarled, dipping under and coming up, forked once or twice. */
const feet = (ctx, m, { n, r0, reach, centre = [0, 0, 0], a0 = 0, keep = 0 }) => {
  const { dark, pale } = bark(ctx), rng = ctx.fork('feet' + centre[0].toFixed(2)).rng, run = (p, d, L, w, deep) => {
    const N = ctx.k(11, 6), P = [], ph = rng.range(0, 6), kn = rng.range(3, 5); let q = p, dir = d
    for (let i = 0; i <= N; i++) { const t = i / N, r = w * (1 - t) ** 0.85 + w * 0.05; P.push({ p: [q[0], (deep ? r * 0.35 : mix(r0 * 0.75, r * 0.35, smooth(0, 0.22, t))) + r * 0.7 * max(0, sin(t * kn + ph)) * smooth(0.1, 0.3, t) - r * 0.5 * t, q[2]], r, flex: 0, phase: 0.3 }); dir = norm(rotate(dir, UP, rng.range(-0.34, 0.34))); q = mad(q, dir, L / N) }
    wood(ctx, m, P, { sides: 10, dense: 1.6, ridges: 5, deep: 0.3, twist: 0.5, dark, pale, depth: 2 })
    if (deep < 2) for (let k = 0; k < (deep ? 1 : 2); k++) { const i = rng.int(3, 6), b = P[min(N - 1, i)]; run([b.p[0], 0, b.p[2]], norm(rotate(d, UP, (k ? -1 : 1) * rng.range(0.5, 1))), L * rng.range(0.35, 0.55), b.r * 0.7, deep + 1) }
  }
  for (let i = 0; i < n; i++) { const a = keep ? a0 + ((i + 0.5) / n - 0.5) * 2.7 + rng.range(-0.15, 0.15) : a0 + (i + rng.range(-0.3, 0.3)) / n * TAU; run(add(centre, polar(a, r0 * 0.55)), polar(a, 1), reach * rng.range(0.7, 1.2), r0 * rng.range(0.3, 0.46), 0) }
}
/** Boughs that fork from a node: limbs drawn as bark, their tips returned for whatever grows there. */
function boughs(ctx, m, G, start, dir, L, r, { levels = 2, forks = [2, 3], open = 0.7, rise = 0.2, wander = 0.5, thin = 0.55, short = 0.7, look = {}, depth = 1, steps = 8, leaders = 1 } = {}) {
  const rng = G.rng, tips = [], go = (from, d, l, w, k) => {
    const last = k >= levels, limb = G.limb(from.p, d, l * rng.range(0.85, 1.15), { r0: w, r1: last ? w * 0.16 : w * thin, steps, wander, rise, depth: depth + k, from, tip: last })
    if (last) { tips.push(limb); return }
    const n = rng.int(...forks), a0 = rng.range(0, TAU), e = limb.nodes.at(-1)
    for (let i = 0; i < n; i++) { const tilt = open * rng.range(0.65, 1.2) * (i < leaders ? 0.55 : 1), a = a0 + i / n * TAU + rng.range(-0.35, 0.35), x = perp(limb.dir), z = cross(limb.dir, x); go(e, norm(add(mul(limb.dir, cos(tilt)), mul(add(mul(x, cos(a)), mul(z, sin(a))), sin(tilt)))), l * short, w * thin * rng.range(0.85, 1), k + 1) }
  }
  go(start, dir, L, r, 0); return tips
}

/** DOORWAY TREE. Two braided legs that cross over an empty arch and go on as the crown. The arch holds a painted far-off place. */
export function doorway(ctx, m) {
  const { g, rng, pal, height: H } = ctx, W = H * mix(0.24, 0.34, g.doorWide), T = H * mix(0.44, 0.54, g.doorTall), lean = (g.lean - 0.5) * 0.18 * W, peak = mix(0.62, 1.05, g.arch), nO = 36
  // The arch: x across, y up, z the way through. s 0 left foot .. 1 right foot over the top.
  const open = s => { const a = s * PI, c = cos(a), k = sin(a), belly = 1 + 0.12 * sin(k * PI); return [-Math.sign(c) * abs(c) ** peak * W / 2 * belly + lean * k * k, T * k ** 0.92, 0] }
  const outline = Array.from({ length: nO + 1 }, (_, i) => open(i / nO)), R = H * 0.034 * g.girth / 0.08, { dark, pale } = bark(ctx), light = pal.glow, G = new Grower(ctx.fork('crown').rng, g)
  const strands = Math.round(g.arms), roomy = [], ends = []
  for (const side of [0, 1]) for (let i = 0; i < strands; i++) {
    const a0 = i / strands * TAU + side * 0.7, turn = (side ? -1 : 1) * mix(3.2, 6.2, g.braid), r0 = R * rng.range(0.62, 0.95), over = rng.range(0.03, 0.15), P = [], N = 22
    for (let j = 0; j <= N; j++) {
      const t = j / N * (0.5 + over), s = side ? 1 - t : t, o = open(clamp(s, 0.004, 0.996)), q = open(clamp(s + 0.01, 0, 1)), p = open(clamp(s - 0.01, 0, 1)), tan = norm(sub(q, p)), nor = [-tan[1], tan[0], 0], u = j / N, fat = mix(1.5, 0.95, u) * R, a = a0 + turn * u, splay = 1 + 1.9 * Math.exp(-u * 9)
      const out = fat * (1.25 + cos(a) * 0.92) * (1 + (splay - 1) * 0.55) + r0 * 0.7
      P.push([o[0] + nor[0] * out, max(0.0, o[1] + nor[1] * out * smooth(0, 0.12, u)), sin(a) * fat * 1.05 * splay])
    }
    // Over the top each strand leaves the arch on the far side and climbs into the crown.
    const e = P.at(-1), d = norm(sub(e, P.at(-3))), up = norm([d[0] * 0.9 + rng.range(-0.25, 0.25), 0.6 + rng.range(0, 0.3), d[2] + rng.range(-0.75, 0.75)]), far = H - T, more = far * rng.range(0.2, 0.34)
    for (const [k, w] of [[0.3, 0.6], [0.7, 0.25], [1, 0]]) P.push(add(e, mul(norm(add(mul(d, w), mul(up, 1 - w))), more * k)))
    const n = P.length - 1, nodes = P.map((p, j) => ({ p, r: r0 * mix(1.35, 0.72, j / n), flex: 0.55 * (j / n) ** 2, phase: 0.3 + side * 0.18 + i * 0.03 }))
    wood(ctx, m, nodes, { sides: 13, dense: 1.6, ridges: 5, deep: 0.24, twist: 0.8, dark, pale, lit: 0.55, light, cap: 'round', flare: 0.6, lobes: 3 })
    ends.push({ node: nodes.at(-1), dir: norm(sub(P.at(-1), P.at(-2))), r: r0 * 0.72 })
  }
  // The crown.
  const tips = []
  for (const e of ends) { const node = { ...e.node, len: 0, r: e.r }; const T0 = boughs(ctx, m, G, node, norm(add(e.dir, [0, 0.12, 0])), (H - T) * 0.42, e.r, { levels: 2, forks: [2, 3], open: 0.9, rise: 0.02, wander: 0.7, short: 0.78, steps: 7 }); tips.push(...T0) }
  for (const l of G.limbs) { l.nodes.forEach(q => { q.flex = clamp(0.55 + 0.45 * q.len / ((H - T) * 1.1)) }); wood(ctx, m, l.nodes, { sides: l.depth > 2 ? 6 : 8, dense: 1.3, ridges: 4, deep: 0.16, dark, pale, from: 0.5, depth: l.depth }) }
  // Leaves in hanging sprays, and a seed of light under each.
  const leafFrom = m.n, L = H * 0.042 * g.coverLength, r2 = ctx.fork('leaves').rng, c0 = rich(pal.stem, 0.36), c1 = rich(pal.disc, 0.66)
  for (const l of G.limbs.filter(q => q.depth > 1)) for (let i = 0, n = ctx.count(24 * g.coverDensity * (l.depth > 2 ? 1 : 0.6)); i < n; i++) {
    const q = G.at(l, 0.2 + 0.8 * (i + r2.next()) / n), a = i * GOLDEN + l.nodes[0].phase * 9, side = add(mul(perp(q.dir), cos(a)), mul(cross(q.dir, perp(q.dir)), sin(a))), d = norm(add(add(mul(side, 0.8), mul(q.dir, 0.5)), [0, -0.35 - 0.5 * r2.next(), 0])), f = clamp(0.55 + 0.45 * q.len / ((H - T) * 1.1)), k = r2.next()
    blade(ctx, m, mad(q.p, side, q.r * 0.6), d, UP, L * r2.range(0.7, 1.25), { shape: LEAF.lens, wide: 0.62, nu: 2, nv: 5, curl: 0.5, c0: lerp(c0, c1, k * 0.4), c1: lerp(c1, rich(pal.glow2, 0.7), k * 0.5), edge: rich(pal.rim, 0.8), vein: k > 0.72 ? 0.55 : 0.06, rim: 0.12, stem: [f, q.phase], phase: r2.next(), flex: 0.2 })
  }
  m.markRole(leafFrom, ROLE.LEAF)
  const seedFrom = m.n, lamps = []
  tips.forEach((l, i) => { if (i % 2 || lamps.length > 13) return; const e = l.nodes.at(-1), h = H * rng.range(0.04, 0.13), b = [e.flex, e.phase], end = add(e.p, [0, -h, 0]); cord(ctx, m, [e.p, add(e.p, [H * 0.004, -h * 0.5, 0]), end], H * 0.0011, { color: pal.thread, bind: b, sides: 4, flex: h * 0.35, phase: e.phase }); const s = H * rng.range(0.008, 0.013); orb(ctx, m, end, s, { tall: 1.5, nu: 8, nv: 7, bind: b, flex: { p: e.p, amount: h * 0.35, phase: e.phase }, paint: (d, p, h2) => m.skin(0.9, 0.7).ink(pal.tip, 1).glow(lerp(pal.glow2, [1, 1, 1], 0.35), 0.5 + 0.2 * h2) }); lamps.push(end) })
  m.markRole(seedFrom, ROLE.FRUIT)
  // The lip of the doorway: a bright inlay, and letters cut into both faces of the wood.
  const lip = Array.from({ length: 49 }, (_, i) => open(clamp(i / 48, 0.004, 0.996)))
  cord(ctx, m, lip, R * 0.16, { color: pal.tip, light, glow: 0.95, sides: 6, bind: [0, 0.3], stem: true, cap: 'point' })
  const runes = ctx.fork('runes').rng, nR = 15
  for (let i = 0; i < nR; i++) for (const z of [1, -1]) { const s = mix(0.09, 0.91, (i + 0.5) / nR), o = open(s), q = sub(open(s + 0.01), open(s - 0.01)), tan = norm(q), nor = [-tan[1], tan[0], 0], up = mul(tan, s < 0.5 ? 1 : -1), h = R * 1.15, out = R * 0.95, p = add(add(o, mul(nor, out)), [0, 0, z * R * 1.9]); write(ctx, m, letter(runes), p, norm(cross(up, [0, 0, z])), up, [0, 0, z], h, { color: pal.tip, light, glow: 0.9, thick: 0.075, bind: [0.02, 0.3] }) }
  // The step: flat roots worn into a sill.
  const footFrom = m.n
  for (const s of [-1, 1]) feet(ctx, m, { n: 5, r0: R * 2.1, reach: H * 0.3, centre: [s * (W / 2 + R * 1.6), 0, 0], a0: s > 0 ? 0 : PI, keep: s })
  for (let i = 0; i < 4; i++) { const z = (i - 1.5) * R * 1.5, w = W * 0.56; wood(ctx, m, [-1, -0.6, 0, 0.6, 1].map((x, j) => ({ p: [x * w, R * (0.16 + 0.1 * sin(i * 2 + j)), z + R * 0.35 * sin(j * 1.7 + i)], r: R * 0.42, flex: 0, phase: 0.3 })), { sides: 7, ridges: 4, dark, pale }) }
  void footFrom
  // The other place, on a sheet between the legs. The dial `veil` clears it away for a live view (createPortal lays its own over it).
  const place = ctx.once('place', r => placeOf(ctx, r))
  if (g.veil > 0.5) {
    const nu = ctx.k(74, 20), nv = ctx.k(96, 26); hold(m, [0, 0, 0], UP, false); m.bind(0, 0.3).flex(0).skin(0.9, 0.7, 0)
    surface(m, nu, nv, (u, v) => { const s = clamp(v * 0.5, 0.002, 0.5), a = open(s), b = open(1 - s), q = u * 2 - 1, r = Math.hypot(q, 1 - v); return [mix(a[0], b[0], u), a[1], R * 0.07 * sin(r * 21) * (1 - r * 0.6)] }, { thin: true, paint: (u, v, p) => {
      const c = vista(place, p[0] / T, p[1] / T), s = clamp(v * 0.5, 0.002, 0.5), hw = abs(open(1 - s)[0] - open(s)[0]) / 2, edge = min((1 - abs(u * 2 - 1)) * hw, (1 - v) * T * 0.5 + (1 - abs(u * 2 - 1)) * hw) / W, e = bump(edge, 0.045), sw = 0.5 + 0.5 * sin(Math.atan2(p[1] - T * 0.45, p[0]) * 3 + Math.hypot(p[0], p[1] - T * 0.45) / W * 13), f = bump(edge, 0.16) * sw * 0.55
      const k = [0, 1, 2].map(i => clamp(c[i] * (1 - e) + light[i] * (e + f * 0.6))); m.ink(dim(k, 0.45), 1).glow(k, clamp(c[3] + e * 0.4 + f * 0.3))
    } })
  }
  ctx.body = { magic: { rule: 'portal', o: [0, 0, 0], x: [1, 0, 0], y: UP, z: [0, 0, 1], outline: outline.map(p => [p[0], p[1]]), width: W, tall: T, thick: R * 0.24, place, light, lamps } }
  void roomy
}

/** MEMORY WILLOW. Curtains of leaves, and across them the lit track of something that once went by. */
export function willow(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), G = new Grower(rng, g), r = H * g.girth, bow = rng.range(0, TAU)
  const trunk = G.limb([0, 0, 0], norm([cos(bow) * g.lean * 0.6, 1, sin(bow) * g.lean * 0.6]), H * 0.5, { r0: r, r1: r * 0.62, steps: 12, wander: 0.55, rise: 0.4, tip: false }), tips = [], n = Math.round(g.arms)
  for (let i = 0; i < n; i++) { const a = bow + (i + rng.range(-0.25, 0.25)) / n * TAU, from = G.at(trunk, i ? rng.range(0.72, 1) : 1); tips.push(...boughs(ctx, m, G, from, norm(add(polar(a, 0.75 * mix(0.6, 1.2, g.spread)), [0, 0.95, 0])), H * 0.24, r * 0.46, { levels: 2, open: 0.75, rise: -0.05, wander: 0.55, short: 0.82, steps: 7 })) }
  G.done()
  for (const l of G.limbs) wood(ctx, m, l.nodes, { sides: l.depth ? (l.depth > 2 ? 6 : 9) : 22, dense: l.depth ? 1.4 : 2.4, ridges: l.depth ? 4 : 9, deep: l.depth ? 0.16 : 0.3, twist: 1.5, flare: l.depth ? 0 : 0.9, lobes: 6, dark, pale, lit: l.depth ? 0 : 0.35, light: pal.glow2, depth: l.depth })
  feet(ctx, m, { n: 7, r0: r * 1.25, reach: H * 0.32 })
  // The track: a line that rose and fell as it went round the tree, some of it twice.
  const track = ctx.once('track', q => ({ y: q.range(0.3, 0.42), a: q.range(0.05, 0.11), k: q.int(2, 3), p: q.range(0, TAU), from: q.range(0, TAU), y2: q.range(0.52, 0.62) })), at = (a, y) => { const w = ((a - track.from) % TAU + TAU) % TAU / TAU, h = track.y + track.a * sin(a * track.k + track.p), h2 = track.y2 + track.a * 0.6 * sin(a * 2 + track.p * 2); return max(bump(y / H - h, 0.045) * (0.25 + 0.75 * w), bump(y / H - h2, 0.028) * 0.75 * (1 - w)) }
  const from = m.n, r2 = ctx.fork('curtain').rng, spots = []; for (const l of G.limbs) if (l.depth >= 1) for (let k = 0, c = l.depth > 2 ? 5 : l.depth > 1 ? 3 : 1; k < c; k++) spots.push(G.at(l, mix(0.35, 1, (k + r2.next()) / c)))
  const want = ctx.detail >= 0.9 ? spots.length : ctx.count(spots.length * 1.6), gold = own(ctx, '#ffd27a', pal.glow2, 0.35)
  for (const q of spots.slice().sort((a, b) => b.p[1] - a.p[1] || a.len - b.len).filter((_, i, A) => i % max(1, Math.round(A.length / min(A.length, want))) === 0)) {
    const drop = min(q.p[1] * r2.range(0.72, 0.97), H * r2.range(0.4, 0.7) * g.coverLength), out = norm([q.p[0], 0, q.p[2]]), N = max(5, Math.round(drop / H * 26)), P = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return add(q.p, [out[0] * H * 0.05 * sin(t * 2.6) + H * 0.008 * sin(t * 9 + q.phase * 40), -drop * t, out[2] * H * 0.05 * sin(t * 2.6) + H * 0.008 * cos(t * 8 + q.phase * 31)]) }), b = [clamp(q.flex ?? 0.8, 0, 1), q.phase], sway = drop * 0.16, ph = r2.next()
    b[0] = 0.85; cord(ctx, m, P, H * 0.0016, { color: lerp(pal.stem, pal.top, 0.5), sides: 3, taper: 0.4, bind: b, flex: sway, phase: ph, cap: 'point' })
    const L = H * 0.03, every = ctx.detail > 0.6 ? 1 : 2
    for (let i = 1; i <= N * 2; i += every) { const t = i / (N * 2), f = t * N, j = min(N - 1, Math.floor(f)), p = lerp(P[j], P[j + 1], f - j), a = i * 2.4 + ph * 9, d = norm([cos(a) * 0.55, -0.9, sin(a) * 0.55]), hot = at(Math.atan2(p[2], p[0]), p[1]), c = lerp(rich(lerp(pal.top, pal.disc, 0.2 + 0.8 * t), 0.62), gold, hot * 0.7); hold(m, q.p, [0, -1, 0]); blade(ctx, m, p, d, out, L * r2.range(0.8, 1.2) * mix(1.1, 0.7, t), { shape: LEAF.lance, wide: 0.5, nu: 2, nv: 3, curl: 0.35, c0: lerp(pal.stem, c, 0.6), c1: c, edge: rich(pal.rim, 0.75), all: hot, vein: 0.12, light: hot > 0.1 ? gold : pal.glow, stem: b, phase: ph, flex: 0.1 })
      // A leaf hangs from its strand, so it swings by the strand's own swing at that height.
      for (let v = m.n - 1, e = m.n; v >= 0 && v >= e - (ctx.k(3, 3) + 1) * (ctx.k(2, 2) + 1); v--) { m.bindA[v * 4 + 2] = sway; m.skinA[v * 4 + 3] = t; m.rootA[v * 7] = q.p[0]; m.rootA[v * 7 + 1] = q.p[1]; m.rootA[v * 7 + 2] = q.p[2] } }
  }
  m.markRole(from, ROLE.LEAF)
  ctx.body = { magic: { rule: 'memory', tall: H, light: gold } }
}

/** WANDWOOD. Straight tapered wands on a crooked frame, every one leaning the same way, their tips spitting at each other. */
export function wands(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), G = new Grower(rng, g), r = H * g.girth, aim = g.aim * TAU, to = norm([cos(aim), 0.42, sin(aim)]), bone = own(ctx, '#e6d8bd', pal.top, 0.35)
  const stems = Math.max(1, Math.round(g.arms / 3)), tips = []
  for (let i = 0; i < stems; i++) { const a = i / stems * TAU + rng.range(0, 1), trunk = G.limb(polar(a, i ? r * 0.9 : 0), norm(add(polar(a, stems > 1 ? 0.35 : 0.1), UP)), H * rng.range(0.24, 0.34), { r0: r * (i ? 0.75 : 1), r1: r * 0.55, steps: 8, wander: 0.9, tip: false }); const n = Math.round(g.arms / stems) + 1; for (let k = 0; k < n; k++) { const b = a + k / n * TAU + rng.range(-0.3, 0.3), q = G.at(trunk, rng.range(0.6, 1)); tips.push(...boughs(ctx, m, G, k ? q : trunk.nodes.at(-1), norm(add(polar(b, 0.95), [0, 0.7, 0])), H * 0.17, r * 0.42, { levels: 1, forks: [2, 3], open: 0.8, rise: 0.4, wander: 1.1, short: 0.75, steps: 7 })) } }
  G.done(); for (const l of G.limbs) wood(ctx, m, l.nodes, { sides: l.depth ? 8 : 16, dense: 1.8, ridges: 5, deep: 0.3, twist: 2.6, flare: l.depth ? 0 : 0.8, dark, pale: lerp(pale, bone, 0.4), lit: 0.3, light: pal.glow, depth: l.depth })
  feet(ctx, m, { n: 6, r0: r * 1.3, reach: H * 0.22 })
  // Wands: a carved grip, a long clean taper, a splinter of light at the end.
  const ends = [], bases = [], r2 = ctx.fork('wands').rng, plan = ctx.once('wand', q => ({ knots: q.int(2, 4), spiral: q.range(1.5, 4), gem: q.pick(['ember', 'drop', 'star']) }))
  for (const l of tips) for (let k = 0; k < 2; k++) {
    const q = k ? G.at(l, r2.range(0.5, 0.8)) : { ...l.nodes.at(-1), dir: l.dir }, L = H * r2.range(0.2, 0.3) * (k ? 0.75 : 1) * g.coverLength, d = norm(add(to, mul(r2.dir(), 0.16))), w = H * 0.0085, start = norm(add(q.dir, d)), P = Array.from({ length: 17 }, (_, i) => { const t = i / 16; return add(add(q.p, mul(start, L * 0.12 * sin(min(1, t * 3) * PI / 2))), mul(d, L * smooth(0, 1, t) * 0.3 + L * t * 0.7)) }), b = [0.8, q.phase]
    hold(m, q.p, start); m.bind(...b).skin(0.25, 0.75)
    tube(m, P, { sides: ctx.sides(9), keepRoot: true, cap: 'point', radius: t => w * (mix(1, 0.22, t) + 0.75 * bump(t - 0.06, 0.045) + (t < 0.3 ? 0.38 * abs(sin(t * plan.knots * 10.5)) ** 3 : 0) + 0.3 * bump(t - 0.33, 0.02)), section: (a, t) => 1 + (t < 0.33 ? 0.2 * sin(a * 3 + t * plan.spiral * 40) : 0.05 * sin(a * 2 + t * 20)), paint: (t, a) => { const s = t < 0.33 ? 0.5 + 0.5 * sin(a * 3 + t * plan.spiral * 40) : 1; m.flex(L * 0.05, t, q.phase).ink(lerp(lerp(dark, bone, 0.25 + 0.6 * s), bone, smooth(0.3, 0.6, t)), 0.6 + 0.4 * s).glow(pal.glow, (t < 0.33 ? (1 - s) ** 3 * 0.8 : smooth(0.62, 1, t) * 0.85) * ctx.lit) } })
    const e = P.at(-1); ends.push(e); bases.push(q.p); star(ctx, m, mad(e, d, w * 0.6), H * 0.014, { face: to, up: UP, color: pal.tip, light: pal.glow, bind: b, flex: { p: q.p, amount: L * 0.05, phase: q.phase }, spin: r2.range(0, 1) })
  }
  // A few leaves, so it is a tree and not a rack.
  const from = m.n; for (const l of G.limbs.filter(q => q.depth)) for (let i = 0, n = ctx.count(5 * g.coverDensity); i < n; i++) { const q = G.at(l, r2.range(0.3, 1)), d = norm(add(r2.dir(), add(q.dir, [0, 0.3, 0]))); blade(ctx, m, q.p, d, UP, H * r2.range(0.03, 0.05), { shape: LEAF.spoon, wide: 0.8, c0: pal.stem, c1: pal.disc, edge: pal.rim, vein: 0.35, stem: [q.flex ?? 0.6, q.phase], phase: r2.next(), nv: 6 }) } m.markRole(from, ROLE.LEAF)
  // Sparks between neighbours.
  const r3 = ctx.fork('sparks').rng, used = new Set(); let made = 0
  for (let i = 0; i < ends.length && made < 9; i++) { let b = -1, d = H * 0.24; bases.forEach((e, j) => { const l = dist(e, bases[i]); if (j !== i && l < d && l > H * 0.05 && !used.has(j) && !used.has(i)) { d = l; b = j } }); if (b < 0) continue; used.add(i); used.add(b); made++; bolt(ctx, m, ends[i], ends[b], H * 0.0021, { rng: r3, light: pal.glow, color: pal.tip, bind: [0.8, 0.4] }) }
  ctx.body = { magic: { rule: 'point', aim: [cos(aim), 0, sin(aim)], ends, light: pal.glow } }
}

/** WRONGSHADE. A flat-topped tree whose shadow lies towards the sun, dark as a night sky and full of stars. */
export function wrongshade(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), G = new Grower(rng, g), r = H * g.girth, way = g.shade * TAU, body = m.n
  const trunk = G.limb([0, 0, 0], norm(add(polar(way + PI, g.lean * 0.4), UP)), H * 0.52, { r0: r, r1: r * 0.55, steps: 12, wander: 0.8, rise: 0.3, tip: false }), n = Math.round(g.arms), a0 = rng.range(0, TAU), tips = []
  for (let i = 0; i < n; i++) tips.push(...boughs(ctx, m, G, G.at(trunk, i ? rng.range(0.7, 1) : 1), norm(add(polar(a0 + i / n * TAU, 1.0 * mix(0.7, 1.3, g.spread)), [0, 0.8, 0])), H * 0.25, r * 0.42, { levels: 2, open: 0.6, rise: 0.12, wander: 0.65, short: 0.7, steps: 7 }))
  G.done(); for (const l of G.limbs) wood(ctx, m, l.nodes, { sides: l.depth ? 8 : 18, dense: 1.7, ridges: l.depth ? 4 : 8, deep: 0.26, twist: 1.8, flare: l.depth ? 0 : 1, dark, pale, depth: l.depth })
  // Clouds of leaf in flat layers, pale above and lit along the lower edge.
  const from = m.n, r2 = ctx.fork('cloud').rng, L = H * 0.042 * g.coverLength
  for (const l of tips) { const e = l.nodes.at(-1), R = H * r2.range(0.07, 0.115); for (let i = 0, k = ctx.count(58 * g.coverDensity); i < k; i++) { const q = Math.sqrt((i + 0.5) / k), a = i * GOLDEN, dome = 0.34 * (1 - q * q) + r2.range(-0.05, 0.05), p = add(e.p, [cos(a) * q * R, dome * R, sin(a) * q * R]), d = norm([cos(a) * (0.35 + q), 0.75 - q * 0.9, sin(a) * (0.35 + q)]), c = r2.next(); blade(ctx, m, p, d, UP, L * r2.range(0.75, 1.2), { shape: LEAF.lens, wide: 0.78, nu: 2, nv: 4, curl: 0.55, c0: rich(lerp(pal.stem, pal.top, 0.5 + 0.5 * c), 0.4), c1: rich(lerp(pal.disc, pal.rim, c * 0.7), 0.7), edge: rich(pal.rim, 0.82), vein: 0.05, rim: q > 0.7 ? 0.3 : 0.03, light: pal.glow2, stem: [e.flex, e.phase], phase: r2.next(), flex: 0.16 }) } }
  m.markRole(from, ROLE.LEAF)
  // Its shadow, thrown the wrong way.
  const reach = mix(0.55, 1.05, g.shadeLong), S = shade(m, body, [cos(way) * reach, sin(way) * reach], ctx.k(112, 44)), night = own(ctx, '#0b0a2c'), deep = own(ctx, '#2a1b66', pal.glow2, 0.12), rim = pal.glow, y = H * 0.0022, r3 = ctx.fork('stars').rng, inside = []
  const sf = m.n; m.at().root([0, 0, 0], UP, false).bind(0, 0.3).flex(0).skin(0.1, 0.55, 0.15).thin(false)
  layShade(m, S, y, (x, z, d) => { const f = fbm(x / H * 7, 3.7, z / H * 7, 3), e = 1 - smooth(0, 0.42, d); m.ink(lerp(night, deep, clamp(0.35 + f * 1.1)), 1).glow(lerp(deep, rim, e), clamp(0.12 + 0.35 * max(0, f) + e * 0.6) * (0.5 + 0.5 * ctx.lit)); if (d > 0.9) inside.push([x, z]) })
  for (let i = 0, k = ctx.count(70); i < k && inside.length; i++) { const p = inside[r3.int(0, inside.length - 1)], s = H * 0.0125 * r3.range(0.35, 1) ** 2 * 1.5; star(ctx, m, [p[0], y + s * 0.3, p[1]], s, { face: UP, up: polar(way, 1), color: [1, 1, 1], light: r3.chance(0.3) ? pal.glow2 : [0.9, 0.95, 1], glow: 0.9, bind: [0, r3.next()], spin: r3.range(0, 1.5) }) }
  feet(ctx, m, { n: 7, r0: r * 1.25, reach: H * 0.2 })
  ctx.body = { magic: { rule: 'shadow', way: [cos(way), 0, sin(way)], from: sf } }
}

/** A torn-off piece of ground: flat on top, pointed below, in layers. */
export function islet(ctx, m, c, R, { tall = 0.8, top, side, lit = 0, seed = 1, bind = [0.5, 0.3] } = {}) {
  const { pal } = ctx, s = seed, dark = dim(pal.base, 0.5), rock = side ?? lerp(own(ctx, '#7a6a5c'), pal.stem, 0.2), turf = top ?? rich(pal.disc, 0.5)
  orb(ctx, m, c, R, { nu: R > ctx.height * 0.08 ? 56 : 18, nv: R > ctx.height * 0.08 ? 44 : 14, bind, part: false, relief: (d, a, h) => { const f = fbm(d[0] * 1.7 + s, d[1] * 1.7, d[2] * 1.7, 4), lay = abs(sin((h * 5 + f * 1.4) * PI)) ** 0.5; return h > 0 ? mix(1, 0.4, smooth(0, 1, h)) * (1 + 0.35 * f) : (1 - 0.28 * smooth(0, 1, -h)) * (1 + 0.55 * f + 0.2 * lay + 0.25 * fbm(d[0] * 6 + s, d[1] * 3, d[2] * 6, 3)) }, tall, paint: (d, p, h) => { const f = fbm(d[0] * 1.7 + s, d[1] * 1.7, d[2] * 1.7, 4), lay = abs(sin((h * 5 + f * 1.4) * PI)) ** 0.5, t = smooth(-0.02, 0.2, h + f * 0.4); m.skin(0.05 + t * 0.3, 0.12).ink(lerp(lerp(dark, rock, 0.2 + 0.8 * lay * clamp(0.8 + f)), turf, t), clamp(0.55 + 0.35 * lay + t * 0.3)); const v = lit * smooth(0.25, 0, lay) * (1 - t); v > 0.01 ? m.glow(pal.glow, v) : m.glow() } })
}

/** SKYROOT. A tree growing straight down from a stone that floats, its crown an arm's length from the ground. */
export function skyroot(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), R = H * mix(0.13, 0.19, g.stone), y0 = H * 0.79, G = new Grower(rng, g), r = H * g.girth, b0 = [0.35, 0.4]
  islet(ctx, m, [0, y0, 0], R, { seed: rng.range(0, 40), lit: 0.8, bind: b0 })
  // Roots grip the stone, then reach for the sky.
  const nr = 7; for (let i = 0; i < nr; i++) { const a = (i + rng.range(-0.3, 0.3)) / nr * TAU, up = H * rng.range(0.1, 0.2), P = curve([polar(a, r * 0.4, y0 - R * 0.82), polar(a + 0.15, R * 0.86, y0 - R * 0.52), polar(a + 0.3, R * 1.16, y0 - R * 0.04), polar(a + 0.4, R * 0.98, y0 + R * 0.42), polar(a + 0.6, R * rng.range(0.6, 1.1), y0 + R * 0.4 + up * 0.55), polar(a + 0.9, R * rng.range(0.3, 1.5), y0 + R * 0.4 + up)], 18); wood(ctx, m, P.map((p, j) => ({ p, r: r * 0.5 * (1 - j / 18) ** 0.7 + H * 0.0012, flex: 0.35 + 0.25 * smooth(0.6, 1, j / 18), phase: 0.4 })), { sides: 8, dense: 1.2, ridges: 4, dark, pale, lit: 0.4 }) }
  const trunk = G.limb([0, y0 - R * 0.5, 0], [rng.range(-0.1, 0.1), -1, rng.range(-0.1, 0.1)], H * 0.34, { r0: r, r1: r * 0.6, steps: 10, wander: 0.55, rise: -0.3, tip: false }), n = Math.round(g.arms), tips = []
  for (let i = 0; i < n; i++) tips.push(...boughs(ctx, m, G, G.at(trunk, i ? rng.range(0.6, 1) : 1), norm(add(polar(i / n * TAU + rng.range(-0.2, 0.2), mix(0.7, 1.15, g.spread)), [0, -0.75, 0])), H * 0.19, r * 0.45, { levels: 2, open: 0.7, rise: -0.12, wander: 0.55, short: 0.7, steps: 6 }))
  G.done(); const F = q => 0.4 + 0.6 * (q ?? 0); for (const l of G.limbs) { l.nodes.forEach(q => { q.flex = F(q.flex) }); wood(ctx, m, l.nodes, { sides: l.depth ? 7 : 16, dense: 1.5, ridges: l.depth ? 4 : 7, deep: 0.24, twist: 1.6, dark, pale, lit: 0.25, depth: l.depth }) }
  const from = m.n, r2 = ctx.fork('leaf').rng, L = H * 0.05 * g.coverLength
  for (const l of G.limbs.filter(q => q.depth > 1)) for (let i = 0, k = ctx.count(26 * g.coverDensity); i < k; i++) { const q = G.at(l, 0.2 + 0.8 * (i + 0.5) / k), a = i * GOLDEN, side = add(mul(perp(q.dir), cos(a)), mul(cross(q.dir, perp(q.dir)), sin(a))), d = norm(add(mul(side, 0.9), [0, -0.55, 0])), c = r2.next(); blade(ctx, m, q.p, d, [0, -1, 0], L * r2.range(0.7, 1.2), { shape: LEAF.lens, wide: 0.6, nu: 2, nv: 4, curl: -0.4, c0: rich(pal.stem, 0.35), c1: rich(lerp(pal.disc, pal.rim, c * 0.5), 0.68), edge: rich(pal.rim, 0.8), vein: 0.18, rim: 0.12, stem: [F(q.flex ?? 0.8), q.phase], phase: r2.next(), flex: 0.18 }) }
  m.markRole(from, ROLE.LEAF)
  // Blossoms that open to the ground, and dew that falls up.
  const ff = m.n; tips.forEach((l, i) => { if (i % 2) return; const e = l.nodes.at(-1), b = [e.flex, e.phase], s = H * 0.026; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i, d = norm(add(polar(a, 0.9), [0, -0.75, 0])); blade(ctx, m, e.p, d, UP, s, { shape: LEAF.spoon, wide: 0.9, curl: 0.7, c0: pal.throat, c1: pal.rim, edge: pal.tip, vein: 0.3, rim: 0.25, light: pal.glow2, stem: b, phase: 0.3, nv: 6 }) } star(ctx, m, add(e.p, [0, -s * 0.35, 0]), s * 0.4, { face: [0, -1, 0], up: [1, 0, 0], light: pal.glow2, bind: b }) }); m.markRole(ff, ROLE.FLOWER)
  for (let i = 0, k = ctx.count(34); i < k; i++) { const u = ((i + r2.next()) / k + g.spell) % 1, a = r2.range(0, TAU), q = H * r2.range(0.05, 0.27), s = H * 0.0046 * (1.4 - u) * r2.range(0.7, 1.2) * Math.sqrt(sin(PI * clamp(u * 0.96 + 0.02))); orb(ctx, m, [cos(a) * q, H * u, sin(a) * q], s, { tall: 1.7, nu: 7, nv: 6, axis: UP, bind: [0.4, r2.next()], paint: (d, p, h) => m.skin(0.9, 0.95).ink(pal.tip, 1).glow(pal.glow, 0.45 + 0.35 * h) }) }
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, s = R * rng.range(0.1, 0.24); islet(ctx, m, polar(a, R * rng.range(1.45, 2), y0 + R * rng.range(-0.7, 0.5)), s, { seed: i * 7, bind: b0, tall: 0.9 }) }
  ctx.body = { c: [0, H * 0.5, 0], magic: { rule: 'fall', stone: [0, y0, 0] } }
}

/** CHIMETREE. A leaning candelabrum of bells; each ring of light leaving a mouth is one note, wide for low and tight for high. */
export function chimes(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), G = new Grower(rng, g), r = H * g.girth, plan = ctx.once('bell', q => ({ lobes: q.int(5, 8), flare: q.range(0.5, 1), waist: q.range(0.5, 0.75), frill: q.range(0.04, 0.12) }))
  const trunk = G.limb([0, 0, 0], norm([rng.range(-0.2, 0.2), 1, rng.range(-0.2, 0.2)]), H * 0.72, { r0: r, r1: r * 0.35, steps: 16, wander: 0.75, rise: 0.25, tip: false }), n = Math.round(g.arms), hooks = [], a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) { const t = mix(0.36, 1, i / (n - 1)), q = G.at(trunk, t), a = a0 + i * GOLDEN, L = H * mix(0.36, 0.2, t) * mix(0.8, 1.2, g.spread) * rng.range(0.85, 1.1), l = G.limb(q.p, norm(add(polar(a, 1), [0, 0.75, 0])), L, { r0: q.r * 0.62, r1: r * 0.1, steps: 12, wander: 0.25, bend: [norm(cross(polar(a, 1), UP)), -1.75], depth: 1, from: q }); hooks.push({ l, t, a }) }
  G.done(); for (const l of G.limbs) wood(ctx, m, l.nodes, { sides: l.depth ? 8 : 18, dense: 2, ridges: l.depth ? 4 : 7, deep: 0.24, twist: 2, flare: l.depth ? 0 : 0.9, dark, pale, lit: l.depth ? 0.1 : 0.35, light: pal.glow2, depth: l.depth }); feet(ctx, m, { n: 6, r0: r * 1.25, reach: H * 0.22 })
  const from = m.n, bells = [], r2 = ctx.fork('leaf').rng, metal = own(ctx, '#c98a3a', pal.disc, 0.45), deep = own(ctx, '#4a1f12', pal.base, 0.5), verd = own(ctx, '#3fa08a', pal.rim, 0.4)
  hooks.forEach(({ l, t }, i) => {
    const e = l.nodes.at(-1), b = [e.flex, e.phase], R = min(H * mix(0.082, 0.032, i / (n - 1)) * g.tipSize, max(H * 0.02, (e.p[1] - H * 0.07) / 3.1)), h = R * 2.1, hang = R * rng.range(0.4, 0.95), top = add(e.p, [0, -hang, 0]), ph = rng.next(), swing = hang * 0.7, F = { p: e.p, amount: swing, phase: ph }, col = lerp(pal.glow, pal.glow2, i / (n - 1))
    cord(ctx, m, [e.p, mad(e.p, UP, -hang * 0.5), top], R * 0.045, { color: pale, bind: b, sides: 5, flex: swing, phase: ph })
    // The bell: shoulder, waist, a mouth cut into lobes, drawn out and back in again so it has a lit inside.
    const prof = v => v < 0.12 ? mix(0.04, 0.4, Math.sqrt(v / 0.12)) : mix(0.4, plan.waist, smooth(0.12, 0.6, v)) + plan.flare * 0.5 * smooth(0.55, 1, v) ** 2, lip = (a, v) => 1 + plan.frill * smooth(0.7, 1, v) * cos(a * plan.lobes)
    for (const inside of [0, 1]) { hold(m, e.p, [0, -1, 0]); m.bind(...b); surface(m, ctx.sides(plan.lobes * 5), ctx.k(20, 8), (u, v) => { const a = u * TAU, q = prof(v) * R * lip(a, v) * (inside ? 0.93 : 1), y = v * h * (1 + 0.05 * smooth(0.8, 1, v) * cos(a * plan.lobes)); return [top[0] + cos(a) * q, top[1] - y - (inside ? 0.02 * R * (1 - v) : 0), top[2] + sin(a) * q] }, { loop: true, flip: !!inside === false, paint: (u, v, p) => { const a = u * TAU, band = bump(v - 0.62, 0.025) + bump(v - 0.7, 0.012) + bump(v - 0.16, 0.02), f = fbm(p[0] / R * 2, p[1] / R * 2, p[2] / R * 2, 3); m.flex(swing, 1, ph).skin(0.35, 0.95, 0.25); if (inside) m.ink(lerp(deep, col, 0.5 * v), 0.6).glow(col, 0.25 + 0.75 * smooth(0.2, 1, v)); else m.ink(lerp(lerp(deep, metal, 0.35 + 0.65 * v), verd, clamp(f * 1.6 + 0.12) * 0.75), 0.75 + 0.25 * v).glow(col, clamp(band * 0.9 + smooth(0.95, 1, v)) * ctx.lit) } }) }
    const cl = add(top, [0, -h * 1.02, 0]); cord(ctx, m, [add(top, [0, -h * 0.2, 0]), cl], R * 0.04, { color: metal, bind: b, flex: 0, sides: 4 }); for (let v = m.n - 1; v >= 0 && m.rootA[v * 7 + 1] !== e.p[1]; v--) { m.bindA[v * 4 + 2] = swing; m.skinA[v * 4 + 3] = 1; m.bindA[v * 4 + 3] = ph } orb(ctx, m, cl, R * 0.17, { tall: 1.4, nu: 9, nv: 7, bind: b, flex: F, paint: () => m.skin(0.9, 0.8).ink(pal.tip, 1).glow(col, 1) })
    // Notes, one below the other, wider and fainter as they go.
    const k = 3; for (let j = 0; j < k; j++) { const u = (j / k + g.spell + i * 0.37) % 1, soft = Math.sqrt(sin(PI * clamp(u * 0.96 + 0.02))), drop = min(h * 1.07, cl[1] - H * 0.012), q = R * mix(0.75, 1.95, u), w = R * 0.055 * (1 - u * 0.45) * soft, y = cl[1] - drop * (0.08 + u * 0.9), wob = 2 + (i % 5), pts = Array.from({ length: 37 }, (_, s) => { const a = s / 36 * TAU; return [cl[0] + cos(a) * q, y + R * 0.1 * sin(a * wob + j * 2) * (0.5 + u), cl[2] + sin(a) * q] }); cord(ctx, m, pts, w, { color: dim(col, 0.6), light: col, glow: mix(1, 0.4, u) * soft, sides: 4, bind: b, cap: 'none', soft: 1 }) }
    bells.push({ at: [top[0], top[1] - h, top[2]], r: R, hz: Math.round(220 * 2 ** (i / (n - 1) * 2)), color: col })
    void t
  })
  m.markRole(from, ROLE.FLOWER)
  const lf = m.n; for (const l of G.limbs) for (let i = 0, k = ctx.count((l.depth ? 13 : 9) * g.coverDensity); i < k; i++) { const q = G.at(l, l.depth ? r2.range(0.12, 0.85) : r2.range(0.75, 1)), d = norm(add(mul(r2.dir(), 0.9), [0, 0.5, 0])); blade(ctx, m, q.p, d, UP, H * r2.range(0.028, 0.05), { shape: LEAF.lens, wide: 0.6, nu: 2, nv: 5, curl: 0.6, c0: pal.stem, c1: lerp(pal.top, pal.disc, r2.next()), edge: pal.rim, vein: 0.1, stem: [q.flex ?? 0.6, q.phase], phase: r2.next() }) } m.markRole(lf, ROLE.LEAF)
  ctx.body = { magic: { rule: 'notes', bells } }
}

/** WORLDPEAR. A small orchard tree; inside every clear pear stands the same tree, with its own pears. */
export function worldpear(ctx, m) {
  const { g, rng, pal, height: H } = ctx, { dark, pale } = bark(ctx), plan = ctx.once('pear', q => ({ neck: q.range(0.42, 0.6), lean: q.range(-0.15, 0.15), sun: q.range(0, TAU) }))
  const tree = (seed, base, h, own0, k) => {
    const G = new Grower(ctx.fork(seed).rng, { ...g, stemLength: 1 }), R = G.rng, w = h * g.girth, trunk = G.limb(base, norm([R.range(-0.15, 0.15), 1, R.range(-0.15, 0.15)]), h * 0.42, { r0: w, r1: w * 0.6, steps: k ? 5 : 10, wander: 0.8, tip: false }), n = k ? 4 : Math.round(g.arms), tips = [], a0 = R.range(0, TAU)
    for (let i = 0; i < n; i++) tips.push(...boughs(ctx, m, G, G.at(trunk, i ? R.range(0.65, 1) : 1), norm(add(polar(a0 + i / n * TAU, mix(0.7, 1.15, g.spread)), [0, 0.7, 0])), h * 0.23, w * 0.45, { levels: k ? 0 : 2, open: 0.75, rise: 0.1, wander: 0.7, short: 0.72, steps: k ? 4 : 7 })); G.done(); return { G, tips }
  }
  const { G, tips } = tree('orchard', [0, 0, 0], H, null, 0); for (const l of G.limbs) wood(ctx, m, l.nodes, { sides: l.depth ? 7 : 18, dense: 1.6, ridges: l.depth ? 4 : 7, deep: 0.28, twist: 1.4, flare: l.depth ? 0 : 1, dark, pale, depth: l.depth }); feet(ctx, m, { n: 6, r0: H * g.girth * 1.2, reach: H * 0.2 })
  const from = m.n, r2 = ctx.fork('leaf').rng; for (const l of G.limbs.filter(q => q.depth > 1)) for (let i = 0, k = ctx.count(34 * g.coverDensity); i < k; i++) { const q = G.at(l, 0.12 + 0.88 * (i + 0.5) / k), a = i * GOLDEN, side = add(mul(perp(q.dir), cos(a)), mul(cross(q.dir, perp(q.dir)), sin(a))), c = r2.next(), far = H * r2.range(0, 0.045); blade(ctx, m, mad(q.p, side, far), norm(add(mul(side, 0.9), add(mul(q.dir, 0.5), [0, 0.12, 0]))), UP, H * 0.062 * r2.range(0.75, 1.2), { shape: LEAF.lens, wide: 0.66, nu: 2, nv: 5, curl: 0.6, c0: pal.stem, c1: rich(lerp(pal.top, pal.disc, 0.25 + c * 0.7), 0.6), edge: rich(pal.rim, 0.75), vein: 0.06, stem: [q.flex ?? 0.8, q.phase], phase: r2.next() }) } m.markRole(from, ROLE.LEAF)
  const ff = m.n, blush = own(ctx, '#ffb13a', pal.disc, 0.4), skin = own(ctx, '#ffe9a8', pal.rim, 0.4), pears = [], pick = tips.filter((l, i) => i % max(1, Math.floor(tips.length / Math.round(g.fruitCount))) === 0)
  pick.forEach((l, i) => {
    const e = l.nodes.at(-1), b = [e.flex, e.phase], R = H * 0.062 * g.tipSize * rng.range(0.85, 1.15), tall = R * 2.7, hang = R * 0.5, top = add(e.p, [0, -hang, 0]), foot = top[1] - tall, mid = [top[0], foot + R * 1.05, top[2]], swing = hang * 0.5, F = { p: e.p, amount: swing, phase: e.phase }, prof = v => R * (v < 0.36 ? sin(PI * (v / 0.36) * 0.5 + 0.0001) ** 0.7 : mix(1, plan.neck, smooth(0.36, 0.8, v))) * (v > 0.86 ? Math.sqrt(max(0, 1 - ((v - 0.86) / 0.14) ** 2)) : 1)
    cord(ctx, m, [e.p, add(e.p, [R * 0.06, -hang * 0.5, 0]), add(top, [0, -R * 0.05, 0])], R * 0.06, { color: dark, bind: b, sides: 6, flex: swing, phase: e.phase }); const start = m.n
    // Ground inside: a small dome of moss, then the tree on it, then a lamp for a sun.
    const gy = foot + tall * 0.2; hold(m, e.p, UP); m.bind(...b).flex(0).skin(0.5, 0.2); surface(m, ctx.sides(20), 6, (u, v) => { const a = u * TAU, q = prof(0.2) * 0.93 * v; return [mid[0] + cos(a) * q, gy + R * 0.12 * (1 - v * v) + R * 0.03 * noise(cos(a) * q / R * 5, i, sin(a) * q / R * 5), mid[2] + sin(a) * q] }, { loop: true, flip: true, paint: (u, v) => m.ink(lerp(pal.disc, pal.stem, v), 1).glow(pal.glow, 0.12) })
    const tiny = tree('orchard', [mid[0], gy + R * 0.1, mid[2]], tall * 0.52, null, 1); for (const q of tiny.G.limbs) wood(ctx, m, q.nodes.map(z => ({ ...z, flex: b[0], phase: b[1] })), { sides: 5, dense: 1, ridges: 3, dark, pale })
    for (const q of tiny.tips) { const c = q.nodes.at(-1).p; for (let j = 0, n = ctx.count(13); j < n; j++) blade(ctx, m, add(c, mul(r2.dir(), R * 0.1)), norm(add(r2.dir(), [0, 0.4, 0])), UP, R * 0.2, { shape: LEAF.lens, wide: 0.8, nu: 2, nv: 3, c0: pal.top, c1: pal.disc, edge: pal.rim, stem: b, phase: 0.2, flex: 0, all: 0.1 }); orb(ctx, m, add(c, [0, -R * 0.14, 0]), R * 0.055, { tall: 1.5, nu: 6, nv: 5, bind: b, paint: () => m.skin(0.9, 0.6).ink(blush, 1).glow(blush, 1) }) }
    orb(ctx, m, [mid[0] + cos(plan.sun) * R * 0.32, foot + tall * 0.76, mid[2] + sin(plan.sun) * R * 0.32], R * 0.09, { nu: 9, nv: 7, bind: b, paint: () => m.skin(1, 0.2).ink(skin, 1).glow(blush, 1) })
    hold(m, e.p, UP); m.bind(...b); surface(m, ctx.sides(26), ctx.k(24, 10), (u, v) => { const a = u * TAU, q = prof(v); return [mid[0] + cos(a) * q + plan.lean * R * smooth(0.5, 1, v), foot + v * tall * 0.985, mid[2] + sin(a) * q] }, { loop: true, glass: true, paint: (u, v) => { const bl = smooth(0.3, 1, 0.5 + 0.5 * cos(u * TAU - plan.sun)); m.skin(0.93, 0.95, 0.12).ink(lerp(skin, blush, bl * 0.7 + 0.2 * v), 1).glow(blush, 0.05 + 0.3 * smooth(0.12, 0, v) + 0.22 * smooth(0.86, 1, v)) } })
    for (let v = start; v < m.n; v++) { m.bindA[v * 4 + 2] = swing; m.skinA[v * 4 + 3] = 1; m.bindA[v * 4 + 3] = e.phase; m.rootA[v * 7] = e.p[0]; m.rootA[v * 7 + 1] = e.p[1]; m.rootA[v * 7 + 2] = e.p[2]; m.rootA[v * 7 + 6] = 1 }
    void F; pears.push({ at: mid, r: R })
  }); m.markRole(ff, ROLE.FRUIT)
  ctx.body = { magic: { rule: 'within', pears } }
}
export { flat, frame, frames }
