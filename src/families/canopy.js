// Families of team canopy: trees, 4 to 40 m. Their organs live in src/parts/canopy-*.js.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { frame, norm } from '../core/math.js'

/** Lean a direction towards the sky until it is at most `max` radians from straight up. */
const tilt = (d, max) => { const a = Math.acos(Math.max(-1, Math.min(1, d[1]))); if (a <= max) return d; const h = Math.hypot(d[0], d[2]) || 1; return norm([d[0] / h * Math.sin(max), Math.cos(max), d[2] / h * Math.sin(max)]) }
import { ORGANS } from '../parts/organs.js'
import '../parts/canopy-cordwood.js'
import '../parts/canopy-parasol.js'
import '../parts/canopy-weeper.js'

defineFamily({
  id: 'cordwood', name: 'Cordwoods', habitat: 'canopy', echo: 'banyans and strangler figs',
  about: 'A trunk of loose cords that twist together, splay into a skirt of roots and peel off into a spire of fine arms. Every arm ends in a great trumpet streaming filaments, and buds wait along the twigs.',
  height: [6, 16], form: { cordspire: 1 }, stem: { cords: 1 }, cover: { buds: 4, bare: 1 }, tip: { trumpet: 1 }, growth: { none: 1 },
  genes: { girth: [0.028, 0.05], arms: [5, 11], tiers: [1, 3], spread: [0.15, 0.85], droop: [-0.3, 0.5], wander: [0.2, 0.7], lean: [0, 0.5], tipSize: [0.8, 1.25], tipCount: [0.6, 1], tendrils: [6, 24], tendrilLength: [1, 2], curl: [0.2, 1], coverDensity: [0.4, 1.4], coverLength: [0.7, 1.4], cords: [6, 14, 9, 'Cords', 'shape'], props: [0, 1, 0.3, 'Prop roots', 'shape'] },
  headSize: 0.14, headGap: 1.45, nouns: ['cord', 'wood', 'trumpet', 'rope', 'bough'],
})

defineFamily({
  id: 'parasol', name: 'Parasols', habitat: 'canopy', echo: 'umbrella thorns and parasol mushrooms',
  about: 'One colossal disc held tilted on a bent, fluted neck. Its rolled rim is packed with crystals in drifts, ribs run in to a strange centre, and heavy roots sprawl over the ground. Some carry two or three discs on one neck.',
  height: [4, 14], form: { parasol: 1 }, stem: { fluted: 1 }, cover: { bare: 3, veil: 2 }, tip: { parasol: 1 }, growth: { none: 1 },
  genes: { girth: [0.05, 0.085], lean: [0.2, 0.9], wander: [0.1, 0.5], flare: [0.3, 1], tipSize: [0.85, 1.15], coverDensity: [0.6, 1.4], coverLength: [0.8, 1.3], discs: [0.5, 2.8, 1, 'Discs', 'shape'] },
  headSize: 0.4, nouns: ['parasol', 'table', 'shade', 'disc', 'canopy'],
  build(ctx, m) {
    const sk = stock.skeleton(ctx); stock.stem(ctx, m, sk); stock.cover(ctx, m, sk)
    if (!sk.parasol) stock.heads(ctx, m, sk)
    // Discs face the sky more than the neck does; stacked discs share the height between them.
    else sk.tips.forEach((t, i) => { const R = ctx.height * ctx.family.headSize * (ctx.g.tipSize ?? 1) * t.scale / (sk.tips.length > 1 ? 1.35 : 1); m.bind(t.flex, t.phase).flex(0).glow(); ORGANS[ctx.genome.tip](ctx.fork('head' + i), m, frame(t.p, tilt(t.dir, t.through ? 0.35 : 0.7)), R, t) })
    stock.growth(ctx, m, sk)
  },
})

defineFamily({
  id: 'weeper', name: 'Weepers', habitat: 'canopy', echo: 'willows and wisteria',
  about: 'Sinewy limbs arch over and pour curtains almost to the ground: strings of beads, twisting ribbons or threads of lit pods, all swaying as one cloth. Lanterns hang from the ends of the arms.',
  height: [5, 18], form: { weeper: 1 }, stem: { sinew: 1 }, cover: { curtain: 1 }, tip: { lantern: 1 }, growth: { none: 1 },
  genes: { girth: [0.03, 0.06], arms: [5, 10], tiers: [1, 3], spread: [0.3, 0.9], droop: [-0.2, 0.6], wander: [0.2, 0.6], flare: [0.3, 1], lean: [0, 0.6], tipSize: [0.8, 1.2], tipCount: [0.3, 0.8], coverDensity: [0.7, 1.4] },
  headSize: 0.024, headGap: 1, nouns: ['weeper', 'veil', 'curtain', 'willow', 'bough'],
})
