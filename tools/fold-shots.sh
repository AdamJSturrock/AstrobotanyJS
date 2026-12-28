#!/bin/sh
# Pictures of the fold plants and of the panel "8 to 32" in a real browser: sh tools/fold-shots.sh OUT gpu|gl   (WebGPU in software, or WebGL2)
out=${1:-out/fold}; port=${PORT:-5933}; mkdir -p "$out"; node tools/serve.mjs "$port" & serve=$!; trap 'kill $serve' EXIT; sleep 1
if [ "${2:-gpu}" = gpu ]; then
  set -- "dimensions.html?fold=32&seed=2"; for f in forose folantern fofan fomandala fotree fodrift fovine fomat foarch fostar; do set -- "$@" "dimensions.html?plant=$f&still"; done
  PORT=$port WAIT=${WAIT:-150} python3 tools/webgpu-look.py "$out/gpu" "$@"
else
  python3 tools/shot.py "http://localhost:$port/examples/dimensions.html?fold=12&seed=4" "$out/panel.png" 390 844 until:window.ready wait:2 shot:1 'click:#another' wait:3 shot:2 'click:#grown' "until:/Grown/.test(document.getElementById('why').textContent)" wait:3 shot:3 'click:#turn' wait:2 shot:4
fi
