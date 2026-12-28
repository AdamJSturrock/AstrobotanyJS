// One field of moving air, or of swell under water, for a whole scene: a branch and everything on it feel the same push at the same moment.
// The long packets that travel down the valley with eddies shearing off them follow shaders/gusts.wgsl of Ravine
// (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, Copyright (c) 2026 Diffusion Studio Inc. src/three/gusts.js
// repeats gustAt() as a shader: change both together.
const { cos, sin } = Math
/** What moves: strength 0 is off. swell: 0 air .. 1 water, where everything goes to and fro together. dir: [x, z]. speed: metres a second. */
export const GUSTS = { strength: 1, dir: [0.541, 0.841], speed: 2.4, swell: 0 }
/** The push at a point: [x, y, z, flutter], about -1..1. */
export function gustAt([x, y, z], t, { strength = 1, dir = GUSTS.dir, speed = 2.4, swell = 0 } = GUSTS) {
  const down = x * dir[0] + z * dir[1], across = x * dir[1] - z * dir[0], travel = down - speed * t - 0.18 * y, packet = 0.5 + 0.5 * sin(0.347 * travel + 0.41 * sin(0.63 * across + 0.424 * t)), surge = 0.35 + 0.85 * packet * packet
  const eddy = 0.71 * across + 0.83 * down + 0.383 * y - 2.19 * t, bend = 0.25 + 0.75 * sin(0.31 * travel + 0.52 * sin(0.38 * across - 0.24 * t)), sweep = 0.35 * cos(0.34 * across + 0.16 * down - 0.91 * t), flutter = surge * (0.6 * sin(0.596 * travel + eddy * 0.5) + 0.4 * sin(eddy * 1.9 + 1.3 * y))
  const sway = sin(0.16 * down - 0.85 * t) + 0.25 * sin(0.31 * down - 1.7 * t + 0.4 * across), a = surge * bend * (1 - swell) + sway * swell, b = surge * sweep * (1 - swell) + 0.22 * sin(0.21 * across - 0.6 * t) * swell
  return [strength * (dir[0] * a + dir[1] * b), strength * (-0.12 * Math.abs(a) + 0.12 * swell * sway), strength * (dir[1] * a - dir[0] * b), strength * flutter * (1 - 0.7 * swell)]
}
