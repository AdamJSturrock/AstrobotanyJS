// What a hologram puts in a file. Loaded with the exporters (src/three/export.js), not with the page: baking is of no use before.
import { hook } from '../pipeline/carry.js'
import { bakeHologram, holoKit } from './bake.js'
import { holoOf } from './looks.js'

const lookFor = (d, look) => look ?? d.hologram?.look ?? holoOf(d.genome).look
hook('hologram', {
  mesh: (d, { look, color = null, strength } = {}) => d.hologram ? d : bakeHologram(d, lookFor(d, look), { color, strength }),
  data: (d, _place, { look }) => d.hologram ?? { look: lookFor(d, look) },
  files: (d, { look, color = null, stem }) => holoKit(lookFor(d, look), { color, height: d.height }).map(f => ({ ...f, name: `${stem}_${f.name}` })),
})
