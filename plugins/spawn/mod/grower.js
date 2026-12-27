// Asks the worker for each species' numbers and meshes, and keeps one row of numbers per species for the shader.
// Adapted from ProcThreeTree's plugins/spawn/mod/grower.js (MIT, Copyright (c) 2026 SamG-Coder and contributors; see THIRD_PARTY.md).
import { glow } from "./settings.js";
export const ROW = 32, ROWS = 256;
// How many different species, forms, colours and seeds the menu lets a world hold. Each is a mesh of its own at five distances.
export const KINDS = pointer.touch ? 48 : 96;
// Row 0: which way the wind blows (x, z), how hard, how bright the plants' light is. A plant's row is written by rowOf() in generator.js.
export const styles = new Float32Array(ROWS * ROW);
styles.set([.8, .6, 1, glow]);
const kinds = new Map(); // key -> { row, height, trunk, used }
const shapes = new Map(); // key -> [packed level 1, 2, ...], the last few the worker sent whole
const free = Array.from({ length: ROWS - 1 }, (_, i) => ROWS - 1 - i);
const waiting = [], asked = new Map(), failed = new Set();
let worker = null, busy = null, gpuReady = false;
export const keyOf = (f) => f.model + "|" + f.variant + "|" + f.colour + "|" + f.seed;
export const crowded = (key) => !kinds.get(key)?.placed && [...kinds.values()].filter((k) => k.placed).length >= KINDS;
export const growing = () => waiting.length + (busy ? 1 : 0);
export const broken = (key) => failed.has(key);
function arrived({ data: made }) {
  const whole = asked.get(made.key); busy = null; asked.delete(made.key);
  if (made.error) { failed.add(made.key); console.warn("Astrobotany: " + made.error); return next(); }
  if (!kinds.has(made.key)) {
    if (!free.length) { failed.add(made.key); console.warn(`Astrobotany: this place holds more than ${ROWS - 1} different plants. The newest stay unseen.`); return next(); }
    const row = free.pop();
    styles.set(made.row, ROW * row);
    if (gpuReady) gpu.writeBuffer(styles, ROW * row, ROW);
    kinds.set(made.key, { row, height: made.height, trunk: made.trunk, used: 0, placed: false });
  }
  if (made.levels) { shapes.delete(made.key); shapes.set(made.key, made.levels); if (shapes.size > 6) shapes.delete(shapes.keys().next().value); }
  // Asked for its meshes while only its numbers were on the way: ask again.
  if (whole && !made.levels) { asked.set(made.key, true); waiting.unshift(made.key); }
  next();
}
function next() {
  if (busy || !waiting.length) return;
  busy = waiting.shift();
  if (!worker) { worker = new Worker("mods/astrobotany/worker.js"); worker.onmessage = arrived; worker.onerror = (e) => { console.warn("Astrobotany worker: " + e.message); if (busy) { failed.add(busy); asked.delete(busy); } busy = null; next(); }; }
  const [model, variant, colour, seed] = busy.split("|").map(Number);
  worker.postMessage({ key: busy, model, variant, colour, seed, whole: asked.get(busy), phone: !!pointer.touch });
}
on("gpu", () => { gpuReady = true; gpu.writeBuffer(styles); });
// want: the numbers for a plant, or null while they are worked out. whole: its meshes too, ahead of the others, for what the player is choosing.
export function want(key, whole = false) {
  const is = kinds.get(key);
  if (failed.has(key) || (is && (!whole || shapes.has(key)))) return is ?? null;
  if (!asked.has(key)) { asked.set(key, whole); if (whole) waiting.unshift(key); else waiting.push(key); next(); }
  else if (whole && !asked.get(key)) { asked.set(key, true); const i = waiting.indexOf(key); if (i > 0) { waiting.splice(i, 1); waiting.unshift(key); } }
  return is ?? null;
}
export const kindOf = (f) => kinds.get(keyOf(f)) ?? null;
// A mesh the worker has already made, or undefined.
export const made = (key, level) => shapes.get(key)?.[level - 1];
// tidy: lets go of what no plant has worn for a while. live: key -> whether a placed plant wears it, not only the one in hand.
export function tidy(live) {
  for (const [key, k] of kinds) { if (live.has(key)) { k.used = 0; k.placed = live.get(key); } else { k.placed = false; if (++k.used > 20) { free.push(k.row); kinds.delete(key); } } }
}
export function mark(key) { const k = kinds.get(key); if (k) k.placed = true; }
let breeze = "";
export function wind(x, z, force) {
  const is = x + "," + z + "," + force; if (is === breeze) return; breeze = is;
  styles.set([x, z, force, glow], 0); if (gpuReady) gpu.writeBuffer(styles, 0, 4);
}
