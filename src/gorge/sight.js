// What can be seen from any one point of a gorge, asked while you fly: straight lines through a coarse picture of where the rock is. No three.js.
/** gridOf(light) -> { d (sixteenths of a metre to rock, a byte a cell), lo, step, size }: createLight()'s grid, small enough to send along with a place. */
export const gridOf = ({ d, lo, step, size }) => ({ d: Int8Array.from(d, v => Math.max(-127, Math.min(127, Math.round(v * 16)))), lo, step, size })
/**
 * createSight(grid) -> { clear(ex, ey, ez, x, y, z, r), shows(ex, ey, ez, x, y, z, r) }.
 * clear: is the line from the eye to within r of the point free? It may graze rock by a cell: what stands on a wall has rock right behind it, and a gap narrower than a cell still lets light through.
 * shows: can any of a thing r metres round that point be seen? Asked at its middle and, if that is hidden, at its top, its sides and its foot.
 */
export function createSight({ d, lo, step, size: [X, Y, Z] }) {
  const XY = X * Y, [lx, ly, lz] = lo, per = 1 / step, deep = -step * 0.55 * 16, pace = step * 0.6
  const clear = (ex, ey, ez, x, y, z, r) => {
    let dx = x - ex, dy = y - ey, dz = z - ez; const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9, n = Math.floor((l - r - 0.4) / pace); if (n < 1) return true; dx *= pace / l * per; dy *= pace / l * per; dz *= pace / l * per
    let px = (ex - lx) * per + dx * 0.4 / pace, py = (ey - ly) * per + dy * 0.4 / pace, pz = (ez - lz) * per + dz * 0.4 / pace, hit = 0
    for (let i = 0; i < n; i++, px += dx, py += dy, pz += dz) { if (px < 0 || py < 0 || pz < 0 || px >= X || py >= Y || pz >= Z) continue; if (d[(px | 0) + X * (py | 0) + XY * (pz | 0)] < deep && ++hit > 2) return false } return true
  }
  const shows = (ex, ey, ez, x, y, z, r) => {
    const s = Math.max(r, step) + 0.3; if (clear(ex, ey, ez, x, y, z, s)) return true; const o = Math.max(0.55, r * 0.75); if (clear(ex, ey, ez, x, y + o, z, s)) return true
    const dx = x - ex, dz = z - ez, l = Math.hypot(dx, dz) || 1, ax = -dz / l * o, az = dx / l * o; return clear(ex, ey, ez, x + ax, y, z + az, s) || clear(ex, ey, ez, x - ax, y, z - az, s) || clear(ex, ey, ez, x, y - o, z, s)
  }
  return { clear, shows }
}
