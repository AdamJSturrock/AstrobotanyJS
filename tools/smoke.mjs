#!/usr/bin/env node
// Headless Chrome + WebGPU smoke test for the built Studio site.
// Builds the site (unless --no-build), serves it locally, opens the Review wall for every family plus
// 20+ hybrids, waits until every plant has grown, and compares per-card pixels against an empty shelf
// to catch plants that draw nothing (e.g. a GPU NaN blanking a whole plant) plus any console/page error.
//
// Hold the GPU slot when running on this machine:
//   ~/.local/bin/heavy run astro-smoke gpu -- node tools/smoke.mjs
//
// Options:
//   --no-build          Reuse an already built site directory
//   --site <dir>        Built site directory (default: out/site)
//   --hybrids <n>       Number of hybrids to verify (default: 20)
//   --timeout <ms>      Grow timeout per wall phase in ms (default: 180000)
//   --min-pixels <n>    Minimum plant pixels required per card (default: 20)
//   --chrome <path>     Path to installed Chrome binary (or CHROME_PATH env var)
//   --headed            Run Chrome with a visible window for debugging
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = {}
for (let i = 2; i < process.argv.length; i++) {
  const token = process.argv[i]
  if (!token.startsWith('--')) continue
  const key = token.slice(2)
  const next = process.argv[i + 1]
  if (!next || next.startsWith('--')) args[key] = true
  else { args[key] = next; i++ }
}

const siteDir = resolve(root, typeof args.site === 'string' ? args.site : 'out/site')
const hybridCount = Math.max(20, Number(args.hybrids ?? 20) || 20)
const timeoutMs = Math.max(10000, Number(args.timeout ?? 180000) || 180000)
const minPixels = Math.max(1, Number(args['min-pixels'] ?? 20) || 20)
const headed = !!args.headed

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.wasm': 'application/wasm',
  '.ico': 'image/x-icon',
}

function findChrome() {
  const explicit = typeof args.chrome === 'string' ? args.chrome : process.env.CHROME_PATH
  if (explicit) {
    if (!existsSync(explicit)) throw new Error(`Chrome binary not found at ${explicit}`)
    return explicit
  }
  const candidates = process.platform === 'darwin'
    ? [
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
    ]
    : [
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
    ]
  return candidates.find(p => existsSync(p)) ?? null
}

function serveSite(dir) {
  return new Promise((res, rej) => {
    const server = createServer(async (req, reply) => {
      try {
        const pathname = decodeURIComponent((req.url ?? '/').split('?')[0])
        const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
        const full = resolve(dir, rel)
        if (!full.startsWith(dir + '/') && full !== dir) {
          reply.writeHead(403).end('Forbidden')
          return
        }
        const info = await stat(full).catch(() => null)
        const target = info?.isDirectory() ? join(full, 'index.html') : full
        const body = await readFile(target)
        reply.writeHead(200, {
          'content-type': MIME[extname(target)] ?? 'application/octet-stream',
          'cache-control': 'no-store',
        })
        reply.end(body)
      } catch {
        reply.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found')
      }
    })
    server.on('error', rej)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      res({ server, url: `http://127.0.0.1:${addr.port}` })
    })
  })
}

async function waitForWallSettled(page) {
  await page.evaluate(() => new Promise(resolve => {
    let prev = null, stable = 0, frames = 0
    const step = () => {
      const first = document.querySelector('#wall article:not([hidden])')
      const top = first ? first.getBoundingClientRect().top : 0
      if (prev !== null && Math.abs(top - prev) < 0.5) stable++
      else stable = 0
      prev = top
      frames++
      if (stable >= 3 || frames >= 45) requestAnimationFrame(() => requestAnimationFrame(resolve))
      else requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }))
}

async function waitForWallGrown(page, expectedMin, timeout) {
  await page.waitForFunction(min => {
    const all = document.querySelectorAll('#wall article')
    if (all.length < min) return false
    return document.querySelectorAll('#wall article:not(.ready):not(.failed)').length === 0
  }, expectedMin, { timeout })
}

/** Measure plant pixels per visible card using direct WebGPU canvas readback, with PNG screenshot fallback. */
async function measureVisibleCards(page, wantIndices, minPix) {
  // Fast path: synchronous render + 2D drawImage inside the page (same pattern as studio/stage.js snapshot()).
  const fast = await page.evaluate(({ indices, minPix }) => {
    const canvas = document.querySelector('canvas')
    const stage = window.studio?.stage
    if (!canvas || !stage) return { fallback: true }

    const cr = canvas.getBoundingClientRect()
    const w = canvas.width, h = canvas.height
    if (!w || !h || !cr.width || !cr.height) return { fallback: true }

    const sx = w / cr.width, sy = h / cr.height
    const cards = []
    for (const idx of indices) {
      const el = document.querySelector(`#wall article[data-index="${idx}"]`)
      if (!el || el.hidden) continue
      const r = el.getBoundingClientRect()
      if (r.width < 10 || r.height < 10) continue
      cards.push({
        index: idx,
        family: el.dataset.family || '',
        seed: el.dataset.seed || '',
        name: el.querySelector('.name span')?.textContent || '',
        failed: el.classList.contains('failed'),
        rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      })
    }
    if (!cards.length) return { fallback: false, results: [] }

    const grab = () => {
      stage.pipeline.render()
      const off = document.createElement('canvas')
      off.width = w; off.height = h
      const ctx = off.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(canvas, 0, 0)
      return ctx.getImageData(0, 0, w, h).data
    }

    const withPlants = grab()
    let nonZeroAlpha = 0
    for (let i = 3; i < withPlants.length; i += 4096) if (withPlants[i] > 0) nonZeroAlpha++
    if (!nonZeroAlpha) return { fallback: true, cards }

    const hidden = []
    let emptyShelf
    try {
      stage.scene.traverse(o => {
        if (o.userData?.plant) { hidden.push([o, o.visible]); o.visible = false }
      })
      emptyShelf = grab()
    } finally {
      for (const [o, vis] of hidden) o.visible = vis
      stage.pipeline.render()
    }

    const results = cards.map(c => {
      if (c.failed) return { ...c, pixels: 0, ok: false, reason: 'failed to grow' }
      const x0 = Math.max(0, Math.floor((c.rect.left - cr.left + c.rect.width * 0.04) * sx))
      const x1 = Math.min(w, Math.ceil((c.rect.left - cr.left + c.rect.width * 0.96) * sx))
      const y0 = Math.max(0, Math.floor((c.rect.top - cr.top + c.rect.height * 0.04) * sy))
      const y1 = Math.min(h, Math.ceil((c.rect.top - cr.top + c.rect.height * 0.92) * sy))
      let pixels = 0
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = (y * w + x) * 4
          const diff =
            Math.abs(withPlants[p] - emptyShelf[p]) +
            Math.abs(withPlants[p + 1] - emptyShelf[p + 1]) +
            Math.abs(withPlants[p + 2] - emptyShelf[p + 2])
          if (diff > 15) pixels++
        }
      }
      return { ...c, pixels, ok: pixels >= minPix, reason: pixels < minPix ? `blank (${pixels} px)` : '' }
    })
    return { fallback: false, results }
  }, { indices: wantIndices, minPix })

  if (!fast.fallback) return fast.results

  // Fallback path: capture compositor screenshots with DOM overlays hidden (visibility: hidden preserves layout).
  const cards = fast.cards ?? []
  if (!cards.length) return []

  const setOverlays = hide => page.evaluate(h => {
    for (const id of ['wall', 'reviewbar', 'note', 'tools', 'south', 'toprow', 'label', 'verdict', 'guide', 'edit', 'dock']) {
      const e = document.getElementById(id)
      if (e) e.style.visibility = h ? 'hidden' : ''
    }
  }, hide)

  const setPlantsVisible = visible => page.evaluate(v => {
    const stage = window.studio?.stage
    if (!stage) return
    stage.scene.traverse(o => { if (o.userData?.plant) o.visible = v })
    stage.pipeline.render()
  }, visible)

  let pngWith, pngEmpty
  try {
    await setOverlays(true)
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    pngWith = await page.screenshot({ type: 'png' })
    await setPlantsVisible(false)
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
    pngEmpty = await page.screenshot({ type: 'png' })
  } finally {
    await setPlantsVisible(true)
    await setOverlays(false)
  }

  return page.evaluate(async ({ cards, b64With, b64Empty, minPix }) => {
    const decode = async b64 => {
      const bin = atob(b64), bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
      const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
      const ctx = c.getContext('2d', { willReadFrequently: true })
      ctx.drawImage(bmp, 0, 0); bmp.close()
      return { w: c.width, h: c.height, data: ctx.getImageData(0, 0, c.width, c.height).data }
    }
    const A = await decode(b64With), B = await decode(b64Empty)
    const sx = A.w / innerWidth, sy = A.h / innerHeight
    return cards.map(c => {
      if (c.failed) return { ...c, pixels: 0, ok: false, reason: 'failed to grow' }
      const x0 = Math.max(0, Math.floor((c.rect.left + c.rect.width * 0.04) * sx))
      const x1 = Math.min(A.w, Math.ceil((c.rect.left + c.rect.width * 0.96) * sx))
      const y0 = Math.max(0, Math.floor((c.rect.top + c.rect.height * 0.04) * sy))
      const y1 = Math.min(A.h, Math.ceil((c.rect.top + c.rect.height * 0.92) * sy))
      let pixels = 0
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const p = (y * A.w + x) * 4
          const diff =
            Math.abs(A.data[p] - B.data[p]) +
            Math.abs(A.data[p + 1] - B.data[p + 1]) +
            Math.abs(A.data[p + 2] - B.data[p + 2])
          if (diff > 15) pixels++
        }
      }
      return { ...c, pixels, ok: pixels >= minPix, reason: pixels < minPix ? `blank (${pixels} px)` : '' }
    })
  }, {
    cards,
    b64With: pngWith.toString('base64'),
    b64Empty: pngEmpty.toString('base64'),
    minPix,
  })
}

/** Sweep every card on the currently open Review wall and verify every card draws visible pixels. */
async function auditWall(page, label, expectedMin) {
  const t0 = performance.now()
  await waitForWallGrown(page, expectedMin, timeoutMs)
  const growSec = ((performance.now() - t0) / 1000).toFixed(1)

  const total = await page.evaluate(() => document.querySelectorAll('#wall article').length)
  const checked = new Map()

  const collectOnScreen = async () => {
    const visible = await page.evaluate(done => {
      const doneSet = new Set(done)
      const out = []
      for (const el of document.querySelectorAll('#wall article:not([hidden])')) {
        const idx = Number(el.dataset.index)
        if (doneSet.has(idx)) continue
        const r = el.getBoundingClientRect()
        if (r.top >= 48 && r.bottom <= innerHeight - 6 && r.left >= -4 && r.right <= innerWidth + 4) out.push(idx)
      }
      return out
    }, [...checked.keys()])
    if (!visible.length) return 0
    const res = await measureVisibleCards(page, visible, minPixels)
    for (const r of res) checked.set(r.index, r)
    return res.length
  }

  // Sweep top-to-bottom in viewport increments.
  let idleSteps = 0
  for (let step = 0; step < Math.ceil(total / 2) + 12 && checked.size < total && idleSteps < 3; step++) {
    await waitForWallSettled(page)
    const gained = await collectOnScreen()
    if (checked.size >= total) break
    const before = await page.evaluate(() => {
      const first = document.querySelector('#wall article:not([hidden])')
      const snap = { index: first?.dataset.index ?? '', top: first ? first.getBoundingClientRect().top : 0 }
      window.studio.stage.scroll(Math.round(innerHeight * 0.55))
      return snap
    })
    await waitForWallSettled(page)
    const after = await page.evaluate(() => {
      const first = document.querySelector('#wall article:not([hidden])')
      return { index: first?.dataset.index ?? '', top: first ? first.getBoundingClientRect().top : 0 }
    })
    if (gained === 0 && after.index === before.index && Math.abs(after.top - before.top) < 1) idleSteps++
    else idleSteps = 0
  }

  // Reveal any remaining edge/partial cards individually so 100% of cards are verified.
  for (let idx = 0; idx < total; idx++) {
    if (checked.has(idx)) continue
    await page.evaluate(i => window.studio.stage.reveal(i), idx)
    await waitForWallSettled(page)
    const res = await measureVisibleCards(page, [idx], minPixels)
    for (const r of res) checked.set(r.index, r)
  }

  const bad = []
  for (let idx = 0; idx < total; idx++) {
    const r = checked.get(idx)
    if (!r) bad.push({ index: idx, family: '?', name: '?', seed: '?', reason: 'not measured on screen' })
    else if (!r.ok) bad.push(r)
  }

  console.log(`[smoke:${label}] ${total} cards grown in ${growSec}s, ${checked.size}/${total} measured, ${bad.length} problem(s)`)
  for (const b of bad) {
    console.error(`  FAIL #${b.index} ${b.family} "${b.name}" seed=${b.seed}: ${b.reason}`)
  }
  return { total, checked: checked.size, bad }
}

async function main() {
  if (!args['no-build']) {
    console.log(`[smoke] building site into ${siteDir}`)
    execFileSync(process.execPath, [join(root, 'tools/site.mjs'), '--out', siteDir], { stdio: 'inherit' })
  } else if (!existsSync(join(siteDir, 'index.html'))) {
    throw new Error(`--no-build set, but ${join(siteDir, 'index.html')} does not exist`)
  }

  const { server, url } = await serveSite(siteDir)
  let browser = null
  const errors = []

  try {
    const executablePath = findChrome()
    const chromeArgs = [
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--disable-gpu-sandbox',
      '--no-first-run',
      '--no-default-browser-check',
      ...(process.platform === 'linux'
        ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan']
        : process.platform === 'darwin'
          ? ['--use-gl=angle', '--use-angle=metal']
          : []),
    ]

    const launchOpts = {
      headless: !headed,
      args: chromeArgs,
      ...(executablePath ? { executablePath } : { channel: 'chrome' }),
    }
    console.log(`[smoke] launching Chrome (${executablePath ?? 'channel:chrome'}, headless=${!headed})`)
    browser = await chromium.launch(launchOpts)
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1 })
    const page = await context.newPage()

    page.on('pageerror', err => errors.push(`pageerror: ${err.message}`))
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(`console.error: ${msg.text()}`)
    })

    await page.goto(`${url}/#review=all`, { waitUntil: 'domcontentloaded', timeout: 30000 })
    const gpuOk = await page.evaluate(async () => {
      if (!navigator.gpu) return { ok: false, why: 'navigator.gpu unavailable' }
      const adapter = await navigator.gpu.requestAdapter()
      return adapter ? { ok: true, info: adapter.info?.description || 'WebGPU adapter' } : { ok: false, why: 'requestAdapter() returned null' }
    })
    if (!gpuOk.ok) throw new Error(`WebGPU unavailable in headless Chrome: ${gpuOk.why}`)
    console.log(`[smoke] WebGPU ready (${gpuOk.info})`)

    await page.waitForFunction(() => Boolean(window.studio?.stage && window.studio?.wall), null, { timeout: 30000 })

    // 1. Every family on the Review wall.
    const families = await auditWall(page, 'families', 1)

    // 2. At least 20 hybrids (spliced chimeras, grammar plants, named species) on the Review wall.
    await page.evaluate(n => { void window.studio.wall.show('hybrids', undefined, n) }, hybridCount)
    const hybrids = await auditWall(page, 'hybrids', hybridCount)

    if (errors.length) {
      console.error(`[smoke] ${errors.length} browser error(s):`)
      for (const e of errors) console.error(`  ${e}`)
    }

    const totalBad = families.bad.length + hybrids.bad.length + errors.length
    if (totalBad > 0) {
      process.exitCode = 1
      console.error(`[smoke] FAILED (${families.bad.length} family card issues, ${hybrids.bad.length} hybrid card issues, ${errors.length} browser errors)`)
    } else {
      console.log(`[smoke] PASSED (${families.total} families + ${hybrids.total} hybrids rendered with 0 blanks and 0 errors)`)
    }
  } finally {
    if (browser) await browser.close().catch(() => {})
    await new Promise(r => server.close(r))
  }
}

main().catch(err => {
  console.error(`[smoke] ${err.stack || err.message}`)
  process.exitCode = 1
})
