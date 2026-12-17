// Dryland parts: strings of windowed beads that pour over whatever holds them, the stones and bowls they pour over, brush flowers.
import { add, clamp, cross, dot, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { smin, smax } from '../core/implicit.js'
import { tube, turned } from '../core/shapes.js'

/** Bead outlines for turned(): the base sits on the string, the window is the far end. */
export const BEADS = {
  pearl: [[0, 0], [0.55, 0.12], [0.92, 0.5], [1, 1], [0.86, 1.52], [0.48, 1.88], [0.12, 2.04], [0, 2.1]],
  tear: [[0, 0], [0.6, 0.2], [0.95, 0.7], [0.88, 1.35], [0.5, 2.05], [0, 2.75]],
  banana: [[0, 0], [0.45, 0.2], [0.58, 0.8], [0.6, 1.7], [0.48, 2.5], [0.2, 2.95], [0, 3.05]],
  coin: [[0, 0], [0.82, 0.08], [1, 0.3], [0.92, 0.55], [0.45, 0.66], [0, 0.68]],
}

/** Gradient of a distance field, normalised. */
export const gradient = (F, p, e) => norm([F(p[0] + e, p[1], p[2]) - F(p[0] - e, p[1], p[2]), F(p[0], p[1] + e, p[2]) - F(p[0], p[1] - e, p[2]), F(p[0], p[1], p[2] + e) - F(p[0], p[1], p[2] - e)])

/**
 * Lay a string over the field F from p, heading `out`: it slides downhill hugging the skin `gap` above it, lets go where the
 * skin faces down, catches again on anything below, and coils on the ground. Returns [{ p, n, free }] one step apart:
 * n points away from what it lies on, free 0..1 how far it may swing.
 */
export function drape(F, p, out, L, step, gap, rng, { curl = 1, floor = 0 } = {}) {
  const down = [0, -1, 0], pts = []; let q = p, v = norm([out[0], 0, out[2]]), dir = v, falling = false, hang = 0, turn = rng.range(-1, 1) * curl
  for (let s = 0; s < L; s += step) {
    const d = F(...q), n = gradient(F, q, step * 0.25)
    if (falling && d < gap * 0.9) falling = false
    if (!falling && d < gap * 3) {
      const gn = dot(down, n); if (gn > 0.3 && q[1] > floor + gap * 2) falling = true
      dir = norm(add(sub(down, mul(n, gn)), mul(sub(v, mul(n, dot(v, n))), 0.75)))
    } else { falling = true; dir = steer(dir, down, 0.45) }
    if (q[1] <= floor + gap * 1.05) { v = rotate(v, [0, 1, 0], turn * step / gap * 0.12); dir = norm([v[0], 0, v[2]]); falling = false }
    const nn = q[1] <= floor + gap * 1.05 ? [0, 1, 0] : falling ? norm([q[0] + 1e-6, 0, q[2]]) : n
    hang = falling ? Math.min(1, hang + step / (L * 0.25)) : Math.max(0, hang - step / (L * 0.12))
    pts.push({ p: q, n: nn, free: hang })
    q = mad(q, dir, step)
    if (!falling && q[1] > floor + gap * 1.05) { const e = F(...q), m = gradient(F, q, step * 0.25); q = mad(q, m, gap - e) }
    if (q[1] < floor + gap) q = [q[0], floor + gap, q[2]]
  }
  return pts
}

/**
 * Beads along a laid string. o: { kind, r, window }. r shrinks towards the young tip. Beads face away from what they lie on, the
 * window outwards, and light runs down the string through them.
 */
export function beadString(ctx, m, pts, o, { phase = 0, A = 0 } = {}) {
  const { pal } = ctx, n = pts.length, prof = BEADS[o.kind], s = o.r, at = i => pts[Math.min(n - 1, i)]
  if (n < 2) return
  m.root(pts[0].p, pts[0].n); m.held = true
  const along = i => i / (n - 1), sw = i => clamp(at(i).free * 1.2)
  tube(m, pts.map(q => q.p), { sides: ctx.sides(4), cap: 'point', radius: t => s * 0.16 * (1 - t * 0.5), paint: t => { const i = Math.round(t * (n - 1)); m.flex(A, sw(i), phase).skin(0.4, 0.5).ink(pal.stemAt(0.45 + t * 0.4), 0.7).glow(pal.glow, 0.25 * ctx.lit) } })
  for (let i = 0; i < n; i++) {
    const q = at(i), t = along(i), k = s * (1 - 0.5 * t ** 1.6) * (o.kind === 'coin' ? 1.2 : 1), tan = norm(sub(at(i + 1).p, at(Math.max(0, i - 1)).p)), side = norm(cross(tan, q.n)), alt = i % 2 ? 1 : -1
    const d = o.kind === 'coin' ? tan : norm(add(add(q.n, mul(side, alt * 0.75)), mul(tan, 0.35))), bend = o.kind === 'banana' ? (v => mul(norm(add(tan, mul(side, alt))), v * v * k * 0.9)) : null
    turned(m, mad(q.p, d, -k * 0.15), d, k, prof, { sides: ctx.sides(8), bend, paint: v => { const w = smooth(o.window - 0.15, o.window + 0.1, v); m.flex(A, sw(i), phase).skin(0.55 + w * 0.4, 0.75 + w * 0.25, w * 0.2).ink(w > 0.5 ? pal.discAt(0.6 + v * 0.35) : pal.leafAt(clamp(0.2 + t * 0.35 + v * 0.3)), 0.45 + 0.55 * v).glow(pal.glow, (w * 0.55 + (i === n - 1 ? 0.4 : 0)) * ctx.lit) } })
  }
  m.held = false
}

/** A brush flower: a stalk that rises and nods, a pompom of long stamens with lit tips. */
export function brush(ctx, m, p, d, L, r, phase) {
  const { pal, rng } = ctx, pts = []; let q = p, e = d
  for (let i = 0; i <= 8; i++) { pts.push(q); q = mad(q, e, L / 8); e = norm(add(steer(e, [0, 1, 0], 0.12), mul(rng.dir(), 0.08))) }
  m.root(p, d); m.held = true
  tube(m, pts, { sides: ctx.sides(5), radius: t => r * 0.08 * (1.2 - t * 0.4), paint: t => m.flex(L * 0.2, t * 0.8, phase).skin(0.4, 0.5).ink(pal.stemAt(0.5 + t * 0.4)).glow() })
  const top = pts[8], n = ctx.count(34) + 6
  turned(m, top, e, r * 0.3, [[0, 0], [0.9, 0.2], [1, 0.6], [0.6, 1], [0, 1.1]], { sides: ctx.sides(8), paint: v => m.flex(L * 0.2, 0.8, phase).ink(pal.throat).glow(pal.glow, 0.3 * ctx.lit) })
  for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 1.4, w = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, dd = norm(add(mul(e, y + 0.4), add(mul(perp(e), Math.cos(a) * w), mul(cross(e, perp(e)), Math.sin(a) * w)))); turned(m, top, dd, r * 0.035, [[1, 0], [0.6, 14], [2.4, 18], [2.2, 21], [0, 23]], { sides: 3, paint: v => m.flex(L * 0.2, 0.8 + v * 0.2, phase).skin(0.6, 0.6).ink(v > 0.75 ? pal.tip : pal.threadAt(v)).glow(pal.glow2, v > 0.75 ? 0.9 * ctx.lit : 0) }) }
  m.held = false
}

/** Things to pour over. Each: { f distance (plain), skin (with texture, for drawing), min, max, crown: [points to grow from], top }. */
export const PERCHES = {
  stone(H, rng, o) {
    const sx = rng.range(0.85, 1.25), sz = rng.range(0.7, 1), top = H * rng.range(0.45, 0.6), R = H * 0.36, c = H * 0.2
    const f = (x, y, z) => smax((Math.hypot(x / sx, (y - c) / 0.85, z / sz) - R) * 0.75, y - top, H * 0.08) + fbm(x / H * 3 + o, y / H * 3, z / H * 3, 3) * H * 0.05
    return { f, skin: (x, y, z) => f(x, y, z) + fbm(x / H * 14 + o, y / H * 14, z / H * 14, 2) * H * 0.008, min: [-R * sx * 1.4, 0, -R * sz * 1.4], max: [R * sx * 1.4, top + H * 0.05, R * sz * 1.4], top, crown: [[0, top, 0]] }
  },
  cairn(H, rng, o) {
    const k = rng.int(3, 5), st = []; let y = 0
    for (let i = 0; i < k; i++) { const s = 1 - i / k * 0.55, rx = H * 0.3 * s * rng.range(0.85, 1.15), ry = H * rng.range(0.07, 0.1) * s, rz = rx * rng.range(0.7, 1); y += ry * (i ? 1.6 : 1); st.push({ c: [rng.range(-1, 1) * H * 0.06 * (i ? 1 : 0), y, rng.range(-1, 1) * H * 0.06 * (i ? 1 : 0)], r: [rx, ry, rz] }); y += ry * 0.4 }
    const f = (x, y2, z) => { let d = 1e3; for (const s of st) { const e = (Math.hypot((x - s.c[0]) / s.r[0], (y2 - s.c[1]) / s.r[1], (z - s.c[2]) / s.r[2]) - 1) * s.r[1] * 0.9; d = d > 900 ? e : smin(d, e, H * 0.015) } return d + fbm(x / H * 4 + o, y2 / H * 4, z / H * 4, 3) * H * 0.012 }
    const t = st[k - 1], top = t.c[1] + t.r[1]
    return { f, skin: (x, y2, z) => f(x, y2, z) + fbm(x / H * 16 + o, y2 / H * 16, z / H * 16, 2) * H * 0.005, min: [-H * 0.42, 0, -H * 0.42], max: [H * 0.42, top + H * 0.03, H * 0.42], top, crown: [[t.c[0], top, t.c[2]]] }
  },
  bowl(H, rng, o) { // a bowl woven of the plant's own roots, raised on a twisted stalk of them
    const yb = H * rng.range(0.42, 0.6), Rb = H * rng.range(0.24, 0.34), dep = H * rng.range(0.13, 0.2), th = H * 0.03, rp = H * rng.range(0.035, 0.06), tw = rng.range(8, 18) * rng.sign()
    const wall = [], N = 10; for (let i = 0; i <= N; i++) { const t = i / N; wall.push([Rb * (0.3 + 0.7 * Math.sin(t * Math.PI / 2) ** 0.8) * (1 + 0.12 * t * t), yb + dep * t ** 1.3]) }
    const segs = [[[0, 0], [0, yb]], ...wall.slice(1).map((q, i) => [wall[i], q]), [[0, yb + dep * 0.94], [wall[9][0] * 0.97, yb + dep * 0.94]]]
    const seg2 = (r, y, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((r - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)); return Math.hypot(r - a[0] - dx * t, y - a[1] - dy * t) }
    const nl = rng.int(4, 7), legs = Array.from({ length: nl }, (_, i) => { const a = i / nl * TAU + o + rng.range(-0.3, 0.3), q = H * rng.range(0.13, 0.24); return [Math.cos(a) * q, Math.sin(a) * q, a] }), seg3 = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d)); return [Math.hypot(...sub(p, mad(a, d, t))), t] }
    const f = (x, y, z) => { const r = Math.hypot(x, z); let d = y > yb * 0.4 ? seg2(r, y, segs[0]) - rp : 1e3; for (const [lx, lz] of legs) { const knee = [lx * 0.55, yb * 0.16, lz * 0.55], [e1, t1] = seg3([x, y, z], [lx, -H * 0.01, lz], knee), [e2] = seg3([x, y, z], knee, [0, yb * 0.46, 0]); d = smin(d, Math.min(e1 - rp * mix(0.35, 0.5, t1), e2 - rp * 0.55), rp * 0.6) } for (let i = 1; i < segs.length; i++) d = smin(d, seg2(r, y, segs[i]) - th, th * 0.8); return d + fbm(x / H * 5 + o, y / H * 5, z / H * 5, 2) * H * 0.018 }
    return { f, skin: (x, y, z) => { const a = Math.atan2(z, x), r = Math.hypot(x, z), stalk = smooth(yb, yb * 0.9, y); return f(x, y, z) + H * 0.01 * (stalk * Math.abs(Math.sin(a * 6 + y / H * tw)) ** 0.6 + (1 - stalk) * Math.sin(a * 18 + y / H * 60) * Math.sin(a * 18 - y / H * 60)) - H * 0.002 * (r < Rb * 0.25 ? 0 : 1) }, min: [-Rb * 1.3, 0, -Rb * 1.3], max: [Rb * 1.3, yb + dep + th * 2, Rb * 1.3], top: yb + dep * 0.94 + th, crown: [[0, yb + dep * 0.94 + th, 0]], woven: true, yb }
  },
}
