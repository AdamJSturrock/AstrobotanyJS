#!/usr/bin/env python3
"""A plant drawn alone and the same plant as a copy in a field have to look the same. Draws examples/copies-check.html in Chrome with
WebGL2 and compares its upper half with its lower half. Needs playwright, Pillow and a Chrome (CHROME= its path).
    python3 tools/copies-check.py [picture.png]"""
import io, os, subprocess, sys, time
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright
port, root = os.environ.get('PORT', '5823'), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
server = subprocess.Popen(['node', 'tools/serve.mjs', port], cwd=root, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        g = b.new_page(viewport={'width': 720, 'height': 480}); wrong = []; g.on('pageerror', lambda e: wrong.append(str(e)))
        g.goto(f'http://localhost:{port}/examples/copies-check.html?webgl', timeout=120000); g.wait_for_function('window.ready', timeout=240000); g.evaluate('globalThis.stop?.()'); im = Image.open(io.BytesIO(g.screenshot(timeout=120000))).convert('RGB'); b.close()
finally: server.terminate()
if len(sys.argv) > 1: im.save(sys.argv[1])
up, down = im.crop((0, 0, 720, 240)), im.crop((0, 240, 720, 480)); bad = list(wrong)
for i in range(3):
    box = (i * 240, 0, i * 240 + 240, 240); a, c = up.crop(box), down.crop(box); d = ImageChops.difference(a, c).convert('L').point(lambda v: 255 if v > 40 else 0)
    plant = sum(ImageChops.difference(a, Image.new('RGB', a.size, a.getpixel((2, 2)))).convert('L').point(lambda v: 1 if v > 12 else 0).tobytes()); off = sum(1 for v in d.tobytes() if v) / max(plant, 1)
    print(f'plant {i + 1}: {plant} pixels, {off * 100:.1f}% of them differ as a copy')
    if plant < 1500: bad.append(f'plant {i + 1} is hardly there')
    if off > 0.03: bad.append(f'plant {i + 1}: its copy looks different ({off * 100:.1f}%)')
if bad: print('\n'.join(bad)); sys.exit(1)
