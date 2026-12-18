// Solids: the primal shapes grown as plants.
import { add, clamp, cross, curve, frame, GOLDEN, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, tube, turned } from '../core/shapes.js'
import { box, lathe, round } from './geometric.js'
import { stockRoots } from './geometric-crystal.js'
import { ride } from './ride.js'

const UP = [0, 1, 0], frac = x => x - Math.floor(x)
/** Extent of each solid below and above its middle along its own axis, in its radii. */
export const REACH = { sphere: [1, 1], cube: [0.8, 0.8], cone: [0.7, 1.1], cylinder: [0.9, 0.9], disc: [0.2, 0.2], bicone: [1.1, 1.1], dome: [0.25, 0.75] }
const e = 0.05, arc = (a0, a1, n, r = 1, y = 0) => Array.from({ length: n + 1 }, (_, i) => { const b = mix(a0, a1, i / n); return [Math.cos(b) * r, Math.sin(b) * r + y] })
const PROF = {
  sphere: arc(-Math.PI / 2, Math.PI / 2, 14).map(([r, h]) => [r, h, 0, Math.abs(h) < 0.08 ? 1 : 0]),
  cylinder: [[0, -0.9], [1 - e, -0.9, 1, 1], [1, -0.9 + e, 1, 1], [1, 0.9 - e, 1, 1], [1 - e, 0.9, 1, 1], [0, 0.9]],
  disc: [[0, -0.2], [1 - e, -0.2, 1, 1], [1, -0.2 + e, 1, 1], [1, 0.2 - e, 1, 1], [1 - e, 0.2, 1, 1], [0, 0.2]],
  cone: [[0, -0.7], [1 - e, -0.7, 1, 1], [1, -0.7 + e, 1, 1], [0, 1.1]],
  bicone: [[0, -1.1], [1, 0, 1, 1], [0, 1.1]],
  dome: [[0, -0.25], [1 - e, -0.25, 1, 1], ...arc(0, Math.PI / 2, 9, 1, -0.25).map(([r, h], i) => [r, h, i === 0 ? 1 : 0, i === 0 ? 1 : 0])],
}
/** One primal solid of radius 1 along +y of the current frame, middle at the origin. paint(edge 0..1, p, n). */
export function primal(ctx, m, kind, paint) {
  if (kind === 'cube') return box(m, [0.8, 0.8, 0.8], 0.06, (edge, q, p, n) => paint(edge, p, n), ctx.detail < 0.5 ? 1 : 2)
  lathe(m, round(ctx.sides(kind === 'sphere' ? 26 : 22)), PROF[kind], { paint: (q, at, p, n) => paint(q[3] ?? 0, p, n) })
}

/** A frame that stands a cube on one corner: its long diagonal upright, turned by yaw. */
const DIAG = norm([1, 1, 1]), TILT = norm(cross(DIAG, UP)), TILTA = Math.acos(DIAG[1])
const corner = (c, yaw) => { const r = v => rotate(rotate(v, TILT, TILTA), UP, yaw); return { o: c, x: r([1, 0, 0]), y: r([0, 1, 0]), z: r([0, 0, 1]) } }

/** Primals: spheres, cubes, cones and cylinders threaded on stalks, balanced in cairns, hung in mobiles, held up in umbels. */
export function orbfield(ctx, m) {
  const { rng, g, pal, height: H } = ctx, kind = ctx.once('plan', r => r.pick(['threaded', 'cairn', 'mobile', 'umbel', 'threaded']))
  const words = ctx.once('words', r => { const all = ['sphere', 'cube', 'cone', 'cylinder', 'disc', 'bicone']; const w = [r.pick(['sphere', 'sphere', 'cube'])]; while (w.length < r.int(2, 4)) { const k = r.pick(all); if (!w.includes(k)) w.push(k) } return w })
  const look = ctx.once('look', r => ({ glass: r.chance(0.4), gloss: r.range(0.3, 0.9), pearl: r.chance(0.4) ? r.range(0.3, 0.8) : 0, tones: [r.next(), r.next(), r.next()] }))
  // Two hue families and an accent, one per kind of solid; seams carry the light.
  const tone = (k, t) => { const i = words.indexOf(k) % 3, x = clamp(look.tones[i] * 0.5 + t * 0.5); return i === 0 ? pal.discAt(x) : i === 1 ? pal.backAt(x) : pal.nubAt(0.3 + x * 0.7) }
  const solid = (k, f, s, t, flexAt, glowing = 0) => {
    const c = tone(words.includes(k) ? k : words[0], t), clear = k === 'sphere' && look.glass && glowing >= 0 && rng.chance(0.5)
    if (clear) { m.at(f, s * 0.42); flexAt(); primal(ctx, m, 'sphere', () => m.skin(0.6, 0.9).ink(pal.tip).glow(pal.glow2, 0.9 * ctx.lit)) }
    m.at(f, s); flexAt()
    if (clear) lathe(m, round(ctx.sides(26)), PROF.sphere, { glass: true, paint: (q, at, p, n) => m.skin(0.9, 1, 0.4).ink(c).glow(pal.glow, smooth(0.5, 1, q[3] ?? 0) * 0.5 * ctx.lit) })
    else primal(ctx, m, k, (edge, p, n) => m.skin(0.25, look.gloss, look.pearl).ink(c.map(x => x * (0.75 + 0.3 * (n[1] * 0.5 + 0.5))), 0.7 + 0.3 * (n[1] * 0.5 + 0.5)).glow(edge > 0.5 ? pal.glow : pal.glow2, (edge * 0.45 + Math.max(0, glowing)) * ctx.lit))
    m.at()
  }
  const stalk = (pts, w, ph, t0 = 0, t1 = 1) => { m.at(); tube(m, pts, { keepRoot: true, sides: ctx.sides(8), radius: t => w * (1.2 - t * 0.5), paint: (t, a, p) => m.root(pts[Math.round(t * (pts.length - 1))], UP, false).bind(mix(t0, t1, t), ph).flex(0).skin(0.3, 0.5).ink(ctx.mark(pal.stemAt(0.1 + mix(t0, t1, t) * 0.8), p, t), ctx.ground(p)).glow(pal.glow, 0.15 * t * ctx.lit) }) }
  stockRoots(ctx, m, H * 0.05)
  // Shoots: young cones and domes breaking the ground round the foot.
  for (let i = 0, n = rng.int(3, 8); i < n; i++) { const a = i * GOLDEN + rng.range(0, 1), q = H * rng.range(0.06, 0.22), s = H * rng.range(0.018, 0.04), k = rng.pick(['cone', 'dome', 'sphere', words[0]]); solid(k, frame([Math.cos(a) * q, s * (k === 'dome' ? 0.2 : 0.55), Math.sin(a) * q], norm(add(UP, mul([Math.cos(a), 0, Math.sin(a)], rng.range(0, 0.4))))), s, 0.35, () => m.bind(0.02, 0).flex(0), -1) }
  if (kind === 'threaded' || kind === 'umbel') {
    const placed = []
    const n = Math.max(2, Math.min(5, Math.round(kind === 'umbel' ? g.arms * 0.5 : g.arms * 0.7)))
    for (let i = 0; i < n; i++) {
      const a = i * GOLDEN + rng.range(-0.3, 0.3), q = n > 1 ? Math.sqrt((i + 0.5) / n) : 0, h = H * mix(1, 0.55, q) * rng.range(0.85, 1) * (kind === 'umbel' ? 0.82 : 1), out = [Math.cos(a), 0, Math.sin(a)], lean = mix(0.05, 0.4, g.spread) * (0.25 + q), ph = i / n
      const pts = curve([mul(out, H * 0.02), add(mul(out, h * lean * 0.4), [0, h * 0.4, 0]), add(mul(out, h * lean), [0, h, 0])], ctx.k(26, 10)), fs = frames(pts), w = H * g.girth
      stalk(pts, w, ph)
      if (kind === 'threaded') { // beads of every shape, threaded where the stalk passes through their middles
        let t = rng.range(0.32, 0.5); const k0 = rng.int(0, 9)
        for (let j = 0; t < 0.97; j++) {
          const s = H * g.size * (0.5 + 0.9 * Math.sin(Math.PI * t)) * rng.range(0.8, 1.15), k = words[(k0 + j) % words.length], f = fs[Math.round(t * (fs.length - 1))], spin = frame(f.o, f.y, rotate(f.x, f.y, rng.range(0, TAU)))
          if (!placed.some(e => Math.hypot(e[0] - f.o[0], e[1] - f.o[1], e[2] - f.o[2]) < (e[3] + s) * 0.85)) { solid(k, spin, s, t, () => m.anchor(f.o, f.y).bind(t, ph).flex(0, 0, ph), t > 0.85 ? 0.3 : 0); placed.push([...f.o, s]) }
          t += (s * (REACH[k][1] + 0.9)) / h + rng.range(0.02, 0.08)
        }
      } else { // an umbel: spokes out of the stalk's end, a solid on each, a lit one in the middle
        const e = fs[fs.length - 1], m0 = rng.int(9, 18), r = H * rng.range(0.12, 0.2) * g.size / 0.05, k = words[1 % words.length]
        solid(words[0], frame(e.o, e.y), H * g.size * 0.7, 1, () => m.anchor(e.o, e.y).bind(1, ph).flex(0), 0.4)
        for (let j = 0; j < m0; j++) { const b = j * GOLDEN, up = 1 - (j + 0.5) / m0 * 1.2, d = norm(add(mul(e.y, up + 0.35), add(mul(e.x, Math.cos(b)), mul(e.z, Math.sin(b))))), tip = mad(e.o, d, r * rng.range(0.8, 1.1)); m.at(); tube(m, [e.o, mad(e.o, d, r * 0.5), tip], { sides: ctx.sides(5), cap: 'none', radius: () => w * 0.35, paint: s => m.anchor(e.o, e.y).bind(1, ph).flex(r * 0.15, s, ph + j * 0.04).skin(0.4, 0.5).ink(pal.stemAt(0.85 + s * 0.15)).glow(pal.glow, s * 0.3 * ctx.lit) }); solid(k, frame(tip, d), H * g.size * rng.range(0.28, 0.42), 0.9, () => m.anchor(e.o, e.y).bind(1, ph).flex(r * 0.15, 1, ph + j * 0.04)) }
      }
    }
  } else if (kind === 'cairn') { // stacks of solids balanced on points, corners and rims
    const n = Math.max(1, Math.round(g.arms * 0.35))
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + rng.range(-0.4, 0.4), q = n > 1 ? H * rng.range(0.12, 0.25) : 0, ph = i / n, top = H * (i ? rng.range(0.55, 0.85) : 1); let y = 0, x = Math.cos(a) * q, z = Math.sin(a) * q, s = H * g.size * rng.range(1.2, 1.6), j = 0
      const stack = []
      while (y < top * 0.9 && j < 11) {
        const k = j ? rng.pick(words.concat(['cone', 'cube'])) : rng.pick(['cylinder', 'cube', 'sphere', 'dome']), pose = k === 'cube' && j && rng.chance(0.6) ? 'corner' : k === 'cone' && j && rng.chance(0.7) ? 'tip' : k === 'cylinder' && j && rng.chance(0.4) ? 'lying' : 'up'
        const [lo, hi] = pose === 'corner' ? [1.386, 1.386] : pose === 'tip' ? [1.1, 0.7] : pose === 'lying' ? [1, 1] : REACH[k]
        const d = pose === 'corner' ? norm([1, 1, 1]) : pose === 'tip' ? [0, -1, 0] : pose === 'lying' ? rotate([1, 0, 0], UP, rng.range(0, TAU)) : UP
        y += lo * s; stack.push({ k, c: [x, y, z], d, s, t: y / top, pose }); y += hi * s; s *= rng.range(0.74, 0.94); x += rng.range(-0.3, 0.3) * s; z += rng.range(-0.3, 0.3) * s; j++
      }
      const sc = top / Math.max(y, 1e-6)
      stack.forEach((e, j) => { const c = mul(e.c, sc), s = e.s * sc, F = e.pose === 'corner' ? corner(c, a) : frame(c, e.d); solid(e.k, F, s, e.t, () => m.anchor([c[0], c[1] - s, c[2]], UP).bind(e.t * 0.3, ph).flex(0), j === stack.length - 1 ? 0.6 : 0) })
    }
  } else { // a mobile: a stalk holds beams, each balanced on a thread, each end carrying a solid or another beam
    const top = H * rng.range(0.82, 0.95), pts = curve([[0, 0, 0], [H * 0.03, top * 0.5, 0], [0, top, 0]], ctx.k(20, 8)), w = H * g.girth * 1.3
    stalk(pts, w, 0.2, 0, 0.4)
    const beam = (p, L, level, ph, pivot) => {
      const a = rng.range(0, TAU), x = [Math.cos(a), 0, Math.sin(a)], k = mix(0.35, 0.65, rng.next()), A = mad(p, x, -L * k), B = mad(p, x, L * (1 - k)), amp = H * 0.06 * (level + 1)
      ride(m, q => [amp * clamp((p[1] - q[1] + L * 0.3) / (L * 1.6)) + amp * 0.3, 1, ph, pivot], () => {
        m.at(); tube(m, [A, p, B], { sides: ctx.sides(8), radius: () => w * 0.7, paint: () => m.skin(0.4, 0.6).ink(pal.stemAt(0.7)).glow(pal.glow, 0.15 * ctx.lit) })
        solid('sphere', frame(p, UP), w * 1.4, 0.5, () => m.flex(0), 0.5)
        for (const [end, wt] of [[A, 1 - k], [B, k]]) {
          const drop = H * rng.range(0.05, 0.12) * (level ? 1 : 1.5), q = mad(end, UP, -drop)
          m.at(); tube(m, [end, q], { sides: 4, cap: 'none', radius: () => w * 0.15, paint: () => m.skin(0.5, 0.4).ink(pal.threadAt(0.5)).glow() })
          if (level < g.depth - 1 && rng.chance(0.8)) beam(q, L * rng.range(0.45, 0.65), level + 1, frac(ph + 0.37 * (level + 1) + wt), q)
          else { const kk = rng.pick(words), s = H * g.size * rng.range(1.3, 2.1) * (1.2 - level * 0.25); solid(kk, frame(mad(q, UP, -s * REACH[kk][1]), UP, rotate([1, 0, 0], UP, rng.range(0, TAU))), s, 0.6 + level * 0.15, () => m.flex(0), rng.chance(0.3) ? 0.45 : 0) }
        }
      })
    }
    beam(pts[pts.length - 1], H * rng.range(0.38, 0.55), 0, rng.next(), pts[pts.length - 1])
  }
  m.at()
}
