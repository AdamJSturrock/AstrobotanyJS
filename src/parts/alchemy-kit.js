// What the alchemical plants share: grown glass with a wall and a lip, liquids that lie level in it, metal collars with claws, metals
// that carry their own sky, furrowed wood, leaves, flat-faced crystals, flames, drops, and the old signs of the art.
// Everything is written in the plant's own space (metres). Nothing here draws from a random number that depends on the dial `work`
// (how far the change has got), so a plant has nearly the same skin at every value of it.
// The furrows of limb() follow the same law as wood() in magic-kit.js, so the two teams' trees can stand together.
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { blend, hex, lin2lab, tune } from '../core/color.js'
import { fbm, noise } from '../core/noise.js'
import { frames, surface, tube } from '../core/shapes.js'
import { implicit, limbField } from '../core/implicit.js'
import { ROLE } from '../motion.js'
import { hold } from './canopy.js'

export const UP = [0, 1, 0], DOWN = [0, -1, 0], { sin, cos, abs, PI, min, max, exp, sqrt, floor, round } = Math
/** A colour of the family's own, turned a little with the species' hue and pulled towards its palette. Gold has to stay gold, so both are small. */
export const own = (ctx, h, to = null, k = 0.25) => { const c = tune(hex(h), 0, 1, (ctx.genome.hue ?? 0) * 0.35); return to ? blend(c, to, k) : c }
/** A colour that takes its hue from the plant's palette but keeps to a lightness of ours. */
export const hued = (c, L, k = 1) => { const l = lin2lab(c)[0]; return tune(c, L - l, k) }
export const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
export const bump = (x, w) => exp(-x * x / (w * w))
export const polar = (a, r, y = 0) => [cos(a) * r, y, sin(a) * r]
/** Colours along 0..1 from evenly spaced stops, mixed in OKLab. */
export const stops = (list, t) => { const f = clamp(t) * (list.length - 1), i = min(list.length - 2, floor(f)); return blend(list[i], list[i + 1], f - i) }
/** The same as a table: cheap enough to ask for every vertex. */
export const table = list => { const T = Array.from({ length: 65 }, (_, i) => stops(list, i / 64)); return t => { const f = clamp(t) * 64, i = min(63, floor(f)); return lerp(T[i], T[i + 1], f - i) } }
export const lum = (ctx, k) => k * (0.62 + 0.38 * ctx.lit)
const stand = (m, p, axis, part, bind, flex) => { hold(m, flex?.p ?? p, axis, part); m.bind(bind[0], bind[1]); flex ? m.flex(flex.amount ?? 0, flex.along ?? 1, flex.phase ?? 0) : m.flex(0) }

/** The seven metals, dark to light, as they were counted: each belongs to a planet. */
const METALS = { lead: ['#14171c', '#4b545e', '#8f99a3'], tin: ['#1f2b2c', '#76898a', '#cfe0dc'], iron: ['#140b09', '#66291a', '#c4683c'], copper: ['#3a1208', '#c2562a', '#ffb489'], mercury: ['#080c14', '#5f748c', '#eef8ff'], silver: ['#1a2030', '#93a1b8', '#ffffff'], gold: ['#3d1a02', '#d98408', '#ffe27a'], brass: ['#2c1c08', '#a87a28', '#ecd07c'], verdigris: ['#0a2a28', '#23857a', '#8fe0c4'] }
export const metal = (ctx, name) => METALS[name].map(h => own(ctx, h))
/** Metal at a normal: a deep sky overhead, a bright band lower down, a dark line under the horizon and a warm bounce from below. Those bands are what make it read as metal. */
export const sheen = (M, n, k = 1) => { const y = clamp(n[1] + n[0] * 0.2, -1, 1), band = bump(y - 0.42, 0.27), low = bump(y + 0.72, 0.3), dark = bump(y + 0.16, 0.2); return lerp(lerp(lerp(M[1], M[0], dark * 0.92), M[1], low), M[2], clamp(band * 0.95 + low * 0.18 + 0.12 * smooth(0.7, 1, y)) * k) }

/** The same metal beaten and rubbed: broad soft light, for leaves, where bands would turn into stripes. */
export const satin = (M, n) => { const y = n[1] + n[0] * 0.25; return lerp(lerp(M[0], M[1], smooth(-0.75, 0.45, y)), M[2], 0.8 * smooth(0.25, 1.0, y)) }

/** Bark or skin along nodes [{ p, r, flex, phase }]: ridges that wind and break, dark in the furrows, light in them if lit. tone(t, groove, p) paints it another way. */
export function limb(ctx, m, nodes, { sides = 14, dense = 2, ridges = 6, deep = 0.2, twist = 0.6, flare = 0, lobes = 5, dark, pale, lit = 0, light, cap = 'point', gloss = 0.3, tone = null, depth = 0, shape = null } = {}) {
  const { pal } = ctx, pts = curve(nodes.map(n => [...n.p, n.r, n.flex ?? 0, n.phase ?? 0.5]), max(3, round((nodes.length - 1) * dense * ctx.fine))), N = pts.length - 1, at = (t, k) => { const f = clamp(t) * N, i = min(N - 1, floor(f)); return mix(pts[i][k], pts[i + 1][k], f - i) }
  const F = frames(pts.map(p => p.slice(0, 3))), L = F.length_, o = nodes[0].p[0] * 3.1 + nodes[0].p[2] * 1.7 + (nodes[0].phase ?? 0) * 9, r0 = nodes[0].r, d0 = dark ?? dim(pal.base, 0.6), d1 = pale ?? pal.top
  const groove = (a, t) => { const s = t * L / max(r0, 1e-4), w = twist * s * 0.12, br = 0.5 * noise(s * 0.55 + o, a * 1.5, 1.7), g = abs(sin(a * ridges / 2 + w + br * 1.8 + o)), h = abs(sin(a * (ridges - 1) * 0.5 - w * 0.7 + 1.1 + br * 1.2)); return min(1, g * 1.5) * (0.55 + 0.45 * min(1, h * 1.6)) }
  m.at()
  tube(m, F, {
    keepRoot: true, sides: ctx.sides(max(sides, ctx.detail > 0.6 && sides > 9 ? ridges * 4 : sides)), cap, radius: t => at(t, 3) * (1 + flare * exp(-t * L / (r0 * 1.7))),
    section: (a, t) => (1 - deep * 1.25 * (1 - groove(a, t)) ** 1.6 + deep * 0.35 * sin(t * L / r0 * 1.9 + o) * sin(a + o) + flare * 0.32 * exp(-t * L / (r0 * 1.3)) * cos(a * lobes + o)) * (shape ? shape(a, t) : 1),
    paint: (t, a, p, n) => {
      const g = groove(a, t), s = t * L / max(r0, 1e-4), grain = 0.5 + 0.9 * noise(cos(a) * 5 + o, s * 2.6, sin(a) * 5), k = clamp(0.03 + 0.62 * g ** 2 * (0.45 + 0.55 * t) + 0.3 * grain * g)
      m.root([at(t, 0), at(t, 1), at(t, 2)], F[round(t * N)].y, false).bind(at(t, 4), at(t, 5)).flex(0, 0).skin(0.12, gloss).glow().ink(tone ? tone(t, g, p, n, a) : lerp(d0, d1, k), ctx.ground(p) * (0.25 + 0.75 * g))
      const f = lit ? smooth(0.34, 0.08, g) * lit * (0.35 + 0.65 * smooth(0, 0.25, t)) : 0; if (f > 0.01) m.glow(light ?? pal.glow, lum(ctx, f))
    },
  })
  m.recordLimb({ nodes: pts.map((p, i) => ({ p: p.slice(0, 3), r: p[3], t: i / N, flex: p[4], phase: p[5] })), depth })
  return { F, pts, L, at: t => { const f = F[round(clamp(t) * N)]; return { p: [at(t, 0), at(t, 1), at(t, 2)], r: at(t, 3), flex: at(t, 4), phase: at(t, 5), dir: f.y, x: f.x, z: f.z } } }
}
/** Nodes for limb() along a smooth curve through points. radius(t) in metres, flex(t) how far it sways. */
export const path = (pts, n, radius, flex = () => 0, phase = 0.4) => curve(pts, n).map((p, i) => ({ p, r: radius(i / n), flex: flex(i / n), phase }))

/** A turned body: profile [[radius, height], ...] in metres from c along axis, rounded unless sharp. paint(t, a, p, n, h) sets ink and glow. relief(a, t) multiplies the radius. */
export function lathe(ctx, m, c, axis, profile, { sides = 24, rows = 0, sharp = false, glass = false, thin = false, bind = [0, 0.4], flex = null, part = true, relief = null, paint, hint } = {}) {
  const f = frame(c, axis, hint), n = max(profile.length - 1, ctx.k(rows || (profile.length - 1) * 3, 3)), P = sharp ? null : curve(profile.map(q => [q[0], q[1], 0]), n), nv = sharp ? profile.length * 2 - 3 : n; stand(m, c, f.y, part, bind, flex)
  // Sharp edges are written twice, so each band shades by itself.
  const at = v => { if (!sharp) return P[round(v * n)]; const j = round(v * nv); return profile[(j + 1) >> 1] }
  surface(m, ctx.sides(sides), nv, (u, v) => { const [r, h] = at(v), a = u * TAU, k = max(0, r) * (relief ? relief(a, v) : 1); return add(c, add(mul(f.x, cos(a) * k), add(mul(f.z, sin(a) * k), mul(f.y, h)))) }, { loop: true, glass, thin, paint: (u, v, p, n2) => paint(v, u * TAU, p, n2, at(v)[1]) })
}
/** The dish a point of a turned body lies in: { r, h } at fraction t of its profile. */
export const onProfile = (profile, t) => { const P = curve(profile.map(q => [q[0], q[1], 0]), 40), f = clamp(t) * 40, i = min(39, floor(f)); return { r: mix(P[i][0], P[i + 1][0], f - i), h: mix(P[i][1], P[i + 1][1], f - i) } }

/** A glass vessel with a wall you can see at the lip, and a liquid lying level in it however it leans. wall in metres; liquid: see liquid(). */
export function vessel(ctx, m, c, axis, profile, { wall, tint = [0.75, 0.9, 0.95], clear = 0.95, light = null, glow = 0, sides = 34, rows = 0, bind = [0, 0.4], flex = null, part = true, relief = null, liquid: fill = null, shut = false } = {}) {
  const R = max(...profile.map(q => q[0])), w = wall ?? R * 0.055, inner = profile.map(([r, h], i) => [max(0, r - w), h + (i === 0 ? w : 0)]), all = shut ? profile : [...profile, [profile.at(-1)[0] - w * 0.5, profile.at(-1)[1] + w * 0.55], ...[...inner].reverse()]
  if (fill) liquid(ctx, m, c, axis, inner.map(([r, h]) => [r * 0.985, h]), { sides, bind, flex, part, relief, ...fill })
  lathe(ctx, m, c, axis, all, { sides, rows: rows || all.length * 2.4, glass: true, bind, flex, part, relief, paint: (t, a, p, n) => { m.skin(clear, 1, 0.08).ink(tint, 1).glow(light, light ? lum(ctx, glow) : 0) } })
}
/** A liquid in a turned body, up to world height `level` (metres). Its top is flat, creeps up the wall and carries a ring of froth or light. color at the top, deep at the bottom. */
export function liquid(ctx, m, c, axis, inner, { level, color, deep, light = color, glow = 0.4, top = null, sides = 34, bind = [0, 0.4], flex = null, part = true, relief = null, gloss = 1, boil = 0, metal: M = null } = {}) {
  const f = frame(c, axis), P = curve(inner.map(q => [q[0], q[1], 0]), 48), at = (t, a) => { const x = clamp(t) * 48, i = min(47, floor(x)), r = mix(P[i][0], P[i + 1][0], x - i) * (relief ? relief(a, t) : 1), h = mix(P[i][1], P[i + 1][1], x - i); return add(c, add(mul(f.x, cos(a) * r), add(mul(f.z, sin(a) * r), mul(f.y, h)))) }
  const cut = a => { let t = 0; for (let i = 1; i <= 96; i++) { if (at(i / 96, a)[1] > level) { let lo = (i - 1) / 96, hi = i / 96; for (let k = 0; k < 8; k++) { const q = (lo + hi) / 2; at(q, a)[1] > level ? hi = q : lo = q } return lo } t = i / 96 } return t }
  const n = ctx.sides(sides), C = Array.from({ length: n }, (_, i) => cut(i / n * TAU)), low = c[1] + min(0, P[0][1]), mid = mad(c, f.y, (level - c[1]) / max(0.2, f.y[1])), R = max(...inner.map(q => q[0])); stand(m, c, f.y, part, bind, flex)
  const nv = ctx.k(20, 8), edge = round(nv * 0.62), T = top ?? lerp(color, [1, 1, 1], 0.25), o = c[0] * 9 + c[2] * 5
  surface(m, n, nv, (u, v) => { const i = round(u * n) % n, j = round(v * nv), a = u * TAU; if (j <= edge) return at(C[i] * j / edge, a); const w = at(C[i], a), q = (j - edge) / (nv - edge), p = lerp(w, mid, q); return [p[0], level + R * 0.05 * exp(-q * 9) + boil * R * 0.06 * max(0, noise(p[0] / R * 5 + o, 2, p[2] / R * 5)) * (1 - q * 0.3), p[2]] }, { loop: true, paint: (u, v, p, nn) => {
    const j = round(v * nv), k = clamp((level - p[1]) / max(1e-5, level - low)), rim = j >= edge ? exp(-(j - edge) / (nv - edge) * 5) : smooth(0.12, 0, k); m.skin(0.55, gloss)
    if (M) m.ink(sheen(M, nn), 1).glow(light, lum(ctx, glow)); else m.ink(j > edge ? lerp(color, T, 0.3 + 0.7 * rim) : lerp(color, deep, k ** 0.8), 1).glow(j > edge ? T : lerp(light, deep, k * 0.7), lum(ctx, glow * (0.6 + 0.5 * rim + 0.25 * (1 - k))))
  } })
  return { level, mid, R }
}

/** A round thing with a skin of its own. relief(d, a, h) multiplies the radius; paint(d, p, h, a, n) sets ink and glow; h runs -1..1 along the axis. */
export function orb(ctx, m, c, r, { axis = UP, tall = 1, nu = 14, nv = 10, relief, paint, glass = false, bind = [0, 0.4], flex = null, part = true, hint } = {}) {
  const f = frame(c, axis, hint); stand(m, c, f.y, part, bind, flex)
  surface(m, ctx.sides(nu), ctx.k(nv, 4), (u, v) => { const a = u * TAU, g = v * PI, s = sin(g), h = -cos(g), d = [cos(a) * s, h, sin(a) * s], k = r * (relief ? relief(d, a, h) : 1); return add(c, add(mul(f.x, d[0] * k), add(mul(f.z, d[2] * k), mul(f.y, h * k * tall)))) }, { loop: true, glass, paint: (u, v, p, n) => { const a = u * TAU, g = v * PI, s = sin(g), h = -cos(g); paint([cos(a) * s, h, sin(a) * s], p, h, a, n) } })
}
/** A bead of liquid metal: a mirror with its own sky. */
export const bead = (ctx, m, c, r, M, o = {}) => orb(ctx, m, c, r, { nu: 12, nv: 8, ...o, paint: (d, p, h, a, n) => m.skin(0, 1, o.pearl ?? 0.12).glow(o.light, o.light ? lum(ctx, o.glow ?? 0.2) : 0).ink(sheen(M, n), 1) })
/** A falling drop hanging at p, point upwards, size r. */
export function drop(ctx, m, p, r, { color, light, glow = 0.7, bind = [0, 0.4], flex = null, long = 2.4, glass = false, gloss = 1, deep = color, dir = DOWN } = {}) {
  lathe(ctx, m, p, dir, [[0, 0], [r * 0.12, r * long * 0.18], [r * 0.4, r * long * 0.45], [r * 0.92, r * long * 0.72], [r * 0.86, r * long * 0.9], [0, r * long]], { sides: 10, rows: 9, bind, flex, glass, paint: t => m.skin(0.8, gloss).ink(lerp(deep, color, t), 1).glow(light ?? color, lum(ctx, glow * (0.4 + 0.6 * t))) })
}

/** A cord through points: r a number (metres) or r(t); colour, glow and light may be functions of t. along: where the light has got to, for running waves. */
export function cord(ctx, m, pts, r, { color, light, glow = 0, sides = 6, taper = 1, bind = [0, 0.4], flex = 0, phase = 0, cap = 'round', soft = 0.4, gloss = 0.5, glass = false, ao = 1, stem = false, section, flat = 1, metal: M = null, along = [0, 1], pearl = 0 } = {}) {
  const f = pts[0].o ? pts : frames(pts); hold(m, f[0].o, f[0].y, !stem)
  tube(m, f, { sides: max(3, ctx.sides(sides)), cap, glass, keepRoot: true, section, flat, radius: t => (typeof r === 'function' ? r(t) : r * mix(1, taper, t)), paint: (t, a, p, n) => {
    const b = typeof bind === 'function' ? bind(t) : bind, c = M ? sheen(typeof M === 'function' ? M(t) : M, n) : typeof color === 'function' ? color(t, a) : color, g = typeof glow === 'function' ? glow(t, a) : glow; m.bind(b[0], b[1]).skin(soft, gloss, pearl).flex(flex, mix(along[0], along[1], t), phase).ink(c, ao).glow(light ? (typeof light === 'function' ? light(t) : light) : c, g ? lum(ctx, g) : 0)
  } })
  return f
}
/** Where a closed or open run of points is at fraction t. */
export const onPath = (pts, t) => { const f = clamp(t) * (pts.length - 1), i = min(pts.length - 2, floor(f)); return lerp(pts[i], pts[i + 1], f - i) }

/** A collar of metal that grew round a neck: a rolled band with beads in it, and claws like sepals that hold on to the glass above. claw(a, k 0..1) -> point on the glass. */
export function collar(ctx, m, p, axis, r, M, { tall = 0.5, claws = 0, reach = null, bind = [0, 0.4], light = null, glow = 0.6, studs = 0, flex = null } = {}) {
  const h = r * tall; lathe(ctx, m, p, axis, [[r * 0.92, -h * 0.6], [r * 1.16, -h * 0.5], [r * 1.22, -h * 0.34], [r * 1.05, -h * 0.2], [r * 1.02, h * 0.16], [r * 1.2, h * 0.3], [r * 1.18, h * 0.5], [r * 0.9, h * 0.62]], { sides: 26, rows: 14, bind, flex, relief: a => 1 + 0.012 * cos(a * 9), paint: (t, a, q, n) => m.skin(0.02, 0.85).ink(sheen(M, n), 0.65 + 0.35 * bump(t - 0.5, 0.5)).glow() })
  const f = frame(p, axis), k = ctx.detail < 0.35 ? floor(studs / 2) : studs; for (let i = 0; i < k; i++) { const a = i / k * TAU, d = add(mul(f.x, cos(a)), mul(f.z, sin(a))); orb(ctx, m, mad(p, d, r * 1.06), h * 0.2, { axis: d, nu: 7, nv: 5, bind, flex, paint: () => m.skin(0.6, 1).ink(light ?? M[2], 1).glow(light, light ? lum(ctx, glow) : 0) }) }
  for (let i = 0; i < claws; i++) { const a = (i + 0.5) / claws * TAU, pts = curve([0, 0.33, 0.66, 1].map(t => reach(a, t)), ctx.k(10, 4)); cord(ctx, m, [mad(p, f.y, h * 0.3), ...pts].slice(1), t => h * 0.26 * (1 - t) ** 0.7 + h * 0.03, { M, metal: M, sides: 6, bind, cap: 'point', gloss: 0.85, soft: 0 }) }
}

/** Half-widths of leaves along their length. */
export const LEAF = { lens: v => sin(PI * v ** 0.8) * 0.5, lance: v => sin(PI * v ** 0.55) * 0.36 * (1 - v * 0.25), heart: v => 0.62 * sin(PI * v ** 0.47) ** 0.72, strap: v => 0.3 * smooth(-0.1, 0.18, v) * (1 - v ** 5) ** 0.7, oak: v => sin(PI * v ** 0.7) * 0.56 * (0.58 + 0.42 * abs(cos(v * PI * 3.5)) ** 0.7), spoon: v => 0.07 + 0.5 * smooth(0.35, 0.75, v) * sqrt(max(0, 1 - smooth(0.7, 1.001, v) ** 1.6)), petal: v => 0.1 + 0.52 * smooth(0, 0.7, v) * sqrt(max(0, 1 - max(0, (v - 0.66) / 0.34) ** 2.4)), saw: v => sin(PI * v ** 0.65) * 0.44 * (0.72 + 0.28 * (1 - (v * 9 % 1))) }
/** One leaf from p along dir; gives back spot(u 0..1 across, v 0..1 along), a point on it.  its face towards face. A keeled blade that arches as it goes: curl is the turn in radians from foot to tip, cup how deep the fold is, wave how frilled the edge. */
export function leaf(ctx, m, p, dir, face, L, { shape = LEAF.lens, wide = 0.7, cup = 0.3, curl = 0.5, wave = 0, ribs = 5, c0, c1, edge = c1, vein = 0, rim = 0, all = 0, light = c1, stem = [0.4, 0.4], flex = 0.1, phase = 0, soft = 0.6, gloss = 0.5, pearl = 0, nu = 4, nv = 7, metal: M = null, thick = 0, along = 0, dimple = 0, tone = null, hem = null } = {}) {
  const f = frame(p, dir), zz = sub(face, mul(f.y, dot(face, f.y))), z = len(zz) > 1e-4 ? norm(zz) : f.z, x = cross(f.y, z), cu = max(2, round(ctx.k(nu, 2) / 2) * 2), cv = ctx.k(nv, 3), W = wide * L, fineRibs = clamp((cv / max(ribs, 0.01) - 2.6) / 2) // side veins only where the blade is fine enough to draw them sharp
  hold(m, p, f.y); m.bind(stem[0], stem[1])
  const spine = v => { const a = curl * v; return abs(curl) > 1e-3 ? [L * sin(a) / curl, -L * (1 - cos(a)) / curl, a] : [L * v, 0, 0] }
  const spot = (u, v, under = false) => {
    const s = u * 2 - 1, h = shape(clamp(v, 0.004, 0.999)) * W * (v >= 1 ? 0.04 : 1), [Y, Z, a] = spine(v), up = cup * h * s * s * 0.9 + wave * L * 0.06 * sin(v * 15 + s * 2.4 + phase * 9) * s * s + dimple * L * 0.055 * noise(s * 1.7 + phase * 31, v * 4.3, phase * 17) * (1 - s * s) - (under ? thick * L * (1 - s * s * 0.9) * sin(PI * clamp(v * 0.9 + 0.08)) : 0)
    return add(p, add(mul(x, s * h * (1 - 0.18 * cup)), add(mul(f.y, Y + sin(a) * up), mul(z, Z + cos(a) * up))))
  }, face_ = under => surface(m, cu, cv, (u, v) => spot(u, v, under), { thin: !thick, flip: !under, paint: (u, v, q, n) => {
    const s = abs(u * 2 - 1), mid = 1 - smooth(0, 0.24, s), side = abs(sin((v * ribs - s * 0.7) * PI)) ** 10 * (1 - s * 0.6) * fineRibs; m.skin(soft, gloss, pearl).flex(flex * L, max(along, v), phase)
    if (tone) m.ink(tone(v, s, mid, side, dot(n, z) < 0 && !under ? mul(n, -1) : n), 0.5 + 0.5 * clamp(v + s * 0.5)); else if (M) m.ink(sheen(M, dot(n, z) < 0 && !under ? mul(n, -1) : n), 0.5 + 0.5 * clamp(v + s * 0.5)); else m.ink(lerp(lerp(c0, c1, clamp(v * 0.75 + s * 0.3)), edge, smooth(0.7, 1, s) * 0.8), 0.45 + 0.55 * clamp(v + s * 0.4))
    m.glow(light, lum(ctx, clamp((mid * 0.6 + side * 0.5) * vein + smooth(0.62, 1, s) * rim + all)))
  } }); face_(false); if (thick) face_(true)
  // A rolled edge of another matter, from half way up one side round the tip and down the other: { M, r (of L), from }.
  if (hem && ctx.detail > 0.35) { const n = ctx.k(13, 6), E = []; for (let i = -n; i <= n; i++) { const t = 1 - (1 - (hem.from ?? 0.4)) * (abs(i) / n) ** 1.3; E.push(spot(i < 0 ? 0 : i > 0 ? 1 : 0.5, min(t, 0.985))) } cord(ctx, m, E, t => hem.r * L * (0.35 + 0.65 * sin(PI * t)), { metal: hem.M, bind: stem, flex: flex * L, phase, along: [1, 1], sides: 5, soft: 0, gloss: 1 }) }
  return spot
}

/** A crystal with flat faces: a prism of n sides that ends in a chisel. skew leans its end, so a crop of them does not look machined. */
export function crystal(ctx, m, p, dir, L, r, { n = 6, tip = 0.35, skew = 0.25, c0, c1, c2 = c1, light = c1, glow = 0, bind = [0, 0.4], flex = null, gloss = 1, soft = 0.55, pearl = 0.1, flat = 1, seed = 0, foot = 0.75, glass = false } = {}) {
  const f = frame(p, dir), top = add(mad(p, f.y, L), add(mul(f.x, r * skew * sin(seed * 7)), mul(f.z, r * skew * cos(seed * 5)))), ring = (k, y, lean) => Array.from({ length: n }, (_, i) => { const a = (i + 0.5 * sin(seed)) / n * TAU + seed, q = r * k * (1 + 0.16 * sin(i * 2.3 + seed * 3)); return add(mad(p, f.y, y + lean * r * cos(a + seed)), add(mul(f.x, cos(a) * q), mul(f.z, sin(a) * q * flat))) }), A = ring(foot, 0, 0), B = ring(1, L * (1 - tip), skew)
  stand(m, p, f.y, true, bind, flex); glass ? m.glass() : m.thin(false); m.skin(soft, gloss, pearl)
  const put = (list, cs) => { const v = norm(cross(sub(list[1], list[0]), sub(list[2], list[0]))), i = list.map((q, k) => { const [c, g] = cs[k]; m.ink(c, 1).glow(light, g ? lum(ctx, g) : 0); return m.v(...q, ...v) }); list.length > 3 ? m.quad(...i) : m.tri(...i) }
  const heel = mad(p, f.y, -r * 0.25); for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = 0.86 + 0.14 * sin(i * 2.1 + seed), a = [dim(c0, k), glow * 0.9], b = [dim(c1, k), glow * 0.55]; put([A[j], A[i], B[i], B[j]], [a, a, b, b]); put([B[j], B[i], top], [b, b, [dim(c2, k), glow]]); put([A[i], A[j], heel], [a, a, a]) }
  m.thin(false)
}

/** A tongue of fire or cold fire: a leaf-shaped body that twists as it climbs, white at the foot, coloured in the middle, dark at the tip. */
export function flame(ctx, m, p, dir, L, r, { hot, mid, end, bind = [0, 0.4], phase = 0, bend = 0.25, glow = 0.8, glass = false } = {}) {
  const f = frame(p, dir), a = phase * TAU, s = add(mul(f.x, cos(a)), mul(f.z, sin(a))), n = ctx.k(9, 5), pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return add(mad(p, f.y, L * t), mul(s, L * bend * (sin(t * 4 + phase * 5) * t * 0.5 + t * t * 0.4))) }), F = frames(pts); hold(m, p, f.y); m.bind(...bind)
  tube(m, F, { sides: ctx.sides(7), cap: 'none', keepRoot: true, glass, flat: 0.55, twist: 1.4, radius: t => r * (0.55 * (1 - t) ** 2 + sin(PI * clamp(t * 0.93 + 0.05) ** 0.62) ** 1.2) * (1 - t ** 6) + r * 0.004, paint: t => m.flex(L * 0.14, t, phase).skin(0.95, 0.2).ink(t < 0.4 ? lerp(hot, mid, t / 0.4) : lerp(mid, end, (t - 0.4) / 0.6), 1).glow(t < 0.35 ? lerp(hot, mid, t / 0.35) : lerp(mid, end, (t - 0.35) / 0.65), lum(ctx, glow * (1 - 0.55 * t))) })
}

/** Melted flesh, cloud or slag from balls [{ p, r }]: one skin over all of them. */
export function blobs(ctx, m, balls, { blend: b = 0.8, cell, shape, paint, axis = UP, bind = [0, 0.4], flex = null, base = null, cut = false, part = true } = {}) {
  const field = limbField({ limbs: balls.map(q => ({ nodes: [{ p: q.p, r: q.r, t: 0, flex: 0, phase: 0 }, { p: q.to ?? [q.p[0], q.p[1] + q.r * 0.01, q.p[2]], r: q.r1 ?? q.r, t: 1, flex: 0, phase: 0 }] })) }, { blend: b, cut, shape }), pad = max(...balls.map(q => q.r)) * 0.25, c0 = base ?? balls[0].p; stand(m, c0, axis, part, bind, flex); m.thin(false)
  implicit(m, { near: field.near, min: field.min.map((v, i) => (i === 1 && !cut ? min(...balls.map(q => min(q.p[1], q.to?.[1] ?? 1e9) - q.r)) : v) - pad), max: field.max.map(v => v + pad), cell: cell / (ctx.detail > 0.75 ? 1 : ctx.detail > 0.4 ? 0.7 : 0.42), write: (x, y, z, nx, ny, nz) => paint([x, y, z], [nx, ny, nz]) })
}

const arc = (cx, cy, r, a, b, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + cos(t) * r, cy + sin(t) * r] }), ring = (cx, cy, r, n = 18) => arc(cx, cy, r, 0, TAU, n), cross2 = (x, y, r) => [[[x, y + r], [x, y - r]], [[x - r, y], [x + r, y]]], tri3 = (s, y = 0) => [[-0.48, -0.32 * s + y], [0.48, -0.32 * s + y], [0, 0.5 * s + y], [-0.48, -0.32 * s + y]]
/** The old signs, as strokes within -0.5..0.5: planets for the metals, triangles for the elements, the three principles, and the figure of the stone. */
export const SIGNS = {
  gold: [ring(0, 0, 0.42), ring(0, 0, 0.07, 6)], silver: [arc(-0.06, 0, 0.44, -1.9, 1.9, 14), arc(-0.36, 0, 0.42, -1.16, 1.16, 10)], mercury: [ring(0, 0.06, 0.2, 14), arc(0, 0.46, 0.2, PI, TAU, 8), ...cross2(0, -0.31, 0.16).slice(0, 1), [[-0.15, -0.32], [0.15, -0.32]]],
  copper: [ring(0, 0.2, 0.24, 14), [[0, -0.04], [0, -0.48]], [[-0.17, -0.27], [0.17, -0.27]]], iron: [ring(-0.09, -0.1, 0.28, 14), [[0.11, 0.1], [0.42, 0.42]], [[0.17, 0.42], [0.42, 0.42], [0.42, 0.17]]], tin: [arc(-0.12, 0.24, 0.2, 2.5, -0.9, 9).concat([[-0.34, -0.14], [0.36, -0.14]]), [[0.16, 0.2], [0.16, -0.46]]], lead: [[[-0.16, 0.48], [-0.16, -0.3]], [[-0.36, 0.3], [0.08, 0.3]], arc(0.04, -0.02, 0.21, 2.6, -1.2, 10).concat([[0.02, -0.36], [0.16, -0.48]])],
  sulphur: [tri3(0.62, 0.2), [[0, 0], [0, -0.5]], [[-0.2, -0.26], [0.2, -0.26]]], salt: [ring(0, 0, 0.42), [[-0.42, 0], [0.42, 0]]], fire: [tri3(1)], water: [tri3(1).map(([x, y]) => [x, -y])], air: [tri3(1), [[-0.3, 0.06], [0.3, 0.06]]], earth: [tri3(1).map(([x, y]) => [x, -y]), [[-0.3, -0.06], [0.3, -0.06]]], stone: [ring(0, 0, 0.5, 30), [[-0.43, -0.25], [0.43, -0.25], [0, 0.5], [-0.43, -0.25]], [[-0.17, -0.25], [-0.17, 0.09], [0.17, 0.09], [0.17, -0.25], [-0.17, -0.25]], ring(0, -0.08, 0.17, 16)],
}
/** A sign as raised strokes on a face: p middle, x and y the axes of the page, n out of it, s its size. */
export function sign(ctx, m, name, p, x, y, n, s, { color, light, glow = 0.8, thick = 0.05, bind = [0, 0.4], flex = null, metal: M = null, lift = null } = {}) {
  stand(m, p, n, true, bind, flex); m.skin(0.3, 0.8); m.thin(false)
  for (const line of SIGNS[name]) {
    const P = line.map(q => { const w = add(p, add(mul(x, q[0] * s), mul(y, q[1] * s))); return lift ? lift(w) : w }), base = m.n, w = thick * s, shut = dist(P[0], P.at(-1)) < 1e-4 * s + 1e-9
    P.forEach((q, i) => { const d = norm(sub(P[min(P.length - 1, i + 1)], P[max(0, i - 1)])), sd = norm(cross(n, d)), k = !shut && (i === 0 || i === P.length - 1) ? 0.4 : 1, n1 = norm(add(sd, mul(n, 0.8))), n2 = norm(add(mul(sd, -1), mul(n, 0.8))); m.glow(light, light ? lum(ctx, glow) : 0); for (const [o, up, nn] of [[w * k, -0.1, n1], [0, 0.75 * k, n], [-w * k, -0.1, n2]]) { m.ink(M ? sheen(M, nn) : color, 1); m.v(...mad(mad(q, sd, o), n, w * up), ...nn) } })
    for (let i = 0; i < P.length - 1; i++) { const a = base + i * 3; m.quad(a, a + 1, a + 4, a + 3); m.quad(a + 1, a + 2, a + 5, a + 4) }
  }
}

/** A low bed on the ground, height(x, z, q 0 middle..1 edge) metres, with an uneven edge. */
export function bed(ctx, m, R, height, paint, { sides = 48, rows = 10, c = [0, 0, 0], ragged = 0.12, seed = 0 } = {}) {
  hold(m, [0, 0, 0], UP, false); m.bind(0, 0.3).flex(0).skin(0.05, 0.2)
  const out = a => R * (1 + ragged * (noise(cos(a) * 2.2 + seed, seed, sin(a) * 2.2) + 0.5 * noise(cos(a) * 6 + seed, 3, sin(a) * 6)))
  surface(m, ctx.sides(sides), ctx.k(rows, 5), (u, v) => { const a = u * TAU, r = out(a) * (1 - v), x = c[0] + cos(a) * r, z = c[2] + sin(a) * r; return [x, v <= 0 ? 0.0005 * R : max(0.0005 * R, height(x, z, 1 - v, a)), z] }, { loop: true, paint: (u, v, p, n) => paint(p, 1 - v, u * TAU, n) })
}
/** Low growth over a bed: n blades in tufts, out to R, standing on height y(x, z). */
export function tufts(ctx, m, n, R, { from: r0 = 0, y = 0, size, c0, c1, edge = c1, shape = LEAF.lance, wide = 0.4, light, all = 0 } = {}) {
  const q = ctx.fork('tufts').rng, start = m.n; for (let i = 0, k = ctx.count(n); i < k; i++) { const a = i * GOLDEN, d = mix(r0, R, sqrt((i + 0.5) / k)) * q.range(0.94, 1.06), s = size * q.range(0.6, 1.3), h = typeof y === 'function' ? y(cos(a) * d, sin(a) * d, min(1, d / R)) : y; for (let j = 0; j < 3; j++) { const b = a + j * 2.1 + q.next(); leaf(ctx, m, polar(a, d, h), norm(polar(b, 0.75, 1)), UP, s * (1 - j * 0.15), { shape, wide, cup: 0.4, curl: 0.8, nu: 2, nv: 4, c0, c1, edge, light, all, stem: [0, 0.4], phase: q.next(), flex: 0.12 }) } }
  m.markRole(start, ROLE.LEAF)
}
/** Roots over the ground from a trunk of radius r: n of them, reaching far. */
export function roots(ctx, m, n, r, far, { dark, pale, phase = 0.4, thick = 0.4, turn = 0, tone = null, lit = 0, light, ridges = 4 } = {}) {
  const from = m.n; for (let i = 0; i < n; i++) { const q = ctx.fork('root' + i).rng, a = turn + (i + q.range(-0.2, 0.2)) / n * TAU, L = far * q.range(0.75, 1.15), b = q.range(-0.5, 0.5), P = [polar(a, r * 0.35, r * 1.1), polar(a, r * 1.02, r * 0.52), polar(a + b * 0.12, r + L * 0.35, r * 0.2), polar(a + b * 0.35, r + L * 0.7, r * 0.06), polar(a + b * 0.6, r + L, -r * 0.06)]; limb(ctx, m, path(P, 10, t => r * thick * (1 - t) ** 0.8 + r * 0.02, () => 0, phase), { sides: 9, dense: 1.4, ridges, deep: 0.24, dark, pale, tone, lit, light, depth: 1 }) }
  m.markRole(from, ROLE.ROOT)
}
/** Loose leaves on a run of a limb. */
export const around = (q, a) => add(mul(q.x, cos(a)), mul(q.z, sin(a)))
export { add, blend, clamp, cross, curve, dist, dot, fbm, frame, frames, GOLDEN, hex, hold, len, lerp, mad, mix, mul, noise, norm, perp, ROLE, rotate, smooth, sub, surface, TAU, tube, tune }
