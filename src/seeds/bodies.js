// Sixteen kinds of seed, each a way of getting about: on the wind, in fur, down a current, into the soil, through a fire.
// A body is (s) => void and draws in seed units; s carries the mesh, the parent's colours, its likeness and how rare it is (see grow.js).
import { add, cells, clamp, collar, cross, crystal, dot, face, FINISH, frame, fuzz, gem, halo, hex, hoop, len, lerp3, mad, metal, miniature, mix, mul, noise, norm, path, RELIEF, rotate, shades, shell, smooth, sub, surface, TAU, tube, tune, turned } from './kit.js'

const egg = (r, h, fat = 0.42) => v => { const a = Math.PI * v, k = Math.sin(a) ** 0.92; return [r * k * (1 + (fat - v) * 0.35), -Math.cos(a) * h] }
const nut = (r, h, tip = 0.25) => v => { const a = Math.PI * v, k = Math.sin(a); return [r * k ** 0.8 * (1 - 0.18 * v), -Math.cos(a) * h + tip * smooth(0.86, 1, v)] }
const pick = (r, names) => RELIEF[r.pick(names)](r)
const white = [1, 1, 1]

export const BODIES = {
  // ---- on the wind
  samara(s) {
    const { m, r, pal } = s, n = s.lite ? 2 : r.pick([1, 2, 2, 3]), long = r.range(2.5, 3.3), wide = r.range(0.75, 1.05), open = n === 1 ? r.range(-0.25, 0.25) : r.range(0.32, 0.62), veins = r.int(11, 17), hook = r.range(0.2, 0.55), sweep = r.range(-0.3, 0.3)
    s.hull(); shell(s, { shape: nut(0.55, 0.6, 0), flat: n === 1 ? 0.55 : 0.8, relief: pick(r, ['brain', 'ribs', 'plates', 'pits']), tint: shades(s, { mid: pal.stem, to: pal.top }), veins: 0.8, seal: { y: 0, w: 0.4, h: 0.44 }, nu: 110, nv: 70 })
    s.loose()
    for (let i = 0; i < n; i++) {
      const ph = r.next(), side = n === 1 ? 1 : i ? -1 : 1, yaw = n === 3 ? i / 3 * TAU + Math.PI / 6 : 0, lean = n === 3 ? open * 0.85 : open * side, turnY = p => [p[0] * Math.cos(yaw) + p[2] * Math.sin(yaw), p[1], p[2] * Math.cos(yaw) - p[0] * Math.sin(yaw)]
      // The wing: a stout leading edge that bends back, and a blade that widens behind it.
      const spine = t => { const a = lean + side * hook * t * t, q = 0.42 + long * t; return [Math.sin(a) * q * 0.95, Math.cos(a) * q * 0.86 + 0.1, Math.sin(t * 3 + sweep) * 0.12 * t] }
      const width = t => wide * smooth(-0.08, 0.5, t) * Math.sqrt(Math.max(0, 1 - smooth(0.62, 1.0, t) ** 2.2)) * (0.92 + 0.08 * Math.sin(t * 21)) + 0.03
      const back = t => { const a = spine(Math.min(1, t + 0.01)), b = spine(t - 0.01), d = norm(sub(a, b)); return norm([d[1] * -side, -d[0] * -side - 0.35, 0]) }
      const at = (u, t) => { const p = spine(t), b = back(t), w = width(t) * u; return turnY([p[0] + b[0] * w, p[1] + b[1] * w, p[2] + Math.sin(u * 2.4 + t * 5) * 0.1 * u + Math.cos(t * veins * 2.6 - u * 5) * 0.02 * u]) }
      const vein = (u, t) => { const x = t * veins - u * u * 2.6 - u * 1.2, a = Math.abs(x - Math.round(x)), cross = Math.abs(((u * 7 + Math.round(x) * 0.37) % 1) - 0.5); return Math.max(smooth(0.16 - u * 0.05, 0.02, a), smooth(0.06, 0.01, cross) * 0.55 * smooth(0.25, 0.5, u)) }
      surface(m, s.k(34), s.k(110), (u, t) => at(u, t), { glass: true, paint: (u, t) => { const w = vein(u, t), e = smooth(0.86, 1, u); m.ink(lerp3(lerp3(pal.disc, pal.rim, u), pal.tip, w * 0.6 + e * 0.5)).skin(mix(0.92, 0.45, Math.max(w, e)), 1, 0.75).glow(lerp3(pal.glow, pal.glow2, t), clamp((w * 0.6 + e * 0.5) * (0.5 + 0.5 * s.lit)) * (0.35 + 0.65 * t)).flex(0.05 * t, t, ph) } })
      if (!s.lite) tube(m, path(s.k(36), t => turnY(spine(t * 0.97))), { radius: t => 0.085 * (1 - t) ** 0.7 + 0.018, sides: s.sides(8), cap: 'round', paint: t => m.ink(lerp3(pal.stem, pal.rim, t)).skin(0.3, 0.9, 0.3).glow(pal.glow, 0.15 + 0.5 * t * s.lit).flex(0.05 * t, t, ph) })
    }
    collar(s, { o: [0, 0.5, 0], r: 0.27, thick: 0.075, stones: 0.085 }); halo(s, 1.35, 0.1)
  },
  parachute(s) {
    const { m, r, pal } = s, bristles = r.int(46, 72), neck = r.range(1.0, 1.7), fan = r.range(1.15, 1.65), droop = r.range(-0.15, 0.5), veil = !s.lite && r.chance(0.4), feather = !veil && r.chance(0.6), tiers = r.chance(0.35) ? 2 : 1
    s.hull(); shell(s, { shape: v => { const a = Math.sin(Math.PI * v) ** 0.75; return [0.52 * a * (0.55 + 0.75 * v * (1.5 - v)), v * 2 - 1.5] }, relief: pick(r, ['ribs', 'flutes', 'scales']), tint: shades(s), veins: 0.8, seal: { y: -0.35, w: 0.3, h: 0.44 }, nu: 110, nv: 90 })
    const n = s.lite ? 11 : veil ? 22 : s.count(bristles)
    s.loose(); collar(s, { o: [0, 0.42, 0], r: 0.2, thick: 0.065, stones: 0.08 })
    const top = [0.06, 0.4 + neck, 0], stalk = t => [0.06 * t + Math.sin(t * 4) * 0.05, 0.4 + neck * t, Math.cos(t * 3) * 0.05 - 0.05]
    tube(m, path(s.k(16), stalk), { radius: t => 0.05 - 0.018 * t + 0.05 * smooth(0.9, 1, t), sides: s.sides(8), paint: t => m.ink(lerp3(pal.top, pal.rim, t)).skin(0.5, 0.7).glow(pal.glow, t * 0.6 * s.lit).flex(0.03 * t, t) })
    if (!s.lite) m.ink(pal.tip).skin(0.7, 0.9, 0.2).glow(pal.glow, 0.9), turned(m, add(top, [0, -0.02, 0]), [0, 1, 0], 0.12, [[0.6, 0], [1, 0.4], [0.7, 0.9], [0, 1.15]], { sides: s.sides(12) })
    if (veil) { const w = r.int(9, 14), ph = r.next(); surface(m, s.k(110), s.k(30), (u, v) => { const a = u * TAU, e = v * 1.42, sc = 1 + 0.07 * Math.cos(a * w) * v * v, R = fan * 1.02; return [Math.cos(a) * Math.sin(e) * R * sc + top[0], top[1] + 0.18 + (Math.cos(e) * 0.72 - 0.06 * Math.cos(a * w) * v * v) * R * 0.95, Math.sin(a) * Math.sin(e) * R * sc] }, { loop: true, glass: true, paint: (u, v) => { const x = Math.abs(((u * w) % 1 + 1) % 1 - 0.5) * 2, rib = smooth(0.86, 1, x), ring = smooth(0.12, 0.02, Math.abs(v * 5 - Math.round(v * 5))) * 0.4, hem = smooth(0.93, 1, v); m.ink(lerp3(lerp3(pal.disc, pal.rim, v), pal.tip, rib * 0.7)).skin(mix(0.93, 0.5, Math.max(rib, hem)), 1, 0.7).glow(lerp3(pal.glow2, pal.glow, v), (0.05 + Math.max(rib * 0.6, ring, hem) * 0.8) * s.lit).flex(0.12 * v, v, ph) } }) }
    for (let k = 0; k < tiers; k++) for (let i = 0; i < n / tiers; i++) {
      const c = veil ? 0.17 : 1 - (i + 0.5) / (n / tiers) * (0.86 - k * 0.2), el = Math.acos(clamp(c, -1, 1)), az = i * 2.39996 + k, dir = [Math.sin(el) * Math.cos(az), Math.cos(el) * 0.8 + 0.12, Math.sin(el) * Math.sin(az)], l = fan * r.range(0.9, 1.06) * (1 - k * 0.35), ph = r.next(), o = add(top, [0, k * -0.25, 0])
      const at = t => add(o, add(mul(dir, l * t), [0, (0.25 - droop * t) * t * t * l * 0.7, 0])), hue = pal.threadAt(0.4 + 0.5 * r.next()), tint = lerp3(pal.disc, hue, 0.7)
      tube(m, path(s.lite ? 1 : s.k(9), at), { radius: t => (s.lite ? 0.03 : 0.013) * (1 - t * 0.55), sides: 3, cap: 'none', paint: t => m.ink(lerp3(pal.top, tint, t)).skin(0.85, 0.7, 0.4).glow(lerp3(pal.glow2, pal.glow, t), (0.12 + 0.75 * t * t) * s.lit).flex(0.2 * t, t, ph) })
      if (s.lite) continue
      if (feather) { m.thin(); for (let j = 0; j < s.count(12); j++) { const t = 0.34 + 0.62 * j / 12, p = at(t), y = norm(sub(at(t + 0.02), p)), x = norm(cross(y, dir[1] > 0.95 ? [1, 0, 0] : [0, 1, 0])), q = (j % 2 ? 1 : -1), b = add(mul(x, q * 0.13), mul(y, 0.12)), w = mul(y, 0.013), e = m.n; m.ink(tint).skin(0.9, 0.6, 0.5).glow(pal.glow, 0.3 * s.lit).flex(0.2 * t, t, ph); const z = cross(x, y); m.v(...sub(p, w), ...z); m.v(...add(p, w), ...z); m.ink(pal.tip).glow(pal.glow, 0.7 * s.lit); m.v(...add(p, b), ...z); m.tri(e, e + 1, e + 2) } m.thin(false) }
      m.ink(pal.tip).skin(0.8, 0.9, 0.3).glow(pal.glow, 1).flex(0.2, 1, ph); turned(m, at(1), dir, 0.026 * r.range(0.8, 1.6), [[0, 0], [0.9, 0.5], [0.8, 1.3], [0, 1.9]], { sides: 5 })
    }
    halo(s, 1.2, -0.45)
  },
  // ---- in fur and feather
  burr(s) {
    const { m, r, pal } = s, n = s.lite ? 26 : s.count(r.int(70, 120)), long = r.range(0.38, 0.75), barb = r.range(2.1, 3.4), twin = r.chance(0.35), tall = r.range(0.85, 1.25)
    s.hull(); shell(s, { shape: egg(0.86, 0.86 * tall), relief: pick(r, ['plates', 'pits', 'scales']), tint: shades(s, { dark: 0.55, to: pal.top }), finish: FINISH.horn, veins: 0.85, seal: { y: 0.02, w: 0.42, h: 0.48 }, nu: 130, nv: 90 })
    s.loose()
    for (let i = 0; i < n; i++) {
      const c = 1 - 2 * (i + 0.5) / n, el = Math.sqrt(1 - c * c), az = i * 2.39996 + 0.4, d = [el * Math.cos(az), c, el * Math.sin(az)]; if (!s.lite && (Math.hypot(d[0], (d[1] - 0.02) * 0.95) < 0.66 && d[2] > 0) || d[1] > 0.88) continue // keep clear of the likeness and the collar
      const p = [d[0] * 0.84, d[1] * 0.84 * tall, d[2] * 0.84], L = long * r.range(0.8, 1.2), side = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), ph = r.next()
      if (s.lite) { m.ink(pal.rim).skin(0.4, 0.8).glow(pal.glow, 0.4); turned(m, p, d, L, [[0.13, 0], [0, 1]], { sides: 3 }); continue }
      for (const w of twin ? [-1, 1] : [1]) { // out straight, then over into a hook
        const at = t => { const a = Math.max(0, t - 0.55) / 0.45 * barb, R = L * 0.17; return t <= 0.55 ? mad(p, d, L * t / 0.55) : add(mad(p, d, L + Math.sin(a) * R), mul(side, w * (1 - Math.cos(a)) * R)) }
        tube(m, path(s.k(12), at), { radius: t => L * (0.075 * (1 - t) ** 0.8 + 0.055 * smooth(0.12, 0, t) + 0.006), sides: s.sides(6), cap: 'point', paint: t => m.ink(lerp3(lerp3(pal.stem, pal.top, t * 2), pal.tip, smooth(0.35, 0.9, t))).skin(0.35, 0.95, 0.2).glow(pal.glow, smooth(0.5, 1, t) * 0.85 * s.lit).flex(0.012 * t, t, ph) })
      }
    }
    collar(s, { o: [0, 0.8 * tall, 0], r: 0.27, thick: 0.07, stones: 0.1 }); halo(s, 1.55)
  },
  // ---- by itself
  clockwork(s) {
    const { m, r, pal } = s, bars = r.int(4, 6), R = 0.95, H = r.range(1.0, 1.3), brass = lerp3(lerp3(pal.disc, hex('#c98a2e'), 0.55), [0, 0, 0], 0.12), dark = lerp3(lerp3(pal.base, pal.stem, 0.5), hex('#1a1310'), 0.25), gears = s.lite ? 1 : r.int(3, 4)
    const cap = (lo, up) => shell(s, { shape: v => { const a = Math.PI * v, q = Math.sin(a) ** 0.8 * R * 0.93, y = -Math.cos(a) * H; return up ? [q, mix(H * 0.42, H, v) + 0 * y].map((x, i) => i ? H * 0.42 + v * H * 0.58 : R * 0.93 * Math.cos(v * Math.PI / 2) ** 0.7) : [R * 0.93 * Math.sin(v * Math.PI / 2) ** 0.7, -H + v * H * 0.58] }, relief: s.capRelief ??= pick(r, ['ribs', 'scales', 'plates']), tint: (v, t) => lerp3(lerp3(dark, brass, clamp(0.3 + t * 0.7)), pal.rim, Math.max(0, t) * 0.25), finish: FINISH.metal, veins: 0.5, nu: 90, nv: 30, mark: false, ao: 0.8 })
    s.hull(); cap(0, false); cap(0, true); s.loose()
    for (const y of [-0.42 * H, 0.42 * H]) { m.ink(brass).skin(...FINISH.metal).glow(); hoop(m, s.k(48, 7), s.sides(8), a => [Math.cos(a) * R * 0.95, y, Math.sin(a) * R * 0.95], 0.075) ; if (!s.lite) for (let i = 0; i < bars * 4; i++) { const a = i / bars / 4 * TAU; m.ink(pal.rim).skin(...FINISH.metal); turned(m, [Math.cos(a) * R * 1.02, y, Math.sin(a) * R * 1.02], [Math.cos(a), 0, Math.sin(a)], 0.035, [[1, 0], [0.8, 0.7], [0, 1]], { sides: 6 }) } }
    for (let i = 0; i < bars; i++) { const a = (i + 0.5) / bars * TAU + 0.3; m.ink(brass).skin(...FINISH.metal).glow(); tube(m, path(s.k(14, 2), t => { const y = (t - 0.5) * 0.84 * H, q = R * (0.97 + 0.12 * Math.sin(Math.PI * t)), b = a + Math.sin(t * Math.PI * 2) * 0.12; return [Math.cos(b) * q, y, Math.sin(b) * q] }), { radius: t => 0.05 + 0.03 * Math.abs(t - 0.5), sides: s.sides(6), cap: 'none' }) }
    // The works: wheels on one arbor, a spring of light, and the parent in the middle of it.
    m.ink(pal.tip).skin(0.6, 1, 0.3).glow(pal.glow, 0.95); turned(m, [0, -0.45 * H, 0], [0, 1, 0], 1, [[0.07, 0], [0.05, 0.1], [0.05, 0.38 * H], [0.07, 0.42 * H]], { sides: s.sides(8) })
    for (let g = 0; g < gears; g++) {
      const from = m.n, y = mix(-0.34, -0.04, gears === 1 ? 0.5 : g / (gears - 1)) * H, q = R * (0.72 - 0.16 * ((g * 2) % 3) / 2), teeth = s.lite ? 6 : r.int(14, 24), sp = r.int(4, 6), th = 0.04, tone = [pal.rim, brass, pal.top, pal.disc][g % 4]; m.ink(tone).skin(...FINISH.metal).glow()
      const rim = a => q * (1 + (s.lite ? 0 : 0.09) * smooth(-0.2, 0.25, Math.sin(a * teeth)))
      for (const up of [1, -1]) surface(m, s.k(teeth * 6, 8), 1, (u, v) => { const a = u * TAU, w = v ? rim(a) : q * 0.72; return [Math.cos(a) * w, y + th * up, Math.sin(a) * w] }, { loop: true, flip: up < 0 ? false : true })
      if (!s.lite) { surface(m, s.k(teeth * 6), 1, (u, v) => { const a = u * TAU, w = rim(a); return [Math.cos(a) * w, y + th * (v * 2 - 1), Math.sin(a) * w] }, { loop: true, paint: () => m.glow(pal.glow, 0.25) }); m.glow(); surface(m, s.k(40), 1, (u, v) => { const a = u * TAU, w = q * 0.72; return [Math.cos(a) * w, y + th * (v * 2 - 1), Math.sin(a) * w] }, { loop: true, flip: true, paint: () => m.glow(pal.glow, 0.6) }); m.glow()
        for (let i = 0; i < sp; i++) { const a = i / sp * TAU; tube(m, path(s.k(8), t => { const w = q * (0.08 + 0.66 * t), b = a + Math.sin(t * 3) * 0.2; return [Math.cos(b) * w, y, Math.sin(b) * w] }), { radius: () => 0.036, sides: 5, cap: 'none' }) }
        m.ink(TINT(pal)).skin(0.6, 1, 0.2).glow(pal.glow2, 0.9); turned(m, [0, y - 0.07, 0], [0, 1, 0], 0.14, [[0, 0], [1, 0.1], [1, 0.9], [0, 1]], { sides: s.sides(10) }) }
      s.move(from, { kind: 'tick', o: [0, 0, 0], y: [0, 1, 0], rate: (g % 2 ? -1 : 1) * 1.3, step: TAU / teeth })
    }
    miniature(s, [0, -0.02 * H, 0], 0.62 * H, { glow: 0.5, wide: R * 1.25 })
    if (!s.lite) { // the key
      const from = m.n; metal(s); tube(m, [[0, H * 0.95, 0], [0, H * 1.28, 0]], { radius: () => 0.05, sides: 8 }); for (const q of [-1, 1]) hoop(m, s.k(28), 7, a => [q * 0.2 + Math.cos(a) * 0.19, H * 1.4 + Math.sin(a) * 0.15, 0], 0.045); s.move(from, { kind: 'turn', o: [0, 0, 0], y: [0, 1, 0], rate: 0.7 })
    }
    collar(s, { o: [0, H * 0.93, 0], r: 0.27, thick: 0.07, stones: 0.09 }); halo(s, 1.45)
  },
  egg(s) {
    const { m, r, pal } = s, form = r.weighted({ egg: 3, gourd: 2, point: 2, squat: 2 }), hold = r.weighted({ claws: 3, cords: 2.5, scales: 2 }), curled = r.chance(0.55), H = { egg: 1.32, gourd: 1.35, point: 1.5, squat: 0.92 }[form] * r.range(0.93, 1.1), cupTo = r.range(0.32, 0.46), fingers = r.int(5, 9), ph = r.range(0, 9), warm = lerp3(pal.disc, pal.glow, 0.3), deep = hold === 'claws' ? 0.13 : 0.02
    s.hull(); // clear skin over the thing inside, held in a leathery cup whose veins climb it
    const round = egg(form === 'squat' ? 1.12 : 0.95, H, form === 'point' ? 0.3 : 0.42), shape = v => { const [q, y] = round(v); return form === 'gourd' ? [q * (1 - 0.34 * Math.exp(-(((v - 0.66) / 0.09) ** 2)) - 0.12 * smooth(0.6, 0.8, v)), y] : form === 'point' ? [q * (1 - 0.35 * smooth(0.5, 0.95, v)), y] : [q, y] }, edge = a => cupTo + deep * Math.sin(a * fingers + ph) + deep * 0.4 * Math.sin(a * fingers * 2.7 + 1)
    const lace = (a, v) => { const x = a * fingers / TAU + Math.sin(v * 9 + a) * 0.13, w = Math.abs(x - Math.floor(x) - 0.5), up = smooth(1, 0.3, v); return Math.max(smooth(0.09 * up + 0.015, 0, w), smooth(0.05, 0.0, Math.abs(noise(Math.cos(a) * 3, v * 7, Math.sin(a) * 3))) * 0.6 * up) }
    shell(s, { shape, glass: true, mark: false, tint: (v, t, p) => { const w = lace(Math.atan2(p[2], p[0]), v); return lerp3(lerp3(warm, pal.rim, v), pal.stem, w) }, finish: [0.86, 1, 0.35], nu: 90, nv: 64 })
    if (!s.lite) { const b = m.n; surface(m, s.k(96), s.k(30), (u, v) => { const a = u * TAU, t = v * edge(a), [q, y] = shape(t), n = 1.035 + 0.05 * Math.sin(Math.PI * v) + 0.03 * noise(Math.cos(a) * 5, t * 14, Math.sin(a) * 5); return [Math.cos(a) * q * n, y * n, Math.sin(a) * q * n] }, { loop: true, paint: (u, v) => { const w = Math.abs(noise(u * 0 + Math.cos(u * TAU) * 6, v * 4, Math.sin(u * TAU) * 6)); m.ink(lerp3(lerp3(pal.base, pal.stem, v), pal.top, smooth(0.8, 1, v))).skin(0.35, 0.85, 0.15).glow(pal.glow, (smooth(0.07, 0, w) * 0.6 + smooth(0.93, 1, v) * 0.7) * s.lit) } }) ; void b }
    else { m.ink(pal.stem).skin(0.3, 0.8); turned(m, [0, -H * 1.02, 0], [0, 1, 0], 1, [[0, 0], [0.8, 0.3], [0.98, 0.8]], { sides: 7 }) }
    const onShell = (a, v, k) => { const [q, y] = shape(v); return [Math.cos(a) * q * k, y * (1 + (k - 1) * 0.5), Math.sin(a) * q * k] }
    if (!s.lite && hold === 'cords') for (const q of [1, -1]) for (let i = 0; i < fingers; i++) tube(m, path(s.k(44), t => onShell(i / fingers * TAU + q * t * 2.6 + ph, mix(0.12, 0.93, t), 1.03)), { radius: t => 0.05 * (1 - t * 0.45), sides: s.sides(6), cap: 'none', paint: (t, a) => m.ink(lerp3(lerp3(pal.base, pal.stem, 0.6), pal.top, t)).skin(0.35, 0.85, 0.15).glow(pal.glow, 0.5 * smooth(0.7, 1, Math.cos(a)) * s.lit) })
    if (!s.lite && hold === 'scales') for (let j = 0; j < 4; j++) for (let i = 0; i < fingers + 2; i++) { const a = (i + (j % 2) / 2) / (fingers + 2) * TAU + ph, v0 = 0.16 + j * 0.085, w = Math.PI / (fingers + 2) * 1.08; surface(m, s.k(7), s.k(10), (u, v) => { const x = (u - 0.5) * 2, k = Math.sqrt(Math.max(0, 1 - v * v)); return onShell(a + x * w * (k * 0.98 + 0.02), v0 + v * 0.17, 1.045 + 0.05 * v + 0.05 * (1 - x * x) * (1 - v)) }, { paint: (u, v) => { const e = smooth(0.7, 1, v); m.ink(lerp3(lerp3(pal.base, pal.stem, 0.35 + v * 0.65), pal.rim, e * 0.7)).skin(...FINISH.lacquer).glow(pal.glow, e * 0.55 * s.lit) } }) }
    // Something curled round itself: a tail, a spine of lights, and the parent's crown for a head.
    const from = m.n, C = t => { const a = -2.2 + t * 4.6, q = 0.52 - 0.12 * t; return [Math.cos(a) * q * 0.9, Math.sin(a) * q * 1.15 - 0.12, Math.sin(t * 5) * 0.12] }
    if (curled || s.lite) { m.skin(0.7, 0.8, 0.1); tube(m, path(s.k(34, 6), C), { radius: t => 0.03 + 0.17 * Math.sin(Math.PI * clamp(t * 0.8 + 0.08)) ** 1.4, sides: s.sides(12), paint: (t, a) => { const rib = 0.5 + 0.5 * Math.sin(t * 60); m.ink(lerp3(lerp3(pal.top, pal.disc, t), pal.tip, rib * 0.35)).glow(pal.glow2, (0.25 + 0.5 * rib * smooth(0.6, 1, Math.cos(a))) * s.lit) } })
    if (!s.lite) for (let i = 0; i < 9; i++) { const t = 0.12 + i * 0.085, p = C(t), o = norm([p[0], p[1] + 0.12, 0]); m.ink(white).skin(0.6, 1).glow(pal.glow, 1); turned(m, mad(p, o, 0.12), o, 0.035, [[0.8, 0], [1, 0.6], [0, 1.6]], { sides: 6 }) } }
    if (!s.lite) { m.ink(pal.glow2).glow(pal.glow2, 1).skin(0.8, 0.9); turned(m, [0.02, -0.3, 0], [0, 1, 0], 0.13, [[0, 0], [0.8, 0.4], [1, 1], [0.6, 1.6], [0, 2]], { sides: 12 }) }
    s.embryo(from); curled ? miniature(s, [0, -0.55, 0], 1.25 * H / 1.32, { glow: 0.45, wide: 0.95, curl: 0.5 }) : miniature(s, [0, -H * 0.62, 0], H * 1.3, { glow: 0.45, wide: 1.15 }); s.move(from, { kind: 'stir', o: [0, -0.1, 0], y: [0, 0, 1], rate: r.range(0.7, 1.3) })
    s.loose(); collar(s, { o: [0, H * (form === 'point' ? 0.985 : 0.965), 0], r: form === 'point' ? 0.17 : 0.24, thick: 0.065, stones: 0.09 }); halo(s, 1.4)
  },
  // ---- by rolling, through stone and shell
  geode(s) {
    const { m, r, pal } = s, d = norm([r.range(-0.12, 0.2), r.range(0.15, 0.4), 1]), F = frame([0, 0, 0], d, [0, 1, 0]), lip = r.range(0.95, 1.15), R = 1, o = r.range(0, 60), bands = r.int(4, 7), tint = r.chance(0.5) ? pal.disc : tune(pal.glow, -0.05, 1)
    const at = (a, el, q) => { const x = Math.sin(el) * Math.cos(a) * q, z = Math.sin(el) * Math.sin(a) * q, y = Math.cos(el) * q; return [0, 1, 2].map(i => F.x[i] * x + F.y[i] * y + F.z[i] * z) }, bump = p => { const [a, b] = cells(p[0] * 2.3 + o, p[1] * 2.3, p[2] * 2.3); return 1 + 0.07 * smooth(0, 0.35, b - a) + 0.09 * noise(p[0] * 1.6 + o, p[1] * 1.6, p[2] * 1.6) + 0.025 * noise(p[0] * 9, p[1] * 9, p[2] * 9) }, wall = a => lip + 0.1 * Math.sin(a * 2 + o) + 0.05 * Math.sin(a * 5 + o * 2)
    const outer = (a, v) => { const p = at(a, mix(Math.PI, wall(a), v), 1); return mul(p, R * bump(p)) }, seam = p => { const [a, b] = cells(p[0] * 2.3 + o, p[1] * 2.3, p[2] * 2.3); return smooth(0.09, 0.01, b - a) }
    s.hull(); surface(m, s.k(120, 10), s.k(80, 5), (u, v) => outer(u * TAU, v), { loop: true, paint: (u, v, p) => { const q = norm(p), g = seam(q), t = noise(q[0] * 7 + o, q[1] * 7, q[2] * 7); m.ink(s.ctx.mark(lerp3(lerp3(lerp3(pal.base, hex('#241f1d'), 0.4), pal.stem, 0.45 + t * 0.5), pal.top, smooth(0.8, 1, v) * 0.4), s.metres(p), v), 1 - g * 0.5).skin(0.05, 0.32 + 0.3 * smooth(0.1, 0.4, t), 0).glow(pal.glow, g * 0.8 * s.lit).flex(0, v) } })
    // The polished rim: agate, band on band, then the hollow full of crystals.
    const inner = (a, t) => { const e = outer(a, 1), c = mul(add(e, mul(d, -dot(e, d))), 1), q = add(mul(c, mix(1, 0.66, t)), mul(d, dot(e, d) - 0.05 * t + 0.03 * Math.sin(Math.PI * t))); return q }
    surface(m, s.k(110, 10), s.k(22, 1), (u, v) => inner(u * TAU, v), { loop: true, paint: (u, v) => { const w = v * bands + 0.35 * Math.sin(u * TAU * 3 + o), k = Math.abs(w - Math.round(w)) * 2, i = ((Math.round(w) % 3) + 3) % 3; m.ink(lerp3([pal.rim, tint, pal.top][i], white, smooth(0.35, 0.05, k) * 0.6)).skin(0.5, 1, 0.12).glow(pal.glow, (smooth(0.2, 0, k) * 0.4 + smooth(0.9, 1, v) * 0.6) * s.lit) } })
    const pit = (a, v) => { const e = inner(a, 1), h = dot(e, d), c = add(e, mul(d, -h)); return add(mul(c, Math.cos(v * Math.PI / 2) ** 0.6), mul(d, h - 0.98 * Math.sin(v * Math.PI / 2))) }
    surface(m, s.k(60, 8), s.k(20, 2), (u, v) => pit(u * TAU, v), { loop: true, paint: (u, v) => m.ink(mul(tint, 0.6)).skin(0.4, 0.9, 0.2).glow(pal.glow, (0.25 + 0.35 * v) * s.lit) })
    s.loose(); const n = s.lite ? 5 : s.count(76), C = mul(d, 0.42)
    for (let i = 0; i < n; i++) { const v = s.lite ? 0.2 : 0.05 + 0.8 * ((i * 0.618) % 1), a = i * 2.39996, p = pit(a, v), to = norm(add(sub(C, p), mul(r.dir(), 0.4))), L = r.range(0.2, 0.42) * (1 - v * 0.35), pale = r.next(); m.ink(lerp3(tint, white, 0.15 + pale * 0.45)).skin(0.75, 1, 0.3); crystal(m, mad(p, to, -0.04), to, L * r.range(0.2, 0.3), L, { sides: s.lite ? 3 : 6, slant: r.range(-0.4, 0.4), paint: w => { for (let j = w - 4; j < m.n; j++) { m.glowA[j * 4] = pal.glow[0]; m.glowA[j * 4 + 1] = pal.glow[1]; m.glowA[j * 4 + 2] = pal.glow[2]; m.glowA[j * 4 + 3] = 0.18 + 0.3 * pale } } }) }
    miniature(s, add(mul(d, 0.12), [0, -0.5, 0]), 1.0, { glow: 0.6, wide: 0.85 })
    collar(s, { o: [0, 1.0, -0.12], y: [0, 1, -0.15], r: 0.27, thick: 0.075, stones: 0.1 }); halo(s, 1.45)
  },
  // ---- by water
  bladder(s) {
    const { m, r, pal } = s, ribs = r.int(6, 11), H = r.range(0.72, 1.45), pear = r.range(0, 0.5), more = s.lite ? 0 : r.int(2, 5), tails = s.lite ? 3 : r.int(4, 7), skinC = lerp3(pal.disc, pal.rim, 0.4)
    const bubble = (R, h, o, k, n) => shell(s, { shape: v => { const a = Math.PI * v; return [R * Math.sin(a) ** 0.95 * (0.92 + 0.2 * v) * (1 - pear * smooth(0.55, 0.0, v)), -Math.cos(a) * h] }, at: o, glass: true, mark: false, relief: (a, v) => { const c = Math.abs(Math.cos(a * n / 2)); return [0.07 * (Math.sqrt(c) - 0.6) * Math.sin(Math.PI * v), smooth(0.12, 0.02, c), 0] }, veins: 0.9, tint: (v, t) => lerp3(skinC, pal.glow, 0.15 + 0.3 * v), finish: [0.93, 1, 0.55], nu: k, nv: k * 0.6 })
    const keel = [0, -H - 0.55, 0]
    s.hull(); shell(s, { shape: nut(0.42, 0.55, 0), at: keel, relief: pick(r, ['scales', 'brain', 'ribs', 'plates']), tint: shades(s, { dark: 0.5 }), veins: 0.8, nu: 90, nv: 60 }); bubble(1.05, H, [0, 0.15, 0], 110, ribs)
    s.loose(); collar(s, { o: [0, -H + 0.02, 0], r: 0.3, thick: 0.085, stones: 0.095 })
    miniature(s, [0, -H * 0.72, 0], H * 1.5, { glow: 0.5, wide: 1.35 })
    for (let i = 0; i < more; i++) { const a = i / more * TAU + r.range(0, 1), q = r.range(0.16, 0.34), p = [Math.cos(a) * (0.42 + q * 0.7), -H * 0.92 - r.range(0, 0.35), Math.sin(a) * (0.42 + q * 0.7)]; bubble(q, q * 1.15, p, 34, 5); m.ink(pal.tip).skin(0.6, 1).glow(pal.glow, 1); turned(m, add(p, [0, -q * 0.4, 0]), [0, 1, 0], q * 0.28, [[0, 0], [1, 0.8], [0, 2]], { sides: 7 }) }
    for (let i = 0; i < tails; i++) { const a = i / tails * TAU + 0.3, L = r.range(1.0, 1.9), ph = r.next(), at = t => [Math.cos(a) * (0.16 + 0.14 * t) + Math.sin(t * 7 + i) * 0.1 * t, keel[1] - 0.42 - L * t, Math.sin(a) * (0.16 + 0.14 * t) + Math.cos(t * 6 + i) * 0.1 * t]
      tube(m, path(s.k(22, 2), at), { radius: t => 0.045 * (1 - t) + 0.008, sides: s.sides(6), cap: 'round', section: s.lite ? undefined : (q, t) => 1 + 0.5 * Math.max(0, Math.sin(t * 44)), paint: t => m.ink(pal.threadAt(t)).skin(0.7, 0.8, 0.2).glow(pal.glow, (0.15 + 0.7 * t) * s.lit).flex(0.22 * t, t, ph) }) }
    halo(s, 1.5, 0.1)
  },
  // ---- into the ground
  drill(s) {
    const { m, r, pal } = s, turns = r.range(2.6, 4.2), starts = r.pick([1, 2, 2, 3]), long = r.range(1.5, 2.5), wide = r.range(0.55, 0.85), coil = r.range(2.2, 4), tall = r.range(1.5, 2.2), sg = r.sign()
    s.hull(); shell(s, { shape: v => [wide * Math.sin(Math.min(1, v * 1.12) * Math.PI / 2) ** 0.8 * Math.sqrt(Math.max(0, 1 - smooth(0.86, 1.0, v) ** 2)) + 0.002, (v - 1) * long], nu: 90, nv: 150, veins: 0.9, finish: FINISH.metal,
      relief: (a, v) => { const x = (a * sg * starts / TAU + v * turns * starts), f = x - Math.floor(x), k = smooth(0, 0.08, v) * smooth(1, 0.88, v), w = f < 0.2 ? 1 - f / 0.2 : (f - 0.2) / 0.8; return [k * (0.32 * w ** 1.7 - 0.1), smooth(0.11, 0.02, Math.abs(f - 0.2)) * k, w * 1.3 - 0.6] }, tint: shades(s, { dark: 0.2, mid: pal.top, lift: 0.75 }) })
    s.loose(); collar(s, { o: [0, 0.02, 0], r: 0.36, thick: 0.1, stones: 0.11 })
    if (!s.lite) { m.ink(pal.stem).skin(...FINISH.lacquer).glow(); turned(m, [0, -0.03, 0], [0, 1, 0], 1, [[0.36, 0], [0.33, 0.12], [0.16, 0.22], [0.1, 0.3]], { sides: s.sides(20) }) }
    // The awn: a spring that winds and unwinds with the damp, then a plume to catch the wind.
    const ph = r.next(), helix = t => { const e = smooth(0, 0.1, t) * smooth(1, 0.82, t), a = t * coil * TAU * sg; return [Math.cos(a) * 0.27 * e, 0.24 + tall * t, Math.sin(a) * 0.27 * e] }, end = helix(1), bend = r.range(0.7, 1.4), plume = t => add(end, [Math.sin(t * bend) * 1.5 * t, Math.cos(t * bend) * 1.3 * t, 0.15 * Math.sin(t * 3)])
    miniature(s, [0, 0.2, 0], tall * 0.62, { glow: 0.6, wide: 0.42 })
    tube(m, path(s.k(110, 9), helix), { radius: t => 0.085 - 0.04 * t, sides: s.lite ? 3 : s.sides(8), flat: 0.6, cap: 'none', paint: (t, a) => m.ink(lerp3(pal.top, pal.rim, 0.5 + 0.5 * Math.cos(a))).skin(0.35, 0.95, 0.35).glow(pal.glow, 0.6 * smooth(0.6, 1, Math.cos(a)) * s.lit).flex(0.02 * t, t, ph) })
    tube(m, path(s.k(24, 2), plume), { radius: t => 0.045 * (1 - t) + 0.008, sides: s.lite ? 3 : 6, paint: t => m.ink(pal.rim).skin(0.5, 0.8).glow(pal.glow, 0.3 + 0.5 * t).flex(0.12 * t, t, ph) })
    if (!s.lite) { m.thin(); const N = s.count(64); for (let i = 0; i < N; i++) for (const q of [-1, 1]) { const t = (i + 0.5) / N, p = plume(t), y = norm(sub(plume(t + 0.01), p)), l = 0.42 * Math.sin(Math.PI * clamp(t * 0.86 + 0.1)) ** 0.7, x = norm(add(cross(y, [q * 0.35, 0, q]), mul(y, 0.75))), n = cross(y, x), b = m.n; m.ink(pal.disc).skin(0.9, 0.7, 0.5).glow(pal.glow, 0.15).flex(0.12 * t, t, ph); m.v(...mad(p, y, -0.014), ...n); m.v(...mad(p, y, 0.014), ...n); m.ink(pal.tip).glow(pal.glow, 0.75 * s.lit).flex(0.16 * t, t, ph); m.v(...add(mad(p, x, l), [0, -l * 0.2, 0]), ...n); m.tri(b, b + 1, b + 2) } m.thin(false) }
    halo(s, 1.15, -0.75)
  },
  // ---- by each other
  twins(s) {
    const { m, r, pal } = s, relief = pick(r, ['smooth', 'brain', 'pits', 'ribs']), curl = r.range(1.9, 2.4), from = m.n; s.hull()
    // Two commas that would close into one round if they ever touched.
    for (const q of [1, -1]) {
      const A = q > 0, lo = A ? pal.base : pal.top, hi = A ? pal.stem : pal.rim, spin = p => [p[0] * q, p[1] * q, p[2]], bend = (p, v) => { const a = -0.55 + v * curl, R = 0.62; return spin([Math.cos(a) * (R + p[0]) * 0.98 - 0.12, Math.sin(a) * (R + p[0]) + p[1] * 0 + 0.16, p[2]]) }
      shell(s, { shape: v => { const k = Math.sin(Math.PI * v ** 0.62) ** 0.8 * (1 - v * 0.55); return [0.5 * k, 0] }, relief: (a, v) => relief(a, v, [Math.cos(a), v * 2 - 1, Math.sin(a)]), bow: bend, tint: (v, t) => { const c = lerp3(lo, hi, smooth(0.1, 0.9, v)); return t > 0 ? lerp3(c, A ? pal.disc : white, t * 0.3) : mul(c, 1 + t * 0.6) }, finish: A ? FINISH.lacquer : FINISH.porcelain, veins: 0.7, nu: 70, nv: 90, light: A ? pal.glow : pal.glow2, mark: A })
      if (!s.lite) for (const f of [1, -1]) for (let i = 0; i < 6; i++) { const v = 0.1 + i * 0.115, e = bend([0, 0, 0], v), k = 0.5 * Math.sin(Math.PI * v ** 0.62) ** 0.8 * (1 - v * 0.55); m.ink(A ? pal.tip : pal.glow2).skin(0.7, 1, 0.3).glow(A ? pal.glow : pal.glow2, 1); gem(m, add(e, [0, 0, f * (k * 1.0 - 0.005)]), [0, 0, f], 0.075 * (1 - i * 0.12), 6, 0.5) }
    }
    s.loose()
    for (let i = 0; i < (s.lite ? 2 : 7); i++) { // what holds them: threads of light across the gap
      const t0 = i / 6, z = r.range(-0.24, 0.24), a = [-0.5 + t0 * 0.9, 0.26 - 0.5 * t0 + r.range(-0.1, 0.1), z], b = [a[0] * 0.3 + 0.1, a[1] - 0.35, z * 0.6], w = r.range(0.08, 0.2), n = r.int(2, 4)
      m.ink(white).skin(0.8, 1, 0.3); tube(m, path(s.k(18, 3), t => add(lerp3(a, b, t), [Math.sin(t * n * Math.PI) * w * 0.4, 0, Math.cos(t * n * Math.PI) * w * 0.5])), { radius: t => 0.013 + 0.01 * Math.sin(Math.PI * t), sides: 4, cap: 'none', paint: t => m.glow(lerp3(pal.glow, pal.glow2, t), 1) })
    }
    s.move(from, { kind: 'turn', o: [0, 0, 0], y: [0, 0, 1], rate: -0.35 }); miniature(s, [0.02, -0.34, 0.3], 0.72, { glow: 0.8, wide: 0.6 }); collar(s, { o: [0, 0, 0], y: [0, 0.0001, 1], r: 1.26, thick: 0.034, stones: 0.1 }); halo(s, 1.5)
  },
  // ---- through fire
  flame(s) {
    const { m, r, pal } = s, n = s.lite ? 5 : r.int(13, 19), hot = lerp3(pal.glow, hex('#ffd36a'), 0.4), low = lerp3(pal.glow2, hex('#ff3a0c'), 0.45), tall = r.range(1.7, 2.4), twist = r.range(0.7, 1.7) * r.sign(), crack = RELIEF.plates(r), coal = lerp3(pal.base, [0.012, 0.01, 0.012], 0.6)
    s.hull(); shell(s, { shape: egg(0.7, 0.86, 0.6), relief: (a, v, p) => crack(a, v, mul(p, 1.5)), tint: (v, t) => lerp3(coal, pal.stem, 0.1 + 0.2 * Math.max(0, t)), light: lerp3(hot, low, 0.35), finish: FINISH.stone, veins: 1.7, mark: false, nu: 130, nv: 90, seal: { y: -0.02, w: 0.4, h: 0.46 } })
    s.loose()
    for (let i = 0; i < n; i++) { // tongues that lick up over a coal, each curling over at its own height
      const ring = i % 3, a1 = i * 2.39996 % TAU, off = a1 - Math.PI / 2 + twist * 0.12, a0 = !s.lite && Math.abs(off) < 0.62 ? a1 + (off < 0 ? -0.62 : 0.62) : a1, // the likeness is left clear
         L = tall * [1, 0.7, 0.45][ring] * r.range(0.85, 1.15), W = [0.2, 0.17, 0.14][ring] * r.range(0.8, 1.25), ph = r.next(), lick = r.range(0.3, 0.8), out = [0.0, 0.14, 0.3][ring], flick = r.range(0.1, 0.4) * r.sign()
      const mid = t => { const y = -0.45 + L * t, q = (0.74 + out * 0.4) * Math.sqrt(Math.max(0.0, 1 - clamp((y + 0.05) / 1.25, -1, 1) ** 2)) * (1 - t * 0.2) + 0.1 + out * 0.6 * t + 0.12 * t * t + 0.07 * Math.sin(t * 7 + i) * t, a = a0 + twist * t * t + Math.sin(t * 5 + i) * lick * t * 0.35 + flick * smooth(0.65, 1, t); return [Math.cos(a) * q, y, Math.sin(a) * q, a] }
      surface(m, s.k(6, 2), s.k(34, 5), (u, t) => { const [x, y, z, a] = mid(t), w = W * (Math.sin(Math.PI * clamp(t ** 0.6)) ** 0.8 * (1 - t ** 3) + 0.006) * (u - 0.5) * 2, c = Math.abs(u - 0.5) * 2, b = a + t * 1.6 * flick * 3; return [x - Math.sin(b) * w - Math.cos(a) * 0.1 * c * c, y + 0.06 * c * c, z + Math.cos(b) * w - Math.sin(a) * 0.1 * c * c] }, { thin: true, paint: (u, t) => { const c = Math.abs(u - 0.5) * 2, k = clamp(t * 0.85 + c * 0.35); m.ink(lerp3(lerp3(hot, white, 0.3), low, smooth(0.15, 0.8, k))).skin(0.95, 0.5, 0.1).glow(lerp3(hot, low, smooth(0.1, 0.7, k)), clamp(0.85 - k * 0.6) * (0.55 + 0.35 * s.lit)).flex(0.16 * t, t, ph) } })
    }
    if (!s.lite) for (let i = 0; i < 16; i++) { const a = r.range(0, TAU), y = r.range(0.7, tall * 1.05), q = r.range(0.1, 0.75) * (1.2 - y / tall * 0.5); m.ink(hot).skin(0.6, 0.6).glow(lerp3(hot, low, r.next()), 1).flex(0.2, 1, r.next()); const p = [Math.cos(a) * q, y, Math.sin(a) * q], z = r.range(0.015, 0.035); gem(m, p, [0, 1, 0], z, 4, 1.6); gem(m, p, [0, -1, 0], z, 4, 1) }
    m.flex(0); collar(s, { o: [0, -0.7, 0], r: 0.44, thick: 0.095, stones: 0.12 }); halo(s, 1.35)
  },
  // ---- by being buried and forgotten
  acorn(s) {
    const { m, r, pal } = s, H = r.range(0.85, 1.6), tip = r.range(0.15, 0.6), rim = r.range(0.56, 0.66), rows = r.int(4, 6), cols = s.lite ? 6 : r.int(11, 16), kind = r.pick(['smooth', 'ribs', 'flutes', 'rings', 'smooth'])
    const nutShape = v => { const a = Math.PI * v; return [0.86 * Math.sin(a) ** 0.62 * (1 - 0.12 * (1 - v)), Math.cos(a) * -H - tip * smooth(0.34, 0, v) ** 1.5] }, top = nutShape(rim)[1], R = nutShape(rim)[0]
    s.hull(); shell(s, { shape: nutShape, relief: RELIEF[kind](r), tint: shades(s, { from: pal.stem, mid: pal.top, to: pal.disc, lift: 0.3 }), finish: r.chance(0.5) ? FINISH.lacquer : FINISH.jade, veins: 0.65, seal: { y: -H * 0.44, w: Math.min(0.4, H * 0.34), h: Math.min(0.42, H * 0.34) }, nu: 130, nv: 96, ao: 0.8 })
    s.loose(); const dome = t => { const e = 1 - t; return [R * 1.17 * Math.cos(t * Math.PI / 2) ** 0.75, top - 0.12 + (H - top + 0.36) * Math.sin(t * Math.PI / 2) ** 1.1] }
    m.ink(mul(pal.base, 0.8)).skin(0.2, 0.4).glow(); surface(m, s.k(40, 7), s.k(12, 2), (u, v) => { const [q, y] = dome(v * 0.99), a = u * TAU; return [Math.cos(a) * q * 0.96, y - 0.03, Math.sin(a) * q * 0.96] }, { loop: true })
    if (s.lite) { m.ink(pal.stem).skin(...FINISH.horn); turned(m, [0, top - 0.1, 0], [0, 1, 0], 1, [[R * 1.2, 0], [R * 0.9, 0.5], [0, 0.95]], { sides: 7 }) }
    else for (let j = 0; j < rows; j++) for (let i = 0, N = Math.max(5, Math.round(cols * (1 - j / rows * 0.62))); i < N; i++) { // plates of armour, each overlapping the row below
      const t = j / rows * 0.8, [q, y] = dome(t), [q2, y2] = dome(Math.min(1, t + 0.03)), a = (i + (j % 2) * 0.5) / N * TAU, up = norm([Math.cos(a) * (q2 - q), y2 - y, Math.sin(a) * (q2 - q)]), out = norm(cross([-Math.sin(a), 0, Math.cos(a)], up)), o0 = dot(out, [Math.cos(a), 0.4, Math.sin(a)]) < 0 ? mul(out, -1) : out, side = [-Math.sin(a), 0, Math.cos(a)], w = q * Math.PI / N * 1.12, gap = len(sub([q, y, 0], [...dome(t + 0.8 / rows), 0])), l = gap * 1.55 + 0.06, lift = 0.07
      const at = (u, v) => { const x = (u - 0.5) * 2, e = Math.sqrt(Math.max(0, 1 - Math.max(0, v - 0.35) ** 2 * 2.3)); return add([Math.cos(a) * q, y, Math.sin(a) * q], add(add(mul(side, x * w * e), mul(up, gap * 0.85 - l * v)), mul(o0, 0.035 - 0.07 * smooth(0.22, 0, v) + lift * v * v + 0.05 * (1 - x * x) * (1 - v * 0.4)))) }
      surface(m, s.k(6), s.k(6), (u, v) => at(u, v), { flip: true, paint: (u, v) => { const x = Math.abs(u - 0.5) * 2, ridge = smooth(0.25, 0.02, x), e = Math.max(smooth(0.75, 1, v), smooth(0.8, 1, x) * smooth(0.2, 0.6, v)); m.ink(lerp3(lerp3(pal.base, pal.stem, 0.4 + v * 0.6), pal.rim, e * 0.75 + ridge * 0.2), mix(0.55, 1, v)).skin(...FINISH.metal).glow(pal.glow, e * 0.35 * s.lit) } })
    }
    collar(s, { o: [0, H + 0.2, 0], r: 0.24, thick: 0.075, stones: 0.095 }); m.ink(pal.stem).skin(0.2, 0.5).glow()
    if (!s.lite) tube(m, path(s.k(14), t => [Math.sin(t * 1.6) * 0.28 * t, H + 0.16 + 0.62 * t, 0.1 * t * t]), { radius: t => 0.09 - 0.03 * t + 0.05 * smooth(0.8, 1, t), sides: s.sides(9), paint: t => m.ink(lerp3(pal.stem, pal.top, t)) })
    halo(s, 1.5, -0.1)
  },
  pearl(s) {
    const { m, r, pal } = s, gape = r.range(0.75, 1.35), slim = r.range(0.62, 1.12), ribs = r.int(7, 17), fan = r.range(1.2, 1.5), R = 0.58 * Math.min(1, slim * 1.12) * r.range(0.85, 1.05), frill = r.range(0.02, 0.13), spiny = r.chance(0.4) ? r.range(0.25, 0.5) : 0; s.hull()
    const leaf = (sg, inside) => { // a scalloped valve, hinged at the back
      const at = (u, v) => { const a = (u - 0.5) * 2.5, q = Math.sin(v * Math.PI / 2) ** 0.8 * fan * Math.cos(a * 0.5) ** 0.35, w = 0.5 + 0.5 * Math.cos(a * ribs * 1.0), dome = Math.sin(Math.PI * clamp(v * 0.93)) ** 0.75 * 0.52 * Math.cos(a * 0.55), k = inside ? 0.05 : 0, x = Math.sin(a) * q * slim, z = Math.cos(a) * q - 0.95, y = dome + w * 0.06 * v - k + 0.02 + frill * v ** 6 * Math.sin(a * ribs * 2), h = sg > 0 ? gape : 0.1, c = Math.cos(h), n = Math.sin(h); const zz = z + 0.95; return [x, sg * (y * c + zz * n) - 0.2, zz * c - y * n - 0.95] }
      surface(m, s.k(110, 8), s.k(48, 3), at, { flip: sg > 0 === inside, paint: (u, v, p) => { const a = (u - 0.5) * 2.5, w = 0.5 + 0.5 * Math.cos(a * ribs), g = Math.abs(((v * 9 + 0.15 * Math.sin(a * 7)) % 1) - 0.5) * 2; if (inside) m.ink(lerp3(lerp3(pal.rim, [0.95, 0.9, 0.92], 0.55), pal.disc, 0.4 * v * (1 - w))).skin(...FINISH.nacre).glow(pal.glow, (smooth(0.9, 1, v) * 0.6 + 0.06) * s.lit); else m.ink(s.ctx.mark(lerp3(lerp3(pal.base, pal.stem, w), lerp3(pal.top, pal.disc, v), smooth(0.2, 0.9, v)), s.metres(p), v), 0.6 + 0.4 * w).skin(...FINISH.horn).glow(pal.glow, Math.max(smooth(0.2, 0, g) * 0.3 * v, smooth(0.94, 1, v) * 0.7) * s.lit) } })
      return at
    }
    for (const sg of [1, -1]) { const at = leaf(sg, false); leaf(sg, true); if (spiny && !s.lite) for (let j = 0; j < 3; j++) for (let i = 0; i < ribs; i++) { const u = (i + 0.5) / ribs, v = 0.42 + j * 0.23, p = at(u, v), e = norm(sub(at(u, v + 0.04), at(u, v - 0.04))), n = norm(cross(sub(at(u + 0.01, v), at(u - 0.01, v)), e)), o = dot(n, [0, sg, -0.2]) < 0 ? mul(n, -1) : n, L = spiny * (0.5 + 0.5 * v) * (0.75 + 0.5 * Math.sin(i * 7 + j)); if (u < 0.08 || u > 0.92) continue; tube(m, path(s.k(6), t => add(p, add(mul(o, L * t * 0.8 - 0.02), mul(e, L * t * t * 0.7)))), { radius: t => 0.045 * (1 - t) + 0.004, sides: s.sides(6), cap: 'point', paint: t => m.ink(lerp3(lerp3(pal.stem, pal.disc, t), pal.tip, smooth(0.5, 1, t))).skin(...FINISH.horn).glow(pal.glow, smooth(0.6, 1, t) * 0.7 * s.lit) }) } }
    s.loose(); const o = [0, 0.02, 0.05]; // the pearl, with the parent asleep in it
    if (!s.lite) miniature(s, add(o, [0, -R * 0.72, 0]), R * 1.42, { glow: 0.7, wide: R * 1.25 })
    const f1 = m.n; surface(m, s.k(56, 7), s.k(36, 5), (u, v) => { const a = u * TAU, e = Math.PI * v; return add(o, [Math.cos(a) * Math.sin(e) * R, -Math.cos(e) * R, Math.sin(a) * Math.sin(e) * R]) }, { loop: true, glass: !s.lite, paint: (u, v, p) => { const w = noise(p[0] * 3 + 5, p[1] * 5, p[2] * 3); m.ink(lerp3([0.96, 0.93, 0.95], pal.rim, 0.35 + w * 0.4)).skin(0.88, 1, 1).glow(pal.glow, (0.05 + 0.1 * Math.max(0, w)) * s.lit) } }); s.embryo(f1)
    if (!s.lite) for (const sg of [-1]) surface(m, s.k(120), 5, (u, v) => { const a = (u - 0.5) * 2.4, q = fan * 0.82 + v * 0.14, w = Math.sin(a * 23) * 0.06 * v; return [Math.sin(a) * q * slim, -0.16 + 0.1 * v + w, Math.cos(a) * q - 0.95] }, { thin: true, paint: (u, v) => m.ink(lerp3(pal.throat, pal.disc, v)).skin(0.9, 0.95, 0.2).glow(pal.glow2, v * 0.7 * s.lit).flex(0.05 * v, v, u * 3) })
    collar(s, { o: [0, -0.18, -1.0], y: [0, 0, 1], r: 0.22, thick: 0.085, stones: 0.1 })
    if (!s.lite) for (let i = 0; i < s.tier; i++) { const a = (i - (s.tier - 1) / 2) * 0.26, q = fan * 0.97, p = [Math.sin(a) * q * slim, -0.42, Math.cos(a) * q - 0.93]; s.stone(p, norm([Math.sin(a), 0.35, Math.cos(a)]), 0.085) }
    halo(s, 1.55)
  },
  // ---- by falling upwards
  magnet(s) {
    const { m, r, pal } = s, arms = r.pick([4, 6, 6, 8]), L = r.range(1.5, 2.1), W = r.range(0.24, 0.34), dark = lerp3(pal.base, [0.02, 0.022, 0.03], 0.55), gap = 0.36, dirs = arms === 4 ? [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]] : arms === 8 ? [[1, 1, 1], [-1, 1, 1], [1, 1, -1], [-1, 1, -1], [1, -1, 1], [-1, -1, 1], [1, -1, -1], [-1, -1, -1]] : [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], tw = r.range(0, 0.8)
    s.hull(); const D = dirs.map(d => rotate(rotate(norm(d), [0, 1, 0], tw), [1, 0, 0], arms === 6 ? 0.32 : 0.12)), long = i => L * (arms === 6 ? (i === 0 ? 1.15 : i === 1 ? 1.4 : 0.72) : 0.82), steps = s.lite ? 1 : 6
    D.forEach((d, i) => { // each arm is cut in steps, like metal drawn up by a field
      const f = frame(mul(d, gap), d), l = long(i), q = (a, k, y) => add(add(f.o, mul(f.y, y)), add(mul(f.x, Math.cos(a) * k), mul(f.z, Math.sin(a) * k))), n = 4
      for (let j = 0; j < steps; j++) { const y0 = l * (j / steps) ** 1.15, y1 = l * ((j + (s.lite ? 1 : 0.88)) / steps) ** 1.15, rr = y => W * (1 - y / l) ** 0.8 * (y / l < 0.14 ? 0.62 + y / l * 2.7 : 1) + 0.004, mid = mad(f.o, f.y, (y0 + y1) / 2); for (let k = 0; k < n; k++) { const a = k / n * TAU + j * 0.12, b = a + TAU / n, tone = 0.3 + 0.5 * j / steps; m.ink(lerp3(dark, pal.top, tone * 0.75)).skin(...FINISH.metal).glow(); face(m, [q(a, rr(y0), y0), q(a, rr(y1), y1), q(b, rr(y1), y1), q(b, rr(y0), y0)], mid); if (!s.lite) { m.ink(pal.glow).glow(pal.glow, 0.9); face(m, [q(a, rr(y1) * 0.985, y1), q(a, rr(y1) * 0.5, y1 + l * 0.012), q(b, rr(y1) * 0.5, y1 + l * 0.012), q(b, rr(y1) * 0.985, y1)], mid) } } }
      if (!s.lite) { m.ink(pal.tip).skin(0.7, 1, 0.3).glow(pal.glow, 1); gem(m, mad(f.o, f.y, l * 1.06), d, 0.05, 4, 1.8); gem(m, mad(f.o, f.y, l * 1.06), mul(d, -1), 0.05, 4, 1) }
    })
    s.loose(); if (s.lite) { m.ink(lerp3(pal.glow, white, 0.4)).skin(0.7, 1, 0.3).glow(pal.glow, 1); gem(m, [0, 0, 0], [0, 1, 0], 0.4, 5, 0.9) }
    else { miniature(s, [0, -0.33, 0], 0.68, { glow: 0.9, wide: 0.62 }); surface(m, 44, 30, (u, v) => { const a = u * TAU, e = Math.PI * v; return [Math.cos(a) * Math.sin(e) * 0.46, -Math.cos(e) * 0.46, Math.sin(a) * Math.sin(e) * 0.46] }, { loop: true, glass: true, paint: (u, v, p) => { let k = 0; for (const q of D) k = Math.max(k, dot(p, q) / 0.46); m.ink(lerp3(pal.glow, white, 0.3)).skin(0.95, 1, 0.8).glow(pal.glow, 0.06 + 0.6 * smooth(0.86, 1, k)) } }) }
    // Filings hang along the lines of its field.
    const from = m.n; if (!s.lite) for (let i = 0; i < s.count(150); i++) { const q = Math.floor(i / 10), az = q * 2.39996, w = 0.75 + (q % 3) * 0.28, el = mix(0.45, Math.PI - 0.45, (i % 10 + 0.5) / 10), R = w * 1.5 * Math.sin(el) ** 2, p = [Math.cos(az) * R * Math.sin(el), Math.cos(el) * R * 1.35, Math.sin(az) * R * Math.sin(el)], e2 = el + 0.03, R2 = w * 1.5 * Math.sin(e2) ** 2, p2 = [Math.cos(az) * R2 * Math.sin(e2), Math.cos(e2) * R2 * 1.35, Math.sin(az) * R2 * Math.sin(e2)], d = norm(sub(p2, p)), z = r.range(0.016, 0.034); if (len(p) < 0.5) continue; m.ink(r.chance(0.25) ? pal.tip : lerp3(dark, pal.disc, 0.6)).skin(...FINISH.metal).glow(pal.glow, r.chance(0.3) ? 0.9 : 0.05); gem(m, p, d, z, 4, 2.6); gem(m, p, mul(d, -1), z, 4, 2.6) }
    s.move(from, { kind: 'turn', o: [0, 0, 0], y: [0, 1, 0], rate: 0.22 }); collar(s, { o: [0, 0, 0], y: norm([0.12, 1, 0.3]), r: 0.95, thick: 0.045, stones: 0.095 }); halo(s, 1.75)
  },
  // ---- by being opened
  origami(s) {
    const { m, r, pal } = s, n = s.lite ? 5 : r.int(6, 9), rows = s.lite ? 2 : r.int(4, 6), H = r.range(1.0, 1.35), twist = r.range(0.35, 0.8) * r.sign(), open = r.range(0.5, 0.95), papers = [pal.disc, pal.top, pal.rim, pal.stem], ring = j => { const v = j / rows, a = Math.PI * mix(0.1, 0.72, v); return [Math.sin(a) ** 0.8, -Math.cos(a) * H, j * (Math.PI / n) + v * twist] }, C = [0, 0, 0]
    // A sheet with its folds: lit along every crease, each face its own shade.
    const sheet = (P, tone, lit = 0.9, inside = C, thin = false) => { let q = norm(cross(sub(P[1], P[0]), sub(P[2], P[0]))), c = P.reduce(add).map(x => x / P.length); if (dot(q, sub(c, inside)) < 0) { P = [...P].reverse(); q = mul(q, -1) } const w = s.lite ? 0 : 0.055, L = P.length, b = m.n; m.thin(thin)
      if (!w) { m.ink(tone).skin(0.6, 0.35, 0.1).glow(pal.glow, 0.1); for (const p of P) m.v(...p, ...q); for (let i = 1; i < L - 1; i++) m.tri(b, b + i, b + i + 1); m.thin(false); return }
      const near = P.map(p => { const d = sub(c, p), l = len(d); return mad(p, d, Math.min(0.45, w / l * 1.6)) }), pat = noise(c[0] * 3, c[1] * 3, c[2] * 3)
      for (const p of P) { m.ink(lerp3(tone, pal.tip, 0.55)).skin(0.7, 0.5, 0.2).glow(pal.glow, lit * s.lit); m.v(...p, ...q) } for (const p of near) { m.ink(tone).skin(0.7, 0.35, 0.15).glow(pal.glow, 0.04); m.v(...p, ...q) } m.ink(lerp3(tone, pal.base, 0.22 + pat * 0.2)).glow(pal.glow, 0.02); m.v(...c, ...q)
      for (let i = 0; i < L; i++) { const j = (i + 1) % L; m.quad(b + i, b + j, b + L + j, b + L + i); m.tri(b + L + i, b + L + j, b + L * 2) } m.thin(false) }
    const pt = (j, i) => { const [q, y, t] = ring(j), a = t + i / n * TAU; return [Math.cos(a) * q * 0.95, y, Math.sin(a) * q * 0.95] }
    s.hull(); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = pt(j, i), b = pt(j, i + 1), c = pt(j + 1, i), d = pt(j + 1, i - 1), t = (i * 7 + j * 3) % 4, ca = mul(add(add(a, b), c), 1 / 3), dent = mad(ca, norm(ca), -0.1); if (s.lite) sheet([a, b, c], papers[t]); else { sheet([a, b, dent], papers[t]); sheet([b, c, dent], papers[t]); sheet([c, a, dent], papers[t]) } sheet([a, c, d], lerp3(papers[(t + 1) % 4], pal.base, 0.25)) }
    const foot = [0, -H * 1.12, 0]; for (let i = 0; i < n; i++) sheet([pt(0, i), pt(0, i + 1), foot], pal.stem)
    // Its top stands open like a paper crown, with the parent folded inside.
    s.loose(); for (const k of s.lite ? [0] : [0, 1]) for (let i = 0; i < n; i++) { const a = pt(rows, i + k * 0.5), b = pt(rows, i + 1 + k * 0.5), mid = mul(add(a, b), 0.5), out = norm([mid[0], 0, mid[2]]), q = 1 - k * 0.3, tip = add(mul(mid, k ? 0.75 : 1), add(mul(out, (open - k * 0.5) * 0.7 * q), [0, 0.95 * q, 0])), rib = add(mul(add(mid, tip), 0.5), mul(out, 0.16)); if (s.lite) sheet([a, b, tip], pal.rim, 0.9, C, true); else { sheet([mul(a, k ? 0.8 : 1), rib, tip], k ? pal.throat : pal.rim, 1, C, true); sheet([mul(b, k ? 0.8 : 1), rib, tip], k ? pal.throat : pal.disc, 1, C, true); sheet([mul(a, k ? 0.8 : 1), mul(b, k ? 0.8 : 1), rib], k ? pal.disc : pal.top, 0.7, C, true) } }
    miniature(s, [0, H * 0.32, 0], 1.0, { glow: 0.5, wide: 0.95 })
    collar(s, { o: [0, -H * 0.93, 0], r: 0.42, thick: 0.08, stones: 0.11 }); halo(s, 1.5)
  },
  // ---- by sliding
  slime(s) {
    const { m, r, pal } = s, H = r.range(1.0, 1.35), lean = r.range(-0.3, 0.3), foot = r.range(1.05, 1.35), o = r.range(0, 40), goo = tune(lerp3(pal.disc, pal.glow, 0.4), -0.08, 1.35), n = s.lite ? 0 : r.int(9, 16), lobes = r.int(4, 7), drips = s.lite ? 0 : r.int(4, 7)
    const at = (u, v) => { const a = u * TAU, w = clamp((v - 0.16) / 0.84), k = smooth(0.16, 0.02, v), sag = 1 + 0.13 * Math.sin(a + o) * (1 - w) + 0.05 * noise(Math.cos(a) * 2 + o, v * 4, Math.sin(a) * 2), q = mix((0.6 + 0.4 * Math.cos(w * Math.PI / 2)) * Math.cos(w * Math.PI / 2) ** 0.62 * 1.02 * sag, foot * (1.05 + 0.17 * Math.sin(a * lobes + o) + 0.06 * Math.sin(a * 9 + o * 3)) * Math.min(1, v / 0.05), k), y = v < 0.16 ? 0.16 * smooth(0, 0.16, v) : 0.16 + H * 1.55 * Math.sin(w * Math.PI / 2); return [Math.cos(a) * q + lean * w * w, y - H * 0.7, Math.sin(a) * q] }
    s.hull(); surface(m, s.k(110, 9), s.k(80, 7), at, { loop: true, glass: true, paint: (u, v, p) => { const w = noise(p[0] * 2 + o, p[1] * 2, p[2] * 2); m.ink(lerp3(lerp3(pal.top, goo, smooth(0, 0.5, v)), pal.rim, smooth(0.6, 1, v) * 0.6)).skin(0.78 + 0.14 * w, 1, 0.3).glow(pal.glow, (0.1 + 0.3 * smooth(0.12, 0, v) + 0.35 * smooth(0.9, 1, v) + 0.1 * w) * s.lit).flex(0.05 * v, v, 0.2) } })
    s.loose(); const beadAt = (p, q, c, g, glass) => surface(m, s.k(18, 5), s.k(12, 3), (u, v) => { const a = u * TAU, e = Math.PI * v; return add(p, [Math.cos(a) * Math.sin(e) * q, -Math.cos(e) * q, Math.sin(a) * Math.sin(e) * q]) }, { loop: true, glass, paint: () => m.ink(c).skin(glass ? 0.95 : 0.5, 1, glass ? 0.8 : 0.1).glow(pal.glow, g).flex(0.03, 0.6, 0.2) })
    for (let i = 0; i < n; i++) { const t = r.range(0.2, 0.9), a = r.range(0, TAU), q = r.range(0.2, 0.7) * (1 - t * 0.35), z = r.range(0.035, 0.12); beadAt([Math.cos(a) * q + lean * t * t, t * H * 1.5 - H * 0.6, Math.sin(a) * q], z, pal.tip, 0.35, true) }
    for (let i = 0; i < drips; i++) { const a = i / drips * TAU + r.range(-0.3, 0.3), q = foot * r.range(1.12, 1.42), z = r.range(0.06, 0.15); surface(m, s.k(18), s.k(9), (u, v) => { const b = u * TAU, e = Math.PI / 2 * v; return [Math.cos(a) * q + Math.cos(b) * Math.cos(e) * z, -H * 0.7 + Math.sin(e) * z * 0.7, Math.sin(a) * q + Math.sin(b) * Math.cos(e) * z] }, { loop: true, glass: true, paint: () => m.ink(goo).skin(0.8, 1, 0.3).glow(pal.glow, 0.3).flex(0) }) }
    // A dark kernel hangs in it, and over the kernel the parent, half dissolved.
    const k0 = [lean * 0.1, -H * 0.36, 0]; m.flex(0); shell(s, { shape: nut(0.36, 0.3, 0.0), at: k0, relief: RELIEF.brain(r), tint: shades(s, { dark: 0.6 }), veins: 1.1, nu: 60, nv: 40, finish: FINISH.lacquer })
    miniature(s, add(k0, [0, 0.16, 0]), H * 1.05, { glow: 0.55, wide: 1.1 })
    collar(s, { o: [lean * 0.7, H * 0.72 + 0.1, 0], y: [lean * 0.5, 1, 0], r: 0.4, thick: 0.07, stones: 0.1 }); halo(s, 1.6)
  },
  // ---- by being followed
  lantern(s) {
    const { m, r, pal } = s, n = s.lite ? 5 : r.int(5, 8), H = r.range(0.72, 1.4), point = r.range(0.05, 0.6), fat = r.range(0.85, 1.2), lace = r.range(5, 9), waist = r.chance(0.4) ? r.range(0.25, 0.42) : 0, low = r.range(-0.45, 0.35), form = v => { const a = Math.PI * v; return [fat * Math.sin(a) ** 0.72 * (1 - waist * Math.exp(-(((v - 0.52) / 0.13) ** 2))) * (1 + low * (0.5 - v)) * (0.86 + 0.14 * smooth(0, 0.25, v)), -Math.cos(a) * H - point * smooth(0.2, 0, v) ** 1.6] }, crease = r.range(0.06, 0.26), fold = (a, v) => 1 - crease * Math.abs(Math.sin(a * n / 2)) ** 0.7 * Math.sin(Math.PI * v), glow = lerp3(pal.glow, white, 0.15)
    // Papery panels eaten to lace between the ribs, with the light showing through.
    s.hull(); surface(m, s.k(n * 18, 10), s.k(80, 5), (u, v) => { const a = u * TAU, [q, y] = form(v), k = fold(a, v); return [Math.cos(a) * q * k, y, Math.sin(a) * q * k] }, { loop: true, thin: false, glass: true, paint: (u, v, p) => { const a = u * TAU, [c1, c2] = cells(Math.cos(a) * lace * 0.8 + 3, v * lace * 1.2, Math.sin(a) * lace * 0.8), net = smooth(0.2, 0.03, c2 - c1); m.ink(lerp3(tune(pal.disc, -0.05, 1.2), pal.stem, net * 0.9)).skin(mix(0.96, 0.0, net), 0.7, 0.3).glow(lerp3(glow, pal.disc, 0.4), mix(0.2, 0.05, net) * s.lit * Math.sin(Math.PI * clamp(v))).flex(0, v) } })
    s.loose(); if (!s.lite) { for (let i = 0; i < n; i++) { const a = i / n * TAU; tube(m, path(s.k(40), t => { const v = mix(0.004, 0.996, t), [q, y] = form(v), k = 1.015; return [Math.cos(a) * q * k, y, Math.sin(a) * q * k] }), { radius: t => 0.02 + 0.03 * Math.sin(Math.PI * t), sides: s.sides(6), cap: 'none', paint: t => m.ink(lerp3(pal.base, pal.top, 0.3 + 0.7 * t)).skin(0.2, 0.8, 0.2).glow() }) }
      for (const v of [0.3, 0.62]) { m.ink(pal.top).skin(0.2, 0.8, 0.2).glow(pal.glow, 0.2); hoop(m, s.k(90), 5, a => { const [q, y] = form(v), k = fold(a, v) * 1.01; return [Math.cos(a) * q * k, y + 0.05 * Math.sin(a * n), Math.sin(a) * q * k] }, 0.022) } }
    // The flame: a berry of light with the parent inside its glow.
    const from = m.n; m.skin(0.9, 1, 0.2); surface(m, s.k(30, 6), s.k(24, 4), (u, v) => { const a = u * TAU, e = Math.PI * v, q = Math.sin(e) ** 0.9 * 0.26 * (1 - v * 0.55); return [Math.cos(a) * q, -H * 0.62 + v * 0.8, Math.sin(a) * q] }, { loop: true, paint: (u, v) => m.ink(lerp3(white, pal.glow, v)).glow(lerp3(glow, pal.glow2, v * 0.8), 1).flex(0.05 * v, v, 0.3) }); s.move(from, { kind: 'stir', o: [0, -H * 0.62, 0], y: [0, 0, 1], rate: 2.1 })
    miniature(s, [0, -H * 0.5, 0], H * 1.15, { glow: 0.35, wide: fat * 1.15 })
    const hang = t => [Math.sin(t * 3.4) * 0.3 * t, H - 0.03 + Math.sin(t * 2.5) * 0.85, 0]; m.flex(0); collar(s, { o: [0, H * 0.96, 0], r: 0.25, thick: 0.08, stones: 0.095 }); tube(m, path(s.k(22, 3), hang), { radius: t => 0.075 - 0.045 * t, sides: s.sides(8), paint: t => m.ink(lerp3(pal.stem, pal.rim, t)).skin(0.4, 0.8).glow(pal.glow, smooth(0.8, 1, t) * 0.8) })
    for (let i = 0; i < (s.lite ? 1 : 5); i++) { const ph = r.next(), a = i / 5 * TAU, L = r.range(0.5, 1.0); tube(m, path(s.k(12, 1), t => [Math.cos(a) * 0.08 * (1 + t), -H - point + 0.05 - L * t, Math.sin(a) * 0.08 * (1 + t)]), { radius: () => s.lite ? 0.03 : 0.012, sides: 3, cap: 'none', paint: t => m.ink(pal.rim).skin(0.8, 0.7).glow(pal.glow, 0.2 + 0.4 * t).flex(0.12 * t, t, ph) }); if (!s.lite) { m.ink(pal.tip).glow(pal.glow, 1).flex(0.12, 1, ph); turned(m, [Math.cos(a) * 0.16, -H - point + 0.05 - L, Math.sin(a) * 0.16], [0, -1, 0], 0.045, [[0.3, 0], [1, 0.8], [0.8, 1.6], [0, 2.2]], { sides: 7 }) } }
    m.flex(0); halo(s, 1.5)
  },
}
const TINT = pal => lerp3(pal.glow2, [1, 1, 1], 0.4)
