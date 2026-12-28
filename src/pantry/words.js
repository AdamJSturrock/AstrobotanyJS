// The words of the pantry: kinds, tastes and textures, and one line about an item. Imports nothing, so any page or worker can have it.
/** Everything an item can be. */
export const KINDS = ['fruit', 'vegetable', 'seed', 'egg', 'herb', 'spice', 'grain', 'nut', 'mushroom', 'root', 'leaf', 'flower', 'sap', 'crystal', 'meat']
/** Five tastes we know and three nobody here has: hum is felt in the teeth like a low note, glint is cold and bright as light on water, echo comes back a minute later. */
export const TASTES = { sweet: 'sweet', sour: 'sour', salt: 'salty', bitter: 'bitter', umami: 'savoury', hum: 'humming', glint: 'glinting', echo: 'echoing' }
/** How it feels, what a blade does to it (cut: a word teams can act on), and what heat makes of it. hard, wet, stretch: 0..1. */
export const TEXTURES = {
  crisp: { hard: 0.6, wet: 0.5, stretch: 0.05, cut: 'snaps', cook: 'softens and turns sweet' }, juicy: { hard: 0.3, wet: 1, stretch: 0.1, cut: 'bursts', cook: 'collapses into a sauce' }, gooey: { hard: 0.12, wet: 0.8, stretch: 0.9, cut: 'strings', cook: 'runs, then sets as a glaze' },
  stringy: { hard: 0.35, wet: 0.4, stretch: 0.7, cut: 'pulls into threads', cook: 'falls apart in ribbons' }, crumbly: { hard: 0.4, wet: 0.1, stretch: 0, cut: 'crumbles', cook: 'toasts and browns' }, elastic: { hard: 0.3, wet: 0.4, stretch: 1, cut: 'springs back', cook: 'puffs up' },
  brittle: { hard: 0.9, wet: 0, stretch: 0, cut: 'cracks', cook: 'melts to clear glass' }, foamy: { hard: 0.05, wet: 0.3, stretch: 0.2, cut: 'sighs', cook: 'sets like meringue' }, molten: { hard: 0.15, wet: 0.9, stretch: 0.6, cut: 'pours', cook: 'keeps its own heat' },
  creamy: { hard: 0.1, wet: 0.5, stretch: 0.2, cut: 'parts like butter', cook: 'browns at the edges' }, waxy: { hard: 0.35, wet: 0.15, stretch: 0.15, cut: 'curls', cook: 'turns clear and soft' }, jelly: { hard: 0.12, wet: 0.7, stretch: 0.5, cut: 'wobbles, then gives', cook: 'melts, and sets again cold' },
  grainy: { hard: 0.55, wet: 0.15, stretch: 0, cut: 'grates', cook: 'swells to twice its size' }, layered: { hard: 0.35, wet: 0.35, stretch: 0.1, cut: 'opens in leaves', cook: 'crisps leaf by leaf' }, popping: { hard: 0.2, wet: 0.9, stretch: 0.3, cut: 'pops', cook: 'pops louder' }, silky: { hard: 0.08, wet: 0.3, stretch: 0.6, cut: 'slides', cook: 'wilts to ribbons' },
}
/** One line about how it tastes, for a card or a menu. */
export const tasteLine = i => `${i.tastes.map(t => TASTES[t]).join(' and ')}, ${i.texture}${i.heat > 0.4 ? ', hot' : i.heat < -0.2 ? ', cold on the tongue' : ''}. Smells of ${i.scent}.`.replace(/^./, c => c.toUpperCase())
