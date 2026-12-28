// Twelve more insides, for fruit, vegetables, nuts, cones, grain and spore cases as plants really make them, each one step stranger.
// Same shape as the twenty in larder-insides.js (its header says what each field does); any larder fruit may ask for them by name too.
import { clamp, GOLDEN, mix, norm, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { INSIDES, rind } from './larder-insides.js'
import { ball, blade, cord, DWELLERS } from './larder-things.js'

const { abs, sin, cos, min, max, hypot, floor, round, PI, sqrt, exp } = Math, bell = x => exp(-x * x), frac = x => x - floor(x), span = q => q.s < 0.97 ? q.e / (1 - q.s) : 1
/** Flesh with a grain that runs out from the core. */
const flesh = (F, q, o, a = F.T.flesh, b = F.T.deep, k = 1) => { const n = noise(q.u * 46, q.t * 30, q.s * 1.6), c = fbm(q.x * 2.2 / F.U + 4, q.y * 2.2 / F.U, q.z * 2.2 / F.U, 2); o.set(a, 0.62, 0.65).to(b, 0.45 * smooth(0, 0.4, c)).to(F.T.pale, 0.18 * k * smooth(0.1, 0.6, n)); o.h = 0.007 * k * n * F.U; return o }
const rim = (F, q, o, k = 0.5, w = 0.03) => o.to(F.T.pale, 0.4 * smooth(w * 0.4, 0, q.c / F.U)).glow(F.T.glow, k * smooth(w, 0, q.c / F.U))
/** Height above the middle, as a share of the way to that end. */
const lift = (F, q) => (q.y - F.mid) / (F.shape.long / 2)

/** A stone: ridged like a peach's, seamed with light, and the seed asleep in it. */
DWELLERS.pit = (D, s) => { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(30, 10), nv: D.k(20, 8), tall: s.long ?? 1.35, shape: (v, a) => { const f = abs(noise(cos(a) * sin(PI * v) * 3.4 + 7, v * 5, sin(a) * sin(PI * v) * 3.4)); D.g = smooth(0.13, 0.02, f); return (1 - 0.14 * D.g) * (1 + 0.07 * bell(((a % PI) - PI / 2) / 0.12)) }, paint: v => m.ink(T.blend(T.blend(T.cork, T.seed, 0.35), T.pith, 0.5 * (1 - D.g)), 1 - 0.5 * D.g).skin(0.2, 0.5).glow(T.glow2, 0.85 * D.g * D.lit) }) }
/** A flat pip with a lit edge. */
DWELLERS.seedlet = (D, s) => { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(9, 5), nv: D.k(7, 4), tall: s.long ?? 1.5, shape: (v, a) => (1 - 0.35 * v) * (0.62 + 0.38 * abs(cos(a))), paint: (v, a) => m.ink(T.blend(T.seed, T.pale, 0.55 * smooth(0.5, 1, v)), 1).skin(0.35, 0.95, 0.15).glow(T.glow2, (0.16 + 0.5 * smooth(0.75, 1, v)) * D.lit) }) }

// A stone in soft flesh, held by fibres, with a ring of colour bled out of it.
INSIDES.drupe = F => {
  const { T, U, shape, mid } = F, r = min(shape.rMax * 0.44, shape.long * 0.24) * F.size, long = clamp(shape.long / shape.rMax / 2 * 1.15, 1.1, 2)
  return { rind: 0.05, seeds: [{ p: [0, mid, 0], r, long, kind: 'pit', axis: [0, 1, 0] }],
    flesh(q, o) { const d = hypot(hypot(q.x, q.z), (q.y - mid) / long) - r, l = d / U, a = noise(q.u * 60, q.t * 34, q.s * 2); flesh(F, q, o); o.to(T.deep, 0.85 * smooth(0.2, 0.02, l + 0.05 * a)).to(T.vein, 0.7 * smooth(0.09, 0.02, l + 0.05 * a)).to(T.pale, 0.35 * smooth(0.12, 0.5, a) * smooth(0, 0.12, l)); o.glow(T.glow, 0.5 * smooth(0.05, 0, l) + 0.18 * smooth(0.16, 0.06, l) * smooth(0, 0.4, a)); o.gloss = 0.8; rind(F, q, o, 0.05) },
    wall(q, o) { const n = noise(q.x * 14 / U, q.y * 14 / U, q.z * 14 / U); o.set(T.vein, 0.6, 0.8).to(T.deep, 0.5 + 0.5 * n).glow(T.glow, 0.3 + 0.3 * n); o.h = 0.012 * U * n } }
}

// Apple: a star of chambers round the core, two pips in each, and the thin line of the flower it was.
INSIDES.pips = F => {
  const { T, U, shape, mid } = F, n = 5, R = shape.rMax, far = 0.24 * R, w = 0.105 * R, h = min(0.3 * shape.long, 0.42 * R), cavity = (p, q) => { const a = (frac(q.u * n) - 0.5) / n * TAU, x = cos(a) * q.r - far, z = sin(a) * q.r; return (hypot(x / (w * 1.45), z / (w * (0.55 + 0.4 * smooth(-w, w, x))), (q.y - mid) / h) - 1) * w * 0.62 }
  const seeds = []; for (let i = 0; i < n; i++) for (const k of [1, -1]) { const a = (i + 0.5) / n * TAU, r = far * 0.96; seeds.push({ p: [cos(a) * r, mid + k * h * 0.36, sin(a) * r], r: w * 0.4 * F.size, long: 1.75, kind: 'seedlet', free: true, axis: norm([cos(a) * 0.4, -k, sin(a) * 0.4]) }) }
  return { rind: 0.05, cavity, seeds, flesh(q, o) { flesh(F, q, o, T.flesh, T.deep, 0.8); const s = q.s, petal = 0.5 + 0.1 * cos(q.u * TAU * n + PI), line = bell((s - petal) / 0.014), dots = smooth(0.8, 1, cos(q.u * TAU * n * 2)) * bell((s - petal) / 0.035); o.to(T.pith, 0.55 * smooth(petal, petal - 0.2, s)).to(T.vein, 0.65 * line).glow(T.glow, 0.45 * line + 0.8 * dots).to(T.deep, 0.5 * smooth(0.05, 0.02, abs(q.r) / R)); rim(F, q, o, 0.45); rind(F, q, o, 0.05) },
    wall(q, o) { const f = 0.5 + 0.5 * sin(q.y * 60 / U); o.set(T.pith, 0.8, 0.9).to(T.vein, 0.45 * f).glow(T.glow, 0.18 + 0.2 * f); o.pearl = 0.5; o.ao = 0.75 } }
}

// Tomato, melon, cucumber, pepper: rooms round a core, seeds hung on it in wet light.
INSIDES.locules = F => {
  const { T, U, shape, mid, rng } = F, n = rng.int(3, 6), R = shape.rMax, long = shape.long, turn = rng.range(-0.12, 0.12), seeds = [], q0 = {}, wave = q => q.u - turn * lift(F, q), cavity = (p, q) => { const f = abs(frac(wave(q) * n) - 0.5) / n * TAU * max(q.r, 0.02), side = (0.5 / n * TAU * q.r - f) - 0.045 * U * (1 + 0.5 * sin(q.t * 12)), out = (0.74 * F.thin - q.s) * span(q), core = q.s - 0.24 - 0.05 * cos(wave(q) * n * TAU); return -min(side * 0.9, out, core * R * 0.7) }
  for (let j = 0, rows = clamp(round(long / R * 5), 5, 15); j < rows; j++) for (let i = 0; i < n; i++) for (const k of [-1, 1]) { const y = mid + (j + 0.5 + 0.3 * k * (i % 2 ? 1 : -1) * 0.5) / rows * long * 0.78 - long * 0.39, tt = (y - mid) / (long / 2), a = ((i + 0.0 + k * 0.17 + rng.range(-0.05, 0.05)) / n + turn * tt) * TAU, r = shape.radius(clamp((y - shape.yLo) / long)) * rng.range(0.4, 0.6), p = [cos(a) * r, y, sin(a) * r]; shape.lie(...p, q0); if (q0.s > 0.68 || cavity(p, q0) > -0.02 * U) continue; seeds.push({ p, r: U * 0.075 * F.size * min(1, 5 / n + 0.2), long: 1.6, kind: 'seedlet', free: true, axis: norm([-cos(a), rng.range(-0.5, 0.5), -sin(a)]) }) }
  return { rind: 0.06, cavity, seeds, flesh(q, o) { flesh(F, q, o); o.to(T.pith, 0.45 * smooth(0.26, 0.08, q.s)); const v = bell((q.s - 0.84) / 0.02) * smooth(0.2, 0.6, noise(q.u * 60, q.t * 20, 3)); o.to(T.vein, 0.7 * v).glow(T.glow, 0.5 * v); rim(F, q, o, 0.5); rind(F, q, o, 0.05) },
    wall(q, o) { const m = noise(q.x * 7 / U, q.y * 7 / U, q.z * 7 / U); o.set(T.deep, 0.85, 1).to(T.vein, 0.5 + 0.5 * m).glow(T.glow, 0.22 + 0.35 * smooth(0, 0.5, m)); o.h = 0.02 * U * m; o.ao = 0.8 },
    gel: { paint(q, o, deep) { const e = smooth(0.1, 0, deep / U); o.set(T.blend(T.glow, T.flesh, 0.5), 0.9 - 0.25 * e, 1).glow(T.glow, 0.05 + 0.2 * e); o.pearl = 0.1 } } }
}

// Nut: a thick banded shell, a gap, and a kernel in two folded lobes with light between them.
INSIDES.kernel = F => {
  const { T, U, mid } = F, f = 4.4 / U, fold = q => abs(noise(q.x * f + 1.2 * noise(q.y * f, q.z * f, 2), q.y * f, q.z * f)), cleft = q => abs(q.x + 0.05 * U * sin(q.y * 7 / U)), inner = q => 0.7 * F.thin - 0.13 * smooth(0.2, 0, fold(q))
  return { rind: 0.07, cavity: (p, q) => { const L = span(q); return min(max(q.s - 0.79, inner(q) - q.s) * L, max(cleft(q) - 0.022 * U, (q.s - 0.79) * L)) },
    flesh(q, o) { if (q.s > 0.76) { const b = 0.5 + 0.5 * sin(q.s * 120 + 2 * noise(q.u * 30, q.t * 16, 1)); o.set(T.blend(T.cork, T.skinB, 0.35), 0.25, 0.3).light(0.75 + 0.5 * b).to(T.pith, 0.3 * smooth(0.82, 0.78, q.s)); o.h = 0.006 * U * b } else { const g = noise(q.x * 26 / U, q.y * 26 / U, q.z * 26 / U), e = smooth(0.05, 0.012, q.c / U); o.set(T.pith, 0.7, 0.4).to(T.flesh, 0.3 + 0.25 * g + 0.4 * smooth(0.12 * U, 0.35 * U, q.c)).to(T.cork, 0.75 * e).glow(T.glow, 0.25 * smooth(0.02, 0, q.c / U)); o.h = 0.006 * U * g } rind(F, q, o, 0.02) },
    wall(q, o) { const s = q.s > 0.75, m = fold(q); o.set(s ? T.cork : T.flesh, 0.45, 0.45).to(s ? T.skinB : T.cork, s ? 0.4 : 0.55 * smooth(0.25, 0, m)).glow(T.glow, s ? 0.12 : 0.5 * smooth(0.12, 0, m) + 0.6 * smooth(0.05 * U, 0, cleft(q))); o.h = s ? 0.01 * U * noise(q.x * 20 / U, q.y * 20 / U, q.z * 20 / U) : 0; o.ao = 0.7 } }
}

// Root and tuber: a year in every ring, rays between them, and a star of light up the middle.
INSIDES.rings = F => {
  const { T, U, rng } = F, n = rng.int(4, 8), k = rng.range(4, 9), o0 = rng.range(0, 9), arms = rng.int(5, 9)
  return { rind: 0.04, flesh(q, o) { const s = q.s + 0.05 * noise(q.x * 2.4 / U + o0, q.y * 2.4 / U, q.z * 2.4 / U) + 0.02 * cos(q.u * TAU * arms), w = s * n, i = floor(w), f = frac(w), ray = smooth(0.1, 0.5, noise(q.u * 90, q.t * 26, s * 3)); o.set(T.blend(T.flesh, T.deep, i % 2 ? 0.75 : 0.12), 0.6, 0.6).to(T.pale, 0.7 * bell((f - 0.06) / 0.09)).to(T.vein, 0.4 * ray * smooth(0.2, 0.6, s)); const star = 0.13 + 0.09 * cos(q.u * TAU * arms); o.to(T.pith, 0.8 * smooth(star + 0.04, star, s)).glow(T.glow, 0.75 * smooth(star + 0.03, star - 0.08, s) + 0.45 * bell((f - 0.06) / 0.05) * (0.4 + 0.6 * ray)); o.h = U * (0.012 * sin(f * PI) + 0.006 * ray); o.gloss = 0.7; rind(F, q, o, 0.045) }, wall(q, o) { o.set(T.deep) } }
}

// Onion, bud, cabbage: leaf in leaf in leaf, thin clear gaps between, and at the heart the one that has not opened, lit.
INSIDES.layers = F => {
  const { T, U, rng, mid } = F, n = 6, o0 = rng.range(0, 9), at = Array.from({ length: n }, (_, i) => 0.86 - 0.72 * (i / n) ** 0.92), wob = (q, i) => 0.022 * sin(q.u * TAU * (3 + i % 3) + i * 1.9 + o0) + 0.02 * noise(q.u * 7 + i, q.t * 4, i)
  const shut = (q, i) => smooth(0.98, 0.72 - 0.03 * i, abs(lift(F, q))) // leaves join at the base and the tip
  return { rind: 0.05, grid: 74, cavity: (p, q) => { let c = 9; const L = span(q); for (let i = 0; i < n - 1; i++) { const d = (abs(q.s - at[i] - wob(q, i)) - 0.021 * shut(q, i)) * L; if (d < c) c = d } return c },
    seeds: [{ p: [0, mid - 0.04 * U, 0], r: 0.085 * U * F.size, kind: 'sun', axis: [0, 1, 0] }],
    flesh(q, o) { let i = 0; while (i < n - 1 && q.s < at[i] + wob(q, i)) i++; const v = smooth(0.55, 0.95, abs(cos(q.u * TAU * 21 + i))), k = i / (n - 1); o.set(T.blend(T.blend(T.skinB, T.flesh, 0.45 + 0.55 * k), T.pith, 0.25 + 0.3 * k), 0.8, 0.75).to(T.vein, 0.35 * v * (1 - k)).glow(T.glow, 0.12 * k + 0.2 * v); o.h = 0.008 * U * v; rim(F, q, o, 0.35, 0.018); if (i === n - 1) o.glow(T.glow2, 0.5 * smooth(0.2, 0.02, q.s)); rind(F, q, o, 0.03) },
    wall(q, o) { const v = smooth(0.6, 0.98, abs(cos(q.u * TAU * 21))); o.set(T.blend(T.skinC, T.flesh, 0.5), 0.9, 0.9).to(T.vein, 0.5 * v).glow(T.glow, 0.12 + 0.4 * v); o.pearl = 0.45; o.ao = 0.8; o.h = 0.008 * U * v } }
}

// Cob: kernels set in rings round a pithy core, every one a little lamp.
INSIDES.cob = F => {
  const { T, U, shape, rng } = F, seeds = [], long = shape.long, q = {}, n = clamp(round(shape.rMax / U * 26), 9, 16), rows = round(long / (shape.rMax * TAU * 0.74 / n)); for (let j = 1; j < rows; j++) { const y = shape.yLo + j / rows * long, t = j / rows; for (let i = 0; i < n; i++) { const a = (i + (j % 2) * 0.5) / n * TAU, r = shape.radius(t) * 0.76, p = [cos(a) * r, y, sin(a) * r]; shape.lie(...p, q); if (q.e < 0.05 * U) continue; seeds.push({ p, r: min(shape.rMax * TAU * 0.74 / n * 0.42, r * 0.4) * F.size, long: 1.25, kind: rng.chance(0.2) ? 'pearl' : 'amber', axis: [cos(a), 0, sin(a)], hue: rng.range(-60, 60) }) } }
  return { rind: 0.04, seeds, flesh(q, o) { const s = q.s, [a] = cells(q.x * 11 / U, q.y * 11 / U, q.z * 11 / U); o.set(T.blend(T.pith, T.cork, 0.35 * smooth(0.5, 0.2, a)), 0.5, 0.2).to(T.flesh, 0.7 * smooth(0.4, 0.62, s)).to(T.vein, 0.6 * bell((s - 0.46) / 0.03)).glow(T.glow, 0.5 * bell((s - 0.46) / 0.03)); o.h = -0.02 * U * smooth(0.4, 0.1, a) * smooth(0.5, 0.3, s); rim(F, q, o, 0.3); rind(F, q, o, 0.03) }, wall(q, o) { o.set(T.pith, 0.6, 0.6).to(T.flesh, 0.5).glow(T.glow, 0.25) } }
}

// Grain: a packed store of glassy starch, the oil layer round it, and the germ at its foot, already green.
INSIDES.grains = F => {
  const { T, U, shape } = F, at = [0.1 * shape.rMax, shape.yLo + 0.2 * shape.long, 0], r = 0.24 * min(shape.rMax, shape.long / 2)
  return { rind: 0.05, seeds: [{ p: at, r, long: 1.5, kind: 'larva', axis: [0, 1, 0] }], flesh(q, o) { const [a, b, id] = cells(q.x * 9 / U, q.y * 9 / U, q.z * 9 / U), d = hypot(q.x - at[0], q.y - at[1], q.z) / U; o.set(T.blend(T.pith, T.flesh, 0.2 + 0.5 * id), 0.7, 0.8).to(T.deep, 0.45 * smooth(0.09, 0, b - a)).to(T.leaf, 0.6 * smooth(0.45, 0.2, d)); o.h = 0.02 * U * smooth(0, 0.2, b - a); o.to(T.vein, 0.7 * bell((q.s - 0.86) / 0.025)).glow(T.glow, 0.5 * bell((q.s - 0.86) / 0.02) + 0.4 * smooth(0.36, 0.2, d) + (id > 0.8 ? 0.2 : 0)); rind(F, q, o, 0.045) }, wall(q, o) { o.set(T.leaf, 0.7, 0.8).glow(T.glow, 0.4) } }
}

// Cone and pineapple: scales off one axis, a winged seed under each.
INSIDES.scales = F => {
  const { T, U, shape, rng } = F, n = clamp(round(shape.long / U * 6.5), 6, 15), m = 5, rake = 0.45, seeds = [], q = {}, step = shape.long / n, level = q => (q.y - shape.yLo - rake * q.r) / step - q.u * 2
  for (let j = 0; j < n; j++) for (let i = 0; i < m * 2; i++) { const u = (i + 0.5) / m / 2, tt = shape.yLo + (j + u * 2 + 0.5) * step, r0 = shape.radius(clamp((tt - shape.yLo) / shape.long)) * 0.5, p = [cos(u * TAU) * r0, tt + rake * r0, sin(u * TAU) * r0]; shape.lie(...p, q); if (q.s > 0.75 || q.e < 0.1 * U || r0 < 0.12 * U) continue; seeds.push({ p, r: min(step * 0.27, 0.085 * U) * F.size, long: 1.5, kind: 'seedlet', axis: norm([cos(u * TAU), rake, sin(u * TAU)]) }) }
  return { rind: 0.03, seeds, cavity: (p, q) => max((0.5 - abs(frac(level(q)) - 0.5) - 0.035 - 0.05 * q.s) * step * 0.9, (0.3 - q.s) * U * 0.7),
    flesh(q, o) { const f = frac(level(q)), axis = smooth(0.3, 0.2, q.s); o.set(T.blend(T.flesh, T.deep, 0.7 * smooth(0.9, 0.2, f)), 0.6, 0.55).to(T.pale, 0.4 * smooth(0.7, 0.92, f)).to(T.cork, 0.5 * smooth(0.6, 0.95, q.s)).to(T.pith, 0.75 * axis).glow(T.glow, 0.6 * bell((q.s - 0.24) / 0.035) + 0.12 * smooth(0.7, 0.9, f)); o.h = 0.012 * U * noise(q.u * 40, q.s * 22, q.t * 40); rim(F, q, o, 0.35, 0.02); rind(F, q, o, 0.02) },
    wall(q, o) { const v = noise(q.u * 60, q.s * 6, 2); o.set(T.blend(T.flesh, T.cork, 0.35 + 0.5 * q.s), 0.5, 0.4).light(0.8 + 0.5 * v).glow(T.glow, 0.55 * smooth(0.55, 0.28, q.s)); o.h = 0.012 * U * v; o.ao = 0.65 } }
}

// Puffball and moss capsule: a marbled cloud of dust in a papery wall, a column up the middle, and air above it.
INSIDES.gleba = F => {
  const { T, U, mid, rng, shape } = F, o0 = rng.range(0, 20), v = q => fbm(q.x * 3 / U + o0, q.y * 3 / U, q.z * 3 / U, 3), seeds = []; for (let i = 0, q = {}; i < 700 && seeds.length < 110; i++) { const p = [rng.range(-1, 1) * shape.rMax, rng.range(mid, shape.yHi), rng.range(-1, 1) * shape.rMax]; shape.lie(...p, q); if (q.s > 0.72 || q.r < 0.2 * U) continue; seeds.push({ p, r: U * rng.range(0.012, 0.03), kind: 'pearl', free: true, axis: rng.dir(), hue: rng.range(-20, 20) }) }
  const top = q => mid + 0.12 * shape.long + 0.3 * U * v(q)
  return { rind: 0.06, seeds, cavity: (p, q) => max((q.s - 0.79) * span(q), (top(q) - q.y) * 0.7, (0.13 * U + 0.03 * U * sin(q.y * 14 / U) - q.r)),
    flesh(q, o) { const n = v(q), line = smooth(0.06, 0.005, abs(n)), col = smooth(0.17, 0.12, q.r / U); if (q.s > 0.79) { o.set(T.pith, 0.8, 0.3).to(T.flesh, 0.4 * smooth(0.8, 0.95, q.s)) } else { o.set(T.blend(T.deep, T.flesh, 0.3 + n), 0.3, 0.12).to(T.pale, 0.65 * line).to(T.pith, 0.8 * col).glow(T.glow, 0.5 * line * smooth(-0.2, 0.3, noise(q.x * 2, q.y * 2, q.z * 2)) + 0.3 * col); o.h = U * 0.022 * noise(q.x * 17 / U, q.y * 17 / U, q.z * 17 / U) } o.glow(T.glow, 0.5 * smooth(0.03, 0, q.c / U)); rind(F, q, o, 0.03) },
    wall(q, o) { const low = q.y < top(q) + 0.03 * U, g = noise(q.x * 22 / U, q.y * 22 / U, q.z * 22 / U); o.set(low ? T.blend(T.deep, T.glow, 0.25) : T.pith, 0.5, 0.1).light(0.8 + 0.5 * g).glow(T.glow, low ? 0.3 + 0.4 * g : 0.14); o.h = (low ? 0.03 : 0.008) * U * g; o.ao = 0.75 } }
}

// A row of peas on their threads, in a long bed of light.
INSIDES.peas = F => {
  const { T, U, shape } = F, list = [], q = {}; let y = shape.yLo + 0.1 * shape.long; while (y < shape.yHi - 0.08 * shape.long) { const r = shape.radius(clamp((y - shape.yLo) / shape.long)) * 0.62 * min(1.1, F.size); if (r > 0.05 * U) { shape.lie(0, y + r, 0, q); list.push({ p: [0, y + r, 0], r: min(r, max(0.03 * U, q.e - 0.075 * U)) }) } y += max(r, 0.05 * U) * 2.15 } while (list.length && list.at(-1).p[1] + list.at(-1).r > shape.yHi - 0.06 * shape.long) list.pop()
  return { rind: 0.055, cavity: (p, q) => { let c = 9; for (const b of list) c = min(c, hypot(q.x - b.p[0], (q.y - b.p[1]) * 0.85, q.z - b.p[2]) - b.r * 1.18); return max(min(c, (q.s - 0.42) * span(q)), (abs(lift(F, q)) - 0.86) * shape.long / 2) },
    seeds: list.map((b, i) => ({ ...b, r: b.r * 0.92, kind: i % 3 === 1 ? 'egg' : 'pea', yolk: 0.5, hue: 0, free: true, axis: [0, 1, 0] })), grown: list.map(b => { const s = norm([0.2, 0.3, -1]), p = [b.p[0] + s[0] * b.r * 1.15, b.p[1] + s[1] * b.r, b.p[2] + s[2] * b.r * 1.15]; return { p, n: s.map(v => -v), hold: b.p, draw(D) { cord(D.m, [D.local(p), D.local(b.p.map((v, i) => mix(p[i], v, 0.4)))], t => 0.028 * U * (1.4 - 0.7 * t), { sides: D.k(6, 4), paint: t => D.m.ink(T.blend(T.leaf, T.pale, t)).skin(0.8, 0.6).glow(T.glow, 0.4 * D.lit) }) } } }),
    flesh(q, o) { flesh(F, q, o); o.to(T.pith, 0.45 * smooth(0.05, 0.01, q.c / U)); rim(F, q, o, 0.6); rind(F, q, o, 0.045) }, wall(q, o) { const v = noise(q.u * 30, q.y * 5 / U, 2); o.set(T.pith, 0.85, 0.6).to(T.flesh, 0.5 + 0.4 * v).glow(T.glow, 0.2 + 0.25 * smooth(0, 0.5, v)); o.h = 0.008 * U * v; o.ao = 0.85 } }
}
DWELLERS.pea = (D, s) => { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(18, 8), nv: D.k(13, 6), shape: (v, a) => 1 - 0.09 * bell((v - 0.02) / 0.1) + 0.02 * noise(cos(a) * 3, v * 6, sin(a) * 3), paint: (v, a) => m.ink(T.blend(T.leaf, T.disc, 0.35 + 0.5 * v), 1).skin(0.7, 0.85, 0.1).glow(T.glow, (0.1 + 0.7 * bell((v - 0.04) / 0.06)) * D.lit) }) }

// Strawberry, sunflower disc: a pale heart, and a lit thread from it to every seed on the skin.
INSIDES.rays = F => {
  const { T, U, mid, rng } = F, n = rng.int(26, 40), o0 = rng.range(0, 9)
  return { rind: 0.03, cavity: F.shape.long / F.shape.rMax > 3.2 ? undefined : (p, q) => hypot(q.r / 0.13, (q.y - mid - 0.1 * U) / (0.36 * F.shape.long / 2)) * 0.13 * U - 0.13 * U, flesh(q, o) { const s = q.s, a = abs(sin((q.u * n + 0.35 * noise(q.y * 4 / U, s * 3, o0)) * PI)), y = abs(sin((q.t * n * 0.55 + 0.3 * noise(q.u * 9, s * 3, 1)) * PI)), ray = smooth(0.75, 1, a) * smooth(0.5, 1, y) * smooth(0.25, 0.5, s); o.set(T.flesh, 0.75, 0.8).to(T.pith, 0.85 * smooth(0.62, 0.22, s + 0.06 * noise(q.u * 20, q.t * 12, 1))).to(T.deep, 0.4 * smooth(0.7, 0.98, s)).to(T.pale, 0.75 * ray).glow(T.glow, 0.6 * ray * s).glow(T.glow2, 0.6 * bell((s - 0.9) / 0.05) * ray); o.h = 0.007 * U * noise(q.u * 60, q.t * 40, s * 4); rim(F, q, o, 0.6); rind(F, q, o, 0.018) }, wall(q, o) { const v = noise(q.u * 30, q.y * 8 / U, 3); o.set(T.pith, 0.9, 0.5).to(T.flesh, 0.5 + 0.4 * v).glow(T.glow, 0.35 + 0.3 * v) } }
}

// Poppy head, seed pod: rooms like a cathedral's, ribs between, dust of seeds on every shelf.
INSIDES.chambers = F => {
  const { T, U, shape, mid, rng } = F, n = rng.int(5, 9), seeds = [], q0 = {}, cavity = (p, q) => { const f = abs(frac(q.u * n) - 0.5) / n * TAU * q.r, side = 0.5 / n * TAU * q.r - f - 0.03 * U, out = (0.8 - q.s) * span(q), shelf = 0.35 * U * (0.5 - abs(frac(lift(F, q) * 1.5 + 0.5) - 0.5)) * 2 - 0.045 * U; return -min(side, out, shelf, (q.s - 0.2) * U * 0.7) }
  for (let i = 0; i < 1500 && seeds.length < 130; i++) { const p = [rng.range(-1, 1) * shape.rMax, rng.range(shape.yLo, shape.yHi), rng.range(-1, 1) * shape.rMax]; shape.lie(...p, q0); const c = cavity(p, q0), r = U * rng.range(0.022, 0.04) * F.size; if (c > -r * 0.4 || c < -r * 1.6) continue; seeds.push({ p, r, long: 1.4, kind: 'seedlet', free: true, axis: rng.dir() }) }
  return { rind: 0.05, grid: 72, cavity, seeds, flesh(q, o) { flesh(F, q, o, T.blend(T.flesh, T.pith, 0.4), T.deep, 0.6); o.to(T.vein, 0.5 * smooth(0.25, 0.1, q.s)).glow(T.glow, 0.4 * smooth(0.2, 0.08, q.s)); rim(F, q, o, 0.6); rind(F, q, o, 0.03) }, wall(q, o) { const v = smooth(0.12, 0.02, abs(noise(q.x * 5 / U, q.y * 5 / U, q.z * 5 / U))); o.set(T.blend(T.flesh, T.pith, 0.35), 0.85, 0.55).to(T.vein, 0.6 * v).glow(T.glow, 0.16 + 0.45 * v); o.h = 0.01 * U * v; o.ao = 0.75 } }
}
// A drop of sap: nothing but itself, with a slow swirl in it and what rose to the top.
INSIDES.drop = F => {
  const { T, U, rng, shape } = F, seeds = [], q = {}; for (let i = 0; i < 160 && seeds.length < 22; i++) { const p = [rng.range(-1, 1) * shape.rMax, rng.range(F.mid - 0.1 * U, shape.yHi), rng.range(-1, 1) * shape.rMax], r = U * rng.range(0.012, 0.05); shape.lie(...p, q); if (q.e < r + 0.05 * U) continue; seeds.push({ p, r, kind: 'bubble', free: true, axis: rng.dir() }) }
  return { rind: 0.02, seeds, flesh(q, o) { const s = 0.5 + 0.5 * sin(q.y * 9 / U + 5 * noise(q.x * 2 / U, q.y * 1.2 / U, q.z * 2 / U)); o.set(T.flesh, 0.95, 1).to(T.deep, 0.5 * s).glow(T.glow, 0.15 + 0.4 * (1 - s) * smooth(0.7, 0.1, q.s)); o.h = 0.01 * U * s }, wall(q, o) { o.set(T.flesh, 0.95, 1).glow(T.glow, 0.25) } }
}
/** The names added here. */
export const HARVEST_INSIDES = ['drupe', 'pips', 'locules', 'kernel', 'rings', 'layers', 'cob', 'grains', 'scales', 'gleba', 'peas', 'rays', 'chambers']
