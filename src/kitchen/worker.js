// Cooks off the main thread. { id, menu: true } -> { id, menu: DISHES }.  { id, ask, detail } (ask: whatever resolveDish takes) -> first
// { id, recipe }, then { id, d }: the mesh data of growDish, with d.items: { item id: { name, cooking } }. Or { id, error }.
import '../index.js'
import { DISHES, growDish, itemOf, resolveDish } from './index.js'
const loose = d => ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index'].map(k => d?.[k]?.buffer).filter(Boolean)
onmessage = ({ data: { id, menu, ask, detail } }) => { try {
  if (menu) return postMessage({ id, menu: DISHES })
  const recipe = resolveDish(ask); postMessage({ id, recipe }); const d = growDish(recipe, { detail }); if (d.vesselData) delete d.vesselData.vessel // it holds functions
  d.items = Object.fromEntries([...new Set(d.parts.map(p => p.item).filter(Boolean))].map(k => { const i = itemOf(k); return [k, { name: i.name, cooking: i.cooking }] })); postMessage({ id, d }, [...new Set([...loose(d), ...loose(d.vesselData)])])
} catch (e) { postMessage({ id, error: String(e?.message ?? e) }) } }
