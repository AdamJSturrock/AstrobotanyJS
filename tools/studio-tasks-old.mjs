// The ten tasks of studio-tasks.mjs in the Studio as it was before December 2026: drawers, a dock and a toolbar.
const close = async h => { for (const id of ['guide', 'edit', 'dock']) if (await h.page.locator(`#${id}.open .close`).count()) await h.tap(`#${id}.open .close`) ; if (await h.page.locator('#tools.open .close').count()) await h.tap('#tools.open .close') }
const small = h => h.size !== 'wide', open = async (h, id) => { if (small(h) && await h.has('#open-' + id)) await h.tap('#open-' + id) }
const task = run => { run.after = async h => { await h.page.keyboard.press('Escape').catch(() => {}); if (await h.page.evaluate(() => document.body.dataset.mode !== 'grow')) await h.page.keyboard.press('Escape'); await h.page.waitForTimeout(400) }; return run }
const pane = async (h, name, inside) => { await open(h, 'edit'); const s = h.page.locator('#dials details', { has: h.page.locator(`summary:has-text("${name}")`) }).first(); if (!await s.evaluate(e => e.open)) await h.tap(s.locator('summary > span')); await h.tap(s.locator(inside)) }
export const TASKS = {
  find: task(async h => { await open(h, 'guide'); await h.tap('#find'); await h.type('#find', 'heartcage'); await h.tap('[data-family=heartcage]'); await h.grown() }),
  browse: task(async h => { await open(h, 'guide'); await h.page.locator('#find').fill(''); await h.page.waitForTimeout(300); await h.tap('#group-reef [data-family] >> nth=8'); await h.grown() }),
  seed: task(async h => { await h.tap('#bar .main'); await h.grown() }),
  colour: task(async h => { await pane(h, 'Colour', '.palettes button >> nth=3'); await h.grown() }),
  planet: task(async h => { await open(h, 'guide'); await h.choose('.worldpick select', 'Ice moon'); await h.grown() }),
  night: task(async h => { if (small(h)) await h.tap('#open-tools'); await h.tap('#tools .seg button:has-text("Night")') }),
  cut: task(async h => { await pane(h, 'Saw', '.chips button >> nth=1'); await h.grown() }),
  export: task(async h => { await open(h, 'dock'); await h.tap('#dock .primary', { wait: 1500 }); await h.tapless('#export-dialog [type=submit]'); await h.tap('#export-dialog [type=submit]', { wait: 200 }); await h.page.waitForTimeout(300) }),
  share: task(async h => { await h.page.evaluate(() => document.getElementById('export-dialog').close()); await open(h, 'dock'); await h.tap('#dock button:has-text("Copy link")') }),
  undo: task(async h => { await close(h); await h.tap(small(h) && await h.has('#bar [aria-label=Undo]') ? '#bar [aria-label=Undo]' : '#bar button:has-text("Undo")'); await h.grown() }),
}
