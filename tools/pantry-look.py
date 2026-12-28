# Uses the pantry the way a thumb does, on a built or served site, and prints what happened.
#   python3 tools/pantry-look.py <site address> <folder for pictures> [page] [dish] [studio] [ninja]      (no names: all four)
# page: search, filters, a cut, a seed tapped, its plant. dish: a thing, a dish with it, what it is made of, back to a plant. studio: Shape > Pantry. ninja: a guest grows, launches, is cut and scores.
import os, sys
from playwright.sync_api import sync_playwright
B, OUT, WANT = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3:] or ['page', 'dish', 'studio', 'ninja']; os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'),args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=b.new_context(viewport={'width':360,'height':740},is_mobile=True,has_touch=True)
    def page(u):
        g=c.new_page(); g.set_default_timeout(120000)
        g.on('console',lambda m:print('ERR',m.text[:200]) if m.type=='error' else None); g.on('pageerror',lambda e:print('PAGEERR',str(e)[:300])); g.on('response',lambda r:print('HTTP',r.status,r.url) if r.status>=400 else None)
        g.goto(u,wait_until='domcontentloaded',timeout=120000); return g
    if 'page' in WANT:
      g=page(B+'/pantry/?webgl#i=lampcorn/fruit/102'); g.wait_for_function('window.ready',timeout=240000)
      J=lambda s:g.evaluate(s)
      print('opened',J('pantryPage.item.id'),J("document.getElementById('say').textContent"))
      g.wait_for_timeout(1500); n=J("document.querySelectorAll('#all .thing').length"); print('things listed',n)
      names="[...document.querySelectorAll('#all .thing')].map(x=>x.innerText.replace(/\\n+/g,' | '))"; seen=lambda:J(names)
      def after(what): # the shelf once it has changed and come to rest: the page may be slow to notice
          was=seen(); what(); g.wait_for_function("was=>{const a=document.querySelector('#all');return !a.hasAttribute('aria-busy')&&JSON.stringify("+names+")!==was}",arg=__import__('json').dumps(was,ensure_ascii=False,separators=(',',':'))); return seen()
      press=lambda row,word:g.evaluate("([r,w])=>[...document.querySelectorAll(r+' button')].find(b=>b.textContent.toLowerCase()===w).click()",[row,word])
      t=after(lambda:g.fill('#find','tomato')); print('search tomato:',t); t=after(lambda:g.fill('#find','')); print('cleared:',len(t))
      t=after(lambda:press('#kinds','spice')); print('spice:',t[:4]); t=after(lambda:press('#tastes','humming')); print('spice+hum:',t[:4]); assert t and all('humming' in x for x in t); J("scrollTo(0,0)")
      J("pantryPage.show(pantryPage.itemOf('vegtomato/fruit/4'))"); g.wait_for_function("document.getElementById('say').textContent=='Tap it to cut it'",timeout=240000)
      J("pantryPage.slice()"); g.wait_for_function("document.getElementById('say').textContent!='Tap it to cut it'",timeout=240000); g.wait_for_timeout(5000)
      print('cut:',J("document.getElementById('say').textContent"),'seeds:',J("pantryPage.view.pieces.map(p=>p.data.seeds?.length??0)"))
      # tap over a grid until a seed is taken
      got=None; box=J("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()")
      for y in range(6,17):
          for x in range(5,20):
              g.touchscreen.tap(box[0]+box[2]*x/24,box[1]+box[3]*y/24)
              i=J('pantryPage.item.id')
              if '/seed/' in i: got=i; break
          if got: break
      print('seed tapped:',got)
      J("pantryPage.showPlant()"); g.wait_for_function("!!pantryPage.plant",timeout=240000); print('plant drawn, link:',J("document.querySelector('#over a')?.getAttribute('href')"))
      g.screenshot(path=OUT+'/pantry-plant.png',timeout=120000); g.close()
    if 'dish' in WANT:
      g=page(B+'/pantry/?webgl#i=bloodmango/fruit/7'); g.wait_for_function('window.ready',timeout=240000); g.wait_for_function("!document.querySelector('#goes').hidden")
      print('goes into:',g.evaluate("[...document.querySelectorAll('#dishes button')].map(b=>b.textContent)")); g.evaluate("document.querySelector('#dishes button').click()")
      g.wait_for_function("document.querySelector('#say').textContent=='Tap one to take it up'",timeout=400000); g.wait_for_timeout(4000)
      print('dish:',g.evaluate("({name:pantryPage.dish.name,made:[...document.querySelectorAll('#card .thing')].map(x=>x.innerText.replace(/\\n+/g,' | ')),laid:pantryPage.table.length,cook:document.querySelector('#over a').getAttribute('href'),hash:location.hash})")); g.screenshot(path=OUT+'/pantry-dish.png',timeout=120000)
      r=g.evaluate("(()=>{const r=document.querySelector('canvas').getBoundingClientRect();return [r.x,r.y,r.width,r.height]})()"); g.touchscreen.tap(r[0]+r[2]*0.5,r[1]+r[3]*0.5); g.wait_for_timeout(1500); print('tapped the middle:',g.evaluate("pantryPage.item.id"),'way back:',g.evaluate("document.querySelector('#dishes button')?.textContent"))
      g.wait_for_function("document.querySelector('#say').textContent=='Tap it to cut it'",timeout=240000); g.evaluate("pantryPage.showPlant()"); g.wait_for_function("!!pantryPage.plant",timeout=240000); g.wait_for_timeout(2000); g.screenshot(path=OUT+'/pantry-dish-plant.png',timeout=120000); print('its plant stands'); g.close()
    if 'studio' in WANT:
      # Studio panel
      g=page(B+'/?webgl#family=lampcorn&seed=102'); J=lambda s:g.evaluate(s)
      try:
          g.wait_for_timeout(45000); print('studio buttons:',J("[...document.querySelectorAll('button')].map(b=>(b.textContent||b.ariaLabel||'').trim()).filter(Boolean).slice(0,40)"))
          hit=lambda t:J("(t=>{const b=[...document.querySelectorAll('button,[role=tab],summary')].find(b=>b.textContent.trim()===t);b?.click();return !!b})(%r)"%t)
          print('Shape',hit('Shape')); g.wait_for_timeout(5000); print('Pantry',hit('Pantry')); g.wait_for_timeout(8000)
          print('panel text:',J("(()=>{const h=[...document.querySelectorAll('*')].filter(e=>/Smells of/.test(e.textContent)).pop();return h?h.textContent:null})()"))
          g.screenshot(path=OUT+'/pantry-studio.png',timeout=120000)
      except Exception as e: print('STUDIO',str(e)[:300])
      g.close()
    if 'ninja' in WANT:
      g=page(B+'/ninja/?webgl'); g.wait_for_function('!!globalThis.pith')
      g.evaluate("document.getElementById('calm').click()")
      for i in range(30):
          g.wait_for_timeout(4000); s=g.evaluate("({state:pith.state,crop:pith.run?.crop?.map(k=>k.id+(pith.kinds[k.id]?.ready?' ready':'')),score:pith.run?.score})")
          if s['crop'] and sum('ready' in x for x in s['crop'])>=2: break
      print(i*4,'s',s)
      met=False; cut=[]
      for i in range(60): # sweep across wherever a guest is, as a finger would
          at=g.evaluate("(()=>{const w=pith.pieces.find(p=>p.whole&&p.k.guest&&!p.gone);return w?w.k.id:null})()"); met=met or bool(at)
          g.mouse.move(20,260+i%5*60); g.mouse.down(); g.mouse.move(340,300+i%4*70,steps=6); g.mouse.up(); g.wait_for_timeout(300)
          cut=g.evaluate("[...new Set(pith.pieces.filter(p=>!p.whole&&p.k.guest).map(p=>p.k.id))]")
          if cut: break
      r={'guest seen whole':met,'guests in pieces':cut,'score':g.evaluate('pith.run.score')}
      print(r); g.screenshot(path=OUT+'/pantry-ninja-built.png',timeout=120000)
    b.close()
