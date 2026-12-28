// The ground and the liquids of a world, drawn. Chunks of land are squares of the plan, wider the further off they are; every edge is stitched
// to its coarser neighbour (src/world/plan.js). What the ground is made of comes with each point; the exact line between two
// kinds is drawn per pixel by the height of the stones in them, so moss fills the cracks first and snow lies on the ledges.
import * as THREE from 'three/webgpu'
import { attribute, cameraPosition, cameraViewMatrix, exp, float, Fn, If, int, mix, normalWorldGeometry, positionWorld, property, reflect, smoothstep, texture, uniform, vec2, vec3, vec4 } from 'three/tsl'
import { chunkMesh, CHUNK, QUADS, stitch, waterMesh } from '../world/plan.js'
import { noiseMaps } from './world-air.js'
import { groundTextures } from './ground.js'

const col = h => { const c = new THREE.Color(h); return vec3(c.r, c.g, c.b) }
/**
 * The land's material, for chunks, arches and islands alike. sets: whether baked grounds may be laid in later with material.lay({ flat, slope, low, litter }):
 * until then it shows its own noise, so the first picture never waits for them. plain: fewer looks at the pictures, for phones.
 */
export function landMaterial(air, { sets = false, plain = false } = {}) {
  const { uniforms: u, climate } = air, { soft, relief } = noiseMaps(), c = climate.colours, m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95, metalness: 0 })
  // Baked grounds, four layers of one picture: flat, slope, low, litter. A single pixel stands in until they come.
  const SLOTS = ['flat', 'slope', 'low', 'litter'], blank = () => { const t = new THREE.DataArrayTexture(new Uint8Array(4 * 4 * 4 * 4).fill(128), 4, 4, 4); t.needsUpdate = true; return t }, on = SLOTS.map(() => uniform(0)), per = SLOTS.map(() => uniform(0.2)), ink = sets ? texture(blank()) : null, bump = sets ? texture(blank()) : null
  m.lay = maps => {
    const have = SLOTS.map(k => maps[k] ?? null), one = have.find(Boolean); if (!one || !sets) return; const { colour, normal, glow } = groundTextures(have.map(q => q ?? one), { anisotropy: plain ? 2 : 4 }); glow.dispose(); ink.value.dispose(); bump.value.dispose(); ink.value = colour; bump.value = normal
    have.forEach((q, i) => { on[i].value = q ? 1 : 0; per[i].value = 1 / (q?.metres ?? 4) }); m.addEventListener('dispose', () => { colour.dispose(); normal.dispose() })
  }
  const P = positionWorld, G = attribute('ground', 'vec4'), E = attribute('extra', 'vec4'), n = normalWorldGeometry
  // Two scales a turn apart, so the picture never lines up with itself; the far one also carries the colour of whole hillsides.
  const rough = property('float', 'landRough'), light = property('float', 'landLight'), facing = property('vec3', 'landFacing')
  const xz = P.xz, seen = Fn(() => {
    const near = cameraPosition.sub(P).length().toVar(), up = n.y.clamp(0, 1).toVar(), steep = smoothstep(0.86, 0.62, up).toVar(), turned = vec2(xz.x.mul(0.8).sub(xz.y.mul(0.6)), xz.x.mul(0.6).add(xz.y.mul(0.8))).toVar()
    const a = texture(soft, xz.div(7.3)).toVar(), b = texture(soft, turned.div(61)).toVar(), wide = texture(soft, turned.yx.div(290)).x.toVar()
    const fine = texture(relief, turned.div(2.3)).toVar(), broad = texture(relief, xz.div(13.7)).toVar()
    const sideX = texture(relief, P.zy.div(vec2(11.3, 15))).toVar(), sideZ = texture(relief, P.xy.div(vec2(11.3, 15))).toVar(), wx = n.x.abs().div(n.x.abs().add(n.z.abs()).max(0.001)).toVar(), side = mix(sideZ, sideX, wx).toVar()
    // The baked grounds, only as near as they can be told apart: a walk away the land's own colours take over, and the far hills never pay for them.
    const close = smoothstep(plain ? 26 : 44, plain ? 12 : 22, near).toVar(), flatInk = vec4(0).toVar(), rockInk = vec4(0).toVar(), lowInk = vec4(0).toVar(), leafInk = vec4(0).toVar(), tilt = vec2(0).toVar(), leaf = float(0).toVar()
    if (sets) {
      const gx = xz.dFdx().toVar(), gy = xz.dFdy().toVar(), wall = mix(P.xy, P.zy, wx.greaterThan(0.5).select(1, 0)).toVar(), hx = wall.dFdx().toVar(), hy = wall.dFdy().toVar(), get = (t, i, q, dx, dy) => t.sample(q.mul(per[i])).depth(int(i)).grad(dx.mul(per[i]), dy.mul(per[i]))
      If(close.greaterThan(0.01), () => {
        leaf.assign(smoothstep(0.95, 0.62, E.w.add(a.x.sub(0.5).mul(0.7))).mul(E.y.oneMinus()).mul(G.z.oneMinus()).mul(on[3]))
        flatInk.assign(get(ink, 0, xz, gx, gy)); tilt.assign(get(bump, 0, xz, gx, gy).xy.mul(2).sub(1))
        If(steep.greaterThan(0.02), () => { rockInk.assign(get(ink, 1, wall, hx, hy)) })
        If(G.z.greaterThan(0.05), () => { lowInk.assign(get(ink, 2, xz, gx, gy)) })
        If(leaf.greaterThan(0.02), () => { leafInk.assign(get(ink, 3, xz, gx, gy)); tilt.assign(mix(tilt, get(bump, 3, xz, gx, gy).xy.mul(2).sub(1), leaf)) })
      })
    }
    const h = mix(fine.z.mul(0.5).add(a.y.mul(0.5)), side.z, steep).toVar() // how high this pixel stands among its neighbours, 0..1
    const over = (w, k = 0.9, soften = 0.16) => smoothstep(0.5 - soften, 0.5 + soften, w.add(h.sub(0.5).mul(k)).add(b.y.sub(0.5).mul(0.35))).mul(smoothstep(0.02, 0.12, w))
    // Rock in beds, each with its own shade, bent by the land's own slow noise.
    const bed = P.y.div(19).add(b.x.mul(0.55)).add(wide.mul(0.8)).toVar(), beds = texture(soft, vec2(bed, 0.37)).x.mul(0.65).add(texture(soft, vec2(bed.mul(3.7), 0.71)).y.mul(0.45)).toVar()
    const rock = mix(col(c.rock2), col(c.rock), smoothstep(0.36, 0.68, beds)).mul(side.w.mul(0.75).add(0.45)).toVar()
    const ground = col(c.soil).mul(a.x.mul(0.7).add(fine.w.mul(0.55)).add(0.2)).mul(wide.mul(0.7).add(0.65)).toVar()
    const lay = (base, q, i) => { if (sets) base.assign(mix(base, q.xyz.mul(wide.mul(0.5).add(0.78)), close.mul(on[i]).mul(0.9))) }; lay(ground, flatInk, 0); lay(rock, rockInk.mul(beds.mul(0.6).add(0.7)), 1)
    const sand = col(c.sand).mul(a.y.mul(0.22).add(0.86)).mul(b.x.mul(0.3).add(0.85)).toVar(); lay(sand, lowInk, 2)
    ground.assign(mix(ground, sand, over(G.z, 0.5, 0.25)))
    // Green in two kinds that keep to their own patches, darker where it is deep.
    const moss = mix(col(c.green), col(c.green2), smoothstep(0.38, 0.66, b.x.mul(0.7).add(a.x.mul(0.3)))).mul(a.y.mul(0.75).add(0.55)).mul(wide.mul(0.5).add(0.75)).toVar(); if (sets) moss.assign(mix(moss, moss.mul(0.45).add(flatInk.xyz.mul(0.75)), close.mul(on[0]).mul(0.6))); ground.assign(mix(ground, moss, over(G.y, 0.7, 0.2)))
    if (sets) ground.assign(mix(ground, leafInk.xyz, smoothstep(0.35, 0.65, leaf.add(leafInk.w.sub(0.5).mul(0.7))).mul(smoothstep(0.02, 0.2, leaf)).mul(close)))
    ground.assign(mix(ground, col(c.soil).mul(1.25).add(col(c.sand).mul(0.3)).mul(a.x.mul(0.35).add(0.75)), over(E.y, 0.6, 0.22).mul(0.85)))
    const stone = over(G.x.max(steep.mul(0.9)), 0.8, 0.14).toVar(), snow = over(G.w.max(u.snowed.mul(smoothstep(0.5, 0.85, up)).mul(E.x.oneMinus())).mul(up.mul(0.35).add(0.72)), 0.75, 0.13).toVar(); ground.assign(mix(ground, rock, stone)); ground.assign(mix(ground, col(c.snow).mul(a.x.mul(0.12).add(0.9)), snow))
    const wet = E.x.max(u.wet.mul(smoothstep(0.75, 0.35, h).mul(0.55).add(0.35))).mul(snow.oneMinus()).toVar(); ground.mulAssign(mix(1, 0.52, wet)); ground.mulAssign(mix(0.5, 1, E.w))
    // Light in the cracks: lava where it is hot, something living where it is not.
    const crack = smoothstep(0.86, 0.985, texture(soft, turned.div(16.7)).z).mul(smoothstep(0.35, 0.75, E.z.add(b.x.sub(0.5)))).mul(snow.oneMinus()).toVar()
    rough.assign(mix(mix(0.96, 0.84, stone), 0.34, wet).sub(snow.mul(0.25))); light.assign(crack)
    // Which way the surface faces: broken stone on steep ground, small stuff on the flat, softened by snow and growth.
    const calm = mix(1, 0.4, snow).mul(mix(1, 0.6, G.y)).mul(smoothstep(0.3, 0.72, b.x.mul(0.6).add(a.x.mul(0.45))).mul(1.1).add(0.2)).toVar(), detail = smoothstep(70, 12, near).toVar(), f = fine.xy.mul(2).sub(1).mul(detail).mul(0.55).add(broad.xy.mul(2).sub(1).mul(0.4)).mul(calm).toVar(); if (sets) f.assign(mix(f, tilt.mul(vec2(1, -1)).mul(0.8).mul(snow.mul(0.7).oneMinus()), close.mul(on[0]).mul(0.8))); const sx = sideX.xy.mul(2).sub(1), sz = sideZ.xy.mul(2).sub(1)
    const bumped = n.add(vec3(f.x, 0, f.y).mul(steep.oneMinus())).add(vec3(0, sx.y, sx.x).mul(wx).add(vec3(sz.x, sz.y, 0).mul(wx.oneMinus())).mul(steep).mul(smoothstep(0.28, 0.7, a.x.mul(0.35).add(beds.mul(0.75))).mul(0.8).add(0.18))).normalize(); facing.assign(cameraViewMatrix.mul(vec4(bumped, 0)).xyz); return ground
  })
    m.colorNode = vec4(seen(), 1); m.normalNode = Fn(() => facing.normalize())(); m.roughnessNode = rough; m.emissiveNode = col(c.crack).mul(light).mul(climate.liquid?.kind === 'lava' ? 3.2 : mix(0.12, 1.6, u.day.oneMinus())); m.name = 'land'; return m
}

/** The liquid's material: clear water, ice, lava, or a sea of cloud. */
export function liquidMaterial(air) {
  const { uniforms: u, climate, skyAt } = air, L = climate.liquid, { soft, relief } = noiseMaps(), m = new THREE.MeshBasicNodeMaterial({ transparent: !L.soft && L.kind !== 'lava', depthWrite: true }), D = attribute('data', 'vec3'), P = positionWorld, t = u.time, c = climate.colours
  const lit = u.sunColor.mul(u.light).mul(0.75).add(mix(u.zenith, u.horizon, 0.6).mul(0.85)) // the light that falls on it
  const look = Fn(() => {
    const xz = P.xz.toVar(), steepness = smoothstep(0.93, 0.7, normalWorldGeometry.y).toVar(), eye = cameraPosition.sub(P).toVar(), far = eye.length().toVar(), v = eye.div(far).toVar(), run = D.yz.toVar(), running = run.length().toVar(), depth = D.x.toVar(), wind = u.wind
    if (L.soft) {
      const drift = wind.mul(t.mul(1.1)), a = texture(soft, xz.add(drift).div(170)).x, b = texture(soft, xz.add(drift.mul(1.7)).div(47)).x, s = texture(soft, xz.add(drift).add(u.sun.xz.mul(14)).div(170)).x, puff = a.mul(0.7).add(b.mul(0.35)), shade = a.sub(s).mul(3).add(puff.mul(0.8)).add(0.25).clamp(0, 1.25)
      return vec4(mix(u.horizon.mul(0.62), mix(u.horizon, vec3(1), 0.45).mul(mix(vec3(1), col(L.color), climate.form === 'skyisles' ? 0 : 0.6)).mul(u.day.mul(0.75).add(0.25)), shade).add(u.glow.mul(u.dusk).mul(shade).mul(0.35)), 1)
    }
    if (L.kind === 'lava') {
      const flowed = xz.add(run.mul(t.mul(0.5))).add(wind.mul(t.mul(0.05))), a = texture(soft, flowed.div(19)), b = texture(soft, flowed.div(5.3).add(a.xy.mul(0.4))), crust = smoothstep(0.36, 0.56, a.x.mul(0.6).add(b.x.mul(0.4)).add(running.mul(-0.12))), seam = smoothstep(0.78, 0.97, b.z), heat = crust.oneMinus().max(seam.mul(0.9)).toVar(), shore = smoothstep(0.9, 0, depth)
      return vec4(mix(col('#170a08').mul(b.y.add(0.4)), col(L.color).mul(heat.mul(1.15).add(0.3)), heat.max(shore.mul(0.55))).add(col('#ffc060').mul(heat.pow(6)).mul(0.65)), 1)
    }
    // Ripples: two pictures of broken ground sliding over each other, along the current where there is one.
    const go = run.mul(1.3).add(wind.mul(0.35)).toVar(), w1 = texture(relief, xz.sub(go.mul(t)).div(9.1)).xy.mul(2).sub(1), w2 = texture(relief, vec2(xz.y.negate(), xz.x).sub(vec2(go.y.negate(), go.x).mul(t.mul(0.72))).div(4.3)).xy.mul(2).sub(1), calm = float(L.waves * 0.1).mul(running.mul(0.9).add(0.7)).mul(smoothstep(150, 6, far).mul(0.88).add(0.12))
    const nrm = vec3(w1.x.add(w2.y).mul(calm), 1, w1.y.sub(w2.x).mul(calm)).normalize().toVar(), face = v.dot(nrm).max(0.02).toVar(), fres = float(1).sub(face).pow(5).mul(L.mirror ? 0.4 : 0.94).add(L.mirror ? 0.58 : 0.05).toVar()
    const r = reflect(v.negate(), nrm).toVar(), mirror = skyAt(vec3(r.x, r.y.abs(), r.z)).toVar(), glint = r.dot(u.sun).max(0).pow(L.frozen ? 90 : 260).mul(u.light).mul(L.frozen ? 0.8 : 3)
    // What you see down through it: the way the light goes is longer when you look along the water.
    const way = depth.max(0).div(face.max(0.28)).toVar(), murk = float(1).sub(exp(way.mul(-1.35 + L.clear))).toVar(), body = mix(col(L.color), col(L.deep), smoothstep(0, 1, murk)).mul(lit).toVar(); body.addAssign(col(L.glowColor).mul(L.glow * 0.5).mul(u.day.oneMinus().mul(1.4).add(0.12)))
    // The moon lays a road of light on the water by night.
    body.addAssign(vec3(0.55, 0.65, 0.85).mul(r.dot(u.moon).max(0).pow(90)).mul(u.day.oneMinus()).mul(0.9)); let alpha = mix(0.3, 1, murk).max(fres)
    if (L.frozen) { const crack = smoothstep(0.88, 0.985, texture(soft, xz.div(23)).z).add(smoothstep(0.9, 0.99, texture(soft, xz.yx.div(9)).z).mul(0.5)), frost = smoothstep(0.42, 0.7, texture(soft, xz.div(31)).x.mul(0.6).add(texture(soft, xz.div(6.1)).y.mul(0.4))); body.assign(mix(body, col(L.color).mul(lit).mul(1.2), crack.mul(0.8).clamp(0, 1))); body.assign(mix(body, col(c.snow).mul(lit).mul(0.95), frost.mul(0.85))); return vec4(mix(body, mirror, fres.mul(0.8).mul(frost.oneMinus())).add(u.sunColor.mul(glint).mul(frost.oneMinus())), 1) }
    // Foam: a lace that comes and goes at the edge, and streaks where a river runs.
    const lace = texture(soft, xz.sub(go.mul(t.mul(0.8))).div(3.1)).y.mul(0.6).add(texture(soft, xz.add(wind.mul(t.mul(0.2))).div(1.3)).x.mul(0.4)).toVar(), beat = t.mul(0.7).add(texture(soft, xz.div(40)).x.mul(9)).sin().mul(0.06), edge = smoothstep(0.34, 0, depth.add(beat)).mul(L.waves > 0.3 ? 1 : 0.4), foam = smoothstep(0.62, 0.42, lace.add(edge.oneMinus().mul(0.42)).sub(running.mul(0.05))).mul(smoothstep(140, 40, far)).toVar()
    // White where it falls, and streaks of it carried on below.
    const rush = smoothstep(0.35, 0.75, texture(soft, vec2(xz.dot(vec2(run.y.negate(), run.x)).div(2.1), xz.dot(run).sub(t.mul(5)).div(11))).y.add(steepness.mul(0.12)).sub(0.05)).mul(steepness.mul(0.8).max(smoothstep(0.55, 1, running).mul(0.16)));
    const out = mix(body, mirror, fres).add(u.sunColor.mul(glint)); return vec4(mix(out, col(L.foam).mul(lit).mul(0.95), foam.mul(0.75).max(rush)), alpha.max(foam.mul(0.8)).max(rush).mul(smoothstep(-0.02, 0.09, depth)))
  })()
  m.colorNode = look.xyz; m.opacityNode = look.w; m.name = L.name; return m
}

const geometryOf = (d, extra = {}) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(d.position, 3)); if (d.normal) g.setAttribute('normal', new THREE.BufferAttribute(d.normal, 3)); if (d.ground) { g.setAttribute('ground', new THREE.BufferAttribute(d.ground, 4, true)); g.setAttribute('extra', new THREE.BufferAttribute(d.extra, 4, true)) } if (d.data) g.setAttribute('data', new THREE.BufferAttribute(d.data, 3)); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.computeBoundingSphere(); return g }
export { geometryOf }

/**
 * The land in chunks round the camera: { land, water (groups), update(camera, ms), ready, stats }. levels: how many times a chunk may double.
 * split: a chunk is halved when the camera is nearer than this many of its own widths.
 */
export function createLand(plan, materials, { levels = 6, split = 1.45, quads = QUADS } = {}) {
  const land = new THREE.Group(), water = new THREE.Group(), all = new Map(), queue = [], root = CHUNK * 2 ** levels, reach = Math.ceil(Math.max(plan.size, 2048) / root) ; land.name = 'terrain'; water.name = 'water'
  const id = (x, z, l) => `${l},${x},${z}`; let shown = new Map(), clock = 0, ms = 0, built = 0
  const make = (cx, cz, level) => {
    const k = id(cx, cz, level); let n = all.get(k); if (n) return n; const from = performance.now(), c = plan.chunk(cx, cz, level, { plants: false, quads }), d = chunkMesh(c), mesh = new THREE.Mesh(geometryOf(d), materials.land), w = materials.water ? waterMesh(c) : null; mesh.receiveShadow = true; mesh.name = `land ${k}`
    n = { c, k, mesh, water: null, beside: '', triangles: d.triangles, used: clock }; if (w) { n.water = new THREE.Mesh(geometryOf(w), materials.water); n.water.renderOrder = 5; n.water.name = `water ${k}`; n.water.userData.triangles = w.triangles } ms += performance.now() - from; built++; all.set(k, n); return n
  }
  const drop = n => { land.remove(n.mesh); n.mesh.geometry.dispose(); if (n.water) { water.remove(n.water); n.water.geometry.dispose() } all.delete(n.k) }
  const away = (x, z, cx, cz, span) => { const a = Math.max(cx * span - x, 0, x - (cx + 1) * span), b = Math.max(cz * span - z, 0, z - (cz + 1) * span); return Math.hypot(a, b) }
  function choose(x, z, y, missing) {
    const out = new Map(), go = (cx, cz, l) => {
      const span = CHUNK * 2 ** l, d = Math.hypot(away(x, z, cx, cz, span), Math.max(0, y - 40) * 0.6), n = all.get(id(cx, cz, l)); if (!n) { missing.push([l, d, cx, cz]); if (l < levels) return false }
      if (l && d < span * split) { const kids = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [cx * 2 + a, cz * 2 + b, l - 1]); let ok = true; for (const q of kids) if (!all.has(id(...q))) { missing.push([l - 1, away(x, z, q[0], q[1], span / 2), q[0], q[1]]); ok = false } if (ok) { for (const q of kids) go(...q); return true } }
      if (n) { out.set(n.k, n); n.used = clock } return true
    }
    for (let j = -reach; j < reach; j++) for (let i = -reach; i < reach; i++) go(i, j, levels); return out
  }
  /** The level drawn at a point, for stitching. */
  const levelAt = (set, x, z) => { for (let l = 0; l <= levels; l++) { const s = CHUNK * 2 ** l; if (set.has(id(Math.floor(x / s), Math.floor(z / s), l))) return l } return -1 }
  function show(next) {
    for (const [k, n] of shown) if (!next.has(k)) { land.remove(n.mesh); if (n.water) water.remove(n.water) } for (const [k, n] of next) if (!shown.has(k)) { land.add(n.mesh); if (n.water) water.add(n.water) } shown = next
    for (const n of next.values()) {
      const { c } = n, s = c.size, e = 0.5, mx = c.x0 + s * 0.499, mz = c.z0 + s * 0.499, L = [levelAt(next, c.x0 - e, mz), levelAt(next, c.x0 + s + e, mz), levelAt(next, mx, c.z0 - e), levelAt(next, mx, c.z0 + s + e)].map(l => l > c.level ? l : c.level), key = L.join(); if (key === n.beside) continue
      n.beside = key; const g = n.mesh.geometry; stitch(c, { west: L[0], east: L[1], north: L[2], south: L[3] }, g.attributes.position.array, g.attributes.normal.array); g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
    }
  }
  function update(camera, budget = 6) {
    clock++; const { x, y, z } = camera.position; let missing = [], next = choose(x, z, y, missing), from = performance.now(), any = 0; missing.sort((a, b) => b[0] - a[0] || a[1] - b[1])
    for (const [l, , cx, cz] of missing) { if (any && performance.now() - from > budget) break; make(cx, cz, l); any++ } if (any) next = choose(x, z, y, missing = [])
    let same = next.size === shown.size; if (same) for (const k of next.keys()) if (!shown.has(k)) { same = false; break } if (!same) show(next)
    if (all.size > 420) for (const n of [...all.values()].sort((a, b) => a.used - b.used)) { if (all.size <= 320 || n.used === clock) break; if (n.c.level < levels) drop(n) } return missing.length
  }
  /** Whether there is a picture without holes: every wide square, and the fine ones for a stone's throw round the camera. */
  function whole(camera) { const { x, z } = camera.position; for (let j = -reach; j < reach; j++) for (let i = -reach; i < reach; i++) if (!all.has(id(i, j, levels))) return false; return levelAt(shown, x, z) === 0 && [[20, 0], [-20, 0], [0, 20], [0, -20]].every(([a, b]) => levelAt(shown, x + a, z + b) <= 1) }
  return { land, water, whole, update, levelAt: (x, z) => levelAt(shown, x, z), stats: () => { let t = 0, w = 0; for (const n of shown.values()) { t += n.triangles; w += n.water?.userData.triangles ?? 0 } return { chunks: shown.size, triangles: t, water: w, ms: Math.round(ms), built } }, dispose() { for (const n of [...all.values()]) drop(n) } }
}
