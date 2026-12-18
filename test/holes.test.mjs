import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { grow } from '../src/index.js'
import { AIR, CALM, pivot, pose, WATER } from '../src/motion.js'
import { poseLens, poseLenses, prepareLens } from '../src/parts/singularity.js'

const STILL = { water: 0, strength: 0, dir: 0.4, speed: 1 }

function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

// Find the closest stem vertex (part === 0) to a rest point (e.g. a hole's anchor on its stalk tip).
function nearestStem(m, pt) {
  let best = -1, bestD = Infinity
  for (let i = 0; i < m.count; i++) {
    if (pivot(m, i).part !== 0) continue
    const d = Math.hypot(m.position[i * 3] - pt[0], m.position[i * 3 + 1] - pt[1], m.position[i * 3 + 2] - pt[2])
    if (d < bestD) { bestD = d; best = i }
  }
  return best
}

// Pose one synthetic vertex through src/motion.js pose() using the hole's host attributes for ground-truth checks.
function poseAsVertex(m, h, rest, along, opts) {
  const i = h.host, j = i * 4
  const one = {
    count: 1,
    position: new Float32Array(rest),
    bind: m.bind.slice(j, j + 4),
    skin: new Uint8Array([0, 0, 0, Math.round(along * 255)]),
    root: m.root.slice(j, j + 4),
    ride: m.ride.slice(j, j + 4),
    rise: m.rise.slice(j, j + 4),
    box: m.box, height: m.height, reach: m.reach,
    min: m.min, max: m.max, water: m.water, genome: m.genome, body: m.body,
  }
  const P = pose(one, opts)
  return [P[0], P[1], P[2]]
}

test('gravitywell hole anchor and stalk tip move together over a beat (within 0.5% of height)', () => {
  const genes = { beat: 0.9, breath: 0.45, throb: 0.45, tempo: 0.5, restless: 0.5, wave: 0.4 }
  for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
    const m = grow({ family: 'gravitywell', seed, genes }, { detail: 0.4 })
    assert.ok(m.lenses.length >= 1, `seed ${seed} has holes`)
    const period = 1 / m.genome.genes.tempo
    let maxAnchorDrift = 0, maxCenterErr = 0, maxHoleMove = 0

    for (let s = 0; s <= 10; s++) {
      const opts = { time: (s / 10) * period, env: AIR, follow: false }
      const P = pose(m, opts)
      const L = poseLenses(m, opts)
      assert.equal(L.length, m.lenses.length)

      for (let k = 0; k < m.lenses.length; k++) {
        const h = m.lenses[k], posed = L[k]
        const tip = nearestStem(m, h.anchor)
        assert.ok(tip >= 0, `seed ${seed} hole ${k} found stalk tip`)
        const tipDisp = [
          P[tip * 3] - m.position[tip * 3],
          P[tip * 3 + 1] - m.position[tip * 3 + 1],
          P[tip * 3 + 2] - m.position[tip * 3 + 2],
        ]
        const ancDisp = [
          posed.anchor[0] - h.anchor[0],
          posed.anchor[1] - h.anchor[1],
          posed.anchor[2] - h.anchor[2],
        ]
        maxAnchorDrift = Math.max(maxAnchorDrift, dist3(ancDisp, tipDisp) / m.height)

        const refCenter = poseAsVertex(m, h, h.p, h.along, opts)
        maxCenterErr = Math.max(maxCenterErr, dist3(posed.p, refCenter) / m.height)
        maxHoleMove = Math.max(maxHoleMove, dist3(posed.p, h.p) / m.height)
      }
    }

    assert.ok(maxHoleMove > 0.005, `seed ${seed} hole moves over a beat (${(maxHoleMove * 100).toFixed(2)}%)`)
    assert.ok(maxAnchorDrift < 0.005, `seed ${seed} anchor drift ${(maxAnchorDrift * 100).toFixed(3)}% < 0.5%`)
    assert.ok(maxCenterErr < 0.002, `seed ${seed} center error ${(maxCenterErr * 100).toFixed(3)}% < 0.2%`)
  }

  // Also check default unmodified gravitywells over their natural beat.
  for (const seed of [101, 102, 103, 104]) {
    const m = grow({ family: 'gravitywell', seed }, { detail: 0.35 })
    const period = 1 / Math.max(0.05, m.genome.genes.tempo)
    for (let s = 0; s <= 8; s++) {
      const opts = { time: (s / 8) * period }
      const P = pose(m, opts), L = poseLenses(m, opts)
      for (let k = 0; k < m.lenses.length; k++) {
        const h = m.lenses[k], tip = nearestStem(m, h.anchor)
        const tipDisp = [P[tip * 3] - m.position[tip * 3], P[tip * 3 + 1] - m.position[tip * 3 + 1], P[tip * 3 + 2] - m.position[tip * 3 + 2]]
        const ancDisp = [L[k].anchor[0] - h.anchor[0], L[k].anchor[1] - h.anchor[1], L[k].anchor[2] - h.anchor[2]]
        const drift = dist3(ancDisp, tipDisp) / m.height
        assert.ok(drift < 0.005, `default seed ${seed} hole ${k} drift ${(drift * 100).toFixed(3)}% < 0.5%`)
      }
    }
  }
})

test('hole radius scales with head during beat, throb, season, age and touch', () => {
  // Heartbeat squeeze: rim radius contracts up to ~26% at beat peak and returns to 1.
  const mBeat = grow({
    family: 'gravitywell', seed: 1,
    genes: { beat: 1, throb: 0, breath: 0, tempo: 0.5, restless: 0, wave: 0, shy: 1, shrink: 1, shut: 0.5, snap: 0.85, recover: 1 },
  }, { detail: 0.3 })
  let minScale = Infinity, maxScale = 0
  for (let s = 0; s <= 24; s++) {
    const [h] = poseLenses(mBeat, { time: (s / 24) * 2, env: STILL, follow: false })
    minScale = Math.min(minScale, h.scale)
    maxScale = Math.max(maxScale, h.scale)
    assert.ok(Math.abs(h.r - mBeat.lenses[0].r * h.scale) < 1e-6)
  }
  assert.ok(minScale < 0.8, `beat squeezes hole (${minScale.toFixed(3)})`)
  assert.ok(maxScale > 0.99, `beat releases hole (${maxScale.toFixed(3)})`)

  // Throb swell: radius swells ~9% during the two-knock heartbeat.
  const mThrob = grow({
    family: 'gravitywell', seed: 1,
    genes: { beat: 0, throb: 1, breath: 0, tempo: 0.5, restless: 0, wave: 0 },
  }, { detail: 0.3 })
  let throbPeak = 0
  for (let s = 0; s <= 48; s++) {
    const [h] = poseLenses(mThrob, { time: (s / 48) * 2, env: STILL, follow: false })
    throbPeak = Math.max(throbPeak, h.scale)
  }
  assert.ok(throbPeak > 1.07, `throb swells hole (${throbPeak.toFixed(3)})`)

  // Dormant season (open = 0.34): hole shrinks to match closed chalice.
  const mCalm = grow({
    family: 'gravitywell', seed: 1,
    genes: { beat: 0, throb: 0, breath: 0, restless: 0, wave: 0, shy: 1, whole: 0, sink: 0, shrink: 1, shut: 0.5, ripple: 0, sense: 0.5, memory: 0, snap: 0.9, recover: 1 },
  }, { detail: 0.3 })
  const [dormant] = poseLenses(mCalm, { time: 0, season: 3, env: STILL, follow: false })
  assert.ok(Math.abs(dormant.scale - 0.34) < 0.02, `dormant scale ${dormant.scale.toFixed(3)} ~ 0.34`)

  // Growth age: unborn head has r === 0, grown head has scale === 1.
  const [sprout] = poseLenses(mCalm, { time: 0, age: 0.05, env: STILL, follow: false })
  assert.equal(sprout.r, 0, 'unborn hole is hidden')
  const [grown] = poseLenses(mCalm, { time: 0, age: 1, env: STILL, follow: false })
  assert.ok(Math.abs(grown.scale - 1) < 1e-4)

  // Touch shrink and recovery.
  const at = mCalm.lenses[0].p
  const [flinched] = poseLenses(mCalm, { time: 0.6, env: STILL, follow: false, touch: { at, began: 0, ended: 1, feel: mCalm.height } })
  assert.ok(flinched.scale < 0.5, `touch shrinks hole (${flinched.scale.toFixed(3)})`)
  const [recovered] = poseLenses(mCalm, { time: 3.0, env: STILL, follow: false, touch: { at, began: 0, ended: 1, feel: mCalm.height } })
  assert.ok(Math.abs(recovered.scale - 1) < 1e-3, `hole recovers after touch (${recovered.scale.toFixed(3)})`)
})

test('hole posing matches src/motion.js across touch, water surge, live touch and rootless wandering', () => {
  // Touch (shrink, shut, duck, coil, sink, whole, ripple, memory) + live touch path parity.
  const mTouch = grow({
    family: 'gravitywell', seed: 2,
    genes: { beat: 0.4, throb: 0.3, shy: 1.2, whole: 0.7, shrink: 0.8, coil: 0.7, shut: 0.6, duck: 0.9, sink: 0.5, ripple: 0.5, sense: 0.5, memory: 0.5, snap: 0.85, recover: 1.5 },
  }, { detail: 0.3 })
  const h0 = mTouch.lenses[0]
  const touch = { at: [h0.p[0] + 0.05, h0.p[1], h0.p[2] + 0.05], w: 0.9, began: 0, ended: 2, feel: mTouch.height * 0.5, touches: 2 }
  const optsT = { time: 0.8, env: WATER, follow: false, touch }
  const [posedT] = poseLenses(mTouch, optsT)
  const refT = poseAsVertex(mTouch, h0, h0.p, h0.along, optsT)
  assert.ok(dist3(posedT.p, refT) / mTouch.height < 0.002, 'touch + water pose matches src/motion.js')
  assert.ok(dist3(posedT.p, h0.p) / mTouch.height > 0.02, 'touched hole visibly moves')

  // Verify zero-alloc live touch path used by src/three/lens.js matches touching().
  const prep = prepareLens(h0)
  const who = { ...CALM, ...mTouch.genome.genes }
  const plant = { height: mTouch.height, reach: mTouch.reach, lo: mTouch.min, hi: mTouch.max, centre: mTouch.body.c, radius: mTouch.body.r, own: mTouch.body.s }
  const liveOut = { p: [0, 0, 0], anchor: null, axis: [0, 1, 0], r: 0, scale: 1 }
  poseLens(prep, plant, who, {
    time: 0.8, age: 1, open: 1, env: WATER, free: null, follow: false, felt: null,
    touch: { active: true, tx: touch.at[0], ty: touch.at[1], tz: touch.at[2], w: touch.w, began: touch.began, ended: touch.ended, feel: touch.feel, touches: touch.touches },
  }, null, 0, liveOut)
  assert.ok(dist3(liveOut.p, posedT.p) < 1e-6, 'live touch path matches touching()')
  assert.ok(Math.abs(liveOut.scale - posedT.scale) < 1e-6, 'live touch scale matches touching()')

  // Bold touch (shy < 0) + JSON round-trip of packed lens records (worker / structured clone).
  const mBold = grow({
    family: 'gravitywell', seed: 4,
    genes: { beat: 0.25, shy: -0.9, whole: 0.8, duck: 1, ripple: 0.4, sense: 0.6, snap: 0.85, recover: 1 },
  }, { detail: 0.3 })
  const hBold = JSON.parse(JSON.stringify(mBold.lenses[0]))
  const touchBold = { at: [hBold.p[0] + mBold.height * 0.25, hBold.p[1], hBold.p[2]], w: 1, began: 0, ended: 2, feel: mBold.height * 0.8, touches: 0 }
  const optsB = { time: 0.7, env: STILL, follow: false, touch: touchBold }
  const [posedB] = poseLenses({ ...mBold, lenses: [hBold] }, optsB)
  const refB = poseAsVertex(mBold, hBold, hBold.p, hBold.along, optsB)
  assert.ok(dist3(posedB.p, refB) / mBold.height < 0.002, 'bold touch + JSON round-trip matches src/motion.js')

  // Rootless wandering: hover + roam + spin, and roll + roam.
  for (const move of [
    { hover: 0.8, roam: 0.7, roll: 0, spin: 0.6 },
    { hover: 0, roam: 0.5, roll: 0.7, spin: 0 },
  ]) {
    const mMove = grow({ family: 'gravitywell', seed: 3, genes: { beat: 0.3, ...move } }, { detail: 0.3 })
    for (const follow of [false, true]) {
      const opts = { time: 2.3, env: AIR, follow }
      const [p] = poseLenses(mMove, opts)
      const ref = poseAsVertex(mMove, mMove.lenses[0], mMove.lenses[0].p, mMove.lenses[0].along, opts)
      assert.ok(dist3(p.p, ref) / mMove.height < 0.002, `rootless follow=${follow} matches pose()`)
      assert.ok(Math.abs(Math.hypot(...p.axis) - 1) < 1e-5, 'rotated disc axis stays unit length')
    }
    // Live world.free = 0 keeps wandering plant on the spot vs world.free = 1.
    const hm = mMove.lenses[0], pm = prepareLens(hm), wm = { ...CALM, ...mMove.genome.genes }
    const pl = { height: mMove.height, reach: mMove.reach, lo: mMove.min, hi: mMove.max, centre: mMove.body.c, radius: mMove.body.r, own: mMove.body.s }
    const freeOut = { p: [0, 0, 0], anchor: null, axis: [0, 1, 0], r: 0, scale: 1 }
    const heldOut = { p: [0, 0, 0], anchor: null, axis: [0, 1, 0], r: 0, scale: 1 }
    let maxHoriz = 0
    for (const time of [1.5, 3.1, 5.0]) {
      poseLens(pm, pl, wm, { time, age: 1, open: 1, env: AIR, free: 1, follow: false, felt: null, touch: null }, null, 0, freeOut)
      poseLens(pm, pl, wm, { time, age: 1, open: 1, env: AIR, free: 0, follow: false, felt: null, touch: null }, null, 0, heldOut)
      maxHoriz = Math.max(maxHoriz, Math.hypot(freeOut.p[0] - heldOut.p[0], freeOut.p[2] - heldOut.p[2]))
    }
    assert.ok(maxHoriz > 0.05, 'world.free toggles horizontal wander')
  }
})

test('createField copies each follow their own instance matrix, wind phase and local touch', () => {
  const m = grow({
    family: 'gravitywell', seed: 1,
    genes: { beat: 0, throb: 0, breath: 0, restless: 0, wave: 0, shy: 1, whole: 0, sink: 0, shrink: 1, shut: 0, duck: 1, ripple: 0, sense: 0.5, memory: 0, snap: 0.9, recover: 1 },
  }, { detail: 0.3 })
  const h = m.lenses[0], prep = prepareLens(h), who = { ...CALM, ...m.genome.genes }
  const plant = { height: m.height, reach: m.reach, lo: m.min, hi: m.max, centre: m.body.c, radius: m.body.r, own: m.body.s }

  // Column-major matrices: M0 identity, M1 translated (20, 0, -15), rotated +90 deg about Y, scaled 1.25.
  const M0 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
  const M1 = [0, 0, -1.25, 0, 0, 1.25, 0, 0, 1.25, 0, 0, 0, 20, 0, -15, 1]
  const o0 = { p: [0, 0, 0], anchor: null, axis: [0, 1, 0], r: 0, scale: 1 }
  const o1 = { p: [0, 0, 0], anchor: null, axis: [0, 1, 0], r: 0, scale: 1 }

  const restState = { time: 0, age: 1, open: 1, env: STILL, free: 1, follow: false, felt: null, touch: null }
  poseLens(prep, plant, who, restState, M0, 0, o0)
  poseLens(prep, plant, who, restState, M1, 0, o1)
  assert.ok(Math.abs(o1.r / o0.r - 1.25) < 1e-4, 'instance scale multiplies hole radius')
  assert.ok(Math.abs(o1.p[0] - (1.25 * h.p[2] + 20)) < 1e-4)
  assert.ok(Math.abs(o1.p[1] - (1.25 * h.p[1])) < 1e-4)
  assert.ok(Math.abs(o1.p[2] - (-1.25 * h.p[0] - 15)) < 1e-4)

  // Touch near instance 1 affects instance 1 only, leaving instance 0 untouched.
  const touchNear1 = { active: true, tx: o1.p[0], ty: o1.p[1], tz: o1.p[2], w: 1, began: 0, ended: 1e9, feel: m.height, touches: 0 }
  const touchState = { time: 1.0, age: 1, open: 1, env: STILL, free: 1, follow: false, felt: null, touch: touchNear1 }
  poseLens(prep, plant, who, touchState, M0, 0, o0)
  poseLens(prep, plant, who, touchState, M1, 0, o1)
  assert.ok(Math.abs(o0.scale - 1) < 1e-4, 'untouched instance stays at full scale')
  assert.ok(o1.scale < 0.6, `touched instance shrinks (${o1.scale.toFixed(3)})`)

  // Wind wave phase differs between instances at different world positions.
  const windState = { time: 1.4, age: 1, open: 1, env: { water: 1, strength: 1.5, dir: 0.4, speed: 1 }, free: 1, follow: false, felt: null, touch: null }
  poseLens(prep, plant, who, restState, M0, 0, o0); const r0 = [...o0.p]
  poseLens(prep, plant, who, restState, M1, 0, o1); const r1 = [...o1.p]
  poseLens(prep, plant, who, windState, M0, 0, o0)
  poseLens(prep, plant, who, windState, M1, 0, o1)
  const d0 = [o0.p[0] - r0[0], o0.p[1] - r0[1], o0.p[2] - r0[2]]
  const d1 = [o1.p[0] - r1[0], o1.p[1] - r1[1], o1.p[2] - r1[2]]
  assert.ok(dist3(d0, d1) > 1e-3, 'distant field copies sway with their own travelling wave phase')
})

test('all singularity families, stock singularity tips and sprouted pods stay anchored over a beat', () => {
  const cases = [
    { label: 'holefruit', g: { family: 'holefruit', seed: 11, genes: { beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } } },
    { label: 'holefruit hanging', g: { family: 'holefruit', seed: 402, genes: { holeSize: 0.75, holeCount: 10, beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } } },
    { label: 'singularityvine', g: { family: 'singularityvine', seed: 12, genes: { beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } } },
    { label: 'tidalcage', g: { family: 'tidalcage', seed: 13, genes: { beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } } },
    { label: 'stock smooth tip', g: { family: 'netwood', seed: 14, stem: 'smooth', tip: 'singularity', genes: { girth: 0.025, beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } } },
    { label: 'stock lattice tip', g: { family: 'netwood', seed: 14, tip: 'singularity', genes: { beat: 0.6, breath: 0.3, throb: 0.3, tempo: 0.5 } }, byVertex: true },
    { label: 'sprouted pods', g: { family: 'netwood', seed: 15, genes: { holeCount: 3, beat: 0.5, breath: 0.3, throb: 0.3, tempo: 0.5 } }, sprouted: true },
    { label: 'sprouted smooth pods', g: { family: 'netwood', seed: 16, stem: 'smooth', genes: { holeCount: 3, beat: 0.5, breath: 0.3, throb: 0.3, tempo: 0.5 } }, sprouted: true },
  ]
  for (const { label, g, sprouted, byVertex } of cases) {
    const m = grow(g, { detail: 0.25 })
    assert.ok(m.lenses.length >= 1, `${label} grew holes`)
    for (const time of [0, 0.35, 0.75, 1.35]) {
      const opts = { time, follow: false }
      const P = pose(m, opts), L = poseLenses(m, opts)
      for (let k = 0; k < m.lenses.length; k++) {
        const h = m.lenses[k]
        const refCenter = poseAsVertex(m, h, h.p, h.along, opts)
        const centerErr = dist3(L[k].p, refCenter) / m.height
        assert.ok(centerErr < 0.002, `${label} hole ${k} at t=${time}: center err ${(centerErr * 100).toFixed(3)}%`)
        if (!byVertex) {
          const refIdx = sprouted ? h.host : nearestStem(m, h.anchor)
          const refDisp = [P[refIdx * 3] - m.position[refIdx * 3], P[refIdx * 3 + 1] - m.position[refIdx * 3 + 1], P[refIdx * 3 + 2] - m.position[refIdx * 3 + 2]]
          const ancDisp = [L[k].anchor[0] - h.anchor[0], L[k].anchor[1] - h.anchor[1], L[k].anchor[2] - h.anchor[2]]
          const drift = dist3(ancDisp, refDisp) / m.height
          assert.ok(drift < 0.005, `${label} hole ${k} at t=${time}: drift ${(drift * 100).toFixed(3)}% < 0.5%`)
        }
      }
    }
  }
})

test('src/three/lens.js drives holes on the CPU from src/motion.js and world/clock', () => {
  const src = readFileSync(new URL('../src/three/lens.js', import.meta.url), 'utf8')
  assert.ok(src.includes("from '../parts/singularity.js'"), 'imports CPU poser from singularity.js')
  assert.ok(src.includes('poseLens') && src.includes('prepareLens'), 'uses poseLens and prepareLens')
  assert.ok(src.includes("from './material.js'") && src.includes('clock') && src.includes('world'), 'reads shared world and clock')
  assert.ok(src.includes('onBeforeRender') && src.includes('poseBuf.needsUpdate = true'), 'updates shared instance buffer per frame')
  assert.ok(!src.includes('swayNode'), 'does not duplicate sway shader in TSL')
})
