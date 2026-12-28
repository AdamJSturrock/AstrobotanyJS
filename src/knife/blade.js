// What happens between a slow blade and a matter, in plain numbers: it presses, the skin dents, it gives, the edge sinks, sticks, slips, and
// comes out below. No drawing and no sound here, but every sound and every crumb starts as one of its events. Same presses, same answer.
const { min, max, exp, abs } = Math
/** How a matter answers unless it says otherwise. Lengths are shares of its height. */
export const ANSWER = {
  dent: 0.06, // how far the skin goes down before it gives
  keep: 0.25, // how much of the dent stays
  drag: 0.5, // 0 butter .. 1 tar: the fastest the edge can sink
  slip: 0, // brittle things hold and then let go by this much at once
  layers: 0, // so many floors, each one a small resistance
  lean: 0.5, // how far the slice bends away, radians at full depth
  curl: 0, // above 0: it rolls up, this wide
  spring: 0, damp: 3, // how it wobbles: strength and how soon it is over
  heal: 0, // 0 never .. 1 closes at once behind the blade
}
/**
 * createBlade(answer, { high }) -> b. b.press(y): where the hand wants the edge, in metres over the board; null lets go. b.step(dt) -> events.
 * b: y the edge, depth 0..1, dent (metres, now), force 0..1 how hard it is pressed, speed, wobble [x, y] and healed 0..1. b.next(high) starts the next slice, there so high. b.wait: true keeps the edge
 * just off the thing, while the next slice is still being cut. b.quick: 0..1, how fast the hand moves.
 * events: { type: 'touch' | 'give' | 'slip' | 'layer' | 'grain' | 'through' | 'lift', force 0..1, at: height }
 */
export function createBlade(answer = {}, { high = 1, above = 0.35 } = {}) {
  const a = { ...ANSWER, ...answer }; let hand = null, held = 0, last = 0, floor = 0, was = null
  const b = {
    answer: a, high, y: high * (1 + above), wait: false, quick: 0, depth: 0, dent: 0, force: 0, speed: 0, state: 'above', wobble: [0, 0], swing: [0, 0], healed: 0, open: 0, age: 0,
    press(y) { hand = y === null ? null : max(-0.02 * b.high, y) }, get hand() { return hand },
    next(to = b.high) { b.high = to; b.state = 'above'; b.depth = b.dent = b.force = b.healed = b.open = b.age = 0; held = last = floor = 0 },
    step(dt) {
      const out = [], say = (type, force = 0.5) => out.push({ type, force: min(1, force), at: b.y }), before = b.y; dt = min(dt, 0.05); b.age += dt; const high = b.high, rest = high * (1 + above)
      // A quick hand weighs more than a slow one: it dents less, sinks harder and is heard.
      b.quick += ((hand !== null && was !== null ? min(1, max(0, (was - hand) / max(dt, 1e-4)) / (1.9 * high)) : 0) - b.quick) * (1 - exp(-dt * 10)); was = hand; const heavy = 1 + 0.7 * b.quick
      if (b.state === 'above' || b.state === 'out') {
        const to = b.state === 'out' || hand === null ? rest : b.wait ? max(hand, high * 1.05) : hand; b.y += (to - b.y) * (1 - exp(-dt * (b.state === 'out' ? 5 : 14))); if (b.state === 'out' && b.y > high * 1.12) { say('lift', 0.2); b.state = 'done' }
        if (b.state === 'above' && !b.wait && b.y <= high) { b.y = high; b.state = 'dent'; say('touch', 0.3) }
      } else if (b.state === 'dent') {
        // Pressed, not yet cut: the skin goes down with the edge until it has had enough.
        const deep = a.dent * high * (1 - 0.35 * b.quick), want = hand === null ? 0 : max(0, high - hand); b.force = min(1, want / (deep * 1.8 + 0.02)); b.dent += (min(want, deep * 1.02) - b.dent) * (1 - exp(-dt * 9 * heavy)); b.y = high - b.dent
        if (hand === null && b.dent < 0.004) { b.state = 'above'; b.dent = 0 } if (b.dent >= deep * 0.97 && want > deep) { b.state = 'in'; say('give', 0.35 + a.dent * 3 + 0.4 * b.quick); b.swing[1] += 1.6 * a.spring; b.swing[0] += 0.8 * a.spring }
      } else if (b.state === 'in') {
        const want = hand === null ? b.y : hand, gap = max(0, b.y - want); b.force = min(1, gap / (0.16 * high) * heavy); let v = 0
        if (a.slip) { held += gap > 0 ? dt * (0.6 + b.force * 3) : 0; b.y -= min(gap, dt * high * 0.05 * b.force); if (gap > a.slip * high * 0.5 && held > 0.16 + 0.24 * a.drag) { const d = min(gap, a.slip * high * (0.5 + b.force * 0.8)); b.y -= d; held = 0; say('slip', 0.35 + d / high * 4); b.swing[0] += d / high * 6 * (0.2 + a.spring) } } else { v = min(gap / max(dt, 1e-4), high * (2.6 - 2.35 * a.drag) * (0.12 + b.force)); b.y -= v * dt }
        if (a.layers) { const f = Math.floor((1 - b.y / high) * a.layers); if (f > floor) { floor = f; say('layer', 0.3 + 0.4 * b.force) } }
        if ((last += abs(before - b.y)) > 0.03 * high) { last = 0; say('grain', b.force) }
        b.dent += (a.dent * high * a.keep * b.force - b.dent) * (1 - exp(-dt * 7)); b.swing[0] += (before - b.y) * 5 * a.spring; if (b.y <= 0.006 * high) { b.y = 0; b.state = 'cut'; b.dent = 0; say('through', 0.55 + 0.45 * b.quick); b.swing[0] += 1.5 * a.spring }
      } else if (b.state === 'cut' && b.age > 0) { b.y = 0; b.force = 0; held += dt; if (hand === null || hand > high * 0.25 || held > 0.5) { b.state = 'out' } }
      b.depth = b.state === 'above' ? 0 : b.state === 'cut' || b.state === 'out' || b.state === 'done' ? 1 : min(1, max(0, 1 - b.y / high)); b.speed = (before - b.y) / max(dt, 1e-4)
      // The slice leans away as it is freed; what heals closes again above the edge.
      const lean = b.state === 'in' ? b.depth : b.depth === 1 && b.state !== 'dent' ? 1 : 0; b.open += (lean - b.open) * (1 - exp(-dt * 7)); if (a.heal && b.state === 'in') b.healed = min(1, b.healed + dt * a.heal * 0.5)
      // Two springs: to and fro, and up and down.
      if (a.spring) for (let i = 0; i < 2; i++) { const n = 4, h = dt / n; for (let k = 0; k < n; k++) { b.swing[i] += (-(120 + 90 * i) * b.wobble[i] - a.damp * b.swing[i]) * h; b.wobble[i] += b.swing[i] * h } }
      return out
    },
  }; return b
}
/** Where a point of the slice (side 1) or of the loaf (side -1) is while the edge stands at y: the same sum the shader does. at: [x, y, z] in the loaf, cut: the plane's x. */
export function bendPoint([x, y, z], { cut, y: edge, lean, stiff = 0.5, high, side = 1 }) { const s = max(0, y - edge), t = lean * ((1 - stiff) * s / high + stiff * (1 - exp(-s / (0.08 * high)))), d = x - cut; if (s <= 0 || abs(t) < 1e-5) return [x, y, z]; const c = Math.cos(t), n = Math.sin(t), m = t / 2; return [cut + s * Math.sin(m) * side + d * c, edge + s * Math.cos(m) - d * n * side, z] }
