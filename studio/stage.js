// The room the plant stands in: light, ground, air or water, and the picture itself.
import * as THREE from 'three/webgpu'
import { cameraPosition, color, emissive, float, Fn, fract, hash, instanceIndex, mix, mrt, normalWorld, output, pass, positionLocal, positionWorld, screenUV, sin, smoothstep, texture, time, uniform, uv, vec2, vec3, vec4 } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { detailTexture } from '../src/three/detail.js'
import { world } from '../src/three/material.js'
import { CALM, signal, wander } from '../src/motion.js'

const C = h => new THREE.Color(h)
export const SCENES = {
  Studio: { lamp: 0.1, sky: '#77736a', low: '#4a443c', ground: '#5d554b', sun: ['#fff1dc', 3.6], rim: ['#bcd4ff', 1.6], env: 0.55, glow: 0.9, bloom: 0.35, dust: 0, caustic: 0, exposure: 1, medium: -1 },
  Night: { lamp: 0.22, sky: '#0b1026', low: '#05070f', ground: '#0c1018', sun: ['#8fa8ff', 0.55], rim: ['#5f7dff', 0.9], env: 0.1, glow: 2.6, bloom: 0.75, dust: 1, caustic: 0, exposure: 1.15, medium: -1 },
  Reef: { lamp: 0.25, sky: '#0e6f8f', low: '#063348', ground: '#3d6a66', sun: ['#c9fff6', 3], rim: ['#4fd0ff', 1.4], env: 0.45, glow: 1.4, bloom: 0.5, dust: 0.7, caustic: 1, exposure: 1, medium: 1 },
  Dusk: { lamp: 0.25, sky: '#c06a5a', low: '#3b2046', ground: '#4d3346', sun: ['#ffb27a', 3.4], rim: ['#8f6bff', 2.2], env: 0.4, glow: 1.5, bloom: 0.5, dust: 0.5, caustic: 0, exposure: 1, medium: -1 },
}

export async function createStage(canvas) {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); await renderer.init()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.02, 400), controls = new OrbitControls(camera, canvas)
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.07, maxPolarAngle: Math.PI * 0.62, autoRotate: !matchMedia('(prefers-reduced-motion: reduce)').matches, autoRotateSpeed: 0.5 })
  canvas.addEventListener('pointerdown', () => controls.autoRotate = false)

  const u = { sky: uniform(C('#777')), low: uniform(C('#444')), ground: uniform(C('#555')), size: uniform(5), caustic: uniform(0), dust: uniform(0), solid: uniform(1) }
  scene.backgroundNode = Fn(() => { const d = screenUV.sub(vec2(0.5, 0.42)).length(); return vec4(mix(u.sky, u.low, smoothstep(0.05, 0.95, d)), 1) })()

  // Light from soft boxes, baked once into an environment.
  const room = new THREE.Scene(), box = (c, i, p, s) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(...s), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); room.add(m) }
  room.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: '#4a4c52', side: THREE.BackSide }))); box('#fff4e4', 9, [-6, 7, 5], [6, 4]); box('#cfe0ff', 5, [8, 4, -3], [3, 8]); box('#ffffff', 4, [0, 9, 0], [8, 8]); box('#ffd9b8', 2, [0, -6, 4], [12, 5])
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(room, 0.03).texture

  const sun = new THREE.DirectionalLight('#fff', 3), rim = new THREE.DirectionalLight('#fff', 1); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; const lamp = new THREE.PointLight('#fff', 0, 0, 2); scene.add(sun, sun.target, rim, rim.target, lamp)

  // Ground: a worn floor that fades into the backdrop, with moving light when under water.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ roughness: 0.95, transparent: true })); floor.receiveShadow = true; floor.renderOrder = -1; scene.add(floor)
  const map = detailTexture(), g = positionWorld.xz.div(u.size), away = positionLocal.xz.length()
  const net = k => { const q = g.mul(k), a = texture(map, q.add(vec2(time.mul(0.021), time.mul(0.013)))).z, b = texture(map, q.mul(1.23).sub(vec2(time.mul(0.017), time.mul(-0.02)))).z; return a.min(b) }
  floor.material.colorNode = vec4(u.ground.mul(texture(map, g.mul(1.3)).x.mul(0.5).add(texture(map, g.mul(7)).x.mul(0.25)).add(0.62)), smoothstep(1, 0.25, away).mul(u.solid)); floor.material.emissiveNode = vec3(0.35, 0.75, 0.7).mul(net(1.6).pow(3)).mul(u.caustic).mul(0.55).mul(smoothstep(0.9, 0.1, away))

  // Drifting motes: spores in air, plankton in water.
  const motes = new THREE.Sprite(new THREE.SpriteNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), n = 260, r = k => hash(instanceIndex.add(k)); motes.count = n; motes.frustumCulled = false; scene.add(motes)
  const t = time.mul(0.02); motes.material.positionNode = vec3(fract(r(1).add(t.mul(r(5).add(0.3)))).sub(0.5).mul(2.6), fract(r(2).add(t.mul(r(6)).mul(0.8))).mul(1.5), fract(r(3).add(t.mul(r(7).mul(0.5)))).sub(0.5).mul(2.6)).mul(u.size).add(vec3(sin(time.mul(0.6).add(r(8).mul(20))).mul(0.02).mul(u.size), 0, 0)); motes.material.scaleNode = r(4).pow(3).mul(0.011).add(0.003).mul(u.size)
  motes.material.colorNode = vec4(mix(vec3(0.5, 1, 0.9), vec3(1, 0.85, 0.5), r(9)).mul(2), smoothstep(0.5, 0, uv().sub(0.5).length()).mul(u.dust).mul(sin(time.mul(r(10).add(0.4)).add(r(11).mul(6.28))).mul(0.5).add(0.5)).mul(0.6))

  // A touch: where the pointer passes the plant, parts flinch or lean in and flare.
  const ray = new THREE.Raycaster(), aim = new THREE.Vector2(), plane = new THREE.Plane(), hit = new THREE.Vector3(); let reach = 0
  canvas.addEventListener('pointermove', e => { aim.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(aim, camera); plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(hit).negate(), controls.target); if (ray.ray.intersectPlane(plane, hit)) { world.touch.value.x = hit.x; world.touch.value.y = hit.y; world.touch.value.z = hit.z; reach = 1 } }); canvas.addEventListener('pointerleave', () => reach = 0)

  const pipeline = new THREE.RenderPipeline(renderer), view = pass(scene, camera, { samples: 4 }); view.setMRT(mrt({ output, emissive }))
  const halo = bloom(view.getTextureNode('emissive'), 0.5, 0.75, 0); pipeline.outputNode = view.getTextureNode('output').add(halo)

  const trail = [0, 0, 0], ground = uniform(new THREE.Vector2()); let plant = null, tick = null, look = SCENES.Studio
  const api = {
    renderer, scene, camera, controls, world, pipeline, get plant() { return plant },
    look(name, knobs = {}) { look = SCENES[name]; u.sky.value.set(look.sky); u.low.value.set(look.low); u.ground.value.set(look.ground); u.caustic.value = look.caustic; u.dust.value = look.dust; sun.color.set(look.sun[0]); sun.intensity = look.sun[1]; rim.color.set(look.rim[0]); rim.intensity = look.rim[1]; scene.environmentIntensity = look.env; world.glow.value = look.glow * (knobs.glow ?? 1); halo.strength.value = look.bloom; renderer.toneMappingExposure = look.exposure; world.medium.value = look.medium },
    /** 1 solid ground, 0 clear, to see what grows beneath. */
    ground(v) { u.solid.value = v },
    /** Put a plant on the floor. frame: move the camera to fit it. */
    show(mesh, frame = true) {
      if (plant) { scene.remove(plant); plant.geometry.dispose() }
      plant = mesh; scene.add(mesh); if (frame) { const t = new THREE.Vector3(...trail); for (const v of [camera.position, controls.target]) v.sub(t); trail.fill(0) } world.feel.value = mesh.userData.plant.height * 0.3; const b = mesh.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), R = Math.max(s.y * 0.56, Math.hypot(s.x, s.z) * 0.46), z = Math.hypot(...s.toArray()) * 0.62
      u.size.value = R * 2; floor.scale.setScalar(R * 9); sun.position.copy(c).add(new THREE.Vector3(-0.62, 1.15, 0.75).multiplyScalar(R * 4)); sun.target.position.copy(c); rim.position.copy(c).add(new THREE.Vector3(0.8, 0.5, -1).multiplyScalar(R * 4)); rim.target.position.copy(c)
      Object.assign(sun.shadow.camera, { left: -z, right: z, top: z, bottom: -z, near: R * 0.2, far: R * 12 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias = R * 0.004
      if (frame) { const tall = Math.max(1, 1.15 / camera.aspect), d = R / Math.tan(camera.fov * Math.PI / 360) * 1.12 * tall, dir = controls.target.distanceTo(camera.position) > 0.01 ? camera.position.clone().sub(controls.target).normalize() : new THREE.Vector3(0.45, 0.12, 1).normalize(); controls.target.copy(c); camera.position.copy(c).addScaledVector(dir, d); camera.near = d / 100; camera.far = d * 30; camera.updateProjectionMatrix(); controls.minDistance = R * 0.15; controls.maxDistance = d * 3 }
    },
    resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; const side = w > 760 ? 300 : 0; side ? camera.setViewOffset(w, h, -10, h > 620 ? 18 : 0, w, h) : camera.clearViewOffset(); camera.updateProjectionMatrix() },
    onFrame(f) { tick = f },
    /** Small picture of what is on screen. */
    async snapshot(size = 160) { pipeline.render(); const o = document.createElement('canvas'); o.width = o.height = size; const s = Math.min(canvas.width, canvas.height) * 0.9; o.getContext('2d').drawImage(canvas, (canvas.width - s) / 2, (canvas.height - s) / 2, s, s, 0, 0, size, size); return o.toDataURL('image/webp', 0.8) },
  }
  let last = performance.now(), fps = 60
  renderer.setAnimationLoop(now => { const dt = now - last; last = now; fps += (1000 / Math.max(1, dt) - fps) * 0.05; controls.update(); world.touch.value.w += (reach - world.touch.value.w) * 0.06; reach *= 0.995
    if (plant) { const q = plant.userData.plant, l = q.lamp, w = wander(world.time.value ?? now / 1000, { ...CALM, ...q }, q.radius, q.own).o
      // Keep up with a plant that wanders: camera, sun and aim move by as much as it did.
      for (let i = 0; i < 3; i++) { const d = (w[i] - trail[i]) * (i === 1 ? 0.25 : 1); trail[i] += i === 1 ? d : w[i] - trail[i]; for (const o of [camera, sun, rim]) o.position.setComponent(i, o.position.getComponent(i) + d); for (const v of [controls.target, sun.target.position, rim.target.position]) v.setComponent(i, v.getComponent(i) + d) } ground.value.set(trail[0], trail[2]); floor.position.set(trail[0], 0, trail[2]); motes.position.set(trail[0], 0, trail[2]);
      if (l) { lamp.position.fromArray(l.p); lamp.position.x += trail[0]; lamp.position.y += trail[1]; lamp.position.z += trail[2]; lamp.color.setRGB(...l.color); lamp.intensity = l.power * q.height ** 2 * world.glow.value * world.light.value * look.lamp * signal(0.5, 0.5, 0.2, now / 1000, { ...CALM, ...q }) } else lamp.intensity = 0 }
    tick?.(fps); pipeline.render() })
  addEventListener('resize', api.resize); api.resize(); camera.position.set(2, 1, 5); return api
}
