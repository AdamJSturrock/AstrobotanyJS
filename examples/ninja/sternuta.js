// Old Sternuta, who sneezes the fruit out (sternutation: the act of sneezing). A broad wet head with a double-barrelled snout and eyes on
// stalks, built with the plants' own mesh and brush. Parts are separate so that the game can puff, squeeze and roll them.
import { hex } from '../../src/core/color.js'
import { cross, norm, smooth, sub, TAU } from '../../src/core/math.js'
import { cells, noise } from '../../src/core/noise.js'
import { grow } from '../../src/grow.js'
import { ball, blade, cord } from '../../src/parts/larder-things.js'
const { sin, cos, PI, exp, abs, hypot, max } = Math, C = Object.fromEntries(Object.entries({ deep: '#12203f', teal: '#0f7f86', mint: '#54e0b4', plum: '#5b2a7c', pink: '#ff5f9e', rose: '#c22a6b', dark: '#1c0616', lit: '#8dffd8', gold: '#ffc65a', cream: '#fff1d6', leaf: '#2f9a5f' }).map(([k, v]) => [k, hex(v)]))
const mixed = (a, b, k) => { k = max(0, Math.min(1, k)); return a.map((v, i) => { const x = Math.sqrt(v), y = x + (Math.sqrt(b[i]) - x) * k; return y * y }) }
const mesh = draw => grow({ family: 'glimquat', seed: 1 }, { detail: 1, build(ctx, m) { m.at().root([0, 0, 0], [0, 1, 0], false).glow().flex(0).bind(0, 0); m.v(0, 0, 0, 0, 1, 0); m.at({ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 1); m.anchor([0, 0, 0], [0, 1, 0]); draw(m) } })
/** A net over fn(u, v) -> point, closed round u. */
const net = (m, nu, nv, fn, paint) => { const base = m.n, e = 0.004; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v), n = norm(cross(sub(fn(u, Math.min(1, v + e)), fn(u, max(0, v - e))), sub(fn(u + e, v), fn(u - e, v)))); paint(u, v, p); m.v(...p, ...(hypot(...n) > 0.5 ? n : [0, 1, 0])) } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i; m.quad(a, a + nu + 1, a + nu + 2, a + 1) } }
const line = pts => t => { const f = Math.min(pts.length - 1.0001, t * (pts.length - 1)), i = f | 0, k = f - i, g = j => pts[max(0, Math.min(pts.length - 1, j))]; return [0, 1].map(c => { const [a, b, d, e] = [g(i - 1)[c], g(i)[c], g(i + 1)[c], g(i + 2)[c]]; return 0.5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k) }) }

export function sternuta() {
  const head = mesh(m => {
    // A dome, wide and low, with brows over the eyes and warts that glow.
    const at = (u, v) => { const a = u * TAU, b = v * PI * 0.62, x = sin(b) * cos(a), z = sin(b) * sin(a), y = cos(b), n = noise(x * 2.4 + 3, y * 2.4, z * 2.4), [w] = cells(x * 5.5 + 9, y * 5.5, z * 5.5), wart = smooth(0.34, 0.05, w) * 0.075, brow = 0.16 * exp(-(((abs(x) - 0.52) / 0.2) ** 2) - ((y - 0.72) / 0.22) ** 2), r = 1 + 0.07 * n + wart + brow; return [x * r * 2.35, y * r * 1.28, z * r * 1.25] }
    net(m, 96, 40, at, (u, v, p) => { const x = p[0] / 2.35, y = p[1] / 1.28, z = p[2] / 1.25, [w] = cells(x * 5.5 + 9, y * 5.5, z * 5.5), n = noise(x * 3 + 1, y * 3, z * 3), wart = smooth(0.3, 0.06, w); m.ink(mixed(mixed(mixed(C.plum, C.teal, smooth(0.0, 0.85, y + 0.25 * n)), C.deep, smooth(0.45, 0, y)), C.mint, wart * 0.85), 1 - 0.35 * smooth(0.5, 0.36, w) * (1 - wart)).skin(0.55, 0.8, 0.05).glow(C.lit, 0.5 * wart * wart) })
    // Leaves for ears.
    for (const k of [1, -1]) for (let i = 0; i < 4; i++) { const a = 0.75 + i * 0.27, o = [k * 2.02 * sin(a * 0.95), 1.02 * cos(a * 0.95) + 0.05, -0.35 + i * 0.12], y = norm([k * (0.65 + 0.24 * i), 1.05 - 0.3 * i, -0.15 + 0.1 * i]), z = norm(cross([k, 0.2, 0.7], y)), x = cross(y, z); m.at({ o, x, y, z }, 1); blade(m, 1.05 - 0.12 * i, 0.24, { nu: 4, nv: 9, curl: 0.9, cup: 0.35, wave: 0.12, paint: (t, s) => m.ink(mixed(mixed(C.leaf, C.teal, t), C.mint, 0.7 * smooth(0.12, 0, abs(s)) )).skin(0.9, 0.55).glow(C.lit, 0.35 * smooth(0.75, 1, t)) }) }
    m.at()
  })
  // One barrel of the snout: folds, a fat wet lip, and a dark way down. The mouth is at y 0.
  const barrel = mesh(m => { const l = line([[0.74, -1.35], [0.66, -0.95], [0.53, -0.55], [0.5, -0.25], [0.6, -0.04], [0.66, 0.06], [0.57, 0.12], [0.45, 0.02], [0.36, -0.3], [0.33, -0.8], [0.1, -1.2]])
    net(m, 44, 60, (u, v) => { const [r, y] = l(v), a = u * TAU, out = v < 0.5 ? 1 : 0, f = 1 + out * 0.035 * sin(y * 26) * smooth(0, -0.3, y) + 0.03 * sin(a * 3 + 1) + 0.02 * noise(cos(a) * 2, y * 3, sin(a) * 2); return [cos(a) * r * f, y, sin(a) * r * f] }, (u, v, p) => { const inn = smooth(0.6, 0.78, v), fold = v < 0.5 ? 0.5 + 0.5 * sin(p[1] * 26) : 0.5; m.ink(mixed(mixed(mixed(C.plum, C.pink, smooth(-1.2, -0.1, p[1])), C.rose, 0.6 * (1 - fold) * smooth(0, -0.2, p[1])), C.dark, inn), 1 - 0.75 * inn).skin(0.8, 1 - 0.5 * inn, 0).glow(C.pink, 0.16 * smooth(0.42, 0.55, v) * (1 - inn)) })
    for (let i = 0; i < 9; i++) { const a = i * 2.4, o = [cos(a) * 0.4, -0.16 - 0.1 * (i % 3), sin(a) * 0.4]; m.at(); cord(m, [o, [o[0] * 0.7, o[1] + 0.2, o[2] * 0.7], [o[0] * 0.62 + 0.03, o[1] + 0.42, o[2] * 0.62]], t => 0.016 * (1 - 0.8 * t), { sides: 4, paint: () => m.ink(C.dark).skin(0.2, 0.7).glow() }) } })
  const stalk = mesh(m => { cord(m, [[0, -1.1, -0.1], [0.05, -0.7, 0], [0.02, -0.3, 0.02], [0, 0, 0]], t => 0.25 - 0.09 * t + 0.02 * sin(t * 34), { sides: 14, paint: t => m.ink(mixed(C.teal, C.plum, t), 0.6 + 0.4 * t).skin(0.6, 0.8).glow(C.lit, 0.12 * t) }) })
  // An eye looks along +z.
  const eye = mesh(m => { ball(m, [0, 0, 0], 0.46, { nu: 32, nv: 28, axis: [0, 0, 1], shape: v => 1 + 0.07 * smooth(0.8, 0.95, v), paint: (v, a) => { const f = 0.5 + 0.5 * sin(a * 17 + sin(a * 5) * 3); m.skin(0.35, 1, 0); if (v > 0.9) m.ink([0.004, 0.003, 0.012]).glow(); else if (v > 0.72) m.ink(mixed(C.gold, [0.9, 0.2, 0.05], 0.7 * f * smooth(0.9, 0.72, v))).glow(C.gold, 0.35 + 0.35 * f); else if (v > 0.69) m.ink(C.dark).glow(); else m.ink(mixed(C.cream, C.pink, 0.55 * smooth(0.5, 0.05, v))).glow(C.cream, 0.05) } }) })
  // A lid: the top half of a shell round the eye; turned about x it closes.
  const lid = mesh(m => { net(m, 30, 14, (u, v) => { const a = u * TAU, b = v * PI * 0.5, r = 0.505 + 0.035 * smooth(0.85, 1, v); return [sin(b) * cos(a) * r, cos(b) * r, sin(b) * sin(a) * r] }, (u, v) => m.ink(mixed(mixed(C.teal, C.plum, v), C.pink, 0.8 * smooth(0.88, 1, v)), 0.9).skin(0.6, 0.75).glow(C.lit, 0.05)) })
  return { head, barrel, stalk, eye, lid }
}
