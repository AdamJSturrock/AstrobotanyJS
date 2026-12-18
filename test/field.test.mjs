import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { PLANETS, grow, speciesOf, worldOf } from '../src/index.js'
import { fieldLayout, hull, ladder, simplify, standCpu, strays } from '../src/ladder.js'
import { inspect } from '../tools/check.mjs'

const w = worldOf(PLANETS['Second Earth']), finite = d => d.position.every(Number.isFinite) && d.normal.every(Number.isFinite)
const tallOne = (() => { for (let i = 0; i < 40; i++) { const g = speciesOf(w, 11 + i * 7919); if (g.height >= 2.5) return g } })()

test('a ladder has five levels, each lighter than the one before, all clean', () => {
  const L = ladder(tallOne)
  assert.equal(L.levels.length, 5)
  L.levels.forEach((d, i) => { assert.ok(finite(d), `level ${i} has a point that is not a number`); assert.deepEqual(inspect(d), [], `level ${i}`); if (i) assert.ok(d.triangles < L.levels[i - 1].triangles, `level ${i} is not lighter`) })
  assert.ok(L.levels[2].triangles < 4000 && L.levels[3].triangles <= 60 && L.levels[4].triangles <= 30)
})
test('far levels stand where the plant does and keep its size', () => {
  const d = grow(tallOne, { detail: 0.12 })
  for (const f of [simplify(d), hull(d), hull(d, { slices: 3, sides: 4 })]) {
    assert.ok(Math.abs(f.max[1] - d.max[1]) < d.height * 0.08, 'top moved'); assert.ok(f.min[1] > -d.height * 0.02, 'reaches underground')
    assert.ok(f.max[0] - f.min[0] < (d.max[0] - d.min[0]) * 1.05 && f.max[0] - f.min[0] > (d.max[0] - d.min[0]) * 0.3, 'wrong width')
  }
})
test('a hull keeps the light of a plant that glows', () => {
  for (let s = 1; s < 60; s++) {
    const d = grow(speciesOf(w, s), { detail: 0.12 }); let lit = 0; for (let i = 0; i < d.count; i++) lit += d.glow[i * 4 + 3]
    if (lit / d.count < 20) continue
    const h = hull(d); let kept = 0; for (let i = 0; i < h.count; i++) kept += h.glow[i * 4 + 3]
    assert.ok(kept > 0, 'the hull lost all its light'); return
  }
  assert.fail('no glowing plant found')
})
test('the same genome bakes the same ladder', () => { const a = ladder(tallOne), b = ladder(tallOne); assert.deepEqual(a.levels[3].position, b.levels[3].position); assert.deepEqual(a.levels[2].index, b.levels[2].index) })
test('plants that wander get room, rooted ones none', () => {
  assert.equal(strays(grow(tallOne, { detail: 0.12 })), 0)
  const free = speciesOf(worldOf(PLANETS['Gas giant skies']), 3); assert.ok(strays(grow(free, { detail: 0.12 })) > 0)
})

test('a field builds its draws and places plants as the shaders do', async () => {
  const species = [1, 2].map(i => ({ share: 1 / i, ladders: [ladder(speciesOf(w, 11 + i * 7919))] }))
  let mod = null
  try { mod = await import('../src/three/field.js') } catch (e) { if (e.code !== 'ERR_MODULE_NOT_FOUND' || !/'three(\/[^']*)?'/.test(e.message)) throw e }
  let f
  if (mod) {
    f = mod.plantField({ getDrawingBufferSize() {}, backend: {} }, { species, cells: [256, 256], spacing: 8 })
    // Two grown levels draw in the plant materials (one draw per list they use), three far levels in the far material.
    const far = f.group.children.filter(m => m.material.type === 'MeshStandardNodeMaterial'); assert.equal(far.length, 2 * 3)
    for (const m of f.group.children) { assert.ok(m.geometry.indirect, 'no indirect draw'); assert.equal(m.frustumCulled, false) }
  } else {
    // No three.js installed: check the CPU layout directly and that the field wires up its indirect draws.
    f = fieldLayout({ species, cells: [256, 256], spacing: 8 })
    const src = readFileSync(new URL('../src/three/field.js', import.meta.url), 'utf8')
    for (const k of ['farMaterial', 'plantMaterial', 'setIndirect', 'frustumCulled = false', 'fieldLayout']) assert.ok(src.includes(k), k)
  }
  let grows = 0, want = 0, n = 0
  for (let z = 0; z < 256; z += 4) for (let x = 0; x < 256; x += 4) { const p = f.plantAt(x, z); n++; grows += p.grows; want += standCpu(x, z); assert.ok(Math.abs(p.x - (x * 8 - 1024)) <= 4 && Math.abs(p.z - (z * 8 - 1024)) <= 4) }
  assert.ok(Math.abs(grows - want) / n < 0.03, 'plants do not grow where the stand says')
  f.dispose?.()
})
