// Volvoxes: hollow glass spheres that roll slowly, laced with somatic cells and beating cilia, holding
// tethered hollow glass daughter spheres inside, and luminous granddaughter spheres inside those.
import { add, clamp, cross, dist, dot, frame, GOLDEN, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { PROFILES, surface, tube, turned } from '../core/shapes.js'
import { mixc, shade, SUNK, UP } from './starred.js'

/** Evenly spaced unit directions over a sphere via golden spiral. */
function fibSphere(n, a0 = 0) {
  const out = []
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(Math.max(0, 1 - y * y)), a = a0 + i * GOLDEN
    out.push([Math.cos(a) * r, y, Math.sin(a) * r])
  }
  return out
}

/** Pack non-overlapping sub-spheres inside an outer sphere of radius outerR (centered at c). */
function packInside(rng, c, outerR, count, rMin, rMax, { bulgeDir = null, minWall = 0.08, existing = [], avoid = null } = {}) {
  const out = [...existing]
  for (let i = 0; i < count; i++) {
    const frac = i / Math.max(1, count - 1)
    let r = mix(rMax, rMin, frac ** 0.8) * rng.range(0.88, 1.12)
    let best = null, bestScore = -1e9
    for (let tries = 0; tries < 48; tries++) {
      const d = rng.dir(), maxDist = Math.max(0.01, outerR * (1 - minWall) - r)
      const q = rng.range(0.18, 1) ** 0.55 * maxDist
      let p = mad(c, d, q)
      if (bulgeDir) p = mad(p, bulgeDir, outerR * 0.12)
      const fromC = dist(p, c)
      if (fromC + r > outerR * (1 - minWall * 0.7)) {
        const shrink = (outerR * (1 - minWall * 0.7) - r) / (fromC || 1)
        if (shrink <= 0) continue
        p = mad(c, norm(sub(p, c)), Math.max(0, fromC * shrink))
      }
      if (avoid && dist(p, avoid.c) < avoid.r + r) continue
      let ok = true, minGap = 1e9
      for (const o of out) {
        const gap = dist(p, o.c) - (o.r + r)
        if (gap < outerR * 0.045) { ok = false; break }
        minGap = Math.min(minGap, gap)
      }
      if (!ok) continue
      // Prefer spreading nicely around the middle shell so daughters read clearly from all angles.
      const score = Math.min(minGap, outerR * 0.35) + dist(p, c) * 0.25
      if (score > bestScore) { bestScore = score; best = { c: p, r } }
    }
    if (!best && r > rMin * 0.72) {
      // Retry smaller once if crowded.
      r *= 0.75
      for (let tries = 0; tries < 24; tries++) {
        const p = mad(c, rng.dir(), rng.range(0.2, 0.85) * Math.max(0.01, outerR * (1 - minWall) - r))
        if (avoid && dist(p, avoid.c) < avoid.r + r) continue
        if (out.every(o => dist(p, o.c) > o.r + r + outerR * 0.035)) { best = { c: p, r }; break }
      }
    }
    if (best) out.push(best)
  }
  return out.slice(existing.length)
}

/** Slender gelatinous cytoplasmic tether linking point A to point B with flared attachment pads. */
function tether(ctx, m, A, B, r, pivot, ph, glowAmt = 0.35) {
  const { pal, lit } = ctx
  const d = sub(B, A), L = len(d)
  if (L < 1e-5) return
  const dir = mul(d, 1 / L), side = perp(dir), bow = L * 0.08
  const pts = Array.from({ length: 6 }, (_, i) => {
    const t = i / 5
    return mad(lerp(A, B, t), side, Math.sin(t * Math.PI) * bow)
  })
  m.at().root(pivot, UP, false).bind(0, 0.2)
  tube(m, pts, {
    keepRoot: true, sides: 4, cap: 'none',
    radius: t => r * (0.75 + 0.9 * (Math.exp(-t * 10) + Math.exp(-(1 - t) * 10))),
    paint: t => m.flex(0, 0, ph).skin(0.82, 0.9, 0.25).ink(pal.threadAt(0.25 + 0.5 * Math.sin(t * Math.PI))).glow(pal.glow, glowAmt * (0.5 + 0.5 * Math.sin(t * Math.PI)) * lit),
  })
}

/** Point on a glassOrb shell (shared with breach-rim tether anchors so stretched threads meet the peeled rim exactly). */
function orbPoint(f, R, aspect, seed, breach, u, v) {
  const openLim = breach ? breach.cut : 1
  const flaps = breach ? breach.flaps : 0
  const a = u * TAU, b = v * openLim * Math.PI
  let r = R * Math.sin(b), y = -R * Math.cos(b) * aspect
  const w = 1 + 0.015 * Math.sin(a * 6 + seed) * Math.sin(b * 5)
  r *= w; y *= w
  if (breach && v > 0.72) {
    const s = smooth(0.72, 1, v)
    const petal = 0.55 + 0.45 * Math.cos(a * flaps + seed)
    r += s * s * R * (0.28 + 0.22 * petal)
    y -= s * s * R * (0.14 * petal)
  }
  return add(f.o, add(mul(f.x, Math.cos(a) * r), add(mul(f.y, y), mul(f.z, Math.sin(a) * r))))
}

/** Draw one hollow glass sphere (or ruptured cup with curling flaps if breach is set). */
function glassOrb(ctx, m, c, R, pivot, { nu = 36, nv = 22, soft = 0.95, tone = 0.45, glow = 0.25, glowCol, seed = 0, aspect = 1, axis = UP, breach = null, bulge = null } = {}) {
  const { pal, lit } = ctx
  const f = frame(c, axis), gCol = glowCol ?? pal.glow

  const pt = (u, v) => {
    const p = orbPoint(f, R, aspect, seed, breach, u, v)
    if (bulge) {
      for (const d of bulge) {
        const dd = dist(p, d.c)
        if (dd < d.r * 1.35) {
          const push = smooth(d.r * 1.35, d.r * 0.9, dd) * R * 0.06
          const out = norm(sub(p, c))
          p[0] += out[0] * push; p[1] += out[1] * push; p[2] += out[2] * push
        }
      }
    }
    return p
  }

  m.at().root(pivot, UP, false).bind(0, 0.2)
  surface(m, nu, nv, pt, {
    loop: true, glass: true,
    paint: (u, v, p) => {
      const a = u * TAU
      const rim = breach ? smooth(0.84, 1, v) : 0
      const net = Math.abs(Math.sin(a * 8 + v * 12 + seed) * Math.sin(a * 8 - v * 12 + seed)) ** 10
      const c0 = pal.discAt(clamp(tone + v * 0.28 + net * 0.14))
      m.flex(0, 0, (u + seed) % 1).skin(clamp(soft - net * 0.18 - rim * 0.25, 0.45, 0.98), 1, 0.36).ink(ctx.mark(c0, p, v), 1).glow(gCol, clamp(glow * (0.3 + 0.7 * net) + rim * 0.75) * lit)
    },
  })
}

/** Somatic cell beads + geodesic cytoplasmic bridge network hugging a sphere surface. */
function cellNet(ctx, m, c, R, nCells, pivot, { seed = 0, aspect = 1, axis = UP, breach = null, cilia = 0, glowAmt = 0.45, tone = 0.5, bulge = null, beadScale = 0.032, outer = false } = {}) {
  const { pal, lit, rng } = ctx, f = frame(c, axis)
  const dirs = fibSphere(nCells, seed), pts = [], keptDirs = []
  const cutCos = breach ? -Math.cos(breach.cut * Math.PI) : 2

  for (const d of dirs) {
    // Skip cells inside the torn-open breach aperture.
    if (breach && d[1] > cutCos - 0.12) continue
    let p = add(f.o, add(mul(f.x, d[0] * R), add(mul(f.y, d[1] * R * aspect), mul(f.z, d[2] * R))))
    if (bulge) {
      for (const b of bulge) {
        const dd = dist(p, b.c)
        if (dd < b.r * 1.35) p = mad(p, norm(sub(p, c)), smooth(b.r * 1.35, b.r * 0.9, dd) * R * 0.06)
      }
    }
    const out = norm(sub(p, c))
    pts.push(p); keptDirs.push(out)
  }

  // Draw somatic cell beads (flattened glossy emerald/tinted lenses embedded in the glass wall).
  const beadR = R * beadScale
  const lens = [[0, -0.35], [0.75, -0.25], [1, 0], [0.85, 0.4], [0.4, 0.65], [0, 0.75]]
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], out = keptDirs[i], ph = ((Math.atan2(out[2], out[0]) / TAU + 1) % 1)
    const bright = (i % 5 === 0)
    m.at().root(pivot, UP, false).bind(0, 0.2); m.held = true
    turned(m, p, out, beadR * (bright ? 1.25 : 0.92), lens, {
      sides: ctx.sides(6),
      paint: v => {
        const base = outer ? mixc(pal.stemAt(0.45), pal.discAt(clamp(tone + v * 0.3)), 0.55) : pal.discAt(clamp(tone + v * 0.35))
        m.flex(0, 0, ph).skin(0.65, 0.92, 0.3).ink(bright ? pal.tip : base).glow(bright ? pal.glow2 : pal.glow, (bright ? 0.85 : glowAmt) * lit)
      },
    })
    // Twin beating flagella/cilia sweeping tangentially from each outer somatic cell!
    if (cilia > 0) {
      const cr = cross(UP, out), tan = len(cr) > 0.05 ? norm(cr) : perp(out), upTan = norm(cross(out, tan))
      const polarBoost = aspect > 1.05 ? mix(1.45, 0.55, smooth(-0.6, 0.7, dot(out, axis))) : 1
      const cLen = cilia * polarBoost * rng.range(0.8, 1.22)
      const pairs = ctx.detail > 0.45 ? 2 : 1
      for (let s = 0; s < pairs; s++) {
        const sgn = s === 0 ? 1 : -1
        const cDir = norm(add(mul(out, 0.68), add(mul(tan, 0.55), mul(upTan, sgn * 0.34))))
        const cPts = Array.from({ length: 5 }, (_, j) => {
          const t = j / 4, curl = t * t * cLen * 0.32
          return add(mad(p, cDir, t * cLen), add(mul(tan, curl), mul(upTan, sgn * t * cLen * 0.14)))
        })
        tube(m, cPts, {
          keepRoot: true, sides: 3, cap: 'point',
          radius: t => beadR * 0.24 * (1.1 - 0.85 * t),
          // Root at along=0 matches mother wall (zero slip); tip trails and waves smoothly!
          paint: t => m.flex(cLen * 0.55, t, ph).skin(0.85, 0.8, 0.2).ink(pal.threadAt(0.3 + t * 0.65)).glow(pal.glow, t * 0.45 * lit),
        })
      }
    }
    m.held = false
  }

  // Geodesic hexagonal cytoplasmic bridges linking neighboring somatic cells across the glass skin.
  const maxChord = R * Math.sqrt(4 * Math.PI / Math.max(6, nCells)) * 1.28 * Math.max(1, aspect)
  const wBridge = Math.max(beadR * 0.19, R * 0.0042)
  const drawn = new Set()
  m.at().root(pivot, UP, false).bind(0, 0.2); m.held = true
  for (let i = 0; i < pts.length; i++) {
    let links = 0
    for (let j = i + 1; j < pts.length; j++) {
      const d = dist(pts[i], pts[j])
      if (d > maxChord || d < 1e-5) continue
      const key = i * 2048 + j
      if (drawn.has(key)) continue
      drawn.add(key); links++
      const mid = lerp(pts[i], pts[j], 0.5), midR = (dist(pts[i], c) + dist(pts[j], c)) * 0.5
      const bowed = mad(c, norm(sub(mid, c)), midR * 0.996)
      const ph = ((i * 0.07 + j * 0.03) % 1)
      tube(m, [pts[i], bowed, pts[j]], {
        keepRoot: true, sides: 3, cap: 'none',
        radius: t => wBridge * (1.2 - 0.35 * Math.sin(t * Math.PI)),
        paint: t => m.flex(0, 0, ph).skin(0.75, 0.85, 0.15).ink(pal.threadAt(0.2 + 0.6 * Math.sin(t * Math.PI))).glow(pal.glow, glowAmt * 0.55 * lit),
      })
      if (links >= 6) break
    }
  }
  m.held = false; m.at()
  return pts
}

/** Build one complete mother sphere with nested daughters and granddaughters (drawn inside-out for glass!). */
function buildColony(ctx, m, c, R, pivot, { nDaughters, aspect = 1, axis = UP, breach = null, escaping = null, seed = 0, avoid = null, bulgeDir = null } = {}) {
  const { rng, pal, lit } = ctx
  const f = frame(c, axis)
  const bDir = bulgeDir ?? (aspect > 1.05 ? mul(axis, -1) : null)
  const daughters = packInside(rng, c, R * 0.92, nDaughters, R * 0.18, R * 0.33, { bulgeDir: bDir, minWall: 0.1, avoid })
  if (escaping) daughters.push(escaping)

  // Pack granddaughters inside EVERY daughter first!
  const allGrands = daughters.map((d, di) => {
    const ng = clamp(Math.round(mix(2, 5, (d.r / (R * 0.33)))), 2, 5)
    return packInside(rng, d.c, d.r * 0.88, ng, d.r * 0.21, d.r * 0.33, { minWall: 0.12 })
  })

  // Pre-compute mother cell positions (for anchoring daughter tethers cleanly to mother cells).
  const nMotherCells = ctx.count(Math.round(mix(56, 94, clamp(R / (ctx.height * 0.5), 0.5, 1)))) + 16

  // === PASS 1: GRANDDAUGHTERS (inner glowing core + fine tethers + inner glass shell FIRST in m.clear) ===
  daughters.forEach((d, di) => {
    const grands = allGrands[di]
    grands.forEach((gd, gi) => {
      const ph = ((di * 0.23 + gi * 0.17) % 1)
      // Glowing miniature embryonic cluster inside each granddaughter!
      m.at().root(pivot, UP, false).bind(0, 0.2); m.held = true
      const coreR = gd.r * 0.42
      turned(m, mad(gd.c, UP, -coreR), UP, coreR, PROFILES.ball, {
        sides: ctx.sides(8),
        paint: v => m.flex(0, 0, ph).skin(0.82, 0.98, 0.45).ink(pal.tip).glow(pal.glow2, (0.75 + 0.25 * v) * lit),
      })
      // Tiny satellite gonidia beads hugging the granddaughter's surface.
      const nSub = ctx.detail > 0.35 ? 6 : 3
      for (const sd of fibSphere(nSub, seed + di * 11 + gi * 5)) {
        const sp = mad(gd.c, sd, gd.r * 0.95)
        turned(m, sp, sd, gd.r * 0.14, PROFILES.ball, {
          sides: 5,
          paint: () => m.flex(0, 0, ph).skin(0.75, 0.95, 0.3).ink(pal.rim).glow(pal.glow2, 0.72 * lit),
        })
      }
      m.held = false
      // Umbilical cytoplasmic tether running straight from the glowing core through the granddaughter wall to the daughter wall!
      const toWall = dist(gd.c, d.c) > 1e-4 ? norm(sub(gd.c, d.c)) : fibSphere(6, seed + di + gi)[0]
      const wallA = mad(d.c, toWall, d.r * 0.96)
      tether(ctx, m, gd.c, wallA, Math.max(gd.r * 0.045, R * 0.0028), pivot, ph, 0.55)
      // Second bracing tether to opposite side of daughter so granddaughter hangs cleanly.
      if (dist(gd.c, d.c) > gd.r * 0.3) {
        const w2 = mad(d.c, mul(toWall, -1), d.r * 0.95)
        if (gi === 0) tether(ctx, m, gd.c, w2, Math.max(gd.r * 0.036, R * 0.0024), pivot, ph + 0.2, 0.35)
      }
      // Granddaughter hollow glass shell (written FIRST into m.clear!).
      glassOrb(ctx, m, gd.c, gd.r, pivot, {
        nu: ctx.k(16, 8), nv: ctx.k(10, 6), soft: 0.88, tone: 0.72, glow: 0.45, glowCol: pal.glow2, seed: seed + di * 7 + gi,
      })
    })
  })

  // === PASS 2: DAUGHTERS (somatic cell webs + tethers to mother wall + daughter glass shells SECOND in m.clear) ===
  daughters.forEach((d, di) => {
    const ph = (di / Math.max(1, daughters.length)) % 1
    const nDCells = ctx.count(Math.round(mix(14, 24, d.r / (R * 0.33)))) + 8
    cellNet(ctx, m, d.c, d.r, nDCells, pivot, {
      seed: seed + di * 13.7, glowAmt: 0.55, tone: 0.58, beadScale: 0.055,
    })
    // Anchor every daughter with 3 graceful cytoplasmic mucilage tethers to the mother's wall!
    const isEscaping = escaping && d === escaping
    for (let k = 0; k < 3; k++) {
      let motherWall
      if (isEscaping && breach) {
        // Emerging daughter trails taut stretched mucilage threads straight to the exact peeled glass rim!
        const uRim = (k / 3 + seed * 0.13) % 1
        motherWall = orbPoint(f, R, aspect, seed, breach, uRim, 0.86)
      } else {
        const baseD = dist(d.c, c) > R * 0.08 ? norm(sub(d.c, c)) : fibSphere(3, seed + di)[k]
        const side = perp(baseD), side2 = cross(baseD, side), a = k / 3 * TAU + di
        let anchorDir = norm(add(mul(baseD, 0.8), add(mul(side, Math.cos(a) * 0.72), mul(side2, Math.sin(a) * 0.72))))
        if (breach && dot(anchorDir, axis) > -Math.cos(breach.cut * Math.PI) - 0.15) {
          anchorDir = norm(add(anchorDir, mul(axis, -1.2)))
        }
        motherWall = add(f.o, add(mul(f.x, dot(anchorDir, f.x) * R * 0.98), add(mul(f.y, dot(anchorDir, f.y) * R * aspect * 0.98), mul(f.z, dot(anchorDir, f.z) * R * 0.98))))
      }
      const toMother = norm(sub(motherWall, d.c))
      const daughterWall = mad(d.c, toMother, d.r * 0.95)
      tether(ctx, m, daughterWall, motherWall, Math.max(R * 0.0048, d.r * 0.02), pivot, ph + k * 0.11, isEscaping ? 0.6 : 0.35)
    }
    // Daughter hollow glass sphere (written SECOND into m.clear!).
    glassOrb(ctx, m, d.c, d.r, pivot, {
      nu: ctx.k(24, 12), nv: ctx.k(14, 8), soft: 0.93, tone: 0.58, glow: 0.3, glowCol: pal.glow, seed: seed + di * 5.1,
    })
  })

  // === PASS 3: MOTHER SPHERE (somatic cell net + cilia corona + outer hollow glass sphere LAST in m.clear) ===
  const bulge = aspect > 1.05 ? daughters.filter(d => d !== escaping) : null
  cellNet(ctx, m, c, R, nMotherCells, pivot, {
    seed, aspect, axis, breach, cilia: R * mix(0.11, 0.18, ctx.g.cilia ?? 0.5), glowAmt: 0.38, tone: 0.28, bulge, beadScale: 0.026, outer: true,
  })
  glassOrb(ctx, m, c, R, pivot, {
    nu: ctx.k(42, 18), nv: ctx.k(24, 12), soft: 0.97, tone: 0.3, glow: 0.18, glowCol: pal.glow, seed, aspect, axis, breach, bulge,
  })
}

export function volvox(ctx, m) {
  const { rng, g, height: H } = ctx
  const plan = ctx.once('plan', r => r.weighted({ whole: 3.2, splitting: 2.8, twin: 2.2, polar: 2.4 }))
  const nDaughters = clamp(Math.round(g.daughters ?? 5), 3, 7)
  const seed = rng.range(0, 90), a0 = rng.range(0, TAU)

  if (plan === 'twin') {
    // Two cleaving sister mother spheres joined by a webbed cytoplasmic waist, each carrying daughters & granddaughters!
    const R1 = H * 0.33, R2 = R1 * rng.range(0.76, 0.9), sep = (R1 + R2) * 0.94
    const dir = norm([Math.cos(a0), rng.range(-0.18, 0.22), Math.sin(a0)])
    const midY = Math.max(R1, R2) * 1.18 + Math.abs(dir[1]) * sep * 0.5
    const C = [0, midY, 0]
    const c1 = mad(C, dir, -sep * 0.48), c2 = mad(C, dir, sep * 0.52)
    ctx.body = { c: C, r: R1 * 1.15 }
    // Cytoplasmic bridge collar fusing the pinched cleavage waist between the two mother orbs.
    const fW = frame(lerp(c1, c2, 0.5), dir), waistR = Math.min(R1, R2) * 0.36
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + seed
      const off = add(mul(fW.x, Math.cos(a) * waistR), mul(fW.z, Math.sin(a) * waistR))
      tether(ctx, m, add(c1, add(mul(dir, R1 * 0.78), off)), add(c2, add(mul(dir, -R2 * 0.78), off)), R1 * 0.015, C, i / 8, 0.48)
    }
    buildColony(ctx.fork('m1'), m, c1, R1, C, { nDaughters: Math.max(3, Math.ceil(nDaughters * 0.6)), seed, avoid: { c: c2, r: R2 * 1.02 }, bulgeDir: mul(dir, -1) })
    buildColony(ctx.fork('m2'), m, c2, R2, C, { nDaughters: Math.max(2, Math.floor(nDaughters * 0.55)), seed: seed + 31, avoid: { c: c1, r: R1 * 1.02 }, bulgeDir: dir })
  } else if (plan === 'splitting') {
    // Rupturing mother sphere peeled open into translucent petals as a mature daughter rolls free on stretched tethers!
    const R = H * 0.42, C = [0, R * 1.16, 0]
    ctx.body = { c: C, r: R }
    // Aim the breach diagonally upward and toward the side/front so the curled flaps and escaping daughter read clearly!
    const axis = norm([Math.cos(a0) * 0.75, rng.range(0.35, 0.65), Math.sin(a0) * 0.75])
    const escR = R * rng.range(0.28, 0.36)
    const escC = mad(C, axis, R * 0.92 + escR * 0.35)
    buildColony(ctx.fork('m0'), m, C, R, C, {
      nDaughters: Math.max(3, nDaughters - 1),
      axis,
      breach: { cut: rng.range(0.68, 0.78), flaps: rng.int(5, 7) },
      escaping: { c: escC, r: escR },
      seed,
    })
  } else if (plan === 'polar') {
    // Polarized ovoid colony: anterior ciliary swimming pole + posterior reproductive hemisphere bulging over giant daughters!
    const R = H * 0.41, aspect = rng.range(1.12, 1.24), C = [0, R * aspect * 1.15, 0]
    ctx.body = { c: C, r: R * aspect }
    const axis = norm([Math.cos(a0) * 0.45, 0.85, Math.sin(a0) * 0.45])
    buildColony(ctx.fork('m0'), m, C, R, C, { nDaughters, aspect, axis, seed })
  } else {
    // Classic intact rolling glass sphere teeming with nested daughters and granddaughters!
    const R = H * 0.44, C = [0, R * 1.16, 0]
    ctx.body = { c: C, r: R }
    buildColony(ctx.fork('m0'), m, C, R, C, { nDaughters, seed })
  }
  m.at()
}
