#!/usr/bin/env node
// Records the trailer (docs/TRAILER.md, trailer/) with headless Chrome and WebGPU, one exact frame at a time on the trailer's
// own clock, never real time, then encodes it with ffmpeg. A GPU job: needs Chrome and puppeteer-core (npm i --no-save puppeteer-core).
//   node tools/trailer.mjs [--out out/trailer] [--size 1920x1080] [--fps 60] [--shot <id>] [--preview] [--keep] [--no-build]
//   default    1920x1080 at 60 fps, H.264 -> <out>/trailer.mp4
//   --size     3840x2160 for 4K
//   --preview  960x540 at 12 fps, the plants at low detail, and a contact sheet per shot (<out>/sheets/<shot>.jpg)
//   --shot     one shot only          --keep  keep the PNG frames          --no-build  serve the site already in out/trailer-site
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2), has = k => args.includes(k), opt = (name, fallback) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback }
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), preview = has('--preview')
const out = path.resolve(opt('--out', preview ? 'out/trailer-preview' : 'out/trailer')), frames = path.join(out, 'frames'), site = path.join(root, 'out/trailer-site')
const [W, H] = opt('--size', preview ? '960x540' : '1920x1080').split('x').map(Number), fps = +opt('--fps', preview ? 12 : 60), shot = opt('--shot', null)
fs.rmSync(frames, { recursive: true, force: true }); fs.mkdirSync(frames, { recursive: true })

// The built site, as GitHub Pages serves it.
if (!has('--no-build')) execFileSync(process.execPath, [path.join(root, 'tools/site.mjs'), '--out', site], { stdio: 'inherit' })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' }
const server = http.createServer((req, res) => {
  const name = decodeURIComponent(new URL(req.url, 'http://x').pathname), file = path.join(site, name.endsWith('/') ? `${name}index.html` : name)
  if (!file.startsWith(site) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'content-type': types[path.extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(file).pipe(res)
})
await new Promise(done => server.listen(0, '127.0.0.1', done))

const { default: puppeteer } = await import('puppeteer-core')
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new', pipe: true, protocolTimeout: 1800000,
  args: ['--no-sandbox', '--mute-audio', '--enable-unsafe-webgpu', '--enable-features=Vulkan,WebGPUDeveloperFeatures', '--ignore-gpu-blocklist', '--use-angle=metal', `--window-size=${W},${H}`],
  defaultViewport: { width: W, height: H, deviceScaleFactor: 1 },
})
let failed = false
try {
  const page = await browser.newPage()
  page.on('console', m => { if (m.type() === 'info') console.log(`  ${m.text()}`); if (['error', 'warn', 'warning'].includes(m.type())) { failed ||= m.type() === 'error'; console.log(`[${m.type()}] ${m.text().slice(0, 800)}`) } })
  page.on('pageerror', e => { failed = true; console.log(`[pageerror] ${String(e).slice(0, 1500)}`) })
  const q = new URLSearchParams({ frame: 0, fps }); if (preview) q.set('preview', 1); if (shot) q.set('shot', shot)
  await page.goto(`http://127.0.0.1:${server.address().port}/trailer/index.html?${q}`)
  const t0 = Date.now()
  await page.waitForFunction(() => window.trailer, { timeout: 120000 })
  await page.evaluate(() => window.trailer.ready())
  const { duration, shots, buildMs } = await page.evaluate(() => ({ duration: window.trailer.duration, shots: window.trailer.shots, buildMs: window.trailer.buildMs }))
  console.log(`ready in ${((Date.now() - t0) / 1000).toFixed(1)} s: ${duration.toFixed(2)} s of trailer, ${shots.length} shots, grown in`, JSON.stringify(buildMs))

  const total = Math.round(duration * fps), per = Object.fromEntries(shots.map(s => [s.id, { frames: 0, ms: 0, first: null }]))
  for (let n = 0; n < total; n++) {
    const t = n / fps, s = shots.find(x => t < x.end) ?? shots.at(-1), a = Date.now()
    await page.evaluate(t => window.trailer.seek(t), t)
    await page.screenshot({ path: path.join(frames, `f${String(n).padStart(5, '0')}.png`), type: 'png', optimizeForSpeed: true })
    const p = per[s.id]; p.frames++; p.ms += Date.now() - a; p.first ??= n
    if (n % (fps * 2) === 0) console.log(`  ${t.toFixed(1)} s  ${s.id}  frame ${n}/${total}`)
  }
  console.log('\nshot        frames   ms/frame')
  for (const [id, p] of Object.entries(per)) console.log(`${id.padEnd(12)}${String(p.frames).padStart(6)}   ${(p.ms / Math.max(1, p.frames)).toFixed(0).padStart(6)}`)

  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' })
  const movie = path.join(out, shot ? `trailer-${shot}.mp4` : 'trailer.mp4')
  ff('-framerate', String(fps), '-i', path.join(frames, 'f%05d.png'), '-c:v', 'libx264', '-preset', preview ? 'veryfast' : 'slow', '-crf', preview ? '23' : '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', movie)
  // The music (trailer/music.mp3), when there is a track and this is the whole cut: AAC, faded out over the last 1.5 s.
  const music = path.join(root, 'trailer/music.mp3')
  if (!shot && fs.existsSync(music)) {
    const silent = movie.replace(/\.mp4$/, '-silent.mp4'); fs.renameSync(movie, silent)
    ff('-i', silent, '-i', music, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-af', `afade=t=out:st=${(duration - 1.5).toFixed(3)}:d=1.5`, '-t', duration.toFixed(3), '-movflags', '+faststart', movie)
    fs.rmSync(silent)
  }
  console.log('movie', movie)
  if (preview) {
    // A contact sheet per shot: twelve frames spread across it, in order, left to right.
    fs.mkdirSync(path.join(out, 'sheets'), { recursive: true })
    for (const [id, p] of Object.entries(per)) {
      const step = Math.max(1, Math.floor(p.frames / 12)), sheet = path.join(out, 'sheets', `${String(shots.findIndex(s => s.id === id)).padStart(2, '0')}-${id}.jpg`)
      ff('-start_number', String(p.first), '-i', path.join(frames, 'f%05d.png'), '-frames:v', '1', '-vf', `select='not(mod(n\\,${step}))*lt(n\\,${p.frames})',scale=480:-1,tile=4x3:padding=4:color=white`, '-update', '1', sheet)
      console.log('sheet', sheet)
    }
  }
  if (!has('--keep') && !preview) fs.rmSync(frames, { recursive: true, force: true })
} finally { await browser.close(); server.close() }
console.log(failed ? 'FAILED (errors above)' : 'ok')
process.exit(failed ? 1 : 0)
