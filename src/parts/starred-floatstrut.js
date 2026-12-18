// Floatstruts: rigid bone-pale rods held apart in a cat's cradle of taut silk tendons, never touching each other.
// As the plant breathes and sways, the whole skeletal tensegrity tower expands and relaxes in unison.
import { add, clamp, cross, curve, dist, dot, frame, len, lerp, mad, mix, mul, norm, perp, rotate, smooth, sub, TAU, toWorld } from '../core/math.js'
import { frames, PROFILES, surface, tube, turned } from '../core/shapes.js'
import { even, foot, groundedRoots, mixc, pathAt, seal, segDist, shade, UP } from './starred.js'

/** Build one tensegrity twist-prism tier in local frame F (origin at tier bottom center, +y along tier axis). */
function prismTier(F, m, rBot, rTop, h, a0, dir, rStrut) {
  // Equilibrium twist angle for an m-strut tensegrity prism: PI/2 + PI/m.
  const twist = (Math.PI * 0.5 + Math.PI / m) * dir
  const B = [], T = [], struts = [], tendons = []
  for (let i = 0; i < m; i++) {
    const ab = a0 + i / m * TAU, at = ab + twist
    B.push(toWorld(F, [Math.cos(ab) * rBot, 0, Math.sin(ab) * rBot]))
    T.push(toWorld(F, [Math.cos(at) * rTop, h, Math.sin(at) * rTop]))
  }
  for (let i = 0; i < m; i++) {
    struts.push({ a: B[i], b: T[i], r: rStrut })
    // Bottom ring, top ring, and diagonal tension stay balancing each strut's outward torque.
    const next = (i + 1) % m, stay = (i + (dir > 0 ? 1 : m - 1)) % m
    tendons.push([B[i], B[next], 0.85], [T[i], T[next], 0.9], [T[i], B[stay], 1.0])
  }
  return { B, T, struts, tendons, m }
}

/** Build a 6-strut tensegrity icosahedron centered at F.o with exact golden-ratio proportions (no rods ever touch). */
function icosaCrown(F, R, rStrut) {
  const a = R, b = R * 0.618034
  const P = [
    // X-parallel pair (indices 0..3)
    [-a, b, 0], [a, b, 0], [-a, -b, 0], [a, -b, 0],
    // Y-parallel pair (indices 4..7)
    [0, -a, b], [0, a, b], [0, -a, -b], [0, a, -b],
    // Z-parallel pair (indices 8..11)
    [b, 0, -a], [b, 0, a], [-b, 0, -a], [-b, 0, a],
  ].map(p => toWorld(F, p))
  const struts = [
    { a: P[0], b: P[1], r: rStrut }, { a: P[2], b: P[3], r: rStrut },
    { a: P[4], b: P[5], r: rStrut }, { a: P[6], b: P[7], r: rStrut },
    { a: P[8], b: P[9], r: rStrut }, { a: P[10], b: P[11], r: rStrut },
  ]
  // All 24 icosahedral tension tendons linking endpoints of different struts have identical length ~ 1.236 * R.
  const tendons = []
  const edgeLen = dist(P[0], P[5])
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
    if ((i >> 1) === (j >> 1)) continue // never along a strut
    const d = dist(P[i], P[j])
    if (d < edgeLen * 1.08) tendons.push([P[i], P[j], 0.95])
  }
  return { P, struts, tendons }
}

/** Verify no two struts come within (rA + rB) * margin; returns true if every pair is cleanly separated. */
function strutsClear(struts, margin = 2.1) {
  for (let i = 0; i < struts.length; i++) for (let j = i + 1; j < struts.length; j++) {
    if (segDist(struts[i].a, struts[i].b, struts[j].a, struts[j].b) < (struts[i].r + struts[j].r) * margin) return false
  }
  return true
}

/** Draw one rigid bone-pale fluted strut with flared tendon-socket collars and glowing tension pearls at both ends. */
function drawStrut(ctx, m, a, b, r, ribs, motion, idx) {
  const { pal, lit } = ctx
  const d = sub(b, a), L = len(d); if (L < 1e-5) return
  const dir = mul(d, 1 / L), N = ctx.k(12, 6)
  // Pale ivory-bone timber ramp, subtly darkened at center and brightened at flared bone knuckles.
  const boneMid = mixc(pal.stemAt(0.75), pal.thread, 0.56)
  const boneEnd = mixc(pal.rim, pal.thread, 0.72)
  const collarCol = mixc(pal.base, pal.stemAt(0.22), 0.5)

  const pts = Array.from({ length: N + 1 }, (_, i) => lerp(a, b, i / N))
  const t0 = m.solid.length
  m.at()
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(12), cap: 'round',
    radius: t => {
      // Narrow waist, flared bone-like epiphyses near each socket, slight waist node.
      const ends = Math.exp(-t * 10) + Math.exp(-(1 - t) * 10)
      const waist = 0.8 + 0.14 * Math.sin(t * Math.PI) ** 2
      return r * (waist + 0.42 * ends)
    },
    section: (ang, t) => 1 - 0.085 * Math.abs(Math.cos(ang * ribs * 0.5)) ** 2 * Math.sin(t * Math.PI),
    paint: (t, ang, p) => {
      const ends = smooth(0.84, 1, Math.abs(t - 0.5) * 2)
      const flute = Math.abs(Math.cos(ang * ribs * 0.5)) ** 4 * Math.sin(t * Math.PI)
      let col = mixc(boneMid, boneEnd, ends * 0.72 + (1 - flute) * 0.15)
      // Dark ferrule band right around the tendon-lashing groove near each tip.
      const uBand = ((Math.abs(t - 0.5) * 2) - 0.9) / 0.055
      const band = Math.exp(-uBand * uBand)
      col = mixc(col, collarCol, band * 0.78)
      motion(p, t, idx * 0.13)
      m.skin(0.18, 0.48, 0.06).ink(ctx.mark(col, p, t), 0.75 + 0.25 * (1 - flute * 0.6) * ctx.ground(p)).glow(pal.glow, band * 0.28 * lit)
    },
  })
  seal(m, t0)

  // Dressed end-caps: dark flared socket ferrule + glowing tension-node pearl at each rod end.
  for (const [end, outDir] of [[a, mul(dir, -1)], [b, dir]]) {
    if (end[1] < r * 0.6) continue // grounded foot gets root-claws instead of an aerial pearl
    const pr = r * 0.72
    m.at(); motion(end, 1, idx * 0.13); m.held = true
    turned(m, mad(end, outDir, r * 0.35), outDir, pr, [[0, -0.35], [1.1, -0.15], [1.15, 0.2], [0.7, 0.65], [0, 0.95]], {
      sides: ctx.sides(8),
      paint: v => {
        motion(mad(end, outDir, r * (0.35 + v * 0.7)), 1, idx * 0.13)
        m.skin(0.65, 0.9, 0.3).ink(v < 0.4 ? collarCol : pal.tip).glow(pal.glow2, smooth(0.35, 1, v) * 0.85 * lit)
      },
    })
    m.held = false
  }
}

/** Draw one taut silk tension tendon from A to B with flared lashed collars where it grips each strut socket. */
function drawTendon(ctx, m, a, b, r, motion, idx, glowBoost = 1) {
  const { pal, lit } = ctx
  const d = sub(b, a), L = len(d); if (L < 1e-5) return
  const N = ctx.k(8, 4), pts = Array.from({ length: N + 1 }, (_, i) => lerp(a, b, i / N))
  m.at()
  tube(m, pts, {
    keepRoot: true, sides: ctx.sides(5), cap: 'none',
    radius: t => r * (0.85 + 1.15 * (Math.exp(-t * 16) + Math.exp(-(1 - t) * 16))),
    paint: (t, ang, p) => {
      const ends = Math.exp(-t * 10) + Math.exp(-(1 - t) * 10)
      motion(p, t, (idx * 0.09) % 1)
      m.skin(0.75, 0.82, 0.22).ink(pal.threadAt(0.2 + 0.6 * Math.sin(t * Math.PI))).glow(ends > 0.35 ? pal.glow2 : pal.glow, clamp((0.28 + ends * 0.55) * glowBoost) * lit)
    },
  })
}

/** Small botanical air-leaf tuft sprouting outward from an upper strut socket (clear of the frame). */
function strutLeaves(ctx, m, o, outDir, size, motion, ph) {
  const { rng, pal, lit } = ctx
  const n = rng.int(3, 5), f = frame(o, outDir)
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rng.range(-0.2, 0.2)
    const dir = norm(add(mul(f.y, 0.65), add(mul(f.x, Math.cos(a) * 0.8), mul(f.z, Math.sin(a) * 0.8))))
    const cr = cross(dir, UP), side = len(cr) > 0.08 ? norm(cr) : perp(dir), up = cross(side, dir)
    const L = size * rng.range(0.72, 1.18), W = L * rng.range(0.18, 0.28)
    m.at()
    surface(m, ctx.k(4, 2), ctx.k(8, 4), (u, v) => {
      const s = (u - 0.5) * 2
      const bw = W * Math.sin(Math.PI * Math.min(1, 0.08 + v * 0.92)) ** 0.7
      const arch = Math.sin(v * Math.PI * 0.8) * L * 0.14 - v * v * L * 0.12
      return add(o, add(mul(dir, v * L), add(mul(side, s * bw * 0.5), mul(up, arch + Math.abs(s) * bw * 0.18))))
    }, {
      thin: true,
      paint: (u, v, p) => {
        const s = Math.abs(u - 0.5) * 2, mid = 1 - smooth(0, 0.16, s), edge = smooth(0.82, 1, s)
        // Base (v=0) uses exact socket motion (zero slip); leaf tip flutters softly!
        motion(o, v, ph + i * 0.08, L * 0.14)
        m.skin(0.78, 0.55, 0.1).ink(ctx.mark(pal.leafAt(clamp(0.22 + v * 0.65)), p, v), 0.65 + 0.35 * v).glow(pal.glow, clamp(mid * 0.45 + edge * 0.35) * lit)
      },
    })
  }
}

/** Dark clawed anchor foot & bollard cap gripping the ground beneath a base tendon node or bottom strut. */
function groundClaw(ctx, m, p, out, r, motion) {
  const { pal, lit } = ctx
  const o = norm([out[0], 0, out[2]]), side = [-o[2], 0, o[0]]
  // Sculpted socket bollard right at the ground anchor so struts and guy-tendons seat into real tissue.
  m.at(); motion([p[0], 0, p[2]], 0, 0); m.held = true
  turned(m, [p[0], 0, p[2]], UP, r * 1.15, [[0, 0], [1.2, 0], [1.08, 0.45], [0.82, 0.95], [0.42, 1.35], [0, 1.48]], {
    sides: ctx.sides(8),
    paint: v => {
      motion([p[0], v * r * 1.4, p[2]], 0, 0)
      m.skin(0.22, 0.42).ink(pal.stemAt(0.08 + v * 0.22), 0.65 + 0.35 * v).glow(pal.glow, smooth(0.7, 1, v) * 0.32 * lit)
    },
  })
  m.held = false
  for (let k = -1; k <= 1; k++) {
    const d = norm(add(o, mul(side, k * 0.65))), l = r * 4.2
    const pts = curve([[p[0], r * 1.0, p[2]], [p[0] + d[0] * l * 0.5, r * 0.85, p[2] + d[2] * l * 0.5], [p[0] + d[0] * l, 0, p[2] + d[2] * l]], 6)
    const t0 = m.solid.length
    m.at()
    tube(m, pts, {
      keepRoot: true, sides: 6, cap: 'point',
      radius: t => r * (0.95 - 0.72 * t),
      paint: (t, a, q) => {
        motion(q, 0, 0)
        m.skin(0.18, 0.38).ink(ctx.mark(pal.stemAt(0.06 + t * 0.18), q, 0.05), ctx.ground(q)).glow(pal.glow, smooth(0.7, 1, t) * 0.25 * lit)
      },
    })
    seal(m, t0)
  }
}

export function floatstrut(ctx, m) {
  const { rng, g, pal, height: H, lit } = ctx
  const plan = ctx.once('plan', r => r.weighted({ tower: 3.4, pavilion: 2.8, arch: 2.6, twin: 2.2 }))
  const ribs = ctx.once('ribs', r => r.int(6, 10))
  const a0 = rng.range(0, TAU)
  const rBase = H * clamp(g.girth ?? 0.016, 0.01, 0.026)
  const rTendon = Math.max(H * 0.0036, rBase * 0.24)

  const allStruts = [], allTendons = [], leafSockets = [], groundAnchors = []

  // Shared zero-slip motion law for the entire tensegrity frame:
  // Pinned on the floor at y=0 (zero ground slip), smoothly expanding/relaxing radially and vertically
  // as breath/throb waves climb flex = y/H, and swaying gently as one unified cat's-cradle!
  const motion = (p, along = 0, ph = 0.2, ownAmp = 0) => {
    const h = clamp(p[1] / H), s = smooth(0, H * 0.13, p[1])
    m.root([p[0] * (1 - s), 0, p[2] * (1 - s)], UP, false)
    m.bind(h * 0.42, 0.2)
    m.flex(ownAmp, along, ph)
  }

  /** Helper: stack `nTiers` counter-twisting tensegrity prisms along an arbitrary spine of centers/frames. */
  const buildTower = (basePos, hTot, R0, nTiers, sidesM, lean = 0, leanDir = [1, 0, 0], yaw0 = a0) => {
    const tiers = [], localStruts = []
    let y = 0, r = R0, curA = yaw0
    const stepH = hTot / (0.82 * nTiers + 0.18)
    for (let k = 0; k < nTiers; k++) {
      const f = k / Math.max(1, nTiers - 1)
      const h = stepH * mix(1.08, 0.86, f)
      const overlap = k === 0 ? 0 : stepH * 0.22
      let y0 = k === 0 ? 0 : y - overlap
      const rBot = k === 0 ? r : r * 0.72
      const rTop = r * mix(0.84, 0.68, f)
      const dir = k % 2 ? -1 : 1
      const rS = rBase * mix(1.08, 0.62, f)
      const off = mul(leanDir, lean * (y0 / hTot) ** 1.4 * hTot)
      const tilt = lean * (y0 / hTot) * 0.75
      const up = norm(add(UP, mul(leanDir, tilt)))
      // Try placing this tier; if too close to previous tier's struts, lift slightly until 100% clear!
      let tier = null
      for (let attempt = 0; attempt < 8; attempt++) {
        const F = frame(add(basePos, [off[0], y0 + attempt * h * 0.07, off[2]]), up, [Math.cos(curA), 0, Math.sin(curA)])
        const cand = prismTier(F, sidesM, rBot, rTop, h, curA, dir, rS)
        if (strutsClear([...localStruts, ...cand.struts], 2.25)) {
          tier = cand; y = y0 + attempt * h * 0.07 + h; break
        }
      }
      if (!tier) break
      tiers.push(tier)
      localStruts.push(...tier.struts)
      allStruts.push(...tier.struts)
      allTendons.push(...tier.tendons)
      if (k === 0) for (const bp of tier.B) groundAnchors.push(bp)
      if (k > 0) {
        // Cat's-cradle suspension web linking Tier k's floating bottom nodes to Tier k-1's top ring & struts!
        const prev = tiers[k - 1]
        for (let i = 0; i < sidesM; i++) {
          const iNext = (i + 1) % sidesM
          // Sling cables hanging DOWN from previous top ring to this tier's floating bottom ring.
          allTendons.push([prev.T[i], tier.B[i], 1.15], [prev.T[iNext], tier.B[i], 1.1])
          // Outer envelope tension cable up to nearest top node, and saddle tie-down to nearest previous base node.
          const nearTop = [...tier.T].sort((u, v) => dist(u, prev.T[i]) - dist(v, prev.T[i]))[0]
          const nearBot = [...prev.B].sort((u, v) => dist(u, tier.B[i]) - dist(v, tier.B[i]))[0]
          allTendons.push([prev.T[i], nearTop, 0.9], [tier.B[i], nearBot, 0.75])
        }
      }
      // Rotate next tier halfway between previous top nodes so rods interleave in open space.
      const prevTwist = (Math.PI * 0.5 + Math.PI / sidesM) * dir
      curA += prevTwist + Math.PI / sidesM
      r = rTop * 0.96
    }
    // Crown aerial leaf tufts on the top two tiers' outward sockets.
    const topTiers = tiers.slice(-2)
    for (const ti of topTiers) for (const tp of ti.T) {
      const c = [basePos[0], tp[1], basePos[2]]
      leafSockets.push({ p: tp, out: norm(add(sub(tp, c), [0, H * 0.06, 0])), sz: H * 0.075 })
    }
    return tiers
  }

  if (plan === 'pavilion') {
    // Broad 4-strut splayed tensegrity base suspending a floating 6-strut tensegrity icosahedron crown aloft!
    const Rbase = H * mix(0.28, 0.38, g.spread ?? 0.5)
    const F0 = frame([0, 0, 0], UP, [Math.cos(a0), 0, Math.sin(a0)])
    const base = prismTier(F0, 4, Rbase, Rbase * 0.86, H * 0.44, a0, 1, rBase * 1.1)
    allStruts.push(...base.struts); allTendons.push(...base.tendons)
    for (const bp of base.B) groundAnchors.push(bp)

    const Rico = H * rng.range(0.24, 0.31)
    let cy = H * 0.68, ico = null
    for (let attempt = 0; attempt < 8; attempt++) {
      const Fc = frame([0, cy + attempt * H * 0.04, 0], norm([Math.cos(a0) * 0.18, 1, Math.sin(a0) * 0.18]), [Math.cos(a0 + 0.4), 0, Math.sin(a0 + 0.4)])
      const cand = icosaCrown(Fc, Rico, rBase * 0.82)
      if (strutsClear([...allStruts, ...cand.struts], 2.2)) { ico = cand; cy += attempt * H * 0.04; break }
    }
    if (ico) {
      allStruts.push(...ico.struts); allTendons.push(...ico.tendons)
      // Suspend the lowest 4 vertices of the icosahedron from the 4 top sockets of the base prism + tie-downs!
      const lowVerts = [...ico.P].sort((u, v) => u[1] - v[1]).slice(0, 6)
      for (const lv of lowVerts) {
        const nearTop = [...base.T].sort((u, v) => dist(u, lv) - dist(v, lv)).slice(0, 2)
        for (const nt of nearTop) allTendons.push([nt, lv, 1.15])
      }
      // Tie down 4 mid-vertices to the grounded base corners for crisp radial guy-line silhouette.
      for (const bt of base.T) {
        const nearIco = [...ico.P].sort((u, v) => dist(u, bt) - dist(v, bt)).slice(0, 2)
        for (const np of nearIco) allTendons.push([bt, np, 0.9])
      }
      // Glowing floating seed-heart suspended at the exact hollow center of the icosahedron by 6 silk threads!
      const heartC = [0, cy, 0], hr = Rico * 0.18
      for (let i = 0; i < 6; i++) {
        const mid = lerp(ico.struts[i].a, ico.struts[i].b, 0.5)
        allTendons.push([heartC, mid, 1.25])
      }
      m.at(); motion(heartC, 0.5, 0.5); m.held = true
      turned(m, mad(heartC, UP, -hr), UP, hr, PROFILES.ball, {
        sides: ctx.sides(12),
        paint: v => { motion(heartC, 0.5, 0.5); m.skin(0.8, 0.98, 0.4).ink(pal.tip).glow(pal.glow2, (0.65 + 0.35 * v) * lit) },
      })
      m.held = false
      // Canopy air-leaves on the highest icosahedral tips.
      const hiVerts = [...ico.P].sort((u, v) => v[1] - u[1]).slice(0, 5)
      for (const hv of hiVerts) leafSockets.push({ p: hv, out: norm(sub(hv, heartC)), sz: H * 0.085 })
    }
  } else if (plan === 'arch') {
    // Cantilevered sweeping crane-spine of 4 tilted 3-strut tensegrity bays with long ground guy-tendons!
    const leanDir = [Math.cos(a0), 0, Math.sin(a0)]
    const tiers = buildTower([0, 0, 0], H * 0.94, H * mix(0.18, 0.26, g.spread ?? 0.5), clamp(Math.round(g.bays ?? 4), 3, 5), 3, rng.range(0.32, 0.48), leanDir, a0)
    // Add dramatic taut guy-tendons anchoring the overarching upper tiers back to a rear counterweight root-pad on y = 0!
    if (tiers.length >= 2) {
      const anchorP = mul(leanDir, -H * 0.36)
      groundAnchors.push(anchorP)
      for (let k = 1; k < tiers.length; k++) {
        const back = [...tiers[k].T].sort((u, v) => dot(u, leanDir) - dot(v, leanDir))[0]
        allTendons.push([anchorP, back, 1.2])
      }
      // Front tension cable tying the base ring to the counterweight anchor along the ground.
      for (const bp of tiers[0].B) allTendons.push([anchorP, bp, 0.75])
    }
  } else if (plan === 'twin') {
    // Twin coupled tensegrity towers bridged across the air by taut cables and a horizontal floating strut!
    const X = [Math.cos(a0), 0, Math.sin(a0)], Z = [-X[2], 0, X[0]]
    const sep = H * mix(0.26, 0.36, g.spread ?? 0.5)
    const t1 = buildTower(mul(X, -sep), H * 0.96, H * 0.16, clamp(Math.round(g.bays ?? 4), 3, 4), 3, 0.06, X, a0)
    const t2 = buildTower(mul(X, sep), H * rng.range(0.68, 0.82), H * 0.14, 3, 3, -0.06, X, a0 + 0.7)
    // Suspend 1 or 2 horizontal floating pale bridge-rods right in the open air between the twin towers!
    const levels = [0.42, 0.66]
    for (let li = 0; li < levels.length; li++) {
      const by = H * levels[li], bl = sep * rng.range(0.55, 0.78)
      const tilt = (li % 2 ? 1 : -1) * 0.18
      const ba = add(mul(X, -bl), add([0, by - bl * tilt, 0], mul(Z, (li % 2 ? 1 : -1) * H * 0.04)))
      const bb = add(mul(X, bl), add([0, by + bl * tilt, 0], mul(Z, (li % 2 ? -1 : 1) * H * 0.04)))
      const cand = { a: ba, b: bb, r: rBase * 0.78 }
      if (!strutsClear([...allStruts, cand], 2.2)) continue
      allStruts.push(cand)
      // Cross-rig both ends of the floating bridge rod to the nearest upper & lower nodes of each tower!
      const nodes1 = t1.flatMap(t => [...t.B, ...t.T]), nodes2 = t2.flatMap(t => [...t.B, ...t.T])
      const nearA = [...nodes1].sort((u, v) => dist(u, ba) - dist(v, ba)).slice(0, 3)
      const nearB = [...nodes2].sort((u, v) => dist(u, bb) - dist(v, bb)).slice(0, 3)
      for (const q of nearA) allTendons.push([ba, q, 1.15])
      for (const q of nearB) allTendons.push([bb, q, 1.15])
    }
  } else {
    // Classic tapering multi-tier tensegrity spire (3-, 4-, or 5-strut prisms, 3 to 5 stacked tiers).
    const sidesM = Number(rng.weighted({ 3: 3, 4: 2.5, 5: 1 }))
    const nTiers = clamp(Math.round(g.bays ?? 4), 3, 5)
    buildTower([0, 0, 0], H * 0.97, H * mix(0.19, 0.29, g.spread ?? 0.5), nTiers, sidesM, rng.range(0.02, 0.1), [Math.cos(a0), 0, Math.sin(a0)], a0)
  }

  // Grounded roots & dark tension-claws gripping the earth under every grounded base node.
  // Also run taut basal spreader cables from each central root hub out to its tower's grounded feet so nothing sits detached.
  const rootHubs = plan === 'twin'
    ? [mul([Math.cos(a0), 0, Math.sin(a0)], -H * mix(0.26, 0.36, g.spread ?? 0.5)), mul([Math.cos(a0), 0, Math.sin(a0)], H * mix(0.26, 0.36, g.spread ?? 0.5))]
    : [[0, 0, 0]]
  rootHubs.forEach((hub, hi) => groundedRoots(ctx.fork('r' + hi), m, foot(H * (plan === 'twin' ? 0.05 : 0.07), hub)))
  for (const gp of groundAnchors) {
    const hub = rootHubs.reduce((best, h) => dist(h, gp) < dist(best, gp) ? h : best, rootHubs[0])
    const out = len([gp[0] - hub[0], 0, gp[2] - hub[2]]) > 1e-4 ? norm([gp[0] - hub[0], 0, gp[2] - hub[2]]) : [1, 0, 0]
    groundClaw(ctx, m, gp, out, rBase * 0.92, motion)
    if (dist(hub, gp) > rBase * 2) allTendons.push([[hub[0], rBase * 0.55, hub[2]], [gp[0], rBase * 0.55, gp[2]], 0.72])
  }

  // Render every rigid bone-pale strut!
  allStruts.forEach((s, i) => drawStrut(ctx, m, s.a, s.b, s.r, ribs, motion, i))
  // Render the complete taut cat's-cradle of glowing silk tendons!
  allTendons.forEach(([a, b, gb], i) => drawTendon(ctx, m, a, b, rTendon, motion, i, gb))
  // Sparse living air-leaf tufts on the highest/outermost strut sockets.
  leafSockets.slice(0, ctx.count(10) + 3).forEach((s, i) => strutLeaves(ctx, m, s.p, s.out, s.sz, motion, (i * 0.17) % 1))
  m.at()
}
