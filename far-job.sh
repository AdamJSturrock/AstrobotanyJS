nproc; node --version
S=$((SHARD % 6))
if [ $SHARD -lt 6 ]; then
  node --input-type=module -e '
  const { FAMILIES } = await import(process.cwd() + "/src/index.js"); const { existsSync } = await import("node:fs"); process.stdout.write([...FAMILIES.keys()].filter(f => !existsSync("studio/thumbs/family-" + f + ".webp")).filter((_, i) => i % 6 === +process.env.SHARD).join(","))' > ids.txt
  ids=$(cat ids.txt); echo "thumbs: $ids"
  [ -n "$ids" ] && node tools/thumbs.mjs --only $ids | tail -2
  for f in $(echo $ids | tr , " "); do cp studio/thumbs/family-$f.webp out/far/ || echo "no picture $f"; done
fi
files=$(ls test/*.test.mjs | grep -v "pack" | awk "NR % 6 == $S"); echo $files
node --test --test-concurrency=3 $files > out/far/tests-$SHARD.txt 2>&1; echo "tests exit $?"
if [ $SHARD = 1 ]; then pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -4 > out/far/build.txt; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS; WAIT=240 timeout 1100 python3 tools/webgpu-look.py out/far "$B/world/?seed=16&stats" "$B/world/?seed=2&stats" "$B/world/?seed=7&stats" "$B/world/?seed=45&stats" "$B/gorge/?seed=16&fly=0&stats" "$B/?_=1#family=klein&seed=3" > out/far/gpu.txt; python3 - "$B" <<PY
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); g=b.new_context(viewport={"width":360,"height":740},is_mobile=True,has_touch=True,device_scale_factor=2).new_page(); g.goto(sys.argv[1]+"/world/?seed=16&webgl&stats"); g.wait_for_timeout(60000); g.screenshot(path="out/far/gorge-page.png",timeout=120000)
PY
grep ' 404 ' /tmp/s.log | sort | uniq -c >> out/far/gpu.txt; fi

if [ $SHARD = 2 ]; then sudo apt-get install -y -q webp >/dev/null 2>&1; node tools/pantry-thumbs.mjs --missing 1 > out/far/things.txt 2>&1; mkdir -p out/far/things; for f in $(git status --porcelain -uall examples/pantry/things | awk '{print $2}'); do cp $f out/far/things/; done; fi

if [ $SHARD -ge 6 ] && [ $SHARD -le 9 ]; then pip install -q playwright 2>&1 | tail -1; export CHROME=$(which google-chrome); (node tools/serve.mjs 5612 >/dev/null 2>&1 &); sleep 3; export PORT=5612 ASIDE=1
[ $SHARD = 6 ] && timeout 1500 python3 tools/gorge-frames.py "quality=low&seed=4&fly=0" 60 3 > out/far/frames-low.txt 2>&1
[ $SHARD = 7 ] && timeout 1500 python3 tools/gorge-frames.py "seed=16&fly=0" 60 2 > out/far/frames-own.txt 2>&1
[ $SHARD = 8 ] && LIMIT=42 SIZE=195x422 timeout 1500 python3 tools/gorge-memory.py "quality=low&seed=4&fly=0" 3 > out/far/mem-limit.txt 2>&1
[ $SHARD = 9 ] && { CHOKE=0.9 SIZE=195x422 timeout 900 python3 tools/gorge-memory.py "quality=low&seed=4&fly=0" 2 > out/far/mem-choke.txt 2>&1; timeout 500 python3 tools/gorge-memory.py "quality=low&seed=4&fly=0" 1 > out/far/mem-plain.txt 2>&1; }
fi

if [ $SHARD -ge 10 ]; then pip install -q playwright pillow 2>&1 | tail -1; export CHROME=$(which google-chrome) PORT=5612; (node tools/serve.mjs 5612 >/dev/null 2>&1 &); sleep 3
[ $SHARD = 10 ] && DEEP=1 SIZE=1280x800 COLUMNS=2 timeout 1500 python3 tools/gorge-strip.py out/far/wide4 "quality=medium&seed=4" d+5,d+9,d+13,d+17 > out/far/strip4.txt 2>&1
[ $SHARD = 11 ] && DEEP=1 SIZE=1280x800 COLUMNS=2 timeout 1500 python3 tools/gorge-strip.py out/far/wide16 "quality=medium&seed=16" d+5,d+9,d+13,d+17 > out/far/strip16.txt 2>&1
fi
if [ $SHARD -ge 3 ] && [ $SHARD -le 5 ]; then pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -1 > out/far/size-$SHARD.txt; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS
case $SHARD in 3) L="nestedgate bivalveflora lipclam";; 4) L="ripplestrap callalily furlspathe";; 5) L="scalefruit polypdome furangora";; esac
U=""; for f in $L; do U="$U $B/#family=$f&seed=3"; done; WAIT=45 timeout 500 python3 tools/webgpu-look.py out/far $U > out/far/open-$SHARD.txt 2>&1; grep ' 404 ' /tmp/s.log | grep -v favicon | head -5 >> out/far/open-$SHARD.txt
fi
