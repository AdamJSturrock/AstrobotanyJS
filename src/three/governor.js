// Keeps a page smooth on whatever it runs on: it watches how long frames really take, gives up quality a step at a time when they take too long, and
// carefully asks for it back. Plain rules without three.js, so they can be tested with made-up times; at the end, a line of numbers and what to do when the graphics card goes away.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))

/**
 * What to give up, in this order: pixels (of each side), then shadows, moss and turf, plants (how many triangles) and reach (how far they stand), the fine touches of the
 * ground, and what is laid over the finished picture. All 0..1. world.tune(step) and gorge.tune(step) take one; a game of yours may have steps with any keys it likes.
 */
export const GOVERNOR_STEPS = [
  { name: 'full', pixels: 1, shadows: 1, moss: 1, turf: 1, plants: 1, reach: 1, ground: 1, effects: 1, post: 1 },
  { name: 'fine', pixels: 0.86, shadows: 1, moss: 1, turf: 1, plants: 1, reach: 1, ground: 1, effects: 1, post: 1 },
  { name: 'good', pixels: 0.74, shadows: 0.5, moss: 1, turf: 1, plants: 1, reach: 1, ground: 1, effects: 1, post: 1 },
  { name: 'light', pixels: 0.7, shadows: 0.5, moss: 0.7, turf: 0.65, plants: 0.75, reach: 0.9, ground: 1, effects: 1, post: 1 },
  { name: 'lighter', pixels: 0.62, shadows: 0.25, moss: 0.5, turf: 0.45, plants: 0.55, reach: 0.78, ground: 0.4, effects: 0.5, post: 0 },
  { name: 'least', pixels: 0.54, shadows: 0, moss: 0.35, turf: 0.25, plants: 0.38, reach: 0.62, ground: 0, effects: 0, post: 0 },
]

/**
 * Steps with more pixels than `full` on top, for a screen that has them and a machine that holds the rate with ease: 1.33, 1.67 and 2 times as many along each side. ratio: the pixel ratio
 * of `full`; screen: the screen's own (devicePixelRatio), which is never passed. -> { steps, full }: full is the number of the step without extra.
 */
export function sharperSteps(ratio, screen, steps = GOVERNOR_STEPS) {
  const room = screen / ratio, more = [['native', 2], ['sharper', 1.67], ['sharp', 1.33]].filter(([, k], i, a) => room > (a[i + 1]?.[1] ?? 1) + 0.04).map(([name, k]) => ({ ...steps[0], name, pixels: +Math.min(k, room).toFixed(3) })); return { steps: [...more, ...steps], full: more.length }
}

/**
 * createGovernor({ steps, target, start, apply }) -> governor. Call governor.frame() first thing in every frame, before you draw: when it changes the step it calls
 * apply(step, number, before) there and then, so a canvas that changes size is drawn again in the same frame and never flashes.
 *   steps: best first. target: frames a second to hold, 50. start: the step to begin on. apply: puts a step into force; called once at the start too.
 *   Seconds: warm (3) not judged after the start; look (2) how much it judges by; settle (1) not judged after a change; climb (10) of ease before it tries a better
 *   step, half that as long as nothing has been too much yet; trial (8) that step has to prove itself; bar (60) a step that was too much is left alone, twice as long each time, up to most (900).
 * A frame that takes longer than `gap` ms (400) is a tab that was away or a shader being made, and is passed over, unless three come in a row.
 */
export function createGovernor({ steps = GOVERNOR_STEPS, target = 50, start = 0, apply = null, warm = 3, look = 2, settle = 1, climb = 10, trial = 8, bar = 60, most = 900, gap = 400 } = {}) {
  if (!Array.isArray(steps) || !steps.length) throw new RangeError('A governor needs at least one step.'); if (!(target > 0)) throw new RangeError(`A governor needs a target in frames a second, not ${target}.`)
  const lowest = steps.length - 1, goal = 1000 / target * 1.12, heard = [], barred = steps.map(() => 0), falls = steps.map(() => 0)
  let at = clamp(Math.round(start) || 0, 0, lowest), limit = goal, now = null, times = [], shown = [], quiet = null, since = 0, calm = 0, trying = 0, checked = 0, gaps = 0, median = 0, worst = 0, held = null, hushed = 0, asked = -1e9, losses = 0, changes = 0, capped = false
  const clear = () => { times = []; calm = now }, middle = (a, k) => a[Math.min(a.length - 1, Math.floor(a.length * k))]
  function go(to, why) { const from = at; at = clamp(to, 0, lowest); since = now ?? 0; clear(); quiet = Math.max(quiet ?? 0, since + settle * 1000); if (from === at && why !== 'start') return; if (why !== 'start') changes++; apply?.(steps[at], at, steps[from]); for (const f of heard) f({ step: steps[at], index: at, from, why }) }
  function down() {
    if (at === lowest) {
      // A screen that is held at thirty (a phone saving its battery) gives thirty whatever is drawn. Then thirty is the goal, and the better picture is free.
      if (!capped && Math.abs(median - 1000 / 30) < 1 && worst < 37 && limit < 38) { capped = true; limit = 38; barred.fill(0); clear() } return
    }
    const much = median / limit, by = much > 2.6 ? 3 : much > 1.7 ? 2 : 1, to = Math.min(lowest, at + by), long = now - since > 120000
    for (let i = at; i < to; i++) { falls[i] = (long ? 0 : falls[i]) + 1; barred[i] = now + Math.min(most, bar * (trying ? 2 : 1) * 2 ** (falls[i] - 1)) * 1000 } trying = 0; go(to, 'slow')
  }
  function judge() {
    const s = times.map(q => q[1]).sort((a, b) => a - b); median = middle(s, 0.5); worst = middle(s, 0.95); const share = k => s.filter(x => x > limit * k).length / s.length
    if (median > limit || share(2) > 0.2) return down()
    if (share(1.6) > 0.08) { calm = now; return } // it stutters: no reason to give anything up, nor to ask for more
    if (capped && median < goal && now - calm > climb * 1000) { capped = false; limit = goal }
    if (trying && now > trying) trying = 0
    // A step on trial must do more than just hold: a machine at its limit stutters first.
    if (trying && now - since > 3000 && (share(1.35) > 0.12 || median > goal * 0.94 && !capped)) return down()
    if (at > 0 && !trying && now - calm >= climb * (falls.some(Boolean) ? 1 : 0.5) * 1000 && now >= barred[at - 1]) { trying = now + (settle + trial) * 1000; go(at - 1, 'ease') }
  }
  const api = {
    steps, target,
    /** t: milliseconds, performance.now() if left out. */
    frame(t = performance.now()) {
      if (now === null) { now = since = calm = t; quiet = t + warm * 1000; go(at, 'start'); quiet = t + warm * 1000; return api }
      const took = t - now; now = t; if (!(took > 0)) return api
      shown.push([t, took]); while (shown.length > 2 && t - shown[0][0] > 1000) shown.shift()
      if (took > gap && ++gaps < 3) { clear(); quiet = Math.max(quiet, t + settle * 500); return api } if (took <= gap) gaps = 0
      if (held !== null || t < quiet) { calm = t; return api }
      times.push([t, took]); while (times.length > 4 && t - times[0][0] > look * 1000) times.shift() // four frames at least, or a page at one a second would never be judged
      if (times.length > 2 && t - times[0][0] > look * 800 && t - checked > 250) { checked = t; judge() } return api
    },
    /** Do not judge the next seconds: something is being made. It may be said every frame, but after 25 seconds of it the frames count again. */
    hush(seconds = 1) { if (now === null) return api; if (now - asked > 1500) hushed = now; asked = now; if (now - hushed < 25000) quiet = Math.max(quiet, now + seconds * 1000); return api },
    /** Stay on one step, for a picture or because somebody asked for it; hold(null) lets go. */
    hold(step = at) { held = step === null ? null : clamp(Math.round(step), 0, lowest); if (held !== null) { now ??= 0; quiet ??= 0; trying = 0; go(held, 'held') } return api },
    /** The graphics card went away: begin again at the lowest step, and be slow to ask for more. */
    lost() { losses++; trying = 0; now ??= 0; for (let i = 0; i < lowest; i++) barred[i] = now + Math.min(most, bar * 3 * 2 ** (losses - 1)) * 1000; at = lowest; clear(); quiet = now + warm * 1000; apply?.(steps[at], at, steps[at]); for (const f of heard) f({ step: steps[at], index: at, from: at, why: 'lost' }); return api },
    /** Look afresh, after a new scene: what was too much for the last one may do for this one. */
    fresh() { barred.fill(0); falls.fill(0); trying = 0; if (now !== null) { clear(); quiet = now + warm * 1000 } return api },
    get index() { return at }, get step() { return steps[at] }, get median() { return median }, get worst() { return worst }, get losses() { return losses }, get changes() { return changes }, get trying() { return trying > 0 }, get capped() { return capped },
    /** Frames a second over the last one. */
    get fps() { let s = 0; for (const q of shown) s += q[1]; return s ? shown.length * 1000 / s : 0 },
    /** The longest frame of the last second, ms. */
    get longest() { return shown.reduce((m, q) => Math.max(m, q[1]), 0) },
    on(f) { heard.push(f); return api },
  }
  return api
}

/** Numbers that glide to where a step wants them, so a change is not seen: { value, to(step, now), glide(dt) -> whether anything moved }. */
export function createTuning(keys, seconds = 1.5) {
  const value = Object.fromEntries(keys.map(k => [k, 1])), goal = { ...value }
  return { value, goal, to(step, now = false) { for (const k of keys) if (Number.isFinite(step?.[k])) { goal[k] = clamp(step[k], 0, 1); if (now) value[k] = goal[k] } }, glide(dt) { let moved = false; for (const k of keys) { const d = goal[k] - value[k]; if (d) { moved = true; value[k] = Math.abs(d) <= dt / seconds ? goal[k] : value[k] + Math.sign(d) * dt / seconds } } return moved } }
}

/** The numbers worth sending when something is slow, in one line. */
export function governorLine(governor, renderer = null) {
  const n = governor, i = renderer?.info, c = renderer?.domElement, count = x => x >= 1e6 ? `${(x / 1e6).toFixed(2)}M` : `${Math.round(x / 1000)}k`, out = [`${Math.round(n.fps)} fps, longest ${Math.round(n.longest)} ms`, `step ${n.index + 1}/${n.steps.length}${n.step.name ? ' ' + n.step.name : ''}${n.trying ? ' (trying)' : ''}${n.capped ? ' (screen at 30)' : ''}`]
  if (i) out.push(`${count(i.render.triangles)} triangles`, `${i.render.drawCalls} draws`, `${Math.round((i.memory.texturesSize ?? 0) / 1e6)} MB textures`); if (c) out.push(`${c.width}x${c.height} ${renderer.backend?.isWebGPUBackend ? 'WebGPU' : 'WebGL2'}`); if (n.losses) out.push(`graphics lost ${n.losses}x`); return out.join(' · ')
}
/** The same line, small, along the foot of the page. Call the answer once a frame. How tall it is stands in the page's --stats, so what lies at the foot can move up: bottom: calc(12px + var(--stats, 0px)). */
export function showStats(governor, renderer) {
  const p = document.createElement('p'); p.id = 'stats'; p.style.cssText = 'position:fixed;left:0;right:0;bottom:0;margin:0;padding:2px 6px calc(2px + env(safe-area-inset-bottom));font:10px/1.3 system-ui,sans-serif;color:#fff;background:#000a;text-align:center;pointer-events:none;z-index:99'; document.body.append(p); let next = 0
  return Object.assign((from = renderer) => { const t = performance.now(); if (t < next) return; next = t + 500; p.textContent = governorLine(governor, from); document.documentElement.style.setProperty('--stats', `${p.offsetHeight}px`) }, { element: p })
}

/**
 * What to do when the graphics card is taken away (a phone short of memory, a driver that fell over): surviveLoss(renderer, { governor, rebuild, say }).
 * rebuild(info) makes a new canvas, renderer and scene; it is called when the page can be seen again, with the governor at its lowest step, and answers the new renderer, which is watched in turn.
 * say(text) tells the visitor. The third loss within two minutes is the last: then it only says so.
 */
export function surviveLoss(renderer, { governor = null, rebuild, say = () => {} }) {
  const when = []; let busy = false
  const seen = () => typeof document === 'undefined' || !document.hidden ? Promise.resolve() : new Promise(r => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r() } }; document.addEventListener('visibilitychange', f) })
  const lost = async info => {
    if (busy) return; busy = true; console.warn(`The graphics card was lost (${info?.api ?? 'unknown'}: ${info?.message ?? 'no reason given'}).`); const t = performance.now(); when.push(t); try { governor?.lost() } catch (e) { console.warn(e) } // its canvas is dead already
    if (when.filter(x => t - x < 120000).length > 2) { say('The graphics card keeps stopping. Close other tabs and reload the page.', true); return }
    say('The graphics card stopped. Starting again with a lighter picture…', false); await seen(); await new Promise(r => setTimeout(r, 400))
    try { const next = await rebuild(info); if (next) watch(next); busy = false; say('Started again with a lighter picture, after the graphics card stopped.', false) } catch (e) { console.error(e); say('The graphics card did not come back. Reload the page to go on.', true) }
  }
  const watch = r => { r.onDeviceLost = lost }; watch(renderer); return { lost }
}
