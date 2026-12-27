#!/usr/bin/env node
// Grows a plant and packs it for a game engine: node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip
// The zip is what the plugins in plugins/{godot,unity,unreal,blender} import (docs/ENGINES.md), and they can call this themselves.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const HELP = `Grows a plant and packs it for Godot, Unity, Unreal or Blender.

  node tools/engine-kit.mjs --family skybell --seed 7 --out skybell.zip
  node tools/engine-kit.mjs --say "a glowing bell tree" --out bells.zip
  node tools/engine-kit.mjs --list

  --family <id>       which kind of plant (--list shows them all)
  --seed <number>     which one of that kind (1)
  --say <words>       instead of a family: describe the plant in plain words
  --genome <file>     instead of a family: a genome saved as JSON
  --out <file.zip>    where the kit goes (<family>-<seed>.zip)
  --triangles <n>     the most the nearest level may have (24000); each further level has a third of the one before
  --texture <pixels>  the nearest level's pictures: 256, 512, 1024 or 2048 (1024)
  --cards             the farthest level is leaves drawn on cards, for plants that can
  --bones             a skeleton with a wind clip, instead of the wind shader
  --extras            also what it releases, what can be picked and how it behaves, as plant.json
  --engine <name>     also put that engine's loose scripts in: blender, godot, unity, unreal, threejs
  --one               only the nearest level
  --quiet             print nothing but errors
The last line printed is JSON: { "ok": true, "out": "...", "name": "...", "triangles": [ ... ] }`

const FLAGS = new Set(['cards', 'bones', 'extras', 'one', 'quiet', 'list', 'help']), WORDS = new Set(['family', 'seed', 'say', 'genome', 'out', 'triangles', 'texture', 'engine']), ENGINES = ['blender', 'godot', 'unity', 'unreal', 'threejs', 'any']
/** The command line as an object. Throws a plain sentence on anything it does not know. */
export function readArgs(argv) {
  const o = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], k = a.startsWith('--') ? a.slice(2) : ''
    if (FLAGS.has(k)) o[k] = true
    else if (WORDS.has(k)) { if (argv[i + 1] === undefined || argv[i + 1].startsWith('--')) throw new Error(`${a} needs a value after it.`); o[k] = argv[++i] }
    else throw new Error(`I do not know "${a}". Run with --help to see what there is.`)
  }
  const whole = (k, from, lo, hi) => { const n = Number(o[k] ?? from); if (!Number.isInteger(n) || n < lo || n > hi) throw new Error(`--${k} must be a whole number from ${lo} to ${hi}, not "${o[k]}".`); o[k] = n }
  whole('seed', 1, 0, 2 ** 32 - 1); whole('triangles', 24000, 300, 500000); whole('texture', 1024, 64, 4096)
  if (o.engine && !ENGINES.includes(o.engine)) throw new Error(`--engine is one of ${ENGINES.join(', ')}, not "${o.engine}".`)
  return o
}

/** makeKit(options) -> { bytes, kit, genome }: the options of the command line, by name. */
export async function makeKit({ family, seed = 1, say, genome, triangles = 24000, texture = 1024, cards = false, bones = false, extras = false, one = false, engine = 'any' }) {
  const lib = await import('../src/index.js'), { exportEngineKit } = await import('../src/three/export.js').catch(e => { throw new Error(e.code === 'ERR_MODULE_NOT_FOUND' ? 'three is not installed. Run "npm install" in the AstrobotanyJS folder once.' : e.message) })
  let plant = genome ?? null
  if (!plant && say) { const best = lib.describe(say, { count: 1, seed }).matches[0]; if (!best) throw new Error(`I found no plant for "${say}". Try other words, or --list.`); plant = best.genome }
  if (!plant) {
    if (!family) throw new Error('Which plant? Give --family, --say or --genome. --list shows the families.')
    if (!lib.FAMILIES.has(family)) { const near = [...lib.FAMILIES.keys()].filter(id => id.includes(family.toLowerCase()) || family.toLowerCase().includes(id)).slice(0, 6); throw new Error(`There is no family called "${family}".${near.length ? ` Did you mean ${near.join(', ')}?` : ' --list shows them all.'}`) }
    plant = { family, seed }
  }
  const blob = await exportEngineKit(plant, { engine, triangles, detail: Math.min(0.9, Math.max(0.3, triangles / 50000)), textureSize: texture, textures: true, lods: !one, cards, rig: bones, animate: bones, colliders: true, ...(extras ? { features: { effects: true, harvest: true, behaviours: true } } : {}) })
  const bytes = new Uint8Array(await blob.arrayBuffer()), files = lib.readZip(bytes), kit = JSON.parse(new TextDecoder().decode(files.get('kit.json'))), bad = lib.whatIsWrong(kit, [...files.keys()])
  if (bad.length) throw new Error(`The kit came out wrong: ${bad.join(' ')}`)
  return { bytes, kit, genome: JSON.parse(new TextDecoder().decode(files.get('genome.json'))) }
}

async function main(argv) {
  const o = readArgs(argv), say = o.quiet ? () => {} : console.log
  if (o.help || !argv.length) return console.log(HELP)
  if (o.list) { const { FAMILIES } = await import('../src/index.js'); for (const f of FAMILIES.values()) console.log(`${f.id.padEnd(20)} ${f.name.padEnd(24)} ${f.habitat}`); return }
  if (o.genome) { if (!existsSync(o.genome)) throw new Error(`There is no file ${o.genome}.`); o.genome = JSON.parse(readFileSync(o.genome, 'utf8')) }
  const t = Date.now(); say('Growing...')
  const { bytes, kit } = await makeKit(o), out = resolve(o.out ?? `${kit.family}-${kit.seed}.zip`)
  // Written beside it and then renamed, so an engine that watches the folder never sees half a file.
  mkdirSync(dirname(out), { recursive: true }); writeFileSync(out + '.part', bytes); renameSync(out + '.part', out)
  say(`${kit.name}, ${(bytes.length / 1e6).toFixed(1)} MB, ${kit.lods.map(l => l.triangles).join(' / ')} triangles, ${((Date.now() - t) / 1000).toFixed(1)} s`)
  console.log(JSON.stringify({ ok: true, out, name: kit.name, stem: kit.stem, triangles: kit.lods.map(l => l.triangles) }))
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main(process.argv.slice(2)).catch(e => { console.error(e.message); process.exitCode = 1 })
