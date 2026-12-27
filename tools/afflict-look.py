#!/usr/bin/env python3
"""Pictures of plants that burn, freeze and fall ill, from examples/afflict.html in Chrome, for looking at.
  node tools/serve.mjs 5271 &   python3 tools/afflict-look.py out/afflict [strips|shatter|heroes|play ...]
strips: strip-<kind>.png, five moments of each kind. shatter: a frozen plant breaking. heroes: afflict-hero-phone.png and -wide.png, and both at night.
play: three flowers of a play layer that lean to a visitor, the left one burning, the right one frozen.
Needs playwright and pillow. CHROME: the browser's path, else /usr/bin/google-chrome. WebGL2, since software WebGPU cannot show a canvas."""
import os, sys, time
from PIL import Image
from playwright.sync_api import sync_playwright
out = sys.argv[1]; want = sys.argv[2:] or ['strips', 'shatter', 'heroes', 'play']; os.makedirs(out, exist_ok=True); bad = []
KINDS = {'burn': 11, 'freeze': 14, 'bloom': 8, 'blight': 9, 'void': 9, 'spores': 8, 'vines': 9, 'slime': 8}
HELP = """window.run = s => { for (let t = 0; t < s; t += 0.1) ills.update(0.1, env) }
window.lit = (i, kind) => { const h = ills.outbreak.hosts[i]; ills.start(h, kind === 'freeze' ? 'ground' : [h.x + 0.05, h.tall * 0.12, h.z + 0.2], { kind }) }
window.look = (x, y, z, a, b, c) => { controls.target.set(a, b, c); camera.position.set(x, y, z); controls.update() }; 0""" # the 0: playwright calls a script that ends in a function, and look() with no numbers loses the camera
def page(b, w, h, query, scale=1):
    pg = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale); pg.add_init_script("Object.defineProperty(navigator, 'gpu', { get: () => undefined })")
    pg.on('pageerror', lambda e: bad.append(str(e))); pg.on('console', lambda m: bad.append(m.text) if m.type == 'error' and '404' not in m.text else None)
    pg.goto('http://localhost:%s/examples/afflict.html?still=1&%s' % (os.environ.get('PORT', '5271'), query), wait_until='commit'); pg.wait_for_function('window.ready === true', timeout=240000); pg.evaluate(HELP); return pg
def shot(pg, name):
    for _ in range(3): pg.evaluate('window.shot()'); time.sleep(0.25)
    f = os.path.join(out, name + '.png'); pg.screenshot(path=f, timeout=180000); print(name, flush=True); return f
def join(files, name):
    ims = [Image.open(f).convert('RGB') for f in files]; w, h = ims[0].size; s = Image.new('RGB', (w * len(ims), h)); [s.paste(im, (i * w, 0)) for i, im in enumerate(ims)]; s.save(os.path.join(out, name + '.png')); [os.remove(f) for f in files]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    if 'strips' in want or 'shatter' in want:
        pg = page(b, 340, 420, 'few=1&bare=1'); pg.evaluate('look(0.9, 1.75, 7.4, 0, 1.55, 0.3)')
        if 'strips' in want:
            for kind, first in KINDS.items():
                pg.evaluate("ills.reset(); lit(0, '%s')" % kind); files = []
                for i, s in enumerate([first, 5, 5, 6, 9]): pg.evaluate('run(%s)' % s); files.append(shot(pg, '%s-%d' % (kind, i)))
                join(files, 'strip-' + kind)
        if 'shatter' in want:
            pg.evaluate("ills.reset(); lit(0, 'freeze'); run(45)"); files = [shot(pg, 'shatter-0')]; print('broke:', pg.evaluate("(() => { const h = ills.outbreak.hosts[0]; return ills.shatter(h, [h.x + 0.3, h.tall * 0.42, h.z]) })()"))
            for i, s in enumerate([0.4, 0.8, 3]): pg.evaluate('run(%s)' % s); files.append(shot(pg, 'shatter-%d' % (i + 1)))
            pg.evaluate('ills.reset()'); files.append(shot(pg, 'shatter-whole')); join(files, 'strip-shatter')
        pg.close()
    if 'heroes' in want:
        for name, w, h, q, scale in [('phone', 390, 700, 'x=1', 2), ('wide', 1600, 1000, 'bare=1', 1)]:
            pg = page(b, w, h, q, scale); pg.evaluate("lit(1, 'freeze'); lit(2, 'blight'); lit(6, 'spores'); lit(3, 'void'); run(14); lit(0, 'burn'); run(17)"); shot(pg, 'afflict-hero-' + name); pg.evaluate("document.getElementById('night').click()"); shot(pg, 'afflict-hero-%s-night' % name); pg.close()
    if 'play' in want:
        pg = page(b, 520, 420, 'few=1&bare=1'); pg.evaluate('''(async () => { const L = await import('/src/three/index.js'), T = await import('three/webgpu'), play = L.createPlay({ seed: 1 }), layer = L.playLayer(play, { bits: false })
          const f = L.createField({ family: 'starbloom', seed: 5 }, [-1.1, 0, 1.1].map(x => new T.Matrix4().setPosition(x, 0, 2.2)), { detail: 0.3 }); ills.parent.add(f, layer.group); f.updateMatrixWorld(true); layer.adopt(f); ills.add(f)
          const [a, , c] = ills.outbreak.hosts.filter(h => h.mesh === f); ills.start(a, [a.x, a.tall * 0.1, a.z], { kind: 'burn' }); ills.start(c, 'ground', { kind: 'freeze' }); run(12); for (let i = 0; i < 40; i++) { play.update(0.05, [{ id: 'a', x: 0, y: 0, z: 3.2 }]); layer.update(0.05) }
          look(0, a.tall * 0.7, a.z + a.tall * 2.8, 0, a.tall * 0.5, a.z) })()'''); shot(pg, 'afflict-play'); pg.close()
    b.close()
for e in dict.fromkeys(bad): print('PAGE ERROR', e[:500])
sys.exit(1 if bad else 0)
