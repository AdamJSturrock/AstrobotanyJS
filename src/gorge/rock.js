// The stone of a gorge or reef as one mesh, with its cushions (moss in air, coralline crust and living film under water) and wet streaks.
// Cushions with rounded crowns that merge at the foot follow src/cushion.rs, and the drip lines src/seepage.rs, of Ravine
// (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, Copyright (c) 2026 Diffusion Studio Inc.
import { clamp, smooth } from '../core/math.js'
import { blend } from '../core/color.js'
import { implicit } from '../core/implicit.js'
import { cells, noise } from '../core/noise.js'

const { abs, max, sqrt } = Math
/** Rounded colonies pressed together: 0 in the seams between them, 1 on a crown. p in colony widths. */
export const lobes = (x, y, z) => { const [a, b] = cells(x, y, z); return sqrt(max(0, 1 - (a / 0.92) ** 2)) * smooth(0, 0.22, b - a) }
/** Where moss likes to be, 0..1: out of the wash of the river, facing up or damp, and in patches. */
export function mossAt(plan, x, y, z, ny) {
  const wet = plan.medium === 'water', damp = noise(x * 0.5 + plan.seed % 97, y * 0.32, z * 0.5) * 0.6 + noise(x * 1.6, y * 1.2, z * 1.6) * 0.34, low = wet ? 0.6 : smooth(9.5, 2.2, y)
  return smooth(0.1, 0.46, 0.06 + 0.42 * ny + damp + 0.22 * low) * (wet ? 1 : smooth(0.02, 0.3, y)) * smooth(-0.72, -0.15, ny)
}
const store = () => ({ pos: [], nor: [], index: [], n: 0, v(x, y, z, a, b, c) { this.pos.push(x, y, z); this.nor.push(a, b, c); return this.n++ }, quad(a, b, c, d) { this.index.push(a, b, c, a, c, d) } })

/** growRock(plan, { cell }) -> { position, normal, ink (linear rgb), moss, wet, glow, index, count }: everything a stone material needs, a value a corner. */
export function growRock(plan, { cell = 0.2 } = {}) {
  const m = store(), { sd, lo, hi, colours: c } = plan, under = plan.medium === 'water', F = (x, y, z) => {
    const d = sd(x, y, z); if (d < -0.45 || d > 0.45) return d
    // Cushions stand on the rock: thick on crowns and shelves, thin on faces, a skirt over the lips.
    const n = noise(x * 0.5 + plan.seed % 97, y * 0.32, z * 0.5), want = smooth(-0.05, 0.4, -0.06 + 0.5 * n + 0.35 * (under ? 0.7 : smooth(7, 1.5, y))) * (under ? 1 : smooth(0.05, 0.4, y)); if (want < 0.02) return d
    const up = clamp((sd(x, y + 0.22, z, false) - sd(x, y - 0.22, z, false)) / 0.4, -1, 1), w = want * smooth(-0.75, 0.35, up); return w < 0.02 ? d : d - w * (0.05 + 0.2 * lobes(x * 1.75 + 0.3 * n, y * 1.9, z * 1.75) + 0.07 * lobes(x * 4.6, y * 4.9, z * 4.6 + n))
  }
  implicit(m, { cell, min: lo, max: hi, limit: 4e7, near: (x, y, z, R) => abs(sd(x, y, z, false)) > R * 1.15 + 0.75 ? null : F })
  const N = m.n, position = Float32Array.from(m.pos), normal = Float32Array.from(m.nor), ink = new Float32Array(N * 3), moss = new Float32Array(N), wet = new Float32Array(N), glow = new Float32Array(N), drip = z => max(0, noise(z * 1.3 + 40, plan.seed % 31, 2) - 0.25) * 1.6
  for (let i = 0; i < N; i++) {
    const j = i * 3, x = position[j], y = position[j + 1], z = position[j + 2], ny = normal[j + 1], g = mossAt(plan, x, y, z, ny), grain = noise(x * 2.3, y * 6.5, z * 2.3), band = noise(x * 0.3, y * 1.7 + 5, z * 0.3), seam = lobes(x * 1.75, y * 1.9, z * 1.75), sand = smooth(0.62, 0.05, y) * smooth(0.35, 0.75, ny) * (under ? 1 : smooth(-0.9, -0.1, y))
    moss[i] = g * (1 - sand); wet[i] = under ? 0.3 : clamp(max(smooth(0.55, 0.02, y), drip(z) * smooth(0.6, 0, abs(ny)) + 0.35 * smooth(-0.2, -0.8, ny)))
    let k = blend(c.rock, c.rock2, clamp(0.45 + 0.6 * band + 0.3 * grain)); k = blend(k, c.sand, sand * 0.9); const mo = blend(c.moss2, c.moss, clamp(0.25 + 0.75 * seam + 0.35 * noise(x * 0.8, y, z * 0.8)))
    if (plan.under) { // stone that keeps quiet, and crusts on what faces the light, in broad patches with soft borders: whoever paints it knows their colours
      const patch = noise(x * 0.42 + 7, y * 0.42, z * 0.42 + plan.seed % 41) + 0.35 * noise(x * 1.3, y * 1.3 + 5, z * 1.3); moss[i] = smooth(-0.1, 0.62, patch * 0.95 + 0.5 * ny - 0.12) * (1 - sand); k = blend(blend(c.rock, c.rock2, clamp(0.4 + 0.45 * band + 0.12 * grain)), c.sand, sand * 0.92); const dim = 0.78 + 0.22 * smooth(0, 0.5, seam); for (let q = 0; q < 3; q++) ink[j + q] = k[q] * dim; glow[i] = 0
      for (const v of plan.vents) { const q = Math.hypot(x - v.x, z - v.z); if (q < v.r * 1.6 && y > -0.2 && y < v.h + 0.7) { const t = clamp(y / v.h); moss[i] = max(moss[i] * (1 - t), 0.85 * smooth(0.02, 0.4, noise(x * 1.1 + 3, y * 1.7, z * 1.1))); glow[i] = smooth(0.45, 1.05, t) * smooth(v.r * 1.6, v.r * 0.6, q) * 0.8 } } continue
    }
    k = blend(k, mo, moss[i] * 0.92); const dark = (1 - 0.42 * wet[i] * (1 - moss[i])) * (0.62 + 0.38 * smooth(0, 0.5, seam + (1 - moss[i]))); for (let q = 0; q < 3; q++) ink[j + q] = k[q] * dark
    // Where seams hold light: the thin threads themselves are drawn finer than the mesh, by whoever paints the stone.
    glow[i] = (1 - moss[i]) * smooth(0.05, 0.4, noise(x * 0.23, y * 0.2, z * 0.23 + plan.seed % 13)) * smooth(0.1, 0.8, y)
    for (const v of plan.vents) { const q = Math.hypot(x - v.x, z - v.z); if (q < v.r * 1.6 && y > -0.2) { const t = clamp(y / v.h), g = smooth(0.35, 1.05, t) * smooth(v.r * 1.6, v.r * 0.6, q); moss[i] *= 1 - t; glow[i] = max(glow[i], g); const hot = blend(c.rock2, c.glow2, 0.55 * g); for (let e = 0; e < 3; e++) ink[j + e] = ink[j + e] * (1 - t) + hot[e] * t } }
  }
  return { position, normal, ink, moss, wet, glow, index: Uint32Array.from(m.index), count: N, triangles: m.index.length / 3 }
}
