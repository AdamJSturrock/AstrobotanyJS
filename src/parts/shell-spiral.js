// Sea shells that wind: turrets, cones, conches, harps, murexes, pagodas, staircases, suns, ears and shells that grow shells.
import { add, blend, clamp, cross, dot, fbm, grid, len, mad, merge, mix, MOUTHS, mul, nacreOf, noise, norm, pearl, rotate, Shell, smooth, spine, sub, TAU, tune, whorls } from './shell-core.js'
import { band, coat, dyes } from './shell-coat.js'
import { cords, drops, dyeOf, flames, fronts, script, tents, zigzag } from './shell-pigment.js'

/** Rows and columns. Large grids are kept coarse: the mesh is made finer by itself where a colour ends (refine() in shell-core.js). */
const K = (ctx, n) => ctx.k(n > 70 ? n * 0.76 : n, 8)
/** Pigment only on the outside of the wall. */
export const out = f => (t, v, w) => w > 0.001 ? -1 : f(t, v)
/** The brush for spines: the colour of the shell at the foot, their own at the tip, a little light in the point. */
export const spines = (ctx, foot, tip, { lit = 0.35, gloss = 0.6, soft = 0.2, from = 0.1 } = {}) => q => { const u = q.u, c = blend(foot, tip, smooth(from, 0.8, u)), v = 0.86 + 0.14 * Math.cos(q.v * TAU * 3); ctx.mesh.flex(0, u, 0); ctx.mesh.ink([c[0] * v, c[1] * v, c[2] * v], q.ao).skin(soft, gloss, 0).glow(ctx.pal.glow, lit * u * u * ctx.lit * (ctx.g.glow ?? 0.6)) }

/** Steepleshells: tall turrets that hum light up their seam. */
export function steeple(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, grow = mix(1.3, 1.23, smooth(8, 13, turns)), nr = Math.round(mix(0, 15, g.ribs)), knob = rng.range(0.6, 1.2), P = dyeOf(ctx, turns * 1.5) ?? fronts(ctx.fork('dye').rng, { long: turns * 1.5, speed: 1, calm: 0.3, line: 0.021, turnBack: 0.4 })
  const sh = whorls({ by: ctx.by, turns, grow, drop: 6.6, off: 0.84, mouth: MOUTHS.egg({ tall: 1.06, tip: 0.05, top: -0.05 }), wall: 0.09, inner: 1, nt: K(ctx, 820), nv: K(ctx, 92), even: 0.35, innerRows: 0.1,
    swell: (t, v, th) => { const r = nr ? (0.5 + 0.5 * Math.cos(th * nr + 1.2 * Math.sin(v * 5))) ** 2 : 0; return r * 0.2 * smooth(0.24, 0.45, v) * smooth(0.86, 0.62, v) * (1 + knob * band(v, 0.62, 0.05)) + 0.03 * Math.cos(v * TAU * 9) * smooth(0.2, 0.35, v) * smooth(0.9, 0.7, v) },
    flare: (t, v) => { const e = smooth(1 - 0.35 / turns, 1, t) ** 2 * g.flare; return [e * 0.6 * band(v, 0.45, 0.2), -e * 0.7 * band(v, 0.25, 0.12), 0] } })
  S.add(sh, coat(ctx, { ground: q => blend(D.skin, D.bone, 0.15 + 0.6 * smooth(0.4, 0.8, q.v)), marks: [[1, D.dye]], hum: q => band(q.v, 0.7, 0.02) * 1.4 + 0.22 * band(q.v, 0.7, 0.07), throat: 1.2, high: 0.2 }), { fields: [out(P)] })
  S.stand({ yaw: 0.35, tilt: -0.12, roll: rng.range(0.06, 0.16) }).write()
}

/** Tentcloth cones. */
export function tentcone(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, wide = rng.range(0.92, 1.12), dye = ctx.fork('dye').rng, two = dye.range(0.3, 0.45), tent = tents(dye, { long: 3, size: [0.028, 0.11], fill: 1.25, bands: v => 0.2 + band(v, two, 0.06) + band(v, 0.1, 0.05) + band(v, 0.57, 0.04) }), P = (t, v) => { const x = 1 - (1 - t) * turns / 2; return tent(x - Math.floor(x - 1e-6), v) }, Z = zigzag(dye, { long: turns * 1.5, n: 19, teeth: 3.2, deep: 0.05, line: 0.0068 }), alt = dyeOf(ctx, turns * 1.5)
  // A cone's whorls hide all but their shoulders, so the outside is one wall from shoulder to foot.
  const mouth = v => v <= 0.62 ? [mix(-0.9, 1, (v / 0.62) ** 0.86) * wide * 0.62 + 0.05 * Math.sin(v / 0.62 * Math.PI), mix(-2.9, 0, (v / 0.62) ** 0.98)] : [mix(1, -0.9, (v - 0.62) / 0.38) * wide * 0.62, Math.sin((v - 0.62) / 0.38 * Math.PI) * 0.1 + (v - 0.62) * 0.55]
  const sh = whorls({ by: ctx.by, turns, grow: 1.17, drop: 0.55, off: 0.6 * wide, mouth, wall: 0.06, inner: 0.5, nt: K(ctx, 205), nv: K(ctx, 102), even: 0.6, dense: t => t > 1 - 1.12 / turns ? 6 : 1, innerRows: 0.08, spread: k => Array.from({ length: k + 1 }, (_, i) => { const x = i / k; return x < 0.86 ? x / 0.86 * 0.64 : 0.64 + (x - 0.86) / 0.14 * 0.36 }), swell: (t, v, th) => 0.004 * Math.cos(v * TAU * 40) + (0.02 + 0.09 * g.ribs) * band(v, 0.62, 0.02) * (0.5 + 0.5 * Math.cos(th * 15)) })
  S.add(sh, coat(ctx, { ground: q => blend(D.warm, D.skin, 0.45 + 0.5 * noise(q.u * 60, q.v * 6, 2)), marks: [[1, D.dye], [2, blend(D.dye, D.warm, 0.12)], [4, blend(D.bone, [1, 1, 1], 0.15)]], lines: 0.22, gloss: 0.95, throat: 1.8 }), { fields: alt ? [out(alt)] : [out(Z), out((t, v) => P(t, v) + 0.0105), out(P)] })
  S.stand({ yaw: 0.5, tilt: -0.25, roll: -1.02 }).write()
}

/** Dawn conches: a great flared wing. */
export function conch(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, kn = ctx.by?.knobs ?? rng.int(7, 9), F = dyeOf(ctx, turns * 1.5) ?? flames(ctx.fork('dye').rng, { long: turns * 1.5, n: 5, width: 0.4, wave: 0.7, tail: 1.1 })
  const knobs = th => (0.5 + 0.5 * Math.cos(th * kn)) ** 3
  const sh = whorls({ by: ctx.by, turns, grow: 1.95, drop: 1.5, off: 0.62, mouth: MOUTHS.egg({ tall: 1.75, tip: 0.45, top: 0.15, keel: 0.1, at: 0.64 }), wall: (t, v) => 0.055 + 0.07 * smooth(0.97, 1, t), inner: 0.75, bead: 0.9, nt: K(ctx, 400), nv: K(ctx, 150), dense: t => 1 + 2.4 * smooth(1 - 0.35 / turns, 1, t), innerRows: 0.36,
    swell: (t, v, th) => (0.14 + 0.6 * g.spines) * knobs(th) * band(v, 0.655, 0.05) * smooth(1, 1 - 0.12 / turns, t) + 0.018 * Math.cos(v * TAU * 26) + 0.05 * g.ribs * Math.cos(th * kn * 3) * band(v, 0.5, 0.2),
    flare: (t, v) => { const e = smooth(1 - 0.21 / turns, 1, t), k = e ** 2.4 * (0.3 + g.flare * 0.95) * (ctx.by?.lip ?? 1), w = smooth(0.24, 0.42, v) * smooth(0.86, 0.7, v), wav = 1 + 0.08 * Math.sin(v * 34) * e; return [k * w * 1.35 * wav, k * (band(v, 0.7, 0.08) * 1.05 - band(v, 0.27, 0.08) * 0.55), -k * w * 0.5 + e * e * 0.12 * Math.sin(v * 25) * w] } })
  const flesh = tune(D.flesh, 0.04, 1.2), far = blend(D.warm, ctx.pal.glow2, 0.35)
  S.add(sh, coat(ctx, { ground: q => blend(D.bone, D.skin, 0.12 + 0.35 * band(q.v, 0.45, 0.25)), marks: [[1, blend(D.warm, D.dye, 0.35)]], lines: 0.4, throat: 0.8, lip: blend(D.bone, flesh, 0.35), inside: q => { const d = q.w - 1; return blend(blend(D.bone, flesh, smooth(0.0, 0.16, d) * (0.8 + 0.2 * noise(q.v * 30, d * 6, 1))), far, smooth(0.2, 0.6, d) * 0.8) } }), { fields: [out(F)] })
  S.stand({ yaw: -0.2, tilt: -0.28, roll: 0.5 }).write()
}

/** Harps: broad ribs like strings, and a script written between them. */
export function harp(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = Math.round(mix(9, 15, g.ribs) * (ctx.by?.many ?? 1)), dye = ctx.fork('dye').rng, Z = dyeOf(ctx, turns * 1.9) ?? zigzag(dye, { long: turns * 1.9, n: 12, teeth: 3.4, deep: 0.1, line: 0.0125, sharp: 0.3 }), C = script(dye, { long: turns * 1.6, n: 34, line: 0.27, wander: 0.5 })
  const rib = th => { const f = Math.abs((th * n / TAU % 1 + 1.5) % 1 - 0.5); return smooth(0.17, 0.04, f) }
  const sh = whorls({ by: ctx.by, turns, grow: 2.15, drop: 1.05, off: 0.62, mouth: MOUTHS.egg({ tall: 1.62, tip: 0.38, top: 0.1, keel: 0.06, at: 0.66 }), wall: 0.05, inner: 0.7, nt: K(ctx, 370), nv: K(ctx, 108), innerRows: 0.18, even: 0.9,
    swell: (t, v, th) => { const r = rib(th); return r * (0.11 + 0.1 * band(v, 0.655, 0.025)) * smooth(0.18, 0.3, v) * smooth(0.95, 0.75, v) + 0.006 * Math.cos(v * TAU * 40) },
    flare: (t, v) => { const e = smooth(1 - 0.12 / turns, 1, t) ** 2; return [e * (0.1 + 0.5 * g.flare) * smooth(0.25, 0.45, v) * smooth(0.85, 0.65, v), 0, 0] } })
  S.add(sh, coat(ctx, { ground: q => { const r = smooth(0.03, 0.08, q.x); return blend(blend(D.skin, D.bone, 0.12 + 0.2 * Math.sin(q.v * 40)), blend(D.bone, [1, 1, 1], 0.2), r) }, marks: [[1, D.dye], [2, tune(D.warm, -0.04, 1.3)]], lines: 0.25, gloss: 0.95, wear: 0.15, high: 0.2, throat: 1.1, hum: q => 0.35 * band(q.x, 0.13, 0.03) }), { fields: [(t, v, w) => w > 0.001 ? -1 : Math.min(Z(t, v), (0.12 - rib(TAU * turns * (t - 1))) * 0.2), (t, v, w) => w > 0.001 ? -1 : Math.min(C(t, v), (rib(TAU * turns * (t - 1)) - 0.45) * 0.1)] })
  S.stand({ yaw: 0.75, tilt: -0.22, roll: 0.42 }).write()
}

/** Combshells: three rows of long curved teeth and a canal like a sword. */
export function comb(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, canal = rng.range(3.4, 4.6) * (ctx.by?.canal ?? 1), rowsOf = ctx.by?.combs ?? 3, C = dyeOf(ctx, turns * 1.4) ?? cords(ctx.fork('dye').rng, { long: turns * 1.4, n: 13, width: 0.34, dash: 0.35, beat: 2 }), egg = MOUTHS.egg({ tall: 1.12, tip: 0.2, top: 0.1, keel: 0.05 })
  const mouth = (v, t) => { const [a, b] = egg(v), k = band(v, 0.25, 0.046) * smooth(1 - 1.1 / turns, 1 - 0.25 / turns, t); return [a * (1 - k * 0.3) - 0.5 * k * 0.5, b - canal * k] }
  const varix = th => (0.5 + 0.5 * Math.cos(th * rowsOf)) ** 14
  const sh = whorls({ by: ctx.by, turns, grow: 1.72, drop: 1.5, off: 0.78, mouth, wall: 0.07, inner: 0.75, nt: K(ctx, 380), nv: K(ctx, 170), innerRows: 0.2, swell: (t, v, th) => varix(th) * 0.16 * smooth(0.98, 0.7, v) + 0.03 * Math.cos(v * TAU * 17) + 0.07 * g.ribs * Math.cos(th * 21) * band(v, 0.5, 0.2) })
  S.add(sh, coat(ctx, { ground: q => blend(D.bone, tune(D.skin, 0, 1.15), 0.5 + 0.35 * band(q.v, 0.62, 0.14)), marks: [[1, blend(D.warm, D.dye, 0.25)]], throat: 1.5, high: 0.16, inside: q => blend(tune(D.flesh, 0, 1.2), D.bone, 0.2 + 0.5 * smooth(0.1, 0.6, q.w - 1)) }), { fields: [(t, v, w) => w > 0.001 || v < 0.33 ? -1 : C(t, v)] })
  const list = [], len0 = mix(1.3, 3.4, g.spines), r = ctx.fork('teeth').rng
  for (let k = 0; k < Math.min(rowsOf * 2 + 1, turns * rowsOf - rowsOf); k++) {
    const t = 1 - k / rowsOf / turns - 0.002, last = k < Math.min(rowsOf, 4), n = last ? 19 : 7
    for (let i = 0; i < n; i++) {
      const v = last ? mix(0.71, 0.268, (i / (n - 1)) ** 0.7) : mix(0.74, 0.46, i / (n - 1)), e = sh.at(t, v), low = last ? i / (n - 1) : 0, d = norm(add(add(mul(e.x, 1), mul(e.y, mix(0.85, -0.12, clamp(low * 2.2)))), mul(e.z, 0.35))), L = len0 * (ctx.by?.reach ?? 1) * e.s * mix(1, 0.62, low) * (last ? 1 : 0.8) * r.range(0.9, 1.1) * (i % 2 ? 0.8 : 1)
      list.push(spine(e.p, d, L, e.s * 0.062 * (ctx.by?.stout ?? 1), { to: norm(add(mul(e.z, 1), [0, 0.35, 0])), side: e.z, curl: ctx.by?.curl ?? 0.75, gutter: 0.5, sides: ctx.sides(9), rows: K(ctx, 14), foot: 1.6 }))
    }
  }
  S.add(merge(list), spines(ctx, blend(D.bone, D.skin, 0.6), D.warm, { lit: 0.8 }))
  S.stand({ yaw: -0.35, tilt: -0.1, roll: 0.62, wide: 0.8 }).write()
}

/** Frondwhelks: every pause in growth put out a crest of curled leaves. */
export function frond(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, C = dyeOf(ctx, turns * 1.4) ?? cords(ctx.fork('dye').rng, { long: turns * 1.4, n: 17, width: 0.42, dash: 0.2 }), egg = MOUTHS.egg({ tall: 1.25, tip: 0.35, top: 0.15 }), per = ctx.by?.combs ?? rng.pick([3, 4])
  const mouth = (v, t) => { const [a, b] = egg(v), k = band(v, 0.25, 0.06) * smooth(1 - 1.1 / turns, 1, t); return [a - 0.15 * k, b - 1.1 * (ctx.by?.canal ?? 1) * k] }
  const sh = whorls({ by: ctx.by, turns, grow: 1.8, drop: 1.45, off: 0.72, mouth, wall: 0.08, inner: 0.7, nt: K(ctx, 360), nv: K(ctx, 130), innerRows: 0.25, swell: (t, v, th) => (0.5 + 0.5 * Math.cos(th * per)) ** 10 * 0.18 * smooth(0.98, 0.7, v) + 0.035 * Math.cos(v * TAU * 17) + 0.09 * g.ribs * Math.cos(th * per * 4) * band(v, 0.52, 0.18) })
  S.add(sh, coat(ctx, { ground: q => blend(D.bone, D.skin, 0.25), marks: [[1, blend(D.dye, D.warm, 0.35)]], throat: 1, high: 0.16, lip: tune(D.flesh, 0, 1.3), inside: q => blend(tune(D.flesh, 0, 1.3), D.bone, smooth(0, 0.7, q.w - 1) * 0.6) }), { fields: [out(C)] })
  const list = [], r = ctx.fork('leaves').rng, L0 = mix(0.55, 1.25, g.spines) * (ctx.by?.reach ?? 1)
  for (let k = 0; k < Math.min(per * 2 + 1, (turns - 1.5) * per); k++) {
    const t = 1 - k / per / turns - 0.002, last = k < per, n = last ? 9 : 4
    for (let i = 0; i < n; i++) { const v = last ? mix(0.72, 0.262, (i / (n - 1)) ** 0.75) : mix(0.7, 0.5, i / (n - 1)), e = sh.at(t, v), low = i / (n - 1), big = i === 0 ? 1.35 : i % 2 ? 0.72 : 1, d = norm(add(add(e.x, mul(e.y, mix(0.9, -0.35, low))), mul(e.z, 0.25))); list.push(spine(e.p, d, L0 * e.s * big * r.range(0.85, 1.1), e.s * 0.115 * big, { to: norm(add(mul(e.z, -0.7), [0, 0.9, 0])), side: e.z, curl: r.range(1.1, 1.9) * (ctx.by?.curl ?? 1), gutter: 0.6, leaf: ctx.by?.leaf ?? 1, frill: 5, seed: r.range(0, 9), sides: ctx.sides(14), rows: K(ctx, 22), foot: 1 })) }
  }
  S.add(merge(list), spines(ctx, blend(D.dye, D.warm, 0.3), tune(D.flesh, 0.05, 1.3), { lit: 0.4, from: 0.02 }))
  S.stand({ yaw: -0.3, tilt: -0.15, roll: 0.28, wide: 0.75 }).write()
}

/** Pagodashells: a frilled roof over every storey. */
export function pagoda(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = ctx.by?.points ?? rng.int(9, 12), roof = mix(0.7, 1.7, g.flare) * (ctx.by?.roof ?? 1), P = drops(ctx.fork('dye').rng, { scale: 5, size: 0.36 }), R = ctx.by?.lift ?? rng.range(0.1, 0.45), alt = dyeOf(ctx, turns * 1.5)
  const point = th => { const f = Math.abs((th * n / TAU % 1 + 1) % 1 - 0.5) * 2; return f ** 1.7 }
  const mouth = v => { const a = TAU * v + Math.PI; return [Math.cos(a) * 0.95, Math.sin(a) * 1.05] }
  // Most columns sit on the roof, which is far wider than the storey under it.
  const spread = k => Array.from({ length: k + 1 }, (_, i) => { const x = i / k; return x < 0.3 ? x / 0.3 * 0.56 : x > 0.85 ? 0.7 + (x - 0.85) / 0.15 * 0.3 : 0.56 + (x - 0.3) / 0.55 * 0.14 })
  const sh = whorls({ by: ctx.by, turns, grow: 1.42, drop: 3.9, off: 0.86, mouth, spread, wall: 0.08, hollow: 0.2, inner: 0.9, nt: K(ctx, 700), nv: K(ctx, 96), innerRows: 0.1, even: 0.5, swell: (t, v, th) => 0.05 * g.ribs * Math.cos(th * n * 3) * smooth(0.3, 0.42, v) * smooth(0.56, 0.5, v),
    flare: (t, v, w) => { const th = TAU * turns * (t - 1), k = band(v, 0.63, 0.026), e = point(th); return [k * roof * (0.62 + (0.25 + 0.5 * g.spines) * e), k * (R + 0.55 * e * g.spines) * roof * 0.55, 0] } })
  S.add(sh, coat(ctx, { ground: q => { const k = band(q.v, 0.63, 0.03), under = q.v < 0.63; return blend(blend(tune(D.skin, -0.06, 1.35), D.bone, 0.22 + 0.5 * smooth(0.2, 0.45, q.v) * smooth(0.56, 0.45, q.v)), under ? tune(D.warm, -0.02, 1.35) : tune(D.deep, 0.04, 1.4), clamp(k * 1.25)) }, marks: [[1, alt ? D.dye : D.bone]], throat: 1.4, hum: q => 0.9 * band(q.v, 0.63, 0.006) + (q.v < 0.6 ? 0.35 * band(q.v, 0.585, 0.02) : 0), wear: 0.1, gloss: 0.7, soft: 0.3 }), { fields: [alt ? (t, v, w) => w > 0.001 || v > 0.6 ? -1 : alt(t, v) : (t, v, w) => w > 0.001 || v < 0.63 || v > 0.8 ? -1 : P(t * turns * 6, v * 8)] })
  S.stand({ yaw: 0.2, tilt: 0.05, roll: 0.04 }).write()
}

/** A flange across a tube: the lip of an earlier day. */
const flange = (sh, t, high, thick, nv, wave = () => 1) => { const E = Array.from({ length: nv + 1 }, (_, i) => sh.at(t, Math.min(i / nv, 0.9999))), c = E[0].o; return grid(5, nv, (u, v, j, i) => { const e = E[i % nv], d = norm(sub(e.p, c)), k = [[-0.1, -1.2], [0.75, -0.75], [1, 0], [0.75, 0.75], [-0.1, 1.2], [-0.1, 1.2]][j]; return mad(mad(e.p, d, high * e.s * k[0] * wave(i / nv)), e.z, thick * e.s * k[1] + high * e.s * 0.35 * Math.max(0, k[0]) * -1) }, { loop: true, flip: true }) }

/** Stairshells: whorls that never touch, held apart by blades. */
export function stair(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = Math.round(mix(8, 13, g.ribs) * (ctx.by?.many ?? 1)), loose = (1 + 0.35 * g.openness) * (ctx.by?.loose ?? 1), blade = ctx.by?.blade ?? 1, C = dyeOf(ctx, turns * 1.6) ?? fronts(ctx.fork('dye').rng, { long: turns * 1.6, calm: 0.5, line: 0.035 })
  const sh = whorls({ by: ctx.by, turns, grow: 1.42, drop: 4.4 * loose, off: 1.28 * loose, mouth: MOUTHS.round(), wall: 0.1, inner: 1, nt: K(ctx, 420), nv: K(ctx, 60), even: 0.3, innerRows: 0.15, swell: () => 0, flare: (t, v) => { const e = smooth(1 - 0.12 / turns, 1, t) ** 2, a = TAU * v + Math.PI; return [Math.cos(a) * e * 0.3 * g.flare, Math.sin(a) * e * 0.3 * g.flare, 0] } })
  S.add(sh, coat(ctx, { ground: q => blend(D.skin, D.deep, 0.2 + 0.6 * smooth(0.6, 0.2, q.v)), marks: [[1, D.dye]], throat: 1.5, hum: q => 0.5 * band(q.v, 0.5, 0.04), gloss: 0.9, soft: 0.35 }), { fields: [out(C)] })
  const L = [], from = Math.max(1, Math.floor(turns * n - 0.5)); for (let k = 0; k < from; k++) { const t = 1 - k / n / turns; if (sh.frame(t).s < 0.05) break; L.push(flange(sh, t, 0.44 * blade, 0.035, K(ctx, 44), v => 1 + 0.55 * band(v, 0.68, 0.05))) }
  S.add(merge(L), q => { const e = band(q.u, 0.4, 0.2); m.flex(0, 0.5, 0).ink(blend(D.bone, [1, 0.97, 0.93], 0.5), q.ao).skin(0.55, 0.85, 0.15).glow(ctx.pal.glow, 0.13 * e * ctx.lit * g.glow) })
  S.stand({ yaw: 0.3, tilt: -0.12, roll: 0.08 }).write()
}

/** Sunshells: a low spire with rays, set up on edge like a sun. */
export function sun(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = ctx.by?.rays ?? rng.int(9, 13), F = dyeOf(ctx, turns * 1.6) ?? flames(ctx.fork('dye').rng, { long: turns * 1.6, n: 4.5, width: 0.42, wave: 0.2, tail: 1.6 }), grow = 1.42
  const mouth = v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a); return [c * 1.1, s * (s > 0 ? 0.62 : 0.42)] }
  const sh = whorls({ by: ctx.by, turns, grow, drop: 1.15, off: 0.98, mouth, wall: 0.07, inner: 0.7, nt: K(ctx, 520), nv: K(ctx, 104), innerRows: 0.12, swell: (t, v, th) => { const b = (0.5 + 0.5 * Math.cos(th * n * 3)) * band(v, 0.6, 0.03) + (0.5 + 0.5 * Math.cos(th * n * 3 + 2)) * band(v, 0.7, 0.03) + (0.5 + 0.5 * Math.cos(th * n * 3 + 4)) * band(v, 0.8, 0.03); return b * (0.05 + 0.09 * g.ribs) + 0.06 * band(v, 0.5, 0.03) } })
  S.add(sh, coat(ctx, { ground: q => blend(tune(D.skin, 0.02, 1.25), D.bone, smooth(0.45, 0.95, q.v) * 0.7), marks: [[1, blend(D.warm, D.dye, 0.3)]], hum: q => 1.2 * band(q.v, 0.655, 0.016) + 0.15 * band(q.v, 0.66, 0.06), throat: 1, high: 0.12, gloss: 0.85 }), { fields: [out(F)] })
  const list = [], r = ctx.fork('rays').rng, L = mix(0.9, 2.5, g.spines) * (ctx.by?.reach ?? 1), fat = ctx.by?.stout ?? 1
  for (let k = 0; k < n * 2; k++) { const t = 1 - (k + 0.35) / n / turns, e = sh.at(t, 0.5), old = k >= n; if (old && k > n * 1.0) break; list.push(spine(e.p, norm(add(e.x, mul(e.z, 0.28))), L * r.range(0.86, 1.12) * (k % 2 ? 0.8 : 1), 0.15 * fat * e.s, { to: e.z, side: [0, 1, 0], curl: ctx.by?.curl ?? 0.5, gutter: 0.55, sides: ctx.sides(12), rows: K(ctx, 18), foot: 1.5 })) }
  S.add(merge(list), spines(ctx, tune(D.skin, 0.02, 1.25), D.bone, { lit: 0.7, from: 0.0, gloss: 0.8 }))
  S.stand({ yaw: 0.28, tilt: 1.22, roll: 0, sunk: 0.05, wide: 0.9 }).write()
}

/** Skylight ears: an open bowl of mother-of-pearl with a row of windows. */
export function ear(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), nac = nacreOf(ctx, 0.5 + 0.9 * g.nacre), turns = 2.6, F = dyeOf(ctx, 5) ?? flames(ctx.fork('dye').rng, { long: 5, n: 4, width: 0.4, wave: 0.8, tail: 1.5 }), n = Math.round(mix(5, 10, g.openness)), at = 0.72, G = ctx.by?.G ?? 10
  const mouth = v => { const a = TAU * v + Math.PI, c = Math.cos(a), s = Math.sin(a); return [c * 1.02, s > 0 ? s * 0.58 : s * 0.05 + 0.02] }
  const spots = Array.from({ length: n }, (_, k) => ({ t: 1 - (0.045 + k * 0.05 * (1 - k * 0.02)) * 2.6 / turns, r: 0.028 * (1 - k * 0.05) }))
  const hole = (t, v) => { let b = -1; for (const h of spots) { const s = G ** (turns * (h.t - 1)), x = (t - h.t) * TAU * turns, y = (v - at) * 5, d = 0.12 - Math.hypot(x, y); if (d > b) b = d } return b }
  // An ear has a roof and no floor: only the part of the mouth above the ground is there.
  const sh = whorls({ by: ctx.by, turns, grow: G, drop: 0.22, off: 1, mouth, wall: 0.045, inner: 1.1, nt: K(ctx, 330), nv: K(ctx, 200), innerRows: 0.7, even: 0.35, through: 0.92, spread: k => Array.from({ length: k + 1 }, (_, i) => mix(0.5, 1, i / k)), swell: (t, v, th) => 0.045 * Math.cos(v * TAU * 30 + 0.7 * Math.sin(th * 3)) * g.ribs * smooth(0.52, 0.6, v) + 0.03 * noise(th * 5, v * 14, 3) + 0.05 * band(v, at, 0.035), flare: (t, v) => { const e = smooth(0.9, 1, t); return [0, 0, e * e * 0.62 * Math.sin(clamp((v - 0.5) * 2) ** 0.8 * Math.PI)] } })
  S.add(sh, coat(ctx, { ground: q => blend(D.warm, D.skin, 0.4 + 0.4 * noise(q.u * 50, q.v * 20, 1)), marks: [[2, blend(D.bone, ctx.pal.glow2, 0.2)]], throat: 0.5, lines: 0.6, gloss: 0.4, along: q => q.v, inside: q => tune(nac(q.p, ctx.height * 0.55, 0.9 * noise(q.u * 60, q.v * 7, 4)), -0.13, 2.1) }), { fields: [(t, v) => hole(t, v), out(F)], drop: 1 })
  S.stand({ yaw: 0, tilt: -1.9, roll: 0, sunk: 0.04, wide: 0.8 }).write()
}

/** Move a sheet into a place on another shell. */
export function moved(s, o, x, y, z, k) { const T = (A, w) => { for (let i = 0; i < A.length; i += 3) { const a = A[i], b = A[i + 1], c = A[i + 2]; for (let e = 0; e < 3; e++) A[i + e] = (w ? o[e] : 0) + (x[e] * a + y[e] * b + z[e] * c) * (w ? k : 1) } }; T(s.P, 1); T(s.N, 0); return s }

/** Motherwhorls: a shell whose knobs grew up. Each one is a horn of the mother's own shell, wound the same way, open and lit. */
export function nest(ctx, m) {
  const { g, rng } = ctx, S = new Shell(ctx, m), D = dyes(ctx), turns = g.whorls, n = ctx.by?.young ?? Math.round(mix(5, 9, g.spines)), kid = ctx.by?.kid ?? 1, dye = ctx.fork('dye').rng, P = dyeOf(ctx, turns * 1.6) ?? fronts(dye, { long: turns * 1.6, calm: 0.13, line: 0.017, speed: 0.8, turnBack: 0.5 }), P2 = zigzag(dye, { long: 6, n: 5, teeth: 1.6, deep: 0.16, line: 0.032 })
  const form = { grow: 1.85, drop: 1.7, off: 0.8, mouth: MOUTHS.egg({ tall: 1.12, tip: 0.2, top: 0.05 }), wall: 0.075 }
  const lip = (N, f) => (t, v) => { const e = smooth(1 - 0.16 / N, 1, t) ** 2 * f, a = TAU * v + Math.PI; return [Math.cos(a) * e, Math.sin(a) * e, 0] }
  const sh = whorls({ by: ctx.by, ...form, turns, inner: 0.7, nt: K(ctx, 330), nv: K(ctx, 130), innerRows: 0.22, swell: (t, v, th) => 0.02 * Math.cos(v * TAU * 22) + 0.05 * g.ribs * Math.cos(th * 24) * band(v, 0.55, 0.2), flare: lip(turns, 0.05 + 0.25 * g.flare) })
  S.add(sh, coat(ctx, { ground: q => blend(D.skin, D.bone, 0.15 + 0.5 * smooth(0.35, 0.8, q.v)), marks: [[1, D.dye]], throat: 1.2 }), { fields: [out(P)] })
  const r = ctx.fork('young').rng
  for (let k = 0; k < n; k++) {
    const t = 1 - (0.2 + k * (ctx.by?.apart ?? 0.137)) / turns, e = sh.at(t, 0.665), size = e.s * kid * mix(0.62, 0.5, k / n) * r.range(0.85, 1.12), N = 3.4
    // The tip is rooted in the shoulder of the mother; the horn winds up and out, and its mouth looks where the light is.
    const y = mul(norm(add(add(mul(e.x, 0.85), mul(e.y, r.range(0.7, 1.15))), mul(e.z, r.range(-0.35, 0.35)))), -1), want = norm(add(e.x, [0, 0.4, 0.5])), z = norm(sub(want, mul(y, dot(want, y)))), x = cross(y, z)
    const d = whorls({ ...form, turns: N, drop: 2.6, off: 0.78, inner: 0.9, nt: K(ctx, n > 9 ? 60 : 84), nv: K(ctx, n > 9 ? 24 : 32), even: 0.7, innerRows: 0.3, swell: (t, v, th) => 0.05 * g.ribs * Math.cos(th * 14), flare: lip(N, 0.25 + 0.45 * g.flare) })
    moved(d, mad(e.p, y, size * 0.45), x, y, z, size); S.add(d, coat(ctx, { ground: q => blend(q.u < 0.5 ? D.skin : D.warm, D.bone, 0.1 + 0.55 * smooth(0.35, 0.85, q.v)), marks: [[1, D.dye]], throat: 1.9, size: ctx.height * 0.3 }), { fields: [out(P2)], plain: true })
  }
  S.stand({ yaw: 0.35, tilt: 0.1, roll: 0.16, wide: 0.8 }).write()
}
