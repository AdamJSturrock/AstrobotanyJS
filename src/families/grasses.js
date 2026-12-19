// 12 alien grass, sedge, turf and seagrass families expanding meadow, prairie, savanna, bog and seabed ecosystems.
import { defineFamily } from './registry.js'
import {
  buildChimegrass, buildCrystalturf, buildFenplume, buildKelpprairie, buildRibbonsteppe,
  buildSporeplume, buildSpringblade, buildStargrass, buildTendrilmat, buildTussockcrown,
  buildVelvetsward, buildWhiskergrass,
} from '../parts/grasses.js'

const MEADOW = ['Verdigris', 'Kelp forge', 'Toxic lime', 'Sulphur vent', 'Sea glass', 'Salt rose', 'Mango shade', 'Copper dusk', 'Deep lagoon']

defineFamily({
  id: 'ribbonsteppe', name: 'Ribbonsteppes', habitat: 'meadow', echo: 'helical prairie grass',
  about: 'Tufts of braided, helically twisted ribbon blades that spiral upward and shimmer along their luminous margins in open prairie winds.',
  height: [0.55, 1.8], skins: { plain: 3, banded: 3 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['steppe', 'ribbon', 'helix', 'blade', 'tuft', 'grass'],
  genes: { stemLength: [0.5, 1.8], spread: [0.4, 1], run: [0.3, 0.8], wave: [0.35, 0.85], signal: [0.18, 0.5], breath: [0.1, 0.35], restless: [0.15, 0.5] },
  build: buildRibbonsteppe,
})

defineFamily({
  id: 'whiskergrass', name: 'Whiskergrasses', habitat: 'meadow', echo: 'fescue and needle grass',
  about: 'Fine fountain tufts of glowing fibre-optic whiskers tipped with winking star-beads that ripple like liquid light across dark meadows.',
  height: [0.4, 1.4], skins: { plain: 4, spotted: 1 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['whisker', 'fibre', 'fescue', 'tuft', 'spark', 'grass'],
  genes: { girth: [0.01, 0.025], stemLength: [0.5, 1.8], spread: [0.35, 1], spark: [0.5, 1], dots: [0.35, 0.85], wave: [0.3, 0.8], shy: [0.2, 0.9] },
  build: buildWhiskergrass,
})

defineFamily({
  id: 'crystalturf', name: 'Crystalturfs', habitat: 'dryland', echo: 'crystal needle turf',
  about: 'Dense spiky rosettes of faceted mineral-glass blades that chime faintly and split starlight across rocky alien steppes.',
  height: [0.3, 1.1], skins: { plain: 4, banded: 2 }, palettes: ['Glacier vein', 'Sea glass', 'Cobalt fire', 'Ultraviolet', 'Salt rose', 'Sulphur vent'], roots: { web: 2, none: 1 },
  nouns: ['turf', 'crystal', 'shard', 'sward', 'needle', 'grass'],
  genes: { stemLength: [0.45, 1.8], spread: [0.4, 1], crystal: [0.2, 0.65], spark: [0.35, 0.85], ring: [0.2, 0.6], shy: [0, 0.4] },
  build: buildCrystalturf,
})

defineFamily({
  id: 'springblade', name: 'Springblades', habitat: 'meadow', echo: 'coiled corkscrew savanna grass',
  about: 'Coiled tension-spring savanna stalks that bounce and recoil in gusts, launching luminous pollen rings as they unwind.',
  height: [0.5, 1.7], skins: { plain: 3, banded: 2 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['spring', 'coil', 'blade', 'grass', 'savanna', 'whorl'],
  genes: { stemLength: [0.5, 1.8], spread: [0.4, 1], restless: [0.35, 0.9], wave: [0.3, 0.8], run: [0.35, 0.85], shy: [0.3, 1], coil: [0.4, 0.9] },
  build: buildSpringblade,
})

defineFamily({
  id: 'chimegrass', name: 'Chimegrasses', habitat: 'mire', echo: 'hollow reed and rush',
  about: 'Clusters of hollow glass reeds ring-banded with glowing acoustic nodes that hum and flash as wind moves through the marsh.',
  height: [0.8, 2.8], skins: { plain: 3, banded: 3 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['chime', 'reed', 'flute', 'rush', 'pipe', 'stalk'],
  genes: { girth: [0.014, 0.032], stemLength: [0.5, 1.8], spread: [0.3, 0.95], ring: [0.45, 0.95], run: [0.35, 0.8], signal: [0.2, 0.55], beat: [0.15, 0.45] },
  build: buildChimegrass,
})

defineFamily({
  id: 'sporeplume', name: 'Sporeplumes', habitat: 'meadow', echo: 'foxtail and plume grass',
  about: 'Graceful arching prairie blades tipped with clusters of floating glowing spore droplets that shimmer in rolling breeze waves.',
  height: [0.6, 2.0], skins: { plain: 3, mottled: 2 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['plume', 'foxtail', 'spore', 'meadow', 'blade', 'crest'],
  genes: { stemLength: [0.5, 1.8], spread: [0.45, 1], spark: [0.45, 0.95], wave: [0.4, 0.9], run: [0.3, 0.75], restless: [0.2, 0.6] },
  build: buildSporeplume,
})

defineFamily({
  id: 'velvetsward', name: 'Velvetswards', habitat: 'meadow', echo: 'velvet turf and lawn carpet',
  about: 'Lush domed cushions blanketed in dozens of backlit micro-blades that roll in velvety waves underfoot.',
  height: [0.25, 0.85], skins: { plain: 4, mottled: 2 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['sward', 'turf', 'lawn', 'velvet', 'cushion', 'carpet'],
  genes: { stemLength: [0.5, 1.6], spread: [0.55, 1], wave: [0.4, 0.9], run: [0.2, 0.6], shy: [0.2, 0.8], ripple: [0.35, 0.85] },
  build: buildVelvetsward,
})

defineFamily({
  id: 'tussockcrown', name: 'Tussockcrowns', habitat: 'meadow', echo: 'pampas and elephant grass',
  about: 'Colossal fountain domes of sweeping rippled blades arching out in tiered savanna crowns with glowing tips.',
  height: [1.0, 3.2], skins: { plain: 3, banded: 2, mottled: 1 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['tussock', 'pampas', 'fountain', 'crown', 'savanna', 'blade'],
  genes: { stemLength: [0.55, 1.7], spread: [0.5, 1], wave: [0.4, 0.9], run: [0.35, 0.8], signal: [0.15, 0.45], breath: [0.1, 0.35] },
  build: buildTussockcrown,
})

defineFamily({
  id: 'kelpprairie', name: 'Kelpprairies', habitat: 'meadow', echo: 'broadleaf ribbon grass',
  about: 'Broad undulating land-kelp ribbons with luminous ruffled edges that ripple through open grasslands as if swept by an unseen tide.',
  height: [0.65, 2.2], skins: { plain: 3, marbled: 2 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['ribbon', 'prairie', 'kelp', 'frond', 'wave', 'grass'],
  genes: { stemLength: [0.5, 1.8], spread: [0.45, 1], wave: [0.5, 1], run: [0.4, 0.85], veins: [0.3, 0.75], restless: [0.2, 0.55] },
  build: buildKelpprairie,
})

defineFamily({
  id: 'tendrilmat', name: 'Tendrilmats', habitat: 'meadow', echo: 'creeping stolon turf grass',
  about: 'Sprawling mats of glowing surface runners knitting upright shoots together into living carpets that pulse where footsteps fall.',
  height: [0.3, 1.0], skins: { plain: 3, banded: 2 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['stolon', 'mat', 'runner', 'turf', 'carpet', 'shoot'],
  genes: { arms: [4, 9], stemLength: [0.5, 1.6], spread: [0.55, 1], run: [0.45, 0.95], dots: [0.3, 0.75], sense: [0.6, 1], ripple: [0.4, 0.9] },
  build: buildTendrilmat,
})

defineFamily({
  id: 'stargrass', name: 'Stargrasses', habitat: 'reef', water: true, echo: 'star seagrass and eelgrass',
  about: 'Swaying underwater meadows of jointed stalks ringed with radiating star-whorls of translucent blades that catch shifting caustics.',
  height: [0.5, 2.0], skins: { plain: 4, banded: 1 }, palettes: ['Deep lagoon', 'Sea glass', 'Verdigris', 'Kelp forge', 'Cobalt fire', 'Coral noon'], roots: { web: 3 },
  nouns: ['seagrass', 'eelgrass', 'star', 'whorl', 'meadow', 'ribbon'],
  genes: { stemLength: [0.5, 1.8], spread: [0.45, 1], wave: [0.5, 1], run: [0.3, 0.8], spark: [0.2, 0.6], restless: [0.25, 0.7] },
  build: buildStargrass,
})

defineFamily({
  id: 'fenplume', name: 'Fenplumes', habitat: 'mire', echo: 'cottongrass and bog sedge',
  about: 'Slender marsh sedges hoisting glowing translucent silk puffs that bob above bog pools like floating lanterns.',
  height: [0.45, 1.5], skins: { plain: 4, mottled: 1 }, palettes: MEADOW, roots: { web: 3 },
  nouns: ['sedge', 'fen', 'plume', 'cotton', 'puff', 'marsh'],
  genes: { stemLength: [0.5, 1.8], spread: [0.4, 1], spark: [0.4, 0.9], breath: [0.15, 0.5], wave: [0.3, 0.8], run: [0.25, 0.7] },
  build: buildFenplume,
})
