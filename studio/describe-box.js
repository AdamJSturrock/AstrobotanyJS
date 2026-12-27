// "Describe a plant": a line of plain words at the top of the family browser. The best answer grows at once; the others wait below it.
import { FAMILIES } from '../src/index.js'
import { button, el, tile } from './dom.js'

const HINTS = ['a sad glowing willow that hates light', 'like a cactus but soft and pink', 'half mushroom half jellyfish', 'an angry red thorn bush', 'a frozen fern at night', 'a tree of eyes, 6 metres tall', 'a very tall blue lily with orange veins']
/** grow(genome, { season, night }) plants one; world() gives the world in force, whose families the answers keep to. */
export function describeBox({ grow, world }) {
  const ask = el('input', { type: 'text', id: 'describe', placeholder: HINTS[Math.floor(Math.random() * HINTS.length)], autocomplete: 'off', spellcheck: false, enterKeyHint: 'go', maxLength: 160 })
  const out = el('div', { className: 'answers', 'aria-live': 'polite' }), form = el('form', { className: 'describe' }, el('label', { for: 'describe', textContent: 'Describe a plant' }), el('div', { className: 'askrow' }, ask, el('button', { type: 'submit', textContent: 'Grow' })), out)
  let last = '', turn = 0
  // The dictionary is fetched when someone means to use it, not on every visit.
  const dictionary = async () => { const [d, t] = await Promise.all([import('../src/engines/describe.js'), import('../src/twins/index.js')]); if (!d.describe.names.includes(t.twinName)) d.describe.names.push(t.twinName); return d }; ask // Earth plants by name come with it.onfocus = () => dictionary().catch(() => {})
  form.onsubmit = async e => {
    e.preventDefault(); let describe; try { ({ describe } = await dictionary()) } catch { out.replaceChildren(el('p', { className: 'note', textContent: 'The dictionary did not load. Try again.' })); return }
    const text = ask.value.trim() || ask.placeholder; if (!ask.value.trim()) ask.value = text
    turn = text === last ? turn + 1 : 0; last = text // the same words again draw other plants
    const w = world(), r = describe(text, { count: 5, seed: turn, families: w ? w.families : null })
    const notes = [...r.mended.map(([a, b]) => `Took “${a}” as “${b}”.`), r.unknown.length ? `Did not know: ${r.unknown.join(', ')}.` : '', r.matches.length ? '' : 'Try a kind of plant, a mood, a colour or a place.'].filter(Boolean).join(' ')
    const pick = m => { grow(m.genome, { season: r.season, night: r.night }); why.textContent = [...m.why.slice(0, 5), ...m.but.map(b => 'But ' + b)].join('. ') + '.'; out.querySelectorAll('.answer').forEach((b, i) => b.setAttribute('aria-pressed', String(r.matches[i] === m))) }
    const why = el('p', { className: 'why' }), cards = r.matches.map(m => { const f = FAMILIES.get(m.genome.hybrid?.a ?? m.family), b = button('', () => pick(m), { className: 'answer', title: m.why.join('\n') }); b.append(tile(`family-${f?.id ?? m.family}`, m.genome.name.common, { width: 48, height: 56 }), el('span', { textContent: m.genome.name.common })); return b })
    out.replaceChildren(...[notes && el('p', { className: 'note', textContent: notes }), cards.length && el('div', { className: 'row' }, ...cards), cards.length && why].filter(Boolean)); if (r.matches.length) pick(r.matches[0])
  }
  return form
}
