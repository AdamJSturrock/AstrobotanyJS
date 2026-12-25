import test from 'node:test'
import assert from 'node:assert/strict'
import { grow } from '../src/index.js'
import { pose } from '../src/motion.js'

const three = await import('three/webgpu').catch(() => null)

test('grove: thin tissue faces both ways, the swing bound holds, and both ways of drawing plant the same copies', { skip: !three && 'three.js is not installed' }, async () => {
  const { createGrove, frontOnly, suits, swingOf } = await import('../src/three/grove.js')
  for (const family of ['birch', 'kelp', 'kinenglishoak']) {
    const d = grow({ family, seed: 25 }, { detail: 0.2 }), f = frontOnly(d); assert.ok(suits(d))
    assert.equal(f.triangles, (d.solidCount + d.thinCount * 2) / 3); assert.ok(f.index.every(i => i < f.count))
    for (let i = 0; i < d.thinCount; i += 3) { const a = d.solidCount + i, b = a + d.thinCount, at = j => [...f.position.subarray(f.index[j] * 3, f.index[j] * 3 + 3)].join(); assert.equal(at(a), at(b)); assert.equal(at(a + 1), at(b + 2)) }
    const far = swingOf(d); for (const time of [3.3, 17.9, 61.2, 140.4]) { const P = pose(d, { time }); for (let i = 0; i < d.count * 3; i += 3) assert.ok(Math.hypot(P[i] - d.position[i], P[i + 1] - d.position[i + 1], P[i + 2] - d.position[i + 2]) <= far, `${family} moves past its bound at ${time}`) }
  }
  const data = grow({ family: 'birch', seed: 25 }, { detail: 0.2 }), places = [0, 5, 9].map(x => new three.Matrix4().makeTranslation(x, 0, 0))
  const cut = createGrove([{ data, places }], { meshlets: true }), plain = createGrove([{ data, places }]); let copies = 0
  cut.traverse(o => { if (o.isMesh && !o.isInstancedMesh) { copies++; assert.equal(o.material.side, three.FrontSide); assert.equal(o.material.userData.plant.height, data.height) } })
  assert.equal(copies, 3); assert.equal(plain.children[0].count, 3)
})
