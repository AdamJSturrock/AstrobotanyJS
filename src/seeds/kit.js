// What every seed's body is made with: relief carved into a shell, the parent's likeness, the collar that shows how rare it is.
// Bodies are drawn in seed units (the kernel is about 1 across its radius, +y up, the front is +z) and sized once they are done.
import { add, clamp, cross, dot, frame, len, mad, mix, mul, norm, rotate, smooth, sub, TAU } from '../core/math.js'
import { hex, tune } from '../core/color.js'
import { cells, fbm, noise } from '../core/noise.js'
import { surface, tube, turned } from '../core/shapes.js'

export { add, clamp, cells, cross, dot, fbm, frame, hex, len, mad, mix, mul, noise, norm, rotate, smooth, sub, surface, TAU, tube, tune, turned }
export const lerp3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const fract = x => x - Math.floor(x), round = (d, w) => Math.sqrt(Math.max(0, 1 - (d / w) ** 2))

/** Relief for a shell. Each draws its own numbers, then answers (a, v, p) -> [height, groove 0..1, tone -1..1]. */
export const RELIEF = {
  smooth: () => () => [0, 0, 0],
  ribs: r => { const n = r.int(7, 15), k = r.range(0.05, 0.1); return (a, v) => { const c = Math.abs(Math.cos(a * n / 2)), e = Math.sin(Math.PI * clamp(v * 1.04 - 0.02)) ** 0.5; return [k * (Math.sqrt(c) - 0.6) * e, smooth(0.3, 0.05, c) * e, c - 0.6] } },
  flutes: r => { const n = r.int(5, 9), tw = r.range(1.5, 4.5) * r.sign(), k = r.range(0.07, 0.13); return (a, v) => { const c = 0.5 + 0.5 * Math.cos(a * n + v * tw * TAU / 2), e = Math.sin(Math.PI * clamp(v)) ** 0.6; return [k * (c ** 0.7 - 0.5) * e, smooth(0.16, 0.0, c) * e, c - 0.5] } },
  scales: r => { const rows = r.int(6, 10), cols = r.int(8, 13), k = r.range(0.07, 0.12); return (a, v) => { const y = v * rows, j = Math.floor(y), w = y - j, u = fract(a / TAU * cols + (j % 2) * 0.5) - 0.5, arc = 0.5 - 1.1 * u * u, over = w < arc + 0.35, t = over ? w / (arc + 0.35) : (w - arc - 0.35) / Math.max(0.05, 0.65 - arc); return [k * (over ? 1 - t * 0.85 : 0.9 - t * 0.2) - k * 0.5 + (Math.abs(u) < 0.05 ? 0.012 : 0), smooth(0.2, 0.03, Math.abs(w - arc - 0.35)) , over ? 0.35 - t * 0.6 : 0.3] } },
  plates: r => { const f = r.range(1.9, 3.1), o = r.range(0, 50), k = r.range(0.05, 0.09); return (a, v, p) => { const [x, y, id] = cells(p[0] * f + o, p[1] * f, p[2] * f), e = y - x; return [k * smooth(0, 0.22, e) - k * 0.5, smooth(0.13, 0.02, e), id * 1.2 - 0.6] } },
  pits: r => { const rows = r.int(9, 13), k = r.range(0.06, 0.1); return (a, v) => { const y = v * rows, j = Math.floor(y), w = y - j - 0.5, m = Math.max(4, Math.round(rows * 1.9 * Math.sin(Math.PI * (j + 0.5) / rows))), u = (fract(a / TAU * m + (j % 2) * 0.5) - 0.5), d = Math.hypot(u, w) * 2; return [-k * round(Math.min(d, 0.78), 0.8), smooth(0.7, 0.2, d) * 0.8, smooth(0.6, 0.95, d) - 0.5] } },
  weave: r => { const n = r.int(9, 13), m = r.int(8, 11), k = 0.07; return (a, v) => { const x = a / TAU * n * 2, y = v * m, i = Math.floor(x), j = Math.floor(y), q = (i + j) % 2, s = Math.sin(Math.PI * fract(x)), t = Math.sin(Math.PI * fract(y)); return [k * (q ? s * 0.6 + t ** 0.4 * 0.4 : t * 0.6 + s ** 0.4 * 0.4) - k * 0.6, smooth(0.35, 0.05, Math.min(s, t)) * 0.8, q ? 0.4 : -0.25] } },
  brain: r => { const f = r.range(2, 3), o = r.range(0, 50), k = r.range(0.08, 0.13); return (a, v, p) => { const w = noise(p[0] * 1.3 + o, p[1] * 1.3, p[2] * 1.3) * 1.2, n = Math.abs(noise(p[0] * f + w + o, p[1] * f * 0.8 + w, p[2] * f - w)); return [k * smooth(0, 0.3, n) - k * 0.6, smooth(0.09, 0.015, n), smooth(0, 0.4, n) - 0.5] } },
  rings: r => { const n = r.int(6, 11), k = r.range(0.04, 0.07), o = r.range(0, 9); return (a, v) => { const c = Math.abs(Math.sin(Math.PI * (v * n + Math.sin(a * 3 + o) * 0.12))); return [k * (Math.sqrt(c) - 0.6), smooth(0.28, 0.04, c), c - 0.6] } },
}

/** How a shell takes the light: [soft, gloss, pearl]. */
export const FINISH = { lacquer: [0.18, 0.95, 0.12], horn: [0.5, 0.7, 0.05], metal: [0.05, 0.86, 0.45], stone: [0.05, 0.3, 0], velvet: [0.7, 0.12, 0], nacre: [0.35, 0.92, 0.9], jade: [0.75, 0.8, 0.08], porcelain: [0.4, 0.96, 0.02] }

/**
 * A closed shell. shape(v) -> [radius, y] from foot to tip, squash(a) -> [kx, kz] optional, relief from RELIEF, tint(v, tone, p) -> ink,
 * veins 0..1 light in the grooves, seal: { v, w, h } where the parent's likeness is raised on the front.
 */
export function shell(s, o) {
  const base = draw(s, o); if (o.seal && s.likeness) medal(s, o); return base
}
function draw(s, { shape, relief = RELIEF.smooth(), tint, finish = s.finish, veins = 0.5, seal = null, nu = 120, nv = 84, flat = 1, bow = null, ao = 0.55, glass = false, at = null, mark = true, light = null }) {
  const { m, ctx, pal } = s, U = s.k(nu, 7), V = s.k(nv, 5), lamp = light ?? pal.glow, close = 0
  // Columns crowd towards the front when a likeness is carved there.
  const angle = u => Math.PI / 2 + (u - 0.5) * TAU - close * Math.sin((u - 0.5) * TAU), memo = new Map()
  const carved = (a, v) => {
    const key = Math.round(a * 1e4) * 4096 + Math.round(v * 1e3); let q = memo.get(key); if (q) return q
    const [r, y] = shape(v), k = Math.sin(Math.PI * clamp(v)), p = [Math.cos(a) * r, y, Math.sin(a) * r * flat], l = len(p) || 1; let [h, g, t] = relief(a, v, p)
    if (seal && s.likeness) { // room for the medal
      let d = a - Math.PI / 2; d -= Math.round(d / TAU) * TAU; const e = Math.hypot(d * r / seal.w, (y - seal.y) / seal.h), room = smooth(1.2, 1.02, e); h = mix(h, -0.03, room) - 0.06 * smooth(0.98, 0.9, e); g *= 1 - room; t = mix(t, -0.2, room)
    }
    h *= smooth(0, 0.06, k) * (0.35 + 0.65 * Math.min(1, r)); const n = mul(p, 1 / l); q = { p: mad(p, n, h), g, t }; if (bow) q.p = bow(q.p, v, a); if (at) q.p = add(q.p, at); memo.set(key, q); return q
  }
  return surface(m, U, V, (u, v) => carved(angle(u), v).p, { loop: true, glass, paint: (u, v, p) => {
    const q = carved(angle(u), v), dirt = mix(ao, 1, smooth(0, 0.35, v)) * (1 - q.g * 0.6); let c = tint(v, q.t, p); if (mark) c = ctx.mark(c, s.metres(p), v)
    m.ink(lerp3(c, mul(c, 0.28), q.g * 0.8), dirt).skin(finish[0], finish[1], finish[2]).flex(0, v, s.phase).glow(lamp, q.g * veins * s.lit)
  } })
}

/** The parent's likeness, struck in relief on an oval that follows the shell, inside a beaded rim. */
function medal(s, { shape, seal, flat = 1, tint, finish = s.finish }) {
  const { m, pal } = s, T = Array.from({ length: 161 }, (_, i) => shape(i / 160)), up = T[160][1] > T[0][1] ? 1 : -1
  const radius = y => { let lo = 0, hi = 160; while (hi - lo > 1) { const k = (lo + hi) >> 1; (T[k][1] - y) * up < 0 ? lo = k : hi = k } const f = clamp((y - T[lo][1]) / (T[hi][1] - T[lo][1] || 1)); return [mix(T[lo][0], T[hi][0], f), (lo + f) / 160] }
  const at = (u, v) => { const e = v * 1.08, x = Math.sin(u * TAU) * e, z = Math.cos(u * TAU) * e, y = seal.y + z * seal.h, [r, k] = radius(y), a = Math.PI / 2 - x * seal.w / Math.max(0.2, r), p = [Math.cos(a) * r, y, Math.sin(a) * r * flat], face = e < 0.95 ? s.likeness(x * 0.98, z * 0.98) * smooth(0.95, 0.84, e) : 0, rim = smooth(0.055, 0.0, Math.abs(e - 0.985)), n = norm([Math.cos(a), clamp((T[Math.max(0, Math.floor(k * 160) - 2)][0] - T[Math.min(160, Math.floor(k * 160) + 2)][0]) * 3, -0.8, 0.8) * up, Math.sin(a)]); return { p: mad(p, n, 0.012 + face * 0.11 + rim * (0.05 + 0.012 * Math.cos(u * TAU * 40)) - 0.09 * smooth(1.0, 1.08, e)), face, rim, k } }
  surface(m, s.k(130), s.k(34), (u, v) => at(u, v).p, { loop: true, flip: true, paint: (u, v, p) => { const q = at(u, v), b = smooth(0.1, 0.6, q.face), c = lerp3(mul(tint(q.k, -0.3, p), 0.55), pal.stem, 0.15); m.ink(lerp3(lerp3(c, lerp3(lerp3(pal.disc, pal.rim, 0.5), pal.tip, smooth(0.6, 1, q.face)), b), lerp3(pal.rim, pal.disc, 0.3), q.rim), 0.75 + 0.25 * b).skin(finish[0], Math.max(0.6, finish[1]), finish[2]).glow(pal.glow, Math.max(q.rim * 0.35, (1 - b) * smooth(0.0, 0.25, q.face) * 0.8, (1 - b) * 0.07) * s.lit).flex(0, q.k, s.phase) } })
}

/** Shell colours: dark foot, saturated middle, pale raised edges. */
export const shades = (s, { dark = 0.3, lift = 0.35, from = s.pal.base, mid = s.pal.stem, to = s.pal.disc, edge = s.pal.rim } = {}) => {
  const lo = lerp3(mul(from, 0.6), from, 1 - dark), hi = to
  return (v, tone) => { const c = v < 0.5 ? lerp3(lo, mid, smooth(0, 0.5, v)) : lerp3(mid, hi, smooth(0.5, 1, v)); return tone > 0 ? lerp3(c, edge, tone * lift) : mul(c, 1 + tone * 0.7) }
}

export const TIER_LIGHT = /* @__PURE__ */ ['#8d8470', '#62ff9d', '#4aa8ff', '#b46bff', '#ffc02e', '#ff4d6d'].map(hex)
const METAL = /* @__PURE__ */ [['#4a3d2c', 0.15, 0.35, 0], ['#9a5a33', 0.05, 0.75, 0.15], ['#b9c4cc', 0.05, 0.9, 0.35], ['#4b3a63', 0.05, 0.95, 0.8], ['#e2a52b', 0.05, 0.95, 0.3], ['#fff1df', 0.1, 1, 1]].map(([c, ...f]) => [hex(c), ...f])
/** The metal of its rank: bark, copper, silver, violet steel, gold, opal. */
export const metal = (s, tier = s.tier) => { const [c, a, b, d] = METAL[tier]; s.m.ink(c, 0.9).skin(a, b, d).glow(); return s.m }

/**
 * The collar every seed wears where it hung from its plant, and the same on all of them: its metal and the number of lit stones on it
 * (none on a common seed, five on a mythic one), twice round so one row always faces you.
 */
export function collar(s, { o = [0, 1, 0], y = [0, 1, 0], r = 0.3, thick = r * 0.2, stones = 0.1 }) {
  const { m, ctx } = s, f = frame(o, y, [0, 0, 1]), at = (a, q, h) => add(add(o, mul(f.y, h)), add(mul(f.x, Math.sin(a) * q), mul(f.z, Math.cos(a) * q))), n = s.k(r > 0.6 ? 72 : 30, 5), k = s.sides(8)
  metal(s); const rope = s.tier >= 2 ? 0.16 : 0.05
  surface(m, n, k, (u, v) => { const a = u * TAU, b = -v * TAU, t = thick * (1 + rope * Math.cos(a * 12 + b * 2)); return at(a, r + Math.cos(b) * t, Math.sin(b) * t) }, { loop: true })
  if (s.lite) { if (s.tier) { m.ink(TIER_LIGHT[s.tier]).skin(0.5, 1, 0.2).glow(TIER_LIGHT[s.tier], 1); for (const q of [0, Math.PI]) { const p = at(q, r + thick * 0.7, 0); turned(m, p, sub(p, o), stones * 1.3, [[0.9, 0], [0, 1]], { sides: 3 }) } } return }
  const gap = Math.min(0.62, (stones * 2.7) / (r + thick))
  for (const back of [0, Math.PI]) for (let i = 0; i < s.tier; i++) {
    const a = back + (i - (s.tier - 1) / 2) * gap, p = at(a, r + thick * 0.55, 0), out = norm(sub(p, o)); metal(s); turned(m, p, out, stones, [[1.15, 0], [1.2, 0.3], [0.95, 0.5]], { sides: 8 })
    m.ink(lerp3(TIER_LIGHT[s.tier], [1, 1, 1], 0.25)).skin(0.7, 1, 0.3).glow(TIER_LIGHT[s.tier], 1); gem(m, mad(p, out, stones * 0.35), out, stones * 0.86)
  }
}
/** A cut stone: flat faces, so each catches the light by itself. */
export function gem(m, p, dir, size, sides = 6, tall = 0.7) {
  const f = frame(p, dir), at = (a, r, h) => add(add(p, mul(f.y, h * size)), add(mul(f.x, Math.cos(a) * r * size), mul(f.z, Math.sin(a) * r * size))), mid = mad(p, f.y, size * tall * 0.4), top = []
  for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU; face(m, [at(a, 1, 0), at(a, 0.58, tall), at(b, 0.58, tall), at(b, 1, 0)], mid); top.push(at(a, 0.58, tall)) }
  face(m, top, mid)
}
/** One flat face with its own corners, facing away from `inside`. */
export function face(m, P, inside = null) {
  let n = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), c = P.reduce(add).map(x => x / P.length); if (inside && dot(n, sub(c, inside)) < 0) { P = [...P].reverse(); n = mul(n, -1) }
  const b = m.n; for (const p of P) m.v(...p, ...n); for (let i = 1; i < P.length - 1; i++) m.tri(b, b + i, b + i + 1)
}
/** A crystal: a six-sided prism with a slanted point, flat faces. */
export function crystal(m, p, dir, r, h, { sides = 6, paint = null, slant = 0.2 } = {}) {
  const f = frame(p, dir), at = (a, k, y) => add(add(p, mul(f.y, y)), add(mul(f.x, Math.cos(a) * k), mul(f.z, Math.sin(a) * k))), mid = mad(p, f.y, h * 0.4), tip = add(mad(p, f.y, h), mul(f.x, r * slant))
  for (let i = 0; i < sides; i++) { const a = i / sides * TAU, b = (i + 1) / sides * TAU, w = m.n; face(m, [at(a, r * 0.85, 0), at(a, r, h * 0.68), at(b, r, h * 0.68), at(b, r * 0.85, 0)], mid); face(m, [at(a, r, h * 0.68), tip, at(b, r, h * 0.68)], mid); paint?.(w) }
}

/** Motes and hoops of light round the rarest seeds: they hang in the air about it. */
export function halo(s, R, y = 0) {
  s.core = s.m.n; if (s.tier < 4 || s.lite) return; const { m, ctx } = s, r = ctx.fork('halo').rng, c = TIER_LIGHT[s.tier], n = s.tier === 5 ? 14 : 8, tilt = norm([r.range(-0.4, 0.4), 1, r.range(-0.35, 0.35)]), f = frame([0, y, 0], tilt), from = m.n
  for (let i = 0; i < n; i++) { const a = (i + r.range(-0.25, 0.25)) / n * TAU, q = R * r.range(0.96, 1.06), p = add(f.o, add(mul(f.x, Math.cos(a) * q), mul(f.z, Math.sin(a) * q))); m.ink(c).skin(0.6, 1, 0.4).glow(c, 1); const z = R * r.range(0.018, 0.045), d = norm(add(f.y, mul(r.dir(), 0.4))); gem(m, p, d, z, 4, 1.7); gem(m, p, mul(d, -1), z, 4, 1.7) }
  if (s.tier === 5) for (const k of [1, 1.09]) { m.ink(c).skin(0.6, 1, 0.6).glow(lerp3(c, s.pal.glow, k > 1 ? 0.7 : 0.1), 0.8); const N = s.k(72); surface(m, N, 4, (u, v) => { const a = u * TAU, b = v * TAU, t = R * 0.007, q = R * k + Math.cos(b) * t; return add(f.o, add(mul(f.y, Math.sin(b) * t), add(mul(f.x, Math.cos(a) * q), mul(f.z, Math.sin(a) * q)))) }, { loop: true }) }
  s.move(from, { kind: 'turn', o: f.o, y: f.y, rate: 0.25 })
}

/** The parent itself, tiny: the real plant's own mesh, standing at p and `tall` high. curl bends it over on itself, as an embryo lies. */
export function miniature(s, p, tall, { glow = 0.35, wide = tall * 0.8, curl = 0 } = {}) {
  const d = s.mini, { m } = s; if (!d || s.lite) return 0
  const w = Math.max(d.max[0] - d.min[0], d.max[2] - d.min[2]) || 1, h = d.max[1] - d.min[1] || 1, k = Math.min(tall / h, wide / w), cx = (d.max[0] + d.min[0]) / 2, cz = (d.max[2] + d.min[2]) / 2, from = m.n, P = d.position, N = d.normal
  const lit = s.pal.glow
  for (let i = 0; i < d.count; i++) {
    let x = (P[i * 3] - cx) * k, y = (P[i * 3 + 1] - d.min[1]) * k, z = (P[i * 3 + 2] - cz) * k, n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], j = i * 4
    if (curl) { const a = y / tall * curl, R = tall / curl, q = R - x; x = R - Math.cos(a) * q; y = Math.sin(a) * q; n = rotate(n, [0, 0, 1], -a) }
    const e = d.glow[j + 3] / 255; m.ink([(d.ink[j] / 255) ** 2 * 1.1, (d.ink[j + 1] / 255) ** 2 * 1.1, (d.ink[j + 2] / 255) ** 2 * 1.1], 1).skin(0.6, 0.6, 0.1).glow(e > glow ? [(d.glow[j] / 255) ** 2, (d.glow[j + 1] / 255) ** 2, (d.glow[j + 2] / 255) ** 2] : lit, Math.max(e, glow)).flex(0, 0)
    m.v(p[0] + x, p[1] + y, p[2] + z, ...n)
  }
  const list = m.list, solid = d.solidCount + d.thinCount; for (let t = 0; t < d.index.length; t++) (t < d.solidCount ? m.solid : t < solid ? m.veil : m.clear).push(d.index[t] + from); m.list = list
  s.embryo(from); return k * h
}

/** Fine hairs over the outside of what has been drawn since `from`. */
export function fuzz(s, from, n, long) {
  const { m, ctx, pal } = s, r = ctx.fork('fuzz').rng, to = m.n; if (s.lite) return; m.thin()
  for (let i = 0; i < ctx.count(n); i++) {
    const v = from + Math.floor(r.next() * (to - from)), P = m.posA, N = m.norA, k = m.k, q = [0, 1, 2].map(c => (P[v * 3 + c] - m.f.o[c]) / k), d = norm(add([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], mul(r.dir(), 0.45))), side = norm(cross(d, r.dir())), l = long * r.range(0.5, 1.2), w = long * 0.045, tip = add(mad(q, d, l), [0, -l * 0.25, 0]), mid = mad(q, d, l * 0.55), b = m.n
    m.skin(0.8, 0.4, 0.1).glow().ink(pal.stem).flex(0, 0); m.v(...mad(q, side, w), ...d); m.v(...mad(q, side, -w), ...d); m.ink(pal.rim).flex(long * 0.12, 0.6, r.next()); m.v(...mad(mid, side, w * 0.7), ...d); m.v(...mad(mid, side, -w * 0.7), ...d); m.ink(pal.tip).glow(pal.glow, 0.25).flex(long * 0.25, 1, r.next()); m.v(...tip, ...d); m.tri(b, b + 1, b + 3).tri(b, b + 3, b + 2).tri(b + 2, b + 3, b + 4)
  }
  m.thin(false)
}
/** A path of n + 1 points: f(t) -> point. */
export const path = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
/** Hoop: a closed tube along f(a). */
export const hoop = (m, n, sides, f, r, opts) => {
  const c = f(0), flat = norm(cross(sub(f(2.1), c), sub(f(4.2), c)))
  return surface(m, n, sides, (u, v) => { const a = u * TAU, p = f(a), y = norm(sub(f(a + 0.01), f(a - 0.01))), x = norm(cross(y, flat)), z = cross(x, y), b = -v * TAU, t = typeof r === 'function' ? r(a) : r; return add(p, add(mul(x, Math.cos(b) * t), mul(z, Math.sin(b) * t))) }, { loop: true, ...opts })
}
