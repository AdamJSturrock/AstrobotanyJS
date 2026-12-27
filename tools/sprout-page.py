#!/usr/bin/env python3
"""Plays examples/seeds.html in Chrome (WebGL2, phone size) from a seed code to the grown plant and takes its picture on the way.

    node tools/serve.mjs 5377 &
    python3 tools/sprout-page.py --port 5377 --code heartplexus.3.hwqg --out out/sprout-page      -> out/sprout-page.png, 12 moments in a sheet
    python3 tools/sprout-page.py --port 5377 --code maple.4.rn1t --film 300 --out out/sprout      -> out/sprout.mp4 too (needs ffmpeg)

--night 1 plays it in the dark. CHROME names another browser binary. Needs playwright and Pillow. Exits 1 on any page error or if the
plant is not the same mesh from first shoot to last frame.
"""
import argparse, io, os, subprocess, sys
from PIL import Image
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('--port', type=int, default=5377); a.add_argument('--code', default='heartplexus.3.hwqg'); a.add_argument('--out', default='out/sprout-page'); a.add_argument('--size', default='390x844'); a.add_argument('--stops', default='0,.3,.45,.58,.72,.9,1.1,1.3,1.6,1.78,1.9,2'); a.add_argument('--film', type=int, default=0); a.add_argument('--night', type=int, default=0)
o = a.parse_args(); w, h = map(int, o.size.split('x')); os.makedirs(os.path.dirname(o.out) or '.', exist_ok=True); bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True)
    pg.add_init_script("Object.defineProperty(navigator, 'gpu', { get: () => undefined })")
    pg.on('console', lambda m: m.type == 'error' and 'Failed to load resource' not in m.text and bad.append(m.text[:300])); pg.on('response', lambda x: x.status >= 400 and 'favicon' not in x.url and bad.append(f'{x.status} {x.url}')); pg.on('pageerror', lambda e: bad.append(str(e)[:400]))
    pg.goto(f'http://localhost:{o.port}/examples/seeds.html?still&webgl&tray=5{"&night" if o.night else ""}', timeout=120000); pg.wait_for_function('window.garden?.ready', timeout=300000)
    # The page's clock is stepped by hand, and only the frames we look at are drawn.
    pg.evaluate("""() => { const r = garden.renderer, draw = r.render.bind(r); let t = performance.now(); window.go = (n, dt = 33) => { r.render = () => {}; for (let i = 0; i < n; i++) garden.frame(t += dt); r.render = draw }; window.show = () => garden.frame(t += 1)
      window.run = to => { let n = 0; while (garden.stage < to - 1e-4 && n++ < 900) { go(1); if (n % 30 === 0) garden.water() } show(); return [garden.stage, garden.life.userData.height, n] } }""")
    print('planted', pg.evaluate("async c => { garden.openCode(c); go(40); show(); garden.plantIt(); for (let i = 0; i < 1800 && !garden.life?.userData.plant; i++) await new Promise(r => setTimeout(r, 100)); window.first = garden.life.userData.plant; go(80); garden.water(); return garden.mode }", o.code), flush=True)
    if o.film:
        os.makedirs(o.out + '-film', exist_ok=True)
        for i in range(o.film):
            s = pg.evaluate("() => { go(1, 39); garden.water(); show(); return garden.stage }"); pg.screenshot(path=f'{o.out}-film/{i:04d}.jpg', type='jpeg', quality=90, timeout=120000)
            if s >= 2 and i > 60: break
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '25', '-i', f'{o.out}-film/%04d.jpg', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', o.out + '.mp4'], check=True); print('film ends at stage', s)
    else:
        shots = []
        for s in map(float, o.stops.split(',')): r = pg.evaluate('s => run(s)', s); shots.append(Image.open(io.BytesIO(pg.screenshot(timeout=120000))).convert('RGB')); print('stage %.3f, %.3f m tall, %d frames on' % tuple(r), flush=True)
        shots[len(shots) // 2].save(o.out + '-hero.png'); n = 6; sheet = Image.new('RGB', (w * n, h * -(-len(shots) // n))); [sheet.paste(x, (i % n * w, i // n * h)) for i, x in enumerate(shots)]; sheet.save(o.out + '.png'); print('wrote', o.out + '.png')
    if not pg.evaluate('() => garden.life.userData.plant === first'): bad.append('the plant was swapped on the way')
    b.close()
for x in bad: print('ERROR', x)
sys.exit(1 if bad else 0)
