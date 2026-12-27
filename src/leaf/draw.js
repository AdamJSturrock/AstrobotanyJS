// A small straight-down painter for leaf prints: no browser, no GPU. It fills layers of numbers (height, colour, facing, light) that
// the litter textures, the two-triangle leaves and the contact sheets are made from.
const { floor, ceil, min, max, hypot } = Math

/** Layers of size w x h. wrap: what leaves one side comes in on the other, so the picture tiles. */
export function canvas(w, h, wrap = false) { const n = w * h; return { w, h, wrap, z: new Float32Array(n).fill(-1e9), ink: new Float32Array(n * 3), ao: new Float32Array(n), nor: new Float32Array(n * 3), glow: new Float32Array(n * 3), skin: new Float32Array(n * 3), id: new Int32Array(n) } }

/**
 * Draw a print seen along -z. M: twelve numbers, print space to picture: x, y in pixels, z in any unit where more is nearer.
 * put(k, z) may refuse a pixel or lift it. glass is drawn like the rest, mixed over what lies below by how clear it is.
 */
export function drawPrint(C, q, M, { id = 1, tint = null, put = null, both = true } = {}) {
  const { w, h, wrap } = C, n = q.n, P = new Float32Array(n * 3), N = new Float32Array(n * 3), px = hypot(M[0], M[4], M[8]) || 1
  for (let i = 0; i < n; i++) { const x = q.pos[i * 3], y = q.pos[i * 3 + 1], z = q.pos[i * 3 + 2], a = q.nor[i * 3], b = q.nor[i * 3 + 1], c = q.nor[i * 3 + 2]; for (let r = 0; r < 3; r++) { P[i * 3 + r] = M[r * 4] * x + M[r * 4 + 1] * y + M[r * 4 + 2] * z + M[r * 4 + 3]; N[i * 3 + r] = (M[r * 4] * a + M[r * 4 + 1] * b + M[r * 4 + 2] * c) } }
  const tri = (I, glass) => {
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t], b = I[t + 1], c = I[t + 2], ax = P[a * 3], ay = P[a * 3 + 1], bx = P[b * 3], by = P[b * 3 + 1], cx = P[c * 3], cy = P[c * 3 + 1], A = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (A < 1e-9 && A > -1e-9) continue
      const x0 = ceil(min(ax, bx, cx) - 0.5), x1 = floor(max(ax, bx, cx) + 0.5), y0 = ceil(min(ay, by, cy) - 0.5), y1 = floor(max(ay, by, cy) + 0.5), k = 1 / A
      for (let y = wrap ? y0 : max(0, y0), ye = wrap ? y1 : min(h - 1, y1); y <= ye; y++) for (let x = wrap ? x0 : max(0, x0), xe = wrap ? x1 : min(w - 1, x1); x <= xe; x++) {
        const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) * k, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) * k, s = 1 - u - v; if (u < -1e-4 || v < -1e-4 || s < -1e-4) continue
        const X = wrap ? ((x % w) + w) % w : x, Y = wrap ? ((y % h) + h) % h : y, j = Y * w + X; let z = P[a * 3 + 2] * u + P[b * 3 + 2] * v + P[c * 3 + 2] * s; if (z <= C.z[j]) continue
        if (put) { const e = put(j, z); if (e === false) continue }
        let nx = N[a * 3] * u + N[b * 3] * v + N[c * 3] * s, ny = N[a * 3 + 1] * u + N[b * 3 + 1] * v + N[c * 3 + 1] * s, nz = N[a * 3 + 2] * u + N[b * 3 + 2] * v + N[c * 3 + 2] * s; const l = hypot(nx, ny, nz) || 1, f = (nz < 0 && both ? -1 : 1) / l; nx *= f; ny *= f; nz *= f
        const at = (A4, st, r) => A4[a * st + r] * u + A4[b * st + r] * v + A4[c * st + r] * s, o = glass ? min(1, 0.85 - 0.55 * at(q.skin, 3, 0) + (1 - nz) ** 2 * 0.6 + at(q.glow, 4, 3) * 0.5) : 1
        if (glass && C.id[j] === 0) { C.nor[j * 3] = nx; C.nor[j * 3 + 1] = ny; C.nor[j * 3 + 2] = nz }
        if (!glass) C.z[j] = z; else if (o > 0.35) C.z[j] = z
        C.id[j] = id; const g = at(q.glow, 4, 3)
        for (let r = 0; r < 3; r++) { const I3 = at(q.ink, 4, r) * (tint ? tint[r] : 1); C.ink[j * 3 + r] = C.ink[j * 3 + r] * (1 - o) + I3 * o; C.nor[j * 3 + r] = C.nor[j * 3 + r] * (1 - o) + (r === 0 ? nx : r === 1 ? ny : nz) * o; C.glow[j * 3 + r] = C.glow[j * 3 + r] * (1 - o) + at(q.glow, 4, r) * g; C.skin[j * 3 + r] = at(q.skin, 3, r) }
        C.ao[j] = at(q.ink, 4, 3)
      }
    }
  }
  tri(q.solid, false); tri(q.thin, false); if (q.glass.length) { const t = []; for (let i = 0; i < q.glass.length; i += 3) t.push([P[q.glass[i] * 3 + 2] + P[q.glass[i + 1] * 3 + 2] + P[q.glass[i + 2] * 3 + 2], i]); t.sort((a, b) => a[0] - b[0]); const I = []; for (const [, i] of t) I.push(q.glass[i], q.glass[i + 1], q.glass[i + 2]); tri(I, true) } return px
}

/** Light a canvas: sun, sky, light through thin tissue, shine, glow, and dents darkened by their depth. -> RGB bytes, half the size (2 x 2 smoothing). */
export function lightUp(C, { sun = [-0.5, 0.6, 0.65], power = [3, 2.85, 2.6], sky = [0.55, 0.57, 0.6], back = [0.62, 0.6, 0.55], glow = 0.8, through = 0, shade = 0.5 } = {}) {
  const { w, h } = C, L = hypot(...sun), S = sun.map(x => x / L), W = w >> 1, H = h >> 1, out = new Uint8Array(W * H * 3), H2 = [S[0], S[1], S[2] + 1], hl = hypot(...H2), acc = new Float32Array(W * H * 3), aces = x => min(1, max(0, x * (2.51 * x + 0.03) / (x * (2.43 * x + 0.59) + 0.14))), enc = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  // A few steps towards the sun over the height layer: leaves shade what lies beneath them.
  const step = [S[0], S[1]], sl = hypot(...step) || 1, dz = S[2] / sl
  for (let y = 0; y < H * 2; y++) for (let x = 0; x < W * 2; x++) {
    const j = y * w + x, o = (y >> 1) * W + (x >> 1); if (!C.id[j]) { for (let r = 0; r < 3; r++) acc[o * 3 + r] += back[r] / 4; continue }
    const nx = C.nor[j * 3], ny = C.nor[j * 3 + 1], nz = C.nor[j * 3 + 2], nl = nx * S[0] + ny * S[1] + nz * S[2], soft = C.skin[j * 3], gloss = C.skin[j * 3 + 1], pearl = C.skin[j * 3 + 2]; let sh = 1
    for (let k = 2; k < 26; k += k < 8 ? 1.5 : 3) { const X = Math.round(x + step[0] / sl * k), Y = Math.round(y + step[1] / sl * k); if (X < 0 || Y < 0 || X >= w || Y >= h) break; if (C.id[Y * w + X] && C.z[Y * w + X] > C.z[j] + dz * k + 1.2) { sh = 1 - shade * (1 - k / 40); break } }
    const dif = max(0, nl * (1 - soft * 0.3) + soft * 0.3) * sh, tr = max(0, -nl) * 0.6 * soft + through * soft * 0.9, sp = max(0, (nx * H2[0] + ny * H2[1] + nz * H2[2]) / hl) ** (8 + gloss * 110) * gloss * (0.6 + gloss * 2) * sh, fr = (1 - max(0, nz)) ** 4
    for (let r = 0; r < 3; r++) { const c = C.ink[j * 3 + r], ir = pearl ? 0.6 + 0.4 * Math.sin(nz * 9 + r * 2.1) : 1; acc[o * 3 + r] += aces((c * (1 - pearl * 0.5) * (power[r] * (dif + tr) / 3.14 * 1.25 + sky[r] * (0.6 - 0.4 * ny) * C.ao[j]) + power[r] * sp * 0.2 * ir + sky[r] * fr * (0.3 + soft * 0.4 + pearl) * ir + C.glow[j * 3 + r] * glow) * 0.9) / 4 }
  }
  for (let i = 0; i < acc.length; i++) out[i] = enc(acc[i]) * 255
  return { width: W, height: H, rgb: out }
}

const VIEWS = { front: [0.3, -0.2, 'day'], back: [Math.PI + 0.35, 0.15, 'day'], edge: [Math.PI / 2 - 0.2, 0.12, 'day'], lit: [0.25, -0.12, 'lit'], night: [0.3, -0.2, 'night'] }
const LIGHT = { day: {}, lit: { sun: [0.3, 0.75, 0.35], power: [0.7, 0.68, 0.66], sky: [0.2, 0.22, 0.26], back: [0.5, 0.52, 0.55], through: 1.7, glow: 1 }, night: { sun: [0.5, 0.6, 0.6], power: [0.2, 0.25, 0.42], sky: [0.05, 0.065, 0.13], back: [0.008, 0.01, 0.02], glow: 1.5 } }
/** A picture of one print: { width, height, rgb }. view: front, back, edge, lit (the sun behind it), night, or [yaw, pitch, light]. back: linear colour of the paper. */
export function leafPicture(q, { view = 'front', size = [150, 190], back } = {}) {
  const [yaw, pitch, L] = Array.isArray(view) ? view : VIEWS[view], c = Math.cos(yaw), s = Math.sin(yaw), C = Math.cos(pitch), S = Math.sin(pitch), R = [[c, 0, s], [s * S, C, -c * S], [-s * C, S, c * C]], lo = [1e9, 1e9], hi = [-1e9, -1e9]
  for (let i = 0; i < q.n; i++) for (let r = 0; r < 2; r++) { const v = R[r][0] * q.pos[i * 3] + R[r][1] * q.pos[i * 3 + 1] + R[r][2] * q.pos[i * 3 + 2]; if (v < lo[r]) lo[r] = v; if (v > hi[r]) hi[r] = v }
  const W = size[0] * 2, H = size[1] * 2, k = min(W * 0.9 / max(hi[0] - lo[0], 0.05), H * 0.92 / max(hi[1] - lo[1], 0.05)), K = canvas(W, H)
  drawPrint(K, q, [R[0][0] * k, R[0][1] * k, R[0][2] * k, W / 2 - (lo[0] + hi[0]) / 2 * k, -R[1][0] * k, -R[1][1] * k, -R[1][2] * k, H / 2 + (lo[1] + hi[1]) / 2 * k, R[2][0] * k, R[2][1] * k, R[2][2] * k, 0])
  const light = LIGHT[L], sun = light.sun ?? [-0.5, 0.6, 0.65]; return lightUp(K, { ...light, ...(back ? { back } : {}), sun: [sun[0], -sun[1], sun[2]] })
}

/**
 * Baked leaves for two triangles each: bakeLeaves([{ print, id }], { size: 1024 }) -> { size, columns, rows, colour (RGBA, sRGB, alpha cut out), normal, glow (sRGB),
 * roughness, cells: [{ id, uv: [u0, v0, u1, v1], box: [x0, y0, x1, y1] (leaf space) }] }. Colours run past the edge of each leaf, so smaller mip levels stay clean.
 */
export function bakeLeaves(list, { size = 1024 } = {}) {
  const n = list.length, columns = ceil(Math.sqrt(n)), rows = ceil(n / columns), w = floor(size / columns), h = floor(size / rows), N = size * size, out = { size, columns, rows, colour: new Uint8Array(N * 4), normal: new Uint8Array(N * 4), glow: new Uint8Array(N * 4), roughness: new Uint8Array(N).fill(200), cells: [] }, byte = x => max(0, min(255, Math.round(x * 255))), srgb = x => x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055
  list.forEach(({ print: q, id }, m) => {
    const lo = [1e9, 1e9], hi = [-1e9, -1e9]; for (let i = 0; i < q.n; i++) for (let r = 0; r < 2; r++) { const v = q.pos[i * 3 + r]; if (v < lo[r]) lo[r] = v; if (v > hi[r]) hi[r] = v }
    const C = canvas(w, h), pad = 3, kx = (w - pad * 2) / (hi[0] - lo[0] || 1), ky = (h - pad * 2) / (hi[1] - lo[1] || 1); drawPrint(C, q, [kx, 0, 0, pad - lo[0] * kx, 0, -ky, 0, h - pad + lo[1] * ky, 0, 0, w, 0])
    const X = (m % columns) * w, Y = floor(m / columns) * h; let todo = []; const seen = new Int32Array(w * h).fill(-1); for (let i = 0; i < w * h; i++) if (C.id[i]) { seen[i] = i; todo.push(i) }
    while (todo.length) { const next = []; for (const i of todo) { const x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && seen[j] < 0) { seen[j] = seen[i]; next.push(j) } } todo = next }
    for (let i = 0; i < w * h; i++) { const s = max(0, seen[i]), o = (Y + floor(i / w)) * size + X + i % w, nx = C.nor[s * 3], ny = -C.nor[s * 3 + 1], nz = max(0.15, C.nor[s * 3 + 2]), l = hypot(nx, ny, nz); for (let k = 0; k < 3; k++) { out.colour[o * 4 + k] = byte(srgb(min(1, C.ink[s * 3 + k] * (0.7 + 0.3 * C.ao[s])))); out.glow[o * 4 + k] = byte(srgb(min(1, C.glow[s * 3 + k]))) } out.colour[o * 4 + 3] = C.id[i] ? 255 : 0; out.normal[o * 4] = byte(nx / l * 0.5 + 0.5); out.normal[o * 4 + 1] = byte(ny / l * 0.5 + 0.5); out.normal[o * 4 + 2] = byte(nz / l * 0.5 + 0.5); out.normal[o * 4 + 3] = out.glow[o * 4 + 3] = 255; out.roughness[o] = byte(max(0.1, 0.95 - C.skin[s * 3 + 1] * 0.75)) }
    out.cells.push({ id, uv: [(X + pad) / size, 1 - (Y + h - pad) / size, (X + w - pad) / size, 1 - (Y + pad) / size], box: [lo[0], lo[1], hi[0], hi[1]] })
  })
  return out
}
