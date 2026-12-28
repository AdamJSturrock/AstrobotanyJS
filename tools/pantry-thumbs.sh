#!/bin/sh
# Every item picture of the pantry, on several machines at once. Needs cwebp (apt-get install webp).
#   sh tools/pantry-thumbs.sh draw 3 8     machine 3 of 8 draws its share into examples/pantry/things
#   sh tools/pantry-thumbs.sh join DIR     puts the shares found anywhere under DIR together and writes the list the page reads
set -e; cd "$(dirname "$0")/.."; things=examples/pantry/things; mkdir -p $things
case $1 in
  draw) node tools/pantry-thumbs.mjs --shard "$2/$3" ;;
  join) find "$2" -name '*.webp' -exec cp {} $things/ \; ; node tools/pantry-thumbs.mjs --missing 1; ls $things/*.webp | wc -l; du -sh $things ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
