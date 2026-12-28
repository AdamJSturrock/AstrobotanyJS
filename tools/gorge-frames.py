#!/usr/bin/env python3
"""Proves that the gorge keeps reaching the screen while the reef below is made ready behind it: counts the pictures the page really hands to the screen (getCurrentTexture), every five seconds, on WebGPU.
    node tools/serve.mjs 5612 &
    python3 tools/gorge-frames.py "quality=low&seed=4&fly=0" 60 5        # seconds to watch after the reef has begun to grow, and how many times
Fails if a frame the page drew did not reach the screen."""
import os, re, sys, time
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); query, long, runs = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); W, H = [int(v) for v in os.environ.get('SIZE', '195x422').split('x')]; root = os.environ.get('ROOT', f"http://localhost:{os.environ.get('PORT', '5612')}/examples/gorge.html"); bad = 0
ASIDE = """(() => { if (!navigator.gpu) return; const C = GPUCanvasContext.prototype, cfg = C.configure, made = new WeakMap(); C.configure = function (o) { made.set(this, { o }); return cfg.call(this, o) }; C.getCurrentTexture = function () { const m = made.get(this), w = this.canvas.width, h = this.canvas.height; if (!m.t || m.t.width !== w || m.t.height !== h) { m.t?.destroy(); m.t = m.o.device.createTexture({ size: [w, h], format: m.o.format, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }) } return m.t } })()""" if os.environ.get('ASIDE') else ''  # ASIDE=1: draws into a texture instead of the canvas, for machines whose browser cannot make a canvas for WebGPU without a screen (GitHub's)
COUNT = """(() => { if (!navigator.gpu) return; const n = window.__n = { got: 0, raf: 0, off: 0 }, P = GPUCanvasContext.prototype, own = P.getCurrentTexture; P.getCurrentTexture = function () { n.got++; return own.call(this) }; const raf = window.requestAnimationFrame.bind(window); let dev = null; const cfg = P.configure; P.configure = function (o) { dev = o.device; return cfg.call(this, o) }; window.requestAnimationFrame = f => raf(async t => { try { await dev?.queue.onSubmittedWorkDone() } catch {} n.raf++; f(performance.now()) }) })()"""
with sync_playwright() as p:
    for run in range(runs):
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU']); pg = b.new_context(viewport={'width': W, 'height': H}, is_mobile=True, has_touch=True).new_page(); said = set(); pg.on('pageerror', lambda e: said.add(str(e)[:200])); pg.on('console', lambda m: said.add(m.text[:200]) if m.type == 'error' and '404' not in m.text else None); pg.add_init_script(ASIDE + ";" + COUNT)
        pg.goto(f'{root}?{query}', timeout=60000); pg.wait_for_function('window.first', timeout=300000); marks = []; t0 = time.time(); deep = None; crossed = 0; under = False; held = 0
        while time.time() - t0 < 400:
            s = pg.evaluate('({ ...window.__n, drew: window.drew, deep: window.deep, y: window.pilot.at[1], t: window.pilot.t })'); marks.append(s); now = s['y'] < 0; crossed += now != under; under = now
            if s['deep'] and deep is None: deep = time.time()
            if deep and time.time() - deep > long: break
            pg.wait_for_timeout(5000)
        gaps = [(a, c) for a, c in zip(marks, marks[1:]) if c['drew'] - a['drew'] > 0 and c['got'] - a['got'] < c['drew'] - a['drew']]; ok = not gaps and deep is not None and not said; bad += not ok
        print(f"{'ok  ' if ok else 'FAIL'} run {run + 1}: {marks[-1]['got']} pictures on the screen for {marks[-1]['drew']} frames in {round(time.time() - t0)} s, the reef ready after {round(deep - t0) if deep else None} s, {crossed} times through the surface, {len(gaps)} stretches where a frame did not reach it {[(round(a['t']), a['got'], c['got'], a['drew'], c['drew']) for a, c in gaps[:4]]} {list(said)[:3] or ''}", flush=True); b.close()
sys.exit(1 if bad else 0)
