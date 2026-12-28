// What each matter looks like, outside and in. A paint is asked about a point of the loaf before anything bent it, so a cut face always shows
// what was really there, and it may look past the surface: down a honey cell, through glass to the core. TSL, one material a matter.
import * as THREE from 'three/webgpu'
import { noiseBytes } from '../knife/noise.js'
import { abs, attribute, color, cos, dot, exp, float, floor, Fn, fract, If, Loop, max, min, mix, mod, normalize, pow, sin, smoothstep, sqrt, step, texture3D, time, vec2, vec3, vec4 } from 'three/tsl'

/** Noise that repeats, baked once: r soft, g soft in three sizes, b distance to the nearest of scattered points, a a random number per cell. */
let baked = null
export function noiseBlock() {
  if (baked) return baked; const { size: N, data: d } = noiseBytes()
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return baked = t
}
const N = p => texture3D(noiseBlock(), p).level(0), ss = smoothstep, bell = (x, w) => exp(x.div(w).pow(2).negate())
/** A light speck that comes and goes as you move: v the way to the eye, f how many to a metre. */
const glint = (p, v, f, share = 0.03) => { const r = N(p.mul(f)).a, t = fract(r.mul(57).add(dot(v, vec3(3.1, 4.7, 2.3)).mul(2.2))); return step(1 - share, r).mul(pow(t.max(0.0001), 6)) }
/** Colours round a wheel of n, soft where they meet. */
const wheel = (t, list, soft = 0.12) => { const n = list.length; let c = list[0]; const f = fract(t.div(n)).mul(n); for (let i = 1; i <= n; i++) c = mix(c, list[i % n], ss(i - soft, i + soft, f)); return c }
/** Hexagons: [distance to the wall 0..0.5, place in the cell, the cell's own number]. */
const hexes = p => { const r = vec2(1, 1.7320508), h = r.mul(0.5), a = mod(p, r).sub(h), b = mod(p.sub(h), r).sub(h), g = dot(a, a).lessThan(dot(b, b)).select(a, b).toVar(), id = p.sub(g); return [g, id] }, hexEdge = g => { const q = abs(g); return float(0.5).sub(max(q.x, dot(q, vec2(0.5, 0.8660254)))) }

/** Holes with a depth: walks on along the look d while it is in the open. Returns [in a hole 0..1, how deep, the light at the end]. size: metres of one hole. */
const caves = (p, d, f, wide, reach) => { const o = Fn(() => { const deep = float(0).toVar(), on = float(1).toVar(); Loop(7, ({ i }) => { const h = N(p.add(d.mul(float(i).mul(reach / 7))).mul(f)).b; on.mulAssign(ss(wide, wide - 0.05, h)); deep.addAssign(on) }); return deep.div(7) })(), h = N(p.mul(f)).b; return [ss(wide, wide - 0.035, h), o, h] }

/**
 * paint({ p, face, e, n, v, own, wet, drain, crack, C }) -> { color, rough, metal, glow, bump, coat, alpha }. p the rest point, face 0 skin 1 cut 2 broken,
 * e distance to the skin, v the way to the eye in the loaf's own frame, C the matter's five colours.
 */
export const PAINTS = {
  /** A real thing: its own colours, light and gloss, point by point, and on the fresh face what its way of answering adds close up (k: `close` in src/knife/foods.js). glass: its clear parts. */
  real({ p, face, v, n, C, k, glass }) {
    const ink = attribute('ink', 'vec4'), lit = attribute('glow', 'vec4'), skin = attribute('skin', 'vec4'), base = ink.xyz.mul(ink.xyz).toVar(), cut = face, a = N(p.mul(1.9)), b = N(p.mul(5.3).add(0.4)), K = x => k[x] ?? 0
    const thread = N(vec3(p.x.mul(0.7), p.y.mul(0.9), p.z.mul(8)).add(a.r.mul(0.25))).g.sub(0.5), pore = ss(0.34, 0.16, N(p.mul(1.35)).b).add(ss(0.4, 0.2, N(p.mul(3.4).add(0.2)).b).mul(0.6)).min(1), r = vec2(p.y.sub(0.5), p.z).length(), line = bell(fract(r.mul(15).add(a.g.mul(2.6))).sub(0.5), 0.07), spark = glint(p, v, 4.6, 0.02)
    const tone = float(1).add(cut.mul(b.g.sub(0.5).mul(0.55 * K('grain')).add(thread.mul(0.6 * K('fibre'))))).sub(pore.mul(cut).mul(0.42 * K('pores'))).add(line.mul(cut).mul(0.4 * K('rings'))), c = base.mul(tone).mul(1.08), wet = cut.mul(K('wet')), edge = pow(abs(dot(n, v)).clamp(0, 1).oneMinus().max(0.0001), 2)
    return { color: c, rough: mix(mix(float(0.8), float(0.16), skin.y), float(0.07), wet.mul(0.85)).add(b.g.sub(0.5).mul(0.12)).clamp(0.05, 1), metal: skin.z.mul(0.35), glow: lit.xyz.mul(lit.xyz).mul(lit.w).mul(1.5).add(c.mul(cut.mul(K('glow') + 0.05).add(0.05))).add(C[4].mul(line).mul(cut).mul(0.35 * K('rings'))).add(vec3(1, 0.97, 0.9).mul(spark).mul(cut).mul(1.4 * K('sparkle'))),
      bump: a.g.mul(0.006).add(cut.mul(b.g.mul(0.012 * K('grain')).add(thread.mul(0.012 * K('fibre'))).sub(pore.mul(0.016 * K('pores'))).add(line.mul(0.005 * K('rings'))))), coat: skin.y.mul(0.5).max(wet), soft: skin.x.mul(1.1), ao: ink.w, sheen: K('sheen') * 0.7, ...(glass ? { alpha: mix(float(0.26), float(0.86), edge).add(lit.w.mul(0.2)).min(0.94) } : {}) }
  },
  soap({ p, face, v, C }) {
    const w = N(p.mul(vec3(0.16, 0.3, 0.22))).g, w2 = N(p.mul(vec3(0.5, 0.9, 0.7)).add(w)).g, t = p.y.mul(5.6).add(w.sub(0.5).mul(3.4)).add(w2.sub(0.5).mul(0.8)), base = wheel(t, C.slice(0, 4), 0.09).toVar()
    const seam = bell(fract(t).sub(0.5).abs().sub(0.5), 0.05), gold = bell(N(p.mul(vec3(0.22, 0.4, 0.3)).add(3)).r.sub(0.5), 0.012), cut = face.min(1)
    const vein = pow(N(p.mul(vec3(0.35, 1.5, 1.1)).add(w2.mul(0.5))).g, 2), pearl = N(p.mul(vec3(0.5, 2.6, 2)).add(w.mul(1.4))).r, c = mix(mix(mix(base, C[1], seam.mul(0.35).add(vein.mul(0.5))), base.mul(0.82), ss(0.55, 0.8, pearl).mul(0.55)), C[4], gold.mul(0.9)), streak = N(vec3(p.x.mul(0.3), p.y.mul(0.35), p.z.mul(9))).r.sub(0.5)
    return { color: c.mul(mix(float(0.93), float(1.03), w2)), rough: mix(float(0.42), float(0.3), cut).sub(gold.mul(0.12)).add(streak.mul(0.14)), metal: gold.mul(0.75), glow: c.mul(0.12).add(C[4].mul(glint(p, v, 2.7, 0.02)).mul(0.9)), bump: streak.mul(0.0035).mul(cut).add(w2.mul(0.006)).sub(gold.mul(0.004)), coat: float(0.35), soft: 0.9 }
  },
  honeycomb({ p, face, e, v, C }) {
    const F = 7.4, uv = p.zy.mul(F), [g, id] = hexes(uv), edge = hexEdge(g), h = N(vec3(id.mul(0.137), 0.31)), wall = 0.055, cut = ss(0.5, 0.9, face).mul(ss(2, 1.6, face)), deep = v.x.abs().max(0.22), slide = v.zy.negate().div(deep)
    // Look down the cell: where the ray meets the wall, or the honey standing in it.
    const level = mix(float(0.05), float(0.3), h.a.mul(h.a)).add(edge.mul(-0.1)).toVar(), g2 = g.add(slide.mul(level.mul(F))).toVar(), e2 = hexEdge(g2), inside = ss(wall, wall + 0.015, edge), hit = ss(0.02, -0.02, e2.sub(wall)), lit = N(vec3(id.mul(0.09), time.mul(0.02))).r
    const thick = ss(0, 0.32, e2), honey = mix(C[1].mul(0.9), C[0], thick.mul(0.75).add(0.1)).mul(mix(1.2, 0.5, level.mul(3.4))), side = mix(C[3], C[1].mul(0.5), 0.55), cell = mix(honey, side, hit), wax = mix(C[2], C[3], N(p.mul(2.4)).g.mul(0.55)), star = bell(g2.length(), 0.09).mul(step(0.86, h.a))
    const lid = N(p.mul(vec3(0.6, 1.3, 1.3))).g, skin = mix(C[3], C[2], lid).mul(0.96), faceCol = mix(wax, cell, inside), rind = ss(0.06, 0.03, e).mul(cut)
    const c = mix(skin, mix(faceCol, wax.mul(0.9), rind), cut), full = inside.mul(cut).mul(rind.oneMinus())
    return { color: c, rough: mix(float(0.5), mix(float(0.09), float(0.3), hit), full), metal: float(0), glow: mix(wax.mul(0.05), cell.mul(mix(0.34, 0.12, hit)).add(C[4].mul(star).mul(2.2)).add(C[0].mul(lit.mul(0.16))), full), bump: mix(lid.mul(0.045).add(N(p.mul(3.1)).g.mul(0.012)), mix(float(0.022), level.mul(-0.1).add(e2.mul(-0.05)), inside), cut), coat: full.mul(hit.oneMinus()), soft: 0.7 }
  },
  glass({ p, face, v, crack, H, D, C }) {
    // Shells of glass round a core that runs the length of it. The ray goes on inside and gathers what it passes.
    const from = q => vec2(q.y.sub(H * 0.46).div(H * 0.54), q.z.div(D * 0.5)).length().toVar(), d = v.negate(), sum = Fn(() => { const sum = vec3(0).toVar(), left = float(1).toVar()
    Loop(7, ({ i }) => { const q = p.add(d.mul(float(i).add(0.35).mul(0.075))).toVar(), r = from(q), k = r.mul(8).add(N(q.mul(vec3(0.2, 0.35, 0.35))).r.mul(0.5)), layer = floor(k), tint = wheel(layer, C.slice(0, 3), 0.02), hot = ss(0.4, 0.2, r), line = bell(fract(k).sub(0.5).abs().sub(0.5), 0.05).mul(hot.oneMinus()), body = ss(1.04, 0.98, r)
      const veins = ss(0.22, 0.05, N(q.mul(0.9).add(vec3(0, time.mul(-0.012), 0))).b), fire = mix(C[3], C[4], veins.mul(0.8).add(ss(0.2, 0, r).mul(0.5))).mul(2.1), here = mix(tint.mul(line.mul(1.5).add(fract(layer.mul(0.37)).mul(0.5).add(0.32))), fire, hot).add(C[3].mul(exp(r.mul(-4.2))).mul(0.55)); sum.addAssign(here.mul(left).mul(body).mul(0.34)); left.mulAssign(mix(float(0.86), float(0.3), hot.max(line.mul(0.3)))) }); return sum })()
    const r0 = from(p), core = ss(0.36, 0.3, r0).mul(face.min(1)), k0 = r0.mul(8).add(N(p.mul(vec3(0.2, 0.35, 0.35))).r.mul(0.5)), rim = bell(fract(k0).sub(0.5).abs().sub(0.5), 0.05).mul(face.min(1)).mul(core.oneMinus()), veins = ss(0.2, 0.06, N(p.mul(0.9).add(vec3(0, time.mul(-0.012), 0))).b), web = ss(0.016, 0.0, abs(N(p.mul(vec3(0.5, 0.22, 0.22)).add(N(p.mul(1.1)).r.mul(0.1))).r.sub(0.5))).mul(crack).mul(core.oneMinus())
    return { color: mix(sum.mul(0.5).add(C[1].mul(rim.mul(0.4))), C[3].mul(0.25), core), rough: mix(float(0.035), float(0.5), core).add(rim.mul(0.12)).add(web.mul(0.3)), metal: float(0), glow: sum.mul(0.8).add(C[1].mul(rim).mul(0.3)).add(vec3(0.8, 0.95, 1).mul(web).mul(0.55)).add(mix(C[3].mul(0.5), C[4].mul(1.7), veins).mul(core)), bump: rim.mul(0.006).add(web.mul(0.006)).add(N(p.mul(0.35)).r.mul(0.012).mul(face.oneMinus().max(0))), coat: float(1), soft: 0 }
  },
  jelly({ p, face, v, n, C }) {
    const cut = face.min(1), f = abs(dot(n, v)), rim = pow(f.oneMinus().clamp(0.0001, 1), 2.2), w = N(p.mul(vec3(0.22, 0.3, 0.22)).add(vec3(0, time.mul(0.006), 0))), hue = mix(mix(C[1], C[0], ss(0.05, 0.75, p.y)), C[2], ss(0.55, 0.75, w.g).mul(0.75)), d = v.negate(), sum = Fn(() => { const sum = float(0).toVar() // bubbles hang in it, deeper ones fainter
    Loop(4, ({ i }) => { const q = p.add(d.mul(float(i).add(0.3).mul(0.11))), b = N(q.mul(0.56)).b; sum.addAssign(ss(0.15, 0.125, b).mul(ss(0.04, 0.12, b).mul(0.85).add(0.15)).mul(float(1).sub(float(i).mul(0.2)))) }); return sum })()
    const c = hue.mul(0.75).add(C[3].mul(rim.mul(0.18))), far = ss(0.2, -0.9, dot(n, vec3(-0.3, 0.8, 0.5)))
    return { color: c, rough: float(0.05).add(w.r.mul(0.05)), metal: float(0), glow: hue.mul(rim.mul(0.55).add(0.18).add(far.mul(0.4))).add(C[3].mul(sum).mul(0.45)), bump: w.g.mul(0.018).add(N(p.mul(1.4)).r.mul(0.002).mul(cut)), coat: float(1), soft: 0.4, alpha: mix(float(0.3), float(0.88), rim).add(sum.mul(0.3)).add(cut.mul(0.04)).min(0.96) }
  },
  sand({ p, face, v, C }) {
    const w = N(p.mul(vec3(0.18, 0.12, 0.2))).g.sub(0.5), t = p.y.mul(3.7).add(w.mul(1.9)), grain = N(p.mul(3.7)).a, fine = N(p.mul(7.9).add(0.31)).a, lump = N(p.mul(1.7)).g, base = wheel(t, C.slice(0, 4), 0.05), cut = ss(0.5, 0.9, face).mul(ss(2, 1.5, face)), drawn = N(vec3(p.x.mul(0.2), p.y.mul(0.5), p.z.mul(5))).r
    const c = base.mul(mix(0.72, 1.16, grain.mul(0.55).add(fine.mul(0.45)))).mul(mix(0.92, 1.05, lump)); return { color: mix(c, C[4], glint(p, v, 6.1, 0.012)), rough: float(0.93), metal: float(0), glow: base.mul(0.05).add(C[4].mul(glint(p, v, 5.3, 0.03)).mul(1.5)), bump: grain.mul(0.011).add(fine.mul(0.007)).mul(mix(1.25, 0.8, cut)).add(drawn.mul(0.006).mul(cut)).add(lump.mul(0.012).mul(cut.oneMinus())), coat: float(0), soft: 0.25, sheen: 0.4 }
  },
  chocolate({ p, face, e, v, n, drain, H, D, C }) {
    const cut = ss(0.5, 0.9, face).mul(ss(2.1, 1.6, face)), w = N(p.mul(vec3(0.4, 0.7, 0.6))), shell = 0.085, wall = ss(shell, shell - 0.012, e.add(w.r.sub(0.5).mul(0.03))), inn = cut.mul(wall.oneMinus()), snap = N(p.mul(3.2)).g
    const flakes = ss(0.72, 0.76, N(p.mul(1.5).add(0.4)).r).mul(ss(H * 0.62, H * 0.9, p.y)), temper = N(p.mul(vec3(0.3, 0.8, 0.5)).add(w.g.mul(0.6))).g, skin = mix(C[0], C[1], ss(0.35, 0.8, temper).mul(0.4))
    // The hollow: full, it shines at the brim; as it empties you look down into a wet bowl.
    const low = drain.mul(0.62), q = p.add(v.negate().mul(low)), deep = ss(0, 0.5, e.sub(shell)), swirl = N(q.mul(vec3(0.5, 0.8, 0.8)).add(vec3(0, time.mul(0.012), 0)).add(w.g.mul(0.35))).g, lagoon = mix(C[3], C[2], ss(0.35, 0.65, swirl)).mul(mix(1.1, 0.75, deep)), lights = ss(0.09, 0.05, N(q.mul(1.3).add(vec3(time.mul(0.01), 0, 0))).b)
    const bowl = mix(C[0].mul(1.4), lagoon, 0.5).mul(float(1).sub(deep.mul(0.55))), full = mix(lagoon, bowl, ss(0.15, 0.75, drain)), c = mix(mix(skin, C[1].mul(1.25).mul(mix(0.8, 1.15, snap)), cut.max(ss(1.5, 1.9, face))), full, inn), gold = flakes.mul(cut.oneMinus())
    return { color: mix(c, C[4], gold), rough: mix(mix(float(0.2).add(temper.mul(0.1)), float(0.62), cut), float(0.05), inn).sub(gold.mul(0.02)), metal: gold.mul(0.45), glow: mix(C[4].mul(gold).mul(0.12), full.mul(0.34).add(C[4].mul(lights).mul(1.4)), inn), bump: mix(w.g.mul(0.012).add(gold.mul(0.003)), snap.mul(0.02), cut).mul(inn.oneMinus()).sub(inn.mul(deep.mul(drain).mul(0.05))).add(swirl.mul(0.006).mul(inn)), coat: inn.max(cut.oneMinus().mul(0.7)), soft: 0.1 }
  },

  /** Floors of anything: pastry, cake, wood, agate, gum. k.floors a metre, k.warp how they wander, k.holes 0..1, k.shine, k.crisp dark lines between. */
  floors({ p, face, e, v, C, k }) {
    const w = N(p.mul(vec3(0.2, 0.32, 0.26))).g.sub(0.5), w2 = N(p.mul(vec3(0.9, 1.6, 1.3))).g, w3 = N(p.mul(vec3(0.35, 0.8, 0.8)).add(0.6)).r.sub(0.5), round = k.rings ? vec2(p.y.sub(k.rings[0]), p.z.sub(k.rings[1])).length() : p.y, t = round.mul(k.floors).add(w.mul(k.warp ?? 1)).add(w3.mul(k.fold ?? 0)).add(w2.sub(0.5).mul(k.fray ?? 0.3)), cut = face.min(1), base = wheel(t, C.slice(0, k.of ?? 4), k.soft ?? 0.08), seam = bell(fract(t).sub(0.5).abs().sub(0.5), k.seam ?? 0.07), grain = N(p.mul(3.3)).g, hollow = k.holes ? caves(p, v.negate(), k.pore ?? 0.9, k.wide ?? 0.4, k.deep ?? 0.2) : [float(0), float(0)], small = k.holes ? ss(0.42, 0.3, N(p.mul((k.pore ?? 0.9) * 2.7)).b).mul(k.crumb ?? 0.7) : float(0), hole = hollow[0].mul(cut), crust = k.crust ? ss(k.crust, k.crust * 0.6, e).mul(cut).max(cut.oneMinus()) : float(0)
    const tex = k.crumb ?? 0.35; let c = mix(base, mix(base.mul(0.42), C[4], k.lit ?? 0), seam.mul(k.crisp ?? 0.4)).mul(mix(1 - tex * 0.55, 1 + tex * 0.3, grain)).mul(mix(0.9, 1.05, w2)).mul(small.mul(0.5).mul(cut).oneMinus()); if (k.crust) c = mix(c, C[4].mul(mix(0.5, 1.1, w2.mul(0.6).add(grain.mul(0.4)))), crust)
    const inHole = c.mul(exp(hollow[1].mul(-(k.gloom ?? 2.6)))).add(C[4].mul(k.lamp ?? 0).mul(ss(0.25, 0.9, hollow[1]))); c = mix(c, inHole, hole.mul(crust.oneMinus())); const gold = C[4].mul(glint(p, v, 3.1, 0.02)).mul(k.sparkle ?? 0.3)
    return { color: c, rough: float(k.shine ? 0.5 - k.shine * 0.42 : 0.72).add(w2.sub(0.5).mul(0.2)).clamp(0.05, 1), metal: float(k.metal ?? 0), glow: c.mul(k.glow ?? 0.05).add(C[4].mul(seam).mul(cut).mul(crust.oneMinus()).mul(k.lit ?? 0).mul(1.6)).add(C[4].mul(k.lamp ?? 0).mul(hole).mul(ss(0.2, 0.9, hollow[1]))).add(gold), bump: w2.mul(0.01).add(grain.mul(0.018 * tex)).sub(seam.mul(0.02 * Math.max(0, k.crisp ?? 0.4)).mul(cut)).sub(small.mul(0.012).mul(cut)).mul(hole.oneMinus()).sub(ss(0, 0.5, hole).mul(0.02)), coat: float(k.shine ?? 0).mul(hole.oneMinus()), soft: k.softly ?? 0.6 }
  },
  /** Packed balls: beads, roe, pearls. The face shows whole ones, for they part along their skins. */
  balls({ p, face, v, n, C, k }) {
    const F = k.many, side = face.sub(1).abs().lessThan(0.5).select(1, 0), t2 = normalize(vec3(0, n.z.negate(), n.y).add(vec3(0, 0, 1e-5))), uv = mix(vec2(p.x, dot(p, t2)), p.zy, side).mul(F), [g, id] = hexes(uv), r = g.length().div(0.52), dome = sqrt(r.mul(r).oneMinus().max(0.0001)), own = N(vec3(id.mul(0.173), 0.4)), col = wheel(own.a.mul(4).add(N(vec3(id.mul(0.02), 0.7)).r.mul(5)), C.slice(0, 4), 0.03), gap = ss(0.86, 1.02, r), yolk = ss(0.62, 0.3, g.add(v.zy.negate().mul(0.3)).length().div(0.52)), clear = k.clear ?? 0
    const c = mix(mix(col, mix(col.mul(0.8), C[4], yolk), clear), C[3].mul(0.12), gap); return { color: c, rough: mix(float(k.rough ?? 0.1), float(0.6), gap), metal: float(k.metal ?? 0).mul(gap.oneMinus()), glow: mix(c.mul(0.1 + clear * 0.3).add(C[4].mul(yolk).mul(clear * 0.8)), vec3(0), gap), normal: normalize(mix(vec3(g.x, 0, 0).add(t2.mul(g.y)), vec3(0, g.y, g.x), side).mul(1.92).mul(gap.mul(-0.5).add(1)).add(n.mul(dome.max(0.15)))), coat: gap.oneMinus(), soft: clear * 0.6 }
  },
  /** Chips of things in a paste: nougat, terrazzo, clay. */
  chips({ p, face, v, C, k }) {
    const w = N(p.mul(vec3(0.24, 0.4, 0.34))).g, q = p.mul(k.size ?? 0.62).add(w.mul(0.12)), h = N(q), h2 = N(q.mul(1.9).add(0.37)), cut = face.min(1), a = ss(0.47, 0.43, h.b.add(h.g.sub(0.5).mul(0.5))), b = ss(0.36, 0.32, h2.b.add(h2.r.sub(0.5).mul(0.3))), pasteC = mix(C[0], C[1], ss(0.35, 0.65, w)), n1 = ss(0.45, 0.55, N(q.mul(0.31)).r), chipA = mix(C[2], C[3], n1), c = mix(mix(pasteC, C[4], b.mul(k.second ?? 0.8)), chipA.mul(mix(0.8, 1.15, h2.g)), a.mul(k.chips ?? 1)), rimA = bell(h.b.add(h.g.sub(0.5).mul(0.5)).sub(0.45), 0.03).mul(k.chips ?? 1)
    return { color: c.mul(rimA.mul(-0.55).add(1)), rough: mix(float(k.rough ?? 0.55), float(0.12), a.mul(k.gem ?? 0.6)), metal: float(0), glow: c.mul(0.07).add(chipA.mul(a).mul(k.lit ?? 0.2)).add(C[4].mul(glint(p, v, 2.9, 0.015))), bump: a.mul(0.012).add(b.mul(0.005)).add(N(p.mul(2.7)).g.mul(k.grain ?? 0.01)), coat: a.mul(k.gem ?? 0.6).mul(cut), soft: k.softly ?? 0.6 }
  },
  /** Clear through and through, with something in the depths: ice, resin with a nebula in it, gum, aerogel, quartz. */
  depths({ p, face, v, n, crack, C, k }) {
    const d = v.negate(), cut = face.min(1), f = abs(dot(n, v)).clamp(0, 1), rim = pow(f.oneMinus().clamp(0.0001, 1), 2), deep = Fn(() => {
      const sum = vec3(0).toVar(), left = float(1).toVar(); Loop(8, ({ i }) => {
        const q = p.add(d.mul(float(i).add(0.3).mul(k.step ?? 0.085))).toVar(), a = N(q.mul(vec3(0.24, 0.3, 0.3).mul(k.fine ?? 1)).add(N(q.mul(0.13)).g.mul(k.swirl ?? 0.5))), b = N(q.mul(0.52)), cloud = pow(ss(k.from ?? 0.5, 0.72, a.g.mul(0.75).add(N(q.mul(0.9)).g.mul(0.25))).max(0.0001), 1.4).mul(k.cloud ?? 0), star = ss(0.13, 0.03, N(q.mul(k.starry ?? 1.25)).b).mul(k.stars ?? 0), bub = ss(0.2, 0.17, b.b).mul(ss(0.06, 0.16, b.b).mul(0.8).add(0.2)).mul(step(0.55, b.r)).mul(k.bubbles ?? 0), plane = bell(N(q.mul(vec3(0.42, 0.2, 0.3)).add(0.2)).r.sub(0.5), 0.05).mul((k.planes ?? 0) * 0.4).mul(crack.mul(0.7).add(0.5)), layer = k.floors ? ss(0.4, 0.5, fract(q.y.mul(k.floors)).sub(0.5).abs()) : float(0)
        const hue = k.floors ? wheel(floor(q.y.mul(k.floors)), C.slice(0, 4), 0.02) : wheel(a.g.mul(k.hues ?? 9).add(q.y.mul(1.2)), C.slice(0, 3), 0.4); sum.addAssign(hue.mul(cloud.add(k.body ?? 0.12)).add(C[4].mul(star.mul(1.8).add(bub.mul(0.6)).add(plane.mul(0.8)))).mul(left).mul(layer.mul(-0.5).add(1))); left.mulAssign(float(1).sub(cloud.mul(0.45).add(k.dim ?? 0.1).add(plane.mul(0.3)))) }); return sum })()
    const surf = N(p.mul(1.1)), crackle = ss(0.012, 0.0, abs(N(p.mul(vec3(0.5, 0.3, 0.3)).add(surf.r.mul(0.05))).r.sub(0.5))).mul(k.planes ? 1 : 0).mul(crack), frost = ss(0.45, 0.75, surf.g).mul(k.frost ?? 0).mul(cut.mul(-0.75).add(1)); return { color: mix(deep.mul(0.35).add(C[0].mul(0.1)), vec3(0.85, 0.93, 1), frost.mul(0.8)), rough: mix(float(k.rough ?? 0.04), float(0.75), frost), metal: float(0), glow: deep.mul(k.light ?? 0.3).add(C[3].mul(rim).mul(0.14)).add(C[4].mul(crackle).mul(0.4)), bump: N(p.mul(0.5)).r.mul(0.02).add(surf.r.mul(0.004)).add(frost.mul(0.008)).add(k.facets ? floor(N(p.mul(vec3(0.3, 0.5, 0.5))).r.mul(7)).mul(0.02).mul(cut.oneMinus().add(0.3)) : 0), coat: frost.oneMinus(), soft: 0.1, ...(k.alpha ? { alpha: mix(float(k.alpha), float(0.9), rim).add(dot(deep, vec3(0.2))).min(0.97) } : {}) }
  },
  /** Fibres along the loaf: silk, meat of a plant, candyfloss. */
  fibres({ p, face, e, v, C, k }) {
    const w = N(p.mul(vec3(0.12, 0.35, 0.35))).g, F = k.many ?? 5, along = N(vec3(p.x.mul(0.22), p.y.mul(F * 0.42), p.z.mul(F * 0.42)).add(w.mul(0.7))), tuft = N(vec3(p.x.mul(0.5), p.y.mul(F), p.z.mul(F))), cut = ss(0.5, 0.9, face).mul(ss(2, 1.6, face)), dots = ss(0.1, 0.22, tuft.b), wound = vec2(p.y.sub(k.hub ?? 0.5), p.z).length(), c = mix(wheel(w.mul(4).add(wound.mul(k.wind ?? 5)), C.slice(0, 3), 0.3), C[3], along.g.sub(0.4).mul(1.6).clamp(0, 1).mul(k.pale ?? 0.4)).mul(mix(0.6, 1.1, mix(along.r, dots, cut))), fat = bell(N(p.mul(vec3(0.25, 0.7, 0.7)).add(5)).r.sub(0.5), 0.035).mul(k.veins ?? 0)
    return { color: mix(c, C[4], fat), rough: mix(float(k.rough ?? 0.35), float(0.18), fat.max(cut.mul(k.wet ?? 0))), metal: float(0), glow: c.mul(k.glow ?? 0.12).add(C[4].mul(glint(p, v, 3.3, 0.02)).mul(k.sparkle ?? 0.2)), bump: along.r.mul(0.03).add(tuft.g.mul(0.02)).add(sin(wound.mul((k.wind ?? 5) * 14)).mul(0.003).mul(cut).mul(k.wet ? 0 : 1)), coat: cut.mul(k.wet ?? 0), soft: 0.8, sheen: k.sheen ?? 1 }
  },
  /** A stone with a hall of crystals: rock, bands of agate, then points of light. */
  geode({ p, face, e, v, H, D, C }) {
    const cut = ss(0.5, 0.9, face).mul(ss(2.1, 1.6, face)), w = N(p.mul(vec3(0.3, 0.5, 0.5))), t = e.add(w.g.sub(0.5).mul(0.16)), rock = N(p.mul(1.4)), stone = mix(C[3].mul(0.4), C[3], rock.g).mul(0.7), band = wheel(t.mul(34).add(w.r.mul(2)), [C[0], C[1], C[2], C[1].mul(0.5)], 0.2), hall = ss(0.27, 0.29, t), q = p.add(v.negate().mul(0.12)), [g, id] = hexes(q.zy.mul(11).add(N(p.mul(0.9)).g.mul(1.5))), h = N(vec3(id.mul(0.211), 0.6)), facet = dot(normalize(vec3(g.mul(1.6), 0.5)), normalize(vec3(h.r.sub(0.5), h.g.sub(0.4), 0.7))).clamp(0, 1), tips = ss(0.3, 0, g.length()), gem = mix(C[0].mul(0.35), mix(C[1], C[4], tips.mul(0.6)), facet.mul(facet)), skin = ss(0.1, 0.07, t)
    return { color: mix(mix(stone, mix(band, gem, hall), cut), stone, skin.mul(cut)), rough: mix(float(0.85), mix(float(0.14), float(0.08), hall), cut.mul(skin.oneMinus())), metal: float(0), glow: mix(vec3(0), mix(band.mul(0.1), gem.mul(0.45).add(C[4].mul(tips).mul(h.a).mul(1.1)), hall), cut.mul(skin.oneMinus())), bump: mix(rock.g.mul(0.06).add(rock.a.mul(0.004)), g.length().mul(-0.05).mul(hall), cut), coat: cut.mul(skin.oneMinus()), soft: 0.1 }
  },
}
