// The larder: single hero fruits, cut open. A kind (src/families/larder.js) is a silhouette, a skin and a crown; an inside
// (larder-insides.js) is what the knife finds; src/core/cut.js is the knife. This file puts them on a plate.
//
// ONE FRUIT, ANY CUTS. sliceFruit(genome, { cuts, detail }) grows the part of a fruit in front of a list of planes, for a game or a
// page where the player holds the knife: plain data in, plain data out, no three.js, so it runs in a worker. See it below.
//
// TO ADD A KIND: write one entry of KINDS in src/families/larder.js (its header says what each field does).
// TO ADD AN INSIDE: write one function in larder-insides.js. It may then be named in any kind's `inside`, or asked for by name with
//   { genes: { inside: INSIDE_NAMES.indexOf('geode') + 1 } }.
import { blend as mixLab, hex, lin2lab, oklch, tune } from '../core/color.js'
import { carve, solid, W } from '../core/cut.js'
import { add, clamp, cross, dot, GOLDEN, mix, norm, smooth, sub, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { Rng } from '../core/rng.js'
import { FORMS } from '../core/skeleton.js'
import { resolve } from '../genome.js'
import { grow } from '../grow.js'
import { ROLE } from '../motion.js'
import { INSIDES, rind as rindLine } from './larder-insides.js'
import { bitsOf, CROWNS, reliefOf, sectionOf, skinOf, wearOf } from './larder-skins.js'
import { crust, PULP_NAMES, PULPS, RIND_NAMES, RINDS, shellOf, SHELLS, vessels } from './larder-stuff.js'
import { ball, cord, DWELLERS } from './larder-things.js'

const { abs, sin, cos, min, max, floor, round, PI, sqrt, hypot } = Math
export const INSIDE_NAMES = Object.keys(INSIDES)
export { PULP_NAMES, RIND_NAMES }
/** How a fruit is served, in the order the Studio lists them. They are this family's forms. */
export const CUTS = ['whole', 'halves', 'crosscut', 'wedge', 'cutaway', 'slices', 'levitate']
// A hybrid grows its own skeleton from its parents' forms: a cut has none, so there it is a single stalk.
for (const c of CUTS) FORMS[c] ??= (rng, g) => FORMS.single(rng, g)

/** Colours by what they do. tone picks palette entries: { skin: [low, middle, top] or coat, blush, flesh, deep, vein, accent, seed, leaf },
 *  each a palette entry, [entry, lighter, richer, turned], or a colour of the kind's own ('#f0754a'), which then leans towards the palette. */
function tones(pal, tone = {}, ripe = 0.5, lit = 1) {
  const at = (v, d) => { if (v?.[0] === '#') return mixLab(hex(v), typeof d === 'string' ? pal[d] : tune(pal[d[0]], d[1], d[2]), 0.24); v ??= d; return typeof v === 'string' ? pal[v] : tune(pal[v[0]], v[1] ?? 0, v[2] ?? 1, v[3] ?? 0) }, [a, b, c] = tone.skin ?? ['base', 'stem', 'top'], raw = smooth(0.42, 0.08, ripe), over = smooth(0.62, 1, ripe), green = oklch(0.66, 0.13, 128), young = (c, k) => raw ? mixLab(c, green, raw * k) : over ? tune(c, -0.1 * over, 1 + 0.1 * over, 14 * over) : c
  const rt = c => c.map(Math.sqrt), blend = (a, b, k) => { k = k < 0 ? 0 : k > 1 ? 1 : k; const f = i => { const x = sqrt(a[i]), v = x + (sqrt(b[i]) - x) * k; return v * v }; return [f(0), f(1), f(2)] }
  const T = { blend, rt, shift: (c, d) => d ? tune(c, 0, 1, d) : c, ink: (c, k) => c.map(v => v * k), rainbow: k => bow[((round(k * 36) % 36) + 36) % 36], skinA: tone.coat ? tune(at(tone.coat, 'stem'), -0.18, 0.9) : at(a), skinB: at(tone.coat ?? b, 'stem'), skinC: tone.coat ? tune(at(tone.coat, 'top'), 0.14, 1) : at(c), blush: at(tone.blush, 'disc'), flesh: young(at(tone.flesh, 'disc'), 0.5), deep: young(at(tone.deep, ['disc', -0.3, 1.25]), 0.4), body: at(tone.body, 'glow2'), vein: at(tone.vein, 'glow2'), accent: at(tone.accent, 'rim'), seed: at(tone.seed, 'base'), leaf: at(tone.leaf, 'top'), disc: at(tone.disc, 'disc'), tip: pal.tip, glow: at(tone.glow, 'glow'), glow2: at(tone.glow2, 'glow2'), unripe: green, white: [1, 1, 1] }, bow = Array.from({ length: 36 }, (_, i) => oklch(0.74, 0.17, i * 10))
  // Rich, not chalky, whatever the palette: flesh and light keep their chroma, skins stay darker than what they hide and never share
  // its hue, chambers fall away into the dark. tone.light: how light the flesh is (0.62).
  const lch = c => { const [L, a, b] = lin2lab(c); return [L, hypot(a, b), Math.atan2(b, a) * 180 / PI] }, rich = (c, lo, hi, least, turn = 0) => { const [L, C, h] = lch(c); return oklch(clamp(L, lo, hi), max(C, C < 0.012 ? 0.04 : least), h + turn) }, apart = (a, b) => ((lch(a)[2] - lch(b)[2] + 540) % 360 + 360) % 360 - 180, L = tone.light ?? (tone.flesh?.[0] === '#' ? clamp(lch(T.flesh)[0], 0.3, 0.78) : 0.62)
  T.flesh = rich(T.flesh, L - 0.05, L + 0.05, L < 0.4 ? 0.05 : 0.11); const gap = apart(T.skinB, T.flesh), turn = !tone.coat && abs(gap) < 70 ? (gap < 0 ? -1 : 1) * (tone.turn ?? 125) - gap : 0, g2 = apart(T.glow2, T.flesh), hot = !tone.glow2 && abs(g2) < 50 ? 160 - g2 : 0
  T.skinA = rich(T.skinA, 0.14, 0.3, 0.07, turn); T.skinB = rich(T.skinB, 0.24, tone.coat ? 0.62 : 0.46, 0.09, turn); T.skinC = rich(T.skinC, 0.38, 0.74, 0.1, turn); T.blush = rich(T.blush, 0.45, 0.62, 0.17); T.leaf = rich(T.leaf, 0.3, 0.55, 0.11)
  T.deep = rich(T.deep, 0.2, 0.32, L < 0.4 ? 0.05 : 0.11); T.vein = rich(T.vein, 0.5, 0.72, 0.16); T.glow = rich(T.glow, 0.62, 0.78, 0.17); T.glow2 = rich(T.glow2, 0.68, 0.82, 0.17, hot); T.disc = rich(T.disc, 0.5, 0.7, 0.15); T.body = rich(T.body, 0.5, 0.66, 0.14, hot); T.accent = rich(T.accent, 0.6, 0.82, 0.12)
  T.pale = rich(mixLab(T.flesh, [1, 1, 1], 0.4), 0.74, 0.84, 0.06); T.pith = young(rich(mixLab(T.flesh, [1, 1, 1], 0.55), 0.8, 0.9, 0.04), 0.3); T.under = tune(T.skinB, -0.06, 1.25); T.night = tune(pal.base, -0.1, 0.9); T.juice = mixLab(tune(T.flesh, -0.08, 1.5), T.glow, 0.3); T.dust = [0.36, 0.29, 0.21]; T.soil = [0.075, 0.05, 0.034]; T.mould = tune(T.glow, 0.02, 0.9, 40); T.cork = [0.24, 0.14, 0.08]
  for (const k in T) if (Array.isArray(T[k])) T[k] = T[k].map(v => max(v, 0.0008)); return T
}

/** The fruit itself, before anyone cuts it: F, what the insides and skins are written against, and its carver. */
function fruitOf(ctx, kind, faces) {
  const { g } = ctx, plan = ctx.once('larder', r => ({ inside: r.weighted(kind.inside), rind: r.fork('rind').weighted(kind.rind ?? { wax: 1 }), pulp: r.fork('pulp').weighted(kind.pulp ?? { none: 1 }), seed: r.range(0, 60), girth: r.range(0.94, 1.07), bend: r.range(0.75, 1.2) })), name = g.inside >= 1 ? INSIDE_NAMES[clamp(round(g.inside), 1, INSIDE_NAMES.length) - 1] : plan.inside, rindName = g.rind >= 1 ? RIND_NAMES[clamp(round(g.rind), 1, RIND_NAMES.length) - 1] : plan.rind, rind = RINDS[rindName], pulpName = g.pulp >= 1 ? PULP_NAMES[clamp(round(g.pulp), 1, PULP_NAMES.length) - 1] : plan.pulp, pulp = PULPS[pulpName]
  const ripe = g.ripe, rot = smooth(0.64, 1, ripe), T = tones(ctx.pal, { ...kind.tone, ...kind.tones?.[name] }, ripe), shape = solid({ outline: kind.exact ? kind.outline : kind.outline.map(([r, y]) => [r * plan.girth, y]), core: kind.core, section: typeof kind.section === 'function' ? kind.section : sectionOf(kind.section ?? undefined), bend: (kind.bend ?? 0) * (kind.exact ? 1 : plan.bend) })
  const F = { T, shape, U: shape.size, mid: (kind.core[0] + kind.core[1]) / 2, ripe, rot, grime: g.grime, seed: plan.seed, size: g.innards * mix(0.82, 1, smooth(0, 0.4, ripe)), rng: ctx.fork('inside').rng, thin: pulp && !pulp.clear ? 0.87 : 1, kind, name, rind, pulp, rindName, pulpName }
  const mine = (kind.relief ?? []).map(l => ({ ...l, h: l.h * (rind.keep ?? 1) })), rel = reliefOf(shape, [...mine, ...(rind.relief ?? [])], { wrinkle: rot * 0.8 + (kind.wrinkle ?? 0), lump: kind.lump ?? 0.03, seed: plan.seed }); F.pattern = rel.pattern; const rindOf = rind.relief?.length ? reliefOf(shape, rind.relief).pattern : F.pattern
  shape.relief = rind.vessels ? (u, t) => { const p = shape.at(u, t, 1, 0); return rel.relief(u, t) + rind.vessels * F.U * vessels(F, ...p) } : rind.crust ? (u, t) => { const p = shape.at(u, t, 1, 0), c = crust(F, ...p); return rel.relief(u, t) + (c > 0 ? rind.crust * F.U * (0.45 * smooth(0, 0.03, c) + 0.8 * smooth(0.02, 0.3, c) * (0.75 + 0.5 * noise(p[0] * 13 / F.U, p[1] * 13 / F.U, p[2] * 13 / F.U))) : 0) } : rel.relief
  const inside = INSIDES[name](F); { const skin = kind.paintSkin?.(F) ?? skinOf(F, kind.skin ?? {}), wear = wearOf(F); inside.skin = (q, o) => { skin(q, o); if (!q.bare) rind.paint?.(F, q, o, rindOf(q.u, q.t)); wear?.(q, o) } }
  if ('juice' in inside) { F.dry = !inside.juice; if (inside.juice) T.juice = inside.juice } // an inside may say what runs out of it, or that nothing does
  stuff(F, inside, pulp, ctx); inside.lipInk = (q, o) => o.set(T.blend(T.under, T.pith, 0.25), 0.5, 0.8).glow(T.glow, 0.1)
  // A flat face that shines all at once is a white face: keep its gloss down and its surface a little uneven.
  { const flesh = inside.flesh; inside.flesh = (q, o) => { flesh(q, o); o.gloss = min(o.gloss, 0.55); o.h += 0.004 * F.U * noise(q.x * 24 / F.U, q.y * 24 / F.U, q.z * 24 / F.U) } }
  // Overripe flesh browns and shines from the core; the dirt never gets inside.
  if (rot) { const flesh = inside.flesh; inside.flesh = (q, o) => { flesh(q, o); const n = noise(q.x * 5 / F.U + 3, q.y * 5 / F.U, q.z * 5 / F.U); o.to(T.night, rot * 0.55 * smooth(-0.1, 0.5, n)).glow(T.mould, rot * 0.7 * smooth(0.28, 0.02, abs(n))) } }
  // Chambers darken with depth, and whatever burns in them lights their walls in its own colour.
  { const lamps = (inside.seeds ?? []).filter(s => s.kind === 'sun'), wall = inside.wall, U = F.U; inside.wall = (q, o) => { wall(q, o); const d = smooth(0.03 * U, 0.75 * U, q.deep); o.light(1 - 0.5 * d); o.ao *= 1 - 0.6 * d; o.ga *= 0.72; for (const s of lamps) { const x = s.p[0] - q.x, y = s.p[1] - q.y, z = s.p[2] - q.z, l = hypot(x, y, z), face = q.n ? max(0, (x * q.n[0] + y * q.n[1] + z * q.n[2]) / (l || 1)) : 0.6; o.glow(T.blend([o.r, o.g, o.b], T.glow2, 0.6), (0.25 + 0.65 * face) * Math.exp(-(((l - s.r) / (0.62 * U)) ** 2))) } } }
  const D = ctx.detail; F.inside = inside; inside.sharpen = rind.sharpen; if (rind.shell) inside.nu = 120; // most of it is hidden
  kind.inner?.(F, inside); F.carve = carve(shape, inside, { detail: D, faces }); F.rng = ctx.fork('crown').rng; F.out = [...CROWNS[kind.crown?.kind ?? 'stalk'](F, kind.crown), ...(kind.crown2 ? CROWNS[kind.crown2.kind](F, kind.crown2) : []), ...bitsOf(F, [...(rind.bits || rind.fuzz ? [] : kind.bits ?? []), ...(rind.bits ?? [])])]
  if (rot > 0.05) F.out.push(...bitsOf({ ...F, T: { ...T, skinA: T.mould, accent: T.pale, glow: T.mould, glow2: T.mould }, rng: ctx.fork('mould').rng }, [{ kind: 'hair', n: round(420 * rot), h: 0.09, w: 0.07, lit: 1 }]).filter(b => noise(b.p[0] * 2.3 / F.U + 8, b.p[1] * 2.3 / F.U + plan.seed, b.p[2] * 2.3 / F.U) > 0.12), ...CROWNS.feelers(F, { n: round(2 + 4 * rot), long: 0.35 + 0.35 * rot, lit: 1 }))
  if (rind.fuzz) F.pelt = pelt(F, D < 0.3 ? { ...rind.fuzz, rows: min(2, rind.fuzz.rows) } : rind.fuzz, ctx.fork('pelt').rng, D)
  if (rind.shell) F.shell = shellOf(F, rind.shell, D, ctx.fork('shell').rng)
  F.D = { T, U: F.U, lit: mix(0.75, 1, ctx.lit), k: (n, least = 3) => max(least, round(n * max(0.36, min(1, D ** 0.5) * (F.busy ?? 1)))), rng: l => new Rng(`${ctx.genome.seed}/${l}`) }
  kind.after?.(F); return F
}

/** Make the flesh of an inside out of something: the inside keeps its rooms, the pulp says what lies between them. */
function stuff(F, inside, pulp, ctx) {
  if (!pulp) return; const { T, U, shape } = F, cavity = inside.cavity ?? (() => 9), flesh = inside.flesh, wall = inside.wall
  if (pulp.cavity) { inside.grid = max(68, inside.grid ?? 60); inside.cavity = (p, q) => { const c = cavity(p, q); return c < 0.02 * U || q.e < 0.12 * U ? c : min(c, pulp.cavity(F, q, c)) } }
  if (pulp.paint) inside.flesh = (q, o) => { flesh(q, o); if (q.e < 0.03) return; pulp.paint(F, q, o); rindLine(F, q, o, inside.rind + 0.02); if (q.c < 0.012 * U) o.glow(T.glow, 0.3 * smooth(0.012 * U, 0, q.c)) }
  if (pulp.clear) {
    const r = ctx.fork('jelly').rng, deep = inside.rind + 0.05, q = {}, hung = []; inside.cavity = (p, q) => min(cavity(p, q), deep * U - q.e); const old = inside.seeds ?? []
    for (let i = 0; i < 900 && hung.length < 95; i++) { const p = [r.range(-1, 1) * shape.rMax, r.range(shape.yLo, shape.yHi), r.range(-1, 1) * shape.rMax], s = U * (i % 3 ? r.range(0.008, 0.026) : r.range(0.03, 0.045)); shape.lie(...p, q); if (q.e < (deep + 0.03) * U + s || old.concat(hung).some(o => hypot(o.p[0] - p[0], o.p[1] - p[1], o.p[2] - p[2]) < o.r * (o.long ?? 1) + s + 0.01 * U)) continue; hung.push({ p, r: s, kind: i % 3 ? 'bubble' : 'pip', long: i % 3 ? undefined : 1.5, free: true, axis: r.dir() }) }
    inside.seeds = [...old, ...hung]; inside.wall = (q, o) => { wall(q, o); const n = noise(q.x * 4 / U, q.y * 4 / U, q.z * 4 / U); if (q.e < (deep + 0.03) * U) { o.set(T.blend(T.flesh, T.deep, 0.45 + 0.5 * n), 0.7, 0.9).glow(T.flesh, 0.16 + 0.2 * smooth(0, 0.4, n)); o.ao = 0.8 } }
    inside.gel = { paint(q, o, d) { const e = smooth(0.16, 0, d / U); o.set(T.blend(T.flesh, T.glow, 0.3), 0.86 - 0.3 * e, 1).glow(T.flesh, 0.1 + 0.3 * e); o.pearl = 0.1 } }
  }
}

/** The pelt of a furry skin: where every hair stands and how it lies, once per fruit. */
function pelt(F, { n, h, w, rows, lie }, r, detail) {
  const { shape, U } = F, out = [], few = max(0.16, detail), c = [0]; for (let i = 0; i < 64; i++) c.push(c[i] + shape.radius((i + 0.5) / 64) + 0.01)
  for (let i = 0; i < n * few; i++) {
    const s = r.next() * c[64], u = r.next(), rnd = r.next(), long = r.range(0.65, 1.15), ph = r.next(); let k = 0; while (c[k + 1] < s && k < 63) k++; const t = (k + (s - c[k]) / (c[k + 1] - c[k])) / 64, e = 0.006, p = shape.at(u, t), a = shape.at(u + e, t), b = shape.at(u - e, t), v = shape.at(u, min(1, t + e)), y = shape.at(u, max(0, t - e)); let N = norm(cross(sub(v, y), sub(a, b))); if (dot(N, sub(p, [0, shape.coreAt(t), 0])) < 0) N = N.map(x => -x); if (!(hypot(...N) > 0.5)) continue
    const down = norm(sub(y, v)), side = norm(cross(N, down)), curl = noise(p[0] * 3 / U, p[1] * 3 / U, p[2] * 3 / U) * 1.6 + (rnd - 0.5) * 0.9, d = down.map((x, j) => x * cos(curl) + side[j] * sin(curl))
    out.push({ w: shape.bow(p), n: shape.turn(p, N), d: shape.turn(p, d), s: shape.turn(p, norm(cross(N, d))), h: h * U * long * (0.6 + 0.4 * sin(PI * t)), r: w * U * (0.8 + 0.4 * rnd) / Math.sqrt(few), t, rnd, ph, k: 0.5 + 0.5 * noise(p[0] * 2 / U + 5, p[1] * 2 / U, p[2] * 2 / U) })
  }
  return { list: out, rows, lie }
}

/** A fruit's axes in the world: up is where its crown points, face where its +z side looks. */
const stand = (up, face) => { const y = norm(up), z = norm(sub(face, y.map(v => v * dot(face, y)))); return { x: cross(y, z), y, z } }
const planeAt = (n, p) => [...n, dot(n, p)], back = p => [-p[0], -p[1], -p[2], -p[3], ...(p[4] ? [1] : [])], ghost = p => [p[0], p[1], p[2], p[3], 1]

/** Bodies on the plate for a cut style: { pieces: [planes...], axes, x, z (where, along and towards the eye), lift }. */
function serve(F, style, g) {
  const { shape, kind } = F, w = F.wide, L = shape.long, long = L / shape.rMax > 2.6, eye = norm([sin(0.5), 0, cos(0.5)]), right = [eye[2], 0, -eye[0]], tip = (a, v = eye) => add(v.map(c => c * cos(a)), [0, sin(a), 0]), k = clamp(g.cutAt) - 0.5, gap = g.gap * 0.55 * F.U
  const roll = (up, a, n) => { const s = cross(n, up); return up.map((v, i) => v * cos(a) + s[i] * sin(a)) }, z0 = k * 1.5 * w, y0 = shape.yLo + L * (0.5 + k * 0.8), mid = shape.bow([0, (kind.cutY ?? 0) * L + y0, 0]), across = planeAt(shape.turn([0, (kind.cutY ?? 0) * L + y0, 0], [0, 1, 0]), mid), along = [0, 0, 1, z0]
  const faceUp = (n, a, spin = 0) => { const up = roll(norm(cross(n, right)), spin, n); return up } // the direction of the crown on a face that looks along n
  if (style === 'halves') {
    const lie = long ? 0.42 : 0, a = tip(long ? 0.3 : 0.52), b = tip(long ? 0.86 : 0.62), at = long ? 0.62 * w + gap * 0.5 : (F.pulp?.strings ? 0.86 : 0.38) * w + gap * 0.5
    // +z half shows its back: turn it round so its face looks out.
    const A = faceUp(a, 0, long ? lie : 0.16), B = faceUp(b, 0, long ? 1.25 : -0.5)
    const near = long ? { x: 0.3 * w, z: 1.05 * w + gap } : { x: at, z: 0.62 * w + gap * 0.5 }, behind = long ? { x: -0.35 * w, z: -0.8 * w } : { x: -at, z: -0.62 * w }
    return [{ pieces: [[[-0, -0, -1, -z0]]], axes: stand(B, b), ...near }, { pieces: [[along]], axes: stand(A, a.map(v => -v)), ...behind }]
  }
  if (style === 'crosscut') { const a = tip(1.0), b = tip(0.34); const base = { pieces: [[back(across)]], axes: stand(a, right), x: (0.42 * w + gap * 0.5), z: 0.95 * w }, top = { pieces: [[across]], axes: stand(b.map(v => -v), right), x: -(0.42 * w + gap * 0.5), z: -0.75 * w }; return [base, top] }
  if (style === 'wedge' || style === 'cutaway') {
    const px = [1, 0, 0, k * 1.2 * w], pz = [0, 0, 1, k * 1.2 * w], py = [0, 1, 0, y0 - 0.06 * L], turn = norm([-1 * 0.72, 0, 1]), up = kind.lie ? [0.25, 1, 0] : [0, 1, 0], out = norm(add(eye.map((v, i) => v * 0.72), right.map(v => v * 0.02)))
    // The open quarter (+x, +z) looks at the eye.
    const ax = { y: norm(add([0, 1, 0], eye.map(v => v * 0.2))) }, q = norm(add(eye.map(v => v * cos(0.72)), right.map(v => v * sin(0.72)))); const s = stand(ax.y, add(eye.map(v => v * cos(0.785)), right.map(v => -v * sin(0.785)))), axes = s
    if (style === 'wedge') return [{ pieces: [[px, back(pz)], [ghost(back(px)), ghost(back(pz))], [back(px), ghost(pz)]].map(l => l.map(p => p)), axes, x: -0.42 * w, z: -0.3 * w }, { pieces: [[px, pz]], axes: stand(faceUp(tip(0.5), 0, 0.55), norm(add(tip(0.5).map(v => -v), right.map(v => v * 0.95)))), x: 0.95 * w + gap, z: 0.62 * w + gap * 0.5 }]
    return [{ pieces: [[px, pz, back(py)], [px, back(pz), py], [back(px), pz, py]].map((l, i) => l.map((p, j) => (j === [2, 1, 0][i] ? p : ghost(p)))).concat([[ghost(back(px)), ghost(back(pz)), ghost(py)], [ghost(px), ghost(back(pz)), ghost(back(py))], [ghost(back(px)), ghost(back(py))]]), axes, x: 0, z: 0 }]
  }
  if (style === 'slices' || style === 'levitate') {
    const n = long ? 5 : 4, lo = 0.05, hi = 0.95, cuts = Array.from({ length: n - 1 }, (_, i) => { const y = shape.yLo + L * clamp(mix(lo, hi, (i + 1) / n) + k * 0.4, 0.04, 0.96), p = [0, y, 0]; return planeAt(shape.turn(p, [0, 1, 0]), shape.bow(p)) }), slab = i => [...(i ? [cuts[i - 1]] : []), ...(i < n - 1 ? [back(cuts[i])] : [])]
    if (style === 'slices') return Array.from({ length: n }, (_, i) => { const e = i / (n - 1) * 2 - 1, a = tip(i ? 0.42 : 0.5), up = i === n - 1 ? norm(add(tip(0.3), right.map(v => v * 0.9))) : a, room = (long ? 0.85 : 0.5) * w + gap * 0.5; return { pieces: [slab(n - 1 - i)], axes: stand(up.map(v => v), right), x: e * (n - 1) / 2 * room, z: e * 0.95 * w } }).map((b, i) => ({ ...b, axes: i === 0 ? stand(tip(0.42).map(v => -v), right) : b.axes }))
    // Hung one over the other, each leaning to show its face, the lower ones nearer.
    const a = norm([eye[0], 0.62, eye[2]]), dir = norm([-eye[0] * 0.3, 1, -eye[2] * 0.3]), step = (long ? 0.95 : 0.66) * w + gap * 0.9
    return Array.from({ length: n }, (_, i) => ({ pieces: [slab(i)], axes: stand(add(a, right.map(v => v * 0.05 * (i % 2 ? 1 : -1))), right), float: (i - (n - 1) / 2) * step, a: dir, side: right.map(v => v * w * 0.12 * (i % 2 ? 1 : -1)), i, n, w }))
  }
  const up = kind.lie ? norm(add(right, [0, 0.12, 0])) : norm([0.05, 1, 0.08]); return [{ pieces: [[]], axes: stand(up, kind.lie ? add(eye, [0, 0.5, 0]) : eye), x: 0, z: 0 }]
}

/** Write one body to the mesh. S: metres per fruit unit. rest: sit it on the ground, or null to leave it where the whole fruit has it. */
function lay(ctx, m, F, body, S, home = null) {
  const { shape, inside, D, rind, pulp, T } = F, uncut = body.pieces.every(l => l.every(p => p[4])), outs = F.carve.pieces(body.pieces, uncut && !!rind.clear), { x, y, z } = body.axes, eye = norm([sin(0.5), 0, cos(0.5)]), right = [eye[2], 0, -eye[0]], far = [1e9, 1e9, 1e9], top = [-1e9, -1e9, -1e9]
  const way = p => [0, 1, 2].map(c => x[c] * p[0] + y[c] * p[1] + z[c] * p[2]), soups = outs.flatMap(o => [o.skin, ...o.faces, o.walls, o.lips].filter(Boolean)); for (const s of soups) for (let i = 0; i < s.n; i++) { const a = s.a, j = i * W; for (let c = 0; c < 3; c++) { const v = x[c] * a[j] + y[c] * a[j + 1] + z[c] * a[j + 2]; if (v < far[c]) far[c] = v; if (v > top[c]) top[c] = v } }
  if (!soups.some(s => s.n)) return null
  let o; if (home) o = home; else if (body.float !== undefined) { const c = [0, 1, 2].map(i => (far[i] + top[i]) / 2); o = [0, 1, 2].map(i => (-c[i] + body.a[i] * body.float + body.side[i]) * S); o[1] += F.high * S } else { const c = [0, 1, 2].map(i => (far[i] + top[i]) / 2); o = [0, 1, 2].map(i => (right[i] * body.x + eye[i] * body.z - c[i]) * S); o[1] = -far[1] * S - 0.004 * S }
  const fr = { o, x, y, z }, pivot = home ? [0, 0, 0] : body.float !== undefined ? [0, 0, 0] : [o[0] + (far[0] + top[0]) / 2 * S, 0, o[2] + (far[2] + top[2]) / 2 * S], from = m.n, hold = () => { m.anchor(pivot, [0, 1, 0]); m.part = 0 }
  // One body, one pivot on the ground, one piece for the mesh's bookkeeping: its first point is that pivot and one empty triangle ties the last to it.
  m.at().root(pivot, [0, 1, 0], false).ink(F.T.skinB).glow().skin(0.3, 0.3).bind(0, 0.3).flex(0); const first = m.v(...pivot, 0, 1, 0)
  const sway = body.float !== undefined ? [0.012 * F.U * S, (body.i * 0.31) % 1] : null
  const pour = (s, list) => {
    if (!s?.tris.length) return; m.at(fr, S); hold(); m.list = list; const a = s.a, b = m.n
    for (let i = 0; i < s.n; i++) { const j = i * W; m.ink([a[j + 6], a[j + 7], a[j + 8]], a[j + 9]); m.glow([a[j + 10], a[j + 11], a[j + 12]], a[j + 13]); m.skin(a[j + 14], a[j + 15], a[j + 16]); m.flex(0, a[j + 17], 0.3); m.v(a[j], a[j + 1], a[j + 2], a[j + 3], a[j + 4], a[j + 5]) }
    for (const t of s.tris) list.push(b + t); m.list = m.solid
  }
  for (const o of outs) { if (!rind.clear) pour(o.skin, m.solid); if (F.shell) pour(F.carve.trim(F.shell, o.planes), SHELLS[rind.shell].thin ? m.veil : m.solid); for (const f of o.faces) pour(f, m.solid); if (!(uncut && rind.clear)) pour(o.walls, m.solid); pour(o.lips, m.solid) }
  D.m = m
  const put = (p, n, scale, draw) => set(shape.bow(p), shape.turn(p, n), scale, draw, p), set = (w, n, scale, draw, p = [0, 0, 0]) => {
    const at = toFrame(fr, w, S), dir = norm(way(n)), fx = norm(way(abs(n[1]) < 0.95 ? cross([0, 1, 0], n) : cross([0, 0, 1], n))), // turned with the fruit, so a thing lies in it the same way in any piece
      f = { o: at, x: fx, y: dir, z: cross(fx, dir) }; m.at(f, S * scale); hold(); m.flex(0, 0.4, 0.3).glow().skin(0.4, 0.5)
    const into = v => { const d = [0, 1, 2].map(c => v[c]); return [dot(m.f.x, d), dot(m.f.y, d), dot(m.f.z, d)] }
    D.local = q => into(sub(toFrame(fr, shape.bow(q), S), at)).map(v => v / S / scale); D.dir = v => into(way(shape.turn(p, v)))
    D.turn = (v, fn) => { const keep = m.f, d = way(shape.turn(p, v)); let X = sub(d, dir.map(c => c * dot(d, dir))); if (hypot(...X) > 1e-3) { X = norm(X); m.f = { o: at, x: X, y: dir, z: cross(X, dir) } } fn(); m.f = keep }
    draw(D)
  }
  // What lives in it: whose centre this piece holds, if the knife or the flood came to it.
  const cut = !uncut || !!rind.clear, room = (w, d) => { let l = 9; for (const o of outs) for (const [a, b, c, e, gh] of o.planes) { if (gh) continue; const v = -(d[0] * a + d[1] * b + d[2] * c); if (v > 0.02) l = min(l, (w[0] * a + w[1] * b + w[2] * c - e) / v) } return max(0, l) + 0.05 * F.U }, many = body.pieces.length > 1
  if (cut) {
    const near = (w, r) => outs.some(o => o.held(w, -1e-6) && o.near(w) < r), open = w => outs[0].open(w), own = w => outs.some(o => o.held(w, 0))
    const list = F.carve.seeds.filter(s => { const w = shape.bow(s.p); return own(w) && (near(w, s.r * 1.02) || open(w)) }), thin = ctx.detail < 0.35 && list.length > 60; F.busy = clamp(sqrt(200 / max(1, list.length)), 0.5, 1)
    for (const [i, s] of list.entries()) if (!thin || i % 2 === 0 || !s.free) put(s.p, s.axis ?? [0, 1, 0], s.r, D => DWELLERS[s.kind](D, s))
    F.busy = 1; const grown = (inside.grown ?? []).filter(s => { const w = shape.bow(s.hold ?? s.p); if (!own(w)) return false; if (s.close) return near(w, s.close); const e = shape.bow(add(s.p, s.n.map(v => v * 0.055 * F.U))); return s.hold ? open(w) : open(e) || open(w) }); F.busy = clamp(sqrt(240 / max(1, grown.length)), 0.6, 1)
    const some = ctx.detail < 0.35 && grown.length > 60; for (const [i, s] of grown.entries()) if (!some || s.hold || i % 3 === 0) put(s.p, s.n, 1, D => s.draw(D, s.hold || many ? 9 : room(shape.bow(s.p), shape.turn(s.p, s.n)))); F.busy = 1
  }
  if (pulp?.tufts && !uncut) tufts(ctx, F, outs, pulp.tufts, set)
  let nth = 0; for (const s of F.out) { if (s.skin && ctx.detail < 0.3 && nth++ % 2) continue; const w = shape.bow(s.p), o = outs.find(o => o.held(w, 0)); if (!o || (s.skin && (o.near(w) < min(0.03 * F.U + 0.2 * s.small, 0.12 * F.U)))) continue; const at = toFrame(fr, w, S); if (s.skin && !home && at[1] < s.small * S * 1.1 && way(shape.turn(s.p, s.n))[1] < -0.1) continue; put(s.p, s.n, 1, s.draw) }
  for (const o of outs) if (o.gel) pour(o.gel, m.clear)
  if (F.pelt) comb(m, F, outs, fr, S, way, hold)
  if (rind.clear) for (const o of outs) { if (uncut && o.walls) { for (let i = 0; i < o.walls.n; i++) { o.walls.a[i * W + 14] = 0.8; o.walls.a[i * W + 13] *= 0.5 } pour(o.walls, m.clear) } pour(o.skin, m.clear) }
  if (rind.coat) coat(ctx, m, F, outs, fr, S, pour, hold, way, home)
  // Wax: an even clear layer, so the light plays above the colours and not on them.
  if (rind.glaze && ctx.detail > 0.25) for (const o of outs) { const s = o.skin, a = s.a; for (let i = 0; i < s.n; i++) { const j = i * W, h = rind.glaze * F.U * smooth(0, 0.03 * F.U, o.near([a[j], a[j + 1], a[j + 2]])); for (let c = 0; c < 3; c++) a[j + c] += a[j + 3 + c] * h; a.set([a[j + 6] * 0.5, a[j + 7] * 0.5, a[j + 8] * 0.5, 1, 0, 0, 0, 0, 1, 1, 0.12], j + 6) } pour(s, m.clear) }
  dewdrops(ctx, m, F, outs, put)
  // It stands on whatever sticks out of it: spines, horns, a crown.
  if (!home && body.float === undefined) { let low = 0; for (let i = first + 1; i < m.n; i++) low = min(low, m.posA[i * 3 + 1]); if (low < 0) { for (let i = first + 1; i < m.n; i++) m.posA[i * 3 + 1] -= low; o[1] -= low } }
  if (!home) juice(ctx, m, F, outs, body, fr, S, pivot, hold, far, top, way)
  if (sway) for (let i = first + 1; i < m.n; i++) if (m.bindA[i * 4 + 2] === 0) { m.bindA[i * 4 + 2] = sway[0]; m.skinA[i * 4 + 3] = 1; m.bindA[i * 4 + 3] = sway[1] }
  m.at(); m.glow().flex(0); m.solid.push(first, first, m.n - 1); m.markRole(from, ROLE.TUBER); return { outs, fr }
}
const toFrame = (f, p, S) => [0, 1, 2].map(c => f.o[c] + (f.x[c] * p[0] + f.y[c] * p[1] + f.z[c] * p[2]) * S)

/** What stands on a cut face: grains, water, pulled strings. */
function tufts(ctx, F, outs, { n, draw }, set) {
  const r = ctx.fork('tufts').rng, faces = outs.flatMap(o => o.faces), all = faces.reduce((s, f) => s + f.n, 0), want = round(ctx.count(n) * (outs.length > 1 || F.slim ? 0.6 : 1)); let made = 0
  for (let i = 0; i < want * 9 && made < want && all; i++) { let k = floor(r.next() * all), f = 0; while (k >= faces[f].n) k -= faces[f++].n; const a = faces[f].a, j = k * W, w = [a[j], a[j + 1], a[j + 2]], c = F.carve.empty(w); if (c < 0.035 * F.U || F.carve.q.e < 0.1 * F.U) continue; made++; set(w, [a[j + 3], a[j + 4], a[j + 5]], 1, D => draw(D, r)) }
}

/** Draw the hairs this body has. */
function comb(m, F, outs, fr, S, way, hold) {
  const { T, pelt: { list, rows, lie }, U, D } = F; m.at(); m.held = true; hold(); m.thin(true)
  for (const e of list) {
    const o = outs.find(o => o.held(e.w, 0)); if (!o || o.near(e.w) < 0.012 * U) continue; const p = toFrame(fr, e.w, S), n = way(e.n), d = way(e.d), s = way(e.s), b = m.n
    const dust = (F.grime * 0.75 + F.rot * 0.3) * (0.4 + 0.8 * e.k)
    for (let j = 0; j <= rows; j++) { const t = j / rows, a = lie * t ** 0.7, q = [0, 1, 2].map(c => p[c] + (n[c] * cos(a * 0.75) * t + d[c] * sin(a) * t * 1.05 + s[c] * 0.12 * sin(t * 5 + e.ph * 6) * t * (rows > 1 ? 1 : 0)) * e.h * S), w = e.r * S * (1 - t) ** 0.7; if (q[1] < 0) q[1] = 0.0004 * S
      m.ink(T.blend(rows > 1 ? T.blend(T.blend(T.skinA, T.skinB, 0.35 + 0.65 * t), T.accent, 0.75 * t * t * (0.3 + e.k)) : T.blend(T.skinB, T.accent, t * (0.45 + 0.4 * e.k)), T.dust, dust), 0.45 + 0.55 * t).skin(0.85, rows > 1 ? 0.45 : 0.05, 0).glow(T.glow, rows > 1 ? 0.35 * smooth(0.8, 1, t) * e.k * D.lit : 0).flex(e.h * S * 0.16 * (rows > 1 ? 1 : 0.2), t, e.ph)
      if (j < rows) { m.v(q[0] - s[0] * w, q[1] - s[1] * w, q[2] - s[2] * w, ...n); m.v(q[0] + s[0] * w, q[1] + s[1] * w, q[2] + s[2] * w, ...n) } else m.v(...q, ...n) }
    for (let j = 0; j < rows; j++) { const a = b + j * 2; j < rows - 1 ? m.quad(a, a + 1, a + 3, a + 2) : m.tri(a, a + 1, a + 2) }
  }
  m.flex(0); m.thin(false)
}

/** Slime over the skin: a clear layer, thickest where it has run to, and what hangs from it. */
function coat(ctx, m, F, outs, fr, S, pour, hold, way, home) {
  const { T, U, D, rind: { coat: { thick, drip } } } = F, r = ctx.fork('coat').rng, spots = []
  for (const o of outs) { const s = o.skin, a = s.a; for (let i = 0; i < s.n; i++) { const j = i * W, w = [a[j], a[j + 1], a[j + 2]], n = way([a[j + 3], a[j + 4], a[j + 5]]), k = noise(w[0] * 2.3 / U + 4, w[1] * 2.3 / U, w[2] * 2.3 / U), run = smooth(-0.2, 0.35, k - 0.35 * n[1]), h = U * thick * (0.12 + 1.6 * run) * smooth(0.005 * U, 0.06 * U, o.near(w)); for (let c = 0; c < 3; c++) a[j + c] += a[j + 3 + c] * h - (c === 1 && home ? 0 : 0); if (n[1] < -0.25 && run > 0.5 && o.near(w) > 0.05 * U) spots.push(toFrame(fr, [a[j], a[j + 1], a[j + 2]], S)); a.set([...T.blend(T.glow, T.pale, 0.35), 1, ...T.glow, 0.02 + 0.07 * run, 0.93, 1, 0.2], j + 6) } s.tris.length && s.shade(); pour(s, m.clear) }
  m.at(); m.held = true; hold(); for (let i = 0; i < drip && spots.length; i++) { const p = r.pick(spots), l = min(p[1] * 0.96, U * S * r.range(0.1, 0.45)), w = U * S * r.range(0.016, 0.034); if (l < w) continue; m.ink(T.blend(T.glow, T.pale, 0.35)).skin(0.85, 1, 0.2); cord(m, [0, 0.25, 0.5, 0.75, 0.9, 1].map(t => [p[0], p[1] + w * 0.6 - l * t, p[2]]), t => w * (0.3 + 1.1 * (1 - t) ** 4 + 0.75 * smooth(0.6, 0.95, t)), { sides: D.k(8, 5), glass: true, paint: t => m.glow(T.glow, (0.08 + 0.25 * t) * D.lit) }) }
}

/** Goo stretched between two cut faces that were one: threads that thin and sag, with beads on them. */
function strings(ctx, m, F, laid, S) {
  const { T, U, D } = F, r = ctx.fork('strings').rng, W0 = U * S, edge = l => l.outs.flatMap(o => o.lips ? Array.from({ length: Math.ceil(o.lips.n / 10) }, (_, i) => { const a = o.lips.a, j = min(o.lips.n - 1, i * 10 + 2) * W; return toFrame(l.fr, [a[j], a[j + 1], a[j + 2]], S) }) : [])
  for (let b = 0; b < laid.length - 1; b++) {
    const A = edge(laid[b]), B = edge(laid[b + 1]); if (!A.length || !B.length) continue; const pairs = []; for (let i = 0; i < 260; i++) { const p = r.pick(A), q = r.pick(B); pairs.push([hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) + 0.6 * abs(p[1] - q[1]) - 0.35 * ((p[0] + q[0]) * 0.479 + (p[2] + q[2]) * 0.878) - 0.25 * (p[1] + q[1]), p, q]) } pairs.sort((x, y) => x[0] - y[0])
    const used = []; let made = 0; for (const [, p, q] of pairs) { const l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (made > 10) break; if (l < 0.2 * W0 || l > 1.7 * W0 || used.some(u => hypot(p[0] - u[0], p[1] - u[1], p[2] - u[2]) < 0.1 * W0)) continue; used.push(p); made++
      const sag = min(l * r.range(0.05, 0.28), min(p[1], q[1]) * 0.8), w = W0 * r.range(0.018, 0.036), on = t => [0, 1, 2].map(c => mix(p[c], q[c], t) - (c === 1 ? sag * 4 * t * (1 - t) : 0)), n = D.k(18, 8), from = m.n; m.at().root([0, 0, 0], [0, 1, 0], false).bind(0, 0.3).flex(0).ink(T.flesh).skin(0.9, 1, 0.15); m.held = true; const first = m.v(0, 0, 0, 0, 1, 0)
      cord(m, Array.from({ length: n + 1 }, (_, i) => on(i / n)), t => w * (0.24 + 0.95 * abs(2 * t - 1) ** 3 * smooth(-0.03, 0.05, min(t, 1 - t)) + 0.4 * Math.exp(-(((t - 0.55) / 0.04) ** 2))), { sides: D.k(7, 5), round: false, paint: t => m.ink(T.blend(T.flesh, T.pale, 0.3 * sin(t * PI))).glow(T.glow, (0.1 + 0.4 * sin(t * PI)) * D.lit) }); m.at(); m.solid.push(first, first, m.n - 1); m.markRole(from, ROLE.TUBER) }
  }
}

/** Dew: small clear lenses on the skin, in loose groups. */
function dewdrops(ctx, m, F, outs, put) {
  const { shape, U, T } = F, g = ctx.g.dew, r = ctx.fork('dew').rng, n = round(ctx.count(150) * g); if (g < 0.02) return
  const lift = (F.pelt ? F.rind.fuzz.h * 0.55 * (F.pelt.rows > 1 ? 0.5 : 1) : F.rind.coat ? F.rind.coat.thick : 0) * U // on the hair, on the slime
  for (let i = 0; i < n; i++) { const u = r.next(), t = r.range(0.1, 0.97), p = shape.at(u, t), w = shape.bow(p), s = U * (r.chance(0.15) ? r.range(0.02, 0.032) : r.range(0.006, 0.016)), o = outs.find(o => o.held(w, 0)), e = 0.006, k = noise(p[0] * 2.4, p[1] * 2.4, p[2] * 2.4 + 5); if (!o || o.near(w) < 0.04 * U || k < -0.1) continue
    const a = shape.at(u + e, t), b = shape.at(u - e, t), c = shape.at(u, min(1, t + e)), d = shape.at(u, t - e); let N = norm(cross(sub(c, d), sub(a, b))); if (dot(N, sub(p, [0, shape.coreAt(t), 0])) < 0) N = N.map(v => -v)
    put(p, N, 1, D => { m.ink(T.white).skin(0.96, 1, 0.1).glow(T.glow, 0.05); ball(m, [0, s * 0.18 + lift, 0], s, { nu: D.k(9, 6), nv: D.k(6, 4), tall: 0.62, glass: true }) }) }
}

/** Juice: a lit puddle under what was cut, beads thrown about it, and drips hanging from the lowest edge of the cut. */
function juice(ctx, m, F, outs, body, fr, S, pivot, hold, far, top, way) {
  const g = ctx.g.juice, { T, U, D } = F, r = ctx.fork('juice' + (body.x ?? 0).toFixed(2) + (body.i ?? 0)).rng, lips = outs.map(o => o.lips).filter(Boolean); if (g < 0.02 || F.dry || !lips.length) return
  const world = (s, i) => toFrame(fr, [s.a[i * W], s.a[i * W + 1], s.a[i * W + 2]], S), c = T.juice, floating = body.float !== undefined
  // Drips.
  let low = 1e9; for (const s of lips) for (let i = 0; i < s.n; i += 5) low = min(low, world(s, i)[1]); const spots = []; for (const s of lips) for (let i = 2; i < s.n; i += 5) { const p = world(s, i); if (p[1] < low + 0.34 * U * S) spots.push(p) }
  m.at(); m.held = true; hold()
  for (let i = 0; i < round((F.pulp?.strings ? 24 : 9) * g) && spots.length; i++) { const p = r.pick(spots), l = min(p[1] * 0.9, U * S * r.range(0.04, 0.17) * (floating ? 1.5 : 1)), w = U * S * r.range(0.008, 0.015) * (F.pulp?.strings ? 1.7 : 1); if (l < w * 2) continue; m.ink(c).skin(0.8, 1, 0.1); cord(m, [0, 0.3, 0.6, 0.85, 1].map(t => [p[0], p[1] - l * t, p[2]]), t => w * (0.35 + 0.25 * (1 - t) ** 3 + 0.8 * smooth(0.55, 0.95, t)), { sides: D.k(7, 5), paint: t => m.glow(T.glow, (0.15 + 0.5 * t) * D.lit) }) }
  if (floating && body.i) return
  // The puddle: a low lens with a wandering edge.
  const R = (floating ? 0.62 * F.wide : 0.4 * max(top[0] - far[0], top[2] - far[2])) * S * (0.5 + 0.75 * g), n = D.k(84, 20), rows = 7, sd = r.range(0, 50), base = m.n, rim = a => R * (0.86 + 0.36 * noise(cos(a) * 1.4 + sd, sin(a) * 1.4, 2) + 0.12 * noise(cos(a) * 4 + sd, sin(a) * 4, 7)), h = 0.018 * U * S, eye = [sin(0.5), 0, cos(0.5)], cx = pivot[0] + eye[0] * R * (floating ? 0 : 0.2), cz = pivot[2] + eye[2] * R * (floating ? 0 : 0.2)
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, k = j / rows, s = sin(k * PI / 2), q = rim(a) * s, y = h * cos(k * PI / 2) ** 0.7 + 0.0006 * S, e = smooth(0.72, 1, k); m.ink(T.blend(c, T.deep, 0.5 * (1 - e)), 1).skin(0.75, 1, 0.12).glow(T.glow, (0.14 + 0.4 * e) * D.lit * (0.5 + 0.5 * g)); const N = norm([cos(a) * e * 1.4, 1, sin(a) * e * 1.4]); m.v(cx + cos(a) * q, y, cz + sin(a) * q, ...N) }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = base + j * n + i, b = base + j * n + (i + 1) % n; if (j) m.tri(a, b, b + n); m.tri(a, b + n, a + n) }
  for (let i = 0; i < round(8 * g); i++) { const a = r.range(0, TAU), d = rim(a) * r.range(1.06, 1.22), s = U * S * r.range(0.012, 0.035); m.ink(c).skin(0.8, 1, 0.1).glow(T.glow, 0.35 * D.lit); ball(m, [cx + cos(a) * d, s * 0.22, cz + sin(a) * d], s, { nu: D.k(10, 6), nv: D.k(6, 4), tall: 0.4 }) }
}

/** Threads of light and floating beads that hold a levitating fruit together. */
function beams(ctx, m, F, bodies, S) {
  const { U, T, D } = F, r = ctx.fork('beams').rng, a = bodies[0].a, side = norm(cross(a, [0.3, 0.2, 1])), up = cross(side, a), from = m.n; m.at().root([0, 0, 0], [0, 1, 0], false).glow().flex(0).bind(0, 0.3); const first = m.v(0, 0, 0, 0, 1, 0); m.held = true
  const on = (h, x, z) => [0, 1, 2].map(c => (a[c] * h + side[c] * x + up[c] * z) * S + (c === 1 ? F.high * S : 0)), n = bodies.length, step = bodies[1].float - bodies[0].float
  for (let i = 0; i < n - 1; i++) { const h = (bodies[i].float + bodies[i + 1].float) / 2, g2 = step * 0.5; for (let j = 0; j < 7; j++) { const b = j * GOLDEN, d = F.wide * 0.5 * sqrt((j + 0.4) / 7), x = cos(b) * d, z = sin(b) * d; cord(m, [-1, -0.4, 0.4, 1].map(k => on(h + k * g2, x + 0.012 * U * sin(k * 3 + j), z)), t => U * S * (0.0035 + 0.007 * (2 * t - 1) ** 6), { sides: 4, round: false, paint: t => m.ink(T.white).skin(0.5, 0.5).glow(T.blend(T.glow, T.white, 0.3), D.lit).flex(0, 0.2 + 0.6 * t, j / 7) }) }
    for (let j = 0; j < 9; j++) { const b = r.range(0, TAU), d = F.wide * sqrt(r.range(0.02, 1.25)), s = U * S * r.range(0.008, 0.026); m.ink(T.juice).skin(0.8, 1, 0.2).glow(T.glow, 0.55 * D.lit).flex(0.05 * U * S, 1, r.next()); ball(m, on(h + r.range(-0.3, 0.3) * step, cos(b) * d, sin(b) * d), s, { nu: D.k(9, 5), nv: D.k(6, 4) }) } }
  m.flex(0); m.at(); m.solid.push(first, first, m.n - 1); m.markRole(from, ROLE.TUBER)
}

const unit = (F, H) => H / (2 * F.U)
const FACES = { whole: 1, halves: 2, crosscut: 2, wedge: 2.4, cutaway: 1.5, slices: 5, levitate: 5 }
/** A larder family's build(). kind: an entry of KINDS. */
export function buildLarder(ctx, m, kind) {
  const style = CUTS.includes(ctx.genome.form) ? ctx.genome.form : 'halves', F = fruitOf(ctx, kind, FACES[style]), S = kind.S ?? unit(F, ctx.height); F.wide = F.shape.rMax * (1 - 0.3 * 0); const bodies = serve(F, style, ctx.g)
  if (style === 'levitate') { const a = bodies[0].a; F.high = abs(bodies[0].float) * a[1] + F.wide * 0.9 + 0.3 * F.U }
  const laid = bodies.map(b => lay(ctx, m, F, b, S)).filter(Boolean); if (F.pulp?.strings) strings(ctx, m, F, laid, S); if (style === 'levitate') beams(ctx, m, F, bodies, S)
}

// The last few fruits under the knife, so that every further cut of the same one costs only its own piece.
const board = new Map()
/** Forget them. A fruit cut again from the board may differ from its first cut in the last digit (1e-9 m): the first look at its chambers is finer than what is kept of it. */
export const clearBoard = () => board.clear()
/**
 * sliceFruit(genome, { cuts, detail }) -> what grow() gives, for the part of a fruit in front of every plane, plus `piece`.
 * cuts: [[nx, ny, nz, d], ...] in metres, in the frame of the whole fruit as grow({ ...genome, form: 'whole' }) stands it, foot at the
 * origin: the piece holds every point p with n.p >= d. Pieces stay where they were in the whole fruit. To cut a piece again, give its
 * planes and the new one, once as it is and once with all four numbers turned round. No cuts: the whole fruit.
 * piece.seeds: the plant's own seeds that show in it, [{ n, at: [x, y, z], r }], for a hand to take out (parts/harvest-link.js).
 * piece: { cuts, middle: [x, y, z] of the whole fruit's flesh, centre: [x, y, z] of this piece, empty: true when nothing is left, skin, flesh, juice, glow: colours, linear, for the splash }
 */
export function sliceFruit(genome, { cuts = [], detail = 0.4 } = {}) {
  const own = PIECES.get(genome.kind)?.(genome), g = own?.genome ?? resolve({ ...genome, form: 'whole' }), kind = own?.kind ?? LARDER.get(g.family); if (!kind) throw new Error(`"${g.family}" is not a larder fruit. Known: ${[...LARDER.keys()].join(', ')}`)
  const key = JSON.stringify([g, detail, own?.key]); let piece = null
  const m = grow(g, { detail, build(ctx, mesh) {
    if (kind.dials) ctx = { ...ctx, g: { ...ctx.g, ...kind.dials } }
    let F = board.get(key); if (!F) { F = fruitOf(ctx, kind, 2.4); F.wide = F.shape.rMax; const [b] = serve(F, 'whole', ctx.g), s = F.carve.skin, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < s.n; i++) for (let c = 0; c < 3; c++) { const v = b.axes.x[c] * s.a[i * W] + b.axes.y[c] * s.a[i * W + 1] + b.axes.z[c] * s.a[i * W + 2]; lo[c] = min(lo[c], v); hi[c] = max(hi[c], v) } F.S = kind.S ?? unit(F, g.height); F.axes = b.axes; F.home = [-(lo[0] + hi[0]) / 2, -lo[1] - 0.004, -(lo[2] + hi[2]) / 2].map(v => v * F.S); board.set(key, F); if (board.size > 4) board.delete(board.keys().next().value) }
    const { x, y, z } = F.axes, planes = cuts.map(([a, b, c, d]) => { const l = hypot(a, b, c) || 1, n = [a / l, b / l, c / l]; return [dot(x, n), dot(y, n), dot(z, n), (d / l - dot(n, F.home)) / F.S] }), seeds = F.D.taken = [], got = lay(ctx, mesh, F, { pieces: [planes], axes: F.axes }, F.S, F.home), sum = [0, 0, 0]; let area = 0
    if (got) for (const s of [got.outs[0].skin, ...got.outs[0].faces]) { const a = s.a, t = s.tris; for (let i = 0; i < t.length; i += 3) { const [p, q, r] = [0, 1, 2].map(k => { const j = t[i + k] * W; return [a[j], a[j + 1], a[j + 2]] }), w = hypot(...cross(sub(q, p), sub(r, p))); area += w; for (let c = 0; c < 3; c++) sum[c] += w * (p[c] + q[c] + r[c]) / 3 } }
    piece = { cuts, seeds, inside: F.name, middle: toFrame({ ...F.axes, o: F.home }, F.shape.bow([0, F.mid, 0]), F.S), home: F.home, axes: F.axes, units: F.S, centre: area ? toFrame({ ...F.axes, o: F.home }, sum.map(v => v / area), F.S) : [0, 0, 0], empty: !area, skin: F.T.skinB, flesh: F.T.flesh, juice: F.T.juice, glow: F.T.glow }
  } })
  return Object.assign(m, { piece })
}
/** Other things that can be sliced: what `kind` says of a genome -> (genome) => { genome, kind (an entry like KINDS), key }. Filled by harvest-link.js. */
export const PIECES = new Map()
/** Every larder kind by id, for sliceFruit(). */
export const LARDER = new Map()
export { fruitOf, lay, serve }
