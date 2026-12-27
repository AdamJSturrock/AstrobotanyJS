// The ten tasks of studio-tasks.mjs in the Studio as it is now: tabs and a sheet on small screens, two side panels on wide ones.
const small = h => h.size !== 'wide'
/** One group and one of its panels, pressing only what is not showing already. */
const go = async (h, group, panel) => {
  if (small(h)) { if (await h.page.locator(`#tabs [data-tab=${group}]`).getAttribute('aria-expanded') !== 'true') await h.tap(`#tabs [data-tab=${group}]`) }
  else if (group !== 'find' && await h.page.locator(`#edit [data-group-tab=${group}]`).getAttribute('aria-pressed') !== 'true') await h.tap(`#edit [data-group-tab=${group}]`)
  const tab = `#tab-${panel}`; if (panel && await h.page.locator(tab).getAttribute('aria-selected') !== 'true') await h.tap(tab); await h.page.waitForFunction(() => !document.querySelector('.host.waiting'))
}
const task = run => { run.after = async h => { await h.page.evaluate(() => { document.querySelector('dialog[open]')?.close(); window.studio.deck.close() }); if (await h.page.evaluate(() => document.body.dataset.mode !== 'grow')) await h.page.evaluate(() => window.studio.setMode('grow')); await h.page.waitForTimeout(400) }; return run }
export const TASKS = {
  find: task(async h => { await go(h, 'find', 'plants'); await h.tap('#find'); await h.type('#find', 'heartcage'); await h.tap('[data-family=heartcage]'); await h.grown() }),
  browse: task(async h => { await h.page.evaluate(() => { const f = document.getElementById('find'); if (f) { f.value = ''; f.oninput() } }); await go(h, 'find', 'plants'); await h.tap('[data-chip="kind:corals"]'); await h.tap('.families [data-family] >> nth=8'); await h.grown(); await h.page.waitForTimeout(400) }),
  seed: task(async h => { await h.tap('#bar .main'); await h.grown() }),
  colour: task(async h => { await go(h, 'look', 'colour'); await h.tap('.palettes button >> nth=3'); await h.grown() }),
  planet: task(async h => { await go(h, 'world', 'planet'); await h.tap('[data-choice="Ice moon"]'); await h.grown() }),
  night: task(async h => { await go(h, 'world', 'sky'); await h.tap('[data-choice=Night]') }),
  cut: task(async h => { await go(h, 'shape', 'saw'); await h.tap('[data-choice=stump]'); await h.grown() }),
  export: task(async h => { await go(h, 'share', 'export'); const file = h.page.waitForEvent('download', { timeout: 240000 }); await h.tap('#edit .action.first'); const d = await file; if (!/\.glb$/.test(d.suggestedFilename())) throw new Error(`saved ${d.suggestedFilename()}`) }),
  share: task(async h => { await go(h, 'share', 'link'); await h.tap('.action:has-text("Copy link")') }),
  undo: task(async h => { const was = await h.page.evaluate(() => JSON.stringify(window.studio.api.work())); await h.tap('#bar .do-undo'); await h.grown(); if (await h.page.evaluate(() => JSON.stringify(window.studio.api.work())) === was) throw new Error('Undo did not take the cut back') }),
}
