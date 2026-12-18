// Families of team gaps-fungi: the six uncovered Earth fungal subtypes, alien everywhere else.
// Covers: oyster-mushrooms, crust-fungi, pin-moulds, rusts-smuts, milkcaps, elfin-saddles.
import { defineFamily } from './registry.js'
import { buildGallstar, buildRindveil, buildShellfan } from '../parts/gaps-fungi-wood.js'
import { buildBleedgill, buildFlutesaddle, buildSporeshot } from '../parts/gaps-fungi-floor.js'

defineFamily({
  id: 'shellfan', name: 'Shellfans', habitat: 'rot',
  earth: ['oyster-mushrooms'],
  echo: 'oyster mushrooms',
  about: 'Layered rosettes of soft, pearlescent shell-shaped fans stepping sideways from dead timber or curving off stout king-oyster stalks. Deep decurrent gills run down their fused lateral stubs and cradle tiny glowing pearls.',
  height: [0.45, 2.6],
  skins: { plain: 4, mottled: 2, banded: 1, marbled: 1 },
  roots: { web: 2, sprawl: 2, none: 1 },
  palettes: ['Pearl moth', 'Salt rose', 'Sea glass', 'Glacier vein', 'Dust lily', 'Ink and milk', 'Bruised plum', 'Jade smoke', 'Copper dusk', 'Coral noon', 'Night orchid', 'Sulphur vent'],
  nouns: ['oyster', 'shell', 'fan', 'nacre', 'scallop', 'shelf'],
  genes: {
    fans: [10, 22, 16, 'Shell fans', 'shape'],
    fanWidth: [0.85, 1.28, 1.05, 'Fan width', 'shape'],
    lobes: [4, 7, 5, 'Rim lobes', 'shape'],
    gills: [18, 32, 24, 'Decurrent gills', 'shape'],
    ruffle: [0.04, 0.12, 0.075, 'Rim ruffle', 'shape'],
    spread: [0.3, 0.95],
    breath: [0.15, 0.45], beat: [0, 0], wave: [0.35, 0.85], restless: [0.15, 0.55],
    ring: [0.3, 0.75], run: [0.25, 0.65], spark: [0.2, 0.55], signal: [0.18, 0.45], tempo: [0.12, 0.28],
    shy: [0.15, 0.65],
  },
  build: buildShellfan,
})

defineFamily({
  id: 'rindveil', name: 'Rindveils', habitat: 'rot',
  earth: ['crust-fungi'],
  echo: 'crust fungi and parchment fungi',
  about: 'Thin painted sheets, velvety rinds and creeping scalloped patches hugging the underside and flanks of dead bark. Glowing spore-veins and warted clusters cross the rind while its margins peel into ruffled parchment curtains.',
  height: [0.4, 2.2],
  skins: { plain: 3, mottled: 3, banded: 2, marbled: 1 },
  roots: { sprawl: 2, web: 2, none: 2 },
  palettes: ['Cobalt fire', 'Blood moon', 'Copper dusk', 'Sulphur vent', 'Royal rot', 'Bruised plum', 'Verdigris', 'Ember reef', 'Ultraviolet', 'Mango shade', 'Night orchid', 'Jade smoke'],
  nouns: ['crust', 'rind', 'parchment', 'curtain', 'velvet', 'sheet'],
  genes: {
    patches: [4, 8, 5, 'Crust sheets', 'shape'],
    curtain: [0.06, 0.18, 0.12, 'Curtain drape', 'shape'],
    warts: [14, 42, 26, 'Spore warts', 'cover'],
    spread: [0.3, 0.95],
    breath: [0.08, 0.3], beat: [0, 0], wave: [0.3, 0.75], restless: [0.1, 0.4],
    run: [0.55, 1], veins: [0.5, 1], ring: [0.25, 0.65], signal: [0.15, 0.42], train: [2, 4.5],
  },
  build: buildRindveil,
})

defineFamily({
  id: 'sporeshot', name: 'Sporeshots', habitat: 'rot',
  earth: ['pin-moulds'],
  echo: 'pin moulds and spore cannons',
  about: 'A dense miniature forest of glassy, hair-thin stalks erupting from dark humus clods or a colonized cap, each swelling into a crystal focusing dew-lens aimed at the light beneath a glossy black spore projectile.',
  height: [0.25, 1.3],
  skins: { plain: 4, mottled: 2, spotted: 1 },
  roots: { web: 2, none: 3 },
  palettes: ['Glacier vein', 'Ink and milk', 'Pearl moth', 'Sulphur vent', 'Sea glass', 'Hot spring', 'Ultraviolet', 'Void bloom', 'Night orchid', 'Deep lagoon', 'Cobalt fire', 'Toxic lime'],
  nouns: ['pin', 'cannon', 'lens', 'mould', 'dew', 'needle'],
  genes: {
    pins: [44, 82, 62, 'Pin stalks', 'shape'],
    lensSize: [0.8, 1.38, 1.05, 'Lens size', 'tips'],
    spread: [0.3, 0.95],
    breath: [0.08, 0.3], beat: [0, 0], restless: [0.45, 1.15], wave: [0.25, 0.7], tempo: [0.25, 0.55],
    spark: [0.45, 0.95], dots: [0.35, 0.85], run: [0.25, 0.65], signal: [0.28, 0.65],
    shy: [0.4, 1.2], snap: [0.65, 1], bristle: [0.35, 0.85], duck: [0.3, 0.85],
  },
  build: buildSporeshot,
})

defineFamily({
  id: 'gallstar', name: 'Gallstars', habitat: 'rot',
  earth: ['rusts-smuts'],
  echo: 'cedar-apple rust and corn smut',
  about: 'Swollen woody galls and glossy silvery-slate smut tumours erupting along gnarled host stems, splitting open with glowing spore-cracks and bursts of wet, curling translucent gelatinous spore-horns.',
  height: [0.45, 2.4],
  skins: { plain: 3, mottled: 3, spotted: 2, marbled: 1 },
  roots: { sprawl: 3, web: 2, none: 1 },
  palettes: ['Mango shade', 'Ember reef', 'Sulphur vent', 'Blood moon', 'Copper dusk', 'Bruised plum', 'Cobalt fire', 'Night orchid', 'Royal rot', 'Hot spring', 'Ultraviolet', 'Toxic lime'],
  nouns: ['gall', 'rust', 'smut', 'horn', 'blister', 'star'],
  genes: {
    horns: [14, 30, 22, 'Spore horns', 'tips'],
    hornLen: [1.8, 3.4, 2.6, 'Horn reach', 'tips'],
    spread: [0.3, 0.95],
    breath: [0.35, 0.8], beat: [0.2, 0.55], throb: [0.25, 0.65], restless: [0.45, 1.1],
    wave: [0.35, 0.8], tempo: [0.16, 0.38], run: [0.5, 0.95], spark: [0.3, 0.75], signal: [0.2, 0.55],
    shy: [0.2, 0.8], bristle: [0.25, 0.75],
  },
  build: buildGallstar,
})

defineFamily({
  id: 'bleedgill', name: 'Bleedgills', habitat: 'rot',
  earth: ['milkcaps'],
  echo: 'saffron and indigo milkcaps',
  about: 'Stout, concentrically zoned funnel-capped mushrooms on pitted hollow stems. Thick glowing latex milk wells out along bruised arcs of their decurrent gills, hanging in viscous glossy teardrops and pooling below.',
  height: [0.3, 1.8],
  skins: { banded: 3, plain: 3, mottled: 2, spotted: 1 },
  roots: { web: 3, sprawl: 2, none: 1 },
  palettes: ['Mango shade', 'Cobalt fire', 'Ember reef', 'Verdigris', 'Blood moon', 'Salt rose', 'Night orchid', 'Sulphur vent', 'Copper dusk', 'Bruised plum', 'Deep lagoon', 'Pearl moth'],
  nouns: ['milkcap', 'bleeder', 'latex', 'funnel', 'weeping', 'gill'],
  genes: {
    zones: [4, 9, 6, 'Cap rings', 'shape'],
    gills: [28, 48, 38, 'Decurrent gills', 'shape'],
    spread: [0.3, 0.95],
    breath: [0.2, 0.55], beat: [0.2, 0.55], throb: [0.25, 0.65], tempo: [0.14, 0.34],
    restless: [0.15, 0.45], dots: [0.45, 0.95], run: [0.3, 0.75], spark: [0.25, 0.65], signal: [0.18, 0.45],
    shy: [0.2, 0.75], flash: [0.5, 1],
  },
  build: buildBleedgill,
})

defineFamily({
  id: 'flutesaddle', name: 'Flutesaddles', habitat: 'rot',
  earth: ['elfin-saddles'],
  echo: 'elfin saddles and false morels',
  about: 'Deeply fluted, chambered stalks perforated with vertical gothic cavities around a glowing inner core, hoisting origami-folded wing-like saddle caps and billowing brain-lobed false morels.',
  height: [0.35, 2.2],
  skins: { plain: 4, mottled: 2, marbled: 2 },
  roots: { web: 3, sprawl: 2, none: 1 },
  palettes: ['Ink and milk', 'Pearl moth', 'Dust lily', 'Copper dusk', 'Blood moon', 'Bruised plum', 'Night orchid', 'Void bloom', 'Salt rose', 'Jade smoke', 'Sulphur vent', 'Royal rot'],
  nouns: ['saddle', 'mitre', 'flute', 'lantern', 'crest', 'lobe'],
  genes: {
    ribs: [5, 8, 6, 'Stalk ribs', 'shape'],
    fold: [0.45, 0.88, 0.64, 'Saddle fold', 'shape'],
    spread: [0.3, 0.95],
    breath: [0.25, 0.65], beat: [0, 0], wave: [0.3, 0.75], restless: [0.15, 0.5],
    run: [0.45, 0.9], veins: [0.4, 0.85], ring: [0.25, 0.65], signal: [0.18, 0.48], tempo: [0.12, 0.3],
    shy: [0.15, 0.7],
  },
  build: buildFlutesaddle,
})
