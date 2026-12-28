// The Spawn mod, built and run without Spawn: a small fake of the calls it makes (test/spawn-host.mjs) stands in for the game.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FAMILIES, HABITATS, grow, pose, wander } from '../src/index.js'
import { PALETTES } from '../src/core/palette.js'
import { CELLS, buildSpawn, catalogText, rowsOf } from '../tools/spawn.mjs'
import { COLOURS, LEVELS, STRIDE, levelOf, numberOf, pack, recipeOf, rowOf, trunks } from '../plugins/spawn/generator.js'
import { bytesOf, openCard, openHost, wgslOf } from './spawn-host.mjs'

let folder, made
before(async () => { folder = join(mkdtempSync(join(tmpdir(), 'astro-spawn-')), 'astrobotany'); made = await buildSpawn({ out: folder, sheets: false, forms: false }) })
after(() => rmSync(join(folder, '..'), { recursive: true, force: true }))
const sample = [...FAMILIES.keys()].filter((_, i, all) => i % Math.ceil(all.length / 15) === 7) // always about fifteen, however many families there are

test('the build holds every file the mod needs and lists every family', () => {
  assert.deepEqual(readdirSync(folder).sort(), ['LICENSE', 'README.md', 'catalog.js', 'detail.js', 'generator.js', 'ghost.js', 'grower.js', 'library.js', 'mod.json', 'models.md', 'part.yml', 'placed.js', 'settings.js', 'tree.js', 'trunk.js', 'trunks.js', 'worker.js'])
  assert.deepEqual(made.rows.map(r => r.family), [...FAMILIES.keys()])
  assert.ok(JSON.parse(readFileSync(join(folder, 'mod.json'))).description.startsWith(FAMILIES.size.toLocaleString('en') + ' kinds'))
  assert.ok(!/COUNT|EXAMPLE/.test(readFileSync(join(folder, 'README.md'), 'utf8')))
  assert.ok(readFileSync(join(folder, 'LICENSE'), 'utf8').includes('SamG-Coder'))
  assert.deepEqual(COLOURS.slice(1).filter(c => !PALETTES[c]), [], 'every colour in the menu is a palette')
  // Saved gardens hold these numbers, so they may never change.
  assert.equal(numberOf('netwood'), 2035064717)
})

test('any number of new families, in new habitats, joins the list by itself', async () => {
  const had = [...FAMILIES.keys()], new_ = [...FAMILIES.values()].flatMap((f, i) => [0, 1].map(k => ({ ...f, id: `new${k}${f.id}`, name: `New | ${i}`, habitat: k ? 'stone' : 'nowhere', echo: undefined, nouns: undefined, poster: 70000 + i }))), stone = HABITATS.stone
  HABITATS.stone ??= 'Stone'; for (const f of new_) FAMILIES.set(f.id, f)
  try {
    const rows = rowsOf({ forms: false }), sheets = Array.from({ length: Math.ceil(rows.length / CELLS) }, (_, i) => `${i}.webp`), { catalog, habitats } = await import('data:text/javascript,' + encodeURIComponent(catalogText(rows, sheets)))
    assert.equal(rows.length, had.length * 3); assert.equal(new Set(rows.map(r => r.id)).size, rows.length); assert.equal(catalog.length, rows.length)
    assert.ok(habitats.includes(HABITATS.stone) && habitats.includes('Others')); assert.ok(catalog.every(m => habitats.includes(m.habitat) && sheets[Math.floor(m.i / CELLS)] && m.seed > 0 && m.name))
    assert.deepEqual(rows.slice(0, had.length).map(r => r.id), had.map(numberOf), 'the old ones keep their numbers')
  } finally { for (const f of new_) FAMILIES.delete(f.id); if (stone === undefined) delete HABITATS.stone }
})

test('open, search, place, change, save, load again: the same garden', async () => {
  const h = await openHost(folder)
  try {
    assert.equal(h.catalog.catalog.length, FAMILIES.size)
    await h.frame(2); assert.ok(h.box('Plants (B)')); h.key('KeyB'); await h.frame()
    assert.ok(h.says(`${FAMILIES.size.toLocaleString("en")} kinds`), 'the menu is open')
    assert.equal(h.mainCamera.eye.look.locked, false, 'the menu frees the mouse')
    const search = [...h.things].find(t => t.textInput); search.text = 'netwood'; await h.frame()
    assert.equal(h.library.find('netwood')[0].name, 'Netwoods'); assert.ok(h.library.find('oak', 'Canopy').length > 0); assert.equal(h.library.find('zzzz').length, 0)
    await h.press([...h.things].find(t => t.press && t.children[1]?.text === 'Netwoods'))
    const ghost = () => h.having('mods/astrobotany/ghost')[0], tree = 'mods/astrobotany/tree', placed = () => h.having('mods/astrobotany/placed')
    await h.until(() => ghost()); assert.equal(h.workers.length, 1); await h.frame(8); assert.ok(ghost()[tree].grown > 0, 'its row of numbers is in')
    const first = ghost()[tree].seed
    await h.click(3, -4); assert.equal(placed().length, 1); assert.deepEqual([placed()[0].at.x, placed()[0].at.z], [3, -4])
    await h.click(3, -4); assert.equal(placed().length, 1, 'not twice on one spot')
    await h.until(() => ghost()[tree].seed !== first) // the next one is another individual
    // Form, colours and height through the bar's own buttons
    const more = word => { const box = [...h.things].find(t => t.children?.[0]?.text === word); return box.children[1].children[2] }
    await h.press(more('Form')); await h.press(more('Colours')); await h.press(more('Height')); await h.press(more('Seed'))
    await h.until(() => ghost()[tree].variant === 1 && ghost()[tree].colour === 1)
    await h.click(-5, -6); assert.equal(placed().length, 2); assert.ok(Math.abs(placed()[1].size.y - 1.1) < 1e-9)
    await h.press('Save to game'); await h.until(() => h.writes.length); await h.frame(2)
    assert.equal(h.writes[0].path, 'astrobotany-garden.yml'); assert.equal(placed().length, 2, 'the saved file brings them back once each')
    const told = t => ({ at: t.at, size: t.size, turn: t.rotation.y.toFixed(3), tree: { ...t[tree], grown: 0 } }), garden = placed().map(told); garden.forEach(t => { t.size = +t.size.y.toFixed(3) })
    await h.press('Save to game'); await h.frame(3); assert.equal(h.writes.length, 1); assert.ok(h.says('Nothing new to save'))
    const again = await openHost(folder, { saved: h.store })
    const back = again.having('mods/astrobotany/placed').map(told); back.forEach(t => { t.size = +t.size.y.toFixed(3) }); assert.deepEqual(back, garden)
    assert.deepEqual(again.mesh(again.having(tree)[0], 3), h.mesh(placed()[0], 3), 'and grows the same mesh')
    await again.close()
    assert.equal([...h.things].filter(t => t.style && !t.parent).length, 3, 'on screen: the menu, the bar and a note, and no stray boxes')
    // Take one away and close
    await h.press('Done'); await h.press('Remove a plant'); await h.click(-5, -6); assert.equal(placed().length, 1)
    h.key('KeyB'); await h.frame(2); assert.ok(h.box('Plants (B)')); assert.equal(h.mainCamera.eye.look.locked, true)
    assert.deepEqual(h.warnings, [])
  } finally { await h.close() }
})

test('a player who does not build cannot save; a phone gets the light meshes', async () => {
  const h = await openHost(folder, { touch: true, width: 390, height: 800, builds: false })
  try {
    await h.frame(); await h.press('Plants'); await h.frame(); assert.ok(h.box('Remove a plant')); assert.equal(h.box('Save to game'), undefined)
    ;[...h.things].find(t => t.textInput).text = 'mirrorpomes'; await h.frame()
    await h.press([...h.things].find(t => t.press && t.children[1]?.text === 'Mirrorpomes')); await h.frame() // a plant of one form
    assert.equal([...h.things].filter(t => t.style && !t.parent).length, 3); assert.ok(![...h.things].some(t => t.text === 'Form'))
    const t = h.spawn({ at: [1, 0, 0, 0], passable: true, 'mods/astrobotany/tree': { model: numberOf('netwood'), seed: 25 } })
    assert.ok(h.mesh(t, 1).length / 3 <= LEVELS.phone[0] * 1.02)
  } finally { await h.close() }
})

test('the mesh is the library\'s own, vertex for vertex', async () => {
  const h = await openHost(folder)
  try {
    const f = { model: numberOf('netwood'), variant: 0, colour: 0, seed: 25 }, d = grow({ family: 'netwood', seed: 25 }, { detail: 0.5, triangles: LEVELS.computer[0] }), rows = h.mesh({ 'mods/astrobotany/tree': f }, 1)
    assert.equal(rows.length, d.index.length)
    for (let k = 0; k < rows.length; k += 97) { const i = d.index[k], r = rows[k]; assert.equal(r.length, STRIDE); for (let c = 0; c < 3; c++) { assert.equal(r[c], d.position[i * 3 + c]); assert.ok(Math.abs(r[7 + c] - d.ink[i * 4 + c] / 255) < 1e-6 || d.rise[i * 4 + 3] !== 0) } assert.ok(Math.abs(r[14] - d.glow[i * 4 + 3] / 255) < 1e-6) }
    assert.equal(Object.values(h.tree.attributes).reduce((s, x) => s + (x === 'float32x3' ? 3 : 4), 3), STRIDE, 'as many numbers as the attributes take')
    assert.equal(h.mesh({ 'mods/astrobotany/tree': { model: 5, variant: 0, colour: 0, seed: 1 } }, 1).length, 0, 'an unknown number draws nothing')
  } finally { await h.close() }
})

test('every level of a sample of families is finite, and lighter with distance', () => {
  for (const id of sample) {
    const g = recipeOf({ model: numberOf(id), seed: 25 }), cache = new Map(), n = [1, 2, 3, 4, 5].map(k => { const d = levelOf(g, k, false, cache), p = pack(d); assert.ok(p.data.every(Number.isFinite), id); return d.triangles })
    assert.ok(n[0] <= 25000 && n[4] <= 2500 && n[4] <= n[2], `${id}: ${n}`)
    assert.ok(rowOf(levelOf(g, 2, false, cache)).every(Number.isFinite), id)
  }
})

test('trunks stop bodies: posts stand in the trunk, turned and sized with the plant', async () => {
  const h = await openHost(folder)
  try {
    const t = h.spawn({ at: [1, 6, 0, 2], size: [2, 2, 2], rotation: [0, 1, 0], passable: true, 'mods/astrobotany/tree': { model: numberOf('netwood'), seed: 25 } }), posts = () => h.having('mods/astrobotany/trunk')
    await h.until(() => t['mods/astrobotany/tree'].grown > 0); await h.frame(20)
    assert.ok(posts().length > 0); const d = levelOf(recipeOf({ model: numberOf('netwood'), seed: 25 }), 2)
    for (const p of posts()) { assert.equal(p.passable, false); assert.ok(p.at.y - p.size.y / 2 < 2.3 && p.size.x >= 0.08); assert.ok(Math.hypot(p.at.x - 6, p.at.z - 2) < 2 * Math.max(...d.max)) }
    const [a] = h.trunks.postsOf([[1, 0, 0, 1, 3, 0, 0.2]], { x: 0, y: 0, z: 0 }, 2, Math.PI / 2); assert.ok(Math.abs(a[0]) < 1e-9 && Math.abs(a[2] + 2) < 1e-9 && a[3] === 0.4)
    h.destroy(t); await h.frame(20); assert.equal(posts().length, 0)
    assert.ok(trunks(levelOf(recipeOf({ model: numberOf('netwood'), seed: 3 }), 2)).length)
  } finally { await h.close() }
})

// These two need Chrome with a software graphics card; without one they are skipped, and say so.
test('the shader compiles, and moves plants as src/motion.js does', async t => {
  const card = process.env.CI ? null : await openCard().catch(() => null); if (!card) return t.skip('no Chrome with WebGPU here')
  const h = await openHost(folder)
  try {
    const { attributes } = h.tree, code = `${wgslOf(h.tree)}
@group(1) @binding(0) var<storage, read> feed: array<f32>;
@group(1) @binding(1) var<storage, read_write> moved: array<f32>;
fn four(o: u32) -> vec4f { return vec4f(feed[o], feed[o + 1], feed[o + 2], feed[o + 3]); }
@compute @workgroup_size(64) fn move_(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i * ${STRIDE}u >= arrayLength(&feed)) { return; } let o = i * ${STRIDE}u; let s = astroStyles[1]; let T = camera.time;
  let skin = four(o + 15); let bind = four(o + 19);
  var p = astroLife(four(o).xyz, four(o + 23).xyz, four(o + 26), four(o + 30).xyz, four(o + 33), four(o + 37), bind.x, bind.y, skin.w, T, s);
  p += astroSway(p, bind, skin.w, vec2f(cos(.4), sin(.4)), 1., 0., T, T, s);
  if (s.drift.z + s.drift.w + s.more.x + s.centre.w > 0.) { p = astroCarry(p, vec3f(0., 1., 0.), skin.w, T, s).p; }
  moved[i * 3] = p.x; moved[i * 3 + 1] = p.y; moved[i * 3 + 2] = p.z;
}`
    const b64 = x => Buffer.from(x.buffer, x.byteOffset, x.byteLength).toString('base64'), ids = ['netwood', 'heartbulb', 'skybell', 'fruitapple', 'volvox', 'fruitpineapple', 'spiretower', 'batveil', 'vinerow']
    for (const family of ids) for (const time of [0.7, 3.1]) {
      const d = levelOf(recipeOf({ model: numberOf(family), seed: 25 }), 2), { data } = pack(d), camera = new Float32Array(36), styles = new Float32Array(64); camera[3] = time; styles.set(rowOf(d), 32)
      { let k = 3; for (const f of Object.values(attributes)) { const n = f.startsWith('float') ? 3 : 4, m = f === 'snorm8x4' ? 127 : f === 'unorm8x4' ? 255 : 0; if (m) for (let i = 0; i < d.count; i++) for (let c = 0; c < n; c++) data[i * STRIDE + k + c] = Math.round(data[i * STRIDE + k + c] * m) / m; k += n } }
      const out = await card.page.evaluate(async o => {
        const un = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), D = globalThis.device; D.pushErrorScope('validation')
        const make = (b, usage) => { const q = D.createBuffer({ size: b.length, usage: usage | GPUBufferUsage.COPY_DST }); D.queue.writeBuffer(q, 0, b); return q }, module = D.createShaderModule({ code: o.code })
        const bad = (await module.getCompilationInfo()).messages.map(m => `${m.type} ${m.lineNum}: ${m.message}`); if (bad.length) return { error: bad.join('\n') }
        const pipe = await D.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'move_' } }), size = o.count * 12, to = D.createBuffer({ size, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }), back = D.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), S = GPUBufferUsage.STORAGE
        const e = D.createCommandEncoder(), p = e.beginComputePass(); p.setPipeline(pipe)
        p.setBindGroup(0, D.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: make(un(o.camera), GPUBufferUsage.UNIFORM) } }, { binding: 5, resource: { buffer: make(un(o.styles), S) } }] }))
        p.setBindGroup(1, D.createBindGroup({ layout: pipe.getBindGroupLayout(1), entries: [{ binding: 0, resource: { buffer: make(un(o.data), S) } }, { binding: 1, resource: { buffer: to } }] }))
        p.dispatchWorkgroups(Math.ceil(o.count / 64)); p.end(); e.copyBufferToBuffer(to, 0, back, 0, size); D.queue.submit([e.finish()])
        const wrong = await D.popErrorScope(); if (wrong) return { error: wrong.message }
        await back.mapAsync(GPUMapMode.READ); const u = new Uint8Array(back.getMappedRange()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return { data: btoa(s) }
      }, { code, camera: b64(camera), styles: b64(styles), data: b64(data), count: d.count })
      assert.equal(out.error, undefined)
      const got = new Float32Array(new Uint8Array(Buffer.from(out.data, 'base64')).buffer), want = pose({ ...d, genome: { ...d.genome, genes: { ...d.genome.genes, hyper: 0 } } }, { time }); /* turns through the fourth dimension are left out of the mod (docs/SPAWN.md) */ let worst = 0, sum = 0
      // In a game a wandering plant keeps to its spot: take the library's wandering out.
      const who = d.genome.genes, away = who.roam || who.roll ? along => { const [a, b] = [time - along * (who.roll > 0 ? 0.16 : 1.1), time].map(x => wander(x, who, d.body.r, d.body.s).o); return [a[0] - b[0], 0, a[2] - b[2]] } : () => [0, 0, 0]
      for (let i = 0; i < d.count; i++) { const w = away(d.skin[i * 4 + 3] / 255); for (let k = 0; k < 3; k++) want[i * 3 + k] -= w[k]
        const e = Math.hypot(...[0, 1, 2].map(k => got[i * 3 + k] - want[i * 3 + k])) / Math.max(d.height, d.body.r); worst = Math.max(worst, e); sum += e }
      t.diagnostic(`${family} at ${time} s: worst ${(worst * 100).toFixed(2)}%, mean ${(sum / d.count * 100).toFixed(3)}% of its size`)
      assert.ok(worst < 0.02 && sum / d.count < 0.004, `${family} at ${time}`)
    }
  } finally { await h.close(); await card.close() }
})
