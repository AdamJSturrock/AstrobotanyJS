// Draws what plants let go: spores, pollen, seeds, embers, bubbles, slime. One draw call for a whole forest.
//   scene.add(createEffects(plant))            // a plant, a field, a PlantLOD, a group, or an array of them
// The particles keep no state: where each one is follows from the time, its seed and a few numbers per plant, worked out in the
// vertex shader (the law is flightOf() below, on numbers, for tests). What a plant does (when it puffs, how full it is) comes from
// the same simulation a game server runs, src/fx/sim.js. Nothing on screen flashes faster than about once a second.
import * as THREE from 'three/webgpu'
import { abs, atan, attribute, cameraPosition, cameraViewMatrix, cos, cross, exp, float, floor, Fn, fract, If, int, ivec2, mix, mrt, normalize, positionGeometry, property, select, sin, smoothstep, texture, textureLoad, uniform, uniformArray, varyingProperty, vec2, vec3, vec4 } from 'three/tsl'
import { rootless, senses, season } from '../motion.js'
import { wire } from '../features.js'
import { emittersOf } from '../fx/anatomy.js'
import { KINDS, landing, LAYERS, settled, SHAPE, thrown, unitOf } from '../fx/kinds.js'
import { releaseOf } from '../fx/releases.js'
import { BREEZE, createReleases, CURRENT, envOf, HANG, settling, STILL } from '../fx/sim.js'
import { detailTexture } from './detail.js'
import { clock, world } from './material.js'

/** How many plants near the camera may release at once, and how many particles each has. */
export const EFFECT_LEVELS = { low: { plants: 14, each: 56 }, medium: { plants: 28, each: 120 }, high: { plants: 48, each: 220 }, ultra: { plants: 80, each: 360 } }
const COLS = 10, PER = 24 // texels per plant; numbers per particle
/** How much bigger than its body a shape's square is, for the halo round it. */
const HALO = [1, 3.4, 1, 1, 1, 1.2, 1.05, 3, 3, 1, 1, 1.1, 1, 1.2, 1]
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

// ---- What a mesh is made of, for anatomy.js
const datas = new WeakMap()
/** Mesh data back from a plant's geometry (createPlant and createField do not keep it). */
function dataOf(mesh) {
  const g = mesh.geometry, q = mesh.userData.plant; if (datas.has(g)) return datas.get(g)
  const n = g.attributes.position.count, pull = name => { const a = g.attributes[name]; if (!a) return null; if (!a.isInterleavedBufferAttribute) return a.array; const { array, stride } = a.data, o = new array.constructor(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) o[i * 4 + k] = array[i * stride + a.offset + k]; return o }
  const d = { count: n, position: g.attributes.position.array, normal: g.attributes.normal.array, index: g.index.array, genome: q.genome, height: q.height, reach: q.reach, box: q.box, water: !!q.water, min: q.lo, max: q.hi, ...Object.fromEntries(['ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise'].map(k => [k, pull(k)])) }
  datas.set(g, d); return d
}
const kindsOf = new WeakMap()
/** One species' part of the work: its releases, its points, and a block of particles to stamp out for each of its plants. */
function speciesOf(mesh, each, given = null) { // given: { releases, emitters } from somebody else, such as a fire (src/three/afflict.js)
  const g = mesh.geometry, old = given ? given.built : kindsOf.get(g); if (old?.each === each) return old
  const q = mesh.userData.plant, releases = given?.releases ?? releaseOf(q.genome), s = { each, releases, height: q.height, emitters: [], block: null, used: 0 }; if (given) given.built = s; else kindsOf.set(g, s); if (!releases.length) return s
  const d = dataOf(mesh); s.emitters = given?.emitters ?? emittersOf(d, releases); const block = new Float32Array(each * PER), total = releases.reduce((a, r) => a + r.amount, 0), pearl = i => (i * 0.61803398875 + 0.137) % 1; let at = 0
  releases.forEach((r, slot) => {
    const points = s.emitters.filter(e => e.slot === slot); if (!points.length) return
    const room = Math.floor(each * Math.min(1, 0.45 + 0.6 * total) * r.amount / total), K = KINDS[r.kind]
    for (const L of K.layers) {
      // Big soft things need fewer; a drop needs one per place it hangs from.
      const n = L.shape === SHAPE.charge ? Math.min(points.length, 8) : L.shape === SHAPE.drip ? Math.min(points.length, Math.ceil(room * 0.5), 20) : Math.max(1, Math.round(room * L.share * (L.shape === SHAPE.haze || L.shape === SHAPE.smoke ? Math.min(1, 190 / Math.max(1, room * L.share)) : 1))), kept = given ? 0 : Math.round(n * L.burst), gust = r.when === 'gust' ? 1 : 0
      for (let i = 0; i < n && at < each; i++, at++) {
        const e = points[i % points.length], burst = i < kept, order = burst ? i / kept : (i - kept) / (n - kept), j = at * PER, v = e.v, tint = r.foul ? [0.45, 0.5, 0.12, 0.75] : L.tint, c = e.color
        // The colour of the part it left, made light enough to see in the air, with the kind's own tint.
        const top = Math.max(c[0], c[1], c[2], 0.02), lift = L.shape === SHAPE.crumb ? 0.5 : Math.min(3.2, 0.75 / top), k = tint?.[3] ?? 0
        block.set([...e.p, L.id, ...e.dir, e.r, ...c.map((x, a) => Math.min(1, x * lift) * (1 - k) + (tint?.[a] ?? 0) * k), order, pearl(at * 7 + i), 0, slot, (burst ? 1 : 0) + gust * 2, d.bind[v * 4] / 65535, d.bind[v * 4 + 1] / 65535, d.bind[v * 4 + 2] / 65535 * d.reach, d.skin[v * 4 + 3] / 255, d.bind[v * 4 + 3] / 65535, ...(given ? [e.patch, e.channel, 0] : e.to ?? e.p)], j)
      }
    }
  })
  s.used = at; s.block = block; return s
}

// ---- The law, on the graphics card. flightOf() is the same on numbers: change both together.
const swayAt = (p, E, phase, T, H, water) => { // sway() of src/motion.js without the arms' search, at any moment
  const dx = cos(world.direction), dz = sin(world.direction), w = water, air = float(1).sub(w), travel = p.x.mul(dx).add(p.z.mul(dz)).mul(0.35)
  const surge = (t, ph) => w.mul(sin(t.mul(1.15).sub(travel).add(ph)).mul(0.75).add(sin(t.mul(0.47).sub(travel.mul(0.6)).add(ph.mul(2))).mul(0.35))).add(air.mul(sin(t.mul(1.5).sub(travel.mul(2)).add(ph)).mul(0.34).add(0.42).add(sin(t.mul(3.7).sub(travel.mul(3)).add(ph.mul(3))).mul(0.16))))
  const stem = E.x.mul(E.x).mul(H).mul(w.mul(0.055).add(air.mul(0.022))).mul(world.strength), s0 = surge(T, E.y.mul(2)).mul(stem), side = sin(T.mul(0.9).add(E.y.mul(6.283))).mul(stem).mul(0.35)
  const a = E.z.mul(E.w.max(1e-4).pow(1.35)).mul(world.strength).mul(w.add(air.mul(0.5))), ph = phase.mul(6.283), rate = w.mul(1.5).add(air.mul(2.6)), s1 = surge(T.sub(E.w.mul(w.mul(0.9).add(0.25))), phase.mul(1.2)).mul(0.6), whip = sin(T.mul(rate).sub(E.w.mul(4.6)).add(ph)).mul(0.34), lift = cos(T.mul(rate).mul(0.73).sub(E.w.mul(3.8)).add(ph.mul(1.7))).mul(0.26)
  return vec3(dx.mul(s0).sub(dz.mul(side)).add(a.mul(dx.mul(s1).sub(dz.mul(whip)))), a.mul(lift), dz.mul(s0).add(dx.mul(side)).add(a.mul(dz.mul(s1).add(dx.mul(whip)))))
}
const spun = (q, v) => v.add(cross(q.xyz, cross(q.xyz, v).add(v.mul(q.w))).mul(2))
const about = (v, k, a) => { const c = cos(a), s = sin(a); return v.mul(c).add(cross(k, v).mul(s)).add(k.mul(k.dot(v)).mul(float(1).sub(c))) }

function particleMaterial(state, U, gate = null) {
  const m = new THREE.MeshLambertNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), table = uniformArray(LAYERS.flatMap(L => [new THREE.Vector4(L.shape, L.size, L.grow, L.life), new THREE.Vector4(L.fall, L.drag, L.speed, L.spread), new THREE.Vector4(L.swirl, L.wind, L.alpha, L.glow), new THREE.Vector4(L.rest, HALO[L.shape], 0, 0)]), 'vec4')
  const vA = varyingProperty('vec4', 'fxA_'), vB = varyingProperty('vec4', 'fxB_'), vC = varyingProperty('vec4', 'fxC_'), vN = varyingProperty('vec3', 'fxN_') // uv, shape, seed | colour, alpha | age 0..1, glow, landed, stretch
  m.positionNode = Fn(() => {
    const A = attribute('fxA', 'vec4'), B = attribute('fxB', 'vec4'), C = attribute('fxC', 'vec4'), D = attribute('fxD', 'vec4'), E = attribute('fxE', 'vec4'), F = attribute('fxF', 'vec4'), corner = positionGeometry.xy
    const row = int(D.y.add(0.5)), S = i => textureLoad(state, ivec2(i, row)), S0 = S(0).toVar(), quat = S(1).toVar(), S2 = S(2).toVar(), S3 = S(3).toVar(), S8 = S(8).toVar(), li = int(A.w.add(0.5)).mul(4), L0 = table.element(li).toVar(), L1 = table.element(li.add(1)).toVar(), L2 = table.element(li.add(2)).toVar(), L3 = table.element(li.add(3)).toVar()
    const t = world.time, u = S2.x, floorY = S2.y, water = S2.z, H = S2.w, shape = L0.x, is = k => abs(shape.sub(k)).lessThan(0.5), slot = D.z
    const level = gate ? gate(F.y, S(9).x, F.z) : select(slot.lessThan(0.5), S3.x, select(slot.lessThan(1.5), S3.y, S3.z)), gusty = D.w.greaterThan(1.5), burst = fract(D.w.mul(0.5)).greaterThan(0.25)
    const seed = fract(D.x.add(D.y.mul(0.7548777))).toVar(), s2 = fract(seed.mul(17.31).add(0.21)), s3 = fract(seed.mul(41.7).add(0.63)), life = L0.w.mul(s2.mul(0.5).add(0.75)).toVar()
    // When it left: a burst has a moment, the rest come round and round, each a little different every time.
    const b = select(seed.lessThan(0.5), S(4), S(5)), turnN = t.div(life).add(seed.mul(31.7)), key = select(burst, b.x, floor(turnN)).toVar()
    const tau = select(burst, t.sub(b.x).sub(float(1).sub(s3).mul(0.8)), fract(turnN).mul(life)).toVar(), h = fract(sin(vec4(1.0, 2.13, 3.71, 5.17).mul(seed.mul(91.7).add(fract(key.mul(0.13731)).mul(57.3))).add(vec4(0.3, 1.7, 4.1, 2.9))).mul(4375.85)).toVar()
    const t0 = t.sub(tau), gust = sin(t0.mul(0.9).add(sin(t0.mul(0.37)).mul(1.7)).sub(S0.x.mul(0.35)).sub(S0.z.mul(0.21))).mul(0.5).add(0.5)
    const seenLevel = select(burst, select(abs(b.z.sub(slot)).lessThan(0.5), b.y, 0).mul(select(tau.greaterThan(0).and(tau.lessThan(life)), 1, 0)), level.mul(select(gusty, smoothstep(h.w.mul(0.8), h.w.mul(0.8).add(0.12), gust), float(1))))
    const isCharge = is(SHAPE.charge), show = select(isCharge, S8.y.mul(level.mul(3).min(1)), smoothstep(C.w, C.w.add(0.07), seenLevel.mul(1.07))).mul(S8.x).toVar()
    // Where it left from: the spot on the body, swaying (and wandering) as it did then. What hangs on follows it now.
    const holds = is(SHAPE.arc).or(isCharge).or(is(SHAPE.drip)), tA = select(holds, t, t0).toVar(), jitter = h.xyz.sub(0.5).mul(B.w).mul(1.4).mul(select(holds, 0, 1)), local = A.xyz.add(swayAt(A.xyz, E, F.x, tA, H, water)).toVar(), push = local.sub(A.xyz).toVar()
    const S6 = S(6).toVar(), S7 = S(7).toVar(), own = S8.z, moves = S6.x.add(S6.y).add(S6.z).add(S6.w).greaterThan(0), dirL = B.xyz.toVar()
    If(moves, () => { // wander() and carry() of src/motion.js
      const r = S7.w.max(1e-6), rolls = S6.z.greaterThan(0), late = tA.sub(E.w.mul(select(rolls, 0.16, 1.1))), W = (k, j = 1) => sin(late.mul(k).add(own.mul(j))), Q = r.mul(S6.y.mul(6).add(3)), d = S6.z.mul(r).mul(0.9).mul(late.add(sin(late.mul(0.8).add(own)).mul(0.6))), f = d.div(Q).add(own), a = late.mul(0.11).add(own)
      const o = select(rolls, vec3(Q.mul(sin(f).sub(sin(own))), r.mul(0.16).mul(abs(sin(d.div(r).mul(0.9)))), Q.mul(cos(f).sub(cos(own)))), vec3(S6.y.mul(r).mul(W(0.19).mul(0.9).add(W(0.43, 2).mul(0.4))), S6.x.mul(r).mul(W(0.55).mul(0.2).add(W(1.3, 2).mul(0.07))), S6.y.mul(r).mul(W(0.16, 1.3).mul(0.9).add(W(0.37).mul(0.35)))))
      const axis = select(rolls, vec3(sin(f).negate(), 0, cos(f).negate()), vec3(cos(a), 0, sin(a))), angle = select(rolls, d.div(r), S6.x.mul(0.2).mul(W(0.47))), yaw = S6.w.mul(2.4).mul(tA.sub(E.w.mul(0.35))), both = v => about(about(v, vec3(0, 1, 0), yaw), axis, angle)
      local.assign(S7.xyz.add(both(local.sub(S7.xyz))).add(o.mul(vec3(world.free, 1, world.free)))); dirL.assign(both(dirL))
    })
    const start = S0.xyz.add(spun(quat, local.add(jitter).mul(S0.w))).toVar(), out = spun(quat, dirL), size = L0.y.mul(u).mul(U.size).mul(h.w.mul(h.w).mul(0.9).add(0.7)).toVar()

    // The flight: exact for a thing the air slows, so it can be asked for at any moment (thrown(), settled() and landing() of kinds.js).
    const fall = select(L1.x.greaterThan(0), L1.x.mul(U.gravity).add(float(1).sub(water).mul(U.rain).mul(0.55)).mul(select(water.greaterThan(0.5), 0.3, 1)), L1.x.mul(U.gravity.sqrt()).add(float(1).sub(water).mul(U.rain).mul(0.12))).mul(u).toVar()
    const drag = L1.y.max(0.01), v = normalize(out.add(h.xyz.sub(0.5).mul(2).mul(L1.w)).add(vec3(0, 1e-4, 0))).mul(L1.z.mul(u).mul(select(burst, s3.mul(s3).mul(1.1).add(0.12), s3.mul(0.8).add(0.55)))).mul(select(burst.and(L1.z.lessThan(1)), 3.2, 1)).toVar(), drop = start.y.sub(floorY).max(0), a = v.y.add(fall).div(drag).toVar(), land = select(fall.greaterThan(1e-6), drop.add(a).div(fall.max(1e-6)).max(0), 1e5).toVar()
    for (let i = 0; i < 3; i++) land.assign(select(fall.greaterThan(1e-6), drop.add(a.mul(float(1).sub(exp(drag.mul(land.min(60)).negate())))).div(fall.max(1e-6)).max(0), 1e5))
    const flown = tau.max(0).min(land).toVar(), slow = float(1).sub(exp(drag.mul(flown).negate())), wind = U.wind.mul(L2.y).mul(u).mul(mix(BREEZE, CURRENT, water)).mul(s3.mul(0.6).add(0.7))
    const P = start.add(v.mul(slow.div(drag))).add(vec3(wind.x, 0, wind.z).mul(flown.sub(slow.div(drag)))).toVar(); P.y.assign(start.y.add(a.mul(slow)).sub(fall.mul(flown)))
    const eddy = L2.x.mul(u).mul(flown.div(2.5).min(1)), w1 = seed.mul(40).add(flown.mul(0.83)), w2 = s2.mul(30).add(flown.mul(0.61))
    P.addAssign(vec3(sin(w1).add(sin(w2.mul(1.9)).mul(0.5)), sin(w1.mul(1.31).add(1)).mul(0.6).mul(float(1).sub(smoothstep(land.mul(0.5), land, flown))), cos(w2).add(cos(w1.mul(1.7)).mul(0.5))).mul(eddy))
    const down = smoothstep(land, land.add(0.2), tau).toVar(), age = tau.div(life).clamp(0, 1).toVar()
    const fade = smoothstep(0, 0.05, age).mul(select(L3.x.greaterThan(0), float(1).sub(smoothstep(land.add(L3.x.mul(0.2)), land.add(L3.x), tau)), float(1).sub(smoothstep(land.mul(0.85), land, tau)))).mul(float(1).sub(smoothstep(0.72, 1, age))).toVar()
    size.mulAssign(mix(1, L0.z, float(1).sub(float(1).sub(age).pow(2))))

    // How it is turned: most face the eye; a petal tumbles, a key spins, a drop hangs, an ember streaks, an arc joins two tips.
    const right = vec3(cameraViewMatrix[0].x, cameraViewMatrix[1].x, cameraViewMatrix[2].x), upward = vec3(cameraViewMatrix[0].y, cameraViewMatrix[1].y, cameraViewMatrix[2].y), eye = cameraPosition.sub(P), far = eye.length().max(1e-4), ray = eye.div(far)
    const X = right.toVar(), Y = upward.toVar(), stretch = float(1).toVar(), flat = float(0).toVar(), bright = float(1).toVar()
    If(is(SHAPE.petal), () => { const s = seed.mul(6.283), roll = flown.mul(s2.mul(1.6).add(1.1)).add(s), dive = sin(flown.mul(1.7).add(s)).mul(0.7), tip = mix(roll, floor(roll.div(3.1416).add(0.5)).mul(3.1416), down); X.assign(vec3(cos(s), 0, sin(s))); const side = vec3(sin(s).negate(), 0, cos(s)); Y.assign(side.mul(cos(tip)).add(vec3(0, 1, 0).mul(sin(tip)))); X.assign(normalize(X.add(vec3(0, dive.mul(float(1).sub(down)), 0)))); flat.assign(1) })
    If(is(SHAPE.wing), () => { const th = flown.mul(s2.mul(3).add(7)).add(seed.mul(6.283)), lean = mix(0.32, 0, down); X.assign(vec3(cos(th), lean, sin(th)).normalize()); Y.assign(normalize(vec3(sin(th).negate(), 0.25, cos(th)))); flat.assign(1) })
    If(is(SHAPE.ember), () => { const go = v.mul(exp(drag.mul(flown).negate())).add(vec3(wind.x, fall.negate(), wind.z)), g = go.sub(ray.mul(go.dot(ray))); Y.assign(normalize(g.add(vec3(0, 1e-4, 0)))); X.assign(normalize(cross(Y, ray))); stretch.assign(go.length().div(u).mul(0.55).add(1).min(2.6)); bright.assign(sin(flown.mul(5).add(seed.mul(40))).mul(0.15).add(0.85)) })
    if (gate) If(is(SHAPE.flame), () => { const g = vec3(wind.x.mul(0.35), u, wind.z.mul(0.35)), f = g.sub(ray.mul(g.dot(ray))); Y.assign(normalize(f.add(vec3(0, 1e-4, 0)))); X.assign(normalize(cross(Y, ray))); stretch.assign(s2.mul(0.5).add(1.45)) })
    If(is(SHAPE.glint), () => { bright.assign(sin(flown.mul(s2.mul(1.6).add(1.4)).add(seed.mul(40))).mul(0.5).add(0.5).pow(6).mul(0.9).add(0.1)) })
    const quad = corner.mul(L3.y).toVar(), at = P.toVar(), uv = corner.mul(L3.y).toVar()
    // Too small to see, it would sparkle: hold it at a pixel or so and thin it out instead. And nothing fills the eye.
    const least = far.mul(U.pixel).mul(0.8), held = size.max(least), thin = size.div(held).pow(1.5), near = smoothstep(size.mul(1.2), size.mul(4), far)
    size.assign(held)
    at.addAssign(X.mul(quad.x).mul(size).add(Y.mul(quad.y).mul(size).mul(stretch)))
    at.y.assign(select(flat.greaterThan(0.5).and(down.greaterThan(0.01)), at.y.max(floorY.add(size.mul(0.08).add(corner.x.mul(corner.x).mul(size).mul(0.18)))), at.y))
    If(flat.greaterThan(0.5), () => { at.addAssign(cross(X, Y).mul(corner.y.mul(corner.y).sub(0.3).mul(size).mul(0.35).mul(float(1).sub(down.mul(0.6))))) }) // a petal is a curl, not a card
    If(is(SHAPE.drip), () => { // swells on a neck, lets go, falls, spreads where it lands
      const hang = life.mul(HANG), x = tau.div(hang).min(1), loose = tau.sub(hang).max(0), g = U.gravity.mul(4.9), fell = g.mul(loose).mul(loose), hits = drop.div(g.max(0.01)).sqrt(), hit = smoothstep(hits, hits.add(0.1), loose), neck = size.mul(1.3).add(u.mul(0.3).mul(x.pow(4))), long = mix(neck, size.mul(2.2), smoothstep(0, 0.12, loose)).toVar(), S = size.mul(x.mul(0.75).add(0.25)), tipY = start.y.sub(neck).sub(fell).max(floorY.add(S.mul(0.1)))
      const across = normalize(vec3(ray.z, 0, ray.x.negate()).add(vec3(1e-4, 0, 0))), p = vec3(start.x, tipY, start.z).add(across.mul(corner.x).mul(S).mul(1.2)).add(vec3(0, 1, 0).mul(mix(S.mul(-1.2), long.add(S.mul(0.2)), corner.y.mul(0.5).add(0.5))))
      const spread = S.mul(hit.mul(1.5).add(0.6)), splat = vec3(start.x, floorY.add(S.mul(0.12)), start.z).add(vec3(corner.x, 0, corner.y).mul(spread))
      at.assign(select(hit.greaterThan(0.01), splat, p)); uv.assign(select(hit.greaterThan(0.01), corner, vec2(corner.x.mul(1.2), mix(-1.2, long.div(S).add(0.2), corner.y.mul(0.5).add(0.5))))); stretch.assign(long.div(S)); down.assign(hit)
      fade.assign(smoothstep(0, 0.08, age).mul(float(1).sub(smoothstep(hits.add(L3.x.mul(0.25)), hits.add(L3.x), loose))))
    })
    If(is(SHAPE.arc), () => { const to = S0.xyz.add(spun(quat, F.yzw.add(push).mul(S0.w))), way = to.sub(start), long = way.length().max(1e-4), Y0 = way.div(long), X0 = normalize(cross(Y0, ray).add(vec3(1e-5, 0, 0))), x = tau.div(0.5); at.assign(start.add(way.mul(corner.y.mul(0.5).add(0.5))).add(X0.mul(corner.x).mul(long).mul(0.3))); uv.assign(corner); fade.assign(smoothstep(0, 0.25, x).mul(float(1).sub(smoothstep(0.3, 1, x)))) })

    // Lying down, it sits on the ground, not half in it. Smoke thins out where it meets the ground: vN.x is how clear of it a corner is.
    If(is(SHAPE.fluff).or(is(SHAPE.egg)).or(is(SHAPE.crumb)), () => { at.y.addAssign(floorY.add(size.mul(0.9)).sub(P.y).max(0)) })
    const alpha = show.mul(fade).mul(L2.z).mul(U.opacity).mul(select(isCharge, sin(t.mul(1.3).add(seed.mul(9))).mul(0.15).add(0.85), select(is(SHAPE.arc), float(1), thin.mul(near)))).toVar()
    vA.assign(vec4(uv, shape, seed)); vB.assign(vec4(C.xyz, alpha)); vC.assign(vec4(age, L2.w.mul(bright), down, stretch)); vN.assign(select(is(SHAPE.smoke), vec3(at.y.sub(floorY).div(size.max(1e-5)), 0, 0), cameraViewMatrix.mul(vec4(normalize(cross(X, Y)), 0)).xyz))
    return select(alpha.lessThan(0.002), vec3(0, -1e5, 0), at) // nothing to see: folded away, no pixels
  })()

  // The pictures, drawn from sums: no image files.
  const vLight = property('vec3', 'fxLight'), vNormal = property('vec3', 'fxNormal')
  const look = Fn(() => {
    const p = vA.xy, shape = vA.z, seed = vA.w, base = vB.xyz, r = p.length(), age = vC.x, down = vC.z, t = world.time, is = k => abs(shape.sub(k)).lessThan(0.5)
    const col = base.toVar(), a = float(0).toVar(), light = base.mul(vC.y).toVar(), N = vec3(p.x, p.y, float(1).sub(r.mul(r)).max(0.04).sqrt()).toVar(), soft = float(1).sub(smoothstep(0.86, 1, r))
    const kinds = If(is(SHAPE.mote), () => { a.assign(exp(r.mul(r).mul(-2.2)).mul(0.95).add(exp(r.mul(r).mul(-0.6)).mul(0.13).mul(vC.y)).mul(float(1).sub(smoothstep(2.4, 3.3, r))).min(1)); light.assign(mix(base, vec3(1), exp(r.mul(r).mul(-3)).mul(0.5)).mul(vC.y).mul(1.8)) })
      .ElseIf(is(SHAPE.smoke), () => {
        const turn = seed.mul(6.283).add(age.mul(seed.sub(0.5)).mul(1.6)), c = cos(turn), sn = sin(turn), q = vec2(p.x.mul(c).sub(p.y.mul(sn)), p.x.mul(sn).add(p.y.mul(c))).mul(0.17).add(vec2(seed.mul(7.3), seed.mul(3.1).add(age.mul(0.05)))), n = vec2(texture(detailTexture(), q).x, texture(detailTexture(), q.mul(2.7).add(0.37)).x), lump = n.x.mul(0.65).add(n.y.mul(0.35))
        const body = float(1).sub(r.mul(r)).max(0); a.assign(smoothstep(0.2, 0.95, body.mul(lump.sub(0.18).mul(2.6))).mul(body).mul(smoothstep(0, 0.9, vN.x))); N.assign(vec3(p.x.mul(0.8).add(n.x.sub(0.5)), p.y.mul(0.7).add(0.25).add(n.y.sub(0.5).mul(0.6)), 0.7)); light.assign(base.mul(vC.y))
      })
    if (gate) kinds.ElseIf(is(SHAPE.flame), () => { // a tongue: round below, torn to threads above, whitest low in its middle
        const y = p.y.mul(0.5).add(0.5), lick = texture(detailTexture(), vec2(p.x.mul(0.16).add(seed.mul(7.1)), p.y.mul(0.13).sub(t.mul(0.34)).add(seed.mul(3.7)))).x, fine = texture(detailTexture(), vec2(p.x.mul(0.4).add(seed.mul(2.3)), p.y.mul(0.27).sub(t.mul(0.55)))).x, x = p.x.add(lick.sub(0.5).mul(y.add(0.12)).mul(2.1))
        const w = y.mul(2.6).min(1).pow(0.7).mul(float(1).sub(y).max(0).pow(0.9)).mul(1.1).add(0.02), body = float(1).sub(abs(x).div(w)).max(0), dense = body.mul(1.5).sub(fine.sub(0.22).mul(y.mul(1.9).add(0.6))).sub(age.mul(0.5)).clamp(0, 1).mul(smoothstep(0, 0.4, y)).toVar()
        a.assign(smoothstep(0.02, 0.55, dense).mul(0.92)); const heat = dense.mul(float(1.25).sub(y.mul(0.75))).mul(float(1).sub(age.mul(0.4))); light.assign(mix(mix(vec3(0.42, 0.028, 0.004), vec3(1, 0.24, 0.025), smoothstep(0.08, 0.45, heat)), vec3(1, 0.7, 0.24), smoothstep(0.5, 1, heat)).mul(heat.mul(1.6).add(0.75))); col.assign(vec3(0))
      })
    kinds.ElseIf(is(SHAPE.petal), () => { const y = p.y.mul(0.5).add(0.5), w = sin(y.pow(0.75).mul(3.0)).mul(0.78).sub(smoothstep(0.9, 1, y).mul(smoothstep(0.35, 0, abs(p.x))).mul(0.25)), x = p.x.div(w.max(0.02)); a.assign(float(1).sub(smoothstep(0.86, 1, abs(x))).mul(smoothstep(0, 0.04, y))); const vein = sin(x.mul(9)).mul(0.06); col.assign(mix(base.mul(0.62), base.mul(1.15).add(0.08), y).mul(vein.add(0.97))); N.assign(vN); light.assign(col.mul(vC.y.add(0.1))) })
      .ElseIf(is(SHAPE.wing), () => { // a key: a heavy seed at one end, one veined blade
        const x = p.x.mul(0.5).add(0.5), w = smoothstep(0.02, 0.35, x).mul(float(1).sub(smoothstep(0.78, 1, x))).mul(0.42).add(0.05), y = p.y.sub(x.mul(0.28).sub(0.1)), blade = float(1).sub(smoothstep(w.mul(0.86), w, abs(y))).mul(smoothstep(0, 0.05, x)), nut = float(1).sub(smoothstep(0.75, 1, p.sub(vec2(-0.76, -0.1)).div(vec2(0.22, 0.17)).length())), vein = smoothstep(0.55, 1, sin(y.mul(46).add(x.mul(9)))).mul(0.22)
        a.assign(blade.mul(0.8).add(nut).min(1)); col.assign(mix(base.mul(float(1.1).sub(vein)), base.mul(0.3), nut)); N.assign(vN); light.assign(col.mul(vC.y.add(0.08)).add(base.mul(nut).mul(0.5)))
      })
      .ElseIf(is(SHAPE.fluff), () => { // a parachute: hairs from one point, a seed hung under it
        const c = p.sub(vec2(0, -0.12)), q = c.length(), th = atan(c.x, c.y), wide = float(1.25).add(seed.mul(0.35)), k = th.div(wide), ray = th.mul(11).add(seed.mul(20)), hair = float(1).sub(smoothstep(0.02, 0.05, abs(fract(ray).sub(0.5)).mul(q).div(11 / 6.283 * 1.6))), span = float(1).sub(smoothstep(0.9, 1, abs(k))), tuft = smoothstep(0.62, 0.86, q).mul(float(1).sub(smoothstep(0.86, 1.02, q)))
        const thread = float(1).sub(smoothstep(0.012, 0.035, abs(p.x))).mul(smoothstep(-0.8, -0.74, p.y)).mul(float(1).sub(smoothstep(-0.14, -0.1, p.y))), nut = float(1).sub(smoothstep(0.7, 1, p.sub(vec2(0, -0.82)).div(vec2(0.055, 0.15)).length()))
        const plume = span.mul(hair.mul(0.62).mul(float(1).sub(smoothstep(0.8, 1, q))).add(tuft.mul(0.32)).add(float(1).sub(smoothstep(0.2, 1, q)).mul(0.1))); a.assign(plume.add(thread.mul(0.7)).add(nut).min(1)); col.assign(mix(base.add(0.12), base.mul(0.25), nut.max(thread.mul(0.4)))); N.assign(vec3(p.x.mul(0.4), 0.5, 0.7)); light.assign(col.mul(vC.y))
      })
      .ElseIf(is(SHAPE.drip), () => {
        const long = vC.w, y = p.y, bead = p.div(vec2(1, 1)).length(), neck = mix(float(0.16), float(0.85), smoothstep(1.5, 0.3, y).pow(2)).mul(float(1).add(smoothstep(long.sub(0.8), long, y).mul(1.6))), body = select(y.lessThan(0.25), float(1).sub(smoothstep(0.86, 1, bead)), float(1).sub(smoothstep(0.7, 1, abs(p.x).div(neck)))).mul(float(1).sub(smoothstep(long, long.add(0.15), y)))
        const across = select(y.lessThan(0.25), p.x, p.x.div(neck)).clamp(-1, 1), shine = exp(p.sub(vec2(-0.32, 0.3)).dot(p.sub(vec2(-0.32, 0.3))).mul(-22)), splat = float(1).sub(smoothstep(0.7, 1, r.add(sin(atan(p.y, p.x).mul(5).add(seed.mul(20))).mul(0.1))))
        a.assign(select(down.greaterThan(0.01), splat, body).mul(0.92)); N.assign(select(down.greaterThan(0.01), vec3(p.x.mul(0.5), 0.8, 0.5), vec3(across.mul(0.9), select(y.lessThan(0.25), y.mul(0.8), float(0.1)), float(1).sub(across.mul(across)).max(0.05).sqrt()))); col.assign(mix(base.mul(1.15), base.mul(0.55), across.abs().mul(0.7))); light.assign(base.mul(vC.y).mul(float(1.1).sub(across.abs().mul(0.6))).add(vec3(shine.mul(0.9).mul(float(1).sub(down)))))
      })
      .ElseIf(is(SHAPE.bubble), () => { const rim = smoothstep(0.62, 0.93, r).mul(soft), spot = exp(p.sub(vec2(-0.38, 0.42)).dot(p.sub(vec2(-0.38, 0.42))).mul(-34)), low = exp(p.sub(vec2(0.35, -0.5)).dot(p.sub(vec2(0.35, -0.5))).mul(-16)).mul(0.35), film = vec3(sin(r.mul(7).add(seed.mul(9))), sin(r.mul(7).add(seed.mul(9)).add(2.1)), sin(r.mul(7).add(seed.mul(9)).add(4.2))).mul(0.22).add(0.85); a.assign(rim.mul(0.6).add(spot).add(low).add(soft.mul(0.07)).min(1)); col.assign(base.mul(film)); light.assign(film.mul(rim.mul(0.16)).mul(base).add(spot.mul(0.8)).add(low.mul(0.2))) })
      .ElseIf(is(SHAPE.ember), () => { const q = p.div(vec2(1, vC.w)), k = p.x.mul(p.x).add(p.y.mul(p.y).mul(0.55)), core = exp(k.mul(-2.6)), cool = float(1).sub(smoothstep(0.25, 1, age)); a.assign(core.add(exp(k.mul(-0.7)).mul(0.22)).mul(float(1).sub(smoothstep(2.1, 2.9, q.length()))).min(1)); const warm = smoothstep(-0.05, 0.25, base.x.sub(base.z)); light.assign(mix(base.mul(mix(vec3(0.5, 0.75, 1), vec3(1, 0.45, 0.3), warm)), base.add(mix(vec3(0.35, 0.4, 0.4), vec3(0.5, 0.32, 0.12), warm)), cool.mul(core)).mul(vC.y).mul(2.6)); col.assign(vec3(0)) })
      .ElseIf(is(SHAPE.glint), () => { const x = abs(p.x), y = abs(p.y), star = exp(x.mul(-7).sub(y.mul(1.7))).add(exp(y.mul(-7).sub(x.mul(1.7)))), core = exp(r.mul(r).mul(-6)); a.assign(star.mul(vC.y.mul(0.9).add(0.05)).add(core.mul(0.65)).mul(float(1).sub(smoothstep(2, 2.9, r))).min(1)); light.assign(mix(base, vec3(1), core).mul(vC.y).mul(2.2).add(base.mul(0.12))) })
      .ElseIf(is(SHAPE.arc), () => { const y = p.y, ends = float(1).sub(y.mul(y)), k = seed.mul(50).add(t.mul(1.7)), path = sin(y.mul(7).add(k)).mul(0.24).add(sin(y.mul(17).sub(k.mul(1.6))).mul(0.12)).add(abs(fract(y.mul(4.3).add(seed.mul(9))).sub(0.5)).sub(0.25).mul(0.5)).mul(ends), d = abs(p.x.sub(path)), fork = abs(p.x.add(path.mul(1.4)).sub(y.mul(0.2))), core = exp(d.mul(-34)), halo = exp(d.mul(-7)).mul(0.28); a.assign(core.add(halo).add(exp(fork.mul(-44)).mul(0.4).mul(smoothstep(-0.2, 0.3, y))).mul(smoothstep(0, 0.12, ends.add(0.06))).min(1)); light.assign(mix(base, vec3(1), core).mul(2.6)); col.assign(vec3(0)) })
      .ElseIf(is(SHAPE.haze), () => { const body = float(1).sub(r.mul(r)).max(0), wisp = sin(p.x.mul(6.5).add(sin(p.y.mul(3.1).add(seed.mul(20)).sub(t.mul(0.9))).mul(1.6)).add(seed.mul(31))).mul(0.5).add(0.5); a.assign(body.mul(body).mul(wisp.pow(2).mul(0.85).add(0.15))); light.assign(base.mul(vC.y).mul(1.3)) })
      .ElseIf(is(SHAPE.egg), () => { a.assign(soft); col.assign(mix(base.mul(0.8), base.add(0.15), exp(p.sub(vec2(-0.3, 0.35)).dot(p.sub(vec2(-0.3, 0.35))).mul(-4)))); light.assign(base.mul(vC.y).mul(smoothstep(0, 1, r).mul(0.9).add(0.25))) })
      .ElseIf(is(SHAPE.charge), () => { a.assign(exp(r.mul(r).mul(-5)).mul(float(1).sub(smoothstep(0.75, 1, r)))); light.assign(mix(base, vec3(1), exp(r.mul(r).mul(-26)).mul(0.4)).mul(1.5)); col.assign(vec3(0)) })
      .Else(() => { const w = sin(atan(p.y, p.x).mul(3).add(seed.mul(40))).mul(0.14); a.assign(float(1).sub(smoothstep(0.7, 0.95, r.add(w)))); col.assign(base.mul(p.y.mul(0.3).add(0.9))); light.assign(vec3(0)) })
    vLight.assign(light.add(col.mul(U.fill))); vNormal.assign(N)
    return vec4(col, a.mul(vB.w))
  })
  const drawn = look().toVar(); m.normalNode = Fn(() => normalize(vNormal.mul(vNormal.z.lessThan(0).select(-1, 1))))(); m.emissiveNode = vLight
  // A pass that also gathers light for bloom (mrt({ output, emissive })) must be told how much of a pixel is ours, or the whole
  // square glows. If that pass does not blend its light (setBlendMode('emissive', ...)), thin edges are left out instead.
  const setup = m.setup; m.setup = function (builder) {
    const now = builder.renderer.getMRT(), glows = now?.has('emissive'), blends = glows && now.getBlendMode?.('emissive').blending !== THREE.NoBlending
    m.colorNode = glows && !blends ? Fn(() => { drawn.a.lessThan(0.06).discard(); return drawn })() : drawn
    m.mrtNode = glows ? mrt({ emissive: blends ? vec4(vLight, drawn.a) : vec4(vLight.mul(drawn.a), 1) }) : null
    return setup.call(this, builder)
  }
  return m
}

/** Where one particle is at time t, on numbers: the same law as the shader, without its eddies. L: a layer of LAYERS. from, dir: where
 *  it left and which way; u: releaseUnit(height); rnd 0..1 its own number; burst: thrown by a puff or a touch. Returns { at, land (seconds until it comes down), down, gone }. */
export function flightOf(L, from, dir, t, { env = STILL, u = 1, rnd = 0.5, burst = false } = {}) {
  const drag = Math.max(L.drag, 0.01), v = L.speed * u * (burst ? (rnd * rnd * 1.1 + 0.12) * (L.speed < 1 ? 3.2 : 1) : 0.55 + 0.8 * rnd), fall = settling(L.fall, env) * u, floorY = typeof env.ground === 'function' ? env.ground(from[0], from[2]) : env.ground ?? 0, land = landing(Math.max(0, from[1] - floorY), v * dir[1], fall, drag)
  const f = Math.min(Math.max(t, 0), land), go = thrown(1, drag, f), blow = (env.wind ?? 1) * L.wind * u * (env.water ? CURRENT : BREEZE) * (0.7 + 0.6 * rnd) * (f - go), life = L.life
  return { at: [from[0] + dir[0] * v * go + Math.cos(env.direction ?? 0.4) * blow, from[1] + settled(v * dir[1], fall, drag, f), from[2] + dir[2] * v * go + Math.sin(env.direction ?? 0.4) * blow], land, down: t >= land, gone: t > Math.min(life, land + L.rest) }
}

const box = new THREE.Vector3(), eye = new THREE.Vector3(), here = new THREE.Vector3(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), M = new THREE.Matrix4()
/**
 * createEffects(plants, options) -> an object to add to your scene; nothing else to call.
 *   plants: a plant, a field (createField), a PlantLOD, a group or an array of any of these. add() and remove() change them later.
 *   quality 'low' | 'medium' | 'high' | 'ultra' (EFFECT_LEVELS); amount 0..2 how much of everything; size how big particles are drawn.
 *   weather: { rain, cold, wind, direction, gravity, ground } or envOf(worldOf(planet)). What you leave out follows the shared world:
 *     its season, its wind and its water. ground: height, or (x, z) => height. Set .weather again at any time.
 *   on(event): what happened, as createReleases() tells it; also this object's 'release', 'cease' and 'land' events.
 *   sag: a puffball that has just gone off slumps until it is full again (it scales a lone plant's mesh). true unless you say false.
 * .touch(x, y, z, strength) shakes what is near (the library's own touch() is felt by itself); .puff(plant) sets one off;
 * .dose(x, y, z) -> { poison: 0.4 }; .landed: the last 64 landings [{ at, r, color, glow, t }], for a ground that answers.
 */
export function createEffects(plants, { quality = 'medium', amount = 1, size = 1, weather = {}, on = null, sag = true, reach = null, seed = 0, source = null, gate = null } = {}) { return new Effects(plants, { quality, amount, size, weather, on, sag, reach, seed, source, gate }) }

export class Effects extends THREE.Mesh {
  constructor(plants, o) {
    const g = new THREE.InstancedBufferGeometry(), grid = new THREE.PlaneGeometry(2, 2, 3, 2); g.setIndex(grid.index); g.setAttribute('position', grid.attributes.position); g.setAttribute('normal', grid.attributes.normal)
    super(g, null); this.name = 'effects'; this.o = o; this.weather = o.weather; this.frustumCulled = false; this.renderOrder = 6; this.castShadow = this.receiveShadow = false
    // The particles live in the world, not in the object they hang on.
    this.matrixAutoUpdate = this.matrixWorldAutoUpdate = false
    this.uniforms = { wind: uniform(new THREE.Vector3()), gravity: uniform(1), rain: uniform(0), size: uniform(o.size), opacity: uniform(1), fill: uniform(0.12), pixel: uniform(0.001) }
    this.plants = []; this.landed = []; this.last = null; this.sorted = -1; this.touchedAt = null; this.blown = false; this.level(o.quality)
    this.add(plants)
  }
  /** Change how much is drawn: a name of EFFECT_LEVELS. */
  level(name) {
    const L = EFFECT_LEVELS[name] ?? EFFECT_LEVELS.medium; this.quality = EFFECT_LEVELS[name] ? name : 'medium'; this.rows = L.plants; this.budget = L.plants * L.each; this.each = 0
    this.state?.dispose(); this.data = new Float32Array(COLS * this.rows * 4); this.state = new THREE.DataTexture(this.data, COLS, this.rows, THREE.RGBAFormat, THREE.FloatType); this.state.needsUpdate = true
    this.material?.dispose?.(); this.material = particleMaterial(this.state, this.uniforms, this.o.gate); this.blocks = new Array(this.rows).fill(null); for (const p of this.plants) p.row = -1; this.room(); return this // even with no plant yet: a mesh without its numbers would ask WebGPU for endless copies
  }
  /** Fewer plants, more particles for each: a lone plant gets up to four times a forest plant's share. */
  room() {
    const L = EFFECT_LEVELS[this.quality], each = Math.max(L.each, Math.min(L.each * 4, Math.floor(this.budget / Math.max(1, Math.min(this.rows, this.plants.length))))); if (each === this.each) return
    this.each = each; const rows = Math.min(this.rows, Math.ceil(this.budget / each) + 1), n = rows * each; this.live = rows; this.buffer = new THREE.InstancedInterleavedBuffer(new Float32Array(n * PER), PER, 1).setUsage(THREE.DynamicDrawUsage)
    const g = this.geometry.clone(); this.geometry.dispose(); this.geometry = g; 'ABCDEF'.split('').forEach((k, i) => g.setAttribute('fx' + k, new THREE.InterleavedBufferAttribute(this.buffer, 4, i * 4))); g.instanceCount = 0
    for (const p of this.plants) { p.kind = null; p.row = -1 } this.blocks.fill(null); this.sorted = -1
  }
  add(...list) {
    if (list.some(x => x?.isObject3D && !x.isInstancedMesh && !x.userData.plant && !x.isLOD && !holdsPlants(x))) return super.add(...list) // an ordinary child
    const take = x => {
      if (!x) return; if (Array.isArray(x)) return x.forEach(take)
      if (x.isLOD) { const mesh = x.levels.map(l => l.object).find(m => m.userData.plant && m.geometry.index); if (mesh) this.plants.push({ mesh, holder: x, index: -1, row: -1 }); return }
      if (x.userData?.plant && x.geometry?.index) { if (x.isInstancedMesh) for (let i = 0; i < x.count; i++) this.plants.push({ mesh: x, holder: x, index: i, row: -1 }); else this.plants.push({ mesh: x, holder: x, index: -1, row: -1 }); return }
      x.children?.forEach(take)
    }
    list.forEach(take); if (this.plants.length) this.room(); this.sorted = -1; return this
  }
  /** Take a plant, a field or everything in a group out again. Its particles fade with it. */
  remove(...list) { for (const x of list) { const gone = new Set(); x?.traverse?.(o => gone.add(o)); const left = p => { if (!gone.has(p.holder)) return true; this.leave(p); return false }; this.plants = this.plants.filter(left); if (this.children.includes(x)) super.remove(x) } if (this.plants.length) this.room(); return this }
  /** Show these plants instead of what was there. */
  follow(...list) { for (const p of this.plants) this.leave(p); this.plants = []; return this.add(...list) }
  leave(p) { if (p.row >= 0) { this.data[(p.row * COLS + 8) * 4] = 0; this.blocks[p.row] = null; p.row = -1; this.state.needsUpdate = true } if (p.base) { p.mesh.scale.copy(p.base); p.base = null } }
  matrixOf(p) { if (p.index < 0) return M.copy(p.holder.matrixWorld); p.mesh.getMatrixAt(p.index, M); return M.premultiply(p.mesh.matrixWorld) }
  /** The weather this instant: what was asked for, over the shared world. */
  env(p = null) { const w = this.weather ?? {}, medium = world.medium.value; return { ...STILL, season: world.season.value, wind: world.strength.value, direction: world.direction.value, ...w, ...(w.planet || w.surface ? envOf(w) : {}), water: medium < 0 ? !!p?.mesh.userData.plant.water : medium > 0.5 } }
  /** Give plant p a row and stamp its particles in. */
  enter(p, row) {
    p.kind ??= speciesOf(p.mesh, this.each, this.o.source ? p.given : null); if (!p.kind.block) { p.row = -2; return }
    const { block } = p.kind, a = this.buffer.array, from = row * this.each * PER; a.set(block, from); for (let i = 0; i < this.each; i++) a[from + i * PER + 13] = row
    this.buffer.addUpdateRange(from, this.each * PER); this.buffer.needsUpdate = true; this.geometry.instanceCount = Math.max(this.geometry.instanceCount, row * this.each + p.kind.used)
    const T = this.data, r = row * COLS * 4, q = p.mesh.userData.plant; p.row = row; this.blocks[row] = p; p.fade = 0; p.flip = 0
    T.fill(0, r, r + COLS * 4); T[r + 16] = T[r + 20] = -1e4; T[r + 18] = T[r + 22] = -1
    if (rootless(q)) T.set([q.hover ?? 0, q.roam ?? 0, q.roll ?? 0, q.spin ?? 0, ...q.centre, q.radius], r + 24)
    if (!p.sim) p.sim = createReleases({ genome: q.genome, height: q.height, emitters: p.kind.emitters, releases: p.kind.releases, plant: p.index < 0 ? p.holder : { mesh: p.mesh, index: p.index }, matrix: [...this.matrixOf(p).elements], seed: this.o.seed + this.plants.indexOf(p) })
  }
  /** Which plants are near enough: the nearest ones that have something to give, each with a row of its own. */
  sort(camera) {
    eye.setFromMatrixPosition(camera.matrixWorld)
    for (const p of this.plants) {
      this.matrixOf(p); const q = p.mesh.userData.plant; here.setFromMatrixPosition(M); size.setFromMatrixScale(M); p.scale = Math.cbrt(Math.abs(size.x * size.y * size.z)) || 1; here.y += q.height * p.scale * 0.5; p.far = here.distanceTo(eye); p.reach = this.o.reach ?? Math.max(14, q.height * p.scale * 9)
      if (this.o.source) { const given = this.o.source(p); if (given !== p.given) { this.leave(p); p.kind = p.sim = null; p.row = -1; p.given = given } p.gives = !!given } // somebody else says what it gives off now
      else if (p.kind === undefined || p.kind === null) { if (p.gives === undefined) p.gives = releaseOf(q.genome).length > 0 } p.want = p.gives !== false && p.row !== -2 && p.far < p.reach && p.holder.visible !== false
    }
    const near = this.plants.filter(p => p.want).sort((a, b) => a.far * (a.row >= 0 ? 0.85 : 1) / a.reach ** 0.4 - b.far * (b.row >= 0 ? 0.85 : 1) / b.reach ** 0.4).slice(0, this.live), chosen = new Set(near)
    for (const p of this.plants) p.chosen = chosen.has(p)
    let fresh = 0; for (const p of near) if (p.row < 0 && fresh < 3) { const row = this.blocks.findIndex((b, i) => i < this.live && !b); if (row < 0) break; this.enter(p, row); fresh++ }
    this.sorted = fresh === 3 ? -1 : clock.t
  }
  /** Runs by itself before each frame is drawn. */
  onBeforeRender(renderer, scene, camera) {
    if (!camera?.isCamera || !this.plants.length) return
    const now = clock.t; if (this.last === now && this.sorted >= 0) return
    const dt = this.last === null ? 0.016 : Math.max(0, now - this.last); this.last = now
    this.uniforms.pixel.value = camera.isPerspectiveCamera ? 2 * Math.tan(camera.fov * Math.PI / 360) / Math.max(200, renderer.domElement?.height ?? 800) : 0.001
    if (this.sorted < 0 || now - this.sorted > 0.4 || now < this.sorted) this.sort(camera)
    this.advance(dt)
  }
  advance(dt) {
    const T = this.data, now = clock.t, U = this.uniforms, e = this.env(), ease = this.blown ? 1 - Math.exp(-dt * 1.2) : 1, wx = Math.cos(e.direction) * e.wind, wz = Math.sin(e.direction) * e.wind; this.blown = true
    U.wind.value.x += (wx - U.wind.value.x) * ease; U.wind.value.z += (wz - U.wind.value.z) * ease; U.gravity.value = e.gravity; U.rain.value = e.rain; U.size.value = this.o.size
    // A hand on the plants, through the library's own touch(): felt once, when it arrives.
    const tv = world.touch.value, began = world.touchTime.value.x, hand = tv.w > 0 && began > -1e3 && began !== this.touchedAt; if (hand) { this.touchedAt = began; this.touch(tv.x, tv.y, tv.z, tv.w) }
    for (const p of this.blocks) {
      if (!p) continue; const r = p.row * COLS * 4, q = p.mesh.userData.plant, env = this.env(p), S = p.sim, year = season(env.season)
      p.fade = Math.min(1, Math.max(0, p.fade + (p.chosen ? dt : -dt) * 1.5)); if (!p.fade && !p.chosen) { this.leave(p); continue }
      this.matrixOf(p).decompose(here, turn, size); if (p.base) size.multiplyScalar(p.base.y ? 1 : 1); S.place(M.elements)
      const scale = p.scale, u = unitOf(q.height * scale), grown = smooth(0.7, 0.95, (q.age ?? 1) * world.age.value), floor = typeof env.ground === 'function' ? env.ground(here.x, here.z) : this.weather?.ground ?? here.y
      T.set([here.x, here.y, here.z, scale, turn.x, turn.y, turn.z, turn.w, u, floor, env.water ? 1 : 0, q.height], r)
      for (let left = Math.min(dt, 6); left > 1e-6; left -= 0.125) for (const ev of S.step(Math.min(left, 0.125), { ...env, ground: floor, season: env.season })) this.tell(ev, p, r, grown)
      p.kind.releases.forEach((x, i) => { T[r + 12 + i] = S.level(i, env) * Math.min(1, (0.35 + 0.65 * x.amount) * this.o.amount) * grown })
      const full = p.kind.releases.find(x => x.when === 'full'), held = full ? S.stock(full.kind) : 1
      T[r + 32] = p.fade * smooth(p.reach, p.reach * 0.7, p.far); T[r + 33] = full ? held ** 3 * 0.9 : 0; T[r + 34] = q.own ?? 0; if (p.given) T[r + 36] = p.given.slot
      if (full && this.o.sag && p.index < 0 && p.holder === p.mesh) { p.base ??= p.mesh.scale.clone(); const k = (1 - smooth(0, 1, held)) * 0.16; p.mesh.scale.set(p.base.x * (1 + k * 0.3), p.base.y * (1 - k), p.base.z * (1 + k * 0.3)) }
      p.year = year
    }
    this.state.needsUpdate = true
  }
  tell(ev, p, r, grown) {
    if (ev.type === 'release' && ev.burst && grown > 0.2) { const c = r + 16 + (p.flip ^= 1) * 4, T = this.data; T[c] = clock.t; T[c + 1] = Math.min(1, ev.amount * 1.15 + 0.1); T[c + 2] = p.kind.releases.findIndex(x => x.kind === ev.kind) }
    if (ev.type === 'land') { this.landed.push({ at: ev.at, r: ev.r, color: ev.color, kind: ev.kind, does: ev.does, amount: ev.amount, glow: ev.glow, t: clock.t }); if (this.landed.length > 64) this.landed.shift() }
    this.o.on?.(ev); this.dispatchEvent({ ...ev, at: ev.at })
  }
  /** Something brushed or trod near (x, y, z), world space: loose things fly, full puffballs go off, open traps shut. */
  touch(x, y, z, strength = 1, by = null) {
    const feel = world.feel.value
    for (const p of this.blocks) { if (!p) continue; const q = p.mesh.userData.plant, w = this.matrixOf(p).elements, lo = q.lo, hi = q.hi, c = box.set(x, y, z).applyMatrix4(M.clone().invert()), d = Math.hypot(Math.max(0, lo[0] - c.x, c.x - hi[0]), Math.max(0, lo[1] - c.y, c.y - hi[1]), Math.max(0, lo[2] - c.z, c.z - hi[2])) * p.scale; if (w && d < feel * senses({ sense: q.sense ?? 0.5 })) p.sim.touch(strength, by) } return this
  }
  /** Set one plant off, wherever the hand is. No plant: every one that is near enough to draw. */
  puff(plant = null, strength = 1) { for (const p of this.blocks) if (p && (!plant || p.mesh === plant || p.holder === plant)) p.sim.touch(strength); return this }
  /** How thick each effect is at a point: { poison: 0.4 }. Only plants near the camera; on a server use createReleases(). */
  dose(x, y, z) { const o = {}; for (const p of this.blocks) if (p) for (const [k, v] of Object.entries(p.sim.dose([x, y, z]))) o[k] = (o[k] ?? 0) + v; return o }
  /** What it is doing: { plants, active, particles, calls }. */
  get stats() { return { plants: this.plants.length, active: this.blocks.filter(Boolean).length, particles: this.geometry.instanceCount ?? 0, calls: 1, releases: [...new Set(this.blocks.filter(Boolean).flatMap(p => p.kind.releases.map(r => r.kind)))] } }
  dispose() { for (const p of this.plants) this.leave(p); this.plants = []; this.geometry.dispose(); this.material.dispose(); this.state.dispose(); this.removeFromParent() }
}
const holdsPlants = x => { let any = false; x.traverse(o => { any ||= !!o.userData.plant }); return any }

// The switch `effects` on a plant, a field or a LOD: { effects: true } or createEffects()'s options.
wire('effects', (plant, options) => { const fx = createEffects(plant, options === true ? {} : options); plant.add(fx); plant.userData.effects = fx })
