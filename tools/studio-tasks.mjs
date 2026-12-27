#!/usr/bin/env node
// Ten things people do in the Studio, done by a script that counts what it costs a hand: taps, swipes to reach a control, and how
// much of the plant stays in sight. It also lists text under 14 px and touch targets under 44 px, and saves a picture of every task.
//   node tools/studio-tasks.mjs --site out/site --out /tmp/pictures [--sizes phone,tablet,wide] [--layout old|new] [--only find,night]
// Pictures are WebGL2 on the CPU here (no GPU), so frames are slowed on purpose: the counts are right, the speed means nothing.
import { createReadStream, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright-core'

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
const site = resolve(arg('site', 'out/site')), out = resolve(arg('out', 'out/studio-tasks')), layout = arg('layout', 'new'), only = arg('only', '')?.split(',').filter(Boolean)
mkdirSync(out, { recursive: true })
const SIZES = { phone: { width: 360, height: 740, touch: true }, tablet: { width: 820, height: 1180, touch: true }, wide: { width: 1440, height: 900, touch: false } }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml' }
const server = createServer((q, r) => { let f = normalize(join(site, decodeURIComponent(q.url.split('?')[0]))); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!f.startsWith(site) || !existsSync(f)) { r.writeHead(404); return r.end() } r.writeHead(200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(r) })
await new Promise(ok => server.listen(+arg('port', 5377), ok))
const home = `http://localhost:${server.address().port}/`

/** What a hand meets on the page now. */
const look = () => {
  const shows = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.opacity !== '0' && !e.closest('[inert]') && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }
  const name = e => (e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 28)
  const small = [], tiny = []
  for (const e of document.querySelectorAll('button, select, input, summary, a, [role=slider], [role=tab]')) if (shows(e) && !e.closest('[aria-hidden=true]')) { const r = e.getBoundingClientRect(), reach = e.type === 'checkbox' || e.type === 'radio' ? e.closest('label')?.getBoundingClientRect() ?? r : r; if (reach.height < 43.5 || reach.width < 43.5) small.push(`${name(e)} ${Math.round(reach.width)}x${Math.round(reach.height)}`) }
  for (const e of document.querySelectorAll('body *')) if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && shows(e) && !e.closest('[aria-hidden=true]') && parseFloat(getComputedStyle(e).fontSize) < 13.9) tiny.push(`${name(e)} ${parseFloat(getComputedStyle(e).fontSize)}px`)
  // How much of the window, and of its top half, still shows the plant rather than a panel.
  let all = 0, top = 0, n = 0, m = 0; for (let y = 6; y < innerHeight; y += 12) for (let x = 6; x < innerWidth; x += 12) { const free = ['view', 'wall'].includes(document.elementFromPoint(x, y)?.id); n++; all += free; if (y < innerHeight / 2) { m++; top += free } }
  return { plant: Math.round(all / n * 100), topHalf: Math.round(top / m * 100), small: [...new Set(small)], tiny: [...new Set(tiny)], overflow: document.documentElement.scrollWidth > innerWidth }
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
const report = []
for (const [size, v] of Object.entries(SIZES).filter(([k]) => arg('sizes', 'phone,tablet,wide').split(',').includes(k))) {
  const context = await browser.newContext({ viewport: { width: v.width, height: v.height }, hasTouch: v.touch, isMobile: v.touch, deviceScaleFactor: 1, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] })
  await context.addInitScript(hint => {
    Object.defineProperty(navigator, 'gpu', { value: undefined }) // the way pictures show without a GPU
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), 250) // leave the processor to the page
    if (!hint) try { localStorage.setItem('astrobotany.welcome', '1') } catch {}
  }, false)
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()))
  await page.goto(home); const grown = () => page.waitForFunction(() => document.getElementById('detail')?.dataset.state === 'done' && !document.body.classList.contains('growing'), null, { timeout: 240000 })
  await grown(); await page.waitForTimeout(1500); await page.screenshot({ path: join(out, `${size}-0-start.png`) })
  const first = await page.evaluate(look); report.push({ size, task: 'start', ...first, errors: [] }); console.log(size, 'start', JSON.stringify(first))
  let taps = 0, swipes = 0, typed = 0, least = 100
  const seen = async () => { const s = await page.evaluate(look); least = Math.min(least, s.topHalf) }
  const hand = {
    page, size, grown, v,
    /** Press a control, swiping its panel first when it is out of sight. */
    async tap(what, { wait = 350 } = {}) {
      const l = (typeof what === 'string' ? page.locator(what) : what).first(); await l.waitFor({ state: 'visible', timeout: 60000 })
      swipes += await l.evaluate(async e => { let n = 0; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p), r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); if (p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(s.overflowY)) { const off = r.bottom > q.bottom ? r.bottom - q.bottom : r.top < q.top ? q.top - r.top : 0; if (off > 1) n += Math.ceil(off / (p.clientHeight * 0.7)) } if (p.scrollWidth > p.clientWidth + 2 && /auto|scroll/.test(s.overflowX)) { const off = r.right > q.right ? r.right - q.right : r.left < q.left ? q.left - r.left : 0; if (off > 1) n += Math.ceil(off / (p.clientWidth * 0.7)) } } e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return n })
      await (v.touch ? l.tap({ timeout: 60000 }) : l.click({ timeout: 60000 })); taps++; await page.waitForTimeout(wait); await seen()
    },
    async type(what, text) { await page.locator(what).first().fill(text); typed += text.length; await page.waitForTimeout(500); await seen() },
    async choose(what, value) { await hand.tapless(what); await page.locator(what).first().selectOption(value); taps += 2; await page.waitForTimeout(400); await seen() }, // open the list, then pick
    async tapless(what) { swipes += await page.locator(what).first().evaluate(e => { let n = 0; for (let p = e.parentElement; p; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(p).overflowY)) { const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(), off = r.bottom > q.bottom ? r.bottom - q.bottom : 0; if (off > 1) n += Math.ceil(off / (p.clientHeight * 0.7)) } e.scrollIntoView({ block: 'nearest' }); return n }) },
    async key(k) { await page.keyboard.press(k); taps++; await page.waitForTimeout(350) },
    has: s => page.locator(s).first().isVisible(),
  }
  const { TASKS } = await import(`./studio-tasks-${layout}.mjs`)
  for (const [task, run] of Object.entries(TASKS)) {
    if (only.length && !only.includes(task)) continue
    taps = swipes = typed = 0; least = 100; errors.length = 0; let failed = null
    try { await run(hand); await page.waitForTimeout(300) } catch (e) { failed = e.message.split('\n')[0]; await page.screenshot({ path: join(out, `${size}-${task}-failed.png`) }).catch(() => {}) }
    await page.screenshot({ path: join(out, `${size}-${task}.png`) }).catch(() => {})
    const s = await page.evaluate(look), line = { size, task, taps, swipes, typed, least, ...s, failed, errors: [...errors] }; report.push(line)
    console.log(size, task, `taps ${taps}, swipes ${swipes}, top half in sight at worst ${least}%`, failed ? `FAILED ${failed}` : '', `small ${s.small.length}, tiny ${s.tiny.length}`, errors.length ? errors.slice(0, 2) : '')
    await hand.reset?.(); await TASKS[task].after?.(hand)
  }
  await context.close()
}
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 1)); await browser.close(); server.close()
const sum = k => report.reduce((a, r) => a + (r[k] ?? 0), 0); console.log(`in all: ${sum('taps')} taps, ${sum('swipes')} swipes, ${report.filter(r => r.failed).length} failed`)
process.exitCode = report.some(r => r.failed) ? 1 : 0
