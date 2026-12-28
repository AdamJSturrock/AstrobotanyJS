// What plants let go, as a game sees it: a small stepped simulation with no three.js, cheap enough for a server. It decides when a
// plant puffs, how full it is, and where each cloud drifts and lands; the graphics card draws the same bursts (src/three/fx.js).
// Same plant, same seed, same steps: same events.
import { Rng } from '../core/rng.js'
import { rootOf } from '../families/editions.js'
import { season as seasonOf } from '../motion.js'
import { emittersOf } from './anatomy.js'
import { KINDS, landing, settled, thrown, unitOf } from './kinds.js'
import { releaseOf } from './releases.js'

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), num = (v, d) => Number.isFinite(v) ? v : d
/** The air (or water) a release goes into. season 0..4 as in setSeason, wind 0 still .. 1 a breeze .. 3 a gale, direction in radians,
 *  gravity 1 on Earth, rain 0..1, cold 0..1, water true under water, ground: height of the ground, a number or (x, z) => y. */
export const STILL = { season: 1, wind: 1, direction: 0.4, gravity: 1, rain: 0, cold: 0, water: false, ground: 0 }
/** The weather of a world from worldOf(): its gravity, its cold, how windy such a place is. more: anything to set on top. */
export function envOf(world, more = {}) {
  const p = world?.planet ?? {}, wind = { gas: 1.8, neptune: 2, cloud: 1.3, desert: 1.3, ice: 0.8, rock: 0.35, lava: 1.1, ocean: 1, jungle: 0.6 }[world?.surface] ?? 1
  return { ...STILL, gravity: num(p.gravity, 1), cold: clamp((world?.finish?.frost ?? 0) / 0.8), wind, water: false, ...more }
}
/** Wind speed (u/s) at strength 1, and how fast a current runs instead. */
export const BREEZE = 0.75, CURRENT = 0.3
/** A drop hangs and swells for this share of its life before it falls. */
export const HANG = 0.5
/** How the medium and gravity change a settling speed: water holds things up, rain knocks them down, on a heavy world they drop. */
export const settling = (fall, env) => (fall > 0 ? fall * num(env.gravity, 1) + (env.water ? 0 : num(env.rain, 0) * 0.55) : fall * Math.sqrt(num(env.gravity, 1)) + (env.water ? 0 : num(env.rain, 0) * 0.12)) * (env.water && fall > 0 ? 0.3 : 1)

/** How much of a release there is right now, 0..1, whatever its amount: its season, then what else must be so.
 *  shut 0..1: how far a touch has closed the plant. src/three/fx.js asks this too, so what is drawn is what the game knows. */
export function levelOf(r, env = STILL, shut = 0) {
  const y = seasonOf(num(env.season, 1)), s = r.season, year = y.flush * s[0] + y.bloom * s[1] + y.spore * s[2] + y.dormant * s[3], wind = num(env.wind, 1), rain = env.water ? 0 : num(env.rain, 0), wet = env.water ? 0 : 1
  const k = {
    steady: 1 - rain * 0.5,
    full: 1,
    /** Pollen only while the flower is open, and rain shuts most. */ open: clamp((y.open - 0.45) * 2.2) * (1 - rain * 0.8) * (1 - shut),
    /** Wind has to lift these off. */ gust: clamp(0.06 + wind * 0.94) * (1 - rain * 0.75),
    /** A trap calls while it is open and stops when it shuts. */ luring: (1 - shut) * (1 - rain * 0.4),
    /** Glitter hangs only in cold still air. */ cold: clamp(0.3 + 0.7 * Math.max(num(env.cold, 0), y.dormant)) * clamp(1.5 - wind * 0.7) * wet,
    dry: (1 - rain * 0.7) * wet, wet: clamp(0.75 + rain * 0.6), charged: 1 - rain * 0.35,
  }[r.when] ?? 1
  return clamp(year) * clamp(k)
}

/** 4 x 4 matrix (column by column, as three.js keeps it) times a point, and times a direction. */
const place = (m, p) => m ? [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]) : p
const turned = (m, v) => { if (!m) return v; const o = [0, 1, 2].map(i => m[i] * v[0] + m[4 + i] * v[1] + m[8 + i] * v[2]), l = Math.hypot(...o) || 1; return o.map(x => x / l) }

/**
 * createReleases({ data, plant, matrix, seed }) -> one plant's stocks and clouds.
 *   data: mesh data from grow(); or give { genome, height, emitters } yourself, worked out once per species and shared.
 *   plant: whatever you call this plant; it comes back in events. matrix: where it stands (three.js element order).
 * .touch(strength, by) shakes it; .step(dt, env) moves on and returns what happened:
 *   { type: 'release', kind, plant, at, r, dir, amount, color, does, burst, by }   burst true for a puff, false when a steady one starts
 *   { type: 'cease', kind, plant, at }                                              a steady one stopped: a trap shut, a season turned
 *   { type: 'land', kind, plant, at, r, amount, color, does, glow }                 a cloud settled; glow: seconds it lies there lit
 * .dose([x, y, z]) -> { poison: 0.4, ... } how thick each effect is there. .stock(kind) 0 empty .. 1 full. .clouds: what is in the air.
 */
export function createReleases({ data = null, genome = data?.genome, height = data?.height ?? 1, emitters = null, releases = releaseOf(genome), plant = null, matrix = null, seed = 0 } = {}) {
  emitters ??= data ? emittersOf(data, releases) : []
  const rng = new Rng(`fx:${rootOf(genome?.family)}:${genome?.seed}:${seed}`), g = genome?.genes ?? {}, scale = matrix ? Math.hypot(matrix[0], matrix[1], matrix[2]) : 1, u = unitOf(height * scale)
  const slots = releases.map((r, i) => ({ r, points: emitters.filter(e => e.slot === i), stock: 1, wait: rng.range(1.5, 5), next: 0, on: false, turn: rng.int(0, 99) })).filter(s => s.points.length), clouds = []
  // How far a touch closes it, and for how long: a trap shuts whatever its genes say.
  const trap = releases.some(r => r.when === 'luring'), closes = trap ? 1 : clamp((g.shut ?? 0) * 1.2 + (g.shrink ?? 0) * 0.25), reopens = Math.max(trap ? 5 : 0.5, (g.recover ?? 2) * 1.5)
  let shaken = 0, by = null, shut = 0, time = 0
  /** One cloud leaves point e. It moves as the fine particles do, taken together. */
  const cloud = (s, e, amount, burst, events) => {
    const K = KINDS[s.r.kind], L = K.layers.find(l => l.rest) ?? K.layers[0], at = place(matrix, e.p), dir = turned(matrix, e.dir); if (clouds.length > 23) clouds.shift()
    const c = { kind: s.r.kind, does: s.r.does, at, from: at, dir, v: burst ? L.speed : L.speed * 0.4, L, age: 0, r: Math.max(e.r * scale, u * 0.12), amount, thick: K.thick, color: e.color, drift: [0, 0, 0], burst }
    clouds.push(c); return c
  }
  const say = (type, s, e, more) => ({ type, kind: s.r.kind, plant, at: place(matrix, e.p), ...more })
  const api = {
    releases, emitters, clouds, u, get shut() { return shut }, get time() { return time },
    /** Something brushed or trod on it: loose things fly, a full puffball goes off, an open trap closes. */
    touch(strength = 1, who = null) { shaken = Math.max(shaken, strength); by = who; return api },
    /** The plant has moved: its new matrix. */ place(m) { matrix = m ? [...m] : null; return api },
    stock: kind => slots.find(s => s.r.kind === kind)?.stock ?? 0, level: (i, env) => levelOf(releases[i], env, shut),
    step(dt, env = STILL) {
      const events = [], e0 = { ...STILL, ...env }, wind = num(e0.wind, 1) * (e0.water ? CURRENT : BREEZE) * u, W = [Math.cos(e0.direction) * wind, 0, Math.sin(e0.direction) * wind], floor = (x, z) => typeof e0.ground === 'function' ? e0.ground(x, z) : num(e0.ground, 0); time += dt
      if (shaken) shut = Math.max(shut, closes * clamp(shaken)); else shut = Math.max(0, shut - dt / reopens)
      for (const s of slots) {
        const { r } = s, level = levelOf(r, e0, shut), loud = level * r.amount; s.stock = r.stock ? Math.min(1, s.stock + dt / r.refill) : 1
        const puffs = r.when === 'full'; let burst = 0
        if (shaken && r.stock && level > 0.04 && (puffs ? s.stock > 0.55 : s.stock >= r.stock * 0.6)) burst = clamp(shaken) * s.stock
        // Left alone, a full one goes off by itself in its season; raindrops set it off sooner, as they do real puffballs.
        if (puffs && s.stock >= 1 && level > 0.2 && (s.wait -= dt * (1 + num(e0.rain, 0) * 4)) <= 0) { burst = Math.max(burst, 0.85); s.wait = rng.range(2, 9) / level }
        if (burst > 0) {
          const heads = puffs ? s.points.slice(0, 6) : s.points.slice(0, 1); s.stock = Math.max(0, s.stock - r.stock * (puffs ? 1 : clamp(shaken, 0.3, 1)))
          for (const e of heads) { const c = cloud(s, e, burst * r.amount / Math.sqrt(heads.length), true); if (e === heads[0]) events.push(say('release', s, e, { r: c.r, dir: c.dir, amount: burst * r.amount, color: e.color, does: r.does, burst: true, by: shaken ? by : null })) }
        }
        if (puffs) continue
        const on = loud > 0.03; if (on !== s.on) { s.on = on; const e = s.points[0]; events.push(on ? say('release', s, e, { r: Math.max(e.r * scale, u * 0.12), dir: turned(matrix, e.dir), amount: loud, color: e.color, does: r.does, burst: false, by: null }) : say('cease', s, e, {})) }
        if (on && (s.next -= dt) <= 0) { s.next = rng.range(2.5, 4.5) / (0.4 + level); cloud(s, s.points[s.turn++ % s.points.length], loud * 0.5, false) }
      }
      shaken = 0
      for (let i = clouds.length - 1; i >= 0; i--) {
        const c = clouds[i], L = c.L, fall = settling(L.fall, e0) * u, t = c.age += dt; for (let a = 0; a < 3; a += 2) c.drift[a] += W[a] * L.wind * dt * Math.min(1, t * Math.max(L.drag, 0.5))
        const k = thrown(c.v * u, L.drag, t), y = c.from[1] + (L.drag > 0 ? settled(c.v * u * c.dir[1], fall, L.drag, t) : -4.9 * num(e0.gravity, 1) * Math.max(0, t - L.life * HANG) ** 2); c.at = [c.from[0] + c.dir[0] * k + c.drift[0], y, c.from[2] + c.dir[2] * k + c.drift[2]]; c.r += u * (0.09 + 0.1 * Math.min(1, num(e0.wind, 1))) * dt
        const g0 = floor(c.at[0], c.at[2])
        if (y <= g0) { events.push({ type: 'land', kind: c.kind, plant, at: [c.at[0], g0, c.at[2]], r: c.r, amount: c.amount * Math.max(0.3, 1 - t / 40), color: c.color, does: c.does, glow: L.rest }); clouds.splice(i, 1) } else if (t > L.life) clouds.splice(i, 1)
      }
      return events
    },
    dose(p) { const o = {}; for (const c of clouds) if (c.thick) { const q = Math.hypot(p[0] - c.at[0], p[1] - c.at[1], p[2] - c.at[2]) / c.r, v = c.amount * c.thick * Math.exp(-q * q) * Math.max(0, 1 - c.age / c.L.life); if (v > 0.002) o[c.does] = (o[c.does] ?? 0) + v } return o },
  }
  return api
}
export { landing }
