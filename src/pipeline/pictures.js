// Pictures of a plant from all round, for drawing it far away as two triangles. Drawn here on the processor, so it needs no graphics
// card and gives the same file everywhere. Eight views, a turn of 45 degrees apart and a little from above, in one picture:
//
//   colour.png  what it is made of, see-through where there is no plant     normal.png  which way each spot faces, in the plant's space
//   glow.png    its own light
//
// In three.js use createImpostor() instead: it keeps depth and blends 64 views.
import { encodePNG } from './png.js'

const toSRGB = x => x <= 0.0031308 ? Math.max(0, x) * 12.92 : 1.055 * Math.min(1, x) ** (1 / 2.4) - 0.055

/**
 * bakePictures(meshData, { tile = 256, columns = 4, rows = 2, tilt = 10, supersample = 2 }) ->
 *   { size: [w, h], colour, normal, glow (RGBA bytes), info }.
 * info: { columns, rows, tile, width, height (metres one view spans), centre, views: [{ column, row, yaw (degrees), toEye }] }.
 * A card of width x height metres at `centre`, turned to the eye, showing the view whose yaw is nearest the eye's, is the plant.
 */
export function bakePictures(d, { tile = 256, columns = 4, rows = 2, tilt = 10, supersample = 2 } = {}) {
  const s = Math.max(1, Math.round(supersample)), N = tile * s, W = tile * columns, H = tile * rows, P = d.position, I = d.index, mid = [0, 1, 2].map(k => (d.min[k] + d.max[k]) / 2), e = tilt * Math.PI / 180
  let R = 0; for (let i = 0; i < P.length; i += 3) R = Math.max(R, Math.hypot(P[i] - mid[0], P[i + 2] - mid[2])); const h = d.max[1] - d.min[1], span = Math.max(2 * R, h * Math.cos(e) + 2 * R * Math.sin(e)) * 1.04 || 1
  const colour = new Uint8Array(W * H * 4), normal = new Uint8Array(W * H * 4), glow = new Uint8Array(W * H * 4), views = [], deep = new Float32Array(N * N), face = new Int32Array(N * N), wa = new Float32Array(N * N), wb = new Float32Array(N * N), X = new Float32Array(d.count), Y = new Float32Array(d.count), Z = new Float32Array(d.count)
  for (let v = 0; v < columns * rows; v++) {
    const yaw = v * 360 / (columns * rows), a = yaw * Math.PI / 180, eye = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], right = [Math.cos(a), 0, -Math.sin(a)], up = [-Math.sin(a) * Math.sin(e), Math.cos(e), -Math.cos(a) * Math.sin(e)], col = v % columns, row = Math.floor(v / columns)
    views.push({ column: col, row, yaw, toEye: eye.map(x => +x.toFixed(5)) }); deep.fill(-Infinity); face.fill(-1)
    for (let i = 0; i < d.count; i++) { const x = P[i * 3] - mid[0], y = P[i * 3 + 1] - mid[1], z = P[i * 3 + 2] - mid[2]; X[i] = ((x * right[0] + z * right[2]) / span + 0.5) * N; Y[i] = (0.5 - (x * up[0] + y * up[1] + z * up[2]) / span) * N; Z[i] = x * eye[0] + y * eye[1] + z * eye[2] }
    for (let t = 0; t < I.length; t += 3) {
      const A = I[t], B = I[t + 1], C = I[t + 2], x0 = Math.max(0, Math.floor(Math.min(X[A], X[B], X[C]))), x1 = Math.min(N - 1, Math.ceil(Math.max(X[A], X[B], X[C]))), y0 = Math.max(0, Math.floor(Math.min(Y[A], Y[B], Y[C]))), y1 = Math.min(N - 1, Math.ceil(Math.max(Y[A], Y[B], Y[C]))), D = (Y[B] - Y[C]) * (X[A] - X[C]) + (X[C] - X[B]) * (Y[A] - Y[C]); if (Math.abs(D) < 1e-9) continue
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const p = x + 0.5 - X[C], q = y + 0.5 - Y[C], u = ((Y[B] - Y[C]) * p + (X[C] - X[B]) * q) / D, w = ((Y[C] - Y[A]) * p + (X[A] - X[C]) * q) / D, r = 1 - u - w; if (u < 0 || w < 0 || r < 0) continue
        const z = Z[A] * u + Z[B] * w + Z[C] * r, k = y * N + x; if (z > deep[k]) { deep[k] = z; face[k] = t; wa[k] = u; wb[k] = w }
      }
    }
    for (let y = 0; y < tile; y++) for (let x = 0; x < tile; x++) {
      let n = 0; const c = [0, 0, 0], g = [0, 0, 0], m = [0, 0, 0]
      for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) {
        const k = (y * s + j) * N + x * s + i, t = face[k]; if (t < 0) continue; n++; const V = [I[t], I[t + 1], I[t + 2]], w = [wa[k], wb[k], 1 - wa[k] - wb[k]]; let f = 0
        for (let q = 0; q < 3; q++) f += w[q] * (d.normal[V[q] * 3] * eye[0] + d.normal[V[q] * 3 + 1] * eye[1] + d.normal[V[q] * 3 + 2] * eye[2])
        for (let q = 0; q < 3; q++) { const o = V[q] * 4, ao = 0.45 + 0.55 * d.ink[o + 3] / 255, l = d.glow[o + 3] / 255; for (let b = 0; b < 3; b++) { c[b] += w[q] * (d.ink[o + b] / 255) ** 2 * ao; g[b] += w[q] * (d.glow[o + b] / 255) ** 2 * l; m[b] += w[q] * d.normal[V[q] * 3 + b] * (f < 0 ? -1 : 1) } }
      }
      const o = ((row * tile + y) * W + col * tile + x) * 4; if (!n) continue; const l = Math.hypot(...m) || 1
      for (let b = 0; b < 3; b++) { colour[o + b] = Math.round(toSRGB(c[b] / n) * 255); glow[o + b] = Math.round(toSRGB(g[b] / n) * 255); normal[o + b] = Math.round((m[b] / l * 0.5 + 0.5) * 255) }
      colour[o + 3] = normal[o + 3] = Math.round(n / (s * s) * 255); glow[o + 3] = 255
    }
  }
  // Colour runs on past the outline, so smaller copies of the picture do not turn dark at the edge.
  for (const M of [colour, normal]) bleed(M, colour, W, H, tile)
  for (let i = 3; i < glow.length; i += 4) { glow[i] = 255; if (!normal[i] && !normal[i - 1] && !normal[i - 2] && !normal[i - 3]) normal.fill(128, i - 3, i); normal[i] = 255 }
  return { size: [W, H], colour, normal, glow, info: { columns, rows, tile, width: +span.toFixed(4), height: +span.toFixed(4), centre: mid.map(x => +x.toFixed(4)), tilt, alphaCutoff: 0.5, views } }
}
function bleed(M, A, W, H, tile, passes = 8) {
  let mask = Uint8Array.from({ length: W * H }, (_, i) => A[i * 4 + 3] > 0 ? 1 : 0)
  for (let p = 0; p < passes; p++) {
    const next = mask.slice()
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (mask[i]) continue; const j = x % tile > 0 && mask[i - 1] ? i - 1 : x % tile < tile - 1 && mask[i + 1] ? i + 1 : y % tile > 0 && mask[i - W] ? i - W : y % tile < tile - 1 && mask[i + W] ? i + W : -1; if (j < 0) continue; next[i] = 1; for (let k = 0; k < 3; k++) M[i * 4 + k] = M[j * 4 + k] }
    mask = next
  }
}
/** The same as files for a zip: [{ name, data }], three PNGs and a JSON that says what is where. */
export async function pictureFiles(d, { stem = 'plant', ...options } = {}) {
  const { size: [w, h], colour, normal, glow, info } = bakePictures(d, options), lit = glow.some((x, i) => i % 4 < 3 && x > 8), files = { colour: `${stem}_far_colour.png`, normal: `${stem}_far_normal.png`, ...(lit ? { glow: `${stem}_far_glow.png` } : {}) }
  return [{ name: files.colour, data: await encodePNG(colour, w, h) }, { name: files.normal, data: await encodePNG(normal, w, h) }, ...(lit ? [{ name: files.glow, data: await encodePNG(glow, w, h) }] : []), { name: `${stem}_far.json`, data: JSON.stringify({ files, ...info }, null, 2) }]
}
