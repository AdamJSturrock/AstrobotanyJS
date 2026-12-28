// The view: the path a visitor walks or floats along, and the big plants of the library that stand on the ledges. No three.js.
import { clamp, mix, smooth } from '../core/math.js'
import { blend, toHex } from '../core/color.js'
import { matrixOf, surfaceSites } from './place.js'
import { gorgePlan } from './plan.js'
import { growRock } from './rock.js'
import { createLight } from './light.js'
import { growFillers } from './flora.js'
import { lampsOf, nearestOf, plantGorge } from './place.js'
import { mossSites, mossTuft, polypTuft } from './moss.js'
import { noise } from '../core/noise.js'
import { SURFACES } from '../surface/recipes.js'
import { tileOf } from '../surface/tile.js'
import { bakeGround } from '../ground/bake.js'
import { GROUNDS } from '../ground/kinds.js' // not ground/index.js: that knows planets, and they every plant
import { fallSheet } from './fall.js'
import { lessOf } from './less.js'
import { gridOf } from './sight.js'
import { flightOf } from './flight.js'

/** What each level of quality spends. budget: triangles in one frame, the river's mirror and all; what is over it steps down to coarser meshes and cards (src/three/gorge-crowd.js). */
export const GORGE_QUALITY = {
  low: { cell: 0.3, plants: 0.5, moss: 34000, shoots: 5, detail: 0.5, triangles: 1800, hero: 7000, step: 0.55, mirror: 0.35, shafts: 6, halos: 90, skin: 256, dpr: 1.25, budget: 270000 },
  medium: { cell: 0.24, plants: 0.85, moss: 70000, shoots: 6, detail: 0.7, triangles: 2800, hero: 12000, step: 0.5, mirror: 0.5, shafts: 8, halos: 220, skin: 512, dpr: 1.5, budget: 700000 },
  high: { cell: 0.18, plants: 1.15, moss: 140000, shoots: 7, detail: 1, triangles: 4500, hero: 24000, step: 0.45, mirror: 0.75, shafts: 14, halos: 400, skin: 512, dpr: 2, budget: 1500000 },
}
/**
 * The growing itself, as a generator: it yields { genome, options } for every large plant it wants and is given back what grow() makes of it, or null. So whoever runs it may fetch a plant's code first
 * (examples/gorge/worker.js); growGorge() in index.js grows them on the spot. send, if given, gets the place as soon as one can stand in it, { first }, then large plants a few at a time, { more }, and at the end
 * their light, { light, lamps }; the whole of it comes back in the end either way. What was sent may be handed over: it is not read again.
 */
export function* gorgeInSteps(options = {}, say = () => {}, send = null) {
<<<<<<< HEAD
  const q = typeof options.quality === 'object' ? options.quality : GORGE_QUALITY[options.quality] ?? GORGE_QUALITY.low, plan = gorgePlan(options); say('stone'); const rock = growRock(plan, { cell: q.cell }); say('light')
  const grid = createLight(plan, { step: q.step }), spots = heroSpots(plan, rock, plan.rng('big').fork('herosites')), flight = flightOf(plan, { things: spots.map(({ p, tall }) => ({ p: [p[0], p[1] + tall * 0.5, p[2]], r: tall * 0.6, hero: true })) }), flown = nearestOf(flight.p); say('moss')
  const small = plantGorge(plan, rock, growFillers(plan, { detail: q.detail, each: q.shoots > 5 ? 2 : 1 }), { quality: q.plants, around: spots.map(({ p, tall }) => ({ p, tall, wide: tall * 0.55 })), flown }), lampOf = (sets, vents) => [...lampsOf(plan, sets), ...vents.map(v => ({ p: [v.x, v.h + 0.35, v.z], rgb: plan.colours.glow, power: 2.4 }))], shine = l => { for (const i of l) grid.add(i.p, i.rgb, i.power * 0.55); grid.settle(); return l.sort((a, b) => b.p[2] - a.p[2]) }, lamps = shine(lampOf(small, plan.vents))
  const path = Array.from({ length: 9 }, (_, i) => viewAt(plan, i / 8).eye), eye = p => { const f = flown(p); let d = f < 3 ? f * 1.9 : 99; for (const e of path) d = Math.min(d, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) * (e === path[0] ? 0.8 : 1.6)); return d }, carpets = growCarpets(plan, rock, q, eye), skins = growSkins(plan, q.skin), views = Array.from({ length: 41 }, (_, i) => { const { eye, at } = viewAt(plan, i / 40); return [...eye, ...at] })
  const { sd, wall, normal, bed, axis, rng, ...facts } = plan; void [sd, wall, normal, rng]; const out = { plan: facts, options: { seed: plan.seed, medium: plan.medium, look: plan.look, liquid: plan.liquid }, rock, sets: small, lamps: lamps.slice(0, q.halos), carpets, skins, light: grid.picture(), room: gridOf(grid), flight, views, quality: q, axis: Float32Array.from({ length: 65 }, (_, i) => axis(4 + (-plan.long - 4) * i / 64)), heroes: spots.map(s => s.p) }
  if (plan.medium === 'air') { out.fall = fallSheet(plan); const P = [], D = [], I = [], z0 = plan.back + 2.4, z1 = -plan.long + 0.6, n = Math.round((z0 - z1) / 0.45), c = Math.round((plan.W + 2.2) * 2 / 0.4); for (let j = 0; j <= n; j++) for (let i = 0; i <= c; i++) { const z = z0 + (z1 - z0) * j / n, x = axis(z) + (i / c - 0.5) * (plan.W + 2.2) * 2; P.push(x, 0, z); D.push(clamp(-bed(x, z) / 1.6), clamp(sd(x, 0, z, false) / 1.2 + 0.1)); if (i < c && j < n) { const a = j * (c + 1) + i; I.push(a, a + 1, a + c + 2, a, a + c + 2, a + c + 1) } } out.river = { position: Float32Array.from(P), depth: Float32Array.from(D), index: Uint32Array.from(I) } }
  say('far'); const { less, more } = lessOf(out, grid), light = [], few = []; out.less = less; out.parts = []; send?.({ first: { ...out, parts: [] } }); say('plants')
=======
  const q = typeof options.quality === 'object' ? options.quality : GORGE_QUALITY[options.quality] ?? GORGE_QUALITY.low, plan = planOf(options); say('stone'); const rock = growRock(plan, { cell: q.cell }); say('light')
  const L = plan.under ?? 0, low = p => L ? [p[0], p[1] - L, p[2]] : p, sink = (A, n) => { if (L) for (let i = 1; i < A.length; i += n) A[i] -= L; return A } // the reef is grown on its own floor, and handed over where it lies
  const grid = createLight(plan, { step: q.step }), spots = heroSpots(plan, rock, plan.rng('big').fork('herosites')), things = spots.map(({ p, tall }) => ({ p: low([p[0], p[1] + tall * 0.5, p[2]]), r: tall * 0.6, hero: true })), flight = L ? flightOf(joinPlans(gorgePlan({ ...options, under: null, medium: 'air' }), plan), { things: [...(options.things ?? []), ...things] }) : flightOf(plan, { things }), flown = nearestOf(L ? Float32Array.from(flight.p, (v, i) => i % 3 === 1 ? v + L : v) : flight.p); say('moss')
  const small = plantGorge(plan, rock, growFillers(plan, { detail: q.detail, each: q.shoots > 5 ? 2 : 1 }), { quality: q.plants, around: spots.map(({ p, tall }) => ({ p, tall, wide: tall * 0.55 })), flown }), lampOf = (sets, vents) => [...lampsOf(plan, sets), ...vents.map(v => ({ p: [v.x, v.h + 0.35, v.z], rgb: plan.colours.glow, power: 2.4 }))], shine = l => { for (const i of l) grid.add(i.p, i.rgb, i.power * 0.55); grid.settle({ skyPower: L ? 1.15 : 1 }); return l.map(i => ({ ...i, p: low(i.p) })).sort((a, b) => b.p[2] - a.p[2]) }, lamps = shine(lampOf(small, plan.vents))
  const path = Array.from({ length: 9 }, (_, i) => viewAt(plan, i / 8).eye), eye = p => { const f = flown(p); let d = f < 3 ? f * 1.9 : 99; for (const e of path) d = Math.min(d, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) * (e === path[0] ? 0.8 : 1.6)); return d }, carpets = growCarpets(plan, rock, q, eye), skins = growSkins(plan, q.skin), views = Array.from({ length: 41 }, (_, i) => { const { eye, at } = viewAt(plan, i / 40); return [...low(eye), ...low(at)] })
  const { sd, wall, normal, bed, axis, rng, slit, ...facts } = plan; void [sd, wall, normal, rng]; if (L) facts.over = gorgePlan({ ...options, under: null, medium: 'air' }).colours; if (L) facts.vents = plan.vents.map(v => ({ ...v, h: v.h - L })); const lit = () => { const p = grid.picture(); return { ...p, lo: low(p.lo) } }, out = { plan: facts, things, options: { ...(L && { under: true }), seed: plan.seed, medium: L ? 'air' : plan.medium, look: options.look, liquid: options.liquid }, rock: L ? { ...rock, position: sink(rock.position.slice(), 3) } : rock, sets: small, lamps: lamps.slice(0, q.halos), carpets, skins, light: lit(), room: { ...gridOf(grid), lo: low(grid.lo) }, flight, views, quality: q, axis: Float32Array.from({ length: 65 }, (_, i) => axis(4 + (-plan.long - 4) * i / 64)), heroes: spots.map(s => low(s.p)) }
  for (const s of small) sink(s.matrices.subarray(12), 16); for (const c of carpets) sink(c.sites.at, 4)
  if (plan.medium === 'air') { out.fall = fallSheet(plan); const P = [], D = [], I = [], z0 = plan.back + 2.4, z1 = -plan.long + 0.6, n = Math.round((z0 - z1) / 0.45), c = Math.round((plan.W + 2.2) * 2 / 0.4); for (let j = 0; j <= n; j++) for (let i = 0; i <= c; i++) { const z = z0 + (z1 - z0) * j / n, x = axis(z) + (i / c - 0.5) * (plan.W + 2.2) * 2; P.push(x, 0, z); const pool = smooth(-0.35, 0.25, slit(z) - Math.abs(x - axis(z))); D.push(clamp(-bed(x, z) / 1.6) + pool * 4, clamp(sd(x, 0, z, false) / 1.2 + 0.1)); if (i < c && j < n) { const a = j * (c + 1) + i; I.push(a, a + 1, a + c + 2, a, a + c + 2, a + c + 1) } } out.river = { position: Float32Array.from(P), depth: Float32Array.from(D), index: Uint32Array.from(I) } }
  say('far'); const { less, more } = lessOf(out, L ? { ...grid, lo: low(grid.lo) } : grid), light = [], few = []; out.less = less; out.parts = []; send?.({ first: { ...out, parts: [] } }); say('plants')
>>>>>>> 666c3655 (Gorge: who flies in it knows the same place as who grew it, also when no look was asked for)
  const part = () => { if (!few.length) return; const p = more(few.splice(0)); if (send) send({ more: p }); out.parts.push(p) }
  yield* bigPlants(plan, rock, { quality: q.plants, triangles: q.triangles, hero: q.hero, spots, flown, placed(set) { few.push(set); light.push(...lampOf([set], [])); if (few.length >= (out.parts.length ? 9 : 4)) part() } }); part()
  const late = shine([...light]).slice(0, Math.round(q.halos * 0.4)), picture = grid.picture(); if (send) { send({ light: picture, lamps: late }); return null } out.light = picture; out.lamps.push(...late); out.sets = [...small, ...out.parts.flatMap(p => p.sets)]; return out
}
/** The skins of the stone, as pictures that repeat: broken rock, and under water two living crusts and the coral rubble of the floor. { size, layers: RGBA8, one after another (slopes, height, light: see src/surface/tile.js), names, ground? }. */
export function growSkins(plan, size = 256) {
  const wet = plan.medium === 'water', r = plan.rng('skins'), first = ids => ids.find(id => SURFACES[id]), crusts = ['papillae', 'labyrinth', 'reticulate', 'druse', 'crust'].filter(id => SURFACES[id]).map(id => [r.next(), id]).sort((a, b) => a[0] - b[0]).map(k => k[1]), names = [first(wet ? ['barnacled', 'brokenstone', 'crust'] : ['brokenstone', 'crust']), ...(wet ? crusts.slice(0, 2) : [])], layers = new Uint8Array(size * size * 4 * names.length); names.forEach((id, i) => layers.set(tileOf(id, size).data, i * size * size * 4)); const out = { size, layers, names }
  if (wet) { const C = plan.colours, K = GROUNDS.coralrubble, ink = { rock: C.rock, rockDark: blend(C.rock, [0, 0, 0], 0.4), rockPale: blend(C.sand, C.rock2, 0.3), bone: blend(C.sand, [1, 1, 1], 0.35), coral: blend(C.leaf, C.moss, 0.5), pig: C.leaf2, pig2: C.leaf, leaf: C.leaf, leafDark: C.moss2, leafPale: blend(C.leaf, C.haze, 0.5), iceDeep: blend(C.deep, C.haze, 0.25), ice: C.haze, gem: C.glow2, bark: C.rock2, glow: C.glow, glow2: C.glow2 }, g = bakeGround({ kind: 'coralrubble', name: K.name, seed: plan.seed, size: K.size, relief: K.relief, pulse: K.pulse, soft: K.soft, wind: K.wind, film: K.film, fire: 0, frost: 0, dust: 0, wet: 0, colours: Object.fromEntries(Object.entries(ink).map(([k, v]) => [k, toHex(v)])) }, { size: size * 2 }), n = g.size, map = new Uint8Array(n * n * 4), bump = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const j = i * 4; map.set([g.colour[j], g.colour[j + 1], g.colour[j + 2], g.height[i]], j); bump.set([g.normal[j], g.normal[j + 1], g.occlusion[i], Math.max(g.glow[j], g.glow[j + 1], g.glow[j + 2])], j) } out.ground = { size: n, metres: g.metres, map, bump } }
  return out
}
/** What covers the stone: moss in air; under water open polyps in shoals, with turf between them, on walls and ceilings too. [{ kind, sites, tuft, colours: [shade, light], lit }], lit: which share of the tufts stays dark. */
export function growCarpets(plan, rock, q, eye) {
  const C = plan.colours, seed = plan.seed; if (plan.medium === 'air') return [{ kind: 'moss', sites: mossSites(rock, { count: q.moss * 1.6, eye, reach: 7, seed }), tuft: mossTuft({ shoots: q.shoots, seed }), colours: [C.moss2, C.moss], lit: 0.965 }]
  const shoal = (p, k) => smooth(-0.12, 0.12, noise(p[0] * 0.55 + k, p[1] * 0.55, p[2] * 0.55) + 0.45 * noise(p[0] * 1.7, p[1] * 1.7 + k, p[2] * 1.7)), full = Math.round(q.moss * 0.75)
  return [{ kind: 'polyps', sites: mossSites(rock, { count: full, eye, reach: 4.6, seed, size: q.shoots > 5 ? [0.04, 0.095] : [0.045, 0.1], cover: p => shoal(p, seed) }), tuft: polypTuft({ polyps: q.shoots > 6 ? 3 : q.shoots > 5 ? 2 : 1, seed }), colours: [blend(C.moss2, C.leaf, 0.35), blend(C.moss, C.haze, 0.15)], lit: 0.86 },
    { kind: 'cups', sites: mossSites(rock, { count: Math.round(full * 0.5), eye, reach: 4.6, seed: seed + 1, size: [0.05, 0.115], cover: p => shoal(p, seed + 40) * (1 - shoal(p, seed)) }), tuft: polypTuft({ polyps: 1, seed: seed + 1 }), colours: [C.leaf2, blend(C.leaf2, C.haze, 0.5)], lit: 0.7 },
    { kind: 'turf', sites: mossSites(rock, { count: full, eye, reach: 4.6, seed: seed + 2, size: [0.05, 0.13], cover: (p, n) => (1 - shoal(p, seed)) * (0.55 + 0.45 * n[1]) }), tuft: mossTuft({ shoots: q.shoots, seed }), colours: [C.moss2, blend(C.leaf, C.moss, 0.4)], lit: 0.99 }]
}
/** The arrays in it, to hand over from a worker without copying. */
export const transfers = o => { const seen = new Set(), walk = v => { if (ArrayBuffer.isView(v)) seen.add(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(walk) }; walk(o); return [...seen] }

/** Where the visitor is at s 0..1 of the way: { eye, at, fov, fog, shafts, exposure }. aspect: width over height, a phone looks a little wider. */
export function viewAt(plan, s = 0, aspect = 1.6) {
  const z = mix(1.6, -plan.long + 7, s), off = -plan.near * plan.W * 0.16 * (1 - s), eye = [plan.axis(z) + off, 1.75 + 0.5 * Math.sin(s * 9) * s + (plan.medium === 'water' ? 1.4 : 0), z], ahead = z - 11, at = [plan.axis(ahead) * (0.55 + 0.3 * s) + plan.fallX * 0.45 * (1 - s) * (plan.medium === 'water' ? 0 : 1) + eye[0] * (plan.medium === 'water' ? 0.45 : 0) * (1 - s), eye[1] + 0.8, ahead]
  return { eye, at, fov: aspect < 1 ? 64 : 47, fog: plan.medium === 'water' ? 0.03 : 0.025, shafts: plan.medium === 'water' ? 0.5 : 0.62, exposure: 0.95 }
}
/**
 * Library plants by the place they take: hero (four of them, right where you stand), near (beside the path), ledge, wall, hang (upside down
 * from lips and arches), floor, rim. Each seed draws its own kinds from every list. The rule for this list: in grey outline nobody could
 * name an Earth plant.
 */
export const BIG = {
  air: {
    hero: ['opticstalk', 'alveolisac', 'sfpuppetorchid', 'kinxorrery', 'sfslimevat', 'cochleaspire', 'weatherjar', 'surcondenser', 'potiongourd', 'gravitywell'],
    near: ['beckoner', 'ovumclutch', 'tesseroot', 'sfwalllung', 'lurewort', 'dmwhirl', 'dttribrachidium', 'octapod', 'sfvenomquill', 'homunculuspod'],
    ledge: ['ribvault', 'cliffordine', 'nerveplexus', 'kinxastrolabe', 'abyribcage', 'surhourglass', 'dmpitcher', 'phycatenoid', 'cospenrose', 'membranekite', 'bojawtrap', 'coswormhole', 'dmcage'],
    wall: ['gutvine', 'nebulaegg', 'kinxklein', 'octapod', 'cliffordine', 'sfwalllung'], hang: ['nerveplexus', 'alveolisac', 'nebulaegg', 'ovumclutch', 'sfvenomquill', 'bogristlefan'],
    floor: ['dtconophyton', 'syruplamp', 'homunculuspod', 'beckoner', 'tesseroot', 'dmwhirl'], rim: ['dmlantern', 'dmcross', 'backbone', 'kinxtensegrity', 'gravitywell', 'phasearch'],
  },
  water: {
    hero: ['heartcage', 'spongepump', 'surgespire', 'flutedanemone', 'dtcrinoid', 'sfbulbbush', 'abyciliacrown', 'hyperleaf'],
    near: ['anemone', 'braindome', 'discanemone', 'frothcoral', 'clamwort', 'cupcolony', 'discpolyp', 'dtarchaeocyath', 'coralbloom', 'bowlcoral', 'gyroidsponge', 'shurchin', 'shfernseam'],
    ledge: ['staghorn', 'tubesponge', 'organpipe', 'frilledcolumn', 'foldsponge', 'nervecoral', 'dtcharnia', 'lettucecoral', 'filamentcup', 'jadefrill', 'veilcorals'],
    wall: ['seafan', 'needlefan', 'capillaryfan', 'synapsefan', 'tallycoral', 'wireplume', 'dtdickinsonia'], hang: ['softree', 'spawncurtain', 'chalktuft', 'raftfern', 'ribbonbed'],
    floor: ['driftcoral', 'braincoral', 'sfcovetree', 'hexacoral', 'shconch', 'shsteeple', 'shpagoda', 'furplushcoral'], rim: ['kelp', 'rufflekelp', 'sugarkelp', 'bmsargassum', 'surgespire'],
  },
}
/** Where each stands: ny which way the rock faces, y height, tall metres, n how many at quality 1 in a gorge 30 m long, gap between them, kinds how many kinds at the least (more on the better levels), up how far it stands up from the rock's own direction, far how deep into the gorge, tris share of the triangles. */
const SPOTS = {
  near: { ny: [0.2, 1], y: [0.15, 4.2], tall: [0.55, 1.15], n: 32, gap: 0.7, off: 1.25, kinds: 4, up: 0.8, path: 5.5, tris: 1 }, ledge: { ny: [0.45, 1], y: [0.9, 8], tall: [0.8, 1.8], n: 15, gap: 1.7, kinds: 4, up: 0.9, tris: 0.9 },
  wall: { ny: [-0.35, 0.45], y: [0.8, 7], tall: [0.5, 1.15], n: 12, gap: 1.1, kinds: 2, up: 0.3, tris: 0.8 }, hang: { ny: [-1, -0.3], y: [2.6, 11], tall: [0.6, 1.5], n: 9, gap: 1.3, kinds: 2, up: -1, tris: 0.7 },
  floor: { ny: [0.5, 1], y: [0.03, 1.6], tall: [0.4, 1.1], n: 10, gap: 1.2, kinds: 2, up: 0.9, tris: 0.7 }, rim: { ny: [0.3, 1], y: [7, 12.5], tall: [2, 4], n: 7, gap: 2.4, kinds: 2, up: 1, tris: 0.8 },
}
const WET = { near: { y: [-7, 5.5], n: 95, path: 6.5, gap: 0.5, off: 0.9, kinds: 5, tall: [0.5, 1.15] }, ledge: { y: [-3, 9], n: 36, gap: 1.1 }, wall: { y: [-2, 9], n: 60, gap: 0.65, kinds: 3 }, hang: { y: [0.5, 11], n: 24, gap: 0.9 }, floor: { y: [-9, 0.8], n: 26, gap: 0.9 }, rim: { y: [-6, 11], ny: [0.4, 1], n: 22, gap: 1.5, tall: [2.2, 5] } } // the reef is fuller
/** Four places right before the first view: one low in each corner, and two a little further on that a narrow screen sees too. */
function heroSpots(plan, rock, r) {
  const { eye, at } = viewAt(plan, 0), F = [0, 1, 2].map(i => at[i] - eye[i]), l = Math.hypot(...F), f = F.map(v => v / l), h = Math.hypot(f[0], f[2]), s = [-f[2] / h, 0, f[0] / h], u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]], T = Math.tan(47 * Math.PI / 360), side = -plan.near || 1, dotp = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const sites = surfaceSites(rock, r, 5000, (p, n) => n[1] > 0.1 && p[2] < 0.6 && p[2] > -8 ? 1 : 0), out = []; for (const [x, y, d, tall] of [[-0.62, -0.34, 2.9, 1.45], [0.62, -0.34, 3.1, 1.45], [0.25 * side, -0.2, 5, 1.35], [-0.25 * side, -0.16, 5.6, 1.4]]) {
    let best = null, least = 1e9; for (const { p, n } of sites) { if (out.some(o => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < 1.3)) continue; const q = [p[0] - eye[0], p[1] + tall * 0.5 - eye[1], p[2] - eye[2]], z = dotp(q, f); if (z < 1.8 || Math.hypot(q[0], q[2]) > 7.6) continue; const X = dotp(q, s) / z / T / 1.6, Y = dotp(q, u) / z / T, c = (X - x) ** 2 * (Math.abs(x) < 0.4 ? 14 : 5) + (Y - y) ** 2 * 1.4 + ((z - d) / 3) ** 2 + (1 - n[1]) * 0.12; if (c >= least) continue; let clear = true; for (let k = 1; k < 9 && clear; k++) clear = plan.sd(eye[0] + q[0] * k / 9, eye[1] + q[1] * k / 9, eye[2] + q[2] * k / 9, false) > 0.12; if (clear) { best = p; least = c } }
    if (best) out.push({ p: best, tall, turn: Math.atan2(eye[0] - best[0], eye[2] - best[2]) })
  } return out
}
/** What is asked of grow() for one large plant. */
const wantOf = (plan, family, k, tris, detail) => ({ genome: { family, seed: 1 + (plan.seed * 7 + k) % 40, palette: paletteOf(plan, k), genes: { fallen: 0, fall: 0 } }, options: { detail, triangles: tris } }), leafy = triangles => triangles < 2000 ? 0.16 : 0.26
/** Each spot's kinds, drawn from its list; no kind stands in two. */
const drawKinds = (plan, r, used, spot, n) => { const q = r.fork('kinds' + spot), kinds = BIG[plan.medium][spot].filter(id => !used.has(id)).map(id => [q.next(), id]).sort((a, b) => a[0] - b[0]).slice(0, n).map(k => k[1]); kinds.forEach(k => used.add(k)); return kinds }
/** Every large plant a place will ask for, in that order, known before its stone is: so others may fetch or grow them meanwhile. A spot without room for a kind leaves some out. */
export function plantsFor(options = {}) {
  const plan = gorgePlan(options), q = typeof options.quality === 'object' ? options.quality : GORGE_QUALITY[options.quality] ?? GORGE_QUALITY.low, r = plan.rng('big'), used = new Set(), out = drawKinds(plan, r, used, 'hero', 4).map((f, k) => wantOf(plan, f, k, q.hero, 0.55)); let k = 4
  for (const spot in SPOTS) { const R = { ...SPOTS[spot], ...(plan.medium === 'water' && WET[spot]) }; for (const f of drawKinds(plan, r, used, spot, R.kinds + (q.plants > 1 ? 1 : 0))) out.push(wantOf(plan, f, k++, q.triangles * R.tris, leafy(q.triangles))) } return out
}
/** bigPlants(plan, rock, { quality, triangles }), a generator like gorgeInSteps -> sets like plantGorge's: library plants, 14 to 20 kinds. A set with `data` is a hero: the full plant, for a renderer that can let it live. */
export function* bigPlants(plan, rock, { quality = 1, triangles = 3200, hero = triangles * 4, spots = null, flown = () => 9, placed = () => {} } = {}) {
  const sets = [], stood = [], r = plan.rng('big'), used = new Set(), more = quality > 1 ? 1 : 0, path = Array.from({ length: 13 }, (_, i) => viewAt(plan, i / 12).eye), near = p => { let d = 99; for (const e of path) d = Math.min(d, Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2])); return d }
  const draw = (spot, n) => drawKinds(plan, r, used, spot, n)
  const wide = d => { let w = 0; for (let i = 0; i < d.position.length; i += 3) w = Math.max(w, Math.hypot(d.position[i], d.position[i + 2])); return w }
  spots ??= heroSpots(plan, rock, r.fork('herosites')); let nth = 0; for (const family of draw('hero', spots.length)) { const k = nth++, d = yield wantOf(plan, family, k, hero, 0.55); if (!d) continue; const { p, tall, turn } = spots[k], s = Math.min(tall / d.height, 0.8 / wide(d)); stood.push(p); sets.push({ kind: family, spot: 'hero', mesh: simple(d), data: d, matrices: Float32Array.from(matrixOf([p[0], p[1] - 0.04, p[2]], [0, 1, 0], [Math.sin(turn), 0, Math.cos(turn)], s)), tints: Float32Array.of(1, 1, 1), count: 1, big: true, tall: d.height * s, wide: wide(d) * s }); placed(sets.at(-1)) }
  const heroes = [...stood]; let k = 4; for (const spot in SPOTS) {
    const R = { ...SPOTS[spot], ...(plan.medium === 'water' && WET[spot]) }, q = r.fork(spot), kinds = draw(spot, R.kinds + more), want = Math.round(R.n * quality ** 0.7 * plan.long / 30), sites = []
    for (const o of surfaceSites(rock, r.fork(spot + 'sites'), 900, (p, n) => n[1] > R.ny[0] && n[1] < R.ny[1] && p[1] > R.y[0] && p[1] < R.y[1] && p[2] < 0.8 ? 0.25 + smooth(-28, -5, p[2]) : p[2] < plan.back ? 0.6 : 0)) { if (sites.length >= want + Math.ceil(want * 0.3)) break; const d = near(o.p); if (d < 1.15 || flown(o.p) < 0.75 || (R.path && d > R.path) || heroes.some(q => Math.hypot(q[0] - o.p[0], q[2] - o.p[2]) < (R.off ?? 1.1)) || stood.some(q => Math.hypot(q[0] - o.p[0], q[1] - o.p[1], q[2] - o.p[2]) < R.gap)) continue; stood.push(o.p); sites.push(o) }
    for (const [j, family] of kinds.entries()) {
      const mine = sites.filter((_, i) => i % kinds.length === j), d = mine.length ? yield wantOf(plan, family, k++, triangles * R.tris, leafy(triangles)) : null; if (!d) continue; const w = wide(d), M = [], T = [], mesh = simple(d); mine.length = Math.ceil(mine.length * Math.min(1, triangles * R.tris * 1.3 / mesh.triangles)) // a kind that cannot be thinned stands fewer times
      for (const { p, n } of mine) { const a = q.range(0, 6.28), reach = Math.min(near(p), flown(p) * 1.25), t = q.range(...R.tall), s = Math.min(t / d.height, t * 0.8 / w, Math.max(0.3, reach * 0.42) / w, Math.max(0.35, flown(p) * 0.72) / d.height), up = R.up < 0 ? [n[0] * 0.15, -1, n[2] * 0.15] : n.map((v, i) => v * (1 - R.up) + (i === 1 ? R.up : 0)); M.push(...matrixOf(p.map((v, i) => v - n[i] * 0.05), up, spot === 'wall' ? [n[0], 0.2, n[2]] : [Math.cos(a), 0, Math.sin(a)], s)); T.push(1, 1, 1) }
      sets.push({ kind: family, spot, mesh, matrices: Float32Array.from(M), tints: Float32Array.from(T), count: mine.length, big: true }); placed(sets.at(-1))
    }
  } return sets
}
/** A reef wears more colours than its rock: amber, rose, lilac, lime and ember, linear. */
const REEF = [[0.82, 0.36, 0.05], [0.8, 0.1, 0.28], [0.34, 0.14, 0.72], [0.4, 0.62, 0.08], [0.86, 0.15, 0.05]]
/** The colours of this gorge as a palette for library plants, so they belong to it. Every other kind takes the second leaf colour. */
const paletteOf = ({ colours: c, medium }, k = 0) => { const more = medium === 'water' ? [[c.leaf, c.leaf2], [REEF[k % 5], c.glow2], [c.leaf2, c.moss], [REEF[(k + 2) % 5], c.leaf]][k & 3] : null, [a, b] = more ?? (k & 1 ? [c.leaf2, c.leaf] : [c.leaf, c.leaf2]); return Object.fromEntries(Object.entries({ base: blend(a, c.rock, 0.6), stem: blend(a, c.moss2, 0.25), top: a, disc: blend(b, c.haze, 0.2), throat: c.moss, rim: blend(b, c.haze, 0.6), tip: blend(c.glow2, c.haze, 0.5), thread: c.haze, glow: k & 1 ? c.glow : c.glow2, glow2: k & 1 ? c.glow2 : c.glow }).map(([n, v]) => [n, toHex(v)])) }
/** A library plant as the small plants are: linear ink with its shade in it, one glow, how far it gives. */
export function simple(d) { const n = d.count, ink = new Float32Array(n * 3), glow = new Float32Array(n), lamp = new Float32Array(n * 3), flex = new Float32Array(n); for (let i = 0; i < n; i++) { const j = i * 4, ao = 0.45 + 0.55 * d.ink[j + 3] / 255; for (let k = 0; k < 3; k++) { ink[i * 3 + k] = (d.ink[j + k] / 255) ** 2 * ao; lamp[i * 3 + k] = (d.glow[j + k] / 255) ** 2 * 1.5 } glow[i] = d.glow[j + 3] / 255; flex[i] = clamp(d.position[i * 3 + 1] / d.height) ** 2 * 0.8 } return { kind: d.genome.family, position: d.position, normal: d.normal, ink, glow, lamp, flex, index: d.index.slice(0, d.solidCount + d.thinCount), clear: d.index.slice(d.solidCount + d.thinCount), count: n, triangles: (d.solidCount + d.thinCount) / 3, size: d.height, reacts: 0.35 } } // clear: the glass, drawn after the rest
