// Shaders made ready before a thing is shown, one thing at a time.
//   const warm = createWarm(() => renderer, camera, () => scene);  await warm(mesh);  mesh.visible = true
// three.js can do this with renderer.compileAsync(). While one such call waits, a second one takes the picture the first is drawing on
// for the renderer's own, and hands that back when it ends: from then on nothing reaches the screen, though every frame is still drawn.
// So the calls wait for each other here, and steady() puts the renderer back on the screen should anything ever leave it elsewhere.
export function createWarm(rendererOf, camera, scene) {
  let line = null, last = null, busy = 0 // a new renderer, after a lost card, does not wait for what the old one never finished
  /** Ready when its shaders are. The mesh may be hidden: it is shown only while three.js looks at it. A failure is told to the caller. */
  const warm = mesh => { const r = rendererOf(); if (r !== line) { line = r; last = Promise.resolve(); busy = 0 } busy++; const go = last.then(() => { const was = mesh.visible; mesh.visible = true; try { return r.compileAsync(mesh, camera, typeof scene === 'function' ? scene() : scene) } finally { mesh.visible = was } }), end = () => { if (r === line) busy-- }; last = go.then(end, end); return go }
  /** Call before a frame that goes to the screen. true when it had to help. */
  warm.steady = () => { const r = rendererOf(); if (busy || r.getRenderTarget() === null) return false; r.setRenderTarget(null); return true }
  Object.defineProperty(warm, 'busy', { get: () => busy }); return warm
}
