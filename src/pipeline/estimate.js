// How big a file will be, before it is made: near enough to choose by (test/exports-matrix.test.mjs holds it to within a half and double).
import { asked } from '../features.js'
import { CALM } from '../motion.js'

const TEXT = { fbx: 100, obj: 104 } // bytes a vertex and its triangles take as text
/**
 * estimateExport(meshData, format, options) -> { triangles, bones, bytes }. The mesh data is the plant at the detail it will be written at;
 * options are the exporter's own, with every switch in `features`; bones: how many the plant's rig has.
 */
export function estimateExport(d, format, { features = {}, textureSize = 1024, bones = 0, levels = 3, triangles: most = 0 } = {}) {
  const on = id => !!asked(features, id), text = format === 'fbx' || format === 'obj', lod = format === 'lods', kit = format === 'kit', gl = ['glb', 'gltf', 'lods', 'kit'].includes(format), deck = on('cards') && (gl && !lod && !kit || text)
  let V = d.count, T = Math.round(d.triangles ?? d.index.length / 3); if (deck) { T = Math.min(T, (most || 600) * 2); V = T * 1.5 }
  if (format === 'stl') return { triangles: T, bones: 0, bytes: 84 + T * 50 + beside(on) }
  if (format === 'ply') return { triangles: T, bones: 0, bytes: 200 + V * 33 + T * 14 + beside(on) }
  if (format === 'usdz') return { triangles: T, bones: 0, bytes: V * 120 + T * 32 + beside(on) }
  const skin = on('bones'), uv = on('textures') || deck, W = uv && !deck ? V * 1.7 : V // a seam in the UV map doubles its vertices
  // Pictures: how well they squeeze depends on how much of the square is filled.
  const px = deck ? 1024 : textureSize, fine = (1024 / px) ** 0.6, picture = uv ? px * px * fine * (deck ? 1.1 : 0.85 + (on('relief') ? 0.5 : 0)) : 0 // larger ones hold more of the same
  const who = { ...CALM, ...d.genome.genes }, rate = Math.max(4, (who.beat > 0 || who.throb > 0) ? who.tempo * 10 : 0), room = Math.max(8, Math.floor(24e6 / (d.count * 12))), loop = on('wind') && !skin && gl ? Math.min(48, room, Math.max(12, Math.ceil(6 * rate))) : 0
  const acts = [['grow', 16], ['open', 4], ['touch', 9]].reduce((s, [id, n]) => s + (on(id) && format !== 'obj' ? n : 0), 0), kept = Math.min(acts, Math.max(acts / 2, (format === 'fbx' ? 8e6 : 24e6) / (d.count * 12)))
  let bytes = text ? W * TEXT[format] * (skin && format === 'fbx' ? 1.1 : 1) + T * 20 + kept * V * 26 + (format === 'fbx' && skin ? bones * (on('wind') ? 9000 : 1500) : 0) : W * (24 + (uv ? 8 : 12) + 8 + (skin ? 24 : 0) + (loop + kept) * 12 * (who.spin > 0 && loop ? 2 : 1)) + T * 12 + (skin ? bones * (on('wind') ? 2600 : 600) : 0) + 6000
  bytes += picture; if (format === 'gltf') bytes *= 4 / 3
  if (lod) bytes *= 1.75; if (kit && on('lods')) bytes *= 1.5
  return { triangles: T, bones: skin ? bones : 0, bytes: Math.round(bytes + beside(on)) }
}
const beside = on => (on('impostor') ? 600e3 : 0) + (on('voice') ? 250e3 : 0) + (on('effects') ? 12e3 : 0) + (on('harvest') ? 5e3 : 0)
