nproc
T=12
if [ $SHARD -lt $T ]; then
  node --input-type=module -e '
  const { FAMILIES } = await import(process.cwd() + "/src/index.js"); const { existsSync } = await import("node:fs"); process.stdout.write([...FAMILIES.keys()].filter(f => !existsSync("studio/thumbs/family-" + f + ".webp")).filter((_, i) => i % 12 === +process.env.SHARD).join(","))' > ids.txt
  ids=$(cat ids.txt); echo "thumbs: $ids"
  [ -n "$ids" ] && node tools/thumbs.mjs --only $ids | tail -2
  for f in $(echo $ids | tr , " "); do cp studio/thumbs/family-$f.webp out/far/ || echo "no picture $f"; done
  files=$(ls test/*.test.mjs | grep -v "thumbs\|pack" | awk "NR % $T == $SHARD"); echo $files
  node --test --test-concurrency=3 $files > out/far/tests-$SHARD.txt 2>&1; echo "tests exit $?"
else
  node tools/site.mjs --out site | tail -2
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
  case $SHARD in
  12) python3 shot.py 'seeds|390|700|40|seeds/' 'fx|390|700|45|fx/'; node tools/sprout-strips.mjs --out out/far/sprout-strips.png | tail -3 ;;
  13) (node tools/serve.mjs 5377 >/dev/null 2>&1 &); sleep 2; sudo apt-get install -y -q ffmpeg >/dev/null 2>&1; timeout 1000 python3 tools/sprout-page.py --port 5377 --code heartplexus.3.hwqg --out out/far/seedpage; timeout 700 python3 tools/sprout-page.py --port 5377 --code maple.4.rn1t --film 500 --out out/far/seedfilm ;;
  14) sh tools/prehistoric-shots.sh out/far/pre; for f in out/far/pre/*; do mv $f out/far/; done ;;
  15) node tools/sheet.mjs --family shtentcone --seed 103 --yaw 0 --zoom 3.2 --target 0.6,0.62,0.7 --out out/far/cone-close.png | tail -1; node tools/sheet.mjs --family shfernseam --seed 106 --yaw 0 --zoom 3 --target 0.3,0.4,0.8 --out out/far/fern-close.png | tail -1; for f in $(node -e "import('./src/index.js').then(m=>console.log([...m.FAMILIES.values()].filter(f=>f.habitat==='shell').map(f=>f.id).join(' ')))"); do node tools/sheet.mjs --family $f --seeds 101-104 --tile 300x320 --detail 0.6 --out out/far/shell-$f.png > /dev/null; done ;;
  16) python3 shot.py 'stone|390|700|40|#family=dtamberwood&seed=6' 'bone|390|700|40|#family=boribnave&seed=5' 'shell|390|700|40|#family=shconch&seed=101' 'alch|390|700|40|#family=alembicorchid&seed=101' 'goo|390|700|40|#family=medusatree&seed=42' 'veg|390|700|40|#family=worldonion&seed=101' ;;
  17) (node tools/serve.mjs 5190 > /dev/null 2>&1 &) ; sleep 2; timeout 900 python3 tools/shot.py "http://localhost:5190/index.html#family=fruitpeach&seed=4" out/far/st.png 390 780 "until:document.getElementById('detail').dataset.state==='done'" shot:1 "eval:document.querySelector('#bears [data-part=fruit]').click()" "until:!document.getElementById('knife').hidden" wait:10 shot:2 "eval:document.querySelector('#knife button').click()" "eval:[...document.querySelectorAll('#knife button')].find(b=>b.textContent==='Best cut').click()" wait:20 shot:3 "eval:document.querySelector('#bears [data-part=plant]').click()" wait:8 shot:4 ;;
  esac
fi
