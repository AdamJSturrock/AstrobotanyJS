// Mix two: families crossed part by part, plants invented from a name, and plants from the body-plan grammar.
import { FAMILIES, recipeOf, SLOT_FIELD, SLOT_LABEL, SLOTS } from '../../src/index.js'
import { action, chips, heading, note, slider } from '../controls.js'
import { button, el, icon, pretty, tile } from '../dom.js'

export function build(host, api) {
  const G = api.genome(), h = api.hybrid(), on = api.mode() === 'hybrid', name = el('input', { type: 'text', id: 'species-name', value: G.formula?.input ?? '', placeholder: 'Frostlamp', autocomplete: 'off', enterKeyHint: 'go' })
  const invent = [heading('Invent one from a name'), el('form', { className: 'askrow', onsubmit: e => { e.preventDefault(); if (name.value.trim()) api.fromName(name.value.trim()) } }, el('label', { className: 'sr', for: 'species-name', textContent: 'A name for a new species' }), name, el('button', { type: 'submit', textContent: 'Grow' })),
    action('dice', 'Invent a body plan', 'A plant of no family at all', api.surprise)]
  if (!on) return void host.replaceChildren(action('mix', 'Mix this with another family', 'Limbs of one, heads and skin of the other', () => api.splice(), { className: 'action first' }), action('dice', 'Mix any two', 'Both picked for you', api.randomPair), ...invent)
  const top = (rec, s) => Object.entries(rec.slots[s] ?? {}).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none', fam = { a: FAMILIES.get(h.a), b: FAMILIES.get(h.b) }, rec = { a: recipeOf(h.a), b: recipeOf(h.b) }
  const card = side => { const f = fam[side], b = button('', () => { api.pickSide(side); api.open('plants') }, { className: `parent side-${side}`, title: `Choose another family for ${side.toUpperCase()}` }); b.append(tile(`family-${f?.id}`, f?.name ?? side, { width: 72, height: 84 }), el('span', {}, el('i', { textContent: side.toUpperCase() }), el('b', { textContent: f?.name ?? side }), el('small', { textContent: 'Change' }))); return b }
  const row = s => { const owner = h.slots[s] ?? 'a'; return el('div', { className: 'slotrow' }, el('span', {}, el('b', { textContent: SLOT_LABEL[s] }), el('small', { textContent: pretty(G.hybrid ? G[SLOT_FIELD[s]] ?? top(rec[owner], s) : top(rec[owner], s)) })), chips(SLOT_LABEL[s], ['a', 'b'].map(x => [x, x.toUpperCase(), `${fam[x]?.name ?? x}: ${pretty(top(rec[x], s))}`]), owner, x => api.setSlot(s, x))) }
  host.replaceChildren(el('div', { className: 'parents' }, card('a'), card('b')),
    el('div', { className: 'row' }, el('button', { type: 'button', className: 'main', onclick: api.mixSlots, title: 'A or B at random for each part' }, icon('dice'), el('span', { textContent: 'Shuffle' })), button('Swap', api.swapParents, { title: 'A becomes B' }), button('Any two', api.randomPair, { title: 'Two families at random' }), !G.hybrid ? button('Back to A and B', api.resplice) : null, button('Leave', () => api.setMode('grow'), { title: 'Back to plants of one family' })),
    chips('How to join them', [['slots', 'Part by part', 'Six parts, each from A or B'], ['graft', 'Graft whole bodies', 'B grows out of A']], h.mode === 'graft' ? 'graft' : 'slots', m => api.setHybridMode(m)),
    slider('Blend', { value: h.blend, step: 0.02, about: 'All A to all B', reset: 0.5, set: (v, draft) => api.setBlend(v, draft) }),
    heading('Which gives what'), ...SLOTS.map(row), ...invent, note('Pick A or B, then any family under Find, to change a parent.'))
}
