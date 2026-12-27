// Elements you can hold: hero pieces of alien matter, and one specimen of every element of the table (src/elements/).
// Any of them can be made of any element or mix: give the genome `infused` (see infuse() in src/elements/infuse.js).
// late: a bare seed or a world's own draw never lands on these (see registry.js).
import { defineFamily } from './registry.js'
import { paint } from '../core/palette.js'
import { toHex } from '../core/color.js'
import { matterFrom } from '../elements/matter.js'
import { elementOf, ELEMENTS } from '../elements/table.js'
import { kit, unit } from '../parts/element-kit.js'
import { sow } from '../parts/element-motifs.js'
import { SAMPLES } from '../parts/element-samples.js'

export const ELEMENT_TAGS = {}
const STILL = Object.fromEntries(['breath', 'beat', 'throb', 'restless', 'wave', 'shy', 'coil', 'shut', 'sink', 'bristle', 'whole', 'veins', 'molten', 'frost', 'crystal', 'iridescence', 'bubbly', 'wet', 'fruit', 'dots'].map(k => [k, [0, 0]]))
const piece = ({ id, tags = ['mineral-crystals'], genes = {}, light = {}, ...rest }) => { ELEMENT_TAGS[id] = tags; return defineFamily({ id, habitat: 'stone', late: true, poster: 101, form: { single: 1 }, skins: { plain: 1 }, releases: [], ownElement: true, genes: { ...STILL, run: [0.3, 0.7], ring: [0, 0.3], spark: [0, 0.4], signal: [0.12, 0.4], train: [1, 3], sharp: [0, 0.5], tempo: [0.12, 0.3], ...light, ...genes }, ...rest }) }

/** The matter a specimen is made of: what its genome was infused with, or `own`. Its colours become the plant's palette. */
function madeOf(ctx, own) { const M = ctx.genome.infused ? matterFrom(ctx.genome.infused) : own; Object.assign(ctx.pal, paint(M.palette)); return M }
/** Matter in the plant's own palette, for a piece nobody has infused. */
export function ownMatter(ctx, { gloss = 0.9, metal = 0, clarity = 0, pearl = 0.1, soft = 0.2, structure = 'plain', lit = 0.6, deep = 'base', body = 'top', second = 'disc', accent = 'rim' } = {}) {
  const p = ctx.pal, h = k => toHex(p[k]), r = ctx.fork('own').rng
  return { name: '', color: { deep: h(deep), body: h(body), second: h(second), accent: h(accent), glow: h('glow'), glow2: h('glow2') }, surface: { gloss, metal, clarity, pearl, soft }, structure: { kind: structure, scale: r.range(0.8, 1.2), contrast: 0.8, turn: r.range(0, 6.28), share: 0.35, lit }, light: { amount: lit }, habit: 'quartz', palette: Object.fromEntries(['base', 'stem', 'top', 'disc', 'throat', 'rim', 'tip', 'thread', 'glow', 'glow2'].map(k => [k, h(k)])) }
}

piece({ id: 'elsample', name: 'Element samples', echo: 'the element cabinet of a museum', height: [0.3, 1.2], nouns: ['sample', 'element', 'specimen'], tags: ['mineral-crystals', 'polyhedra-solids'], genes: { hyper: [0.4, 0.4, 0.4, 'Turn through 4D', 'move'] },
  about: 'One piece of one element of the alien periodic table, in the shape it takes when nobody is looking. The seed picks which of the ninety-six. Mix in a second element, and it grows on the first.',
  build(ctx, m) {
    const M = madeOf(ctx, matterFrom(ELEMENTS[(((ctx.genome.seed | 0) - 1) % 96 + 96) % 96].symbol)), [[first], ...more] = M.recipe.mix
    unit(ctx, m, () => { SAMPLES[first](kit(ctx, m, M)); for (const [s, share] of more) sow(ctx, m, { ...matterFrom(s), habit: M.habit }, elementOf(s), Math.round(5 + share * 38), 0.05 + share * 0.07) })
  } })
