// Cooks off the main thread, with every plant behind it. { id, menu: true } -> { id, menu: DISHES }.  { id, ask, detail } (ask: whatever
// resolveDish takes) -> first { id, recipe }, then { id, d }: the mesh data of growDish with d.items: { item id: { name, cooking } }. Or
// { id, error }. The site's own page uses examples/kitchen/cook.js, which fetches only the plants of the dish.
import '../index.js'
import { dishJob, loose } from './cook.js'
onmessage = ({ data: { id, menu, ask, detail } }) => { try {
  if (menu) return postMessage({ id, menu: dishJob({ menu }) })
  const recipe = dishJob({ order: ask }); postMessage({ id, recipe }); const d = dishJob({ cook: recipe, detail }); postMessage({ id, d }, loose(d))
} catch (e) { postMessage({ id, error: String(e?.message ?? e) }) } }
