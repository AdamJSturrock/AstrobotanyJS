#!/usr/bin/env python3
"""Open pages on WebGPU, drawn in software, and see what they really draw. Headless Chrome cannot show a WebGPU canvas, so the page
is handed a texture of ours to draw on, and that is what gets saved. Prints every error of the page and of the graphics layer.
    node tools/serve.mjs 5612 &
    python3 tools/webgpu-look.py out/gpu fx.html?few=2 twins.html ...      # pages of examples/, or a whole address"""
import base64, json, os, re, sys, time
from playwright.sync_api import sync_playwright
PORT = os.environ.get('PORT', '5612'); WAIT = float(os.environ.get('WAIT', '90')); SIZE = [int(x) for x in os.environ.get('SIZE', '360x690').split('x')]
HOOK = """(() => {
  if (!navigator.gpu) return
  const look = window.__gpu = { errors: [], frames: 0, texture: null, device: null }, C = GPUCanvasContext.prototype, configure = C.configure, made = new WeakMap()
  C.configure = function (o) { made.set(this, { o }); look.device = o.device; o.device.addEventListener('uncapturederror', e => { if (look.errors.length < 20) look.errors.push(e.error.message.slice(0, 700)) }); o.device.lost.then(i => look.errors.push('LOST ' + i.reason + ' ' + i.message)); return configure.call(this, o) }
  C.getCurrentTexture = function () {
    const m = made.get(this), w = this.canvas.width, h = this.canvas.height
    if (!m.t || m.t.width !== w || m.t.height !== h) { m.t = m.o.device.createTexture({ size: [w, h], format: m.o.format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); }
    look.frames++; if (!look.texture || w * h >= look.texture.width * look.texture.height) look.texture = m.t; return m.t
  }
  // One frame at a time: the next waits until this one is drawn, or thousands would queue up behind the slow software.
  const raf = window.requestAnimationFrame.bind(window), waiting = new Map(); let ids = 1
  window.requestAnimationFrame = f => { const id = ids++; waiting.set(id, f); Promise.resolve(look.device?.queue.onSubmittedWorkDone()).catch(() => {}).then(() => raf(t => { if (look.hold) return; const g = waiting.get(id); waiting.delete(id); g?.(t) })); return id }; window.cancelAnimationFrame = id => waiting.delete(id)
  look.read = async () => {
    look.hold = true; const t = look.texture; if (!t) return null; const half = t.format === 'rgba16float', B = half ? 8 : 4, row = Math.ceil(t.width * B / 256) * 256, d = look.device, b = d.createBuffer({ size: row * t.height, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ }), e = d.createCommandEncoder()
    e.copyTextureToBuffer({ texture: t }, { buffer: b, bytesPerRow: row }, [t.width, t.height]); d.queue.submit([e.finish()]); await b.mapAsync(GPUMapMode.READ); const raw = b.getMappedRange(), c = document.createElement('canvas'); c.width = t.width; c.height = t.height; const x = c.getContext('2d'), im = x.createImageData(t.width, t.height), P = im.data
    const un = v => { const s = v >> 15 ? -1 : 1, e = v >> 10 & 31, f = v & 1023; return s * (e ? 2 ** (e - 15) * (1 + f / 1024) : f * 2 ** -24) }, A = half ? new Uint16Array(raw) : new Uint8Array(raw), swap = t.format.startsWith('bgra'); let least = 255, most = 0
    for (let j = 0; j < t.height; j++) for (let i = 0; i < t.width; i++) { const k = (j * t.width + i) * 4; for (let q = 0; q < 3; q++) { const v = half ? Math.min(255, Math.max(0, un(A[j * row / 2 + i * 4 + q]) * 255)) : A[j * row + i * 4 + (swap ? 2 - q : q)]; P[k + q] = v; least = Math.min(least, v); most = Math.max(most, v) } P[k + 3] = 255 }
    b.unmap(); x.putImageData(im, 0, 0); return { url: c.toDataURL('image/jpeg', 0.9), range: [least, most], frames: look.frames }
  }
})()"""
out, pages = sys.argv[1], sys.argv[2:]; os.makedirs(out, exist_ok=True); bad = 0
with sync_playwright() as p:
    for page in pages:
        url = page if page.startswith('http') else f'http://localhost:{PORT}/examples/{page}'; name = re.sub(r'\W+', '-', page.split('//')[-1]).strip('-')[:60]
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU'])
        c = b.new_context(viewport={'width': SIZE[0], 'height': SIZE[1]}, is_mobile=SIZE[0] < 700, has_touch=SIZE[0] < 700); pg = c.new_page(); said = []; note = lambda s: said.append(s[:500]) if s[:500] not in said else None
        pg.on('console', lambda m: note(m.type + ' ' + m.text) if m.type == 'error' and '404' not in m.text else None); pg.on('pageerror', lambda e: note('PAGE ' + str(e))); pg.add_init_script(HOOK)
        got = None; t = time.time()
        try:
            pg.goto(url, timeout=60000); last = 0
            while time.time() - t < WAIT: # until it has drawn a while, and says it is ready if it ever says so
                pg.wait_for_timeout(3000); s = pg.evaluate('({ f: window.__gpu?.frames ?? -1, r: !!(window.ready || document.body?.dataset.ready) })')
                if (s['r'] and s['f'] > 8): break
                last = s['f']
            pg.wait_for_timeout(4000); got = pg.evaluate('window.__gpu?.read ? Promise.race([window.__gpu.read(), new Promise(r => setTimeout(() => r(null), 60000))]) : null'); note_errors = pg.evaluate('window.__gpu?.errors ?? []')
            for e in note_errors: note('GPU ' + e)
            if got: open(f'{out}/{name}.jpg', 'wb').write(base64.b64decode(got['url'].split(',')[1]))
        except Exception as e: note('TOOL ' + str(e))
        blank = not got or got['range'][1] - got['range'][0] < 24; bad += blank or any(s.startswith(('PAGE', 'GPU')) for s in said)
        print(f"{'BLANK' if blank else 'drawn'} {page} {round(time.time() - t)} s, frames {got and got['frames']}, range {got and got['range']}, {len(said)} messages", flush=True)
        for s in said[:6]: print('   ' + s.replace('\n', ' ')[:420], flush=True)
        b.close()
sys.exit(1 if bad else 0)
