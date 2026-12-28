// The fruit a plant already shows, measured: one organ of a grown plant becomes a solid the knife can cut (src/core/cut.js), with the
// same outline, lobes, bumps, colours, light and size, and everything that sticks out of it (calyx, stalk, spines, leaves) kept as it was.
//
//   scan(meshData, triangles, { at }) -> { outline, core, bend, section(shape), look, extras, S, frame }
//
// How: the organ's closed, bulky pieces are its body. They are turned upright (crown towards the stalk), straightened if they bend, and
// drawn onto a cylinder map of (angle, height) that keeps the outermost point, a z-buffer rolled into a tube. The map gives radius and
// colour everywhere. What is not body stays as triangles. Only things that fold back over themselves lose something: their undercuts.
import { add, clamp, cross, dot, len, norm, sub, TAU } from '../core/math.js'

const { abs, atan2, floor, hypot, max, min, sin, cos, PI, sqrt } = Math
export const NU = 160, NY = 112

/** The connected pieces of some triangles, bulkiest first: [{ tris (offsets into index), volume, area, thick, lo, hi, c }]. */
export function piecesOf(d, tris) {
  const up = new Map(), find = a => { let r = a; while (up.get(r) !== r) r = up.get(r); while (up.get(a) !== r) { const b = up.get(a); up.set(a, r); a = b } return r }, I = d.index, P = d.position, at = new Map(), q = 1 / (max(d.height, 0.01) * 2e-5)
  // Seams are drawn with two points at one place: the same piece.
  const key = v => `${Math.round(P[v * 3] * q)},${Math.round(P[v * 3 + 1] * q)},${Math.round(P[v * 3 + 2] * q)}`, own = v => { if (up.has(v)) return; up.set(v, v); const k = key(v), o = at.get(k); if (o === undefined) at.set(k, v); else up.set(v, find(o)) }
  for (const t of tris) { for (let c = 0; c < 3; c++) own(I[t + c]); const a = find(I[t]); up.set(find(I[t + 1]), a); up.set(find(I[t + 2]), a) }
  const out = new Map(); for (const t of tris) { const f = find(I[t]); let p = out.get(f); if (!p) out.set(f, p = { tris: [], n: 0, volume: 0, c: [0, 0, 0], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }); p.tris.push(t); for (let c = 0; c < 3; c++) { const v = I[t + c] * 3; p.n++; for (let k = 0; k < 3; k++) { const x = P[v + k]; p.c[k] += x; if (x < p.lo[k]) p.lo[k] = x; if (x > p.hi[k]) p.hi[k] = x } } }
  for (const p of out.values()) { p.c = p.c.map(v => v / p.n); let s = 0, area = 0; for (const t of p.tris) { const g = c => { const v = I[t + c] * 3; return [P[v] - p.c[0], P[v + 1] - p.c[1], P[v + 2] - p.c[2]] }, a = g(0), b = g(1), e = g(2); s += dot(a, cross(b, e)); area += len(cross(sub(b, a), sub(e, a))) / 2 } p.volume = abs(s) / 6; p.area = area; p.thick = p.volume / max(1e-15, area) } // thick: metres of flesh behind each square metre of skin
  return [...out.values()].sort((a, b) => b.volume - a.volume)
}
/** The direction a cloud of points is longest in, and how much longer than wide. */
function longest(P, list) {
  const c = [0, 0, 0]; for (const v of list) for (let k = 0; k < 3; k++) c[k] += P[v * 3 + k] / list.length
  const M = [0, 0, 0, 0, 0, 0]; for (const v of list) { const x = P[v * 3] - c[0], y = P[v * 3 + 1] - c[1], z = P[v * 3 + 2] - c[2]; M[0] += x * x; M[1] += y * y; M[2] += z * z; M[3] += x * y; M[4] += y * z; M[5] += x * z }
  let a = [0.5, 0.62, 0.6]; for (let i = 0; i < 60; i++) a = norm([M[0] * a[0] + M[3] * a[1] + M[5] * a[2], M[3] * a[0] + M[1] * a[1] + M[4] * a[2], M[5] * a[0] + M[4] * a[1] + M[2] * a[2]])
  let lo = 1e9, hi = -1e9, r = 0; for (const v of list) { const p = [P[v * 3] - c[0], P[v * 3 + 1] - c[1], P[v * 3 + 2] - c[2]], h = dot(p, a); lo = min(lo, h); hi = max(hi, h); r = max(r, sqrt(max(0, dot(p, p) - h * h))) } return { c, a, long: (hi - lo) / (2 * r || 1) }
}
/** Least squares v = a y^2 + b y + c through [[y, v], ...]. */
function parabola(list, L) {
  const s = Array.from({ length: 3 }, () => [0, 0, 0, 0]); for (const [y, x] of list) { const v = [y * y / L / L, y / L, 1]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) s[i][j] += v[i] * v[j]; s[i][3] += v[i] * x } }
  for (let i = 0; i < 3; i++) { const p = s[i][i] || 1e-9; for (let j = i; j < 4; j++) s[i][j] /= p; for (let r = 0; r < 3; r++) if (r !== i) { const f = s[r][i]; for (let j = i; j < 4; j++) s[r][j] -= f * s[i][j] } } return [s[0][3] / L / L, s[1][3] / L, s[2][3]]
}

/** tris: offsets into d.index of the organ's triangles. at: where it hangs from. up: which way its crown points, if known. body: the least
 *  share of the largest piece's bulk that still counts as body. Returns null when nothing in it has a body to cut. */
export function scan(d, tris, { at = null, up = null, body: share = 0.1 } = {}) {
  const P = d.position, I = d.index, all = piecesOf(d, tris); if (!all.length) return null
  const thick = max(...all.map(p => p.thick)), most = all.find(p => p.thick > thick * 0.12); if (!(most?.volume > 0)) return null
  // A few things of one size are several fruit on one stalk: the largest is the fruit. Many are one fruit made of beads.
  const like = all.filter(p => p === most || p.volume > most.volume * share && p.thick > thick * 0.25), half = p => hypot(...sub(p.hi, p.lo)) / 2, apart = p => hypot(...[0, 1, 2].map(k => (p.hi[k] + p.lo[k] - most.hi[k] - most.lo[k]) / 2)), body = like.length > 7 ? like : like.filter(p => p === most || apart(p) < half(most) * 0.45)
  const verts = [...new Set(body.flatMap(p => p.tris.flatMap(t => [I[t], I[t + 1], I[t + 2]])))], place = v => [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], shape = longest(P, verts); let c = shape.c
  // Which way up: along its length if it is long, else towards the point it hangs from.
  let y = up ?? (at ? sub(at, c) : [0, 1, 0]); if (len(y) < 1e-9) y = [0, 1, 0]; y = norm(y); if (!up && shape.long > 1.45) y = dot(shape.a, y) < 0 ? shape.a.map(v => -v) : shape.a
  let x = norm(cross(y, abs(y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), z = cross(x, y), bend = 0
  const into = p => { const v = sub(p, c); return [dot(v, x), dot(v, y), dot(v, z)] }
  if (shape.long > 1.7) { // how it bends: the middles of slices along its length, and the arc through them
    const loc = verts.map(v => into(place(v))), lo = loc.reduce((a, p) => min(a, p[1]), 1e9), L = loc.reduce((a, p) => max(a, p[1]), -1e9) - lo, n = 9, box = Array.from({ length: n }, () => [1e9, -1e9, 1e9, -1e9]); for (const p of loc) { const b = box[min(n - 1, floor((p[1] - lo) / L * n))]; b[0] = min(b[0], p[0]); b[1] = max(b[1], p[0]); b[2] = min(b[2], p[2]); b[3] = max(b[3], p[2]) }
    const S = box.map((b, i) => b[0] < 1e8 ? [lo + (i + 0.5) / n * L, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2] : null).filter(Boolean)
    if (S.length > 5) { const A = parabola(S.map(s => [s[0], s[1]]), L), B = parabola(S.map(s => [s[0], s[2]]), L), a = hypot(A[0], B[0]); if (a * L * shape.long > 0.12) { const k = [A[0] / a, B[0] / a], h = clamp(-(A[1] * k[0] + B[1] * k[1]) / (2 * a), lo * 0.6, (lo + L) * 0.6), at = [0, 1, 2].map(i => c[i] + x[i] * (A[0] * h * h + A[1] * h + A[2]) + y[i] * h + z[i] * (B[0] * h * h + B[1] * h + B[2])); bend = min(2 * a, 1.6 * shape.long / L); x = norm([0, 1, 2].map(i => x[i] * k[0] + z[i] * k[1])); z = cross(x, y); c = at } }
  }
  const arc = bend ? 1 / bend : 0, straight = p => { const [a, b, e] = into(p); if (!arc) return [a, b, e]; const dx = arc - a; return [arc - hypot(dx, b), atan2(b, dx) * arc, e] }, Q = new Map(), lo3 = [1e9, 1e9, 1e9], hi3 = [-1e9, -1e9, -1e9]
  for (const v of verts) { const p = straight(place(v)); Q.set(v, p); for (let k = 0; k < 3; k++) { lo3[k] = min(lo3[k], p[k]); hi3[k] = max(hi3[k], p[k]) } }
  const lo = lo3[1], high = hi3[1] - lo, mid = lo + high / 2, ax = bend ? 0 : (lo3[0] + hi3[0]) / 2, az = (lo3[2] + hi3[2]) / 2; if (!(high > 0)) return null
  const R = new Float32Array(NU * NY).fill(-1), C = new Float32Array(NU * NY * 10), clearAt = d.solidCount + (d.thinCount ?? I.length - d.solidCount); let clear = 0, area = 0
  for (const p of body) for (const t of p.tris) { // a triangle on the tube: walk its rows, and the angles in each
    const V = [0, 1, 2].map(k => { const [a, b, e] = Q.get(I[t + k]); return [a - ax, b, e - az] }), wide = len(cross(sub(V[1], V[0]), sub(V[2], V[0]))), h0 = min(V[0][1], V[1][1], V[2][1]), h1 = max(V[0][1], V[1][1], V[2][1]); area += wide; if (t >= clearAt) clear += wide
    for (let j = max(0, floor((h0 - lo) / high * NY - 0.5)), j1 = min(NY - 1, floor((h1 - lo) / high * NY + 0.5)); j <= j1; j++) {
      const h = clamp(lo + high * (j + 0.5) / NY, h0, h1), cut = []; for (let k = 0; k < 3; k++) { const a = V[k], b = V[(k + 1) % 3]; if ((a[1] - h) * (b[1] - h) <= 0 && a[1] !== b[1]) { const f = (h - a[1]) / (b[1] - a[1]), w = [0, 0, 0]; w[k] = 1 - f; w[(k + 1) % 3] = f; cut.push([a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f, w]) } } if (cut.length < 2) continue
      const far = k => hypot(cut[k][0] - cut[0][0], cut[k][1] - cut[0][1]), A = cut[0], B = cut.length > 2 && far(2) > far(1) ? cut[2] : cut[1], turn = ((atan2(B[1], B[0]) - atan2(A[1], A[0]) + 3 * PI) % TAU) - PI, steps = max(1, Math.ceil(abs(turn) / TAU * NU * 1.6))
      for (let s = 0; s <= steps; s++) { const f = s / steps, X = A[0] + (B[0] - A[0]) * f, Z = A[1] + (B[1] - A[1]) * f, r = hypot(X, Z), u = atan2(Z, X) / TAU, n = j * NU + min(NU - 1, floor((u - floor(u)) * NU)); if (r <= R[n]) continue; R[n] = r; for (let k = 0; k < 10; k++) { let v = 0; for (let e = 0; e < 3; e++) { const g = I[t + e] * 4; v += (A[2][e] * (1 - f) + B[2][e] * f) * (k < 4 ? d.ink[g + k] : k < 8 ? d.glow[g + k - 4] : d.skin[g + k - 8]) } C[n * 10 + k] = v / 255 } }
    }
  }
  // Gaps take the mean of what is round them.
  for (let pass = 0; pass < 90 && R.some(v => v < 0); pass++) { const r = R.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NU; i++) { const n = j * NU + i; if (r[n] >= 0) continue; let w = 0, s = 0; const near = []; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const J = j + b, m = J * NU + (i + a + NU) % NU; if (J < 0 || J >= NY || r[m] < 0) continue; w++; s += r[m]; near.push(m) } if (!w) continue; R[n] = s / w; for (let k = 0; k < 10; k++) { let c = 0; for (const m of near) c += C[m * 10 + k]; C[n * 10 + k] = c / w } } }
  // Corners of a coarse mesh go: a light blur, so a six-sided berry is round and a pattern stays.
  for (let pass = 0; pass < 2; pass++) { const r = R.slice(); for (let j = 0; j < NY; j++) for (let i = 0; i < NU; i++) { const g = (a, b) => r[clamp(j + b, 0, NY - 1) * NU + (i + a + NU) % NU]; R[j * NU + i] = (2 * g(0, 0) + g(1, 0) + g(-1, 0) + g(0, 1) + g(0, -1)) / 6 } }
  const mean = Array.from({ length: NY }, (_, j) => { let s = 0; for (let i = 0; i < NU; i++) s += R[j * NU + i]; return s / NU }), rMax = max(...mean), S = max(rMax, high / 2), n = 26, ring = h => { const f = clamp((h - lo) / high * NY - 0.5, 0, NY - 1.001), j = floor(f); return mean[j] + (mean[min(NY - 1, j + 1)] - mean[j]) * (f - j) }
  // The outline: rings closer together towards the ends, where it closes over a short round shoulder.
  const outline = Array.from({ length: n + 1 }, (_, i) => { const h = mid + sin((i / n * 2 - 1) * PI / 2) * high / 2; return [i === 0 || i === n ? 0 : ring(h) * (i === 1 || i === n - 1 ? 0.86 : 1) / S, (h - mid) / S] }), edge = clamp(0.62 * rMax / high, 0.07, 0.36), core = [(-0.5 + edge) * high / S, (0.5 - edge) * high / S]
  const read = (A, u, h, k = 0, w = 1) => { const f = (u - floor(u)) * NU - 0.5, g = clamp((h * S + mid - lo) / high * NY - 0.5, 0, NY - 1.001), i = floor(f), j = floor(g), a = f - i, b = g - j, at = (i, j) => A[(min(NY - 1, j) * NU + (i + NU) % NU) * w + k]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b }
  // A point p of the solid (units, after its bend) is at frame.o + S (x p.x + y p.y + z p.z) in the plant. The solid's arc starts at its own middle, so the frame is turned to there.
  const a = arc ? mid / arc : 0, m = arc ? [arc - arc * cos(a), arc * sin(a), az] : [ax, mid, az], mixed = (p, i, q, j) => [0, 1, 2].map(k => p[k] * i + q[k] * j), frame = { o: [0, 1, 2].map(k => c[k] + x[k] * m[0] + y[k] * m[1] + z[k] * m[2]), x: mixed(x, cos(a), y, -sin(a)), y: mixed(y, cos(a), x, sin(a)), z }
  const units = p => { const q = straight(p); return [(q[0] - ax) / S, (q[1] - mid) / S, (q[2] - az) / S] }, skinAt = (p, k = 1) => abs(p[1]) * S < high / 2 && hypot(p[0], p[2]) * S < read(R, atan2(p[2], p[0]) / TAU, p[1]) * k
  const extras = all.filter(p => !body.includes(p)).map(p => { const list = [...new Set(p.tris.flatMap(t => [I[t], I[t + 1], I[t + 2]]))], pts = list.map(v => units(place(v))), root = pts.reduce((a, b) => hypot(...a) < hypot(...b) ? a : b); return { tris: p.tris, root, inside: pts.filter(q => skinAt(q, 0.97)).length > pts.length * 0.8, touch: pts.some(q => skinAt(q, 1.12) || abs(q[1]) * S > high * 0.45 && hypot(q[0], q[2]) < 0.4 && abs(q[1]) * S < high * 0.62), clear: p.tris[0] >= clearAt, thin: p.tris[0] >= d.solidCount && p.tris[0] < clearAt } })
  // What only happened to be near it stays behind: an extra must touch the body, or something that does.
  { const box = e => { const p = e.tris.flatMap(t => [I[t], I[t + 1], I[t + 2]].map(v => units(place(v)))); return [0, 1, 2].map(k => [min(...p.map(q => q[k])) - 0.05, max(...p.map(q => q[k])) + 0.05]) }, all = extras.map(e => ({ e, b: null, on: e.inside || e.touch })), meet = (a, b) => [0, 1, 2].every(k => a[k][0] < b[k][1] && b[k][0] < a[k][1]); let more = extras.length < 400 && all.some(o => !o.on); while (more) { more = false; for (const o of all) if (!o.on && all.some(q => q.on && !q.e.inside && meet(o.b ??= box(o.e), q.b ??= box(q.e)))) { o.on = true; more = true } } for (const o of all) if (!o.on) extras.splice(extras.indexOf(o.e), 1) }
  let lost = 0; for (const v of verts) { const q = Q.get(v), p = [(q[0] - ax) / S, (q[1] - mid) / S, (q[2] - az) / S]; if (abs(p[1]) * S < high * 0.47) lost += max(0, read(R, atan2(p[2], p[0]) / TAU, p[1]) / S - hypot(p[0], p[2])) / verts.length }
  return { outline, core, bend: bend * S, S, frame, lost, clear: clear / max(1e-15, area) > 0.5, extras, d, parts: body.length,
    /** The section of the solid with this plain outline. */ section: plain => (u, t) => { const h = plain.height(t); return plain.radius(t) < 0.02 ? 1 : clamp(read(R, u, h) / max(1e-9, ring(h * S + mid)), 0.3, 2.2) },
    /** What the skin is like at u and height h: linear colours. */ look(u, h, o) { const v = k => read(C, u, h, k, 10); o.r = v(0) ** 2; o.g = v(1) ** 2; o.b = v(2) ** 2; o.ao = v(3); o.gr = v(4) ** 2; o.gg = v(5) ** 2; o.gb = v(6) ** 2; o.ga = v(7); o.soft = v(8); o.gloss = v(9); return o } }
}
