#!/bin/zsh
# Build the Studio from the commit checked out here and put it on the gh-pages branch, which GitHub Pages serves.
set -e
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1 }
sha=$(git rev-parse --short HEAD); site=$(mktemp -d); work=$(mktemp -d)
node tools/site.mjs --out "$site"
git fetch -q origin
if git rev-parse -q --verify origin/gh-pages > /dev/null; then git worktree add -q --detach "$work/w" origin/gh-pages
else git worktree add -q --detach "$work/w" HEAD; (cd "$work/w" && git checkout -q --orphan gh-pages-new && git rm -rfq .); fi
cd "$work/w"
# Tabs opened before this still ask for the plant code of the last build, so that one folder stays a build longer.
last=$(grep -hoE 'grow-[0-9A-Za-z]+/' studio/*.js 2>/dev/null | sort -u | tr -d / || true)
for d in ${(f)last}; do [ -d "studio/$d" ] && cp -R "studio/$d" "$work/$d"; done
find . -maxdepth 1 -not -name .git -not -name . -exec rm -rf {} +
cp -R "$site"/. .
for d in ${(f)last}; do [ -d "$work/$d" ] && [ ! -d "studio/$d" ] && cp -R "$work/$d" "studio/$d"; done || true
git add -A; git commit -qm "Site from $sha"; git push -q origin HEAD:refs/heads/gh-pages; echo "published $sha"
cd - > /dev/null; git worktree remove --force "$work/w"; git branch -qD gh-pages-new 2>/dev/null || true
