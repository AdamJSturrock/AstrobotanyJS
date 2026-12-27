#!/usr/bin/env node
// Pictures of fine surfaces from the real shader, in Chrome with WebGL 2 (works without a graphics card).
//   node tools/surface-shots.mjs [out/surfaces] [--chrome /usr/bin/google-chrome]
// Writes before-after.png (8 plants close up, bare above, dressed below), hero-phone.png, hero-wide.png, night.png and close.png.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2), flag = args.indexOf('--chrome'), chrome = flag < 0 ? process.env.CHROME_PATH ?? ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find(existsSync) : args[flag + 1], out = resolve(args[0]?.startsWith('--') || !args[0] ? 'out/surfaces' : args[0]), PORT = 5438
const EIGHT = [['gillcap', 3, 0.7, 0.9], ['honeymorel', 3, 0.6, 0.9], ['staghorn', 2, 0.5, 0.8], ['geodepod', 3, 0.7, 1.2], ['inkpalm', 3, 0.45, 0.9], ['kinenglishoak', 3, 0.2, 0.7], ['cactusstar', 3, 0.5, 1.5], ['netwood', 25, 0.45, 1]]
const WIDE = [['kinenglishoak', 3, -1.5, -0.5, 1.9], ['honeymorel', 3, -0.62, 0.25, 0.85], ['gillcap', 3, 0.12, 0.35, 0.8], ['geodepod', 3, 0.85, 0.2, 1], ['inkpalm', 3, 1.55, -0.6, 1.8], ['staghorn', 2, 0.35, -0.8, 1.7]]
mkdirSync(out, { recursive: true }); const server = spawn(process.execPath, [fileURLToPath(new URL('serve.mjs', import.meta.url)), String(PORT)], { stdio: 'ignore' }); await new Promise(f => setTimeout(f, 1000))
const browser = await chromium.launch({ executablePath: chrome, args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 380, height: 460 } }); await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', { get: () => undefined })); page.on('pageerror', e => { console.error('page error:', e.message); process.exitCode = 1 })
  await page.goto(`http://localhost:${PORT}/examples/surfaces.html?tool=1`, { timeout: 240000 }); await page.waitForFunction('window.ready', null, { timeout: 300000 })
  const size = async (width, height) => { await page.setViewportSize({ width, height }); await page.waitForTimeout(300) }
  /** plants: [family, seed, x, z, size]; size 0 leaves it as tall as it grew, and at and from are then in plant heights. at, from: where to look and stand. -> a data URL */
  const shot = o => page.evaluate(async ({ plants, at, from, light, detail, surface }) => {
    const S = window.surfaces; S.set({ plant: 0, light }); let whole = 1; for (const c of [...S.shown.children]) S.shown.remove(c)
    for (const [family, seed, x, z, k] of plants) { const m = S.createPlant({ family, seed }, { detail, surface }); const tall = m.userData.plant.hi[1]; if (k) m.scale.setScalar(k / tall); else whole = tall; m.position.set(x, 0, z); S.shown.add(m) }
    S.set({ size: whole * Math.max(1, ...plants.map(p => p[4])) }); S.orbit.target.set(...at).multiplyScalar(whole); S.camera.position.set(...from).multiplyScalar(whole); S.orbit.update(); await S.surfacesReady(); S.frame(); await new Promise(f => setTimeout(f, 50)); S.frame(); return S.renderer.domElement.toDataURL('image/png')
  }, { light: 'low', detail: 0.6, surface: true, ...o })
  const one = (family, seed, y, z, o = {}) => shot({ plants: [[family, seed, 0, 0, 0]], at: [0, y, 0], from: [z * 0.4, y + 0.12, z], ...o }), save = (name, url) => { writeFileSync(join(out, name), Buffer.from(url.split(',')[1], 'base64')); console.log(join(out, name)) }
  const rows = []; for (const surface of [null, true]) for (const p of EIGHT) rows.push(await one(...p, { surface }))
  save('before-after.png', await page.evaluate(async ([urls, w, h]) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w * 8; c.height = h * 2; for (let i = 0; i < urls.length; i++) { const p = new Image(); p.src = urls[i]; await p.decode(); x.drawImage(p, i % 8 * w, Math.floor(i / 8) * h, w, h) } return c.toDataURL('image/png') }, [rows, 380, 460]))
  await size(780, 1400); save('hero-phone.png', await one('honeymorel', 3, 0.5, 1.25, { detail: 1 }))
  await size(1600, 1000); save('hero-wide.png', await shot({ plants: WIDE, at: [0, 0.5, 0], from: [0.3, 0.62, 2.9], detail: 0.8 }))
  await size(700, 700); save('night.png', await one('inkpalm', 3, 0.45, 0.7, { light: 'night', detail: 0.7 })); save('close.png', await one('gillcap', 3, 0.7, 0.6, { light: 'high', detail: 0.7 }))
} finally { await browser.close(); server.kill() }
