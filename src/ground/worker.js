// Bakes grounds off the main thread: post { id, recipe, size }, get { id, maps } back; post { id, recipes, size, zip: { title, engine } }, get { id, done, of } for each and then { id, zip }.
import { bakeGround } from './bake.js'
import { groundZip } from './files.js'
self.onmessage = async ({ data: { id, recipe, recipes, size, zip } }) => {
  try {
    if (!zip) { const maps = bakeGround(recipe, { size }); return self.postMessage({ id, maps }, Object.values(maps).filter(a => a?.buffer).map(a => a.buffer)) }
    const list = []; for (const r of recipes) { list.push(bakeGround(r, { size })); self.postMessage({ id, done: list.length, of: recipes.length }) } const bytes = await groundZip(list, zip); self.postMessage({ id, zip: bytes }, [bytes.buffer])
  } catch (e) { self.postMessage({ id, error: String(e?.message ?? e) }) }
}
