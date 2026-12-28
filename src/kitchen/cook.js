// The door to the kitchen for a worker: functions and nothing else, so the built site can fetch the kitchen, and the plants of one dish,
// when someone orders it (ON_CALL in tools/split.mjs).
import { CUISINES, DISHES, dishCode, dishesFor, forgetBits, growDish, itemOf, resolveDish } from './index.js'
import { growItem } from '../pantry/grow.js'
/** { menu: true } -> every form; { menu: 'all' } -> { dishes, cuisines }. { order: ask } -> the recipe. { into: item id } -> the dishes it can go into. { taste: item id } -> that item, small. { cook: recipe, detail } -> the dish, with d.items: { item id: { name, cooking } }, and d.code for a link. */
export function dishJob({ menu, into, order, taste, cook, detail = 0.5 }) {
  if (menu) return menu === 'all' ? { dishes: DISHES, cuisines: CUISINES } : DISHES; if (into) return dishesFor(into); if (order !== undefined) return resolveDish(order); if (taste) return growItem(taste, { detail: 0.08 })
  const d = growDish(cook, { detail }); if (d.vesselData) delete d.vesselData.vessel // it holds functions
  d.items = Object.fromEntries(Object.values(d.dish.slots).map(q => { const i = itemOf(q); return [i.id, { name: i.name, cooking: i.cooking, ...(i.plant ? { own: true } : {}) }] })); // from the recipe: an item of a tuned plant is known only there
  try { d.code = dishCode(d.dish) } catch { d.code = null } return d
}
/** Genomes of what a recipe is made of, to have their code at hand. */
export function plantsIn(recipe) { return Object.values(recipe.slots).map(id => { const i = itemOf(id); return [i, i.plant ?? { family: i.family, seed: i.seed }] }) }
/** The buffers of a dish, to hand over rather than copy. */
export function loose(d) { const of = q => ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index'].map(k => q?.[k]?.buffer).filter(Boolean); return [...new Set([...of(d), ...of(d.vesselData)])] }
export function forgetDish() { return forgetBits() }
