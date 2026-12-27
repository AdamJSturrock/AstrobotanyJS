// The painters of src/holo/looks.js in TSL. Each takes S (what is known about the pixel) and its numbers, and adds to S.C, the light
// it sends out, and S.A, how much it hides of what is behind. Rules they all keep:
//   - A line is so many pixels wide on the screen, never so many metres in the world. Where lines would fall closer than about two
//     pixels they melt into the even tone they would have on average (line()), or their spacing doubles (fine()). So nothing swims.
//   - Nothing blinks. Movement is slow travel; a brightness that changes over the whole plant does so in seconds.
import * as THREE from 'three/webgpu'
import { abs, atan, cos, dot, exp, float, floor, fract, fwidth, log2, max, mix, mod, normalize, pow, screenUV, select, sin, smoothstep, step, texture, uniform, vec2, vec3, viewportSharedTexture } from 'three/tsl'
import { detailTexture } from './detail.js'

export const TAU = Math.PI * 2
/** Device pixels to one CSS pixel, so lines are as wide on a phone as on a desk. */
export const dpr = uniform(1).onRenderUpdate(f => f.renderer?.getPixelRatio?.() ?? 1)
export const hash1 = x => fract(sin(x.mul(127.1).add(311.7)).mul(43758.5453)), hash2 = (x, y) => fract(sin(x.mul(127.1).add(y.mul(311.7))).mul(43758.5453))
/** A line wherever g is a whole number, `wide` pixels across, 0..1; where they crowd, their average. */
export const line = (g, wide = 1) => { const w = fwidth(g).max(1e-7), d = abs(fract(g.sub(0.5)).sub(0.5)), k = float(wide).mul(dpr); return mix(k.mul(0.5).add(0.5).sub(d.div(w)).clamp(0, 1), k.mul(w).clamp(0, 1), smoothstep(0.3, 0.62, w)) }
/** Lines about px pixels apart at every distance: every other one fades away as they come closer, so they never pop. at: metres, unit: metres per pixel. */
export const fine = (at, unit, px, wide = 1) => { const l = log2(unit.mul(dpr).mul(px)), k = floor(l), f = l.sub(k), s = pow(float(2), k), g = at.div(s); return mix(line(g, wide), line(g.mul(0.5), wide), smoothstep(0.1, 0.9, f)) }
export const spectrum = t => cos(vec3(0, 0.33, 0.67).add(t).mul(TAU)).mul(0.5).add(0.5)
const sat = x => x.clamp(0, 1), lumOf = c => dot(c, vec3(0.3, 0.55, 0.15))

// ------------------------------------------------------------ letters

export const SIGNS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ .,:-+/=<>()[]{}*#%&?!^~_|°×'
let sheet = null
/** All the signs on one picture, 8 to a row. Drawn by the browser's own type; without one (Node) it is blank. */
export function signs() {
  if (sheet) return sheet
  const n = 8, c = 64, make = typeof document !== 'undefined' ? () => Object.assign(document.createElement('canvas'), { width: n * c, height: n * c }) : typeof OffscreenCanvas !== 'undefined' ? () => new OffscreenCanvas(n * c, n * c) : null
  if (!make) { sheet = new THREE.DataTexture(new Uint8Array(4), 1, 1); sheet.needsUpdate = true; return sheet }
  const o = make(), x = o.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n * c, n * c); x.fillStyle = '#fff'; x.font = `600 ${c * 0.8}px ui-monospace, SFMono-Regular, Menlo, Consolas, "DejaVu Sans Mono", monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'
  ;[...SIGNS].forEach((s, i) => x.fillText(s, (i % n + 0.5) * c, (Math.floor(i / n) + 0.53) * c))
  sheet = new THREE.CanvasTexture(o); sheet.generateMipmaps = true; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.anisotropy = 4; return sheet
}
/** Coverage of sign number `code` at uv (0..1 in its box, y up). grad: uv's own footprint, or the edges of boxes would show. */
export const sign = (code, uv, box) => { const at = uv.clamp(0.02, 0.98), cell = vec2(mod(code, 8), floor(code.div(8))); return texture(signs(), vec2(cell.x.add(at.x), float(8).sub(cell.y.add(1).sub(at.y))).div(8)).level(log2(float(64).div(box.max(1))).max(0)).x }
/** Up to 48 signs packed into sixteen numbers, for the shader. */
export const packText = text => { const v = Array.from({ length: 48 }, (_, i) => Math.max(0, SIGNS.indexOf((text.toUpperCase() || ' ')[i % Math.max(1, text.length)]))); return Array.from({ length: 4 }, (_, q) => new THREE.Vector4(...[0, 1, 2, 3].map(c => v[q * 12 + c * 3] + v[q * 12 + c * 3 + 1] * 64 + v[q * 12 + c * 3 + 2] * 4096))) }
const letterOf = (S, i) => { const n = floor(mod(i, 48)), group = floor(n.div(3)), q = floor(group.div(4)), c = group.sub(q.mul(4)); let v = S.text[0]; for (let k = 1; k < 4; k++) v = select(q.greaterThan(k - 0.5), S.text[k], v); const w = select(c.lessThan(0.5), v.x, select(c.lessThan(1.5), v.y, select(c.lessThan(2.5), v.z, v.w))), p = n.sub(group.mul(3)); return mod(floor(w.div(select(p.lessThan(0.5), float(1), select(p.lessThan(1.5), float(64), float(4096)))).add(0.001)), 64) }

// ------------------------------------------------------------ the painters

/** Light from the upper left of the eye, 0..1: what makes a shape readable. */
const lit = S => sat(dot(S.n, normalize(vec3(-0.45, 0.72, 0.53))).mul(0.5).add(0.5))
const add = (S, c) => { S.C = S.C.add(c) }

export const PAINT = {
  /** The body, modelled by light and by the plant's own pattern, so it reads as this plant and not as a cut-out. */
  form(S, { low, high }) { const k = pow(lit(S).max(1e-4), 2.2).mul(S.ao).mul(pow(lumOf(S.body).max(1e-4), 0.5).mul(0.9).add(0.45)); add(S, mix(S.deep.mul(0.7), S.color, k).mul(mix(low, high, k))); add(S, S.light.mul(0.5)); S.A = S.A.mul(mix(0.75, 1.15, k)) },
  /** Scan lines. dark: how far the light falls between them. */
  raster(S, { px, dark }) { const l = fine(S.W.y, S.unitW, px, px * 0.5); S.C = S.C.mul(mix(1 - dark, 1.12, l)); S.A = S.A.mul(mix(0.82, 1, l)) },
  /** A soft bar that climbs once in `every` seconds. */
  sweep(S, { every, wide, gain }) { const at = fract(S.T.div(every)).mul(1.3).sub(0.15), d = S.v.sub(at); add(S, S.accent.mul(exp(d.mul(d).div(-wide * wide)).mul(0.5).add(step(d, 0).mul(exp(d.mul(9))).mul(0.35))).mul(gain).mul(S.rim.mul(0.8).add(0.25))) },
  rim(S, { power, gain }) { const r = pow(S.rim.max(1e-4), power); add(S, mix(S.color, S.accent, r.mul(0.35)).mul(r).mul(gain)); S.A = max(S.A, r.mul(S.A.mul(0.6).add(0.3))) },
  breath(S, { gain }) { const d = S.detail(2.2, S.T.mul(0.02)); add(S, S.accent.mul(pow(d.x, 3)).mul(gain).mul(S.rim.add(0.15))) },

  /** Its genome in columns, falling. The boxes stand square to the eye, so the letters read from every side. */
  letters(S, { px, fall, gain }) {
    const k = pow(float(2), floor(log2(S.unitC.mul(dpr).mul(px)).add(0.5))), size = k.mul(0.92), at = vec2(dot(S.P, S.right).div(size.mul(0.66)), dot(S.P, S.up).div(size)), col = floor(at.x), own = hash1(col.add(S.seed)), run = S.T.mul(fall).mul(own.mul(0.9).add(0.5)), y = at.y.add(run.mul(6)), row = floor(y)
    const box = size.div(S.unit).toVar(), code = letterOf(S, row.negate().add(col.mul(7))), ink = sign(code, vec2(fract(at.x), fract(y)), box), wave = fract(S.P.y.div(S.height).mul(own.mul(0.6).add(0.9)).add(run.mul(0.22)).add(own.mul(13)))
    const head = smoothstep(0.93, 0.985, wave.oneMinus()), tail = pow(wave.oneMinus().max(1e-4), 2.6), glow = mix(ink, float(0.3), smoothstep(7, 4, box))
    add(S, mix(S.color, S.accent, head).mul(glow).mul(tail.mul(1.0).add(0.13).add(head.mul(0.9))).mul(gain).mul(S.ao.mul(0.6).add(0.4)))
  },

  // -- on the cage
  panes(S, { fill, spread }) { const k = hash1(S.holo.w.mul(91)), f = lit(S); add(S, mix(S.deep, S.color, f.mul(f)).mul(k.mul(spread).add(fill)).mul(f.mul(1.2).add(0.4))) },
  edges(S, { width, gain, dots }) {
    const e = S.cage(), w = e.w.max(1e-6), l = sat(float(width).mul(dpr).mul(0.5).add(0.5).sub(e.px)), crowd = smoothstep(0.1, 0.36, w), r = e.corner, dot2 = sat(float(dots).mul(dpr).mul(0.5).add(0.5).sub(r.div(fwidth(r).max(1e-6)))).mul(crowd.oneMinus())
    S.edge = mix(l, float(0.26), crowd).toVar(); add(S, S.color.mul(S.edge).mul(gain).mul(lit(S).mul(0.8).add(0.45))); add(S, S.accent.mul(dot2).mul(0.9)); S.A = max(S.A, max(S.edge, dot2).mul(0.7))
  },
  /** Signals from the root outward, along the stems. */
  pulses(S, { gain }) { const p = fract(S.path.mul(0.9).sub(S.T.mul(0.16)).add(hash1(S.holo.w).mul(0.03))), k = pow(p, 14); add(S, S.accent.mul(k).mul((S.edge ?? float(0.4)).mul(1.4).add(0.06)).mul(gain)) },
  glass(S, { gain, lead }) {
    const e = S.cage(), w = e.w.max(1e-6), l = sat(float(lead).mul(dpr).mul(0.5).add(0.5).sub(e.px)).mul(smoothstep(0.42, 0.16, w).mul(0.75).add(0.25)), top = max(max(S.body.x, S.body.y), S.body.z).max(0.02), hue = S.body.div(top), own = S.holo.w, sun = pow(sat(dot(S.Vo, normalize(vec3(0.5, -0.1, -0.85))).mul(0.5).add(0.5)), 2)
    const pane = pow(hue.max(1e-3), 1.5).mul(own.mul(0.75).add(0.4)), seedy = S.detail(5, float(0)), c = mix(pane, S.accent.mul(own), step(0.87, own)).mul(seedy.x.mul(0.7).add(0.65)).mul(sun.mul(0.9).add(0.6)).mul(gain)
    add(S, mix(c, vec3(0.012, 0.012, 0.018).add(S.color.mul(pow(S.rim.max(1e-4), 2)).mul(0.25)), l)); S.A = max(S.A, l)
  },

  sheets(S, { count, thick }) {
    const g = S.v.mul(count), f = fract(g), w = fwidth(g), far = smoothstep(0.25, 0.7, w), top = smoothstep(0.1, 0, abs(f.sub(thick)).sub(w.mul(0.8))), hue = S.v
    const c = mix(mix(S.deep, S.color, smoothstep(0, 0.6, hue)), S.accent, smoothstep(0.75, 1.3, hue)), side = S.front, wall = c.mul(pow(lit(S), 1.6).mul(0.55).add(0.06)).mul(S.ao.mul(0.5).add(0.5)), cap = c.mul(1.15).add(S.accent.mul(0.06))
    add(S, mix(cap, wall, side).add(mix(c, S.accent, 0.5).mul(top).mul(side).mul(0.55))); const p = fract(S.T.mul(0.11)).mul(1.4).sub(0.2), d = S.v.sub(p); add(S, S.accent.mul(exp(d.mul(d).mul(-700))).mul(0.6))
  },
  spots(S) {
    const r = S.holo.xy.length(), size = S.spot, soft = sat(size.mul(0.5).mul(r.oneMinus()).add(0.4)), near = S.near, k = pow(lit(S).max(1e-4), 1.4)
    const c = mix(mix(S.deep, S.color, smoothstep(0.05, 0.6, near)), S.accent, smoothstep(0.75, 1.1, near)); add(S, c.mul(k.mul(0.95).add(0.1)).mul(S.front.mul(0.75).add(0.25)).mul(S.crowd)); const p = fract(S.T.mul(0.09)).mul(1.4).sub(0.2), d = S.v.sub(p); add(S, S.accent.mul(exp(d.mul(d).mul(-900))).mul(0.9)); S.C = S.C.mul(soft); S.A = S.A.mul(soft)
  },

  // -- seen through
  film(S, { edge, core }) { const d = S.detail(6, float(0)); add(S, S.color.mul(pow(S.rim.max(1e-4), 2.2)).mul(edge)); add(S, S.color.mul(0.03).add(S.color.mul(pow(d.z.max(1e-4), 5)).mul(0.25))); add(S, mix(S.color, vec3(1), 0.4).mul(smoothstep(0.94, 1, S.facing)).mul(S.stem).mul(core)) },
  sap(S, { gain }) { const p = fract(S.path.mul(1.6).sub(S.T.mul(0.22))), k = pow(p, 9).add(0.05), thread = smoothstep(0.93, 1, S.facing).mul(S.stem).add(pow(S.detail(6, float(0)).z.max(1e-4), 6).mul(0.6)); add(S, S.accent.mul(k).mul(thread).mul(gain)) },
  heart(S, { gain }) { const c = S.heart.sub(S.eye), d = c.sub(S.ray.mul(dot(c, S.ray))).length().div(S.height), t = fract(S.T.mul(0.85)), beat = exp(t.mul(-6)).add(exp(abs(t.sub(0.24)).mul(-14)).mul(0.6)).mul(0.35), r = beat.mul(0.02).add(0.05); add(S, S.accent.mul(exp(d.mul(d).div(r.mul(r)).negate()).mul(beat.mul(0.7).add(0.7)).add(smoothstep(0.006, 0, abs(d.sub(r.mul(1.7)))).mul(0.25))).mul(gain).mul(0.45)) },

  // -- drawn
  paper(S, { cover }) { S.C = S.deep.mul(mix(0.72, 1.12, lit(S))).mul(cover); S.A = float(cover) },
  hatch(S, { px }) { const t = lit(S).mul(S.ao).mul(0.85), at = S.scr.x.add(S.scr.y).div(dpr.mul(px)), at2 = S.scr.x.sub(S.scr.y).div(dpr.mul(px)); const a = smoothstep(0.42, 0.3, abs(fract(at).sub(0.5))).oneMinus(), b = smoothstep(0.42, 0.3, abs(fract(at2).sub(0.5))).oneMinus(); add(S, S.color.mul(a.mul(smoothstep(0.52, 0.34, t)).add(b.mul(smoothstep(0.34, 0.2, t)))).mul(0.3)) },
  /** A drawn line where the surface turns away. Its width is taken from how fast it turns, so it stays a line on thick and thin limbs. */
  outline(S, { width, gain }) { const w = fwidth(S.facing).max(1e-5), a = smoothstep(width + 0.06, width - 0.02, S.facing.sub(w.mul(0.6))), fat = smoothstep(0.5, 0.2, w); const k = a.mul(fat.mul(0.55).add(0.45)); S.C = mix(S.C, S.color.mul(gain), k); S.A = max(S.A, k) },
  mesh(S, { px, gain }) { const l = max(fine(S.P.y, S.unit, px, 1), max(fine(S.P.x, S.unit, px, 1).mul(S.wide.x), fine(S.P.z, S.unit, px, 1).mul(S.wide.z))); add(S, S.color.mul(l).mul(gain).mul(S.facing.mul(0.6).add(0.25))) },
  terrain(S, { step: every, major }) {
    const h = S.P.y.div(S.height).add(S.detail(1.4, float(0)).x.sub(0.5).mul(0.07)).add(S.detail(4, float(0)).y.sub(0.5).mul(0.016)), g = h.div(every), k = sat(h), shade = pow(lit(S).max(1e-4), 1.3).mul(0.75).add(0.36)
    const tint = mix(mix(vec3(0.3, 0.47, 0.33), vec3(0.72, 0.68, 0.36), smoothstep(0.05, 0.38, k)), mix(vec3(0.66, 0.38, 0.2), vec3(0.93, 0.92, 0.88), smoothstep(0.66, 0.95, k)), smoothstep(0.34, 0.68, k))
    const flat = mix(S.deep.mul(0.7), tint, 0.86).mul(shade).mul(0.72).mul(S.ao.mul(0.5).add(0.5)), a = line(g, 1).mul(0.55), b = line(g.div(major), 2).mul(0.95), river = smoothstep(0.9, 0.97, S.detail(2.1, float(0)).z); S.C = mix(mix(mix(flat, vec3(0.13, 0.34, 0.52), river.mul(0.8)), S.color.mul(0.5), a), S.accent.mul(0.75), b); S.A = float(1)
  },
  engrave(S, { px }) {
    // Tone as a banknote makes it: lines that follow the form and grow wider in the light.
    const t = pow(lit(S).max(1e-4), 1.8).mul(S.ao).mul(lumOf(S.body).max(1e-4).pow(0.35).mul(0.7).add(0.5)), l = log2(S.unitC.mul(dpr).mul(px)), s = pow(float(2), floor(l.add(0.5))), g = S.P.y.add(S.n.x.mul(S.n.x).mul(s).mul(5)).div(s), w = fwidth(g), d = abs(fract(g).sub(0.5)).mul(2), k = sat(t.mul(1.05).add(0.05)).min(0.8), on = smoothstep(k.add(w), k.sub(w), d), ink = mix(on, k, smoothstep(0.35, 0.7, w))
    S.C = mix(S.deep.mul(t.mul(1.3).add(0.3)), mix(S.color, S.accent, t.mul(t).mul(0.6)).mul(t.mul(0.75).add(0.16)), ink); S.A = float(1)
  },
  sheen(S, { gain }) { const h = normalize(vec3(-0.35, 0.55, 0.75)), k = pow(sat(dot(S.n, h)), 26).add(pow(S.rim.max(1e-4), 4).mul(0.55)), band = fract(S.T.mul(0.07)).mul(1.8).sub(0.4), d = S.v.add(S.Vo.x.mul(0.2)).sub(band); add(S, S.accent.mul(k.mul(0.9).add(exp(d.mul(d).mul(-260)).mul(0.4).mul(lit(S)))).mul(gain)) },

  // -- foils
  foil(S, { bands, keep }) { const t = dot(S.n, vec3(0.5, 0.8, 0.2)).mul(0.55).add(S.v.mul(bands)).add(dot(S.Vo, vec3(0.9, 0.3, 0.6)).mul(1.1)).add(S.detail(3, float(0)).x.mul(0.12)), r = spectrum(t), top = max(max(S.body.x, S.body.y), S.body.z).max(0.03), own = S.body.div(top).mul(top.sqrt().mul(0.75).add(0.25)), gloss = pow(sat(dot(S.n, normalize(vec3(-0.3, 0.7, 0.64)))), 18); S.C = mix(pow(r, 1.5).mul(0.8).add(0.04), own.mul(r.mul(0.9).add(0.35)), keep).mul(lit(S).mul(0.85).add(0.12)).add(gloss.mul(0.4)); S.A = float(1) },
  /** Four-pointed glints that come and go over seconds, each at its own time. */
  stars(S, { cells, gain }) { const g = vec2(dot(S.P, S.right), dot(S.P, S.up)).div(S.height).mul(cells * 0.5), c = floor(g), h = hash2(c.x.add(S.seed), c.y), p = fract(g).sub(0.5).sub(vec2(hash1(h.mul(9)), hash1(h.mul(17))).sub(0.5).mul(0.5)), tw = pow(sin(S.T.mul(h.mul(0.5).add(0.5)).add(h.mul(40))).mul(0.5).add(0.5), 12), a = abs(p), s = tw.mul(0.34).add(0.02), star = sat(s.sub(a.x.add(a.y)).div(s)).mul(0.6).add(sat(s.sub(a.x.mul(a.y).mul(90).add(a.x).add(a.y)).div(s))); add(S, S.accent.add(vec3(1)).mul(0.5).mul(star).mul(tw).mul(step(0.62, h)).mul(gain).mul(S.front)) },
  grating(S, { rings, waves, turn }) {
    const c = S.P.sub(S.heart).div(S.height), r = c.length(), a = atan(dot(S.P, S.right), dot(S.P.sub(S.heart), S.up).add(1e-5)), side = smoothstep(-0.12, 0.12, sin(atan(S.Vo.x, S.Vo.z.add(1e-5)).mul(2).add(0.6)))
    const one = line(r.mul(rings).add(sin(a.mul(waves)).mul(0.5)), 1.2).add(line(r.mul(rings * 0.5).sub(sin(a.mul(waves)).mul(0.5)), 1.2)), size = S.height.mul(0.075), at = vec2(dot(S.P, S.right).div(size.mul(0.7)), dot(S.P, S.up).div(size)), row = floor(at.y), two = sign(letterOf(S, floor(at.x).add(row.mul(5)).add(480)), vec2(fract(at.x), fract(at.y)), size.div(S.unit))
    const pic = mix(one, two, side), tilt = dot(S.Vo, vec3(0.8, 0.45, 0.4)).add(dot(S.n, vec3(0.6, 0.7, 0)).mul(0.35)), micro = mix(r.mul(2.2), at.x.add(at.y).mul(0.11), side), rain = spectrum(tilt.mul(turn).mul(0.5).add(micro)), silver = pow(lit(S).max(1e-4), 2).mul(0.55).add(0.06).mul(S.ao)
    S.C = mix(S.deep, S.color, 0.25).mul(silver).add(rain.mul(silver.mul(0.7).add(0.05))).add(mix(rain, vec3(1), 0.25).mul(pic).mul(0.75).mul(lit(S).add(0.2))).add(pow(sat(dot(S.n, normalize(vec3(-0.2, 0.5, 0.85)))), 30).mul(0.5)); S.A = float(1)
  },

  /** Rows of the picture that have lost their place. Between bursts they stand still. */
  blocks(S, { rows }) { const r = floor(S.v.mul(rows)), h = hash2(r, S.slip), cell = hash2(floor(dot(S.P, S.right).div(S.height).mul(14)), r.add(S.slip)), bad = step(0.86, h), lost = step(0.72, cell).mul(bad); S.C = S.C.mul(mix(1, 0.35, lost)).add(mix(S.accent, S.color, cell).mul(lost).mul(line(S.scr.y.div(dpr.mul(3)), 1.5)).mul(0.3)) },

  // -- weather
  ash(S, { gain }) {
    const b = S.burn(), n = S.detail(9, float(0)), hot = smoothstep(0.1, 0, b), white = smoothstep(0.03, 0, b), crack = pow(n.z.max(1e-4), 4).mul(smoothstep(0.4, 0.05, b)), grey = S.deep.add(vec3(0.16, 0.15, 0.15).mul(pow(n.x, 2))).mul(lit(S).mul(1.5).add(0.25)).mul(S.ao)
    S.C = grey.add(S.color.mul(hot.mul(hot)).mul(gain * 0.7)).add(S.accent.mul(white).mul(gain * 0.6)).add(S.color.mul(crack).mul(gain * 0.55)).add(S.color.mul(pow(S.rim.max(1e-4), 3)).mul(0.12)); S.A = float(1)
  },
  needles(S, { gain }) {
    const q = S.P.div(S.height), rot = a => vec2(dot(q, S.right).mul(Math.cos(a)).add(q.y.mul(Math.sin(a))), q.y.mul(Math.cos(a)).sub(dot(q, S.right).mul(Math.sin(a)))), m = detailTexture()
    let k = float(0); for (const [a, s] of [[0.35, 5], [1.45, 6.5], [2.5, 5.6]]) { const p = rot(a); k = max(k, pow(abs(texture(m, p.mul(vec2(s * 2.6, s * 0.42))).x.sub(0.5).mul(2)).oneMinus().max(1e-4), 9)) }
    const up = sat(S.N.y.mul(0.5).add(0.5)), where = smoothstep(0.15, 0.8, S.rim.mul(0.7).add(up.mul(0.5)).add(S.path.mul(0.25))); add(S, mix(S.color, S.accent, S.rim.mul(1.3).clamp(0, 1)).mul(k).mul(where).mul(gain)); add(S, vec3(1).mul(pow(up, 3)).mul(S.ao).mul(0.12))
  },
  wisps(S, { scale, gain }) { const a = S.detail(scale * 0.3, S.T.mul(0.006)), b = S.detail(scale * 0.55, a.x.mul(0.45).add(S.T.mul(0.01))), f = pow(abs(b.x.sub(0.5).mul(2)).oneMinus().max(1e-4), 5), body = smoothstep(0.25, 0.75, b.y.mul(0.5).add(a.x.mul(0.5))), out = S.grown; const c = mix(S.color, S.accent, smoothstep(0.35, 0.7, a.x)); add(S, c.mul(f.mul(1).add(body.mul(0.24)).add(pow(S.rim.max(1e-4), 2).mul(out > 0 ? 0 : 0.6))).mul(gain).mul(out > 0 ? smoothstep(0.05, 0.7, S.facing) : lit(S).mul(0.6).add(0.55))); S.A = S.A.mul(out > 0 ? f.mul(0.6).add(0.05).mul(S.facing) : body.mul(0.8).add(0.5)) },
  pings(S, { every, gain, px }) {
    const r = S.P.length().div(S.big), t = fract(S.T.div(every)).mul(1.5), front = t.sub(r), back = exp(front.mul(-5)).mul(step(0, front)), edge = exp(front.mul(front).mul(-2600)), l = fine(S.P.length(), S.unit, px, 1.2)
    add(S, S.color.mul(back).mul(l.mul(0.9).add(0.1)).mul(gain).mul(lit(S).mul(0.7).add(0.3))); add(S, S.accent.mul(edge).mul(gain).mul(0.8)); add(S, S.color.mul(l).mul(0.055))
  },

  // -- built
  bricks(S, { edge }) { const a = abs(S.holo.xy), w = fwidth(S.holo.xy).max(1e-6), e = max(sat(float(edge).mul(dpr).sub(a.x.oneMinus().div(w.x))), sat(float(edge).mul(dpr).sub(a.y.oneMinus().div(w.y)))).mul(smoothstep(0.5, 0.2, max(w.x, w.y)).mul(0.8).add(0.2)), N = S.N, face = N.y.max(0).mul(0.62).add(abs(N.x).mul(0.2)).add(abs(N.z).mul(0.36)).add(0.08), own = S.holo.w, top = max(max(S.body.x, S.body.y), S.body.z).max(0.03), hue = mix(S.body.div(top), mix(S.color, S.accent, S.v), 0.55), tw = pow(sin(S.T.mul(own.mul(0.5).add(0.3)).add(own.mul(60))).mul(0.5).add(0.5), 8).mul(step(0.8, own)); S.C = hue.mul(face).mul(own.mul(0.5).add(0.75)).mul(S.ao.mul(0.5).add(0.5)).add(mix(hue, vec3(1), 0.4).mul(e).mul(0.55)).add(S.accent.mul(tw).mul(0.7)).add(S.light); S.A = float(1).mul(S.A.max(0.9)) },
  /** The plane of the bio scan: a bright line, and the light it leaves behind above it. */
  plane(S, { gain }) { const d = S.above.div(S.height), l = exp(abs(S.above).div(S.unit.mul(dpr)).mul(-0.7)), after = exp(d.mul(-9)).mul(0.35); add(S, S.accent.mul(l).mul(gain)); add(S, S.color.mul(after)) },
  core(S, { white }) { const f = pow(S.facing.max(1e-4), 1.25), t = lit(S); S.C = mix(mix(S.deep, S.color, smoothstep(0, 0.55, f)), S.accent.mul(1.15), smoothstep(0.55, 1, f.mul(0.72).add(t.mul(0.34))).mul(white)).mul(S.ao.mul(0.45).add(0.6)).mul(t.mul(0.35).add(0.8)); S.A = float(1) },
  smoke(S, { cover }) { const t = lit(S); S.C = S.deep.mul(pow(t.max(1e-4), 2).mul(2.2).add(0.4)).add(S.accent.mul(pow(sat(dot(S.n, normalize(vec3(-0.4, 0.6, 0.7)))), 14)).mul(0.1)); S.A = float(cover).add(S.rim.mul(0.15)) },
  /** Two rings of waves that cross, as from two places at once. */
  fringes(S, { waves, gain }) { const q = S.P.div(S.height), t = S.T.mul(0.12), a = sin(q.sub(vec3(0.22, 0.8, 0)).length().mul(waves * TAU / 2).sub(t.mul(TAU))), b = sin(q.sub(vec3(-0.22, 0.3, 0)).length().mul(waves * TAU / 2).add(t.mul(TAU))), k = pow(a.mul(b).mul(0.5).add(0.5).max(1e-4), 3), calm = smoothstep(0.6, 0.2, fwidth(q.length().mul(waves * 0.5))); add(S, S.color.mul(k).mul(gain).mul(calm).mul(lit(S).mul(0.8).add(0.2))) },
  refract(S, { bend, veil }) { const at = screenUV.add(vec2(S.n.x, S.n.y.negate()).mul(bend).mul(S.rim.mul(0.7).add(0.35))), c = 0.006, g = o => viewportSharedTexture(at.add(vec2(o, 0))).rgb; const back = vec3(g(c).x, g(0).y, g(-c).z); S.C = back.mul(mix(vec3(1), S.color, 0.25)).mul(S.rim.mul(-0.25).add(1)).add(S.deep.mul(veil).mul(lit(S))); S.A = float(1) },
}
