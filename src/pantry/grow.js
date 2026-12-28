// An item of the pantry as mesh data: the very fruit, seed, leaf, flower or drop of sap that its plant bears, whole, served or cut. Three-free;
// runs in a worker. It stands on parts/harvest-link.js, which measures or draws the fruit, and on the knife of parts/larder.js.
//
//   growItem(item, { detail, cuts, form }) -> what grow() gives, plus piece { cuts, centre, middle, seeds, skin, flesh, juice, glow, empty } and item
//
// cuts: planes [nx, ny, nz, d] in metres of the whole item, foot at the origin, as in sliceFruit(). form: 'halves', 'slices'... on a plate instead.
import { clamp, dot, sub } from '../core/math.js'
import { hex } from '../core/color.js'
import { grow } from '../grow.js'
import { harvestOf } from '../play/harvest.js'
import { fruitOf, growFruit, seedFor } from '../parts/harvest-link.js'
import { shapeFor } from '../parts/harvest-bodies.js'
import { PIECES, sliceFruit } from '../parts/larder.js'
import { itemOf, plantOf } from './index.js'
import { FAMILIES } from '../families/registry.js'

const { min, max, hypot } = Math, sheets = new Map()
/** What the knife is given for an item: a larder genome, fruitOf(), seedOf() or a drop of sap. null for leaves and flowers, which are sheets. */
export function bodyOf(any) {
  const item = itemOf(any), plant = plantOf(item); if (item.organ === 'seed') return seedFor(plant); if (item.organ === 'sap') return { kind: 'sap', item: { family: item.family, seed: item.seed, juice: item.colours.juice, glow: item.glow, texture: item.texture, ...(item.plant ? { plant: item.plant } : {}) } }
  if (item.organ === 'fruit') return FAMILIES.get(item.family).habitat === 'larder' ? { ...plant, form: 'whole' } : fruitOf(plant); return null
}
// A drop of sap: clear, hung with bubbles, in the colour its plant bleeds.
// On the built site the page knows only names, and what grows is in the pieces it fetches: there PIECES is empty (tools/split.mjs).
PIECES?.set('sap', ({ item }) => { const genome = plantOf(item), k = shapeFor(item.family, 'float', 'roe', 'glass'); return { genome: { ...genome, genes: { ...genome.genes, fruit: 0, hyper: 0, stage: 0.4 } }, key: JSON.stringify(item), kind: { ...k, id: `${item.family}/sap`, outline: [[0, -0.8], [0.5, -0.76], [0.8, -0.36], [0.74, 0.1], [0.42, 0.56], [0.13, 0.95], [0, 1.08]], core: [-0.34, 0.5], section: null, crown: { kind: 'none' }, crown2: null, bits: [], relief: [], lump: 0.02, bend: 0, inside: { drop: 1 }, rind: { glass: 1 }, pulp: { jelly: 1 }, tone: { coat: item.juice, flesh: item.juice, glow: item.juice }, S: clamp(0.03 * genome.height, 0.012, 0.05), dials: { ripe: 0.5, grime: 0, dew: 0, juice: 0.6, inside: 0, rind: 0, pulp: 0, innards: 1, cutAt: 0.5, gap: 0.2 } } } })

/** The leaf or flower of a plant, taken off it: its own triangles, turned so that its stalk is down. */
function sheetOf(item) {
  const key = item.id + (item.plant ? JSON.stringify(item.plant) : ''); if (sheets.has(key)) return sheets.get(key)
  const plant = plantOf(item), d = grow({ ...plant, genes: { ...plant.genes, fallen: 0, fall: 0 } }, { detail: 1 }), organs = harvestOf(d, { most: 60 }), want = item.organ === 'flower' ? ['head', 'pod', 'fruit'] : ['leaf', 'head'], o = want.map(k => organs.filter(o => o.kind === k).sort((a, b) => b.radius - a.radius)[0]).find(Boolean) ?? organs[0]; let v = null
  if (o) { const of = organs.organOf, tris = []; for (let t = 0; t < d.index.length; t += 3) if (of[d.index[t]] === o.id && of[d.index[t + 1]] === o.id && of[d.index[t + 2]] === o.id) tris.push(t); const y = o.axis, a = Math.abs(y[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let x = [a[1] * y[2] - a[2] * y[1], a[2] * y[0] - a[0] * y[2], a[0] * y[1] - a[1] * y[0]]; const l = hypot(...x) || 1; x = x.map(v => v / l); v = { d, tris, at: o.at, x, y, z: [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]] } }
  // Some plants are one great leaf, or a head of them (a lettuce): then the whole of it is the leaf.
  if (!v && item.organ === 'leaf') { const all = grow({ ...plant, genes: { ...plant.genes, fallen: 0, fall: 0 } }, { detail: 0.4 }); v = { d: all, tris: Array.from({ length: all.index.length / 3 }, (_, t) => t * 3), at: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } }
  sheets.set(key, v); if (sheets.size > 6) sheets.delete(sheets.keys().next().value); return v
}
/** A sheet, or the part of it in front of some planes: cut edges are only edges. */
function growSheet(item, cuts) {
  const s = sheetOf(item); if (!s) return null; const { d, tris } = s, P = d.position, N = d.normal, into = (v, w) => [dot(v, s.x), dot(v, s.y), dot(v, s.z)].map(q => q + w), at = i => into(sub([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], s.at), 0), q = (a, i) => (a[i] / 255) ** 2; let low = 1e9; for (const t of tris) for (let c = 0; c < 3; c++) low = min(low, at(d.index[t + c])[1])
  const point = i => { const p = at(i); p[1] -= low; return { i, p, n: into([N[i * 3], N[i * 3 + 1], N[i * 3 + 2]], 0), a: [0, 1, 2, 3].map(k => k < 3 ? q(d.ink, i * 4 + k) : d.ink[i * 4 + 3] / 255).concat([0, 1, 2, 3].map(k => k < 3 ? q(d.glow, i * 4 + k) : d.glow[i * 4 + 3] / 255), [0, 1, 2].map(k => d.skin[i * 4 + k] / 255)) } }, mid = (a, b, k) => { const m = (x, y) => x.map((v, i) => v + (y[i] - v) * k); return { p: m(a.p, b.p), n: m(a.n, b.n), a: m(a.a, b.a) } }
  let empty = true; const made = new Map() /* corners are shared as they were: a leaf is one piece, not a heap of triangles */, sum = [0, 0, 0]; let count = 0, clearAt = d.solidCount + (d.thinCount ?? 0), plant = plantOf(item)
  const out = grow({ ...plant, bearing: undefined, genes: { ...plant.genes, fruit: 0, hyper: 0, stage: 0.4, thorns: 0, fallen: 0, fall: 0 } }, { detail: 0.05, build(ctx, m) {
    m.at().root([0, 0, 0], [0, 1, 0], false).bind(0, 0).flex(0).ink([0.1, 0.1, 0.1]).glow(); const first = m.v(0, 0, 0, 0, 1, 0)
    for (const t of tris) { let poly = [0, 1, 2].map(c => point(d.index[t + c])); for (const [x, y, z, w] of cuts) { const D = poly.map(v => v.p[0] * x + v.p[1] * y + v.p[2] * z - w), next = []; poly.forEach((v, i) => { const j = (i + 1) % poly.length; if (D[i] >= 0) next.push(v); if (D[i] >= 0 !== D[j] >= 0) next.push(mid(v, poly[j], D[i] / (D[i] - D[j]))) }); poly = next; if (poly.length < 3) break } if (poly.length < 3) continue
      empty = false; const list = t < d.solidCount ? m.solid : t < clearAt ? m.veil : m.clear, ids = poly.map(({ i, p, n, a }) => { for (let c = 0; c < 3; c++) sum[c] += p[c]; count++; if (made.has(i)) return made.get(i); m.ink(a.slice(0, 3), a[3]).glow(a.slice(4, 7), a[7]).skin(a[8], a[9], a[10]); const id = m.v(...p, ...n); if (i !== undefined) made.set(i, id); return id }); for (let i = 2; i < ids.length; i++) list.push(ids[0], ids[i - 1], ids[i]) }
    m.solid.push(first, first, first)
  } })
  const c = sum.map(v => count ? v / count : 0), col = k => hex(item.colours[k]); out.piece = { cuts, seeds: [], inside: null, middle: c, centre: c, empty, skin: col('skin'), flesh: col('flesh'), juice: col('juice'), glow: col('glow') }; return out
}
/** An item, drawn. See the head of this file. */
export function growItem(any, { detail = 0.5, cuts = [], form = null } = {}) {
  const item = itemOf(any), body = bodyOf(item); let d
  if (!body) d = growSheet(item, cuts); else if (form && form !== 'whole') d = body.kind ? growFruit(body, { form, detail }) : grow({ ...body, form }, { detail }); else d = sliceFruit(body, { cuts, detail })
  if (!d) throw new Error(`${item.id}: this plant shows no ${item.organ}`); d.item = item; return d
}
