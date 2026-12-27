// Plays plant voices (src/voice.js) through Web Audio, placed round the camera. No three.js needed: it only reads positions.
//   const chorus = createChorus(); for (const p of plants) chorus.add(p)
//   button.onclick = () => chorus.start()            // off until asked for, and only from a press: browsers insist, and so do we
//   chorus.update(camera)                            // every frame
//   chorus.touch(plant); chorus.alarm(plant)         // when a hand or an axe comes
// The sounds are worked out by renderCall() once per species and kept, so playing one costs a phone three small audio nodes.
import { createConductor, placeVoice, renderCall, rateOf, scaleOf, voiceOf } from '../voice.js'

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches
/** Where a camera, or { at, right }, listens from. */
function ears(c) { if (c?.at) return { at: c.at, right: c.right ?? [1, 0, 0] }; const m = c?.matrixWorld?.elements; return m ? { at: [m[12], m[13], m[14]], right: [m[0], m[1], m[2]] } : { at: [0, 1.6, 0], right: [1, 0, 0] } }
const spotOf = o => Array.isArray(o) ? o : o?.matrixWorld ? [o.matrixWorld.elements[12], o.matrixWorld.elements[13], o.matrixWorld.elements[14]] : Array.isArray(o?.position) ? o.position : o?.position ? [o.position.x, o.position.y, o.position.z] : [0, 0, 0]
/** The empty room of a wood: noise that dies away and darkens. */
function room(ac, seconds = 1.3) {
  const n = Math.floor(ac.sampleRate * seconds), b = ac.createBuffer(2, n, ac.sampleRate); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 1073741823.5 - 1
  for (let c = 0; c < 2; c++) { const x = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (0.5 - 0.42 * t) * (rnd() - y); x[i] = y * (1 - t) ** 3.2 * Math.min(1, i / (ac.sampleRate * 0.012)) } }
  return b
}

const HEARD = { touch: ['touch', 1], pulse: ['touch', 0.6], hide: ['touch', 0.8], notice: ['touch', 0.5], release: ['touch', 0.45], lure: ['call', 1], wake: ['call', 0.8], heal: ['call', 0.7], chop: ['alarm', 0.9], mine: ['alarm', 0.6], cut: ['alarm', 0.9], felled: ['alarm', 1], picked: ['alarm', 0.6], harvest: ['alarm', 0.6], snap: ['alarm', 0.8], hit: ['alarm', 0.7], sting: ['alarm', 0.6] }

/**
 * createChorus(audioContext?, { volume = 0.8, limit, density = 1.1, reach = 1, scale, season = 1, room = 0.3, seed = 1 }) -> chorus
 * Silent until start(). Give it your game's own AudioContext to share one, or `output`, a node of yours to play into; or nothing, and it makes one at start().
 * limit: voices at once (5 on a phone, 8 elsewhere). density: new calls a second. reach: how far voices carry, times their own reach.
 */
export function createChorus(audioContext = null, { volume = 0.8, limit = coarse() ? 5 : 8, density = 1.1, reach = 1, scale = null, season = 1, room: wet = 0.3, seed = 1, output = null } = {}) {
  let ac = audioContext, own = false, on = false, nodes = null, cam = ears(), next = 0, made = 0, ready = 0, conductor = null, sc = scale, when = season
  const singers = new Map(), sounds = new Map(), live = new Set(), late = [], MOST = 90
  let ids = 1
  const lead = () => conductor ??= createConductor({ scale: sc ??= scaleOf(singers.values().next().value?.genome), seed, limit, density, reach })
  const speak = s => voiceOf(s.genome, { ...s.options, season: when, scale: sc })
  /** Its sound as an AudioBuffer, worked out once. A few at a time: `may` says whether there is time for another in this frame. */
  function sound(v, what, take, may) {
    const key = `${v.seed}:${v.kind}:${v.hz}:${v.water}:${v.seconds}:${what}:${take}`, had = sounds.get(key); if (had) { sounds.delete(key); sounds.set(key, had); return had } // most recently used last
    if (!may) return null
    const rate = rateOf(v), x = renderCall(v, { what, take, sampleRate: rate }), b = ac.createBuffer(1, x.length, rate); b.copyToChannel(x, 0); sounds.set(key, b); made++
    if (sounds.size > MOST) sounds.delete(sounds.keys().next().value); return b
  }
  function build() {
    const out = ac.createGain(), limiter = ac.createDynamicsCompressor(), send = ac.createGain(), hall = ac.createConvolver(); out.gain.value = 0.0001
    // The limiter only works when an alarm sets everything off at once; a calm forest passes below it untouched.
    limiter.threshold.value = -9; limiter.ratio.value = 12; limiter.knee.value = 6; limiter.attack.value = 0.004; limiter.release.value = 0.25
    hall.buffer = room(ac); send.gain.value = wet; out.connect(limiter); send.connect(hall).connect(out); limiter.connect(output ?? ac.destination); nodes = { out, send, limiter, hall }
  }
  function sing(e, buffer) {
    const src = ac.createBufferSource(), top = ac.createBiquadFilter(), gain = ac.createGain(), pan = ac.createStereoPanner?.() ?? null, at = Math.max(ac.currentTime + 0.005, e.time)
    src.buffer = buffer; top.type = 'lowpass'; top.Q.value = 0.3; top.frequency.value = e.cut; gain.gain.value = e.gain * 1.1; src.connect(top).connect(gain); if (pan) { pan.pan.value = e.pan; gain.connect(pan) } const end = pan ?? gain; end.connect(nodes.out); end.connect(nodes.send)
    const n = { e, src, top, gain, pan }; live.add(n); src.onended = () => { live.delete(n); src.disconnect(); top.disconnect(); gain.disconnect(); pan?.disconnect() }; src.start(at)
  }
  const chorus = {
    /** Add a plant from createPlant(), a createField() of many, or { genome, position }. options: { water, stage }. Returns the plant's id. */
    add(plant, options = {}) {
      const data = plant.userData?.plant ?? plant, genome = data.genome ?? plant.genome; if (!genome) throw new Error('A voice needs a genome: pass a plant from createPlant(), or { genome, position }')
      sc ??= scaleOf(genome); const list = []
      if (plant.isInstancedMesh) for (let i = 0; i < plant.count; i++) list.push({ mesh: plant, i }); else list.push({ mesh: plant })
      const first = ids; for (const l of list) { const id = ids++, s = { id, genome, options, ...l }; s.voice = speak(s); singers.set(id, s); lead().add(id, s.voice, where(s)) } return first
    },
    remove(plant) { for (const s of find(plant)) { singers.delete(s.id); conductor?.remove(s.id) } },
    /** Begin. Call it from a click, a tap or a key: before one, browsers keep sound off, and this answers false and stays silent. */
    async start() {
      if (on) return true
      const waiting = !ac || ac.state !== 'running', act = globalThis.navigator?.userActivation; if (waiting && act && !act.hasBeenActive) return false
      if (!ac) { const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return false; ac = new A({ latencyHint: 'playback' }); own = true }
      if (ac.state !== 'running' && ac.resume) await Promise.race([ac.resume().catch(() => {}), new Promise(r => setTimeout(r, 600))])
      if (ac.state !== 'running') return false
      if (!nodes) build(); on = true; next = ac.currentTime + 0.12; const g = nodes.out.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(Math.max(0.0002, volume), t + 1.2); return true
    },
    stop() { if (!on) return; on = false; const t = ac.currentTime, g = nodes.out.gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.exponentialRampToValueAtTime(0.0001, t + 0.35); for (const n of live) try { n.src.stop(t + 0.4) } catch { /* it had not begun */ } late.length = 0 },
    get playing() { return on }, get context() { return ac }, get scale() { return sc }, get voices() { return live.size }, get rendered() { return made },
    get volume() { return volume }, set volume(v) { volume = Math.max(0, Math.min(1, v)); if (on) nodes.out.gain.setTargetAtTime(Math.max(0.0001, volume), ac.currentTime, 0.08) },
    /** Every frame: where the listener is. Schedules a third of a second ahead, moves what is sounding, and works out at most one new sound. */
    update(camera) {
      if (camera) cam = ears(camera); if (!on || !singers.size) return
      const now = ac.currentTime; for (const s of singers.values()) if (s.mesh?.matrixWorld && !s.mesh.isInstancedMesh) conductor.move(s.id, where(s))
      if (next < now) next = now
      const to = now + 0.35; if (to > next + 0.04) { late.push(...conductor.next(next, to, cam)); next = to }
      let may = true
      for (let i = 0; i < late.length; i++) { const e = late[i]; if (now - e.time > 0.9) { late.splice(i--, 1); continue } const was = made, b = sound(e.voice, e.what, e.take, may); if (!b) continue; if (made > was) may = false; late.splice(i--, 1); sing(e, b) }
      if (may && !late.length && now > ready) { ready = now + 0.2; let best = null, d = 1e9; for (const s of singers.values()) { if (s.ready >= 2) continue; const p = placeVoice(s.voice, conductor.singers.get(s.id).at, cam, reach); if (p.gain > 0 && p.far < d) { d = p.far; best = s } } if (best) { best.ready = (best.ready ?? -1) + 1; if (best.ready < 2) sound(best.voice, best.ready ? 'touch' : 'call', 0, true) } } // get ready while nobody is calling
      for (const n of live) { const s = conductor.singers.get(n.e.id); if (!s) continue; const p = placeVoice(n.e.voice, s.at, cam, reach); n.gain.gain.setTargetAtTime(p.gain * (n.e.loud ?? 1) * 1.1, now, 0.08); n.pan?.pan.setTargetAtTime(p.pan, now, 0.08); n.top.frequency.setTargetAtTime(p.cut, now, 0.08) }
    },
    /** A hand on a plant: a shy one gasps and goes quiet, a bold one answers. */
    touch(plant) { const s = find(plant)[0]; if (on && s) conductor.call(s.id, 'touch', ac.currentTime + 0.02) },
    /** Have a plant call now. */
    call(plant) { const s = find(plant)[0]; if (on && s) conductor.call(s.id, 'call', ac.currentTime + 0.02) },
    /** Something is wrong: the warning runs outwards from a plant or an [x, y, z], and then the place holds its breath. */
    alarm(from, options) { if (!on) return 0; const s = Array.isArray(from) ? null : find(from)[0]; return conductor.alarm(s ? s.id : from, ac.currentTime + 0.02, options) },
    /**
     * Events from the rest of the game, { type, plant, at: [x, y, z], delay? }, as play, ground and fx send them. 'alarm' spreads; touch, pulse, hide, notice
     * and release are a small sound; lure, wake and heal a call; chopping, picking, snapping and hits a cry. Anything else passes unheard. The plant is the one
     * you added, or else the nearest voice within 2 m of `at`.
     */
    hear(e) {
      if (!on || !e) return; const t = ac.currentTime + 0.02 + (e.delay ?? 0); let s = e.plant == null ? null : find(e.plant)[0], d = 2
      if (!s && e.at) for (const q of singers.values()) { const p = where(q), far = Math.hypot(p[0] - e.at[0], p[2] - e.at[2]); if (far < d) { d = far; s = q } }
      const what = HEARD[e.type]; if (e.type === 'alarm') conductor.alarm(s ? s.id : e.at, t); else if (s && what) conductor.call(s.id, what[0], t, what[1])
    },
    /** 0..3, as setSeason() takes it. Turns every voice with the year. */
    setSeason(s) { if (Math.abs(s - when) < 0.05) return; when = s; for (const x of singers.values()) { x.voice = speak(x); x.ready = -1; const c = conductor.singers.get(x.id); c.voice = x.voice } },
    voiceOf: plant => find(plant)[0]?.voice ?? null,
    dispose() { this.stop(); singers.clear(); sounds.clear(); conductor = null; if (nodes) { const n = nodes; nodes = null; setTimeout(() => { n.limiter.disconnect(); n.hall.disconnect(); n.send.disconnect(); n.out.disconnect(); if (own) ac.close?.() }, 500) } },
  }
  function where(s) { if (!s.mesh.isInstancedMesh) return spotOf(s.mesh); const a = s.mesh.instanceMatrix.array, o = s.i * 16, m = s.mesh.matrixWorld.elements, p = [a[o + 12], a[o + 13], a[o + 14]]; return [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]) }
  function find(p) { if (typeof p === 'number') return singers.has(p) ? [singers.get(p)] : []; return [...singers.values()].filter(s => s.mesh === p || s.mesh.plant === p) }
  return chorus
}
