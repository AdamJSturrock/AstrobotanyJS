// What a larder fruit is made of: thirteen skins and eleven kinds of flesh, each its own relief, light and gloss, and where it matters
// its own geometry (fur, spines, sagging coats, strings, pores). Any fruit can wear any of them. To add one:
//
//   RINDS.name = {
//     keep           how much of the kind's own relief stays (1)          relief: [...] more of it (PATTERN in larder-skins.js)
//     paint(F, q, o, k)  over the kind's own paint; k is the height of the rind's own relief here, 0 hollow .. 1 crest
//     bits: [...]    thorns, hair, beads (bitsOf)                         fuzz: { n, h, w, rows, lie } a pelt of thin blades
//     shell          whole plates laid on the skin (SHELLS below), cut with it     glaze: how thick a clear even layer over it
//     clear: true    the skin is see-through: an uncut fruit then shows what is in it
//     coat: { thick, drip }   a clear layer that sags over it }
//   PULPS.name = {
//     paint(F, q, o)     over what the inside painted on a cut face: colour, o.h relief, gloss, soft
//     cavity(F, q, c)    more empty space (pores); c is the distance to the inside's own
//     clear: true        no flesh at all but jelly: everything hangs in it
//     tufts: { n, draw(D, r) }   things standing on the cut face     strings: true  it stretches between the pieces }
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { Paint, Soup } from '../core/cut.js'
import { ball, cord, crystal, fang } from './larder-things.js'

const { abs, sin, cos, min, max, floor, round, PI, hypot } = Math, frac = x => x - floor(x), bell = x => Math.exp(-x * x)
export const RINDS = {
  /** Polished: flecks and streaks lie deep under a clear layer of wax. */
  wax: { keep: 0.8, glaze: 0.022, sharpen: 0.3, paint(F, q, o) { const { T, U } = F, x = q.x / U, y = q.y / U, z = q.z / U, [a, , id] = cells(x * 13 + F.seed, y * 13, z * 13), [c, , ic] = cells(x * 4.6, y * 4.6 + F.seed, z * 4.6), n = fbm(x * 3 + F.seed, y * 1.4, z * 3, 3), ray = noise(q.u * 74, q.t * 3.2 + F.seed, 4), top = smooth(0.35, 1, q.t); o.to(T.skinA, 0.65 * smooth(0.02, 0.34, -n)).to(T.skinC, 0.55 * smooth(0.05, 0.3, n)).to(T.accent, 0.62 * top * smooth(0.02, 0.32, ray)).to(T.blush, 0.45 * (1 - top) * smooth(0.05, 0.4, ray)); if (ic > 0.62) o.to(T.skinA, 0.55 * smooth(0.36, 0.3, c + 0.12 * noise(x * 20, y * 20, z * 20))); if (id > 0.42) { const s = smooth(0.2 + 0.08 * id, 0.13 + 0.07 * id, a); o.to(T.skinA, 0.4 * smooth(0.34, 0.24, a)).to(T.pale, 0.92 * s).glow(T.glow2, 0.16 * s) } o.gloss = 0.35; o.soft = 0.45 } },
  /** Peach down: a short dense nap, pale at its tips, no shine at all. */
  velvet: { keep: 0.5, fuzz: { n: 21000, h: 0.075, w: 0.014, rows: 1, lie: 0.55 }, paint(F, q, o) { o.set(F.T.skinA, 0.9, 0).to(F.T.skinB, 0.5) } },
  /** Long silk, combed down from the crown. */
  fur: { keep: 0.35, fuzz: { n: 5200, h: 0.34, w: 0.017, rows: 4, lie: 1.05 }, paint(F, q, o) { o.set(F.T.skinA, 0.6, 0.1).to(F.T.skinB, 0.25) } },
  /** Spines in rosettes along sharp ribs: one long and hooked, a ring of short ones, a tuft of pale wool under them. */
  spines: { keep: 0.25, relief: [{ kind: 'ribs', n: 12, h: 0.11, sharp: 0.9 }], bits: [{ kind: 'rosette', n: 210, h: 0.4, star: 12, place: 0, top: 0.93 }], paint(F, q, o, k) { const { T } = F, n = noise(q.x * 9 / F.U, q.y * 9 / F.U, q.z * 9 / F.U); o.set(T.blend(T.skinA, T.skinB, 0.25 + 0.75 * k), 0.4, 0.35).light(0.85 + 0.45 * n).to(T.skinC, 0.6 * smooth(0.72, 1, k)).glow(T.glow, 0.2 * smooth(0.05, 0, k)); o.ao = mix(0.4, 1, k); o.pearl = 0 } },
  /** Blown glass. */
  glass: { keep: 0.55, clear: true, paint(F, q, o) { const e = o.ao; o.to(F.T.glow, 0.35).to(F.T.pale, 0.2); o.soft = 0.97; o.gloss = 1; o.pearl = 0.3; o.ao = 1; o.ga = 0.05 + 0.25 * (1 - e) } },
  /** Old hide, cracked down to the flesh. */
  leather: { keep: 0.45, relief: [{ kind: 'plates', f: 4.6, h: 0.055, w: 0.13 }, { kind: 'folds', f: 9, h: 0.012 }], paint(F, q, o, k) { const n = noise(q.x * 14 / F.U, q.y * 14 / F.U, q.z * 14 / F.U); o.to(F.T.cork, 0.45).light(0.85 + 0.35 * n).to(F.T.flesh, smooth(0.28, 0.02, k)).glow(F.T.glow, 0.35 * smooth(0.18, 0, k)); o.gloss = 0.12; o.soft = 0.15; o.pearl = 0 } },
  /** Under a thick clear slime that slides and drips. */
  slime: { keep: 0.8, coat: { thick: 0.045, drip: 16 }, paint(F, q, o) { o.gloss = 1; o.light(0.8) } },
  /** Armour: every scale its own plate, keeled, thin at a lifted edge, over wet flesh that shows where one is lost. */
  scales: { keep: 0, shell: 'scale', sharpen: 0, paint(F, q, o) { const n = noise(q.x * 5 / F.U, q.y * 5 / F.U, q.z * 5 / F.U); o.set(F.T.deep, 0.7, 0.9).to(F.T.flesh, 0.35 + 0.4 * n).glow(F.T.glow, 0.4 + 0.4 * n); o.ao = 0.4 } },
  /** A beetle's back: metal that turns through its colours. */
  beetle: { keep: 0.5, relief: [{ kind: 'ribs', n: 44, h: 0.012, sharp: 1.2 }], paint(F, q, o, k) { const w = 0.5 + 0.5 * sin(q.t * 7 + 2.4 * noise(q.x * 2 / F.U, q.y * 2 / F.U, q.z * 2 / F.U)); o.set(F.T.blend(F.T.skinA, F.T.skinB, 0.4 + 0.6 * k), 0.05, 1).to(F.T.shift(F.T.skinB, 70), 0.75 * w).to(F.T.shift(F.T.skinC, -60), 0.6 * smooth(0.75, 1, 1 - w)); o.pearl = 1; o.ga = 0 } },
  /** A wet membrane with the light behind it, and its vessels standing out. */
  membrane: { keep: 0.6, clear: true, relief: [], vessels: 0.03, paint(F, q, o) { const v = vessels(F, q.x, q.y, q.z); o.to(F.T.flesh, 0.35).to(F.T.skinA, 0.3).to(F.T.vein, 0.9 * v); o.soft = mix(0.66, 0.15, v); o.gloss = 0.9; o.pearl = 0.15; o.ga = 0.03 + 0.4 * v; o.gr = F.T.glow[0]; o.gg = F.T.glow[1]; o.gb = F.T.glow[2]; o.ao = 1 } },
  /** Lime and crystal have grown over it in patches, ringed at the edge like lichen. */
  mineral: { keep: 0.7, relief: [{ kind: 'warts', f: 6.5, h: 0.012, size: 0.55 }], crust: 0.055, sharpen: 0.8, bits: [{ kind: 'cluster', n: 260, h: 0.24, where: (F, p) => crust(F, ...p) > 0.2 && noise(p[0] * 4 / F.U, p[1] * 4 / F.U, p[2] * 4 / F.U + F.seed) > 0.08 }, { kind: 'barnacle', n: 420, h: 0.05, where: (F, p) => { const c = crust(F, ...p); return c > 0.03 && c < 0.13 && noise(p[0] * 3 / F.U + 4, p[1] * 3 / F.U, p[2] * 3 / F.U) > 0.12 } }],
    paint(F, q, o) { const { T, U } = F, c = crust(F, q.x, q.y, q.z), g = noise(q.x * 30 / U, q.y * 30 / U, q.z * 30 / U); if (c < -0.05) { o.gloss *= 0.6; return } const ring = c < 0 ? 0 : c < 0.026 ? 1 : c < 0.05 ? 2 : c < 0.085 ? 3 : 4, stone = [0.5, 0.46, 0.38], chalk = [0.74, 0.71, 0.64]; if (!ring) { o.light(0.55 + 0.45 * smooth(0, -0.05, c)); return } o.set(ring === 1 ? T.blend([0.62, 0.3, 0.05], T.accent, 0.35) : ring === 2 ? [0.16, 0.2, 0.09] : ring === 3 ? [0.42, 0.45, 0.3] : T.blend(stone, chalk, 0.4 + 1.1 * g), 0.12, 0.1).light(0.86 + 0.5 * g); if (ring === 4) o.to(T.glow, 0.3 * smooth(0.18, 0.34, c)) } },
  /** Blistered all over with clear bubbles. */
  bubbles: { keep: 0.6, relief: [{ kind: 'warts', f: 5, h: 0.05, size: 0.5 }], bits: [{ kind: 'bubble', n: 230, h: 0.075 }], paint(F, q, o, k) { o.gloss = 1; o.soft = 0.8; o.to(F.T.vein, 0.5 * k).glow(F.T.glow, 0.25 * k) } },
  /** Husk: fibre laid over fibre, torn into strips that curl away from something brighter. */
  bark: { keep: 0.3, relief: [{ kind: 'ribs', n: 58, h: 0.014, sharp: 0.8 }, { kind: 'bark', n: 13, h: 0.03 }], shell: 'strip', paint(F, q, o, k) { const { T } = F, g = noise(q.u * 190, q.t * 9, 2), n = noise(q.u * 34, q.t * 4, 6); o.set(T.blend(T.cork, T.skinB, 0.2 + 0.35 * n), 0.25, 0.15).light(0.7 + 0.7 * smooth(-0.4, 0.4, g)).to(T.night, 0.6 * smooth(0.35, 0.05, k)).glow(T.glow, 0.3 * smooth(0.08, 0, k)); o.ao = mix(0.35, 0.8, k); o.pearl = 0 } },
}
/** Where lime has settled: above 0 inside a patch, higher towards its middle. */
export const crust = (F, x, y, z) => { const k = 1.25 / F.U; return fbm(x * k + F.seed, y * k + 3, z * k, 2) + 0.1 * noise(x * k * 5, y * k * 5, z * k * 5) + 0.018 * noise(x * k * 13, y * k * 13, z * k * 13) + 0.045 }
/** Branching vessels, 0..1. */
export const vessels = (F, x, y, z) => { const k = 2.7 / F.U, a = abs(noise(x * k + F.seed, y * k * 0.7, z * k)), b = abs(noise(x * k * 2.3, y * k * 1.7 + F.seed, z * k * 2.3)); return max(smooth(0.075, 0.02, a), 0.75 * smooth(0.055, 0.012, b)) }

const at = (F, q, f) => [q.x * f / F.U, q.y * f / F.U, q.z * f / F.U], own = q => q.c === undefined ? 1 : q.c
export const PULPS = {
  /** Snapping fresh: fine wet cells that run out from the core, beaded with water. */
  crisp: { tufts: { n: 70, wet: true, draw(D, r) { const { m, T } = D, s = D.U * r.range(0.008, 0.024); m.ink(T.white).skin(0.97, 1, 0.1).glow(T.pale, 0.04); ball(m, [0, s * 0.2, 0], s, { nu: D.k(9, 6), nv: D.k(6, 4), tall: 0.6, glass: true }) } }, paint(F, q, o) { const { T } = F, n = noise(q.u * 90, q.t * 60, q.s * 5), g = noise(...at(F, q, 26)); o.to(T.pale, 0.42 * smooth(0, 0.5, n) + 0.25 * smooth(0.5, 1, q.s)).light(0.9 + 0.3 * g); o.h += F.U * 0.007 * n; o.gloss = 1; o.soft = 0.75 } },
  /** Clear: bubbles and pips hang in it at every depth. */
  jelly: { clear: true },
  /** Slack and glossy. It bulges out of the cut, runs, and strings when it is pulled. */
  goo: { strings: true, paint(F, q, o) { const { T } = F, [x, y, z] = at(F, q, 2.6), n = noise(x + 0.8 * noise(y, z, x), y, z), l = 0.5 + 0.5 * n; o.to(T.flesh, 0.35).to(T.deep, 0.6 * smooth(0.45, 0.1, l)).to(T.pale, 0.35 * smooth(0.72, 0.95, l)).glow(T.glow, 0.16 * smooth(0.5, 0.9, l)); o.h = F.U * (0.02 + 0.075 * l); o.gloss = 1; o.soft = 0.95; o.pearl = 0.1 } },
  /** Bundles of fibre in pale sheaths, marbled with fat. */
  muscle: { paint(F, q, o) { const { T } = F, y = q.y + 0.25 * F.U * noise(q.x * 2 / F.U, 1, q.z * 2 / F.U), [a, b, id] = cells(q.x * 7.5 / F.U + 0.4 * noise(...at(F, q, 3)), y * 2.1 / F.U, q.z * 7.5 / F.U), sheath = smooth(0.11, 0.02, b - a), grain = sin(q.x * 95 / F.U + 9 * noise(...at(F, q, 4)) + id * 40), fat = smooth(0.06, 0.012, abs(fbm(q.x * 2.1 / F.U + 9, q.y * 1.1 / F.U, q.z * 2.1 / F.U, 3))); o.set(T.blend(T.flesh, T.deep, 0.15 + 0.6 * id), 0.45, 0.75).light(0.82 + 0.25 * grain).to(T.pith, 0.4 * sheath).to(T.pith, 0.75 * fat); o.h = F.U * (0.022 * (1 - sheath) + 0.006 * grain - 0.008 * fat); o.gloss = mix(0.8, 0.4, fat) } },
  /** Smooth, thick, stirred once. */
  custard: { paint(F, q, o) { const { T } = F, [x, y, z] = at(F, q, 1.5), a = noise(x, y, z + 2), b = noise(y + 2 * a, z, x + 2 * a), w = 0.5 + 0.5 * sin(9 * b + 5 * a); o.set(T.blend(T.pith, T.flesh, 0.25 + 0.6 * w), 0.65, 0.3).to(T.vein, 0.35 * smooth(0.08, 0, abs(w - 0.5))); o.h = F.U * 0.03 * w } },
  /** Pumpkin guts: strings from the core to the skin, half of them pulled loose. */
  fibre: { tufts: { n: 210, draw(D, r) { const { m, T } = D, L = D.U * r.range(0.1, 0.32), a = r.range(0, TAU), k = r.range(0.4, 1.3), w = D.U * r.range(0.004, 0.009), ph = r.next(); cord(m, [0, 0.35, 0.7, 1].map(t => [cos(a) * L * t * k, L * (0.55 * sin(t * PI * 0.8)), sin(a) * L * t * k + L * 0.25 * sin(t * 5 + ph * 6)]), t => w * (1 - 0.6 * t), { sides: 3, round: false, paint: t => m.ink(T.blend(T.flesh, T.pale, 0.2 + 0.7 * t)).skin(0.9, 0.7).glow(T.glow, 0.25 * t * D.lit).flex(0.02 * D.U, t, ph) }); m.flex(0) } }, paint(F, q, o) { const { T } = F, a = noise(q.u * 60 + 3 * noise(q.s * 4, q.t * 5, 1), q.t * 34 + q.s * 3, 3), b = smooth(0.05, 0.4, a), d = smooth(0.1, 0.45, -a); o.to(T.pale, 0.7 * b).to(T.deep, 0.75 * d); o.h = F.U * 0.035 * a; o.gloss = 0.6; o.soft = 0.8 } },
  /** Beaten full of air. */
  foam: { cavity: (F, q, c) => pores(F, q, c, 6.6, 0.45, 0.03), paint(F, q, o) { o.to(F.T.pith, 0.8).to(F.T.flesh, 0.7 * smooth(0.035, 0, own(q) / F.U)); o.h = 0; o.gloss = 0.08; o.soft = 0.6 } },
  /** Frozen sugar: grains with flat faces, some catching the light. */
  sugar: { tufts: { n: 170, draw(D, r) { const { m, T } = D, h = D.U * r.range(0.03, 0.1), a = r.range(0, 6); crystal(m, h * r.range(0.3, 0.45), h, { spinBy: a, sides: r.pick([4, 5, 6]), lean: [r.range(-0.4, 0.4), r.range(-0.4, 0.4)], paint: (t, f) => m.ink(T.blend(T.flesh, T.white, 0.35 + 0.45 * abs(sin(f * 2.3 + a)))).skin(0.7, 1, 0.35).glow(T.pale, 0.12 * t * D.lit) }) } }, paint(F, q, o) { const { T } = F, [a, b, id] = cells(...at(F, q, 13)), f = frac(id * 7.31); o.to(T.blend(T.flesh, T.white, 0.25 + 0.6 * f), 0.75).to(T.flesh, 0.7 * smooth(0.1, 0, b - a)); o.h = F.U * (0.035 * f + 0.02 * smooth(0, 0.15, b - a)); o.gloss = 1; o.pearl = 0.35; o.soft = 0.7; if (f > 0.86) o.glow(T.pale, 0.55) } },
  /** A hundred leaves of it, browned at the edges. */
  pastry: { paint(F, q, o) { const { T } = F, v = q.s * 17 + 1.1 * noise(q.u * 9, q.t * 6, 1) + 0.35 * noise(q.u * 40, q.t * 26, floor(q.s * 17)), k = frac(v), id = frac(sin(floor(v) * 12.9) * 43.7); o.set(T.blend(T.pith, T.dust, 0.15 + 0.35 * id), 0.25, 0.12).to(T.cork, 0.75 * smooth(0.72, 0.98, k)).to(T.night, smooth(0.2, 0.02, k)).to(T.flesh, 0.35 * id); o.h = F.U * 0.06 * smooth(0, 0.3, k) * (0.5 + 0.8 * id); o.ao = mix(0.35, 1, smooth(0, 0.25, k)); o.pearl = 0 } },
  /** Springy, full of round-edged pores that open into each other. */
  sponge: { cavity: (F, q, c) => pores(F, q, c, 4.1, 0.41, 0.05), paint(F, q, o) { const n = noise(...at(F, q, 20)); o.to(F.T.flesh, 0.7).light(0.85 + 0.4 * n); o.h = F.U * 0.012 * n; o.gloss = 0.05; o.soft = 0.4 } },
  /** Still cooling: black crust adrift on something that is not. */
  molten: { strings: true, paint(F, q, o) { const { T } = F, w = 0.5 * noise(...at(F, q, 4)), [x, y, z] = at(F, q, 4.6), [a, b, id] = cells(x + w, y + w, z), k = smooth(0.03, 0.24, b - a); o.set(T.blend(T.glow, T.glow2, smooth(0.1, 0, b - a)), 0.5, 0.5).to(T.night, k).to(T.cork, 0.35 * k * id); o.ga = 0; o.glow(T.blend(T.glow, T.glow2, smooth(0.14, 0, b - a)), 1 - k); o.h = F.U * (0.045 * k + 0.02 * k * id); o.gloss = mix(0.6, 0.15, k); o.soft = 0.2; o.pearl = 0 } },
}
/** Round holes in the flesh, f to a unit, clear of the chambers' walls. */
const pores = (F, q, c, f, r, clear) => { const [a, , id] = cells(...at(F, q, f)); return max((a - r * (0.75 + 0.4 * id)) / f * F.U, clear * F.U - c) }
export const RIND_NAMES = Object.keys(RINDS), PULP_NAMES = Object.keys(PULPS)

/** Single things on the skin that only a rind needs. h: size in units. */
export const RIND_BITS = {
  bubble(D, h, r) { const { m, T } = D, s = h * r.range(0.35, 1.25); m.skin(0.6, 0.9).ink(T.glow2).glow(T.glow2, 0.6 * D.lit); ball(m, [0, s * 0.25, 0], s * 0.22, { nu: 6, nv: 4 }); m.ink(T.blend(T.glow, T.pale, 0.4)).skin(0.85, 1, 0.45).glow(T.glow, 0.08); ball(m, [0, s * 0.35, 0], s, { nu: D.k(11, 6), nv: D.k(8, 4), glass: true }) },
  rosette(D, h, r) { const { m, T } = D, s = h * r.range(0.75, 1.15), paint = t => m.ink(T.blend(T.night, T.accent, smooth(0.05, 0.75, t)), 0.6 + 0.4 * t).skin(0.4, 0.8, 0.1).glow(T.glow2, 0.55 * smooth(0.72, 1, t) * D.lit); m.ink(T.pith).skin(0.9, 0.05).glow(); ball(m, [0, 0, 0], s * 0.13, { nu: D.k(7, 5), nv: 4, tall: 0.6 }); fang(m, s * 0.055, s, { sides: D.k(5, 3), rows: D.k(5, 3), curl: r.range(-0.35, 0.35), paint }); const n = D.k(5, 2) - (D.k(10, 1) < 5 ? 2 : 0), a0 = r.range(0, 6); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, f = { ...m.f }, W = v => [0, 1, 2].map(e => f.x[e] * v[0] + f.y[e] * v[1] + f.z[e] * v[2]), d = r.range(0.25, 0.6), l = hypot(1, d); m.f = { o: f.o, y: W([cos(a) / l, d / l, sin(a) / l]), x: W([-cos(a) * d / l, 1 / l, -sin(a) * d / l]), z: W([sin(a), 0, -cos(a)]) }; fang(m, s * 0.032, s * r.range(0.32, 0.55), { sides: D.k(4, 3), rows: 3, curl: 0.3, paint }); m.f = f } },
  barnacle(D, h, r) { const { m, T } = D, s = h * r.range(0.6, 1.3), n = D.k(10, 6), c = [0.74, 0.7, 0.62]; cord(m, [[0, -0.2 * s, 0], [0, 0.4 * s, 0], [0, 0.85 * s, 0]], t => s * (1 - 0.55 * t), { sides: n, round: false, bump: (t, a) => 1 + 0.14 * cos(a * 5), paint: (t, a) => m.ink(T.blend(T.dust, c, 0.3 + 0.7 * t), 0.6 + 0.4 * t).skin(0.1, 0.15).glow() }); m.ink(T.night).glow(T.glow2, 0.75 * D.lit).skin(0.4, 0.8); ball(m, [0, 0.8 * s, 0], s * 0.36, { nu: n, nv: 5, tall: 0.45 }) },
  grain(D, h, r) { const { m, T } = D, s = h * r.range(0.5, 1.3), a = r.range(0, 6); crystal(m, s * 0.42, s, { spinBy: a, sides: 5, lean: [r.range(-0.5, 0.5), r.range(-0.5, 0.5)], paint: (t, f) => m.ink(T.blend([0.62, 0.58, 0.5], T.glow, 0.25 + 0.4 * abs(sin(f * 2 + a)))).skin(0.4, 0.9, 0.2).glow(T.glow, 0.2 * (1 - t) * D.lit) }) },
  /** A tuft of crystals out of one root, the tallest in the middle. */
  cluster(D, h, r) { const { m, T } = D, n = r.int(5, 9), c = r.chance(0.5) ? T.glow : T.glow2; for (let i = 0; i < n; i++) { const a = i * 2.4 + r.next(), k = Math.sqrt(i / n), s = h * r.range(0.75, 1.1) * (1 - 0.68 * k), w = s * r.range(0.13, 0.2), f = { ...m.f }, l = [cos(a) * k * 0.95, 1, sin(a) * k * 0.95], q = hypot(...l), d = l.map(v => v / q), W = v => [0, 1, 2].map(e => f.x[e] * v[0] + f.y[e] * v[1] + f.z[e] * v[2]), y = W(d), x0 = W([d[1], -d[0], 0]), xl = hypot(...x0) || 1, x = x0.map(v => v / xl), o = [0, 1, 2].map(e => f.o[e] + (f.x[e] * cos(a) + f.z[e] * sin(a)) * k * h * 0.16 * m.k); m.f = { o, x, y, z: [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]] }; crystal(m, w, s, { spinBy: a, sides: 6, point: 0.26, paint: (t, e) => m.ink(T.blend(T.ink(c, 0.25 + 0.6 * abs(sin(e * 2.2 + a))), T.white, 0.5 * t * t)).skin(0.55, 1, 0.3).glow(c, (0.5 * (1 - t) ** 2 + 0.03) * D.lit) }); m.f = f } },
}

/** Plates laid on the skin as one surface of their own, so the knife goes through them as it goes through the skin.
 *  SHELLS.name(F, S, detail, r): write into the Soup S, in fruit space as it is (bent). thin: drawn from both sides. */
const sheet = (S, P, nu, nv, ink) => { // a grid of points with normals from itself: P[j][i]
  const at = (i, j) => P[clamp(j, 0, nv)][clamp(i, 0, nu)], base = S.n, o = sheet.o; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = hypot(...n); n = l > 1e-12 ? n.map(v => v / l) : at(i, j).n; ink(i / nu * 2 - 1, j / nv, o); S.put(...at(i, j), ...n, o) }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = c - 1; S.tris.push(a, b, c, a, c, d) }
  return base
}
/** A point h above the skin at u, t, and the way out there. */
const over = (F, u, t, h) => { const { shape } = F, e = 0.004, p = shape.at(u, t, 1, 0), a = shape.at(u + e, t, 1, 0), b = shape.at(u - e, t, 1, 0), c = shape.at(u, min(1, t + e), 1, 0), d = shape.at(u, max(0, t - e), 1, 0), x = [0, 1, 2].map(i => a[i] - b[i]), y = [0, 1, 2].map(i => c[i] - d[i]); let n = [y[1] * x[2] - y[2] * x[1], y[2] * x[0] - y[0] * x[2], y[0] * x[1] - y[1] * x[0]]; const l = hypot(...n) || 1; n = n.map(v => v / l); const w = shape.bow(p.map((v, i) => v + n[i] * h)); w.n = shape.turn(p, n); return w }
sheet.o = new Paint()
export const SHELLS = {
  scale(F, S, detail, r) {
    const { shape, T, U } = F, n = max(11, min(22, round(5.6 * shape.rMax / (0.31 * U)))), nu = detail > 0.6 ? 6 : detail > 0.3 ? 4 : 2, nv = detail > 0.6 ? 6 : detail > 0.3 ? 4 : 3, LEN = 64, arc = [0]; for (let i = 0; i < LEN; i++) { const a = shape.at(0, i / LEN, 1, 0), b = shape.at(0, (i + 1) / LEN, 1, 0); arc.push(arc[i] + hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) }
    const total = arc[LEN], tAt = s => { s = clamp(s, 0, total); let k = 0; while (k < LEN - 1 && arc[k + 1] < s) k++; return (k + (s - arc[k]) / (arc[k + 1] - arc[k])) / LEN }, hues = [-34, -17, 0, 14, 28].map(d => [T.ink(T.shift(T.skinB, d), 0.62), T.shift(T.skinB, d)]), gold = T.blend(T.accent, T.skinB, 0.3), o = sheet.o
    // Rows from the foot up, so that each row hangs over the one below it. s is the way along the skin from the foot.
    for (let row = 0, s = 0.05 * U; s < total - 0.035 * U && row < 90; row++) {
      const t = tAt(s), wide = max(0.028 * U, 6.283 * shape.radius(t) / n), long = min(wide * 1.45, 0.62 * U)
      for (let i = 0; i < n; i++) {
        const u = frac((i + (row % 2) * 0.5) / n + 1), c = shape.at(u, t, 1, 0), k = c.map(v => v / U), mark = 1.5 * fbm(k[0] * 2.3 + F.seed, k[1] * 2.7, k[2] * 2.3, 2) + 0.07 * noise(row * 3.1, i * 2.7, 1), luck = r.next(), lifted = luck > 0.965 ? 2.8 : 1; const tilt = r.range(-0.05, 0.05), size = r.range(0.95, 1.07), worn = r.range(0.5, 1); if (luck < 0.022 && wide > 0.1 * U) continue
        const hue = hues[clamp(floor(2.5 + 5 * noise(k[0] * 0.9 + 7, k[1] * 0.9, k[2] * 0.9 + F.seed)), 0, 4)], dark = mark > 0.13, ring = !dark && mark > 0.02, mid = dark ? T.blend(T.night, T.skinA, 0.55 + 0.3 * r.next()) : ring ? T.ink(gold, 0.6 + 0.2 * r.next()) : T.blend(hue[0], hue[1], 0.15 + 0.6 * r.next()), root = T.blend(T.night, mid, 0.12), rim = T.blend(mid, T.pale, dark ? 0.3 : 0.6), L = long * size, half = wide * 0.56 * size, raise = L * 0.17 * lifted
        const down = j => 1 - (1 - j / nv) ** 1.7, across = a => { const x = a / nu * 2 - 1; return x * (1.32 - 0.32 * x * x) } // more points where the edge is
        const w = v => half * (1 - (0.985 * v) ** 3.4) ** 0.62 * (0.82 + 0.18 * smooth(0, 0.35, v)), high = (x, v) => 0.012 * U + L * (0.02 + 0.055 * (1 - x * x) + 0.075 * bell(x / 0.14) * (1 - 0.6 * v)) * smooth(0, 0.3, v) + raise * v ** 1.8 * (0.75 + 0.25 * x * x), put = (x, v, h) => { const tt = tAt(s + L * 0.42 - L * v), q = w(v) * x + tilt * L * v, rr = max(0.02 * U, shape.radius(tt)); return over(F, u + q / rr / 6.283, clamp(tt, 0.002, 0.998), h) }
        const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, a) => { const v = down(j), x = across(a); return put(x, v, high(x, v)) }))
        const face = (x, v, o) => { const e = max(smooth(0.86, 1, abs(x)) * smooth(0.4, 0.7, v), smooth(0.93, 1, v)), keel = bell(x / 0.13), grain = 0.5 + 0.5 * sin(x * 21); o.set(T.blend(root, mid, smooth(0.24, 0.8, v) * (0.8 + 0.2 * grain)), 0.12, 0.48).to(rim, 0.7 * e * worn).to(dark ? T.skinB : T.skinC, 0.45 * keel * smooth(0.4, 0.9, v) * (1 - e)); o.ao = mix(0.3, 1, smooth(0.15, 0.6, v)); o.pearl = 0.5 * e; o.along = 0.5; if (lifted > 1) o.glow(T.glow, 0.35 * smooth(0.85, 1, v)) }
        sheet(S, P, nu, nv, (x, v, o) => face(x * (1.32 - 0.32 * x * x), 1 - (1 - v) ** 1.7, o))
        // The rim: a thin bright edge, then the dark under it.
        const edge = [...Array.from({ length: nv }, (_, j) => [0, j + 1]).filter(e => e[1] > nv * 0.3), ...Array.from({ length: nu - 1 }, (_, a) => [a + 1, nv]), ...Array.from({ length: nv }, (_, j) => [nu, nv - j]).filter(e => e[1] > nv * 0.3)], thick = L * 0.055, b = S.n
        for (const [a, j] of edge) { const p = P[j][a], v = down(j), x = across(a), N = p.n, m = P[j][round(nu / 2)], up = P[max(0, j - 2)][round(nu / 2)]; let d = [0, 1, 2].map(c => p[c] - m[c] * 0.5 - up[c] * 0.5); const dn = d[0] * N[0] + d[1] * N[1] + d[2] * N[2]; d = d.map((q, c) => q - N[c] * dn); const l = hypot(...d) || 1; d = d.map(q => q / l); o.set(rim, 0.2, 0.8); o.pearl = 0.4; o.ao = 0.9; S.put(...p, ...d, o); o.set(root, 0.1, 0.3); o.ao = 0.2; if (lifted > 1) o.glow(T.glow, 0.5); const drop = min(high(x, v), thick + 0.35 * high(x, v)); S.put(...p.map((q, c) => q - N[c] * drop - d[c] * thick * 0.4), ...d, o) }
        for (let e = 0; e < edge.length - 1 && detail > 0.25; e++) { const a = b + e * 2; S.tris.push(a, a + 3, a + 1, a, a + 2, a + 3) }
      }
      s += max(0.02 * U, wide * 0.56)
    }
  },
  strip(F, S, detail, r) {
    const { shape, T, U } = F, count = round(330 * max(0.3, min(1, detail))), nu = detail > 0.5 ? 6 : 4, nv = detail > 0.5 ? 10 : 6, warm = T.blend([0.2, 0.085, 0.04], T.skinB, 0.22), old = T.blend(T.cork, T.dust, 0.6), pale = [0.62, 0.52, 0.38]
    for (let i = 0; i < count; i++) {
      const layer = i / count, u = r.next(), top = r.range(0.22, 0.98), long = r.range(0.16, 0.5) * (1 - 0.3 * layer), t1 = top, t0 = max(0.02, top - long), half = U * r.range(0.02, 0.085) * (1 - 0.3 * layer), base = 0.024 + 0.036 * layer, seed = r.range(0, 90), sideCurl = r.range(-1, 1), loose = r.chance(0.16) ? r.range(0.08, 0.22) : r.range(0.005, 0.035), upEnd = r.chance(0.12) ? r.range(0.04, 0.11) : 0.004, slant = r.range(-0.04, 0.04), tone = T.blend(r.chance(0.35) ? warm : old, pale, r.range(0, 0.5)), dark = r.range(0.55, 1)
      const P = Array.from({ length: nv + 1 }, (_, j) => Array.from({ length: nu + 1 }, (_, a) => { const v = j / nv, x = a / nu * 2 - 1, frayed = noise(x * 4 + seed, 1, 2) * 0.09 + (a % 2 ? 0.025 : -0.025), tt = mix(t1 + frayed * long, t0 - frayed * long * 1.6, v), torn = 1 + 0.32 * noise(v * 7 + seed, x > 0 ? 3 : 9, 4), taper = 0.55 + 0.45 * smooth(0, 0.22, v) * smooth(1, 0.75, v), rr = max(0.03 * U, shape.radius(clamp(tt))), fibre = 0.006 * (a % 2 ? 1 : -1) + 0.012 * noise(x * 5 + seed, v * 2, 5), lift = base + fibre + loose * smooth(0.55, 1, v) ** 2 + upEnd * smooth(0.25, 0, v) ** 2 + 0.03 * max(0, x * sideCurl) ** 3; return over(F, u + (half * x * torn * taper + slant * U * v + loose * 0.35 * U * smooth(0.6, 1, v) * sideCurl) / rr / 6.283, clamp(tt, 0.004, 0.996), lift * U) }))
      sheet(S, P, nu, nv, (x, v, o) => { const g = noise(x * 6 + seed, v * 3, 7), f = abs(round((x + 1) / 2 * nu) % 2), e = max(smooth(0.8, 1, abs(x)), smooth(0.86, 1, abs(2 * v - 1))); o.set(tone, 0.3, 0.06).light((0.62 + 0.38 * dark) * (f ? 1.12 : 0.72) * (1 + 0.55 * g)).to(pale, 0.55 * e).to(T.night, 0.35 * smooth(0.25, 0, v)); if (v > 0.8 && loose > 0.1) o.to(T.glow, 0.22 * smooth(0.8, 1, v)); o.ao = mix(0.55, 1, smooth(0, 0.5, layer + 0.5 * v)); o.along = 0.5 })
    }
  },
}
SHELLS.strip.thin = true
export const shellOf = (F, name, detail, r) => { const S = new Soup(4096); SHELLS[name](F, S, detail, r); return S }
export { clamp, hypot }
