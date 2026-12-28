# A cut on WebGPU: opens a thing at /pantry/, cuts it, reads the drawn frame back from the graphics card, and reports any WebGPU error.
#   python3 tools/pantry-gpu.py <site address> <folder for pictures> [item id ...]
import base64, os, sys
from playwright.sync_api import sync_playwright
B, OUT, IDS = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3:] or ['vegtomato/fruit/4']; os.makedirs(OUT, exist_ok=True)
HOOK = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'webgpu-look.py')).read().split('HOOK = """')[1].split('"""')[0]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU'])
    for id in IDS:
        g = b.new_context(viewport={'width': 360, 'height': 740}, is_mobile=True, has_touch=True).new_page(); g.set_default_timeout(300000); g.add_init_script(HOOK)
        g.on('console', lambda m: print(m.type, m.text[:300]) if m.type == 'error' else None); g.on('pageerror', lambda e: print('PAGE', e))
        g.goto(f'{B}/pantry/#i={id}', wait_until='domcontentloaded'); g.wait_for_function('window.ready')
        def keep(name):
            r = g.evaluate('Promise.race([window.__gpu.read(),new Promise(r=>setTimeout(()=>r(null),120000))])'); print(name, 'range', r and r['range'], 'errors', g.evaluate('window.__gpu.errors'), flush=True)
            if r: open(f"{OUT}/gpu-{id.split('/')[0]}-{name}.jpg", 'wb').write(base64.b64decode(r['url'].split(',')[1]))
        g.wait_for_timeout(4000); keep('whole'); g.evaluate('window.__gpu.hold = false; requestAnimationFrame(pantryPage.frame); pantryPage.slice()') # reading a frame stops the page: start it again
        g.wait_for_function("pantryPage.view.pieces.length === 2 && !pantryPage.view.busy"); g.wait_for_timeout(8000); keep('cut'); g.close()
    b.close()
