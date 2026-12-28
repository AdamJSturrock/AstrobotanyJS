// The slices themselves, in words: which thing, across which of its sides, and where the knife went. So little that it fits in a link, and enough to
// grow the very same slices anywhere: the knife's page writes it, the kitchen reads it. No three.js, no plants.
//   a tale: { item: 'honeytap/fruit/101', axis: 'x' | 'y' | 'z', at: [first cut, second, ...] metres of the item, outermost first, curl? }
const { round, max, min } = Math, AXES = 'xyz'
/** How a thing of this size lies on the board: the item's directions that become the board's x (its length, crown towards the knife), y (up) and z. e: its width, height, depth. */
export function lieOf(e) { return e[1] > max(e[0], e[2]) * 1.3 ? { x: [0, 1, 0], y: [-1, 0, 0], z: [0, 0, 1] } : e[2] > e[0] * 1.15 ? { x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] } : { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] } }
/** The board's frame for a tale, as lieOf() had it. */
export const lieAlong = axis => axis === 'y' ? { x: [0, 1, 0], y: [-1, 0, 0], z: [0, 0, 1] } : axis === 'z' ? { x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] } : { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
/** The planes that hold the i-th slice of a tale, for growItem(). The first one is the end of the thing. */
export function planesOf({ axis, at }, i) { const n = lieAlong(axis).x, back = n.map(v => -v || 0); return i ? [[...n, at[i]], [...back, -at[i - 1]]] : [[...n, at[0]]] }
/** The cut part of a link: 'y.2134.1982', in hundredths of a millimetre, with '.c' if they rolled up. */
export const cutText = ({ axis, at, curl }) => `${axis}.${at.map(v => round(v * 1e5)).join('.')}${curl ? '.c' : ''}`
/** And back, or null if it is not one. At most 14 slices. */
export function readCut(item, text) { const [axis, ...rest] = String(text ?? '').split('.'), curl = rest.at(-1) === 'c'; if (curl) rest.pop(); const at = rest.map(v => +v / 1e5); if (!AXES.includes(axis) || axis.length !== 1 || !at.length || at.length > 14 || !at.every((v, i) => rest[i] !== '' && Number.isFinite(v) && (!i || v < at[i - 1]))) return null; return { item, axis, at, ...(curl ? { curl: true } : {}) } }
/** How even a hand was, 0..100, from the thicknesses it chose, or null for fewer than three. 100: all alike; half as thick again counts for nothing. */
export function evenness(t) { if (t.length < 3) return null; const m = t.reduce((a, b) => a + b) / t.length, off = Math.sqrt(t.reduce((s, v) => s + (v / m - 1) ** 2, 0) / t.length); return round(100 * max(0, 1 - off * 2)) }
