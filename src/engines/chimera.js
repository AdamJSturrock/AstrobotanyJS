// Chimera compiler: exposes every family as a normalised 6-slot recipe (skeleton, stem, covering, organ, growth, roots,
// plus its custom build when it has one) and splices any pair cleanly under triangle and grounding budgets.
import { Rng } from '../core/rng.js'
import { add, clamp, dist, frame, len, mix, norm, steer } from '../core/math.js'
import { blend as blendRgb, hex, toHex } from '../core/color.js'
import { paint, PALETTES } from '../core/palette.js'
import { FORMS } from '../core/skeleton.js'
import { FAMILIES, GENES, rare } from '../families/registry.js'
import { STEMS } from '../parts/stems.js'
import { COVERS } from '../parts/covers.js'
import { GROWTHS } from '../parts/growths.js'
import { deepRoots, ROOTS } from '../parts/roots.js'
import { ORGANS } from '../parts/organs.js'
import { FRUIT_BODIES } from '../parts/fruits-pass.js'
import { genesOf, resolve, SKINS } from '../genome.js'
import { ROLE } from '../motion.js'
import { hybridName } from './names.js'

// Register compact species-fruit bodies as real spliceable chimera organs (fruit_banana, fruit_pineapple, etc.)
const SPECIES_FRUITS = ['banana', 'pineapple', 'apple', 'pear', 'cherry', 'mango', 'grape', 'strawberry', 'coconut', 'dragonfruit', 'durian', 'pomegranate', 'fig', 'starfruit', 'avocado', 'chilli']
for (const fk of SPECIES_FRUITS) {
  const key = 'fruit_' + fk
  if (!ORGANS[key] && FRUIT_BODIES[fk]) {
    ORGANS[key] = (ctx, m, f, R, tip) => {
      const ripe = clamp(ctx.g.ripeness ?? 0.78, 0.2, 1)
      const sd = (tip?.phase ?? 0) * 17 + (ctx.genome?.seed ?? 1) * 0.13
      // Local fruit body has +y toward stalk, so flip frame y to point back along -f.y (from tip outward)
      const cf = frame([f.o[0] + f.y[0] * R * 0.9, f.o[1] + f.y[1] * R * 0.9, f.o[2] + f.y[2] * R * 0.9], [-f.y[0], -f.y[1], -f.y[2]])
      m.at(cf, R * 0.85)
      FRUIT_BODIES[fk](ctx, m, ripe, sd)
      m.at()
    }
  }
}

export const SLOTS = ['skeleton', 'stem', 'covering', 'organ', 'growth', 'roots']
export const SLOT_FIELD = { skeleton: 'form', stem: 'stem', covering: 'cover', organ: 'tip', growth: 'growth', roots: 'roots' }
export const SLOT_LABEL = { skeleton: 'Skeleton', stem: 'Stem', covering: 'Covering', organ: 'Heads', growth: 'Second growth', roots: 'Roots' }

// Verified cross-compatible parts from the shared registries: every entry works cleanly on any standard skeleton without
// floating, crashing, or relying on private family-only fields.
export const SAFE_PARTS = {
  form: ['vase', 'spire', 'tiers', 'weeping', 'umbrella', 'single', 'clump', 'fan', 'thicket', 'tally', 'cordspire', 'parasol', 'weeper', 'mast', 'puzzle', 'palm', 'palmclump', 'helix'],
  stem: [
    'smooth', 'ribbed', 'jointed', 'strands', 'lattice', 'flesh', 'glass', 'scaled', 'whip', 'cords', 'fluted', 'sinew',
    'mast', 'plated', 'twine', 'creeper', 'ringed', 'roots', 'bark', 'cane', 'column', 'culm', 'diamond', 'gorgonin',
    'jelly', 'meander', 'pipes', 'quill', 'rhizome', 'shaggy', 'spicule', 'spongy', 'stipe', 'wyrm',
  ],
  cover: [
    'bare', 'beads', 'baubles', 'cilia', 'spines', 'tendrils', 'buds', 'curtain', 'whorls', 'frill', 'scaleblades', 'rungs',
    'veil', 'corallites', 'fanPolyps', 'flowerPolyps', 'verrucae', 'fronds', 'knobs', 'shoots', 'leafy', 'dew', 'vinery',
    'stackedDiscs', 'cupHeap', 'ballStalks', 'frills', 'fingers', 'fur', 'rods', 'bubbles',
  ],
  tip: [
    'none', 'crown', 'lantern', 'beadknot', 'trumpet', 'parasol', 'cone', 'plume', 'corkscrew', 'sac', 'starbloom', 'maskflower',
    'sporeglobe', 'crownfire', 'pitcher', 'shard', 'armillary', 'orbit',
    'spiralrose', 'jellybell', 'eyebloom', 'starburst', 'orchidmask', 'lilytower', 'veilpoppy', 'crownlotus', 'sunwheel',
    'passiontrap', 'fringebloom', 'cupcluster', 'nightbloom', 'prismbloom', 'snapjaw', 'dewpad', 'gillcap', 'puffball',
    'earthstar', 'nestcup', 'anemone', 'veilbell', 'mirelotus', 'thornrose', 'thornlantern', 'thorncorona', 'palmleaf',
    'heartleaf', 'shieldleaf', 'cactusbloom', 'rosette', 'stoneflower', 'bladder', 'pompom', 'bottlebrush', 'umbel',
    'blossom', 'spathe', 'singularity', 'tesseract', 'swellstar', 'clifford', 'linkwreath',
    ...SPECIES_FRUITS.map(k => 'fruit_' + k),
  ],
  growth: ['none', 'tubes', 'streamers', 'plumes'],
  roots: ['none', 'web', 'sprawl', 'stilts', 'buttress', 'loops'],
}
const SAFE_SET = Object.fromEntries(Object.entries(SAFE_PARTS).map(([k, v]) => [k, new Set(v)]))

/** Normalised head radius as a share of plant height, calibrated per organ so foreign skeletons size every head properly. */
export const ORGAN_SCALE = {
  none: 0, crown: 0.2, lantern: 0.11, beadknot: 0.1, trumpet: 0.11, parasol: 0.3, cone: 0.065, plume: 0.3,
  corkscrew: 0.065, sac: 0.11, starbloom: 0.2, maskflower: 0.15, sporeglobe: 0.14, crownfire: 0.16,
  pitcher: 0.065, shard: 0.1, armillary: 0.13, orbit: 0.13,
  spiralrose: 0.14, jellybell: 0.13, eyebloom: 0.12, starburst: 0.15, orchidmask: 0.14, lilytower: 0.13,
  veilpoppy: 0.14, crownlotus: 0.16, sunwheel: 0.16, passiontrap: 0.14, fringebloom: 0.13, cupcluster: 0.12,
  nightbloom: 0.14, prismbloom: 0.13, snapjaw: 0.12, dewpad: 0.12, gillcap: 0.18, puffball: 0.13, earthstar: 0.15,
  nestcup: 0.12, anemone: 0.15, veilbell: 0.14, mirelotus: 0.16, thornrose: 0.14, thornlantern: 0.12, thorncorona: 0.15,
  palmleaf: 0.24, heartleaf: 0.16, shieldleaf: 0.18, cactusbloom: 0.12, rosette: 0.14, stoneflower: 0.13,
  bladder: 0.11, pompom: 0.13, bottlebrush: 0.12, umbel: 0.16, blossom: 0.14, spathe: 0.13,
  singularity: 0.12, tesseract: 0.11, swellstar: 0.13, clifford: 0.13, linkwreath: 0.13,
  ...Object.fromEntries(SPECIES_FRUITS.map(k => ['fruit_' + k, 0.1])),
}
const HEAVY_ORGANS = new Set([
  'parasol', 'plume', 'sporeglobe', 'starbloom', 'crown', 'trumpet', 'pitcher', 'sac', 'maskflower', 'crownfire',
  'spiralrose', 'jellybell', 'starburst', 'orchidmask', 'lilytower', 'crownlotus', 'sunwheel', 'passiontrap',
  'fringebloom', 'prismbloom', 'gillcap', 'anemone', 'mirelotus', 'thornrose', 'thorncorona', 'palmleaf', 'umbel',
  'singularity', 'tesseract', 'clifford', 'linkwreath',
])
const MAX_HEADS = {
  parasol: 2, plume: 3, sporeglobe: 4, starbloom: 5, crown: 6, trumpet: 5, pitcher: 4, sac: 5, maskflower: 5, crownfire: 4,
  spiralrose: 4, jellybell: 4, starburst: 4, orchidmask: 4, lilytower: 3, crownlotus: 3, sunwheel: 4, passiontrap: 4,
  fringebloom: 4, prismbloom: 4, gillcap: 4, anemone: 4, mirelotus: 3, thornrose: 4, palmleaf: 4, umbel: 4,
  singularity: 3, tesseract: 3, clifford: 3, linkwreath: 3,
}

const HABITAT_DEFAULTS = {
  canopy: { form: { vase: 3, tiers: 2, spire: 2, cordspire: 1 }, stem: { ribbed: 2, sinew: 2, strands: 2, smooth: 1 }, cover: { bare: 2, buds: 2, whorls: 1, beads: 1 }, tip: { crown: 2, trumpet: 2, plume: 1, cone: 1 }, growth: { none: 4, streamers: 1, plumes: 1 }, roots: { sprawl: 3, buttress: 2, web: 1 } },
  thicket: { form: { thicket: 3, clump: 2, weeping: 1 }, stem: { ribbed: 2, strands: 2, creeper: 2, scaled: 1 }, cover: { spines: 2, beads: 2, tendrils: 1, bare: 1 }, tip: { beadknot: 2, crownfire: 2, sac: 1, lantern: 1 }, growth: { none: 4, tubes: 1 }, roots: { sprawl: 3, web: 2, loops: 1 } },
  meadow: { form: { clump: 3, single: 2, fan: 1 }, stem: { jointed: 3, smooth: 2, whip: 1 }, cover: { bare: 2, cilia: 2, beads: 1 }, tip: { sporeglobe: 2, plume: 2, starbloom: 1, beadknot: 1 }, growth: { none: 3, plumes: 2 }, roots: { web: 3, none: 2 } },
  bloom: { form: { single: 3, clump: 2, vase: 1 }, stem: { smooth: 3, ringed: 2, fluted: 1 }, cover: { bare: 3, cilia: 1, baubles: 1 }, tip: { starbloom: 3, maskflower: 2, sporeglobe: 2, crownfire: 1 }, growth: { none: 4, streamers: 1 }, roots: { web: 3, none: 2 } },
  dryland: { form: { clump: 2, single: 2, tiers: 2, thicket: 1 }, stem: { ribbed: 3, scaled: 2, fluted: 1 }, cover: { spines: 3, scaleblades: 1, bare: 2 }, tip: { shard: 3, crownfire: 2, cone: 1 }, growth: { none: 5, tubes: 1 }, roots: { sprawl: 3, buttress: 1, none: 2 } },
  reef: { form: { fan: 3, vase: 2, tally: 2, thicket: 1 }, stem: { lattice: 2, flesh: 2, whip: 2, smooth: 1 }, cover: { beads: 2, tendrils: 2, baubles: 2, bare: 1 }, tip: { crown: 3, beadknot: 2, plume: 1 }, growth: { none: 3, streamers: 2, tubes: 1 }, roots: { web: 2, loops: 2, none: 2 } },
  mire: { form: { weeping: 2, vase: 2, clump: 2 }, stem: { creeper: 3, flesh: 2, sinew: 1 }, cover: { tendrils: 2, beads: 2, baubles: 1, bare: 1 }, tip: { pitcher: 3, sac: 2, lantern: 1 }, growth: { none: 4, streamers: 1 }, roots: { stilts: 2, buttress: 2, web: 2 } },
  sky: { form: { helix: 3, weeping: 2, umbrella: 2 }, stem: { twine: 2, strands: 2, glass: 2 }, cover: { curtain: 2, rungs: 2, tendrils: 2 }, tip: { lantern: 3, corkscrew: 2, sac: 1 }, growth: { streamers: 3, plumes: 1, none: 1 }, roots: { loops: 2, web: 2, none: 2 } },
  rot: { form: { single: 2, clump: 2, vase: 2, parasol: 1 }, stem: { flesh: 2, ringed: 2, glass: 2, fluted: 1 }, cover: { baubles: 2, beads: 2, bare: 2 }, tip: { lantern: 3, parasol: 2, armillary: 2, orbit: 1 }, growth: { none: 4, tubes: 1, streamers: 1 }, roots: { web: 3, loops: 2, sprawl: 1 } },
  adrift: { form: { umbrella: 3, weeping: 2, single: 1 }, stem: { glass: 3, flesh: 2, whip: 1 }, cover: { tendrils: 3, curtain: 2, baubles: 1 }, tip: { lantern: 3, orbit: 2, armillary: 2, crown: 1 }, growth: { streamers: 3, plumes: 2 }, roots: { none: 4, loops: 1 } },
  larder: { form: { single: 3, clump: 2, vase: 1 }, stem: { smooth: 3, ringed: 1, flesh: 2 }, cover: { bare: 3, beads: 2, baubles: 1 }, tip: { sac: 3, lantern: 2, beadknot: 2 }, growth: { none: 4 }, roots: { web: 2, sprawl: 1, none: 2 } },
  between: { form: { helix: 2, vase: 2, single: 2, tiers: 1 }, stem: { glass: 2, ribbed: 2, lattice: 2, sinew: 1 }, cover: { rungs: 2, beads: 2, spines: 1, bare: 1 }, tip: { armillary: 2, orbit: 2, sac: 2, lantern: 2 }, growth: { tubes: 2, streamers: 2, none: 2 }, roots: { web: 3, loops: 2, sprawl: 1 } },
  stone: { form: { single: 3, clump: 2 }, stem: { ribbed: 2, glass: 2, fluted: 2 }, cover: { bare: 3, spines: 2, scaleblades: 1 }, tip: { shard: 4, cone: 1 }, growth: { none: 5 }, roots: { none: 3, buttress: 1 } },
  shell: { form: { single: 3, helix: 2, clump: 1 }, stem: { ribbed: 3, ringed: 2, glass: 1 }, cover: { bare: 4, spines: 2, scaleblades: 1 }, tip: { corkscrew: 3, armillary: 1, cone: 1 }, growth: { none: 5 }, roots: { none: 4 } },
}

const recipeCache = new Map()

/** Keep only options present in both the live global registry and SAFE_PARTS. */
function filterSafe(table, field, liveRegistry) {
  if (!table) return null
  const out = {}
  for (const [k, w] of Object.entries(table)) {
    if (k === 'beads' && field === 'tip') { out.beadknot = (out.beadknot ?? 0) + w; continue }
    if (SAFE_SET[field].has(k) && liveRegistry[k]) out[k] = w
  }
  return Object.keys(out).length ? out : null
}

/** True when a family left a slot at defineFamily()'s untouched default while using a custom build. */
const isDefault = (table, key) => { const ks = Object.keys(table ?? {}); return ks.length === 1 && ks[0] === key }

/** Infer accurate safe slot weights and signature dials from a custom-build family's text, habitat and genes. */
function inferSlots(f) {
  const txt = `${f.id} ${f.name} ${f.echo ?? ''} ${f.about ?? ''}`.toLowerCase()
  const base = HABITAT_DEFAULTS[f.habitat] ?? HABITAT_DEFAULTS.bloom
  const slots = {
    form: { ...base.form }, stem: { ...base.stem }, cover: { ...base.cover },
    tip: { ...base.tip }, growth: { ...base.growth }, roots: { ...base.roots },
  }
  const boost = (field, k, w = 5) => { if (SAFE_SET[field].has(k)) slots[field][k] = (slots[field][k] ?? 0) + w }
  const dials = {}

  // Skeleton cues
  if (/weeping|willow|curtain|droop|hang|chandelier/.test(txt)) boost('form', 'weeper', 6)
  if (/spiral|helix|coil|knot|twist|braid|vine|corkscrew/.test(txt)) boost('form', 'helix', 6)
  if (/umbrella|parasol|canopy|dome|bell|jelly/.test(txt)) boost('form', 'umbrella', 5)
  if (/spire|conifer|spruce|fir|pine|cypress|tower|column|mast/.test(txt)) { boost('form', 'spire', 5); boost('form', 'tiers', 4) }
  if (/palm|frond|fern|cycad/.test(txt)) boost('form', 'palm', 6)
  if (/fan|sea fan|espalier|plane|wing|sail|manta|kite/.test(txt)) boost('form', 'fan', 6)
  if (/clump|tuft|reed|grass|bamboo|grain|bed|cluster|patch/.test(txt)) boost('form', 'clump', 6)
  if (/thicket|shrub|bush|bramble|briar|thorn|hedge/.test(txt)) boost('form', 'thicket', 6)
  if (/tier|pagoda|stair|shelf|whorl/.test(txt)) boost('form', 'tiers', 6)
  if (/flower|lotus|lily|bloom|orchid|horizon|single/.test(txt)) boost('form', 'single', 5)

  // Stem cues
  if (/glass|clear|translucent|ice|rime|crystal|prism|jelly/.test(txt)) boost('stem', 'glass', 7)
  if (/lattice|net|hollow|sponge|porous|mesh|cage|foam/.test(txt)) boost('stem', 'lattice', 6)
  if (/rib|flute|column|basalt|cactus|bone|vertebra|keel/.test(txt)) boost('stem', 'ribbed', 6)
  if (/joint|bamboo|reed|horsetail|segment|ringed/.test(txt)) boost('stem', 'jointed', 6)
  if (/cord|strand|rope|braid|vine|twine/.test(txt)) boost('stem', 'strands', 6)
  if (/scale|plate|shingle|armour|shell|carapace/.test(txt)) boost('stem', 'scaled', 6)
  if (/flesh|bulb|blob|swollen|lung|heart|egg|sac|mound/.test(txt)) boost('stem', 'flesh', 6)
  if (/whip|ribbon|strap|tongue/.test(txt)) boost('stem', 'whip', 6)

  // Covering cues
  if (/curtain|hang|beard|willow|spawn/.test(txt)) boost('cover', 'curtain', 6)
  if (/thorn|spine|needle|bristle|dagger|razor|saw|tooth/.test(txt)) boost('cover', 'spines', 7)
  if (/bead|drop|dew|berry|pearl|egg|roe/.test(txt)) boost('cover', 'beads', 6)
  if (/bubble|bauble|blister|bladder|globe|orb/.test(txt)) boost('cover', 'baubles', 6)
  if (/tendril|lash|whip|streamer|filament/.test(txt)) boost('cover', 'tendrils', 6)
  if (/rung|bridge|web|grid|trellis|ladder/.test(txt)) boost('cover', 'rungs', 6)
  if (/whorl|frill|ruffle|pleat/.test(txt)) boost('cover', 'whorls', 5)
  if (/scale|shingle|armour|bark/.test(txt)) boost('cover', 'scaleblades', 5)
  if (/fur|pelt|fleece|wool|yeti|angora|mohair|plush|shag|alpaca|mane|caterpillar|velvet/.test(txt)) { boost('cover', 'fur', 14); boost('stem', 'shaggy', 6) }
  else if (/hair|silk|felt|fuzz|cilia/.test(txt)) boost('cover', 'cilia', 6)
  if (/feather|peacock|moth|plume|quill/.test(txt)) { boost('cover', 'fur', 8); boost('tip', 'plume', 10); boost('growth', 'plumes', 8) }
  if (/brain|coral|ruffle|lichen|gill|fold|lettuce/.test(txt)) { boost('cover', 'frills', 12); boost('cover', 'stackedDiscs', 8) }
  if (/radiolaria|urchin|geode|diatom|ammonite|superform/.test(txt)) { boost('cover', 'ballStalks', 10); boost('tip', 'starburst', 8) }
  if (/tensegr|cable|orrery|gear|clock|astrolabe|gothic|cathedral|pendulum/.test(txt)) { boost('cover', 'rungs', 8); boost('tip', 'armillary', 10) }
  if (/ribcage|spine|vertebra|skull|bone|fang|tooth|marrow/.test(txt)) { boost('stem', 'ribbed', 8); boost('cover', 'spines', 7) }
  if (/accretion|quasar|pulsar|wormhole|nebula|supernova/.test(txt)) { boost('tip', 'singularity', 12); boost('tip', 'orbit', 10) }
  if (/soap|minimal|enneper|catenoid|gyroid|mobius|klein|stained|tiffany|alembic|condenser|hourglass/.test(txt)) { boost('stem', 'glass', 10); dials.iridescence = Math.max(dials.iridescence ?? 0, 0.7) }
  if (/ferro|magnet|chrome|mercury|metallic|plasma|lightning|chladni|fresnel/.test(txt)) { boost('cover', 'spines', 8); dials.iridescence = Math.max(dials.iridescence ?? 0, 0.65); dials.wet = Math.max(dials.wet ?? 0, 0.5) }
  if (/ctenophore|comb|siphon|spiritwillow|seaspirit|woodsprite/.test(txt)) { boost('cover', 'curtain', 10); boost('cover', 'cilia', 8); dials.iridescence = Math.max(dials.iridescence ?? 0, 0.6) }

  // Organ / head cues
  if (/lantern|lamp|bell|dome|jelly|bulb|candle|glow/.test(txt)) boost('tip', 'lantern', 6)
  if (/star|daisy|flower|blossom|petal|horizon|bloom/.test(txt)) boost('tip', 'starbloom', 6)
  if (/orchid|iris|mask|lip|slipper/.test(txt)) boost('tip', 'maskflower', 6)
  if (/globe|orb|sphere|clock|allium|dandelion|puff|geode|ball/.test(txt)) boost('tip', 'sporeglobe', 6)
  if (/crystal|shard|prism|cube|tetra|facet|bismuth|rime/.test(txt)) boost('tip', 'shard', 7)
  if (/ring|torus|halo|orbit|armillary|hoop|gimbal/.test(txt)) { boost('tip', 'armillary', 6); boost('tip', 'orbit', 5) }
  if (/parasol|disc|cap|mushroom|umbrella|table|pad|lotus/.test(txt)) boost('tip', 'parasol', 6)
  if (/palm|fern|frond|plume|feather/.test(txt)) boost('tip', 'plume', 6)
  if (/pitcher|urn|flask|bottle|jug|trap|jaw|maw|snare/.test(txt)) boost('tip', 'pitcher', 6)
  if (/sac|bladder|pod|egg|brood|fruit|gourd/.test(txt)) boost('tip', 'sac', 6)
  if (/trumpet|horn|chime|ear/.test(txt)) boost('tip', 'trumpet', 6)
  if (/cone|pine|spruce|fir|cypress|protea|fire|torch|ember/.test(txt)) boost('tip', 'crownfire', 5)
  if (/coil|corkscrew|spiral|spring|knot/.test(txt)) boost('tip', 'corkscrew', 6)

  // Growth & roots cues
  if (/streamer|ribbon|veil|tail|kite|drifter/.test(txt)) boost('growth', 'streamers', 5)
  if (/plume|feather|smoke|cloud|brush/.test(txt)) boost('growth', 'plumes', 5)
  if (/tube|pipe|chimney|hose|vessel/.test(txt)) boost('growth', 'tubes', 4)
  if (/stilt|mangrove|prop|banyan/.test(txt)) boost('roots', 'stilts', 6)
  if (/buttress|fin|plank/.test(txt)) boost('roots', 'buttress', 6)
  if (/loop|arch|runner|stolon|vine/.test(txt)) boost('roots', 'loops', 5)

  // Direct signature mapping for bespoke families (exact organs, fruits, coats, singularities)
  if (SAFE_SET.tip.has(f.id)) boost('tip', f.id, 14)
  if (f.id.startsWith('fruit')) {
    const fk = 'fruit_' + f.id.slice(5)
    if (SAFE_SET.tip.has(fk)) boost('tip', fk, 16)
  }
  if (f.id === 'scalecrown') boost('tip', 'fruit_pineapple', 16)
  if (f.id === 'runnerberry') boost('tip', 'fruit_strawberry', 16)
  if (f.id === 'jewelrind') boost('tip', 'fruit_pomegranate', 16)
  if (f.id === 'blackhole' || f.id === 'gravitywell' || f.id === 'holefruit' || f.id === 'singularityvine' || f.id === 'tidalcage') {
    boost('tip', 'singularity', 16); dials.singularity = 0.65
  }
  if (f.id === 'discspire') boost('cover', 'stackedDiscs', 14)
  if (f.id === 'cupcolony') boost('cover', 'cupHeap', 14)
  if (f.id === 'furspiral') { boost('cover', 'fur', 14); boost('cover', 'ballStalks', 8) }
  if (f.id === 'lobecoat') { boost('cover', 'fingers', 14); boost('cover', 'frills', 8) }
  if (f.id === 'flytrap' || f.id === 'snapjaw') boost('tip', 'snapjaw', 14)
  if (f.id === 'dewlash') boost('tip', 'dewpad', 12)
  if (f.id === 'gillcap' || f.id === 'ringwalk' || f.id === 'tuftglow') boost('tip', 'gillcap', 12)
  if (f.id === 'sporemother') boost('tip', 'puffball', 12)
  if (f.id === 'starfall') boost('tip', 'earthstar', 12)
  if (f.id === 'anemone' || f.id === 'flutedanemone' || f.id === 'discanemone') boost('tip', 'anemone', 12)
  if (f.id === 'veilbell' || f.id === 'skybell') boost('tip', 'jellybell', 12)
  if (f.id === 'mirelotus') boost('tip', 'mirelotus', 12)
  if (f.id === 'briarrose') boost('tip', 'thornrose', 12)
  if (f.id === 'tesseroot') boost('tip', 'tesseract', 12)
  if (f.id === 'cliffordine') boost('tip', 'clifford', 12)
  if (f.id === 'vegchilli') boost('tip', 'fruit_chilli', 14)
  if (f.id === 'vegcorn') { boost('stem', 'jointed', 8); boost('tip', 'cone', 12); boost('tip', 'plume', 6) }

  // Signature material / armour / angularity dials inferred from bespoke families
  if (/lava|magma|molten|ember|volcan|furnace|cinder/.test(txt)) dials.molten = 0.62
  if (/frost|rime|ice|icicle|glacier|hoarfrost/.test(txt)) dials.frost = 0.65
  if (/crystal|prism|quartz|geode|bismuth|shard|facet/.test(txt)) dials.crystal = 0.6
  if (/opal|iridescen|soap|oil|rainbow|scarab|beetle|mirror/.test(txt)) dials.iridescence = 0.68
  if (/bubble|froth|foam|spawn|bladder/.test(txt)) dials.bubbly = 0.62
  if (/wet|dew|slime|drip|glue|marsh|bog/.test(txt)) dials.wet = 0.55
  if (/thorn|spine|razor|saw|dagger|spike|briar|bramble/.test(txt)) { dials.thorns = 0.55; dials.sharpness = 0.45 }
  if (/hook|claw|barb|fang|snare/.test(txt)) { dials.hooks = 0.5; dials.barbs = 0.4 }
  if (/plate|armour|armor|carapace|shell|iron/.test(txt)) dials.plating = 0.5
  if (/grid|right angle|square|cube|hopper|block/.test(txt)) { dials.angles = 0.65; dials.square = 0.65 }
  if (/stair|stepped|terrace/.test(txt)) { dials.steps = 0.65; dials.square = 0.5 }
  if (/prism|tetra|poly|facet|hex/.test(txt)) dials.facets = 0.55

  return { slots, dials }
}

/** Expose any family as a normalised 6-slot recipe (+ its custom build when it has one). */
export function recipeOf(familyOrId) {
  const f = typeof familyOrId === 'string' ? FAMILIES.get(familyOrId) : familyOrId
  if (!f) throw new Error(`Unknown family "${familyOrId}"`)
  if (recipeCache.has(f.id)) return recipeCache.get(f.id)

  const inferred = inferSlots(f)
  const regs = { form: FORMS, stem: STEMS, cover: COVERS, tip: ORGANS, growth: GROWTHS, roots: ROOTS }
  const defaults = { form: 'vase', stem: 'smooth', cover: 'bare', tip: 'crown', growth: 'none', roots: 'none' }
  const picked = {}, explicitSlots = {}
  for (const slot of SLOTS) {
    const field = SLOT_FIELD[slot]
    const explicit = filterSafe(f[field], field, regs[field])
    // Custom-build families that left a slot at defineFamily()'s generic default use their inferred slot recipe instead.
    const useExplicit = !!(explicit && (!f.build || !isDefault(f[field], defaults[field])))
    explicitSlots[slot] = useExplicit
    picked[slot] = useExplicit ? explicit : inferred.slots[field]
  }
  const rootless = f.habitat === 'adrift' || (f.genes?.hover?.[0] ?? 0) > 0 || (f.genes?.roll?.[0] ?? 0) > 0 || (f.genes?.spin?.[0] ?? 0) > 0
  if (rootless) picked.roots = { none: 1 }

  const recipe = {
    id: f.id, name: f.name, habitat: f.habitat, water: !!f.water, rootless,
    hasBuild: !!f.build, build: f.build ?? null,
    height: f.height ?? [1, 5],
    headSize: clamp(f.headSize ?? 0.14, 0.05, 0.34),
    headGap: clamp(f.headGap ?? 0.95, 0.6, 1.8),
    slots: picked,
    explicitSlots,
    dials: inferred.dials,
    skins: f.skins ?? SKINS,
    palettes: f.palettes ?? Object.keys(PALETTES),
    genes: genesOf(f),
  }
  recipeCache.set(f.id, recipe)
  return recipe
}

/** All 330+ pure families as normalised recipes. */
export function listRecipes() { return [...FAMILIES.keys()].map(id => recipeOf(id)) }

/** Blend two palettes (by name or hex object) in OKLab space at factor t (0..1). */
export function blendPalette(palA, palB, t) {
  const A = typeof palA === 'string' ? PALETTES[palA] : palA
  const B = typeof palB === 'string' ? PALETTES[palB] : palB
  if (!A) return B
  if (!B || t <= 0.02) return typeof palA === 'string' ? palA : { ...A }
  if (t >= 0.98) return typeof palB === 'string' ? palB : { ...B }
  const out = {}
  for (const k of Object.keys(A)) out[k] = toHex(blendRgb(hex(A[k]), hex(B[k] ?? B.disc), t))
  return out
}

const WHOLE = new Set(['arms', 'tiers', 'tendrils', 'leaders', 'rootCount'])

/** Normalise slot-assignment map accepting either canonical slot names or genome field names. */
function normaliseSlotMask(raw, rng, sameParent) {
  const out = {}
  for (const slot of SLOTS) {
    const field = SLOT_FIELD[slot]
    const v = raw?.[slot] ?? raw?.[field]
    out[slot] = v === 'a' || v === 'b' ? v : rng.chance(0.5) ? 'a' : 'b'
  }
  // When splicing two different families without an explicit mask, guarantee both parents contribute.
  if (!raw && !sameParent) {
    const vals = Object.values(out)
    if (vals.every(v => v === 'a')) out[rng.pick(['stem', 'organ', 'covering'])] = 'b'
    else if (vals.every(v => v === 'b')) out[rng.pick(['skeleton', 'organ', 'stem'])] = 'a'
  }
  return out
}

/** Build a live recipe directly from an already-resolved chimera/grammar genome for recursive hybrid × hybrid crosses. */
function recipeFromGenome(g) {
  const mk = (k, fb) => ({ [SAFE_SET[k].has(g[k]) ? g[k] : fb]: 1 })
  const rootless = (g.genes?.hover ?? 0) > 0.1 || (g.genes?.roam ?? 0) > 0.1 || (g.genes?.roll ?? 0) > 0.1 || (g.genes?.spin ?? 0) > 0.1
  return {
    id: g.hybrid?.a ?? g.family, name: g.name?.common ?? g.family, habitat: 'between', water: false, rootless,
    hasBuild: false, build: null,
    height: [Math.max(0.4, g.height * 0.7), Math.min(14, g.height * 1.3)],
    headSize: 0.14, headGap: 0.95,
    slots: { skeleton: mk('form', 'vase'), stem: mk('stem', 'smooth'), covering: mk('cover', 'bare'), organ: mk('tip', 'crown'), growth: mk('growth', 'none'), roots: rootless ? { none: 1 } : mk('roots', 'sprawl') },
    explicitSlots: { skeleton: true, stem: true, covering: true, organ: true, growth: true, roots: true },
    dials: {}, skins: SKINS, palettes: Object.keys(PALETTES), genes: genesOf(FAMILIES.get('chimera')),
  }
}

/**
 * Compile a playable chimera genome from two families (by ID or resolved genome, including existing chimeras!).
 * opts: { slots?: { skeleton, stem, covering, organ, growth, roots }, blend?: 0..1, palette?: string|object, mode?: 'slots'|'graft' }
 */
export function splice(a, b, seed = 1, opts = {}) {
  const gA = typeof a === 'string' ? resolve({ family: a, seed }) : resolve(a)
  const gB = typeof b === 'string' ? resolve({ family: b, seed: seed + 17 }) : resolve(b)
  const rA = FAMILIES.has(gA.family) ? recipeOf(gA.family) : recipeFromGenome(gA)
  const rB = FAMILIES.has(gB.family) ? recipeOf(gB.family) : recipeFromGenome(gB)
  const rng = new Rng(`splice:${rA.id}:${rB.id}:${seed}`)
  const slots = normaliseSlotMask(opts.slots, rng.fork('mask'), rA.id === rB.id)
  const t = clamp(opts.blend ?? 0.5)
  const mode = opts.mode === 'graft' ? 'graft' : 'slots'

  // Pick each of the 6 slots from its chosen parent's normalised recipe.
  const parts = {}
  for (const slot of SLOTS) {
    const field = SLOT_FIELD[slot]
    const who = slots[slot] === 'b' ? rB : rA
    const parentGenome = slots[slot] === 'b' ? gB : gA
    const table = who.slots[slot]
    const isExplicit = who.explicitSlots?.[slot] ?? true
    // Only reuse parentGenome[field] when the parent explicitly authored that slot (never let an untouched registry default like 'bare'/'crown' override an inferred signature part).
    if (isExplicit && parentGenome[field] && table[parentGenome[field]]) {
      parts[field] = parentGenome[field]
    } else {
      // On inferred custom-build tables, bias toward boosted signature traits (>= 8) so fruit/fur/singularity identities reliably surface.
      let pickTable = table
      if (!isExplicit) {
        let maxW = 0
        for (const w of Object.values(table)) if (w > maxW) maxW = w
        if (maxW >= 8) {
          const sig = {}
          for (const [k, w] of Object.entries(table)) if (w >= maxW * 0.45) sig[k] = w
          if (Object.keys(sig).length) pickTable = sig
        }
      }
      parts[field] = rng.fork('slot:' + slot).weighted(pickTable)
    }
  }

  // Blend shared dials smoothly along `blend` (0 = all A, 1 = all B), plus signature material/armour/angular cues.
  const genes = {}
  for (const k of Object.keys(GENES)) {
    if (rare(k) && !(k in gA.genes) && !(k in gB.genes)) continue // a dial neither parent has stays out of the genome
    const aV = gA.genes[k] ?? GENES[k][2], bV = gB.genes[k] ?? GENES[k][2]
    const sigA = rA.dials[k] ?? 0, sigB = rB.dials[k] ?? 0
    const v = (sigA || sigB) ? Math.max(mix(aV, bV, t), mix(sigA, sigB, t)) : mix(aV, bV, t)
    genes[k] = (WHOLE.has(k) ? Math.round(v) : +clamp(v, GENES[k][0], GENES[k][1]).toFixed(3)) || 0
  }
  // Preserve family-specific custom numeric genes from both parents (e.g. stemLength, crop, ripeness, florets) so custom builds & Studio dials survive splicing.
  const customKeys = new Set([...Object.keys(gA.genes ?? {}), ...Object.keys(gB.genes ?? {})])
  for (const k of customKeys) {
    if (k in GENES) continue
    const hasA = typeof gA.genes?.[k] === 'number', hasB = typeof gB.genes?.[k] === 'number'
    if (!hasA && !hasB) continue
    const v = hasA && hasB ? mix(gA.genes[k], gB.genes[k], t) : hasA ? gA.genes[k] : gB.genes[k]
    genes[k] = +v.toFixed(3) || 0
  }

  // Preserve rootless vs rooted coherence: grounded roots never fly away, and rootless chimeras stay a single connected piece.
  const wantRootless = parts.roots === 'none' && ((genes.hover ?? 0) > 0.15 || (genes.roam ?? 0) > 0.15 || (genes.roll ?? 0) > 0.15 || (genes.spin ?? 0) > 0.15)
  if (!wantRootless) { genes.hover = 0; genes.roam = 0; genes.roll = 0; genes.spin = 0 }
  else {
    genes.roll = 0 // rolling is only for spherical cages; floating chimeras hover/roam/spin cleanly
    if (parts.form === 'clump' || parts.form === 'palmclump' || parts.form === 'helix') parts.form = 'vase'
  }

  const hA = clamp(gA.height, 0.35, 16), hB = clamp(gB.height, 0.35, 16)
  const height = +clamp(mix(hA, hB, t), 0.4, 14).toFixed(2)
  const skin = t < 0.5 ? gA.skin : gB.skin
  const palette = opts.palette ?? blendPalette(gA.palette, gB.palette, t)
  const hA0 = gA.hue ?? 0, hB0 = gB.hue ?? 0, dHue = ((hB0 - hA0 + 540) % 360) - 180
  const hue = Math.round(hA0 + dHue * t) || 0

  const partial = {
    family: 'chimera',
    seed,
    height,
    ...parts,
    skin,
    palette,
    hue,
    genes,
    hybrid: { a: rA.id, b: rB.id, slots, blend: +t.toFixed(3), ...(mode === 'graft' ? { mode: 'graft' } : {}) },
  }
  const out = resolve(partial)
  out.name = hybridName(out, rA.id, rB.id)
  return out
}

/** Clamp genes into safe operating envelopes for the chosen skeleton & stem so no pair ever explodes or disconnects. */
export function clampGenesFor(form, stem, raw, height) {
  const g = { ...raw }
  const denseForm = form === 'thicket' || form === 'fan' || form === 'tally' || form === 'cordspire' || form === 'weeper' || form === 'spire' || form === 'tiers'
  g.arms = Math.round(clamp(g.arms ?? 4, 1, form === 'tally' ? 4 : denseForm ? 5 : 8))
  g.tiers = Math.round(clamp(g.tiers ?? 2, 1, (form === 'fan' || form === 'thicket' || form === 'weeper') ? 1 : denseForm ? 2 : 3))
  g.spread = clamp(g.spread ?? 0.5, 0.15, 0.92)
  g.droop = clamp(g.droop ?? 0, -0.6, 0.7)
  g.wander = clamp(g.wander ?? 0.35, 0.05, 0.75)
  g.flare = clamp(g.flare ?? 0.5, 0.1, 1)
  g.lean = clamp(g.lean ?? 0.2, 0, 0.65)
  g.tipSize = clamp(g.tipSize ?? 1, 0.65, 1.35)
  g.tipCount = clamp(g.tipCount ?? 1, 0.25, 1)
  g.tendrils = Math.round(clamp(g.tendrils ?? 10, 0, 16))
  g.tendrilLength = clamp(g.tendrilLength ?? 1.2, 0.4, 2.0)
  g.curl = clamp(g.curl ?? 0.5, 0, 1.3)
  g.coverDensity = clamp(g.coverDensity ?? 0.9, 0.2, 1.15)
  g.coverLength = clamp(g.coverLength ?? 1, 0.4, 1.45)
  g.leaders = Math.round(clamp(g.leaders ?? 7, 3, 9))
  g.reach = clamp(g.reach ?? 1, 0.4, 1.5)
  g.rootCount = Math.round(clamp(g.rootCount ?? 6, 3, 8))
  g.rootReach = clamp(g.rootReach ?? 1, 0.4, 1.5)
  // Implicit stems need stout limbs and bounded hole sizes so thin twigs never fracture into floating shards.
  if (stem === 'lattice' || stem === 'flesh') {
    g.girth = clamp(g.girth ?? 0.068, 0.052, 0.11)
    g.holes = clamp(g.holes ?? 0.46, 0.2, 0.52)
    g.arms = Math.min(g.arms, 4)
    g.tiers = Math.min(g.tiers, 2)
  } else if (stem === 'scaled') {
    // Keep scaled limbs stout enough that overlapping plate rows never multiply into hundreds of thousands of micro-scales.
    g.girth = clamp(g.girth ?? 0.05, 0.036, 0.11)
  } else if (form === 'helix') {
    g.girth = clamp(g.girth ?? 0.02, 0.012, 0.028)
  } else {
    g.girth = clamp(g.girth ?? 0.045, 0.018, 0.11)
  }
  g.height = height
  return g
}

/** Ensure a skeleton is grounded (unless rootless), non-empty, and has valid tips for organs to attach to. */
export function sanitiseSkeleton(sk, height, stem, isRootless) {
  if (!sk?.limbs?.length) {
    const r = height * 0.04
    const nodes = [
      { p: [0, 0, 0], r, t: 0, flex: 0, phase: 0, len: 0, u: 0 },
      { p: [0, height * 0.5, 0], r: r * 0.7, t: 0.5, flex: 0.5, phase: 0, len: height * 0.5, u: 0.5 },
      { p: [0, height, 0], r: r * 0.4, t: 1, flex: 1, phase: 0, len: height, u: 1 },
    ]
    const limb = { nodes, depth: 0, dir: [0, 1, 0] }
    sk = { limbs: [limb], tips: [{ limb, node: nodes[2], p: nodes[2].p, dir: [0, 1, 0], r: nodes[2].r, depth: 0, flex: 1, phase: 0, t: 1 }], height, length: height }
  }
  // Keep every node safely above ground and thick enough for implicit stems, and keep tip refs synced.
  const minR = stem === 'lattice' || stem === 'flesh' ? height * 0.026 : stem === 'scaled' ? height * 0.016 : height * 0.0025
  for (const l of sk.limbs) {
    for (let i = 0; i < l.nodes.length; i++) {
      const n = l.nodes[i]
      if (n.r < minR) n.r = minR
      if (!isRootless) {
        const floorY = i === 0 ? 0 : Math.max(height * 0.01, n.r * 0.5)
        if (n.p[1] < (i === 0 ? -height * 0.005 : floorY)) n.p = [n.p[0], floorY, n.p[2]]
      }
    }
  }
  for (const t of sk.tips ?? []) {
    if (t.node) { t.p = t.node.p; t.r = t.node.r }
  }
  // If a form dropped all tips, synthesize tips at the deepest limb ends so organs always have a stem to sit on.
  if (!sk.tips?.length) {
    sk.tips = sk.limbs.slice(-Math.min(6, sk.limbs.length)).map(l => {
      const e = l.nodes[l.nodes.length - 1]
      return { limb: l, node: e, p: e.p, dir: l.dir ?? [0, 1, 0], r: e.r, depth: l.depth, flex: e.flex ?? 1, phase: e.phase ?? 0, t: e.t ?? 1 }
    })
  }
  return sk
}

/** Create a child context whose fork() preserves overridden fields (detail, g, family, headRes). */
export function deriveCtx(ctx, extra = {}) {
  const { freshOnce, ...rest } = extra
  const d = rest.detail ?? ctx.detail
  const sub = {
    ...ctx, ...rest, detail: d,
    fine: Math.max(0.32, Math.sqrt(d)),
    k: (n, min = 3) => Math.max(min, Math.round(n * Math.max(0.28, Math.sqrt(d)))),
    sides: n => Math.max(3, Math.round(n * Math.max(0.35, Math.sqrt(d)))),
    count: n => Math.max(1, Math.round(n * Math.max(0.04, d))),
  }
  if (freshOnce) {
    const memo = new Map(), baseRng = sub.rng
    sub.once = (key, make) => { if (!memo.has(key)) memo.set(key, make(baseRng.fork('once:' + key))); return memo.get(key) }
  }
  sub.fork = label => deriveCtx(sub, { rng: ctx.fork(label).rng })
  return sub
}

const snapMesh = m => m.snap()
const rewindMesh = (m, snap) => m.rewind(snap)

/** Shared safe 6-slot executor used by both chimeras and grammar plants (strict triangle budget + grounding). */
export function runSafeSlots(ctx, m, sk, { form, stem, cover, tip, growth, roots, organMap, headSizeOverride } = {}) {
  const H = ctx.height, detail = ctx.detail
  // Reserve headroom for post-build armour and matter passes so the finished plant always stays strictly under budget.
  const hasArmour = Math.max(ctx.g.thorns || 0, ctx.g.barbs || 0, ctx.g.plating || 0) >= 0.01
  const hasMatter = Math.max(ctx.g.frost || 0, ctx.g.molten || 0, ctx.g.crystal || 0, ctx.g.bubbly || 0, ctx.g.wet || 0) >= 0.01
  const postMul = 1
    + (hasArmour ? 0.16 * Math.min(1, detail) ** 1.6 : 0)
    + (hasMatter ? 0.15 * clamp((detail - 0.15) / 0.75) ** 1.3 : 0)
  const finalCap = detail >= 0.8 ? 114000 : detail >= 0.45 ? 72000 : 40000
  const maxTris = Math.floor(finalCap / postMul)
  const withDetail = (d, extra) => (d >= ctx.detail && !extra) ? ctx : deriveCtx(ctx, { detail: Math.min(detail, d), ...extra })

  // 1. Stem (capped to <= 52% of maxTris with transactional downscale/fallback)
  const safeStem = SAFE_SET.stem.has(stem) && STEMS[stem] ? stem : 'smooth'
  const limbsN = sk.limbs.length
  const stemCap = Math.floor(maxTris * 0.48)
  const drawStem = (kind, d, fresh = false) => {
    const stemG = kind === 'cords' ? { ...ctx.g, cords: Math.min(ctx.g.cords ?? 7, limbsN > 6 ? 5 : 8) } : ctx.g
    const sCtx = withDetail(d, { g: stemG, freshOnce: fresh }).fork('stem')
    if (kind === 'lattice') STEMS.lattice(sCtx, m, sk, { open: 0.85 })
    else STEMS[kind](sCtx, m, sk)
  }
  let stemDetail = detail
  if (safeStem === 'lattice' || safeStem === 'flesh') stemDetail = Math.min(detail, limbsN > 6 ? 0.36 : 0.72)
  else if (safeStem === 'scaled' || safeStem === 'plated' || safeStem === 'fluted') stemDetail = Math.min(detail, limbsN > 5 ? 0.26 : 0.55)
  else if (safeStem === 'cords' || safeStem === 'ribbed') stemDetail = Math.min(detail, limbsN > 8 ? 0.38 : 0.68)
  const stemSnap = snapMesh(m)
  drawStem(safeStem, stemDetail, false)
  if (m.triangles > stemCap) {
    rewindMesh(m, stemSnap)
    drawStem(safeStem, Math.min(stemDetail * 0.35, 0.2), true)
    if (m.triangles > Math.floor(maxTris * 0.52)) {
      rewindMesh(m, stemSnap)
      drawStem('smooth', Math.min(detail, 0.4), true)
    }
  }

  // 2. Roots (grounded plants only; skipped on rootless plants so roots never hang in mid-air)
  const isRootless = (ctx.g.hover ?? 0) > 0.05 || (ctx.g.roam ?? 0) > 0.05 || (ctx.g.roll ?? 0) > 0.05 || (ctx.g.spin ?? 0) > 0.05
  const grounded = !isRootless && sk.limbs[0]?.nodes?.[0]?.p?.[1] <= H * 0.15
  const safeRoots = SAFE_SET.roots.has(roots) && ROOTS[roots] ? roots : 'none'
  if (grounded && safeRoots !== 'none' && m.triangles < maxTris * 0.62) {
    // Stilts need a limb with height; fall back to sprawl on very short/horizontal trunks.
    const rk = safeRoots === 'stilts' && (sk.limbs[0].nodes.length < 3 || sk.limbs[0].nodes.at(-1).p[1] < H * 0.25) ? 'sprawl' : safeRoots
    const rootCap = Math.min(Math.floor(maxTris * 0.64), m.triangles + Math.floor(maxTris * 0.22))
    const rSnap = snapMesh(m)
    const runRoots = (kind, d, cnt) => {
      m.at().flex(0).glow()
      ROOTS[kind](withDetail(d, { g: { ...ctx.g, rootCount: cnt } }).fork('roots'), m, sk)
    }
    const rc0 = Math.min(ctx.g.rootCount ?? 6, rk === 'web' ? 5 : 7)
    runRoots(rk, Math.min(detail, 0.65), rc0)
    if (m.triangles > rootCap) {
      rewindMesh(m, rSnap)
      runRoots(rk, Math.min(detail, 0.22), Math.min(rc0, 4))
      if (m.triangles > rootCap) {
        rewindMesh(m, rSnap)
        runRoots('sprawl', Math.min(detail, 0.25), 4)
        if (m.triangles > Math.floor(maxTris * 0.68)) rewindMesh(m, rSnap)
      }
    }
    if (ctx.g.deep && m.triangles < maxTris * 0.62) {
      const dSnap = snapMesh(m)
      deepRoots(withDetail(Math.min(detail, 0.4)).fork('deep'), m.at().flex(0).glow(), sk)
      if (m.triangles > Math.floor(maxTris * 0.68)) rewindMesh(m, dSnap)
    }
  }

  // 3. Covering (fall back cleanly when a covering needs multi-limb/depth structure that the skeleton lacks)
  let safeCover = SAFE_SET.cover.has(cover) && COVERS[cover] ? cover : 'bare'
  const hasDepth = sk.limbs.some(l => l.depth > 0)
  if (safeCover === 'curtain' && !hasDepth) safeCover = 'tendrils'
  if (safeCover === 'buds' && !hasDepth) safeCover = 'baubles'
  if (safeCover === 'rungs' && sk.limbs.length < 2) safeCover = 'beads'
  if (safeCover !== 'bare' && m.triangles < maxTris * 0.68) {
    const coverCap = Math.min(Math.floor(maxTris * 0.72), m.triangles + Math.floor(maxTris * 0.26))
    const cSnap = snapMesh(m)
    const heavyCover = safeCover === 'scaleblades' || safeCover === 'curtain' || safeCover === 'whorls' || safeCover === 'frill'
    const cDetail0 = safeCover === 'scaleblades' ? Math.min(detail, limbsN > 5 ? 0.14 : 0.26)
      : safeCover === 'curtain' ? Math.min(detail, 0.24)
      : heavyCover || safeCover === 'rungs' ? Math.min(detail, limbsN > 6 ? 0.24 : 0.44)
      : Math.min(detail, limbsN > 10 ? 0.42 : 0.72)
    const dens0 = heavyCover ? Math.min(ctx.g.coverDensity ?? 0.85, 0.6) : (ctx.g.coverDensity ?? 0.9)
    const coverSk = (!isRootless && (safeCover === 'tendrils' || safeCover === 'beads'))
      ? (() => { const hi = sk.limbs.filter(l => l.nodes.some(n => n.p[1] >= H * 0.24)); return hi.length ? { ...sk, limbs: hi } : sk })()
      : sk
    const runCover = (d, dens, fresh) => {
      const coverG = { ...ctx.g, coverDensity: dens }
      if (!isRootless && safeCover === 'tendrils') {
        coverG.coverLength = Math.min(coverG.coverLength ?? 1, 0.85)
        if ((coverG.hang ?? -0.6) < -0.4) coverG.hang = -0.4
      }
      m.at().flex(0).glow()
      COVERS[safeCover](withDetail(d, { g: coverG, freshOnce: fresh }).fork('cover'), m, coverSk)
    }
    runCover(cDetail0, dens0, false)
    if (m.triangles > coverCap) {
      rewindMesh(m, cSnap)
      runCover(Math.min(cDetail0 * 0.35, 0.1), Math.min(dens0 * 0.45, 0.3), true)
      if (m.triangles > Math.floor(maxTris * 0.76)) rewindMesh(m, cSnap)
    }
  }

  // 4. Second growth (launch from the tallest upright trunk so arcs never plunge through the ground)
  const safeGrowth = SAFE_SET.growth.has(growth) && GROWTHS[growth] ? growth : 'none'
  const trunks = sk.limbs.filter(l => l.depth === 0)
  const bestTrunk = (trunks.length ? trunks : sk.limbs).reduce((a, b) => ((b.nodes.at(-1)?.p?.[1] ?? 0) > (a.nodes.at(-1)?.p?.[1] ?? 0) ? b : a), sk.limbs[0])
  const launchY = bestTrunk?.nodes?.at(-1)?.p?.[1] ?? 0
  if (safeGrowth !== 'none' && (isRootless || launchY >= H * 0.22) && m.triangles < maxTris * 0.76) {
    const gSk = bestTrunk === sk.limbs[0] ? sk : { ...sk, limbs: [bestTrunk, ...sk.limbs.filter(l => l !== bestTrunk)] }
    const safeReach = isRootless ? (ctx.g.reach ?? 1) : clamp(Math.min(ctx.g.reach ?? 1, launchY / (H * 0.5)), 0.3, 1.3)
    const safeSweep = isRootless ? (ctx.g.sweep ?? 0.6) : Math.min(ctx.g.sweep ?? 0.6, launchY < H * 0.5 ? 0.32 : 0.58)
    const gCap = Math.min(Math.floor(maxTris * 0.80), m.triangles + Math.floor(maxTris * 0.18))
    const gSnap = snapMesh(m)
    const lead0 = Math.min(ctx.g.leaders ?? 7, detail < 0.4 ? 5 : 7)
    const runGrowth = (d, leaders) => {
      m.at().flex(0).glow()
      GROWTHS[safeGrowth](withDetail(d, { g: { ...ctx.g, leaders, reach: safeReach, sweep: safeSweep } }).fork('growth'), m, gSk)
    }
    runGrowth(Math.min(detail, 0.55), lead0)
    if (m.triangles > gCap) {
      rewindMesh(m, gSnap)
      runGrowth(Math.min(detail, 0.2), Math.min(lead0, 4))
      if (m.triangles > Math.floor(maxTris * 0.82)) rewindMesh(m, gSnap)
    }
  }

  // 5. Heads / organs with normalised scale, ground clearance, and strict transactional triangle budget
  const defaultTip = SAFE_SET.tip.has(tip) && ORGANS[tip] ? tip : 'crown'
  if (defaultTip !== 'none' || organMap?.size) {
    const tips = [...sk.tips].sort((a, b) => (b.r ?? 0) - (a.r ?? 0) || b.p[1] - a.p[1])
    const baseTip = defaultTip === 'none' ? (organMap?.values().next().value ?? 'none') : defaultTip
    const capN = MAX_HEADS[baseTip] ?? 8
    const want = Math.max(1, Math.min(capN, Math.round(tips.length * (ctx.g.tipCount ?? 1))))
    const scaleBase = headSizeOverride ?? ORGAN_SCALE[baseTip] ?? 0.14
    const R0 = H * scaleBase * (ctx.g.tipSize ?? 1) / Math.max(1, Math.sqrt(want) * 0.45)
    const r = ctx.fork('heads').rng
    const kept = []
    for (const t of tips) {
      if (kept.length >= want) break
      if (!kept.some(q => dist(q.p, t.p) < R0 * 0.85)) kept.push(t)
    }
    if (!kept.length && tips.length) kept.push(tips[0])

    kept.forEach((t, i) => {
      const avail = maxTris - m.triangles
      if (i > 0 && avail < 600) return
      const kind = organMap?.get(t) ?? t.organ ?? defaultTip
      const organName = SAFE_SET.tip.has(kind) && ORGANS[kind] ? kind : 'crown'
      if (organName === 'none') return
      const sc = (t.scale ?? 1) * (ORGAN_SCALE[organName] ?? 0.14) / Math.max(0.05, scaleBase)
      let R = R0 * sc * r.range(0.82, 1.12)
      let dir = t.dir ?? [0, 1, 0]
      // Prevent large or hanging organs (e.g. maskflower ribbons, sacs, pitchers, lanterns, trumpets) from sinking below ground.
      if (!isRootless && i > 0 && t.p[1] < H * 0.08) return
      const clearance = Math.max(H * 0.04, t.p[1])
      if (!isRootless) {
        if (organName === 'maskflower') {
          if (dir[1] < 0.15) dir = norm(steer(dir, [0, 1, 0], 0.6))
          R = Math.min(R, clearance * 0.25)
        } else if (organName === 'sac') {
          R = Math.min(R, clearance * 0.34)
        } else if (organName === 'pitcher') {
          if (dir[1] < 0.15) dir = norm(steer(dir, [0, 1, 0], 0.65))
          R = Math.min(R, H * 0.08, clearance * 0.4)
        } else if (organName === 'lantern') {
          if (dir[1] < 0.15) dir = norm(steer(dir, [0, 1, 0], 0.65))
          R = Math.min(R, clearance * 0.44)
        } else if (organName === 'trumpet') {
          if (dir[1] < 0.2) dir = norm(steer(dir, [0, 1, 0], 0.65))
          R = Math.min(R, clearance * 0.35)
        } else if (organName === 'plume') {
          dir = norm(steer(dir, [0, 1, 0], 0.6))
          R = Math.min(R, H * 0.34, clearance * 0.55)
        } else if (organName === 'parasol') {
          dir = norm(steer(dir, [0, 1, 0], 0.6))
          R = Math.min(R, H * 0.34, clearance * 0.65)
        } else if (organName === 'crown') {
          if (dir[1] < 0.15) dir = norm(steer(dir, [0, 1, 0], 0.55))
          R = Math.min(R, clearance * 0.5)
        } else if (organName === 'shard') {
          if (dir[1] < 0.2) dir = norm(steer(dir, [0, 1, 0], 0.6))
          R = Math.min(R, clearance * 0.44)
        } else {
          if (dir[1] < 0) dir = norm(steer(dir, [0, 1, 0], 0.45))
          R = Math.min(R, clearance * 0.55)
        }
      }
      R = clamp(R, H * 0.015, H * 0.36)

      const rem = Math.max(1, kept.length - i)
      const headCap = i === 0 ? maxTris : Math.min(maxTris, m.triangles + Math.max(Math.floor(avail / rem * 1.8), 4000))
      const capDetail = organName === 'parasol' ? 0.22
        : organName === 'sporeglobe' ? (kept.length > 2 ? 0.24 : 0.42)
        : organName === 'plume' ? (kept.length > 1 ? 0.34 : 0.52)
        : organName === 'crownfire' ? (kept.length > 2 ? 0.32 : 0.5)
        : 1
      const hDetail0 = m.triangles > maxTris * 0.65 ? Math.min(detail, 0.28, capDetail)
        : HEAVY_ORGANS.has(organName) && kept.length > 2 ? Math.min(detail, 0.48, capDetail) : Math.min(detail, capDetail)
      const headRes0 = kept.length > 3 ? 0.55 : kept.length > 1 ? 0.72 : 0.9
      const headGenes = low => ({
        ...ctx.g,
        florets: low ? 0 : Math.min(ctx.g.florets ?? 0.3, 0.25),
        bracts: low ? 0 : Math.min(ctx.g.bracts ?? 0.35, 0.35),
        tendrils: low ? 4 : Math.min(ctx.g.tendrils ?? 10, kept.length > 3 ? 8 : 12),
        coverDensity: low ? 0.25 : Math.min(ctx.g.coverDensity ?? 0.85, 0.7),
      })
      const headFam = organName === 'plume' ? { ...ctx.family, headSize: 0.42 } : ctx.family
      const drawHead = (d, res, low, fresh) => {
        const hCtx = withDetail(d, { g: headGenes(low), family: headFam, headRes: res, freshOnce: fresh }).fork('head' + i)
        m.at().bind(t.flex ?? 1, t.phase ?? 0).flex(0).glow()
        ORGANS[organName](hCtx, m, frame(t.p, dir), R, t)
      }
      const hSnap = snapMesh(m)
      drawHead(hDetail0, headRes0, false, false)
      if (m.triangles > headCap) {
        rewindMesh(m, hSnap)
        drawHead(Math.min(hDetail0 * 0.35, 0.12), 0.45, true, true)
        if (m.triangles > maxTris) {
          rewindMesh(m, hSnap)
          if (i === 0) {
            drawHead(0.05, 0.35, true, true)
            if (m.triangles > maxTris) {
              rewindMesh(m, hSnap)
              m.at().bind(t.flex ?? 1, t.phase ?? 0).flex(0).glow()
              ORGANS.beadknot(withDetail(0.25).fork('head0'), m, frame(t.p, dir), Math.min(R, H * 0.12), t)
            }
          }
        }
      }
    })
  }
  m.at().flex(0).glow()
}

/** Extract well-spaced surface/tip sockets from any custom-built host mesh for true cross-family grafting. */
export function extractSockets(m, H, isRootless, maxSockets = 6) {
  const P = m.posA, N = m.norA, R = m.rootA, B = m.bindA, S = m.skinA
  const used = new Uint8Array(m.n)
  for (let i = 0; i < m.solid.length; i++) used[m.solid[i]] = 1
  if (!m.solid.length) for (let i = 0; i < m.veil.length; i++) used[m.veil[i]] = 1
  const cands = [], step = Math.max(1, Math.floor(m.n / 4000))
  const minY = isRootless ? -1e9 : H * 0.28
  for (let i = 0; i < m.n; i += step) {
    if (!used[i]) continue
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]
    if (y < minY) continue
    const nx = N[i * 3], ny = N[i * 3 + 1], nz = N[i * 3 + 2]
    const nLen = Math.hypot(nx, ny, nz)
    if (nLen < 1e-4) continue
    const score = (y / Math.max(0.1, H)) * 0.65 + Math.hypot(x, z) / Math.max(0.1, H) * 0.35 + Math.max(0, ny / nLen) * 0.25
    cands.push({ i, p: [x, y, z], dir: [nx / nLen, ny / nLen, nz / nLen], flex: B[i * 4], phase: B[i * 4 + 1], score })
  }
  cands.sort((a, b) => b.score - a.score)
  const kept = [], minDist = Math.max(0.12, H * 0.24)
  for (const c of cands) {
    if (kept.length >= maxSockets) break
    if (!kept.some(q => dist(q.p, c.p) < minDist)) kept.push(c)
  }
  return kept
}

/** Bind newly grafted organ vertices directly to their host vertex's motion attributes so zero tearing occurs. */
function bindGraftToHost(m, hostIdx, from) {
  const R = m.rootA, B = m.bindA, S = m.skinA
  for (let i = from; i < m.n; i++) {
    for (let k = 0; k < 7; k++) R[i * 7 + k] = R[hostIdx * 7 + k]
    for (let k = 0; k < 4; k++) B[i * 4 + k] = B[hostIdx * 4 + k]
    S[i * 4 + 3] = S[hostIdx * 4 + 3]
  }
}

/** Build a chimera (or named species) mesh inside grow(). */
export function buildChimera(ctx, m) {
  const g = ctx.genome, hyb = g.hybrid
  // If every single slot is assigned to one parent with its own custom build (and no name formula), honour that custom build.
  if (hyb && !g.formula && hyb.slots) {
    const vals = SLOTS.map(s => hyb.slots[s])
    const allA = vals.every(v => v === 'a'), allB = vals.every(v => v === 'b')
    if (allA || allB) {
      const pid = allA ? hyb.a : hyb.b, fam = FAMILIES.get(pid), rec = recipeOf(pid)
      const matchesParent = SLOTS.every(s => rec.slots[s]?.[g[SLOT_FIELD[s]]])
      if (fam?.build && matchesParent) {
        const G = genesOf(fam), safeG = { ...ctx.g }
        for (const [k, def] of Object.entries(G)) safeG[k] = k in safeG ? clamp(safeG[k], def.min, def.max) : def.default
        const pCtx = deriveCtx(ctx, { family: fam, water: !!fam.water, g: safeG, lenses: [] })
        fam.build(pCtx, m)
        ctx.water = !!fam.water
        if (pCtx.body) ctx.body = pCtx.body
        if (pCtx.lenses?.length) ctx.lenses.push(...pCtx.lenses)
        if (pCtx._epibiontDone) ctx._epibiontDone = true
        if (pCtx._nestDone) ctx._nestDone = true
        if (pCtx.fruited) ctx.fruited = true
        ctx.hybridReport = { requestedMode: hyb.mode ?? 'slots', actualMode: 'parent', hostId: pid, donorId: pid, graftCount: 0, fallbackReason: null }
        m.at().flex(0).glow()
        return
      }
    }

    // True Socket-Graft Mode: grow the skeleton-owner's real custom body, extract real sockets, and graft the other parent's signature organs (and donor covering when selected) onto it!
    if (hyb.mode === 'graft') {
      const hostId = hyb.slots.skeleton === 'b' ? hyb.b : hyb.a
      const graftId = hostId === hyb.a ? hyb.b : hyb.a
      const hostFam = FAMILIES.get(hostId), graftRec = FAMILIES.has(graftId) ? recipeOf(graftId) : null
      let fallbackReason = !hostFam?.build ? 'host-no-custom-build' : !graftRec ? 'donor-unknown' : null
      if (hostFam?.build && graftRec) {
        const isRootless = (ctx.g.hover ?? 0) > 0.05 || (ctx.g.roam ?? 0) > 0.05 || (ctx.g.roll ?? 0) > 0.05 || (ctx.g.spin ?? 0) > 0.05
        // A bred plant (src/engines/lineage.js) must keep its parent's body whatever it costs: it gets more room, and coarser bodies are tried before giving up.
        const bred = !!hyb.bred, finalCap = bred ? (ctx.detail >= 0.8 ? 170000 : ctx.detail >= 0.45 ? 110000 : ctx.detail >= 0.3 ? 80000 : 44000) : ctx.detail >= 0.8 ? 114000 : ctx.detail >= 0.45 ? 72000 : 40000
        const snap = snapMesh(m), lensLen = ctx.lenses.length
        try {
          const G = genesOf(hostFam), safeG = { ...ctx.g }
          for (const [k, def] of Object.entries(G)) safeG[k] = k in safeG ? clamp(safeG[k], def.min, def.max) : def.default
          const buildHost = (d, fresh = false) => {
            const c = deriveCtx(ctx, { family: hostFam, water: !!hostFam.water, g: safeG, detail: d, lenses: [], freshOnce: fresh })
            hostFam.build(c, m)
            return c
          }
          let hCtx = buildHost(Math.min(ctx.detail, 0.55), false)
          if (m.triangles > finalCap * 0.72) {
            rewindMesh(m, snap)
            hCtx = buildHost(Math.min(ctx.detail, 0.28), true)
            if (bred) for (const d of [0.16, 0.08]) if (m.triangles > finalCap * 0.74 && d < ctx.detail) { rewindMesh(m, snap); hCtx = buildHost(d, true) }
          }
          if (m.triangles <= 20) fallbackReason = 'host-empty'
          else if (m.triangles > finalCap * 0.76) fallbackReason = 'host-over-budget'
          else {
            // Prefer donor's chosen/signature organ; if organ slot was assigned to host, still surface donor's top signature organ so the graft is visibly hybrid.
            const donorTopOrgan = Object.entries(graftRec.slots.organ).sort((a, b) => b[1] - a[1]).find(([k]) => k !== 'none' && SAFE_SET.tip.has(k) && ORGANS[k])?.[0] ?? 'crown'
            const organName = hyb.slots.organ !== hyb.slots.skeleton && SAFE_SET.tip.has(g.tip) && ORGANS[g.tip] && g.tip !== 'none'
              ? g.tip
              : donorTopOrgan
            const want = Math.min(MAX_HEADS[organName] ?? 5, 5)
            const sockets = extractSockets(m, ctx.height, isRootless, want)
            if (!sockets.length) fallbackReason = 'no-sockets'
            else {
              let graftCount = 0, graftedCover = null
              const lent = bred && hyb.coat ? { pal: paint(hyb.coat, 0) } : {} // what the other parent gives wears that parent's colours
              const R = clamp(ctx.height * (ORGAN_SCALE[organName] ?? 0.13) * (ctx.g.tipSize ?? 1) * 0.85, ctx.height * 0.04, ctx.height * 0.24)
              const graftRole = organName.startsWith('fruit_') ? ROLE.FRUIT : ROLE.FLOWER
              for (let i = 0; i < sockets.length; i++) {
                if (m.triangles > finalCap * 0.92) break
                const s = sockets[i], from = m.n, gSnap = snapMesh(m)
                const dir = norm(steer(s.dir, [0, 1, 0], 0.4))
                const oCtx = deriveCtx(ctx, { detail: Math.min(ctx.detail, 0.35), headRes: 0.65, lenses: [], ...lent }).fork('graft' + i)
                m.at().bind(s.flex, s.phase).flex(0).glow()
                ORGANS[organName](oCtx, m, frame(s.p, dir), R, { p: s.p, dir, r: R * 0.25, flex: s.flex, phase: s.phase, t: 0.9, depth: 1 })
                if (m.triangles > finalCap || m.n <= from) { rewindMesh(m, gSnap); if (m.triangles > finalCap) break; continue }
                bindGraftToHost(m, s.i, from)
                m.markRole(from, graftRole)
                if (oCtx.lenses?.length) hCtx.lenses.push(...oCtx.lenses)
                graftCount++
              }
              // When the covering slot belongs to the donor (e.g. fur, bubbles, spines, frills), apply a compact donor covering pass onto host limbs if recorded.
              const donorCover = hyb.slots.covering !== hyb.slots.skeleton && SAFE_SET.cover.has(g.cover) && g.cover !== 'bare' && COVERS[g.cover] ? g.cover : null
              if (donorCover && m._limbs.length > 0 && m.triangles < finalCap * 0.78) {
                const cSnap = snapMesh(m)
                try {
                  const hostSk = { limbs: m._limbs.slice(0, Math.min(8, m._limbs.length)), tips: [], height: ctx.height }
                  const cCtx = deriveCtx(ctx, { detail: Math.min(ctx.detail, 0.22), g: { ...ctx.g, coverDensity: Math.min(ctx.g.coverDensity ?? 0.65, 0.5) }, lenses: [], ...lent }).fork('graftCover')
                  m.at().flex(0).glow()
                  COVERS[donorCover](cCtx, m, hostSk)
                  if (m.triangles <= finalCap * 0.95 && m.n > cSnap.n) { graftedCover = donorCover; graftCount++ }
                  else rewindMesh(m, cSnap)
                } catch { rewindMesh(m, cSnap) }
              }
              if (graftCount > 0) {
                ctx.water = !!hostFam.water
                if (hCtx.body) ctx.body = hCtx.body
                if (hCtx.lenses?.length) ctx.lenses.push(...hCtx.lenses)
                if (hCtx._epibiontDone) ctx._epibiontDone = true
                if (hCtx._nestDone) ctx._nestDone = true
                if (hCtx.fruited) ctx.fruited = true
                ctx.hybridReport = { requestedMode: 'graft', actualMode: 'graft', hostId, donorId: graftId, organ: organName, cover: graftedCover, graftCount, fallbackReason: null }
                m.at().flex(0).glow()
                return
              }
              fallbackReason = 'graft-over-budget'
            }
          }
        } catch (err) {
          fallbackReason = `error:${err?.message ?? 'unknown'}`
        }
        rewindMesh(m, snap)
        ctx.lenses.length = lensLen
      }
      ctx.hybridReport = { requestedMode: 'graft', actualMode: 'slots', hostId, donorId: graftId, organ: g.tip, cover: g.cover, graftCount: 0, fallbackReason: fallbackReason ?? 'fallback' }
    }
  }

  let form = SAFE_SET.form.has(g.form) && FORMS[g.form] ? g.form : 'vase'
  const stem = SAFE_SET.stem.has(g.stem) && STEMS[g.stem] ? g.stem : 'smooth'
  const isRootless = (ctx.g.hover ?? 0) > 0.05 || (ctx.g.roam ?? 0) > 0.05 || (ctx.g.roll ?? 0) > 0.05 || (ctx.g.spin ?? 0) > 0.05
  if (isRootless && (form === 'clump' || form === 'palmclump' || form === 'helix')) form = 'vase'
  if (hyb) {
    const fA = FAMILIES.get(hyb.a), fB = FAMILIES.get(hyb.b)
    ctx.water = !!(hyb.slots?.skeleton === 'b' ? fB?.water : fA?.water)
    if (!ctx.hybridReport) ctx.hybridReport = { requestedMode: hyb.mode ?? 'slots', actualMode: 'slots', a: hyb.a, b: hyb.b, organ: g.tip, cover: g.cover, graftCount: 0, fallbackReason: null }
  }
  const normG = clampGenesFor(form, stem, ctx.g, ctx.height)
  const sk = sanitiseSkeleton(FORMS[form](ctx.fork('form').rng, normG), ctx.height, stem, isRootless)
  const normCtx = deriveCtx(ctx, { g: normG })
  runSafeSlots(normCtx, m, sk, { form, stem, cover: g.cover, tip: g.tip, growth: g.growth, roots: g.roots })
}
