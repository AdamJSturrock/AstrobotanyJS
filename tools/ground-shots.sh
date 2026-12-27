#!/bin/sh
# Pictures of examples/ground.html in Chrome, for looking at the ground as it is really drawn (WebGL 2):  sh tools/ground-shots.sh out/ground
set -e
D=${1:-out/ground}; mkdir -p "$D"; node tools/serve.mjs 5273 & S=$!; trap 'kill $S' EXIT; sleep 2
U='http://localhost:5273/examples/ground.html'; READY='until:globalThis.demo&&demo.place'; BARE="eval:document.querySelector('nav').style.display='none';document.getElementById('hud').style.display='none';demo.hold(true)"
WALK="eval:demo.look([0.4,demo.place.land(0.4,7.5)+1.65,7.5],[-0.6,demo.place.land(-0.6,3.4)+0.05,3.4]);demo.draw();demo.draw()"
DOWN="eval:demo.look([0.6,demo.place.land(0.6,4.6)+1.9,4.6],[0.2,demo.place.land(0.2,3.3),3.3]);demo.draw();demo.draw()"
DPR=2 python3 tools/shot.py "$U?planet=Low-gravity%20moss%20moon&ground=basalttiles" "$D/hero-phone.png" 390 700 "$READY" wait:4
python3 tools/shot.py "$U?planet=Red%20dwarf%20jungle&ground=veinflesh" "$D/hero-wide.png" 1600 1000 "$READY" wait:4
python3 tools/shot.py "$U?planet=Red%20dwarf%20jungle&night=1" "$D/pulse.png" 900 600 "$READY" wait:2 "eval:demo.pulse(demo.place.plants.findIndex((p,i)=>demo.place.net.neighbours(i).length>1));0" wait:1
for K in "Lava%20world glowclay" "Copper%20desert crystalsand" "Second%20Earth breathmoss" "Ice%20moon lumice" "Ice%20moon hoarfrost" "Low-gravity%20moss%20moon basalttiles" "Red%20dwarf%20jungle veinflesh" "Second%20Earth peat"; do set -- $K; python3 tools/shot.py "$U?planet=$1&ground=$2&bare=1" "$D/$2-.png" 900 600 "$READY" "$BARE" "$WALK" shot:walk "$DOWN" shot:down; done
