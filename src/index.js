export { FAMILIES, HABITATS, defineFamily } from './families/index.js'
export { apart, EDITION, editionOf, heirs, later, REMADE, remake, rootOf } from './families/editions.js'
export { resolve, evolve, vary, cross, genesOf, familyOf, SKINS, PARTS } from './genome.js'
export { grow, stock } from './grow.js'
export { barkOf, climb, climbSurface, CLIMBERS } from './climb.js'
export { lighten } from './core/budget.js'
export { fallMatrix, sawPlant, trimLeaves } from './saw.js'
export { HEARTS, WOODS } from './parts/cut-wood.js'
export { CARDS, cardPlant, whyNotCards } from './core/cards.js'
export { PALETTES, inventPalette } from './core/palette.js'
export { carry, life, pose, wander, sway, season, AIR, CALM, SEASONS, WATER } from './motion.js'
export { PLANETS, PIGMENTS, pigmentsOf, randomPlanet, speciesOf, worldOf } from './planet.js'
export { biomeAt, biomeMix, biomesOf, planetGroups, sceneOf, speciesIn } from './planets/index.js'
export { softFor, softSpeciesOf } from './soft.js'
export { DETAILS, fieldSpecies, hull, ladder, simplify, strays } from './ladder.js'
export { FRUIT_BODIES, FRUIT_KINDS, resolveFruitKind } from './parts/fruits.js'
export { CUTS, INSIDE_NAMES, PULP_NAMES, RIND_NAMES, sliceFruit } from './parts/larder.js'
export { dwellerOf, volumeOf } from './parts/larder-volume.js'
export * from './engines/index.js'
export * from './earth/index.js'
export * from './pipeline/index.js'
export { bakeGround, groundFacts, groundMask, groundOf, groundPNGs, groundSet, groundStains, groundZip, GROUNDS, layGround, looseMesh, looseThings, rootNetwork, ANSWERS as GROUND_ANSWERS, answerOf, createPressField, MARKS as PRESS_MARKS } from './ground/index.js'
export { footprintOf } from './geology.js'
export * from './elements/index.js'
export { shellScatter, tideLine } from './shells.js'
/** The alien twins of Earth's plants by name (src/twins/index.js), fetched when asked for: const { twinOf, suggestEarth, cousinsOf } = await loadTwins() */
export const loadTwins = () => import('./twins/index.js')
export { germinate, growSeed, handover, poseSeed, readSeed, SEED_BODIES, seedBody, seedCode, seedOdds, seedOf, youngAt, youngOf } from './seeds/index.js'
export * from './fx/index.js'
export { describe, describeWords, readDescription } from './engines/describe.js'
export { createLineage, noveltyScore, oddsOf, rarityOf, TIERS, TRAITS as BREED_TRAITS, verifyLineage } from './engines/lineage.js'
export { callNotes, createConductor, noteOf, placeVoice, renderCall, renderChorus, scaleOf, VOICE_KINDS, voiceOf } from './voice.js'
export * from './play/index.js'
export { afflict, createAffliction, createOutbreak, susceptible, AFFLICTIONS, STRAINS as AFFLICTION_STRAINS } from './afflict/index.js'
export { loadLeaves } from './leaf/load.js'
/** Holograms without three.js (src/holo/index.js), fetched when asked for: const { bakeHologram, holoOf, lostIn } = await loadHolograms() */
export const loadHolograms = () => import('./holo/index.js')
export { bearingOf, bearsOf, bestCut, fruitOf, growFruit, pickedFruit, placeOf, seedFor } from './parts/harvest-link.js'
export { cutJob } from './parts/harvest-call.js'
export * from './fluids/index.js'
export * from './magic.js'
export { addFeature, asked, carriedBy, dress, FEATURES, featuresOf, FORMATS, FORMAT_NAMES, packFeatures, readFeatures, runFeatures, wire, withFeatures } from './features.js'
export * from './surface/index.js'
export { alienOf, BIOMES as WORLD_BIOMES, CHUNK as WORLD_CHUNK, chunkMesh, climateOf, createWorldPlan, earthly, exportWorldGLB, exportWorldKit, heightPNG, heightRAW, heightsOf, LAYERS as WORLD_LAYERS, placements, ROW as WORLD_ROW, splatOf, stitch as stitchChunk, waterMesh } from './world/index.js'
// Plants in four dimensions and more: turn or slice any plant (still4, FOURTH); the rest of the mathematics comes when asked for.
export { FOURTH, still4 } from './dim/warp.js'
export const loadDimensions = () => import('./dim/index.js')
// Dishes made of what the plants bear (docs/KITCHEN.md), when asked for.
export const loadKitchen = () => import('./kitchen/index.js')
export { colourWord, ITEM_RARITY, itemOf, itemsEach, itemsOf, itemsWhere, KINDS as ITEM_KINDS, organsOf, plantOf, randomItem, tasteLine, TASTES, TEXTURES } from './pantry/index.js'
export { bodyOf, growItem } from './pantry/grow.js'
// An alien gorge or reef from one seed, as plain data: await loadGorge(), then growGorge({ seed, medium: 'air' | 'water' }). createGorge() in three.js draws it.
export const loadGorge = () => import('./gorge/index.js')
