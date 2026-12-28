// How a baked ground is worn by a world: its grain as a share of its own mean, evened out so that no ground is a black hole or a blank, and the world's colours kept
// light enough to be seen. No three.js: src/three/world-ground.js does the same in its shader, and test/world.test.mjs asks this for many worlds.
const lin = b => { const x = b / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }
export const lumOf = c => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722
/** How far light and dark of a ground may stand from its mean (standard deviation over mean): least and most. LOW, HIGH: nothing gets darker or lighter than these shares of the mean. WET: the most for low ground, whose growth is meant to stand out white from dark pools. */
export const SPREAD = [0.42, 1], LOW = 0.2, HIGH = 3.6, WET = 1.3
/**
 * toneOf(baked ground) -> { mean: [r, g, b] linear, power, scale }: a spot's light over the mean, to the `power`, times `scale`, is its grain, a third stronger than it was baked, as sunlight has it, but no stronger than `most`. Pits of black water between bright moss come up,
 * a ground that is nearly one colour gets more of the little it has.
 */
export function toneOf({ colour }, most = SPREAD[1]) {
  const mean = [0, 0, 0], L = []; let n = 0; for (let j = 0; j < colour.length; j += 52, n++) { const c = [lin(colour[j]), lin(colour[j + 1]), lin(colour[j + 2])]; for (let e = 0; e < 3; e++) mean[e] += c[e]; L.push(c) } for (let e = 0; e < 3; e++) mean[e] /= n
  const S = L.map(c => lumOf(c.map((v, e) => (v + 0.03) / (mean[e] + 0.03)))), of = p => { let a = 0, b = 0; for (const s of S) { const v = s ** p; a += v; b += v * v } a /= n; return [a, Math.sqrt(Math.max(0, b / n - a * a)) / a] }
  let power = 1; const [, now] = of(1), want = Math.min(most, Math.max(SPREAD[0], now * 1.35)); if (Math.abs(now - want) > 0.01) { let lo = 0.1, hi = 3.2; for (let i = 0; i < 18; i++) { power = (lo + hi) / 2; if (of(power)[1] < want) lo = power; else hi = power } }
  return { mean, power, scale: 1 / of(power)[0] }
}
/** The grain at a spot: a colour near [1, 1, 1] to multiply the world's own with. */
export function grainOf(rgb, { mean, power, scale }) { const c = rgb.map((v, e) => (v + 0.03) / (mean[e] + 0.03)), l = Math.max(1e-3, lumOf(c)), k = Math.min(HIGH, Math.hypot(LOW, l ** power * scale)); return c.map(v => Math.min(1.8, v / l) * k) }
/** A colour no darker than `least` (linear light), its hue kept. */
export function lifted(rgb, least) { const l = lumOf(rgb); if (l >= least) return rgb; const k = Math.min(4, least / Math.max(l, 1e-4)), c = rgb.map(v => v * k), short = least - lumOf(c); return short > 0 ? c.map(v => v + short) : c }
/** Least light of a world's soil, sand, green and rock. */
export const LEAST = 0.065
/** A world of lava is meant to be dark: its light comes out of the ground. */
export const leastOf = climate => climate.liquid?.kind === 'lava' ? 0.028 : LEAST
export { lin as linearOf }
