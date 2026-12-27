// Sea shells from an alien beach: horns, fans, chambers, lanterns. Nobody lives in them. The engine is src/parts/shell-core.js (the spiral,
// the sheets and the cut colour edges) and src/parts/shell-pigment.js (how the pattern is laid); the shells are in shell-spiral, -valves and -forms.
// late: a bare seed or a world's own draw never lands on these (see registry.js).
import { defineFamily } from './registry.js'
import * as F from '../parts/shell-forms.js'
import * as W from '../parts/shell-spiral.js'
import * as V from '../parts/shell-valves.js'
import { grown, MATTER_NAMES } from '../parts/shell-habits.js'
import { LIVES } from './shell-lives.js'

/** Which shelves of the field guide each kind answers to (src/earth/tags.js). */
const S = 'bones-shells-moults', R = 'reef-shell-crawlers', G = 'ice-glass-iridescence', T = 'spirals-grids-tessellations'
export const SHELL_TAGS = {
  shsteeple: [S, T], shtentcone: [S, T], shconch: [S], shharp: [S], shcomb: [S], shfrond: [S], shpagoda: [S, T], shstair: [S, T], shsun: [S], shear: [S, G], shnest: [S, T],
  shfan: [S, G], shtidebowl: [R, S], shwing: [S], shthorn: [S], shnautilus: [S, T], shfernseam: [S, G, T], shcowrie: [S], shtusk: [S], shbraid: [S, T], shknot: [S, 'impossible-surfaces'], shglass: [S, G], shpenny: [R, S], shurchin: [R, S], shstack: [S],
}

// A shell does not breathe, beat, flinch or sway, and is made of nothing else unless somebody asks for it. Its light runs along the spiral.
const STILL = { breath: [0, 0], beat: [0, 0], throb: [0, 0], restless: [0, 0], wave: [0, 0], shy: [0, 0], coil: [0, 0], shut: [0, 0], sink: [0, 0], bristle: [0, 0], whole: [0, 0], veins: [0, 0], molten: [0, 0], frost: [0, 0], crystal: [0, 0], iridescence: [0, 0], bubbly: [0, 0], wet: [0, 0], fruit: [0, 0], run: [0.35, 0.7], ring: [0, 0], spark: [0, 0], dots: [0, 0], signal: [0.12, 0.35], train: [3, 8], sharp: [0, 0.4], tempo: [0.12, 0.3] }
const DIALS = {
  whorls: [2, 14, 6, 'Whorls', 'shape'], flare: [0, 1, 0.5, 'Flared lip', 'shape'], spines: [0, 1, 0.5, 'Spines', 'shape'], ribs: [0, 1, 0.5, 'Ribs', 'shape'], openness: [0, 1, 0.5, 'Openness', 'shape'],
  nacre: [0.3, 1, 0.7, 'Mother-of-pearl', 'cover'], glow: [0.45, 1, 0.7, 'Inner light', 'light'],
}
/** One kind of shell: every one has nacre and glow; `dials` names the others, a name or [name, min, max]. */
const shell = ({ dials = [], genes = {}, build, ...rest }) => {
  const g = {}; for (const d of [...dials, 'nacre', 'glow']) { const [k, lo, hi] = Array.isArray(d) ? d : [d], D = DIALS[k]; g[k] = lo === undefined ? D : [lo, hi, (lo + hi) / 2, D[3], D[4]] }
  // Two more dials choose instead of measuring: 0 leaves it to the seed.
  const life = LIVES[rest.id]; g.habit = [0, 0, 0, 'How it grew (0 its own)', 'shape', 0, life.habits.length]; g.stuff = [0, 0, 0, 'Made of (0 its own)', 'cover', 0, MATTER_NAMES.length]
  return defineFamily({ build: grown(build, life.habits, life), habitat: 'shell', late: true, water: true, form: { single: 1 }, skins: { plain: 1 }, genes: { ...STILL, ...g, ...genes }, releases: [], ...rest })
}

// ---- Shells that wind
shell({ id: 'shsteeple', poster: 110, name: 'Steepleshells', echo: 'turret shells and augers', height: [0.6, 2.6], build: W.steeple, dials: [['whorls', 8, 13], 'flare', 'ribs'], palettes: ['Deep lagoon', 'Cobalt fire', 'Copper dusk'], nouns: ['steeple', 'spire', 'turret', 'belfry', 'auger'],
  about: 'A tall tower of a dozen whorls, knobbed and corded, with a line of light wound into its seam. The light climbs from the mouth to the point, one slow pulse after another, as if the shell were humming.' })
shell({ id: 'shtentcone', poster: 103, name: 'Tentcloth cones', echo: 'textile cone shells', height: [0.3, 1.4], build: W.tentcone, dials: [['whorls', 8, 12], 'ribs'], palettes: ['Mango shade', 'Hot spring', 'Copper dusk'], nouns: ['cone', 'tent', 'cloth', 'pavilion', 'canvas'],
  about: 'A smooth heavy cone painted like cloth: pale tents of every size pitched over dark zigzags. The lip drew all of it one line at a time, so no two stretches repeat.' })
shell({ id: 'shconch', poster: 103, name: 'Dawn conches', echo: 'queen conches', height: [0.4, 1.8], build: W.conch, dials: [['whorls', 5, 7], 'flare', 'spines', 'ribs'], palettes: ['Coral noon', 'Ember reef', 'Salt rose'], nouns: ['conch', 'dawn', 'wing', 'trumpet', 'herald'],
  about: 'A crowned spire that ends in one enormous wing. The inside of the wing is flushed like a sky before sunrise, and the colour deepens down the throat to where the light is.' })
shell({ id: 'shharp', poster: 106, name: 'Harpshells', echo: 'harp shells', height: [0.35, 1.5], build: W.harp, dials: [['whorls', 4.5, 6], 'flare', 'ribs'], palettes: ['Salt rose', 'Bruised plum', 'Verdigris'], nouns: ['harp', 'lyre', 'string', 'chord', 'psalter'],
  about: 'A round body strung with polished ribs from crown to foot. Between one string and the next runs a script of dark waves, broken off wherever a rib was built.' })
shell({ id: 'shcomb', poster: 105, name: 'Combshells', echo: 'the Venus comb murex', height: [0.5, 2], build: W.comb, dials: [['whorls', 4.5, 6], 'spines', 'ribs'], palettes: ['Coral noon', 'Ember reef', 'Copper dusk'], nouns: ['comb', 'rake', 'bristle', 'fishbone', 'tine'],
  about: 'Three combs of long curved teeth set round a small striped body and down a canal as long as a sword. Each tooth is an open gutter with a spark in its point.' })
shell({ id: 'shfrond', poster: 104, name: 'Frondwhelks', echo: 'branched murex shells', height: [0.4, 1.8], build: W.frond, dials: [['whorls', 4.5, 6], 'spines', 'ribs'], palettes: ['Blood moon', 'Bruised plum', 'Toxic lime'], nouns: ['frond', 'flame', 'whelk', 'crest', 'plume'],
  about: 'Every time it stopped growing it put out a crest of curled leaves, hard as horn, and then went on. The body is corded in dark bands and the mouth is one deep, wet colour.' })
shell({ id: 'shpagoda', poster: 102, name: 'Pagodashells', echo: 'pagoda shells', height: [0.5, 2.6], build: W.pagoda, dials: [['whorls', 6, 9], 'flare', 'spines', 'ribs'], palettes: ['Jade smoke', 'Ultraviolet', 'Mango shade'], nouns: ['pagoda', 'temple', 'eave', 'storey', 'shrine'],
  about: 'A round tower with a roof over every storey. The eaves are thin, pointed and turned up at the corners, and lamplight lies along the wall under each one.' })
shell({ id: 'shstair', poster: 113, name: 'Stairshells', echo: 'precious wentletraps', height: [0.5, 2.4], build: W.stair, dials: [['whorls', 6, 9], 'flare', 'ribs', 'openness'], palettes: ['Night orchid', 'Void bloom', 'Deep lagoon'], nouns: ['stair', 'ladder', 'coil', 'flight', 'banister'],
  about: 'A coiled tube whose turns never touch. White blades hold them apart, one for each lip it ever had, like the steps of a spiral stair, and the tube between them shines.' })
shell({ id: 'shsun', poster: 105, name: 'Sunshells', echo: 'star turbans and sunburst shells', height: [0.5, 2], build: W.sun, dials: [['whorls', 6, 8], 'spines', 'ribs'], palettes: ['Sulphur vent', 'Mango shade', 'Ember reef'], nouns: ['sun', 'ray', 'corona', 'wheel', 'noon'],
  about: 'A low beaded spiral with long hollow rays all round it, standing on edge in the sand like a small sun that has come down for the night.' })
shell({ id: 'shear', poster: 104, name: 'Skylight ears', echo: 'abalones', height: [0.35, 1.4], build: W.ear, dials: ['ribs', 'openness'], palettes: ['Hot spring', 'Copper dusk', 'Deep lagoon'], nouns: ['ear', 'skylight', 'bowl', 'listener', 'window'],
  about: 'A wide shallow bowl of mother-of-pearl that opens in little more than one turn, with a row of round windows along its back. Whatever is behind it shows through them.' })
shell({ id: 'shnest', poster: 105, name: 'Motherwhorls', echo: 'turban shells with young riding on them', height: [0.5, 2.2], build: W.nest, dials: [['whorls', 4.5, 6], 'flare', 'spines', 'ribs'], palettes: ['Verdigris', 'Royal rot', 'Coral noon'], nouns: ['mother', 'brood', 'choir', 'nest', 'band'],
  about: 'A shell whose knobs went on growing. Each became a horn of its own, wound the same way as the mother, and they stand on her shoulder with their mouths open like a brass band.' })

// ---- Shells in two halves
shell({ id: 'shfan', poster: 104, name: 'Pearl fans', echo: 'scallops', height: [0.3, 1.4], build: V.fan, dials: ['ribs', 'openness'], palettes: ['Coral noon', 'Cobalt fire', 'Mango shade'], nouns: ['fan', 'scallop', 'pearl', 'jewel case', 'pilgrim'],
  about: 'Two ribbed fans on one hinge, open on a great lit pearl and a few that rolled away from it. The upper half rises and settles very slightly, as if asleep.' })
shell({ id: 'shtidebowl', poster: 107, name: 'Tidebowls', echo: 'giant clams', height: [0.5, 2.4], build: V.tidebowl, dials: ['ribs', 'spines', 'openness'], palettes: ['Deep lagoon', 'Sea glass', 'Hot spring'], nouns: ['bowl', 'basin', 'font', 'tide', 'cistern'],
  about: 'Two deep folded halves that fit like teeth, gaping round a pool the last tide left. A small garden has moved in: thin stems, each with one lit drop on its end.' })
shell({ id: 'shwing', poster: 103, name: 'Angelwings', echo: 'angelwing clams', height: [0.5, 2.4], build: V.wing, dials: ['ribs', 'spines', 'openness'], palettes: ['Pearl moth', 'Salt rose', 'Glacier vein'], nouns: ['angel', 'wing', 'pinion', 'feather', 'seraph'],
  about: 'Two long white halves set up on their hinge like a pair of wings about to beat. Every rib is scaled like a feather and runs out past the edge in a lit quill.' })
shell({ id: 'shthorn', poster: 110, name: 'Thornlocks', echo: 'thorny oysters', height: [0.35, 1.6], build: V.thorn, dials: ['ribs', 'spines', 'openness'], palettes: ['Blood moon', 'Sulphur vent', 'Ember reef'], nouns: ['thorn', 'lock', 'bramble', 'fist', 'furnace'],
  about: 'Almost shut, and armed all over with curved thorns, like a fire that turned to shell. The light it is keeping to itself leaks out along the lips.' })

// ---- Chambers, tubes, tests
shell({ id: 'shnautilus', poster: 104, name: 'Lantern nautiluses', echo: 'the chambered nautilus', height: [0.4, 2], build: F.nautilus, dials: [['whorls', 2.4, 3.2], 'ribs'], palettes: ['Hot spring', 'Cobalt fire', 'Ember reef'], nouns: ['nautilus', 'lantern', 'chamber', 'cloister', 'gallery'],
  about: 'Sawn down the middle by nobody. Every room it outgrew is still lit, each in its own colour, and one bright thread runs back through all the walls to the first and smallest.' })
shell({ id: 'shfernseam', poster: 106, name: 'Fernseams', echo: 'opal ammonites', height: [0.4, 2], build: F.fernseam, dials: [['whorls', 4, 5.5], 'spines', 'ribs'], palettes: ['Ultraviolet', 'Deep lagoon', 'Kelp forge'], nouns: ['ammonite', 'opal', 'fern', 'seam', 'ramshorn'],
  about: 'A ribbed coil worn down to the walls of its rooms. The seams between them fold like the edges of fern leaves, and every room is a different piece of opal.' })
shell({ id: 'shcowrie', poster: 103, name: 'Night eggs', echo: 'map and tiger cowries', height: [0.3, 1.2], build: F.cowrie, dials: ['ribs', 'openness'], palettes: ['Copper dusk', 'Sulphur vent', 'Night orchid'], nouns: ['egg', 'cowrie', 'grin', 'coin', 'lace'],
  about: 'Two polished eggs. One sits on the sand under a coat of dark lace. The other has rolled over, and between two rows of teeth there is a light on.' })
shell({ id: 'shtusk', poster: 102, name: 'Organ tusks', echo: 'tusk shells', height: [0.5, 2.4], build: F.tusk, dials: ['flare', 'ribs', 'openness'], palettes: ['Verdigris', 'Toxic lime', 'Jade smoke'], nouns: ['tusk', 'organ', 'pipe', 'reed', 'flute'],
  about: 'Hollow fluted tusks standing together like the pipes of an organ, banded where each winter stopped them. The mouths are open to the sky and lit from below.' })
shell({ id: 'shbraid', poster: 107, name: 'Troth horns', echo: 'worm shells', height: [0.7, 3], build: F.braid, dials: [['whorls', 3, 6], 'flare', 'ribs'], palettes: ['Cobalt fire', 'Copper dusk', 'Bruised plum'], nouns: ['troth', 'braid', 'pair', 'horn', 'vow'],
  about: 'Two shells that met when they were small and wound round each other all the way up. They are striped in different colours, and they open side by side.' })
shell({ id: 'shknot', poster: 105, name: 'Knotshells', echo: 'the knotted ammonite Nipponites', height: [0.4, 1.8], build: F.knot, dials: [['whorls', 2, 5], 'flare', 'ribs'], palettes: ['Kelp forge', 'Royal rot', 'Hot spring'], nouns: ['knot', 'tangle', 'riddle', 'meander', 'loop'],
  about: 'A ringed horn that forgot how to coil. It doubles back on itself again and again, like the seam of a ball, never touching, and comes out facing the way it went in.' })
shell({ id: 'shglass', poster: 101, name: 'Glass boats', echo: 'paper nautiluses', height: [0.4, 1.8], build: F.glass, dials: ['flare', 'spines', 'ribs'], palettes: ['Glacier vein', 'Sea glass', 'Void bloom'], nouns: ['boat', 'glass', 'bubble', 'sail', 'vessel'],
  about: 'Blown so thin that you see the far side through the near one. A double row of points runs round the keel, a thread of light winds up the middle, and a clutch of pearls rides in the hold.' })
shell({ id: 'shpenny', poster: 104, name: 'Moonpennies', echo: 'sand dollars and keyhole urchins', height: [0.35, 1.4], build: F.penny, dials: ['ribs', 'openness'], palettes: ['Bruised plum', 'Dust lily', 'Pearl moth'], nouns: ['penny', 'moon', 'dollar', 'coin', 'medal'],
  about: 'Thin discs left standing on edge in the sand. A flower is pricked into each in lit pin-holes, and slots go right through near the rim, with the day behind them.' })
shell({ id: 'shurchin', poster: 114, name: 'Lamp urchins', echo: 'the empty tests of sea urchins', height: [0.35, 1.6], build: F.urchin, dials: ['ribs', 'spines', 'openness'], palettes: ['Royal rot', 'Verdigris', 'Salt rose'], nouns: ['urchin', 'lamp', 'orb', 'thimble', 'globe'],
  about: 'An empty globe, bossed in rows from pole to pole. Hundreds of pin-holes run between the bosses in ribbons, and the light inside comes out of every one of them.' })
shell({ id: 'shstack', poster: 102, name: 'Cairn limpets', echo: 'limpets and slipper shells', height: [0.5, 2.4], build: F.stack, dials: [['whorls', 4, 7], 'spines', 'ribs', 'openness'], palettes: ['Hot spring', 'Mango shade', 'Dust lily'], nouns: ['cairn', 'stack', 'limpet', 'hat', 'pile'],
  about: 'Ridged caps that settled on one another for a hundred years, no two painted alike, until the pile began to lean. Light shows in the gaps, and through the keyhole in the topmost.' })
