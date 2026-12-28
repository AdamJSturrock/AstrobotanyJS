#!/bin/sh
# Pictures of examples/ground.html as it is really drawn:  sh tools/ground-shots.sh out/ground [gl | gpu]      (both when left out)
# gl: Chrome with WebGL 2, three walks, a phone and every newer ground close up. gpu: WebGPU drawn in software, with every error it reports (tools/webgpu-look.py).
D=${1:-out/ground}; DO=${2:-both}; P=${PORT:-5273}; mkdir -p "$D"; node tools/serve.mjs "$P" & S=$!; trap 'kill $S' EXIT; sleep 2
U="http://localhost:$P/examples/ground.html"; READY='until:globalThis.demo&&demo.place'; BARE="eval:document.querySelector('nav').style.display='none';document.getElementById('hud').style.display='none';demo.hold(true)"
WALK="eval:demo.look([0.4,demo.place.land(0.4,7.5)+1.65,7.5],[-0.6,demo.place.land(-0.6,3.4)+0.05,3.4]);demo.draw();demo.draw()"
DOWN="eval:demo.look([0.6,demo.place.land(0.6,4.6)+1.1,4.6],[0.4,demo.place.land(0.4,3.8),3.8]);demo.draw();demo.draw()"
if [ "$DO" != gpu ]; then
  N=1; for K in "Red%20dwarf%20jungle sporecarpet" "Lava%20world emberveil" "Second%20Earth rimpools"; do set -- $K; python3 tools/shot.py "$U?planet=$1&ground=$2" "$D/walk-$N.png" 1080 720 "$READY" "$BARE" "$WALK"; N=$((N + 1)); done
  DPR=2 python3 tools/shot.py "$U?planet=Copper%20desert&ground=bonegravel" "$D/phone.png" 390 700 "$READY" wait:4
  for K in "Lava%20world obsidian" "Red%20dwarf%20jungle chitinplate" "Carbon%20world oilmud" "Blue%20star%20meadow crystalscree" "Copper%20desert saltpan" "Copper%20desert agatefloor" "Second%20Earth silkfloor" "Ocean%20world coralrubble" "Ice%20moon hoarfrost"; do set -- $K; python3 tools/shot.py "$U?planet=$1&ground=$2&bare=1" "$D/$2-.png" 900 560 "$READY" "$BARE" "$WALK" shot:walk "$DOWN" shot:down; done
fi
if [ "$DO" != gl ]; then PORT=$P WAIT=${WAIT:-150} python3 tools/webgpu-look.py "$D/gpu" "ground.html?planet=Red%20dwarf%20jungle&ground=sporecarpet" "ground.html?planet=Carbon%20world&ground=oilmud&bare=1"; fi
