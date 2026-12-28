// A whole alien world, drawn: createWorld({ seed }). The plan (src/world/) says what is where; this shows it in parts that each have a switch:
// terrain, water, sky, plants, rocks, turf, weather, ground (living ground up close), litter, effects, shells, loose (pebbles and what the ground sheds) and door. Off costs nothing: what is not wanted is never built, what is hidden is not drawn.
import * as THREE from 'three/webgpu'
import '../index.js' // so the families are registered
import { createWorldPlan } from '../world/index.js'
import { createAir, createSky } from './world-air.js'
import { createLand, geometryOf, landMaterial, liquidMaterial } from './world-ground.js'
import { createWorldPlants, createWorldTurf } from './world-plants.js'
import { createWeather, WEATHERS } from './world-weather.js'
import { createBeach, createDoor, createFalls, createLifeInAir } from './world-extras.js'
import { createContact, createScatter } from './world-contact.js'
import { createTuning } from './governor.js'
import { groundSet } from '../ground/index.js'
import { crew as createCrew } from '../world/grower.js'
import { smooth } from '../core/math.js'
import { world as flora } from './material.js'

/** How much a world may cost. budget: triangles in all its plants at once. mesh: weight of plants close by. near: how soon the light copies take over. reach: how far plants stand. cards:
 *  size of the far pictures. split: how soon the land gets finer. shadows: 0 none, 1 near plants, 2 and further ones. turf: how thick the grass is, 0 none. */
export const WORLD_QUALITY = {
  low: { budget: 300000, mesh: 0.85, near: 0.95, reach: 0.75, cards: 1.15, views: 5, blend: 1, deep: false, plain: true, split: 0.75, levels: 6, shadows: 1, map: 1024, turf: 0.55, drops: 1500, baked: 512, effects: 'low', most: 5, lenses: 2 },
  medium: { budget: 480000, mesh: 0.8, near: 0.8, reach: 0.8, cards: 1, views: 6, blend: 3, deep: false, plain: false, split: 1.05, levels: 6, shadows: 1, map: 1024, turf: 0.8, drops: 3000, baked: 512, effects: 'medium', most: 10, lenses: 4 },
  high: { budget: 1.4e6, mesh: 1.5, near: 1.1, reach: 1, cards: 1.7, views: 6, blend: 3, deep: true, plain: false, split: 1.6, levels: 6, shadows: 2, map: 2048, turf: 1.3, drops: 6000, baked: 512, effects: 'high', most: 18, lenses: 8 },
}
const PARTS = ['terrain', 'water', 'sky', 'plants', 'rocks', 'turf', 'weather', 'ground', 'litter', 'effects', 'shells', 'loose', 'door']

/**
 * createWorld({ seed, planet, plan, renderer, scene, quality, parts, time, weather, ground }) -> world.
 *   renderer: needed for the far cards of plants; without it far plants stay light meshes. scene: joins it at once (attach() does it later).
 *   quality: 'low' | 'medium' | 'high' or your own numbers. parts: { plants: false, ... } leaves a part out for good; world.show(name, on) hides it.
 *   time: 0 midnight .. 0.5 noon. weather: one of plan.climate.weather. ground: team ground's baked maps { flat, slope, low, patch } for this planet.
 * world: { group, plan, parts, ready(onStep), update(camera, dt), setTime, setWeather, show, attach, height, stats, on, dispose }.
 *   worker: where src/world/worker.js is served (a URL), or false to do everything on the page. crew: how many workers, 2.
 * The land is there after `await world.ready()`; plants come one species at a time while you are already walking.
 */
export function createWorld({ seed = 1, planet, plan = null, size, detail, renderer = null, scene = null, quality = 'medium', parts = {}, time = 0.34, weather = 'clear', ground = null, worker = null, crew: hands = 2 } = {}) {
  const from = performance.now(), full = typeof quality === 'string' ? WORLD_QUALITY[quality] ?? (() => { throw new RangeError(`Unknown quality "${quality}". Known: ${Object.keys(WORLD_QUALITY).join(', ')}`) })() : { ...WORLD_QUALITY.medium, ...quality }, on = Object.fromEntries(PARTS.map(k => [k, parts[k] ?? true])), q = { ...full }; if (!q.turf) on.turf = false
  const P = plan ?? createWorldPlan({ seed, planet, size, detail }), planned = performance.now() - from, { climate } = P, group = new THREE.Group(), out = {}; group.name = `world ${P.seed}`
  // The star stands to one side of the first view, so its light rakes across the land instead of flattening it.
  climate.azimuth ??= -P.spawn.yaw - 0.75; const air = createAir(climate), { uniforms: u } = air
  if (P.land.sky) u.base.value = 0
  const { sunLight, fill } = air; group.add(sunLight, sunLight.target, fill)
  if (q.shadows) { sunLight.castShadow = true; const c = sunLight.shadow.camera, r = q.shadows > 1 ? 60 : 38; Object.assign(c, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sunLight.shadow.mapSize.set(q.map, q.map); sunLight.shadow.bias = -0.0006; sunLight.shadow.intensity = 0.68; sunLight.shadow.normalBias = 0.09 }
  // Growing and baking happen beside the page, so walking never waits for them.
  const crew = createCrew(worker === false ? null : worker ?? new URL('../world/worker.js', import.meta.url), hands), ask = q => crew.ask(q); let gone = false
  // Landmarks darken towards the ground they stand on.
  const footed = d => { for (let i = 0, k = 0; i < d.position.length; i += 3, k += 4) { const over = d.position[i + 1] - P.height(d.position[i], d.position[i + 2]); d.extra[k + 3] *= 0.3 + 0.7 * smooth(-0.2, 2.4, over) } }
  const baked = on.ground && !!q.baked, stone = on.terrain ? landMaterial(air, { sets: baked, plain: q.plain }) : null, land = on.terrain || on.water ? createLand(P, { land: stone ?? landMaterial(air, { plain: true }), water: on.water && climate.liquid ? liquidMaterial(air) : null }, { split: q.split, levels: q.levels }) : null
  if (land) { if (on.terrain) group.add(out.terrain = land.land); if (on.water) group.add(out.water = land.water) }
  const built = [], marks = new THREE.Group(); marks.name = 'landmarks'; if (on.terrain) { for (const m of P.landmarks) if (m.mesh) { const d = m.mesh(); if (m.kind !== 'isle') { built.push(d); footed(d) } const mesh = new THREE.Mesh(geometryOf(d), stone); mesh.castShadow = mesh.receiveShadow = true; mesh.name = m.name; mesh.userData.triangles = d.triangles; mesh.userData.landmark = m; marks.add(mesh) } land.land.add(marks) }
  if (on.sky) group.add(out.sky = createSky(air))
  const life = on.plants || on.rocks ? createWorldPlants(P, { renderer, quality: q, air, crew }) : null; if (life) { if (on.plants) group.add(out.plants = life.plants); if (on.rocks) group.add(out.rocks = life.rocks) }
  const turf = on.turf && climate.lush > 0.15 ? createWorldTurf(P, { quality: q, air }) : null; if (turf) group.add(out.turf = turf.group)
  const wet = on.weather ? createWeather(air, { count: q.drops }) : null; if (wet) group.add(out.weather = wet.mesh)
  const queue = life ? P.species.filter(s => s.layer === 3 ? on.rocks : on.plants).sort((a, b) => [0, 1, 3, 2].indexOf(a.layer) - [0, 1, 3, 2].indexOf(b.layer) || b.share - a.share) : [], heard = { plant: [], grown: [], door: [], ground: [] }
  const falls = on.water && P.falls.length ? createFalls(P, air, stone) : null; if (falls) land.water.add(falls.group)
  const beach = on.shells && life && on.terrain ? createBeach(P, { crowd: life.crowd, ask }) : null; if (beach) group.add(out.shells = beach.group)
  const set = ground ?? groundSet(P.planet, { seed: P.seed }), contact = stone && land && on.terrain ? createContact(P, stone, life, built, () => loose) : null, loose = on.loose && life && on.terrain && !ground ? createScatter(P, { set, life, air, stone, sets: baked, plain: q.plain, reach: q.plain ? 10 : 16, thick: q.plain ? 1 : 1.5, room: q.plain ? 260 : 700 }) : null; if (loose) group.add(out.loose = loose.group)
  const airborne = on.effects && life ? createLifeInAir(P, life, { quality: q.effects, most: q.most }) : null; if (airborne) group.add(out.effects = airborne.object)
  const door = on.door && on.terrain ? createDoor(P, { ask, light: q.shadows > 0, onEnter: (to, e) => heard.door.forEach(f => f(to, e)) }) : null; if (door) group.add(out.door = door.group)
  /** Bakes the ground of this planet, then lays it. Leaves come from the commonest tree that has any. */
  async function layGround() {
    const maps = {}, leafy = P.species.find(s => s.role === 'canopy') ?? P.species[0]
    await Promise.all(['flat', 'slope', 'low', 'patch'].map(async k => { const g = set[k]; if (g) maps[k] = g.colour ? g : await ask({ job: 'ground', recipe: g, size: q.baked }) })); if (gone) return; stone.lay(maps)
    // Leaves take longest to paint, so the ground does not wait for them. They come last of all the work.
    if (on.litter) maps.litter = await ask({ job: 'litter', genome: leafy.genome, size: q.baked, soil: [climate.colours.soil, climate.colours.sand] }) ?? undefined; if (!gone && maps.litter) stone.lay(maps)
  }
  let now = time, sky = { storm: 0, wind: 1 }, goal = sky, host = null, firstMs = 0, wait = 0
  life?.on((field, species, kind) => heard.plant.forEach(f => f(field, species, kind)))
  let pending = queue.length, laid = null, started = false
  /** Hands the crew its work: the ground first, then trees, understorey, stones and herbs. */
  function start() {
    if (started) return; started = true; if (baked && stone) laid = layGround().then(() => heard.ground.forEach(f => f()), e => console.warn('The living ground was not baked:', e))
    for (const s of queue) ask(life.jobOf(s)).then(d => { if (!gone) arrived.push([s, d]) }, e => { pending--; console.warn(`${s.family} did not grow:`, e) })
  }
  // What a governor may take away and give back while you walk (governor.js): numbers only, so no shader is made again.
  const dial = createTuning(['shadows', 'turf', 'plants', 'reach', 'ground', 'effects']), last = { ...dial.value }; let beat = 0, none = false
  function tuned(now = false) {
    const v = dial.value, far = Object.keys(v).some(k => Math.abs(v[k] - last[k]) > 0.05 || v[k] !== last[k] && v[k] === dial.goal[k]); if (!far && !now) return; Object.assign(last, v)
    q.budget = full.budget * v.plants ** 1.5; q.reach = full.reach * v.reach; life?.touch(); if (turf) turf.keep = v.turf ** 1.7; if (loose) loose.keep = v.turf * 0.8 + 0.2 * v.plants - (v.turf < 1 ? 0.1 : 0); if (stone?.fine) stone.fine.value = v.ground; if (airborne) airborne.object.visible = v.effects > 0.05 && airborne.wanted !== false; if (wet) wet.thin(v.effects * 0.7 + 0.3)
  }
  /** Shadows: half the size, then only of what is near, then not in every frame, then none. */
  function shade() { if (!full.shadows) return; const s = dial.goal.shadows, map = full.map * (s < 1 ? 0.5 : 1), e = sunLight.shadow; if (q.map !== map) { q.map = map; e.mapSize.set(map, map); life?.casts(s < 1 ? 1 : full.shadows) } if (!s !== none) { none = !s; life?.casts(none ? 0 : 1); marks.children.forEach(o => { o.castShadow = !none }); e.needsUpdate = true } e.autoUpdate = s > 0.4; if (s && s <= 0.4 && ++beat % 3 === 0) e.needsUpdate = true }
  const arrived = [], setTime = t => { now = ((t % 1) + 1) % 1; air.setDay(now, sky.storm) }
  const world = {
    group, plan: P, parts: out, air, seed: P.seed, quality: q,
    get time() { return now }, setTime,
    /** 'rain', 'snow' ... from plan.climate.weather, or any of WEATHERS. amount 0..1. */
    setWeather(name, amount = 1) { if (wet) goal = wet.set(name, amount); else goal = { storm: WEATHERS[name].storm * amount, wind: 1 }; return world },
    get weather() { return wet?.name ?? 'clear' },
    /** show('water', false) hides a part, show('water', true) brings it back. */
    show(name, shown = true) { if (!PARTS.includes(name)) throw new RangeError(`A world has no part "${name}". Parts: ${PARTS.join(', ')}`); if (out[name]) out[name].visible = shown; if (name === 'effects' && airborne) { airborne.wanted = shown; out.effects.visible = shown && dial.value.effects > 0.05 } return world },
    /** tune(step): any of shadows, turf, plants, reach, ground and effects, 0..1 of what this quality spends, as in GOVERNOR_STEPS. It glides there; now: at once. */
    tune(step, now = false) { dial.to(step, now); shade(); if (now) tuned(true); return world },
    /** Puts the world in a scene, with its haze. */
    attach(s) { host = s; s.add(group); s.fogNode = on.sky ? air.fogNode : null; return world },
    height: P.height,
    /** Builds the land round the camera (or the arrival). step(share) is called as it goes, and the page may breathe between. It is done as soon as there is
     *  a whole picture; the last fine squares follow while you walk. */
    async ready(camera = null, step = null) {
      const t = performance.now(), c = camera ?? { position: new THREE.Vector3(P.spawn.x, P.spawn.y + 1.7, P.spawn.z) }; if (land) for (let n = 0; ; n++) { const left = land.update(c, 24); step?.(Math.min(1, (n + 1) / (n + 1 + left / 7))); if (!left || land.whole(c)) break; await new Promise(r => setTimeout(r)) } firstMs = performance.now() - t; start(); return world
    },
    /** Finishes everything at once for this camera: for a picture or a test, not for a game. */
    async settle(camera) {
      await world.ready(camera); while (land?.update(camera, 60)) await new Promise(r => setTimeout(r)); while (pending > 0) { world.update(camera, 0.1); await new Promise(r => setTimeout(r, 8)) } await laid; if (life) for (const k of life.kinds) k.age = 0.999
      for (let i = 0; i < 3; i++) { world.update(camera, 9); life?.update(camera, 9, 1e9); turf?.update(camera, 1e9); loose?.update(camera, 1e9); contact?.touch(); contact?.update(camera, 1e9) } return world
    },
    /** Once a frame, before rendering. */
    update(camera, dt = 1 / 60) {
      const ease = 1 - Math.exp(-dt * 0.9); sky = { storm: sky.storm + (goal.storm - sky.storm) * ease, wind: sky.wind + (goal.wind - sky.wind) * ease }; air.setDay(now, sky.storm); flora.strength.value = climate.wind.speed * sky.wind; flora.direction.value = climate.wind.angle
      if (dial.glide(dt)) tuned(); shade(); const spare = q.plain ? 3 : 5; land?.update(camera, spare)
      // A grown species is taken in between frames, one at a time: its card is photographed then, which takes a moment.
      if (arrived.length && ++wait > 2) { const [s, d] = arrived.shift(); life.add(s, d, true); pending--; wait = 0; heard.grown.forEach(f => f(s, pending)) }
      life?.update(camera, dt, spare); turf?.update(camera, spare * 0.6); beach?.update(camera); contact?.update(camera); loose?.update(camera, spare * 0.4); airborne?.update(camera, dt); if (host && renderer) door?.update(renderer, host, camera, dt)
      // Rain soaks in within half a minute and dries slowly; snow settles and melts the same way.
      const w = wet?.name, a = wet?.amount ?? 0, soak = (w === 'rain' || w === 'storm') && climate.liquid?.kind !== 'lava' ? a : 0, fall = w === 'snow' ? a : 0, slow = (v, to, up, down) => v + (to - v) * (1 - Math.exp(-dt / (to > v ? up : down))); u.wet.value = slow(u.wet.value, soak, 9, 25); u.snowed.value = slow(u.snowed.value, fall * 0.85, 16, 20)
      if (out.sky) { out.sky.position.copy(camera.position); out.sky.scale.setScalar(camera.far * 0.94) }
      // Shadows follow you in whole steps of their own pixels, so their edges do not crawl.
      const s = sunLight.shadow.camera.right * 2 / (q.map || 1) * 8, p = camera.position, x = Math.round(p.x / s) * s, y = Math.round(p.y / s) * s, z = Math.round(p.z / s) * s; sunLight.target.position.set(x, y, z); sunLight.position.normalize().multiplyScalar(200).add(sunLight.target.position); sunLight.target.updateMatrixWorld()
    },
    on(type, f) { (heard[type] ?? (() => { throw new RangeError('A world tells of: plant, grown, ground, door') })()).push(f); if (type === 'plant') life?.on(f); return world },
    /** Everything for a game engine as one ZIP (exportWorldKit), made beside the page. */
    download(options = {}) { return P.kit ? ask({ job: 'kit', plan: P.kit, options }) : Promise.reject(new Error('This world was made from a plan of its own: call exportWorldKit(plan) yourself.')) },
    /** What is drawn now: triangles and draws by part, and how long things took to make. */
    stats() { const l = land?.stats() ?? { chunks: 0, triangles: 0, water: 0, ms: 0 }, p = life?.stats() ?? { species: 0, copies: 0, triangles: 0, draws: 0, ms: 0 }; return { seed: P.seed, land: l, landmarks: marks.children.reduce((s, m) => s + m.userData.triangles, 0), plants: p, turf: turf?.stats() ?? 0, shells: beach?.stats() ?? 0, loose: loose?.stats() ?? 0, textures: Math.round(((stone?.memory ?? 0) + (contact?.memory ?? 0)) / 1e5) / 10, planMs: Math.round(planned), landMs: Math.round(firstMs), toGrow: pending } },
    dispose() { gone = true; crew.dispose(); falls?.dispose(); beach?.dispose(); loose?.dispose(); contact?.dispose(); airborne?.dispose(); door?.dispose(); land?.dispose(); life?.dispose(); turf?.dispose(); wet?.dispose(); marks.children.forEach(m => m.geometry.dispose()); out.sky?.geometry.dispose(); out.sky?.material.dispose(); stone?.dispose(); if (host) { host.fogNode = null } group.removeFromParent() },
  }
  setTime(time); if (weather !== 'clear') world.setWeather(weather); if (scene) world.attach(scene); return world
}
