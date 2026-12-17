// Families of team gaps. See docs/CONTRACTS.md.
import { defineFamily } from './registry.js'
import { add, clamp, cross, curve, dist, frame, GOLDEN, mad, mix, mul, norm, perp, rotate, smooth, steer, sub, TAU } from '../core/math.js'
import { fbm, noise } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { bough } from '../parts/ride.js'
import { along, CUP, deadLimb, strand, wood } from '../parts/gaps.js'

defineFamily({
  id: 'beardmoss', poster: 3, name: 'Beardmosses', habitat: 'sky', echo: 'Spanish moss and old man’s beard', about: 'A dead bough hung with curtains of fine curling strands. They comb the air for drifting spores, and every spore they catch goes on glowing.',
  height: [2.2, 7], skins: { mottled: 3, plain: 2 }, nouns: ['beard', 'curtain', 'shroud', 'fleece', 'veil'],
  genes: { spread: [0.36, 0.6], girth: [0.024, 0.042], arms: [0, 5, 2, 'Dead limbs', 'shape'], coverDensity: [0.7, 1.4], tendrilLength: [0.35, 0.9], curl: [0.3, 1.4], motes: [0.2, 1, 0.6, 'Caught spores', 'cover'], restless: [0.3, 1], wave: [0.2, 0.6], dots: [0.4, 1], run: [0.2, 0.6], signal: [0.12, 0.35], train: [2, 5], sharp: [0.5, 1], spark: [0, 0.4], breath: [0, 0], beat: [0, 0] },
  build(ctx, m) {
    const { rng, g, pal, height: H } = ctx, o = rng.range(0, 99), host = ctx.once('host', r => r.weighted({ arch: 3, snag: 3, leaner: 2, hoop: 1.2 })), w0 = H * g.girth, hosts = []
    const kind = ctx.once('beard', r => r.weighted({ curl: 3, beard: 3, lace: 2, tassel: 2 })), limb = (q, d, L, r0, droop = 0.1) => hosts.push(deadLimb(ctx, m, q.p, d, L, r0, { bind: [q.f, 0.1], tone: 0.05 + q.f, droop }))
    if (host === 'arch') { // the stock bough, with limbs thrown sideways so the curtains have depth
      const B = bough(ctx, m, { span: g.spread, girth: g.girth }), br = t => w0 * (1.3 - t * 1.15) * (1 + 0.9 * Math.exp(-t * 22)), top = Array.from({ length: 48 }, (_, i) => { const t = mix(0.26, 0.98, i / 47); return { p: B.at(t), r: br(t), f: t * 0.35 } }); hosts.push(top)
      for (let i = 0; i < Math.round(g.arms); i++) { const q = top[Math.round(rng.range(0.1, 0.85) * 47)]; limb(q, norm([rng.range(-0.3, 0.7), rng.range(0.15, 0.6), i % 2 ? 1 : -1]), H * rng.range(0.2, 0.4), q.r * rng.range(0.45, 0.65)) }
    } else if (host === 'snag') { // a dead tree: broken trunk, limbs that rise and hang
      const lean = rng.range(-0.2, 0.2), top = H * rng.range(0.55, 0.8), z = rng.range(-1, 1) * H * 0.04, pts = curve([[0, 0, 0], [lean * H * 0.08, top * 0.35, z * 0.3], [lean * H * 0.22, top * 0.7, z], [lean * H * 0.3, top, z * 0.5]], ctx.k(28, 10)), R = t => w0 * 0.85 * (1 - t * 0.55) * (1 + 1.5 * Math.exp(-t * 12)) * (1 - 0.75 * smooth(0.9, 1, t))
      const trunk = wood(ctx, m, pts, R, t => t * top / H * 0.3), n = 3 + Math.round(g.arms * 0.8), a0 = rng.range(0, TAU)
      for (let i = 0; i < n; i++) { const t = mix(0.45, 0.97, (i + rng.next()) / n), q = trunk[Math.round(t * (trunk.length - 1))], a = a0 + i * GOLDEN * 1.3; limb(q, norm([Math.cos(a), rng.range(0.05, 0.55), Math.sin(a)]), H * rng.range(0.28, 0.48) * (1.15 - t * 0.4), q.r * rng.range(0.55, 0.75), rng.range(0.04, 0.11)) }
    } else if (host === 'leaner') { // a fallen trunk caught at a slant: the curtain is a long triangle
      const s = H * g.spread, z = () => rng.range(-1, 1) * H * 0.06, pts = curve([[-s, 0, 0], [-s * 0.45, H * 0.4, z()], [s * 0.1, H * 0.72, z()], [s * 0.6, H * 0.92, z()], [s * 0.95, H * 0.97, z()]], ctx.k(40, 14)), R = t => w0 * (1.4 - t * 1.1) * (1 + 0.8 * Math.exp(-t * 18))
      const trunk = wood(ctx, m, pts, R, t => t * 0.35); hosts.push(trunk.slice(Math.round(trunk.length * 0.18)))
      for (let i = 0; i < Math.round(g.arms * 0.7) + 1; i++) { const q = trunk[Math.round(rng.range(0.4, 0.9) * (trunk.length - 1))]; limb(q, norm([rng.range(0, 0.6), rng.range(0.2, 0.7), i % 2 ? 1 : -1]), H * rng.range(0.18, 0.34), q.r * 0.55) }
    } else { // a dead vine that rose and coiled on itself: the curtains hang in a ring, like a tent
      const R = H * mix(0.2, 0.34, g.spread), y = H * rng.range(0.78, 0.9), a0 = rng.range(0, TAU), turn = rng.range(1, 1.35) * TAU, c = [R * Math.cos(a0), 0, R * Math.sin(a0)], bend = rng.range(0.15, 0.4) * R, tilt = rng.range(0.04, 0.12) * H, P = [c, [c[0] * 1.1 + bend * Math.sin(a0), y * 0.45, c[2] * 1.1 - bend * Math.cos(a0)], [c[0] * 0.95, y * 0.9, c[2] * 0.95]]
      for (let k = 1; k <= 9; k++) { const a = a0 + k / 9 * turn, q = R * (1 - k * 0.055) * (1 + 0.12 * Math.sin(k * 1.7 + o)); P.push([Math.cos(a) * q, y + Math.sin(a - a0) * tilt + Math.sin(k * 1.3 + o) * H * 0.03 - k * H * 0.012, Math.sin(a) * q]) }
      const pts = curve(P, ctx.k(70, 24)), RR = t => w0 * (0.85 - t * 0.55) * (1 + 1.1 * Math.exp(-t * 20)), ring = wood(ctx, m, pts, RR, t => Math.min(1, t * 2.5) * 0.3); hosts.push(ring.slice(Math.round(ring.length * 0.24)))
      for (let i = 0; i < Math.round(g.arms * 0.5); i++) { const q = ring[Math.round(rng.range(0.35, 0.9) * (ring.length - 1))]; limb(q, norm([q.p[0], R * 0.6, q.p[2]]), H * rng.range(0.15, 0.28), q.r * 0.55) }
    }
    // Lichen cups along the tops of the wood, crowded where it is oldest.
    const wooden = along(hosts)
    for (let i = 0, n = ctx.count(Math.round(46 * g.coverDensity)); i < n; i++) { const s = rng.next(); if (noise(s * 9 + o, 1, 2) < -0.1) continue; const q = wooden.pick(s), d = norm(add([0, 1, 0], mul(rng.dir(), 0.45))), k = q.r * rng.range(0.18, 0.36); m.at().bind(q.f, 0.1); m.root(q.p, [0, 1, 0]); m.held = true; turned(m, mad(q.p, d, q.r * 0.8), d, k, CUP, { sides: ctx.sides(7), paint: v => m.flex(0).skin(0.45, 0.5).ink(pal.nubAt(0.15 + v * 0.85), 0.5 + 0.5 * v).glow(pal.glow2, smooth(0.75, 1, v) * (v > 0.95 ? 0.9 : 0.3) * ctx.lit) }); m.held = false }
    const line = wooden, period = H * mix(0.12, 0.26, rng.next()), dens = s => smooth(0.3, 0.72, 0.5 + 0.6 * noise(s * line.total / period + o, 0.5, 0.3)), Lmax = H * g.tendrilLength
    const tone = s => 0.5 + 0.5 * noise(s * line.total / (period * 2.5) + o, 3.3, 1), color = k => t => { const a = pal.threadAt(clamp(0.05 + t * 0.95)), b = pal.discAt(clamp(0.25 + t * 0.75)); return a.map((x, i) => mix(x, b[i], k * 0.75) * (0.55 + 0.45 * smooth(0, 0.35, t))) }
    const site = () => { for (let tries = 0; tries < 14; tries++) { const s = rng.next(); if (rng.next() < 0.03 + 0.97 * dens(s)) return s } return rng.next() }
    const hang = (s, spread) => { const q = line.pick(s), x = perp(q.dir), a = rng.range(-1, 1); return { q, p: add(q.p, add(mul([x[0], 0, x[2]], q.r * a * spread), [0, -q.r * (0.8 - 0.3 * a * a), 0])) } }
    if (kind === 'tassel') { // bunches that gather into one lit knot each, like chandelier drops
      const n = ctx.count(Math.round(26 * g.coverDensity)) + 4
      for (let i = 0; i < n; i++) {
        const s = site(), k = dens(s), L = Math.min(Lmax * (0.35 + 0.65 * k) * rng.range(0.6, 1.1), line.pick(s).p[1] - H * 0.04); if (L < H * 0.05) continue
        const c = hang(s, 0), end = add(c.p, [rng.range(-1, 1) * L * 0.08, -L, rng.range(-1, 1) * L * 0.08]), ph = s * line.total / (H * 0.6), col = color(tone(s)), strands = rng.int(5, 11)
        for (let j = 0; j < strands; j++) { const e = hang(clamp(s + rng.range(-1, 1) * period * 0.25 / line.total), 1.2); m.at().bind(e.q.f, 0.1); strand(ctx, m, e.p, L, H * 0.0024, { kind: 'plain', end: mad(end, rng.dir(), L * 0.03), phase: ph + rng.range(-0.02, 0.02), sway: 0.28, curl: g.curl, color: col, motes: rng.chance(g.motes * 0.5) ? 1 : 0 }) }
        m.at().bind(c.q.f, 0.1); m.root(c.p, [0, -1, 0]); m.held = true; const R = L * rng.range(0.035, 0.06)
        for (let j = 0; j < 5; j++) { const d = j ? norm(add([0, -1, 0], mul(rng.dir(), 0.8))) : [0, -1, 0]; turned(m, mad(end, d, R * (j ? 0.6 : 0)), d, R * (j ? 0.45 : 0.7), PROFILES.drop, { sides: ctx.sides(8), paint: v => m.flex(L * 0.28, 1, ph).skin(0.85, 0.95, 0.3).ink(pal.nubAt(0.4 + v * 0.6)).glow(pal.glow2, (0.4 + 0.55 * v) * ctx.lit) }) }
        m.held = false
      }
    } else {
      const n = ctx.count(Math.round(560 * g.coverDensity * (kind === 'lace' ? 0.6 : kind === 'beard' ? 0.75 : 1)))
      for (let i = 0; i < n; i++) {
        const s = site(), k = dens(s), { q, p } = hang(s, 1), L = Math.min(Lmax * (0.12 + 0.88 * k ** 1.4) * rng.range(0.6, 1.05), p[1] - H * 0.03); if (L < H * 0.03) continue
        m.at().bind(q.f, 0.1)
        strand(ctx, m, p, L, H * mix(0.0018, 0.003, rng.next()), { kind, phase: s * line.total / (H * 0.6) + rng.range(-0.025, 0.025), sway: 0.3, curl: g.curl, color: color(tone(s)), glow: 0.25, motes: rng.chance(g.motes * 0.3) ? rng.int(1, 3) : 0, fork: kind === 'lace' ? rng.int(1, 2) : 0, dir: norm([rng.range(-0.08, 0.08), -1, rng.range(-0.08, 0.08)]) })
      }
    }
    m.at()
  },
})
