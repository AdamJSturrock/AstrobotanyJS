// An element going into a plant: it takes the light, the tips and the rims first, then the skin, and at last the wood. Runs at the end
// of grow(), and only on a genome that carries `infused` (see infuse() in src/elements/infuse.js).
import { clamp, mix, smooth } from '../core/math.js'
import { hex } from '../core/color.js'
import { noise } from '../core/noise.js'
import { ROLE } from '../motion.js'
import { matterFrom, sampler } from '../elements/matter.js'
import { sow } from './element-motifs.js'

// How welcome the matter is at a vertex, 0..1, by the way its column spreads. q: { t along its part, y height 0..1, up, part, thin, glass, ao, n noise -1..1 }
const WAY = {
  cracks: q => 0.75 - q.y * 0.5 + 0.35 * q.n, veins: q => 0.42 + 0.45 * Math.max(0, 1 - Math.abs(q.n) * 7) + 0.2 * q.t, sap: q => 0.35 + 0.35 * q.y + (q.thin ? 0.25 : 0) + 0.12 * q.n, rims: q => q.part ? 0.15 + 0.8 * q.t ** 1.6 : 0.2 + 0.18 * q.n, bark: q => (q.part ? 0.18 + 0.3 * q.t : 0.78) + 0.2 * q.n,
  layers: q => 0.4 + 0.35 * Math.sin(q.y * 26 + q.n * 3) + 0.15 * q.t, tips: q => (q.part ? 0.2 + 0.75 * q.t : 0.1 + 0.6 * q.y ** 2) + 0.12 * q.n, rings: q => 0.4 + 0.4 * Math.sin((q.part ? q.t * 11 : q.y * 34)), edges: q => 0.3 + 0.35 * Math.max(0, q.up) + 0.3 * (q.part ? q.t : 0) + 0.2 * q.n, joints: q => (q.part ? 0.7 - 0.55 * q.t : 0.35) + 0.25 * q.n,
  shade: q => 0.5 - 0.35 * q.up + 0.25 * (1 - q.ao) + 0.15 * q.n, holes: q => smooth(-0.05, 0.35, q.n) * 0.9, air: q => (q.thin || q.glass ? 0.7 : 0.3) + 0.25 * q.t + 0.15 * q.n,
}
export function soak(ctx, m) {
  const I = ctx.genome.infused, k = clamp(I.amount ?? 0.5); if (!k || ctx.family.ownElement) return
  const M = matterFrom(I), H = ctx.height, look = sampler(M, { soft: 0.12 }), o = new Float64Array(11), P = m.posA, N = m.norA, C = m.inkA, S = m.skinA, G = m.glowA, B = m.bindA, R = m.rootA, n = m.n, kind = new Uint8Array(n), ways = M.spread.map(s => WAY[s]), g1 = hex(M.color.glow), g2 = hex(M.color.glow2), r = ctx.fork('soak').rng, ox = r.range(0, 50), stone = ctx.family.habitat === 'stone', q = {}, metal = M.surface.metal
  for (const i of m.veil) kind[i] = 1; for (const i of m.clear) kind[i] = 2
  let mean = 0; for (let i = 0; i < n; i++) mean += C[i * 4] * 0.3 + C[i * 4 + 1] * 0.55 + C[i * 4 + 2] * 0.15; mean = mean / n || 0.2
  const reach = 1.12 - k * 1.25, s = 2.2 / H, grain = 5.5 / H
  for (let i = 0; i < n; i++) {
    const j = i * 4, x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; q.part = R[i * 7 + 6] > 0; q.t = q.part ? S[j + 3] : B[j]; q.y = clamp(y / H); q.up = N[i * 3 + 1]; q.thin = kind[i] === 1; q.glass = kind[i] === 2; q.ao = C[j + 3]; q.n = noise(x * grain + ox, y * grain, z * grain) + 0.35 * noise(x * grain * 2.7, y * grain * 2.7 + ox, z * grain * 2.7)
    let v = 0; for (const f of ways) v = Math.max(v, f(q)); const role = m.roleA[i]; if (role === ROLE.FRUIT || role === ROLE.SPORE || role === ROLE.TUBER) v += 0.3; if (stone) v = v * 0.6 + 0.3
    const w = smooth(reach - 0.09, reach + 0.13, v), front = 4 * w * (1 - w); if (w < 0.004) continue
    look(x * s, y * s, z * s, o); const lum = C[j] * 0.3 + C[j + 1] * 0.55 + C[j + 2] * 0.15, own = clamp(0.62 + 0.42 * lum / mean, 0.45, 1.35), hold = w * (0.5 + 0.42 * k) // the plant's own shading, veins and folds stay in it
    for (let c = 0; c < 3; c++) C[j + c] = mix(C[j + c], Math.min(1, o[c] * own), hold)
    const shiny = Math.max(o[7], metal * 0.45); S[j] = mix(S[j], q.glass ? Math.max(S[j], 0.5) : clamp(o[8] * 0.8), w * 0.7); S[j + 1] = mix(S[j + 1], o[5], w * 0.85); S[j + 2] = mix(S[j + 2], Math.max(S[j + 2] * 0.5, shiny), w)
    const lit = Math.max(o[3] * (0.35 + 0.65 * k) * w, front * 0.55 * M.light.amount * (0.4 + 0.6 * k)); if (lit > G[j + 3]) { const g = o[4] ? g2 : g1; G[j] = g[0]; G[j + 1] = g[1]; G[j + 2] = g[2]; G[j + 3] = lit * ctx.lit }
  }
  // What it grows there: little at first, a crop at full strength.
  if (k > 0.12 && ctx.detail > 0.12) for (const [sym, share] of M.recipe.mix.slice(0, 2)) { const T = m.triangles, way = WAY[matterFrom(sym).spread[0]]; sow(ctx, m, matterFrom(sym), sym, ctx.count(Math.round((7 + 42 * k * k) * (0.35 + share * 0.65))), H * (0.017 + 0.03 * k), { to: T + 9000 + 26000 * ctx.detail, where: a => { q.part = m.rootA[a.v * 7 + 6] > 0; q.t = a.along; q.y = clamp(a.p[1] / H); q.up = a.n[1]; q.thin = a.kind === 1; q.glass = a.kind === 2; q.ao = m.inkA[a.v * 4 + 3]; q.n = noise(a.p[0] * grain + ox, a.p[1] * grain, a.p[2] * grain); return smooth(reach, reach + 0.35, way(q)) * (0.25 + 0.75 * (q.part ? q.t : q.y)) } }) }
}
