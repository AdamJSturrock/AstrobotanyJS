#!/usr/bin/env python3
"""Pictures of examples/press.html with a trail walked in, by WebGL2 in software:
    node tools/serve.mjs 5641 & python3 tools/press-look.py out/press [shots.json] [WxH]
shots: [{ "beds": "goo,tar", "at": "goo", "night": 0, "who": "paw", "walk": 3, "views": { "eye": null, "close": [dx, dy, dz, tx, ty, tz] } }]; a view is where the eye stands and what it looks at, from the walker's last print."""
import json, os, sys
from playwright.sync_api import sync_playwright
out = sys.argv[1]; shots = json.load(open(sys.argv[2])); W, H = [int(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '390x700').split('x')]; os.makedirs(out, exist_ok=True)
GO = """async ({ walk, hold }) => { const p = window.press; p.goal = { x: 0.15, z: p.walker.at.z - walk }; for (let i = 0; i < (hold ?? walk * 75 + 40); i++) p.tick(1 / 60, false); return { js: p.cost.js, at: p.walker.at.toArray(), stats: p.press.stats() } }"""
VIEW = """v => { const p = window.press, w = p.walker.at; if (v) { p.walker.group.visible = !v[6]; p.camera.position.set(w.x + v[0], w.y + v[1], w.z + v[2]); p.camera.lookAt(w.x + v[3], w.y + v[4], w.z + v[5]); p.camera.updateMatrixWorld() } p.draw(); p.draw(); p.walker.group.visible = true }"""
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for n, s in enumerate(shots):
        c = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=float(os.environ.get('DPR', '1'))); g = c.new_page(); g.add_init_script("Object.defineProperty(navigator,'gpu',{get:()=>undefined})")
        g.on('console', lambda m: print('  ', m.type, m.text[:600]) if m.type in ('error', 'warning') and '404' not in m.text else None); g.on('pageerror', lambda e: print('   PAGE', str(e)[:800]))
        g.goto(f"http://localhost:{os.environ.get('PORT', '5641')}/examples/press.html?still&beds={s.get('beds', '')}&at={s.get('at', '')}&who={s.get('who', 'paw')}{'&night' if s.get('night') else ''}{s.get('more', '')}", timeout=60000); g.wait_for_function('window.ready && window.press', timeout=240000)
        if s.get('clean', 1): g.add_style_tag(content='header, nav, #tools, #hint { display: none !important }')
        print(n, s.get('at') or s.get('beds'), g.evaluate(GO, {'walk': s.get('walk', 1.7), 'hold': s.get('hold')}), flush=True)
        if s.get('js'): g.evaluate(s['js'])
        for name, v in s.get('views', {'eye': None}).items(): g.evaluate(VIEW, v); g.screenshot(path=f"{out}/{s.get('name', n)}-{name}.png", timeout=120000)
        c.close()
    b.close()
