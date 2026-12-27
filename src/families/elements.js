// Elements you can hold: hero pieces of alien matter, and one specimen of every element of the table (src/elements/).
// Any of them can be made of any element or mix: give the genome `infused` (see infuse() in src/elements/infuse.js).
// late: a bare seed or a world's own draw never lands on these (see registry.js).
import { defineFamily } from './registry.js'
import { paint } from '../core/palette.js'
import { toHex } from '../core/color.js'
import { matterFrom } from '../elements/matter.js'
import { elementOf, ELEMENTS, EXOTICS } from '../elements/table.js'
import { kit, unit } from '../parts/element-kit.js'
import { sow } from '../parts/element-motifs.js'
import { HEROES } from '../parts/element-heroes.js'
import { SAMPLES } from '../parts/element-samples.js'
import '../parts/element-samples2.js'
import '../parts/element-exotics.js'

const ALL = ELEMENTS.length + EXOTICS.length
const STILL = Object.fromEntries(['breath', 'beat', 'throb', 'restless', 'wave', 'shy', 'coil', 'shut', 'sink', 'bristle', 'whole', 'veins', 'molten', 'frost', 'crystal', 'iridescence', 'bubbly', 'wet', 'fruit', 'dots'].map(k => [k, [0, 0]]))
// Their Earth cousins are in src/earth/tags.js, with everyone else's.
const piece = ({ id, tags: _, genes = {}, light = {}, ...rest }) => { return defineFamily({ id, habitat: 'stone', late: true, poster: 101, form: { single: 1 }, skins: { plain: 1 }, releases: [], ownElement: true, genes: { ...STILL, run: [0.3, 0.7], ring: [0, 0.3], spark: [0, 0.4], signal: [0.12, 0.4], train: [1, 3], sharp: [0, 0.5], tempo: [0.12, 0.3], ...light, ...genes }, ...rest }) }

/** The matter a specimen is made of: what its genome was infused with, or `own`. Its colours become the plant's palette. */
function madeOf(ctx, own) { const M = ctx.genome.infused ? matterFrom(ctx.genome.infused) : own; Object.assign(ctx.pal, paint(M.palette)); return M }
/** Matter in the plant's own palette, for a piece nobody has infused. */
export function ownMatter(ctx, { gloss = 0.9, metal = 0, clarity = 0, pearl = 0.1, soft = 0.2, structure = 'plain', lit = 0.6, deep = 'base', body = 'top', second = 'disc', accent = 'rim' } = {}) {
  const p = ctx.pal, h = k => toHex(p[k]), r = ctx.fork('own').rng
  return { name: '', color: { deep: h(deep), body: h(body), second: h(second), accent: h(accent), glow: h('glow'), glow2: h('glow2') }, surface: { gloss, metal, clarity, pearl, soft }, structure: { kind: structure, scale: r.range(0.8, 1.2), contrast: 0.8, turn: r.range(0, 6.28), share: 0.35, lit }, light: { amount: lit }, habit: 'quartz', palette: Object.fromEntries(['base', 'stem', 'top', 'disc', 'throat', 'rim', 'tip', 'thread', 'glow', 'glow2'].map(k => [k, h(k)])) }
}

piece({ id: 'elsample', name: 'Element samples', echo: 'the element cabinet of a museum', height: [0.3, 1.2], nouns: ['sample', 'element', 'specimen'], tags: ['mineral-crystals', 'polyhedra-solids'], genes: { hyper: [0.4, 0.4, 0.4, 'Turn through 4D', 'move'] },
  about: 'One piece of one element of the alien periodic table, in the shape it takes when nobody is looking. The seed picks which of the hundred and sixty. Mix in a second element, and it grows on the first.',
  build(ctx, m) {
    const M = madeOf(ctx, matterFrom(elementOf((((ctx.genome.seed | 0) - 1) % ALL + ALL) % ALL + 1).symbol)), [[first], ...more] = M.recipe.mix
    unit(ctx, m, () => { SAMPLES[first](kit(ctx, m, M)); for (const [s, share] of more) sow(ctx, m, { ...matterFrom(s), habit: M.habit }, elementOf(s), Math.round(5 + share * 38), 0.05 + share * 0.07) })
  } })

// ---- Hero pieces. own: what the matter is like before anybody infuses it (its colours are the palette's).
const HERO = [
  { id: 'elbrilliant', draw: 'brilliant', name: 'Gripped brilliants', echo: 'round brilliant diamonds in a claw setting', height: [0.4, 2.2], nouns: ['brilliant', 'claw', 'signet', 'diamond', 'crown'], palettes: ['Glacier vein', 'Verdigris', 'Bruised plum', 'Cobalt fire', 'Ember reef', 'Night orchid'], own: { clarity: 0.8, gloss: 1, body: 'disc', second: 'top' },
    about: 'A round stone with every facet in place, held up by six claws of metal that came out of the rock to get it. Nobody cut it, and nobody set it.' },
  { id: 'elemerald', draw: 'emerald', name: 'Garden emeralds', echo: 'step-cut emeralds and the jardin inside them', height: [0.5, 2.4], nouns: ['emerald', 'garden', 'window', 'pane', 'fernery'], palettes: ['Verdigris', 'Jade smoke', 'Deep lagoon', 'Toxic lime', 'Royal rot'], own: { clarity: 0.85, gloss: 1, body: 'stem', second: 'disc' },
    about: 'A stepped slab, clear as a window, with a garden shut in it. The ferns are flaws. They are also growing.' },
  { id: 'elmarquise', draw: 'marquise', name: 'Marquise blooms', echo: 'boat-cut stones set as a flower', height: [0.4, 2], nouns: ['bloom', 'marquise', 'dahlia', 'corsage', 'regalia'], palettes: ['Bruised plum', 'Salt rose', 'Ultraviolet', 'Mango shade', 'Coral noon', 'Hot spring'], own: { clarity: 0.7, gloss: 1, body: 'disc', second: 'throat' }, tags: ['mineral-crystals', 'flowers-inflorescences'],
    about: 'Twenty-two boat-shaped stones that settled round one round one. It opens in the morning, by about the width of a hair.' },
  { id: 'elrose', draw: 'rose', name: 'Rose-cut domes', echo: 'rose-cut garnets, and beetles', height: [0.3, 1.6], nouns: ['dome', 'carapace', 'beetle', 'garnet', 'shield'], palettes: ['Blood moon', 'Ember reef', 'Copper dusk', 'Bruised plum', 'Kelp forge'], own: { clarity: 0.6, gloss: 1, body: 'disc', second: 'top' },
    about: 'Domes of three-sided facets on a skin of rough rock. From above, a jewel. From below, something that might get up and walk off.' },
  { id: 'elstar', draw: 'star', name: 'Twenty-point gems', echo: 'a stellated crystal, if one could grow', height: [0.5, 2.6], nouns: ['star', 'beacon', 'compass', 'herald', 'fragment'], palettes: ['Sulphur vent', 'Glacier vein', 'Void bloom', 'Hot spring', 'Ultraviolet'], own: { clarity: 0.7, gloss: 1, body: 'disc', second: 'tip' }, tags: ['mineral-crystals', 'polyhedra-solids'],
    about: 'One stone that grew a point out of every face, long and short, and then let go of the ground. The chips that came off are trying to do the same.' },
  { id: 'elwire', draw: 'wire', name: 'Living wires', echo: 'native silver wire, and birds’ nests', height: [0.3, 1.6], nouns: ['wire', 'nest', 'tangle', 'brood', 'spool'], palettes: ['Copper dusk', 'Ink and milk', 'Mango shade', 'Deep lagoon', 'Pearl moth'], own: { metal: 0.9, gloss: 0.95, body: 'top', second: 'glow' }, tags: ['mineral-crystals', 'weaves-meshes'],
    about: 'Metal that grows as wire and cannot keep still. It has wound itself a nest, and there is something warm in it.' },
  { id: 'ellotus', draw: 'lotus', name: 'Metal lotuses', echo: 'the sacred lotus, in beaten metal', height: [0.3, 1.6], nouns: ['lotus', 'chalice', 'bronze', 'altar', 'throne'], palettes: ['Copper dusk', 'Mango shade', 'Pearl moth', 'Cobalt fire', 'Verdigris', 'Salt rose'], own: { metal: 0.9, gloss: 0.97, body: 'disc', second: 'top' }, tags: ['mineral-crystals', 'flowers-inflorescences'],
    about: 'Petals of beaten metal that nobody beat, open on a pool of the same metal. The stone in the middle is where the heat goes.' },
  { id: 'elmirror', draw: 'mirror', name: 'Mirror rains', echo: 'mercury, and rain on a pond', height: [0.5, 2.6], nouns: ['rain', 'mirror', 'shower', 'mercury', 'upfall'], palettes: ['Ink and milk', 'Glacier vein', 'Pearl moth', 'Copper dusk', 'Ultraviolet'], own: { metal: 0.95, gloss: 1, body: 'disc', second: 'thread' },
    about: 'Mirrored drops that fall upwards out of their pool. They slow down as they climb, and round out, and never quite arrive.' },
  { id: 'ellace', draw: 'lace', name: 'Field laces', echo: 'iron filings round a bar magnet', height: [0.5, 2.6], nouns: ['lace', 'field', 'dynamo', 'filigree', 'bodice'], palettes: ['Deep lagoon', 'Copper dusk', 'Night orchid', 'Ink and milk', 'Verdigris'], own: { metal: 0.9, gloss: 0.95, body: 'top', second: 'glow' }, tags: ['mineral-crystals', 'weaves-meshes', 'gravity-lures'],
    about: 'Two poles, and the lines between them grown in fine metal. You can put a hand through it. The hairs on the hand will follow the lines.' },
  { id: 'elvein', draw: 'vein', name: 'Vein ores', echo: 'gold in quartz veins, sawn and polished', height: [0.4, 2], nouns: ['vein', 'lode', 'delta', 'seam', 'strike'], palettes: ['Sulphur vent', 'Deep lagoon', 'Blood moon', 'Toxic lime', 'Night orchid', 'Hot spring'], own: { metal: 0.6, gloss: 0.9, body: 'disc', second: 'rim' }, tags: ['mineral-crystals', 'stone-basalt-lava'],
    about: 'A block sawn through, with the element still running in it like a river seen from the air. The metal is what it leaves on its banks.' },
  { id: 'elriven', draw: 'riven', name: 'Riven ores', echo: 'a split geode, and pulled honey', height: [0.4, 2.2], nouns: ['rift', 'bond', 'halves', 'tether', 'promise'], palettes: ['Ember reef', 'Mango shade', 'Hot spring', 'Bruised plum', 'Cobalt fire'], own: { metal: 0.5, gloss: 1, body: 'disc', second: 'throat' }, tags: ['stone-basalt-lava', 'mineral-crystals'],
    about: 'A boulder that has been pulled in two, and an element that will not let go of either half.' },
  { id: 'elblown', draw: 'blown', name: 'Blown gases', echo: 'glass sponges, siphonophores and soap foam', height: [0.4, 2.2], nouns: ['flask', 'vapour', 'breath', 'carafe', 'choir'], palettes: ['Sea glass', 'Ultraviolet', 'Pearl moth', 'Hot spring', 'Night orchid', 'Coral noon'], own: { clarity: 0.95, gloss: 1, pearl: 0.4, body: 'disc', second: 'top' }, tags: ['ice-glass-iridescence', 'mineral-crystals'],
    about: 'Gases that blew their own glass, one room out of another, and moved in. Each keeps to its room, and leans on the wall to look at the next.' },
  { id: 'elneon', draw: 'neon', name: 'Noble gas flowers', echo: 'neon signs, and lilies', height: [0.5, 2.6], nouns: ['neon', 'lily', 'sign', 'nightlight', 'argent'], palettes: ['Ultraviolet', 'Hot spring', 'Void bloom', 'Toxic lime', 'Bruised plum', 'Cobalt fire'], own: { clarity: 0.9, gloss: 1, body: 'glow', second: 'glow2' }, tags: ['ice-glass-iridescence', 'flowers-inflorescences'],
    about: 'A gas too proud to join with anything, which has therefore had to be its own flower. The petals are drawn, not filled in.' },
  { id: 'elplasma', draw: 'plasma', name: 'Plasma cages', echo: 'plasma globes and tokamaks', height: [0.4, 2.4], nouns: ['cage', 'plasma', 'furnace', 'captive', 'lantern'], palettes: ['Ultraviolet', 'Ember reef', 'Void bloom', 'Hot spring', 'Sulphur vent'], own: { clarity: 0.6, gloss: 0.9, body: 'glow', second: 'glow2' }, tags: ['stone-basalt-lava', 'mineral-crystals'],
    about: 'Fire of the fourth kind behind ribs of the one rock it cannot melt. It tries each gap in turn. It has been trying for some time.' },
  { id: 'elingots', draw: 'ingots', name: 'Sky ingots', echo: 'gold bars, and balloons', height: [0.6, 3], nouns: ['ingot', 'ballast', 'stairway', 'mooring', 'treasury'], palettes: ['Mango shade', 'Ink and milk', 'Copper dusk', 'Glacier vein', 'Verdigris'], own: { metal: 0.95, gloss: 0.97, body: 'disc', second: 'top' }, tags: ['mineral-crystals', 'gravity-lures'],
    about: 'Bars of a metal that weighs less than nothing. The low ones are still on their chains. The rest got away, and wait a little higher up.' },
  { id: 'eltwins', draw: 'twins', name: 'Twin elements', echo: 'binary stars', height: [0.5, 2.6], nouns: ['twins', 'binary', 'pair', 'waltz', 'accord'], palettes: ['Cobalt fire', 'Copper dusk', 'Bruised plum', 'Void bloom', 'Night orchid'], own: { clarity: 0.4, gloss: 0.9, body: 'top', second: 'glow2' }, genes: { hover: [0, 0.1] }, tags: ['mineral-crystals', 'gravity-lures'],
    about: 'One dark, one bright. They go round each other, and what one gives off the other takes in, so neither is ever quite itself.' },
  { id: 'elshadow', draw: 'shadow', name: 'Shadow elements', echo: 'a keyhole, and the light on the floor', height: [0.5, 2.6], nouns: ['shadow', 'absence', 'keyhole', 'outline', 'witness'], palettes: ['Pearl moth', 'Glacier vein', 'Sulphur vent', 'Ultraviolet', 'Sea glass'], own: { clarity: 0.3, gloss: 0.5, body: 'disc', second: 'glow' }, tags: ['stone-basalt-lava', 'mineral-crystals'],
    about: 'An element that exists only as its own shadow. This is the stone it once stood in. The hole is the right shape, and the light still comes through it.' },
  { id: 'elisotope', draw: 'isotope', name: 'Isotope columns', echo: 'half-lives, stacked', height: [0.5, 2.8], nouns: ['isotope', 'column', 'countdown', 'calendar', 'ladder'], palettes: ['Deep lagoon', 'Night orchid', 'Coral noon', 'Hot spring', 'Verdigris', 'Royal rot'], own: { clarity: 0.4, gloss: 1, body: 'top', second: 'disc' }, tags: ['mineral-crystals', 'polyhedra-solids'],
    about: 'The same element at nine ages, the youngest at the bottom. Each is a different colour, and has lost a little more of itself.' },
  { id: 'elopal', draw: 'opal', name: 'Opal shells', echo: 'ammolite: ammonites turned to opal', height: [0.4, 2.2], nouns: ['opal', 'shell', 'spiral', 'chamber', 'relic'], palettes: ['Hot spring', 'Ultraviolet', 'Coral noon', 'Deep lagoon', 'Toxic lime'], own: { clarity: 0.2, gloss: 1, pearl: 0.5, body: 'disc', second: 'top' }, tags: ['mineral-crystals', 'spirals-helices'],
    about: 'A shell that lay in the ground until it was all fire, then was cut and polished by the river. Every room in it kept a different sunset.' },
  { id: 'elwater', draw: 'water', name: 'Water-heart crystals', echo: 'enhydro quartz with a moving bubble', height: [0.4, 2.2], nouns: ['aquarium', 'heart', 'level', 'cistern', 'droplet'], palettes: ['Sea glass', 'Deep lagoon', 'Glacier vein', 'Hot spring', 'Night orchid'], own: { clarity: 0.95, gloss: 1, body: 'stem', second: 'disc' }, tags: ['mineral-crystals', 'ice-glass-iridescence'],
    about: 'A clear crystal with an old sea sealed in it. Tip it and the water stays level. Something small swims up to the glass to see who did that.' },
  { id: 'elneedle', draw: 'needle', name: 'Needle-star spheres', echo: 'rutile stars in quartz', height: [0.4, 2], nouns: ['sphere', 'needle', 'aster', 'oracle', 'sunburst'], palettes: ['Mango shade', 'Glacier vein', 'Copper dusk', 'Sulphur vent', 'Sea glass'], own: { metal: 0.6, clarity: 0.9, gloss: 1, body: 'disc', second: 'rim' }, tags: ['mineral-crystals', 'ice-glass-iridescence'],
    about: 'Six sprays of metal needles came first, round one flat seed. The clear stone grew later, carefully, and did not bend one of them. The rock has nearly let it go.' },
  { id: 'elfrost', draw: 'frost', name: 'Cold levitators', echo: 'a superconductor floating over a magnet', height: [0.4, 2], nouns: ['levitator', 'rime', 'hush', 'plinth', 'winter'], palettes: ['Glacier vein', 'Sea glass', 'Void bloom', 'Night orchid', 'Pearl moth'], own: { clarity: 0.7, gloss: 1, body: 'top', second: 'disc' }, tags: ['ice-glass-iridescence', 'gravity-lures'],
    about: 'So cold that it has let go of the ground. It hangs over its ring of light with its ice standing up on it, and a push sends it round for a week.' },
  { id: 'elbowl', draw: 'bowl', name: 'Standing songs', echo: 'singing bowls and standing waves', height: [0.6, 3], nouns: ['song', 'chord', 'resonance', 'carillon', 'overtone'], palettes: ['Verdigris', 'Deep lagoon', 'Ultraviolet', 'Coral noon', 'Hot spring', 'Jade smoke'], own: { metal: 0.6, clarity: 0.3, gloss: 1, body: 'top', second: 'disc' }, tags: ['mineral-crystals', 'spirals-helices'],
    about: 'A stone bowl that was struck once. The note is still in it, standing up, with a knot of light at every place where it does not move.' },
  { id: 'eltree', draw: 'tree', name: 'Element trees', echo: 'the periodic table, if it had been a tree', height: [0.8, 4], nouns: ['tree', 'family', 'table', 'candelabrum', 'genealogy'], palettes: ['Copper dusk', 'Ink and milk', 'Verdigris', 'Royal rot'], own: { metal: 0.85, gloss: 0.95, body: 'top', second: 'glow' }, tags: ['mineral-crystals', 'polyhedra-solids'],
    about: 'One trunk and sixteen branches, a branch for every family of the table, each carrying what that family grows. It fruits in no particular order.' },
]
for (const { draw, own, ...f } of HERO) piece({ ...f, build(ctx, m) { const M = madeOf(ctx, ownMatter(ctx, own)); unit(ctx, m, () => HEROES[draw](kit(ctx, m, M))) } })
/** The ids of every element specimen family. */
export const ELEMENT_PIECES = ['elsample', ...HERO.map(h => h.id)]
