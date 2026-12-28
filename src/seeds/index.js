// A seed for every plant: a small precious thing that looks like where it came from, and grows back into exactly that plant.
//
//   seedOf(genome)                     -> the seed, small JSON: { kind: 'seed', body, plant, size, rarity }
//   growSeed(seed or genome, { stage }) -> mesh data, the shape grow() gives, so createPlant() and createField() take it
//   seedCode(genome), readSeed(text)   -> its code, and back                      handover(plant, seed) -> where the plant takes over
//
// No three.js here: runs in node, in workers and in the browser. src/three/seeds.js wraps it for a scene.
import '../families/index.js'
import { createLineage, rarityOf, TIERS } from '../engines/lineage.js'
import { Rng } from '../core/rng.js'
import { lighten } from '../core/budget.js'
import { grow } from '../grow.js'
import { resolve } from '../genome.js'
import { pose, riseFlags, rootless } from '../motion.js'
import { FAMILIES } from '../families/registry.js'
import { rootOf } from '../families/editions.js'
import { BODIES } from './bodies.js'
import { clamp, FINISH, gem, mad, metal, mix, TIER_LIGHT, turned } from './kit.js'
import { SEED_BODIES, seedBody } from './choose.js'
import { PART, poseSeed, wake } from './sprout.js'
import { joined, ROUTES, routeOf, youngAt, youngOf } from './young.js'
export { SEED_BODIES, seedBody, seedOdds } from './choose.js'
export { readSeed, seedCode } from './code.js'
export { poseSeed } from './sprout.js'
export { routeOf, youngAt, youngOf } from './young.js'

/** Remember the last few answers of f by a key. */
const recent = (f, most) => { const kept = new Map(); return (key, ...a) => { if (kept.has(key)) { const v = kept.get(key); kept.delete(key); kept.set(key, v); return v } const v = f(...a); kept.set(key, v); if (kept.size > most) kept.delete(kept.keys().next().value); return v } }
/** As a lineage would rate it, found in the wild. Named and grammar plants show no heritable traits: only their shape counts. */
const rareOf = /* @__PURE__ */ recent(genome => { let wild = { genome, traits: [] }; try { wild = createLineage().found(genome) } catch {} const { tier, name, score } = rarityOf(wild); return { tier, name, score } }, 400)

/**
 * seedOf(genome, { rarity, body }) -> the seed as small JSON. rarity: what a lineage says of this plant (lineage.rarity(id)), or a tier
 * 0..5; left out it is measured, which grows the plant coarsely once (tens of ms). body: one of SEED_BODIES, if the plant's own will not do.
 */
export function seedOf(genome, { rarity = null, body = null } = {}) {
  if (genome.kind === 'seed') return genome
  if (body && !SEED_BODIES[body]) throw new Error(`Unknown seed body "${body}". Known: ${Object.keys(SEED_BODIES).join(', ')}`)
  const plant = resolve(genome), t = rarity === null ? rareOf(JSON.stringify([plant.family, plant.seed, plant.genes, plant.form, plant.stem, plant.cover, plant.tip, plant.height, plant.palette, plant.hybrid]), plant) : typeof rarity === 'number' ? { tier: rarity } : rarity, tier = Math.round(clamp(t.tier, 0, TIERS.length - 1)), r = new Rng(`seed:${plant.family}:${plant.seed}`).fork('size')
  return { kind: 'seed', body: body ?? seedBody(plant), plant, size: +(0.05 * plant.height ** 0.28 * r.range(0.85, 1.15)).toFixed(4), rarity: { tier, name: TIERS[tier].name, ...(t.score === undefined ? {} : { score: t.score }) } }
}

/** Genes that move a whole plant about, or build things a seed has no room for. */
const PINNED = { breath: 0, beat: 0, wave: 0, whole: 0, shrink: 0, coil: 0, shut: 0, duck: 0, sink: 0, bristle: 0, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, thorns: 0, barbs: 0, hooks: 0, plating: 0, sharpness: 0, fruit: 0, stage: 0.4, fallen: 0, fall: 0, deep: 0, holeCount: 0, nestDepth: 0, epibiont: 0, square: 0, facets: 0, angles: 0, steps: 0, alien: 0, xray: 0 }

/** The parent, coarse and light, for the likeness on or in its seed. */
const likeness = /* @__PURE__ */ recent((plant, triangles) => { const d = grow({ ...plant, genes: { ...plant.genes, holeCount: 0, fallen: 0, fall: 0 } }, { detail: 0.12 }); return { mini: lighten(d, triangles), relief: relief(d) } }, 24)
/** Its crown seen from the front, as a height field: (x, y) in -1..1 -> 0..1. */
function relief(d) {
  const n = 72, Z = new Float32Array(n * n).fill(-1e9), P = d.position, w = Math.max(d.max[0] - d.min[0], 1e-6), h = d.max[1] - Math.max(0, d.min[1]), half = Math.max(w / 2, Math.min(h, w * 1.7) / 2) * 1.04, cx = (d.max[0] + d.min[0]) / 2, cy = d.max[1] - Math.min(h, half * 2) / 2, depth = d.max[2] - d.min[2] || 1
  const X = i => (P[i * 3] - cx) / half * n / 2 + n / 2, Y = i => (P[i * 3 + 1] - cy) / half * n / 2 + n / 2
  for (let t = 0; t < d.index.length; t += 3) {
    const a = d.index[t], b = d.index[t + 1], c = d.index[t + 2], ax = X(a), ay = Y(a), bx = X(b), by = Y(b), ex = X(c), ey = Y(c), area = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax), z = (P[a * 3 + 2] + P[b * 3 + 2] + P[c * 3 + 2]) / 3, k = Math.abs(area) < 1e-9 ? 0 : 1 / area
    const x0 = Math.max(0, Math.floor(Math.min(ax, bx, ex))), x1 = Math.min(n - 1, Math.ceil(Math.max(ax, bx, ex))), y0 = Math.max(0, Math.floor(Math.min(ay, by, ey))), y1 = Math.min(n - 1, Math.ceil(Math.max(ay, by, ey)))
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((bx - x) * (ey - y) - (by - y) * (ex - x)) * k, v = ((ex - x) * (ay - y) - (ey - y) * (ax - x)) * k; if (k && u >= -0.15 && v >= -0.15 && u + v <= 1.15 && z > Z[y * n + x]) Z[y * n + x] = z }
  }
  let H = Float32Array.from(Z, z => z < -1e8 ? 0 : 0.5 + 0.5 * (z - d.min[2]) / depth)
  for (let k = 0; k < 1; k++) H = H.map((v, i) => { const x = i % n, y = (i / n) | 0; let s = v * 2, w = 2; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = x + a, q = y + b; if (p >= 0 && q >= 0 && p < n && q < n) { s += H[q * n + p]; w++ } } return s / w })
  return (x, y) => { const f = (x + 1) / 2 * n - 0.5, g = (y + 1) / 2 * n - 0.5, i = Math.floor(f), j = Math.floor(g), u = f - i, v = g - j, at = (a, b) => a < 0 || b < 0 || a >= n || b >= n ? 0 : H[b * n + a]; return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v) }
}

/**
 * growSeed(seed or genome, { detail, stage, time, form }) -> mesh data, standing on y = 0, seed.size across.
 * detail: 1 in the hand, 0.5 on the ground beside you, 0.2 further off.
 * stage: left out, a seed as it lies. 0..1 one that can germinate, at that stage (poseSeed() moves it to any other); 1..2 the remains withering.
 * form: 'scatter' a light one, under 400 triangles, for the ground, bags and projectiles, by the thousand.
 */
export function growSeed(any, { detail = 1, stage = null, time = 0, form = 'hero' } = {}) {
  const seed = seedOf(any), { plant, size: S } = seed, lite = form === 'scatter', tier = seed.rarity.tier, key = JSON.stringify(plant), known = lite ? null : likeness(key + (detail > 0.6), plant, detail > 0.6 ? 2600 : 900), info = { whole: seed.body === 'twins', moves: [], centre: [0, S / 2, 0], low: 0, sink: { drill: 0.95, geode: 0.3, slime: 0.05, magnet: 0.35 }[seed.body] ?? 0.2 }
  let s, built = 0, part = null
  const build = (ctx, m) => {
    const parts = [], tag = (from, p) => parts.push([from, p]), k0 = S / 2.8
    m.at({ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, k0).bind(0, 0.3).flex(0).glow()
    ctx.height = S; s = {
      m, ctx, pal: ctx.pal, r: ctx.fork('seed:' + seed.body).rng, tier, lite, lit: 0.55 + 0.45 * ctx.lit + tier * 0.05, phase: 0.3, mini: known?.mini, likeness: known?.relief, core: 0, metres: p => [p[0] * k0, p[1] * k0, p[2] * k0],
      k: (n, lo = 3) => lite ? lo : ctx.k(n, lo), sides: n => lite ? 3 : ctx.sides(n), count: n => lite ? Math.min(3, n) : ctx.count(n),
      hull: () => tag(m.n, PART.SHELL), loose: () => tag(m.n, PART.TRIM), embryo: from => parts.push([from, PART.EMBRYO, m.n]), move: (from, q) => info.moves.push({ from, to: m.n, ...q }),
      stone: (p, d, z) => { metal(s); turned(m, p, d, z, [[1.15, 0], [1.2, 0.3], [0.95, 0.5]], { sides: 8 }); m.ink(TIER_LIGHT[tier]).skin(0.7, 1, 0.3).glow(TIER_LIGHT[tier], 1); gem(m, mad(p, d, z * 0.35), d, z * 0.86) },
    }
    s.finish = FINISH[s.r.weighted({ lacquer: 3, horn: 2, metal: 2, stone: 1, porcelain: 1.4, jade: 1.4, nacre: 0.8 })]
    BODIES[seed.body](s); built = m.n
    // Sized by what it is, not by what hangs in the air round it, and set down on the ground.
    const P = m.posA, n = s.core || m.n, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { const a = i % 3; lo[a] = Math.min(lo[a], P[i]); hi[a] = Math.max(hi[a], P[i]) }
    const k = S / Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]); let low = lo[1]; for (let i = 0; i < m.n; i++) low = Math.min(low, P[i * 3 + 1])
    for (let i = 0; i < m.n; i++) { P[i * 3] *= k; P[i * 3 + 1] = (P[i * 3 + 1] - low) * k; P[i * 3 + 2] *= k; m.bindA[i * 4 + 2] *= k; m.rootA[i * 7 + 1] = -low * k }
    for (const q of info.moves) q.o = [q.o[0] * k0 * k, (q.o[1] * k0 - low) * k, q.o[2] * k0 * k]
    part = i => { let p = PART.TRIM; if (i < built) { for (const [from, q, to] of parts) if (i >= from && (to === undefined || i < to)) p = q } return p }
    m.at().flex(0).glow()
  }
  const d = grow({ ...plant, height: S, genes: { ...plant.genes, ...PINNED, ...(lite ? { molten: 0, frost: 0, crystal: 0, bubbly: 0, wet: 0, turing: 0 } : { crystal: (plant.genes.crystal || 0) * 0.6, bubbly: (plant.genes.bubbly || 0) * 0.5 }), throb: seed.body === 'egg' ? 0.5 : 0, signal: plant.genes.signal || 0.3 } }, { detail: lite ? 0.2 : detail, build })
  // Nothing on a seed grows, sheds or rides: it is one body about its middle, and only threads and flames stir.
  const mid = d.box ? Math.round(d.height / 2 / d.box * 32767) : 0; d.ride.fill(0); for (let i = 0; i < d.count; i++) { d.root[i * 4] = d.root[i * 4 + 2] = 0; d.root[i * 4 + 1] = mid; d.root[i * 4 + 3] = 16512; d.rise[i * 4] = d.rise[i * 4 + 1] = d.rise[i * 4 + 2] = 0; d.rise[i * 4 + 3] = 1; d.bind[i * 4] = 0 }
  // Its middle is the kernel's, not that of wings or tails.
  info.part = Uint8Array.from({ length: d.count }, (_, i) => part(i)); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < d.count; i++) if (info.part[i] === PART.SHELL) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], d.position[i * 3 + k]); hi[k] = Math.max(hi[k], d.position[i * 3 + k]) }
  if (lo[1] < 1e8) { info.centre = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2); info.low = lo[1]; info.wide = Math.max(hi[0] - lo[0], hi[2] - lo[2]) }
  const name = { common: `${plant.name.common} seed`, latin: plant.name.latin }; d.genome = { ...d.genome, name }; d.seed = seed; d.skeleton = null
  if (lite) { let l = d; for (let aim = 380; l.triangles > 395 && aim > 100; aim -= 60) l = lighten(d, aim); return Object.assign(l, { genome: d.genome, seed }) }
  if (stage === null) { d.sprout = { ready: false, base: d.position.slice(), baseN: d.normal.slice(), moves: info.moves, centre: info.centre }; return time ? poseSeed(d, { time }) : d }
  const r = new Rng(`seed:${rootOf(plant.family)}:${plant.seed}`).fork('sprout'), pal = s.pal, out = Object.assign(wake(d, info, { pal, S, rng: r, style: { roots: ROUTES[routeOf(plant)].roots, tall: S * r.range(1.35, 1.8) } }), { genome: d.genome, seed })
  poseSeed(out, { stage: 1 }); const all = [d.min, d.max].map(x => [...x]); for (let i = 0; i < out.count * 3; i++) { const v = out.position[i], k = i % 3; if (v < all[0][k]) all[0][k] = v; if (v > all[1][k]) all[1][k] = v } out.min = all[0]; out.max = all[1]
  return poseSeed(out, { stage, time })
}

/**
 * Where the real plant takes over from the sprout. plant: mesh data from grow(seed.plant), sprout: mesh data from growSeed(seed, { stage }).
 * -> { age, scale, at, then(t) }: at stage 1 show the plant at that age and scale, at `at` from the seed's foot, and it stands exactly as
 * tall as the sprout did. then(0..1) -> { age, scale, at } from there to the grown plant in its own size.
 */
export function handover(plant, sprout, { age = 0.36 } = {}) {
  const who = plant.genome.genes, P = pose(plant, { age, time: 0 }); let lo = 1e9, hi = -1e9
  for (let i = 0; i < plant.count; i++) { if (riseFlags(plant.rise[i * 4 + 3]).birth * 0.82 + 0.02 > age) continue; const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y }
  if (hi <= 0 || hi < lo) { lo = 0; hi = Math.max(1e-3, plant.height * age) }
  const floats = rootless(who) || lo > plant.height * 0.02, foot = floats ? lo : 0, tall = sprout.sprout.tall + sprout.sprout.S * 0.02, scale = tall / Math.max(1e-6, hi - foot), at0 = -foot * scale
  return { age, scale, at: [0, at0, 0], height: tall, then(t) { const u = clamp(t), e = u * u * (3 - 2 * u); return { age: mix(age, 1, e), scale: scale ** (1 - e), at: [0, at0 * (1 - e), 0] } } }
}

/**
 * germinate(seed or genome, t, { detail, plant, sprout, time }) -> mesh data of everything that stands there at moment t of a life, in metres:
 * 0 the seed asleep .. 0.34 the first shoot .. 1 a seedling .. 2 the grown plant. For pictures and files; in a scene use createGermination().
 * plant, sprout: grow(seed.plant) and growSeed(seed, { stage: 0 }), if you have them. At 2 it is the plant's own mesh data, untouched.
 */
export function germinate(any, t, { detail = 1, plant = null, sprout = null, time = 0 } = {}) {
  const seed = seedOf(any); if (t >= 2) return plant ?? grow(seed.plant, { detail })
  const shell = t < 1.5 ? sprout ? poseSeed(sprout, { stage: t < 1 ? t : 2 * t - 1, time }) : growSeed(seed, { detail, stage: t < 1 ? t : 2 * t - 1, time }) : null; if (t <= 0.34) return shell
  const d = plant ?? grow(seed.plant, { detail }), young = d.young ??= youngOf(d), y = youngAt(d, t, seed.size, { young, time }); delete y.young; return shell ? joined(shell, y) : y
}
