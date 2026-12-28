#!/usr/bin/env python3
"""Close pictures of stones in the real shader, in Chrome on WebGL 2.  python3 tools/gem-shots.py out/dir shots.json
shots.json: [{ "name": "a", "size": [540, 540], "list": [{ "family": "swordspar", "seed": 1 }], "at": [0, 0.5, 0], "near": 1 }, ...] (see show() in tools/gems.html). Start tools/serve.mjs first; PORT=5612."""
import base64, json, os, sys
from playwright.sync_api import sync_playwright
out, shots = sys.argv[1], json.load(open(sys.argv[2])); os.makedirs(out, exist_ok=True); port = os.environ.get('PORT', '5612')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 540, 'height': 540}); pg.add_init_script("Object.defineProperty(navigator, 'gpu', { get: () => undefined })"); said = set()
    pg.on('console', lambda m: m.type in ('error', 'warning') and m.text[:300] not in said and (said.add(m.text[:300]), print(m.type, m.text[:1200])))
    pg.on('pageerror', lambda e: print('PAGE', e)); pg.set_default_timeout(400000)
    pg.goto(f'http://localhost:{port}/tools/gems.html'); pg.wait_for_function('window.ready')
    for s in shots:
        w, h = s.pop('size', [540, 540]); pg.set_viewport_size({'width': w, 'height': h}); name = s.pop('name')
        pg.evaluate('o => window.gems.show(o)', s); open(f'{out}/{name}.png', 'wb').write(base64.b64decode(pg.evaluate('window.gems.png()').split(',')[1])); print(name, flush=True)
    b.close()
