// Fine surfaces: the switch, its strength, and what each part of the plant wears. Registered by one line in studio/panels.js.
import { SURFACE_NAMES, suitOf, SURFACES } from '../../src/index.js'
import { chips, heading, note, slider, toggle } from '../controls.js'

const PARTS = [['stem', 'Stem'], ['leaf', 'Leaves'], ['flower', 'Flowers'], ['fruit', 'Fruit']], WORDS = { livingmetal: 'metal', waxbloom: 'wax', barklight: 'lit bark', labyrinth: 'maze', reticulate: 'comb', papillae: 'bumps', sparkice: 'spark ice', circuit: 'sap lines', druse: 'crystals', shingle: 'scales', weave: 'woven' }
let part = 'stem'
export function build(host, api) {
  const G = api.genome(), now = suitOf(G), own = G.surface && typeof G.surface === 'object' ? G.surface : {}, wear = (o, draft) => api.change({ surface: { ...own, ...o } }, { draft })
  host.replaceChildren(toggle('Fine surfaces', 'Relief you can feel, and light in the skin', !!now, on => api.change({ surface: on ? { strength: 1 } : undefined })),
    ...(now ? [slider('Strength', { min: 0.05, max: 1.5, value: now.strength, reset: 1, key: 'surface', set: (v, draft) => wear({ strength: v }, draft) }),
      heading('What it wears'), chips('Part', PARTS, part, p => { part = p; build(host, api) }), chips('Surface', [['', 'Its own'], ...SURFACE_NAMES.map(n => [n, WORDS[n] ?? n, SURFACES[n].about])], typeof own[part] === 'string' ? own[part] : '', n => wear({ [part]: n || undefined })), note(SURFACES[now[part]]?.about ?? '')] : [note('Off costs nothing: the plant is drawn as before.')]))
}
