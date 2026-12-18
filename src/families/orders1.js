// Families of team orders1: the older flowering plants and the monocots, grown alien. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { stock } from '../grow.js'
import { add, clamp, cross, curve, dist, frame, GOLDEN, lerp, mix, mul, norm, sub, TAU } from '../core/math.js'
import { ride } from '../parts/ride.js'
import { berries, blade, bladeFrame, foot, groundLeaf, hood, hoodOptions, snake, stalk, tuber } from '../parts/orders1.js'
import { boat, paddle, ringed, sheaths, zigzag } from '../parts/orders1-paddle.js'

/** The side of a plant the default camera sees, so a hero part can face it. */
const FACE = 1.07
const fd = a => [Math.cos(a), 0, Math.sin(a)]

defineFamily({
  id: 'hoodlamp', poster: 3, name: 'Hoodlamps', habitat: 'mire', echo: 'arums and cobra lilies',
  about: 'One great furled hood round a spike that warms and lights the air inside it. The hood breathes, light climbs the spike in waves, and the long-tailed kinds let their tails go looking.',
  height: [0.9, 4.5], skins: { plain: 3, mottled: 2, spotted: 1, marbled: 1 }, roots: { web: 3, none: 1 }, nouns: ['hood', 'lamp', 'cowl', 'monk', 'lantern'],
  genes: { hoodSize: [0.85, 1.15, 1, 'Hood size', 'shape'], rootReach: [0.3, 0.7], leaves: [2, 7, 4, 'Leaves', 'shape'], breath: [0.15, 0.6], beat: [0.1, 0.45], tempo: [0.1, 0.3], restless: [0.4, 1.3], shy: [0.2, 1], wave: [0, 0.3], run: [0.5, 1], dots: [0, 0.4], signal: [0.2, 0.6], train: [1.5, 4], sharp: [0.3, 0.9], veins: [0.3, 0.8] },
  build(ctx, m) {
    const { rng, g, height: H, pal } = ctx, plan = ctx.once('plan', r => r.weighted({ titan: 2, cobra: 3, lantern: 2, mire: 2 })), o = ctx.once('hood', r => hoodOptions(r, plan))
    const face = FACE + rng.range(-0.6, 0.6), corm = H * { titan: 0.075, cobra: 0.045, lantern: 0.06, mire: 0.09 }[plan], mottled = rng.chance(0.75)
    const lo = ctx.once('leaf', r => ({ shape: { titan: 'lance', cobra: r.pick(['ellipse', 'lance']), lantern: r.pick(['heart', 'arrow']), mire: 'paddle' }[plan], droop: plan === 'mire' ? r.range(-0.1, 0.1) : r.range(0.15, 0.55), cup: plan === 'mire' ? r.range(1, 1.5) : r.range(0.05, 0.35), fold: r.range(0, 0.14), wave: r.range(0, 1), veins: r.int(3, 7), tone: r.range(0, 0.15), seed: r.range(0, 30), slits: r.chance(0.25) ? r.int(3, 6) : 0 }))
    const skin = (t, p, r) => mottled ? snake(ctx, pal.stemAt(0.1 + t * 0.55), p, 1 / (r * 3), 3) : pal.stemAt(0.1 + t * 0.55)
    stock.roots(ctx, m, foot(corm)); tuber(ctx, m, corm, { seed: rng.range(0, 40) })
    // A stalk from the tuber and the hood on it.
    const one = (base, top, faceDir, S, ph, sway = 0.45, tailMax = 2, nod = 0) => {
      const bend = mul(norm(add(faceDir, [0.3, 0, -0.2])), dist(base, top) * rng.range(-0.08, 0.08)), pts = curve([base, add(lerp(base, top, 0.5), bend), top], ctx.k(14, 6)), r1 = S * 0.036, r0 = r1 * 1.3
      stalk(ctx, m, pts, t => mix(r0, r1, t) * (1 + 0.5 * Math.exp(-t * 18)), { to: sway, phase: ph, color: (t, a, p) => skin(t, p, r0) })
      const up = norm(sub(top, pts[pts.length - 2])), dir = nod ? norm(add(up, mul(faceDir, nod))) : up
      m.bind(sway, ph); hood(ctx, m, frame(top, dir, faceDir), S, o, { phase: ph, tailMax })
    }
    const ring = (n, from, to, spread, make) => { const a0 = face + Math.PI + rng.range(-0.4, 0.4); for (let i = 0; i < n; i++) make(a0 + (i - (n - 1) / 2) / Math.max(1, n - 1) * spread + rng.range(-0.25, 0.25), mix(from, to, rng.next()), i) }
    if (plan === 'titan') {
      const S = H * 0.95 / (0.06 + Math.max(0.78, o.spikeLen + 0.06)) * g.hoodSize
      one([0, corm * 0.3, 0], [0, corm * 0.3 + S * 0.08, 0], fd(face), S, 0, 0.12)
      if (rng.chance(0.7)) parasol(ctx, m, add(mul(fd(face + Math.PI + rng.range(-1, 1)), H * rng.range(0.28, 0.42)), [0, 0, 0]), H * rng.range(0.55, 0.9), H, lo, skin)
    } else if (plan === 'cobra') {
      // One to three hoods; some nod, hanging their hoods over the mud.
      const n = rng.weighted({ 1: 5, 2: 3, 3: 2 }) * 1, nod = rng.chance(0.3) ? rng.range(0.5, 1.1) : 0
      for (let i = 0; i < n; i++) {
        const a = i ? face + (i % 2 ? 1 : -1) * rng.range(0.6, 1.2) : face, S = H * (i ? rng.range(0.28, 0.36) : 0.44) * g.hoodSize, h = H * (i ? rng.range(0.25, 0.42) : rng.range(0.4, 0.52))
        one([0, corm * 0.4, 0], add(mul(fd(a), H * (i ? 0.1 : 0.04)), [0, h, 0]), fd(a), S, i * 0.37, 0.55, Math.max(0.3, (h + S * (nod ? 0.1 : 0.45) - H * 0.06) / S), nod)
      }
      for (let i = 0, n = rng.int(1, 2); i < n; i++) umbrella(ctx, m, mul(fd(face + Math.PI + rng.range(-0.8, 0.8)), H * 0.05), H * rng.range(0.82, 1), H * rng.range(0.2, 0.28), rng.int(3, 7), lo, skin, 0.2 + i * 0.3)
    } else if (plan === 'lantern') {
      const n = rng.int(3, 5), spread = rng.range(2.2, 3.6)
      for (let i = 0; i < n; i++) { const a = face + (i / Math.max(1, n - 1) - 0.5) * spread + rng.range(-0.2, 0.2), S = H * rng.range(0.24, 0.36) * g.hoodSize, h = H * rng.range(0.15, 0.62); one([Math.cos(a) * corm * 0.4, corm * 0.5, Math.sin(a) * corm * 0.4], add(mul(fd(a), H * rng.range(0.05, 0.22)), [0, h, 0]), fd(a + rng.range(-0.3, 0.3)), S, i / n, 0.5, Math.max(0.3, (h - H * 0.1) / S)) }
      ring(g.leaves, 0.25, 0.5, TAU * 0.8, (a, s, i) => groundLeaf(ctx, m, [Math.cos(a) * corm * 0.6, corm * 0.3, Math.sin(a) * corm * 0.6], fd(a), { stalk: H * s, len: H * rng.range(0.2, 0.32), tilt: rng.range(-0.25, 0.3), lean: rng.range(0.3, 0.7), o: lo, phase: 0.3 + i * 0.17, pattern: mottled }))
      if (rng.chance(0.5)) { const a = face + rng.range(1.8, 2.6) * rng.sign(), h = H * rng.range(0.25, 0.45), top = add(mul(fd(a), H * 0.12), [0, h, 0]), pts = curve([[0, corm * 0.4, 0], add(mul(fd(a), H * 0.03), [0, h * 0.5, 0]), top], ctx.k(10, 5)); stalk(ctx, m, pts, t => H * 0.012 * (1.2 - 0.4 * t), { to: 0.4, phase: 0.8, color: (t, a2, p) => skin(t, p, H * 0.012) }); m.bind(0.4, 0.8); berries(ctx, m, frame(top, norm(sub(top, pts[pts.length - 2]))), H * rng.range(0.1, 0.16), { phase: 0.8 }) }
    } else {
      const S = H * 0.88 * g.hoodSize
      ring(Math.max(2, Math.round(g.leaves * 0.6)), 0.03, 0.1, 3, (a, s, i) => groundLeaf(ctx, m, [Math.cos(a) * corm * 0.7, corm * 0.25, Math.sin(a) * corm * 0.7], fd(a), { stalk: H * s, len: H * rng.range(0.3, 0.52), tilt: rng.range(0.9, 1.3), lean: 0.4, o: lo, phase: i * 0.13, r: H * 0.026, pattern: mottled }))
      one([0, corm * 0.1, 0], [Math.cos(face) * corm * 0.3, corm * 0.1 + S * 0.03, Math.sin(face) * corm * 0.3], fd(face), S, 0, 0.08, 0.4)
    }
  },
})

/** A leaf like a small tree: one mottled stalk that splits into three arms of leaflets. */
function parasol(ctx, m, base, h, H, lo, skin) {
  const { rng } = ctx, top = add(base, [0, h, 0]), ph = rng.next(), reach = H * 0.32, A = H * 0.03, r = H * 0.016
  const pts = curve([base, add(base, [rng.range(-1, 1) * H * 0.02, h * 0.5, rng.range(-1, 1) * H * 0.02]), top], ctx.k(14, 6))
  ride(m, p => [A, clamp((p[1] - base[1]) / h) * 0.3, ph], () => stalk(ctx, m, pts, t => r * (1.3 - 0.5 * t) * (1 + 0.5 * Math.exp(-t * 14)), { phase: ph, color: (t, a, p) => skin(t, p, r) }))
  ride(m, p => [A, 0.3 + 0.7 * clamp(dist(p, top) / reach), ph], () => {
    const a0 = rng.range(0, TAU)
    for (let i = 0; i < 3; i++) {
      const a = a0 + i / 3 * TAU + rng.range(-0.3, 0.3), L = reach * rng.range(0.75, 1), arm = []; let p = top, d = norm(add(fd(a), [0, 0.65, 0]))
      for (let j = 0; j <= 10; j++) { arm.push(p); p = add(p, mul(d, L / 10)); d = norm(add(d, [0, -0.09, 0])) }
      stalk(ctx, m, arm, t => r * 0.55 * (1 - 0.6 * t), { phase: ph, color: (t, a2, q) => skin(0.6 + t * 0.4, q, r * 0.5) })
      for (let k = 0, n = rng.int(5, 8); k < n; k++) { const t = 0.2 + 0.8 * (k + 0.5) / n, q = arm[Math.round(t * 10)], d2 = norm(sub(arm[Math.min(10, Math.round(t * 10) + 1)], arm[Math.max(0, Math.round(t * 10) - 1)])), side = norm([-d2[2], 0, d2[0]]), s = k % 2 ? 1 : -1; blade(ctx, m, bladeFrame(q, norm(add(add(mul(side, s), mul(d2, 0.6)), [0, 0.12, 0]))), H * rng.range(0.07, 0.1) * (1.15 - t * 0.3), lo, { phase: ph }) }
    }
  })
  m.at()
}

/** A leaf held over the hood like an umbrella: a tall stalk and a flat whorl of leaflets. */
function umbrella(ctx, m, base, h, L, n, lo, skin, ph) {
  const { rng } = ctx, H = ctx.height, top = add(base, [rng.range(-1, 1) * H * 0.04, h, rng.range(-1, 1) * H * 0.04]), pts = curve([base, add(lerp(base, top, 0.5), [rng.range(-1, 1) * H * 0.03, 0, rng.range(-1, 1) * H * 0.03]), top], ctx.k(14, 6)), r = H * 0.011, A = L * 0.12
  ride(m, p => [A, clamp((p[1] - base[1]) / h) * 0.4, ph], () => stalk(ctx, m, pts, t => r * (1.25 - 0.4 * t), { phase: ph, color: (t, a, p) => skin(t, p, r) }))
  const a0 = rng.range(0, TAU), tilt = rng.range(-0.15, 0.25)
  for (let i = 0; i < n; i++) blade(ctx, m, bladeFrame(top, norm(add(fd(a0 + i / n * TAU), [0, tilt, 0]))), L * rng.range(0.8, 1.1), lo, { phase: ph, amp: 0.12, along: [0.4, 1] })
  m.at()
}

defineFamily({
  id: 'paddlefire', poster: 4, name: 'Paddlefires', habitat: 'canopy', echo: 'bananas, heliconias and birds of paradise',
  about: 'Fans of enormous paddles that the wind tears into ribbons, and beaked boats stacked in zigzags. Each boat throws up blades of flame, and they flicker in turn.',
  height: [2.2, 9], skins: { plain: 4, mottled: 1, banded: 1 }, roots: { none: 3, sprawl: 1 }, nouns: ['paddle', 'fan', 'torch', 'flame', 'beak'],
  genes: { leaves: [5, 14, 9, 'Leaves', 'shape'], tears: [0, 9, 4, 'Tears', 'shape'], boats: [3, 9, 6, 'Boats', 'tips'], rootReach: [0.3, 0.6], tempo: [0.2, 0.5], beat: [0.1, 0.4], spark: [0.3, 0.8], signal: [0.3, 0.8], run: [0.3, 0.8], restless: [0, 0.3], shy: [0, 0.6], wave: [0.2, 0.6], sharp: [0.4, 0.9], train: [1.5, 3.5] },
  build(ctx, m) {
    const { rng, g, height: H } = ctx, plan = ctx.once('plan', r => r.weighted({ fan: 2, clump: 3, bird: 2 })), face = FACE + rng.range(-0.5, 0.5), up = [0, 1, 0], ax = [-Math.sin(face), 0, Math.cos(face)], fn = fd(face)
    const lo = ctx.once('leaf', r => ({ droop: r.range(0.3, 0.8), tears: g.tears * (plan === 'bird' ? 0.3 : 1), open: r.range(0.02, 0.06), slant: r.range(0.04, 0.12), fold: r.range(0, 0.5), veins: r.int(24, 50), edge: r.chance(0.4) ? r.range(0.3, 0.7) : 0, rib: r.chance(0.35) ? 1 : 0, tone: r.range(-0.1, 0.1) }))
    const bo = ctx.once('boat', r => ({ width: r.range(0.13, 0.2), depth: r.range(0.6, 1.1), beak: r.range(0.4, 1.1), flames: r.int(2, 5), flameLen: r.range(0.5, 1), tongue: r.chance(0.6), band: r.chance(0.5) ? 1 : 0 }))
    stock.roots(ctx, m, foot(H * 0.04))
    if (plan === 'fan') {
      // A woody trunk and one flat fan of leaves square to it, turned to face you.
      const top = ringed(ctx, m, [0, 0, 0], H * (rng.chance(0.25) ? 0.06 : rng.range(0.3, 0.48)), H * 0.035, H * 0.028, { lean: mul(fn, rng.range(-0.05, 0.05)) }), n = g.leaves + 2, spread = rng.range(1.2, 1.45)
      const order = Array.from({ length: n }, (_, i) => (i / (n - 1) - 0.5) * 2 * spread).sort((a, b) => Math.abs(b) - Math.abs(a))
      order.forEach((th, i) => { const L = H * rng.range(0.26, 0.38) * (1 - Math.abs(th) * 0.12); paddle(ctx, m, add(top, [0, H * 0.025 * (1 - Math.abs(th) / spread), 0]), norm(add(mul(up, Math.cos(th)), mul(ax, Math.sin(th)))), fn, H * rng.range(0.2, 0.3), L, L * rng.range(0.16, 0.22), { ...lo, sheath: 0.35 }, { phase: i * 0.618, bf: 0.35 }) })
      for (let i = 0, k = rng.int(2, 4); i < k; i++) { const s = i % 2 ? 1 : -1, d = norm(add(add(mul(up, 0.45), mul(ax, s * rng.range(0.2, 0.7))), mul(fn, 0.8))); zigzag(ctx, m, add(top, add(mul(ax, s * H * 0.02), mul(fn, H * 0.03))), d, norm(cross(d, fn)), g.boats, H * rng.range(0.09, 0.12), bo, { phase: 0.3 + i * 0.2, bf: 0.35 }) }
    } else if (plan === 'clump') {
      // Stems of wrapped sheaths, each with a spiral of arching paddles and a stack of boats, upright or hanging.
      const k = rng.int(1, 4), hang = rng.chance(0.55)
      for (let j = 0; j < k; j++) {
        const a = j * GOLDEN + face, off = j ? H * rng.range(0.08, 0.18) : 0, h = H * (j ? rng.range(0.32, 0.5) : rng.range(0.45, 0.6)), base = mul(fd(a), off), top = sheaths(ctx, m, base, h, H * 0.045, H * 0.03, rng.int(5, 8), { phase: j * 0.3, lean: mul(fd(a), off ? 0.06 : 0) })
        const n = Math.max(4, Math.round(g.leaves * (j ? 0.45 : 0.7))), lc = { ...lo, droop: lo.droop * 1.4 + 0.2 }
        for (let i = 0; i < n; i++) { const b = a + i * GOLDEN * 1.3, el = rng.range(0.95, 1.4), dir = norm(add(mul(up, Math.cos(el)), mul(fd(b), Math.sin(el)))), L = H * rng.range(0.3, 0.44); paddle(ctx, m, add(top, [0, -H * 0.01 * i, 0]), dir, norm(add(up, mul(fd(b), -0.8))), H * rng.range(0.1, 0.18), L, L * rng.range(0.18, 0.24), lc, { phase: j * 0.3 + i * 0.13, bf: 0.5 }) }
        if (!j || rng.chance(0.5)) {
          // A stalk carries the stack clear of the leaves first.
          const b = face + rng.range(-1, 1), out = add(top, add(mul(fd(b), H * 0.12), [0, hang ? H * 0.02 : H * 0.1, 0])), pts = curve([top, add(top, add(mul(fd(b), H * 0.05), [0, H * 0.06, 0])), out], ctx.k(10, 5))
          stalk(ctx, m, pts, t => H * 0.012 * (1 - 0.3 * t), { from: 0.5, to: 0.6, phase: j * 0.3 + 0.5, color: t => ctx.pal.stemAt(0.6 + t * 0.3) })
          const d = hang ? norm(add(mul(fd(b), 0.3), [0, -1, 0])) : norm(add(up, mul(fd(b), 0.25))); zigzag(ctx, m, out, d, norm(cross(d, fd(b + Math.PI / 2))), g.boats + (hang ? 3 : 0), H * rng.range(0.07, 0.1), bo, { phase: j * 0.3 + 0.5, bf: 0.6, hang })
        }
      }
    } else {
      // No stem: a fan of paddles from the ground, and tall stalks each ending in a level boat, some with a second above it.
      const n = g.leaves
      for (let i = 0; i < n; i++) { const th = (i / Math.max(1, n - 1) - 0.5) * 1.9 + rng.range(-0.1, 0.1), L = H * rng.range(0.24, 0.34); paddle(ctx, m, [0, 0, 0], norm(add(mul(up, Math.cos(th)), mul(ax, Math.sin(th)))), fn, H * rng.range(0.32, 0.48), L, L * rng.range(0.14, 0.2), lo, { phase: i * 0.618 }) }
      for (let i = 0, k = rng.int(2, 5); i < k; i++) {
        const b = face + rng.range(-1.3, 1.3), h = H * rng.range(0.5, 0.92), top = add(mul(fd(b), H * 0.08), [0, h, 0]), pts = curve([[0, 0, 0], add(mul(fd(b), H * 0.02), [0, h * 0.5, 0]), top, add(top, mul(fd(b), H * 0.04))], ctx.k(14, 6))
        stalk(ctx, m, pts, t => H * 0.011 * (1.3 - 0.5 * t), { to: 0.55, phase: i * 0.21, color: t => ctx.pal.stemAt(0.3 + t * 0.6) })
        const y = norm(add(fd(b), [0, 0.12, 0])), z = norm(sub(up, mul(y, y[1]))), L = H * rng.range(0.18, 0.25), stack = rng.chance(0.4) ? 2 : 1
        for (let s = 0; s < stack; s++) { const ys = norm(add(y, [0, s * 0.25, 0])), zs = norm(sub(up, mul(ys, ys[1]))); m.bind(0.55, i * 0.21); boat(ctx, m, { o: add(pts[pts.length - 1], mul(z, L * 0.18 * s)), y: ys, z: zs, x: cross(ys, zs) }, L * (1 - s * 0.25), { ...bo, flameLen: bo.flameLen * 1.2, flames: bo.flames + 1 }, { phase: i * 0.21 + s * 0.1, amp: 0.06, along: 0.6 }) }
      }
    }
  },
})
