// What plants do to the ground they stand in, as a picture the ground material reads: soil lifted and cracked round trunks and over buried roots,
// litter and spores gathering below, threads of slime and fungus along the roots, and the paths feet have worn.
import { clamp, mix, smooth } from '../core/math.js'
import { fbm } from '../core/noise.js'
import { footOf } from './roots.js'

/**
 * groundMask(plants, network, { size = 40 (metres a side), centre: [0, 0], res = 512, paths: [[[x, z], ...]], seed }) -> mask.
 * mask.data: RGBA bytes, res x res, rows along z: R lifted soil, G litter, B threads along roots, A wear.
 * mask.near: RGBA bytes: which point of the network is nearest (R + 256 G) and how near (B: 255 on it, 0 a metre off), so the ground can shine with its roots.
 * mask.lift(x, z): metres the ground rises there; add it to your terrain. mask.at(x, z) -> [lifted, litter, threads, wear], 0..1 each.
 */
export function groundMask(plants, network = null, { size = 40, centre = [0, 0], res = 512, paths = [], seed = 1, litter = 1 } = {}) {
  const N = res * res, F = Array.from({ length: 4 }, () => new Float32Array(N)), dist = new Float32Array(N).fill(1), node = new Uint16Array(N), rise = new Float32Array(N), k = res / size, x0 = centre[0] - size / 2, z0 = centre[1] - size / 2
  /** Visit the pixels within r metres of x, z: f(index, distance). */
  const disc = (x, z, r, f) => { const X = (x - x0) * k - 0.5, Z = (z - z0) * k - 0.5, R = r * k; for (let j = Math.max(0, Math.ceil(Z - R)); j <= Math.min(res - 1, Z + R); j++) for (let i = Math.max(0, Math.ceil(X - R)); i <= Math.min(res - 1, X + R); i++) { const d = Math.hypot(i - X, j - Z) / k; if (d <= r) f(j * res + i, d) } }
  const worldOf = i => [(i % res + 0.5) / k + x0, (Math.floor(i / res) + 0.5) / k + z0], most = (a, i, v) => { if (v > a[i]) a[i] = v }
  const rough = Float32Array.from({ length: N }, (_, i) => { const [x, z] = worldOf(i); return fbm(x * 0.9 + seed, 1.7, z * 0.9, 4) }), feet = network?.feet ?? plants.map((p, i) => { const f = footOf(p), s = p.scale ?? 1; return { i, x: p.x, z: p.z, r: f.r * s, girth: f.girth * s, height: f.height * s } })
  for (const f of feet) {
    const d = plants[f.i]?.data, crown = clamp((d ? Math.max(d.max[0] - d.min[0], d.max[2] - d.min[2]) / 2 * (plants[f.i].scale ?? 1) : f.height * 0.35), f.r * 3, f.height * 1.2), up = f.r + f.girth * 5
    disc(f.x, f.z, up * 2.2, (i, q) => { const a = smooth(up * 2, up * 0.5, q * (1 + rough[i] * 0.6)); most(F[0], i, a); most(rise, i, a * a * f.girth * 1.1) })
    // Litter lies thickest just outside the trunk and thins towards the edge of the crown, in drifts.
    disc(f.x, f.z, crown * 1.35, (i, q) => { const a = smooth(crown * 1.3, crown * 0.35, q * (1 + rough[i] * 0.5)) * smooth(-0.5, 0.35, rough[i] + 0.25 - q / crown * 0.3); F[1][i] = 1 - (1 - F[1][i]) * (1 - a * 0.85 * litter) })
  }
  if (network) {
    const { x, z } = network.position, { radius, buried, count, from } = network
    for (let n = 0; n < count; n++) if (from[n] >= 0) { const r = radius[n], w = Math.max(r * 7, 0.22), u = buried[n]; disc(x[n], z[n], 1, (i, q) => { if (q < dist[i]) { dist[i] = q; node[i] = Math.min(65535, n) } if (q < w) { const a = 1 - q / w; most(F[2], i, a * a * (3 - 2 * a) * (0.6 + rough[i] * 0.5)); if (q < r * 3.6) { const b = Math.exp(-((q / (r * 1.7)) ** 2)); most(F[0], i, b * mix(0.45, 0.95, u)); most(rise, i, b * r * mix(0.25, 0.85, u)) } } }) }
  }
  for (const path of paths) for (let s = 0; s < path.length - 1; s++) { const [ax, az] = path[s], [bx, bz] = path[s + 1], L = Math.hypot(bx - ax, bz - az), m = Math.max(1, Math.ceil(L * k / 2)); for (let j = 0; j <= m; j++) disc(mix(ax, bx, j / m), mix(az, bz, j / m), 0.8, (i, q) => most(F[3], i, smooth(0.62, 0.2, q * (1 + rough[i] * 0.7)))) }
  // Feet kick litter and threads aside, and press lifted soil flat.
  for (let i = 0; i < N; i++) { const w = F[3][i]; F[1][i] *= 1 - w * 0.9; F[2][i] *= 1 - w * 0.6; F[0][i] *= 1 - w * 0.7; rise[i] = rise[i] * (1 - w * 0.7) - w * 0.035 }
  const data = new Uint8Array(N * 4), near = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { for (let c = 0; c < 4; c++) data[i * 4 + c] = Math.round(clamp(F[c][i]) * 255); near[i * 4] = node[i] & 255; near[i * 4 + 1] = node[i] >> 8; near[i * 4 + 2] = Math.round((1 - dist[i]) * 255); near[i * 4 + 3] = 255 }
  const read = (a, x, z) => { const X = clamp((x - x0) * k - 0.5, 0, res - 1.001), Z = clamp((z - z0) * k - 0.5, 0, res - 1.001), i = Math.floor(X), j = Math.floor(Z), u = X - i, v = Z - j, q = j * res + i; return mix(mix(a[q], a[q + 1], u), mix(a[q + res], a[q + res + 1], u), v) }
  return { res, size, centre, x0, z0, data, near, lift: (x, z) => read(rise, x, z), at: (x, z) => F.map(a => read(a, x, z)) }
}
