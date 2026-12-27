#!/bin/sh
# The pictures of deep time and bone, drawn on the CPU: sh tools/prehistoric-shots.sh out/prehistoric
o=${1:-out/prehistoric}; mkdir -p "$o"; t="node $(dirname "$0")/tiles.mjs"; set -e
$t "$o/prehistoric-hero-wide.png" 5 316x497 studio 1 dtamberwood:5 dtprototaxites:1:0.5:0.2 dtlepidodendron:4 dtcycadeoidea:4 dtpsaronius:3 dtarchaeocyath:3:0.5:0.4 dtcharnia:1 dtglossopteris:4 dttribrachidium:3 dtghostline:5
$t "$o/prehistoric-bone-wide.png" 5 316x497 studio 1 bojawtrap:3 bovertevine:3 boribnave:5 bohipchalice:5 bosuture:6 bospongehead:5 bobaleengate:3 bowingpalm:3 botusklily:6 boantler:6
$t "$o/prehistoric-night.png" 5 316x497 night 1 dtamberwood:6 dtcoalmat:5 dtcharnia:3 dtsigillaria:2 dtpsaronius:4 bohipchalice:5 boribnave:5 bowhistlereed:5 bomendwood:5 bospongehead:8
$t "$o/prehistoric-hero-phone.png" 2 388x464 studio 1 dtamberwood:6 dtcycadeoidea:3 bojawtrap:3 dttribrachidium:3 bovertevine:6 dtwilliamsonia:3
# Four seeds of every kind, to look for duds.
f=$(node -e "import('./src/index.js').then(m => console.log([...m.FAMILIES.values()].filter(f => ['deeptime', 'bone'].includes(f.habitat)).map(f => f.id).join(' ')))")
i=0; row=''; for id in $f; do row="$row $id:3 $id:5 $id:6 $id:8"; i=$((i + 1)); if [ $((i % 6)) = 0 ]; then $t "$o/seeds-$((i / 6)).png" 4 230x280 studio 0.5 $row; row=''; fi; done; [ -z "$row" ] || $t "$o/seeds-last.png" 4 230x280 studio 0.5 $row
