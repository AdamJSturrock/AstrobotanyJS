// The fruit of any plant, as a thing of its own: the same shape, size, skin, colours and light as it hangs there, and an inside that
// belongs to that species. Three-free.
//
//   fruitOf(genome, { organ })   small JSON { kind: 'fruit', plant, noun, group, what, inside, from }   what this plant bears, or one organ of it
//   seedFor(genome)              its seed: seedOf() of src/seeds, or the one it was given
//   sliceFruit(fruit | seed, { cuts, detail })   the knife of parts/larder.js, for these too       growFruit(fruit, { form, detail })   served like a larder fruit
//   bearingOf(genome)            what genome.bearing asks for, spelled out
//
// Where the shape comes from ("from"): 'plant' an organ measured off the grown plant (parts/harvest-scan.js); 'dial' the Fruit dial's kind, measured
// the same way; 'given' a fruit it was given; 'drawn' the plant shows none, so its species' own is drawn from parts/harvest-bodies.js.
//
// genome.bearing (absent: the plant stays as it always was)
//   0..1  hang its own fruit on it, this many        'none'  it bears nothing        'random' | 'wild'  another plant's fruit, a likely one | anything at all
//   seeds in it: 'own' (as many as suit its kind) | 'none' | a number. They are the plant's real seeds, seedOf(plant): what you take out grows into it
//   { fruit: a larder id, a family id or a genome,  seed: a seed body or a genome,  amount: 0..1,  draw: 'random' | 'wild',  n: which throw,  colours: 'own',  seeds }
import { hex } from '../core/color.js'
import { Paint, solid, Soup, W } from '../core/cut.js'
import { clamp, cross, dot, GOLDEN, mix, norm, smooth, sub } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'
import { PlantMesh } from '../core/mesh.js'
import { paint, PALETTES } from '../core/palette.js'
import { Rng } from '../core/rng.js'
import { FAMILIES } from '../families/registry.js'
import '../families/larder.js'
import '../families/larder-veg.js'
import { HOOKS, resolve } from '../genome.js'
import { grow } from '../grow.js'
import { ROLE } from '../motion.js'
import { harvestOf } from '../play/harvest.js'
import { growSeed, SEED_BODIES, seedOdds, seedOf } from '../seeds/index.js'
import { bindToHost, drawStalk, FRUIT_BODIES, FRUIT_KINDS, gatherSites } from './fruits-pass.js'
import { shapeFor } from './harvest-bodies.js'
import './harvest-insides.js'
import './food-insides.js'
import './food-insides-2.js'
import { piecesOf, scan } from './harvest-scan.js'
import { bearsOf, bestCut, suits, WHATS } from './harvest-table.js'
import { bitsOf } from './larder-skins.js'
import { RINDS } from './larder-stuff.js'
import { ball, DWELLERS } from './larder-things.js'
import { buildLarder, fruitOf as solidOf, LARDER, lay, PIECES, serve, sliceFruit } from './larder.js'
export { bearsOf, bestCut, WHATS }

const { abs, sin, cos, min, max, floor, round, PI, hypot, sqrt } = Math, bell = x => Math.exp(-x * x)
/** Keep the last few answers. */
const stores = []
/** Forget every plant and fruit kept (the Studio, when a part of one had still to be fetched). */
export const forgetFruit = () => stores.forEach(m => m.clear())
const keep = most => { const m = new Map(); stores.push(m); return (key, make) => { if (m.has(key)) { const v = m.get(key); m.delete(key); m.set(key, v); return v } const v = make(); m.set(key, v); if (m.size > most) m.delete(m.keys().next().value); return v } }

/** What genome.bearing asks for: { amount, none, fruit, seed, draw, n, colours }, or null when it asks for nothing. */
export function bearingOf({ bearing: b } = {}) {
  if (b === undefined || b === null) return null; const o = typeof b === 'object' ? { ...b } : b === 'none' || b === 0 ? { none: true } : typeof b === 'number' ? { amount: b } : b === 'random' || b === 'wild' ? { draw: b } : { fruit: b }
  if (o.fruit === 'none') { o.none = true; delete o.fruit } return { ...o, amount: clamp(o.amount ?? 0.7), n: o.n ?? 1 }
}
const larder = id => FAMILIES.get(id)?.habitat === 'larder'
/** The donor a throw of the dice gives a plant: a larder id or a family id. The same plant, mode and number always give the same one. */
function draw(plant, mode, n) {
  const r = new Rng(`bearing:${plant.family}:${plant.seed}:${mode}:${n}`), host = bearsOf(plant.family), all = [...FAMILIES.values()].filter(f => f.id !== plant.family).map(f => f.id)
  if (mode === 'wild') return r.chance(0.5) ? r.pick(all.filter(larder)) : r.pick(all.filter(id => !larder(id)))
  return r.weighted(Object.fromEntries(all.map(id => [id, larder(id) ? host.group === 'fruit' ? 0.5 : 0 : max(0, suits(plant.family, id) - 0.3) ** 2])))
}

// ---- The plant, grown once for all that is asked of it.
const grown = keep(5), plain = g => { const { bearing, name, ...rest } = g; return rest }, plantOf = (g, bearing = false) => { const p = bearing ? g : plain(g); return grown(JSON.stringify(p), () => { const d = grow(p, { detail: 1 }); return { d, organs: harvestOf(d, { most: 60 }) } }) }
const trisOf = ({ d, organs }, id) => { const out = [], of = organs.organOf; for (let t = 0; t < d.index.length; t += 3) if (of[d.index[t]] === id && of[d.index[t + 1]] === id && of[d.index[t + 2]] === id) out.push(t); return out }
// Fruit made of many beads: no one piece of them is the fruit, so these go by what the play layer calls an organ.
const BEADS = new Set('fruitgrape fruitraspberry fruitpineapple cropwheat croprice grainfield herbpot runnerberry kinseagrape spicepepper crophops vegbroccoli vegcauliflower furangora'.split(' '))
/** This plant's fruit as a scan: the roundest closed piece of it of some size, of which there are most, with whatever small things sit on it. */
function ownFruit(plant, id) {
  const { d } = plant, all = [], P = d.position, I = d.index, size = p => hypot(...sub(p.hi, p.lo)), tall = hypot(...sub(d.max, d.min)); if (!BEADS.has(id)) {
    for (let t = 0; t < I.length; t += 3) all.push(t); const pieces = piecesOf(d, all).filter(p => p.volume > 0).slice(0, 700), round = p => { const s = [0, 0, 0]; for (const t of p.tris) { const v = c => { const i = I[t + c] * 3; return [P[i], P[i + 1], P[i + 2]] }, a = v(0), n = cross(sub(v(1), a), sub(v(2), a)); for (let c = 0; c < 3; c++) s[c] += n[c] / 2 } return hypot(...s) > p.area * 0.06 ? 0 : 113.1 * p.volume ** 2 / p.area ** 3 } // 1 for a ball, near 0 for a leaf; open shells are out
    const good = pieces.filter(p => size(p) > tall * 0.03 && size(p) < tall * 0.75).map(p => ({ p, k: round(p) })).filter(o => o.k > 0.16), like = o => good.filter(q => size(q.p) > size(o.p) * 0.5 && size(q.p) < size(o.p) * 2).length; let best = null, top = 0; for (const o of good.slice(0, 160)) { const k = o.k ** 0.7 * sqrt(size(o.p) / tall) * (0.6 + 0.4 * min(1, like(o) / 4)) * (o.p.c[1] < d.max[1] * 0.02 ? 0.7 : 1); if (k > top) { top = k; best = o.p } }
    if (best) { const r = size(best), e = r * 0.07, on = pieces.filter(p => p === best || size(p) < r * 1.35 && [0, 1, 2].every(k => p.hi[k] > best.lo[k] - e && p.lo[k] < best.hi[k] + e && p.lo[k] > best.lo[k] - r * 0.75 && p.hi[k] < best.hi[k] + r * 0.75) && !(p.volume > best.volume * 0.35 && round(p) > 0.16)), tris = on.flatMap(p => p.tris), s = scan(d, tris, { at: [(best.lo[0] + best.hi[0]) / 2, best.hi[1] + r, (best.lo[2] + best.hi[2]) / 2], body: 0.6 }); if (s) return s }
  }
  const o = bestOrgan(plant); return o && scan(d, trisOf(plant, o.id), { at: o.at })
}
/** The organ that is this plant's fruit: of the likeliest dozen the one that is most of all a solid body, not leaves round a small one. */
function bestOrgan(plant) {
  const all = plant.organs, list = all.filter(o => o.kind === 'fruit'), some = (list.length ? list : all.filter(o => o.kind !== 'leaf')), from = [...(some.length ? some : all)].sort((a, b) => b.want - a.want || b.radius - a.radius).slice(0, 14); let best = null, top = 0, big = Math.max(...from.map(o => o.radius))
  for (const o of from) { const p = piecesOf(plant.d, trisOf(plant, o.id))[0]; if (!p) continue; const k = p.volume / (4.19 * o.radius ** 3) * (0.35 + 0.65 * o.radius / big); if (k > top * 1.02) { top = k; best = o } } return best ?? from[0] ?? null
}
/**
 * fruitOf(genome, { organ, data }) -> what this plant bears, as small JSON. With `organ` (one of harvestOf()'s, or { at, centre, radius }) it is
 * that very organ, whatever it is, and carries `organ`. data: the plant's mesh data at detail 1, if you have it, saves growing it again.
 * noun: what to call it ('Fruit', 'Nut', 'Spore case'); fruitless: true when the plant sets no fruit, vegetable, nut or pod but spores, eggs, polyps...
 */
export function fruitOf(genome, { organ = null, data = null, seeds = null } = {}) {
  if (genome.kind === 'fruit') return seeds === null ? genome : { ...genome, seeds }
  const plant = resolve(genome), b = bearingOf(plant), t = bearsOf(plant.family, plant.edition), out = { kind: 'fruit', plant, noun: t.noun, group: t.group, fruitless: t.fruitless, what: t.what, inside: t.inside, from: 'drawn', seeds: t.seeds }, count = seeds ?? b?.seeds ?? 'own', made = f => { f.seeds = count === 'own' ? f.fruitless ? 'none' : f.what === t.what && f.inside === t.inside ? t.seeds : HOLDS[f.inside] ?? 'few' : count; return f }
  if (data) grown(JSON.stringify(organ && b ? plant : plain(plant)), () => ({ d: data, organs: harvestOf(data, { most: 60 }) }))
  if (organ) Object.assign(out, { from: 'plant', organ: { at: round3(organ.at), centre: round3(organ.centre), radius: +organ.radius.toFixed(5) } })
  if (organ && organ.kind !== 'fruit' && organ.kind !== undefined) { const like = ORGAN[organ.kind]; if (like) Object.assign(out, { what: like[0], noun: like[1], group: like[2], inside: WHATS[like[0]] && t.what !== like[0] ? new Rng(`organ:${plant.family}:${organ.kind}`).weighted(WHATS[like[0]][2]) : t.inside }) }
  if (b?.none) return organ ? made(out) : { ...out, none: true }
  const from = b?.fruit ?? (b?.draw ? draw(plant, b.draw, b.n) : null)
  if (from) {
    const hero = typeof from === 'string' ? larder(from) ? { family: from, seed: FAMILIES.get(from).poster ?? 1 } : { family: from, seed: plant.seed } : from, id = hero.family; if (!FAMILIES.has(id)) throw new Error(`Unknown fruit "${id}"`)
    const like = larder(id) ? { noun: FAMILIES.get(id).group === 'vegetable' ? 'Vegetable' : 'Fruit', group: FAMILIES.get(id).group ?? 'fruit', fruitless: false, what: 'hero', inside: null } : bearsOf(id, hero.edition ?? resolve(hero).edition); return made({ ...out, noun: like.noun, group: like.group, fruitless: like.fruitless, what: like.what, inside: like.inside, from: 'given', given: hero, ...(b.colours === 'own' ? { colours: 'own' } : {}), ...(organ ? { organ: out.organ } : {}) })
  }
  if (organ) return made(out)
  if (t.own) return made({ ...out, from: 'plant' })
  if (plant.genes.fruit > 0.01 && !(FAMILIES.get(plant.family).genes?.fruit?.[4] && FAMILIES.get(plant.family).genes.fruit[4] !== 'fruit')) { const k = dialKind(plant), [what, inside, noun, group] = DIAL[k]; return made({ ...out, from: 'dial', dial: k, what, inside, noun, group, fruitless: false }) }
  return made(out)
}
const HOLDS = { drupe: 'one', kernel: 'one', grains: 'one', locules: 'many', chambers: 'many', scales: 'many', roe: 'many', cob: 'many', rays: 'outside' }
const round3 = p => p.map(v => +v.toFixed(5)), ORGAN = { head: ['capsule', 'Head', 'seed head'], pod: ['spores', 'Pod', 'pod'], root: ['tuber', 'Root', 'vegetable'], crystal: ['crystal', 'Crystal', 'crystals'], growth: ['bud', 'Bud', 'cuttings'], leaf: ['bud', 'Leaf', 'cuttings'] }
const dialKind = g => { const n = Number(g.genes.fruitKind) || 0; return n < 0.5 ? new Rng(`grow:${g.family}:${g.seed}`).fork('fruit:kind').pick(FRUIT_KINDS) : FRUIT_KINDS[clamp(round(n) - 1, 0, FRUIT_KINDS.length - 1)] }
/** The Fruit dial's 28 kinds: [what, inside, noun, group]. */
const DIAL = Object.fromEntries(Object.entries({ berry: 'berry/locules', drupe: 'drupe/drupe', pome: 'pome/pips', citrus: 'citrus/prism', pod: 'pod/peas', nut: 'nut/kernel', cone: 'cone/scales', aggregate: 'berry/rays', multiple: 'cone/scales', gourd: 'melon/locules', capsule: 'capsule/chambers', trunk: 'melon/roe', banana: 'horn/rays', pineapple: 'cone/scales', apple: 'pome/pips', pear: 'pome/pips', cherry: 'drupe/drupe', mango: 'drupe/drupe', grape: 'berry/roe', strawberry: 'berry/rays', coconut: 'coconut/kernel', dragonfruit: 'dragon/galaxy', durian: 'dragon/comb', pomegranate: 'hip/comb', fig: 'fig/roe', starfruit: 'star/pips', avocado: 'drupe/drupe', chilli: 'horn/locules' }).map(([k, v]) => { const [w, i] = v.split('/'); return [k, [w, i, k === 'multiple' || k === 'pineapple' || k === 'banana' || k === 'chilli' ? 'Fruit' : WHATS[w][0], k === 'multiple' || k === 'pineapple' ? 'fruit' : WHATS[w][1]]] }))

/** What a player picked (the play layer's 'picked' event), as a fruit: the very organ that hung there. For playLayer's `pieces` and createSlicer(). */
export const pickedFruit = e => fruitOf(e.plant.kind.genome, { organ: e.organ })
/** Its seed: the one it was given, else its own. */
export function seedFor(genome) {
  if (genome.kind === 'seed') return genome; const plant = resolve(genome), b = bearingOf(plant), own = plain(plant); if (b?.seed) return typeof b.seed === 'object' ? seedOf(b.seed.kind === 'seed' ? b.seed : b.seed) : seedOf(own, { body: b.seed })
  if (!b?.draw) return seedOf(own); const r = new Rng(`bearing seed:${plant.family}:${plant.seed}:${b.draw}:${b.n}`); return seedOf(own, { body: b.draw === 'wild' ? r.pick(Object.keys(SEED_BODIES)) : r.weighted(seedOdds(own)) })
}

// ---- A measured thing as a kind the larder can cut.
RINDS.scan = { keep: 1 }; RINDS.scanclear = { keep: 1, clear: true }
const lum = c => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2], CALM = { ripe: 0.5, grime: 0, dew: 0.25, juice: 0.4, inside: 0, rind: 0, pulp: 0, innards: 1, cutAt: 0.5, gap: 0.22 }
/** Everything that sticks out of a measured body, as triangles in the solid's own space, so that the knife cuts it too. */
function trimmings(s) {
  const out = new Soup(1024), { d, frame: f, S } = s, P = d.position, N = d.normal, at = new Map(), o = { ao: 1 }
  for (const e of s.extras) { if (e.inside) continue; for (const t of e.tris) for (let c = 0; c < 3; c++) { const v = d.index[t + c]; let k = at.get(v); if (k === undefined) { const p = sub([P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], f.o), n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], q = j => (d.ink[v * 4 + j] / 255) ** 2, g = j => (d.glow[v * 4 + j] / 255) ** 2; Object.assign(o, { r: q(0), g: q(1), b: q(2), ao: d.ink[v * 4 + 3] / 255, gr: g(0), gg: g(1), gb: g(2), ga: d.glow[v * 4 + 3] / 255, soft: d.skin[v * 4] / 255, gloss: d.skin[v * 4 + 1] / 255, pearl: d.skin[v * 4 + 2] / 255, along: 0.5 }); at.set(v, k = out.put(dot(p, f.x) / S, dot(p, f.y) / S, dot(p, f.z) / S, dot(n, f.x), dot(n, f.y), dot(n, f.z), o)) } out.tris.push(k) } }
  return out
}
/** The part of a soup in front of some planes, added to another. */
function cutInto(to, from, planes) {
  let tris = from.tris; const S = new Soup(from.n + 256); S.a.set(from.a.subarray(0, from.n * W)); S.n = from.n
  for (const [x, y, z, d, ghost] of planes) { const D = i => S.a[i * W] * x + S.a[i * W + 1] * y + S.a[i * W + 2] * z - d, out = [], cut = new Map(), mid = (i, j) => { const l = min(i, j), h = max(i, j), k = l * 1e7 + h; let v = cut.get(k); if (v === undefined) cut.set(k, v = S.between(l, h, D(l) / (D(l) - D(h)))); return v }
    for (let t = 0; t < tris.length; t += 3) { const T = [tris[t], tris[t + 1], tris[t + 2]], s = T.map(i => D(i) > 0), n = s[0] + s[1] + s[2]; if (n === 3) { out.push(...T); continue } if (!n) continue; const k = s.findIndex(v => v === (n === 1)), i = T[k], a = T[(k + 1) % 3], b = T[(k + 2) % 3], ia = mid(i, a), ib = mid(i, b); n === 1 ? out.push(i, ia, ib) : out.push(ia, a, b, ia, b, ib) } tris = out }
  const map = new Map(); for (const i of tris) { let k = map.get(i); if (k === undefined) { k = to.add(); to.a.set(S.a.subarray(i * W, (i + 1) * W), k * W); map.set(i, k) } to.tris.push(k) }
}
/** What the scanner measured, as an entry like the larder's KINDS. lean: colours to move the skin towards (a guest on another's plant). */
function kindOfScan(s, id, inside, { lean = null } = {}) {
  const o = new Paint(), sum = [0, 0, 0]; let kept = null; for (let i = 0; i < 24; i++) for (let j = -4; j < 5; j++) { s.look(i / 24, j / 6, o); sum[0] += o.r / 216; sum[1] += o.g / 216; sum[2] += o.b / 216 }
  const l0 = lum(sum) || 0.01, coat = sum.map(v => clamp(v)), text = '#' + coat.map(v => round(255 * clamp(v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('')
  return { id, name: id, exact: true, outline: s.outline, core: s.core, bend: s.bend, S: s.S, frame: s.frame, section: (u, t) => (kept ??= s.section(solid({ outline: s.outline, core: s.core })))(u, t), relief: [{ kind: 'pits', f: 12, h: 0.004 }], lump: 0, crown: { kind: 'none' }, tone: { coat: text }, inside: { [inside]: 1 }, rind: { [s.clear ? 'scanclear' : 'scan']: 1 }, pulp: { none: 1 },
    /** The plant's own colours, with what the eye sees closer up: grain, freckles, a skin that shines unevenly. */
    paintSkin: F => (q, o) => {
      s.look(q.u, q.y, o); const x = q.x / F.U, y = q.y / F.U, z = q.z / F.U, n = fbm(x * 3 + F.seed, y * 3, z * 3, 3), [a, , k] = cells(x * 13, y * 13 + F.seed, z * 13), dot = k > 0.35 ? smooth(0.1 + 0.16 * k, 0.05 + 0.1 * k, a) : 0
      if (lean) { const l = (0.3 * o.r + 0.55 * o.g + 0.15 * o.b) / l0; o.to(lean.map(v => v * clamp(l, 0.35, 2)), 0.62) }
      o.light(0.94 + 0.3 * n + 0.1 * noise(x * 11, y * 11, z * 11)).light(1 + 0.45 * dot * (k > 0.7 ? -0.6 : 1)); o.gloss = clamp(o.gloss + 0.15 * n - 0.2 * dot); o.pearl = 0; o.h = 0
      if (s.clear) { o.soft = max(o.soft, 0.8) } },
    after(F) { const extra = trimmings(s); if (!extra.tris.length) return; const cut = F.carve.pieces; F.carve = { ...F.carve, pieces(list, all) { const outs = cut(list, all); outs.forEach((o, i) => { if (o.skin) cutInto(o.skin, extra, list[i]) }); return outs } } } }
}
/** Genes that move a whole plant about or build things on it: a fruit in the hand has none. */
const PINNED = { breath: 0, beat: 0, wave: 0, whole: 0, shrink: 0, coil: 0, shut: 0, duck: 0, sink: 0, bristle: 0, hover: 0, roam: 0, roll: 0, spin: 0, hyper: 0, thorns: 0, barbs: 0, hooks: 0, plating: 0, sharpness: 0, fruit: 0, stage: 0.4, fallen: 0, fall: 0, deep: 0, holeCount: 0, nestDepth: 0, epibiont: 0, square: 0, facets: 0, angles: 0, steps: 0, alien: 0, xray: 0 }
const bare = g => ({ ...plain(g), form: g.form, genes: { ...g.genes, ...PINNED } }), sizeOf = (plant, size) => size * 1.3 * plant.height * clamp(0.9 / plant.height, 0.5, 2) ** 0.35 // small plants bear larger fruit for their size
const SEED_INSIDE = { samara: 'kernel', parachute: 'grains', burr: 'kernel', clockwork: 'chambers', egg: 'embryo', geode: 'geode', bladder: 'embryo', drill: 'grains', twins: 'kernel', flame: 'core', acorn: 'kernel', pearl: 'nested', magnet: 'storm', origami: 'layers', slime: 'gyroid', lantern: 'lantern' }
const kinds = keep(8)
/** A fruit or seed -> { genome (to grow with), kind, key }: what the knife needs. */
function kindOf(f) {
  const key = JSON.stringify(f); return kinds(key, () => {
    if (f.kind === 'seed') { const d = growSeed(f, { detail: 1 }), all = []; for (let t = 0; t < d.index.length; t += 3) all.push(t); const s = scan(d, all, { up: [0, 1, 0] }); if (!s) throw new Error(`Nothing to cut in this ${f.body} seed`); return { genome: resolve(bare(f.plant)), kind: { ...kindOfScan(s, `seed/${f.body}`, SEED_INSIDE[f.body] ?? 'kernel'), dials: { ...CALM, dew: 0.1 } }, key } }
    const plant = f.plant, t = bearsOf(plant.family, plant.edition), genome = resolve(bare(plant)), done = kind => ({ genome, kind: seeded({ dials: CALM, ...kind }, f), key })
    if (f.from === 'given' && !f.organ) return done(guest(f, plant))
    if (f.from === 'dial') return done({ ...kindOfScan(dialScan(plant, f.dial), `dial/${f.dial}`, f.inside), S: sizeOf(plant, 0.03) * (plant.genes.fruitSize ?? 1) })
    if (f.from === 'plant' || f.organ) {
      const p = plantOf(plant, !!(f.organ && plant.bearing !== undefined)), bears = p.d.body?.bears, hung = f.organ && bears?.find(b => hypot(...sub(b.c, f.organ.centre)) < b.r * 0.8)
      if (hung) { const kind = f.from === 'given' ? guest(f, plant) : drawn(plant); return done({ ...kind, S: hung.S, frame: hung.frame }) } // it is one that the bearing pass hung there: known exactly, no need to measure
      const organ = f.organ && p.organs.reduce((a, o) => { const d = hypot(...sub(o.centre, f.organ.centre)); return d < a.d ? { o, d } : a }, { o: null, d: Infinity }).o, s = organ ? scan(p.d, trisOf(p, organ.id), { at: organ.at }) : ownFruit(p, plant.family)
      if (s) return done(kindOfScan(s, `${plant.family}/organ`, f.inside))
    }
    return done(drawn(plant))
  })
}
// ---- The seeds in it: the plant's real ones, in the sockets the inside made for seeds.
const SEEDY = new Set(['pit', 'seedlet', 'pip', 'pea', 'egg', 'larva', 'stone', 'amber', 'own'])
/** A light copy of a seed, turned upright, its middle at the origin, in units where it fills a ball of 1. */
const seedMesh = keep(12), smallSeed = plant => { const seed = seedFor(plant), key = JSON.stringify([seed.plant.family, seed.plant.seed, seed.body, seed.plant.palette, seed.plant.hue, seed.plant.genes]); return seedMesh(key, () => { const d = growSeed(seed, { form: 'scatter' }), c = [0, 1, 2].map(i => (d.min[i] + d.max[i]) / 2); return { d, c, wide: max(d.max[0] - d.min[0], d.max[2] - d.min[2]) / 2, high: (d.max[1] - d.min[1]) / 2 } }) }
/** Write it into the mesh being made: colours as they are in the seed, a little light so that it reads in the dark of a chamber. */
function putSeed(D, s, k) { const { m } = D, { d, c } = s, b = m.n, q = (a, i) => (a[i] / 255) ** 2; for (let i = 0; i < d.count; i++) { m.ink([q(d.ink, i * 4), q(d.ink, i * 4 + 1), q(d.ink, i * 4 + 2)], d.ink[i * 4 + 3] / 255).glow([q(d.glow, i * 4), q(d.glow, i * 4 + 1), q(d.glow, i * 4 + 2)], d.glow[i * 4 + 3] / 255).skin(d.skin[i * 4] / 255, d.skin[i * 4 + 1] / 255, d.skin[i * 4 + 2] / 255); m.v((d.position[i * 3] - c[0]) * k, (d.position[i * 3 + 1] - c[1]) * k, (d.position[i * 3 + 2] - c[2]) * k, d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]) } for (const t of d.index) m.solid.push(b + t); m.glow() }
DWELLERS.own = (D, s) => { if (s.gone) return; putSeed(D, s.seed, 0.96 * min(1 / s.seed.wide, (s.long ?? 1) / s.seed.high)); if (s.shell) { const { m, T } = D; m.ink(T.blend(T.pale, T.glow, 0.35)).skin(0.86, 1, 0.25).glow(T.glow, 0.05); ball(m, [0, 0, 0], 1, { nu: D.k(12, 6), nv: D.k(8, 5), glass: true }) } D.taken?.push({ n: s.n, at: [...D.m.f.o], r: D.m.k }) }
/** Give a kind this fruit's seeds: as many as f.seeds says, the real ones, less those already taken out (f.taken). */
function seeded(kind, f) {
  if (f.fruitless) return kind; const count = f.seeds ?? 'few', gone = new Set(f.taken ?? []), after = kind.after, most = typeof count === 'number' ? max(0, round(count)) : { none: 0, outside: 0, one: 1 }[count] ?? 999, own = f.from === 'given' && f.colours === 'own' ? resolve(f.given) : f.plant
  return { ...kind,
    inner(F, inside) {
      const { U, shape, mid } = F, old = inside.seeds ?? []; let seedy = old.filter(s => SEEDY.has(s.kind)); if (!seedy.length && most) { const n = most === 1 ? 1 : typeof count === 'number' ? min(most, 12) : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + F.seed, r = n > 1 ? 0.26 * shape.rMax : 0; seedy.push({ p: [cos(a) * r, mid + (n > 1 ? 0.06 * shape.long * (i % 2 ? 1 : -1) : 0), sin(a) * r], r: n > 1 ? 0.075 * U : 0.17 * min(U, shape.rMax * 1.6), long: 1.4, kind: 'own', axis: norm([cos(a) * 0.3, 1, sin(a) * 0.3]) }) } }
      if (seedy.length > most) seedy = most ? Array.from({ length: most }, (_, i) => seedy[floor((i + 0.5) * seedy.length / most)]) : []
      const seed = seedy.length ? smallSeed(own) : null; inside.seeds = [...old.filter(s => !SEEDY.has(s.kind)), ...seedy.map((s, n) => ({ ...s, kind: 'own', shell: s.kind === 'egg', seed, n, gone: gone.has(n) }))]; F.seedless = !seedy.length
    },
    after(F) { after?.(F); if (count !== 'outside' || f.from === 'plant' || f.from === 'dial') return; const seed = smallSeed(own); let n = 0; for (const b of bitsOf({ ...F, rng: new Rng('outside:' + kind.id) }, [{ kind: 'hair', n: 46, h: 0.085, top: 0.86 }])) { const i = n++, h = b.small; if (!gone.has(i)) F.out.push({ ...b, draw(D) { putSeed(D, seed, h / max(seed.wide, seed.high)); D.taken?.push({ n: i, at: [...D.m.f.o], r: h * D.m.k }) } }) } },
  }
}
/** A species' own fruit where the plant shows none. */
const drawn = plant => { const t = bearsOf(plant.family, plant.edition); return { ...shapeFor(plant.family, t.what, t.inside, t.rind), S: sizeOf(plant, t.size) } }
/** Somebody else's fruit on this plant: its shape and inside, the host's size and, unless asked, the host's colours. */
function guest(f, plant) {
  const id = f.given.family, own = f.colours === 'own', donor = resolve(f.given), size = S => ({ S: clamp(S, 0.02 * plant.height, 0.07 * plant.height) }), mine = k => own ? { ...k, palette: donor.palette, hue: donor.hue } : k
  if (larder(id)) { const k = LARDER.get(id) ?? FAMILIES.get(id).build(), tone = own ? k.tone : Object.fromEntries(Object.entries(k.tone ?? {}).filter(([, v]) => v?.[0] !== '#')); return mine({ ...k, tone, ...size(0.045 * plant.height) }) }
  const t = bearsOf(id, donor.edition); if (!t.own) return mine({ ...shapeFor(id, t.what, t.inside, t.rind), ...size(sizeOf(plant, t.size)) })
  const s = ownFruit(plantOf(donor), id); if (!s) return mine({ ...shapeFor(id, t.what, t.inside), ...size(sizeOf(plant, t.size)) })
  const pal = paint(typeof plant.palette === 'string' ? PALETTES[plant.palette] : plant.palette, plant.hue), k = kindOfScan(s, `${id}/organ`, t.inside, { lean: own ? null : pal.top.map((v, i) => mix(v, pal.disc[i], 0.4)) }); return mine({ ...k, frame: undefined, ...size(sizeOf(plant, t.size)) })
}
/** The Fruit dial's bodies, drawn once, large and fine, and measured. */
function dialScan(plant, kind) { let s = null; grow({ ...bare(plant) }, { detail: 0.05, build(ctx) { const m = new PlantMesh(), fine = { ...ctx, k: (n, least = 3) => max(least, round(n * 3)), sides: n => max(3, round(n * 3)), detail: 1 }; m.at({ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 1); FRUIT_BODIES[kind](fine, m, clamp(plant.genes.ripeness ?? 0.65), new Rng(`dial:${plant.family}:${plant.seed}`).range(0, 19)); const d = m.finish(), all = []; for (let t = 0; t < d.index.length; t += 3) all.push(t); s = scan(d, all, { up: [0, 1, 0] }) } }); return s }
PIECES.set('fruit', kindOf); PIECES.set('seed', kindOf)

/** What fruit's colours are painted from: the host's palette, or its own. */
const dressed = (ctx, kind) => ({ ...ctx, g: { ...ctx.g, ...CALM, ...kind.dials }, ...(kind.palette ? { pal: paint(typeof kind.palette === 'string' ? PALETTES[kind.palette] : kind.palette, kind.hue) } : {}) })
/** growFruit(fruit or seed, { form, detail }) -> mesh data: 'whole', 'halves', 'crosscut', 'wedge', 'cutaway', 'slices' or 'levitate', on a plate. */
export function growFruit(f, { form = 'whole', detail = 1 } = {}) { const { genome, kind } = f.kind && f.kind !== 'fruit' && PIECES.has(f.kind) ? PIECES.get(f.kind)(f) : kindOf(f.kind ? f : fruitOf(f)); return grow(genome, { detail, build: (ctx, m) => buildLarder({ ...dressed(ctx, kind), genome: { ...ctx.genome, form } }, m, kind) }) }
/** Where a picked fruit was: 16 numbers (column-major) that take sliceFruit()'s space to the plant's, so nothing jumps. piece: what sliceFruit() returned. */
export function placeOf(f, piece) {
  const { kind } = kindOf(f), a = kind.frame; if (!a) return null; const { axes: b, home: h, units: U } = piece.piece ?? piece, k = kind.S / U, M = [0, 1, 2].map(r => [0, 1, 2].map(c => k * (a.x[r] * b.x[c] + a.y[r] * b.y[c] + a.z[r] * b.z[c]))), t = [0, 1, 2].map(r => a.o[r] - M[r][0] * h[0] - M[r][1] * h[1] - M[r][2] * h[2]); return [M[0][0], M[1][0], M[2][0], 0, M[0][1], M[1][1], M[2][1], 0, M[0][2], M[1][2], M[2][2], 0, ...t, 1]
}

// ---- Hanging it on the plant (genome.bearing), after everything else of it is built.
HOOKS.bear = (ctx, m) => {
  const g = ctx.genome, b = bearingOf(g); if (!b || b.none || !(b.amount > 0.01) || ctx.family.habitat === 'larder') return; const f = fruitOf(g), t = bearsOf(g.family, g.edition); if (f.from === 'plant' || f.from === 'dial') return // it already shows its own
  const kind = f.from === 'given' ? guest(f, g) : drawn(g), hold = f.from === 'given' ? (WHATS[f.what] ?? WHATS.berry)[4] : t.hold, low = hold === 'ground' || hold === 'low' && ctx.height < 1.2, r = ctx.fork('bearing').rng, H = ctx.height, D = 0.055 * clamp(ctx.detail, 0.12, 1), c2 = { ...dressed(ctx, kind), detail: D, height: H }, big = kind.S / H
  const few = { ...c2, g: { ...c2.g, dew: 0, juice: 0 } }, F = solidOf(few, kind, 1); F.wide = F.shape.rMax; const want = max(1, round(b.amount * clamp(0.32 / big, 2, 16) * clamp(ctx.detail, 0.35, 1) ** 0.5)), long = F.shape.yHi - F.shape.yLo, top = F.shape.yHi, S0 = kind.S, bears = [], P = m.posA, N = m.norA, from0 = m.n
  const hang = (o, up, S, host, ends) => { // the fruit's middle, which way its crown points, metres per unit
    const y = norm(up), turn = r.range(0, 6.28), a = abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let x = norm([a[1] * y[2] - a[2] * y[1], a[2] * y[0] - a[0] * y[2], a[0] * y[1] - a[1] * y[0]]); const z0 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; x = x.map((v, i) => v * cos(turn) + z0[i] * sin(turn)); const z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
    const from = m.n; m.at().flex(0).glow(); if (ends) drawStalk(ctx, m, ends[0], ends[1], S * 0.07, ends[2]); m.at(); const first = m.n; lay(few, m, F, { pieces: [[]], axes: { x, y, z } }, S, o); for (let c = 0; c < 3; c++) m.posA[first * 3 + c] = o[c]
    if (host === null) for (let i = from; i < m.n; i++) { const j = i * 7; m.rootA[j] = o[0]; m.rootA[j + 1] = max(0, o[1] - S); m.rootA[j + 2] = o[2]; m.rootA[j + 3] = 0; m.rootA[j + 4] = 1; m.rootA[j + 5] = 0; m.rootA[j + 6] = 1; m.bindA[i * 4] = 0; m.bindA[i * 4 + 2] = 0; m.skinA[i * 4 + 3] = 0 }
    else bindToHost(m, host, ends ? ends[0] : o, y.map(v => -v), S * long * 1.2, ends ? min(S * 0.35, H * 0.03) : 0, r.next(), from)
    m.markRole(from, ROLE.FRUIT); bears.push({ c: o, r: S * max(F.shape.rMax, long / 2), S, frame: { o, x, y, z } })
  }
  if (low) { // round its foot, out of the soil or lying on it
    const R = F.shape.rMax, n = min(want, 6); let base = 0; for (let i = 0; i < m.n; i += 7) if (P[i * 3 + 1] < H * 0.06) base = max(base, min(H * 0.25, hypot(P[i * 3], P[i * 3 + 2]))); const spot = min(base, S0 * R * 1.6) + S0 * R * 1.15
    for (let i = 0; i < n; i++) { const a = i * GOLDEN + r.range(-0.2, 0.2), S = S0 * r.range(0.8, 1.12), d = spot * (1 + 0.45 * sqrt(i)), buried = hold === 'ground', y = buried ? S * long * (0.5 - 0.42) : S * R * 0.96, up = buried ? [cos(a) * 0.22, 1, sin(a) * 0.22] : [-cos(a) * 1, 0.5, -sin(a) * 1]; hang([cos(a) * d, y, sin(a) * d], up, S, null, null) }
  } else {
    const up = hold === 'up', sites = gatherSites(m, H, hold === 'trunk').filter(s => up ? s.y > H * 0.25 : true); if (!sites.length) return; const n0 = m.n, tall = up ? [...sites].sort((a, b) => b.y - a.y).slice(0, max(6, floor(sites.length * 0.3))) : sites, seen = []
    for (let i = 0; i < want * 14 && bears.length < want; i++) {
      const [s] = [0, 1, 2].map(() => r.pick(tall)).sort((a, b) => hypot(P[b.i * 3], P[b.i * 3 + 2]) - hypot(P[a.i * 3], P[a.i * 3 + 2])), v = s.i, // the outer of three, where it shows
        p = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], n = norm([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]), S = S0 * r.range(0.82, 1.15), R = S * max(F.shape.rMax, long * 0.4); let o, way, ends
      if (up) { way = norm([n[0] * 0.6, 0.75 + 0.4 * abs(n[1]), n[2] * 0.6]); o = p.map((q, c) => q + way[c] * S * (-F.shape.yLo + 0.12)); ends = [p, p.map((q, c) => q + way[c] * S * 0.2), n] }
      else if (hold === 'trunk') { way = norm([-n[0], 0.5, -n[2]]); o = p.map((q, c) => q - way[c] * S * top * 1.02); ends = [p, p.map((q, c) => q - way[c] * S * 0.12), n] }
      else { const drop = S * r.range(0.35, 0.8), out = S * 0.35; o = [p[0] + n[0] * out, p[1] - drop - S * top, p[2] + n[2] * out]; way = norm(sub(p, o)); ends = [p, o.map((q, c) => q + way[c] * S * top * 0.97), n] }
      if (o[1] - R < H * 0.01 || seen.some(q => hypot(...sub(q.o, o)) < q.R + R * 0.95)) continue; const P2 = m.posA; let hits = 0; for (let j = 0; j < n0; j += 5) { const dx = P2[j * 3] - o[0], dy = P2[j * 3 + 1] - o[1], dz = P2[j * 3 + 2] - o[2]; if (dx * dx + dy * dy + dz * dz < R * R * 0.55 && ++hits > (i < want * 9 ? 2 : 14)) break } if (hits > (i < want * 9 ? 2 : 14)) continue // not through a branch, unless there is no room
      hang(o, way, S, v, ends); seen.push({ o, R }) }
  }
  m.at().flex(0).glow(); if (bears.length) { ctx.body = { ...ctx.body, bears } }
}
