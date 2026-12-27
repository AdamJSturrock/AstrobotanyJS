// The plant's other movements as poses for a file: growing up, opening, and flinching from a hand. Each is a few shapes of the whole
// plant and the times they are reached. A program blends from one to the next (morph targets, blend shapes), over the wind of the bones
// if it has them, so the shapes hold only what the act itself changes.
import { asked } from '../features.js'
import { CALM, pose, season, snapTime } from '../motion.js'

/** bakeActs(meshData, features, { budget }) -> [{ id, name, seconds, frames: [Float32Array of offsets], keys: [[time, frame or -1 for rest]] }]. budget: bytes for all their shapes. */
export function bakeActs(d, features, { budget = 24e6 } = {}) {
  const want = ['grow', 'open', 'touch'].filter(id => asked(features, id)), who = { ...CALM, ...d.genome.genes }; if (!want.length) return []
  const least = { grow: 8, open: 3, touch: 6 }, most = { grow: 16, open: 4, touch: 9 }, room = Math.floor(budget / (d.count * 12)), all = want.reduce((s, id) => s + most[id], 0), k = Math.min(1, room / all), n = id => Math.max(Math.ceil(least[id] / 2), Math.round(most[id] * k))
  const o = id => typeof features[id] === 'object' ? features[id] : {}, list = []
  const less = (A, B) => { for (let i = 0; i < A.length; i++) A[i] -= B[i]; return A }
  if (want.includes('grow')) {
    const seconds = o('grow').seconds ?? (typeof features.grow === 'number' ? features.grow : 5), N = n('grow'), rest = pose(d), frames = Array.from({ length: N }, (_, i) => less(pose(d, { age: 0.02 + 0.98 * i / N }), rest))
    list.push({ id: 'grow', name: 'Grow', seconds, frames, keys: [...frames.map((_, i) => [seconds * i / N, i]), [seconds, -1]] })
  }
  if (want.includes('open')) {
    const seconds = o('open').seconds ?? 2.5, N = n('open'), rest = pose(d), frames = Array.from({ length: N }, (_, i) => less(pose(d, { season: { ...season(1), open: 0.3 + 0.7 * i / N, bloom: 0.999 } }), rest))
    list.push({ id: 'open', name: 'Open', seconds, frames, keys: [...frames.map((_, i) => [seconds * i / N, i]), [seconds, -1]] })
  }
  if (want.includes('touch') && Math.abs(who.shy) > 0.05) {
    // A hand comes to its top, stays a moment and goes.
    let top = 0; for (let i = 1; i < d.count; i++) if (d.position[i * 3 + 1] > d.position[top * 3 + 1]) top = i
    const snap = snapTime(who.snap), held = Math.max(0.35, snap), back = Math.max(0.3, Math.min(4, who.recover)), N = n('touch'), a = Math.max(2, Math.ceil(N / 3)), slow = { ...d, genome: { ...d.genome, genes: { ...d.genome.genes, recover: back } } }
    const times = [...Array.from({ length: a }, (_, i) => snap * (i + 1) / a), ...Array.from({ length: N - a }, (_, i) => held + back * (i + 0.4) / (N - a))], seconds = held + back + 0.6, touch = { at: Array.from(d.position.subarray(top * 3, top * 3 + 3)), began: 0, ended: held, feel: d.height * 0.8 }
    const frames = times.map(t => less(pose(slow, { time: t, touch }), pose(slow, { time: t })))
    list.push({ id: 'touch', name: 'Touch', seconds, frames, keys: [[0, -1], ...times.map((t, i) => [t, i]), [seconds, -1]] })
  }
  return list
}
/** The weight of each of an act's shapes at each of its keys, shapes numbered from `from` among `count`: for a weights track. */
export const weightsOf = (act, from, count) => ({ times: act.keys.map(k => k[0]), values: act.keys.flatMap(([, f]) => { const w = new Array(count).fill(0); if (f >= 0) w[from + f] = 1; return w }) })
