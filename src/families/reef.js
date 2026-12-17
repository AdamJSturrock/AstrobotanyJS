// Families of team reef. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { ORGANS } from '../parts/organs.js'
import { everyTip } from '../parts/reef.js'

/** Stock skeleton, body and cover, then a head on every tip sized to its own branch. */
const colony = (size = 1) => (ctx, m) => {
  const sk = stock.skeleton(ctx); stock.stem(ctx, m, sk); stock.cover(ctx, m, sk); stock.growth(ctx, m, sk)
  everyTip(ctx, m, sk, ORGANS[ctx.genome.tip], { size })
}

defineFamily({
  id: 'staghorn', name: 'Staghorns', habitat: 'reef', echo: 'staghorn and table corals', water: true,
  about: 'Blunt antlers of lime crowded with little cups. The growing ends go pale and light up, each ringed with living fingers.',
  height: [0.4, 2.2], form: { antlerBush: 4, tableTop: 2, bottlebrush: 2, fingerMound: 2 }, stem: { limestone: 1 }, cover: { corallites: 1 }, tip: { axial: 1 }, growth: { none: 1 },
  genes: { girth: [0.011, 0.022], arms: [3, 7], tiers: [1, 4], spread: [0.2, 0.9], droop: [-0.3, 0.3], wander: [0.2, 0.7], lean: [0, 0.4], coverDensity: [0.7, 1.4], coverLength: [0.7, 1.4] },
  headSize: 0.03, build: colony(1), skins: { plain: 4, mottled: 3, spotted: 1 }, nouns: ['horn', 'antler', 'coral', 'staghorn', 'tines'],
})

defineFamily({
  id: 'seafan', name: 'Sea fans', habitat: 'reef', echo: 'gorgonian sea fans', water: true,
  about: 'A horny net grown in one sheet across the current, its branches fused wherever they meet, furred with star polyps.',
  height: [0.5, 2.8], form: { seaFan: 4, fanBowl: 2, fanTwist: 2, fanBouquet: 2 }, stem: { gorgonin: 1 }, cover: { fanPolyps: 1 }, tip: { fanBud: 1 }, growth: { none: 3, rimThreads: 2 },
  genes: { girth: [0.0022, 0.0042], spread: [0.2, 0.9], holes: [0.2, 1], coverDensity: [0.7, 1.3], coverLength: [0.8, 1.3] },
  headSize: 0.02, build: colony(1.2), skins: { plain: 4, mottled: 2, spotted: 1 }, nouns: ['fan', 'net', 'lace', 'veil', 'whip'],
})
