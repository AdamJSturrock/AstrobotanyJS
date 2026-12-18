// The director: plays the trailer (docs/TRAILER.md) on its own clock. Nothing on screen depends on the real time: seek(t)
// always draws the same picture for the same t, so a recorder can step it frame by frame.
//   ?shot=<id>  one shot      ?t=<s>  start at a time      ?frame=<n>&fps=<f>  hold one exact frame      ?preview=1  low detail
// window.trailer = { duration, shots: [{ id, start, end }], seek(t) -> Promise, ready() -> Promise }
import * as THREE from 'three/webgpu'
import { SHOTS } from './shots.js'
import { clamp01, environment, post, T } from './stage.js'

const q = new URLSearchParams(location.search), preview = ['1', 'true', ''].includes(q.get('preview') ?? 'x'), only = q.get('shot')
const fps = +q.get('fps') || 60, frame = q.has('frame') ? +q.get('frame') : null, from = +q.get('t') || 0
const $ = id => document.getElementById(id)

// The timeline: every shot end to end, or the one asked for from 0.
let at = 0
const timeline = SHOTS.map(s => { const x = { ...s, start: at, end: at + s.dur }; at += s.dur; return x })
const list = only ? timeline.filter(s => s.id === only).map(s => ({ ...s, start: 0, end: s.dur })) : timeline
if (!list.length) throw new Error(`No shot "${only}". Shots: ${SHOTS.map(s => s.id).join(', ')}`)
const duration = list.at(-1).end

const canvas = $('screen'), renderer = new THREE.WebGPURenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
let fx = null, built = false, building = null
const size = () => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false) }

async function build() {
  await renderer.init(); size()
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  fx = post(renderer)
  const ctx = { renderer, env: environment(renderer), preview, detail: preview ? 0.45 : 1 }
  for (const s of list) {
    $('status').textContent = `Growing ${s.id}…`; await new Promise(r => setTimeout(r))
    const t0 = performance.now(); s.built = await s.build(ctx); s.buildMs = performance.now() - t0
  }
  // Draw each shot once, so every material is compiled before the clock starts.
  for (const s of list) { $('status').textContent = `Preparing ${s.id}…`; console.info(`preparing ${s.id}`); draw(s.start + 0.01); await renderer.backend.device?.queue.onSubmittedWorkDone() }
  $('status').textContent = ''; built = true
}

// ------------------------------------------------------------------ words, numbers and labels over the picture

const fade = (t, a, b, edge = 0.35) => clamp01(Math.min((t - a) / edge, (b - t) / edge))
function overlay(s, lt, out, camera) {
  const words = [...(s.words ?? []), ...(out.words ?? [])], html = []
  for (const [a, b, text, cls] of words) {
    const k = fade(lt, a, b); if (k <= 0) continue
    const rise = (1 - k) * 0.6, spread = cls.includes('word') ? (1 - k) * 0.12 : 0
    html.push(`<div class="${cls}" style="opacity:${k.toFixed(3)};transform:translate(-50%, ${rise}vw) scale(${(0.985 + 0.015 * k).toFixed(4)});letter-spacing:${spread ? `calc(var(--track) + ${spread.toFixed(3)}em)` : ''}">${text}</div>`)
  }
  $('words').innerHTML = html.join('')
  $('hud').innerHTML = out.hud ?? ''
  const v = new THREE.Vector3()
  $('labels').innerHTML = (out.labels ?? []).map(l => { v.copy(l.p).project(camera); return v.z > 1 ? '' : `<div class="label" style="left:${((v.x + 1) / 2 * 100).toFixed(2)}%;top:${((1 - v.y) / 2 * 100).toFixed(2)}%">${l.text}</div>` }).join('')
  const dipIn = s.dipIn ?? 0, dipOut = s.dipOut ?? 0
  $('black').style.opacity = Math.max(dipIn ? 1 - clamp01(lt / dipIn) : 0, dipOut ? clamp01((lt - (s.dur - dipOut)) / dipOut) : 0).toFixed(3)
}

/** Draws the picture at trailer time t, at once. */
function draw(t) {
  t = Math.max(0, Math.min(duration - 1e-4, t))
  const s = list.find(x => t < x.end) ?? list.at(-1), lt = t - s.start
  T.value = t
  const out = s.built.update(lt) ?? {}, view = out.view ?? s.built.view
  fx.render(view, out.second, out.mix ?? 0)
  overlay(s, lt, out, out.camera ?? view.camera)
  now = t
}

let now = 0, playing = false, startedAt = 0, startT = 0
const ready = () => building ??= build()
/** Draws time t and resolves when the picture is on the screen. */
async function seek(t) {
  await ready(); draw(t); await renderer.backend.device?.queue.onSubmittedWorkDone()
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
}

window.trailer = { duration, shots: list.map(({ id, start, end }) => ({ id, start, end })), seek, ready, get buildMs() { return Object.fromEntries(list.map(s => [s.id, Math.round(s.buildMs ?? 0)])) } }

// Live: play from ?t on the clock of the screen, or hold one frame.
await ready()
if (frame !== null) await seek(frame / fps)
else {
  playing = true; startT = from; startedAt = performance.now()
  const loop = () => { if (playing) { const t = startT + (performance.now() - startedAt) / 1000; draw(t % duration) } requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
  addEventListener('keydown', e => {
    if (e.key === ' ') { playing = !playing; startT = now; startedAt = performance.now() }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { startT = Math.max(0, now + (e.key === 'ArrowRight' ? 1 : -1)); startedAt = performance.now(); if (!playing) draw(startT) }
  })
}
addEventListener('resize', () => { size(); if (!playing) draw(now) })
