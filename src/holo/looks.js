// The hologram looks, as plain data: no three.js here. Each look is one idea about how light could draw a thing, not one more colour.
//
//   shape   what the light is drawn on: 'skin' the plant's own surface, 'cage' a coarser copy whose real edges can be drawn,
//           'points' dots taken from the surface, 'voxels' little cubes (src/holo/geometry.js makes the last three)
//   layers  what is drawn, in order. 'inside': the far side, faint, at this strength. 'depth': nothing to see, but what lies behind
//           the front is hidden from here on, so limbs do not turn into mush. 'face': the picture. 'real': the plant itself.
//           'line': an ink line that many pixels wide round every limb. 'hull': the same behind it all, a border round the whole.
//           Any may carry shift (pixels sideways), late (seconds in the past), grow (metres per metre of height, outward), tint.
//   paint   the picture, from large to fine: [name, numbers]. The names are the painters in src/three/holo-paint.js.
//   cover   how much of what is behind is dimmed, 0..1: light alone cannot be seen against a bright sky
//   emit    how much of it counts as light, for scenes that bloom, 0..1 (1): paper, foil and gold do not glow
//   enter   how it appears: rise (a plane climbs), grow (along the stems from the root), cells (in flakes), drop (piece by piece)
//   glitch  how hard its rare bursts are, 0 none. See burst() below for how rare.
//   own     it keeps its own colours; the others take the colour of the plant (holoOf)
//   base    what it stands on: { ring | grid | dial, cone } or null
//   flat    what a file that cannot run a shader gets instead (src/holo/bake.js)

import { PALETTES } from '../core/palette.js'

const L = (id, name, about, x) => ({ id, name, about, shape: 'skin', layers: [{ depth: 1 }, { face: 1 }], cover: 0.35, enter: 'rise', glitch: 0, own: false, base: null, flat: { rim: 1, fill: 0.12, alpha: 0.45 }, ...x })

export const LOOKS = [
  L('projection', 'Projection', 'A projector on the floor throws it into the air', {
    color: '#6fc6ff', accent: '#ffd9a8', deep: '#0a2a52', layers: [{ inside: 0.2 }, { depth: 1 }, { face: 1 }], cover: 0.4, glitch: 0.5, base: { ring: 1, cone: 1 },
    paint: [['form', { low: 0.05, high: 0.42 }], ['raster', { px: 4, dark: 0.5 }], ['sweep', { every: 7, wide: 0.05, gain: 0.7 }], ['rim', { power: 2.4, gain: 1.25 }]],
  }),
  L('genome', 'Genome rain', 'Its own genes run down it, letter by letter', {
    color: '#7dffb0', accent: '#f4fff0', deep: '#04231a', cover: 0.72, enter: 'cells', base: { grid: 1 },
    paint: [['form', { low: 0.03, high: 0.12 }], ['letters', { px: 13, fall: 0.35, gain: 1.7 }], ['rim', { power: 3, gain: 0.7 }]], flat: { rim: 0.6, fill: 0.25, alpha: 0.8 },
  }),
  L('lattice', 'Lattice', 'Only its corners and edges, with signals running along them', {
    shape: 'cage', panes: 2400, color: '#8fb8ff', accent: '#ffcf6b', deep: '#0b1238', layers: [{ inside: 0.3 }, { depth: 1 }, { face: 1 }], cover: 0.3, enter: 'grow', base: { ring: 1 },
    paint: [['panes', { fill: 0.05, spread: 0.07 }], ['edges', { width: 1.2, gain: 0.85, dots: 3.2 }], ['pulses', { gain: 1.6 }]],
  }),
  L('slices', 'Slices', 'Cut into thin sheets that float over each other', {
    color: '#ff9d6e', accent: '#ffe9c4', deep: '#3a0d2e', cover: 0.7, enter: 'rise', base: { dial: 1 },
    paint: [['sheets', { count: 40, thick: 0.46 }]], flat: { rim: 0.5, fill: 0.5, alpha: 0.85, bands: 40 },
  }),
  L('points', 'Point cloud', 'A cloud of measured points, coloured by how near they are', {
    shape: 'points', color: '#ffb45e', accent: '#fff3d6', deep: '#3f5bff', layers: [{ face: 1 }], cover: 0.6, enter: 'cells', points: 26000, base: { grid: 1 },
    paint: [['spots', { px: 1.75 }]],
  }),
  L('xray', 'X-ray', 'Sap paths, bones of light and a beating heart, seen right through', {
    color: '#a9d4ff', accent: '#ff5a4d', deep: '#0a1a33', layers: [{ face: 1 }], cover: 0.1, enter: 'grow',
    paint: [['film', { edge: 0.62, core: 0.6 }], ['sap', { gain: 1.9 }], ['heart', { gain: 3.4 }]], flat: { rim: 0.9, fill: 0.08, alpha: 0.3 },
  }),
  L('blueprint', 'Blueprint', 'A drawing of itself, measured and labelled', {
    color: '#eaf4ff', accent: '#ffd166', deep: '#0b3390', emit: 0.25, layers: [{ depth: 1 }, { face: 1 }, { line: 1.3 }], cover: 0.86, enter: 'rise', own: true, base: { grid: 1 }, callouts: true,
    paint: [['paper', { cover: 0.9 }], ['hatch', { px: 7 }], ['outline', { width: 0.16, gain: 0.9 }]], flat: { rim: 1, fill: 0.35, alpha: 0.9 },
  }),
  L('ghost', 'Ghost', 'Hardly there: it only bends the light behind it', {
    color: '#e6f2ff', accent: '#c9b8ff', deep: '#8fa9c9', layers: [{ depth: 1 }, { face: 1 }], cover: 1, enter: 'cells',
    paint: [['refract', { bend: 0.05, veil: 0.1 }], ['rim', { power: 2.6, gain: 0.8 }], ['breath', { gain: 0.3 }]], flat: { rim: 0.8, fill: 0.03, alpha: 0.2 },
  }),
  L('sticker', 'Foil sticker', 'Punched out of rainbow foil, with a white border', {
    color: '#ffffff', accent: '#ffe08a', deep: '#5a4a86', emit: 0.12, layers: [{ hull: 4.5 }, { depth: 1 }, { face: 1 }], cover: 1, own: true, enter: 'cells',
    paint: [['foil', { bands: 2.2, keep: 0.55 }], ['stars', { cells: 46, gain: 1.4 }]], flat: { rim: 0.4, fill: 0.9, alpha: 1, rainbow: 1 },
  }),
  L('security', 'Security foil', 'One picture from the left, another from the right', {
    color: '#c7ffe6', accent: '#ff9ee8', deep: '#1c2230', cover: 0.96, own: true, emit: 0.35,
    paint: [['grating', { rings: 26, waves: 9, turn: 5 }], ['rim', { power: 3.5, gain: 0.45 }]], flat: { rim: 0.4, fill: 0.7, alpha: 1, rainbow: 1 },
  }),
  L('broken', 'Broken signal', 'A bad line: the picture tears and its colours part', {
    color: '#dfe9ff', accent: '#ff3d6e', deep: '#1b1430', layers: [{ depth: 1 }, { face: 0.75, shift: -3.2, tint: [0.1, 0.75, 1] }, { face: 0.75, shift: 3.2, tint: [1, 0.12, 0.3] }, { face: 0.7 }], cover: 0.35, glitch: 1.6, enter: 'cells',
    paint: [['form', { low: 0.02, high: 0.5 }], ['raster', { px: 5, dark: 0.7 }], ['blocks', { rows: 30 }], ['rim', { power: 2, gain: 0.8 }]],
  }),
  L('ember', 'Ember and ash', 'Burnt through, and still glowing where the fire eats', {
    color: '#ff7a1f', accent: '#ffe08a', deep: '#171316', layers: [{ depth: 1 }, { face: 1 }], cover: 0.95, own: true, enter: 'cells', holes: true,
    paint: [['ash', { gain: 2.4 }]], extra: 'rising', flat: { rim: 0.8, fill: 0.2, alpha: 0.95 },
  }),
  L('frost', 'Frost light', 'Needles of ice light, grown from every edge', {
    color: '#bfe6ff', accent: '#b79bff', deep: '#0d2550', cover: 0.62, enter: 'grow',
    paint: [['form', { low: 0.03, high: 0.17 }], ['needles', { gain: 0.95 }], ['stars', { cells: 60, gain: 1.1 }], ['rim', { power: 1.8, gain: 0.6 }]], flat: { rim: 1, fill: 0.3, alpha: 0.75 },
  }),
  L('map', 'Survey map', 'Height lines and tints, like a map of a mountain', {
    color: '#2c3a36', accent: '#c4552d', deep: '#efe6cf', cover: 0.97, own: true, emit: 0, base: { grid: 1 },
    paint: [['terrain', { step: 0.02, major: 5 }]], flat: { rim: 0, fill: 1, alpha: 1, bands: 12 },
  }),
  L('sonar', 'Sonar', 'Dark, until a pulse from the root shows what is there', {
    color: '#58f0d2', accent: '#eafff8', deep: '#03201f', layers: [{ inside: 0.15 }, { depth: 1 }, { face: 1 }], cover: 0.66, enter: 'grow', base: { ring: 1, waves: 1 },
    paint: [['form', { low: 0.02, high: 0.1 }], ['pings', { every: 4.2, gain: 1.5, px: 7 }], ['rim', { power: 3, gain: 0.4 }]], flat: { rim: 0.8, fill: 0.15, alpha: 0.7, bands: 8 },
  }),
  L('voxel', 'Voxels', 'Stacked out of small blocks of light', {
    shape: 'voxels', color: '#7ad0ff', accent: '#ff8fd0', deep: '#1a1250', cover: 0.85, enter: 'drop', base: { grid: 1 }, blocks: 40,
    paint: [['bricks', { edge: 1.1 }]], flat: { rim: 0, fill: 1, alpha: 1 },
  }),
  L('ink', 'Ink in water', 'Light let go into still water, and still spreading', {
    color: '#8a6bff', accent: '#ff7ac0', deep: '#140a3a', layers: [{ face: 0.34, grow: 0.05 }, { face: 0.5, grow: 0.022 }, { depth: 1 }, { face: 1 }], cover: 0.45, enter: 'cells',
    paint: [['wisps', { scale: 5, gain: 1.15 }]], flat: { rim: 0.4, fill: 0.5, alpha: 0.6 },
  }),
  L('stained', 'Stained glass', 'Panes in its own colours, held in lead, with the sun behind', {
    shape: 'cage', color: '#ffd9a0', accent: '#7fd6ff', deep: '#07070c', cover: 0.9, enter: 'drop', panes: 900,
    paint: [['glass', { gain: 1.5, lead: 2.6 }]], flat: { rim: 0, fill: 1, alpha: 0.8 },
  }),
  L('echo', 'Time echo', 'Where it is, and where it was a moment ago', {
    color: '#9fe0ff', accent: '#ff8ad8', deep: '#141a4a', layers: [{ face: 0.26, late: 1.5, tint: [1, 0.35, 0.8], drift: 3 }, { face: 0.36, late: 1, tint: [0.75, 0.5, 1], drift: 2 }, { face: 0.5, late: 0.5, tint: [0.45, 0.75, 1], drift: 1 }, { depth: 1 }, { face: 1 }], cover: 0.3, enter: 'grow',
    paint: [['form', { low: 0.04, high: 0.4 }], ['rim', { power: 1.7, gain: 1.1 }]],
  }),
  L('scan', 'Bio scan', 'A plane of light passes: alive below it, measured above it', {
    color: '#79ffe1', accent: '#ffffff', deep: '#06262b', layers: [{ real: 1 }, { depth: 1 }, { face: 1 }], cover: 0.5, base: { dial: 1 }, scan: { every: 11 },
    paint: [['form', { low: 0.03, high: 0.2 }], ['mesh', { px: 15, gain: 0.7 }], ['rim', { power: 2.4, gain: 0.8 }], ['plane', { gain: 2.2 }]],
  }),
  L('solid', 'Solid light', 'Light gone hard: white inside, colour where it ends', {
    color: '#ff5fb0', accent: '#fff6fb', deep: '#6a1bff', emit: 0.55, layers: [{ hull: 3.6, soft: 1 }, { depth: 1 }, { face: 1 }], cover: 0.98, enter: 'grow', base: { ring: 1 },
    paint: [['core', { white: 0.8 }]], flat: { rim: 0.2, fill: 1, alpha: 1 },
  }),
  L('dark', 'Dark hologram', 'Made of shadow, for bright places: it takes light away', {
    color: '#ff8a4c', accent: '#8fe9ff', deep: '#0b0d18', emit: 0.6, layers: [{ depth: 1 }, { face: 1 }, { line: 1.2 }], cover: 0.9, own: true, glitch: 0.35, base: { dial: 1, dark: 1 },
    paint: [['smoke', { cover: 0.82 }], ['mesh', { px: 26, gain: 0.16 }]], flat: { rim: 0.9, fill: 0.03, alpha: 0.9 },
  }),
  L('gold', 'Royal gold', 'Engraved like a banknote, in gold on wine red', {
    color: '#ffc95c', accent: '#fff3c9', deep: '#4a0716', cover: 0.97, own: true, emit: 0.3, base: { dial: 1 },
    paint: [['engrave', { px: 6 }], ['sheen', { gain: 0.55 }]], flat: { rim: 0.7, fill: 0.5, alpha: 1 },
  }),
  L('quantum', 'Two at once', 'Two seeds of the same kind share one place; neither has won', {
    color: '#74f3ff', accent: '#ff74d4', deep: '#0c0f3a', layers: [{ depth: 1 }, { face: 1 }], cover: 0.4, twin: true, enter: 'cells', base: { ring: 1 },
    paint: [['form', { low: 0.04, high: 0.42 }], ['fringes', { waves: 30, gain: 0.7 }], ['rim', { power: 2, gain: 0.9 }]],
  }),
]
export const LOOK = Object.fromEntries(LOOKS.map(l => [l.id, l]))

// ------------------------------------------------------------ time that is safe to look at

/** Bursts of a broken signal: one in each stretch of `every` seconds at a time of its own, `long` seconds, in steps of `step`
 *  seconds. So a tear jumps at most twice, and then nothing for seconds: never more than 3 changes in any second. */
export const BURST = { every: 5, long: 0.55, step: 0.28 }
const roll = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x) }
/** { on: 0 or 1, seed } at time t. Holds still for reduced motion (motion 0). */
export function burst(t, motion = 1) {
  if (!(motion > 0)) return { on: 0, seed: 0 }
  const n = Math.floor(t / BURST.every), at = roll(n) * (BURST.every - BURST.long - 1), x = t - n * BURST.every - at
  return x >= 0 && x < BURST.long ? { on: 1, seed: n * 7 + Math.floor(x / BURST.step) } : { on: 0, seed: 0 }
}
/** Up from 0 to 1 and down again, smoothly. */
export const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }

// ------------------------------------------------------------ colour

export const rgbOf = c => { if (typeof c !== 'string') return [...c]; const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }) }
const lum = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
const toHsl = ([r, g, b]) => { const hi = Math.max(r, g, b), lo = Math.min(r, g, b), d = hi - lo, l = (hi + lo) / 2; let h = 0; if (d > 1e-6) h = hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h / 6, d > 1e-6 ? d / (1 - Math.abs(2 * l - 1) + 1e-6) : 0, l] }
const fromHsl = ([h, s, l]) => { const f = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)) }; return [f(0), f(8), f(4)] }
const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055, linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
/**
 * The three colours a look works with, linear: { color, accent, deep }. color: '#rrggbb' or linear [r, g, b] turns the whole
 * set round the colour wheel to it, so accent and depth keep their distance to it and stay a set.
 */
export function coloursOf(look, color = null) {
  const own = { color: rgbOf(look.color), accent: rgbOf(look.accent), deep: rgbOf(look.deep) }; if (!color) return own
  const a = toHsl(own.color.map(srgb)), b = toHsl(rgbOf(color).map(v => srgb(Math.max(0, Math.min(1, v))))), turn = a[1] > 0.12 ? b[0] - a[0] : 0, grey = b[1] < 0.08
  const go = (c, k) => { const q = toHsl(c.map(srgb)); q[0] = (q[0] + turn * k + 2) % 1; if (grey) q[1] *= 0.25; return fromHsl(q).map(linear) }
  // The colour itself: the hue asked for, as light as the look needs it to be to read against the dark.
  const main = fromHsl([b[0], grey ? b[1] : Math.max(b[1], 0.8), Math.max(0.58, Math.min(0.74, Math.max(a[2] - 0.06, b[2])))]).map(linear), k = Math.max(0.25, lum(own.color)) / Math.max(0.05, lum(main))
  return { color: main.map(v => Math.min(1, v * Math.min(1.25, Math.max(0.8, k)))), accent: a[1] > 0.12 ? go(own.accent, 1) : main, deep: go(own.deep, 1) }
}

// ------------------------------------------------------------ which look suits which plant

const WORDS = [
  ['ember', 'lava molten fire ember flame burn ash volcan magma'], ['frost', 'frost ice rime snow cold winter crystal glacier'], ['stained', 'glass window prism gem jewel mineral'],
  ['lattice', 'lattice gyroid cube angular hyper tesser dimension quartz spar'], ['slices', 'agate geode shell strata layer canyon hoodoo'], ['voxel', 'bismuth pyrite block'], ['sonar', 'reef coral kelp anemone tide deep sea abyss polyp bubble'],
  ['ghost', 'ghost spirit phantom pale mist veil moon'], ['ink', 'jelly slime goo smoke cloud ink spore mushroom fungus'], ['xray', 'heart vein blood bone lung nerve eye'], ['security', 'beetle pearl oil iridescent soap nacre'],
  ['gold', 'crown royal king lily rose lotus orchid sun'], ['quantum', 'void singular black hole portal phase star'], ['solid', 'lamp lantern light neon glow'], ['genome', 'moss lichen algae cell'], ['scan', 'tree oak pine palm trunk'], ['points', 'grass reed fern feather dandelion fluff'],
]
/**
 * holoOf(genome) -> { look, color }: a look that suits a plant and its own light as the colour. The words of its family and its
 * matter decide; the same plant always gets the same. The rest are shared out among looks that suit anything.
 */
export function holoOf(genome, family = null) {
  const g = genome?.genes ?? {}, said = [genome?.family, genome?.name?.common, family?.name, family?.echo, family?.about, ...(family?.nouns ?? []), ...(family?.tags ?? [])].filter(x => typeof x === 'string').join(' ').toLowerCase()
  const seed = Math.abs(Math.floor(genome?.seed ?? 0)), scores = new Map(); let look = null
  if (g.molten > 0.4) look = 'ember'; else if (g.frost > 0.5) look = 'frost'; else if (g.pearl > 0.6) look = 'security'
  if (!look) { for (const [id, words] of WORDS) { let s = 0; for (const w of words.split(' ')) if (said.includes(w)) s++; if (s) scores.set(id, s) } let best = 0; for (const [id, s] of scores) if (s > best) { best = s; look = id } }
  if (!look) look = ['projection', 'scan', 'echo', 'lattice', 'genome', 'points', 'xray', 'blueprint'][Math.floor(roll(seed + said.length) * 8)]
  return { look, color: LOOK[look].own ? null : lightOf(genome) }
}
/** The colour a plant shines in, or would: its palette's own light. '#rrggbb' or null. */
export function lightOf(genome) {
  const p = typeof genome?.palette === 'string' ? PALETTES[genome.palette] : genome?.palette; if (!/^#[0-9a-f]{6}$/i.test(p?.glow ?? '')) return null
  const q = toHsl(rgbOf(p.glow).map(srgb)); q[0] = (q[0] + (genome.hue ?? 0) / 360 + 1) % 1; return '#' + fromHsl(q).map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, '0')).join('')
}
