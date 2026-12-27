// How a shell gets its pattern. The animal lays colour only along the lip, one line at a time, so a pattern is a history: columns are
// places along the lip, rows are moments. Colour is switched on by a cell and passed to its neighbours, which makes fronts that run along
// the lip at a steady speed, start by chance where it has been quiet, and die where two of them meet (after Meinhardt, The Algorithmic
// Beauty of Sea Shells). Drawn against time that gives tents, chevrons, zigzags and nets, never twice the same.
//
// Every pattern is a signed distance: above 0 pigment, below 0 ground, in shares of the lip. Shell.write() cuts the mesh along 0.
import { clamp, mix, smooth } from '../core/math.js'
import { cells, fbm, noise } from '../core/noise.js'

/** A field of nt moments by nv places, read smoothly: field(t, v), t and v 0..1. Softened by a cell first, so an edge runs smoothly between cells. */
function field(nt, nv, F) {
  for (const [step, n, gap, m] of [[1, nv, nv, nt], [nv, nt, 1, nv]]) for (let j = 0; j < m; j++) { let a = F[j * gap], b = a; for (let i = 0; i < n; i++) { const k = j * gap + i * step, c = i + 1 < n ? F[k + step] : b; const o = a * 0.25 + b * 0.5 + c * 0.25; a = b; b = c; F[k] = o } }
  return (t, v) => {
    const x = clamp(t) * (nt - 1), y = clamp(v) * (nv - 1), i = Math.min(nt - 2, Math.floor(x)), j = Math.min(nv - 2, Math.floor(y)), f = x - i, g = y - j, a = i * nv + j
    return (F[a] * (1 - f) + F[a + nv] * f) * (1 - g) + (F[a + 1] * (1 - f) + F[a + nv + 1] * f) * g
  }
}
const NV = 180

/**
 * Fronts running along the lip. long: how many lip-lengths of growth the shell is. speed: lip-lengths of travel per lip-length of growth.
 * calm: how long a quiet stretch waits before it fires. line: width of a front. turnBack: chance a front turns round where it would have died (zigzags).
 * cross: fronts pass through each other (nets) instead of dying.
 */
export function fronts(rng, { long = 8, speed = 0.8, calm = 0.12, line = 0.02, turnBack = 0, cross = 0, waver = 0.35, thick = 0.5 } = {}) {
  const nt = Math.min(1600, Math.round(long * NV)), F = new Float32Array(nt * NV).fill(-0.2), dt = long / nt, z = rng.range(0, 99); let run = [], id = 0
  for (let k = 0; k < 5; k++) run.push({ x: rng.next(), d: rng.sign(), id: id++, w: rng.range(0.7, 1.3) })
  for (let i = 0; i < nt; i++) {
    const T = i * dt, gust = 1 + 0.5 * noise(T * 1.7 + z, 1.3, 7)
    for (const r of run) { r.p = r.x; r.x += r.d * speed * dt * gust * (1 + waver * noise(r.x * 9 + z, T * 3, r.id * 3.7)) }
    run.sort((a, b) => a.x - b.x)
    for (let k = 0; k + 1 < run.length; k++) { const a = run[k], b = run[k + 1]; if (a.d > 0 && b.d < 0 && b.x - a.x < 0.012 && !a.met && !b.met) { if (rng.chance(cross)) { a.met = b.met = 3; const s = a.x; a.x = b.x + 0.004; b.x = s - 0.004 } else if (rng.chance(turnBack)) { a.d = -1; b.d = 1; a.met = b.met = 3 } else a.dead = b.dead = true } }
    run = run.filter(r => { if (r.met) r.met--; if (r.x < -0.02 || r.x > 1.02) { if (rng.chance(turnBack)) { r.d *= -1; r.x = clamp(r.x, 0.001, 0.999); return !r.dead } return false } return !r.dead })
    // A quiet stretch fires in its middle, and two fronts leave it.
    run.sort((a, b) => a.x - b.x); const ends = [-0.05, ...run.map(r => r.x), 1.05]
    for (let k = 0; k + 1 < ends.length; k++) { const gap = ends[k + 1] - ends[k]; if (gap > calm && rng.chance((gap - calm) * dt * 26)) { const x = mix(ends[k], ends[k + 1], rng.range(0.25, 0.75)), w = rng.range(0.7, 1.35); run.push({ x, d: -1, id: id++, w }, { x: x + 0.004, d: 1, id: id++, w }) } }
    for (const r of run) { const W = line * r.w * (1 + thick * noise(T * 5 + r.id * 9, r.x * 6, z)), lo = Math.max(0, Math.floor((r.x - W * 3) * NV)), hi = Math.min(NV - 1, Math.ceil((r.x + W * 3) * NV)); for (let j = lo; j <= hi; j++) { const v = W - Math.abs(j / (NV - 1) - r.x), a = i * NV + j; if (v > F[a]) F[a] = v } }
  }
  return field(nt, NV, F)
}

/**
 * Tents: a place goes quiet, the quiet spreads both ways, then all of it is switched on again at once. One signed field, above 0 inside a
 * tent; its dark outline is where the field lies between -edge and 0. Later tents cover earlier ones, as scales do. size: lip shares,
 * smallest and largest. bands(v): where along the lip they start, 0..1.
 */
export function tents(rng, { long = 3, speed = 0.62, size = [0.03, 0.2], fill = 1, edge = 0.012, skew = 0.3, bands = null } = {}) {
  const M = 260, nt = Math.min(1700, Math.round(long * M)), W = new Float32Array(nt * M).fill(-0.05), n = Math.round(fill * long / (size[0] * size[0] + size[1] * size[1])), list = [], z = rng.range(0, 99)
  for (let k = 0; k < n; k++) { const v = rng.next(); if (bands && !rng.chance(clamp(bands(v)))) continue; list.push({ t: rng.range(-0.1, long), v, r: mix(size[0], size[1], rng.next() ** 2), a: 1 + rng.range(-skew, skew), b: 1 + rng.range(-skew, skew), z: rng.range(0, 99) }) }
  list.sort((a, b) => a.t - b.t)
  for (const q of list) {
    const tall = q.r / speed, i0 = Math.max(0, Math.floor((q.t - 0.04) / long * nt)), i1 = Math.min(nt - 1, Math.ceil((q.t + tall * 1.2 + 0.05) / long * nt))
    for (let i = i0; i <= i1; i++) {
      const T = i / nt * long - q.t, open = T * speed * (1 + 0.22 * noise(T * 9, q.z, z)), j0 = Math.max(0, Math.floor((q.v - Math.abs(open) * 1.4 - 0.05) * M)), j1 = Math.min(M - 1, Math.ceil((q.v + Math.abs(open) * 1.4 + 0.05) * M))
      for (let j = j0; j <= j1; j++) { const x = j / (M - 1) - q.v, side = open * (x < 0 ? q.a : q.b) - Math.abs(x), end = (tall * (1 + 0.16 * noise(x * 24, q.z, 3)) - T) * 0.9, s = Math.min(side * 0.8, end), a = i * M + j; if (s > -edge * 1.2 || s > W[a]) W[a] = s }
    }
  }
  return field(nt, M, W)
}

/** Lines that all turn together: zigzags with uneven teeth. n lines across the lip, teeth along it, sharp 0 waves .. 1 zigzags. */
export function zigzag(rng, { long = 8, n = 9, teeth = 1.1, deep = 0.1, line = 0.018, sharp = 0.9 } = {}) {
  const z = rng.range(0, 99), saw = x => { const f = x - Math.floor(x), a = 0.36 + 0.28 * noise(Math.floor(x) * 3.3, z, 1), k = f < a ? f / a : (1 - f) / (1 - a); return mix(0.5 - 0.5 * Math.cos(k * Math.PI), k, sharp) }
  const at = (T, v) => { const y = v + (saw(T * teeth + 1.1 * fbm(T * 0.7, v * 1.6 + z, 2, 2)) - 0.5) * deep * (1 + 0.8 * noise(T * 0.8, v * 3, z)); return y * n + 0.5 * noise(T * 0.45, y * 2.4 + z, 5) }
  // A line that runs steeply is measured across itself, so it stays as wide as the rest.
  return (t, v) => { const T = t * long, k = at(T, v), i = Math.round(k), w = line * (0.75 + 0.7 * noise(T * 2.2, i * 7.7, z)); return w - Math.abs(k - i) / Math.max(n, Math.min(n * 6, Math.hypot(n, (at(T + 0.004, v) - at(T - 0.004, v)) / 0.008))) }
}

/** Flames: broad at the shoulder, running down to a tail. n for each lip-length of growth. */
export function flames(rng, { long = 8, n = 2.2, width = 0.4, wave = 0.3, tail = 0.8, split = 0 } = {}) {
  const z = rng.range(0, 99)
  return (t, v) => { const T = t * long, x = T * n + wave * Math.sin(v * 9 + 2.4 * noise(T * 0.6, z, 1)) + 0.8 * noise(T * 0.8, v * 2.2, z) + 0.16 * noise(T * 4, v * 15, z), i = Math.round(x), len = tail * (0.75 + 0.5 * noise(i * 5.3, z, 2)), w = width * (0.75 + 0.5 * noise(i * 3.1, z, 8)) * smooth(-0.1, len, (v > 0.5 ? 1.35 : 1) * (0.35 + v * 0.9)) , s = split ? split * smooth(0.6, 0.2, v) * 0.5 * (0.5 + 0.5 * noise(i * 9, v * 12, z)) : 0; return (w * 0.5 - s - Math.abs(x - i)) / n * 0.6 }
}

/** Cords of colour along the spiral, each breaking into dashes when it likes. n cords; dash 0 unbroken .. 1 dots. */
export function cords(rng, { long = 8, n = 9, width = 0.4, dash = 0.5, beat = 3 } = {}) {
  const z = rng.range(0, 99), w0 = Array.from({ length: n + 2 }, () => rng.range(0.6, 1.4)), ph = w0.map(() => rng.range(0, 9))
  return (t, v) => { const T = t * long, y = v * n + 0.35 * noise(T * 0.9, v * 3, z), i = Math.floor(y), f = Math.abs(y - i - 0.5), w = width * w0[i + 1 < 0 ? 0 : (i + 1) % w0.length] * 0.5, on = dash ? noise(T * beat + ph[Math.max(0, i + 1) % ph.length], i * 5.1, z) * 0.5 + 0.55 - dash * 0.62 : 1; return Math.min(w - f, on * 0.7) / n }
}

/** Lace: pale round pools of every size, crowding but never quite touching, as a cowrie's coats leave them. Above 0 is the net between them; field(x, y) in any units, scale: pools a unit. */
export function lace(rng, { scale = 9, net = 0.12, uneven = 0.5 } = {}) {
  const z = rng.range(0, 99)
  const pools = (x, y, k, s) => { x = x * k + 0.3 * noise(x * k * 0.7, y * k * 0.7, s); y = y * k + 0.3 * noise(x * k * 0.7 + 31, y * k * 0.7, s); const i = Math.floor(x), j = Math.floor(y); let d = 9; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const h = q => noise((i + a) * 7.31 + q, (j + b) * 5.17 + 0.5, s) * 0.5 + 0.5, r = 0.14 + 0.36 * h(3.3) ** (1 + uneven), px = i + a + 0.5 + (h(0.4) - 0.5) * 0.9, py = j + b + 0.5 + (h(9.1) - 0.5) * 0.9; d = Math.min(d, (Math.hypot(x - px, y - py) - r) / k) } return d }
  return (x, y) => { const a = pools(x, y, scale, z), b = pools(x, y, scale * 2.3, z + 20), c = Math.min(a, Math.max(b, net / scale - a)); return c }
}
/** Drops: round spots of mixed size, none on a line. */
export function drops(rng, { scale = 10, size = 0.3, uneven = 0.6 } = {}) {
  const z = rng.range(0, 99); return (x, y) => { const [a, , id] = cells(x * scale, y * scale, z + 0.5); return (size * (1 - uneven * id) - a - (id > 0.78 ? 1 : 0) + 0.07 * noise(x * scale * 2.4, y * scale * 2.4, z)) / scale }
}
/** Many thin lines that part and join, from a wandering height: the script on a tun or a bubble shell. */
export function script(rng, { long = 8, n = 12, line = 0.3, wander = 1 } = {}) {
  const z = rng.range(0, 99); return (t, v) => { const T = t * long, h = T * n * 0.35 + wander * 2.4 * fbm(T * 1.4 + z, v * 3.2, 4, 3) + wander * 0.7 * noise(T * 4, v * 9, z), f = Math.abs(h - Math.round(h)); return (line * (0.5 + 0.35 * noise(T * 2, v * 5, z)) - f) / n }
}

/** Patterns any shell may wear instead of its own, each a field over (t, v), long lip-lengths of growth. dyeOf() gives the one its habit asks for, or null. */
export const DYES = {
  bare: () => () => -1,
  net: (r, long) => fronts(r, { long, calm: 0.22, line: 0.016, cross: 1, speed: 0.9 }),
  chevrons: (r, long) => zigzag(r, { long, n: r.int(5, 14), teeth: r.range(1.2, 3), deep: r.range(0.08, 0.2), line: 0.017 }),
  waves: (r, long) => zigzag(r, { long, n: r.int(6, 12), teeth: r.range(0.8, 1.8), deep: r.range(0.1, 0.24), line: 0.02, sharp: 0 }),
  tents: (r, long) => { const f = tents(r, { long: 3, size: [0.04, 0.17], fill: 1.1 }), k = Math.max(1, long / 3); return (t, v) => { const x = t * k; return 0.013 - Math.abs(f(x - Math.floor(x - 1e-6), v)) } },
  flames: (r, long) => flames(r, { long, n: r.range(2.2, 5), width: r.range(0.32, 0.55), wave: r.range(0.1, 0.9), tail: r.range(0.7, 1.5) }),
  cords: (r, long) => cords(r, { long, n: r.int(5, 16), width: r.range(0.25, 0.6), dash: 0 }),
  dashes: (r, long) => cords(r, { long, n: r.int(8, 14), width: 0.5, dash: r.range(0.5, 0.85), beat: 4 }),
  drops: (r, long) => { const f = drops(r, { scale: r.range(5, 11), size: r.range(0.34, 0.46) }); return (t, v) => f(t * long, v) },
  lace: (r, long) => { const f = lace(r, { scale: r.range(4, 7), net: 0.12, uneven: 0.7 }); return (t, v) => f(t * long, v) },
  bands: (r, long) => { const z = r.range(0, 99), n = r.range(1.4, 3.6), w = r.range(0.25, 0.6); return (t, v) => { const x = t * long * n * 0.5 + 0.4 * noise(t * long, v * 3, z), i = Math.floor(x); return (w * (0.6 + 0.6 * noise(i * 3.7, z, 1)) * 0.5 - Math.abs(x - i - 0.5)) / n } },
  script: (r, long) => script(r, { long, n: r.int(9, 18), line: 0.28 }),
}
export const dyeOf = (ctx, long) => { const k = ctx.by?.dye; return k && k !== 'own' ? DYES[k](ctx.fork('other dye').rng, long) : null }
