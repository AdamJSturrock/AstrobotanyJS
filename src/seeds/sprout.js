// Germination. A seed's mesh is made ready once (its shell cut in two along a rough crack, with an inner wall, and a root and
// a light folded away inside); then poseSeed() moves those same vertices to any moment, cheaply enough for every frame.
//
//   stage 0 asleep   .05 light in the crack   .14 the root noses out   .34 the shoot lifts out of the light: that is the plant itself, see
//   young.js   1 the shell lies open at its foot   and from 1 to 2 what is left behind crumbles into the soil
import { add, clamp, cross, dot, len, lerp3, mad, mix, mul, noise, norm, rotate, smooth, sub, TAU } from './kit.js'

export const PART = { SHELL: 0, TRIM: 1, EMBRYO: 2, INNER: 3, ORGAN: 4 }
const FIELDS = [['position', 3], ['normal', 3], ['ink', 4], ['glow', 4], ['skin', 4], ['bind', 4], ['root', 4], ['ride', 4], ['rise', 4]]
/** Points of a smooth path through P at t 0..1. */
const along = (P, t) => { const n = P.length - 1, f = Math.min(clamp(t) * n, n - 1e-6), i = Math.floor(f), u = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)) }

/** What the seed itself puts out, as grids whose points depend on the stage: { nu, nv, loop, at(u, v, g), paint(u, v) -> [ink, glow, amount, soft] }.
 *  A light in its middle and what goes down first. The shoot is not among them: that is the plant (young.js). */
function organs({ S, pal, way, side, roots, rng }) {
  const out = [], up = [0, 1, 0]
  const tubeAt = (P, w, a) => (u, v, g) => { const q = P(v, g), y = norm(sub(P(Math.min(1, v + 0.02), g), P(Math.max(0, v - 0.02), g))), z = norm(cross(a, y)), x = cross(y, z), b = u * TAU, r = w(v, g); return add(q, add(mul(x, Math.cos(b) * r), mul(z, Math.sin(b) * r))) }
  // The light inside, first seen through the crack. It climbs into the shoot as that lifts, and is gone.
  out.push({ nu: 14, nv: 9, loop: true, at: (u, v, g) => { const a = u * TAU, e = Math.PI * v, r = S * 0.1 * smooth(0, 0.16, g) * smooth(0.56, 0.36, g) + 1e-5; return add([0, S * (0.3 + 0.1 * smooth(0.34, 0.5, g)), 0], [Math.cos(a) * Math.sin(e) * r, -Math.cos(e) * r * 1.2, Math.sin(a) * Math.sin(e) * r]) }, paint: () => [lerp3(pal.glow, [1, 1, 1], 0.5), pal.glow, 1, 0.8] })
  // A root that drinks and two finer ones; the white threads of a fungus, over the soil; the stubs a coral holds on with.
  const web = roots === 'web', hold = roots === 'hold', n = { tap: 3, web: 9, hold: 5, none: 0 }[roots]
  for (let i = 0; i < n; i++) {
    const d = web || hold ? i / n * TAU + rng.range(-0.25, 0.25) : [0, 2.2, -2.0][i] + rng.range(-0.2, 0.2), dir = rotate(way, up, d), across = cross(up, dir), k = web ? rng.range(1, 1.9) : i ? 0.7 : 1, w = web ? rng.range(0.3, 0.5) : hold ? 1.25 : [1, 0.6, 0.5][i], t0 = web ? 0.14 + rng.range(0, 0.16) : hold ? 0.2 + i * 0.02 : [0.14, 0.28, 0.34][i], go = web ? 0.6 : 0.36
    const sway = rng.range(-0.3, 0.3), P = (r, y, s = 0) => add(add(mul(dir, S * r * k), mul(across, S * s)), [0, S * y, 0])
    const path = web ? [P(0, 0.16), P(0.16, 0.12), P(0.36, 0.02, sway * 0.3), P(0.62, 0.012, -sway * 0.4), P(0.9, 0.014, sway * 0.7), P(1.2, 0.004, sway * 0.2), P(1.4, -0.02, -sway * 0.3)]
      : hold ? [P(0, 0.12), P(0.12, 0.13), P(0.24, 0.07), P(0.3, -0.03), P(0.32, -0.12)] : [P(0, 0.2), P(0.13, 0.22), P(0.27, 0.12), P(0.33, -0.06), P(0.3, -0.45, sway * 0.3), P(0.42, -0.95, -sway * 0.4)]
    out.push({ nu: 8, nv: web ? 22 : 24, loop: true, at: tubeAt((v, g) => { const p = along(path, v * smooth(t0, t0 + go, g)); if (!web && p[1] > 0) p[1] *= 1 - smooth(0.42, 0.85, g) * 1.08; return p }, (v, g) => S * 0.019 * w * smooth(t0, t0 + 0.08, g) * (1 - v) ** 0.5 * (1 + 0.1 * Math.sin(v * 40)) * (0.6 + 0.4 * g) * smooth(1, web ? 0.9 : 0.62, g) + 1e-6, side), paint: (u, v) => [lerp3(lerp3(pal.stem, [0.9, 0.86, 0.78], web ? 0.75 : 0.5), pal.tip, v * 0.6), pal.glow, 0.1 + 0.8 * smooth(0.8, 1, v), 0.75] })
  }
  return out
}

/** Gives a finished seed everything it needs to germinate. d: mesh data, info: what grow.js noted while it was built. */
export function wake(d, info, { pal, S, rng, style }) {
  const n0 = d.count, part = info.part, C = info.centre, turn = rng.range(-0.35, 0.35), N = [Math.cos(turn), 0, Math.sin(turn)], way = [-N[2], 0, N[0]], jag = rng.range(0, 40), P = d.position, I = d.index
  const solidEnd = d.solidCount, thinEnd = solidEnd + d.thinCount, group = t => t < solidEnd ? 0 : t < thinEnd ? 1 : 2, lists = [[], [], []], V = [] // V: { from, side, part }
  const home = new Map(), bit = i => { const j = i * 3; return Math.floor(P[j] / S * 4.3 + 40) * 6400 + Math.floor((P[j + 1] / S + 0.13 * Math.sin(P[j] / S * 9)) * 4.3 + 40) * 80 + Math.floor(P[j + 2] / S * 4.3 + 40) }, put = (i, sd, p, c = -1) => { const k = (c + 1) * n0 * 2 + i * 2 + (sd > 0 ? 1 : 0); if (!home.has(k)) { home.set(k, V.length); V.push({ from: i, side: sd, part: p, in: 0, bit: c }) } return home.get(k) } // bit: which crumb of the shell it will be
  // Loose pieces, and twins, which are in two already, go whole with the half they are on.
  const boss = Int32Array.from({ length: n0 }, (_, i) => i), find = i => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i }; for (let t = 0; t < I.length; t += 3) { const a = find(I[t]); boss[find(I[t + 1])] = a; boss[find(I[t + 2])] = a }
  const mean = new Float64Array(n0), many = new Uint32Array(n0); for (let i = 0; i < n0; i++) { const b = find(i); mean[b] += (P[i * 3] - C[0]) * N[0] + (P[i * 3 + 2] - C[2]) * N[2]; many[b]++ }
  const across = (x, y, z) => (x - C[0]) * N[0] + (z - C[2]) * N[2] + noise(y / S * 9 + jag, x / S * 2, z / S * 2) * S * 0.05 + noise(y / S * 31 + jag, 1, x / S * 6) * S * 0.02
  const inner = new Map(), wall = (i, sd, c) => { const k = (c + 1) * n0 * 2 + i * 2 + (sd > 0 ? 1 : 0); if (!inner.has(k)) { inner.set(k, V.length); V.push({ from: i, side: sd, part: PART.INNER, in: 1, bit: c }) } return inner.get(k) }
  for (let t = 0; t < I.length; t += 3) {
    const q = [I[t], I[t + 1], I[t + 2]], p = part[q[0]], L = lists[group(t)]
    if (p === PART.SHELL && !info.whole) { const m = [0, 1, 2].map(k => (P[q[0] * 3 + k] + P[q[1] * 3 + k] + P[q[2] * 3 + k]) / 3), sd = across(...m) > 0 ? 1 : -1, c = bit(q[0]); L.push(...q.map(i => put(i, sd, p, c))); if (group(t) !== 2) L.push(wall(q[0], sd, c), wall(q[2], sd, c), wall(q[1], sd, c)) }
    else L.push(...q.map(i => put(i, mean[find(i)] > 0 ? 1 : -1, p)))
  }
  const grids = organs({ S, pal, way, side: N, ...style, rng }), n1 = V.length; let total = n1; for (const g of grids) { g.from = total; g.cols = g.loop ? g.nu : g.nu + 1; total += g.cols * (g.nv + 1); for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const a = g.from + j * g.cols + i, b = g.from + j * g.cols + (i + 1) % g.cols, c = b + g.cols, e = a + g.cols; g.flip ? lists[0].push(a, b, c, a, c, e) : lists[0].push(a, c, b, a, e, c) } }
  const out = { ...d, count: total, hyper: null, eye: 0 }; for (const [k, w] of FIELDS) { const A = d[k], B = out[k] = new A.constructor(total * w); for (let i = 0; i < n1; i++) for (let c = 0, f = V[i].from * w; c < w; c++) B[i * w + c] = A[f + c] }
  const root = pal.glow.map(x => Math.sqrt(x) * 255), pale = lerp3(pal.rim, [1, 0.96, 0.9], 0.45).map(x => Math.sqrt(x) * 255), sq = c => c.map(x => Math.sqrt(clamp(x)) * 255)
  for (let i = 0; i < n1; i++) if (V[i].in) { for (let k = 0; k < 3; k++) { const p = P[V[i].from * 3 + k]; out.position[i * 3 + k] = p + (C[k] - p) * 0.075; out.normal[i * 3 + k] *= -1; out.ink[i * 4 + k] = pale[k]; out.glow[i * 4 + k] = root[k] } out.glow[i * 4 + 3] = 90; out.ink[i * 4 + 3] = 200; out.skin[i * 4] = 170; out.skin[i * 4 + 1] = 200 }
  for (const g of grids) for (let j = 0; j <= g.nv; j++) for (let i = 0; i < g.cols; i++) { const v = g.from + j * g.cols + i, [c, l, a, soft] = g.paint(i / g.nu, j / g.nv); out.ink.set([...sq(c), 255], v * 4); out.glow.set([...sq(l), clamp(a) * 255], v * 4); out.skin.set([soft * 255, 190, 25, j / g.nv * 255], v * 4); out.root.set(d.root.subarray(0, 4), v * 4); out.rise[v * 4 + 3] = d.rise[3] }
  out.index = Uint32Array.from([...lists[0], ...lists[1], ...lists[2]].length ? lists.flat() : []); [out.solidCount, out.thinCount, out.glassCount] = lists.map(l => l.length); out.triangles = out.index.length / 3
  const which = new Int16Array(total).fill(-1); info.moves.forEach((q, k) => { for (let i = 0; i < n1; i++) if (V[i].from >= q.from && V[i].from < q.to && !V[i].in) which[i] = k })
  const bits = new Map(), crumb = Int32Array.from(V, v => { if (v.bit < 0) return -1; const k = v.bit * 2 + (v.side > 0 ? 1 : 0); if (!bits.has(k)) bits.set(k, bits.size); return bits.get(k) })
  out.sprout = { crumb, crumbs: bits.size, base: out.position.slice(), baseN: out.normal.slice(), n1, side: Int8Array.from(V, v => v.side), part: Uint8Array.from(V, v => v.part), which, moves: info.moves, centre: C, low: info.low, sink: info.sink, S, N, way, grids, tall: style.tall, ready: true, roots: style.roots }
  return out
}

/** Turns, ticks and stirs of the seed's own works at a time. */
const moved = (p, q, t) => { const a = q.kind === 'tick' ? (() => { const x = t * q.rate, w = Math.floor(x), f = x - w; return (w + smooth(0, 0.22, f) + 0.12 * Math.sin(f * 30) * Math.exp(-f * 9)) * q.step })() : q.kind === 'turn' ? t * q.rate : 0.16 * Math.sin(t * q.rate) + 0.07 * Math.sin(t * q.rate * 2.7 + 1); return [rotate(sub(p, q.o), q.y, a), a] }

/**
 * Moves a seed made with a stage (growSeed(g, { stage: 0 })) to another stage and moment, in place: rewrites d.position and d.normal.
 * One made without a stage only takes the time: its wheels tick and what is inside it stirs.
 */
export function poseSeed(d, { stage = d.stage ?? 0, time = 0 } = {}) {
  const s = d.sprout, P = d.position, Q = d.normal, B = s.base, Z = s.baseN; if (s.ready) d.stage = stage
  if (!s.ready) { for (const q of s.moves) for (let i = q.from; i < q.to; i++) { const [p] = moved([B[i * 3], B[i * 3 + 1], B[i * 3 + 2]], q, time), [n] = moved([Z[i * 3] + q.o[0], Z[i * 3 + 1] + q.o[1], Z[i * 3 + 2] + q.o[2]], q, time); P.set(add(p, q.o), i * 3); Q.set(n, i * 3) } return d }
  const { S, N, centre: C } = s, g = Math.min(stage, 1), gone = clamp(stage - 1), crack = smooth(0.03, 0.16, g) * 0.16 + smooth(0.2, 0.72, g) * 1.0, shake = g > 0.01 && g < 0.2 ? Math.sin(time * 34) * 0.025 * smooth(0.01, 0.06, g) * smooth(0.2, 0.12, g) : 0
  const rest = smooth(0, 0.14, g) * (s.low + (C[1] - s.low) * s.sink) + smooth(0.45, 1, g) * S * 0.05, wither = smooth(0.25, 0.95, g), fade = smooth(0.12, 0.42, g), husk = (1 + 0.07 * smooth(0, 0.05, g) * smooth(0.3, 0.1, g)) * (1 - 0.18 * wither), rot = 1 - smooth(0.1, 1, gone), hinge = [C[0], s.low, C[2]]
  const axis = [1, -1].map(q => norm(cross([0, 1, 0], mul(N, q))))
  for (let i = 0; i < s.n1; i++) {
    const j = i * 3; let p = [B[j], B[j + 1], B[j + 2]], n = [Z[j], Z[j + 1], Z[j + 2]]; const w = s.which[i], sd = s.side[i], kind = s.part[i]
    if (w >= 0 && time) { const q = s.moves[w], [a] = moved(p, q, time), [b] = moved(add(n, q.o), q, time); p = add(a, q.o); n = b }
    if (g > 0) {
      if (kind === PART.EMBRYO) p = lerp3(p, add(C, [0, -S * 0.05, 0]), fade * 0.999)
      else {
        if (kind === PART.TRIM && wither) p = lerp3(p, C, wither * 0.62 * smooth(S * 0.2, S * 0.7, len(sub(p, C))))
        const k = sd > 0 ? 0 : 1, th = crack * (sd > 0 ? 1.02 : 0.9) + shake; p = add(rotate(sub(p, hinge), axis[k], th), add(hinge, mul(N, sd * S * (0.05 * smooth(0.03, 0.2, g) + 0.1 * smooth(0.3, 0.8, g))))); n = rotate(n, axis[k], th)
      }
      p[1] -= rest
      const h = s.crumb[i] < 0 ? husk * rot : husk; if (h !== 1) p = [p[0] * h, p[1] * h - Math.max(0, 1 - h) * S * 0.1, p[2] * h]
    }
    P[j] = p[0]; P[j + 1] = p[1]; P[j + 2] = p[2]; Q[j] = n[0]; Q[j + 1] = n[1]; Q[j + 2] = n[2]
  }
  // The shell goes to pieces: each crumb lets go in its own time, drops, rolls a little and sinks into the soil.
  if (gone > 0 && s.crumbs) {
    const M = s.crumbMid ??= new Float64Array(s.crumbs * 4); M.fill(0); for (let i = 0; i < s.n1; i++) { const k = s.crumb[i] * 4; if (k < 0) continue; for (let a = 0; a < 3; a++) M[k + a] += P[i * 3 + a]; M[k + 3]++ }
    const how = Array.from({ length: s.crumbs }, (_, k) => { const c = [0, 1, 2].map(a => M[k * 4 + a] / M[k * 4 + 3]), h = (k * 0.618034) % 1, f = (k * 0.7548777) % 1, a = f * TAU, go = smooth(h * 0.3, h * 0.3 + 0.4, gone), small = 1 - smooth(0.35 + h * 0.2, 0.8 + h * 0.2, gone); return { c, to: [c[0] * (1 + 0.25 * go) + Math.cos(a) * S * 0.12 * go, mix(c[1], S * 0.03, go * go) - S * 0.08 * (1 - small), c[2] * (1 + 0.25 * go) + Math.sin(a) * S * 0.12 * go], ax: [Math.cos(a), 0, Math.sin(a)], th: go * (0.6 + f * 1.8), k: small * (1 - 0.35 * go) } })
    for (let i = 0; i < s.n1; i++) { if (s.crumb[i] < 0) continue; const q = how[s.crumb[i]], j = i * 3, p = add(q.to, mul(rotate(sub([P[j], P[j + 1], P[j + 2]], q.c), q.ax, q.th), q.k)), n = rotate([Q[j], Q[j + 1], Q[j + 2]], q.ax, q.th); P[j] = p[0]; P[j + 1] = p[1]; P[j + 2] = p[2]; Q[j] = n[0]; Q[j + 1] = n[1]; Q[j + 2] = n[2] }
  }
  const shrink = 1 - smooth(0.05, 0.75, gone)
  for (const G of s.grids) {
    const { cols, nv, nu, from } = G, pt = new Array(cols * (nv + 1)); for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const p = G.at(i / nu, j / nv, g); pt[j * cols + i] = shrink < 1 ? mul(p, shrink) : p }
    const at = (i, j) => pt[j * cols + (G.loop ? (i + cols) % cols : clamp(i, 0, cols - 1))]
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const v = (from + j * cols + i) * 3, a = cross(sub(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1))), sub(at(i + 1, j), at(i - 1, j))), l = len(a), p = pt[j * cols + i], f = G.flip ? -1 : 1; P[v] = p[0]; P[v + 1] = p[1]; P[v + 2] = p[2]; if (l > 1e-14) { Q[v] = a[0] / l * f; Q[v + 1] = a[1] / l * f; Q[v + 2] = a[2] / l * f } else { Q[v] = 0; Q[v + 1] = j ? 1 : -1; Q[v + 2] = 0 } }
  }
  return d
}
