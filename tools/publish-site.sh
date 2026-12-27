#!/bin/bash
# Build the site from the commit checked out here and put it on the gh-pages branch, which GitHub Pages serves.
# GitHub runs this after the tests pass on main (.github/workflows/test.yml); npm run publish-site does the same by hand.
set -e
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
repo=$PWD; sha=$(git rev-parse --short=7 HEAD); site=$(mktemp -d); work=$(mktemp -d)
trap 'cd "$repo"; git worktree remove --force "$work/w" 2>/dev/null || true; git branch -qD gh-pages-new 2>/dev/null || true; rm -rf "$site" "$work"' EXIT
node tools/site.mjs --out "$site"
if git ls-remote --exit-code --heads origin gh-pages > /dev/null; then git fetch -q --depth=1 origin +gh-pages:refs/remotes/origin/gh-pages; git worktree add -q --detach "$work/w" origin/gh-pages
else git worktree add -q --detach "$work/w" HEAD; (cd "$work/w" && git checkout -q --orphan gh-pages-new && git rm -rfq .); fi
cd "$work/w"
# Tabs opened before this still ask for the plant code of the last build, so that one folder stays a build longer.
last=$(grep -hoE 'grow-[0-9A-Za-z]+/' studio/*.js 2>/dev/null | sort -u | tr -d / || true)
for d in $last; do if [ -d "studio/$d" ]; then cp -R "studio/$d" "$work/$d"; fi; done
find . -mindepth 1 -maxdepth 1 -not -name .git -exec rm -rf {} +
cp -R "$site"/. .
for d in $last; do if [ -d "$work/$d" ] && [ ! -d "studio/$d" ]; then cp -R "$work/$d" "studio/$d"; fi; done
git add -A
if git diff --cached --quiet; then echo "The site is already up to date with $sha."; exit 0; fi
git commit -qm "Site from $sha"; git push -q origin HEAD:refs/heads/gh-pages; echo "published $sha"
