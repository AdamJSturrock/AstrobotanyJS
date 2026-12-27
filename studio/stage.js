// The room the plant stands in: light, ground, air or water, and the picture itself.
import * as THREE from 'three/webgpu'
import { cameraPosition, color, emissive, float, Fn, fract, hash, instanceIndex, mix, mrt, normalWorld, output, pass, positionLocal, positionWorld, screenUV, sin, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { createCinematicDof } from '../src/three/cinema.js'
import { detailTexture } from '../src/three/detail.js'
import { clearTouches, clock, release, setNight, step, stepGlow, touch, VIEWS, world } from '../src/three/material.js'
import { CALM, senses, signal, wander } from '../src/motion.js'
import { causticNet, createUnderwater } from './underwater.js'

const C = h => new THREE.Color(h)
export const SCENES = {
  Studio: { lamp: 0.1, sky: '#77736a', low: '#4a443c', ground: '#5d554b', sun: ['#fff1dc', 3.6], rim: ['#bcd4ff', 1.6], env: 0.55, glow: 0.9, bloom: 0.35, dust: 0, caustic: 0, exposure: 1, medium: -1 },
  Night: { lamp: 0.22, sky: '#0b1026', low: '#05070f', ground: '#0c1018', sun: ['#8fa8ff', 0.55], rim: ['#5f7dff', 0.9], env: 0.1, glow: 2.6, bloom: 0.75, dust: 1, caustic: 0, exposure: 1.15, medium: -1 },
  Reef: { lamp: 0.25, sky: '#0e6f8f', low: '#063348', ground: '#3d6a66', sun: ['#c9fff6', 3], rim: ['#4fd0ff', 1.4], env: 0.45, glow: 1.4, bloom: 0.5, dust: 0.7, caustic: 1, exposure: 1, medium: 1 },
  Dusk: { lamp: 0.25, sky: '#c06a5a', low: '#3b2046', ground: '#4d3346', sun: ['#ffb27a', 3.4], rim: ['#8f6bff', 2.2], env: 0.4, glow: 1.5, bloom: 0.5, dust: 0.5, caustic: 0, exposure: 1, medium: -1 },
  Abyssal: { lamp: 0.26, sky: '#072a33', low: '#020c10', ground: '#061c22', sun: ['#ffd9c2', 1.1], rim: ['#6ce8d8', 1.4], env: 0.14, glow: 2.2, bloom: 0.72, dust: 0.9, caustic: 0, exposure: 1.12, medium: -1 },
  Microscope: { lamp: 0.28, sky: '#030406', low: '#000000', ground: '#040507', sun: ['#ffe4b0', 0.9], rim: ['#ff8a3d', 1.8], env: 0.06, glow: 2.8, bloom: 0.82, dust: 1, caustic: 0, exposure: 1.18, medium: -1 },
}

export async function createStage(canvas) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance', trackTimestamp: /[?&#]bench\b/.test(location.href) }); await renderer.init()
  let sharp = 1; const ratio = () => Math.min(devicePixelRatio, 2), soften = () => ratio() <= 1 ? ratio() : Math.max(1, ratio() * sharp) // sharp: see studio/pace.js
  renderer.setPixelRatio(ratio()); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.02, 400), controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: Math.PI * 0.62, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoRotateSpeed: 0.5 })
  canvas.addEventListener('pointerdown', () => controls.autoRotate = false)

  const u = { sky: uniform(C('#777')), low: uniform(C('#444')), ground: uniform(C('#555')), size: uniform(5), caustic: uniform(0), dust: uniform(0), solid: uniform(1), vein: uniform(new THREE.Color('#7fe')) }
  scene.backgroundNode = Fn(() => { const d = screenUV.sub(vec2(0.5, 0.42)).length(); return vec4(mix(u.sky, u.low, smoothstep(0.05, 0.95, d)), 1) })()

  // Light from soft boxes, baked once into an environment.
  const room = new THREE.Scene(), box = (c, i, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m) }
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: '#4a4c52', side: THREE.BackSide }))); box('#fff4e4', 9, [-6, 7, 5], [6, 4]); box('#cfe0ff', 5, [8, 4, -3], [3, 8]); box('#ffffff', 4, [0, 9, 0], [8, 8]); box('#ffd9b8', 2, [0, -6, 4], [12, 5])
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture

  const sun = new THREE.DirectionalLight('#fff', 3), rim = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; const lamp = new THREE.PointLight('#fff', 0, 0, 2); scene.add(sun, sun.target, rim, rim.target, lamp)

  // Ground: a worn floor that fades into the backdrop, with moving light when under water.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ roughness: 0.95, transparent: true })); floor.receiveShadow = true; floor.renderOrder = -1; scene.add(floor)
  const map = detailTexture(), g = positionWorld.xz.div(u.size), away = positionLocal.xz.length()
  floor.material.colorNode = vec4(u.ground.mul(texture(map, g.mul(1.3)).x.mul(0.5).add(texture(map, g.mul(7)).x.mul(0.25)).add(0.62)), smoothstep(1, 0.25, away).mul(u.solid)); floor.material.emissiveNode = vec3(0.35, 0.75, 0.7).mul(causticNet(g, 1.6, map, world.time).max(1e-4).pow(3)).mul(u.caustic).mul(0.55).mul(smoothstep(0.9, 0.1, away)).add(u.vein.mul(stepGlow(positionWorld)).mul(0.35).mul(world.glow))

  // Drifting motes: spores in air, plankton in water.
  const motes = new THREE.Sprite(new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), n = 260, r = k => hash(instanceIndex.add(k)); motes.count = n; motes.frustumCulled = false; scene.add(motes)
  const t = time.mul(0.02); motes.material.positionNode = vec3(fract(r(1).add(t.mul(r(5).add(0.3)))).sub(0.5).mul(2.6), fract(r(2).add(t.mul(r(6)).mul(0.8))).mul(1.5), fract(r(3).add(t.mul(r(7).mul(0.5)))).sub(0.5).mul(2.6)).mul(u.size).add(vec3(sin(time.mul(0.6).add(r(8).mul(20))).mul(0.02).mul(u.size), 0, 0)); motes.material.scaleNode = r(4).pow(3).mul(0.011).add(0.003).mul(u.size)
  motes.material.colorNode = vec4(mix(vec3(0.5, 1, 0.9), vec3(1, 0.85, 0.5), r(9)).mul(2), smoothstep(0.5, 0, uv().sub(0.5).length()).mul(u.dust).mul(sin(time.mul(r(10).add(0.4)).add(r(11).mul(6.28))).mul(0.5).add(0.5)).mul(0.6))

  // A touch: the pointer near the plant is a hand. It begins when it comes within the plant's reach and lets go when it leaves,
  // goes out of reach or rests a while; the plant then recovers where it was touched. Steps on the floor light it and, for
  // plants that sense far, startle them too.
  const level = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), foot = new THREE.Vector3(), lastFoot = new THREE.Vector3(1e9, 0, 0); let lastStep = 0, moved = 0
  const ray = new THREE.Raycaster(), aim = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3()
  const feel = at => { if (!plant || wall) return release(); const q = plant.userData.plant; if (plant.geometry.boundingBox.distanceToPoint(at) < world.feel.value * senses({ ...CALM, ...q })) { touch(at.x, at.y, at.z, 1, plant); moved = performance.now() } else release() }
  canvas.addEventListener('pointermove', e => { aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(aim, camera); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hit).negate(), controls.target); if (ray.ray.intersectPlane(plane, hit)) feel(hit); if (!wall && ray.ray.intersectPlane(level, foot) && performance.now() - lastStep > 110 && foot.distanceTo(lastFoot) > world.stepSize.value * 0.5) { step(foot.x, foot.z); lastFoot.copy(foot); lastStep = performance.now() } }); canvas.addEventListener('pointerleave', release)

  const pipeline = new THREE.RenderPipeline(renderer), view = pass(scene, camera, { samples: 4 }); view.setMRT(mrt({ output, emissive }).setBlendMode('emissive', new THREE.BlendMode(THREE.MaterialBlending))) // glow blends as its picture does
  const halo = bloom(view.getTextureNode('emissive'), 0.5, 0.75, 0.28), plainOut = view.getTextureNode('output').add(halo)
  pipeline.outputNode = plainOut

  // Lazy Cinematic DoF (three-cinematic-dof) — zero GPU overhead when disabled.
  const cinState = { enabled: false, preset: 'Portrait', fStop: 2.0, focus: 5 }
  let cinView = null, cinHalo = null, cinDof = null, cinOut = null
  const syncCinemaOutput = () => {
    const active = cinState.enabled && !wall && !field
    if (active && !cinDof) {
      cinView = pass(scene, camera, { samples: 0 }); cinView.setMRT(mrt({ output, emissive }).setBlendMode('emissive', new THREE.BlendMode(THREE.MaterialBlending)))
      cinHalo = bloom(cinView.getTextureNode('emissive'), halo.strength.value, 0.75, 0.28)
      cinDof = createCinematicDof(cinView.getTextureNode('output'), cinView.getViewZNode(), camera, { preset: cinState.preset, fStop: cinState.fStop, halfResolution: true, kernelRadius: 5 })
      cinOut = vec4(cinDof.node.rgb.add(cinHalo.rgb), 1)
    }
    const want = active ? cinOut : plainOut
    if (pipeline.outputNode !== want) { pipeline.outputNode = want; pipeline.needsUpdate = true }
    if (cinHalo) cinHalo.strength.value = halo.strength.value
  }

  // A person, 1.8 m, to judge size by.
  const figure = new THREE.Group(), grey = new THREE.MeshStandardNodeMaterial({ color: '#b9b2a6', roughness: 0.9 }), limb = (pts, r) => { const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 12, r, 8), grey); m.castShadow = true; figure.add(m) }
  for (const x of [-1, 1]) { limb([[x * 0.1, 0.02, 0.04], [x * 0.1, 0.45, 0.01], [x * 0.085, 0.92, 0]], 0.062); limb([[x * 0.19, 1.42, 0], [x * 0.25, 1.14, 0.02], [x * 0.24, 0.84, 0.07]], 0.042) } { const t = new THREE.Mesh(new THREE.LatheGeometry([[0, 0.84], [0.15, 0.86], [0.155, 0.98], [0.13, 1.12], [0.18, 1.34], [0.16, 1.46], [0.06, 1.5], [0.05, 1.56], [0, 1.57]].map(v => new THREE.Vector2(...v)), 20), grey), h = new THREE.Mesh(new THREE.SphereGeometry(0.1, 18, 14), grey); t.scale.z = 0.62; h.scale.y = 1.22; h.position.y = 1.68; t.castShadow = h.castShadow = true; figure.add(t, h) } figure.visible = false; scene.add(figure)

  // Review shelves: every plant at the same size on its own place, lit alike.
  const shelf = { group: new THREE.Group(), cells: [], cols: 4, w: 1.5, h: 1.95, y: 0, goal: 0, boards: [] }, boardMat = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 }); boardMat.colorNode = vec4(u.ground.mul(texture(map, positionWorld.xz.mul(0.5)).x.mul(0.5).add(0.7)), 1); scene.add(shelf.group); shelf.group.visible = false
  const trail = [0, 0, 0]; let plant = null, fx = null, fxOn = false, overlay = null, tick = null, look = SCENES.Studio, wall = false, onWall = null, knobs = {}, field = null, roomBackground = scene.backgroundNode
  // Under-water atmosphere for Reef and ocean planets (depth tint, absorption, shafts, Snell's window, particles).
  const underwater = createUnderwater(scene, { mode: 'studio', airBackground: roomBackground, clock: world.time })
  const uwSunDir = new THREE.Vector3(-0.36, 0.84, 0.41).normalize(), uwTint = new THREE.Color(1, 1, 1)
  let inWater = false, useWaterTint = false
  const updateUnderwater = () => {
    if (!underwater.active) return
    uwSunDir.copy(sun.position).sub(sun.target.position)
    if (uwSunDir.lengthSq() > 1e-6) uwSunDir.normalize(); else uwSunDir.set(-0.36, 0.84, 0.41).normalize()
    const b = plant?.geometry.boundingBox, plantTop = b ? b.max.y + trail[1] : u.size.value * 0.6
    underwater.update({ camera, sunDir: uwSunDir, sunColor: sun.color, starTint: useWaterTint ? uwTint : null, size: u.size.value, plantTop, daylight: 1 })
  }
  const syncUnderwater = () => {
    const on = inWater && !wall && !field && (knobs.view ?? 'Full') === 'Full'
    underwater.setActive(on)
    if (field) return
    scene.backgroundNode = on ? underwater.backgroundNode : roomBackground
    scene.fogNode = on ? underwater.fogNode : null
    motes.visible = !wall && !on
    controls.maxPolarAngle = on ? Math.PI * 0.70 : Math.PI * 0.62
    if (on) updateUnderwater()
  }
  // Lights toggle fades world.glow over half a second, in Grow and Review alike.
  let lightsOn = true, sceneGlow = look.glow, litGlow = look.glow, glowFade = null, glowHook = null
  const emitGlow = v => { world.glow.value = v; glowHook?.(v, lightsOn) }
  const sceneLight = g => { sceneGlow = litGlow = g; if (glowFade) glowFade.to = lightsOn ? litGlow : 0; else emitGlow(lightsOn ? litGlow : 0) }
  const stepLights = now => {
    if (!glowFade) return
    const p = Math.min(1, Math.max(0, (now - glowFade.at) / 1000) / glowFade.dur), s = p * p * (3 - 2 * p), v = p >= 1 ? glowFade.to : glowFade.from + (glowFade.to - glowFade.from) * s
    if (p >= 1) glowFade = null
    emitGlow(v)
  }
  // The part of the window no panel covers.
  const measure = () => {
    const w = innerWidth, h = innerHeight, box = id => { const e = document.getElementById(id); return e && e.offsetHeight > 1 ? e : null }
    // Sides and foot come from the panels' resting place (studio/deck.js), not from where a slide has got to.
    let { l, r, b } = api.panels?.() ?? { l: 0, r: 0, b: 0 }, t = 0
    const south = box('south'), north = box('north'), side = l + r > w * 0.25 && w - l - r > 520
    if (south) b += south.offsetHeight + 10; if (north) t = side ? 12 : north.offsetTop + north.offsetHeight
    if (h < 480) { t = Math.min(t, 40); b = Math.min(b, h * 0.6) }
    l = l && l + 8; r = r && r + 8; t += 8; b += 8; return { l, r, t, b, w: Math.max(120, w - l - r), h: Math.max(110, h - t - b) }
  }
  // The clear space moves from one place to the next over a moment, and the camera keeps the plant as large in it as the hand left it.
  // held: how far off the camera stands for a plant to fill the space, the number the last fit or slide left it at.
  let pad = null, slide = null, held = 1; const clearing = () => pad ?? (pad = measure()), span = p => innerHeight / Math.min(p.h, p.w / 1.05), calm = matchMedia('(prefers-reduced-motion: reduce)')
  const stand = to => { const k = to / held; held = to; if (Math.abs(k - 1) > 1e-4) { camera.position.sub(controls.target).multiplyScalar(k).add(controls.target); controls.maxDistance *= k } }
  const aimAt = p => camera.setViewOffset(innerWidth, innerHeight, -(p.l - p.r) / 2, (p.b - p.t) / 2, innerWidth, innerHeight)
  const stepRoom = now => {
    if (!slide) return; const p = Math.min(1, (now - slide.at) / 280), e = p * p * (3 - 2 * p), { from, to, was } = slide
    pad = Object.fromEntries(Object.keys(to).map(q => [q, from[q] + (to[q] - from[q]) * e])); stand(was * (span(to) / was) ** e); aimAt(pad); if (p >= 1) slide = null
  }
  const area = () => { const c = clearing(); return { x: c.l, r: c.r, w: Math.max(160, innerWidth - c.l - c.r), h: innerHeight, t: c.t, b: c.b } }
  const free = m => { m.geometry.dispose(); m.parent?.remove(m) }
  const layShelf = () => {
    const A = area(); shelf.cols = Math.max(A.w < 360 ? 1 : 2, Math.min(8, Math.round(A.w / (A.w > 1400 ? 230 : 185)))); const rows = Math.max(1, Math.ceil(shelf.cells.length / shelf.cols)), per = shelf.cols * shelf.w / A.w
    shelf.boards.forEach(b => { shelf.group.remove(b); b.geometry.dispose() }); shelf.boards = Array.from({ length: rows }, (_, r) => { const b = new THREE.Mesh(new THREE.BoxGeometry(shelf.cols * shelf.w + 40, 0.03, 1.5), boardMat); b.position.set(0, -r * shelf.h - 0.015, 0); b.receiveShadow = true; shelf.group.add(b); return b })
    shelf.cells.forEach((c, i) => { c.x = (i % shelf.cols + 0.5 - shelf.cols / 2) * shelf.w; c.y = -Math.floor(i / shelf.cols) * shelf.h; if (c.mesh) seat(c) })
    camera.fov = 16; camera.aspect = A.w / A.h; camera.updateProjectionMatrix(); shelf.view = A.h * per; shelf.dist = shelf.view / 2 / Math.tan(camera.fov * Math.PI / 360); const px = shelf.view / A.h; shelf.top = 1.5 + Math.max(100, A.t + 44) * px - shelf.view / 2; shelf.bottom = Math.min(shelf.top, -(rows - 1) * shelf.h - 0.4 - Math.max(84, A.b + 12) * px + shelf.view / 2); shelf.goal = Math.max(shelf.bottom, Math.min(shelf.top, shelf.goal)); camera.near = 1; camera.far = shelf.dist * 3
    const z = shelf.view * 0.75; Object.assign(sun.shadow.camera, { left: -shelf.cols * shelf.w * 0.6, right: shelf.cols * shelf.w * 0.6, top: z, bottom: -z, near: 0.5, far: 40 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = 0.012
  }
  const seat = c => { const b = c.mesh.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), m = b.getCenter(new THREE.Vector3()), k = Math.min(1.34 / s.y, 1.3 / Math.max(s.x, s.z * 0.8)), lift = b.min.y > s.y * 0.12 ? 0.06 - b.min.y * k : 0; c.mesh.scale.setScalar(k); c.mesh.position.set(c.x - m.x * k, c.y + lift, -m.z * k) }
  const api = {
    renderer, scene, camera, controls, world, clock, pipeline, sun, underwater, /** The room's colours as nodes: sky, low, ground. */ room: u, get plant() { return plant }, get wall() { return wall }, get lights() { return lightsOn }, get inWater() { return inWater },
    look(name, over = {}) { look = SCENES[name]; setNight(name === 'Night' ? 1 : 0); Object.assign(knobs, over); u.sky.value.set(look.sky); u.low.value.set(look.low); u.ground.value.set(look.ground); u.caustic.value = look.caustic; u.dust.value = wall ? 0 : look.dust; sun.color.set(look.sun[0]); sun.intensity = look.sun[1]; rim.color.set(look.rim[0]); rim.intensity = look.rim[1]; scene.environmentIntensity = look.env; sceneLight(look.glow); halo.strength.value = look.bloom; if (cinHalo) cinHalo.strength.value = look.bloom; renderer.toneMappingExposure = look.exposure; world.medium.value = look.medium; inWater = look === SCENES.Reef; useWaterTint = false; api.view(knobs.view ?? 'Full') },
    setCinema(next = {}) {
      if ('enabled' in next) cinState.enabled = !!next.enabled
      if (next.preset) cinState.preset = next.preset
      if (next.fStop != null) cinState.fStop = next.fStop
      syncCinemaOutput()
      if (cinDof) cinDof.set({ preset: cinState.preset, fStop: cinState.fStop })
      return { ...cinState }
    },
    getCinema: () => ({ ...cinState }),
    /** Dress the room as a planet: its sky, its ground, the colour of its star. null goes back to the chosen scene. */
    planet(w) {
      if (!w) return api.look(Object.keys(SCENES).find(k => SCENES[k] === look))
      const T = w.planet.starTemperature, warm = Math.min(1, Math.max(0, (6500 - T) / 3800)), cool = Math.min(1, Math.max(0, (T - 6500) / 5000)), dim = Math.min(1, Math.max(0, (4200 - T) / 1400))
      u.sky.value.set(w.sky); u.low.value.set(w.low); u.ground.value.set(w.ground); sun.color.setRGB(1 + warm * 0.2 - cool * 0.2, 0.95 - warm * 0.28, 0.88 - warm * 0.55 + cool * 0.25); sun.intensity = 3.4 * (1 - dim * 0.6); rim.color.set(w.sky); rim.intensity = 1.2
      scene.environmentIntensity = 0.45 * (1 - dim * 0.5); sceneLight(1.1 + dim * 1.6); halo.strength.value = 0.4 + dim * 0.35; world.medium.value = w.water ? 1 : -1; u.caustic.value = w.surface === 'ocean' ? 1 : 0; u.dust.value = 0.5
      if (w.light) { const p = Math.min(1.2, w.light.power); sun.color.set(w.light.color); sun.intensity = 0.15 + 3.2 * p; rim.intensity = 0.25 + 0.95 * p; scene.environmentIntensity = 0.1 + 0.35 * p; sceneLight(1.1 + Math.max(0, 1 - p) * 1.4); halo.strength.value = 0.4 + Math.max(0, 1 - p) * 0.35 } // a sky with its own light: no star, two stars, a black hole's disc
      inWater = w.surface === 'ocean'; useWaterTint = inWater; if (inWater) uwTint.setRGB(1, 1, 1).lerp(sun.color, 0.3); syncUnderwater()
    },
    /** Fade every plant's own light off or back on, using world.glow. */
    setLights(on, fade = true) {
      lightsOn = !!on; const target = lightsOn ? (litGlow > 0 ? litGlow : sceneGlow) : 0, from = world.glow.value
      if (!fade || Math.abs(target - from) < 1e-4) { glowFade = null; emitGlow(target); return }
      glowFade = { from, to: target, at: performance.now(), dur: Math.max(0.05, Math.min(0.5, 0.5 * Math.abs(target - from) / Math.max(0.01, litGlow || sceneGlow))) }
      glowHook?.(from, lightsOn)
    },
    setGlow(v) { v = Math.max(0, v); glowFade = null; if (v > 0) { litGlow = v; lightsOn = true } else { if (lightsOn) litGlow = sceneGlow; lightsOn = false } emitGlow(v) },
    onGlow(f) { glowHook = f },
    /** Full, Clay, Light or Outline. */
    view(name) { knobs.view = name; world.view.value = VIEWS[name]; const pale = name === 'Outline', dark = name === 'Light'; u.sky.value.set(pale ? '#e9e5dc' : dark ? '#05060c' : look.sky); u.low.value.set(pale ? '#cfc9bd' : dark ? '#020308' : look.low); u.ground.value.set(pale ? '#d8d2c6' : dark ? '#04050a' : look.ground); syncUnderwater() },
    /** 1 solid ground, 0 clear, to see what grows beneath. */
    ground(v) { u.solid.value = v },
    figure(on) { figure.visible = on && !wall },
    /** Show or clear a 3D debug overlay (skeleton bones / collision capsules) over the current plant. */
    setOverlay(group) {
      if (overlay) { scene.remove(overlay); overlay.dispose?.(); overlay = null }
      if (group) { overlay = group; overlay.visible = !wall && !field; scene.add(overlay) }
    },
    /** Touch the plant somewhere for a moment, as a hand would, and let go. */
    poke() { if (!plant || wall) return; const b = plant.geometry.boundingBox, p = new THREE.Vector3(Math.random(), 0.4 + Math.random() * 0.5, Math.random()).multiply(b.getSize(new THREE.Vector3())).add(b.min); touch(p.x, p.y, p.z, 1, plant); moved = performance.now() - 1200 },
    /** Before another plant takes this one's place: keep the picture on screen, so the next can fade in from it. Waits for the next frame. */
    hold() {
      if (!plant || wall || field || document.hidden) return Promise.resolve(false)
      return veil.wait ??= new Promise(ok => { veil.grab = ok; setTimeout(() => veil.grab === ok && ok(veil.grab = null), 250) }).finally(() => { veil.wait = null })
    },
    /** Fade the held picture away over ms, once the new plant has been drawn. */
    lift(ms = 420) { if (veil.up) { veil.ms = ms; veil.after = 2 } },
    get fading() { return veil.up },
    /** ratio: share of the screen's own sharpness. shadow: shadow map size. */
    quality({ ratio: share = 1, shadow = 2048 } = {}) { sharp = share; if (sun.shadow.mapSize.x !== shadow) sun.shadow.mapSize.set(shadow, shadow); if (renderer.getPixelRatio() !== soften()) { renderer.setPixelRatio(soften()); api.resize() } },
    /** What the plant lets go: spores, pollen, embers (src/three/fx.js). Fetched the first time it is wanted. */
    async effects(on) { fxOn = on; if (on && !fx) { const { createEffects } = await import('../src/three/fx.js'); fx ??= createEffects([], { quality: matchMedia('(pointer: coarse)').matches ? 'medium' : 'high' }); if (plant) fx.follow(plant); scene.add(fx) } },
    /** Put a plant on the floor. frame: move the camera to fit it. */
    show(mesh, frame = true) {
      fx?.follow(mesh); if (plant) free(plant)
      plant = mesh; clearTouches(); if (!wall) scene.add(mesh); world.feel.value = mesh.userData.plant.height * 0.3; world.stepSize.value = Math.max(0.12, mesh.userData.plant.height * 0.12); u.vein.value.setRGB(...(mesh.userData.plant.vein ?? [0.5, 1, 0.9]))
      if (frame) { const t = new THREE.Vector3(...trail); for (const v of [camera.position, controls.target]) v.sub(t); trail.fill(0) }
      if (!wall) api.fit(frame)
    },
    fit(frame = true) {
      const b = plant.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()).add(new THREE.Vector3(...trail)), R = Math.max(s.y * 0.56, Math.hypot(s.x, s.z) * 0.46), z = Math.hypot(...s.toArray()) * 0.62
      u.size.value = R * 2; floor.scale.setScalar(R * 9); if (!wall) shelf.group.visible = false; /* the Review wall's 40 m boards must never cut through a single plant */ sun.position.copy(c).add(new THREE.Vector3(-0.62, 1.15, 0.75).multiplyScalar(R * 4)); sun.target.position.copy(c); rim.position.copy(c).add(new THREE.Vector3(0.8, 0.5, -1).multiplyScalar(R * 4)); rim.target.position.copy(c); figure.position.set(b.min.x - R * 0.08 - 0.4, 0, R * 0.2)
      Object.assign(sun.shadow.camera, { left: -z, right: z, top: z, bottom: -z, near: R * 0.2, far: R * 12 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = R * 0.004
      if (frame) { const d = api.distance(R), dir = api.single ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(0.45, 0.12, 1).normalize(); api.single = true; controls.target.copy(c); camera.position.copy(c).addScaledVector(dir, d); camera.near = d / 100; camera.far = d * 30; camera.updateProjectionMatrix(); controls.minDistance = R * 0.1; controls.maxDistance = d * 3 }
      updateUnderwater()
    },
    distance: R => { if (slide) { pad = slide.to; slide = null; aimAt(pad) } held = span(clearing()); return R / Math.tan(camera.fov * Math.PI / 360) * 1.06 * held },
    /** Stand somewhere useful: Front, Side, Above, Below, Close. */
    from(name) { if (!plant) return; const b = plant.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()).add(new THREE.Vector3(...trail)), R = Math.max(s.y * 0.56, Math.hypot(s.x, s.z) * 0.46), [x, y, z, k, up] = { Front: [0.02, 0.1, 1, 1, 0], Side: [1, 0.1, 0.02, 1, 0], Above: [0.1, 1, 0.35, 1, 0], Below: [0.35, -0.42, 1, 0.9, 0], Close: [0.45, 0.2, 1, 0.34, 0.3] }[name]; controls.target.copy(c); controls.target.y += s.y * up; camera.position.copy(controls.target).addScaledVector(new THREE.Vector3(x, y, z).normalize(), api.distance(R) * k); controls.autoRotate = false },

    /** Review: show shelves of `n` empty places. place(i, mesh) fills one. onMove(cells) runs when they shift on screen. */
    openWall(n, onMove) { drop(); wall = true; onWall = onMove; syncCinemaOutput(); if (plant) scene.remove(plant); if (overlay) overlay.visible = false; floor.visible = motes.visible = figure.visible = false; lamp.intensity = 0; controls.enabled = false; shelf.group.visible = true; world.free.value = 0; shelf.cells.forEach(c => c.mesh && free(c.mesh)); shelf.cells = Array.from({ length: n }, () => ({})); shelf.goal = shelf.y = 1e9; layShelf(); shelf.y = shelf.goal; api.resize(); syncUnderwater(); api.restyle ? api.restyle() : api.look(Object.keys(SCENES).find(k => SCENES[k] === look)) },
    place(i, mesh) { const c = shelf.cells[i]; if (!c) return free(mesh); if (c.mesh) free(c.mesh); c.mesh = mesh; mesh.frustumCulled = true; shelf.group.add(mesh); seat(c); const q = mesh.geometry.boundingSphere; q.radius *= 1.3 },
    scroll(px) { if (wall) shelf.goal = Math.max(shelf.bottom, Math.min(shelf.top, shelf.goal - px * shelf.view / innerHeight)) },
    reveal(i) { const c = shelf.cells[i]; if (!c) return; const m = c.y + 0.7; if (Math.abs(m - shelf.goal) > shelf.view * 0.3) shelf.goal = Math.max(shelf.bottom, Math.min(shelf.top, m)) },
    get columns() { return shelf.cols },
    closeWall() { wall = false; onWall = null; syncCinemaOutput(); shelf.group.visible = false; shelf.cells.forEach(c => c.mesh && free(c.mesh)); shelf.cells = []; floor.visible = motes.visible = true; controls.enabled = true; world.free.value = 1; camera.fov = 28; api.single = false; trail.fill(0); api.resize(); api.restyle ? api.restyle() : api.look(Object.keys(SCENES).find(k => SCENES[k] === look)); if (plant) { scene.add(plant); api.fit(true) } if (overlay) overlay.visible = true },
    /** Field: hand the whole view to a field. each(dt) runs every frame before the picture; sky is the backdrop node. */
    openField(each, sky) { drop(); if (wall) api.closeWall(); field = each; syncCinemaOutput(); underwater.setActive(false); if (plant) scene.remove(plant); if (overlay) overlay.visible = false; floor.visible = motes.visible = figure.visible = false; lamp.intensity = 0; controls.enabled = false; controls.autoRotate = false; sun.castShadow = false; scene.backgroundNode = sky; scene.fogNode = null; camera.fov = 55; api.resize() },
    closeField() { if (!field) return; field = null; syncCinemaOutput(); scene.backgroundNode = roomBackground; scene.fogNode = null; floor.visible = motes.visible = true; controls.enabled = true; sun.castShadow = true; camera.fov = 28; camera.near = 0.02; camera.far = 400; api.single = false; trail.fill(0); api.resize(); syncUnderwater(); if (plant) { scene.add(plant); api.fit(true) } if (overlay) overlay.visible = true },
    get field() { return !!field },
    resize() {
      slide = null; pad = null; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); if (field) { const p = clearing(); camera.aspect = w / h; camera.setViewOffset(w, h, -(p.l - 4) / 2, (p.b - p.t) / 2, w, h); camera.updateProjectionMatrix(); return } if (wall) { layShelf(); const A = area(); camera.aspect = w / h; camera.fov = 16; camera.setViewOffset(w, h, -(A.x - A.r) / 2, 0, w, h); camera.updateProjectionMatrix(); return }
      camera.aspect = w / h; const p = clearing(); aimAt(p); if (plant) stand(span(p)); camera.updateProjectionMatrix()
    },
    onFrame(f) { tick = f },
    /** Tells the stage what the panels cover: () => ({ l, r, b }) in pixels. */
    panels: null,
    /** After the panels move: slide the plant into what is left, at the size it had there. now: without the slide. */
    refit(now = false) {
      const to = measure(); if (!pad || wall || field || !plant || now || calm.matches) return api.resize()
      if (Object.keys(to).some(q => Math.abs(to[q] - (slide?.to ?? pad)[q]) > 1)) slide = { from: { ...pad }, to, was: held, at: performance.now() }
    },
    /** Small picture of what is on screen. */
    async snapshot(size = 160, wide = false) {
      const soft = wide && renderer.getPixelRatio() < ratio(); if (soft) { renderer.setPixelRatio(ratio()); api.resize() } // a saved picture is always at full sharpness
      pipeline.render(); const o = document.createElement('canvas'); if (wide) { o.width = canvas.width; o.height = canvas.height; o.getContext('2d').drawImage(canvas, 0, 0); if (soft) { renderer.setPixelRatio(soften()); api.resize(); pipeline.render() } return o.toDataURL('image/png') } o.width = o.height = size; const s = Math.min(canvas.width, canvas.height) * 0.9; o.getContext('2d').drawImage(canvas, (canvas.width - s) / 2, (canvas.height - s) / 2, s, s, 0, 0, size, size); return o.toDataURL('image/webp', 0.8) },
    /** Capture a horizontal multi-frame animation sprite sheet (PNG data URL) over one motion cycle. */
    async snapshotSheet({ frames = 8, frameSize = 256, seconds = 6 } = {}) {
      const sheet = document.createElement('canvas')
      sheet.width = frames * frameSize; sheet.height = frameSize
      const ctx2d = sheet.getContext('2d')
      const prevRate = clock.rate, prevT = clock.t, prevOverlay = overlay?.visible ?? false
      if (overlay) overlay.visible = false
      clock.rate = 0
      try {
        const s = Math.min(canvas.width, canvas.height) * 0.92
        const sx = (canvas.width - s) / 2, sy = (canvas.height - s) / 2
        for (let i = 0; i < frames; i++) {
          clock.t = prevT + (i / frames) * seconds
          pipeline.render()
          ctx2d.drawImage(canvas, sx, sy, s, s, i * frameSize, 0, frameSize, frameSize)
        }
      } finally {
        clock.t = prevT; clock.rate = prevRate
        if (overlay) overlay.visible = prevOverlay
        pipeline.render()
      }
      return sheet.toDataURL('image/png')
    },
  }
  const spot = new THREE.Vector3()
  const drawWall = () => {
    shelf.y += (shelf.goal - shelf.y) * 0.22; camera.position.set(0, shelf.y, shelf.dist); camera.rotation.set(0, 0, 0); camera.updateMatrixWorld(); sun.position.set(-3.4, shelf.y + 8, 9); sun.target.position.set(0, shelf.y, 0); rim.position.set(4, shelf.y + 4, -6); rim.target.position.set(0, shelf.y, 0)
    const px = innerHeight / shelf.view; onWall?.(shelf.cells.map(c => { spot.set(c.x, c.y, 0).project(camera); return { x: (spot.x + 1) / 2 * innerWidth, y: (1 - spot.y) / 2 * innerHeight, w: shelf.w * px, h: shelf.h * px, mesh: c.mesh } }))
  }
  // The veil: a still of the last plant laid over the view, faded out over the next one. Two finished pictures, so it costs the
  // plant's shaders nothing and works the same on WebGPU and WebGL.
  const film = document.createElement('canvas'), ink = film.getContext('2d'), veil = { up: false, grab: null, wait: null, after: 0, ms: 0, run: 0 }
  film.id = 'veil'; film.setAttribute('aria-hidden', 'true'); canvas.after(film)
  const drop = () => { veil.up = false; veil.after = 0; veil.run++; film.style.transition = 'none'; film.style.opacity = 0; film.width = film.height = 1 }
  const veilFrame = () => {
    if (veil.grab) {
      // Caught in the middle of a fade: keep what the eye sees, the old picture over the new.
      const left = veil.up ? +getComputedStyle(film).opacity : 0
      if (left > 0.02 && film.width === canvas.width && film.height === canvas.height) { ink.globalAlpha = 1 - left; ink.drawImage(canvas, 0, 0); ink.globalAlpha = 1 } else { film.width = canvas.width; film.height = canvas.height; ink.drawImage(canvas, 0, 0) }
      film.style.transition = 'none'; film.style.opacity = 1; veil.up = true; veil.after = 0; const mine = ++veil.run, ok = veil.grab; veil.grab = null; ok(true)
      setTimeout(() => { if (veil.up && mine === veil.run && !veil.after) drop() }, 1500) // never left standing if nothing follows
    } else if (veil.after && !--veil.after) { const mine = ++veil.run; film.style.transition = `opacity ${veil.ms}ms ease-in-out`; film.style.opacity = 0; setTimeout(() => mine === veil.run && drop(), veil.ms + 60) }
  }
  canvas.addEventListener('pointerdown', () => { if (veil.up) { const mine = ++veil.run; film.style.transition = 'opacity 90ms linear'; film.style.opacity = 0; veil.after = 0; setTimeout(() => mine === veil.run && drop(), 120) } }) // a turn of the plant should not drag a ghost behind it
  let last = performance.now(), fps = 60
  renderer.setAnimationLoop(now => { const dt = now - last; last = now; fps += (1000 / Math.max(1, dt) - fps) * 0.05; stepLights(now); stepRoom(now); if (fx) fx.visible = fxOn && !wall && !field; if (field) { field(Math.min(0.1, dt / 1000), fps); pipeline.render(); return } if (wall) { drawWall(); tick?.(fps); pipeline.render(); return }
    controls.update(); if (now - moved > 1500) release() // a hand that rests is harmless
    if (plant) { const q = plant.userData.plant, l = q.lamp, w = wander(clock.t, { ...CALM, ...q }, q.radius, q.own).o
      // Keep up with a plant that wanders: camera, sun and aim move by as much as it did.
      for (let i = 0; i < 3; i++) { const d = (w[i] - trail[i]) * (i === 1 ? 0.25 : 1); trail[i] += i === 1 ? d : w[i] - trail[i]; for (const o of [camera, sun, rim]) o.position.setComponent(i, o.position.getComponent(i) + d); for (const v of [controls.target, sun.target.position, rim.target.position]) v.setComponent(i, v.getComponent(i) + d) } floor.position.set(trail[0], 0, trail[2]); motes.position.set(trail[0], 0, trail[2]);
      if (l) { lamp.position.fromArray(l.p); lamp.position.x += trail[0]; lamp.position.y += trail[1]; lamp.position.z += trail[2]; lamp.color.setRGB(...l.color); lamp.intensity = l.power * q.height ** 2 * world.glow.value * world.light.value * look.lamp * signal(0.5, 0.5, 0.2, clock.t, { ...CALM, ...q }) } else lamp.intensity = 0 }
    updateUnderwater()
    if (cinState.enabled && cinDof) {
      cinState.focus = Math.max(0.15, camera.position.distanceTo(controls.target))
      cinDof.focus(cinState.focus)
    }
    tick?.(fps, dt); pipeline.render(); veilFrame() })
  addEventListener('resize', api.resize); api.resize(); camera.position.set(2, 1, 5); return api
}
