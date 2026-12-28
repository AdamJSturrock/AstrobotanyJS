#!/bin/bash
# Build the site from the commit checked out here and put it on the gh-pages branch, which GitHub Pages serves.
# GitHub runs this after the tests pass on main (.github/workflows/test.yml); npm run publish-site does the same by hand.
set -e
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "Commit your changes first."; exit 1; }
repo=$PWD; sha=$(git rev-parse --short=7 HEAD); site=$(mktemp -d); work=$(mktemp -d)
trap 'cd "$repo"; git worktree remove --force "$work/w" 2>/dev/null || true; git branch -qD gh-pages-new 2>/dev/null || true; rm -rf "$site" "$work"' EXIT
node tools/site.mjs --out "$site"
if git ls-remote --exit-code --heads origin gh-pages > /dev/null; then git fetch -q --depth=8 origin +gh-pages:refs/remotes/origin/gh-pages; git worktree add -q --detach "$work/w" origin/gh-pages
else git worktree add -q --detach "$work/w" HEAD; (cd "$work/w" && git checkout -q --orphan gh-pages-new && git rm -rfq .); fi
cd "$work/w"
# A page opened before this still asks for its own panels and plant code, whose names change with every build. What the last eight
# builds were made of stays, so that nobody's open Studio breaks when we publish.
old=$(git log -8 --format=%H)
find . -mindepth 1 -maxdepth 1 -not -name .git -exec rm -rf {} +
cp -R "$site"/. .
hashed='^studio/([A-Za-z0-9_.-]+-[0-9A-Z]{8}\.js|grow-[0-9A-Za-z]+/.+)$'
find studio -type f | grep -E "$hashed" | sort > studio/build.txt || true # what this build is made of, so that what it kept from others is not kept for ever
for c in $old; do
  { git show "$c:studio/build.txt" 2>/dev/null || git ls-tree -r --name-only "$c" -- studio; } | { grep -E "$hashed" || true; } | while read -r f; do [ -e "$f" ] || { mkdir -p "$(dirname "$f")"; git show "$c:$f" > "$f"; }; done
done
git add -A
if git diff --cached --quiet; then echo "The site is already up to date with $sha."; exit 0; fi
git commit -qm "Site from $sha"; git push -q origin HEAD:refs/heads/gh-pages; echo "published $sha"
