// 40 distinct alien flower families compiled from declarative floral formulas via src/flora/bloom.js!
import { defineFamily } from './registry.js'
import { makeBloomBuilder } from '../flora/bloom.js'

const ATLAS = [
  ['fltulip', 'Glasscups', 'tulip', 'tulips', { inflorescence: 'solitary', stems: 3, petals: 6, cup: 0.92, curl: -0.25, petalWidth: 0.72, headR: 0.2, glass: true, foliage: 'sword' }, ['Coral noon', 'Mango shade', 'Salt rose', 'Ultraviolet']],
  ['fliris', 'Flagcrests', 'iris', 'irises', { inflorescence: 'solitary', stems: 2, petals: 6, whorls: 2, symmetry: 'orchid', cup: 0.4, curl: 0.55, ruffle: 0.6, headR: 0.24, foliage: 'sword' }, ['Cobalt fire', 'Ultraviolet', 'Night orchid', 'Glacier vein']],
  ['flpeony', 'Silkbowls', 'peony', 'roses', { inflorescence: 'solitary', stems: 2, petals: 9, whorls: 3, cup: 0.75, ruffle: 0.75, petalWidth: 0.78, headR: 0.26, foliage: 'rosette' }, ['Salt rose', 'Coral noon', 'Blood moon', 'Night orchid']],
  ['fldahlia', 'Quillstars', 'dahlia', 'daisies', { inflorescence: 'capitulum', stems: 2, petals: 14, whorls: 3, cup: 0.25, curl: -0.15, pointed: true, petalWidth: 0.36, disc: 0.28, headR: 0.27 }, ['Blood moon', 'Ember reef', 'Mango shade', 'Ultraviolet']],
  ['flchrysanthemum', 'Burstdiscs', 'chrysanthemum', 'daisies', { inflorescence: 'capitulum', stems: 3, petals: 16, whorls: 3, cup: 0.35, curl: -0.35, pointed: true, petalWidth: 0.25, disc: 0.24, headR: 0.24 }, ['Sulphur vent', 'Mango shade', 'Salt rose', 'Coral noon']],
  ['flcamellia', 'Waxwhorls', 'camellia', 'camellias-gardenias', { inflorescence: 'panicle', stems: 5, petals: 8, whorls: 3, cup: 0.55, curl: 0.1, petalWidth: 0.68, headR: 0.14 }, ['Salt rose', 'Blood moon', 'Coral noon', 'Glacier vein']],
  ['flmagnolia', 'Chaliceblooms', 'magnolia', 'tulips', { inflorescence: 'panicle', stems: 5, petals: 9, whorls: 2, cup: 0.72, curl: -0.1, petalWidth: 0.62, headR: 0.18, glass: true }, ['Salt rose', 'Glacier vein', 'Coral noon', 'Night orchid']],
  ['flhibiscus', 'Lanternmallows', 'hibiscus', 'hibiscus-mallows', { inflorescence: 'panicle', stems: 5, petals: 5, cup: 0.3, curl: 0.35, ruffle: 0.45, petalWidth: 0.85, stamenLen: 1.35, stamens: 7, headR: 0.19 }, ['Blood moon', 'Ember reef', 'Mango shade', 'Coral noon']],
  ['flmarigold', 'Emberpuffs', 'marigold', 'daisies', { inflorescence: 'capitulum', stems: 3, petals: 12, whorls: 3, cup: 0.5, ruffle: 0.85, petalWidth: 0.45, disc: 0.3, headR: 0.22, foliage: 'fern' }, ['Mango shade', 'Ember reef', 'Sulphur vent', 'Hot spring']],
  ['flzinnia', 'Neonwheels', 'zinnia', 'daisies', { inflorescence: 'capitulum', stems: 3, petals: 12, whorls: 2, cup: 0.15, curl: 0.18, petalWidth: 0.48, disc: 0.32, headR: 0.24 }, ['Coral noon', 'Ember reef', 'Ultraviolet', 'Mango shade']],
  ['flcosmos', 'Starbowls', 'cosmos', 'daisies', { inflorescence: 'panicle', stems: 6, petals: 8, cup: 0.22, curl: 0.12, petalWidth: 0.55, disc: 0.28, headR: 0.16, foliage: 'fern' }, ['Salt rose', 'Ultraviolet', 'Coral noon', 'Sea glass']],
  ['flanemone', 'Windeyes', 'windflower anemone', 'poppies', { inflorescence: 'solitary', stems: 3, petals: 7, cup: 0.45, petalWidth: 0.68, disc: 0.38, stamens: 10, stLen: 0.45, headR: 0.22 }, ['Cobalt fire', 'Blood moon', 'Salt rose', 'Night orchid']],
  ['flranunculus', 'Paperroses', 'ranunculus', 'roses', { inflorescence: 'solitary', stems: 3, petals: 10, whorls: 4, cup: 0.85, curl: -0.25, petalWidth: 0.65, headR: 0.21 }, ['Mango shade', 'Coral noon', 'Salt rose', 'Sulphur vent']],
  ['flfreesia', 'Archbells', 'freesia', 'irises', { inflorescence: 'raceme', stems: 3, florets: 6, petals: 6, tube: 0.65, cup: 0.65, headR: 0.1, foliage: 'sword' }, ['Sulphur vent', 'Salt rose', 'Ultraviolet', 'Coral noon']],
  ['flgladiolus', 'Swordspikes', 'gladiolus', 'irises', { inflorescence: 'spike', stems: 2, florets: 9, petals: 6, symmetry: 'bilateral', ruffle: 0.55, headR: 0.13, foliage: 'sword' }, ['Blood moon', 'Coral noon', 'Mango shade', 'Ultraviolet']],
  ['fllupine', 'Spirepeas', 'lupine', 'peas', { inflorescence: 'spike', stems: 3, florets: 11, petals: 5, symmetry: 'bilateral', cup: 0.65, headR: 0.09, foliage: 'rosette' }, ['Ultraviolet', 'Cobalt fire', 'Night orchid', 'Salt rose']],
  ['fldelphinium', 'Spurcolumns', 'delphinium', 'spikes', { inflorescence: 'spike', stems: 2, florets: 10, petals: 5, spurs: 0.9, cup: 0.3, headR: 0.12 }, ['Cobalt fire', 'Deep lagoon', 'Ultraviolet', 'Glacier vein']],
  ['flhyacinth', 'Crystaltowers', 'hyacinth', 'spikes', { inflorescence: 'spike', stems: 2, florets: 12, petals: 6, tube: 0.4, curl: 0.6, headR: 0.095, foliage: 'sword', glass: true }, ['Ultraviolet', 'Cobalt fire', 'Salt rose', 'Glacier vein']],
  ['flbluebell', 'Nodchimes', 'bluebell', 'bell-flowers', { inflorescence: 'bellcluster', stems: 3, florets: 7, petals: 6, tube: 0.85, cup: 0.85, curl: 0.45, headR: 0.095, glass: true, foliage: 'sword' }, ['Cobalt fire', 'Deep lagoon', 'Glacier vein', 'Ultraviolet']],
  ['flsnowdrop', 'Frostdrops', 'snowdrop', 'daffodils-snowdrops', { inflorescence: 'bellcluster', stems: 3, florets: 4, petals: 6, cup: 0.92, corona: 0.55, headR: 0.11, glass: true, foliage: 'sword' }, ['Glacier vein', 'Sea glass', 'Salt rose', 'Cobalt fire']],
  ['flamaryllis', 'Starhorns', 'amaryllis', 'lilies', { inflorescence: 'umbel', stems: 1, florets: 4, petals: 6, tube: 0.45, cup: 0.4, pointed: true, stamenLen: 1.2, headR: 0.22, foliage: 'sword' }, ['Blood moon', 'Ember reef', 'Coral noon', 'Salt rose']],
  ['flstargazer', 'Specklelilies', 'stargazer lily', 'lilies', { inflorescence: 'panicle', stems: 4, petals: 6, cup: 0.22, curl: 0.55, pointed: true, stamenLen: 1.15, headR: 0.2 }, ['Salt rose', 'Night orchid', 'Blood moon', 'Coral noon']],
  ['fltigerlily', 'Turbanflames', 'tiger lily', 'lilies', { inflorescence: 'bellcluster', stems: 2, florets: 5, petals: 6, cup: 0.15, curl: 0.95, pointed: true, stamenLen: 1.35, headR: 0.15 }, ['Ember reef', 'Mango shade', 'Hot spring', 'Blood moon']],
  ['flfritillary', 'Checkbells', 'fritillary', 'bell-flowers', { inflorescence: 'bellcluster', stems: 2, florets: 4, petals: 6, tube: 0.55, cup: 0.92, headR: 0.14, glass: true }, ['Bruised plum', 'Night orchid', 'Royal rot', 'Blood moon']],
  ['flprotea', 'Kingchalices', 'king protea', 'proteas-bromeliads', { inflorescence: 'capitulum', stems: 2, petals: 12, whorls: 2, cup: 0.82, pointed: true, disc: 0.58, stamens: 12, headR: 0.28 }, ['Coral noon', 'Salt rose', 'Ember reef', 'Blood moon']],
  ['flbanksia', 'Bottletorches', 'banksia', 'proteas-bromeliads', { inflorescence: 'spike', stems: 2, florets: 14, petals: 4, pointed: true, stamenLen: 1.25, headR: 0.085 }, ['Mango shade', 'Sulphur vent', 'Ember reef', 'Copper dusk']],
  ['flheliconia', 'Clawpendants', 'heliconia lobster-claw', 'proteas-bromeliads', { inflorescence: 'raceme', stems: 2, florets: 7, petals: 3, symmetry: 'bilateral', pointed: true, cup: 0.7, headR: 0.14, foliage: 'sword' }, ['Blood moon', 'Ember reef', 'Mango shade', 'Toxic lime']],
  ['flginger', 'Torchcones', 'torch ginger', 'gingers-turmeric', { inflorescence: 'capitulum', stems: 2, petals: 14, whorls: 3, cup: 0.72, pointed: true, disc: 0.45, headR: 0.24, foliage: 'sword' }, ['Blood moon', 'Coral noon', 'Ember reef', 'Salt rose']],
  ['flplumeria', 'Pinwheellamps', 'plumeria frangipani', 'lilies', { inflorescence: 'umbel', stems: 2, florets: 6, petals: 5, cup: 0.25, curl: 0.15, petalWidth: 0.65, headR: 0.14 }, ['Sulphur vent', 'Coral noon', 'Salt rose', 'Hot spring']],
  ['flbougainvillea', 'Paperbracts', 'bougainvillea', 'flowering-shrubs', { inflorescence: 'panicle', stems: 7, petals: 3, cup: 0.42, ruffle: 0.4, petalWidth: 0.82, headR: 0.14, glass: true }, ['Ultraviolet', 'Salt rose', 'Blood moon', 'Night orchid']],
  ['flmorningglory', 'Dawnfunnels', 'morning glory', 'trumpets', { inflorescence: 'panicle', stems: 5, petals: 5, tube: 0.9, cup: 0.35, headR: 0.17, glass: true, foliage: 'heart' }, ['Cobalt fire', 'Ultraviolet', 'Night orchid', 'Sea glass']],
  ['flmoonflower', 'Lunarfunnels', 'moonflower', 'trumpets', { inflorescence: 'solitary', stems: 3, petals: 5, tube: 0.95, cup: 0.25, headR: 0.23, glass: true, foliage: 'heart' }, ['Glacier vein', 'Sea glass', 'Void bloom', 'Salt rose']],
  ['fldatura', 'Angelhorns', 'datura angel-trumpet', 'trumpets', { inflorescence: 'bellcluster', stems: 2, florets: 4, petals: 5, tube: 0.98, cup: 0.55, curl: 0.45, headR: 0.2, glass: true }, ['Glacier vein', 'Sulphur vent', 'Salt rose', 'Night orchid']],
  ['fljasmine', 'Nightstars', 'jasmine', 'lilies', { inflorescence: 'panicle', stems: 7, petals: 5, tube: 0.55, cup: 0.15, pointed: true, headR: 0.12, glass: true }, ['Glacier vein', 'Sea glass', 'Sulphur vent', 'Salt rose']],
  ['flgardenia', 'Ivoryspirals', 'gardenia', 'camellias-gardenias', { inflorescence: 'rosette', florets: 5, petals: 7, whorls: 3, cup: 0.55, curl: 0.25, petalWidth: 0.65, headR: 0.17 }, ['Glacier vein', 'Sea glass', 'Salt rose', 'Sulphur vent']],
  ['flviolet', 'Velvetspurs', 'violet', 'violets-pansies', { inflorescence: 'rosette', florets: 7, petals: 5, symmetry: 'bilateral', spurs: 0.75, petalWidth: 0.68, headR: 0.13, foliage: 'heart' }, ['Ultraviolet', 'Night orchid', 'Cobalt fire', 'Bruised plum']],
  ['flpansy', 'Maskfaces', 'pansy', 'violets-pansies', { inflorescence: 'rosette', florets: 6, petals: 5, symmetry: 'orchid', ruffle: 0.5, petalWidth: 0.85, headR: 0.16, foliage: 'heart' }, ['Ultraviolet', 'Mango shade', 'Night orchid', 'Cobalt fire']],
  ['flsweetpea', 'Wingvines', 'sweet pea', 'peas', { inflorescence: 'raceme', stems: 3, florets: 6, petals: 5, symmetry: 'orchid', ruffle: 0.6, headR: 0.12 }, ['Salt rose', 'Ultraviolet', 'Coral noon', 'Sea glass']],
  ['flforgetmenot', 'Skyclusters', 'forget-me-not', 'umbels', { inflorescence: 'umbel', stems: 3, florets: 10, petals: 5, cup: 0.15, corona: 0.35, headR: 0.085 }, ['Cobalt fire', 'Sea glass', 'Glacier vein', 'Deep lagoon']],
  ['flbleedpoppy', 'Silkchalices', 'oriental poppy', 'poppies', { inflorescence: 'solitary', stems: 3, petals: 4, cup: 0.68, ruffle: 0.85, petalWidth: 0.92, disc: 0.35, stamens: 12, headR: 0.24 }, ['Blood moon', 'Ember reef', 'Coral noon', 'Mango shade']],
]

export const BLOOM_ATLAS_TAGS = {}

for (const [id, name, echo, tag, spec, palettes] of ATLAS) {
  BLOOM_ATLAS_TAGS[id] = [tag]
  defineFamily({
    id, name, habitat: 'bloom', echo,
    about: `Alien botanical twin of ${echo}, compiled from a floral formula (${spec.inflorescence}, ${spec.petals}-merous${spec.symmetry && spec.symmetry !== 'radial' ? `, ${spec.symmetry}` : ''}) with bioluminescent pollen anthers and glowing petal veins.`,
    height: [0.45, 1.85], skins: { plain: 4, mottled: 1 }, palettes, roots: { web: 3 },
    nouns: [echo.split(' ')[0], 'bloom', 'petal', 'corolla', 'anther', 'cup'],
    genes: {
      stemLength: [0.5, 1.9], tipSize: [0.7, 1.4],
      spark: [0.35, 0.9], run: [0.25, 0.75], ring: [0.2, 0.7], breath: [0.1, 0.4], wave: [0.2, 0.65], shy: [0.15, 0.75],
    },
    build: makeBloomBuilder(spec),
  })
}
