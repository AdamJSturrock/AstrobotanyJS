// The view: the path a visitor walks or floats along, and the big plants of the library that stand on the ledges. No three.js.
import { clamp, mix, smooth } from '../core/math.js'
import { blend, toHex } from '../core/color.js'
import { matrixOf, surfaceSites } from './place.js'
import { grow } from '../grow.js'
import '../families/index.js'
import { gorgePlan } from './plan.js'
import { growRock } from './rock.js'
import { createLight } from './light.js'
import { growFillers } from './flora.js'
import { lampsOf, plantGorge } from './place.js'
import { mossSites, mossTuft } from './moss.js'
import { fallSheet } from './fall.js'

/** What each level of quality spends. low is for phones: about 830,000 triangles in the whole place, moss included, of which what lies behind you is not drawn. */
export const GORGE_QUALITY = {
  low: { cell: 0.3, plants: 0.55, moss: 34000, shoots: 5, detail: 0.5, triangles: 1800, step: 0.55, mirror: 0.35, shafts: 6, halos: 90, dpr: 1.25 },
  medium: { cell: 0.24, plants: 0.85, moss: 70000, shoots: 6, detail: 0.7, triangles: 2800, step: 0.5, mirror: 0.5, shafts: 8, halos: 220, dpr: 1.5 },
  high: { cell: 0.18, plants: 1.15, moss: 140000, shoots: 7, detail: 1, triangles: 4500, step: 0.45, mirror: 0.75, shafts: 14, halos: 400, dpr: 2 },
}
/** growGorge({ seed, look, liquid, medium, quality }) -> everything a renderer needs, as plain data and typed arrays. For a worker: one to a few seconds. */
export function growGorge(options = {}, say = () => {}) {
  const q = typeof options.quality === 'object' ? options.quality : GORGE_QUALITY[options.quality] ?? GORGE_QUALITY.low, plan = gorgePlan(options); say('stone'); const rock = growRock(plan, { cell: q.cell }); say('light')
  const grid = createLight(plan, { step: q.step }); say('plants'); const sets = [...plantGorge(plan, rock, growFillers(plan, { detail: q.detail }), { quality: q.plants }), ...bigPlants(plan, rock, { quality: q.plants, triangles: q.triangles })], lamps = [...lampsOf(plan, sets), ...plan.vents.map(v => ({ p: [v.x, v.h + 0.35, v.z], rgb: plan.colours.glow, power: 2.4 }))]; for (const l of lamps) grid.add(l.p, l.rgb, l.power * 0.55); grid.settle(); say('moss')
  const path = Array.from({ length: 9 }, (_, i) => viewAt(plan, i / 8).eye), eye = p => { let d = 99; for (const e of path) d = Math.min(d, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) * (e === path[0] ? 0.8 : 1.6)); return d }, moss = mossSites(rock, { count: q.moss * 1.6, eye, reach: 7, seed: plan.seed }), tuft = mossTuft({ shoots: q.shoots, seed: plan.seed }), views = Array.from({ length: 41 }, (_, i) => { const { eye, at } = viewAt(plan, i / 40); return [...eye, ...at] })
  const { sd, wall, normal, bed, axis, rng, ...facts } = plan; void [sd, wall, normal, rng]; const out = { plan: facts, rock, sets, lamps: lamps.sort((a, b) => b.p[2] - a.p[2]).slice(0, q.halos), moss, tuft, light: grid.picture(), views, quality: q, axis: Float32Array.from({ length: 65 }, (_, i) => axis(4 + (-plan.long - 4) * i / 64)) }
  if (plan.medium === 'air') { out.fall = fallSheet(plan); const P = [], D = [], I = [], z0 = 4, z1 = -plan.long + 0.6, n = Math.round((z0 - z1) / 0.45), c = Math.round((plan.W + 2.2) * 2 / 0.4); for (let j = 0; j <= n; j++) for (let i = 0; i <= c; i++) { const z = z0 + (z1 - z0) * j / n, x = axis(z) + (i / c - 0.5) * (plan.W + 2.2) * 2; P.push(x, 0, z); D.push(clamp(-bed(x, z) / 1.6), clamp(sd(x, 0, z, false) / 1.2 + 0.1)); if (i < c && j < n) { const a = j * (c + 1) + i; I.push(a, a + 1, a + c + 2, a, a + c + 2, a + c + 1) } } out.river = { position: Float32Array.from(P), depth: Float32Array.from(D), index: Uint32Array.from(I) } }
  return out
}
/** The arrays in it, to hand over from a worker without copying. */
export const transfers = o => { const seen = new Set(), walk = v => { if (ArrayBuffer.isView(v)) seen.add(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }; walk(o); return [...seen] }

/** Where the visitor is at s 0..1 of the way: { eye, at, fov, fog, shafts, exposure }. aspect: width over height, a phone looks a little wider. */
export function viewAt(plan, s = 0, aspect = 1.6) {
  const z = mix(1.6, -plan.long + 7, s), off = -plan.near * plan.W * 0.16 * (1 - s), eye = [plan.axis(z) + off, 1.75 + 0.5 * Math.sin(s * 9) * s + (plan.medium === 'water' ? 1.4 : 0), z], ahead = z - 11, at = [plan.axis(ahead) * (0.55 + 0.3 * s) + plan.fallX * 0.45 * (1 - s) * (plan.medium === 'water' ? 0 : 1) + eye[0] * (plan.medium === 'water' ? 0.45 : 0) * (1 - s), eye[1] + 0.8, ahead]
  return { eye, at, fov: aspect < 1 ? 64 : 47, fog: plan.medium === 'water' ? 0.03 : 0.025, shafts: plan.medium === 'water' ? 0.5 : 0.62, exposure: 0.95 }
}
/** Library plants that suit a gorge, by the place they take. Each look and seed picks its own few. */
export const BIG = {
  air: { ledge: ['opalfern', 'plumepalm', 'dmhopf', 'dmclock', 'wishlantern', 'jellygarden', 'dmfern', 'dmlily', 'membranekite', 'dmlantern', 'dmmandala'], rim: ['dmwillow', 'oak', 'memorywillow', 'plumepalm', 'smokewillow'], floor: ['dmring', 'dmmorel', 'dmpitcher', 'moonwell', 'syruplamp', 'dmwhirl'] },
  water: { ledge: ['hyperleaf', 'heartcage', 'spongepump', 'flutedanemone', 'frothcoral'], rim: ['surgespire'], floor: ['spongepump', 'heartcage'] },
}
const RULES = { ledge: { ny: 0.45, y: [0.9, 8], tall: [0.8, 1.9], n: 11, gap: 2 }, rim: { ny: 0.3, y: [7, 12.5], tall: [2.4, 4.6], n: 8, gap: 2.6 }, floor: { ny: 0.55, y: [0.05, 1.6], tall: [0.5, 1.2], n: 8, gap: 1.6 } }
/** bigPlants(plan, rock, { quality }) -> sets like plantGorge's: library plants at about 3,000 triangles each. */
export function bigPlants(plan, rock, { quality = 1, triangles = 3200 } = {}) {
  const sets = [], stood = [], r = plan.rng('big'); for (const [spot, ids] of Object.entries(BIG[plan.medium])) {
    const R = RULES[spot], pool = r.fork(spot), kinds = [...ids].map(id => [pool.next(), id]).sort((a, b) => a[0] - b[0]).slice(0, spot === 'ledge' ? 4 : 3).map(k => k[1]), sites = surfaceSites(rock, r.fork(spot + 'sites'), 500, (p, n) => n[1] > R.ny && p[1] > R.y[0] && p[1] < R.y[1] && p[2] < -3 ? 0.3 + smooth(-28, -6, p[2]) : 0).filter(({ p }) => { if (stood.some(q => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < R.gap)) return false; if (stood.length > 99) return false; stood.push(p); return true }).slice(0, Math.round(R.n * quality * plan.long / 30))
    kinds.forEach((family, k) => { const mine = sites.filter((_, i) => i % kinds.length === k); if (!mine.length) return; let d; try { d = grow({ family, seed: 1 + (plan.seed * 7 + k) % 40, palette: paletteOf(plan, k), genes: { fallen: 0, fall: 0 } }, { detail: triangles < 2000 ? 0.16 : 0.26, triangles }) } catch { return } const mesh = simple(d), M = [], T = []; for (const { p, n } of mine) { const a = pool.range(0, 6.28), s = pool.range(...R.tall) / d.height; M.push(...matrixOf([p[0], p[1] - 0.05, p[2]], [n[0] * 0.12, 1, n[2] * 0.12], [Math.cos(a), 0, Math.sin(a)], s)); T.push(1, 1, 1) } sets.push({ kind: family, mesh, matrices: Float32Array.from(M), tints: Float32Array.from(T), count: mine.length, big: true }) })
  } return sets
}
/** The colours of this gorge as a palette for library plants, so they belong to it. Every other kind takes the second leaf colour. */
const paletteOf = ({ colours: c }, k = 0) => { const a = k & 1 ? c.leaf2 : c.leaf, b = k & 1 ? c.leaf : c.leaf2; return Object.fromEntries(Object.entries({ base: blend(a, c.rock, 0.6), stem: blend(a, c.moss2, 0.25), top: a, disc: blend(b, c.haze, 0.2), throat: c.moss, rim: blend(b, c.haze, 0.6), tip: blend(c.glow2, c.haze, 0.5), thread: c.haze, glow: k & 1 ? c.glow : c.glow2, glow2: k & 1 ? c.glow2 : c.glow }).map(([n, v]) => [n, toHex(v)])) }
/** A library plant as the small plants are: linear ink with its shade in it, one glow, how far it gives. */
export function simple(d) { const n = d.count, ink = new Float32Array(n * 3), glow = new Float32Array(n), lamp = new Float32Array(n * 3), flex = new Float32Array(n); for (let i = 0; i < n; i++) { const j = i * 4, ao = 0.45 + 0.55 * d.ink[j + 3] / 255; for (let k = 0; k < 3; k++) { ink[i * 3 + k] = (d.ink[j + k] / 255) ** 2 * ao; lamp[i * 3 + k] = (d.glow[j + k] / 255) ** 2 * 1.5 } glow[i] = d.glow[j + 3] / 255; flex[i] = clamp(d.position[i * 3 + 1] / d.height) ** 2 * 0.8 } return { kind: d.genome.family, position: d.position, normal: d.normal, ink, glow, lamp, flex, index: d.index.slice(0, d.solidCount + d.thinCount), count: n, triangles: (d.solidCount + d.thinCount) / 3, size: d.height } } // clear skins are left out: they need sorting
