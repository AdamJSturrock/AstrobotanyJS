// Beyond three dimensions: plants whose real bodies have four coordinates or more. What you see is their shadow in our space, turning.
// The mathematics is in src/dim/, the parts they are made of in src/parts/dim-kit.js. late: a bare seed never lands on them.
import { defineFamily } from './registry.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { blend } from '../core/color.js'
import { fbm } from '../core/noise.js'
import { ROLE } from '../motion.js'
import { branchN } from '../dim/nd.js'
import { polytope } from '../dim/polytopes.js'
import { FIVE } from '../dim/lattice.js'
import { clifford, hopfFibre } from '../dim/curves.js'
import { across4, addN, heart4, leaf4, lerpN, mulN, normN, placed, plate4, pod4, sheet4, sideways, space, stalk4, stem4, tuft4 } from '../parts/dim-kit.js'

const CALM4 = { breath: [0, 0], beat: [0, 0], throb: [0, 0], wave: [0, 0], restless: [0, 0.25], shy: [0.2, 0.6], sink: [0, 0], whole: [0, 0.2], tempo: [0.15, 0.35] }
/** One family of this habitat: what they share is written once. */
const beyond = ({ id, genes = {}, ...f }) => defineFamily({ id, habitat: 'beyond', late: true, skins: { plain: 1 }, releases: [], height: [1.2, 2.6], ...f, genes: { ...CALM4, run: [0.4, 0.9], signal: [0.15, 0.4], ...genes } })

// 1. A tree whose forks open into the fourth direction as well as our three.
beyond({
  id: 'dmtree', poster: 1, name: 'Fourfold trees', echo: 'open-grown oaks', height: [3, 6], palettes: ['Copper dusk', 'Verdigris', 'Cobalt fire', 'Jade smoke', 'Mango shade', 'Bruised plum'],
  about: 'A tree that forks in four directions instead of three. At every fork four branches stand at the same angle to each other, which our space has no room for, so as it turns some boughs shrink away and others come out of nowhere.',
  nouns: ['tree', 'bough', 'fork', 'crown'], genes: { arms: [3, 5, 4, 'Branches at a fork', 'shape'], spread: [0.55, 0.85], tiers: [3, 3], blossom: [0, 1, 0.4, 'Blossom', 'tips'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, S = space(ctx, m, { Y: H * 0.45, R: H * 0.5, eye: 2.4, tint: 0.65 }), rnd = () => rng.next(), fork = Math.round(g.arms)
    const B = branchN({ r: rnd, height: H * 0.36, radius: H * 0.05, steps: 8, up: 0.42, wander: 0.35, grammar: d => d > 2 ? null : { fork: d ? Math.min(4, fork) : fork, angle: mix(0.55, 1.05, g.spread) * (d ? 0.82 : 1), shrink: 0.66, thin: 0.66, taper: 0.74 } })
    const phase = rng.next(), flexAt = p => clamp(p[1] / H) ** 1.5 * 0.6
    stalk4(S, B[0].path.at(-1), { r: 0.066, thin: 0.6, bend: 0.03, roots: 6, reach: 0.24, flex: flexAt(B[0].path.at(-1)), lean: 0 })
    for (const b of B) {
      const top = b.r[0], end = b.r.at(-1), q = rng.range(0, 9)
      if (b.depth) stem4(S, b.path, { sides: b.depth > 2 ? 5 : 8, r: t => mix(top, end, t) * (1 + 0.35 * Math.exp(-t * 9)), section: (c, t) => 1 + 0.12 * fbm(Math.cos(c) * 1.6 + q, t * 5, Math.sin(c) * 1.6, 2), paint: (t, c, w, n, p) => { m.flex(0).bind(flexAt(p), phase).skin(0.2, 0.3).ink(blend(pal.stemAt(0.25 + 0.2 * b.depth + 0.15 * t), S.deep(w, -0.15), 0.45), 0.75 + 0.2 * Math.sin(c * 3 + q)).glow(pal.glow, 0) } })
      if (b.depth < 2) continue
      const from = m.n, tip = b.path.at(-1), L = H * 0.075
      if (b.depth === 3) { m.bind(flexAt(tip), phase); tuft4(S, tip, ctx.k(7, 4), { len: L * 1.25, wid: L * 0.34, curl: 0.25, cup: 0.3, edge: 0.12, vein: 0.25, soft: 0.75, color: (v, x, w) => blend(S.deep(w, 0.12 * v), pal.leafAt(0.35 + 0.6 * v), 0.4) }, { about: b.dir, up: 0.3 }) }
      for (const at of b.depth === 3 ? [3, 5] : [6]) { const p = b.path[at]; m.bind(flexAt(p), phase); tuft4(S, p, 2, { len: L, wid: L * 0.3, curl: 0.3, cup: 0.3, edge: 0.1, vein: 0.2, soft: 0.75, color: (v, x, w) => blend(S.deep(w, 0.05), pal.leafAt(0.25 + 0.6 * v), 0.4) }, { about: b.dir, up: 0.25 }) }
      m.markRole(from, ROLE.LEAF)
      if (b.depth === 3 && rng.next() < g.blossom * 0.45) { const f = m.n, d = b.dir; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, [s, l] = across4(d), o = normN(addN(addN(mulN(s, Math.cos(a)), l, Math.sin(a)), d, 0.75)), [s2, l2] = across4(o, d); leaf4(S, tip, o, s2, l2, { len: L * 0.95, wid: L * 0.36, curl: -0.25, cup: 0.25, nu: 4, nv: 6, edge: 0.5, vein: 0.6, color: (v) => blend(pal.throat, pal.tip, smooth(0, 0.7, v)) }) } heart4(S, addN(tip, d, L * 0.12), L * 0.16); m.markRole(f, ROLE.FLOWER) }
    }
  },
})

// 2. A hypercube of living wood with a fruit tree in the middle.
beyond({
  id: 'dmcage', poster: 2, name: 'Tesseract orchards', echo: 'trained fruit trees', height: [1.8, 3.4], palettes: ['Cobalt fire', 'Mango shade', 'Verdigris', 'Coral noon', 'Hot spring', 'Toxic lime'],
  about: 'An orchard trained round a cube of four dimensions: sixteen corners, thirty-two boughs. The small cube of boughs is the same size as the big one, only further off in the fourth direction, and as it turns the two change places.',
  nouns: ['cage', 'orchard', 'trellis', 'cube'], genes: { fruits: [0.4, 1, 0.8, 'Fruit', 'tips'], tipSize: [0.8, 1.3] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.33, O = [0, H * 0.62, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 2.5 }), P = polytope(8), tw = rng.range(0.2, 0.55), c = Math.cos(tw), s = Math.sin(tw), at = placed(O, R * 1.02, [[c, 0, s, 0], [0, 1, 0, 0], [-s, 0, c, 0], [0, 0, 0, 1]])
    const { flex, phase } = stalk4(S, [0, O[1] - R * 0.16, 0, 0], { r: 0.034, thin: 0.7, bend: 0.03, roots: 6, reach: 0.22, flex: 0.35, lean: 0 }), K = P.points.map(at), rad = R * 0.05
    for (const [a, b] of P.edges) {
      const A = K[a], B = K[b], q = rng.range(0, 9), bow = [0, 1, 2, 3].map(() => rng.range(-0.05, 0.05) * R)
      stem4(S, Array.from({ length: 13 }, (_, i) => { const t = i / 12; return addN(lerpN(A, B, t), bow, Math.sin(Math.PI * t)) }), { sides: 7, cap: 'none', r: t => rad * (0.72 + 0.75 * (2 * Math.abs(t - 0.5)) ** 5) , section: (k, t) => 1 + 0.16 * Math.sin(k * 3 + t * 9 + q), paint: (t, k, w) => { const v = Math.sin(k * 3 + t * 9 + q); m.bind(flex, phase).flex(0).skin(0.3, 0.45).ink(blend(S.deep(w, -0.05), pal.base, v < 0 ? -v * 0.4 : 0), 0.8 + 0.2 * v).glow(pal.glow2, v < -0.6 ? 0.45 * S.lit : 0) } })
      const from = m.n, d = normN(addN(B, A, -1)), [x, l] = across4(d), n = ctx.k(6, 3); for (let i = 0; i < n; i++) { const t = (i + 0.6 + rng.range(-0.2, 0.2)) / (n + 0.2), y = i * 2.4 + q, o = normN(addN(addN(mulN(x, Math.cos(y)), l, Math.sin(y)), d, 0.6)), [u, f] = across4(o); leaf4(S, addN(lerpN(A, B, t), o, rad * 0.5), o, u, f, { len: R * 0.2 * rng.range(0.7, 1.2), wid: R * 0.07, curl: 0.3, cup: 0.3, nu: 2, nv: 6, edge: 0.15, vein: 0.3, ph: rng.next(), color: (v, _, w) => blend(S.deep(w, 0.1), pal.leafAt(0.3 + 0.7 * v), 0.4) }) } m.markRole(from, ROLE.LEAF)
    }
    // Twigs from the heart to the eight corners of the far cube, and fruit hanging from its boughs.
    P.points.forEach((p, i) => { if (p[3] < 0) stem4(S, Array.from({ length: 9 }, (_, k) => { const t = k / 8; return addN(lerpN(O, K[i], t), [0, -Math.sin(Math.PI * t) * R * 0.06, 0, 0]) }), { sides: 5, r: t => rad * mix(0.75, 0.45, t), cap: 'none', paint: t => m.bind(flex, phase).flex(0).skin(0.3, 0.4).ink(pal.stemAt(0.5 + 0.4 * t), 0.85).glow(pal.glow, 0.25 * (1 - t) * S.lit) }) })
    const from = m.n; P.points.forEach((p, i) => { if (rng.next() > g.fruits) return; const L = R * 0.16 * g.tipSize * rng.range(0.8, 1.15), b = addN(K[i], [0, 1, 0, 0], -rad * 0.6); m.bind(flex, phase); pod4(S, b, [0, -1, 0, 0], { len: L * 1.5, wid: L * 0.62, profile: t => 0.12 + Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.03) ** 1.5) ** 0.75 * 0.95 * (t < 1 ? 1 : 0), sides: 12, rows: 11, section: k => 1 + 0.06 * Math.cos(k * 5), paint: (t, k, w) => { const v = Math.cos(k * 5); m.flex(0).skin(0.8, 0.75, 0.15).ink(blend(blend(pal.tip, pal.disc, smooth(0.1, 0.9, t)), pal.throat, v < 0 ? -v * 0.35 : 0), 0.8 + 0.2 * v).glow(pal.glow, (0.25 + 0.5 * smooth(0.3, 1, t) * (0.6 + 0.4 * v)) * S.lit) } }) }); m.markRole(from, ROLE.FRUIT)
    const f2 = m.n; for (let i = 0; i < 9; i++) { const a = i * 2.4, e = normN([Math.cos(a), 0.5 + 0.5 * (i % 3), Math.sin(a), (i % 3 - 1) * 0.7]), [x, l] = across4(e); leaf4(S, O, e, x, l, { len: R * 0.42, wid: R * 0.12, curl: 0.2, edge: 0.5, vein: 0.6, color: v => blend(pal.throat, pal.tip, v) }) } heart4(S, O, R * 0.12); m.markRole(f2, ROLE.FLOWER)
  },
})

// 3. A five-dimensional cube standing on its corner: one root point, then five boughs, ten, ten, five, one.
beyond({
  id: 'dmthorn', poster: 3, name: 'Penteract thorns', echo: 'acacias and blackthorn', height: [1.6, 3.2], palettes: ['Blood moon', 'Sulphur vent', 'Night orchid', 'Toxic lime', 'Ultraviolet', 'Kelp forge'],
  about: 'A cube of five dimensions, stood on one corner, already grows like a thorn bush: one foot, five boughs, ten joints, ten more, five, and one last tip. It goes from five dimensions to four to three on its way to your eye.',
  nouns: ['thorn', 'briar', 'spine', 'bramble'], genes: { bristle: [0.2, 0.6], thornLength: [0.6, 1.3, 0.9, 'Thorn length', 'cover'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.42, S = space(ctx, m, { Y: H * 0.5, R: R * 1.1, eye: 2.4 }), n = 32, pts = [], wide = rng.range(0.82, 1), hook = rng.range(0.75, 1.1), phase = rng.next()
    for (let i = 0; i < n; i++) { const p = [0, 1, 2, 3, 4].map(a => i >> a & 1), h = p.reduce((a, b) => a + b, 0) / 5, d = r => r.reduce((a, v, k) => a + v * p[k], 0); pts.push([d(FIVE.seen[0]) * R * wide, H * (0.03 + 0.9 * h ** hook), d(FIVE.seen[1]) * R * wide, d(FIVE.across[0]) * R * 0.85 + d(FIVE.across[1]) * R * 0.3]) }
    const levels = i => [0, 1, 2, 3, 4].reduce((a, b) => a + (i >> b & 1), 0), flexAt = p => clamp(p[1] / H) ** 2 * 0.4
    for (let i = 0; i < n; i++) for (let a = 0; a < 5; a++) { if (i >> a & 1) continue; const j = i | 1 << a, A = pts[i], B = pts[j], k = levels(i), r0 = H * 0.022 * 0.8 ** k, q = rng.range(0, 9), arch = [0, H * 0.035, 0, 0]
      const line = t => addN(lerpN(A, B, t), arch, Math.sin(Math.PI * t))
      stem4(S, Array.from({ length: 13 }, (_, x) => line(x / 12)), { sides: 7, cap: 'none', r: t => r0 * (mix(1, 0.8, t) + 0.55 * (2 * Math.abs(t - 0.5)) ** 6), section: (c, t) => 1 + 0.18 * Math.sin(c * 2 + t * 11 + q), paint: (t, c, w, _, p) => { const v = Math.sin(c * 2 + t * 11 + q); m.flex(0).bind(flexAt(p), phase).skin(0.25, 0.55, 0.1).ink(blend(blend(pal.stemAt(0.15 + 0.17 * (k + t)), S.deep(w, -0.12), 0.5), pal.base, v < 0 ? -v * 0.5 : 0), 0.78 + 0.22 * v).glow(pal.glow, v < -0.7 ? 0.4 * S.lit : 0) } })
      const from = m.n, d = normN(addN(B, A, -1)), [x, l] = across4(d), many = ctx.k(5, 3); for (let y = 0; y < many; y++) { const t = (y + 0.7) / (many + 0.4), c = y * 2.4 + q, o = normN(addN(addN(mulN(x, Math.cos(c)), l, Math.sin(c)), d, 0.35)), L = H * 0.05 * g.thornLength * rng.range(0.6, 1.2); m.bind(flexAt(line(t)), phase); stem4(S, [0, 1, 2, 3, 4].map(z => addN(addN(line(t), o, L * z / 4), d, L * 0.35 * (z / 4) ** 2)), { sides: 5, cap: 'none', r: z => r0 * 0.5 * (1 - z) ** 1.2, paint: z => m.flex(0).skin(0.5, 0.75, 0.1).ink(blend(pal.stem, pal.tip, smooth(0.2, 1, z)), 0.8 + 0.2 * z).glow(pal.glow, smooth(0.6, 1, z) * 0.7 * S.lit) }) } m.markRole(from, ROLE.STEM) }
    pts.forEach((p, i) => { const k = levels(i); m.bind(flexAt(p), phase); if (k > 0 && k < 4) { const from = m.n; tuft4(S, p, ctx.k(3, 2), { len: H * 0.075, wid: H * 0.02, curl: 0.35, cup: 0.3, nu: 2, nv: 6, edge: 0.2, color: (v, _, w) => blend(S.deep(w, 0.05), pal.leafAt(0.3 + 0.6 * v), 0.45) }, { up: 0.4 }); m.markRole(from, ROLE.LEAF) } else if (k >= 4) { const from = m.n, big = k === 5 ? 1.7 : 1; for (let y = 0; y < 7; y++) { const a = y / 7 * TAU, o = normN([Math.cos(a), 0.9, Math.sin(a), 0.6 * Math.cos(a * 2)]), [s, l] = across4(o); leaf4(S, p, o, s, l, { len: H * 0.07 * big, wid: H * 0.021 * big, curl: -0.35, cup: 0.35, edge: 0.6, vein: 0.5, nv: 7, color: v => blend(pal.throat, pal.disc, smooth(0, 0.6, v)) }) } heart4(S, addN(p, [0, 1, 0, 0], H * 0.012 * big), H * 0.017 * big); m.markRole(from, ROLE.FLOWER) } })
    const from = m.n; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.4, l = H * 0.16; m.bind(0, 0); stem4(S, Array.from({ length: 8 }, (_, k) => { const t = k / 7; return [Math.cos(a + t) * l * t, H * 0.035 * (1 - t) ** 2 - H * 0.008 * t, Math.sin(a + t) * l * t, Math.sin(i * 2) * l * 0.4 * t * t] }), { sides: 6, r: t => H * 0.016 * (1 - t) + H * 0.002, cap: 'point', paint: () => m.flex(0).skin(0.2, 0.3).ink(blend(pal.base, pal.stem, 0.4), 0.7).glow() }) } m.markRoot(from, [0, 0, 0])
  },
})

// 4. The 120-cell as an opened seed head.
beyond({
  id: 'dmhead', poster: 4, name: 'Dodecaplex heads', echo: 'pomegranates and lotus seed heads', palettes: ['Mango shade', 'Bruised plum', 'Blood moon', 'Hot spring', 'Copper dusk', 'Salt rose'],
  about: 'A seed head with a hundred and twenty chambers, each a perfect twelve-sided seed. They are all the same size and shape in four dimensions; the small ones at the heart are only further away.',
  nouns: ['seedhead', 'pomegranate', 'comb', 'chamber'], genes: { openness: [0.35, 0.7, 0.5, 'How far open', 'tips'], tipSize: [0.85, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.27 * g.tipSize, O = [0, H * 0.66, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 1.75, speed: 0.22, tint: 0.45 }), P = polytope(120), M = sideways(rng), at = placed(O, R, M)
    const { flex, phase } = stalk4(S, [0, O[1] - R * 0.7, 0, 0], { r: 0.034, thin: 0.75, bend: 0.07, roots: 6, flex: 0.45, lean: 0 }), top = mix(0.5, -0.15, g.openness), from = m.n
    m.bind(flex, phase)
    P.cells.forEach((cell, i) => { const c = P.middles[i]; if (c[1] > top + 0.12 * Math.sin(c[0] * 7 + c[2] * 5)) return
      const C = at(c), set = new Set(cell), faces = P.faces.filter(f => f.every(v => set.has(v))), hue = 0.5 + 0.5 * Math.sin(i * 2.4)
      for (const f of faces) { const q = f.map(v => lerpN(C, at(P.points[v]), 0.86)), mid = q.reduce((a, p) => addN(a, p, 1 / 5), [0, 0, 0, 0]), out = normN(addN(mid, C, -1)); plate4(S, q, { bulge: R * 0.045, out, rings: 1, round: 0.1, paint: (e, w) => m.flex(0).skin(0.85, 0.8, 0.2).ink(blend(blend(S.deep(w, 0.12), pal.throat, 0.25 + 0.3 * hue), pal.rim, e > 0.9 ? 0.45 : 0), 1 - 0.35 * e).glow(blend(pal.glow, pal.glow2, hue), (0.12 + 0.55 * (1 - e) ** 1.5) * S.lit) }) } })
    m.markRole(from, ROLE.FRUIT)
    const f2 = m.n; heart4(S, O, R * 0.13); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, o = normN([Math.cos(a), 0.12, Math.sin(a), 0.5 * Math.sin(a * 2)]), [s, l] = across4(o); leaf4(S, [0, O[1] - R * 0.98, 0, 0], o, s, l, { len: R * 1.25, wid: R * 0.26, curl: 0.55, cup: 0.35, nu: 4, nv: 11, edge: 0.3, vein: 0.35, wave: 0.05, ph: i / 9, color: (v, _, w) => blend(pal.backAt(v), S.deep(w), 0.4) }) } m.markRole(f2, ROLE.FLOWER)
  },
})

// 5. The 600-cell as a dandelion clock.
beyond({
  id: 'dmclock', poster: 5, name: 'Sixhundred clocks', echo: 'dandelion clocks', palettes: ['Pearl moth', 'Glacier vein', 'Void bloom', 'Night orchid', 'Salt rose', 'Sea glass'],
  about: 'A dandelion clock with a hundred and twenty parachutes, spread as evenly as anything can be over a sphere of four dimensions. Every seed has twelve neighbours, all equally near, whichever way it is turned.',
  nouns: ['clock', 'dandelion', 'puff', 'halo'], genes: { tipSize: [0.85, 1.15], silk: [0.3, 1, 0.7, 'Silk between', 'tips'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.31 * g.tipSize, O = [0, H * 0.64, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 2.1, speed: 0.26, tint: 0.5 }), P = polytope(600), at = placed(O, R, sideways(rng)), { flex, phase } = stalk4(S, [0, O[1] - R * 0.07, 0, 0], { r: 0.019, thin: 0.65, bend: 0.09, roots: 5, reach: 0.12, flex: 0.6, lean: 0 }), K = P.points.map(at), from = m.n
    m.bind(flex, phase)
    P.points.forEach((_, i) => { const p = K[i], d = normN(addN(p, O, -1)); if (d[1] < -0.93) return; const ph = rng.next()
      stem4(S, Array.from({ length: 7 }, (_, k) => lerpN(O, p, 0.1 + 0.9 * k / 6)), { sides: 4, cap: 'none', r: t => R * mix(0.011, 0.006, t), paint: (t, _, w) => m.flex(R * 0.04, t, ph).skin(0.8, 0.6).ink(blend(pal.threadAt(t), S.deep(w, 0.2), 0.35), 0.85).glow(pal.glow, (0.15 + 0.3 * t) * S.lit) })
      pod4(S, addN(O, d, R * 0.13), d, { len: R * 0.2, wid: R * 0.03, sides: 6, rows: 6, profile: t => 0.15 + Math.sin(Math.PI * Math.min(1, t + 0.04)) ** 0.8 * (1 - 0.4 * t), section: c => 1 + 0.2 * Math.cos(c * 3), paint: (t, c) => m.flex(0).skin(0.3, 0.5).ink(blend(pal.stem, pal.throat, t), 0.8 + 0.2 * Math.cos(c * 3)).glow(pal.glow2, 0.35 * t * S.lit) })
      const [s, l] = across4(d), n = ctx.k(9, 6); for (let k = 0; k < n; k++) { const a = k / n * TAU + ph, o = normN(addN(addN(mulN(s, Math.cos(a)), l, Math.sin(a)), d, 0.45)); leaf4(S, p, o, normN(addN(mulN(s, -Math.sin(a)), l, Math.cos(a))), d, { len: R * 0.2, wid: R * 0.02, curl: 0.35, cup: 0, nu: 2, nv: 5, shape: v => (1 - v) ** 0.6 * 0.6 + 0.4 * Math.sin(v * 3.1), edge: 0.5, vein: 0.35, ph, soft: 0.9, color: (v, _, w) => blend(pal.thread, S.deep(w, 0.3), 0.3) }) } })
    if (g.silk > 0.35) for (const [a, b] of P.edges) { if (rng.next() > g.silk * 0.7) continue; const A = K[a], B = K[b]; if (Math.min(A[1], B[1]) < O[1] - R * 0.9) continue; stem4(S, [0, 0.25, 0.5, 0.75, 1].map(t => addN(lerpN(A, B, t), addN(lerpN(A, B, 0.5), O, -1), -0.05 * Math.sin(Math.PI * t))), { sides: 3, cap: 'none', r: () => R * 0.0035, paint: (_, __, w) => m.flex(0).skin(0.9, 0.7).ink(S.deep(w, 0.3), 0.9).glow(pal.glow2, 0.22 * S.lit) }) }
    m.markRole(from, ROLE.SPORE); const f = m.n; heart4(S, O, R * 0.13, { lobes: 8 }); m.markRole(f, ROLE.FLOWER)
  },
})

// 6. The 24-cell, the one regular solid with no cousin in any other dimension, as a bloom.
beyond({
  id: 'dmbloom', poster: 6, name: 'Icositetra blooms', echo: 'dahlias', palettes: ['Coral noon', 'Ultraviolet', 'Mango shade', 'Bruised plum', 'Cobalt fire', 'Ember reef'],
  about: 'A bloom folded on the twenty-four-cell, a perfect solid that exists in four dimensions and in no others. Ninety-six petals, every one the same, turn through one another without ever touching.',
  nouns: ['bloom', 'dahlia', 'rosette', 'facet'], genes: { tipSize: [0.9, 1.2], gape: [0.68, 0.86, 0.78, 'Petal size', 'tips'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, R = H * 0.3 * g.tipSize, O = [0, H * 0.64, 0, 0], S = space(ctx, m, { Y: O[1], R, eye: 1.9 }), P = polytope(24), at = placed(O, R, sideways(rng)), { flex, phase } = stalk4(S, [0, O[1] - R * 0.08, 0, 0], { r: 0.026, thin: 0.6, bend: 0.08, roots: 5, flex: 0.5, lean: 0 }), K = P.points.map(at), from = m.n
    m.bind(flex, phase)
    P.faces.forEach((f, i) => { const q = f.map(v => K[v]), c = q.reduce((a, p) => addN(a, p, 1 / 3), [0, 0, 0, 0]), d = normN(addN(c, O, -1)); if (d[1] < -0.86) return
      // A petal rooted at the heart, spreading to fill its triangle.
      const [A, B, C] = [...q].sort((x, y) => x[1] - y[1]).map(p => lerpN(c, p, g.gape)), n = ctx.k(6, 4), nv = ctx.k(8, 5), dark = rng.range(0, 0.25)
      sheet4(S, n, nv, (u, v) => { const x = u * 2 - 1, t = 0.12 + 0.88 * v, e = t * t, tri = addN(lerpN(A, lerpN(B, C, u), smooth(0, 1, t)), d, R * 0.1 * Math.sin(Math.PI * u) * Math.sin(Math.PI * t) - R * 0.06 * x * x * t); return lerpN(lerpN(O, c, t * 0.9), tri, Math.min(1, e * 1.5)) }, { root: O, paint: (u, v, w) => { const x = Math.abs(u * 2 - 1), rib = Math.exp(-((x * 4) ** 2)); m.flex(R * 0.03, v, i / 96).skin(0.75, 0.55, 0.15).ink(blend(blend(pal.discAt(0.1 + 0.8 * v), S.deep(w, 0.1), 0.42), pal.throat, clamp(dark + rib * 0.35 * (1 - v))), 0.6 + 0.4 * v).glow(blend(pal.glow2, pal.glow, v), clamp(0.5 * (1 - v) ** 2 + 0.35 * rib * v + 0.45 * smooth(0.9, 1, Math.max(v, x * v))) * S.lit) } }) })
    P.points.forEach((_, i) => { const p = K[i]; stem4(S, Array.from({ length: 7 }, (_, k) => lerpN(O, p, 1.02 * k / 6)), { sides: 5, r: t => R * mix(0.012, 0.007, t), paint: t => m.flex(0).skin(0.6, 0.5).ink(pal.threadAt(t), 0.9).glow(pal.glow, 0.5 * t * S.lit) }); pod4(S, lerpN(O, p, 0.99), normN(addN(p, O, -1)), { len: R * 0.12, wid: R * 0.028, sides: 7, rows: 6, paint: (t, c) => m.flex(0).skin(0.7, 0.6).ink(blend(pal.tip, pal.thread, t), 0.85).glow(pal.glow, 0.75 * S.lit) }) })
    heart4(S, O, R * 0.13, { lobes: 6 }); m.markRole(from, ROLE.FLOWER)
  },
})
void clifford; void hopfFibre
