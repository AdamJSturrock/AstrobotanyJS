// What a larder fruit is made of: thirteen skins and eleven kinds of flesh, each its own relief, light and gloss, and where it matters
// its own geometry (fur, spines, sagging coats, strings, pores). Any fruit can wear any of them. To add one:
//
//   RINDS.name = {
//     keep           how much of the kind's own relief stays (1)          relief: [...] more of it (PATTERN in larder-skins.js)
//     paint(F, q, o, k)  over the kind's own paint; k is the height of the rind's own relief here, 0 hollow .. 1 crest
//     bits: [...]    thorns, hair, beads (bitsOf)                         fuzz: { n, h, w, rows, lie } a pelt of thin blades
//     clear: true    the skin is see-through: an uncut fruit then shows what is in it
//     coat: { thick, drip }   a clear layer that sags over it }
//   PULPS.name = {
//     paint(F, q, o)     over what the inside painted on a cut face: colour, o.h relief, gloss, soft
//     cavity(F, q, c)    more empty space (pores); c is the distance to the inside's own
//     clear: true        no flesh at all but jelly: everything hangs in it
//     tufts: { n, draw(D, r) }   things standing on the cut face     strings: true  it stretches between the pieces }
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { ball, blade, cord, crystal } from './larder-things.js'

const { abs, sin, cos, min, max, floor, PI, hypot } = Math, frac = x => x - floor(x), bell = x => Math.exp(-x * x)
export const RINDS = {
  /** Polished, tight, one sharp highlight. */
  wax: { keep: 0.8, paint(F, q, o) { o.gloss = 1; o.soft = 0.35; o.to(F.T.skinC, 0.12) } },
  /** Peach down: a short dense nap, pale at its tips, no shine at all. */
  velvet: { keep: 0.5, fuzz: { n: 21000, h: 0.075, w: 0.014, rows: 1, lie: 0.55 }, paint(F, q, o) { o.set(F.T.skinA, 0.9, 0).to(F.T.skinB, 0.5) } },
  /** Long silk, combed down from the crown. */
  fur: { keep: 0.35, fuzz: { n: 5200, h: 0.34, w: 0.017, rows: 4, lie: 1.05 }, paint(F, q, o) { o.gloss = 0.1; o.soft = 0.6; o.to(F.T.skinA, 0.7) } },
  /** Spines in rosettes, each on its own pale cushion. */
  spines: { keep: 0.5, relief: [{ kind: 'warts', f: 3.8, h: 0.045 }], bits: [{ kind: 'thorn', n: 190, h: 0.3, w: 0.075, curl: 0.12, lit: 0.5 }], paint(F, q, o, k) { o.to(F.T.accent, 0.55 * smooth(0.5, 1, k)); o.gloss = 0.5 } },
  /** Blown glass. */
  glass: { keep: 0.55, clear: true, paint(F, q, o) { const e = o.ao; o.to(F.T.glow, 0.35).to(F.T.pale, 0.2); o.soft = 0.97; o.gloss = 1; o.pearl = 0.3; o.ao = 1; o.ga = 0.05 + 0.25 * (1 - e) } },
  /** Old hide, cracked down to the flesh. */
  leather: { keep: 0.45, relief: [{ kind: 'plates', f: 4.6, h: 0.055, w: 0.13 }, { kind: 'folds', f: 9, h: 0.012 }], paint(F, q, o, k) { const n = noise(q.x * 14 / F.U, q.y * 14 / F.U, q.z * 14 / F.U); o.to(F.T.cork, 0.45).light(0.85 + 0.35 * n).to(F.T.flesh, smooth(0.28, 0.02, k)).glow(F.T.glow, 0.35 * smooth(0.18, 0, k)); o.gloss = 0.12; o.soft = 0.15; o.pearl = 0 } },
  /** Under a thick clear slime that slides and drips. */
  slime: { keep: 0.8, coat: { thick: 0.045, drip: 16 }, paint(F, q, o) { o.gloss = 1; o.light(0.8) } },
  /** Small keeled scales in two colours, like a snake's. */
  scales: { keep: 0.4, relief: [{ kind: 'scales', n: 20, rows: 25, h: 0.055 }], paint(F, q, o, k) { const d = abs(frac(q.u * 5 + q.t * 0.6) - 0.5) + abs(frac(q.t * 5) - 0.5), z = smooth(0.42, 0.5, d); o.set(F.T.blend(F.T.skinB, F.T.accent, 0.75 * z), 0.2, 0.75).to(F.T.skinA, 0.8 * smooth(0.45, 0.05, k)).to(F.T.skinC, 0.4 * smooth(0.6, 1, k)); o.ao = mix(0.45, 1, k); o.pearl = 0.2 } },
  /** A beetle's back: metal that turns through its colours. */
  beetle: { keep: 0.5, relief: [{ kind: 'ribs', n: 44, h: 0.012, sharp: 1.2 }], paint(F, q, o, k) { const w = 0.5 + 0.5 * sin(q.t * 7 + 2.4 * noise(q.x * 2 / F.U, q.y * 2 / F.U, q.z * 2 / F.U)); o.set(F.T.blend(F.T.skinA, F.T.skinB, 0.4 + 0.6 * k), 0.05, 1).to(F.T.shift(F.T.skinB, 70), 0.75 * w).to(F.T.shift(F.T.skinC, -60), 0.6 * smooth(0.75, 1, 1 - w)); o.pearl = 1; o.ga = 0 } },
  /** A wet membrane with the light behind it, and its vessels standing out. */
  membrane: { keep: 0.6, clear: true, relief: [], vessels: 0.03, paint(F, q, o) { const v = vessels(F, q.x, q.y, q.z); o.to(F.T.flesh, 0.35).to(F.T.skinA, 0.3).to(F.T.vein, 0.9 * v); o.soft = mix(0.66, 0.15, v); o.gloss = 0.9; o.pearl = 0.15; o.ga = 0.03 + 0.4 * v; o.gr = F.T.glow[0]; o.gg = F.T.glow[1]; o.gb = F.T.glow[2]; o.ao = 1 } },
  /** Crusted with lime, crystals and barnacles. */
  mineral: { keep: 0.7, relief: [{ kind: 'warts', f: 6.5, h: 0.035, size: 0.55 }], bits: [{ kind: 'barnacle', n: 64, h: 0.085 }, { kind: 'grain', n: 110, h: 0.075 }], paint(F, q, o, k) { const n = fbm(q.x * 5 / F.U + 3, q.y * 5 / F.U, q.z * 5 / F.U, 3), c = smooth(-0.15, 0.3, n + 0.3 * k - 0.1); o.to([0.62, 0.58, 0.5], 0.75 * c); o.gloss = 0.1; o.soft = 0.1; o.ga *= 1 - c; o.pearl = 0 } },
  /** Blistered all over with clear bubbles. */
  bubbles: { keep: 0.6, relief: [{ kind: 'warts', f: 5, h: 0.05, size: 0.5 }], bits: [{ kind: 'bubble', n: 230, h: 0.075 }], paint(F, q, o, k) { o.gloss = 1; o.soft = 0.8; o.to(F.T.vein, 0.5 * k).glow(F.T.glow, 0.25 * k) } },
  /** A dry husk that splits and peels back from something brighter. */
  bark: { keep: 0.35, relief: [{ kind: 'bark', n: 17, h: 0.075 }], bits: [{ kind: 'peel', n: 26, h: 0.5 }], paint(F, q, o, k) { const n = noise(q.u * 60, q.t * 7, 2); o.set(F.T.blend(F.T.cork, F.T.dust, 0.25 + 0.4 * k + 0.35 * n), 0.1, 0.06).to(F.T.skinA, 0.35).to(F.T.night, 0.7 * smooth(0.4, 0.05, k)).glow(F.T.glow, 0.45 * smooth(0.14, 0, k)); o.ao = mix(0.4, 1, k); o.pearl = 0 } },
}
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
  barnacle(D, h, r) { const { m, T } = D, s = h * r.range(0.6, 1.3), n = D.k(10, 6), c = [0.74, 0.7, 0.62]; cord(m, [[0, -0.2 * s, 0], [0, 0.4 * s, 0], [0, 0.85 * s, 0]], t => s * (1 - 0.55 * t), { sides: n, round: false, bump: (t, a) => 1 + 0.14 * cos(a * 5), paint: (t, a) => m.ink(T.blend(T.dust, c, 0.3 + 0.7 * t), 0.6 + 0.4 * t).skin(0.1, 0.15).glow() }); m.ink(T.night).glow(T.glow2, 0.75 * D.lit).skin(0.4, 0.8); ball(m, [0, 0.8 * s, 0], s * 0.36, { nu: n, nv: 5, tall: 0.45 }) },
  grain(D, h, r) { const { m, T } = D, s = h * r.range(0.5, 1.3), a = r.range(0, 6); crystal(m, s * 0.42, s, { spinBy: a, sides: 5, lean: [r.range(-0.5, 0.5), r.range(-0.5, 0.5)], paint: (t, f) => m.ink(T.blend([0.62, 0.58, 0.5], T.glow, 0.25 + 0.4 * abs(sin(f * 2 + a)))).skin(0.4, 0.9, 0.2).glow(T.glow, 0.2 * (1 - t) * D.lit) }) },
  peel(D, h, r) { const { m, T } = D, L = h * r.range(0.55, 1.15); D.turn([0, -1, 0], () => blade(m, L, L * r.range(0.15, 0.26), { nu: 4, nv: D.k(9, 5), curl: -r.range(0.9, 2.4), cup: 0.5, wave: 0.4, tooth: 0.05, point: 0.7, paint: (t, s) => m.ink(T.blend(T.blend(T.cork, T.skinA, 0.3), T.dust, 0.25 + 0.5 * t + 0.25 * abs(s)), 0.6 + 0.4 * t).skin(0.4, 0.05).glow(T.glow, 0.2 * bell(t / 0.12) * D.lit).flex(0.02 * L, t, 0.2) })); m.flex(0) },
}
export { clamp, hypot }
