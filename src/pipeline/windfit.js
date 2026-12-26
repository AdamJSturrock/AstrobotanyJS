// Turns the plant's own movement (pose() in src/motion.js) into bone rotations, for clips that play in any engine.
import { pose, AIR, WATER } from '../motion.js'

const smooth = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)
/** q * v */
const spin = (q, x, y, z, o) => { const tx = 2 * (q[1] * z - q[2] * y), ty = 2 * (q[2] * x - q[0] * z), tz = 2 * (q[0] * y - q[1] * x); o[0] = x + q[3] * tx + q[1] * tz - q[2] * ty; o[1] = y + q[3] * ty + q[2] * tx - q[0] * tz; o[2] = z + q[3] * tz + q[0] * ty - q[1] * tx; return o }
const times4 = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
const unit4 = q => { const l = Math.hypot(...q) || 1; return q.map(v => v / l) }

/** The mesh cut down to the vertices in `at`, enough for pose(). */
function pick(d, at) {
  const take = (A, w) => { if (!A) return A; const o = new A.constructor(at.length * w); at.forEach((i, k) => { for (let c = 0; c < w; c++) o[k * w + c] = A[i * w + c] }); return o }
  // Travelling, tumbling and spinning move the whole plant and are the engine's to do; turning through a fourth dimension no bone can; litter falls by itself.
  const genes = { ...d.genome.genes, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, fall: 0 }
  return { ...d, genome: { ...d.genome, genes }, count: at.length, position: take(d.position, 3), bind: take(d.bind, 4), skin: take(d.skin, 4), root: take(d.root, 4), ride: take(d.ride, 4), rise: take(d.rise, 4), hyper: null }
}

/**
 * fitWind(rig, meshData, { times, seconds, strength, direction, stretch }) -> { turns, moves }: per bone one Float32Array of local
 * quaternions, and with stretch one of local positions (index 0 empty).
 * At each moment every bone, from the ground up, takes the turn that best carries its own flesh and the feet of its children to where
 * pose() has them. The plant's own movement stretches limbs a little, which turning alone cannot; with stretch the joints slide too.
 * The last stretch of the loop is blended into its beginning, as bakeLoop() does, so it closes.
 */
export function fitWind(rig, d, { times, seconds, strength = 1, direction, stretch = false }) {
  const { bones, skinIndex, skinWeight } = rig, nb = bones.length, each = 10, kids = bones.map(() => [])
  for (let i = 1; i < nb; i++) kids[bones[i].parent].push(i)
  // A few vertices for each bone, spread over what it holds most firmly.
  const own = bones.map(() => []); for (let i = 0; i < d.count; i++) if (skinWeight[i * 4] > 0.45) own[skinIndex[i * 4]].push(i)
  const at = [], span = bones.map((_, b) => { const l = own[b], from = at.length, m = b ? Math.min(each, l.length) : 0; for (let k = 0; k < m; k++) at.push(l[Math.floor((k + 0.5) * l.length / m)]); return [from, at.length] })
  // Where each bone begins, the flesh tells its parent where to be: the sample nearest its foot.
  const foot = span.map(([from, to], b) => { let best = Infinity, k = -1; const h = bones[b].head; for (let j = from; j < to; j++) { const i = at[j] * 3, r = Math.hypot(d.position[i] - h[0], d.position[i + 1] - h[1], d.position[i + 2] - h[2]); if (r < best) { best = r; k = j } } return k })
  const m = pick(d, at), rest = m.position, base = d.water ? WATER : AIR, env = { ...base, strength, ...(direction === undefined ? {} : { dir: direction * Math.PI / 180 }) }, fade = seconds * 0.3
  const tracks = bones.map(() => new Float32Array(times.length * 4)), moves = stretch ? bones.map(() => new Float32Array(times.length * 3)) : null, turn = bones.map(() => [0, 0, 0, 1]), head = bones.map(b => b.head.slice()), v = [0, 0, 0]
  times.forEach((t, f) => {
    const X = pose(m, { time: t, env }), s = smooth((t - seconds + fade) / fade)
    if (s > 0) { const Y = pose(m, { time: t - seconds, env }); for (let i = 0; i < X.length; i++) X[i] += (Y[i] - X[i]) * s }
    for (let b = 1; b < nb; b++) {
      const B = bones[b], up = B.parent, h = B.head, [from, to] = span[b]
      if (up) { spin(turn[up], h[0] - bones[up].head[0], h[1] - bones[up].head[1], h[2] - bones[up].head[2], v); head[b] = [head[up][0] + v[0], head[up][1] + v[1], head[up][2] + v[2]] } else head[b] = h.slice()
      const o = head[b], count = to - from; let q = up ? turn[up].slice() : [0, 0, 0, 1]
      // Turn about the foot, or about the middle of the flesh when the foot may slide.
      let ax = h[0], ay = h[1], az = h[2], bx = o[0], by = o[1], bz = o[2]
      if (stretch && count > 3) { ax = ay = az = bx = by = bz = 0; for (let j = from * 3; j < to * 3; j += 3) { ax += rest[j]; ay += rest[j + 1]; az += rest[j + 2]; bx += X[j]; by += X[j + 1]; bz += X[j + 2] } ax /= count; ay /= count; az /= count; bx /= count; by /= count; bz /= count }
      // Small turns, solved a few times over: least squares with a pull towards the bone below, which also settles any twist left open.
      for (let round = 0; round < 3 && to > from; round++) {
        let xx = 0, yy = 0, zz = 0, xy = 0, xz = 0, yz = 0, gx = 0, gy = 0, gz = 0
        for (let k = from; k < to; k++) {
          const j = k * 3; spin(q, rest[j] - ax, rest[j + 1] - ay, rest[j + 2] - az, v); const [x, y, z] = v, ex = X[j] - bx - x, ey = X[j + 1] - by - y, ez = X[j + 2] - bz - z
          xx += y * y + z * z; yy += x * x + z * z; zz += x * x + y * y; xy -= x * y; xz -= x * z; yz -= y * z
          gx += y * ez - z * ey; gy += z * ex - x * ez; gz += x * ey - y * ex
        }
        if (!stretch) for (const c of kids[b]) {
          const j = foot[c] * 3, e = bones[c].head; if (j < 0) continue
          spin(q, e[0] - ax, e[1] - ay, e[2] - az, v); const [x, y, z] = v, ex = e[0] + X[j] - rest[j] - bx - x, ey = e[1] + X[j + 1] - rest[j + 1] - by - y, ez = e[2] + X[j + 2] - rest[j + 2] - bz - z
          xx += 3 * (y * y + z * z); yy += 3 * (x * x + z * z); zz += 3 * (x * x + y * y); xy -= 3 * x * y; xz -= 3 * x * z; yz -= 3 * y * z
          gx += 3 * (y * ez - z * ey); gy += 3 * (z * ex - x * ez); gz += 3 * (x * ey - y * ex)
        }
        const lam = (xx + yy + zz) * 0.02 + count * B.length * B.length * 0.01 + 1e-12; xx += lam; yy += lam; zz += lam
        const c0 = yy * zz - yz * yz, c1 = xz * yz - xy * zz, c2 = xy * yz - xz * yy, det = xx * c0 + xy * c1 + xz * c2; if (!(Math.abs(det) > 1e-30)) break
        const wx = (c0 * gx + c1 * gy + c2 * gz) / det, wy = (c1 * gx + (xx * zz - xz * xz) * gy + (xy * xz - xx * yz) * gz) / det, wz = (c2 * gx + (xy * xz - xx * yz) * gy + (xx * yy - xy * xy) * gz) / det
        const a = Math.hypot(wx, wy, wz); if (!(a > 1e-7)) break
        const lim = Math.min(a, 0.8), sn = Math.sin(lim / 2) / a; q = unit4(times4([wx * sn, wy * sn, wz * sn, Math.cos(lim / 2)], q))
      }
      turn[b] = q
      const p = up ? turn[up] : [0, 0, 0, 1]
      if (stretch) {
        if (count > 3) { spin(q, h[0] - ax, h[1] - ay, h[2] - az, v); head[b] = [bx + v[0], by + v[1], bz + v[2]] }
        const at = head[b], a = up ? head[up] : bones[0].head; moves[b].set(spin([-p[0], -p[1], -p[2], p[3]], at[0] - a[0], at[1] - a[1], at[2] - a[2], v), f * 3)
      }
      let l = unit4(times4([-p[0], -p[1], -p[2], p[3]], q))
      const T = tracks[b], w = f * 4; if (f && l[0] * T[w - 4] + l[1] * T[w - 3] + l[2] * T[w - 2] + l[3] * T[w - 1] < 0) l = l.map(x => -x) // stay on one side, so engines blend the short way
      T.set(l, w)
    }
  })
  return { turns: tracks, moves }
}
