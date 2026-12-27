#!/usr/bin/env node
// Score every family: several seeds, a few moments of its motion, numbers, contact sheets, and a list of the weakest.
//   node tools/review.mjs                          sweep all families (resumes where it stopped), then the slower checks
//   node tools/review.mjs --families a,b,c         only these: new families are scored the same way
//   node tools/review.mjs --new 1                  only those docs/REVIEW.json does not hold yet     --every 10   a sample
//   node tools/review.mjs --report 1               put numbers and scores by eye together: docs/REVIEW.json, the worst list and pictures
//     --notes file    scores by eye, one family a line:  id silhouette colour alien detail motion seeds fix  what is wrong | what to do
//                     fix: ok repaint reshape motion seeds replace. They are kept in docs/REVIEW.json, so give only new ones.
//                     The part after | may be left out, or come in a line of its own: "+ id what to do". "= a b why" says two families look alike.
//   --work /tmp/team/review-work    --sheets /tmp/team/review-sheets    --out /tmp/team/review (…-worst.md, …-worst-1.png, …-best.png)
//   --seeds 1,2,3   the seeds shown beside the poster seed    --tile 200x240   --detail 0.4,0.3 (poster seed, other seeds; 1,1 when you name families: low detail thins leaves)   --deep 0  skip the slower checks, only  nothing but them
// A picture and its numbers cost about 1.5 s of one core a family, the slower checks (loose pieces, joints, crossings) about 1 s more.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { deflateSync, inflateSync } from 'node:zlib'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FAMILIES, grow, HABITATS, pose } from '../src/index.js'
import { AIR, CALM, riseFlags, ROLE, WATER } from '../src/motion.js'
import { joins } from './joins.mjs'
import { quick } from './quick.mjs'
import { png } from './raster.mjs'
import { STATES, tears } from './tears.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..'), { min, max, round, floor, abs, sqrt, hypot } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), r3 = x => Number.isFinite(x) ? round(x * 1000) / 1000 : null
export const ASPECTS = ['silhouette', 'colour', 'alien', 'detail', 'motion', 'seeds'], WEIGHT = [0.21, 0.2, 0.2, 0.21, 0.09, 0.09], FIXES = ['ok', 'repaint', 'reshape', 'motion', 'seeds', 'replace']
/** One mark out of ten. The weakest of the four looks pulls it down: a plant with one bad side is a bad plant. */
export const overall = s => { const mean = ASPECTS.reduce((t, k, i) => t + s[k] * WEIGHT[i], 0), low = min(s.silhouette, s.colour, s.alien, s.detail); return round((mean * 0.8 + low * 0.2) * 10) / 10 }

// ---- Numbers from one picture.
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }), cube = x => x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116
const lab = (R, G, B) => { const r = LIN[R], g = LIN[G], b = LIN[B], x = cube((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.9505), y = cube(r * 0.2126 + g * 0.7152 + b * 0.0722), z = cube((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)] }
/** Silhouette, colour and light of a picture, and a small print of it (print) to compare plants by. */
export function look({ width: w, height: h, rgb, cover }) {
  const L = [], grid = new Float32Array(120), hist = new Float32Array(72), rows = new Map(); let area = 0, rim = 0, sa = 0, sb = 0, sc = 0, hx = 0, hy = 0, edge = 0, edges = 0, x0 = w, x1 = 0, y0 = h, y1 = 0
  const lum = new Float32Array(w * h).fill(-1)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = y * w + x, c = cover[o]; if (c < 0.5) continue
    const [l, a, b] = lab(rgb[o * 3], rgb[o * 3 + 1], rgb[o * 3 + 2]), C = hypot(a, b); lum[o] = l; L.push(l); area++; sa += a; sb += b; sc += C; if (C > 1) { hx += a; hy += b }
    grid[floor(y / h * 12) * 10 + floor(x / w * 10)]++; hist[(l < 30 ? 0 : l < 62 ? 1 : 2) * 24 + (C < 9 ? 0 : 1 + floor(((Math.atan2(b, a) / 6.2832 + 1) % 1) * 11.999) + (C > 38 ? 11 : 0))]++
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h || cover[Y * w + X] < 0.5) rim++ }
    if (x && lum[o - 1] >= 0) { edge += abs(l - lum[o - 1]); edges++ } if (y && lum[o - w] >= 0) { edge += abs(l - lum[o - w]); edges++ }
    x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); const q = rows.get(y); if (!q) rows.set(y, [x, x]); else q[1] = x
  }
  if (!area) return { fill: 0, empty: true, print: [] }
  // Area of the convex hull: how much of its own outline the plant fills. Low is spidery or branched, high is a lump.
  const pts = [...rows].flatMap(([y, [a, b]]) => [[a, y], [b + 1, y], [a, y + 1], [b + 1, y + 1]]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), half = list => { const s = []; for (const p of list) { while (s.length > 1 && turn(s[s.length - 2], s[s.length - 1], p) <= 0) s.pop(); s.push(p) } return s.slice(0, -1) }, hull = [...half(pts), ...half([...pts].reverse())]
  const H = abs(hull.reduce((s, p, i) => { const q = hull[(i + 1) % hull.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0)) / 2
  L.sort((a, b) => a - b); const at = f => L[floor(f * (L.length - 1))], cell = w * h / 120, colours = [...hist].map(v => v / area)
  return {
    fill: r3(area / w / h), solid: r3(area / H), edge: r3(rim / sqrt(area) / 3.545 / 1.27), box: r3((x1 - x0 + 1) / (y1 - y0 + 1)),
    light: r3(at(0.5)), dark: r3(at(0.05)), bright: r3(at(0.95)), contrast: r3(at(0.95) - at(0.05)), black: r3(L.filter(v => v < 14).length / area), blown: r3(L.filter(v => v > 95).length / area),
    chroma: r3(sc / area), hues: r3(1 - hypot(hx, hy) / max(1e-6, sc)), kinds: colours.filter(v => v > 0.04).length, texture: r3(edge / max(1, edges)),
    print: [...[...grid].map(v => round(min(1, v / cell) * 99)), ...colours.map(v => round(v * 99))],
  }
}
/** How different two pictures are, 0 the same .. about 1 nothing in common: outline and colours, half each. */
export function apart(a, b) { if (!a?.length || !b?.length) return 1; let s = 0, n = 0, c = 0; for (let i = 0; i < 120; i++) { s += abs(a[i] - b[i]); n += max(a[i], b[i]) } for (let i = 120; i < 192; i++) c += abs(a[i] - b[i]); return r3(s / max(1, n) * 0.5 + c / 198 * 0.5) }

// ---- Numbers from the mesh and its motion.
const finite = A => { for (let i = 0; i < A.length; i++) if (!Number.isFinite(A[i])) return false; return true }
const rank = (list, f) => list.length ? list.sort((a, b) => a - b)[floor(f * (list.length - 1))] : 0
/** How far the plant goes between two poses, as a share of its height: the middle, the liveliest twentieth, and the furthest point. */
function moved(m, P, Q) { const d = [], n = m.count, step = max(1, floor(n / 9000)); for (let i = 0; i < n; i += step) if (riseFlags(m.rise?.[i * 4 + 3] ?? 0).role !== ROLE.FALL) d.push(hypot(P[i * 3] - Q[i * 3], P[i * 3 + 1] - Q[i * 3 + 1], P[i * 3 + 2] - Q[i * 3 + 2]) / m.height); return { mid: r3(rank(d, 0.5)), most: r3(rank(d, 0.95)), far: r3(rank(d, 1)) } }
/** Share of triangles pulled out to more than two and a half times their rest length, where that is long enough to see. */
function stretched(m, P) {
  const I = m.index, R = m.position, len = (A, a, b) => hypot(A[a * 3] - A[b * 3], A[a * 3 + 1] - A[b * 3 + 1], A[a * 3 + 2] - A[b * 3 + 2]), step = max(1, floor(I.length / 3 / 12000)) * 3; let bad = 0, n = 0
  for (let t = 0; t < I.length; t += step) { if (riseFlags(m.rise?.[I[t] * 4 + 3] ?? 0).role === ROLE.FALL) continue; n++; for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3], l = len(P, a, b); if (l > m.height * 0.012 && l > len(R, a, b) * 2.5) { bad++; break } } }
  return r3(bad / max(1, n))
}
/** Edges that run through a triangle of another piece, out of about 900 looked at: a set of their numbers, to compare two poses. */
export function crossings(m, P, looked = 900) {
  const I = m.index, H = m.height, up = Int32Array.from({ length: m.count }, (_, i) => i), find = i => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i] } return i }
  for (let t = 0; t < I.length; t += 3) for (const j of [I[t + 1], I[t + 2]]) { const p = find(I[t]), q = find(j); if (p !== q) up[p] = q }
  const c = H * 0.03, grid = new Map(), cell = (x, y, z) => (floor(x / c) + 512) * 1048576 + (floor(y / c) + 512) * 1024 + floor(z / c) + 512, hit = new Set(), step = max(1, floor(I.length / looked)), v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], wanted = new Set(), list = []
  for (let k = 0; k < I.length; k += step) { const a = I[k], b = I[k - k % 3 + (k + 1) % 3], p = v(a), q = v(b), l = hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l > c * 6 || l < H * 1e-4) continue; const n = max(1, Math.ceil(l / c * 1.5)), cells = new Set(); for (let i = 0; i <= n; i++) cells.add(cell(...p.map((x, d) => x + (q[d] - x) * i / n))); cells.forEach(x => wanted.add(x)); list.push([k, p, q, cells, find(a)]) }
  for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3, lo = [0, 1, 2].map(k => floor(min(P[a + k], P[b + k], P[e + k]) / c)), hi = [0, 1, 2].map(k => floor(max(P[a + k], P[b + k], P[e + k]) / c)); if (!(hi[0] - lo[0] < 12 && hi[1] - lo[1] < 12 && hi[2] - lo[2] < 12)) continue; for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) { const k = (x + 512) * 1048576 + (y + 512) * 1024 + z + 512; if (wanted.has(k)) (grid.get(k) ?? grid.set(k, []).get(k)).push(t) } }
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
  for (const [k, p, q, cells, piece] of list) { look: for (const x of cells) for (const t of grid.get(x) ?? []) { if (find(I[t]) === piece) continue; const A = v(I[t]), e1 = sub(v(I[t + 1]), A), e2 = sub(v(I[t + 2]), A), d = sub(q, p), h = cr(d, e2), det = dot(e1, h); if (abs(det) < 1e-14) continue; const s = sub(p, A), u = dot(s, h) / det; if (u < 0 || u > 1) continue; const o = cr(s, e1), w = dot(d, o) / det; if (w < 0 || u + w > 1) continue; const f = dot(e2, o) / det; if (f > 0.02 && f < 0.98) { hit.add(k); break look } } }
  return { hit, looked: list.length }
}
const IDLE = [0.9, 2.3, 4.1], posters = JSON.parse(readFileSync(join(root, 'studio/posters.json'), 'utf8'))
export const posterOf = id => FAMILIES.get(id)?.poster ?? posters[id] ?? 1
/** The poster seed and the others; one that is the poster seed itself makes way for the next number. */
const seedsOf = (id, others) => { const out = [posterOf(id)]; for (let s of others) { while (out.includes(s) || (s > max(...others) && others.includes(s))) s = s > max(...others) ? s + 1 : max(...others) + 1; out.push(s) } return out }
const handOn = m => ({ at: [(m.min[0] + m.max[0]) / 2, m.min[1] + (m.max[1] - m.min[1]) * 0.65, (m.min[2] + m.max[2]) / 2], began: 1.1 })
const cpu = f => { const c = process.cpuUsage(), out = f(), d = process.cpuUsage(c); return [out, round((d.user + d.system) / 1000)] }

/** Grow, draw and measure one family: { numbers, pics }: four seeds at rest, three idle moments, one touch. */
export function measure(id, { seeds = [1, 2, 3], size = [200, 240], detail = [0.4, 0.3] } = {}) {
  const f = FAMILIES.get(id), all = seedsOf(id, seeds), out = { id, name: f.name, habitat: f.habitat, late: !!f.late, seeds: all, looks: [], errors: [] }, pics = [], blank = () => ({ width: size[0], height: size[1], rgb: new Uint8Array(size[0] * size[1] * 3).fill(40), cover: new Float32Array(size[0] * size[1]) }); let m = null
  for (const [k, seed] of all.entries()) try {
    const [d, ms] = cpu(() => grow({ family: id, seed }, { detail: detail[k ? 1 : 0] })); if (!k) { m = d; Object.assign(out, { triangles: d.triangles, ms, metres: r3(d.height), common: d.genome.name.common, glass: r3(1 - (d.solidCount + (d.thinCount ?? d.index.length - d.solidCount)) / d.index.length) }) }
    if (!finite(d.position) || !finite(d.normal)) out.errors.push(`seed ${seed}: broken points (NaN)`)
    const p = quick(d, { size }); pics.push(p); out.looks.push(look(p))
  } catch (e) { out.errors.push(`seed ${seed}: ${e.message}`); pics.push(blank()); out.looks.push(look(blank())) }
  // How unlike each other its seeds are, and a seed far off from the rest.
  const P = out.looks.map(l => l.print), d = P.map((a, i) => P.map((b, j) => i === j ? 0 : apart(a, b))), pairs = d.flatMap((row, i) => row.slice(i + 1)); out.vary = r3(pairs.reduce((a, b) => a + b, 0) / pairs.length); out.odd = all[d.map((row, i) => [row.reduce((a, b) => a + b, 0), i]).sort((a, b) => b[0] - a[0])[0][1]]
  out.duds = all.filter((_, i) => { const l = out.looks[i], fills = out.looks.map(x => x.fill).sort((a, b) => b - a), mid = (fills[1] + fills[2]) / 2; return l.empty || l.fill < mid * 0.4 || l.black > 0.6 || l.blown > 0.4 })
  try {
    const who = { ...CALM, ...m.genome.genes }, poses = IDLE.map(time => pose(m, { time })), hand = handOn(m), felt = pose(m, { time: IDLE[2], touch: hand }), idle = [moved(m, poses[0], poses[1]), moved(m, poses[1], poses[2])].sort((a, b) => b.most - a.most)[0], touch = moved(m, felt, poses[2])
    poses.forEach((Q, i) => pics.push(quick(m, { size, placed: Q, time: IDLE[i] }))); pics.push(quick(m, { size, placed: felt, time: IDLE[2] }))
    const flicker = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.cover.length; i++) if (a.cover[i] > 0.5 || b.cover[i] > 0.5) { n++; s += abs(a.rgb[i * 3] - b.rgb[i * 3]) + abs(a.rgb[i * 3 + 1] - b.rgb[i * 3 + 1]) + abs(a.rgb[i * 3 + 2] - b.rgb[i * 3 + 2]) } return r3(s / 7.65 / max(1, n)) }
    let low = 0; for (const Q of [...poses, felt]) for (let i = 1; i < Q.length; i += 3) low = min(low, Q[i] - m.min[1]); const nan = ![...poses, felt].every(finite); if (nan) out.errors.push('broken points (NaN) in motion')
    const stretch = max(...[...poses, felt].map(Q => stretched(m, Q)))
    out.motion = { idle, touch, seen: flicker(pics[4], pics[5]), touched: flicker(pics[6], pics[7]), stretch, sinks: r3(-low / m.height), shy: r3(who.shy), kind: nan || stretch > 0.03 ? 'broken' : idle.most < 0.004 ? 'still' : idle.most < 0.025 ? 'subtle' : 'lively', reacts: touch.most > 0.012 }
  } catch (e) { out.errors.push(`motion: ${e.message}`); while (pics.length < 8) pics.push(blank()) }
  return { numbers: out, pics }
}
/** The slower checks: loose pieces, joints that slide apart with every movement at full strength, and pieces that newly run through each other in a gust or under a hand. */
export function deeper(id, detail = 0.4) {
  const m = grow({ family: id, seed: posterOf(id) }, { detail }), j = joins(m), t = tears(m, STATES), env = m.water ? WATER : AIR, rest = crossings(m, m.position), fresh = P => { const now = crossings(m, P); let n = 0; for (const k of now.hit) if (!rest.hit.has(k)) n++; return r3(n / max(1, now.looked)) }
  return { loose: j.floating, looseShare: r3(j.floatShare), slip: r3(max(t.worst, t.roots.worst)), slipIn: Object.entries(t.by).sort((a, b) => b[1] - a[1])[0]?.[0], through: r3(rest.hit.size / max(1, rest.looked)), gust: fresh(pose(m, { time: 2.3, env: { ...env, strength: 2.5 } })), hand: fresh(pose(m, { time: IDLE[2], touch: handOn(m) })) }
}

// ---- Drawing words: a 5x7 font, five bytes a letter, one per column.
const FONT = Buffer.from('000000000000005f00000007000700147f147f14242a7f2a12231308646236495522500005030000001c2241000041221c0014083e081408083e080800503000000808080808006060000020100804023e5149453e00427f400042615149462141454b311814127f1027454545393c4a49493001710905033649494936064949291e003636000000563600000814224100141414141400412214080201510906324979413e7e1111117e7f494949363e414141227f4141221c7f494949417f090909013e4149497a7f0808087f00417f41002040413f017f081422417f404040407f020c027f7f0408107f3e4141413e7f090909063e4151215e7f09192946464949493101017f01013f4040403f1f2040201f3f4038403f631408146307087008076151494543007f41410002040810200041417f0004020102044040404040000102040020545454787f484444383844444420384444487f3854545418087e0901020c5252523e7f0804047800447d40002040443d007f1028440000417f40007c041804787c0804047838444444387c14141408081414187c7c080404084854545420043f4440203c4040207c1c2040201c3c4030403c44281028440c5050503c4464544c44000836410000007f000000413608000804080810', 'hex')
export function canvas(width, height, fill = [18, 18, 20]) { const rgb = new Uint8Array(width * height * 3); for (let i = 0; i < rgb.length; i++) rgb[i] = fill[i % 3]; return { width, height, rgb } }
export function write(c, x, y, text, k = 2, ink = [235, 235, 225]) { for (const ch of String(text)) { const o = max(0, min(94, ch.charCodeAt(0) - 32)) * 5; for (let i = 0; i < 5; i++) for (let j = 0; j < 7; j++) if (FONT[o + i] >> j & 1) for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const X = x + i * k + a, Y = y + j * k + b; if (X < c.width && Y < c.height && X >= 0) c.rgb.set(ink, (Y * c.width + X) * 3) } x += 6 * k } return x }
export function put(c, p, x, y) { for (let j = 0; j < p.height; j++) c.rgb.set(p.rgb.subarray(j * p.width * 3, (j + 1) * p.width * 3), ((y + j) * c.width + x) * 3) }

/** One row per family: name, four seeds, three idle moments, one touch. rows: [{ numbers, pics }]. */
export function contact(rows, size = [200, 240]) {
  const [w, h] = size, c = canvas(8 * (w + 2) + 6, rows.length * (h + 20))
  rows.forEach(({ numbers: n, pics }, i) => { const y = i * (h + 20), M = n.motion; let x = write(c, 4, y + 3, n.id, 2, [255, 214, 120]); write(c, x + 12, y + 3, `${n.name} (${n.habitat})  seeds ${n.seeds.join(' ')}`.slice(0, floor((4 * w - x) / 12)), 2); write(c, 4 * (w + 2) + 10, y + 3, M ? `${M.kind} ${(M.idle.most * 100).toFixed(1)}%  touch ${(M.touch.most * 100).toFixed(1)}%  ${(n.triangles / 1000).toFixed(0)}k tris${n.errors.length ? '  ERROR' : ''}${M.stretch > 0.005 ? '  stretched ' + (M.stretch * 100).toFixed(1) + '%' : ''}` : 'NO MOTION: ERROR', 2, n.errors.length || M?.kind === 'broken' ? [255, 110, 90] : [150, 200, 255]); pics.forEach((p, k) => put(c, p, k * (w + 2) + (k > 3 ? 6 : 0), y + 20)) })
  return c
}

// ---- Putting it together.
/** Scores guessed from the numbers alone, for families nobody has looked at. Coarse on purpose: they never reach the top or the bottom. */
export function guess(n) {
  const l = n.looks[0], all = f => n.looks.reduce((s, x) => s + (f(x) ?? 0), 0) / n.looks.length, s = (x, a, b) => clamp((x - a) / (b - a)), g = (v, lo = 3, hi = 7) => round(lo + clamp(v) * (hi - lo))
  if (l.empty) return Object.fromEntries(ASPECTS.map(k => [k, 1]))
  return { silhouette: g(0.35 * s(all(x => x.fill), 0.08, 0.3) + 0.65 * s(all(x => x.edge), 1.2, 3)), colour: g(0.35 * s(all(x => x.chroma), 6, 34) + 0.3 * s(all(x => x.hues), 0.03, 0.4) + 0.35 * s(all(x => x.contrast), 25, 65) - all(x => x.black) - all(x => x.blown)), alien: g(0.5 * s(all(x => x.hues), 0.03, 0.4) + 0.5 * s(n.twin?.far ?? 0.4, 0.2, 0.45)), detail: g(0.6 * s(all(x => x.texture), 1.5, 7) + 0.4 * s(all(x => x.kinds), 3, 9)), motion: n.motion ? n.motion.kind === 'broken' ? 2 : g(0.5 * s(n.motion.idle.most, 0, 0.04) + 0.5 * s(n.motion.touch.most, 0, 0.08)) : 1, seeds: max(1, g(1 - abs((n.vary ?? 0.3) - 0.35) * 2.5) - n.duds.length * 2) }
}
/** Lines of "= a b why": families that look alike to the eye. */
export const readPairs = text => text.split('\n').filter(l => l[0] === '=').map(l => { const [, a, b, ...w] = l.trim().split(/\s+/); return { pair: [a, b], why: w.join(' ') } })
/** Lines of "+ id what to do": a suggested fix. */
const readIdeas = text => new Map(text.split('\n').filter(l => l[0] === '+').map(l => { const [, id, ...w] = l.trim().split(/\s+/); return [id, w.join(' ')] }))
/** Lines of "id 5 4 6 5 5 6 repaint what is wrong" -> { id: { scores, fix, note } }. # starts a comment; a wrong line throws. */
export function readNotes(text) {
  const out = {}
  for (const line of text.split('\n')) { if (!line.trim() || '#=+'.includes(line[0])) continue; const [id, ...w] = line.trim().split(/\s+/), marks = w.slice(0, 6).map(Number), fix = w[6]; if (marks.length < 6 || marks.some(v => !(v >= 1 && v <= 10)) || !FIXES.includes(fix)) throw Error(`review notes, cannot read: ${line}`); const [note, idea] = w.slice(7).join(' ').split('|'); out[id] = { scores: Object.fromEntries(ASPECTS.map((k, i) => [k, marks[i]])), fix, note: note.trim(), ...(idea ? { idea: idea.trim() } : {}) } }
  return out
}
// What a picture's plant is like apart from its colours, which change with every seed: a soft outline, how branched, how tall, how fine.
const form = l => { const g = new Float32Array(120), p = l.print; for (let y = 0; y < 12; y++) for (let x = 0; x < 10; x++) { let s = 0, w = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X > 9 || Y > 11) continue; const k = (i ? 1 : 2) * (j ? 1 : 2); s += k * p[Y * 10 + X]; w += k } g[y * 10 + x] = s / w } return { g, d: [l.solid * 1.2, Math.log(l.edge) * 0.55, Math.log(l.box) * 0.35, Math.log(1 + l.texture) * 0.5, l.fill * 0.6], h: p.slice(120) } }
const unlike = (a, b) => { let s = 0, m = 0, e = 0, c = 0; for (let i = 0; i < 120; i++) { s += abs(a.g[i] - b.g[i]); m += max(a.g[i], b.g[i]) } for (let i = 0; i < a.d.length; i++) e += (a.d[i] - b.d[i]) ** 2; for (let i = 0; i < a.h.length; i++) c += abs(a.h[i] - b.h[i]); return s / max(1, m) * 0.5 + sqrt(e) + c / 198 * 0.05 }
/** Nearest other family of each, by form: every seed against the other's nearest seed, both ways, so one odd seed does not hide a twin. */
export function twins(list) {
  const F = list.map(n => ({ seeds: n.looks.filter(l => !l.empty).map(form), glass: (n.glass ?? 0) * 0.5, size: Math.log(n.triangles || 1) * 0.08, near: [] })), way = (A, B) => A.seeds.reduce((s, p) => s + min(...B.seeds.map(q => unlike(p, q))), 0) / max(1, A.seeds.length)
  for (let i = 0; i < F.length; i++) for (let j = i + 1; j < F.length; j++) { if (!F[i].seeds.length || !F[j].seeds.length) continue; const d = (way(F[i], F[j]) + way(F[j], F[i])) / 2 + abs(F[i].glass - F[j].glass) + abs(F[i].size - F[j].size); for (const [a, b] of [[i, j], [j, i]]) { const n = F[a].near; if (n.length < 3 || d < n[n.length - 1][0]) { n.push([d, list[b].id]); n.sort((x, y) => x[0] - y[0]); n.length = min(3, n.length) } } }
  list.forEach((n, i) => { const [first, ...more] = F[i].near; n.twin = first ? { id: first[1], far: r3(first[0]), next: more } : null }); return list
}
const wrap = (text, n) => { const out = ['']; for (const w of String(text).split(' ')) if ((out[out.length - 1] + ' ' + w).trim().length > n) out.push(w); else out[out.length - 1] = (out[out.length - 1] + ' ' + w).trim(); return out }
/** A poster of plants with their names, marks and a line of words. */
export function board(entries, { columns = 3, size = [300, 330], lines = 5 } = {}) {
  const [w, h] = size, foot = 26 + lines * 17, rows = Math.ceil(entries.length / columns), c = canvas(columns * (w + 6) - 6, rows * (h + foot))
  entries.forEach((e, i) => { const x = i % columns * (w + 6), y = floor(i / columns) * (h + foot); put(c, quick(grow({ family: e.id, seed: e.seed ?? posterOf(e.id) }, { detail: 1 }), { size }), x, y); write(c, x + 4, y + h + 5, `${e.rank ? e.rank + '. ' : ''}${e.name}`.slice(0, 20), 2, [255, 214, 120]); write(c, x + w - 40, y + h + 5, e.score.toFixed(1), 2, e.score < 5 ? [255, 120, 100] : [140, 230, 150]); wrap(e.note, floor((w - 6) / 12)).slice(0, lines).forEach((t, k) => write(c, x + 4, y + h + 24 + k * 17, t, 2, [215, 215, 208])) })
  return c
}

// ---- The command line.
async function main() {
  const a = {}; for (let i = 2; i < process.argv.length; i += 2) a[process.argv[i].slice(2)] = process.argv[i + 1]
  const work = a.work ?? '/tmp/team/review-work', sheets = a.sheets ?? '/tmp/team/review-sheets', out = a.out ?? '/tmp/team/review', json = a.json ?? join(root, 'docs/REVIEW.json'), size = (a.tile ?? '200x240').split('x').map(Number), detail = (a.detail ?? (a.families || a.new ? '1,1' : '0.4,0.3')).split(',').map(Number), seeds = (a.seeds ?? '1,2,3').split(',').map(Number)
  const old = existsSync(json) ? JSON.parse(readFileSync(json, 'utf8')) : { families: [] }, known = new Map(old.families.map(f => [f.id, f])); for (const d of [work, join(work, 'tiles'), sheets]) mkdirSync(d, { recursive: true })
  let ids = [...FAMILIES.keys()]; if (a.families) { ids = a.families.split(','); const no = ids.filter(id => !FAMILIES.has(id)); if (no.length) throw Error(`No such family: ${no.join(', ')}`) } else if (a.new) ids = ids.filter(id => !known.has(id)); else if (a.every) ids = ids.filter((_, i) => i % +a.every === 0)
  const file = id => join(work, id + '.json'), load = id => JSON.parse(readFileSync(file(id), 'utf8')), tiles = id => join(work, 'tiles', id + '.z')
  if (a.report) return report()
  const t0 = performance.now(); let did = 0
  if (a.deep !== 'only') for (let g = 0; g < ids.length; g += 6) {
    const group = ids.slice(g, g + 6), name = join(sheets, `${a.families || a.new ? 'new-' : ''}${String(g / 6 + 1).padStart(3, '0')}.png`)
    for (const id of group) { if (existsSync(file(id)) && existsSync(tiles(id))) continue; const { numbers, pics } = measure(id, { seeds, size, detail }); writeFileSync(tiles(id), deflateSync(Buffer.concat(pics.map(p => Buffer.from(p.rgb))), { level: 1 })); writeFileSync(file(id), JSON.stringify(numbers)); did++; if (numbers.errors.length) console.log(id, numbers.errors.join('; ')) }
    if (existsSync(name) && !(a.families || a.new)) continue
    png(name, contact(group.map(id => { const raw = inflateSync(readFileSync(tiles(id))), n = size[0] * size[1] * 3; return { numbers: load(id), pics: Array.from({ length: 8 }, (_, k) => ({ width: size[0], height: size[1], rgb: new Uint8Array(raw.buffer, raw.byteOffset + k * n, n) })) } }), size))
    console.log(`${name}  ${group.join(' ')}  ${min(ids.length, g + 6)}/${ids.length}, ${((performance.now() - t0) / 1000 / max(1, did)).toFixed(1)} s a family`)
  }
  if (a.deep !== '0') for (const [i, id] of ids.entries()) { const n = existsSync(file(id)) ? load(id) : null; if (!n || n.deep) continue; try { n.deep = deeper(id, detail[0]) } catch (e) { n.deep = { error: e.message }; console.log(id, 'checks:', e.message) } writeFileSync(file(id), JSON.stringify(n)); if (i % 20 === 0) console.log(`checks ${i + 1}/${ids.length}, ${((performance.now() - t0) / 60000).toFixed(0)} min`) }
  console.log('done')

  function report() {
    const have = [...FAMILIES.keys()].filter(id => existsSync(file(id))).map(load), notes = a.notes ? readNotes(readFileSync(a.notes, 'utf8')) : {}; const alike = [...new Map([...(old.alike ?? []), ...(a.notes ? readPairs(readFileSync(a.notes, 'utf8')) : [])].map(p => [p.pair.join(), p])).values()]; for (const p of alike) for (const id of p.pair) if (!FAMILIES.has(id)) throw Error(`review notes: no family ${id}`)
    for (const id in notes) if (!FAMILIES.has(id)) throw Error(`review notes: no family ${id}`); twins(have)
    const ideas = a.notes ? readIdeas(readFileSync(a.notes, 'utf8')) : new Map()
    for (const n of have) {
      const idea = ideas.get(n.id) ?? notes[n.id]?.idea ?? known.get(n.id)?.idea, seen = notes[n.id] ?? (known.get(n.id)?.by === 'eye' ? known.get(n.id) : null), scores = seen?.scores ?? guess(n), l = n.looks[0], mean = k => r3(n.looks.reduce((s, x) => s + (x[k] ?? 0), 0) / n.looks.length)
      known.set(n.id, { id: n.id, name: n.name, habitat: n.habitat, score: overall(scores), scores, fix: seen?.fix ?? 'ok', note: seen?.note ?? '', ...(idea ? { idea } : {}), by: seen ? 'eye' : 'numbers', numbers: { poster: n.seeds[0], triangles: n.triangles, ms: n.ms, fill: mean('fill'), solid: mean('solid'), edge: mean('edge'), light: mean('light'), contrast: mean('contrast'), black: mean('black'), blown: mean('blown'), chroma: mean('chroma'), hues: mean('hues'), texture: mean('texture'), vary: n.vary, duds: n.duds, motion: n.motion?.kind ?? 'broken', idle: n.motion?.idle.most, touch: n.motion?.touch.most, stretch: n.motion?.stretch, twin: n.twin?.id, far: n.twin?.far, ...n.deep, ...(n.errors.length ? { errors: n.errors } : {}) } })
    }
    const list = [...known.values()].filter(f => FAMILIES.has(f.id)), eye = list.filter(f => f.by === 'eye').length, order = [...list].sort((p, q) => p.score - q.score || p.scores.silhouette - q.scores.silhouette)
    writeFileSync(json, JSON.stringify({ about: 'Every family scored 1 to 10 by tools/review.mjs. by: eye (someone looked at four seeds, three idle moments and a touch) or numbers (guessed from measurements, coarse). Numbers are measured at low detail, times on a busy machine.', aspects: ASPECTS, weight: WEIGHT, alike, families: list }).replace(/\{"id"/g, '\n{"id"') + '\n')
    const worst = order.filter(f => f.by === 'eye').slice(0, +(a.worst ?? 60)), best = [...order].reverse().filter(f => f.by === 'eye').slice(0, 24), md = [], one = f => `- ${worst.indexOf(f) + 1}. **${f.name}** (\`${f.id}\`) ${f.score.toFixed(1)}: ${f.note}${f.idea ? ' *Fix: ' + f.idea + '*' : ''} [${ASPECTS.map(k => k.slice(0, 3) + ' ' + f.scores[k]).join(', ')}]`
    md.push(`# The ${worst.length} weakest plants`, '', `${list.length} families: ${eye} judged by eye, ${list.length - eye} by numbers only (not listed here). The number in front is the plant's place in the pictures ${out.split('/').pop()}-worst-1.png and on; 1 is the weakest.`, '')
    const HEAD = { repaint: 'Repaint: the shape works, the colour or surface does not', reshape: 'Reshape: the outline or structure is weak', motion: 'New motion', seeds: 'Better seed range: some seeds are duds', replace: 'Replace with a new species', ok: 'Weak all round, small repairs' }
    for (const k of ['replace', 'reshape', 'repaint', 'seeds', 'motion', 'ok']) { const w = worst.filter(f => f.fix === k); if (w.length) md.push(`## ${HEAD[k]} (${w.length})`, ...w.map(one), '') }
    const pairs = [], done = new Set(alike.map(p => [...p.pair].sort().join())), say = id => `${FAMILIES.get(id).name} (\`${id}\`)`; for (const n of have) for (const [d, id] of [[n.twin?.far, n.twin?.id], ...(n.twin?.next ?? [])]) { const k = [n.id, id].sort().join(); if (d < +(a.near ?? 0.28) && !done.has(k)) { done.add(k); pairs.push([d, n.id, id]) } }
    pairs.sort((p, q) => p[0] - q[0]); if (alike.length) md.push(`## Look-alikes, seen by eye (${alike.length} pairs)`, ...alike.map(p => `- ${say(p.pair[0])} and ${say(p.pair[1])}: ${p.why}`), ''); md.push('## More likely look-alikes, by outline and structure only (0 is the same shape; colours are left out, they change with every seed)', ...pairs.slice(0, 40).map(([d, p, q]) => `- ${say(p)} and ${say(q)}: ${d.toFixed(2)}`), '')
    writeFileSync(out + '-worst.md', md.join('\n')); if (a.pictures !== '0') { for (let i = 0; i < worst.length; i += 12) { png(`${out}-worst-${i / 12 + 1}.png`, board(worst.slice(i, i + 12).map((f, k) => ({ ...f, rank: i + k + 1 })))); console.log(`${out}-worst-${i / 12 + 1}.png`) } if (best.length) png(`${out}-best.png`, board(best.map((f, k) => ({ ...f, rank: k + 1 })), { columns: 4 })) }
    console.log(`${list.length} families, ${eye} by eye. ${json}, ${out}-worst.md`)
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main()
