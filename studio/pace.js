// Fits the Studio to the machine by what it measures, never by what the machine says it is: a device that keeps up is left at
// full quality, one that does not gives up sharpness, then shadow size, then mesh detail, in that order. No DOM here, so node tests it.
/** Each step down: share of the screen's own sharpness, shadow map size, and whether Auto grows Game plants instead of Hero ones. */
export const STEPS = [{ ratio: 1, shadow: 2048, game: false }, { ratio: 0.8, shadow: 2048, game: false }, { ratio: 0.66, shadow: 1024, game: false }, { ratio: 0.66, shadow: 1024, game: true }]
const SLOW = 40, FAST = 19 // milliseconds a frame: under 25 a second is slow, 50 and more is fast
const HEAVY = 1500 // milliseconds to grow a Hero plant that Auto will not ask for again and again
const FRAMES = 40, STEADY = 300, KEEP = 14 * 864e5
const median = a => [...a].sort((x, y) => x - y)[a.length >> 1]

/** store: { get(), set(text) }. onChange(pace) runs when the step or Auto's level changes. */
export function createPace({ store = { get: () => null, set() {} }, onChange = () => {}, now = Date.now } = {}) {
  let step = 0, heavy = false, climbed = 0, run = [], easy = 0; const grown = []
  try { const s = JSON.parse(store.get()); if (s && now() - s.at < KEEP) { step = Math.max(0, Math.min(STEPS.length - 1, s.step | 0)); heavy = !!s.heavy } } catch {}
  const changed = () => { try { store.set(JSON.stringify({ step, heavy, at: now() })) } catch {} onChange(pace) }
  const pace = {
    get step() { return step }, get look() { return STEPS[step] },
    /** The level Auto grows. */ get level() { return heavy || STEPS[step].game ? 'Game' : 'Hero' },
    /** Known to be a slow device: show a draft straight away, keep fewer plants. */ get light() { return heavy || step > 0 },
    /** One frame took dt ms. Leave out frames drawn while a plant grows, fades in or the page was hidden. */
    frame(dt) {
      if (!(dt > 0) || dt > 1500) { run.length = 0; easy = 0; return }
      run.push(dt); if (run.length < FRAMES) return
      const m = median(run); run = []
      if (m > SLOW) { easy = 0; if (step < STEPS.length - 1) { step++; changed() } }
      else if (m < FAST && step > 0 && climbed < 2) { easy += FRAMES; if (easy >= STEADY) { easy = 0; climbed++; step--; changed() } }
      else easy = 0
    },
    /** A plant took ms to grow at Hero or Game detail. A Game plant takes about half as long as a Hero one. */
    grew(ms, level) {
      if (level !== 'Hero' && level !== 'Game') return
      grown.push(level === 'Game' ? ms * 2 : ms); if (grown.length > 5) grown.shift(); if (grown.length < 3) return
      const m = median(grown), was = heavy; heavy = was ? m > HEAVY * 0.5 : m > HEAVY; if (heavy !== was) changed()
    },
    /** Start measuring afresh: another plant, scene or window. */ settle() { run = []; easy = 0 },
  }
  return pace
}
