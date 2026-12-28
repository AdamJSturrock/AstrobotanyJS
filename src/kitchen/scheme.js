// The colours of a dish, planned as a cook and a photographer plan them: sixty parts vessel and shadow, thirty parts food, ten parts
// accent. Every item keeps its own pattern, its lights and its darks; only its hues are led to the part it plays.
import { hex, lab2lin, lin2lab } from '../core/color.js'
import { clamp } from '../core/math.js'
const S = (name, back, clay, main, second, accent, leaf, light) => ({ name, back, clay, main, second, accent, leaf, light, pale: '#fff0d8' })
/** back: the room, clay: the vessel, main: broth, grain, the large quiet food, second: the hero, accent: the ten per cent, leaf: greens (seldom green), light: what glows. */
export const SCHEMES = [
  S('Ember lagoon', '#063038', '#0d3a44', '#ffa62e', '#ff4f5e', '#7dffc4', '#2fb890', '#ffc65a'), S('Violet tide', '#1a0f45', '#22165a', '#46dcd0', '#c06bff', '#ffd23a', '#3a8cff', '#7affea'), S('Moss and rose', '#10291a', '#1b3a26', '#c4e84a', '#ff6fa8', '#6fd6ff', '#4fae3c', '#e8ff7a'),
  S('Blood moon', '#2a0a10', '#36121a', '#ff5a2a', '#ffb45c', '#4ff0dc', '#c22a50', '#ff7a3a'), S('Ice and peach', '#0a2440', '#12324f', '#8fdcff', '#ffa27c', '#ff3f92', '#4a90c8', '#b4f0ff'), S('Sulphur', '#291b06', '#3a270c', '#ffd62a', '#8a55ff', '#3effc0', '#b8c42a', '#fff06a'),
  S('Orchid', '#2c0c34', '#3c1446', '#ff84de', '#5f74ff', '#d6ff3e', '#a03cc0', '#ff9af0'), S('Copper sea', '#04302c', '#0b403a', '#ff8a48', '#2fd4c0', '#fff27a', '#1f9a7c', '#ffb070'),
]
/** Lead a linear colour towards the hue (and a share of the colourfulness) of another. k 0..1. Greys stay grey. */
export function lead(c, to, k = 0.75) { const [L, a, b] = lin2lab(c), C = Math.hypot(a, b); if (C < 0.012) return c; const [, x, y] = typeof to === 'string' ? lin2lab(hex(to)) : to, T = Math.hypot(x, y), h = Math.atan2(b, a); let d = Math.atan2(y, x) - h; d -= 2 * Math.PI * Math.round(d / 2 / Math.PI); const H = h + d * k, D = C + (T - C) * k * 0.35; return lab2lin([L, D * Math.cos(H), D * Math.sin(H)]) }
/** A whole bit led to a hue: what lay between two hues in it stays between them, closer. */
export function toned(b, to, k = 0.75, S2 = 11) { const T = lin2lab(hex(to)), C = Float32Array.from(b.C), last = [-1, 0, 0], out = [0, 0, 0]; for (let i = 0; i < C.length; i += S2) for (const o of [0, 4]) { const j = i + o; if (o === 4 && !C[i + 7]) continue; if (C[j] !== last[0] || C[j + 1] !== last[1] || C[j + 2] !== last[2]) { last[0] = C[j]; last[1] = C[j + 1]; last[2] = C[j + 2]; const q = lead(last, T, k); out[0] = q[0]; out[1] = q[1]; out[2] = q[2] } C[j] = clamp(out[0]); C[j + 1] = clamp(out[1]); C[j + 2] = clamp(out[2]) } return { ...b, C } }
