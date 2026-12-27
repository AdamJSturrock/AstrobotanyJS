// Living ground: from a planet's chemistry to seamless maps of what it is covered in. No three.js here; src/three/ground.js draws it.
import { Rng } from '../core/rng.js'
import { hex, oklch, tune, toHex } from '../core/color.js'
import { clamp, mix, smooth } from '../core/math.js'
import { PLANETS, pigmentsOf, worldOf } from '../planet.js'
import { encodePNG } from '../pipeline/png.js'
import { buildZip } from '../pipeline/zip.js'
import { GROUNDS } from './kinds.js'

export { bakeGround } from './bake.js'
export { GROUNDS }
const asWorld = p => p?.palettes ? p : worldOf(typeof p === 'string' ? PLANETS[p] ?? { surface: p } : p ?? {})

/** What the ground knows of a world, 0..1 each: the numbers that decide which kinds feel at home. */
export function groundFacts(planet) {
  const w = asWorld(planet), p = w.planet, T = p.temperature, pig = pigmentsOf(p), has = (...e) => clamp(pig.filter(q => e.includes(q.el)).reduce((s, q) => s + 0.3 + q.rich * 0.12, 0)), is = (...s) => s.includes(w.surface) ? 1 : 0
  return { hot: smooth(300, 380, T), cold: Math.max(smooth(268, 215, T), is('ice') * 0.6), molten: w.matter.molten, wet: clamp(w.matter.wet + is('ocean') * 0.5), dry: Math.max(is('desert'), smooth(0.25, 0, w.matter.wet) * 0.35 * (1 - is('ice'))), life: clamp(is('earth') * 0.85 + is('jungle') + is('ocean') * 0.4 + is('rock') * 0.15 + is('cloud') * 0.3) * smooth(400, 320, T), ocean: is('ocean'), rock: is('rock') * 0.7 + is('lava') * 0.5 + is('desert') * 0.2, gas: is('gas', 'neptune', 'cloud'), dim: smooth(4300, 3000, p.starTemperature), carbon: clamp(p.carbide ?? 0), crystal: w.matter.crystal, salt: has('Na', 'Cl'), calcium: has('Ca'), metal: has('Ni', 'Co', 'Fe', 'Cr', 'Ti', 'Mn', 'Cu') * 0.6 }
}
/** The world's colours as ground wears them. Hex, so a recipe is plain JSON. */
function coloursOf(w, f, r) {
  const pig = pigmentsOf(w.planet), h = pig[0].hue, c = Math.max(pig[0].c, 0.05), q = pig[1] ?? { hue: h + r.pick([150, -120, 80]), c: 0.12 }, stemmed = tune(hex(w.palettes[0].stem), 0.1, 1), leaf = tune(stemmed, 0, 0.92), glow = hex(w.palettes[0].glow), glow2 = hex(w.palettes[0].glow2), o = (L, C, H) => oklch(clamp(L, 0.03, 0.97), Math.max(0, C), H)
  // Ground is quieter than what grows on it: the pigment tints the rock, and only seams, crystals and living skins wear it at full strength.
  const L = f.carbon > 0.4 ? 0.3 : f.molten > 0.5 ? 0.34 : f.cold > 0.6 ? 0.62 : 0.5 + f.hot * 0.06 + f.dry * 0.06, rc = 0.02 + c * (0.24 + f.dry * 0.08 + f.hot * 0.06), pc = Math.max(c, 0.11)
  // Rock keeps an earthy warmth of its own, leaning to the pigment: lit tops warmer, shadows cooler, so that no world is painted in one pot of colour.
  const lean = (a, b, t) => a + (((b - a + 540) % 360) - 180) * t, warm = f.cold > 0.6 ? 235 : f.carbon > 0.4 ? 280 : 58, rh = lean(warm, h, h > 20 && h < 110 ? 0.7 : 0.3)
  const out = { rock: o(L, rc * 0.95, rh), rockDark: o(L * 0.58, rc * 0.7, lean(rh, h, 0.5)), rockPale: o(mix(L, 0.92, 0.5), rc * 0.7, lean(rh, 75, 0.35)), pig: o(0.62, pc * 1.05, h), pig2: o(0.6, Math.max(q.c, 0.12), q.hue), leaf, leafDark: tune(leaf, -0.15, 0.9, -8), leafPale: tune(leaf, 0.24, 0.9, 22), glow, glow2, gem: hex(w.stuff.gem), lava: hex(w.stuff.lava), bone: o(0.87, 0.028 + c * 0.1, h + 20), wax: o(0.72, 0.09, lean(72, h, 0.18)), flesh: o(0.47, 0.095, 22 + r.range(-10, 10) + (h > 180 ? -12 : 4)), hide: o(0.5, 0.05 + c * 0.35, h + r.range(40, 90)), metal: o(0.62, 0.02 + c * 0.25, h), ice: o(0.93, 0.03, 215), iceDeep: o(0.46, 0.09, mix(225, h > 150 && h < 290 ? h : 225, 0.4)), bark: tune(hex(w.palettes[0].base), 0.18, 0.75, 6), coral: o(0.72, 0.13, r.pick([10, 30, 350, h])), spore: o(0.68, 0.1, r.pick([h, h + 40, 85])), goo: o(0.6, 0.17, r.pick([h, q.hue, h + 60])) }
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
  const picked = Object.keys(at).length ? r.weighted(at) : r.pick(['basalttiles', 'lichenpave', 'bonegravel', 'hoarfrost', 'combcrust'].filter(id => !not.includes(id)).slice(0, 2)), id = kind ?? picked, K = GROUNDS[id], c = coloursOf(w, f, new Rng('ground colours:' + (w.planet.seed ?? 0)))
  return { kind: id, name: K.name, about: K.about, seed, size: K.size, relief: K.relief, pulse: K.pulse, soft: K.soft, wind: K.wind, film: K.film, fire: clamp(f.molten), frost: f.cold * 0.35, dust: w.finish.dust * 0.4, wet: f.wet * 0.35, ...rest, colours: { ...c, ...colours } }
}
/** Four grounds that belong together, and the litter that gathers under plants: what lies flat, on slopes, in hollows and in patches. */
export function groundSet(planet, { seed = 1, ...kinds } = {}) {
  const w = asWorld(planet), used = [], pick = role => { const g = groundOf(w, { seed: `${seed}:${role}`, role, not: used, kind: kinds[role] }); used.push(g.kind); return g }
  return { flat: pick('flat'), slope: pick('slope'), low: pick('low'), patch: pick('patch'), litter: pick('litter') }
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
export { groundStains } from './stains.js'
export { layGround } from './lay.js'
export { looseMesh, looseThings } from './loose.js'
export { groundMask } from './mask.js'
