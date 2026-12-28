// What you cut yourself, on a plate. The slices come from the slow knife as a tale of its cuts (src/knife/slices.js); the thing is grown again and cut
// at the very same places, so these are the same slices, to the hundredth of a millimetre. They keep their own colours and are not cooked.
import { planesOf } from '../knife/slices.js'
import { growItem } from '../pantry/grow.js'
import { bitOf, boundsOf, coarse } from './bits.js'
import { of, riceOf } from './forms.js'
import { under } from './forms-more.js'
import { clamp, cos, max, min, PI, ramp3, sin, tune } from './palette.js'
const { sqrt, atan2 } = Math, SIT = 0.5 // where the guest sits, as in make.js

/** Every slice as a bit with its fresh face up and the thing's own top towards +z, one scale for all: { b, wide, thick, long }, the end of the thing first. size: the widest one, in metres. */
export function slicesOf(K, d, size) {
  const { slices: s, items } = d, phone = K.fine < 0.5, n = s.at.length, turnsTo = s.axis === 'y' ? ([x, y, z]) => [-z, -y, -x] : s.axis === 'z' ? ([x, y, z]) => [x, -z, y] : ([x, y, z]) => [-z, -x, y]
  const raw = s.at.map((_, i) => { const m = growItem(items.yours, { cuts: planesOf(s, i), detail: (phone ? 0.1 : 0.2) + 0.5 / (n + 6) }); if (!m.index.length || m.piece?.empty) return null; const b = bitOf(m, { strays: true }), T = A => { const o = new Float32Array(A.length); for (let k = 0; k < A.length; k += 3) o.set(turnsTo([A[k], A[k + 1], A[k + 2]]), k); return o }; return { ...b, P: T(b.P), N: T(b.N) } }).filter(b => b && b.P.length > 30)
  const box = raw.map(b => tight(b)), k = size / max(...box.map(q => max(q.size[0], q.size[2])), 1e-6)
  return raw.map((b, i) => { const { mid, size: e } = box[i], P = new Float32Array(b.P.length); for (let j = 0; j < P.length; j++) P[j] = (b.P[j] - mid[j % 3]) * k; let q = { ...b, P }; const many = (b.solid.length + b.thin.length + b.glass.length) / 3, most = phone ? 2600 : 9000; if (many > most) q = coarse(q, phone ? 44 : 84); if (s.curl) q = rolled(q, e[1] * k); const r = tight(q); return { b: q, wide: r.size[0], long: r.size[2], thick: r.size[1] } })
}
/** The box of what is drawn: the engine ties a mesh to its foot with a point of its own. */
const tight = b => { const P = []; for (const L of [b.solid, b.thin, b.glass]) for (const i of L) P.push(b.P[i * 3], b.P[i * 3 + 1], b.P[i * 3 + 2]); return boundsOf(P) }
/** A ribbon that rolled up behind the blade, its spiral upright. */
function rolled(b, t) {
  const { lo, size } = tight(b), r0 = max(t * 0.9, size[2] * 0.045), pitch = t * 1.35, P = new Float32Array(b.P.length), N = new Float32Array(b.N.length)
  for (let i = 0; i < P.length; i += 3) { const s = max(0, b.P[i + 2] - lo[2]), a = (sqrt(r0 * r0 + pitch * s / PI) - r0) * 2 * PI / pitch, r = r0 + pitch * a / 2 / PI + b.P[i + 1], c = cos(a), e = sin(a); P[i] = c * r; P[i + 1] = b.P[i]; P[i + 2] = -e * r; const [x, y, z] = [b.N[i], b.N[i + 1], b.N[i + 2]]; N[i] = c * y - e * z; N[i + 1] = x; N[i + 2] = -e * y - c * z }
  const m = tight({ ...b, P }).mid; for (let i = 0; i < P.length; i++) P[i] -= m[i % 3]; return { ...b, P, N }
}
const guest = (a, b) => [cos(SIT) * a + sin(SIT) * b, -sin(SIT) * a + cos(SIT) * b] // a: to their right, b: towards them
const yours = (K, i, n, at, f) => K.part('yours' + i, { apart: true, name: n > 1 ? i ? 'A slice you cut' : 'The first piece you cut' : 'The piece you cut', slot: 'yours', step: 'cut', yours: true, at: [at[0], K.tray.at(...at), at[1]] }, f)

/** In any other dish: up to three of your slices, one leaning on the next, laid on the near side when the cook is done. */
export function laidOver(K, d) {
  const all = slicesOf(K, { ...d, slices: { ...d.slices, at: d.slices.at.slice(0, 4) } }, 0.036), some = all.length > 1 ? all.slice(1, 4) : all
  some.forEach((s, i) => { const [x, z] = guest((i - (some.length - 1) / 2) * 0.023, 0.05 - 0.004 * i), to = guest(-0.32, 0.42); yours(K, i + (all.length > 1 ? 1 : 0), all.length, [x, z], () => K.put(s.b, { x, z, to: [to[0], 1, to[1]], yaw: SIT + PI, sink: 0.12, lift: 0.0004 })) })
}

export const CUT = {
  slowcut: { name: 'Your slices', course: 'starter', where: 'board', needs: 'slices', vessels: ['slab', 'frost', 'bark'], slots: p => ({ sauce: p.pick('juicy', { apart: 'yours' }), grain: p.pick('grain'), roe: p.pick('roe', { apart: 'yours' }), leaf: p.pick('leaf') }),
    title: d => `Slow cut ${d.say('yours')}`, line: d => `Cut by your own hand, and laid down in the order it fell. The ${d.say('sauce')} came to see who did it.`,
    build(K, d) {
      const H = d.hues; under(K, d, 'slab', 0.34, 'Hot slab'); const n = d.slices.at.length, size = clamp(0.074 - 0.0016 * n, 0.05, 0.072), all = slicesOf(K, d, size), [head, ...rest] = all.length > 1 ? all : [null, ...all], J = H.yours.juice, sap = ramp3(tune(J.c, -0.26, 1.1), tune(J.c, -0.06, 1.15), tune(J.c, 0.1, 1.05)), [ox, oz] = guest(0, -0.018)
      // What ran out of it lies round it, with the sauce in drops along the edge.
      K.part('sap', { name: 'Its own juice', slot: 'yours', step: 'sauce' }, () => K.pool(ox, oz, 0.088, { film: 0.0021, ink: sap, glow: J.c, light: 0.12, wander: 0.22 })); K.part('bed', { name: 'Grain', slot: 'grain', step: 'cook' }, () => K.bed(ox, oz, 0.047, 0.027, riceOf(H.grain, 0.05), { n: 460 }))
      // The slices stand round the heap like the leaves of a flower that looks at the guest: the first far left, each on the one before it.
      const m = rest.length, wideOf = s => max(s.wide, s.long * 0.6), span = min(4.5, 0.6 * max(1, m - 1) + 0.5), low = d.slices.curl
      rest.forEach((s, i) => { const t = m > 1 ? i / (m - 1) - 0.5 : 0, [ex, ez] = guest(sin(t * span), cos(t * span)), a = atan2(ez, ex), R = 0.046 + wideOf(s) * 0.17, x = ox + cos(a) * R, z = oz + sin(a) * R, up = low ? 0.62 : 0.86; yours(K, i + (head ? 1 : 0), all.length, [x, z], () => K.put(s.b, { x, z, to: [cos(a) * sin(up), cos(up), sin(a) * sin(up)], yaw: atan2(-cos(a), -sin(a)), sink: 0.03, lift: 0.0003 })) })
      // The rounded end crowns it, its open side to the guest.
      if (head) { const [x, z] = [ox, oz], f = guest(0, 1); yours(K, 0, all.length, [x, z], () => K.put(head.b, { x: x - f[0] * 0.008, z: z - f[1] * 0.008, to: [f[0] * 0.75, 0.75, f[1] * 0.75], yaw: atan2(-f[0], -f[1]), scale: min(1, 0.052 / max(head.wide, head.long)), sink: 0.1 })) }
      const roe = { c: H.roe.flesh.light, heart: H.roe.skin.c, glow: H.roe.glow.c }, side = [[-0.094, 0.004], [0.094, 0.012], [0.052, -0.074]], c = of(H.leaf.flesh), sauce = ramp3(tune(H.sauce.juice.c, -0.3, 1.1), H.sauce.juice.c, tune(H.sauce.juice.c, 0.1, 1.1)), G = (a, b) => K.within(...guest(a, b - 0.018))
      K.part('drops', { name: 'Sauce', slot: 'sauce', step: 'sauce' }, () => K.dots(Array.from({ length: 13 }, (_, i) => { const a = -1.9 + i * 0.317, q = 0.102 + 0.004 * sin(i * 2.2); return G(sin(a) * q, cos(a) * q) }), 0.0046, { ink: sauce, glow: H.sauce.glow.c, light: 0.25 }))
      K.part('roe', { name: 'Roe', slot: 'roe', step: 'garnish' }, () => side.forEach(([a, b], i) => { const [x, z] = G(a, b); K.roe(x, z, 0.0085 - 0.001 * i, 13 - 2 * i, { ...roe, s: 0.0027 }) }))
      K.part('leaves', { name: 'Young leaves', slot: 'leaf', step: 'garnish' }, () => { for (let i = 0; i < 9; i++) { const a = PI + (i - 4) * 0.24, q = 0.04 + 0.012 * (i % 2), [x, z] = guest(sin(a) * q, cos(a) * q - 0.018); K.sprig(x, z, 0.034 * (1 - 0.06 * (i % 4)), { y: K.tray.at(x, z) - 0.002, yaw: atan2(...guest(sin(a), cos(a)).reverse()), open: 0.5 + 0.12 * (i % 3), curl: 0.5, ink: c, edge: c(1), rim: 0.2, lit: 0.4, glow: H.leaf.glow.c, ruffle: 0.5 }) } })
      // It is not over: feelers have come up behind the slices to look at the guest.
      K.part('feelers', { name: 'What is left of it, looking', slot: 'yours', step: 'serve', life: { breath: 0.2, tempo: 0.3 } }, () => { const skin = of(H.yours.skin); for (let i = 0; i < 5; i++) { const a = PI + (i - 2) * 0.42, [x, z] = guest(sin(a) * 0.03, cos(a) * 0.03 - 0.018); K.tendril(x, z, 0.075 * (1 - 0.13 * Math.abs(i - 2)), atan2(...guest(0.3 * (i - 2), 1).reverse()), { ink: skin, glow: H.yours.glow.c, tip: H.yours.glow.c }) } })
      K.steam([ox, K.tray.at(ox, oz) + 0.004, oz], 0.09, { tint: tune(H.yours.glow.c, 0.1, 0.35), strength: 0.7 })
    } },
}
