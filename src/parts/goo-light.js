// How soft matter takes the light, on numbers. src/three/goo-skin.js runs the same laws in TSL: change both together. Everything is
// painted into the colour of the skin, so the scene's own lights carry it: a lit window in goo is bright by day and dim at night.
import { cells, noise } from '../core/noise.js'
const { min, max, abs, pow } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }, mix = (a, b, t) => a + (b - a) * t
/** Which skin is wet matter and which is dry, from its gloss (repaint() in goo-matter.js writes it so). */
export const wetOf = gloss => ss(0.62, 0.86, gloss), dryOf = gloss => 1 - ss(0.3, 0.4, gloss)
/** The room a wet skin mirrors: a tall window up on the left and a thin one on the right. v: the reflected ray in the eye's own axes, x right, y up. */
export const windows = v => { const s = max(0, v[2] + 1.2), a = ss(0.2, 0.12, abs(v[0] + 0.42 + v[1] * 0.12)) * ss(0.26, 0.18, abs(v[1] - 0.52)), b = ss(0.07, 0.03, abs(v[0] - 0.72)) * ss(0.42, 0.3, abs(v[1] - 0.2)); return min(1, a + b * 0.7) * min(1, s * 3) }
/** What liquid metal mirrors: a pale horizon, a deep sky, dark ground with some light from below. up: height of the reflected ray, -1..1. */
export const mirror = (up, bend) => { const u = up + bend * 0.12, sky = mix(1.25, 0.2, pow(max(0, u), 0.55)), low = mix(0.035, 0.34, pow(max(0, -u), 1.4)); return mix(low, sky, ss(-0.11, 0.11, u)) }

/**
 * w: the soft genes (0..1). c: linear colour. facing: 0 edge on .. 1 face on. up: height of the reflected ray in the world, v: that ray in the
 * eye's axes. ao: the skin's own shade, which gauze fades out by. q: the place, in plant heights. t: seconds. -> { c, gloss, soft, alpha } (alpha only for the glass list; null: as glass;
 * front: only its front shows; fades: its own light fades with it).
 */
export function softLight(w, { c, facing, gloss, soft, up, v, q, t = 0, glass = false, ao = 1 }) {
  const wet = wetOf(gloss), dry = dryOf(gloss), edge = 1 - facing, out = c.slice(); let alpha = null
  const goo = (w.goo ?? 0) * wet, honey = (w.honey ?? 0) * wet, slime = (w.slime ?? 0) * wet, jelly = (w.jelly ?? 0) * wet, metal = (w.mercury ?? 0) * wet, coat = min(1, goo + honey + slime * 0.8 + jelly * 0.7)
  if (goo) for (let i = 0; i < 3; i++) out[i] *= mix(1, mix(1.35, 0.8, facing), goo) // thin at the edges, deep in the middle
  if (honey) { const e = pow(edge, 1.6), s = [1.5, 0.95, 0.2]; for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * mix(1.25, 0.85, facing) + s[i] * e * 0.75, honey) }
  if (slime) { const f = 0.5 + 0.5 * Math.cos(6.283 * (facing * 1.6 + q[1] * 5)), s = [0.35, 1, 0.45]; for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * (0.8 + 0.35 * f) + s[i] * edge * edge * 0.5, slime) }
  if (jelly) {
    // Light goes in: the further it runs through, the deeper the colour. Small bubbles hang inside, seen past the skin.
    const p = [q[0] * 46 - v[0] * 1.3, q[1] * 46 - v[1] * 1.3, q[2] * 46], [a] = cells(...p), b = ss(0.3, 0.24, a) * ss(0.12, 0.22, a) * facing
    for (let i = 0; i < 3; i++) out[i] = mix(out[i], pow(max(1e-4, out[i]), mix(0.55, 1.2, facing)) * 1.15 + 0.4 * pow(edge, 2.5) + b * 0.5, jelly)
    alpha = mix(0.3, 0.72, facing * facing) * mix(1.05, 0.4, ss(0.87, 0.98, soft)) + b * 0.25 + 0.3 * pow(edge, 4)
  }
  if (metal) { const m = mirror(up, noise(q[0] * 9, q[1] * 9 - t * 0.1, q[2] * 9)); for (let i = 0; i < 3; i++) out[i] = mix(out[i], c[i] * m * (up > 0 ? [0.86, 0.98, 1.16] : [1.15, 0.98, 0.84])[i] * 1.25, metal) }
  if (coat + metal) { const k = windows(v) * min(1, coat + metal); for (let i = 0; i < 3; i++) out[i] = mix(out[i], 1.6, k * 0.85) }
  const froth = (w.froth ?? 0) * dry, silk = (w.silk ?? 0) * dry, fur = (w.furry ?? 0) * dry, wax = (w.wax ?? 0) * dry, gauze = (w.gauze ?? 0) * dry
  if (froth) { const [a, b, id] = cells(q[0] * 165, q[1] * 165, q[2] * 165), k = ss(0, 0.3, b - a), f = [Math.cos(id * 6.283), Math.cos(id * 6.283 + 2.1), Math.cos(id * 6.283 + 4.2)]; for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * mix(0.8, 1.05, k) * (1 + 0.07 * f[i]) + 0.12 * ss(0.3, 0.1, a), froth) }
  if (silk) { const l = 0.5 + 0.5 * Math.sin(q[1] * 700 + 9 * noise(q[0] * 14, q[1] * 14, q[2] * 14)); for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * (0.82 + 0.28 * l) + 0.35 * pow(1 - abs(facing * 2 - 1), 3), silk) }
  if (fur) for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * (1 + 0.9 * edge * edge) + 0.05 * edge, fur)
  if (wax) for (let i = 0; i < 3; i++) out[i] = mix(out[i], out[i] * (0.92 + 0.3 * edge) + [0.1, 0.045, 0.01][i] * edge, wax)
  if (gauze) { const s = 0.5 + 0.5 * noise(q[0] * 11, q[1] * 11 - t * 0.25, q[2] * 11), k = 0.5 + 0.5 * noise(q[0] * 29 + 5, q[1] * 24 - t * 0.4, q[2] * 29); alpha = pow(facing, 1.7) * mix(0.1, 0.62, s * 0.6 + k * 0.4) * ao }
  return { c: out, gloss, soft: min(1, soft + wax * 0.2), alpha, front: jelly > 0.3, fades: gauze > 0.3 }
}
