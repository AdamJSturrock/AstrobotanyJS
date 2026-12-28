// Grows a world's plants and bakes its ground away from the page: post { id, job, ... }, get { id, out } or { id, error } back (see grower.js).
import { buffersIn, work } from './grower.js'
self.onmessage = async ({ data: { id, ...job } }) => { try { const out = await work(job); self.postMessage({ id, out }, [...buffersIn(out)].filter(b => b instanceof ArrayBuffer)) } catch (e) { self.postMessage({ id, error: String(e?.message ?? e) }) } }
