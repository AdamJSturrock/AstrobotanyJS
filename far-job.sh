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
if [ $SHARD = 9 ]; then pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS | tail -1; ls -la /tmp/s/AstrobotanyJS/kitchen /tmp/s/AstrobotanyJS/gorge > out/far/sizes.txt; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS; WAIT=240 timeout 1200 python3 tools/webgpu-look.py out/far "$B/gorge/?place=reef&seed=4" "$B/gorge/?seed=4" "$B/world/?seed=7" "$B/world/?seed=12" "$B/ground/" "$B/kitchen/?form=nigiri" "$B/kitchen/?form=stack" > out/far/gpu9.txt 2>&1; grep ' 404 ' /tmp/s.log | grep GET >> out/far/gpu9.txt; fi

if [ $SHARD = 10 ]; then pip install -q playwright 2>&1 | tail -1; export CHROME=$(which google-chrome); timeout 1200 sh tools/ground-shots.sh out/far/ground gl > out/far/ground-gl.txt 2>&1; fi
if [ $SHARD = 11 ]; then pip install -q playwright 2>&1 | tail -1; export CHROME=$(which google-chrome); timeout 1200 sh tools/ground-shots.sh out/far/ground gpu > out/far/ground-gpu.txt 2>&1; fi
