// Shared kit for the asterid families: stalks, hairs, little orbs and walking along a finished skeleton.
import { add, clamp, cross, len, lerp, mad, mix, mul, norm, perp, steer, sub, TAU } from '../core/math.js'
import { surface, tube, turned } from '../core/shapes.js'

export const out = (a, tilt) => [Math.cos(a) * Math.sin(tilt), Math.cos(tilt), Math.sin(a) * Math.sin(tilt)]
/** Bend axis that makes a limb heading out at azimuth a arch outwards and down (positive angle). */
export const droop = a => [Math.sin(a), 0, -Math.cos(a)]
export const UP = [0, 1, 0], DOWN = [0, -1, 0]

/** A point of a finished skeleton limb (after done()), with flex, phase and t. */
export function nodeAt(limb, t) {
  const N = limb.nodes, f = clamp(t) * (N.length - 1), i = Math.min(N.length - 2, Math.floor(f)), u = f - i, a = N[i], b = N[i + 1], o = { dir: norm(sub(b.p, a.p)), p: lerp(a.p, b.p, u) }
  for (const k of ['r', 'flex', 'phase', 't']) o[k] = mix(a[k] ?? 0, b[k] ?? 0, u)
  return o
}
/** A side direction round a stem: angle a about dir. */
export const around = (dir, a) => { const x = perp(dir), z = cross(dir, x); return norm(add(mul(x, Math.cos(a)), mul(z, Math.sin(a)))) }

/**
 * A stalk that leaves p along d and turns towards goal, the way a fruit or flower stalk does. World space, on the current bind.
 * Returns { pts, end, dir }. along runs 0..to over it, so whatever hangs from it carries on from `to`.
 */
export function stalk(ctx, m, p, d, goal, L, w, { turn = 2.6, color, sway = 0, phase = 0, to = 0.25, steps = 9, root = true } = {}) {
  const pts = []; let q = p, e = norm(d)
  for (let i = 0; i <= steps; i++) { pts.push(q); q = mad(q, e, L / steps); e = steer(e, goal, turn / steps * (0.45 + i / steps)) }
  m.at(); if (root) m.root(p, d)
  const held = m.held; m.held = true
  tube(m, pts, { sides: ctx.sides(6), cap: 'none', radius: t => w * (1.2 - t * 0.4) * (1 + 0.7 * Math.exp(-t * 14)), paint: t => m.flex(sway, t * to, phase).skin(0.3, 0.45).ink(color ? color(t) : ctx.pal.stemAt(0.55 + t * 0.4), 0.7 + 0.3 * t).glow() })
  m.held = held
  return { pts, end: pts[steps], dir: norm(sub(pts[steps], pts[steps - 1])) }
}

/** Fine hairs along a path (world points), standing off it, swaying with along. */
export function hairs(ctx, m, pts, n, L, w, { from = 0, to = 1, along = t => t, sway = 0.3, phase = 0, color, lean = 0.3, glow = 0 } = {}) {
  const N = pts.length - 1, rng = ctx.rng
  for (let i = 0; i < n; i++) {
    const t = mix(from, to, (i + rng.next()) / n), j = Math.min(N - 1, Math.floor(t * N)), d = norm(sub(pts[j + 1], pts[j])), s = around(d, i * 2.39996 + rng.range(-0.4, 0.4)), l = L * rng.range(0.6, 1.2)
    turned(m, pts[j], norm(add(s, mul(d, lean))), w, [[1, 0], [0.6, l / w * 0.5], [0, l / w]], { sides: 3, paint: v => m.flex(sway * l, along(t), phase).ink(color ? color(v) : ctx.pal.threadAt(0.2 + v * 0.8), 0.6 + 0.4 * v).glow(ctx.pal.glow, v * glow * ctx.lit) })
  }
}

/** A closed round body in the current local frame: c centre, r radius, s squash [x, y, z]. paint(u, v, p, n). */
export function orb(ctx, m, c, r, paint, { s = [1, 1, 1], nu = 16, nv = 9, glass = false, bump } = {}) {
  return surface(m, ctx.k(nu, 7), ctx.k(nv, 5), (u, v) => { const a = u * TAU, b = v * Math.PI, k = r * (bump ? bump(a, b) : 1); return [c[0] + Math.cos(a) * Math.sin(b) * k * s[0], c[1] - Math.cos(b) * k * s[1], c[2] + Math.sin(a) * Math.sin(b) * k * s[2]] }, { loop: true, glass, paint })
}

/** Leaf frame at a stem point: grows along y, faces up. */
export const leafFrame = (o, y) => { y = norm(y); let z = sub(UP, mul(y, y[1])); z = Math.hypot(...z) < 1e-4 ? perp(y) : norm(z); return { o, y, z, x: cross(y, z) } }

/** Evenly spaced positions along a limb, t from a to b, gap in metres. */
export function along(limb, a, b, gap, fn) {
  const L = limb.nodes.at(-1).len - limb.nodes[0].len || 1, n = Math.max(1, Math.floor(L * (b - a) / gap))
  for (let i = 0; i < n; i++) fn(nodeAt(limb, a + (b - a) * (i + 0.5) / n), i, n)
}

/** A sheet with a colour on each face, th apart: the outside faces along the grid's normal, the inside is flipped. */
export function twoFaced(m, nu, nv, pos, th, outPaint, inPaint, { loop = true } = {}) {
  const e = 1e-3, nrm = (u, v) => { const n = cross(sub(pos(u, Math.min(1, v + e)), pos(u, Math.max(0, v - e))), sub(pos(u + e, v), pos(u - e, v))), l = len(n); return l > 1e-12 ? mul(n, 1 / l) : [0, 0, 0] }
  surface(m, nu, nv, (u, v) => mad(pos(u, v), nrm(u, v), th * 0.5), { loop, paint: outPaint })
  surface(m, nu, nv, (u, v) => mad(pos(u, v), nrm(u, v), -th * 0.5), { loop, flip: true, paint: inPaint })
}

/** Run fn, then turn down the glow of everything it drew (leaves light up less than the organs that should). */
export function quiet(m, k, fn) { const from = m.n; fn(); for (let i = from; i < m.n; i++) m.glowA[i * 4 + 3] *= k }
