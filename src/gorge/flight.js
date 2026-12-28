// The way a visitor flies when the gorge flies them: one closed curve through it, low over the water, close past the large plants, under the
// arches, up at the falls and home again higher up. It is laid out as a rough route, then pulled smooth and pushed off the rock like a band
// between two walls. And the hand on the stick: free flight that slides along stone and never goes through. No three.js.
import { clamp, mix, smooth } from '../core/math.js'

/** A picture of how far rock is, asked of plan.sd() only where somebody looks. -> (x, y, z, out) => distance, out: the way off the rock. */
export function roomOf(plan, step = 0.5) {
  const known = new Map(), at = (i, j, k) => { const key = (i + 512) + 1024 * ((j + 512) + 1024 * (k + 512)); let v = known.get(key); if (v === undefined) known.set(key, v = plan.sd(i * step, j * step, k * step, false)); return v }
  return (x, y, z, out = null) => {
    x /= step; y /= step; z /= step; const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, w = z - k, a = at(i, j, k), b = at(i + 1, j, k), c = at(i, j + 1, k), d = at(i + 1, j + 1, k), e = at(i, j, k + 1), f = at(i + 1, j, k + 1), g = at(i, j + 1, k + 1), h = at(i + 1, j + 1, k + 1), m = (p, q, t) => p + (q - p) * t
    if (out) { out[0] = m(m(b - a, d - c, v), m(f - e, h - g, v), w); out[1] = m(m(c - a, d - b, u), m(g - e, h - f, u), w); out[2] = m(m(e - a, f - b, u), m(g - c, h - d, u), v); const l = Math.hypot(...out) || 1; out[0] /= l; out[1] /= l; out[2] /= l }
    return m(m(m(a, b, u), m(c, d, u), v), m(m(e, f, u), m(g, h, u), v), w)
  }
}
const wrap = a => { a = (a + Math.PI) % (2 * Math.PI); return a < 0 ? a + Math.PI : a - Math.PI }
/** How near to rock the flight ever comes, metres, and to the water. */
export const ROOM = 0.95, SKIM = 0.7
/**
 * flightOf(plan, { things: [{ p, r, hero }] }) -> { p (x y z a knot), way (yaw, pitch, roll a knot), count, time (seconds for the whole round), gap }.
 * With joinPlans(air, deep) for a plan it also dives, once: in by the first deep pool, through the reef and out by the second; dive: [seconds under the surface from, to].
 * things: large plants to fly round, heroes among them to fly close by. Knots are evenly spaced in time and the last leads to the first; read it with poseAt().
 */
export function flightOf(plan, { things = [] } = {}) {
  const D = plan.long, A = plan.axis, near = plan.near, room = roomOf(plan), arch = [...plan.arches].sort((a, b) => b.z - a.z), under = plan.medium === 'water', low = under ? 1.6 : SKIM, start = [A(1.6) - near * plan.W * 0.16, under ? 3.15 : 1.75, 1.6], turn = near // which way round the falls
  // ---- the rough route
  const deep = plan.deep, S = deep ? -deep.under : 0, R = [], go = (x, y, z, hold = 1, wet = 0) => R.push([x, y, z, hold, wet]); go(...start, 3)
  const heroes = things.filter(t => t.hero).sort((a, b) => b.p[2] - a.p[2]); for (const h of heroes.filter(h => h.p[1] > 0)) { const z = Math.min(0.4, h.p[2] + 0.5), side = Math.sign(h.p[0] - A(h.p[2])) || 1; go(h.p[0] - side * (h.r + 1), Math.max(low + 0.2, h.p[1] + 0.5), z, 0.7) }
  if (deep) {
    const [a, b] = plan.pools, seen = heroes.filter(h => h.p[1] < 0), wet = (x, y, z, hold = 1) => go(x, y, z, hold, 1); if (R.at(-1)[2] > a + 4.5) go(A(a + 3.4), 1, a + 3.4); go(A(a + 1.3), 0.45, a + 1.3, 2); wet(A(a) , -1, a - 0.1, 3); wet(A(a - 1.4), -2.9, a - 1.5)
    const line = []; for (const h of seen) if (h.p[2] < a - 2.4 && h.p[2] > b + 2.6) { const side = Math.sign(h.p[0] - A(h.p[2])) || 1; line.push([h.p[0] - side * (h.r + 1.15), Math.max(S + 1.6, h.p[1] + 0.5), h.p[2] + 0.4]) } for (let z = a - 3.4; z > b + 3; z -= 2.2) if (!line.some(p => Math.abs(p[2] - z) < 1.6)) line.push([A(z) + 1.3 * Math.sin(z * 0.8), S + 3.3 + 0.7 * Math.sin(z * 0.6), z]); for (const p of line.sort((p, q) => q[2] - p[2])) wet(...p)
    wet(A(b + 1.6), -2.7, b + 1.7); wet(A(b), -0.9, b + 0.1, 3); go(A(b - 1.2), 0.6, b - 1.2, 2)
  }
  const zs = z => z > (R.at(-1)[2] - 1.2); for (const z of [-D * 0.3, arch[0].z + 1.5, arch[0].z - 1.5, -D * 0.62, -D * 0.74]) if (!zs(z)) go(A(z) + 0.7 * Math.sin(z * 0.5), low + 0.25 + 0.35 * Math.sin(z * 0.7) + (under ? 2.7 * smooth(0.22, 0.12, Math.abs(z / D + 0.46)) : 0), z)
  const fx = plan.fallX, top = under ? 5 : plan.fallY + 0.7; go(fx + turn * 1.5, low + 0.7, -D + 6.2); go(fx + turn * 1.9, mix(low, top, 0.45), -D + 4.2); go(fx + turn * 0.4, mix(low, top, 0.85), -D + 3); go(fx - turn * 1.7, top, -D + 4.4)
  for (const z of [-D * 0.7, -D * 0.55, -D * 0.4, -D * 0.25, -D * 0.1]) { let y = 5.6; for (const a of arch) y = Math.min(y, mix(a.y - a.sag * 0.4 - a.r - 1.25, 9, smooth(1.5, 4.5, Math.abs(z - a.z)))); go(A(z) - turn * 0.9 * Math.cos(z * 0.33), Math.max(low + 1.4, y), z) }
  go(A(2) - turn * 1.1, 4.4, 2); go(A(4.4) - turn * 1.3, 3.4, 4.4); go(A(6) + 0.1 * turn, 2.7, 5.9); go(A(4.4) + turn * 1.3, 2.2, 4.4)
  // ---- the band: points a hand apart, pulled straight, held near the route, pushed off the rock
  const seg = R.map((a, i) => { const b = R[(i + 1) % R.length]; return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) }), long = seg.reduce((a, b) => a + b, 0), N = Math.round(long / 0.3), P = new Float64Array(N * 3), T = new Float64Array(N * 3), W = new Float64Array(N), Wet = new Float64Array(N)
  { let i = 0, had = 0; for (let k = 0; k < N; k++) { const s = k / N * long; while (s > had + seg[i]) had += seg[i++]; const t = (s - had) / seg[i], a = R[i], b = R[(i + 1) % R.length]; for (let e = 0; e < 3; e++) P[k * 3 + e] = T[k * 3 + e] = mix(a[e], b[e], t); W[k] = mix(a[3], b[3], t); Wet[k] = mix(a[4], b[4], t) } }
  const smokers = deep ? deep.vents.map(v => ({ ...v, h: v.h + S })) : plan.vents // chimneys keep their distance
  const g = [0, 0, 0], Q = new Float64Array(N * 3), push = (o, k, strong) => { const d = room(P[o], P[o + 1], P[o + 2], g), want = ROOM + 0.12; if (d < want) for (let e = 0; e < 3; e++) P[o + e] += g[e] * (want - d) * strong; for (const t of things) { const x = P[o] - t.p[0], y = P[o + 1] - t.p[1], z = P[o + 2] - t.p[2], l = Math.hypot(x, y, z) || 1e-6, r = t.r + 0.45; if (l < r) { const f = (r - l) / l * strong * 0.8; P[o] += x * f; P[o + 1] += y * f; P[o + 2] += z * f } } for (const v of smokers) { const x = P[o] - v.x, z = P[o + 2] - v.z, l = Math.hypot(x, z) || 1e-6, r = v.r + (deep ? 1.8 : 1.15); if (l < r && P[o + 1] < v.h + (deep ? 1.6 : 1)) { const f = (r - l) / l * strong; P[o] += x * f; P[o + 2] += z * f } } P[o + 1] = clamp(P[o + 1], Wet[k] ? Math.max(mix(low, S + 1.1, smooth(0, 0.5, Wet[k])), S + 1.1) : low, plan.H * 0.68) }
  for (let n = 0; n < 420; n++) {
    const hold = 0.02 * (1 - n / 420), pull = 0.42; for (let k = 0; k < N; k++) { const o = k * 3, a = ((k + N - 1) % N) * 3, b = ((k + 1) % N) * 3, c = ((k + N - 2) % N) * 3, d = ((k + 2) % N) * 3; for (let e = 0; e < 3; e++) { const flat = (P[a + e] + P[b + e]) / 2 - P[o + e], bend = (4 * (P[a + e] + P[b + e]) - P[c + e] - P[d + e]) / 6 - P[o + e]; Q[o + e] = P[o + e] + bend * pull + flat * 0.05 + (T[o + e] - P[o + e]) * hold * W[k] } } P.set(Q); for (let k = 0; k < N; k++) push(k * 3, k, 0.6)
  }
  for (let n = 0; n < 24; n++) { for (let k = 0; k < N; k++) { const o = k * 3, a = ((k + N - 1) % N) * 3, b = ((k + 1) % N) * 3; for (let e = 0; e < 3; e++) Q[o + e] = P[o + e] * 0.6 + (P[a + e] + P[b + e]) * 0.2 } P.set(Q); if (n < 18) for (let k = 0; k < N; k++) push(k * 3, k, 0.35) }
  // ---- where the eye goes: ahead along the curve, drawn to what is worth a look
  const at = k => { const o = ((k % N) + N) % N * 3; return [P[o], P[o + 1], P[o + 2]] }, len = Float64Array.from({ length: N }, (_, k) => { const a = at(k), b = at(k + 1); return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) }), sights = [...heroes.map(h => ({ p: [h.p[0], h.p[1] + 0.2, h.p[2]], from: 5.2, pull: 1.1, slow: 0.62 })), ...(under ? plan.vents.slice(0, 1).map(v => ({ p: [v.x, v.h, v.z], from: 6, pull: 0.9, slow: 0.75 })) : [{ p: [fx, plan.fallY * 0.62, -D + 1.6], from: 11, pull: 1.1, slow: 0.74 }])]
  // Above the river it looks along it, never down at it.
  let Y = new Float64Array(N * 3), V = new Float64Array(N), B = new Float64Array(N); for (let k = 0; k < N; k++) {
    const p = at(k), q = at(k + 9), r = at(k + 4), f = [0, 1, 2].map(e => (q[e] - p[e]) * 0.5 + (r[e] - p[e])), l = Math.hypot(...f) || 1, w = f.map(v => v / l); w[1] *= 0.6; if (!under && p[1] > -0.15) w[1] = Math.max(w[1], -0.1 * Math.hypot(w[0], w[2])); let v = 1.18; for (const s of sights) { const d = s.p.map((c, e) => c - p[e]), m = Math.hypot(...d) || 1, ahead = (d[0] * w[0] + d[1] * w[1] + d[2] * w[2]) / m, on = smooth(s.from, s.from * 0.45, m) * smooth(-0.15, 0.45, ahead); for (let e = 0; e < 3; e++) w[e] += d[e] / m * on * s.pull; v = Math.min(v, mix(v, s.slow, smooth(s.from * 0.75, s.from * 0.35, m))) }
    const a = at(k - 5), b = at(k + 5), h0 = Math.atan2(p[0] - a[0], -(p[2] - a[2])), h1 = Math.atan2(b[0] - p[0], -(b[2] - p[2])), bend = wrap(h1 - h0) / 1.5; B[k] = clamp(-bend * 0.34, -0.21, 0.21); V[k] = v * (1 - 0.3 * smooth(0.25, 0.8, Math.abs(bend))); Y.set(w, k * 3)
  }
  const even = (A, n, wide, round) => { for (let q = 0; q < round; q++) { const o = new Float64Array(A.length); for (let k = 0; k < N; k++) for (let e = 0; e < n; e++) { let s = 0, w = 0; for (let j = -wide; j <= wide; j++) { const c = wide + 1 - Math.abs(j); s += A[((k + j + N) % N) * n + e] * c; w += c } o[k * n + e] = s / w } A = o } return A }; Y = even(Y, 3, 8, 3); B = even(B, 1, 9, 2)
  // It never turns faster than a head likes to: where the look swings, the flight slows.
  { const h = k => Math.atan2(-Y[(k + N) % N * 3], -Y[(k + N) % N * 3 + 2]); for (let k = 0; k < N; k++) V[k] = Math.min(V[k], 0.5 * (len[k] + len[(k + N - 1) % N]) / (Math.abs(wrap(h(k + 1) - h(k - 1))) + 1e-6)) } { const o = Float64Array.from(V); for (let k = 0; k < N; k++) for (let j = -5; j <= 5; j++) V[k] = Math.min(V[k], o[(k + j + N) % N] + Math.abs(j) * 0.06) } V = even(V, 1, 6, 2); for (let k = 0; k < N; k++) V[k] = Math.max(V[k], 0.3)
  // ---- even steps in time
  let time = 0; const when = new Float64Array(N + 1); for (let k = 0; k < N; k++) { time += len[k] / V[k]; when[k + 1] = time } const want = clamp(time * 1.2, 74, deep ? 112 : 90), count = Math.round(want * 5), p = new Float32Array(count * 3), way = new Float32Array(count * 3); let j = 0, yaw = null
  for (let i = 0; i < count; i++) { const t = i / count * time; while (when[j + 1] < t) j++; const u = (t - when[j]) / (when[j + 1] - when[j]), a = j * 3, b = ((j + 1) % N) * 3, m = (S, e) => mix(S[a + e], S[b + e], u); for (let e = 0; e < 3; e++) p[i * 3 + e] = m(P, e); const w = [0, 1, 2].map(e => m(Y, e)), h = Math.atan2(-w[0], -w[2]); yaw = yaw === null ? h : yaw + wrap(h - yaw); way.set([yaw, Math.asin(clamp(w[1] / (Math.hypot(...w) || 1), -0.7, 0.7)), mix(B[j], B[(j + 1) % N], u)], i * 3) }
  const whole = Math.round((yaw - way[0]) / (2 * Math.PI)) * 2 * Math.PI; for (let q = 0; q < 2; q++) { const o = Float32Array.from(way); for (let i = 0; i < count; i++) for (const e of [0, 1]) { let s = 0, w = 0; for (let n = -5; n <= 5; n++) { const c = 6 - Math.abs(n), at = i + n; s += c * (o[((at + count) % count) * 3 + e] + (e ? 0 : whole * (at < 0 ? -1 : at >= count ? 1 : 0))); w += c } way[i * 3 + e] = s / w } }
  let from = -1, to = -1; for (let i = 0; i < count; i++) if (p[i * 3 + 1] < 0) { if (from < 0) from = i; to = i } return { p, way, count, time: want, round: whole, ...(from >= 0 && { dive: [from, to + 1].map(i => i / count * want) }) }
}
/** poseAt(flight, seconds, out) -> out: [x, y, z, yaw, pitch, roll], smooth in place and in speed; seconds run on for ever. */
export function poseAt({ p, way, count, time, round, open }, t, out = []) {
  if (open) { t = clamp(t, 0, time); const f = t / time * (count - 1), i = Math.min(count - 2, Math.floor(f)), u = f - i; for (let e = 0; e < 6; e++) { const A = e < 3 ? p : way, q = e % 3, v = k => A[clamp(k, 0, count - 1) * 3 + q], a = v(i - 1), b = v(i), c = v(i + 1), d = v(i + 2); out[e] = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))) } return out }
  const s = t / time, lap = Math.floor(s), f = (s - lap) * count, i = Math.min(count - 1, Math.floor(f)), u = f - i, a = -0.5 * u + u * u - 0.5 * u * u * u, b = 1 - 2.5 * u * u + 1.5 * u * u * u, c = 0.5 * u + 2 * u * u - 1.5 * u * u * u, d = -0.5 * u * u + 0.5 * u * u * u
  for (let e = 0; e < 6; e++) { const A = e < 3 ? p : way, q = e % 3, v = k => A[((k + count) % count) * 3 + q] + (e === 3 ? round * (k < 0 ? -1 : k >= count ? 1 : 0) : 0); out[e] = a * v(i - 1) + b * v(i) + c * v(i + 1) + d * v(i + 2) } out[3] += round * lap; return out
}

/**
 * wayThrough(plan, from: [x, y, z, yaw, pitch], down) -> a way like flightOf()'s, but open at its end: from where one is along the river to the nearest deep pool and through the surface there, down into the reef or up out of it. plan: joinPlans().
 */
export function wayThrough(plan, from, down = true) {
  const A = plan.axis, S = -plan.deep.under, room = roomOf(plan), [x0, y0, z0] = from, pool = plan.pools.reduce((a, b) => Math.abs(b - z0) < Math.abs(a - z0) ? b : a), ahead = Math.cos(from[3]) >= 0 ? -1 : 1, dir = Math.abs(pool - z0) > 1.5 ? Math.sign(pool - z0) : ahead, y1 = down ? 0.9 : -2.8, R = [[x0, y0, z0]], far = Math.abs(pool - z0)
  for (let q = 2.4; q < far - 1.6; q += 1.8) R.push([A(z0 + dir * q), mix(y0, y1, smooth(0, 1, q / far)), z0 + dir * q]); if (far > 1.8) R.push([A(pool - dir * 1.3), down ? 0.5 : -2, pool - dir * 1.3]); R.push([A(pool), down ? -0.9 : -0.4, pool], [A(pool + dir * 1.4), down ? -2.6 : 1.1, pool + dir * 1.4], [A(pool + dir * 3), down ? S + 3.6 : 1.7, pool + dir * 3])
  const seg = R.slice(1).map((b, i) => Math.hypot(b[0] - R[i][0], b[1] - R[i][1], b[2] - R[i][2])), long = seg.reduce((a, b) => a + b, 0), N = Math.max(12, Math.round(long / 0.3)), P = new Float64Array(N * 3), Q = new Float64Array(N * 3), g = [0, 0, 0]; { let i = 0, had = 0; for (let k = 0; k < N; k++) { const s = k / (N - 1) * long; while (i < seg.length - 1 && s > had + seg[i]) had += seg[i++]; const t = clamp((s - had) / (seg[i] || 1)); for (let e = 0; e < 3; e++) P[k * 3 + e] = mix(R[i][e], R[i + 1][e], t) } }
  for (let n = 0; n < 160; n++) { Q.set(P); for (let k = 1; k < N - 1; k++) for (let e = 0; e < 3; e++) Q[k * 3 + e] = P[k * 3 + e] * 0.4 + (P[k * 3 - 3 + e] + P[k * 3 + 3 + e]) * 0.3; P.set(Q); if (n < 150) for (let k = 1; k < N; k++) { const o = k * 3, d = room(P[o], P[o + 1], P[o + 2], g); if (d < 0.85) for (let e = 0; e < 3; e++) P[o + e] += g[e] * (0.85 - d) * 0.5 } }
  const count = N, p = Float32Array.from(P), way = new Float32Array(N * 3); let yaw = from[3]; for (let k = 0; k < N; k++) { const a = Math.min(N - 4, k) * 3, b = Math.min(N - 1, k + 5) * 3, d = [0, 1, 2].map(e => P[b + e] - P[a + e]), h = Math.atan2(-d[0], -d[2]), u = smooth(0, 5, k); yaw += wrap(h - yaw) * 0.22; const dip = Math.asin(clamp(d[1] / (Math.hypot(...d) || 1), -0.8, 0.8)) * 0.8; way.set([yaw, mix(from[4] ?? 0, P[k * 3 + 1] > 0 ? Math.max(dip, -0.2) : dip, u), 0], k * 3) }
  return { p, way, count, time: long / 1.5, round: 0, open: true }
}

/**
 * createPilot(plan, flight) -> who holds the stick. mode: 'rail' (it follows a way: the flight, or any other you give), 'free' or 'still'.
 * step(seconds, { turn: [x, y] (radians), go: [side, up, ahead] (-1..1) }) -> [x, y, z, yaw, pitch, roll]. From one to another it goes over without a jump in place, speed or direction.
 */
export function createPilot(plan, flight, { room = 0.6, floor = 0.42, top = plan.H * 0.7, speed = 2.1 } = {}) {
  const at = [0, 0, 0, 0, 0, 0], was = [0, 0, 0, 0, 0, 0], v = [0, 0, 0, 0, 0, 0], goal = [], off = [0, 0, 0, 0, 0, 0], drift = [0, 0, 0, 0, 0, 0], back = [0, 0, 0], PULL = 1.05; let mode = 'still', rail = null, t = 0, rate = 0, slow = 1, new0 = true
  const steer = (dt, { turn = [0, 0], go = [0, 0, 0] } = {}) => {
    const k = 1 - Math.exp(-dt * 9), e = 1 - Math.exp(-dt * 2.6), cy = Math.cos(at[3]), sy = Math.sin(at[3]), cp = Math.cos(at[4]), sp = Math.sin(at[4]); v[3] += (turn[0] / dt - v[3]) * k; v[4] += (turn[1] / dt - v[4]) * k; at[3] += v[3] * dt; at[4] = clamp(at[4] + v[4] * dt, -1.35, 1.35)
    const f = [-sy * cp, sp, -cy * cp], r = [cy, 0, -sy], want = [0, 1, 2].map(i => (f[i] * go[2] + r[i] * go[0]) * speed); want[1] += go[1] * speed * 0.8; for (let i = 0; i < 3; i++) { v[i] += (want[i] - v[i]) * e; at[i] += v[i] * dt }
    at[5] += (clamp(-v[3] * 0.1 - go[0] * 0.07, -0.2, 0.2) - at[5]) * (1 - Math.exp(-dt * 3))
  }
  /** Stone is soft from a metre off and shut at half a metre; the water and the open sky are soft too. */
  const keep = dt => {
    const d = plan.sd(at[0], at[1], at[2], false), soft = 1 - Math.exp(-dt * 11), shove = [0, 0, 0]; if (d < room * 2) { const N = plan.normal(at[0], at[1], at[2], 0.2), into = v[0] * N[0] + v[1] * N[1] + v[2] * N[2]; if (into < 0) { const s = smooth(room * 2, room, d); for (let i = 0; i < 3; i++) v[i] -= N[i] * into * s * Math.min(1, dt * 14) } if (d < room) for (let i = 0; i < 3; i++) shove[i] = N[i] * Math.min(3.2, (room - d) * 14) } for (let i = 0; i < 3; i++) { back[i] += (shove[i] - back[i]) * soft; at[i] += back[i] * dt }
    // The river: shut while there is nothing below it, and a skin to break through once there is; nobody hangs in it half and half.
    if (plan.deep) { const h = Math.abs(at[1]); if (h < 0.24) { const go = Math.abs(v[1]) > 0.15 ? Math.sign(v[1]) : at[1] < 0 ? -1 : 1; v[1] += go * dt * 5 * (1 - h / 0.24) } } else if (at[1] < floor) { at[1] += (floor - at[1]) * Math.min(1, dt * 7); if (v[1] < 0) v[1] *= Math.exp(-dt * 12) } if (at[1] > top) { at[1] += (top - at[1]) * Math.min(1, dt * 5); if (v[1] > 0) v[1] *= Math.exp(-dt * 12) }
  }
  const self = {
    get mode() { return mode }, at, /** Seconds along the way it follows. */ get t() { return t }, set t(x) { t = x },
    /** Follow a way: (t, out) => pose. from: where on it to join, seconds. calm slows it and takes the banking out. now: be there at once. */
    follow(way, from = 0, { now = false, calm = false } = {}) { rail = way; t = from; slow = calm ? 0.6 : 1; rail(t, goal); if (calm) goal[5] = 0; self.calm = calm; if (now || new0) { new0 = false; for (let i = 0; i < 6; i++) { at[i] = goal[i]; off[i] = drift[i] = v[i] = 0 } rate = now ? 1 : 0 } else { rate = mode === 'rail' ? rate : 0; for (let i = 0; i < 6; i++) { off[i] = i > 2 ? wrap(at[i] - goal[i]) : at[i] - goal[i]; drift[i] = v[i] } for (const i of [3, 4, 5]) at[i] = goal[i] + off[i] } mode = 'rail'; return self },
    /** Fly the round: joined where the curve is nearest and leads the way you look. */
    fly(o = {}) { let best = 1e9, from = 0; if (!new0) for (let i = 0; i < flight.count; i += 2) { const d = Math.hypot(flight.p[i * 3] - at[0], flight.p[i * 3 + 1] - at[1], flight.p[i * 3 + 2] - at[2]) + 1.6 * (1 - Math.cos(flight.way[i * 3] - at[3])); if (d < best) { best = d; from = i / flight.count * flight.time } } const f = flight; return self.follow((s, out) => poseAt(f, s, out), o.from ?? from, o) },
    /** The world to move in and the round to fly, when more of it has grown: joinPlans(), and the flight that dives. Used from the next fly() on. */
    widen(p, f) { plan = p; flight = f; return self }, get flight() { return flight },
    /** Go to the nearest deep pool and through the surface: down into the reef, or up again. done() when there, with the stick free. */
    through(done) { const w = wayThrough(plan, at, at[1] > 0); self.follow((s, out) => { poseAt(w, s, out); if (s >= w.time && done) { const f = done; done = null; f() } return out }, 0, { calm: self.calm }); return w },
    /** Take the stick. */
    free() { if (mode !== 'free') { mode = 'free'; new0 = false } return self },
    step(dt, input) {
      if (!(dt > 0)) return at; dt = Math.min(dt, 0.1); for (let i = 0; i < 6; i++) was[i] = at[i]
      if (mode === 'free') { steer(dt, input); keep(dt) } else if (mode === 'rail') {
        rate += (slow - rate) * (1 - Math.exp(-dt * 0.9)); t += dt * rate; rail(t, goal); if (self.calm) goal[5] = 0; const E = Math.exp(-PULL * dt); for (let i = 0; i < 6; i++) { const a = off[i], b = drift[i] + PULL * a; off[i] = (a + b * dt) * E; drift[i] = (b - PULL * (a + b * dt)) * E; at[i] = goal[i] + off[i] }
        for (let i = 0; i < 6; i++) v[i] = (at[i] - was[i]) / dt; if (Math.abs(off[0]) + Math.abs(off[1]) + Math.abs(off[2]) > 0.25) { const p = [at[0], at[1], at[2]]; keep(dt); for (let i = 0; i < 3; i++) off[i] += at[i] - p[i] }
      } return at
    },
  }; return self
}
