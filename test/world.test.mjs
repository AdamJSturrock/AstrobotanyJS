import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inflateSync } from 'node:zlib'
import { grow } from '../src/index.js'
import { buffersIn, work } from '../src/world/grower.js'
import { ALIENS, alienOf } from '../src/world/alien.js'
import { earthly } from '../src/world/strange.js'
import { FAMILIES, PLANETS } from '../src/index.js'
import { chunkMesh, CHUNK, createWorldPlan, exportWorldGLB, heightPNG, heightRAW, heightsOf, placements, ROW, splatOf, turnOf, waterMesh } from '../src/world/index.js'

const SEEDS = [7, 11, 6], plans = new Map(), planOf = seed => plans.get(seed) ?? plans.set(seed, createWorldPlan({ seed, size: 512 })).get(seed)
const same = (a, b) => { assert.equal(a.length, b.length); for (let i = 0; i < a.length; i++) if (!Object.is(a[i], b[i])) return i; return -1 }
const squares = p => { const x = Math.floor(p.spawn.x / CHUNK), z = Math.floor(p.spawn.z / CHUNK); return [[x, z, 0], [x + 1, z, 0], [x - 1, z - 1, 0], [x >> 1, z >> 1, 1], [x >> 2, z >> 2, 2], [-1, 0, 4]] }

test('one seed, one world: the same numbers every time', () => {
  for (const seed of SEEDS) {
    const a = planOf(seed), b = createWorldPlan({ seed, size: 512 }); assert.deepEqual(a.planet, b.planet); assert.deepEqual(a.spawn, b.spawn); assert.deepEqual(a.species.map(s => s.genome), b.species.map(s => s.genome)); assert.deepEqual(a.landmarks.map(m => [m.kind, m.x, m.z]), b.landmarks.map(m => [m.kind, m.x, m.z]))
    for (let i = 0; i < 200; i++) { const x = Math.sin(i * 7.1) * 300, z = Math.cos(i * 3.3) * 300; assert.equal(a.height(x, z), b.height(x, z)); assert.equal(a.water(x, z), b.water(x, z)); assert.equal(a.moisture(x, z), b.moisture(x, z)) }
  }
  assert.notDeepEqual(planOf(7).planet, planOf(11).planet)
})

test('chunks do not depend on the order they are asked in', () => {
  for (const seed of SEEDS) {
    const list = squares(planOf(seed)), a = createWorldPlan({ seed, size: 512 }), b = createWorldPlan({ seed, size: 512 }), A = list.map(c => a.chunk(...c)), B = [...list].reverse().map(c => b.chunk(...c)).reverse()
    A.forEach((c, i) => { for (const k of ['heights', 'normals', 'ground', 'extra', 'instances']) assert.equal(same(c[k], B[i][k]), -1, `seed ${seed} chunk ${list[i]} ${k}`); assert.equal(!!c.water, !!B[i].water); if (c.water) assert.equal(same(c.water.depth, B[i].water.depth), -1) })
  }
})

test('a wide chunk holds the plants of the four it covers, each exactly once', () => {
  for (const seed of SEEDS) {
    const p = planOf(seed), x = Math.floor(p.spawn.x / CHUNK / 2), z = Math.floor(p.spawn.z / CHUNK / 2), key = W => { const out = []; for (let o = 0; o < W.length; o += ROW) out.push([...W.subarray(o, o + ROW)].join()); return out }
    const big = key(p.chunk(x, z, 1).instances).sort(), small = [[0, 0], [1, 0], [0, 1], [1, 1]].flatMap(([a, b]) => key(p.chunk(x * 2 + a, z * 2 + b, 0).instances)).sort(); assert.ok(big.length > 5, 'something grows at the arrival'); assert.deepEqual(big, small); assert.equal(new Set(big).size, big.length)
  }
})

test('no cracks: a fine chunk meets its coarse neighbour on one line', () => {
  for (const seed of SEEDS) {
    const p = planOf(seed), n = 33
    // Same level: shared edges are the same points.
    const a = chunkMesh(p.chunk(0, 0, 0, { plants: false })), b = chunkMesh(p.chunk(1, 0, 0, { plants: false })), c = chunkMesh(p.chunk(0, 1, 0, { plants: false }))
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { assert.equal(a.position[(i * n + 32) * 3 + k], b.position[i * n * 3 + k]); assert.equal(a.position[(32 * n + i) * 3 + k], c.position[i * 3 + k]) }
    // One, two and three levels apart, on all four sides of a coarse chunk at (0, 0).
    for (const d of [1, 2, 3]) {
      const L = chunkMesh(p.chunk(0, 0, d, { plants: false })), w = 2 ** d, line = (at, t) => { const f = t * 32, i = Math.min(31, Math.floor(f)), u = f - i; return L.position[at(i) * 3 + 1] * (1 - u) + L.position[at(i + 1) * 3 + 1] * u }
      for (let q = 0; q < w; q++) for (const [cx, cz, side, mine, theirs] of [[-1, q, 'east', i => i * n + 32, i => i * n], [w, q, 'west', i => i * n, i => i * n + 32], [q, -1, 'south', i => 32 * n + i, i => i], [q, w, 'north', i => i, i => 32 * n + i]]) {
        const f = chunkMesh(p.chunk(cx, cz, 0, { plants: false }), { [side]: d }); let worst = 0; for (let i = 0; i < n; i++) worst = Math.max(worst, Math.abs(f.position[mine(i) * 3 + 1] - line(theirs, (q + i / 32) / w))); assert.ok(worst < 2e-5 * 300, `seed ${seed}, ${d} levels apart, ${side}: ${worst} m`)
      }
    }
  }
})

test('plants stand on the ground, not in the water and not on the trail', () => {
  for (const seed of SEEDS) {
    const p = planOf(seed), W = p.instances(p.spawn.x - 90, p.spawn.z - 90, p.spawn.x + 90, p.spawn.z + 90); let n = 0, wet = 0; const far = new Set(p.elders.filter(e => e.isle).map(e => e.x))
    for (let o = 0; o < W.length; o += ROW) { const s = p.species[W[o + 7]], x = W[o], y = W[o + 1], z = W[o + 2], h = p.height(x, z), foot = s.foot * W[o + 4] / s.scale; if (p.elders.some(e => e.isle && Math.abs(e.x - x) < 1e-3)) continue; n++
      assert.ok(y <= h + 1e-3, `${s.family} floats ${(y - h).toFixed(3)} m`); assert.ok(y > h - foot * 2.2 - 0.2, `${s.family} is buried ${(h - y).toFixed(2)} m, foot ${foot}`)
      if (s.role !== 'shore' && s.layer !== 3) { const l = p.water(x, z); if (l !== null && l > h + 0.06) wet++; assert.ok(p.trail(x, z) < 0.7, `${s.family} on the trail`) } }
    assert.ok(n > 30, `seed ${seed}: ${n} plants round the arrival`); assert.equal(wet, 0)
  }
})

test('trees keep apart, and the clearing you arrive in is open', () => {
  const p = planOf(7), W = p.instances(-200, -200, 200, 200, [0]); assert.ok(W.length / ROW > 40)
  for (let a = 0; a < W.length; a += ROW) for (let b = a + ROW; b < W.length; b += ROW) assert.ok(Math.hypot(W[a] - W[b], W[a + 2] - W[b + 2]) > 1.2, 'two trees in one place')
  const { x, z, yaw } = p.spawn, near = p.instances(x + Math.cos(yaw) * 7 - 5, z + Math.sin(yaw) * 7 - 5, x + Math.cos(yaw) * 7 + 5, z + Math.sin(yaw) * 7 + 5, [0]); assert.equal(near.length, 0)
})

test('water lies over the ground it covers and runs downhill', () => {
  for (const seed of [7, 11]) { const p = planOf(seed); for (const r of p.rivers) for (let i = 1; i < r.length; i++) assert.ok(r[i].level <= r[i - 1].level + 1e-3, 'a river climbs'); for (const l of p.lakes) assert.ok(Number.isFinite(l.level)) }
  let any = 0; for (const seed of [7, 11, 6]) { const p = planOf(seed); for (let i = -4; i < 4; i++) { const w = waterMesh(p.chunk(i, i, 1, { plants: false })); if (w) { any++; assert.ok(w.position.every(Number.isFinite)); assert.ok(Math.max(...w.data.filter((_, k) => k % 3 === 0)) > 0) } } } assert.ok(any > 0)
})

test('heights survive the PNG and RAW files, splat maps have what the plan says', async () => {
  const p = planOf(7), h = heightsOf(p, { size: 65, metres: 128 }), raw = heightRAW(h), png = await heightPNG(h), v = new DataView(raw.buffer), k = (h.max - h.min) / 65535; assert.equal(raw.length, 65 * 65 * 2)
  h.heights.forEach((y, i) => assert.ok(Math.abs(h.min + v.getUint16(i * 2, true) * k - y) <= k))
  const d = new DataView(png.buffer); assert.equal(d.getUint32(16), 65); assert.equal(png[24], 16); assert.equal(png[25], 0); const len = d.getUint32(33), px = inflateSync(png.subarray(41, 41 + len)); assert.equal(px.length, (65 * 2 + 1) * 65)
  for (let j = 0; j < 65; j++) { let a = 0, b = 0; for (let i = 0; i < 65; i++) { const o = j * 131 + 1 + i * 2; a = a + px[o] & 255; b = b + px[o + 1] & 255; assert.equal(a << 8 | b, v.getUint16((j * 65 + i) * 2, true)) } }
  const s = splatOf(p, { size: 16, metres: 64 }); assert.equal(s.splat.length, 1024); const g = p.ground(-32 + 2, -32 + 2, undefined, undefined, false); assert.equal(s.splat[0], Math.round(g[0] * 255))
})

test('a square of world as GLB reads back: land, plants and where they stand', () => {
  const p = planOf(7)
  for (const instancing of ['nodes', 'gpu']) {
    const b = exportWorldGLB(p, { metres: 32, step: 1, triangles: 200, detail: 0.08, layers: [0, 1, 3], instancing }), v = new DataView(b.buffer, b.byteOffset), n = v.getUint32(12, true), j = JSON.parse(new TextDecoder().decode(b.subarray(20, 20 + n))); assert.equal(v.getUint32(0, true), 0x46546C67); assert.equal(v.getUint32(8, true), b.length); assert.equal(v.getUint32(20 + n, true) + 28 + n, b.length)
    for (const a of j.accessors) { const w = j.bufferViews[a.bufferView], size = { 5126: 4, 5125: 4, 5123: 2 }[a.componentType] * { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type]; assert.ok(a.count * size <= w.byteLength); assert.equal(w.byteOffset % 4, 0) }
    const c = j.nodes[0].extras.counts, L = j.nodes.find(q => q.name.startsWith('Land')), acc = j.accessors[j.meshes[L.mesh].primitives[0].attributes.POSITION], at = 28 + n + j.bufferViews[acc.bufferView].byteOffset, x = v.getFloat32(at, true), y = v.getFloat32(at + 4, true), z = v.getFloat32(at + 8, true); assert.ok(Math.abs(p.height(x, z) - y) < 1e-3)
    const plants = instancing === 'nodes' ? j.nodes.filter(q => q.translation) : j.nodes.filter(q => q.extensions); assert.ok(plants.length); if (instancing === 'nodes') { assert.equal(plants.length, c.plants); for (const q of plants) assert.ok(q.translation[1] <= p.height(q.translation[0], q.translation[2]) + 60 && Math.abs(Math.hypot(...q.rotation) - 1) < 1e-5) } else assert.equal(plants.reduce((s, q) => s + j.accessors[q.extensions.EXT_mesh_gpu_instancing.attributes.TRANSLATION].count, 0), c.plants)
  }
  const J = placements(p, { metres: 64 }); assert.equal(J.columns.length, 7); assert.ok(J.species.some(s => s.at.length)); assert.ok(JSON.stringify(J).length > 100); const q = turnOf(1, 0, 0); assert.ok(Math.abs(q[1] - Math.sin(0.5)) < 1e-9)
})

test('names and sizes that make no sense are refused in plain words', () => { assert.throws(() => createWorldPlan({ planet: 'Nowhere' }), /Unknown planet/); assert.throws(() => createWorldPlan({ size: 10 }), /256 to 8192/) })

test('the first view has ground at your feet, plants beside you and one great thing ahead', () => {
  let framed = 0; const seeds = [2, 3, 4, 7, 8, 12, 16, 25]
  for (const seed of seeds) {
    const p = createWorldPlan({ seed }), { x, z, yaw } = p.spawn; let dry = 0, all = 0
    for (let a = -0.5; a <= 0.5; a += 0.125) for (const d of [3, 5, 7, 9]) { const X = x + Math.cos(yaw + a) * d, Z = z + Math.sin(yaw + a) * d, w = p.water(X, Z); all++; if (w === null || w < p.height(X, Z)) dry++ }
    assert.ok(dry / all > 0.7, `seed ${seed}: ${all - dry} of ${all} places before you are under water`); assert.ok(p.elders.filter(e => e.staged).length >= 6, `seed ${seed}: hardly a plant in front`)
    const m = p.landmarks.find(q => q.first); if (m) { const d = Math.hypot(m.x - x, m.z - z), off = Math.abs(Math.atan2(Math.sin(Math.atan2(m.z - z, m.x - x) - yaw), Math.cos(Math.atan2(m.z - z, m.x - x) - yaw))); if (off < 0.2 && m.size / d > 0.2) framed++ }
  }
  assert.ok(framed >= seeds.length - 1, `${framed} of ${seeds.length} first views have their landmark`)
})

test('waterfalls drop, and the river goes on below them', () => { let n = 0; for (const seed of [2, 8, 16, 36]) for (const f of createWorldPlan({ seed }).falls) { n++; assert.ok(f.top - f.low > 2.5 && f.top - f.low < 13.5); assert.ok(Math.abs(Math.hypot(...f.dir) - 1) < 1e-6) } assert.ok(n > 5) })

test('a worker\'s jobs give what the page would have made, and hand over their buffers', () => {
  const s = planOf(7).species.find(q => q.layer === 2), a = work({ job: 'plant', genome: s.genome, detail: 0.1, near: 600, middle: 150, great: 0 }); const raw = grow(s.genome, { detail: 0.1 }).triangles; assert.ok(a.near.triangles <= Math.max(660, raw / 2) && a.middle.triangles <= a.near.triangles, `${s.family}: ${raw} -> ${a.near.triangles} -> ${a.middle.triangles}`) // lighten() comes as near as the plant's shape allows
  assert.ok(buffersIn(a).size > 10); const b = structuredClone(a, { transfer: [...buffersIn(a)].filter(q => q instanceof ArrayBuffer) }); assert.equal(b.near.count, b.near.position.length / 3); assert.equal(a.near.position.length, 0)
  assert.throws(() => work({ job: 'dance' }), /No job/)
})

test('no world reads as Earth but the one asked for by name, and each has something impossible in its first sky', () => {
  const asked = [...Array.from({ length: 40 }, (_, i) => ({ seed: i + 1 })), ...Object.keys(PLANETS).map(planet => ({ seed: 5, planet }))]
  for (const o of asked) {
    const p = createWorldPlan({ ...o, size: 256 }), signs = Object.entries(earthly(p.climate)).filter(e => e[1]).map(e => e[0]), who = `${o.planet ?? o.seed} (${p.planet.type ?? p.planet.surface})`
    if (o.planet === 'Second Earth') { assert.ok(signs.length >= 3, 'Second Earth looks like Earth'); assert.equal(p.omen, null); continue }
    assert.ok(signs.length <= 1, `${who} has our ${signs.join(' and ')}`); assert.ok(p.omen, `${who} has an empty sky`)
    if (p.omen === 'reef') assert.ok(p.islands.length > 1, `${who}: no reef in the sky`); else if (p.omen === 'ring') assert.ok(p.climate.rings, who); else { const m = p.climate.moons.find(m => m.ahead); assert.ok(m && Math.abs(m.azimuth - p.spawn.yaw) < 0.3, `${who}: its ${p.omen} hangs out of sight`) }
  }
})

test('who stands near you has no Earth name: kin of Earth keep to the far woods', () => {
  for (const by of Object.values(ALIENS)) for (const list of Object.values(by)) for (const id of list) { assert.ok(FAMILIES.has(id), id); assert.ok(alienOf(id) > 1, `${id} is cast but scores ${alienOf(id)}`) }
  for (const o of [{ seed: 7 }, { seed: 2 }, { seed: 8 }, { seed: 18 }, { seed: 3, planet: 'Blue star meadow' }]) {
    const p = createWorldPlan({ ...o, size: 512 }), kin = new Set(p.species.filter(s => s.alien < 2).map(s => s.id)); for (const s of p.species) assert.ok(s.alien > 1 || s.far, s.family)
    for (const e of p.elders) assert.ok(!kin.has(e.species) || e.isle, `${p.species[e.species].family} stands in the first view`); const W = p.instances(p.spawn.x - 100, p.spawn.z - 100, p.spawn.x + 100, p.spawn.z + 100); for (let i = 0; i < W.length; i += ROW) if (kin.has(W[i + 7])) assert.ok(p.elders.some(e => e.isle && Math.abs(e.x - W[i]) < 1e-3), `${p.species[W[i + 7]].family} near the arrival`)
  }
})

test('the download is made from what the plan remembers', async () => { const p = createWorldPlan({ seed: 7, size: 256 }), z = await work({ job: 'kit', plan: p.kit, options: { size: 33, glb: null } }); assert.equal(new DataView(z.buffer, z.byteOffset).getUint32(0, true), 0x04034b50); assert.ok(z.length > 5000) })

test('small things gather: thick by stones, trunks and wet edges, thin between, and trails stay clear', () => {
  for (const seed of SEEDS) {
    const p = planOf(seed), { x: X, z: Z } = p.spawn; let bare = 0, full = 0, n = 0
    for (let i = 0; i < 1500; i++) { const x = X + Math.sin(i * 12.9) * 40, z = Z + Math.cos(i * 7.7) * 40, g = p.gather(x, z); assert.ok(g >= 0 && g <= 1); if (p.trail(x, z) > 0.93) assert.ok(g < 0.05, 'a trail is overgrown'); n++; if (g < 0.1) bare++; if (g > 0.6) full++ }
    assert.ok(bare / n > 0.3 && full / n > 0.02, `seed ${seed}: ${bare} bare and ${full} full of ${n}`)
    for (const e of p.elders.filter(e => e.staged && p.species[e.species].layer === 3)) { if (p.trail(e.x, e.z) < 0.2) assert.ok(p.gather(e.x + e.foot + 0.15, e.z) > 0.6, 'nothing gathers at a stone\'s foot') }
  }
})

test('the first view is staged in clusters on both sides, and the way ahead is open', () => {
  for (const seed of SEEDS) {
    const p = planOf(seed), s = p.spawn, list = p.elders.filter(e => e.staged).map(e => { const dx = e.x - s.x, dz = e.z - s.z; return { ...e, on: dx * Math.cos(s.yaw) + dz * Math.sin(s.yaw), across: -dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw) } })
    assert.ok(list.length > 15, `${list.length} staged`); assert.ok(list.some(e => e.across > 0) && list.some(e => e.across < 0))
    for (const e of list) { assert.ok(Math.abs(e.across) >= 0.5, 'something stands in the way'); assert.ok(Math.hypot(e.on, e.across) > 2.4, 'something stands in your face'); assert.ok(list.some(q => q !== e && Math.hypot(q.x - e.x, q.z - e.z) < 2.6), 'one stands alone') }
  }
})

test('plants of the front row are grown finer than the rest', () => {
  const p = planOf(7), e = p.elders.find(e => e.staged && p.species[e.species].layer === 2), genome = p.species[e.species].genome, d = work({ job: 'plant', genome, detail: 0.16, near: 585, middle: 110, great: 4200, fine: 0.26 })
  assert.ok(d.full.triangles <= 4600 && d.full.triangles >= d.near.triangles, `${d.full.triangles} against ${d.near.triangles}`)
})

test('the ground darkens under what stands on it', async () => {
  globalThis.self ??= globalThis; const { createContact } = await import('../src/three/world-contact.js'), p = planOf(7), { x, z } = p.spawn, foot = { map: { value: { dispose() {} } }, centre: { value: { x: 0, y: 0, set(a, b) { this.x = a; this.y = b } } } }
  const k = { s: { scale: 1, layer: 2, foot: 0.1, radius: 0.4 } }, c = createContact(p, { foot }, { asked: () => 1, busy: () => false, each: (a, b, c, d, tell) => tell(k, [x + 3, 0, z, 0, 1], 0) }); c.update({ position: { x, z } }, 1e9)
  assert.ok(c.at(x + 3, z)[0] > 0.7, 'dark at the foot'); assert.ok(c.at(x + 5, z)[0] < 0.02, 'light two metres off'); assert.deepEqual(c.at(x + 300, z), [0, 0])
})

test('in forty worlds no ground along the trails is a black hole or a blank, dry or wet', async () => {
  const { groundSet, bakeGround } = await import('../src/ground/index.js'), { grainOf, leastOf, lifted, linearOf, lumOf, toneOf, WET } = await import('../src/ground/tone.js'), { hex } = await import('../src/core/color.js'), baked = new Map(), low = []
  for (let seed = 1; seed <= 40; seed++) {
    const p = createWorldPlan({ seed, size: 512, detail: 0.5 }), c = p.climate.colours, set = groundSet(p.planet, { seed }), seen = h => lifted(hex(h), leastOf(p.climate)), wear = { flat: seen(c.soil), low: seen(c.sand), patch: seen(c.green), slope: seen(c.rock) }, look = {}
    // Every ground in its world's colour, spot by spot: how light it is on the whole, and how much of it stands out from that.
    for (const k in wear) { const id = JSON.stringify(set[k]), m = baked.get(id) ?? baked.set(id, bakeGround(set[k], { size: 64 })).get(id), t = toneOf(m, k === 'low' ? WET : undefined), all = []; let a = 0, b = 0, n = 0; for (let j = 0; j < m.colour.length; j += 20, n++) { const g = grainOf([linearOf(m.colour[j]), linearOf(m.colour[j + 1]), linearOf(m.colour[j + 2])], t), o = m.occlusion[j >> 2] / 255, l = lumOf(g.map((v, e) => v * wear[k][e])) * (0.35 + 0.65 * o * o); a += l; b += l * l; all.push(l) } a /= n; all.sort((x, y) => x - y); look[k] = [a, Math.sqrt(Math.max(0, b / n - a * a)) / a, all[n * 0.1 | 0]] }
    for (const line of p.trails) for (let i = 0; i < line.length - 2; i += 3) { const q = line[i], to = line[i + 2], l = Math.hypot(to.x - q.x, to.z - q.z) || 1; for (const d of [2, 5, 9, 14]) {
      const x = q.x + (to.x - q.x) / l * d, z = q.z + (to.z - q.z) / l * d, W = p.water(x, z), h = p.height(x, z); if (W !== null && W > h) continue; const G = p.ground(x, z, h, p.slope(x, z), false), k = G[0] > 0.6 ? 'slope' : Math.max((G[2] - 0.62) / 0.38, G[4] * 0.9) > 0.5 ? 'low' : G[1] > 0.55 ? 'patch' : 'flat', [light, spread, pit] = look[k], all = light * (1 - 0.34 * G[4]) * (0.5 + 0.5 * G[7])
      if (all < (p.climate.liquid?.kind === 'lava' ? 0.009 : 0.018) || all > 0.95 || spread < 0.25 || spread > 1.4 || k === 'low' && pit * (1 - 0.34 * G[4]) < 0.012) low.push(`${seed} ${k} ${set[k].kind}: light ${all.toFixed(3)}, pits ${pit.toFixed(3)}, spread ${spread.toFixed(2)}, wet ${G[4].toFixed(2)}`) } }
  }
  assert.deepEqual([...new Set(low)].slice(0, 12), [])
})

test('wet ground and sand fade out by themselves on level land, no straight edges', () => {
  let looked = 0, cut = 0; for (const seed of SEEDS) { const p = planOf(seed); for (const line of p.trails) for (const a of line) for (let k = 0; k < 24; k++) { const x = a.x + Math.cos(k * 2.4) * k * 0.6, z = a.z + Math.sin(k * 2.4) * k * 0.6, A = p.ground(x, z)[4]; looked++; for (const [dx, dz] of [[0.15, 0], [0, 0.15]]) if (Math.abs(p.height(x, z) - p.height(x + dx, z + dz)) < 0.04 && Math.abs(A - p.ground(x + dx, z + dz)[4]) > 0.2) cut++ } }
  assert.ok(cut < looked * 0.002, `${cut} breaks at ${looked} places`)
})

test('every great stone faces outwards: its top looks up, and no face is turned against its normals', async () => {
  const M = await import('../src/world/marks.js'), flat = () => 0
  for (const seed of [1, 2, 3]) for (const [name, d] of Object.entries({ arch: M.archMesh([-20, 0, 0], [20, 0, 0], 20, 3, { seed }), isle: M.isleMesh(0, 30, 0, 12, { seed }), spire: M.spireMesh(0, 0, 15, 50, flat, { seed }), columns: M.columnMesh(0, 0, 20, 25, flat, { seed }), ring: M.ringMesh(0, 0, 0, 20, 3, 0, { seed }), caps: M.capMesh(0, 0, 10, 20, flat, { seed }), boulder: M.boulderMesh(0, 0, 0, 1, 1, { seed }) })) {
    const P = d.position, N = d.normal, I = d.index; let top = 0, against = 0; for (let i = 3; i < P.length; i += 3) if (P[i + 1] > P[top + 1]) top = i; assert.ok(N[top + 1] > 0.1, `${name} ${seed}: its highest point looks ${N[top + 1].toFixed(2)} up`)
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map(e => P[b + e] - P[a + e]), v = [0, 1, 2].map(e => P[c + e] - P[a + e]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if ([0, 1, 2].reduce((s, e) => s + x[e] * (N[a + e] + N[b + e] + N[c + e]), 0) < 0) against++ } assert.ok(against < I.length / 3 * 0.01, `${name} ${seed}: ${against} faces against their normals`)
  }
})

test('water lies level up to its banks: no lake breaks off or plunges beside dry land', () => {
  let looked = 0, plunge = 0, off = 0; for (const seed of [2, 3, 7, 16]) { const p = createWorldPlan({ seed }); for (const l of p.lakes.slice(0, 6)) { const R = Math.sqrt(l.area / Math.PI) * 1.6 + 6; for (let k = 0; k < 500; k++) {
    const a = k * 2.4, r = Math.sqrt(k / 500) * R, x = l.x + Math.cos(a) * r, z = l.z + Math.sin(a) * r, w = p.water(x, z); if (w === null || w < p.height(x, z) || Math.abs(w - l.level) > 0.05) continue; looked++
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz, h = p.height(X, Z), v = p.water(X, Z); if (h > w) continue; if (v === null) off++; else if (Math.abs(v - w) > 0.6) plunge++ } } } }
  assert.ok(looked > 300, `${looked} places on lakes`); assert.ok(plunge + off < looked * 0.02, `${plunge} plunges and ${off} breaks at ${looked} places`)
})

test('a seed keeps its world: people have sent links to these arrivals', () => {
  const known = {"8":[-244.2,-48.6,4.42,"arch"],"15":[87.9,181.1,4.81,"arch"],"16":[-200.5,-79.5,2.46,"columns"],"22":[42.5,28.8,2.46,"ring"]}
  for (const s in known) { const p = createWorldPlan({ seed: +s }), [x, z, yaw, mark] = known[s]; assert.ok(Math.hypot(p.spawn.x - x, p.spawn.z - z) < 0.2 && Math.abs(p.spawn.yaw - yaw) < 0.02, `world ${s} now begins at ${p.spawn.x.toFixed(1)}, ${p.spawn.z.toFixed(1)}`); assert.equal(p.landmarks.find(m => m.first)?.kind ?? null, mark) }
})

test('glass by a lake keeps its bells: clear plants are drawn after the water, and at mid distance on a phone glass is solid', async () => {
  globalThis.self ??= globalThis; const [{ createWorldPlants }, { WORLD_QUALITY }, { createAir }] = await Promise.all(['world-plants', 'world', 'world-air'].map(f => import(`../src/three/${f}.js`))), { readFileSync } = await import('node:fs')
  const p = createWorldPlan({ seed: 16, size: 512, detail: 0.5 }), life = createWorldPlants(p, { renderer: null, quality: { ...WORLD_QUALITY.low }, air: createAir(p.climate), crew: null }), s = p.species.find(q => q.family === 'klein'), k = life.add(s, work(life.jobOf(s)))
  const water = +/n\.water\.renderOrder = ([\d.]+)/.exec(readFileSync(new URL('../src/three/world-ground.js', import.meta.url), 'utf8'))[1]
  assert.ok(k.data.index.length > k.data.solidCount + k.data.thinCount, 'it has glass'); for (const c of k.all) if (c) assert.ok(c.mesh.renderOrder > water, `drawn at ${c.mesh.renderOrder}, the water at ${water}`)
  assert.equal(k.near.mesh.material[2].transparent, true); assert.equal(k.middle.mesh.material[2].transparent, false); life.dispose()
})
