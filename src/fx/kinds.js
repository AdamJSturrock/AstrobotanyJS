// What plants give off, and how each thing moves. No three.js: a game server, the simulation (sim.js) and the graphics card
// (src/three/fx.js) all read this one table.
//
// Every kind answers four questions: what it is, where on the body it leaves from (site, see anatomy.js), why now (season, when)
// and where it goes (its layers' motion, and does: what it means to whoever it meets).
//
// Lengths and speeds are in the plant's own unit u (unitOf), which grows slower than the plant does: a tree's petals are bigger
// than a daisy's, but not fifty times bigger, and the wind is slower down among the small plants.

/** Shapes the graphics card can draw. */
export const SHAPE = { smoke: 0, mote: 1, petal: 2, wing: 3, fluff: 4, drip: 5, bubble: 6, ember: 7, glint: 8, arc: 9, haze: 10, egg: 11, charge: 12, crumb: 13, flame: 14 }

/**
 * One layer: how one sort of particle of a release looks and moves.
 *   share   part of the release's particles          size, grow   radius in u at birth, and how many times that at the end
 *   life    seconds until it fades, if nothing stops it first     fall  settling speed, u/s: gravity pulls it (below 0 it rises)
 *   drag    how fast the air stops it, 1/s           speed        launch speed, u/s, along the release point's direction
 *   spread  0 straight .. 1 any way                  swirl        how far eddies carry it about, u
 *   wind    how much of the wind it takes            alpha, glow  how solid, how much of its light is its own
 *   rest    seconds it lies on the ground, fading. 0: it is gone when it lands
 *   burst   part of it kept back for a burst (a puff, a touch); the rest leaves steadily
 *   tint    [r, g, b, how much] mixed into the colour of the part it left
 */
const layer = (shape, o) => ({ shape: SHAPE[shape], share: 1, size: 0.05, grow: 1, life: 5, fall: 0.1, drag: 4, speed: 0.2, spread: 0.4, swirl: 0.15, wind: 1, alpha: 0.8, glow: 0, rest: 0, burst: 0.3, tint: null, ...o })

/** The kinds. season: how much of it there is in Flush, Bloom, Spore and Dormant. when: what else has to be so (sim.js, levelOf).
 *  stock: how much of what the plant holds one burst uses; refill: seconds until it is full again; 0 stock never runs out.
 *  thick: how strong a cloud it makes for dose(). does: a hint for games; a species may turn it (releases.js). */
export const KINDS = {
  spores: { name: 'Spore smoke', site: 'gills', season: [0.05, 0.4, 1, 0], when: 'steady', stock: 0.5, refill: 14, thick: 1, does: 'seed', layers: [
    layer('smoke', { share: 0.3, size: 0.13, grow: 3.6, life: 9, fall: 0.05, drag: 3, speed: 0.1, swirl: 0.3, alpha: 0.3, tint: [0.75, 0.68, 0.6, 0.35] }),
    layer('mote', { share: 0.7, size: 0.012, life: 13, fall: 0.085, drag: 4, speed: 0.12, swirl: 0.4, alpha: 0.95, glow: 0.75, rest: 6 })] },
  puff: { name: 'Spore puff', site: 'mouth', season: [0.1, 0.5, 1, 0.1], when: 'full', stock: 1, refill: 12, thick: 3, does: 'seed', layers: [
    layer('charge', { share: 0.03, size: 0.16, life: 5, fall: 0, speed: 0, spread: 0, swirl: 0, wind: 0, alpha: 0.5, glow: 1, burst: 0 }),
    layer('smoke', { share: 0.42, size: 0.11, grow: 4.4, life: 7.5, fall: 0.07, drag: 2.6, speed: 2.5, spread: 0.3, swirl: 0.4, alpha: 0.75, tint: [0.72, 0.62, 0.5, 0.45], burst: 1 }),
    layer('mote', { share: 0.55, size: 0.013, life: 15, fall: 0.15, drag: 2.4, speed: 3, spread: 0.42, swirl: 0.55, alpha: 1, glow: 0.7, rest: 8, burst: 0.96 })] },
  pollen: { name: 'Pollen', site: 'heart', season: [0.1, 1, 0.12, 0], when: 'open', stock: 0.4, refill: 9, thick: 0.6, does: 'heal', layers: [
    layer('mote', { size: 0.009, life: 9, fall: 0.03, drag: 2.5, speed: 0.42, spread: 0.5, swirl: 0.42, wind: 0.6, alpha: 1, glow: 0.7, rest: 3, burst: 0.4, tint: [1, 0.68, 0.14, 0.62] })] },
  dust: { name: 'Pollen dust and fern spores', site: 'tips', season: [0.7, 1, 0.5, 0], when: 'gust', stock: 0.6, refill: 15, thick: 0.6, does: 'seed', layers: [
    layer('smoke', { share: 0.35, size: 0.14, grow: 3.6, life: 7, fall: 0.03, drag: 3, speed: 0.15, swirl: 0.35, wind: 1.1, alpha: 0.16, tint: [0.92, 0.78, 0.36, 0.55], burst: 0.4 }),
    layer('mote', { share: 0.65, size: 0.011, life: 9, fall: 0.06, drag: 4, speed: 0.15, swirl: 0.4, wind: 1.1, alpha: 0.85, glow: 0.35, rest: 2, tint: [0.95, 0.8, 0.35, 0.5], burst: 0.4 })] },
  seeds: { name: 'Winged seeds', site: 'tips', season: [0, 0.12, 1, 0.15], when: 'gust', stock: 0.7, refill: 20, thick: 0, does: 'seed', layers: [
    layer('wing', { size: 0.075, life: 16, fall: 0.42, drag: 3, speed: 0.12, spread: 0.6, swirl: 0.22, wind: 1, alpha: 1, glow: 0.18, rest: 5, burst: 0.35 })] },
  fluff: { name: 'Seed fluff', site: 'heart', season: [0.1, 0.25, 1, 0.1], when: 'gust', stock: 0.6, refill: 18, thick: 0, does: 'seed', layers: [
    layer('fluff', { size: 0.062, life: 17, fall: 0.07, drag: 5, speed: 0.4, spread: 0.7, swirl: 0.55, wind: 1.15, alpha: 0.95, glow: 0.2, rest: 5, burst: 0.4, tint: [0.96, 0.95, 0.9, 0.7] })] },
  petals: { name: 'Falling petals', site: 'tips', season: [0.15, 1, 0.3, 0], when: 'gust', stock: 0.5, refill: 16, thick: 0, does: 'calm', layers: [
    layer('petal', { size: 0.05, life: 15, fall: 0.3, drag: 4, speed: 0.1, spread: 0.7, swirl: 0.4, wind: 0.95, alpha: 1, glow: 0.08, rest: 6, burst: 0.35 })] },
  scent: { name: 'Scent', site: 'rim', season: [0.4, 1, 0.7, 0.1], when: 'luring', stock: 0, refill: 0, thick: 0.8, does: 'lure', layers: [
    layer('haze', { size: 0.1, grow: 2.6, life: 5.5, fall: -0.12, drag: 2, speed: 0.1, spread: 0.3, swirl: 0.22, wind: 0.4, alpha: 0.085, glow: 0.45, burst: 0, tint: [1, 0.85, 0.8, 0.25] }),
    layer('mote', { share: 0.1, size: 0.007, life: 5, fall: -0.08, drag: 2, speed: 0.1, spread: 0.5, swirl: 0.35, wind: 0.4, alpha: 0.8, glow: 0.8, burst: 0 })] },
  nectar: { name: 'Nectar', site: 'rim', season: [0.6, 1, 0.8, 0.1], when: 'luring', stock: 0, refill: 0, thick: 0, does: 'lure', layers: [
    layer('drip', { size: 0.026, life: 7, fall: 1, drag: 0, speed: 0, spread: 0, swirl: 0, wind: 0, alpha: 0.95, glow: 0.45, rest: 1.6, burst: 0, tint: [1, 0.66, 0.2, 0.45] })] },
  slime: { name: 'Slime', site: 'drips', season: [0.8, 1, 1, 0.25], when: 'wet', stock: 0, refill: 0, thick: 0, does: 'stick', layers: [
    layer('drip', { size: 0.042, life: 9, fall: 0.8, drag: 0, speed: 0, spread: 0, swirl: 0, wind: 0, alpha: 0.9, glow: 0.3, rest: 2.4, burst: 0 })] },
  bubbles: { name: 'Bubbles', site: 'polyps', season: [0.8, 1, 0.6, 0.2], when: 'steady', stock: 0.4, refill: 8, thick: 0, does: 'breathe', layers: [
    layer('bubble', { size: 0.022, grow: 1.5, life: 6, fall: -0.75, drag: 5, speed: 0.12, spread: 0.6, swirl: 0.16, wind: 0.5, alpha: 0.85, glow: 0, burst: 0.4, tint: [0.85, 0.96, 1, 0.8] })] },
  eggs: { name: 'Spawn', site: 'polyps', season: [0, 0.55, 1, 0], when: 'steady', stock: 0.6, refill: 16, thick: 0.5, does: 'seed', layers: [
    layer('egg', { share: 0.75, size: 0.018, life: 13, fall: -0.16, drag: 4, speed: 0.2, spread: 0.5, swirl: 0.4, wind: 0.7, alpha: 1, glow: 0.35, burst: 0.4, tint: [1, 0.55, 0.5, 0.45] }),
    layer('smoke', { share: 0.25, size: 0.12, grow: 3, life: 8, fall: -0.07, drag: 3, speed: 0.12, swirl: 0.3, wind: 0.7, alpha: 0.1, tint: [1, 0.78, 0.72, 0.5], burst: 0.4 })] },
  milt: { name: 'Milt', site: 'mouth', season: [0, 0.5, 1, 0], when: 'steady', stock: 0.8, refill: 14, thick: 0.5, does: 'seed', layers: [
    layer('smoke', { share: 0.4, size: 0.055, grow: 4.2, life: 8, fall: -0.05, drag: 1.6, speed: 0.75, spread: 0.12, swirl: 0.25, wind: 0.6, alpha: 0.36, tint: [0.95, 0.94, 0.88, 0.65], burst: 0.4 }),
    layer('mote', { share: 0.6, size: 0.009, life: 10, fall: -0.03, drag: 1.6, speed: 0.85, spread: 0.2, swirl: 0.35, wind: 0.6, alpha: 0.9, glow: 0.5, burst: 0.4 })] },
  embers: { name: 'Embers', site: 'glow', season: [1, 1, 1, 0.75], when: 'dry', stock: 0.5, refill: 6, thick: 0.6, does: 'burn', layers: [
    layer('ember', { share: 0.72, size: 0.013, life: 3.6, fall: -0.62, drag: 2, speed: 0.55, spread: 0.55, swirl: 0.3, wind: 0.75, alpha: 1, glow: 1, burst: 0.4 }),
    layer('haze', { share: 0.16, size: 0.18, grow: 2.2, life: 3.2, fall: -0.5, drag: 3, speed: 0.1, swirl: 0.12, wind: 0.5, alpha: 0.045, glow: 0.4, burst: 0 })] },
  // What a plant on fire gives off (src/afflict): no plant does so by itself.
  flame: { name: 'Flames', site: 'tips', season: [1, 1, 1, 1], when: 'steady', stock: 0, refill: 0, thick: 1, does: 'burn', layers: [
    layer('flame', { size: 0.17, grow: 0.42, life: 1.05, fall: -0.95, drag: 2.6, speed: 0.16, spread: 0.5, swirl: 0.09, wind: 0.5, alpha: 0.95, glow: 1, burst: 0 })] },
  soot: { name: 'Black smoke', site: 'tips', season: [1, 1, 1, 1], when: 'steady', stock: 0, refill: 0, thick: 1, does: 'poison', layers: [
    layer('smoke', { size: 0.15, grow: 4.2, life: 5.5, fall: -0.62, drag: 2, speed: 0.2, spread: 0.4, swirl: 0.4, wind: 1.1, alpha: 0.42, burst: 0, tint: [0.055, 0.05, 0.055, 0.9] })] },
  steam: { name: 'Steam', site: 'mouth', season: [1, 1, 1, 1], when: 'steady', stock: 0.7, refill: 9, thick: 0.4, does: 'burn', layers: [
    layer('smoke', { size: 0.09, grow: 5, life: 6, fall: -0.4, drag: 1.7, speed: 1.3, spread: 0.12, swirl: 0.35, wind: 0.9, alpha: 0.45, tint: [0.95, 0.96, 1, 0.85], burst: 0.35 })] },
  glitter: { name: 'Ice glitter', site: 'edges', season: [0.35, 0.3, 0.45, 1], when: 'cold', stock: 0.5, refill: 10, thick: 0.3, does: 'chill', layers: [
    layer('glint', { size: 0.028, life: 9, fall: 0.09, drag: 4, speed: 0.08, spread: 0.8, swirl: 0.25, wind: 0.8, alpha: 1, glow: 0.8, rest: 2, burst: 0.4, tint: [0.9, 0.96, 1, 0.6] })] },
  arcs: { name: 'Arcs', site: 'pairs', season: [0.7, 1, 1, 0.4], when: 'charged', stock: 0.7, refill: 5, thick: 0.6, does: 'shock', layers: [
    layer('arc', { share: 0.6, size: 0.1, life: 2.6, fall: 0, speed: 0, spread: 0, swirl: 0, wind: 0, alpha: 1, glow: 1, burst: 0.4, tint: [0.62, 0.86, 1, 0.5] }),
    layer('ember', { share: 0.4, size: 0.0055, life: 0.9, fall: 0.5, drag: 1.4, speed: 0.9, spread: 0.9, swirl: 0.1, wind: 0.4, alpha: 1, glow: 1, burst: 0.55, tint: [0.7, 0.9, 1, 0.75] })] },
  rot: { name: 'Rot', site: 'wounds', season: [0.7, 0.9, 1, 0.35], when: 'steady', stock: 0.5, refill: 14, thick: 0.8, does: 'poison', layers: [
    layer('crumb', { share: 0.55, size: 0.013, life: 9, fall: 0.11, drag: 4, speed: 0.12, spread: 0.8, swirl: 0.4, alpha: 0.95, rest: 4, tint: [0.05, 0.045, 0.035, 0.75] }),
    layer('smoke', { share: 0.3, size: 0.12, grow: 3, life: 8, fall: 0.03, drag: 3, speed: 0.08, swirl: 0.3, alpha: 0.13, tint: [0.1, 0.1, 0.06, 0.7] }),
    layer('mote', { share: 0.15, size: 0.012, life: 8, fall: -0.04, drag: 3, speed: 0.1, spread: 0.8, swirl: 0.5, alpha: 0.9, glow: 0.9, tint: [0.5, 1, 0.45, 0.5] })] },
}
export const KIND_IDS = Object.keys(KINDS)

/** Every layer in one list, in the order the graphics card knows them: [{ kind, ...layer }]. */
export const LAYERS = KIND_IDS.flatMap(kind => KINDS[kind].layers.map((l, i) => Object.assign(l, { kind, i })))
LAYERS.forEach((l, i) => { l.id = i })

/** The plant's own unit of length for particles, metres. */
export const unitOf = height => 0.55 * Math.max(0.05, height) ** 0.62

/** How far something launched at v (speed along one direction) has gone after t seconds in air that stops it at rate drag. */
export const thrown = (v, drag, t) => drag > 0 ? v / drag * (1 - Math.exp(-drag * t)) : v * t
/** Height above its start after t seconds: launched upward at vy, settling at `fall`. The exact answer for drag that grows with speed. */
export const settled = (vy, fall, drag, t) => thrown(vy + fall, drag, t) - fall * t
/** Seconds until it has come down by h. Infinity when it never does. src/three/fx.js does the same three steps in the shader. */
export function landing(h, vy, fall, drag) {
  if (!(fall > 1e-6)) return Infinity
  const a = (vy + fall) / drag; let t = Math.max(0, (h + a) / fall)
  for (let i = 0; i < 3; i++) t = Math.max(0, (h + a * (1 - Math.exp(-drag * t))) / fall)
  return t
}
