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
 * restless 0..2 how much arms search by themselves, shy -1..1 flinch from a touch (1) or reach for it (-1).
 * Light is a signal: run 0..1 pulses that leave the foot and travel out along every stem, root and arm; ring 0..1 a wave that
 * goes round each rim; spark 0..1 each part winks by itself; signal how fast. wave 0..1 makes the arms rise as the ring passes.
 */
export const CALM = { breath: 0, beat: 0, tempo: 0.3, restless: 0, shy: 0, run: 0, ring: 0, spark: 0, signal: 0.3, wave: 0 }
export const TEMPERAMENT = Object.keys(CALM)
const bump = (x, k) => pow(0.5 + 0.5 * sin(x * 6.283), k)
/** Height of the ring wave at a part, 0..1. */
export const crest = (phase, t, who) => bump(phase - t * who.signal * 0.8, 4)
/** Brightness of the light at a vertex. path: distance from the foot, 0..1 up the stem, running on along each part. 1 is steady. */
export function signal(flex, along, phase, t, who) {
  const path = flex + along * 0.45, sum = max(1, who.run + who.ring + who.spark), run = who.run / sum, ring = who.ring / sum, spark = who.spark / sum
  return (1 - run - ring - spark) + run * (0.12 + 2.6 * bump(path * 2.2 - t * who.signal, 9)) + ring * (0.12 + 2.2 * crest(phase, t, who)) + spark * (0.1 + 3 * bump(t * who.signal * (0.6 + phase * 2) + phase * 17, 14))
}

/** Alien seasons, 0..4 and round again. open: how far parts are out, life: how much colour and sap is left, light: glow. */
export const SEASONS = ['Flush', 'Bloom', 'Spore', 'Dormant']
const YEAR = { open: [0.72, 1, 0.9, 0.34], life: [1, 1, 0.72, 0.3], light: [0.7, 1, 1.5, 0.35] }
export const season = s => { const i = Math.floor(s) % 4, t = ss(0.35, 1, s % 1), o = {}; for (const k in YEAR) o[k] = YEAR[k][i] + (YEAR[k][(i + 1) % 4] - YEAR[k][i]) * t; return o }

/** One heartbeat: a quick squeeze, a slow release. x in beats. */
const squeeze = x => { const f = x - Math.floor(x); return ss(0, 0.18, f) * (1 - ss(0.18, 0.85, f)) }

/** p rest position, r pivot, a pivot axis, part 0 stem or 1 part, flex/phase0 from bind(), along 0..1. Returns the living position. */
export function life(p, r, a, part, flex, phase0, along, t, who = CALM, { age = 1, open = 1 } = {}) {
  const q = [p[0] - r[0], p[1] - r[1], p[2] - r[2]], h = q[0] * a[0] + q[1] * a[1] + q[2] * a[2]
  const born = ss(flex * 0.82, flex * 0.82 + 0.18, age * (1 + 1e-4)), girth = part ? born * open : born * (0.35 + 0.65 * age)
  const gulp = part ? 0 : who.breath * 0.16 * pow(max(0, sin(t * who.tempo * 6.283 * 0.6 - flex * 9 + phase0 * 6.283)), 3)
  const b = part ? who.beat * squeeze(t * who.tempo + phase0 - along * 0.22 - flex * 0.15) : 0
  const side = girth * (1 + gulp - b * 0.26), tall = (part ? girth : 1) * (1 + b * 0.16)
  if (!part) return [r[0] + q[0] * side, r[1] + q[1] * side, r[2] + q[2] * side]
  return [0, 1, 2].map(i => r[i] + (q[i] - a[i] * h) * side + a[i] * h * tall)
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

/** Read the packed pivot of vertex i: { r, a, part }. */
export function pivot(m, i) {
  const k = m.box / 32767, j = i * 4, code = Math.abs(m.root[j + 3]), u = Math.floor(code / 256) / 127 * 2 - 1, v = code % 256 / 255 * 2 - 1; let x = u, z = v; const y = 1 - Math.abs(u) - Math.abs(v)
  if (y < 0) { x = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); z = (1 - Math.abs(u)) * (v < 0 ? -1 : 1) }
  const l = Math.hypot(x, y, z) || 1; return { r: [m.root[j] * k, m.root[j + 1] * k, m.root[j + 2] * k], a: [x / l, y / l, z / l], part: m.root[j + 3] > 0 ? 1 : 0 }
}
/** Pose a whole mesh on the CPU (offline pictures, GLB export). state: { time, age, season, env }. */
export function pose(m, { time = 0, age = 1, season: s = 1, env = m.water ? WATER : AIR } = {}) {
  const P = new Float32Array(m.position.length), b = m.bind, q = 1 / 65535, g = m.genome.genes, who = { ...CALM, ...g }, { open } = season(s), still = age === 1 && open === 1 && !who.breath && !who.beat && !who.wave
  for (let i = 0; i < m.count; i++) {
    let p = [m.position[i * 3], m.position[i * 3 + 1], m.position[i * 3 + 2]]; const f = b[i * 4] * q, h0 = b[i * 4 + 1] * q, al = m.skin[i * 4 + 3] / 255; let axis
    if (!still) { const { r, a, part } = pivot(m, i); axis = a; p = life(p, r, a, part, f, h0, al, time, who, { age, open }) }
    const d = sway(p, f, h0, b[i * 4 + 2] * q * m.reach * age, al, b[i * 4 + 3] * q, time, m.height, env, who, axis); P[i * 3] = p[0] + d[0]; P[i * 3 + 1] = p[1] + d[1]; P[i * 3 + 2] = p[2] + d[2]
  }
  return P
}
