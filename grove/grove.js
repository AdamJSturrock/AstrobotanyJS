// The same dense grove with and without three's meshlet pipeline, side by side in time: switch, look, and measure on this device.
import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { MeshletDrawingPipeline } from 'three/addons/pipelines/MeshletDrawingPipeline.js'
import { createGrove, suits } from '../src/three/grove.js'

const $ = id => document.getElementById(id), now = $('now'), query = new URLSearchParams(location.search), wait = ms => new Promise(r => setTimeout(r, ms))
const SPECIES = ['kinenglishoak', 'birch', 'oak', 'spruce', 'kelp', 'pitcher', 'starbloom', 'gillcap'], DETAIL = +query.get('detail') || 0.5
const buttons = ['on', 'off', 'show', 'count', 'test'].map($), lock = v => { for (const b of buttons) b.disabled = v }

const renderer = new THREE.WebGPURenderer({ antialias: true, trackTimestamp: true })
try { await renderer.init() } catch (e) { now.textContent = 'This browser cannot draw the grove. Try a current version of Chrome, Edge or Safari.'; throw e }
const gpu = renderer.backend.isWebGPUBackend === true, timed = gpu && renderer.hasFeature('timestamp-query')
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; document.body.prepend(renderer.domElement)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 500), controls = new OrbitControls(camera, renderer.domElement)
scene.background = new THREE.Color('#8b8377'); scene.fog = new THREE.Fog('#8b8377', 40, 190)
camera.position.set(0, 4, 26); controls.target.set(0, 4, 0); controls.enableDamping = true; controls.maxPolarAngle = Math.PI * 0.52; controls.maxDistance = 120
const sun = new THREE.DirectionalLight('#fff1dc', 3.4), sky = new THREE.HemisphereLight('#cfd6df', '#5b4f43', 1.3); sun.position.set(-40, 70, 30); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05; scene.add(sun, sky)
const floor = new THREE.Mesh(new THREE.CircleGeometry(400, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: '#6b6054', roughness: 1 })); floor.receiveShadow = true; scene.add(floor)

const plain = renderer.drawingPipeline, cut = gpu ? new MeshletDrawingPipeline() : null
let plants = null, groves = {}, mode = 'off', walking = false, building = false

async function growAll() {
  const w = new Worker(new URL('../studio/grower.js', import.meta.url), { type: 'module' }), one = (id, family) => new Promise((ok, no) => { w.onmessage = ({ data }) => data.error ? no(new Error(data.error)) : ok(data.d); w.onerror = no; w.postMessage({ id, genome: { family, seed: 25 }, options: { detail: DETAIL } }) })
  const list = []; for (const [i, f] of SPECIES.entries()) { now.textContent = `Growing ${i + 1} of ${SPECIES.length} species`; const d = await one(i, f); if (suits(d)) list.push(d) } w.terminate(); return list
}
/** The same places every time: a jittered grid out from the middle, with a small clearing to stand in. */
function layout(n) {
  let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, places = plants.map(() => []), step = 4.2, side = Math.ceil(Math.sqrt(n * 1.1)), cells = []
  for (let i = 0; i < side * side; i++) { const x = (i % side - side / 2 + r() * 0.8) * step, z = (Math.floor(i / side) - side / 2 + r() * 0.8) * step, k = Math.floor(r() * plants.length), size = 0.75 + r() * 0.5, turn = r() * 6.283; if (Math.hypot(x, z) > 5) cells.push({ x, z, k, size, turn }) }
  cells.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z)); const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), by = new THREE.Vector3()
  for (const c of cells.slice(0, n)) places[c.k].push(new THREE.Matrix4().compose(at.set(c.x, 0, c.z), q.setFromAxisAngle(up, c.turn), by.setScalar(c.size)))
  return plants.map((data, i) => ({ data, places: places[i] })).filter(s => s.places.length)
}
const free = g => { if (!g) return; scene.remove(g); g.traverse(o => { if (o.isMesh) o.geometry.dispose() }) }
async function use(next) {
  building = true; lock(true); renderer.setAnimationLoop(null)
  if (!groves[next]) { now.textContent = next === 'on' ? 'Cutting the plants into meshlets' : 'Planting'; await wait(30); groves[next] = createGrove(layout(+$('count').value), { meshlets: next === 'on' }) }
  for (const k of ['on', 'off']) if (groves[k]) { if (k === next) scene.add(groves[k]); else scene.remove(groves[k]) }
  mode = next; renderer.drawingPipeline = next === 'on' ? cut : plain; const t = performance.now(); await renderer.compileAsync(scene, camera); groves[next].ready ??= performance.now() - t
  frames.length = 0; building = false; lock(false); $('on').disabled = $('show').disabled = !gpu; $('on').setAttribute('aria-pressed', next === 'on'); $('off').setAttribute('aria-pressed', next === 'off'); $('show').disabled = next !== 'on'; renderer.setAnimationLoop(frame)
}
const frames = []; let last = 0, said = 0, gpuMs = 0, asking = false
const mid = a => a.length ? [...a].sort((x, y) => x - y)[a.length >> 1] : 0, big = n => n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n)
const planted = () => layoutTriangles ??= layout(+$('count').value).reduce((n, s) => n + s.data.triangles * s.places.length, 0); let layoutTriangles = null
async function askGpu() { if (!timed || asking) return; asking = true; try { const [r, c] = await Promise.all([renderer.resolveTimestampsAsync('render'), renderer.resolveTimestampsAsync('compute')]); gpuMs = (r || 0) + (c || 0); seenGpu?.push(gpuMs) } catch {} asking = false }
let seenGpu = null
function frame(t) {
  if (last) { frames.push(t - last); if (frames.length > 60) frames.shift() } last = t
  if (!walking) controls.update(); renderer.render(scene, camera); if (timed && Math.random() < 0.2) askGpu()
  if (t - said > 500 && !walking) { said = t; now.textContent = `${(1000 / (mid(frames) || 16)).toFixed(0)} frames a second${timed && gpuMs ? `, ${gpuMs.toFixed(1)} ms on the graphics card` : ''}. ${mode === 'on' ? `${big(cut.info.triangles)} triangles drawn` : 'No clusters'} of ${big(planted())} planted.` }
}
// The same walk through the trees both ways.
const walk = u => { const a = u * Math.PI * 1.5, r = 24 - 14 * u; camera.position.set(Math.sin(a) * r, 3 + 2 * Math.sin(u * 9), Math.cos(a) * r); camera.lookAt(Math.sin(a + 2.2) * 30, 4, Math.cos(a + 2.2) * 30) }
async function measure(which) {
  await use(which); lock(true); walking = true; walk(0); await wait(1200); now.textContent = `Walking, ${which === 'on' ? 'with' : 'without'} meshlets`; const dts = []; seenGpu = []; let before = 0; const start = performance.now()
  await new Promise(done => { const go = t => { const u = (performance.now() - start) / 8000; if (u >= 1) return done(); if (before) dts.push(t - before); before = t; walk(u); requestAnimationFrame(go) }; requestAnimationFrame(go) })
  const slow = [...dts].sort((a, b) => b - a), out = { fps: 1000 * dts.length / dts.reduce((a, b) => a + b, 0), worst: slow[Math.floor(slow.length * 0.05)] ?? 0, gpu: mid(seenGpu), triangles: which === 'on' ? cut.info.triangles : planted(), ready: groves[which].ready }; seenGpu = null; walking = false; return out
}
async function compare() {
  const showed = cut.debug; if (showed) toggleClusters(); $('result').textContent = ''; const home = camera.position.clone(), off = await measure('off'), on = await measure('on')
  camera.position.copy(home); controls.update(); lock(false)
  const ms = v => v ? `${v.toFixed(1)} ms` : '–', row = (name, a, b) => `<tr><td>${name}</td><td>${a}</td><td>${b}</td></tr>`
  $('result').innerHTML = `<table><tr><th>${(+$('count').value).toLocaleString('en')} plants</th><th>Without</th><th>Meshlets</th></tr>${row('Frames a second', off.fps.toFixed(0), on.fps.toFixed(0))}${row('Slowest 5% of frames', `${off.worst.toFixed(0)} ms`, `${on.worst.toFixed(0)} ms`)}${timed ? row('Graphics card', ms(off.gpu), ms(on.gpu)) : ''}${row('Triangles sent', big(off.triangles), on.triangles ? big(on.triangles) : '–')}${row('Set-up', `${(off.ready / 1000).toFixed(1)} s`, `${(on.ready / 1000).toFixed(1)} s`)}</table>`
  return { off, on }
}
function toggleClusters() { cut.debug = !cut.debug; $('show').setAttribute('aria-pressed', cut.debug) }
$('on').onclick = () => mode !== 'on' && use('on'); $('off').onclick = () => mode !== 'off' && use('off'); $('show').onclick = toggleClusters; $('test').onclick = compare
$('count').onchange = async () => { const m = mode; layoutTriangles = null; for (const k of ['on', 'off']) { free(groves[k]); delete groves[k] } await use(m) }
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight) })

$('count').value = [...$('count').options].some(o => o.value === query.get('plants')) ? query.get('plants') : matchMedia('(pointer: coarse)').matches ? '300' : '1000'
try {
  plants = await growAll(); await use(gpu ? 'on' : 'off')
  if (!gpu) { $('test').disabled = true; $('result').textContent = 'This browser has no WebGPU, which meshlets need, so only the usual way of drawing is here.' }
} catch (e) { console.error(e); now.textContent = 'The grove did not start. Reload the page to try again.' }
window.grove = { renderer, scene, camera, use, compare, cut, get mode() { return mode }, get groves() { return groves } }
