// 20 distinct Deep-Sea Horror & Cryptid Anatomy flora families compiled via src/flora/abyssal.js:
//   - 4 Ribcage & Spinal-Column skeletal flora (skeleton)
//   - 4 Comb-Jelly (Ctenophore) rainbow-cilia glass flora (ctenophore)
//   - 4 Porcelain-Tooth & Angler-Lure predatory hunters (predator)
//   - 4 Cordyceps Husk-Antler calcified symbionts (cordyceps)
//   - 4 Siphonophore colonial gas-float curtains (siphonophore)
import { defineFamily } from './registry.js'
import { makeAbyssalBuilder } from '../flora/abyssal.js'

const FLOAT_GENES = { hover: [0.45, 0.95], roam: [0.15, 0.55], spin: [0.03, 0.16] }

const ATLAS = [
  // 1-4: Ribcage & Spinal-Column Flora (`skeleton`)
  [
    'abyribcage', 'Ossuary Heartcage', 'between', false,
    'nothing on Earth (ossified ribcage cradling a pulsing bioluminescent heart-fruit)',
    ['bones-shells-moults', 'organs-flesh'],
    { kind: 'skeleton', mode: 'ribcage', ribPairs: 7, vertebrae: 11, stemFlex: 0.26 },
    [1.1, 3.2], ['Blood moon', 'Ink and milk', 'Dust lily', 'Bruised plum'],
    ['ribcage', 'spine', 'heart', 'ossuary', 'sternum', 'bone'],
  ],
  [
    'abyspinecane', 'Vertebra Bamboo', 'between', false,
    'nothing on Earth (segmented spinal-column bamboo with glowing nerve-cord marrow)',
    ['bones-shells-moults', 'organs-flesh'],
    { kind: 'skeleton', mode: 'spinecane', canes: 4, vertebrae: 10, stemFlex: 0.28 },
    [1.4, 4.2], ['Ink and milk', 'Cobalt fire', 'Glacier vein', 'Pearl moth'],
    ['spine', 'vertebra', 'marrow', 'nerve', 'bamboo', 'bone'],
  ],
  [
    'abymarrowtree', 'Pelvic Coral Arch', 'reef', true,
    'nothing on Earth (calcified pelvic arch with marrow-coral ribs and hanging lantern sac)',
    ['bones-shells-moults', 'organs-flesh'],
    { kind: 'skeleton', mode: 'marrowarch', stemFlex: 0.24 },
    [1.3, 3.8], ['Pearl moth', 'Ember reef', 'Dust lily', 'Deep lagoon'],
    ['pelvis', 'arch', 'marrow', 'bone', 'coral', 'rib'],
  ],
  [
    'abyskullcup', 'Cranium Chalice', 'between', false,
    'nothing on Earth (fossilized skull-calyx goblet with glowing cranial sutures)',
    ['bones-shells-moults', 'organs-flesh'],
    { kind: 'skeleton', mode: 'skullcup', stemFlex: 0.24 },
    [0.85, 2.5], ['Dust lily', 'Ink and milk', 'Void bloom', 'Night orchid'],
    ['skull', 'cranium', 'calyx', 'suture', 'goblet', 'bone'],
  ],

  // 5-8: Comb-Jelly (Ctenophore) Rainbow-Cilia Flora (`ctenophore`)
  [
    'abyctenophore', 'Prism Combjelly', 'adrift', true,
    'abyssal comb jelly ctenophore',
    ['stalked-jellies-siphonophores', 'sea-drifters', 'ice-glass-iridescence'],
    { kind: 'ctenophore', mode: 'beroe', drift: true },
    [0.95, 2.8], ['Void bloom', 'Glacier vein', 'Ultraviolet', 'Deep lagoon'],
    ['ctenophore', 'comb', 'cilia', 'jelly', 'prism', 'rainbow'],
  ],
  [
    'abycombjelly', 'Stalked Ctenobell', 'reef', true,
    'stalked comb-jelly sea goblet',
    ['stalked-jellies-siphonophores', 'ice-glass-iridescence'],
    { kind: 'ctenophore', mode: 'stalked' },
    [0.9, 2.6], ['Deep lagoon', 'Sea glass', 'Cobalt fire', 'Hot spring'],
    ['combjelly', 'ctene', 'cilia', 'goblet', 'glass', 'bell'],
  ],
  [
    'abyprismbell', 'Winged Lobate', 'adrift', true,
    'winged lobate comb jelly',
    ['stalked-jellies-siphonophores', 'sea-drifters', 'ice-glass-iridescence'],
    { kind: 'ctenophore', mode: 'lobate', drift: true },
    [1.0, 3.0], ['Ultraviolet', 'Void bloom', 'Cobalt fire', 'Glacier vein'],
    ['lobate', 'prism', 'cilia', 'wing', 'jelly', 'iridescent'],
  ],
  [
    'abyciliacrown', 'Cilia Diadem', 'reef', true,
    'nothing on Earth (rooted eight-comb rainbow-cilia glass crown)',
    ['solar-animals', 'ice-glass-iridescence'],
    { kind: 'ctenophore', mode: 'crown', bulbs: 3 },
    [0.7, 2.1], ['Sea glass', 'Hot spring', 'Night orchid', 'Deep lagoon'],
    ['cilia', 'crown', 'diadem', 'comb', 'glass', 'prism'],
  ],

  // 9-12: Porcelain-Tooth & Angler-Lure Hunters (`predator`)
  [
    'abyanglerlure', 'Abyssal Esca', 'reef', true,
    'nothing on Earth (anglerfish lure-rod dangling over a porcelain-fanged ambush jaw)',
    ['pits-lures', 'lungers-jaws'],
    { kind: 'predator', mode: 'angler', stemFlex: 0.26 },
    [1.1, 3.4], ['Void bloom', 'Blood moon', 'Cobalt fire', 'Night orchid'],
    ['angler', 'esca', 'lure', 'lantern', 'fang', 'jaw'],
  ],
  [
    'abytoothmaw', 'Porcelain Maw', 'between', false,
    'venus flytrap and fanged abyssal maw',
    ['snap-traps', 'lungers-jaws'],
    { kind: 'predator', mode: 'toothmaw', heads: 3, stemFlex: 0.26 },
    [0.95, 2.9], ['Blood moon', 'Bruised plum', 'Ember reef', 'Ink and milk'],
    ['maw', 'tooth', 'porcelain', 'fang', 'jaw', 'trap'],
  ],
  [
    'abyfangbasket', 'Viperfish Cage', 'reef', true,
    'nothing on Earth (interlocking porcelain fang-basket trap with central glowing lure)',
    ['pits-lures', 'lungers-jaws'],
    { kind: 'predator', mode: 'fangbasket', fangs: 14, stemFlex: 0.24 },
    [0.85, 2.6], ['Ink and milk', 'Void bloom', 'Blood moon', 'Deep lagoon'],
    ['fang', 'basket', 'viper', 'cage', 'lure', 'tooth'],
  ],
  [
    'abygullettrap', 'Spiny Gullet', 'mire', false,
    'pitcher plant and spiny-gullet hunter',
    ['pitcher-plants', 'pits-lures'],
    { kind: 'predator', mode: 'gullet', fangs: 14, stemFlex: 0.24 },
    [0.9, 2.8], ['Bruised plum', 'Blood moon', 'Royal rot', 'Toxic lime'],
    ['gullet', 'pitcher', 'throat', 'barb', 'lure', 'trap'],
  ],

  // 13-16: Cordyceps Husk-Antler Symbionts (`cordyceps`)
  [
    'abycordyceps', 'Husk Antler', 'rot', false,
    'cordyceps fungus erupting from an insect husk',
    ['cordyceps-clubs', 'bones-shells-moults'],
    { kind: 'cordyceps', mode: 'antler' },
    [0.75, 2.3], ['Ember reef', 'Blood moon', 'Sulphur vent', 'Mango shade'],
    ['cordyceps', 'husk', 'antler', 'spore', 'chitin', 'club'],
  ],
  [
    'abyhuskantler', 'Stag Chrysalis', 'rot', false,
    'antlered cordyceps and coral club fungus',
    ['cordyceps-clubs', 'coral-fungi'],
    { kind: 'cordyceps', mode: 'stag' },
    [0.7, 2.2], ['Mango shade', 'Ember reef', 'Sulphur vent', 'Copper dusk'],
    ['antler', 'stag', 'chrysalis', 'cordyceps', 'husk', 'tine'],
  ],
  [
    'abychrysalis', 'Split Pupa Tower', 'between', false,
    'nothing on Earth (calcified alien chrysalis burst open by glowing spore club-towers)',
    ['bones-shells-moults', 'organs-flesh'],
    { kind: 'cordyceps', mode: 'chrysalis', towers: 5 },
    [0.85, 2.6], ['Sulphur vent', 'Blood moon', 'Royal rot', 'Night orchid'],
    ['chrysalis', 'pupa', 'tower', 'spore', 'club', 'carapace'],
  ],
  [
    'abysporehorn', 'Marrow Sporehorn', 'rot', false,
    'cordyceps clubs and dead mans fingers on a carapace',
    ['cordyceps-clubs', 'stinkhorns'],
    { kind: 'cordyceps', mode: 'sporehorn' },
    [0.8, 2.4], ['Blood moon', 'Mango shade', 'Ember reef', 'Toxic lime'],
    ['sporehorn', 'horn', 'cordyceps', 'husk', 'veil', 'club'],
  ],

  // 17-20: Siphonophore Colonial Curtains (`siphonophore`)
  [
    'abysiphon', 'Abyssal Siphon', 'adrift', true,
    'deep-sea siphonophore colony',
    ['stalked-jellies-siphonophores', 'sky-drifters'],
    { kind: 'siphonophore', mode: 'physonect', drift: true, nectophores: 3 },
    [1.3, 3.8], ['Deep lagoon', 'Void bloom', 'Cobalt fire', 'Hot spring'],
    ['siphonophore', 'float', 'bell', 'zooid', 'curtain', 'colony'],
  ],
  [
    'abyzooidveil', 'Stalked Zooidveil', 'reef', true,
    'stalked jellyfish and siphonophore curtain',
    ['stalked-jellies-siphonophores', 'sea-pens-sea-lilies'],
    { kind: 'siphonophore', mode: 'zooidveil', stemFlex: 0.28 },
    [1.2, 3.6], ['Sea glass', 'Deep lagoon', 'Night orchid', 'Glacier vein'],
    ['zooid', 'veil', 'curtain', 'siphon', 'bell', 'bead'],
  ],
  [
    'abynectobell', 'Nectophore Chain', 'adrift', true,
    'nothing on Earth (colonial nectophore jet-bell chain drifter)',
    ['sky-drifters', 'sea-drifters', 'ice-glass-iridescence'],
    { kind: 'siphonophore', mode: 'nectochain', drift: true, nectophores: 5 },
    [1.1, 3.4], ['Ultraviolet', 'Cobalt fire', 'Void bloom', 'Glacier vein'],
    ['nectophore', 'bell', 'chain', 'stolon', 'drifter', 'zooid'],
  ],
  [
    'abychandelier', 'Abyss Chandelier', 'reef', true,
    'nothing on Earth (tiered benthic siphonophore chandelier trailing stinging bead curtains)',
    ['solar-animals', 'ice-glass-iridescence'],
    { kind: 'siphonophore', mode: 'chandelier', stemFlex: 0.25 },
    [1.4, 4.0], ['Hot spring', 'Glacier vein', 'Coral noon', 'Deep lagoon'],
    ['chandelier', 'siphonophore', 'bell', 'curtain', 'bead', 'colony'],
  ],
]

export const ABYSSAL_ATLAS_TAGS = {}

for (const [id, name, habitat, water, echo, tags, spec, height, palettes, nouns] of ATLAS) {
  ABYSSAL_ATLAS_TAGS[id] = tags
  const isFloat = !!spec.drift
  defineFamily({
    id,
    name,
    habitat,
    water,
    echo,
    about: `Deep-sea horror & cryptid anatomy flora (${spec.kind}:${spec.mode}) with sculpted ${spec.kind === 'ctenophore' ? 'translucent glass lobes and 8 rainbow-cilia comb rows' : spec.kind === 'skeleton' ? 'calcified skeletal arches and bioluminescent marrow organs' : spec.kind === 'predator' ? 'porcelain-white fangs and glowing angler decoy lures' : spec.kind === 'cordyceps' ? 'calcified insect-chrysalis husks and erupting spore antlers' : 'translucent gas-float bells and chandelier curtains of glowing zooid beads'}.`,
    height,
    skins: { plain: 3, mottled: 2, marbled: 1 },
    palettes,
    roots: isFloat ? { none: 1 } : { web: 3 },
    nouns,
    genes: {
      stemLength: [0.55, 1.85],
      tipSize: [0.7, 1.4],
      breath: [0.15, 0.6],
      beat: [0.1, 0.55],
      throb: [0.15, 0.6],
      restless: [0.15, 0.85],
      wave: [0.2, 0.75],
      run: [0.35, 0.95],
      ring: [0.25, 0.85],
      spark: [0.3, 0.9],
      veins: [0.25, 0.85],
      shy: [0.15, 0.8],
      ...(spec.kind === 'predator' ? { shut: [0.4, 1], snap: [0.6, 1] } : {}),
      ...(isFloat ? FLOAT_GENES : {}),
    },
    build: makeAbyssalBuilder(spec),
  })
}
