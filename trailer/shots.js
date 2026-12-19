// The trailer, shot by shot (docs/TRAILER.md is the script). Each shot builds its scene once, from fixed seeds, and then
// update(lt) places everything for its own time lt in seconds: the same lt always gives the same picture.
// A shot: { id, dur, words: [[from, to, text, class]], dipIn, dipOut, build(ctx) -> { view, camera, update(lt) -> { hud, labels, words, view, second, mix } } }
import * as THREE from 'three/webgpu'
import { color, float, positionLocal, smoothstep, uniform, vec3, vec4 } from 'three/tsl'
import {
  clock, createField, cross, FAMILIES, fieldSpecies, genesOf, grow, ladder, PLANETS, plantField, plantWorld, pose, resolve, setAge, setSeason, speciesOf, splice, VIEWS, world, worldOf,
} from '../src/three/index.js'
import { standCpu } from '../src/three/field.js'
import { aim, C, caustics, clamp01, finish, fit, gasGiant, inCubic, lerp, lerp3, LOOKS, lookOf, motes, orbit, outCubic, planetGlobe, plant, reset, rng, room, seams, smooth, smoother, span, stars, T } from './stage.js'

const CUT_S = 0.25   // the opening flash: a new plant every quarter second
const fmt = n => Math.round(n).toLocaleString('en-US')
const word = (from, to, text, cls = 'word') => [from, to, text, cls]
const species = (planet, seed, family, extra = {}) => speciesOf(worldOf(PLANETS[planet]), seed, { family, ...extra })

// ------------------------------------------------------------------ tech views made from the plant data

/** The plant's posed points at clock time t, or its resting ones if it cannot be posed. */
const posed = (d, t) => { try { return pose(d, { time: t }) } catch { return d.position } }
/** Clay: the plant's own triangles in grey, pushed back a hair so its edges can be drawn on top. */
function clay(d, points, tint = '#b9b3a8') {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(points, 3)); g.setIndex(new THREE.BufferAttribute(d.index, 1)); g.computeVertexNormals()
  const m = new THREE.MeshStandardNodeMaterial({ color: tint, roughness: 0.75, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; return mesh
}
/** Its edges. `reveal` (0..1 of the height) draws them from the foot up, with a bright line where they are being drawn. */
function wire(d, points, tint = '#5ff5d8') {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(points, 3)); g.setIndex(new THREE.BufferAttribute(d.index, 1))
  const lines = new THREE.WireframeGeometry(g), reveal = uniform(1), opacity = uniform(1), h = Math.max(d.height, 0.01)
  const m = new THREE.LineBasicNodeMaterial({ transparent: true, depthWrite: false }), y = positionLocal.y.div(h)
  const edge = smoothstep(reveal.sub(0.04), reveal, y).mul(float(1).sub(smoothstep(reveal, reveal.add(0.005), y)))
  m.colorNode = color(tint).add(vec3(edge.mul(2)))
  m.opacityNode = opacity.mul(smoothstep(reveal.add(0.002), reveal.sub(0.002), y).max(edge))
  const mesh = new THREE.LineSegments(lines, m); mesh.userData = { reveal, opacity }; return mesh
}
/** Clusters: runs of 96 triangles in the order they were grown, each its own colour, the way a renderer batches them. */
function clusters(d, points) {
  const idx = d.index, n = idx.length / 3, pos = new Float32Array(n * 9), col = new Float32Array(n * 9), c = new THREE.Color()
  for (let t = 0; t < n; t++) {
    const k = Math.floor(t / 96); c.setHSL((k * 0.618034) % 1, 0.7, 0.55)
    for (let v = 0; v < 3; v++) { const i = idx[t * 3 + v]; pos.set(points.subarray(i * 3, i * 3 + 3), t * 9 + v * 3); col.set([c.r, c.g, c.b], t * 9 + v * 3) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })); mesh.castShadow = true
  return { mesh, count: Math.ceil(n / 96) }
}

// ------------------------------------------------------------------ the shots

const ALL = [
  // ============================================================== Impossible
  {
    id: 'void', dur: 6, dipIn: 1.2,
    async build(ctx) {
      const r = room(ctx, LOOKS.void, { floor: 6, size: 3, fov: 30 }), g = resolve({ family: 'blackhole', seed: 7 }), p = plant(ctx, g, { detail: 1, height: 1.6 })
      r.scene.add(p); const f = finish(r.scene, r.camera, { bloom: 0.9, dof: [3, 1.2, 2] })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 1.5, pulse: 0.5, exposure: 1, time: 30 + lt }); f.u.bloom.value = 0.55
        const k = smoother(lt / 6); aim(r.camera, { p: [0.6, 0.35, 4.4], at: [0, 0.85, 0], fov: 30 }, { p: [0.15, 0.75, 2.3], at: [0, 0.95, 0], fov: 26 }, k)
        f.u.focus.value = r.camera.position.distanceTo(new THREE.Vector3(0, 0.9, 0))
      } }
    },
  },
  {
    id: 'ignite', dur: 6, words: [word(2.2, 5.6, 'Grown from a single number.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.night, { floor: 14, size: 6, fov: 32 }), p = plant(ctx, resolve({ family: 'netwood', seed: 25 }), { detail: 0.6, height: 4.2 })
      const seed = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 16), new THREE.MeshStandardNodeMaterial({ color: '#000' })), heat = uniform(0)
      seed.material.emissiveNode = color('#7ff7ff').mul(heat); seed.position.y = 0.05
      const dust = motes(140, [12, 6, 12], [0, 0, 0], '#7ff7ff', 0.005, 1.2)
      r.scene.add(p, seed, dust); const f = finish(r.scene, r.camera, { bloom: 0.8, dof: [3, 2.5, 1.2] })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: lerp(1.6, 2.8, span(lt, 1, 4)), exposure: 1.1, time: 40 + lt })
        const a = outCubic(span(lt, 0.7, 4.4)); setAge(p, Math.max(0.001, a))
        heat.value = lt < 0.7 ? 1.5 + 3 * smooth(lt / 0.7) : 4.5 * (1 - smooth(span(lt, 0.7, 1.3)))
        seed.scale.setScalar(0.6 + 1.2 * smooth(span(lt, 0.3, 0.8)) * (1 - span(lt, 0.8, 1.3)))
        dust.update(lt + 40)
        const k = smoother(span(lt, 0.2, 5.8)); aim(r.camera, { p: [0.4, 0.25, 2.2], at: [0, 0.15, 0], fov: 34 }, { p: [3.2, 3.4, 15.5], at: [0, 2.6, 0], fov: 32 }, k)
        f.u.focus.value = r.camera.position.distanceTo(new THREE.Vector3(0, lerp(0.15, 2, k), 0))
      } }
    },
  },
  {
    id: 'mark', dur: 2.5, dipIn: 0, words: [word(0.2, 2.4, '<img src="../docs/media/logo-dark.svg" alt="AstrobotanyJS">', 'logo')],
    async build(ctx) { const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(); s.backgroundNode = vec4(0, 0, 0, 1); const f = finish(s, c); return { ...f, camera: c, update() { reset(ctx.renderer) } } },
  },

  // ============================================================== Variety
  {
    id: 'flash', dur: 2.5,
    async build(ctx) {
      const picks = [['jellybell', 'Ocean world'], ['crownfire', 'Lava world'], ['spiralrose', 'Blue star meadow'], ['fractalhead', 'Second Earth'], ['klein', 'Carbon world'], ['tallycoral', 'Ocean world'],
        ['rimewood', 'Ice moon'], ['eyebloom', 'Red dwarf jungle'], ['magmalily', 'Lava world'], ['kinrainboweucalyptus', 'Second Earth'], ['threadcity', 'Sulphur vents'], ['toruswort', 'Low-gravity moss moon'],
        ['skybell', 'Gas giant skies'], ['prismbloom', 'Copper desert'], ['heartbulb', 'Red dwarf jungle'], ['spirograph', 'Blue star meadow'], ['starburst', 'Copper desert'], ['geyserhorn', 'Sulphur vents']]
      const r = room(ctx, LOOKS.studio, { floor: 24, size: 3, fov: 28 }), cuts = picks.slice(0, 10).map(([fam, planet], i) => {
        const look = lookOf(planet), night = i % 2 === 0, p = plant(ctx, species(planet, 100 + i * 37, fam), { detail: 0.5, height: 2 })
        p.visible = false; r.scene.add(p)
        return { p, night, sky: C(night ? '#070a16' : look.sky), low: C(night ? '#010205' : look.low), ground: C(night ? '#0a0d14' : look.ground), sun: C(look.sun[0]) }
      })
      const f = finish(r.scene, r.camera, { bloom: 0.6, dof: [5.4, 3, 1] })
      return { ...f, camera: r.camera, update(lt) {
        const i = Math.min(cuts.length - 1, Math.floor(lt / CUT_S)), c = cuts[i], u = (lt % CUT_S) / CUT_S
        reset(ctx.renderer, { glow: c.night ? 2.4 : 1.1, free: 0, time: 50 + lt * 1.5, exposure: c.night ? 1.15 : 1 }); f.u.bloom.value = c.night ? 0.9 : 0.4
        cuts.forEach((x, j) => { x.p.visible = j === i }); c.p.rotation.y = i * 2.1 + lt * 0.5
        r.u.sky.value.copy(c.sky); r.u.low.value.copy(c.low); r.u.ground.value.copy(c.ground); r.sun.color.copy(c.sun); r.sun.intensity = c.night ? 0.5 : 3.2
        r.scene.environmentIntensity = c.night ? 0.08 : 0.55
        aim(r.camera, { p: [0, 1.0, 4.5], at: [0, 0.98, 0] }, { p: [0, 1.08, 4.1], at: [0, 1.0, 0] }, u)
      } }
    },
  },
  {
    id: 'crowd', dur: 3.5, words: [word(0.4, 3.4, 'Every seed, a new species.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 26, size: 10, fov: 30, fog: [10, 30] }), ids = [...FAMILIES.keys()].filter(k => !k.startsWith('veg') && !k.startsWith('fruit')), q = rng(49), planets = Object.keys(PLANETS)
      for (let i = 0; i < 49; i++) {
        const fam = ids[Math.floor(q() * ids.length)], planet = planets[Math.floor(q() * planets.length)], row = Math.floor(i / 7), col = i % 7
        r.scene.add(plant(ctx, species(planet, 500 + i * 13, fam), { detail: 0.22, height: 1.3 + q() * 0.9, at: [(col - 3) * 2.3 + (row % 2) * 1.15, 0, -row * 2.3 + 2], turn: q() * 6.28 }))
      }
      const f = finish(r.scene, r.camera, { bloom: 0.35, dof: [6, 4, 1.5] })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { free: 0, time: 60 + lt, exposure: 0.9 })
        const k = smooth(lt / 3.5); aim(r.camera, { p: [-7, 1.5, 8.5], at: [-3.5, 0.9, 1] }, { p: [5, 2.4, 8], at: [7, 0.8, 0], fov: 28 }, k)
        f.u.focus.value = 7
      } }
    },
  },

  // ============================================================== Life
  {
    id: 'breathe', dur: 3, words: [word(0.4, 2.9, 'They breathe.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.night, { floor: 8, size: 3, fov: 30 })
      r.scene.add(plant(ctx, resolve({ family: 'heartbulb', seed: 2 }), { detail: 0.7, height: 1.2, at: [-0.5, 0, 0.2] }), plant(ctx, resolve({ family: 'lungtree', seed: 4 }), { detail: 0.5, height: 2.1, at: [0.9, 0, -0.6] }))
      const f = finish(r.scene, r.camera, { bloom: 0.9, dof: [3.6, 1.6, 1.5] })
      return { ...f, camera: r.camera, update(lt) { reset(ctx.renderer, { glow: 1.5, time: 70 + lt, exposure: 0.95 }); f.u.bloom.value = 0.6; orbit(r.camera, [0, 0.8, 0], 4, 1.1, -0.5 + lt * 0.12); f.u.focus.value = 3.8 } }
    },
  },
  {
    id: 'glow', dur: 3, words: [word(0.4, 2.9, 'They shine.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.night, { floor: 14, size: 6, fov: 34 }), fams = ['sporelamp', 'lanternreed', 'tuftglow', 'hoodlamp', 'jellybell', 'netwood', 'glowcarpet', 'starfall', 'prismbloom']
      fams.forEach((fam, i) => r.scene.add(plant(ctx, resolve({ family: fam, seed: 11 + i }), { detail: 0.45, height: 0.9 + (i % 3) * 0.7, at: [(i - 4) * 1.1, 0, -(i % 2) * 1.4 - (i % 3) * 0.4], turn: i })))
      const f = finish(r.scene, r.camera, { bloom: 1, dof: [4, 2.2, 1.6] })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 3, pulse: 1.6, time: 80 + lt, exposure: 1.1 })
        aim(r.camera, { p: [-4, 0.5, 3.4], at: [-1.6, 0.8, -0.5] }, { p: [2.5, 0.8, 3.2], at: [3.6, 0.9, -0.6] }, smooth(lt / 3)); f.u.focus.value = 3.9
      } }
    },
  },
  {
    id: 'touch', dur: 3, words: [word(0.5, 2.9, 'They feel.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.dusk, { floor: 8, size: 3, fov: 30 }), g = resolve({ family: 'spiralrose', seed: 5, genes: { shy: 1, shut: 1, shrink: 1, duck: 1, snap: 1 } }), p = plant(ctx, g, { detail: 0.8, height: 1.2 })
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.012, 24, 16), new THREE.MeshStandardNodeMaterial({ color: '#000' })); hand.material.emissiveNode = color('#ffe0b0').mul(3)
      const light = new THREE.PointLight('#ffd9a0', 0.8, 2, 2); hand.add(light); r.scene.add(p, hand)
      const f = finish(r.scene, r.camera, { bloom: 0.7, dof: [2.6, 1, 1.5] })
      const top = (p.userData.plant.hi[1] * p.scale.y) * 0.8
      return { ...f, camera: r.camera, update(lt) {
        const t = 90 + lt; reset(ctx.renderer, { glow: 1.6, time: t, feel: 0.6 })
        const reach = smooth(span(lt, 0.2, 1.1)) * (1 - smooth(span(lt, 1.9, 2.8))); hand.position.set(lerp(0.9, 0.02, reach), top * lerp(1.15, 0.95, reach), lerp(0.6, 0.06, reach))
        if (lt > 1.0) { world.touch.value.set(hand.position.x, hand.position.y, hand.position.z, 1); world.touchTime.value.set(90 + 1.0, lt > 1.9 ? 90 + 1.9 : 1e9) }
        orbit(r.camera, [0, top * 0.8, 0], 2.6, top * 1.15, 0.35 + lt * 0.05); f.u.focus.value = 2.6
      } }
    },
  },
  {
    id: 'hunt', dur: 2.5, words: [word(0.4, 2.4, 'They hunt.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 6, size: 2, fov: 28 }), p = plant(ctx, resolve({ family: 'flytrap', seed: 3, genes: { shy: 1 } }), { detail: 0.8, height: 0.8 })
      const fly = new THREE.Mesh(new THREE.SphereGeometry(0.007, 16, 12), new THREE.MeshStandardNodeMaterial({ color: '#000' })); fly.material.emissiveNode = color('#9fffe0').mul(3)
      r.scene.add(p, fly); const f = finish(r.scene, r.camera, { bloom: 0.6, dof: [1.8, 0.6, 1.8] }), top = p.userData.plant.hi[1] * p.scale.y
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 1.4, time: 100 + lt, feel: 0.5 })
        const k = smooth(span(lt, 0, 0.9)); fly.position.set(lerp(0.5, 0.02, k), top * lerp(1.1, 0.75, k), lerp(0.3, 0.05, k)); fly.visible = lt < 1.1
        if (lt > 0.8) { world.touch.value.set(fly.position.x, fly.position.y, fly.position.z, 1); world.touchTime.value.set(100.8, 1e9) }
        orbit(r.camera, [0, top * 0.65, 0], 1.8, top * 0.95, 0.5 - lt * 0.04); f.u.focus.value = 1.8
      } }
    },
  },
  {
    id: 'seasons', dur: 4, words: [word(0.4, 3.9, 'They turn with the year.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.dusk, { floor: 14, size: 7, fov: 32 }), p = plant(ctx, resolve({ family: 'kincherrybloom', seed: 3 }), { detail: 0.5, height: 5 })
      r.scene.add(p); const f = finish(r.scene, r.camera, { bloom: 0.5, dof: [11, 6, 1] })
      return { ...f, camera: r.camera, update(lt) { reset(ctx.renderer, { glow: 1.4, time: 110 + lt }); setSeason(4 * smooth(lt / 4) % 4); orbit(r.camera, [0, 2.5, 0], 7.6, 1.9, 0.8 + lt * 0.18); f.u.focus.value = 7.6 } }
    },
  },
  {
    id: 'die', dur: 4, words: [word(0.5, 3.9, 'And return to the ground.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 10, size: 4, fov: 30 }), base = resolve({ family: 'kinenglishoak', seed: 4 }), stages = [0.4, 0.62, 0.7, 0.75, 0.79, 0.83, 0.86, 0.89, 0.92, 0.95, 0.98, 1]
      const meshes = stages.map((s, i) => { const m = plant(ctx, { ...base, genes: { ...base.genes, stage: s } }, { detail: 0.4, height: i ? undefined : 3 }); return m })
      const k0 = meshes[0].scale.x; meshes.forEach(m => { m.scale.setScalar(k0); m.visible = false; r.scene.add(m) })
      const f = finish(r.scene, r.camera, { bloom: 0.4 })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { time: 120 + lt })
        const grown = outCubic(span(lt, 0, 1.1)) * 0.98 + 0.02, i = Math.min(stages.length - 1, Math.floor(span(lt, 1.5, 3.4) * stages.length))
        meshes.forEach((m, j) => { m.visible = j === i }); setAge(meshes[i], i ? 1 : Math.max(0.001, grown))
        aim(r.camera, { p: [0.4, 1.1, 4.4], at: [0, 1.0, 0] }, { p: [0.2, 1.0, 3.7], at: [0, 0.95, 0] }, smooth(lt / 4))
      } }
    },
  },

  // ============================================================== Under the skin
  {
    id: 'wire', dur: 3.5, words: [word(0.6, 3.4, 'Every triangle, grown.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 8, size: 3, fov: 28 }), g = resolve({ family: 'skybell', seed: 3 }), d = grow(g, { detail: 0.35 * ctx.detail }), s = 2 / d.height
      const real = plant(ctx, d, {}), pts = posed(d, 20), body = clay(d, pts), edges = wire(d, pts)
      for (const m of [real, body, edges]) { m.scale.setScalar(s); m.position.y = -d.min[1] * s; r.scene.add(m) }
      const f = finish(r.scene, r.camera, { bloom: 0.4 })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { free: 0, time: 20 })
        const k = span(lt, 0.4, 2.4); real.visible = k < 0.02; body.visible = !real.visible; edges.userData.reveal.value = smoother(k) * 1.05
        orbit(r.camera, [0, 1.05, 0], 5.4, 1.4, 0.4 + lt * 0.16)
        return { hud: `TRIANGLES  ${fmt(d.triangles * smoother(k))}<br>POINTS     ${fmt(d.count * smoother(k))}<br>SEED       ${g.seed}` }
      } }
    },
  },
  {
    id: 'clusters', dur: 2.5, words: [word(0.3, 2.4, 'Built to be drawn fast.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 8, size: 3, fov: 28 }), g = resolve({ family: 'skybell', seed: 3 }), d = grow(g, { detail: 0.35 * ctx.detail }), s = 2 / d.height
      const { mesh, count } = clusters(d, posed(d, 20)); mesh.scale.setScalar(s); mesh.position.y = -d.min[1] * s; r.scene.add(mesh)
      const f = finish(r.scene, r.camera, { bloom: 0.3 })
      return { ...f, camera: r.camera, update(lt) { reset(ctx.renderer, { time: 20 }); orbit(r.camera, [0, 1.05, 0], lerp(5.4, 4.4, smooth(lt / 2.5)), 1.5, 0.96 + lt * 0.2); return { hud: `CLUSTERS   ${fmt(count)}<br>TRIANGLES  ${fmt(d.triangles)}` } } }
    },
  },
  {
    id: 'lod', dur: 3.5, words: [word(0.4, 3.4, 'Detail that follows the eye.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.studio, { floor: 16, size: 8, fov: 30 }), g = resolve({ family: 'kinjapanesemaple', seed: 2 })
      const levels = [grow(g, { detail: 1 * ctx.detail }), ...ladder(g).levels.slice(1)], tints = ['#5ff5d8', '#7fe36a', '#f2d24a', '#ff9a3c', '#ff5a6e'], h = levels[0].height, s = 1.8 / h
      const labels = levels.map((d, i) => {
        const pts = d.position, body = clay(d, pts, tints[i]), edges = wire(d, pts, '#0d1a1a'); edges.material.opacityNode = float(0.55)
        for (const m of [body, edges]) { m.scale.setScalar(s); m.position.set(i * 2.6, -levels[0].min[1] * s, 0); r.scene.add(m) }
        return { p: new THREE.Vector3(i * 2.6, -0.25, 0.4), text: `<b>${fmt(d.triangles)}</b> triangles` }
      })
      const f = finish(r.scene, r.camera, { bloom: 0.3 })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { time: 20 }); aim(r.camera, { p: [-1.5, 1.6, 6.2], at: [2.2, 0.8, 0] }, { p: [9.4, 2, 7.4], at: [9.6, 0.8, 0] }, smooth(lt / 3.5))
        return { labels }
      } }
    },
  },
  {
    id: 'genome', dur: 3.5, words: [word(0.5, 3.4, 'Numbers in. Life out.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.night, { floor: 10, size: 4, fov: 30 }), base = resolve({ family: 'netwood', seed: 25 })
      const steps = [[null], ['arms', 3], ['arms', 5], ['arms', 7], ['arms', 9], ['tendrils', 30], ['spread', 0.9], ['hue', 160], ['hue', 280]], variants = []
      let gnow = base
      for (const [k, v] of steps) { if (k) gnow = k === 'hue' ? { ...gnow, hue: v } : { ...gnow, genes: { ...gnow.genes, [k]: v } }; const m = plant(ctx, gnow, { detail: 0.4, height: 3.2, at: [0.9, 0, 0] }); m.visible = false; r.scene.add(m); variants.push({ m, g: gnow, k }) }
      const f = finish(r.scene, r.camera, { bloom: 0.8 })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 2.4, time: 130 + lt, exposure: 1.1 })
        const i = Math.max(0, Math.min(steps.length - 1, Math.floor((lt - 0.9) / 0.3) + 1)); variants.forEach((x, j) => { x.m.visible = j === i })
        orbit(r.camera, [0.2, 1.5, 0], 7.5, 1.8, 0.2 + lt * 0.06)
        const v = variants[i], G = v.g.genes, row = (k, val, on) => `<div class="${on ? 'on' : ''}"><span>${k}</span>${val}</div>`, shown = Math.floor(span(lt, 0, 0.8) * 9)
        const lines = [row('family', v.g.family), row('seed', v.g.seed), row('height', v.g.height.toFixed(2) + ' m'), row('form', v.g.form), row('arms', G.arms, v.k === 'arms'), row('tendrils', G.tendrils, v.k === 'tendrils'), row('spread', (+G.spread).toFixed(2), v.k === 'spread'), row('hue', v.g.hue, v.k === 'hue'), row('palette', v.g.palette)].slice(0, Math.max(1, shown))
        return { hud: `<div class="genome">${lines.join('')}</div>` }
      } }
    },
  },
  {
    id: 'splice', dur: 2.5, words: [word(0.4, 2.4, 'Splice any two.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.night, { floor: 12, size: 5, fov: 30 }), a = resolve({ family: 'skybell', seed: 3 }), b = resolve({ family: 'spiralrose', seed: 5 }), c = splice(a, b, 7, { mode: 'graft', blend: 0.5 })
      const pa = plant(ctx, a, { detail: 0.4, height: 1.6, at: [-2.6, 0, 0] }), pb = plant(ctx, b, { detail: 0.4, height: 1.6, at: [2.6, 0, 0] }), pc = plant(ctx, c, { detail: 0.5, height: 2.2, at: [0, 0, 0.4] })
      r.scene.add(pa, pb, pc); const f = finish(r.scene, r.camera, { bloom: 0.8 })
      const labels = [[pa, a], [pb, b], [pc, c]].map(([m, g]) => ({ p: new THREE.Vector3(m.position.x, -0.2, m.position.z), text: g.name.common }))
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 2.2, time: 140 + lt, free: 0, exposure: 1.1 }); setAge(pc, Math.max(0.001, outCubic(span(lt, 0.3, 1.8))))
        aim(r.camera, { p: [0, 1.45, 7.4], at: [0, 1, 0] }, { p: [0, 1.35, 6.4], at: [0, 1.05, 0] }, smooth(lt / 2.5))
        return { labels: lt > 0.2 ? labels.map((x, i) => i < 2 || lt > 1.2 ? x : null).filter(Boolean) : [] }
      } }
    },
  },

  // ============================================================== Worlds
  {
    id: 'field', dur: 8, words: [word(1.2, 3.8, 'Millions of plants.'), word(5.2, 7.9, 'One planet.')],
    async build(ctx) {
      const name = 'Second Earth', look = lookOf(name), w = look.w, r = room(ctx, { ...look, ground: '#3e4a2c', fog: '#9fb8cc', sun: ['#fff1dc', 3] }, { floor: 60000, size: 100, fov: 40, near: 0.1, far: 120000, fog: [40, 400] })
      const { tall, low } = fieldSpecies(w), grown = list => list.map(s => ({ share: s.share, ladders: s.variants.map(g => ladder(g)) })), wide = list => { const v = list.flatMap(s => s.ladders.map(l => l.width)).sort((a, b) => a - b); return v[v.length >> 1] ?? 2 }
      const canopy = grown(tall), under = grown(low)
      const inStand = (spacing, open = true) => { const back = Math.round(42 / spacing); for (let q = 0; q < 256; q++) for (let k = 0; k < 16; k++) { const cx = 256 + Math.round(Math.cos(k / 8 * Math.PI) * q), cz = 256 + Math.round(Math.sin(k / 8 * Math.PI) * q); if (standCpu(cx, cz) > 0.95 && (!open || standCpu(cx, cz + back) < 0.1)) return [(256 - cx) * spacing, (256 - cz) * spacing] } return [0, 0] }
      const S = Math.min(14, Math.max(4, wide(canopy) * 0.9)), s = Math.min(3, Math.max(0.7, wide(under) * 1.3)), N = ctx.preview ? 512 : 2048
      const fields = [plantField(ctx.renderer, { species: canopy, cells: [N, N], spacing: S, centre: inStand(S) })]
      if (under.length) fields.push(plantField(ctx.renderer, { species: under, cells: [N / 2, N / 2], spacing: s, centre: inStand(s, false), reach: { far: 90 }, merge: false, levelPx: [480, 70, 18, 6], seed: 2 }))
      for (const x of fields) r.scene.add(x.group)
      const a = finish(r.scene, r.camera, { bloom: 0.4 })
      // From orbit: the same world's colours on a globe.
      const space = new THREE.Scene(), cam2 = new THREE.PerspectiveCamera(36, 16 / 9, 0.01, 100); space.backgroundNode = stars()
      const globe = planetGlobe({ ocean: '#0a2c52', landA: '#' + C(w.ground).multiplyScalar(0.9).getHexString(), landB: '#7f8f5a', glow: '#5fffd8' }); space.add(globe)
      const b = finish(space, cam2, { bloom: 0.7 })
      const sky0 = C(look.sky), high = C('#0a1630'), plants = fields.reduce((n, x) => n + x.stats().plants, 0)
      return { view: a.view, camera: r.camera, update(lt) {
        reset(ctx.renderer, { time: 150 + lt, exposure: 1 })
        const up = smoother(span(lt, 0.9, 6)), h = 1.7 * Math.pow(900 / 1.7, up), fwd = lt * 1.2, pitch = lerp(0.05, 0.75, smooth(span(lt, 1, 5.5)))
        r.camera.position.set(0, h, 30 - fwd - up * h * 0.5); r.camera.lookAt(0, h - Math.sin(pitch) * 100, r.camera.position.z - Math.cos(pitch) * 100)
        r.camera.near = Math.max(0.1, h * 0.02); r.camera.far = Math.max(2000, h * 40); r.camera.updateProjectionMatrix()
        r.scene.userData.haze.near = Math.max(60, h * 1.5); r.scene.userData.haze.far = Math.max(500, h * 14); r.u.sky.value.copy(sky0).lerp(high, up * 0.6)
        for (const x of fields) x.update(r.camera)
        const k = smooth(span(lt, 5.2, 6.4))
        const d = lerp(1.35, 3.1, smoother(span(lt, 5.2, 8))); cam2.position.set(Math.sin(0.5 + lt * 0.04) * d, 0.35 * d, Math.cos(0.5 + lt * 0.04) * d); cam2.lookAt(0, lerp(0.5, 0, smooth(span(lt, 5.2, 7.5))), 0)
        globe.rotation.y = lt * 0.02
        return { second: b.view, mix: k, camera: k > 0.5 ? cam2 : r.camera, hud: lt > 1.2 && lt < 6 ? `<div class="count">${(plants / 1e6).toFixed(1)} million plants</div>` : '' }
      } }
    },
  },
  {
    id: 'worlds', dur: 7, words: [word(0.5, 6.8, 'Every world grows its own.')],
    async build(ctx) {
      const make = (name, o) => {
        const look = lookOf(name, o.look), r = room(ctx, look, { floor: o.floor ?? 120, size: 22, fov: 34, far: 4000, fog: o.fog ?? [25, 110], ground: o.ground ? { emissive: o.ground } : null, background: o.background })
        r.scene.add(plantWorld(name, { x: 0, z: -14, width: 60, depth: 36 }, { seed: o.seed ?? 4, detail: 0.25 * ctx.detail, species: 9, tint: 0 }))
        r.scene.add(plant(ctx, speciesOf(look.w, o.hero), { detail: 0.6, height: 2.6, turn: 0.6 }))
        if (o.extra) r.scene.add(o.extra(r))
        return { r, f: finish(r.scene, r.camera, { bloom: o.bloom ?? 0.5, dof: [16, 14, 1] }), name, o }
      }
      const giant = () => { const g = gasGiant(); g.scale.setScalar(500); g.position.set(-700, 380, -2200); return g }
      const cuts = [
        make('Lava world', { hero: 21, ground: seams(), glow: 1.6, bloom: 0.8, look: { sky: '#3a1410', low: '#120606', ground: '#1c1412' }, from: [7, 1.6, 10], to: [4.5, 1.3, 6.5] }),
        make('Ice moon', { hero: 5, glow: 1.2, exposure: 0.8, look: { env: 0.5, ground: '#9fb3c4' }, from: [-7, 2.2, 10], to: [-4.5, 1.8, 6.5] }),
        make('Carbon world', { hero: 9, glow: 1.8, bloom: 0.7, look: { sky: '#2a2c33', low: '#0b0b0e', ground: '#111114' }, from: [6.5, 1.5, 9.5], to: [4, 1.2, 6] }),
        make('Gas giant skies', { hero: 3, floor: 0, glow: 1.6, fog: [60, 5000], extra: giant, from: [-8, 1.6, 12], to: [-5, 2.2, 7.5] }),
      ]
      return { view: cuts[0].f.view, camera: cuts[0].r.camera, update(lt) {
        const i = Math.min(3, Math.floor(lt / 1.75)), c = cuts[i], k = (lt - i * 1.75) / 1.75
        reset(ctx.renderer, { glow: c.o.glow, free: 0, time: 160 + lt, exposure: c.o.exposure ?? 1 }); T.value = 160 + lt
        aim(c.r.camera, { p: c.o.from.map(v => v * 0.75), at: [0, 1.3, 0] }, { p: c.o.to.map(v => v * 0.8), at: [0, 1.4, 0] }, smooth(k)); c.f.u.focus.value = c.r.camera.position.length()
        return { view: c.f.view, camera: c.r.camera, words: [[0, 1.75, c.name, 'place']].map(([a, b, t, cl]) => [i * 1.75 + 0.15 + a, i * 1.75 + b - 0.1, t, cl]) }
      } }
    },
  },
  {
    id: 'deep', dur: 5, words: [word(1, 4.8, 'Even the deep.')],
    async build(ctx) {
      const r = room(ctx, LOOKS.reef, { floor: 40, size: 14, fov: 36, fog: [3, 30], sunAt: [-2, 10, 2], ground: { emissive: caustics(0.55) } })
      const fams = ['kelp', 'anemone', 'staghorn', 'seafan', 'tallycoral', 'flutedanemone', 'braindome', 'sealily', 'softree', 'discanemone', 'coralbloom', 'veilcorals'], q = rng(77)
      fams.forEach((fam, i) => {
        const g = species('Ocean world', 300 + i * 11, fam), n = fam === 'kelp' ? 14 : 6, mats = []
        for (let j = 0; j < n; j++) { const a = q() * 6.28, d = 1 + q() * 13, k = (fam === 'kelp' ? 1.6 : 0.7) + q() * 0.8; mats.push(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d - 4), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q() * 6.28, 0)), new THREE.Vector3(k, k, k))) }
        const d0 = grow(g, { detail: 0.3 * ctx.detail }), m = createField(d0, mats); r.scene.add(m)
      })
      const dust = motes(400, [24, 8, 24], [0, 0, -3], '#bffff4', 0.015); r.scene.add(dust)
      const f = finish(r.scene, r.camera, { bloom: 0.6, dof: [5, 4, 1.2] })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { medium: 1, strength: 1.4, glow: 1.8, time: 170 + lt, exposure: 0.72 }); T.value = 170 + lt; dust.update(170 + lt)
        aim(r.camera, { p: [-8, 3.4, 10], at: [-1, 0.8, -2] }, { p: [3, 3.2, 5.5], at: [5, 0.6, -5] }, smooth(lt / 5)); f.u.focus.value = 7
      } }
    },
  },
  {
    id: 'hero', dur: 6, dipOut: 1.2, words: [word(1.6, 6, '<img src="../docs/media/logo-dark.svg" alt="AstrobotanyJS">', 'logo end'), word(2.6, 6, 'github.com/AdamJSturrock/AstrobotanyJS', 'url')],
    async build(ctx) {
      const look = { ...LOOKS.night, sky: '#141a3a', low: '#03040c' }, r = room(ctx, look, { floor: 90, size: 30, fov: 36, far: 600, fog: [30, 120], background: stars('#04061a') })
      const hero = plant(ctx, resolve({ family: 'netwood', seed: 25 }), { detail: 0.8, height: 13 }); r.scene.add(hero)
      const forest = plantWorld('Red dwarf jungle', { x: 0, z: -14, width: 90, depth: 50 }, { seed: 3, detail: 0.22 * ctx.detail, species: 9, tint: 0 }); r.scene.add(forest)
            const dust = motes(300, [40, 14, 40], [0, 0, 0], '#7ff7ff', 0.03); r.scene.add(dust)
      const f = finish(r.scene, r.camera, { bloom: 0.9 })
      return { ...f, camera: r.camera, update(lt) {
        reset(ctx.renderer, { glow: 2.8, time: 180 + lt, exposure: 1.1 }); dust.update(180 + lt)
        aim(r.camera, { p: [3, 1.4, 24], at: [0, 8, 0], fov: 40 }, { p: [-2, 4.5, 34], at: [0, 10.5, 0], fov: 38 }, smoother(lt / 6))
      } }
    },
  },

  // ============================================================== The wall: one plant, then thousands
  {
    id: 'grid', dur: 12, words: [word(2.3, 6.3, 'Infinite alien plants', 'word huge'), word(6.7, 11.9, 'Infinite possibilities', 'word huge'), word(7.6, 11.9, `${FAMILIES.size} families · ${Object.keys(PLANETS).length} worlds`, 'word under')],
    async build(ctx) {
      // A wall of COLS x ROWS tiles, one plant on each. Every tile keeps regrowing a new plant from a pool, on its own beat. Close
      // up the tiles draw from a pool grown in detail; from far off, the same species grown coarse, so thousands stay cheap.
      const COLS = 128, ROWS = 72, N = COLS * ROWS, P = ctx.preview ? 16 : 40, HOLD = 3.4
      const r = room(ctx, { ...LOOKS.night, sky: '#03040b', low: '#000002' }, { floor: 0, size: 40, fov: 30, near: 0.02, far: 400, sunAt: [-4, 6, 9] })
      r.sun.intensity = 2.2; r.scene.environmentIntensity = 0.35
      const ids = [...FAMILIES.keys()].filter(k => !k.startsWith('veg') && !k.startsWith('fruit')), planets = Object.keys(PLANETS), q = rng(4242)
      const heroG = species('Blue star meadow', 77, 'spiralrose'), genomes = [heroG], homes = ['Blue star meadow']
      while (genomes.length < P) { const home = planets[Math.floor(q() * planets.length)]; homes.push(home); genomes.push(species(home, 900 + genomes.length * 31, ids[Math.floor(q() * ids.length)])) }
      const cap = Math.min(1000, Math.ceil(N / P * 2.2) + 64),   // (under 1024 copies a plant reads its matrices from a uniform buffer, which leaves vertex inputs free)
        pool = (detail, list) => list.map(g => {
        const d = grow(g, { detail: detail * ctx.detail }); if (d.lenses?.length) d.lenses = []
        const m = createField(d, Array.from({ length: cap }, () => new THREE.Matrix4())), f = m.userData.plant
        m.castShadow = m.receiveShadow = false; m.frustumCulled = false; m.count = 0; r.scene.add(m)
        return { m, s: 0.8 / Math.max(f.height, Math.max(f.hi[0] - f.lo[0], f.hi[2] - f.lo[2]) * 0.85, 0.05), c: [(f.lo[0] + f.hi[0]) / 2, (f.lo[2] + f.hi[2]) / 2], n: 0 }
      })
      const near = pool(0.35, genomes), far = pool(0.05, genomes)
      const tint = homes.map(h => C(lookOf(h).sky))
      const hero = plant(ctx, heroG, { detail: 0.9 }), hf = hero.userData.plant, hs = 0.8 / Math.max(hf.height, Math.max(hf.hi[0] - hf.lo[0], hf.hi[2] - hf.lo[2]) * 0.85, 0.05)
      hero.scale.setScalar(hs); hero.position.set(-(hf.lo[0] + hf.hi[0]) / 2 * hs, -0.42, 0.35 - (hf.lo[2] + hf.hi[2]) / 2 * hs); r.scene.add(hero)
      const cards = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicNodeMaterial(), N); cards.frustumCulled = false; r.scene.add(cards)
      const tiles = Array.from({ length: N }, (_, i) => { const x = (i % COLS) - COLS / 2, y = Math.floor(i / COLS) - ROWS / 2, h = rng(i * 7 + 3); return { x, y, per: 1.4 + h() * 2.2, ph: h() * 9, spin: h() * 6.28, seed: Math.floor(h() * 1e6) } })
      const centre = tiles.findIndex(t => t.x === 0 && t.y === 0), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color()
      const f = finish(r.scene, r.camera, { bloom: 0.7 })
      return { ...f, camera: r.camera, update(lt) {
        // The pull back: from one tile filling the screen to the whole wall, even in the log of the distance. Thousands of
        // glowing specks would bloom into one haze, so the glow and the bloom fall as the wall grows.
        const k = smoother(span(lt, 0.5, 11.2))
        reset(ctx.renderer, { glow: lerp(2.2, 0.7, smooth(span(k, 0.3, 0.75))), time: 200 + lt, exposure: 1.1 }); f.u.bloom.value = lerp(0.7, 0.12, smooth(span(k, 0.3, 0.75)))
        const dist = 2.1 * Math.pow(100 / 2.1, k), hh = dist * Math.tan(15 * Math.PI / 180), hw = hh * 16 / 9
        r.camera.position.set(0.04 * dist, 0.05 + 0.02 * dist, dist); r.camera.lookAt(0, 0, 0); r.camera.near = dist * 0.02; r.camera.far = dist * 3; r.camera.updateProjectionMatrix()
        const px = 1080 / (2 * hh), set = px > 70 ? near : far, other = set === near ? far : near
        for (const b of other) b.m.count = 0
        for (const b of set) b.n = 0
        hero.visible = lt < HOLD + 0.05
        for (let i = 0; i < N; i++) {
          const t = tiles[i], vis = Math.abs(t.x) < hw + 1 && Math.abs(t.y) < hh + 1
          let sp = 0, since = 9
          if (i !== centre || lt > HOLD) { const u = (lt + t.ph) / t.per, n = Math.floor(u); sp = Math.floor(rng(t.seed + n * 7919)() * P); since = (u - n) * t.per }
          if (i === centre && lt > HOLD) since = Math.min(since, lt - HOLD)
          const glow = Math.exp(-since * 3.5)
          col.copy(tint[sp]).multiplyScalar(0.12 + 0.45 * glow); cards.setColorAt(i, col)
          M.makeScale(0.95, 0.95, 1).setPosition(t.x, t.y, 0); cards.setMatrixAt(i, M)
          if (!vis || (i === centre && lt < HOLD)) continue
          const b = set[sp]; if (b.n >= cap) continue
          const g = b.s * Math.min(1, outCubic(since / 0.5) * 1.04), a = t.spin + lt * 0.5
          Q.setFromAxisAngle(Y, a); V.set(-b.c[0] * g, 0, -b.c[1] * g).applyQuaternion(Q).add(S.set(t.x, t.y - 0.42, 0.35)); S.set(g, g, g)
          b.m.setMatrixAt(b.n++, M.compose(V, Q, S))
        }
        for (const b of set) { b.m.count = b.n; b.m.instanceMatrix.needsUpdate = true }
        cards.instanceMatrix.needsUpdate = true; cards.instanceColor.needsUpdate = true
        hero.rotation.y = lt * 0.5
      } }
    },
  },
]

// The cut: [id, seconds on screen, [from, to] of the shot's own time it plays (faster when wider than the seconds), more].
// The director snaps each cut to the music's beats (trailer/beats.js) and puts the grid on the music's lift.
const CUT = [
  ['void', 2.5, [1.2, 5.8], { dipIn: 0.25 }], ['ignite', 3, [0.3, 5.8]], ['flash', 2.5], ['mark', 2, [0, 2.5]],
  ['worlds', 4.5, [0, 7]], ['deep', 3, [0.8, 5]],
  ['breathe', 2.5, [0, 3]], ['glow', 2.5, [0, 3]], ['touch', 2.5, [0, 3]], ['hunt', 2, [0, 2.5]], ['seasons', 3, [0, 4]], ['die', 3, [0, 4]],
  ['wire', 2.5, [0, 3.5]], ['lod', 2.5, [0, 3.5]], ['genome', 3, [0, 3.5]], ['splice', 2, [0, 2.5]],
  ['field', 6, [0, 8]], ['grid', 12, [0, 12], { lift: true }], ['hero', 5.5, [0, 6]],
]
export const SHOTS = CUT.map(([id, dur, take, more]) => { const s = ALL.find(x => x.id === id); if (!s) throw new Error(`no shot ${id}`); return { ...s, dur, take: take ?? [0, s.dur], ...more } })
