// A hologram for files. A file holds triangles, colours, light and one alpha, not a shader: so the look is worked out once per vertex
// and written into ordinary mesh data, which every exporter of src/three/export.js takes. What is real in a look stays real: blocks,
// struts, sheets and panes go out as geometry. What only a shader can do is lost, and lostIn() says what, in words.
import { cageOf, voxelsOf } from './geometry.js'
import { coloursOf, LOOK, LOOKS } from './looks.js'

const sat = x => Math.max(0, Math.min(1, x)), mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t)), rainbow = t => [0, 0.33, 0.67].map(k => 0.5 + 0.5 * Math.cos((t + k) * Math.PI * 2))
const lookOf = look => { const l = typeof look === 'string' ? LOOK[look] : look; if (!l) throw new Error(`No hologram look called ${look}. There are: ${LOOKS.map(k => k.id).join(', ')}`); return l }

/** Mesh data made anew from lists of old vertices with a place of their own: [{ v, p, n }]. */
function rebuild(d, verts, index, holo) {
  const n = verts.length, o = { ...d, count: n, position: new Float32Array(n * 3), normal: new Float32Array(n * 3), index: Uint32Array.from(index), triangles: index.length / 3, solidCount: 0, thinCount: index.length, glassCount: 0, holo }
  for (const k of ['ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper']) if (d[k]) { const a = o[k] = new d[k].constructor(n * 4); verts.forEach((q, i) => { for (let c = 0; c < 4; c++) a[i * 4 + c] = d[k][q.v * 4 + c] }) }
  verts.forEach((q, i) => { o.position.set(q.p, i * 3); o.normal.set(q.n, i * 3) }); for (const k of ['uv', 'tangent', 'atlas', 'lenses', 'cards']) delete o[k]; return o
}
const at = (A, v) => [A[v * 3], A[v * 3 + 1], A[v * 3 + 2]]
/** The plant cut into `count` sheets with air between them. thick: the share of each step that is left standing. */
export function sheetsOf(d, { count = 34, thick = 0.42 } = {}) {
  const lo = d.min[1], step = (d.max[1] - lo) / count || 1, verts = [], index = [], keep = (poly, y, side) => { const out = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], p = (a.p[1] - y) * side, q = (b.p[1] - y) * side; if (p >= 0) out.push(a); if (p >= 0 !== q >= 0) { const t = p / (p - q); out.push({ v: t < 0.5 ? a.v : b.v, p: mix3(a.p, b.p, t), n: mix3(a.n, b.n, t) }) } } return out }
  for (let t = 0; t < d.index.length; t += 3) {
    const tri = [0, 1, 2].map(k => { const v = d.index[t + k]; return { v, p: at(d.position, v), n: at(d.normal, v) } }), ys = tri.map(q => (q.p[1] - lo) / step), a = Math.max(0, Math.floor(Math.min(...ys))), b = Math.min(count - 1, Math.floor(Math.max(...ys)))
    for (let k = a; k <= b; k++) { let poly = keep(tri, lo + k * step, 1); if (poly.length > 2) poly = keep(poly, lo + (k + thick) * step, -1); if (poly.length < 3) continue; const n = verts.length; verts.push(...poly); for (let i = 2; i < poly.length; i++) index.push(n, n + i - 1, n + i) }
  }
  return rebuild(d, verts, index)
}
/** The cage as real struts: each edge a thin three-sided rod, so it stands in any file. width: metres, or a share of the size. */
export function strutsOf(d, { triangles = 1600, width = null } = {}) {
  const c = cageOf(d, { triangles }), size = Math.max(...[0, 1, 2].map(a => d.max[a] - d.min[a])), r = width ?? size * 0.0016, seen = new Set(), verts = [], index = [], key = p => p.map(x => Math.round(x / size * 4096)).join()
  for (let t = 0; t < c.count; t += 3) for (let j = 0; j < 3; j++) {
    if (c.holo[t * 4 + j] > 1.5) continue // the diagonal of a flat face
    const a = t + (j + 1) % 3, b = t + (j + 2) % 3, A = at(c.position, a), B = at(c.position, b), k = [key(A), key(B)].sort().join('|'); if (seen.has(k) || key(A) === key(B)) continue; seen.add(k)
    const l = Math.hypot(...A.map((x, i) => B[i] - x)), D = A.map((x, i) => (B[i] - x) / l), N = at(c.normal, a), h = Math.hypot(...N) || 1, dn = N.reduce((s, x, i) => s + x * D[i], 0), u = N.map((x, i) => x / h - D[i] * dn / h), ul = Math.hypot(...u) || 1, U = u.map(x => x / ul), W = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], n = verts.length
    for (const [v, P] of [[a, A], [b, B]]) for (let q = 0; q < 3; q++) { const s = Math.sin(q * 2.0944), e = Math.cos(q * 2.0944), nn = U.map((x, i) => x * e + W[i] * s); verts.push({ v, p: P.map((x, i) => x + nn[i] * r), n: nn }) }
    for (let q = 0; q < 3; q++) { const w = (q + 1) % 3; index.push(n + q, n + w, n + 3 + q, n + 3 + q, n + w, n + 3 + w) }
  }
  return rebuild(c, verts, index)
}

/**
 * bakeHologram(meshData, look, { color, strength }) -> mesh data that looks as much like that hologram as plain triangles can, for
 * exportGLB and every other exporter. It keeps the plant's sway and growth, so clips and skeletons go on working. The result carries
 * hologram: { look, colours, lost }.
 */
export function bakeHologram(d, look, { color = null, strength = 1 } = {}) {
  const L = lookOf(look), c = coloursOf(L, color), f = L.flat
  let e = L.shape === 'voxels' ? voxelsOf(d, { blocks: L.blocks }) : L.id === 'lattice' ? strutsOf(d) : L.shape === 'cage' ? cageOf(d, { triangles: L.panes }) : L.id === 'slices' ? sheetsOf(d, L.paint[0][1]) : { ...d }
  const n = e.count, ink = new Uint8Array(n * 4), glow = new Uint8Array(n * 4), skin = new Uint8Array(n * 4), tall = d.max[1] - d.min[1] || 1, alpha = sat(f.alpha), clear = alpha < 0.75 && L.shape === 'skin' && L.id !== 'slices', own = v => [0, 1, 2].map(k => e.ink[v * 4 + k] ** 2 / 65025)
  for (let i = 0; i < n; i++) {
    const y = sat((e.position[i * 3 + 1] - d.min[1]) / tall), N = at(e.normal, i), lit = sat(N[1] * 0.4 + N[2] * 0.2 - N[0] * 0.15 + 0.55), ao = e.ink[i * 4 + 3] / 255, b = own(i), top = Math.max(...b, 0.03), hue = b.map(x => x / top)
    let C = mix3(c.deep, c.color, sat(lit * 0.75 + f.fill * 0.4)), g = sat(f.fill * 0.6 + f.rim * 0.35 * (1 - ao * 0.6)), G = c.color
    if (f.bands) { const k = Math.floor(y * f.bands) / f.bands; C = L.id === 'map' ? mix3(mix3([0.3, 0.47, 0.33], [0.72, 0.68, 0.36], sat(k * 2.4)), [0.93, 0.92, 0.88], sat(k * 2 - 0.9)) : mix3(mix3(c.deep, c.color, sat(k * 1.8 + 0.2)), c.accent, sat(k * 2 - 1.2)); G = C; if (L.id === 'map') g = 0 }
    if (f.rainbow) { C = mix3(rainbow(y * 1.6 + N[0] * 0.35 + N[1] * 0.3), hue.map((x, k) => x * (0.3 + 0.7 * b[k] ** 0.5)), 0.4); G = C; g = 0.15 }
    if (L.shape === 'voxels') { C = mix3(hue, mix3(c.color, c.accent, y), 0.55).map(x => x * (0.55 + 0.45 * e.holo[i * 4 + 3])); G = C; g = 0.3 }
    if (L.id === 'stained') { const k = e.holo[i * 4 + 3]; C = (k > 0.87 ? c.accent : hue.map(x => x ** 1.4)).map(x => x * (0.4 + 0.6 * k)); G = C; g = 0.35 }
    if (L.id === 'lattice') { C = mix3(c.color, c.accent, sat(e.bind[i * 4] / (e.bind.BYTES_PER_ELEMENT > 1 ? 65535 : 255))); G = C; g = 0.9 }
    if (L.id === 'gold') { C = mix3(c.deep, c.color, sat(lit * 1.5 - 0.35)); g = 0.08 } if (L.id === 'dark') { C = c.deep; g = 0.05 + 0.5 * (1 - ao) } if (L.id === 'blueprint') { C = c.deep; G = c.color; g = 0.1 + 0.4 * (1 - ao) }
    if (L.id === 'solid') { C = mix3(c.color, c.accent, lit * lit); G = C; g = 0.85 } if (L.id === 'ember') { const k = sat(1 - y * 1.2 + (1 - ao) * 0.7); C = c.deep; G = mix3(c.color, c.accent, k * 0.4); g = k * 0.8 }
    const w = i * 4; for (let k = 0; k < 3; k++) { ink[w + k] = Math.round(Math.sqrt(sat(C[k])) * 255); glow[w + k] = Math.round(Math.sqrt(sat(G[k])) * 255) } ink[w + 3] = e.ink[w + 3]; glow[w + 3] = Math.round(sat(g * strength) * 255)
    skin[w] = Math.round(sat(clear ? (0.75 - alpha) / 0.65 : 0.4) * 255); skin[w + 1] = L.id === 'gold' || f.rainbow ? 210 : 120; skin[w + 2] = L.id === 'gold' ? 200 : f.rainbow ? 150 : 0; skin[w + 3] = e.skin[w + 3]
  }
  e = { ...e, ink, glow, skin, ...(clear ? { solidCount: 0, thinCount: 0, glassCount: e.index.length } : { solidCount: 0, thinCount: e.index.length, glassCount: 0 }), lenses: [] }
  delete e.voxel; delete e.cubes; const { holo, ...out } = e; void holo; out.hologram = { look: L.id, name: L.name, colours: Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.map(x => +x.toFixed(4))])), alpha: clear ? alpha : 1, lost: lostIn(L.id) }; return out
}

const ALWAYS = ['light at the edges that follows the eye', 'movement of the light (the plant itself still sways)']
const LOST = {
  projection: 'scan lines, the climbing bar and the light cone', genome: 'the falling letters', lattice: 'signals running along the edges', slices: 'the climbing light', points: 'the points: it goes out as a clear skin (exportPLY of the plain plant gives real points)', xray: 'seeing sap and heart through the skin', blueprint: 'hatching, the drawn outline and the callouts',
  ghost: 'bending of what is behind it', sticker: 'the white border, and rainbow that turns with the eye', security: 'the two pictures and the grating', broken: 'tears and parted colours', ember: 'the holes, the moving fire and the sparks', frost: 'needles and glints', map: 'height lines', sonar: 'the pulses', voxel: 'edges of light on the blocks', ink: 'the drifting clouds round it', stained: 'the lead lines',
  echo: 'the past poses', scan: 'the travelling plane and the real plant below it', solid: 'the halo', dark: 'the drawn outline', gold: 'the engraved lines', quantum: 'the second seed',
}
/** What a file of this look cannot hold, in plain words. */
export const lostIn = look => [LOST[lookOf(look).id], ...ALWAYS]

/** A note and a small shader to put a hologram's rim, scan lines and cover back in an engine: [{ name, data }] for a zip. */
export function holoKit(look, { color = null, height = 1 } = {}) {
  const L = lookOf(look), c = coloursOf(L, color), hex = v => v.map(x => x.toFixed(4)).join(', ')
  const json = { hologram: 1, look: L.id, name: L.name, about: L.about, height, colours: c, cover: L.cover, shape: L.shape, layers: L.layers, paint: L.paint, lost: lostIn(L.id) }
  const glsl = `// ${L.name}, from AstrobotanyJS. The part of the look that any engine can run: rim, scan lines, body.
// Draw it twice: first depth only (no colour), then this with blend One / OneMinusSrcAlpha and depth test LessEqual.
// n, v: normal and direction to the eye, unit, same space. y: metres above the foot. t: seconds.
const vec3 COLOR = vec3(${hex(c.color)}), ACCENT = vec3(${hex(c.accent)}), DEEP = vec3(${hex(c.deep)}); // linear
float lines(float g, float wide) { float w = max(fwidth(g), 1e-7), d = abs(fract(g - .5) - .5); return mix(clamp(wide * .5 + .5 - d / w, 0., 1.), clamp(wide * w, 0., 1.), smoothstep(.3, .62, w)); } // melts to its average far away
vec4 hologram(vec3 n, vec3 v, float y, float t) {
  float f = abs(dot(n, v)), rim = 1. - f, lit = pow(clamp(dot(n, normalize(vec3(-.45, .72, .53))) * .5 + .5, 0., 1.), 2.2);
  vec3 c = mix(DEEP * .7, COLOR, lit) * mix(.05, .42, lit); c *= mix(.6, 1.1, lines(y / ${(height / 220).toFixed(5)} - t * .5, 2.)); c += mix(COLOR, ACCENT, rim * .35) * pow(rim, 2.4);
  return vec4(c, max(${L.cover.toFixed(2)} * mix(.75, 1.15, lit), pow(rim, 2.4) * .6));
}
`
  const text = `${L.name}: ${L.about}.\n\nIn this file: colours, light and see-through as plain material values${L.shape !== 'skin' || L.id === 'slices' ? ', and the shape of the look as real geometry' : ''}.\nLost, because a file holds no shader:\n${lostIn(L.id).map(s => `- ${s}`).join('\n')}\n\nhologram.glsl puts rim light and scan lines back; hologram.json holds every number of the look.\nThe full look runs in three.js: setHologram(plant, '${L.id}').\n`
  return [{ name: 'hologram.json', data: JSON.stringify(json, null, 1) }, { name: 'hologram.glsl', data: glsl }, { name: 'HOLOGRAM.txt', data: text }]
}
