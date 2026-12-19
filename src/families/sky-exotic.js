// 18 floating/sky, harmonic/resonance-chain, cell-division/mitosis, microbial/petri, liquid-glass, and liquid-chrome alien families.
import { defineFamily } from './registry.js'
import {
  buildAmoebabloom, buildChordbloom, buildChromebloom, buildCytospire, buildDiatomwheel,
  buildGyrotower, buildMaglevshard, buildMitosispod, buildOctaveharp, buildOrbitring,
  buildPetaljelly, buildResonancetree, buildShatterfern, buildSplashbloom, buildSporenebuloid,
  buildThermalsail, buildVacuolepad, buildZeppelin,
} from '../parts/sky-exotic.js'

const SKY = ['Sea glass', 'Ultraviolet', 'Cobalt fire', 'Salt rose', 'Night orchid', 'Glacier vein', 'Coral noon', 'Void bloom']
const WARM = ['Hot spring', 'Mango shade', 'Ember reef', 'Blood moon', 'Sulphur vent', 'Copper dusk', 'Coral noon']

// ---- Floating / flying sky flora
defineFamily({
  id: 'zeppelincanopy', name: 'Airships', habitat: 'adrift', echo: 'nothing on Earth (floating gas-dome garden)',
  about: 'Buoyant ribbed translucent gas domes holding a glowing thermal core aloft, trailing hanging gardens of bioluminescent roots and vines through the sky.',
  height: [2.4, 7.2], skins: { plain: 3, banded: 3 }, palettes: SKY, roots: { none: 1 },
  nouns: ['airship', 'dome', 'buoy', 'canopy', 'float', 'garden'],
  genes: { hover: [0.45, 0.9], roam: [0.15, 0.55], breath: [0.25, 0.7], run: [0.35, 0.85], spark: [0.3, 0.8], ring: [0.25, 0.7] },
  build: buildZeppelin,
})

defineFamily({
  id: 'thermalsail', name: 'Mantafronds', habitat: 'adrift', echo: 'nothing on Earth (soaring manta sky-leaf)',
  about: 'Broad translucent manta-shaped sky-leaves that ride rising thermals on undulating wings while trailing twin luminous rudder ribbons.',
  height: [1.6, 5.2], skins: { plain: 3, marbled: 2 }, palettes: SKY, roots: { none: 1 },
  nouns: ['manta', 'sail', 'glider', 'wing', 'frond', 'thermal'],
  genes: { hover: [0.55, 1], roam: [0.45, 1], wave: [0.65, 1], run: [0.35, 0.85], veins: [0.35, 0.8] },
  build: buildThermalsail,
})

defineFamily({
  id: 'gyrotower', name: 'Helixrotors', habitat: 'adrift', echo: 'spinning double-rotor samara plant',
  about: 'Rootless aerial spindles fitted with counter-pitched rings of samara wing-blades that spin steadily aloft in planetary winds.',
  height: [1.4, 4.4], skins: { plain: 4, banded: 2 }, palettes: SKY, roots: { none: 1 },
  nouns: ['rotor', 'gyro', 'samara', 'helix', 'turbine', 'spindle'],
  genes: { hover: [0.5, 0.95], spin: [0.45, 1], roam: [0.15, 0.55], ring: [0.4, 0.9], run: [0.3, 0.8] },
  build: buildGyrotower,
})

defineFamily({
  id: 'petaljelly', name: 'Veilorchids', habitat: 'adrift', echo: 'nothing on Earth (glass orchid jellyfish)',
  about: 'Neither wholly blossom nor creature: translucent pearlescent orchid petals entangled with trailing jellyfish-glass tendrils drifting through deep air.',
  height: [1.2, 3.8], skins: { plain: 4, marbled: 2 }, palettes: ['Coral noon', 'Salt rose', 'Sea glass', 'Deep lagoon', 'Night orchid', 'Ultraviolet'], roots: { none: 1 },
  nouns: ['veil', 'orchid', 'jelly', 'petal', 'tendril', 'drift'],
  genes: { hover: [0.5, 1], roam: [0.2, 0.65], beat: [0.45, 0.9], wave: [0.4, 0.9], run: [0.35, 0.85], iridescence: [0.25, 0.7] },
  build: buildPetaljelly,
})

defineFamily({
  id: 'maglevshard', name: 'Haloshards', habitat: 'adrift', echo: 'nothing on Earth (levitating crystal halo)',
  about: 'Faceted prismatic crystal blades held in mid-air orbit around a spinning luminous ring core by slender threads of light.',
  height: [1.2, 3.6], skins: { plain: 4, banded: 1 }, palettes: ['Glacier vein', 'Cobalt fire', 'Ultraviolet', 'Sea glass', 'Void bloom'], roots: { none: 1 },
  nouns: ['halo', 'shard', 'prism', 'orbit', 'crystal', 'ring'],
  genes: { hover: [0.45, 0.9], spin: [0.3, 0.85], roam: [0.1, 0.45], crystal: [0.25, 0.7], spark: [0.45, 0.95], ring: [0.4, 0.9] },
  build: buildMaglevshard,
})

defineFamily({
  id: 'sporenebuloid', name: 'Driftclouds', habitat: 'adrift', echo: 'nothing on Earth (buoyant spore cloud colony)',
  about: 'Floating spherical constellations of translucent glowing gas-bladders tied together by hair-fine silk bridges that breathe in unison.',
  height: [1.4, 4.2], skins: { plain: 4, spotted: 2 }, palettes: SKY, roots: { none: 1 },
  nouns: ['cloud', 'nebula', 'spore', 'bladder', 'cluster', 'drift'],
  genes: { hover: [0.5, 0.95], roam: [0.2, 0.65], breath: [0.35, 0.85], beat: [0.2, 0.6], spark: [0.4, 0.9] },
  build: buildSporenebuloid,
})

// ---- Harmonic / octave / exoplanet resonance-chain flora (@syntonate)
defineFamily({
  id: 'chordbloom', name: 'Keplerchords', habitat: 'bloom', echo: 'nothing on Earth (orbital resonance rosette)',
  about: 'Epicyclic harmonic blooms whose concentric petal rings and orbiting seed-beads lock into real exoplanet resonant chains like Kepler-60 (3:4:5) and TRAPPIST-1.',
  height: [1.2, 3.8], skins: { plain: 4, banded: 2 }, palettes: ['Cobalt fire', 'Glacier vein', 'Ultraviolet', 'Void bloom', 'Hot spring', 'Sea glass'], roots: { web: 3 },
  nouns: ['chord', 'octave', 'resonance', 'epicycle', 'triad', 'rosette'],
  genes: { stemLength: [0.5, 1.8], ring: [0.55, 1], spark: [0.45, 0.95], run: [0.4, 0.9], beat: [0.25, 0.65], tempo: [0.2, 0.5] },
  build: buildChordbloom,
})

defineFamily({
  id: 'octaveharp', name: 'Harmoniclyres', habitat: 'bloom', echo: 'nothing on Earth (overtone harp plant)',
  about: 'Sweeping arched stems strung with glowing harmonic tension-chords tuned in exact overtone fractions that shiver and chime in the wind.',
  height: [1.4, 4.2], skins: { plain: 4, banded: 2 }, palettes: ['Cobalt fire', 'Sea glass', 'Hot spring', 'Mango shade', 'Ultraviolet'], roots: { web: 3 },
  nouns: ['lyre', 'harp', 'octave', 'chord', 'string', 'overtone'],
  genes: { stemLength: [0.55, 1.8], wave: [0.4, 0.9], run: [0.5, 1], spark: [0.4, 0.9], shy: [0.3, 1], ripple: [0.4, 0.95] },
  build: buildOctaveharp,
})

defineFamily({
  id: 'orbitring', name: 'Resonancehalos', habitat: 'adrift', echo: 'nothing on Earth (nested orbital resonance rings)',
  about: 'Floating nested gimbal rings studded with planetary seed-beads that spin and pulse in integer harmonic ratios around a blazing central star.',
  height: [1.4, 4.0], skins: { plain: 4 }, palettes: ['Cobalt fire', 'Void bloom', 'Glacier vein', 'Hot spring', 'Ultraviolet'], roots: { none: 1 },
  nouns: ['orbit', 'halo', 'gimbal', 'resonance', 'chord', 'ring'],
  genes: { hover: [0.45, 0.9], spin: [0.35, 0.9], roam: [0.1, 0.4], ring: [0.6, 1], spark: [0.45, 0.95], beat: [0.25, 0.65] },
  build: buildOrbitring,
})

defineFamily({
  id: 'resonancetree', name: 'Octavewoods', habitat: 'canopy', echo: 'nothing on Earth (harmonic chime tree)',
  about: 'Tiered musical trees whose branching whorls step in integer ratios (3:4:5:6), hung with translucent glass chime-bells tuned by altitude.',
  height: [2.8, 8.2], skins: { plain: 3, banded: 2 }, palettes: ['Cobalt fire', 'Sea glass', 'Glacier vein', 'Hot spring', 'Night orchid', 'Salt rose'], roots: { sprawl: 2, web: 2 },
  nouns: ['octave', 'chime', 'bell', 'tier', 'harmonic', 'tree'],
  genes: { stemLength: [0.55, 1.8], ring: [0.45, 0.95], spark: [0.4, 0.9], run: [0.3, 0.8], wave: [0.25, 0.7] },
  build: buildResonancetree,
})

// ---- Cell-division / mitosis flora (@MasanoriYoshii)
defineFamily({
  id: 'mitosispod', name: 'Cleavagebulbs', habitat: 'between', echo: 'nothing on Earth (dividing cell colony)',
  about: 'Warmly backlit clusters of subsurface-scattered spheres caught mid-mitosis, pinching along luminous cleavage furrows around glowing nuclei.',
  height: [0.8, 2.6], skins: { plain: 4, mottled: 1 }, palettes: WARM, roots: { web: 3 },
  nouns: ['mitosis', 'cleavage', 'cell', 'bulb', 'nucleus', 'colony'],
  genes: { beat: [0.35, 0.85], breath: [0.35, 0.85], throb: [0.3, 0.75], tempo: [0.2, 0.55], spark: [0.3, 0.8], run: [0.35, 0.85] },
  build: buildMitosispod,
})

defineFamily({
  id: 'cytospire', name: 'Budchains', habitat: 'between', echo: 'nothing on Earth (budding twin-cell tower)',
  about: 'Rising vertical chains of dividing twin spheres linked by glowing cytokinetic bridges that swell and throb in synchronized waves.',
  height: [1.0, 3.2], skins: { plain: 4 }, palettes: WARM, roots: { web: 3 },
  nouns: ['cyto', 'bud', 'chain', 'twin', 'spire', 'cell'],
  genes: { stemLength: [0.5, 1.8], beat: [0.35, 0.85], breath: [0.3, 0.8], run: [0.45, 0.95], dots: [0.35, 0.85] },
  build: buildCytospire,
})

// ---- Microbial / petri-dish / vacuole flora (@yibaili530)
defineFamily({
  id: 'amoebabloom', name: 'Petriblobs', habitat: 'reef', water: true, echo: 'microbial amoeba colony',
  about: 'Translucent glass-membrane amoeba pads enclosing warm glowing internal fibrous striations and suspended refractive vacuole orbs.',
  height: [0.4, 1.4], skins: { plain: 4, marbled: 2 }, palettes: WARM, roots: { none: 1 },
  nouns: ['amoeba', 'vacuole', 'petri', 'membrane', 'microbe', 'pad'],
  genes: { breath: [0.35, 0.85], throb: [0.3, 0.75], wave: [0.35, 0.85], run: [0.4, 0.9], spark: [0.35, 0.85] },
  build: buildAmoebabloom,
})

defineFamily({
  id: 'diatomwheel', name: 'Silicawheels', habitat: 'reef', water: true, echo: 'glassy marine diatom',
  about: 'Radial silica-glass diatom discs etched with intricate symmetry ribs and housing rings of blazing golden organelle droplets.',
  height: [0.6, 2.0], skins: { plain: 4, banded: 1 }, palettes: ['Hot spring', 'Sulphur vent', 'Sea glass', 'Glacier vein', 'Cobalt fire'], roots: { web: 2, none: 1 },
  nouns: ['diatom', 'silica', 'wheel', 'disc', 'frustule', 'lens'],
  genes: { stemLength: [0.5, 1.8], ring: [0.55, 1], spark: [0.45, 0.95], iridescence: [0.25, 0.7], spin: [0, 0.25] },
  build: buildDiatomwheel,
})

defineFamily({
  id: 'vacuolepad', name: 'Microdishes', habitat: 'mire', echo: 'microbial petri dish colony',
  about: 'Clear meniscus-rimmed glass petri basins cradling nested refractive bubble vacuoles and golden luminous microbe spheres.',
  height: [0.3, 1.1], skins: { plain: 4 }, palettes: WARM, roots: { none: 1 },
  nouns: ['petri', 'vacuole', 'dish', 'microbe', 'droplet', 'basin'],
  genes: { bubbly: [0.2, 0.6], breath: [0.25, 0.7], spark: [0.45, 0.95], ring: [0.3, 0.8] },
  build: buildVacuolepad,
})

// ---- Liquid-glass & liquid-chrome / obsidian shattered-shell flora (@TormanJeremy & @pxlpshr)
defineFamily({
  id: 'splashbloom', name: 'Liquidribbons', habitat: 'bloom', echo: 'nothing on Earth (iridescent liquid-glass ribbon)',
  about: 'Sculptural translucent glass-liquid ribbons curling upward in frozen splashes with pearlescent sheen and suspended tip droplets.',
  height: [1.0, 3.2], skins: { plain: 4, marbled: 2 }, palettes: ['Coral noon', 'Salt rose', 'Sea glass', 'Ultraviolet', 'Hot spring', 'Cobalt fire'], roots: { web: 2, none: 1 },
  nouns: ['splash', 'liquid', 'ribbon', 'glass', 'curl', 'pearl'],
  genes: { stemLength: [0.5, 1.8], iridescence: [0.45, 0.95], wave: [0.4, 0.9], run: [0.35, 0.85], spark: [0.3, 0.8] },
  build: buildSplashbloom,
})

defineFamily({
  id: 'chromebloom', name: 'Mercuryshells', habitat: 'between', echo: 'nothing on Earth (liquid-chrome exploded shell)',
  about: 'Dark glossy obsidian and mirror-bright liquid-chrome exploded shell arcs tangled with swirling dark filaments over a crimson-lit core.',
  height: [1.2, 3.8], skins: { plain: 4 }, palettes: ['Blood moon', 'Ember reef', 'Void bloom', 'Cobalt fire', 'Glacier vein'], roots: { web: 2, none: 1 },
  nouns: ['chrome', 'obsidian', 'shell', 'mercury', 'shard', 'arc'],
  genes: { stemLength: [0.5, 1.8], iridescence: [0.35, 0.85], restless: [0.25, 0.7], spark: [0.4, 0.9], run: [0.35, 0.85], beat: [0.2, 0.6] },
  build: buildChromebloom,
})

defineFamily({
  id: 'shatterfern', name: 'Obsidianveils', habitat: 'adrift', echo: 'nothing on Earth (floating chrome shard halo)',
  about: 'Kinetic floating halos of razor-edged liquid-chrome and smoked dark-glass curved fronds orbiting a pulsing crimson heart.',
  height: [1.2, 3.6], skins: { plain: 4 }, palettes: ['Blood moon', 'Ember reef', 'Void bloom', 'Ultraviolet', 'Cobalt fire'], roots: { none: 1 },
  nouns: ['obsidian', 'shatter', 'chrome', 'veil', 'halo', 'blade'],
  genes: { hover: [0.45, 0.9], spin: [0.25, 0.8], roam: [0.1, 0.45], iridescence: [0.35, 0.85], spark: [0.45, 0.95], beat: [0.25, 0.65] },
  build: buildShatterfern,
})
