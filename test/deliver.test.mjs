import test from 'node:test'
import assert from 'node:assert/strict'
import { CALM, grow, pose } from '../src/index.js'
// Downloads, levels and forests need three.js; without it installed these tests skip (CI installs it).
const THREE = await import('three/webgpu').catch(() => null), need = { skip: !THREE && 'three is not installed' }
const { bakeLoop, exportGLB, exportGLTF, exportUSDZ } = THREE ? await import('../src/three/export.js') : {}, { createLOD, PlantLOD } = THREE ? await import('../src/three/lod.js') : {}
const { layoutWorld, plantWorld } = THREE ? await import('../src/three/forest.js') : {}, { plantMaterials } = THREE ? await import('../src/three/material.js') : {}
const { GLTFLoader } = THREE ? await import('three/addons/loaders/GLTFLoader.js') : {}

const load = async blob => new GLTFLoader().parseAsync(await blob.arrayBuffer(), '')
const meshesOf = gltf => { const out = []; gltf.scene.traverse(o => o.isMesh && out.push(o)); return out }
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1]

// A heartbeat that travels, a rootless spinner, and a swimmer that beats and drifts.
for (const [family, seed] of [['lungtree', 7], ['whirligig', 7], ['skybell', 7]]) test(`a ${family} downloads as a seamless loop that matches the plant`, need, async () => {
  const d = grow({ family, seed }, { detail: 0.12 }), who = { ...CALM, ...d.genome.genes }, gltf = await load(await exportGLB(d)), baked = bakeLoop(d, { normals: who.spin > 0 })
  const [clip] = gltf.animations, meshes = meshesOf(gltf), g = meshes[0].geometry, F = baked.frames.length, base = g.attributes.position.array, morph = g.morphAttributes.position
  assert.equal(clip.name, 'Loop'); assert.equal(morph.length, F); assert.ok(g.morphTargetsRelative)
  assert.ok(Math.abs(clip.duration - baked.seconds) < 1e-4, 'the clip lasts one loop'); assert.ok(Math.abs(gltf.scene.children[0].userData.loop - baked.seconds) < 1e-3)
  // Every key shows one frame; the last key shows the first again, so playback wraps without a jump.
  for (const tr of clip.tracks) { assert.ok(tr.name.endsWith('.morphTargetInfluences')); assert.equal(tr.times.length, F + 1); assert.deepEqual([...tr.values.slice(0, F)], [...tr.values.slice(-F)]); assert.ok(Math.abs(tr.times[F] - baked.seconds) < 1e-4) }
  const at = k => { const P = new Float32Array(base.length), D = morph[k].array; for (let i = 0; i < P.length; i++) P[i] = base[i] + D[i]; return P }
  // Before the blend, a frame is exactly the CPU pose at its moment, with the rhythms fitted to the loop.
  const fitted = { ...d, genome: { ...d.genome, genes: baked.genes } }
  for (const k of [0, Math.floor(F * 0.4)]) { const want = pose(fitted, { time: k * baked.seconds / F }), got = at(k); let worst = 0; for (let i = 0; i < want.length; i++) worst = Math.max(worst, Math.abs(want[i] - got[i])); assert.ok(worst < 1e-4, `frame ${k} is off by ${worst} m`) }
  // It moves, and it comes back: the step over the seam is no bigger than the steps inside the loop.
  const frames = Array.from({ length: F }, (_, k) => at(k)), step = (A, B) => { let s = 0; for (let i = 0; i < A.length; i++) s = Math.max(s, Math.abs(A[i] - B[i])); return s }
  const steps = frames.map((P, k) => step(P, frames[(k + 1) % F])), reach = Math.max(...frames.map(P => step(P, base)))
  assert.ok(reach > d.height * 0.004, `it hardly moves: ${reach} m`); assert.ok(steps[F - 1] <= Math.max(...steps.slice(0, -1)) * 1.05 + 1e-6, `the seam jumps ${steps[F - 1]} m against ${median(steps)}`)
  // Glow keeps a material of its own.
  if (d.glow.some((v, i) => i % 4 === 3 && v > 200)) assert.ok(meshes.some(m => m.material.name.startsWith('light') && m.material.emissive.getHex() > 0), 'no light material')
  if (who.spin > 0) { assert.equal(g.morphAttributes.normal?.length, F, 'a spinner turns its normals too'); const n = g.attributes.normal.array, dn = g.morphAttributes.normal[Math.floor(F / 3)].array; for (let i = 0; i < n.length; i += 300) { const l = Math.hypot(n[i] + dn[i], n[i + 1] + dn[i + 1], n[i + 2] + dn[i + 2]); assert.ok(Math.abs(l - 1) < 0.01, `turned normal of length ${l}`) } }
})

test('a loop fits the rhythms: whole heartbeats, whole waves, whole turns', need, () => {
  for (const [family, seed] of [['anemone', 7], ['lungtree', 7], ['whirligig', 7]]) {
    const d = grow({ family, seed }, { detail: 0.08 }), who = { ...CALM, ...d.genome.genes }, b = bakeLoop(d, { frames: 12 }), whole = x => Math.abs(x - Math.round(x)) < 1e-6 && Math.round(x) !== 0
    if (who.beat || who.throb) assert.ok(whole(b.seconds * who.tempo), `${family}: ${b.seconds * who.tempo} beats`)
    if (who.breath) assert.ok(whole(b.seconds * b.genes.signal), `${family}: ${b.seconds * b.genes.signal} waves`)
    if (who.spin) assert.ok(whole(b.seconds * b.genes.spin * 2.4 / (2 * Math.PI)), `${family}: not whole turns`)
    assert.ok(Math.abs(b.genes.signal - who.signal) <= 0.5 / b.seconds + 1e-9, 'waves keep their pace, near enough')
  }
})

test('downloads are plain glTF, still GLB and USDZ too, and growing is a clip', need, async () => {
  const d = grow({ family: 'pitcher', seed: 4 }, { detail: 0.1 })
  const text = JSON.parse(await (await exportGLTF(d, { frames: 8 })).text()); assert.equal(text.animations.length, 1); assert.match(text.buffers[0].uri, /^data:/)
  const still = await load(await exportGLB(d, { animate: false })); assert.equal(still.animations.length, 0); assert.equal(meshesOf(still)[0].geometry.morphAttributes.position, undefined)
  const both = await load(await exportGLB(d, { frames: 8, grow: 4 })); assert.deepEqual(both.animations.map(a => a.name), ['Loop', 'Grow'])
  const usdz = new Uint8Array(await (await exportUSDZ(d, { time: 1 })).arrayBuffer()); assert.equal(String.fromCharCode(usdz[0], usdz[1]), 'PK')
  const lean = await load(await exportGLB(d, { budget: 1e6 })), full = bakeLoop(d).frames.length; assert.ok(full > 8); assert.equal(meshesOf(lean)[0].geometry.morphAttributes.position.length, Math.max(8, Math.floor(1e6 / (d.count * 12))), 'the budget cuts frames')
})

test('createLOD swaps by size on screen and every level moves and glows alike', need, () => {
  const lod = createLOD({ family: 'lungtree', seed: 7 }), L = lod.levels, cam = new THREE.PerspectiveCamera(50, 1, 0.1, 2000)
  assert.ok(L.length >= 2); for (let i = 1; i < L.length; i++) assert.ok(L[i].object.userData.plant.triangles < L[i - 1].object.userData.plant.triangles * 0.85)
  for (const l of L) { assert.equal(l.object.material, plantMaterials()); for (const k of ['breath', 'beat', 'throb', 'tempo', 'signal', 'run']) assert.equal(l.object.userData.plant[k], L[0].object.userData.plant[k]) }
  const seen = []; for (const z of [2, 6, 15, 40, 120, 400]) { cam.position.set(0, 1, z); cam.updateMatrixWorld(); lod.updateMatrixWorld(); lod.update(cam); seen.push(lod.getCurrentLevel()); assert.equal(L.filter(l => l.object.visible).length, 1) }
  assert.deepEqual(seen, [...seen].sort((a, b) => a - b), 'further is never finer'); assert.equal(seen[0], 0); assert.equal(seen.at(-1), L.length - 1)
  // At the edge of a threshold it holds its level both ways.
  const edge = lod.size / (2 * Math.tan(25 * Math.PI / 180) * L[0].screen); cam.position.set(0, 0, edge * 0.97); cam.updateMatrixWorld(); lod.update(cam); const a = lod.getCurrentLevel(); cam.position.z = edge * 1.03; cam.updateMatrixWorld(); lod.update(cam); assert.equal(lod.getCurrentLevel(), a)
  lod.scale.setScalar(4); lod.updateMatrixWorld(); cam.position.set(0, 0, 120); cam.updateMatrixWorld(); lod.update(cam); assert.ok(lod.share > 0.1, 'a bigger copy counts as bigger')
  lod.setAge(0.4); for (const l of L) assert.equal(l.object.userData.plant.age, 0.4)
  const twin = lod.clone(); assert.ok(twin instanceof PlantLOD); assert.equal(twin.size, lod.size); twin.levels.forEach((l, i) => { assert.equal(l.screen, L[i].screen); assert.equal(l.object.geometry, L[i].object.geometry); assert.notEqual(l.object.userData.plant, L[i].object.userData.plant) })
  const culled = createLOD({ family: 'lungtree', seed: 7 }, { cull: 0.01 }); cam.position.set(0, 0, 5000); cam.updateMatrixWorld(); culled.updateMatrixWorld(); culled.update(cam); assert.equal(culled.levels[culled.getCurrentLevel()].object.name, 'hidden')
})

const nearest = list => list.map(a => Math.min(...list.filter(b => b !== a).map(b => Math.hypot(a.x - b.x, a.z - b.z))))
test('a world is laid out like vegetation: big plants apart, small ones in clumps, bare patches', need, () => {
  const kinds = [{ radius: 3, height: 9, share: 1 }, { radius: 0.8, height: 2, share: 1 }, { radius: 0.25, height: 0.4, share: 1 }], side = 60, spots = layoutWorld(kinds, side, { seed: 5 })
  assert.deepEqual(spots, layoutWorld(kinds, side, { seed: 5 }), 'the same seed lays out the same')
  // Clark and Evans: mean nearest neighbour against the same number scattered at random. Over 1 is spaced out, under 1 clumped.
  const ratio = k => { const p = spots.filter(s => s.kind === k); return nearest(p).reduce((a, b) => a + b, 0) / p.length / (0.5 / Math.sqrt(p.length / side ** 2)) }
  assert.ok(ratio(0) > 1.1, `tall plants are not spaced: ${ratio(0)}`); assert.ok(ratio(2) < 0.9, `low plants are not clumped: ${ratio(2)}`)
  const tall = spots.filter(s => s.kind === 0); for (const d of nearest(tall)) assert.ok(d >= 6 * 0.85 - 1e-9, 'two crowns overlap')
  for (const s of spots.filter(s => s.kind > 0)) for (const t of tall) assert.ok(Math.hypot(s.x - t.x, s.z - t.z) >= 0.9 - 1e-9, 'something grows on a trunk')
  // Bare ground: points of a grid with no plant standing within a metre and a half, against the same world with no gaps asked for.
  const bare = list => { let n = 0, all = 0; for (let x = -side / 2; x < side / 2; x += 1.5) for (let z = -side / 2; z < side / 2; z += 1.5) { all++; if (!list.some(s => Math.hypot(s.x - x, s.z - z) < 1.5)) n++ } return n / all }
  const open = bare(spots), shut = bare(layoutWorld(kinds, side, { seed: 5, gaps: 0 })); assert.ok(open > shut + 0.06, `bare ground ${open} against ${shut} with no gaps`)
  for (const s of spots) assert.ok(Math.abs(s.x) <= side / 2 && Math.abs(s.z) <= side / 2)
  const round = layoutWorld(kinds, { radius: 10, x: 50, z: -20 }, { seed: 5 }); for (const s of round) assert.ok(Math.hypot(s.x - 50, s.z + 20) <= 10 + 1e-9)
})

test('plantWorld fills ground with a world\'s species, cheaply and each copy a little different', need, () => {
  const f = plantWorld('Second Earth', 24, { seed: 2, species: 4, individuals: 2, detail: 0.08, triangles: 4e5 }), s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3(), m = new THREE.Matrix4()
  assert.ok(f.children.length >= 2 && f.children.every(c => c.isInstancedMesh && c.material === plantMaterials()))
  let tris = 0, copies = 0; const yaws = new Set(), sizes = []
  for (const c of f.children) { tris += c.count * c.userData.plant.triangles; copies += c.count; for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); m.decompose(p, q, s); sizes.push(s.x); yaws.add(q.y.toFixed(3)); assert.ok(Math.abs(p.x) <= 12 && Math.abs(p.z) <= 12) } }
  assert.equal(copies, f.userData.copies); assert.ok(tris <= 4e5 * 1.05, `${tris} triangles`)
  assert.ok(Math.min(...sizes) >= 0.76 - 1e-6 && Math.max(...sizes) <= 1.24 + 1e-6 && Math.max(...sizes) - Math.min(...sizes) > 0.05, 'sizes vary a little'); assert.ok(yaws.size > copies * 0.8, 'copies are turned')
  const species = new Set(f.userData.species.map(x => x.genome.name.latin)); assert.equal(species.size, f.userData.species.length)
  for (const sp of f.userData.species) assert.equal(sp.genome.world.seed, 11)
})
