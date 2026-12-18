// The Review wall: shelves of live plants, same size, same light, to compare and judge.
import { cross, FAMILIES, grammarPlant, HABITATS, PREFIXES, resolve, speciesFromName, speciesOf, splice, SUFFIXES, vary } from '../src/index.js'
import { createPlant } from '../src/three/plant.js'
import { $, button, el, metres, put, say, seed } from './dom.js'
import { forget, growLater } from './growers.js'
import { bare, judge, judged, MEANS, note, verdictOf, VERDICTS } from './store.js'

/** marks() opens Your marks; back() returns to the plant being grown. */
export function review({ stage, open, current, world, marks: showMarks, back, onState }) {
  const here = g => { const w = world(); return w ? speciesOf(w, g.seed, g.family ? { family: g.family } : {}) : g }
  const SETS = {
    world: ['This world', n => Array.from({ length: n }, () => ({ seed: seed() }))],
    all: ['Every family', () => [...FAMILIES.keys()].filter(f => !world() || world().families.has(f)).map(family => ({ family, seed: seed() }))],
    family: ['One family', n => Array.from({ length: n }, () => ({ family: pick.family, seed: seed() }))],
    vary: ['Variations of this plant', n => [bare(current()), ...Array.from({ length: n - 1 }, (_, i) => vary(current(), seed(), 0.15 + 0.5 * i / n))]],
    mix: ['Anything at all', n => Array.from({ length: n }, () => ({ seed: seed() }))],
    cross: ['Crosses', n => Array.from({ length: n }, () => cross(resolve({ seed: seed() }), resolve({ seed: seed() }), seed()))],
    hybrids: ['Hybrids', n => {
      const ids = [...FAMILIES.keys()], ps = Object.keys(PREFIXES), ss = Object.keys(SUFFIXES)
      return Array.from({ length: n }, (_, i) => {
        const s = seed()
        if (i % 3 === 0) { const a = ids[s % ids.length], b = ids[(s * 7 + 13) % ids.length]; return splice(a, b === a ? ids[(ids.indexOf(a) + 1) % ids.length] : b, s) }
        if (i % 3 === 1) return grammarPlant(s)
        return speciesFromName(ps[s % ps.length] + ss[(s * 5 + 3) % ss.length], s)
      })
    }],
    weak: ['Marked weak or broken', n => [...judged('broken'), ...judged('weak')].slice(0, n)], good: ['Marked good', n => judged('good').slice(0, n)],
  }
  const pick = { set: 'all', family: 'netwood', n: 24 }; let cells = [], at = 0, run = 0
  const box = $('wall'), bar = $('reviewbar')

  async function fill() {
    const mine = ++run; forget(); const list = SETS[pick.set][1](pick.n).map(g => ['weak', 'good', 'vary', 'cross', 'hybrids'].includes(pick.set) ? resolve(g) : resolve(here(g))); at = 0
    cells = list.map((g, i) => ({ g, i, dom: cell(g, i) })); box.replaceChildren(...cells.map(c => c.dom)); box.classList.toggle('empty', !list.length)
    stage.openWall(list.length, spots => spots.forEach((s, i) => { const d = cells[i]?.dom; if (!d) return; const off = s.y < -20 || s.y - s.h > innerHeight + 40; d.hidden = off; if (!off) d.style.cssText = `transform:translate(${(s.x - s.w / 2).toFixed(1)}px,${(s.y - s.h * 0.86).toFixed(1)}px);width:${s.w.toFixed(1)}px;height:${(s.h * 0.98).toFixed(1)}px` }))
    draw(); onState?.({ ...pick }); focus(0, false); if (!list.length) return say('Nothing marked yet')
    let done = 0; await Promise.all(list.map((g, i) => growLater(g, { detail: list.length > 30 ? 0.28 : 0.4 }).then(d => { if (mine !== run) return; stage.place(i, createPlant(d)); cells[i].dom.classList.add('ready'); cells[i].dom.querySelector('.size').textContent = metres(d.height); if (++done % 6 === 0) count(done, list.length) }, e => { if (mine !== run) return; console.error(g, e); cells[i].dom.classList.add('failed'); cells[i].dom.querySelector('.size').textContent = 'Did not grow' })))
    if (mine === run) count(done, list.length)
  }
  const count = (a, b) => { const c = bar.querySelector('.count'); if (c) c.textContent = a < b ? `${a} of ${b} grown` : `${b} plants` }
  const marks = g => Object.entries(VERDICTS).map(([k, t]) => button(t, e => { e.stopPropagation(); rate(cells.findIndex(c => c.g === g), k) }, { className: k, title: `${MEANS[k]} (${k[0].toUpperCase()})`, 'aria-pressed': String(verdictOf(g)?.verdict === k) }))
  const kinOf = g => g.hybrid ? `${FAMILIES.get(g.hybrid.a)?.name ?? g.hybrid.a} × ${FAMILIES.get(g.hybrid.b)?.name ?? g.hybrid.b}` : g.formula?.input ? `Named · ${g.formula.input}` : FAMILIES.get(g.family).name
  const cell = (g, i) => { const d = el('article', { tabIndex: -1, 'data-index': String(i), 'data-family': g.family, 'data-seed': String(g.seed), onclick: () => { focus(i); open(g) }, onpointerenter: () => focus(i, false) }, el('p', { className: 'name' }, el('span', { textContent: g.name.common }), el('span', { className: 'size', textContent: '' })), el('p', { className: 'kin', textContent: kinOf(g) }), el('div', { className: 'marks' }, marks(g))); paint(d, g); return d }
  const paint = (d, g) => { const v = verdictOf(g); d.dataset.verdict = v?.verdict ?? ''; d.title = v?.note?.trim() || '' }
  function rate(i, k) {
    const c = cells[i]; if (!c) return; const v = judge(c.g, k); c.dom.querySelector('.marks').replaceChildren(...marks(c.g)); paint(c.dom, c.g)
    c.dom.querySelector('.why')?.remove(); if (v && k !== 'good') { const why = el('input', { className: 'why', type: 'text', placeholder: 'What is wrong?', value: (v.note ?? '').trim(), 'aria-label': 'What is wrong?', onclick: e => e.stopPropagation(), onkeydown: e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') why.blur() }, onchange: () => { note(c.g, why.value); paint(c.dom, c.g) } }); c.dom.append(why); why.focus({ preventScroll: true }) }
  }
  function focus(i, show = true) { if (!cells[i]) return; cells[at]?.dom.classList.remove('on'); at = i; cells[i].dom.classList.add('on'); if (show) stage.reveal(i) }
  function draw() {
    const set = el('select', { 'aria-label': 'What to review', onchange: () => { pick.set = set.value; fill() } }, ...Object.entries(SETS).map(([k, [t]]) => el('option', { value: k, textContent: t, selected: k === pick.set })))
    const fam = el('select', { 'aria-label': 'Family', onchange: () => { pick.family = fam.value; fill() } }, ...Object.entries(HABITATS).map(([h, t]) => { const fs = [...FAMILIES.values()].filter(f => f.habitat === h); return fs.length ? el('optgroup', { label: t }, ...fs.map(f => el('option', { value: f.id, textContent: f.name, selected: f.id === pick.family }))) : null }))
    const num = el('select', { 'aria-label': 'How many', onchange: () => { pick.n = +num.value; fill() } }, ...[12, 24, 48, 96].map(n => el('option', { value: n, textContent: `${n} plants`, selected: n === pick.n })))
    put(bar, set, pick.set === 'family' ? fam : null, pick.set === 'all' ? null : num, button(['weak', 'good'].includes(pick.set) ? 'Refresh' : 'New seeds', fill, { className: 'main', title: 'R' }), el('span', { className: 'count', textContent: '' }), el('span', { className: 'keys', textContent: 'Arrows move. G good, W weak, B broken. Enter edits.' }), button('Back', back, { title: 'Back to the plant (Escape)' }))
  }
  box.addEventListener('wheel', e => { e.preventDefault(); stage.scroll(-e.deltaY) }, { passive: false }); let drag = null; box.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && !e.target.closest('button, input')) drag = e.clientY }); box.addEventListener('pointermove', e => { if (drag !== null) { stage.scroll(e.clientY - drag); drag = e.clientY } }); addEventListener('pointerup', () => drag = null)
  return {
    fill, show(set, family, n) { if (set) pick.set = set; if (family) pick.family = family; if (n) pick.n = n; return fill() }, close() { run++; forget(); box.replaceChildren(); cells = []; stage.closeWall() }, get family() { return pick.set === 'family' ? pick.family : null }, get state() { return { ...pick, selected: cells[at]?.g ?? null } },
    key(e) { const n = stage.columns, k = { ArrowRight: () => focus(at + 1), ArrowLeft: () => focus(at - 1), ArrowDown: () => focus(at + n), ArrowUp: () => focus(at - n), g: () => rate(at, 'good'), w: () => rate(at, 'weak'), b: () => rate(at, 'broken'), r: fill, Enter: () => cells[at] && open(cells[at].g) }[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { e.preventDefault(); k() } return !!k },
  }
}
