// Sixteen liquids a plant can bleed, as numbers. The first block of each is physics you could look up (water, honey and mercury are
// real; lava runs a little thinner than Hawaii's so that it moves while you watch). `shape` is how it looks when a plant this size
// bleeds it, in beads: one bead is the radius of a water drop on that plant, see beadOf().
//
// viscosity Pa s · tension N/m (surface tension) · density kg/m3 · yield Pa: a heap lower than this holds its shape · string 0..1 how far
// it draws out before it parts · clarity 0 opaque .. 1 glass · gloss 0..1 · sheen 0..1 thin-film oil colours · glow 0..1 · metal 0..1
// evaporate share lost per minute · soak share the ground drinks per minute · corrosion 0..1 · stick 0..1 · slip 0..1 · heat degrees C above
// its surroundings · mixes: what it dissolves in (liquids of one kind mix, others float or sink by density) · does: what it does to who
// steps in it · ground, near: in words, what it does to the soil and to its neighbours · set: how a wound closes, clot: after how many seconds
const L = {}
const liquid = (id, name, say, body, shape, colour) => { L[id] = { id, name, say, yield: 0, string: 0, clarity: 0, gloss: 0.9, sheen: 0, glow: 0, metal: 0, evaporate: 0, soak: 0.3, corrosion: 0, stick: 0, slip: 0, heat: 0, mixes: 'water', does: [], ground: 'wets it', near: 'nothing', set: 'dry', clot: 12, ...body, shape: { bead: 1, film: 0.12, runs: 3, width: 0.8, head: 1.2, rest: 0.35, rough: 0.35, ...shape }, colour } }
// colour: { L: [darkest, lightest], C: [least, most], h: a hue it always leans to or null for the plant's own, pull: how hard }
liquid('water', 'Water', 'Runs fast, splits, falls in quick beads and lies flat as a mirror.',
  { viscosity: 0.001, tension: 0.072, density: 1000, clarity: 0.95, gloss: 1, evaporate: 0.9, soak: 0.9, slip: 0.25, does: ['feed'], ground: 'wets it, and moss greens there', near: 'they drink it', set: 'dry', clot: 9 },
  { bead: 0.85, film: 0.07, runs: 5, width: 0.5, head: 1, rest: 0.4, rough: 0.35, splash: 1, ripple: 1, beads: 1 }, { L: [0.78, 0.9], C: [0.015, 0.05], h: 215, pull: 0.6 })
liquid('sap', 'Clear sap', 'Creeps, hangs in clear beads and sets hard as gems.',
  { viscosity: 0.9, tension: 0.055, density: 1200, string: 0.3, clarity: 0.8, evaporate: 0.1, soak: 0.1, stick: 0.5, does: ['stick'], ground: 'glues litter together', near: 'seals their wounds too', set: 'crystal', clot: 15 },
  { bead: 1.15, film: 0.16, runs: 3, width: 0.62, head: 1.35, rest: 0.8, rough: 0.2, pearls: 1 }, { L: [0.72, 0.86], C: [0.08, 0.17], h: 72, pull: 0.45 })
liquid('latex', 'Milky latex', 'White and thick. It skins over, wrinkles and stops as rubber stalactites.',
  { viscosity: 0.4, tension: 0.045, density: 980, yield: 2, string: 0.2, gloss: 0.55, evaporate: 0.05, soak: 0.05, stick: 0.7, does: ['stick'], ground: 'dries to a rubber skin', near: 'gums up what bites them', set: 'skin', clot: 7 },
  { bead: 1.2, film: 0.3, runs: 3, width: 0.95, head: 1.15, rest: 0.6, rough: 0.3, icicle: 1 }, { L: [0.9, 0.96], C: [0.012, 0.05], h: null, pull: 0 })
liquid('haem', 'Haem sap', 'Carries breath the way blood does, so it comes in beats and dries dark at the edges.',
  { viscosity: 0.006, tension: 0.058, density: 1060, clarity: 0.3, gloss: 0.95, evaporate: 0.25, soak: 0.4, does: ['feed', 'stain'], ground: 'stains it, and roots turn towards it', near: 'they taste it and raise the alarm', set: 'clot', clot: 10 },
  { bead: 1, film: 0.14, runs: 4, width: 0.62, head: 1.15, rest: 0.42, rough: 0.35, splash: 0.7, ripple: 0.5, pulse: 1 }, { L: [0.42, 0.66], C: [0.14, 0.22], h: null, pull: 0 })
liquid('oil', 'Oil', 'A thin, wide, slippery sheet with rainbows in it. It spreads and spreads.',
  { viscosity: 0.12, tension: 0.031, density: 870, clarity: 0.6, gloss: 1, sheen: 1, evaporate: 0.02, soak: 0.15, slip: 1, mixes: 'oil', does: ['slip', 'ignite'], ground: 'seals it: water beads on top', near: 'feeds a fire', set: 'dry', clot: 16 },
  { bead: 1.05, film: 0.1, runs: 2, width: 1.7, head: 0.45, rest: 0.13, rough: 0.12, splash: 0.15 }, { L: [0.5, 0.72], C: [0.07, 0.14], h: 88, pull: 0.55 })
liquid('acid', 'Acid', 'Thin and restless. It fizzes, smokes and eats a pit where it lands.',
  { viscosity: 0.0015, tension: 0.06, density: 1350, clarity: 0.7, gloss: 1, glow: 0.45, evaporate: 0.6, soak: 0.3, corrosion: 1, does: ['burn'], ground: 'eats a pit', near: 'burns their leaves', set: 'dry', clot: 9 },
  { bead: 0.8, film: 0.1, runs: 4, width: 0.6, head: 0.95, rest: 0.3, rough: 0.55, splash: 0.6, fizz: 1, smoke: 0.6 }, { L: [0.82, 0.92], C: [0.17, 0.23], h: 118, pull: 0.7 })
liquid('slime', 'Slime', 'Hangs in long elastic strings that stretch, bounce back and stretch again.',
  { viscosity: 6, tension: 0.05, density: 1020, yield: 5, string: 0.9, clarity: 0.6, gloss: 1, evaporate: 0.15, soak: 0.1, stick: 0.45, slip: 0.7, does: ['slip', 'stick'], ground: 'keeps it wet for days', near: 'they share it and stay moist', set: 'skin', clot: 18 },
  { bead: 1.25, film: 0.3, runs: 3, width: 1, head: 1.35, rest: 0.75, rough: 0.35, bounce: 1, web: 1 }, { L: [0.72, 0.86], C: [0.13, 0.2], h: 135, pull: 0.4 })
liquid('goop', 'Goop', 'Fat, heavy lobes that glug out one after another and slump into folds.',
  { viscosity: 40, tension: 0.05, density: 1250, yield: 25, string: 0.35, clarity: 0.12, gloss: 0.85, evaporate: 0.02, soak: 0.02, stick: 0.8, does: ['stick'], ground: 'smothers it', near: 'swallows seedlings', set: 'skin', clot: 20 },
  { bead: 2, film: 0.55, runs: 1, width: 1.35, head: 1.5, rest: 1.5, rough: 0.2, glug: 1 }, { L: [0.6, 0.76], C: [0.16, 0.22], h: null, pull: 0 })
liquid('jelly', 'Jelly', 'Never runs. It swells out, drops off in lumps and lies there wobbling.',
  { viscosity: 200, tension: 0.06, density: 1030, yield: 160, clarity: 0.72, gloss: 0.95, evaporate: 0.04, soak: 0, stick: 0.2, does: ['feed'], ground: 'sits on top', near: 'creatures come for it', set: 'skin', clot: 14 },
  { bead: 2.1, film: 0, runs: 1, width: 1.3, head: 1.6, rest: 3, hold: 1, wobble: 1 }, { L: [0.68, 0.8], C: [0.15, 0.21], h: null, pull: 0 })
liquid('honey', 'Honey', 'One long golden thread, all the way down, that coils on itself like rope.',
  { viscosity: 12, tension: 0.055, density: 1420, string: 1, clarity: 0.75, gloss: 1, evaporate: 0.01, soak: 0.05, stick: 0.95, does: ['stick', 'feed', 'heal'], ground: 'feeds what lives in it', near: 'calls every visitor', set: 'crystal', clot: 24 },
  { bead: 1.35, film: 0.3, runs: 2, width: 0.85, head: 1.5, rest: 1.05, rough: 0.1, stream: 1, coil: 1 }, { L: [0.68, 0.8], C: [0.15, 0.18], h: 68, pull: 0.85 })
liquid('tar', 'Tar', 'Black, slow and heavy. It sags for a long time, and gas swells it into bubbles.',
  { viscosity: 300, tension: 0.035, density: 1150, string: 0.8, clarity: 0, gloss: 1, sheen: 0.12, evaporate: 0, soak: 0.02, stick: 1, mixes: 'oil', does: ['stick', 'ignite'], ground: 'seals it', near: 'smothers roots', set: 'skin', clot: 30 },
  { bead: 1.6, film: 0.5, runs: 1, width: 1, head: 1.75, rest: 1.2, rough: 0.15, blister: 1 }, { L: [0.12, 0.17], C: [0.01, 0.04], h: 300, pull: 0.3 })
liquid('metal', 'Liquid metal', 'Leaves no trail. It rolls off in perfect mirror balls that run together.',
  { viscosity: 0.002, tension: 0.53, density: 6400, gloss: 1, metal: 1, soak: 0, slip: 0.35, mixes: 'metal', does: ['shock', 'poison'], ground: 'never wets it', near: 'carries a charge between them', set: 'skin', clot: 10 },
  { bead: 1.15, film: 0, runs: 4, width: 1, head: 1, rest: 3, hold: 1, roll: 1 }, { L: [0.8, 0.88], C: [0.004, 0.05], h: null, pull: 0 })
liquid('lava', 'Living lava', 'White hot where it breaks through, black where it has cooled, and always creeping.',
  { viscosity: 120, tension: 0.35, density: 2600, yield: 30, string: 0.3, gloss: 0.35, glow: 1, soak: 0, corrosion: 0.7, stick: 0.3, heat: 900, mixes: 'melt', does: ['burn', 'ignite'], ground: 'bakes it to glass', near: 'scorches them', set: 'crust', clot: 22 },
  { bead: 1.5, film: 0.5, runs: 2, width: 1.05, head: 1.45, rest: 1.35, rough: 0.35, crust: 1, smoke: 0.35, ember: 1 }, { L: [0.68, 0.76], C: [0.19, 0.22], h: 42, pull: 0.9 })
liquid('plasma', 'Plasma', 'Lighter than air. It climbs the plant as threads of light and lifts off the tips.',
  { viscosity: 0.0002, tension: 0.01, density: 0.2, clarity: 0.85, gloss: 0.2, glow: 1, evaporate: 60, soak: 0, corrosion: 0.2, heat: 300, mixes: 'gas', does: ['shock', 'ignite'], ground: 'never reaches it', near: 'jumps to the next plant', set: 'crust', clot: 11 },
  { bead: 0.95, film: 0.16, runs: 5, width: 0.42, head: 1.1, rest: 0, rise: 1, haze: 1 }, { L: [0.8, 0.88], C: [0.12, 0.19], h: null, pull: 0 })
liquid('ink', 'Ink', 'Thin as water and black as night. It feathers out through the soil in fine fingers.',
  { viscosity: 0.002, tension: 0.04, density: 1040, gloss: 0.85, sheen: 0.25, evaporate: 0.5, soak: 0.6, does: ['stain', 'poison'], ground: 'dyes it for good', near: 'hides them from the light', set: 'dry', clot: 11 },
  { bead: 0.8, film: 0.12, runs: 5, width: 0.5, head: 1, rest: 0.16, rough: 1.6, splash: 0.5, feather: 1 }, { L: [0.16, 0.24], C: [0.05, 0.12], h: 285, pull: 0.35 })
liquid('froth', 'Spore milk', 'Comes out as liquid and swells into froth, bubble on bubble, with spores drifting off it.',
  { viscosity: 0.02, tension: 0.03, density: 300, yield: 8, clarity: 0.15, gloss: 0.7, evaporate: 1.2, soak: 0.3, stick: 0.1, does: ['seed'], ground: 'sows it', near: 'dusts them with young', set: 'dry', clot: 13 },
  { bead: 1.15, film: 0.4, runs: 2, width: 1.05, head: 1.35, rest: 1.7, rough: 0.3, foam: 1, spores: 1 }, { L: [0.9, 0.96], C: [0.015, 0.06], h: null, pull: 0 })

export const LIQUIDS = L
export const LIQUID_IDS = Object.keys(L)
/** The liquid of that name, or the object itself if you made your own (spread one of LIQUIDS and change it). */
export const liquidOf = l => typeof l === 'string' ? L[l] ?? (() => { throw new Error(`No liquid called "${l}". Liquids: ${LIQUID_IDS.join(', ')}`) })() : l

/** Radius of one water drop on a plant this large, metres. Real drops are 3 mm whatever the plant; on a tree nobody would see them, so they grow with it. */
export const beadOf = size => 0.0095 * Math.max(size, 1e-3) ** 0.85
/** How fast a liquid runs down a wall, in plant sizes a second. Real films span a million to one; the power keeps the order and squeezes it
 *  into what an eye will wait for: water crosses the plant in two seconds, tar in a minute. */
export const speedOf = (l, gravity = 1) => { l = liquidOf(l); const v = 0.5 * (l.viscosity / 0.001 / Math.min(1.6, Math.max(0.6, l.density / 1000))) ** -0.27 * Math.max(0.05, gravity) ** 0.4; return Math.min(0.75, v) }
/** Two liquids meet: { how: 'mixes' | 'floats' | 'sinks' | 'reacts', top (which one ends up above, when they part), makes, say }. a is poured onto b. */
export function meet(a, b) {
  a = liquidOf(a); b = liquidOf(b); const hot = a.heat > 200 ? a : b.heat > 200 ? b : null, other = hot === a ? b : a, sour = a.corrosion > 0.8 ? a : b.corrosion > 0.8 ? b : null, foe = sour === a ? b : a
  if (hot && other !== hot && other.heat < 200) return other.does.includes('ignite') ? { how: 'reacts', makes: 'fire', say: `${other.name} catches fire.` } : { how: 'reacts', makes: 'steam', say: `${hot.name} sets with a crust and ${other.name.toLowerCase()} goes up as steam.` }
  if (sour && foe !== sour && foe.metal) return { how: 'reacts', makes: 'gas', say: `${foe.name} fizzes away in ${sour.name.toLowerCase()}.` }
  if (sour && foe.id === 'latex') return { how: 'reacts', makes: 'curd', say: 'Latex curdles in acid.' }
  if (a.mixes === b.mixes) return { how: 'mixes', makes: a.viscosity > b.viscosity ? a.id : b.id, say: `${a.name} and ${b.name.toLowerCase()} mix.` }
  const top = a.density < b.density ? a : b; return { how: top === a ? 'floats' : 'sinks', top: top.id, say: `${top.name} floats on ${(top === a ? b : a).name.toLowerCase()}.` }
}
