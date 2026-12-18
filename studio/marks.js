// Your marks: every plant you called good, weak or broken, with your notes, to look back on, open again or send on.
import { FAMILIES } from '../src/index.js'
import { $, button, el } from './dom.js'
import { MEANS, marks, note, unmark, VERDICTS } from './store.js'

let show = 'all'
/** open(genome) grows a marked plant again; review() shows the weak and broken ones on the wall. */
export function showMarks({ open, review }) {
  const d = $('marks')
  const draw = () => {
    const all = marks(), list = all.filter(m => show === 'all' || m.verdict === show), n = k => all.filter(m => k === 'all' || m.verdict === k).length
    d.replaceChildren(
      el('header', {}, el('h2', { id: 'marks-title', textContent: 'Your marks' }), button('Close', () => d.close(), { className: 'close' })),
      el('p', { className: 'hint', textContent: 'Good, Weak and Broken sort the plants that work from the ones that do not. Marks stay in this browser; on a local server they are also written to review/verdicts.jsonl.' }),
      el('ul', { className: 'means' }, ...Object.keys(VERDICTS).map(k => el('li', { className: k, textContent: MEANS[k] }))),
      el('div', { className: 'seg', role: 'group', 'aria-label': 'Show' }, ...['all', ...Object.keys(VERDICTS)].map(k => button(`${k === 'all' ? 'All' : VERDICTS[k]} ${n(k)}`, () => { show = k; draw(); d.querySelector(`[data-show=${k}]`)?.focus() }, { 'aria-pressed': String(show === k), 'data-show': k }))),
      list.length ? el('ol', { className: 'marklist' }, ...list.map(row)) : el('p', { className: 'none', textContent: all.length ? 'None marked like that yet.' : 'Nothing marked yet. Press Good, Weak or Broken under a plant\u2019s name, or G, W or B.' }),
      el('div', { className: 'row' }, all.some(m => m.verdict !== 'good') ? button('Review weak and broken', () => { d.close(); review() }) : null, all.length ? button('Download marks', download) : null))
  }
  const row = m => {
    const f = FAMILIES.get(m.family), when = new Date(m.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), name = m.name ?? f?.name ?? 'A plant'
    const why = el('input', { type: 'text', className: 'note', value: (m.note ?? '').trim(), placeholder: m.verdict === 'good' ? 'What works? (optional)' : 'What is wrong? (optional)', 'aria-label': `Note on ${name}`, onkeydown: e => { if (e.key === 'Enter') why.blur() }, onchange: () => note(m.g, why.value) })
    return el('li', { className: m.verdict },
      el('span', { className: 'badge', textContent: VERDICTS[m.verdict] ?? m.verdict }),
      button(name, () => { d.close(); open(m.g) }, { className: 'name', title: 'Grow this plant again' }),
      el('span', { className: 'kin', textContent: `${f?.name ?? m.family}, ${when}` }), why,
      button('Remove', () => { unmark(m.g); draw() }, { className: 'drop', 'aria-label': `Remove the mark on ${name}` }))
  }
  const download = () => { const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(marks().map(({ g, ...v }) => ({ ...v, genome: g })), null, 1)], { type: 'application/json' })), download: 'astrobotany-marks.json' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }
  d.onclick = e => { const r = d.getBoundingClientRect(); if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close() } // a click on the backdrop
  draw(); if (!d.open) d.showModal()
}
