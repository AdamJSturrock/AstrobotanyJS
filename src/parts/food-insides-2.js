// Seven more insides for the kitchen garden (see food-insides.js): marshmallow, butter, chocolate, sherbet, taffy, meringue and soda.
import { hex } from '../core/color.js'
import { clamp, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { pack, tint } from './food-insides.js'
import { INSIDES } from './larder-insides.js'
import { ball, DWELLERS } from './larder-things.js'

const { abs, sin, cos, min, max, hypot, floor } = Math, bell = x => Math.exp(-x * x), span = q => q.s < 0.97 ? q.e / (1 - q.s) : 1

/** A crystal of salt. */
DWELLERS.salt = (D, s) => { const { m } = D; ball(m, [0, 0, 0], 1, { nu: 4, nv: 3, shape: () => 1, paint: () => m.ink(hex('#fffdf6'), 1).skin(0.8, 1, 0.1).glow(hex('#ffffff'), 0.08 * D.lit) }); void s }
/** A bubble on its way up. */
DWELLERS.fizz = D => { const { m, T } = D; ball(m, [0, 0, 0], 1, { nu: D.k(12, 6), nv: D.k(8, 4), shape: () => 1, paint: v => m.ink(T.blend(T.glow, hex('#ffffff'), 0.55 + 0.35 * v), 1).skin(0.95, 1, 0.2).glow(T.glow, 0.3 * D.lit) }) }

// Marshmallow: foam so fine that it reads as cloth, two colours folded once, and a soft lit heart.
INSIDES.pillow = F => {
  const { T, U, mid, rng } = F, a = tint(F, '#fff8f4', 0.06), b = tint(F, '#ffb6d0', 0.12), o = rng.range(0, 30), R = F.shape.rMax
  return { juice: null, rind: 0.02, flesh(q, c) { const [d] = cells(q.x * 24 / U, q.y * 24 / U, q.z * 24 / U), w = sin(q.y * 5 / U + 3 * noise(q.x * 1.6 / U + o, q.y * 1.6 / U, q.z * 1.6 / U) + 2 * q.u * TAU * 0.5), k = hypot(q.r, q.y - mid) / R, pin = smooth(0.35, 0.1, d); c.set(T.blend(a, b, smooth(-0.1, 0.25, w)), 0.95, 0.1).to(T.under, 0.12 * pin).glow(T.glow, 0.32 * smooth(0.42, 0, k)); c.h = U * (0.012 * (1 - pin) + 0.02 * smooth(0.5, 0.95, 1 - abs(w))); c.ao = 1 - 0.18 * pin; c.pearl = 0 }, wall(q, c) { c.set(a) } }
}

// Butter: laid down in leaves, a grain of salt here and there, and pearls of whey.
INSIDES.churned = F => {
  const { T, U, rng } = F, y = tint(F, '#ffdd62', 0.08), p = tint(F, '#fff3b8', 0.08), d = tint(F, '#eda51f', 0.1), o = rng.range(0, 30)
  const grit = pack(F, rng.fork('salt'), 300, () => U * rng.range(0.018, 0.036) * F.size, 0.05 * U, 2, 30), whey = pack(F, rng.fork('whey'), 60, () => U * rng.range(0.04, 0.07) * F.size, 0.09 * U, 2, 6)
  return { juice: tint(F, '#ffe27a', 0.1), rind: 0.02, seeds: [...grit.map(b => ({ ...b, kind: 'salt', axis: rng.dir() })), ...whey.map(b => ({ ...b, kind: 'fizz' }))], flesh(q, c) { const w = 0.5 + 0.5 * sin(q.s * 26 + 4 * fbm(q.x * 1.7 / U + o, q.y * 1.7 / U, q.z * 1.7 / U, 2) + q.u * TAU); c.set(T.blend(y, p, 0.8 * w), 0.95, 0.75).to(d, 0.55 * smooth(0.12, 0, w)).glow(y, 0.06); c.h = 0.014 * U * w }, wall(q, c) { c.set(y) } }
}

// Chocolate: a snapping shell, whipped ganache, and a room of caramel that will not stay in it.
INSIDES.truffle = F => {
  const { T, U, mid, shape } = F, shell = tint(F, '#2f130a', 0.06), soft = tint(F, '#7d4526', 0.08), pale = tint(F, '#b98058', 0.1), gold = T.blend(hex('#f29a1f'), T.glow, 0.2), R = min(shape.rMax, shape.long * 0.5) * 0.42, d = q => hypot(q.r, (q.y - mid) / max(1, shape.long / shape.rMax / 2)) - R + 0.03 * U * noise(q.x * 5 / U, q.y * 5 / U, q.z * 5 / U)
  return { juice: gold, rind: 0.02, cavity: (p, q) => d(q), flesh(q, c) { const n = noise(q.x * 22 / U, q.y * 22 / U, q.z * 22 / U), w = 0.5 + 0.5 * sin(q.s * 34 + 3 * n * 0.4); if (q.s > 0.86) { c.set(shell, 0.4, 0.85).to(pale, 0.25 * smooth(0.88, 0.86, q.s)); c.h = 0.02 * U; return } c.set(T.blend(soft, pale, 0.35 * w), 0.6, 0.4).light(0.95 + 0.1 * n).to(gold, 0.8 * smooth(0.05, 0.01, d(q) / U)).glow(gold, 0.12 * smooth(0.05, 0, d(q) / U)); c.h = 0.008 * U * n },
    wall(q, c) { c.set(gold, 0.9, 1).glow(gold, 0.14); c.h = 0.01 * U * noise(q.x * 8 / U, q.y * 8 / U, q.z * 8 / U) }, gel: { paint(q, c, deep) { c.set(gold, 0.95, 1).glow(gold, 0.1 + 0.2 * smooth(0.1, 0, deep / U)) } } }
}

// Sherbet: powder laid down flavour on flavour, popping grains between, the pipe up the middle still warm.
INSIDES.strata = F => {
  const { T, U, rng } = F, tones = ['#ff9ac0', '#ffe873', '#a4efcf', '#ffbd78', '#c6b3ff'].map(h => tint(F, h, 0.12)), o = rng.range(0, 30), pops = pack(F, rng.fork('pops'), 300, () => U * rng.range(0.02, 0.045) * F.size, 0.06 * U, 1.6, 34)
  return { juice: null, rind: 0.02, seeds: pops.map(b => ({ ...b, kind: 'fizz' })), cavity: (p, q) => max(q.r - U * (0.075 + 0.03 * sin(q.y * 6 / U)), (q.s - 0.9) * span(q)), flesh(q, c) { const n = noise(q.x * 40 / U, q.y * 40 / U, q.z * 40 / U), v = q.y / U * 7 + 1.2 * fbm(q.x * 1.6 / U + o, q.y * 1.6 / U, q.z * 1.6 / U, 2) - 1.6 * q.s, k = floor(v), f = v - k; c.set(T.blend(tones[((k % 5) + 5) % 5], tones[(((k + 1) % 5) + 5) % 5], smooth(0.8, 1, f)), 0.95, 0.08).light(0.92 + 0.16 * n).to(T.pith, 0.4 * bell((f - 0.02) / 0.05)); c.h = 0.014 * U * n }, wall(q, c) { c.set(tones[floor(abs(q.y / U * 9)) % 5], 0.9, 0.3).glow(T.glow, 0.45) } }
}

// Taffy: a stick with a picture through it, a star in a ring of stripes.
INSIDES.rock = F => {
  const { T, rng } = F, n = rng.int(5, 7), k = rng.int(8, 13), tones = ['#ff7fb5', '#fff6ee', '#6fd3e6', '#ffbf4f', '#b58af0'].map(h => tint(F, h, 0.12)), i0 = rng.int(0, 4), C = i => tones[(i0 + i) % 5]
  return { juice: null, rind: 0.02, flesh(q, c) { const s = q.s + 0.008 * noise(q.u * 20, q.t * 6, 2), star = 0.27 + 0.13 * cos(q.u * TAU * n), pull = 0.5 + 0.5 * sin(q.t * 160 + q.u * 30), rim = 0.72; let e; if (s < 0.09) { c.set(T.glow, 0.9, 1).glow(T.glow, 0.6) } else if (s < star) c.set(C(0), 0.85, 0.85) ; else if (s < 0.5) c.set(tones[1], 0.85, 0.8); else if (s < rim) { const w = (q.u * k + s * 1.2) % 1; c.set(w < 0.5 ? C(2) : tones[1], 0.85, 0.85) } else c.set(C(s < 0.88 ? 3 : 0), 0.85, 0.95); e = min(abs(s - star), abs(s - 0.5), abs(s - rim), abs(s - 0.88)); c.light(0.95 + 0.07 * pull).to(T.night, 0.18 * smooth(0.014, 0.004, e)); c.h = F.U * 0.006 * pull }, wall(q, c) { c.set(C(0)) } }
}

// Meringue: a shell that cracks, foam that has not made up its mind, and a berry at the heart.
INSIDES.meringue = F => {
  const { T, U, mid, shape } = F, white = tint(F, '#fffaf0', 0.05), tan = tint(F, '#d9a05a', 0.1), red = tint(F, '#c4183c', 0.2), R = min(shape.rMax, shape.long / 2) * 0.27, foam = q => { const [a, , id] = cells(q.x * 6.4 / U, q.y * 6.4 / U, q.z * 6.4 / U); return (a - 0.1 - 0.32 * id * id) * U / 6.4 }
  return { juice: null, rind: 0.02, grid: 72, cavity: (p, q) => max(foam(q), (0.52 - q.s) * span(q), (q.s - 0.88) * span(q)), flesh(q, c) { const d = hypot(q.r, q.y - mid) - R - 0.03 * U * noise(q.x * 6 / U, q.y * 6 / U, q.z * 6 / U), n = noise(q.x * 30 / U, q.y * 30 / U, q.z * 30 / U); if (d < 0) { c.set(red, 0.8, 1).to(T.pale, 0.3 * smooth(-0.6, -1, d / R)).glow(T.glow, 0.3 * smooth(-0.3, -1, d / R)); c.h = 0.02 * U; return } c.set(white, 0.95, 0.14).light(0.95 + 0.07 * n).to(red, 0.6 * smooth(0.07 * U, 0, d + 0.02 * U * n)).to(tan, 0.75 * smooth(0.88, 0.98, q.s)); c.h = 0.01 * U * n }, wall(q, c) { c.set(white, 0.95, 0.2).to(tan, 0.18); c.ao = 0.75 } }
}

// Soda: a bladder with thin walls, full to the shoulder, and everything in it on its way up.
INSIDES.bubbling = F => {
  const { T, U, shape, rng } = F, s0 = 0.86, line = shape.yLo + shape.long * 0.7, c0 = T.blend(hex(rng.pick(['#ff5a4a', '#ffb21e', '#4fd0c0', '#a4d63c', '#8f5fe0'])), T.glow, 0.25), all = pack(F, rng.fork('fizz'), 700, t => U * (0.075 - 0.05 * t) * rng.range(0.8, 1.2) * F.size, U * 0.17, 1.15, 60).filter(b => b.p[1] < line - b.r)
  return { juice: c0, rind: 0.03, seeds: all.map(b => ({ ...b, kind: 'fizz', free: true })), cavity: (p, q) => (q.s - s0) * span(q), flesh(q, c) { c.set(T.blend(c0, T.pale, 0.55), 0.95, 0.9).to(T.pale, 0.5 * bell((q.s - 0.93) / 0.02)).glow(T.glow, 0.15 * smooth(0.03, 0, q.c / U)) },
    wall(q, c) { const wet = smooth(0.03 * U, -0.03 * U, q.y - line); c.set(T.blend(T.pale, c0, 0.35 + 0.5 * wet), 0.95, 1).glow(c0, 0.08 + 0.12 * wet).to([1, 1, 1], 0.6 * bell((q.y - line) / (0.02 * U))); c.h = 0.006 * U * sin(q.u * TAU * 12) },
    gel: { over: q => q.y < line, paint(q, c, deep) { c.set(T.blend(c0, hex('#ffffff'), 0.12), 1, 1).glow(c0, 0.06 + 0.2 * smooth(0.12, 0, deep / U)) } } }
}
// Honey: six-sided rooms of wax, every one full.
INSIDES.honeyed = F => {
  const { T, U } = F, w = 0.17 * U, wax = tint(F, '#f3c65e', 0.1), old = tint(F, '#a8641a', 0.1), gold = T.blend(hex('#ff9d12'), T.glow, 0.1)
  /** How far inside its room a point is, metres: 0 in the wall. */
  const room = q => { const x = q.x / w, z = q.z / w, side = (a, b) => { const u = a - Math.sqrt(3) * Math.round(a / Math.sqrt(3)), v = b - 3 * Math.round(b / 3); return max(abs(u), abs(u) * 0.5 + abs(v) * 0.866) }; return (0.866 - min(side(x, z), side(x - 0.866, z - 1.5))) * w }
  return { juice: gold, rind: 0.03, grid: 74, cavity: (p, q) => max(0.028 * U - room(q), (q.s - 0.86) * span(q)), flesh(q, c) { const n = noise(q.x * 18 / U, q.y * 18 / U, q.z * 18 / U); c.set(wax, 0.85, 0.35).light(0.95 + 0.1 * n).to(old, 0.7 * smooth(0.86, 0.95, q.s)); c.h = 0.01 * U * n }, wall(q, c) { c.set(T.blend(gold, wax, 0.35), 0.9, 0.9).glow(gold, 0.12); c.ao = 0.85 },
    gel: { paint(q, c, deep) { const e = smooth(0.06, 0, deep / U); c.set(T.blend(gold, hex('#ffd76a'), 0.35 * e), 1, 1).glow(gold, 0.08 + 0.16 * e) } } }
}
void clamp
/** The names added here. */
export const FOOD_INSIDES_2 = ['pillow', 'churned', 'truffle', 'strata', 'rock', 'meringue', 'bubbling', 'honeyed']
