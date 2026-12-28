// The things in a world you walk towards: stone arches, islands in the air, spires. Plain meshes in the ground's own materials:
// each vertex says how much it is rock, green, sand and snow (ground) and how wet, trodden, cracked and shaded it is (extra), as the land's chunks do.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'

/** Collects rings of points into a mesh with smooth normals. */
class Shell {
  constructor() { this.p = []; this.g = []; this.e = []; this.i = [] }
  add(x, y, z, ground, extra = [0, 0, 0, 1]) { this.p.push(x, y, z); this.g.push(...ground); this.e.push(...extra); return this.p.length / 3 - 1 }
  skin(rings, sides) { for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1; this.i.push(a, b, c, b, d, c) } }
  /** Turns every face over: outwards is the other side. */
  turn() { for (let q = 0; q < this.i.length; q += 3) [this.i[q + 1], this.i[q + 2]] = [this.i[q + 2], this.i[q + 1]] }
  done(sides) {
    const P = new Float32Array(this.p), I = new Uint32Array(this.i), n = P.length / 3, N = new Float32Array(P.length)
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const k of [a, b, c]) { N[k] += x; N[k + 1] += y; N[k + 2] += z } }
    if (sides) for (let k = 0; k < n; k += sides + 1) for (let c = 0; c < 3; c++) N[k * 3 + c] = N[(k + sides) * 3 + c] = N[k * 3 + c] + N[(k + sides) * 3 + c] // the seam
    for (let k = 0; k < n; k++) { const l = Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) || 1; for (let c = 0; c < 3; c++) N[k * 3 + c] /= l }
    const u8 = a => Uint8Array.from(a, v => Math.round(clamp(v) * 255)); return { position: P, normal: N, ground: u8(this.g), extra: u8(this.e), index: I, triangles: I.length / 3 }
  }
}

/** A stone arch from foot to foot, in world coordinates. a, b: [x, y, z]; h: how high its middle stands over them. */
export function archMesh(a, b, h, thick, { seed = 1, green = 0.5, snow = 0, crack = 0 } = {}) {
  const m = new Shell(), rings = 84, sides = 26, r = new Rng('arch:' + seed), o = r.range(0, 90), dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ax = -dz / L, az = dx / L, bow = L * r.range(-0.14, 0.14), peak = r.range(0.4, 0.6)
  for (let j = 0; j <= rings; j++) {
    // The last rings of each foot go straight down, so it stands in the ground even where a river has cut the bank away.
    const down = Math.max(0, 3 - j, j - rings + 3), t = clamp((j - 3) / (rings - 6)), w = t < peak ? t / peak * 0.5 : 0.5 + (t - peak) / (1 - peak) * 0.5, up = Math.sin(w * Math.PI) ** 0.62, side = bow * Math.sin(t * Math.PI), x = a[0] + dx * t + ax * side, z = a[2] + dz * t + az * side, y = mix(a[1], b[1], t) + h * up - thick * 0.8 * (1 - up) - down * 5
    // Direction of the arch there, so its rings stand across it.
    const s = (w < 0.5 ? 1 : -1) * Math.min(down ? 9 : 4, h / L * Math.PI * 0.62 * Math.abs(Math.cos(w * Math.PI)) / Math.max(0.08, Math.sin(w * Math.PI) ** 0.38)), l = Math.hypot(1, s), tx = dx / L / l, tz = dz / L / l, ty = s / l, R = thick * mix(1.75, 0.78, up ** 1.5) * (1 + 0.24 * fbm(t * 5, o, 0, 3))
    for (let i = 0; i <= sides; i++) {
      const q = i / sides * TAU, c = Math.cos(q), n = Math.sin(q), X = ax * c + -tx * ty * n, Y = n * (1 - ty * ty) ** 0.5, Z = az * c + -tz * ty * n, l2 = Math.hypot(X, Y, Z) || 1
      const px = x + X / l2 * R, py = y + Y / l2 * R, pz = z + Z / l2 * R, hard = fbm(3, (py + 2.5 * fbm(px / 15, py / 15, pz / 15 + o, 2)) / 3.4 + o, 0, 3), bump = 1 + 0.42 * fbm(px / 11 + o, py / 8, pz / 11, 5) + 0.2 * smooth(-0.12, 0.12, hard) - 0.1, k = R * bump, on = smooth(0.35, 0.8, Y / l2) * smooth(0.55, 0.95, up)
      m.add(x + X / l2 * k * 1.12, y + Y / l2 * k, z + Z / l2 * k * 1.12, [1, on * green, 0, on * snow], [0, 0, crack * smooth(0.5, 0.1, up), mix(0.55, 1, smooth(-0.9, 0.3, Y / l2))])
    }
  }
  m.skin(rings, sides); m.turn(); return m.done(sides)
}

/** An island in the air. top(x, z) gives the height of its upper side, for whatever stands there. */
export function isleMesh(x, y, z, R, { seed = 1, green = 0.9, snow = 0, crack = 0 } = {}) {
  const m = new Shell(), sides = 44, up = 12, down = 18, o = new Rng('isle:' + seed).range(0, 90), rim = q => R * (1 + 0.3 * fbm(Math.cos(q) * 1.6 + o, Math.sin(q) * 1.6, 3, 4))
  const top = (px, pz) => { const d = Math.hypot(px - x, pz - z), q = d / rim(Math.atan2(pz - z, px - x)); return y + R * 0.2 * (1 - q * q) * (0.75 + 0.9 * fbm(px / (R * 0.55) + o, 0, pz / (R * 0.55), 3)) - R * 0.07 * smooth(0.8, 1, q) }
  for (let j = 0; j <= up + down; j++) for (let i = 0; i <= sides; i++) {
    const a = i / sides * TAU, e = rim(a), c = Math.cos(a), s = Math.sin(a), onTop = j <= up, t = onTop ? Math.max(0.001, j / up) : 1 - (j - up) / down, d = e * (onTop ? t : t ** 0.8 * (1 + 0.14 * fbm(c * 3 + o, j * 0.4, s * 3, 3) * (1 - t) * 4)), px = x + c * d, pz = z + s * d
    // Below, the rock hangs in roots and teeth, longest in the middle.
    const deep = onTop ? 0 : R * ((1 - t * t) ** 0.8 * 0.95 + 0.62 * (1 - t) * Math.max(0, fbm(c * t * 3.4 + o, 7, s * t * 3.4, 4) + 0.12) * 2.2 + 0.05), py = onTop ? top(px, pz) : y - R * 0.07 - deep
    m.add(px, py, pz, [onTop ? smooth(0.75, 1, t) : 1, onTop ? green * (1 - smooth(0.85, 1, t) * 0.5) : 0.35 * green * smooth(0.8, 1, t), 0, onTop ? snow : 0], [0, 0, onTop ? 0 : crack * 0.8, onTop ? 1 : mix(0.38, 0.8, t)])
  }
  for (let j = 0; j < up + down; j++) for (let i = 0; i < sides; i++) { const a = j * (sides + 1) + i, b = a + 1, c = a + sides + 1, d = c + 1; m.i.push(a, b, c, b, d, c) }
  return { ...m.done(sides), top, rim }
}

/** A stand of stone needles. ground(x, z): height of the land under them. */
export function spireMesh(x, z, R, H, ground, { seed = 1, snow = 0, green = 0.3, crack = 0 } = {}) {
  const r = new Rng('spire:' + seed), parts = [], n = r.int(3, 6)
  for (let k = 0; k < n; k++) {
    const m = new Shell(), rings = 26, sides = 14, a = k ? r.range(0, TAU) : 0, d = k ? R * r.range(0.55, 1.15) : 0, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, h = H * (k ? r.range(0.3, 0.72) : 1), w = R * (k ? r.range(0.2, 0.34) : 0.42), o = r.range(0, 90), lx = r.range(-0.1, 0.1) * h, lz = r.range(-0.1, 0.1) * h, y0 = ground(cx, cz) - w * 0.7
    for (let j = 0; j <= rings; j++) { const t = j / rings, y = y0 + h * t; for (let i = 0; i <= sides; i++) { const q = i / sides * TAU, c = Math.cos(q), s = Math.sin(q), wide = w * ((1 - t) ** 0.62 * 0.82 + 0.5 * Math.exp(-t * 9) + 0.02) * (1 + 0.34 * fbm(c * 1.3 + o, y / 11, s * 1.3, 4) + 0.12 * fbm(o, y / 2.6, 0, 2)); m.add(cx + lx * t * t + c * wide, y, cz + lz * t * t + s * wide, [1, green * Math.exp(-t * 7), 0, snow * smooth(0.5, 1, t)], [0, 0, crack * Math.exp(-t * 5), mix(0.6, 1, smooth(0, 0.3, t))]) } }
    m.skin(rings, sides); for (let q = 0; q < m.i.length; q += 3) [m.i[q + 1], m.i[q + 2]] = [m.i[q + 2], m.i[q + 1]]; parts.push(m.done(sides))
  }
  return joinMeshes(parts)
}
/** Columns of cooled lava, six sided and broken off at different heights, tallest in the middle. */
export function columnMesh(x, z, R, H, ground, { seed = 1, snow = 0, green = 0.3, crack = 0 } = {}) {
  const r = new Rng('columns:' + seed), m = new Shell(), w = Math.max(0.85, R / 13), n = Math.ceil(R / w / 1.6), o = r.range(0, 90), lean = [r.range(-0.12, 0.12), r.range(-0.12, 0.12)]
  for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
    const cx = (i + (j & 1) * 0.5) * w * 1.74, cz = j * w * 1.51, d = Math.hypot(cx, cz) / R + 0.22 * fbm(cx / R * 1.7 + o, 0, cz / R * 1.7, 3); if (d > 1) continue
    // Broken in steps, so you see stairs and landings rather than a cone.
    const h = H * (1 - d) ** 0.75 * (0.8 + 0.5 * fbm(cx / R * 2.6, o, cz / R * 2.6, 2)) + r.range(0, w * 0.9), y0 = Math.min(ground(x + cx, z + cz), ground(x + cx * 0.9, z + cz * 0.9)) - 2, a0 = 0.5236, y1 = y0 + 2 + Math.max(w * 0.5, h), dim = 0.75 + 0.25 * r.next(), at = k => { const q = a0 + k * TAU / 6; return [Math.cos(q) * w, Math.sin(q) * w] }, off = y => [x + cx + lean[0] * (y - y0), z + cz + lean[1] * (y - y0)]
    for (let k = 0; k < 6; k++) { const [a, b] = at(k), [c, e] = at(k + 1), [bx, bz] = off(y0), [tx, tz] = off(y1), g = [1, 0, 0, 0], low = [0, 0, crack, 0.5 * dim], top = [0, 0, crack * 0.2, dim], p = m.add(bx + a, y0, bz + b, g, low), q = m.add(bx + c, y0, bz + e, g, low), s = m.add(tx + a, y1, tz + b, g, top), t = m.add(tx + c, y1, tz + e, g, top); m.i.push(p, s, q, q, s, t) }
    const [tx, tz] = off(y1), on = green * smooth(0.45, 0.1, h / H), c = m.add(tx, y1 + w * 0.08, tz, [1 - on, on, 0, snow], [0, 0, 0, dim]), rim = Array.from({ length: 7 }, (_, k) => { const [a, b] = at(k); return m.add(tx + a, y1, tz + b, [1 - on, on, 0, snow], [0, 0, 0, dim]) }); for (let k = 0; k < 6; k++) m.i.push(c, rim[k + 1], rim[k])
  }
  return m.done(0)
}
/** A ring of stone standing half sunk in the ground, broken on one side. */
export function ringMesh(x, y, z, R, thick, yaw, { seed = 1, snow = 0, green = 0.4, crack = 0 } = {}) {
  const m = new Shell(), r = new Rng('ring:' + seed), rings = 96, sides = 20, o = r.range(0, 90), gap = r.range(0.12, 0.3), from = r.range(0.2, 0.9), c = Math.cos(yaw), s = Math.sin(yaw), cy = y + R * r.range(0.25, 0.6)
  for (let j = 0; j <= rings; j++) { const t = j / rings, a = from + gap / 2 + t * (TAU - gap), end = Math.min(1, Math.min(t, 1 - t) * 14) ** 0.5, w = thick * (0.45 + 0.55 * end) * (1 + 0.2 * fbm(t * 9, o, 0, 3)), X = Math.cos(a), Y = Math.sin(a)
    for (let i = 0; i <= sides; i++) { const q = i / sides * TAU, u = Math.cos(q), v = Math.sin(q), sq = 1 / Math.max(Math.abs(u), Math.abs(v)) ** 0.55, k = w * sq * (1 + 0.24 * fbm(X * 4 + u + o, Y * 4, v * 1.4, 4)), l = (R + u * k) * X, h = (R + u * k) * Y, d = v * k * 0.9, up = u * Y; m.add(x + c * l - s * d, cy + h, z + s * l + c * d, [1, green * smooth(0.4, 0.85, up), 0, snow * smooth(0.4, 0.9, up)], [0, 0, crack * 0.6, mix(0.6, 1, smooth(-0.8, 0.4, up))]) } }
  m.skin(rings, sides); m.turn(); return m.done(sides)
}
/** Rocks the wind has cut thin at the foot: wide caps on narrow necks. */
export function capMesh(x, z, R, H, ground, { seed = 1, snow = 0, green = 0.6, crack = 0 } = {}) {
  const r = new Rng('caps:' + seed), parts = [], n = r.int(2, 5)
  for (let k = 0; k < n; k++) {
    const m = new Shell(), rings = 34, sides = 24, a = r.range(0, TAU), d = k ? R * r.range(1.1, 2.1) : 0, f = k ? r.range(0.35, 0.75) : 1, cx = x + Math.cos(a) * d, cz = z + Math.sin(a) * d, h = H * f, w = R * f, o = r.range(0, 90), y0 = ground(cx, cz) - 1.5, neck = r.range(0.2, 0.3), cap = r.range(0.62, 0.74)
    for (let j = 0; j <= rings; j++) { const t = j / rings, y = y0 + h * (t < 0.94 ? t : 0.94 + (t - 0.94) * 0.55), wide = t < cap ? mix(neck + 0.3 * Math.exp(-t * 7), 0.98, smooth(cap - 0.2, cap, t) ** 1.6) : Math.sqrt(Math.max(0, 1 - ((t - cap) / (1 - cap)) ** 2.6)), on = smooth(cap + 0.06, 0.97, t)
      for (let i = 0; i <= sides; i++) { const q = i / sides * TAU, u = Math.cos(q), v = Math.sin(q), b = w * wide * (1 + 0.3 * fbm(u * 1.5 + o, y / (h * 0.3), v * 1.5, 4) + 0.13 * smooth(-0.1, 0.1, fbm(o, y / (h * 0.09), 0, 2))); m.add(cx + u * b, y, cz + v * b, [1 - on * green, on * green, 0, on * snow], [0, 0, crack * Math.exp(-t * 4), t < cap ? mix(1, 0.5, smooth(cap - 0.35, cap, t)) : 1]) } }
    m.skin(rings, sides); for (let q = 0; q < m.i.length; q += 3) [m.i[q + 1], m.i[q + 2]] = [m.i[q + 2], m.i[q + 1]]; parts.push(m.done(sides))
  }
  return joinMeshes(parts)
}
/** One block of stone, R across and `tall` high to each side of its middle, with flat broken faces. */
export function boulderMesh(x, y, z, R, tall, { seed = 1, snow = 0, green = 0.4, crack = 0 } = {}) {
  const m = new Shell(), r = new Rng('block:' + seed), o = r.range(0, 90), rings = 8, sides = 11, cuts = Array.from({ length: 7 }, () => { const [a, b, c] = r.dir(); return [a, b, c, r.range(0.55, 0.85)] })
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) { const p = j / rings * Math.PI, q = i / sides * TAU, a = Math.sin(p) * Math.cos(q), b = Math.cos(p), c = Math.sin(p) * Math.sin(q); let k = 1 + 0.22 * fbm(a * 1.4 + o, b * 1.4, c * 1.4, 3); for (const [u, v, w, d] of cuts) { const e = a * u + b * v + c * w; if (e > 0.05) k = Math.min(k, d / e) } const on = smooth(0.35, 0.85, b * k); m.add(x + a * k * R, y + b * k * tall, z + c * k * R, [1, on * green, 0, on * snow], [smooth(0.2, -0.6, b) * 0.8, 0, crack * 0.5, mix(0.55, 1, smooth(-0.7, 0.4, b))]) }
  m.skin(rings, sides); return m.done(sides)
}
/** Several meshes as one. */
export function joinMeshes(parts) {
  const n = parts.reduce((s, p) => s + p.position.length / 3, 0), k = parts.reduce((s, p) => s + p.index.length, 0), out = { position: new Float32Array(n * 3), normal: new Float32Array(n * 3), ground: new Uint8Array(n * 4), extra: new Uint8Array(n * 4), index: new Uint32Array(k), triangles: k / 3 }; let v = 0, i = 0
  for (const p of parts) { out.position.set(p.position, v * 3); out.normal.set(p.normal, v * 3); out.ground.set(p.ground, v * 4); out.extra.set(p.extra, v * 4); for (const x of p.index) out.index[i++] = x + v; v += p.position.length / 3 } return out
}
