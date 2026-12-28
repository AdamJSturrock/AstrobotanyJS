// Pith & Fury: every sound is made here, from noise and sines, when it is needed. Nothing plays before the first touch.
const SCALE = [0, 3, 5, 7, 10], note = i => 261.63 * 2 ** ((SCALE[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12)
import { createCutSound } from '../../src/knife/sound.js'
export function createSound() {
  let ac = null, out, send, noise, on = true, beat = 0, next = 0, tempo = 104, band = null, playing = false, muffle; const S = {}, knife = createCutSound() // guests sound as they do under the slow knife
  const start = () => {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return } const A = globalThis.AudioContext ?? globalThis.webkitAudioContext; if (!A) return
    ac = new A(); const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out = ac.createGain(); out.gain.value = on ? 0.8 : 0; muffle = ac.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; out.connect(muffle).connect(lim).connect(ac.destination)
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    // A small wet cave: noise that dies away.
    const room = ac.createBuffer(2, ac.sampleRate * 1.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3.2 } const rev = ac.createConvolver(); rev.buffer = room; send = ac.createGain(); send.gain.value = 0.2; send.connect(rev).connect(out); band = ac.createGain(); band.gain.value = 0.3; band.connect(out); knife.start({ ac, to: out })
  }
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d) }
  const pan = (n, x, wet) => { const p = ac.createStereoPanner?.(); if (p) { p.pan.value = Math.max(-0.8, Math.min(0.8, x)); n.connect(p); n = p } n.connect(out); if (wet) n.connect(send) }
  const tone = (f0, f1, dur, vol, { type = 'sine', at = 0, x = 0, a = 0.005, wet = false, wob = 0, rate = 20, to = null } = {}) => { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); if (wob) { const l = ac.createOscillator(), k = ac.createGain(); l.frequency.setValueAtTime(rate, t); l.frequency.linearRampToValueAtTime(rate * 0.4, t + dur); k.gain.value = wob; l.connect(k).connect(o.frequency); l.start(t); l.stop(t + dur + 0.1) } env(g, t, a, vol, dur); o.connect(g); to ? g.connect(to) : pan(g, x, wet); o.start(t); o.stop(t + dur + a + 0.05) }
  const hiss = (f0, f1, dur, vol, { q = 1, type = 'bandpass', at = 0, x = 0, a = 0.004, wet = false, to = null } = {}) => { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); env(g, t, a, vol, dur); s.connect(b).connect(g); to ? g.connect(to) : pan(g, x, wet); s.start(t, Math.random()); s.stop(t + dur + a + 0.05) }
  const ok = f => (...a) => { if (ac && on && ac.state === 'running') try { f(...a) } catch { /* a sound is never worth a crash */ } }
  Object.assign(S, {
    start, get on() { return on }, set(v) { on = v; if (ac) out.gain.setTargetAtTime(v ? 0.8 : 0, ac.currentTime, 0.03) },
    slow: ok(v => muffle.frequency.setTargetAtTime(v ? 900 : 18000, ac.currentTime, 0.08)),
    swish: ok((x, speed) => hiss(900 + speed * 40, 2600 + speed * 60, 0.09, Math.min(0.12, 0.02 + speed * 0.003), { q: 1.6, x, a: 0.02 })),
    /** The knife goes in, and what comes out says what it is. */
    cut: ok((wet, L, x, big = 1) => {
      const r = 0.92 + Math.random() * 0.16; hiss(5200 * r, 1200, 0.05, 0.35, { q: 0.8, x }); hiss(1500 * r / big, 260, 0.12 + 0.1 * L.thick, 0.42, { q: 1.4, x, wet: true }); const k = L.thick
      if (wet === 'metal') { tone(1900 * r, 1880 * r, 0.7, 0.09, { x, wet: true }); tone(2870 * r, 2850 * r, 0.5, 0.06, { x, wet: true }) } else if (wet === 'plasma') { tone(180, 1400, 0.16, 0.1, { type: 'sawtooth', wob: 300, rate: 60, x, wet: true }) } else if (wet === 'lava') { hiss(6000, 2400, 0.5, 0.1, { q: 0.6, x }); tone(120, 50, 0.3, 0.4, { x }) } else if (wet === 'acid' || wet === 'froth') hiss(7800, 5000, 0.4, 0.07, { q: 3, x, wet: true })
      // The squelch: a wet mouth opening. Thick goo is lower and wobbles longer.
      tone((520 - 300 * k) * r / big, (150 - 70 * k) / big, 0.1 + 0.16 * k, 0.34, { x, wob: 60 + 60 * k, rate: 34 - 16 * k }); tone((260 - 120 * k) * r, (620 - 260 * k) * r, 0.07 + 0.05 * k, 0.16, { at: 0.07 + 0.05 * k, x, wob: 40, rate: 26 })
    }),
    /** What the matter of a guest says: type is one of the slow knife's events. */
    matter: ok((type, matter, force, x = 0) => knife.hear({ type, matter, force, x: Math.max(-0.8, Math.min(0.8, x)) })),
    chime: ok((chain, x = 0) => { const i = Math.min(16, chain) - 1, f = note(i + 5); tone(f, f, 0.5, 0.13, { type: 'triangle', x, wet: true }); tone(f * 2.01, f * 2, 0.32, 0.05, { x, wet: true }); if (chain >= 5) tone(note(i + 7), note(i + 7), 0.4, 0.06, { at: 0.05, type: 'triangle', x, wet: true }) }),
    crack: ok(x => { for (let i = 0; i < 4; i++) hiss(3000 + i * 900, 1200, 0.03, 0.4, { at: i * 0.028, q: 2, x }); tone(1400, 1380, 0.5, 0.07, { x, wet: true }) }),
    bite: ok(x => { for (let i = 0; i < 5; i++) { hiss(2600, 1500, 0.025, 0.5, { at: i * 0.085, q: 5, x }); tone(300, 180, 0.04, 0.35, { at: i * 0.085, type: 'square', x }) } }),
    sizzle: ok(x => hiss(7000, 3000, 0.5, 0.22, { q: 0.7, x })),
    zap: ok((x, i = 0) => { tone(1600, 90, 0.16, 0.2, { type: 'sawtooth', wob: 700, rate: 90, at: i * 0.06, x, wet: true }); hiss(4000, 900, 0.12, 0.2, { at: i * 0.06, x }) }),
    pop: ok((x, i = 0) => tone(420 + i * 60, 980 + i * 90, 0.07, 0.2, { x })), boing: ok(x => tone(190, 340, 0.16, 0.12, { wob: 50, rate: 22, x })),
    heart: ok(() => { tone(74, 44, 0.16, 0.6); tone(62, 40, 0.18, 0.5, { at: 0.17 }) }), warp: ok(down => tone(down ? 520 : 130, down ? 90 : 420, 0.5, 0.16, { type: 'triangle', wob: 14, rate: 8, wet: true })),
    twin: ok(() => { for (let i = 0; i < 6; i++) tone(note(8 + i), note(8 + i), 0.18, 0.08, { at: i * 0.045, type: 'square', wet: true }) }),
    /** "Ah..." (before) and "choo". */
    ah: ok(() => { hiss(420, 1500, 0.3, 0.13, { q: 3, a: 0.2, type: 'bandpass' }); tone(230, 430, 0.26, 0.05, { type: 'sawtooth', a: 0.16, wob: 9, rate: 13 }) }),
    choo: ok((big = 0.5) => { hiss(3400, 500, 0.2 + 0.14 * big, 0.24 + 0.22 * big, { q: 0.7, type: 'bandpass', wet: true }); tone(330, 120, 0.2, 0.12 + 0.1 * big, { type: 'sawtooth' }); tone(95, 55, 0.14, 0.3) }),
    bonk: ok(x => { tone(210, 80, 0.16, 0.5, { x }); hiss(700, 200, 0.1, 0.3, { x }); tone(300, 150, 0.4, 0.16, { type: 'triangle', at: 0.14, wob: 24, rate: 12 }) }),
    bomb: ok(x => { tone(130, 28, 0.9, 0.8, { x, wob: 22, rate: 19, type: 'triangle' }); hiss(900, 90, 1.1, 0.5, { q: 0.5, type: 'lowpass', x, wet: true }) }),
    over: ok(() => { [7, 5, 3, 0].forEach((n, i) => tone(note(n), note(n) * 0.99, 0.5, 0.16, { at: 0.15 + i * 0.2, type: 'triangle', wet: true })); hiss(500, 1700, 0.5, 0.2, { at: 1.05, q: 3, a: 0.4 }); hiss(3400, 400, 0.4, 0.45, { at: 1.65, q: 0.7, wet: true }) }),
    win: ok(() => [0, 2, 4, 5, 7, 9].forEach((n, i) => tone(note(n + 5), note(n + 5), 0.6, 0.13, { at: i * 0.07, type: 'triangle', wet: true }))), boss: ok(() => { tone(55, 41, 1.6, 0.5, { type: 'sawtooth', wob: 5, rate: 6, wet: true }); hiss(200, 900, 1.4, 0.2, { a: 0.8, q: 2 }) }), tap: ok(() => tone(520, 760, 0.05, 0.14)),
    /** A small band: plucked bass, clicks and a bell, faster as the run goes on. Called every frame. */
    band: ok((want, hot = 0) => {
      if (want !== playing) { playing = want; next = ac.currentTime + 0.05; band.gain.setTargetAtTime(want ? 0.3 : 0.0001, ac.currentTime, 0.2) } if (!want) return; tempo = 100 + 26 * hot; const step = 15 / tempo
      while (next < ac.currentTime + 0.12) { const at = Math.max(0, next - ac.currentTime), b = beat % 32, root = [0, 0, -2, 1][(beat >> 5) % 4], o = { to: band, at }
        if ([0, 6, 10, 16, 19, 26].includes(b)) { const f = note(root - 10 + (b === 19 ? 2 : b === 26 ? 3 : 0)); tone(f, f * 0.98, 0.2, 0.8, { ...o, type: 'triangle' }); tone(f * 2, f * 2, 0.06, 0.14, { ...o, type: 'square' }) }
        if (b % 8 === 4) hiss(2400, 1100, 0.05, 0.42, { ...o, q: 2 }); if (b % 4 === 2) hiss(8000, 6000, 0.025, 0.13 + 0.1 * hot, { ...o, q: 1 }); if (b % 16 === 0) tone(110, 45, 0.12, 0.9, o); if (hot > 0.25 && b % 8 === 0) tone(100, 45, 0.1, 0.55, o)
        if ([3, 8, 13, 22].includes(b) && (beat >> 5) % 2) { const f = note(root + 10 + (b * 7 % 5)); tone(f, f, 0.3, 0.1, { ...o, type: 'sine' }) } next += step; beat++ }
    }),
  }); return S
}
