// What a shell is painted with: a ground, pigment laid by the lip, worn ridges, growth lines, a porcelain lip and mother-of-pearl inside,
// with light coming up the throat and travelling along the spiral.
import { blend, clamp, growth, mix, nacreOf, smooth, tune } from './shell-core.js'
import { ramp } from '../core/color.js'

const lay = (c, to, k) => [c[0] + (to[0] - c[0]) * k, c[1] + (to[1] - c[1]) * k, c[2] + (to[2] - c[2]) * k]
/** The colours of one shell, all from its palette: bone (pale ground), skin (coloured ground), dye (dark pigment), warm (second pigment), lip, flesh (inside the lip). */
export function dyes(ctx) {
  const { pal } = ctx, L = c => c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1, bone = blend(pal.tip, [0.9, 0.83, 0.72], 0.42), dark = L(pal.base) < 0.08 ? pal.base : tune(pal.base, -0.18), dye = blend(dark, pal.stem, 0.32)
  // A palette whose colours are all pale or all dark still gives a shell with contrast.
  const mid = L(pal.disc) > 0.55 ? tune(pal.disc, -0.16, 1.5) : tune(pal.disc, 0, 1.12)
  return { bone, skin: mid, dye, warm: tune(pal.top, L(pal.top) > 0.4 ? -0.14 : 0.02, 1.2), deep: pal.stem, lip: blend(bone, pal.disc, 0.45), flesh: tune(pal.disc, 0.02, 1.15), glow: pal.glow, glow2: pal.glow2, L }
}

/**
 * The brush for a sheet from whorls() or a valve. o:
 *   ground(q) -> colour outside, marks: [[bit, colour or (q) => colour], ...] later ones win, lines: strength of the growth lines, wear: how pale ridges are,
 *   gloss, soft, lip: colour of the lip, inside(q) -> colour or null for nacre, throat: how deep the light reaches, hum(q) -> 0..1 a line of light, humColor,
 *   along(q): where on the light's way this is (0..1), lit: more light on marks, relief: how much x (height of ribs) shades the grooves
 */
export function coat(ctx, o = {}) {
  const { m = ctx.mesh, ground, marks = [], lines = 0.35, wear = 0.4, gloss = 0.62, soft = 0.12, lip = null, inside = null, throat = 1, hum = null, humColor = null, along = q => q.u, seed = ctx.once('grain', r => r.range(0, 99)), relief = 0.5, high = 0.12, line = 70, pearlOut = 0, size = ctx.height, litMarks = 0 } = o
  const D = dyes(ctx), nacre = nacreOf(ctx), k = ctx.g.nacre ?? 0.6, light = (ctx.g.glow ?? 0.6) * ctx.lit * 1.25, lipC = lip ?? D.lip, G = humColor ?? ctx.pal.glow
  return q => {
    const d = q.w, a = along(q); m.flex(0, a, 0)
    if (d <= 0.001) {
      let c = ground ? ground(q) : D.skin, mark = 0, own = c; for (const [bit, col] of marks) if (q.tone & bit) { own = typeof col === 'function' ? col(q) : col; mark = 1 }
      const g = growth(q.u, line, seed), x = q.x ?? 0, up = clamp(x / high, -1, 1); c = own
      c = lay(c, D.bone, clamp(up) * wear * (mark ? 0.35 : 1)); const v = (1 - lines * (1 - g) * 0.8) * (1 + Math.min(0, up) * relief)
      m.ink([c[0] * v, c[1] * v, c[2] * v], q.ao).skin(soft, clamp(gloss - lines * (1 - g) * 0.35), pearlOut)
      const h = hum ? clamp(hum(q)) : 0, l = Math.max(h, mark * litMarks); l > 0.004 ? m.glow(G, clamp(l * light)) : m.glow()
    } else if (d < 0.999) { m.ink(lipC, Math.max(0.5, q.ao)).skin(0.25, 0.85, k * 0.25).glow(G, 0.05 * light) } else {
      const deep = d - 1, c0 = inside ? inside(q) : nacre(q.p, size, deep), near = smooth(0.16, 0, deep), c = lay(c0, lipC, near * 0.75), s = 1 - deep * 0.35
      m.ink([c[0] * s, c[1] * s, c[2] * s], clamp(q.ao + 0.1)).skin(0.35, 0.9, inside ? k * 0.35 : k * 0.75).glow(throat ? blend(ctx.pal.glow2, ctx.pal.glow, 0.7) : null, clamp(throat * light * 1.15 * smooth(0.02, 0.62, deep) ** 1.4))
    }
  }
}
export const band = (v, at, w) => Math.exp(-(((v - at) / w) ** 2))
export { ramp, blend, clamp, mix, smooth, tune }
