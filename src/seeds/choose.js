// Which kind of seed a plant sets, from how it would spread: where it lives, what it answers to on Earth, what it is made of and
// how it behaves. Scores add up; the best few share the family, so a species keeps to its own kind and a family is not all alike.
import { FAMILY_TAGS } from '../earth/tags.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { Rng } from '../core/rng.js'

/** The sixteen kinds, with how each gets about, in a few words. */
export const SEED_BODIES = {
  samara: { name: 'Glass samara', say: 'Spins away on the wind on glass wings' }, parachute: { name: 'Lit parachute', say: 'Drifts for days under a crown of lit threads' },
  burr: { name: 'Hooked burr', say: 'Travels in the fur of whatever brushes past' }, clockwork: { name: 'Clockwork pod', say: 'Counts out the right number of days, then opens itself' },
  egg: { name: 'Egg', say: 'Something in it is already awake' }, geode: { name: 'Geode nut', say: 'Rolls downhill as a stone until it cracks on one' },
  bladder: { name: 'Float bladder', say: 'Rides currents and high air under a clear bladder' }, drill: { name: 'Spiral drill', say: 'Winds and unwinds with the damp until it has screwed itself in' },
  twins: { name: 'Twin seeds', say: 'Two halves that find each other; neither grows alone' }, flame: { name: 'Flame seed', say: 'Sleeps until a fire has cleared the ground' },
  acorn: { name: 'Armoured acorn', say: 'Heavy and well armoured, made to be buried and forgotten' }, pearl: { name: 'Pearl in a shell', say: 'Washes ashore shut, and opens on a warm tide' },
  magnet: { name: 'Lodestone star', say: 'Falls along the lines of the planet’s field' }, origami: { name: 'Folded seed', say: 'A whole plant folded flat, waiting to be opened' },
  slime: { name: 'Slime drop', say: 'Creeps to a damp place before it settles' }, lantern: { name: 'Little lantern', say: 'Glows until something that likes light carries it home' },
}
const HOME = {
  canopy: { samara: 3, acorn: 3, lantern: 0.5 }, thicket: { burr: 2.5, acorn: 1.2, lantern: 1 }, meadow: { parachute: 3, drill: 1.8, burr: 0.8 }, bloom: { parachute: 1.2, lantern: 1.4, origami: 1.2, twins: 1 },
  dryland: { drill: 2.5, burr: 2, flame: 1, geode: 0.8 }, reef: { pearl: 2.1, bladder: 2.5, egg: 0.9, lantern: 0.7, twins: 0.7 }, mire: { slime: 2, egg: 1.1, bladder: 1 }, sky: { parachute: 1.8, bladder: 2, samara: 1.2, magnet: 0.8 }, rot: { slime: 2.2, lantern: 2.2, parachute: 0.6 },
  adrift: { bladder: 1.6, parachute: 1.4, magnet: 1.6 }, between: { egg: 0.9, twins: 1.2, clockwork: 1, magnet: 0.8 }, larder: { egg: 1, lantern: 1.4, acorn: 1.4, slime: 1 }, stone: { geode: 4, magnet: 1.4 }, magic: { lantern: 1.6, twins: 1.4, flame: 1.4, clockwork: 1, origami: 1 },
}
// [what to look for in a family's tags, echo and id, kind, how strongly]
const HINTS = [
  [/maples|birches|pines|larch|cedars|elm|ash(es)?\b|cypress|samara|whirl/, 'samara', 3], [/gliding|kinetic|wing|kite|glider/, 'samara', 1.8], [/pompoms|daisies|dandelion|cotton|plume|willow|puff|thistle|feather/, 'parachute', 2.6], [/chamomile|umbels|reeds|air-plants/, 'parachute', 1.4],
  [/thorn|bramble|burr|spike|cact|prickly|bristle|urchin|briar/, 'burr', 2.4], [/fur|yeti|shag|beast|pelt/, 'burr', 2], [/spirals-grids|clock|gear|orrery|armill|machine|sci|solar|cage|kinetic/, 'clockwork', 2.6], [/organs-flesh|lungers|snap-traps|pitcher|tongue|jaw|egg|eye|heart|carrion|womb|brood/, 'egg', 1.7],
  [/mineral|basalt|stone|crystal|geode|lithic|living-stones|obsid|quartz/, 'geode', 3], [/ice-glass/, 'geode', 1], [/kelp|sargassum|wrack|drifter|plankton|jell(y|ies)|float|bladder|water-hyacinth|mangrove|pond/, 'bladder', 2.4],
  [/grass|corkscrew|reeds|grains|bamboo|horsetail|asparagus|welwitschia|drill|spiral|coil/, 'drill', 2], [/root-vegetables|potatoes|truffle/, 'drill', 1.6], [/orchids|beans|peas|gravity|knot|link|mirror|twin|pairs?\b|irises/, 'twins', 2.2], [/lava|ember|fire|flame|ash\b|volcan|solar-animals|eucalypt|protea|poppies|burn/, 'flame', 2.8],
  [/oaks|nut|acorn|orchard|baobab|figs|emergents|palms|araucaria|armou?r|scale/, 'acorn', 2.2], [/shell|coral|clam|nacre|pearl|lotus|anemone|sea-|seaweed|algae/, 'pearl', 1.7], [/event-horizons|magnet|polyhedra|gravity-lures|plasma|quantum|star|antenna|orbit|void|spike/, 'magnet', 2],
  [/impossible|polyhedra|fold|origami|tessell|paper|bromeliad|artichoke|fan-palms|pleat|cube|ferns/, 'origami', 2.4], [/slime|sundew|goo|moulds|jelly-fungi|ink|liverwort|ooze|butterwort|stinkhorn|mycelium/, 'slime', 2.4], [/lantern|bell|lamp|berr(y|ies)|gilled|parasol-mush|night|glow|moth|nightshade|tulips|lilies|trumpets/, 'lantern', 2.2],
]
const cache = new Map()
/** How well each kind suits a genome: { kind: score }. */
export function seedOdds(genome) {
  const f = FAMILIES.get(genome.family), g = genome.genes ?? {}; let base = cache.get(genome.family)
  if (!base) { base = Object.fromEntries(Object.keys(SEED_BODIES).map(k => [k, 0.02])); for (const [k, w] of Object.entries(HOME[f.habitat] ?? HOME.bloom)) base[k] += w; const text = `${(FAMILY_TAGS[f.id] ?? []).join(' ')} ${f.id} ${f.echo ?? ''} ${f.name ?? ''}`.toLowerCase(); for (const [re, k, w] of HINTS) if (re.test(text)) base[k] += w; cache.set(genome.family, base) }
  const o = { ...base }, add = (k, w) => { o[k] += Math.max(0, w || 0) }
  add('flame', (g.molten || 0) * 6); add('geode', (g.crystal || 0) * 5 + (g.frost || 0) * 2.5); add('slime', (g.wet || 0) * 3 + (g.bubbly || 0) * 2); add('bladder', (g.bubbly || 0) * 3 + (g.hover || 0) * 2.5); add('burr', (g.thorns || 0) * 3.5 + (g.hooks || 0) * 3); add('acorn', (g.plating || 0) * 3); add('magnet', Math.min(1, g.holeCount || 0) * 4); add('egg', (g.throb || 0) * 0.9 + Math.max(0, (g.beat || 0) - 0.5)); add('samara', (g.spin || 0) * 4)
  add('origami', (g.angles || 0) * 2 + (g.square || 0) * 1.6); add('clockwork', (g.steps || 0) * 2); if (genome.tip === 'lantern' || genome.tip === 'bell') add('lantern', 1.6); return o
}
/** The kind this plant sets. Drawn from the family and seed, so it never changes. */
export function seedBody(genome) {
  const o = seedOdds(genome), best = Math.max(...Object.values(o)), w = Object.fromEntries(Object.entries(o).filter(([, v]) => v > best * 0.38).map(([k, v]) => [k, v ** 2.4])); return new Rng(`seed:${rootOf(genome.family)}:${genome.seed}`).fork('body').weighted(w)
}
