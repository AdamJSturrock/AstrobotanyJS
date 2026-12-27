// A knife for the screen: from a finger's stroke to the planes sliceFruit() wants, and to halves that fall apart along the cut.
// It imports nothing and keeps nothing: plain numbers and arrays, so it works with either three.js renderer, in a worker and in a test.
//
//   const plane = strokePlane(camera, [x0, y0], [x1, y1], [width, height])         // pixels -> a world plane through the eye and the stroke
//   const cut = planeInto(plane, { position, quaternion, scale, pivot })           // -> the frame the fruit was grown in
//   const [a, b] = splitCuts(piece.cuts, cut)                                      // the lists of cuts of the two new pieces
//   post(sliceFruit args for a), post(... for b)                                   // in a worker; volumeOf() can show the cut until they come
//
// A plane is [nx, ny, nz, d] and keeps every p with n.p >= d, as in src/parts/larder.js.
const { hypot, abs, min, max } = Math
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const list = v => Array.isArray(v) ? v : v.isQuaternion ? [v.x, v.y, v.z, v.w] : [v.x, v.y, v.z]
const by = (m, p) => { const e = m.elements ?? m, w = e[3] * p[0] + e[7] * p[1] + e[11] * p[2] + e[15]; return [0, 1, 2].map(i => (e[i] * p[0] + e[4 + i] * p[1] + e[8 + i] * p[2] + e[12 + i]) / w) }
/** v turned by a quaternion [x, y, z, w]. */
export const turn = (v, q) => { const u = [q[0], q[1], q[2]], t = cross(u, v).map(x => 2 * x), c = cross(u, t); return [0, 1, 2].map(i => v[i] + q[3] * t[i] + c[i]) }

/** The point of the world under a pixel at depth z of the clip space (-1 near .. 1 far). camera: its matrices must be up to date. */
export const unproject = (camera, [x, y], [w, h], z = 0.5) => by(camera.matrixWorld, by(camera.projectionMatrixInverse, [x / w * 2 - 1, 1 - y / h * 2, z]))

/** The plane that holds the eye and a stroke from a to b in pixels, or null for a stroke too short to have a direction. What it keeps is on the stroke's right-hand side as you look at it (y down). */
export function strokePlane(camera, a, b, size) {
  if (hypot(b[0] - a[0], b[1] - a[1]) < 1e-3) return null
  const p = unproject(camera, a, size, -1), q = unproject(camera, a, size, 0.9), r = unproject(camera, b, size, 0.9), n = cross(q.map((v, i) => v - p[i]), r.map((v, i) => v - p[i])), l = hypot(...n)
  return l < 1e-12 ? null : [...n.map(v => v / l), dot(n, q) / l]
}

/** A world plane in a fruit's own frame. The fruit is drawn at position + quaternion * scale * (p - pivot). */
export function planeInto([x, y, z, d], { position, quaternion = [0, 0, 0, 1], scale = 1, pivot = [0, 0, 0] }) {
  const q = list(quaternion), n = turn([x, y, z], [-q[0], -q[1], -q[2], q[3]]); return [...n, (d - dot([x, y, z], list(position))) / scale + dot(n, list(pivot))]
}
/** Both sides of one more cut. */
export const splitCuts = (cuts, plane) => [[...cuts, plane], [...cuts, plane.map(v => -v)]]
const kept = (cuts, x, y, z) => { for (const c of cuts) if (c[0] * x + c[1] * y + c[2] * z < c[3]) return false; return true }

/** What a list of cuts leaves of a cloud of points ([x, y, z, x, ...], a few hundred from the skin): { share 0..1, centre, radius }. Good enough to
 *  move and hit a piece before the worker has answered, and to refuse a cut that would only shave a crumb off. */
export function measure(points, cuts) {
  let n = 0, x = 0, y = 0, z = 0, r = 0; const all = points.length / 3; for (let i = 0; i < points.length; i += 3) if (kept(cuts, points[i], points[i + 1], points[i + 2])) { n++; x += points[i]; y += points[i + 1]; z += points[i + 2] }
  if (!n) return { share: 0, centre: [0, 0, 0], radius: 0 }; const c = [x / n, y / n, z / n]; for (let i = 0; i < points.length; i += 3) if (kept(cuts, points[i], points[i + 1], points[i + 2])) r = max(r, hypot(points[i] - c[0], points[i + 1] - c[1], points[i + 2] - c[2]))
  return { share: n / all, centre: c, radius: r }
}

/** Halves fall apart and turn their new faces to the eye. side: the world normal of the cut, pointing into this half; eye: the way to the camera; along: the
 *  stroke's direction. Returns the axis to turn about and the angle that brings the face round (`open` 1: straight at the eye), and the push away from the cut. */
export function opening(side, eye = [0, 0, 1], open = 0.72) {
  const face = side.map(v => -v), axis = cross(face, eye), l = hypot(...axis), angle = Math.atan2(l, dot(face, eye)); return { axis: l < 1e-6 ? [1, 0, 0] : axis.map(v => v / l), angle: angle * open, push: side }
}

/** Does the stroke a -> b (pixels, or any flat units) pass a circle? The share of the circle's width it crosses, 0..1: 0.5 and more is a proper cut. */
export function crosses(a, b, c, r) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1e-9, ux = dx / l, uy = dy / l, t = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, off = abs((c[0] - a[0]) * uy - (c[1] - a[1]) * ux); if (off >= r) return 0
  const half = Math.sqrt(r * r - off * off), from = max(0, t - half), to = min(l, t + half); return max(0, to - from) / (2 * r)
}
