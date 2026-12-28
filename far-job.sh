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
if [ $SHARD = 9 ] || [ $SHARD = 10 ]; then pip install -q playwright 2>&1 | tail -1; export CHROME=$(which google-chrome); (node tools/serve.mjs 5612 >/dev/null 2>&1 &); sleep 2
if [ $SHARD = 9 ]; then L="fotree fodrift fovine"; else L="fomat foarch fostar folantern"; fi; P="dimensions.html?fold=32&seed=2"; for f in $L; do P="$P dimensions.html?plant=$f&still"; done
WAIT=150 timeout 900 python3 tools/webgpu-look.py out/far $P > out/far/gpu$SHARD.txt 2>&1; fi
