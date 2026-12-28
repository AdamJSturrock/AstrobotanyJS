// The view: the path a visitor walks or floats along, and the big plants of the library that stand on the ledges. No three.js.
import { clamp, mix, smooth } from '../core/math.js'
import { matrixOf, surfaceSites } from './place.js'
import { grow } from '../grow.js'
import '../families/index.js'

/** Where the visitor is at s 0..1 of the way: { eye, at, fov, fog, shafts, exposure }. aspect: width over height, a phone looks a little wider. */
export function viewAt(plan, s = 0, aspect = 1.6) {
  const z = mix(1.6, -plan.long + 7, s), off = -plan.near * plan.W * 0.16 * (1 - s), eye = [plan.axis(z) + off, 1.75 + 0.5 * Math.sin(s * 9) * s + (plan.medium === 'water' ? 1.4 : 0), z], ahead = z - 11, at = [plan.axis(ahead) * (0.55 + 0.3 * s) + plan.fallX * 0.45 * (1 - s) * (plan.medium === 'water' ? 0 : 1) + eye[0] * (plan.medium === 'water' ? 0.45 : 0) * (1 - s), eye[1] + 0.8, ahead]
  return { eye, at, fov: aspect < 1 ? 64 : 47, fog: plan.medium === 'water' ? 0.03 : 0.025, shafts: plan.medium === 'water' ? 0.5 : 0.62, exposure: 0.95 }
}
/** Library plants that suit a gorge, by the place they take. Each look and seed picks its own few. */
export const BIG = {
  air: { ledge: ['opalfern', 'plumepalm', 'dmhopf', 'dmclock', 'wishlantern', 'jellygarden', 'dmfern', 'dmlily', 'membranekite', 'dmlantern', 'silkloom', 'dmmandala'], rim: ['dmwillow', 'oak', 'memorywillow', 'plumepalm', 'smokewillow'], floor: ['dmring', 'dmmorel', 'dmpitcher', 'moonwell', 'syruplamp', 'dmwhirl'] },
  water: { ledge: ['hyperleaf', 'heartcage', 'spongepump', 'flutedanemone', 'frothcoral'], rim: ['surgespire'], floor: ['spongepump', 'heartcage'] },
}
const RULES = { ledge: { ny: 0.45, y: [0.9, 8], tall: [0.8, 1.9], n: 11, gap: 2 }, rim: { ny: 0.3, y: [7, 12.5], tall: [2.4, 4.6], n: 8, gap: 2.6 }, floor: { ny: 0.55, y: [0.05, 1.6], tall: [0.5, 1.2], n: 8, gap: 1.6 } }
/** bigPlants(plan, rock, { quality }) -> sets like plantGorge's: library plants at about 3,000 triangles each. */
export function bigPlants(plan, rock, { quality = 1, triangles = 3200 } = {}) {
  const sets = [], stood = [], r = plan.rng('big'); for (const [spot, ids] of Object.entries(BIG[plan.medium])) {
    const R = RULES[spot], pool = r.fork(spot), kinds = [...ids].map(id => [pool.next(), id]).sort((a, b) => a[0] - b[0]).slice(0, spot === 'ledge' ? 4 : 3).map(k => k[1]), sites = surfaceSites(rock, r.fork(spot + 'sites'), 500, (p, n) => n[1] > R.ny && p[1] > R.y[0] && p[1] < R.y[1] && p[2] < -3 ? 0.3 + smooth(-28, -6, p[2]) : 0).filter(({ p }) => { if (stood.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < R.gap)) return false; if (stood.length > 99) return false; stood.push(p); return true }).slice(0, Math.round(R.n * quality * plan.long / 30))
    kinds.forEach((family, k) => { const mine = sites.filter((_, i) => i % kinds.length === k); if (!mine.length) return; let d; try { d = grow({ family, seed: 1 + (plan.seed * 7 + k) % 40, genes: { fallen: 0, fall: 0 } }, { detail: 0.35, triangles }) } catch { return } const mesh = simple(d), M = [], T = []; for (const { p, n } of mine) { const a = pool.range(0, 6.28), s = pool.range(...R.tall) / d.height; M.push(...matrixOf([p[0], p[1] - 0.05, p[2]], [n[0] * 0.12, 1, n[2] * 0.12], [Math.cos(a), 0, Math.sin(a)], s)); T.push(1, 1, 1) } sets.push({ kind: family, mesh, matrices: Float32Array.from(M), tints: Float32Array.from(T), count: mine.length, big: true }) })
  } return sets
}
/** A library plant as the small plants are: linear ink with its shade in it, one glow, how far it gives. */
export function simple(d) { const n = d.count, ink = new Float32Array(n * 3), glow = new Float32Array(n), lamp = new Float32Array(n * 3), flex = new Float32Array(n); for (let i = 0; i < n; i++) { const j = i * 4, ao = 0.45 + 0.55 * d.ink[j + 3] / 255; for (let k = 0; k < 3; k++) { ink[i * 3 + k] = (d.ink[j + k] / 255) ** 2 * ao; lamp[i * 3 + k] = (d.glow[j + k] / 255) ** 2 * 1.5 } glow[i] = d.glow[j + 3] / 255; flex[i] = clamp(d.position[i * 3 + 1] / d.height) ** 2 * 0.8 } return { kind: d.genome.family, position: d.position, normal: d.normal, ink, glow, lamp, flex, index: d.index, count: n, triangles: d.index.length / 3, size: d.height } }
