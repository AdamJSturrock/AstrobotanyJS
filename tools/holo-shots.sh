#!/bin/sh
# Contact sheets of every hologram look, for machines with a browser. sh tools/holo-shots.sh OUT CHUNK   (CHUNK 1..6, or all)
# Needs python3 with playwright and Chrome (CHROME= its path). Without a graphics card a chunk takes one to five minutes.
out=${1:-out/holo}; chunk=${2:-all}; port=${PORT:-5878}; mkdir -p "$out"; node tools/serve.mjs "$port" & serve=$!; trap 'kill $serve' EXIT; sleep 1
sheet() { python3 tools/shot.py "http://localhost:$port/tools/holo-lab.html?$4" "$out/$1.png" "$2" "$3" "until:document.title==='done'" "eval:JSON.stringify(window.errs)"; }
page() { DPR=2 python3 tools/shot.py "http://localhost:$port/examples/holo.html?$2" "$out/$1.png" 390 844 'until:window.ready' wait:6; }
A=projection,genome,lattice,slices,points,xray,blueprint,ghost; B=sticker,security,broken,ember,frost,map,sonar,voxel; C=ink,stained,echo,scan,solid,dark,gold,quantum
big='d=.4&cols=4&w=400&h=540'; small='d=.3&cols=6&w=200&h=270'
run() { case $1 in
  1) sheet flower-a 1620 1120 "f=starbloom&$big&looks=$A"; sheet flower-b 1620 1120 "f=starbloom&$big&looks=$B"; sheet flower-c 1620 1120 "f=starbloom&$big&looks=$C" ;;
  2) sheet fruit-a 1620 1120 "pair=$(echo $A | sed 's/[a-z]*/bloodmango:4c:&/g')&$big"; sheet fruit-b 1620 1120 "pair=$(echo $B | sed 's/[a-z]*/bloodmango:4c:&/g')&$big"; sheet fruit-c 1620 1120 "pair=$(echo $C | sed 's/[a-z]*/bloodmango:4c:&/g')&$big" ;;
  3) sheet day-flower 1220 1150 "f=starbloom&$small&day=1&t=5"; sheet day-stone 1220 1150 "f=geodeheart&$small&day=1&t=5"; sheet stone 1220 1150 "f=geodeheart&$small" ;;
  4) sheet tree 1220 1150 "f=cherry&seed=6&$small&t=7"; sheet far 1220 600 "f=staghorn&seed=5&d=.25&cols=12&w=100&h=130&far=2.2" ;;
  5) for s in 25 50 75; do sheet appear-$s 1220 1150 "f=starbloom&$small&shown=.$s"; done ;;
  6) for i in 0 1 3 5 7; do page phone-$i "at=$i"; done; page phone-day "at=0&look=dark&day=1"; DPR=1 python3 tools/shot.py "http://localhost:$port/examples/holo.html?at=6" "$out/wide.png" 1440 900 'until:window.ready' wait:6 ;;
esac; }
if [ "$chunk" = all ]; then for i in 1 2 3 4 5 6; do run $i; done; else run "$chunk"; fi
