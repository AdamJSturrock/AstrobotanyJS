#!/usr/bin/env node
// Pictures of whole worlds in Chrome (WebGL 2, so a machine without a graphics card will do), and a walk on a phone.
//   node tools/world-shots.mjs [phone] [wide] [sheet] [walk] [--out out/worlds] [--port 5298] [--chrome /path/to/chrome]
// phone: hero-phone.png, 780 x 1400. wide: hero-wide.png, 1600 x 1000. sheet: sheet.png, eight very different seeds. walk: the page as a phone
// has it, walked with the thumb stick: walk-1.png to walk-4.png, and what it measured. No names: all four. Prints one line of numbers each,
// writes report.json, and fails when a page reports an error, stays black, or the walker does not move.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf('--' + k); return i < 0 ? d : argv[i + 1] }
const out = resolve(opt('out', join(root, 'out/worlds'))), port = +opt('port', 5298), asked = argv.filter((a, i) => !a.startsWith('--') && !argv[i - 1]?.startsWith('--')), want = k => !asked.length || asked.includes(k)
const chrome = opt('chrome', process.env.CHROME_PATH) ?? ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(existsSync)
if (!chrome) { console.error('No Chrome found: give its path with --chrome.'); process.exit(2) }
/** Eight worlds that share nothing: ice, desert, mirror life, cloud islands, no star, lava, a dawn under rings, no air. */
const SHEET = [['seed=1'], ['seed=3'], ['seed=16'], ['seed=45'], ['seed=157'], ['seed=36'], ['seed=4&time=0.27'], ['seed=10']]
await mkdir(out, { recursive: true }); const server = spawn(process.execPath, [join(root, 'tools/serve.mjs'), String(port)], { stdio: 'ignore' }), report = [], bad = []
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
/** Opens the page and waits until every plant stands. */
async function open(query, view) {
  const context = await browser.newContext({ deviceScaleFactor: 1, ...view }), page = await context.newPage(), said = []; await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { get: () => undefined }))
  page.on('pageerror', e => said.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) said.push(m.text().slice(0, 300)) })
  const from = Date.now(); for (let i = 0; ; i++) try { await page.goto(`http://localhost:${port}/examples/world.html?webgl&${query}`); break } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 300)) }
  try { await page.waitForFunction(() => window.done, null, { timeout: 420000, polling: 500 }) } catch { said.push('did not finish in seven minutes') }
  return { context, page, said, seconds: Math.round((Date.now() - from) / 1000), stats: await page.evaluate(() => window.done ?? null) }
}
const lit = png => png.length > 30000 // a black picture packs into a few KB
async function shot(name, query, width, height) {
  const p = await open(`clean&${query}`, { viewport: { width, height } }), png = await p.page.screenshot({ path: join(out, name), timeout: 180000 }); await p.context.close(); tell(name, query, p, png); return png
}
function tell(name, query, p, png) { const s = p.stats; if (p.said.length || !lit(png)) bad.push(`${name}: ${p.said[0] ?? 'black picture'}`); report.push({ name, query, seconds: p.seconds, errors: p.said, stats: s }); console.log(`${name}  ${query}  ${s ? `${Math.round(s.tris / 1000)}k triangles, ${s.draws} draws, plan ${s.planMs} ms, land ${s.landMs} ms, plants ${s.plants.ms} ms` : 'not ready'}  ${p.seconds} s  ${p.said.join(' | ')}`) }
try {
  if (want('phone')) await shot('hero-phone.png', 'seed=2&quality=medium', 780, 1400)
  if (want('wide')) await shot('hero-wide.png', 'seed=16&quality=high', 1600, 1000)
  if (want('sheet')) {
    const tiles = []; for (const [i, [q]] of SHEET.entries()) tiles.push(await shot(`world-${i + 1}.png`, `${q}&quality=medium`, 640, 400))
    const page = await browser.newPage({ viewport: { width: 1280, height: 1600 } }); await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:640px 640px;background:#000">${tiles.map(t => `<img width=640 height=400 style="display:block" src="data:image/png;base64,${t.toString('base64')}">`).join('')}`); await page.screenshot({ path: join(out, 'sheet.png') }); await page.close()
  }
  if (want('walk')) {
    const p = await open('settle&seed=2&quality=low', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), at = () => p.page.evaluate(() => { const c = window.world, e = window.eye; return { x: e.x, z: e.z, over: e.y - c.plan.height(e.x, e.z) } }), box = await p.page.locator('#stick').boundingBox(), path = [await at()]; let png = await p.page.screenshot({ path: join(out, 'walk-1.png'), timeout: 180000 }); tell('walk-1.png', 'seed=2&quality=low', p, png)
    // The thumb pushes the stick up, a little to one side each time, and holds it.
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2; for (const [i, side] of [-30, 10, 34].entries()) { await p.page.mouse.move(cx, cy); await p.page.mouse.down(); await p.page.mouse.move(cx + side, cy - 44, { steps: 3 }); await p.page.waitForTimeout(9000); await p.page.mouse.up(); await p.page.waitForTimeout(1500); png = await p.page.screenshot({ path: join(out, `walk-${i + 2}.png`), timeout: 180000 }); path.push(await at()); if (!lit(png)) bad.push(`walk-${i + 2}.png: black picture`) }
    const far = path.slice(1).reduce((s, q, i) => s + Math.hypot(q.x - path[i].x, q.z - path[i].z), 0); report.push({ name: 'walk', path, metres: far }); console.log(`walk  ${far.toFixed(1)} m along the ground`); if (far < 2) bad.push('the walker did not move'); if (p.said.length) bad.push(`walk: ${p.said[0]}`); await p.context.close()
  }
} finally { await browser.close(); server.kill(); await writeFile(join(out, 'report.json'), JSON.stringify({ report, bad }, null, 1)) }
if (bad.length) { console.error(bad.join('\n')); process.exit(1) } console.log(`Pictures in ${out}`)
