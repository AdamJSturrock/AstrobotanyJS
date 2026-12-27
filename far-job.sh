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
  12) python3 shot.py 'leaves|390|700|50|leaves/' 'leavesground|390|700|50|leaves/?leaf=lantern-maple&show=ground' 'leaveswide|1200|800|60|leaves/?leaf=rose-window&show=tree&night=1' ;;
  13) python3 shot.py 'elements|390|700|50|elements/' 'elementswide|1200|800|60|elements/' 'ground|390|700|70|ground/' ;;
  14) python3 shot.py 'groundwide|1200|800|90|ground/' 'slice|390|700|60|slice/' 'slicecut|390|700|70|slice/?plant=worldonion&seed=101&cut=best' ;;
  15) python3 shot.py 'afflict|390|700|60|afflict/' 'studio|390|700|50|' 'planet|390|700|60|#world=Living%20planet&family=netwood&seed=25' ;;
  16) (node tools/serve.mjs 5271 > /dev/null 2>&1 &) ; sleep 2; timeout 1200 python3 tools/afflict-look.py out/far/afflict; ls out/far/afflict; for f in out/far/afflict/*; do mv $f out/far/afflict-$(basename $f); done ;;
  17) (node tools/serve.mjs 5190 > /dev/null 2>&1 &) ; sleep 2; timeout 900 python3 tools/shot.py "http://localhost:5190/index.html#family=fruitpeach&seed=4" out/far/st.png 390 780 "until:document.getElementById('detail').dataset.state==='done'" shot:1 "eval:document.querySelector('#bears [data-part=fruit]').click()" "until:!document.getElementById('knife').hidden" wait:10 shot:2 "eval:document.querySelector('#knife button').click()" "eval:[...document.querySelectorAll('#knife button')].find(b=>b.textContent==='Best cut').click()" wait:20 shot:3 "eval:document.querySelector('#bears [data-part=plant]').click()" wait:8 shot:4 ;;
  esac
fi
