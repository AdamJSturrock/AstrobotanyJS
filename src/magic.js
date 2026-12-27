// The rules of the folklore plants (src/families/magic.js) as plain numbers: no three.js, so a server can keep them too.
// createRule(data) decides how far a plant is in its own magic, from who looks at it, who touches it and what stands near;
// src/three/magic.js draws it. Below it, the geometry of a doorway: where a view through one place comes out in another.
import { vistaLayer, VISTA_LAYERS } from './parts/magic-kit.js'
import { FAMILIES } from './families/registry.js'
import { paint, PALETTES } from './core/palette.js'
import { toHex } from './core/color.js'

const { min, max, abs, PI, sin, atan2, hypot } = Math, TAU = PI * 2, clamp = (x, a = 0, b = 1) => min(b, max(a, x)), turn = x => x - Math.floor(x)
const far = (a, b) => a && b ? hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) : Infinity, towards = (x, to, d) => x < to ? min(to, x + d) : max(to, x - d)

/**
 * Every rule: say what a player sees. keys: at which values of the dial `spell` the plant is grown and blended between; first: the
 * one it is grown at first (its largest pose); loop: the last key runs on into the first; wraps: some pieces jump back to
 * their start there (drops, rings); rest: where it waits.
 */
export const MAGIC_RULES = {
  portal: { say: 'The arch shows another place. Walk through and you are there.', keys: [1], first: 1, rest: 1 },
  pool: { say: 'The pool holds a sky that is not yours.', keys: [1], first: 1, rest: 1 },
  within: { say: 'In every pear stands the tree it hangs on.', keys: [1], first: 1, rest: 1 },
  mirror: { say: 'It turns to whoever looks, and shows them under another sky.', keys: [1], first: 1, rest: 1 },
  shadow: { say: 'Its shadow falls towards the light.', keys: [1], first: 1, rest: 1 },
  point: { say: 'Its wands swing round to the nearest magic.', keys: [1], first: 1, rest: 1 },
  mimic: { say: 'It goes blank, then comes out in its neighbours\' leaves and colours.', keys: [0, 0.5, 1], first: 1, rest: 1 },
  memory: { say: 'Its leaves play back the lights that passed.', keys: [1], first: 1, rest: 1 },
  wake: { say: 'Asleep in the soil. Pull it and it stands up; leave it and it digs back in.', keys: [0, 0.25, 0.5, 0.75, 1], first: 1, rest: 0 },
  unwatched: { say: 'Its lanterns open only while nobody looks at them.', keys: [0, 0.2, 0.4, 0.7, 1], first: 1, rest: 0 },
  hours: { say: 'Walk round it and you walk through its year.', keys: Array.from({ length: 12 }, (_, i) => i / 12), first: 0, rest: 0, loop: true, gene: 'hour' },
  burn: { say: 'It burns to ash from the tips inwards, then grows again out of the coal.', keys: [0, 0.2, 0.4, 0.6, 0.8, 1], first: 0, rest: 0 },
  read: { say: 'The books open as you lean in, and the letters let go of the page.', keys: [0, 0.5, 1], first: 1, rest: 0.1 },
  ring: { say: 'Every touch lights one more letter. When the ring closes, the ground opens.', keys: [0, 0.25, 0.5, 0.75, 0.88, 1], first: 1, rest: 0 },
  steps: { say: 'A step unfolds, then the next, as long as you keep climbing.', keys: [0, 0.2, 0.4, 0.6, 0.8, 1], first: 1, rest: 0.2 },
  stars: { say: 'Shake it and the stars fall among the thorns, then rise into their figure.', keys: [0, 1], first: 1, rest: 1 },
  tie: { say: 'Loosen the knot and it pulls itself tight again.', keys: [0, 0.5, 1], first: 0, rest: 1 },
  dance: { say: 'The dead flower dances, and faster when you move.', keys: Array.from({ length: 12 }, (_, i) => i / 12), first: 0, rest: 0, loop: true },
  weather: { say: 'Every jar keeps its own weather.', keys: Array.from({ length: 8 }, (_, i) => i / 8), first: 0, rest: 0, loop: true, wraps: true },
  brew: { say: 'Two colours in every gourd that never finish mixing.', keys: Array.from({ length: 8 }, (_, i) => i / 8), first: 0, rest: 0, loop: true },
  fire: { say: 'The ripe ones breathe fire, harder when a hand comes near.', keys: [0, 1], first: 1, rest: 0.45 },
  float: { say: 'It strains at its roots, and rises when you come close.', keys: [0, 1], first: 1, rest: 0.72 },
  phase: { say: 'The moon in its heart waxes and wanes.', keys: Array.from({ length: 10 }, (_, i) => i / 10), first: 0, rest: 0.35, loop: true },
  notes: { say: 'You can see every note leave its bell.', keys: Array.from({ length: 8 }, (_, i) => i / 8), first: 0, rest: 0, loop: true, wraps: true },
  fall: { say: 'It grows down, and its dew falls up.', keys: Array.from({ length: 8 }, (_, i) => i / 8), first: 0, rest: 0, loop: true, wraps: true },
}

/** The genomes a plant has to be grown at to run its rule, first one first: [{ value, genome }]. Grow them in a worker if you like. */
export function statesOf(genome, rule) { const r = MAGIC_RULES[rule], at = [r.first, ...r.keys.filter(k => k !== r.first)]; return at.map(value => ({ value, genome: r.keys.length > 1 ? { ...genome, genes: { ...genome.genes, [r.gene ?? 'spell']: value } } : genome })) }

/**
 * createRule(data, { seed }) -> { rule, say, value, yaw, age, step(dt, env) }. data: grown mesh data of a magic plant (or its facts).
 * env, all in the plant's own space: { eye, look (unit, the way the eye looks), hand (null when nobody touches), sun (towards it), lights: [points] }.
 * step() moves value (where the dial `spell` should stand), yaw (how far the plant should have turned, radians) and age (0..1),
 * and returns events: { type: 'spell', rule, what, at, ... }.
 */
export function createRule(data) {
  const magic = data.magic ?? data.body?.magic; if (!magic) throw new Error('Not a magic plant: it has no rule. See the families with habitat "magic".')
  const law = MAGIC_RULES[magic.rule], H = data.height, mid = [0, H * 0.5, 0], s = { rule: magic.rule, say: law.say, value: law.rest, yaw: 0, age: 1, t: 0, hold: 0, lit: 0, held: false, last: null, wait: 6 }
  const tell = (what, at = mid, more = {}) => ({ type: 'spell', rule: s.rule, what, at, ...more })
  const ACT = {
    wake(dt, e, out, touched) { if (touched) { if (s.hold <= 0) out.push(tell('wake', magic.heart)); s.hold = 7 } const was = s.hold; s.hold = max(0, s.hold - dt); if (was > 0 && s.hold === 0) out.push(tell('sleep')); s.value = towards(s.value, s.hold > 0 ? 1 : 0, dt * (s.hold > 0 ? 1.5 : 0.5)) },
    unwatched(dt, e, out) {
      // Looked at: near the middle of someone's view. Out of the corner of the eye it may open.
      let seen = false; if (e.eye && e.look) { const d = [0, 1, 2].map(k => mid[k] - e.eye[k]), l = hypot(...d) || 1, c = (d[0] * e.look[0] + d[1] * e.look[1] + d[2] * e.look[2]) / l; seen = l < H * 40 && Math.acos(clamp(c, -1, 1)) < 0.1 + Math.atan(H * 0.42 / l) }
      if (e.hand && far(e.hand, mid) < H) seen = true; const was = s.value; s.value = towards(s.value, seen ? 0 : 1, dt * (seen ? 2.4 : 0.55)); if (was < 0.95 && s.value >= 0.95) for (const w of magic.wishes) out.push(tell('wish', w.at))
    },
    hours(dt, e) { if (!e.eye) return; const a = turn(-atan2(e.eye[2], e.eye[0]) / TAU), d = turn(a - s.value + 0.5) - 0.5; s.value = turn(s.value + clamp(d, -dt * 0.6, dt * 0.6)) },
    burn(dt, e, out, touched) {
      if (s.lit === 0) { s.wait -= dt; if (touched || s.wait <= 0) { s.lit = 1; out.push(tell('burn', magic.heart)) } } else if (s.lit === 1) { s.value = min(1, s.value + dt * 0.17); if (s.value === 1) { s.lit = 2; s.hold = 2.4; out.push(tell('ash', magic.heart)) } } else if (s.lit === 2) { s.hold -= dt; if (s.hold <= 0) { s.lit = 3; s.value = 0; s.age = 0.02; out.push(tell('rise', magic.heart)) } } else { s.age = min(1, s.age + dt * 0.22); if (s.age === 1) { s.lit = 0; s.wait = 24 } }
    },
    read(dt, e) { s.value = towards(s.value, min(far(e.eye, mid), far(e.hand, mid)) < H * 3.4 ? 1 : 0.1, dt * 0.8) },
    ring(dt, e, out, touched) {
      const n = magic.caps.length; if (s.hold > 0) { s.hold -= dt; s.value = towards(s.value, 1, dt * 0.8); if (s.hold <= 0) { s.lit = 0; out.push(tell('close')) } return }
      if (touched && s.lit < n) { out.push(tell('letter', magic.caps[s.lit].at, { left: n - s.lit - 1 })); if (++s.lit === n) { s.hold = 9; out.push(tell('open', [0, 0, 0], { r: magic.core })) } } s.value = towards(s.value, s.lit / n * 0.95, dt * 1.2)
    },
    steps(dt, e) { s.value = towards(s.value, min(far(e.eye && [e.eye[0], min(H, e.eye[1]), e.eye[2]], mid), far(e.hand, mid)) < H * 2.2 ? 1 : 0.2, dt * 0.3) },
    stars(dt, e, out, touched) { if (touched && s.hold <= 0) { s.hold = 1.1; out.push(tell('fall')) } s.hold = max(0, s.hold - dt); s.value = towards(s.value, s.hold > 0 ? 0 : 1, dt * (s.hold > 0 ? 3 : 0.45)) },
    tie(dt, e, out, touched) { if (touched && s.hold <= 0) { s.hold = 1; out.push(tell('loose', magic.centre)) } const was = s.value; s.hold = max(0, s.hold - dt); s.value = towards(s.value, s.hold > 0 ? 0 : 1, dt * (s.hold > 0 ? 1.8 : 0.3)); if (was < 1 && s.value === 1) out.push(tell('tight', magic.centre)) },
    dance(dt, e) { const p = e.hand ?? e.eye, v = p && s.last ? min(3, far(p, s.last) / max(dt, 1e-3) / H) : 0; s.last = p ? [...p] : null; s.lit += (v - s.lit) * min(1, dt * 3); s.value = turn(s.value + dt * (0.12 + s.lit * 0.3)) },
    weather(dt) { s.value = turn(s.value + dt * 0.28) }, brew(dt) { s.value = turn(s.value + dt * 0.09) }, phase(dt) { s.value = turn(s.value + dt * 0.03) }, fall(dt) { s.value = turn(s.value + dt * 0.05) },
    fire(dt, e, out, touched) { if (touched) for (const f of magic.fires) out.push(tell('flame', f.at, { dir: f.dir, r: f.r })); s.value = towards(s.value, e.hand && far(e.hand, mid) < H * 1.2 ? 1 : 0.42 + 0.1 * sin(s.t * 2.3), dt * 2.5) },
    float(dt, e) { s.value = towards(s.value, min(far(e.eye, mid) * 0.5, far(e.hand, mid)) < H * 1.3 ? 1 : 0.72 + 0.05 * sin(s.t * 1.1), dt * 0.7) },
    notes(dt, e, out) { const was = s.value; s.value = turn(s.value + dt * 0.3); magic.bells.forEach((b, i) => { for (let j = 0; j < 3; j++) { const p = turn(j / 3 + was + i * 0.37), q = turn(j / 3 + s.value + i * 0.37); if (q < p) out.push(tell('note', b.at, { hz: b.hz, loud: clamp(b.r / H * 9, 0.15, 1), r: b.r })) } }) },
    mirror(dt, e) { if (!e.eye) return; const z = magic.z, to = atan2(e.eye[0], e.eye[2]) - atan2(z[0], z[2]), d = turn((to - s.yaw) / TAU + 0.5) - 0.5; s.yaw += clamp(d * TAU, -dt * 1.2, dt * 1.2) },
    shadow(dt, e) { if (!e.sun) return; const w = magic.way, to = atan2(e.sun[0], e.sun[2]) - atan2(w[0], w[2]), d = turn((to - s.yaw) / TAU + 0.5) - 0.5; s.yaw += clamp(d * TAU, -dt * 0.8, dt * 0.8) },
    memory(dt, e, out) { for (const p of e.lights ?? []) if (far([p[0], 0, p[2]], [0, 0, 0]) < H * 0.75 && s.t - (s.kept ?? -9) > 2) { s.kept = s.t; out.push(tell('keep', p)) } },
  }
  /** Take the plant as it will stand when nothing has happened for a while. */
  s.step = (dt, env = {}) => { const out = [], touched = !!env.hand && !s.held; s.held = !!env.hand; s.t += dt; ACT[s.rule]?.(dt, env, out, touched); return out }
  return s
}

/** What a changeling makes of its neighbours: a genome like its own that wears up to three of them. neighbours: whole genomes, nearest first. */
export function mimic(genome, neighbours) {
  const base = typeof genome.palette === 'string' ? { ...PALETTES[genome.palette] } : { ...genome.palette }, genes = { ...genome.genes }, SHAPE = [[/needle|pine|grass|spine|thorn|reed|hair/i, 3], [/fern|frond|feather|palm/i, 5], [/fan|palmate|shell|ginkgo/i, 4], [/lily|heart|vine|bean|gourd/i, 2], [/oak|maple|lobed|cabbage|leafy|coral/i, 1]]
  for (const k in base) if (k.startsWith('copy')) delete base[k]
  neighbours.slice(0, 3).forEach((n, i) => { const p = paint(typeof n.palette === 'string' ? PALETTES[n.palette] : n.palette, n.hue), f = FAMILIES.get(n.family), words = `${n.family} ${f?.name} ${f?.echo}`; base['copy' + i] = toHex(p.stem); base['copy' + i + 'b'] = toHex(p.disc); base['copy' + i + 'c'] = toHex(p.rim); genes['wear' + i] = SHAPE.find(([r]) => r.test(words))?.[1] ?? (n.seed * 7 + i) % 6 })
  return { ...genome, palette: base, hue: 0, genes }
}

// ---------------------------------------------------------------- doorways
// 4 x 4 matrices as 16 numbers, columns first, as three.js and WebGPU keep them.
const times = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o }
const invert = m => {
  // Gauss with the largest pivot: slow and safe, a handful a frame.
  const a = Array.from({ length: 4 }, (_, r) => [...[0, 1, 2, 3].map(c => m[c * 4 + r]), ...[0, 1, 2, 3].map(c => (c === r ? 1 : 0))])
  for (let c = 0; c < 4; c++) { let p = c; for (let r = c + 1; r < 4; r++) if (abs(a[r][c]) > abs(a[p][c])) p = r; if (abs(a[p][c]) < 1e-12) return null; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c]; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; if (f) for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k] } }
  const o = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o
}
const HALF = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1] // half a turn about the upright of the doorway
/** The world as it must be moved for what stands before the entrance to stand behind the exit: exit x half a turn x entrance^-1.
 *  A doorway's own +z looks out of it, +y is up. Put a camera (or a walker) through this and it is on the other side. */
export const throughDoor = (entrance, exit) => { const e = invert(entrance); return e && times(times(exit, HALF), e) }
/**
 * A projection whose near plane is any plane you like, so that nothing between the eye and a doorway is drawn.
 * p: the projection; plane: [a, b, c, d] in the camera's space, a x + b y + c z + d >= 0 on the side to keep; zeroToOne: depth runs
 * 0..1 (WebGPU) instead of -1..1. The far plane is tilted as little as it can be and still hold the corner of the view furthest
 * along the new one. Works for cropped projections too. Returns null when the eye stands in the plane.
 */
export function clipAt(p, plane, zeroToOne = false) {
  const inv = invert(p); if (!inv || plane[3] > -1e-6) return null // the eye itself must be on the side that is cut away
  // The plane in clip space, then the corner of the far face it points at, brought back to the camera's space.
  const c = [0, 1].map(k => plane[0] * inv[k * 4] + plane[1] * inv[k * 4 + 1] + plane[2] * inv[k * 4 + 2] + plane[3] * inv[k * 4 + 3]), q = [Math.sign(c[0]) || 1, Math.sign(c[1]) || 1, 1, 1], v = [0, 1, 2, 3].map(r => inv[r] * q[0] + inv[4 + r] * q[1] + inv[8 + r] * q[2] + inv[12 + r] * q[3])
  const w = [p[3], p[7], p[11], p[15]], dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], at = dot4(plane, v); if (abs(at) < 1e-9) return null
  const k = (zeroToOne ? 1 : 2) * dot4(w, v) / at, o = [...p]; for (let i = 0; i < 4; i++) o[i * 4 + 2] = plane[i] * k - (zeroToOne ? 0 : w[i]); return o
}
/** Cut a projection down to the part of the picture between x0..x1 and y0..y1 (-1..1), so a small doorway fills its own small picture. */
export const cropView = (p, x0, y0, x1, y1) => { const sx = 2 / (x1 - x0), sy = 2 / (y1 - y0); return times([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, 1, 0, -(x0 + x1) / (x1 - x0), -(y0 + y1) / (y1 - y0), 0, 1], p) }
/** Did a walker going from a to b (world) pass through the opening? outline: [[x, y], ...] in the doorway's own plane. Returns { at: [x, y], from: 1 the front, -1 the back } or null. */
export function crossedDoor(entrance, outline, a, b) {
  const e = invert(entrance); if (!e) return null
  const own = p => [0, 1, 2].map(r => e[r] * p[0] + e[4 + r] * p[1] + e[8 + r] * p[2] + e[12 + r]), A = own(a), B = own(b); if (A[2] * B[2] > 0 || A[2] === B[2]) return null
  const t = A[2] / (A[2] - B[2]), x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) { const [xi, yi] = outline[i], [xj, yj] = outline[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside }
  return inside ? { at: [x, y], from: A[2] > 0 || (A[2] === 0 && B[2] < 0) ? 1 : -1 } : null
}
export const doorMath = { times, invert }

/** The far-off place of a doorway as one picture, its layers side by side: { width, height, layers, data } RGBA, colour as its square root, alpha 0 where a layer is empty. */
export function vistaSheet(look, size = 128) {
  const h = Math.round(size * 1.25), W = size * VISTA_LAYERS, data = new Uint8Array(W * h * 4), b = x => Math.round(Math.sqrt(clamp(x)) * 255)
  // Each layer is painted a little wider than the window, so there is something to slide into view.
  for (let k = 0; k < VISTA_LAYERS; k++) for (let y = 0; y < h; y++) for (let x = 0; x < size; x++) { const i = (y * W + k * size + x) * 4, c = vistaLayer(look, k, ((x + 0.5) / size - 0.5) * 1.6, ((y + 0.5) / h) * 1.3 - 0.15); if (c) { data[i] = b(c[0]); data[i + 1] = b(c[1]); data[i + 2] = b(c[2]); data[i + 3] = 255 } else { const under = vistaLayer(look, 4, ((x + 0.5) / size - 0.5) * 1.6, 0.17) ?? [0, 0, 0]; data[i] = b(under[0]); data[i + 1] = b(under[1]); data[i + 2] = b(under[2]) } }
  return { width: W, height: h, layers: VISTA_LAYERS, data }
}
