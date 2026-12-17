// Families of team bloom. See docs/CONTRACTS.md.
// Flowers in air, 0.2 to 5 m. Each family has its own build; their heads are organs too, so crossed species keep them.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { frame, mix } from '../core/math.js'
import { ORGANS } from '../parts/organs.js'
import { leafInk, nod, petalShape, rosette } from '../parts/bloom.js'
import { starBud, starOptions } from '../parts/bloom-star.js'

// Stripes and bands look painted on a soft stalk; flowers keep to quiet skins.
const SKINS = { plain: 5, mottled: 2, spotted: 1, marbled: 1 }

/** Leaves at the foot: straps, spoons or lances, one shape per plant. */
function basal(ctx, m, { n = [5, 11], len = [0.12, 0.28], tilt = [0.9, 1.3] } = {}) {
  const c = ctx.fork('basal'), r = c.rng, kind = r.weighted({ strap: 2, lance: 2, spoon: 1 })
  const shape = petalShape(r, { tip: kind === 'spoon' ? 'round' : r.pick(['point', 'acute']), width: kind === 'strap' ? r.range(0.05, 0.09) : kind === 'spoon' ? r.range(0.18, 0.28) : r.range(0.1, 0.17), at: kind === 'spoon' ? 0.72 : r.range(0.3, 0.5), claw: 0.04, clawLen: kind === 'spoon' ? 0.3 : 0.02, cup: r.range(0.2, 0.7), swirl: 0, curl: 0, ruffle: r.chance(0.35) ? r.range(0.05, 0.2) : 0, waves: r.range(3, 6), venation: kind === 'strap' ? 'fan' : 'pinnate', veins: kind === 'strap' ? 3 : r.int(5, 9), keel: 0.9, reflex: r.range(0.2, 0.6), twist: 0 })
  rosette(c, m, r.int(...n), ctx.height * r.range(...len), shape, leafInk(ctx, m, { lift: -0.05 }), { tilt: r.range(...tilt), r: ctx.height * ctx.g.girth * 0.8 })
}

/** Heads on the tips of a skeleton: the biggest and highest open, some of the rest stay buds. */
function heads(ctx, m, sk, { size, faceOut = 0.4, buds = 0.25, bud }) {
  const tips = [...sk.tips].sort((a, b) => b.p[1] - a.p[1]), n = Math.max(1, Math.round(tips.length * (ctx.g.tipCount ?? 1))), R = ctx.height * size * (ctx.g.tipSize ?? 1) / n ** 0.42, r = ctx.fork('heads').rng
  ctx.headRes = n > 8 ? 0.7 : n > 4 ? 0.85 : 1
  tips.slice(0, n).forEach((t, i) => {
    const f = frame(t.p, nod(t.dir, faceOut * r.range(0.6, 1.2) * (n === 1 ? 0.4 : 1))), c = ctx.fork('head' + i)
    m.bind(t.flex, t.phase).flex(0).glow()
    if (i > 0 && bud && r.chance(buds)) bud(c, m, f, R * r.range(0.6, 0.9), r.range(0, 0.6))
    else ORGANS[ctx.genome.tip](c, m, f, R * r.range(0.8, 1.1), t)
  })
}

defineFamily({
  id: 'starbloom', name: 'Starblooms', habitat: 'bloom', echo: 'daisies, lilies and passion flowers',
  about: 'Radial flowers in layers, ringed with banded threads, and in the middle a strange organ: a disc of florets, a column of anthers, a glowing orb, or another flower rising out of the first.',
  height: [0.3, 2], form: { bouquet: 4, cyme: 2, single: 2 }, stem: { stalk: 1 }, cover: { leafy: 1 }, tip: { starbloom: 1 }, skins: SKINS,
  genes: { girth: [0.007, 0.014], arms: [1, 7], tiers: [1, 2], spread: [0.25, 0.9], droop: [-0.3, 0.3], wander: [0.1, 0.5], flare: [0, 0.4], lean: [0, 0.6], tipSize: [0.8, 1.25], coverDensity: [0.5, 1.4], coverLength: [0.6, 1.3], petals: [0, 1, 0.5, 'Petals', 'tips'], layers: [0, 1, 0.5, 'Petal layers', 'tips'] },
  headSize: 0.24, nouns: ['star', 'bloom', 'daisy', 'lily', 'wheel'],
  build(ctx, m) {
    const sk = stock.skeleton(ctx)
    stock.stem(ctx, m, sk); stock.cover(ctx, m, sk); basal(ctx, m)
    heads(ctx, m, sk, { size: 0.27, faceOut: 0.45, bud: (c, m2, f, R, open) => starBud(c, m2, f, R, c.once('starbloom', rng => starOptions(rng, c, c.family.star)), open) })
  },
})
