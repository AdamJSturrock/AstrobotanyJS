// An alien gorge, or a reef canyon, from one seed: how it winds, how the walls stand over it, where it falls, what flows, and the colours of it.
// No three.js. The way the beds open along joints follows src/joints.rs, and the plan of the channel src/geology.rs, of Ravine
// (https://github.com/diffusionstudio/procedural-webgpu-vegitation), MIT, Copyright (c) 2026 Diffusion Studio Inc.; rewritten for any seed.
import { Rng } from '../core/rng.js'
import { clamp, mix, smooth } from '../core/math.js'
import { noise } from '../core/noise.js'
import { blend, oklch, tune } from '../core/color.js'
import { LIQUIDS } from '../fluids/liquids.js'

/** Where the gorge closes behind the visitor, metres. */
const BACK = 8
/** How deep the reef under a gorge lies: its zero is this far below the river's surface. */
export const LAKE = 8.8
const { abs, floor, hypot, max, min, sin } = Math
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
const cell1 = (i, s) => { let h = Math.imul(i, 374761393) + Math.imul(s, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296 }

/**
 * Looks: colours that belong together. rock, moss (sunlit and shaded), leaf, second leaf, haze under the star, sky, glow, second glow, each
 * [lightness, chroma, hue] in OKLCH, so one turn of the wheel makes another world of it. water: a reef's look; the rest are gorges.
 */
export const LOOKS = {
  coralmoss: { name: 'Coral moss', rock: [0.32, 0.045, 300], rock2: [0.5, 0.05, 250], moss: [0.66, 0.145, 40], moss2: [0.36, 0.115, 5], leaf: [0.5, 0.1, 185], leaf2: [0.52, 0.16, 290], haze: [0.87, 0.075, 72], sky: [0.6, 0.1, 215], star: [0.93, 0.08, 75], glow: [0.86, 0.15, 190], glow2: [0.72, 0.22, 340], liquid: 'water', liquidHue: 192 },
  gildmoss: { name: 'Gilt moss', rock: [0.33, 0.04, 285], rock2: [0.46, 0.05, 250], moss: [0.72, 0.15, 95], moss2: [0.42, 0.1, 130], leaf: [0.44, 0.14, 330], leaf2: [0.5, 0.12, 20], haze: [0.8, 0.08, 330], sky: [0.5, 0.1, 295], star: [0.9, 0.08, 20], glow: [0.86, 0.17, 150], glow2: [0.76, 0.18, 60], liquid: 'latex', liquidHue: 300 },
  frostfur: { name: 'Frost fur', rock: [0.34, 0.035, 250], rock2: [0.5, 0.03, 220], moss: [0.78, 0.09, 205], moss2: [0.46, 0.11, 255], leaf: [0.42, 0.12, 300], leaf2: [0.62, 0.16, 350], haze: [0.86, 0.05, 235], sky: [0.52, 0.09, 260], star: [0.95, 0.03, 240], glow: [0.84, 0.16, 325], glow2: [0.86, 0.13, 200], liquid: 'metal', liquidHue: 240 },
  embervein: { name: 'Ember vein', rock: [0.24, 0.03, 20], rock2: [0.34, 0.05, 30], moss: [0.55, 0.12, 165], moss2: [0.34, 0.09, 185], leaf: [0.5, 0.17, 25], leaf2: [0.4, 0.13, 340], haze: [0.7, 0.13, 45], sky: [0.42, 0.11, 25], star: [0.86, 0.13, 45], glow: [0.8, 0.18, 55], glow2: [0.82, 0.15, 170], liquid: 'lava', liquidHue: 42 },
  acidglade: { name: 'Acid glade', rock: [0.3, 0.05, 160], rock2: [0.45, 0.05, 110], moss: [0.58, 0.18, 320], moss2: [0.38, 0.15, 300], leaf: [0.6, 0.15, 125], leaf2: [0.45, 0.11, 200], haze: [0.85, 0.1, 84], sky: [0.5, 0.12, 212], star: [0.94, 0.09, 78], glow: [0.9, 0.2, 128], glow2: [0.7, 0.21, 310], liquid: 'acid', liquidHue: 122 },
  violetdusk: { name: 'Violet dusk', rock: [0.32, 0.06, 265], rock2: [0.42, 0.07, 300], moss: [0.55, 0.13, 180], moss2: [0.36, 0.1, 215], leaf: [0.5, 0.16, 310], leaf2: [0.6, 0.15, 55], haze: [0.72, 0.13, 350], sky: [0.4, 0.13, 290], star: [0.86, 0.12, 20], glow: [0.86, 0.16, 85], glow2: [0.8, 0.15, 180], liquid: 'plasma', liquidHue: 285 },
  honeycleft: { name: 'Honey cleft', rock: [0.4, 0.06, 60], rock2: [0.55, 0.06, 80], moss: [0.52, 0.11, 145], moss2: [0.34, 0.09, 165], leaf: [0.44, 0.13, 265], leaf2: [0.62, 0.16, 40], haze: [0.87, 0.1, 88], sky: [0.66, 0.07, 215], star: [0.95, 0.07, 85], glow: [0.9, 0.16, 92], glow2: [0.74, 0.17, 262], liquid: 'honey', liquidHue: 70 },
  sunreef: { name: 'Sunlit reef', water: true, rock: [0.42, 0.05, 300], rock2: [0.58, 0.07, 350], moss: [0.62, 0.18, 350], moss2: [0.45, 0.13, 300], leaf: [0.6, 0.15, 45], leaf2: [0.55, 0.14, 150], haze: [0.72, 0.1, 215], sky: [0.72, 0.1, 205], star: [0.96, 0.04, 190], glow: [0.86, 0.16, 170], glow2: [0.72, 0.22, 330], liquid: 'water', liquidHue: 225 },
  ventreef: { name: 'Vent reef', water: true, rock: [0.32, 0.04, 260], rock2: [0.45, 0.07, 70], moss: [0.7, 0.14, 80], moss2: [0.42, 0.13, 25], leaf: [0.55, 0.17, 320], leaf2: [0.6, 0.12, 190], haze: [0.56, 0.1, 185], sky: [0.55, 0.1, 180], star: [0.92, 0.07, 150], glow: [0.84, 0.17, 60], glow2: [0.84, 0.15, 180], liquid: 'ink', liquidHue: 195 },
}
/** The looks of one medium. */
export const looksOf = medium => Object.keys(LOOKS).filter(k => !!LOOKS[k].water === (medium === 'water'))

/**
 * gorgePlan({ seed, medium: 'air' | 'water', look, liquid, wide, tall, long }) -> plan. Everything else in this folder reads it:
 * plan.sd(x, y, z) is the distance to rock (positive in the open, metres), plan.bed(x, z) the ground, plan.level the surface of what
 * flows, plan.axis(z) its middle, plan.colours linear rgb. In air the river comes from the falls at z = -plan.long towards z = 0, where the
 * visitor stands. Under water there are no falls: the canyon opens there on a drop-off into the blue.
 * under: the plan of a gorge in air makes the reef below its river, in its colours: the same bends, a roof with a slit in it where the river's
 * deep pools are. It stands on its own floor; the river's surface is plan.under metres above its zero.
 */
export function gorgePlan({ seed = 1, medium = 'air', look, liquid, wide = null, tall = null, long = null, turn = null, under = null } = {}) {
  if (under) { medium = 'water'; seed = under.seed; look = under.look; liquid = under.liquid; wide = under.W * 1.28; long = under.long; turn = under.turn } const wetPlace = medium === 'water', r = new Rng(`${wetPlace ? 'reef' : 'gorge'}:${seed}`), id = look && LOOKS[look] ? look : r.pick(looksOf(medium)), L = LOOKS[id], spin = turn ?? r.range(-14, 14), s = r.int(1, 9999), f = (k, dL = 0) => oklch(clamp(L[k][0] + dL), L[k][1], L[k][2] + spin)
  const W = wide ?? r.range(2.9, 3.9), H = under ? (r.range(12, 16), LAKE - 0.6) : tall ?? r.range(12, 16), D = long ?? r.range(23, 29), sway0 = r.range(1.6, 2.6) * r.sign(), wave = r.range(0.13, 0.17), ph = r.range(0, 6.28), fallY = r.range(5.2, 7), fluid = LIQUIDS[liquid] ? liquid : L.liquid
  let sway = sway0, endX = 0, clear = null; const axis = under ? under.axis : z => sway * (sin(z * wave + ph) - sin(ph)) * smooth(2, -8, z) + 0.35 * sin(z * 0.41 + ph)
  // Beds: level layers, each standing out or worn back by its own amount, thick ones and thin ones.
  const beds = []; for (let y = -3, i = 0; y < H + 6; i++) { const t = 0.55 + 1.5 * cell1(i, s) ** 1.6; beds.push({ y, t, i }); y += t }
  const bedAt = y => { let a = 0, b = beds.length - 1; while (a < b) { const m = a + b + 1 >> 1; if (beds[m].y <= y) a = m; else b = m - 1 } return beds[a] }
  const bend = (x, z) => 0.32 * noise(x * 0.21 + s, 3.1, z * 0.21) + 0.018 * z // folds carry whole groups of layers up and down
  const arches = Array.from({ length: r.int(1, 2) }, (_, i) => { const z = -D * (i ? r.range(0.72, 0.8) : r.range(0.4, 0.55)); return { z, y: under ? r.range(5.3, 6) : r.range(7.2, 8.8) + i * 1.6, r: r.range(0.62, 1.05) * (under ? 0.7 : 1), sag: r.range(0.8, 1.7), skew: r.range(-2.5, 2.5) } })
  const near = under ? (r.sign(), under.near) : r.sign(), stones = []; for (let i = 0; i < 46; i++) { const z = 2.5 - (D + 1) * (i + r.next()) / 46, side = r.sign(), R = r.range(0.25, 0.95) * (r.chance(0.22) ? 1.5 : 1), off = W * r.range(0.62, 1.05); stones.push({ x: axis(z) + side * off, y: r.range(-0.35, 0.18) + (off > W * 0.85 ? 0.35 : 0), z, r: R, q: [r.range(0.8, 1.25), r.range(0.6, 0.95), r.range(0.8, 1.25)] }) }
  // The mossy blocks by the visitor's feet, that frame the view.
  stones.push({ x: axis(-2.6) - near * W * 0.72, y: 0.15, z: -2.7, r: 1.25, q: [1.15, 0.85, 1.05] }, { x: axis(-0.8) - near * W * 0.86, y: 0.5, z: -0.7, r: 1.3, q: [1.1, 0.9, 1.1] })
  // Under water: chimneys that breathe warm light, a landmark in the middle distance.
  const vents = wetPlace ? Array.from({ length: 3 }, (_, i) => { const z = -D * (0.4 + 0.07 * i), a = [0.1, -0.42, 0.55][i]; return { x: axis(z) + W * a, z, h: [2.7, 1.7, 1.25][i] * r.range(0.9, 1.15), r: 0.42 - 0.07 * i } }) : []
  const bank = z => near * (0.55 + 0.45 * sin(z * 0.23 + ph * 2)) // which side has the beach, and how much
  // Where the river is deep: two pools and a trench between them, open to the reef below. Half its width, metres; nothing where the visitor stands or under the falls.
  const pools = [-D * 0.2, -D * 0.7], slit = under ? under.slit : wetPlace ? () => 0 : z => min(W * 0.6, 0.62 + 0.2 * sin(z * 0.9 + ph) + 1.5 * Math.exp(-(((z - pools[0]) / 2.1) ** 2)) + 1.5 * Math.exp(-(((z - pools[1]) / 2.1) ** 2))) * smooth(-1.2, -3.2, z) * smooth(-D + 3.6, -D + 5.6, z) - 0.02, drop = wetPlace && !under
  // Below a gorge the reef opens on blue water twice: through a wide gap in one wall, half way, and at its far end, where floor and roof fall away.
  const view = -near, pane = z => smooth(4.9, 2.7, abs(z + D * 0.44))
  /** The ground, metres above the liquid at rest. */
  const bed = (x, z) => { const u = x - axis(z), side = u * near > 0 ? 1 : -1, b = clamp(0.35 + 0.65 * bank(z) * near * side), a = abs(u) / W; return -1.35 + 1.75 * smooth(0.42 - 0.2 * b, 1.06, a) + 0.13 * noise(x * 0.9 + s, 0, z * 0.9) + 0.05 * noise(x * 3.1, s, z * 3.1) - (drop ? 9 * smooth(-D * 0.72, -D * 1.05, z) : 0) - (under ? 9 * smooth(-D * 0.75, -D * 1.02, z) + 6 * smooth(1.15, 1.9, a) * (side === view ? pane(z) : 0) : 0) }
  /** How far the wall stands back from the middle at a height: a cleft that opens upward and leans. */
  const span = (y, z, side) => W * (0.98 + 0.05 * noise(z * 0.3, s, side * 9)) + 1.9 * smooth(1.5, H, y) + 0.55 * noise(z * 0.17 + side * 31, y * 0.12, s) + 0.75 * noise(z * 0.42 + side * 7, y * 0.3, s + 5) + (drop ? 7 * smooth(-D * 0.72, -D * 1.02, z) : 0) + (under ? 8 * smooth(-D * 0.76, -D * 0.96, z) + (side === view ? 9 * pane(z) * smooth(0.5, 1.7, y + 0.5 * noise(z * 0.7, s, 3)) : 0) : 0)
  const wall = (x, y, z) => {
    const u = x - axis(z), side = u > 0 ? 1 : -1, yy = y + bend(x, z), b = bedAt(yy), t = (yy - b.y) / b.t, k = b.i * 7 + (side > 0 ? 3 : 0)
    // A bed's own reach, changing along it where blocks have gone; its lip hangs over a worn foot.
    const reach = 0.95 * (cell1(k, s) - 0.5) + 0.75 * noise(z * 0.55 + k * 13.7, k, s) + 0.4 * (cell1(floor((z + 40) / (1.1 + cell1(k, s + 2))) + k * 31, s) - 0.5), lip = 0.34 * smooth(0.05, 0.62, t) - 0.3 * smooth(0.86, 1, t)
    let d = span(y, z, side) - abs(u) - (reach + lip) * smooth(-0.6, 1.2, y)
    // Open joints: two families of upright cracks and the seams between beds.
    const j = (q, w, n) => { const i = floor(q / w), c = (i + 0.5 + 0.55 * (cell1(i + n * 97, s) - 0.5)) * w, o = cell1(i + n * 53, s + 1); return max(0, 1 - abs(q - c) / (0.05 + 0.13 * o)) * (0.2 + 0.5 * o) }
    d += 0.62 * max(j(z + 0.35 * u + 0.3 * noise(y * 0.8, s, z), 1.7, 1), 0.8 * j(z * 0.55 - u * 0.8 + 0.5 * noise(y * 0.7, z, s), 2.3, 2)) + 0.16 * max(0, 1 - min(t, 1 - t) * b.t / 0.09)
    return d * 0.72
  }
  const rough = (x, y, z) => 0.3 * noise(x * 0.62 + s, y * 0.62, z * 0.62) + 0.13 * noise(x * 1.7, y * 1.7 + s, z * 1.7) + 0.05 * noise(x * 4.3, y * 4.3, z * 4.3 + s)
  /** Distance to stone and ground: positive in the open. fine false leaves out the roughness, for light and for finding places. */
  const sd = (x, y, z, fine = true) => {
    let d = wall(x, y, z)
    if (!wetPlace && z < -D + 5) { const u = x - endX, head = z + D + 0.8 * noise(x * 0.5, y * 0.4, s) - 0.5 * smooth(0, fallY, y) + max(0, y - fallY - 0.25 * abs(u) - 0.35) * 2.2 - 0.25 * max(0, abs(u) - 1.4); d = smin(d, head, 0.5) } // the head of the gorge, with a lip where the river falls in and a bright gap above it
    if (z > BACK - 6) { d = smin(d, BACK + 0.9 * noise(x * 0.45 + 9, y * 0.35, s) - 0.05 * y - z, 0.9); if (!under) d = max(d, 1.75 - hypot((x - axis(z)) * 0.85, (y - 0.35) * 1.15, max(0, z - BACK - 0.3))) } // behind the visitor it closes too: the river leaves by a low cave that bends out of sight
    for (const a of arches) { if (abs(z - a.z) > 6) continue; const u = x - axis(a.z), zz = z - a.z - a.skew * u / (W * 2.4), y0 = a.y - a.sag * (u / (W * 1.35)) ** 2, thick = a.r * (1 + 0.45 * smooth(W * 0.5, W * 1.5, abs(u))); d = smin(d, hypot((y - y0) * 1.15, zz * 0.85) - thick - 0.12 * noise(x * 1.4, y * 1.4, s), 0.8) }
    for (const v of vents) { const dx = x - v.x, dz = z - v.z; if (dx * dx + dz * dz > 6 || y > v.h + 1) continue; const t = clamp((y + 1) / (v.h + 1)), rr = v.r * (1.7 - 0.95 * t) + 0.1 * sin(y * 7 + v.x), q = hypot(dx, dz) - rr, top = y - v.h, bore = 0.55 * v.r - hypot(dx, dz) ; d = smin(d, max(max(q * 0.85, top), min(bore, top + 0.7)), 0.25) }
    if (y < 3.5) for (const q of stones) { const dz = (z - q.z) / q.q[2], R = q.r + 1.2; if (abs(dz) > R || (!wetPlace && abs(q.x - axis(q.z)) - q.r * 0.8 < slit(q.z))) continue; const dx = (x - q.x) / q.q[0], dy = (y - q.y) / q.q[1]; if (dx * dx + dy * dy + dz * dz < R * R) d = smin(d, (hypot(dx, dy, dz) - q.r) * 0.75, 0.22) }
    if (clear) { const t = clamp((z - clear[2]) / clear[5]), X = clear[0] + clear[3] * t, Y = clear[1] + clear[4] * t; d = -smin(-d, hypot(x - X, max(0, abs(y - Y) - 0.5), max(0, clear[2] + clear[5] - z, z - clear[2] - 1.5)) - 1.25, 0.9) } // from where you stand, the falls can always be seen
    if (under) d = smin(d, max(slit(z) - abs(x - axis(z)), LAKE - 1.7 + 0.4 * noise(x * 0.5, s, z * 0.5) - 0.07 * abs(x - axis(z)) - y + 9 * smooth(-D * 0.8, -D * 0.96, z) + ((x - axis(z)) * view > 0 ? 6 * pane(z) * smooth(W * 1.3, W * 2.1, abs(x - axis(z))) : 0)), 0.45) // the roof, open where the river is deep
    let ground = (y - bed(x, z)) * 0.8; if (!wetPlace && y < 0.6) ground = max(ground, (slit(z) - abs(x - axis(z))) * 0.95); d = smin(d, ground, 0.35); return fine ? d + rough(x, y, z) * smooth(-1.1, 0.3, y) * 0.8 : d
  }
  // Straighten the river until the falls are in sight, then open what still stands in the way.
  if (!wetPlace) { const seen = () => { endX = axis(-D); const e = [axis(1.6) - near * W * 0.16, 1.75, 1.6], q = [endX, fallY * 0.5, -D + 2.2]; let n = 0; for (let i = 1; i < 40; i++) { const t = i / 41; if (sd(e[0] + (q[0] - e[0]) * t, e[1] + (q[1] - e[1]) * t, e[2] + (q[2] - e[2]) * t, false) < 0.5) n++ } return n }; for (let i = 0; i < 7 && seen() > 6; i++) sway *= 0.78; seen(); const e = [axis(1.6) - near * W * 0.16, 1.75, 1.6]; const k = (D - 4.6 + 1.6) / (D - 2.2 + 1.6); clear = [...e, (endX - e[0]) * k, (fallY * 0.5 - e[1]) * k, (-D + 2.2 - e[2]) * k] } // it stops short of the head wall
  const normal = (x, y, z, e = 0.09) => { const a = sd(x + e, y, z) - sd(x - e, y, z), b = sd(x, y + e, z) - sd(x, y - e, z), c = sd(x, y, z + e) - sd(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
  const fl = LIQUIDS[fluid], [l0, l1] = fl.colour.L, C = fl.colour.C, lh = L.liquidHue + spin
  const colours = { rock: f('rock'), rock2: f('rock2'), moss: f('moss'), moss2: f('moss2'), leaf: f('leaf'), leaf2: f('leaf2'), haze: f('haze'), sky: f('sky'), star: f('star'), glow: f('glow'), glow2: f('glow2'), sand: blend(f('rock2', 0.16), f('haze'), 0.35), liquid: oklch(mix(l0, l1, 0.55) * (fl.clarity > 0.6 ? 0.8 : 1), max(C[1], fl.clarity > 0.6 ? 0.1 : 0), lh), deep: oklch(mix(l0, l1, 0.2) * (fl.metal ? 0.7 : 0.36), max(C[1], 0.07), lh + 12), foam: tune(oklch(0.96, 0.03, lh)) }
  // Below a gorge: clear blue water, a hint of the river's own hue in it. The stone keeps quiet; the life on it wears the two of the gorge's hues that stand out most against blue.
  if (under) {
    const warm = h => { h = (h % 360 + 360) % 360; return h > 92 && h < 176 ? 80 : h }, away = (a, b) => abs(((a - b) % 360 + 540) % 360 - 180), sea = 212 + max(-7, min(7, (((lh - 212) % 360 + 540) % 360 - 180) * 0.12)), all = ['moss', 'leaf', 'leaf2', 'glow2', 'moss2'].map(k => L[k][2] + spin).filter(h => away(h, sea) > 48).sort((a, b) => away(b, sea) - away(a, sea)), A = warm(all[0] ?? sea + 180), B = warm(all.map(warm).find(h => away(h, A) > 45) ?? A - 70)
    Object.assign(colours, { haze: oklch(0.73, 0.1, sea), sky: oklch(0.73, 0.1, sea - 8), star: oklch(0.97, 0.035, 190), rock: oklch(0.42, 0.045, sea + 50), rock2: oklch(0.56, 0.05, sea + 95), sand: oklch(0.72, 0.035, 80), moss: oklch(0.7, 0.16, A), moss2: oklch(0.42, 0.13, A - 22), leaf: oklch(0.66, 0.17, A + 12), leaf2: oklch(0.6, 0.16, B), crust: oklch(0.6, 0.12, A), crust2: oklch(0.54, 0.105, B) })
  }
  const sun = under ? [near * 0.16, 0.94, -0.3] : [near * r.range(0.32, 0.55), r.range(0.72, 0.86), -r.range(0.38, 0.55)], sl = hypot(...sun)
  return { seed, medium, look: id, name: L.name, W, H, long: D, near, axis, bed, sd, wall, normal, arches, stones, vents, fallY, fallX: endX, fallWide: r.range(0.9, 1.5), level: under ? LAKE : wetPlace ? H + 3 : 0, turn: spin, slit, pools, ...(under && { under: LAKE }), liquid: fluid, fluid: fl, colours, sun: sun.map(v => v / sl), rng: k => new Rng(`gorge:${seed}:${k}`), lo: [-W - 6.5, wetPlace ? -8 : -1.7, -D - 2.6], hi: [W + 6.5, under ? LAKE + 0.25 : H, BACK + 3.4], back: BACK }
}

/** The plan of a place from its options: { under: true } is the reef below the gorge of that seed. */
export const planOf = o => o.under ? gorgePlan({ under: gorgePlan({ ...o, under: null, medium: 'air' }) }) : gorgePlan(o)
/** The gorge and the reef below it as one world to move in: { ...air, sd, normal, deep }, y measured from the river's surface. Where the reef opens on the blue, one can swim out a little way and no further. */
export function joinPlans(air, deep) {
  const L = deep.under, sd = (x, y, z, fine = true) => { if (y > 0.35) return air.sd(x, y, z, fine); const b = deep.sd(x, y + L, z, fine); if (y < -1.7) return min(b, z + air.long - 0.4, deep.W * 1.95 - abs(x - air.axis(z))); const a = air.sd(x, y, z, fine), c = min(a, b); return y < 0 ? c : c + (a - c) * y / 0.35 }
  const normal = (x, y, z, e = 0.09) => { const a = sd(x + e, y, z) - sd(x - e, y, z), b = sd(x, y + e, z) - sd(x, y - e, z), c = sd(x, y, z + e) - sd(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l] }
  return { ...air, sd, normal, deep }
}
