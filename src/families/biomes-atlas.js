// 35 Sparse-Biomes & Earth-Lineage Booster alien flora families compiled via src/flora/biomes.js:
//   - 5 Alien Mosses, Hornworts & Bog Micro-Worlds
//   - 5 Deep-Ocean & Alien Seaweeds (water: true)
//   - 5 Bizarre Carnivores & Alien Hunters
//   - 5 Ancient & Exotic Ferns
//   - 4 Alien Herbs & Salt-Marsh Flora
//   - 5 Weird Desert Alien Succulents
//   - 6 Rare & Bizarre Fungi Subtypes
import { defineFamily } from './registry.js'
import { makeBiomeBuilder } from '../flora/biomes.js'

const ATLAS = [
  // 1-5: Alien Mosses, Hornworts & Bog Micro-Worlds
  [
    'bmsphagnum', 'Dewstar Sphagnum', 'mire', false,
    'sphagnum peat moss bog cushion',
    ['peat-sphagnum-mosses', 'cushion-carpet-mosses'],
    'Plush crystal-dew sphagnum bog dome tufted with star capitula and cradling glowing translucent water-droplet stars.',
    [0.35, 1.05], ['Verdigris', 'Jade smoke', 'Sea glass', 'Toxic lime'],
    ['sphagnum', 'peat', 'moss', 'bog', 'dew', 'cushion'],
  ],
  [
    'bmhornwort', 'Split-Antler Hornwort', 'mire', false,
    'hornwort bryophyte with splitting spore horns',
    ['land-hornworts'],
    'Ruffled translucent emerald thallus mat erupting into twisting emerald-and-gold hornwort sporophytes that split into twin spiral spore-antlers.',
    [0.45, 1.35], ['Toxic lime', 'Verdigris', 'Sulphur vent', 'Kelp forge'],
    ['hornwort', 'antler', 'bryophyte', 'spore', 'horn', 'moss'],
  ],
  [
    'bmbeardmoss', 'Luminous Beardmoss', 'canopy', false,
    'old mans beard hanging moss',
    ['hanging-mosses'],
    'Gnarled arched bog-wood roots forming a cantilevered chandelier draped in bioluminescent pale beard-moss tassels.',
    [1.1, 2.8], ['Sea glass', 'Jade smoke', 'Glacier vein', 'Pearl moth'],
    ['beardmoss', 'hanging', 'moss', 'tassel', 'chandelier', 'lichen'],
  ],
  [
    'bmliverwort', 'Umbrella Liverwort', 'mire', false,
    'umbrella liverwort with gemma cups',
    ['liverworts'],
    'Terraced scaly thallus carpet studded with scalloped glowing gemma cups and nine-rayed star-umbrella archegoniophores.',
    [0.4, 1.15], ['Verdigris', 'Toxic lime', 'Jade smoke', 'Royal rot'],
    ['liverwort', 'umbrella', 'gemma', 'cup', 'thallus', 'moss'],
  ],
  [
    'bmcapmoss', 'Lantern Capmoss', 'mire', false,
    'haircap moss spore-capsule micro-forest',
    ['cushion-carpet-mosses', 'peat-sphagnum-mosses'],
    'Velvet-tufted multi-mound moss pillow pierced by a towering micro-forest of curving copper setae topped with glowing fluted lantern spore-capsules.',
    [0.45, 1.25], ['Kelp forge', 'Verdigris', 'Ember reef', 'Sulphur vent'],
    ['capmoss', 'haircap', 'capsule', 'lantern', 'moss', 'spore'],
  ],

  // 6-10: Deep-Ocean & Alien Seaweeds (water: true)
  [
    'bmblisterwrack', 'Blister Kelp Curtain', 'reef', true,
    'bladder wrack rockweed kelp',
    ['wracks-rockweeds'],
    'Dichotomously forked translucent kelp curtains swaying from a reef holdfast and studded along every midrib with glowing gas-blister air-pods.',
    [1.2, 3.2], ['Kelp forge', 'Deep lagoon', 'Hot spring', 'Copper dusk'],
    ['wrack', 'rockweed', 'blister', 'kelp', 'seaweed', 'airpod'],
  ],
  [
    'bmcoralline', 'Fractal Sea-Lace', 'reef', true,
    'coralline calcified red algae fan',
    ['coralline-algae'],
    'Calcified neon-pink crustose holdfast radiating upright layered fans of recursively bifurcating jointed coralline sea-lace with glowing white tips.',
    [0.55, 1.55], ['Salt rose', 'Coral noon', 'Bruised plum', 'Ultraviolet'],
    ['coralline', 'algae', 'sealace', 'fan', 'seaweed', 'calcified'],
  ],
  [
    'bmsargassum', 'Amber Reef-Raft', 'reef', true,
    'sargassum berry-studded gulfweed',
    ['sargassum-drifters'],
    'Buoyant golden-amber tangled reef-raft of serrated lance-blades lifted upward by dozens of stalked luminous amber gas-berry floats.',
    [0.95, 2.4], ['Sulphur vent', 'Mango shade', 'Kelp forge', 'Copper dusk'],
    ['sargassum', 'gulfweed', 'berry', 'raft', 'seaweed', 'float'],
  ],
  [
    'bmdulse', 'Velvet Dulse Forest', 'reef', true,
    'dulse red seaweed ribbon',
    ['red-seaweeds'],
    'Clustered seabed holdfast sprouting broad iridescent crimson-violet ruffled dulse ribbons with forked palmate lobes and luminous margins.',
    [0.9, 2.4], ['Blood moon', 'Bruised plum', 'Ember reef', 'Night orchid'],
    ['dulse', 'redseaweed', 'ribbon', 'seaweed', 'frond', 'ruffle'],
  ],
  [
    'bmsealettuce', 'Emerald Sea-Lettuce', 'reef', true,
    'ulva sea lettuce green seaweed',
    ['green-seaweeds'],
    'Grounded stipe-rosette unfurling lush translucent emerald pleated sea-lettuce spiral ribbons with doubly-ruffled neon edges.',
    [0.75, 2.0], ['Toxic lime', 'Verdigris', 'Sea glass', 'Jade smoke'],
    ['sealettuce', 'ulva', 'greenseaweed', 'spiral', 'seaweed', 'ribbon'],
  ],

  // 11-15: Bizarre Carnivores & Alien Hunters
  [
    'bmbladderwort', 'Vacuum Bladderwort', 'reef', true,
    'aquatic bladderwort vacuum trap',
    ['bladderworts'],
    'Underwater glowing filament vines carrying pressurized clear glass vacuum-suction trap-globes with pulsing inner cores, trigger bristles, and emergent spurred blooms.',
    [0.85, 2.2], ['Deep lagoon', 'Void bloom', 'Hot spring', 'Glacier vein'],
    ['bladderwort', 'vacuum', 'trap', 'carnivore', 'bladder', 'aquatic'],
  ],
  [
    'bmbutterwort', 'Ruby-Dew Butterwort', 'mire', false,
    'butterwort sticky-rosette carnivore',
    ['butterworts'],
    'Neon star-rosette of upturned fleshy tongue-leaves coated in glistening giant ruby sticky-dew droplets and crowned by tall spurred carnivore blooms.',
    [0.35, 0.95], ['Toxic lime', 'Blood moon', 'Ultraviolet', 'Ember reef'],
    ['butterwort', 'dew', 'rosette', 'sticky', 'carnivore', 'trap'],
  ],
  [
    'bmcorkscrew', 'Labyrinth Corkscrew', 'mire', false,
    'genlisea corkscrew trap plant',
    ['corkscrew-plants'],
    'Translucent spiralling corkscrew labyrinth-traps rising above glowing digestion utricles with twin twisted glass arms lined by one-way bristle gates.',
    [0.7, 1.9], ['Night orchid', 'Sea glass', 'Cobalt fire', 'Ultraviolet'],
    ['corkscrew', 'genlisea', 'labyrinth', 'helix', 'carnivore', 'trap'],
  ],
  [
    'bmharpoonsnare', 'Harpoon Whip-Snare', 'thicket', false,
    'sundew whip-snare and harpoon carnivore',
    ['snap-traps', 'sundews', 'webs-whips'],
    'Armoured basal bulb launching sweeping tension-arched whip-stalks armed with glowing barbed harpoon-tendrils and radiant lure spearheads.',
    [1.0, 2.6], ['Blood moon', 'Ember reef', 'Night orchid', 'Toxic lime'],
    ['harpoon', 'whip', 'snare', 'barb', 'carnivore', 'hunter'],
  ],
  [
    'bmironjaw', 'Ironjaw Snap-Trap', 'between', false,
    'venus flytrap with metallic snap jaws',
    ['snap-traps', 'lungers-jaws'],
    'Iridescent metallic petioles raising split-jaw snap-trap heads lined inside with glowing lure nectar and bristling with interlocking needle teeth.',
    [0.65, 1.85], ['Void bloom', 'Blood moon', 'Copper dusk', 'Ultraviolet'],
    ['ironjaw', 'flytrap', 'snaptrap', 'jaw', 'teeth', 'carnivore'],
  ],

  // 16-20: Ancient & Exotic Ferns
  [
    'bmstaghorn', 'Velvet Staghorn Fern', 'canopy', false,
    'staghorn epiphyte fern',
    ['staghorn-epiphyte-ferns'],
    'Colossal velvet-furred forked elk-antler staghorn fern fronds erupting from a layered papery scalloped shield-basket with glowing russet spore tips.',
    [0.9, 2.3], ['Jade smoke', 'Verdigris', 'Sea glass', 'Copper dusk'],
    ['staghorn', 'antler', 'shield', 'epiphyte', 'fern', 'frond'],
  ],
  [
    'bmwhiskfern', 'Golden Whisk-Fern', 'thicket', false,
    'psilotum ancient whisk fern',
    ['whisk-adders-tongue-ferns'],
    'Geometric leafless starburst of sharp-angled fluted stems dividing in repeating dichotomous Y-forks studded with triple-lobed golden glowing synangia beads.',
    [0.65, 1.8], ['Toxic lime', 'Sulphur vent', 'Verdigris', 'Kelp forge'],
    ['whiskfern', 'psilotum', 'dichotomous', 'fork', 'fern', 'synangia'],
  ],
  [
    'bmfilmyfern', 'Glassvein Filmy Fern', 'mire', false,
    'filmy lace fern with translucent fronds',
    ['filmy-climbing-ferns'],
    'Arched single-cell-thick iridescent glass-vein filmy lace fern fronds with scalloped translucent pinnae and luminous hair-fine veins.',
    [0.6, 1.75], ['Sea glass', 'Glacier vein', 'Jade smoke', 'Hot spring'],
    ['filmyfern', 'lace', 'glass', 'translucent', 'fern', 'frond'],
  ],
  [
    'bmscaletree', 'Carboniferous Scaletree', 'canopy', false,
    'lepidodendron prehistoric giant clubmoss scale tree',
    ['clubmosses'],
    'Ancient Carboniferous giant clubmoss tower armoured in helical diamond leaf-cushions, dichotomous crown forks, needle tufts, and hanging glowing spore cones.',
    [2.4, 5.4], ['Kelp forge', 'Verdigris', 'Copper dusk', 'Jade smoke'],
    ['scaletree', 'lepidodendron', 'clubmoss', 'carboniferous', 'scale', 'cone'],
  ],
  [
    'bmadderstongue', 'Spear Adderstongue', 'meadow', false,
    'adders-tongue fern with beaded spore spike',
    ['whisk-adders-tongue-ferns', 'tongue-ribbon-ferns'],
    'Clustered glossy fleshy shield-blades thrusting up erect glowing spears lined with double-ranked golden beaded sporangia spikes.',
    [0.5, 1.45], ['Verdigris', 'Sulphur vent', 'Jade smoke', 'Toxic lime'],
    ['adderstongue', 'spear', 'spike', 'shield', 'fern', 'spore'],
  ],

  // 21-24: Alien Herbs & Salt-Marsh Flora
  [
    'bmsamphire', 'Crystal Samphire', 'mire', false,
    'samphire glasswort salt-marsh herb',
    ['samphire-marsh-herbs'],
    'Jointed translucent jade-coral salt-marsh samphire candelabra branching in opposite pairs and encrusted at every pinched internode with glittering salt crystals.',
    [0.45, 1.3], ['Sea glass', 'Verdigris', 'Salt rose', 'Hot spring'],
    ['samphire', 'glasswort', 'marsh', 'salt', 'crystal', 'herb'],
  ],
  [
    'bmchamomile', 'Sundome Chamomile', 'meadow', false,
    'chamomile tea herb cushion',
    ['chamomile-tea-herbs'],
    'Feathery-foliage herb cushion lifting prominent conical golden glowing sun-dome chamomile heads ringed by crisp reflexed snow-white ray halos.',
    [0.4, 1.15], ['Sulphur vent', 'Pearl moth', 'Mango shade', 'Salt rose'],
    ['chamomile', 'tea', 'sundome', 'daisy', 'herb', 'cushion'],
  ],
  [
    'bmdillumbel', 'Lace-Umbel Chandelier', 'meadow', false,
    'dill and fennel compound umbel herb',
    ['umbel-herbs'],
    'Towering ribbed herb stalks with wispy thread-foliage whorls bursting into wide golden glowing compound lace-umbel chandeliers.',
    [1.1, 2.7], ['Sulphur vent', 'Toxic lime', 'Sea glass', 'Pearl moth'],
    ['dill', 'fennel', 'umbel', 'chandelier', 'lace', 'herb'],
  ],
  [
    'bmsporemint', 'Whorl Sporemint', 'meadow', false,
    'square-stemmed tiered-whorl mint herb',
    ['mint-basil-culinary'],
    'Square-stemmed branching alien mint bush carrying decussate scalloped veined leaves and pagoda-like bioluminescent tiered flower whorls.',
    [0.65, 1.75], ['Night orchid', 'Verdigris', 'Ultraviolet', 'Sea glass'],
    ['mint', 'sporemint', 'whorl', 'square', 'herb', 'culinary'],
  ],

  // 25-29: Weird Desert Alien Succulents
  [
    'bmpearlvine', 'Jade Pearl-Waterfall', 'dryland', false,
    'string-of-pearls trailing bead succulent',
    ['trailing-bead-succulents'],
    'Sculptural desert caudex pedestal crowned with cascading waterfalls of trailing string-of-pearls vines strung with glowing translucent jade marbles.',
    [0.85, 2.1], ['Jade smoke', 'Sea glass', 'Verdigris', 'Glacier vein'],
    ['pearlvine', 'stringofpearls', 'pearl', 'bead', 'succulent', 'jade'],
  ],
  [
    'bmwelwitschia', 'Eternal Strap-Welwitschia', 'dryland', false,
    'welwitschia thousand-year desert strap plant',
    ['welwitschia-desert-straps'],
    'Ancient deeply-fissured desert turnip-crown extruding two monumental shredded glowing leather strap-leaves coiling across rock beneath scarlet cone-stalks.',
    [0.6, 1.55], ['Copper dusk', 'Dust lily', 'Kelp forge', 'Ember reef'],
    ['welwitschia', 'strap', 'desert', 'ancient', 'succulent', 'cone'],
  ],
  [
    'bmcaudex', 'Bonsai Jade-Caudex', 'dryland', false,
    'desert rose caudex bottle succulent',
    ['jade-caudex-succulents'],
    'Sculptural fat-bellied bonsai bottle-caudex tree with gnarled buttress roots, stubby limbs, spiral succulent rosettes, and glowing rose-gold trumpet buds.',
    [0.75, 2.0], ['Dust lily', 'Salt rose', 'Copper dusk', 'Jade smoke'],
    ['caudex', 'bonsai', 'bottle', 'desertrose', 'succulent', 'jade'],
  ],
  [
    'bmpricklypear', 'Origami Prickly-Pear', 'dryland', false,
    'opuntia prickly-pear paddle cactus',
    ['prickly-pears'],
    'Stacked origami-faceted glowing turquoise paddle-cactus sculpture dotted with golden-spined areole tufts and crowned with neon fruit goblets and star blooms.',
    [0.85, 2.2], ['Sea glass', 'Hot spring', 'Ember reef', 'Coral noon'],
    ['pricklypear', 'opuntia', 'paddle', 'cactus', 'succulent', 'origami'],
  ],
  [
    'bmlivingstone', 'Quartz Lithops', 'dryland', false,
    'lithops living-stone pebble succulent',
    ['living-stones'],
    'Clustered split luminous quartz-window lithops stone-bodies marbled with glowing epidermal veins and blooming multi-rayed star flowers straight from their clefts.',
    [0.28, 0.75], ['Dust lily', 'Copper dusk', 'Sulphur vent', 'Salt rose'],
    ['lithops', 'livingstone', 'pebble', 'quartz', 'succulent', 'cleft'],
  ],

  // 30-35: Rare & Bizarre Fungi Subtypes
  [
    'bmbolete', 'Velvet Pore-Bolete', 'rot', false,
    'giant velvet-capped bolete mushroom',
    ['boletes'],
    'Chunky cluster of giant velvet-capped bolete mushrooms with swollen net-veined stipes and thick spongy undersides glowing with honeycomb pore-tubes.',
    [0.55, 1.55], ['Copper dusk', 'Sulphur vent', 'Mango shade', 'Ember reef'],
    ['bolete', 'porcini', 'pore', 'velvet', 'mushroom', 'fungus'],
  ],
  [
    'bmtruffle', 'Geode Marble-Truffle', 'rot', false,
    'cracked subterranean marble truffle',
    ['truffles'],
    'Cluster of warty obsidian-earth truffle geodes erupting from mycelium and cracked open along glowing crystalline marble fissures.',
    [0.35, 0.95], ['Void bloom', 'Copper dusk', 'Cobalt fire', 'Ember reef'],
    ['truffle', 'geode', 'marble', 'vein', 'tuber', 'fungus'],
  ],
  [
    'bmcupfungus', 'Scarlet Dew-Goblet', 'rot', false,
    'scarlet elf-cup goblet fungus',
    ['cup-fungi'],
    'Clustered translucent scarlet-gold goblet cup-fungi with concave glossy inner bowls, glowing scalloped rims, and brimming luminous spore-dew pools.',
    [0.35, 1.0], ['Blood moon', 'Ember reef', 'Mango shade', 'Sulphur vent'],
    ['cupfungus', 'elfcup', 'goblet', 'chalice', 'dew', 'fungus'],
  ],
  [
    'bmrusthorn', 'Crystalline Rust-Horn', 'rot', false,
    'cedar-apple rust gall with spore horns',
    ['rusts-smuts'],
    'Gnarled woody host pedestal swelling into dimpled bronze cedar-apple galls erupting with radial translucent orange-gold crystalline spore-horns.',
    [0.55, 1.45], ['Mango shade', 'Ember reef', 'Sulphur vent', 'Blood moon'],
    ['rusthorn', 'cedarapple', 'gall', 'rust', 'sporehorn', 'fungus'],
  ],
  [
    'bmmilkcap', 'Weeping Milkcap', 'rot', false,
    'lactarius funnel milkcap weeping latex',
    ['milkcaps'],
    'Clustered concentric-zoned fluted funnel milkcap mushrooms with crisp radial gills weeping dozens of glistening luminous latex tear-droplets.',
    [0.55, 1.5], ['Deep lagoon', 'Hot spring', 'Glacier vein', 'Coral noon'],
    ['milkcap', 'lactarius', 'funnel', 'latex', 'mushroom', 'fungus'],
  ],
  [
    'bmelfinsaddle', 'Fluted Elfin-Saddle', 'rot', false,
    'helvella fluted elfin-saddle fungus',
    ['elfin-saddles'],
    'Gothic cluster of surreal twisted velvet saddle-lobed mushrooms perched atop deeply fluted lacunose skeletal stipes rimmed with eerie glow.',
    [0.5, 1.4], ['Ink and milk', 'Bruised plum', 'Night orchid', 'Void bloom'],
    ['elfinsaddle', 'helvella', 'saddle', 'fluted', 'mushroom', 'fungus'],
  ],
]

export const BIOMES_ATLAS_TAGS = {}

for (const [id, name, habitat, water, echo, tags, about, height, palettes, nouns] of ATLAS) {
  BIOMES_ATLAS_TAGS[id] = tags
  const isHunter = id === 'bmironjaw' || id === 'bmharpoonsnare' || id === 'bmbladderwort' || id === 'bmbutterwort' || id === 'bmcorkscrew'
  defineFamily({
    id,
    name,
    habitat,
    water,
    echo,
    about,
    height,
    palettes,
    nouns,
    skins: { plain: 2, mottled: 2, marbled: 1, spotted: 1 },
    roots: water ? { sprawl: 2 } : { sprawl: 2, buttress: 1 },
    genes: {
      stemLength: [0.65, 1.45],
      tipSize: [0.75, 1.35],
      breath: [0.08, 0.35],
      throb: isHunter ? [0.15, 0.55] : [0.05, 0.25],
      wave: water ? [0.25, 0.7] : [0.05, 0.3],
      run: [0.25, 0.75],
      spark: [0.2, 0.7],
      ring: [0.15, 0.55],
      shy: isHunter ? [0.45, 1.1] : [0.1, 0.55],
      ...(id === 'bmironjaw' ? { shut: [0.7, 1.0], snap: [0.75, 1.0] } : {}),
      ...(id === 'bmharpoonsnare' ? { bristle: [0.65, 1.0], snap: [0.6, 0.95] } : {}),
    },
    build: makeBiomeBuilder(id),
  })
}
