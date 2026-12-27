// Germination. A seed's mesh is made ready once (its shell cut in two along a rough crack, with an inner wall, and a root, a shoot and
// seed leaves folded away inside); then poseSeed() moves those same vertices to any moment, cheaply enough for every frame.
//
//   stage 0 asleep   .05 light in the crack   .3 the root is out   .5 the shoot lifts, hooked   .8 it stands   1 its seed leaves are open
//   and from 1 to 2 what is left behind withers, while the real plant grows in the same place (see handover() in index.js)
import { add, clamp, cross, dot, len, lerp3, mad, mix, mul, noise, norm, rotate, smooth, sub, TAU } from './kit.js'

export const PART = { SHELL: 0, TRIM: 1, EMBRYO: 2, INNER: 3, ORGAN: 4 }
const FIELDS = [['position', 3], ['normal', 3], ['ink', 4], ['glow', 4], ['skin', 4], ['bind', 4], ['root', 4], ['ride', 4], ['rise', 4]]
/** Points of a smooth path through P at t 0..1. */
const along = (P, t) => { const n = P.length - 1, f = Math.min(clamp(t) * n, n - 1e-6), i = Math.floor(f), u = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)) }

/** The organs that grow, as grids whose points depend on the stage: { nu, nv, loop, thin, at(u, v, g), paint(u, v) -> [ink, glow, amount, soft] }. */
function organs(o) {
  const { S, pal, way, side, kind, leaves, tall, girth } = o, out = [], up = [0, 1, 0]
  const tubeAt = (P, w, a) => (u, v, g) => { const q = P(v, g), y = norm(sub(P(Math.min(1, v + 0.02), g), P(Math.max(0, v - 0.02), g))), z = norm(cross(side, y)), x = cross(y, z), b = u * TAU, r = w(v, g); return add(q, add(mul(x, Math.cos(b) * r), mul(z, Math.sin(b) * r))) }
  // The light inside, first seen through the crack.
  const heart = [0, S * 0.3, 0]; out.push({ nu: 14, nv: 9, loop: true, at: (u, v, g) => { const a = u * TAU, e = Math.PI * v, r = S * 0.1 * smooth(0, 0.14, g) * smooth(0.95, 0.5, g) + 1e-5; return add(heart, [Math.cos(a) * Math.sin(e) * r, -Math.cos(e) * r * 1.2, Math.sin(a) * Math.sin(e) * r]) }, paint: () => [lerp3(pal.glow, [1, 1, 1], 0.5), pal.glow, 1, 0.8] })
  // The root noses out of the crack, turns down and drinks; two finer ones follow it.
  for (const [k, w, t0, d] of [[1, 1, 0.16, 0], [0.72, 0.5, 0.34, 0.9], [0.62, 0.45, 0.42, -1.05]]) {
    const dir = rotate(way, up, d), path = [[0, S * 0.24, 0], add(mul(dir, S * 0.34 * k), [0, S * 0.2, 0]), add(mul(dir, S * 0.62 * k), [0, S * 0.06, 0]), add(mul(dir, S * 0.7 * k), [0, -S * 0.22, 0]), add(mul(dir, S * (0.62 + 0.1 * d) * k), [0, -S * 0.75 * k, 0]), add(mul(dir, S * 0.75 * k), [0, -S * 1.25 * k, 0])]
    out.push({ nu: 9, nv: 26, loop: true, at: tubeAt((v, g) => along(path, v * smooth(t0, t0 + 0.42, g)), (v, g) => S * 0.046 * w * smooth(t0, t0 + 0.08, g) * (1 - v) ** 0.45 * (1 + 0.12 * Math.sin(v * 40)) * (0.6 + 0.4 * g)), paint: (u, v) => [lerp3(lerp3(pal.rim, [0.9, 0.86, 0.78], 0.6), pal.tip, v), pal.glow, 0.12 + 0.75 * smooth(0.82, 1, v), 0.7] })
  }
  // The shoot comes up bent like a hook, back first, and straightens with its leaves still shut.
  const lean = o.lean, over = cross(up, way), fold = g => 2.7 * smooth(0.96, 0.6, g), high = g => tall * smooth(0.36, 0.95, g), nod = (p, g) => rotate(p, over, fold(g))
  const spine = (v, g) => { const h = high(g), f = Math.max(1e-3, fold(g)), u = clamp((v - 0.62) / 0.38), R = 0.38 * h / f; return add([0, S * 0.02 + h * Math.min(v, 0.62) + R * Math.sin(u * f), 0], add(mul(way, R * (1 - Math.cos(u * f)) + Math.sin(v * 3.1) * h * lean * 0.6), mul(side, Math.sin(v * 2.6) * h * lean))) }
  out.push({ nu: 14, nv: 32, loop: true, at: tubeAt(spine, (v, g) => girth * (1.25 - 0.45 * v + 0.35 * smooth(0.12, 0, v) + 0.25 * smooth(0.9, 1, v)) * (0.35 + 0.65 * g) * smooth(0.3, 0.42, g) * smooth(1.002, 0.985, v) ** 0.5 + 1e-5), paint: (u, v) => [lerp3(lerp3(pal.stem, pal.top, v), pal.rim, 0.25 + 0.3 * smooth(0.7, 1, v)), pal.glow, 0.1 + 0.35 * smooth(0.75, 1, v) + 0.25 * smooth(0.85, 1, Math.cos(u * TAU * 3)), 0.6] })
  const neck = g => spine(1, g)
  // The bud between them, which is the plant itself.
  out.push({ nu: 12, nv: 10, loop: true, at: (u, v, g) => { const a = u * TAU, e = Math.PI * v, r = girth * 1.9 * smooth(0.6, 1, g) + 1e-5, k = 1 + 0.12 * Math.cos(a * 3 + v * 5), p = neck(g); return add(p, nod([Math.cos(a) * Math.sin(e) ** 0.8 * r * k * (1.1 - v * 0.5), (0.4 - Math.cos(e) * 1.5) * r, Math.sin(a) * Math.sin(e) ** 0.8 * r * k * (1.1 - v * 0.5)], g)) }, paint: (u, v) => [lerp3(pal.disc, pal.tip, v), pal.glow, 0.3 + 0.6 * v, 0.75] })
  for (let i = 0; i < leaves; i++) {
    const az = i / leaves * TAU + 0.35, L = tall * (kind === 'needle' ? 0.6 : kind === 'blade' ? 0.95 : 0.52), W = L * { round: 0.42, blade: 0.09, needle: 0.05, heart: 0.5, shard: 0.24, paddle: 0.32 }[kind], flat = kind === 'shard' ? 0.05 : 0.35
    const at = (u, v, g, face) => {
      const open = smooth(0.7, 1, g), size = smooth(0.5, 1, g) * 0.9 + 0.1 * smooth(0.4, 0.5, g), pitch = mix(0.12, kind === 'blade' ? 0.62 : kind === 'needle' ? 0.95 : 1.12, open) , out3 = norm(add(mul(way, Math.cos(az)), mul(side, Math.sin(az)))), wide = norm(cross(up, out3)), x = (u - 0.5) * 2
      const w = kind === 'round' ? Math.sin(Math.PI * clamp(v ** 0.75 * 0.97 + 0.015)) ** 0.6 : kind === 'heart' ? Math.sin(Math.PI * clamp(v ** 0.6)) ** 0.7 * (1 - v * 0.35) : kind === 'paddle' ? 0.16 + 0.84 * smooth(0.25, 0.7, v) * Math.sqrt(Math.max(0, 1 - smooth(0.7, 1, v) ** 2)) : kind === 'shard' ? Math.min(v * 3, (1 - v) * 1.45) : Math.sin(Math.PI * clamp(v * 0.93 + 0.07)) ** 0.5
      const a = pitch + v * v * 0.75 * open, r = L * size * v, notch = kind === 'heart' ? -0.16 * L * size * (1 - Math.abs(x)) ** 2 * smooth(0.4, 0, v) : 0, cup = (x * x * flat - 0.02) * W * size * (1 - 0.5 * open) + 0.03 * L * Math.sin(v * 9 + x * 3) * open * size, th = W * size * 0.055 * w * face * (1 - x * x)
      const fwd = add(mul(out3, Math.sin(a)), mul(up, Math.cos(a))), nor = add(mul(out3, -Math.cos(a)), mul(up, Math.sin(a))); return add(neck(g), nod(add(add(mul(up, girth * 0.4 * smooth(0.4, 0.6, g)), add(mul(fwd, r + notch), mul(wide, x * W * size * w))), mul(nor, cup + th)), g))
    }
    const vein = (u, v) => { const x = Math.abs(u - 0.5) * 2, r = v * 7 - x * 2.2; return Math.max(smooth(0.12, 0.02, x), smooth(0.14, 0.02, Math.abs(r - Math.round(r))) * 0.7) }
    for (const f of [1, -1]) out.push({ nu: 12, nv: 20, loop: false, flip: f < 0, at: (u, v, g) => at(u, v, g, f), paint: (u, v) => { const w = vein(u, v), e = smooth(0.82, 1, Math.abs(u - 0.5) * 2); return [lerp3(lerp3(f > 0 ? pal.top : pal.stem, pal.disc, v * 0.7), pal.rim, w * 0.45 + e * 0.35), pal.glow, w * 0.45 + e * 0.2, 0.75] } })
  }
  return out
}

/** Gives a finished seed everything it needs to germinate. d: mesh data, info: what grow.js noted while it was built. */
export function wake(d, info, { pal, S, rng, style }) {
  const n0 = d.count, part = info.part, C = info.centre, turn = rng.range(-0.35, 0.35), N = [Math.cos(turn), 0, Math.sin(turn)], way = [-N[2], 0, N[0]], jag = rng.range(0, 40), P = d.position, I = d.index
  const solidEnd = d.solidCount, thinEnd = solidEnd + d.thinCount, group = t => t < solidEnd ? 0 : t < thinEnd ? 1 : 2, lists = [[], [], []], V = [] // V: { from, side, part }
  const home = new Int32Array(n0 * 2).fill(-1), put = (i, sd, p) => { const k = i * 2 + (sd > 0 ? 1 : 0); if (home[k] < 0) { home[k] = V.length; V.push({ from: i, side: sd, part: p, in: 0 }) } return home[k] }
  // Loose pieces, and twins, which are in two already, go whole with the half they are on.
  const boss = Int32Array.from({ length: n0 }, (_, i) => i), find = i => { while (boss[i] !== i) i = boss[i] = boss[boss[i]]; return i }; for (let t = 0; t < I.length; t += 3) { const a = find(I[t]); boss[find(I[t + 1])] = a; boss[find(I[t + 2])] = a }
  const mean = new Float64Array(n0), many = new Uint32Array(n0); for (let i = 0; i < n0; i++) { const b = find(i); mean[b] += (P[i * 3] - C[0]) * N[0] + (P[i * 3 + 2] - C[2]) * N[2]; many[b]++ }
  const across = (x, y, z) => (x - C[0]) * N[0] + (z - C[2]) * N[2] + noise(y / S * 9 + jag, x / S * 2, z / S * 2) * S * 0.05 + noise(y / S * 31 + jag, 1, x / S * 6) * S * 0.02
  const inner = new Map(), wall = (i, sd) => { const k = i * 2 + (sd > 0 ? 1 : 0); if (!inner.has(k)) { inner.set(k, V.length); V.push({ from: i, side: sd, part: PART.INNER, in: 1 }) } return inner.get(k) }
  for (let t = 0; t < I.length; t += 3) {
    const q = [I[t], I[t + 1], I[t + 2]], p = part[q[0]], L = lists[group(t)]
    if (p === PART.SHELL && !info.whole) { const m = [0, 1, 2].map(k => (P[q[0] * 3 + k] + P[q[1] * 3 + k] + P[q[2] * 3 + k]) / 3), sd = across(...m) > 0 ? 1 : -1; L.push(...q.map(i => put(i, sd, p))); if (group(t) !== 2) L.push(wall(q[0], sd), wall(q[2], sd), wall(q[1], sd)) }
    else L.push(...q.map(i => put(i, mean[find(i)] > 0 ? 1 : -1, p)))
  }
  const grids = organs({ S, pal, way, side: N, ...style }), n1 = V.length; let total = n1; for (const g of grids) { g.from = total; g.cols = g.loop ? g.nu : g.nu + 1; total += g.cols * (g.nv + 1); for (let j = 0; j < g.nv; j++) for (let i = 0; i < g.nu; i++) { const a = g.from + j * g.cols + i, b = g.from + j * g.cols + (i + 1) % g.cols, c = b + g.cols, e = a + g.cols; g.flip ? lists[0].push(a, b, c, a, c, e) : lists[0].push(a, c, b, a, e, c) } }
  const out = { ...d, count: total, hyper: null, eye: 0 }; for (const [k, w] of FIELDS) { const A = d[k], B = out[k] = new A.constructor(total * w); for (let i = 0; i < n1; i++) for (let c = 0, f = V[i].from * w; c < w; c++) B[i * w + c] = A[f + c] }
  const root = pal.glow.map(x => Math.sqrt(x) * 255), pale = lerp3(pal.rim, [1, 0.96, 0.9], 0.45).map(x => Math.sqrt(x) * 255), sq = c => c.map(x => Math.sqrt(clamp(x)) * 255)
  for (let i = 0; i < n1; i++) if (V[i].in) { for (let k = 0; k < 3; k++) { const p = P[V[i].from * 3 + k]; out.position[i * 3 + k] = p + (C[k] - p) * 0.075; out.normal[i * 3 + k] *= -1; out.ink[i * 4 + k] = pale[k]; out.glow[i * 4 + k] = root[k] } out.glow[i * 4 + 3] = 90; out.ink[i * 4 + 3] = 200; out.skin[i * 4] = 170; out.skin[i * 4 + 1] = 200 }
  for (const g of grids) for (let j = 0; j <= g.nv; j++) for (let i = 0; i < g.cols; i++) { const v = g.from + j * g.cols + i, [c, l, a, soft] = g.paint(i / g.nu, j / g.nv); out.ink.set([...sq(c), 255], v * 4); out.glow.set([...sq(l), clamp(a) * 255], v * 4); out.skin.set([soft * 255, 190, 25, j / g.nv * 255], v * 4); out.root.set(d.root.subarray(0, 4), v * 4); out.rise[v * 4 + 3] = d.rise[3] }
  out.index = Uint32Array.from([...lists[0], ...lists[1], ...lists[2]].length ? lists.flat() : []); [out.solidCount, out.thinCount, out.glassCount] = lists.map(l => l.length); out.triangles = out.index.length / 3
  const which = new Int16Array(total).fill(-1); info.moves.forEach((q, k) => { for (let i = 0; i < n1; i++) if (V[i].from >= q.from && V[i].from < q.to && !V[i].in) which[i] = k })
  out.sprout = { base: out.position.slice(), baseN: out.normal.slice(), n1, side: Int8Array.from(V, v => v.side), part: Uint8Array.from(V, v => v.part), which, moves: info.moves, centre: C, low: info.low, sink: info.sink, S, N, way, grids, tall: style.tall, girth: style.girth, ready: true }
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
  const rest = smooth(0, 0.14, g) * (s.low + (C[1] - s.low) * s.sink) + smooth(0.45, 1, g) * S * 0.05, wither = smooth(0.25, 0.95, g), fade = smooth(0.12, 0.42, g), husk = 1 - 0.18 * wither - 0.82 * smooth(0.1, 1, gone), hinge = [C[0], s.low, C[2]]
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
      if (husk < 1) p = [p[0] * husk, p[1] * husk - (1 - husk) * S * 0.1, p[2] * husk]
    }
    P[j] = p[0]; P[j + 1] = p[1]; P[j + 2] = p[2]; Q[j] = n[0]; Q[j + 1] = n[1]; Q[j + 2] = n[2]
  }
  const shrink = 1 - smooth(0.05, 0.75, gone)
  for (const G of s.grids) {
    const { cols, nv, nu, from } = G, pt = new Array(cols * (nv + 1)); for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const p = G.at(i / nu, j / nv, g); pt[j * cols + i] = shrink < 1 ? mul(p, shrink) : p }
    const at = (i, j) => pt[j * cols + (G.loop ? (i + cols) % cols : clamp(i, 0, cols - 1))]
    for (let j = 0; j <= nv; j++) for (let i = 0; i < cols; i++) { const v = (from + j * cols + i) * 3, a = cross(sub(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1))), sub(at(i + 1, j), at(i - 1, j))), l = len(a), p = pt[j * cols + i], f = G.flip ? -1 : 1; P[v] = p[0]; P[v + 1] = p[1]; P[v + 2] = p[2]; if (l > 1e-14) { Q[v] = a[0] / l * f; Q[v + 1] = a[1] / l * f; Q[v + 2] = a[2] / l * f } else { Q[v] = 0; Q[v + 1] = j ? 1 : -1; Q[v + 2] = 0 } }
  }
  return d
}
