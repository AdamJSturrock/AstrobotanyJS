// A whole alien world, drawn: createWorld({ seed }). The plan (src/world/) says what is where; this shows it in parts that each have a switch:
// terrain, water, sky, plants, rocks, turf and weather. Off costs nothing: what is not wanted is never built, what is hidden is not drawn.
import * as THREE from 'three/webgpu'
import '../index.js' // so the families are registered
import { createWorldPlan } from '../world/index.js'
import { createAir, createSky } from './world-air.js'
import { createLand, geometryOf, landMaterial, liquidMaterial } from './world-ground.js'
import { createWorldPlants, createWorldTurf } from './world-plants.js'
import { createWeather, WEATHERS } from './world-weather.js'
import { world as flora } from './material.js'

/** How much a world may cost. mesh: weight of plants close by. near: how soon the light copies take over. reach: how far plants stand. cards:
 *  size of the far pictures. split: how soon the land gets finer. shadows: 0 none, 1 near plants, 2 and further ones. turf: 0 none, 0.6 near, 1 all. */
export const WORLD_QUALITY = {
  low: { mesh: 0.5, near: 0.6, reach: 0.6, cards: 0.7, blend: 1, deep: false, split: 0.75, shadows: 0, map: 0, turf: 0, drops: 1500 },
  medium: { mesh: 0.8, near: 0.8, reach: 0.8, cards: 1, blend: 3, deep: false, split: 1.05, shadows: 1, map: 1024, turf: 0.6, drops: 3000 },
  high: { mesh: 1.5, near: 1.1, reach: 1, cards: 1.7, blend: 3, deep: true, split: 1.6, shadows: 2, map: 2048, turf: 1, drops: 6000 },
}
const PARTS = ['terrain', 'water', 'sky', 'plants', 'rocks', 'turf', 'weather']

/**
 * createWorld({ seed, planet, plan, renderer, scene, quality, parts, time, weather, ground }) -> world.
 *   renderer: needed for the far cards of plants; without it far plants stay light meshes. scene: joins it at once (attach() does it later).
 *   quality: 'low' | 'medium' | 'high' or your own numbers. parts: { plants: false, ... } leaves a part out for good; world.show(name, on) hides it.
 *   time: 0 midnight .. 0.5 noon. weather: one of plan.climate.weather. ground: team ground's baked maps { flat, slope, low } for this planet.
 * world: { group, plan, parts, ready(onStep), update(camera, dt), setTime, setWeather, show, attach, height, stats, on, dispose }.
 * The land is there after `await world.ready()`; plants come one species at a time while you are already walking.
 */
export function createWorld({ seed = 1, planet, plan = null, size, detail, renderer = null, scene = null, quality = 'medium', parts = {}, time = 0.34, weather = 'clear', ground = null } = {}) {
  const from = performance.now(), q = typeof quality === 'string' ? WORLD_QUALITY[quality] ?? (() => { throw new RangeError(`Unknown quality "${quality}". Known: ${Object.keys(WORLD_QUALITY).join(', ')}`) })() : { ...WORLD_QUALITY.medium, ...quality }, on = Object.fromEntries(PARTS.map(k => [k, parts[k] ?? true])); if (!q.turf) on.turf = false
  const P = plan ?? createWorldPlan({ seed, planet, size, detail }), planned = performance.now() - from, { climate } = P, group = new THREE.Group(), out = {}; group.name = `world ${P.seed}`
  // The star stands to one side of the first view, so its light rakes across the land instead of flattening it.
  climate.azimuth ??= -P.spawn.yaw - 0.75; climate.ahead ??= P.spawn.yaw; const air = createAir(climate), { uniforms: u } = air
  if (P.land.sky) u.base.value = 0
  const { sunLight, fill } = air; group.add(sunLight, sunLight.target, fill)
  if (q.shadows) { sunLight.castShadow = true; const c = sunLight.shadow.camera, r = q.shadows > 1 ? 60 : 38; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sunLight.shadow.mapSize.set(q.map, q.map); sunLight.shadow.bias = -0.0006; sunLight.shadow.normalBias = 0.09 }
  const stone = on.terrain || on.rocks ? landMaterial(air, { maps: ground }) : null, land = on.terrain || on.water ? createLand(P, { land: stone ?? landMaterial(air), water: on.water && climate.liquid ? liquidMaterial(air) : null }, { split: q.split }) : null
  if (land) { if (on.terrain) group.add(out.terrain = land.land); if (on.water) group.add(out.water = land.water) }
  const marks = new THREE.Group(); marks.name = 'landmarks'; if (on.terrain) { for (const m of P.landmarks) if (m.mesh) { const d = m.mesh(), mesh = new THREE.Mesh(geometryOf(d), stone); mesh.castShadow = mesh.receiveShadow = true; mesh.name = m.name; mesh.userData.triangles = d.triangles; mesh.userData.landmark = m; marks.add(mesh) } land.land.add(marks) }
  if (on.sky) group.add(out.sky = createSky(air))
  const life = on.plants || on.rocks ? createWorldPlants(P, { renderer, quality: q }) : null; if (life) { if (on.plants) group.add(out.plants = life.plants); if (on.rocks) group.add(out.rocks = life.rocks) }
  const turf = on.turf && climate.lush > 0.15 ? createWorldTurf(P, { quality: q }) : null; if (turf) group.add(out.turf = turf.group)
  const wet = on.weather ? createWeather(air, { count: q.drops }) : null; if (wet) group.add(out.weather = wet.mesh)
  const queue = life ? P.species.filter(s => s.layer === 3 ? on.rocks : on.plants).sort((a, b) => [0, 1, 3, 2].indexOf(a.layer) - [0, 1, 3, 2].indexOf(b.layer) || b.share - a.share) : [], heard = { plant: [], grown: [] }
  let now = time, sky = { storm: 0, wind: 1 }, goal = sky, host = null, firstMs = 0, wait = 0
  life?.on((field, species, kind) => heard.plant.forEach(f => f(field, species, kind)))
  const setTime = t => { now = ((t % 1) + 1) % 1; air.setDay(now, sky.storm) }
  const world = {
    group, plan: P, parts: out, air, seed: P.seed, quality: q,
    get time() { return now }, setTime,
    /** 'rain', 'snow' ... from plan.climate.weather, or any of WEATHERS. amount 0..1. */
    setWeather(name, amount = 1) { if (wet) goal = wet.set(name, amount); else goal = { storm: WEATHERS[name].storm * amount, wind: 1 }; return world },
    get weather() { return wet?.name ?? 'clear' },
    /** show('water', false) hides a part, show('water', true) brings it back. */
    show(name, shown = true) { if (!PARTS.includes(name)) throw new RangeError(`A world has no part "${name}". Parts: ${PARTS.join(', ')}`); if (out[name]) out[name].visible = shown; return world },
    /** Puts the world in a scene, with its haze. */
    attach(s) { host = s; s.add(group); s.fogNode = on.sky ? air.fogNode : null; return world },
    height: P.height,
    /** Builds the land round the camera (or the arrival). step(share) is called as it goes, and the page may breathe between. */
    async ready(camera = null, step = null) {
      const t = performance.now(), c = camera ?? { position: new THREE.Vector3(P.spawn.x, P.spawn.y + 1.7, P.spawn.z) }; if (land) for (let most = 0, left; (left = land.update(c, 14)) > 0;) { most = Math.max(most, left); step?.(1 - left / most); await new Promise(r => setTimeout(r)) } firstMs = performance.now() - t; return world
    },
    /** Grows the next species. Returns how many are still to come. update() does it for you, one at a time, unless told `grow: false`. */
    growNext(live = false) { const s = queue.shift(); if (s) { life.add(s, live); heard.grown.forEach(f => f(s, queue.length)) } return queue.length },
    /** Finishes everything at once for this camera: for a picture or a test, not for a game. */
    async settle(camera) { await world.ready(camera); while (queue.length) { world.growNext(); await new Promise(r => setTimeout(r)) } for (let i = 0; i < 3; i++) { world.update(camera, 9, { grow: false }); life?.update(camera, 9, 1e9); turf?.bake(1e9) } return world },
    /** Once a frame, before rendering. */
    update(camera, dt = 1 / 60, { grow = true } = {}) {
      const ease = 1 - Math.exp(-dt * 0.9); sky = { storm: sky.storm + (goal.storm - sky.storm) * ease, wind: sky.wind + (goal.wind - sky.wind) * ease }; air.setDay(now, sky.storm); flora.strength.value = climate.wind.speed * sky.wind; flora.direction.value = climate.wind.angle
      if (land) { land.update(camera, 5); } if (grow && queue.length && ++wait > 3) { world.growNext(true); wait = 0 } life?.update(camera, dt); if (turf) { turf.bake(queue.length ? 2 : 5); turf.update(camera) }
      if (out.sky) { out.sky.position.copy(camera.position); out.sky.scale.setScalar(camera.far * 0.94) }
      // Shadows follow you in whole steps of their own pixels, so their edges do not crawl.
      const s = sunLight.shadow.camera.right * 2 / (q.map || 1) * 8, p = camera.position, x = Math.round(p.x / s) * s, y = Math.round(p.y / s) * s, z = Math.round(p.z / s) * s; sunLight.target.position.set(x, y, z); sunLight.position.normalize().multiplyScalar(200).add(sunLight.target.position); sunLight.target.updateMatrixWorld()
    },
    on(type, f) { (heard[type] ?? (() => { throw new RangeError('A world tells of: plant, grown') })()).push(f); if (type === 'plant') life?.on(f); return world },
    /** What is drawn now: triangles and draws by part, and how long things took to make. */
    stats() { const l = land?.stats() ?? { chunks: 0, triangles: 0, water: 0, ms: 0 }, p = life?.stats() ?? { species: 0, copies: 0, triangles: 0, draws: 0, ms: 0 }; return { seed: P.seed, land: l, landmarks: marks.children.reduce((s, m) => s + m.userData.triangles, 0), plants: p, turf: turf ? turf.group.children.filter(m => m.visible).reduce((s, m) => s + m.count * m.geometry.index.count / 3, 0) : 0, planMs: Math.round(planned), landMs: Math.round(firstMs), toGrow: queue.length } },
    dispose() { land?.dispose(); life?.dispose(); turf?.dispose(); wet?.dispose(); marks.children.forEach(m => m.geometry.dispose()); out.sky?.geometry.dispose(); out.sky?.material.dispose(); stone?.dispose(); if (host) { host.fogNode = null } group.removeFromParent() },
  }
  setTime(time); if (weather !== 'clear') world.setWeather(weather); if (scene) world.attach(scene); return world
}
