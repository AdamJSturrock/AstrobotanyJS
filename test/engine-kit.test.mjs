// Kits for game engines, and the plugins that read them (plugins/{godot,unity,unreal,blender}). What runs in an engine is not tested here:
// docs/ENGINES.md says what was. These tests keep the kit, its page of facts and the four readers in step.
import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { grow, KIT_VERSION, kitColliders, readZip, whatIsWrong } from '../src/index.js'
import { HELP, makeKit, readArgs } from '../tools/engine-kit.mjs'

const root = fileURLToPath(new URL('..', import.meta.url)), read = f => readFileSync(join(root, f), 'utf8'), text = b => new TextDecoder().decode(b)
const three = await import('three').catch(() => null), need = { skip: !three && 'three is not installed' }
const python = spawnSync('python3', ['--version']).status === 0
const made = three ? await makeKit({ family: 'skybell', seed: 7, triangles: 1500, texture: 64 }) : null, files = made && readZip(made.bytes)
/** A GLB's JSON and a reader for its accessors. */
function glb(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), n = v.getUint32(12, true), json = JSON.parse(text(b.subarray(20, 20 + n)))
  return { json, get(i, w) { const a = json.accessors[i], bv = json.bufferViews[a.bufferView], short = a.componentType === 5123, size = short ? 2 : 4, at = 28 + n + (bv.byteOffset ?? 0) + (a.byteOffset ?? 0), step = bv.byteStride ?? w * size; return Array.from({ length: a.count * w }, (_, k) => { const o = at + Math.floor(k / w) * step + k % w * size; return short ? v.getUint16(o, true) / 65535 : v.getFloat32(o, true) }) } }
}

test('a kit holds every file its page names, and the page is sound', need, () => {
  assert.deepEqual(whatIsWrong(made.kit, [...files.keys()]), []); assert.equal(made.kit.version, KIT_VERSION); assert.equal(made.kit.lods.length, 3); assert.equal(made.kit.moves, 'shader')
  assert.ok(made.kit.lods[0].triangles <= 1600 && made.kit.lods[2].triangles < made.kit.lods[1].triangles, 'each level is lighter'); assert.ok(made.kit.lods[0].until < made.kit.lods[1].until)
  assert.ok(![...files.keys()].some(f => /\.(cs|gd|py|hlsl|gdshader)$/.test(f)), 'loose scripts stay out unless asked for')
  assert.ok(JSON.parse(text(files.get('colliders.json'))).length > 0)
})
test('every level carries the sway numbers where the page says, beside the ones it had', need, () => {
  for (const l of made.kit.lods) {
    const g = glb(files.get(l.file)), A = g.json.meshes[0].primitives[0].attributes, one = g.get(A.TEXCOORD_1, 2), two = g.get(A.TEXCOORD_2, 2), three = g.get(A.TEXCOORD_3, 2), old = g.get(A._SWAY, 4)
    assert.ok(one.length / 2 === old.length / 4 && one.every((x, i) => x === old[i >> 1 << 2 | i & 1]) && two.every((x, i) => x === old[(i >> 1 << 2) + 2 + (i & 1)]), `${l.file}: the same numbers twice`)
    assert.ok(Math.max(...two.filter((_, i) => !(i & 1))) > 0.05, 'its tendrils swing'); assert.ok(Math.max(...three) > 0.9 && three.every((x, i) => !(i & 1) || x === 0), 'along runs to 1')
  }
})
test('only kits carry them: a plain GLB is as it was', need, async () => {
  const { exportGLB } = await import('../src/three/export.js'), b = new Uint8Array(await (await exportGLB({ family: 'skybell', seed: 7 }, { detail: 0.05, animate: false })).arrayBuffer())
  assert.deepEqual(Object.keys(glb(b).json.meshes[0].primitives[0].attributes).sort(), ['COLOR_0', 'NORMAL', 'POSITION', '_SWAY'])
})
test('a tree collides with its trunk, not with its crown', () => {
  const d = grow({ family: 'kincherrybloom', seed: 3 }, { detail: 0.1 }), c = kitColliders(d); assert.ok(c.length > 1 && c[0].radius < d.height * 0.1, `${c.length} capsules, the first ${c[0].radius} m wide`)
  for (const q of c) { assert.ok(Math.abs(Math.hypot(...q.axis) - 1) < 1e-3); assert.ok(q.height >= q.radius * 2) }
})
test('a damaged page is refused, with the reason', need, () => {
  const bad = change => whatIsWrong({ ...structuredClone(made.kit), ...change }, [...files.keys()]).join(' ')
  assert.match(bad({ version: 99 }), /version 99/); assert.match(bad({ format: 'x' }), /format/); assert.match(bad({ stem: '../up' }), /stem/); assert.match(bad({ lods: [] }), /no levels/)
  assert.match(bad({ lods: [{ file: '../../x.glb', triangles: 1, screenHeight: 0 }] }), /outside the kit/); assert.match(bad({ colliders: 'gone.json' }), /missing/); assert.deepEqual(whatIsWrong(null), ['kit.json is not an object.'])
})
test('the command line says plainly what is wrong with it', () => {
  assert.throws(() => readArgs(['--famly', 'x']), /do not know "--famly"/); assert.throws(() => readArgs(['--seed']), /needs a value/); assert.throws(() => readArgs(['--seed', 'x']), /whole number/); assert.throws(() => readArgs(['--engine', 'cry']), /one of/)
  assert.equal(readArgs(['--family', 'skybell', '--seed', '7']).seed, 7); assert.match(HELP, /--family/)
  const run = spawnSync(process.execPath, [join(root, 'tools/engine-kit.mjs'), '--family', 'nope'], { encoding: 'utf8' }); assert.equal(run.status, 1); assert.match(run.stderr, /no family called "nope"/)
})

const PLUGINS = {
  godot: ['addons/astrobotany/plugin.cfg', 'addons/astrobotany/plugin.gd', 'addons/astrobotany/kit.gd', 'addons/astrobotany/plant.gd', 'addons/astrobotany/scatter.gd', 'addons/astrobotany/sway.gdshaderinc', 'addons/astrobotany/plant.gdshaderinc', 'addons/astrobotany/plant_solid.gdshader', 'addons/astrobotany/plant_thin.gdshader', 'addons/astrobotany/plant_glass.gdshader'],
  unity: ['package.json', 'Runtime/Astrobotany.asmdef', 'Runtime/AstrobotanyPlant.cs', 'Runtime/Shaders/AstrobotanyPlant.shader', 'Runtime/Shaders/AstrobotanyPasses.hlsl', 'Runtime/Shaders/AstrobotanySway.hlsl', 'Editor/Astrobotany.Editor.asmdef', 'Editor/Kit.cs', 'Editor/GrowWindow.cs', 'Editor/TerrainPlants.cs'].map(f => 'com.astrobotany.importer/' + f),
  unreal: ['Astrobotany.uplugin', 'Content/Python/init_unreal.py', 'Content/Python/astrobotany.py', 'Content/Python/astrobotany_kit.py', 'Content/Python/astrobotany_sway.hlsl'].map(f => 'Astrobotany/' + f),
  blender: ['blender_manifest.toml', '__init__.py', 'kit.py', 'graph.py', 'wind.py', 'scatter.py'].map(f => 'astrobotany/' + f),
}
test('every plugin is whole, reads this version of the kit, and has a guide in five steps', () => {
  for (const [name, list] of Object.entries(PLUGINS)) {
    for (const f of list) assert.ok(existsSync(join(root, 'plugins', name, f)), `plugins/${name}/${f}`)
    const guide = read(`plugins/${name}/README.md`); for (let i = 1; i <= 5; i++) assert.match(guide, new RegExp(`^${i}\\. `, 'm'), `${name}: step ${i}`)
    const said = list.map(f => read(`plugins/${name}/${f}`)).join('\n').match(/(?:const VERSION := |const int Version = |^VERSION = )(\d+)/m); assert.equal(+said?.[1], KIT_VERSION, `${name} reads version ${said?.[1]}`)
  }
  for (const [name, engine] of [['unity', 'Unity'], ['unreal', 'Unreal']]) assert.match(read(`plugins/${name}/README.md`), new RegExp(`not yet run in ${engine}`, 'i'), `${name} says so`)
})
test('the manifests are what each engine asks for', () => {
  const p = JSON.parse(read('plugins/unity/com.astrobotany.importer/package.json')); assert.match(p.name, /^[a-z0-9.-]+$/); assert.match(p.version, /^\d+\.\d+\.\d+$/); assert.ok(p.dependencies['com.unity.cloud.gltfast'])
  for (const f of ['Runtime/Astrobotany', 'Editor/Astrobotany.Editor']) JSON.parse(read(`plugins/unity/com.astrobotany.importer/${f}.asmdef`))
  const u = JSON.parse(read('plugins/unreal/Astrobotany/Astrobotany.uplugin')); assert.equal(u.FileVersion, 3); assert.ok(!u.Modules, 'nothing to compile'); assert.ok(u.Plugins.some(q => q.Name === 'PythonScriptPlugin' && q.Enabled))
  const cfg = read('plugins/godot/addons/astrobotany/plugin.cfg'); for (const k of ['name', 'description', 'author', 'version', 'script']) assert.match(cfg, new RegExp(`^${k}="[^"]+"`, 'm'))
  const b = read('plugins/blender/astrobotany/blender_manifest.toml'); for (const k of ['schema_version', 'id', 'version', 'name', 'tagline', 'maintainer', 'type', 'blender_version_min']) assert.match(b, new RegExp(`^${k} = "[^"]+"`, 'm')); assert.match(b, /^license = \["SPDX:/m)
})
test('Unity and Unreal share one text of the wind', () => assert.equal(read('plugins/unreal/Astrobotany/Content/Python/astrobotany_sway.hlsl'), read('plugins/unity/com.astrobotany.importer/Runtime/Shaders/AstrobotanySway.hlsl')))
test('the Python is Python, and the Unreal reader reads a kit', { skip: !python && 'python3 is not installed' }, () => {
  const all = [...PLUGINS.unreal.map(f => `plugins/unreal/${f}`), ...PLUGINS.blender.map(f => `plugins/blender/${f}`)].filter(f => f.endsWith('.py')).map(f => join(root, f))
  execFileSync('python3', ['-c', 'import sys\nfor f in sys.argv[1:]: compile(open(f, encoding="utf-8").read(), f, "exec")', ...all])
  if (!made) return
  const dir = mkdtempSync(join(tmpdir(), 'astro-kit-'))
  try {
    writeFileSync(join(dir, 'kit.zip'), made.bytes)
    const out = JSON.parse(execFileSync('python3', ['-B', '-c', 'import sys, json\nsys.path.insert(0, sys.argv[1])\nimport astrobotany_kit as k\nkit, shapes, home = k.unpack(sys.argv[2], sys.argv[3])\nprint(json.dumps([kit["stem"], k.capsules(shapes)[0], k.parameters(kit), k.wind_code()]))', join(root, 'plugins/unreal/Astrobotany/Content/Python'), join(dir, 'kit.zip'), dir], { encoding: 'utf8' }))
    assert.equal(out[0], made.kit.stem); const c = JSON.parse(text(files.get('colliders.json')))[0]; assert.ok(Math.abs(out[1].center[2] - c.center[1] * 100) < 0.01, 'metres and y up become centimetres and z up')
    assert.equal(out[2].swing, made.kit.wind.swing); assert.ok(!/AstroPlant|ASTRO_TAU|#|\bq\./.test(out[3]), 'nothing a Custom node cannot hold')
  } finally { rmSync(dir, { recursive: true, force: true }) }
})
