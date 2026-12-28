// A whole world from one seed, as plain data: createWorldPlan({ seed }). No three.js, so a server, a worker or another engine can ask it.
// Everything is a function of the seed and the place, never of what was asked before: chunks may come in any order, on any machine.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth, TAU } from '../core/math.js'
import { PLANETS, randomPlanet, worldOf } from '../planet.js'
import { biomesOf, sceneOf } from '../planets/index.js'
import { climateOf } from './climate.js'
import { Heap, makeLand } from './land.js'
import { castSpecies, createLife, LAYERS, ring } from './life.js'
import { archMesh, capMesh, columnMesh, isleMesh, ringMesh, spireMesh } from './marks.js'
import { noise2 } from './noise2.js'
import { estrange, repigment } from './strange.js'

/** Quads along a chunk's side, and the side of a level 0 chunk in metres. A chunk of level n is 2^n times as wide with as many quads. */
export const QUADS = 32, CHUNK = 32
/** Numbers in one instance of a chunk: x, y, z, yaw, scale, tilt x, tilt z, species, age, vary. */
export const ROW = 10
export const BIOMES = ['deep', 'shore', 'marsh', 'meadow', 'grove', 'forest', 'scrub', 'barren', 'cliff', 'snow', 'trail']

/**
 * createWorldPlan({ seed, planet, size, detail }) -> plan.
 * planet: a name from PLANETS, a planet, or left out for one drawn from the seed. size: side of the mapped square in metres (rivers, trails and
 * landmarks are inside it; the land goes on beyond). detail: 1 maps it every 4 m, 2 every 2 m.
 */
export function createWorldPlan({ seed = 1, planet, size = 1024, detail = 1, variety = 1 } = {}) {
  const chosen = typeof planet === 'string' ? PLANETS[planet] ?? (() => { throw new Error(`Unknown planet "${planet}". Known: ${Object.keys(PLANETS).join(', ')}`) })() : planet ?? randomPlanet(seed, { wild: new Rng('wild:' + seed).chance(0.45) })
  if (!(size >= 256 && size <= 8192)) throw new RangeError(`A world is 256 to 8192 metres wide, not ${size}.`)
  const plain = worldOf(chosen), scene = sceneOf(plain), written = !!scene.name || !!chosen.look, earth = scene.name === 'Second Earth', { world: w, why: pigment } = written ? { world: plain, why: null } : repigment(plain, seed), climate = climateOf(w, seed, written ? scene : null); if (!earth) estrange(climate, `${seed}:${chosen.seed ?? 0}`, { written })
  const r = new Rng('plan:' + seed), cell = 4 / clamp(detail, 0.5, 4), land = makeLand({ seed, climate, size: Math.round(size / 32) * 32, cell, gravity: w.planet.gravity }), { N, H, half, grid } = land, S = land.seed
  const height = land.height, slope = (x, z) => Math.hypot(height(x + 1, z) - height(x - 1, z), height(x, z + 1) - height(x, z - 1)) / 2
  const normal = (x, z, e = 1) => { const a = (height(x - e, z) - height(x + e, z)) / (2 * e), b = (height(x, z - e) - height(x, z + e)) / (2 * e), l = Math.hypot(a, 1, b); return [a / l, 1 / l, b / l] }
  const shoreAt = (x, z) => land.inside(x, z) ? grid(land.shore, x, z) : 60
  /** 0 parched, 1 soaked: rain, water near by, hollows. */
  const moisture = (x, z) => clamp(climate.rain * 0.55 + 0.5 * Math.exp(-shoreAt(x, z) / 26) + 0.3 * noise2(x / 130, z / 130, S + 80) - (climate.rain < 0.3 ? 0.05 : 0) - 0.0016 * Math.max(0, height(x, z)))
  /** Kelvin: the planet's own, colder uphill, a little warmer by water. */
  const temperature = (x, z) => w.planet.temperature - 0.035 * w.planet.gravity ** 0.5 * height(x, z) * 3 + 2 * noise2(x / 200, z / 200, S + 81)

  // ---------------------------------------------------------------- where to stand, and what to see
  const wetAt = (x, z) => { const l = land.charted(x, z); return l !== null && l > height(x, z) + 0.02 }
  const marks = [], islands = []
  const open = (x, z) => land.inside(x, z) && !wetAt(x, z) && slope(x, z) < 0.35
  const look = { green: climate.lush * 0.9, snow: climate.snow, crack: climate.glowing * 0.8 }
  for (const f of [...land.falls].sort((a, b) => (b.top - b.low) - (a.top - a.low)).slice(0, 6)) marks.push({ kind: 'fall', name: 'Waterfall', x: f.x, z: f.z, y: f.low, size: (f.top - f.low) * 3, dir: f.dir, w: f.w, top: f.top, low: f.low })
  /**
   * The best place to arrive. A picture needs ground at your feet for plants to stand on, one great thing to walk to, a gleam of water that leads there and does not
   * fill the frame, and layers of land behind. Three lines of sight are looked along, as wide as an upright phone sees.
   */
  function vantage(tries, from = null) {
    let best = null; const REACH = [4, 7, 11, 16, 24, 36, 52, 75, 110, 160, 230, 330, 470, 660, 860], SIDE = [-0.24, 0, 0.24]
    for (let t = 0; t < tries; t++) {
      const a = r.range(0, TAU), d = from ? r.range(20, 90) : r.range(0, land.sky ? 95 : half * 0.55), x = (from?.x ?? 0) + Math.cos(a) * d, z = (from?.z ?? 0) + Math.sin(a) * d; if (!open(x, z)) continue
      const eye = height(x, z) + 1.9, sl = slope(x, z), falls = marks.filter(m => m.kind === 'fall' && Math.hypot(m.x - x, m.z - z) < 150 && Math.hypot(m.x - x, m.z - z) > 16)
      for (let k = 0; k < 18; k++) {
        // Sixteen ways round, and straight at a waterfall if one is near.
        const f = k > 15 ? falls[k - 16] : null; if (k > 15 && !f) continue; const b = f ? Math.atan2(f.z - z, f.x - x) + (k & 1 ? 0.1 : -0.1) : k / 16 * TAU + 0.1; let wet = 0, floor = 0, lead = 0, wall = -1, up = -1, far = 0, folds = 0
        for (const s of SIDE) {
          const dx = Math.cos(b + s), dz = Math.sin(b + s); let top = -1, seen = 0
          for (const q of REACH) {
            const X = x + dx * q, Z = z + dz * q, l = land.charted(X, Z), g = height(X, Z), h = Math.max(g, l ?? -1e9), e = (h - eye) / q, W = l !== null && l > g + 0.02; if (q <= 24) wall = Math.max(wall, e)
            if (q <= 11) { if (W) wet++; else floor++ } else if (q <= 160 && e >= top - 0.015) { seen++; if (W) lead++ }
            if (e > top) { if (q > 60 && e > top + 0.02) folds++; top = e; if (s === 0) { up = e; far = q } }
          }
        }
        const m = marks.reduce((s, m) => { const mx = m.x - x, mz = m.z - z, l = Math.hypot(mx, mz), c = (mx * Math.cos(b) + mz * Math.sin(b)) / l; if (c < 0.955 || l < 18 || l > 330) return s; const face = m.dir ? -(m.dir[0] * mx + m.dir[1] * mz) / l : -1; return Math.max(s, m.dir ? (face < -0.2 ? 0 : Math.min(1, m.size / l * 2.2)) * 1.6 : Math.min(1, (m.size ?? 20) / l * 3)) }, 0)
        const score = floor * 0.34 - wet * 0.75 + (lead ? 1.5 - Math.abs(lead - 5) * 0.2 : 0) - Math.max(0, wall + 0.03) * 10 + (up > 0.08 && up < 0.42 ? 1.5 : up < 0.05 ? 0 : 0.4) + Math.min(4, folds) * 0.35 + (far > 200 ? 0.9 : far > 90 ? 0.4 : -0.6) + m * 1.9 - sl * 2.5 + clamp((eye - 4) / 14) * 0.7
        if (!best || score > best.score) best = { x, z, y: eye - 1.9, yaw: b, score }
      }
    }
    return best ?? { x: 0, z: 0, y: height(0, 0), yaw: 0, score: 0 }
  }
  const first = vantage(90), ahead = (d, side) => [first.x + Math.cos(first.yaw + side) * d, first.z + Math.sin(first.yaw + side) * d], spot = (d0, d1, wide, ok) => { for (let i = 0; i < 60; i++) { const [x, z] = ahead(r.range(d0, d1), r.range(-wide, wide)); if (land.inside(x, z) && ok(x, z)) return [x, z] } return null }
  const far = (x, z, d) => marks.every(m => Math.hypot(m.x - x, m.z - z) > d), g = w.planet.gravity, reef = climate.omen === 'reef', isles = land.sky || reef || g < 0.62 || (w.planet.carbide ?? 0) > 0.4, low = land.sky ? 5 : 0.5, tall = clamp(g ** -0.3, 0.8, 1.6), seed_ = () => r.int(1, 9999)
  /** Each kind of great stone: where it may stand, how large it is, and its mesh. */
  const GREAT = {
    arch(p, near) { const L = r.range(34, 70), a = first.yaw + Math.PI / 2 + r.range(-0.6, 0.6), A = [p[0] + Math.cos(a) * L / 2, 0, p[1] + Math.sin(a) * L / 2], B = [p[0] - Math.cos(a) * L / 2, 0, p[1] - Math.sin(a) * L / 2], h = L * r.range(0.45, 0.85), thick = L * r.range(0.085, 0.13), s = seed_(); A[1] = height(A[0], A[2]); B[1] = height(B[0], B[2]); if (Math.abs(A[1] - B[1]) > L * 0.5 || (land.sky && Math.min(A[1], B[1]) < 0)) return null; return { kind: 'arch', name: 'Stone arch', y: Math.min(A[1], B[1]), size: h, a: A, b: B, h, thick, mesh: () => archMesh(A, B, h, thick, { seed: s, ...look }) } },
    spires(p) { const R = r.range(12, 26), h = r.range(46, 100) * tall, s = seed_(); return { kind: 'spires', name: 'Needles', y: height(...p), size: h, r: R, h, mesh: () => spireMesh(p[0], p[1], R, h, height, { seed: s, ...look }) } },
    columns(p) { const R = r.range(15, 30), h = R * r.range(0.8, 1.7) * tall, s = seed_(); return { kind: 'columns', name: 'Giant columns', y: height(...p), size: h, r: R, h, mesh: () => columnMesh(p[0], p[1], R, h, height, { seed: s, ...look }) } },
    ring(p) { const R = r.range(15, 34) * tall, s = seed_(), yaw = first.yaw + Math.PI / 2 + r.range(-0.7, 0.7), t = R * r.range(0.13, 0.2), y = height(...p); return { kind: 'ring', name: 'Broken ring', y, size: R * 1.6, r: R, h: R * 1.6, mesh: () => ringMesh(p[0], y, p[1], R, t, yaw, { seed: s, ...look }) } },
    caps(p) { const R = r.range(8, 17), h = R * r.range(1.7, 2.8) * tall, s = seed_(); return { kind: 'caps', name: 'Capstones', y: height(...p), size: h, r: R * 1.6, h, mesh: () => capMesh(p[0], p[1], R, h, height, { seed: s, ...look }) } },
  }
  // One or two kinds to a world, so a world is known by them: the first framed by the view, the others a walk away.
  const T0 = { mesas: { arch: 3, caps: 3, spires: 1 }, dunes: { arch: 2, caps: 2, ring: 2 }, flows: { columns: 4, spires: 2, ring: 1 }, pillars: { columns: 4, arch: 1 }, karst: { spires: 2, arch: 3 }, craters: { ring: 3, spires: 2, caps: 1 }, floes: { spires: 3, ring: 2, columns: 1 }, isles: { arch: 2, caps: 2, columns: 2, spires: 1 }, skyisles: { ring: 3, spires: 2, arch: 1 } }[climate.form] ?? { arch: 1.5, spires: 1.5, columns: 1.5, ring: 1.2, caps: 1.5 }, kinds = [r.weighted(T0), r.weighted(T0)]
  /** Whether the upper half of a mark shows from where you arrive. */
  const shows = (x, z, y) => { const d = Math.hypot(x - first.x, z - first.z), e = (y - first.y - 1.9) / d; for (let q = 8; q < d - 8; q += 7) if ((height(first.x + (x - first.x) * q / d, first.z + (z - first.z) * q / d) - first.y - 1.9) / q > e) return false; return true }
  const side = r.sign(), clash = m => marks.some(q => Math.hypot(q.x - m.x, q.z - m.z) < ((q.r ?? 12) + (m.r ?? 20)) * 1.25)
  for (let n = 0, want = r.int(1, 3); n < want; n++) {
    let best = null
    for (let t = 0; t < (n ? 6 : 26); t++) {
      // The first stands a third in from one side, as large as makes a picture; the others are a walk away, off to the sides.
      const p = n ? spot(120 + n * 50, 250 + n * 70, 1.9, (x, z) => far(x, z, 65) && height(x, z) > low) : (() => { const q = ahead(r.range(48, 190), side * r.range(0.03, 0.17)); return land.inside(...q) && height(...q) > (kinds[0] === 'arch' && !land.sky ? -6 : low) ? q : null })(), m = p && GREAT[kinds[n % 2]](p); if (!m) continue
      m.x = p[0]; m.z = p[1]; const d = Math.hypot(m.x - first.x, m.z - first.z), tall = m.size / d; if (clash(m)) continue
      const good = n ? 1 : 1 - Math.abs(tall - 0.42) * 2 + (shows(m.x, m.z, m.y + m.size * 0.55) ? 0.8 : 0) - (d < (m.r ?? m.size * 0.6) + 22 ? 2 : 0); if (!best || good > best.good) best = { good, m }; if (n) break
    }
    if (best && best.good > -0.6) { if (!n) best.m.first = true; marks.push(best.m) }
  }
  if (isles) for (let i = 0, n = r.int(4, 7); i < n; i++) { const p = i < 3 && !land.sky ? ahead(130 + i * 70 + r.range(-20, 20), -side * (0.02 + i * 0.13) + r.range(-0.04, 0.04)) : spot(150, 420, 2.6, (x, z) => islands.every(q => Math.hypot(q.x - x, q.z - z) > q.r + 34)); if (!p) continue
    const R = r.range(9, 24) * (i ? 1 : 1.4), d = Math.hypot(p[0] - first.x, p[1] - first.z), y = Math.max(height(...p) + R * 1.7 + 8, first.y + d * r.range(0.27, 0.42) + R * 0.4), s = r.int(1, 9999), m = { kind: 'isle', name: 'Floating island', x: p[0], z: p[1], y, r: R, size: R * 1.4 }; let built; m.mesh = () => built ??= isleMesh(p[0], y, p[1], R, { seed: s, ...look }); marks.push(m); islands.push(m) }
  for (const p of land.pits) marks.push({ kind: p.kind, name: p.kind === 'crater' ? 'Crater' : 'Sinkhole', x: p.x, z: p.z, y: height(p.x, p.z), r: p.r, size: p.r * 0.4 })
  land.lakes.slice().sort((a, b) => b.area - a.area).slice(0, 2).forEach(l => marks.push({ kind: 'lake', name: climate.liquid.name, x: l.x, z: l.z, y: l.level, size: 6, r: Math.sqrt(l.area / Math.PI) }))

  // ---------------------------------------------------------------- trails: the easiest way from the arrival to what you see
  const trails = [], step = Math.max(2, Math.round(8 / cell)), T = Math.floor((N - 1) / step) + 1
  function walk(ax, az, bx, bz) {
    const n = (x, z) => clamp(Math.round((z + half) / cell / step), 0, T - 1) * T + clamp(Math.round((x + half) / cell / step), 0, T - 1), from = n(ax, az), to = n(bx, bz), cost = new Float32Array(T * T).fill(1e9), back = new Int32Array(T * T).fill(-1), gone = new Uint8Array(T * T), open = new Heap(); open.push(0, from); cost[from] = 0
    const hAt = k => H[Math.floor(k / T) * step * N + (k % T) * step], deep = k => { const q = Math.floor(k / T) * step * N + (k % T) * step; return land.level[q] > H[q] ? land.level[q] - H[q] : 0 }, d = step * cell
    while (open.size) {
      const k = open.pop(); if (k === to) break; if (gone[k]) continue; gone[k] = 1; const i = k % T, j = (k - i) / T
      for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) { if (!u && !v) continue; const I = i + u, J = j + v; if (I < 0 || J < 0 || I >= T || J >= T) continue; const q = J * T + I; if (gone[q]) continue; const L = d * Math.hypot(u, v), s = Math.abs(hAt(q) - hAt(k)) / L, c = cost[k] + L * (1 + 16 * s * s + (s > 0.7 ? 30 : 0) + (deep(q) > 0 ? 9 + deep(q) * 14 : 0) - 0.55 * Math.min(1, land.trail[J * step * N + I * step])) ; if (c < cost[q]) { cost[q] = c; back[q] = k; open.push(c + Math.hypot(I - to % T, J - Math.floor(to / T)) * d * 0.45, q) } }
    }
    const line = []; for (let k = to; k >= 0; k = back[k]) line.push({ x: land.at(k % T * step), z: land.at(Math.floor(k / T) * step) }); if (line.length < 3) return null; line.reverse(); line[0] = { x: ax, z: az }
    for (let n = 0; n < 5; n++) for (let i = 1; i < line.length - 1; i++) { line[i].x += (line[i - 1].x + line[i + 1].x - 2 * line[i].x) * 0.3; line[i].z += (line[i - 1].z + line[i + 1].z - 2 * line[i].z) * 0.3 }
    for (const p of line) p.y = height(p.x, p.z); for (let n = 0; n < 4; n++) for (let i = 1; i < line.length - 1; i++) line[i].y = (line[i - 1].y + line[i].y + line[i + 1].y) / 3
    const wide = 1.5; for (let i = 1; i < line.length; i++) { const a = line[i - 1], b = line[i], sunk = [0, 0.5, 1].some(t => { const x = mix(a.x, b.x, t), z = mix(a.z, b.z, t), l = land.water(x, z); return l !== null && l > height(x, z) }); land.along(a, b, 9, (k, d, t) => { const c = smooth(wide + cell * 0.75, wide * 0.3, d) * Math.min(1, 0.45 + i / 4); if (c > land.trail[k]) land.trail[k] = c; if (land.level[k] > H[k]) { if (sunk && land.level[k] - H[k] < 0.7) H[k] = Math.max(H[k], mix(H[k], land.level[k] + 0.16, smooth(3, 1.4, d))) } /* through shallows it goes on a low bank, and a pool beside a dry path is left as it lies */ else { let shore = -1e9; for (let v = -2; v < 3; v++) for (let u = -2; u < 3; u++) { const q = k + v * N + u; if (land.level[q] > H[q]) shore = Math.max(shore, land.level[q]) } H[k] = Math.max(mix(H[k], mix(a.y, b.y, t), 0.55 * smooth(8, 1.5, d)), Math.min(H[k], shore + 0.15)) } }) } trails.push(line); return line
  }
  for (const m of marks.filter(m => m.kind !== 'isle').sort((a, b) => !!b.first - !!a.first || Math.hypot(a.x - first.x, a.z - first.z) - Math.hypot(b.x - first.x, b.z - first.z)).slice(0, 4)) if (land.inside(m.x, m.z) && Math.hypot(m.x, m.z) < half * 0.85) walk(first.x, first.z, m.x, m.z)
  land.slopes()

  const spawn = { ...first, y: height(first.x, first.z) }, cast = castSpecies(w, climate, seed, { variety, places: written ? biomesOf(w) : null, earth }), clearings = [{ x: spawn.x + Math.cos(spawn.yaw) * 7, z: spawn.z + Math.sin(spawn.yaw) * 7, r: 17 }, ...marks.filter(m => ['spires', 'columns', 'caps', 'ring'].includes(m.kind)).map(m => ({ x: m.x, z: m.z, r: m.r * 1.5 }))]
  const life = createLife({ land, height, slope, moisture, shoreAt, species: cast.list, lush: climate.lush, seed, clearings, islands, home: spawn })
  // The oldest tree of all, and the greatest stone: the same kinds as the rest, many times the size, beside the way.
  const elders = []
  const elder = (kind, d0, d1, wide, size, name) => { const q = cast.list.find(kind), at = () => { for (let i = 0; i < 50; i++) { const [x, z] = ahead(r.range(d0, d1), -side * r.range(...wide)); if (land.inside(x, z) && fits(x, z)) return [x, z] } return null }, fits = (x, z) => open(x, z) && far(x, z, 30) && land.grid(land.trail, x, z) < 0.05 && height(x, z) > 0.6, p = q && at(); if (!p) return; const k = size / q.height * q.scale, y = height(...p) - q.foot * k * 0.4; elders.push({ x: p[0], z: p[1], y, yaw: r.range(0, TAU), scale: +k.toFixed(3), species: q.id, r: q.radius * size / q.height, foot: q.foot * size / q.height, tilt: [0, 0], vary: r.next(), age: 1 }); marks.push({ kind: q.layer === 3 ? 'great stone' : 'elder', name, x: p[0], z: p[1], y, size }) }
  elder(q => q.role === 'canopy', 30, 74, [0.13, 0.42], mix(20, 34, r.next()) * clamp(w.height, 0.8, 1.4), 'Elder tree'); elder(q => q.layer === 3, 20, 48, [-0.62, -0.3], mix(4, 9, r.next()), 'Great stone')
  // The foreground: plants of the clearing on both sides of where you look, close enough to see how they are made, never on the path or in your face.
  // The strangest of the cast stand in front.
  const strangest = list => { const top = list.filter(q => q.alien > 2); return top.length ? top : list }, herbs = strangest(cast.list.filter(q => q.layer === 2 && q.role !== 'shore')), shrubs = strangest(cast.list.filter(q => q.layer === 1 && q.role !== 'shore')), reeds = strangest(cast.list.filter(q => q.role === 'shore')), staged = []
  // They stand in clusters round a stone, not in a row: one near on the side with room, one across the way a little further, and so on back into the picture. Biggest in the middle, small at the rim.
  const boulders = cast.list.filter(q => q.layer === 3), put = (q, x, z, tall, gap) => {
    const l = land.water(x, z), h = height(x, z), f = tall / q.height, R = q.radius * f; if ((l !== null && l - h > (q.role === 'shore' ? 0.35 : 0.03)) || slope(x, z) > 0.7 || (land.inside(x, z) && land.grid(land.trail, x, z) > 0.58)) return false
    const dx = x - first.x, dz = z - first.z, d = Math.hypot(dx, dz), across = Math.abs(-dx * Math.sin(first.yaw) + dz * Math.cos(first.yaw)); if (d < 2.4 + R || across < 0.5 + R * 0.6) return false // the way ahead stays open
    if (staged.some(p => Math.hypot(p.x - x, p.z - z) < (p.r + R) * gap)) return false
    staged.push({ x, z, y: h - 0.03 - q.foot * f * (q.layer === 3 ? 0.35 : 0.4), yaw: r.range(0, TAU), scale: +(q.scale * f).toFixed(3), species: q.id, r: R, foot: q.foot * f, tilt: [0, 0], vary: r.next(), age: 1, staged: true }); return true
  }
  for (const [i, [d, a]] of [[3.7, 0.29], [5.4, -0.27], [8, 0.25], [11, -0.24], [6, 0.72], [7, -0.8], [15, 0.2]].entries()) {
    const [cx, cz] = ahead(d + r.range(-0.3, 0.4), a * side), l = land.water(cx, cz), wade = l !== null && l - height(cx, cz) > -0.12 && reeds.length, small = wade ? reeds.filter(q => q.layer === 2).concat(reeds).slice(0, 2) : herbs, near = i ? 1 : 0.75; if (!small.length) continue
    if (boulders.length && !wade) put(boulders[(i + (side > 0 ? 1 : 0)) % boulders.length], cx, cz, r.range(0.55, 1.05) * near * (d > 7 ? 1.5 : 1), 0.7)
    const hearts = wade ? small : shrubs; if (hearts.length && i !== 0) for (let t = 0; t < 8; t++) { const b = r.range(0, TAU), q = hearts[i % hearts.length], w = r.range(0.6, 1.2) * (d > 7 ? 1.3 : 1); if (put(q, cx + Math.cos(b) * w, cz + Math.sin(b) * w, Math.min(q.height, r.range(1, 1.5) * (d > 7 ? 1.4 : 1)), 0.7)) break }
    // Two kinds to a cluster, one of them common to all, so the clusters belong together.
    const two = [small[0], small[(1 + i) % small.length]]; for (let t = 0, n = 0; t < 40 && n < (d > 9 ? 5 : 7); t++) { const w = 0.35 + 1.45 * r.next() ** 0.8, b = r.range(0, TAU), q = two[r.chance(0.6) ? 0 : 1]; if (put(q, cx + Math.cos(b) * w, cz + Math.sin(b) * w, Math.min(q.height * 1.15, 1) * r.range(0.85, 1.1) * (1.1 - w * 0.38) * near, 0.55)) n++ }
  }
  elders.push(...staged)
  // A way out: a door that stands on a trail, a short walk from the first view, and leads to the next world.
  const door = (() => { const line = trails[1] ?? trails[0]; if (!line) return null; for (const f of [0.55, 0.4, 0.7, 0.3, 0.85]) { const i = Math.round(f * (line.length - 1)), p = line[i], q = line[Math.max(0, i - 1)]; if (!p || Math.hypot(p.x - spawn.x, p.z - spawn.z) < 34 || wetAt(p.x, p.z) || slope(p.x, p.z) > 0.45 || !far(p.x, p.z, 16)) continue; return { x: p.x, z: p.z, y: height(p.x, p.z), yaw: Math.atan2(q.z - p.z, q.x - p.x), to: 1 + Math.floor(new Rng('door:' + seed).next() * 99999) } } return null })()
  // The sky's own wonder hangs over the first view, on the side the landmark leaves free.
  for (const m of climate.moons) if (m.ahead) m.azimuth = spawn.yaw - side * 0.13 * m.ahead; if (climate.rings?.ahead) climate.rings.azimuth = spawn.yaw
  // Groves on the floating islands, set on their upper side.
  for (const m of islands) { const s = m.mesh(), q = new Rng(`grove:${seed}:${Math.round(m.x)}`), n = Math.round(m.r * 0.8); for (let i = 0; i < n; i++) { const a = q.range(0, TAU), d = m.r * 0.72 * Math.sqrt(q.next()), tall = i < n * 0.45, k = q.pick(cast.list.filter(c => c.layer === (tall ? 0 : 1) && c.role !== 'shore')), f = q.range(0.45, 0.8), x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; elders.push({ x, z, y: s.top(x, z) - 0.15 - k.foot * 0.5, yaw: q.range(0, TAU), scale: k.scale * f, species: k.id, r: k.radius * f, foot: k.foot * f, tilt: [0, 0], vary: q.next(), age: 0.6, isle: true }) } }

  // ---------------------------------------------------------------- the ground's cover
  const rooted = elders.filter(e => !e.isle)
  /** Where small things gather, 0..1 (life.gather), the staged clusters and the elders among them. */
  function gather(x, z) { let g = life.gather(x, z); const t = land.inside(x, z) ? grid(land.trail, x, z) : 0; for (const e of rooted) { const d = Math.hypot(e.x - x, e.z - z); if (d < e.foot * 1.6 + 2) g = Math.max(g, ring(Math.max(0.15, e.foot), d) * (1 - smooth(0.3, 0.75, t))) } return g }
  const shadeFar = a => 1 - 0.5 * smooth(0.4, 0.7, a) * climate.lush
  /** What the ground is made of at a point: [rock, green, sand, snow, wet, trail, cracks, light], 0..1 each; what is left over is bare soil. */
  function ground(x, z, h = height(x, z), sl = slope(x, z), fine = true) {
    const sh = shoreAt(x, z), n = 0.6 * noise2(x / 67, z / 67, S + 90) + 0.35 * noise2(x / 21, z / 21, S + 92), rock = smooth(0.5, 0.95, sl + n * 0.16), water = land.under(x, z), above = water === null ? 99 : h - water, trail = land.inside(x, z) ? grid(land.trail, x, z) : 0
    const beach = climate.liquid && !land.sky ? smooth(0.6, 0.1, above + n * 0.2) * smooth(6.5, 1.5, sh + n * 4) * (1 - rock) * (1 - 0.85 * smooth(0.1, 0.5, trail)) : 0, dune = climate.form === 'dunes' || (climate.lush < 0.4 && climate.form !== 'flows') ? 0.75 * smooth(0.45, -0.1, n) * (1 - rock) : 0
    const wet = water === null ? 0 : smooth(1.1, 0.05, above + n * 0.25) * smooth(11, 3, sh + n * 5) * (1 - 0.6 * smooth(0.1, 0.5, trail)), lushHere = climate.lush * smooth(0.12, 0.5, moisture(x, z) + n * 0.12), green = clamp(lushHere * 1.45) * (1 - smooth(0.42, 0.85, sl + n * 0.1)) * (1 - beach) * (1 - 0.85 * trail)
    const snow = climate.snow * smooth(1.05, 0.55, sl) * smooth(-0.55, 0.15, n + (h - 10) / 90) * (1 - trail * 0.5) * (above < 0.4 && !climate.liquid?.frozen ? 0 : 1), crack = climate.glowing * (climate.liquid?.kind === 'lava' ? clamp(0.35 + smooth(26, 0, sh)) : 0.5) * smooth(-0.3, 0.4, noise2(x / 90, z / 90, S + 91))
    return [rock, green, Math.max(beach, dune), snow, wet, trail, crack, fine ? mix(0.42, 1, life.light(x, z)) : shadeFar(life.stand(x, z))]
  }
  /** One word for a place. */
  function biome(x, z) {
    const h = height(x, z), sl = slope(x, z), l = land.water(x, z); if (l !== null && l - h > 0.6) return 'deep'; if (l !== null && h - l < 0.5 && shoreAt(x, z) < 6) return 'shore'
    const g = ground(x, z, h, sl, false); if (g[5] > 0.5) return 'trail'; if (g[0] > 0.6) return 'cliff'; if (g[3] > 0.6) return 'snow'; const m = moisture(x, z), a = life.stand(x, z)
    return m > 0.72 && sl < 0.15 && shoreAt(x, z) < 16 ? 'marsh' : climate.lush < 0.3 ? (a > 0.3 ? 'scrub' : 'barren') : a > 0.62 ? 'forest' : a > 0.32 ? 'grove' : m < 0.22 ? 'scrub' : 'meadow'
  }

  /** What stands in a square, as rows of ROW numbers. layers: which of trees 0, understorey 1, herbs 2, stones 3. */
  function instances(x0, z0, x1, z1, layers = [0, 1, 2, 3]) {
    const rows = []; const put = p => rows.push(p.x, p.y, p.z, p.yaw, p.scale, p.tilt[0], p.tilt[1], p.species, p.age, p.vary)
    for (const L of layers) for (const p of life.within(L, x0, z0, x1, z1)) if (!elders.some(e => !e.isle && Math.hypot(e.x - p.x, e.z - p.z) < Math.max(e.foot * 2.2, e.r * (L === 0 ? 0.8 : 0)) + p.foot)) put(p)
    for (const e of elders) if (layers.includes(cast.list[e.species].layer) && e.x >= x0 && e.x < x1 && e.z >= z0 && e.z < z1) put(e)
    return new Float32Array(rows)
  }
  /**
   * chunk(cx, cz, level) -> one square of land, CHUNK * 2^level metres a side, from (cx, cz) times that side. The same numbers whatever was asked before.
   * { cx, cz, level, size, x0, z0, quads, heights, normals, ground, extra, water, instances, count }. heights are (quads + 1)^2, row by row along z.
   * ground and extra are the eight numbers of plan.ground() as bytes. water is null or { quads, level, depth, flow }.
   */
  function chunk(cx, cz, lev = 0, { plants = true, quads: Q = QUADS } = {}) {
    const span = CHUNK * 2 ** lev, x0 = cx * span, z0 = cz * span, s = span / Q, n = Q + 1, b = n + 2, G = new Float32Array(b * b), heights = new Float32Array(n * n), normals = new Float32Array(n * n * 3), g = new Uint8Array(n * n * 4), e = new Uint8Array(n * n * 4)
    for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) G[j * b + i] = height(x0 + (i - 1) * s, z0 + (j - 1) * s)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, q = (j + 1) * b + i + 1, h = heights[k] = G[q], a = (G[q - 1] - G[q + 1]) / (2 * s), c = (G[q - b] - G[q + b]) / (2 * s), l = Math.hypot(a, 1, c); normals[k * 3] = a / l; normals[k * 3 + 1] = 1 / l; normals[k * 3 + 2] = c / l
      const w = ground(x0 + i * s, z0 + j * s, h, Math.hypot(a, c), lev < 3); for (let c = 0; c < 4; c++) { g[k * 4 + c] = Math.round(clamp(w[c]) * 255); e[k * 4 + c] = Math.round(clamp(w[c + 4]) * 255) }
    }
    const rows = plants ? instances(x0, z0, x0 + span, z0 + span, lev < 2 ? [0, 1, 2, 3] : lev < 3 ? [0, 1, 3] : [0, 3]) : new Float32Array(0)
    return { cx, cz, level: lev, size: span, x0, z0, quads: Q, heights, normals, ground: g, extra: e, water: climate.liquid ? waterOf(x0, z0, span, G, b, s, Q, lev ? 2 : 1) : null, instances: rows, count: rows.length / ROW }
  }
  /** wide: how many of the land's quads one of the water's covers. */
  function waterOf(x0, z0, span, G, b, s, Q, wide = 2) {
    const q = Q / wide, n = q + 1, t = span / q, level = new Float32Array(n * n), depth = new Float32Array(n * n), flow = new Float32Array(n * n * 2); let any = false
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = j * n + i, x = x0 + i * t, z = z0 + j * t, l = land.water(x, z), h = G[(j * wide + 1) * b + i * wide + 1]; level[k] = l === null ? NaN : l; depth[k] = l === null ? -9 : l - h;
      // Beyond the map of the water its table goes on: near the shore the surface runs out under the land and does not stop at a line.
      if (l === null) { const t = land.under(x, z); if (t !== null) { level[k] = t; depth[k] = Math.min(-0.05 - 0.09 * shoreAt(x, z), t - h) } } if (depth[k] > -0.1) any = true; if (land.inside(x, z)) { const c = land.idx(x, z); flow[k * 2] = land.flow[c * 2]; flow[k * 2 + 1] = land.flow[c * 2 + 1] } }
    return any ? { quads: q, level, depth, flow } : null
  }

  // A name to call it by.
  const syl = ['ae', 'or', 'ith', 'va', 'lu', 'ka', 'en', 'os', 'my', 'ta', 'ri', 'no', 'sha', 'el', 'du', 'zi', 'mar', 'qua', 'th', 'ul'], nr = new Rng('name:' + seed), name = Array.from({ length: nr.int(2, 3) }, () => nr.pick(syl)).join('').replace(/^./, c => c.toUpperCase()).replace(/(.)\1\1/g, '$1$1') + nr.pick(['', '', ' Minor', ' Prime', ' II', ' IV', 's Rest'])
  return {
    /** What makes this plan again, for a worker. */ kit: { seed, planet, size, detail, variety },
    seed, name, about: scene.about, why: pigment ?? scene.why, omen: climate.omen ?? null, size: land.size, cell, planet: w.planet, world: w, climate, land, height, slope, normal, moisture, temperature, ground, biome, water: land.water, trail: (x, z) => land.inside(x, z) ? grid(land.trail, x, z) : 0, light: life.light, stand: life.stand, gather, life,
    species: cast.list, tag: cast.tag, landmarks: marks, islands, elders, trails, rivers: land.rivers, lakes: land.lakes, falls: land.falls, door, spawn, view: vantage, instances, chunk, layers: LAYERS,
    /** For rootNetwork and colliders: big stones near a place. */ rocks: [],
  }
}

/**
 * chunkMesh(chunk, { west, east, north, south }) -> { position, normal, ground, extra, index, triangles }, ready to draw. Each side takes the
 * level of the chunk beyond it: where that is coarser, this side's points move onto the coarser one's straight edge, so no crack opens.
 */
export function chunkMesh(c, beside = {}) {
  const n = c.quads + 1, s = c.size / c.quads, position = new Float32Array(n * n * 3), normal = c.normals.slice(), index = new (n * n > 65535 ? Uint32Array : Uint16Array)(c.quads * c.quads * 6)
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { position[k * 3] = c.x0 + i * s; position[k * 3 + 1] = c.heights[k]; position[k * 3 + 2] = c.z0 + j * s }
  stitch(c, beside, position, normal)
  for (let j = 0, t = 0; j < c.quads; j++) for (let i = 0; i < c.quads; i++) { const a = j * n + i, b = a + 1, d = a + n, e = d + 1; if ((i + j) & 1) { index[t++] = a; index[t++] = d; index[t++] = b; index[t++] = b; index[t++] = d; index[t++] = e } else { index[t++] = a; index[t++] = d; index[t++] = e; index[t++] = a; index[t++] = e; index[t++] = b } }
  return { position, normal, ground: c.ground, extra: c.extra, index, triangles: index.length / 3 }
}
/** Moves a chunk's edge points onto its coarser neighbours' edges, in finished arrays. Sides left out, or finer, keep the chunk's own points. */
export function stitch(c, beside, position, normal) {
  const Q = c.quads, n = Q + 1
  for (const [side, at] of [['west', i => i * n], ['east', i => i * n + Q], ['north', i => i], ['south', i => Q * n + i]]) {
    const d = Math.max(0, (beside[side] ?? c.level) - c.level), m = Math.min(Q, 2 ** d)
    for (let i = 0; i <= Q; i++) { const a = Math.floor(i / m) * m, b = Math.min(Q, a + m), t = b > a ? (i - a) / (b - a) : 0, k = at(i), p = at(a), q = at(b); position[k * 3 + 1] = t ? c.heights[p] + (c.heights[q] - c.heights[p]) * t : c.heights[k]; for (let e = 0; e < 3; e++) normal[k * 3 + e] = t ? c.normals[p * 3 + e] * (1 - t) + c.normals[q * 3 + e] * t : c.normals[k * 3 + e] }
  }
}
/** The water of a chunk as a mesh: only the quads some water reaches. Null when it is dry. */
export function waterMesh(c) {
  const w = c.water; if (!w) return null; const n = w.quads + 1, s = c.size / w.quads, at = new Int32Array(n * n).fill(-1), position = [], data = [], index = []
  const add = (k, y) => { if (at[k] < 0) { at[k] = position.length / 3; const i = k % n, j = (k - i) / n; position.push(c.x0 + i * s, Number.isNaN(w.level[k]) ? y : w.level[k], c.z0 + j * s); data.push(Math.max(-0.5, w.depth[k]), w.flow[k * 2], w.flow[k * 2 + 1]) } return at[k] }
  for (let j = 0; j < w.quads; j++) for (let i = 0; i < w.quads; i++) { const q = [j * n + i, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1]; if (!q.some(k => w.depth[k] > -0.5)) continue; const l = q.map(k => w.level[k]).filter(v => !Number.isNaN(v)), y = Math.min(...l); if (Math.max(...l) - y > 1.4) continue // a river's step: waterfalls draw the water there
    const [a, b, d, e] = q.map(k => add(k, y)); index.push(a, d, b, b, d, e) }
  return index.length ? { position: new Float32Array(position), data: new Float32Array(data), index: new Uint32Array(index), triangles: index.length / 3 } : null
}
