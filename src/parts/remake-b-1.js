// Second drawings, 31 to 35 of the review: a wreath of seed pods, a maze sponge, a star that has burst, an open gullet, a passion vine.
import { abs, add, arc, barkOf, bead, blade, blend, chance, clamp, cords, cos, cross, curve, dist, exp, facing, fbm3, feeler, frame, frames, FRONT, GOLDEN, hand, hump, hypot, lathe, lerp, mad, max, min, mix, mul, n3, noise, norm, OUTLINES, petal, PI, pod, polar, ramp, rich, ring, ROLE, rotate, round, runners, shade, sin, smax, smin, smooth, still, stone, sub, surface, TAU, toWorld, trunk, tube, tune, turned, UP } from './remake-b-kit.js'

/** Resonancehalos: rings of pods strung bead on bead round one seed, each ring hung in the next by a twisted cord. */
export function orbitring(ctx, m) {
  const { g, rng, pal, height: H } = ctx, R = H / 2, c = [0, R, 0], N = round(g.arms), deep = rich(pal.stem, 0.42, 1.2), mid = rich(pal.disc, 0.6, 1.25), pale = rich(pal.rim, 0.8, 1.2)
  ctx.body = { c, r: R }; m.head(false)
  const vine = ramp([shade(rich(pal.base, 0.3), 0.8), deep, rich(pal.top, 0.62, 1.2)]), skinOf = [ramp([rich(pal.glow, 0.7), mid, pale]), ramp([rich(pal.glow2, 0.7), deep, rich(pal.top, 0.68)]), ramp([rich(pal.glow, 0.6), rich(pal.glow2, 0.62), pale])]
  // The seed: a pod whose ribs have parted, wrapped in two whorls of bracts.
  const ax = norm([rng.range(-0.5, 0.5), 1, rng.range(-0.5, 0.5)]), r0 = R * 0.2, f0 = frame(c, ax)
  pod(ctx, m, c, ax, r0, r0 * 1.35, { ribs: 7, deep: 0.42, sides: 28, rows: 16, ink: ramp([rich(pal.glow, 0.72), deep, mid]), lit: 1, on: still, twist: 0.8, along: 0 })
  for (const s of [1, -1]) for (let k = 0; k < 2; k++) ring({ ...f0, o: mad(c, ax, s * r0 * 1.0), y: mul(ax, s) }, 7 - k, r0 * 0.24, 1.1 - k * 0.5, F => blade(ctx, m, F, r0 * (1.5 - k * 0.35), r0 * 0.3, { shape: OUTLINES.lance, bend: 0.9, cup: 0.5, ink: (x, v) => skinOf[1](0.25 + v * 0.7), lit: (x, v) => 0.7 * smooth(0.6, 1, v) + 0.4 * smooth(0.25, 0, abs(x)), on: still, flex: 0.1, nv: 7 }), { turn: k * 0.4 })
  // Every ring is hung in the next at two poles, and the poles walk round: that is what lets each keep its own time.
  let spin = norm(cross(ax, [0.3, 0.2, 1])), inner = r0 * 1.0, normal = ax
  const beats = [3, 4, 5, 7, 8]
  for (let i = 0; i < N; i++) {
    const q = R * mix(0.42, 0.9, N > 1 ? i / (N - 1) : 0.7), n = i ? norm(rotate(normal, spin, rng.range(0.7, 1.25) * (i % 2 ? 1 : -1))) : norm(rotate(ax, spin, 0.5)), f = frame(c, n), a0 = Math.atan2(spin[0] * f.z[0] + spin[1] * f.z[1] + spin[2] * f.z[2], spin[0] * f.x[0] + spin[1] * f.x[1] + spin[2] * f.x[2]), o = rng.range(0, 9), look = skinOf[i % 3], heavy = rng.range(0, TAU), step = beats[i % 5]
    const at = a => { const w = q * (1 + 0.035 * sin(a * 3 + o) + 0.02 * sin(a * 7 + o * 2)), h = q * 0.05 * sin(a * 2 + o * 3); return add(c, add(add(mul(f.x, cos(a) * w), mul(f.z, sin(a) * w)), mul(n, h))) }
    const S = ctx.k(110, 36), line = Array.from({ length: S + 1 }, (_, k) => at(a0 + k / S * TAU)), th = R * mix(0.013, 0.021, i / N)
    cords(ctx, m, line, { n: 2, r: th, w: th * 0.95, turns: 15 + i * 5, sides: 6, ink: (t, k, a) => vine(k ? 0.35 : 0.85), lit: (t, k) => k ? 0 : 0.35 * smooth(0.6, 1, sin(t * TAU * step)), cap: 'none' })
    // Pods lie along it nose to tail. They swell `step` times round, so the rings keep whole-number time with one another.
    let a = a0 + 0.12, k = 0; const end = a0 + TAU - 0.12
    while (a < end) {
      const swell = 0.5 + 0.5 * cos((a - heavy) * step), big = 0.32 + 0.95 * swell ** 2.2 + 0.7 * hump(((a - heavy + PI * 3) % TAU) / TAU, 0.5, 0.11), l = R * 0.058 * big * (1 + 0.15 * sin(k * 2.4)), da = l * 1.86 / q; if (a + da > end + 0.06) break
      const p = at(a + da / 2), d = norm(sub(at(a + da), at(a))), out = norm(sub(p, c)), s = rng.sign(), side = norm(add(out, mul(n, s * rng.range(0.2, 0.9))))
      if (abs(((a + da / 2 - a0 - PI) % TAU)) > 0.09) {
        pod(ctx, m, mad(p, side, th * 0.9), norm(add(d, mul(side, 0.12))), l * 0.66, l, { ribs: l > R * 0.05 ? 6 : 5, sides: 10, rows: l > R * 0.045 ? 9 : 6, ink: look, lit: 0.7 + 0.3 * swell, on: still, along: 0 }) // along 0: a pod that trailed as a tip does would slide off its cord as the rings spin
        if (k % 4 === 1 && big > 0.4) { // a leaf or two at a node, blown one way
          const L = R * rng.range(0.13, 0.2) * (0.7 + 0.3 * i), y = norm(add(mul(side, 0.8), mul(d, 0.9)))
          for (const u of [1, -0.7]) blade(ctx, m, facing(p, norm(add(y, mul(n, u * 0.5))), mul(n, u)), L * (u < 0 ? 0.75 : 1), L * 0.21, { bend: 0.9, cup: 0.35, ink: (x, v) => vine(0.45 + 0.5 * v + 0.15 * abs(x)), lit: (x, v) => 0.55 * smooth(0.2, 0, abs(x)) * (1 - v) + 0.3 * smooth(0.75, 1, abs(x)), on: still, nv: 7, nu: 4, flex: 0.14, phase: chance(k, i) })
        }
        if (k % 7 === 3) feeler(ctx, m, arc(p, norm(add(out, d)), R * 0.24, { fall: 0, curl: 2.6 * s, n: 18 }), { r: th * 0.5, tip: 0.35, ink: t => vine(0.5 + 0.5 * t), lit: t => 0.8 * smooth(0.6, 1, t), club: 1.3, phase: chance(k, 7) })
      }
      a += da; k++
    }
    // The cord it hangs by, in from its two poles.
    for (const s of [1, -1]) { const A = mad(c, spin, s * inner), B = at(s > 0 ? a0 : a0 + PI); cords(ctx, m, curve([A, add(lerp(A, B, 0.5), mul(cross(spin, n), R * 0.035)), B], ctx.k(14, 6)), { n: 3, r: th * 0.62, w: th * 0.8, turns: 2.5, sides: 5, ink: (t, k) => vine(0.5 + 0.2 * k), lit: () => 0.25 }); pod(ctx, m, B, spin, th * 2.6, th * 4.2, { ribs: 5, sides: 10, rows: 7, ink: skinOf[2], lit: 0.8, on: still }) }
    spin = norm(cross(n, spin)); inner = q; normal = n
  }
}

/** Labyrinth Sponge: barrels whose whole wall is a maze of rounded ridges, lit in its lanes and from inside. */
export function foldsponge(ctx, m) {
  const { g, rng, pal, height: H } = ctx, o = rng.range(0, 60), n = 3 + round(g.spread * 3), B = []
  for (let i = 0; i < n; i++) { const a = FRONT + 0.6 + i * 2.2 + rng.range(-0.2, 0.2), h = H * (i ? rng.range(0.38, 0.7) * (1 - i * 0.04) : 0.97), r = h * rng.range(0.14, 0.2) * g.tipSize + H * 0.03, d = i ? H * rng.range(0.2, 0.27) + r * 0.5 : 0; B.push({ p: [cos(a) * d, 0, sin(a) * d], q: i ? norm([cos(a) * 0.42, 1, sin(a) * 0.42]) : norm([cos(FRONT) * 0.24, 1, sin(FRONT) * 0.24]), h, r, w: rng.range(0.1, 0.24), flare: rng.range(0.25, 0.75), o: rng.range(0, 9), lobes: rng.int(2, 4) }) }
  const k = mix(33, 46, g.maze) / H, warp = 0.35
  const gy = (x, y, z) => { const e = warp * n3(x * k * 0.24 + o, y * k * 0.24, z * k * 0.24) * 3, X = x * k + e, Y = y * k * 0.72 + e, Z = z * k - e; return sin(X) * cos(Y) + sin(Y) * cos(Z) + sin(Z) * cos(X) }
  const amp = H * 0.024; let lane = 0, into = 0
  const f = (x, y, z) => {
    if (y > H * 0.12) { let away = 1e3; for (const b of B) { const X = x - b.p[0], Z = z - b.p[2], t = X * b.q[0] + y * b.q[1] + Z * b.q[2]; away = min(away, max(hypot(X - b.q[0] * t, y - b.q[1] * t, Z - b.q[2] * t) - b.r * 1.9, t - b.h * 1.35)) } if (away > H * 0.04) return away * 0.72 }
    let D = 1e3; const e = gy(x, y, z), ridge = smooth(1.15, 0, abs(e)); lane = 1 - ridge
    for (const b of B) {
      const X = x - b.p[0], Z = z - b.p[2], t = X * b.q[0] + y * b.q[1] + Z * b.q[2], s = hypot(X - b.q[0] * t, y - b.q[1] * t, Z - b.q[2] * t), away = max(s - b.r * 1.9, t - b.h * 1.35); if (away > H * 0.03) { D = min(D, away); continue } // far off: near enough
      const u = clamp(t / b.h, -0.1, 1.2), a = Math.atan2(Z - b.q[2] * t, X - b.q[0] * t), top = b.h * (1 + b.w * 0.3 * sin(a * b.lobes + b.o)) - 0.6 * (X * b.q[0] + Z * b.q[2] - t * (b.q[0] ** 2 + b.q[2] ** 2)) / max(0.1, hypot(b.q[0], b.q[2])), wall = b.r * 0.24
      const R = b.r * (0.72 + 0.5 * sin(PI * clamp(u * 0.86 + 0.06)) ** 0.9 + b.flare * smooth(0.7, 1.05, u) + 0.4 * smooth(0.18, 0, u)) * (1 + b.w * 0.5 * smooth(0.3, 1, u) * sin(a * b.lobes + b.o))
      const lip = smooth(top - wall * 1.4, top, t), out = s - R - (amp * ridge - amp * 0.5) * (1 - lip * 0.6), inn = R - wall - s + amp * 0.5 * ridge
      // An open barrel: outside, minus its hollow, its rim rounded over.
      const d = smax(out, t - top, wall * 0.7), hollow = -max(-inn, b.h * 0.13 - t), solid = smax(smax(d, hollow, wall * 0.42), (abs(e) - 1.08) * 0.55 / k * smooth(0.12, 0.3, u) + (u < 0.13 ? -1 : 0), wall * 0.3); // and pores right through, where a lane is widest
 if (solid < D) into = smooth(R - wall * 0.2, R - wall * 0.9, s) * smooth(0, 0.2, u)
      D = smin(D, solid, H * 0.03)
    }
    const q = hypot(x, z), base = y - H * 0.05 * smooth(H * 0.42, H * 0.1, q * (1 + 0.2 * n3(x * 5 / H + o, 1, z * 5 / H))) - amp * 0.7 * ridge
    return smin(D, base * 0.8 + max(0, q - H * 0.4) * 0.6, H * 0.05) * 0.72
  }
  const low = shade(rich(pal.base, 0.3, 1.3), 0.9), ink = ramp([low, rich(pal.stem, 0.42, 1.3), rich(pal.disc, 0.64, 1.25), rich(pal.rim, 0.84, 1.15)]), vein = rich(pal.glow, 0.72, 1.15), heart = rich(pal.throat, 0.55, 1.2)
  const wide = H * 0.52, bod = stone(ctx, m, f, { lo: [-wide, 0, -wide], hi: [wide, H * 1.1, wide], cell: H * 0.0142, lip: 1.5, ao: 0.9, paint: (p, nn, ao, edge) => {
    f(...p); const L = lane, hollow = into, u = p[1] / H, c = ink(clamp((1 - L) * 0.72 + 0.12 + 0.2 * u)); m.root([p[0] * 0.8, p[1], p[2] * 0.8], UP, false).bind(0.12 * u * u, 0.3)
    m.skin(0.5, 0.35).ink(blend(blend(c, heart, L * 0.75), vein, hollow * 0.45), ao * mix(1, 0.7, L)).glow(vein, clamp((L ** 3 * 0.55 * smooth(0.02, 0.25, u) + hollow * 0.55 * (0.4 + 0.6 * L))) * ctx.lit)
  } })
  // What looks out of the mouths: feelers with lit ends, and a few shrimp-sized buds on the ridges.
  for (const b of B) { const N = ctx.count(9); for (let i = 0; i < N; i++) { const a = i / N * TAU + b.o, x = norm(cross(b.q, [0, 0.1, 1])), z = cross(x, b.q), s = add(mul(x, cos(a)), mul(z, sin(a))), p = mad(mad(b.p, b.q, b.h * 0.68), s, b.r * 0.97); feeler(ctx, m, arc(p, norm(add(b.q, mul(s, -0.08))), b.h * 0.36 + H * 0.05, { fall: 0.7, n: 9 }).map(q => q), { r: H * 0.0045, tip: 0.5, club: 1.6, ink: t => ink(0.5 + 0.5 * t), lit: t => smooth(0.7, 1, t), phase: chance(i, b.o), on: { flex: 0.08, phase: 0.3 } }) } }
}

/** Nova Shell: a star that burst: three torn shells, one inside the other, with threads of light run out through the tears. */
export function cossupernova(ctx, m) {
  const { g, rng, pal, height: H } = ctx, R = H * 0.29 * g.tipSize, top = [rng.range(-0.05, 0.05) * H, H - R * 1.12, rng.range(-0.05, 0.05) * H], bark = barkOf(rng.range(0, 40), { ridges: 6, wind: 1.4, scale: 1.6 / H }), sway = { flex: 0.42, phase: 0.3 }
  const dark = shade(rich(pal.base, 0.24, 1.3), 0.8), crust = ramp([dark, rich(pal.stem, 0.36, 1.25), rich(pal.top, 0.5, 1.3)]), fire = ramp([rich(pal.glow, 0.55, 1.3), rich(pal.glow, 0.7, 1.2), rich(pal.glow2, 0.86, 1.1)])
  const foot = R * 0.24, pts = curve([[0, 0, 0], [H * 0.03, (top[1] - R) * 0.45, -H * 0.02], mad(top, UP, -R * 0.55)], 22)
  const t0 = trunk(ctx, m, pts, { r: t => foot * (mix(0.62, 0.34, t) + 0.8 * exp(-t * 9) + 0.3 * smooth(0.8, 1, t)), h: bark, depth: 0.24, sides: 30, rows: 46, foot: true, ink: crust, lit: (h, t) => 0.9 * smooth(0.22, 0.02, h) * smooth(0.05, 0.5, t), flex: t => 0.42 * t ** 1.5, skin: [0.1, 0.45, 0.1] })
  runners(ctx, m, foot * 1.1, { n: 6, long: H * 0.2, thick: foot * 0.36, ink: t => crust(0.5 - 0.3 * t) })
  // Shells. Each is a skin of real thickness; noise tears it, wide on the side the star blew out of.
  const long = rng.range(-0.28, 0.34), blow = norm([cos(FRONT + rng.range(-0.7, 0.7)), rng.range(0.15, 0.6), sin(FRONT + rng.range(-0.7, 0.7))]), shells = [[1, 0.05, 0.04], [0.7, 0.05, 0.16], [0.42, 0.06, 0.3]]
  shells.forEach(([q, th, w], i) => {
    const s = rng.range(0, 90), r = R * q, k = 2.1 / r, T = R * th
    const f = (x, y, z) => { const X = x - top[0], Y = (y - top[1]), Z = z - top[2], d = hypot(X, Y, Z) || 1e-6, a = (X * blow[0] + Y * blow[1] + Z * blow[2]) / d, bump = 0.09 * fbm3(X / d * 2.2 + s, Y / d * 2.2, Z / d * 2.2, 3) + 0.028 * fbm3(X / d * 8 + s, Y / d * 8, Z / d * 8, 2), L = r * (1 + bump + 0.1 * a + long * (a * a - 0.33)), tear = fbm3(X / d * 1.9 + s * 2, Y / d * 1.9, Z / d * 1.9, 4), hole = (0.13 - w * 0.25 - (g.torn - 0.3) * 0.34) - tear - smooth(0.35, 0.95, a) * 0.42 + 0.35 * smooth(-0.75, -0.98, Y / d)
      return smax(abs(d - L) - T * (0.7 + 0.5 * tear), -hole * r * 0.75, T * 1.2) * 0.8 }
    const v0 = m.n, t0 = m.solid.length
    stone(ctx, m, f, { lo: top.map(v => v - r * 1.3), hi: top.map(v => v + r * 1.3), cell: r * mix(0.035, 0.055, i / 2), floor: false, ao: 0.8, lip: 1.8, paint: (p, nn, ao, edge) => {
      const X = sub(p, top), d = hypot(...X), inside = (X[0] * nn[0] + X[1] * nn[1] + X[2] * nn[2]) / d, rim = 1 - smooth(0.2, 0.75, abs(inside)), vein = smooth(0.12, 0.0, abs(fbm3(X[0] * k * 1.7 + s, X[1] * k * 1.7, X[2] * k * 1.7, 2))), out = smooth(0, 0.6, inside), heat = clamp(rim * 0.85 + (1 - out) * 0.5 + i * 0.12)
      m.root(top, UP, true).bind(sway.flex, sway.phase).skin(0.35, 0.5, 0.15).ink(blend(crust(0.25 + 0.55 * out + 0.2 * vein), fire(0.2 + rim * 0.8), heat * 0.8), ao).glow(fire(0.3 + rim * 0.6), clamp(rim * 0.75 + (1 - out) * 0.3 + out * vein * 0.6) * ctx.lit)
    } })
    // What holds the shell: threads of the blast, one or more to every piece it was torn into.
    const up = Int32Array.from({ length: m.n - v0 }, (_, q2) => q2), find = q2 => { while (up[q2] !== q2) q2 = up[q2] = up[up[q2]]; return q2 }, held = new Map(), step = ctx.detail > 0.5 ? 320 : 90
    for (let t = t0; t < m.solid.length; t += 3) { const a = find(m.solid[t] - v0); up[find(m.solid[t + 1] - v0)] = a; up[find(m.solid[t + 2] - v0)] = a }
    for (let v = 0, n = m.n - v0; v < n; v++) { const c = find(v), k2 = held.get(c) ?? 0; held.set(c, k2 + 1); if (k2 % step) continue; const e0 = [0, 1, 2].map(a => m.posA[(v0 + v) * 3 + a] - top[a]), d = hypot(...e0), e = mul(e0, 1 / d), b = norm(cross(e, [0.2, 1, 0.1])); feeler(ctx, m, [mad(top, e, R * 0.1), mad(top, e, R * 0.16), mad(top, e, R * 0.22), add(mad(top, e, d * 0.6), mul(b, d * 0.05 * sin(v))), mad(top, e, d)], { r: R * 0.0062, tip: 0.8, sides: 4, ink: t => fire(0.95 - 0.5 * t), lit: t => 0.85 - 0.4 * t, glow: rich(pal.glow, 0.7), on: sway, amount: 0, root: top }) }
  })
  // The heart: a pod of fire, small, so the shells keep their dark.
  pod(ctx, m, top, norm(add(UP, mul(blow, 0.4))), R * 0.2, R * 0.27, { ribs: 6, deep: 0.4, sides: 24, rows: 12, ink: e => fire(1 - e * 0.55), lit: 1, on: sway, twist: 1.2, glow: rich(pal.glow2, 0.85) })
  const N = ctx.count(46); for (let i = 0; i < N; i++) { // threads
    const y = 1 - 2 * (i + 0.5) / N, a = i * GOLDEN, e = norm(add([cos(a) * Math.sqrt(1 - y * y), y, sin(a) * Math.sqrt(1 - y * y)], mul(blow, 0.55))); if (e[1] < -0.72) continue
    const L = R * (0.95 + 0.5 * chance(i, 3)), b = norm(cross(e, [0.2, 1, 0.1])), P = []; for (let k = 0; k <= 9; k++) { const u = k / 9; P.push(add(top, add(mul(e, R * 0.12 + L * u), mul(rotate(b, e, i), R * 0.2 * u * sin(u * 5 + i))))) }
    feeler(ctx, m, P, { r: R * 0.013, tip: 0.42, club: 2.4, sides: 5, ink: t => fire(0.9 - 0.5 * t), lit: t => 0.55 + 0.45 * smooth(0.8, 1, t), glow: rich(pal.glow, 0.72), on: sway, amount: R * 0.05, phase: chance(i, 1), root: mad(top, e, R * 0.12) })
  }
  const S = ctx.count(16); for (let i = 0; i < S; i++) { // crumbs of the shell still held by it
    const a = i * GOLDEN * 1.3, e = norm(add([cos(a), chance(i, 5) * 1.4 - 0.4, sin(a)], mul(blow, 0.3))), p = mad(top, e, R * (1.12 + 0.22 * chance(i, 2))); feeler(ctx, m, [mad(top, e, R * 0.1), mad(top, e, R * 0.16), mad(top, e, R * 0.22), lerp(top, p, 0.5), p], { r: R * 0.005, ink: () => fire(0.6), lit: () => 0.6, on: sway, amount: R * 0.03, phase: chance(i, 8) }); m.bind(sway.flex, sway.phase).skin(0.2, 0.5); pod(ctx, m, p, rotate(e, [0, 0, 1], i), R * 0.028, R * 0.05, { ribs: 3, deep: 0.3, sides: 6, rows: 4, ink: e2 => crust(0.3 + 0.6 * e2), lit: 0.9, flex: R * 0.03, phase: chance(i, 8) })
  }
}

/** Spiny Gullet: one throat, turned towards you: ribbed and wet inside, its spines all pointing the way things go. */
export function abygullettrap(ctx, m) {
  const { g, rng, height: H } = ctx, kind = rng.pick(['lone', 'lone', 'brood', 'twins']), a0 = FRONT + rng.range(-0.55, 0.55), sd = [-sin(a0), 0, cos(a0)], s = rng.sign()
  gullet(ctx, m, mul(sd, kind === 'lone' ? 0 : -s * H * 0.16), H, a0, round(g.arms))
  if (kind === 'twins') gullet(ctx, m, add(mul(sd, s * H * 0.24), [cos(a0) * H * 0.05, 0, sin(a0) * H * 0.05]), H * 0.74, a0 + s * 0.4, 5)
  if (kind === 'brood') for (const [d, f, h, t] of [[0.2, 0.1, 0.46, 0.35], [0.44, -0.02, 0.32, 0.7]]) gullet(ctx, m, add(mul(sd, s * H * d), [cos(a0) * H * f, 0, sin(a0) * H * f]), H * h, a0 + s * t, 4)
}
/** One of them, its foot at O, H tall, its mouth turned to a0. */
function gullet(ctx, m, O, H, a0, arms) {
  const { g, pal } = ctx, rng = ctx.fork('gullet' + round(H * 99)).rng, F2 = [cos(a0), 0, sin(a0)], side = [-F2[2], 0, F2[0]], W = H * 0.17 * g.tipSize, lean = mix(0.05, 0.2, g.lean), ph = 0.3, seed = rng.range(0, 50)
  const P = curve([[0, 0, 0], add(mul(F2, -H * 0.05), [0, H * 0.2, 0]), add(mul(F2, -H * 0.09), mad([0, H * 0.46, 0], side, H * 0.03)), add(mul(F2, H * (lean - 0.05)), [0, H * 0.68, 0]), add(mul(F2, H * (lean + 0.1)), [0, H * 0.78, 0])].map(p => add(p, O)), 46), FR = frames(P), N = P.length - 1
  const rad = t => W * (0.42 + 0.75 * hump(t, 0.36, 0.24) + 0.75 * smooth(0.72, 1, t) ** 1.4 + 0.55 * exp(-t * 14) + 0.17 * hump(t, 0.68, 0.05)), flex = t => 0.5 * t ** 1.6
  const skin = ramp([shade(rich(pal.base, 0.25, 1.3), 0.8), rich(pal.stem, 0.42, 1.3), rich(pal.disc, 0.58, 1.3)]), flesh = ramp([shade(rich(pal.glow, 0.32, 1.3), 0.7), rich(pal.glow, 0.5, 1.4), rich(blend(pal.glow, pal.rim, 0.5), 0.72, 1.2)]), bone = rich(pal.tip, 0.9, 0.7)
  const row = v => v < 0.56 ? { t: v / 0.56, k: 0, w: 1 } : v < 0.66 ? { t: 1, k: (v - 0.56) / 0.1, w: 1 } : { t: 1 - (v - 0.66) / 0.34 * 0.62, k: 1, w: 1 }
  const lipOf = a => 1 + 0.07 * sin(a * 2 + seed) + 0.05 * sin(a * 5 + seed)
  const spot = (a, v) => { // the wall, turned over the lip and down the throat
    const { t, k } = row(v), f = t * N, i = min(N - 1, Math.floor(f)), q = f - i, o = lerp(FR[i].o, FR[i + 1].o, q), x = norm(lerp(FR[i].x, FR[i + 1].x, q)), z = norm(lerp(FR[i].z, FR[i + 1].z, q)), y = norm(lerp(FR[i].y, FR[i + 1].y, q)), th = W * 0.1
    const fold = 1 + (k < 1 ? 0.075 * sin(a * 9 + 3 * sin(t * 5 + seed)) * smooth(0, 0.2, t) * (1 - k) + 0.04 * n3(cos(a) * 3, t * 14, sin(a) * 3 + seed) : -0.11 * (0.5 + 0.5 * sin(t * 74 + 0.8 * sin(a * 3))) ** 2)
    const r = k > 0 && k < 1 ? rad(1) * lipOf(a) + th * 0.9 * sin(k * PI) - th * (1 - cos(k * PI)) / 2 : (rad(t) * mix(1, lipOf(a), smooth(0.8, 1, t)) - (k ? th : 0)) * fold * (k ? min(1, 0.55 + 0.5 * smooth(0.62, 0.9, t)) * smooth(0.38, 0.5, t) ** 0.5 : 1), h = k > 0 && k < 1 ? th * 1.1 * sin(k * PI) : 0
    return add(add(o, mul(y, h + (t > 0.9 ? W * 0.16 * sin(a * 3 + seed) * smooth(0.9, 1, t) : 0))), add(mul(x, cos(a) * r), mul(z, sin(a) * r)))
  }
  m.at().skin(0.35, 0.7)
  surface(m, ctx.k(84, 26), ctx.k(120, 34), (u, v) => spot(u * TAU, v), { loop: true, paint: (u, v, p) => {
    const a = u * TAU, { t, k } = row(v), i = min(N, round(t * N)), rib = 0.5 + 0.5 * sin(t * 74 + 0.8 * sin(a * 3)), wart = smooth(0.25, 0.6, n3(p[0] * 34 / H + seed, p[1] * 34 / H, p[2] * 34 / H)), vein = smooth(0.09, 0.01, abs(n3(cos(a) * 1.6 + seed, t * 3.4, sin(a) * 1.6))), low = 0.5 + 0.5 * smooth(0, 0.12, t)
    m.root(FR[i].o, FR[i].y, false).bind(flex(t), ph)
    if (k === 0) m.skin(0.3, 0.75).ink(ctx.mark(blend(skin(0.12 + 0.62 * t + 0.16 * sin(a * 9 + 3 * sin(t * 5 + seed)) + wart * 0.2), flesh(0.8), smooth(0.86, 1, t) * 0.7), p, t), low).glow(pal.glow, clamp(vein * 0.5 * smooth(0.1, 0.4, t)) * ctx.lit)
    else m.skin(0.55, 1).ink(k < 1 ? flesh(0.8 + 0.2 * sin(k * PI)) : flesh(0.25 + 0.6 * rib * smooth(0.35, 0.9, t)), k < 1 ? 1 : mix(0.3, 0.95, smooth(0.4, 1, t))).glow(pal.glow, clamp(k < 1 ? 0.18 : 0.5 * (1 - rib) * smooth(1, 0.7, t) + 0.55 * smooth(0.75, 0.45, t)) * ctx.lit)
  } }); m.glow(); m.recordLimb({ nodes: P.map((p, i) => ({ p, r: rad(i / N), t: i / N, flex: flex(i / N), phase: ph })), depth: 0 })
  // Teeth: long ones on the lip, then rows of spines down the throat, every one leaning inwards and down.
  const on = { flex: flex(1), phase: ph }, down = mul(FR[N].y, -1)
  for (const [v, n, L, r, tip] of [[0.6, 17, 0.62, 0.07, 0.12], [0.69, 15, 0.42, 0.05, 0.7], [0.735, 13, 0.36, 0.045, 0.85], [0.785, 11, 0.3, 0.04, 1]]) for (let i = 0; i < n; i++) {
    const a = (i + (n % 4) * 0.25 + rng.range(-0.15, 0.15)) / n * TAU, p = spot(a, v), c = FR[round(row(v).t * N)].o, inw = norm(sub(c, p)), l = W * L * rng.range(0.7, 1.15), d = norm(add(inw, mul(v < 0.65 ? FR[N].y : down, v < 0.65 ? 0.75 : tip))), pts = arc(mad(p, inw, -W * 0.02), d, l, { fall: 0, n: 6 }).map((q, k) => add(q, mul(add(down, mul(inw, 0.4)), l * 0.42 * (k / 6) ** 2)))
    const G = frames(pts); m.at().skin(0.35, 0.9).bind(on.flex, on.phase); tube(m, G, { keepRoot: true, sides: ctx.sides(7), square: 0, facets: 0, cap: 'point', radius: t => W * r * (1 - t) ** 0.8, paint: t => m.root(pts[0], G[0].y, true).flex(0).ink(lerp(flesh(0.7), bone, smooth(0, 0.3, t)), 0.6 + 0.4 * t).glow(pal.glow, 0.5 * smooth(0.25, 0, t) * ctx.lit) })
  }
  // The hood: one ridged leaf bent over the mouth from behind, and the lure it dangles.
  const back = mad(FR[N].o, F2, 0), hb = (() => { let best = null, w = -1e9; for (let i = 0; i < 24; i++) { const p = spot(i / 24 * TAU, 0.57), s = -(p[0] * F2[0] + p[2] * F2[2]); if (s > w) { w = s; best = p } } return best })(), hd = norm(add(UP, mul(F2, -0.45))), hl = W * 2.9, hf = facing(mad(hb, hd, -W * 0.15), hd, F2)
  blade(ctx, m, hf, hl, W * 0.86, { shape: v => (0.3 + 0.7 * smooth(0, 0.35, v)) * Math.sqrt(max(0, 1 - v ** 3.4)) * (1 + 0.06 * sin(v * 34)), bend: -2.0, cup: -0.35, relief: (x, v) => abs(sin((v * 7 - abs(x) * 1.6) * PI)) ** 0.6 * (1 - 0.3 * abs(x)) + smooth(0.16, 0, abs(x)), deep: 0.13, nu: 14, nv: 34, ink: (x, v, e) => blend(skin(0.25 + 0.6 * e * 0.8), flesh(0.75), smooth(0.7, 1, abs(x)) * 0.8), lit: (x, v, e) => 0.6 * smooth(0.55, 0.1, e) * smooth(0, 0.3, v) + 0.3 * smooth(0.9, 1, abs(x)), glow: pal.glow, on, amount: W * 0.12, phase: 0.1, skin: [0.45, 0.75, 0] })
  const L0 = (() => { let y = 0, z = 0, p = hf.o; const V = 40; for (let j = 0; j <= V * 0.86; j++) { const a = -2.0 * (j / V) ** 1.2; if (j) { y += cos(a) / V * hl; z += -sin(a) / V * hl } } p = add(add(hf.o, mul(hf.y, y)), mul(hf.z, z)); return p })()
  const lp = arc(L0, norm(add(mul(UP, -1), mul(F2, 0.35))), W * 1.0, { fall: 0.5, n: 12, curl: -0.5 }); feeler(ctx, m, lp, { r: W * 0.03, tip: 0.6, ink: t => skin(0.8), on, amount: W * 0.24, phase: 0.55 })
  m.bind(on.flex, on.phase); pod(ctx, m, lp.at(-1), UP, W * 0.17, W * 0.25, { ribs: 5, deep: 0.2, sides: 16, rows: 10, ink: e => lerp(rich(pal.glow2, 0.85), rich(pal.glow2, 0.65), e), lit: 1, glow: pal.glow2, flex: W * 0.24, phase: 0.55 }); for (let i = 0; i < 5; i++) feeler(ctx, m, arc(mad(lp.at(-1), UP, -W * 0.2), norm([cos(i * 1.26), -0.8, sin(i * 1.26)]), W * 0.4, { fall: 0.8, n: 7 }), { r: W * 0.014, ink: () => rich(pal.glow2, 0.7), lit: t => t, glow: pal.glow2, on, amount: W * 0.26, from: 0.9, phase: 0.55, club: 1.5 })
  // Arms that lie about its foot, suckered, and wait.
  const n = arms; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5) / n * TAU + rng.range(-0.2, 0.2), L = H * rng.range(0.24, 0.4), d = [cos(a), 0, sin(a)], pts = arc(mad(add(O, [0, W * 0.3, 0]), d, W * 0.3), norm(add(d, [0, 0.1, 0])), L, { fall: 1.2, n: 8 }); const k = pts.length; for (let j = 0; j < k; j++) pts[j] = [pts[j][0], max(W * 0.12 * (1 - j / k) + W * 0.05, pts[j][1]), pts[j][2]]; const tip = arc(pts.at(-1), norm(add(d, [0, 0.25, 0])), L * 0.62, { fall: -0.7, curl: -2.2, n: 14 }).slice(1), all = curve([...pts, ...tip], ctx.k(34, 12)), G = frames(all), from = m.n
    m.at().bind(0, ph).skin(0.35, 0.85); tube(m, G, { keepRoot: true, sides: ctx.sides(10), square: 0, facets: 0, cap: 'point', radius: t => W * 0.27 * (1 - t) ** 0.85 + W * 0.012, section: (b, t) => 1 + 0.09 * sin(t * 90) * smooth(1, 0.5, t), paint: (t, b) => { m.root(all[0], G[0].y, true).flex(L * 0.18, smooth(0.45, 1, t), i / n).ink(ctx.mark(skin(0.15 + 0.6 * t + 0.12 * sin(t * 90)), all[0], t), 0.55 + 0.45 * smooth(0, 0.3, t)).glow(pal.glow, smooth(0.8, 1, t) * 0.8 * ctx.lit) } }); m.markRole(from, ROLE.LEAF) }
}

/** Orbitvines: a vine twisted into its own arch, with leaves like hands, and fruit as big as they are; one has split. */
export function fruitpassionfruit(ctx, m) {
  const { g, rng, pal, height: H } = ctx, way = FRONT + PI / 2 + rng.range(-0.35, 0.35), A = [cos(way), 0, sin(way)], B = [cos(way + PI / 2), 0, sin(way + PI / 2)], w = H * mix(0.3, 0.42, g.spread), s = rng.sign(), one = rng.chance(0.4)
  const front = B[0] * cos(FRONT) + B[2] * sin(FRONT) > 0 ? B : mul(B, -1)
  const wood = ramp([shade(rich(pal.base, 0.26, 1.2), 0.9), rich(pal.stem, 0.42, 1.2), rich(pal.top, 0.58, 1.2)]), leaf = ramp([rich(pal.stem, 0.36, 1.35), rich(pal.top, 0.52, 1.3), rich(pal.disc, 0.68, 1.2)]), husk = ramp([rich(pal.glow2, 0.4, 1.3), rich(pal.disc, 0.52, 1.4), rich(pal.rim, 0.72, 1.3)]), jelly = rich(pal.glow2, 0.74, 1.3)
  const P = one ? [mul(A, -w * s), add(mul(A, -w * 1.05 * s), [0, H * 0.4, 0]), add(mul(A, -w * 0.4 * s), [0, H * 0.88, 0]), add(mul(A, w * 0.45 * s), [0, H * 0.9, 0]), add(mul(A, w * 0.98 * s), [0, H * 0.6, 0]), add(mul(A, w * 0.72 * s), [0, H * 0.42, 0])] : [mul(A, -w), add(mul(A, -w * 1.1), [0, H * 0.42, 0]), add(add(mul(A, -w * 0.55), mul(B, w * 0.12)), [0, H * 0.84, 0]), add(mul(A, w * 0.2), [0, H * 0.93, 0]), add(add(mul(A, w * 0.95), mul(B, -w * 0.12)), [0, H * 0.58, 0]), mul(A, w * 0.92)]
  const line = curve(P, ctx.k(70, 26)), th = H * g.girth, up = t => 0.42 * sin(PI * clamp(one ? t * 0.5 : t))
  const F = cords(ctx, m, line, { n: 3, r: th * 0.62, w: th * 0.85, turns: 5, sides: 10, ink: (t, k, a) => wood(0.25 + 0.3 * k + 0.2 * cos(a * 3 + t * 60)), lit: (t, k) => k === 1 ? 0.35 : 0, flex: up, taper: t => one ? mix(1.25, 0.32, t) : 0.65 + 0.6 * (2 * t - 1) ** 2 })
  runners(ctx, m, th * 1.8, { n: 5, long: H * 0.2, thick: th * 0.8, ink: t => wood(0.4 - 0.3 * t), at: P[0] }); if (!one) runners(ctx, m, th * 1.8, { n: 5, long: H * 0.2, thick: th * 0.8, ink: t => wood(0.4 - 0.3 * t), at: P.at(-1) })
  const spot = t => { const f = clamp(t) * (F.length - 1), i = round(f); return { p: F[i].o, d: F[i].y, on: { flex: up(t), phase: 0.3 } } }
  // Leaves in a flight along the top of the arch, each turned to the light.
  const n = ctx.count(17) + 4; for (let i = 0; i < n; i++) { const t = mix(0.14, one ? 0.97 : 0.88, (i + rng.range(-0.2, 0.2)) / n), q = spot(t), e = i % 2 ? 1 : -1, L = H * rng.range(0.15, 0.21) * (1 - 0.35 * abs(t - 0.5)), out = norm(add(add(mul(front, e * 0.8 + 0.15), mul(UP, 0.75)), mul(q.d, rng.range(-0.5, 0.5)))), st = arc(q.p, out, L * 0.62, { fall: 0.6, n: 6 }); feeler(ctx, m, st, { r: th * 0.17, tip: 0.7, ink: () => wood(0.8), on: q.on, amount: L * 0.12, phase: i * 0.37 })
    hand(ctx, m, facing(st.at(-1), norm(add(sub(st.at(-1), st.at(-2)), mul(UP, -0.012))), add(mul(UP, 0.9), mul(front, 0.75))), L, { lobes: [[0, 1], [1.0, 0.82], [-1.0, 0.82]], wide: 0.38, bend: 0.75, ink: (e2, v, a) => leaf(clamp(0.18 + v * 0.5 + e2 * 0.35)), lit: 0.7, glow: pal.glow, on: q.on, flex: 0.2, phase: i * 0.37, teeth: 0.05 }) }
  // Tendrils in coils.
  for (let i = 0; i < ctx.count(9); i++) { const q = spot(0.2 + 0.7 * chance(i, 4)); feeler(ctx, m, arc(q.p, norm([chance(i, 1) - 0.5, 0.3, chance(i, 2) - 0.5]), H * 0.2, { fall: 0.4, curl: 3.6, n: 26 }), { r: th * 0.11, tip: 0.5, ink: () => leaf(0.8), lit: t => 0.5 * smooth(0.5, 1, t), on: q.on, phase: chance(i, 9) }) }
  // Fruit on long stalks inside the arch, largest in the middle. The first of them has split and shows its jelly.
  const N = 4 + round(g.crop * 3), size = H * 0.092 * g.fruitSize
  for (let i = 0; i < N; i++) {
    const t = one ? mix(0.42, 1, (i + 0.5) / N) : mix(0.2, 0.84, (i + 0.5) / N), q = spot(t), open = i === (N >> 1), r = size * (open ? 1.25 : mix(0.72, 1, chance(i, 6))), L = min(q.p[1] - r * 2.6, H * mix(0.07, 0.3, chance(i, 8))), ph = i * 0.31, amt = L * 0.2 + r * 0.15, off = mul(front, (open ? 0.16 : (chance(i, 3) - 0.5) * 0.3) * H), end = add(add(q.p, [0, -L, 0]), off), st = curve([q.p, add(add(q.p, [0, -L * 0.35, 0]), mul(off, 0.8)), end], 8)
    feeler(ctx, m, st, { r: th * 0.24, tip: 0.8, sides: 6, ink: t => wood(0.6 + 0.3 * t), on: q.on, amount: amt, phase: ph })
    const D = open ? norm(add(front, [0, -0.25, 0])) : norm([0.1 * sin(i * 3), -1, 0.1 * cos(i * 3)]), top = end; ring(frame(top, open ? UP : mul(D, -1)), 5, r * 0.1, 1.5, f => blade(ctx, m, f, r * 0.75, r * 0.22, { bend: 0.5, ink: (x, v) => leaf(0.3 + 0.5 * v), on: q.on, amount: amt, along0: 1, along1: 1, phase: ph, nv: 5, nu: 4 }))
    m.bind(q.on.flex, q.on.phase)
    if (!open) { const c = mad(top, D, r * 1.12); pod(ctx, m, c, D, r * 0.94, r * 1.16, { ribs: 0, sides: 22, rows: 16, warts: 0.02, fat: 0.56, ink: (e, v) => husk(0.5 + 0.35 * sin(v * 5) + 0.25 * n3(v * 9 + i, i, 2)), lit: 0, flex: amt, phase: ph, skin: [0.55, 0.95, 0.1] }); m.bind(q.on.flex, q.on.phase); const S = ctx.count(26); for (let k = 0; k < S; k++) { const y = 0.75 - 1.4 * (k + 0.5) / S, a = k * GOLDEN, e = [cos(a) * Math.sqrt(1 - y * y), y, sin(a) * Math.sqrt(1 - y * y)]; bead(ctx, m, mad(add(c, [e[0] * r * 0.93, e[1] * r * 1.1, e[2] * r * 0.93]), e, -r * 0.05), e, r * 0.045, { sides: 5, ink: () => jelly, lit: 0.8, glow: pal.glow2, flex: amt, phase: ph }) } continue }
    // The open one: a bowl of rind facing you, its rim curled, full of clear sacs with a dark seed in each.
    const c = mad(top, UP, -r * 0.95), f = frame(mad(c, D, -r * 1.05), D), rim = v => 1 + 0.05 * sin(v)
    lathe(ctx, m, f, r, [[0, 0], [0.42, 0.05], [0.82, 0.32], [1.04, 0.8], [1.08, 1.16], [1.16, 1.32], [1.02, 1.36], [0.92, 1.18], [0.86, 1.02], [0.55, 0.97], [0, 0.98]], { sides: 34, rows: 30, section: (a, v) => 1 + 0.05 * sin(a * 5 + 1) * smooth(0.3, 0.6, v), paint: (v, a) => { const inn = smooth(0.5, 0.62, v); m.skin(0.5, 0.85).flex(amt / r, 1, ph).ink(inn < 0.5 ? husk(0.35 + v * 0.7) : lerp(rich(pal.tip, 0.88, 0.9), rich(pal.glow2, 0.6, 1.3), smooth(0.62, 0.8, v)), 0.7 + 0.3 * v).glow(pal.glow2, 0.75 * smooth(0.66, 0.85, v) * ctx.lit) } })
    const S = max(9, ctx.count(38)); for (let k = 0; k < S; k++) { const q2 = Math.sqrt((k + 0.4) / S) * 0.76, a = k * GOLDEN, p = toWorld(f, [cos(a) * q2 * r, r * (1.02 + 0.22 * (1 - q2 * q2) + 0.1 * chance(k, 1)), sin(a) * q2 * r]), e = norm(add(D, mul(sub(p, mad(f.o, D, r)), 0.7 / r))), z = r * mix(0.13, 0.17, chance(k, 2)) * Math.sqrt(38 / max(S, 20)); m.bind(q.on.flex, q.on.phase); pod(ctx, m, mad(p, e, -z * 0.15), e, z * 0.36, z * 0.62, { ribs: 0, sides: 6, rows: 5, ink: () => shade(pal.base, 0.5), lit: 0, flex: amt, phase: ph, skin: [0.1, 1, 0] }); bead(ctx, m, mad(p, e, -z), e, z, { sides: 8, glass: ctx.detail > 0.3, ink: v => jelly, lit: 0.5, glow: pal.glow2, flex: amt, phase: ph, skin: [0.9, 1, 0.1], prof: 'ball', on: q.on }) }
  }
  // Two or three passionflowers: ten petals, a corona of striped threads, and the tower in the middle.
  const M = 2 + round(chance(3, round(g.crop * 99))); for (let i = 0; i < M; i++) {
    const q = spot((one ? [0.22, 0.6, 0.38] : [0.3, 0.68, 0.5])[i]), r = H * 0.115 * mix(0.85, 1.1, chance(i, 12)), D = norm(add(add(mul(front, 1.1), mul(UP, 0.55)), mul(A, (i - 0.5) * 0.5))), p = mad(q.p, D, H * 0.06), on = q.on, f = frame(p, D), ph = 0.2 + i * 0.4, amt = r * 0.12
    feeler(ctx, m, [q.p, lerp(q.p, p, 0.5), p], { r: th * 0.26, tip: 1, ink: () => wood(0.8), on, amount: amt, phase: ph })
    for (let k = 0; k < 2; k++) ring(f, 5, r * 0.08, 1.38 + k * 0.1, G => petal(ctx, m, G, r, r * 0.27, { shape: OUTLINES.tongue, bend: -0.25, cup: 0.3, ink: (x, v) => blend(husk(0.75 + 0.25 * v), leaf(0.4), k * 0.5), lit: (x, v) => 0.25 * smooth(0.2, 0, abs(x)), on, amount: amt, along0: 1, along1: 1, phase: ph }), { turn: k * PI / 5 })
    const S = ctx.count(52) + 8; for (let k = 0; k < S; k++) { const a = k / S * TAU, e = add(mul(f.x, cos(a)), mul(f.z, sin(a))), l = r * (k % 2 ? 0.86 : 0.7); feeler(ctx, m, [mad(p, e, r * 0.12), add(mad(p, e, l * 0.6), mul(D, r * 0.13)), add(mad(p, e, l), mul(D, r * 0.2))], { r: r * 0.014, tip: 0.7, sides: 4, ink: t => t < 0.35 ? shade(rich(pal.glow2, 0.35, 1.4), 0.8) : t < 0.6 ? rich(pal.tip, 0.92) : rich(pal.glow, 0.62, 1.3), lit: t => smooth(0.55, 1, t), on, amount: amt * 1.4, from: 0.8, phase: ph }) }
    feeler(ctx, m, [p, mad(p, D, r * 0.42)], { r: r * 0.05, tip: 1, sides: 7, ink: () => leaf(0.9), on, amount: amt, from: 1, phase: ph }); ring({ ...f, o: mad(p, D, r * 0.34) }, 5, r * 0.04, 1.3, G => { feeler(ctx, m, [G.o, mad(G.o, G.y, r * 0.24)], { r: r * 0.018, tip: 1, ink: () => leaf(0.9), on, amount: amt, from: 1, phase: ph }); m.bind(on.flex, on.phase); pod(ctx, m, mad(G.o, G.y, r * 0.25), G.x, r * 0.035, r * 0.085, { ribs: 0, sides: 6, rows: 5, ink: () => rich(pal.glow2, 0.78), lit: 0, flex: amt, phase: ph }) }); ring({ ...f, o: mad(p, D, r * 0.44) }, 3, r * 0.02, 0.95, G => feeler(ctx, m, arc(G.o, G.y, r * 0.26, { fall: 0, n: 5 }), { r: r * 0.024, tip: 0.8, club: 1.6, ink: t => husk(t), lit: t => smooth(0.7, 1, t), on, amount: amt, from: 1, phase: ph }))
  }
}
