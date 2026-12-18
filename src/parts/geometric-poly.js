// Polyhedra that grow: flowers that unfold their faces, bushes of tetrahedra.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { lathe, poly, SOLIDS } from './geometric.js'
import { stockRoots } from './geometric-crystal.js'

const UP = [0, 1, 0], frac = x => x - Math.floor(x)
const turnTo = (v, n, to) => { const ax = cross(n, to), s = len(ax); return s < 1e-6 ? (dot(n, to) > 0 ? v : rotate(v, perp(n), Math.PI)) : rotate(v, mul(ax, 1 / s), Math.atan2(s, dot(n, to))) }
const spinF = (f, axis, about, a) => ({ o: add(about, rotate(sub(f.o, about), axis, a)), x: rotate(f.x, axis, a), y: rotate(f.y, axis, a), z: rotate(f.z, axis, a) })

/** A solid placed on frame f with radius R, one face down onto f.o, spun by `spin`: its faces as { c, n, v: [corners], k, h } in world space. */
export function placed(S, f, R, spin = 0, down = true) {
  const n0 = norm(S.F[0].reduce((s, i) => add(s, S.V[i]), [0, 0, 0])), inr = len(mul(S.F[0].reduce((s, i) => add(s, S.V[i]), [0, 0, 0]), 1 / S.F[0].length))
  const loc = v => rotate(down ? turnTo(v, n0, [0, -1, 0]) : v, UP, spin), w = v => { const q = loc(v); return add(mad(f.o, f.y, down ? R * inr : 0), add(mul(f.x, q[0] * R), add(mul(f.y, q[1] * R), mul(f.z, q[2] * R)))) }
  const c0 = mad(f.o, f.y, down ? R * inr : 0)
  return { c: c0, faces: S.F.map(F => { const v = F.map(i => w(S.V[i])), c = mul(v.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / v.length), n = norm(sub(c, c0)); return { c, n, v, k: v.length, h: dot(sub(c, c0), f.y) / R } }) }
}

/** A face as a plate: frame on the face, x to its first corner, and its circumradius. */
const plateFrame = face => ({ ...frame(face.c, face.n, sub(face.v[0], face.c)), r: dist(face.v[0], face.c) })
/** Draw a plate of k sides on frame F with circumradius r, thickness th (in r). paint(top, edge, p). */
export function plate(ctx, m, F, k, r, th, paint, glass = false) {
  m.at(F, r); lathe(m, poly(k, ctx.detail < 0.5 ? 1 : 2), [[0, -th], [0.9, -th, 1, 0], [1, 0, 1, 1], [0.9, th, 1, 0], [0, th]], { glass, paint: (q, at, p) => paint(p[1] > 0 ? 1 : 0, Math.max(q[3] ?? 0, at[3] > 0.99 && q[0] > 0.85 ? 0.6 : 0), p) })
}

/** Polyblooms: flowers whose heads are regular solids, unfolding their faces like petals round a lit heart. */
export function polybloom(ctx, m) {
  const { rng, g, pal, height: H } = ctx, kind = ctx.once('solid', r => r.pick(['tetra', 'cube', 'octa', 'dodeca', 'icosa', 'icosa', 'dodeca']))
  const o = ctx.once('bloom', r => ({ cup: r.range(-0.15, 0.25), core: r.pick(['gem', 'stamens', 'both']), veins: r.int(3, 7), reflex: r.range(0.55, 1), facets: r.chance(0.4) ? r.pick([5, 6]) : 0, leaf: r.range(0.35, 0.7) }))
  const n = Math.round(g.arms), S = SOLIDS[kind], R0 = H * (S.F.length > 8 ? 0.085 : 0.11) * g.tipSize / Math.max(1, Math.sqrt(n) * 0.6), heads = []
  stockRoots(ctx, m, H * 0.04)
  for (let i = 0; i < n; i++) {
    const a = i * GOLDEN + rng.range(-0.3, 0.3), q = n > 1 ? Math.sqrt((i + 0.5) / n) : 0, out = [Math.cos(a), 0, Math.sin(a)], h = H * mix(1, 0.6, q) * rng.range(0.88, 1) - R0 * 1.2, ph = i / n, w = H * g.girth * rng.range(0.85, 1.15)
    let lean = mix(0.05, 0.4, g.spread) * (0.3 + q); for (let k = 0; k < 6 && heads.some(e => Math.hypot(e[0] - out[0] * h * lean, e[1] - h, e[2] - out[2] * h * lean) < R0 * 2.4); k++) lean += 0.12
    heads.push([out[0] * h * lean, h, out[2] * h * lean])
    const pts = curve([mul(out, H * 0.015), add(mul(out, h * lean * 0.3), [0, h * 0.4, 0]), add(mul(out, h * lean * 0.85), [0, h * 0.8, 0]), add(mul(out, h * lean), [0, h, 0])], ctx.k(28, 10)), fs = frames(pts), tip = fs[fs.length - 1]
    m.angular = o.facets ? { square: 0, facets: o.facets } : null
    m.at(); tube(m, fs, { keepRoot: true, sides: ctx.sides(10), radius: t => w * (1.2 - t * 0.4 + 0.5 * Math.exp(-t * 16) + 0.9 * smooth(0.9, 1, t)), paint: (t, an, p) => m.root(pts[Math.round(t * (pts.length - 1))], UP, false).bind(t * 0.9, ph).flex(0).skin(0.3, 0.55).ink(ctx.mark(pal.stemAt(0.1 + t * 0.8), p, t), ctx.ground(p)).glow(pal.glow, smooth(0.6, 1, Math.abs(Math.cos(an * (o.facets || 4) / 2))) * 0.2 * t * ctx.lit) })
    m.angular = null
    for (let j = 0, k = rng.int(1, 3); j < k; j++) leaf(ctx, m, fs[Math.round(mix(0.2, 0.6, (j + rng.next()) / k) * (fs.length - 1))], H * g.leafSize * rng.range(0.75, 1.2), o, ph, rng.range(0, TAU))
    head(ctx, m, S, tip, R0 * rng.range(0.85, 1.15), clamp(g.open * rng.range(0.55, 1.25)), o, ph, w)
  }
  m.at()
}

/** One head: the bottom face is a calyx on the stalk; every other face swings out on its lowest edge. */
function head(ctx, m, S, f, R, open, o, ph, w) {
  const { rng, pal } = ctx, P = placed(S, f, R, rng.range(0, TAU)), th = 0.06, seed = rng.next()
  // The heart: a lit gem of the same solid, and stamens out through the gaps.
  const core = placed(S, { ...f, o: P.c }, R * 0.42, rng.range(0, TAU), false)
  if (o.core !== 'stamens') for (const face of core.faces) { const F = plateFrame(face); plate(ctx, m, F, face.k, F.r * 0.97, 0.12, (top, edge) => m.anchor(f.o, f.y).bind(0.9, ph).flex(0).skin(0.7, 1, 0.6).ink(pal.discAt(0.75 + edge * 0.25)).glow(pal.glow2, (0.45 + edge * 0.5) * ctx.lit), true) }
  if (o.core !== 'gem') for (const face of core.faces) for (const vtx of [face.c, ...face.v.slice(0, o.core === 'both' ? 0 : 1)]) { const d = norm(sub(vtx, P.c)), L = R * mix(0.55, 0.85, open) * rng.range(0.85, 1.1); m.at().anchor(P.c, f.y).bind(0.9, ph); tube(m, [mad(P.c, d, R * 0.2), mad(P.c, d, L)], { sides: ctx.sides(5), cap: 'none', radius: t => R * 0.018 * (1.2 - t * 0.5), paint: t => m.flex(L * 0.12, t, ph + d[0] * 0.2).skin(0.6, 0.6).ink(pal.threadAt(t)).glow(pal.glow, t * 0.4 * ctx.lit) }); m.flex(L * 0.12, 1, ph + d[0] * 0.2); turned(m, mad(P.c, d, L - R * 0.02), d, R * 0.035, PROFILES.ball, { sides: ctx.sides(7), paint: () => m.skin(0.7, 0.9).ink(pal.tip).glow(pal.glow2, 0.95 * ctx.lit) }) }
  P.faces.forEach((face, j) => {
    if (face.h < -0.85 * Math.max(...P.faces.map(e => -e.h))) { // the calyx: it stays, and the stalk's lit cup holds it
      const F = plateFrame(face); plate(ctx, m, F, face.k, F.r * 0.95, th * 1.4, (top, edge, p) => m.anchor(f.o, f.y).bind(0.9, ph).flex(0).skin(0.3, 0.6).ink(pal.backAt(0.15 + edge * 0.4)).glow(pal.glow, edge * 0.4 * ctx.lit)); return
    }
    // Solids of many faces keep their lower half as a cup and open only above it.
    if (P.faces.length > 8 && face.h < o.cup) { const F = plateFrame(face); plate(ctx, m, F, face.k, F.r * 0.95, th * 1.2, (top, edge) => m.anchor(f.o, f.y).bind(0.9, ph).flex(0).skin(0.35, 0.6, 0.15).ink(pal.backAt(clamp(0.5 + (face.h + 1) * 0.15 + edge * 0.3))).glow(pal.glow, edge * 0.45 * ctx.lit)); return }
    // Hinge on the lowest edge; low faces fold right back, high ones lift like lids.
    let lo = 0, best = 9; for (let e = 0; e < face.k; e++) { const y = dot(sub(add(face.v[e], face.v[(e + 1) % face.k]), mul(P.c, 2)), f.y); if (y < best) { best = y; lo = e } }
    const A = face.v[lo], B = face.v[(lo + 1) % face.k], axis = norm(sub(B, A)), hinge = mul(add(A, B), 0.5), up01 = P.faces.length > 8 ? clamp((face.h - o.cup) / (1 - o.cup)) : clamp((face.h + 1) / 2), turn = open * mix(2.2 * o.reflex + 0.5, 0.45, up01) * rng.range(0.9, 1.1)
    const s = dist(add(hinge, rotate(sub(face.c, hinge), axis, 0.1)), P.c) > dist(add(hinge, rotate(sub(face.c, hinge), axis, -0.1)), P.c) ? 1 : -1
    const F0 = plateFrame(face), F = spinF(F0, axis, hinge, s * turn), petal = j / P.faces.length
    plate(ctx, m, F, face.k, F0.r * 0.94, th, (top, edge, p) => {
      const x = p[0], z = p[2], vein = Math.abs(Math.sin((x * Math.cos(seed * 6) + z * Math.sin(seed * 6)) * o.veins * Math.PI)) ** 18, mid = 1 - Math.hypot(x, z)
      m.anchor(hinge, F.y).bind(0.9, ph).flex(R * 0.06, clamp(1 - mid), ph + petal * 0.3).skin(top ? 0.35 : 0.65, 0.6, 0.15)
      if (top) m.ink(pal.backAt(clamp(0.45 + up01 * 0.3 + edge * 0.25)), 0.8 + 0.2 * up01).glow(pal.glow, edge * 0.5 * ctx.lit)
      else m.ink(pal.discAt(clamp(0.5 + mid * 0.2 + vein * 0.3 + edge * 0.2)).map((c, i) => mix(c, pal.throat[i], smooth(0.5, 1, 1 - Math.hypot(x, z + 1) / 2) * 0.5)), 0.6 + 0.4 * open).glow(vein > 0.5 ? pal.glow : pal.glow2, (vein * 0.35 + edge * 0.55 + smooth(0.5, 1, mid) * 0.2) * ctx.lit)
    })
  })
  m.at()
}

/** An origami leaf: a rhombus folded down its lit midrib, on a short stalk. */
function leaf(ctx, m, f, L, o, ph, a) {
  const { pal } = ctx, side = rotate(f.x, f.y, a), d = norm(add(mul(side, 1), mul(f.y, 0.6))), n = norm(cross(d, f.y)), fold = o.leaf, base = mad(f.o, side, L * 0.02)
  for (const s of [-1, 1]) {
    const wing = norm(add(mul(n, s * Math.cos(fold)), mul(cross(n, d), Math.sin(fold)))), tip = mad(base, d, L), mid = mad(mad(base, d, L * 0.42), wing, L * 0.3), N = ctx.k(6, 3)
    m.at().anchor(f.o, d)
    surface(m, N, N, (u, v) => { const p = add(mad(base, sub(mid, base), u * (1 - v)), mul(sub(tip, base), v)); return p }, { thin: true, paint: (u, v) => m.bind(0.5, ph).flex(L * 0.15, v, ph + s * 0.1).skin(0.6, 0.5).ink(pal.leafAt(clamp(0.2 + v * 0.6 + (1 - u) * 0.15))).glow(pal.glow, smooth(0.85, 1, 1 - u) * (0.3 + 0.4 * v) * ctx.lit) })
  }
}
