// From a recipe to maps. Apart from index.js so that a worker loads this and the kinds, and nothing about plants.
import { blend, hex } from '../core/color.js'
import { clamp, mix, smooth } from '../core/math.js'
import { GROUNDS } from './kinds.js'
import { Tile } from './tile.js'

/**
 * bakeGround(recipe, { size: 512 }) -> { size, metres, relief, colour, normal, glow (RGBA), roughness, height, occlusion, metal (one byte a pixel), height16 (the same heights in 65,536 steps) }.
 * Every map repeats without a seam. colour and glow are sRGB, the others linear; normal is OpenGL style (green up, towards the top of the picture); height 0..255 spans relief metres.
 */
export function bakeGround(recipe, { size = 512 } = {}) {
  const K = GROUNDS[recipe.kind]; if (!K) throw new RangeError(`Unknown ground "${recipe.kind}"`); if (!(size >= 32 && size <= 4096)) throw new RangeError('size must be 32 to 4096')
  const t = new Tile(size, `${recipe.kind}:${recipe.seed}`), n = size, N = n * n, c = {}; for (const k in recipe.colours) c[k] = hex(recipe.colours[k]); c.fire = recipe.fire ?? 0
  K.make(t, c, recipe)
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { const h = t.h[i]; if (h < lo) lo = h; if (h > hi) hi = h } const k = 1 / Math.max(1e-6, hi - lo); for (let i = 0; i < N; i++) t.h[i] = (t.h[i] - lo) * k
  // Weather: frost and dust settle on what stands up, water darkens and polishes what lies low.
  const soft = t.blur(t.h, 0.02), wide = t.blur(t.h, 0.07), { frost = 0, dust = 0, wet = 0 } = recipe, patchy = frost + dust + wet > 0.02 ? t.fbm(3, 5) : null, pale = blend(c.rockPale, c.bone, 0.4), rime = blend(c.ice, [0.95, 0.96, 1], 0.6)
  if (patchy) for (let i = 0; i < N; i++) { const up = t.h[i] - soft[i], lay = smooth(-0.02, 0.16, up + patchy[i] * 0.12); if (frost) { const a = frost * lay; t.ink(i, rime, a); t.rough[i] = mix(t.rough[i], 0.5, a) } if (dust) { const a = dust * smooth(0.06, -0.12, up + patchy[i] * 0.15); t.ink(i, pale, a * 0.8); t.rough[i] = mix(t.rough[i], 0.95, a) } if (wet) { const a = wet * smooth(0.05, -0.2, t.h[i] - wide[i] + patchy[i] * 0.2); t.shade(i, 1 - a * 0.5); t.rough[i] = mix(t.rough[i], 0.12, a) } }
  const out = { recipe, size, metres: recipe.size, relief: recipe.relief, colour: new Uint8Array(N * 4), normal: new Uint8Array(N * 4), glow: new Uint8Array(N * 4), roughness: new Uint8Array(N), height: new Uint8Array(N), height16: new Uint16Array(N), occlusion: new Uint8Array(N), metal: new Uint8Array(N) }
  const h = t.h, px = recipe.size / n, s = recipe.relief / (2 * px), a1 = t.blur(h, 0.006), byte = x => Math.max(0, Math.min(255, Math.round(x * 255))), srgb = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055, dip = recipe.relief / recipe.size
  for (let y = 0, i = 0; y < n; y++) {
    const u = ((y + n - 1) % n) * n, d = ((y + 1) % n) * n
    for (let x = 0; x < n; x++, i++) {
      const l = (x + n - 1) % n, r = (x + 1) % n, m = y * n, gx = (h[m + l] - h[m + r]) * s, gy = (h[d + x] - h[u + x]) * s, q = 1 / Math.sqrt(1 + gx * gx + gy * gy), j = i * 4
      // Two sizes of shade: the crevice a thing sits in, and the hollow around that. dip turns heights into slopes.
      const near = Math.max(0, a1[i] - h[i]) * dip / 0.006, far = Math.max(0, soft[i] - h[i]) * dip / 0.02, all = Math.max(0, wide[i] - h[i]) * dip / 0.07, ao = 1 / (1 + near * 0.55 + far * 0.9 + all * 1.1), lift = 1 + clamp((h[i] - a1[i]) * dip / 0.006, -0.5, 0.6) * 0.22, cav = lift * (0.8 + 0.2 * ao)
      for (let k = 0; k < 3; k++) { out.colour[j + k] = byte(srgb(clamp(t.rgb[i * 3 + k] * cav, 0.002, 0.95))); out.glow[j + k] = byte(srgb(clamp(t.lit[i * 3 + k]))) }
      out.colour[j + 3] = out.glow[j + 3] = out.normal[j + 3] = 255
      out.normal[j] = byte(gx * q * 0.5 + 0.5); out.normal[j + 1] = byte(gy * q * 0.5 + 0.5); out.normal[j + 2] = byte(q * 0.5 + 0.5)
      out.roughness[i] = byte(clamp(t.rough[i], 0.035, 1)); out.height[i] = byte(h[i]); out.height16[i] = Math.round(clamp(h[i]) * 65535); out.occlusion[i] = byte(ao); out.metal[i] = byte(t.metal[i])
    }
  }
  return out
}
