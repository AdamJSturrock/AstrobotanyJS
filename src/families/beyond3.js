// More plants from beyond three dimensions: lattices from five, six and eight dimensions, and surfaces with no edge. See beyond.js.
import { beyond } from './beyond.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { fbm } from '../core/noise.js'
import { implicit } from '../core/implicit.js'
import { ROLE } from '../motion.js'
import { dotN } from '../dim/nd.js'
import { coxeterPlane, rootsE8 } from '../dim/polytopes.js'
import { across, ammannTiles, cornersOf, FIVE, penroseTiles, seen, SIX } from '../dim/lattice.js'
import { calabiYau, clifford, juliaQ, unknot } from '../dim/curves.js'
import { across4, addN, heart4, leaf4, lerpN, mulN, normN, placed, plate4, pod4, sheet4, sideways, space, stalk4, stem4 } from '../parts/dim-kit.js'

/** A slice of a fractal has crumbs that hang in the air: keep the one body, and fold every loose vertex into its middle. */
function keepLargest(m, from, at, O) {
  const T = m.veil.splice(at), up = Int32Array.from({ length: m.n - from }, (_, i) => i), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i }, size = new Map()
  for (let t = 0; t < T.length; t += 3) { const a = top(T[t] - from); up[top(T[t + 1] - from)] = a; up[top(T[t + 2] - from)] = a }
  for (const v of T) { const k = top(v - from); size.set(k, (size.get(k) ?? 0) + 1) }
  const best = [...size].sort((a, b) => b[1] - a[1])[0]?.[0]; for (let t = 0; t < T.length; t += 3) if (top(T[t] - from) === best) m.veil.push(T[t], T[t + 1], T[t + 2])
  for (let i = 0; i < up.length; i++) if (top(i) !== best) for (let c = 0; c < 3; c++) m.posA[(from + i) * 3 + c] = O[c]
}

// 13. E8 seen down its thirty-fold axis: the florets of a sunflower.
beyond({
  id: 'dmmandala', poster: 13, name: 'E8 sunflowers', echo: 'sunflowers', height: [1.6, 3], palettes: ['Mango shade', 'Cobalt fire', 'Ultraviolet', 'Coral noon', 'Hot spring', 'Bruised plum'],
  about: 'A sunflower with exactly two hundred and forty florets, in eight rings of thirty. They are the two hundred and forty balls that can touch one ball in eight dimensions, looked at from the one side where they fall into a perfect flower.',
  nouns: ['sunflower', 'mandala', 'disc', 'rosette'], genes: { tipSize: [0.9, 1.15], tiltUp: [0.25, 0.8, 0.5, 'Looks up', 'tips'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.27 * g.tipSize, O = [0, H * 0.7, H * 0.03, 0], S = space(ctx, m, { Y: O[1], R, eye: 2.8, speed: 0.3, hold: 0.3 }), { flex, phase } = stalk4(S, [0, O[1] - R * 0.12, 0, 0], { r: 0.027, thin: 0.75, bend: 0.06, roots: 6, flex: 0.45, lean: 0 }), roots = rootsE8(), [X, Y] = coxeterPlane(0), [V, W] = coxeterPlane(1), up = g.tiltUp, n = normN([0, Math.sin(up), Math.cos(up), 0]), b = normN([0, Math.cos(up), -Math.sin(up), 0]), from = m.n
    m.bind(flex, phase); const at = (r, a, h, w) => addN(addN(addN([...O.slice(0, 3), w], [Math.cos(a), 0, 0, 0], r), b, Math.sin(a) * r), n, h)
    // The dish they stand in.
    sheet4(S, ctx.sides(40), 7, (u, v) => at(R * 0.8 * (0.02 + 0.98 * v), u * TAU, -R * (0.13 - 0.12 * v * v), 0), { loop: true, root: O, paint: (u, v) => m.flex(0).skin(0.4, 0.3).ink(blend(pal.throat, pal.stem, v), 0.55 + 0.3 * v).glow(pal.glow, 0.25 * (1 - v) * S.lit) })
    for (const v of roots) {
      const x = dotN(v, X), y = dotN(v, Y), r = Math.hypot(x, y), a = Math.atan2(y, x), ring = clamp((r - 0.238) / 0.902), w = dotN(v, V) * R * 0.3, h = R * (0.1 - 0.13 * ring ** 2) + dotN(v, W) * R * 0.05, d = normN(addN(mulN(n, mix(1, 0.28, ring)), addN(at(1, a, 0, 0), at(0, a, 0, 0), -1), mix(0.2, 1, ring))), p = at(R * 0.66 * r, a, h - R * 0.03, w), [s, l] = across4(d, n), ph = a / TAU + 0.5
      if (r > 0.9) for (const k of [0, 1]) leaf4(S, p, normN(addN(d, s, (k - 0.5) * 0.35)), s, l, { len: R * mix(0.4, 0.72, smooth(0.9, 1.15, r)) * (1 - 0.18 * k), wid: R * 0.075, curl: 0.12, cup: 0.35, wave: 0.03, nu: 4, nv: 9, ph, soft: 0.8, edge: 0.18, vein: 0.35, shape: t => Math.sin(Math.PI * (0.12 + 0.86 * t) ** 0.9) ** 0.75, color: (t, q, z) => blend(blend(pal.throat, pal.disc, smooth(0, 0.3, t)), blend(pal.rim, S.deep(z, 0.1), 0.35), smooth(0.4, 1, t)) })
      else { const L = R * mix(0.13, 0.24, ring), five = 5; pod4(S, p, d, { len: L, wid: R * mix(0.034, 0.03, ring), sides: 6, rows: 5, profile: t => 0.75 + 0.35 * t, paint: t => m.flex(0).skin(0.5, 0.45).ink(blend(pal.throat, blend(pal.disc, pal.tip, ring), t), 0.6 + 0.4 * t).glow(pal.glow, 0.25 * t * S.lit) }); const tip = addN(p, d, L); for (let k = 0; k < five; k++) { const c = k / five * TAU + a, e = normN(addN(addN(mulN(s, Math.cos(c)), l, Math.sin(c)), d, 0.7)), [s2, l2] = across4(e, d); leaf4(S, tip, e, s2, l2, { len: R * 0.075, wid: R * 0.021, curl: -0.4, cup: 0.2, nu: 2, nv: 4, edge: 0.6, vein: 0.5, color: t => blend(blend(pal.disc, pal.tip, ring), pal.rim, t) }) } }
    }
    m.markRole(from, ROLE.FLOWER); const f = m.n
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, e = normN(addN(addN(at(1, a, 0, 0), at(0, a, 0, 0), -1), n, -0.35 + 0.25 * (i % 2))), [s, l] = across4(e, mulN(n, -1)); leaf4(S, at(R * 0.6, a, -R * 0.08, 0), [e[0], e[1], e[2], 0.25 * Math.sin(a * 2)], s, l, { len: R * 0.42, wid: R * 0.07, curl: 0.25, edge: 0.08, color: t => pal.leafAt(0.1 + 0.5 * t) }) }
    for (let i = 0; i < 5; i++) { const a = i * 2.4 + 0.6, y = H * (0.14 + 0.1 * i), o = normN([Math.cos(a), 0.45, Math.sin(a), 0.5 * Math.sin(i * 2)]), [s, l] = across4(o), q = lerpN([0, 0, 0, 0], [0, O[1], 0, 0], y / O[1]); m.bind(flex * (y / O[1]) ** 2, phase); leaf4(S, q, o, s, l, { len: H * 0.24, wid: H * 0.06, curl: -0.35, cup: 0.3, wave: 0.05, ph: i / 5, nu: 6, nv: 10, edge: 0.06, vein: 0.3, shape: t => Math.sin(Math.PI * t ** 0.65) ** 0.7, color: (t, _, z) => blend(pal.leafAt(0.08 + 0.45 * t), S.deep(z), 0.35) }) } m.markRole(f, ROLE.LEAF)
  },
})

// 14. A Calabi-Yau rose.
beyond({
  id: 'dmrose', poster: 14, name: 'Calabi-Yau roses', echo: 'cabbage roses', palettes: ['Blood moon', 'Salt rose', 'Bruised plum', 'Ember reef', 'Night orchid', 'Coral noon'],
  about: 'A rose folded from the shape string theory uses for the six dimensions too small to see. This is the slice of it that physicists draw: petals that fold into one another and come out as one single sheet.',
  nouns: ['rose', 'fold', 'cabbage', 'manifold'], genes: { folds: [4.6, 5.4, 5, 'Folds', 'shape'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, k = Math.round(g.folds), R = H * 0.3 * g.tipSize, O = [0, H * 0.64, 0, 0], S = space(ctx, m, { Y: O[1], R: R * 1.2, eye: 2.4, speed: 0.3 }), { flex, phase } = stalk4(S, O, { r: 0.024, thin: 0.6, bend: 0.09, roots: 5, flex: 0.5, lean: 0 }), M = sideways(rng), at = placed(O, R * 0.8, M), al = rng.range(0.5, 1.0), c = Math.cos(al), s = Math.sin(al), n = ctx.k(9, 6), from = m.n; m.bind(flex, phase)
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const tone = ((a * 2 + b * 3) % k) / k
      sheet4(S, n * 2, n, (u, v) => { const [p, q, r, t] = calabiYau(k, a, b, (u * 2 - 1) * 0.92, v); return at([p, c * q + s * t, r, c * t - s * q]) }, { root: O, paint: (u, v, w) => { const e = Math.abs(u * 2 - 1), seam = Math.abs(v * 2 - 1); m.flex(R * 0.02, e, tone).skin(0.72, 0.5, 0.18).ink(blend(blend(blend(pal.throat, pal.disc, smooth(0, 0.55, e)), pal.rim, smooth(0.7, 1, e) * 0.75), S.deep(w, tone * 0.25), 0.42), 0.55 + 0.45 * e).glow(blend(pal.glow, pal.glow2, tone), clamp(0.55 * smooth(0.45, 0, e) * (1 - 0.5 * seam) + 0.7 * smooth(0.93, 1, e)) * S.lit) } }) }
    heart4(S, O, R * 0.12); m.markRole(from, ROLE.FLOWER); const f = m.n
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, o = normN([Math.cos(a), -0.25, Math.sin(a), 0.3 * Math.sin(a * 2)]), [x, l] = across4(o); leaf4(S, addN(O, [0, 1, 0, 0], -R * 0.5), o, x, l, { len: R * 0.75, wid: R * 0.12, curl: 0.3, cup: 0.3, edge: 0.08, color: t => pal.leafAt(0.1 + 0.5 * t) }) }
    for (let i = 0; i < 5; i++) { const a = i * 2.4, y = H * (0.1 + 0.085 * i), stem = normN([Math.cos(a), 0.5, Math.sin(a), 0.5 * Math.sin(i * 1.7)]), base = [0, y, 0, 0]; m.bind(flex * (y / O[1]) ** 2, phase); const j = addN(base, stem, H * 0.09); stem4(S, [0, 0.33, 0.66, 1].map(t => lerpN(base, j, t)), { sides: 5, r: () => H * 0.004, paint: () => m.flex(0).skin(0.3, 0.4).ink(pal.stem, 0.8).glow() }); for (const z of [-1, 0, 1]) { const [x0] = across4(stem), o = normN(addN(stem, x0, z * 1.1)), [x, l] = across4(o); leaf4(S, j, o, x, l, { len: H * 0.1 * (z ? 0.8 : 1), wid: H * 0.03, curl: -0.25, cup: 0.3, nv: 8, edge: 0.06, vein: 0.3, wave: 0.05, ph: i / 5, color: (t, _, w) => blend(pal.leafAt(0.1 + 0.5 * t), S.deep(w), 0.35) }) } } m.markRole(f, ROLE.LEAF)
  },
})

// 15. Penrose's tiling as a succulent: every leaf the same, no pattern ever repeated.
beyond({
  id: 'dmtile', poster: 15, name: 'Penrose houseleeks', echo: 'houseleeks and aeoniums', height: [0.35, 0.7], palettes: ['Jade smoke', 'Bruised plum', 'Verdigris', 'Copper dusk', 'Glacier vein', 'Salt rose'],
  about: 'A houseleek whose leaves are laid like Penrose tiles: two shapes, fitted without a gap, in a pattern with fivefold symmetry that never repeats. It is a thin slice of plain five-dimensional cubes.',
  nouns: ['houseleek', 'rosette', 'mosaic', 'aeonium'], genes: { reach: [2, 2.6], bowl: [0.1, 0.6, 0.35, 'Bowl', 'shape'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, W = H * 1.05, many = Math.round(g.reach), sh = Array.from({ length: 4 }, () => rng.range(-0.4, 0.4)); sh.push(-sh.reduce((a, b) => a + b, 0) + 0.1); const tiles = penroseTiles({ reach: many, shift: sh }), S = space(ctx, m, { Y: H * 0.3, R: W, eye: 2.6, speed: 0.26 }), k = W / (many * 1.75), phase = rng.next(), mid = [0, 0]
    const at = q => { const [x, z] = seen(FIVE, q), [u, v] = across(FIVE, q), idx = q.reduce((a, b) => a + b, 0), r = Math.hypot(x, z) / (many * 1.75); return [(x - mid[0]) * k, H * (0.34 - 0.2 * r * r + 0.42 * g.bowl * r ** 2.4) + (idx - 2) * k * 0.2 * (1 - 0.3 * r), (z - mid[1]) * k, u * k * 1.5 + v * k * 0.4] }, from = m.n
    for (const t of tiles) {
      const q = cornersOf(t), P = [q[0], q[1], q[3], q[2]].map(at), fat = [1, 4].includes(t.dirs[1] - t.dirs[0]), c = P.reduce((a, p) => addN(a, p, 0.25), [0, 0, 0, 0]), r = clamp(Math.hypot(c[0], c[2]) / W), ph = rng.next(), top = c[1] + H * 0.005, tone = fat ? 0.12 : -0.12, warm = clamp(r * 1.1 + rng.range(-0.12, 0.12)); m.bind(0.05 * r, phase)
      // A plump leaf: a domed face, a lit seam round it, and a keel running down to the crown.
      plate4(S, P.map(p => lerpN(c, p, 0.97)), { bulge: k * (fat ? 0.3 : 0.2), out: normN([c[0] * 0.5, W, c[2] * 0.5, 0]), rings: 4, round: 0.22, paint: (e, w) => m.flex(0).skin(0.7, 0.55, 0.12).ink(blend(blend(blend(pal.leafAt(0.25 + 0.5 * warm), S.deep(w, tone), 0.45), pal.rim, smooth(0.65, 0.95, e) * (0.25 + 0.5 * warm)), pal.throat, smooth(0.9, 1, e) * 0.5), 1 - 0.45 * e ** 3).glow(fat ? pal.glow : pal.glow2, (0.05 + 0.5 * smooth(0.9, 1, e)) * S.lit) })
      const foot = [c[0] * 0.62, mix(H * 0.05, c[1], 0.45), c[2] * 0.62, c[3] * 0.62]; pod4(S, foot, normN(addN(c, foot, -1)), { len: Math.hypot(...addN([c[0], top, c[2], c[3]], foot, -1)), wid: k * 0.2, sides: 6, rows: 5, profile: z => 0.25 + 0.75 * z ** 3, paint: z => m.flex(0).skin(0.4, 0.4).ink(blend(pal.base, pal.stem, z), 0.35 + 0.4 * z).glow(pal.glow, 0.12 * z * S.lit) }) }
    // Arching stems from the crown carry the whole mosaic.
    for (let i = 3; i < tiles.length; i += Math.max(2, Math.round(tiles.length / 22))) { const q = cornersOf(tiles[i]).map(at).reduce((a, p) => addN(a, p, 0.25), [0, 0, 0, 0]), b = [0, H * 0.04, 0, 0]; m.bind(0.03, phase); stem4(S, Array.from({ length: 9 }, (_, z) => { const t = z / 8; return [q[0] * t, mix(b[1], q[1] - H * 0.01, t ** 2.2), q[2] * t, q[3] * t * t] }), { sides: 6, cap: 'none', r: t => H * mix(0.028, 0.012, t), paint: t => m.flex(0).skin(0.35, 0.4).ink(blend(pal.base, pal.top, t), 0.5 + 0.3 * t).glow(pal.glow, 0.15 * t * S.lit) }) }
    m.markRole(from, ROLE.LEAF); const f = m.n, top = [0, H * 0.92, 0, 0]; m.bind(0, phase); stalk4(S, top, { r: 0.05, thin: 0.45, bend: 0.06, roots: 7, reach: 0.5, flex: 0.3, lean: 0 })
    for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.4, y = H * mix(0.52, 0.93, t), o = normN([Math.cos(a), 0.5 + t, Math.sin(a), 0.7 * Math.sin(a * 0.7)]), [s, l] = across4(o), j = addN([0, y, 0, 0], o, H * 0.12 * (1 - 0.7 * t)); m.bind(0.3 * (y / H) ** 2, phase); stem4(S, [0, 0.5, 1].map(z => lerpN([0, y, 0, 0], j, z)), { sides: 4, r: () => H * 0.007, paint: () => m.flex(0).skin(0.4, 0.4).ink(pal.top, 0.85).glow() }); for (let c = 0; c < 5; c++) { const z = c / 5 * TAU, e = normN(addN(addN(mulN(s, Math.cos(z)), l, Math.sin(z)), o, 0.5)), [s2, l2] = across4(e, o); leaf4(S, j, e, s2, l2, { len: H * 0.06, wid: H * 0.02, curl: -0.2, nu: 2, nv: 5, edge: 0.55, vein: 0.5, color: v => blend(pal.throat, pal.tip, smooth(0, 0.5, v)) }) } } m.markRole(f, ROLE.FLOWER)
  },
})

// 16. Ammann's golden bricks as a cactus.
beyond({
  id: 'dmcactus', poster: 16, name: 'Quasicrystal cacti', echo: 'barrel and column cacti', height: [0.9, 1.9], palettes: ['Copper dusk', 'Toxic lime', 'Cobalt fire', 'Deep lagoon', 'Royal rot', 'Mango shade'],
  about: 'A cactus built of two kinds of golden brick that fit together with fivefold symmetry in every direction, which no ordinary crystal can have. The bricks are the shadow of plain cubes in six dimensions, and so is every spine.',
  nouns: ['cactus', 'barrel', 'prism', 'column'], genes: { arms: [0, 3, 2, 'Arms', 'shape'], thornLength: [0.5, 1.2, 0.8, 'Spine length', 'cover'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, S = space(ctx, m, { Y: H * 0.45, R: H * 0.45, eye: 2.8, speed: 0.24 }), phase = rng.next(), arms = Math.round(g.arms), way = rng.range(0, TAU), reach = 5, unit = H * 0.84 / 13.2 // brick edge, metres
    // The body: every brick whose middle lies inside a column with arms.
    const limbs = [{ a: [0, 0.2, 0], b: [0, 6.5, 0], r: 0.95 }]; for (let i = 0; i < arms; i++) { const a = way + i * 2.3, x = Math.cos(a), z = Math.sin(a), y = 2 + i * 0.85, o = 1.95; limbs.push({ a: [0, y, 0], b: [x * o, y + 0.35, z * o], r: 0.5 }, { a: [x * o, y + 0.2, z * o], b: [x * o, y + 2 - 0.3 * i, z * o], r: 0.58 }) }
    const inside = p => limbs.some(({ a, b, r }) => { const d = b.map((v, i) => v - a[i]), q = p.map((v, i) => v - a[i]), t = clamp(dotN(q, d) / dotN(d, d)); return Math.hypot(...q.map((v, i) => v - d[i] * t)) < r * (1 - 0.25 * t ** 6) })
    const sh = SIX.seen[0].map((_, i) => 0.137 * (i + 1) + rng.range(0, 0.2)), mid = [0, 3.4, 0], off = seen(SIX, sh.map(v => v + 0.5)), tiles = ammannTiles({ reach, shift: sh, keep: x => inside(x.map((v, i) => v + mid[i])) }), at = q => { const p = seen(SIX, q), u = across(SIX, q), s = Math.SQRT2 * unit; return [(p[0] - off[0]) * s, (p[1] - off[1]) * s + H * 0.5, (p[2] - off[2]) * s, (u[0] * 0.42 + u[1] * 0.24) * s] }, faces = new Map(), from = m.n
    for (const t of tiles) { const c = cornersOf(t); for (const f of [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]]) { const q = f.map(i => c[i]), key = q.map(v => v.join()).sort().join('|'), had = faces.get(key); if (had) had.n++; else faces.set(key, { q, n: 1, c: c[0].map((_, i) => c.reduce((s, v) => s + v[i], 0) / 8) }) } }
    let low = 1e9; const skin = [...faces.values()].filter(f => f.n === 1).map(f => { const P = f.q.map(at), C = at(f.c), c = P.reduce((a, p) => addN(a, p, 0.25), [0, 0, 0, 0]); low = Math.min(low, ...P.map(p => p[1])); return { P, c, out: normN(addN(c, C, -1)) } }), down = [0, H * 0.02 - low, 0, 0], tips = new Map()
    for (const { P, c, out } of skin) { const c1 = addN(c, down), up = clamp(c1[1] / H), tone = rng.range(-0.08, 0.08); m.bind(0.12 * up * up, phase)
      plate4(S, P.map(p => lerpN(c1, addN(p, down), 1)), { bulge: unit * 0.24, out, rings: 2, round: 0, paint: (e, w) => m.flex(0).skin(0.55, 0.5, 0.1).ink(blend(blend(blend(pal.stemAt(0.3 + 0.6 * up), S.deep(w, tone), 0.5), pal.rim, smooth(0.72, 0.98, e) * 0.4), pal.base, smooth(0.6, 0, e) * 0.15), ctx.ground(c1) * (1 - 0.3 * e ** 4)).glow(pal.glow, (0.03 + 0.4 * smooth(0.93, 1, e)) * S.lit) })
      for (const p of P) { const key = p.map(v => v.toFixed(4)).join(), t = tips.get(key); if (t) t.out = addN(t.out, out); else tips.set(key, { p: addN(p, down), out }) } }
    m.markRole(from, ROLE.STEM)
    for (const { p, out } of tips.values()) { const o = normN(out), [s, l] = across4(o), L = unit * 0.8 * g.thornLength, up = clamp(p[1] / H); if (p[1] < H * 0.05) continue; m.bind(0.12 * up * up, phase); for (let k = 0; k < 3; k++) { const a = k * 3.1 + p[0] * 40, e = normN(addN(addN(addN(o, s, k ? 0.75 * Math.cos(a) : 0), l, k ? 0.75 * Math.sin(a) : 0), [0, 1, 0, 0], 0.15)); stem4(S, [0, 1, 2, 3].map(z => addN(addN(p, o, -unit * 0.05), e, L * (k ? 0.6 : 1) * z / 3)), { sides: 4, cap: 'none', r: z => unit * 0.035 * (1 - z) ** 1.1, paint: z => m.flex(0).skin(0.6, 0.7).ink(blend(pal.throat, pal.thread, smooth(0, 0.6, z)), 0.9).glow(pal.glow, 0.4 * smooth(0.6, 1, z) * S.lit) }) } }
    const f = m.n, crowns = limbs.filter((_, i) => !i || i % 2 === 0).map(({ b }) => b); for (const b of crowns) { let best = null; for (const { c } of skin) { const v = addN(c, down); if (Math.hypot(v[0] - b[0] * unit * 2, v[2] - b[2] * unit * 2) < unit * 1.4 && (!best || v[1] > best[1])) best = v } if (!best) continue; m.bind(0.12, phase); for (let k = 0; k < 14; k++) { const a = k * 2.4, o = normN([Math.cos(a), 0.65 + 0.35 * (k % 3), Math.sin(a), 0.6 * Math.sin(a * 1.3)]), [s, l] = across4(o); leaf4(S, addN(best, [0, 1, 0, 0], -unit * 0.1), o, s, l, { len: unit * 1.9, wid: unit * 0.42, curl: -0.2, cup: 0.3, nv: 7, edge: 0.45, vein: 0.5, color: v => blend(pal.throat, pal.tip, smooth(0.05, 0.7, v)) }) } heart4(S, addN(best, [0, 1, 0, 0], unit * 0.2), unit * 0.3) } m.markRole(f, ROLE.FLOWER)
    m.bind(0, 0); stalk4(S, [0, H * 0.12, 0, 0], { r: 0.07, thin: 0.9, bend: 0, roots: 7, reach: 0.24, flex: 0.01, lean: 0 })
  },
})

// 17. A vine that ties a knot and undoes it without letting go of its ends.
beyond({
  id: 'dmknot', poster: 17, name: 'Untying vines', echo: 'honeysuckle', height: [1.4, 2.8], palettes: ['Copper dusk', 'Night orchid', 'Hot spring', 'Mango shade', 'Verdigris', 'Ultraviolet'],
  about: 'The lowest wreath is a true knot, which nobody could undo without cutting it. Go up the stem and each one is further undone, until the top is a plain ring: in four dimensions a strand can be lifted out of our space, carried past another, and put back.',
  nouns: ['knot', 'tangle', 'wreath', 'bine'], genes: { arms: [4, 5, 4, 'Wreaths', 'shape'], leafiness: [0.7, 1.3, 1, 'Leaves', 'cover'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, S = space(ctx, m, { Y: H * 0.5, R: H * 0.36, eye: 2.4, speed: 0.34 }), n = Math.round(g.arms), { flex, phase, at: pole } = stalk4(S, [0, H * 0.97, 0, 0], { r: 0.02, thin: 0.5, bend: 0.03, roots: 6, reach: 0.18, flex: 0.5, lean: 0 })
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), y = mix(0.2, 0.87, s), R = H * mix(0.23, 0.12, s), c = pole(y), fx = flex * y * y, tw = i * 1.3 + rng.next(), co = Math.cos(tw), si = Math.sin(tw), line = placed([c[0], y * H, c[2], 0], R, [[co, 0, si, 0], [0, 1, 0, 0], [-si, 0, co, 0], [0, 0, 0, 1]]), N = ctx.k(150, 80), f = t => line(unknot(t, s)), rad = H * mix(0.0125, 0.008, s); m.bind(fx, phase)
      stem4(S, Array.from({ length: N + 1 }, (_, k) => f(k / N)), { sides: 8, cap: 'none', r: () => rad, section: (a, t) => 1 + 0.2 * Math.sin(a * 2 + t * 90), paint: (t, a, w) => { const v = Math.sin(a * 2 + t * 90); m.flex(0).skin(0.4, 0.55, 0.1).ink(blend(blend(blend(pal.stem, pal.disc, s * 0.6 + 0.2), S.deep(w), 0.45), pal.base, v < 0 ? -v * 0.45 : 0), 0.8 + 0.2 * v).glow(pal.glow, (0.05 + 0.22 * smooth(-0.3, -1, v)) * S.lit) } })
      for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3, p = f(t); stem4(S, Array.from({ length: 9 }, (_, z) => { const q = z / 8, l = lerpN([c[0], y * H, c[2], 0], p, q); return addN(l, [0, -1, 0, 0], R * 0.22 * Math.sin(Math.PI * q)) }), { sides: 5, cap: 'none', r: () => rad * 0.5, paint: q => m.flex(0).skin(0.35, 0.45).ink(pal.stemAt(0.5 + 0.4 * q), 0.8).glow() }) }
      const many = ctx.count(mix(34, 16, s) * g.leafiness); for (let k = 0; k < many; k++) { const t = (k + 0.5) / many, p = f(t), d = normN(addN(f((t + 0.004) % 1), p, -1)), [x, l] = across4(d), a = k * 2.4, o = normN(addN(addN(addN(mulN(x, Math.cos(a)), l, Math.sin(a)), d, 0.5), [0, 1, 0, 0], 0.2)), [s2, l2] = across4(o), from = m.n
        if (k % 6 === 3) { for (let z = 0; z < 6; z++) { const q = z / 6 * TAU, e = normN(addN(addN(mulN(s2, Math.cos(q)), l2, Math.sin(q)), o, 1.5)), [s3, l3] = across4(e, o); leaf4(S, addN(p, o, rad), e, s3, l3, { len: H * 0.075, wid: H * 0.012, curl: -0.55, cup: 0.4, nu: 2, nv: 7, edge: 0.5, vein: 0.5, color: v => blend(pal.throat, pal.tip, smooth(0.05, 0.7, v)) }) } for (let z = 0; z < 4; z++) { const e = normN(addN(addN(o, s2, 0.25 * Math.cos(z * 1.6)), l2, 0.25 * Math.sin(z * 1.6))); stem4(S, [0, 1, 2, 3].map(q => addN(p, e, H * 0.095 * q / 3)), { sides: 3, r: q => H * (0.0014 + 0.002 * smooth(0.8, 1, q)), paint: q => m.flex(0).skin(0.6, 0.5).ink(pal.thread, 0.9).glow(pal.glow, 0.8 * q * S.lit) }) } m.markRole(from, ROLE.FLOWER) }
        else { for (const z of [-1, 1]) { const e = normN(addN(o, s2, z * 0.7)), [s3, l3] = across4(e); leaf4(S, addN(p, o, rad * 0.7), e, s3, l3, { len: H * 0.062, wid: H * 0.02, curl: 0.25, cup: 0.3, nv: 6, edge: 0.07, vein: 0.3, ph: rng.next(), color: (v, _, w) => blend(pal.leafAt(0.15 + 0.6 * v), S.deep(w, 0.05), 0.45) }) } m.markRole(from, ROLE.LEAF) } }
    }
    const f = m.n, tip = pole(1); m.bind(flex, phase); for (let k = 0; k < 9; k++) { const a = k * 2.4, o = normN([Math.cos(a), 0.8, Math.sin(a), 0.6 * Math.sin(k)]), [s, l] = across4(o); leaf4(S, tip, o, s, l, { len: H * 0.08, wid: H * 0.02, curl: 0.2, edge: 0.4, vein: 0.5, color: v => blend(pal.disc, pal.rim, v) }) } heart4(S, tip, H * 0.014); m.markRole(f, ROLE.FLOWER)
  },
})

// 18. Two plants in one: a poplar whose other side is a fan.
beyond({
  id: 'dmtwin', poster: 18, name: 'Two-shadow trees', echo: 'Lombardy poplars and traveller palms', height: [2.6, 5], palettes: ['Cobalt fire', 'Hot spring', 'Ember reef', 'Coral noon', 'Verdigris', 'Ultraviolet'],
  about: 'One tree with two shadows. Seen this way it is a narrow poplar; a quarter turn through the fourth dimension and the same tree is a fan as wide as it is tall. Nothing was added: all that width was there, pointing where you cannot look.',
  nouns: ['poplar', 'fan', 'shadow', 'spire'], genes: { reach: [0.8, 1.1], arms: [10, 14] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, W = H * 0.46 * g.reach, S = space(ctx, m, { Y: H * 0.5, R: W, eye: 3.2, speed: 0.3, hold: 0.25, plane: 'xw', tint: 0.75 }), { flex, phase, at: pole } = stalk4(S, [0, H * 0.93, 0, 0], { r: 0.034, thin: 0.35, bend: 0.012, roots: 6, reach: 0.17, flex: 0.35, lean: 0 }), n = ctx.k(38, 26)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, y0 = mix(0.12, 0.88, t), a = i * 2.39996, side = i & 1 ? 1 : -1, out = side * W * Math.sin(Math.PI * mix(0.24, 0.98, t)) ** 0.7 * rng.range(0.85, 1.08), slim = H * 0.05 * Math.sin(Math.PI * mix(0.2, 0.96, t)) ** 0.6, b = pole(y0), rise = H * mix(0.16, 0.08, t), line = q => [b[0] + Math.cos(a) * slim * q, b[1] + rise * q + Math.abs(out) * 0.25 * q * q, b[2] + Math.sin(a) * slim * q, out * (q - 0.12 * q * q)], fx = z => flex * clamp(line(z)[1] / H) ** 2
      stem4(S, Array.from({ length: 11 }, (_, k) => line(k / 10)), { sides: 6, r: q => H * 0.0085 * (1 - 0.65 * q) * (1.15 - 0.5 * t), paint: (q, c, w) => m.bind(fx(q), phase).flex(0).skin(0.25, 0.35).ink(blend(pal.stemAt(0.4 + 0.4 * q), S.deep(w), 0.4), 0.75 + 0.2 * Math.sin(c * 3)).glow() })
      const from = m.n; for (const q of [0.3, 0.48, 0.64, 0.8, 0.93, 1]) { const p = line(q), d = normN(addN(line(q + 0.02), line(q - 0.02), -1)), [x, l] = across4(d); m.bind(fx(q), phase); for (const z of q === 1 ? [-1, -0.35, 0.35, 1] : [-1, 1]) { const o = normN(addN(addN(d, x, z * (q === 1 ? 0.5 : 0.9)), [0, 1, 0, 0], 0.35)), [s2, l2] = across4(o); leaf4(S, p, o, s2, l2, { len: H * 0.085, wid: H * 0.026, curl: -0.15, cup: 0.25, nu: 4, nv: 6, ph: rng.next(), soft: 0.75, edge: 0.1 + 0.2 * (q === 1), vein: 0.35, color: (v, _, w) => blend(pal.leafAt(0.2 + 0.7 * v), blend(S.deep(w, 0.1), w > 0 ? pal.disc : pal.glow2, 0.25), 0.55) }) } }
      m.markRole(from, ROLE.LEAF); if (i % 3 === 0) { const f = m.n, p = line(1); heart4(S, p, H * 0.013, { lobes: 4 }); m.markRole(f, ROLE.FRUIT) }
    }
  },
})

// 19. A ring that rolls through its own hole, gilled like a mushroom.
beyond({
  id: 'dmring', poster: 19, name: 'Rolling ringcaps', echo: 'parasol mushrooms', height: [0.8, 1.7], palettes: ['Pearl moth', 'Ember reef', 'Bruised plum', 'Royal rot', 'Sulphur vent', 'Cobalt fire'],
  about: 'A mushroom whose cap is a ring lying on a sphere of four dimensions. It has gills outside and velvet inside, and as it turns it rolls through its own hole, so the gills go in and the velvet comes out.',
  nouns: ['ringcap', 'parasol', 'halo', 'wheel'], genes: { gills: [16, 30, 22, 'Gills', 'tips'], tipSize: [0.9, 1.1] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.4 * g.tipSize, O = [0, H * 0.66, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 1.75, speed: 0.38 }), { flex, phase, at: pole } = stalk4(S, [0, O[1] + R * 0.1, 0, 0], { r: 0.036, thin: 0.6, bend: 0.05, roots: 7, reach: 0.18, flex: 0.25, lean: 0 }), at = placed(O, R * 0.86), G = Math.round(g.gills), q = rng.range(0, 9), from = m.n; m.bind(flex, phase)
    // b runs round the ring's own thickness; the half that starts underneath carries the gills.
    const under = b => smooth(-0.1, 0.55, -Math.cos(b * TAU) - 0.35 * Math.sin(b * TAU))
    sheet4(S, ctx.k(G * 8, G * 5), ctx.k(44, 24), (a, b) => at(clifford(a, b, 0.42 + 0.06 * under(b) * Math.sin(a * TAU * G) + 0.035 * fbm(Math.cos(a * TAU) * 3 + q, b * 7, Math.sin(a * TAU) * 3, 2))), { loop: true, thin: true, root: O, paint: (a, b, w) => { const u = under(b), gill = 0.5 + 0.5 * Math.sin(a * TAU * G), spot = smooth(0.08, 0.34, fbm(Math.cos(a * TAU) * 2.6 + q, Math.cos(b * TAU) * 1.7, Math.sin(a * TAU) * 2.6 + Math.sin(b * TAU) * 1.7, 2)) * (1 - u); m.flex(0).skin(mix(0.35, 0.8, u), mix(0.35, 0.5, u), 0.1).ink(blend(blend(blend(pal.stem, pal.disc, 0.3 + 0.5 * u), S.deep(w), 0.4), u > 0.4 ? pal.throat : pal.tip, u > 0.4 ? (1 - gill) * 0.65 : spot * 0.45 + 0.2 * Math.abs(Math.sin(a * TAU * G * 1.5 + 3 * b))), mix(1, 0.55 + 0.45 * gill, u)).glow(pal.glow, (u * (1 - gill) * 0.75 + spot * 0.25) * S.lit) } })
    m.markRole(from, ROLE.FLOWER)
    const f = m.n, top = pole(0.98); for (let i = 0; i < 7; i++) { const a = i / 7, p = at(clifford(a, 0.5, 0.42)); stem4(S, Array.from({ length: 11 }, (_, k) => { const t = k / 10; return addN(lerpN(top, p, t), [0, 1, 0, 0], R * 0.16 * Math.sin(Math.PI * t)) }), { sides: 6, cap: 'none', r: t => R * mix(0.04, 0.03, t) * (1 - 0.35 * Math.sin(Math.PI * t)), paint: t => m.flex(0).skin(0.5, 0.4).ink(blend(pal.top, pal.disc, t), 0.8).glow(pal.glow, 0.2 * (1 - t) * S.lit) }) }
    for (let i = 0; i < 12; i++) { const a = i * 2.4, o = normN([Math.cos(a), 0.6 + 0.5 * (i % 3), Math.sin(a), 0.5 * Math.sin(a)]); stem4(S, Array.from({ length: 6 }, (_, k) => addN(top, o, R * 0.24 * k / 5)), { sides: 5, r: t => R * (0.008 + 0.022 * smooth(0.75, 1, t)), paint: t => m.flex(R * 0.02, t, i / 12).skin(0.7, 0.5).ink(pal.threadAt(t), 0.9).glow(pal.glow, 0.8 * t * S.lit) }) } heart4(S, top, R * 0.085); m.markRole(f, ROLE.SPORE)
    // A torn skirt on the stem.
    const f2 = m.n, k0 = pole(0.62); m.bind(flex * 0.4, phase); sheet4(S, ctx.sides(30), 6, (u, v) => { const a = u * TAU, r = H * (0.022 + 0.075 * v) * (1 + 0.12 * Math.sin(a * 7 + v * 2)); return [k0[0] + Math.cos(a) * r, k0[1] - H * 0.05 * v * v - H * 0.012 * v * Math.sin(a * 11), k0[2] + Math.sin(a) * r, H * 0.03 * v * Math.sin(a * 2)] }, { loop: true, root: k0, paint: (u, v) => m.flex(H * 0.01, v, u).skin(0.85, 0.3).ink(blend(pal.disc, pal.rim, v), 0.8 + 0.2 * v).glow(pal.glow, 0.35 * smooth(0.8, 1, v) * S.lit) }); m.markRole(f2, ROLE.LEAF)
  },
})

// 20. Seeds packed by the golden angle twice over, on a sphere of four dimensions.
beyond({
  id: 'dmcone', poster: 20, name: 'Hypercone artichokes', echo: 'artichokes and pine cones', palettes: ['Bruised plum', 'Verdigris', 'Kelp forge', 'Copper dusk', 'Deep lagoon', 'Ember reef'],
  about: 'A sunflower packs its seeds by turning a golden angle each time. In four dimensions there are two ways to turn at once, so this artichoke uses two golden angles, and its scales cover a whole sphere of four dimensions with no crowding anywhere.',
  nouns: ['artichoke', 'cone', 'scale', 'thistle'], genes: { scales: [240, 380, 320, 'Scales', 'tips'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.27 * g.tipSize, O = [0, H * 0.62, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 2, speed: 0.28 }), { flex, phase } = stalk4(S, O, { r: 0.034, thin: 0.7, bend: 0.05, roots: 6, flex: 0.35, lean: 0 }), n = Math.round(Math.max(120, g.scales * Math.min(1, Math.sqrt(ctx.detail) * 1.1))), from = m.n, big = Math.sqrt(320 / n), o2 = rng.range(0, 9); m.bind(flex, phase)
    for (let i = 0; i < n; i++) {
      const s = i + 0.5, t = s / n, r = Math.sqrt(t), q = Math.sqrt(1 - t), A = TAU * s / Math.SQRT2 + o2, B = TAU * s / 1.533751168755204, d = [r * Math.sin(A), q * Math.cos(B), r * Math.cos(A), q * Math.sin(B)], up = d[1]; if (up > 0.86) continue
      const lean = normN(addN(d, [0, 1, 0, 0], 0.55 + 0.35 * up)), p = [O[0] + d[0] * R * 0.62, O[1] + d[1] * R * 0.82, d[2] * R * 0.62, d[3] * R * 0.62], [x, l] = across4(lean, d), tone = fbm(d[0] * 2 + o2, d[1] * 2, d[2] * 2 + d[3], 2)
      leaf4(S, p, lean, x, l, { len: R * 0.42 * big, wid: R * 0.13 * big, curl: 0.22 + 0.2 * up, cup: -0.45, nu: 4, nv: 7, ph: i / n, sway: 0.03, soft: 0.45, gloss: 0.55, pearl: 0.12, edge: 0.32, vein: 0.12, shape: v => Math.min(1, 0.7 + v * 1.2) * (1 - v ** 3.2) ** 0.7, color: (v, e, w) => blend(blend(blend(pal.leafAt(0.08 + 0.35 * v), S.deep(w, tone * 0.4), 0.5), pal.disc, smooth(0.5, 0.95, v) * 0.7), pal.rim, smooth(0.8, 1, Math.max(v, e * v)) * 0.6) })
    }
    m.markRole(from, ROLE.FLOWER); const f = m.n; for (let i = 0; i < 46; i++) { const a = i * 2.4, r = Math.sqrt(i / 46), o = normN([Math.cos(a) * r * 0.9, 1, Math.sin(a) * r * 0.9, 0.7 * Math.sin(i * 1.7)]); stem4(S, Array.from({ length: 6 }, (_, k) => addN(O, o, R * (0.5 + 0.72 * k / 5))), { sides: 4, r: t => R * (0.008 + 0.012 * smooth(0.7, 1, t)), paint: t => m.flex(R * 0.05, t, i / 46).skin(0.7, 0.5).ink(blend(pal.disc, pal.tip, t), 0.7 + 0.3 * t).glow(pal.glow, (0.2 + 0.6 * t) * S.lit) }) } heart4(S, O, R * 0.5, { lobes: 6, glow: 0.45 }); m.markRole(f, ROLE.FLOWER)
    const f2 = m.n; for (let i = 0; i < 6; i++) { const a = i * 2.4, y = H * (0.05 + 0.045 * i), o = normN([Math.cos(a), 1, Math.sin(a), 0.35 * Math.sin(i * 2)]), [x, l] = across4(o); m.bind(0.02 * i, phase); leaf4(S, [0, y, 0, 0], o, x, l, { len: H * 0.2, wid: H * 0.04, curl: -0.3, cup: 0.3, wave: 0.1, ph: i / 6, nu: 6, nv: 14, edge: 0.1, vein: 0.35, shape: v => Math.sin(Math.PI * v ** 0.8) ** 0.7 * (0.72 + 0.28 * Math.cos(v * 40)), color: (v, _, w) => blend(pal.leafAt(0.1 + 0.55 * v), S.deep(w), 0.35) }) } m.markRole(f2, ROLE.LEAF)
  },
})

// 21. The real projective plane: a petal with one side and no edge.
beyond({
  id: 'dmorchid', poster: 21, name: 'Edgeless orchids', echo: 'slipper orchids', palettes: ['Night orchid', 'Toxic lime', 'Salt rose', 'Royal rot', 'Coral noon', 'Ultraviolet'],
  about: 'Its lip is one petal with no edge anywhere and only one side: walk on across it and you come back upside down. Our space cannot hold such a petal without folds that cross; in four dimensions it lies perfectly smooth.',
  nouns: ['orchid', 'slipper', 'lip', 'moth'], genes: { blooms: [2, 4, 3, 'Blooms', 'tips'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, n = Math.round(g.blooms), S = space(ctx, m, { Y: H * 0.6, R: H * 0.3, eye: 2.6, speed: 0.34 }), { flex, phase, at: pole } = stalk4(S, [H * 0.12, H * 0.92, 0, 0], { r: 0.018, thin: 0.5, bend: 0.12, roots: 6, reach: 0.16, flex: 0.6, lean: 0 }), way = rng.range(0, TAU)
    for (let i = 0; i < n; i++) {
      const t = 1 - i * 0.2, R = H * 0.17 * g.tipSize * (1 - 0.1 * i), a = way + i * 2.5, q = pole(t), o = [Math.cos(a), 0, Math.sin(a), 0], C = addN(addN(q, o, R * 1.15), [0, 1, 0, 0], R * 0.1), fx = flex * t * t, from = m.n, side = [-o[2], 0, o[0], 0], spot = rng.range(0, 9); m.bind(fx, phase)
      stem4(S, Array.from({ length: 8 }, (_, k) => { const z = k / 7; return addN(lerpN(q, C, z), [0, 1, 0, 0], R * 0.25 * Math.sin(Math.PI * z)) }), { sides: 6, cap: 'none', r: () => H * 0.006, paint: z => m.flex(0).skin(0.4, 0.45).ink(blend(pal.top, pal.disc, z), 0.8).glow() })
      // Steiner's surface: each point of a sphere and its opposite are one point here.
      const at = (x, y, z) => { const p = [y * z, z * x, x * y, (x * x - y * y) / 2].map(v => v * R * 2.1); return addN(addN(addN(addN(C, side, p[0]), [0, 1, 0, 0], p[1] - R * 0.35), o, p[2] + R * 0.45), [0, 0, 0, 1], p[3]) }
      sheet4(S, ctx.k(48, 28), ctx.k(20, 11), (u, v) => { const b = v * Math.PI / 2, c = u * TAU; return at(Math.cos(c) * Math.sin(b), Math.sin(c) * Math.sin(b), Math.cos(b)) }, { loop: true, root: C, paint: (u, v, w) => { const c = u * TAU, dots = smooth(0.1, 0.28, fbm(Math.cos(c) * v * 6 + spot, Math.sin(c) * v * 6, spot, 2)), rib = Math.abs(Math.cos(c * 2)) ** 8; m.flex(0).skin(0.75, 0.8, 0.25).ink(blend(blend(blend(pal.disc, pal.tip, smooth(0.2, 1, v)), S.deep(w, 0.1), 0.35), pal.throat, clamp(dots * 0.7 + rib * 0.3 * (1 - v))), 0.8 + 0.2 * v).glow(pal.glow, (0.05 + 0.4 * rib * v + 0.15 * dots) * S.lit) } })
      // Three sepals behind, two winged petals, and the column.
      for (const [b, L, W] of [[Math.PI / 2, 1.5, 0.36], [Math.PI * 1.2, 1.35, 0.3], [Math.PI * 1.8, 1.35, 0.3], [0.12, 1.55, 0.62], [Math.PI - 0.12, 1.55, 0.62]]) { const d = normN(addN(addN(mulN(side, Math.cos(b)), [0, 1, 0, 0], Math.sin(b)), [o[0], 0, o[2], 0.35 * Math.sin(b * 3)], -0.15)), [x, l] = across4(d, o); leaf4(S, C, d, x, l, { len: R * L, wid: R * W, curl: 0.2, cup: 0.15, wave: 0.05, ph: b, nu: 6, nv: 11, soft: 0.85, edge: 0.18, vein: 0.35, shape: v => Math.sin(Math.PI * v ** (W > 0.5 ? 1.25 : 0.8)) ** 0.75, color: (v, e, w) => { const stripe = Math.abs(Math.sin(e * 9 + v * 2)) ** 6; return blend(blend(blend(pal.throat, pal.backAt(0.3 + 0.7 * v), smooth(0, 0.4, v)), S.deep(w, 0.1), 0.35), pal.rim, 0.45 * stripe * v) } }) }
      heart4(S, addN(C, o, R * 0.22), R * 0.13); m.markRole(from, ROLE.FLOWER)
    }
    const f = m.n; for (let i = 0; i < 5; i++) { const a = way + i * 2.4, o = normN([Math.cos(a), 0.9, Math.sin(a), 0.35 * Math.sin(i * 2)]), [x, l] = across4(o); m.bind(0.02, phase); leaf4(S, [0, H * 0.02, 0, 0], o, x, l, { len: H * 0.4, wid: H * 0.055, curl: -0.55, cup: 0.45, nu: 4, nv: 13, gloss: 0.65, edge: 0.06, vein: 0.25, color: (v, _, w) => blend(pal.leafAt(0.06 + 0.45 * v), S.deep(w), 0.3) }) } m.markRole(f, ROLE.LEAF)
  },
})

// 22. A slice of a quaternion fractal as a fungus.
beyond({
  id: 'dmmorel', poster: 22, name: 'Quaternion morels', echo: 'morels and coral fungi', height: [0.5, 1.1], palettes: ['Kelp forge', 'Salt rose', 'Copper dusk', 'Hot spring', 'Bruised plum', 'Verdigris'],
  about: 'A morel whose cap is a slice of a fractal that lives in four dimensions, made from numbers with four parts. Every seed cuts it somewhere else, and every cut is a different mushroom from the same endless solid.',
  nouns: ['morel', 'fungus', 'brain', 'fold'], genes: { cut4: [-0.35, 0.35, 0, 'Where it is cut', 'shape'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.33 * g.tipSize, O = [0, H * 0.62, 0], C = rng.pick([[-0.2, 0.8, 0, 0], [-0.125, -0.256, 0.847, 0.0895], [-0.291, -0.399, 0.339, 0.437], [-0.213, -0.041, -0.563, -0.56], [-0.08, 0, -0.83, -0.025], [-0.445, 0.339, -0.0889, -0.562]]), S = space(ctx, m, { Y: H * 0.4, R: H * 0.5, eye: 2.8 }); ctx.body = { fourth: { amount: 0.75, bend: 0.5, speed: 0.3, hold: 0.25 } }
    m.at(); const own = { flex: 0.12, phase: rng.next() }, k = R / 1.25, from = m.n, F = (x, y, z) => juliaQ([(x - O[0]) / k, (y - O[1]) / k, (z - O[2]) / k, g.cut4], C); m.bind(own.flex, own.phase); m.root([0, O[1] - R * 0.7, 0], [0, 1, 0])
    const list0 = m.veil.length; m.held = true; m.thin(); implicit(m, { cell: R / (ctx.detail < 0.5 ? 17 : 30), min: O.map(v => v - R * 1.15), max: O.map(v => v + R * 1.15), near: () => (x, y, z) => { const core = Math.hypot(x, (y - O[1]) * 0.8, z) - R * 0.3; return Math.min(F(x, y, z).far * k - R * 0.012, core) }, write: (x, y, z, nx, ny, nz) => { const { steps } = F(x + nx * R * 0.05, y + ny * R * 0.05, z + nz * R * 0.05), pit = smooth(3, 9, steps), r = Math.hypot(x, y - O[1], z) / R, n = fbm(x / R * 5, y / R * 5, z / R * 5, 3); m.flex(0).skin(0.6, 0.45, 0.1).ink(blend(blend(pal.throat, pal.disc, smooth(0.25, 0.95, r + n * 0.3)), pal.rim, smooth(0.8, 1.15, r) * 0.6), 0.45 + 0.55 * smooth(0.3, 0.9, r)).glow(pal.glow, clamp(0.75 * pit * smooth(0.95, 0.35, r)) * ctx.lit) } }); m.held = false; m.thin(false); keepLargest(m, from, list0, O); m.markRole(from, ROLE.FLOWER)
    stalk4(S, [0, O[1] - R * 0.1, 0, 0], { r: 0.075, thin: 0.8, bend: 0.04, ribs: 7, roots: 8, reach: 0.2, flex: own.flex, lean: 0, color: t => blend(pal.base, blend(pal.top, pal.disc, 0.5), smooth(0, 0.5, t)) })
    const f = m.n; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = H * rng.range(0.14, 0.26), h = H * rng.range(0.07, 0.17), b = [Math.cos(a) * r, 0, Math.sin(a) * r, 0]; m.bind(0, 0); stem4(S, Array.from({ length: 8 }, (_, z) => addN(b, [Math.cos(a) * h * 0.2 * z / 7, h * z / 7, Math.sin(a) * h * 0.2 * z / 7, 0])), { sides: 7, r: t => H * (0.009 + 0.017 * smooth(0.55, 0.85, t)), section: (c, t) => 1 + 0.22 * Math.sin(c * 4 + t * 9) * smooth(0.5, 0.8, t), paint: (t, c) => m.flex(0).skin(0.6, 0.4).ink(blend(pal.stem, pal.disc, t), 0.6 + 0.4 * t).glow(pal.glow, 0.45 * smooth(0.6, 1, t) * (0.5 + 0.5 * Math.sin(c * 4 + t * 9)) * ctx.lit) }) } m.markRole(f, ROLE.SPORE)
  },
})
