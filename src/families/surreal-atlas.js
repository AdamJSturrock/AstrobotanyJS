// 20 distinct Alchemical, Musical & Architectural Surrealism flora families compiled via src/flora/surreal.js:
//   - 5 Alchemical Alembic & Glass Condenser Flora (suralembic, surcondenser, surretort, surmercury, sursiphonflask)
//   - 5 Brass-Horn, Marimba & Pipe-Organ Musical Flora (surfrenchhorn, surpipeorgan, surmarimba, surlyrebloom, surbelltower)
//   - 5 Terraced Pagoda & Beehive-Citadel Architectural Trees (surpagoda, surcitadel, surhoneycomb, surterrace, surbelfry)
//   - 5 Hourglass Ampoule & Tiffany Stained-Glass Flora (surhourglass, surampoule, surtiffany, surstainedcup, surkaleidoscope)
import { defineFamily } from './registry.js'
import { makeSurrealBuilder } from '../flora/surreal.js'

const SURREAL_ATLAS = [
  // ---- 1. Alchemical Alembic & Glass Condenser Flora ----
  [
    'suralembic', 'Alembic Vine', 'mire',
    'pitcher-plant alembic flask', ['pitcher-plants', 'ice-glass-iridescence'],
    { archetype: 'alchemical', variant: 'alembic' },
    [0.9, 2.6], ['Hot spring', 'Copper dusk', 'Sea glass', 'Sulphur vent'],
    ['alembic', 'flask', 'distillate', 'elixir', 'helm', 'retort'],
    'Translucent round-bottom boiling flask cradling a luminous bubbling elixir core beneath a brass alembic helm and sweeping drip-collector spout.',
  ],
  [
    'surcondenser', 'Graham Spire', 'between',
    'nothing on Earth (spiral glass condenser flora)', ['ice-glass-iridescence', 'spirals-grids-tessellations'],
    { archetype: 'alchemical', variant: 'condenser', turns: 6 },
    [1.1, 3.2], ['Sea glass', 'Glacier vein', 'Cobalt fire', 'Toxic lime'],
    ['condenser', 'coil', 'helix', 'glass', 'reflux', 'flask'],
    'Double-walled clear glass Graham condenser spire housing a glowing helical cooling coil, brass tie-rods, coolant nozzles and reflux orb.',
  ],
  [
    'surretort', 'Swan Retort', 'rot',
    'pitcher-plant swan retort', ['pitcher-plants', 'impossible-surfaces'],
    { archetype: 'alchemical', variant: 'retort', count: 3 },
    [0.85, 2.4], ['Copper dusk', 'Ember reef', 'Night orchid', 'Sulphur vent'],
    ['retort', 'swan-neck', 'vessel', 'elixir', 'drop', 'alchemical'],
    'Cluster of leaning pot-bellied alchemical glass retorts holding luminous distillate pools and tapering into long curved swan-neck drip spouts.',
  ],
  [
    'surmercury', 'Quicksilver Bush', 'dryland',
    'nothing on Earth (liquid-mercury chrome flora)', ['mineral-crystals', 'ice-glass-iridescence'],
    { archetype: 'alchemical', variant: 'mercury', branches: 5 },
    [0.75, 2.2], ['Ink and milk', 'Glacier vein', 'Pearl moth', 'Void bloom'],
    ['mercury', 'quicksilver', 'chrome', 'crucible', 'droplet', 'amalgam'],
    'Obsidian-and-brass candelabra bush bearing mirror-chrome liquid-mercury bulbs and dripping quicksilver droplet fruits.',
  ],
  [
    'sursiphonflask', 'Siphon Vessel', 'mire',
    'nothing on Earth (twin-bulb alchemical siphon flora)', ['impossible-surfaces', 'ice-glass-iridescence'],
    { archetype: 'alchemical', variant: 'siphon' },
    [0.95, 2.7], ['Cobalt fire', 'Hot spring', 'Ultraviolet', 'Copper dusk'],
    ['siphon', 'vessel', 'flask', 'bridge', 'elixir', 'distiller'],
    'Twin-chambered alchemical siphon apparatus linking staggered boiling and condensation glass flasks through a glowing arched U-bend and equalizer coil.',
  ],

  // ---- 2. Brass-Horn, Marimba & Pipe-Organ Musical Flora ----
  [
    'surfrenchhorn', 'Brass Hornbloom', 'bloom',
    'trumpet vine brass French horn', ['trumpets', 'spirals-grids-tessellations'],
    { archetype: 'musical', variant: 'frenchhorn', horns: 2 },
    [1.0, 2.9], ['Sulphur vent', 'Copper dusk', 'Mango shade', 'Ember reef'],
    ['horn', 'brass', 'bell', 'coil', 'valve', 'fanfare'],
    'Botanical French-horn brass tubes winding through spiral coils with rotary spore-keys before flaring into wide luminous resonant bells.',
  ],
  [
    'surpipeorgan', 'Cathedral Organ', 'dryland',
    'organ-pipe basalt reed cluster', ['organ-pipe-tube-worms', 'stone-basalt-lava'],
    { archetype: 'musical', variant: 'pipeorgan', pipes: 11 },
    [1.8, 5.2], ['Copper dusk', 'Sulphur vent', 'Ink and milk', 'Blood moon'],
    ['organ', 'pipe', 'basalt', 'reed', 'cathedral', 'chord'],
    'Tiered cathedral pipe-organ facade of hexagonal basalt and burnished brass tubes rising from a sculpted windchest with glowing acoustic reed vents.',
  ],
  [
    'surmarimba', 'Marimba Frond', 'meadow',
    'fern-rib marimba resonator', ['woodland-ferns', 'spirals-grids-tessellations'],
    { archetype: 'musical', variant: 'marimba', fronds: 2, bars: 11 },
    [0.9, 2.6], ['Copper dusk', 'Mango shade', 'Verdigris', 'Kelp forge'],
    ['marimba', 'bar', 'resonator', 'frond', 'mallet', 'chime'],
    'Arching twin resonance rails carrying graduated chromatic rosewood marimba tone-bars with hanging tubular brass resonators beneath.',
  ],
  [
    'surlyrebloom', 'Lyre Harp', 'sky',
    'nothing on Earth (living lyre-harp resonance flora)', ['bones-shells-moults', 'spirals-grids-tessellations'],
    { archetype: 'musical', variant: 'lyre', strings: 9 },
    [1.1, 3.3], ['Pearl moth', 'Dust lily', 'Sulphur vent', 'Glacier vein'],
    ['lyre', 'harp', 'string', 'soundbox', 'volute', 'chord'],
    'Symmetrical bone-and-brass botanical lyre rising from an acoustic gourd soundbox into volute horn arms strung with taut glowing light-filaments.',
  ],
  [
    'surbelltower', 'Carillon Spire', 'canopy',
    'bellflower bronze carillon spire', ['bell-flowers', 'polyhedra-solids'],
    { archetype: 'musical', variant: 'belltower', tiers: 3 },
    [1.6, 4.6], ['Copper dusk', 'Sulphur vent', 'Cobalt fire', 'Verdigris'],
    ['carillon', 'bell', 'spire', 'clapper', 'chime', 'belfry'],
    'Tall wrought-iron and bronze carillon spire branching into tiered belfry cross-arms hung with graduated octave bells and glowing clapper orbs.',
  ],

  // ---- 3. Terraced Pagoda & Beehive-Citadel Architectural Trees ----
  [
    'surpagoda', 'Lantern Pagoda', 'canopy',
    'tiered cedar lantern pagoda tree', ['cedars', 'brackets'],
    { archetype: 'citadel', variant: 'pagoda', tiers: 5, sides: 6 },
    [2.2, 6.0], ['Ember reef', 'Blood moon', 'Copper dusk', 'Dust lily'],
    ['pagoda', 'eave', 'lantern', 'tier', 'pavilion', 'spire'],
    'Five-tiered living bone-bark lantern pagoda tree with sweeping upturned eaves, timber corner colonnades, warm paper-lantern sanctums and bronze sorin finial.',
  ],
  [
    'surcitadel', 'Spire Citadel', 'canopy',
    'banyan buttress citadel tree', ['banyans-figs', 'polyhedra-solids'],
    { archetype: 'citadel', variant: 'citadel', turrets: 5 },
    [2.4, 6.4], ['Dust lily', 'Copper dusk', 'Verdigris', 'Pearl moth'],
    ['citadel', 'turret', 'keep', 'buttress', 'spire', 'castle'],
    'Monumental fortress tree lifting cylindrical watchtower turrets on flying-buttress boughs around a glowing clerestory central keep.',
  ],
  [
    'surhoneycomb', 'Apiary Hive', 'rot',
    'honeycomb morel bee-citadel', ['morels', 'spirals-grids-tessellations'],
    { archetype: 'citadel', variant: 'honeycomb' },
    [1.1, 3.2], ['Sulphur vent', 'Mango shade', 'Copper dusk', 'Kelp forge'],
    ['honeycomb', 'hive', 'apiary', 'cell', 'nectar', 'citadel'],
    'Tiered hexagonal wax-and-timber bee-citadel packed with extruded honeycomb chambers glowing warmly with recessed amber nectar cores.',
  ],
  [
    'surterrace', 'Hanging Terrace', 'canopy',
    'bracket-shelf terraced garden tree', ['brackets', 'plate-lettuce-corals'],
    { archetype: 'citadel', variant: 'terrace', decks: 6 },
    [1.8, 5.0], ['Verdigris', 'Jade smoke', 'Dust lily', 'Sea glass'],
    ['terrace', 'balcony', 'corbel', 'pool', 'lantern', 'garden'],
    'Spiraling bone-bark trunk supporting broad cantilevered stepped garden balconies braced by corbel arches and lit by glowing terrace bollards.',
  ],
  [
    'surbelfry', 'Bone Belfry', 'between',
    'nothing on Earth (rib-vaulted bone belfry tree)', ['bones-shells-moults', 'polyhedra-solids'],
    { archetype: 'citadel', variant: 'belfry', floors: 3 },
    [2.0, 5.4], ['Pearl moth', 'Dust lily', 'Ink and milk', 'Void bloom'],
    ['belfry', 'vault', 'lancet', 'rib', 'thurible', 'cathedral'],
    'Surreal gothic rib-vaulted bone tower stacking three open lancet-arch chambers, each suspending a glowing thurible heart from its keystone.',
  ],

  // ---- 4. Hourglass Ampoule & Tiffany Stained-Glass Flora ----
  [
    'surhourglass', 'Chronos Bulb', 'between',
    'nothing on Earth (waisted glass hourglass flora)', ['ice-glass-iridescence', 'gravity-lures'],
    { archetype: 'glasswork', variant: 'hourglass', struts: 4 },
    [0.95, 2.8], ['Sulphur vent', 'Hot spring', 'Glacier vein', 'Copper dusk'],
    ['hourglass', 'chronos', 'bulb', 'sand', 'pearl', 'ampoule'],
    'Waisted clear glass hourglass bulb framed by fluted bronze struts, trickling luminous spore-pearls down an axial sand stream into a glowing cone.',
  ],
  [
    'surampoule', 'Spore Ampoule', 'bloom',
    'lantern-pod glass ampoule bush', ['lantern-pod-flowers', 'ice-glass-iridescence'],
    { archetype: 'glasswork', variant: 'ampoule', count: 4 },
    [0.8, 2.4], ['Sea glass', 'Night orchid', 'Glacier vein', 'Hot spring'],
    ['ampoule', 'phial', 'spore', 'pearl', 'glass', 'stopper'],
    'Candelabra of brass-stoppered blown-glass apothecary ampoules strung inside with stacked bioluminescent spore-pearls.',
  ],
  [
    'surtiffany', 'Tiffany Parasol', 'bloom',
    'parasol mushroom stained-glass lamp', ['parasol-mushrooms', 'ice-glass-iridescence'],
    { archetype: 'glasswork', variant: 'tiffany', panes: 14 },
    [0.9, 2.7], ['Cobalt fire', 'Ultraviolet', 'Ember reef', 'Night orchid'],
    ['tiffany', 'lamp', 'stained-glass', 'parasol', 'leaded', 'shade'],
    'Art Nouveau whiplash-bronze stem topped by a scalloped leaded-rib dome framing alternating jewel-toned Tiffany stained-glass petal panes.',
  ],
  [
    'surstainedcup', 'Chalice Rose', 'bloom',
    'cup-fungus stained-glass chalice', ['cup-fungi', 'tulips'],
    { archetype: 'glasswork', variant: 'stainedcup', panes: 10 },
    [0.75, 2.2], ['Ultraviolet', 'Blood moon', 'Cobalt fire', 'Coral noon'],
    ['chalice', 'stained-glass', 'lancet', 'goblet', 'lead', 'beacon'],
    'Upright gothic stained-glass tulip chalice framed by dark leaded tracery ribs around a blazing pistil beacon with flanking leaded buds.',
  ],
  [
    'surkaleidoscope', 'Rose Window', 'sky',
    'nothing on Earth (kaleidoscope rose-window flora)', ['polyhedra-solids', 'ice-glass-iridescence'],
    { archetype: 'glasswork', variant: 'kaleidoscope', spokes: 12 },
    [1.1, 3.2], ['Ultraviolet', 'Cobalt fire', 'Hot spring', 'Night orchid'],
    ['rose-window', 'kaleidoscope', 'mandala', 'oculus', 'stained-glass', 'wheel'],
    'Vertical cathedral rose-window mandala bloom cradled in wrought-iron forks with concentric leaded tracery rings and prismatic stained-glass panes.',
  ],
]

export const SURREAL_ATLAS_TAGS = {}

for (const [id, name, habitat, echo, tags, spec, height, palettes, nouns, about] of SURREAL_ATLAS) {
  SURREAL_ATLAS_TAGS[id] = tags
  defineFamily({
    id, name, habitat, echo, about,
    height, skins: { plain: 4, mottled: 1 }, palettes, roots: { web: 3 }, nouns,
    genes: {
      stemLength: [0.65, 1.55], tipSize: [0.75, 1.32],
      breath: [0.1, 0.38], throb: [0.05, 0.25], run: [0.35, 0.9], ring: [0.3, 0.85], spark: [0.3, 0.85], shy: [0.1, 0.55],
    },
    build: makeSurrealBuilder(spec),
  })
}
