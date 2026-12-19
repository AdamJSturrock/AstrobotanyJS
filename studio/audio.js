// Opt-in Web Audio API Harmonic Voice for AstrobotanyJS (inspired by @syntonate Orbital Chords).
// Transposes exoplanet resonant-chain integer ratios (Kepler-60 3:4:5, TRAPPIST-1 2:3:4:6:9, Jupiter 1:2:4, etc.)
// into warm ethereal sine/triangle overtone chords when growing or touching plants. Muted by default.
import { RESONANCE_CHAINS } from '../src/parts/sky-exotic.js'

const CHAINS = Object.values(RESONANCE_CHAINS)
let ctx = null, enabled = false

function ensureCtx() {
  if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext()
  if (ctx?.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

export function isAudioOn() { return enabled }

export function setAudio(on) {
  enabled = !!on
  if (enabled) ensureCtx()
  return enabled
}

/** Play a soft resonant chord derived from a genome's seed and family (no-op unless audio is enabled). */
export function playPlantChord(genome, { gentle = false } = {}) {
  if (!enabled || !genome) return
  const ac = ensureCtx(); if (!ac) return
  const now = ac.currentTime
  const seed = Math.abs(Math.floor(genome.seed || 1))
  const chain = CHAINS[seed % CHAINS.length]
  // Base fundamental tuned between C3 (130.8 Hz) and G3 (196 Hz) scaled gently by plant height
  const baseHz = 130.81 * (1 + (seed % 7) * 0.08) * Math.max(0.75, Math.min(1.4, 2.5 / Math.max(0.5, genome.height || 2)))
  const master = ac.createGain()
  master.gain.setValueAtTime(0.0001, now)
  master.gain.exponentialRampToValueAtTime(gentle ? 0.045 : 0.085, now + 0.14)
  master.gain.exponentialRampToValueAtTime(0.0001, now + (gentle ? 1.8 : 3.2))
  master.connect(ac.destination)

  const ratios = chain.ratios.slice(0, 5)
  const r0 = ratios[0] || 1
  for (let i = 0; i < ratios.length; i++) {
    let freq = baseHz * (ratios[i] / r0)
    while (freq > 1100) freq *= 0.5
    const osc = ac.createOscillator(), g = ac.createGain()
    osc.type = i % 2 === 0 ? 'sine' : 'triangle'
    osc.frequency.setValueAtTime(freq, now)
    g.gain.setValueAtTime(1 / (ratios.length * (1 + i * 0.35)), now)
    osc.connect(g).connect(master)
    osc.start(now + i * 0.045)
    osc.stop(now + (gentle ? 1.9 : 3.3))
  }
}
