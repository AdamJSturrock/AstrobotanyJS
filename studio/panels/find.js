// Find, beside the list of families: plants in your own words, the ones you kept or saw, and many side by side.
import { FAMILIES } from '../../src/index.js'
import { action, heading, note } from '../controls.js'
import { describeBox } from '../describe-box.js'
import { button, el, iconButton, tile } from '../dom.js'

export function describe(host, api) {
  const box = describeBox({ grow: api.growAnswer, world: api.world }); host.replaceChildren(box)
  const ask = box.querySelector('#describe'), said = api.said?.(); if (said) { ask.value = said; box.requestSubmit() }
  return () => {} // the answers stay while you try them
}
export function yours(host, api) {
  const shelf = api.shelf(), last = api.recent(), card = (g, name, pic, drop) => { const b = button('', () => api.openPlant(g), { title: name, 'aria-label': `Grow ${name}` }); b.append(pic, el('span', { className: 'cap' }, el('b', { textContent: name }))); return el('figure', {}, b, drop) }
  host.replaceChildren(heading(`Kept${shelf.length ? ` (${shelf.length})` : ''}`, el('button', { type: 'button', className: 'small', onclick: api.keepPlant, textContent: 'Keep this one' })),
    shelf.length ? el('div', { className: 'tiles kept' }, ...shelf.map((s, i) => card(s.g, s.name, el('span', { className: 'pic' }, el('img', { src: s.pic, alt: '' })), iconButton('close', '', () => api.dropPlant(i), { className: 'drop', title: `Drop ${s.name}`, 'aria-label': `Drop ${s.name}` })))) : note('Press the heart by a plant’s name and it waits here, in this browser.'),
    heading('Seen lately', button('Back', api.goBack, { className: 'small nav-back', title: 'The plant before ([)' }), button('Forward', api.goForward, { className: 'small nav-fwd', title: 'The next one again (])' })),
    last.length ? el('div', { className: 'tiles' }, ...last.map(r => card(r.g, r.name, tile(`family-${FAMILIES.has(r.g.family) ? r.g.family : r.g.hybrid?.a ?? ''}`, r.name, { width: 96, height: 104 })))) : note('Plants you look at are listed here.')); api.syncNav()
}
export function many(host, api) {
  const G = api.genome(), f = G && FAMILIES.get(G.family), w = api.world()
  host.replaceChildren(...[api.mode() === 'review' && action('back', 'Back to the plant', null, () => api.setMode('grow')), w && action('world', `Plants of ${w.title}`, 'Twenty-four of them', () => api.setMode('review', 'world')), f && !G.hybrid && action('many', `More ${f.name.toLowerCase()}`, 'Twenty-four of the same family', () => api.setMode('review', 'family', G.family)), G && action('vary', 'Variations of this one', 'Its dials nudged a little, then a lot', () => api.setMode('review', 'vary')), action('families', 'One of every family', `All ${w ? w.families.size : FAMILIES.size} of them. Takes a while`, () => api.setMode('review', 'all')), action('dice', 'Anything at all', 'Whatever comes up', () => api.setMode('review', 'mix')), action('mix', 'Crosses and hybrids', 'Two families in each', () => api.setMode('review', 'hybrids'))].filter(Boolean))
}
