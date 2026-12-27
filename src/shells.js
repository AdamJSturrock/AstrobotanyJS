// Shells for a beach: light ones to scatter by the thousand, and the line the tide leaves them on. No three.js here.
import { FAMILIES } from './families/registry.js'
import { grow } from './grow.js'
import { resolve } from './genome.js'
import { Rng } from './core/rng.js'
import { noise } from './core/noise.js'
import { clamp, grid, mad, merge, mix, MOUTHS, pearl, Shell, smooth, spine, TAU, whorls, blend, tune } from './parts/shell-core.js'
import { dyes } from './parts/shell-coat.js'

/** What each kind looks like from standing height: a form, and its numbers. */
const FORMS = {
  shsteeple: ['spiral', { turns: 5, grow: 1.36, drop: 4.6, off: 0.84, nt: 22, nv: 7, roll: 1.45 }], shpagoda: ['spiral', { turns: 4, grow: 1.5, drop: 3.4, off: 0.9, nt: 20, nv: 8, keel: 0.7, roll: 1.2 }], shstair: ['spiral', { turns: 4, grow: 1.45, drop: 4.8, off: 1.2, nt: 24, nv: 6, roll: 1.4, ribs: 6 }],
  shtentcone: ['cone', {}], shconch: ['spiral', { turns: 2.6, grow: 2, drop: 1.5, off: 0.62, tall: 1.7, flare: 0.9, nt: 20, nv: 9, roll: 0.9 }], shharp: ['spiral', { turns: 2.4, grow: 2.2, drop: 1.1, off: 0.62, tall: 1.6, nt: 22, nv: 8, ribs: 10, roll: 0.9 }],
  shcomb: ['spiral', { turns: 2.5, grow: 1.8, drop: 1.5, off: 0.75, canal: 3, nt: 15, nv: 9, spikes: 7, roll: 1.2 }], shfrond: ['spiral', { turns: 2.5, grow: 1.85, drop: 1.45, off: 0.7, canal: 1, nt: 15, nv: 9, spikes: 7, fat: 2, roll: 0.9 }],
  shsun: ['spiral', { turns: 3, grow: 1.6, drop: 1, off: 0.98, flat: 0.5, nt: 16, nv: 7, rays: 9, roll: 0 }], shear: ['ear', {}], shnest: ['spiral', { turns: 2.6, grow: 1.9, drop: 1.6, off: 0.78, flare: 0.3, nt: 22, nv: 8, roll: 0.8 }],
  shfan: ['valve', { ribs: 7, half: 1.02 }], shtidebowl: ['valve', { ribs: 4, half: 1.1, deep: 0.5, fold: 0.13 }], shwing: ['valve', { ribs: 8, half: 0.6, deep: 0.3 }], shthorn: ['valve', { ribs: 6, half: 1.25, deep: 0.45, spikes: 6 }],
  shnautilus: ['spiral', { turns: 1.7, grow: 3, drop: 0, off: 0.98, nt: 20, nv: 8, flatwise: 1 }], shfernseam: ['spiral', { turns: 2.4, grow: 2.05, drop: 0, off: 0.98, nt: 24, nv: 7, ribs: 11, flatwise: 1 }], shglass: ['spiral', { turns: 1.7, grow: 3.2, drop: 0, off: 0.98, flat: 0.5, nt: 20, nv: 8, ribs: 9, flatwise: 1 }],
  shcowrie: ['egg', {}], shtusk: ['tusk', {}], shbraid: ['tusk', { curl: 1.6 }], shknot: ['tusk', { curl: 4.4 }], shpenny: ['disc', {}], shurchin: ['urchin', {}], shstack: ['cap', {}],
}

function light(kind, o) {
  return (ctx, m) => {
    const { rng, pal } = ctx, S = new Shell(ctx, m), D = dyes(ctx), n = rng.int(3, 5), z = rng.range(0, 99), lit = ctx.lit * (ctx.g.glow ?? 0.6)
    // One colour a ring or a ray, from the shell's own dyes: at this size a clean band reads as pattern, and a picture of one would shimmer.
    const paint = (at, lip = () => 0) => q => { const k = at(q), i = Math.floor(k), on = (i % 2 + 2) % 2, c = on ? blend(D.dye, D.warm, 0.5) : blend(D.skin, D.bone, 0.35 + 0.3 * noise(i * 3.1, z, 1)), e = lip(q); m.flex(0, q.u, 0).ink(blend(c, D.bone, e * 0.8), q.ao).skin(0.2, 0.75, 0.1).glow(pal.glow, 0.5 * e * lit) }
    const inner = q => { m.flex(0, 1, 0).ink(blend(D.bone, D.flesh, 0.55), q.ao).skin(0.35, 0.9, 0.4).glow(pal.glow, 0.18 * lit) }, extra = [], P = (s, look, x) => S.add(s, look, x)
    let stand = { yaw: rng.range(0, TAU) }
    if (kind === 'spiral') {
      const tall = o.tall ?? 1.1, egg = o.flat ? v => { const a = TAU * v + Math.PI; return [Math.cos(a), Math.sin(a) * o.flat] } : MOUTHS.egg({ tall, tip: o.canal ? 0.3 : 0.15 }), sh = whorls({ turns: o.turns, grow: o.grow, drop: o.drop, off: o.off, single: true, even: 0.5, wall: 0.05, nt: o.nt, nv: o.nv, slide: o.drop ? null : () => 0,
        mouth: v => { const [a, b] = egg(v); return [a, b - (o.canal && Math.abs(v - 0.25) < 0.08 ? o.canal : 0)] }, swell: (t, v, th) => (o.ribs ? 0.13 * Math.cos(th * o.ribs) : 0) + (o.keel && Math.abs(v - 0.62) < 0.07 ? o.keel : 0), flare: o.flare ? (t, v) => [smooth(0.86, 1, t) ** 2 * o.flare * Math.sin(clamp((v - 0.2) / 0.65) * Math.PI), 0, 0] : null })
      P(sh, paint(q => (o.ribs ? q.v * 5 : q.u * o.turns * n), q => q.u > 0.999 ? 1 : 0), { thin: true })
      if (o.spikes) for (let i = 0; i < o.spikes; i++) { const e = sh.at(0.995, mix(0.72, 0.3, i / (o.spikes - 1))), d = [e.x[0] + e.z[0] * 0.3, 0.5 - i / o.spikes * 0.7, e.x[2] + e.z[2] * 0.3]; extra.push(spine(e.p, d, e.s * (o.fat ? 0.8 : 1.6), e.s * 0.07 * (o.fat ?? 1), { sides: 3, rows: 2, foot: 0.6 })) }
      if (o.rays) for (let i = 0; i < o.rays; i++) { const e = sh.at(1 - i / o.rays / o.turns, 0.5); extra.push(spine(e.p, [e.x[0], 0, e.x[2]], e.s * 1.3, e.s * 0.15, { sides: 3, rows: 2, foot: 0.6 })) }
      stand = { yaw: stand.yaw, tilt: o.flatwise ? rng.range(-0.1, 0.1) : -0.2, roll: o.roll ?? 0, sunk: 0.08 }
    } else if (kind === 'cone') { P(grid([0, 0.03, 0.12, 0.3, 0.5, 0.7, 0.88, 1], 15, (u, v) => { const a = v * TAU, r = u < 0.12 ? u * 5 : 0.62 * (1 - (u - 0.12) / 0.9) ** 0.85, w = 1 + 0.1 * v; return [Math.cos(a) * r * w, -u * 2.1, Math.sin(a) * r * w] }, { loop: false }), paint(q => q.u * 9 + 0.9 * noise(q.v * 6, z, 1)), { thin: true }); stand = { yaw: stand.yaw, roll: 1.3, sunk: 0.05 }
    } else if (kind === 'valve') {
      const N = o.ribs, deep = o.deep ?? 0.32, f = o.fold ?? 0.045, back = grid(5, N * 4, (u, v) => { const a = v * 2 - 1, c = Math.cos(a * N * Math.PI), th = a * o.half, R = u * (1.02 - 0.12 * a * a) * (1 + 0.03 * c); return [Math.sin(th) * R, deep * Math.sin(u * 1.9) * (1 - 0.55 * a * a) * 1 + f * c * u, Math.cos(th) * R] }), under = rng.chance(0.4)
      P(back, paint(q => q.u * 5.2 + z), { thin: true }); if (o.spikes) for (let i = 0; i < o.spikes; i++) { const v = (i + 0.5) / o.spikes, th = (v * 2 - 1) * o.half; extra.push(spine([Math.sin(th) * 0.7, deep * 0.8, Math.cos(th) * 0.7], [Math.sin(th), 0.8, Math.cos(th)], 0.4, 0.04, { sides: 3, rows: 2, foot: 0.6 })) }
      stand = { yaw: stand.yaw, tilt: rng.range(-0.1, 0.1), roll: under ? Math.PI : 0, sunk: 0.08 }
    } else if (kind === 'ear') { P(grid(12, 7, (u, v) => { const a = u * 5.2, r = 0.12 * Math.exp(a * 0.42) * v; return [Math.cos(a) * r, 0.28 * Math.sin(v * Math.PI * 0.5) * r * -1.2, Math.sin(a) * r] }), q => inner(q), { thin: true }); stand = { yaw: stand.yaw, sunk: 0.06 }
    } else if (kind === 'egg') { P(grid(9, 14, (u, v) => { const e = u * 2 - 1, w = Math.sqrt(Math.max(0, 1 - Math.abs(e) ** 2.4)), a = v * TAU, y = Math.cos(a) * 0.6 * w; return [e, Math.max(y, -0.18 * w), Math.sin(a) * 0.64 * w] }, { loop: true, flip: true, closeStart: true, closeEnd: true }), q => { const up = q.n[1] > 0.1; paint(k => up ? k.u * 8 + Math.floor(k.v * 7) : 0)(q) }); stand = { yaw: stand.yaw, sunk: 0.04 }
    } else if (kind === 'tusk') { const c = o.curl ?? 0.7, N = c > 2 ? 26 : 16; P(grid(N, 6, (u, v) => { const a = u * c, R = 1.6 / Math.max(0.7, c) * (1 + 0.15 * u), r = mix(0.025, 0.17, u) * (1 + (u > 0.97 ? 0.25 : 0) + 0.06 * Math.cos(u * N * Math.PI)), b = v * TAU, o0 = [Math.cos(a) * R, 0.17 + (c > 2 ? 0.2 * Math.sin(a * 1.5) + 0.15 * u : 0), Math.sin(a) * R]; return mad(mad(o0, [Math.cos(a), 0, Math.sin(a)], Math.cos(b) * r), [0, 1, 0], Math.sin(b) * r) }, { loop: true, flip: false }), paint(q => q.u * 9, q => q.u > 0.99 ? 1 : 0), { thin: true }); stand = { yaw: stand.yaw, sunk: 0.05 }
    } else if (kind === 'disc') { P(grid([0, 0.2, 0.55, 0.62, 0.93, 1], 25, (u, v) => { const a = v * TAU, p = 0.5 + 0.5 * Math.cos(a * 5), r = u === 0.55 ? 0.24 + 0.34 * p : u; return [Math.cos(a) * r, 0.11 * (1 - u * u) + (u === 0.55 ? 0.02 : 0), Math.sin(a) * r] }, { loop: true, flip: true, closeStart: true }), q => paint(k => k.u < 0.6 && k.u > 0.1 ? 0 : k.u > 0.9 ? 1 : 2, k => k.u > 0.5 && k.u < 0.6 ? 1 : 0)(q), { thin: true }); stand = { yaw: stand.yaw, tilt: rng.range(-0.25, 0.25), sunk: 0.1 }
    } else if (kind === 'urchin') { P(grid(8, 20, (u, v) => { const b = 0.14 + u * 2.6, a = v * TAU, s = Math.sin(b) * (1 + 0.05 * Math.cos(a * 5)); return [Math.cos(a) * s, Math.cos(b) * 0.72, Math.sin(a) * s] }, { loop: true, flip: true }), paint(q => Math.round(q.v * 20) / 2, q => Math.round(q.u * 8) % 2 && Math.round(q.v * 20) % 4 === 0 ? 0.8 : 0)); stand = { yaw: stand.yaw, tilt: rng.range(-0.3, 0.3), sunk: 0.06 }
    } else { P(grid([0, 0.12, 0.45, 0.75, 1], 28, (u, v) => { const a = v * TAU, r = u * (1 + 0.08 * u * Math.cos(a * 7)); return [Math.cos(a) * r + 0.12 * (1 - u), 0.72 * (1 - u ** 1.5), Math.sin(a) * r * 0.9] }, { loop: true, flip: true, closeStart: true }), paint(q => Math.round(q.v * 28) / 2 + (q.u > 0.6 ? 1 : 0)), { thin: true }); stand = { yaw: stand.yaw, sunk: 0.02 } }
    if (extra.length) P(merge(extra), q => m.flex(0, q.u, 0).ink(blend(blend(D.bone, D.skin, 0.5), D.warm, q.u), 1).skin(0.2, 0.6, 0).glow(pal.glow, 0.3 * q.u * lit))
    S.stand({ wide: 1, ...stand }).write()
  }
}

/**
 * shellScatter(genome or family id, { seed, size }) -> mesh data of a small light shell of that kind, under 400 triangles, in the
 * colours of its species: for createField, bags and hands. size: its largest side in metres (0.06). Any shell family has one.
 */
export function shellScatter(any, { seed, size = 0.06 } = {}) {
  const g = resolve(typeof any === 'string' ? { family: any, seed: seed ?? FAMILIES.get(any)?.poster } : seed === undefined ? any : { ...any, seed }), form = FORMS[g.family]
  if (!form) throw new Error(`${g.family} is not a shell: shellScatter takes one of ${Object.keys(FORMS).join(', ')}`)
  return grow({ ...g, height: size }, { detail: 0.2, build: light(...form) })
}

/**
 * tideLine({ seed, length, width, count, kinds, size, height }) -> [{ kind, matrices }]: where the last tide left them. The line runs along x
 * from -length / 2 to length / 2, wanders, and drops its shells in drifts, large ones low on the beach (+z is the sea) and small ones high.
 * matrices are 16 numbers each, column by column, as THREE.Matrix4.fromArray reads them. height(x, z) -> the ground, if it is not flat.
 */
export function tideLine({ seed = 1, length = 20, width = 1.6, count = 300, kinds = ['shfan', 'shsteeple', 'shcowrie', 'shpenny', 'shstack', 'shtusk'], size = [0.5, 1.6], height = () => 0 } = {}) {
  const r = new Rng('tide:' + seed), z0 = r.range(0, 99), out = kinds.map(kind => ({ kind, matrices: [] }))
  for (let i = 0, tries = 0; i < count && tries < count * 20; tries++) {
    const x = r.range(-0.5, 0.5) * length, drift = 0.5 + 0.5 * noise(x * 0.9 + z0, 1.7, 3); if (!r.chance(0.12 + drift ** 2)) continue
    const line = width * (0.9 * noise(x * 0.22, z0, 1) + 0.35 * noise(x * 0.8, z0, 2)), off = r.gauss() * width * 0.3, k = mix(size[0], size[1], r.next() ** 2.2) * (1 + 0.35 * clamp(off / width, -1, 1)), z = line + off, yaw = r.range(0, TAU), e = 0.05, y = height(x, z), nx = (height(x - e, z) - height(x + e, z)) / (2 * e), nz = (height(x, z - e) - height(x, z + e)) / (2 * e), l = Math.hypot(nx, 1, nz), Y = [nx / l, 1 / l, nz / l]
    // Lie on the slope, turned any way.
    const c = Math.cos(yaw), s = Math.sin(yaw), d = c * Y[0] + s * Y[2], q = [c - Y[0] * d, -Y[1] * d, s - Y[2] * d], h = Math.hypot(...q), X = q.map(v => v / h), Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]]
    out[r.int(0, kinds.length - 1)].matrices.push([X[0] * k, X[1] * k, X[2] * k, 0, Y[0] * k, Y[1] * k, Y[2] * k, 0, Z[0] * k, Z[1] * k, Z[2] * k, 0, x, y, z, 1]); i++
  }
  return out.filter(o => o.matrices.length)
}
