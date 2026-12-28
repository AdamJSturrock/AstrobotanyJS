// Second editions. A family drawn again keeps its id, its name and its old drawing: remake(id, { build, genes, ... }) lays a second
// definition over the first, and that is what grows. A genome with `edition: 1` grows the plant it always was, byte for
// byte. The same seed keeps its colours and its height, so old and new can stand side by side.
//
// EDITION.now is the edition a genome gets when it names none. Set to 1, every plant is its first drawing unless it says `edition: 2`.
// Plain data and small, so the page knows the dials of a second edition before its code has been fetched (tools/split.mjs).
export const EDITION = { now: 2 }
/** id -> what the second edition says differently: any key of defineFamily(), genes and build above all. */
export const REMADE = new Map()
export const remake = (id, over) => { REMADE.set(id, over); return over }
const made = new WeakMap()
/** A family as the edition of a genome has it. genes, when given, take the place of the first edition's; everything else is laid over it. */
export function editionOf(family, edition = EDITION.now) {
  const over = edition === 2 && family && REMADE.get(family.id); if (!over) return family
  const old = made.get(over); if (old?.first === family) return old
  // Laid over property by property: on the built site a family's description may still be on its way, and is read when asked for.
  const f = Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(family), ...Object.getOwnPropertyDescriptors({ ...over, edition: 2, first: family }) }); made.set(over, f); return f
}
