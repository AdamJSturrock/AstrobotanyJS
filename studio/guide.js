// The field guide: every family, found by habitat, kind and behaviour, with what you have said about it so far.
import { FAMILIES, HABITATS, PLANETS } from '../src/index.js'
import { $, button, el, tile } from './dom.js'
import { tally } from './store.js'

// Kinds and behaviours, read from what each family already says about itself: its habitat, its Earth cousin (echo), its
// nouns, its own words and the genes it pins. One table, so a new family files itself without anyone touching the Studio.
const low = (f, k) => f.genes?.[k]?.[0] ?? 0, high = (f, k) => f.genes?.[k]?.[1] ?? 1
const says = (f, re, about) => re.test(`${f.echo ?? ''} ${f.name} ${(f.nouns ?? []).join(' ')} ${about ? f.about ?? '' : ''}`)
const TREE = /\b(trees?|oaks?|pines?|spruces?|firs?|palms?|willows?|birch(es)?|baobabs?|banyans?|cypress(es)?|cedars?|yews?|larch(es)?|redwoods?|sequoias?|beech(es)?|maples?|elms?|acacias?|junipers?|mangroves?|eucalypt\w*|figs?|magnolias?|poplars?|aspens?|chestnuts?|walnuts?|olives?|ginkgos?|monkey puzzles?)\b/i
const hunts = f => /\b(pitchers?|fly ?traps?|sundews?|bladderworts?|butterworts?|carnivor\w*|cobra lil\w*|predator\w*)\b/i.test(f.echo ?? '') || (low(f, 'shut') >= 0.6 && low(f, 'snap') >= 0.8) || high(f, 'shy') < 0
const roams = f => f.habitat === 'adrift' || ['hover', 'roam', 'roll', 'spin'].some(k => low(f, k) > 0)
export const KINDS = {
  trees: ['Trees', f => f.habitat === 'canopy' || !!f.kin || says(f, TREE)],
  flowers: ['Flowers', f => f.habitat === 'bloom' || says(f, /\b(flowers?|lil(y|ies)|orchids?|roses?|tulips?|popp(y|ies)|dais(y|ies)|blooms?|petals?|iris(es)?|lotus(es)?|proteas?|sunflowers?|arums?)\b/i)],
  fungi: ['Fungi', f => (f.habitat === 'rot' && !hunts(f)) || says(f, /\b(fung\w*|mushrooms?|toadstools?|moulds?|lichens?|slime|puffballs?|morels?|truffles?|mycel\w*|stinkhorns?|ink ?caps?)\b/i)],
  corals: ['Corals', f => f.habitat === 'reef' || says(f, /\b(corals?|anemones?|sea fans?|sponges?|polyps?|gorgonians?)\b/i)],
  grasses: ['Grasses', f => says(f, /\b(grass\w*|reeds?|rush(es)?|sedges?|bamboos?|wheat|barley|oats|cereals?|papyrus|cattails?|horsetails?)\b/i)],
  carnivores: ['Carnivores', hunts],
  geometric: ['Geometric', f => says(f, /\b(cubes?|cubelets?|torus(es)?|helix|helices|polyhedr\w*|prisms?|tetrahedr\w*|icosahedr\w*|octahedr\w*|fractal\w*|m[oö]bius|klein|knots?|penrose|tiling|tessellat\w*|grids?|hexagon\w*|geometr\w*|golden angle|perfect (coils|circles|spheres|rings))\b/i, true)],
  stone: ['Crystal and stone', f => says(f, /\b(crystal\w*|quartz|stones?|rocks?|mineral\w*|geodes?|salt|lava|basalt|obsidian|gems?|agate|opals?|amethyst|bismuth|pyrite|rime|frost|ice|flint|limestone|chalk|marble|calcite|pebbles?)\b/i, true)],
  rootless: ['Rootless and floating', roams],
  between: ['Half alive', f => f.habitat === 'between'],
  twins: ['Twins of Earth trees', f => !!f.kin || (TREE.test(f.echo ?? '') && !/\b(sea|corals?|anemones?|jell\w*|fung\w*|mushrooms?)\b/i.test(f.echo ?? ''))],
}
export const DOES = {
  glows: ['Glows', f => ['run', 'veins', 'dots', 'ring', 'spark'].some(k => low(f, k) >= 0.4) || /\b(glow\w*|lanterns?|luminous|lamps?)\b/i.test(f.about ?? '')],
  breathes: ['Breathes', f => low(f, 'breath') >= 0.2 || low(f, 'beat') >= 0.25 || low(f, 'throb') >= 0.3 || /\b(breath\w*|pulses?|pulsing|heartbeat)\b/i.test(f.about ?? '')],
  flinches: ['Flinches', f => low(f, 'shy') >= 0.6 || ['shut', 'coil', 'bristle', 'sink'].some(k => low(f, k) >= 0.3) || /\b(flinch\w*|recoil\w*|touch(es|ed)? (it|one))\b/i.test(f.about ?? '')],
  hunts: ['Hunts', hunts],
  drifts: ['Drifts', f => roams(f) || /\b(drift\w*|floats?|floating)\b/i.test(f.about ?? '')],
}
const FACETS = { habitat: ['Habitat', Object.entries(HABITATS)], kind: ['Kind', Object.entries(KINDS).map(([k, [t]]) => [k, t])], does: ['Behaviour', Object.entries(DOES).map(([k, [t]]) => [k, t])] }
const SORTS = [['habitat', 'By habitat'], ['az', 'A to Z'], ['new', 'Newest first']]
const tagged = new Map()
/** A family's kinds, behaviours and the words search looks through. */
export const tags = f => {
  if (!tagged.has(f.id)) {
    const kinds = Object.keys(KINDS).filter(k => KINDS[k][1](f)), does = Object.keys(DOES).filter(k => DOES[k][1](f))
    tagged.set(f.id, { kinds, does, text: [f.id, f.name, f.echo, f.about, f.kin, HABITATS[f.habitat], ...(f.nouns ?? []), ...kinds.map(k => KINDS[k][0]), ...does.map(k => DOES[k][0])].filter(Boolean).join(' ').toLowerCase() })
  }
  return tagged.get(f.id)
}
const has = (f, facet, v) => facet === 'habitat' ? f.habitat === v : tags(f)[facet === 'kind' ? 'kinds' : 'does'].includes(v)
const byName = (a, b) => a.name.localeCompare(b.name)

// Sort, closed groups and whether the filters are open are remembered; the filters themselves start clear each visit.
const KEY = 'astrobotany.guide', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } })()
const state = { sort: SORTS.some(s => s[0] === saved.sort) ? saved.sort : 'habitat', closed: new Set(saved.closed ?? []), filters: !!saved.filters, on: { habitat: new Set(), kind: new Set(), does: new Set() } }
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ sort: state.sort, closed: [...state.closed], filters: state.filters })) } catch { /* private: forget */ } }

export function drawGuide({ mode, setMode, pick, current, world, setWorld }) {
  const root = $('guide'), list = el('div', { className: 'list' }), facets = el('div', { className: 'facets' }), badge = el('span', { className: 'badge' }), count = el('span', { 'aria-live': 'polite' })
  const find = el('input', { type: 'search', id: 'find', placeholder: `Search ${FAMILIES.size} families`, autocomplete: 'off', spellcheck: false, title: 'Name, Earth cousin, kind, habitat or behaviour' })
  const sort = el('select', { id: 'sort', onchange: () => { state.sort = sort.value; remember(); draw() } }, ...SORTS.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === state.sort })))
  const filters = el('details', { className: 'filters', open: state.filters }, el('summary', {}, el('span', { textContent: 'Filters' }), badge), facets); filters.ontoggle = () => { state.filters = filters.open; remember() }
  const clear = button('Clear', () => { find.value = ''; peek.clear(); Object.values(state.on).forEach(s => s.clear()); draw(); find.focus() }, { title: 'Clear the search and every filter' })
  const fold = button('', () => { const hs = shown(); const shut = hs.every(h => groupsShut().has(h)); hs.forEach(h => shut ? groupsShut().delete(h) : groupsShut().add(h)); if (!find.value.trim()) remember(); draw(); fold.focus() })
  // While searching, groups open and close apart from the ones you keep closed, so a search never hides what it found.
  const peek = new Set(), groupsShut = () => find.value.trim() ? peek : state.closed
  let shown = () => []
  const draw = () => {
    const w = world(), q = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), pool = [...FAMILIES.values()].filter(f => !w || w.families.has(f.id))
    const pass = (f, skip) => Object.entries(state.on).every(([k, s]) => k === skip || !s.size || [...s].some(v => has(f, k, v))) && q.every(t => tags(f).text.includes(t))
    const hits = pool.filter(f => pass(f)), active = Object.values(state.on).reduce((n, s) => n + s.size, 0)
    // Each chip counts what it would show alongside the others, so a dead end reads 0 before you press it.
    facets.replaceChildren(...Object.entries(FACETS).map(([k, [title, opts]]) => el('fieldset', {}, el('legend', { textContent: title }), el('div', { className: 'chips' }, ...opts.map(([v, label]) => {
      const n = pool.filter(f => pass(f, k) && has(f, k, v)).length, on = state.on[k].has(v), b = button(label, () => { on ? state.on[k].delete(v) : state.on[k].add(v); draw(); facets.querySelector(`[data-chip="${k}:${v}"]`)?.focus() }, { 'aria-pressed': String(on), 'data-chip': `${k}:${v}`, className: n || on ? null : 'zero' })
      b.append(el('i', { textContent: n })); return b
    })))))
    badge.textContent = active || ''; count.textContent = hits.length === pool.length ? `All ${pool.length} families` : `${hits.length} of ${pool.length} families`; clear.hidden = !active && !q.length
    let out
    if (state.sort === 'habitat') {
      const groups = [...Object.entries(HABITATS), ['other', 'Elsewhere']], known = new Set(Object.keys(HABITATS)), of = (h, fs) => fs.filter(f => h === 'other' ? !known.has(f.habitat) : f.habitat === h)
      const live = groups.map(([h, title]) => [h, title, of(h, hits).sort(byName)]).filter(g => g[2].length); shown = () => live.map(g => g[0])
      out = live.map(([h, title, fs]) => {
        const all = of(h, pool).length, open = !groupsShut().has(h), id = `group-${h}`, b = button('', () => { open ? groupsShut().add(h) : groupsShut().delete(h); if (!q.length) remember(); draw(); list.querySelector(`[data-group="${h}"]`)?.focus() }, { 'aria-expanded': String(open), 'aria-controls': id, 'data-group': h })
        b.append(el('span', { textContent: title }), el('span', { className: 'n', textContent: fs.length === all ? all : `${fs.length} of ${all}`, title: `${fs.length} shown of ${all} ${title.toLowerCase()} families` }))
        return el('section', { className: 'group' }, el('h2', {}, b), el('div', { className: 'families', id, hidden: !open }, open ? fs.map(card) : []))
      })
      fold.hidden = !live.length; fold.textContent = live.every(g => groupsShut().has(g[0])) ? 'Open all' : 'Close all'
    } else { shown = () => []; fold.hidden = true; out = hits.length ? [el('div', { className: 'families' }, (state.sort === 'az' ? [...hits].sort(byName) : [...hits].reverse()).map(card))] : [] }
    list.replaceChildren(...(out.length ? out : [el('p', { className: 'none', textContent: 'No family matches that. Try fewer filters.' })])); mark()
  }
  const card = f => {
    const t = tally(f.id), n = t.good + t.weak + t.broken, k = tags(f), echo = f.echo ?? '', what = [...k.kinds.map(x => KINDS[x][0]), ...k.does.map(x => DOES[x][0])].join(', ')
    const b = button('', () => pick(f.id), { title: `${f.name}. ${!echo || echo.startsWith('nothing') ? 'No cousin on Earth' : `On Earth: ${echo}`}.${what ? ` ${what}.` : ''}`, 'data-family': f.id })
    b.append(tile(`family-${f.id}`, f.name, { width: 72, height: 84 }), el('span', { className: 'nm', textContent: f.name }))
    if (n) b.append(el('i', { className: 'tally', title: `Your marks: ${t.good} good, ${t.weak} weak, ${t.broken} broken` }, ...['good', 'weak', 'broken'].map(v => { const s = el('b', { className: v }); s.style.flexGrow = t[v]; return s })))
    return b
  }
  const mark = () => root.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.family === current())))
  find.oninput = () => { if (!find.value.trim()) peek.clear(); draw() }
  find.onkeydown = e => { if (e.key === 'Escape' && find.value) { e.stopPropagation(); find.value = ''; peek.clear(); draw() } }
  const choose = el('select', { 'aria-label': 'World', onchange: () => { const v = choose.value; setWorld(v === 'any' ? null : v === 'random' ? { random: Math.floor(Math.random() * 1e6) } : v); draw() } }, el('option', { value: 'any', textContent: 'Any world' }), ...Object.keys(PLANETS).map(n => el('option', { value: n, textContent: n })), el('option', { value: 'random', textContent: 'A random planet' }))
  const about = el('p', { className: 'world' })
  const showWorld = () => { const w = world(); choose.value = !w ? 'any' : PLANETS[w.name] ? w.name : 'random'; about.textContent = w ? `${w.title}: ${w.pigments.join(', ')}. ${w.families.size} families grow here.` : 'Every family, any colours.' }
  root.replaceChildren(
    el('div', { className: 'sheethead' }, el('h2', { textContent: 'Families' }), button('Close', null, { className: 'close', 'data-close': 'guide', 'aria-label': 'Close families' })),
    el('h1', { textContent: 'AstrobotanyJS' }), el('div', { className: 'switch', role: 'tablist', 'aria-label': 'Mode' }, ...[['grow', 'Grow'], ['review', 'Review'], ['field', 'Field']].map(([m, t]) => button(t, () => setMode(m), { role: 'tab', 'aria-selected': String(mode() === m), 'data-mode': m }))), el('div', { className: 'worldpick' }, choose, about),
    el('div', { className: 'find', role: 'search' }, el('label', { className: 'sr', for: 'find', textContent: 'Search families by name, Earth cousin, kind, habitat or behaviour' }), find, el('div', { className: 'sortrow' }, el('label', { for: 'sort', textContent: 'Sort' }), sort), filters),
    el('div', { className: 'found' }, count, el('span', { className: 'acts' }, clear, fold)), list)
  showWorld(); draw()
  return { mark, draw: () => { showWorld(); draw() }, search: () => find.focus(), mode: () => root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode()))) }
}
