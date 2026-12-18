// Families of team kin3: thirty of Earth's hand-tuned trees grown by the kin engine (see docs/KIN.md), each given organs of its own.
// At alien 0 each is a lit Earth tree; as the dial turns, the thing that makes the species itself (its fruit, flower, cone, bark or
// roots) becomes a creature doing a plant's job. The pipeline and kit are in src/parts/kin3.js, the organs in src/parts/kin3-*.js.
import { kin3 } from '../parts/kin3.js'
import { apple, orange } from '../parts/kin3-fruit.js'
import { gumRibbons, gumUmbel, trumpets, tulipCup } from '../parts/kin3-flower.js'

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
