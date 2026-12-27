// What the folklore plants share: living wood, leaves of any outline, lights, stars, letters, flames, sparks and painted far-off places.
// Everything is written in the plant's own space (metres). Nothing here draws from a random number that depends on the dial `spell`,
// so a plant has the same vertices at every value of it and two states can be blended (src/three/magic.js).
import { add, clamp, cross, curve, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { blend, hex, lin2lab, tune } from '../core/color.js'
import { fbm, noise } from '../core/noise.js'
import { frames, surface, tube } from '../core/shapes.js'
import { hold } from './canopy.js'

export const UP = [0, 1, 0], { sin, cos, abs, PI, min, max, exp } = Math
/** A colour of the family's own, turned with the species' hue and pulled a little towards its palette, so seeds differ and the kind stays itself. */
export const own = (ctx, h, to = null, k = 0.3) => { const c = tune(hex(h), 0, 1, (ctx.genome.hue ?? 0) * 0.9); return to ? blend(c, to, k) : c }
/** The same hue kept deep: no lighter than L, a little more colour. Leaves read against a bright sky and their light shows. */
export const rich = (c, L = 0.6, k = 1.25) => { const l = lin2lab(c)[0]; return tune(c, l > L ? L - l : 0, k) }
export const dim = (c, k) => [c[0] * k, c[1] * k, c[2] * k]
export const bump = (x, w) => exp(-x * x / (w * w))
export const flat = (d, n = UP) => norm(sub(d, mul(n, dot(d, n))))
export const polar = (a, r, y = 0) => [cos(a) * r, y, sin(a) * r]

/** Bark along nodes [{ p, r, flex, phase }]: long ridges that wind round the limb, dark in the furrows, with light in them if lit. */
export function wood(ctx, m, nodes, { sides = 14, dense = 2, ridges = 6, deep = 0.2, twist = 0.6, flare = 0, lobes = 5, dark, pale, lit = 0, light, cap = 'point', gloss = 0.3, tone = null, from = 0, depth = 0 } = {}) {
  const { pal } = ctx, pts = curve(nodes.map(n => [...n.p, n.r, n.flex ?? 0, n.phase ?? 0.5]), max(3, Math.round((nodes.length - 1) * dense * ctx.fine))), N = pts.length - 1, at = (t, k) => { const f = clamp(t) * N, i = min(N - 1, Math.floor(f)); return mix(pts[i][k], pts[i + 1][k], f - i) }
  const F = frames(pts.map(p => p.slice(0, 3))), L = F.length_, o = nodes[0].p[0] * 3.1 + nodes[0].p[2] * 1.7 + (nodes[0].phase ?? 0) * 9, r0 = nodes[0].r, d0 = dark ?? dim(pal.base, 0.6), d1 = pale ?? pal.top
  // Two sets of furrows that wind at different rates, broken along their length, so plates of bark form and part.
  const groove = (a, t) => { const s = t * L / max(r0, 1e-4), w = twist * s * 0.12, br = 0.5 * noise(s * 0.55 + o, a * 1.5, 1.7), g = abs(sin(a * ridges / 2 + w + br * 1.8 + o)), h = abs(sin(a * (ridges - 1) * 0.5 - w * 0.7 + 1.1 + br * 1.2)); return min(1, g * 1.5) * (0.55 + 0.45 * min(1, h * 1.6)) }
  m.at().skin(0.12, gloss)
  tube(m, F, {
    keepRoot: true, sides: ctx.sides(max(sides, ctx.detail > 0.6 && r0 > 0 && sides > 9 ? ridges * 4 : sides)), cap, radius: t => at(t, 3) * (1 + flare * exp(-t * L / (r0 * 1.7))),
    section: (a, t) => 1 - deep * 1.25 * (1 - groove(a, t)) ** 1.6 + deep * 0.35 * sin(t * L / r0 * 1.9 + o) * sin(a + o) + flare * 0.32 * exp(-t * L / (r0 * 1.3)) * cos(a * lobes + o),
    paint: (t, a, p) => {
      const g = groove(a, t), T = from + (1 - from) * t, s = t * L / max(r0, 1e-4), grain = 0.5 + 0.9 * noise(cos(a) * 5 + o, s * 2.6, sin(a) * 5), k = clamp(0.03 + 0.62 * g ** 2 * (0.45 + 0.55 * T) + 0.3 * grain * g), c = tone ? tone(T, g, p) : lerp(d0, d1, k)
      m.root([at(t, 0), at(t, 1), at(t, 2)], F[Math.round(t * N)].y, false).bind(at(t, 4), at(t, 5)).flex(0).ink(ctx.mark(c, p, T), ctx.ground(p) * (0.25 + 0.75 * g))
      const f = lit ? smooth(0.34, 0.08, g) * lit * (0.35 + 0.65 * smooth(0, 0.25, t)) : 0; f > 0.01 ? m.glow(light ?? pal.glow, f * ctx.lit) : m.glow()
    },
  })
  m.recordLimb({ nodes: pts.map((p, i) => ({ p: p.slice(0, 3), r: p[3], t: i / N, flex: p[4], phase: p[5] })), depth })
  return { F, pts, L, at: t => ({ p: [at(t, 0), at(t, 1), at(t, 2)], r: at(t, 3), flex: at(t, 4), phase: at(t, 5), dir: F[Math.round(clamp(t) * N)].y, x: F[Math.round(clamp(t) * N)].x, z: F[Math.round(clamp(t) * N)].z }) }
}

/** Half-widths of leaves along their length, 0..1. */
export const LEAF = {
  lens: v => sin(PI * v ** 0.8) * 0.5, lance: v => sin(PI * v ** 0.55) * 0.36 * (1 - v * 0.25), heart: v => 0.62 * sin(PI * clamp(v * 0.94 + 0.06) ** 0.52) ** 0.8, needle: v => 0.12 * sin(PI * v ** 0.4),
  lobed: v => sin(PI * v ** 0.7) * 0.56 * (0.6 + 0.4 * abs(cos(v * PI * 3.5)) ** 0.7), fan: v => 0.75 * v ** 0.9 * (1 - smooth(0.9, 1, v) * 0.85) + 0.02, spoon: v => 0.07 + 0.5 * smooth(0.4, 0.75, v) * (1 - smooth(0.86, 1, v)), frond: v => sin(PI * v ** 0.6) * 0.45 * (0.35 + 0.65 * abs(sin(v * PI * 7)) ** 0.8),
}
/** One leaf from p along dir, its face towards face. o: { shape, wide, cup, curl, wave, c0, c1, edge, vein (light 0..1), rim (light 0..1), light, flex, phase, soft, gloss, nu, nv, stem: flex and rhythm of what it sits on }. */
export function blade(ctx, m, p, dir, face, L, o = {}) {
  const { pal } = ctx, f = frame(p, dir), y = f.y, zz = sub(face, mul(y, dot(face, y))), z = len(zz) > 1e-4 ? norm(zz) : f.z, x = cross(y, z), w = o.shape ?? LEAF.lens, wide = (o.wide ?? 0.7) * L, c0 = o.c0 ?? pal.leafAt(0.1), c1 = o.c1 ?? pal.leafAt(0.75), edge = o.edge ?? c1, cup = o.cup ?? 0.25, curl = o.curl ?? 0.2, wave = o.wave ?? 0, ribs = o.ribs ?? 6, ph = o.phase ?? 0, light = o.light ?? pal.glow
  const nu = ctx.k(o.nu ?? 4, 2) * (o.nu === 2 ? 1 : 1), nv = ctx.k(o.nv ?? 6, 3), b = o.stem ?? [0.6, 0.4], cu = nu % 2 ? nu + 1 : nu
  hold(m, p, y); m.bind(b[0], b[1]).skin(o.soft ?? 0.7, o.gloss ?? 0.45, o.pearl ?? 0)
  surface(m, cu, nv, (u, v) => {
    const s = u * 2 - 1, h = w(clamp(v, 0.001, 0.999)) * wide * (v >= 1 ? 0.02 : 1), a = curl * v * v, X = s * h, Z = (cup * s * s * h * 0.9 - 0.05 * L * (1 - abs(s)) * sin(PI * v)) + wave * L * 0.07 * sin(v * 17 + s * 2 + ph * 9) * abs(s)
    // The blade bends as an arc, so a curled leaf keeps its length.
    const sy = abs(curl) > 1e-3 ? sin(a * 1.0) / max(1e-4, abs(curl) * v || 1e-4) * Math.sign(curl) * v : v, bend = abs(curl) > 1e-3 ? (1 - cos(a)) / (curl * v || 1e-4) * v : 0
    return add(p, add(mul(x, X), add(mul(y, L * mix(v, sy, 0.8)), mul(z, Z - L * bend * 0.9))))
  }, { thin: true, paint: (u, v) => {
    const s = abs(u * 2 - 1), rib = abs(sin((v * ribs - s * 0.8) * PI)) ** 12 * (1 - s * 0.6), mid = 1 - smooth(0, 0.22, s)
    const c = lerp(lerp(c0, c1, clamp(v * 0.7 + s * 0.35)), edge, smooth(0.72, 1, s) * 0.7)
    m.flex((o.flex ?? 0.12) * L, v, ph).ink(ctx.mark(c, add(p, mul(y, v * L)), 0.5), 0.55 + 0.45 * clamp(v + s * 0.4)).glow(light, clamp((mid * 0.6 + rib * 0.5) * (o.vein ?? 0) + smooth(0.7, 1, s) * (o.rim ?? 0) + (o.all ?? 0)) * ctx.lit)
  } })
}

/** A ball with a surface of its own. relief(d) multiplies the radius, paint(d, p, h) sets ink and glow; h runs -1..1 along the axis. */
export function orb(ctx, m, c, r, { axis = UP, tall = 1, nu = 14, nv = 10, relief, paint, glass = false, thin = false, bind = [0.5, 0.4], flex = null, part = true, from = 0, to = 1 } = {}) {
  const f = frame(c, axis); hold(m, flex?.p ?? c, axis, part); m.bind(...bind); flex ? m.flex(flex.amount, flex.along ?? 1, flex.phase ?? 0) : m.flex(0)
  surface(m, ctx.sides(nu), ctx.k(nv, 4), (u, v) => { const a = u * TAU, g = mix(from, to, v) * PI, s = sin(g), h = -cos(g), d = [cos(a) * s, h, sin(a) * s], k = r * (relief ? relief(d, a, h) : 1); return add(c, add(mul(f.x, d[0] * k), add(mul(f.z, d[2] * k), mul(f.y, h * k * tall)))) }, { loop: true, glass, thin, paint: (u, v, p) => { const a = u * TAU, g = mix(from, to, v) * PI, s = sin(g), h = -cos(g); paint([cos(a) * s, h, sin(a) * s], p, h, a) } })
}

/** A thread of light or a thin cord through points. */
export function cord(ctx, m, pts, r, { color, light, glow = 0, sides = 5, taper = 1, bind = [0.5, 0.4], flex = 0, phase = 0, cap = 'round', soft = 0.5, gloss = 0.5, glass = false, ao = 1, stem = false } = {}) {
  const f = frames(pts); hold(m, pts[0], f[0].y, !stem); m.bind(...bind).skin(soft, gloss)
  tube(m, f, { sides: max(3, ctx.sides(sides)), cap, glass, keepRoot: true, radius: t => (typeof r === 'function' ? r(t) : r * mix(1, taper, t)), paint: t => { const c = typeof color === 'function' ? color(t) : color ?? ctx.pal.threadAt(t), g = typeof glow === 'function' ? glow(t) : glow; m.flex(flex, t, phase).ink(c, ao).glow(light ? (typeof light === 'function' ? light(t) : light) : ctx.pal.glow, g * (0.6 + 0.4 * ctx.lit)) } })
}

/** A star with six points: four long in its plane, two short across it. Flat facets, bright at the heart. */
export function star(ctx, m, p, s, { color, light, glow = 1, face = [0, 0, 1], up = UP, thin = 0.16, bind = [0.6, 0.3], flex = null, spin = 0 } = {}) {
  const z = norm(face), q = flat(up, z), y = rotate(len(q) > 0.1 ? q : perp(z), z, spin), x = cross(y, z), D = [[x, 1], [y, 1.25], [mul(x, -1), 1], [mul(y, -1), 1.25], [z, 0.45], [mul(z, -1), 0.45]], c = color ?? ctx.pal.tip, k = thin * s
  hold(m, flex?.p ?? p, y); m.bind(...bind).skin(0.6, 0.9, 0.1); flex ? m.flex(flex.amount, 1, flex.phase ?? 0) : m.flex(0)
  const body = [0, 1, 2, 3].map(i => add(mul(D[i][0], k), mul(D[(i + 1) % 4][0], k)))
  const tri = (a, b, d) => { const n = norm(cross(sub(b, a), sub(d, a))), out = dot(n, add(add(a, b), d)) > 0, N = out ? n : mul(n, -1), V = [a, b, d].map(v => { const l = len(v) / s; m.ink(c, 1).glow(light ?? ctx.pal.glow, glow * mix(1, 0.45, l) * (0.6 + 0.4 * ctx.lit)); const w = add(p, v); return m.v(...w, ...N) }); out ? m.tri(V[0], V[1], V[2]) : m.tri(V[0], V[2], V[1]) }
  m.thin(false)
  for (let i = 0; i < 4; i++) { const a = mul(D[i][0], D[i][1] * s), b0 = body[(i + 3) % 4], b1 = body[i]; for (const zz of [z, mul(z, -1)]) { const h = mul(zz, 0.45 * s * 0.6); tri(a, b0, h); tri(a, b1, h) } }
}

/** Letters of a script nobody has read: a few strokes on a stem, within -0.5..0.5. Returns polylines. */
export function letter(rng) {
  const L = [], arcs = (cx, cy, r, a, b, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + cos(t) * r, cy + sin(t) * r] })
  const k = rng.int(0, 4), up = rng.sign()
  if (k === 0) L.push([[0, -0.5], [0, 0.5]], arcs(0, 0.2 * up, 0.28, -PI / 2, PI * 0.7)); else if (k === 1) L.push(arcs(0, 0, 0.36, 0.6, 5.2, 9), [[-0.12, 0], [0.42, 0]]); else if (k === 2) L.push([[-0.3, -0.5], [0, 0.5 * up], [0.32, -0.4]], [[-0.2, 0.05], [0.24, 0.12]]); else if (k === 3) L.push([[0, -0.5], [0, 0.42]], [[-0.34, 0.3 * up], [0, 0.02], [0.34, 0.3 * up]]); else L.push(arcs(-0.02, 0.22, 0.22, 0, PI * 1.6), arcs(0.02, -0.22, 0.22, PI, PI * 2.6))
  if (rng.chance(0.6)) { const x = rng.range(-0.4, 0.4), y = rng.sign() * 0.42; L.push([[x - 0.05, y], [x + 0.05, y]]) }
  return L
}
/** Letters as raised strokes on a face: p middle, x and y the axes of the page, n out of it. */
export function write(ctx, m, strokes, p, x, y, n, s, { color, light, glow = 1, thick = 0.055, bind = [0.5, 0.4], flex = null, lift = 0.2 } = {}) {
  hold(m, flex?.p ?? p, n); m.bind(...bind).skin(0.4, 0.5); flex ? m.flex(flex.amount, flex.along ?? 1, flex.phase ?? 0) : m.flex(0); m.ink(color ?? ctx.pal.tip, 1).glow(light ?? ctx.pal.glow, glow * (0.6 + 0.4 * ctx.lit)); m.thin(false)
  for (const line of strokes) {
    const P = line.map(q => add(p, add(mul(x, q[0] * s), mul(y, q[1] * s)))), base = m.n, w = thick * s
    // A three-sided ridge: two slopes meeting in a crest, closed at both ends by its own taper.
    P.forEach((q, i) => { const d = norm(sub(P[min(P.length - 1, i + 1)], P[max(0, i - 1)])), side = norm(cross(n, d)), k = i === 0 || i === P.length - 1 ? 0.35 : 1, a = mad(mad(q, side, w * k), n, w * 0.05), b = mad(mad(q, side, -w * k), n, w * 0.05), c = mad(q, n, w * (0.6 + lift) * k); const n1 = norm(add(side, mul(n, 0.8))), n2 = norm(add(mul(side, -1), mul(n, 0.8))); m.v(...a, ...n1); m.v(...c, ...n); m.v(...b, ...n2) })
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 2; k++) { const a = base + i * 3 + k, b = a + 1; m.quad(a, b, b + 3, a + 3) }
  }
}

/** Tongues of fire: soft, hot at the root and dark at the tips. */
export function flame(ctx, m, p, dir, L, { n = 3, wide = 0.26, hot = [1, 0.82, 0.38], mid = [1, 0.32, 0.04], cool = [0.42, 0.03, 0.02], bind = [0.6, 0.4], phase = 0, turn = 0, power = 1, root = null } = {}) {
  const f = frame(p, dir)
  for (let i = 0; i < n; i++) {
    const a = turn + i * GOLDEN, k = i ? mix(0.75, 0.42, i / n) : 1, side = add(mul(f.x, cos(a)), mul(f.z, sin(a))), h = L * k, P = [], N = ctx.k(9, 5)
    for (let j = 0; j <= N; j++) { const t = j / N, sw = sin(t * 4.2 + phase * 9 + i * 2) * 0.13 * t + (i ? 0.16 * sin(t * PI * 0.8) : 0); P.push(add(mad(p, f.y, h * t), add(mul(side, h * sw), mul(cross(side, f.y), h * 0.09 * sin(t * 6 + i + phase * 6) * t)))) }
    hold(m, root ?? p, f.y); m.bind(...bind).skin(0.95, 0.2)
    tube(m, P, { sides: ctx.sides(7), cap: 'point', keepRoot: true, flat: 0.62, twist: 1.2, radius: t => h * wide * (sin(PI * clamp(t * 0.93 + 0.07) ** 0.55) ** 1.15 + 0.01) * (1 - t * 0.25), section: (q, t) => 1 + 0.16 * t * sin(q * 3 + t * 6 + i), paint: t => { const c = t < 0.4 ? lerp(hot, mid, t / 0.4) : lerp(mid, cool, (t - 0.4) / 0.6); m.flex(h * 0.3, t, phase + i * 0.17).ink(dim(c, 0.85), 1).glow(c, clamp((1.05 - t * 0.62) * power)) } })
  }
}

/** A crack of lightning from a to b with a fork or two. */
export function bolt(ctx, m, a, b, r, { rng = ctx.rng, light, color, bind = [0.7, 0.3], forks = 1, jag = 0.16, glow = 1 } = {}) {
  const n = 7, d = sub(b, a), L = len(d), f = frame(a, d), P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, j = i && i < n ? jag * L * sin(PI * t) ** 0.5 : 0; return add(mad(a, d, t), add(mul(f.x, rng.range(-j, j)), mul(f.z, rng.range(-j, j)))) }), draw = (Q, w) => cord(ctx, m, Q, w, { color: color ?? [0.9, 0.95, 1], light, glow, sides: 3, taper: 0.5, bind, cap: 'point' })
  draw(P, r); for (let i = 0; i < forks; i++) { const k = rng.int(2, n - 2), q = P[k], e = add(q, add(mul(d, rng.range(0.12, 0.3)), mul(rng.dir(), L * 0.2))); draw([q, add(lerp(q, e, 0.5), mul(rng.dir(), L * 0.05)), e], r * 0.55) }
}

/** A far-off place painted on a window, in layers: 0 the sky with its great ringed moon and stars, 1..4 ridges in haze, near ones darker, 5 a lit shore.
 *  look: { low, high, sun, land, haze, x, y (the moon), r, seed }; u -0.5..0.5 across, v 0..1 up. Returns [r, g, b, light], or null where the layer is empty. */
export const VISTA_LAYERS = 6
export function vistaLayer(look, k, u, v) {
  const s = look.seed, dx = u - look.x, dy = v - look.y; if (k === 0) {
    const d = Math.hypot(dx, dy) / look.r, sky = lerp(look.low, look.high, smooth(0.25, 0.95, v)); let c = add(sky, mul(look.sun, 0.55 * exp(-d * d * 0.32))), g = 0.62
    const cloud = smooth(0.05, 0.5, fbm(u * 3.2 + s, v * 7.5, s, 4)) * smooth(0.3, 0.5, v); c = lerp(c, add(mul(look.sun, 0.5), mul(look.low, 0.5)), cloud * 0.55)
    const tw = smooth(0.62, 0.8, noise(u * 46 + s, v * 46, 3.1)) * smooth(0.5, 0.8, v) * (1 - cloud); c = add(c, [tw, tw, tw]); g += tw * 0.35
    if (d < 1) { const l = clamp(0.55 + 0.6 * (dx + dy * 0.8) / look.r), cr = noise(dx / look.r * 3 + s, dy / look.r * 3, 7); c = lerp(mul(look.sun, 0.42), look.sun, clamp(l + cr * 0.35)); g = 0.95 }
    const q = Math.hypot(dx, (dy + dx * 0.32) / 0.2) / look.r, ring = smooth(1.5, 1.6, q) * (1 - smooth(2.05, 2.15, q)) * (0.55 + 0.45 * sin(q * 38)); if (!(d < 1 && dy + dx * 0.32 > 0)) c = lerp(c, look.sun, ring * 0.7)
    return [...c.map(x => clamp(x)), clamp(g)]
  }
  if (k === 5) { if (v >= 0.17) return null; const w = bump(u - look.x * (0.5 + v), 0.09 + (0.17 - v) * 0.5) * (0.6 + 0.4 * sin(v * 210 + noise(u * 9, v * 40, s) * 5)); return [...add(lerp(mul(look.low, 0.3), look.land, 0.5), mul(look.sun, w * 0.8)).map(x => clamp(x)), 0.4 + 0.4 * w] }
  const i = k - 1, y = 0.47 - i * 0.095 + 0.085 * (1.2 - i * 0.18) * noise(u * (3 + i * 2.6) + s + i * 7, i, s) + 0.028 * noise(u * (17 + i * 9) + s, i * 3, 1) * (i ? 1 : 0.6); if (v >= y) return null
  const h = i / 3; return [...add(lerp(lerp(look.haze, look.low, 0.35), look.land, 0.25 + 0.75 * h), mul(look.sun, 0.16 * bump((v - y) / 0.012, 1))).map(x => clamp(x)), mix(0.55, 0.3, h)]
}
/** The whole picture, for a plain mesh. src/three/magic.js lays the same layers one behind the other, so they slide as you move. */
export function vista(look, u, v) { for (let k = VISTA_LAYERS - 1; k > 0; k--) { const c = vistaLayer(look, k, u, v); if (c) return c } return vistaLayer(look, 0, u, v) }
/** The place a plant's window looks at, from its own seed and colours. */
export const placeOf = (ctx, r) => { const { pal } = ctx, t = r.int(0, 3), P = [['#ff8a52', '#2a1450', '#ffd9a0', '#120a1e', '#c4527a'], ['#4fe0c8', '#0b2350', '#fff2c4', '#04161c', '#2f8f9a'], ['#ffb84a', '#5a1a3a', '#fff0c0', '#1d0a10', '#d0603a'], ['#7fc4ff', '#160f46', '#ffe6f4', '#080a20', '#6a6ad0']][t]; return { low: own(ctx, P[0], pal.glow, 0.15), high: own(ctx, P[1]), sun: own(ctx, P[2]), land: own(ctx, P[3]), haze: own(ctx, P[4], pal.glow2, 0.15), x: r.range(-0.22, 0.22), y: r.range(0.62, 0.78), r: r.range(0.1, 0.17), seed: +r.range(0, 60).toFixed(2) } }

/** The shape a run of triangles throws on the ground, as one flat dark patch (marching squares on a grid). along: [x, z] metres the shadow goes per metre of height. */
export function shade(m, from, along, cells) {
  const lists = [m.solid, m.veil, m.clear], P = m.posA, q = i => [P[i * 3] + along[0] * P[i * 3 + 1], P[i * 3 + 2] + along[1] * P[i * 3 + 1]]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9
  for (let i = from; i < m.n; i++) { const [x, z] = q(i); x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z) }
  const s = max(x1 - x0, z1 - z0) / cells, X = Math.ceil((x1 - x0) / s) + 4, Z = Math.ceil((z1 - z0) / s) + 4, sub4 = 3, G = new Uint8Array(X * sub4 * Z * sub4), W = X * sub4
  for (const list of lists) for (let t = 0; t < list.length; t += 3) {
    if (list[t] < from) continue; const A = q(list[t]), B = q(list[t + 1]), C = q(list[t + 2]), T = v => [(v[0] - x0) / s * sub4 + 2 * sub4, (v[1] - z0) / s * sub4 + 2 * sub4], [ax, ay] = T(A), [bx, by] = T(B), [cx, cy] = T(C), ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (abs(ar) < 1e-9) continue
    for (let y = max(0, Math.floor(min(ay, by, cy))); y <= max(ay, by, cy); y++) for (let x = max(0, Math.floor(min(ax, bx, cx))); x <= max(ax, bx, cx); x++) { const px = x + 0.5, py = y + 0.5, u = ((bx - px) * (cy - py) - (by - py) * (cx - px)) / ar, v = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) / ar; if (u >= -0.02 && v >= -0.02 && u + v <= 1.02) G[y * W + x] = 1 }
  }
  const D = new Float32Array((X + 1) * (Z + 1)), g = (i, j) => (i < 0 || j < 0 || i >= W || j >= Z * sub4 ? 0 : G[j * W + i])
  for (let j = 0; j <= Z; j++) for (let i = 0; i <= X; i++) { let c = 0, n = 0; for (let b = -2; b < 2; b++) for (let a = -2; a < 2; a++) { c += g(i * sub4 + a, j * sub4 + b); n++ } D[j * (X + 1) + i] = c / n }
  return { cell: s, X, Z, value: (i, j) => D[j * (X + 1) + i], place: (i, j) => [x0 + (i - 2) * s, z0 + (j - 2) * s] }
}
/** Write what shade() found, paint(x, z, depth 0 edge .. 1 inside) setting ink and glow. */
export function layShade(m, S, y, paint, level = 0.34) {
  const seen = new Map(), put = (x, z, d) => { const k = Math.round(x * 4096) + ':' + Math.round(z * 4096); let i = seen.get(k); if (i === undefined) { paint(x, z, d); i = m.v(x, y, z, 0, 1, 0); seen.set(k, i) } return i }
  for (let j = 0; j < S.Z; j++) for (let i = 0; i < S.X; i++) {
    const c = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], v = c.map(q => S.value(...q)), poly = []
    for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4], va = v[k], vb = v[(k + 1) % 4], A = S.place(...a), B = S.place(...b); if (va > level) poly.push([...A, smooth(level, 0.95, va)]); if (va > level !== vb > level) { const t = (level - va) / (vb - va); poly.push([mix(A[0], B[0], t), mix(A[1], B[1], t), 0]) } }
    if (poly.length > 2) { const I = poly.map(q => put(...q)); for (let k = 1; k < I.length - 1; k++) if (I[0] !== I[k] && I[k] !== I[k + 1] && I[0] !== I[k + 1]) m.tri(I[0], I[k], I[k + 1]) }
  }
}
export { add, clamp, cross, curve, dist, dot, fbm, frame, frames, GOLDEN, hold, len, lerp, mad, mix, mul, noise, norm, perp, rotate, smooth, sub, surface, TAU, tube }
