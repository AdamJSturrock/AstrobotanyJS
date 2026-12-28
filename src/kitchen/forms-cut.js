// What you cut yourself, on a plate. The slices come from the slow knife as a tale of its cuts (src/knife/slices.js); the thing is grown again and cut
// at the very same places, so these are the same slices, to the hundredth of a millimetre. They keep their own colours and are not cooked.
import { planesOf } from '../knife/slices.js'
import { growItem } from '../pantry/grow.js'
import { bitOf, boundsOf, coarse } from './bits.js'
import { of, riceOf } from './forms.js'
import { under } from './forms-more.js'
import { spun, turn } from './tray.js'
import { clamp, cos, max, min, PI, ramp3, sin, tune } from './palette.js'
const { sqrt, atan2 } = Math, SIT = 0.5 // where the guest sits, as in make.js

/** Every slice as a bit with its fresh face up and the thing's own top towards +z, one scale for all: { b, wide, thick, long }, the end of the thing first. size: the widest one, in metres. */
export function slicesOf(K, d, size) {
  const { slices: s, items } = d, phone = K.fine < 0.5, n = s.at.length, turnsTo = s.axis === 'y' ? ([x, y, z]) => [-z, -y, -x] : s.axis === 'z' ? ([x, y, z]) => [x, -z, y] : ([x, y, z]) => [-z, -x, y]
  const raw = s.at.map((_, i) => { const m = growItem(items.yours, { cuts: planesOf(s, i), detail: (phone ? 0.1 : 0.2) + 0.5 / (n + 6) }); if (!m.index.length || m.piece?.empty) return null; const b = drawn(bitOf(m, { strays: true })), T = A => { const o = new Float32Array(A.length); for (let k = 0; k < A.length; k += 3) o.set(turnsTo([A[k], A[k + 1], A[k + 2]]), k); return o }; return { ...b, P: T(b.P), N: T(b.N) } }).filter(b => b && b.P.length > 30)
  const shape = raw.map((b, i) => { const many = (b.solid.length + b.thin.length + b.glass.length) / 3, q = many > (phone ? 2600 : 9000) ? coarse(b, phone ? 44 : 84) : b; return s.curl && (i || n === 1) ? cupped(q) : q }), box = shape.map(tight), k = size / max(...(box.length > 2 ? box.slice(1) : box).map(q => max(q.size[0], q.size[2])), 1e-6)
  return shape.map((b, i) => { const { mid, size: e } = box[i], P = new Float32Array(b.P.length); for (let j = 0; j < P.length; j++) P[j] = (b.P[j] - mid[j % 3]) * k; return { b: { ...b, P }, wide: e[0] * k, long: e[2] * k, thick: e[1] * k } })
}
/** Only the points that are drawn: the engine ties a mesh to its foot with an empty triangle, and the foot may be far from a slice. */
function drawn(b) { const to = new Map(), less = L => { const o = []; for (let t = 0; t < L.length; t += 3) { const [i, j, k] = [L[t], L[t + 1], L[t + 2]]; if (i === j || j === k || i === k) continue; for (const v of [i, j, k]) { if (!to.has(v)) to.set(v, to.size); o.push(to.get(v)) } } return o }, solid = less(b.solid), thin = less(b.thin), glass = less(b.glass), pick = (A, n) => { const o = new Float32Array(to.size * n); for (const [v, i] of to) for (let c = 0; c < n; c++) o[i * n + c] = A[v * n + c]; return o }; return { ...b, P: pick(b.P, 3), N: pick(b.N, 3), C: pick(b.C, b.C.length / b.P.length * 3), solid, thin, glass } }
/** The box of what is drawn. */
const tight = b => { const P = []; for (const L of [b.solid, b.thin, b.glass]) for (const i of L) P.push(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]); return boundsOf(P) }
/** A slice that curled away behind the blade: on the warm plate it has let go again, all but a last bend, like a petal. */
function cupped(b) {
  const { lo, size } = tight(b), bend = 1.15, R = size[2] / bend, P = new Float32Array(b.P.length), N = new Float32Array(b.N.length)
  for (let i = 0; i < P.length; i += 3) { const a = ((b.P[i + 2] - lo[2]) / size[2] - 0.5) * bend, r = R - (b.P[i + 1] - lo[1]), c = cos(a), e = sin(a), y = b.N[i + 1], z = b.N[i + 2]; P[i] = b.P[i]; P[i + 1] = R - r * c; P[i + 2] = r * e; N[i] = b.N[i]; N[i + 1] = y * c + z * e; N[i + 2] = z * c - y * e }
  return { ...b, P, N }
}
const guest = (a, b) => [cos(SIT) * a + sin(SIT) * b, -sin(SIT) * a + cos(SIT) * b] // a: to their right, b: towards them
const yours = (K, i, n, at, f) => K.part('yours' + i, { apart: true, name: n > 1 ? i ? 'A slice you cut' : 'The first piece you cut' : 'The piece you cut', slot: 'yours', step: 'cut', yours: true, at: [at[0], K.tray.at(...at), at[1]] }, f)

/** In any other dish: up to three of your slices, one leaning on the next, laid on the near side when the cook is done. */
export function laidOver(K, d) {
  const all = slicesOf(K, { ...d, slices: { ...d.slices, at: d.slices.at.slice(0, 4) } }, 0.036), some = all.length > 1 ? all.slice(1, 4) : all
  // Where there is room for them: the ground under both must be level, or they would hang between a branch and a plate.
  const R = 0.018, rough = (a, b) => { const h = []; for (let i = 0; i < some.length; i++) for (let k = 0; k < 13; k++) { const w = k * 2.4, q = R * sqrt(k / 12), [x, z] = guest(a + (i - (some.length - 1) / 2) * 0.023 + cos(w) * q, b - 0.004 * i + sin(w) * q); h.push(K.tray.at(x, z)) } h.sort((x, y) => x - y); return h.at(-2) - h[1] + (h[1] < 0.002 ? 0.02 : 0) }
  let best = [0, 0.05], least = rough(0, 0.05); if (least > 0.012) for (let a = -0.1; a <= 0.1; a += 0.0125) for (let b = -0.03; b <= 0.1; b += 0.0125) { const c = rough(a, b) + 0.06 * Math.hypot(a, b - 0.05) + (b < 0.02 ? 0.004 : 0); if (c < least - 0.002) { least = c; best = [a, b] } }
  some.forEach((s, i) => { const [x, z] = guest(best[0] + (i - (some.length - 1) / 2) * 0.023, best[1] - 0.004 * i), to = guest(-0.32, 0.42); yours(K, i + (all.length > 1 ? 1 : 0), all.length, [x, z], () => K.put(s.b, { x, z, to: [to[0], 1, to[1]], yaw: SIT + PI, sink: 0.12, lift: 0.0004 })) })
}

export const CUT = {
  slowcut: { name: 'Your slices', course: 'starter', where: 'board', needs: 'slices', vessels: ['slab', 'frost', 'bark'], slots: p => ({ sauce: p.pick('juicy', { apart: 'yours' }), grain: p.pick('grain'), roe: p.pick('roe', { apart: 'yours' }), leaf: p.pick('leaf') }),
    title: d => `Slow cut ${d.say('yours')}`, line: d => `Cut by your own hand, and laid down in the order it fell. The ${d.say('sauce')} came to see who did it.`,
    build(K, d) {
      const H = d.hues; under(K, d, 'slab', 0.34, 'Hot slab'); const n = d.slices.at.length, size = clamp(0.082 - 0.0017 * n, 0.056, 0.076), lean = 0.9, all = slicesOf(K, d, size), [head, ...rest] = all.length > 1 ? all : [null, ...all], J = H.yours.juice, sap = ramp3(tune(J.c, -0.26, 1.1), tune(J.c, -0.06, 1.15), tune(J.c, 0.1, 1.05)), [ox, oz] = guest(0, -0.018)
      // What ran out of it lies round it, with the sauce in drops along the edge.
      K.part('sap', { name: 'Its own juice', slot: 'yours', step: 'sauce' }, () => K.pool(ox, oz, 0.088, { film: 0.0021, ink: sap, glow: J.c, light: 0.12, wander: 0.22 })); K.part('bed', { name: 'Grain', slot: 'grain', step: 'cook' }, () => K.bed(ox, oz, 0.041, 0.024, { ...riceOf(H.grain, 0.05), c: ramp3(tune(H.grain.flesh.c, -0.12, 1.1), tune(H.grain.flesh.light, 0, 0.9), tune(H.grain.flesh.light, 0.1, 0.6)) }, { n: 420 }))
      // The rounded end crowns it, its open side to the guest.
      if (head) { const f = guest(0, 1), x = ox - f[0] * 0.012, z = oz - f[1] * 0.012; yours(K, 0, all.length, [x, z], () => K.put(head.b, { x, z, to: [f[0] * 0.9, 0.62, f[1] * 0.9], yaw: atan2(-f[0], -f[1]), scale: min(1, 0.054 / max(head.wide, head.long)), sink: 0.2 })) }
      // The slices stand round the heap like the petals of a flower that looks at the guest: the first far left, and each lies over the edge of the one
      // before it, turned a little as tiles are, so that they never meet and none has to climb on the others.
      const m = rest.length, wide = max(...rest.map(s => s.wide), 0.01), thick = max(...rest.map(s => s.thick)), far = s => 0.026 + s.long * 0.42, R = rest.reduce((v, s) => v + far(s) / m, 0), step = min(4.7 / max(1, m - 1), max(0.56, thick / 0.5 / R)), turn0 = Math.asin(clamp(thick / (step * R), 0, 0.62)) * (step * R < wide ? 1 : 0.3), floor = K.tray.at(...guest(0, 0.06))
      rest.forEach((s, i) => { const t = (i - (m - 1) / 2) * step, [ex, ez] = guest(sin(t), cos(t)), [tx, tz] = guest(cos(t), -sin(t)), q = far(s), x = ox + ex * q, z = oz + ez * q, c = cos(turn0), to = [ex * sin(lean) * c + tx * sin(turn0), cos(lean) * c, ez * sin(lean) * c + tz * sin(turn0)], yaw = atan2(-ex, -ez), M = turn(yaw, atan2(to[2], to[1]), -Math.asin(clamp(to[0], -1, 1))); let under0 = 0; for (const L of [s.b.solid, s.b.thin, s.b.glass]) for (const k of L) under0 = min(under0, spun(M, s.b.P[k * 3], s.b.P[k * 3 + 1], s.b.P[k * 3 + 2])[1]); yours(K, i + (head ? 1 : 0), all.length, [x, z], () => K.put(s.b, { x, z, to, yaw, y: floor - under0 - 0.0006 })) })
      const roe = { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c }, side = [[-0.094, 0.004], [0.094, 0.012], [0.052, -0.074]], c = of(H.leaf.flesh), sauce = ramp3(tune(H.sauce.juice.c, -0.3, 1.1), H.sauce.juice.c, tune(H.sauce.juice.c, 0.1, 1.1)), G = (a, b) => K.within(...guest(a, b - 0.018))
      K.part('drops', { name: 'Sauce', slot: 'sauce', step: 'sauce' }, () => K.dots(Array.from({ length: 13 }, (_, i) => { const a = -1.9 + i * 0.317, q = 0.102 + 0.004 * sin(i * 2.2); return G(sin(a) * q, cos(a) * q) }), 0.0046, { ink: sauce, glow: H.sauce.glow.c, light: 0.25 }))
      K.part('roe', { name: 'Roe', slot: 'roe', step: 'garnish' }, () => side.forEach(([a, b], i) => { const [x, z] = G(a, b); K.roe(x, z, 0.0085 - 0.001 * i, 13 - 2 * i, { ...roe, s: 0.0027 }) }))
      K.part('leaves', { name: 'Young leaves', slot: 'leaf', step: 'garnish' }, () => { for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.24, q = 0.052 + 0.014 * (i % 2), [x, z] = guest(sin(a) * q, cos(a) * q - 0.018); K.sprig(x, z, 0.034 * (1 - 0.06 * (i % 4)), { y: K.base.at(x, z) - 0.001, yaw: atan2(...guest(sin(a), cos(a)).reverse()), open: 0.5 + 0.12 * (i % 3), curl: 0.5, ink: c, edge: c(1), rim: 0.2, lit: 0.4, glow: H.leaf.glow.c, ruffle: 0.5 }) } })
      // It is not over: feelers have come up behind the slices to look at the guest.
      K.part('feelers', { name: 'What is left of it, looking', slot: 'yours', step: 'serve', life: { breath: 0.2, tempo: 0.3 } }, () => { const skin = of(H.yours.skin); for (let i = 0; i < 5; i++) { const a = PI + (i - 2) * 0.42, [x, z] = guest(sin(a) * 0.03, cos(a) * 0.03 - 0.018); K.tendril(x, z, 0.075 * (1 - 0.13 * Math.abs(i - 2)), atan2(...guest(0.3 * (i - 2), 1).reverse()), { ink: skin, glow: H.yours.glow.c, tip: H.yours.glow.c }) } })
      K.steam([ox, K.tray.at(ox, oz) + 0.004, oz], 0.09, { tint: tune(H.yours.glow.c, 0.1, 0.35), strength: 0.7 })
    } },
}
