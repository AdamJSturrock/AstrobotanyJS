// The parts the editor offers, by genome key: [title, registry, gene group]. No DOM here, so tools/thumbs.mjs reads the same
// table in node and draws a picture for every option under the very name the editor asks for.
import { SKINS } from '../src/index.js'
import { FORMS } from '../src/core/skeleton.js'
import { STEMS } from '../src/parts/stems.js'
import { COVERS } from '../src/parts/covers.js'
import { GROWTHS } from '../src/parts/growths.js'
import { ORGANS } from '../src/parts/organs.js'
import { ROOTS } from '../src/parts/roots.js'

export const PART = { form: ['Skeleton', FORMS, 'shape'], stem: ['Stem', STEMS, 'shape'], tip: ['Heads', ORGANS, 'tips'], cover: ['Covering', COVERS, 'cover'], growth: ['Second growth', GROWTHS, 'growth'], roots: ['Roots', ROOTS, 'roots'], skin: ['Markings', SKINS, 'colour'] }
/** File name, without .webp, of the picture of one option of one part, in studio/thumbs. */
export const partPic = (k, o) => `part-${k}-${o}`
