// Families of team kin3: thirty of Earth's hand-tuned trees grown by the kin engine (see docs/KIN.md), each given organs of its own.
// At alien 0 each is a lit Earth tree; as the dial turns, the thing that makes the species itself (its fruit, flower, cone, bark or
// roots) becomes a creature doing a plant's job. The pipeline and kit are in src/parts/kin3.js, the organs in src/parts/kin3-*.js.
import { kin3 } from '../parts/kin3.js'
import { apple, orange } from '../parts/kin3-fruit.js'
import { gumRibbons, gumUmbel, trumpets, tulipCup } from '../parts/kin3-flower.js'
import { amberOrb, cedarBarrel, emberCones, forkCone, larchRose, longCone, plateBall, stoneEgg } from '../parts/kin3-cone.js'
import { amberBlisters, flameTongue, hairTuft, helix, kneePolyps, mossVeil, polypPad, pomBrush, shelfPad, starTuft } from '../parts/kin3-needle.js'

kin3('Apple Tree', {
  name: 'Starcores', nouns: ['core', 'pome', 'orchard', 'heart', 'star'],
  about: 'A low, crooked orchard crown with fruit hanging under its toothed leaves. Further gone, every apple clears like glass over a five-pointed core of lit seeds that beats, and the dry crumbs at its foot uncurl into feelers.',
  live: { beat: [0.3, 0.8], tempo: [0.15, 0.45], spark: [0, 0.4], run: [0.3, 0.8] },
  once: r => ({ lobes: 5, reach: r.range(0.6, 1.4) }),
  marks: [{ fn: apple, at: 'shoot', share: A => 0.14 + 0.12 * A, size: 0.014, grow: 2.2, span: 2.2, dir: 'down', swap: false }],
})
kin3('Sweet Orange', {
  name: 'Lampgroves', nouns: ['lamp', 'grove', 'globe', 'rind', 'sun'],
  about: 'A small, dense, glossy evergreen hung with round fruit. Turned alien, the rind goes clear and each orange becomes a lamp: lit segments full of glowing drops round a bright core, flashing together like a slow heart.',
  live: { throb: [0.2, 0.6], tempo: [0.1, 0.3], ring: [0.3, 0.9] },
  once: r => ({ segs: r.int(8, 12) }),
  marks: [{ fn: orange, at: 'shoot', share: A => 0.16 + 0.1 * A, size: 0.015, grow: 0.9, dir: 'down', swap: false }],
})
kin3('American Tulip Tree', {
  name: 'Chalicewoods', nouns: ['chalice', 'goblet', 'tulip', 'grail', 'cup'],
  about: 'A tall, straight column of a tree with square-cut leaves and upright cups banded orange at the base. Further gone the cups deepen into goblets ringed with nubs, and their carpels become feelers that arch over the rim and fish the air.',
  live: { ring: [0.4, 1], wave: [0.3, 0.8], restless: [0.2, 0.7] },
  once: r => ({ deep: r.range(0.6, 1.4), flare: r.range(0.5, 1.5), reach: r.range(0.7, 1.4) }),
  marks: [{ fn: tulipCup, at: 'end', n: [3, 16], size: [0.035, 0.075], span: 3 }, { fn: tulipCup, at: 'shoot', share: A => 0.04 + 0.14 * A, most: 50, size: 0.016, grow: 0.5, span: 3, dir: 'up' }],
})
kin3('Golden Trumpet Tree', {
  name: 'Heraldhorns', nouns: ['horn', 'herald', 'trumpet', 'bugle', 'blare'],
  about: 'A small crooked tree that drops its leaves and covers itself in knots of yellow trumpets. Further gone the trumpets lengthen, their throats light up, and their stamens stream out of every mouth as long feelers that wander on their own.',
  live: { wave: [0.4, 1], restless: [0.4, 1.2], dots: [0.3, 0.9] },
  once: r => ({ trumpets: r.int(3, 6) }),
  marks: [{ fn: trumpets, at: 'shoot', share: A => 0.4 + 0.25 * A, most: 64, size: 0.014, grow: 0.3, span: 4.4, dir: 'up' }, { fn: trumpets, at: 'end', n: [3, 14], size: [0.04, 0.065], span: 4.4 }],
})
kin3('River Red Gum', {
  name: 'Burstgums', nouns: ['gum', 'burst', 'flare', 'river', 'plume'],
  about: 'A huge, gnarled, spreading gum on a pale trunk that sheds its bark in strips, its capped buds opening into puffs of cream stamens. Turned alien, the bark peels into long lit streamers and the puffs swell into spheres of threads that search the air.',
  live: { restless: [0.6, 1.4], spark: [0.3, 0.9], run: [0.2, 0.7], breath: [0.1, 0.4] },
  once: r => ({ buds: r.int(5, 8), reach: r.range(0.7, 1.3) }),
  bark: gumRibbons,
  marks: [{ fn: gumUmbel, at: 'shoot', share: A => 0.08 + 0.12 * A, most: 50, size: 0.014, grow: 0.6, span: 2.2, dir: 'out', lift: -0.2 }, { fn: gumUmbel, at: 'end', n: [3, 14], size: [0.025, 0.055], depth: 2, span: 2.2 }],
})

// Conifers.
kin3('Atlas Cedar', {
  name: 'Gillcedars', nouns: ['cedar', 'gill', 'tier', 'shelf', 'barrel'],
  about: 'Flat tiers of blue-green needles on a broad, layered crown, barrel cones standing upright on the boughs. Turned alien, the tiers become stacked ruffled shelves with lit rims, and the barrels open their scales in rings like gills that breathe.',
  live: { breath: [0.3, 0.8], tempo: [0.1, 0.3], ring: [0.2, 0.7] },
  once: r => ({ gill: r.range(0.6, 1.4) }),
  leaf: { fn: shelfPad, size: 0.9, up: 0.7, swap: [0.2, 0.9, 0.7] },
  marks: [{ fn: cedarBarrel, at: 'end', n: [3, 12], size: [0.028, 0.055], span: 1.6 }, { fn: cedarBarrel, at: 'shoot', share: A => 0.05 + 0.2 * A, size: 0.012, grow: 1.4, span: 1.6, dir: 'up' }],
})
kin3('Bald Cypress', {
  name: 'Kneewaders', nouns: ['knee', 'wader', 'cypress', 'swamp', 'veil'],
  about: 'A swamp cypress with a fluted, flaring foot, feathery needles and knees standing out of the water round it. Further gone the knees become polyps that open rings of feelers over the mud and flinch from a touch, and veils of lit threads hang from the boughs.',
  live: { shy: [0.6, 1.6], restless: [0.3, 1], wave: [0.3, 0.8] },
  once: r => ({ plates: r.range(1.8, 2.6) }),
  extra: kneePolyps,
  marks: [{ fn: plateBall, at: 'shoot', share: A => 0.08 + 0.15 * A, size: 0.01, grow: 1.5, dir: 'down' }, { fn: mossVeil, at: 'hang', share: A => 0.2 + 0.6 * A, size: 0.045, drop: 0.04 }],
})
kin3('Douglas Fir', {
  name: 'Tailfirs', nouns: ['fir', 'tail', 'spire', 'mouse', 'trident'],
  about: 'A tall spire of a fir whose hanging cones show a three-pointed bract under every scale. Further gone the bracts grow into forked tails, and the cones hang like small animals trailing them, searching the air.',
  live: { restless: [0.6, 1.5], wave: [0.2, 0.6], run: [0.3, 0.8] },
  once: r => ({ reach: r.range(0.7, 1.3) }),
  marks: [{ fn: forkCone, at: 'end', n: [3, 14], size: [0.022, 0.045], span: 3.6, dir: 'down' }, { fn: forkCone, at: 'shoot', share: A => 0.05 + 0.18 * A, size: 0.011, grow: 1.2, span: 3.6, dir: 'down' }],
})
kin3('Eastern White Pine', {
  name: 'Starpines', nouns: ['star', 'pine', 'tier', 'resin', 'finger'],
  about: 'A tiered pine with soft needles in bundles of five and long curved cones tipped with resin. Turned alien, every bundle of five becomes a little starfish that curls its arms, and the cones open wide over lit seeds while the resin glows.',
  live: { run: [0.4, 1], sharp: [0.4, 0.9], spark: [0.1, 0.5] },
  once: r => ({ curve: r.range(0.1, 0.4) }),
  leaf: { fn: starTuft, size: 1.1, up: 0.5, swap: [0.15, 0.85, 0.8] }, thin: 0.35,
  marks: [{ fn: longCone, at: 'end', n: [3, 12], size: [0.03, 0.055], span: 2.4, dir: 'down' }, { fn: longCone, at: 'shoot', share: A => 0.05 + 0.16 * A, size: 0.014, grow: 1.2, span: 2.4, dir: 'down' }],
})
kin3('Italian Cypress', {
  name: 'Flamecolumns', nouns: ['flame', 'column', 'spire', 'candle', 'torch'],
  about: 'A narrow dark column of scale leaves with small round cones of shield-shaped plates. Further gone the column winds into a spiral flame, its sprays twist into tongues lit along their edges, and the cones glow at their seams.',
  live: { run: [0.6, 1], signal: [0.3, 0.8], train: [2, 5] },
  once: r => ({ turns: r.range(0.8, 2), plates: r.range(1.8, 2.6) }),
  tree: K => helix(K, K.o.turns, 0.05),
  leaf: { fn: flameTongue, size: 1.3, up: 1.2, swap: [0.15, 0.85, 0.85] }, thin: 0.1,
  marks: [{ fn: plateBall, at: 'shoot', share: A => 0.08 + 0.1 * A, size: 0.009, grow: 1.4, dir: 'out' }, { fn: plateBall, at: 'end', n: [2, 10], size: [0.012, 0.025], span: 1.4, dir: 'out' }],
})
kin3('Jack Pine', {
  name: 'Embercones', nouns: ['ember', 'cone', 'char', 'cinder', 'jack'],
  about: 'A scraggly northern pine with crooked cones that hug its twigs, shut tight until a fire opens them. Further gone the fire lives in the cones: their cracks glow like coals, they half open, and they knock together like a slow heart.',
  live: { throb: [0.3, 0.8], tempo: [0.15, 0.4], spark: [0.3, 0.8] },
  marks: [{ fn: emberCones, at: 'shoot', share: A => 0.12 + 0.22 * A, size: 0.013, grow: 1.6, span: 1.5, dir: 'out', lift: 0.2 }, { fn: emberCones, at: 'end', n: [2, 10], size: [0.02, 0.04], span: 1.5, dir: 'out' }],
})
kin3('Kauri', {
  name: 'Ambercolumns', nouns: ['kauri', 'amber', 'column', 'resin', 'giant'],
  about: 'A vast clean column of a trunk with a crown of thick limbs high above, its bark weeping resin and its cones round globes. Turned alien, the resin swells into amber blisters, each with a lit seed caught in it, and the globes set clear as resin round a curled light.',
  live: { throb: [0.1, 0.4], tempo: [0.08, 0.2], veins: [0.3, 0.8] },
  bark: amberBlisters,
  marks: [{ fn: amberOrb, at: 'shoot', share: A => 0.06 + 0.2 * A, size: 0.014, grow: 1.5, dir: 'up' }, { fn: amberOrb, at: 'end', n: [2, 10], size: [0.02, 0.04], span: 1.3 }],
})
kin3('Mexican Weeping Pine', {
  name: 'Manepines', nouns: ['mane', 'pine', 'tress', 'weeper', 'hair'],
  about: 'A pine whose long, soft needles hang in drooping tufts of three, its cones curved and clustered. Further gone each tuft grows into long beaded hair that hangs in curtains and moves by itself, searching the air.',
  live: { restless: [0.8, 1.8], run: [0.3, 0.8], wave: [0.2, 0.6] },
  once: r => ({ reach: r.range(0.8, 1.4), curve: r.range(0.2, 0.45) }),
  leaf: { fn: hairTuft, size: 0.9, dir: 'down', swap: [0.1, 0.8, 0.85] },
  marks: [{ fn: longCone, at: 'shoot', share: 0.05, size: 0.01, grow: 0.4, dir: 'out', lift: -0.3 }],
})
kin3('Monterey Cypress', {
  name: 'Padcrowns', nouns: ['pad', 'crown', 'cushion', 'cypress', 'cliff'],
  about: 'A sea-cliff cypress whose crown the wind has pressed into flat, broken pads on gnarled limbs. Further gone each pad becomes a cushion carpeted with nubs that open and shut, and the round cones glow at their seams.',
  live: { breath: [0.2, 0.6], dots: [0.3, 0.8], tempo: [0.1, 0.3] },
  once: r => ({ plates: r.range(1.8, 2.6) }),
  leaf: { fn: polypPad, size: 1.2, dir: 'up', swap: [0.1, 0.8, 0.9] },
  marks: [{ fn: plateBall, at: 'shoot', share: 0.07, size: 0.01, grow: 0.8, dir: 'out' }],
})
kin3('Swiss Stone Pine', {
  name: 'Eggpines', nouns: ['egg', 'pine', 'stone', 'nut', 'shell'],
  about: 'A dense alpine pine with upright violet cones that never open, falling whole. Turned alien, each cone is an egg of rhomb scales that peels back at the top in valves round a cluster of lit nuts, and the eggs beat slowly.',
  live: { beat: [0.3, 0.8], tempo: [0.1, 0.3], ring: [0.2, 0.6] },
  marks: [{ fn: stoneEgg, at: 'end', n: [3, 14], size: [0.025, 0.05], span: 2.2 }, { fn: stoneEgg, at: 'shoot', share: A => 0.06 + 0.2 * A, size: 0.013, grow: 1.5, span: 2.2, dir: 'up' }],
})
kin3('Tamarack', {
  name: 'Roselarches', nouns: ['rose', 'larch', 'tuft', 'urchin', 'bog'],
  about: 'A slender larch with its needles in tufts on short shoots and small upright cones like closed roses. Further gone the tufts become urchins of lit spines and the cones open into roses that turn to follow the light.',
  live: { ring: [0.3, 0.9], wave: [0.3, 0.8], tempo: [0.2, 0.5] },
  leaf: { fn: pomBrush, size: 0.9, up: 0.6 },
  marks: [{ fn: larchRose, at: 'shoot', share: A => 0.1 + 0.2 * A, size: 0.011, grow: 2, dir: 'up' }, { fn: larchRose, at: 'end', n: [3, 14], size: [0.02, 0.045], span: 1.5 }],
})
