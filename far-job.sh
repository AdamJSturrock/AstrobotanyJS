mkdir -p out/far; pip install -q playwright 2>&1 | tail -1; node tools/site.mjs --out /tmp/s/AstrobotanyJS 2>&1 | tail -1 >/dev/null; (cd /tmp/s && python3 -m http.server 5679 >/tmp/s.log 2>&1 &); sleep 2; export CHROME=$(which google-chrome); B=http://localhost:5679/AstrobotanyJS
case $SHARD in 0|1|2) U="$B/gorge/?seed=4&fly=25&stats";; 3) U="$B/gorge/?seed=4&fly=25";; 4) U="$B/gorge/?seed=4&fly=10&stats";; *) U="$B/gorge/?seed=9&fly=40&stats";; esac
WAIT=90 timeout 700 python3 tools/webgpu-look.py out/far/$SHARD "$U" "$U" "$U" > out/far/stall-$SHARD.txt 2>&1
