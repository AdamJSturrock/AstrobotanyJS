# The example page examples/dimensions.html in Chrome (WebGL2), at phone and desktop size.   python3 tools/dimensions-shots.py out/dimensions
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else 'out/dimensions'; os.makedirs(out, exist_ok=True); port = '5987'; here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
server = subprocess.Popen(['node', 'tools/serve.mjs', port], cwd=here); time.sleep(2); bad = 0
SHOTS = [('phone', 390, 844, 'plant=dmtwin&turn=62'), ('phone-oak', 390, 844, 'plant=oak&turn=100'), ('phone-slice', 390, 844, 'plant=oak&view=slice&slice=0.15'), ('wide', 1600, 1000, 'plant=dmcage&turn=35'), ('wide-fern', 1200, 700, 'plant=dmfern')]
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for name, w, h, ask in SHOTS:
            g = b.new_page(viewport={'width': w, 'height': h}); g.add_init_script("Object.defineProperty(navigator, 'gpu', { value: undefined })"); g.on('pageerror', lambda e: print('page error:', e))
            g.goto(f'http://localhost:{port}/examples/dimensions.html?webgl&still&{ask}')
            try: g.wait_for_function("document.title === 'ready'", timeout=180000); time.sleep(3)
            except Exception: bad += 1; print(name, 'never got ready:', g.inner_text('#about'))
            g.screenshot(path=f'{out}/{name}.png'); g.close(); print(name)
        b.close()
finally: server.terminate()
sys.exit(1 if bad else 0)
