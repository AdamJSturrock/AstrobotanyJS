// Bakes grounds off the main thread: post { id, recipe, size }, get { id, maps } back.
import { bakeGround } from './bake.js'
self.onmessage = ({ data: { id, recipe, size } }) => { const maps = bakeGround(recipe, { size }); self.postMessage({ id, maps }, Object.values(maps).filter(a => a?.buffer).map(a => a.buffer)) }
