import { defineFamily } from './registry.js'
import * as W from '../parts/shell-spiral.js'
import * as V from '../parts/shell-valves.js'
import * as F from '../parts/shell-forms.js'
const STILL = { breath: [0, 0], beat: [0, 0], throb: [0, 0], restless: [0, 0], wave: [0, 0], shy: [0, 0], coil: [0, 0], shut: [0, 0], sink: [0, 0], bristle: [0, 0], whole: [0, 0], veins: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], iridescence: [0, 0], bubbly: [0, 0], wet: [0, 0], fruit: [0, 0], run: [0.35, 0.7], ring: [0, 0], spark: [0, 0], dots: [0, 0], signal: [0.12, 0.35], train: [3, 8], sharp: [0, 0.4], tempo: [0.12, 0.3] }
const DIALS = { whorls: [2, 14, 6, 'Whorls', 'shape'], flare: [0, 1, 0.5, 'Flared lip', 'shape'], spines: [0, 1, 0.5, 'Spines', 'shape'], ribs: [0, 1, 0.5, 'Ribs', 'shape'], nacre: [0.3, 1, 0.7, 'Mother-of-pearl', 'cover'], glow: [0.3, 1, 0.65, 'Inner light', 'light'], openness: [0, 1, 0.5, 'Openness', 'shape'] }
// The seed each kind is shown with.
const POSTERS = { shsteeple: 110, shtentcone: 103, shconch: 103, shharp: 106, shcomb: 105, shfrond: 104, shpagoda: 102, shstair: 113, shsun: 105, shear: 104, shnest: 105, shfan: 104, shtidebowl: 107, shwing: 103, shthorn: 110, shnautilus: 104, shfernseam: 106, shcowrie: 103, shtusk: 102, shbraid: 107, shknot: 105, shglass: 101, shpenny: 104, shurchin: 114, shstack: 102 }
const shell = ({ id, dials = {}, genes = {}, poster = POSTERS[id], ...rest }) => { const g = {}; for (const [k, v] of Object.entries({ nacre: 1, glow: 1, ...dials })) { const D = DIALS[k]; g[k] = v === 1 ? D : [v[0], v[1], (v[0] + v[1]) / 2, D[3], D[4]] } return defineFamily({ id, habitat: 'shell', late: true, water: true, poster, form: { single: 1 }, skins: { plain: 1 }, genes: { ...STILL, ...g, ...genes }, releases: [], ...rest }) }
shell({ id: 'shsteeple', name: 'Steepleshells', height: [0.6, 2.6], build: W.steeple, dials: { whorls: [8, 13], flare: 1, ribs: 1 }, palettes: ['Deep lagoon', 'Cobalt fire', 'Copper dusk'] })
shell({ id: 'shtentcone', name: 'Tentcloth cones', height: [0.3, 1.4], build: W.tentcone, dials: { whorls: [8, 12], ribs: 1 }, palettes: ['Mango shade', 'Hot spring', 'Copper dusk'] })
shell({ id: 'shconch', name: 'Dawn conches', height: [0.4, 1.8], build: W.conch, dials: { whorls: [5, 7], flare: 1, spines: 1, ribs: 1 }, palettes: ['Coral noon', 'Ember reef', 'Salt rose'] })
shell({ id: 'shharp', name: 'Harpshells', height: [0.35, 1.5], build: W.harp, dials: { whorls: [4.5, 6], flare: 1, ribs: 1 }, palettes: ['Salt rose', 'Bruised plum', 'Verdigris'] })
shell({ id: 'shcomb', name: 'Combshells', height: [0.5, 2], build: W.comb, dials: { whorls: [4.5, 6], spines: 1, ribs: 1 }, palettes: ['Coral noon', 'Ember reef', 'Copper dusk'] })
shell({ id: 'shfrond', name: 'Frondwhelks', height: [0.4, 1.8], build: W.frond, dials: { whorls: [4.5, 6], spines: 1, ribs: 1 }, palettes: ['Blood moon', 'Bruised plum', 'Toxic lime'] })
shell({ id: 'shpagoda', name: 'Pagodashells', height: [0.5, 2.6], build: W.pagoda, dials: { whorls: [6, 9], flare: 1, spines: 1, ribs: 1 }, palettes: ['Jade smoke', 'Ultraviolet', 'Mango shade'] })
shell({ id: 'shstair', name: 'Stairshells', height: [0.5, 2.4], build: W.stair, dials: { whorls: [6, 9], flare: 1, ribs: 1, openness: 1 }, palettes: ['Night orchid', 'Void bloom', 'Deep lagoon'] })
shell({ id: 'shsun', name: 'Sunshells', height: [0.5, 2], build: W.sun, dials: { whorls: [6, 8], spines: 1, ribs: 1 }, palettes: ['Sulphur vent', 'Mango shade', 'Ember reef'] })
shell({ id: 'shear', name: 'Skylight ears', height: [0.35, 1.4], build: W.ear, dials: { ribs: 1, openness: 1 }, palettes: ['Hot spring', 'Copper dusk', 'Deep lagoon'] })
shell({ id: 'shnest', name: 'Motherwhorls', height: [0.5, 2.2], build: W.nest, dials: { whorls: [4.5, 6], flare: 1, spines: 1, ribs: 1 }, palettes: ['Verdigris', 'Royal rot', 'Coral noon'] })
shell({ id: 'shfan', name: 'Pearl fans', height: [0.3, 1.4], build: V.fan, dials: { ribs: 1, openness: 1 }, palettes: ['Coral noon', 'Cobalt fire', 'Mango shade'] })
shell({ id: 'shtidebowl', name: 'Tidebowls', height: [0.5, 2.4], build: V.tidebowl, dials: { ribs: 1, spines: 1, openness: 1 }, palettes: ['Deep lagoon', 'Sea glass', 'Hot spring'] })
shell({ id: 'shwing', name: 'Angelwings', height: [0.5, 2.4], build: V.wing, dials: { ribs: 1, spines: 1, openness: 1 }, palettes: ['Pearl moth', 'Salt rose', 'Glacier vein'] })
shell({ id: 'shthorn', name: 'Thornlocks', height: [0.35, 1.6], build: V.thorn, dials: { ribs: 1, spines: 1, openness: 1 }, palettes: ['Blood moon', 'Sulphur vent', 'Ember reef'] })
shell({ id: 'shnautilus', name: 'Lantern nautiluses', height: [0.4, 2], build: F.nautilus, dials: { whorls: [2.4, 3.2], ribs: 1 }, palettes: ['Hot spring', 'Cobalt fire', 'Ember reef'] })
shell({ id: 'shfernseam', name: 'Fernseams', height: [0.4, 2], build: F.fernseam, dials: { whorls: [4, 5.5], spines: 1, ribs: 1 }, palettes: ['Ultraviolet', 'Deep lagoon', 'Kelp forge'] })
shell({ id: 'shcowrie', name: 'Night eggs', height: [0.3, 1.2], build: F.cowrie, dials: { ribs: 1, openness: 1 }, palettes: ['Copper dusk', 'Sulphur vent', 'Night orchid'] })
shell({ id: 'shtusk', name: 'Organ tusks', height: [0.5, 2.4], build: F.tusk, dials: { flare: 1, ribs: 1, openness: 1 }, palettes: ['Verdigris', 'Toxic lime', 'Jade smoke'] })
shell({ id: 'shbraid', name: 'Troth horns', height: [0.7, 3], build: F.braid, dials: { whorls: [3, 6], flare: 1, ribs: 1 }, palettes: ['Cobalt fire', 'Copper dusk', 'Bruised plum'] })
shell({ id: 'shknot', name: 'Knotshells', height: [0.4, 1.8], build: F.knot, dials: { whorls: [2, 5], flare: 1, ribs: 1 }, palettes: ['Kelp forge', 'Royal rot', 'Hot spring'] })
shell({ id: 'shglass', name: 'Glass boats', height: [0.4, 1.8], build: F.glass, dials: { flare: 1, spines: 1, ribs: 1 }, palettes: ['Glacier vein', 'Sea glass', 'Void bloom'] })
shell({ id: 'shpenny', name: 'Moonpennies', height: [0.35, 1.4], build: F.penny, dials: { ribs: 1, openness: 1 }, palettes: ['Bruised plum', 'Dust lily', 'Pearl moth'] })
shell({ id: 'shurchin', name: 'Lamp urchins', height: [0.35, 1.6], build: F.urchin, dials: { ribs: 1, spines: 1, openness: 1 }, palettes: ['Royal rot', 'Verdigris', 'Salt rose'] })
shell({ id: 'shstack', name: 'Cairn limpets', height: [0.5, 2.4], build: F.stack, dials: { whorls: [4, 7], spines: 1, ribs: 1, openness: 1 }, palettes: ['Hot spring', 'Mango shade', 'Dust lily'] })
