import test from 'node:test'
import assert from 'node:assert/strict'
import { grow, lighten, pose } from '../src/index.js'
import { rideOf } from '../src/motion.js'

const FAMS = ['oak', 'monkeypuzzle', 'silktree', 'wallvine', 'cordwood'], full = new Map(FAMS.map(f => [f, grow({ family: f, seed: 7 })]))
/** Edges of the solid surfaces that only one triangle uses, by place: holes, or rims that were there before. */
function rims(d) {
  const at = new Map(), e = new Map(), id = i => { const k = [0, 1, 2].map(a => Math.round(d.position[i * 3 + a] / d.box * 4e6)).join(); if (!at.has(k)) at.set(k, at.size); return at.get(k) }
  for (let t = 0; t < d.solidCount; t += 3) { const p = [0, 1, 2].map(k => id(d.index[t + k])); if (p[0] === p[1] || p[1] === p[2] || p[0] === p[2]) continue; for (let k = 0; k < 3; k++) { const a = p[k], b = p[(k + 1) % 3], key = Math.min(a, b) * 1e7 + Math.max(a, b); e.set(key, (e.get(key) ?? 0) + (a < b ? 1 : -1)) } }
  let n = 0; for (const v of e.values()) n += Math.abs(v); return n
}
/** The plant as a black shape from one side, `px` points tall. */
function shape(d, f, yaw, px = 200) {
  const o = new Uint8Array(px * px), e = [0, 1, 2].map(a => f.max[a] - f.min[a]), k = px / Math.max(e[1], Math.hypot(e[0], e[2])), X = new Float32Array(d.count), Y = new Float32Array(d.count)
  for (let i = 0; i < d.count; i++) { X[i] = ((d.position[i * 3] - (f.min[0] + f.max[0]) / 2) * Math.cos(yaw) - (d.position[i * 3 + 2] - (f.min[2] + f.max[2]) / 2) * Math.sin(yaw)) * k + px / 2; Y[i] = (d.position[i * 3 + 1] - f.min[1]) * k }
  for (let t = 0; t < d.index.length; t += 3) {
    const [a, b, c] = [d.index[t], d.index[t + 1], d.index[t + 2]], A = (X[b] - X[a]) * (Y[c] - Y[a]) - (Y[b] - Y[a]) * (X[c] - X[a]); if (Math.abs(A) < 1e-9) continue
    for (let y = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[c]))); y <= Math.min(px - 1, Math.max(Y[a], Y[b], Y[c])); y++) for (let x = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[c]))); x <= Math.min(px - 1, Math.max(X[a], X[b], X[c])); x++) { const u = ((X[b] - x) * (Y[c] - y) - (Y[b] - y) * (X[c] - x)) / A, v = ((X[c] - x) * (Y[a] - y) - (Y[c] - y) * (X[a] - x)) / A; if (u >= 0 && v >= 0 && u + v <= 1) o[y * px + x] = 1 }
  }
  return o
}
const overlap = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { i += a[k] & b[k]; u += a[k] | b[k] } return i / u }

test('a limit nobody reaches changes nothing', () => {
  const g = { family: 'skybell', seed: 3 }, a = grow(g, { detail: 0.4 }), b = grow(g, { detail: 0.4, triangles: a.triangles })
  assert.deepEqual(b.position, a.position); assert.deepEqual(b.index, a.index); assert.deepEqual(b.rise, a.rise); assert.equal(lighten(a, 1e9), a); assert.equal(lighten(a, 0), a)
})

test('heavy plants come in under the limit, the same way twice, as sound mesh data', () => {
  for (const [f, d] of full) for (const most of [40000, 20000, 8000]) {
    const keep = d.position.slice(), l = lighten(d, most), again = most === 20000 ? lighten(d, most) : l
    assert.ok(d.triangles > 150000 && l.triangles <= most * (most < 10000 ? 1.25 : 1.03) && l.triangles > most * 0.6, `${f}: ${d.triangles} -> ${l.triangles} for ${most}`)
    assert.deepEqual(again.position, l.position); assert.deepEqual(again.index, l.index); assert.deepEqual(d.position, keep, 'the full plant is not touched')
    assert.equal(l.index.length, l.triangles * 3); assert.equal(l.solidCount + l.thinCount + l.glassCount, l.index.length)
    for (const [k, s] of [['position', 3], ['normal', 3], ['ink', 4], ['glow', 4], ['skin', 4], ['bind', 4], ['root', 4], ['ride', 4], ['rise', 4]]) assert.equal(l[k].length, l.count * s, k)
    assert.ok(l.index.every(i => i < l.count)); assert.ok(l.position.every(Number.isFinite))
    for (let i = 0; i < l.count; i++) assert.ok(Math.abs(Math.hypot(l.normal[i * 3], l.normal[i * 3 + 1], l.normal[i * 3 + 2]) - 1) < 0.05, `${f}: normal ${i}`)
    assert.equal(l.genome, d.genome); assert.equal(l.lamp, d.lamp); assert.equal(l.skeleton, d.skeleton); assert.equal(l.height, d.height)
  }
})

test('it reads the same at game size, and surfaces open no new holes', () => {
  for (const [f, d] of full) {
    const l = lighten(d, 20000), o = [0.4, 1.9].map(y => overlap(shape(d, d, y), shape(l, d, y))), want = f === 'silktree' ? 0.6 : 0.8
    assert.ok(Math.min(...o) > want, `${f}: outlines overlap ${o.map(x => x.toFixed(2))}`)
    assert.ok(rims(l) <= rims(d), `${f}: ${rims(d)} open edges, now ${rims(l)}`)
    let a = 0, b = 0; for (let i = 0; i < d.count; i++) a += d.glow[i * 4 + 3] > 40; for (let i = 0; i < l.count; i++) b += l.glow[i * 4 + 3] > 40; if (a > d.count * 0.02) assert.ok(b > 0, `${f} lost its light`)
  }
})

test('it moves like the full plant', () => {
  const d = full.get('oak'), l = lighten(d, 20000), top = m => { const P = pose(m, { time: 1.3, follow: false, env: { water: 0, strength: 1, dir: 0.4, speed: 1 } }); let s = 0, n = 0; for (let i = 0; i < m.count; i++) if (m.position[i * 3 + 1] > d.height * 0.7) { s += Math.hypot(P[i * 3] - m.position[i * 3], P[i * 3 + 1] - m.position[i * 3 + 1], P[i * 3 + 2] - m.position[i * 3 + 2]); n++ } return s / n }
  const a = top(d), b = top(l); assert.ok(a > 0 && Math.abs(b / a - 1) < 0.3, `the crown moves ${a} m, light ${b} m`)
  let rides = 0; for (let i = 0; i < l.count; i++) if (rideOf(l, i)) rides++; assert.ok(rides > l.count * 0.3)
})
