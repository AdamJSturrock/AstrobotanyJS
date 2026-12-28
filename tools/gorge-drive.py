#!/usr/bin/env python3
"""Uses the gorge's page as a visitor on a phone would: waits until it flies by itself, takes over with a finger, flies ahead, looks round, walks, dives and comes up. WebGL2.
    node tools/serve.mjs 5612 &
    python3 tools/gorge-drive.py out/drive "quality=low&seed=4" """
import os, sys, time
from playwright.sync_api import sync_playwright
out, query = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else 'quality=low&seed=4'; os.makedirs(out, exist_ok=True); root = os.environ.get('ROOT', f"http://localhost:{os.environ.get('PORT', '5612')}/examples/gorge.html"); bad = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True); pg = c.new_page()
    pg.on('pageerror', lambda e: bad.append('PAGE ' + str(e)[:300])); pg.on('console', lambda m: bad.append('console ' + m.text[:300]) if m.type == 'error' and '404' not in m.text else None)
    pg.goto(f'{root}?webgl&{query}', timeout=60000); mode = lambda: pg.evaluate('document.body.dataset.mode'); at = lambda: pg.evaluate('window.pilot.at.slice(0, 6).map(v => +v.toFixed(2))'); shot = lambda n: pg.screenshot(path=f'{out}/{n}.png', timeout=120000)
    def want(what, ok): print(('ok   ' if ok else 'FAIL ') + what, at(), flush=True); None if ok else bad.append(what)
    pg.wait_for_function('window.first', timeout=300000); print('first picture after', pg.evaluate('window.first'), 'ms', flush=True); shot('first'); pg.wait_for_function("document.body.dataset.mode === 'fly'", timeout=240000); want('it flies by itself', True); a = at(); pg.wait_for_timeout(9000); d = at(); want('it moves', sum(abs(x - y) for x, y in zip(a[:3], d[:3])) > 0.2); shot('flying')
    pg.touchscreen.tap(200, 380); pg.wait_for_timeout(1500); want('a finger takes over', mode() == 'free'); shot('free')
    pg.mouse.move(200, 380); a = at(); pg.mouse.down(); pg.wait_for_timeout(6000); pg.mouse.up(); d = at(); want('held, it flies ahead', sum(abs(x - y) for x, y in zip(a[:3], d[:3])) > 0.4)
    a = at(); pg.mouse.move(100, 380); pg.mouse.down(); [pg.mouse.move(100 + i * 20, 380) or pg.wait_for_timeout(60) for i in range(9)]; pg.mouse.up(); pg.wait_for_timeout(2500); want('dragged, it looks round', abs(at()[3] - a[3]) > 0.3)
    pg.click('#walk'); pg.wait_for_timeout(9000); want('walking again', mode() == 'walk'); shot('walk'); pg.click('#fly'); pg.wait_for_timeout(5000); want('and the button flies', mode() == 'fly'); 
    pg.wait_for_function('window.deep === true', timeout=400000); print('the reef below stands after', pg.evaluate('Math.round(performance.now())'), 'ms', flush=True); pg.click('#sound')
    if pg.evaluate('window.pilot.at[1] < 0'): pg.click('#dive'); pg.wait_for_function('window.pilot.at[1] > 0.5', timeout=600000); want('it had dived by itself, and came up', True)
    pg.click('#dive'); pg.wait_for_function('window.pilot.at[1] < -1.5', timeout=600000); want('Dive goes under', True); pg.wait_for_timeout(2500); shot('under'); want('the button says Come up', pg.inner_text('#dive') == 'Come up'); pg.wait_for_function("document.body.dataset.mode === 'free'", timeout=600000); want('the stick is free down there', True); shot('free-under')
    pg.click('#dive'); pg.wait_for_function('window.pilot.at[1] > 0.5', timeout=600000); want('and up again', True); pg.wait_for_timeout(1500); shot('up'); print(pg.evaluate('window.gorge?.place.stats()')); b.close()
for s in dict.fromkeys(bad): print('  ', s)
sys.exit(1 if bad else 0)
