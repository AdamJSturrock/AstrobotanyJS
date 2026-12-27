// Grows plants away from the game's own thread, so play does not wait for the one you are choosing.
// Adapted from ProcThreeTree's plugins/spawn/mod/worker.js (MIT, Copyright (c) 2026 SamG-Coder and contributors; see THIRD_PARTY.md).
import { recipeOf, levelOf, pack, rowOf, trunks } from "./generator.js";
self.onmessage = ({ data: ask }) => {
  try {
    const recipe = recipeOf(ask);
    if (!recipe) throw new Error("no plant has the number " + ask.model);
    const cache = new Map(), d = levelOf(recipe, 2, ask.phone, cache), move = [];
    const levels = ask.whole ? [1, 2, 3, 4, 5].map((k) => { const p = pack(levelOf(recipe, k, ask.phone, cache)); p.index = p.index.slice(); move.push(p.data.buffer, p.index.buffer); return p; }) : null;
    self.postMessage({ key: ask.key, row: rowOf(d), height: d.height, trunk: trunks(d), levels }, move);
  } catch (e) { self.postMessage({ key: ask.key, error: String(e?.message ?? e) }); }
};
