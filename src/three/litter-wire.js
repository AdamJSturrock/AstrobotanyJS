// features: { litter: true } on a plant in a scene: its own leaves on the ground round it. The code comes when a plant first asks.
import { wire } from '../features.js'
wire('litter', async (plant, options, d) => {
  const { createLitter } = await import('./litter.js'), wide = Math.max(d.max[0] - d.min[0], d.max[2] - d.min[2], d.height * 0.5)
  const litter = createLitter(d, { size: Math.min(60, wide * 2.4), texture: 512, heaps: [{ x: 0, z: 0, r: d.height * 0.03, h: d.height * 0.02 }], ...(options === true ? {} : options) }); if (litter.ground) litter.ground.onBeforeRender = (_r, _s, camera) => litter.update(camera)
  plant.add(litter); plant.userData.litter = litter
})
