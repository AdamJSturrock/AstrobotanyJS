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
if [ $SHARD = 1 ]; then pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -4 > out/far/build.txt; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS; WAIT=240 timeout 1100 python3 tools/webgpu-look.py out/far "$B/gorge/?seed=4&stats" "$B/gorge/?seed=16&fly=25&stats" "$B/gorge/?place=reef&seed=2" "$B/world/?seed=16" > out/far/gpu.txt; ls tools/gorge-frames.py && (node tools/serve.mjs 5612 >/dev/null 2>&1 & sleep 2; PORT=5612 timeout 900 python3 tools/gorge-frames.py "quality=low&seed=4&fly=0" 60 3 > out/far/frames.txt 2>&1; DEEP=1 PORT=5612 timeout 600 python3 tools/gorge-strip.py out/far/dive "quality=low&seed=4" d-1,d-0.3,d3,d12,u-1.5,u0.5 > out/far/strip.txt 2>&1) 2>&1; python3 - "$B" <<PY
import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]); g=b.new_context(viewport={"width":360,"height":740},is_mobile=True,has_touch=True,device_scale_factor=2).new_page(); g.goto(sys.argv[1]+"/gorge/?seed=4&webgl&stats"); g.wait_for_timeout(60000); g.screenshot(path="out/far/gorge-page.png",timeout=120000)
PY
grep ' 404 ' /tmp/s.log | sort | uniq -c >> out/far/gpu.txt; fi

if [ $SHARD = 2 ]; then sudo apt-get install -y -q webp >/dev/null 2>&1; node tools/pantry-thumbs.mjs --missing 1 > out/far/things.txt 2>&1; mkdir -p out/far/things; for f in $(git status --porcelain -uall examples/pantry/things | awk '{print $2}'); do cp $f out/far/things/; done; fi
