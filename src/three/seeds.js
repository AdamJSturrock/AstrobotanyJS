// Seeds in a scene: one to hold, one that germinates into its real plant, and light ones by the thousand. Data from src/seeds/.
import * as THREE from 'three/webgpu'
import { grow } from '../grow.js'
import { wander } from '../motion.js'
import { growSeed, poseSeed, seedOf } from '../seeds/index.js'
import { growYoung, planOf, youngOf } from '../seeds/young.js'
import { clock } from './material.js'
import { createField, createPlant } from './plant.js'

/** Copy a posed seed's points to its geometry. */
const send = m => { const { position, normal } = m.geometry.attributes; position.needsUpdate = normal.needsUpdate = true }

/**
 * createSeed(seed or genome, { detail, stage }) -> Mesh, standing on its foot, seed.size across. Its light runs by itself; call
 * mesh.userData.pose({ time }) each frame if you want its wheels to tick and what is inside it to stir (only seeds with works need it:
 * mesh.userData.works). With a stage it can germinate: pose({ stage, time }). mesh.userData.seed is its small JSON.
 */
export function createSeed(any, options = {}) {
  const d = any.position ? any : growSeed(any, options), m = createPlant(d); m.name = d.genome.name.common; m.userData.seed = d.seed; m.userData.data = d; m.userData.works = !!d.sprout?.moves.length
  m.userData.pose = o => { if (!d.sprout || !d.sprout.ready && !d.sprout.moves.length) return m; poseSeed(d, o); send(m); return m }
  return m
}

/** createSeedScatter(seed or genome, matrices) -> InstancedMesh of light seeds of one kind: under 400 triangles each, one draw call per material. */
export const createSeedScatter = (any, matrices) => { const d = growSeed(any, { form: 'scatter' }), m = createField(d, matrices); m.userData.seed = d.seed; m.name = d.genome.name.common; return m }

/** What of a plant's own life waits until it is grown: its pivots are where they will be, not where they are yet. */
const WAITS = ['breath', 'beat', 'throb', 'wave', 'shy', 'hover', 'roam']

/**
 * createGermination(seed or genome, { detail, plant }) -> a Group whose set(t, time) runs a whole life, without a cut:
 *   0 asleep .. 0.34 the root is down and the first shoot lifts .. 1 a seedling stands in its shell .. 2 grown.
 * The shoot is the real plant from the start: its own mesh, folded up small, which stretches, uncoils and opens part by part (src/seeds/young.js).
 * plant: mesh data from grow(seed.plant), if a worker has made it; else it is grown here, when first needed. Its bones are worked out with
 * it: let the worker do that too with data.young = youngOf(data). group.userData: seed, sprout (the seed's mesh: shell, root, light), plant
 * (the plant's mesh, once there is one), height and across (of what stands there now), in metres
 * and without a jump, for a camera to follow, set(), ready(data), dispose().
 */
export function createGermination(any, { detail = 1, plant = null } = {}) {
  const seed = seedOf(any), group = new THREE.Group(), sprout = createSeed(seed, { detail, stage: 0 }), u = group.userData, S = seed.size; group.add(sprout); group.name = sprout.name
  let full = null, young = null, out = null, own = null, done = false, turns = null; const about = new THREE.Vector3(), mid = new THREE.Vector3()
  const ready = data => {
    if (u.plant) return; full = data; young = data.young ?? youngOf(data)
    const m = u.plant = createPlant({ ...data, position: data.position.slice(), normal: data.normal.slice(), young: undefined }), A = m.geometry.attributes, C = A.ink.data.array, R = A.root.data.array
    out = { position: A.position.array, normal: A.normal.array, ink: C, glow: C.subarray(4), skin: C.subarray(8), stride: 12, ...(data.genome.genes.hyper && data.hyper ? { root: R, hyper: R.subarray(12), wide: 16 } : {}) }
    for (const b of [A.position, A.normal, A.ink.data]) b.setUsage(THREE.DynamicDrawUsage)
    own = { ...m.userData.plant, culled: m.frustumCulled }; m.visible = false; group.add(m); done = false
  }
  if (plant) ready(plant)
  Object.assign(u, {
    seed, sprout, plant: u.plant ?? null, ready, t: 0, height: S, across: S,
    set(t, time = 0) {
      u.t = t; const lift = t > 0.34; if (lift && !u.plant) ready(grow(seed.plant, { detail }))
      sprout.visible = t < 1.5; if (sprout.visible) sprout.userData.pose({ stage: t < 1 ? t : 2 * t - 1, time })
      const m = u.plant, plan = planOf(t, S, young?.full ?? S * 4), rest = 1 - Math.min(1, plan.u / 0.4), husk = S * rest * rest * (3 - 2 * rest)
      u.across = plan.reach * (young ? 1 + (Math.max(full.max[0] - full.min[0], full.max[2] - full.min[2]) / young.full - 1) * plan.u : 1) + husk; u.height = plan.u >= 1 && full ? full.height : (full ? plan.reach * (1 + (full.height / young.full - 1) * plan.u) : plan.reach) + husk
      if (m) {
        m.visible = lift; if (!lift || done && plan.u >= 1) return group
        const { scale, at } = growYoung(full, young, plan, out, time), A = m.geometry.attributes, f = m.userData.plant, end = plan.u >= 1; done = end
        for (const b of [A.position, A.normal, A.ink.data]) b.needsUpdate = true; if (out.root) A.root.data.needsUpdate = true
        for (const k of WAITS) if (own[k]) f[k] = own[k] * plan.live; f.reach = own.reach * (0.4 + 0.6 * plan.g); m.frustumCulled = end ? own.culled : false; m.scale.setScalar(scale); m.position.set(...at); m.quaternion.identity()
        for (const c of m.children) c.visible = plan.u > 0.7
        // One that spins or tumbles keeps its beat with the world's clock, so while it is young it is turned back by as much, less and less.
        if (!end && (own.spin || own.roll)) {
          const w = wander(clock.t, own, own.radius, own.own), a = own.spin ? own.spin * 2.4 * clock.t : w.angle; if (own.spin) about.set(0, 1, 0); else about.fromArray(w.axis); if (plan.live <= 0 || turns === null) turns = Math.round(a / (2 * Math.PI)); const k = 1 - plan.live
          m.quaternion.setFromAxisAngle(about, -(a - turns * 2 * Math.PI) * k); mid.fromArray(own.centre); m.position.add(mid.clone().sub(mid.applyQuaternion(m.quaternion)).multiplyScalar(scale)); if (own.roll) m.position.addScaledVector(mid.fromArray(w.o), -k * scale)
        }
      }
      return group
    },
    dispose() { for (const m of [sprout, u.plant]) if (m) m.geometry.dispose() },
  })
  return u.set(0)
}
