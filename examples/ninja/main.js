// Pith & Fury: the game itself. Fingers become planes (src/three/slicer.js), planes become pieces (ninja/worker.js), and until a real piece is ready the
// fruit is cut in the shader, its inside read from a block of colour (src/parts/larder-volume.js), so nothing ever waits.
import { crosses, measure, opening, planeInto, splitCuts, strokePlane, turn } from '../../src/three/slicer.js'
import { createHands } from './hands.js'
import { matterFor } from './matter.js'
import { BOMB, BOSS_EVERY, CAST, CHAIN_GAP, createRun, dice, FLOOR, GRAVITY, KIND, learn, LIQUIDS, LIVES, today } from './rules.js'
import { createSound } from './sound.js'
import { Body, createStage, geometryOf, THREE, volumeTexture, warmFaces } from './stage.js'

const $ = id => document.getElementById(id), query = new URLSearchParams(location.search), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, ease = k => { k = clamp(k); return k * k * (3 - 2 * k) }, { sin, cos, hypot, abs, PI, random } = Math, rnd = (a, b) => a + (b - a) * random()
const kept = (() => { const blank = { best: 0, days: {}, seen: [], met: [], sound: true, still: matchMedia('(prefers-reduced-motion: reduce)').matches }; try { return { ...blank, ...JSON.parse(localStorage.getItem('pith') ?? '{}') } } catch { return blank } })(), keep = () => { try { localStorage.setItem('pith', JSON.stringify(kept)) } catch { /* a private window: the best score lasts as long as the page */ } }
const S = createStage($('stage')), sound = createSound(), hands = createHands(), SCALE = 0.8, Q1 = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1)
sound.set(kept.sound); S.backdrop(new URL('./backdrop.webp', import.meta.url).href); S.beds(new URL('./bed.webp', import.meta.url).href)

// ---------------------------------------------------------------- the crop
const pantry = createHands(1, () => new Worker(new URL('./pantry-worker.js', import.meta.url), { type: 'module', name: 'pantry' })), ask = (k, job, o) => k.guest ? pantry.ask(0, { ...job, item: k.item }, o) : hands.ask(k.nth, { ...job, family: k.id, seed: k.seed }, o) // heroes come from the larder's small worker, guests from the one that knows every plant
const kinds = {}, wanted = [CAST[0], CAST[1], CAST[2], BOMB, ...CAST.slice(3)], ACROSS = new Set(['glimquat', 'mazenut', 'murmurplum', 'starcarn', 'gillsimmon'])
for (const [i, k] of wanted.entries()) kinds[k.id] = { k, ready: false }
const rgb = c => [c[0], c[1], c[2]], bright = (c, d, k) => c.map((v, i) => Math.max(0.02, mix(v, d[i], k)))
function growKind(k, rank) {
  const e = kinds[k.id]; return e.asked ??= ask(k, { op: 'grow', does: k.does }, { rank }).then(d => {
    if (d.failed) { e.failed = true; return } const step = Math.max(1, Math.floor(d.mesh.n / 260)), pts = []; for (let i = 0; i < d.mesh.n; i += step) if (hypot(d.mesh.pos[i * 3], d.mesh.pos[i * 3 + 1], d.mesh.pos[i * 3 + 2]) < 1.25) pts.push(d.mesh.pos[i * 3], d.mesh.pos[i * 3 + 1], d.mesh.pos[i * 3 + 2])
    const t = d.tones, L = LIQUIDS[k.wet], tint = k.wet === 'metal' ? [0.75, 0.72, 0.9] : k.wet === 'lava' ? [1, 0.25, 0.03] : k.wet === 'honey' ? [1, 0.5, 0.04] : k.wet === 'ink' ? [0.1, 0.03, 0.22] : k.wet === 'latex' ? [0.95, 0.75, 0.85] : k.wet === 'acid' ? [0.6, 1, 0.08] : bright(t.juice, t.glow, 0.35)
    Object.assign(e, { ready: true, geo: geometryOf(d.mesh), volume: volumeTexture(d.volume), balls: d.balls, up: d.up, seeds: d.seeds, what: d.what, loose: d.loose.map(geometryOf), points: pts, tones: t, juice: tint, L, ms: d.ms, matter: k.guest ? matterFor(k.item) : null })
  }) }
wanted.forEach((k, i) => growKind(k, 100 - i))
// The guests of the next run and of today, asked for while the title is up. A crop: { seed, list, ready }.
const crops = new Map(), cropFor = seed => { let c = crops.get(seed); if (!c) { c = { seed, list: [], done: false }; crops.set(seed, c); c.ready = pantry.ask(0, { op: 'crop', seed, n: 18 }, { rank: 900 }).then(d => { c.done = true; c.list = d.crop ?? []; return c }) } return c }
const stock = c => c.ready.then(() => { warmFaces(); learn(c.list); c.list.forEach((k, i) => { kinds[k.id] ??= { k, ready: false }; growKind(k, 80 - i * 3) }) }), newSeed = () => query.get('seed') ?? String(Math.floor(random() * 1e9))
/** Let go of guests nobody will meet again. */
const tidy = keepList => { const stay = new Set(keepList.map(k => k.id)); for (const [id, e] of Object.entries(kinds)) if (e.k.guest && !stay.has(id) && e.ready && !pieces.some(p => p.e === e)) { e.geo.free?.(); e.volume?.dispose?.(); for (const g of e.loose) g.free?.(); pictures.delete(id); delete kinds[id] } }
let nextSeed = newSeed()
hands.ask(1, { op: 'sternuta' }, { rank: 99 }).then(d => d.parts && face.build(d.parts))

// ---------------------------------------------------------------- Old Sternuta
const face = {
  parts: null, breath: 0, choo: 0, blink: 0, sore: 0, next: 2, look: [0, 0],
  build(parts) { const g = Object.fromEntries(Object.entries(parts).map(([k, m]) => [k, geometryOf(m)])), one = n => { const b = new Body(S.scene); b.show(g[n]); return b }; this.parts = { head: one('head'), barrels: [one('barrel'), one('barrel')], stalks: [one('stalk'), one('stalk')], eyes: [one('eye'), one('eye')], lids: [one('lid'), one('lid')] } },
  nose: side => [side * 0.56, -3.62, -0.9],
  update(dt, t) {
    this.choo = Math.max(0, this.choo - dt * 3.4); this.sore = Math.max(0, this.sore - dt * 1.2); this.next -= dt; S.bed.material.uniforms.uTime.value = kept.still ? 0 : t; S.bed.material.uniforms.uGust.value += ((kept.still ? 0 : this.choo) - S.bed.material.uniforms.uGust.value) * Math.min(1, dt * 14); if (this.next < 0) { this.next = rnd(1.4, 4.5); this.blink = 1 } this.blink = Math.max(0, this.blink - dt * 5.5); if (!this.parts) return
    const { head, barrels, stalks, eyes, lids } = this.parts, inn = ease(this.breath), out = this.choo * this.choo, bob = sin(t * 1.5) * 0.04, put = (b, x, y, z, s, q) => b.place(S.camera, V1.set(x, y, z), q ?? Q1.identity(), s, [0, 0, 0]), wide = Math.min(1.12, 0.62 + S.wide * 0.2)
    put(head, 0, -5.62 + bob + 0.22 * inn - 0.42 * out, -1.7, wide * (1 + 0.05 * inn)); head.u.uSwell.value = 0.05 * inn + 0.012 * sin(t * 3)
    for (const [i, b] of barrels.entries()) { const k = i ? 1 : -1; put(b, k * (0.56 + 0.05 * inn), -3.78 + bob + 0.3 * inn - 0.5 * out + 0.03 * sin(t * 2 + i), -0.75, 0.92 + 0.12 * inn + 0.3 * out, Q1.setFromAxisAngle(Z, -k * (0.12 + 0.1 * out))); b.u.uSwell.value = 0.02 + 0.09 * inn + 0.12 * out }
    // The eyes follow the finger, or whatever flies highest; they shut for a sneeze.
    const shut = Math.max(ease((this.choo - 0.5) * 2.4), sin(clamp(this.blink) * PI), 0.4 * inn, ease(this.sore)); for (const i of [0, 1]) { const k = i ? 1 : -1, x = k * (1.42 * wide + 0.06 * out), y = -3.52 + bob - 0.2 * out + 0.12 * sin(t * 1.1 + i * 2) + 0.1 * inn, z = -1.0, yaw = clamp((this.look[0] - x) * 0.2, -0.7, 0.7), pitch = clamp(-(this.look[1] - y) * 0.13, -0.85, 0.5); put(stalks[i], x, y - 0.3, z - 0.1, 1.05, Q1.setFromAxisAngle(Z, -k * 0.16)); put(eyes[i], x, y, z, 1, Q1.setFromEuler(E1.set(pitch, yaw, 0))); put(lids[i], x, y, z, 1, Q1.setFromEuler(E1.set(mix(-0.85, 1.2, shut), yaw * 0.3, -k * mix(0.25, 0, shut)))) }
  },
}
const E1 = new THREE.Euler()

// ---------------------------------------------------------------- what is in the air
let t = 0, real = 0, run = null, plan = null, wave = 0, waveAt = 0, nextUp = 0, state = 'title', slowTill = 0, hintTill = 0, stop = 0, shake = 0, boss = null, pull = null, overAt = 0, pieces = [], loose = [], drops = [], strings = [], bolts = [], clouds = [], nested = 0, tellAt = null, luck = random
const strokes = new Map()
const worldOf = (p, v) => { V2.set(v[0] - p.pivot[0], v[1] - p.pivot[1], v[2] - p.pivot[2]).multiplyScalar(p.size * p.grow).applyQuaternion(p.q).add(p.at); return [V2.x, V2.y, V2.z] }
class Piece {
  constructor(id, o = {}) { const e = kinds[id]; Object.assign(this, { id, k: e.k, e, whole: true, cuts: [], cracks: [], pivot: [0, 0, 0], at: new THREE.Vector3(), q: new THREE.Quaternion(), v: new THREE.Vector3(), spin: new THREE.Vector3(), size: e.k.size * SCALE, grow: 1, born: t, sure: t, radius: 1, share: 1, axis: null, angle: 0, alive: true, depth: 0, dark: 1 }, o); this.body = new Body(S.scene); if (this.whole) this.body.show(e.geo); pieces.push(this) }
  /** The circles a finger can hit, in pixels. */
  circles() { const list = this.whole ? this.e.balls.map(b => [worldOf(this, b.p), b.r]) : [[worldOf(this, this.pivot), this.radius * 0.72]]; return list.map(([w, r]) => { const c = S.pixel(V1.set(...w)), k = S.height / 10 * S.camera.position.z / (S.camera.position.z - w[2]); return [c, Math.max(r * this.size * this.grow * k, 13)] }) }
  step(dt) {
    if (this.boss) return this.hover(dt); this.v.y -= GRAVITY * dt * (this.light ?? 1); if (pull && this.whole && this.k !== BOMB && t < pull.till) { const dx = pull.x - this.at.x, dy = pull.y - this.at.y, d = hypot(dx, dy) + 0.4; this.v.x += dx / d * 26 * dt; this.v.y += dy / d * 26 * dt; this.v.multiplyScalar(1 - 1.8 * dt) }
    this.at.addScaledVector(this.v, dt); this.grow = this.whole ? mix(0.42, 1, ease((t - this.born) / 0.3)) : 1
    if (this.axis) { const a = this.angle * (1 - Math.exp(-dt * 6.5)); this.angle -= a; this.q.premultiply(Q1.setFromAxisAngle(this.axis, a)) } const w = this.spin.length(); if (w > 1e-4) this.q.premultiply(Q1.setFromAxisAngle(V1.copy(this.spin).divideScalar(w), w * dt)); this.q.normalize()
  }
  hover(dt) { const b = this.boss, a = t - b.from; this.at.x += (sin(a * 0.7) * S.wide * 0.22 - this.at.x) * Math.min(1, dt * 2); this.at.y += ((b.leave ? 11 : 0.9 + sin(a * 1.3) * 0.25) - this.at.y) * Math.min(1, dt * (b.leave ? 1.2 : 2.6)); this.at.x += this.v.x * dt; this.v.multiplyScalar(1 - 5 * dt); this.q.premultiply(Q1.setFromAxisAngle(V1.set(0.25, 1, 0.1).normalize(), dt * (0.5 + b.rage))); this.grow = 1; b.rage *= 1 - 1.6 * dt }
  draw() {
    const u = this.body.u; if (this.whole) { const a = t - this.born; u.uHeat.value = this.k.does === 'molten' ? 0.35 + 0.3 * sin(t * 7) : this.k === BOMB ? 0.35 + 0.35 * sin(t * 5.5) : 0; u.uSwell.value = this.k.does === 'heart' ? 0.1 * this.swell() : this.k === BOMB ? 0.05 * sin(t * 5.5) : this.jolt > t ? 0.12 * sin((this.jolt - t) * 60) * (this.jolt - t) * 4 : 0 }
    if (!this.whole && this.e.matter) { const { wobble, flop } = this.e.matter, a = t - this.born; u.uSwell.value = 0.085 * wobble * sin(a * 34) * Math.exp(-a * 3.6); if (this.real) u.uBend.value.set(this.lean[0], this.lean[1], 0, 0).multiplyScalar(0.11 * flop * Math.exp(-a * 1.6) * sin(a * 15)).setW(1.3) }
    this.body.place(S.camera, this.at, this.q, this.size * this.grow, this.pivot)
  }
  swell() { return clamp(sin(t * 6.2) * 0.75 + 0.45) }
  free() { this.alive = false; this.body.free() }
}
function launch(l, from) {
  const e = kinds[l.kind], p = new Piece(l.kind, { luck: l.luck }), n = face.nose(l.side), up = Math.sqrt(2 * GRAVITY * (l.top - n[1])), land = clamp(n[0] + 2 * (l.aim * S.wide - n[0]), -S.wide + 0.5, S.wide - 0.5); p.at.set(n[0], n[1], n[2]); p.v.set((land - n[0]) / 2 / (up / GRAVITY), up, 0.62)
  const lies = ['bite', 'planets'].includes(e.k.does), tilt = l.tilt; p.q.setFromUnitVectors(V1.set(...e.up).normalize(), V2.set(sin(tilt), cos(tilt), lies ? 0.12 : 0.35 * cos(l.luck * 9)).normalize()); p.q.multiply(Q1.setFromAxisAngle(V1.set(...e.up).normalize(), l.luck * 6.283)); p.spin.set(lies ? 0 : (l.luck - 0.5) * 1.6, lies ? 0 : cos(l.luck * 20) * 0.9, l.turn * (lies ? 0.35 : 0.8))
  face.choo = 1; face.breath = 0; sound.choo(clamp(e.k.size)); for (let i = 0; i < 9; i++) drop(n[0], n[1] + 0.3, n[2] + 0.4, rnd(-1.6, 1.6), rnd(3, 8), 0, rnd(0.03, 0.08), [0.45, 0.95, 0.6], 0.15, 0.5)
  meet(e.k); return p
}
/** The first time anyone sees a kind, time slows and we say what it does. */
function meet(k) { if (!run || (k.guest ? run.met ??= new Set() : { has: id => kept.met.includes(id), add: id => kept.met.push(id) }).has(k.id)) return; if (k.guest) { run.met.add(k.id); if (k.does === 'none' && run.met.size > 5) return hint(k.name, '', false, 1.6) } else kept.met.push(k.id); hint(k.name, k.hint, k === BOMB, 3); hintTill = real + 1.5 }
function hint(name, text, bad = false, secs = 2.4) { const h = $('hint'); h.querySelector('b').textContent = name; h.querySelector('span').textContent = text; h.classList.toggle('bad', bad); h.style.setProperty('--tint', bad ? '#ff9a9a' : ''); h.classList.add('on'); clearTimeout(hint.off); hint.off = setTimeout(() => h.classList.remove('on'), secs * 1000) }

// ---------------------------------------------------------------- wet things
function drop(x, y, z, vx, vy, vz, r, c, glow = 0.1, drag = 0.5, life = 1.6, metal = 0, kind = 0) { if (drops.length > 400) drops.splice(0, 30); drops.push({ x, y, z, vx, vy, vz, r, c, glow: Math.min(0.95, glow) + metal, drag, life, age: 0, kind, turn: kind ? rnd(4, 13) : 0, ph: kind ? random() * 6 : 0 }) }
const spark = (x, y, z, vx, vy, c, r = 0.09, life = 0.4) => { if (bolts.length < 90) bolts.push({ x, y, z, vx, vy, c, r, life, age: 0 }) }, ring = (x, y, z, c, r = 1, life = 0.26) => clouds.push({ kind: 4, x, y, z, vx: 0, vy: 0, c, r, to: r * 1.9, life, age: 0, a: 0.3 })
/** Juice along a cut, out of both sides of it and onwards the way the knife went. */
function splash(p, a, b, side, dir, much = 1) {
  const { L, juice } = p.e, n = Math.round((kept.still ? 10 : 24) * much), s = Math.min(0.95, p.size)
  for (let i = 0; i < n; i++) { const k = random(), sgn = random() < 0.5 ? -1 : 1, f = rnd(0.6, 4.4), g = rnd(-1, 4.5) * (1 - 0.35 * L.thick); drop(mix(a[0], b[0], k), mix(a[1], b[1], k), p.at.z + rnd(-0.3, 0.6) * s, p.v.x * 0.5 + side[0] * f * sgn + dir[0] * g, p.v.y * 0.5 + side[1] * f * sgn + dir[1] * g + 1.2, rnd(-1, 2.6), s * L.bead * rnd(0.03, 0.12) * (random() < 0.16 ? 1.8 : 1), juice, L.glow * 0.9 + 0.05, L.drag, 1.7, L.metal ? 1 : 0) }
  if (!kept.still) for (let i = 0; i < 8; i++) spark(mix(a[0], b[0], random()), mix(a[1], b[1], random()), p.at.z + 0.4, dir[0] * rnd(4, 14) + rnd(-2, 2), dir[1] * rnd(4, 14) + rnd(-2, 2), bright(p.e.tones.glow, [1, 1, 1], 0.3), rnd(0.05, 0.1), rnd(0.12, 0.3))
  const m = Math.round(Math.min(1, much) * rnd(0.2, 1.9)); for (let i = 0; i < m; i++) { const x = mix(a[0], b[0], random()) + side[0] * rnd(-1.4, 1.4) + dir[0] * rnd(0, 1.6), y = mix(a[1], b[1], random()) + side[1] * rnd(-1.4, 1.4) + dir[1] * rnd(0, 1.6); if (y > -3.2) S.glass.splat(clamp(x / S.half, -0.98, 0.98), clamp(y / 5, -0.9, 0.95), rnd(0.03, 0.085) * (0.7 + 0.6 * L.thick), juice, L) }
}
/** What a half had in it runs out of its open side for a while. */
function leak(p, dt) {
  const { drip: d, e } = p, M = e.matter, f = d.face, k = f[0] * p.pivot[0] + f[1] * p.pivot[1] + f[2] * p.pivot[2] - f[3], r = p.radius * 0.45; d.owed += dt * 46 * M.drip * rich() * clamp((d.till - t) * 3)
  while (d.owed > 1) { d.owed--; const w = worldOf(p, [0, 1, 2].map(i => p.pivot[i] - f[i] * k + rnd(-r, r))); drop(w[0], w[1], w[2] + 0.1, p.v.x * 0.7 + rnd(-0.3, 0.3), p.v.y * 0.7 - rnd(0.2, 1.2), 0.4, p.size * e.L.bead * rnd(0.05, 0.1), M.hot ? [1, 0.3, 0.05] : e.juice, M.hot ? 0.9 : e.L.glow, e.L.drag, 1.2) }
}
/** Something from inside, on its own way. */
function letGo(p, i, at, v, r, catchable = false) { if (loose.length > 13) return; const e = p.e, g = e.loose[i % e.loose.length]; if (!g) return; const b = new Body(S.scene); b.show(g); const o = { body: b, what: e.what, e, at: new THREE.Vector3(...at), v: new THREE.Vector3(...v), q: new THREE.Quaternion(random(), random(), random(), random()).normalize(), spin: new THREE.Vector3(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)), r, age: 0, catchable, sure: t + 0.18, bounces: 0, ph: random() * 6 }; if (e.what === 'embryo') { o.q.identity(); o.spin.set(0, 0, 0) } loose.push(o) }

// ---------------------------------------------------------------- the knife
/** Cut a piece along the stroke a -> b (pixels). free: nobody's blade, a bolt or a mutation, so the fruit cannot refuse. Returns what the rules said, or null for a graze. */
function slice(p, a, b, speed = 20, free = false) {
  const plane = strokePlane(S.camera, a, b, [S.width, S.height]); if (!plane || !p.alive) return null; const f = { position: p.at, quaternion: p.q, scale: p.size * p.grow, pivot: p.pivot }, local = planeInto(plane, f), sides = splitCuts(p.cuts, local), m = sides.map(c => measure(p.e.points, c)), min = Math.min(m[0].share, m[1].share)
  if (min < (p.whole ? 0.05 : 0.04) && !p.boss) return null; if (!p.whole && p.share < 0.13) return null
  const up = p.e.up, along = 1 - abs(local[0] * up[0] + local[1] * up[1] + local[2] * up[2]), wa = S.world(...a, p.at.z), wb = S.world(...b, p.at.z), l = hypot(wb[0] - wa[0], wb[1] - wa[1]) || 1, dir = [(wb[0] - wa[0]) / l, (wb[1] - wa[1]) / l, 0], side = [plane[0], plane[1], plane[2]], x = p.at.x / S.wide
  const freed = p.k.does === 'planets' ? p.e.seeds.filter(s => abs(local[0] * s.p[0] + local[1] * s.p[1] + local[2] * s.p[2] - local[3]) < s.r * 1.6).length : 0
  if (!run) return title(p, plane, local, wa, wb, dir, side)
  const r = run.cut({ t, kind: p.id, part: !p.whole, along: free ? 1 : along, speed: free ? 40 : speed, cracked: free || p.cracks.length > 0, freed, swell: p.k.does === 'heart' ? p.swell() : 0, boss: !!p.boss }), at = S.pixel(p.at), tint = `rgb(${p.e.tones.glow.map(v => Math.round(Math.sqrt(clamp(mix(v, 1, 0.35))) * 255))})`
  const has = e => r.effects.includes(e); if (has('dull')) { sound.sizzle(x); return r }
  const beside = at[0] + (at[0] < S.width / 2 ? 1 : -1) * (p.size * S.height / 10 * 1.25 + 18); if (r.say) praise(r.say); if (r.points) pop(`+${r.points}`, beside, at[1] - 24, false, tint)
  buzz(has('bomb') ? 90 : has('bite') ? [20, 30, 20] : 9)
  if (has('bite')) { sound.bite(x); face.sore = 0; p.jolt = t + 0.4; p.v.multiplyScalar(0.3); p.v.y += 2.4; hint('Bitten!', 'Your blade is numb for a moment. Follow its spine next time.', true, 1.8); for (let i = 0; i < 3; i++) letGo(p, 0, worldOf(p, [0, 0, 0]), [rnd(-3, 3), rnd(2, 6), 2], 0.12); veil('#ff5a8a', 0.3); return r }
  if (has('sizzle')) { sound.sizzle(x); puff(p.at.x, p.at.y, p.at.z + 0.6, [0.5, 0.42, 0.42], 0.5, 5); pop('Faster!', at[0], at[1] - 20, false, '#ffb27a'); p.jolt = t + 0.25; return r }
  if (p.boss) return gash(p, local, sides, side, dir, wa, wb, r)
  if (has('crack')) { p.cracks.push(local); p.body.cracks(p.cracks); p.v.y = Math.max(p.v.y, 0) + 3.1; p.v.x += dir[0] * 0.8; p.spin.z += rnd(-1.5, 1.5); p.sure = t + 0.16; sound.crack(x); sound.chime(r.chain, x); ring(...worldOf(p, [0, 0, 0]), p.e.tones.glow, 0.8); splash(p, wa, wb, side, dir, 0.4); stop = 0.05; return r }
  if (has('bomb')) { burst(p, x); part(p, plane, local, sides, m, wa, wb, side, dir); lost(); return r }
  p.e.matter ? speak(p, x, speed) : sound.cut(p.k.wet, p.e.L, x, p.whole ? 1 : 0.7); if (r.chain > 1) sound.chime(r.chain, x); if (p.whole && !free) stop = Math.max(stop, r.chain > 3 ? 0.03 : 0.055); shake = Math.max(shake, p.whole ? 0.05 : 0.02)
  if (p.whole && p.k.guest) { if (!newly.includes(p.id)) { newly.push(p.id); kept.guests = (kept.guests ?? 0) + 1; keep() } } else if (p.whole && !kept.seen.includes(p.id)) { kept.seen.push(p.id); newly.push(p.id); keep() }
  if (p.e.matter && p.whole && !free) stop = Math.max(stop, p.e.matter.bite)
  part(p, plane, local, sides, m, wa, wb, side, dir); inside(p, r, has, freed, side, dir, a, b); return r
}
/** A guest answers in its own voice: the skin gives, and a moment later the edge is through. */
function speak(p, x, speed) { const w = p.e.matter.way, f = clamp(0.35 + speed / 60) * (p.whole ? 1 : 0.7); sound.matter('give', w, f, x * 0.7); setTimeout(() => sound.matter(w.answer.layers ? 'layer' : 'through', w, f * 0.8, x * 0.7), 55) }
/** Frames that come late thin out what flies before they cost pixels. */
const rich = () => (kept.still ? 0.4 : 1) * clamp(S.ratio / top, 0.45)
/** Crumbs, beads, flakes and shards off the cut, out of both sides of it. */
function crumble(p, a, b, side, dir, much = 1) {
  const c = p.e.matter?.crumbs; if (!c) return; const s = Math.min(1, p.size), n = Math.round(c.n * much * rich()); for (let i = 0; i < n; i++) { const k = random(), q = random() < 0.5 ? -1 : 1, f = rnd(0.4, 3.6) * c.wild, g = rnd(-0.6, 3.4) * c.wild; drop(mix(a[0], b[0], k), mix(a[1], b[1], k), p.at.z + rnd(-0.2, 0.7) * s, p.v.x * 0.5 + side[0] * f * q + dir[0] * g, p.v.y * 0.5 + side[1] * f * q + dir[1] * g + 1, rnd(-0.6, 2), s * c.size * rnd(0.6, 1.5), c.colours[i % c.colours.length], c.lit ? 0.7 : c.kind ? 0.03 : 0.2, c.kind === 7 ? 1.3 : 0.6, rnd(0.9, 1.7), 0, c.kind) }
}
/** A brittle half snaps in the air, across the way it was cut. */
function snapOff(p) {
  const a = random() * PI, n = [cos(a), sin(a), 0], plane = [...n, n[0] * p.at.x + n[1] * p.at.y + rnd(-0.12, 0.12)], local = planeInto(plane, { position: p.at, quaternion: p.q, scale: p.size * p.grow, pivot: p.pivot }), sides = splitCuts(p.cuts, local), m = sides.map(c => measure(p.e.points, c)); if (Math.min(m[0].share, m[1].share) < 0.035) return
  const R = p.radius * p.size * 0.7, u = [-n[1], n[0]], wa = [p.at.x - u[0] * R, p.at.y - u[1] * R], wb = [p.at.x + u[0] * R, p.at.y + u[1] * R], more = p.snaps - 1; sound.matter('snap', p.e.matter.way, 0.45, p.at.x / S.wide * 0.7)
  for (const c of part(p, plane, local, sides, m, wa, wb, n, [0, 0, 0], 0.55, true)) if (more > 0) { c.snaps = more; c.snapAt = t + rnd(0.07, 0.16) }
}
/** One piece becomes two (or three, with a mutated blade). dry: it broke by itself, so nothing runs and no worker hurries. */
function part(p, plane, local, sides, m, wa, wb, side, dir, push = 1, dry = false) {
  const M = p.e.matter;
  let lists = [[sides[0], 1, m[0]], [sides[1], -1, m[1]]]; if (run && t < run.twin && p.whole && !p.boss) { const g = 0.17, A = [...local.slice(0, 3), local[3] + g], B = [...local.slice(0, 3).map(v => -v), -local[3] + g], mid = [...p.cuts, [...local.slice(0, 3), local[3] - g], [...local.slice(0, 3).map(v => -v), -local[3] - g]]; lists = [[[...p.cuts, A], 1], [[...p.cuts, B], -1], [mid, 0]].map(([c, s]) => [c, s, measure(p.e.points, c)]).filter(l => l[2].share > 0.03) }
  const born = []; for (const [cuts, s, size] of lists) {
    const c = new Piece(p.id, { whole: false, cuts, depth: p.depth + 1, size: p.size, share: size.share, radius: Math.max(0.3, size.radius), sure: t + 0.13 }), n = side.map(v => v * (s || 1)), o = opening(n, [0.1 * s, 0.12, 1], s ? 0.8 + 0.08 * random() : 0.5); c.pivot = size.centre; c.grow = 1; c.at.set(...worldOf(p, size.centre)); c.q.copy(p.q); c.v.copy(p.v).multiplyScalar(0.45); c.v.x += (n[0] * 1.75 * abs(s) + dir[0] * 0.8) * push; c.v.y += (n[1] * 1.5 * abs(s) + dir[1] * 0.8 + 1.5) * push; c.v.z = s ? 0.3 : 1.2
    c.axis = new THREE.Vector3(...o.axis); c.angle = o.angle; c.spin.set(rnd(-0.3, 0.3), rnd(-0.3, 0.3), s * rnd(0.5, 1.4)); if (M) { c.body.made(M.face, p.e.up, cuts); c.light = M.light; c.lean = side; if (M.drip && !dry) c.drip = { till: t + 0.55 + 0.4 * M.drip, face: cuts.at(-1), owed: 0 }; if (M.breaks > 1 && p.whole && pieces.length < 13) { c.snaps = M.breaks > 3 ? 2 : 1; c.snapAt = t + rnd(0.09, 0.2) } } c.body.standIn(p.e.geo, p.e.volume, cuts); born.push(c)
    const asked = performance.now(); ask(p.k, { op: 'slice', cuts }, { rank: (dry ? 700 : 1000) + p.share * 10, stale: () => !c.alive || c.at.y < -5 }).then(d => { if (d.stale || d.failed || !d.mesh) { if (d.empty && c.alive) c.gone = true; return } const g = geometryOf(d.mesh); if (!c.alive) return g.free(); const w = worldOf(c, d.centre); c.pivot = d.centre; c.at.set(...w); c.body.show(g, true); c.real = true; took.push(performance.now() - asked); tooks.push(d.ms) })
  }
  // Threads of goo between what was one.
  const n = side, e = p.e, T = dry ? null : M ? M.strings : e.L.string > 0.25 ? { n: 2 + 5 * e.L.string, long: 0.7 + 1.5 * e.L.string } : null; if (T && born.length > 1 && strings.length < 44) { const u = [local[1], -local[0], 0], q = hypot(...u) < 0.2 ? [0, local[2], -local[1]] : u, h = hypot(...q), U = q.map(v => v / h), V = [local[1] * U[2] - local[2] * U[1], local[2] * U[0] - local[0] * U[2], local[0] * U[1] - local[1] * U[0]], many = Math.round(T.n * (M ? rich() : 1)); for (let i = 0; i < many; i++) { const a = random() * 6.28, d = 0.62 * Math.sqrt(random()), c = [0, 1, 2].map(j => local[j] * local[3] + (U[j] * cos(a) + V[j] * sin(a)) * d); strings.push({ a: born[0], b: born[1], c, w: T.w ? T.w * rnd(0.6, 1.5) * p.size : rnd(0.018, 0.05) * p.size, e, age: 0, long: T.long * rnd(0.6, 1.2), colour: T.colour ?? null, hold: (T.hold ?? 0) / many, keep: M ? 1.8 : 1.2 }) } }
  if (!dry) splash(p, wa, wb, side, dir, (p.whole ? 1 : 0.5) * (M ? M.juice : 1)); crumble(p, wa, wb, side, dir, dry ? 0.35 : p.whole ? 1 : 0.6); if (p.whole && !dry) ring((wa[0] + wb[0]) / 2, (wa[1] + wb[1]) / 2, p.at.z + 0.2, e.tones.glow, 0.7); p.gone = true; return born
}
/** What was in there. */
function inside(p, r, has, freed, side, dir, a, b) {
  const at = q => worldOf(p, q), O = at([0, 0, 0]), s = p.size, out = (k = 1) => [rnd(-2.2, 2.2) * k + p.v.x * 0.3, rnd(2, 5.5) * k, rnd(0.5, 2.5)]
  if (has('planets')) p.e.seeds.forEach((d, i) => { if (i < 5) letGo(p, i, at(d.p), out(i < freed ? 1 : 0.5), d.r * s * 1.05, true) })
  if (has('eggs')) for (const d of p.e.seeds.slice(0, 6)) letGo(p, 0, at(d.p), out(1.05), Math.max(0.11, d.r * s * 1.35), true)
  if (has('slow')) { slowTill = real + 2.8; sound.slow(true); sound.warp(true); veil('#3ef0c0', 0.35, 2600); for (const d of p.e.seeds.slice(0, 1)) letGo(p, 0, at(d.p), [rnd(-0.4, 0.4), 1.4, 1.6], d.r * s) }
  if (has('open')) for (let i = 0; i < 5; i++) letGo(p, i, O, out(1.1), rnd(0.1, 0.2) * s)
  if (p.whole && p.k.does === 'bite') for (let i = 0; i < 4; i++) letGo(p, 0, O, out(1.1), 0.13 * s)
  if (p.whole && p.k.does === 'molten') { letGo(p, 0, O, [rnd(-1, 1), 4, 1.5], 0.24 * s); for (let i = 0; i < 12; i++) spark(...O, rnd(-7, 7), rnd(-2, 9), [1, 0.5, 0.1], 0.1, 0.6) }
  if (has('honey')) { for (const d of p.e.seeds.slice(0, 3)) letGo(p, 0, at(d.p), out(0.9), 0.17 * s); hintState('Honey: the chain holds', '#ffcf5a') }
  if (has('twin')) { sound.twin(); hintState('Two blades', '#7df5cf') } if (has('heart')) { sound.heart(); pop(run.lives === LIVES ? 'Heartfelt' : 'A clean hanky', ...S.pixel(p.at), true); hankies() }
  if (has('pull')) { pull = { x: O[0], y: O[1], till: t + 1.1 }; sound.warp(false); for (let i = 0; i < 4; i++) letGo(p, 0, O, out(0.8), 0.13 * s) }
  if (has('storm')) { const near = pieces.filter(q => q.whole && q.alive && !q.gone && q !== p && !q.boss && q.k !== BOMB && t - q.born > 0.12).map(q => [q.at.distanceTo(p.at), q]).sort((x, y) => x[0] - y[0]).slice(0, 4); near.forEach(([, q], i) => later(0.09 + i * 0.09, () => { if (!q.alive || q.gone) return; const c = S.pixel(q.at), o = S.pixel(V1.set(...O)), dx = c[0] - o[0], dy = c[1] - o[1], l = hypot(dx, dy) || 1, R = S.height / 10 * q.size * 1.2; bolt(O, [q.at.x, q.at.y, q.at.z + 0.7], p.e.tones.glow); sound.zap(q.at.x / S.wide, 0); slice(q, [c[0] - dx / l * R, c[1] - dy / l * R], [c[0] + dx / l * R, c[1] + dy / l * R], 40, true) })); letGo(p, 0, O, [0, 3, 1], 0.2 * s) }
  if (has('nest') && p.depth < 3 && (p.nest ?? 0) < 2) { const d = dice(`${run.seed}/${wave}/${p.luck}/${p.nest ?? 0}`), ok = [...CAST.slice(0, Math.max(3, wave + 1)), ...run.crop].filter(k => kinds[k.id]?.ready && !['geode', 'bite', 'molten'].includes(k.does)), k = ok[Math.floor(d() * ok.length)] ?? CAST[0], c = new Piece(k.id, { luck: d(), nest: (p.nest ?? 0) + 1, depth: 0 }); c.at.copy(p.at); c.at.z += 0.3; c.size = p.size * 0.74; c.born = t - 0.12; c.sure = t + 0.2; c.v.set(rnd(-0.6, 0.6), 5.4, 0.2); c.q.copy(p.q); c.spin.set(0.6, 0.8, 1); sound.pop(0, 2) }
  if (has('rainbow')) for (let i = 0; i < 9; i++) { const h = i / 9 * 6.28; drop(...O, cos(h) * 4, sin(h) * 4 + 2, 1, 0.09 * s, [0.5 + 0.5 * cos(h), 0.5 + 0.5 * cos(h - 2.1), 0.5 + 0.5 * cos(h + 2.1)], 0.3, 0.6) }
}
function hintState(text, c) { hint(text, '', false, 1.6); $('hint').style.setProperty('--tint', c) }
const jobs = [], later = (s, f) => jobs.push([t + s, f])
/** Lightning from a to b that is gone in a blink. */
function bolt(a, b, c) { const n = 9, pts = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, j = sin(k * PI) * 0.4; return [mix(a[0], b[0], k) + rnd(-j, j), mix(a[1], b[1], k) + rnd(-j, j), mix(a[2], b[2], k) + 0.6, 0.12] }); zaps.push({ pts, c, age: 0 }) }
const zaps = []
function puff(x, y, z, c, r, n = 6, a = 0.5) { for (let i = 0; i < n; i++) clouds.push({ kind: 3, x: x + rnd(-0.3, 0.3), y: y + rnd(-0.3, 0.3), z, vx: rnd(-1.6, 1.6), vy: rnd(-0.6, 1.8), c, r: r * rnd(0.6, 1.1), to: r * rnd(1.6, 2.8), life: rnd(0.8, 1.8), age: 0, a }) }
function burst(p, x) { sound.bomb(x); puff(p.at.x, p.at.y, p.at.z + 0.5, [0.55, 0.05, 0.08], 0.9, 12, 0.75); puff(p.at.x, p.at.y, p.at.z + 0.7, [0.9, 0.42, 0.12], 0.5, 6, 0.6); shake = 0.28; stop = 0.09; veil('#ff304a', 0.85, 700); hint('We did say', 'Leave the angry ones alone.', true, 1.6) }
/** A hanky gone. */
function lost() { hankies(); if (run.over && state === 'play') { state = 'ending'; overAt = real + 1.5; sound.over(); sound.band(false); slowTill = 0; sound.slow(false) } }

// ---------------------------------------------------------------- the big one
function callBoss(plan) { const [id, hits] = plan.boss.hits[0], p = new Piece(id, { size: 1.72 }); p.boss = { coats: plan.boss.hits, i: 0, left: hits, total: plan.boss.hits.reduce((s, h) => s + h[1], 0), done: 0, from: t, till: t + plan.boss.seconds, rage: 2 }; p.at.set(0, 9, -0.6); p.q.setFromUnitVectors(V1.set(...p.e.up).normalize(), V2.set(0.25, 1, 0.2).normalize()); boss = p; sound.boss(); $('boss').hidden = false; $('boss').querySelector('span').textContent = 'The Great Aunt'; hint('The Great Aunt', 'Fruit in a fruit in a fruit. Cut through every coat before she leaves.', false, 3); bar() }
const bar = () => boss && $('boss').querySelector('i').style.setProperty('--left', 1 - boss.boss.done / boss.boss.total)
function gash(p, local, sides, side, dir, wa, wb, r) {
  const b = p.boss, x = p.at.x / S.wide; b.left--; b.done++; b.rage = Math.min(6, b.rage + 2.5); p.v.x += dir[0] * 5; p.sure = t + 0.1; sound.crack(x); sound.chime(r.chain, x); splash(p, wa, wb, side, dir, 1.3); shake = Math.max(shake, 0.09); stop = 0.05; bar(); if (b.left > 0) { p.cracks.push(local); p.body.cracks(p.cracks); return r }
  // This coat is done: it falls open along the last cut, and the next one is in there.
  sound.cut(p.k.wet, p.e.L, x, 1.6); const m = sides.map(c => measure(p.e.points, c)); if (Math.min(m[0].share, m[1].share) < 0.2) { const n = local.slice(0, 3), c = [...n, 0]; sides = splitCuts([], c); m[0] = measure(p.e.points, sides[0]); m[1] = measure(p.e.points, sides[1]); local = c } const old = p.boss; p.boss = null; part(p, null, local, sides, m, wa, wb, side, dir, 1.9); stop = 0.1; shake = 0.2
  if (++old.i < old.coats.length) { const [id, hits] = old.coats[old.i], q = new Piece(id, { size: p.size * (KIND[id].does === 'molten' ? 0.72 : 0.9) }); q.at.copy(p.at); q.q.copy(p.q); q.sure = t + 0.35; old.left = hits; old.rage = 4; q.boss = old; boss = q } else { boss = null; $('boss').hidden = true; const w = run.boss(true); pop(w.say, S.width / 2, S.height * 0.4, true); pop('+250', S.width / 2, S.height * 0.48, false, '#ffcf5a'); hankies(); sound.win(); waveAt = t; plan = { ...plan, end: 2 }; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.28; drop(p.at.x, p.at.y, 0.5, cos(a) * rnd(2, 8), sin(a) * rnd(2, 8) + 2, 1, rnd(0.05, 0.14), Object.values(kinds)[i % 6].juice ?? [1, 0.4, 0.1], 0.3, 0.6, 2.2) } }
  return r
}

// ---------------------------------------------------------------- the run
const newly = []
function begin(mode) {
  sound.start(); for (const p of pieces) if (p.whole && p !== begin.hero || state === 'over') p.gone = true; if (begin.hero && !begin.hero.gone) begin.hero.leave = true; const own = mode === 'today' ? today() : nextSeed, crop = cropFor(mode === 'today' ? `day ${own}` : own); run = createRun({ mode, seed: own, crop: crop.list }); run.waits = crop; if (!crop.done) crop.ready.then(c => { if (run?.waits === c) { learn(c.list); run.crop = c.list } }); stock(crop).then(() => { if (run?.waits === crop) tidy(crop.list) }); if (mode !== 'today') { nextSeed = newSeed(); if (query.has('seed')) crops.delete(own) } state = 'play'; wave = 0; plan = null; boss = null; pull = null; newly.length = 0; slowTill = 0; nested = 0; jobs.length = 0; for (const id of ['title', 'over', 'pause', 'book', 'boss']) $(id).hidden = true; $('hud').hidden = false; $('hankies').style.display = run.calm ? 'none' : ''; score.shown = 0; waveAt = t + 0.5; hankies(); $('best').textContent = run.calm ? 'Daydream' : mode === 'today' ? `Today's best ${kept.days[today()] ?? 0}` : `Best ${kept.best}`; $('score').textContent = 0
}
function nextWave() {
  if (!run.waits.done && (run.mode === 'today' || wave > 0) && real - (run.asked ??= real) < 9) return false // everyone's crop is the same, so it is worth a moment
  const p = run.wave(wave + 1); { // a guest still growing sends somebody who is ready
    const late = new Set(p.launches.map(l => l.kind).filter(id => KIND[id].guest && !kinds[id]?.ready)), patient = run.mode === 'today' ? 5 : 1.6; if (late.size && real - (run.late ??= real) < patient) { for (const id of late) pantry.list[0].queue.forEach(j => { if (j.what.op === 'grow' && j.what.item?.id === id) j.rank = 600 }); return false } run.late = undefined
    if (late.size) { const ready = [...new Set([...p.kinds, ...run.crop.map(k => k.id), ...CAST.slice(0, 4).map(k => k.id)])].filter(id => kinds[id]?.ready), take = i => ready[i % ready.length]; let i = 0; const to = new Map([...late].map(id => [id, take(i++)])); p.launches = p.launches.map(l => to.has(l.kind) ? { ...l, kind: to.get(l.kind) } : l); p.kinds = p.kinds.map(id => to.get(id) ?? id).filter(id => kinds[id]?.ready) } }
  const need = [...new Set([...p.launches.map(l => l.kind), ...p.kinds])], late = need.filter(id => !kinds[id].ready && !kinds[id].failed); if (late.length) { for (const id of late) hands.list.forEach(w => w.queue.forEach(j => { if (j.what.op === 'grow' && j.what.family === id) j.rank = 500 })); return false }
  wave++; plan = { ...p, launches: p.launches.filter(l => kinds[l.kind].ready) }; waveAt = t; nextUp = 0; for (const id of p.kinds) ask(KIND[id], { op: 'warm' }, { rank: 10 }); if (p.boss) callBoss(p); return true
}
function director(dt) {
  if (state !== 'play') { face.breath = Math.max(0, face.breath - dt); return } if (!plan || (t - waveAt > plan.end && !boss && !pieces.some(p => p.whole && p.k !== BOMB && !p.gone && p.v.y > -1))) { if (t < waveAt) return; if (!nextWave()) { face.breath = Math.min(1, face.breath + dt); return } }
  if (boss) { if (t > boss.boss.till && !boss.boss.leave) { boss.boss.leave = true; const r = run.boss(false); pop(r.say, S.width / 2, S.height * 0.4, true) } if (boss.boss.leave && boss.at.y > 9) { boss.gone = true; boss = null; $('boss').hidden = true; waveAt = t; plan = { ...plan, end: 1 } } return }
  const next = plan.launches[nextUp]; if (!next) { face.breath = Math.max(0, face.breath - dt); return } const left = next.at - (t - waveAt); if (left < 0.34 && left > 0) { if (face.breath < 0.05 && left > 0.25) sound.ah(); face.breath = Math.max(face.breath, 1 - left / 0.34) } if (left <= 0) { launch(next); nextUp++ }
}
function finish() {
  state = 'over'; const m = run.mode, day = today(), old = m === 'today' ? kept.days[day] ?? 0 : kept.best, record = !run.calm && run.score > old; if (m === 'today') { if (record) kept.days = { [day]: run.score } } else if (record && !run.calm) kept.best = run.score; keep()
  $('end').textContent = run.calm ? 'Back to it' : record ? 'A new best!' : 'Bless you.'; $('total').textContent = run.score.toLocaleString('en-GB'); $('tale').textContent = `${run.fruits} fruit opened, longest chain ${run.best}${run.freed ? `, ${run.freed} worlds freed` : ''}. ${record || run.calm ? '' : old - run.score < old * 0.25 && old ? `Only ${old - run.score + 1} short of your best.` : ''}`; $('fresh').replaceChildren(...newly.slice(0, 3).map(figure)); $('share').hidden = m !== 'today'; $('hud').hidden = true; $('chain').classList.remove('on'); $('over').hidden = false; $('boss').hidden = true
}
function home() { run = null; state = 'title'; boss = null; for (const p of pieces) p.gone = true; for (const id of ['over', 'pause', 'hud', 'book', 'boss']) $(id).hidden = true; $('title').hidden = false; $('chain').classList.remove('on'); sound.band(false); begin.hero = null; count() }

// The title: one fruit hangs there. Cutting it is how you begin.
function hero() { const e = kinds[CAST[0].id]; if (!e.ready || begin.hero?.alive) return; const p = new Piece(CAST[0].id, { size: 1.25 }); p.hero = true; p.light = 0; p.at.set(0, -9, 0); p.q.setFromUnitVectors(V1.set(...e.up), V2.set(0.5, 0.8, 0.55).normalize()); p.spin.set(0.1, 0.55, 0.12); begin.hero = p; $('go').disabled = false; stock(cropFor(nextSeed)).then(() => cropFor(`day ${today()}`));  $('cue').textContent = 'Swipe the fruit to begin' }
function title(p, plane, local, wa, wb, dir, side) { sound.start(); const m = splitCuts(p.cuts, local).map(c => measure(p.e.points, c)); sound.cut(p.k.wet, p.e.L, 0, 1.3); part(p, plane, local, splitCuts(p.cuts, local), m, wa, wb, side, dir, 1.4); stop = 0.08; if (p.hero) { if (!kept.seen.includes(p.id)) { kept.seen.push(p.id) } begin('harvest'); waveAt = t + 0.9 } return { effects: [] } }

// ---------------------------------------------------------------- fingers
const canvas = $('stage'), inHud = 0
canvas.addEventListener('pointerdown', e => { if (e.button) return; sound.start(); try { canvas.setPointerCapture(e.pointerId) } catch { /* a made-up pointer */ } strokes.set(e.pointerId, { last: [e.clientX, e.clientY], at: e.timeStamp, trail: [[e.clientX, e.clientY, real]], hits: new Map(), speed: 0, voice: 0 }) })
canvas.addEventListener('pointermove', e => { const s = strokes.get(e.pointerId); if (!s) return; for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) move(s, c.clientX, c.clientY, c.timeStamp) })
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => { const s = strokes.get(e.pointerId); if (s) { for (const [p, h] of s.hits) if (h !== true && p.alive) cutNow(s, p, h, s.last, 0.5); s.done = true } })
canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('touchstart', e => e.preventDefault(), { passive: false })
const cutNow = (s, p, h, to, least) => { const R = Math.max(...p.circles().map(c => c[1])); if (hypot(to[0] - h[0], to[1] - h[1]) < R * least) return false; s.hits.set(p, true); return slice(p, h, to, s.speed) }
function move(s, x, y, at) {
  const a = s.last, b = [x, y], l = hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.5) return; const dt = Math.max(1, at - s.at) / 1000, v = l / dt / S.height * 10; s.speed = mix(s.speed, v, clamp(dt / 0.04, 0.25, 1)); s.last = b; s.at = at; s.trail.push([x, y, real]); if (s.trail.length > 40) s.trail.shift(); const w = S.world(x, y); face.look = w; s.swept = (s.swept ?? 0) + l; if (s.swept > 90 && v > 14 && real - s.voice > 0.16) { s.voice = real; s.swept = 0; sound.swish(w[0] / S.wide, Math.min(60, v)) }
  if (state === 'over' || state === 'pause' || (run && run.over)) return; if (run && t < run.dull) { return }
  for (const o of loose) if (o.catchable && t > o.sure && !o.gone) { const c = S.pixel(o.at); if (crosses(a, b, c, o.r * S.height / 10 + 12) > 0 && run) { o.gone = true; const r = run.catch(t); pop(`+${r.points}`, c[0], c[1], false, '#fff6e6'); if (r.say) praise(r.say); sound.pop(o.at.x / S.wide, r.chain); sound.chime(r.chain, 0); for (let i = 0; i < 7; i++) drop(o.at.x, o.at.y, o.at.z, rnd(-3, 3), rnd(-1, 4), 1, rnd(0.02, 0.06), o.e.juice, 0.2, 0.5, 0.9); ring(o.at.x, o.at.y, o.at.z, o.e.tones.glow, 0.25, 0.25) } }
  for (const p of [...pieces]) {
    if (!p.alive || p.gone || t < p.sure || (state === 'title' && !p.hero)) continue; const cs = p.circles(); let best = 0, from = null, to = null, inn = false; for (const [c, r] of cs) { if (hypot(b[0] - c[0], b[1] - c[1]) < r) inn = true; const k = crosses(a, b, c, r); if (k > best) { best = k; const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, m = (c[0] - a[0]) * ux + (c[1] - a[1]) * uy, off = (c[0] - a[0]) * uy - (c[1] - a[1]) * ux, half = Math.sqrt(Math.max(0, r * r - off * off)), t0 = Math.max(0, m - half), t1 = Math.min(l, m + half); from = [a[0] + ux * t0, a[1] + uy * t0]; to = [a[0] + ux * t1, a[1] + uy * t1] } }
    const h = s.hits.get(p); if (!best && !inn) { if (h === true) s.hits.delete(p); else if (h) { cutNow(s, p, h, a, 0.55); s.hits.delete(p) } continue } if (h === true) continue; if (!h && from) s.hits.set(p, from); const f = h || from; if (!f) continue; const R = Math.max(...cs.map(c => c[1])); if (!inn) { cutNow(s, p, f, to ?? b, 0.55); s.hits.delete(p) } else if (hypot(b[0] - f[0], b[1] - f[1]) > R * 1.25) cutNow(s, p, f, b, 0)
  }
}

// ---------------------------------------------------------------- words and marks
const pops = [], pop = (text, x, y, say = false, c = '') => { let e = pops.find(p => p.till < real); if (!e) { if (pops.length > 11) return; const el = document.createElement('span'); $('pops').append(el); pops.push(e = { el, till: 0 }) } e.el.textContent = text; e.el.className = say ? 'say' : ''; e.el.style.color = c; const w = say ? text.length * 9 : 22; e.x = clamp(x, 14 + w, S.width - 14 - w); e.y = Math.max(96, y); e.from = real; e.till = real + (say ? 0.8 : 0.5); e.say = say }
const praise = text => pop(text, S.width / 2, S.height * 0.255, true)
const buzz = p => { if (!kept.still) try { navigator.vibrate?.(p) } catch { /* not here */ } }
let veilOff; const veil = (c, a, ms = 350) => { const v = $('veil'); v.style.setProperty('--veil', c); v.style.opacity = a; clearTimeout(veilOff); veilOff = setTimeout(() => { v.style.opacity = 0 }, ms) }
const HANKY = '<path d="M4 6.500c3-1.500 5 1 8 0s5-1.500 8 0c-1 4 1 7 0 11-3 1.500-5-1-8 0s-5 1.500-8 0c1-4-1-7 0-11z"/><path d="M7.500 9.500c1.500-.5 2.500.5 4 0M16.500 14.500c-1.500.5-2.500-.5-4 0" fill="none"/>'
function hankies() { if (!run) return; const h = $('hankies'); if (h.children.length !== LIVES) h.innerHTML = Array.from({ length: LIVES }, () => `<svg viewBox="0 0 24 24">${HANKY}</svg>`).join(''); [...h.children].forEach((e, i) => e.classList.toggle('gone', i >= run.lives)); h.setAttribute('aria-label', `${run.lives} hankies left`) }
const score = { shown: 0 }; function hud() {
  if (run && score.shown !== run.score) { const d = run.score - score.shown; score.shown += Math.abs(d) < 4 ? d : Math.ceil(d * 0.25); const e = $('score'); e.textContent = score.shown.toLocaleString('en-GB'); if (!e.classList.contains('up')) { e.classList.add('up'); setTimeout(() => e.classList.remove('up'), 190) } }
  const c = $('chain'), left = run ? (t < run.honey ? 1 : 1 - (t - run.last) / CHAIN_GAP) : 0, on = !!run && state === 'play' && run.chain > 1 && left > 0; if (on) { const x = run.chain < 3 ? 1 : run.chain < 6 ? 2 : run.chain < 10 ? 3 : 4; c.querySelector('b').textContent = x > 1 ? `${run.chain} in a chain, ×${x}` : `${run.chain} in a chain`; c.style.setProperty('--left', clamp(left)); c.style.color = t < run.honey ? '#ffcf5a' : ['', '#d9fff2', '#7df5cf', '#ffcf5a', '#ff8ab8'][x] } c.classList.toggle('on', on)
  for (const p of pops) { const k = (real - p.from) / (p.till - p.from); if (k > 1) { p.el.style.opacity = 0; continue } const s = p.say ? 0.6 + 0.4 * Math.min(1, k * 7) + 0.12 * sin(Math.min(1, k * 7) * PI) : 1; p.el.style.opacity = k < 0.65 ? 1 : (1 - k) / 0.35; p.el.style.transform = `translate(${p.x}px, ${p.y - (kept.still ? 10 : 46) * ease(k)}px) translate(-50%, -50%) scale(${s.toFixed(3)}) ${p.say ? 'rotate(-4deg)' : ''}` }
}

// ---------------------------------------------------------------- one frame
const took = [], tooks = []; let twang = 0 // when a thread was last heard to let go
function draw(dt) {
  const { sprites: P, ribbons: B } = S; P.begin(); B.begin()
  for (const p of pieces) { if (!p.alive) continue; const g = p.e.tones.glow, bomb = p.k === BOMB && p.whole, k = p.whole ? 1 : 0.5 * clamp(1 - (t - p.born) * 0.5), a = bomb ? 0.8 + 0.4 * sin(t * 5.5) : 0.42 * k; if (a > 0.02) P.put(p.at.x, p.at.y, p.at.z - 1.1 * p.size, p.size * p.grow * (bomb ? 2.5 : 2.3), 0, 1, 0, 1, bomb ? 1 : g[0], bomb ? 0.06 : g[1], bomb ? 0.08 : g[2], a); if (bomb) P.put(p.at.x, p.at.y, p.at.z + 0.9, p.size * p.grow * (1.42 + 0.1 * sin(t * 5.5)), 0, 1, 0, 4, 1, 0.12, 0.12, 0.85); if (p.k.does === 'heart' && p.whole) P.put(p.at.x, p.at.y, p.at.z + 0.8, p.size * (1.3 + 0.2 * p.swell()), 0, 1, 0, 4, 1, 0.3, 0.35, 0.7 * p.swell()) }
  for (const o of loose) { const g = o.e.tones.glow; P.put(o.at.x, o.at.y, o.at.z - 0.3, o.r * 2.4, 0, 1, 0, 1, g[0], g[1], g[2], 0.4) }
  for (const d of drops) { const v = hypot(d.vx, d.vy), long = Math.min(2.2, v * 0.14), k = d.r * Math.min(1, (d.life - d.age) * 4); if (d.kind) { const a = d.ph + d.turn * d.age; P.put(d.x, d.y, d.z, k, cos(a), sin(a), -0.6 * abs(sin(a * 0.83)), d.kind, d.c[0], d.c[1], d.c[2], d.glow); continue } P.put(d.x, d.y, d.z, k, v > 0.01 ? d.vx / v : 0, v > 0.01 ? d.vy / v : 1, long, 0, d.c[0], d.c[1], d.c[2], d.glow) }
  for (const s of bolts) { const v = hypot(s.vx, s.vy) || 1; P.put(s.x, s.y, s.z, s.r, s.vx / v, s.vy / v, 3 + v * 0.2, 2, s.c[0], s.c[1], s.c[2], 1 - s.age / s.life) }
  for (const c of clouds) { const k = c.age / c.life; P.put(c.x, c.y, c.z, mix(c.r, c.to, 1 - (1 - k) ** 2), 0, 1, 0, c.kind, c.c[0], c.c[1], c.c[2], c.a * (1 - k)) }
  if (pull && t < pull.till) { const k = (pull.till - t) / 1.1; for (let i = 0; i < 3; i++) P.put(pull.x, pull.y, -0.5, 0.5 + ((i / 3 + k * 1.6) % 1) * 2.4, 0, 1, 0, 4, 0.55, 0.3, 1, 0.8 * k) }
  for (const s of strings) { const a = worldOf(s.a, s.c), b = worldOf(s.b, s.c), l = hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), k = l / s.long, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, m = 2 * u - 1; pts.push([mix(a[0], b[0], u), mix(a[1], b[1], u) - 0.22 * (1 - m * m) * Math.min(1, l), mix(a[2], b[2], u) + 0.12, s.w * (0.35 + 0.65 * m * m) * (1 - 0.55 * Math.min(1, k)) + 0.006]) } B.band(pts, ...(s.colour ?? s.e.juice), s.colour ? 0.12 : s.e.L.glow + 0.05, 1); s.now = l }
  for (const z of zaps) for (const w of [1, 0.45]) B.band(z.pts.map(p => [p[0], p[1], p[2], p[3] * w * (1 - z.age / 0.22)]), ...bright(z.c, [1, 1, 1], 0.2), 1 - z.age / 0.22)
  // The blade.
  const numb = run && t < run.dull, twin = run && t < run.twin, gold = run && t < run.honey; for (const s of strokes.values()) { const life = numb ? 0.05 : 0.15, pts = s.trail.filter(p => real - p[2] < life); if (pts.length < 2) continue; const n = pts.length, w = (numb ? 0.05 : 0.125) * Math.min(1, 0.35 + s.speed / 26), c = numb ? [0.4, 0.35, 0.4] : gold ? [1, 0.62, 0.12] : twin ? [0.3, 1, 0.62] : [0.25, 0.85, 1]; for (const o of twin ? [-0.13, 0.13] : [0]) B.band(pts.map((p, i) => { const k = i / (n - 1), q = pts[Math.max(0, i - 1)], v = pts[Math.min(n - 1, i + 1)], dx = v[0] - q[0], dy = v[1] - q[1], l = hypot(dx, dy) || 1, [x, y] = S.world(p[0], p[1], 2.2); return [x + dy / l * o, y + dx / l * o, 2.2, w * k ** 0.7 * (i === n - 1 ? 0.25 : 1) * clamp(1 - (real - p[2]) / life + 0.15)] }), ...c, 1) }
  P.end(); B.end(); S.glass.update(dt)
  const sh = kept.still ? 0 : shake; S.camera.position.x = sh * sin(real * 71); S.camera.position.y = sh * cos(real * 83); S.camera.updateMatrixWorld(); const mood = S.back.material.uniforms.uMood.value, slow = real < slowTill; mood.w += ((slow ? 0.5 : 0) - mood.w) * Math.min(1, dt * 5); mood.x = 0.2; mood.y = 1; mood.z = 0.8; S.render()
}
function tick(raw, show = true) {
  raw = Math.min(raw, 0.05); real += raw; if (state === 'pause') { return } stop = Math.max(0, stop - raw); shake = Math.max(0, shake - raw * 0.9 - shake * raw * 6); const slow = real < slowTill; if (!slow && slowTill) { slowTill = 0; sound.slow(false) } const dt = raw * (stop > 0 ? 0.04 : slow ? 0.4 : real < hintTill ? 0.45 : state === 'ending' ? 0.4 : 1); t += dt
  if (state === 'title') hero(); director(dt); for (let i = jobs.length; i--;) if (jobs[i][0] <= t) jobs.splice(i, 1)[0][1](); let high = null
  for (const p of pieces) { if (p.gone) { p.free(); continue } p.step(dt); if (p.hero) { p.at.y += ((state === 'title' ? -0.35 : -12) - p.at.y) * Math.min(1, raw * 3); p.at.y += sin(real * 1.7) * 0.003; if (p.at.y < -8 && state !== 'title') { p.free(); continue } } if (p.whole && !p.boss && !p.hero && (!high || p.at.y > high.at.y)) high = p; if (!p.boss && !p.hero && p.at.y < FLOOR + (p.whole ? 0.2 : -1.4) && p.v.y < 0) { if (p.whole && run && state === 'play') { const r = run.miss(p.id); if (r.effects.includes('ouch')) { sound.bonk(p.at.x / S.wide); face.sore = 1; shake = 0.12; veil('#8a5cff', 0.5); pop('Bonk', p.at.x / S.half * S.width / 2 + S.width / 2, S.height - 150, true); buzz(40); lost() } } p.free() } else p.draw() }
  for (const p of [...pieces]) { if (!p.alive || p.gone) continue; if (p.snapAt && t > p.snapAt) { p.snapAt = 0; if (pieces.length < 17) snapOff(p) } if (p.drip && t < p.drip.till) leak(p, dt) }
  pieces = pieces.filter(p => p.alive); if (high && !strokes.size) face.look = [mix(face.look[0], high.at.x, 0.12), mix(face.look[1], high.at.y, 0.12)]; face.update(dt, real)
  for (const o of loose) { o.age += dt; if (o.what === 'embryo') { o.v.y += (1.5 - o.v.y) * dt * 2; o.v.x = sin(o.age * 2.2 + o.ph) * 0.9; o.q.setFromEuler(E1.set(0.2 * sin(o.age * 5), 0.5 * sin(o.age * 2.2), 0.4 * sin(o.age * 6.5))); o.body.u.uBend.value.set(0.16, 0, 0.1, o.age * 9 + 0.01) } else { o.v.y -= GRAVITY * 0.85 * dt; const w = o.spin.length(); o.q.premultiply(Q1.setFromAxisAngle(V1.copy(o.spin).divideScalar(w), w * dt)); if (o.what === 'larva') o.body.u.uBend.value.set(0.2, 0, 0, o.age * 14 + 0.01); if ((o.what === 'egg' || o.what === 'planet') && o.at.y < -4 && o.v.y < 0 && o.bounces < 2) { o.bounces++; o.v.y *= -0.82; o.v.x *= 0.7; sound.boing(o.at.x / S.wide) } if (o.catchable && abs(o.at.x) > S.wide - 0.1 && o.at.x * o.v.x > 0) o.v.x *= -0.8 } o.at.addScaledVector(o.v, dt); if (o.gone || o.at.y < FLOOR || o.at.y > 7) { o.body.free(); o.dead = true } else o.body.place(S.camera, o.at, o.q, o.r, [0, 0, 0]) } loose = loose.filter(o => !o.dead)
  for (const d of drops) { const f = Math.exp(-d.drag * dt); d.vx *= f; d.vy = d.vy * f - GRAVITY * dt * (d.drag > 1.7 ? 0.2 : 1); d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.age += dt } drops = drops.filter(d => d.age < d.life && d.y > -6); for (const s of bolts) { s.x += s.vx * dt; s.y += s.vy * dt; s.age += dt } bolts = bolts.filter(s => s.age < s.life); for (const c of clouds) { c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 1 - 1.5 * dt; c.age += dt } clouds = clouds.filter(c => c.age < c.life); for (const z of zaps) z.age += dt; while (zaps.length && zaps[0].age > 0.22) zaps.shift()
  strings = strings.filter(s => { s.age += dt; if (!s.a.alive || !s.b.alive) return false; if ((s.now ?? 0) < s.long && s.age < (s.keep ?? 1.2)) { if (s.hold) { V1.subVectors(s.b.at, s.a.at).multiplyScalar(s.hold * dt * 6); s.a.v.add(V1); s.b.v.sub(V1) } return true } for (const p of [s.a, s.b]) { const w = worldOf(p, s.c); drop(...w, p.v.x, p.v.y, 0, s.w * 1.3, s.colour ?? s.e.juice, s.e.L.glow, 0.5, 0.9) } if (s.colour && t > twang) { twang = t + 0.06; sound.matter('string', s.e.matter.way, 0.5, s.a.at.x / S.wide) } return false })
  for (const [id, s] of strokes) if (s.done && real - s.trail.at(-1)[2] > 0.16) strokes.delete(id); if (state === 'ending' && real > overAt) finish(); sound.band(state === 'play', clamp(wave / 12)); hud(); if (show) draw(raw)
}
// Resolution follows the phone: down at once when frames are late, up again only after a long calm.
let last = 0, slowFrames = 0, goodFrames = 0; const top = S.ratio, frame = now => { requestAnimationFrame(frame); const ms = now - last; last = now; if (document.hidden || ms > 400) return; if (ms > 21) { slowFrames++; goodFrames = 0 } else goodFrames++; if (slowFrames > 26 && S.ratio > 0.7) { S.ratio = Math.max(0.7, S.ratio * 0.84); S.fit(); slowFrames = 0 } if (goodFrames > 100) slowFrames = 0; if (goodFrames > 900 && S.ratio < top) { S.ratio = Math.min(top, S.ratio * 1.12); S.fit(); goodFrames = 0 } tick(ms / 1000) }
if (!query.has('step')) requestAnimationFrame(frame); addEventListener('resize', () => S.fit()); document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') hold() })

// ---------------------------------------------------------------- pages
function hold() { if (state !== 'play') return; state = 'pause'; $('pause').hidden = false; sound.band(false) }
/** A picture of a kind, open: the real thing, cut where it looks best. */
const pictures = new Map(); function figure(id) {
  const f = document.createElement('figure'), k = KIND[id], c = document.createElement('canvas'); c.className = 'pic'; c.width = c.height = 192; f.append(c, k.name); picture(id).then(p => p && c.getContext('2d').drawImage(p, 0, 0)); return f }
function picture(id) {
  if (pictures.has(id)) return pictures.get(id); const e = kinds[id], k = e.k, p = growKind(k, 300).then(() => { const up = e.up, a = [0, 1, 0].map((v, i) => v), s = ACROSS.has(id) ? up.map(v => -v) : (() => { const n = [up[1] * 0.2 - up[2] * 0.9, up[2] * 0.3 - up[0] * 0.2, up[0] * 0.9 - up[1] * 0.3], l = hypot(...n); return n.map(v => v / l) })(); return ask(k, { op: 'slice', cuts: [[...s, 0]], detail: 0.16 }, { rank: 200 }).then(d => { if (!d.mesh) return null; const g = geometryOf(d.mesh), out = S.picture((sc, cam) => { const b = new Body(sc), q = new THREE.Quaternion().setFromUnitVectors(V1.set(-s[0], -s[1], -s[2]), V2.set(-0.12, 0.34, 1).normalize()); if (!ACROSS.has(id)) { const u = new THREE.Vector3(...up).applyQuaternion(q); q.premultiply(Q1.setFromAxisAngle(V2.set(-0.12, 0.34, 1).normalize(), Math.atan2(u.x, u.y) + 0.16)) } b.show(g); b.place(cam, V1.set(0, -0.03, 0), q, 0.98, [0, 0, 0]) }); g.free(); return out }) }); pictures.set(id, p); return p }
function book() { $('book').hidden = false; $('leaves').replaceChildren(...[...CAST, BOMB].map(k => { const seen = kept.seen.includes(k.id) || (k === BOMB && kept.met.includes(k.id)), f = document.createElement('figure'), c = document.createElement('canvas'), b = document.createElement('b'), s = document.createElement('span'); c.className = 'pic'; c.width = c.height = 192; f.className = seen ? '' : 'no'; b.textContent = seen ? k.name : '?'; s.textContent = seen ? k.note : 'Not yet opened'; f.append(c, b, s); if (seen) picture(k.id).then(p => p && c.getContext('2d').drawImage(p, 0, 0)); return f })) }
const count = () => { $('found').textContent = `${kept.seen.filter(id => id !== BOMB.id).length} / ${CAST.length}` }, press = (id, f) => $(id).addEventListener('click', () => { sound.start(); sound.tap(); f() }), marks = () => { for (const id of ['sound', 'sound2']) $(id).setAttribute('aria-pressed', kept.sound); $('sound').querySelector('.w').style.opacity = kept.sound ? 1 : 0; $('still').setAttribute('aria-pressed', kept.still) }
press('go', () => begin('harvest')); press('daily', () => begin('today')); press('calm', () => begin('daydream')); press('again', () => begin(run?.mode ?? 'harvest')); press('home', home); press('quit', () => { state = 'play'; $('pause').hidden = true; finish() }); press('on', () => { state = 'play'; $('pause').hidden = true }); press('hold', hold); press('shelf', book); press('shut', () => { $('book').hidden = true })
for (const id of ['sound', 'sound2']) press(id, () => { kept.sound = !kept.sound; sound.set(kept.sound); keep(); marks() }); press('still', () => { kept.still = !kept.still; keep(); marks() })
press('share', async () => { const text = `Pith & Fury, ${today()}: ${run.score.toLocaleString('en-GB')} points, ${run.fruits} fruit, chain of ${run.best}. Same sneeze for everyone:`, url = location.href.split('?')[0]; try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); $('share').textContent = 'Copied' } } catch { /* they changed their mind */ } })
addEventListener('keydown', e => { if (e.key === 'Escape') state === 'play' ? hold() : state === 'pause' && $('on').click() }); count(); marks()

globalThis.pith = { S, kinds, stock, hands, tick, draw, face, move, strokes, took, tooks, kept, get pieces() { return pieces }, get loose() { return loose }, get run() { return run }, get state() { return state }, get wave() { return wave }, get t() { return t }, get boss() { return boss }, get plan() { return plan }, begin, launch, slice, callBoss, setWave: n => { wave = n - 1; plan = null; waveAt = t } }
