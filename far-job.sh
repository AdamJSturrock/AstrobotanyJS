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
  12) timeout 1500 node tools/world-shots.mjs walk --out out/far/wwalk 2>&1 | tail -6; for f in out/far/wwalk/*; do mv $f out/far/wwalk-$(basename $f); done; rmdir out/far/wwalk ;;
  13) timeout 1500 node tools/world-shots.mjs phone --out out/far/wphone 2>&1 | tail -6; for f in out/far/wphone/*; do mv $f out/far/wphone-$(basename $f); done; rmdir out/far/wphone ;;
  14) timeout 1500 node tools/world-shots.mjs wide --out out/far/wwide 2>&1 | tail -6; for f in out/far/wwide/*; do mv $f out/far/wwide-$(basename $f); done; rmdir out/far/wwide ;;
  15) timeout 1500 node tools/world-shots.mjs sheet --out out/far/wsheet 2>&1 | tail -6; for f in out/far/wsheet/*; do mv $f out/far/wsheet-$(basename $f); done; rmdir out/far/wsheet ;;
  16) node tools/pack-check.mjs | tail -3; python3 shot.py 'world|390|700|70|world/' 'field|390|700|60|#field' ;;
  17) python3 shot.py 'seeds|390|700|40|seeds/' 'afflictwide|1200|800|60|afflict/' ;;
  esac
fi
