// Ground as files: seamless PNGs named and packed the way each engine looks for them. Apart from index.js so that a worker can write them too.
import { encodeGrey, encodePNG } from '../pipeline/png.js'
import { buildZip } from '../pipeline/zip.js'

const flip = a => { const o = a.slice(); for (let i = 1; i < o.length; i += 4) o[i] = 255 - o[i]; return o }
/** Four one-byte maps in one picture; a number fills a channel. */
const packed = (n, r, g, b, a = 255) => { const o = new Uint8Array(n * n * 4), at = (q, i) => typeof q === 'function' ? q(i) : typeof q === 'number' ? q : q[i]; for (let i = 0; i < n * n; i++) { o[i * 4] = at(r, i); o[i * 4 + 1] = at(g, i); o[i * 4 + 2] = at(b, i); o[i * 4 + 3] = at(a, i) } return o }
const camel = m => m.recipe.name.replace(/[^A-Za-z]+(.)?/g, (_, c = '') => c.toUpperCase()), snake = m => m.recipe.kind
/** What each engine calls a map, and how it wants it: [end of the file name, the pixels]. name(maps) is the start of it. */
export const ENGINE_MAPS = {
  any: { name: m => m.recipe.kind + '-', maps: { colour: m => m.colour, normal: m => m.normal, roughness: m => m.roughness, height: m => m.height16 ?? m.height, occlusion: m => m.occlusion, metal: m => m.metal, glow: m => m.glow }, how: 'Colour and glow are sRGB; load the others as linear (non-colour) data. Normals are OpenGL style (green up). Heights are 16 bit.' },
  unity: { name: m => camel(m) + '_', maps: { BaseMap: m => m.colour, NormalMap: m => m.normal, MaskMap: m => packed(m.size, m.metal, m.occlusion, 128, i => 255 - m.roughness[i]), HeightMap: m => m.height16 ?? m.height, EmissionMap: m => m.glow }, how: 'Unity (URP and HDRP Lit, Terrain Layers): NormalMap: Texture Type "Normal map". MaskMap and HeightMap: turn "sRGB" off. MaskMap holds metallic (R), occlusion (G), detail (B) and smoothness (A).' },
  unreal: { name: m => 'T_' + camel(m) + '_', maps: { BC: m => m.colour, N: m => flip(m.normal), ORM: m => packed(m.size, m.occlusion, m.roughness, m.metal), H: m => m.height16 ?? m.height, E: m => m.glow }, how: 'Unreal: N is already in DirectX style (green down); compression "Normalmap". ORM: compression "Masks", sRGB off: occlusion (R), roughness (G), metallic (B). H: sRGB off.' },
  godot: { name: m => snake(m) + '_', maps: { albedo: m => m.colour, normal: m => m.normal, roughness: m => m.roughness, metallic: m => m.metal, ao: m => m.occlusion, height: m => m.height, emission: m => m.glow }, how: 'Godot 4 (StandardMaterial3D): drop each on the slot of the same name; import the normal as "Normal Map". For the Height slot turn on "Flip" if hollows look like bumps.' },
  blender: { name: m => camel(m) + '_', maps: { Base_Color: m => m.colour, Normal: m => m.normal, Roughness: m => m.roughness, Metallic: m => m.metal, Displacement: m => m.height16 ?? m.height, AO: m => m.occlusion, Emission: m => m.glow }, how: 'Blender: with the Node Wrangler add-on, select the Principled BSDF, press Ctrl+Shift+T and pick all the files. Everything but Base_Color and Emission is Non-Color.' },
}
const setFor = engine => { const e = ENGINE_MAPS[engine]; if (!e) throw new RangeError(`Unknown engine "${engine}". One of: ${Object.keys(ENGINE_MAPS).join(', ')}`); return e }
const write = (a, n) => a.length === n * n ? encodeGrey(a, n, n) : encodePNG(a, n, n)

/** groundPNGs(maps, { engine = 'any', name }) -> [{ name, data }]: the maps as PNG files. engine: any, unity, unreal, godot or blender. */
export async function groundPNGs(maps, options = {}) {
  const { engine = 'any', name } = typeof options === 'string' ? { name: options } : options, e = setFor(engine), start = name ? name + (engine === 'any' ? '-' : '_') : e.name(maps), out = []
  for (const [k, f] of Object.entries(e.maps)) out.push({ name: `${start}${k}.png`, data: await write(f(maps), maps.size) }); return out
}
/** groundZip(maps | [maps], { title, engine = 'any' }) -> Uint8Array: the PNG sets, a folder each, with their recipes and a note on how to load them. */
export async function groundZip(list, options = {}) {
  const { title = 'Alien ground', engine = 'any' } = typeof options === 'string' ? { title: options } : options, files = [], all = [].concat(list), seen = {}, how = setFor(engine).how
  for (const m of all) { const n = seen[m.recipe.kind] = (seen[m.recipe.kind] ?? 0) + 1, dir = m.recipe.kind + (n > 1 ? `-${n}` : ''); for (const f of await groundPNGs(m, { engine })) files.push({ name: `${dir}/${f.name}`, data: f.data }); files.push({ name: `${dir}/${dir}.json`, data: JSON.stringify(m.recipe, null, 2) }) }
  files.push({ name: 'README.txt', data: `${title}\n\n${all.map(m => `${m.recipe.name}: one tile is ${m.metres} m wide, its height map spans ${m.relief} m, ${m.size} pixels.`).join('\n')}\n\nEvery map repeats without a seam.\n${how}\nMade with AstrobotanyJS: https://github.com/AdamJSturrock/AstrobotanyJS (the textures are yours to use).\n` })
  return buildZip(files)
}
