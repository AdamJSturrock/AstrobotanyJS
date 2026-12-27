// Fine surfaces on numbers: what src/three/surface.js does on the graphics card, for texture maps, tools and tests. Change both together.
import { suitOf } from './choose.js'
import { dress, ORGANS, roleOf, suitFor } from './dress.js'
import { clamp, ease, mix } from './field.js'
import { readTile, recipeOf, tileOf } from './tile.js'

const shiny = c => c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15
const turn = (v, a) => { const c = Math.cos(a), s = Math.sin(a), k = 0.57735, d = k * k * (v[0] + v[1] + v[2]) * (1 - c); return [v[0] * c + k * (v[2] - v[1]) * s + d, v[1] * c + k * (v[0] - v[2]) * s + d, v[2] * c + k * (v[1] - v[0]) * s + d] }
/**
 * finish(recipe, { h, l, fine }, own, strength) -> what a point of a surface looks like. h height, l light, fine: the close-up layer's height less 0.55
 * times its strength. own: { rgb (linear), rough, up (-1..1), glow [rgb], lit 0..1 } of the plant there. -> { rgb, rough, metal, ao, light [rgb], pool }
 */
export function finish(recipe, { h, l, fine = 0 }, { rgb, rough = 0.6, up = 0.5, glow = [0, 0, 0], where = 1 }, strength = 1) {
  const q = recipe, on = Math.min(1, strength), g = shiny(rgb), rise = ease(0.12, 0.88, h), pool = q.wet > 0 ? ease(q.wet + 0.12, q.wet - 0.06, h) : 0, L = q.light
  const of = p => turn(rgb.map(v => Math.max(0, mix(g, v, p[1]))), p[2] * Math.PI / 180).map(v => Math.max(0, v) * p[0]), lo = of(q.low), hi = of(q.high), k = clamp(rise + fine * 0.35), dust = q.dust * (1 - h) ** 2 * (clamp(up) * 0.6 + 0.4), high = ease(0.74, 0.96, h) * q.worn
  const c = [0.5, 0.43, 0.35].map((v, i) => mix(rgb[i], (mix(mix(lo[i], hi[i], k), v * (g * 0.7 + 0.16), dust) + (g * 0.5 + 0.05) * high * 0.45) * (1 - pool * 0.35), on))
  const r = mix(q.rough[0], q.rough[1], rise) - high * 0.16 + fine * 0.2, core = l ** 5 * L.core, halo = l * l * L.halo, size = Math.hypot(...glow)
  return {
    rgb: c, pool, rough: clamp(mix(rough, mix(mix(r, rough, q.keep), 0.07, pool), on), 0.05, 1), metal: q.metal * on, ao: mix(1, ease(-0.25, 0.6, h + fine * 0.25), Math.min(0.85, q.depth * 11) * on),
    light: glow.map((v, i) => { const t = mix(v, c[i] * 1.6 + v * 0.35, L.tint); return (t * core + [1, 0.96, 0.9][i] * size * core * core * 0.16 + t * (c[i] * 1.7 + 0.22) * halo) * where * on }),
  }
}

const A = [0, 0, 0, 0], B = [0, 0, 0, 0], C = [0, 0, 0, 0]
/** One tile read from three sides at a place in a part's frame, as threeSides() does. -> writes [slope x, y, z, height, light] into out. */
function threeSides(t, x, y, z, W, out, level) {
  readTile(t, z + 0.37, y, A, level); readTile(t, x, z + 0.61, B, level); readTile(t, x, y, C, level); const top = Math.max(W[0], W[1], W[2]) * 2 - 0.1, w = [A, B, C].map((s, i) => (W[i] > 0.02 ? Math.max(0, s[2] * 0.5 + W[i] * 2 - top) : 0) + W[i] * 1e-3), k = 1 / (w[0] + w[1] + w[2]), a = w[0] * k, b = w[1] * k, c = w[2] * k
  out[0] = B[0] * b + C[0] * c; out[1] = A[1] * a + C[1] * c; out[2] = A[0] * a + B[1] * b; out[3] = A[2] * a + B[2] * b + C[2] * c; out[4] = A[3] * a + B[3] * b + C[3] * c; return out
}
/**
 * fineBaker(meshData) -> null for a plant that wears none, else (a, b, c, u, v, w, step) -> the surface at a point of the triangle a b c, for a picture
 * whose pixels are step metres wide there (finer detail than that averages out instead of glittering):
 * { h, l, fine, slope [x, y, z] in the part's frame, frame: places of the three corners in metres, recipe, strength }.
 */
export function fineBaker(d, { wish = d.genome?.surface, size = 512 } = {}) {
  const suit = d.genome && d.rise && suitOf(d.genome, wish); if (!suit) return null
  const { lay, lie, span, tile } = dress(d, suit), kits = ORGANS.map(k => { const q = recipeOf(suit[k]); return { q, big: tileOf(q, size), small: q.fine?.[2] ? tileOf(q.fine[0], size) : null } }), S = span / 32767, P = [0, 0, 0, 0, 0], F = [0, 0, 0, 0, 0]
  return (a, b, c, u, v, w, step = 0) => {
    const of = (A, k) => A[a * 4 + k] * u + A[b * 4 + k] * v + A[c * 4 + k] * w, x = of(lay, 0) * S, y = of(lay, 1) * S, z = of(lay, 2) * S, show = clamp(of(lay, 3) / 32767) * suit.strength, m = of(lie, 3) / 32767 * tile, W = [0, 1, 2].map(k => Math.max(1e-4, Math.abs(of(lie, k)))), l = Math.hypot(...W); for (let k = 0; k < 3; k++) W[k] = (W[k] / l) ** 5; const s = W[0] + W[1] + W[2]; for (let k = 0; k < 3; k++) W[k] /= s
    const { q, big, small } = kits[suitFor(roleOf(d, a))], e = q.fine?.[2] ?? 0, n = Math.max(1, Math.round(q.fine?.[1] ?? 1)); const level = step ? Math.log2(Math.max(1e-6, step / m * size)) + 0.3 : 0; threeSides(big, x, y, z, W, P, level); if (small) threeSides(small, x * n, y * n, z * n, W, F, level + Math.log2(n))
    const wet = q.wet > 0 ? 1 - 0.9 * ease(q.wet + 0.12, q.wet - 0.06, P[3]) : 1
    return { h: P[3], l: P[4], fine: small ? (F[3] - 0.55) * e : 0, slope: [0, 1, 2].map(k => (P[k] * q.relief + (small ? F[k] * e : 0)) * show * wet * m), at: [x, y, z], corner: i => [lay[i * 4] * S, lay[i * 4 + 1] * S, lay[i * 4 + 2] * S], recipe: q, strength: show, metres: m }
  }
}

const byte = x => Math.max(0, Math.min(255, Math.round(x * 255))), srgb = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
/**
 * bakeSurface(recipe | id, { size: 512, base: [r, g, b] linear, glow: [r, g, b] linear, metres: 0.3 }) -> { size, metres, relief, colour, normal, glow (RGBA),
 * roughness, height, occlusion, metal (one byte a pixel) }: one repeating square of the surface, in the shape bakeGround() uses. colour and glow are sRGB; normal has green up, row 0 is the top.
 */
export function bakeSurface(r, { size = 512, base = [0.3, 0.2, 0.32], glow = [0.2, 1, 0.8], metres = 0.3 } = {}) {
  const q = recipeOf(r), t = tileOf(q, size), f = q.fine?.[2] ? tileOf(q.fine[0], size) : null, e = q.fine?.[2] ?? 0, k = Math.max(1, Math.round(q.fine?.[1] ?? 1)), N = size * size, one = () => new Uint8Array(N), four = () => new Uint8Array(N * 4).fill(255)
  const out = { recipe: q, size, metres, relief: q.depth * metres * q.relief, colour: four(), normal: four(), glow: four(), roughness: one(), height: one(), occlusion: one(), metal: one() }
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i++) {
    const u = (x + 0.5) / size, v = 1 - (y + 0.5) / size, j = i * 4; readTile(t, u, v, A); if (f) readTile(f, u * k, v * k, B)
    const fine = f ? (B[2] - 0.55) * e : 0, s = finish(q, { h: A[2], l: A[3], fine }, { rgb: base, glow, up: 0.6 }), a = -(A[0] * q.relief + (f ? B[0] * e : 0)) * (1 - s.pool * 0.9), b = -(A[1] * q.relief + (f ? B[1] * e : 0)) * (1 - s.pool * 0.9), n = 1 / Math.hypot(a, b, 1)
    for (let c = 0; c < 3; c++) { out.colour[j + c] = byte(srgb(clamp(s.rgb[c]))); out.glow[j + c] = byte(srgb(clamp(s.light[c]))) } out.normal[j] = byte(a * n * 0.5 + 0.5); out.normal[j + 1] = byte(b * n * 0.5 + 0.5); out.normal[j + 2] = byte(n * 0.5 + 0.5)
    out.roughness[i] = byte(s.rough); out.height[i] = byte(A[2]); out.occlusion[i] = byte(s.ao); out.metal[i] = byte(s.metal)
  }
  return out
}
