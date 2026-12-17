// Families of team mire. See docs/CONTRACTS.md.
// Bog carnivores (pitchers, snapjaws, dewlashes), dryland succulents (ribcolumns, rosettes, living stones) and sky growers (skyvines, driftbladders).
import { defineFamily } from './registry.js'
import { build, moss } from '../parts/mire.js'

const BOG = ['Verdigris', 'Blood moon', 'Toxic lime', 'Kelp forge', 'Jade smoke', 'Royal rot', 'Bruised plum', 'Night orchid', 'Copper dusk', 'Mango shade', 'Sulphur vent', 'Ember reef']

defineFamily({
  id: 'pitcher', name: 'Pitchers', habitat: 'mire', echo: 'pitcher plants',
  about: 'Deep patterned vessels with a ribbed glossy collar, a lid and fangs, standing in rings or hung from tendrils, a lit pool at the bottom of each.',
  height: [0.9, 2.6], form: { pitcherClump: 3, pitcherLiana: 3, pitcherChandelier: 2, pitcherUrns: 2 }, stem: { creeper: 1 }, cover: { bare: 1 }, tip: { pitcher: 1 }, palettes: BOG,
  genes: { girth: [0.012, 0.022], arms: [4, 9], spread: [0.2, 0.9], lean: [0, 0.4], wander: [0.2, 0.7], flare: [0.2, 0.8], tipSize: [0.85, 1.15] },
  headSize: 0.09, nouns: ['pitcher', 'urn', 'snare', 'flask', 'well'],
  build: (ctx, m) => build(ctx, m, (c, mm) => { if (ctx.genome.form !== 'pitcherChandelier' || c.rng.chance(0.5)) moss(c.fork('moss'), mm, ctx.height * (ctx.genome.form === 'pitcherUrns' ? 0.5 : 0.16)) }),
})
