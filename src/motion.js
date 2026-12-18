// How plants live, in one place. src/three/material.js repeats this in TSL: change both together.
// Everything is a function of time and a handful of numbers per plant, so a whole field costs nothing on the CPU.
//
// life(): the body itself. Age draws the plant up out of the ground, the season opens and closes its parts, trunks gulp,
//         heads beat like a jellyfish. Every vertex knows its pivot (root, axis) and whether it is stem or part.
// sway(): what the air or the water does to it. In water everything leans and returns on one slow surge that travels through
//         the colony, and tendrils follow late, tip last, the way an anemone's arms do. In air the push is one-sided, quicker, smaller.
const { sin, cos, pow, max, min } = Math, ss = (a, b, x) => { const t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const AIR = { water: 0, strength: 1, dir: 0.4, speed: 1 }
export const WATER = { water: 1, strength: 1, dir: 0.4, speed: 1 }

/**
 * Temperament, part of the genome (genes of the group "life"):
 * breath 0..1 a swelling that climbs the stem, beat 0..1 how hard heads contract, tempo beats per second,
 * restless 0..2 how much arms search by themselves, shy -1..2 flinch from a touch (1), reach for it (-1), or pull down into the ground (2).
 * throb 0..1 the whole body beats, two knocks and a rest, and its light flashes with it.
 * Light is a signal: run 0..1 waves that travel along every stem, root and arm, and the body swells where they pass (breath);
 * dots 0..1 separate sparks darting along each arm at its own speed; ring 0..1 a wave that goes round each rim; spark 0..1 each part
 * winks by itself. signal how fast, negative to flow inwards; train how many waves are on the plant at once; sharp 0 soft .. 1 tight.
 * wave 0..1 makes the arms rise as the ring passes.
 * Plants without roots: hover 0..1 floats and tilts, roam 0..1 wanders, roll 0..1 tumbles over the ground, spin 0..1 turns like a rotor.
 */
export const CALM = { breath: 0, beat: 0, tempo: 0.3, restless: 0, shy: 0, throb: 0, run: 0, dots: 0, ring: 0, spark: 0, signal: 0.3, train: 2.2, sharp: 0.4, wave: 0, hover: 0, roam: 0, roll: 0, spin: 0 }
export const TEMPERAMENT = Object.keys(CALM)
const bump = (x, k) => pow(0.5 + 0.5 * sin(x * 6.283), k)
/** Height of the ring wave at a part, 0..1. */
export const crest = (phase, t, who) => bump(phase - t * who.signal * 0.8, 4)
/** Brightness of the light at a vertex. path: distance from the foot, 0..1 up the stem, running on along each part. 1 is steady. */
export function signal(flex, along, phase, t, who) {
  const path = flex + along * 0.45, sum = max(1, who.run + who.ring + who.spark + who.dots), run = who.run / sum, ring = who.ring / sum, spark = who.spark / sum, dots = who.dots / sum
  const flow = bump(path * who.train - t * who.signal, 2 + who.sharp * who.sharp * 40) * (1.6 + who.sharp * 1.6), dart = bump(path * who.train * 1.7 - t * who.signal * (0.7 + (phase * 7.3 % 1) * 0.9) + phase * 5, 60) * 4
  return ((1 - run - ring - spark - dots) + run * (0.12 + flow) + dots * (0.08 + dart) + ring * (0.12 + 2.2 * crest(phase, t, who)) + spark * (0.1 + 3 * bump(t * who.signal * (0.6 + phase * 2) + phase * 17, 14))) * (1 - who.throb * 0.6 + who.throb * 1.6 * knock(t * who.tempo - flex * 0.12))
}

/** Alien seasons, 0..4 and round again. open: how far parts are out, life: how much colour and sap is left, light: glow. */
export const SEASONS = ['Flush', 'Bloom', 'Spore', 'Dormant']
const YEAR = { open: [0.72, 1, 0.9, 0.34], life: [1, 1, 0.72, 0.3], light: [0.7, 1, 1.5, 0.35] }
export const season = s => { const i = Math.floor(s) % 4, t = ss(0.35, 1, s % 1), o = {}; for (const k in YEAR) o[k] = YEAR[k][i] + (YEAR[k][(i + 1) % 4] - YEAR[k][i]) * t; return o }

/** One heartbeat: a quick squeeze, a slow release. x in beats. */
const squeeze = x => { const f = x - Math.floor(x); return ss(0, 0.18, f) * (1 - ss(0.18, 0.85, f)) }

/** Two knocks and a rest, like a heart. x in beats. */
export const knock = x => { const f = x - Math.floor(x), k = (a, w) => ss(a, a + w * 0.3, f) * (1 - ss(a + w * 0.3, a + w, f)); return max(k(0, 0.28), k(0.24, 0.42) * 0.7) }

/** p rest position, r pivot, a pivot axis, part 0 stem or 1 part, flex/phase0 from bind(), along 0..1. Returns the living position. */
export function life(p, r, a, part, flex, phase0, along, t, who = CALM, { age = 1, open = 1 } = {}, ride = null) {
  const q = [p[0] - r[0], p[1] - r[1], p[2] - r[2]], h = q[0] * a[0] + q[1] * a[1] + q[2] * a[2]
  const born = ss(flex * 0.82, flex * 0.82 + 0.18, age * (1 + 1e-4)), girth = part ? born * open : born * (0.35 + 0.65 * age)
  const gulp = (part ? 0 : who.breath * 0.17 * bump(flex * who.train - t * who.signal, 4)) + who.throb * (part ? 0.09 : 0.15) * knock(t * who.tempo - flex * 0.12)
  const b = part ? who.beat * squeeze(t * who.tempo + phase0 - along * 0.22 - flex * 0.15) : 0
  const side = girth * (1 + gulp - b * 0.26), tall = (part ? girth : 1) * (1 + b * 0.16 + (part ? gulp : 0))
  if (!part) return [r[0] + q[0] * side, r[1] + q[1] * side, r[2] + q[2] * side]
  if (!ride) return [0, 1, 2].map(i => r[i] + (q[i] - a[i] * h) * side + a[i] * h * tall)
  const [gs, gt] = under(ride, t, who, age, open)
  return [0, 1, 2].map(i => r[i] + (q[i] - a[i] * h) * side + a[i] * h * tall + ride.side[i] * gs + ride.tall[i] * gt)
}

/** How much the body a part sits on has grown about its own pivot, across and along (0 at rest): the part's pivot moves by
 *  ride.side and ride.tall times these. */
export function under({ stem, flex, beat }, t, who = CALM, age = 1, open = 1) {
  const born = ss(flex * 0.82, flex * 0.82 + 0.18, age * (1 + 1e-4)), knocked = knock(t * who.tempo - flex * 0.12)
  if (stem) { const g = born * (0.35 + 0.65 * age) * (1 + who.breath * 0.17 * bump(flex * who.train - t * who.signal, 4) + who.throb * 0.15 * knocked) - 1; return [g, g] }
  const girth = born * open, gulp = who.throb * 0.09 * knocked, b = who.beat * squeeze(t * who.tempo + beat)
  return [girth * (1 + gulp - b * 0.26) - 1, girth * (1 + gulp + b * 0.16) - 1]
}

/** p position, flex/phase0 from bind(), amp/along/phase from flex(), height of the plant. Returns the offset. */
export function sway(p, flex, phase0, amp, along, phase, t, height, env = AIR, who = CALM, axis = [0, 1, 0]) {
  const dx = cos(env.dir), dz = sin(env.dir), w = env.water, T = t * env.speed
  const travel = (p[0] * dx + p[2] * dz) * 0.35
  const surge = (time, ph) => w * (sin(time * 1.15 - travel + ph) * 0.75 + sin(time * 0.47 - travel * 0.6 + ph * 2) * 0.35) + (1 - w) * (0.42 + 0.34 * sin(time * 1.5 - travel * 2 + ph) + 0.16 * sin(time * 3.7 - travel * 3 + ph * 3))
  const stem = flex * flex * height * (w * 0.055 + (1 - w) * 0.022) * env.strength
  const s0 = surge(T, phase0 * 2)
  const out = [dx * s0 * stem, 0, dz * s0 * stem]
  const side0 = sin(T * 0.9 + phase0 * 6.283) * stem * 0.35
  out[0] -= dz * side0; out[2] += dx * side0
  if (amp > 0) {
    const a = amp * pow(along, 1.35) * env.strength * (w * 1 + (1 - w) * 0.5), ph = phase * 6.283, rate = w * 1.5 + (1 - w) * 2.6
    const s1 = surge(T - along * (w * 0.9 + 0.25), phase * 1.2) * 0.6, whip = sin(T * rate - along * 4.6 + ph) * 0.34, lift = cos(T * rate * 0.73 - along * 3.8 + ph * 1.7) * 0.26
    out[0] += a * (dx * s1 - dz * whip); out[1] += a * lift; out[2] += a * (dz * s1 + dx * whip)
    // Arms that search: each on its own slow, never quite repeating loop, whatever the weather.
    const c = amp * pow(along, 1.2) * who.restless * 0.55, u = t * 0.83 + ph * 3, v = along * 3.1, k = amp * pow(along, 1.2) * who.wave * crest(phase, t, who) * 0.6
    out[0] += c * sin(u - v) * cos(t * 0.31 + ph); out[1] += c * 0.7 * sin(u * 0.77 - v * 1.3 + ph * 2); out[2] += c * cos(u * 1.13 - v) * cos(t * 0.27 + ph * 1.6)
    for (let i = 0; i < 3; i++) out[i] += axis[i] * k
  }
  return out
}

const turn = (v, k, a) => { const c = cos(a), s = sin(a), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d] }
/**
 * Where a rootless plant has got to at time t: { o offset of its middle, axis, angle }. r is its radius, s its own number 0..6.28.
 * No state: ask for any moment. Games can use it to find the plant, the camera to follow it.
 */
export function wander(t, who, r, s) {
  if (who.roll > 0) { // round a wide loop in gusts, turning as far as it travels
    const Q = r * (3 + who.roam * 6), d = who.roll * r * 0.9 * (t + 0.6 * sin(t * 0.8 + s)), f = d / Q + s
    return { o: [Q * (sin(f) - sin(s)), r * 0.16 * Math.abs(sin(d / r * 0.9)), Q * (cos(f) - cos(s))], axis: [-sin(f), 0, -cos(f)], angle: d / r }
  }
  const a = t * 0.11 + s
  return { o: [who.roam * r * (0.9 * sin(t * 0.19 + s) + 0.4 * sin(t * 0.43 + s * 2)), who.hover * r * (0.2 * sin(t * 0.55 + s) + 0.07 * sin(t * 1.3 + s * 2)), who.roam * r * (0.9 * sin(t * 0.16 + s * 1.3) + 0.35 * sin(t * 0.37 + s))], axis: [cos(a), 0, sin(a)], angle: who.hover * 0.2 * sin(t * 0.47 + s) }
}
/** Carry a point of a rootless plant along. Arms ask for an earlier moment the further out they are, so they trail. */
export function carry(p, along, t, who, c, r, s, follow = false) {
  const late = t - along * (who.roll > 0 ? 0.16 : 1.1), w = wander(late, who, r, s); let v = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]
  if (who.spin) v = turn(v, [0, 1, 0], who.spin * 2.4 * (t - along * 0.35))
  v = turn(v, w.axis, w.angle); const b = follow ? wander(t, who, r, s).o : [0, 0, 0]
  return [c[0] + v[0] + w.o[0] - b[0], c[1] + v[1] + w.o[1], c[2] + v[2] + w.o[2] - b[2]]
}
export const rootless = who => who.hover > 0 || who.roam > 0 || who.roll > 0 || who.spin > 0

/** Read the packed pivot of vertex i: { r, a, part }. */
export function pivot(m, i) {
  const k = m.box / 32767, j = i * 4, code = Math.abs(m.root[j + 3]), u = Math.floor(code / 256) / 127 * 2 - 1, v = code % 256 / 255 * 2 - 1; let x = u, z = v; const y = 1 - Math.abs(u) - Math.abs(v)
  if (y < 0) { x = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); z = (1 - Math.abs(u)) * (v < 0 ? -1 : 1) }
  const l = Math.hypot(x, y, z) || 1; return { r: [m.root[j] * k, m.root[j + 1] * k, m.root[j + 2] * k], a: [x / l, y / l, z / l], part: m.root[j + 3] > 0 ? 1 : 0 }
}
/** Read what vertex i's part sits on: { side, tall, stem, flex, beat }, or null. */
export function rideOf(m, i) {
  const w = m.ride?.[i * 4 + 3]; if (!w) return null
  const k = m.box / 32767, j = i * 4; return { side: [m.ride[j] * k, m.ride[j + 1] * k, m.ride[j + 2] * k], tall: [m.rise[j] * k, m.rise[j + 1] * k, m.rise[j + 2] * k], stem: w > 0, flex: (Math.abs(w) - 16) / 32000, beat: m.rise[j + 3] / 32767 }
}
/** Pose a whole mesh on the CPU (offline pictures, GLB export). state: { time, age, season, env, follow }: follow keeps a wandering plant in the middle. */
export function pose(m, { time = 0, age = 1, season: s = 1, env = m.water ? WATER : AIR, follow = true } = {}) {
  const P = new Float32Array(m.position.length), b = m.bind, q = 1 / 65535, g = m.genome.genes, who = { ...CALM, ...g }, { open } = season(s), still = age === 1 && open === 1 && !who.breath && !who.beat && !who.wave && !who.throb, free = rootless(who), B = m.body
  for (let i = 0; i < m.count; i++) {
    let p = [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]]; const f = b[i * 4] * q, h0 = b[i * 4 + 1] * q, al = m.skin[i * 4 + 3] / 255; let axis
    if (!still) { const { r, a, part } = pivot(m, i); axis = a; p = life(p, r, a, part, f, h0, al, time, who, { age, open }, rideOf(m, i)) }
    const d = sway(p, f, h0, b[i * 4 + 2] * q * m.reach * age, al, b[i * 4 + 3] * q, time, m.height, env, who, axis); p = [p[0] + d[0], p[1] + d[1], p[2] + d[2]]; if (free) p = carry(p, al, time, who, B.c, B.r, B.s, follow); P.set(p, i * 3)
  }
  return P
}
