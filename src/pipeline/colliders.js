// Collision capsule generator for game engines (Unity CapsuleCollider, Godot CapsuleShape3D,
// Unreal SphylElem, Blender collision primitives). Works in Node and browser with no three.js.

const dist3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const mid3 = (a, b) => [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5]

/**
 * buildColliders(meshData, options) -> Array<{ name, start, end, center, radius, height, axis, boneIndex }>.
 * Generates trunk and major branch collision capsules from the plant's rig or skeleton, falling back
 * to a bounding capsule for compact or bulbous plants.
 */
export function buildColliders(d, { maxCapsules = 16, minRadiusRatio = 0.015, rig = null } = {}) {
  const H = Math.max(0.05, d.height || (d.max[1] - d.min[1]) || 1)
  const minR = H * minRadiusRatio
  const out = []

  // Prefer rig bones if supplied (so every collider maps directly to a boneIndex for moving/physics rigs!).
  if (rig?.bones?.length > 1) {
    const cands = rig.bones
      .slice(1)
      .filter(b => b.length > H * 0.04 && b.radius >= minR && b.depth <= 1)
      .sort((a, b) => a.depth - b.depth || (b.radius * b.length) - (a.radius * a.length))
      .slice(0, maxCapsules)

    for (let i = 0; i < cands.length; i++) {
      const b = cands[i]
      const dx = b.tail[0] - b.head[0], dy = b.tail[1] - b.head[1], dz = b.tail[2] - b.head[2]
      const len = Math.max(1e-5, Math.hypot(dx, dy, dz))
      out.push({
        name: `UCX_${b.name}`,
        start: [...b.head],
        end: [...b.tail],
        center: mid3(b.head, b.tail),
        radius: +Math.max(b.radius, minR).toFixed(4),
        height: +(len + Math.max(b.radius, minR) * 2).toFixed(4),
        axis: [+(dx / len).toFixed(5), +(dy / len).toFixed(5), +(dz / len).toFixed(5)],
        boneIndex: b.index,
      })
    }
  } else if (d.skeleton?.length) {
    // Directly from recorded skeleton limbs (trunk + thickest primary branches).
    const limbs = d.skeleton
      .filter(l => l.kind !== 'root' && l.depth <= 1 && l.length > H * 0.08 && l.r0 >= minR)
      .sort((a, b) => a.depth - b.depth || (b.r0 * b.length) - (a.r0 * a.length))

    for (const l of limbs) {
      if (out.length >= maxCapsules) break
      const m = l.p.length / 3
      const segs = l.depth === 0 ? Math.min(4, maxCapsules - out.length) : Math.min(2, maxCapsules - out.length)
      for (let s = 0; s < segs && out.length < maxCapsules; s++) {
        const i0 = Math.floor(s / segs * (m - 1))
        const i1 = Math.floor((s + 1) / segs * (m - 1))
        const a = [l.p[i0 * 3], l.p[i0 * 3 + 1], l.p[i0 * 3 + 2]]
        const b = [l.p[i1 * 3], l.p[i1 * 3 + 1], l.p[i1 * 3 + 2]]
        const len = dist3(a, b)
        if (len < H * 0.03) continue
        const r = Math.max((l.r[i0] + l.r[i1]) * 0.5, minR)
        out.push({
          name: `UCX_${l.depth === 0 ? 'Trunk' : 'Branch'}_${out.length + 1}`,
          start: a, end: b, center: mid3(a, b),
          radius: +r.toFixed(4),
          height: +(len + r * 2).toFixed(4),
          axis: [+((b[0] - a[0]) / len).toFixed(5), +((b[1] - a[1]) / len).toFixed(5), +((b[2] - a[2]) / len).toFixed(5)],
          boneIndex: -1,
        })
      }
    }
  }

  // Fallback single bounding capsule for bulbous/compact/non-limbed species.
  if (!out.length) {
    const cx = (d.min[0] + d.max[0]) * 0.5, cz = (d.min[2] + d.max[2]) * 0.5
    const r = Math.max(0.05, Math.min(d.max[0] - d.min[0], d.max[2] - d.min[2]) * 0.35)
    const y0 = d.min[1] + Math.min(r, H * 0.25), y1 = Math.max(y0 + 0.05, d.max[1] - Math.min(r, H * 0.25))
    out.push({
      name: 'UCX_Body_1',
      start: [cx, y0, cz],
      end: [cx, y1, cz],
      center: [cx, (y0 + y1) * 0.5, cz],
      radius: +r.toFixed(4),
      height: +((y1 - y0) + r * 2).toFixed(4),
      axis: [0, 1, 0],
      boneIndex: rig?.bones?.length > 1 ? 1 : 0,
    })
  }
  return out
}
