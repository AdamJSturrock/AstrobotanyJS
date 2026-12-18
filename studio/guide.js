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
// The field guide: quick Earth + alien drill-down at the top, plus "On Earth" tree, search and habitat filters.
import {
  ALIEN_GROUPS, EARTH_GROUPS, FAMILIES, GROUPS, HABITATS, PLANETS, SUBTYPES,
  familiesFor, hasEarthCousin, searchEarth, thumbFor,
} from '../src/index.js'
import { $, button, el } from './dom.js'
import { tally } from './store.js'

const thumbUrl = id => `studio/thumbs/family-${id}.webp`

export function drawGuide({ mode, setMode, pick, current, world, setWorld }) {
  const root = $('guide')
  let view = 'earth', groupId = null, subId = null, childId = null, hab = null, expanded = false
  const openNodes = new Set()

  const find = el('input', { type: 'search', placeholder: 'Search mushroom, alien rose, fern, kelp…', 'aria-label': 'Search Earth types and families' })
  const drill = el('section', { className: 'drill', 'aria-label': 'Quick browse by idea' })
  const habBar = el('div', { className: 'habbar', role: 'group', 'aria-label': 'Filter by habitat' })
  const browseTabs = el('div', { className: 'switch browse-tabs', role: 'tablist', 'aria-label': 'Browse view' })
  const list = el('div', { className: 'list' })

  const worldSet = () => world()?.families ?? null
  const matchBase = id => { const ws = worldSet(); return !ws || ws.has(id) }
  const matchAll = id => matchBase(id) && (!hab || FAMILIES.get(id)?.habitat === hab)

  const img = (fid, cls = '') => el('img', {
    src: thumbUrl(fid), alt: '', loading: 'lazy', width: 72, height: 84, className: cls,
    onerror: e => e.target.classList.add('missing'),
  })

  const card = f => {
    const t = tally(f.id), n = t.good + t.weak + t.broken
    const hint = hasEarthCousin(f.id) ? `On Earth: ${f.echo}.` : 'No cousin on Earth.'
    const b = button('', () => { if (expanded) setExpanded(false); pick(f.id) }, { title: `${f.name}. ${hint}`, 'data-family': f.id })
    b.append(
      img(f.id),
      el('span', { textContent: f.name }),
      ...(n ? [el('i', { className: 'tally', title: `${t.good} good, ${t.weak} weak, ${t.broken} broken` }, ...['good', 'weak', 'broken'].map(k => { const s = el('b', { className: k }); s.style.flexGrow = t[k]; return s }))] : []),
    )
    return b
  }

  const jumpTo = (gid, sid = null, cid = null) => {
    groupId = gid; subId = sid; childId = cid
    if (find.value) find.value = ''
    draw()
  }

  const setExpanded = on => { expanded = on; root.classList.toggle('expanded', on); drawMobToggle() }
  const mobToggle = button('Search', () => setExpanded(!expanded), { className: 'mob-more', 'aria-expanded': 'false' })
  const drawMobToggle = () => { mobToggle.textContent = expanded ? 'Done' : 'Search'; mobToggle.setAttribute('aria-expanded', String(expanded)) }

  // ---- Breadcrumb (e.g. All > Mushrooms > Boletes > Porecaps)
  const renderCrumb = () => {
    if (!groupId) {
      return el('div', { className: 'drill-head' },
        el('span', { className: 'drill-title', textContent: 'Start from an idea' }),
        el('span', { className: 'drill-hint', textContent: '3 clicks to a plant' }),
      )
    }
    const g = GROUPS.get(groupId), s = subId ? SUBTYPES.get(subId) : null, c = childId ? SUBTYPES.get(childId) : null
    const target = childId ?? subId ?? groupId
    const curId = current(), curFam = curId && familiesFor(target, matchAll).includes(curId) ? FAMILIES.get(curId) : null
    const parts = [
      button('All', () => jumpTo(null), { className: 'crumb-btn' }),
      el('span', { className: 'crumb-sep', textContent: '›', 'aria-hidden': 'true' }),
      button(g.short, () => jumpTo(g.id), { className: 'crumb-btn', 'aria-current': !s ? 'page' : null }),
    ]
    if (s) {
      parts.push(
        el('span', { className: 'crumb-sep', textContent: '›', 'aria-hidden': 'true' }),
        button(s.name, () => jumpTo(g.id, s.id), { className: 'crumb-btn', 'aria-current': !c && !curFam ? 'page' : null }),
      )
    }
    if (c) {
      parts.push(
        el('span', { className: 'crumb-sep', textContent: '›', 'aria-hidden': 'true' }),
        button(c.name, () => jumpTo(g.id, s.id, c.id), { className: 'crumb-btn', 'aria-current': !curFam ? 'page' : null }),
      )
    }
    if (s && curFam) {
      parts.push(
        el('span', { className: 'crumb-sep', textContent: '›', 'aria-hidden': 'true' }),
        el('span', { className: 'crumb-leaf', textContent: curFam.name, 'aria-current': 'page' }),
      )
    }
    return el('nav', { className: 'crumb', 'aria-label': 'Browse path' }, ...parts)
  }

  // ---- Quick Drill-Down (Row 0: 17 Earth + 6 Alien categories -> Row 1: subtypes -> Row 2: families)
  const catTile = g => {
    const ids = familiesFor(g.id, matchAll), pic = thumbFor(g.id, matchAll)
    const b = button('', () => jumpTo(g.id), {
      className: `cat-btn${g.kind === 'alien' ? ' alien' : ''}${ids.length ? '' : ' empty'}`,
      title: `${g.name}: ${g.description}`,
      'aria-label': `${g.short} (${ids.length})`,
      'data-group': g.id,
    })
    b.append(
      pic ? img(pic) : el('span', { className: 'no-pic', textContent: '?', 'aria-hidden': 'true' }),
      el('b', { className: 'badge', textContent: String(ids.length), 'aria-hidden': 'true' }),
      el('span', { className: 'cat-name', textContent: g.short }),
    )
    return b
  }

  const subTile = (g, s) => {
    const ids = familiesFor(s.id, matchAll), pic = thumbFor(s.id, matchAll)
    const b = button('', () => jumpTo(g.id, s.id), {
      className: `sub-btn${ids.length ? '' : ' empty'}`,
      title: `${s.name}: ${s.description} (${s.examples.join(', ')})`,
      'aria-label': `${s.name} (${ids.length})`,
      'data-subtype': s.id,
    })
    b.append(
      pic ? img(pic) : el('span', { className: 'no-pic', textContent: '—', 'aria-hidden': 'true' }),
      el('b', { className: 'badge', textContent: String(ids.length), 'aria-hidden': 'true' }),
      el('span', { className: 'cat-name', textContent: s.name }),
    )
    return b
  }

  const renderDrill = () => {
    const out = [renderCrumb()]
    if (!groupId) {
      const strip = el('div', { className: 'cats', role: 'group', 'aria-label': 'Earth and alien categories' },
        ...EARTH_GROUPS.map(catTile),
        el('span', { className: 'cat-sep', textContent: 'Alien', 'aria-hidden': 'true' }),
        ...ALIEN_GROUPS.map(catTile),
      )
      const nudge = dx => strip.scrollBy({ left: dx, behavior: 'smooth' })
      out.push(el('div', { className: 'cats-wrap' },
        button('‹', () => nudge(-210), { className: 'scroll-btn prev', 'aria-label': 'Scroll categories left' }),
        strip,
        button('›', () => nudge(210), { className: 'scroll-btn next', 'aria-label': 'Scroll categories right' }),
      ))
    } else if (!subId) {
      const g = GROUPS.get(groupId)
      const subs = [...g.subtypes].sort((a, b) => {
        const na = familiesFor(a.id, matchAll).length > 0 ? 1 : 0
        const nb = familiesFor(b.id, matchAll).length > 0 ? 1 : 0
        return nb - na
      })
      out.push(
        el('p', { className: 'drill-desc', textContent: g.description }),
        el('div', { className: 'subs' }, ...subs.map(s => subTile(g, s))),
      )
    } else {
      const g = GROUPS.get(groupId), s = SUBTYPES.get(subId), c = childId ? SUBTYPES.get(childId) : null
      const active = c ?? s, ids = familiesFor(active.id, matchAll)
      out.push(el('p', { className: 'drill-desc', textContent: `${active.description} Examples: ${active.examples.join(', ')}.` }))
      if (s.children?.length) {
        const allN = familiesFor(s.id, matchAll).length
        out.push(el('div', { className: 'sub-chips', role: 'group', 'aria-label': `${s.name} kinds` },
          button(`All (${allN})`, () => jumpTo(g.id, s.id, null), { 'aria-pressed': String(!childId) }),
          ...s.children.map(ch => {
            const n = familiesFor(ch.id, matchAll).length
            return button(`${ch.name} (${n})`, () => jumpTo(g.id, s.id, ch.id), { 'aria-pressed': String(childId === ch.id), className: n ? '' : 'empty' })
          }),
        ))
      }
      if (ids.length) {
        out.push(el('div', { className: 'families drill-fams' }, ...ids.map(id => card(FAMILIES.get(id)))))
      } else {
        const anyAll = familiesFor(active.id).length
        out.push(el('p', { className: 'none drill-none' },
          anyAll ? 'No species here in the active world or habitat. ' : `No alien twin yet (Earth: ${active.examples.join(', ')}).`,
          anyAll && hab ? button('All habitats', () => { hab = null; draw() }, { className: 'link-btn' }) : null,
        ))
      }
    }
    drill.replaceChildren(...out)
  }

  // ---- Habitat filter bar (narrows both drill-down and browse view further)
  const renderHabBar = scopeIds => {
    const counts = new Map()
    for (const id of scopeIds) {
      const h = FAMILIES.get(id)?.habitat
      if (h) counts.set(h, (counts.get(h) ?? 0) + 1)
    }
    if (hab && !counts.has(hab)) counts.set(hab, 0)
    const entries = Object.entries(HABITATS).filter(([h]) => counts.has(h))
    if (entries.length <= 1 && !hab) { habBar.hidden = true; habBar.replaceChildren(); return }
    habBar.hidden = false
    habBar.replaceChildren(
      button(`All habitats (${scopeIds.length})`, () => { hab = null; draw() }, { 'aria-pressed': String(!hab) }),
      ...entries.map(([h, title]) => button(`${title.replace(/^The /, '')} (${counts.get(h) ?? 0})`, () => { hab = hab === h ? null : h; draw() }, { 'aria-pressed': String(hab === h) })),
    )
  }

  // ---- "On Earth" expandable tree node
  const treeNode = (node, group, depth = 1) => {
    const ids = familiesFor(node.id, matchAll), key = `${group.id}:${node.id}`
    const det = el('details', { className: `tree-node d${depth}${ids.length ? '' : ' empty'}`, open: openNodes.has(key) })
    det.ontoggle = () => { if (det.open) openNodes.add(key); else openNodes.delete(key) }
    const sum = el('summary', {},
      el('span', { textContent: node.name }),
      el('em', { className: 'tree-count', textContent: String(ids.length) }),
    )
    det.append(sum)
    if (node.children?.length) {
      det.append(el('div', { className: 'tree-kids' }, ...node.children.map(ch => treeNode(ch, group, depth + 1))))
    } else {
      det.append(
        el('p', { className: 'tree-desc', textContent: `${node.description} (${node.examples.join(', ')})` }),
        ids.length
          ? el('div', { className: 'families' }, ...ids.map(id => card(FAMILIES.get(id))))
          : el('p', { className: 'tree-empty', textContent: 'No alien twin yet.' }),
      )
    }
    return det
  }

  const treeGroup = g => {
    const ids = familiesFor(g.id, matchAll), key = `g:${g.id}`
    const det = el('details', { className: `tree-group${ids.length ? '' : ' empty'}`, open: openNodes.has(key) })
    det.ontoggle = () => { if (det.open) openNodes.add(key); else openNodes.delete(key) }
    det.append(
      el('summary', {},
        el('span', { textContent: g.name }),
        el('em', { className: 'tree-count', textContent: String(ids.length) }),
      ),
      el('div', { className: 'tree-kids' }, ...g.subtypes.map(s => treeNode(s, g, 1))),
    )
    return det
  }

  const renderByHabitat = ids => {
    const set = new Set(ids), out = []
    for (const [h, title] of Object.entries(HABITATS)) {
      if (hab && hab !== h) continue
      const fs = [...FAMILIES.values()].filter(f => f.habitat === h && set.has(f.id))
      if (fs.length) out.push(el('h2', { textContent: `${title} (${fs.length})` }), el('div', { className: 'families' }, ...fs.map(card)))
    }
    return out
  }

  // ---- Browse view tabs
  const renderBrowseTabs = () => {
    browseTabs.replaceChildren(...[['earth', 'On Earth'], ['habitat', 'By habitat']].map(([k, t]) =>
      button(t, () => { view = k; draw() }, { role: 'tab', 'aria-selected': String(view === k) }),
    ))
  }

  // ---- Main render
  const draw = () => {
    const q = find.value.trim()
    renderBrowseTabs()
    renderDrill()

    // Compute scope before habitat filter so habitat chips reflect current world + drill-down/search.
    if (q) {
      const baseHits = searchEarth(q, matchBase)
      renderHabBar(baseHits.families)
      const hits = searchEarth(q, matchAll), out = []
      const topSubs = hits.subtypes.filter(s => s.leaf).slice(0, 8)
      if (topSubs.length) {
        out.push(
          el('h2', { textContent: 'Matching Earth types' }),
          el('div', { className: 'search-subs' }, ...topSubs.map(s => {
            const n = familiesFor(s.id, matchAll).length
            const parent = s.parentId ? s.parentId : s.id, child = s.parentId ? s.id : null
            return button(`${s.name} (${n})`, () => jumpTo(s.groupId, parent, child), {
              className: n ? '' : 'empty',
              title: `${s.description} (${s.examples.join(', ')})`,
            })
          })),
        )
      }
      if (hits.families.length) {
        if (view === 'habitat') {
          out.push(...renderByHabitat(hits.families))
        } else {
          out.push(
            el('h2', { textContent: `Families (${hits.families.length})` }),
            el('div', { className: 'families' }, ...hits.families.map(id => card(FAMILIES.get(id)))),
          )
        }
      } else if (topSubs.length) {
        const s = topSubs[0]
        out.push(el('p', { className: 'none', textContent: `No alien twin for ${s.name.toLowerCase()} yet (Earth: ${s.examples.join(', ')}).` }))
      } else {
        out.push(el('p', { className: 'none', textContent: 'No family or Earth type matches that.' }))
      }
      list.replaceChildren(...out)
      mark()
      return
    }

    const activeNodeId = childId ?? subId ?? groupId
    const baseScope = activeNodeId ? familiesFor(activeNodeId, matchBase) : [...FAMILIES.keys()].filter(matchBase)
    renderHabBar(baseScope)

    const out = []
    if (activeNodeId) {
      const fids = familiesFor(activeNodeId, matchAll)
      if (view === 'habitat') {
        out.push(...renderByHabitat(fids))
      } else if (!subId) {
        const g = GROUPS.get(groupId)
        out.push(el('h2', { textContent: `Browse ${g.name} tree` }), ...g.subtypes.map(s => treeNode(s, g, 1)))
      }
    } else if (view === 'earth') {
      out.push(
        el('h2', { textContent: 'On Earth' }),
        ...EARTH_GROUPS.map(treeGroup),
        el('h2', { textContent: 'Alien-only ideas' }),
        ...ALIEN_GROUPS.map(treeGroup),
      )
    } else {
      const allIds = [...FAMILIES.keys()].filter(matchAll)
      out.push(...renderByHabitat(allIds))
    }
    list.replaceChildren(...(out.length || subId ? out : [el('p', { className: 'none', textContent: 'No family matches that.' })]))
    mark()
  }

  const mark = () => {
    const cur = current()
    root.querySelectorAll('[data-family]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.family === cur)))
    if (groupId && subId) {
      const old = drill.querySelector('.crumb')
      if (old) old.replaceWith(renderCrumb())
    }
  }

  find.oninput = draw
  const choose = el('select', { 'aria-label': 'World', onchange: () => { const v = choose.value; setWorld(v === 'any' ? null : v === 'random' ? { random: Math.floor(Math.random() * 1e6) } : v); draw() } },
    el('option', { value: 'any', textContent: 'Any world' }),
    ...Object.keys(PLANETS).map(n => el('option', { value: n, textContent: n })),
    el('option', { value: 'random', textContent: 'A random planet' }),
  )
  const about = el('p', { className: 'world' })
  const showWorld = () => {
    const w = world()
    choose.value = !w ? 'any' : PLANETS[w.name] ? w.name : 'random'
    about.textContent = w ? `${w.title}: ${w.pigments.join(', ')}. ${w.families.size} families grow here.` : 'Every family, any colours.'
  }

  const topbar = el('div', { className: 'guide-top' },
    el('div', { className: 'switch', role: 'tablist' }, ...[['grow', 'Grow'], ['review', 'Review']].map(([m, t]) =>
      button(t, () => setMode(m), { role: 'tab', 'aria-selected': String(mode() === m), 'data-mode': m }),
    )),
    mobToggle,
  )

  root.replaceChildren(
    el('h1', { textContent: 'AstrobotanyJS' }),
    topbar,
    drill,
    el('div', { className: 'filters' },
      el('div', { className: 'worldpick' }, choose, about),
      find,
      browseTabs,
      habBar,
    ),
    list,
  )

  showWorld(); draw()
  return {
    mark,
    draw: () => { showWorld(); draw() },
    mode: () => root.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.mode === mode()))),
  }
}
