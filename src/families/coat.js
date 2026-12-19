// Sculptural coat-colony families inspired by Creature Machine: spiral and lobed alien bodies clad in stacked discs, cup heaps, tactile fur and fingers.
import { defineFamily } from './registry.js'
import { buildCupcolony, buildDiscspire, buildFurspiral, buildLobecoat } from '../parts/coat.js'

const PALETTES = ['Coral noon', 'Salt rose', 'Mango shade', 'Deep lagoon', 'Sea glass', 'Night orchid', 'Verdigris', 'Cobalt fire', 'Hot spring']

defineFamily({
  id: 'discspire', name: 'Discspires', habitat: 'reef', water: true, echo: 'stacked disc coral',
  about: 'Coiled shell-spiral trunks clad in bands of coin-like stacked iridescent discs and protruding mineral rods that sway softly in the current.',
  height: [1.2, 3.8], skins: { plain: 3, banded: 3, mottled: 1 }, palettes: PALETTES,
  roots: { sprawl: 3, web: 2 }, cover: { stackedDiscs: 4, rods: 1 },
  nouns: ['spire', 'disc', 'stack', 'coil', 'shell', 'pillar'],
  genes: {
    stemLength: [0.6, 1.6], spread: [0.3, 0.9], turns: [1.0, 3.0, 1.8, 'Spiral turns', 'shape'], coverDensity: [0.6, 1.4], coverLength: [0.7, 1.4],
    breath: [0.15, 0.55], wave: [0.2, 0.7], run: [0.3, 0.8], ring: [0.2, 0.6], signal: [0.15, 0.45], veins: [0.2, 0.6], shy: [0.2, 0.8],
  },
  build: buildDiscspire,
})

defineFamily({
  id: 'cupcolony', name: 'Cupcolonies', habitat: 'reef', water: true, echo: 'button polyp and cup coral',
  about: 'Plump lobed reef colonies overflowing with clustered heaps of open-rimmed glowing bowls and translucent pearlescent bubbles.',
  height: [0.9, 2.8], skins: { plain: 3, mottled: 2, spotted: 2 }, palettes: PALETTES,
  roots: { web: 3, sprawl: 2 }, cover: { cupHeap: 4, bubbles: 2 },
  nouns: ['colony', 'cup', 'heap', 'lobe', 'polyp', 'bowl'],
  genes: {
    stemLength: [0.6, 1.5], arms: [4, 8], spread: [0.4, 0.95], coverDensity: [0.65, 1.4], coverLength: [0.75, 1.35],
    beat: [0.15, 0.55], breath: [0.15, 0.5], spark: [0.35, 0.85], ring: [0.3, 0.75], run: [0.2, 0.6], shy: [0.25, 0.9],
  },
  build: buildCupcolony,
})

defineFamily({
  id: 'furspiral', name: 'Furspirals', habitat: 'between', echo: 'nothing on Earth (velvet marine coil)',
  about: 'Winding spiral bodies blanketed in velvety bioluminescent fur and dotted with elastic pearl-tipped stalks that ripple when stroked.',
  height: [1.0, 3.2], skins: { plain: 4, mottled: 2 }, palettes: PALETTES,
  roots: { sprawl: 3, web: 2 }, cover: { fur: 4, ballStalks: 2 },
  nouns: ['spiral', 'velvet', 'coat', 'stalk', 'coil', 'plush'],
  genes: {
    stemLength: [0.6, 1.6], spread: [0.35, 0.85], turns: [1.2, 3.2, 2.1, 'Spiral turns', 'shape'], coverDensity: [0.7, 1.45], coverLength: [0.75, 1.4],
    breath: [0.2, 0.6], restless: [0.2, 0.7], wave: [0.3, 0.85], run: [0.4, 0.85], dots: [0.2, 0.7], shy: [0.3, 1.1], ripple: [0.4, 0.9],
  },
  build: buildFurspiral,
})

defineFamily({
  id: 'lobecoat', name: 'Lobecoats', habitat: 'between', echo: 'nothing on Earth (frilled digit colony)',
  about: 'Sculptural multi-lobed masses sprouting crowns of plump glowing sea-anemone fingers and ruffled translucent frills.',
  height: [1.0, 3.4], skins: { plain: 3, marbled: 2, banded: 2 }, palettes: PALETTES,
  roots: { buttress: 3, sprawl: 2 }, cover: { fingers: 4, frills: 2 },
  nouns: ['lobe', 'frill', 'digit', 'finger', 'mantle', 'crown'],
  genes: {
    stemLength: [0.6, 1.5], arms: [4, 9], spread: [0.45, 0.95], coverDensity: [0.65, 1.4], coverLength: [0.75, 1.4],
    breath: [0.2, 0.6], beat: [0.15, 0.5], wave: [0.35, 0.85], run: [0.3, 0.8], spark: [0.2, 0.65], shy: [0.2, 0.85], coil: [0.3, 0.8],
  },
  build: buildLobecoat,
})
