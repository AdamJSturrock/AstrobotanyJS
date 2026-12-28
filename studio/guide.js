// The list of families, found by name, habitat, kind and behaviour, under the Studio's one search box (studio/search.js finds the rest).
import { editionOf, FAMILIES, HABITATS } from '../src/index.js'
import { $, button, el, icon, tile } from './dom.js'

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
const FACETS = { kind: ['Kind', Object.entries(KINDS).map(([k, [t]]) => [k, t])], does: ['Behaviour', Object.entries(DOES).map(([k, [t]]) => [k, t])], habitat: ['Habitat', Object.entries(HABITATS)] }
const SORTS = [['habitat', 'By habitat'], ['az', 'A to Z'], ['new', 'Newest first']]
const tagged = new Map()
/** A family's kinds, behaviours and the words search looks through. */
export const tags = first => {
  const f = editionOf(first) // as it grows now: a plant drawn again may do other things and say so
  if (!tagged.has(f.id)) {
    const kinds = Object.keys(KINDS).filter(k => KINDS[k][1](f)), does = Object.keys(DOES).filter(k => DOES[k][1](f))
    tagged.set(f.id, { kinds, does, text: [f.id, f.name, f.echo, f.about, f.kin, HABITATS[f.habitat], ...(f.nouns ?? []), ...kinds.map(k => KINDS[k][0]), ...does.map(k => DOES[k][0])].filter(Boolean).join(' ').toLowerCase() })
  }
  return tagged.get(f.id)
}
const has = (f, facet, v) => facet === 'habitat' ? f.habitat === v : tags(f)[facet === 'kind' ? 'kinds' : 'does'].includes(v)
const byName = (a, b) => a.name.localeCompare(b.name)
/** How well a name answers the words: the whole name, its start, a word of it, or only its description. */
export const closeness = (f, q) => { const n = f.name.toLowerCase(), t = q.join(' '); return n === t || f.id === t ? 0 : n.startsWith(t) || f.id.startsWith(t) ? 1 : q.every(w => new RegExp(`\\b${w.replace(/\W/g, '\\$&')}`).test(n)) ? 2 : (f.nouns ?? []).some(x => x.toLowerCase().startsWith(t)) || (f.echo ?? '').toLowerCase().includes(t) ? 3 : 4 }

// Sort, closed groups and whether the filters are open are remembered; the filters themselves start clear each visit.
const KEY = 'astrobotany.guide', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } })()
const state = { sort: SORTS.some(s => s[0] === saved.sort) ? saved.sort : 'habitat', closed: new Set(saved.closed ?? []), filters: false, words: '', on: { habitat: new Set(), kind: new Set(), does: new Set() } }
const remember = () => { try { localStorage.setItem(KEY, JSON.stringify({ sort: state.sort, closed: [...state.closed] })) } catch { /* private: forget */ } }

/** The Plants panel. */
export function build(host, api) {
  const list = el('div', { className: 'list' }), things = el('div', { className: 'things' }), facets = el('div', { className: 'facets' }), quick = el('div', { className: 'chips strip', role: 'group', 'aria-label': 'Kind' }), count = el('span', { 'aria-live': 'polite' })
  const find = el('input', { type: 'search', id: 'find', value: state.words, placeholder: 'Search plants, planets, dials', autocomplete: 'off', spellcheck: false, enterKeyHint: 'search' })
  const sort = el('select', { id: 'sort', onchange: () => { state.sort = sort.value; remember(); draw() } }, ...SORTS.map(([v, t]) => el('option', { value: v, textContent: t, selected: v === state.sort })))
  const more = el('button', { type: 'button', className: 'small', 'aria-expanded': String(state.filters), onclick: () => { state.filters = !state.filters; draw() } }, icon('dials'), el('span', { textContent: 'Filter' }), el('i', { className: 'badge' }))
  const clear = button('Clear', () => { find.value = state.words = ''; peek.clear(); Object.values(state.on).forEach(s => s.clear()); draw(); find.focus() }, { className: 'small', title: 'Clear the search and every filter' })
  const wide = el('p', { className: 'where' }), found = el('div', { className: 'found' }, count, clear)
  // While searching, groups open and close apart from the ones you keep closed, so a search never hides what it found.
  const peek = new Set(), shut = () => find.value.trim() ? peek : state.closed
  let world = api.world(), search = null, turn = 0
  // With a thousand families, a group's tiles are made when it comes near the window, and the list keeps its length meanwhile.
  const late = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { late.unobserve(e.target); e.target.fill?.() } }, { root: host, rootMargin: '500px 0px' })
  const grid = (fs, props = {}) => { const g = el('div', { className: 'families', ...props }); g.style.setProperty('--n', fs.length); g.fill = () => { g.fill = null; g.classList.add('full'); g.append(...fs.map(card)); mark(g) }; return g }
  const chip = (k, v, label, n) => { const on = state.on[k].has(v), b = button(label, () => { on ? state.on[k].delete(v) : state.on[k].add(v); draw(); host.querySelector(`[data-chip="${k}:${v}"]`)?.focus() }, { 'aria-pressed': String(on), 'data-chip': `${k}:${v}`, className: n === 0 && !on ? 'zero' : null }); if (n != null) b.append(el('i', { textContent: n })); return b }
  const draw = () => {
    world = api.world(); late.disconnect(); state.words = find.value
    const q = find.value.trim().toLowerCase().split(/\s+/).filter(Boolean), pool = [...FAMILIES.values()].filter(f => !world || world.families.has(f.id))
    const pass = (f, skip) => Object.entries(state.on).every(([k, s]) => k === skip || !s.size || [...s].some(v => has(f, k, v))) && q.every(t => tags(f).text.includes(t))
    const hits = pool.filter(f => pass(f)), active = Object.values(state.on).reduce((n, s) => n + s.size, 0), at = quick.scrollLeft
    quick.replaceChildren(more, ...[...FACETS.kind[1]].sort((a, b) => state.on.kind.has(b[0]) - state.on.kind.has(a[0])).map(([v, label]) => chip('kind', v, label))); quick.scrollLeft = at; quick.hidden = !!q.length && !active
    more.setAttribute('aria-expanded', String(state.filters)); more.querySelector('.badge').textContent = active || ''
    // Each chip counts what it would show alongside the others, so a dead end reads 0 before you press it.
    facets.hidden = !state.filters; if (state.filters) facets.replaceChildren(el('div', { className: 'sortrow' }, el('label', { for: 'sort', textContent: 'Order' }), sort), ...Object.entries(FACETS).map(([k, [title, opts]]) => el('fieldset', {}, el('legend', { textContent: title }), el('div', { className: 'chips' }, ...opts.map(([v, label]) => chip(k, v, label, pool.filter(f => pass(f, k) && has(f, k, v)).length))))))
    count.textContent = q.length || active ? `${hits.length} of ${pool.length} families` : `${pool.length} families`; clear.hidden = !active && !q.length; clear.parentElement.hidden = clear.hidden && state.sort === 'habitat' // the groups carry their own counts
    wide.replaceChildren(...(world ? [el('span', { textContent: `Only what lives on ${world.title}. ` }), button('Show all', () => api.setWorld(null), { className: 'small' })] : [])); wide.hidden = !world || active > 0
    let out
    if (q.length) out = hits.length ? [grid(hits.map(f => [closeness(f, q), f]).sort((a, b) => a[0] - b[0] || byName(a[1], b[1])).map(x => x[1]).slice(0, 120))] : []
    else if (state.sort === 'habitat' && !active) {
      const groups = [...Object.entries(HABITATS), ['other', 'Elsewhere']], known = new Set(Object.keys(HABITATS)), of = (h, fs) => fs.filter(f => h === 'other' ? !known.has(f.habitat) : f.habitat === h)
      out = groups.map(([h, title]) => [h, title, of(h, hits).sort(byName)]).filter(g => g[2].length).map(([h, title, fs]) => {
        const all = of(h, pool).length, open = !shut().has(h), id = `group-${h}`, b = button('', () => { open ? shut().add(h) : shut().delete(h); remember(); draw(); list.querySelector(`[data-group="${h}"]`)?.focus() }, { 'aria-expanded': String(open), 'aria-controls': id, 'data-group': h })
        b.append(icon('down'), el('span', { textContent: title }), el('i', { textContent: fs.length === all ? all : `${fs.length} of ${all}` }))
        return el('section', { className: 'group' }, el('h3', {}, b), open ? grid(fs, { id }) : el('div', { id, hidden: true }))
      })
    } else { const fs = state.sort === 'new' ? [...hits].reverse() : [...hits].sort(byName); out = []; for (let i = 0; i < fs.length; i += 60) out.push(grid(fs.slice(i, i + 60))) }
    list.replaceChildren(...(out.length ? out : [el('p', { className: 'hint', textContent: q.length ? `No family goes by “${find.value.trim()}”.` : 'No family matches that. Try fewer filters.' }), q.length ? el('button', { type: 'button', className: 'action', onclick: () => api.describe(find.value.trim()) }, icon('spark'), el('span', {}, el('b', { textContent: `Grow “${find.value.trim()}”` }), el('small', { textContent: 'Read as a description' }))) : ''].filter(Boolean)))
    for (const g of list.querySelectorAll('.families')) late.observe(g)
    things.replaceChildren(); if (q.length) also(find.value)
  }
  /** Planets, settings and things to do that answer the same words. */
  const also = async words => {
    const mine = ++turn; try { search ??= await import('./search.js') } catch { return } if (mine !== turn) return
    const found = search.look(words, api); things.replaceChildren(...found.map(t => el('button', { type: 'button', className: 'thing', onclick: () => t.go() }, icon(t.icon), el('span', {}, el('b', { textContent: t.title }), el('small', { textContent: t.about })))))
  }
  const card = f => { const b = button('', () => { find.blur(); api.pick(f.id) }, { 'data-family': f.id }); b.append(tile(`family-${f.id}`, f.name, { width: 108, height: 126 }), el('span', { className: 'nm', textContent: f.name })); return b }
  const mark = (root = list) => { const now = api.family(); for (const b of root.querySelectorAll('[data-family]')) b.setAttribute('aria-pressed', String(b.dataset.family === now)); api.markParents(root) }
  find.oninput = () => { if (!find.value.trim()) peek.clear(); draw() }; find.onfocus = () => { api.roomToType(); import('./search.js').then(m => { search = m }, () => {}) }
  find.onkeydown = e => { if (e.key === 'Escape' && find.value) { e.stopPropagation(); find.value = ''; peek.clear(); draw() } if (e.key === 'Enter') { e.preventDefault(); (things.querySelector('button') && !list.querySelector('[data-family]') ? things.querySelector('button') : list.querySelector('[data-family]') ?? things.querySelector('button'))?.click() } }
  host.replaceChildren(el('div', { className: 'find', role: 'search' }, el('label', { className: 'sr', for: 'find', textContent: 'Search plants, planets, settings and things to do' }), icon('find'), find), quick, facets, wide, things, found, list)
  if (matchMedia('(hover: hover)').matches) preview(list)
  draw()
  return { refresh: () => world !== api.world() ? draw() : mark(), leave: () => { late.disconnect(); $('peek')?.remove() }, focus: () => { find.focus(); find.select() } }
}

/** With a mouse: a bigger picture beside the panel, with what the family is. */
function preview(list) {
  let wait = 0; const hide = () => { clearTimeout(wait); $('peek')?.classList.remove('on') }
  list.addEventListener('pointerover', e => {
    const b = e.pointerType === 'mouse' && e.target.closest('[data-family]'); clearTimeout(wait); if (!b) return hide()
    wait = setTimeout(() => {
      const f = editionOf(FAMILIES.get(b.dataset.family)), k = tags(f), p = $('peek') ?? document.body.appendChild(el('div', { id: 'peek', 'aria-hidden': 'true' })), echo = f.echo ?? ''
      p.replaceChildren(tile(`family-${f.id}`, f.name, { width: 216, height: 252 }), el('b', { textContent: f.name }), el('p', { textContent: f.about }), el('small', { textContent: [echo && !echo.startsWith('nothing') ? `On Earth: ${echo}` : 'Nothing like it on Earth', ...k.does.map(x => DOES[x][0].toLowerCase())].join(' · ') }))
      const r = b.getBoundingClientRect(), side = $('guide').getBoundingClientRect(); p.style.left = `${side.right + 10}px`; p.style.top = `${Math.max(12, Math.min(innerHeight - 430, r.top - 60))}px`; p.classList.add('on')
    }, $('peek')?.classList.contains('on') ? 60 : 320)
  })
  list.addEventListener('pointerleave', hide); list.addEventListener('click', hide)
}
