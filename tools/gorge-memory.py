#!/usr/bin/env python3
"""Counts the graphics memory of the gorge and the reef below it on WebGPU: what lives, the most there was, and how much is handed over at once, moment by moment; and what takes it.
    node tools/serve.mjs 5612 &
    python3 tools/gorge-memory.py "quality=low&seed=4"                 # SIZE=390x844 DPR=2.6 for a phone's own picture
    LIMIT=140 python3 tools/gorge-memory.py "quality=low&seed=4" 5     # five times, and the card is taken away whenever more than 140 MB live: does the gorge go on?
    CHOKE=6 ...                                                        # or once the gorge stands, no more than 6 MB may be handed over in one frame, as where shared memory is short"""
import json, os, sys, time
from playwright.sync_api import sync_playwright
query = sys.argv[1]; runs = int(sys.argv[2]) if len(sys.argv) > 2 else 1; limit = float(os.environ.get('LIMIT', '0')); choke = float(os.environ.get('CHOKE', '0')); W, H = [int(v) for v in os.environ.get('SIZE', '390x844').split('x')]; root = os.environ.get('ROOT', f"http://localhost:{os.environ.get('PORT', '5612')}/examples/gorge.html"); bad = 0
HOOK = """((limit, choke) => { if (!navigator.gpu) return; const M = window.__m = { buffers: 0, textures: 0, most: 0, once: 0, mapped: 0, onceMost: 0, lost: 0, by: {}, writes: 0 }, D = GPUDevice.prototype, mb = 1048576, live = new Map(), losing = new WeakMap(), wide = f => /16float|32float$|rg32|rgba16/.test(f) ? (/rgba16/.test(f) ? 8 : 4) : /^r8|stencil8$/.test(f) && !/depth/.test(f) ? 1 : 4
  const add = (o, n, kind, key, dev) => { M[kind] += n; M.most = Math.max(M.most, M.buffers + M.textures); const e = M.by[key] ??= [0, 0]; e[0] += n; e[1]++; live.set(o, [n, kind, key]); if (limit && M.buffers + M.textures > limit * mb) { M.lost++; live.clear(); M.buffers = M.textures = 0; M.by = {}; const gone = losing.get(dev); dev.destroy(); gone?.({ reason: 'unknown', message: 'out of memory, as this tool pretends' }) } }, drop = o => { const l = live.get(o); if (!l) return; live.delete(o); M[l[1]] -= l[0]; M.by[l[2]][0] -= l[0]; M.by[l[2]][1]-- }
  // A card destroyed by the page itself is not one that was lost: so the page is told what a real loss would say.
  const known = new WeakMap(); Object.defineProperty(D, 'lost', { configurable: true, get() { let p = known.get(this); if (!p) known.set(this, p = new Promise(r => losing.set(this, r))); return p } })
  const cb = D.createBuffer; D.createBuffer = function (d) { const b = cb.call(this, d); if (choke && window.ready && M.mapped + d.size > choke * mb && d.mappedAtCreation) { M.lost++; b.destroy(); throw new RangeError(`createBuffer failed, size (${d.size}) is too large for the implementation when mappedAtCreation == true`) } if (d.mappedAtCreation) { M.mapped += d.size; M.once += d.size; M.onceMost = Math.max(M.onceMost, M.once) } add(b, d.size, 'buffers', d.usage & 16 ? 'index' : d.usage & 32 ? 'vertex' : d.usage & 64 ? 'uniform' : 'other', this); return b }
  const ct = D.createTexture; D.createTexture = function (d) { const t = ct.call(this, d), s = [d.size].flat(), w = s[0]?.width ?? s[0], h = s[0]?.height ?? s[1] ?? 1, z = s[0]?.depthOrArrayLayers ?? s[2] ?? 1; let n = 0; for (let i = 0; i < (d.mipLevelCount ?? 1); i++) n += Math.max(1, w >> i) * Math.max(1, h >> i) * z * wide(d.format) * (d.sampleCount ?? 1); add(t, n, 'textures', `${w}x${h}${z > 1 ? 'x' + z : ''} ${d.format}${d.sampleCount > 1 ? ' x' + d.sampleCount : ''}`, this); return t }
  for (const P of [GPUBuffer.prototype, GPUTexture.prototype]) { const own = P.destroy; P.destroy = function () { drop(this); return own.call(this) } }
  for (const k of ['writeTexture', 'writeBuffer']) { const own = GPUQueue.prototype[k]; GPUQueue.prototype[k] = function (...a) { const e = a[3], n = k === 'writeBuffer' ? (a[4] ?? 0) * (a[2].BYTES_PER_ELEMENT ?? 1) || a[2].byteLength : (a[2].bytesPerRow ?? 0) * (e.height ?? e[1] ?? 1) * (e.depthOrArrayLayers ?? e[2] ?? 1); M.once += n; M.writes += n; M.onceMost = Math.max(M.onceMost, M.once); return own.apply(this, a) } }
  let dev = null; const cfg = GPUCanvasContext.prototype.configure; GPUCanvasContext.prototype.configure = function (o) { dev = o.device; return cfg.call(this, o) }; const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(async () => { try { await dev?.queue.onSubmittedWorkDone() } catch {} M.once = M.mapped = 0; f(performance.now()) }) })(%s, %s)"""
with sync_playwright() as p:
    for run in range(runs):
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--enable-features=Vulkan,WebGPU', *os.environ.get('FLAGS', '').split()]); pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=float(os.environ.get('DPR', '1')), is_mobile=True, has_touch=True).new_page(); said = []; pg.on('pageerror', lambda e: said.append('PAGE ' + str(e)[:200])); pg.on('console', lambda m: said.append(m.text[:200]) if m.type in ('error', 'warning') and '404' not in m.text else None); pg.add_init_script(HOOK % (limit, choke))
        pg.goto(f'{root}?{query}', timeout=60000); mb = lambda n: round(n / 1048576, 1)
        def tell(what):
            m = pg.evaluate('({ ...window.__m, js: performance.memory?.usedJSHeapSize ?? 0 })'); print(f"  {what:34} live {mb(m['buffers'] + m['textures']):6} MB (buffers {mb(m['buffers'])}, pictures {mb(m['textures'])}), most so far {mb(m['most'])}, most handed over in one frame {mb(m['onceMost'])}, script {mb(m['js'])}", flush=True); pg.evaluate('window.__m.onceMost = 0'); return m
        print(f'run {run + 1}'); pg.wait_for_function('window.first', timeout=300000); tell('first picture'); 
        try:
            pg.wait_for_function('window.ready', timeout=400000); tell('the gorge whole'); pg.wait_for_function("window.deep === true || window.deep === 'no'", timeout=400000); m = tell('the reef: ' + str(pg.evaluate('window.deep'))); pg.wait_for_timeout(8000); m = tell('eight seconds on')
            if limit: pg.wait_for_function("window.pilot && (window.deep === true || window.deep === 'no')", timeout=300000); m = tell('and then, the reef: ' + str(pg.evaluate('window.deep')))
        except Exception as e: said.append('TOOL ' + str(e)[:160]); m = tell('gave up')
        if limit or choke: # is it still drawing, and can one still fly?
            a = pg.evaluate('[window.drew, window.pilot?.t]'); pg.wait_for_timeout(9000); c = pg.evaluate('[window.drew, window.pilot?.t]'); ok = c[0] > a[0]; bad += not ok; print(f"  {'ok  ' if ok else 'FAIL'} card taken away or refusing {m['lost']} times; the page drew {c[0] - a[0]} frames in the last seconds and says: {pg.inner_text('#say')!r}, Dive {'off' if pg.is_disabled('#dive') else 'on'}", flush=True)
        else:
            for k, v in sorted(m['by'].items(), key=lambda e: -e[1][0])[:14]: print(f'      {mb(v[0]):6} MB in {v[1]:4}  {k}')
        for s in list(dict.fromkeys(said))[:6]: print('   ' + s)
        b.close()
sys.exit(1 if bad else 0)
