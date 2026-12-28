mkdir -p out/far; cat > /tmp/stall2.py <<'PYEOF'
import sys,re,glob,time
from playwright.sync_api import sync_playwright
src=open('tools/webgpu-look.py').read(); HOOK=src.split('HOOK = """')[1].split('"""')[0]
exe='/usr/bin/google-chrome'
PRE="""window.LOST=[];if(window.GPUAdapter){const q=GPUAdapter.prototype.requestDevice;GPUAdapter.prototype.requestDevice=async function(...a){const d=await q.apply(this,a);LOST.push('device '+Math.round(performance.now()));d.lost.then(i=>LOST.push('lost '+Math.round(performance.now())+' '+i.reason+' '+i.message.slice(0,200)));d.addEventListener('uncapturederror',e=>LOST.push('err '+e.error.message.slice(0,300)));return d}};window.R={asked:0,ran:0,last:0,cancel:0,err:[]};{const a=window.requestAnimationFrame;window.requestAnimationFrame=f=>{R.asked++;return a(t=>{R.ran++;R.last=performance.now();try{return f(t)}catch(e){R.err.push(String(e.stack).slice(0,400));throw e}})};const c=window.cancelAnimationFrame;window.cancelAnimationFrame=i=>{R.cancel++;return c(i)}};addEventListener('unhandledrejection',e=>R.err.push('REJ '+String(e.reason?.stack||e.reason).slice(0,400)));"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan,WebGPU']); c=b.new_context(viewport={'width':360,'height':690},is_mobile=True,has_touch=True); g=c.new_page(); g.on('console',lambda m:print('SAY',m.type,m.text[:200]) if m.type in('error','warning') else None); g.on('pageerror',lambda e:print('PAGEERR',str(e)[:300]))
    
    if sys.argv[3]=='plain': HOOK=HOOK.replace("Promise.resolve(look.device?.queue.onSubmittedWorkDone()).catch(() => {}).then(","Promise.resolve().then("); assert 'onSubmittedWorkDone' not in HOOK
    g.add_init_script(HOOK); g.add_init_script(PRE)
    g.goto(sys.argv[1],timeout=60000); t=time.time()
    while time.time()-t<float(sys.argv[2]):
        g.wait_for_timeout(8000); print(round(time.time()-t), g.evaluate("({gpu:window.__gpu?.frames,R,now:Math.round(performance.now()),ready:document.body.dataset.ready,mode:document.body.dataset.mode,say:document.getElementById('say').textContent,hold:window.__gpu?.hold,canv:[...document.querySelectorAll('canvas')].length,gl:!!window.gorge?.renderer?.backend?.isWebGLBackend,LOST,foot:[...document.body.children].slice(-1)[0]?.textContent?.slice(0,140),st:window.gorge?.renderer?.info?.render?.calls,fr:window.gorge?.renderer?.info?.frame,nw:document.getElementById('new').disabled})"),flush=True)

PYEOF
pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -1 >/dev/null; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2
W=hook; [ $((SHARD % 2)) = 1 ] && W=plain
for k in 1 2; do echo "== $W"; timeout 150 python3 /tmp/stall2.py "http://localhost:5679/AstrobotanyJS/gorge/?seed=4&fly=25&stats" 60 $W 2>&1 | cut -c1-900 | tail -4; done > out/far/s-$SHARD.txt 2>&1
