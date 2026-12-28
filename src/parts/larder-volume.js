// The inside of a larder fruit as a small block of colour, for a page that cannot wait for the knife. A shader that has it as a 3D texture
// can show ANY cut of the fruit in the same frame, chambers and all, until sliceFruit() has made the real piece in a worker.
// Also: the things that live in a fruit, one at a time, so that a game can let them tumble out. No three.js here.
import { cross, dot, norm, sub } from '../core/math.js'
import { Paint, W } from '../core/cut.js'
import { grow } from '../grow.js'
import { resolve } from '../genome.js'
import { fruitOf, LARDER, PIECES } from './larder.js'
import { crystal, DWELLERS, fang } from './larder-things.js'
const { min, max, round, hypot, abs, ceil, floor, sqrt, sin, cos } = Math

/** The fruit's own workings, and where the whole one stands: metres = home + S * (x, y, z axes) * unit point. As serve(F, 'whole') in larder.js has it. */
function whole(genome, detail, then) {
  // Anything sliceFruit() can cut has an inside to show: what other plants bear, their seeds, a drop of sap.
  const own = PIECES.get(genome.kind)?.(genome), g = own?.genome ?? resolve({ ...genome, form: 'whole' }), kind = own?.kind ?? LARDER.get(g.family); if (!kind) throw new Error(`"${g.family}" is not a larder fruit`)
  return grow(g, { detail, build(ctx, mesh) {
    if (kind.dials) ctx = { ...ctx, g: { ...ctx.g, ...kind.dials } }
    const F = fruitOf(ctx, kind, 2.4), eye = norm([sin(0.5), 0, cos(0.5)]), right = [eye[2], 0, -eye[0]], up = kind.lie ? norm([right[0], right[1] + 0.12, right[2]]) : norm([0.05, 1, 0.08]), face = kind.lie ? [eye[0], 0.5, eye[2]] : eye, y = up, z = norm(sub(face, y.map(v => v * dot(face, y)))), x = cross(y, z), S = kind.S ?? g.height / (2 * F.U)
    const s = F.carve.skin, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], P = new Float32Array(s.n * 3); for (let i = 0; i < s.n; i++) for (let c = 0; c < 3; c++) { const v = x[c] * s.a[i * W] + y[c] * s.a[i * W + 1] + z[c] * s.a[i * W + 2]; P[i * 3 + c] = v; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v }
    const home = [-(lo[0] + hi[0]) / 2, -lo[1] - 0.004, -(lo[2] + hi[2]) / 2].map(v => v * S); then({ F, ctx, mesh, S, home, x, y, z, lo, hi, to: p => [0, 1, 2].map(c => home[c] + (x[c] * p[0] + y[c] * p[1] + z[c] * p[2]) * S) })
  } })
}

/**
 * volumeOf(genome, { size: 44 }) -> { data, dims: [w, h, d], lo, step, centre, radius, up, balls, seeds, tones }, all lengths in metres in sliceFruit()'s frame.
 * data: RGBA bytes, x fastest. rgb: the flesh, or the wall in a hollow, as the square root of linear light, its own glow added in. a: distance to
 * the nearest hollow, 128 at its wall, below that inside it, 16 to a cell, never over 208; 255 outside the fruit's skin.
 * lo: the middle of the first cell. balls: [{ p, r }] along the fruit, for hits. seeds: [{ p, r, kind }] what lives in it. up: where its crown points.
 */
export function volumeOf(genome, { size = 44 } = {}) {
  let out; whole(genome, 0.05, ({ F, S, home, x, y, z, lo, hi, to }) => {
    const { inside, shape, T } = F, step = max(...[0, 1, 2].map(c => hi[c] - lo[c])) / (size - 3), dims = [0, 1, 2].map(c => ceil((hi[c] - lo[c]) / step) + 3), at = [0, 1, 2].map(c => (lo[c] + hi[c]) / 2 - (dims[c] - 1) / 2 * step), data = new Uint8Array(dims[0] * dims[1] * dims[2] * 4), q = {}, o = new Paint(), n = [0, 0, 0], e = step * 0.6
    const back = v => [0, 1, 2].map(i => [x, y, z][i][0] * v[0] + [x, y, z][i][1] * v[1] + [x, y, z][i][2] * v[2]), seeds = F.carve.seeds.map(s => ({ s, w: shape.bow(s.p) })), sinks = seeds.filter(({ s }) => s.r > step * 0.8 && s.kind !== 'embryo') // a curled creature is no ball: its hollow is shown empty
    for (let k = 0, i = 0; k < dims[2]; k++) for (let j = 0; j < dims[1]; j++) for (let l = 0; l < dims[0]; l++, i += 4) {
      const p = back([at[0] + l * step, at[1] + j * step, at[2] + k * step]); const c = F.carve.empty(p); Object.assign(q, F.carve.q); const outside = q.s > 1; if (outside) { // just outside: the skin's own colour, so the edge of a cut does not fade to black
        data[i + 3] = 255; if (q.e < -4 * step) continue; q.s = 0.999; q.e = 0.002; o.set(T.under, 0.5, 0.5) } else if (c >= -step * 0.25) { q.p = p; q.c = max(0, c); o.set([1, 1, 1]); inside.flesh(q, o) } else if (c > -step * 3) {
        for (let a = 0; a < 3; a++) { const r = [...p]; r[a] += e; n[a] = c - F.carve.empty(r) } const m = hypot(...n) || 1; q.n = n.map(v => v / m); q.deep = 0.22 * F.U; q.p = p; o.set([1, 1, 1]); (inside.wall ?? inside.flesh)(q, o); o.light(o.ao) } else { o.set(T.night, 0.5, 0.5); if (inside.wall) o.set(T.deep).light(0.4) }
      const g = o.ga * 0.8; data[i] = min(255, sqrt(max(0, o.r + o.gr * g)) * 255); data[i + 1] = min(255, sqrt(max(0, o.g + o.gg * g)) * 255); data[i + 2] = min(255, sqrt(max(0, o.b + o.gb * g)) * 255); data[i + 3] = outside ? 255 : max(1, min(208, round(128 + c / step * 16)))
    }
    // What lives there is solid too, in its own colour.
    for (const { s, w } of sinks) {
      const m = [x, y, z].map((_, c) => (x[c] * w[0] + y[c] * w[1] + z[c] * w[2] - at[c]) / step), r = s.r * 0.92 / step, lit = s.kind === 'sun' ? 1 : s.kind === 'egg' ? 0.45 : 0.18, col = s.color ?? (s.kind === 'sun' ? T.glow2 : s.kind === 'egg' ? T.glow : s.kind === 'planet' ? [T.glow, T.disc, T.pale, T.glow2, T.vein][s.i % 5] : s.kind === 'embryo' || s.kind === 'larva' ? T.body : s.kind === 'star' ? T.pale : s.kind === 'stone' ? T.seed : T.tip)
      const lo = m.map(v => max(0, floor(v - r - 1))), hi = m.map((v, c) => min(dims[c] - 1, ceil(v + r + 1)))
      for (let k = lo[2]; k <= hi[2]; k++) for (let j = lo[1]; j <= hi[1]; j++) for (let l = lo[0]; l <= hi[0]; l++) { const d = hypot(l - m[0], j - m[1], k - m[2]) - r, i = ((k * dims[1] + j) * dims[0] + l) * 4; if (d > 1 || data[i + 3] === 255) continue; for (let c = 0; c < 3; c++) data[i + c] = min(255, sqrt(col[c] * (0.85 + 0.6 * lit)) * 255); data[i + 3] = max(data[i + 3], min(208, round(128 - d * 16))) }
    }
    const balls = Array.from({ length: 5 }, (_, i) => { const t = 0.14 + 0.18 * i, r = shape.radius(t), yy = shape.height(t); return { p: to(shape.bow([0, yy, 0])), r: r * S } }), mid = to(back([0, 1, 2].map(c => (lo[c] + hi[c]) / 2)))
    out = { data, dims, lo: at.map((v, c) => v * S + home[c]), step: step * S, centre: mid, radius: F.U * S, up: y, balls, slim: shape.rMax / F.U, seeds: seeds.map(({ s, w }) => ({ p: to(w), r: s.r * S, kind: s.kind })), tones: Object.fromEntries(['skinA', 'skinB', 'skinC', 'flesh', 'deep', 'glow', 'glow2', 'juice', 'pale', 'body', 'vein'].map(k => [k, T[k]])) }
  }); return out
}

/** One thing out of a fruit, on its own, about 1 in radius round the origin: any DWELLER ('planet', 'embryo', 'egg', 'larva', 'sun', 'pearl' ...), or a 'fang' or
 *  a 'crystal'. n: which one. Mesh data like grow()'s. */
export function dwellerOf(genome, kind, { n = 0, detail = 0.3 } = {}) {
  return whole(genome, detail, ({ F, mesh: m }) => {
    const D = F.D, { T } = D, f = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }; D.m = m; m.at().root([0, 0, 0], [0, 1, 0], false).glow().flex(0).bind(0, 0); m.v(0, 0, 0, 0, 1, 0); m.at(f, 1).skin(0.4, 0.5); m.anchor?.([0, 0, 0], [0, 1, 0])
    if (kind === 'fang') { m.skin(0.4, 1).glow(T.glow, 0.1); fang(m, 0.36, 1.7, { sides: 8, rows: 7, curl: 0.5, paint: t => m.ink(T.blend(T.pale, T.white, t), 0.6 + 0.4 * t) }) }
    else if (kind === 'crystal') crystal(m, 0.42, 1.8, { spinBy: n * 1.3, paint: (v, k) => m.ink(T.blend(T.glow, T.pale, 0.2 + 0.5 * v), 0.7 + 0.3 * sin(k * 2.4)).skin(0.5, 1, 0.3).glow(T.glow, 0.5 * (1 - v)) })
    else { const s = (F.inside.seeds ?? []).filter(s => s.kind === kind)[n] ?? { p: [0, 0, 0], r: 1, i: n, hue: n * 40, color: T.glow }; DWELLERS[kind](D, { ...s, i: s.i ?? n }) }
    m.at()
  })
}
