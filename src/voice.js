// Plant voices. Every species hums, chimes, clicks, sings, bubbles, whispers, purrs or drums from its own seed and body.
//   voiceOf(genome) -> plain numbers: pitch from size, sound from what it is made of, rhythm from its temperament
//   renderCall(voice) -> Float32Array: the sound itself, worked out here in plain JS, so what is tested is what is heard
//   createConductor() -> who calls when, for a whole forest: a few at a time, on a shared slow pulse, in one scale per planet
// Nothing here makes a sound by itself or needs a browser. src/three/voice.js plays it.
import { clamp, mix, smooth } from './core/math.js'
import { Rng } from './core/rng.js'
import { FAMILIES } from './families/registry.js'
import { rootOf } from './families/editions.js'

export const VOICE_KINDS = ['hum', 'chime', 'click', 'sing', 'bubble', 'whisper', 'purr', 'drum']
const SAY = { hum: 'hums', chime: 'chimes', click: 'clicks', sing: 'sings', bubble: 'bubbles', whisper: 'whispers', purr: 'purrs', drum: 'drums' }

// ---- one scale for a whole world ---------------------------------------------------------------------------------------------------
// Five notes each, in whole-number ratios, with no two a semitone apart: any two plants of one world sound well together.
const MODES = { open: [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], dusk: [1, 6 / 5, 4 / 3, 3 / 2, 9 / 5], still: [1, 9 / 8, 4 / 3, 3 / 2, 16 / 9], far: [1, 9 / 8, 6 / 5, 3 / 2, 5 / 3], high: [1, 7 / 6, 4 / 3, 3 / 2, 7 / 4] }
/** The scale and the slow pulse of a world. from: a genome (its planet's), a world, a planet's seed, or nothing for the one plants without a planet share. */
export function scaleOf(from = null) {
  const seed = typeof from === 'object' && from ? from.world?.seed ?? from.planet?.seed ?? (from.family ? 'home' : from.seed ?? 'home') : from ?? 'home', r = new Rng('scale:' + seed), mode = seed === 'home' ? 'open' : r.pick(Object.keys(MODES))
  return { seed, mode, root: +(seed === 'home' ? 73.33 : 65.41 * 2 ** (r.int(0, 11) / 12)).toFixed(3), steps: MODES[mode].map(x => +x.toFixed(5)), pulse: +(seed === 'home' ? 0.64 : r.range(0.5, 0.8)).toFixed(3) }
}
/** The note of a scale at a whole step from its root, up or down through the octaves. */
export const noteOf = (scale, step) => { const n = scale.steps.length, o = Math.floor(step / n); return scale.root * 2 ** o * scale.steps[step - o * n] }
// A chime rings on past its note, and everything leaves a little room to die away in; more under water.
const RING = kind => kind === 'chime' ? 1.35 : 1, TAIL = water => water ? 0.25 : 0.12
const stepNear = (scale, hz) => { let best = 0, d = 9; for (let s = -5; s < 45; s++) { const e = Math.abs(Math.log2(noteOf(scale, s) / hz)); if (e < d) { d = e; best = s } } return best }

// ---- what a body sounds like -------------------------------------------------------------------------------------------------------
const word = f => `${f?.echo ?? ''} ${f?.name ?? ''} ${(f?.nouns ?? []).join(' ')} ${f?.about ?? ''}`.toLowerCase()
function kindsOf(g, f, water) {
  const j = g.genes, t = word(f), says = re => re.test(t) ? 1 : 0, h = f?.habitat, r = new Rng(`voice:${g.family}`), any = k => j[k] ?? 0
  const w = {
    hum: 0.35 + (h === 'canopy' ? 0.6 : 0) + smooth(3, 14, g.height) * 0.5 + says(/\b(oak|banyan|baobab|trunk|tower|cathedral|organ|drone|bees?)\b/) * 0.25,
    chime: any('crystal') * 1.1 + any('frost') * 0.7 + any('facets') * 0.4 + any('xray') * 0.6 + (g.stem === 'glass' ? 0.5 : 0) + says(/glass|crystal|chime|quartz|geode|mirror|prism|icicle|bismuth/) * 0.75 + (h === 'sky' ? 0.25 : 0),
    click: (h === 'dryland' ? 0.6 : 0) + any('plating') * 0.7 + any('thorns') * 0.55 + any('hooks') * 0.3 + any('square') * 0.4 + says(/bone|shell|stone|rock|cact|scale|gear|clock|skelet|husk|barnacle|pod/) * 0.45,
    sing: (h === 'bloom' ? 0.75 : 0) + (h === 'adrift' ? 0.45 : 0) + says(/trumpet|bell|orchid|lil(y|ies)|siren|harp|flute|horn|rose/) * 0.4 + (any('shy') < 0 ? 0.35 : 0),
    bubble: any('bubbly') * 0.9 + any('wet') * 0.6 + (water ? 0.5 : 0) + (h === 'mire' ? 0.5 : 0) + says(/bubble|foam|spawn|froth|jelly|bladder|slime/) * 0.45,
    whisper: (h === 'meadow' ? 0.65 : 0) + says(/grass|reed|fern|moss|fur|feather|plume|wool|hair|frond|willow|silk/) * 0.55 + any('wave') * 0.15,
    purr: (h === 'between' ? 0.35 : 0) + any('beat') * 0.3 + any('throb') * 0.3 + says(/flesh|lung|heart|gut|organ|tongue|muscle|brain|egg|animal|jaw|maw/) * 0.65,
    drum: (h === 'rot' ? 0.75 : 0) + says(/mushroom|fung|puffball|gourd|pumpkin|drum|hollow|bottle|urn/) * 0.45 + any('girth') * 1.2,
  }
  for (const k in w) w[k] *= r.fork(k).range(0.72, 1.28) // two kinds of the same sort need not speak alike
  return Object.entries(w).sort((a, b) => b[1] - a[1])
}

/**
 * voiceOf(genome, { stage, season, water, scale }) -> a voice, plain JSON.
 *   size sets the pitch, what it is made of the sound, temperament the rhythm. Water dulls and slows it, stage breaks it, season wakes or stills it.
 *   stage: 0..1 instead of the genome's own; season: 0..3 as in setSeason(), 1 by default; water: true under the sea; scale: from scaleOf().
 * -> { kind, second, words, hz, notes: [{ at, hz, long, loud }], seconds, partials: [[ratio, level, decay]], bright, breath, attack, vibrato, beatHz, every, loud, reach, water, crack, dead, seed }
 */
export function voiceOf(genome, { stage = genome.genes?.stage ?? 0.4, season = 1, water = null, scale = scaleOf(genome) } = {}) {
  const f = FAMILIES.get(genome.hybrid && FAMILIES.has(genome.hybrid.a) ? genome.hybrid.slots?.skeleton === 'b' ? genome.hybrid.b : genome.hybrid.a : genome.family), g = genome, j = g.genes, under = water ?? !!f?.water
  const kinds = kindsOf(g, f, under), r = new Rng(`voice:${rootOf(g.family)}:${g.seed}:${g.hybrid ? g.hybrid.a + g.hybrid.b : ''}`), kind = kinds[0][0], second = kinds[1][1] > 0.45 * kinds[0][1] ? kinds[1][0] : null
  const quick = clamp((j.tempo ?? 0.3) * 0.8 + (j.restless ?? 0.2) * 0.35), young = 1 - smooth(0.02, 0.34, stage), old = smooth(0.55, 0.8, stage), dead = smooth(0.82, 0.92, stage), s = ((season % 4) + 4) % 4
  const flush = clamp(1 - Math.min(s, 4 - s)), spore = clamp(1 - Math.abs(s - 2)), sleep = clamp(1 - Math.abs(s - 3))
  // Twice the height, a bit over half an octave down, then to the nearest note of the world's scale.
  const place = { hum: 0.62, chime: 2.2, click: 2.1, sing: 1.25, bubble: 1.5, whisper: 2.6, purr: 0.5, drum: 0.6 }[kind], raw = 330 * place * 2 ** (-0.6 * Math.log2(Math.max(0.12, g.height) / 1.8) + r.range(-0.3, 0.3)) * (1 + young * 0.6) * (1 - old * 0.16) * (1 - sleep * 0.12) * (1 + flush * 0.08)
  const low = { hum: 82, chime: 392, click: 300, sing: 165, bubble: 220, whisper: 420, purr: 62, drum: 70 }[kind], high = { hum: 330, chime: 2100, click: 1900, sing: 1050, bubble: 1500, whisper: 2600, purr: 175, drum: 330 }[kind]
  const step = stepNear(scale, clamp(raw, low, high)), hz = noteOf(scale, step)

  // What it is made of: which overtones it has, and how long each rings.
  const hard = clamp((j.crystal ?? 0) + (j.frost ?? 0) * 0.6 + (j.facets ?? 0) * 0.3 + (j.plating ?? 0) * 0.5), damp = clamp((j.wet ?? 0) * 0.5 + (under ? 0.35 : 0) + (j.bubbly ?? 0) * 0.2), sheen = j.iridescence ?? 0
  const bright = clamp(0.42 + hard * 0.35 + (j.sharp ?? 0.4) * 0.15 + (j.sharpness ?? 0) * 0.2 + r.range(-0.14, 0.14) - damp * 0.35 - old * 0.15 - sleep * 0.15 + young * 0.1)
  const sets = { hum: [[1, 1], [2, 0.68], [3, 0.44], [4, 0.26], [5, 0.17], [6, 0.11], [8, 0.05]], chime: r.pick([[[1, 1], [2.76, 0.5], [5.4, 0.28], [8.93, 0.12]], [[0.5, 0.35], [1, 1], [1.2, 0.22], [2, 0.45], [2.74, 0.2], [4.1, 0.12]], [[1, 1], [3.93, 0.4], [9.2, 0.14]]]), click: r.pick([[[1, 1], [2.57, 0.55], [4.2, 0.3]], [[1, 1], [1.47, 0.7], [3.1, 0.4], [5.6, 0.2]], [[1, 1], [3.9, 0.6]]]), sing: Array.from({ length: 9 }, (_, i) => [i + 1, 1 / (i + 1) ** 1.05]), bubble: [[1, 1], [2, 0.08]], whisper: [[1, 1], [1.5, 0.55], [2.5, 0.3]], purr: Array.from({ length: 9 }, (_, i) => [i + 1, 1 / (i + 1) ** 0.75]), drum: [[1, 1], [1.59, 0.42], [2.14, 0.26], [2.9, 0.14]] }
  const partials = sets[kind].map(([q, a], i) => [+(q * (i ? 1 + r.gauss() * (kind === 'hum' || kind === 'sing' || kind === 'purr' ? 0.0012 : 0.012) : 1)).toFixed(4), +(a * mix(0.35, 1.25, bright) ** (i ? Math.log2(q + 1) * 0.7 : 0)).toFixed(4), +(1 / (1 + (q - 1) * mix(0.75, 0.3, hard))).toFixed(4)])

  // The tune: a few steps of the scale, up or down, the same shape every time it calls.
  const pace = scale.pulse * (under ? 1.3 : 1) * (1 + sleep * 0.6) * (1 - flush * 0.15), n = { hum: [1, 2], chime: [2, 5], click: [3, 8], sing: [2, 5], bubble: [4, 9], whisper: [1, 3], purr: [2, 4], drum: [2, 6] }[kind], count = Math.max(1, Math.round(mix(n[0], n[1], clamp(r.next() * 0.65 + quick * 0.5)) * (1 - dead * 0.6)))
  const gap = pace * { hum: 3, chime: r.pick([0.5, 0.5, 1]), click: r.pick([0.125, 0.1667, 0.25]), sing: r.pick([0.5, 1, 1]), bubble: 0.25, whisper: 2, purr: 1, drum: r.pick([0.25, 0.5, 0.5]) }[kind], long = { hum: 4.4, chime: 1.5 + hard * 1.6 - damp * 0.7, click: 0.05 + hard * 0.05, sing: gap * 0.96, bubble: 0.11, whisper: 1.9, purr: 0.75, drum: 0.26 }[kind] * (under && kind !== 'click' ? 1.15 : 1), lean = spore > 0.5 || old > 0.5 ? -1 : r.sign(), notes = []
  let at = 0, k = step; for (let i = 0; i < count; i++) {
    notes.push({ at: +at.toFixed(3), hz: +noteOf(scale, k).toFixed(2), long: +(long * (kind === 'sing' && i === count - 1 ? 1.9 : 1)).toFixed(3), loud: +(i ? r.range(0.55, 0.95) : 1).toFixed(3) })
    at += gap * (kind === 'click' || kind === 'drum' ? r.weighted({ 1: 6, 2: 2, 3: 0.7 }) : kind === 'bubble' ? r.range(0.5, 1.8) : r.weighted({ 1: 5, 2: 1 }))
    k += { hum: 2, chime: r.pick([1, 2, 3]) * lean, click: r.chance(0.3) ? 1 : 0, sing: r.pick([1, 1, 2, -1]) * lean, bubble: r.pick([0, 1, 2, -1]), whisper: r.pick([1, 2]) * lean, purr: 0, drum: r.pick([0, 0, 2, -1]) }[kind]
    k = clamp(k, step - 5, step + 7) | 0
  }
  const seconds = +Math.min(7, Math.max(...notes.map(n => n.at + n.long * RING(kind))) + TAIL(under)).toFixed(3)
  const every = +({ hum: 9, chime: 8, click: 5, sing: 9, bubble: 5.5, whisper: 7, purr: 6, drum: 7 }[kind] * mix(1.7, 0.6, quick) * r.range(0.8, 1.25) * (1 + sleep * 2.2) * (1 + dead * 3) * (1 - flush * 0.2) * (1 - young * 0.2)).toFixed(2)
  return {
    kind, second, words: `${dead > 0.5 ? 'creaks where it once ' + ({ hum: 'hummed', chime: 'chimed', click: 'clicked', sing: 'sang', bubble: 'bubbled', whisper: 'whispered', purr: 'purred', drum: 'drummed' })[kind] : SAY[kind]}${second && dead < 0.5 ? `, and ${SAY[second]} a little` : ''}`,
    hz: +hz.toFixed(2), notes, seconds, partials, bright: +bright.toFixed(3), breath: +clamp({ hum: 0.05, chime: 0.02, click: 0.3, sing: 0.07, bubble: 0.02, whisper: 1, purr: 0.12, drum: 0.18 }[kind] + spore * 0.12 + old * 0.15 + (j.throb ?? 0) * 0.03).toFixed(3),
    attack: +({ hum: 1.1, chime: 0.004, click: 0.001, sing: 0.09, bubble: 0.006, whisper: 0.5, purr: 0.05, drum: 0.002 }[kind] * (1 + damp)).toFixed(4),
    vibrato: { hz: +mix(3.6, 6.4, quick).toFixed(2), depth: +(({ sing: 0.007, hum: 0.0015 }[kind] ?? 0) * (1 + old * 2.5)).toFixed(5) }, beatHz: +(r.range(0.25, 1.1) + sheen * 3).toFixed(2), sheen: +sheen.toFixed(2), vowel: +r.next().toFixed(3),
    every, loud: +({ hum: 0.62, chime: 0.5, click: 0.42, sing: 0.62, bubble: 0.5, whisper: 0.42, purr: 0.6, drum: 0.66 }[kind] * (1 - sleep * 0.45) * (1 - dead * 0.6) * (1 - young * 0.25)).toFixed(3), reach: +clamp(9 + g.height * 1.6, 9, 42).toFixed(1),
    water: under, crack: +clamp((j.molten ?? 0) + old * 0.35 + dead * 0.6).toFixed(3), dead: +dead.toFixed(2), shy: +(j.shy ?? 0.5).toFixed(2), scale, seed: `${g.family}:${g.seed}`,
  }
}

// ---- the sound itself ----------------------------------------------------------------------------------------------------------------
const TAU = Math.PI * 2, VOWELS = [[320, 800, 2300], [450, 1050, 2400], [680, 1150, 2500], [480, 1750, 2550], [310, 2100, 2900]] // oo, oh, ah, eh, ee
/** A band of noise: two poles round hz, q narrow. Returns a function from white noise to the band. */
function band(hz, q, sr) { const w = TAU * Math.min(hz, sr * 0.45) / sr, a = Math.sin(w) / (2 * q), b0 = a / (1 + a), a1 = -2 * Math.cos(w) / (1 + a), a2 = (1 - a) / (1 + a); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; return x => { const y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y } }

// A table of sines and a cheap hiss: the loops below run a hundred thousand times a call, on phones too.
const SINE = Float32Array.from({ length: 4097 }, (_, i) => Math.sin(i / 4096 * TAU)), sine = x => { x *= 4096 / TAU; const i = Math.floor(x), k = i & 4095; return SINE[k] + (SINE[k + 1] - SINE[k]) * (x - i) }
const hiss = rng => { let s = rng.int(1, 2 ** 31 - 1); return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return s / 2147483648 } }
function play(out, sr, v, kind, n, level, rng) {
  const a0 = Math.floor(n.at * sr), len = Math.min(out.length - a0, Math.ceil(n.long * sr * RING(kind))); if (len < 8) return
  const own = kind === v.kind, P = (own ? v.partials : [[1, 1, 1], [2, 0.3, 0.6], [3, 0.12, 0.4]]).filter(p => p[0] * n.hz < sr * 0.44), hz = n.hz, att = Math.max(3 / sr, own ? v.attack : { hum: 1, chime: 0.004, click: 0.001, sing: 0.1, bubble: 0.006, whisper: 0.5, purr: 0.05, drum: 0.002 }[kind]), white = hiss(rng)
  if (kind === 'whisper') { // two or three bands of noise swelling like wind through a stand of reeds
    const bands = P.map(p => [band(hz * p[0], 7 - v.bright * 3, sr), p[1]]), fl = rng.range(5, 11), ph = rng.next() * TAU, dep = 0.25 + v.beatHz * 0.06
    for (let i = 0; i < len; i++) { const t = i / len, e = sine(Math.PI * t ** 0.8) ** 2 * (1 - dep * (0.5 + 0.5 * sine(TAU * fl * i / sr + ph + sine(i / sr * 3) * 1.5))), w = white(); let s = 0; for (const [f, a] of bands) s += f(w) * a; out[a0 + i] += s * e * level * 3.2 }
    return
  }
  if (kind === 'click') { // dry knocks: a crack of noise and a few short woody rings
    const nb = band(hz * 3.1, 1.6, sr), ph = P.map(() => 0), d = Math.max(0.006, n.long * 0.42), amp = P.map(p => p[1]), fade = P.map(p => Math.exp(-1 / (sr * d * p[2])))
    for (let i = 0; i < Math.min(len, d * 9 * sr | 0); i++) { const t = i / sr, up = Math.min(1, i / (sr * 0.0009)); let s = nb(white()) * Math.exp(-t / 0.004) * 1.5 * (0.4 + v.breath); P.forEach((p, k) => { s += sine(ph[k] += TAU * hz * p[0] / sr) * (amp[k] *= fade[k]) }); out[a0 + i] += s * up * level * 0.8 }
    return
  }
  if (kind === 'bubble') { // a blip that rises as the bubble shrinks
    let ph = 0; const rise = rng.range(0.5, 1.3), d = n.long * 0.36
    for (let i = 0; i < len; i++) { const t = i / sr, up = Math.min(1, t / att), end = Math.min(1, (len - i) / (sr * 0.01)); ph += TAU * hz * (1 + rise * (t / n.long) ** 1.4) / sr; out[a0 + i] += (sine(ph) + 0.12 * sine(ph * 2)) * Math.exp(-t / d) * up * end * level }
    return
  }
  if (kind === 'drum') { // a soft skin struck once: the pitch falls into place
    const ph = P.map(() => 0), nb = band(hz * 4, 1.1, sr), d = n.long * 0.34, amp = P.map(p => p[1]), fade = P.map(p => Math.exp(-1 / (sr * d * p[2])))
    for (let i = 0; i < len; i++) { const t = i / sr, up = Math.min(1, t / 0.0025), end = Math.min(1, (len - i) / (sr * 0.02)), bend = 1 + 0.55 * Math.exp(-t / 0.018); let s = nb(white()) * Math.exp(-t / 0.007) * (0.5 + v.breath * 2); P.forEach((p, k) => { s += sine(ph[k] += TAU * hz * p[0] * bend / sr) * (amp[k] *= fade[k]) }); out[a0 + i] += s * up * end * level }
    return
  }
  if (kind === 'chime') {
    const ph = P.map(() => rng.next() * 0.3), d = n.long * 0.36, off = v.sheen > 0.15 ? 1 + 0.0016 + v.sheen * 0.002 : 0, ph2 = P.map(() => 0), amp = P.map(p => p[1]), fade = P.map(p => Math.exp(-1 / (sr * d * p[2])))
    for (let i = 0; i < len; i++) { const t = i / sr, up = 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, t / att)), end = Math.min(1, (len - i) / (sr * 0.12)); let s = 0; P.forEach((p, k) => { const e = amp[k] *= fade[k]; s += sine(ph[k] += TAU * hz * p[0] / sr) * e; if (off) s += sine(ph2[k] += TAU * hz * p[0] * off / sr) * e * 0.6 }); out[a0 + i] += s * up * end * level * 0.75 }
    return
  }
  // Sustained voices: hum, sing, purr.
  const V = VOWELS, vw = v.vowel * (V.length - 1.001), v0 = V[vw | 0], v1 = V[Math.min(V.length - 1, (vw | 0) + 1)], form = [0, 1, 2].map(i => mix(v0[i], v1[i], vw % 1) * (hz > 500 ? 1.25 : 1)), amp = P.map(p => { const x = hz * p[0]; return kind === 'sing' ? p[1] * (0.16 + form.reduce((s, F, i) => s + [1, 0.7, 0.28][i] / (1 + ((x - F) / (110 + F * 0.09)) ** 2), 0) + (p[0] < 1.5 ? 0.35 : 0)) : p[1] })
  const rel = kind === 'hum' ? n.long * 0.4 : kind === 'purr' ? 0.16 : Math.min(0.22, n.long * 0.4), nb = band(hz * (kind === 'sing' ? 3 : 2), 1.4, sr), rate = kind === 'purr' ? 17 + v.bright * 12 : 0, ph = P.map(() => rng.next() * TAU), ph2 = P.map(() => rng.next() * TAU), slow = P.map(() => [rng.range(0.13, 0.5), rng.next() * TAU]), split = kind === 'hum' ? v.beatHz / hz : 0, from = n.from ? n.from / hz : 1
  for (let i = 0; i < len; i++) {
    const t = i / sr, left = (len - i) / sr, e = smooth(0, att, t) * smooth(0, rel, left), slide = from === 1 ? 1 : from + (1 - from) * smooth(0, 0.11, t), vib = 1 + (own ? v.vibrato.depth : 0) * sine(TAU * v.vibrato.hz * t) * smooth(0.1, 0.5, t)
    const f = hz * slide * vib / sr * TAU; let s = 0
    for (let k = 0; k < P.length; k++) { let a = amp[k]; if (kind === 'hum') a *= 0.68 + 0.32 * sine(TAU * slow[k][0] * t + slow[k][1]); s += sine(ph[k] += f * P[k][0]) * a; if (split) s += sine(ph2[k] += f * (P[k][0] + split)) * a * 0.7 }
    if (rate) s *= (0.35 + 0.65 * (0.5 + 0.5 * sine(TAU * rate * t)) ** 1.5) * (0.7 + 0.3 * Math.exp(-(((t / n.long) % 0.5) * 7)))
    s += nb(white()) * v.breath * (kind === 'purr' ? 0.8 : 1.6); out[a0 + i] += s * e * level * (kind === 'purr' ? 0.55 : 0.5)
  }
}

/** The notes of one call: 'call' as it is, 'touch' a start or an answer, 'alarm' quick and high. take varies which note is stressed, so no two calls are copies. */
export function callNotes(v, what = 'call', take = 0) {
  const r = new Rng(`${v.seed}:${what}:${take}`), sc = v.scale, base = stepNear(sc, v.hz), soft = v.kind === 'hum' || v.kind === 'whisper'
  if (what === 'touch') { // the shy ones gasp and fall silent, the bold ones answer upwards
    const down = v.shy > 0.3, n = down ? 2 : 3, gap = sc.pulse * (down ? 0.14 : 0.22), k = v.kind === 'hum' ? 5 : 2
    return Array.from({ length: n }, (_, i) => ({ at: i * gap, hz: noteOf(sc, base + k + (down ? -i * 2 : i * 2)), long: soft ? 0.5 : Math.min(0.9, v.notes[0].long * (v.kind === 'click' ? 1 : 0.55)), loud: down ? 1 - i * 0.35 : 0.7 + i * 0.12 }))
  }
  if (what === 'alarm') return Array.from({ length: 6 }, (_, i) => ({ at: i * sc.pulse * 0.22, hz: noteOf(sc, base + (v.kind === 'hum' || v.kind === 'purr' || v.kind === 'drum' ? 7 : 5) - (i % 2) * 2), long: soft ? 0.22 : Math.min(0.4, v.notes[0].long), loud: 1 - i * 0.1 }))
  return v.notes.map((n, i) => ({ ...n, at: n.at * (1 + (take ? r.gauss() * 0.02 : 0)), loud: n.loud * (take ? r.range(0.75, 1) : 1), hz: take && i === v.notes.length - 1 && r.chance(0.5) ? noteOf(sc, stepNear(sc, n.hz) + r.pick([-1, 1])) : n.hz }))
}
/** Samples a second a voice needs: low, slow ones make do with half, which halves the work. */
export const rateOf = v => (v.kind === 'hum' || v.kind === 'purr') && !['chime', 'whisper', 'click', 'bubble'].includes(v.second) && v.crack < 0.08 ? 12000 : 24000
/** Work out one call as sound, -1..1. what: 'call', 'touch' or 'alarm'. Every call comes out about as loud as every other: use voice.loud to place it. */
export function renderCall(voice, { what = 'call', take = 0, sampleRate = rateOf(voice) } = {}) {
  const v = voice, sr = sampleRate, notes = callNotes(v, what, take), rng = new Rng(`sound:${v.seed}:${what}:${take}`), last = Math.max(...notes.map(n => n.at + n.long * RING(v.kind))), out = new Float32Array(Math.ceil(Math.min(7, last + TAIL(v.water)) * sr)), kind = what !== 'call' && v.kind === 'hum' ? 'sing' : v.kind
  notes.forEach((n, i) => play(out, sr, v, v.dead > 0.5 ? 'click' : kind, { ...n, from: kind === 'sing' && i ? notes[i - 1].hz : 0, ...(v.dead > 0.5 ? { long: 0.05 } : {}) }, n.loud, rng))
  // Its second nature, quietly, on the first and last note.
  if (v.second && what === 'call' && v.dead < 0.5) for (const n of [notes[0], notes.at(-1)].slice(0, notes.length > 1 ? 2 : 1)) { const up = { chime: 2, whisper: 3, click: 2, bubble: 2, sing: 1, hum: 1, purr: 0.5, drum: 0.5 }[v.second]; let hz = n.hz; while (hz < 330 * up / 1.4) hz *= 2; while (hz > 330 * up * 1.4 && hz > 90) hz /= 2; play(out, sr, v, v.second, { at: n.at + (v.second === 'whisper' ? 0 : 0.06), hz, long: { chime: 1.1, whisper: 1.2, click: 0.05, bubble: 0.1, sing: 0.5, hum: 1.8, purr: 0.5, drum: 0.2 }[v.second] }, 0.24, rng) }
  // Embers and old wood crackle.
  if (v.crack > 0.08) { const n = Math.round(out.length / sr * (3 + v.crack * 16)); for (let i = 0; i < n; i++) { const a = rng.int(0, out.length - 200), l = rng.range(0.03, 0.16) * v.crack, d = rng.range(0.0008, 0.004) * sr; for (let k = 0; k < d * 6 && a + k < out.length; k++) out[a + k] += (rng.next() * 2 - 1) * l * Math.exp(-k / d) * Math.min(1, k / 6) } }
  finish(out, sr, v.water ? 1150 : mix(3200, 9500, v.bright)); return out
}
/** Take off the rumble and any lean to one side, round the top, even the loudness, and never start or end on a step. */
function finish(x, sr, top) {
  const h = Math.exp(-TAU * 45 / sr), c = 1 - Math.exp(-TAU * Math.min(top, sr * 0.45) / sr); let p = 0, y = 0, a = 0, b = 0
  for (let i = 0; i < x.length; i++) { y = h * (y + x[i] - p); p = x[i]; a += c * (y - a); b += c * (a - b); x[i] = b }
  // Loudness by its busiest 50 ms, so a click and a hum reach the ear alike.
  const w = Math.max(64, sr * 0.05 | 0); let best = 0, peak = 1e-9; for (let i = 0; i < x.length; i += w) { let s = 0, n = 0; for (let k = i; k < Math.min(x.length, i + w); k++) { s += x[k] * x[k]; n++; peak = Math.max(peak, Math.abs(x[k])) } best = Math.max(best, s / n) }
  const gain = Math.min(0.2 / Math.sqrt(best + 1e-12), 0.72 / peak), f = Math.min(x.length >> 2, sr * 0.012 | 0); let mean = 0
  for (let i = 0; i < x.length; i++) { x[i] *= gain * Math.min(1, i / (sr * 0.0015), (x.length - 1 - i) / f); mean += x[i] }
  mean /= x.length; for (let i = 0; i < x.length; i++) x[i] -= mean * Math.min(1, i / f, (x.length - 1 - i) / f)
}

// ---- a forest ----------------------------------------------------------------------------------------------------------------------------
/** How a voice at `at` reaches a listener: { gain, pan, cut }. listener: { at: [x, y, z], right: [x, y, z] }. Far voices lose their top first, then fade out altogether at `reach`. */
export function placeVoice(voice, at, listener, reach = 1) {
  const d = [0, 1, 2].map(i => at[i] - listener.at[i]), far = Math.hypot(...d), R = voice.reach * reach, x = far > 1e-3 ? (d[0] * listener.right[0] + d[1] * listener.right[1] + d[2] * listener.right[2]) / far : 0
  return { gain: far >= R ? 0 : voice.loud * (1 - smooth(0.45, 1, far / R)) / (1 + (far / (2.5 + R * 0.12)) ** 1.6), pan: clamp(x * smooth(0, 3, far) * 0.85, -1, 1), cut: mix(11000, 900, smooth(0.05, 1, far / R)), far }
}
/**
 * createConductor({ scale, seed, limit = 7, density = 1.1 }) decides who calls when. Plants take turns: a call starts on the world's
 * slow pulse, never two of one kind on one note, no more than `limit` at once, about `density` new ones a second; and a call is
 * sometimes answered by a neighbour. It makes no sound and reads no clock, so the same forest can be played live or rendered.
 *   add(id, voice, at), remove(id), move(id, at), next(from, to, listener) -> [{ id, voice, what, take, time, seconds, gain, pan, cut }], call(id, what, time), alarm(at, time)
 */
export function createConductor({ scale = scaleOf(), seed = 1, limit = 7, density = 1.1, reach = 1 } = {}) {
  const singers = new Map(), rng = new Rng('chorus:' + seed), queue = []; let active = [], tokens = 2, clock = null
  const grid = t => Math.ceil(t / (scale.pulse / 2) - 1e-6) * scale.pulse / 2
  const c = {
    scale, singers, limit, density, reach,
    add(id, voice, at = [0, 0, 0]) { singers.set(id, { id, voice, at: [...at], due: null, take: 0, hush: 0 }); return id },
    remove(id) { singers.delete(id); for (let i = queue.length - 1; i >= 0; i--) if (queue[i].id === id) queue.splice(i, 1) }, move(id, at) { const s = singers.get(id); if (s) s.at = [...at] },
    /** Have one plant speak at a time of your choosing, whatever its turn: 'touch', 'alarm' or 'call'. A shy one then keeps quiet for a while. */
    call(id, what = 'call', time = clock ?? 0, loud = 1) { const s = singers.get(id); if (s) queue.push({ id, what, time, loud, sure: true }) },
    /** An alarm runs outwards from a plant or a place, as it does through acacias: each kind in its own voice, later and fainter with distance, and then a hush. */
    alarm(at, time = clock ?? 0, { radius = 26, speed = 11 } = {}) { const p = Array.isArray(at) ? at : singers.get(at)?.at; if (!p) return 0; let n = 0; for (const s of [...singers.values()].map(s => [s, Math.hypot(s.at[0] - p[0], s.at[2] - p[2])]).sort((a, b) => a[1] - b[1])) { if (s[1] > radius || n >= 14) break; queue.push({ id: s[0].id, what: 'alarm', time: time + s[1] / speed, loud: 1 - s[1] / radius * 0.7, sure: true }); s[0].hush = time + 5 + s[1] / speed; n++ } for (const s of singers.values()) if (Math.hypot(s.at[0] - p[0], s.at[2] - p[2]) <= radius) s.hush = Math.max(s.hush, time + 5); return n },
    next(from, to, listener) {
      if (clock === null || from > clock + 5) { for (const s of singers.values()) s.due = null; active = []; tokens = 2 } // first time, or away for a while: nobody has been saving up calls
      tokens = Math.min(2.5, tokens + Math.max(0, to - (clock ?? from)) * density); clock = to; active = active.filter(a => a.end > from)
      const out = [], start = (s, what, time, loud, sure) => {
        const place = placeVoice(s.voice, s.at, listener, reach); if (place.gain * loud < 0.004) return false
        if (active.length >= limit) { if (!sure) return false; const weak = active.reduce((a, b) => a.gain < b.gain ? a : b); if (weak.gain > place.gain) return false; active.splice(active.indexOf(weak), 1) }
        const take = what === 'call' ? s.take++ % 3 : 0, seconds = what === 'call' ? s.voice.seconds : 1.4, e = { id: s.id, voice: s.voice, what, take, time, seconds, loud, ...place, gain: place.gain * loud }; active.push({ id: s.id, end: time + seconds, gain: e.gain, hz: s.voice.hz, kind: s.voice.kind }); out.push(e); return true
      }
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].time < to) { const q = queue.splice(i, 1)[0], s = singers.get(q.id); if (!s) continue; start(s, q.what, Math.max(from, q.time), q.loud, q.sure); if (q.what === 'touch') s.hush = q.time + (s.voice.shy > 0.3 ? 4 + s.voice.shy * 4 : 0.5), s.due = Math.max(s.due ?? 0, s.hush + rng.range(0, 2)) }
      const near = [...singers.values()].filter(s => Math.hypot(s.at[0] - listener.at[0], s.at[1] - listener.at[1], s.at[2] - listener.at[2]) < s.voice.reach * reach).map(s => (s.due ??= from + rng.next() * s.voice.every * 0.9, s)).filter(s => s.due < to).sort((a, b) => a.due - b.due)
      for (const s of near) {
        const v = s.voice, wait = d => { s.due = to + d }, t = grid(Math.max(from, s.due))
        if (t >= to + scale.pulse) { wait(0.1); continue }
        if (s.hush > t) { s.due = s.hush + rng.range(0.2, v.every * 0.4); continue }
        if (tokens < 1 || active.some(a => a.kind === v.kind && Math.abs(Math.log2(a.hz / v.hz)) < 0.1)) { wait(rng.range(0.5, 1.6)); continue }
        if (!start(s, 'call', t, 1)) { wait(rng.range(0.6, 2)); continue }
        tokens -= 1; s.due = t + v.seconds * 0.6 + v.every * rng.range(0.7, 1.5)
        if (rng.chance(0.3)) { const mate = [...singers.values()].filter(q => q !== s && q.hush < t && Math.hypot(q.at[0] - s.at[0], q.at[2] - s.at[2]) < 12); if (mate.length) { const q = rng.pick(mate); q.due = Math.max(t + scale.pulse * rng.pick([2, 3, 4]), to) } }
      }
      return out.sort((a, b) => a.time - b.time)
    },
    get active() { return active.length },
  }
  return c
}
/** Render a whole chorus without a browser: singers [{ voice, at }], -> { left, right, sampleRate, events }. For tests, trailers and loops. */
export function renderChorus(singers, { seconds = 20, sampleRate = 24000, listener = { at: [0, 1.6, 0], right: [1, 0, 0] }, level = 1.1, conductor = null, act = null, ...options } = {}) {
  const c = conductor ?? createConductor(options), left = new Float32Array(Math.ceil(seconds * sampleRate)), right = new Float32Array(left.length), cache = new Map(), events = []; singers.forEach((s, i) => c.add(i, s.voice, s.at))
  for (let t = 0; t < seconds; t += 0.25) {
    act?.(t, c)
    for (const e of c.next(t, t + 0.25, listener)) {
      const key = `${e.voice.seed}:${e.what}:${e.take}`; let x = cache.get(key); if (!x) cache.set(key, x = renderCall(e.voice, { what: e.what, take: e.take, sampleRate })); events.push(e)
      const a = Math.floor(e.time * sampleRate), k = 1 - Math.exp(-TAU * Math.min(e.cut, sampleRate * 0.45) / sampleRate), ang = (e.pan + 1) * Math.PI / 4, gl = Math.cos(ang) * e.gain * level * 1.41, gr = Math.sin(ang) * e.gain * level * 1.41; let y = 0
      for (let i = 0; i < x.length && a + i < left.length; i++) { y += k * (x[i] - y); left[a + i] += y * gl; right[a + i] += y * gr }
    }
  }
  return { left, right, sampleRate, events }
}
