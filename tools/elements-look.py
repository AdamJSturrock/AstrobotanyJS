#!/usr/bin/env python3
"""Pictures of the element page and the Studio's Element panel in Chrome, for looking at, at phone and desktop size.
  node tools/serve.mjs 5272 &   PORT=5272 python3 tools/elements-look.py out/elements [page|plant|studio ...]
page: single elements, an exotic with its rule, a mix. plant: a matter in a plant, then the Studio that its link opens. studio: the panel, used.
ONLY=Umb,Con+Gl: just those pages. Every line printed says what was seen and any error. Needs playwright. WebGL2, since software WebGPU cannot show a canvas."""
import os, sys
from playwright.sync_api import sync_playwright
out = sys.argv[1]; want = sys.argv[2:] or ['page', 'plant', 'studio']; os.makedirs(out, exist_ok=True); URL = 'http://localhost:%s/' % os.environ.get('PORT', '5272'); LONG = 240000; failed = 0
def page(b, w, h, path):
    c = b.new_context(viewport={'width': w, 'height': h}, has_touch=w < 500); c.add_init_script("Object.defineProperty(navigator, 'gpu', { get: () => undefined })"); pg = c.new_page(); pg.set_default_timeout(LONG); pg.bad = []
    pg.on('pageerror', lambda e: pg.bad.append(str(e)[:300])); pg.on('response', lambda r: pg.bad.append('%d %s' % (r.status, r.url)) if r.status >= 400 else None); pg.goto(URL + path, wait_until='commit', timeout=LONG); return pg
def shot(pg, name, w, said=''):
    global failed
    pg.wait_for_timeout(2500); pg.screenshot(path=os.path.join(out, '%s-%d.png' % (name, w)), timeout=LONG); over = pg.evaluate('document.documentElement.scrollWidth - innerWidth'); failed += bool(pg.bad) or over > 0; print(name, w, said, 'too wide by %d' % over if over > 0 else '', *pg.bad, flush=True)
def table(b, w, h, at): pg = page(b, w, h, 'examples/elements.html#' + at); pg.wait_for_function('window.elementsPage && !elementsPage.busy', timeout=LONG); return pg
def studio(pg, extra=''): pg.wait_for_function('window.studio && studio.genome && studio.api' + extra, timeout=LONG)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for w, h in [(390, 700), (1200, 800)]:
        if 'page' in want:
            for at in os.environ['ONLY'].split(',') if os.environ.get('ONLY') else ['Dreamyx', 'Mellune', 'Umb', 'Uni', 'Sta', 'Trs', 'Con+Gl']: pg = table(b, w, h, at); shot(pg, 'page-' + at, w); pg.context.close()
        if 'plant' in want:
            pg = table(b, w, h, 'Tic'); pg.evaluate('elementsPage.plant()'); pg.wait_for_function('!elementsPage.busy', timeout=LONG); shot(pg, 'plant-Tic', w); link = pg.evaluate("[...document.querySelectorAll('a')].map(a => a.href).find(h => h.includes('#g='))"); pg.context.close()
            pg = page(b, w, h, link.split('/', 3)[3]); studio(pg, ' && studio.genome.infused'); pg.wait_for_timeout(6000); shot(pg, 'link-Tic', w, pg.evaluate('studio.genome.name.common')); pg.context.close()
        if 'studio' in want:
            pg = page(b, w, h, 'index.html#family=starbloom&seed=5'); studio(pg); pg.wait_for_timeout(5000); plain = pg.evaluate('JSON.stringify(studio.genome)'); pg.evaluate("[...document.querySelectorAll('#hint button')].find(b => b.textContent === 'Skip')?.click()"); pg.evaluate("studio.api.open('element')"); pg.wait_for_selector('[data-choice="exotic"]', timeout=LONG); shot(pg, 'studio-open', w)
            pg.click('[data-choice="exotic"]'); pg.click('[data-choice="129"]'); studio(pg, ' && studio.genome.infused'); pg.wait_for_timeout(5000); shot(pg, 'studio-Umb', w)
            pg.click('.switchrow:has-text("Mix")'); pg.click('[data-choice="auric"]'); pg.click('[data-choice="4"]'); studio(pg, ' && studio.genome.infused?.mix.length === 2'); pg.wait_for_timeout(5000); shot(pg, 'studio-mix', w, pg.evaluate('studio.genome.name.common'))
            pg.click('.action:has-text("Take it out")'); studio(pg, ' && !studio.genome.infused'); pg.wait_for_timeout(5000); same = pg.evaluate('JSON.stringify(studio.genome)') == plain; failed += not same; shot(pg, 'studio-out', w, 'the plant as it was' if same else 'NOT the plant as it was'); pg.context.close()
    b.close()
print('looked at everything' if not failed else '%d views with something wrong' % failed); sys.exit(bool(failed))
