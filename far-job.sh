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
if [ $SHARD = 1 ]; then pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -4 > out/far/build.txt; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS; timeout 600 python3 tools/pantry-look.py $B out/far/pantry > out/far/pantry-look.txt 2>&1; WAIT=240 timeout 1100 python3 tools/webgpu-look.py out/far "$B/kitchen/?from=honeytap/fruit/101&cut=y.9876.8269.6627.4996" "$B/#family=runnerberry&seed=3" "$B/#family=sunwheel&seed=3" "$B/gorge/?seed=7" > out/far/gpu.txt 2>&1; grep ' 404 ' /tmp/s.log | sort | uniq -c >> out/far/gpu.txt; fi

if [ $SHARD = 2 ]; then sudo apt-get install -y -q webp >/dev/null 2>&1; node tools/pantry-thumbs.mjs --missing 1 > out/far/things.txt 2>&1; mkdir -p out/far/things; for f in $(git status --porcelain -uall examples/pantry/things | awk '{print $2}'); do cp $f out/far/things/; done; fi
