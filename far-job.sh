nproc; free -m | head -2; df -h /dev/shm | tail -1; ulimit -n; sysctl vm.max_map_count
pip install -q playwright 2>&1 | tail -1; export CHROME=$(which google-chrome); google-chrome --version
cat > /tmp/look.py <<'PY'
import sys,os,time,json
from playwright.sync_api import sync_playwright
url=sys.argv[1]; extra=sys.argv[2].split()
HOOK="""(()=>{ if(!navigator.gpu) return; const L=window.__l={made:0,gone:0,lost:null}, D=GPUDevice.prototype, cb=D.createBuffer; D.createBuffer=function(d){ if(d.usage&64)L.made++; return cb.call(this,d)}; const rq=GPUAdapter.prototype.requestDevice; GPUAdapter.prototype.requestDevice=async function(...a){ const d=await rq.apply(this,a); L.devices=(L.devices||0)+1; d.lost.then(i=>{ (L.lost??=[]).push([Math.round(performance.now()/1000),i.reason,i.message]) }); return d } })()"""
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--enable-unsafe-webgpu','--use-webgpu-adapter=swiftshader','--enable-features=Vulkan,WebGPU','--enable-logging=stderr',*extra])
    g=b.new_context(viewport={'width':195,'height':422},is_mobile=True,has_touch=True).new_page(); t0=time.time(); g.on('console',lambda m:print(round(time.time()-t0,1),m.type,m.text[:300],flush=True) if '404' not in m.text else None); g.on('pageerror',lambda e:print(round(time.time()-t0,1),'PAGE',str(e)[:200],flush=True)); g.add_init_script(HOOK); g.goto(url,timeout=90000)
    for i in range(18):
        try: print(round(time.time()-t0),json.dumps(g.evaluate("({l:window.__l,deep:window.deep,ready:window.ready,drew:window.drew,say:document.getElementById('say').textContent.slice(0,80),mode:document.body.dataset.mode,t:window.pilot?.t})")),flush=True)
        except Exception as e: print('EVAL',str(e)[:200],flush=True)
        os.system("ps -eo rss,args | grep -- --type=gpu-process | grep -v grep | awk '{print \"   gpu MB\", $1/1024}' | head -2; for q in $(pgrep -f type=gpu-process | head -1); do echo \"   maps $(wc -l < /proc/$q/maps) fds $(ls /proc/$q/fd | wc -l)\"; done; df /dev/shm | tail -1 | awk '{print \"   shm used\", $3}'")
        time.sleep(8)
    b.close()
PY
(node tools/serve.mjs 5612 >/dev/null 2>&1 &); sleep 3; U="http://localhost:5612/examples/gorge.html"
case $SHARD in
0) q="quality=low&seed=4&fly=0"; f="";; 1) q="quality=low&seed=4&fly=0"; f="--disable-gpu-watchdog";; 2) q="quality=low&seed=4&fly=0&dry"; f="";;
3) q="quality=medium&seed=4&fly=0"; f="";; 4) q="quality=low&seed=4&fly=0"; f="--disable-dev-shm-usage";; 5) q="quality=low&seed=4&still"; f="";;
esac
echo "$q $f"; DEBUG=pw:browser timeout 420 python3 /tmp/look.py "$U?$q" "$f" > out/far/crash-$SHARD.txt 2>&1; sudo dmesg 2>/dev/null | tail -8 > out/far/dmesg-$SHARD.txt; lscpu | grep Model
