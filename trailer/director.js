// The director: plays the trailer (docs/TRAILER.md) on its own clock. Nothing on screen depends on the real time: seek(t)
// always draws the same picture for the same t, so a recorder can step it frame by frame.
//   ?shot=<id>  one shot      ?t=<s>  start at a time      ?frame=<n>&fps=<f>  hold one exact frame      ?preview=1  low detail
// window.trailer = { duration, shots: [{ id, start, end }], seek(t) -> Promise, ready() -> Promise }
import * as THREE from 'three/webgpu'
import { SHOTS } from './shots.js'
import { clamp01, environment, post, T } from './stage.js'
import { BEATS, LIFT } from './beats.js'

const q = new URLSearchParams(location.search), preview = ['1', 'true', ''].includes(q.get('preview') ?? 'x'), only = q.get('shot')
const fps = +q.get('fps') || 60, frame = q.has('frame') ? +q.get('frame') : null, from = +q.get('t') || 0
const $ = id => document.getElementById(id)

// The timeline: every shot end to end, or the one asked for from 0. With music, the shots before the lift stretch so the lift
// shot starts on the music's lift, and every cut moves to the nearest beat. A shot plays its own time `take` across whatever
// seconds it gets, so a cut that moves only changes its speed.
let at = 0
const timeline = SHOTS.map(s => { const x = { ...s, start: at, end: at + s.dur }; at += s.dur; return x })
if (BEATS?.length) {
  const lift = timeline.find(s => s.lift), k = LIFT && lift ? LIFT / lift.start : 1, warp = t => (LIFT && lift && t > lift.start + 1e-6 ? LIFT + t - lift.start : t * k)
  const near = t => BEATS.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, BEATS[0])
  let prev = 0
  for (const s of timeline) { const want = warp(s.end); let end = near(want); if (end < prev + 0.6 * s.dur) end = want; s.start = prev; s.end = end; prev = end }
}
for (const s of timeline) s.dur = s.end - s.start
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
function overlay(s, lt, real, out, camera) {   // lt: the shot's own time; real: seconds into the cut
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
  $('black').style.opacity = Math.max(dipIn ? 1 - clamp01(real / dipIn) : 0, dipOut ? clamp01((real - (s.dur - dipOut)) / dipOut) : 0).toFixed(3)
}

/** Draws the picture at trailer time t, at once. */
function draw(t) {
  t = Math.max(0, Math.min(duration - 1e-4, t))
  const s = list.find(x => t < x.end) ?? list.at(-1), lt = t - s.start, [a, b] = s.take ?? [0, s.dur], ct = a + (lt / s.dur) * (b - a)
  T.value = t
  const out = s.built.update(ct) ?? {}, view = out.view ?? s.built.view
  fx.render(view, out.second, out.mix ?? 0)
  overlay(s, ct, lt, out, out.camera ?? view.camera)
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

// Live: play from ?t on the clock of the screen, or hold one frame. With trailer/music.mp3 the music is the clock, so picture
// and sound stay together; a browser that will not play sound before a click shows a line asking for one.
await ready()
if (frame !== null) await seek(frame / fps)
else {
  const music = only ? null : await fetch('music.mp3', { method: 'HEAD' }).then(r => r.ok ? new Audio('music.mp3') : null, () => null)
  const go = t => { startT = t; startedAt = performance.now(); if (music) { music.currentTime = t; if (playing) music.play().catch(() => { $('status').textContent = 'Click for sound'; addEventListener('pointerdown', () => { $('status').textContent = ''; go(now) }, { once: true }) }) } }
  playing = true; go(from)
  const loop = () => {
    if (playing) {
      let t = music && !music.paused ? music.currentTime : startT + (performance.now() - startedAt) / 1000
      if (t >= duration) { t = 0; go(0) }
      draw(t)
    }
    requestAnimationFrame(loop)
  }
  requestAnimationFrame(loop)
  addEventListener('keydown', e => {
    if (e.key === ' ') { playing = !playing; if (!playing) music?.pause(); go(now) }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { go(Math.max(0, now + (e.key === 'ArrowRight' ? 1 : -1))); if (!playing) draw(startT) }
  })
}
addEventListener('resize', () => { size(); if (!playing) draw(now) })
