// 40 distinct alien flower families compiled from declarative floral formulas via src/flora/bloom.js!
import { defineFamily } from './registry.js'
import { makeBloomBuilder } from '../flora/bloom.js'

const ATLAS = [
  ['fltulip', 'Glasscups', 'tulip', 'tulips', { archetype: 'layered', mode: 'tulip', inflorescence: 'solitary', petals: 6, whorls: 2, cup: 0.92, petalWidth: 0.82, headR: 0.25, foliage: 'sword', base: 'corm' }, ['Coral noon', 'Mango shade', 'Salt rose', 'Ultraviolet']],
  ['fliris', 'Flagcrests', 'iris', 'irises', { archetype: 'zygo', zygo: 'iris', inflorescence: 'solitary', petals: 6, symmetry: 'orchid', ruffle: 0.82, headR: 0.28, foliage: 'sword', base: 'corm' }, ['Cobalt fire', 'Ultraviolet', 'Night orchid', 'Glacier vein']],
  ['flpeony', 'Silkbowls', 'peony', 'roses', { archetype: 'layered', mode: 'peony', inflorescence: 'solitary', petals: 9, whorls: 4, cup: 0.78, ruffle: 0.86, petalWidth: 0.84, headR: 0.29, foliage: 'lobed', base: 'sprawl' }, ['Salt rose', 'Coral noon', 'Blood moon', 'Night orchid']],
  ['fldahlia', 'Quillstars', 'dahlia', 'daisies', { archetype: 'composite', rayStyle: 'quill', inflorescence: 'capitulum', petals: 14, whorls: 4, disc: 0.22, headR: 0.27, foliage: 'serrated', base: 'sprawl' }, ['Blood moon', 'Ember reef', 'Mango shade', 'Ultraviolet']],
  ['flchrysanthemum', 'Burstdiscs', 'chrysanthemum', 'daisies', { archetype: 'composite', rayStyle: 'spider', inflorescence: 'capitulum', petals: 16, whorls: 3, disc: 0.24, headR: 0.26, foliage: 'lobed', base: 'sprawl' }, ['Sulphur vent', 'Mango shade', 'Salt rose', 'Coral noon']],
  ['flcamellia', 'Waxwhorls', 'camellia', 'camellias-gardenias', { archetype: 'layered', mode: 'camellia', inflorescence: 'panicle', petals: 8, whorls: 4, cup: 0.55, petalWidth: 0.72, headR: 0.16, foliage: 'glossy', base: 'sprawl' }, ['Salt rose', 'Blood moon', 'Coral noon', 'Glacier vein']],
  ['flmagnolia', 'Chaliceblooms', 'magnolia', 'tulips', { archetype: 'layered', mode: 'magnolia', inflorescence: 'panicle', petals: 9, whorls: 2, cup: 0.76, petalWidth: 0.68, headR: 0.2, foliage: 'glossy', base: 'buttress' }, ['Salt rose', 'Glacier vein', 'Coral noon', 'Night orchid']],
  ['flhibiscus', 'Lanternmallows', 'hibiscus', 'hibiscus-mallows', { archetype: 'layered', mode: 'hibiscus', inflorescence: 'panicle', petals: 5, whorls: 1, cup: 0.26, ruffle: 0.55, petalWidth: 0.88, headR: 0.21, foliage: 'serrated', base: 'sprawl' }, ['Blood moon', 'Ember reef', 'Mango shade', 'Coral noon']],
  ['flmarigold', 'Emberpuffs', 'marigold', 'daisies', { archetype: 'composite', rayStyle: 'ruffle', inflorescence: 'capitulum', petals: 12, whorls: 4, disc: 0.26, headR: 0.23, foliage: 'fern', base: 'tuft' }, ['Mango shade', 'Ember reef', 'Sulphur vent', 'Hot spring']],
  ['flzinnia', 'Neonwheels', 'zinnia', 'daisies', { archetype: 'composite', rayStyle: 'flat', inflorescence: 'capitulum', petals: 13, whorls: 3, disc: 0.34, headR: 0.25, foliage: 'rosette', base: 'tuft' }, ['Coral noon', 'Ember reef', 'Ultraviolet', 'Mango shade']],
  ['flcosmos', 'Starbowls', 'cosmos', 'daisies', { archetype: 'composite', rayStyle: 'cosmos', inflorescence: 'panicle', petals: 8, whorls: 1, disc: 0.3, headR: 0.18, foliage: 'fern', base: 'tuft' }, ['Salt rose', 'Ultraviolet', 'Coral noon', 'Sea glass']],
  ['flanemone', 'Windeyes', 'windflower anemone', 'poppies', { archetype: 'composite', rayStyle: 'anemone', inflorescence: 'solitary', petals: 7, disc: 0.36, headR: 0.23, foliage: 'fern', base: 'corm' }, ['Cobalt fire', 'Blood moon', 'Salt rose', 'Night orchid']],
  ['flranunculus', 'Paperroses', 'ranunculus', 'roses', { archetype: 'layered', mode: 'ranunculus', inflorescence: 'solitary', petals: 10, whorls: 5, cup: 0.92, petalWidth: 0.7, headR: 0.23, foliage: 'lobed', base: 'corm' }, ['Mango shade', 'Coral noon', 'Salt rose', 'Sulphur vent']],
  ['flfreesia', 'Archbells', 'freesia', 'irises', { archetype: 'bell', bellMode: 'freesia', inflorescence: 'raceme', florets: 7, petals: 6, headR: 0.11, foliage: 'sword', base: 'corm' }, ['Sulphur vent', 'Salt rose', 'Ultraviolet', 'Coral noon']],
  ['flgladiolus', 'Swordspikes', 'gladiolus', 'irises', { archetype: 'zygo', zygo: 'gladiolus', inflorescence: 'spike', florets: 9, petals: 6, symmetry: 'bilateral', ruffle: 0.65, headR: 0.14, foliage: 'sword', base: 'corm' }, ['Blood moon', 'Coral noon', 'Mango shade', 'Ultraviolet']],
  ['fllupine', 'Spirepeas', 'lupine', 'peas', { archetype: 'zygo', zygo: 'pea', inflorescence: 'spike', florets: 11, petals: 5, symmetry: 'bilateral', headR: 0.1, foliage: 'palmate', base: 'tuft' }, ['Ultraviolet', 'Cobalt fire', 'Night orchid', 'Salt rose']],
  ['fldelphinium', 'Spurcolumns', 'delphinium', 'spikes', { archetype: 'zygo', zygo: 'spur', inflorescence: 'spike', florets: 10, petals: 5, symmetry: 'bilateral', spurs: 1.0, headR: 0.13, foliage: 'lobed', base: 'tuft' }, ['Cobalt fire', 'Deep lagoon', 'Ultraviolet', 'Glacier vein']],
  ['flhyacinth', 'Crystaltowers', 'hyacinth', 'spikes', { archetype: 'bell', bellMode: 'hyacinth', inflorescence: 'spike', florets: 12, petals: 6, headR: 0.1, foliage: 'sword', base: 'corm' }, ['Ultraviolet', 'Cobalt fire', 'Salt rose', 'Glacier vein']],
  ['flbluebell', 'Nodchimes', 'bluebell', 'bell-flowers', { archetype: 'bell', bellMode: 'bluebell', inflorescence: 'bellcluster', florets: 7, petals: 6, headR: 0.105, foliage: 'sword', base: 'corm' }, ['Cobalt fire', 'Deep lagoon', 'Glacier vein', 'Ultraviolet']],
  ['flsnowdrop', 'Frostdrops', 'snowdrop', 'daffodils-snowdrops', { archetype: 'bell', bellMode: 'snowdrop', inflorescence: 'bellcluster', florets: 4, petals: 6, headR: 0.125, foliage: 'sword', base: 'corm' }, ['Glacier vein', 'Sea glass', 'Salt rose', 'Cobalt fire']],
  ['flamaryllis', 'Starhorns', 'amaryllis', 'lilies', { archetype: 'lily', lilyMode: 'amaryllis', inflorescence: 'umbel', florets: 4, petals: 6, headR: 0.23, foliage: 'sword', base: 'corm' }, ['Blood moon', 'Ember reef', 'Coral noon', 'Salt rose']],
  ['flstargazer', 'Specklelilies', 'stargazer lily', 'lilies', { archetype: 'lily', lilyMode: 'stargazer', inflorescence: 'panicle', petals: 6, headR: 0.21, foliage: 'lance', base: 'corm' }, ['Salt rose', 'Night orchid', 'Blood moon', 'Coral noon']],
  ['fltigerlily', 'Turbanflames', 'tiger lily', 'lilies', { archetype: 'lily', lilyMode: 'tiger', inflorescence: 'bellcluster', florets: 5, petals: 6, headR: 0.165, foliage: 'lance', base: 'corm' }, ['Ember reef', 'Mango shade', 'Hot spring', 'Blood moon']],
  ['flfritillary', 'Checkbells', 'fritillary', 'bell-flowers', { archetype: 'bell', bellMode: 'checkbell', inflorescence: 'bellcluster', florets: 4, petals: 6, headR: 0.155, foliage: 'sword', base: 'corm' }, ['Bruised plum', 'Night orchid', 'Royal rot', 'Blood moon']],
  ['flprotea', 'Kingchalices', 'king protea', 'proteas-bromeliads', { archetype: 'protea', proteaMode: 'king', inflorescence: 'capitulum', petals: 14, headR: 0.29, foliage: 'leathery', base: 'sprawl' }, ['Coral noon', 'Salt rose', 'Ember reef', 'Blood moon']],
  ['flbanksia', 'Bottletorches', 'banksia', 'proteas-bromeliads', { archetype: 'banksia', inflorescence: 'spike', petals: 4, headR: 0.22, foliage: 'banksia', base: 'buttress' }, ['Mango shade', 'Sulphur vent', 'Ember reef', 'Copper dusk']],
  ['flheliconia', 'Clawpendants', 'heliconia lobster-claw', 'proteas-bromeliads', { archetype: 'heliconia', inflorescence: 'raceme', florets: 7, petals: 3, symmetry: 'bilateral', headR: 0.18, foliage: 'paddle', base: 'tuft' }, ['Blood moon', 'Ember reef', 'Mango shade', 'Toxic lime']],
  ['flginger', 'Torchcones', 'torch ginger', 'gingers-turmeric', { archetype: 'protea', proteaMode: 'ginger', inflorescence: 'capitulum', petals: 14, headR: 0.26, foliage: 'paddle', base: 'tuft' }, ['Blood moon', 'Coral noon', 'Ember reef', 'Salt rose']],
  ['flplumeria', 'Pinwheellamps', 'plumeria frangipani', 'lilies', { archetype: 'layered', mode: 'plumeria', inflorescence: 'umbel', florets: 6, petals: 5, headR: 0.15, foliage: 'paddle', base: 'buttress' }, ['Sulphur vent', 'Coral noon', 'Salt rose', 'Hot spring']],
  ['flbougainvillea', 'Paperbracts', 'bougainvillea', 'flowering-shrubs', { archetype: 'layered', mode: 'bougainvillea', inflorescence: 'panicle', petals: 3, headR: 0.16, foliage: 'heart', base: 'sprawl' }, ['Ultraviolet', 'Salt rose', 'Blood moon', 'Night orchid']],
  ['flmorningglory', 'Dawnfunnels', 'morning glory', 'trumpets', { archetype: 'bell', bellMode: 'morningglory', inflorescence: 'panicle', petals: 5, headR: 0.18, foliage: 'heart', base: 'sprawl' }, ['Cobalt fire', 'Ultraviolet', 'Night orchid', 'Sea glass']],
  ['flmoonflower', 'Lunarfunnels', 'moonflower', 'trumpets', { archetype: 'bell', bellMode: 'moonflower', inflorescence: 'solitary', petals: 5, headR: 0.24, foliage: 'heart', base: 'sprawl' }, ['Glacier vein', 'Sea glass', 'Void bloom', 'Salt rose']],
  ['fldatura', 'Angelhorns', 'datura angel-trumpet', 'trumpets', { archetype: 'bell', bellMode: 'datura', inflorescence: 'bellcluster', florets: 4, petals: 5, headR: 0.21, foliage: 'lobed', base: 'buttress' }, ['Glacier vein', 'Sulphur vent', 'Salt rose', 'Night orchid']],
  ['fljasmine', 'Nightstars', 'jasmine', 'lilies', { archetype: 'bell', bellMode: 'star', inflorescence: 'panicle', petals: 6, headR: 0.135, foliage: 'glossy', base: 'sprawl' }, ['Glacier vein', 'Sea glass', 'Sulphur vent', 'Salt rose']],
  ['flgardenia', 'Ivoryspirals', 'gardenia', 'camellias-gardenias', { archetype: 'layered', mode: 'gardenia', inflorescence: 'rosette', florets: 6, petals: 7, whorls: 4, headR: 0.18, foliage: 'glossy', base: 'sprawl' }, ['Glacier vein', 'Sea glass', 'Salt rose', 'Sulphur vent']],
  ['flviolet', 'Velvetspurs', 'violet', 'violets-pansies', { archetype: 'zygo', zygo: 'violet', inflorescence: 'rosette', florets: 7, petals: 5, symmetry: 'bilateral', spurs: 0.8, headR: 0.145, foliage: 'heart', base: 'tuft' }, ['Ultraviolet', 'Night orchid', 'Cobalt fire', 'Bruised plum']],
  ['flpansy', 'Maskfaces', 'pansy', 'violets-pansies', { archetype: 'zygo', zygo: 'pansy', inflorescence: 'rosette', florets: 6, petals: 5, symmetry: 'orchid', ruffle: 0.55, headR: 0.175, foliage: 'heart', base: 'tuft' }, ['Ultraviolet', 'Mango shade', 'Night orchid', 'Cobalt fire']],
  ['flsweetpea', 'Wingvines', 'sweet pea', 'peas', { archetype: 'zygo', zygo: 'pea', inflorescence: 'raceme', florets: 6, petals: 5, symmetry: 'orchid', ruffle: 0.72, headR: 0.135, foliage: 'heart', base: 'tuft' }, ['Salt rose', 'Ultraviolet', 'Coral noon', 'Sea glass']],
  ['flforgetmenot', 'Skyclusters', 'forget-me-not', 'umbels', { archetype: 'composite', rayStyle: 'forget', inflorescence: 'umbel', florets: 9, petals: 5, headR: 0.095, foliage: 'rosette', base: 'tuft' }, ['Cobalt fire', 'Sea glass', 'Glacier vein', 'Deep lagoon']],
  ['flbleedpoppy', 'Silkchalices', 'oriental poppy', 'poppies', { archetype: 'layered', mode: 'poppy', inflorescence: 'solitary', petals: 4, whorls: 2, cup: 0.65, ruffle: 0.88, petalWidth: 0.94, headR: 0.25, foliage: 'fern', base: 'tuft' }, ['Blood moon', 'Ember reef', 'Coral noon', 'Mango shade']],
]

export const BLOOM_ATLAS_TAGS = {}

for (const [id, name, echo, tag, spec, palettes] of ATLAS) {
  BLOOM_ATLAS_TAGS[id] = [tag]
  defineFamily({
    id, name, habitat: 'bloom', echo,
    about: `Alien botanical twin of ${echo}, compiled from a sculpted floral archetype (${spec.archetype}, ${spec.inflorescence}, ${spec.petals}-merous${spec.symmetry && spec.symmetry !== 'radial' ? `, ${spec.symmetry}` : ''}) with architectural seed plans and disciplined bioluminescent pollen accents.`,
    height: [0.45, 1.85], skins: { mottled: 3, spotted: 2, marbled: 2, banded: 1, plain: 1 }, palettes, roots: { sprawl: 2, none: 1 },
    nouns: [echo.split(' ')[0], 'bloom', 'petal', 'corolla', 'anther', 'chalice'],
    genes: {
      stemLength: [0.55, 1.8], tipSize: [0.75, 1.38],
      spark: [0.35, 0.9], run: [0.25, 0.75], ring: [0.2, 0.7], breath: [0.1, 0.4], wave: [0.2, 0.65], shy: [0.15, 0.75],
    },
    build: makeBloomBuilder(spec),
  })
}
