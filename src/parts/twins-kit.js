// The few shapes the twins of src/families/twins.js are made of: stems that sway, leaves that arch, flowers, beads and hanging
// strings. Everything rides what it grows on: a part takes the sway (flex, phase) of the spot on the stem it sits on.
import { add, clamp, cross, frame, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { blend, tune } from '../core/color.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'

export const UP = [0, 1, 0]
export const flat = a => [Math.cos(a), 0, Math.sin(a)]
export const bell = (v, a = 0.7, b = 0.7) => Math.max(0, v) ** a * Math.max(0, 1 - v) ** b
/** A frame at o that grows along y and faces up as far as it can: leaves lie with their face to the light. */
export const aim = (o, y, up = UP) => { y = norm(y); let x = cross(y, up); if (Math.hypot(...x) < 1e-4) x = cross(y, [0.3, 0.1, 1]); x = norm(x); return { o, x, y, z: cross(x, y) } }
export const paler = (c, k = 0.12) => tune(c, k, 0.95), deeper = (c, k = 0.14) => tune(c, -k, 1.1)

/** Points of a stem: starts at o along dir, steers by bend(t, dir) as it goes. */
export function reach(o, dir, L, n, bend) { const pts = [o]; let d = norm(dir); for (let i = 1; i <= n; i++) { if (bend) d = norm(bend(i / n, d)); pts.push(mad(pts[i - 1], d, L / n)) } return pts }

/**
 * A stem along pts, radius r0 to r1. flex [at its foot, at its tip]. Returns at(t) -> { p, x, y, z, r, flex, phase } for whatever grows on it.
 * swell(t): radius multiplier; section(a, t): round the stem; colour(t, a, p), glow(t, a, p) -> [rgb, amount].
 */
export function stalk(ctx, m, pts, { r0, r1 = r0 * 0.4, taper = 1, flex = [0, 0.6], bow = 1.4, phase = 0.3, sides = 10, section, swell, colour, glow, cap = 'round', flare = 0, depth = 0, twist = 0, skin = [0.3, 0.5, 0], tone = [0.05, 0.75], glass = false, square, facets } = {}) {
  const N = pts.length - 1, F = frames(pts), rad = t => mix(r0, r1, t ** taper) * (1 + flare * Math.exp(-t * 11)) * (swell ? swell(t) : 1), bend = t => mix(flex[0], flex[1], clamp(t) ** bow)
  m.at().skin(...skin)
  tube(m, F, { keepRoot: true, sides: ctx.sides(sides), section, radius: rad, cap, twist, glass, ...(square !== undefined ? { square } : {}), ...(facets ? { facets } : {}),
    paint: (t, a, p) => { const i = Math.round(t * N), g = glow?.(t, a, p); m.root(pts[i], F[i].y, false).bind(bend(t), phase).flex(0).ink(ctx.mark(colour ? colour(t, a, p) : ctx.pal.stemAt(mix(tone[0], tone[1], t)), p, t), ctx.ground(p)); g ? m.glow(g[0], g[1] * ctx.lit) : m.glow() } })
  if (!glass) m.recordLimb({ nodes: pts.map((p, i) => ({ p, r: rad(i / N), t: i / N, flex: bend(i / N), phase })), depth })
  return { F, pts, len: F.length_, at(t) { const f = clamp(t) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i, A = F[i], B = F[i + 1], q = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; return { p: q(A.o, B.o), x: norm(q(A.x, B.x)), y: norm(q(A.y, B.y)), z: norm(q(A.z, B.z)), r: rad(t), flex: bend(t), phase } } }
}
/** The direction out of a stem at angle a round it. */
export const out = (s, a) => add(mul(s.x, Math.cos(a)), mul(s.z, Math.sin(a)))
/** Sit the next part on spot s of a stem. */
export const on = (m, s) => m.bind(s.flex, s.phase).flex(0).glow()

/**
 * A leaf or petal along +y of f, face to +z, L long. w(v, side) half width as a share of L. curl bends it back, away from its face;
 * fold: V along the midrib; cup: edges up; ruffle: waves in the margin. colour(v, x) with x -1..1; lit: how much its veins shine, edge: its rim.
 */
export function leaf(ctx, m, f, L, { w = v => 0.3 * bell(v), curl = 0.6, start = 0, fold = 0.2, cup = 0, ruffle = 0, waves = 4, veins = 7, nu = 4, nv = 9, colour, lit = 0.25, edge = 0, sway = 0.12, phase = 0.3, along = [0, 1], soft = 0.7, gloss = 0.5, pearl = 0, vein = 'side', glow, shade = 0.5, rib = 0.2, glass = false, pin } = {}) {
  const { pal } = ctx, G = glow ?? pal.glow, cu = ctx.k(nu, 2), cv = ctx.k(nv, 3); m.at(f, L); pin?.()
  surface(m, cu, cv, (u, v) => {
    const x = u * 2 - 1, ax = Math.abs(x), a = start + curl * v, s = Math.abs(curl) < 1e-3 ? v : (Math.sin(a) - Math.sin(start)) / curl, d = Math.abs(curl) < 1e-3 ? 0 : (Math.cos(start) - Math.cos(a)) / curl, W = w(v, Math.sign(x) || 1) + 0.002
    const h = ax * W * fold + ax * ax * W * cup + ruffle * ax * ax * Math.sin(v * waves * TAU + (x > 0 ? 1.3 : 0)) * 0.12 * smooth(0, 0.25, v)
    return [x * W, s + Math.sin(a) * h, -d + Math.cos(a) * h]
  }, { thin: !glass, glass, paint: (u, v) => {
    const x = u * 2 - 1, ax = Math.abs(x), mid = 1 - smooth(0, rib, ax), side = vein === 'side' ? Math.abs(Math.sin((v * veins - ax * 1.1) * Math.PI)) ** 18 * (1 - ax * 0.6) : vein === 'long' ? Math.abs(Math.cos(x * veins * Math.PI / 2)) ** 14 : 0, k = Math.max(mid, side * 0.8), e = smooth(0.8, 1, ax)
    m.flex(sway, mix(along[0], along[1], v), phase).skin(soft, gloss, pearl).ink(colour ? colour(v, x, k) : pal.leafAt(clamp(0.12 + v * 0.4 + ax * 0.18)), mix(shade, 1, smooth(0, 0.4, v))).glow(G, clamp(k * lit * (1 - v * 0.4) + e * edge) * ctx.lit)
  } })
  m.at()
}
/** The point and direction of that same leaf's midrib at v (for dew, spines and beads on it), x across. */
export function onLeaf(f, L, v, { curl = 0.6, start = 0, x = 0, wide = 0 } = {}) {
  const a = start + curl * v, s = Math.abs(curl) < 1e-3 ? v : (Math.sin(a) - Math.sin(start)) / curl, d = Math.abs(curl) < 1e-3 ? 0 : (Math.cos(start) - Math.cos(a)) / curl, p = [x * wide * L, s * L, -d * L]
  return { p: add(f.o, add(add(mul(f.x, p[0]), mul(f.y, p[1])), mul(f.z, p[2]))), n: norm(add(mul(f.y, Math.sin(a)), mul(f.z, Math.cos(a)))), t: norm(add(mul(f.y, Math.cos(a)), mul(f.z, -Math.sin(a)))) }
}

/** A flower at f: rings of petals round +y. rings: [{ n, L, open (radians from the axis), w, curl, ...leaf options }]. eye: size of its middle. */
export function flower(ctx, m, f, R, { rings, eye = 0.16, colour, heart, phase = 0.3, sway = 0.1, stamens = 0, tall = 0.5, lit = 0.35, edge = 0.25, spin = 0 } = {}) {
  const { pal } = ctx, st = { flex: m.b[0], phase: m.b[1] }
  rings.forEach((q, k) => { for (let i = 0; i < q.n; i++) {
    const a = spin + (i + (k % 2) * 0.5) / q.n * TAU + (q.jitter ? ctx.rng.range(-q.jitter, q.jitter) : 0), r = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), d = add(mul(f.y, Math.cos(q.open)), mul(r, Math.sin(q.open))), o = mad(f.o, r, R * eye * 0.6)
    m.bind(st.flex, st.phase); leaf(ctx, m, aim(o, d, add(f.y, mul(r, -0.9))), R * (q.L ?? 1), { nu: 4, nv: 7, fold: 0.05, cup: 0.5, lit, edge, sway, phase, veins: 5, vein: 'long', colour: q.colour ?? colour ?? ((v, x) => pal.discAt(clamp(0.1 + v * 0.8 + Math.abs(x) * 0.15))), w: q.w ?? (v => 0.34 * bell(v, 0.6, 0.45)), curl: q.curl ?? 0.4, ruffle: q.ruffle ?? 0, ...q.more })
  } })
  if (eye) { m.bind(st.flex, st.phase); turned(m, f.o, f.y, R * eye, PROFILES.bead, { sides: ctx.sides(10), paint: v => m.flex(sway * R * 0.2, 0, phase).skin(0.5, 0.6).ink(heart ?? pal.throat).glow(pal.glow, (0.25 + 0.5 * v) * ctx.lit) }) }
  for (let i = 0; i < (stamens && ctx.count(stamens)); i++) { const a = i * 2.39996, s = 0.25 + 0.5 * Math.sqrt((i + 0.5) / stamens), r = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a))), d = norm(add(f.y, mul(r, s)))
    m.bind(st.flex, st.phase); turned(m, mad(f.o, r, R * eye * 0.5), d, R * tall, [[0.012, 0], [0.01, 0.75], [0.05, 0.84], [0.05, 0.95], [0, 1]], { sides: 4, paint: v => m.flex(sway * R, v, phase).skin(0.6, 0.5).ink(v > 0.6 ? pal.tip : pal.threadAt(v)).glow(pal.glow2, v > 0.6 ? 0.7 * ctx.lit : 0) }) }
  m.at()
}

/** A clear bead with a lit seed in it, on spot s, along d. */
export function lamp(ctx, m, p, d, r, { shell, seed, light = 0.9, sway = 0, phase = 0.3, along = [0, 0], profile = PROFILES.ball, clear = 0.85, sides = 12, kernel = 0.42, glow, pin } = {}) {
  const { pal } = ctx, f = frame(p, d), c = mad(p, f.y, r * 0.95), k = profile === PROFILES.ball ? 1 : 1.2; pin ??= () => m.anchor(p, f.y)
  m.at(); m.root(p, f.y)
  turned(m, mad(c, f.y, -r * kernel), f.y, r * kernel, PROFILES.ball, { sides: ctx.sides(8), paint: v => { pin(); m.flex(sway, along[1], phase).skin(0.6, 0.6).ink(seed ?? pal.tip).glow(glow ?? pal.glow, light * ctx.lit) } })
  turned(m, p, f.y, r * (1 / k + (k - 1)), profile, { glass: true, sides: ctx.sides(sides), paint: v => { pin(); m.flex(sway, mix(along[0], along[1], Math.min(1, v * 2)), phase).skin(clear, 0.95, 0.35).ink(shell ?? pal.rim).glow(glow ?? pal.glow, 0.06 * ctx.lit) } })
  m.at()
}
/** A string hanging (or trailing) from spot s, with beads along it. pts in world space. bead(i, p, dir, k 0..1) draws one. */
export function string(ctx, m, s, pts, { r = 0.002, sway = 0.1, beads = 0, bead, colour, lit = 0.15, from = 0.1, pin } = {}) {
  const N = pts.length - 1, F = frames(pts), { pal } = ctx; pin ??= () => m.anchor(pts[0], F[0].y) // pin: the pivot of the body it hangs from, when that body closes for the season
  m.at(); m.bind(s.flex, s.phase); m.root(pts[0], F[0].y)
  tube(m, F, { keepRoot: true, sides: 4, cap: 'point', radius: t => r * (1 - 0.5 * t), paint: t => pin().flex(sway, t, s.phase).skin(0.5, 0.5).ink(colour ?? pal.threadAt(t)).glow(pal.glow, lit * ctx.lit) })
  if (bead) for (let i = 0; i < beads; i++) { const k = mix(from, 1, beads > 1 ? i / (beads - 1) : 1), f = Math.min(k * N, N - 1e-4), j = Math.floor(f), u = f - j, p = [0, 1, 2].map(c => mix(pts[j][c], pts[j + 1][c], u)); bead(i, p, F[j].y, k, { sway, along: [k, k], phase: s.phase, anchor: pin }) }
  m.at()
}
/** Small turned beads and spines on a string or stem: share: () => sets the brush's pivot and sway. */
export const nub = (ctx, m, p, d, r, profile, { sides = 6, colour, light = 0, glow, sway = 0, along = 0, phase = 0.3, anchor, soft = 0.5, gloss = 0.6, bend, glass = false, section } = {}) => { m.at(); turned(m, p, d, r, PROFILES[profile] ?? profile, { sides, bend, glass, section, paint: v => { anchor?.(); m.flex(sway, along, phase).skin(soft, gloss, 0).ink(typeof colour === 'function' ? colour(v) : colour ?? ctx.pal.nubAt(v), 0.75 + 0.25 * v).glow(glow ?? ctx.pal.glow, (typeof light === 'function' ? light(v) : light) * ctx.lit) } }); m.at() }

/** Roots that grip the ground round a foot: n flares that dive. */
export function grip(ctx, m, r, n = 5, { long = 4, thick = 0.5, colour } = {}) {
  const rng = ctx.rng, a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rng.range(-0.3, 0.3), L = r * long * rng.range(0.7, 1.25), w = rng.range(-0.8, 0.8), k = 7, from = m.n
    const pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k, b = a + w * u * u; return [Math.cos(b) * (r * 0.4 + L * u), r * 0.75 * (1 - u) ** 2.2 - r * 0.12 * u, Math.sin(b) * (r * 0.4 + L * u)] })
    stalk(ctx, m, pts, { r0: r * thick, r1: r * 0.05, flex: [0, 0], sides: 7, cap: 'point', depth: 1, colour: colour ?? (t => ctx.pal.stemAt(0.05 + 0.15 * t)) }); m.markRoot(from, [0, 0, 0]) }
}
export { add, blend, clamp, frame, frames, mad, mix, mul, norm, PROFILES, rotate, smooth, sub, surface, TAU, tube, turned }
