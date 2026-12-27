// Soft plants of the sky: bunches of gas bags, chandeliers of syrup, clouds with a root, kites of film, droplets that merge and part, smoke.
import { add, at2, BALL4, chain, clamp, curve, dist, flesh, frame, frill, lump, mad, mix, mixc, mul, noise, norm, PAINTS, smooth, sub, surface, TAU, thread, turned, urn } from './goo-body.js'
import { bead, drip, skinOf, strand } from './goo-parts.js'

/** Where a rootless plant floats: its middle, for the motion law. */
const float = (ctx, y, r) => { ctx.body = { c: [0, y, 0], r } }

/** A bunch of clear ribbed bags, each with its own small stove, tied down to a knot of roots that is all the ground they have. */
export function gasJelly(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.bags), bags = [], knot = [0, H * 0.3, 0]; float(ctx, H * 0.55, H * 0.5)
  for (let i = 0; i < n; i++) { const R = H * (i ? rng.range(0.085, 0.15) : 0.19) * mix(1.15, 0.85, n / 12) * g.tipSize, a = i * 2.4 + 0.4, up = i ? mix(0.75, -0.05, i / n) : 1, c = [Math.cos(a) * H * 0.3 * Math.sqrt(1 - up * up * 0.9) * g.spread2, H * (0.6 + 0.2 * up), Math.sin(a) * H * 0.3 * Math.sqrt(1 - up * up * 0.9) * g.spread2]; bags.push({ c, R }) }
  // Room: bags push one another aside until none overlap.
  for (let k = 0; k < 40; k++) for (const a of bags) for (const b of bags) { if (a === b) continue; const d = dist(a.c, b.c), w = (a.R + b.R) * 0.96; if (d < w && d > 1e-6) { const q = mul(sub(b.c, a.c), (w - d) / d * 0.5); b.c = add(b.c, q); a.c = sub(a.c, q) } }
  const top = Math.max(...bags.map(b => b.c[1] + b.R * 1.15)); for (const b of bags) b.c[1] += H - top
  const limbs = [lump(knot, H * 0.035, 0.1)]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rng.range(-0.2, 0.2), L = H * rng.range(0.1, 0.24); limbs.push(chain([knot, add(knot, at2(L * 0.35, a, -L * 0.2)), add(knot, at2(L * 0.3, a + 0.8, -L * 0.7)), add(knot, at2(L * 0.12, a + 1.6, -L * 1.15))], t => H * 0.017 * (1 - 0.85 * t), { n: 9, flex: () => 0.1 })) }
  flesh(ctx, m, limbs, { res: 70, blend: 0.9, cut: false, paint: (p, nn, w) => m.ink(mixc(ctx.pal.base, ctx.pal.stem, 0.4 + 0.6 * noise(p[0] * 30 / H, p[1] * 12 / H, p[2] * 30 / H)), 1).skin(0.2, 0.35).glow(ctx.pal.glow, 0.25 * smooth(H * 0.26, H * 0.05, p[1])) })
  bags.forEach((b, i) => {
    const down = norm(sub(knot, b.c)), f = frame(b.c, mul(norm(add(down, [0, -1.6, 0])), -1)), ribs = rng.int(6, 10), ph = i * 0.23 % 1, R = b.R; m.head(false).bind(0.1, 0).at(f, R)
    // The stove: a lit bladder that keeps the gas warm, on a crossing of dark vessels.
    turned(m, [0, -0.35, 0], [0, 1, 0], 0.3, [[0, -1], [0.45, -0.7], [0.75, 0], [0.55, 0.8], [0.2, 1.5], [0, 1.9]], { sides: ctx.sides(12), section: a => 1 + 0.18 * Math.cos(a * 5), paint: v => m.ink(mixc(ctx.pal.glow2, ctx.pal.glow, v), 1).skin(0.5, 0.5).glow(mixc(ctx.pal.glow2, ctx.pal.glow, v), 0.85 * ctx.lit).flex(0) })
    for (let j = 0; j < ribs; j++) { const a = (j + 0.5) / ribs * TAU; thread(ctx, m, [[0, -1.05, 0], [Math.cos(a) * 0.68, -0.6, Math.sin(a) * 0.68], [Math.cos(a) * 0.9, 0.1, Math.sin(a) * 0.9], [Math.cos(a) * 0.55, 0.78, Math.sin(a) * 0.55], [0, 0.99, 0]], 0.02, (m2, t) => m2.ink(s.jellyDeep, 1).skin(0.5, 0.5).glow(ctx.pal.glow, 0.45 * (1 - t) * ctx.lit), { amount: 0, thin: 0.6, sides: 3, seg: 14 }) }
    urn(ctx, m, [[0, -1.22], [0.14, -1.18], [0.17, -1.05], [0.42, -0.84], [0.84, -0.42], [1, 0.1], [0.9, 0.58], [0.55, 0.92], [0.2, 1.04], [0, 1.05]], { k: (a, v) => 1 - 0.075 * Math.abs(Math.cos(a * ribs / 2)) ** 6 * smooth(0.12, 0.35, v), sides: ribs * 6, seg: 24, glass: true, paint: (m2, v, a) => { const c = Math.abs(Math.cos(a * ribs / 2)) ** 10; PAINTS.jelly(m2, s, mix(0.75, 0.25, c)); m2.skin(0.95, 1, 0).glow(ctx.pal.glow, (0.05 + 0.3 * smooth(0.25, 0.02, v)) * ctx.lit) } }); m.head(null)
    strand(ctx, m, { p: mad(b.c, f.y, -R * 1.18), flex: 0.1 }, { p: add(knot, mul(rng.dir(), H * 0.015)), flex: 0.1 }, H * 0.0035, m2 => m2.ink(ctx.pal.stem, 1).skin(0.3, 0.4).glow(ctx.pal.glow, 0.12), { sag: 0.02, thin: 0.8, sides: 4 })
  })
  m.at(frame([0, H * 0.27, 0], [0, 1, 0]), H).bind(0.1, 0); const L = Math.min(0.24, 0.17 * g.tendrilLength); for (let i = 0; i < Math.max(4, ctx.count(16)); i++) { const a = i * 2.4, q = 0.05 * Math.sqrt((i + 0.5) / 16), l = L * rng.range(0.7, 1.05); thread(ctx, m, [[Math.cos(a) * q, 0, Math.sin(a) * q], [Math.cos(a) * q * 2, -l * 0.5, Math.sin(a) * q * 2], [Math.cos(a + 0.6) * q * 2.2, -l, Math.sin(a + 0.6) * q * 2.2]], 0.0024, (m2, t) => m2.ink(mixc(ctx.pal.stem, ctx.pal.thread, t), 1).skin(0.5, 0.4).glow(ctx.pal.glow, 0.6 * smooth(0.7, 1, t)), { amount: l * 0.4, phase: i / 16, sides: 3 }) }

}

/** A floating pad that weeps syrup in long threads, a lit drop at the end of each: a chandelier that drips up its own light. */
export function syrupLamp(ctx, m, s) {
  const { g, rng, height: H } = ctx, y = H * 0.82, R = H * mix(0.2, 0.36, g.spread), n = Math.round(g.arms), limbs = [], a0 = rng.range(0, TAU); float(ctx, H * 0.6, H * 0.5)
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, r = R * rng.range(0.82, 1.12), dip = H * rng.range(0.02, 0.07); limbs.push(chain([[0, y + H * 0.045, 0], at2(r * 0.55, a, y + H * 0.05), at2(r, a + 0.12, y - dip)], t => H * (0.045 * (1 - t) + 0.026), { n: 7, flex: () => 0.1 })); limbs.push(chain([at2(r * 0.5, a, y + H * 0.03), at2(r * 0.62, a + Math.PI / n, y + H * 0.012), at2(r * 0.8, a + TAU / n, y)], H * 0.028, { n: 5, flex: () => 0.1 })) }
  for (let i = 0; i < 3; i++) limbs.push(chain([[0, y + H * 0.05, 0], [rng.range(-0.04, 0.04) * H, y + H * 0.1, 0], [rng.range(-0.08, 0.08) * H, H * (0.97 - i * 0.03), rng.range(-0.08, 0.08) * H]], t => H * (0.03 * (1 - t) ** 1.4 + 0.004 + 0.008 * smooth(0.85, 1, t)), { n: 8, flex: () => 0.1 }))
  flesh(ctx, m, limbs, { res: 96, blend: 1, cut: false, paint: (p, nn, w) => { PAINTS.honey(m, s, 0.2 + 0.4 * noise(p[0] * 10 / H, p[1] * 10 / H, p[2] * 10 / H) + 0.45 * smooth(0.3, -0.7, nn[1]), 1); m.glow(s.honey, 0.35 * smooth(0, -0.9, nn[1]) * ctx.lit) } })
  // Drops of three sizes, the longest in the middle; a small shadowed thing asleep in the largest.
  const k = Math.max(7, Math.round(n * 4 * g.drops * (ctx.detail < 0.4 ? 0.6 : 1))); for (let i = 0; i < k; i++) {
    const u = Math.sqrt((i + 0.3) / k), a = a0 + i * 2.4, q = R * 0.94 * u, p = at2(q, a, y - H * 0.012 * u), r = H * mix(0.031, 0.0085, (i * 0.618) % 1) * g.tipSize, L = Math.min(p[1] - H * 0.03, H * mix(0.72, 0.18, u ** 0.8) * rng.range(0.7, 1.1)); if (L < r * 3) continue
    drip(ctx, m, { p, flex: 0.1 }, r, L, (m2, v) => { PAINTS.honey(m2, s, 0.45 + 0.55 * v); m2.glow(s.honey, (v > 0.5 ? 0.62 : 0.12) * ctx.lit) }, { sides: ctx.sides(r > H * 0.018 ? 14 : 8), neck: Math.max(0.055, H * 0.0014 / r), root: 0.8, color: s.honey })
    if (r > H * 0.02) { m.bind(0.1, 0).at(); for (let j = 1; j < 4; j++) bead(m, [p[0], p[1] - L * j * 0.22, p[2]], r * 0.22 * (1 + 0.3 * j), m2 => PAINTS.honey(m2, s, 0.9), { sides: ctx.sides(7), rings: BALL4 }) }
  }
}

/** A cloud with somewhere to be: heaped froth, flat underneath, lightning in its belly, and its rain never lets go. */
export function cloudLoaf(ctx, m, s) {
  const { g, rng, height: H } = ctx, y = H * 0.52, W = H * mix(0.42, 0.68, g.spread), n = Math.round(g.heaps), balls = [], a0 = rng.range(0, TAU); float(ctx, H * 0.62, H * 0.5)
  for (let i = 0; i < n; i++) { const u = i / n, a = i * 2.4, q = Math.sqrt(u) * W * 0.62, tall = (1 - u) ** 0.8, r = H * mix(0.1, 0.17, tall) * rng.range(0.85, 1.15), c = [Math.cos(a) * q * 1.25, y + r * 0.45 + tall * H * 0.13 * g.tower, Math.sin(a) * q * 0.8]; balls.push({ c, r }); if (tall > 0.55) balls.push({ c: [c[0] * 0.7 + rng.range(-0.04, 0.04) * H, Math.min(H - r * 0.75, c[1] + r * 0.95 * g.tower), c[2] * 0.7], r: r * 0.75 }) }
  for (let i = balls.length - 1; i >= 0; i--) { const b = balls[i]; for (let j = 0; j < 11; j++) { const d = norm([rng.range(-1, 1), rng.range(-0.25, 1), rng.range(-1, 1)]); balls.push({ c: mad(b.c, d, b.r * 0.86), r: b.r * rng.range(0.22, 0.46) }) } }
  const turnY = p => { const c = Math.cos(a0), z = Math.sin(a0); return [p[0] * c - p[2] * z, p[1], p[0] * z + p[2] * c] }; for (const b of balls) b.c = turnY(b.c)
  flesh(ctx, m, balls.map(b => lump(b.c, b.r, 0.12)), { res: 118, blend: 0.1, cut: false, shape: (d, x, yy, z) => { const flat = y - H * 0.012 * noise(x * 14 / H, 3, z * 14 / H) - yy; return Math.max(d - H * 0.007 * noise(x * 34 / H, yy * 34 / H, z * 34 / H), flat) }, paint: (p, nn, w) => { const belly = smooth(y + H * 0.13, y, p[1]), bolt = smooth(0.12, 0.02, Math.abs(noise(p[0] * 6 / H + a0, p[1] * 6 / H, p[2] * 6 / H))) * smooth(0.5, -0.6, nn[1]); m.ink(mixc(mixc(s.froth, s.frothDeep, belly * 0.85), ctx.pal.glow, belly * 0.18), 0.55 + 0.45 * smooth(-0.9, 0.5, nn[1])).skin(0.9, 0.12, 0).glow(ctx.pal.glow, (0.12 * belly + 0.85 * bolt * belly) * ctx.lit) } })
  // Rain on threads: each drop hangs where it stopped.
  const k = Math.max(8, ctx.count(64 * g.rain)); for (let i = 0; i < k; i++) { const u = Math.sqrt((i + 0.5) / k) * 0.98, a = i * 2.4, p = turnY([Math.cos(a) * u * W * 0.72, y + H * 0.02, Math.sin(a) * u * W * 0.45]); if (!balls.some(b => { const d = Math.hypot(b.c[0] - p[0], b.c[2] - p[2]) / b.r; return d < 0.95 && b.c[1] - b.r * Math.sqrt(1 - d * d) < p[1] })) continue; const L = (H * 0.46) * mix(1, 0.4, u) * rng.range(0.55, 1), ph = (i * 0.13) % 1, r = H * 0.0052 * rng.range(0.7, 1.5); m.bind(0.12, 0).at(frame(p, [0, -1, 0]), 1)
    thread(ctx, m, [[0, 0, 0], [0, L * 0.5, 0], [0, L, 0]], H * 0.0011, m2 => m2.ink(s.froth, 1).skin(0.8, 0.5).glow(ctx.pal.glow, 0.1), { amount: H * 0.035, phase: ph, sides: 3, seg: 5, thin: 1 }); const d = 1 + (i % 4); for (let j = 0; j < d; j++) { const v = 1 - j * rng.range(0.14, 0.24); turned(m, [0, L * v, 0], [0, 1, 0], r * (1 - j * 0.15), [[0, -2.3], [0.35, -1.2], [0.85, -0.3], [1, 0.3], [0.7, 0.85], [0, 1.1]], { sides: ctx.sides(7), glass: true, paint: w => m.ink(mixc(ctx.pal.glow, [0.92, 0.97, 1], 0.5), 1).skin(0.8, 1, 0.1).glow(ctx.pal.glow, 0.4 * ctx.lit).flex(H * 0.035, v, ph) }) } }
}

/** A kite nobody flies: spars of light wood with film stretched over them, oily as a soap bubble, and a long tail. */
export function membraneKite(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.arms), c = [0, H * 0.66, 0], limbs = [], a0 = rng.range(0, TAU), tilt = norm([rng.range(-0.35, 0.35), 0.5 + g.pitch, 0.75]), f = frame(c, tilt), cells = Math.round(g.cells), R = H * mix(0.24, 0.33, g.spread); float(ctx, H * 0.6, H * 0.45)
  const W = p => [0, 1, 2].map(k => f.o[k] + f.x[k] * p[0] + f.y[k] * p[1] + f.z[k] * p[2]), gapY = H * 0.13, lv = Array.from({ length: cells + 1 }, (_, i) => (i - cells / 2) * gapY), rim = (i, j) => { const l = lv[i], rr = R * (1 - 0.32 * Math.abs(l) / (gapY * cells / 2 + 1e-6)) * (j % 2 ? g.star : 1), a = a0 + j / n * TAU + i * g.swirl * 0.5; return W([Math.cos(a) * rr, l + (j % 2 ? 0.02 : -0.012) * H, Math.sin(a) * rr]) }, N2 = n * 2, rimOf = (i, j) => { const J = ((j % N2) + N2) % N2, a = a0 + J / N2 * TAU + i * g.swirl * 0.5, l = lv[i], rr = R * (1 - 0.32 * Math.abs(l) / (gapY * cells / 2 + 1e-6)) * (J % 2 ? g.star : 1); return W([Math.cos(a) * rr, l, Math.sin(a) * rr]) }
  limbs.push(chain([W([0, lv[0] - H * 0.09, 0]), W([0, 0, 0]), W([0, lv[cells] + H * 0.09, 0])], t => H * 0.0085 * (0.6 + 0.8 * Math.sin(Math.PI * t)), { n: 12, flex: () => 0.12 }))
  for (let i = 0; i <= cells; i++) for (let j = 0; j < N2; j += 2) { const e = rimOf(i, j); limbs.push(chain([W([0, lv[i], 0]), mad(mix3(W([0, lv[i], 0]), e, 0.55), f.y, H * 0.012), mad(e, norm(sub(e, W([0, lv[i], 0]))), H * 0.02)], t => H * 0.0058 * (1.15 - 0.6 * t), { n: 7, flex: () => 0.12 })) }
  flesh(ctx, m, limbs, { res: 120, blend: 0.9, cut: false, paint: (p, nn, w) => m.ink(mixc(ctx.pal.stem, ctx.pal.rim, w.t), 1).skin(0.25, 0.4).glow(ctx.pal.glow, 0.5 * smooth(0.85, 1, w.t) * ctx.lit) })
  const film = (m2, e, v = 0.5) => m2.ink(mixc(ctx.pal.disc, s.slime, 0.4 + 0.4 * e), 1).skin(0.95, 1, 0.85).glow(ctx.pal.glow2, 0.07 + 0.2 * (1 - e) ** 3), S = p => ({ p, flex: 0.12, phase: 0 })
  for (let i = 0; i <= cells; i++) for (let j = 0; j < N2; j++) { // the wall of each cell, then its star-shaped floors
    const A = rimOf(i, j), B = rimOf(i, j + 1); if (i < cells) skinOf(ctx, m, S(rimOf(i + 1, j)), S(rimOf(i + 1, j + 1)), S(A), S(B), film, { n: 9, pull: 0.16, sag: 0 })
    if (i % 2 === 0 || i === cells) { m.at(); const o = W([0, lv[i], 0]); surface(m, ctx.k(5), ctx.k(8), (u, v) => mad(mix3(o, mix3(A, B, u), v * (1 - 0.13 * 4 * u * (1 - u) * v)), f.y, H * 0.02 * Math.sin(v * 3) * (i ? 1 : -1)), { glass: true, paint: (u, v, p) => { m.root(p, [0, 1, 0], false).bind(0.12, 0).flex(0); film(m, 1 - v) } }) }
    strand(ctx, m, S(A), S(B), H * 0.0032, m2 => m2.ink(ctx.pal.rim, 1).skin(0.5, 0.5).glow(ctx.pal.glow, 0.45 * ctx.lit), { sag: 0, thin: 0.7, sides: 4, seg: 6 })
  }
  // The tail: ribbons and a cord with bows of film on it.
  const o = W([0, lv[0] - H * 0.085, 0]), tails = Math.round(g.tails); m.bind(0.12, 0); for (let i = 0; i < tails; i++) { const a = i * 2.4 + a0, L = (o[1] - H * 0.02) * rng.range(0.75, 1); m.at(frame(o), 1); frill(ctx, m, [[0, 0, 0], [Math.cos(a) * L * 0.14, -L * 0.3, Math.sin(a) * L * 0.14], [Math.cos(a + 1) * L * 0.2, -L * 0.65, Math.sin(a + 1) * L * 0.2], [Math.cos(a + 2) * L * 0.24, -L, Math.sin(a + 2) * L * 0.24]], H * 0.021, (m2, v, e) => m2.ink(mixc(ctx.pal.disc, ctx.pal.rim, v), 1).skin(0.8, 0.5, 0.35).glow(ctx.pal.glow, 0.1 + 0.4 * e * v), { waves: 5 + i, deep: 0.5, amount: L * 0.22, phase: i * 0.21 % 1, seg: 34 }) }
}
const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

/** No stem at all: liquid metal in drops, holding a shape between them, two drops always about to be one. */
export function dropletShoal(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.drops * (ctx.detail < 0.4 ? 0.6 : 1)), kind = rng.weighted({ helix: 2, ring: 1.6, shell: 1.6, wave: 1.4, flower: 1.8 }), c = [0, H * 0.55, 0], a0 = rng.range(0, TAU), turns = rng.range(1.4, 2.6), metal = m2 => PAINTS.mercury(m2, s, 1); float(ctx, H * 0.55, H * 0.45)
  const place = u => ({
    helix: () => { const a = a0 + u * turns * TAU, r = H * (0.13 + 0.15 * Math.sin(u * Math.PI)); return at2(r, a, H * mix(0.1, 0.98, u)) },
    ring: () => { const a = a0 + u * TAU, w = 0.05 * Math.sin(a * 3); return [Math.cos(a) * H * 0.36, H * (0.55 + w + 0.32 * Math.cos(a)), Math.sin(a) * H * 0.3] },
    shell: () => { const y = 1 - 2 * (u * 0.98 + 0.01), a = u * n * 2.4; return [Math.cos(a) * Math.sqrt(1 - y * y) * H * 0.36, H * (0.55 + 0.4 * y), Math.sin(a) * Math.sqrt(1 - y * y) * H * 0.36] },
    wave: () => { const x = (u * 2 - 1) * 0.5, z = 0.2 * (((u * n * 0.618) % 1) * 2 - 1); return [x * H, H * (0.55 + 0.26 * Math.sin(x * 9 + z * 6)), z * H] },
    flower: () => { const a = a0 + u * n * 2.4, q = Math.sqrt(u); return [Math.cos(a) * q * H * 0.42 * (0.8 + 0.2 * Math.cos(a * 5)), H * (0.3 + 0.62 * q ** 2.2), Math.sin(a) * q * H * 0.42 * (0.8 + 0.2 * Math.cos(a * 5))] },
  })[kind]()
  // The heart: one great drop with a light it will not let out.
  m.bind(0.1, 0).head(false).at(); const R = H * 0.085 * g.tipSize; bead(m, c, R, m2 => metal(m2).flex(0), { sides: ctx.sides(26), rings: Array.from({ length: ctx.k(16) + 1 }, (_, i) => { const t = i / ctx.k(16) * Math.PI; return [Math.sin(t), -Math.cos(t)] }) })
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n, p = place(u), q = place(Math.min(0.999, u + 0.6 / n)), r = H * mix(0.013, 0.038, rng.next() ** 1.4) * g.tipSize * (ctx.detail < 0.4 ? 1.2 : 1), ph = (i * 0.618) % 1, d = norm(add(sub(q, p), mul(rng.dir(), 0.02 * H))), lit = i % 5 === 0, rings = ctx.k(9), one = i % 3 === 0
    // A drop alone is round. Two that are merging share a waist, and each swings its own way, so the waist never closes.
    m.at(frame(p, d), r).bind(0.1, 0); const am = 0.9
    if (one) turned(m, [0, 0, 0], [0, 1, 0], 1, Array.from({ length: rings + 1 }, (_, k) => { const t = k / rings * Math.PI; return [Math.sin(t), -Math.cos(t)] }), { sides: ctx.sides(14), paint: () => metal(m).flex(am, 1, ph) })
    else { const L = rng.range(1.7, 2.5), b = rng.range(0.45, 0.8), waist = 0.28, N = rings * 2; turned(m, [0, 0, 0], [0, 1, 0], 1, Array.from({ length: N + 1 }, (_, k) => { const t = k / N, y = mix(-1, L + b, t), r1 = Math.sqrt(Math.max(0, 1 - y * y)), r2 = Math.sqrt(Math.max(0, b * b - (y - L) ** 2)); return [k === 0 || k === N ? 0 : Math.max(r1, r2, waist * smooth(0, 0.3, t) * smooth(1, 0.8, t)), y] }), { sides: ctx.sides(14), paint: v => metal(m).flex(am, v, ph) }) }
    if (lit) turned(m, [0, one ? 1.7 : -1.6, 0], [0, 1, 0], 0.2, BALL4, { sides: 6, paint: () => m.ink(ctx.pal.glow, 1).skin(0.4, 0.5).glow(ctx.pal.glow, 1 * ctx.lit).flex(am, 1, ph) })
  }
  // Threads of light between neighbours: what holds the shape.
  if (g.threads > 0.05) { const k = Math.round(n * g.threads); for (let i = 0; i < k; i++) { const u = (i + 0.5) / k * 0.97; strand(ctx, m, { p: place(u), flex: 0.1 }, { p: place(Math.min(0.99, u + (kind === 'shell' || kind === 'flower' ? 3 : 1) / n)), flex: 0.1 }, H * 0.0014, m2 => m2.ink(ctx.pal.glow, 1).skin(0.5, 0.5).glow(ctx.pal.glow, 0.7 * ctx.lit), { sag: 0.02, thin: 0.8, sides: 3, seg: 5 }) } }
  m.head(null)
}

/** A willow made of smoke: it rises, bends at the ceiling of its own air and comes down in curtains, with sparks in it. */
export function smokeWillow(ctx, m, s) {
  const { g, rng, height: H } = ctx, n = Math.round(g.arms), a0 = rng.range(0, TAU), wisp = (v, e, k = 1) => m.ink(mixc(s.gauzeDeep, s.gauze, clamp(0.25 + 0.7 * v)), clamp(k * (1 - Math.abs(2 * e - 1) ** 2) * smooth(1, 0.55, v) * smooth(0, 0.3, v))).skin(0.92, 0, 0), sw = v => 0.7 * v ** 1.4
  // The trunk: ropes of smoke wound round one another, dense at the foot.
  const T = Math.max(3, ctx.count(9)), h0 = H * 0.55; for (let i = 0; i < T; i++) { const p0 = i / T * TAU, tw = 3.4 * g.swirl + 1.2, N = ctx.k(26); m.glass(true).at().bind(0, 0); surface(m, 5, N, (u, v) => { const a = p0 + v * tw * 2 + a0, r = H * (0.03 + 0.075 * (1 - v) ** 3 + 0.02 * v), w = H * (0.05 + 0.05 * (1 - v)) * (u - 0.5), c = at2(r, a, v * h0), t = [-Math.sin(a), 0.5, Math.cos(a)]; return add(c, mul(t, w * 1.7)) }, { glass: true, paint: (u, v, p) => { m.root(p, [0, 1, 0], false).bind(sw(v * 0.55), 0).flex(0); wisp(v * 0.7 + 0.1, u, 1.25); m.ink(mixc(s.gauzeDeep, s.gauze, 0.2 + 0.5 * v), m.c[3] * (v > 0.8 ? 1 - (v - 0.8) * 3 : 1) + (v < 0.2 ? 0.2 : 0)); m.glow(ctx.pal.glow, 0.12 * (1 - v) * ctx.lit) } }) }
  m.at(); thread2(ctx, m, [[0, 0, 0], [H * 0.015, h0 * 0.5, 0], [0, h0, 0]], H * 0.0075, sw)
  // The more curtains, the thinner each, so a full willow is still smoke and not a wall.
  const thinner = 0.95 * Math.min(1, (18 / (n * Math.max(2, Math.round(ctx.count(5) * g.veils)))) ** 0.7)
  // Boughs: each a sheaf of sheets that arch over and fall to the ground.
  for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, R = H * mix(0.2, 0.42, g.spread) * rng.range(0.75, 1.15), top = H * (i % 3 === 0 ? 0.99 : rng.range(0.72, 0.95)), end = H * rng.range(0.03, 0.3), sheets = Math.max(2, Math.round(ctx.count(5) * g.veils)), f0 = [0, h0 * rng.range(0.7, 0.98), 0]
    for (let j = 0; j < sheets; j++) { const b = a + (j / sheets - 0.5) * 0.5, RR = R * rng.range(0.85, 1.12), ph = (i * 0.17 + j * 0.31) % 1, pts = curve([f0, at2(RR * 0.22, b, mix(f0[1], top, 0.7)), at2(RR * 0.5, b, top * rng.range(0.9, 1)), at2(RR * 0.88, b + 0.06, mix(top, end, 0.35)), at2(RR * 1.02, b + 0.1, mix(top, end, 0.72)), at2(RR * 0.98, b + 0.16, end)], ctx.k(26)), W = H * rng.range(0.1, 0.21), t = [-Math.sin(b), 0, Math.cos(b)], o = [Math.cos(b), 0, Math.sin(b)]
      m.at(frame(f0), 1).head(false).bind(sw(0.52), 0); surface(m, 6, pts.length - 1, (u, v) => { const c = pts[Math.round(v * (pts.length - 1))], k = W * (0.12 + 0.88 * smooth(0.05, 0.6, v)) * (u - 0.5), fold = H * 0.03 * Math.sin(u * 5 + v * 9 + ph * 9) * smooth(0, 0.5, v); const q = add(add(c, mul(t, k * 1.6)), mul(o, fold)); return [q[0], q[1] - f0[1] + k * 1.5 * Math.sin(ph * 6.3) * (1 - 0.6 * v), q[2]] }, { glass: true, paint: (u, v) => { wisp(0.25 + 0.75 * v, u, thinner); m.ink(mixc(s.gauzeDeep, s.gauze, 0.3 + 0.7 * v), m.c[3] * 0.95); m.glow(ctx.pal.glow, 0.03 * thinner * ctx.lit).flex(H * 0.075, v, ph) } })
      const sp = Math.round(ctx.count(5) * g.sparks); for (let q = 0; q < sp; q++) { const v = mix(0.3, 0.92, (q + rng.next()) / sp), c = pts[Math.round(v * (pts.length - 1))]; turned(m, [c[0] + t[0] * rng.range(-0.3, 0.3) * W, c[1] - f0[1], c[2] + t[2] * rng.range(-0.3, 0.3) * W], [0, 1, 0], H * rng.range(0.0022, 0.0052), BALL4, { sides: 5, paint: () => m.ink(ctx.pal.glow, 1).skin(0.4, 0.5).glow(q % 3 ? ctx.pal.glow : ctx.pal.glow2, 1 * ctx.lit).flex(H * 0.075, v, ph) }) } } }
  m.head(null)
}
const thread2 = (ctx, m, pts, r, sw) => { const p = curve(pts, 12); surface(m, 5, 12, (u, v) => { const c = p[Math.round(v * 12)], a = u * TAU, k = v === 1 ? 0 : r * (1.6 - v); return [c[0] + Math.cos(a) * k, c[1], c[2] + Math.sin(a) * k] }, { loop: true, paint: (u, v, q) => m.root(q, [0, 1, 0], false).bind(sw(v * 0.55), 0).flex(0).ink(ctx.pal.base, 1).skin(0.2, 0.5).glow(ctx.pal.glow, 0.35 * ctx.lit) }) }
