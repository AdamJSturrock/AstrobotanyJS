#!/usr/bin/env node
// The Field in headless Chrome: both searches must file the same plants, pictures of each view, and what each view costs.
// A GPU job: needs Chrome with WebGPU and puppeteer-core (npm i --no-save puppeteer-core).
//   node tools/field.mjs --out out/field [--world "Second Earth"] [--check] [--shots] [--bench] [--cpu]
//   --check   block search and every-plant search file the same plants, at every view
//   --shots   the Studio's single plant (before) and the field at each view (after), as PNG
//   --bench   frame time and GPU search time, before and after, with no frame cap
//   --cpu     software WebGPU: finds shader errors without the GPU
//   --example examples/planet-field.html with the field (after) and with plantWorld (before, ?field=0)
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2), opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), out = path.resolve(opt('--out', 'out/field')), world = opt('--world', 'Second Earth'), cpu = args.includes('--cpu'), bench = args.includes('--bench')
fs.mkdirSync(out, { recursive: true })
const { default: puppeteer } = await import('puppeteer-core')

const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(root, name.endsWith('/') ? `${name}index.html` : name)
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(res)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const base = `http://127.0.0.1:${server.address().port}/index.html?bench`, size = cpu ? [960, 540] : [1920, 1080]
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', pipe: true, protocolTimeout: 600000,
  args: ['--no-sandbox', '--mute-audio', '--enable-unsafe-webgpu', '--enable-features=Vulkan,WebGPUDeveloperFeatures', '--enable-webgpu-developer-features', '--ignore-gpu-blocklist', `--window-size=${size[0]},${size[1]}`,
    ...(cpu ? ['--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=metal']), ...(bench ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : [])],
  defaultViewport: { width: size[0], height: size[1] },
})
let failed = false
const report = {}
const open = async hash => {
  const page = await browser.newPage()
  page.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type()) && !/Failed to load resource/.test(m.text())) { failed ||= m.type() === 'error'; console.log(`[${m.type()}] ${m.text().slice(0, 1500)}`) } })
  page.on('pageerror', e => { failed = true; console.log(`[pageerror] ${String(e).slice(0, 1500)}`) })
  // A missing file is named, so it can be told apart from a fault; the page has no icon, so the browser's ask for one is left out.
  page.on('response', r => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) { failed = true; console.log(`[http ${r.status()}] ${r.url()}`) } })
  await page.goto(`${base}#${hash}`)
  // Say how far it has got while it grows, so a stall shows where it is.
  for (let t = 0; t < 400; t += 5) { if (await page.evaluate(() => !!window.studio)) break; if (t % 15 === 0) console.log(`  ${t} s:`, await page.evaluate(() => [document.getElementById('fieldbar')?.textContent, document.getElementById('latin')?.textContent].join(' | ').slice(0, 200))); await settle(5000) }
  if (!await page.evaluate(() => !!window.studio)) throw new Error('The Studio did not start')
  return page
}
/** Frame time from the page's own frames: median and mean over `ms`. */
const frameTime = (page, ms = 3000) => page.evaluate(ms => new Promise(done => { const t = []; let last = 0; const step = now => { if (last) t.push(now - last); last = now; if (t.reduce((a, b) => a + b, 0) < ms) requestAnimationFrame(step); else { const s = [...t].sort((a, b) => a - b); done({ median: +s[s.length >> 1].toFixed(2), mean: +(t.reduce((a, b) => a + b, 0) / t.length).toFixed(2), frames: t.length }) } }; requestAnimationFrame(step) }), ms)
const shot = async (page, name) => { const file = path.join(out, `${name}.png`); await page.screenshot({ path: file }); console.log('picture', file); return file }
const settle = ms => new Promise(done => setTimeout(done, ms))

try {
  const enc = encodeURIComponent(world)
  // Before: the Studio as it is, one plant of this world, the first of the field's canopy.
  if ((args.includes('--shots') || bench) && !args.includes('--quick')) {
    const page = await open(`world=${enc}`)
    await page.waitForFunction(() => window.studio.genome && window.studio.stage.plant, { timeout: 120000 })
    const name = await page.evaluate(async w => { const { PLANETS, speciesOf, worldOf } = await import('/src/index.js'), W = worldOf(PLANETS[w]); let g = null; for (let i = 0; i < 60 && !g; i++) { const s = speciesOf(W, 11 + i * 7919); if (s.height >= 2.5) g = s } await window.studio.plant(g); return g.name.common }, world)
    await settle(2500)
    report.before = { plant: name, frame: await frameTime(page), searchMs: 0 }
    console.log('before', JSON.stringify(report.before))
    if (args.includes('--shots')) report.before.picture = await shot(page, 'before-studio-single-plant')
    await page.close()
  }
  if (args.includes('--example')) {
    for (const [tag, q] of [['before', 'field=0'], ['after', 'field=1']]) {
      const page = await browser.newPage()
      page.on('console', m => { if (['error', 'warn', 'warning'].includes(m.type())) { failed ||= m.type() === 'error'; console.log(`[${m.type()}] ${m.text().slice(0, 1500)}`) } })
      page.on('pageerror', e => { failed = true; console.log(`[pageerror] ${String(e).slice(0, 1500)}`) })
      await page.goto(`http://127.0.0.1:${server.address().port}/examples/planet-field.html?${q}`)
      await page.waitForFunction(() => /plants of/.test(document.getElementById('about').textContent), { timeout: 300000 }); await settle(3000)
      report[`example-${tag}`] = { about: await page.evaluate(() => document.getElementById('about').textContent), frame: await frameTime(page) }
      console.log('example', tag, JSON.stringify(report[`example-${tag}`]))
      await shot(page, `${tag}-example-planet-field`); await page.close()
    }
  }
  if (args.includes('--shots') || bench || args.includes('--check')) {
    const page = await open(`world=${enc}&field=Walk`)
    await page.waitForFunction(() => window.studio.field?.ready !== undefined, { timeout: 120000 })
    await page.evaluate(() => window.studio.field.ready.then(() => true))
    await page.waitForFunction(() => window.studio.field.stats().every(s => s.drawn > 0), { timeout: 240000 })
    report.species = await page.evaluate(() => window.studio.field.species)
    console.log('species', JSON.stringify(report.species))
    report.views = {}
    for (const view of args.includes('--quick') ? ['300 m'] : ['Walk', '30 m', '300 m', '3 km', 'Close']) {
      await page.evaluate(v => window.studio.field.look(v), view); await settle(1200)
      const r = report.views[view] = {}
      if (args.includes('--check')) {
        const c = await page.evaluate(async () => (await window.studio.field.check()).map(x => ({ same: x.same, blocks: x.blocks.lists.join(','), every: x.every.lists.join(','), inView: [x.blocks.inView, x.every.inView] })))
        r.check = c.map(x => x.same); failed ||= c.some(x => !x.same)
        for (const [i, x] of c.entries()) console.log('check', view, `field ${i + 1}`, x.same ? 'same' : 'DIFFERENT', x.inView.join(' / '), x.same ? '' : `\n  blocks ${x.blocks}\n  every  ${x.every}`)
      }
      if (bench || args.includes('--shots')) {
        const s = await page.evaluate(async () => (await window.studio.field.measure(60)).map(x => ({ plants: x.plants, places: x.places, inView: x.inView, drawn: x.drawn, levels: x.levels, triangles: x.triangles, full: x.full, computeMs: +x.computeMs.toFixed(3), blocks: x.blocks })))
        r.fields = s; r.frame = await frameTime(page); r.searchMs = +s[0].computeMs.toFixed(3)
        console.log('after', view, JSON.stringify({ frame: r.frame, searchMs: r.searchMs, fields: s }))
      }
      if (args.includes('--shots')) {
        r.picture = await shot(page, `after-field-${view.replace(/\s+/g, '').toLowerCase()}`)
        // At night, three moments 0.7 s apart: each neighbour pulses and sways in its own time.
        if (view === 'Close') { await page.evaluate(() => { window.studio.stage.look('Night') }); await settle(1500); r.night = []; for (let k = 1; k <= 3; k++) { r.night.push(await shot(page, `after-field-close-night-${k}`)); await settle(700) } }
      }
    }
    // Every plant, for the time it takes against the block search, at the walking view.
    if (bench) {
      await page.evaluate(() => { window.studio.stage.look('Studio'); window.studio.field.look('Walk') }); await settle(800)
      for (const cull of ['blocks', 'every']) { const s = await page.evaluate(async c => { window.studio.field.set({ cull: c }); return (await window.studio.field.measure(60)).map(x => +x.computeMs.toFixed(3)) }, cull); report[`search-${cull}`] = s; console.log('search', cull, JSON.stringify(s)) }
      await page.evaluate(() => window.studio.field.set({ cull: 'blocks' }))
    }
    await page.close()
  }
} finally {
  fs.writeFileSync(path.join(out, 'field.json'), JSON.stringify(report, null, 1))
  await browser.close(); server.close()
}
console.log(failed ? 'FAILED' : 'ok')
process.exit(failed ? 1 : 0)
