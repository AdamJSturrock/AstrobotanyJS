export PATH=$PATH; [ $SHARD = 0 ] && nproc
node - <<"E" > ids.txt
const { FAMILIES } = await import(process.cwd() + "/src/index.js"); const { existsSync } = await import("node:fs"); console.log([...FAMILIES.keys()].filter(f => !existsSync("studio/thumbs/family-" + f + ".webp")).filter((_, i) => i % +process.env.SHARDS === +process.env.SHARD).join(","))
E
ids=$(cat ids.txt); [ -n "$ids" ] && node tools/thumbs.mjs --only $ids > /dev/null 2>&1; for f in $(echo $ids | tr , " "); do cp studio/thumbs/family-$f.webp out/far/ 2>/dev/null; done
files=$(ls test/*.test.mjs | grep -v "thumbs\|pack" | awk "NR % $SHARDS == $SHARD"); echo $files
node --test --test-concurrency=3 $files > out/far/tests-$SHARD.txt 2>&1; echo "tests exit $?"
