// What a stone takes up on the ground, for roots that go round it, paths, colliders and scatter that must not overlap.
/**
 * footprintOf(meshData) -> { r, h, reach }: metres in the plant's own space. reach[i] is how far it goes at bearing i / sides * 2 PI
 * (atan2(z, x)) within `low` of its height from the ground, r the widest of them, h its height. Pieces in the air do not count.
 */
export function footprintOf(mesh, { sides = 24, low = 0.12 } = {}) {
  const reach = new Float32Array(sides), P = mesh.position, top = mesh.height * low
  for (let i = 0; i < mesh.count; i++) { if (P[i * 3 + 1] > top) continue; const x = P[i * 3], z = P[i * 3 + 2], k = Math.round((Math.atan2(z, x) / (Math.PI * 2) + 1) * sides) % sides, d = Math.hypot(x, z); if (d > reach[k]) reach[k] = d }
  return { r: Math.max(...reach), h: mesh.height, reach }
}
