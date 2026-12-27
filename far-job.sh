pip install -q playwright 2>&1 | tail -1
(node tools/serve.mjs 5612 >/dev/null 2>&1 &); sleep 3
export CHROME=$(which google-chrome || which chromium || find / -name chrome -type f 2>/dev/null | head -1); echo $CHROME
L=(afflict.html bleed.html breed.html cards.html climb.html dimensions.html elements.html "elements.html#Uni" "elements.html#Con+Gl" "fx.html" "fx.html?at=embers" "fx.html?at=arcs" game-lod.html ground.html holo.html impostors.html leaves.html "leaves.html?show=tree&leaf=abyss-moth" magic.html ninja.html planet-field.html play.html seeds.html slice.html surfaces.html twins.html world.html "http://localhost:5612/" "http://localhost:5612/#family=stormstone&seed=101" "http://localhost:5612/#family=dmtree&seed=7" "http://localhost:5612/#family=gelheart&seed=3" "http://localhost:5612/#field" "http://localhost:5612/#family=glimquat&seed=101" "dimensions.html?mode=slice" "holo.html?look=voxels" "holo.html?look=xray")
P=(); for i in "${!L[@]}"; do [ $((i % 12)) = $SHARD ] && P+=("${L[$i]}"); done
WAIT=240 timeout 1500 python3 tools/webgpu-look.py out/far "${P[@]}"; echo done $?
