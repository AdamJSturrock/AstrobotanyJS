// The larder: single hero fruits, cut open. A kind (src/families/larder.js) is a silhouette, a skin and a crown; an inside
// (larder-insides.js) is what the knife finds; src/core/cut.js is the knife. This file puts them on a plate.
//
// ONE FRUIT, ANY CUTS. sliceFruit(genome, { cuts, detail }) grows the part of a fruit in front of a list of planes, for a game or a
// page where the player holds the knife: plain data in, plain data out, no three.js, so it runs in a worker. See it below.
//
// TO ADD A KIND: write one entry of KINDS in src/families/larder.js (its header says what each field does).
// TO ADD AN INSIDE: write one function in larder-insides.js. It may then be named in any kind's `inside`, or asked for by name with
//   { genes: { inside: INSIDE_NAMES.indexOf('geode') + 1 } }.
import { blend as mixLab, lin2lab, oklch, tune } from '../core/color.js'
import { carve, solid, W } from '../core/cut.js'
import { add, clamp, cross, dot, GOLDEN, mix, norm, smooth, sub, TAU } from '../core/math.js'
import { noise } from '../core/noise.js'
import { Rng } from '../core/rng.js'
import { FORMS } from '../core/skeleton.js'
import { ROLE } from '../motion.js'
import { INSIDES } from './larder-insides.js'
import { bitsOf, CROWNS, reliefOf, sectionOf, skinOf } from './larder-skins.js'
import { ball, blade, cord, DWELLERS } from './larder-things.js'

const { abs, sin, cos, min, max, floor, round, PI, sqrt, hypot } = Math
export const INSIDE_NAMES = Object.keys(INSIDES)
/** How a fruit is served, in the order the Studio lists them. They are this family's forms. */
export const CUTS = ['whole', 'halves', 'crosscut', 'wedge', 'cutaway', 'slices', 'levitate']
// A hybrid grows its own skeleton from its parents' forms: a cut has none, so there it is a single stalk.
for (const c of CUTS) FORMS[c] ??= (rng, g) => FORMS.single(rng, g)

/** Colours by what they do. tone picks palette entries: { skin: [low, middle, top], blush, flesh, deep, vein, accent, seed, leaf }. */
function tones(pal, tone = {}, ripe = 0.5, lit = 1) {
  const at = (v, d) => { v ??= d; return typeof v === 'string' ? pal[v] : tune(pal[v[0]], v[1] ?? 0, v[2] ?? 1, v[3] ?? 0) }, [a, b, c] = tone.skin ?? ['base', 'stem', 'top'], raw = smooth(0.42, 0.08, ripe), over = smooth(0.62, 1, ripe), green = oklch(0.66, 0.13, 128), young = (c, k) => raw ? mixLab(c, green, raw * k) : over ? tune(c, -0.1 * over, 1 + 0.1 * over, 14 * over) : c
  const rt = c => c.map(Math.sqrt), blend = (a, b, k) => { k = k < 0 ? 0 : k > 1 ? 1 : k; const f = i => { const x = sqrt(a[i]), v = x + (sqrt(b[i]) - x) * k; return v * v }; return [f(0), f(1), f(2)] }
  const T = { blend, rt, shift: (c, d) => d ? tune(c, 0, 1, d) : c, ink: (c, k) => c.map(v => v * k), rainbow: k => bow[((round(k * 36) % 36) + 36) % 36], skinA: at(a), skinB: at(b), skinC: at(c), blush: at(tone.blush, 'disc'), flesh: young(at(tone.flesh, 'disc'), 0.5), deep: young(at(tone.deep, ['disc', -0.3, 1.25]), 0.4), body: at(tone.body, 'glow2'), vein: at(tone.vein, 'glow2'), accent: at(tone.accent, 'rim'), seed: at(tone.seed, 'base'), leaf: at(tone.leaf, 'top'), disc: at(tone.disc, 'disc'), tip: pal.tip, glow: at(tone.glow, 'glow'), glow2: at(tone.glow2, 'glow2'), unripe: green, white: [1, 1, 1] }, bow = Array.from({ length: 36 }, (_, i) => oklch(0.74, 0.17, i * 10))
  // Rich, not chalky, whatever the palette: flesh and light keep their chroma, skins stay darker than what they hide and never share
  // its hue, chambers fall away into the dark. tone.light: how light the flesh is (0.62).
  const lch = c => { const [L, a, b] = lin2lab(c); return [L, hypot(a, b), Math.atan2(b, a) * 180 / PI] }, rich = (c, lo, hi, least, turn = 0) => { const [L, C, h] = lch(c); return oklch(clamp(L, lo, hi), max(C, C < 0.012 ? 0.04 : least), h + turn) }, apart = (a, b) => ((lch(a)[2] - lch(b)[2] + 540) % 360 + 360) % 360 - 180, L = tone.light ?? 0.62
  T.flesh = rich(T.flesh, L - 0.05, L + 0.05, 0.15); const gap = apart(T.skinB, T.flesh), turn = abs(gap) < 70 ? (gap < 0 ? -1 : 1) * (tone.turn ?? 125) - gap : 0, g2 = apart(T.glow2, T.flesh), hot = abs(g2) < 50 ? 160 - g2 : 0
  T.skinA = rich(T.skinA, 0.14, 0.3, 0.07, turn); T.skinB = rich(T.skinB, 0.26, 0.46, 0.13, turn); T.skinC = rich(T.skinC, 0.42, 0.66, 0.13, turn); T.blush = rich(T.blush, 0.45, 0.62, 0.17); T.leaf = rich(T.leaf, 0.3, 0.55, 0.11)
  T.deep = rich(T.deep, 0.24, 0.34, 0.12); T.vein = rich(T.vein, 0.5, 0.72, 0.16); T.glow = rich(T.glow, 0.62, 0.78, 0.17); T.glow2 = rich(T.glow2, 0.68, 0.82, 0.17, hot); T.disc = rich(T.disc, 0.5, 0.7, 0.15); T.body = rich(T.body, 0.5, 0.66, 0.14, hot); T.accent = rich(T.accent, 0.6, 0.82, 0.12)
  T.pale = rich(mixLab(T.flesh, [1, 1, 1], 0.4), 0.74, 0.84, 0.06); T.pith = young(rich(mixLab(T.flesh, [1, 1, 1], 0.55), 0.8, 0.9, 0.04), 0.3); T.under = tune(T.skinB, -0.06, 1.25); T.night = tune(pal.base, -0.1, 0.9); T.juice = mixLab(tune(T.flesh, -0.08, 1.5), T.glow, 0.3); T.dust = [0.36, 0.29, 0.21]; T.soil = [0.075, 0.05, 0.034]; T.mould = tune(T.glow, 0.02, 0.9, 40); T.cork = [0.24, 0.14, 0.08]
  for (const k in T) if (Array.isArray(T[k])) T[k] = T[k].map(v => max(v, 0.0008)); return T
}

/** The fruit itself, before anyone cuts it: F, what the insides and skins are written against, and its carver. */
function fruitOf(ctx, kind, faces) {
  const { g } = ctx, plan = ctx.once('larder', r => ({ inside: r.weighted(kind.inside), seed: r.range(0, 60), girth: r.range(0.94, 1.07), bend: r.range(0.75, 1.2) })), name = g.inside >= 1 ? INSIDE_NAMES[clamp(round(g.inside), 1, INSIDE_NAMES.length) - 1] : plan.inside
  const ripe = g.ripe, rot = smooth(0.64, 1, ripe), T = tones(ctx.pal, { ...kind.tone, ...kind.tones?.[name] }, ripe), shape = solid({ outline: kind.outline.map(([r, y]) => [r * plan.girth, y]), core: kind.core, section: sectionOf(kind.section), bend: (kind.bend ?? 0) * plan.bend })
  const F = { T, shape, U: shape.size, mid: (kind.core[0] + kind.core[1]) / 2, ripe, rot, grime: g.grime, seed: plan.seed, size: g.innards * mix(0.82, 1, smooth(0, 0.4, ripe)), rng: ctx.fork('inside').rng, kind, name }
  const rel = reliefOf(shape, kind.relief ?? [], { wrinkle: rot * 0.8 + (kind.wrinkle ?? 0), lump: kind.lump ?? 0.03, seed: plan.seed }); shape.relief = rel.relief; F.pattern = rel.pattern
  const inside = INSIDES[name](F); inside.skin = skinOf(F, kind.skin ?? {}); inside.lipInk = (q, o) => o.set(T.blend(T.under, T.pith, 0.25), 0.5, 0.8).glow(T.glow, 0.1)
  // Overripe flesh browns and shines from the core; the dirt never gets inside.
  if (rot) { const flesh = inside.flesh; inside.flesh = (q, o) => { flesh(q, o); const n = noise(q.x * 5 / F.U + 3, q.y * 5 / F.U, q.z * 5 / F.U); o.to(T.night, rot * 0.55 * smooth(-0.1, 0.5, n)).glow(T.mould, rot * 0.7 * smooth(0.28, 0.02, abs(n))) } }
  // Chambers darken with depth, and whatever burns in them lights their walls in its own colour.
  { const lamps = (inside.seeds ?? []).filter(s => s.kind === 'sun'), wall = inside.wall, U = F.U; inside.wall = (q, o) => { wall(q, o); const d = smooth(0.03 * U, 0.75 * U, q.deep); o.light(1 - 0.5 * d); o.ao *= 1 - 0.6 * d; for (const s of lamps) { const x = s.p[0] - q.x, y = s.p[1] - q.y, z = s.p[2] - q.z, l = hypot(x, y, z), face = q.n ? max(0, (x * q.n[0] + y * q.n[1] + z * q.n[2]) / (l || 1)) : 0.6; o.glow(T.blend([o.r, o.g, o.b], T.glow2, 0.6), (0.25 + 0.65 * face) * Math.exp(-(((l - s.r) / (0.62 * U)) ** 2))) } } }
  const D = ctx.detail; F.inside = inside; F.carve = carve(shape, inside, { detail: D, faces }); F.rng = ctx.fork('crown').rng; F.out = [...CROWNS[kind.crown?.kind ?? 'stalk'](F, kind.crown), ...(kind.crown2 ? CROWNS[kind.crown2.kind](F, kind.crown2) : []), ...bitsOf(F, kind.bits ?? [])]
  if (rot > 0.05) F.out.push(...bitsOf({ ...F, T: { ...T, skinA: T.mould, accent: T.pale, glow: T.mould, glow2: T.mould }, rng: ctx.fork('mould').rng }, [{ kind: 'hair', n: round(420 * rot), h: 0.09, w: 0.07, lit: 1 }]).filter(b => noise(b.p[0] * 2.3 / F.U + 8, b.p[1] * 2.3 / F.U + plan.seed, b.p[2] * 2.3 / F.U) > 0.12), ...CROWNS.feelers(F, { n: round(2 + 4 * rot), long: 0.35 + 0.35 * rot, lit: 1 }))
  F.D = { T, lit: mix(0.75, 1, ctx.lit), k: (n, least = 3) => max(least, round(n * max(0.36, min(1, D ** 0.5) * (F.busy ?? 1)))), rng: l => new Rng(`${ctx.genome.seed}/${l}`) }
  return F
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
    const lie = long ? 0.42 : 0, a = tip(long ? 0.3 : 0.52), b = tip(long ? 0.86 : 0.62), at = long ? 0.62 * w + gap * 0.5 : 0.5 * w + gap * 0.5
    // +z half shows its back: turn it round so its face looks out.
    const A = faceUp(a, 0, long ? lie : 0.16), B = faceUp(b, 0, long ? 1.25 : -0.5)
    const near = long ? { x: 0.3 * w, z: 1.05 * w + gap } : { x: at, z: 0.62 * w + gap * 0.5 }, behind = long ? { x: -0.35 * w, z: -0.8 * w } : { x: -at, z: -0.62 * w }
    return [{ pieces: [[[-0, -0, -1, -z0]]], axes: stand(B, b), ...near }, { pieces: [[along]], axes: stand(A, a.map(v => -v)), ...behind }]
  }
  if (style === 'crosscut') { const a = tip(1.0), b = tip(0.34); const base = { pieces: [[back(across)]], axes: stand(a, right), x: (0.6 * w + gap * 0.5), z: 0.85 * w }, top = { pieces: [[across]], axes: stand(b.map(v => -v), right), x: -(0.6 * w + gap * 0.5), z: -0.65 * w }; return [base, top] }
  if (style === 'wedge' || style === 'cutaway') {
    const px = [1, 0, 0, k * 1.2 * w], pz = [0, 0, 1, k * 1.2 * w], py = [0, 1, 0, y0 - 0.06 * L], turn = norm([-1 * 0.72, 0, 1]), up = kind.lie ? [0.25, 1, 0] : [0, 1, 0], out = norm(add(eye.map((v, i) => v * 0.72), right.map(v => v * 0.02)))
    // The open quarter (+x, +z) looks at the eye.
    const ax = { y: norm(add([0, 1, 0], eye.map(v => v * 0.2))) }, q = norm(add(eye.map(v => v * cos(0.72)), right.map(v => v * sin(0.72)))); const s = stand(ax.y, add(eye.map(v => v * cos(0.785)), right.map(v => -v * sin(0.785)))), axes = s
    if (style === 'wedge') return [{ pieces: [[px, back(pz)], [ghost(back(px)), ghost(back(pz))], [back(px), ghost(pz)]].map(l => l.map(p => p)), axes, x: -0.42 * w, z: -0.3 * w }, { pieces: [[px, pz]], axes: stand(faceUp(tip(0.5), 0, 0.55), norm(add(tip(0.5).map(v => -v), right.map(v => v * 0.95)))), x: 0.95 * w + gap, z: 0.62 * w + gap * 0.5 }]
    return [{ pieces: [[px, pz, back(py)], [px, back(pz), py], [back(px), pz, py]].map((l, i) => l.map((p, j) => (j === [2, 1, 0][i] ? p : ghost(p)))).concat([[ghost(back(px)), ghost(back(pz)), ghost(py)], [ghost(px), ghost(back(pz)), ghost(back(py))], [ghost(back(px)), ghost(back(py))]]), axes, x: 0, z: 0 }]
  }
  if (style === 'slices' || style === 'levitate') {
    const n = long ? 6 : 5, lo = 0.05, hi = 0.95, cuts = Array.from({ length: n - 1 }, (_, i) => { const y = shape.yLo + L * clamp(mix(lo, hi, (i + 1) / n) + k * 0.4, 0.04, 0.96), p = [0, y, 0]; return planeAt(shape.turn(p, [0, 1, 0]), shape.bow(p)) }), slab = i => [...(i ? [cuts[i - 1]] : []), ...(i < n - 1 ? [back(cuts[i])] : [])]
    if (style === 'slices') return Array.from({ length: n }, (_, i) => { const e = i / (n - 1) * 2 - 1, a = tip(i ? 0.42 : 0.5), up = i === n - 1 ? norm(add(tip(0.3), right.map(v => v * 0.9))) : a, room = (long ? 1.05 : 0.72) * w + gap * 0.6; return { pieces: [slab(n - 1 - i)], axes: stand(up.map(v => v), right), x: e * (n - 1) / 2 * room, z: e * 0.55 * w } }).map((b, i) => ({ ...b, axes: i === 0 ? stand(tip(0.42).map(v => -v), right) : b.axes }))
    const a = norm([eye[0] * 0.62 + right[0] * 0.14, 0.8, eye[2] * 0.62 + right[2] * 0.14]), step = 0.16 * F.U + gap * 1.05
    return Array.from({ length: n }, (_, i) => ({ pieces: [slab(i)], axes: stand(roll(a, 0, a), right), float: (i - (n - 1) / 2) * step, a, i, n }))
  }
  const up = kind.lie ? norm(add(right, [0, 0.12, 0])) : norm([0.05, 1, 0.08]); return [{ pieces: [[]], axes: stand(up, kind.lie ? add(eye, [0, 0.5, 0]) : eye), x: 0, z: 0 }]
}

/** Write one body to the mesh. S: metres per fruit unit. rest: sit it on the ground, or null to leave it where the whole fruit has it. */
function lay(ctx, m, F, body, S, home = null) {
  const { shape, inside, D } = F, outs = F.carve.pieces(body.pieces), { x, y, z } = body.axes, eye = norm([sin(0.5), 0, cos(0.5)]), right = [eye[2], 0, -eye[0]], far = [1e9, 1e9, 1e9], top = [-1e9, -1e9, -1e9]
  const way = p => [0, 1, 2].map(c => x[c] * p[0] + y[c] * p[1] + z[c] * p[2]), soups = outs.flatMap(o => [o.skin, ...o.faces, o.walls, o.lips].filter(Boolean)); for (const s of soups) for (let i = 0; i < s.n; i++) { const a = s.a, j = i * W; for (let c = 0; c < 3; c++) { const v = x[c] * a[j] + y[c] * a[j + 1] + z[c] * a[j + 2]; if (v < far[c]) far[c] = v; if (v > top[c]) top[c] = v } }
  if (!soups.some(s => s.n)) return null
  let o; if (home) o = home; else if (body.float !== undefined) { const c = way(shape.bow([0, F.mid, 0])); o = [0, 1, 2].map(i => (-c[i] + body.a[i] * body.float) * S); o[1] += F.high * S } else { const c = [0, 1, 2].map(i => (far[i] + top[i]) / 2); o = [0, 1, 2].map(i => (right[i] * body.x + eye[i] * body.z - c[i]) * S); o[1] = -far[1] * S - 0.004 * S }
  const fr = { o, x, y, z }, pivot = home ? [0, 0, 0] : body.float !== undefined ? [0, 0, 0] : [o[0] + (far[0] + top[0]) / 2 * S, 0, o[2] + (far[2] + top[2]) / 2 * S], from = m.n, hold = () => { m.anchor(pivot, [0, 1, 0]); m.part = 0 }
  // One body, one pivot on the ground, one piece for the mesh's bookkeeping: its first point is that pivot and one empty triangle ties the last to it.
  m.at().root(pivot, [0, 1, 0], false).ink(F.T.skinB).glow().skin(0.3, 0.3).bind(0, 0.3).flex(0); const first = m.v(...pivot, 0, 1, 0)
  const sway = body.float !== undefined ? [0.012 * F.U * S, (body.i * 0.31) % 1] : null
  const pour = (s, list) => {
    if (!s?.tris.length) return; m.at(fr, S); hold(); m.list = list; const a = s.a, b = m.n
    for (let i = 0; i < s.n; i++) { const j = i * W; m.ink([a[j + 6], a[j + 7], a[j + 8]], a[j + 9]); m.glow([a[j + 10], a[j + 11], a[j + 12]], a[j + 13]); m.skin(a[j + 14], a[j + 15], a[j + 16]); m.flex(0, a[j + 17], 0.3); m.v(a[j], a[j + 1], a[j + 2], a[j + 3], a[j + 4], a[j + 5]) }
    for (const t of s.tris) list.push(b + t); m.list = m.solid
  }
  for (const o of outs) { pour(o.skin, m.solid); for (const f of o.faces) pour(f, m.solid); pour(o.walls, m.solid); pour(o.lips, m.solid) }
  D.m = m
  const put = (p, n, scale, draw) => {
    const w = shape.bow(p), at = toFrame(fr, w, S), dir = norm(way(shape.turn(p, n))), fx = norm(abs(dir[1]) < 0.95 ? cross([0, 1, 0], dir) : cross([0, 0, 1], dir)), f = { o: at, x: fx, y: dir, z: cross(fx, dir) }; m.at(f, S * scale); hold(); m.flex(0, 0.4, 0.3).glow().skin(0.4, 0.5)
    const into = v => { const d = [0, 1, 2].map(c => v[c]); return [dot(m.f.x, d), dot(m.f.y, d), dot(m.f.z, d)] }
    D.local = q => into(sub(toFrame(fr, shape.bow(q), S), at)).map(v => v / S / scale); D.dir = v => into(way(shape.turn(p, v)))
    D.turn = (v, fn) => { const keep = m.f, d = way(shape.turn(p, v)); let X = sub(d, dir.map(c => c * dot(d, dir))); if (hypot(...X) > 1e-3) { X = norm(X); m.f = { o: at, x: X, y: dir, z: cross(X, dir) } } fn(); m.f = keep }
    draw(D)
  }
  // What lives in it: whose centre this piece holds, if the knife or the flood came to it.
  const cut = outs.some(o => o.planes.some(p => !p[4])), room = (w, d) => { let l = 9; for (const o of outs) for (const [a, b, c, e, gh] of o.planes) { if (gh) continue; const v = -(d[0] * a + d[1] * b + d[2] * c); if (v > 0.02) l = min(l, (w[0] * a + w[1] * b + w[2] * c - e) / v) } return max(0, l) + 0.05 * F.U }, many = body.pieces.length > 1
  if (cut) {
    const near = (w, r) => outs.some(o => o.held(w, -1e-6) && o.near(w) < r), open = w => outs[0].open(w), own = w => outs.some(o => o.held(w, 0))
    const list = F.carve.seeds.filter(s => { const w = shape.bow(s.p); return own(w) && (near(w, s.r * 1.02) || open(w)) }); F.busy = clamp(sqrt(260 / max(1, list.length)), 0.55, 1)
    for (const s of list) put(s.p, s.axis ?? [0, 1, 0], s.r, D => DWELLERS[s.kind](D, s))
    F.busy = 1; const grown = (inside.grown ?? []).filter(s => { const w = shape.bow(s.hold ?? s.p); if (!own(w)) return false; if (s.close) return near(w, s.close); const e = shape.bow(add(s.p, s.n.map(v => v * 0.055 * F.U))); return s.hold ? open(w) : open(e) || open(w) }); F.busy = clamp(sqrt(240 / max(1, grown.length)), 0.6, 1)
    for (const s of grown) put(s.p, s.n, 1, D => s.draw(D, s.hold || many ? 9 : room(shape.bow(s.p), shape.turn(s.p, s.n)))); F.busy = 1
  }
  for (const s of F.out) { const w = shape.bow(s.p), o = outs.find(o => o.held(w, 0)); if (!o || (s.skin && (o.near(w) < min(0.03 * F.U + 0.2 * s.small, 0.12 * F.U)))) continue; const at = toFrame(fr, w, S); if (s.skin && !home && at[1] < s.small * S * 1.1 && way(shape.turn(s.p, s.n))[1] < -0.1) continue; put(s.p, s.n, 1, s.draw) }
  for (const o of outs) if (o.gel) pour(o.gel, m.clear)
  dewdrops(ctx, m, F, outs, put)
  if (!home) juice(ctx, m, F, outs, body, fr, S, pivot, hold, far, top, way)
  if (sway) for (let i = first + 1; i < m.n; i++) if (m.bindA[i * 4 + 2] === 0) { m.bindA[i * 4 + 2] = sway[0]; m.skinA[i * 4 + 3] = 1; m.bindA[i * 4 + 3] = sway[1] }
  m.at(); m.glow().flex(0); m.solid.push(first, first, m.n - 1); m.markRole(from, ROLE.TUBER); return outs
}
const toFrame = (f, p, S) => [0, 1, 2].map(c => f.o[c] + (f.x[c] * p[0] + f.y[c] * p[1] + f.z[c] * p[2]) * S)

/** Dew: small clear lenses on the skin, in loose groups. */
function dewdrops(ctx, m, F, outs, put) {
  const { shape, U, T } = F, g = ctx.g.dew, r = ctx.fork('dew').rng, n = round(ctx.count(150) * g); if (g < 0.02) return
  for (let i = 0; i < n; i++) { const u = r.next(), t = r.range(0.1, 0.97), p = shape.at(u, t), w = shape.bow(p), s = U * (r.chance(0.15) ? r.range(0.02, 0.032) : r.range(0.006, 0.016)), o = outs.find(o => o.held(w, 0)), e = 0.006, k = noise(p[0] * 2.4, p[1] * 2.4, p[2] * 2.4 + 5); if (!o || o.near(w) < 0.04 * U || k < -0.1) continue
    const a = shape.at(u + e, t), b = shape.at(u - e, t), c = shape.at(u, min(1, t + e)), d = shape.at(u, t - e); let N = norm(cross(sub(c, d), sub(a, b))); if (dot(N, sub(p, [0, shape.coreAt(t), 0])) < 0) N = N.map(v => -v)
    put(p, N, 1, D => { m.ink(T.white).skin(0.96, 1, 0.1).glow(T.glow, 0.05); ball(m, [0, s * 0.18, 0], s, { nu: D.k(9, 6), nv: D.k(6, 4), tall: 0.62, glass: true }) }) }
}

/** Juice: a lit puddle under what was cut, beads thrown about it, and drips hanging from the lowest edge of the cut. */
function juice(ctx, m, F, outs, body, fr, S, pivot, hold, far, top, way) {
  const g = ctx.g.juice, { T, U, D } = F, r = ctx.fork('juice' + (body.x ?? 0).toFixed(2) + (body.i ?? 0)).rng, lips = outs.map(o => o.lips).filter(Boolean); if (g < 0.02 || !lips.length) return
  const world = (s, i) => toFrame(fr, [s.a[i * W], s.a[i * W + 1], s.a[i * W + 2]], S), c = T.juice, floating = body.float !== undefined
  // Drips.
  let low = 1e9; for (const s of lips) for (let i = 0; i < s.n; i += 5) low = min(low, world(s, i)[1]); const spots = []; for (const s of lips) for (let i = 2; i < s.n; i += 5) { const p = world(s, i); if (p[1] < low + 0.34 * U * S) spots.push(p) }
  m.at(); m.held = true; hold()
  for (let i = 0; i < round(9 * g) && spots.length; i++) { const p = r.pick(spots), l = min(p[1] * 0.9, U * S * r.range(0.04, 0.17) * (floating ? 1.5 : 1)), w = U * S * r.range(0.008, 0.015); if (l < w * 2) continue; m.ink(c).skin(0.8, 1, 0.1); cord(m, [0, 0.3, 0.6, 0.85, 1].map(t => [p[0], p[1] - l * t, p[2]]), t => w * (0.35 + 0.25 * (1 - t) ** 3 + 0.8 * smooth(0.55, 0.95, t)), { sides: D.k(7, 5), paint: t => m.glow(T.glow, (0.15 + 0.5 * t) * D.lit) }) }
  if (floating && body.i) return
  // The puddle: a low lens with a wandering edge.
  const R = (floating ? 0.62 * F.wide : 0.4 * max(top[0] - far[0], top[2] - far[2])) * S * (0.5 + 0.75 * g), n = D.k(84, 20), rows = 7, sd = r.range(0, 50), base = m.n, rim = a => R * (0.86 + 0.36 * noise(cos(a) * 1.4 + sd, sin(a) * 1.4, 2) + 0.12 * noise(cos(a) * 4 + sd, sin(a) * 4, 7)), h = 0.018 * U * S, eye = [sin(0.5), 0, cos(0.5)], cx = pivot[0] + eye[0] * R * (floating ? 0 : 0.2), cz = pivot[2] + eye[2] * R * (floating ? 0 : 0.2)
  for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) { const a = i / n * TAU, k = j / rows, s = sin(k * PI / 2), q = rim(a) * s, y = h * cos(k * PI / 2) ** 0.7 + 0.0006 * S, e = smooth(0.72, 1, k); m.ink(T.blend(c, T.deep, 0.5 * (1 - e)), 1).skin(0.75, 1, 0.12).glow(T.glow, (0.14 + 0.4 * e) * D.lit * (0.5 + 0.5 * g)); const N = norm([cos(a) * e * 1.4, 1, sin(a) * e * 1.4]); m.v(cx + cos(a) * q, y, cz + sin(a) * q, ...N) }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = base + j * n + i, b = base + j * n + (i + 1) % n; if (j) m.tri(a, b, b + n); m.tri(a, b + n, a + n) }
  for (let i = 0; i < round(8 * g); i++) { const a = r.range(0, TAU), d = rim(a) * r.range(1.06, 1.22), s = U * S * r.range(0.012, 0.035); m.ink(c).skin(0.8, 1, 0.1).glow(T.glow, 0.35 * D.lit); ball(m, [cx + cos(a) * d, s * 0.22, cz + sin(a) * d], s, { nu: D.k(10, 6), nv: D.k(6, 4), tall: 0.4 }) }
}

/** Threads of light and floating beads that hold a levitating fruit together. */
function beams(ctx, m, F, bodies, S) {
  const { shape, U, T, D } = F, r = ctx.fork('beams').rng, a = bodies[0].a, side = norm(cross(a, [0.3, 0.2, 1])), up = cross(side, a), from = m.n, half = shape.long / 2 + abs(bodies[0].float); m.at().root([0, 0, 0], [0, 1, 0], false).glow().flex(0).bind(0, 0.3); const first = m.v(0, 0, 0, 0, 1, 0); m.held = true
  const on = (h, x, z) => [0, 1, 2].map(c => (a[c] * h + side[c] * x + up[c] * z) * S + (c === 1 ? F.high * S : 0)), n = bodies.length, step = bodies[1].float - bodies[0].float, th = shape.long * 0.9 / n
  for (let i = 0; i < n - 1; i++) { const h = (bodies[i].float + bodies[i + 1].float) / 2 + (i + 1 - n / 2) * th, g2 = step * 0.62; for (let j = 0; j < 7; j++) { const b = j * GOLDEN, d = F.wide * 0.62 * sqrt((j + 0.4) / 7), x = cos(b) * d, z = sin(b) * d; cord(m, [-1, -0.4, 0.4, 1].map(k => on(h + k * g2, x + 0.012 * U * sin(k * 3 + j), z)), t => U * S * (0.0035 + 0.007 * (2 * t - 1) ** 6), { sides: 4, round: false, paint: t => m.ink(T.white).skin(0.5, 0.5).glow(T.blend(T.glow, T.white, 0.3), D.lit).flex(0, 0.2 + 0.6 * t, j / 7) }) }
    for (let j = 0; j < 9; j++) { const b = r.range(0, TAU), d = F.wide * sqrt(r.range(0.02, 1.25)), s = U * S * r.range(0.008, 0.026); m.ink(T.juice).skin(0.8, 1, 0.2).glow(T.glow, 0.55 * D.lit).flex(0.05 * U * S, 1, r.next()); ball(m, on(h + r.range(-0.3, 0.3) * step, cos(b) * d, sin(b) * d), s, { nu: D.k(9, 5), nv: D.k(6, 4) }) } }
  m.flex(0); m.at(); m.solid.push(first, first, m.n - 1); m.markRole(from, ROLE.TUBER)
}

const unit = (F, H) => H / (2 * F.U)
const FACES = { whole: 1, halves: 2, crosscut: 2, wedge: 2.4, cutaway: 1.5, slices: 5, levitate: 5.5 }
/** A larder family's build(). kind: an entry of KINDS. */
export function buildLarder(ctx, m, kind) {
  const style = CUTS.includes(ctx.genome.form) ? ctx.genome.form : 'halves', F = fruitOf(ctx, kind, FACES[style]), S = unit(F, ctx.height); F.wide = F.shape.rMax * (1 - 0.3 * 0); const bodies = serve(F, style, ctx.g)
  if (style === 'levitate') { const a = bodies[0].a, reach = F.shape.long / 2 * a[1] + abs(bodies[0].float) * a[1] + F.wide * sqrt(1 - a[1] ** 2); F.high = reach + 0.3 * F.U }
  for (const b of bodies) lay(ctx, m, F, b, S); if (style === 'levitate') beams(ctx, m, F, bodies, S)
}
export { fruitOf, lay, stand, tones, unit }
