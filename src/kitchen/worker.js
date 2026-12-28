// Cooks off the main thread. Post { id, ask, detail } (ask: whatever resolveDish takes) -> { id, d } from growDish, or { id, error }.
import '../index.js'
import { growDish } from './index.js'
const loose = d => ['position', 'normal', 'ink', 'glow', 'skin', 'bind', 'root', 'ride', 'rise', 'hyper', 'index'].map(k => d?.[k]?.buffer).filter(Boolean)
onmessage = ({ data: { id, ask, detail } }) => { try { const d = growDish(ask, { detail }); if (d.vesselData) delete d.vesselData.vessel; postMessage({ id, d }, [...new Set([...loose(d), ...loose(d.vesselData)])]) } catch (e) { postMessage({ id, error: String(e?.message ?? e) }) } }
