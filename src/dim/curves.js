// Curves and surfaces that need the fourth dimension: linked circles of the three-sphere, flat rings, a bottle that closes without
// passing through itself, a sheet from string theory, a knot coming undone, and slices of a fractal made of quaternions.
const { cos, cosh, hypot, max, sin, sinh, sqrt, PI } = Math, TAU = PI * 2

/** The circle of the three-sphere that lies over one point of an ordinary sphere (Hopf, 1931): lat 0..pi, lon 0..2 pi, t 0..1 round it.
 *  Any two of these circles are linked exactly once, and together they fill the whole three-sphere. */
export const hopfFibre = (lat, lon) => t => { const a = t * TAU, c = cos(lat / 2), s = sin(lat / 2); return [c * cos(a), s * cos(a + lon), c * sin(a), s * sin(a + lon)] }
/** Which point of the ordinary sphere a point of the three-sphere lies over. */
export const hopfBase = ([x, y, z, w]) => [2 * (x * y + z * w), x * x + z * z - y * y - w * w, 2 * (x * w - z * y)]
/** How often two closed curves in our space are linked (Gauss's integral, summed over n steps each): a whole number. */
export function linking(a, b, n = 160) {
  const A = Array.from({ length: n }, (_, i) => a(i / n)), B = Array.from({ length: n }, (_, i) => b(i / n)); let s = 0
  for (let i = 0; i < n; i++) { const p = A[i], q = A[(i + 1) % n], d = [0, 1, 2].map(k => q[k] - p[k]), m = [0, 1, 2].map(k => (p[k] + q[k]) / 2); for (let j = 0; j < n; j++) { const u = B[j], v = B[(j + 1) % n], e = [0, 1, 2].map(k => v[k] - u[k]), r = [0, 1, 2].map(k => m[k] - (u[k] + v[k]) / 2), l = hypot(...r) ** 3; s += (r[0] * (d[1] * e[2] - d[2] * e[1]) + r[1] * (d[2] * e[0] - d[0] * e[2]) + r[2] * (d[0] * e[1] - d[1] * e[0])) / l } }
  return s / (4 * PI)
}
/** From the unit three-sphere to our space, seen from its pole along w: circles stay circles. */
export const stereo = ([x, y, z, w]) => [x, y, z].map(v => v / max(1e-6, 1 - w))
/** The Clifford torus: a ring with no inside or outside bend, flat like paper, on the three-sphere. a, b 0..1; tilt 0..pi/2 (pi/4: both ways alike). */
export const clifford = (a, b, tilt = PI / 4) => [cos(tilt) * cos(a * TAU), sin(tilt) * cos(b * TAU), cos(tilt) * sin(a * TAU), sin(tilt) * sin(b * TAU)]

/**
 * A Klein bottle: u along, v round, both 0..1. In our space its neck must pierce its side; the fourth coordinate lifts the neck
 * over, so the real one never touches itself. [x, y, z, w] about 2 units high, standing on y = -1.
 */
export function klein(u, v) {
  const a = u * TAU, b = v * TAU, n = a < PI
  // The classic bottle (Robert Israel's form), rescaled.
  const R = 3.7 * (1 - 0.7 * cos(a)), X = n ? 6 * cos(a) * (1 + sin(a)) + R * cos(a) * cos(b) : 6 * cos(a) * (1 + sin(a)) + R * cos(b + PI), Y = n ? 16 * sin(a) + R * sin(a) * cos(b) : 16 * sin(a), Z = R * sin(b)
  return [X / 17, Y / 17, Z / 17, 0.42 * sin(a) * cos(a / 2)]
}
/** The figure-8 Klein bottle in four dimensions, with no bend it does not need: it never meets itself. */
export const klein4 = (u, v, R = 1, r = 0.45) => { const a = u * TAU, b = v * TAU, d = R + r * cos(b); return [d * cos(a), r * sin(b) * cos(a / 2), d * sin(a), r * sin(b) * sin(a / 2)] }

/**
 * A sheet of the Fermat surface z1^n + z2^n = 1 in two complex (four real) dimensions: the slice of a Calabi-Yau space that physicists
 * draw (Hanson, 1994). There are n * n sheets, k1 and k2 0..n-1; a -1..1, b 0..1 over each. [Re z1, Im z1, Re z2, Im z2].
 */
export function calabiYau(n, k1, k2, a, b) {
  const t = b * PI / 2, pow = (re, im, k) => { const l = hypot(re, im) ** (2 / n), f = Math.atan2(im, re) * 2 / n + TAU * k / n; return [l * cos(f), l * sin(f)] }
  // cosh(a + i t) and sinh(a + i t) / i ... c^2 - s^2 = 1.
  const [p, q] = pow(cosh(a) * cos(t), sinh(a) * sin(t), k1), [r, s] = pow(cosh(a) * sin(t), -sinh(a) * cos(t), k2); return [p, q, r, s]
}

/** A torus knot (p, q) at t 0..1. */
export const torusKnot = (p, q, t, R = 1, r = 0.42) => { const a = t * TAU, d = R + r * cos(q * a); return [d * cos(p * a), r * sin(q * a), d * sin(p * a)] }
/**
 * The trefoil coming undone through 4D: s 0 the knot, s 1 a plain ring. In our space it cannot be done without cutting; here each
 * strand that must pass another first lifts away into w, crosses, and comes back. [x, y, z, w].
 */
export function unknot(t, s) {
  const a = t * TAU, k = [sin(a) + 2 * sin(2 * a), -sin(3 * a) * 0.9, cos(a) - 2 * cos(2 * a)], ring = [2.2 * sin(a), 0.35 * sin(2 * a), 2.2 * cos(a)], m = s * s * (3 - 2 * s)
  return [...k.map((v, i) => v / 3 * (1 - m) + ring[i] / 3 * m), sin(PI * s) * 0.55 * sin(3 * a + 0.6)]
}

/** Quaternion z -> z^2 + c: how long z = [x, y, z, w] stays near, and about how far it is from the set (0 inside). */
export function juliaQ(p, c, most = 11) {
  let [a, b, d, e] = p, m = a * a + b * b + d * d + e * e, dz = 1, i = 0
  for (; i < most && m < 16; i++) { dz = 2 * sqrt(m) * dz; const x = a * a - b * b - d * d - e * e + c[0], k = 2 * a; b = k * b + c[1]; d = k * d + c[2]; e = k * e + c[3]; a = x; m = a * a + b * b + d * d + e * e }
  const l = sqrt(m); return { steps: i, far: i >= most ? -0.001 : 0.5 * l * Math.log(l) / dz }
}

/** The Hilbert curve through a grid of (2^bits)^n rooms: the k-th room it visits, as n whole numbers. Each step goes to a room next door,
 *  and every room is visited once (Skilling's method, 2004). */
export function hilbert(k, n, bits) {
  const X = Array(n).fill(0); for (let b = 0; b < n * bits; b++) if (k >> (n * bits - 1 - b) & 1) X[b % n] |= 1 << (bits - 1 - Math.floor(b / n))
  const N = 2 << (bits - 1); let t = X[n - 1] >> 1; for (let i = n - 1; i > 0; i--) X[i] ^= X[i - 1]; X[0] ^= t
  for (let Q = 2; Q !== N; Q <<= 1) for (let i = n - 1, P = Q - 1; i >= 0; i--) { if (X[i] & Q) X[0] ^= P; else { t = (X[0] ^ X[i]) & P; X[0] ^= t; X[i] ^= t } }
  return X
}
