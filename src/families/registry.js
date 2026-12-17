// Families. A family is a way of life with a range of shapes, not one plant.
export const FAMILIES = new Map()
export const HABITATS = {
  canopy: 'Canopy', thicket: 'Thicket', meadow: 'Meadow', bloom: 'Bloom', dryland: 'Dryland', reef: 'Reef', mire: 'Mire', sky: 'Sky', rot: 'Underglow',
}
/** Genes every plant may have: [min, max, default, label, group]. A family narrows them with genes: { name: [min, max] }. */
export const GENES = {
  girth: [0.01, 0.2, 0.05, 'Stem width', 'shape'], arms: [1, 14, 4, 'Branches', 'shape'], tiers: [1, 4, 2, 'Forks', 'shape'], spread: [0, 1, 0.5, 'Spread', 'shape'], droop: [-1, 1, 0, 'Droop', 'shape'], wander: [0, 1, 0.4, 'Wander', 'shape'], flare: [0, 1, 0.5, 'Foot', 'shape'], lean: [0, 1, 0.2, 'Lean', 'shape'], holes: [0, 1, 0.5, 'Holes', 'shape'],
  tipSize: [0.4, 2, 1, 'Head size', 'tips'], tipCount: [0.2, 1, 1, 'Heads', 'tips'], tendrils: [0, 40, 14, 'Tendrils per head', 'tips'], tendrilLength: [0.2, 3, 1.4, 'Tendril length', 'tips'], curl: [0, 1.5, 0.6, 'Curl', 'tips'],
  coverDensity: [0, 2, 1, 'Cover density', 'cover'], coverLength: [0.3, 2.5, 1, 'Cover length', 'cover'], hang: [-1, 1, 0, 'Hang', 'cover'],
  reach: [0.4, 2, 1, 'Reach', 'growth'], sweep: [0, 1, 0.6, 'Sweep', 'growth'], leaders: [3, 18, 9, 'Leaders', 'growth'],
}
/**
 * defineFamily({
 *   id, name, habitat, echo: 'what it answers to on Earth', about,
 *   water: true when it lives in a current, height: [min, max] metres,
 *   form / stem / cover / tip / growth: { option: weight } choices,   skins: { ... } optional,   palettes: [names] optional,
 *   genes: { name: [min, max] }, extra genes: { name: [min, max, default, label, group] },
 *   headSize: radius of a head as a fraction of plant height, headGap: least distance between heads in head radii (0.95),
 *   crown: pinned crown options,
 *   build(ctx, mesh): optional. Replaces the stock build (skeleton, stem, cover, heads, second growth).
 * })
 */
export function defineFamily(f) { FAMILIES.set(f.id, { form: { vase: 1 }, stem: { smooth: 1 }, cover: { bare: 1 }, tip: { crown: 1 }, growth: { none: 1 }, genes: {}, headSize: 0.12, height: [2, 6], ...f }); return f }
