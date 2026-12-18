## Summary

<!-- What does this pull request add or fix? For a new plant family, mention its Earth cousin (if any), what makes it alien, and link any related Plant idea issue (e.g. Closes #123). -->

## Picture sheet

<!-- For new or updated plant families, drag and drop a sheet of fresh seeds rendered with:
     node tools/sheet.mjs --family <id> --seeds 101-108 --out out/<id>.png
     Add a night or motion sheet too if it glows or moves strongly. -->

## Checklist

<!-- Tick everything that applies (see CONTRIBUTING.md for exact commands and rules). -->

- [ ] `npm test` passes
- [ ] `node tools/check.mjs --family <id>` passes (clean geometry, normals, ground contact and within the triangle/speed budget)
- [ ] `node tools/joins.mjs --family <id>` passes (no unintended floating pieces or visible open edges)
- [ ] `node tools/tears.mjs --family <id>` passes (parts stay joined to their stems while breathing, throbbing, beating and swaying)
- [ ] Checked fresh seeds with `node tools/sheet.mjs` and attached the picture sheet above (distinct silhouettes and body plans across seeds, not only colour changes)
- [ ] Plain ES modules, no `three.js` imports outside `src/three/`, randomness only from `ctx.rng`
- [ ] Any shader maths changes guard against zeros (`pow`, `normalize`, `atan`, divisions) and stay in sync with `src/motion.js`
- [ ] Original work only (no uncredited third-party code without a compatible licence in `THIRD_PARTY.md`, and no designs, names or characters from films, games or other artists)
- [ ] Contributions are licensed under the MIT licence
