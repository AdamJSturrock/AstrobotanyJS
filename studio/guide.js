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
