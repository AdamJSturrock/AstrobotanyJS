// Plants whose form is a shadow from 8 to 32 dimensions. The bodies behind them have more corners than could ever be listed; src/dim/fold.js
// walks a few rings of them exactly, and src/parts/fold-kit.js lets those rings live. Every seed draws its own body, so each family
// invents forms instead of varying one. late: a bare seed never lands on them.
import { beyond } from './beyond.js'
import { ROLE } from '../motion.js'
import { foldLoops, foldReach } from '../dim/fold.js'
import { addN, across4, blend, bud, clamp, kernel, lerpN, mix, mulN, normN, ribs, shapeOf, skins, smooth, TAU, wayOf } from '../parts/fold-kit.js'
import { heart4, leaf4, sheet4, space, stalk4, stem4 } from '../parts/dim-kit.js'

const DIMS = [8, 32, 16, 'Dimensions', 'shape'], EYE = [Math.cos(1.07), 0, Math.sin(1.07)] // where the pictures are taken from
/** A head's own directions: along `y`, and two square to it. Points come in as front view x, y, height, hidden. */
const set = (O, y, R) => { const l = Math.hypot(...y), u = y.map(v => v / l), x = normN([u[2], 0, -u[0]].every(v => Math.abs(v) < 1e-3) ? [1, 0, 0] : [u[2], 0, -u[0]]), z = [u[1] * x[2] - u[2] * x[1], u[2] * x[0] - u[0] * x[2], u[0] * x[1] - u[1] * x[0]]; return { y: [...u, 0], at: (a, b, h, w) => [O[0] + (x[0] * a + z[0] * b + u[0] * h) * R, O[1] + (x[1] * a + z[1] * b + u[1] * h) * R, O[2] + (x[2] * a + z[2] * b + u[2] * h) * R, w * R], way: (a, b, h) => normN([...[0, 1, 2].map(i => x[i] * a + z[i] * b + u[i] * h), 0]) } }

// 1. A flower whose crown is the front view of the body itself.
beyond({
  id: 'forose', poster: 3, name: 'Mirror roses', echo: 'passion flowers', height: [1, 2.2], palettes: ['Night orchid', 'Hot spring', 'Coral noon', 'Ultraviolet', 'Mango shade', 'Salt rose', 'Cobalt fire'],
  about: 'A flower whose crown is the shadow of a body with up to thirty-two directions, seen from where it repeats most often. Its ribs run along true edges of that body, and its anthers stand on the corners.',
  nouns: ['rose', 'crown', 'mirror', 'passion flower'], genes: { dims: DIMS, tipSize: [0.85, 1.15], shy: [0.3, 0.7] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, way = wayOf(ctx, ['dish', 'swept', 'bell', 'star', 'spire', 'double']), R = H * { dish: 0.4, swept: 0.38, bell: 0.36, star: 0.44, spire: 0.32, double: 0.36 }[way] * g.tipSize, s = shapeOf(ctx, { rings: 3 }), K = s.fold, up = { dish: 0.35, swept: 0.55, bell: -0.35, star: 0.25, spire: 1.5, double: 0.5 }[way], O = [0, H * (way === 'bell' ? 0.82 : way === 'spire' ? 0.52 : 0.66), 0]
    const S = space(ctx, m, { Y: O[1], R, eye: 3, tint: 0.4 }), F = set(O, [EYE[0], up, EYE[2]], R), high = { dish: r => 0.12 + 0.3 * r * r, swept: r => 0.45 - 0.85 * r * r, bell: r => 0.95 * r ** 1.6, star: r => 0.1 + 0.14 * r, spire: r => 1.25 * (1 - r), double: r => 0.1 + 0.3 * r * r }[way], wide = way === 'bell' ? r => 0.85 * Math.sin(Math.min(1.35, r * 1.5)) : r => r
    const { flex, phase, at: up4 } = stalk4(S, [...addN(O, F.y.slice(0, 3), -R * 0.1), 0], { r: 0.02, thin: 0.7, bend: way === 'bell' ? 0.12 : 0.06, roots: 6, reach: 0.18, flex: 0.45, lean: 0 }); m.bind(flex, phase)
    const at = (i, more = 1, rise = 0) => { const r = s.far[i], a = s.way[i], q = wide(r) * more; return F.at(Math.cos(a) * q, Math.sin(a) * q, high(r) + 0.1 * (s.deep[i] - 0.5) + rise, 0.26 * s.points[i][2]) }
    // The receptacle: the stalk goes on into the head and swells where the petals sit on it.
    { const a = F.at(0, 0, -0.12, 0), b = F.at(0, 0, high(0) + 0.03, 0), seat = clamp((high(0.1) - 0.07 + 0.12) / (high(0) + 0.15)); stem4(S, Array.from({ length: 9 }, (_, i) => lerpN(a, b, i / 8)), { sides: 10, r: t => R * (0.045 + 0.075 * Math.exp(-(((t - seat) / 0.22) ** 2))), section: c => 1 + 0.06 * Math.cos(c * 5), paint: (t, c) => m.flex(0).skin(0.35, 0.4).ink(blend(pal.stemAt(0.9), pal.throat, smooth(seat, 1, t)), 0.7 + 0.2 * Math.cos(c * 5)).glow(pal.glow, 0) }) }
    // Petals: one behind each corner of the rim, longer than it is far, so the crown gets an outline of its own.
    const rim = s.rings[0], step = Math.max(1, Math.round(rim.length / clamp(rim.length, K, way === 'star' ? 9 : 16) )), plan = rng.pick(['blade', 'spoon', 'heart']), long = { dish: 1.32, swept: 1.4, bell: 1.12, star: 1.75, spire: 1.25, double: 1.3 }[way], f0 = m.n, outline = { blade: v => Math.sin(Math.PI * v ** 0.75) ** 0.9, spoon: v => 0.3 * (1 - v) + Math.sin(Math.PI * v ** 1.7) ** 0.8, heart: v => Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.02) ** 1.15) ** 0.55 }[plan], n = Math.floor(rim.length / step)
    const petals = (rot, reach, low, tone) => { for (let k = 0; k < n; k++) { const i = rim[k * step], a = s.way[i] + rot, d = F.way(Math.cos(a), Math.sin(a), (high(1) - high(0.35)) * (way === 'bell' ? 1.1 : 0.75) + low), b = F.at(Math.cos(a) * 0.1, Math.sin(a) * 0.1, high(0.1) - 0.07 + low * 0.1, 0), side = F.way(-Math.sin(a), Math.cos(a), 0), l = [0, 1, 2, 3].map(q => F.y[q] - d[q] * d.reduce((e, v, j) => e + v * F.y[j], 0))
      leaf4(S, b, d, side, normN(l), { len: R * reach * long, wid: R * reach * clamp(2.6 / n, 0.12, 0.42) * (way === 'star' ? 0.75 : 1), curl: { swept: -0.35, bell: -0.45, star: 0.12, spire: -0.2 }[way] ?? 0.22, cup: 0.22, nu: 6, nv: 12, shape: outline, ph: k / n, wave: way === 'star' ? 0 : 0.03, edge: 0.22, vein: 0.14, pearl: 0.15, color: (v, x) => blend(blend(blend(pal.base, pal.throat, 0.35), pal.disc, smooth(0.25, 0.75, v)), pal.rim, smooth(0.6, 1, Math.max(v, x)) * 0.6 + tone * v) }) } }
    petals(0, 1, 0, 0); if (way === 'double' || way === 'dish') petals(Math.PI / n, 0.74, 0.22, 0.12)
    // The crown: ribs, their skins, and a bud on every corner of the walks round.
    const lift = F.y; skins(S, s, i => at(i, 0.92, 0.12), { lift, bulge: 0.16, paint: ({ v, x, w }) => m.ink(blend(pal.throat, S.deep(w, 0.2), 0.4 + 0.5 * v), 0.7 + 0.3 * v).glow(pal.glow2, (0.15 + 0.45 * x ** 6 * v) * S.lit) })
    ribs(S, s, i => at(i, 0.92, 0.14), { lift, bow: 0.16, r: (k, out) => R * [0.03, 0.025, 0.015][k] * (1.15 - 0.35 * out), paint: ({ t, c, w, k, kind, seam }) => m.skin(0.5, 0.65, 0.15).ink(blend(kind % 2 ? pal.rim : pal.tip, S.deep(w, 0.1), 0.35 - 0.2 * seam), 0.6 + 0.4 * Math.max(seam, Math.sin(Math.PI * t))).glow(kind % 2 ? pal.glow2 : pal.glow, (0.12 + 0.5 * seam) * S.lit) })
    // Filaments carry the innermost walk from the heart.
    const inner = s.rings.at(-1); for (const i of new Set(inner)) { const e = at(i, 0.92, 0.14), b = F.at(0, 0, high(0) - 0.02, 0); stem4(S, Array.from({ length: 7 }, (_, k) => addN(lerpN(b, e, k / 6), F.y, Math.sin(Math.PI * k / 6) * R * 0.05)), { sides: 5, cap: 'none', r: t => R * mix(0.02, 0.016, t), paint: t => m.flex(0).skin(0.5, 0.5).ink(blend(pal.throat, pal.stem, 0.4 * t), 0.7 + 0.3 * t).glow(pal.glow, 0.4 * (1 - t) * S.lit) }) }
    s.rings.forEach((ring, q) => [...new Set(ring)].forEach((i, k) => { const a = s.way[i], d = F.way(Math.cos(a) * 0.7, Math.sin(a) * 0.7, 1); bud(S, at(i, 0.92, 0.14), d, { len: R * [0.17, 0.12, 0.13][q], wid: R * [0.04, 0.034, 0.038][q], look: q ? 'seed' : 'tear', ph: k / ring.length }) }))
    heart4(S, F.at(0, 0, high(0) + 0.05, 0), R * 0.12, { lobes: Math.min(8, K) }); m.markRole(f0, ROLE.FLOWER)
    const f1 = m.n; for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.11, a = i * 2.4 + rng.range(0, 1), d = normN([Math.cos(a), 0.7, Math.sin(a), 0]), [x, l] = across4(d); leaf4(S, up4(t), d, x, l, { len: H * 0.17 * (1 - t * 0.6), wid: H * 0.035, curl: -0.4, cup: 0.2, nu: 4, nv: 8, edge: 0.2, vein: 0.4, ph: i / 5, color: v => blend(pal.stemAt(0.5), pal.leafAt(0.4 + 0.5 * v), 0.7) }) } m.markRole(f1, ROLE.LEAF)
  },
})

// 2. What is left of a fruit when its flesh is gone: a cage of veins with the seed alight inside.
beyond({
  id: 'folantern', poster: 2, name: 'Fold lanterns', echo: 'ground cherries gone to skeleton', height: [0.9, 1.9], palettes: ['Mango shade', 'Hot spring', 'Copper dusk', 'Jade smoke', 'Blood moon', 'Toxic lime', 'Glacier vein'],
  about: 'A fruit eaten down to its veins. The net is a many-dimensional body folded round a hollow: its rim gathers at the stalk and its middle hangs lowest, and one seed goes on glowing in the dark inside.',
  nouns: ['lantern', 'fruit', 'cage', 'skeleton'], genes: { dims: DIMS, windows: [0.35, 0.85, 0.6, 'Skin left', 'tips'], tipSize: [0.85, 1.15] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, way = wayOf(ctx, ['globe', 'pear', 'spindle', 'gourd', 'crown', 'trio']), R = H * { globe: 0.27, pear: 0.25, spindle: 0.2, gourd: 0.22, crown: 0.3, trio: 0.16 }[way] * g.tipSize, tall = { globe: 1, pear: 1.3, spindle: 1.75, gourd: 1.5, crown: 0.72, trio: 1.15 }[way], S = space(ctx, m, { Y: H * 0.55, R: way === 'trio' ? R * 2 : R, eye: 3, tint: 0.4 }), stand = way === 'crown' || way === 'globe'
    // Half its width at height t, 0 the foot of the fruit .. 1 its neck.
    const wide = { globe: t => Math.sin(Math.PI * clamp(t * 0.96 + 0.02)) ** 0.75, pear: t => Math.sin(Math.PI * clamp(t) ** 0.7) ** 0.8 * (1.05 - 0.45 * t), spindle: t => Math.sin(Math.PI * clamp(t * 0.98 + 0.01)) ** 1.25, gourd: t => 0.62 * Math.exp(-(((t - 0.78) / 0.17) ** 2)) + Math.exp(-(((t - 0.3) / 0.22) ** 2)), crown: t => t < 0.75 ? Math.sin(Math.PI * clamp(t * 0.85 + 0.03)) ** 0.6 : mix(Math.sin(Math.PI * (0.75 * 0.85 + 0.03)) ** 0.6, 1.25, (t - 0.75) / 0.25), trio: t => Math.sin(Math.PI * clamp(t * 0.96 + 0.02)) ** 0.8 }[way]
    const fruits = way === 'trio' ? [0, 1, 2] : [0], top = way === 'trio' ? H * 0.95 : stand ? H * 0.42 : H * 0.98, a0 = -1.07 + Math.PI / 2 + 0.3 // hung across the picture
    let hold; if (stand) hold = stalk4(S, [0, top - R * tall * 0.04, 0, 0], { r: 0.024, thin: 0.75, bend: 0.05, roots: 6, reach: 0.22, flex: 0.3, lean: 0 }); else {
      // A crook that bows over, and the fruit on a string from its end.
      const over = t => { const a = Math.PI * (0.98 - 1.02 * t); return [Math.cos(a0) * H * (-0.02 + 0.18 * Math.cos(a)), H * (0.62 + 0.34 * Math.sin(a) ** 0.9 * (1 - 0.12 * t)), Math.sin(a0) * H * (-0.02 + 0.18 * Math.cos(a)), 0] }
      hold = stalk4(S, over(0.015), { r: 0.026, thin: 0.7, bend: 0.05, roots: 6, reach: 0.2, flex: 0.3, lean: 0 }); m.bind(hold.flex, hold.phase)
      stem4(S, Array.from({ length: 19 }, (_, i) => over(i / 18 * 0.76)), { sides: 8, cap: 'round', r: t => H * mix(0.0185, 0.009, t), section: c => 1 + 0.07 * Math.sin(c * 5), paint: (t, c) => m.flex(0).skin(0.3, 0.4).ink(pal.stemAt(0.7 + 0.3 * t), 0.75 + 0.2 * Math.sin(c * 5)).glow(pal.glow, 0) }); hold.over = over
    }
    m.bind(hold.flex, hold.phase)
    fruits.forEach(q => {
      // Hoops are true walks round the body that never cross: the rim is the belly, the walks further in are laid above and below it, as
      // the front and the back of one shape. Ribs run over them from the foot to the neck.
      const s = shapeOf(ctx, { salt: q, rings: 2 }), loops = foldLoops(s, { count: 3, gap: 0.08 }), size = R * (way === 'trio' ? [1.1, 0.85, 0.7][q] : 1), L = size * tall * 2, neck = stand ? null : hold.over(way === 'trio' ? [0.3, 0.53, 0.76][q] : 0.76), str = stand ? 0 : H * (way === 'trio' ? [0.24, 0.05, 0.2][q] : 0.03), foot = stand ? [0, top, 0, 0] : [neck[0], neck[1] - str - L, neck[2], 0], open = way === 'crown', from = m.n, rib = size * (way === 'trio' ? 0.062 : 0.052)
      if (!stand) stem4(S, Array.from({ length: 6 }, (_, i) => addN(neck, [0, -1, 0, 0], str * i / 5 * 1.04)), { sides: 6, cap: 'none', r: () => H * 0.007, paint: () => m.flex(0).skin(0.3, 0.4).ink(pal.stemAt(0.9), 0.8).glow() })
      const on = (a, t, w = 0, out = 1) => { const r = Math.max(0.03, wide(t)) * size * out; return [foot[0] + Math.cos(a) * r, foot[1] + L * t, foot[2] + Math.sin(a) * r, w] }, n = loops.length, ups = open ? n === 3 ? [0.97, 0.62, 0.3] : [0.97, 0.5] : n === 3 ? [0.5, 0.75, 0.9] : [0.5, 0.79], lean = q => { let l = 0, h = 9; for (const p of loops[q]) { const r = Math.hypot(p[0], p[1]); l = Math.max(l, r); h = Math.min(h, r) } return [h, l] }
      // Each hoop: at which height, on which walk. The zigzag of the walk becomes its rise and fall.
      const hoops = (n === 1 ? [[open ? 0.97 : 0.5, 0, 1], [0.27, 0, -1], ...(open ? [] : [[0.76, 0, 1]])] : [...ups.slice(0, n).map((t, q) => [t, q, 1]), ...(open ? [] : ups.slice(1, n).map((t, q) => [1 - t, q + 1, -1]))]).map(([t, q, sign]) => { const [lo, hi] = lean(q), up = 0.11 / Math.max(0.12, hi - lo); return { t, loop: loops[q], high: r => t + sign * up * (r - (lo + hi) / 2) } }).sort((a, b) => a.t - b.t), hw = 0.16 * size
      const M = s.fold >= 12 ? s.fold / 2 : s.fold < 6 ? s.fold * 2 : s.fold, a1 = Math.atan2(loops[0][0][1], loops[0][0][0]), end = open ? 0.97 : 1
      for (const [k, { loop, high }] of hoops.entries()) { const N = loop.length, fine = S.ctx.fine > 0.5 ? 3 : 2, pts = Array.from({ length: N * fine + 1 }, (_, i) => { const p = loop[Math.floor(i / fine) % N], e = loop[(Math.floor(i / fine) + 1) % N], t = i % fine / fine, x = mix(p[0], e[0], t), y = mix(p[1], e[1], t); return on(Math.atan2(y, x), clamp(high(Math.hypot(x, y)), 0.02, 0.985), hw * mix(p[2], e[2], t) * 0.6) })
        stem4(S, pts, { sides: 7, cap: 'none', r: () => rib * (k === hoops.findIndex(h => h.loop === loops[0]) ? 0.8 : 0.62), paint: (t, c, w) => m.flex(0).skin(0.35, 0.55, 0.1).ink(blend(S.deep(w, 0.18), pal.base, 0.12), 0.72 + 0.28 * Math.max(0, Math.sin(c))).glow(pal.glow, 0.35 * smooth(0.5, 1, Math.sin(c)) * S.lit) }) }
      for (let k = 0; k < M; k++) { const a = a1 + k / M * TAU, P = Array.from({ length: 19 }, (_, i) => { const t = i / 18 * end, c = Math.sin(Math.PI * i / 18); return on(a, t, 0, 1 + 0.02 * c) }); if (!open) P[18] = [foot[0], foot[1] + L, foot[2], 0]; P[0] = [foot[0], foot[1] - L * 0.004, foot[2], 0]
        stem4(S, P, { sides: 8, cap: open ? 'round' : 'none', r: t => rib * (0.42 + 0.75 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05)) ** 1.2), section: c => 1 + 0.1 * Math.cos(c * 2), paint: (t, c) => m.flex(0).skin(0.35, 0.55, 0.1).ink(blend(blend(pal.stem, pal.top, 0.3 + 0.5 * t), pal.rim, 0.45 * smooth(0.3, 1, Math.sin(c))), 0.68 + 0.32 * Math.max(0, Math.sin(c))).glow(pal.glow, 0.12 * smooth(0.6, 1, Math.sin(c)) * S.lit) }) }
      // Thin skin, still alight, in some of the windows. Those towards the eye stay open, so the seed is seen.
      const at = (h, a) => clamp(h.high(foldReach(h.loop, a)), 0.02, 0.985), levels = [{ t: 0, flat: 0.05 }, ...hoops, ...(open ? [] : [{ t: 1, flat: 0.95 }])], nu = Math.max(3, Math.round(6 * S.ctx.fine)), nv = Math.max(3, Math.round(6 * S.ctx.fine))
      for (let j = 0; j + 1 < levels.length; j++) for (let k = 0; k < M; k++) {
        const mid = a1 + (k + 0.5) / M * TAU, face = (Math.cos(mid) * EYE[0] + Math.sin(mid) * EYE[2]) / Math.hypot(EYE[0], EYE[2]); if (face > 0.3 || (k * 0.618 + j * 0.31) % 1 > g.windows) continue
        const A = levels[j], B = levels[j + 1], pin = (h, a) => h.flat ?? at(h, a), skin = (u, v) => { const a = a1 + (k + u) / M * TAU, puff = 1 + 0.05 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return on(a, mix(pin(A, a), pin(B, a), v), 0, puff) }
        sheet4(S, nu, nv, skin, { root: skin(0.5, 0), paint: (u, v) => { const e = Math.max(Math.abs(u * 2 - 1), Math.abs(v * 2 - 1)) ** 4, vein = Math.max(0, Math.cos((u - 0.5) * 9 + (v - 0.5) * 3 * (u < 0.5 ? 1 : -1))) ** 12; m.flex(0).skin(0.95, 0.35, 0.2).ink(blend(blend(pal.disc, pal.tip, 0.4), pal.rim, 0.5 * e), 0.62 + 0.38 * e).glow(pal.glow, (0.13 + 0.16 * e + 0.2 * vein) * S.lit) } })
      }
      if (open) for (let k = 0; k < M; k++) { const a = a1 + k / M * TAU; bud(S, on(a, 0.97), [Math.cos(a), 1.6, Math.sin(a), 0], { len: size * 0.42, wid: size * 0.09, look: 'tear', ph: k * 0.37 % 1 }) }
      // The seed, large and alone in the dark, on a string of its own.
      const t = { gourd: 0.3, pear: 0.36, crown: 0.42 }[way] ?? 0.46, c = [foot[0], foot[1] + L * t, foot[2], 0], f = Math.min(0.46, 0.4 * wide(t) + 0.06) * size; stem4(S, Array.from({ length: 13 }, (_, i) => lerpN([foot[0], stand ? foot[1] : foot[1] + L, foot[2], 0], c, i / 12)), { sides: 6, cap: 'none', r: () => size * 0.028, paint: () => m.flex(0).skin(0.5, 0.5).ink(pal.throat, 0.7).glow(pal.glow, 0.35 * S.lit) })
      kernel(S, c, f * 0.88, { ridges: clamp(s.fold, 5, 8), twist: rng.range(-1, 1), glow: 1 }); m.markRole(from, ROLE.FRUIT)
    })
    const f1 = m.n; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + rng.range(-0.3, 0.3), b = hold.at(0.03), d = normN([Math.cos(a), 0.85, Math.sin(a), 0]), [x, l] = across4(d); leaf4(S, b, d, x, l, { len: H * rng.range(0.16, 0.26), wid: H * 0.03, curl: -0.6, cup: 0.25, nu: 4, nv: 8, edge: 0.15, vein: 0.35, ph: i / 6, color: v => blend(pal.stemAt(0.4), pal.leafAt(0.3 + 0.6 * v), 0.7) }) } m.markRole(f1, ROLE.LEAF)
  },
})

// 3. A sea fan: the whole circle of the front view drawn together into a wedge.
beyond({
  id: 'fofan', poster: 1, name: 'Facet fans', echo: 'sea fans', height: [1, 2.2], water: true, palettes: ['Coral noon', 'Ultraviolet', 'Sea glass', 'Kelp forge', 'Bruised plum', 'Hot spring', 'Cobalt fire'],
  about: 'A coral that spreads the shadow of a many-dimensional body across the current like a net. Every mesh of it is a true side of that body, and a polyp feeds at every corner.',
  nouns: ['fan', 'coral', 'net', 'lace'], genes: { dims: DIMS, wander: [0.2, 0.8] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, way = wayOf(ctx, ['fan', 'plume', 'heart', 'vase', 'pair', 'comb']), S = space(ctx, m, { Y: H * 0.5, R: H * 0.45, eye: 3.2, tint: 0.45 }), F = [-EYE[2], 0, EYE[0]], base = H * 0.13, phase = rng.next(), sweep = { fan: 1.08, plume: 0.46, heart: 1.45, vase: Math.PI, pair: 0.62, comb: 0.86 }[way], q0 = rng.range(0, 9)
    const sheets = way === 'pair' ? [{ yaw: 0.45, lean: 0.5, k: 1 }, { yaw: -0.5, lean: -0.55, k: 0.78 }] : [{ yaw: 0, lean: 0, k: 1 }]
    stalk4(S, [0, base, 0, 0], { r: 0.036, thin: 0.8, bend: 0, roots: 7, reach: 0.17, flex: 0.02, lean: 0 })
    sheets.forEach(({ yaw, lean, k }, n) => {
      const s = shapeOf(ctx, { salt: n, rings: 4, corners: n || way === 'pair' ? 150 : 250, edges: way === 'pair' ? 220 : 380 }), X = [F[0] * Math.cos(yaw) + EYE[0] * Math.sin(yaw), 0, F[2] * Math.cos(yaw) + EYE[2] * Math.sin(yaw)], Z = [-X[2], 0, X[0]], tall = H * 0.86 * k, flexAt = p => clamp(p[1] / H) ** 1.6 * 0.5
      const long = a => ({ fan: 1 + 0.08 * Math.sin(a * 3 + q0), plume: 1.0, heart: 0.72 + 0.34 * Math.abs(Math.sin(a * 0.9)) ** 0.7, vase: 1, pair: 1, comb: 0.62 + 0.38 * Math.abs(Math.cos(a * 3.5)) })[way], put = (a, r, w, deep = 0.5) => {
        if (way === 'vase') { const h = 0.12 + 0.88 * r, e = (0.12 + 0.46 * r ** 1.4 + 0.05 * Math.sin(a * 3 + q0) * r) * H * 0.75; return [Math.cos(a) * e, base * 0.9 + tall * (h - 0.1), Math.sin(a) * e, w] }
        const l = tall * r * long(a), x = Math.sin(a) * l + lean * tall * r * 0.8, y = Math.cos(a) * l, z = H * (0.05 * Math.sin(x / H * 5 + q0) + 0.04 * (deep - 0.5)) * g.wander * r; return [X[0] * x + Z[0] * z, base + y, X[2] * x + Z[2] * z, w] }
      const turn = way === 'vase' ? a => a : a => a / Math.PI * sweep, at = i => put(turn(s.way[i]), 0.12 + 0.88 * s.far[i], 0.2 * H * 0.45 * s.points[i][2], s.deep[i]), whole = (a, b) => way === 'vase' || Math.abs(s.way[a] - s.way[b]) < Math.PI, side = [...Z, 0], from = m.n
      const brush = p => m.bind(flexAt(p), phase)
      // What a corner hangs on: a rib down to the holdfast from every corner of the innermost walk, and from any the cut has left alone.
      const near = new Map(), join = (a, b) => { (near.get(a) ?? near.set(a, []).get(a)).push(b) }; for (const [a, b] of s.edges) if (whole(a, b)) { join(a, b); join(b, a) }
      const held = new Set(), feet = [], hold = i => { feet.push(i); const go = [i]; held.add(i); while (go.length) for (const b of near.get(go.pop()) ?? []) if (!held.has(b)) { held.add(b); go.push(b) } }; for (const i of new Set(s.rings.at(-1))) hold(i); for (const i of [...near.keys()].sort((a, b) => s.far[a] - s.far[b])) if (!held.has(i)) hold(i)
      for (const i of [...new Set(s.rings[0])].filter((_, j) => j % 2 === 0)) if (!feet.includes(i)) feet.push(i) // rays to the rim, as a fan needs
      feet.forEach(i => { const e = at(i), a = turn(s.way[i]), r = 0.12 + 0.88 * s.far[i], N = Math.max(5, Math.round(12 * r)); stem4(S, Array.from({ length: N + 1 }, (_, j) => { const t = j / N, p = put(a * (0.35 + 0.65 * t), r * t, e[3] * t, 0.5 + (s.deep[i] - 0.5) * t); return j === N ? e : t ? p : [0, base * 0.8, 0, 0] }), { sides: 6, cap: 'none', r: t => H * mix(0.014, 0.006, t ** 0.6) * k, paint: (t, c, w, nn, p) => { brush(p); m.flex(0).skin(0.35, 0.3).ink(blend(pal.stemAt(0.4 + 0.5 * t), S.deep(w, 0.1), t), 0.7 + 0.2 * Math.sin(c * 3)).glow(pal.glow, 0.12 * t * S.lit) } }) })
      skins(S, s, at, { lift: side, bulge: 0.08, shrink: 0.9, keep: f => f.every(i => held.has(i)) && f.every((a, j) => whole(a, f[(j + 1) % f.length])), paint: ({ v, x, w }) => { m.skin(0.9, 0.35, 0.1).ink(blend(S.deep(w, 0.1), pal.top, 0.4), 0.65 + 0.35 * v).glow(pal.glow2, (0.04 + 0.2 * smooth(0.7, 1, v)) * S.lit) } })
      ribs(S, s, at, { keep: whole, lift: side, bow: 0.05, r: (e, o) => H * [0.0115, 0.01, 0.0065][e] * (1.25 - 0.55 * o) * k, paint: ({ t, c, w, k: e, out, seam }) => m.bind(clamp(out) ** 1.6 * 0.5, phase).skin(0.4, 0.3).ink(blend(S.deep(w, 0.15 - 0.15 * e), pal.base, 0.25 * (0.5 + 0.5 * Math.sin(c * 5 + t * 14))), 0.72 + 0.25 * Math.sin(Math.PI * t)).glow(pal.glow, seam * 0.4 * S.lit) })
      // Polyps, all on the side the current comes from; the rim's stand outward and are the largest.
      const rim = new Set(s.rings[0]); s.points.forEach((_, i) => { if (!held.has(i)) return; const p = at(i), a = turn(s.way[i]), o = way === 'vase' ? [Math.cos(a), 0.6, Math.sin(a), 0] : [X[0] * Math.sin(a), Math.cos(a), X[2] * Math.sin(a), 0], d = normN(addN(o, side, rim.has(i) ? 0.35 : 2.2)); brush(p); bud(S, p, d, { len: H * (rim.has(i) ? 0.05 : 0.022) * k, wid: H * (rim.has(i) ? 0.0095 : 0.0085) * k, look: 'cup', ph: i * 0.618 % 1, tone: 0.7 }) })
      m.markRole(from, ROLE.STEM ?? 0)
    })
  },
})

// 4. A plant that is nearly all root: the pattern lies on the ground and comes up at its corners.
beyond({
  id: 'fomandala', poster: 4, name: 'Mandala roots', echo: 'mat-forming plants with runners', height: [0.6, 1.2], palettes: ['Verdigris', 'Copper dusk', 'Toxic lime', 'Jade smoke', 'Night orchid', 'Blood moon', 'Sulphur vent'],
  about: 'One root that never forks at random. It walks over the ground along the edges of a body from thirty-two dimensions and comes home to where it began, and at every corner it puts up a shoot.',
  nouns: ['mandala', 'root', 'maze', 'mat'], genes: { dims: DIMS, shoots: [0.5, 1, 0.8, 'Shoots', 'tips'] },
  build(ctx, m) {
    const { g, rng, height: H, pal } = ctx, way = wayOf(ctx, ['arches', 'candles', 'terrace', 'bowl', 'fronds', 'mound']), R = H * { arches: 0.95, candles: 0.85, terrace: 0.75, bowl: 0.78, fronds: 0.85, mound: 0.7 }[way], S = space(ctx, m, { Y: H * 0.35, R: R * 0.8, eye: 3.4, tint: 0.35 }), s = shapeOf(ctx, { rings: 4, faces: 24 }), rings = s.rings.map(w => new Set(w)), ringOf = i => { const q = rings.findIndex(w => w.has(i)); return q < 0 ? rings.length : q }, last = Math.max(1, rings.length - 1), crown = way === 'arches' ? 1.0 : way === 'fronds' ? 0.3 : 0.05 // how far its middle stands above the pattern
    const lie = { arches: () => 0.03, candles: () => 0.025, terrace: r => 0.03 + 0.62 * (1 - r) ** 1.0, bowl: r => 0.02 + 0.6 * r ** 2.4, fronds: () => 0.03, mound: r => 0.03 + 0.75 * Math.sqrt(Math.max(0, 1 - r * r)) }[way], at = i => [Math.cos(s.way[i]) * s.far[i] * R, H * lie(s.far[i]), Math.sin(s.way[i]) * s.far[i] * R, way === 'bowl' || way === 'mound' || way === 'terrace' ? 0.12 * R * s.points[i][2] : 0.05 * R * s.points[i][2]], arch = way === 'arches' ? 1.05 : 0.16, from = m.n
    m.bind(0.05, rng.next()); const phase = rng.next()
    ribs(S, s, at, { bow: arch, r: (k, o) => H * [0.03, 0.026, 0.015][k] * (1.25 - 0.5 * o), sides: 7, joint: 0.9, paint: ({ t, c, w, seam, k }) => m.skin(0.25, 0.35).ink(blend(blend(pal.base, pal.stem, 0.35 + 0.35 * Math.sin(c * 4 + t * 9)), S.deep(w, 0.1), 0.35), 0.55 + 0.45 * smooth(-0.4, 1, Math.sin(c))).glow(pal.glow, seam * (0.35 + 0.35 * k) * (0.6 + 0.4 * Math.sin(t * 25)) * S.lit) })
    // Everything touches the ground: a peg under each corner, or a leg where the pattern is lifted.
    s.points.forEach((_, i) => { const p = at(i), low = p[1] < H * 0.09; if (!low && ringOf(i) > last) return; stem4(S, Array.from({ length: 5 }, (_, k) => [p[0] * (1 - (low ? 0 : 0.06) * k / 4), mix(p[1], -H * 0.03, k / 4), p[2] * (1 - (low ? 0 : 0.06) * k / 4), p[3] * (1 - k / 4)]), { sides: 5, cap: 'point', r: t => H * (low ? 0.024 : 0.024) * (1 - 0.35 * Math.sin(Math.PI * t)), paint: t => m.flex(0).skin(0.25, 0.4).ink(blend(pal.stem, pal.top, 0.5 * (1 - t)), 0.85 - 0.35 * t).glow(pal.glow, 0.12 * (1 - t) * S.lit) }) })
    for (const i of rings.at(-1)) { const p = at(i), c = [0, H * (lie(0) + crown), 0, 0]; stem4(S, Array.from({ length: 7 }, (_, k) => addN(lerpN(c, p, k / 6), [0, 1, 0, 0], Math.sin(Math.PI * k / 6) * (crown > 0.2 ? -0.35 * crown * H : arch * 0.4 * s.far[i] * R))), { sides: 6, cap: 'none', r: t => H * mix(0.04, 0.026, t), paint: (t, c) => m.flex(0).skin(0.25, 0.35).ink(blend(pal.base, pal.stem, 0.6), 0.6 + 0.3 * Math.sin(c)).glow(pal.glow, 0.2 * smooth(0.6, 1, Math.sin(c)) * S.lit) }) } m.markRoot?.(from, [0, 0, 0])
    if (way !== 'arches') skins(S, s, i => addN(at(i), [0, 1, 0, 0], H * 0.01), { bulge: 0.1, shrink: 0.88, paint: ({ v, x, w }) => m.skin(0.7, 0.45).ink(blend(pal.leafAt(0.3 + 0.5 * v), S.deep(w, 0), 0.3), 0.6 + 0.4 * v).glow(pal.glow2, 0.3 * x ** 6 * v * S.lit) })
    // Shoots: tallest in the middle or on the rim, as this one grows.
    const f0 = m.n, size = { arches: q => [0.2, 0.26, 0.4, 0.62][q], candles: q => [0.75, 0.42, 0.6, 0.85][q], terrace: q => [0.16, 0.2, 0.22, 0.26][q], bowl: q => [0.36, 0.16, 0.14, 0.12][q], fronds: q => [0.75, 0.5, 0.65, 0.8][q], mound: q => [0.12, 0.14, 0.16, 0.2][q] }[way]
    rings.forEach((w, q) => [...w].forEach((i, k) => {
      if (k % Math.max(1, Math.round(w.size / 28)) || (k * 0.618 + q * 0.3) % 1 > g.shoots) return; const p = at(i), l = H * size(Math.min(3, q)) * (0.85 + 0.3 * (s.deep[i])), o = normN([Math.cos(s.way[i]) * 0.35, 1, Math.sin(s.way[i]) * 0.35, 0]); m.bind(0.1, (phase + k * 0.07) % 1)
      if (way === 'fronds') { const [x, up] = across4(o, [Math.cos(s.way[i]), 0.2, Math.sin(s.way[i]), 0]); leaf4(S, p, o, x, up, { len: l, wid: l * 0.17, curl: 0.55, cup: 0.3, nu: 4, nv: 10, edge: 0.35, vein: 0.5, sway: 0.25, ph: k * 0.37 % 1, color: v => blend(pal.leafAt(0.2 + 0.6 * v), pal.rim, smooth(0.7, 1, v) * 0.7) }) } else bud(S, p, o, { len: l, wid: way === 'candles' ? H * 0.03 : l * 0.17, look: way === 'candles' ? 'cup' : 'tear', ph: k * 0.37 % 1 })
    })); m.markRole(f0, way === 'fronds' ? ROLE.LEAF : ROLE.FLOWER)
    m.bind(0.1, phase); const f2 = m.n, c = [0, H * (lie(0) + crown + 0.02), 0, 0], n = 7; for (let k = 0; k < n * 2; k++) { const a = k / n * TAU + (k >= n ? Math.PI / n : 0), d = normN([Math.cos(a), k >= n ? 1.3 : 0.45, Math.sin(a), 0]), [x, l] = across4(d); leaf4(S, c, d, x, l, { len: H * (k >= n ? 0.2 : 0.28), wid: H * 0.055, curl: 0.25, cup: 0.3, nu: 4, nv: 8, edge: 0.45, vein: 0.5, ph: k / n % 1, color: v => blend(pal.throat, pal.tip, smooth(0, 0.8, v)) }) } heart4(S, addN(c, [0, 1, 0, 0], H * 0.03), H * 0.065); m.markRole(f2, ROLE.FLOWER)
  },
})
void mulN; void sheet4
