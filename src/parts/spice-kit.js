// What the spices of src/families/spice.js are made of: colours that stay true to an Earth cousin, stems and bark with real relief,
// leaves whose veins are rows of the mesh (so colour follows the shape and never smears), thick sheets for bark, husks and petals,
// drops, bristles, seeds and ribbons of scent.
import { add, clamp, cross, curve, dot, frame, GOLDEN, len, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { blend, hex, lab2lin, lin2lab, ramp, tune } from '../core/color.js'
import { fbm, noise } from '../core/noise.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { ROLE } from '../motion.js'

export const UP = [0, 1, 0], { sin, cos, abs, PI, min, max, exp, round, floor } = Math
export const flat = (a, r = 1, y = 0) => [cos(a) * r, y, sin(a) * r]
export const bell = (v, a = 0.7, b = 0.7) => max(0, v) ** a * max(0, 1 - v) ** b
/** A frame at o that grows along y with its face (z) turned to `up` as far as it can. */
export const aim = (o, y, up = UP) => { y = norm(y); let x = cross(y, up); if (len(x) < 1e-4) x = cross(y, [0.3, 0.1, 1]); x = norm(x); return { o, x, y, z: cross(x, y) } }
/** Direction at angle a round axis y of a frame, leaning `open` radians off it. */
export const splay = (f, a, open) => add(mul(f.y, cos(open)), mul(add(mul(f.x, cos(a)), mul(f.z, sin(a))), sin(open)))

/**
 * Colours of the family's own that stay near its Earth cousin's: { name: [palette slot, '#dark', ..., '#light'] } -> { name: t => rgb }.
 * The dial `truth` says how near: at 1 the cousin's hues, at 0 the hue of the palette's slot, lightness and depth kept either way.
 */
export function tints(ctx, table) {
  const own = (ctx.genome.hue ?? 0) * 0.5, k = 1 - clamp(ctx.g.truth ?? 0.8), out = {}
  for (const name in table) {
    const [slot, ...stops] = table[name], T = lin2lab(ctx.pal[slot]), th = Math.atan2(T[2], T[1]), tc = Math.hypot(T[1], T[2])
    out[name] = ramp(stops.map(s => { const [L, a, b] = lin2lab(hex(s)), h = Math.atan2(b, a), c = Math.hypot(a, b); let d = th - h; d -= TAU * round(d / TAU); const H = h + d * k + own * PI / 180, C = mix(c, max(c, min(tc, c * 1.6)), k); return lab2lin([L, C * cos(H), C * sin(H)]) }))
  }
  return out
}
/** The parts drawn inside f belong to one organ. */
export function as(m, role, f) { const from = m.n; f(); m.markRole(from, role) }
export const fruit = (m, f) => as(m, ROLE.FRUIT, f), bloom = (m, f) => as(m, ROLE.FLOWER, f), foliage = (m, f) => as(m, ROLE.LEAF, f)

/** Points of a stem: starts at o along dir and steers by bend(t, dir). */
export function reach(o, dir, L, n, bend) { const p = [o]; let d = norm(dir); for (let i = 1; i <= n; i++) { if (bend) d = norm(bend(i / n, d)); p.push(mad(p[i - 1], d, L / n)) } return p }
/** The same from a few points it must pass. */
export const through = (pts, n) => curve(pts, n)

/**
 * A stem along pts, radius r0 to r1, flex [foot, tip]. relief(a, t, s) 0..1 raises its skin by `deep`; ink(t, h, a) and light(t, h, a) get
 * that same height, so colour and shape agree. Returns at(t) -> the spot { p, x, y, z, r, flex, phase } for what grows on it.
 */
export function stem(ctx, m, pts, { r0, r1 = r0 * 0.4, taper = 1, flex = [0, 0.6], bow = 1.4, phase = 0.3, sides = 10, relief, deep = 0.15, swell, ink, light, glow, cap = 'round', flare = 0, twist = 0, skin = [0.25, 0.45, 0], depth = 0, part = false, section, grain = 5 } = {}) {
  // Bark needs rows as close as its plates: more of them where the skin has relief.
  if (relief && ctx.detail > 0.4) { let far = 0; for (let i = 1; i < pts.length; i++) far += len(sub(pts[i], pts[i - 1])); const rows = min(110, round(far / r0 * grain * Math.sqrt(ctx.detail))); if (rows > pts.length) pts = curve(pts, rows) }
  const N = pts.length - 1, F = frames(pts), L = F.length_, rad = t => mix(r0, r1, t ** taper) * (1 + flare * exp(-t * L / (r0 * 2.2))) * (swell ? swell(t) : 1), bend = t => mix(flex[0], flex[1], clamp(t) ** bow), rise = relief ?? (() => 0.5)
  const S = ctx.sides(sides); m.at().skin(...skin)
  tube(m, F, { keepRoot: true, sides: S, cap, twist, radius: rad, section: (a, t) => (section ? section(a, t) : 1) * (1 + deep * (rise(a, t, t * L / r0) - 0.5) + (flare ? flare * 0.22 * exp(-t * L / (r0 * 1.6)) * cos(a * 5 + phase * 9) : 0)),
    paint: (t, a, p) => { const i = round(t * N), h = rise(a, t, t * L / r0), g = light?.(t, h, a) ?? 0; m.root(pts[i], F[i].y, part).bind(bend(t), phase).flex(0).ink(ink ? ink(t, h, a) : ctx.pal.stemAt(t), ctx.ground(p) * (relief ? 0.45 + 0.55 * h : 1)); m.glow(glow ?? ctx.pal.glow, g * ctx.lit) } })
  m.recordLimb({ nodes: pts.map((p, i) => ({ p, r: rad(i / N), t: i / N, flex: bend(i / N), phase })), depth })
  const q = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]
  return { F, pts, L, at(t) { const f = clamp(t) * N, i = min(N - 1, floor(f)), k = f - i, A = F[i], B = F[i + 1]; return { p: q(A.o, B.o, k), x: norm(q(A.x, B.x, k)), y: norm(q(A.y, B.y, k)), z: norm(q(A.z, B.z, k)), r: rad(t), flex: bend(t), phase, t } } }
}
export const out = (s, a) => add(mul(s.x, cos(a)), mul(s.z, sin(a)))
/** Sit the next part on spot s of a stem. */
export const on = (m, s) => m.at().bind(s.flex, s.phase).flex(0).glow()
/** Furrowed bark: long broken plates that wind a little. A relief for stem(). */
export const furrows = (o, n = 7, wind = 0.1, broken = 0.6) => (a, t, s) => { const w = noise(s * 0.3 + o, cos(a) * 1.1, sin(a) * 1.1), q = (a + s * wind * 0.5 + w * 0.7) * n / 2 + o, g = min(1, abs(sin(q)) * 1.6), k = Math.floor(q / PI), at = s * 0.42 + k * 0.618 + 0.3 * w, step = at - Math.floor(at); return clamp(g ** 0.8 * (1 - broken * 0.55 * smooth(0.12, 0, step)) * mix(1, 0.7, step * broken) + 0.12 * noise(cos(a) * 6 + o, s * 0.35, sin(a) * 6)) }
/** Rings of old leaf scars or joints. */
export const rings = (n, sharp = 6) => (a, t) => 1 - abs(cos(t * n * PI)) ** sharp

/** Half-widths of leaves along the midrib, as a share of their length. */
export const W = {
  lance: v => 0.2 * bell(v, 0.6, 0.85) * 1.9, lens: v => 0.52 * bell(v, 0.7, 0.8) * 1.3, oval: v => 0.62 * bell(v, 0.5, 0.6), strap: v => 0.07 * bell(v, 0.25, 0.6) * 1.4,
  heart: v => 0.56 * sin(PI * clamp(v * 0.95 + 0.05) ** 0.5) ** 0.75, spoon: v => 0.05 + 0.36 * smooth(0.25, 0.7, v) * (1 - smooth(0.85, 1.02, v) ** 1.5), awn: v => 0.16 * (1 - v) ** 0.8 + 0.004,
}
/**
 * A leaf along +y of f with its face to +z, L long. Its side veins are rows of the mesh that lean to the tip, its midrib a column, so
 * veins stay sharp and the flesh between them can swell (puff). w(v): half width. ink(t): dark to light. long: veins run lengthwise.
 */
export function leaf(ctx, m, f, L, { w = W.lens, veins = 7, slant = 0.22, fold = 0.18, cup = 0, curl = 0.6, start = 0, puff = 0.012, teeth = 0, ruffle = 0, waves = 3, ink, vein, edge, tone = [0.12, 0.7], lit = 0.3, rim = 0, glow, sway = 0.12, phase = 0.3, along = [0, 1], soft = 0.65, gloss = 0.5, pearl = 0, nu = 6, rows = 2, long = false, pebble = 0, pin, twist = 0 } = {}) {
  const { pal } = ctx, low = ctx.detail < 0.4, half = max(1, round(nu / 2 * (low ? 0.5 : 1))), cu = half * 2, per = low ? 1 : rows, nv = long ? ctx.k(veins + 3, 4) : max(3, round((low ? 0.55 : 1) * veins) * per), G = glow ?? pal.glow, dye = ink ?? pal.leafAt, vc = vein ?? dye(0.95), ec = edge ?? dye(0.85)
  m.at(f, L); pin?.()
  const X = i => { const s = i / half - 1; return Math.sign(s) * abs(s) ** (long ? 1 : 1.3) }, ribAt = (i, j) => long ? (i % 2 === half % 2 ? 1 : 0) : i === half ? 1 : j % per === 0 && j > 0 && j < nv ? (low ? 0.4 : 1) : 0
  surface(m, cu, nv, (u, v) => {
    const i = round(u * cu), j = round(v * nv), x = X(i), ax = abs(x), r = ribAt(i, j), wide = max(0.002, w(v) * (1 + teeth * (ax > 0.99 ? (j % per === 0 ? 1 : -1) : 0))), y = v + (long ? 0 : slant * ax * sin(PI * v) * (1 - v * 0.4))
    const a = start + curl * y, s = abs(curl) < 1e-3 ? y : (sin(a) - sin(start)) / curl, d = abs(curl) < 1e-3 ? 0 : (cos(start) - cos(a)) / curl
    const h = ax * wide * fold + ax * ax * wide * cup + (1 - r) * puff * sin(PI * min(1, ax * 0.9 + 0.12)) * smooth(0, 0.12, v) + ruffle * ax * ax * sin(v * waves * TAU + (x > 0 ? 1.3 : 0)) * 0.12 * smooth(0, 0.25, v) + (pebble ? pebble * noise(x * wide * 38, y * 38, L * 3) : 0) + twist * x * wide * v
    return [x * wide, s + sin(a) * h, -d + cos(a) * h]
  }, { thin: true, paint: (u, v) => {
    const i = round(u * cu), j = round(v * nv), ax = abs(X(i)), r = ribAt(i, j), e = ax > 0.99, t = clamp(mix(tone[0], tone[1], v * 0.55 + ax * 0.45) - 0.12 * r * (1 - v)), c = dye(t), k = r * (1 - ax * 0.55) * (i === half ? 0.9 : 0.55)
    m.flex(sway, mix(along[0], along[1], v), phase).skin(soft, gloss, pearl).ink(e ? blend(c, ec, 0.75) : r ? blend(c, vc, k) : c, mix(0.5, 1, smooth(0, 0.35, v + ax * 0.2)) * (r && !e ? 0.92 : 1)).glow(G, clamp((r && !e ? k * lit * (1 - v * 0.5) : 0) + (e ? rim : 0)) * ctx.lit)
  } })
  m.at()
}
/** Point, normal and direction of that leaf's midrib at v. */
export function onLeaf(f, L, v, { curl = 0.6, start = 0 } = {}) { const a = start + curl * v, s = abs(curl) < 1e-3 ? v : (sin(a) - sin(start)) / curl, d = abs(curl) < 1e-3 ? 0 : (cos(start) - cos(a)) / curl; return { p: add(f.o, add(mul(f.y, s * L), mul(f.z, -d * L))), n: norm(add(mul(f.y, sin(a)), mul(f.z, cos(a)))), t: norm(add(mul(f.y, cos(a)), mul(f.z, -sin(a)))) } }
/** A feather of leaflets along the points of a rib: pairs, and one at the end. */
export function pinnate(ctx, m, s, pts, L, { pairs = 7, r = 0.02, open = 1.1, shape = u => sin(PI * (0.2 + 0.75 * u)), droop = 0, sway = 0.12, rib, end = true, ...o } = {}) {
  const N = pts.length - 1, F = frames(pts), n = max(3, round(pairs * (ctx.detail < 0.4 ? 0.6 : 1))), dye = o.ink ?? ctx.pal.leafAt, tall = F.length_, pin = () => m.anchor(pts[0], F[0].y)
  on(m, s); tube(m, F, { sides: 4, cap: 'point', radius: t => tall * r * (1 - 0.7 * t), paint: t => { pin(); m.flex(sway * tall, t, s.phase).skin(0.4, 0.5).ink(rib ?? dye(0.25 + 0.3 * t)).glow() } })
  const q = u => { const f = clamp(u) * N, i = min(N - 1, floor(f)), k = f - i, A = F[i], B = F[i + 1]; return { p: add(mul(A.o, 1 - k), mul(B.o, k)), y: norm(add(mul(A.y, 1 - k), mul(B.y, k))) } }
  for (let i = 0; i < n; i++) for (const side of [-1, 1]) {
    const u = 0.14 + 0.82 * (i + 0.5) / n, k = q(u), f = aim(k.p, k.y), d = norm(add(add(mul(k.y, cos(open)), mul(f.x, side * sin(open))), [0, -droop, 0]))
    on(m, s); leaf(ctx, m, aim(k.p, d, f.z), L * shape(u), { nu: 2, veins: 4, rows: 1, curl: 0.4, sway: sway * tall / (L * shape(u)), along: [u, u], phase: s.phase, ...o, pin })
  }
  if (end) { const k = q(0.98); on(m, s); leaf(ctx, m, aim(k.p, k.y), L * shape(1) * 1.25, { nu: 2, veins: 4, rows: 1, curl: 0.4, sway: sway * tall / L, along: [1, 1], phase: s.phase, ...o, pin }) }
  m.at()
}

/**
 * A sheet with thickness: bark, husk, fleshy petal. pos(u, v) its middle face; the front looks along dv x du. paint(u, v, side): side 1 front,
 * -1 back, 0 the cut edge between. loop: u closes. taper: how thin the rim gets.
 */
export function sheet(m, nu, nv, pos, thick, { paint, loop = false, taper = 0.5 } = {}) {
  const C = loop ? nu : nu + 1, P = [], N = [], at = (i, j) => P[j * C + (loop ? (i % C + C) % C : clamp(i, 0, C - 1))]
  for (let j = 0; j <= nv; j++) for (let i = 0; i < C; i++) P.push(pos(i / nu, j / nv))
  for (let j = 0; j <= nv; j++) for (let i = 0; i < C; i++) { const n = cross(sub(at(i, min(nv, j + 1)), at(i, max(0, j - 1))), sub(at(i + 1, j), at(i - 1, j))); N.push(len(n) > 1e-14 ? norm(n) : null) }
  for (let k = 0; k < N.length; k++) N[k] ??= N[k + C] ?? N[k - C] ?? N[k + 1] ?? N[k - 1] ?? [0, 1, 0]
  const T = (i, j) => (typeof thick === 'function' ? thick(i / nu, j / nv) : thick) * 0.5 * ((!loop && (i === 0 || i === nu)) || j === 0 || j === nv ? taper : 1)
  m.thin(false); const pt = (i, j, s) => mad(at(i, j), N[j * C + (loop ? i % C : i)], s * T(loop ? i % C : i, j)), base = [1, -1].map(s => { const b = m.n; for (let j = 0; j <= nv; j++) for (let i = 0; i < C; i++) { const p = pt(i, j, s), n = mul(N[j * C + i], s); paint?.(i / nu, j / nv, s, p); m.v(...p, ...n) } return b })
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [f, b] = base.map(o => [o + j * C + i, o + j * C + (i + 1) % C, o + (j + 1) * C + (i + 1) % C, o + (j + 1) * C + i]); m.quad(f[0], f[3], f[2], f[1]); m.quad(b[0], b[1], b[2], b[3]) }
  const rim = (cells, turned, outward) => { const b = m.n; for (const [i, j] of cells) for (const s of [1, -1]) { const p = pt(i, j, s); paint?.((loop ? i % C : i) / nu, j / nv, 0, p); m.v(...p, ...outward(i, j)) } for (let k = 0; k < cells.length - 1; k++) { const a = b + k * 2; turned ? m.quad(a, a + 2, a + 3, a + 1) : m.quad(a, a + 1, a + 3, a + 2) } }
  const away = (i, j, di, dj) => { const n = N[j * C + (loop ? i % C : i)], a = sub(at(i, j), at(i - di, clamp(j - dj, 0, nv))), v = sub(a, mul(n, dot(a, n))); return len(v) > 1e-12 ? norm(v) : n }
  const col = i => Array.from({ length: nv + 1 }, (_, j) => [i, j]), row = j => Array.from({ length: nu + 1 }, (_, i) => [i, j])
  if (!loop) { rim(col(0), false, (i, j) => away(0, j, -1, 0)); rim(col(nu), true, (i, j) => away(nu, j, 1, 0)) }
  rim(row(0), true, (i) => away(i, 0, 0, -1)); rim(row(nv), false, (i) => away(i, nv, 0, 1))
}

/** A turned body with a skin of its own along +y of f, R wide and tall. profile: [[r, y], ...]; relief(a, v) scales the radius; paint(v, a, h). */
export function lathe(ctx, m, f, R, profile, { sides = 14, rows, relief, paint, glass = false, thin = false, bend, pin } = {}) {
  const P = rows ? curve(profile, rows) : profile, nv = P.length - 1; m.at(f, R); pin?.()
  surface(m, ctx.sides(sides), nv, (u, v) => { const [r, y] = P[round(v * nv)], a = u * TAU, k = max(0, r) * (relief ? relief(a, v) : 1), o = bend ? bend(v) : [0, 0]; return [cos(a) * k + o[0], y, sin(a) * k + o[1]] }, { loop: true, glass, thin, paint: (u, v) => paint?.(v, u * TAU, relief ? relief(u * TAU, v) : 1) })
  m.at()
}
/** Small turned things by the hundred: seeds, beads, bristles, buds. sway and along share the swing of what they sit on. */
export const nub = (ctx, m, p, d, r, shape, { sides = 5, ink, light = 0, glow, sway = 0, along = 0, phase = 0.3, soft = 0.5, gloss = 0.6, pearl = 0, section, bend, glass = false, pin } = {}) => { m.at(); turned(m, p, d, r, PROFILES[shape] ?? shape, { sides, section, bend, glass, paint: v => { pin?.(); m.flex(sway, along, phase).skin(soft, gloss, pearl).ink(typeof ink === 'function' ? ink(v) : ink ?? ctx.pal.nubAt(v), 0.7 + 0.3 * v).glow(glow ?? ctx.pal.glow, (typeof light === 'function' ? light(v) : light) * ctx.lit) } }); m.at() }
/** A bristle: three sides, a lit point. */
export const BRISTLE = [[0.05, 0], [0.028, 0.6], [0, 1]]
/** A cord through points, a part or (stem: true) not. ink, light: values or functions of t. */
export function cord(ctx, m, pts, r, { ink, light = 0, glow, sides = 5, flat: f = 1, sway = 0, along = [0, 1], phase = 0.3, soft = 0.4, gloss = 0.5, cap = 'point', pin, section, twist = 0, glass = false } = {}) {
  const F = frames(pts); m.at(); m.root(pts[0], F[0].y)
  tube(m, F, { keepRoot: true, sides: sides > 4 ? ctx.sides(sides) : sides, cap, flat: f, section, twist, glass, radius: typeof r === 'function' ? r : t => r * (1 - 0.55 * t), paint: (t, a) => { pin?.(); m.flex(sway, mix(along[0], along[1], t), phase).skin(soft, gloss).ink(typeof ink === 'function' ? ink(t, a) : ink ?? ctx.pal.threadAt(t)).glow(glow ?? ctx.pal.glow, (typeof light === 'function' ? light(t, a) : light) * ctx.lit) } })
  m.at()
}
export const TEAR = [[0.06, 0], [0.12, 0.35], [0.3, 0.8], [0.62, 1.3], [0.92, 1.85], [1, 2.35], [0.86, 2.85], [0.5, 3.2], [0, 3.32]]
/** A drop of resin or sap hanging from p along d, r its radius: clear skin, lit heart. */
export function drop(ctx, m, p, d, r, { skin, heart, glow, light = 0.7, sway = 0, phase = 0.3, along = 0, pin, sides = 9, long = 1, clear = 0.55 } = {}) {
  const P = TEAR.map(([a, b]) => [a, b * long]); pin ??= () => m.anchor(p, d)
  nub(ctx, m, mad(p, d, r * long * 0.7), d, r * 0.62, P, { sides: ctx.sides(sides - 2), ink: heart, light, glow, sway, along, phase, soft: 0.9, gloss: 0.8, pin })
  nub(ctx, m, p, d, r, P, { sides: ctx.sides(sides), ink: skin, light: 0.12, glow, sway, along, phase, soft: clear, gloss: 1, pearl: 0.15, glass: true, pin })
}

/** Scent made visible: a ribbon that rises from p, thins and curls, with motes caught in its folds. Part of whatever it rises from. */
export function wisp(ctx, m, p, h, { tint, wide = 0.07, turns = 1.4, lean = [0, 0, 0], motes = 5, light = 0.3, phase = 0.3, swing = 0.12, seed = 0, pin } = {}) {
  if (!(ctx.g.scent > 0.05)) return
  const H = h * mix(0.5, 1.15, ctx.g.scent), n = ctx.k(16, 7), P = [], A = seed * 2.4 + 1, c = tint ?? ctx.pal.glow2; pin ??= () => m.anchor(p, UP)
  for (let i = 0; i <= n; i++) { const t = i / n, a = A + t * turns * TAU, r = H * 0.13 * t ** 1.2; P.push(add(p, [cos(a) * r + lean[0] * t * t * H, H * t, sin(a) * r + lean[2] * t * t * H])) }
  m.at(); surface(m, 2, n, (u, v) => { const i = round(v * n), a = A + 0.8 + v * turns * 3.6, w = H * wide * sin(PI * clamp(v * 0.9 + 0.1) ** 0.6) * (u - 0.5) * 2; return add(P[i], [cos(a) * w, w * 0.25, sin(a) * w]) }, { glass: true, paint: (u, v) => { pin(); m.flex(H * swing, v, phase).skin(0.97, 0.1, 0).ink(c, 1).glow(c, light * (1 - v) ** 0.7 * (u === 0.5 ? 1 : 0.25) * ctx.lit) } })
  const k = ctx.count(motes); for (let i = 0; i < k; i++) { const t = 0.15 + 0.8 * (i + 0.5) / k, q = P[round(t * n)]; nub(ctx, m, q, UP, H * 0.011 * (1.2 - t * 0.6), PROFILES.crystal.map(([a, b]) => [a, b * 0.6]), { sides: 4, ink: c, light: 0.9, glow: c, sway: H * swing, along: round(t * n) / n, phase, pin }) }
  m.at()
}
/** Roots that grip the ground round a foot of radius r. */
export function grip(ctx, m, r, n, { long = 4, thick = 0.5, ink, relief, light, glow } = {}) {
  const { rng } = ctx, a0 = rng.range(0, TAU)
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + rng.range(-0.3, 0.3), L = r * long * rng.range(0.65, 1.25), w = rng.range(-0.9, 0.9), k = 9, from = m.n, wig = rng.range(0, 6)
    const pts = Array.from({ length: k + 1 }, (_, j) => { const u = j / k, b = a + w * u * u + 0.12 * sin(u * 7 + wig), q = r * 0.35 + L * u; return [cos(b) * q, r * 0.85 * (1 - u) ** 2 + r * 0.1 * sin(u * 8 + wig) * (1 - u) - r * 0.14 * u, sin(b) * q] })
    stem(ctx, m, pts, { r0: r * thick, r1: r * 0.04, flex: [0, 0], sides: 8, cap: 'point', depth: 1, ink: ink ?? (t => ctx.pal.stemAt(0.05 + 0.15 * t)), relief: relief ?? ((a, t) => 0.45 + 0.55 * abs(cos(a * 2.5 + t * 3 + i)) ** 0.7), deep: 0.22, skin: [0.15, 0.25], light, glow }); m.markRoot(from, [0, 0, 0]) }
}
export { add, blend, clamp, cross, curve, dot, fbm, frame, frames, GOLDEN, len, mad, mix, mul, noise, norm, PROFILES, ramp, ROLE, rotate, smooth, sub, surface, TAU, tube, tune, turned }
