// Vessels: what alien dishes are served on. A vessel is plain JSON { kind: 'vessel', id, seed, size, ... }; vesselFacts() tells the kitchen
// where things rest, how deep it is and what it holds, without drawing it; growVessel() gives mesh data exactly like grow().
// The surface is one height over the table, so heightAt(x, z) and the mesh agree. No three.js here.
import { grow } from '../grow.js'
import { inventPalette, PALETTES } from '../core/palette.js'
import { GENES } from '../families/registry.js'
import { Rng } from '../core/rng.js'
import { tilt } from '../parts/remake-a-kit.js'
import * as A from './vessels-1.js'
import * as B from './vessels-2.js'
import * as C from './vessels-3.js'
import * as D from './vessels-4.js'
import { drawTool, TOOLS } from './vessels-tools.js'

/** How far everything is turned from +z, so that a vessel faces the pictures. */
export const TURN = 0.5
/**
 * Every kind: holds 'liquid' | 'moist' | 'dry', serves [from, to], temper 'hot' | 'cold' | 'any', slots [from, to] places besides the main one,
 * suits: words of dishes it is right for. mood: how alive it is (genes over the calm ones). size: metres across, as a share of the usual 0.27.
 */
const K = (id, name, about, holds, serves, temper, slots, suits, draw, mood = {}, size = 1) => ({ id, name, about, holds, serves, temper, slots, suits, draw, mood, size })
const ALL = [
  K('shell', 'Open shell', 'A shell laid open, mother of pearl inside, feelers along its rim.', 'moist', [1, 1], 'cold', [0, 0], ['salad', 'sushi', 'seafood', 'tasting', 'dessert'], A.shell, { restless: 0.5, run: 0.3 }),
  K('slab', 'Hot slab', 'A stone that drank the sun and stays hot, fire in its cracks.', 'dry', [1, 3], 'hot', [0, 0], ['roast', 'grill', 'flatbread', 'breakfast', 'street', 'board'], A.stoneslab, { ring: 0.6, run: 0.3 }, 1.05),
  K('goblet', 'Crystal goblet', 'A cup of grown crystal that rings with what is in it.', 'liquid', [1, 2], 'cold', [0, 2], ['drink', 'frozen', 'dessert', 'cocktail'], A.goblet, { spark: 0.4 }),
  K('frost', 'Frost dish', 'Ice that takes water out of the air and grows ferns as you eat.', 'moist', [1, 1], 'cold', [0, 0], ['sushi', 'frozen', 'dessert', 'seafood', 'sweets'], A.frost, { spark: 0.6 }),
  K('geode', 'Geode bowl', 'A stone sawn open: agate floor, a wall of crystals.', 'liquid', [1, 3], 'any', [0, 3], ['soup', 'curry', 'dessert', 'salad', 'fermented'], A.geode, { spark: 0.6 }),
  K('coral', 'Coral stand', 'A dish on living coral, its small mouths open round the rim.', 'moist', [1, 3], 'cold', [0, 7], ['seafood', 'sushi', 'tasting', 'sweets', 'salad'], A.coral, { restless: 0.6, wave: 0.4 }),
  ...B.KINDS(K), ...C.KINDS(K), ...D.KINDS(K),
]
const BY = new Map(ALL.map(k => [k.id, k]))
/** The list for menus and choosers: no code in it. */
export const VESSELS = ALL.map(({ draw, mood, size, ...k }) => k)

const fits = (k, q) => (!q.liquid || k.holds === 'liquid') && (!q.temper || k.temper === 'any' || k.temper === q.temper) && (!q.slots || k.slots[1] >= q.slots) && (!q.serves || k.serves[1] >= q.serves)
/** resolveVessel({ seed, kind, size, palette, hue, way, liquid, slots, serves, temper, suits }) -> plain JSON. Without a kind it takes one that fits. */
export function resolveVessel(ask = {}) {
  const q = typeof ask === 'string' ? { kind: ask } : typeof ask === 'number' ? { seed: ask } : ask.kind === 'vessel' ? { ...ask, kind: ask.id } : ask, seed = q.seed ?? 1, r = new Rng('vessel:' + seed)
  let id = q.kind; if (!id) { const words = [].concat(q.suits ?? []), ok = ALL.filter(k => fits(k, q)), best = words.length ? ok.filter(k => words.some(w => k.suits.includes(w))) : ok; id = r.pick((best.length ? best : ok.length ? ok : ALL).map(k => k.id)) }
  const k = BY.get(id); if (!k) throw new Error(`No vessel called "${id}". Known: ${[...BY.keys()].join(', ')}`)
  const c = coat(r.fork('coat:' + id), q)
  return { kind: 'vessel', id, name: k.name, seed, size: q.size ?? +(0.27 * k.size).toFixed(3), palette: c.palette, hue: c.hue, ...(q.way ? { way: q.way } : {}) }
}
/** Its colours: any palette of the library, or one of its own. */
const coat = (r, { palette, hue }) => ({ palette: palette ?? (r.chance(0.35) ? inventPalette(r) : r.pick(Object.keys(PALETTES))), hue: hue ?? r.int(-14, 14) })
const HOST = 'shtidebowl' // whose colours and vertex layout grow() uses; none of its body is drawn
const made = spec => { const v = spec.kind === 'vessel' ? spec : resolveVessel(spec), k = BY.get(v.id), n = v.way ? v.way - 1 : Number.isInteger(+v.seed) ? +v.seed - 1 : new Rng('way:' + v.seed).int(0, 999); return { v, k, plan: k.draw({ R: v.size / 2, r: new Rng(`vessel:${v.id}:${v.seed}`), turn: list => list[((n % list.length) + list.length) % list.length], spec: v }) } }
const c = Math.cos(TURN), s = Math.sin(TURN), out = p => [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c]
const turned = f => (x, z) => f(x * c - z * s, x * s + z * c)
/** Where things rest and what it can do. All in metres, the middle of the vessel at the origin, the table at y = 0. */
export function vesselFacts(spec) {
  const { v, k, plan } = made(spec), f = plan.facts, fx = p => out([p[0], 0, p[1]])
  return { id: v.id, name: v.name, holds: k.holds, temper: k.temper, suits: k.suits, ...f, focus: [fx(f.focus)[0], fx(f.focus)[2]], heightAt: turned(f.heightAt), slots: f.slots.map(q => ({ ...q, at: out(q.at), ...(q.to ? { to: out(q.to) } : {}), ...(q.heightAt ? { heightAt: turned(q.heightAt) } : {}) })) }
}
const onTable = m => { for (let i = 1; i < m.n * 3; i += 3) if (m.posA[i] < 0) m.posA[i] = 0 }
const CALM = Object.fromEntries(Object.keys(GENES).map(g => [g, 0]))
/** The genome behind the mesh: only its colours and its temper are used, by the shader. */
const genomeOf = (v, mood) => ({ family: HOST, seed: `${v.id}:${v.seed}`, height: v.size, palette: v.palette, hue: v.hue, skin: 'plain', name: { common: v.name, latin: '' }, genes: { ...CALM, tempo: 0.3, signal: 0.3, train: 2.2, sharp: 0.4, snap: 0.5, recover: 1.5, sense: 0.6, shy: -0.4, shrink: 0.4, duck: 0.3, glow: 0.7, ...mood } })
/** growVessel(spec or what resolveVessel takes, { detail }) -> mesh data like grow()'s, with `vessel`: its facts. */
export function growVessel(spec, { detail = 1 } = {}) {
  const { v, k, plan } = made(spec), d = grow(genomeOf(v, k.mood), { detail, build: (ctx, m) => { ctx.lit = 0.6 + 0.4 * ctx.lit; plan.build(ctx, m); tilt(m, 0, [0, 1, 0], TURN); onTable(m) } }) // nothing goes through the table
  d.vessel = vesselFacts(v); d.spec = v; return d
}

export { TOOLS }
/** growTool({ seed, kind, length, palette, hue }) -> mesh data of a thing to eat with, lying along x on y = 0, with `tool` { length, hold, tip }. */
export function growTool({ seed = 1, kind = null, length = null, palette, hue } = {}, { detail = 1 } = {}) {
  const r = new Rng(`tool:${kind}:${seed}`), t = kind ? TOOLS.find(x => x.id === kind) : r.pick(TOOLS); if (!t) throw new Error(`No tool called "${kind}". Known: ${TOOLS.map(x => x.id).join(', ')}`)
  const L = length ?? t.length, v = { id: t.id, seed, size: L, ...coat(r.fork('coat'), { palette, hue }), name: t.name }; let info
  const d = grow(genomeOf(v, { spark: 0.3, restless: 0.4 }), { detail, build: (ctx, m) => { ctx.lit = 0.6 + 0.4 * ctx.lit; info = drawTool(t.id, ctx, m, { L, r, seed }); onTable(m) } }); d.tool = { id: t.id, name: t.name, length: L, ...info }; return d
}
/** What you would eat it with. */
export function toolFor(f, seed = 1) { const r = new Rng('for:' + seed), a = f.suits ?? []; if (f.slots?.some(s => s.kind === 'spike')) return 'pick'; if (f.liquid) return a.includes('drink') ? 'straw' : a.includes('feast') ? 'ladle' : 'spoon'; if (a.includes('sushi') || a.includes('noodle')) return 'sticks'; if (a.includes('frozen') || a.includes('dessert')) return r.pick(['scoop', 'spoon']); return r.pick(['fork', 'sticks', 'tongs', 'blade']) }
