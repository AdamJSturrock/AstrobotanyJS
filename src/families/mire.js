// Families of team mire. See docs/CONTRACTS.md.
// Bog carnivores (pitchers, snapjaws, dewlashes), dryland succulents (ribcolumns, rosettes, living stones) and sky growers (skyvines, driftbladders).
import { defineFamily } from './registry.js'
import { build, moss } from '../parts/mire.js'
import '../parts/mire-bog.js'

// Stripes round a stem read as candy, so these families leave banding out.
const SKINS = { plain: 3, mottled: 3, spotted: 2, marbled: 2 }
const BOG = ['Verdigris', 'Blood moon', 'Toxic lime', 'Kelp forge', 'Jade smoke', 'Royal rot', 'Bruised plum', 'Night orchid', 'Copper dusk', 'Mango shade', 'Sulphur vent', 'Ember reef']

defineFamily({
  id: 'pitcher', name: 'Pitchers', habitat: 'mire', echo: 'pitcher plants',
  about: 'Deep patterned vessels with a ribbed glossy collar, a lid and fangs, standing in rings or hung from tendrils, a lit pool at the bottom of each.',
  height: [0.9, 2.6], form: { pitcherClump: 3, pitcherLiana: 3, pitcherChandelier: 2, pitcherUrns: 2 }, stem: { creeper: 1 }, cover: { bare: 1 }, tip: { pitcher: 1 }, palettes: BOG, skins: SKINS,
  genes: { girth: [0.012, 0.022], arms: [4, 9], spread: [0.2, 0.9], lean: [0, 0.4], wander: [0.2, 0.7], flare: [0.2, 0.8], tipSize: [0.85, 1.15] },
  headSize: 0.09, nouns: ['pitcher', 'urn', 'snare', 'flask', 'well'],
  build: (ctx, m) => build(ctx, m, (c, mm) => { if (ctx.genome.form !== 'pitcherChandelier' || c.rng.chance(0.5)) moss(c.fork('moss'), mm, ctx.height * (ctx.genome.form === 'pitcherUrns' ? 0.5 : 0.16)) }),
})

defineFamily({
  id: 'snapjaw', name: 'Snapjaws', habitat: 'mire', echo: 'flytraps',
  about: 'Hinged toothed lobes at every stage of opening, wet coloured throats and lit trigger hairs; some shut like a fist of three to five lobes.',
  height: [0.5, 1.5], form: { snapRosette: 3, snapStalks: 3, snapColumn: 2, snapWheel: 2 }, stem: { creeper: 1 }, cover: { bare: 1 }, tip: { snapjaw: 1 }, palettes: BOG, skins: SKINS,
  genes: { girth: [0.01, 0.02], arms: [5, 10], spread: [0.2, 0.9], lean: [0, 0.4], wander: [0.1, 0.5], flare: [0.2, 0.7], tipSize: [0.85, 1.15] },
  headSize: 0.08, nouns: ['jaw', 'snap', 'trap', 'maw', 'clasp'],
  build: (ctx, m) => build(ctx, m, (c, mm) => moss(c.fork('moss'), mm, ctx.height * (ctx.genome.form === 'snapRosette' ? 0.14 : 0.2))),
})

defineFamily({
  id: 'dewlash', name: 'Dewlashes', habitat: 'mire', echo: 'sundews',
  about: 'Coiling straps and paddles furred with stalked drops of glowing glue, young leaves still rolled into fiddleheads.',
  height: [0.4, 2], form: { dewRosette: 3, dewFountain: 3, dewForks: 2, dewTree: 2 }, stem: { creeper: 1 }, cover: { bare: 4, dew: 1 }, tip: { dewpad: 1 }, palettes: BOG, skins: SKINS,
  genes: { girth: [0.008, 0.016], arms: [5, 10], spread: [0.2, 0.9], lean: [0, 0.4], wander: [0.1, 0.5], flare: [0.2, 0.7], tipSize: [0.85, 1.15], coverDensity: [0.6, 1.2] },
  headSize: 0.07, nouns: ['dew', 'lash', 'glue', 'whip', 'tear'],
  build: (ctx, m) => build(ctx, m, (c, mm) => moss(c.fork('moss'), mm, ctx.height * (ctx.genome.form === 'dewTree' ? 0.09 : 0.14))),
})
