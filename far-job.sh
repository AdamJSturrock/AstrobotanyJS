nproc
node tools/site.mjs --out site | tail -1
(cd site && python3 -m http.server 5700 > /dev/null 2>&1 &) ; sleep 1
  cat > shot.py <<'P'
import sys,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    for a in sys.argv[1:]:
        n,w,h,wait,u=a.split('|',4); c=b.new_context(viewport={'width':int(w),'height':int(h)},has_touch=True); c.add_init_script("Object.defineProperty(navigator,'gpu',{value:undefined})"); g=c.new_page(); g.set_default_timeout(240000)
        g.on('pageerror',lambda e: print(n,'PAGEERR',str(e)[:300])); g.on('console',lambda m: print(n,'console',m.text[:220]) if m.type=='error' and '404' not in m.text else None)
        try:
            g.goto('http://127.0.0.1:5700/'+u); time.sleep(float(wait)); g.screenshot(path=f'out/far/page-{n}.png',timeout=200000); print(n,'ok')
        except Exception as e: print(n,'FAILED',str(e)[:200])
        c.close()
    b.close()
P
mvd() { for f in $1/*; do mv "$f" "out/far/$2-$(basename "$f")"; done; rm -rf $1; }
case $SHARD in
0) timeout 1300 node tools/studio-tasks.mjs --site site --out out/st --layout new --sizes phone; mvd out/st task ;;
1) timeout 1300 node tools/studio-tasks.mjs --site site --out out/st --layout new --sizes tablet; mvd out/st task ;;
2) timeout 1300 node tools/studio-tasks.mjs --site site --out out/st --layout new --sizes wide; mvd out/st task ;;
3) python3 shot.py 'studio|390|700|45|' 'world|390|700|70|world/' 'holo|390|700|50|holo/' 'dim|390|700|50|dimensions/' ;;
4) python3 shot.py 'holowide|1200|800|60|holo/' 'dimwide|1200|800|60|dimensions/' 'grove|390|700|70|grove/' 'stwide|1440|900|50|' ;;
5) python3 tools/dimensions-shots.py out/dm; mvd out/dm dm ;;
6) node tools/dimensions.mjs --plants oak:3,dmtwin:18,dmcage:2,dmmandala:13,dmrose:14,dmvine:8 --turns 0,40,75,105,150,215 --tile 250x290 --detail 0.5 --out out/far/dmturn.png | tail -1; sh tools/holo-shots.sh out/ho 5; mvd out/ho holo5 ;;
7) sh tools/holo-shots.sh out/ho 6; mvd out/ho holo6 ;;
8) (node tools/serve.mjs 5377 >/dev/null 2>&1 &); sleep 2; timeout 800 python3 tools/sprout-page.py --port 5377 --code maple.4.rn1t --out out/far/seedpage; timeout 600 python3 tools/sprout-page.py --port 5377 --code heartplexus.3.hwqg --night 1 --out out/far/seednight ;;
9) (node tools/serve.mjs 5271 >/dev/null 2>&1 &); sleep 2; timeout 1300 python3 tools/afflict-look.py out/af; mvd out/af af ;;
10) python3 shot.py 'seedtray|390|700|40|seeds/' 'afflictwide|1200|800|60|afflict/' 'play|390|700|60|play/' 'ground|390|700|60|ground/' ;;
11) python3 shot.py 'planet|390|700|60|#world=Living%20planet&family=netwood&seed=25' 'holofam|390|700|50|#family=dmmandala&seed=13' 'twins|390|700|50|twins/' 'ninja|390|700|50|ninja/' ;;
esac
