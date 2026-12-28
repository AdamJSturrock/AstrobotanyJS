// Where the panels live. On a wide screen: Find at the left, the other groups at the right, each with a width you can drag and a
// button that folds it away. On a small one: five tabs under the thumb and one sheet over them with three heights you can drag.
// The plant is never covered by more than half unless you pull the sheet up yourself.
import { $, button, el, icon, iconButton } from './dom.js'
import { GROUPS, PANELS, panelsOf, showsIn } from './registry.js'

const KEY = 'astrobotany.deck', calm = matchMedia('(prefers-reduced-motion: reduce)')
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} } }
const WIDTH = { left: [230, 320, 460], right: [280, 336, 520] } // least, first, most

/** onRoom(slow): the clear space for the plant has changed; slow while it is being dragged. */
export function createDeck({ api, small, side, onRoom }) {
  const kept = load(), S = { on: { find: 'plants', shape: 'body', look: 'colour', world: 'planet', share: 'export', ...kept.on }, group: GROUPS[kept.group] && kept.group !== 'find' ? kept.group : 'shape', width: { left: kept.width?.left ?? WIDTH.left[1], right: kept.width?.right ?? WIDTH.right[1] }, fold: { left: !!kept.fold?.left, right: !!kept.fold?.right }, level: kept.level === 'low' ? 'low' : 'half' }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch { /* private: forget */ } }
  const root = document.documentElement, scrolls = new Map(), live = { left: null, right: null }
  let open = null, level = S.level, bare = false, busy = 0 // open: the group in the sheet; bare: every panel hidden

  // ---- the two frames
  const frame = (name, groups) => {
    const box = $(name === 'left' ? 'guide' : 'edit'), chips = el('div', { className: 'panels strip', role: 'tablist' }), host = el('div', { className: 'host' }), grip = el('button', { type: 'button', className: 'grip' }), edge = el('div', { className: 'edge', role: 'separator', tabIndex: 0, 'aria-orientation': 'vertical', 'aria-label': name === 'left' ? 'Width of Find' : 'Width of the settings' })
    const tabs = el('div', { className: 'groups', role: 'group', 'aria-label': 'Settings' }, ...(name === 'left' ? [el('h1', { textContent: 'AstrobotanyJS' })] : groups.map(g => el('button', { type: 'button', 'data-group-tab': g, title: GROUPS[g].about, onclick: () => show(g) }, icon(GROUPS[g].icon), el('span', { textContent: GROUPS[g].title })))), iconButton(name === 'left' ? 'left' : 'right', '', () => fold(name), { className: 'foldaway', title: `Hide this panel (${name === 'left' ? 'F' : 'G'})`, 'aria-label': 'Hide this panel' }))
    box.replaceChildren(grip, tabs, chips, host, edge); box.setAttribute('aria-label', name === 'left' ? 'Find' : 'Settings')
    return { name, groups, box, chips, host, grip, edge, tabs }
  }
  const F = { left: frame('left', ['find']), right: frame('right', Object.keys(GROUPS).filter(g => g !== 'find')) }, home = g => g === 'find' ? F.left : F.right
  const tabs = $('tabs'); tabs.replaceChildren(...Object.entries(GROUPS).map(([g, { title, icon: i, about }]) => el('button', { type: 'button', 'data-tab': g, title: about, 'aria-controls': g === 'find' ? 'guide' : 'edit', 'aria-expanded': 'false', onclick: () => open === g ? close() : show(g) }, icon(i), el('span', { textContent: title }))))
  const groupOf = f => f.name === 'left' ? 'find' : small.matches && open && open !== 'find' ? open : S.group
  const seen = f => !bare && (small.matches ? !!open && home(open) === f : !S.fold[f.name])

  // ---- what is in a frame
  const list = g => panelsOf(g, api.mode(), api)
  function chipsFor(f) {
    const g = groupOf(f), all = list(g), now = live[f.name]?.panel.id, had = f.chips.contains(document.activeElement)
    f.chips.replaceChildren(...all.map(p => el('button', { type: 'button', role: 'tab', id: `tab-${p.id}`, title: p.about, 'data-panel': p.id, 'aria-selected': String(p.id === now), tabIndex: p.id === now ? 0 : -1, onclick: () => show(g, p.id), textContent: p.title }))); f.chips.setAttribute('aria-label', GROUPS[g].title); f.chips.hidden = all.length < 2
    const on = f.chips.querySelector('[aria-selected=true]'); if (on) { const r = on.offsetLeft - (f.chips.clientWidth - on.offsetWidth) / 2; if (Math.abs(f.chips.scrollLeft - r) > 40) f.chips.scrollLeft = r; if (had) on.focus({ preventScroll: true }) }
    for (const b of f.tabs.querySelectorAll('[data-group-tab]')) { b.setAttribute('aria-pressed', String(b.dataset.groupTab === g)); b.disabled = !list(b.dataset.groupTab).length }
  }
  F.left.chips.onkeydown = F.right.chips.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); const all = [...e.currentTarget.children], i = all.indexOf(document.activeElement); all[(i + d + all.length) % all.length]?.focus() }
  const FOCUS = 'button, input, select, textarea, [tabindex]'
  /** Build a panel into its frame. The same panel again keeps its place and the control that had the focus. */
  async function mount(f, p, again = false) {
    const was = live[f.name], mine = ++busy, at = again ? f.host.scrollTop : scrolls.get(p.id) ?? 0, focus = again && f.host.contains(document.activeElement) ? [...f.host.querySelectorAll(FOCUS)].indexOf(document.activeElement) : -1
    if (!again) { if (was) { scrolls.set(was.panel.id, f.host.scrollTop); was.leave?.() } live[f.name] = { panel: p, mine }; f.host.dataset.panel = p.id; f.host.setAttribute('role', 'tabpanel'); f.host.setAttribute('aria-labelledby', `tab-${p.id}`); f.host.replaceChildren(); f.host.classList.add('waiting') }
    const me = live[f.name]
    try {
      const got = await p.build(f.host, api, () => live[f.name] === me)
      if (live[f.name] !== me) { got?.leave?.(); const now = live[f.name]; if (now?.ready) mount(f, now.panel, true); return } // it came late and may have drawn over the panel opened since
      Object.assign(me, typeof got === 'function' ? { refresh: got } : got?.refresh || got?.leave ? { refresh: got.refresh, leave: got.leave, focus: got.focus } : { refresh: null }, { ready: true, stale: false })
      f.host.scrollTop = at; if (focus >= 0) [...f.host.querySelectorAll(FOCUS)][focus]?.focus({ preventScroll: true })
    } catch (e) {
      console.error(e); if (live[f.name] !== me) return
      // A browser does not ask twice for a script that failed, so only a fresh page helps. The address holds the plant: nothing is lost.
      f.host.replaceChildren(el('p', { className: 'hint', textContent: navigator.onLine === false ? 'You are offline, so this panel could not be fetched.' : 'This panel could not be fetched. The Studio may have been updated while it was open.' }), button('Reload, and keep this plant', () => location.reload(), { className: 'small' }))
    } finally { if (live[f.name] === me) f.host.classList.remove('waiting') }
  }
  function fillFrame(f) {
    const g = groupOf(f), all = list(g); if (!all.length) { live[f.name]?.leave?.(); live[f.name] = null; f.host.replaceChildren(el('p', { className: 'hint', textContent: api.mode() === 'field' ? 'Leave the forest to change one plant.' : 'Open a plant to change it.' })); chipsFor(f); return }
    const p = all.find(x => x.id === S.on[g]) ?? all[0], now = live[f.name]
    if (!api.genome() && p.modes !== 'all') { f.host.classList.add('waiting'); return chipsFor(f) } // the first plant is on its way
    const done = now?.panel === p ? (now.stale ? refreshFrame(f) : null) : mount(f, p); chipsFor(f); return done
  }
  const refreshFrame = f => { const l = live[f.name]; if (!l?.ready) return; if (!seen(f)) { l.stale = true; return } l.stale = false; return l.refresh ? l.refresh() : mount(f, l.panel, true) }

  // ---- heights of the sheet: the tabs under it and the row of buttons on top of it are never covered
  const foot = () => tabs.offsetHeight, heights = () => { const h = innerHeight, t = foot(), most = h - t - Math.max(140, h * 0.2); return h < 480 ? { low: most, half: most, tall: h - t - 8 } : { low: Math.min(190, most), half: Math.round(h / 2 - t), tall: most } }
  const LEVELS = ['low', 'half', 'tall'], SAY = { low: 'low', half: 'half', tall: 'tall' }
  function place(px, glide = true) { root.classList.toggle('dragging', !glide); root.style.setProperty('--sheet', `${Math.round(px)}px`) }
  function lay(quick = false) {
    const on = small.matches
    for (const f of [F.left, F.right]) { const o = seen(f); f.box.classList.toggle('open', o); f.box.inert = !o && (on || bare); f.box.classList.toggle('folded', !on && !bare && S.fold[f.name]); f.grip.setAttribute('aria-label', `Panel height: ${SAY[level]}. Press for ${SAY[LEVELS[(LEVELS.indexOf(level) + 1) % 3]]}`) }
    for (const b of tabs.children) b.setAttribute('aria-expanded', String(on && b.dataset.tab === open))
    document.body.dataset.sheet = on && open ? level : ''; document.body.classList.toggle('bare', bare)
    place(on && open && !side.matches ? heights()[level] : 0, !quick)
    for (const n of ['left', 'right']) { const w = on ? 0 : bare ? 0 : S.fold[n] ? 52 : S.width[n]; root.style.setProperty(`--${n}`, `${w}px`); F[n].edge.setAttribute('aria-valuenow', String(Math.round(S.width[n]))); F[n].edge.setAttribute('aria-valuemin', WIDTH[n][0]); F[n].edge.setAttribute('aria-valuemax', WIDTH[n][2]) }
    onRoom(quick)
  }

  // ---- opening and closing
  /** Show a group, or one panel of it. dial: a setting to bring into view and point out. */
  async function show(group, panel, { dial, focus = false, tall = false } = {}) {
    bare = false; const f = home(group), was = open; if (panel) S.on[group] = panel; if (group !== 'find') S.group = group
    if (small.matches) { open = group; if (!was) level = S.level; if (tall) level = 'tall'; else if (level === 'tall' && was && was !== group) level = 'half' } else S.fold[f.name] = false
    save(); lay(small.matches && !!was && home(was) !== f); await fillFrame(f)
    if (dial) { const d = f.host.querySelector(`[data-dial="${CSS.escape(dial)}"]`); if (d) { d.scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' }); d.classList.add('found-it'); setTimeout(() => d.classList.remove('found-it'), 2200); if (!small.matches) d.querySelector('input')?.focus({ preventScroll: true }) } }
    if (focus) live[f.name]?.focus?.()
  }
  function close() { if (!small.matches || !open) return; const g = open, inside = home(g).box.contains(document.activeElement); open = null; document.activeElement?.blur?.(); lay(); if (inside) tabs.querySelector(`[data-tab=${g}]`)?.focus({ preventScroll: true }) }
  function fold(name, on = !S.fold[name]) { bare = false; S.fold[name] = on; save(); lay(); if (!on) fillFrame(F[name]); F[name].box.querySelector(on ? '.unfold' : '.foldaway')?.focus({ preventScroll: true }) }
  const setLevel = l => { level = l; if (l !== 'tall') { S.level = l; save() } lay() }
  for (const n of ['left', 'right']) F[n].box.append(el('div', { className: 'rail' }, ...F[n].groups.map((g, i) => el('button', { type: 'button', className: i ? null : 'unfold', title: GROUPS[g].about, onclick: () => show(g) }, icon(GROUPS[g].icon), el('span', { textContent: GROUPS[g].title })))))

  // ---- the hand on the sheet: its grip, and its contents when they are pulled down from their top
  for (const f of [F.left, F.right]) {
    let y0 = 0, h0 = 0, t0 = 0, id = null, moved = false, touch = null
    const start = y => { y0 = y; h0 = heights()[level]; t0 = performance.now(); moved = false }
    const move = y => { const d = y0 - y; if (Math.abs(d) > 4) moved = true; if (moved) place(Math.max(0, Math.min(heights().tall, h0 + d)), false) }
    const end = y => {
      root.classList.remove('dragging'); if (!moved) return false
      const H = heights(), v = (y0 - y) / Math.max(1, performance.now() - t0), at = h0 + y0 - y, up = LEVELS.indexOf(level)
      if (Math.abs(v) > 0.45) { if (v > 0) setLevel(LEVELS[Math.min(2, up + 1)]); else if (up && at > H.low * 0.6) setLevel(LEVELS[Math.max(0, LEVELS.findLastIndex(l => H[l] < at) )]); else close(); return true }
      if (at < H.low * 0.6) close(); else setLevel(LEVELS.reduce((a, l) => Math.abs(H[l] - at) < Math.abs(H[a] - at) ? l : a, 'low')); return true
    }
    f.grip.addEventListener('pointerdown', e => { id = e.pointerId; f.grip.setPointerCapture(id); start(e.clientY) })
    f.grip.addEventListener('pointermove', e => { if (e.pointerId === id) move(e.clientY) })
    f.grip.addEventListener('pointerup', e => { if (e.pointerId !== id) return; id = null; f.grip.dragged = end(e.clientY) })
    f.grip.addEventListener('pointercancel', () => { id = null; if (moved) lay() })
    f.grip.addEventListener('click', () => { if (f.grip.dragged) { f.grip.dragged = false; return } setLevel(LEVELS[(LEVELS.indexOf(level) + 1) % 3]) })
    f.host.addEventListener('touchstart', e => { touch = small.matches && !side.matches && e.touches.length === 1 && f.host.scrollTop <= 0 && !e.target.closest('input, select, textarea, .strip') ? { y: e.touches[0].clientY, x: e.touches[0].clientX, on: false } : null }, { passive: true })
    f.host.addEventListener('touchmove', e => { if (!touch) return; const y = e.touches[0].clientY, dy = y - touch.y, dx = Math.abs(e.touches[0].clientX - touch.x); if (!touch.on) { if (dy < -4 || dx > 12) { touch = null; return } if (dy < 12) return; touch.on = true; start(y) } e.preventDefault(); touch.last = y; move(y) }, { passive: false })
    const up = () => { if (touch?.on) end(touch.last ?? y0); touch = null }; f.host.addEventListener('touchend', up); f.host.addEventListener('touchcancel', up)
    // The edge of a side panel sets its width.
    const n = f.name, set = w => { S.width[n] = Math.round(Math.max(WIDTH[n][0], Math.min(WIDTH[n][2], Math.min(w, innerWidth * 0.4)))); lay(true) }; let from = null
    f.edge.addEventListener('pointerdown', e => { from = [e.clientX, S.width[n]]; f.edge.setPointerCapture(e.pointerId); root.classList.add('dragging') })
    f.edge.addEventListener('pointermove', e => { if (from) set(from[1] + (e.clientX - from[0]) * (n === 'left' ? 1 : -1)) })
    f.edge.addEventListener('pointerup', () => { from = null; root.classList.remove('dragging'); save(); lay() })
    f.edge.addEventListener('dblclick', () => { set(WIDTH[n][1]); save() })
    f.edge.addEventListener('keydown', e => { const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(S.width[n] + d * (n === 'left' ? 1 : -1)); save() } })
  }

  // With the keyboard up there is little room: the sheet takes it all, and what is being typed in stays in sight.
  const TYPE = 'input:not([type=range], [type=checkbox], [type=radio], [type=color], [type=button]), textarea', typing = () => { const e = document.activeElement; return e?.matches?.(TYPE) && e.closest('.host') ? e : null }
  document.addEventListener('focusin', () => { if (small.matches && !side.matches && open && level !== 'tall' && matchMedia('(pointer: coarse)').matches && typing()) { level = 'tall'; lay() } })
  addEventListener('resize', () => requestAnimationFrame(() => { const e = small.matches && typing(); if (e) e.scrollIntoView({ block: 'center' }) }))
  const relay = () => { lay(true); for (const f of [F.left, F.right]) if (seen(f)) fillFrame(f) }
  for (const m of [small, side]) m.addEventListener('change', () => { if (small.matches) open = null; relay() })
  return {
    show, close, fold, relay,
    /** The plant, the planet or the mode has changed. */
    refresh() { for (const f of [F.left, F.right]) if (seen(f)) { const l = live[f.name]; if (!l || !showsIn(l.panel, api.mode(), api)) fillFrame(f); else { chipsFor(f); refreshFrame(f) } } else if (live[f.name]) live[f.name].stale = true },
    /** The sheet makes way for the keyboard while you type in it. */
    tall() { if (small.matches && open && level !== 'tall') { level = 'tall'; lay() } },
    half() { if (small.matches && level === 'tall') { level = S.level === 'low' ? 'half' : S.level; lay() } },
    hide(on = !bare) { bare = on; if (on) open = null; lay(); if (!on && !small.matches) relay() },
    toggle: name => small.matches ? show(name === 'left' ? 'find' : S.group) : fold(name),
    open: id => { const p = PANELS.get(id); return p && show(p.group, id) },
    get group() { return open }, get level() { return open ? level : null }, get bare() { return bare },
    /** What the panels take from each edge of the window once they have come to rest, in pixels. */
    room() { const on = small.matches, q = on && open; return on ? side.matches ? { l: 0, r: foot() ? tabs.offsetWidth + (q ? home(open).box.offsetWidth : 0) : 0, b: 0 } : { l: 0, r: 0, b: foot() + (q ? heights()[level] : 0) } : bare ? { l: 0, r: 0, b: 0 } : { l: (S.fold.left ? 52 : S.width.left) + 12, r: (S.fold.right ? 52 : S.width.right) + 12, b: 0 } },
  }
}
