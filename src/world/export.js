// A world for other programs: the land and its plants as one GLB, the heights as a 16 bit PNG or RAW file, what the ground is made of as
// splat maps, and where every plant stands as JSON. No three.js: it runs in node and in a worker.
import { encodePNG, crc32 } from '../pipeline/png.js'
import { buildZip } from '../pipeline/zip.js'
import { hex } from '../core/color.js'
import { clamp, mix } from '../core/math.js'
import { grow } from '../grow.js'
import { lighten } from '../core/budget.js'
import { BIOMES, chunkMesh, CHUNK, ROW, waterMesh } from './plan.js'

const text = o => new TextEncoder().encode(JSON.stringify(o))
/** Heights over a square: { size (points a side), metres, x0, z0, min, max, heights }. area: { x, z, metres }, the whole map when left out. */
export function heightsOf(plan, { size = 513, x = 0, z = 0, metres = plan.size } = {}) {
  const H = new Float32Array(size * size), x0 = x - metres / 2, z0 = z - metres / 2, s = metres / (size - 1); let min = Infinity, max = -Infinity
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k++) { const h = H[k] = plan.height(x0 + i * s, z0 + j * s); if (h < min) min = h; if (h > max) max = h }
  return { size, metres, x0, z0, min, max, heights: H }
}
/** The heights as RAW: 16 bit whole numbers, low byte first, 0 at min and 65535 at max. Unity and Unreal read it as it is (Unreal: sizes such as 505, 1009 or 2017). */
export function heightRAW(h) { const out = new Uint8Array(h.size * h.size * 2), v = new DataView(out.buffer), k = 65535 / Math.max(1e-6, h.max - h.min); h.heights.forEach((y, i) => v.setUint16(i * 2, Math.round((y - h.min) * k), true)); return out }
/** The heights as a grey PNG of 16 bits. */
export async function heightPNG(h) {
  // encodePNG packs four bytes to a pixel, so its squeezed bytes would not do: rows of 16 bit grey are written here and squeezed the same way.
  const n = h.size, raw = new Uint8Array((n * 2 + 1) * n), k = 65535 / Math.max(1e-6, h.max - h.min)
  for (let j = 0, o = 0; j < n; j++) { raw[o++] = 1; let a = 0, b = 0; for (let i = 0; i < n; i++) { const v = Math.round((h.heights[j * n + i] - h.min) * k), hi = v >> 8, lo = v & 255; raw[o++] = hi - a & 255; raw[o++] = lo - b & 255; a = hi; b = lo } }
  const part = (type, d) => { const out = new Uint8Array(12 + d.length), v = new DataView(out.buffer); v.setUint32(0, d.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i); out.set(d, 8); v.setUint32(8 + d.length, crc32(out.subarray(4, 8 + d.length))); return out }, head = new Uint8Array(13), v = new DataView(head.buffer); v.setUint32(0, n); v.setUint32(4, n); head[8] = 16
  return join([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', await squeeze(raw)), part('IEND', new Uint8Array(0))])
}
const join = list => { const out = new Uint8Array(list.reduce((s, a) => s + a.length, 0)); let at = 0; for (const a of list) { out.set(a, at); at += a.length } return out }
async function squeeze(raw) { const c = new CompressionStream('deflate'), w = c.writable.getWriter(); w.write(raw); w.close(); return new Uint8Array(await new Response(c.readable).arrayBuffer()) }
/** What the ground is made of, as two RGBA pictures. splat: rock, green, sand, snow. extra: wet, trail, cracks, light under the trees. Bare soil is what splat leaves over. */
export function splatOf(plan, { size = 512, x = 0, z = 0, metres = plan.size } = {}) {
  const splat = new Uint8Array(size * size * 4), extra = splat.slice(), s = metres / size
  for (let j = 0, k = 0; j < size; j++) for (let i = 0; i < size; i++, k += 4) { const g = plan.ground(x - metres / 2 + (i + 0.5) * s, z - metres / 2 + (j + 0.5) * s, undefined, undefined, false); for (let c = 0; c < 4; c++) { splat[k + c] = Math.round(clamp(g[c]) * 255); extra[k + c] = Math.round(clamp(g[c + 4]) * 255) } }
  return { size, metres, splat, extra }
}

/** Every plant and stone in a square, for an engine that has the species as assets. Metres, +Y up, yaw in radians round Y; tilt is the slope it leans with. */
export function placements(plan, { x = 0, z = 0, metres = plan.size, layers = [0, 1, 3] } = {}) {
  const W = plan.instances(x - metres / 2, z - metres / 2, x + metres / 2, z + metres / 2, layers), r = v => +v.toFixed(3), list = plan.species.map(s => ({ id: s.id, name: s.genome.name?.common ?? s.family, family: s.family, role: s.role, why: s.why, height: s.height, genome: s.genome, at: [] }))
  for (let o = 0; o < W.length; o += ROW) list[W[o + 7]].at.push([r(W[o]), r(W[o + 1]), r(W[o + 2]), r(W[o + 3]), r(W[o + 4]), r(W[o + 5]), r(W[o + 6])])
  return { world: plan.seed, planet: plan.planet, metres, centre: [x, z], columns: ['x', 'y', 'z', 'yaw', 'scale', 'tiltX', 'tiltZ'], species: list, landmarks: plan.landmarks.map(({ mesh, ...m }) => m), biomes: BIOMES, liquid: plan.climate.liquid && { name: plan.climate.liquid.name, fluid: plan.climate.liquid.id, color: plan.climate.liquid.color }, sky: plan.climate.sky, star: plan.climate.star, spawn: plan.spawn, trails: plan.trails.map(t => t.map(p => [r(p.x), r(p.z)])) }
}

/** The colour of ground from its eight numbers, linear. */
export function groundColour(plan) {
  const c = Object.fromEntries(Object.entries(plan.climate.colours).map(([k, v]) => [k, hex(v)])), to = (a, b, t) => { for (let i = 0; i < 3; i++) a[i] = mix(a[i], b[i], t) }
  return (g, e, k) => { const o = [...c.soil]; to(o, c.sand, g[k + 2] / 255); to(o, c.green, g[k + 1] / 255); to(o, c.sand, e[k + 1] / 255 * 0.5); to(o, c.rock, g[k] / 255); to(o, c.snow, g[k + 3] / 255); const s = (1 - 0.45 * e[k] / 255) * mix(0.55, 1, e[k + 3] / 255); return o.map(v => v * s) }
}

/**
 * exportWorldGLB(plan, options) -> Uint8Array. A square of land with its liquid, landmarks and plants.
 * x, z: middle of the square in metres. metres: its side (128). step: metres between points of the land (2). triangles: about the most in one
 * plant (800). detail: how finely plants are grown first. layers: trees 0, understorey 1, herbs 2, stones 3.
 * instancing: 'nodes' (default) puts one node for each plant, all sharing one mesh: every program reads that. 'gpu' writes EXT_mesh_gpu_instancing
 * instead, one node for each species, for three.js, Babylon.js and engines that know it. grown: { [species id]: mesh data } you already have.
 */
export function exportWorldGLB(plan, { x = plan.spawn.x, z = plan.spawn.z, metres = 128, step = 2, triangles = 800, detail = 0.16, layers = [0, 1, 2, 3], instancing = 'nodes', water = true, landmarks = true, grown = {} } = {}) {
  const parts = [], json = { asset: { version: '2.0', generator: 'AstrobotanyJS world' }, scene: 0, scenes: [{ name: `World ${plan.seed}`, nodes: [0] }], nodes: [{ name: `World ${plan.seed}`, children: [], extras: { seed: plan.seed, planet: plan.planet } }], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [] }; let at = 0
  const view = (a, target) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), pad = (4 - b.length % 4) % 4; json.bufferViews.push({ buffer: 0, byteOffset: at, byteLength: b.length, ...(target ? { target } : {}) }); parts.push(b, new Uint8Array(pad)); at += b.length + pad; return json.bufferViews.length - 1 }
  const accessor = (a, type, componentType, count, more = {}, target = 34962) => { json.accessors.push({ bufferView: view(a, target), componentType, count, type, ...more }); return json.accessors.length - 1 }
  const box = P => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i++) { const c = i % 3; if (P[i] < lo[c]) lo[c] = P[i]; if (P[i] > hi[c]) hi[c] = P[i] } return { min: lo, max: hi } }
  const material = m => { json.materials.push({ doubleSided: false, ...m }); return json.materials.length - 1 }, node = n => { json.nodes.push(n); json.nodes[0].children.push(json.nodes.length - 1) }
  /** colour: bytes RGBA, linear, as glTF wants vertex colours. */
  const mesh = (name, d, colour, prims) => { const n = d.position.length / 3, attributes = { POSITION: accessor(d.position, 'VEC3', 5126, n, box(d.position)), NORMAL: accessor(d.normal, 'VEC3', 5126, n), ...(colour ? { COLOR_0: accessor(colour, 'VEC4', 5123, n, { normalized: true }) } : {}) }; json.meshes.push({ name, primitives: prims.map(([list, m]) => ({ attributes, indices: accessor(list instanceof Uint32Array ? list : new Uint32Array(list), 'SCALAR', 5125, list.length, {}, 34963), material: m })) }); return json.meshes.length - 1 }
  const tint = groundColour(plan), painted = d => { const n = d.position.length / 3, C = new Uint16Array(n * 4); for (let i = 0; i < n; i++) { const c = tint(d.ground, d.extra, i * 4); for (let k = 0; k < 3; k++) C[i * 4 + k] = Math.round(clamp(c[k]) * 65535); C[i * 4 + 3] = 65535 } return C }
  const ground = material({ name: 'Ground', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.95 } })

  // The land in chunks of the plan itself, all of one level, so their edges are the same points.
  const level = Math.max(0, Math.round(Math.log2(step))), span = CHUNK * 2 ** level, L = plan.climate.liquid; let wet = null, squares = 0, placed = 0, drawn = 0
  const x0 = Math.floor((x - metres / 2) / span), z0 = Math.floor((z - metres / 2) / span), n = Math.max(1, Math.round(metres / span)), lx = x0 * span, lz = z0 * span, hx = lx + n * span, hz = lz + n * span
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = plan.chunk(x0 + i, z0 + j, level, { plants: false }), d = chunkMesh(c); node({ name: `Land ${i} ${j}`, mesh: mesh(`Land ${i} ${j}`, d, painted(d), [[d.index, ground]]) }); squares++; drawn += d.triangles; const w = water && L ? waterMesh(c) : null
    if (w) { const N = new Float32Array(w.position.length); for (let q = 1; q < N.length; q += 3) N[q] = 1; wet ??= material({ name: L.name, ...(L.clear > 0.05 && !L.frozen ? { alphaMode: 'BLEND' } : {}), pbrMetallicRoughness: { baseColorFactor: [...hex(L.kind === 'water' ? L.deep : L.color), L.clear > 0.05 && !L.frozen ? 0.78 : 1], metallicFactor: 0, roughnessFactor: L.soft ? 1 : 0.06 }, ...(L.kind === 'lava' ? { emissiveFactor: hex(L.color) } : {}) }); node({ name: `${L.name} ${i} ${j}`, mesh: mesh(`${L.name} ${i} ${j}`, { position: w.position, normal: N }, null, [[w.index, wet]]) }) }
  }
  if (landmarks) for (const m of plan.landmarks) if (m.mesh && m.x >= lx && m.x < hx && m.z >= lz && m.z < hz) { const d = m.mesh(); node({ name: m.name, mesh: mesh(m.name, d, painted(d), [[d.index, ground]]) }); drawn += d.triangles }

  // Plants: one mesh for each species, with colour and light kept in its points.
  const W = plan.instances(lx, lz, hx, hz, layers), by = new Map(); for (let o = 0; o < W.length; o += ROW) (by.get(W[o + 7]) ?? by.set(W[o + 7], []).get(W[o + 7])).push(o)
  for (const [id, list] of by) {
    const s = plan.species[id], d = grown[id] ?? lighten(grow(s.genome, { detail }), triangles), n = d.count, C = new Uint16Array(n * 4), name = s.genome.name?.common ?? s.family; let top = 0, lit = 0
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { const v = (d.ink[i * 4 + k] / 255) ** 2; C[i * 4 + k] = Math.round(v * 65535) } C[i * 4 + 3] = 65535; const g = d.glow[i * 4 + 3] / 255; if (g > 0.25) lit++; top = Math.max(top, g) }
    const glow = lit / n > 0.3 ? hex(plan.climate.colours.glow).map(v => v * 0.25) : null, a = d.solidCount ?? d.index.length, b = d.thinCount ?? 0, sort = (k, more) => material({ name: `${name} ${k}`, pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 0.75 }, ...(glow ? { emissiveFactor: glow } : {}), ...more }), prims = []
    if (a) prims.push([d.index.slice(0, a), sort('solid', {})]); if (b) prims.push([d.index.slice(a, a + b), sort('thin', { doubleSided: true })]); if (d.index.length > a + b) prims.push([d.index.slice(a + b), sort('glass', { alphaMode: 'BLEND', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 0.45], metallicFactor: 0, roughnessFactor: 0.12 } })])
    const m = mesh(name, d, C, prims), real = d.max?.[1] > 0.02 ? d.max[1] : d.height, fix = clamp(s.height / s.scale / real, 0.5, 2), T = new Float32Array(list.length * 3), R = new Float32Array(list.length * 4), S = new Float32Array(list.length * 3)
    list.forEach((o, i) => { T.set([W[o], W[o + 1], W[o + 2]], i * 3); R.set(turnOf(W[o + 3], W[o + 5], W[o + 6]), i * 4); S.fill(W[o + 4] * fix, i * 3, i * 3 + 3) }); placed += list.length; drawn += list.length * d.index.length / 3
    if (instancing === 'gpu') { (json.extensionsUsed ??= []).includes('EXT_mesh_gpu_instancing') || json.extensionsUsed.push('EXT_mesh_gpu_instancing'); json.extensionsRequired = ['EXT_mesh_gpu_instancing']; node({ name, mesh: m, extensions: { EXT_mesh_gpu_instancing: { attributes: { TRANSLATION: accessor(T, 'VEC3', 5126, list.length, {}, 0), ROTATION: accessor(R, 'VEC4', 5126, list.length, {}, 0), SCALE: accessor(S, 'VEC3', 5126, list.length, {}, 0) } } }, extras: { species: id, role: s.role } }) }
    else { const kids = []; for (let i = 0; i < list.length; i++) { json.nodes.push({ name: `${name} ${i + 1}`, mesh: m, translation: [...T.subarray(i * 3, i * 3 + 3)], rotation: [...R.subarray(i * 4, i * 4 + 4)], scale: [...S.subarray(i * 3, i * 3 + 3)] }); kids.push(json.nodes.length - 1) } json.nodes.push({ name, children: kids, extras: { species: id, family: s.family, role: s.role } }); json.nodes[0].children.push(json.nodes.length - 1) }
  }
  json.nodes[0].extras.counts = { squares, plants: placed, triangles: Math.round(drawn) }; json.buffers.push({ byteLength: at })
  let head = text(json); head = join([head, new Uint8Array((4 - head.length % 4) % 4).fill(32)]); const top = new Uint8Array(20), v = new DataView(top.buffer), mid = new Uint8Array(8), u = new DataView(mid.buffer)
  v.setUint32(0, 0x46546C67, true); v.setUint32(4, 2, true); v.setUint32(8, 28 + head.length + at, true); v.setUint32(12, head.length, true); v.setUint32(16, 0x4E4F534A, true); u.setUint32(0, at, true); u.setUint32(4, 0x004E4942, true); return join([top, head, mid, ...parts])
}
/** The turn of an instance: round Y by yaw, then leaning with the slope, as the drawn world has it. [x, y, z, w]. */
export function turnOf(yaw, tx, tz) {
  const l = Math.hypot(tx, 1, tz), n = [-tx / l, 1 / l, -tz / l], w = Math.sqrt((1 + n[1]) / 2), a = [n[2] / (2 * w), 0, -n[0] / (2 * w), w], c = Math.cos(yaw / 2), s = Math.sin(yaw / 2)
  return [a[0] * c - a[2] * s, a[3] * s, a[2] * c + a[0] * s, a[3] * c]
}

/** Everything an engine's importer wants, in one ZIP: height.png, height.raw, splat.png, extra.png, placements.json and world.glb round the arrival (without the herbs, which would be most of its weight: glb: { layers: [0, 1, 2, 3] } puts them in). */
export async function exportWorldKit(plan, { size = 513, glb = {} } = {}) {
  const h = heightsOf(plan, { size }), s = splatOf(plan, { size: size - 1 }), name = `world-${plan.seed}`
  const facts = { seed: plan.seed, metres: h.metres, size: h.size, lowest: h.min, highest: h.max, height: 'height = lowest + value / 65535 * (highest - lowest), row 0 at z = -metres / 2', splat: ['rock', 'green', 'sand', 'snow'], extra: ['wet', 'trail', 'cracks', 'light'], colours: plan.climate.colours }
  return buildZip([{ name: `${name}/height.png`, data: await heightPNG(h) }, { name: `${name}/height.raw`, data: heightRAW(h) }, { name: `${name}/splat.png`, data: await encodePNG(s.splat, s.size, s.size) }, { name: `${name}/extra.png`, data: await encodePNG(s.extra, s.size, s.size) }, { name: `${name}/world.json`, data: text(facts) }, { name: `${name}/placements.json`, data: text(placements(plan)) }, ...(glb ? [{ name: `${name}/world.glb`, data: exportWorldGLB(plan, { layers: [0, 1, 3], ...glb }) }] : [])])
}
