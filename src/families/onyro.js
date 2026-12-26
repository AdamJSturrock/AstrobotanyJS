// Families grown from the generators of Onyro Tools, whose author sent them to us to use here: MIT, Copyright (c) 2026 Onyro
// (Anthony Kyriazis), https://github.com/Onyro/onyro-tools. The shapes are his ideas and in places his code, rewritten to grow
// through our mesh, genes, palettes, light and movement. Which file came from where is said at the top of each src/parts/onyro-*.js
// and in THIRD_PARTY.md.
// late: these came after seeds were already being shared, so a bare seed or a world's own draw never lands on them (see registry.js).
import { defineFamily } from './registry.js'
import { add, clamp, dist, mad, mix, norm, rotate, smooth, sub } from '../core/math.js'
import { ROLE } from '../motion.js'
import { buds, cage, cageTree, heartline } from '../parts/onyro-cage.js'
import { DISCS, oralDisc, REACH, sailCrown } from '../parts/onyro-crowns.js'
import { brood, wave } from '../parts/onyro-wave.js'
import { fanUnder, fins, fluted, polyps, vault } from '../parts/onyro-studio.js'
import { braid, facing, net, shell, spray } from '../parts/onyro-lace.js'

// 1. HEARTCAGES (from Tideglass)
defineFamily({
  id: 'heartcage', poster: 103, name: 'Heartcages', habitat: 'reef', water: true, late: true, echo: 'Venus flower baskets and tube anemones',
  about: 'Hollow trunks grown as a cage of great rounded windows, with one lit vessel beating up the middle where a trunk should have wood. Every limb ends in a folded bell, a long-fingered disc or a whorl of sails, all on one plant the same kind.',
  height: [1.6, 7], skins: { plain: 4, mottled: 2, banded: 1 }, form: { vase: 1 }, stem: { lattice: 1 }, nouns: ['cage', 'heart', 'lantern', 'basket', 'chapel', 'bell'],
  genes: {
    arms: [1, 7, 4, 'Crowns', 'shape'], girth: [0.055, 0.1], spread: [0.25, 0.95], droop: [-0.2, 0.55], lean: [0, 0.8], wander: [0.1, 0.9], holes: [0.25, 1], swirl: [0, 1, 0.5, 'Twist of the ribs', 'shape'],
    tipSize: [0.75, 1.35], tendrils: [22, 40], tendrilLength: [0.6, 1.5], curl: [0.1, 1.3], coverDensity: [0.1, 1.4], windows: [0, 1, 0.4, 'Lit windows', 'light'],
    run: [0.5, 1], signal: [0.2, 0.7], train: [1.5, 4], breath: [0, 0.5], restless: [0.1, 0.7], shy: [0.3, 1.2], shut: [0.1, 0.6],
  },
  build(ctx, m) {
    const { g, rng, height: H } = ctx
    const plan = ctx.once('plan', r => ({ kind: r.weighted({ bell: 2.4, aurora: 2.2, ember: 1.6, moon: 1.8, flute: 1.2, helix: 1.8, nova: 1.2, manta: 1.4, veil: 1.8, medusa: 1.6 }), wind: r.chance(0.35) ? r.range(0.3, 1) : 0, split: r.range(0.3, 0.52), bud: r.pick(['club', 'bead', 'drop', 'nub']), beads: r.int(3, 7) }))
    const n = clamp(Math.round(g.arms), 1, 7), tree = cageTree(ctx, { crowns: n, spread: g.spread, droop: g.droop, lean: g.lean, wander: g.wander, girth: g.girth * (n < 2 ? 1.1 : 1), split: plan.split, wind: plan.wind })
    m.recordLimbs(tree.limbs)
    const { ends, struts } = cage(ctx, m, tree, { open: g.holes, twist: g.swirl, lit: g.windows })
    heartline(ctx, m, tree, { beads: plan.beads })
    if (g.coverDensity > 0.05) buds(ctx, m, struts, { n: 90 * g.coverDensity, kind: plan.bud, size: 0.0085 })
    // Crowns take the room they have: as wide as asked, never into a neighbour.
    const want = H * 0.2 * g.tipSize / Math.sqrt(Math.max(1, n) * 0.42 + 0.58) * (plan.kind in DISCS ? 1 : 1.12), from = m.n
    ends.forEach((e, i) => {
      let R = want * rng.range(0.78, 1.18); for (const q of ends) if (q !== e) R = Math.min(R, Math.max(want * 0.42, dist(q.frame.o, e.frame.o) * 0.56 / REACH(plan.kind)))
      const t = e.stem.nodes.at(-1), c = ctx.fork('crown' + i), o = { kind: plan.kind, sectors: Math.round(g.tendrils * (n > 5 ? 0.66 : n > 3 ? 0.8 : 1)), length: g.tendrilLength, curl: g.curl, phase: (t.phase + i * 0.37) % 1 }
      m.bind(t.flex, t.phase); (plan.kind in DISCS ? oralDisc : sailCrown)(c, m, e.frame, R, e.r * 0.92, o)
    })
    m.markRole(from, ROLE.FLOWER)
  },
})

// 2. SURGESPIRES (from Wave spire)
defineFamily({
  id: 'surgespire', poster: 101, name: 'Surgespires', habitat: 'reef', water: true, late: true, echo: 'elephant ear corals and lettuce corals',
  about: 'Pleated folds as tall as a house, wrapped round one ribbed core, that lean back, rise and throw themselves over like a wave about to break. It never does. Eggs glow in the curl, and feelers hang out from under the lip.',
  height: [2.5, 10], skins: { plain: 4, banded: 1, marbled: 1 }, form: { single: 1 }, stem: { ribbed: 1 }, nouns: ['wave', 'surge', 'breaker', 'crest', 'swell', 'comber'],
  genes: {
    arms: [2, 6, 4, 'Folds', 'shape'], curl: [0.25, 1.4], spread: [0.45, 1], lean: [0, 1], swirl: [-1.6, 1.6, 0.5, 'Swirl', 'shape'], wrap: [0.25, 1, 0.6, 'Wrap', 'shape'], pleats: [9, 26, 16, 'Pleats', 'shape'], pleatDepth: [0.03, 0.12, 0.07, 'Pleat depth', 'shape'],
    frill: [0.2, 1.4, 0.7, 'Rim frill', 'shape'], rimRoll: [0, 1, 0.4, 'Rim roll', 'shape'], tatter: [0, 1, 0.3, 'Torn lip', 'shape'], girth: [0.05, 0.12], tendrils: [6, 20], tendrilLength: [0.5, 1.5], brood: [0, 1, 0.6, 'Eggs in the curl', 'tips'],
    wave: [0.3, 1], run: [0.6, 1], signal: [0.2, 0.8], train: [1, 3], ring: [0, 0.4], restless: [0.1, 0.5], breath: [0, 0.35], beat: [0, 0], shy: [0.2, 1], coil: [0.1, 0.5],
  },
  build(ctx, m) {
    const { g, rng, height: H } = ctx, way = rng.range(0, 6.283)
    const plan = ctx.once('plan', r => ({ kind: r.weighted({ breaker: 4, shell: 2, set: 2.6, pair: 1.4 }), frills: r.range(5, 12), cup: r.range(0.15, 0.95), bow: r.range(-0.9, 0.9), fanned: r.range(0, 0.9) }))
    const o = { width: mix(0.45, 0.85, g.spread), curl: g.curl, lean: g.lean, folds: Math.round(g.arms), wrap: g.wrap, pleats: Math.round(g.pleats), pleatDepth: g.pleatDepth, frill: g.frill, frills: plan.frills, twist: g.swirl, roll: g.rimRoll, tatter: g.tatter, cup: plan.cup, wave: 0.5, bow: plan.bow, fanned: plan.fanned, core: g.girth * 1.5, close: plan.kind === 'shell' ? 1 : 0, shine: 0.8 }
    const one = (key, p, h, a, x = {}) => { const c = ctx.fork(key), w = wave(c, m, p, h, a, { ...o, ...x }); if (g.brood > 0.08) brood(c, m, w, { eggs: 26 * g.brood, feelers: Math.round(g.tendrils), size: 0.7 + 0.5 * g.brood, length: g.tendrilLength }) }
    if (plan.kind === 'set') { // a set of waves, each behind and above the last
      const n = rng.int(2, 3), f = [Math.cos(way), 0, Math.sin(way)], s = [-f[2], 0, f[0]]
      for (let i = 0; i < n; i++) { const h = H * [1, 0.68, 0.42][i], d = H * [0, 0.3, 0.52][i], z = H * [0, 0.12, -0.1][i]; one('w' + i, [f[0] * d + s[0] * z, 0, f[2] * d + s[2] * z], h, way + rng.range(-0.35, 0.35), { fine: [0.8, 0.66, 0.58][i], folds: Math.max(2, o.folds - i), bow: o.bow * (i % 2 ? -1 : 1), pleats: Math.max(7, Math.round(o.pleats * [1, 0.8, 0.65][i])) }) }
    } else if (plan.kind === 'pair') { // two that lean apart from one foot
      for (const i of [0, 1]) one('w' + i, [Math.cos(way) * H * 0.05 * (i ? -1 : 1), 0, Math.sin(way) * H * 0.05 * (i ? -1 : 1)], H * (i ? 0.72 : 1), way + i * Math.PI + rng.range(-0.3, 0.3), { fine: 0.8, folds: Math.max(2, o.folds - 1), wrap: o.wrap * 0.7, width: o.width * 0.85 })
    } else one('w', [0, 0, 0], H, way)
  },
})

// 3. LACECROWNS (from Coral tree)
defineFamily({
  id: 'lacecrown', poster: 105, name: 'Lacecrowns', habitat: 'reef', water: true, late: true, echo: 'gorgonian sea fans and dragon trees',
  about: 'A trunk plaited from a dozen strands that parts into leaders, then into boughs, then into lace: sprays of fine net whose threads fork, meet and fuse until the crown is a cloud with the light coming through it.',
  height: [2.5, 9], skins: { plain: 5, mottled: 1 }, form: { umbrella: 1 }, stem: { strands: 1 }, nouns: ['lace', 'crown', 'veil', 'mantilla', 'cloud', 'coral'],
  genes: {
    arms: [8, 16, 11, 'Strands', 'shape'], leaders: [1, 3], girth: [0.035, 0.065], spread: [0.35, 1], lean: [0, 1], swirl: [0.6, 4, 2.2, 'Twist of the braid', 'shape'], flare: [0.3, 1], droop: [-0.4, 0.8],
    lace: [0.7, 1.3, 1, 'Lace', 'cover'], mesh: [0, 1, 0.5, 'Fineness of the net', 'cover'], coverLength: [0.8, 1.3], dew: [0, 1, 0.3, 'Lit drops', 'cover'], curl: [0.1, 1],
    run: [0.5, 1], signal: [0.2, 0.7], train: [1.5, 4], spark: [0, 0.5], restless: [0.2, 0.8], breath: [0, 0.3], beat: [0, 0], shy: [0.2, 1],
  },
  build(ctx, m) {
    const { g, rng, height: H } = ctx, L = Math.round(g.leaders)
    const plan = ctx.once('plan', r => ({ kind: r.weighted({ globe: 3, parasol: 2.5, flag: 2, clouds: 2.5, weep: 1.6 }), trunk: r.range(0.3, 0.5), sharp: r.range(0.7, 1.25), fan: r.range(1.3, 2.1), split: r.range(0.75, 1.15) }))
    const way = rng.range(0, 6.283), W = [Math.cos(way), 0, Math.sin(way)], sp = mix(0.8, 1.25, g.spread), T = plan.kind === 'parasol' ? Math.max(plan.trunk, 0.46) : plan.trunk, leanBy = g.lean * 0.16, top = [W[0] * H * leanBy, H * T, W[2] * H * leanBy]
    const n = Math.round(37 * g.lace), R = H * (1 - T) * 0.56
    let targets
    if (plan.kind === 'clouds') { // separate clouds, one held out by each group of strands
      const k = 3 + (g.spread > 0.65 ? 1 : 0), list = Array.from({ length: k }, (_, i) => { const a = way + i / k * 6.283 + rng.range(-0.3, 0.3), h = H * mix(T + 0.12, 0.86, k > 1 ? i / (k - 1) : 1), d = H * mix(0.3, 0.02, i / (k - 1)) * sp; return { c: [top[0] + Math.cos(a) * d, h, top[2] + Math.sin(a) * d], r: H * mix(0.17, 0.2, i / (k - 1)) * rng.range(0.9, 1.15) } })
      targets = list.flatMap(q => shell(rng, Math.round(n / k), q.c, d => q.r * (1 + 0.35 * (1 - Math.abs(d[1]))), { from: -0.1, deep: 0.42 }))
    } else {
      const c = { globe: [0, R * 0.98, 0], parasol: [0, R * 1.15, 0], flag: [W[0] * R * 0.55 * sp, R * 0.95, W[2] * R * 0.55 * sp], weep: [0, R * 1.05, 0] }[plan.kind]
      const shape = { globe: () => R * sp, parasol: d => R * 1.5 * sp * (1 - 0.62 * Math.abs(d[1]) ** 0.8), flag: d => R * (0.82 + 0.75 * Math.max(0, d[0] * W[0] + d[2] * W[2])) * (1 - 0.3 * Math.abs(d[1])) * sp, weep: d => R * sp * (1.1 - 0.15 * d[1]) }[plan.kind]
      targets = shell(rng, n, add(top, c), shape, { from: { globe: -0.45, parasol: 0.02, flag: -0.25, weep: -0.15 }[plan.kind], deep: 0.5 })
    }
    const ends = braid(ctx, m, targets, { strands: g.arms, leaders: L, ring: g.girth * 1.05, girth: g.girth * 0.62, height: T, twist: g.swirl, lean: leanBy, sCurve: 0.05 + 0.05 * g.lean, flare: g.flare * 1.8, way, part: 0.35, apart: 0.14 * sp })
    // A few nets a plant, used over and over, each time bent and turned another way.
    const kinds = ctx.once('nets', r => Array.from({ length: 4 }, (_, i) => net(r.fork(i), { fan: plan.fan, split: plan.split, curl: 0.2 + 0.4 * g.curl, short: mix(0.085, 0.055, g.mesh), long: mix(0.15, 0.11, g.mesh), join: mix(0.034, 0.024, g.mesh), step: mix(0.042, 0.031, g.mesh), line: mix(0.0062, 0.0046, g.mesh) })))
    const cr = ctx.fork('lace').rng, from = m.n, S = R * 0.92 * g.coverLength * (plan.kind === 'clouds' ? 0.72 : 1)
    ends.forEach((e, i) => {
      const hang = plan.kind === 'weep' ? 0.75 : Math.max(0, g.droop) * 0.35
      for (const k of ctx.detail < 0.4 && i % 3 === 0 ? [0] : [0, 1]) {
        const d = norm([e.d[0] + cr.range(-0.45, 0.45), e.d[1] * 0.8 + 0.18 - hang + cr.range(-0.3, 0.35), e.d[2] + cr.range(-0.45, 0.45)]), s = S * cr.range(0.72, 1.12) * (k ? 0.8 : 1)
        m.bind(e.flex, e.phase); spray(ctx, m, facing(e.p, d, k * 1.45 + cr.range(-0.5, 0.5)), s, kinds[(i * 2 + k) % kinds.length], { bend: (plan.kind === 'weep' ? 0.7 : 0.32) + cr.range(-0.12, 0.22), cup: cr.range(0.1, 0.45), phase: cr.next(), tone: cr.range(-0.12, 0.12), dew: k ? 0 : g.dew * 9, sway: 0.13 })
      }
    })
    m.markRole(from, ROLE.LEAF)
  },
})

// 4. RUFFMASTS (from Coral Studio's Ruffle bloom)
defineFamily({
  id: 'ruffmast', poster: 107, name: 'Ruffmasts', habitat: 'reef', water: true, late: true, echo: 'ruffled sea slugs and winged spindle trees',
  about: 'Masts that wear their skirts lengthwise. Deep ruffled fins run from the foot of each grooved stem to its tip, rolling and gathering as they go, and a slow wave travels up all of them at once.',
  height: [1.4, 6], skins: { plain: 4, banded: 1, mottled: 1 }, form: { clump: 1 }, stem: { ribbed: 1 }, nouns: ['ruff', 'mast', 'flounce', 'flame', 'pennant', 'mantle'],
  genes: {
    arms: [1, 7, 4, 'Masts', 'shape'], fins: [3, 8, 5, 'Fins', 'shape'], finWidth: [0.5, 1.4, 0.9, 'Fin width', 'shape'], waves: [3, 11, 6, 'Gathers', 'shape'], ruffle: [0.35, 1.2, 0.8, 'Ruffle', 'shape'], swirl: [-2.5, 2.5, 0.8, 'Swirl', 'shape'],
    girth: [0.022, 0.045], spread: [0.15, 1], curl: [0, 1.4], flute: [0.3, 1, 0.6, 'Grooves', 'shape'], wander: [0.1, 0.8],
    wave: [0.5, 1], run: [0.6, 1], signal: [0.25, 0.9], train: [1.5, 4], ring: [0, 0.5], restless: [0.3, 0.9], breath: [0, 0.2], beat: [0, 0], shy: [0.3, 1.2], coil: [0.2, 0.7],
  },
  build(ctx, m) {
    const { g, rng, height: H } = ctx, plan = ctx.once('plan', r => ({ kind: r.weighted({ tuft: 3, single: 1.4, crown: 2, windswept: 1.6 }), tall: r.range(0.55, 0.85) })), n = plan.kind === 'single' ? 1 : Math.max(2, Math.round(g.arms)), a0 = rng.range(0, 6.283), way = [Math.cos(a0), 0, Math.sin(a0)]
    const flexAt = u => 0.72 * clamp(u) ** 1.4
    for (let i = 0; i < n; i++) {
      const c = ctx.fork('mast' + i), r = c.rng, a = a0 + i * 2.39996, q = n > 1 ? Math.sqrt(i / (n - 1)) : 0, out = [Math.cos(a), 0, Math.sin(a)], h = H * (n > 1 ? mix(1, plan.tall, q) * r.range(0.86, 1.05) : 1), d = H * g.girth * 2.2 * q * Math.sqrt(n), far = H * mix(0.12, 0.5, g.spread) * q * (plan.kind === 'crown' ? 1.35 : 1), k = 26
      const blow = plan.kind === 'windswept' ? H * 0.34 : 0, tw = r.range(0, 6.283), pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k, s = plan.kind === 'crown' ? smooth(0, 0.75, u) ** 1.2 - 0.28 * u ** 6 : u ** 1.6, w = H * 0.05 * g.wander * Math.sin(u * 5 + tw) * u; return [out[0] * (d + far * s) + way[0] * blow * u * u - out[2] * w, h * (0.99 * u), out[2] * (d + far * s) + way[2] * blow * u * u + out[0] * w] })
      // The tip rolls over like a tongue.
      if (g.curl > 0.05) { const e = Math.round(k * 0.82), ax = norm([pts[k][2] - pts[e][2] + 0.01, 0, -(pts[k][0] - pts[e][0]) + 0.02]), L = dist(pts[k], pts[k - 1]) * 1.05; let dir = norm(sub(pts[e], pts[e - 1])); for (let j = e + 1; j <= k; j++) { dir = norm(rotate(dir, ax, g.curl * 1.7 * (j - e) / (k - e) / (k - e) * 2)); pts[j] = mad(pts[j - 1], dir, L) } }
      const R = H * g.girth * (n > 1 ? mix(1, 0.72, q) : 1.35), phase = (0.3 + i * 0.05) % 1, stem = fluted(c, m, pts, { r0: R * 1.25, r1: R * 0.16, flute: g.flute, phase, flexAt, taper: 0.9, flare: 0.8, tone: [0.02, 0.85] })
      const from = m.n; fins(c, m, stem, { n: Math.max(2, Math.round(g.fins - (n > 4 ? 1 : 0))), width: h * 0.13 * g.finWidth * (n > 1 ? 1 : 1.35), wave: g.ruffle, waves: g.waves * h / H, wind: g.swirl, phase, flexAt, rows: n > 4 ? 74 : 96 })
      m.markRole(from, ROLE.FLOWER)
    }
  },
})

// 5. MAZEVAULTS (from Coral Studio's Reef vault, Labyrinth coral and Rose terraces)
defineFamily({
  id: 'mazevault', poster: 104, name: 'Mazevaults', habitat: 'reef', water: true, late: true, echo: 'brain corals and table corals',
  about: 'Grooved pillars that part from one foot and fan out like the ribs of a cathedral to hold up a single heavy crown. The crown is one ridge folded into a maze that never crosses itself, or a crowd of swellings crusted with polyps, and light lies in the valleys.',
  height: [1.6, 7], skins: { plain: 4, mottled: 2, marbled: 1 }, form: { umbrella: 1 }, stem: { ribbed: 1 }, nouns: ['vault', 'maze', 'dome', 'crypt', 'canopy', 'minster'],
  genes: {
    arms: [2, 6, 4, 'Pillars', 'shape'], girth: [0.035, 0.07], spread: [0.3, 1], lean: [0, 0.7], flute: [0.35, 1, 0.65, 'Grooves', 'shape'], dome: [0.1, 1, 0.5, 'Dome', 'shape'], relief: [0.55, 1.3, 1, 'Relief', 'shape'], folds: [0.7, 1.5, 1, 'Folds', 'shape'],
    polyps: [0, 1, 0.6, 'Polyps', 'cover'], tendrils: [0, 9], tipSize: [0.7, 1.4],
    run: [0.3, 0.9], signal: [0.1, 0.5], train: [2, 5], ring: [0, 0.5], spark: [0, 0.6], restless: [0.1, 0.5], breath: [0, 0], beat: [0, 0], throb: [0, 0], shy: [0.1, 0.8],
  },
  build(ctx, m) {
    const { g, rng, height: H } = ctx, plan = ctx.once('plan', r => ({ kind: r.weighted({ vault: 4, terraces: 3, mitre: 1.6 }), skin: r.weighted({ maze: 3, colony: 3, cushion: 1 }), split: r.range(0.14, 0.4), depth: r.range(0.09, 0.15), rib: r.int(6, 9) }))
    const n = Math.round(g.arms), a0 = rng.range(0, 6.283), sh = [Math.cos(a0) * H * 0.2 * g.lean, 0, Math.sin(a0) * H * 0.2 * g.lean], R0 = H * g.girth, terr = plan.kind === 'terraces', topY = H * (terr ? 0.62 : 0.66 - 0.1 * g.dome), crownR = H * mix(0.3, 0.52, g.spread) * (plan.kind === 'mitre' ? 0.72 : 1), dome = H * mix(0.03, 0.17, g.dome) * (plan.kind === 'mitre' ? 1.9 : 1), F = 0.42
    const ends = [], from = plan.split
    for (let i = 0; i < n; i++) {
      const a = a0 + i / n * 6.283 + rng.range(-0.18, 0.18), out = [Math.cos(a), 0, Math.sin(a)], y = terr ? H * mix(0.42, 0.9, n > 1 ? ((i * 0.618) % 1) : 1) * rng.range(0.94, 1.04) : topY * rng.range(0.94, 1), d = terr ? crownR * mix(0.95, 0.35, (y / H - 0.42) / 0.5) * rng.range(0.85, 1.15) : crownR * 0.42 * rng.range(0.8, 1.15), k = ctx.k(30, 12), tw = rng.range(-1, 1)
      const pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k, s = smooth(from, 0.92, u), b = R0 * 0.62, w = Math.sin(u * 4 + i) * H * 0.012 * u; return [out[0] * (b + (d - b) * s) + sh[0] * u * u - out[2] * (tw * R0 * s + w), Math.max(0, y * u), out[2] * (b + (d - b) * s) + sh[2] * u * u + out[0] * (tw * R0 * s + w)] })
      const c = ctx.fork('pillar' + i), r = R0 * (n > 4 ? 0.72 : 0.88), top = terr ? 0.3 + 0.2 * y / H : F, flexAt = u => top * clamp(u) ** 1.5; fluted(c, m, pts, { r0: r, r1: r * 0.5, flute: g.flute, phase: 0.3, flexAt, sides: 24, flare: 0.75, tone: [0.02, 0.66] })
      ends.push({ p: pts[k], d: norm(sub(pts[k], pts[k - 1])), r: r * 0.5, flex: top, a })
    }
    const crust = (c, v, R, bind) => { if (g.polyps > 0.05) polyps(c, m, v.spots(c.count(300 * g.polyps * (terr ? 1.5 / n : 1)), -0.1).filter(s => plan.skin !== 'maze' || s.k > 0.25), { size: H * (terr ? 0.022 : 0.026) * g.tipSize, bind, fingers: Math.round(g.tendrils) }) }
    if (terr) ends.forEach((e, i) => {
      const c = ctx.fork('shelf' + i), R = crownR * mix(0.62, 0.48, n > 3 ? 1 : 0) * c.rng.range(0.85, 1.2), depth = R * 0.24, base = [e.p[0], e.p[1] + R * 0.24, e.p[2]], bind = [e.flex, 0.3], v = vault(c, m, base, { R, dome: R * 0.16 * (g.dome - 0.35), depth, relief: g.relief, kind: plan.skin, scale: g.folds * 0.62, bind, oval: 0.92, grid: plan.skin === 'maze' ? [136, 44] : [110, 36], ruffle: 1.5 })
      fanUnder(c, m, e.p, e.d, e.r * 1.1, (q, a) => v.point(0.1 + 0.24 * q, a), { n: plan.rib + 2, flex: e.flex }); crust(c, v, R, bind)
    })
    else {
      const c = ctx.fork('crown'), depth = H * plan.depth * (plan.kind === 'mitre' ? 1.3 : 1), mid = ends.reduce((s, e) => add(s, mad([0, 0, 0], e.p, 1 / n)), [0, 0, 0]), base = [mid[0], topY + H * 0.1, mid[2]], v = vault(c, m, base, { R: crownR, dome, depth, relief: g.relief, kind: plan.skin, scale: g.folds * crownR / (H * 0.42), bind: [F, 0.3], oval: rng.range(0.78, 1), grid: plan.skin === 'maze' ? [216, 76] : [168, 60] })
      // Each pillar fans towards its own side of the crown.
      ends.forEach((e, i) => { const w = 6.283 / n * 1.35; fanUnder(ctx.fork('fan' + i), m, e.p, e.d, e.r * 1.15, (q, a) => under(v, base, e, q, a, crownR), { n: plan.rib + (n < 4 ? 3 : 0), flex: F, from: e.a - w / 2, span: w }) })
      crust(c, v, crownR, [F, 0.3])
    }
  },
})
/** A point just inside the underside of a crown, q 0..1 out from its middle, on world bearing a. */
function under(v, c, e, q, a, R) {
  // The crown is turned, so look for the bearing: a few tries round the underside, nearest to the point wanted.
  const want = [c[0] + Math.cos(a) * R * (0.25 + 0.6 * q), 0, c[2] + Math.sin(a) * R * (0.25 + 0.6 * q)]; let best = 1e9, p = null
  for (let i = 0; i < 40; i++) for (const t of [0.12, 0.2, 0.28, 0.36]) { const s = v.point(t, i / 40 * 6.283), d = Math.hypot(s[0] - want[0], s[2] - want[2]); if (d < best) { best = d; p = s } }
  return [p[0], p[1] + R * 0.02, p[2]]
}
