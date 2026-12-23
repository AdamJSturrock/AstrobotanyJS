// The plant each part is pictured on. tools/thumbs.mjs draws it, and tools/gallery.mjs links the picture to that same plant.
// A neutral host: a plain stock plant in a pale palette, bare unless the part being shown is what dresses it.
export const plain = { family: 'netwood', seed: 3, form: 'vase', stem: 'smooth', cover: 'bare', tip: 'none', growth: 'none', roots: 'none', skin: 'plain', palette: 'Pearl moth', hue: 0, height: 4, genes: { girth: 0.07, arms: 4, tiers: 2, flare: 0.5, lean: 0.1, wander: 0.3, coverDensity: 1, coverLength: 1.6, tendrils: 9, rootReach: 1.3, rootCount: 7, breath: 0, beat: 0 } }
// Each part on the host that shows it best: [genome changes, camera]. A part with no entry here stands on the plain host.
const HOST = {
  form: o => [{ form: o, genes: { girth: 0.05, tiers: o === 'fan' ? 1 : 2 } }, {}], // skeletons: the whole silhouette
  stem: o => [{ stem: o, form: 'vase', genes: { girth: 0.12, arms: 3, tiers: 1 } }, { target: [0.5, 0.4, 0.5], zoom: 1.8 }], // stems: close on the trunk
  cover: o => [{ cover: o, genes: { coverDensity: 1.2 } }, { zoom: 1.25 }],
  tip: o => [{ form: 'single', tip: o, height: 2, genes: { tipSize: 2, girth: 0.03 } }, { target: [0.5, 0.75, 0.5], zoom: 1.7, pitch: 0.35 }], // heads: one, large, from a little above
  growth: o => [{ growth: o, form: 'single', genes: { reach: 1.4 } }, {}],
  roots: o => [{ roots: o, form: 'single', genes: { rootReach: 1.6 } }, { target: [0.5, 0.2, 0.5], zoom: 1.5, pitch: 0.4 }], // roots: low, from above
  skin: o => [{ skin: o, palette: 'Coral noon', stem: 'flesh', genes: { girth: 0.16 } }, { zoom: 1.6 }], // markings: a fat stem in a strong palette
}
/** [genome changes, camera] for one option of one part. */
export const hostFor = (k, o) => HOST[k]?.(o) ?? [{ [k]: o }, {}]
export const partGenome = (k, o) => { const [set] = hostFor(k, o); return { ...plain, ...set, genes: { ...plain.genes, ...set.genes } } }
