// A small stand-in for Spawn, for test/spawn.test.mjs and tools/spawn-look.mjs: just the calls the mod makes, answered the way
// ProcThreeTree's mod uses them (its plugins/spawn is our only working example) and Spawn's public notes describe them. It is
// not Spawn. What passes here can still fail there.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

// ---- The game's side
/** Loads a built mod folder into fresh fake globals. saved: files the game already holds. One host at a time. */
export async function openHost(folder, { touch = false, width = 1200, height = 800, builds = true, saved = {} } = {}) {
  const things = new Set(), hooks = { frame: [], gpu: [], keydown: [] }, store = { ...saved }, writes = [], workers = [], warnings = []
  const wrap = o => { // a field given as a plain value opens into what the engine hands back
    if (o.at) o.at = Array.isArray(o.at) ? { space: o.at[0], x: o.at[1], y: o.at[2], z: o.at[3] } : o.at
    for (const k of ['size', 'rotation']) if (Array.isArray(o[k])) o[k] = { x: o[k][0], y: o[k][1], z: o[k][2] }
    if (o.press) o.press = { pressed: false }; if (o.scroll) o.scroll = { y: 0, ...o.scroll }; if (o.textInput) o.textInput = { focused: false }; if (o.hover) o.hover = { on: false }
    if (o['mods/astrobotany/tree']) o['mods/astrobotany/tree'] = { variant: 0, colour: 0, seed: 1, grown: 0, ...o['mods/astrobotany/tree'] }
    return o
  }
  const spawn = o => { const t = wrap({ ...o }); t.children = (o.children ?? []).map(c => things.has(c) ? c : spawn(c)); for (const c of t.children) c.parent = t; things.add(t); return t }
  const destroy = t => { things.delete(t); for (const c of t.children ?? []) destroy(c); for (const k of ['press', 'textInput', 'scroll', 'hover']) delete t[k] }
  const pointer = { touch, x: width - 200, y: 200, down: false, at: null, origin: { x: 0, y: 2, z: 0 } }
  const load = text => { // a garden file: one thing to a line
    for (const line of text.split('\n')) { const m = /^(\w+): \{ (.*) \}$/.exec(line); if (!m) continue; const json = m[2].replace(/([\w/]+):/g, '"$1":'); spawn(JSON.parse(`{${json}}`)) }
  }
  class Canvas { constructor(w, h) { this.width = w; this.height = h; this.data = null } getContext() { return { putImageData: im => { this.data = im.data } } } }
  class Workers { // the real worker file, run here a turn later
    constructor(path) {
      this.path = path; workers.push(this); this.waiting = []
      const own = { postMessage: data => setImmediate(() => this.onmessage?.({ data })) }
      this.ready = bundled(join(folder, path.replace('mods/astrobotany/', '')), { self: own }).then(() => { this.self = own; for (const d of this.waiting) own.onmessage({ data: d }) })
    }
    postMessage(data) { const d = structuredClone(data); if (this.self) setImmediate(() => this.self.onmessage({ data: d })); else this.waiting.push(d) }
  }
  const G = {
    spawn, destroy, pointer, canvas: { width, height }, me: { builds, mods: false }, mainCamera: { at: { space: 1, x: 0, y: 2, z: 0 }, eye: { look: { locked: true } } },
    having: (...keys) => [...things].filter(t => keys.every(k => t[k] !== undefined)), on: (name, f) => hooks[name].push(f), addEventListener: (name, f) => hooks[name]?.push(f),
    gpu: { writes: 0, writeBuffer(array, from = 0, n = array.length) { if (from + n > array.length) throw new Error('writeBuffer past the end'); this.writes++ } },
    files: { bytes: async p => store[p] === undefined ? null : new TextEncoder().encode(store[p]), save: async (list, why) => { for (const { path, text, was } of list) { if ((store[path] ?? null) !== was) throw Object.assign(new Error('moved'), { moved: true }); store[path] = text; writes.push({ path, text, why }); load(text.split('\n').filter(l => !was?.includes(l.split(':')[0] + ':')).join('\n')) } } },
    Worker: Workers, OffscreenCanvas: Canvas, ImageData: class { constructor(data, width, height) { Object.assign(this, { data, width, height }) } },
  }
  const quiet = console.warn; console.warn = (...a) => warnings.push(a.join(' '))
  const mods = await bundled(null, G, `export * as library from ${q(join(folder, 'library.js'))}; export * as trunks from ${q(join(folder, 'trunks.js'))}; export * as tree from ${q(join(folder, 'tree.js'))}; export * as grower from ${q(join(folder, 'grower.js'))}; export * as detail from ${q(join(folder, 'detail.js'))}; export * as catalog from ${q(join(folder, 'catalog.js'))}`)
  for (const text of Object.values(saved)) load(text)
  for (const f of hooks.gpu) f()
  const host = {
    ...G, ...mods, things, store, writes, workers, warnings,
    /** One frame of the game. */ async frame(n = 1) { for (let i = 0; i < n; i++) { for (const f of hooks.frame) f(0, 0.016); mods.library.step(0.016); mods.trunks.step(0.016); for (const t of things) if (t.press) t.press.pressed = false; await new Promise(r => setImmediate(r)) } },
    /** Frames until test() holds. */ async until(test, seconds = 60) { for (const end = performance.now() + seconds * 1000; performance.now() < end;) { if (test()) return true; await host.frame(); await new Promise(r => setTimeout(r, 2)) } throw new Error('waited too long: ' + test) },
    key: code => { for (const f of hooks.keydown) f({ code }) },
    box: text => [...things].find(t => t.text === text && t.press), says: text => [...things].some(t => typeof t.text === 'string' && t.text.includes(text)),
    async press(text) { const b = typeof text === 'string' ? host.box(text) : text; if (!b) throw new Error('no button ' + text); b.press.pressed = true; await host.frame() },
    async point(x, z) { pointer.at = { space: 1, x, y: 0, z }; pointer.x += 9; await host.frame() },
    async click(x, z) { await host.point(x, z); pointer.down = true; await host.frame(); pointer.down = false; await host.frame() },
    /** What the engine would draw for a thing at a level: rows of numbers, as m.vertex() was given them. */
    mesh(thing, lod) { const out = []; mods.tree.mesh({ vertex: (...v) => out.push(v) }, lod, thing); return out },
    async close() { await Promise.all(workers.map(w => w.ready)); await new Promise(r => setImmediate(r)); console.warn = quiet },
  }
  return host
}
const q = JSON.stringify
/** Runs a module of the mod with these globals. Spawn's own two libraries are stood in for. */
async function bundled(entry, globals, source = null) {
  const lib = { 'lib/boxes/fit': 'export const art = (file, i = 0, cols = 1, rows = 1) => `background:url(${file}) ${i % cols}/${cols} ${Math.floor(i / cols)}/${rows};`', 'lib/boxes/listed': 'export const row = (box, make) => { for (const c of box.children) destroy(c); box.children = []; for (let i = 0; i < Math.min(8, box.scroll.rows); i++) { const c = make(i); c.parent = box; box.children.push(c) } }' }
  const made = await build({
    ...(source ? { stdin: { contents: source, resolveDir: root } } : { entryPoints: [entry] }), bundle: true, format: 'esm', write: false, logLevel: 'error',
    plugins: [{ name: 'spawn', setup(b) { b.onResolve({ filter: /^lib\/boxes\// }, a => ({ path: a.path, namespace: 'lib' })); b.onLoad({ filter: /.*/, namespace: 'lib' }, a => ({ contents: lib[a.path] }))
      b.onResolve({ filter: /\/generator\.js$/ }, a => ({ path: pathToFileURL(join(a.resolveDir, a.path)).href, external: true })) } }] // 4 MB, the same for everyone: loaded once,
  })
  const slot = `__spawn${Math.random().toString(36).slice(2)}`, dir = mkdtempSync(join(tmpdir(), 'spawn-')), file = join(dir, 'mod.mjs'); globalThis[slot] = globals
  try { writeFileSync(file, `const { ${Object.keys(globals).join(', ')} } = globalThis[${q(slot)}];\n${made.outputFiles[0].text}`); return await import(pathToFileURL(file)) } finally { delete globalThis[slot]; rmSync(dir, { recursive: true, force: true }) }
}

// ---- The graphics card's side
const TYPES = { snorm8x4: ['vec4f', 4, 4], unorm8x4: ['vec4f', 4, 4], float32x3: ['vec3f', 3, 12], float32x2: ['vec2f', 2, 8] }
/** The mod's shader inside guesses of what Spawn puts round it, with a sun, a sky and one plant. For createShaderModule. */
export function wgslOf({ shader, attributes, textures, buffers }) {
  const own = /struct VertexOutput \{([^}]*)\}/.exec(shader)[1], fields = own.split(/,(?![^<]*>)/).map(s => s.trim()).filter(Boolean)
  return `
struct Camera { at: vec3f, time: f32, view: mat4x4f, sun: vec4f, sunColor: vec4f, sky: vec4f, ground: vec4f }
struct Thing { place: vec4f, turn: vec4f }
@group(0) @binding(0) var<uniform> camera: Camera;
@group(0) @binding(1) var<uniform> thing: Thing;
@group(0) @binding(2) var repeatSampler: sampler;
@group(0) @binding(3) var linearSampler: sampler;
${Object.keys(textures).map((n, i) => `@group(0) @binding(${4 + i}) var ${n}: texture_2d_array<f32>;`).join('\n')}
struct VertexInput { @location(0) at: vec3f, ${Object.entries(attributes).map(([n, f], i) => `@location(${i + 1}) ${n}: ${TYPES[f][0]}`).join(', ')} }
struct Lit { color: vec3f, at: vec3f, normal: vec3f, roughness: f32, metalness: f32, emissive: vec3f }
fn rotate(v: vec3f, k: Thing) -> vec3f { return vec3f(v.x * k.turn.x + v.z * k.turn.y, v.y, v.z * k.turn.x - v.x * k.turn.y); }
fn toWorld(p: vec3f, k: Thing) -> vec3f { return k.place.xyz + rotate(p, k) * k.place.w; }
fn worldNormal(n: vec3f, k: Thing) -> vec3f { return rotate(n, k); }
fn sunDirection() -> vec3f { return camera.sun.xyz; }
fn sunColor() -> vec3f { return camera.sunColor.rgb; }
fn sunReach(at: vec3f) -> f32 { return 1.; }
fn mods_astrobotany_tree_grown(k: Thing) -> f32 { return k.turn.z; }
${shader.replace(/struct VertexOutput \{[^}]*\}/, `struct VertexOutput { @builtin(position) clip: vec4f, @builtin(front_facing) frontFacing: bool, ${fields.map((f, i) => `@location(${i}) ${f}`).join(', ')} }\nstruct Raster { @builtin(position) clip: vec4f, ${fields.map((f, i) => `@location(${i}) ${f}`).join(', ')} }`).replace('var<storage, read> astroStyles', `@group(0) @binding(${4 + Object.keys(textures).length}) var<storage, read> astroStyles`)}
@vertex fn hostVertex(v: VertexInput) -> Raster {
  let c = vertex(v, thing); var o: Raster; o.clip = camera.view * vec4f(c.at, 1.);
  ${fields.map(f => f.split(':')[0].trim()).map(n => `o.${n} = c.${n};`).join(' ')}
  return o;
}
@fragment fn hostFragment(c: VertexOutput) -> @location(0) vec4f {
  if (!keep(c)) { discard; }
  let l = fragment(c); let v = normalize(camera.at - l.at); let n = normalize(l.normal); let s = camera.sun.xyz; let h = normalize(v + s);
  let f0 = mix(vec3f(.04), l.color, l.metalness); let a = l.roughness * l.roughness; let nh = max(dot(n, h), 0.); let e = nh * nh * (a * a - 1.) + 1.;
  let shine = f0 * a * a / (3.14159 * e * e) * .25; let sky = mix(camera.ground.rgb, camera.sky.rgb, n.y * .5 + .5);
  let r = reflect(-v, n); let seen = mix(camera.ground.rgb, camera.sky.rgb, r.y * .5 + .5);
  return vec4f((l.color * (1. - l.metalness) / 3.14159 + shine) * camera.sunColor.rgb * max(dot(n, s), 0.) * 3.14159 + l.color * (1. - l.metalness) * sky + f0 * seen * (1. - l.roughness * .6) * (1. + 3. * pow(1. - max(dot(n, v), 0.), 5.)) + l.emissive, 1.);
}`
}
/** Rows for m.vertex() -> the bytes a card would read, in the formats the mod names. */
export function bytesOf(data, attributes, stride) {
  const names = Object.values(attributes), wide = 12 + names.reduce((s, f) => s + TYPES[f][2], 0), n = data.length / stride, buf = new ArrayBuffer(n * wide), v = new DataView(buf)
  for (let i = 0; i < n; i++) {
    let o = i * wide, k = i * stride; for (let c = 0; c < 3; c++, o += 4) v.setFloat32(o, data[k++], true)
    for (const f of names) for (let c = 0; c < TYPES[f][1]; c++) { const x = data[k++]; if (f.startsWith('float')) { v.setFloat32(o, x, true); o += 4 } else if (f === 'snorm8x4') v.setInt8(o++, Math.round(Math.max(-1, Math.min(1, x)) * 127)); else v.setUint8(o++, Math.round(Math.max(0, Math.min(1, x)) * 255)) }
  }
  return { bytes: new Uint8Array(buf), wide }
}
/** Chrome with a software graphics card, on a page of its own; null where there is no Chrome or no WebGPU. */
export async function openCard() {
  const at = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => { try { return p && readFileSync(p).length > 0 } catch { return false } }); if (!at) return null
  const { chromium } = await import('playwright-core'), browser = await chromium.launch({ executablePath: at, args: ['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU'] })
  const page = await browser.newPage(); await page.route('http://localhost:5987/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>card</title>' })); await page.goto('http://localhost:5987/')
  const ok = await page.evaluate(async () => { const a = await navigator.gpu?.requestAdapter(); if (!a) return false; globalThis.device = await a.requestDevice(); return true })
  if (!ok) { await browser.close(); return null }
  return { page, close: () => browser.close() }
}
export { TYPES }
