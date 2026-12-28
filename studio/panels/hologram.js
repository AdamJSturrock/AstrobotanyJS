// The Hologram panel: 24 looks as tiles, a colour, a strength, and Materialise. Built for the panels of team/studio (studio/panels.js,
// controls.js). Nothing of it, nor of src/three/holo.js, is fetched before the panel is first opened. The line for studio/panels.js:
//   addPanel({ id: 'hologram', group: 'look', title: 'Hologram', about: 'Drawn as light, in 24 ways', keywords: 'hologram projection x-ray xray wireframe blueprint ghost voxel scan gold glass sticker neon light', build: from(() => import('./panels/hologram.js')) })
import { HOLO_LOOKS, hologram, holoOf, materialise, setHologram, tuneHologram } from '../../src/three/holo.js'
import { growing } from '../load.js'
import { action, chips, choices, note, slider } from '../controls.js'

const COLOURS = [['', 'Its own'], ['plant', 'The plant’s'], ['#ff5d73', 'Red'], ['#ffb03b', 'Amber'], ['#6ff28e', 'Green'], ['#58c8ff', 'Blue'], ['#b08bff', 'Violet']], bright = { Studio: 0.75, Reef: 0.5, Dusk: 0.4 }
/** What is on, kept while plants come and go. */
const on = { look: null, color: '', strength: 1 }; let stage = null, mesh = null
const wear = seconds => {
  if (!stage?.plant) return; const p = stage.plant, look = on.look, put = () => { if (stage.plant === p && on.look === look) setHologram(p, look, { ...(on.color && { color: on.color }), strength: on.strength, seconds, from: seconds ? 'real' : 'nothing' }) }
  try { put() } catch { growing(put).catch(e => console.warn('This look did not come', e)) } // `twins` grows the plant's sister, and on the site the code that grows is fetched first
}
/** The next plant that takes the floor comes in the same look. */
const follow = api => {
  hologram.day.value = api.world?.() ? 0.5 : bright[api.scene?.()] ?? 0; if (stage === api.stage) return; stage = api.stage; const show = stage.show
  stage.show = (m, ...more) => { const r = show(m, ...more); if (on.look && m !== mesh) { mesh = m; wear(0) } return r }
}
export function build(host, api) {
  follow(api); const redo = () => build(host, api), genome = api.genome?.(), pick = look => { on.look = look || null; mesh = stage.plant; wear(on.look ? 1.8 : 0); redo() }
  const l = HOLO_LOOKS.find(k => k.id === on.look), suits = genome && holoOf(genome).look
  host.replaceChildren(
    action('light', on.look ? 'Switch it off' : 'Suit it to this plant', on.look ? 'Back to the plant itself' : HOLO_LOOKS.find(k => k.id === suits)?.about ?? '', () => pick(on.look ? null : suits)),
    choices('Looks', HOLO_LOOKS.map(k => ({ id: k.id, title: k.name, about: k.about, swatch: `url(studio/holo/${k.id}.webp) center / cover` })), on.look, id => pick(id === on.look ? null : id)))
  if (!l) return
  host.append(note(l.about + '.'), action('play', 'Materialise', 'Watch it come in again', () => materialise(stage.plant, 2.6)),
    chips('Colour', COLOURS, on.color, c => { on.color = c; wear(0); redo() }), slider('Strength', { min: 0.1, max: 1.5, value: on.strength, reset: 1, about: 'How bright and how solid', set: v => { on.strength = v; tuneHologram(stage.plant, { strength: v }) } }))
}
