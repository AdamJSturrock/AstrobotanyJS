#!/usr/bin/env python3
"""A film strip of the flight through the gorge, on WebGPU drawn in software, from one page that grows its place once.
    node tools/serve.mjs 5612 &
    python3 tools/gorge-strip.py out/strip "quality=low&seed=4" 0,6,12,18,24        # seconds of the flight; prints what each frame draws
    DEEP=1 waits for the reef below, so the flight dives; d-1 and u+2 are seconds from going under and from coming up   ROOT=http://localhost:5612/gorge/ SIZE=390x844 COLUMNS=6 ..."""
import base64, os, re, sys, time
from playwright.sync_api import sync_playwright
here = os.path.dirname(os.path.abspath(__file__)); HOOK = re.search(r'HOOK = """(.*?)"""', open(os.path.join(here, 'webgpu-look.py')).read(), re.S).group(1).replace('raf(t => { if (look.hold) return;', 'raf(function go(t) { if (look.hold) return void raf(go);')
out, query, times = sys.argv[1], sys.argv[2], sys.argv[3].split(','); W, H = [int(v) for v in os.environ.get('SIZE', '390x844').split('x')]; root = os.environ.get('ROOT', f"http://localhost:{os.environ.get('PORT', '5612')}/examples/gorge.html"); os.makedirs(out, exist_ok=True); shots = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU'])
    c = b.new_context(viewport={'width': W, 'height': H}, is_mobile=W < 700, has_touch=W < 700); pg = c.new_page(); said = set(); pg.on('console', lambda m: said.add(m.type + ' ' + m.text[:300]) if m.type == 'error' and '404' not in m.text else None); pg.on('pageerror', lambda e: said.add('PAGE ' + str(e)[:300])); pg.add_init_script(HOOK); t0 = time.time()
    pg.goto(f'{root}?still&{query}', timeout=60000); pg.wait_for_function('window.ready === true', timeout=float(os.environ.get('WAIT', '400')) * 1000); os.environ.get('DEEP') and pg.wait_for_function('window.deep === true', timeout=400000); print(f"first picture after {pg.evaluate('window.first')} ms, all of it after {round(time.time() - t0)} s", flush=True)
    dive = pg.evaluate('window.pilot.flight.dive') or [0, 0]; print('dive', dive); times = [dive[0] + float(t[1:]) if t[0] == 'd' else dive[1] + float(t[1:]) if t[0] == 'u' else float(t) for t in times]
    for i, t in enumerate(times):
        f = pg.evaluate("t => { const g = window.gorge; window.__gpu.hold = false; g.seek(t); return window.__gpu.frames }", t); end = time.time() + 90
        pg.evaluate("() => { window.requestAnimationFrame(() => {}) }")
        while time.time() < end and pg.evaluate('window.__gpu.frames') < f + 4: pg.wait_for_timeout(300)
        s = pg.evaluate("() => { const g = window.gorge, s = g.place.stats(), r = g.renderer.info.render; return { ...s, draws: r.drawCalls, shown: (() => { let n = 0; g.place.group.traverseVisible(o => { if (o.isMesh && (o.geometry.instanceCount ?? 1) > 0) n++ }); return n })(), all: r.triangles, at: window.pilot.at.slice(0, 3).map(v => +v.toFixed(1)) } }"); got = pg.evaluate("window.__gpu.read().then(r => { window.__gpu.hold = false; return r })"); name = f'{out}/{i:02d}.jpg'; open(name, 'wb').write(base64.b64decode(got['url'].split(',')[1])); shots.append(name); print(f"{t:5.1f} s at {s['at']}: {s['all']} triangles drawn, {s['draws']} draws of {s['shown']} meshes, chosen {s['triangles']}, cards {s['cards']}, meshes {s['meshes']}", flush=True)
    for e in pg.evaluate('window.__gpu.errors'): said.add('GPU ' + e[:300])
    for s in list(said)[:8]: print('   ' + s)
    b.close()
from PIL import Image
n = int(os.environ.get('COLUMNS', '6')); pics = [Image.open(s) for s in shots]; w, h = pics[0].size; k = min(1, 2400 / (w * n)); w, h = int(w * k), int(h * k); sheet = Image.new('RGB', (w * n, h * ((len(pics) + n - 1) // n)))
for i, q in enumerate(pics): sheet.paste(q.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
sheet.save(f'{out}/strip.png'); sys.exit(1 if said else 0)
