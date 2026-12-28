// The falling sheet: a curtain that leaves the lip, thins as it speeds up and tears into strands at its edges and foot. It follows the free
// fall of its own matter (src/hydraulics.rs and shaders/sheet.wgsl of Ravine, https://github.com/diffusionstudio/procedural-webgpu-vegitation,
// MIT, Copyright (c) 2026 Diffusion Studio Inc.). Thick liquids fall as one slow fold, thin ones as many quick threads. No three.js.
import { clamp, mix } from '../core/math.js'
import { noise } from '../core/noise.js'
/** How a liquid falls: speed 0..1 of free fall you see, threads across it, how much it tears, how much spray it throws. */
export function fallOf(fluid) { const v = fluid.viscosity, thick = clamp((Math.log10(Math.max(v, 1e-4)) + 3) / 5); return { speed: mix(1, 0.12, thick), threads: mix(26, 7, thick), tear: mix(0.62, 0.12, thick), spray: mix(1, 0.05, thick), thick, slow: thick > 0.5 } }
/** fallSheet(plan, { rows, cols }) -> { position, normal, uv (0..1 across, seconds of fall), index, foot: [x, y, z], time }: two skins, the back one narrower. */
export function fallSheet(plan, { rows = 26, cols = 14 } = {}) {
  const g = 9.81, z0 = -plan.long + 1.15, y0 = plan.fallY + 0.42, push = 1.05, T = Math.sqrt(2 * (y0 + 0.1) / g), P = [], N = [], U = [], I = []
  for (const back of [0, 1]) for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const u = i / cols, k = j / rows, t = T * (k < 0.15 ? k * 0.6 : 0.09 + (k - 0.15) * 0.91 / 0.85) , x = (u * 2 - 1) * plan.fallWide * (0.72 - 0.1 * k + (back ? -0.14 : 0)) + 0.1 * noise(u * 5, k * 2, back * 9), y = y0 - 0.5 * g * t * t, z = z0 + push * t - back * 0.22 + 0.16 * noise(u * 6 + 4, k * 1.5, back * 5); P.push(plan.fallX + x, y, z); const dy = -g * t, l = Math.hypot(dy, push); N.push(0.5 * (u * 2 - 1), push / l * 0.4, -dy / l + 0.2); U.push(u, t / T) }
  for (const back of [1, 0]) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = back * (rows + 1) * (cols + 1) + j * (cols + 1) + i, b = a + cols + 1; I.push(a, b, b + 1, a, b + 1, a + 1) }
  return { position: Float32Array.from(P), normal: Float32Array.from(N), uv: Float32Array.from(U), index: Uint32Array.from(I), foot: [plan.fallX, 0, z0 + push * T], time: T }
}
