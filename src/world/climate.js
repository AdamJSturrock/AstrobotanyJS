// What a planet's air, water, light and ground look like, all worked out from the same numbers that colour its plants (src/planet.js).
// The star lights the air, the air and the heat decide what can lie about as a liquid, and the ground's own pigments colour rock and sand.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth } from '../core/math.js'
import { blend, hex, lin2lab, oklch, toHex, tune } from '../core/color.js'

const lch = h => { const [L, a, b] = lin2lab(hex(h)); return [L, Math.hypot(a, b), Math.atan2(b, a) * 180 / Math.PI] }
const o = (L, C, h) => toHex(oklch(clamp(L, 0.02, 0.99), Math.max(0, C), h))
const mixHex = (a, b, t) => toHex(blend(hex(a), hex(b), t))

/** What can lie in the hollows, by heat and chemistry. id is a name team fluids' LIQUIDS knows too. */
export const LIQUID_LOOKS = {
  water: { name: 'Water', shallow: 'sky', clear: 0.75, waves: 1, foam: '#f2fbff' },
  methane: { id: 'oil', name: 'Liquid methane', shallow: '#c98a4a', deep: '#3a1c12', clear: 0.55, waves: 0.35, foam: '#ffe2b8' },
  acid: { id: 'acid', name: 'Acid', shallow: '#c9e84a', deep: '#3d6b12', clear: 0.5, waves: 0.6, foam: '#f7ffc4', glow: 0.12 },
  lava: { id: 'lava', name: 'Lava', shallow: '#ff7a1f', deep: '#3a0d06', clear: 0, waves: 0.15, foam: '#ffd27a', glow: 1 },
  ink: { id: 'ink', name: 'Tar lakes', shallow: '#3b3444', deep: '#0b090f', clear: 0.12, waves: 0.25, foam: '#8b7fa0' },
  ice: { id: 'water', name: 'Ice', shallow: '#bfe9f5', deep: '#2f7fa6', clear: 0.35, waves: 0, foam: '#ffffff', frozen: true },
  cloud: { id: 'froth', name: 'Cloud sea', shallow: '#ffffff', deep: '#ffffff', clear: 0, waves: 0.5, foam: '#ffffff', soft: true },
}

/** The shapes land takes there, by world type: { form: weight }. */
const LANDS = {
  earth: { hills: 2, ridges: 3, mesas: 1.5, karst: 1.2, isles: 1 }, jungle: { karst: 3, hills: 1.5, ridges: 2, mesas: 1, isles: 0.6 },
  ocean: { isles: 4, karst: 1 }, desert: { mesas: 3, dunes: 3, craters: 1, pillars: 0.7 }, ice: { ridges: 2, floes: 2, dunes: 0.6, craters: 0.8 },
  lava: { flows: 3, ridges: 1.5, pillars: 1.5, craters: 1 }, rock: { craters: 2.5, ridges: 1.5, pillars: 1.2, mesas: 1 },
  gas: { skyisles: 1 }, neptune: { skyisles: 1 }, cloud: { skyisles: 1 },
}

/** Everything about one world that is not a place in it. w: worldOf(planet). */
export function climateOf(w, seed = 1, written = null) {
  const p = w.planet, r = new Rng('climate:' + p.seed + ':' + seed), T = p.temperature, S = w.surface, gas = S === 'gas' || S === 'neptune' || S === 'cloud'
  const pressure = p.air?.pressure ?? (S === 'rock' ? r.pick([0.01, 0.05, 0.4]) : S === 'ice' ? 0.3 : 1), airless = smooth(0.12, 0.01, pressure)
  // The star's own colour, as white balance would leave it: strong enough to tell a red dwarf from a blue giant, never a stage lamp.
  const t = p.starTemperature, cool = smooth(5600, 2800, t), blue = smooth(6200, 11000, t)
  const starColor = toHex([1, 1 - cool * 0.42 - blue * 0.12, 1 - cool * 0.72 + blue * 0].map((x, i) => i === 0 ? 1 - blue * 0.3 : x))
  const second = r.chance(0.22) ? { color: r.pick(['#ff9a5c', '#a9c8ff', '#ffd9a0', '#ff7a6a']), size: r.range(0.3, 0.7), apart: r.range(0.25, 0.7), power: r.range(0.12, 0.3) } : null
  const star = { temperature: t, color: starColor, size: mix(1, 2.6, cool) * r.range(0.85, 1.2), second }
  // Liquid: water where it stays liquid, ice under it, methane on the coldest worlds, acid over sulphur, lava past melting.
  const sulphur = w.pigments.includes('sulphur yellows'), carbon = (p.carbide ?? 0) > 0.4
  const kind = gas ? 'cloud' : S === 'lava' || T > 520 ? 'lava' : T < 125 ? 'methane' : T < 245 ? 'ice' : carbon ? 'ink' : T > 372 ? (sulphur ? 'acid' : null) : sulphur && r.chance(0.6) ? 'acid' : airless > 0.5 ? null : 'water'
  const look = LIQUID_LOOKS[kind]
  // How much of the ground is under it, and how much rain falls.
  const wet = { earth: 0.55, jungle: 0.85, ocean: 1, desert: 0.12, ice: 0.5, lava: 0.5, rock: 0.18, gas: 0.6, neptune: 0.6, cloud: 0.8 }[S] ?? 0.5
  const rain = kind ? clamp(wet * r.range(0.8, 1.15)) : 0

  // Sky. The haze at the horizon is the sky's own colour washed towards the star's light; overhead it is deeper and darker.
  const [sL, sC, sH] = lch(w.sky), haze = clamp((0.25 + rain * 0.3 + (S === 'desert' ? 0.25 : 0) + (S === 'lava' ? 0.45 : 0) + (gas ? 0.35 : 0)) * (1 - airless * 0.8) + r.range(-0.06, 0.1))
  const twist = r.range(-1, 1) * (r.chance(0.45) ? 34 : 10), hue = sH + twist // two worlds under the same star do not share one sky
  const zenith = o(mix(sL * 0.62, 0.06, airless), Math.max(sC, 0.05) * 1.35 * (1 - airless * 0.9), hue + 8), horizon = mixHex(o(clamp(sL + 0.17, 0, 0.9) * (1 - airless * 0.75), Math.max(sC * 0.75, 0.035) * (1 - airless * 0.7), hue - 14), starColor, 0.26 * (1 - airless))
  const sky = {
    zenith, horizon, dusk: airless > 0.5 ? '#1a1622' : o(0.7, 0.15, (S === 'desert' ? 250 : cool > 0.5 ? 350 : 38) + twist), nightZenith: o(0.13, 0.045, hue + 20), nightHorizon: o(0.29, 0.06, hue + 4),
    haze, airless, stars: mix(0.55, 1, airless), clouds: airless > 0.4 ? 0 : clamp(rain * 0.65 + (gas ? 0.35 : 0) + r.range(-0.22, 0.2)), cloudColor: S === 'lava' ? '#5b4038' : mixHex('#ffffff', horizon, 0.22), high: r.chance(0.5),
  }
  const moons = Array.from({ length: r.weighted({ 0: 1.2, 1: 3, 2: 2.4, 3: 1.2 }) | 0 }, (_, i) => ({ size: i ? r.range(0.02, 0.05) : r.range(0.06, r.chance(0.35) ? 0.34 : 0.14), azimuth: r.range(-Math.PI, Math.PI), height: r.range(0.16, 0.62), color: o(r.range(0.6, 0.85), r.range(0.01, 0.09), r.range(0, 360)), bands: r.range(0, 1), ringed: !i && r.chance(0.45), tilt: r.range(-0.6, 0.6), seed: r.range(0, 50) }))
  const rings = r.chance(0.18) ? { tilt: r.range(0.35, 1.1), azimuth: r.range(-Math.PI, Math.PI), color: mixHex(horizon, '#fff3e0', 0.6) } : null
  const [gL, gC, gH] = lch(w.palettes[0].glow), aurora = airless < 0.6 && r.chance(S === 'ice' ? 0.85 : 0.35) ? { color: o(0.78, 0.16, gH), color2: o(0.6, 0.2, gH + r.pick([90, -80, 140])), power: r.range(0.5, 1) } : null

  // Ground. Rock from the ground's pigment, darker and greyer; soil a shade off it; green (whatever colour green is here) from the leaves.
  const [bL, bC, bH] = lch(w.ground), leaf = lch(w.palettes[0].stem), dark = S === 'lava' || carbon, cold = T < 262
  const lush = clamp(({ earth: 0.85, jungle: 1, ocean: 0.8, desert: 0.2, ice: 0.22, lava: 0.16, rock: 0.3, gas: 0.9, neptune: 0.6, cloud: 0.95 }[S] ?? 0.6) + r.range(-0.1, 0.1))
  const rockHue = bH + r.range(-20, 20), snow = cold ? clamp(smooth(262, 205, T) * 0.75 + 0.15) : 0
  const colours = {
    rock: dark ? o(0.27, 0.018, rockHue) : o(clamp(mix(bL, 0.45, 0.6), 0.3, 0.56), clamp(bC * 1.15, 0.02, 0.085), rockHue), rock2: dark ? o(0.19, 0.03, rockHue + 30) : o(clamp(bL * 0.72, 0.24, 0.4), clamp(bC * 1.6, 0.03, 0.11), rockHue - 16),
    soil: dark ? o(0.22, 0.02, bH) : o(clamp(bL * 0.8, 0.26, 0.42), clamp(bC * 1.2, 0.025, 0.075), bH - 6), sand: dark ? o(0.3, 0.02, bH + 20) : o(clamp(bL * 1.35, 0.6, 0.8), clamp(bC * 0.95, 0.025, 0.08), bH + 12),
    green: o(clamp(leaf[0] * 1.08, 0.36, 0.54), clamp(leaf[1], 0.065, 0.12), leaf[2] + r.range(-8, 8)), green2: o(clamp(leaf[0] * 1.42, 0.5, 0.7), clamp(leaf[1] * 1.1, 0.08, 0.135), leaf[2] + r.range(18, 38) * r.sign()),
    snow: S === 'ice' || T > 240 ? '#eef6fb' : o(0.9, 0.03, sH), glow: w.palettes[0].glow, crack: S === 'lava' ? (w.stuff?.lava ?? '#ff5a14') : w.palettes[0].glow,
  }
  let liquid = null
  if (look) {
    // Clear water shows its own depth: teal under a yellow star, wine under a red one, because it is the sky's light that goes in.
    const own = kind === 'water', wh = own ? mix(205, sH, 0.45) + r.range(-25, 18) : 0, sC2 = sulphur ? 0.1 : 0.085
    liquid = { kind, id: look.id ?? 'water', name: look.name, color: own ? o(0.68, sC2, wh) : kind === 'cloud' ? sky.horizon : kind === 'lava' ? colours.crack : look.shallow, deep: own ? o(0.27, 0.075, wh + 12) : kind === 'cloud' ? mixHex(sky.horizon, '#ffffff', 0.35) : look.deep, foam: look.foam, clear: look.clear, waves: look.waves * mix(1.2, 0.7, smooth(0.4, 1.8, p.gravity)), glow: look.glow ?? (own && r.chance(0.3) ? 0.25 : 0), glowColor: kind === 'lava' ? colours.crack : w.palettes[0].glow, frozen: !!look.frozen, soft: !!look.soft }
  }
  // Weather this world has, commonest first. Each entry is something the drawn world can switch to.
  const weather = ['clear']
  if (airless < 0.5) {
    if (S === 'lava') weather.push('ash', 'embers'); else if (S === 'desert') weather.push('dust'); else if (cold) weather.push('snow', kind === 'methane' ? 'rain' : 'mist')
    else if (gas) weather.push('spores', 'mist'); else weather.push('rain', 'mist', 'spores')
    if (rain > 0.3 || S === 'desert') weather.push('storm')
  }
  const land = LANDS[S] ?? LANDS.earth
  const out = { star, air: { pressure, haze, airless }, sky, moons, rings, aurora, liquid, rain, lush, snow, colours, weather, form: r.weighted(land), second: r.weighted(land), glowing: S === 'lava' ? 1 : w.lit > 1.35 || r.chance(0.25) ? 0.5 : 0, wind: { angle: r.range(0, 6.28), speed: gas ? 1.5 : r.range(0.5, 1.2) * (1 - airless * 0.8) }, day: Math.round(r.range(6, 60)) }
  return written ? asWritten(out, written, w, r) : out
}
/** A planet somebody wrote (src/planets) looks as it was written: its star, sky, sea and weather take the place of what the numbers would give. */
function asWritten(c, q, w, r) {
  const dark = !q.star.color, id = q.liquid?.id, kind = !q.liquid ? null : id === 'lava' ? 'lava' : q.liquid.frozen ? 'ice' : q.land === 'skyisles' || id === 'froth' ? 'cloud' : id === 'water' ? 'water' : id === 'acid' ? 'acid' : id === 'tar' || id === 'oil' || id === 'ink' ? 'ink' : 'other', soft = kind === 'cloud'
  Object.assign(c.star, { color: q.star.color ?? '#9fb4d8', size: Math.max(0.35, q.star.size ?? 1), power: q.star.power ?? 1, none: dark, second: q.star.second ? { color: q.star.second.color ?? q.star.second, size: 0.6, apart: 0.5, power: 0.25 } : null })
  Object.assign(c.sky, { zenith: q.sky.zenith, horizon: q.sky.horizon, nightZenith: q.sky.night, nightHorizon: mixHex(q.sky.night, q.sky.horizon, 0.34), haze: q.sky.haze, stars: Math.max(q.sky.stars, 0.35), cloudColor: mixHex('#ffffff', q.sky.horizon, 0.4), clouds: q.sky.haze > 0.7 ? 0.25 : c.sky.clouds }); c.air.haze = q.sky.haze
  c.liquid = q.liquid && { kind, id, name: q.liquid.name, color: soft ? q.land === 'skyisles' ? q.sky.horizon : q.liquid.color : q.liquid.color, deep: soft ? mixHex(q.sky.horizon, '#ffffff', 0.35) : q.liquid.deep, foam: kind === 'water' ? '#f2fbff' : mixHex(q.liquid.color, '#ffffff', 0.6), clear: q.liquid.clear ?? 0.5, waves: q.liquid.waves ?? 0.6, glow: q.liquid.glow ?? 0, glowColor: kind === 'lava' ? q.liquid.color : w.palettes[0].glow, frozen: !!q.liquid.frozen, soft, mirror: id === 'metal' }
  if (!c.liquid) c.rain = 0; else if (q.drowned) c.rain = 1; else c.rain = Math.max(c.rain, 0.3)
  c.weather = [...new Set(['clear', ...q.weather])]; c.day = q.day; if (q.land) { c.form = q.land; if (r.chance(0.6)) c.second = q.land } c.lush = Math.max(c.lush, 0.3); if (q.star.color === null) c.glowing = Math.max(c.glowing, 0.5)
  // What hangs there, where it can be drawn as something every sky may have: a giant or a black disc with its ring, or rings right across.
  const sp = q.sky.special, big = o => { c.moons.unshift({ azimuth: 0, height: 0.42, bands: 0, tilt: 0.35, seed: 7, color: '#d9b48a', ringed: false, size: 0.3, ahead: true, ...o }); c.moons.length = Math.min(3, c.moons.length) }
  if (sp === 'ring') c.rings ??= { tilt: 0.7, azimuth: r.range(-3, 3), color: mixHex(q.sky.horizon, '#fff3e0', 0.6) }; if (sp === 'giant') big({ size: 0.5, bands: 1, ringed: true }); if (sp === 'blackhole') big({ size: 0.16, color: '#020204', hole: true, ringed: true }); c.special = sp; return c
}
export { mixHex, lch, tune }
