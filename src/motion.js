// How plants move, in one place. src/three/material.js repeats this function in TSL: change both together.
//
// In water everything leans and returns on one slow surge that travels through the colony, and tendrils follow late,
// tip last, the way an anemone's arms do. In air the push is one-sided, quicker and smaller, with gusts.
const { sin, cos, pow } = Math
export const AIR = { water: 0, strength: 1, dir: 0.4, speed: 1 }
export const WATER = { water: 1, strength: 1, dir: 0.4, speed: 1 }

/** p rest position, flex/phase0 from bind(), amp/along/phase from flex(), height of the plant. Returns the offset. */
export function sway(p, flex, phase0, amp, along, phase, t, height, env = AIR) {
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
  }
  return out
}
