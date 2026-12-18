// Stone and mineral lithic families: Basaltpipes, Pumiceballs, Geyserhorns and Lichenrocks.
import { add, clamp, cross, curve, dist, dot, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU, toWorld } from '../core/math.js'
import { cells, fbm } from '../core/noise.js'
import { implicit, smax } from '../core/implicit.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { cleanPath, dropSpecks, even, foot, gasPlume, groundRoots, hexColumn, lithicPal, mixc, outDir, rigid, rooted, safeFrame, seal, stoneFlower, tint, UP } from './lithic.js'

// ---------------------------------------------------------------------------
// 5. BASALTPIPES — clusters of crisp hexagonal basalt columns of many heights,
//    glowing gas vents surging from the active column tops
// ---------------------------------------------------------------------------

/** Axial hex-grid position (q, r) in metres, rotated by a0. */
function hexPos(q, r, step, a0) {
  const x0 = step * (Math.sqrt(3) * q + Math.sqrt(3) * 0.5 * r)
  const z0 = step * 1.5 * r
  const ca = Math.cos(a0), sa = Math.sin(a0)
  return [x0 * ca - z0 * sa, 0, x0 * sa + z0 * ca]
}

export function buildBasaltpipe(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ organ: 3, amphitheatre: 2.8, wave: 2.5, twin: 2.2 }))
  const pal = lithicPal(ctx, 'basalt'), a0 = rng.range(0, TAU)
  const wantCols = clamp(Math.round(g.columns ?? 16), 9, 26)
  const step = clamp(H * g.girth * 0.72, H * 0.042, H * 0.095), colR = step * 0.88
  const activeShare = clamp(g.vents ?? 0.45, 0.25, 0.8), gasScale = clamp(g.plume ?? 1, 0.5, 1.55)
  const cols = [], hexTurn = a0 + Math.PI / 6

  if (plan === 'amphitheatre') {
    // Horseshoe caldera wall of stepped hexagonal columns tallest at the back, stepping down around a glowing central vent.
    const ring1 = [[0, 0]], ring2 = [[1, 0], [1, -1], [0, -1], [-1, 0], [-1, 1], [0, 1]]
    const ring3 = [[2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -1], [-2, 0], [-2, 1], [-2, 2], [-1, 2], [0, 2], [1, 1]]
    const all = [...ring1, ...ring2, ...ring3].slice(0, Math.min(19, wantCols))
    for (const [idx, [q, r]] of all.entries()) {
      const p = hexPos(q, r, step * 1.04, a0), d = Math.hypot(p[0], p[2]), ang = Math.atan2(p[2], p[0])
      const back = 0.5 + 0.5 * Math.cos(ang - a0)
      if (idx > 6 && back < 0.18) continue // leave front horseshoe opening
      const h = idx === 0
        ? H * rng.range(0.18, 0.28)
        : H * mix(0.2, 0.96, back ** 1.15) * (d > step * 1.4 ? rng.range(0.65, 1.0) : rng.range(0.42, 0.72))
      const out = d > 1e-4 ? [p[0] / d, 0, p[2] / d] : [Math.cos(a0), 0, Math.sin(a0)]
      const tilt = d > step * 0.5 ? (0.04 + 0.13 * (h / H) * g.spread) : 0.02
      cols.push({
        p, r: colR * rng.range(0.94, 1.04), h: Math.max(H * 0.08, h),
        axis: norm(add(UP, mul(out, tilt))), active: idx === 0 || (h > H * 0.52 && rng.chance(activeShare + 0.2)),
        sides: idx % 5 === 0 ? 5 : 6, turn: hexTurn + rng.range(-0.04, 0.04),
      })
    }
  } else if (plan === 'wave') {
    // Sweeping curved volcanic colonnade cresting to one side with leaning wind-bent gas vents.
    const count = clamp(wantCols, 11, 22), span = colR * 1.62 * (count * 0.44)
    const X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]]
    for (let i = 0; i < count; i++) {
      const u = i / Math.max(1, count - 1), row = (i % 3) - 1
      const along = (u - 0.5) * span, across = row * colR * 1.56 + Math.sin(u * Math.PI) * colR * 0.9
      const p = [X[0] * along + Z[0] * across, 0, X[2] * along + Z[2] * across]
      const arch = Math.sin(Math.PI * (0.12 + u * 0.82)) ** 1.2 * (1 - Math.abs(row) * 0.28)
      const h = H * clamp(0.14 + arch * 0.84 * rng.range(0.84, 1.08), 0.1, 0.98)
      const lean = mix(0.03, 0.22, u) * mix(0.5, 1.2, g.spread)
      const axis = norm(add(UP, add(mul(X, lean), mul(Z, row * 0.08))))
      cols.push({
        p, r: colR * mix(0.86, 1.08, arch), h, axis,
        active: h > H * 0.5 && rng.chance(activeShare + 0.15), sides: i % 6 === 0 ? 5 : 6,
        turn: hexTurn + rng.range(-0.05, 0.05),
      })
    }
  } else if (plan === 'twin') {
    // Two stepped hexagonal spire turrets connected on the ground by a hexagonal basalt causeway.
    const sep = H * mix(0.24, 0.36, g.spread), X = [Math.cos(a0), 0, Math.sin(a0)]
    const centers = [
      { o: [-X[0] * sep * 0.45, 0, -X[2] * sep * 0.45], scale: 1.0 },
      { o: [X[0] * sep * 0.65, 0, X[2] * sep * 0.65], scale: rng.range(0.62, 0.78) },
    ]
    const cells2 = [[0, 0], [1, 0], [0, -1], [-1, 0], [-1, 1], [0, 1], [1, -1]]
    for (const [ci, C] of centers.entries()) {
      for (let i = 0; i < cells2.length; i++) {
        const [q, r] = cells2[i], off = hexPos(q, r, step * 1.02, a0 + ci * 0.3)
        const p = add(C.o, off), h = H * C.scale * (i === 0 ? 0.96 : mix(0.72, 0.24, (i - 1) / 6) * rng.range(0.85, 1.12))
        const d = len(off), out = d > 1e-4 ? mul(off, 1 / d) : UP
        cols.push({
          p, r: colR * (i === 0 ? 1.04 : rng.range(0.88, 1.0)), h: Math.max(H * 0.1, h),
          axis: norm(add(UP, mul(out, i ? 0.07 * g.spread : 0.03))),
          active: i === 0 || (i < 3 && rng.chance(activeShare)), sides: 6,
          turn: a0 + ci * 0.3 + Math.PI / 6 + rng.range(-0.03, 0.03),
        })
      }
    }
    // Low interlocking causeway stepping-stones linking the two turrets cleanly on the ground.
    for (let k = 1; k <= 3; k++) {
      const p = lerp(centers[0].o, centers[1].o, k / 4)
      cols.push({ p, r: colR * 0.95, h: H * rng.range(0.08, 0.18), axis: UP, active: false, sides: 6, turn: hexTurn })
    }
  } else {
    // Organ: dense tight-packed hexagonal organ-pipe cathedral stepping down from tall off-center spires.
    const spiralHex = [[0, 0], [1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1], [2, 0], [1, 1], [0, 2], [-1, 2], [-2, 2], [-2, 1], [-2, 0], [-1, -1], [0, -2], [1, -2], [2, -2], [2, -1], [3, -1], [2, 1], [-1, 3], [-3, 1], [1, -3]]
    const peak = hexPos(0.35, -0.25, step, a0), n = Math.min(spiralHex.length, wantCols)
    for (let i = 0; i < n; i++) {
      const [q, r] = spiralHex[i], p = hexPos(q, r, step * 1.01, a0), d = dist(p, peak)
      const falloff = Math.exp(-((d / (step * 2.4)) ** 1.45))
      const h = H * clamp((0.12 + 0.86 * falloff) * rng.range(0.76, 1.12), 0.09, 0.98)
      const out = Math.hypot(p[0], p[2]) > 1e-4 ? norm([p[0], 0, p[2]]) : [0, 0, 0]
      const tilt = clamp(Math.hypot(p[0], p[2]) / (step * 4.8), 0, 1) * 0.12 * g.spread
      cols.push({
        p, r: colR * rng.range(0.94, 1.03), h,
        axis: norm(add(UP, mul(out, tilt))),
        active: i === 0 || (h > H * 0.44 && rng.chance(activeShare)), sides: i % 7 === 0 ? 5 : 6,
        turn: hexTurn + rng.range(-0.03, 0.03),
      })
    }
  }

  // Ensure at least two active gas vents on every seed so the glowing gas silhouette always reads.
  const sorted = [...cols].sort((a, b) => b.h - a.h)
  for (let i = 0; i < Math.min(2, sorted.length); i++) sorted[i].active = true

  groundRoots(ctx, m, foot(step * 2.1), { stone: true })
  const sink = Math.min(H * 0.018, colR * 0.25)
  cols.forEach((c, i) => {
    const joints = Math.max(2, Math.round(c.h / Math.max(0.08, c.r * 2.1)))
    const top = hexColumn(ctx, m, c.p, c.axis, c.r, c.h, {
      sides: c.sides, joints, active: c.active, seed: i * 3.7 + a0, pal, sink, tiltRim: rng.range(0.03, 0.14), turn: c.turn,
    })
    if (c.active) {
      const plumeH = clamp(c.r * rng.range(2.6, 4.4) * gasScale, H * 0.1, H * 0.46) + top.depth
      gasPlume(ctx.fork('gp' + i), m, mad(top.throat, top.axis, -top.depth * 0.06), top.axis, c.r * 0.85, plumeH, {
        pal, colorA: pal.gas, colorB: pal.hot, phase: i / cols.length, seed: i * 5.1 + a0,
        ribbons: c.h > H * 0.6 ? 4 : 3, sway: 0.28, bend: 0.42,
      })
    }
  })
  m.at()
}

// ---------------------------------------------------------------------------
// 6. PUMICEBALLS — porous stone spheres stacked on stone stalks,
//    incandescent fire glowing deeply through the real 3D holes
// ---------------------------------------------------------------------------

/**
 * One perforated volcanic pumice sphere with real 3D through-holes carved via surface-nets implicit shell
 * over a blazing incandescent molten fire core inside. Fused rigid to its stalk/collar so nothing slips.
 */
function pumiceSphere(ctx, m, center, R, { pal, holes = 14, seed = 0, flex = 0, phase = 0, skipTop = false } = {}) {
  const { rng, height: H, lit } = ctx, sy = 0.94
  const flAt = (x, y, z) => typeof flex === 'function' ? flex(x, y, z) : flex

  // 1. Inner blazing molten magma core recessed behind the pumice crust (closed solid spheroid).
  const coreR = R * 0.77
  m.at().bind(flAt(center[0], center[1], center[2]), phase)
  rigid(m, () => {
    surface(m, ctx.k(22, 10), ctx.k(14, 7), (u, v) => {
      const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
      const dx = Math.cos(a) * sb, dy = -Math.cos(b), dz = Math.sin(a) * sb
      const r = coreR * (1 + 0.04 * fbm(dx * 3 + seed, dy * 3, dz * 3, 2))
      return [center[0] + dx * r, center[1] + dy * r * sy, center[2] + dz * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const [c1, c2] = cells(p[0] / R * 4.5 + seed, p[1] / R * 4.5, p[2] / R * 4.5)
        const vein = smooth(0.24, 0.02, c2 - c1)
        const hot = clamp(0.55 + 0.45 * vein + 0.2 * Math.sin(v * Math.PI))
        const col = mixc(pal.fire, pal.hot, smooth(0.45, 0.95, hot))
        m.flex(0, v, phase).skin(0.75, 0.45, 0.05).ink(col, 1)
          .glow(hot > 0.72 ? pal.hot : pal.fire, (0.68 + 0.32 * hot) * lit)
      },
    })
  }, flex, phase)

  // 2. Distribute real through-holes & shallow surface vesicles over the pumice crust, avoiding stalk sockets.
  const through = [], pits = []
  const nh = clamp(Math.round(holes), 10, 22)
  for (let i = 0; i < nh; i++) {
    const y = 1 - (i + 0.5) / nh * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLDEN + seed
    const d = norm([Math.cos(a) * rr + rng.range(-0.14, 0.14), y + rng.range(-0.12, 0.12), Math.sin(a) * rr + rng.range(-0.14, 0.14)])
    if (d[1] < -0.72 || (skipTop && d[1] > 0.74)) continue
    const hr = R * rng.range(0.17, 0.25)
    if (through.some(o => dist(o.c, mad(center, d, R * 0.95)) < (o.r + hr) * 1.18)) continue
    through.push({ c: mad(center, [d[0], d[1] * sy, d[2]], R * 0.94), r: hr })
  }
  for (let i = 0; i < 16; i++) {
    const y = 1 - (i + 0.5) / 16 * 2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLDEN * 1.7 + seed + 2
    const d = [Math.cos(a) * rr, y, Math.sin(a) * rr]
    if (d[1] < -0.78) continue
    pits.push({ c: mad(center, [d[0], d[1] * sy, d[2]], R * 1.07), r: R * rng.range(0.11, 0.17) })
  }

  // 3. Perforated porous pumice stone crust via block-sparse surface nets (closed watertight solid).
  const innerK = ctx.detail < 0.35 ? 0.65 : 0.72
  const cell = Math.max(H * 0.0085, R / (ctx.detail > 0.7 ? 9.2 : ctx.detail > 0.35 ? 6.6 : 5.0))
  const pad = R * 1.12, lo = [center[0] - pad, Math.max(-H * 0.01, center[1] - pad * sy), center[2] - pad]
  const hi = [center[0] + pad, center[1] + pad * sy, center[2] + pad]
  const sdf = (x, y, z) => {
    const dx = x - center[0], dy = (y - center[1]) / sy, dz = z - center[2]
    const rad = Math.hypot(dx, dy, dz)
    if (rad > R * 1.15 + cell * 2) return rad - R
    const rough = R * 0.038 * fbm(dx / R * 4.2 + seed, dy / R * 4.2, dz / R * 4.2, 2)
    const dOut = rad - (R + rough)
    const dIn = (R * innerK + rough * 0.45) - rad
    let d = smax(dOut, dIn, R * 0.045)
    for (const h of through) {
      const hd = Math.hypot(x - h.c[0], y - h.c[1], z - h.c[2]) - h.r
      if (hd < R * 0.12) d = smax(d, -hd, R * 0.055)
    }
    for (const q of pits) {
      const hd = Math.hypot(x - q.c[0], y - q.c[1], z - q.c[2]) - q.r
      if (hd < R * 0.08) d = smax(d, -hd, R * 0.03)
    }
    return d
  }

  const fromV = m.n, fromT = m.solid.length
  m.at().bind(flAt(center[0], center[1], center[2]), phase)
  implicit(m, {
    min: lo, max: hi, cell,
    near(x, y, z, Q) {
      const d = Math.hypot(x - center[0], (y - center[1]) / sy, z - center[2]), q = Q / sy
      return d - R * 1.18 < q && d + q > R * (innerK - 0.16) ? sdf : null
    },
    write(x, y, z, nx, ny, nz) {
      const dx = x - center[0], dy = (y - center[1]) / sy, dz = z - center[2]
      const q = Math.hypot(dx, dy, dz) / R
      const [c1] = cells(x / R * 7.5 + seed, y / R * 7.5, z / R * 7.5)
      const microPit = smooth(0.36, 0.1, c1)
      const n = fbm(x / R * 4 + seed, y / R * 4, z / R * 4, 2)
      // Inside pore walls glow with reflected furnace fire; outer skin is dry matte porous volcanic pumice.
      const inside = smooth(0.92, 0.74, q)
      const outerC = mixc(mixc(pal.ash, pal.pale, clamp(0.45 + n * 0.6 + 0.25 * ny)), pal.pit, microPit * 0.55)
      const rimC = mixc(pal.pit, pal.fire, inside * 0.75)
      const col = mixc(outerC, rimC, smooth(0.1, 0.75, inside))
      m.root([x, y, z], UP, false).bind(flAt(x, y, z), phase).flex(0, clamp(y / H), phase)
        .skin(0.03 + inside * 0.35, 0.14 + inside * 0.18, 0)
        .ink(ctx.mark(col, [x, y, z], clamp(y / H)), ctx.ground([x, y, z]) * (0.58 + 0.42 * smooth(-0.7, 0.7, ny)) * (1 - microPit * 0.3))
        .glow(pal.fire, inside * inside * 0.72 * lit)
    },
  })
  dropSpecks(m, fromV, fromT, 20)
  m.at()
}

/** Grooved rigid stone stalk with flared stone socket collar cradling a pumice sphere. */
function stoneStalk(ctx, m, pts, r0, r1, pal, { flex = 0, phase = 0, collarAt = null, collarDir = UP, collarR = 0 } = {}) {
  const P = even(pts, Math.max(8, pts.length - 1)), tri = m.solid.length
  const f0 = typeof flex === 'function' ? flex(P[0][0], P[0][1], P[0][2]) : flex
  m.at().bind(f0, phase)
  rigid(m, () => {
    tube(m, P, {
      keepRoot: true, sides: ctx.sides(10), cap: 'round',
      radius: t => mix(r0, r1, t ** 0.8) * (1 + 0.45 * Math.exp(-t * 12) + 0.18 * smooth(0.78, 1, t)),
      section: (a, t) => 1 + 0.1 * Math.cos(a * 6 + t * 5),
      paint: (t, a, p) => {
        const flute = 0.5 + 0.5 * Math.cos(a * 6 + t * 5)
        const heat = smooth(0.75, 1, t) * (1 - flute) * 0.45
        const c = mixc(mixc(pal.pit, pal.ash, 0.32 + flute * 0.45 + t * 0.2), pal.fire, heat)
        m.flex(0).skin(0.04 + heat * 0.3, 0.18, 0).ink(ctx.mark(c, p, t), ctx.ground(p) * (0.65 + 0.35 * flute)).glow(pal.fire, heat * 0.55 * ctx.lit)
      },
    })
    seal(m, tri)
    if (collarAt && collarR > 0) {
      const f = safeFrame(collarAt, collarDir)
      m.at(f, collarR)
      turned(m, [0, -0.35, 0], UP, 1, [[0, 0], [0.62, 0.08], [0.92, 0.45], [1.14, 0.85], [0.96, 1.02], [0.45, 0.65], [0, 0.55]], {
        sides: ctx.sides(10), section: a => 1 + 0.09 * Math.cos(a * 6),
        paint: v => {
          const rim = smooth(0.55, 0.88, v)
          m.flex(0).skin(0.05, 0.2, 0).ink(mixc(pal.pit, pal.ash, 0.28 + 0.45 * rim), 0.65 + 0.35 * rim).glow(pal.fire, smooth(0.75, 1, v) * 0.35 * ctx.lit)
        },
      })
      m.at()
    }
  }, flex, phase)
  m.at()
}

export function buildPumiceball(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cairn: 3, candelabra: 2.8, clump: 2.6, arch: 2.2 }))
  const pal = lithicPal(ctx, 'pumice'), a0 = rng.range(0, TAU)
  const holes = clamp(Math.round(g.holes * 12 + 10), 10, 22), sz = clamp(g.tipSize ?? 1, 0.75, 1.3)
  const sr = clamp(H * g.girth, H * 0.028, H * 0.068)
  const flexOf = (x, y) => clamp(y / H) * 0.035

  groundRoots(ctx, m, foot(sr * 2.2), { stone: true })

  if (plan === 'cairn') {
    // Tall balanced stack of 3–4 graduated porous pumice spheres bridged by short grooved stone stalks, plus 1–2 side pups.
    const tiers = clamp(Math.round(g.arms ?? 4), 3, 4)
    const R0 = H * mix(0.2, 0.16, (tiers - 3) / 2) * sz
    let curY = H * 0.14, curX = 0, curZ = 0, prevR = 0
    for (let i = 0; i < tiers; i++) {
      const q = i / Math.max(1, tiers - 1), R = R0 * mix(1.05, 0.54, q) * rng.range(0.92, 1.08)
      const driftA = a0 + i * 2.1, off = i === 0 ? 0 : R * rng.range(0.18, 0.36)
      const nx = curX + Math.cos(driftA) * off, nz = curZ + Math.sin(driftA) * off
      const neckH = i === 0 ? curY : prevR * 0.86 + R * 0.84 + H * rng.range(0.05, 0.09)
      const startP = i === 0 ? [0, -H * 0.015, 0] : [curX, curY + prevR * 0.58, curZ]
      const c = [nx, i === 0 ? curY + R * 0.85 : curY + neckH, nz]
      const colAt = [nx, c[1] - R * 0.82, nz]
      const stalkPts = curve([startP, lerp(startP, colAt, 0.5), [nx, c[1] - R * 0.32, nz]], 8)
      stoneStalk(ctx, m, stalkPts, sr * mix(1.25, 0.65, q), sr * mix(0.92, 0.52, q), pal, {
        flex: flexOf, phase: 0.1, collarAt: colAt, collarDir: norm(sub(c, startP)), collarR: R * 0.44,
      })
      pumiceSphere(ctx.fork('pb' + i), m, c, R, { pal, holes, seed: i * 4.7 + a0, flex: flexOf, phase: 0.1, skipTop: i < tiers - 1 })
      // Side budded sphere on the lower/middle tier for asymmetric balance.
      if (i === 0 && rng.chance(0.8)) {
        const ba = a0 + Math.PI * 0.75, br = R * rng.range(0.48, 0.62)
        const dir = norm([Math.cos(ba) * 0.85, 0.52, Math.sin(ba) * 0.85])
        const bc = mad(c, dir, R + br + H * 0.055), bCol = mad(bc, dir, -br * 0.8)
        stoneStalk(ctx, m, [c, lerp(c, bCol, 0.5), mad(bc, dir, -br * 0.25)], sr * 0.62, sr * 0.44, pal, {
          flex: flexOf, phase: 0.1, collarAt: bCol, collarDir: dir, collarR: br * 0.44,
        })
        pumiceSphere(ctx.fork('pbs'), m, bc, br, { pal, holes: Math.max(10, holes - 3), seed: a0 + 19, flex: flexOf, phase: 0.1 })
      }
      curX = nx; curY = c[1]; curZ = nz; prevR = R
    }
  } else if (plan === 'candelabra') {
    // Stout stone trunk splitting into 3–4 curved arms, each carrying a glowing pumice sphere (and one stacked pair).
    const trunkH = H * 0.34, forkP = [0, trunkH, 0]
    stoneStalk(ctx, m, [[0, -H * 0.015, 0], [0, trunkH * 0.5, 0], forkP], sr * 1.4, sr * 1.05, pal, { flex: flexOf, phase: 0.1 })
    const k = clamp(Math.round(g.arms ?? 3), 3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.2, 0.2), out = [Math.cos(a), 0, Math.sin(a)]
      const sp = H * mix(0.22, 0.36, g.spread), R = H * mix(0.16, 0.12, i / k) * sz
      const c = [out[0] * sp, H * rng.range(0.56, 0.78), out[2] * sp], colAt = [c[0], c[1] - R * 0.82, c[2]]
      const pts = curve([forkP, [out[0] * sp * 0.55, trunkH + (c[1] - trunkH) * 0.3, out[2] * sp * 0.55], colAt, [c[0], c[1] - R * 0.3, c[2]]], 10)
      stoneStalk(ctx, m, pts, sr * 0.88, sr * 0.58, pal, { flex: flexOf, phase: 0.1, collarAt: colAt, collarDir: UP, collarR: R * 0.45 })
      const stack = i === 0
      pumiceSphere(ctx.fork('pc' + i), m, c, R, { pal, holes, seed: i * 5.3 + a0, flex: flexOf, phase: 0.1, skipTop: stack })
      if (stack) {
        const R2 = R * 0.62, c2 = [c[0] + out[0] * R * 0.2, c[1] + R * 0.9 + R2 * 0.85 + H * 0.05, c[2] + out[2] * R * 0.2]
        const col2 = [c2[0], c2[1] - R2 * 0.82, c2[2]]
        stoneStalk(ctx, m, [[c[0], c[1] + R * 0.55, c[2]], col2, [c2[0], c2[1] - R2 * 0.3, c2[2]]], sr * 0.5, sr * 0.4, pal, { flex: flexOf, phase: 0.1, collarAt: col2, collarDir: UP, collarR: R2 * 0.45 })
        pumiceSphere(ctx.fork('pcTop'), m, c2, R2, { pal, holes: Math.max(10, holes - 3), seed: a0 + 27, flex: flexOf, phase: 0.1 })
      }
    }
  } else if (plan === 'arch') {
    // Low sweeping volcanic stone bridge arching from the earth with 4 graduated porous pumice spheres riding its spine.
    const span = H * mix(0.38, 0.56, g.spread), hMax = H * 0.48, X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]]
    const archPts = curve([
      [-X[0] * span, -H * 0.015, -X[2] * span],
      add(mul(X, -span * 0.55), [0, hMax * 0.86, 0]),
      add(mul(Z, H * 0.06), [0, hMax, 0]),
      add(mul(X, span * 0.58), [0, hMax * 0.78, 0]),
      [X[0] * span, -H * 0.015, X[2] * span],
    ], 18)
    stoneStalk(ctx, m, archPts, sr * 1.2, sr * 1.0, pal, { flex: flexOf, phase: 0.1 })
    const k = 4
    for (let i = 0; i < k; i++) {
      const t = mix(0.22, 0.78, i / (k - 1)), bp = archPts[Math.round(t * (archPts.length - 1))]
      const R = H * mix(0.11, 0.18, Math.sin(Math.PI * t)) * sz
      const pedH = H * rng.range(0.08, 0.16), c = [bp[0], bp[1] + pedH + R * 0.85, bp[2]]
      const colAt = [bp[0], c[1] - R * 0.8, bp[2]]
      stoneStalk(ctx, m, [[bp[0], bp[1] - sr * 0.2, bp[2]], colAt, [bp[0], c[1] - R * 0.25, bp[2]]], sr * 0.72, sr * 0.54, pal, {
        flex: flexOf, phase: 0.1, collarAt: colAt, collarDir: UP, collarR: R * 0.46,
      })
      pumiceSphere(ctx.fork('pa' + i), m, c, R, { pal, holes, seed: i * 4.1 + a0, flex: flexOf, phase: 0.1 })
    }
  } else {
    // Clump: 4–5 staggered stone stalks rising from the ground, each crowned with a porous pumice sphere (tallest double-stacked).
    const k = clamp(Math.round(g.arms ?? 4) + 1, 4, 5), placed = []
    for (let i = 0; i < k; i++) {
      const q = i / Math.max(1, k - 1), R = H * (i === 0 ? 0.18 : mix(0.15, 0.10, q)) * sz
      let put = null
      for (let tries = 0; tries < 10 && !put; tries++) {
        const a = a0 + i * GOLDEN + tries * 0.45, sp = i === 0 ? H * 0.03 : H * mix(0.18, 0.38, q) * mix(0.75, 1.15, g.spread) + tries * H * 0.03
        const h = H * (i === 0 ? 0.62 : mix(0.54, 0.26, q) * rng.range(0.88, 1.12))
        const c = [Math.cos(a) * sp, Math.max(R * 1.45, h), Math.sin(a) * sp]
        if (placed.every(o => dist(o.c, c) > o.R + R + H * 0.045)) put = { a, sp, c, R }
      }
      if (!put) continue
      placed.push(put)
      const { a, sp, c } = put, base = [Math.cos(a) * sp * 0.35, -H * 0.015, Math.sin(a) * sp * 0.35]
      const colAt = [c[0], c[1] - R * 0.82, c[2]]
      stoneStalk(ctx, m, curve([base, lerp(base, colAt, 0.5), [c[0], c[1] - R * 0.3, c[2]]], 10), sr * mix(1.15, 0.72, q), sr * 0.56, pal, {
        flex: flexOf, phase: 0.1, collarAt: colAt, collarDir: UP, collarR: R * 0.44,
      })
      pumiceSphere(ctx.fork('pl' + i), m, c, R, { pal, holes, seed: i * 5.9 + a0, flex: flexOf, phase: 0.1, skipTop: i === 0 })
      if (i === 0) {
        const R2 = R * 0.58, c2 = [c[0] + Math.cos(a0) * R * 0.15, c[1] + R * 0.9 + R2 * 0.85 + H * 0.045, c[2] + Math.sin(a0) * R * 0.15]
        const col2 = [c2[0], c2[1] - R2 * 0.8, c2[2]]
        stoneStalk(ctx, m, [[c[0], c[1] + R * 0.55, c[2]], col2, [c2[0], c2[1] - R2 * 0.3, c2[2]]], sr * 0.5, sr * 0.38, pal, { flex: flexOf, phase: 0.1, collarAt: col2, collarDir: UP, collarR: R2 * 0.45 })
        pumiceSphere(ctx.fork('plTop'), m, c2, R2, { pal, holes: Math.max(10, holes - 3), seed: a0 + 31, flex: flexOf, phase: 0.1 })
      }
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 7. GEYSERHORNS — curved horn-shaped stone with layered travertine mineral
//    terraces, pulsing steam light rising out of the mouth
// ---------------------------------------------------------------------------

/**
 * One watertight curved horn-shaped stone with crisp layered travertine mineral terraces
 * sculpted along its body and a deep glowing inner throat from which pulsing steam surges.
 */
function geyserHorn(ctx, m, pts, r0, rMouth, { pal, tiers = 8, shelf = 0.28, seed = 0, steamScale = 1, phase = 0 } = {}) {
  const { rng, height: H, lit } = ctx
  const P = even(pts, ctx.k(Math.max(52, tiers * 6), 18)), fs = frames(P), N = P.length - 1
  const mouthF = fs[N], rimW = rMouth * 0.18, rIn = rMouth * 0.72
  // Build closed surface rows: bottom pole -> outer terraced horn wall -> rolled mineral lip -> deep inner throat -> floor pole.
  const rows = []
  rows.push({ f: { ...fs[0], o: [fs[0].o[0], Math.min(-H * 0.012, fs[0].o[1]), fs[0].o[2]] }, r: 0, zone: 0, s: 0, step: 0 })
  for (let i = 0; i <= N; i++) {
    const s = i / N
    // Horn radius tapers gently through the waist then flares boldly toward the mouth, flared at the foot.
    const waist = mix(r0, rMouth, s ** 1.15) * (1 + 0.55 * Math.exp(-s * 10) - 0.14 * Math.sin(Math.PI * s) + 0.22 * smooth(0.75, 1, s))
    rows.push({ f: fs[i], r: waist, zone: 1, s, step: 0 })
  }
  // Rolled thick travertine mouth lip.
  rows.push({ f: { ...mouthF, o: mad(mouthF.o, mouthF.y, rimW * 0.55) }, r: rMouth * 1.18, zone: 2, s: 0.35 })
  rows.push({ f: { ...mouthF, o: mad(mouthF.o, mouthF.y, rimW * 0.82) }, r: rMouth * 0.98, zone: 2, s: 0.7 })
  rows.push({ f: { ...mouthF, o: mad(mouthF.o, mouthF.y, rimW * 0.42) }, r: rIn, zone: 2, s: 1 })
  // Deep glowing superheated throat descending back inside the curved horn.
  for (let k = 1; k <= 4; k++) {
    const u = k / 4, idx = Math.max(2, Math.round(N * (1 - u * 0.34))), fr = fs[idx]
    rows.push({ f: fr, r: k === 4 ? 0 : rIn * mix(0.88, 0.32, u), zone: 3, s: u })
  }

  const nu = ctx.k(40, 18), nv = rows.length - 1, scallops = 7 + (Math.floor(seed * 3) % 5)
  const ptAt = (u, v) => {
    const row = rows[Math.round(v * nv)], a = u * TAU, fr = row.f
    const dir = add(mul(fr.x, Math.cos(a)), mul(fr.z, Math.sin(a)))
    let rad = row.r, flatTop = 0, undercut = 0, bandId = 0
    if (row.zone === 1 && row.r > 0) {
      // Crisp layered mineral terraces: sawtooth horizontal-stepped shelves with scalloped travertine rims.
      const env = smooth(0.04, 0.14, row.s) * smooth(0.98, 0.86, row.s)
      const hStep = row.s * tiers + 0.14 * Math.sin(a * 2 + seed)
      bandId = Math.floor(hStep)
      const ph = hStep - bandId
      // Sawtooth wave: rises sharply to a protruding lip at ph ≈ 0.78, then shelves flat inward at ph ≈ 0.82..1.0.
      const jut = ph < 0.78 ? (ph / 0.78) ** 1.45 : smooth(1, 0.78, ph)
      flatTop = smooth(0.74, 0.88, ph) * smooth(1, 0.92, ph)
      undercut = smooth(0.3, 0.02, ph)
      const sc = 0.68 + 0.32 * Math.abs(Math.sin(a * scallops * 0.5 + bandId * 1.7 + seed)) ** 1.3
      const flute = 1 + 0.055 * Math.cos(a * scallops * 2 + seed) * (1 - flatTop)
      rad = row.r * (flute + shelf * env * jut * sc)
    } else if (row.zone === 2) {
      rad = row.r * (1 + 0.05 * Math.sin(a * scallops + seed))
    }
    return { p: mad(fr.o, dir, rad), row, flatTop, undercut, bandId }
  }

  m.at().bind(0, 0)
  rigid(m, () => {
    surface(m, nu, nv, (u, v) => ptAt(u, v).p, {
      loop: true,
      paint: (u, v) => {
        const { p, row, flatTop, undercut, bandId } = ptAt(u, v)
        const n = fbm(p[0] / H * 10 + seed, p[1] / H * 10, p[2] / H * 10, 2)
        if (row.zone === 3) {
          const deep = smooth(0.05, 0.95, row.s)
          const c = mixc(pal.sinter, mixc(pal.steam, pal.hot, deep), 0.35 + 0.65 * deep)
          m.flex(0).skin(0.65, 0.6, 0.1).ink(c, 0.55 + 0.45 * deep).glow(deep > 0.5 ? pal.hot : pal.steam, (0.45 + 0.55 * deep) * lit)
        } else if (row.zone === 2) {
          const inner = smooth(0.3, 1, row.s)
          const c = mixc(pal.shelf, mixc(pal.steam, pal.hot, inner), inner * 0.72)
          m.flex(0).skin(0.18 + inner * 0.5, 0.78, 0.14).ink(c, 0.85 + 0.15 * row.s).glow(pal.steam, inner * 0.72 * lit)
        } else {
          // Layered mineral bands: alternating warm travertine shelves, pale wet rims and shadowed sinter undercuts.
          const bandTone = 0.5 + 0.5 * Math.sin(bandId * 2.3 + seed)
          const rockC = mixc(pal.rock, pal.sinter, clamp(0.25 + row.s * 0.55 + n * 0.35))
          const banded = mixc(rockC, pal.band, bandTone * 0.42 * smooth(0.1, 0.8, row.s))
          const col = mixc(tint(banded, 1 - undercut * 0.42), pal.shelf, flatTop * 0.82)
          const wetGlow = flatTop * smooth(0.45, 0.95, row.s) * 0.32
          m.flex(0).skin(0.05 + flatTop * 0.12, 0.22 + flatTop * 0.68, flatTop * 0.15)
            .ink(ctx.mark(col, p, row.s), ctx.ground(p) * (0.62 + 0.38 * (1 - undercut * 0.7)))
            .glow(pal.steam, wetGlow * lit)
        }
      },
    })
  }, 0, 0)

  // Dedicated bold horizontal travertine rimstone terrace collars cascading down the lower/outer belly of the horn.
  const nShelves = Math.max(3, Math.round(tiers * 0.55))
  m.at().bind(0, 0)
  rigid(m, () => {
    for (let k = 0; k < nShelves; k++) {
      const s = mix(0.14, 0.76, k / Math.max(1, nShelves - 1))
      const idx = Math.round(s * N), fr = fs[idx]
      const rHorn = mix(r0, rMouth, s ** 1.15) * (1 + 0.45 * Math.exp(-s * 10))
      const shelfR = rHorn * mix(1.48, 1.18, s) * (1 + shelf * 0.55), thick = Math.max(H * 0.014, rHorn * 0.24)
      const cy = Math.max(H * 0.015 + thick, fr.o[1])
      // Strictly horizontal world-space shelf closed at both poles so water-level mineral terraces read cleanly.
      const shelfProf = [
        [0, -thick * 0.85], [0.82, -thick * 0.72], [1.0, -thick * 0.15],
        [1.04, thick * 0.12], [0.92, thick * 0.24], [0.55, thick * 0.18], [0, thick * 0.16],
      ]
      const nuS = ctx.k(28, 14), nvS = shelfProf.length - 1
      surface(m, nuS, nvS, (u, v) => {
        const a = u * TAU, q = shelfProf[Math.round(v * nvS)]
        const lob = 1 + 0.16 * Math.sin(a * (5 + k % 3) + seed + k * 1.9) + 0.08 * Math.cos(a * 11 - seed)
        const rad = q[0] * shelfR * (q[0] > 0.6 ? lob : 1)
        return [fr.o[0] + Math.cos(a) * rad, cy + q[1], fr.o[2] + Math.sin(a) * rad]
      }, {
        loop: true,
        paint: (u, v, p) => {
          const top = v > 0.48 && v < 0.86, rim = Math.abs(v - 0.56) < 0.14
          const pool = v > 0.64 && v < 0.92
          const c = top ? mixc(pal.shelf, pal.band, rim ? 0.45 : 0.18) : tint(mixc(pal.rock, pal.sinter, 0.45), 0.75)
          m.flex(0).skin(pool ? 0.35 : 0.06, top ? 0.86 : 0.24, pool ? 0.18 : 0)
            .ink(c, top ? 0.92 : 0.55)
            .glow(pal.steam, (pool ? 0.42 : rim ? 0.22 : 0) * smooth(0.1, 0.85, s) * lit)
        },
      })
    }
  }, 0, 0)

  // Pulsing steam light plume anchored slightly inside the throat floor pole so it never floats.
  const throatIdx = Math.max(2, Math.round(N * (1 - 0.34))), throatP = mad(fs[throatIdx].o, mouthF.y, -rMouth * 0.08)
  const plumeL = clamp(rMouth * rng.range(2.6, 4.4) * steamScale, H * 0.18, H * 0.56) + dist(throatP, mouthF.o)
  gasPlume(ctx.fork('gs' + Math.round(seed * 10)), m, throatP, mouthF.y, rMouth * 0.92, plumeL, {
    pal, colorA: pal.steam, colorB: pal.hot, phase, seed: seed + 7.1, ribbons: 4, sway: 0.26, bend: 0.32,
  })
}

export function buildGeyserhorn(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ cornucopia: 3, twin: 2.8, spiral: 2.5, cluster: 2.4 }))
  const pal = lithicPal(ctx, 'geyser'), a0 = rng.range(0, TAU)
  const tiers = clamp(Math.round(g.terraces ?? 8), 5, 13), shelf = clamp(g.shelf ?? 0.28, 0.14, 0.44)
  const steamScale = clamp(g.steam ?? 1, 0.55, 1.55)
  const r0 = clamp(H * g.girth, H * 0.08, H * 0.19)

  // Broad stepped basal travertine sinter mound anchoring the horn(s) solidly into the ground.
  const baseR = r0 * (plan === 'cluster' ? 2.5 : plan === 'twin' ? 2.2 : 1.75)
  m.at().bind(0, 0)
  rigid(m, () => {
    const nu = ctx.k(32, 14), nv = ctx.k(10, 5), tri = m.solid.length
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU, q = 1 - v
      const lob = 1 + 0.16 * Math.sin(a * 6 + a0) + 0.09 * Math.cos(a * 11 - a0)
      const stepY = Math.floor(v * 3) / 3 * 0.35 + v * 0.65
      const r = v === 1 ? 0 : baseR * q * lob
      const y = v === 0 ? -H * 0.015 : H * 0.12 * stepY
      return [Math.cos(a) * r, y, Math.sin(a) * r]
    }, {
      loop: true,
      paint: (u, v, p) => {
        const ledge = smooth(0.7, 0.95, (v * 3) % 1)
        const c = mixc(mixc(pal.rock, pal.sinter, 0.35 + v * 0.5), pal.shelf, ledge * 0.7)
        m.flex(0).skin(0.06, 0.24 + ledge * 0.55, 0).ink(c, ctx.ground(p)).glow()
      },
    })
    seal(m, tri)
  }, 0, 0)
  groundRoots(ctx, m, foot(baseR * 0.78), { stone: true })

  const hornPts = (start, a, reach, h, bend, twist = 0) => {
    const X = [Math.cos(a), 0, Math.sin(a)], Z = [-X[2], 0, X[0]]
    return curve([
      [start[0], -H * 0.015, start[2]],
      add(start, add(mul(X, reach * 0.12), [0, h * 0.32, 0])),
      add(start, add(add(mul(X, reach * 0.55), mul(Z, reach * twist * 0.5)), [0, h * 0.68, 0])),
      add(start, add(add(mul(X, reach * (0.95 + bend * 0.2)), mul(Z, reach * twist)), [0, h * (0.98 - bend * 0.14), 0])),
    ], 20)
  }

  if (plan === 'twin') {
    // Two opposing curved geyser horns leaning away from each other over a shared terraced sinter base.
    const X = [Math.cos(a0), 0, Math.sin(a0)]
    const p1 = hornPts([-X[0] * r0 * 0.5, 0, -X[2] * r0 * 0.5], a0 + Math.PI, H * mix(0.28, 0.44, g.spread), H * 0.76, 0.22, 0.14)
    const p2 = hornPts([X[0] * r0 * 0.55, 0, X[2] * r0 * 0.55], a0 + 0.35, H * mix(0.24, 0.38, g.spread), H * rng.range(0.5, 0.64), 0.35, -0.18)
    geyserHorn(ctx, m, p1, r0 * 1.05, r0 * 1.18, { pal, tiers, shelf, seed: a0, steamScale, phase: 0.1 })
    geyserHorn(ctx, m, p2, r0 * 0.82, r0 * 0.92, { pal, tiers: Math.max(5, tiers - 2), shelf, seed: a0 + 4.3, steamScale: steamScale * 0.8, phase: 0.55 })
  } else if (plan === 'spiral') {
    // Bold ram's-horn stone arch sweeping through a tight dramatic arc with deep travertine steps.
    const X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]], R = H * 0.38, sr = Math.min(r0, H * 0.13)
    const pts = Array.from({ length: 22 }, (_, i) => {
      const t = i / 21, ang = mix(-0.12, 2.25, t)
      const rx = (1 - Math.cos(ang)) * R * 0.8, ry = Math.sin(ang) * R * 1.15 + t * H * 0.28
      const rz = Math.sin(t * Math.PI) * R * 0.36
      return [X[0] * rx + Z[0] * rz, i === 0 ? -H * 0.015 : Math.max(H * 0.02, ry), X[2] * rx + Z[2] * rz]
    })
    geyserHorn(ctx, m, pts, sr * 1.15, sr * 1.0, { pal, tiers: tiers + 2, shelf: shelf * 1.05, seed: a0, steamScale, phase: 0.2 })
  } else if (plan === 'cluster') {
    // Steaming hot-spring field: 3–4 graduated curving stone horns leaning outward from the sinter dome.
    const k = clamp(Math.round(g.arms ?? 3), 3, 4)
    for (let i = 0; i < k; i++) {
      const a = a0 + i / k * TAU + rng.range(-0.22, 0.22), q = i / Math.max(1, k - 1)
      const off = i === 0 ? 0 : r0 * rng.range(0.85, 1.35)
      const start = [Math.cos(a) * off, 0, Math.sin(a) * off]
      const h = H * (i === 0 ? 0.74 : mix(0.6, 0.36, q) * rng.range(0.88, 1.1))
      const pts = hornPts(start, a, H * mix(0.18, 0.34, g.spread) * (i ? 1 : 0.75), h, rng.range(0.15, 0.42), (i % 2 ? 1 : -1) * 0.14)
      geyserHorn(ctx, m, pts, r0 * mix(1.05, 0.68, q), r0 * mix(1.12, 0.78, q), {
        pal, tiers: Math.max(5, tiers - (i ? 2 : 0)), shelf, seed: a0 + i * 3.7, steamScale: steamScale * (i ? 0.75 : 1), phase: i / k,
      })
    }
  } else {
    // Cornucopia: one monumental curved stone horn + 1–2 baby bud-horns steaming at its base.
    const pts = hornPts([0, 0, 0], a0, H * mix(0.28, 0.48, g.spread), H * 0.78, rng.range(0.2, 0.48), rng.range(-0.18, 0.18))
    geyserHorn(ctx, m, pts, r0 * 1.22, r0 * 1.32, { pal, tiers, shelf, seed: a0, steamScale, phase: 0.15 })
    const buds = rng.int(1, 2)
    for (let i = 0; i < buds; i++) {
      const a = a0 + Math.PI + (i ? 0.85 : -0.85), d = r0 * rng.range(1.1, 1.45)
      const bpts = hornPts([Math.cos(a) * d, 0, Math.sin(a) * d], a, H * 0.16, H * rng.range(0.24, 0.36), 0.3, 0.1)
      geyserHorn(ctx, m, bpts, r0 * 0.56, r0 * 0.64, {
        pal, tiers: 5, shelf: shelf * 0.85, seed: a0 + (i + 1) * 6.3, steamScale: steamScale * 0.62, phase: 0.45 + i * 0.25,
      })
    }
  }
  m.at()
}

// ---------------------------------------------------------------------------
// 8. LICHENROCKS ('rot') — angular cleaved boulders crusted with glowing
//    foliose lichens and chiseled stone flowers blooming from the crevices
// ---------------------------------------------------------------------------

/** Build an angular, cleaved boulder SDF radius function so lichen plates and stone flowers seat flush on it. */
function makeBoulderShape(rng, rx, ry, rz, seed) {
  // 7–9 random cleavage planes give crisp angular rock faces instead of smooth rubbery potatoes.
  const planes = Array.from({ length: rng.int(7, 9) }, (_, i) => {
    const a = i * GOLDEN + seed, y = rng.range(-0.65, 0.85), rr = Math.sqrt(Math.max(0.05, 1 - y * y))
    return { n: norm([Math.cos(a) * rr, y, Math.sin(a) * rr]), cut: rng.range(0.68, 0.88) }
  })
  return (dx, dy, dz) => {
    let k = 1.0
    for (const pl of planes) {
      const d = dx * pl.n[0] + dy * pl.n[1] + dz * pl.n[2]
      if (d > pl.cut) k = Math.min(k, (pl.cut + (d - pl.cut) * 0.32) / d)
    }
    const strata = 0.045 * Math.sin(dy * 9 + seed + fbm(dx * 2.5 + seed, dy * 2.5, dz * 2.5, 2) * 2.5)
    const grit = 0.08 * fbm(dx * 3.1 + seed, dy * 3.1, dz * 3.1, 3)
    const s = k * (1 + strata + grit)
    return [dx * rx * s, dy * ry * s, dz * rz * s]
  }
}

/** Draw one weathered cleaved boulder with glowing crustose map-lichen painted onto its shady/upper faces. */
function drawBoulder(ctx, m, center, rx, ry, rz, { pal, lichenAmt = 0.55, seed = 0, flatBottom = true, rot = 0 } = {}) {
  const { rng, height: H, lit } = ctx, shape = makeBoulderShape(rng, rx, ry, rz, seed)
  const ca = Math.cos(rot), sa = Math.sin(rot)
  const spinXZ = p => [p[0] * ca - p[2] * sa, p[1], p[0] * sa + p[2] * ca]
  const nu = ctx.k(32, 14), nv = ctx.k(20, 10)
  const ptAt = (u, v) => {
    const a = u * TAU, b = v * Math.PI, sb = Math.sin(b)
    const dx = Math.cos(a) * sb, dy = -Math.cos(b), dz = Math.sin(a) * sb
    const p = spinXZ(shape(dx, dy, dz))
    const wy = center[1] + p[1]
    return [center[0] + p[0], flatBottom ? Math.max(-H * 0.015, wy) : wy, center[2] + p[2]]
  }
  m.at().bind(0, 0)
  rigid(m, () => {
    surface(m, nu, nv, ptAt, {
      loop: true,
      paint: (u, v, p, n) => {
        const sc = Math.max(rx, ry, rz)
        const fn = fbm(p[0] / sc * 3.2 + seed, p[1] / sc * 3.2, p[2] / sc * 3.2, 3)
        const [c1, c2] = cells(p[0] / sc * 5.5 + seed, p[1] / sc * 5.5, p[2] / sc * 5.5)
        // Crustose bioluminescent map-lichen colonising upper & side faces with bright scalloped margins.
        const field = fn + 0.35 * n[1] - 0.15 + (lichenAmt - 0.5) * 0.45
        const patch = smooth(0.18, 0.34, field) * smooth(-0.25, 0.25, n[1])
        const rim = smooth(0.16, 0.28, field) * smooth(0.46, 0.26, field)
        const vein = smooth(0.14, 0.02, c2 - c1) * patch
        const rock = mixc(pal.slate, pal.stone, clamp(0.4 + fn * 0.65 + smooth(0.4, 0.9, n[1]) * 0.25))
        const rockPal = mixc(rock, pal.pale, smooth(0.6, 0.95, n[1]) * 0.28)
        const lich = mixc(pal.lichen, pal.margin, clamp(rim * 1.4 + vein * 0.7))
        const col = mixc(rockPal, lich, patch * 0.92)
        const glowAmt = clamp(rim * 0.95 + vein * 0.65 + patch * 0.22) * lit
        m.flex(0).skin(0.03 + patch * 0.35, 0.14 + patch * 0.25, 0)
          .ink(ctx.mark(col, p, clamp(p[1] / H)), ctx.ground(p) * (0.58 + 0.42 * smooth(-0.7, 0.6, n[1])))
          .glow(rim > 0.35 ? pal.glow2 : pal.glow, glowAmt)
      },
    })
  }, 0, 0)
  return {
    center, rx, ry, rz, rot,
    onSurface(dir) {
      const d = norm(dir)
      const lx = d[0] * ca + d[2] * sa, lz = -d[0] * sa + d[2] * ca
      const off = spinXZ(shape(lx, d[1], lz))
      return { p: add(center, off), n: d }
    },
    inside(p) {
      const dx = p[0] - center[0], dy = p[1] - center[1], dz = p[2] - center[2]
      const lx = dx * ca + dz * sa, lz = -dx * sa + dz * ca
      return Math.hypot(lx / rx, dy / ry, lz / rz)
    },
  }
}

/** 3D ruffled foliose lichen rosette hugging a boulder surface with tiny glowing fruiting cups (apothecia). */
function lichenRosette(ctx, m, boulder, dir, R, { pal, seed = 0 } = {}) {
  const { lit } = ctx, s = boulder.onSurface(dir), f = safeFrame(s.p, s.n)
  const lobes = 6 + (Math.floor(seed * 7) % 4)
  m.at().bind(0, 0)
  rigid(m, () => {
    // Ruffled foliose thallus sheet conforming to the boulder curve, with center sunk slightly into the rock.
    const nu = ctx.k(28, 12), nv = ctx.k(6, 3)
    surface(m, nu, nv, (u, v) => {
      const a = u * TAU
      const lob = 0.72 + 0.28 * Math.abs(Math.sin(a * lobes * 0.5 + seed)) ** 0.75 + 0.1 * Math.cos(a * lobes * 1.5 - seed)
      const r = v * R * lob
      const wOff = add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r))
      const projDir = norm(sub(add(s.p, wOff), boulder.center))
      const surf = boulder.onSurface(projDir).p
      const curl = Math.sin(a * lobes + seed) * R * 0.08 * smooth(0.45, 1, v) + smooth(0.65, 1, v) * R * 0.14
      return mad(surf, projDir, mix(-R * 0.06, R * 0.06, v) + curl)
    }, {
      loop: true, thin: true,
      paint: (u, v) => {
        const edge = smooth(0.62, 1, v), lobePeak = Math.abs(Math.sin(u * TAU * lobes * 0.5 + seed))
        const c = mixc(pal.lichen, pal.margin, clamp(edge * 0.85 + lobePeak * 0.25))
        m.flex(0).skin(0.55, 0.35, 0.08).ink(c, 0.7 + 0.3 * v).glow(edge > 0.5 ? pal.glow2 : pal.glow, (0.28 + 0.68 * edge) * lit)
      },
    })
    // 3–5 tiny raised glowing apothecia spore-cups nestled on the rock in the center of the lichen rosette.
    for (let i = 0; i < 4; i++) {
      const a = i * GOLDEN + seed, q = i === 0 ? 0 : R * 0.3
      const raw = add(s.p, add(mul(f.x, Math.cos(a) * q), mul(f.z, Math.sin(a) * q)))
      const proj = boulder.onSurface(sub(raw, boulder.center)), cr = R * (i === 0 ? 0.16 : 0.11)
      const cp = mad(proj.p, proj.n, -cr * 0.25)
      turned(m, cp, proj.n, cr, [[0, -0.3], [0.42, 0], [0.95, 0.45], [1.1, 0.8], [0.75, 0.92], [0.35, 0.65], [0, 0.6]], {
        sides: ctx.sides(7),
        paint: v => {
          const cup = smooth(0.55, 1, v)
          m.flex(0).skin(0.6, 0.55, 0.1).ink(mixc(pal.lichen, pal.margin, cup), 0.75 + 0.25 * cup).glow(pal.glow2, (0.4 + 0.6 * cup) * lit)
        },
      })
    }
  }, 0, 0)
  m.at()
}

export function buildLichenrock(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ monolith: 3, cairn: 2.8, dolmen: 2.5, outcrop: 2.5 }))
  const pal = lithicPal(ctx, 'lichen'), a0 = rng.range(0, TAU)
  const lichAmt = clamp(g.lichen ?? 0.6, 0.25, 1), flowerWant = clamp(Math.round(g.flowers ?? 5), 3, 9)
  const sz = clamp(g.tipSize ?? 1, 0.75, 1.3)
  const boulders = []

  if (plan === 'monolith') {
    // Tall angled erratic boulder + 2 shoulder stones at its foot.
    const rx = H * rng.range(0.32, 0.42), ry = H * rng.range(0.46, 0.54), rz = H * rng.range(0.28, 0.36)
    boulders.push(drawBoulder(ctx, m, [0, ry * 0.76, 0], rx, ry, rz, { pal, lichenAmt: lichAmt, seed: a0 }))
    for (let i = 0; i < 2; i++) {
      const a = a0 + (i ? 2.2 : -1.5), r = H * rng.range(0.18, 0.25), d = rx * rng.range(0.75, 1.02)
      boulders.push(drawBoulder(ctx, m, [Math.cos(a) * d, r * 0.65, Math.sin(a) * d], r * 1.15, r * 0.85, r * 0.95, { pal, lichenAmt: lichAmt, seed: a0 + (i + 1) * 4.7 }))
    }
    groundRoots(ctx, m, foot(rx * 0.95), { stone: true })
  } else if (plan === 'cairn') {
    // 3–4 stacked/wedged angular boulders climbing upward into a glowing mossy cairn.
    const layers = rng.int(3, 4)
    let cy = 0, cx = 0, cz = 0, prevRy = 0
    for (let i = 0; i < layers; i++) {
      const q = i / Math.max(1, layers - 1)
      const rx = H * mix(0.38, 0.17, q) * rng.range(0.9, 1.1), ry = H * mix(0.21, 0.15, q) * rng.range(0.88, 1.1), rz = rx * rng.range(0.82, 1.05)
      if (i === 0) cy = ry * 0.72
      else {
        const a = a0 + i * 2.2, off = rx * rng.range(0.12, 0.24)
        cx += Math.cos(a) * off; cz += Math.sin(a) * off; cy += (prevRy + ry) * 0.56
      }
      boulders.push(drawBoulder(ctx, m, [cx, cy, cz], rx, ry, rz, { pal, lichenAmt: lichAmt, seed: a0 + i * 5.3, flatBottom: i === 0 }))
      prevRy = ry
    }
    groundRoots(ctx, m, foot(boulders[0].rx * 0.95), { stone: true })
  } else if (plan === 'dolmen') {
    // Two chunky base boulders bridged by a broad heavy tilted capstone slab, forming a mossy rock arch.
    const X = [Math.cos(a0), 0, Math.sin(a0)], sep = H * mix(0.24, 0.34, g.spread)
    const hBase = H * rng.range(0.46, 0.56), rBase = H * rng.range(0.22, 0.28)
    for (const sg of [-1, 1]) {
      const h = hBase * (sg > 0 ? 1 : rng.range(0.92, 1.0))
      boulders.push(drawBoulder(ctx, m, [X[0] * sg * sep, h * 0.52, X[2] * sg * sep], rBase, h * 0.62, rBase * 0.92, {
        pal, lichenAmt: lichAmt, seed: a0 + (sg > 0 ? 1.5 : 6.1),
      }))
    }
    // Broad flat capstone rotated to bridge cleanly across both base boulders.
    const capY = hBase * 0.88, capRx = sep + rBase * 0.98, capRy = H * rng.range(0.15, 0.22), capRz = H * rng.range(0.26, 0.36)
    boulders.push(drawBoulder(ctx, m, [0, capY, 0], capRx, capRy, capRz, { pal, lichenAmt: lichAmt * 1.15, seed: a0 + 11.4, flatBottom: false, rot: a0 }))
    groundRoots(ctx, m, foot(sep * 0.95), { stone: true })
  } else {
    // Outcrop: 4–6 half-buried bedrock boulders clustering into a spreading mossy rock garden.
    const nb = rng.int(4, 6)
    for (let i = 0; i < nb; i++) {
      const q = i === 0 ? 0 : Math.sqrt(i / nb), a = a0 + i * GOLDEN
      const r = H * (i === 0 ? 0.34 : mix(0.28, 0.16, q)) * rng.range(0.88, 1.12)
      const d = i === 0 ? 0 : H * mix(0.22, 0.5, q) * mix(0.75, 1.15, g.spread)
      boulders.push(drawBoulder(ctx, m, [Math.cos(a) * d, r * 0.64, Math.sin(a) * d], r * 1.12, r * rng.range(0.72, 1.08), r * 0.96, {
        pal, lichenAmt: lichAmt, seed: a0 + i * 4.1,
      }))
    }
    groundRoots(ctx, m, foot(H * 0.36), { stone: true })
  }

  // Crust the upper faces and brows of the boulders with 3D glowing foliose lichen rosettes.
  const nLichen = ctx.count(clamp(Math.round(lichAmt * 10 + 4), 4, 14)), lichPlaced = []
  for (let i = 0; i < nLichen; i++) {
    const b = boulders[i % boulders.length]
    for (let tries = 0; tries < 8; tries++) {
      const a = a0 + i * GOLDEN + tries * 0.7, elev = rng.range(0.25, 0.92), rr = Math.sqrt(Math.max(0.05, 1 - elev * elev))
      const d = norm([Math.cos(a) * rr, elev, Math.sin(a) * rr]), s = b.onSurface(d)
      if (s.p[1] < H * 0.08) continue
      const lr = Math.min(b.rx, b.ry, b.rz) * rng.range(0.32, 0.56)
      // Skip spots buried inside another boulder.
      if (boulders.some(o => o !== b && o.inside(s.p) < 0.96)) continue
      if (lichPlaced.some(q => dist(q.p, s.p) < (q.r + lr) * 0.75)) continue
      lichPlaced.push({ p: s.p, r: lr })
      lichenRosette(ctx, m, b, d, lr, { pal, seed: i * 3.1 + a0 })
      break
    }
  }

  // Chiseled stone flowers erupting from the top ledges and crevices of the boulders (spaced cleanly apart).
  const flowersPlaced = []
  for (let i = 0; i < flowerWant; i++) {
    const b = boulders[(i === 0 ? boulders.length - 1 : i) % boulders.length]
    const hero = i < Math.max(1, Math.round(flowerWant * 0.35))
    const fR = H * (hero ? rng.range(0.11, 0.16) : rng.range(0.06, 0.1)) * sz
    for (let tries = 0; tries < 14; tries++) {
      const a = a0 + i * GOLDEN * 1.4 + tries * 0.65, elev = rng.range(0.45, 0.98), rr = Math.sqrt(Math.max(0.02, 1 - elev * elev))
      const d = norm([Math.cos(a) * rr, elev, Math.sin(a) * rr]), s = b.onSurface(d)
      if (s.p[1] < H * 0.12) continue
      if (boulders.some(o => o !== b && o.inside(s.p) < 1.04)) continue
      if (flowersPlaced.some(q => dist(q.p, s.p) < (q.r + fR) * 1.15)) continue
      flowersPlaced.push({ p: s.p, r: fR })
      stoneFlower(ctx, m, mad(s.p, s.n, -fR * 0.04), norm(add(s.n, [0, 0.55, 0])), fR, {
        pal, whorls: hero ? 3 : 2, petals: hero ? 7 : 6, seed: i * 4.3 + a0,
      })
      break
    }
  }
  m.at()
}
