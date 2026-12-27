// Seeds in a scene: one to hold, one that germinates into its real plant, and light ones by the thousand. Data from src/seeds/.
import * as THREE from 'three/webgpu'
import { grow } from '../grow.js'
import { growSeed, handover, poseSeed, seedOf } from '../seeds/index.js'
import { createField, createPlant, setAge } from './plant.js'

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

/**
 * createGermination(seed or genome, { detail, plant }) -> a Group whose set(t, time) runs a whole life:
 *   0 asleep .. 1 seed leaves open (the sprout), 1 .. 2 the real plant grows from exactly there to full size.
 * plant: mesh data from grow(seed.plant), if a worker has made it; else it is grown here, when first needed. group.userData: seed, sprout
 * (the seed's mesh), plant (the plant's mesh, once there is one), height (of what stands there now), set(), ready(data), dispose().
 */
export function createGermination(any, { detail = 1, plant = null } = {}) {
  const seed = seedOf(any), group = new THREE.Group(), sprout = createSeed(seed, { detail, stage: 0 }), u = group.userData, S = seed.size; group.add(sprout); group.name = sprout.name; let over = null, full = null
  const ready = data => { if (u.plant) return; full = data; over = handover(data, sprout.userData.data); u.over = over; u.plant = createPlant(data); u.plant.visible = false; group.add(u.plant) }
  if (plant) ready(plant)
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  Object.assign(u, {
    seed, sprout, plant: u.plant ?? null, ready, t: 0, height: S,
    set(t, time = 0) {
      u.t = t; if (t > 0.86 && !u.plant) ready(grow(seed.plant, { detail })); const g = Math.min(t, 1), then = Math.min(1, Math.max(0, t - 1))
      sprout.visible = then < 0.5; if (sprout.visible) sprout.userData.pose({ stage: t < 1 ? t : 1 + then * 2, time })
      if (u.plant) { // it swells inside the shoot, reaches the shoot's own height at 1, and goes on from there
        const o = over.then(then), k = t < 1 ? smooth(0.86, 1, t) : 1; u.plant.visible = k > 0; if (k > 0) { u.plant.scale.setScalar(Math.max(1e-6, o.scale * k)); u.plant.position.set(0, o.at[1] * k, 0); setAge(u.plant, o.age) }
      }
      const d = sprout.userData.data; u.height = then > 0 && full ? over.height + (full.height - over.height) * smooth(0, 1, then) : S + (d.sprout.tall * 1.35 - S) * smooth(0.45, 0.95, g); return group
    },
    dispose() { for (const m of [sprout, u.plant]) if (m) m.geometry.dispose() },
  })
  return u.set(0)
}
