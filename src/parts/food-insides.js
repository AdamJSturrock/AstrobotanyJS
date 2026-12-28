// What the kitchen garden's foods are inside: nine, in the shape larder-insides.js describes. Each takes the food's real colour and lets the plant's
// own flesh tint it, so that a yolk is a yolk on every world and still belongs to its plant.
// Loaded with the harvest's own insides, after the larder's: they carry names, and move no number of the larder's Inside dial.
import { hex } from '../core/color.js'
import { clamp, dist, norm, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { INSIDES } from './larder-insides.js'
import { ball, DWELLERS } from './larder-things.js'

const { abs, sin, cos, min, max, hypot, floor, PI } = Math, bell = x => Math.exp(-x * x), frac = x => x - floor(x), span = q => q.s < 0.97 ? q.e / (1 - q.s) : 1
/** A food's colour, tinted by the plant's flesh. */
export const tint = (F, h, k = 0.2) => F.T.blend(hex(h), F.T.flesh, k)
/** Balls that do not touch, no nearer the skin than edge. */
export const pack = (F, rng, tries, size, edge, gap = 1.12, most = 40) => {
  const { shape } = F, R = shape.rMax, out = [], q = {}
  for (let i = 0; i < tries && out.length < most; i++) { const p = [rng.range(-R, R), rng.range(shape.yLo, shape.yHi), rng.range(-R, R)], r = size(i / tries); shape.lie(...p, q); if (q.s > 1 || q.e < r + edge || out.some(b => dist(b.p, p) < (b.r + r) * gap)) continue; out.push({ p, r }) }
  return out
}
const shuffled = (rng, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rng.int(0, i), v = a[i]; a[i] = a[j]; a[j] = v } return a }
/** Bubbles baked into a dough: open rooms of many sizes, none near the crust. */
const bubbles = (F, f, small, big, crust) => { const o0 = F.rng.range(0, 40); return (p, q) => { const [a, , id] = cells(q.x * f / F.U + o0, q.y * f * 1.15 / F.U, q.z * f / F.U); return max((a - small - (big - small) * id * id) * F.U / f, (q.s - crust) * span(q)) } }

/** A shard of chocolate. */
DWELLERS.chip = (D, s) => { const { m, T } = D, c = T.blend(hex('#2a120a'), T.night, 0.2); ball(m, [0, 0, 0], 1, { nu: D.k(8, 5), nv: D.k(5, 3), tall: 0.4, shape: (v, a) => 0.78 + 0.22 * cos(a * 3 + (s.turn ?? 0)), paint: v => m.ink(c, 0.7 + 0.3 * v).skin(0.3, 0.7).glow() }) }
/** A peppercorn, wrinkled. */
DWELLERS.pepper = D => { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(10, 6), nv: D.k(7, 4), shape: (v, a) => 0.93 + 0.09 * noise(cos(a) * 5, v * 8, sin(a) * 5), paint: () => m.ink(T.blend(hex('#241a14'), T.seed, 0.25), 0.85).skin(0.2, 0.35).glow() }) }

// Egg: a firm white, and a yolk set at its rim and still running in the middle, with the spark it was going to be.
INSIDES.yolk = F => {
  const { T, U, shape, mid, rng } = F, r = min(shape.rMax * 0.56, shape.long * 0.3) * F.size, y0 = mid - 0.05 * shape.long, x0 = rng.range(-0.08, 0.08) * U, d = q => (hypot(q.x - x0, (q.y - y0) * 0.94, q.z) - r) / r, air = shape.yHi - 0.13 * shape.long
  const white = tint(F, '#fbf6ea', 0.1), set = tint(F, '#ffc22e', 0.12), run = tint(F, '#ff7a0a', 0.12)
  return { juice: tint(F, '#ffa51e', 0.1), rind: 0.03, cavity: (p, q) => max(hypot(q.x, (q.y - air) * 1.5, q.z) - 0.3 * shape.rMax, (q.s - 0.86) * span(q)),
    flesh(q, o) { const e = d(q) + 0.012 * noise(q.x * 9 / U, q.y * 9 / U, q.z * 9 / U)
      if (e > 0) { o.set(white, 0.85, 0.75).to(T.pale, 0.35 * smooth(0.12, 0, e)).to(T.vein, 0.22 * smooth(0.035, 0.01, abs(e - 0.09))); o.h = 0.005 * U * noise(q.x * 14 / U, q.y * 14 / U, q.z * 14 / U); o.to(T.under, 0.8 * smooth(0.035, 0.015, q.e)) }
      else { const k = smooth(-0.12, -0.5, e), s = bell((e + 1) / 0.16); o.set(T.blend(set, run, k), 0.8, 0.35 + 0.65 * k).glow(T.blend(run, T.glow, 0.25), 0.12 + 0.3 * k + 0.5 * s).to(T.pale, 0.6 * s); o.h = U * (0.03 * smooth(0, -0.2, e) + 0.004 * (1 - k) * noise(q.x * 30 / U, q.y * 30 / U, q.z * 30 / U)) } },
    wall(q, o) { o.set(white, 0.9, 0.5).to(T.pale, 0.3).glow(T.glow, 0.08); o.ao = 0.85 } }
}

// Bread: a crust, and a crumb full of the breath it rose on.
INSIDES.crumb = F => {
  const { T, U } = F, cream = tint(F, '#f3dcae', 0.14), gold = tint(F, '#d9953f', 0.12), brown = tint(F, '#7a3a14', 0.1)
  return { juice: null, rind: 0.03, grid: 72, cavity: bubbles(F, 5.4, 0.12, 0.5, 0.84),
    flesh(q, o) { const n = noise(q.x * 34 / U, q.y * 34 / U, q.z * 34 / U), c = q.s + 0.02 * noise(q.u * 24, q.t * 14, 1), [a] = cells(q.x * 17 / U, q.y * 17 / U, q.z * 17 / U), pin = smooth(0.3, 0.12, a) * smooth(0.9, 0.8, c); o.set(cream, 0.7, 0.12).light(0.94 + 0.1 * n).to(gold, 0.55 * pin + 0.2 * smooth(0.03, 0, q.c / U)).to(gold, smooth(0.86, 0.93, c)).to(brown, 0.9 * smooth(0.935, 0.98, c)); o.h = U * (0.012 * n - 0.03 * pin); o.ao = 1 - 0.3 * pin; o.pearl = 0 },
    wall(q, o) { const n = noise(q.x * 12 / U, q.y * 12 / U, q.z * 12 / U); o.set(cream, 0.85, 0.35).to(gold, 0.3 + 0.25 * n).glow(T.glow, 0.05); o.h = 0.01 * U * n; o.ao = 0.7 } }
}

// Cheese: caves with lit walls, a blue river through the paste, and lodgers in the best rooms.
INSIDES.caves = F => {
  const { T, U, rng } = F, r0 = min(F.shape.rMax, F.shape.long * 0.5), rooms = pack(F, rng.fork('caves'), 900, t => r0 * (0.34 - 0.24 * t ** 0.35) * rng.range(0.8, 1.1), 0.09 * U, 1.18, 26), blue = rng.chance(0.55), o0 = rng.range(0, 30), paste = tint(F, '#ffd069', 0.16), deep = tint(F, '#ef9a2a', 0.16), vein = tint(F, '#2f6f8f', 0.2)
  return { juice: null, rind: 0.06, grid: 70, cavity: (p, q) => { let c = 9; for (const b of rooms) c = min(c, dist(b.p, [q.x, q.y, q.z]) - b.r); return c },
    seeds: rooms.slice(0, 5).filter((_, i) => i % 2 === 0).map((b, i) => ({ p: [b.p[0], b.p[1] - b.r * 0.42, b.p[2]], r: b.r * 0.42, kind: i ? 'pearl' : 'larva', free: true, axis: norm([rng.range(-1, 1), 0.2, rng.range(-1, 1)]) })),
    flesh(q, o) { const c = fbm(q.x * 1.8 / U + o0, q.y * 1.8 / U, q.z * 1.8 / U, 2), v = abs(noise(q.x * 3.1 / U + o0, q.y * 3.1 / U + 0.6 * c, q.z * 3.1 / U)); o.set(paste, 0.75, 0.42).to(deep, 0.35 * smooth(-0.1, 0.4, c) + 0.45 * smooth(0.8, 0.97, q.s)); if (blue) o.to(vein, 0.85 * smooth(0.07, 0.015, v) * smooth(0.95, 0.8, q.s)).glow(T.glow, 0.22 * smooth(0.03, 0, v)); o.to(T.pith, 0.4 * smooth(0.03, 0, q.c / U)).to(tint(F, '#a8541c', 0.2), smooth(0.05, 0.02, q.e)); o.h = 0.005 * U * noise(q.x * 20 / U, q.y * 20 / U, q.z * 20 / U) },
    wall(q, o) { const n = noise(q.x * 5 / U, q.y * 5 / U, q.z * 5 / U); o.set(deep, 0.85, 0.85).to(paste, 0.5 + 0.4 * n).glow(T.blend(T.glow, deep, 0.5), 0.2 + 0.2 * smooth(0, 0.4, n)); o.h = 0.01 * U * n; o.ao = 0.8 } }
}

// Dumpling: a thin skin, a hot broth, and a supper of small bright pieces.
INSIDES.filling = F => {
  const { T, U, shape, rng } = F, o0 = rng.range(0, 30), kinds = ['#e8815a', '#5fae4a', '#f2b33a', '#d95f86', '#f4e6c4', '#7a4fb0'].map(h => tint(F, h, 0.16)), skin = tint(F, '#f7ecd6', 0.12), top = 0.18 * shape.long / 2 + F.mid
  const at = q => cells(q.x * 5.2 / U + o0, q.y * 5.2 / U, q.z * 5.2 / U), rim = q => 0.77 - 0.05 * smooth(0.02, 0.3, at(q)[1] - at(q)[0])
  return { juice: tint(F, '#e9a03a', 0.15), rind: 0.02, grid: 70, cavity: (p, q) => { const L = span(q), heap = (0.82 - 0.34 * smooth(top - 0.35 * U, top + 0.35 * U, q.y) - q.s) * L; return max((q.s - 0.84) * L, heap - 0.03 * U * smooth(0, 0.25, at(q)[1] - at(q)[0])) },
    flesh(q, o) { if (q.s > 0.825) { o.set(skin, 0.95, 0.65).to(T.pale, 0.4 * smooth(0.9, 0.97, q.s)).glow(T.glow, 0.05); return }
      const [a, b, id] = at(q), e = b - a, k = floor(id * 5.999), g = noise(q.x * 26 / U, q.y * 26 / U, q.z * 26 / U); o.set(kinds[k], 0.55, 0.85).light(0.85 + 0.25 * smooth(0, 0.3, e) + 0.12 * g).to(T.night, 0.5 * smooth(0.07, 0, e)); if (k === 3) o.glow(T.glow, 0.25 * smooth(0.1, 0.4, e)); o.h = U * 0.035 * smooth(0, 0.22, e); o.ao = 0.6 + 0.4 * smooth(0, 0.12, e) },
    wall(q, o) { if (q.s > 0.8) { o.set(skin, 0.95, 0.9).glow(T.glow, 0.08); o.h = 0.006 * U * sin(q.u * TAU * 14); return } const [a, b, id] = at(q); o.set(kinds[floor(id * 5.999)], 0.55, 1).light(0.8 + 0.25 * smooth(0, 0.3, b - a)); o.h = U * 0.02 * smooth(0, 0.22, b - a); o.ao = 0.75 },
    gel: { paint(q, o, deep) { o.set(tint(F, '#e9a03a', 0.2), 1, 1).glow(T.glow, 0.05 + 0.14 * smooth(0.08, 0, deep / U)) } } }
}

// Sushi: a skin of dried leaf, packed grain, and the picture that runs from root to tip.
INSIDES.roll = F => {
  const { T, U, rng } = F, n = rng.int(3, 6), a0 = rng.range(0, 1), kinds = shuffled(rng, ['#ff7d4f', '#7ec850', '#ffcf3f', '#e8436a', '#f5efe0', '#9a6be0']).map(h => tint(F, h, 0.14)), rice = tint(F, '#f8f4e8', 0.07), nori = tint(F, '#10241c', 0.12)
  return { juice: null, rind: 0.02, flesh(q, o) { const s = q.s + 0.012 * noise(q.u * 14, q.t * 3, 2), core = 0.46 + 0.05 * cos(q.u * TAU * n)
      if (s > 0.92) { o.set(nori, 0.2, 0.55); o.h = 0.012 * U; return }
      if (s < 0.13) { o.set(T.blend(T.glow, T.pale, 0.35), 0.9, 1).glow(T.glow, 0.6 * smooth(0.13, 0.02, s)); o.h = 0.03 * U; return }
      if (s < core) { const w = (q.u + a0) * n, k = floor(w) % n, f = min(frac(w), 1 - frac(w)) / n * TAU * s, line = 0.5 + 0.5 * sin(s * 46 + 5 * f); o.set(kinds[k], 0.75, 0.9).light(0.9 + 0.12 * line).to(T.pith, k === 0 ? 0.45 * smooth(0.75, 1, line) : 0).to(nori, 0.75 * smooth(0.022, 0.008, min(f, core - s, s - 0.13))); o.h = U * 0.02 * smooth(0, 0.06, f); return }
      const [a, b] = cells(q.x * 11 / U, q.y * 6 / U, q.z * 15 / U), e = b - a; o.set(rice, 0.9, 0.55).light(0.86 + 0.16 * smooth(0, 0.3, e)).to(T.dust, 0.3 * smooth(0.08, 0, e)); o.h = U * 0.03 * smooth(0, 0.28, e); o.ao = 0.7 + 0.3 * smooth(0, 0.15, e) },
    wall(q, o) { o.set(rice) } }
}

// Popcorn: the seed turned inside out, a cloud of starch round the hull that held it.
INSIDES.puff = F => {
  const { T, U, mid } = F, foam = bubbles(F, 7.2, 0.1, 0.42, 0.88), white = tint(F, '#fff8e6', 0.08), butter = tint(F, '#ffcf52', 0.12), hull = tint(F, '#8a3a0c', 0.1), core = q => (hypot(q.x, (q.y - mid) * 1.3, q.z) / F.shape.rMax - 0.2 - 0.05 * noise(q.x * 6 / U, q.y * 6 / U, q.z * 6 / U))
  return { juice: null, rind: 0.02, grid: 74, cavity: (p, q) => max(foam(p, q), -(core(q) - 0.05) * F.shape.rMax),
    flesh(q, o) { const c = core(q), n = noise(q.x * 26 / U, q.y * 26 / U, q.z * 26 / U); o.set(white, 0.9, 0.12).light(0.95 + 0.07 * n).to(butter, 0.75 * smooth(0.86, 0.98, q.s) + 0.4 * smooth(0.3, 0, c)).to(hull, smooth(0.03, 0, c)); if (c < 0.03) { o.gloss = 0.8; o.glow(T.blend(T.glow, butter, 0.4), 0.35 * smooth(0, -0.18, c)) } o.h = U * (0.012 * n - 0.03 * smooth(0.02, 0, abs(c))) },
    wall(q, o) { o.set(white, 0.95, 0.2).to(butter, 0.3).glow(butter, 0.06); o.ao = 0.72 } }
}

// Ice cream: two flavours folded into each other, a lit ripple between, and shards of chocolate.
INSIDES.ripple = F => {
  const { T, U, rng } = F, o0 = rng.range(0, 30), pair = rng.pick([['#ffb3c4', '#fff3dc'], ['#bfeed3', '#fdf6e6'], ['#c9a4ec', '#ffe6f2'], ['#7a4a30', '#f6dfc2'], ['#9fdcf5', '#fff6e0']]).map(h => tint(F, h, 0.12)), sauce = tint(F, '#a3123a', 0.2)
  const chips = pack(F, rng.fork('chips'), 260, () => U * rng.range(0.045, 0.085) * F.size, 0.07 * U, 1.5, 22)
  const fold = q => { const x = q.x / U, y = q.y / U, z = q.z / U, a = fbm(x * 1.5 + o0, y * 1.5, z * 1.5, 2); return sin(5.2 * y + 5 * a + 2.4 * noise(x * 2 + 3 * a, y * 2, z * 2 + o0) + 1.5 * x) }
  return { juice: T.blend(pair[1], pair[0], 0.4), rind: 0.02, seeds: chips.map(b => ({ ...b, kind: 'chip', turn: rng.range(0, 6), axis: rng.dir() })),
    flesh(q, o) { const w = fold(q), n = noise(q.x * 38 / U, q.y * 38 / U, q.z * 38 / U), l = smooth(0.2, 0.06, abs(w - 0.1)) * smooth(0.97, 0.85, q.s); o.set(T.blend(pair[0], pair[1], smooth(-0.12, 0.3, w)), 0.85, 0.3).light(0.96 + 0.07 * n).to(sauce, 0.92 * l).glow(T.blend(T.glow, sauce, 0.4), 0.22 * l).to([1, 1, 1], 0.4 * smooth(0.55, 0.8, n)); o.gloss = 0.3 + 0.65 * l; o.h = U * (0.012 * n - 0.018 * l); o.pearl = 0.12 },
    wall(q, o) { o.set(pair[0]) } }
}

// A gourd like a sausage: lean and fat, seeds like pepper, and a star of light down the middle.
INSIDES.marbled = F => {
  const { T, U, rng } = F, o0 = rng.range(0, 30), arms = rng.int(5, 8), lean = tint(F, '#a52a2c', 0.16), dark = tint(F, '#64141c', 0.14), fat = tint(F, '#f9e2cf', 0.1)
  const corns = pack(F, rng.fork('corns'), 240, () => U * rng.range(0.03, 0.05) * F.size, 0.06 * U, 2.4, 20)
  return { juice: tint(F, '#e08a44', 0.15), rind: 0.02, seeds: corns.map(b => ({ ...b, kind: 'pepper', axis: [0, 1, 0] })),
    flesh(q, o) { const x = q.x / U, y = q.y / U, z = q.z / U, j = 0.5 * noise(x * 6 + o0, y * 6, z * 6), [a, b, id] = cells(x * 6.4 + o0 + j, y * 6.4, z * 6.4 - j), e = b - a, big = id > 0.6 ? smooth(0.04, 0.16, e) : 0, g = noise(x * 24, y * 24, z * 24), star = 0.12 + 0.07 * cos(q.u * TAU * arms), l = smooth(star + 0.03, star - 0.02, q.s)
      o.set(T.blend(lean, dark, 0.25 + 0.5 * id), 0.55, 0.7).light(0.92 + 0.16 * g).to(fat, 0.95 * big).to(fat, 0.3 * smooth(0.05, 0, e) * (1 - big)).to(T.pale, 0.9 * l).glow(T.glow, 0.75 * l).to(dark, 0.8 * smooth(0.95, 0.985, q.s)); o.gloss = 0.7 - 0.3 * big; o.h = U * (0.008 * g + 0.008 * big) },
    wall(q, o) { o.set(lean) } }
}

// Doughnut: a pale tender crumb, a fried edge, and a room full of jam.
INSIDES.jam = F => {
  const { T, U, shape, mid, rng } = F, crumb = tint(F, '#f8dfae', 0.1), fried = tint(F, '#b8682a', 0.1), jam = T.blend(hex(rng.pick(['#c3102f', '#7a1fa0', '#ff8a1c', '#3f9e3a'])), T.glow, 0.18), foam = bubbles(F, 8.5, 0.08, 0.36, 0.86), room = q => hypot(q.r / 0.46, (q.y - mid) / (0.23 * shape.long)) - 1 + 0.1 * noise(q.x * 5 / U, q.y * 5 / U, q.z * 5 / U), R = 0.4 * min(shape.rMax, shape.long * 0.5)
  return { juice: jam, rind: 0.02, grid: 72, cavity: (p, q) => { const k = room({ ...q, r: q.r / shape.rMax }) * R; return min(k, max(foam(p, q), 0.07 * U - k)) },
    flesh(q, o) { const n = noise(q.x * 30 / U, q.y * 30 / U, q.z * 30 / U), k = room({ ...q, r: q.r / shape.rMax }) * R / U; o.set(crumb, 0.8, 0.14).light(0.95 + 0.08 * n).to(jam, 0.75 * smooth(0.06, 0, k + 0.02 * n)).to(fried, 0.95 * smooth(0.87, 0.97, q.s)); o.h = 0.012 * U * n },
    wall(q, o) { const k = room({ ...q, r: q.r / shape.rMax }) * R / U; if (k > 0.03) { o.set(crumb, 0.85, 0.25).to(fried, 0.15); o.ao = 0.75 } else { o.set(jam, 0.8, 1).glow(jam, 0.12); o.h = 0.015 * U * noise(q.x * 9 / U, q.y * 9 / U, q.z * 9 / U) } },
    gel: { over: q => room({ ...q, r: q.r / shape.rMax }) < 0.06, paint(q, o, deep) { o.set(jam, 0.95, 1).glow(jam, 0.08 + 0.2 * smooth(0.1, 0, deep / U)); o.pearl = 0.05 } } }
}
/** The names added here. */
export const FOOD_INSIDES = ['yolk', 'crumb', 'caves', 'filling', 'roll', 'puff', 'ripple', 'marbled', 'jam']
