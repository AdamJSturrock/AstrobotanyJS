// Ground: seamless tiles, the same every time, honest files, and roots that really join the plants they say they join.
import test from 'node:test'
import assert from 'node:assert/strict'
import { bakeGround, groundFacts, groundMask, groundOf, groundPNGs, groundSet, groundStains, groundZip, GROUNDS, layGround, looseMesh, looseThings, PLANETS, rootNetwork, worldOf } from '../src/index.js'

const kinds = Object.keys(GROUNDS), w = worldOf(PLANETS['Second Earth']), N = 96
const baked = Object.fromEntries(kinds.map(kind => [kind, bakeGround(groundOf(w, { kind, seed: 4 }), { size: N })]))
/** Mean step between two columns (or rows) of a map. */
const step = (a, ch, x0, x1, row) => { let s = 0; for (let y = 0; y < N; y++) for (let c = 0; c < Math.min(3, ch); c++) s += Math.abs(row ? a[(x0 * N + y) * ch + c] - a[(x1 * N + y) * ch + c] : a[(y * N + x0) * ch + c] - a[(y * N + x1) * ch + c]); return s / N }

test('there are at least two dozen kinds, each with what a recipe needs', () => { assert.ok(kinds.length >= 24); for (const k of kinds) { const g = groundOf(w, { kind: k }); assert.ok(g.size > 0.5 && g.relief > 0 && g.name && g.about, k); assert.deepEqual(JSON.parse(JSON.stringify(g)), g) } })
test('no kind has a seam: the step over the edge is like the steps inside', () => {
  for (const k of kinds) for (const [map, ch] of [['colour', 4], ['height', 1], ['normal', 4], ['roughness', 1], ['occlusion', 1], ['glow', 4]]) for (const row of [false, true]) {
    const inside = []; for (let x = 0; x < N - 1; x++) inside.push(step(baked[k][map], ch, x, x + 1, row)); const over = step(baked[k][map], ch, N - 1, 0, row), top = Math.max(...inside)
    assert.ok(over <= top * 1.25 + 1.5, `${k} ${map}: ${over.toFixed(1)} over the edge, ${top.toFixed(1)} at most inside`)
  }
})
test('the seam test would notice a seam', () => { // the same picture cut short no longer meets itself
  let caught = 0; for (const k of kinds) { const inside = []; for (let x = 0; x < 60; x++) inside.push(step(baked[k].height, 1, x, x + 1)); if (step(baked[k].height, 1, 61, 0) > Math.max(...inside) * 1.25 + 1.5) caught++ } assert.ok(caught >= kinds.length * 0.5, `${caught} of ${kinds.length}`)
})
test('maps have their sizes, use their range and hold no holes', () => {
  for (const k of kinds) { const m = baked[k]; assert.equal(m.colour.length, N * N * 4); assert.equal(m.height.length, N * N); let lo = 255, hi = 0, bright = 0; for (let i = 0; i < N * N; i++) { lo = Math.min(lo, m.height[i]); hi = Math.max(hi, m.height[i]); bright += m.colour[i * 4 + 1]; assert.equal(m.colour[i * 4 + 3], 255); assert.ok(m.normal[i * 4 + 2] > 127, 'a normal points down') } assert.equal(lo, 0); assert.equal(hi, 255); assert.ok(bright / N / N > 4 && bright / N / N < 250, `${k} is black or white`) }
  assert.throws(() => bakeGround(groundOf(w), { size: 7 }), /size/); assert.throws(() => groundOf(w, { kind: 'cheese' }), /Unknown ground/)
})
test('the same recipe bakes the same bytes, another seed another ground', () => {
  for (const k of ['glowclay', 'rootcarpet', 'goo']) { const r = groundOf(w, { kind: k, seed: 4 }), again = bakeGround(JSON.parse(JSON.stringify(r)), { size: N }); for (const map of ['colour', 'normal', 'glow', 'height']) assert.deepEqual(again[map], baked[k][map], k); assert.notDeepEqual(bakeGround({ ...r, seed: 5 }, { size: N }).height, baked[k].height) }
})
test('a planet picks ground that suits it', () => {
  const count = name => { const o = {}; for (let s = 0; s < 60; s++) { const k = groundOf(PLANETS[name], { seed: s }).kind; o[k] = (o[k] ?? 0) + 1 } return o }, share = (o, ...k) => k.reduce((s, q) => s + (o[q] ?? 0), 0) / 60
  assert.ok(share(count('Lava world'), 'glowclay', 'emberash', 'emberveil', 'obsidian', 'basalttiles', 'lichenpave') > 0.7); assert.ok(share(count('Ice moon'), 'lumice', 'hoarfrost') > 0.5); assert.equal(share(count('Lava world'), 'lumice', 'hoarfrost', 'breathmoss'), 0); assert.ok(share(count('Ocean world'), 'coralrubble', 'biosilt') > 0.25)
  for (const p in PLANETS) { const s = groundSet(PLANETS[p]); assert.equal(new Set(Object.values(s).map(g => g.kind)).size, 5, p); assert.equal(s.litter.kind, 'litter'); for (const v of Object.values(groundFacts(PLANETS[p]))) assert.ok(v >= 0 && v <= 1) }
})
test('the download holds every map as a PNG, and the recipes', async () => {
  const files = await groundPNGs(baked.tar); assert.equal(files.length, 7); for (const f of files) assert.deepEqual([...f.data.subarray(0, 4)], [137, 80, 78, 71])
  const zip = Buffer.from(await groundZip([baked.tar, baked.goo])).toString('latin1'); for (const n of ['tar/tar-colour.png', 'goo/goo-normal.png', 'goo/goo.json', 'README.txt']) assert.ok(zip.includes(n), n)
})

const row = kind => [0, 1, 2, 3].map(i => ({ x: i * 4 - 6, z: kind === 'b' ? 5 : 0, kind, genome: { family: 'starbloom', height: 3, genes: { rootCount: 6 }, palette: 'Verdigris', hue: 0 } }))
const plants = [...row('a'), ...row('b')], rocks = [{ x: 0, z: 2.4, r: 0.7, h: 0.5 }], hill = (x, z) => Math.sin(x * 0.3) * 0.4 + z * 0.05, net = rootNetwork(plants, { height: hill, rocks }, { seed: 2 })
test('every root point leads back to its own plant\'s foot', () => {
  for (let i = 0; i < net.count; i++) { let n = i, hops = 0; while (net.from[n] >= 0 && hops++ < net.count) { assert.equal(net.plant[net.from[n]], net.plant[i]); assert.ok(net.from[n] < n); n = net.from[n] } assert.equal(n, net.heart[net.plant[i]]) }
  for (const a of [net.position.x, net.position.y, net.position.z, net.radius]) assert.ok(a.every(Number.isFinite))
})
test('roots join neighbours of their kind, taper, follow the ground and go round or over rocks', () => {
  assert.ok(net.links.length > 0); assert.ok(net.neighbours(0).some(q => net.feet[q.plant].kind === 'a'), 'plant 0 has no neighbour')
  for (const [a, b, held] of net.links) if (!held) assert.equal(net.feet[net.plant[a]].kind, net.feet[net.plant[b]].kind, 'fused with a stranger')
  for (const r of net.runs) if (!r.level && r.joined < 0) assert.ok(net.radius[r.nodes.at(-1)] < net.radius[r.nodes[1]] * 0.5, 'no taper')
  for (let i = 0; i < net.count; i++) { const x = net.position.x[i], z = net.position.z[i], y = net.position.y[i] - hill(x, z), f = net.feet[net.plant[i]]; assert.ok(y > -f.girth * 6 && y < 0.6 + f.girth * 5, `a root ${y} from the ground`); const k = rocks[0], d = Math.hypot(x - k.x, z - k.z); if (d < k.r * 0.8 && net.from[i] >= 0) assert.ok(y > 0, 'a root inside the rock') }
})
test('light reaches near plants first, at its speed, and says so to who listens', () => {
  const heard = [], off = net.on(e => heard.push(e)), p = net.pulse(1); off(); net.pulse(0); assert.deepEqual(heard, p.events); assert.ok(p.events.length > 0)
  p.events.forEach((e, i) => { assert.equal(e.type, 'pulse'); assert.equal(e.by, 1); assert.equal(e.at.length, 3); if (i) assert.ok(e.delay >= p.events[i - 1].delay); assert.ok(e.delay * net.speed >= Math.hypot(e.at[0] - net.feet[1].x, e.at[2] - net.feet[1].z) * 0.9, 'faster than light') })
  for (let i = 0; i < net.count; i++) if (net.from[i] >= 0 && net.plant[i] === 1) assert.ok(Number.isFinite(p.arrive[i]))
})
test('root meshes get lighter by level and are the same every time', () => {
  const tris = [0, 1, 2].map(level => { const list = net.meshes({ level }); for (const m of list) { assert.ok(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite)); const n = m.position.length / 3; assert.ok(m.index.every(i => i < n)); assert.equal(m.node.length, n) } return list.reduce((s, m) => s + m.triangles, 0) }); assert.ok(tris[1] < tris[0] * 0.5 && tris[2] < tris[1] * 0.5, tris.join(' '))
  const again = rootNetwork(plants, { height: hill, rocks }, { seed: 2 }); assert.deepEqual(again.position, net.position); assert.deepEqual(again.meshes({ level: 1 }), net.meshes({ level: 1 }))
})
test('plants mark the ground: soil and litter at the foot, threads on roots, wear on paths', () => {
  const m = groundMask(plants, net, { size: 24, res: 128, paths: [[[-10, -8], [10, -8]]] }), f = net.feet[1]; assert.equal(m.data.length, 128 * 128 * 4)
  assert.ok(m.at(f.x, f.z)[0] > 0.6); assert.ok(m.lift(f.x, f.z) > 0.01); assert.ok(m.at(0, -8)[3] > 0.6); assert.ok(m.lift(0, -8) < 0); assert.ok(m.at(11, 11)[0] < 0.1)
  const r = net.runs.find(q => !q.level).nodes[8]; assert.ok(m.at(net.position.x[r], net.position.z[r])[2] > 0.3)
})

const set = Object.fromEntries(Object.entries(groundSet(w, { seed: 3 })).map(([k, r]) => [k, bakeGround(r, { size: 64 })]))
test('ground is laid by slope, wetness and patches, and its relief stands within its size', () => {
  const lay = layGround(set, { wet: { level: -1, fade: 0.1 }, patches: 0.5 }), seen = {}
  for (let i = 0; i < 400; i++) { const x = i * 3.7 % 97, z = i * 7.1 % 89, a = lay.weights(x, z, 0, 1), sum = Object.values(a.w).reduce((s, v) => s + v, 0); assert.ok(Math.abs(sum - 1) < 1e-6); seen[lay.slotAt(x, z, 0, 1)] = 1; assert.ok(Math.abs(lay.rise(x, z, 0, 1)) <= Math.max(...Object.values(set).map(m => m.relief)) / 2) }
  assert.ok(seen.flat && seen.patch); assert.equal(lay.slotAt(3, 4, 0, 0.3), 'slope'); assert.equal(lay.slotAt(3, 4, -3, 1), 'low'); assert.equal(Math.abs(lay.rise(3, 4, 0, 0.3)), 0)
})
test('loose things are light, whole, and lie on the ground they belong to', () => {
  const lay = layGround(set, {}), list = looseThings(set, lay, { radius: 6, seed: 2, height: hill }), again = looseThings(set, lay, { radius: 6, seed: 2, height: hill }); assert.deepEqual(list, again); let tris = 0, n = 0
  for (const o of list) { const m = looseMesh(o.shape, o.recipe, o.variant), k = m.position.length / 3; assert.ok(m.position.every(Number.isFinite) && m.normal.every(Number.isFinite), o.shape); assert.ok(m.index.every(i => i < k)); assert.ok(m.triangles < 700, `${o.shape} ${m.triangles}`); for (let i = 0; i < o.places.length; i += 16) { const [x, y, z] = o.places.subarray(i + 12, i + 15); assert.ok(Math.abs(y - hill(x, z)) < 0.6, o.shape); assert.ok(GROUNDS[set[o.slot].recipe.kind].loose.some(q => q[0] === o.shape)); n++; tris += m.triangles } }
  assert.ok(n > 60, `${n} things`); assert.ok(tris / n < 200, `${tris / n} triangles each`)
  for (const k of kinds) for (const [shape] of GROUNDS[k].loose) assert.ok(looseMesh(shape, baked[k].recipe).triangles > 0)
})
test('spills dye, wet and dry', () => {
  const s = groundStains({ size: 10, res: 100 }); s.splat(1, 2, 1, { color: '#ff0000', wet: 0.8, rough: 0.1, glow: 0.5, thick: 0.01 }); const p = s.at(1, 2); assert.equal(s.version, 1); assert.ok(p.amount > 0.95 && p.color[0] > 0.95 && p.color[1] < 0.02 && Math.abs(p.wet - 0.8) < 0.01 && Math.abs(p.rough - 0.1) < 0.01 && Math.abs(p.thick - 0.01) < 0.001); assert.equal(s.at(4, 4).amount, 0); assert.equal(s.at(99, 0).amount, 0)
  for (let i = 0; i < 1000; i++) s.dry(0.02, { wet: 0.02, stain: 0.01 }); assert.ok(Math.abs(s.at(1, 2).wet - 0.4) < 0.02, `${s.at(1, 2).wet}`); assert.ok(Math.abs(s.at(1, 2).amount - 0.8) < 0.02); s.splat(1, 2, 1, { color: [0, 0, 1], amount: 1 }); assert.ok(s.at(1, 2).color[2] > 0.3); assert.equal(s.clear().at(1, 2).amount, 0)
})
test('loose things face outwards', () => { for (const k of ['pebble', 'bead', 'chip', 'shard', 'puff']) { const m = looseMesh(k, baked.goo.recipe, 2), n = m.position.length / 3, c = [0, 0, 0]; for (let i = 0; i < n * 3; i++) c[i % 3] += m.position[i] / n; let out = 0; for (let i = 0; i < n; i++) out += [0, 1, 2].reduce((s, q) => s + (m.position[i * 3 + q] - c[q]) * m.normal[i * 3 + q], 0) > 0 ? 1 : 0; assert.ok(out / n > 0.9, `${k} ${out / n}`) } })
test('each engine gets the names, the channels and the way up it expects', async () => {
  const m = baked.oilmud, look = async engine => Object.fromEntries((await groundPNGs(m, { engine })).map(f => [f.name, f.data])), depth = d => [d[24], d[25]]
  const unity = await look('unity'), unreal = await look('unreal'), godot = await look('godot'), blender = await look('blender'), any = await look('any')
  assert.deepEqual(Object.keys(unity), ['BaseMap', 'NormalMap', 'MaskMap', 'HeightMap', 'EmissionMap'].map(k => `OilFilmMud_${k}.png`)); assert.deepEqual(Object.keys(unreal), ['BC', 'N', 'ORM', 'H', 'E'].map(k => `T_OilFilmMud_${k}.png`)); assert.ok(godot['oilmud_albedo.png'] && blender['OilFilmMud_Base_Color.png'] && any['oilmud-normal.png'])
  assert.deepEqual(depth(unity['OilFilmMud_HeightMap.png']), [16, 0]); assert.deepEqual(depth(any['oilmud-roughness.png']), [8, 0]); assert.deepEqual(depth(any['oilmud-colour.png']), [8, 6])
  // Read the pictures back: Sub filter only, so a row is a running sum.
  const { inflateSync } = await import('node:zlib'), read = (d, bytes) => { const at = Buffer.from(d).indexOf('IDAT'), len = new DataView(d.buffer, d.byteOffset).getUint32(at - 4), raw = inflateSync(d.subarray(at + 4, at + 4 + len)), out = new Uint8Array(N * N * bytes); for (let y = 0; y < N; y++) for (let x = 0; x < N * bytes; x++) out[y * N * bytes + x] = raw[y * (N * bytes + 1) + 1 + x] + (x >= bytes ? out[y * N * bytes + x - bytes] : 0); return out }
  const n = read(unreal['T_OilFilmMud_N.png'], 4), mask = read(unity['OilFilmMud_MaskMap.png'], 4), h = read(unity['OilFilmMud_HeightMap.png'], 2); for (let i = 0; i < N * N; i += 7) { assert.equal(n[i * 4 + 1], 255 - m.normal[i * 4 + 1]); assert.deepEqual([...mask.subarray(i * 4, i * 4 + 4)], [m.metal[i], m.occlusion[i], 128, 255 - m.roughness[i]]); assert.equal(h[i * 2] * 256 + h[i * 2 + 1], m.height16[i]) }
  await assert.rejects(groundPNGs(m, { engine: 'cheese' }), /Unknown engine/)
})
