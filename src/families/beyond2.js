// More plants from beyond three dimensions: rings, surfaces, lattices and slices. See beyond.js.
import { beyond } from './beyond.js'
import { clamp, mix, norm, smooth, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { fbm } from '../core/noise.js'
import { surface } from '../core/shapes.js'
import { implicit } from '../core/implicit.js'
import { ROLE } from '../motion.js'
import { branchN, dotN } from '../dim/nd.js'
import { coxeterPlane, rootsE8 } from '../dim/polytopes.js'
import { across as acrossOf, ammannTiles, cornersOf, FIVE, penroseTiles, seen, SIX } from '../dim/lattice.js'
import { calabiYau, clifford, hopfFibre, juliaQ, klein, unknot } from '../dim/curves.js'
import { across4, addN, heart4, leaf4, lerpN, mulN, normN, placed, plate4, pod4, sheet4, sideways, space, stalk4, stem4, tuft4 } from '../parts/dim-kit.js'

// 7. The 5-cell: five corners, every one next to every other. As a lily.
beyond({
  id: 'dmlily', poster: 7, name: 'Pentachoron lilies', echo: 'stargazer lilies', palettes: ['Salt rose', 'Ultraviolet', 'Coral noon', 'Glacier vein', 'Bruised plum', 'Hot spring'],
  about: 'Five petals on the simplest solid of four dimensions. Every petal lies beside every other petal, and there is a web of silk between each pair: ten webs, where a flat flower could only have five.',
  nouns: ['lily', 'star', 'chalice', 'trumpet'], genes: { tipSize: [0.9, 1.2] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.34 * g.tipSize, O = [0, H * 0.56, 0, 0], S = space(ctx, m, { Y: O[1] + R * 0.3, R, eye: 2.3 }), { flex, phase } = stalk4(S, O, { r: 0.022, thin: 0.6, bend: 0.1, roots: 5, flex: 0.5, lean: 0 }), tw = rng.range(0, TAU)
    // The 5-cell in the turn that shows it as a pentagon; the throat of the flower sits below its middle.
    const at = placed([0, O[1] + R * 0.42, 0, 0], R * 0.95), V = Array.from({ length: 5 }, (_, i) => at([Math.cos(i * TAU / 5 + tw), 0.75 * Math.sin(i * 2 * TAU / 5), Math.sin(i * TAU / 5 + tw), Math.cos(i * 2 * TAU / 5)])), from = m.n
    m.bind(flex, phase)
    V.forEach((p, i) => { const d = normN(addN(p, O, -1)), L = Math.hypot(...addN(p, O, -1)), [s, l] = across4(d, [-p[0], O[1] * 0 + 0.8 * R, -p[2], -p[3]].map(v => v / R)); leaf4(S, O, d, s, mulN(l, 1), { len: L * 1.12, wid: L * 0.25, curl: -0.3, cup: -0.25, wave: 0.045, ph: i / 5, nu: 8, nv: 16, soft: 0.8, gloss: 0.5, pearl: 0.15, edge: 0.3, vein: 0.55, shape: v => (Math.sin(Math.PI * v ** 0.72) ** 0.8) * 0.96 + 0.1 * (1 - v), color: (v, x, w) => { const spot = smooth(0.35, 0.6, fbm(v * 16 + i * 7, x * 6, i, 2)) * (1 - smooth(0.35, 0.75, v)); return blend(blend(blend(pal.throat, pal.disc, smooth(0, 0.35, v)), blend(pal.rim, S.deep(w, 0.1), 0.35), smooth(0.45, 1, Math.max(v * 0.9, x * 0.8))), pal.throat, spot * 0.8) } }) })
    for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const A = V[i], B = V[j]; sheet4(S, ctx.k(8, 5), ctx.k(7, 4), (u, v) => { const t = 0.1 + 0.62 * v; return lerpN(O, lerpN(lerpN(A, B, u), O, 0.28 * Math.sin(Math.PI * u)), t) }, { glass: true, thin: false, root: O, paint: (u, v, w) => m.flex(0).skin(0.92, 0.7, 0.5).ink(blend(S.deep(w, 0.2), pal.glow2, 0.3), 0.9).glow(pal.glow2, (0.08 + 0.5 * smooth(0.86, 1, v)) * S.lit) }) }
    for (let i = 0; i < 10; i++) { const [a, b] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3], [2, 4], [3, 0], [4, 1]][i], tip = lerpN(O, lerpN(V[a], V[b], 0.5), 0.72 * (i < 5 ? 1 : 1.35)), up = [0, R * 0.16, 0, 0]; stem4(S, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return addN(lerpN(O, tip, t), up, Math.sin(Math.PI * t * 0.7)) }), { sides: 5, r: t => R * mix(0.014, 0.008, t), paint: t => m.flex(R * 0.05, t, i / 10).skin(0.6, 0.5).ink(pal.threadAt(t), 0.9).glow(pal.glow, 0.45 * t * S.lit) }); pod4(S, addN(tip, up, Math.sin(Math.PI * 0.7) - 0.05), normN([Math.cos(i), 0.25, Math.sin(i), 0.3]), { len: R * 0.13, wid: R * 0.03, sides: 7, rows: 6, paint: (t, c) => m.flex(R * 0.05, 1, i / 10).skin(0.6, 0.4).ink(blend(pal.tip, pal.glow, 0.3), 0.85).glow(pal.glow, 0.7 * S.lit) }) }
    heart4(S, O, R * 0.085); m.markRole(from, ROLE.FLOWER)
    const f = m.n; for (let i = 0; i < 6; i++) { const a = i * 2.4, y = H * (0.08 + 0.05 * i), o = normN([Math.cos(a), 0.75, Math.sin(a), 0.7 * Math.sin(i * 2)]), [s, l] = across4(o); m.bind(flex * (y / O[1]) ** 2, phase); leaf4(S, [0, y, 0, 0], o, s, l, { len: H * 0.3, wid: H * 0.028, curl: -0.45, cup: 0.4, nv: 12, edge: 0.1, vein: 0.3, color: (v, _, w) => blend(pal.leafAt(0.1 + 0.6 * v), S.deep(w), 0.4) }) } m.markRole(f, ROLE.LEAF)
  },
})

// 8. One vine wound over a flat ring that only exists in four dimensions.
beyond({
  id: 'dmvine', poster: 8, name: 'Duoprism vines', echo: 'passionflower wreaths', palettes: ['Verdigris', 'Toxic lime', 'Night orchid', 'Hot spring', 'Mango shade', 'Deep lagoon'],
  about: 'One vine that never ends, wound over a ring that is perfectly flat, like rolled paper that never creases. Such a ring needs four dimensions; as it turns, the wreath rolls through its own hole.',
  nouns: ['vine', 'wreath', 'garland', 'coil'], genes: { tipSize: [0.8, 1.2], leafiness: [0.6, 1.3, 1, 'Leaves', 'cover'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.42, O = [0, H * 0.58, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 1.65, speed: 0.28 }), [p, q] = rng.pick([[2, 5], [3, 5], [3, 4], [2, 7]]), at0 = placed(O, R * 0.95), off = rng.next(), line = t => at0(clifford((p * t + off) % 1, (q * t) % 1, 0.86)), N = 260
    // It hangs from one shoot that climbs to it from the ground, lifting into w as it goes.
    let low = 0; for (let i = 0; i < N; i++) if (S.see(line(i / N))[1] < S.see(line(low / N))[1]) low = i
    const join = line(low / N), { flex, phase } = stalk4(S, join, { r: 0.021, thin: 0.8, bend: 0.05, roots: 6, reach: 0.2, flex: 0.35, lean: 0 }), rad = H * 0.0145
    stem4(S, Array.from({ length: N + 1 }, (_, i) => line(i / N)), { sides: 7, cap: 'none', root: S.see(join), r: () => rad, section: (c, t) => 1 + 0.2 * Math.sin(c * 2 + t * 130), paint: (t, c, w) => { const v = Math.sin(c * 2 + t * 130); m.flex(0).bind(flex, phase).skin(0.35, 0.5).ink(blend(blend(S.deep(w), pal.stemAt(0.6), 0.35), pal.base, v < 0 ? -v * 0.5 : 0), 0.8 + 0.2 * v).glow(pal.glow, 0.12 * smooth(-0.2, -1, v) * S.lit) } })
    const n = ctx.count(64 * g.leafiness); for (let i = 0; i < n; i++) { const t = (i + rng.range(-0.2, 0.2)) / n, b = line((t + 1) % 1), d = normN(addN(line((t + 1.004) % 1), b, -1)), [x, l] = across4(d), a = i * 2.4, o = normN(addN(addN(mulN(x, Math.cos(a)), l, Math.sin(a)), d, 0.5)), [s, f] = across4(o), from = m.n; m.bind(flex, phase)
      if (i % 5 === 2) { for (let k = 0; k < 8; k++) { const c = k / 8 * TAU, e = normN(addN(addN(mulN(s, Math.cos(c)), f, Math.sin(c)), o, 0.35)), [s2, f2] = across4(e, o); leaf4(S, addN(b, o, rad * 1.6), e, s2, f2, { len: H * 0.085 * g.tipSize, wid: H * 0.02 * g.tipSize, curl: 0.25, cup: 0.2, nu: 4, nv: 6, edge: 0.35, vein: 0.4, color: v => blend(pal.throat, pal.disc, smooth(0.05, 0.5, v)) }) } for (let k = 0; k < 16; k++) { const c = k / 16 * TAU, e = normN(addN(addN(mulN(s, Math.cos(c)), f, Math.sin(c)), o, 0.75)); stem4(S, [0, 1, 2, 3].map(z => addN(addN(b, o, rad * 1.7), e, H * 0.045 * z / 3)), { sides: 3, r: () => H * 0.0016, paint: z => m.flex(0).skin(0.7, 0.5).ink(pal.threadAt(z), 0.9).glow(pal.glow, z * 0.8 * S.lit) }) } heart4(S, addN(b, o, rad * 2), H * 0.012); m.markRole(from, ROLE.FLOWER) }
      else { for (const k of [-0.55, 0, 0.55]) { const e = normN(addN(o, s, k)), [s2, f2] = across4(e, f); leaf4(S, addN(b, o, rad * 0.7), e, s2, f2, { len: H * 0.1 * (1 - 0.25 * Math.abs(k)), wid: H * 0.024, curl: 0.25, cup: 0.3, nu: 4, nv: 7, ph: rng.next(), edge: 0.08, vein: 0.3, color: (v, _, w) => blend(pal.leafAt(0.15 + 0.55 * v), S.deep(w, 0.05), 0.5) }) } m.markRole(from, ROLE.LEAF) } }
    const f = m.n; for (let i = 0; i < 14; i++) { const t0 = rng.next(), b = line(t0), d = normN(addN(line((t0 + 0.004) % 1), b, -1)), [x, l] = across4(d), o = normN(addN(x, l, rng.range(-1, 1))), k = rng.range(4, 7); stem4(S, Array.from({ length: 22 }, (_, z) => { const t = z / 21, c = t * TAU * k * t, h = H * 0.016 * (1 - 0.4 * t); return addN(addN(addN(b, o, H * 0.12 * t), l, h * Math.sin(c)), d, h * (Math.cos(c) - 1)) }), { sides: 4, r: z => H * 0.003 * (1 - 0.6 * z), paint: z => m.flex(H * 0.02, z, t0).skin(0.6, 0.5).ink(pal.threadAt(z), 0.9).glow(pal.glow2, 0.3 * z * S.lit) }) } m.markRole(f, ROLE.LEAF)
  },
})

// 9. Hopf's circles, each on its own stalk: an umbel of rings, every one linked through every other.
beyond({
  id: 'dmhopf', poster: 9, name: 'Hopf umbels', echo: 'alliums and agapanthus', palettes: ['Ultraviolet', 'Cobalt fire', 'Hot spring', 'Night orchid', 'Coral noon', 'Void bloom'],
  about: 'An umbel of rings, each linked once through every other ring and never touching it. They are the circles a mathematician called Hopf found in 1931: together, enough of them would fill a sphere of four dimensions without leaving a gap.',
  nouns: ['umbel', 'allium', 'chain', 'ring'], genes: { rings: [9, 16, 12, 'Rings', 'tips'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.33 * g.tipSize, O = [0, H * 0.62, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 1.55, speed: 0.36 }), base = [0, O[1] - R * 0.92, 0, 0], { flex, phase } = stalk4(S, base, { r: 0.024, thin: 0.75, bend: 0.06, roots: 5, flex: 0.45, lean: 0 }), n = Math.round(g.rings), at = placed(O, R * 0.8), from = m.n; m.bind(flex, phase)
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, lat = Math.acos(clamp(y * 0.82 - 0.05, -1, 1)), lon = i * 2.39996, f = hopfFibre(lat, lon), N = ctx.k(72, 40), hue = i / n, tone = blend(pal.discAt(0.25 + 0.7 * hue), i % 3 === 1 ? pal.tip : pal.top, i % 3 ? 0.35 : 0.1), ring = t => at(f(t)); let low = 0, d0 = 9e9; for (let k = 0; k < 90; k++) { const p = S.see(ring(k / 90)), d = Math.hypot(p[0], p[1] - base[1], p[2]); if (d < d0) { d0 = d; low = k / 90 } }
      const J = ring(low); stem4(S, Array.from({ length: 11 }, (_, k) => { const t = k / 10; return addN(lerpN(base, J, t), [J[0], 0, J[2], 0], 0.25 * Math.sin(Math.PI * t)) }), { sides: 5, cap: 'none', r: t => R * mix(0.024, 0.016, t), paint: t => m.flex(0).skin(0.4, 0.45).ink(pal.stemAt(0.55 + 0.4 * t), 0.75 + 0.2 * t).glow(pal.glow, 0.2 * t * S.lit) })
      // Each ring a petal grown into a hoop: a folded ribbon with a lit keel and a frill.
      stem4(S, Array.from({ length: N + 1 }, (_, k) => ring(low + k / N)), { root: S.see(J), sides: 10, cap: 'none', r: () => R * 0.06, section: (c, t) => 0.3 + 0.7 * Math.abs(Math.cos(c)) ** 1.4 * (1 + 0.16 * Math.sin(t * TAU * 24)), twist: TAU * 1, paint: (t, c, w) => { const x = Math.abs(Math.cos(c)); m.flex(0).skin(0.75, 0.7, 0.35).ink(blend(blend(tone, S.deep(w, 0.1), 0.35), pal.throat, (1 - x) * 0.55), 0.65 + 0.35 * x).glow(i & 1 ? pal.glow : pal.glow2, (0.1 + 0.55 * smooth(0.45, 0, x) + 0.3 * smooth(0.93, 1, x)) * S.lit) } })
      for (let k = 0; k < 5; k++) { const t = low + (k + 0.5) / 5, p = ring(t), o = normN(addN(p, O, -1)); for (let z = 0; z < 3; z++) { const [s, l] = across4(o), a = z * 2.1, e = normN(addN(addN(o, s, 0.5 * Math.cos(a)), l, 0.5 * Math.sin(a))); stem4(S, [0, 1, 2, 3].map(q => addN(p, e, R * 0.13 * q / 3)), { sides: 4, r: q => R * (0.006 + 0.012 * smooth(0.7, 1, q)), paint: q => m.flex(0).skin(0.7, 0.6).ink(blend(pal.thread, pal.glow, q * 0.4), 0.9).glow(pal.glow, 0.8 * q * S.lit) }) } }
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, o = normN([Math.cos(a), -0.15, Math.sin(a), 0.4 * Math.sin(a * 3)]), [s, l] = across4(o); leaf4(S, base, o, s, l, { len: R * 0.4, wid: R * 0.09, curl: -0.4, cup: 0.3, edge: 0.15, color: v => pal.backAt(v) }) } heart4(S, base, R * 0.07); m.markRole(from, ROLE.FLOWER)
    const f = m.n; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, o = normN([Math.cos(a), 1.1, Math.sin(a), 0.6 * Math.cos(i * 2)]), [s, l] = across4(o); m.bind(0.02, phase); leaf4(S, [0, H * 0.02, 0, 0], o, s, l, { len: H * 0.42, wid: H * 0.022, curl: -0.5, cup: 0.5, nv: 14, edge: 0.08, vein: 0.25, color: (v, _, w) => blend(pal.leafAt(0.1 + 0.6 * v), S.deep(w), 0.35) }) } m.markRole(f, ROLE.LEAF)
  },
})

// 10. The bottle with one side.
beyond({
  id: 'dmpitcher', poster: 10, name: 'Klein pitchers', echo: 'pitcher plants', palettes: ['Blood moon', 'Verdigris', 'Royal rot', 'Copper dusk', 'Toxic lime', 'Bruised plum'],
  about: 'A pitcher whose neck goes back in through its own side without making a hole. In our space it has to cut through itself; in four dimensions the neck simply goes round, and the pitcher has no inside and no outside.',
  nouns: ['pitcher', 'flask', 'gullet', 'urn'], genes: { arms: [1, 3, 2, 'Pitchers', 'shape'], tipSize: [0.9, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, n = Math.round(g.arms), S = space(ctx, m, { Y: H * 0.5, R: H * 0.36, eye: 2.6, speed: 0.3 }), way = rng.range(0, TAU)
    for (let i = 0; i < n; i++) {
      const big = [1, 0.66, 0.5][i], R = H * 0.33 * big * g.tipSize, a = way + i * 2.3, r = i ? H * (0.2 + 0.06 * i) : 0, O = [Math.cos(a) * r, H * [0.62, 0.36, 0.24][i], Math.sin(a) * r, i ? (i & 1 ? 1 : -1) * R * 0.4 : 0], yaw = way + i * 1.7, c = Math.cos(yaw), s = Math.sin(yaw), at = placed(O, R, [[c, 0, -s, 0], [0, 1, 0, 0], [s, 0, c, 0], [0, 0, 0, 1]])
      const foot = at(klein(0.75, 0)), low = [O[0], O[1] - R * 0.96, O[2], O[3]], { flex, phase } = stalk4(S, low, { r: 0.02 * big + 0.006, thin: 0.8, bend: 0.1, roots: i ? 0 : 6, flex: 0.3, lean: 0 }), from = m.n; void foot; m.bind(flex, phase)
      const nu = ctx.k(44, 24), nv = ctx.k(76, 40), q = rng.range(0, 9), skin = (glass, lo, hi) => sheet4(S, nu, Math.round(nv * (hi - lo)), (u, v) => { const t = lo + (hi - lo) * v, p = klein(t, u), rib = 1 + 0.02 * Math.sin(u * TAU * 9); return at([p[0] * rib, p[1], p[2] * rib, p[3]]) }, { loop: true, thin: !glass, glass, root: low, paint: (u, v, w) => { const t = lo + (hi - lo) * v, vein = Math.abs(Math.sin(u * TAU * 4.5 + 0.8 * fbm(u * 6, t * 12, q, 2))) ** 9, blot = smooth(0.05, 0.4, fbm(Math.cos(u * TAU) * 2.4 + q, t * 9, Math.sin(u * TAU) * 2.4, 3)); m.flex(0).skin(glass ? 0.62 : 0.6, 0.85, 0.2).ink(blend(blend(blend(pal.stem, pal.disc, smooth(0.55, 0.95, Math.abs(t - 0.5) * 2)), S.deep(w, 0.1), 0.3), pal.throat, clamp(blot * 0.6 + vein * 0.7)), 0.85).glow(pal.glow, (0.04 + 0.35 * vein) * S.lit) } })
      // The belly is clear enough to see the neck go down inside it.
      skin(true, 0, 0.5); skin(false, 0.5, 1)
      const drops = Array.from({ length: 5 }, (_, k) => at([mix(-0.1, 0.2, rng.next()), -0.72 + 0.05 * k, rng.range(-0.12, 0.12), 0])); for (const p of drops) heart4(S, p, R * rng.range(0.03, 0.06), { lobes: 3 }); m.markRole(from, ROLE.FLOWER)
      const f = m.n; for (let k = 0; k < 4; k++) { const b = way + k * 1.7 + i, o = normN([Math.cos(b), 0.8, Math.sin(b), 0.5 * Math.sin(k * 2.2)]), [x, l] = across4(o); m.bind(0.02, phase); leaf4(S, [0, H * 0.015, 0, 0], o, x, l, { len: H * 0.34 * mix(1, 0.7, i / 2), wid: H * 0.035, curl: -0.4, cup: 0.35, nv: 11, edge: 0.1, vein: 0.35, wave: 0.05, ph: k / 4, color: (v, _, w) => blend(pal.leafAt(0.1 + 0.6 * v), S.deep(w), 0.35) }) } m.markRole(f, ROLE.LEAF)
    }
  },
})

// 11. Fruit that are spheres of four dimensions, always seen as slices.
beyond({
  id: 'dmswell', poster: 11, name: 'Swellfruit trees', echo: 'plums and oranges', height: [2, 4], palettes: ['Mango shade', 'Hot spring', 'Deep lagoon', 'Coral noon', 'Ember reef', 'Toxic lime'],
  about: 'Its fruit are balls of four dimensions, and only the slice that lies in our space can be seen. As each one passes through, it appears as a point, swells, ripens, shrinks and is gone, like a ball sinking through the surface of a pond.',
  nouns: ['fruit', 'orb', 'plum', 'tide'], genes: { fruits: [22, 40, 30, 'Fruit', 'tips'], tipSize: [0.85, 1.2] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, S = space(ctx, m, { Y: H * 0.5, R: H * 0.42, eye: 3.2, speed: 0.12, hold: 0.05, tint: 0.4 }), rnd = () => rng.next(), phase = rng.next(), flexAt = p => clamp(p[1] / H) ** 1.5 * 0.5
    const B = branchN({ r: rnd, height: H * 0.34, radius: H * 0.04, steps: 8, up: 0.3, wander: 0.4, grammar: d => d > 1 ? null : { fork: d ? 3 : 4, angle: d ? 0.7 : 0.85, shrink: d ? 0.72 : 1, thin: 0.7, taper: 0.7 } }).map(b => ({ ...b, path: b.path.map(p => [p[0], p[1], p[2], p[3] * 0.35]) }))
    stalk4(S, B[0].path.at(-1), { r: 0.05, thin: 0.6, bend: 0.05, roots: 6, reach: 0.24, flex: flexAt(B[0].path.at(-1)), lean: 0 })
    for (const b of B.slice(1)) stem4(S, b.path, { sides: 7, r: t => mix(b.r[0], b.r.at(-1), t) * (1 + 0.3 * Math.exp(-t * 9)), paint: (t, c, w, n, p) => m.flex(0).bind(flexAt(p), phase).skin(0.25, 0.35).ink(blend(pal.stemAt(0.3 + 0.2 * b.depth + 0.2 * t), S.deep(w), 0.3), 0.75 + 0.2 * Math.sin(c * 3)).glow() })
    const ends = B.filter(b => b.depth > 1), n = ctx.count(g.fruits) + 6, f0 = m.n
    for (const b of ends) for (const k of [3, 5, 8]) { m.bind(flexAt(b.path[k]), phase); tuft4(S, b.path[k], k === 8 ? 5 : 3, { len: H * 0.105, wid: H * 0.026, curl: 0.4, cup: 0.35, nu: 4, nv: 7, edge: 0.08, vein: 0.25, color: (v, _, w) => blend(pal.leafAt(0.15 + 0.6 * v), S.deep(w), 0.35) }, { about: b.dir, up: 0.5 }) } m.markRole(f0, ROLE.LEAF)
    for (let i = 0; i < n; i++) { const b = ends[i % ends.length], p = b.path[2 + Math.floor(rng.next() * 7)], r = H * 0.062 * g.tipSize * rng.range(0.7, 1.15), drop = H * rng.range(0.06, 0.2), c = [p[0], p[1] - drop - r * 0.6, p[2], p[3] + rng.range(-0.55, 0.55) * r]; m.bind(flexAt(p), phase)
      stem4(S, Array.from({ length: 7 }, (_, k) => lerpN(p, c, k / 6)), { sides: 4, cap: 'none', r: () => H * 0.0025, paint: t => m.flex(0).skin(0.5, 0.5).ink(pal.threadAt(t * 0.5), 0.85).glow(pal.glow, 0.5 * t * S.lit) })
      const from = m.n, q = rng.range(0, 9), at = S.see(c), k0 = S.size(c[3]), ball = (rad, glass, paint) => { m.root([p[0], p[1], p[2]].map((v, j) => S.see(p)[j]), [0, -1, 0]); m.hyper(at[3], { at: at.slice(0, 3), slice: true }); m.held = true; surface(m, ctx.sides(18), ctx.k(12, 7), (u, v) => { const a = u * TAU, e = v * Math.PI, o = 1 + (glass ? 0.02 : 0.07) * Math.cos(a * 6) * Math.sin(e); return [at[0] + Math.cos(a) * Math.sin(e) * rad * o, at[1] - Math.cos(e) * rad, at[2] + Math.sin(a) * Math.sin(e) * rad * o] }, { loop: true, glass, paint }); m.held = false; m.hyper(null) }
      ball(r * k0 * 0.62, false, (u, v) => { const l = 0.5 + 0.5 * Math.cos(u * TAU * 6); m.flex(0).skin(0.85, 0.7, 0.1).ink(blend(pal.throat, pal.tip, l * 0.7), 0.7 + 0.3 * l).glow(pal.glow, (0.45 + 0.4 * l) * S.lit) })
      ball(r * k0, true, (u, v) => m.flex(0).skin(0.7, 0.95, 0.35).ink(blend(blend(pal.disc, pal.rim, v), pal.top, smooth(0.1, 0.5, fbm(u * 5 + q, v * 5, q, 2)) * 0.4), 0.95).glow(pal.glow2, 0.12 * S.lit)); m.markRole(from, ROLE.FRUIT) }
  },
})

// 12. A fern seen only as a slice.
beyond({
  id: 'dmfern', poster: 12, name: 'Slice ferns', echo: 'shuttlecock ferns', height: [0.9, 1.8], palettes: ['Jade smoke', 'Verdigris', 'Glacier vein', 'Deep lagoon', 'Toxic lime', 'Night orchid'],
  about: 'It has sixty fronds in four dimensions, but only the slice in our space shows. As it turns, a frond grows out of nothing, opens, thins to a line of light and is gone while its neighbour is just beginning.',
  nouns: ['fern', 'frond', 'plume', 'sliver'], genes: { fronds: [48, 70, 60, 'Fronds in all', 'shape'], reach: [0.8, 1.2] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, L = H * 0.95 * g.reach, S = space(ctx, m, { Y: H * 0.4, R: L, eye: 6, view: 'slice', speed: 0.13, hold: 0, T: H * 0.17, tint: 0.35 }), n = Math.round(g.fronds), phase = rng.next(), from = m.n
    for (let i = 0; i < n; i++) { // evenly over every direction that is flat to the ground: a whole sphere of them
      const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), flat = [r * Math.cos(a), 0, r * Math.sin(a), y], up = rng.range(0.85, 1.25), len = L * rng.range(0.8, 1.1), at = t => addN(mulN(flat, len * (0.62 * t + 0.1 * t * t)), [0, 1, 0, 0], H * 0.03 + len * (up * t - 0.72 * up * t ** 2.2)), k = ctx.k(16, 9), ph = rng.next()
      stem4(S, Array.from({ length: 13 }, (_, j) => at(j / 12)), { sides: 5, r: t => H * 0.0085 * (1 - 0.8 * t), paint: t => m.bind(0.35 * t * t, phase).flex(0).skin(0.35, 0.45).ink(pal.stemAt(0.4 + 0.5 * t), 0.7 + 0.3 * t).glow(pal.glow, 0.25 * t * S.lit) })
      for (let j = 0; j < k; j++) { const t = 0.14 + 0.84 * (j + 0.5) / k, p = at(t), d = normN(addN(at(Math.min(1, t + 0.02)), at(t - 0.02), -1)), [s, l] = across4(d), w = len * 0.2 * Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.75; m.bind(0.35 * t * t, phase); for (const z of [-1, 1]) { const e = normN(addN(addN(mulN(s, z), d, 0.5), l, 0.1)), [s2] = across4(e, l); leaf4(S, p, e, s2, l, { len: w, wid: w * 0.2, curl: -0.18, cup: 0.15, nu: 2, nv: 5, sway: 0.1, ph, edge: 0.08, vein: 0.25, shape: v => Math.sin(Math.PI * (0.18 + 0.8 * v)) ** 0.7, color: v => pal.leafAt(0.12 + 0.35 * t + 0.4 * v) }) } } }
    m.markRole(from, ROLE.LEAF); const f = m.n
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, h = H * rng.range(0.12, 0.2); m.bind(0.02, phase); stem4(S, Array.from({ length: 22 }, (_, k) => { const t = k / 21, c = Math.max(0, t - 0.45) / 0.55, z = c * 8.5, r = H * 0.03 * (1 - 0.8 * c); return [Math.cos(a) * (H * 0.035 + H * 0.02 * t + (t > 0.45 ? r * Math.sin(z) : 0)), h * Math.min(1, t / 0.45) + (t > 0.45 ? H * 0.03 - r * Math.cos(z) : 0), Math.sin(a) * (H * 0.035 + H * 0.02 * t + (t > 0.45 ? r * Math.sin(z) : 0)), 0] }), { sides: 6, r: t => H * 0.012 * (1 - 0.6 * t), paint: t => m.flex(0).skin(0.5, 0.4).ink(blend(pal.stem, pal.tip, t), 0.85).glow(pal.glow, 0.5 * t * S.lit) }) }
    heart4(S, [0, H * 0.035, 0, 0], H * 0.055, { lobes: 7, glow: 0.35, color: pal.base }); m.markRole(f, ROLE.LEAF)
    stalk4(S, [0, H * 0.04, 0, 0], { r: 0.045, thin: 0.9, bend: 0, roots: 7, reach: 0.22, flex: 0.02, lean: 0 })
  },
})
export { acrossOf, ammannTiles, calabiYau, cornersOf, coxeterPlane, dotN, FIVE, implicit, juliaQ, norm, penroseTiles, plate4, rootsE8, seen, SIX, sideways, unknot }
