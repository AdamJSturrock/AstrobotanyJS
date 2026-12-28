// No world may be mistaken for ours. Four things say "Earth" at a glance: a blue sky, white clouds, green ground, blue water. Every world but Second
// Earth, which somebody has to ask for by name, gives up all it can of the four, and its sky holds one thing ours never could, where you first look.
import { Rng } from '../core/rng.js'
import { hex, lin2lab, toHex, tune } from '../core/color.js'

const lch = h => { const [L, a, b] = lin2lab(hex(h)); return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360] }, near = (a, b) => Math.abs((a - b + 540) % 360 - 180), turn = (c, a) => a ? toHex(tune(hex(c), 0, 1, a)) : c
const BLUE = [192, 272], GREEN = [92, 168], WATER = [180, 270], inside = (h, [a, b]) => h > a && h < b
/** What of a world looks like ours: { sky, clouds, ground, water }, each true or false. climate: climateOf(). */
export function earthly(climate) {
  const { sky, colours, liquid } = climate, blue = c => { const [L, C, h] = lch(c); return L > 0.3 && C > 0.03 && inside(h, BLUE) }, [cl, cc] = lch(sky.cloudColor), [gl, gc, gh] = lch(colours.green), [, wc, wh] = liquid ? lch(liquid.color) : [0, 0, 0]
  return { sky: sky.airless < 0.5 && (blue(sky.zenith) || blue(sky.horizon)), clouds: sky.clouds > 0.05 && cl > 0.8 && cc < 0.035, ground: climate.lush > 0.25 && gl > 0.2 && gc > 0.035 && inside(gh, GREEN), water: !!liquid && !liquid.soft && !liquid.frozen && wc > 0.03 && inside(wh, WATER) }
}
const LEAVES = [[18, 'rust'], [352, 'crimson'], [325, 'magenta'], [288, 'violet'], [252, 'indigo'], [208, 'cyan'], [66, 'gold']]
/** A world whose leaves would be green gets another pigment: they keep the green light and throw something else back. The flowers' own colours stay. -> { world, why } */
export function repigment(w, seed) {
  const [, C, h] = lch(w.palettes[0].stem); if (C < 0.03 || !inside(h, GREEN)) return { world: w, why: null }
  const r = new Rng('pigment:' + seed), [to, name] = r.pick(LEAVES), a = to - h; return { world: { ...w, palettes: w.palettes.map(p => ({ ...p, base: turn(p.base, a), stem: turn(p.stem, a), top: turn(p.top, a), disc: turn(p.disc, a * (inside(lch(p.disc)[2], [70, 200]) ? 1 : 0)) })) }, why: `Its leaves use a pigment we do not have: they drink the green light ours throw away, and throw back ${name}.` }
}
const SKIES = [165, 108, 70, 38, 12, 340, 312, 292]
const out = (h, [a, b], by = 14) => inside(h, [a - by, b + by]) ? (h - a < b - h ? a - by : b + by) : h
/** Takes Earth out of a climate, in place, and hangs its omen in the sky. written: somebody wrote this planet, so its colours only move as far as they must. */
export function estrange(climate, seed, { written = false } = {}) {
  const r = new Rng('strange:' + seed), { sky, liquid } = climate, was = earthly(climate), leaf = lch(climate.colours.green)[2]
  if (was.sky && (!written || was.ground || was.water)) {
    // Another air scatters another colour. It stands well apart from the ground's, so the two never melt into one.
    const [, , h] = lch(sky.zenith), to = written ? out(h, BLUE) : r.pick(SKIES.filter(q => near(q, leaf) > 45)), a = to - h; for (const k of ['zenith', 'horizon', 'nightZenith', 'nightHorizon', 'dusk']) sky[k] = turn(sky[k], k === 'dusk' ? a * 0.4 : a)
    for (const k of ['zenith', 'horizon']) { const [L, C, q] = lch(sky[k]); if (inside(q, BLUE)) sky[k] = turn(sky[k], out(q, BLUE) - q); if (L > 0.8 && C < 0.03) sky[k] = toHex(tune(hex(sky[k]), -0.06, 1.6)) }
  }
  if (liquid && earthly(climate).water && (!written || was.sky || was.ground)) for (const k of ['color', 'deep']) { const [, , h] = lch(liquid[k]), sh = lch(sky.horizon)[2], to = written ? out(h, WATER) : out((sh + r.range(18, 70) * r.sign() + 360) % 360, WATER, 20); liquid[k] = turn(liquid[k], to - h) }
  // Clouds of something else: tinted against the sky, and laid in ripples or in a net rather than in heaps.
  const [zl, zc, zh] = lch(sky.zenith), ch = (zh + r.pick([55, -55, 110, 165])) % 360, [cl, cc] = lch(sky.cloudColor); if (cl > 0.72 && cc < 0.05) sky.cloudColor = toHex(tune([0.62, 0.62, 0.62], 0, 1, 0).map((v, i) => v * 0.45 + hex(turn('#d98c7a', ch - 28))[i] * 0.75)); if (inside(lch(sky.cloudColor)[2], BLUE) && zc > 0.03) sky.cloudColor = turn(sky.cloudColor, 90)
  sky.cloudForm = r.pick(['ripples', 'net', 'net', 'ripples', 'veil'])
  // One impossible thing. `ahead`: it hangs where you first look, to the side the landmark leaves free.
  const kind = climate.moons.some(m => m.ahead) ? 'giant' : climate.rings && written ? 'ring' : climate.form === 'skyisles' ? r.pick(['moon', 'broken', 'ember', 'ring']) : r.weighted({ moon: 2.4, ring: 1.8, broken: 2, ember: 1.6, reef: 1.8, twins: 1.2 }), hue = (zh + r.pick([150, 180, 210, 90])) % 360, colour = (L, C) => toHex(tune(hex(turn('#d98c7a', hue - 28)), L, C))
  const hang = o => climate.moons.unshift({ azimuth: 0, height: r.range(0.36, 0.44), bands: r.range(0, 1), tilt: r.range(-0.5, 0.5), seed: r.range(0, 50), color: colour(0.06, 0.8), ringed: false, size: r.range(0.17, 0.25), ahead: 1, ...o })
  climate.moons = climate.moons.filter(m => m.size < 0.12 || m.ahead)
  if (kind === 'moon') hang({ size: r.range(0.2, 0.28), ringed: true, bands: 1 }); if (kind === 'broken') hang({ size: r.range(0.2, 0.27), broken: true, bands: 0, color: colour(zl > 0.55 ? -0.2 : 0.2, 0.7) }); if (kind === 'ember') hang({ size: r.range(0.13, 0.19), ember: true, color: toHex(tune(hex('#ff6a3a'), 0, 1, r.range(-25, 25))) })
  if (kind === 'twins') { hang({ size: 0.12, height: 0.46, ahead: 0.35, color: colour(0.14, 0.6) }); hang({ size: 0.2, height: 0.38, ahead: 1.15, bands: 1 }) }
  if (kind === 'ring') climate.rings = { ...(climate.rings ?? {}), color: climate.rings?.color ?? colour(0.1, 0.5), ahead: true, lean: r.range(0.25, 0.8) * r.sign() }
  climate.moons.length = Math.min(3, climate.moons.length); climate.omen = kind; return climate
}
