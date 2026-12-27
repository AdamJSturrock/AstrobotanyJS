// Living ground: from a planet's chemistry to seamless maps of what it is covered in. No three.js here; src/three/ground.js draws it.
import { Rng } from '../core/rng.js'
import { hex, oklch, tune, blend, toHex } from '../core/color.js'
import { clamp, mix, smooth } from '../core/math.js'
import { PLANETS, pigmentsOf, worldOf } from '../planet.js'
import { encodePNG } from '../pipeline/png.js'
import { buildZip } from '../pipeline/zip.js'
import { GROUNDS } from './kinds.js'
import { Tile } from './tile.js'

export { GROUNDS }
const asWorld = p => p?.palettes ? p : worldOf(typeof p === 'string' ? PLANETS[p] ?? { surface: p } : p ?? {})

/** What the ground knows of a world, 0..1 each: the numbers that decide which kinds feel at home. */
export function groundFacts(planet) {
  const w = asWorld(planet), p = w.planet, T = p.temperature, pig = pigmentsOf(p), has = (...e) => clamp(pig.filter(q => e.includes(q.el)).reduce((s, q) => s + 0.3 + q.rich * 0.12, 0)), is = (...s) => s.includes(w.surface) ? 1 : 0
  return { hot: smooth(300, 380, T), cold: Math.max(smooth(268, 215, T), is('ice') * 0.6), molten: w.matter.molten, wet: clamp(w.matter.wet + is('ocean') * 0.5), dry: Math.max(is('desert'), smooth(0.25, 0, w.matter.wet) * 0.35 * (1 - is('ice'))), life: clamp(is('earth') * 0.85 + is('jungle') + is('ocean') * 0.4 + is('rock') * 0.15 + is('cloud') * 0.3) * smooth(400, 320, T), ocean: is('ocean'), rock: is('rock') * 0.7 + is('lava') * 0.5 + is('desert') * 0.2, gas: is('gas', 'neptune', 'cloud'), dim: smooth(4300, 3000, p.starTemperature), carbon: clamp(p.carbide ?? 0), crystal: w.matter.crystal, salt: has('Na', 'Cl'), calcium: has('Ca'), metal: has('Ni', 'Co', 'Fe', 'Cr', 'Ti', 'Mn', 'Cu') * 0.6 }
}
/** The world's colours as ground wears them. Hex, so a recipe is plain JSON. */
function coloursOf(w, f, r) {
  const pig = pigmentsOf(w.planet), h = pig[0].hue, c = Math.max(pig[0].c, 0.05), q = pig[1] ?? { hue: h + r.pick([150, -120, 80]), c: 0.12 }, leaf = tune(hex(w.palettes[0].stem), 0.06, 1.25), glow = hex(w.palettes[0].glow), glow2 = hex(w.palettes[0].glow2), o = (L, C, H) => oklch(clamp(L, 0.03, 0.97), Math.max(0, C), H)
  // Ground is quieter than what grows on it: the pigment tints the rock, and only seams, crystals and living skins wear it at full strength.
  const L = f.carbon > 0.4 ? 0.3 : f.molten > 0.5 ? 0.34 : f.cold > 0.6 ? 0.62 : 0.5 + f.hot * 0.06 + f.dry * 0.06, rc = 0.02 + c * (0.24 + f.dry * 0.08 + f.hot * 0.06), pc = Math.max(c, 0.11)
  const out = { rock: o(L, rc, h), rockDark: o(L * 0.58, rc, mix(h, 40, h > 200 ? 0 : 0.25) - 8), rockPale: o(mix(L, 0.92, 0.5), rc * 0.75, h + 8), pig: o(0.62, pc * 1.05, h), pig2: o(0.6, Math.max(q.c, 0.12), q.hue), leaf, leafDark: tune(leaf, -0.14, 0.95, -8), leafPale: tune(leaf, 0.24, 0.9, 22), glow, glow2, gem: hex(w.stuff.gem), lava: hex(w.stuff.lava), bone: o(0.87, 0.028 + c * 0.1, h + 20), wax: o(0.74, 0.1, mix(75, h, 0.35)), flesh: o(0.5, 0.125, 16 + r.range(-12, 12) + (h > 180 ? -22 : 6)), hide: o(0.5, 0.05 + c * 0.35, h + r.range(40, 90)), metal: o(0.62, 0.02 + c * 0.25, h), ice: o(0.93, 0.03, 215), iceDeep: o(0.46, 0.09, mix(225, h > 150 && h < 290 ? h : 225, 0.4)), bark: tune(hex(w.palettes[0].base), 0.18, 0.75, 6), coral: o(0.72, 0.13, r.pick([10, 30, 350, h])), spore: o(0.68, 0.1, r.pick([h, h + 40, 85])), goo: o(0.6, 0.17, r.pick([h, q.hue, h + 60])) }
  for (const k in out) out[k] = toHex(out[k])
  return out
}

/**
 * groundOf(planet | world, { seed, kind }) -> a recipe: plain numbers and hex colours that bakeGround turns into maps, the same every time.
 * Without a kind the planet chooses, by its water, heat, cold, carbon and what its rock is made of. role limits the choice to flat, slope, low, patch or litter.
 * Anything in the recipe can be set: { size (metres a tile covers), relief (metres high), colours: { rock, pig, glow, ... }, frost, dust, wet }.
 */
export function groundOf(planet, { seed = 1, kind, role, not = [], colours, ...rest } = {}) {
  const w = asWorld(planet), f = groundFacts(w), r = new Rng(`ground:${w.planet.seed ?? 0}:${seed}`)
  if (kind && !GROUNDS[kind]) throw new RangeError(`Unknown ground "${kind}". Kinds: ${Object.keys(GROUNDS).join(', ')}`)
  const at = {}; for (const [id, k] of Object.entries(GROUNDS)) if ((role ? k.role.includes(role) : !k.role.includes('litter')) && !not.includes(id)) { const v = k.fits(f); if (v > 0.12) at[id] = v ** 1.6 * (role && k.role[0] === role ? 1.6 : 1) }
  const picked = Object.keys(at).length ? r.weighted(at) : r.pick(['basalttiles', 'lichenpave']), id = kind ?? picked, K = GROUNDS[id], c = coloursOf(w, f, new Rng('ground colours:' + (w.planet.seed ?? 0)))
  return { kind: id, name: K.name, about: K.about, seed, size: K.size, relief: K.relief, pulse: K.pulse, soft: K.soft, fire: clamp(f.molten), frost: f.cold * 0.35, dust: w.finish.dust * 0.4, wet: f.wet * 0.35, ...rest, colours: { ...c, ...colours } }
}
/** Four grounds that belong together, and the litter that gathers under plants: what lies flat, on slopes, in hollows and in patches. */
export function groundSet(planet, { seed = 1, ...kinds } = {}) {
  const w = asWorld(planet), used = [], pick = role => { const g = groundOf(w, { seed: `${seed}:${role}`, role, not: used, kind: kinds[role] }); used.push(g.kind); return g }
  return { flat: pick('flat'), slope: pick('slope'), low: pick('low'), patch: pick('patch'), litter: pick('litter') }
}

/**
 * bakeGround(recipe, { size: 512 }) -> { size, metres, relief, colour, normal, glow (RGBA), roughness, height, occlusion, metal (one byte a pixel) }.
 * Every map repeats without a seam. colour and glow are sRGB, the others linear; normal is OpenGL style (green up, towards the top of the picture); height 0..255 spans relief metres.
 */
export function bakeGround(recipe, { size = 512 } = {}) {
  const K = GROUNDS[recipe.kind]; if (!K) throw new RangeError(`Unknown ground "${recipe.kind}"`); if (!(size >= 32 && size <= 4096)) throw new RangeError('size must be 32 to 4096')
  const t = new Tile(size, `${recipe.kind}:${recipe.seed}`), n = size, N = n * n, c = {}; for (const k in recipe.colours) c[k] = hex(recipe.colours[k]); c.fire = recipe.fire ?? 0
  K.make(t, c, recipe)
  let lo = Infinity, hi = -Infinity; for (let i = 0; i < N; i++) { const h = t.h[i]; if (h < lo) lo = h; if (h > hi) hi = h } const k = 1 / Math.max(1e-6, hi - lo); for (let i = 0; i < N; i++) t.h[i] = (t.h[i] - lo) * k
  // Weather: frost and dust settle on what stands up, water darkens and polishes what lies low.
  const soft = t.blur(t.h, 0.02), wide = t.blur(t.h, 0.07), { frost = 0, dust = 0, wet = 0 } = recipe, patchy = frost + dust + wet > 0.02 ? t.fbm(3, 5) : null, pale = blend(c.rockPale, c.bone, 0.4), rime = blend(c.ice, [0.95, 0.96, 1], 0.6)
  if (patchy) for (let i = 0; i < N; i++) { const up = t.h[i] - soft[i], lay = smooth(-0.02, 0.16, up + patchy[i] * 0.12); if (frost) { const a = frost * lay; t.ink(i, rime, a); t.rough[i] = mix(t.rough[i], 0.5, a) } if (dust) { const a = dust * smooth(0.06, -0.12, up + patchy[i] * 0.15); t.ink(i, pale, a * 0.8); t.rough[i] = mix(t.rough[i], 0.95, a) } if (wet) { const a = wet * smooth(0.05, -0.2, t.h[i] - wide[i] + patchy[i] * 0.2); t.shade(i, 1 - a * 0.5); t.rough[i] = mix(t.rough[i], 0.12, a) } }
  const out = { recipe, size, metres: recipe.size, relief: recipe.relief, colour: new Uint8Array(N * 4), normal: new Uint8Array(N * 4), glow: new Uint8Array(N * 4), roughness: new Uint8Array(N), height: new Uint8Array(N), occlusion: new Uint8Array(N), metal: new Uint8Array(N) }
  const h = t.h, px = recipe.size / n, s = recipe.relief / (2 * px), a1 = t.blur(h, 0.006), byte = x => Math.max(0, Math.min(255, Math.round(x * 255))), srgb = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055, dip = recipe.relief / recipe.size
  for (let y = 0, i = 0; y < n; y++) {
    const u = ((y + n - 1) % n) * n, d = ((y + 1) % n) * n
    for (let x = 0; x < n; x++, i++) {
      const l = (x + n - 1) % n, r = (x + 1) % n, m = y * n, gx = (h[m + l] - h[m + r]) * s, gy = (h[d + x] - h[u + x]) * s, q = 1 / Math.sqrt(1 + gx * gx + gy * gy), j = i * 4
      // Two sizes of shade: the crevice a thing sits in, and the hollow around that. dip turns heights into slopes.
      const near = Math.max(0, a1[i] - h[i]) * dip / 0.006, far = Math.max(0, soft[i] - h[i]) * dip / 0.02, all = Math.max(0, wide[i] - h[i]) * dip / 0.07, ao = 1 / (1 + near * 0.55 + far * 0.9 + all * 1.1), lift = 1 + clamp((h[i] - a1[i]) * dip / 0.006, -0.5, 0.6) * 0.22, cav = lift * (0.8 + 0.2 * ao)
      for (let k = 0; k < 3; k++) { out.colour[j + k] = byte(srgb(clamp(t.rgb[i * 3 + k] * cav, 0.002, 0.95))); out.glow[j + k] = byte(srgb(clamp(t.lit[i * 3 + k]))) }
      out.colour[j + 3] = out.glow[j + 3] = out.normal[j + 3] = 255
      out.normal[j] = byte(gx * q * 0.5 + 0.5); out.normal[j + 1] = byte(gy * q * 0.5 + 0.5); out.normal[j + 2] = byte(q * 0.5 + 0.5)
      out.roughness[i] = byte(clamp(t.rough[i], 0.035, 1)); out.height[i] = byte(h[i]); out.occlusion[i] = byte(ao); out.metal[i] = byte(t.metal[i])
    }
  }
  return out
}

const grey = a => { const o = new Uint8Array(a.length * 4); for (let i = 0; i < a.length; i++) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = a[i]; o[i * 4 + 3] = 255 } return o }
/** groundPNGs(maps) -> [{ name, data }]: colour, normal, roughness, height, occlusion, metal and glow as PNG files, named after their kind. */
export async function groundPNGs(maps, name = maps.recipe.kind) {
  const out = []; for (const k of ['colour', 'normal', 'roughness', 'height', 'occlusion', 'metal', 'glow']) out.push({ name: `${name}-${k}.png`, data: await encodePNG(maps[k].length === maps.size ** 2 ? grey(maps[k]) : maps[k], maps.size, maps.size) })
  return out
}
/** groundZip([maps, ...] | maps) -> Uint8Array: the PNG sets with their recipes and a short note on how to use them. */
export async function groundZip(list, title = 'Alien ground') {
  const files = [], all = [].concat(list), seen = {}
  for (const m of all) { const n = seen[m.recipe.kind] = (seen[m.recipe.kind] ?? 0) + 1, name = m.recipe.kind + (n > 1 ? `-${n}` : ''); for (const f of await groundPNGs(m, name)) files.push({ name: `${name}/${f.name}`, data: f.data }); files.push({ name: `${name}/${name}.json`, data: JSON.stringify(m.recipe, null, 2) }) }
  files.push({ name: 'README.txt', data: `${title}\n\n${all.map(m => `${m.recipe.name}: one tile is ${m.metres} m wide, its height map spans ${m.relief} m, ${m.size} pixels.`).join('\n')}\n\nEvery map repeats without a seam. Colour and glow are sRGB; load the others as linear (non-colour) data.\nNormals are OpenGL style (+Y up). For Unreal or other DirectX style engines, flip the green channel.\nMade with AstrobotanyJS: https://github.com/AdamJSturrock/AstrobotanyJS (the textures are yours to use).\n` })
  return buildZip(files)
}
export { rootNetwork } from './roots.js'
export { groundMask } from './mask.js'
