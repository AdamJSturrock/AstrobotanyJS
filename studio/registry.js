// Every panel of the Studio is one small object. Whoever adds a feature adds one (studio/panels.js), and it gets its place on the
// phone and the desktop and its lines in the search. A panel's code is only fetched when someone opens it. No DOM here.
export const GROUPS = {
  find: { title: 'Find', icon: 'find', about: 'Plants: by name, by kind, by description' },
  shape: { title: 'Shape', icon: 'shape', about: 'What the plant is built of' },
  look: { title: 'Look', icon: 'look', about: 'Colour, glow, season and camera' },
  world: { title: 'World', icon: 'world', about: 'The planet, its sky and its wind' },
  share: { title: 'Share', icon: 'share', about: 'Pictures, links and 3D files' },
}
export const PANELS = new Map()
/**
 * id, group (a key of GROUPS), title (one or two plain words), about (one line), keywords (what a person would type),
 * build(host, api): fill the empty element `host`. Return nothing to be built again when the plant changes, or a function (or
 * { refresh, leave }) to be told instead. modes: 'all', or a list of grow, hybrid, review, field (grow and hybrid when left out).
 * when(api): false hides it. genes: groups of dials it shows, so the search can lead to each of them.
 */
export function addPanel(p) {
  for (const k of ['id', 'group', 'title', 'build']) if (!p?.[k]) throw new Error(`addPanel: a panel needs ${k}`)
  if (!GROUPS[p.group]) throw new Error(`addPanel: no group called ${p.group}; there are ${Object.keys(GROUPS).join(', ')}`)
  if (PANELS.has(p.id)) throw new Error(`addPanel: there is a panel ${p.id} already`)
  const all = { about: '', keywords: '', modes: ['grow', 'hybrid'], order: PANELS.size, ...p }; PANELS.set(p.id, all); return all
}
export const showsIn = (p, mode, api) => (p.modes === 'all' || p.modes.includes(mode)) && (!p.when || !!p.when(api))
export const panelsOf = (group, mode, api) => [...PANELS.values()].filter(p => p.group === group && showsIn(p, mode, api)).sort((a, b) => a.order - b.order)
/** The panel that shows a group of dials: the one that names it, or the one that takes whatever no other names. */
export const panelFor = genes => [...PANELS.values()].find(p => p.genes?.includes(genes)) ?? [...PANELS.values()].find(p => p.genes?.includes('*'))
