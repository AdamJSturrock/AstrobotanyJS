import { defineFamily } from './registry.js'
import { buildLarder } from '../parts/larder.js'
const DIALS = {
  cutAt: [0.47, 0.53, 0.5, 'Where it is cut', 'shape', 0, 1], gap: [0.15, 0.4, 0.25, 'Gap', 'shape', 0, 1], inside: [0, 0, 0, 'Inside', 'shape', 0, 20], innards: [0.92, 1.12, 1, 'Size of contents', 'shape', 0.5, 1.5],
  ripe: [0.42, 0.6, 0.5, 'Ripeness', 'cover', 0, 1], grime: [0, 0.05, 0, 'Grime', 'cover', 0, 1], dew: [0.15, 0.5, 0.3, 'Dew', 'cover', 0, 1], juice: [0.25, 0.6, 0.4, 'Juice', 'cover', 0, 1],
}
const KINDS = [
  { id: 'glimquat', outline: [[0, -0.86], [0.42, -0.86], [0.86, -0.5], [1, 0], [0.86, 0.52], [0.42, 0.84], [0, 0.78]], core: [-0.35, 0.35], section: { lobes: 9, depth: 0.035 }, relief: [{ kind: 'pits', f: 9, h: 0.012 }], crown: { kind: 'calyx', n: 5, long: 0.3 }, skin: { lit: 0.35 }, inside: { prism: 1 }, form: { crosscut: 1 }, palettes: ['Mango shade'] },
  { id: 'vaultgourd', outline: [[0, -0.95], [0.5, -0.92], [0.86, -0.5], [0.78, 0], [0.46, 0.4], [0.36, 0.72], [0.2, 0.95], [0, 1]], core: [-0.45, 0.6], relief: [{ kind: 'ribs', n: 9, h: 0.05 }], crown: { kind: 'stalk' }, skin: {}, inside: { geode: 1 }, form: { halves: 1 }, palettes: ['Bruised plum'] },
  { id: 'cradlepod', outline: [[0, -1], [0.45, -0.9], [0.8, -0.35], [0.74, 0.25], [0.42, 0.8], [0, 0.98]], core: [-0.45, 0.35], relief: [{ kind: 'windows', f: 3.4, h: 0.03 }], crown: { kind: 'feelers' }, skin: { lit: 0.6 }, inside: { embryo: 1 }, form: { halves: 1 }, palettes: ['Coral noon'] },
]
for (const k of KINDS) defineFamily({ id: k.id, name: k.id, habitat: 'bloom', late: true, echo: 'x', about: 'x', height: [0.3, 0.8], form: k.form, stem: { smooth: 1 }, skins: { plain: 1 }, palettes: k.palettes, genes: { ...DIALS, breath: [0, 0.1], beat: [0, 0], throb: [0, 0.25] }, build: (ctx, m) => buildLarder(ctx, m, k) })
