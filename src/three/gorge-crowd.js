// Draws a gorge or reef for what it shows and no more. From the lists src/gorge/less.js made it picks, as you go: every plant as a whole mesh, a coarser one or a picture on a card, by how large it
// stands on screen; moss as tufts close by and handfuls on cards beyond; rock in blocks at three levels. What no eye on this stretch of the path can see is left out.
// All cards of a place are one draw, so is all the rock, and there is a budget: over it, everything steps down a little together, so no single thing falls apart.
import * as THREE from 'three/webgpu'
import { attribute, float, Fn, positionGeometry, texture, varying, varyingProperty, vec2 } from 'three/tsl'
import { STATIONS } from '../gorge/less.js'

/** How many pixels tall a plant stands when its mesh, and its coarser one, take over from the card; and a handful of moss. */
const WHOLE = 210, COARSE = 74, TUFT = 34, ALIVE = 105, FINEST = 0.42, FACES = [210, 62]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), rowsOf = (n, stride, use = THREE.DynamicDrawUsage) => new THREE.InstancedInterleavedBuffer(new Float32Array(Math.max(1, n) * stride), stride).setUsage(use), quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = 0; return g }

/**
 * createCrowd(grown, { group, geometryOf, leaves, glassy, tufts, shade, lightAt, gust, stone, small, mirror }) -> { update(camera, tall), budget, stats }.
 * living: heroes, whole plants of the library, by their set: shown close by, their meshes and cards further off. geometryOf(mesh): its attributes; leaves, glassy: materials of plants; tufts: [material] of each carpet; small: the layer of what the river does not mirror; mirror: the layer it does.
 */
export function createCrowd(g, { group, geometryOf, leaves, glassy, tufts, carpetInk, shade, lightAt, gust, stone, small, mirror = 0, unseen = new Set(), living = new Map(), tuftGeometry }) {
  const L = g.less, eyes = L.eyes, meshes = []
  // ---- pictures
  const picture = k => { const a = L.atlas.levels[0], t = new THREE.DataTexture(a[k], a.w, a.h); t.mipmaps = L.atlas.levels.slice(0, 4).map(l => ({ data: l[k], width: l.w, height: l.h })); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t }
  const inkMap = picture('ink'), faceMap = picture('face'), { cols, rows } = L.atlas, held = [inkMap, faceMap], STRIDE = 20
  /** One draw of many cards. moss: the two colours of a carpet, whose picture only says how far up a shoot a point is. */
  const cardsOf = (room, moss = null) => {
    const geo = quad(), buffer = rowsOf(room, STRIDE); for (const [i, name] of ['cardAt', 'cardAcross', 'cardUp', 'cardInk', 'cardLamp'].entries()) geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, 4, i * 4))
    const m = new THREE.MeshBasicNodeMaterial({ fog: false, side: THREE.DoubleSide }), at = attribute('cardAt', 'vec4'), A = attribute('cardAcross', 'vec4'), U = attribute('cardUp', 'vec4'), vLight = varyingProperty('vec4', 'vGorgeLight'), spot = varyingProperty('vec2', 'vCard'), right = varying(A.xyz.normalize()), up = varying(U.xyz.normalize()), tint = varying(attribute('cardInk', 'vec4')), lamp = varying(attribute('cardLamp', 'vec4'))
    m.positionNode = Fn(() => { const q = positionGeometry.xy, p = at.xyz.add(A.xyz.mul(q.x)).add(U.xyz.mul(q.y)).toVar(), high = q.y.mul(0.5).add(0.5), w = gust(p.mul(moss ? 1 : 0.7)); p.addAssign(w.xyz.mul(high.mul(high)).mul(U.w)); vLight.assign(lightAt(at.xyz.add(U.xyz.mul(q.y.mul(0.8))).add(A.xyz.mul(q.x.mul(0.5))))); const tile = at.w, c = tile.mod(cols), r = tile.div(cols).floor(); spot.assign(vec2(c.add(q.x.mul(0.5).add(0.5)).div(cols), r.add(q.y.mul(-0.5).add(0.5)).div(rows))); return p })()
    const T = texture(inkMap, spot), F = texture(faceMap, spot); m.maskNode = T.w.greaterThan(0.34)
    m.colorNode = Fn(() => {
      const e = F.xy.mul(2).sub(1).toVar(), n = right.normalize().mul(e.x).add(up.normalize().mul(e.y)).add(right.cross(up).normalize().mul(e.dot(e).oneMinus().max(0.02).sqrt())).normalize(), c = T.xyz.mul(T.xyz).toVar()
      if (moss) return moss(c.x, tint, lamp, F.z)
      return shade('leaf', c.mul(tint.xyz), n, float(0.25), lamp.xyz.mul(F.z).mul(1.6).mul(tint.w))
    })(); const mesh = new THREE.Mesh(geo, m); mesh.frustumCulled = false; group.add(mesh); meshes.push(mesh); return { mesh, buffer, geo, n: 0, room, put(a, b, c, d, e, f, g, h, i, j, k, l, m, n, o, p, q, r, s, t) { if (this.n >= this.room) return; const B = buffer.array, z = this.n++ * STRIDE; B[z] = a; B[z + 1] = b; B[z + 2] = c; B[z + 3] = d; B[z + 4] = e; B[z + 5] = f; B[z + 6] = g; B[z + 7] = h; B[z + 8] = i; B[z + 9] = j; B[z + 10] = k; B[z + 11] = l; B[z + 12] = m; B[z + 13] = n; B[z + 14] = o; B[z + 15] = p; B[z + 16] = q; B[z + 17] = r; B[z + 18] = s; B[z + 19] = t }, done() { geo.instanceCount = this.n; mesh.visible = this.n > 0; buffer.clearUpdateRanges(); buffer.addUpdateRange(0, this.n * STRIDE); buffer.needsUpdate = true } }
  }
  // ---- plants
  const sets = g.sets.map((s, i) => {
    const l = L.sets[i], G = geometryOf(s.mesh), levels = [s.mesh.index, ...l.levels].map((index, k) => {
      const geo = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'ink', 'lamp']) geo.setAttribute(n, G[n]); geo.setIndex(k ? new THREE.BufferAttribute(index, 1) : G.index)
      const rows = rowsOf(s.count, 16), mesh = new THREE.Mesh(geo, leaves); ['rowX', 'rowY', 'rowZ', 'rowInk'].forEach((n, e) => geo.setAttribute(n, new THREE.InterleavedBufferAttribute(rows, 4, e * 4))); geo.instanceCount = 0; mesh.frustumCulled = false; mesh.visible = false; mesh.layers.set(small); mesh.name = s.kind + (k ? ' coarser' : ''); group.add(mesh); meshes.push(mesh)
      let clear = null; if (s.mesh.clear?.length && k < 2) { const g2 = new THREE.InstancedBufferGeometry(); for (const n in geo.attributes) g2.setAttribute(n, geo.attributes[n]); g2.setIndex(new THREE.BufferAttribute(s.mesh.clear, 1)); g2.instanceCount = 0; clear = new THREE.Mesh(g2, glassy); clear.frustumCulled = false; clear.renderOrder = 2; clear.visible = false; clear.name = s.kind + ' glass'; clear.layers.set(small); group.add(clear); meshes.push(clear) }
      return { mesh, clear, rows, geo, triangles: index.length / 3 + (clear ? s.mesh.clear.length / 3 : 0), n: 0 }
    })
    return { s, l, levels, was: new Uint8Array(s.count).fill(3), living: living.get(s) ?? null, mirrored: !unseen.has(s.kind) }
  }), whole = sets.reduce((n, k) => n + k.s.count, 0), cards = cardsOf(whole); cards.mesh.name = 'plants on cards'; cards.mesh.layers.set(small)
  const back = g.river ? cardsOf(whole) : null; if (back) { back.mesh.name = 'plants in the river'; back.mesh.layers.set(mirror) }
  // ---- moss
  const carpets = L.carpets.map((K, i) => { const buffer = [K.at, K.way].map(a => new THREE.InstancedBufferAttribute(new Float32Array(a.length), 4).setUsage(THREE.DynamicDrawUsage)), geo = tuftGeometry(buffer, g.carpets[i].tuft), mesh = new THREE.Mesh(geo, tufts[i]), n = K.clumps.length / 10; mesh.frustumCulled = false; mesh.layers.set(small); mesh.name = g.carpets[i].kind; group.add(mesh); meshes.push(mesh); const far = cardsOf(n, carpetInk[i]); far.mesh.layers.set(small); far.mesh.name = `${g.carpets[i].kind} on cards`; return { K, geo, mesh, at: buffer[0], way: buffer[1], far, count: n, each: g.carpets[i].tuft.triangles, was: new Uint8Array(n), n: 0 } })
  // ---- rock: one list of triangles, written anew when a block changes its level
  const R = L.rock, make = (name, layer) => { const geo = new THREE.BufferGeometry(); for (const k in stone.geometry.attributes) geo.setAttribute(k, stone.geometry.attributes[k]); const index = new THREE.BufferAttribute(new Uint32Array(R.index.length), 1).setUsage(THREE.DynamicDrawUsage); geo.setIndex(index); const mesh = new THREE.Mesh(geo, stone.material); mesh.frustumCulled = false; mesh.layers.set(layer); mesh.name = name; group.add(mesh); meshes.push(mesh); return { geo, index, mesh, key: '', n: 0, put(ranges, key) { if (key === this.key) return; this.key = key; let o = 0; for (const [from, count] of ranges) { index.array.set(R.index.subarray(from, from + count), o); o += count } this.n = o / 3; geo.setDrawRange(0, o); index.clearUpdateRanges(); index.addUpdateRange(0, o); index.needsUpdate = true } } }
  const near = make('stone', small), far = back ? make('stone in the river', mirror) : null

  // ---- choosing
  const frustum = new THREE.Frustum(), proj = new THREE.Matrix4(), ball = new THREE.Sphere(), eye = new THREE.Vector3(), look = new THREE.Vector3(), last = { back: new THREE.Vector3(1e9, 0, 0), bits: -1, eye: new THREE.Vector3(1e9, 0, 0), look: new THREE.Vector3(), tall: 0, budget: 0 }, picked = [], BINS = 64, STEP = 0.07, bins = new Float64Array(BINS + 1); let total = 0, scale = 1, dirty = true
  /** The stretches of the path nearest the eye, as bits; all of them, with what is never seen from it, when the eye has left the path. */
  function stretch(p) { let best = 1e9, at = 0; for (let i = 0; i < STATIONS; i++) { const d = (eyes[i * 3] - p.x) ** 2 + (eyes[i * 3 + 1] - p.y) ** 2 + (eyes[i * 3 + 2] - p.z) ** 2; if (d < best) { best = d; at = i } } return best > 2.6 ? 0 : 1 << at | (at ? 1 << at - 1 : 0) | 1 << at + 1 }
  const way = [0, 0, 0]
  /** Which of a kind's pictures was taken from nearest to where the eye is, and the card it goes on, into the list `to`. */
  function card(to, k, i) {
    const { s, l } = k, A = s.matrices, o = i * 16, vx = eye.x - l.at[i * 4], vy = eye.y - l.at[i * 4 + 1], vz = eye.z - l.at[i * 4 + 2], a0 = A[o], a1 = A[o + 1], a2 = A[o + 2], b0 = A[o + 4], b1 = A[o + 5], b2 = A[o + 6], c0 = A[o + 8], c1 = A[o + 9], c2 = A[o + 10]
    // The way to the eye as the plant sees it: its three axes stand square to each other, so each one's own length undoes the turn and the stretch.
    way[0] = (vx * a0 + vy * a1 + vz * a2) / (a0 * a0 + a1 * a1 + a2 * a2); way[1] = (vx * b0 + vy * b1 + vz * b2) / (b0 * b0 + b1 * b1 + b2 * b2); way[2] = (vx * c0 + vy * c1 + vz * c2) / (c0 * c0 + c1 * c1 + c2 * c2)
    let best = -1e9, w = 0; for (let j = 0; j < l.cards.length; j++) { const q = l.cards[j].way, d = q[0] * way[0] + q[1] * way[1] + q[2] * way[2]; if (d > best) { best = d; w = j } } const { centre: c, right: r, up: u } = l.cards[w], T = s.tints
    to.put(A[o + 12] + a0 * c[0] + b0 * c[1] + c0 * c[2], A[o + 13] + a1 * c[0] + b1 * c[1] + c1 * c[2], A[o + 14] + a2 * c[0] + b2 * c[1] + c2 * c[2], l.first + w, a0 * r[0] + b0 * r[1] + c0 * r[2], a1 * r[0] + b1 * r[1] + c1 * r[2], a2 * r[0] + b2 * r[1] + c2 * r[2], 0, a0 * u[0] + b0 * u[1] + c0 * u[2], a1 * u[0] + b1 * u[1] + c1 * u[2], a2 * u[0] + b2 * u[1] + c2 * u[2], 0.12, T[i * 3], T[i * 3 + 1], T[i * 3 + 2], 1, l.lamp[0], l.lamp[1], l.lamp[2], 0)
  }
  function choose(camera, tall) {
    eye.setFromMatrixPosition(camera.matrixWorld); proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(proj); const bits = stretch(eye), lens = tall / Math.tan(camera.fov * Math.PI / 360) / 2, all = bits === 0; picked.length = 0
    const sees = (x, y, z, r, d) => { ball.center.set(x, y, z); ball.radius = r + 0.4 + d * 0.09; return frustum.intersectsSphere(ball) }
    // Rock first: it is what the rest stands on. Its levels go by distance.
    const list = [], low = []; let key = '', keyLow = '', rock = 0; R.blocks.forEach((b, i) => { if (!all && !(b.seen & bits)) return; const d = Math.max(0.5, Math.hypot(b.at[0] - eye.x, b.at[1] - eye.y, b.at[2] - eye.z) - b.r * 0.55), px = lens / d, level = px > FACES[0] * last.rock ? 0 : px > FACES[1] * last.rock ? 1 : 2; if (far) { low.push(b.ranges[2]); keyLow += i + ',' } if (!sees(...b.at, b.r, d)) return; list.push(b.ranges[level]); rock += b.ranges[level][1] / 3; key += i * 3 + level + ',' }); if (all) { list.push(R.never); key += 'all'; rock += R.never[1] / 3 } near.put(list, key); far?.put(low, keyLow)
    sets.forEach(k => { const at = k.l.at, n = k.s.count; for (let i = 0; i < n; i++) { if (!all && !(k.l.seen[i] & bits)) { k.was[i] = 3; continue } const o = i * 4, r = at[o + 3], d = Math.max(0.3, Math.hypot(at[o] - eye.x, at[o + 1] - eye.y, at[o + 2] - eye.z)); if (!sees(at[o], at[o + 1], at[o + 2], r, d)) { k.was[i] = 3; continue } picked.push(k, i, r * 1.7 * lens / Math.max(0.4, d - r * 0.4)) } })
    const plants = picked.length; carpets.forEach(c => { const C = c.K.clumps; for (let i = 0; i < c.count; i++) { const o = i * 10; if (!all && !(C[o + 9] & bits)) continue; const d = Math.max(0.3, Math.hypot(C[o] - eye.x, C[o + 1] - eye.y, C[o + 2] - eye.z)); if (!sees(C[o], C[o + 1], C[o + 2], C[o + 6], d)) continue; picked.push(c, i, 0.36 * lens / d) } })
    // Everything steps down together until it fits. A thing keeps the level it had a little longer, so nothing flickers on the line between two.
    const levelOf = (k, i, px, f) => { if (k.living) { if (px > ALIVE * clamp(f, 1, 1.25) * (k.was[i] === 0 ? 0.88 : 1)) return 0; f = Math.min(f, 2) } if (k.K) return px > TUFT * f * (k.was[i] ? 0.9 : 1) ? 0 : 1; const w = k.was[i], last = k.levels.length; if (!k.living && px > WHOLE * f * (w === 0 ? 0.88 : 1)) return 0; if (k.living && px > COARSE * f) return 1; if (last > 1 && px > COARSE * f * (w < 3 ? 0.88 : 1)) return last > 2 && px < COARSE * 1.7 * f ? 2 : 1; return 3 }
    // What each thing would cost at sixty-four strictnesses, summed in one pass: a thing adds the difference at each point where it steps down.
    const left = Math.max(2000, last.budget - rock - (far?.n ?? 0) - last.fixed), binOf = f => f <= FINEST ? 0 : Math.min(BINS, Math.ceil(Math.log(f / FINEST) / STEP)); bins.fill(0); let base = 0
    for (let p = 0; p < picked.length; p += 3) {
      const k = picked[p], i = picked[p + 1], px = picked[p + 2]; if (k.K) { const n = k.K.clumps[i * 10 + 8] * k.each; base += n; bins[binOf(px / TUFT)] += 2 - n; continue } if (k.living && px > ALIVE * 1.25) { base += k.levels[0].triangles; continue }
      const v = k.levels, m = v.length, top = k.living ? px > ALIVE ? 0 : 1 : 0, whole = v[Math.min(top, m - 1)].triangles; base += whole; let had = whole; if (m > 1) { if (!top && !k.living) { bins[binOf(px / WHOLE)] += v[1].triangles - had; had = v[1].triangles } if (m > 2) { bins[binOf(px / COARSE / 1.7)] += v[2].triangles - had; had = v[2].triangles } bins[binOf(px / COARSE)] += 2 - had } else bins[binOf(px / WHOLE)] += 2 - had
    }
    let f = FINEST; for (let b = 0, n = base; b <= BINS; b++) { n += bins[b]; f = FINEST * Math.exp(b * STEP); if (n <= left) break } scale = f
    for (const k of sets) { if (k.living) k.living.visible = false; for (const l of k.levels) l.n = 0 } for (const c of carpets) { c.n = 0; c.far.n = 0 } cards.n = 0; total = rock + (far?.n ?? 0) + last.fixed
    for (let p = 0; p < plants; p += 3) {
      const k = picked[p], i = picked[p + 1], l = k.was[i] = levelOf(k, i, picked[p + 2], f); if (k.living) k.living.visible = l === 0; if (l === 3) { card(cards, k, i); total += 2; continue } if (k.living && !l) { total += k.levels[0].triangles; continue }
      const v = k.levels[l], A = k.s.matrices, o = i * 16, n = v.n++, T = k.s.tints, B = v.rows.array, q = n * 16; for (let e = 0; e < 3; e++) { B[q + e * 4] = A[o + e]; B[q + e * 4 + 1] = A[o + 4 + e]; B[q + e * 4 + 2] = A[o + 8 + e]; B[q + e * 4 + 3] = A[o + 12 + e]; B[q + 12 + e] = T[i * 3 + e] } B[q + 15] = k.s.mesh.reacts ?? 0.3; total += v.triangles
    }
    for (let p = plants; p < picked.length; p += 3) {
      const c = picked[p], i = picked[p + 1], C = c.K.clumps, o = i * 10, l = levelOf(c, i, picked[p + 2], f); c.was[i] = l ? 0 : 1
      if (!l) { const n = C[o + 8], A = c.K.at, W = c.K.way, B = c.at.array, V = c.way.array; for (let q = C[o + 7] * 4, z = c.n * 4, e = q + n * 4; q < e; q++, z++) { B[z] = A[q]; V[z] = W[q] } c.n += n; total += n * c.each; continue }
      // A handful on a card: seen from above it lies as it grows, seen from the side it stands up along the rock's own direction.
      const nx = C[o + 3], ny = C[o + 4], nz = C[o + 5], r = C[o + 6], vx = eye.x - C[o], vy = eye.y - C[o + 1], vz = eye.z - C[o + 2], d = Math.hypot(vx, vy, vz), X = vx / d, Y = vy / d, Z = vz / d, facing = nx * X + ny * Y + nz * Z, top = facing > 0.62, flip = i & 1 ? 1 : -1
      let ux = top ? 0 : nx, uy = top ? 1 : ny, uz = top ? 0 : nz; if (top && Math.abs(Y) > 0.9) { ux = 1; uy = 0 } let q = ux * X + uy * Y + uz * Z; ux -= X * q; uy -= Y * q; uz -= Z * q; q = Math.hypot(ux, uy, uz) || 1; ux /= q; uy /= q; uz /= q; const rx = uy * Z - uz * Y, ry = uz * X - ux * Z, rz = ux * Y - uy * X, tall = top ? r : r * 0.36, out = top ? 0.03 : r * 0.2
      c.far.put(C[o] + nx * out, C[o + 1] + ny * out, C[o + 2] + nz * out, c.K.first + (top ? 2 : i % 2), rx * r * flip, ry * r * flip, rz * r * flip, 0, ux * tall, uy * tall, uz * tall, 0.02, nx, ny, nz, 0, 0, 0, 0, 0); total += 2
    }
    for (const k of sets) for (const v of k.levels) { const n = v.n; if (n) { v.rows.clearUpdateRanges(); v.rows.addUpdateRange(0, n * 16); v.rows.needsUpdate = true } v.geo.instanceCount = n; v.mesh.visible = n > 0; if (v.clear) { v.clear.geometry.instanceCount = n; v.clear.visible = n > 0 } }
    for (const c of carpets) { for (const a of [c.at, c.way]) { a.clearUpdateRanges(); a.addUpdateRange(0, c.n * 4); a.needsUpdate = true } c.geo.instanceCount = c.n; c.mesh.visible = c.n > 0; c.far.done() } cards.done()
    if (back) { if (bits !== last.bits || eye.distanceTo(last.back) > 1.5) { last.bits = bits; last.back.copy(eye); back.n = 0; for (const k of sets) if (k.mirrored) for (let i = 0; i < k.s.count; i++) if (all || k.l.seen[i] & bits) card(back, k, i); back.done() } total += back.n * 2 }
  }
  last.rock = 1; last.fixed = 0;
  return {
    meshes,
    /** Chooses anew when the eye has moved a foot or turned a few degrees. tall: the picture's height in pixels; budget: triangles for one whole frame, fixed: of them for what is not chosen here. */
    update(camera, tall, budget, fixed = 0) {
      eye.setFromMatrixPosition(camera.matrixWorld); camera.getWorldDirection(look); if (!dirty && eye.distanceTo(last.eye) < 0.35 && look.dot(last.look) > 0.997 && last.tall === tall && Math.abs(last.budget - budget) < budget * 0.02) return false
      dirty = false; last.eye.copy(eye); last.look.copy(look); last.tall = tall; last.budget = budget; last.fixed = fixed; last.rock = budget < 200000 ? 1 : 0.42; choose(camera, tall); return true
    },
    touch() { dirty = true }, stats: () => ({ triangles: Math.round(total), scale: +scale.toFixed(2), rock: near.n, river: far?.n ?? 0, cards: cards.n, tufts: carpets.reduce((n, c) => n + c.n, 0), handfuls: carpets.reduce((n, c) => n + c.far.n, 0), meshes: sets.reduce((n, k) => n + k.levels.reduce((a, l) => a + l.n, 0), 0) }),
    dispose() { for (const t of held) t.dispose() },
  }
}
