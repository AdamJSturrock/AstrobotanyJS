pip install -q playwright 2>&1 | tail -1
node tools/site.mjs --out /tmp/s/AstrobotanyJS | tail -1
(cd /tmp/s && python3 -m http.server 5679 >/dev/null 2>&1 &); sleep 2; export CHROME=$(which google-chrome)
cat > /tmp/sweep.py <<'PYEOF'
import os,sys,json,re
from playwright.sync_api import sync_playwright
S,N=int(os.environ['SHARD']),int(os.environ.get('SHARDS','12')); GPU=os.environ.get('GPU')=='1'
B='http://localhost:5679/AstrobotanyJS/'; W,H=412,790
JS='''() => { const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open')); const h=f?.querySelector('.host'); return {open:!!f,panel:h?.dataset.panel,waiting:h?.classList.contains('waiting'),text:(h?.innerText||'').slice(0,160),len:(h?.innerText||'').length,kids:h?.querySelectorAll('button,input,select,textarea,canvas,img').length} }'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    def page():
        c=b.new_context(viewport={'width':W,'height':H},is_mobile=True,has_touch=True,accept_downloads=True,permissions=['clipboard-read','clipboard-write']); g=c.new_page(); g.set_default_timeout(60000)
        g.add_init_script("Object.defineProperty(navigator,'gpu',{value:undefined});const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>setTimeout(()=>raf(f),400);try{localStorage.setItem('astrobotany.welcome','1')}catch{}")
        g.last='open'; g.said=set()
        def note(k,t):
            t=k+' '+t.replace('\n',' ')[:260]
            if t not in g.said and 'favicon' not in t: g.said.add(t); print(f'  !! after [{g.last}]: {t}',flush=True)
        g.on('pageerror',lambda e:note('PAGE',str(e))); g.on('console',lambda m:note('console',m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None); g.on('response',lambda r:note('HTTP',f'{r.status} {r.url}') if r.status>=400 else None); g.on('dialog',lambda d:d.dismiss())
        g.goto(B,timeout=120000); g.wait_for_selector('#tabs button'); g.wait_for_timeout(9000); return g
    g=page(); names=g.evaluate('''async()=>{const out=[];for(const t of document.querySelectorAll('#tabs button')){t.click();await new Promise(r=>setTimeout(r,900));const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));for(const c of f.querySelectorAll('.panels button'))out.push([t.dataset.tab,c.textContent.trim()])}return out}'''); g.context.close()
    if S==0: print('PANELS',len(names),names)
    for i,(tab,title) in enumerate(names):
        if i%N!=S: continue
        try:
            g=page()
            def go():
                g.evaluate('''([t,c])=>{const T=document.querySelector(`#tabs button[data-tab=${t}]`);if(T.getAttribute('aria-expanded')!=='true')T.click()}''',[tab,title]); g.wait_for_timeout(700)
                g.evaluate('''([t,c])=>{const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));const q=[...(f?.querySelectorAll('.panels button')??[])].find(e=>e.textContent.trim()===c);if(q&&q.getAttribute('aria-selected')!=='true')q.click()}''',[tab,title])
                for _ in range(30):
                    g.wait_for_timeout(500); s=g.evaluate(JS)
                    if s['open'] and not s['waiting']: break
                return s
            s=go(); bad=not s['open'] or s['waiting'] or s['len']<3 or 'could not be fetched' in s['text'] or 'did not load' in s['text']
            print(f"{'BAD ' if bad else 'ok  '} {tab}/{title}: {s['panel']} {s['kids']} controls | {s['text'][:90]!r}",flush=True)
            g.screenshot(path=f"out/far/panel-{i:02d}-{re.sub(r'[^A-Za-z0-9]+','-',title)}.png",timeout=120000)
            # text boxes with the keyboard up
            n=g.evaluate("()=>{const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));return [...f.querySelectorAll('.host input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]),.host textarea')].filter(e=>e.offsetHeight).length}")
            for k in range(min(n,3)):
                g.last=f'type in box {k}'; g.evaluate("k=>{const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));window.__b=[...f.querySelectorAll('.host input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]),.host textarea')].filter(e=>e.offsetHeight)[k];__b?.focus()}",k)
                g.set_viewport_size({'width':W,'height':380}); g.wait_for_timeout(900); r=g.evaluate("()=>({open:[...document.querySelectorAll('#guide,#edit')].some(e=>e.classList.contains('open')),focus:document.activeElement===window.__b,seen:(q=>q&&q.top>=0&&q.bottom<=innerHeight)(window.__b?.getBoundingClientRect())})"); g.set_viewport_size({'width':W,'height':H}); g.wait_for_timeout(500)
                print(f"  {'ok ' if r['open'] and r['focus'] and r['seen'] else 'BAD'} keyboard box {k}: {r}",flush=True)
            # every control once
            labels=g.evaluate("()=>{const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));return [...f.querySelectorAll('.host button,.host select,.host input[type=range],.host input[type=checkbox],.host summary')].filter(e=>e.offsetHeight&&!e.disabled).map((e,j)=>[j,e.tagName+(e.type?':'+e.type:''),(e.getAttribute('aria-label')||e.textContent||e.title||'').trim().slice(0,40)])}")
            seen=set(); pressed=0
            for j,kind,name in labels:
                key=kind+name
                if key in seen or pressed>=40: continue
                seen.add(key); pressed+=1; g.last=f'{kind} {name}'
                try:
                    hit=g.evaluate('''([kind,name])=>{const f=[...document.querySelectorAll('#guide,#edit')].find(e=>e.classList.contains('open'));if(!f)return'closed';const e=[...f.querySelectorAll('.host button,.host select,.host input[type=range],.host input[type=checkbox],.host summary')].find(e=>e.offsetHeight&&!e.disabled&&e.tagName+(e.type?':'+e.type:'')===kind&&(e.getAttribute('aria-label')||e.textContent||e.title||'').trim().slice(0,40)===name);if(!e)return'gone';if(e.tagName==='SELECT'){e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}else if(e.type==='range'){e.value=+e.min+(e.max-e.min)*.8;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}else e.click();return'ok'}''',[kind,name])
                    g.wait_for_timeout(1100)
                    t=g.evaluate("()=>document.querySelector('#note')?.textContent||''")
                    if re.search('did not|could not|cannot|went wrong|fail',t,re.I): print(f'  ?? [{kind} {name}] says: {t[:140]}',flush=True)
                    s=g.evaluate(JS)
                    if not s['open'] or s['panel']!=g.evaluate("()=>window.__p??=null") : 
                        s=go()
                    if s['waiting'] or not s['open']: print(f'  BAD after [{kind} {name}]: {s}',flush=True); g.context.close(); g=page(); go()
                except Exception as e: print(f'  STUCK [{kind} {name}] {str(e)[:160]}',flush=True); g.context.close(); g=page(); go()
            print(f'  pressed {pressed}',flush=True); g.context.close()
        except Exception as e: print('FAILED',tab,title,str(e)[:300],flush=True)
    # Flick from panel to panel faster than their code arrives: what is shown must be the last one's.
    if S in (0,1):
        for a,z in [('Body','Cut'),('Colour','Glow'),('Heads','Behaviour'),('Matter','Season'),('Leaf library','Age'),('Planet','Wind')]:
            tabs={t:x for x,t in names}; 
            def shot(quick):
                g=page(); g.evaluate('''([ta,a,tz,z,quick])=>{const T=t=>{const e=document.querySelector(`#tabs button[data-tab=${t}]`);if(e.getAttribute('aria-expanded')!=='true')e.click()},C=c=>[...document.querySelectorAll('#edit .panels button,#guide .panels button')].find(e=>e.textContent.trim()===c)?.click();if(quick){T(ta);C(a)}T(tz);C(z)}''',[tabs[a],a,tabs[z],z,quick]); g.wait_for_timeout(5000); r=g.evaluate(JS); g.context.close(); return r['panel'],r['kids'],r['text'][:60]
            q,w=shot(True),shot(False); print(f"{'ok  ' if q==w else 'BAD '} quick {a}->{z}: {q} / {w}",flush=True)
    b.close()
PYEOF
SHARDS=12 timeout 1500 python3 /tmp/sweep.py > out/far/sweep-$SHARD.txt 2>&1; echo "sweep exit $?"
