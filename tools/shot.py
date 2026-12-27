# Pictures of a page after some steps:  python3 tools/shot.py URL out.png WIDTH HEIGHT [step ...]    (DPR=2 for a sharp phone picture, CHROME= its path)
# steps: wait:SECONDS  until:JS  eval:JS  swipe:x0,y0,x1,y1  tap:x,y  click:SELECTOR  shot:N (writes outN.png; none: one picture at the end)
import sys,time,json,os
from playwright.sync_api import sync_playwright
url,out,w,h=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4]); steps=sys.argv[5:] 
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=float(os.environ.get('DPR','1'))); pg.add_init_script("Object.defineProperty(navigator,'gpu',{get:()=>undefined})")
    pg.on('console',lambda m: print('CONSOLE',m.type,m.text[:400]) if m.type in('error','warning') else None); pg.on('pageerror',lambda e: print('ERR',str(e)[:800]))
    t=time.time(); pg.goto(url,timeout=120000)
    n=0
    for s in steps or ['wait:20']:
        k,_,v=s.partition(':')
        if k=='wait': time.sleep(float(v))
        elif k=='until': pg.wait_for_function(v,timeout=180000)
        elif k=='eval': print('EVAL',pg.evaluate(v))
        elif k=='shot': pg.screenshot(path=out.replace('.png',f'{v}.png'),timeout=120000); print('shot',v,round(time.time()-t,1))
        elif k=='swipe':
            a,b2,c,d=map(float,v.split(',')); pg.mouse.move(a,b2); pg.mouse.down(); 
            for i in range(1,7): pg.mouse.move(a+(c-a)*i/6,b2+(d-b2)*i/6)
            pg.mouse.up()
        elif k=='click': pg.click(v,timeout=60000)
        elif k=='tap': a,b2=map(float,v.split(',')); pg.mouse.click(a,b2)
    if not any(s.startswith('shot') for s in steps): pg.screenshot(path=out,timeout=120000)
    b.close()
