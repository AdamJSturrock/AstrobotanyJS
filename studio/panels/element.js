// Element: put a matter of the alien periodic table into the plant on show, or a mix of up to three. It is part of the plant's genome,
// so links, saved plants and files keep it, and taking it out gives back the plant as it was. Listed in studio/panels.js.
import { COLUMNS, elementOf, ELEMENTS, EXOTICS, infuse, loreOf, matterFrom, plainOf, reactionOf } from '../../src/index.js'
import { action, chips, choices, heading, note, slider, toggle } from '../controls.js'
import { el } from '../dom.js'
// The same pictures as examples/elements.html, one file: sixteen across, ten down. Only fetched when this panel is opened.
const SHEET = new URL('examples/elements/table.webp', document.baseURI).href, face = n => `url("${SHEET}") ${(n - 1) % 16 / 15 * 100}% ${Math.floor((n - 1) / 16) / 9 * 100}% / 1600% 1000%`
const SETS = [...COLUMNS.map(c => [c.id, c.name, c.say]), ['exotic', 'Exotic', 'Not made of atoms at all']], MOST = 3
let shelf = null, mixing = false, amount = 0.6 // what the panel was last left on

export function build(host, api) {
  const G = api.genome(), I = G.infused, mix = I?.mix ?? [], has = s => mix.some(m => m[0] === s), first = mix[0] && elementOf(mix[0][0]); if (I) amount = I.amount
  shelf ??= first?.column ?? 'glim'
  const put = (list, k = amount, draft = false) => { const g = list.length ? infuse(api.genome(), { mix: Object.fromEntries(list) }, k) : plainOf(api.genome()); api.plant(g, { frame: false, record: !draft, draft }); if (!draft) api.refresh() } // the panel answers at once, the plant when it has grown
  // One share moves, and the others make room for it.
  const share = (s, v, draft) => { const rest = mix.filter(m => m[0] !== s), all = rest.reduce((n, m) => n + m[1], 0); return put([[s, v], ...rest.map(([k, w]) => [k, w / all * (1 - v)])], amount, draft) }
  const tap = n => { const s = elementOf(+n).symbol; if (!mixing || !mix.length) return put(has(s) && mix.length === 1 ? [] : [[s, 1]]); if (has(s)) return put(mix.filter(m => m[0] !== s)); if (mix.length >= MOST) return api.say(`Up to ${MOST} at once. Tap one that is in it to take it out.`); const v = 1 / (mix.length + 1); return put([...mix.map(([k, w]) => [k, w * (1 - v)]), [s, v]]) }
  const any = () => { let seed = Math.floor(Math.random() * 1e6); shelf = elementOf(matterFrom({ any: seed }).recipe.mix[0][0]).column; return put(matterFrom({ any: seed }).recipe.mix.slice(0, MOST)) }

  const all = [] // laid out in one go: the panel is built again over the old one
  if (first) {
    const M = matterFrom(I); all.push(heading(M.name), note(`${M.formula}. ${mix.length > 1 ? reactionOf(mix[0][0], mix[1][0]).say : `${loreOf(first).say} ${M.rule?.near ?? loreOf(first).does}`}`),
      slider('How much', { min: 0.05, max: 1, step: 0.05, value: I.amount, reset: 0.6, about: 'A trace, or all of it', set: (v, draft) => { amount = v; return put(mix, v, draft) } }),
      ...(mix.length > 1 ? mix.map(([s, v]) => slider(elementOf(s).name, { min: 0.05, max: 0.95, step: 0.05, value: v, set: (w, draft) => share(s, w, draft) })) : []),
      action('undo', 'Take it out', 'The plant as it was', () => put([])))
  } else all.push(note('Tap a matter to put it in the plant. It changes the colours, the light and what grows on it.'))
  all.push(toggle('Mix', `Tap more than one, up to ${MOST}`, mixing, on => { mixing = on }), chips('Kind of matter', SETS, shelf, id => { shelf = id; api.refresh() }))
  const set = SETS.find(s => s[0] === shelf), list = shelf === 'exotic' ? EXOTICS : ELEMENTS.filter(e => e.column === shelf)
  const tiles = choices(`${set[1]}: ${set[2]}`, list.map(e => ({ id: e.number, title: e.name, about: loreOf(e).does, swatch: face(e.number) })), 0, tap)
  tiles.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(has(elementOf(+b.dataset.choice).symbol)))); tiles.querySelectorAll('.pic').forEach(p => { p.style.aspectRatio = '1'; p.style.backgroundColor = '#0a0c18' })
  all.push(note(set[2]), tiles, action('dice', 'Any matter', 'From everything there is', any),
    el('a', { className: 'hint', href: `examples/elements.html${first ? '#' + mix.map(m => m[0]).join('+') : ''}`, target: '_blank', rel: 'noopener', textContent: 'See the whole table', style: 'display:flex;align-items:center;min-height:44px' }))
  // While mixing, the tiles stay under the finger as the list above them grows.
  const row = () => host.querySelector('.tiles')?.offsetTop, was = row(); host.replaceChildren(...all); const by = row() - was; if (mixing && by) requestAnimationFrame(() => { host.scrollTop += by })
}
