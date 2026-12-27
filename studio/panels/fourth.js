// The fourth dimension: turn any plant through a direction you cannot point in, or see only the slice of it that lies in our space. Off,
// the plant is as it grew and nothing of this is loaded. One line in studio/panels.js puts it in the Studio:
// addPanel({ id: 'fourth', group: 'look', title: 'Fourth dimension', about: 'Turn it through a direction you cannot point in', keywords: '4d 5d dimension tesseract hypercube hyper slice turn inside out impossible math', build: from(() => import('./panels/fourth.js')) })
import { chips, note, slider, toggle } from '../controls.js'
import { fourthIn, FOURTH } from '../../src/dim/warp.js'
import { setFourth } from '../../src/three/plant.js'

const DEG = Math.PI / 180, SAY = { turn: 'You see the shadow of a plant with four dimensions. Limbs shrink as they turn away from us, pass through each other, and come out on the other side.', slice: 'You see only what lies in our space. The rest of the plant is still there, off in a direction you cannot look.' }
export function build(host, api) {
  const d = api.mesh(), own = !!d?.body?.fourth, now = d && fourthIn(d), show = o => { const m = api.stage.plant; if (m) setFourth(m, o) }
  // While a finger is down only the picture turns; let go, and it is part of the plant, its link and its files.
  const set = (part, draft) => { const o = { ...(own ? {} : { amount: FOURTH.amount, bend: FOURTH.bend }), ...clean(api.genome().fourth), ...part }; show({ ...now, ...o }); if (!draft) { api.change({ fourth: o }); api.refresh?.() } }
  host.replaceChildren(toggle('Fourth dimension', own ? 'This one has a fourth dimension of its own' : 'Give this plant a direction you cannot point in', !!now, on => { if (on) { api.change({ fourth: own ? undefined : { amount: FOURTH.amount, bend: FOURTH.bend, speed: 0.35 } }) } else { show(null); api.change({ fourth: own ? false : undefined }) } api.refresh?.() }))
  if (!now) return
  const sliced = now.view === 'slice'
  host.append(chips('How you see it', [['turn', 'Turn', 'The whole plant, turning'], ['slice', 'Slice', 'Only what lies in our space']], now.view, view => set({ view })), note(SAY[now.view]),
    slider('Turned', { min: 0, max: 360, step: 1, unit: '°', value: Math.round(now.turn / DEG) % 361, reset: 0, set: (v, draft) => set({ turn: v * DEG, speed: draft ? 0 : now.speed }, draft) }),
    ...(sliced ? [slider('Where we cut it', { min: -1, max: 1, value: now.slice, reset: 0, about: 'At either end it is gone', set: (v, draft) => set({ slice: v, view: 'slice' }, draft) }), slider('Slice thickness', { min: 0.04, max: 0.5, value: now.thick, reset: FOURTH.thick, set: (v, draft) => set({ thick: v, T: 0 }, draft) })] : []),
    slider('Speed', { min: 0, max: 1.5, value: now.speed, reset: 0.35, about: 'How fast it keeps turning; 0 holds it still', set: (v, draft) => set({ speed: v }, draft) }),
    slider('Rest', { min: 0, max: 0.8, value: now.hold, reset: FOURTH.hold, about: 'How much of each turn it stays the plant that grew', set: (v, draft) => set({ hold: v }, draft) }),
    ...(own ? [] : [slider('Lean', { min: 0.05, max: 1, value: now.amount, reset: FOURTH.amount, about: 'How far its limbs reach into the fourth dimension', set: (v, draft) => draft || set({ amount: v }) }), slider('Curl', { min: 0, max: 1, value: now.bend, reset: FOURTH.bend, about: 'How tightly they wind through it', set: (v, draft) => draft || set({ bend: v }) })]),
    slider('Colour by depth', { min: 0, max: 1, value: now.tint, reset: FOURTH.tint, about: 'Far off in it cool and dim, near warm and bright', set: (v, draft) => set({ tint: v }, draft) }),
    chips('Which way it turns', [['drift', 'All ways', 'The direction wanders'], ['xw', 'Side to side'], ['zw', 'Front to back'], ['yw', 'Up and down']], now.plane, plane => set({ plane })))
}
const clean = f => f && typeof f === 'object' ? f : {}
