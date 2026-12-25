// Broken points (NaN) at low detail: parts of the plant vanish and the exporters fail on them.
import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRig, grow } from '../src/index.js'

test('spruces and lattice-barked birches have no broken points at any detail, and take a rig', () => {
  for (const [family, seed] of [['spruce', 964], ['spruce', 25], ['spruce', 1234], ['kinhimalayanbirch', 1104]]) for (const detail of [1, 0.5, 0.35, 0.2]) {
    const d = grow({ family, seed }, { detail }); assert.ok(d.position.every(Number.isFinite), `${family} ${seed} at ${detail}`); assert.ok(d.normal.every(Number.isFinite)); assert.ok(buildRig(d, { maxBones: 64 }).bones.length > 2)
  }
})
