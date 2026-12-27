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
