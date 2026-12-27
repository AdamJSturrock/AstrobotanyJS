// What each matter looks like, outside and in. A paint is asked about a point of the loaf before anything bent it, so a cut face always shows
// what was really there, and it may look past the surface: down a honey cell, through glass to the core. TSL, one material a matter.
import * as THREE from 'three/webgpu'
import { abs, color, cos, dot, exp, float, floor, Fn, fract, If, Loop, max, min, mix, mod, normalize, pow, sin, smoothstep, sqrt, step, texture3D, time, vec2, vec3, vec4 } from 'three/tsl'

/** Noise that repeats, baked once: r soft, g soft in three sizes, b distance to the nearest of scattered points, a a random number per cell. */
let baked = null
export function noiseBlock() {
  if (baked) return baked; const N = 32, d = new Uint8Array(N ** 3 * 4); let s = 7; const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 1013904223 | 0, ((s ^ s >>> 13) >>> 0) / 4294967296)
  const lattice = n => { const L = Float32Array.from({ length: n ** 3 }, rnd), f = t => t * t * (3 - 2 * t); return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), a = f(x - X), b = f(y - Y), c = f(z - Z), at = (i, j, k) => L[((k % n + n) % n * n + (j % n + n) % n) * n + (i % n + n) % n]; let o = 0; for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) o += at(X + i, Y + j, Z + k) * (i ? a : 1 - a) * (j ? b : 1 - b) * (k ? c : 1 - c); return o } }
  const A = lattice(4), B = lattice(8), C = lattice(16), dots = Array.from({ length: 40 }, () => [rnd(), rnd(), rnd()])
  for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, w = z / N, i = ((z * N + y) * N + x) * 4, a = A(u * 4, v * 4, w * 4), b = B(u * 8, v * 8, w * 8), c = C(u * 16, v * 16, w * 16); let m = 9; for (const p of dots) { const q = [u - p[0], v - p[1], w - p[2]].map(t => { t = Math.abs(t); return Math.min(t, 1 - t) }); m = Math.min(m, Math.hypot(...q)) } d[i] = a * 255; d[i + 1] = (a * 0.55 + b * 0.3 + c * 0.15) * 255; d[i + 2] = Math.min(255, m * 900); d[i + 3] = rnd() * 255 }
  const t = new THREE.Data3DTexture(d, N, N, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return baked = t
}
const N = p => texture3D(noiseBlock(), p).level(0), ss = smoothstep, bell = (x, w) => exp(x.div(w).pow(2).negate())
/** A light speck that comes and goes as you move: v the way to the eye, f how many to a metre. */
const glint = (p, v, f, share = 0.03) => { const r = N(p.mul(f)).a, t = fract(r.mul(57).add(dot(v, vec3(3.1, 4.7, 2.3)).mul(2.2))); return step(1 - share, r).mul(pow(t, 6)) }
/** Colours round a wheel of n, soft where they meet. */
const wheel = (t, list, soft = 0.12) => { const n = list.length; let c = list[0]; const f = fract(t.div(n)).mul(n); for (let i = 1; i <= n; i++) c = mix(c, list[i % n], ss(i - soft, i + soft, f)); return c }
/** Hexagons: [distance to the wall 0..0.5, place in the cell, the cell's own number]. */
const hexes = p => { const r = vec2(1, 1.7320508), h = r.mul(0.5), a = mod(p, r).sub(h), b = mod(p.sub(h), r).sub(h), g = dot(a, a).lessThan(dot(b, b)).select(a, b).toVar(), id = p.sub(g); return [g, id] }, hexEdge = g => { const q = abs(g); return float(0.5).sub(max(q.x, dot(q, vec2(0.5, 0.8660254)))) }

/**
 * paint({ p, face, e, n, v, own, wet, drain, crack, C }) -> { color, rough, metal, glow, bump, coat, alpha }. p the rest point, face 0 skin 1 cut 2 broken,
 * e distance to the skin, v the way to the eye in the loaf's own frame, C the matter's five colours.
 */
export const PAINTS = {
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
    const from = q => vec2(q.y.sub(H * 0.46).div(H * 0.54), q.z.div(D * 0.5)).length().toVar(), sum = vec3(0).toVar(), left = float(1).toVar(), d = v.negate().toVar()
    Loop(7, ({ i }) => { const q = p.add(d.mul(float(i).add(0.35).mul(0.075))).toVar(), r = from(q), k = r.mul(8).add(N(q.mul(vec3(0.2, 0.35, 0.35))).r.mul(0.5)), layer = floor(k), tint = wheel(layer, C.slice(0, 3), 0.02), hot = ss(0.4, 0.2, r), line = bell(fract(k).sub(0.5).abs().sub(0.5), 0.05).mul(hot.oneMinus()), body = ss(1.04, 0.98, r)
      const veins = ss(0.22, 0.05, N(q.mul(0.9).add(vec3(0, time.mul(-0.012), 0))).b), fire = mix(C[3], C[4], veins.mul(0.8).add(ss(0.2, 0, r).mul(0.5))).mul(2.1), here = mix(tint.mul(line.mul(1.5).add(fract(layer.mul(0.37)).mul(0.5).add(0.32))), fire, hot).add(C[3].mul(exp(r.mul(-4.2))).mul(0.55)); sum.addAssign(here.mul(left).mul(body).mul(0.34)); left.mulAssign(mix(float(0.86), float(0.3), hot.max(line.mul(0.3)))) })
    const r0 = from(p), core = ss(0.36, 0.3, r0).mul(face.min(1)), k0 = r0.mul(8).add(N(p.mul(vec3(0.2, 0.35, 0.35))).r.mul(0.5)), rim = bell(fract(k0).sub(0.5).abs().sub(0.5), 0.05).mul(face.min(1)).mul(core.oneMinus()), veins = ss(0.2, 0.06, N(p.mul(0.9).add(vec3(0, time.mul(-0.012), 0))).b), web = ss(0.016, 0.0, abs(N(p.mul(vec3(0.5, 0.22, 0.22)).add(N(p.mul(1.1)).r.mul(0.1))).r.sub(0.5))).mul(crack).mul(core.oneMinus())
    return { color: mix(sum.mul(0.5).add(C[1].mul(rim.mul(0.4))), C[3].mul(0.25), core), rough: mix(float(0.035), float(0.5), core).add(rim.mul(0.12)).add(web.mul(0.3)), metal: float(0), glow: sum.mul(0.8).add(C[1].mul(rim).mul(0.3)).add(vec3(0.8, 0.95, 1).mul(web).mul(0.55)).add(mix(C[3].mul(0.5), C[4].mul(1.7), veins).mul(core)), bump: rim.mul(0.006).add(web.mul(0.006)).add(N(p.mul(0.35)).r.mul(0.012).mul(face.oneMinus().max(0))), coat: float(1), soft: 0 }
  },
  jelly({ p, face, v, n, C }) {
    const cut = face.min(1), f = abs(dot(n, v)), rim = pow(f.oneMinus(), 2.2), w = N(p.mul(vec3(0.22, 0.3, 0.22)).add(vec3(0, time.mul(0.006), 0))), hue = mix(mix(C[1], C[0], ss(0.05, 0.75, p.y)), C[2], ss(0.55, 0.75, w.g).mul(0.75)), sum = float(0).toVar(), d = v.negate()
    // Bubbles hang in it, deeper ones fainter.
    Loop(4, ({ i }) => { const q = p.add(d.mul(float(i).add(0.3).mul(0.11))), b = N(q.mul(1.05)).b; sum.addAssign(ss(0.12, 0.09, b).mul(ss(0.03, 0.08, b).mul(0.8).add(0.25)).mul(float(1).sub(float(i).mul(0.2)))) })
    const c = hue.mul(0.75).add(C[3].mul(rim.mul(0.18))), far = ss(0.2, -0.9, dot(n, vec3(-0.3, 0.8, 0.5)))
    return { color: c, rough: float(0.05).add(w.r.mul(0.05)), metal: float(0), glow: hue.mul(rim.mul(0.5).add(0.12).add(far.mul(0.25))).add(C[3].mul(sum).mul(0.45)), bump: w.g.mul(0.018).add(N(p.mul(1.4)).r.mul(0.002).mul(cut)), coat: float(1), soft: 0.4, alpha: mix(float(0.3), float(0.88), rim).add(sum.mul(0.3)).add(cut.mul(0.04)).min(0.96) }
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
    return { color: mix(c, C[4], gold), rough: mix(mix(float(0.2).add(temper.mul(0.1)), float(0.62), cut), float(0.05), inn).sub(gold.mul(0.02)), metal: gold, glow: mix(vec3(0), full.mul(0.34).add(C[4].mul(lights).mul(1.4)), inn), bump: mix(w.g.mul(0.012).add(gold.mul(0.003)), snap.mul(0.02), cut).mul(inn.oneMinus()).sub(inn.mul(deep.mul(drain).mul(0.05))).add(swirl.mul(0.006).mul(inn)), coat: inn.max(cut.oneMinus().mul(0.7)), soft: 0.1 }
  },
}
